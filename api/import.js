'use strict';

// الاستيراد التلقائي ديال المباريات.
//  - لوحة الإدارة: action "extract" ➜ كيعمر الاستمارة من نص الإعلان و/أو PDF.
//  - الروبو (اللي كيخدم فالـ PC): "known" ➜ الروابط اللي ديجا عندنا،
//    و "add" ➜ كيقرا الإعلان وكيزيد المباراة لـ jobs.json.
//
// المتغيرات فـ Vercel:
//   GEMINI_API_KEY    : ضروري
//   IMPORT_ROBOT_KEY  : مفتاح الروبو (24 حرف على الأقل). بلا بيه الروبو ما يقدرش يزيد.
//   IMPORT_MODE       : "draft" (الافتراضي: المباريات الجديدة كتبقى مسودة حتى توافق عليها)
//                       أو "live" (كتبان فالموقع ديريكت)

const crypto = require('crypto');
const JobFormat = require('../public/job-format');
const rateLimit = require('./_rate-limit');
const adminAuth = require('./_admin-auth');
const publish = require('./publish');
const extractor = require('./_extract');

const H = publish.helpers;
const MAX_PDF_BYTES = 3 * 1024 * 1024;
const MAX_TEXT = 60000;
const ROBOT_DAILY_MAX = 40; // حد يومي باش حتى خطأ فالروبو ما يخسرش عليك Gemini

function robotKey() {
  const k = String(process.env.IMPORT_ROBOT_KEY || '').trim();
  return k.length >= 24 ? k : '';
}

function safeEqual(a, b) {
  const ha = crypto.createHash('sha256').update(String(a)).digest();
  const hb = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(ha, hb);
}

function isDraftMode() {
  return String(process.env.IMPORT_MODE || 'draft').trim().toLowerCase() !== 'live';
}

function readBody(req) {
  const body = req.body;
  if (body && typeof body === 'object') return body;
  if (typeof body === 'string') {
    try { return JSON.parse(body); } catch (e) { return {}; }
  }
  return {};
}

// رابط عمومي https فقط (ماشي localhost ولا شبكة داخلية)
function isPublicHttpsUrl(value) {
  let u;
  try { u = new URL(String(value || '')); } catch (e) { return false; }
  if (u.protocol !== 'https:' || u.username || u.password || u.port) return false;
  const h = u.hostname.toLowerCase();
  if (!h.includes('.') || h.endsWith('.local') || h.endsWith('.internal') || h === 'localhost') return false;
  if (/^\d+\.\d+\.\d+\.\d+$/.test(h) || h.includes(':') || h.startsWith('[')) return false;
  return true;
}

// كنحاولو نجيبو PDF الرسمي (بعض المواقع، بحال emploi-public.ma، ما كتجاوبش من برا المغرب)
async function downloadPdf(url, fetchImpl) {
  if (!isPublicHttpsUrl(url)) return null;
  try {
    const res = await (fetchImpl || fetch)(url, {
      redirect: 'follow',
      headers: { 'User-Agent': 'MobaratmarocBot/1.0 (+https://www.mobaratmaroc.com)' },
      signal: AbortSignal.timeout(15000)
    });
    if (!res.ok) return null;
    const len = Number(res.headers.get('content-length') || 0);
    if (len > MAX_PDF_BYTES) return null;
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length > MAX_PDF_BYTES || buf.slice(0, 4).toString('latin1') !== '%PDF') return null;
    return buf.toString('base64');
  } catch (e) {
    return null;
  }
}

function cleanPdf(b64) {
  if (typeof b64 !== 'string' || !b64) return '';
  const buf = Buffer.from(b64, 'base64');
  if (!buf.length || buf.length > MAX_PDF_BYTES || buf.slice(0, 4).toString('latin1') !== '%PDF') return null;
  return buf.toString('base64');
}

