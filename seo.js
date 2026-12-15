'use strict';

// صفحات المباريات المولّدة من السيرفر + sitemap + robots + ads.txt
// الهدف: محركات البحث تشوف كل مباراة كصفحة حقيقية بعنوانها ووصفها.

const fs = require('fs');
const path = require('path');

const SITE_NAME = 'Mobaratmaroc.com';
const HIDE_AFTER_DAYS = 30; // المباريات المنتهية كتبقى ظاهرة بعلامة "منتهية" هاد المدة، من بعد كتخرج
const JOBS_FILE = path.join(__dirname, 'jobs.json');
const ARTICLES_FILE = path.join(__dirname, 'articles.json');

const MONTHS = {
  'يناير': 1, 'جانفي': 1, 'فبراير': 2, 'فيفري': 2, 'مارس': 3,
  'أبريل': 4, 'ابريل': 4, 'أفريل': 4, 'ماي': 5, 'مايو': 5, 'يونيو': 6,
  'يوليوز': 7, 'يوليو': 7, 'غشت': 8, 'أغسطس': 8, 'اغسطس': 8,
  'شتنبر': 9, 'سبتمبر': 9, 'أكتوبر': 10, 'اكتوبر': 10,
  'نونبر': 11, 'نوفمبر': 11, 'دجنبر': 12, 'ديسمبر': 12
};
const MONTH_RE_SOURCE = '(\\d{1,2})\\s+(' + Object.keys(MONTHS).join('|') + ')\\s+(\\d{4})';

/* ---------- قراءة المباريات ---------- */

let cache = { at: 0, jobs: [] };

// المباريات اللي كتبان للزوار: بالشكل الموحد، وبلا المسودات
// (المسودات زادهم الروبو وباقي ما توافقاتش من لوحة الإدارة)
function publicJobs(list) {
  return (Array.isArray(list) ? list : [])
    .filter((j) => j && typeof j.id === 'string' && j.id && typeof j.title === 'string' && j.title)
    .filter((j) => j.draft !== true);
}

function loadJobs() {
  const now = Date.now();
  if (cache.jobs.length && now - cache.at < 60 * 1000) return cache.jobs;
  try {
    const raw = JSON.parse(fs.readFileSync(JOBS_FILE, 'utf8'));
    const list = Array.isArray(raw) ? raw : (raw && Array.isArray(raw.jobs) ? raw.jobs : []);
    cache = {
      at: now,
      jobs: publicJobs(list)
    };
  } catch (e) {
    console.error('jobs.json read error:', e && e.message);
  }
  return cache.jobs;
}

function findJob(id) {
  return loadJobs().find((j) => j.id === id) || null;
}

/* ---------- أدوات النصوص ---------- */

