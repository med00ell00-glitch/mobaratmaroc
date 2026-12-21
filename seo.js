'use strict';

// صفحات المباريات المولّدة من السيرفر + sitemap + robots + ads.txt
// الهدف: محركات البحث تشوف كل مباراة كصفحة حقيقية بعنوانها ووصفها.

const fs = require('fs');
const path = require('path');
const JobFormat = require('./public/job-format');
const JobFacets = require('./public/job-facets');

// سمية وحدة للموقع فكل بلاصة (العنوان، og:site_name، JSON-LD) باش Google يعرفها
const SITE_NAME = 'Mobaratmaroc';
const SITE_ALT_NAMES = ['Mobaratmaroc.com', 'مباريات المغرب', 'Mobarat Maroc'];
// صفحات الموقع فالشبكات الاجتماعية (كيبانو فالفوتر وفـ sameAs). رابط خاوي = ما كيبانش
const SOCIAL = {
  facebook: 'https://www.facebook.com/profile.php?id=61597570165963',
  whatsapp: 'https://whatsapp.com/channel/0029VbDjd9tIHphIcmcuDB0C'
};
// روابط المقالات القديمة (عشوائية) -> الروابط الجديدة (301)
const ARTICLE_REDIRECTS = {
  'article-mxko9s76': 'concours-ecrit-ou-selection-sur-dossier',
  'article-mxko624x': 'preparer-culture-generale-concours',
  'article-mxko1ox1': 'suivre-concours-ne-pas-rater-delai',
  'article-mxknwj0g': 'preparer-entretien-oral-concours',
  'article-mxjkszco': 'preparer-concours-emploi-maroc'
};
const HIDE_AFTER_DAYS = 30; // المباريات المنتهية كتبقى ظاهرة بعلامة "منتهية" هاد المدة، من بعد كتخرج
const JOBS_FILE = path.join(__dirname, 'jobs.json');
const ARTICLES_FILE = path.join(__dirname, 'articles.json');

/* ---------- قراءة المباريات ---------- */

let cache = { at: 0, jobs: [] };

