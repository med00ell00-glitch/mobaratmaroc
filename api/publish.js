'use strict';

// لوحة الإدارة: قراءة / رفع ملفات / نشر jobs.json إلى GitHub من جهة السيرفر.
// المتغيرات المطلوبة فـ Vercel (Settings > Environment Variables):
//   ADMIN_PASSWORD  : كلمة سر لوحة الإدارة (طويلة وصعبة)
//   GITHUB_TOKEN    : Fine-grained token، صلاحية Contents: Read and write على هاد المستودع فقط
//   GITHUB_OWNER    : اسم حساب GitHub
//   GITHUB_REPO     : اسم المستودع
// اختيارية: GITHUB_BRANCH (main) و GITHUB_FILE (jobs.json)

const crypto = require('crypto');
const JobFormat = require('../public/job-format');
const rateLimit = require('./_rate-limit');
const adminAuth = require('./_admin-auth');

const MAX_JOBS_BYTES = 2 * 1024 * 1024;
const MAX_UPLOAD_BYTES = 3 * 1024 * 1024;
const MAX_UPLOADS_PER_PUBLISH = 40;
const FAIL_LIMIT = { windowMs: 15 * 60 * 1000, max: 8 };
const UPLOAD_DIR = 'public/uploads';
const UPLOAD_PATH_RE = /^public\/uploads\/\d{6}\/[a-z0-9-]{1,40}-[a-f0-9]{8}\.(jpg|png|webp|pdf)$/;
const LOCAL_UPLOAD_URL_RE = /^\/uploads\/\d{6}\/[A-Za-z0-9._-]+$/;
const SHA_RE = /^[a-f0-9]{40}$/;

const URL_FIELDS = ['applyUrl', 'formUrl'];
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

function getConfig() {
  return {
    password: process.env.ADMIN_PASSWORD || '',
    token: process.env.GITHUB_TOKEN || '',
    owner: process.env.GITHUB_OWNER || '',
    repo: process.env.GITHUB_REPO || '',
    branch: process.env.GITHUB_BRANCH || 'main',
    file: process.env.GITHUB_FILE || 'jobs.json',
    articlesFile: 'articles.json'
  };
}

function missingConfig(cfg) {
  const missing = [];
  if (!cfg.password) missing.push('ADMIN_PASSWORD');
  if (!cfg.token) missing.push('GITHUB_TOKEN');
  if (!cfg.owner) missing.push('GITHUB_OWNER');
  if (!cfg.repo) missing.push('GITHUB_REPO');
  return missing;
}

function clientIp(req) {
  const forwarded = req.headers && req.headers['x-forwarded-for'];
  if (forwarded) return String(forwarded).split(',')[0].trim();
  return (req.socket && req.socket.remoteAddress) || 'unknown';
}

function failKey(ip) {
  return 'rl:admin-fail:' + ip;
}

async function tooManyFailures(ip) {
  return (await rateLimit.get(failKey(ip))) >= FAIL_LIMIT.max;
}

async function registerFailure(ip) {
  await rateLimit.increment(failKey(ip), FAIL_LIMIT.windowMs);
}

function safeEqual(a, b) {
  const ha = crypto.createHash('sha256').update(String(a)).digest();
  const hb = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(ha, hb);
}

function readBody(req) {
  const body = req.body;
  if (body && typeof body === 'object') return body;
  if (typeof body === 'string') {
    try { return JSON.parse(body); } catch (e) { return {}; }
  }
  return {};
}

/* ---------- التحقق من البيانات ---------- */

function isAllowedUrl(value) {
  if (typeof value !== 'string') return false;
  const v = value.trim();
  return /^https?:\/\//i.test(v) || LOCAL_UPLOAD_URL_RE.test(v);
}

function isBadUrl(value) {
  return typeof value === 'string' && value.trim() !== '' && !isAllowedUrl(value);
}

