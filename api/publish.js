'use strict';

// النشر الآمن لـ jobs.json إلى GitHub من جهة السيرفر.
// المتغيرات المطلوبة فـ Vercel (Settings > Environment Variables):
//   ADMIN_PASSWORD  : كلمة سر لوحة الإدارة (طويلة وصعبة)
//   GITHUB_TOKEN    : Fine-grained token، صلاحية Contents: Read and write على هاد المستودع فقط
//   GITHUB_OWNER    : اسم حساب GitHub
//   GITHUB_REPO     : اسم المستودع
// اختيارية: GITHUB_BRANCH (main) و GITHUB_FILE (jobs.json)

const crypto = require('crypto');

const MAX_BYTES = 2 * 1024 * 1024;
const FAIL_LIMIT = { windowMs: 15 * 60 * 1000, max: 8 };
const failures = new Map();

const URL_FIELDS = ['url', 'applyUrl', 'apply_url', 'form_url', 'pdf', 'pdfUrl', 'pdf_url', 'image', 'photo'];

function getConfig() {
  return {
    password: process.env.ADMIN_PASSWORD || '',
    token: process.env.GITHUB_TOKEN || '',
    owner: process.env.GITHUB_OWNER || '',
    repo: process.env.GITHUB_REPO || '',
    branch: process.env.GITHUB_BRANCH || 'main',
    file: process.env.GITHUB_FILE || 'jobs.json'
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

function tooManyFailures(ip) {
  const entry = failures.get(ip);
  if (!entry) return false;
  if (entry.resetAt <= Date.now()) {
    failures.delete(ip);
    return false;
  }
  return entry.count >= FAIL_LIMIT.max;
}

function registerFailure(ip) {
  const now = Date.now();
  const entry = failures.get(ip);
  if (!entry || entry.resetAt <= now) {
    failures.set(ip, { count: 1, resetAt: now + FAIL_LIMIT.windowMs });
  } else {
    entry.count += 1;
  }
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

function isBadUrl(value) {
  return typeof value === 'string' && value.trim() !== '' && !/^https?:\/\//i.test(value.trim());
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

    for (const field of URL_FIELDS) {
      if (isBadUrl(job[field])) return label + ': الرابط فـ "' + field + '" خاصو يبدا بـ https://';
    }
    if (Array.isArray(job.pdfs)) {
      for (const p of job.pdfs) {
        const u = typeof p === 'string' ? p : (p && p.url);
        if (isBadUrl(u)) return label + ': رابط PDF غير صالح.';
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
  }
  return '';
}

function contentsUrl(cfg, withRef) {
  const filePath = cfg.file.split('/').map(encodeURIComponent).join('/');
  const base = 'https://api.github.com/repos/' + encodeURIComponent(cfg.owner) + '/' +
    encodeURIComponent(cfg.repo) + '/contents/' + filePath;
  return withRef ? base + '?ref=' + encodeURIComponent(cfg.branch) : base;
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

async function readCurrentFile(cfg) {
  const response = await fetch(contentsUrl(cfg, true), {
    headers: ghHeaders(cfg),
    signal: AbortSignal.timeout(15000)
  });
  const json = await response.json().catch(() => ({}));
  if (!response.ok) {
    const err = new Error((json && json.message) || ('GitHub HTTP ' + response.status));
    err.githubStatus = response.status;
    throw err;
  }
  if (!json.content || json.encoding !== 'base64') {
    throw new Error('الملف كبير بزاف على GitHub API (أكثر من 1MB).');
  }
  const text = Buffer.from(json.content.replace(/\n/g, ''), 'base64').toString('utf8');
  return { sha: json.sha, text };
}

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');

  if (req.method !== 'GET' && req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const cfg = getConfig();
  const missing = missingConfig(cfg);
  if (missing.length) {
    console.error('Missing env vars:', missing.join(', '));
    return res.status(500).json({ error: 'الإعدادات ناقصة فـ Vercel: ' + missing.join(' , ') });
  }

  const ip = clientIp(req);
  if (tooManyFailures(ip)) {
    res.setHeader('Retry-After', '900');
    return res.status(429).json({ error: 'محاولات كثيرة غالطة. عاود من بعد 15 دقيقة.' });
  }

  const authHeader = String(req.headers.authorization || '');
  const provided = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : '';
  if (!provided || !safeEqual(provided, cfg.password)) {
    registerFailure(ip);
    return res.status(401).json({ error: 'كلمة السر غير صحيحة.' });
  }
  failures.delete(ip);

  try {
    if (req.method === 'GET') {
      const current = await readCurrentFile(cfg);
      let parsed;
      try { parsed = JSON.parse(current.text); } catch (e) {
        return res.status(500).json({ error: 'jobs.json فـ GitHub ما صالحش (JSON خاطئ).' });
      }
      const jobs = Array.isArray(parsed) ? parsed : (parsed && Array.isArray(parsed.jobs) ? parsed.jobs : []);
      return res.status(200).json({ jobs, sha: current.sha });
    }

    const body = readBody(req);
    const problem = validateJobs(body.jobs);
    if (problem) return res.status(400).json({ error: problem });

    const content = JSON.stringify(body.jobs, null, 2) + '\n';
    if (Buffer.byteLength(content, 'utf8') > MAX_BYTES) {
      return res.status(413).json({ error: 'الملف كبير بزاف.' });
    }

    const current = await readCurrentFile(cfg);
    if (body.baseSha && body.baseSha !== current.sha) {
      return res.status(409).json({
        error: 'الملف على GitHub تبدل من بعد ما جلبتيه. اضغط "جلب من GitHub" باش تاخد آخر نسخة قبل النشر.'
      });
    }

    const putResponse = await fetch(contentsUrl(cfg, false), {
      method: 'PUT',
      headers: ghHeaders(cfg),
      body: JSON.stringify({
        message: 'Update jobs.json via Mobaratmaroc Admin',
        content: Buffer.from(content, 'utf8').toString('base64'),
        sha: current.sha,
        branch: cfg.branch
      }),
      signal: AbortSignal.timeout(20000)
    });
    const putJson = await putResponse.json().catch(() => ({}));
    if (!putResponse.ok) {
      console.error('GitHub PUT failed:', putResponse.status, putJson && putJson.message);
      return res.status(502).json({ error: 'فشل النشر على GitHub: ' + ((putJson && putJson.message) || putResponse.status) });
    }

    return res.status(200).json({
      ok: true,
      sha: putJson.content && putJson.content.sha,
      commitUrl: putJson.commit && putJson.commit.html_url
    });
  } catch (err) {
    console.error('Publish handler error:', err && err.message);
    const status = err && err.githubStatus === 404 ? 404 : 502;
    const msg = err && err.githubStatus === 404
      ? 'ما تلقاش الملف أو المستودع على GitHub. تأكد من GITHUB_OWNER و GITHUB_REPO وصلاحيات الـ token.'
      : 'تعذر الاتصال بـ GitHub: ' + ((err && err.message) || 'خطأ غير معروف');
    return res.status(status).json({ error: msg });
  }
};