function esc(value) {
  return String(value == null ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function oneLine(text) {
  return String(text || '').replace(/\s+/g, ' ').trim();
}

function truncate(text, max) {
  const t = oneLine(text);
  return t.length > max ? t.slice(0, max - 1).trim() + '…' : t;
}

function safeHref(url) {
  const v = String(url || '').trim();
  if (/^https?:\/\//i.test(v)) return v;
  if (/^\/uploads\/\d{6}\/[A-Za-z0-9._-]+$/.test(v)) return v;
  return '';
}

function absoluteUrl(base, url) {
  const href = safeHref(url);
  if (!href) return '';
  return href.startsWith('/') ? base + href : href;
}

const LINK_RE = /(https?:\/\/[^\s<>"']+|www\.[^\s<>"']+|[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,})/gi;

// يحول الروابط والإيميلات داخل النص إلى روابط، مع تهريب كل شي
function linkify(text) {
  const s = String(text || '');
  let out = '';
  let last = 0;
  let m;
  LINK_RE.lastIndex = 0;
  while ((m = LINK_RE.exec(s)) !== null) {
    out += esc(s.slice(last, m.index));
    const raw = m[0];
    const clean = raw.replace(/[.,،؛:)\]]+$/, '');
    const trailing = raw.slice(clean.length);
    const isEmail = clean.indexOf('@') !== -1 && !/^(https?:\/\/|www\.)/i.test(clean);
    const href = isEmail ? 'mailto:' + clean : (/^https?:\/\//i.test(clean) ? clean : 'https://' + clean);
    out += '<a href="' + esc(href) + '"' + (isEmail ? '' : ' target="_blank" rel="noopener noreferrer"') + '>' +
      esc(clean) + '</a>' + esc(trailing);
    last = m.index + raw.length;
  }
  out += esc(s.slice(last));
  return out;
}

/* ---------- الآجال ---------- */

// أقصى تاريخ كيتلقى فخانة آخر أجل (deadlineDate إلا كان، وإلا من النص العربي)
function getDeadlineTs(job) {
  if (job.deadlineDate && /^\d{4}-\d{2}-\d{2}$/.test(job.deadlineDate)) {
    const t = Date.parse(job.deadlineDate + 'T00:00:00Z');
    if (!isNaN(t)) return t;
  }
  const text = String(job.deadline || '');
  const re = new RegExp(MONTH_RE_SOURCE, 'g');
  let best = null;
  let m;
  while ((m = re.exec(text)) !== null) {
    const t = Date.UTC(Number(m[3]), MONTHS[m[2]] - 1, Number(m[1]));
    if (best === null || t > best) best = t;
  }
  return best;
}

function expiryInfo(job, nowTs) {
  const ts = getDeadlineTs(job);
  if (ts === null) return { expired: false, days: 0 };
  const now = new Date(nowTs || Date.now());
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const days = Math.floor((today - ts) / 86400000);
  return { expired: days >= 1, days };
}

function isListed(job, nowTs) {
  const e = expiryInfo(job, nowTs);
  return !(e.expired && e.days > HIDE_AFTER_DAYS);
}

// المباريات المفتوحة أولا، ومن بعد المنتهية (اللي باقة ظاهرة)
function listedJobs(jobs, nowTs) {
  return jobs
    .map((job, index) => ({ job, index, expired: expiryInfo(job, nowTs).expired }))
    .filter((r) => isListed(r.job, nowTs))
    .sort((a, b) => (a.expired === b.expired ? a.index - b.index : (a.expired ? 1 : -1)));
}

/* ---------- حقن الـ SEO فصفحات HTML الثابتة ---------- */

function seoHead(base, pathname, extra) {
  const url = base + pathname;
  const e = extra || {};
  let out = '<link rel="canonical" href="' + esc(url) + '">\n' +
    '  <meta property="og:site_name" content="' + SITE_NAME + '">\n' +
    '  <meta property="og:locale" content="ar_MA">\n' +
    '  <meta property="og:type" content="website">\n' +
    '  <meta property="og:url" content="' + esc(url) + '">';
  if (e.title) out += '\n  <meta property="og:title" content="' + esc(e.title) + '">';
  if (e.description) out += '\n  <meta property="og:description" content="' + esc(e.description) + '">';
  return out;
}

const ICON_RULES = [
  ['justice', 'fa-scale-balanced', /العدل|القضائي/],
  ['health', 'fa-heart-pulse', /الصحة|الاستشفائي|المستشفى|مستشفى/],
  ['edu', 'fa-graduation-cap', /التعليم|التربية|جامعة|الجامعة|الأكاديمية|التكوين المهني/],
  ['security', 'fa-shield-halved', /السجون|الأمن|الدرك|الوقاية المدنية/],
  ['finance', 'fa-coins', /المالية|الاقتصاد|الضرائب|الجمارك|صندوق الإيداع/],
  ['interior', 'fa-landmark-flag', /الداخلية|الجماعات|جماعة|الإقليمي|عمالة|إقليم|جهة|ولاية|المجالس/],
  ['enterprise', 'fa-industry', /الشركة|المقاولات|المكتب الوطني|الوكالة|مؤسسة|غرفة/],
  ['public', 'fa-building-columns', /وزارة|المندوبية|الإدارة|الأمانة|التخطيط/]
];

const PLACEHOLDER_ORG = 'الجهة المنظمة';
function orgOf(j) {
  const o = String(j.org || j.organization || j.institution || j.ministry || '').trim();
  return o === PLACEHOLDER_ORG ? '' : o;
}

function jobIconHtml(j) {
  const org = String(j.org || j.organization || j.institution || j.ministry || '');
  const texts = [org, String(j.category || '')];
  let found = null;
  for (let t = 0; t < texts.length && !found; t++) {
    found = ICON_RULES.find((r) => r[2].test(texts[t])) || null;
  }
  if (!found) found = ['public', 'fa-building-columns'];
  return '<span class="job-ico ic-' + found[0] + '" aria-hidden="true"><i class="fa-solid ' + found[1] + '"></i></span>';
}

const AR_MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'ماي', 'يونيو', 'يوليوز', 'غشت', 'شتنبر', 'أكتوبر', 'نونبر', 'دجنبر'];
function publishedDate(j) {
  let m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String((j && j.date) || ''));
  if (!m) m = /^job-(\d{4})(\d{2})(\d{2})-/.exec(String((j && j.id) || ''));
  if (!m) return '';
  const mo = +m[2], d = +m[3];
  if (mo < 1 || mo > 12 || d < 1 || d > 31) return '';
  return d + ' ' + AR_MONTHS[mo - 1] + ' ' + m[1];
}

function renderIndexCards(jobs, nowTs) {
  return listedJobs(jobs, nowTs).map((r) => {
    const j = r.job;
    const org = orgOf(j);
    const href = '/job/' + encodeURIComponent(j.id);
    return '<div class="job-card' + (r.expired ? ' expired' : '') + '">' +
      '<div class="job-head">' + jobIconHtml(j) +
      '<h3 class="job-title"><a class="title-link" href="' + esc(href) + '">' + esc(j.title) + '</a>' +
      (r.expired ? ' <span class="expired-tag">منتهية</span>' : '') + '</h3></div>' +
      (org ? '<p><strong>الوزارة / المؤسسة:</strong> ' + esc(org) + '</p>' : '') +
      (j.deadline ? '<p><strong>آخر أجل:</strong> ' + esc(j.deadline) + '</p>' : '') +
      (publishedDate(j) ? '<p class="pub-date">🕒 نُشرت: ' + esc(publishedDate(j)) + '</p>' : '') +
      '<a class="btn" href="' + esc(href) + '">إقرا التفاصيل وسجل</a></div>';
  }).join('\n');
}

/* ---------- صفحة المباراة ---------- */

function collectPdfs(job) {
  const out = [];
  const add = (url, label) => {
    const href = safeHref(url);
    if (!href || out.some((x) => x.href === href)) return;
    out.push({ href, label: label && String(label).trim() ? String(label).trim() : 'تحميل ملف PDF ' + (out.length + 1) });
  };
  (Array.isArray(job.pdfs) ? job.pdfs : []).forEach((p) => {
    if (typeof p === 'string') add(p, '');
    else if (p && typeof p === 'object') add(p.url || p.pdfUrl || p.pdf_url || p.link || p.href, p.label || p.title || p.name);
  });
  add(job.pdf, job.pdfLabel);
  add(job.pdfUrl, job.pdfLabel);
  add(job.pdf_url, job.pdfLabel);
  return out;
}

function collectImages(job) {
  const out = [];
  const add = (url, label) => {
    const href = safeHref(url);
    if (!href || out.some((x) => x.href === href)) return;
    out.push({ href, label: label && String(label).trim() ? String(label).trim() : '' });
  };
  (Array.isArray(job.images) ? job.images : []).forEach((im) => {
    if (typeof im === 'string') add(im, '');
    else if (im && typeof im === 'object') add(im.url, im.label);
  });
  add(job.image, '');
  add(job.photo, '');
  return out;
}

// محتوى الخلية: [نص](رابط) أو رابط عادي كيولي رابط، وكل شي كيتهرّب
const CELL_LINK_RE = /\[([^\]]+)\]\(((?:https?:\/\/|\/uploads\/)[^\s)]+)\)|(https?:\/\/[^\s<>"']+)/g;

function renderCell(text) {
  const s = String(text == null ? '' : text);
  let out = '';
  let last = 0;
  let m;
  CELL_LINK_RE.lastIndex = 0;
  while ((m = CELL_LINK_RE.exec(s)) !== null) {
    out += esc(s.slice(last, m.index));
    const label = m[1] || 'اضغط هنا';
    const href = m[2] || m[3];
    const ext = /^https?:/i.test(href);
    out += '<a class="cell-link" href="' + esc(href) + '"' + (ext ? ' target="_blank" rel="noopener noreferrer"' : '') + '>' + esc(label) + '</a>';
    last = m.index + m[0].length;
  }
  return out + esc(s.slice(last));
}

// الخانة الفارغة تحت خانة عامرة كتندمج معاها (بحال Excel merged cells)
function tableBody(rows, deadlineCols) {
  const body = rows.slice(1);
  const width = rows[0].length;
  const anchors = new Array(width).fill(-1);
  const span = body.map(() => new Array(width).fill(1));
  const skip = body.map(() => new Array(width).fill(false));
  body.forEach((row, i) => {
    for (let c = 0; c < width; c++) {
      const v = String((row && row[c]) == null ? '' : row[c]).trim();
      if (v === '' && anchors[c] >= 0) {
        span[anchors[c]][c] += 1;
        skip[i][c] = true;
      } else {
        anchors[c] = v === '' ? -1 : i;
      }
    }
  });
  return body.map((row, i) => '<tr>' + rows[0].map((_, c) => {
    if (skip[i][c]) return '';
    const v = (row && row[c]) == null ? '' : row[c];
    const cls = deadlineCols.has(c) ? ' class="dl"' : '';
    const rs = span[i][c] > 1 ? ' rowspan="' + span[i][c] + '"' : '';
    return '<td' + cls + rs + '>' + renderCell(v) + '</td>';
  }).join('') + '</tr>').join('');
}

function renderTables(job) {
  return (Array.isArray(job.tables) ? job.tables : []).map((t) => {
    if (!t || !Array.isArray(t.rows) || t.rows.length < 1 || !Array.isArray(t.rows[0])) return '';
    const deadlineCols = new Set();
    t.rows[0].forEach((h, c) => { if (/أجل|اجل/.test(String(h))) deadlineCols.add(c); });
    const head = '<tr>' + t.rows[0].map((c) => '<th>' + esc(c) + '</th>').join('') + '</tr>';
    return '<div class="table-block">' +
      (t.title ? '<h3>' + esc(t.title) + '</h3>' : '') +
      '<div class="table-wrap"><table class="job-table"><thead>' + head + '</thead><tbody>' + tableBody(t.rows, deadlineCols) + '</tbody></table></div></div>';
  }).join('\n');
}

function renderSpecialties(job) {
  const list = Array.isArray(job.specialties) && job.specialties.length ? job.specialties
    : (Array.isArray(job.specializations) ? job.specializations : []);
  const rows = list.map((item) => {
    const s = typeof item === 'string' ? { name: item } : item;
    if (!s || !s.name) return '';
    const pdf = safeHref(s.pdfUrl);
    return '<div class="spec-row"><span>' + esc(s.name) + (s.count ? ' (' + esc(s.count) + ')' : '') + '</span>' +
      (pdf ? '<a class="pdf-btn" href="' + esc(pdf) + '" target="_blank" rel="noopener noreferrer">تحميل PDF</a>' : '') + '</div>';
  }).filter(Boolean);
  if (!rows.length) return '';
  return '<div class="spec-box"><h2>التخصصات والتفاصيل الإضافية</h2>' + rows.join('') + '</div>';
}

function listBlock(title, items) {
  const clean = (Array.isArray(items) ? items : []).map((x) => String(x || '').trim()).filter(Boolean);
  if (!clean.length) return '';
  return '<h2>' + esc(title) + '</h2><ul>' + clean.map((x) => '<li>' + linkify(x) + '</li>').join('') + '</ul>';
}

const PAGE_CSS = `
    * { box-sizing: border-box; }
    body { font-family: Tahoma, sans-serif; background: #f4f7f6; margin: 0; direction: rtl; }
    header { background: #1e3d59; color: #fff; padding: 20px; text-align: center; }
    header .site-title { margin: 0; font-size: 28px; font-weight: 700; }
    header p { margin: 6px 0 0; font-size: 14px; }
    header a { color: #fff; text-decoration: none; }
    .mm-nav { width: calc(100% - 24px); max-width: 1100px; margin: 14px auto 0; padding: 10px 16px; background: #1565c0;
      border-radius: 10px; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px;
      position: sticky; top: 0; z-index: 998; }
    .mm-nav-links { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; }
    .mm-brand { display: flex; align-items: center; gap: 8px; color: #fff !important; font-weight: 800; font-size: 15px; text-decoration: none; padding-inline-end: 12px; margin-inline-end: 2px; border-inline-end: 1px solid rgba(255,255,255,.35); white-space: nowrap; }
    .mm-brand img { width: 28px; height: 28px; border-radius: 7px; border: 2px solid #fff; background: #1565c0; }
    @media (max-width: 600px) { .mm-brand { font-size: 13px; padding-inline-end: 8px; } .mm-brand img { width: 24px; height: 24px; } }
    .mm-link { color: #fff; text-decoration: none; font-weight: bold; font-size: 14px; padding: 6px 12px; border-radius: 7px; }
    .mm-link:hover { background: rgba(255,255,255,.2); }
    .mm-icon-btn { width: 34px; height: 34px; border-radius: 8px; border: 1px solid rgba(255,255,255,.35);
      background: rgba(255,255,255,.14); color: #fff; font-size: 15px; text-decoration: none;
      display: inline-flex; align-items: center; justify-content: center; }
    .container { width: 88%; max-width: 850px; margin: 30px auto; }
    .card { background: #fff; padding: 24px; border-radius: 8px; box-shadow: 0 2px 6px rgba(0,0,0,.08); }
    .card h1 { margin-top: 0; color: #1e3d59; font-size: 22px; line-height: 1.6; }
    .card h2 { color: #1e3d59; font-size: 18px; margin: 22px 0 8px; }
    .card p, .card li { color: #333; font-size: 15px; line-height: 1.75; }
    .details { white-space: pre-line; color: #333; font-size: 15px; line-height: 1.8; margin: 8px 0; word-break: break-word; }
    .details a, .card li a { color: #0b5ed7; font-weight: 600; word-break: break-word; }
    .expired-banner { background: #fff3cd; border: 1px solid #ffe69c; color: #664d03; padding: 10px 14px; border-radius: 8px; margin: 10px 0; font-size: 14px; }
    .apply-box { background: #eef4f9; padding: 18px; border-radius: 8px; margin-top: 22px; }
    .btn { display: inline-block; margin-top: 10px; margin-left: 10px; padding: 10px 18px; background: #1e3d59; color: #fff;
      text-decoration: none; border-radius: 5px; font-weight: bold; font-size: 14px; }
    .btn-apply { background: #2e6f40; }
    .btn-blue { background: #0d6efd; }
    .btn-wa { background: #1fa855; }
    .share-row { margin: 14px 0 4px; }
    .article-body h2 { margin-top: 26px; }
    .article-body h3 { color: #1e3d59; font-size: 16px; margin: 18px 0 6px; }
    .article-body p { margin: 10px 0; }
    .article-body ul, .article-body ol { padding-right: 22px; }
    .article-fig { margin: 18px 0; text-align: center; }
    .article-fig img { max-width: 100%; height: auto; border-radius: 8px; border: 1px solid #e2e8f0; }
    .article-fig figcaption { font-size: 13px; color: #666; margin-top: 6px; }
    .pdf-card { display: flex; align-items: center; gap: 12px; background: #fff7f6; border: 1px solid #f3c9c4; border-radius: 10px; padding: 12px 14px; margin: 16px 0; }
    .pdf-card .pdf-ico { font-size: 28px; }
    .pdf-card .pdf-info { flex: 1; min-width: 0; }
    .pdf-card .pdf-info strong { display: block; font-size: 15px; overflow-wrap: anywhere; }
    .pdf-card .pdf-info small { color: #666; }
    .article-meta { color: #666; font-size: 13px; margin-bottom: 8px; }
    .article-card { background: #f8fafc; border: 1px solid #e2e8f0; border-right: 4px solid #1e3d59; border-radius: 8px; padding: 14px 16px; margin: 14px 0; }
    .article-card h2 { margin: 0 0 6px; font-size: 17px; }
    .article-card h2 a { color: #1e3d59; text-decoration: none; }
    .article-card p { margin: 4px 0; font-size: 14px; }
    .tag { display: inline-block; background: #e8f0fe; color: #1e3d59; font-size: 12px; padding: 2px 8px; border-radius: 10px; }
    .pdf-btn { display: inline-block; background: #c0392b; color: #fff; padding: 9px 16px; border-radius: 6px; text-decoration: none; font-weight: bold; font-size: 14px; }
    .pdf-list { display: flex; flex-direction: column; align-items: flex-start; gap: 8px; margin-top: 8px; }
    .spec-box { margin-top: 18px; padding: 14px; border-radius: 8px; background: #f8fafc; border: 1px solid #e2e8f0; }
    .spec-box h2 { margin-top: 0; }
    .spec-row { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px; padding: 10px 0; border-bottom: 1px solid #e2e8f0; }
    .spec-row:last-child { border-bottom: none; }
    .table-block { margin-top: 20px; }
    .table-block h3 { margin: 0 0 8px; color: #1e3d59; font-size: 17px; }
    .table-wrap { overflow-x: auto; border: 1px solid #e2e8f0; border-radius: 8px; }
    table.job-table { border-collapse: collapse; width: 100%; min-width: 320px; font-size: 14px; }
    table.job-table th, table.job-table td { border: 1px solid #e2e8f0; padding: 8px 10px; text-align: right; vertical-align: top; line-height: 1.6; }
    table.job-table th { background: #1e3d59; color: #fff; }
    table.job-table td { vertical-align: middle; text-align: center; background: #fff; }
    table.job-table td.dl { color: #d10000; font-weight: bold; }
    table.job-table a.cell-link { color: #0b5ed7; font-weight: bold; }
    .gallery { margin-top: 14px; margin-bottom: 18px; display: grid; gap: 14px; }
    .gallery figure { margin: 0; text-align: center; }
    .gallery img { max-width: 100%; height: auto; border-radius: 8px; border: 1px solid #cbd5e1; }
    .gallery figcaption { font-size: 13px; color: #555; margin-top: 6px; }
    .related { margin-top: 26px; }
    .related ul { padding-right: 20px; }
    .related a { color: #1e3d59; font-weight: bold; text-decoration: none; }
    footer { background: #1e3d59; color: #fff; text-align: center; padding: 18px; margin-top: 40px; }
    footer div { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px 20px; }
    footer a { color: #fff; text-decoration: none; font-weight: bold; font-size: 14px; padding: 2px 4px; }
    footer a:hover { text-decoration: underline; }
    @media (max-width: 600px) { .mm-nav { padding: 8px 10px; } .mm-link { font-size: 12.5px; padding: 5px 8px; } }
`;

function renderJobPage(job, ctx) {
  const base = ctx.base;
  const nowTs = ctx.nowTs;
  const url = base + '/job/' + encodeURIComponent(job.id);
  const org = orgOf(job);
  const details = String(job.description || job.req || job.details || '').trim();
  const exp = expiryInfo(job, nowTs);
  const noindex = exp.expired && exp.days > HIDE_AFTER_DAYS;

  const descParts = [];
  if (org) descParts.push(org);
  if (job.deadline) descParts.push('آخر أجل: ' + oneLine(job.deadline));
  if (details) descParts.push(oneLine(details));
  const description = truncate(descParts.join(' — '), 160);
  const titleTag = truncate(job.title, 70) + ' - ' + SITE_NAME;

  const images = collectImages(job);
  const ogImage = images.length ? absoluteUrl(base, images[0].href) : '';
  const pdfs = collectPdfs(job);

  const primary = safeHref(job.applyUrl || job.apply_url || job.url);
  const applyLinks = [];
  if (primary) applyLinks.push({ href: primary, label: 'الرابط الرسمي للترشيح (اضغط هنا)', cls: 'btn btn-apply' });
  const apply2 = safeHref(job.apply_url);
  if (apply2 && apply2 !== primary) applyLinks.push({ href: apply2, label: 'رابط التقديم (بوابة ثانية)', cls: 'btn btn-apply' });
  const form = safeHref(job.form_url);
  if (form && form !== primary) applyLinks.push({ href: form, label: 'الاستمارة الإلكترونية', cls: 'btn btn-blue' });

  const place = job.location || job.city || '';
  const positions = job.positions || job.posts || '';
  const facts = [];
  if (org) facts.push('<p><strong>المؤسسة المصدرة للإعلان:</strong> ' + esc(org) + '</p>');
  if (job.deadline) facts.push('<p><strong>آخر أجل لإيداع الترشيحات:</strong> ' + esc(job.deadline) + '</p>');
  if (job.examDate) facts.push('<p><strong>تاريخ المباراة:</strong> ' + esc(job.examDate) + '</p>');
  if (publishedDate(job)) facts.push('<p><strong>تاريخ النشر على الموقع:</strong> ' + esc(publishedDate(job)) + '</p>');
  if (place) facts.push('<p><strong>مكان التعيين / المباراة:</strong> ' + esc(place) + '</p>');
  if (positions) facts.push('<p><strong>عدد المناصب:</strong> ' + esc(positions) + '</p>');

  const related = listedJobs(loadJobs(), nowTs)
    .filter((r) => r.job.id !== job.id && !r.expired)
    .sort((a, b) => (b.job.category === job.category ? 1 : 0) - (a.job.category === job.category ? 1 : 0))
    .slice(0, 5);

  const lines = [];
  lines.push('<!DOCTYPE html>');
  lines.push('<html lang="ar" dir="rtl">');
  lines.push('<head>');
  lines.push('  <script>window.dataLayer = window.dataLayer || []; dataLayer.push({ \'gtm.start\': new Date().getTime(), event: \'gtm.js\' });</script>');
  lines.push('  <script async src="https://www.googletagmanager.com/gtm.js?id=GTM-TX38RWSL"></script>');
  lines.push('  <meta charset="UTF-8">');
  lines.push('  <meta name="viewport" content="width=device-width, initial-scale=1.0">');
  lines.push('  <title>' + esc(titleTag) + '</title>');
  lines.push('  <meta name="description" content="' + esc(description) + '">');
  lines.push('  <link rel="canonical" href="' + esc(url) + '">');
  if (noindex) lines.push('  <meta name="robots" content="noindex, follow">');
  lines.push('  <meta property="og:site_name" content="' + SITE_NAME + '">');
  lines.push('  <meta property="og:locale" content="ar_MA">');
  lines.push('  <meta property="og:type" content="article">');
  lines.push('  <meta property="og:url" content="' + esc(url) + '">');
  lines.push('  <meta property="og:title" content="' + esc(truncate(job.title, 90)) + '">');
  lines.push('  <meta property="og:description" content="' + esc(description) + '">');
  if (ogImage) lines.push('  <meta property="og:image" content="' + esc(ogImage) + '">');
  lines.push('  <meta name="twitter:card" content="' + (ogImage ? 'summary_large_image' : 'summary') + '">');
  lines.push('  <link rel="icon" type="image/png" sizes="48x48" href="/favicon-48.png">');
  lines.push('  <link rel="icon" type="image/png" sizes="96x96" href="/favicon-96.png">');
  lines.push('  <link rel="icon" type="image/png" sizes="192x192" href="/favicon-192.png">');
  lines.push('  <link rel="apple-touch-icon" href="/apple-touch-icon.png">');
  // بيانات "عرض شغل" (JobPosting): فقط من معلومات حقيقية، ومن غير راتب
  if (!exp.expired && org && !/نتائج|النتائج|الطعون|لوائح|اللوائح|استدعاء|الاستدعاء|مواعيد|مواعد|الناجحين|المقبولين|إعلان عن/.test(String(job.title || ''))) {
    const iso = (function () {
      let m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(job.date || ''));
      if (!m) m = /^job-(\d{4})(\d{2})(\d{2})-/.exec(String(job.id || ''));
      return m ? m[1] + '-' + m[2] + '-' + m[3] : '';
    })();
    const dts = getDeadlineTs(job);
    if (iso) {
      const desc = truncate(oneLine(details || job.title), 3000);
      const addr = { '@type': 'PostalAddress', addressCountry: 'MA' };
      if (place) addr.addressLocality = String(place).trim();
      const jp = {
        '@context': 'https://schema.org',
        '@type': 'JobPosting',
        title: job.title,
        description: desc,
        datePosted: iso,
        hiringOrganization: { '@type': 'Organization', name: org },
        jobLocation: { '@type': 'Place', address: addr },
        directApply: false,
        url: url
      };
      if (dts !== null) jp.validThrough = new Date(dts).toISOString().slice(0, 10) + 'T23:59:59+00:00';
      lines.push('  ' + jsonLd(jp));
    }
  }
  lines.push('  <style>' + PAGE_CSS + '  </style>');
  lines.push('</head>');
  lines.push('<body>');
  lines.push('  <header><div class="site-title"><a href="/">Mobaratmaroc.com</a></div><p>تفاصيل المباراة وإرشادات الترشيح</p></header>');
  lines.push('  <nav class="mm-nav" aria-label="التنقل الرئيسي">');
  lines.push('    <div class="mm-nav-links">');
  lines.push('      <a href="/" class="mm-brand" aria-label="مباريات المغرب - الرئيسية"><img src="/favicon-96.png" alt="" width="28" height="28"><span>مباريات المغرب</span></a>');
  lines.push('      <a href="/" class="mm-link">الرئيسية</a>');
  lines.push('      <a href="/#gov" class="mm-link">وظائف حكومية</a>');
  lines.push('      <a href="/#private" class="mm-link">وظائف خاصة</a>');
  lines.push('      <a href="/articles" class="mm-link">مقالات</a>');
  lines.push('      <a href="/cv" class="mm-link">أنشئ CV</a>');
  lines.push('    </div>');
  lines.push('    <div><a href="/#search" class="mm-icon-btn" title="البحث عن مباراة">🔍</a></div>');
  lines.push('  </nav>');
  lines.push('  <div class="container"><article class="card">');
  lines.push('    <h1>' + esc(job.title) + '</h1>');
  lines.push('    ' + shareButton(job.title, url));
  if (exp.expired) {
    lines.push('    <div class="expired-banner">⚠️ هاد المباراة سالات الآجال ديالها' +
      (job.deadline ? ' (' + esc(oneLine(job.deadline)) + ')' : '') + '. الإعلان معروض للاطلاع فقط.</div>');
  }
  facts.forEach((f) => lines.push('    ' + f));
  // الصورة (الإعلان الأصلي) كتبان أولا، وتحتها التفاصيل والجداول
  if (images.length) {
    lines.push('    <div class="gallery">' + images.map((im) =>
      '<figure><img src="' + esc(im.href) + '" alt="' + esc(im.label || job.title) + '" loading="lazy">' +
      (im.label && im.label !== 'صورة الإعلان' ? '<figcaption>' + esc(im.label) + '</figcaption>' : '') + '</figure>'
    ).join('') + '</div>');
    if (!details && !(Array.isArray(job.tables) && job.tables.length)) {
      lines.push('    <p class="expired-banner" style="background:#eef6ff;border-color:#bcd6f5;color:#1e3d59">📝 الإعلان الرسمي معروض فالصورة أعلاه. غادي نزيدو التفاصيل والجداول قريبا.</p>');
    }
  }
  if (details) lines.push('    <h2>التفاصيل والشروط</h2><div class="details">' + linkify(details) + '</div>');
  const cond = listBlock('الشروط', job.conditions);
  if (cond) lines.push('    ' + cond);
  const docs = listBlock('الوثائق المطلوبة', job.documents);
  if (docs) lines.push('    ' + docs);
  const tables = renderTables(job);
  if (tables) lines.push('    ' + tables);
  const spec = renderSpecialties(job);
  if (spec) lines.push('    ' + spec);
  if (pdfs.length) {
    lines.push('    <h2>ملفات الإعلانات (PDF)</h2><div class="pdf-list">' + pdfs.map((p) =>
      '<a class="pdf-btn" href="' + esc(p.href) + '" target="_blank" rel="noopener noreferrer">' + esc(p.label) + '</a>').join('') + '</div>');
  }
  const stepsHtml = listBlock('خطوات الترشيح', job.steps);
  if (stepsHtml) lines.push('    ' + stepsHtml);
  lines.push('    <div class="apply-box"><p style="margin-top:0"><strong>الترشيح كيتم عبر الرابط الرسمي ديال الجهة المنظمة:</strong></p>' +
    applyLinks.map((l) => '<a class="' + l.cls + '" href="' + esc(l.href) + '" target="_blank" rel="noopener noreferrer">' + esc(l.label) + '</a>').join('') +
    '<a class="btn" href="/">الرجوع إلى الصفحة الرئيسية</a>' + shareButton(job.title, url) + '</div>');
  if (related.length) {
    lines.push('    <div class="related"><h2>مباريات أخرى</h2><ul>' + related.map((r) =>
      '<li><a href="/job/' + esc(encodeURIComponent(r.job.id)) + '">' + esc(r.job.title) + '</a></li>').join('') + '</ul></div>');
  }
  lines.push('  </article></div>');
  lines.push('  <footer><p style="margin:0 0 8px;font-size:14px">جميع الحقوق محفوظة &copy; 2026 - Mobaratmaroc.com</p>' +
    '<div><a href="/">الرئيسية</a><a href="/cv">أنشئ CV</a><a href="/articles">مقالات</a><a href="/about.html">من نحن</a><a href="/contact.html">اتصل بنا</a><a href="/privacy-policy.html">سياسة الخصوصية</a></div></footer>');
  lines.push('</body>');
  lines.push('</html>');
  return lines.join('\n');
}


/* ---------- زر واتساب ---------- */

function shareButton(title, url) {
  const text = oneLine(title) + '\n' + url;
  return '<div class="share-row"><a class="btn btn-wa" href="https://wa.me/?text=' + encodeURIComponent(text) +
    '" target="_blank" rel="noopener noreferrer">📲 شارك على واتساب</a></div>';
}

/* ---------- المقالات ---------- */

let articlesCache = { at: 0, list: [] };

function loadArticles() {
  const now = Date.now();
  if (articlesCache.at && now - articlesCache.at < 60 * 1000) return articlesCache.list;
  let list = [];
  try {
    const raw = JSON.parse(fs.readFileSync(ARTICLES_FILE, 'utf8'));
    list = (Array.isArray(raw) ? raw : []).filter((a) => a && typeof a.slug === 'string' && typeof a.title === 'string' && typeof a.body === 'string');
  } catch (e) {
    list = [];
  }
  list.sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
  articlesCache = { at: now, list };
  return list;
}

function findArticle(slug) {
  return loadArticles().find((a) => a.slug === slug) || null;
}

// تنسيق داخل السطر: **غليظ** و [نص](رابط) ، وكل شي كيتهرّب
function inlineFmt(text) {
  const s = String(text || '');
  const re = /\[([^\]]+)\]\(((?:https?:\/\/|\/)[^\s)]+)\)|\*\*([^*]+)\*\*/g;
  let out = '';
  let last = 0;
  let m;
  while ((m = re.exec(s)) !== null) {
    out += esc(s.slice(last, m.index));
    if (m[3] !== undefined) {
      out += '<strong>' + esc(m[3]) + '</strong>';
    } else {
      const ext = /^https?:/i.test(m[2]);
      out += '<a href="' + esc(m[2]) + '"' + (ext ? ' target="_blank" rel="noopener noreferrer"' : '') + '>' + esc(m[1]) + '</a>';
    }
    last = m.index + m[0].length;
  }
  return out + esc(s.slice(last));
}