function validateTables(tables, label) {
  if (tables === undefined) return '';
  if (!Array.isArray(tables) || tables.length > 20) return label + ': الجداول غير صالحة (20 جدول كحد أقصى).';
  for (const t of tables) {
    if (!t || typeof t !== 'object' || !Array.isArray(t.rows) || t.rows.length === 0 || t.rows.length > 500) {
      return label + ': بنية جدول غير صالحة.';
    }
    if (t.title !== undefined && (typeof t.title !== 'string' || t.title.length > 300)) {
      return label + ': عنوان جدول غير صالح.';
    }
    for (const row of t.rows) {
      if (!Array.isArray(row) || row.length === 0 || row.length > 20) return label + ': صف جدول غير صالح.';
      for (const cell of row) {
        if (typeof cell !== 'string' || cell.length > 1000) return label + ': خلية جدول غير صالحة.';
      }
    }
  }
  return '';
}

function validateJobs(jobs) {
  if (!Array.isArray(jobs) || jobs.length === 0) {
    return 'القائمة فارغة أو غير صالحة.';
  }
  const ids = new Set();
  for (let i = 0; i < jobs.length; i++) {
    const job = jobs[i];
    const label = 'المباراة رقم ' + (i + 1);
    if (!job || typeof job !== 'object' || Array.isArray(job)) return label + ': بنية غير صالحة.';
    if (typeof job.id !== 'string' || !job.id.trim() || job.id.length > 200) return label + ': المعرف (ID) ناقص أو طويل بزاف.';
    if (ids.has(job.id)) return label + ': المعرف "' + job.id + '" مكرر.';
    ids.add(job.id);
    if (typeof job.title !== 'string' || !job.title.trim()) return label + ': العنوان ناقص.';

    if (job.deadline !== undefined && !JobFormat.isValidIso(job.deadline)) {
      return label + ': آخر أجل خاصو يكون تاريخ بصيغة YYYY-MM-DD.';
    }
    if (job.deadlineTime !== undefined && !TIME_RE.test(job.deadlineTime)) return label + ': ساعة آخر أجل غير صالحة.';
    if (job.deadlineNote !== undefined && (typeof job.deadlineNote !== 'string' || job.deadlineNote.length > 300)) {
      return label + ': ملاحظة آخر أجل طويلة بزاف (300 حرف كحد أقصى).';
    }

    for (const field of URL_FIELDS) {
      if (isBadUrl(job[field])) return label + ': الرابط فـ "' + field + '" غير صالح (خاصو يبدا بـ https:// أو يكون ملف مرفوع).';
    }
    if (Array.isArray(job.pdfs)) {
      for (const p of job.pdfs) {
        if (isBadUrl(p && p.url)) return label + ': رابط PDF غير صالح.';
      }
    }
    if (Array.isArray(job.images)) {
      for (const im of job.images) {
        if (isBadUrl(im && im.url)) return label + ': رابط صورة غير صالح.';
      }
    }
    if (Array.isArray(job.specialties)) {
      for (const s of job.specialties) {
        if (s && typeof s === 'object' && isBadUrl(s.pdfUrl)) return label + ': رابط PDF فالتخصصات غير صالح.';
      }
    }
    const tableProblem = validateTables(job.tables, label);
    if (tableProblem) return tableProblem;
  }
  return '';
}

function validateArticles(articles) {
  if (!Array.isArray(articles) || articles.length > 300) return 'قائمة المقالات غير صالحة (300 كحد أقصى).';
  const slugs = new Set();
  for (let i = 0; i < articles.length; i++) {
    const a = articles[i];
    const label = 'المقال رقم ' + (i + 1);
    if (!a || typeof a !== 'object' || Array.isArray(a)) return label + ': بنية غير صالحة.';
    if (typeof a.slug !== 'string' || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(a.slug) || a.slug.length > 80) {
      return label + ': الرابط (slug) خاصو يكون بحروف لاتينية صغيرة وأرقام وشرطات فقط.';
    }
    if (slugs.has(a.slug)) return label + ': الرابط "' + a.slug + '" مكرر.';
    slugs.add(a.slug);
    if (typeof a.title !== 'string' || !a.title.trim() || a.title.length > 200) return label + ': العنوان ناقص أو طويل.';
    if (typeof a.description !== 'string' || !a.description.trim() || a.description.length > 300) return label + ': الوصف ناقص أو طويل (300 حرف كحد أقصى).';
    if (typeof a.body !== 'string' || !a.body.trim() || a.body.length > 60000) return label + ': نص المقال ناقص أو طويل بزاف.';
    if (typeof a.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(a.date)) return label + ': التاريخ غير صالح.';
    if (a.updated !== undefined && (typeof a.updated !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(a.updated))) return label + ': تاريخ التحديث غير صالح.';
    if (a.category !== undefined && (typeof a.category !== 'string' || a.category.length > 40)) return label + ': التصنيف غير صالح.';
    if (isBadUrl(a.image)) return label + ': رابط الصورة غير صالح.';
  }
  return '';
}