function loadJobs() {
  const now = Date.now();
  if (cache.jobs.length && now - cache.at < 60 * 1000) return cache.jobs;
  try {
    const raw = JSON.parse(fs.readFileSync(JOBS_FILE, 'utf8'));
    const list = Array.isArray(raw) ? raw : (raw && Array.isArray(raw.jobs) ? raw.jobs : []);
    cache = {
      at: now,
      // normalizeJob: حتى إلا تزاد شي حقل بسمية قديمة فـ jobs.json، الصفحات كتقرا غير الأسماء الرسمية
      jobs: JobFormat.normalizeJobs(list)
        .filter((j) => j && typeof j.id === 'string' && j.id && typeof j.title === 'string' && j.title)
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

// أبعاد صورة محلية (JPEG/PNG/WebP/GIF) باش نزيدو og:image:width/height:
// فيسبوك كيبين الصورة من أول مشاركة بلا ما يستنى يحمّلها.
const imageSizeCache = new Map();
function readImageSize(buf) {
  if (buf.length > 24 && buf.readUInt32BE(0) === 0x89504e47) return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20), type: 'image/png' };
  if (buf.length > 10 && buf.toString('ascii', 0, 3) === 'GIF') return { width: buf.readUInt16LE(6), height: buf.readUInt16LE(8), type: 'image/gif' };
  if (buf.length > 30 && buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') {
    const kind = buf.toString('ascii', 12, 16);
    if (kind === 'VP8X') return { width: 1 + buf.readUIntLE(24, 3), height: 1 + buf.readUIntLE(27, 3), type: 'image/webp' };
    if (kind === 'VP8 ') return { width: buf.readUInt16LE(26) & 0x3fff, height: buf.readUInt16LE(28) & 0x3fff, type: 'image/webp' };
    if (kind === 'VP8L') { const b = buf.readUInt32LE(21); return { width: (b & 0x3fff) + 1, height: ((b >> 14) & 0x3fff) + 1, type: 'image/webp' }; }
    return null;
  }
  if (buf.length > 4 && buf[0] === 0xff && buf[1] === 0xd8) {
    let i = 2;
    while (i + 9 < buf.length) {
      if (buf[i] !== 0xff) { i++; continue; }
      const marker = buf[i + 1];
      if (marker === 0xff) { i++; continue; }
      if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) { i += 2; continue; }
      const len = buf.readUInt16BE(i + 2);
      if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
        return { width: buf.readUInt16BE(i + 7), height: buf.readUInt16BE(i + 5), type: 'image/jpeg' };
      }
      i += 2 + len;
    }
  }
  return null;
}
function localImageSize(src) {
  const href = String(src || '');
  if (!href.startsWith('/') || href.startsWith('//')) return null;
  const rel = decodeURIComponent(href.split(/[?#]/)[0]);
  if (imageSizeCache.has(rel)) return imageSizeCache.get(rel);
  let size = null;
  try {
    const root = path.join(__dirname, 'public');
    const file = path.join(root, rel);
    if (file.startsWith(root + path.sep)) size = readImageSize(fs.readFileSync(file));
  } catch (e) { size = null; }
  if (size && !(size.width > 0 && size.height > 0)) size = null;
  imageSizeCache.set(rel, size);
  return size;
}
function ogImageTags(ogImage, src, alt) {
  if (!ogImage) return [];
  const out = ['  <meta property="og:image" content="' + esc(ogImage) + '">'];
  const size = localImageSize(src);
  if (size) {
    out.push('  <meta property="og:image:type" content="' + size.type + '">');
    out.push('  <meta property="og:image:width" content="' + size.width + '">');
    out.push('  <meta property="og:image:height" content="' + size.height + '">');
  }
  if (alt) out.push('  <meta property="og:image:alt" content="' + esc(truncate(alt, 120)) + '">');
  return out;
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

// بداية نهار آخر أجل (deadline بصيغة YYYY-MM-DD)، أو null
const getDeadlineTs = JobFormat.deadlineTs;
const deadlineText = JobFormat.formatDeadline;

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
  // الصفحة الرئيسية: خانة البحث ديال الموقع فنتائج Google
  if (pathname === '/') {
    out += '\n  ' + jsonLd({
      '@context': 'https://schema.org',
      '@graph': [websiteLd(base), organizationLd(base)]
    });
  }
  return out;
}

function socialLinks() {
  return [SOCIAL.facebook, SOCIAL.whatsapp].filter(Boolean);
}

function organizationLd(base) {
  const org = {
    '@type': 'Organization',
    '@id': base + '/#organization',
    name: SITE_NAME,
    alternateName: SITE_ALT_NAMES,
    url: base + '/',
    logo: base + '/icon-512.png',
    email: 'mobaratmaroc.contact@gmail.com'
  };
  const same = socialLinks();
  if (same.length) org.sameAs = same;
  return org;
}

function websiteLd(base) {
  return {
    '@type': 'WebSite',
    '@id': base + '/#website',
    name: SITE_NAME,
    alternateName: SITE_ALT_NAMES,
    url: base + '/',
    inLanguage: 'ar',
    // بلا SearchAction: Google وقف هاد الخاصية، وكان كيدخل لرابط وهمي /?q={search_term_string}
    publisher: { '@id': base + '/#organization' }
  };
}

function orgOf(j) {
  return String(j.org || '').trim();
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

/* ---------- الشريط الفوقاني والفوتر (مشتركين بين كل الصفحات) ---------- */

// كيطبق الوضع الليلي قبل ما تترسم الصفحة (باش ما يبانش وميض أبيض)
const THEME_BOOT = '<script>try{var t=localStorage.getItem("mm_theme")||(localStorage.getItem("mm_theme_dark")==="1"?"dark":"");' +
  'if(!t&&window.matchMedia&&matchMedia("(prefers-color-scheme: dark)").matches)t="dark";' +
  'if(t)document.documentElement.setAttribute("data-theme",t)}catch(e){}</script>';

function headAssets() {
  return THEME_BOOT + '\n  <meta name="theme-color" content="#063a2c">' +
    '\n  <link rel="manifest" href="/manifest.webmanifest">' +
    '\n  <meta name="mobile-web-app-capable" content="yes">' +
    '\n  <meta name="apple-mobile-web-app-capable" content="yes">' +
    '\n  <meta name="apple-mobile-web-app-title" content="' + SITE_NAME + '">' +
    '\n  <meta name="application-name" content="' + SITE_NAME + '">' +
    '\n  <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">' +
    '\n  <link rel="preload" href="/fonts/ibm-plex-sans-arabic-arabic-400-normal.woff2" as="font" type="font/woff2" crossorigin>' +
    '\n  <link rel="stylesheet" href="/ui.css">';
}

const NAV_ITEMS = [
  ['jobs', '/', 'المباريات', '🏠'],
  ['search', '/#q', 'قلّب', '🔍'],
  // #saved ماشي ?tab=saved: باش Google ما يحسبهاش صفحة أخرى مكررة
  ['saved', '/#saved', 'المحفوظة', '⭐'],
  ['articles', '/articles', 'نصائح', '📚'],
  ['cv', '/cv', 'صاوب CV', '📄']
];

function topbarHtml(active) {
  const links = NAV_ITEMS.filter((n) => n[0] !== 'search' && n[0] !== 'saved')
    .map((n) => '<a href="' + n[1] + '"' + (n[0] === active ? ' aria-current="page"' : '') + '>' + n[2] + '</a>').join('');
  return '<header class="topbar"><div class="topbar-in">' +
    '<a class="brand" href="/" aria-label="' + SITE_NAME + ' - الرئيسية"><img src="/favicon-96.png" alt="" width="34" height="34">' +
    '<span><b>' + SITE_NAME + '</b><small>مباريات المغرب</small></span></a>' +
    '<nav class="nav" aria-label="القائمة الرئيسية">' + links + '</nav>' +
    '<button type="button" class="icon-btn" data-push-open hidden aria-label="الإشعارات">🔔</button>' +
    '<button type="button" class="icon-btn" data-theme-toggle aria-label="الوضع الليلي">🌙</button>' +
    '</div></header>';
}

// أزرار فيسبوك وقناة واتساب (غير إلا كان الرابط)
function socialHtml() {
  const items = [];
  if (SOCIAL.facebook) items.push('<a class="f-soc f-fb" href="' + esc(SOCIAL.facebook) + '" target="_blank" rel="noopener me">📘 تابعنا ففيسبوك</a>');
  if (SOCIAL.whatsapp) items.push('<a class="f-soc f-wa" href="' + esc(SOCIAL.whatsapp) + '" target="_blank" rel="noopener me">💬 قناة واتساب</a>');
  return items.length ? '<div class="f-social">' + items.join('') + '</div>' : '';
}

function footerHtml(active) {
  const bottom = NAV_ITEMS.map((n) => '<a href="' + n[1] + '"' + (n[0] === active ? ' aria-current="page"' : '') +
    ' data-nav="' + n[0] + '"><span aria-hidden="true">' + n[3] + '</span>' + n[2] + '</a>').join('');
  return '<footer class="site-footer pattern-band"><div class="footer-in">' +
    '<div class="f-brand"><b>' + SITE_NAME + '</b><p>كل مباريات التوظيف فالمغرب فبلاصة وحدة: الشروط، الوثائق، آخر أجل والرابط الرسمي. رجع كل نهار، ديما كاين الجديد.</p>' + socialHtml() + '</div>' +
    '<nav aria-label="روابط الموقع"><a href="/">المباريات</a><a href="/articles">نصائح</a><a href="/cv">صاوب CV</a>' +
    '<a href="/villes">المدن</a><a href="/secteurs">القطاعات</a>' +
    '<a href="/about.html">شكون حنا</a><a href="/contact.html">تواصل معانا</a><a href="/privacy-policy.html">الخصوصية</a>' +
    '<button type="button" class="f-app" data-app-install hidden>📲 ثبّت التطبيق</button>' +
    '<button type="button" class="f-app" data-push-open hidden>🔔 الإشعارات</button></nav>' +
    '<p class="f-copy">© 2026 ' + SITE_NAME + ' · موقع مستقل، الترشيح كيكون غير فالمواقع الرسمية.</p>' +
    '</div></footer>\n' +
    '<nav class="bottom-nav" aria-label="التنقل السريع">' + bottom + '</nav>\n' +
    '<script src="/ui.js" defer></script>\n' +
    '<script src="/app.js" defer></script>';
}

// كيعوض العلامات <!--mm:head--> و<!--mm:topbar:x--> و<!--mm:footer:x--> فالصفحات الثابتة
function applyChrome(html) {
  return String(html)
    .replace('<!--mm:head-->', () => headAssets())
    .replace(/<!--mm:topbar:([a-z]*)-->/, (m, k) => topbarHtml(k))
    .replace(/<!--mm:footer:([a-z]*)-->/, (m, k) => footerHtml(k));
}

/* ---------- بطاقات المباريات فالصفحة الرئيسية ---------- */

function shortDate(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ''));
  if (!m) return '';
  return (+m[3]) + ' ' + AR_MONTHS[+m[2] - 1];
}

// شارة الأجل: اللون حسب الأيام الباقية
function deadlineChip(j, nowTs) {
  const days = JobFacets.daysLeft(j.deadline, nowTs);
  if (days === null) {
    const note = oneLine(j.deadlineNote || '');
    return note ? '<span class="chip" data-dl-chip>📅 ' + esc(truncate(note, 34)) + '</span>' : '';
  }
  const cls = days < 0 ? 'chip' : (days <= 3 ? 'chip chip-danger' : (days <= 7 ? 'chip chip-warn' : 'chip chip-ok'));
  return '<span class="' + cls + '" data-dl-chip>' + (days < 0 ? '⛔ ' : '⏳ ') + esc(JobFacets.daysLeftText(days)) + '</span>';
}

function renderIndexCards(jobs, nowTs) {
  const now = nowTs || Date.now();
  return listedJobs(jobs, now).map((r) => {
    const j = r.job;
    const f = JobFacets.facetsOf(j);
    const org = orgOf(j);
    const href = '/job/' + encodeURIComponent(j.id);
    const dl = deadlineText(j);
    const cities = f.cities;
    const chips = [deadlineChip(j, now)];
    if (f.kind === 'results') chips.push('<span class="chip chip-brand">📋 لوائح ومواعيد</span>');
    if (cities.length) chips.push('<span class="chip">📍 ' + esc(cities[0].label) + (cities.length > 1 ? ' +' + (cities.length - 1) : '') + '</span>');
    if (f.positions) chips.push('<span class="chip">👥 ' + f.positions + ' منصب</span>');
    if (f.levels.length) chips.push('<span class="chip">🎓 ' + esc(f.levels[f.levels.length - 1].label) + (f.levels.length > 1 ? ' وكثر' : '') + '</span>');
    return '<article class="jc s-' + f.sector.key + (r.expired ? ' expired' : '') + '"' +
      ' data-id="' + esc(j.id) + '"' +
      ' data-sector="' + esc(f.sector.key) + '"' +
      ' data-cities="' + esc(cities.map((c) => c.key).join(' ')) + '"' +
      ' data-levels="' + esc(f.levels.map((l) => l.key).join(' ')) + '"' +
      ' data-kind="' + f.kind + '"' +
      ' data-dl="' + esc(JobFormat.isValidIso(j.deadline) ? j.deadline : '') + '"' +
      ' data-pub="' + esc(f.published) + '"' +
      ' data-pos="' + f.positions + '"' +
      ' data-s="' + esc(JobFacets.searchText(j)) + '">' +
      '<div class="jc-head"><span class="jc-ico" aria-hidden="true">' + f.sector.icon + '</span>' +
      '<div class="jc-org">' + esc(org || f.sector.label) + '<small>' + esc(f.sector.label) + '</small></div>' +
      '<button type="button" class="jc-fav" aria-pressed="false" aria-label="احفظ هاد المباراة" title="احفظ">☆</button></div>' +
      '<h3 class="jc-title"><a href="' + esc(href) + '">' + esc(j.title) + '</a></h3>' +
      '<div class="jc-chips">' + chips.filter(Boolean).join('') + '</div>' +
      '<div class="jc-foot">' +
      (dl ? '<span>📅 آخر أجل: ' + esc(truncate(oneLine(dl), 60)) + '</span>' : '<span></span>') +
      (f.published ? '<span>نُشرت ' + esc(shortDate(f.published)) + '</span>' : '') +
      '</div></article>';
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
  (Array.isArray(job.pdfs) ? job.pdfs : []).forEach((p) => { if (p) add(p.url, p.label); });
  return out;
}

function collectImages(job) {
  const out = [];
  const add = (url, label) => {
    const href = safeHref(url);
    if (!href || out.some((x) => x.href === href)) return;
    out.push({ href, label: label && String(label).trim() ? String(label).trim() : '' });
  };
  (Array.isArray(job.images) ? job.images : []).forEach((im) => { if (im) add(im.url, im.label); });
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
  const list = Array.isArray(job.specialties) ? job.specialties : [];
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
    .page { padding-top: 14px; }
    .crumbs { font-size: 13.5px; color: var(--muted); margin: 4px 0 10px; }
    .crumbs a { color: var(--muted); text-decoration: none; }
    .job-hero { padding: 18px 0 22px; }
    .job-hero .crumbs, .job-hero .crumbs a { color: rgba(255,255,255,.8); }
    .job-hero h1 { margin: 6px 0 10px; font-size: 26px; line-height: 1.55; font-weight: 700; }
    .job-hero .job-org { color: rgba(255,255,255,.88); }
    .job-hero .job-org .ico { background: rgba(255,255,255,.14); }
    .job-hero .chip { background: rgba(255,255,255,.14); color: #fff; }
    .job-hero .chip-danger { background: #fde8e6; color: #b42318; }
    .job-hero .chip-warn { background: #fff1dc; color: #8a4b00; }
    .job-hero .chip-ok { background: rgba(74, 222, 128, .2); color: #d5ffe6; }
    .job-hero-row { display: flex; gap: 18px; align-items: center; }
    .job-hero-row > div:first-child { flex: 1; min-width: 0; }
    .countdown { flex: none; width: 118px; text-align: center; padding: 14px 8px; border-radius: 18px; background: rgba(255,255,255,.1); border: 1px solid rgba(255,255,255,.22); animation: rise .5s both; }
    .countdown b { display: block; font-size: 40px; line-height: 1.05; font-weight: 700; color: #f3cf74; }
    .countdown span { font-size: 13px; opacity: .9; }
    .countdown.hot { background: rgba(214, 58, 64, .25); border-color: rgba(255, 160, 160, .5); }
    .countdown.hot b { color: #fff; }
    .countdown.off b { font-size: 30px; }
    .job-hero + .page { margin-top: -10px; }
    .crumbs a:hover { text-decoration: underline; }
    .card { background: var(--card); border: 1px solid var(--line); border-radius: var(--radius); padding: 20px; box-shadow: var(--shadow); }
    .card + .card { margin-top: 14px; }
    .card h1 { margin: 0 0 10px; font-size: 22px; line-height: 1.55; }
    .card.s-justice, .card.s-health, .card.s-edu, .card.s-security, .card.s-finance, .card.s-interior, .card.s-enterprise, .card.s-public, .card.s-other { border-top: 4px solid var(--sc); }
    .card { animation: rise .45s both; }
    .card h2 { font-size: 18px; margin: 24px 0 8px; }
    .card p, .card li { font-size: 16px; line-height: 1.8; }
    .job-org { display: flex; align-items: center; gap: 10px; color: var(--muted); font-weight: 600; margin-bottom: 8px; }
    .job-org .ico { width: 42px; height: 42px; border-radius: 12px; background: var(--brand-soft); display: inline-flex; align-items: center; justify-content: center; font-size: 22px; flex: none; }
    .chips { display: flex; flex-wrap: wrap; gap: 6px; margin: 10px 0 4px; }
    .facts { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 10px; margin: 16px 0 6px; }
    .card > .facts:first-child, .card > .expired-banner:first-child { margin-top: 0; }
    .fact { background: var(--bg); border: 1px solid var(--line); border-radius: 12px; padding: 10px 12px; }
    .fact small { display: block; color: var(--muted); font-size: 13px; }
    .fact b { display: block; font-size: 15.5px; line-height: 1.5; }
    .fact.urgent { border-color: var(--danger); background: var(--danger-soft); }
    .details { white-space: pre-line; font-size: 16px; line-height: 1.9; margin: 8px 0; word-break: break-word; }
    .details a, .card li a { color: var(--link); font-weight: 600; word-break: break-word; }
    .expired-banner { background: var(--warn-soft); border: 1px solid var(--warn); color: var(--warn); padding: 10px 14px; border-radius: 12px; margin: 10px 0; font-size: 15px; font-weight: 600; }
    .info-banner { background: var(--brand-soft); color: var(--text); border: 1px solid var(--line); padding: 10px 14px; border-radius: 12px; margin: 10px 0; }
    .apply-box { background: var(--brand-soft); padding: 18px; border-radius: var(--radius); margin-top: 22px; }
    .apply-box p { margin-top: 0; }
    .actions { display: flex; flex-wrap: wrap; gap: 8px; }
    .share-row { margin: 10px 0 4px; display: flex; flex-wrap: wrap; gap: 8px; }
    .apply-bar { display: none; }
    @media (max-width: 760px) {
      .apply-bar { display: flex; gap: 8px; position: fixed; left: 0; right: 0; bottom: calc(62px + env(safe-area-inset-bottom)); z-index: 55; padding: 8px 12px; transition: bottom .28s ease, padding .28s ease;
        background: var(--card); border-top: 1px solid var(--line); box-shadow: 0 -2px 10px rgba(0,0,0,.08); }
      .apply-bar .btn { flex: 1; min-height: 44px; font-size: 14.5px; padding: 8px 10px; }
      .apply-bar .btn-fav { flex: 0 0 52px; }
      body.has-apply-bar { padding-bottom: 130px; }
      .card { padding: 16px; border-radius: 12px; }
      .card h1 { font-size: 19.5px; }
      .job-hero { padding: 12px 0 20px; }
      .job-hero h1 { font-size: 20px; }
      .job-hero-row { flex-direction: column; align-items: stretch; gap: 12px; }
      .countdown { width: auto; display: flex; align-items: baseline; justify-content: center; gap: 8px; padding: 8px 12px; }
      .countdown b { display: inline; font-size: 28px; }
      .facts { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
      .fact { padding: 8px 10px; }
      .fact b { font-size: 14.5px; }
    }
    .article-body h2 { margin-top: 26px; }
    .article-body h3 { font-size: 17px; margin: 18px 0 6px; }
    .article-body p { margin: 10px 0; }
    .article-body ul, .article-body ol { padding-right: 22px; }
    .article-fig { margin: 18px 0; text-align: center; }
    .article-fig img { max-width: 100%; height: auto; border-radius: 10px; border: 1px solid var(--line); }
    .article-fig figcaption { font-size: 13px; color: var(--muted); margin-top: 6px; }
    .pdf-card { display: flex; align-items: center; gap: 12px; background: var(--danger-soft); border: 1px solid var(--line); border-radius: 12px; padding: 12px 14px; margin: 16px 0; }
    .pdf-card .pdf-ico { font-size: 28px; }
    .pdf-card .pdf-info { flex: 1; min-width: 0; }
    .pdf-card .pdf-info strong { display: block; font-size: 15px; overflow-wrap: anywhere; }
    .pdf-card .pdf-info small { color: var(--muted); }
    .article-meta { color: var(--muted); font-size: 13.5px; margin-bottom: 8px; }
    .article-list { display: grid; gap: 12px; }
    .article-card { background: var(--card); border: 1px solid var(--line); border-radius: var(--radius); padding: 16px; position: relative; }
    .article-card:hover { border-color: var(--brand); }
    .article-card h2 { margin: 0 0 6px; font-size: 17.5px; line-height: 1.6; }
    .article-card h2 a { color: var(--text); text-decoration: none; }
    .article-card h2 a::after { content: ""; position: absolute; inset: 0; }
    .article-card p { margin: 4px 0; font-size: 15px; color: var(--muted); }
    .tag { display: inline-block; background: var(--brand-soft); color: var(--brand); font-size: 12.5px; font-weight: 600; padding: 2px 10px; border-radius: 999px; }
    .pdf-btn { display: inline-flex; align-items: center; gap: 6px; min-height: 44px; background: var(--danger); color: #fff; padding: 9px 16px; border-radius: 12px; text-decoration: none; font-weight: 700; font-size: 15px; }
    .pdf-list { display: flex; flex-direction: column; align-items: flex-start; gap: 8px; margin-top: 8px; }
    .spec-box { margin-top: 18px; padding: 14px; border-radius: 12px; background: var(--bg); border: 1px solid var(--line); }
    .spec-box h2 { margin-top: 0; }
    .spec-row { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px; padding: 10px 0; border-bottom: 1px solid var(--line); }
    .spec-row:last-child { border-bottom: none; }
    .table-block { margin-top: 20px; }
    .table-block h3 { margin: 0 0 8px; font-size: 17px; }
    .table-wrap { overflow-x: auto; border: 1px solid var(--line); border-radius: 12px; }
    table.job-table { border-collapse: collapse; width: 100%; min-width: 320px; font-size: 14.5px; }
    table.job-table th, table.job-table td { border: 1px solid var(--line); padding: 8px 10px; text-align: right; vertical-align: top; line-height: 1.6; }
    table.job-table th { background: var(--brand); color: #fff; }
    table.job-table td { vertical-align: middle; text-align: center; background: var(--card); }
    table.job-table td.dl { color: var(--danger); font-weight: bold; }
    table.job-table a.cell-link { color: var(--link); font-weight: bold; }
    .gallery { margin-top: 14px; margin-bottom: 18px; display: grid; gap: 14px; }
    .gallery figure { margin: 0; text-align: center; }
    .gallery img { max-width: 100%; height: auto; border-radius: 10px; border: 1px solid var(--line); }
    .gallery figcaption { font-size: 13px; color: var(--muted); margin-top: 6px; }
    .related-list { display: grid; gap: 8px; padding: 0; margin: 8px 0 0; list-style: none; }
    .related-list a { display: block; padding: 10px 12px; border: 1px solid var(--line); border-radius: 12px; color: var(--text); text-decoration: none; font-weight: 600; font-size: 15px; line-height: 1.6; background: var(--card); }
    .related-list a:hover { border-color: var(--brand); }
    .related-list small { display: block; color: var(--muted); font-weight: 500; font-size: 13px; }
    .lp-links { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 10px; }
    .lp-links a { display: inline-flex; gap: 6px; align-items: center; padding: 7px 13px; border: 1px solid var(--line); border-radius: 999px; color: var(--text); text-decoration: none; font-weight: 600; font-size: 14.5px; background: var(--card); }
    .lp-links a:hover { border-color: var(--brand); }
    .lp-links a b { font-size: 12.5px; background: var(--brand-soft); color: var(--brand); border-radius: 999px; padding: 0 8px; }
    .lp-links a[aria-current] { background: var(--brand); color: #fff; border-color: var(--brand); }
`;

// الجهة الإدارية ديال كل مدينة (addressRegion فبيانات Google)
const REGION_CITIES = {
  'الرباط سلا القنيطرة': ['rabat', 'sale', 'temara', 'kenitra', 'khemisset', 'sidikacem', 'sidislimane'],
  'الدار البيضاء سطات': ['casa', 'mohammedia', 'nouaceur', 'mediouna', 'benslimane', 'berrechid', 'settat', 'eljadida', 'sidibennour'],
  'مراكش آسفي': ['marrakech', 'safi', 'essaouira', 'youssoufia', 'kelaa', 'chichaoua', 'haouz', 'benguerir'],
  'سوس ماسة': ['agadir', 'inezgane', 'taroudant', 'tiznit', 'chtouka', 'tata'],
  'كلميم واد نون': ['guelmim', 'tantan', 'sidiifni', 'assa'],
  'العيون الساقية الحمراء': ['laayoune', 'smara', 'boujdour'],
  'الداخلة وادي الذهب': ['dakhla'],
  'فاس مكناس': ['fes', 'meknes', 'ifrane', 'taza', 'sefrou', 'hajeb', 'taounate', 'boulemane', 'missour', 'moulayyacoub'],
  'طنجة تطوان الحسيمة': ['tanger', 'tetouan', 'larache', 'ksarkebir', 'chefchaouen', 'ouazzane', 'fnideq', 'mdiq', 'hoceima'],
  'الشرق': ['nador', 'driouch', 'oujda', 'berkane', 'taourirt', 'guercif', 'figuig', 'jerada'],
  'بني ملال خنيفرة': ['benimellal', 'khouribga', 'fkihbensalah', 'azilal', 'khenifra'],
  'درعة تافيلالت': ['errachidia', 'ouarzazate', 'zagora', 'tinghir', 'midelt']
};
const REGION_OF = {};
Object.keys(REGION_CITIES).forEach((r) => REGION_CITIES[r].forEach((c) => { REGION_OF[c] = r; }));

// بلا أجل معروف: من بعد هاد المدة ما كنبقاوش نقولو لـ Google بلي الترشيح مفتوح
const LD_MAX_DAYS_NO_DEADLINE = 45;
// إعلان جامع ديال عدة جماعات: Google باغي مشغل واحد فكل عرض، ما يمكنش نصرحو بيه كعرض واحد
const GROUP_ORG_RE = /^جماعات ترابية$/;

// عنوان العرض لـ Google: بلا سمية المؤسسة وبلا آخر أجل (قواعد Google)
function jobPostingTitle(job) {
  let t = oneLine(job.title).replace(/[\s.،,؛:–-]*آخر أجل[\s\S]*$/, '').trim();
  const m = /^([^:]{3,120}):\s*(.{8,})$/.exec(t);
  if (m) t = m[2].trim();
  return truncate(t, 110) || truncate(oneLine(job.title), 110);
}

// الوصف: التفاصيل، وإلا ما كانوش كنجمعو المعلومات من الجدول (Google ما كيقبلش وصف هو نفس العنوان)
function jobPostingDescription(job) {
  const parts = [];
  const details = String(job.details || '').trim();
  if (details) parts.push('<p>' + esc(details).replace(/\n{2,}/g, '</p><p>').replace(/\n/g, '<br>') + '</p>');
  if (details.length < 300) {
    if (!details) parts.push('<p>' + esc(oneLine(job.title)) + '</p>');
    (Array.isArray(job.tables) ? job.tables : []).forEach((t) => {
      const rows = (t && Array.isArray(t.rows) ? t.rows : [])
        .map((r) => (Array.isArray(r) ? r : []).map((c) => oneLine(c)).filter((c) => c && !/^https?:\/\//i.test(c)).join(' - '))
        .filter(Boolean);
      if (rows.length) parts.push((t.title ? '<p>' + esc(oneLine(t.title)) + '</p>' : '') + '<ul>' + rows.map((r) => '<li>' + esc(r) + '</li>').join('') + '</ul>');
    });
    const specs = (Array.isArray(job.specialties) ? job.specialties : [])
      .map((s) => oneLine(typeof s === 'string' ? s : (s && s.name) || '')).filter(Boolean);
    if (specs.length) parts.push('<ul>' + specs.map((s) => '<li>' + esc(s) + '</li>').join('') + '</ul>');
    const deadline = deadlineText(job);
    if (deadline) parts.push('<p>آخر أجل للترشيح: ' + esc(oneLine(deadline)) + '</p>');
  }
  return parts.join('');
}

// بيانات JobPosting لـ Google (غير للمباريات المفتوحة ديال التوظيف، ماشي اللوائح)
function jobPostingLd(job, url, f, exp, nowTs) {
  if (exp.expired || f.kind !== 'recruit') return null;
  let posted = f.published;
  if (!posted && job.updatedAt && !isNaN(new Date(job.updatedAt).getTime())) posted = new Date(job.updatedAt).toISOString().slice(0, 10);
  if (!posted) return null;
  const hasDeadline = JobFormat.isValidIso(job.deadline);
  if (!hasDeadline && (nowTs || Date.now()) - Date.parse(posted) > LD_MAX_DAYS_NO_DEADLINE * 86400000) return null;
  const org = orgOf(job) || String(job.ministry || '').trim();
  if (!org || GROUP_ORG_RE.test(org)) return null;
  // المدن المكتوبة فخانة المدينة كاملين، وإلا أول مدينة فالنص
  const real = (list) => list.filter((c) => c.key !== 'national');
  let cities = job.city ? real(JobFacets.citiesOf({ city: job.city })) : [];
  if (!cities.length) cities = real(f.cities).slice(0, 1);
  const place = (c) => {
    const address = { '@type': 'PostalAddress', addressCountry: 'MA' };
    if (c) {
      address.addressLocality = c.label;
      if (REGION_OF[c.key]) address.addressRegion = REGION_OF[c.key];
    }
    return { '@type': 'Place', address };
  };
  const ld = {
    '@context': 'https://schema.org',
    '@type': 'JobPosting',
    title: jobPostingTitle(job),
    description: jobPostingDescription(job),
    identifier: { '@type': 'PropertyValue', name: org, value: job.id },
    datePosted: posted,
    hiringOrganization: { '@type': 'Organization', name: org },
    jobLocation: cities.length > 1 ? cities.map(place) : place(cities[0]),
    employmentType: 'FULL_TIME',
    directApply: false,
    url
  };
  if (hasDeadline) ld.validThrough = job.deadline + 'T' + (job.deadlineTime || '23:59') + ':00+01:00';
  if (f.positions) ld.totalJobOpenings = f.positions;
  return ld;
}

function renderJobPage(job, ctx) {
  const base = ctx.base;
  const nowTs = ctx.nowTs;
  const url = base + '/job/' + encodeURIComponent(job.id);
  const org = orgOf(job);
  const details = String(job.details || '').trim();
  const deadline = deadlineText(job);
  const exp = expiryInfo(job, nowTs);
  const noindex = exp.expired && exp.days > HIDE_AFTER_DAYS;
  const f = JobFacets.facetsOf(job);
  const daysLeft = JobFacets.daysLeft(job.deadline, nowTs);

  const descParts = [];
  if (org) descParts.push(org);
  if (deadline) descParts.push('آخر أجل: ' + oneLine(deadline));
  if (details) descParts.push(oneLine(details));
  const description = truncate(descParts.join(' — '), 160);
  const titleTag = truncate(job.title, 70) + ' - ' + SITE_NAME;

  const images = collectImages(job);
  const ogImage = images.length ? absoluteUrl(base, images[0].href) : '';
  const pdfs = collectPdfs(job);

  const primary = safeHref(job.applyUrl);
  const applyLinks = [];
  if (primary) applyLinks.push({ href: primary, label: '✅ سجّل فالموقع الرسمي', cls: 'btn' });
  const form = safeHref(job.formUrl);
  if (form && form !== primary) applyLinks.push({ href: form, label: '📝 الاستمارة الإلكترونية', cls: 'btn btn-ghost' });

  const chips = [deadlineChip(job, nowTs)];
  if (f.kind === 'results') chips.push('<span class="chip chip-brand">📋 لوائح ومواعيد</span>');
  f.levels.forEach((l) => chips.push('<span class="chip">🎓 ' + esc(l.label) + '</span>'));

  const facts = [];
  const fact = (label, value, cls) => facts.push('<div class="fact' + (cls ? ' ' + cls : '') + '"><small>' + label + '</small><b>' + esc(value) + '</b></div>');
  if (deadline) fact('📅 آخر أجل للترشيح', oneLine(deadline), daysLeft !== null && daysLeft >= 0 && daysLeft <= 3 ? 'urgent' : '');
  if (job.examDate) fact('📝 تاريخ المباراة', job.examDate);
  if (job.city) fact('📍 المكان', job.city);
  else if (f.cities.length) fact('📍 المكان', f.cities.map((c) => c.label).join('، '));
  if (job.positions) fact('👥 عدد المناصب', job.positions);
  else if (f.positions) fact('👥 عدد المناصب', f.positions);
  if (publishedDate(job)) fact('🕒 تنشرات فالموقع', publishedDate(job));

  const related = listedJobs(loadJobs(), nowTs)
    .filter((r) => r.job.id !== job.id && !r.expired)
    .map((r) => ({ r, same: JobFacets.sectorOf(r.job).key === f.sector.key ? 1 : 0 }))
    .sort((a, b) => b.same - a.same)
    .slice(0, 6)
    .map((x) => x.r);

  const ld = jobPostingLd(job, url, f, exp, nowTs);

  const lines = [];
  lines.push('<!DOCTYPE html>');
  lines.push('<html lang="ar" dir="rtl">');
  lines.push('<head>');
  lines.push('  <script>window.dataLayer = window.dataLayer || []; dataLayer.push({ \'gtm.start\': new Date().getTime(), event: \'gtm.js\' });</script>');
  lines.push('  <script async src="https://www.googletagmanager.com/gtm.js?id=GTM-TX38RWSL"></script>');
  lines.push('  <meta charset="UTF-8">');
  lines.push('  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">');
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
  lines.push(...ogImageTags(ogImage, images.length ? images[0].href : '', job.title));
  lines.push('  <meta name="twitter:card" content="' + (ogImage ? 'summary_large_image' : 'summary') + '">');
  lines.push('  <link rel="icon" type="image/png" sizes="48x48" href="/favicon-48.png">');
  lines.push('  <link rel="icon" type="image/png" sizes="96x96" href="/favicon-96.png">');
  lines.push('  <link rel="icon" type="image/png" sizes="192x192" href="/favicon-192.png">');
  lines.push('  <link rel="apple-touch-icon" href="/apple-touch-icon.png">');
  lines.push('  ' + headAssets());
  if (ld) lines.push('  ' + jsonLd(ld));
  lines.push('  <style>' + PAGE_CSS + '  </style>');
  lines.push('</head>');
  lines.push('<body' + (applyLinks.length && !exp.expired ? ' class="has-apply-bar"' : '') + '>');
  lines.push('  ' + topbarHtml('jobs'));
  // الشريط الفوقاني ديال المباراة: المسار، المؤسسة، العنوان، والعداد ديال الأيام
  let countdown = '';
  if (daysLeft !== null && daysLeft >= 0) {
    countdown = '<div class="countdown' + (daysLeft <= 3 ? ' hot' : '') + '"><b>' + (daysLeft === 0 ? 'اليوم' : daysLeft) + '</b><span>' +
      (daysLeft === 0 ? 'آخر نهار للترشيح' : (daysLeft === 1 ? 'نهار باقي' : (daysLeft <= 10 ? 'أيام باقية' : 'يوم باقي'))) + '</span></div>';
  } else if (daysLeft !== null) {
    countdown = '<div class="countdown off"><b>⛔</b><span>سالات</span></div>';
  }
  lines.push('  <header class="job-hero pattern-band s-' + f.sector.key + '"><div class="wrap-narrow">');
  lines.push('    <nav class="crumbs" aria-label="مسار التصفح"><a href="/">المباريات</a> › <a href="' + esc(sectorPath(sectorByKey(f.sector.key))) + '">' + esc(f.sector.label) + '</a></nav>');
  lines.push('    <div class="job-hero-row"><div>');
  lines.push('    <div class="job-org"><span class="ico" aria-hidden="true">' + f.sector.icon + '</span><span>' + esc(org || f.sector.label) + '</span></div>');
  lines.push('    <h1>' + esc(job.title) + '</h1>');
  // العداد كيعوض شارة الأيام
  lines.push('    <div class="chips">' + chips.slice(countdown ? 1 : 0).filter(Boolean).join('') + '</div>');
  lines.push('    </div>' + countdown + '</div>');
  lines.push('  </div></header>');
  lines.push('  <main class="wrap-narrow page">');
  lines.push('    <article class="card s-' + f.sector.key + '">');
  if (exp.expired) {
    lines.push('    <div class="expired-banner">⛔ هاد المباراة سالات الآجال ديالها' +
      (deadline ? ' (' + esc(oneLine(deadline)) + ')' : '') + '. الإعلان باقي هنا غير للاطلاع.</div>');
  }
  if (facts.length) lines.push('    <div class="facts">' + facts.join('') + '</div>');
  const icsHref = !exp.expired && JobFormat.isValidIso(job.deadline) ? '/job/' + encodeURIComponent(job.id) + '/tadkir.ics' : '';
  lines.push('    ' + shareButton(job.title, url, job.id, icsHref));
  // الصورة (الإعلان الأصلي) كتبان أولا، وتحتها التفاصيل والجداول
  if (images.length) {
    lines.push('    <div class="gallery">' + images.map((im) =>
      '<figure><img src="' + esc(im.href) + '" alt="' + esc(im.label || job.title) + '" loading="lazy">' +
      (im.label && im.label !== 'صورة الإعلان' ? '<figcaption>' + esc(im.label) + '</figcaption>' : '') + '</figure>'
    ).join('') + '</div>');
    if (!details && !(Array.isArray(job.tables) && job.tables.length)) {
      lines.push('    <p class="info-banner">📝 الإعلان الرسمي معروض فالصورة. غادي نزيدو التفاصيل والجداول قريبا.</p>');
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
    lines.push('    <h2>ملفات الإعلان (PDF)</h2><div class="pdf-list">' + pdfs.map((p) =>
      '<a class="pdf-btn" href="' + esc(p.href) + '" target="_blank" rel="noopener noreferrer">📄 ' + esc(p.label) + '</a>').join('') + '</div>');
  }
  const stepsHtml = listBlock('خطوات الترشيح', job.steps);
  if (stepsHtml) lines.push('    ' + stepsHtml);
  lines.push('    <div class="apply-box"><p><strong>الترشيح كيكون غير فالموقع الرسمي ديال الجهة المنظمة:</strong></p><div class="actions">' +
    applyLinks.map((l) => '<a class="' + l.cls + '" href="' + esc(l.href) + '" target="_blank" rel="noopener noreferrer">' + esc(l.label) + '</a>').join('') +
    '<a class="btn btn-ghost" href="/">⬅️ مباريات أخرى</a></div></div>');
  lines.push('    </article>');
  if (related.length) {
    lines.push('    <section class="card"><h2 style="margin-top:0">مباريات مفتوحة أخرى</h2><ul class="related-list">' + related.map((r) => {
      const d = JobFacets.daysLeft(r.job.deadline, nowTs);
      return '<li><a href="/job/' + esc(encodeURIComponent(r.job.id)) + '">' + esc(r.job.title) +
        '<small>' + esc(orgOf(r.job)) + (d !== null ? ' · ' + esc(JobFacets.daysLeftText(d)) : '') + '</small></a></li>';
    }).join('') + '</ul></section>');
  }
  // روابط لصفحات المدينة والقطاع (كتعاون Google والزوار يلقاو مباريات بحالها)
  const seeAlso = f.cities.filter((c) => c.key !== 'national').slice(0, 4)
    .map((c) => LANDING_CITIES.find((x) => x.key === c.key)).filter(Boolean)
    .map((c) => '<a href="' + esc(cityPath(c)) + '">📍 مباريات ' + esc(c.label) + '</a>');
  const sec = sectorByKey(f.sector.key);
  seeAlso.push('<a href="' + esc(sectorPath(sec)) + '">' + sec.icon + ' مباريات ' + esc(sec.title) + '</a>');
  lines.push('    <section class="card"><h2 style="margin-top:0">شوف حتى</h2><div class="lp-links">' + seeAlso.join('') + '</div></section>');
  lines.push('  </main>');
  if (applyLinks.length && !exp.expired) {
    lines.push('  <div class="apply-bar"><a class="btn" href="' + esc(applyLinks[0].href) + '" target="_blank" rel="noopener noreferrer">✅ سجّل دابا</a>' +
      '<a class="btn btn-wa" href="' + esc(waHref(job.title, url)) + '" target="_blank" rel="noopener noreferrer">📲 واتساب</a>' +
      '<button type="button" class="btn btn-ghost btn-fav" data-save-job="' + esc(job.id) + '" aria-pressed="false" aria-label="احفظ">☆</button></div>');
  }
  lines.push('  ' + footerHtml('jobs'));
  lines.push('  <script>' + SAVE_JOB_JS + '</script>');
  lines.push('</body>');
  lines.push('</html>');
  return lines.join('\n');
}

// زر "احفظ" فصفحة المباراة (نفس اللائحة ديال الصفحة الرئيسية فـ localStorage)
const SAVE_JOB_JS = '(function(){var K="mm_saved";function get(){try{return JSON.parse(localStorage.getItem(K)||"[]")}catch(e){return[]}}' +
  'function paint(){var s=get();document.querySelectorAll("[data-save-job]").forEach(function(b){var on=s.indexOf(b.getAttribute("data-save-job"))!==-1;' +
  'b.setAttribute("aria-pressed",on?"true":"false");b.textContent=b.classList.contains("btn-fav")?(on?"★":"☆"):(on?"★ محفوظة":"☆ احفظها");}); }' +
  'document.addEventListener("click",function(e){var b=e.target.closest&&e.target.closest("[data-save-job]");if(!b)return;var id=b.getAttribute("data-save-job"),s=get(),i=s.indexOf(id);' +
  'if(i===-1)s.unshift(id);else s.splice(i,1);try{localStorage.setItem(K,JSON.stringify(s.slice(0,200)))}catch(err){}paint();});paint();})();';


/* ---------- زر واتساب ---------- */

function waHref(title, url) {
  return 'https://wa.me/?text=' + encodeURIComponent(oneLine(title) + '\n' + url);
}

function shareButton(title, url, saveId, icsHref) {
  return '<div class="share-row"><a class="btn btn-wa" href="' + esc(waHref(title, url)) +
    '" target="_blank" rel="noopener noreferrer">📲 شارك فواتساب</a>' +
    (saveId ? '<button type="button" class="btn btn-ghost" data-save-job="' + esc(saveId) + '" aria-pressed="false">☆ احفظها</button>' : '') +
    (icsHref ? '<a class="btn btn-ghost" href="' + esc(icsHref) + '" rel="nofollow">📅 فكّرني فالأجندة</a>' : '') +
    '</div>';
}

/* ---------- تذكير فالأجندة (.ics) ---------- */

function icsText(value) {
  return oneLine(value).replace(/\\/g, '\\\\').replace(/([,;])/g, '\\$1');
}

// السطور ديال ics ما خاصهاش تفوت 75 byte (العربية كتاخد 2 bytes للحرف)
function icsFold(line) {
  const out = [];
  let cur = '';
  let bytes = 0;
  for (const ch of line) {
    const b = Buffer.byteLength(ch);
    if (bytes + b > (out.length ? 74 : 75)) {
      out.push(cur);
      cur = '';
      bytes = 0;
    }
    cur += ch;
    bytes += b;
  }
  out.push(cur);
  return out.join('\r\n ');
}

function renderJobIcs(job, base, nowTs) {
  if (!JobFormat.isValidIso(job.deadline)) return null;
  const exp = expiryInfo(job, nowTs || Date.now());
  if (exp.expired) return null;
  const d = job.deadline.replace(/-/g, '');
  const next = new Date(Date.parse(job.deadline + 'T00:00:00Z') + 86400000).toISOString().slice(0, 10).replace(/-/g, '');
  const url = base + '/job/' + encodeURIComponent(job.id);
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
  const title = 'آخر أجل: ' + truncate(oneLine(job.title), 120);
  const desc = 'آخر أجل للترشيح' + (job.deadlineTime ? ' (قبل ' + job.deadlineTime + ')' : '') + '. التفاصيل والرابط الرسمي: ' + url;
  const alarm = (trigger, text) => ['BEGIN:VALARM', 'ACTION:DISPLAY', 'TRIGGER:' + trigger, 'DESCRIPTION:' + icsText(text), 'END:VALARM'];
  const lines = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Mobaratmaroc//AR', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    'UID:' + icsText(job.id) + '@mobaratmaroc.com',
    'DTSTAMP:' + stamp,
    'DTSTART;VALUE=DATE:' + d,
    'DTEND;VALUE=DATE:' + next,
    'SUMMARY:' + icsText(title),
    'DESCRIPTION:' + icsText(desc),
    'URL:' + url,
    'TRANSP:TRANSPARENT'
  ].concat(
    alarm('-P1DT15H', 'باقي جوج أيام على آخر أجل: ' + truncate(oneLine(job.title), 80)),
    alarm('-PT15H', 'غدا آخر أجل: ' + truncate(oneLine(job.title), 80)),
    ['END:VEVENT', 'END:VCALENDAR']
  );
  return lines.map(icsFold).join('\r\n') + '\r\n';
}

/* ---------- صفحة "ما كاينش الانترنت" ---------- */

function renderOfflinePage(base) {
  const body = '    <section class="card offline-card">' +
    '<div class="offline-ico" aria-hidden="true">📡</div>' +
    '<h2>ما كاينش الانترنت دابا</h2>' +
    '<p>هاد الصفحة ما تحفظاتش فتليفونك. ملي يرجع الانترنت، الصفحة غادي تحل بوحدها.</p>' +
    '<button type="button" class="btn" data-reload>🔄 عاود جرب</button>' +
    '<div id="offlineSaved" hidden><h3>الصفحات اللي تقدر تشوف بلا انترنت</h3><ul class="related-list" id="offlineList"></ul></div>' +
    '</section>\n' +
    '    <script>(function(){document.addEventListener("click",function(e){if(e.target.closest("[data-reload]"))location.reload();});' +
    'window.addEventListener("online",function(){location.reload();});' +
    'if(!window.caches)return;caches.keys().then(function(ks){return Promise.all(ks.filter(function(k){return k.indexOf("mm-pages-")===0}).map(function(k){return caches.open(k).then(function(c){return c.keys()})}))})' +
    '.then(function(all){var seen={},items=[];all.forEach(function(reqs){reqs.forEach(function(r){var u=new URL(r.url);if(u.pathname.indexOf("/job/")!==0||seen[u.pathname])return;seen[u.pathname]=1;items.push(u.pathname)})});' +
    'if(!items.length)return;var ul=document.getElementById("offlineList");items.slice(0,30).forEach(function(p){var li=document.createElement("li"),a=document.createElement("a");a.href=p;' +
    'var tl={};try{tl=JSON.parse(localStorage.getItem("mm_titles")||"{}")}catch(e){}a.textContent="📄 "+(tl[p]||decodeURIComponent(p.replace("/job/","")).replace(/^job-\\d+-/,"").replace(/-/g," "));li.appendChild(a);ul.appendChild(li)});document.getElementById("offlineSaved").hidden=false;}).catch(function(){})})();</script>';
  return shell({
    title: 'ما كاينش الانترنت - ' + SITE_NAME,
    description: 'ما كاينش الانترنت دابا.',
    url: base + '/offline',
    body,
    band: { title: '📡 بلا انترنت', sub: 'المباريات اللي شفتي قبل باقة كتبان' }
  }).replace('<meta name="description"', '<meta name="robots" content="noindex">\n  <meta name="description"');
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

// الرابط الجديد ديال مقال كان عندو رابط قديم، ولا null
function articleRedirect(slug) {
  const to = Object.prototype.hasOwnProperty.call(ARTICLE_REDIRECTS, slug) ? ARTICLE_REDIRECTS[slug] : null;
  return to && findArticle(to) ? to : null;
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
  lines.push('  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">');
  lines.push('  <title>' + esc(opts.title) + '</title>');
  lines.push('  <meta name="description" content="' + esc(opts.description) + '">');
  lines.push('  <link rel="canonical" href="' + esc(opts.url) + '">');
  lines.push('  <meta property="og:site_name" content="' + SITE_NAME + '">');
  lines.push('  <meta property="og:locale" content="ar_MA">');
  lines.push('  <meta property="og:type" content="' + (opts.ogType || 'website') + '">');
  lines.push('  <meta property="og:url" content="' + esc(opts.url) + '">');
  lines.push('  <meta property="og:title" content="' + esc(opts.ogTitle || opts.title) + '">');
  lines.push('  <meta property="og:description" content="' + esc(opts.description) + '">');
  lines.push(...ogImageTags(opts.ogImage, opts.ogImageSrc, opts.ogTitle || opts.title));
  lines.push('  <meta name="twitter:card" content="' + (opts.ogImage ? 'summary_large_image' : 'summary') + '">');
  lines.push('  <link rel="icon" type="image/png" sizes="48x48" href="/favicon-48.png">');
  lines.push('  <link rel="icon" type="image/png" sizes="96x96" href="/favicon-96.png">');
  lines.push('  <link rel="icon" type="image/png" sizes="192x192" href="/favicon-192.png">');
  lines.push('  <link rel="apple-touch-icon" href="/apple-touch-icon.png">');
  lines.push('  ' + headAssets());
  if (opts.jsonld) lines.push('  ' + jsonLd(opts.jsonld));
  lines.push('  <style>' + PAGE_CSS + '  </style>');
  lines.push('</head>');
  lines.push('<body>');
  lines.push('  ' + topbarHtml(opts.active || ''));
  if (opts.band) {
    lines.push('  <header class="job-hero pattern-band"><div class="wrap-narrow"><h1>' + esc(opts.band.title) + '</h1>' +
      (opts.band.sub ? '<p style="margin:0;opacity:.9">' + esc(opts.band.sub) + '</p>' : '') + '</div></header>');
  }
  lines.push('  <main class="wrap-narrow page">');
  lines.push(opts.body);
  lines.push('  </main>');
  lines.push('  ' + footerHtml(opts.active || ''));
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
  const body = '' +
    (cards ? '    <div class="article-list">' + cards + '</div>' : '    <p>غادي نزيدو مقالات قريبا.</p>');
  return shell({
    title: 'مقالات ونصائح لمباريات التوظيف بالمغرب - ' + SITE_NAME,
    description: 'أدلة ونصائح عملية للمترشحين لمباريات التوظيف بالمغرب: الوثائق المطلوبة، طريقة الترشيح، والتحضير للاختبارات.',
    url: base + '/articles',
    sub: 'مقالات ونصائح',
    active: 'articles',
    band: { title: '📚 مقالات ونصائح للمترشحين', sub: 'أدلة عملية على الوثائق، الترشيح، والتحضير لمباريات التوظيف فالمغرب.' },
    body
  });
}

function renderArticlePage(a, base) {
  const url = base + '/articles/' + encodeURIComponent(a.slug);
  let ogSrc = a.image;
  if (!ogSrc) { const mm = /!\[[^\]]*\]\(([^\s)]+)\)/.exec(String(a.body || '')); if (mm) ogSrc = mm[1]; }
  const ogImage = ogSrc ? absoluteUrl(base, ogSrc) : '';
  const related = loadArticles().filter((x) => x.slug !== a.slug).slice(0, 4);
  const body = '    <nav class="crumbs" aria-label="مسار التصفح"><a href="/">المباريات</a> › <a href="/articles">نصائح</a></nav>\n    <article class="card">\n' +
    '    <h1>' + esc(a.title) + '</h1>\n' +
    '    <p class="article-meta">' + (a.category ? '<span class="tag">' + esc(a.category) + '</span> ' : '') +
    'نُشر في ' + esc(a.date) + (a.updated && a.updated !== a.date ? ' · حُدّث في ' + esc(a.updated) : '') + '</p>\n' +
    '    ' + shareButton(a.title, url) + '\n' +
    (safeHref(a.image) ? '    <p><img src="' + esc(safeHref(a.image)) + '" alt="' + esc(a.title) + '" style="max-width:100%;height:auto;border-radius:10px"></p>\n' : '') +
    '    <div class="article-body">' + renderArticleBody(a.body) + '</div>\n' +
    '    <p class="article-meta" style="margin-top:22px">المرجع الوحيد هو الإعلان الرسمي للجهة المنظمة للمباراة. تأكد منو قبل أي ترشيح.</p>\n' +
    '    </article>' +
    (related.length ? '\n    <section class="card"><h2 style="margin-top:0">مقالات أخرى</h2><ul class="related-list">' + related.map((r) =>
      '<li><a href="/articles/' + esc(encodeURIComponent(r.slug)) + '">' + esc(r.title) + '</a></li>').join('') + '</ul></section>' : '');
  return shell({
    title: truncate(a.title, 70) + ' - ' + SITE_NAME,
    description: truncate(a.description, 160),
    url,
    ogType: 'article',
    ogTitle: truncate(a.title, 90),
    ogImage,
    ogImageSrc: ogSrc,
    sub: 'مقالات ونصائح',
    active: 'articles',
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
      publisher: { '@type': 'Organization', name: SITE_NAME, url: base + '/', logo: base + '/icon-512.png' }
    }
  });
}

/* ---------- صفحات المدن والقطاعات (مباريات مراكش، مباريات الصحة...) ---------- */

// روابط مفهومة للمدن (المفتاح ديال job-facets -> الرابط)
const CITY_SLUG_OVERRIDES = {
  casa: 'casablanca', benimellal: 'beni-mellal', fkihbensalah: 'fquih-ben-salah', sidikacem: 'sidi-kacem',
  sidislimane: 'sidi-slimane', sidibennour: 'sidi-bennour', kelaa: 'kelaa-des-sraghna', benguerir: 'ben-guerir',
  sidiifni: 'sidi-ifni', moulayyacoub: 'moulay-yacoub', ksarkebir: 'ksar-el-kebir', eljadida: 'el-jadida',
  hajeb: 'el-hajeb', hoceima: 'al-hoceima', tantan: 'tan-tan', chtouka: 'chtouka-ait-baha', mdiq: 'mdiq'
};
const SECTOR_SLUGS = {
  justice: 'justice', health: 'sante', edu: 'enseignement', security: 'securite', finance: 'finances',
  interior: 'collectivites-territoriales', enterprise: 'etablissements-publics', public: 'administrations', other: 'autres'
};
// اسم القطاع فالعنوان: "مباريات <...>"
const SECTOR_TITLES = {
  justice: 'العدل والقضاء', health: 'الصحة', edu: 'التعليم والتكوين', security: 'الأمن والوقاية المدنية والسجون',
  finance: 'المالية والجمارك والضرائب', interior: 'الجماعات الترابية والداخلية', enterprise: 'المؤسسات والمقاولات العمومية',
  public: 'الإدارات والوزارات', other: 'المنظمات الدولية والقطاع الخاص'
};

const LANDING_CITIES = JobFacets.CITIES.map((c) => ({ key: c.key, label: c.label, slug: CITY_SLUG_OVERRIDES[c.key] || c.key }));
const LANDING_SECTORS = JobFacets.SECTORS.map((sc) => ({
  key: sc.key, label: sc.label, icon: sc.icon, title: SECTOR_TITLES[sc.key] || sc.label, slug: SECTOR_SLUGS[sc.key] || sc.key
}));

function sectorByKey(key) { return LANDING_SECTORS.find((sc) => sc.key === key) || LANDING_SECTORS[LANDING_SECTORS.length - 1]; }
function cityBySlug(slug) { return LANDING_CITIES.find((c) => c.slug === slug) || null; }
function sectorBySlug(slug) { return LANDING_SECTORS.find((sc) => sc.slug === slug) || null; }
function cityPath(c) { return '/ville/' + c.slug; }
function sectorPath(sc) { return '/secteur/' + sc.slug; }

// المباريات اللي ظاهرين (مفتوحين أولا) ديال مدينة ولا قطاع
function landingJobs(kind, key, nowTs) {
  return listedJobs(loadJobs(), nowTs).filter((r) => {
    if (kind === 'city') return JobFacets.citiesOf(r.job).some((c) => c.key === key);
    return JobFacets.sectorOf(r.job).key === key;
  });
}

// عدد المباريات المفتوحة لكل مدينة/قطاع (للصفحات الجامعة والـ sitemap)
function landingCounts(kind, nowTs) {
  const counts = {};
  listedJobs(loadJobs(), nowTs).forEach((r) => {
    const keys = kind === 'city' ? JobFacets.citiesOf(r.job).map((c) => c.key) : [JobFacets.sectorOf(r.job).key];
    keys.forEach((k) => {
      if (!counts[k]) counts[k] = { open: 0, all: 0 };
      counts[k].all++;
      if (!r.expired) counts[k].open++;
    });
  });
  return counts;
}

function jobListItems(rows, nowTs) {
  return rows.map((r) => {
    const j = r.job;
    const d = JobFacets.daysLeft(j.deadline, nowTs);
    const dl = deadlineText(j);
    const meta = [orgOf(j)];
    if (d !== null) meta.push(JobFacets.daysLeftText(d));
    else if (dl) meta.push('آخر أجل: ' + truncate(oneLine(dl), 50));
    return '<li><a href="/job/' + esc(encodeURIComponent(j.id)) + '">' + esc(j.title) +
      '<small>' + esc(meta.filter(Boolean).join(' · ')) + '</small></a></li>';
  }).join('');
}

const LANDING_CSS = '\n    .lp-intro { color: var(--muted); line-height: 1.9; margin: 0 0 6px; }';

function landingLinks(kind, counts, currentKey) {
  const list = kind === 'city' ? LANDING_CITIES : LANDING_SECTORS;
  return '<div class="lp-links">' + list
    .filter((x) => counts[x.key] && counts[x.key].all)
    .sort((a, b) => counts[b.key].open - counts[a.key].open || counts[b.key].all - counts[a.key].all)
    .map((x) => '<a href="' + esc(kind === 'city' ? cityPath(x) : sectorPath(x)) + '"' + (x.key === currentKey ? ' aria-current="page"' : '') + '>' +
      (x.icon ? '<span aria-hidden="true">' + x.icon + '</span>' : '📍 ') + esc(kind === 'city' ? x.label : x.title) +
      (counts[x.key].open ? '<b>' + counts[x.key].open + '</b>' : '') + '</a>')
    .join('') + '</div>';
}

// "مباراة وحدة / جوج مباريات / 5 مباريات / 12 مباراة"
function countWord(n, one, plural) {
  if (n === 1) return one + ' وحدة';
  if (n === 2) return 'جوج ' + plural;
  return n + ' ' + (n >= 3 && n <= 10 ? plural : one);
}
const nJobs = (n) => countWord(n, 'مباراة', 'مباريات');
const nPosts = (n) => (n === 1 ? 'منصب واحد' : n === 2 ? 'جوج مناصب' : n + ' ' + (n <= 10 ? 'مناصب' : 'منصب'));

function yearOf(nowTs) { return new Date(nowTs || Date.now()).getUTCFullYear(); }

// صفحة "مباريات <مدينة>" ولا "مباريات <قطاع>"
// صفحة مدينة فيها مباراة وحدة كتكون نسخة تقريبا من صفحات مدن أخرى، وGoogle ما كيدخلهاش.
// كتبقى خدامة للزوار، وكترجع لـ Google بوحدها ملي توصل لهاد العدد
const MIN_CITY_JOBS_TO_INDEX = 2;
function landingIndexable(kind, count) {
  return count >= (kind === 'city' ? MIN_CITY_JOBS_TO_INDEX : 1);
}

function renderLandingPage(kind, item, base, nowTs) {
  const now = nowTs || Date.now();
  const year = yearOf(now);
  const isCity = kind === 'city';
  const name = isCity ? item.label : item.title;
  const pathName = isCity ? cityPath(item) : sectorPath(item);
  const url = base + pathName;
  const rows = landingJobs(kind, item.key, now);
  const open = rows.filter((r) => !r.expired);
  const closed = rows.filter((r) => r.expired);
  const positions = open.reduce((n, r) => n + JobFacets.positionsOf(r.job), 0);
  const where = isCity ? 'ف ' + name : 'ف قطاع ' + name;

  const title = 'مباريات ' + name + ' ' + year + ': آخر مباريات التوظيف ' + where + ' - ' + SITE_NAME;
  const description = open.length
    ? nJobs(open.length) + ' مفتوحة دابا ' + where + (positions ? ' (' + nPosts(positions) + ')' : '') +
      ': الشروط، الوثائق، آخر أجل والرابط الرسمي للترشيح. كل مباريات ' + name + ' ' + year + ' فبلاصة وحدة.'
    : 'مباريات التوظيف ' + where + ' ' + year + ': الإعلانات الجديدة، الشروط، الوثائق وآخر أجل للترشيح، كتحدث كل نهار.';

  const intro = isCity
    ? 'هنا كتلقى مباريات التوظيف العمومية اللي فيها مناصب ف ' + name + ' والنواحي: الجماعات، المستشفيات، الإدارات والمؤسسات العمومية. ' +
      'كل مباراة فيها الشروط، الوثائق المطلوبة، آخر أجل والرابط الرسمي. شوف حتى المباريات الوطنية حيت كتقبل المترشحين من كل المدن.'
    : 'هنا كتلقى مباريات التوظيف ف قطاع ' + name + ' بالمغرب: الإعلانات الجديدة، عدد المناصب، الشروط، الوثائق وآخر أجل، مع الرابط الرسمي للترشيح.';

  const counts = landingCounts(kind, now);
  const otherCounts = landingCounts(isCity ? 'sector' : 'city', now);
  const body = '    <nav class="crumbs" aria-label="مسار التصفح"><a href="/">المباريات</a> › <a href="' + (isCity ? '/villes' : '/secteurs') + '">' +
      (isCity ? 'المدن' : 'القطاعات') + '</a> › ' + esc(name) + '</nav>\n' +
    '    <section class="card"><p class="lp-intro">' + esc(intro) + '</p></section>\n' +
    '    <section class="card"><h2 style="margin-top:0">✅ المباريات المفتوحة ' + esc(where) + ' (' + open.length + ')</h2>' +
    (open.length ? '<ul class="related-list">' + jobListItems(open, now) + '</ul>'
      : '<p class="lp-intro">ما كايناش دابا مباراة مفتوحة ' + esc(where) + '. رجع من بعد، ولا شوف <a href="/">كل المباريات</a>.</p>') +
    '</section>\n' +
    (closed.length ? '    <section class="card"><h2 style="margin-top:0">⛔ مباريات سالات مؤخرا</h2><ul class="related-list">' + jobListItems(closed, now) + '</ul></section>\n' : '') +
    '    <section class="card"><h2 style="margin-top:0">' + (isCity ? '📍 مباريات ف مدن أخرى' : '🏢 قطاعات أخرى') + '</h2>' + landingLinks(kind, counts, item.key) +
    '<h2>' + (isCity ? '🏢 المباريات حسب القطاع' : '📍 المباريات حسب المدينة') + '</h2>' + landingLinks(isCity ? 'sector' : 'city', otherCounts, '') + '</section>';

  const html = shell({
    title,
    description: truncate(description, 160),
    url,
    active: 'jobs',
    band: { title: (isCity ? '📍 ' : (item.icon || '') + ' ') + 'مباريات ' + name + ' ' + year, sub: open.length ? nJobs(open.length) + ' مفتوحة دابا' + (positions ? ' · ' + nPosts(positions) : '') : 'آخر مباريات التوظيف ' + where },
    body,
    jsonld: {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'CollectionPage', name: 'مباريات ' + name + ' ' + year, url, inLanguage: 'ar',
          isPartOf: { '@type': 'WebSite', name: SITE_NAME, url: base + '/' }
        },
        {
          '@type': 'BreadcrumbList', itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'المباريات', item: base + '/' },
            { '@type': 'ListItem', position: 2, name: isCity ? 'المدن' : 'القطاعات', item: base + (isCity ? '/villes' : '/secteurs') },
            { '@type': 'ListItem', position: 3, name: 'مباريات ' + name, item: url }
          ]
        }
      ]
    }
  }).replace('  </style>', LANDING_CSS + '\n  </style>');
  return landingIndexable(kind, rows.length) ? html : html.replace('<meta name="description"', '<meta name="robots" content="noindex, follow">\n  <meta name="description"');
}

// الصفحة الجامعة: /villes ولا /secteurs
function renderLandingHub(kind, base, nowTs) {
  const now = nowTs || Date.now();
  const year = yearOf(now);
  const isCity = kind === 'city';
  const counts = landingCounts(kind, now);
  const body = '    <nav class="crumbs" aria-label="مسار التصفح"><a href="/">المباريات</a> › ' + (isCity ? 'المدن' : 'القطاعات') + '</nav>\n' +
    '    <section class="card"><p class="lp-intro">' + (isCity
      ? 'ختار المدينة ديالك وشوف كل مباريات التوظيف اللي فيها مناصب تما. الرقم هو عدد المباريات المفتوحة دابا.'
      : 'ختار القطاع اللي كيهمك وشوف كل مباريات التوظيف ديالو. الرقم هو عدد المباريات المفتوحة دابا.') + '</p>' +
    landingLinks(kind, counts, '') + '</section>\n' +
    '    <section class="card"><h2 style="margin-top:0">' + (isCity ? '🏢 المباريات حسب القطاع' : '📍 المباريات حسب المدينة') + '</h2>' +
    landingLinks(isCity ? 'sector' : 'city', landingCounts(isCity ? 'sector' : 'city', now), '') + '</section>';
  return shell({
    title: (isCity ? 'مباريات التوظيف حسب المدينة ' + year + ': الرباط، الدار البيضاء، مراكش، فاس...' : 'مباريات التوظيف حسب القطاع ' + year + ': الصحة، التعليم، الجماعات...') + ' - ' + SITE_NAME,
    description: isCity ? 'كل مباريات التوظيف بالمغرب مقسمة حسب المدينة: شوف المباريات المفتوحة ف مدينتك، الشروط وآخر أجل.'
      : 'كل مباريات التوظيف بالمغرب مقسمة حسب القطاع: الصحة، التعليم، الجماعات، المالية، الأمن والمؤسسات العمومية.',
    url: base + (isCity ? '/villes' : '/secteurs'),
    active: 'jobs',
    band: { title: isCity ? '📍 المباريات حسب المدينة' : '🏢 المباريات حسب القطاع', sub: 'ختار وشوف المباريات المفتوحة' },
    body
  }).replace('  </style>', LANDING_CSS + '\n  </style>');
}

// روابط الصفحات اللي فيها مباريات (للـ sitemap)
function landingSitemapPaths(nowTs) {
  const out = ['/villes', '/secteurs'];
  const cc = landingCounts('city', nowTs);
  LANDING_CITIES.forEach((c) => { if (landingIndexable('city', cc[c.key] ? cc[c.key].all : 0)) out.push(cityPath(c)); });
  const sc = landingCounts('sector', nowTs);
  LANDING_SECTORS.forEach((x) => { if (sc[x.key]) out.push(sectorPath(x)); });
  return out;
}

/* ---------- sitemap / robots / ads.txt ---------- */

function xmlEsc(value) {
  return esc(value);
}

function renderSitemap(base, nowTs) {
  const urls = ['/', '/cv', '/articles', '/about.html', '/contact.html', '/privacy-policy.html']
    .concat(landingSitemapPaths(nowTs)).map((p) => ({ loc: base + p }));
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
  landingCounts,
  REGION_OF,
  SITE_NAME,
  SITE_ALT_NAMES,
  SOCIAL,
  ARTICLE_REDIRECTS,
  articleRedirect,
  LANDING_CITIES,
  LANDING_SECTORS,
  cityBySlug,
  sectorBySlug,
  cityPath,
  sectorPath,
  renderLandingPage,
  renderLandingHub,
  HIDE_AFTER_DAYS,
  loadJobs,
  findJob,
  esc,
  getDeadlineTs,
  expiryInfo,
  isListed,
  listedJobs,
  seoHead,
  renderIndexCards,
  headAssets,
  topbarHtml,
  footerHtml,
  applyChrome,
  loadArticles,
  findArticle,
  renderArticlesIndex,
  renderArticlePage,
  renderArticleBody,
  shareButton,
  renderJobPage,
  renderJobIcs,
  renderOfflinePage,
  renderSitemap,
  renderRobots,
  renderAdsTxt
};