// صيغة بسيطة: ## عنوان ، ### عنوان صغير ، - نقطة ، 1. نقطة مرقمة ، سطر فارغ = فقرة جديدة
// وسائط: ![وصف](رابط-صورة)  و  !pdf[عنوان](رابط-pdf)  كل واحد فسطر لوحدو
const MEDIA_IMG_RE = /^!\[([^\]]*)\]\(([^\s)]+)\)$/;
const MEDIA_PDF_RE = /^!pdf\[([^\]]+)\]\(([^\s)]+)\)$/i;

function renderMedia(line) {
  let m = MEDIA_PDF_RE.exec(line);
  if (m) {
    const href = safeHref(m[2]);
    if (!href) return '';
    return '<div class="pdf-card"><span class="pdf-ico">📄</span><div class="pdf-info"><strong>' + esc(m[1]) + '</strong><small>ملف PDF</small></div>' +
      '<a class="pdf-btn" href="' + esc(href) + '" target="_blank" rel="noopener noreferrer" download>تحميل</a></div>';
  }
  m = MEDIA_IMG_RE.exec(line);
  if (m) {
    const src = safeHref(m[2]);
    if (!src) return '';
    const alt = m[1].trim();
    return '<figure class="article-fig"><img src="' + esc(src) + '" alt="' + esc(alt) + '" loading="lazy">' +
      (alt ? '<figcaption>' + esc(alt) + '</figcaption>' : '') + '</figure>';
  }
  return null;
}