function validateUploads(uploads) {
  if (uploads === undefined) return '';
  if (!Array.isArray(uploads) || uploads.length > MAX_UPLOADS_PER_PUBLISH) {
    return 'قائمة الملفات المرفوعة غير صالحة.';
  }
  for (const u of uploads) {
    if (!u || typeof u.path !== 'string' || !UPLOAD_PATH_RE.test(u.path) || typeof u.sha !== 'string' || !SHA_RE.test(u.sha)) {
      return 'ملف مرفوع غير صالح.';
    }
  }
  return '';
}

/* ---------- الملفات المرفوعة ---------- */

function detectFileType(buf) {
  if (buf.length > 12 && buf.slice(0, 4).toString('latin1') === '%PDF') return { ext: 'pdf', kind: 'pdf' };
  if (buf.length > 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return { ext: 'jpg', kind: 'image' };
  if (buf.length > 8 && buf.slice(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) {
    return { ext: 'png', kind: 'image' };
  }
  if (buf.length > 12 && buf.slice(0, 4).toString('latin1') === 'RIFF' && buf.slice(8, 12).toString('latin1') === 'WEBP') {
    return { ext: 'webp', kind: 'image' };
  }
  return null;
}

function safeSlug(name) {
  const base = String(name || '').replace(/\.[^.]*$/, '');
  const slug = base.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 30);
  return slug || 'file';
}

/* ---------- GitHub ---------- */

function repoBase(cfg) {
  return 'https://api.github.com/repos/' + encodeURIComponent(cfg.owner) + '/' + encodeURIComponent(cfg.repo);
}

function ghHeaders(cfg) {
  return {
    Authorization: 'Bearer ' + cfg.token,
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    'User-Agent': 'mobaratmaroc-admin',
    'Content-Type': 'application/json'
  };
}

async function gh(cfg, method, url, body, timeoutMs) {
  const response = await fetch(url, {
    method,
    headers: ghHeaders(cfg),
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(timeoutMs || 20000)
  });
  const json = await response.json().catch(() => ({}));
  if (!response.ok) {
    const err = new Error((json && json.message) || ('GitHub HTTP ' + response.status));
    err.githubStatus = response.status;
    throw err;
  }
  return json;
}

function encodePath(p) {
  return p.split('/').map(encodeURIComponent).join('/');
}

async function readCurrentFile(cfg, file, allowMissing) {
  const target = file || cfg.file;
  const url = repoBase(cfg) + '/contents/' + encodePath(target) + '?ref=' + encodeURIComponent(cfg.branch);
  let json;
  try {
    json = await gh(cfg, 'GET', url, undefined, 15000);
  } catch (err) {
    if (allowMissing && err && err.githubStatus === 404) return { sha: '', text: '[]' };
    throw err;
  }
  let b64 = json.content && json.encoding === 'base64' ? json.content : '';
  if (!b64 && json.git_url) {
    // الملفات الأكبر من 1MB كتتجاب عبر blobs API
    const blob = await gh(cfg, 'GET', json.git_url, undefined, 20000);
    b64 = blob.content || '';
  }
  if (!b64) throw new Error('تعذر قراءة محتوى الملف من GitHub.');
  return { sha: json.sha, text: Buffer.from(b64.replace(/\n/g, ''), 'base64').toString('utf8') };
}

async function uploadBlob(cfg, buf) {
  const json = await gh(cfg, 'POST', repoBase(cfg) + '/git/blobs', {
    content: buf.toString('base64'),
    encoding: 'base64'
  }, 25000);
  return json.sha;
}

async function commitFiles(cfg, jobsText, uploads, filePath, message) {
  const targetFile = filePath || cfg.file;
  const branchRef = 'heads/' + encodePath(cfg.branch);
  const ref = await gh(cfg, 'GET', repoBase(cfg) + '/git/ref/' + branchRef, undefined, 15000);
  const parentSha = ref.object.sha;
  const parentCommit = await gh(cfg, 'GET', repoBase(cfg) + '/git/commits/' + parentSha, undefined, 15000);

  const entries = [{ path: targetFile, mode: '100644', type: 'blob', content: jobsText }];
  for (const u of uploads) {
    entries.push({ path: u.path, mode: '100644', type: 'blob', sha: u.sha });
  }

  const tree = await gh(cfg, 'POST', repoBase(cfg) + '/git/trees', {
    base_tree: parentCommit.tree.sha,
    tree: entries
  }, 25000);

  const commit = await gh(cfg, 'POST', repoBase(cfg) + '/git/commits', {
    message: message || 'Update jobs.json via Mobaratmaroc Admin',
    tree: tree.sha,
    parents: [parentSha]
  }, 20000);

  await gh(cfg, 'PATCH', repoBase(cfg) + '/git/refs/' + branchRef, { sha: commit.sha, force: false }, 20000);

  const jobsEntry = (tree.tree || []).find((e) => e.path === targetFile);
  return {
    sha: jobsEntry && jobsEntry.sha,
    commitUrl: commit.html_url || ''
  };
}

/* ---------- المعالج ---------- */

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');

  if (req.method !== 'GET' && req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  // واش 2FA مفعّل؟ (باش صفحة الدخول تبين خانة الكود)
  if (req.method === 'GET' && req.query && req.query.target === 'status') {
    return res.status(200).json({ twoFactor: adminAuth.twoFactorEnabled() || adminAuth.totpConfigBroken() });
  }

  const cfg = getConfig();
  const missing = missingConfig(cfg);
  if (missing.length) {
    console.error('Missing env vars:', missing.join(', '));
    return res.status(500).json({ error: 'الإعدادات ناقصة فـ Vercel: ' + missing.join(' , ') });
  }

  const ip = clientIp(req);
  if (await tooManyFailures(ip)) {
    res.setHeader('Retry-After', '900');
    return res.status(429).json({ error: 'محاولات كثيرة غالطة. عاود من بعد 15 دقيقة.' });
  }

  const auth = await adminAuth.authenticate(req, cfg.password);
  if (auth.config) {
    console.error('ADMIN_TOTP_SECRET is not valid Base32');
    return res.status(500).json({ error: 'ADMIN_TOTP_SECRET فـ Vercel غالط. نسخو من جديد بلا زيادة ولا نقصان.' });
  }
  if (!auth.ok) {
    await registerFailure(ip);
    return res.status(401).json({
      error: adminAuth.twoFactorEnabled() ? 'كلمة السر أو كود التطبيق غالط.' : 'كلمة السر غير صحيحة.'
    });
  }
  if (auth.session) {
    // دخول جديد بكلمة السر: كنعطيو جلسة وكنمسحو المحاولات الغالطة
    res.setHeader('X-Admin-Session', auth.session);
    await rateLimit.reset(failKey(ip));
  }

  try {
    if (req.method === 'GET') {
      if (req.query && req.query.target === 'articles') {
        const cur = await readCurrentFile(cfg, cfg.articlesFile, true);
        let list;
        try { list = JSON.parse(cur.text); } catch (e) {
          return res.status(500).json({ error: 'articles.json فـ GitHub ما صالحش (JSON خاطئ).' });
        }
        return res.status(200).json({ articles: Array.isArray(list) ? list : [], sha: cur.sha });
      }
      const current = await readCurrentFile(cfg);
      let parsed;
      try { parsed = JSON.parse(current.text); } catch (e) {
        return res.status(500).json({ error: 'jobs.json فـ GitHub ما صالحش (JSON خاطئ).' });
      }
      const jobs = Array.isArray(parsed) ? parsed : (parsed && Array.isArray(parsed.jobs) ? parsed.jobs : []);
      return res.status(200).json({ jobs, sha: current.sha });
    }

    const body = readBody(req);

    // ---- رفع ملف (صورة أو PDF) ----
    if (body.action === 'upload') {
      if (typeof body.data !== 'string' || !body.data) {
        return res.status(400).json({ error: 'الملف خاوي.' });
      }
      const buf = Buffer.from(body.data, 'base64');
      if (!buf.length) return res.status(400).json({ error: 'الملف خاوي.' });
      if (buf.length > MAX_UPLOAD_BYTES) {
        return res.status(413).json({ error: 'الملف كبير بزاف (3MB كحد أقصى). استعمل رابط خارجي للملفات الكبيرة.' });
      }
      const type = detectFileType(buf);
      if (!type) {
        return res.status(400).json({ error: 'نوع الملف غير مقبول. المقبول: PDF، JPG، PNG، WEBP.' });
      }
      const now = new Date();
      const folder = String(now.getUTCFullYear()) + String(now.getUTCMonth() + 1).padStart(2, '0');
      const name = safeSlug(body.name) + '-' + crypto.randomBytes(4).toString('hex') + '.' + type.ext;
      const path = UPLOAD_DIR + '/' + folder + '/' + name;
      const sha = await uploadBlob(cfg, buf);
      return res.status(200).json({
        ok: true,
        kind: type.kind,
        path,
        sha,
        url: '/uploads/' + folder + '/' + name
      });
    }

    // ---- نشر المقالات (articles.json) ----
    if (body.target === 'articles') {
      const problemA = validateArticles(body.articles) || validateUploads(body.uploads);
      if (problemA) return res.status(400).json({ error: problemA });
      const contentA = JSON.stringify(body.articles, null, 2) + '\n';
      if (Buffer.byteLength(contentA, 'utf8') > MAX_JOBS_BYTES) {
        return res.status(413).json({ error: 'الملف كبير بزاف.' });
      }
      const currentA = await readCurrentFile(cfg, cfg.articlesFile, true);
      if (typeof body.baseSha === 'string' && body.baseSha !== currentA.sha) {
        return res.status(409).json({
          error: 'المقالات على GitHub تبدلات من بعد ما جلبتيها. حل الصفحة من جديد وعاود.'
        });
      }
      const resultA = await commitFiles(cfg, contentA, body.uploads || [], cfg.articlesFile, 'Update articles.json via Mobaratmaroc Admin');
      return res.status(200).json({ ok: true, sha: resultA.sha, commitUrl: resultA.commitUrl });
    }

    // ---- نشر jobs.json (مع الملفات المرفوعة) ----
    // كل مباراة كتتحفظ بالشكل الموحد (حتى إلا جات من نسخة قديمة ديال لوحة الإدارة)
    const jobs = Array.isArray(body.jobs) ? JobFormat.normalizeJobs(body.jobs) : body.jobs;
    const problem = validateJobs(jobs) || validateUploads(body.uploads);
    if (problem) return res.status(400).json({ error: problem });

    const content = JSON.stringify(jobs, null, 2) + '\n';
    if (Buffer.byteLength(content, 'utf8') > MAX_JOBS_BYTES) {
      return res.status(413).json({ error: 'الملف كبير بزاف.' });
    }

    const current = await readCurrentFile(cfg);
    if (body.baseSha && body.baseSha !== current.sha) {
      return res.status(409).json({
        error: 'الملف على GitHub تبدل من بعد ما جلبتيه. اضغط "جلب من GitHub" باش تاخد آخر نسخة قبل النشر.'
      });
    }

    const result = await commitFiles(cfg, content, body.uploads || []);
    return res.status(200).json({ ok: true, sha: result.sha, commitUrl: result.commitUrl });
  } catch (err) {
    console.error('Publish handler error:', err && err.message);
    if (err && err.githubStatus === 404) {
      return res.status(404).json({
        error: 'ما تلقاش الملف أو المستودع على GitHub. تأكد من GITHUB_OWNER و GITHUB_REPO وصلاحيات الـ token.'
      });
    }
    if (err && err.githubStatus === 422) {
      return res.status(409).json({ error: 'GitHub رفض العملية (غالبا تبدل المستودع أو ملف مرفوع ضاع). اضغط "جلب من GitHub" وعاود.' });
    }
    return res.status(502).json({ error: 'تعذر الاتصال بـ GitHub: ' + ((err && err.message) || 'خطأ غير معروف') });
  }
};
module.exports.validateJobs = validateJobs;
// كيتخدمو حتى فـ api/import.js (الاستيراد التلقائي)
module.exports.helpers = {
  getConfig,
  missingConfig,
  clientIp,
  failKey,
  tooManyFailures,
  registerFailure,
  readCurrentFile,
  commitFiles,
  MAX_JOBS_BYTES
};