function normUrl(u) {
  return String(u || '').trim().replace(/[#?].*$/, '').replace(/\/+$/, '').toLowerCase();
}

function parseJobs(text) {
  const parsed = JSON.parse(text);
  return Array.isArray(parsed) ? parsed : (parsed && Array.isArray(parsed.jobs) ? parsed.jobs : []);
}

async function readInput(body, fetchImpl) {
  const text = typeof body.text === 'string' ? body.text.slice(0, MAX_TEXT) : '';
  const sourceUrl = isPublicHttpsUrl(body.sourceUrl) ? String(body.sourceUrl).trim() : '';
  const pdfUrl = isPublicHttpsUrl(body.pdfUrl) ? String(body.pdfUrl).trim() : '';
  let pdf = cleanPdf(body.pdf);
  if (pdf === null) return { error: 'الـ PDF ماشي صالح ولا كبير بزاف (3MB كحد أقصى).' };
  let pdfFetched = false;
  if (!pdf && pdfUrl) {
    pdf = await downloadPdf(pdfUrl, fetchImpl);
    pdfFetched = !!pdf;
  }
  if (!text.trim() && !pdf) return { error: 'ما كاين لا نص لا PDF نقراوه.' };
  return { text, sourceUrl, pdfUrl, pdf, pdfFetched };
}

async function authenticate(req, cfg, ip) {
  const key = robotKey();
  const given = req.headers && req.headers['x-robot-key'];
  if (given) {
    if (key && safeEqual(given, key)) return { ok: true, robot: true };
    return { ok: false };
  }
  const auth = await adminAuth.authenticate(req, cfg.password);
  if (auth.ok && auth.session) await rateLimit.reset(H.failKey(ip));
  return { ok: !!auth.ok, robot: false, session: auth.session, config: auth.config };
}

async function overRobotDailyLimit() {
  const day = new Date().toISOString().slice(0, 10);
  return (await rateLimit.increment('rl:import:day:' + day, 24 * 60 * 60 * 1000)) > ROBOT_DAILY_MAX;
}

async function addJob(cfg, input, fetchImpl) {
  // 1) واش عندنا هاد الإعلان ديجا؟
  const current = await H.readCurrentFile(cfg);
  const jobs = parseJobs(current.text);
  const key = normUrl(input.sourceUrl);
  if (key) {
    const existing = jobs.find((j) => j && normUrl(j.sourceUrl) === key);
    if (existing) return { status: 200, body: { ok: true, skipped: 'exists', id: existing.id } };
  }

  // 2) Gemini كيقرا الإعلان
  const result = await extractor.extract({ text: input.text, pdfBase64: input.pdf, sourceUrl: input.sourceUrl }, fetchImpl);
  if (!result.ok) return { status: result.status || 502, body: { error: result.error } };
  if (result.raw && result.raw.isConcours === false) {
    return { status: 200, body: { ok: true, skipped: 'not-concours' } };
  }
  const job = extractor.toJob(result.raw, { sourceUrl: input.sourceUrl, pdfUrl: input.pdfUrl, source: 'robot' });
  const draft = isDraftMode();
  if (draft) job.draft = true;
  while (jobs.some((j) => j && j.id === job.id)) job.id = job.id.slice(0, -4) + Math.random().toString(36).slice(2, 6);

  // 3) كنزيدوها فالأول وكننشرو
  const next = JobFormat.normalizeJobs([job].concat(jobs));
  const problem = publish.validateJobs(next);
  if (problem) return { status: 422, body: { error: problem } };
  const content = JSON.stringify(next, null, 2) + '\n';
  if (Buffer.byteLength(content, 'utf8') > H.MAX_JOBS_BYTES) return { status: 413, body: { error: 'jobs.json كبير بزاف.' } };
  const msg = (draft ? 'Robot: new draft concours ' : 'Robot: add concours ') + job.id;
  await H.commitFiles(cfg, content, [], undefined, msg);
  return { status: 200, body: { ok: true, added: true, id: job.id, draft, title: job.title } };
}

module.exports = async function handler(req, res, deps) {
  const fetchImpl = deps && deps.fetch;
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const cfg = H.getConfig();
  const missing = H.missingConfig(cfg);
  if (missing.length) return res.status(500).json({ error: 'الإعدادات ناقصة فـ Vercel: ' + missing.join(' , ') });

  const ip = H.clientIp(req);
  if (await H.tooManyFailures(ip)) {
    res.setHeader('Retry-After', '900');
    return res.status(429).json({ error: 'محاولات كثيرة غالطة. عاود من بعد 15 دقيقة.' });
  }
  const auth = await authenticate(req, cfg, ip);
  if (auth.config) return res.status(500).json({ error: 'ADMIN_TOTP_SECRET فـ Vercel غالط.' });
  if (!auth.ok) {
    await H.registerFailure(ip);
    return res.status(401).json({ error: 'ما عندكش الحق (كلمة السر أو مفتاح الروبو غالط).' });
  }
  if (auth.session) res.setHeader('X-Admin-Session', auth.session);

  const body = readBody(req);
  try {
    if (body.action === 'known') {
      const current = await H.readCurrentFile(cfg);
      const urls = parseJobs(current.text).map((j) => j && j.sourceUrl).filter(Boolean);
      return res.status(200).json({ sourceUrls: urls, mode: isDraftMode() ? 'draft' : 'live' });
    }

    if (body.action === 'extract' || body.action === 'add') {
      if (auth.robot && (await overRobotDailyLimit())) {
        return res.status(429).json({ error: 'الروبو وصل للحد ديال اليوم (' + ROBOT_DAILY_MAX + ').' });
      }
      const input = await readInput(body, fetchImpl);
      if (input.error) return res.status(400).json({ error: input.error });

      if (body.action === 'add') {
        if (!auth.robot) return res.status(403).json({ error: 'هاد العملية غير للروبو.' });
        let out;
        try {
          out = await addJob(cfg, input, fetchImpl);
        } catch (err) {
          // شي حد نشر فنفس اللحظة: كنعاودو مرة وحدة
          if (err && err.githubStatus === 422) out = await addJob(cfg, input, fetchImpl);
          else throw err;
        }
        return res.status(out.status).json(out.body);
      }

      const result = await extractor.extract({ text: input.text, pdfBase64: input.pdf, sourceUrl: input.sourceUrl }, fetchImpl);
      if (!result.ok) return res.status(result.status || 502).json({ error: result.error });
      const job = extractor.toJob(result.raw, { sourceUrl: input.sourceUrl, pdfUrl: input.pdfUrl });
      return res.status(200).json({
        job,
        isConcours: result.raw.isConcours !== false,
        pdfRead: !!input.pdf,
        pdfUnreachable: !!(input.pdfUrl && !input.pdf)
      });
    }

    return res.status(400).json({ error: 'عملية غير معروفة.' });
  } catch (err) {
    console.error('Import error:', err && err.message);
    return res.status(502).json({ error: 'تعذر الاتصال بـ GitHub: ' + ((err && err.message) || 'خطأ') });
  }
};

module.exports.isPublicHttpsUrl = isPublicHttpsUrl;
module.exports.normUrl = normUrl;