function renderArticleBody(text) {
  const blocks = String(text || '').replace(/\r/g, '').split(/\n{2,}/);
  return blocks.map((block) => {
    const lines = block.split('\n').map((l) => l.trim()).filter(Boolean);
    if (!lines.length) return '';
    if (lines.every((l) => renderMedia(l) !== null)) return lines.map(renderMedia).join('');
    if (/^###\s+/.test(lines[0])) return '<h3>' + inlineFmt(lines[0].replace(/^###\s+/, '')) + '</h3>' + (lines.length > 1 ? '<p>' + inlineFmt(lines.slice(1).join(' ')) + '</p>' : '');
    if (/^##\s+/.test(lines[0])) return '<h2>' + inlineFmt(lines[0].replace(/^##\s+/, '')) + '</h2>' + (lines.length > 1 ? '<p>' + inlineFmt(lines.slice(1).join(' ')) + '</p>' : '');
    if (lines.every((l) => /^[-*•]\s+/.test(l))) return '<ul>' + lines.map((l) => '<li>' + inlineFmt(l.replace(/^[-*•]\s+/, '')) + '</li>').join('') + '</ul>';
    if (lines.every((l) => /^\d+[.)]\s+/.test(l))) return '<ol>' + lines.map((l) => '<li>' + inlineFmt(l.replace(/^\d+[.)]\s+/, '')) + '</li>').join('') + '</ol>';
    return '<p>' + inlineFmt(lines.join(' ')) + '</p>';
  }).join('\n');
}

function jsonLd(obj) {
  return '<script type="application/ld+json">' + JSON.stringify(obj).replace(/</g, '\\u003c') + '</script>';
}

function shell(opts) {
  const lines = [];
  lines.push('<!DOCTYPE html>');
  lines.push('<html lang="ar" dir="rtl">');
  lines.push('<head>');
  lines.push('  <script>window.dataLayer = window.dataLayer || []; dataLayer.push({ \'gtm.start\': new Date().getTime(), event: \'gtm.js\' });</script>');
  lines.push('  <script async src="https://www.googletagmanager.com/gtm.js?id=GTM-TX38RWSL"></script>');
  lines.push('  <meta charset="UTF-8">');
  lines.push('  <meta name="viewport" content="width=device-width, initial-scale=1.0">');
  lines.push('  <title>' + esc(opts.title) + '</title>');
  lines.push('  <meta name="description" content="' + esc(opts.description) + '">');
  lines.push('  <link rel="canonical" href="' + esc(opts.url) + '">');
  lines.push('  <meta property="og:site_name" content="' + SITE_NAME + '">');
  lines.push('  <meta property="og:locale" content="ar_MA">');
  lines.push('  <meta property="og:type" content="' + (opts.ogType || 'website') + '">');
  lines.push('  <meta property="og:url" content="' + esc(opts.url) + '">');
  lines.push('  <meta property="og:title" content="' + esc(opts.ogTitle || opts.title) + '">');
  lines.push('  <meta property="og:description" content="' + esc(opts.description) + '">');
  if (opts.ogImage) lines.push('  <meta property="og:image" content="' + esc(opts.ogImage) + '">');
  lines.push('  <meta name="twitter:card" content="' + (opts.ogImage ? 'summary_large_image' : 'summary') + '">');
  lines.push('  <link rel="icon" type="image/png" sizes="48x48" href="/favicon-48.png">');
  lines.push('  <link rel="icon" type="image/png" sizes="96x96" href="/favicon-96.png">');
  lines.push('  <link rel="icon" type="image/png" sizes="192x192" href="/favicon-192.png">');
  lines.push('  <link rel="apple-touch-icon" href="/apple-touch-icon.png">');
  if (opts.jsonld) lines.push('  ' + jsonLd(opts.jsonld));
  lines.push('  <style>' + PAGE_CSS + '  </style>');
  lines.push('</head>');
  lines.push('<body>');
  lines.push('  <header><div class="site-title"><a href="/">Mobaratmaroc.com</a></div><p>' + esc(opts.sub || '') + '</p></header>');
  lines.push('  <nav class="mm-nav" aria-label="التنقل الرئيسي"><div class="mm-nav-links"><a href="/" class="mm-brand" aria-label="مباريات المغرب - الرئيسية"><img src="/favicon-96.png" alt="" width="28" height="28"><span>مباريات المغرب</span></a>' +
    '<a href="/" class="mm-link">الرئيسية</a><a href="/#gov" class="mm-link">وظائف حكومية</a><a href="/#private" class="mm-link">وظائف خاصة</a><a href="/articles" class="mm-link">مقالات</a><a href="/cv" class="mm-link">أنشئ CV</a>' +
    '</div><div><a href="/#search" class="mm-icon-btn" title="البحث عن مباراة">🔍</a></div></nav>');
  lines.push('  <div class="container"><main class="card">');
  lines.push(opts.body);
  lines.push('  </main></div>');
  lines.push('  <footer><p style="margin:0 0 8px;font-size:14px">جميع الحقوق محفوظة &copy; 2026 - Mobaratmaroc.com</p>' +
    '<div><a href="/">الرئيسية</a><a href="/cv">أنشئ CV</a><a href="/articles">مقالات</a><a href="/about.html">من نحن</a><a href="/contact.html">اتصل بنا</a><a href="/privacy-policy.html">سياسة الخصوصية</a></div></footer>');
  lines.push('</body>');
  lines.push('</html>');
  return lines.join('\n');
}

function renderArticlesIndex(base) {
  const list = loadArticles();
  const cards = list.map((a) =>
    '<div class="article-card"><h2><a href="/articles/' + esc(encodeURIComponent(a.slug)) + '">' + esc(a.title) + '</a></h2>' +
    '<p class="article-meta">' + (a.category ? '<span class="tag">' + esc(a.category) + '</span> ' : '') + esc(a.date || '') + '</p>' +
    '<p>' + esc(a.description || '') + '</p></div>').join('\n');
  const body = '    <h1>مقالات ونصائح للمترشحين</h1>\n    <p>أدلة عملية حول الوثائق، الترشيح، والتحضير لمباريات التوظيف بالمغرب.</p>\n' +
    (cards || '    <p>غادي نزيدو مقالات قريبا.</p>');
  return shell({
    title: 'مقالات ونصائح لمباريات التوظيف بالمغرب - ' + SITE_NAME,
    description: 'أدلة ونصائح عملية للمترشحين لمباريات التوظيف بالمغرب: الوثائق المطلوبة، طريقة الترشيح، والتحضير للاختبارات.',
    url: base + '/articles',
    sub: 'مقالات ونصائح',
    body
  });
}

function renderArticlePage(a, base) {
  const url = base + '/articles/' + encodeURIComponent(a.slug);
  let ogSrc = a.image;
  if (!ogSrc) { const mm = /!\[[^\]]*\]\(([^\s)]+)\)/.exec(String(a.body || '')); if (mm) ogSrc = mm[1]; }
  const ogImage = ogSrc ? absoluteUrl(base, ogSrc) : '';
  const related = loadArticles().filter((x) => x.slug !== a.slug).slice(0, 4);
  const body = '    <article>\n' +
    '    <h1>' + esc(a.title) + '</h1>\n' +
    '    <p class="article-meta">' + (a.category ? '<span class="tag">' + esc(a.category) + '</span> ' : '') +
    'نُشر في ' + esc(a.date) + (a.updated && a.updated !== a.date ? ' · حُدّث في ' + esc(a.updated) : '') + '</p>\n' +
    '    ' + shareButton(a.title, url) + '\n' +
    (safeHref(a.image) ? '    <p><img src="' + esc(safeHref(a.image)) + '" alt="' + esc(a.title) + '" style="max-width:100%;height:auto;border-radius:8px"></p>\n' : '') +
    '    <div class="article-body">' + renderArticleBody(a.body) + '</div>\n' +
    '    <p class="article-meta" style="margin-top:22px">المرجع الوحيد هو الإعلان الرسمي للجهة المنظمة للمباراة. تأكد منو قبل أي ترشيح.</p>\n' +
    '    </article>' +
    (related.length ? '\n    <div class="related"><h2>مقالات أخرى</h2><ul>' + related.map((r) =>
      '<li><a href="/articles/' + esc(encodeURIComponent(r.slug)) + '">' + esc(r.title) + '</a></li>').join('') + '</ul></div>' : '');
  return shell({
    title: truncate(a.title, 70) + ' - ' + SITE_NAME,
    description: truncate(a.description, 160),
    url,
    ogType: 'article',
    ogTitle: truncate(a.title, 90),
    ogImage,
    sub: 'مقالات ونصائح',
    body,
    jsonld: {
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: truncate(a.title, 110),
      description: truncate(a.description, 200),
      inLanguage: 'ar',
      datePublished: a.date,
      dateModified: a.updated || a.date,
      mainEntityOfPage: url,
      publisher: { '@type': 'Organization', name: SITE_NAME }
    }
  });
}

/* ---------- sitemap / robots / ads.txt ---------- */

function xmlEsc(value) {
  return esc(value);
}

function renderSitemap(base, nowTs) {
  const urls = ['/', '/cv', '/articles', '/about.html', '/contact.html', '/privacy-policy.html'].map((p) => ({ loc: base + p }));
  loadArticles().forEach((a) => {
    const entry = { loc: base + '/articles/' + encodeURIComponent(a.slug) };
    const d = a.updated || a.date;
    if (d && /^\d{4}-\d{2}-\d{2}$/.test(d)) entry.lastmod = d;
    urls.push(entry);
  });
  listedJobs(loadJobs(), nowTs).forEach((r) => {
    const entry = { loc: base + '/job/' + encodeURIComponent(r.job.id) };
    const d = r.job.updatedAt ? new Date(r.job.updatedAt) : null;
    if (d && !isNaN(d.getTime())) entry.lastmod = d.toISOString().slice(0, 10);
    urls.push(entry);
  });
  return '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    urls.map((u) => '  <url><loc>' + xmlEsc(u.loc) + '</loc>' + (u.lastmod ? '<lastmod>' + u.lastmod + '</lastmod>' : '') + '</url>').join('\n') +
    '\n</urlset>\n';
}

function renderRobots(base) {
  return [
    'User-agent: *',
    'Allow: /',
    'Disallow: /api/',
    '',
    'User-agent: Mediapartners-Google',
    'Allow: /',
    '',
    'Sitemap: ' + base + '/sitemap.xml',
    ''
  ].join('\n');
}

// ADSENSE_PUB_ID مثال: pub-1234567890123456 (كيتزاد فـ Vercel من بعد قبول AdSense)
function renderAdsTxt() {
  const id = String(process.env.ADSENSE_PUB_ID || '').trim().replace(/^ca-/, '');
  if (!/^pub-\d{10,20}$/.test(id)) return '';
  return 'google.com, ' + id + ', DIRECT, f08c47fec0942fa0\n';
}

module.exports = {
  SITE_NAME,
  HIDE_AFTER_DAYS,
  loadJobs,
  publicJobs,
  findJob,
  esc,
  getDeadlineTs,
  expiryInfo,
  isListed,
  listedJobs,
  seoHead,
  renderIndexCards,
  loadArticles,
  findArticle,
  renderArticlesIndex,
  renderArticlePage,
  renderArticleBody,
  shareButton,
  renderJobPage,
  renderSitemap,
  renderRobots,
  renderAdsTxt
};
