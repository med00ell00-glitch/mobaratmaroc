'use strict';

// صفحات المباريات المولّدة من السيرفر + sitemap + robots + ads.txt
// الهدف: محركات البحث تشوف كل مباراة كصفحة حقيقية بعنوانها ووصفها.

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const JobFormat = require('./public/job-format');
const JobFacets = require('./public/job-facets');
const DocModels = require('./public/doc-models');
const TableTemplates = require('./public/table-templates');
const DeckTemplates = require('./public/deck-templates');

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
const ConcoursFr = require('./concours-fr');
const ARTICLES_FR_FILE = path.join(__dirname, 'articles.fr.json');
const HIDE_AFTER_DAYS = 30; // المباريات المنتهية كتبقى ظاهرة بعلامة "منتهية" هاد المدة، من بعد كتخرج
const KEEP_AFTER_EXAM_DAYS = 14; // إذا كان الاختبار بعد هذه المدة، تبقى المباراة ظاهرة حتى يمر الاختبار بأسبوعين
const JOBS_FILE = path.join(__dirname, 'jobs.json');
const ARTICLES_FILE = path.join(__dirname, 'articles.json');

/* ---------- اللغة: العربية (الروابط الأصلية) والفرنسية (نفس الروابط تحت /fr) ---------- */

// لغة الصفحة ومسارها العربي أثناء توليدها. كل دوال التوليد متزامنة (بلا await)،
// لذلك تكفي قيمة واحدة تضبطها inLang وترجعها بعد الانتهاء.
let cur = { lang: 'ar', path: '/' };

const isFr = () => cur.lang === 'fr';
const T = (ar, fr) => (isFr() ? fr : ar);

// روابط صفحات الموقع التي لها نسخة فرنسية
const PAGE_LINK_RE = /href="(\/(?:#[^"]*|(?:articles|cv|formations|namadij|tests-psychotechniques|documents|tableaux|presentations|soutenance|villes|secteurs|organismes|wadaif-omomiya|offline|about\.html|contact\.html|privacy-policy\.html)?(?:[?#][^"]*)?|(?:job|articles|formations|namadij|tests-psychotechniques|documents|tableaux|presentations|soutenance|ville|secteur|organisme)\/[^"]*))"/g;

function frPath(p) {
  return p === '/' ? '/fr' : '/fr' + p.replace(/^\/(?=[?#])/, '');
}

// كيولد صفحة باللغة المطلوبة، وفي الفرنسية يوجه كل الروابط الداخلية إلى /fr
function inLang(lang, pathname, render) {
  const before = cur;
  cur = { lang: lang === 'fr' ? 'fr' : 'ar', path: pathname };
  try {
    const html = render();
    if (typeof html !== 'string') return html;
    return (isFr() ? html.replace(PAGE_LINK_RE, (m, p) => 'href="' + frPath(p) + '"') : html).replace(/href="~ar~/g, 'href="');
  } finally {
    cur = before;
  }
}

// {{years}}: السنة الحالية، وفي دجنبر معها السنة المقبلة لأن الناس يبحثون عن مبارياتها مبكرا
function yearsLabel(nowTs) {
  const d = new Date(nowTs || Date.now());
  const y = d.getUTCFullYear();
  return d.getUTCMonth() === 11 ? y + T(' و', ' et ') + (y + 1) : String(y);
}

// {{t:العربية||français}} في صفحات HTML الثابتة
function applyLang(html) {
  return String(html).replace(/\{\{years\}\}/g, yearsLabel()).replace(/\{\{t:([\s\S]*?)\|\|([\s\S]*?)\}\}/g, (m, ar, fr) => T(ar, fr));
}

// لغة نص الإعلان نفسه: المباريات بالعربية دائما، إلا إذا نشرت المؤسسة إعلانها بالفرنسية
function textLang(text) {
  const s = String(text || '');
  const ar = (s.match(/[\u0621-\u064a]/g) || []).length;
  const latin = (s.match(/[A-Za-zÀ-ÿ]/g) || []).length;
  return latin > ar ? 'fr' : 'ar';
}

// lang و dir لجزء من الصفحة مكتوب بلغة أخرى غير لغة الصفحة
function langAttr(text) {
  const s = String(text || '');
  if (!/[\u0621-\u064aA-Za-zÀ-ÿ]/.test(s)) return '';
  const l = textLang(s);
  return l === cur.lang ? '' : (l === 'fr' ? ' lang="fr" dir="ltr"' : ' lang="ar" dir="rtl"');
}
// نفس الشيء لجزء صغير وسط سطر
function bdi(text) {
  const a = langAttr(text);
  return a ? '<bdi' + a + '>' + esc(text) + '</bdi>' : esc(text);
}

const labelOf = (x) => T(x.label, x.fr || x.label);

// canonical و hreflang. pair: الصفحة كاملة باللغتين. المباريات محتواها بالعربية،
// لذلك صفحتها الفرنسية تشير إلى الأصل العربي حتى لا تعتبر محتوى مكررا
function canonicalUrl(base, pathname, pair) {
  return base + (isFr() && pair ? frPath(pathname) : pathname);
}
function headLinks(base, pathname, pair) {
  const out = ['<link rel="canonical" href="' + esc(canonicalUrl(base, pathname, pair)) + '">'];
  if (pair) {
    out.push('<link rel="alternate" hreflang="ar" href="' + esc(base + pathname) + '">');
    out.push('<link rel="alternate" hreflang="fr" href="' + esc(base + frPath(pathname)) + '">');
    out.push('<link rel="alternate" hreflang="x-default" href="' + esc(base + pathname) + '">');
  }
  return out.join('\n  ');
}
const htmlTag = () => '<html lang="' + cur.lang + '" dir="' + T('rtl', 'ltr') + '">';
const ogLocale = () => T('ar_MA', 'fr_FR');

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

// صورة المشاركة للصفحات التي ليست لها صورة خاصة بها (public/og/<اسم>-<لغة>.jpg)
const OG_KEYS = ['cv', 'namadij', 'tests-psychotechniques', 'formations', 'documents', 'tableaux', 'presentations', 'soutenance', 'articles'];
function defaultOgTags(base, pathname, alt) {
  const first = String(pathname || '/').split('/')[1];
  const src = '/og/' + (OG_KEYS.includes(first) ? first : 'home') + '-' + cur.lang + '.jpg';
  return ogImageTags(base + src, src, alt || SITE_NAME);
}
// width و height: المتصفح يحجز مكان الصورة قبل تحميلها، فلا تتحرك الصفحة
function sizeAttrs(src) {
  const size = localImageSize(src);
  return size ? ' width="' + size.width + '" height="' + size.height + '"' : '';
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
const deadlineText = (job) => JobFormat.formatDeadline(job, cur.lang);
const daysText = (days) => JobFacets.daysLeftText(days, cur.lang);

function expiryInfo(job, nowTs) {
  const ts = getDeadlineTs(job);
  if (ts === null) return { expired: false, days: 0 };
  const now = new Date(nowTs || Date.now());
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const days = Math.floor((today - ts) / 86400000);
  return { expired: days >= 1, days };
}

// إعلان فيه عنوان ورابط فقط (نتيجة أو لائحة بلا شرح): يبقى للزوار، لكنه لا يدخل إلى Google،
// لأن الصفحات الفارغة تقريبا تضر بترتيب الموقع وبقبوله في AdSense. يرجع وحده عند إضافة محتوى
const MIN_CONTENT_CHARS = 250;
function contentLength(job) {
  const flat = (v) => (Array.isArray(v) ? v.map(flat).join('') : v && typeof v === 'object' ? flat(v.name || v.rows || '') : String(v || ''));
  return [job.details, job.tables, job.specialties, job.conditions, job.requirements, job.documents, job.steps].map(flat).join('').length;
}
function isThin(job) {
  return contentLength(job) < MIN_CONTENT_CHARS;
}

// آخر تاريخ معروف للاختبار (examDate نص حر)، أو null
function examTs(job) {
  const dates = JobFormat.parseArabicDates(job.examDate);
  return dates.length ? Math.max(...dates.map((iso) => Date.parse(iso + 'T00:00:00Z'))) : null;
}

// الناس يبحثون عن المباراة حتى يوم الاختبار (اللوائح، المراكز): لا نخرجها من الموقع ومن Google قبله
function isListed(job, nowTs) {
  const e = expiryInfo(job, nowTs);
  if (!e.expired || e.days <= HIDE_AFTER_DAYS) return true;
  const exam = examTs(job);
  return exam !== null && (nowTs || Date.now()) < exam + KEEP_AFTER_EXAM_DAYS * 86400000;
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
  const url = canonicalUrl(base, pathname, true);
  const e = extra || {};
  let out = headLinks(base, pathname, true) + '\n' +
    '  <meta property="og:site_name" content="' + SITE_NAME + '">\n' +
    '  <meta property="og:locale" content="' + ogLocale() + '">\n' +
    '  <meta property="og:type" content="website">\n' +
    '  <meta property="og:url" content="' + esc(url) + '">';
  if (e.title) out += '\n  <meta property="og:title" content="' + esc(e.title) + '">';
  if (e.description) out += '\n  <meta property="og:description" content="' + esc(e.description) + '">';
  out += '\n' + defaultOgTags(base, pathname, e.title).join('\n') + '\n  <meta name="twitter:card" content="summary_large_image">';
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
    inLanguage: ['ar', 'fr'],
    // بلا SearchAction: Google وقف هاد الخاصية، وكان كيدخل لرابط وهمي /?q={search_term_string}
    publisher: { '@id': base + '/#organization' }
  };
}

function orgOf(j) {
  return String(j.org || '').trim();
}

function publishedDate(j) {
  let m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String((j && j.date) || ''));
  if (!m) m = /^job-(\d{4})(\d{2})(\d{2})-/.exec(String((j && j.id) || ''));
  if (!m) return '';
  const mo = +m[2], d = +m[3];
  if (mo < 1 || mo > 12 || d < 1 || d > 31) return '';
  return JobFormat.formatDate(m[1] + '-' + m[2] + '-' + m[3], cur.lang);
}

/* ---------- الشريط الفوقاني والفوتر (مشتركين بين كل الصفحات) ---------- */

// الموقع فاتح دائما، حتى لو كان الجهاز في الوضع الليلي. الداكن فقط لمن اختاره بزر 🌙
// (يطبق قبل رسم الصفحة حتى لا يظهر وميض أبيض)
const THEME_BOOT = '<script>try{var t=localStorage.getItem("mm_theme")||(localStorage.getItem("mm_theme_dark")==="1"?"dark":"");' +
  'document.documentElement.setAttribute("data-theme",t==="dark"?"dark":"light")}catch(e){}</script>' +
  // darkreader-lock: إضافات المتصفح لا تسوّد الصفحة من تلقاء نفسها
  '\n  <meta name="darkreader-lock">';

// اتجاه الانتقال بين الصفحات فالتليفون: لقدام ملي كندخلو لصفحة، واللور ملي كنرجعو (ui.css: mm-fwd / mm-back)
const NAV_BOOT = '<script>addEventListener("pagereveal",function(e){try{var v=e.viewTransition,a=window.navigation&&navigation.activation;if(!v||!a||!a.from)return;' +
  'if(a.navigationType==="traverse")v.types.add(a.entry.index<a.from.index?"mm-back":"mm-fwd");' +
  'else if(a.navigationType==="push"&&/^(\\/fr)?\\/(job|articles|formations|namadij|tests-psychotechniques|documents|tableaux|presentations|soutenance|ville|secteur)\\/./.test(location.pathname))v.types.add("mm-fwd")}catch(x){}})</script>';

// لغة الزائر محفوظة في المتصفح (mm_lang): إذا فتح رابطا باللغة الأخرى يذهب مباشرة إلى نسخته.
// الرابط الجديد يبدأ بـ / واحدة فقط: ‎/fr//موقع-آخر‎ لا يخرج الزائر من موقعنا.
// في المتصفح وليس في السيرفر، لأن الصفحات مخزنة في CDN لكل الزوار. replace: زر الرجوع يبقى سليما
const LANG_BOOT = '<script>try{var l=localStorage.getItem("mm_lang"),p=location.pathname,f=/^\\/fr(\\/|$)/.test(p);' +
  'if(l==="fr"&&!f)location.replace("/fr"+(p==="/"?"":p)+location.search+location.hash);' +
  'else if(l==="ar"&&f)location.replace("/"+p.slice(3).replace(/^[\\/\\\\]+/,"")+location.search+location.hash)}catch(e){}</script>';

function headAssets() {
  return LANG_BOOT + '\n  ' + THEME_BOOT + '\n  ' + NAV_BOOT + '\n  <meta name="theme-color" content="#063a2c">' +
    '\n  <link rel="manifest" href="/' + T('manifest', 'manifest-fr') + '.webmanifest">' +
    '\n  <meta name="mobile-web-app-capable" content="yes">' +
    '\n  <meta name="apple-mobile-web-app-capable" content="yes">' +
    '\n  <meta name="apple-mobile-web-app-title" content="' + SITE_NAME + '">' +
    '\n  <meta name="application-name" content="' + SITE_NAME + '">' +
    '\n  <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">' +
    '\n  <link rel="preload" href="/fonts/ibm-plex-sans-arabic-' + T('arabic', 'latin') + '-400-normal.woff2" as="font" type="font/woff2" crossorigin>' +
    // هنا وماشي فـ ui.css: المتصفح خاصو يعرفها قبل أول رسم، وإلا الحركة بين الصفحات مرة تخدم ومرة لا
    '\n  <style>@media (prefers-reduced-motion:no-preference){@view-transition{navigation:auto}}</style>' +
    '\n  <link rel="stylesheet" href="/ui.css">';
}

// أيقونات خطية (نفس الشكل فكل التليفونات، على خلاف الإيموجي)
const ICONS = {
  home: '<path d="M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
  star: '<path d="M12 3.8l2.5 5.2 5.7.8-4.1 4 1 5.7-5.1-2.7-5.1 2.7 1-5.7-4.1-4 5.7-.8z"/>',
  book: '<path d="M12 6.5C10 5 7 4.5 4 5v13c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5V5c-3-.5-6 0-8 1.5zM12 6.5v13"/>',
  menu: '<rect x="4" y="4" width="6.5" height="6.5" rx="1.8"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.8"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.8"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.8"/>',
  cv: '<rect x="5" y="3.5" width="14" height="17" rx="2"/><circle cx="12" cy="9" r="2"/><path d="M8.5 14.5c.6-1.6 1.9-2.3 3.5-2.3s2.9.7 3.5 2.3M9 17.5h6"/>',
  doc: '<path d="M6 3.5h8l4.5 4.5v11a1.5 1.5 0 0 1-1.5 1.5H6A1.5 1.5 0 0 1 4.5 19V5A1.5 1.5 0 0 1 6 3.5zM14 3.5V8h4.5M8 12.5h7M8 16h5"/>',
  exam: '<path d="M6 3.5h12v17H6zM9 8h6M9 12h6"/><path d="M9 16.2l1.4 1.4 2.8-2.8"/>',
  brain: '<path d="M9 20.5h6M10 17.5h4M12 3.5a6.5 6.5 0 0 0-3.8 11.8c.8.6 1.3 1.3 1.3 2.2h5c0-.9.5-1.6 1.3-2.2A6.5 6.5 0 0 0 12 3.5z"/><path d="M9.6 10.2l1.7 1.7 3.2-3.4"/>',
  table: '<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><path d="M3.5 9.5h17M3.5 14.5h17M9.5 9.5v10"/>',
  slides: '<path d="M3 4.5h18M4.5 4.5v10.5h15V4.5M12 15v2.5M8.5 20.5l3.5-3 3.5 3M8.5 12v-2M12 12V7.5M15.5 12v-3"/>',
  cap: '<path d="M12 5L2.5 9.5 12 14l9.5-4.5zM6.5 11.5V16c1.5 1.5 3.5 2.2 5.5 2.2s4-.7 5.5-2.2v-4.5M21.5 9.5V15"/>',
  uni: '<path d="M3.5 9L12 4.5 20.5 9zM5.5 9v8.5M10 9v8.5M14 9v8.5M18.5 9v8.5M3.5 19.5h17"/>',
  pin: '<path d="M12 21c4.5-4.6 7-8 7-11a7 7 0 0 0-14 0c0 3 2.5 6.4 7 11z"/><circle cx="12" cy="10" r="2.5"/>',
  tag: '<path d="M4 20V9l8-5 8 5v11M4 20h16M9 20v-6h6v6"/>',
  moon: '<path d="M20 14.5A8.3 8.3 0 0 1 9.5 4 8.3 8.3 0 1 0 20 14.5z"/>',
  bell: '<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 1.5h-15zM10 20.5h4"/>',
  down: '<rect x="6.5" y="2.5" width="11" height="19" rx="2.5"/><path d="M12 7v7M9 11.5l3 3 3-3"/>',
  back: '<path d="M9 5l7 7-7 7"/>',
  share: '<circle cx="6" cy="12" r="2.5"/><circle cx="17.5" cy="5.5" r="2.5"/><circle cx="17.5" cy="18.5" r="2.5"/><path d="M8.2 10.8l7-4M8.2 13.2l7 4"/>'
};
const icon = (k) => '<svg class="ic" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICONS[k] + '</svg>';

// [المفتاح، الرابط، العربية، الفرنسية]: القائمة الفوقانية فالكمبيوتر
const NAV_ITEMS = [
  ['jobs', '/', 'المباريات', 'Concours'],
  ['articles', '/articles', 'نصائح', 'Conseils'],
  ['nmd', '/namadij', 'نماذج الامتحانات', 'Sujets'],
  ['form', '/formations', 'التكوينات', 'Formations'],
  ['cv', '/cv', 'السيرة الذاتية', 'Mon CV'],
  ['docs', '/documents', 'وثائق جاهزة', 'Documents'],
  ['tables', '/tableaux', 'جداول', 'Tableaux'],
  ['pres', '/presentations', 'عروض', 'PowerPoint']
];
// القائمة التحتانية فالتليفون: [المفتاح، الرابط، العربية، الفرنسية، الأيقونة]
const TAB_ITEMS = [
  ['jobs', '/', 'المباريات', 'Concours', 'home'],
  ['search', '/#q', 'بحث', 'Recherche', 'search'],
  // #saved ماشي ?tab=saved: باش Google ما يحسبهاش صفحة أخرى مكررة
  ['saved', '/#saved', 'المحفوظة', 'Favoris', 'star'],
  ['articles', '/articles', 'نصائح', 'Conseils', 'book'],
  // بلا JavaScript كتهبط لروابط الفوتر
  ['menu', '#site-links', 'القائمة', 'Menu', 'menu']
];
// الخدمات: كيبانو فالقائمة ديال التليفون وفالرئيسية. خدمة جديدة = سطر جديد هنا (اللون من ui.css: .sv-...)
const SERVICES = [
  ['/namadij', 'نماذج الامتحانات', 'Sujets d’examens', 'exam', 'violet'],
  ['/tests-psychotechniques', 'اختبارات سيكوتقنية', 'Tests psycho', 'brain', 'blue'],
  ['/formations', 'إجازة وماستر', 'Formations', 'uni', 'gold'],
  ['/cv', 'السيرة الذاتية', 'Mon CV', 'cv', 'green'],
  ['/documents', 'وثائق جاهزة', 'Documents', 'doc', 'blue'],
  ['/tableaux', 'جداول ومبيانات', 'Tableaux', 'table', 'orange'],
  ['/presentations', 'عروض PowerPoint', 'PowerPoint', 'slides', 'red'],
  ['/soutenance', 'التحضير للمناقشة', 'Soutenance', 'cap', 'violet'],
  ['/articles', 'نصائح', 'Conseils', 'book', 'gold']
];
const servicesHtml = (list) => list.map((v) => '<a class="sv sv-' + v[4] + '" href="' + v[0] + '"><span>' + icon(v[3]) + '</span>' + T(v[1], v[2]) + '</a>').join('');
const navLabel = (n) => T(n[2], n[3]);

// زر اختيار اللغة: كبسولة فيها اللغتان، والمختارة بالذهبي. رابط عادي لكل نسخة (يعمل بلا JavaScript)
function langSwitch() {
  const item = (lang, href, full, short) => '<a data-lang-set="' + lang + '" lang="' + lang + '" hreflang="' + lang + '" href="' + esc(href) + '" title="' + full + '"' +
    (cur.lang === lang ? ' aria-current="true"' : '') + '><span class="l-full">' + full + '</span><span class="l-min" aria-hidden="true">' + short + '</span></a>';
  return '<div class="lang-sw is-' + cur.lang + '" role="group" aria-label="' + T('لغة الموقع', 'Langue du site') + '">' +
    item('ar', (isFr() ? '~ar~' : '') + cur.path, 'العربية', 'ع') +
    item('fr', frPath(cur.path), 'Français', 'FR') + '</div>';
}

function topbarHtml(active) {
  const links = NAV_ITEMS.map((n) => '<a href="' + n[1] + '"' + (n[0] === active ? ' aria-current="page"' : '') + '>' + navLabel(n) + '</a>').join('');
  return '<header class="topbar' + (cur.path === '/' ? ' is-home' : '') + '"><div class="topbar-in">' +
    '<a class="tb-back" href="/" data-back aria-label="' + T('رجوع', 'Retour') + '">' + icon('back') + '</a>' +
    '<a class="brand" href="/" aria-label="' + SITE_NAME + ' - ' + T('الرئيسية', 'Accueil') + '"><img src="/favicon-96.png" alt="" width="34" height="34">' +
    '<span><b>' + SITE_NAME + '</b><small>' + T('مباريات المغرب', 'Concours du Maroc') + '</small></span></a>' +
    '<span class="tb-title" aria-hidden="true"></span>' +
    '<nav class="nav" aria-label="' + T('القائمة الرئيسية', 'Menu principal') + '">' + links + '</nav>' +
    '<button type="button" class="icon-btn tb-share" data-share hidden aria-label="' + T('مشاركة', 'Partager') + '">' + icon('share') + '</button>' +
    langSwitch() +
    '<button type="button" class="icon-btn" data-push-open hidden aria-label="' + T('الإشعارات', 'Notifications') + '">🔔</button>' +
    '<button type="button" class="icon-btn tb-theme" data-theme-toggle aria-label="' + T('الوضع الليلي', 'Mode sombre') + '">🌙</button>' +
    '</div></header>';
}

// أزرار فيسبوك وقناة واتساب (غير إلا كان الرابط)
function socialHtml() {
  const items = [];
  if (SOCIAL.facebook) items.push('<a class="f-soc f-fb" href="' + esc(SOCIAL.facebook) + '" target="_blank" rel="noopener me">📘 ' + T('تابعنا على فيسبوك', 'Suivez-nous sur Facebook') + '</a>');
  if (SOCIAL.whatsapp) items.push('<a class="f-soc f-wa" href="' + esc(SOCIAL.whatsapp) + '" target="_blank" rel="noopener me">💬 ' + T('قناة واتساب', 'Chaîne WhatsApp') + '</a>');
  return items.length ? '<div class="f-social">' + items.join('') + '</div>' : '';
}

// القائمة الكاملة فالتليفون: كتطلع من التحت (dialog)، وفيها الخدمات والإعدادات والروابط
function menuHtml() {
  const row = (tag, attrs, ic, label, extra) => '<' + tag + ' class="mn-row" ' + attrs + '>' + icon(ic) + '<span>' + label + '</span>' + (extra || '') + '</' + tag + '>';
  const social = [['facebook', 'فيسبوك', 'Facebook', 'f-fb'], ['whatsapp', 'قناة واتساب', 'WhatsApp', 'f-wa']].filter((x) => SOCIAL[x[0]])
    .map((x) => '<a class="f-soc ' + x[3] + '" href="' + esc(SOCIAL[x[0]]) + '" target="_blank" rel="noopener me">' + T(x[1], x[2]) + '</a>').join('');
  return '<dialog class="mm-menu" id="mmMenu" aria-label="' + T('القائمة', 'Menu') + '"><div class="mn-in">' +
    '<div class="mn-grab"><i></i><b>' + T('القائمة', 'Menu') + '</b><button type="button" class="mm-x" data-menu-close aria-label="' + T('إغلاق', 'Fermer') + '">✕</button></div>' +
    '<div class="svc">' + servicesHtml(SERVICES) + '</div>' +
    '<div class="mn-group">' +
    row('a', 'href="/villes"', 'pin', T('مباريات حسب المدينة', 'Concours par ville')) +
    row('a', 'href="/secteurs"', 'tag', T('مباريات حسب القطاع', 'Concours par secteur')) +
    row('a', 'href="/organismes"', 'uni', T('مباريات حسب المؤسسة', 'Concours par organisme')) + '</div>' +
    '<div class="mn-group">' +
    row('button', 'type="button" data-theme-switch role="switch" aria-checked="false"', 'moon', T('الوضع الليلي', 'Mode sombre'), '<i class="mn-switch" aria-hidden="true"></i>') +
    row('button', 'type="button" data-push-open hidden', 'bell', T('الإشعارات', 'Notifications')) +
    row('button', 'type="button" data-app-install hidden', 'down', T('تثبيت التطبيق في الهاتف', 'Installer l’application')) + '</div>' +
    (social ? '<div class="f-social">' + social + '</div>' : '') +
    '<div class="mn-links"><a href="/about.html">' + T('من نحن', 'Qui sommes-nous') + '</a><a href="/contact.html">' + T('اتصل بنا', 'Contact') + '</a><a href="/privacy-policy.html">' + T('سياسة الخصوصية', 'Confidentialité') + '</a></div>' +
    '</div></dialog>';
}

function footerHtml(active) {
  // الصفحات اللي ما عندهاش خانة (CV، الوثائق...) كيتلون فيها زر "القائمة"
  const on = TAB_ITEMS.some((n) => n[0] === active) ? active : 'menu';
  const bottom = TAB_ITEMS.map((n) => '<a href="' + n[1] + '"' + (n[0] === on ? (on === 'menu' ? ' aria-current="true"' : ' aria-current="page"') : '') +
    ' data-nav="' + n[0] + '"' + (n[0] === 'menu' ? ' aria-haspopup="dialog"' : '') + '><span class="tab-ic">' + icon(n[4]) + '</span>' + navLabel(n) + '</a>').join('');
  return '<footer class="site-footer pattern-band"><div class="footer-in">' +
    '<div class="f-brand"><b>' + SITE_NAME + '</b><p>' + T('كل مباريات التوظيف بالمغرب في مكان واحد: الشروط والوثائق وآخر أجل والرابط الرسمي. إعلانات جديدة باستمرار.',
      'Tous les concours de recrutement au Maroc au même endroit : conditions, documents, date limite et lien officiel. De nouvelles annonces régulièrement.') + '</p>' + socialHtml() + '</div>' +
    '<nav id="site-links" aria-label="' + T('روابط الموقع', 'Liens du site') + '"><a href="/">' + T('مباريات التوظيف', 'Concours Maroc ' + yearOf()) + '</a><a href="/articles">' + T('نصائح', 'Conseils') + '</a><a href="/namadij">' + T('نماذج امتحانات سابقة', 'Sujets d’anciens concours') + '</a><a href="/tests-psychotechniques">' + T('اختبارات سيكوتقنية', 'Tests psychotechniques') + '</a><a href="/formations">' + T('إجازة وماستر ودكتوراه', 'Licence, master, doctorat') + '</a><a href="/cv">' + T('إنشاء السيرة الذاتية', 'Créer mon CV') + '</a><a href="/documents">' + T('وثائق جاهزة', 'Documents prêts') + '</a><a href="/tableaux">' + T('صانع الجداول', 'Créer un tableau') + '</a><a href="/presentations">' + T('عروض PowerPoint', 'Présentations PowerPoint') + '</a><a href="/soutenance">' + T('التحضير للمناقشة', 'Préparer sa soutenance') + '</a>' +
    '<a href="/wadaif-omomiya">' + T('وظائف عمومية', 'Emploi public') + '</a><a href="/villes">' + T('المدن', 'Villes') + '</a><a href="/secteurs">' + T('القطاعات', 'Secteurs') + '</a><a href="/organismes">' + T('المؤسسات', 'Organismes') + '</a>' +
    '<a href="/about.html">' + T('من نحن', 'Qui sommes-nous') + '</a><a href="/contact.html">' + T('اتصل بنا', 'Contact') + '</a><a href="/privacy-policy.html">' + T('سياسة الخصوصية', 'Confidentialité') + '</a>' +
    '<button type="button" class="f-app" data-app-install hidden>📲 ' + T('ثبّت التطبيق', 'Installer l’application') + '</button>' +
    '<button type="button" class="f-app" data-push-open hidden>🔔 ' + T('الإشعارات', 'Notifications') + '</button></nav>' +
    '<p class="f-copy">© ' + yearOf() + ' Mobarat Maroc (' + SITE_NAME + ') · ' + T('موقع مستقل غير تابع لأي جهة حكومية. الترشيح يتم حصريا عبر المواقع الرسمية.',
      'Site indépendant, sans lien avec l’administration. Les candidatures se font uniquement sur les sites officiels.') + '</p>' +
    '</div></footer>\n' +
    '<nav class="bottom-nav" aria-label="' + T('التنقل السريع', 'Navigation rapide') + '">' + bottom + '</nav>\n' + menuHtml() + '\n' +
    '<script src="/ui.js" defer></script>\n' +
    '<script src="/app.js" defer></script>';
}

// كيعوض العلامات <!--mm:head--> و<!--mm:topbar:x--> و<!--mm:footer:x--> فالصفحات الثابتة
function applyChrome(html) {
  return applyLang(html)
    .replace('<!--mm:head-->', () => headAssets())
    .replace(/<!--mm:topbar:([a-z]*)-->/, (m, k) => topbarHtml(k))
    .replace('<!--mm:guide-->', () => (isFr() ? renderFrGuide() : renderArGuide()))
    .replace('<!--mm:services-->', () => servicesHtml(SERVICES.slice(0, -1)))
    .replace(/<!--mm:footer:([a-z]*)-->/, (m, k) => footerHtml(k));
}

/* ---------- دليل "Concours Maroc" أسفل الصفحة الرئيسية الفرنسية ---------- */

// سطر فرنسي لكل مباراة مفتوحة، الأقرب أجلا أولا: يتحدث وحده مع jobs.json
function frGuideItems(nowTs) {
  return listedJobs(loadJobs(), nowTs)
    .map((r) => ({ job: r.job, expired: r.expired, f: Object.assign(JobFacets.facetsOf(r.job), { positions: JobFacets.openPositions(r.job, nowTs) }) }))
    .filter((r) => !r.expired && r.f.kind === 'recruit')
    .sort((a, b) => String(a.job.deadline || '9').localeCompare(String(b.job.deadline || '9')))
    .map(({ job, f }) => {
      const org = ConcoursFr.orgFr(job);
      const internal = ConcoursFr.isInternal(job);
      let roles = ConcoursFr.rolesFr(job).filter((x) => !(internal && x === 'cadres')).join(', ');
      if (f.positions === 1) roles = roles.replace(/s(?=,|$)/g, '');
      const posts = f.positions ? (ConcoursFr.isMoreThan(job) ? 'plus de ' : '') + f.positions + (f.positions > 1 ? ' postes' : ' poste') : '';
      const places = f.cities.filter((c) => c.key !== 'national').map(labelOf);
      const meta = [
        f.levels.map(labelOf).join(', '),
        places.length > 3 ? 'plusieurs villes' : places.join(', '),
        internal ? 'réservé aux fonctionnaires du secteur' : '',
        JobFormat.isValidIso(job.deadline) ? 'date limite : ' + JobFormat.formatDate(job.deadline, 'fr') : 'date limite : voir l’annonce'
      ].filter(Boolean).join(' · ');
      return '<li><a href="/job/' + esc(encodeURIComponent(job.id)) + '"><b>' + (org ? esc(org) : bdi(orgOf(job))) + '</b>' +
        (posts || roles ? ' : ' + esc(posts && roles ? posts + ' (' + roles + ')' : posts || roles) : '') + '<small>' + esc(meta) + '</small></a></li>';
    });
}

function renderFrGuide(nowTs) {
  const now = nowTs || Date.now();
  const year = yearOf(now);
  const items = frGuideItems(now);
  const today = JobFormat.formatDate(new Date(now).toISOString().slice(0, 10), 'fr');
  return '<section class="guide" id="concours-maroc">' +
    '<h2>Concours Maroc ' + year + ' : la liste des concours ouverts</h2>' +
    '<p>Liste mise à jour le ' + today + ' : <b>' + items.length + ' concours et recrutements où vous pouvez encore postuler</b>, classés par date limite. ' +
    'Ouvrez une annonce pour lire les conditions, les documents demandés et le lien officiel de candidature. Le détail des annonces est généralement en arabe, comme les avis publiés par les administrations.</p>' +
    (items.length ? '<ul class="guide-list">' + items.join('') + '</ul>' : '') +
    '<p>Voir aussi les concours <a href="/villes">par ville</a>, <a href="/secteurs">par secteur</a>, <a href="/organismes">par organisme</a> et <a href="/wadaif-omomiya">par diplôme dans l’emploi public</a>. Vous cherchez une licence, un master ou un doctorat ? Consultez le <a href="/formations">guide des formations universitaires</a>.</p>' +
    '<h2>Comment passer un concours de recrutement au Maroc ?</h2>' +
    '<ol><li><b>Lisez l’avis de concours</b> : grade, diplôme exigé, âge, nombre de postes, lieu et date des épreuves.</li>' +
    '<li><b>Préparez votre dossier</b> : copie du diplôme, copie de la carte nationale et les autres pièces citées dans l’avis. Voir <a href="/articles/documents-requis-concours-maroc">les documents demandés</a>.</li>' +
    '<li><b>Postulez avant la date limite</b>, en ligne ou sur papier selon l’avis. Un dossier reçu en retard est rejeté.</li>' +
    '<li><b>Vérifiez la liste des candidats convoqués</b> sur emploi-public.ma ou sur le site de l’administration.</li>' +
    '<li><b>Préparez les épreuves</b> avec les <a href="/namadij">sujets des anciens concours</a> et les <a href="/tests-psychotechniques">tests psychotechniques</a>.</li></ol>' +
    '<h2>Questions fréquentes</h2>' +
    '<h3>Qu’est-ce que Mobarat Maroc ?</h3>' +
    '<p>Mobarat Maroc (<a href="/about.html">' + SITE_NAME + '</a>) est un site marocain gratuit et indépendant consacré aux concours de recrutement au Maroc (« mobarat » veut dire « concours » en arabe). Sa seule adresse est www.mobaratmaroc.com.</p>' +
    '<h3>Quel est l’âge maximum pour passer un concours ?</h3>' +
    '<p>En général 45 ans à partir de l’échelle 10 et 40 ans en dessous. Certains secteurs, comme l’enseignement ou la sécurité, ont leur propre limite : c’est l’avis de concours qui compte. Voir <a href="/articles/age-conditions-concours-fonction-publique-maroc">l’âge limite et les conditions</a>.</p>' +
    '<h3>Où sont publiés les concours officiels ?</h3>' +
    '<p>Les avis de la fonction publique sont publiés sur le portail de l’emploi public, emploi-public.ma, au moins 15 jours avant la date limite. Mobaratmaroc est un site indépendant qui les résume et renvoie vers la source.</p>' +
    '<h3>Combien de temps la liste d’attente reste-t-elle valable ?</h3>' +
    '<p>Six mois à partir de la publication des résultats définitifs (décret n° 2.11.621).</p>' +
    '<h3>Combien gagne-t-on après un concours ?</h3>' +
    '<p>Cela dépend du grade et de l’échelle. Voir <a href="/articles/salaire-fonction-publique-maroc-2027">les salaires de la fonction publique en 2027</a>.</p>' +
    '</section>';
}

/* ---------- دليل "مباريات التوظيف" أسفل الصفحة الرئيسية العربية ---------- */

// روابط القطاعات والمدن التي فيها مباريات مفتوحة، الأكثر أولا. البطاقات نفسها فوق، فلا نكررها هنا
function arGuideLinks(kind, nowTs) {
  const isCity = kind === 'city';
  const counts = landingCounts(kind, nowTs);
  const items = (isCity ? LANDING_CITIES : LANDING_SECTORS)
    .filter((x) => counts[x.key] && counts[x.key].open && landingIndexable(kind, counts[x.key].all))
    .sort((a, b) => counts[b.key].open - counts[a.key].open)
    .slice(0, 12)
    .map((x) => '<li><a href="' + esc(isCity ? cityPath(x) : sectorPath(x)) + '"><b>' + esc('مباريات ' + (isCity ? labelOf(x) : titleOf(x))) + '</b>' +
      '<small>' + countWord(counts[x.key].open, 'مباراة مفتوحة واحدة', 'مباراتان مفتوحتان', 'مباريات مفتوحة', 'مباراة مفتوحة') + '</small></a></li>');
  return items.length ? '<h3>' + (isCity ? 'مباريات التوظيف حسب المدينة' : 'مباريات التوظيف حسب القطاع') + '</h3><ul class="guide-list">' + items.join('') + '</ul>' : '';
}

function orgGuideLinks(nowTs) {
  const items = require('./organismes').top(8, nowTs).map((o) => '<li><a href="' + esc(o.href) + '"><b>' + esc('مباريات ' + o.name) + '</b><small>' +
    countWord(o.open, 'مباراة مفتوحة واحدة', 'مباراتان مفتوحتان', 'مباريات مفتوحة', 'مباراة مفتوحة') + '</small></a></li>');
  return items.length ? '<h3>مباريات التوظيف حسب المؤسسة</h3><ul class="guide-list">' + items.join('') + '</ul>' : '';
}

function renderArGuide(nowTs) {
  const now = nowTs || Date.now();
  const today = JobFormat.formatDate(new Date(now).toISOString().slice(0, 10), 'ar');
  return '<section class="guide" id="mobarayat-tawdif">' +
    '<h2>مباريات التوظيف بالمغرب ' + yearOf(now) + ' حسب القطاع والمدينة</h2>' +
    '<p>لائحة محينة بتاريخ ' + today + '. تجد في كل إعلان الشروط والوثائق المطلوبة وآخر أجل وطريقة الترشيح.</p>' +
    orgGuideLinks(now) + arGuideLinks('sector', now) + arGuideLinks('city', now) +
    '<p>تصفح أيضا <a href="/wadaif-omomiya">وظائف عمومية وحكومية حسب الشهادة</a> و<a href="/organismes">كل المؤسسات</a> و<a href="/secteurs">كل القطاعات</a> و<a href="/villes">كل المدن</a>. وإذا كنت تبحث عن إجازة أو ماستر أو دكتوراه، فاطلع على <a href="/formations">دليل التكوينات الجامعية</a>.</p>' +
    '<h2>كيف تشارك في مباراة توظيف؟</h2>' +
    '<ol><li><b>اقرأ الإعلان كاملا</b>: الدرجة، والشهادة المطلوبة، والسن، وعدد المناصب، وتاريخ الاختبارات ومكانها.</li>' +
    '<li><b>جهز ملفك مبكرا</b>: نسخة من الشهادة ونسخة من البطاقة الوطنية وباقي الوثائق المذكورة في الإعلان. اطلع على <a href="/articles/documents-requis-concours-maroc">الوثائق المطلوبة عادة</a>.</li>' +
    '<li><b>أرسل ترشيحك قبل آخر أجل</b>، إلكترونيا أو ورقيا حسب الإعلان. الملف الذي يصل متأخرا لا يُقبل.</li>' +
    '<li><b>تابع لائحة المدعوين للاختبار</b> في بوابة emploi-public.ma أو في موقع الإدارة المعنية.</li>' +
    '<li><b>استعد للاختبارات</b> بالاعتماد على <a href="/namadij">نماذج المباريات السابقة</a> و<a href="/tests-psychotechniques">الاختبارات السيكوتقنية</a> و<a href="/articles/preparer-concours-emploi-maroc">دليل الاستعداد للمباراة</a>.</li></ol>' +
    '<h2>أسئلة شائعة حول مباريات التوظيف</h2>' +
    '<h3>ما هو موقع Mobarat Maroc؟</h3>' +
    '<p>Mobarat Maroc (<a href="/about.html">' + SITE_NAME + '</a>) موقع مغربي مجاني ومستقل متخصص في مباريات التوظيف بالمغرب: يلخص الإعلانات ويذكرك بآخر أجل. عنوانه الوحيد هو www.mobaratmaroc.com.</p>' +
    '<h3>ما السن القصوى للمشاركة في مباريات التوظيف؟</h3>' +
    '<p>القاعدة العامة هي 45 سنة ابتداء من السلم 10، و40 سنة تحت السلم 10. ولبعض القطاعات، مثل التعليم والأمن، سن خاصة بها، لذلك يبقى إعلان المباراة هو المرجع. التفاصيل في مقال <a href="/articles/age-conditions-concours-fonction-publique-maroc">السن القانونية وشروط المباريات</a>.</p>' +
    '<h3>أين تُنشر مباريات التوظيف الرسمية؟</h3>' +
    '<p>تُنشر إعلانات الوظيفة العمومية في بوابة التشغيل العمومي emploi-public.ma قبل آخر أجل بـ 15 يوما على الأقل. وموقع ' + SITE_NAME + ' مستقل: يلخص الإعلانات ويحيلك على مصدرها.</p>' +
    '<h3>كم تبقى لائحة الانتظار صالحة؟</h3>' +
    '<p>ستة أشهر من تاريخ نشر النتائج النهائية (المرسوم رقم 2.11.621).</p>' +
    '<h3>كم يبلغ الأجر بعد النجاح في المباراة؟</h3>' +
    '<p>يختلف حسب الدرجة والسلم. اطلع على <a href="/articles/salaire-fonction-publique-maroc-2027">أجور الوظيفة العمومية في 2027</a>.</p>' +
    '</section>';
}

/* ---------- بطاقات المباريات فالصفحة الرئيسية ---------- */

function shortDate(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ''));
  if (!m) return '';
  return JobFormat.formatDate(m[0], cur.lang).replace(/ \d{4}$/, '');
}

// شارة الأجل: اللون حسب الأيام الباقية
function deadlineChip(j, nowTs) {
  const days = JobFacets.daysLeft(j.deadline, nowTs);
  if (days === null) {
    const note = oneLine(j.deadlineNote || '');
    return note ? '<span class="chip" data-dl-chip>📅 ' + bdi(truncate(note, 34)) + '</span>' : '';
  }
  const cls = days < 0 ? 'chip' : (days <= 3 ? 'chip chip-danger' : (days <= 7 ? 'chip chip-warn' : 'chip chip-ok'));
  return '<span class="' + cls + '" data-dl-chip>' + (days < 0 ? '⛔ ' : '⏳ ') + esc(daysText(days)) + '</span>';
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
    if (f.kind === 'results') chips.push('<span class="chip chip-brand">📋 ' + T('لوائح ومواعيد', 'Listes et dates') + '</span>');
    if (cities.length) chips.push('<span class="chip">📍 ' + esc(labelOf(cities[0])) + (cities.length > 1 ? ' +' + (cities.length - 1) : '') + '</span>');
    const openPos = JobFacets.openPositions(j, now);
    if (r.expired || openPos === f.positions) { if (f.positions) chips.push('<span class="chip">👥 ' + nPosts(f.positions) + '</span>'); }
    else if (openPos) chips.push('<span class="chip">👥 ' + nPosts(openPos) + T(' للترشيح حاليا', ' encore ouverts') + '</span>');
    if (f.levels.length) chips.push('<span class="chip">🎓 ' + esc(labelOf(f.levels[f.levels.length - 1])) + (f.levels.length > 1 ? T(' فأعلى', ' et plus') : '') + '</span>');
    return '<article class="jc s-' + f.sector.key + (r.expired ? ' expired' : '') + '"' +
      ' data-id="' + esc(j.id) + '"' +
      ' data-sector="' + esc(f.sector.key) + '"' +
      ' data-cities="' + esc(cities.map((c) => c.key).join(' ')) + '"' +
      ' data-levels="' + esc(f.levels.map((l) => l.key).join(' ')) + '"' +
      ' data-kind="' + f.kind + '"' +
      ' data-dl="' + esc(JobFormat.isValidIso(j.deadline) ? j.deadline : '') + '"' +
      ' data-pub="' + esc(f.published) + '"' +
      ' data-pos="' + openPos + '"' +
      ' data-s="' + esc(JobFacets.searchText(j)) + '">' +
      '<div class="jc-head"><span class="jc-ico" aria-hidden="true">' + f.sector.icon + '</span>' +
      '<div class="jc-org"><span' + langAttr(org) + '>' + esc(org || labelOf(f.sector)) + '</span></div>' +
      '<button type="button" class="jc-fav" aria-pressed="false" aria-label="' + T('حفظ هذه المباراة', 'Enregistrer ce concours') + '" title="' + T('حفظ', 'Enregistrer') + '">☆</button></div>' +
      '<h3 class="jc-title"' + langAttr(j.title) + '><a href="' + esc(href) + '">' + esc(j.title) + '</a></h3>' +
      '<div class="jc-chips">' + chips.filter(Boolean).join('') + '</div>' +
      '<div class="jc-foot">' +
      (dl ? '<span>📅 ' + T('آخر أجل: ', 'Date limite : ') + bdi(truncate(oneLine(dl), 60)) + '</span>' : '<span></span>') +
      (f.published ? '<span>' + T('نُشرت في ', 'Publié le ') + esc(shortDate(f.published)) + '</span>' : '') +
      '<span class="jc-more">' + T('التفاصيل ←', 'Détails →') + '</span></div></article>';
  }).join('\n');
}

// الأرقام و«لا تفوتها» والقطاعات في الرئيسية: تأتي جاهزة من الخادم بنفس قوالب المتصفح
function fillHome(html, jobs, nowTs) {
  const now = nowTs || Date.now();
  const list = listedJobs(jobs, now).map((r) => {
    const f = JobFacets.facetsOf(r.job);
    return {
      expired: r.expired, days: JobFacets.daysLeft(r.job.deadline, now), kind: f.kind, sector: f.sector.key, pub: f.published,
      href: '/job/' + encodeURIComponent(r.job.id), title: r.job.title, org: orgOf(r.job) || labelOf(f.sector)
    };
  });
  const soon = JobFacets.soonHtml(list, cur.lang);
  const latest = list.filter((j) => !j.expired).map((j) => j.pub || '').sort().pop() || '';
  return html
    .replace('<!--mm:stats-->', () => JobFacets.statsHtml(list, cur.lang))
    .replace('<!--mm:latest-->', () => esc(latest))
    .replace('<!--mm:soonhidden-->', () => (soon ? '' : ' hidden'))
    .replace('<!--mm:soon-->', () => soon)
    .replace('<!--mm:tiles-->', () => JobFacets.tilesHtml(list, cur.lang));
}

/* ---------- صفحة المباراة ---------- */

function collectPdfs(job) {
  const out = [];
  const add = (url, label) => {
    const href = safeHref(url);
    if (!href || out.some((x) => x.href === href)) return;
    out.push({ href, label: label && String(label).trim() ? String(label).trim() : T('تحميل ملف PDF ', 'Fichier PDF ') + (out.length + 1) });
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
    const label = m[1] || T('اضغط هنا', 'Cliquez ici');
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
      (t.title ? '<h3' + langAttr(t.title) + '>' + esc(t.title) + '</h3>' : '') +
      '<div class="table-wrap"' + langAttr(t.rows.join(' ').replace(/https?:\/\/\S+/g, '')) + '><table class="job-table"><thead>' + head + '</thead><tbody>' + tableBody(t.rows, deadlineCols) + '</tbody></table></div></div>';
  }).join('\n');
}

function renderSpecialties(job) {
  const list = Array.isArray(job.specialties) ? job.specialties : [];
  const rows = list.map((item) => {
    const s = typeof item === 'string' ? { name: item } : item;
    if (!s || !s.name) return '';
    const pdf = safeHref(s.pdfUrl);
    return '<div class="spec-row"><span' + langAttr(s.name) + '>' + esc(s.name) + (s.count ? ' (' + esc(s.count) + ')' : '') + '</span>' +
      (pdf ? '<a class="pdf-btn" href="' + esc(pdf) + '" target="_blank" rel="noopener noreferrer">' + T('تحميل PDF', 'Télécharger le PDF') + '</a>' : '') + '</div>';
  }).filter(Boolean);
  if (!rows.length) return '';
  return '<div class="spec-box"><h2>' + T('التخصصات والتفاصيل الإضافية', 'Spécialités et informations complémentaires') + '</h2>' + rows.join('') + '</div>';
}

function listBlock(title, items) {
  const clean = (Array.isArray(items) ? items : []).map((x) => String(x || '').trim()).filter(Boolean);
  if (!clean.length) return '';
  return '<h2>' + esc(title) + '</h2><ul' + langAttr(clean.join(' ')) + '>' + clean.map((x) => '<li>' + linkify(x) + '</li>').join('') + '</ul>';
}

const PAGE_CSS = `
    .page { padding-top: 14px; }
    .crumbs { font-size: 13.5px; color: var(--muted); margin: 4px 0 10px; }
    .crumbs a { color: var(--muted); text-decoration: none; }
    .job-hero { padding: 18px 0 22px; }
    .job-hero .crumbs, .job-hero .crumbs a { color: rgba(255,255,255,.8); }
    .job-hero h1 { margin: 6px 0 10px; font-size: 26px; line-height: 1.55; font-weight: 700; }
    .job-hero .job-org { color: rgba(255,255,255,.88); }
    .job-hero .job-org a { color: #fff; text-underline-offset: 4px; text-decoration-color: rgba(255,255,255,.5); padding: 6px 0; }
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
    .verify-note { background: var(--warn-soft); border: 1px solid var(--warn); color: inherit; padding: 10px 14px; border-radius: 12px; margin: 0 0 14px; font-size: 15px; line-height: 1.7; }
    .verify-note b { color: var(--warn); }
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
    .article-body ul, .article-body ol { padding-inline-start: 22px; }
    .article-fig { margin: 18px 0; text-align: center; }
    .article-fig img { max-width: 100%; height: auto; border-radius: 10px; border: 1px solid var(--line); }
    .article-fig figcaption { font-size: 13px; color: var(--muted); margin-top: 6px; }
    .pdf-card { display: flex; align-items: center; gap: 12px; background: var(--danger-soft); border: 1px solid var(--line); border-radius: 12px; padding: 12px 14px; margin: 16px 0; }
    .pdf-card .pdf-ico { font-size: 28px; }
    .pdf-card .pdf-info { flex: 1; min-width: 0; }
    .pdf-card .pdf-info strong { display: block; font-size: 15px; overflow-wrap: anywhere; }
    .pdf-card .pdf-info small { color: var(--muted); }
    .article-meta { color: var(--muted); font-size: 13.5px; margin-bottom: 8px; }
    .article-cover { display: block; width: 100%; height: auto; border-radius: 12px; margin-bottom: 14px; }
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
    table.job-table th, table.job-table td { border: 1px solid var(--line); padding: 8px 10px; text-align: start; vertical-align: top; line-height: 1.6; }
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
  if (hasDeadline) ld.validThrough = job.deadline + 'T' + (job.deadlineTime || '23:59') + ':00+00:00'; // المغرب: GMT طول العام من 20 شتنبر 2026
  const openings = JobFacets.openPositions(job);
  if (openings) ld.totalJobOpenings = openings;
  return ld;
}

function renderJobPage(job, ctx) {
  const base = ctx.base;
  const nowTs = ctx.nowTs;
  const jobPath = '/job/' + encodeURIComponent(job.id);
  const url = base + jobPath;
  const pageUrl = canonicalUrl(base, jobPath, true); // رابط المشاركة: نفس لغة الزائر
  const org = orgOf(job);
  const Org = require('./organismes');
  const orgPages = Org.forJob(job); // صفحة المؤسسة صاحبة المباراة (أو المؤسسات المشاركة في إعلان مشترك)
  const details = String(job.details || '').trim();
  const deadline = deadlineText(job);
  const exp = expiryInfo(job, nowTs);
  const noindex = !isListed(job, nowTs) || isThin(job);
  const f = JobFacets.facetsOf(job);
  const daysLeft = JobFacets.daysLeft(job.deadline, nowTs);

  const descParts = [];
  if (org && !oneLine(job.title).includes(org)) descParts.push(org);
  // من يبحث بعد انتهاء الترشيح يهمه موعد الاختبار، لا الأجل الذي فات
  const examDate = oneLine(job.examDate);
  if (deadline && !exp.expired) descParts.push(T('آخر أجل: ', 'Date limite : ') + oneLine(deadline));
  else if (examDate) descParts.push(/^[^\d:]+:/.test(examDate) ? examDate : T('تاريخ المباراة: ', 'Date du concours : ') + examDate);
  if (details) descParts.push(oneLine(details));
  const description = truncate(descParts.join(' — '), 160);
  // العنوان كامل لـ Google (الدرجة والتاريخ يأتيان في آخره)، واسم الموقع فقط إذا بقي له مكان
  const fullTitle = truncate(job.title, 130);
  const titleTag = fullTitle.length <= 60 ? fullTitle + ' - ' + SITE_NAME : fullTitle;

  const images = collectImages(job);
  const ogImage = images.length ? absoluteUrl(base, images[0].href) : '';
  const pdfs = collectPdfs(job);

  const primary = safeHref(job.applyUrl);
  const applyLinks = [];
  if (primary) applyLinks.push({ href: primary, label: exp.expired ? '🔗 ' + T('الموقع الرسمي', 'Site officiel') : '✅ ' + T('سجّل في الموقع الرسمي', 'Postuler sur le site officiel'), cls: 'btn' });
  const form = safeHref(job.formUrl);
  if (form && form !== primary) applyLinks.push({ href: form, label: '📝 ' + T('الاستمارة الإلكترونية', 'Formulaire en ligne'), cls: 'btn btn-ghost' });

  const chips = [deadlineChip(job, nowTs)];
  if (f.kind === 'results') chips.push('<span class="chip chip-brand">📋 ' + T('لوائح ومواعيد', 'Listes et dates') + '</span>');
  f.levels.forEach((l) => chips.push('<span class="chip">🎓 ' + esc(labelOf(l)) + '</span>'));

  const facts = [];
  const fact = (label, value, cls) => facts.push('<div class="fact' + (cls ? ' ' + cls : '') + '"><small>' + label + '</small><b>' + bdi(value) + '</b></div>');
  if (deadline) fact(T('📅 آخر أجل للترشيح', '📅 Date limite'), oneLine(deadline), daysLeft !== null && daysLeft >= 0 && daysLeft <= 3 ? 'urgent' : '');
  if (job.examDate) fact(T('📝 تاريخ المباراة', '📝 Date du concours'), job.examDate);
  if (job.city) fact(T('📍 المكان', '📍 Lieu'), job.city);
  else if (f.cities.length) fact(T('📍 المكان', '📍 Lieu'), f.cities.map(labelOf).join(T('، ', ', ')));
  const openPos = JobFacets.openPositions(job, nowTs);
  if (openPos && openPos < f.positions) fact(T('👥 عدد المناصب', '👥 Nombre de postes'), f.positions + T('، منها ' + openPos + ' للترشيح حاليا', ', dont ' + openPos + ' encore ouverts'));
  else if (job.positions) fact(T('👥 عدد المناصب', '👥 Nombre de postes'), job.positions);
  else if (f.positions) fact(T('👥 عدد المناصب', '👥 Nombre de postes'), f.positions);
  if (publishedDate(job)) fact(T('🕒 نُشرت في الموقع', '🕒 Publié le'), publishedDate(job));

  // إعلانات أخرى من نفس المؤسسة، حتى التي أغلق ترشيحها: صاحب المباراة يحتاج صفحة اللوائح والعكس
  const siblings = org && !GROUP_ORG_RE.test(org)
    ? listedJobs(loadJobs(), nowTs).filter((r) => r.job.id !== job.id && (orgOf(r.job) === org || (orgPages.length === 1 && Org.forJob(r.job)[0] === orgPages[0])) && !isThin(r.job)).slice(0, 6)
    : [];
  const related = listedJobs(loadJobs(), nowTs)
    .filter((r) => r.job.id !== job.id && !r.expired && !siblings.includes(r))
    .map((r) => ({ r, same: JobFacets.sectorOf(r.job).key === f.sector.key ? 1 : 0 }))
    .sort((a, b) => b.same - a.same)
    .slice(0, 6)
    .map((x) => x.r);

  // بيانات Google في الصفحة الأصلية وحدها
  const ld = isFr() ? null : jobPostingLd(job, url, f, exp, nowTs);

  const lines = [];
  lines.push('<!DOCTYPE html>');
  lines.push(htmlTag());
  lines.push('<head>');
  lines.push('  <script>window.dataLayer = window.dataLayer || []; dataLayer.push({ \'gtm.start\': new Date().getTime(), event: \'gtm.js\' });</script>');
  lines.push('  <script async src="https://www.googletagmanager.com/gtm.js?id=GTM-TX38RWSL"></script>');
  lines.push('  <meta charset="UTF-8">');
  lines.push('  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">');
  lines.push('  <title>' + esc(titleTag) + '</title>');
  lines.push('  <meta name="description" content="' + esc(description) + '">');
  lines.push('  ' + headLinks(base, jobPath, false));
  if (noindex) lines.push('  <meta name="robots" content="noindex, follow">');
  lines.push('  <meta property="og:site_name" content="' + SITE_NAME + '">');
  lines.push('  <meta property="og:locale" content="' + ogLocale() + '">');
  lines.push('  <meta property="og:type" content="article">');
  lines.push('  <meta property="og:url" content="' + esc(url) + '">');
  lines.push('  <meta property="og:title" content="' + esc(truncate(job.title, 90)) + '">');
  lines.push('  <meta property="og:description" content="' + esc(description) + '">');
  lines.push(...(ogImage ? ogImageTags(ogImage, images[0].href, job.title) : defaultOgTags(base, '/', job.title)));
  lines.push('  <meta name="twitter:card" content="summary_large_image">');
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
    countdown = '<div class="countdown' + (daysLeft <= 3 ? ' hot' : '') + '"><b>' + (daysLeft === 0 ? T('اليوم', 'Auj.') : daysLeft) + '</b><span>' +
      (daysLeft === 0 ? T('آخر يوم للترشيح', 'dernier jour') : (daysLeft === 1 ? T('يوم متبق', 'jour restant')
        : T(daysLeft <= 10 ? 'أيام متبقية' : 'يوما متبقيا', 'jours restants'))) + '</span></div>';
  } else if (daysLeft !== null) {
    countdown = '<div class="countdown off"><b>⛔</b><span>' + T('انتهت', 'Terminé') + '</span></div>';
  }
  lines.push('  <header class="job-hero pattern-band s-' + f.sector.key + '"><div class="wrap-narrow">');
  lines.push('    <nav class="crumbs" aria-label="' + T('مسار التصفح', 'Fil d’Ariane') + '"><a href="/">' + T('المباريات', 'Concours') + '</a> › <a href="' + esc(sectorPath(sectorByKey(f.sector.key))) + '">' + esc(labelOf(f.sector)) + '</a></nav>');
  lines.push('    <div class="job-hero-row"><div>');
  lines.push('    <div class="job-org"><span class="ico" aria-hidden="true">' + f.sector.icon + '</span>' +
    (orgPages.length === 1 ? '<a href="' + Org.pathOf(orgPages[0]) + '"' + langAttr(org) + '>' + esc(org) + '</a>' : '<span' + langAttr(org) + '>' + esc(org || labelOf(f.sector)) + '</span>') + '</div>');
  lines.push('    <h1' + langAttr(job.title) + '>' + esc(job.title) + '</h1>');
  // العداد كيعوض شارة الأيام
  lines.push('    <div class="chips">' + chips.slice(countdown ? 1 : 0).filter(Boolean).join('') + '</div>');
  lines.push('    </div>' + countdown + '</div>');
  lines.push('  </div></header>');
  lines.push('  <main class="wrap-narrow page">');
  lines.push('    <article class="card s-' + f.sector.key + '">');
  if (exp.expired) {
    lines.push('    <div class="expired-banner">⛔ ' + T('انتهى أجل الترشيح لهذه المباراة', 'La date limite de ce concours est dépassée') +
      (deadline ? ' (' + bdi(oneLine(deadline)) + ')' : '') + (f.kind === 'results' ? '.' : T('. يبقى الإعلان هنا للاطلاع فقط.', '. L’annonce reste ici à titre d’information.')) + '</div>');
  }
  // unverified: لم نتمكن من الاطلاع على الإعلان الرسمي. true للإعلان كله، أو {ar, fr} لتحديد الجزء المعني
  if (job.unverified && !exp.expired) {
    const part = job.unverified === true ? '' : oneLine(T(job.unverified.ar, job.unverified.fr));
    lines.push('    <p class="verify-note" role="note"><b>⚠️ ' + T('تأكد من الإعلان الرسمي قبل إرسال طلبك.', 'Vérifiez l’annonce officielle avant d’envoyer votre candidature.') + '</b> ' +
      T('لم نتمكن من مطابقة هذه المعلومات مع الإعلان الرسمي', 'Nous n’avons pas pu comparer ces informations avec l’annonce officielle') + (part ? ' (' + esc(part) + ')' : '') +
      T('، ومصدرها مواقع التوظيف.', ' : elles viennent de sites d’emploi.') + '</p>');
  }
  if (facts.length) lines.push('    <div class="facts">' + facts.join('') + '</div>');
  const icsHref = !exp.expired && JobFormat.isValidIso(job.deadline) ? '/job/' + encodeURIComponent(job.id) + '/tadkir.ics' : '';
  lines.push('    ' + shareButton(job.title, pageUrl, job.id, icsHref));
  // الصورة (الإعلان الأصلي) كتبان أولا، وتحتها التفاصيل والجداول
  if (images.length) {
    lines.push('    <div class="gallery">' + images.map((im) =>
      '<figure><img src="' + esc(im.href) + '"' + sizeAttrs(im.href) + ' alt="' + esc(im.label || job.title) + '" loading="lazy">' +
      (im.label && im.label !== 'صورة الإعلان' ? '<figcaption>' + bdi(im.label) + '</figcaption>' : '') + '</figure>'
    ).join('') + '</div>');
    if (!details && !(Array.isArray(job.tables) && job.tables.length)) {
      lines.push('    <p class="info-banner">📝 ' + T('أهم معلومات الإعلان في الصورة، والتفاصيل الكاملة في الرابط الرسمي.', 'L’essentiel de l’annonce figure sur l’image ; tous les détails sont sur le lien officiel.') + '</p>');
    }
  }
  if (details) lines.push('    <h2>' + T('التفاصيل والشروط', 'Détails et conditions') + '</h2><div class="details"' + langAttr(details) + '>' + linkify(details) + '</div>');
  // من يفتح صفحة اللوائح يريد الرابط أولا، قبل شروط ووثائق ترشيح انتهى
  const tables = renderTables(job);
  const listsFirst = f.kind === 'results';
  if (tables && listsFirst) lines.push('    ' + tables);
  const cond = listBlock(T('الشروط', 'Conditions'), job.conditions);
  if (cond) lines.push('    ' + cond);
  const docs = listBlock(T('الوثائق المطلوبة', 'Documents demandés'), job.documents);
  if (docs) lines.push('    ' + docs);
  if (tables && !listsFirst) lines.push('    ' + tables);
  const spec = renderSpecialties(job);
  if (spec) lines.push('    ' + spec);
  if (pdfs.length) {
    lines.push('    <h2>' + T('ملفات الإعلان (PDF)', 'Fichiers de l’annonce (PDF)') + '</h2><div class="pdf-list">' + pdfs.map((p) =>
      '<a class="pdf-btn" href="' + esc(p.href) + '" target="_blank" rel="noopener noreferrer">📄 ' + bdi(p.label) + '</a>').join('') + '</div>');
  }
  const stepsHtml = listBlock(T('خطوات الترشيح', 'Étapes de la candidature'), job.steps);
  if (stepsHtml) lines.push('    ' + stepsHtml);
  lines.push('    <div class="apply-box"><p><strong>' + (exp.expired
    ? T('انتهى الترشيح. تابع اللوائح والمواعيد في الموقع الرسمي للجهة المنظمة.', 'Les candidatures sont closes. Suivez les listes et les dates sur le site officiel de l’organisme.')
    : applyLinks.length || f.kind === 'results'
    ? T('يتم الترشيح فقط عبر الموقع الرسمي للجهة المنظمة:', 'La candidature se fait uniquement sur le site officiel de l’organisme :')
    : T('طريقة الترشيح موضحة في الإعلان أعلاه.', 'La marche à suivre pour postuler est indiquée dans l’annonce ci-dessus.')) + '</strong></p><div class="actions">' +
    applyLinks.map((l) => '<a class="' + l.cls + '" href="' + esc(l.href) + '" target="_blank" rel="noopener noreferrer">' + esc(l.label) + '</a>').join('') +
    '<a class="btn btn-ghost" href="/">' + T('⬅️ مباريات أخرى', 'Autres concours ➡️') + '</a></div></div>');
  lines.push('    </article>');
  const exams = require('./namadij'), papers = exams.forJob(job);
  if (papers.length) {
    lines.push('    <section class="card"><h2 style="margin-top:0">' + T('نماذج امتحانات سابقة لنفس المباراة', 'Sujets des années précédentes pour ce concours') + '</h2><div class="lp-links">' +
      papers.map(exams.jobLink).join('').replace(/\{\{t:([\s\S]*?)\|\|([\s\S]*?)\}\}/g, (m, ar, fr) => T(ar, fr)) + '</div></section>');
  }
  const jobLinks = (heading, rows) => {
    if (rows.length) lines.push('    <section class="card"><h2 style="margin-top:0">' + heading + '</h2><ul class="related-list">' + jobListItems(rows, nowTs) + '</ul></section>');
  };
  jobLinks(T('إعلانات أخرى من ', 'Autres annonces : ') + bdi(org), siblings);
  jobLinks(T('مباريات مفتوحة أخرى', 'Autres concours ouverts'), related);
  // روابط لصفحات المدينة والقطاع (كتعاون Google والزوار يلقاو مباريات بحالها)
  const seeAlso = f.cities.filter((c) => c.key !== 'national').slice(0, 4)
    .map((c) => LANDING_CITIES.find((x) => x.key === c.key)).filter(Boolean)
    .map((c) => '<a href="' + esc(cityPath(c)) + '">📍 ' + T('مباريات ', 'Concours ') + esc(labelOf(c)) + '</a>');
  seeAlso.unshift(...orgPages.slice(0, 8).map(Org.chip));
  const sec = sectorByKey(f.sector.key);
  seeAlso.push('<a href="' + esc(sectorPath(sec)) + '">' + sec.icon + ' ' + T('مباريات ', 'Concours ') + esc(titleOf(sec)) + '</a>');
  lines.push('    <section class="card"><h2 style="margin-top:0">' + T('انظر أيضا', 'Voir aussi') + '</h2><div class="lp-links">' + seeAlso.join('') + '</div></section>');
  lines.push('  </main>');
  if (applyLinks.length && !exp.expired) {
    lines.push('  <div class="apply-bar"><a class="btn" href="' + esc(applyLinks[0].href) + '" target="_blank" rel="noopener noreferrer">✅ ' + T('سجّل الآن', 'Postuler') + '</a>' +
      '<a class="btn btn-wa" href="' + esc(waHref(job.title, pageUrl)) + '" target="_blank" rel="noopener noreferrer">📲 ' + T('واتساب', 'WhatsApp') + '</a>' +
      '<button type="button" class="btn btn-ghost btn-fav" data-save-job="' + esc(job.id) + '" aria-pressed="false" aria-label="' + T('حفظ', 'Enregistrer') + '">☆</button></div>');
  }
  lines.push('  ' + footerHtml('jobs'));
  lines.push('  <script>' + saveJobJs() + '</script>');
  lines.push('</body>');
  lines.push('</html>');
  return lines.join('\n');
}

// زر "احفظ" فصفحة المباراة (نفس اللائحة ديال الصفحة الرئيسية فـ localStorage)
const saveJobJs = () => '(function(){var K="mm_saved";function get(){try{return JSON.parse(localStorage.getItem(K)||"[]")}catch(e){return[]}}' +
  'function paint(){var s=get();document.querySelectorAll("[data-save-job]").forEach(function(b){var on=s.indexOf(b.getAttribute("data-save-job"))!==-1;' +
  'b.setAttribute("aria-pressed",on?"true":"false");b.textContent=b.classList.contains("btn-fav")?(on?"★":"☆"):(on?"★ ' + T('محفوظة', 'Enregistré') + '":"☆ ' + T('حفظ', 'Enregistrer') + '");}); }' +
  'document.addEventListener("click",function(e){var b=e.target.closest&&e.target.closest("[data-save-job]");if(!b)return;var id=b.getAttribute("data-save-job"),s=get(),i=s.indexOf(id);' +
  'if(i===-1)s.unshift(id);else s.splice(i,1);try{localStorage.setItem(K,JSON.stringify(s.slice(0,200)))}catch(err){}paint();});paint();})();';


/* ---------- زر واتساب ---------- */

function waHref(title, url) {
  return 'https://wa.me/?text=' + encodeURIComponent(oneLine(title) + '\n' + url);
}

function shareButton(title, url, saveId, icsHref) {
  return '<div class="share-row"><a class="btn btn-wa" href="' + esc(waHref(title, url)) +
    '" target="_blank" rel="noopener noreferrer">📲 ' + T('شارك عبر واتساب', 'Partager sur WhatsApp') + '</a>' +
    (saveId ? '<button type="button" class="btn btn-ghost" data-save-job="' + esc(saveId) + '" aria-pressed="false">☆ ' + T('حفظ', 'Enregistrer') + '</button>' : '') +
    (icsHref ? '<a class="btn btn-ghost" href="' + esc(icsHref) + '" rel="nofollow">📅 ' + T('أضف إلى التقويم', 'Ajouter au calendrier') + '</a>' : '') +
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
  const url = canonicalUrl(base, '/job/' + encodeURIComponent(job.id), true);
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
  const title = T('آخر أجل: ', 'Date limite : ') + truncate(oneLine(job.title), 120);
  const desc = T('آخر أجل للترشيح', 'Date limite de candidature') + (job.deadlineTime ? T(' (قبل ', ' (avant ') + job.deadlineTime + ')' : '') +
    T('. التفاصيل والرابط الرسمي: ', '. Détails et lien officiel : ') + url;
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
    alarm('-P1DT15H', T('بقي يومان على آخر أجل: ', 'Plus que 2 jours : ') + truncate(oneLine(job.title), 80)),
    alarm('-PT15H', T('غدا آخر أجل: ', 'Date limite demain : ') + truncate(oneLine(job.title), 80)),
    ['END:VEVENT', 'END:VCALENDAR']
  );
  return lines.map(icsFold).join('\r\n') + '\r\n';
}

/* ---------- صفحة "ما كاينش الانترنت" ---------- */

function renderOfflinePage(base) {
  const body = '    <section class="card offline-card">' +
    '<div class="offline-ico" aria-hidden="true">📡</div>' +
    '<h2>' + T('لا يوجد اتصال بالإنترنت', 'Pas de connexion Internet') + '</h2>' +
    '<p>' + T('هذه الصفحة غير محفوظة في هاتفك. ستفتح تلقائيا عند عودة الاتصال.', 'Cette page n’est pas enregistrée sur votre téléphone. Elle s’ouvrira dès le retour de la connexion.') + '</p>' +
    '<button type="button" class="btn" data-reload>🔄 ' + T('إعادة المحاولة', 'Réessayer') + '</button>' +
    '<div id="offlineSaved" hidden><h3>' + T('صفحات متاحة دون اتصال', 'Pages disponibles hors connexion') + '</h3><ul class="related-list" id="offlineList"></ul></div>' +
    '</section>\n' +
    '    <script>(function(){document.addEventListener("click",function(e){if(e.target.closest("[data-reload]"))location.reload();});' +
    'window.addEventListener("online",function(){location.reload();});' +
    'if(!window.caches)return;caches.keys().then(function(ks){return Promise.all(ks.filter(function(k){return k.indexOf("mm-pages-")===0}).map(function(k){return caches.open(k).then(function(c){return c.keys()})}))})' +
    '.then(function(all){var seen={},items=[];all.forEach(function(reqs){reqs.forEach(function(r){var u=new URL(r.url);var p=u.pathname.replace(/^\\/fr(?=\\/)/,"");if(p.indexOf("/job/")!==0||/\\.ics$/.test(p)||seen[p])return;seen[p]=1;items.push(u.pathname)})});' +
    'if(!items.length)return;var ul=document.getElementById("offlineList");items.slice(0,30).forEach(function(p){var li=document.createElement("li"),a=document.createElement("a");a.href=p;a.dir="auto";p=p.replace(/^\\/fr(?=\\/)/,"");' +
    'var tl={};try{tl=JSON.parse(localStorage.getItem("mm_titles")||"{}")}catch(e){}a.textContent="📄 "+(tl[p]||decodeURIComponent(p.replace("/job/","")).replace(/^job-\\d+-/,"").replace(/-/g," "));li.appendChild(a);ul.appendChild(li)});document.getElementById("offlineSaved").hidden=false;}).catch(function(){})})();</script>';
  return shell({
    title: T('لا يوجد اتصال بالإنترنت - ', 'Hors connexion - ') + SITE_NAME,
    description: T('لا يوجد اتصال بالإنترنت حاليا.', 'Pas de connexion Internet pour le moment.'),
    base,
    path: '/offline',
    body,
    band: { title: T('📡 دون اتصال', '📡 Hors connexion'), sub: T('يمكنك تصفح المباريات التي فتحتها من قبل', 'Les concours déjà ouverts restent consultables') }
  }).replace('<meta name="description"', '<meta name="robots" content="noindex">\n  <meta name="description"');
}

/* ---------- صفحة 404 ---------- */

function renderNotFound(base, isJob) {
  const title = isJob ? T('المباراة غير موجودة', 'Concours introuvable') : T('الصفحة غير موجودة', 'Page introuvable');
  const text = isJob ? T('ربما حُذف هذا الإعلان من الموقع أو أن الرابط غير صحيح.', 'Cette annonce a peut-être été retirée du site, ou le lien est incorrect.')
    : T('الرابط غير صحيح أو أن الصفحة لم تعد موجودة.', 'Le lien est incorrect ou la page n’existe plus.');
  return shell({
    title: title + ' - ' + SITE_NAME,
    description: text,
    base,
    path: '/',
    band: { title: '🔎 ' + title, sub: '' },
    body: '    <section class="card"><p>' + text + '</p><div class="actions"><a class="btn" href="/">' + T('كل المباريات', 'Tous les concours') +
      '</a><a class="btn btn-ghost" href="/articles">' + T('نصائح للمترشحين', 'Conseils aux candidats') + '</a></div></section>'
  }).replace(/  <link rel="canonical"[^>]*>\n/, '  <meta name="robots" content="noindex">\n');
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

// النسخة الفرنسية لكل مقال (articles.fr.json). source هو بصمة النص العربي: إذا تغير المقال العربي
// بعد الترجمة، أو لم يترجم بعد، تعرض الصفحة الفرنسية النص العربي بدل ترجمة قديمة
let frCache = { at: 0, map: {} };
function articleSource(a) {
  return crypto.createHash('sha256').update(a.title + '\n' + a.body).digest('hex').slice(0, 16);
}
function loadFrArticles() {
  const now = Date.now();
  if (frCache.at && now - frCache.at < 60 * 1000) return frCache.map;
  const map = {};
  try {
    JSON.parse(fs.readFileSync(ARTICLES_FR_FILE, 'utf8')).forEach((a) => {
      if (a && typeof a.slug === 'string' && typeof a.title === 'string' && typeof a.body === 'string') map[a.slug] = a;
    });
  } catch (e) { /* بلا ترجمات: كل المقالات تبقى بالعربية */ }
  frCache = { at: now, map };
  return map;
}
function hasFrench(a) {
  const fr = loadFrArticles()[a.slug];
  return !!fr && fr.source === articleSource(a);
}
// المقال بلغة الصفحة
function localArticle(a) {
  if (!isFr() || !hasFrench(a)) return a;
  const fr = loadFrArticles()[a.slug];
  return { ...a, title: fr.title, description: fr.description, category: fr.category, body: fr.body, image: fr.image || a.image };
}
const CATEGORY_FR = { 'نصائح': 'Conseils', 'دليل الترشيح': 'Guide de candidature' };
const categoryOf = (a) => (isFr() && CATEGORY_FR[a.category]) || a.category;
const articleDate = (iso) => JobFormat.formatDate(iso, cur.lang) || iso || '';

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
// جدول: | خانة | خانة | ، والسطر الثاني | --- | --- |
// وسائط: ![وصف](رابط-صورة)  و  !pdf[عنوان](رابط-pdf)  كل واحد فسطر لوحدو
const MEDIA_IMG_RE = /^!\[([^\]]*)\]\(([^\s)]+)\)$/;
const MEDIA_PDF_RE = /^!pdf\[([^\]]+)\]\(([^\s)]+)\)$/i;

function renderMedia(line) {
  let m = MEDIA_PDF_RE.exec(line);
  if (m) {
    const href = safeHref(m[2]);
    if (!href) return '';
    return '<div class="pdf-card"><span class="pdf-ico">📄</span><div class="pdf-info"><strong>' + esc(m[1]) + '</strong><small>' + T('ملف PDF', 'Fichier PDF') + '</small></div>' +
      '<a class="pdf-btn" href="' + esc(href) + '" target="_blank" rel="noopener noreferrer" download>' + T('تحميل', 'Télécharger') + '</a></div>';
  }
  m = MEDIA_IMG_RE.exec(line);
  if (m) {
    const src = safeHref(m[2]);
    if (!src) return '';
    const alt = m[1].trim();
    return '<figure class="article-fig"><img src="' + esc(src) + '"' + sizeAttrs(src) + ' alt="' + esc(alt) + '" loading="lazy">' +
      (alt ? '<figcaption>' + esc(alt) + '</figcaption>' : '') + '</figure>';
  }
  return null;
}

function tableCells(line) {
  return line.replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
}

function renderArticleTable(lines) {
  const row = (line, tag) => '<tr>' + tableCells(line).map((c) => '<' + tag + '>' + inlineFmt(c) + '</' + tag + '>').join('') + '</tr>';
  return '<div class="table-wrap"><table class="job-table"><thead>' + row(lines[0], 'th') + '</thead><tbody>' + lines.slice(2).map((l) => row(l, 'td')).join('') + '</tbody></table></div>';
}

function isTable(lines) {
  return lines.length > 2 && lines.every((l) => /^\|.*\|$/.test(l)) && tableCells(lines[1]).every((c) => /^:?-{3,}:?$/.test(c));
}

function renderArticleBody(text) {
  const blocks = String(text || '').replace(/\r/g, '').split(/\n{2,}/);
  return blocks.map((block) => {
    const lines = block.split('\n').map((l) => l.trim()).filter(Boolean);
    if (!lines.length) return '';
    if (lines.every((l) => renderMedia(l) !== null)) return lines.map(renderMedia).join('');
    if (isTable(lines)) return renderArticleTable(lines);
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

// opts.path: المسار العربي. opts.pair: الصفحة مترجمة كاملة وتظهر في Google باللغتين
function shell(opts) {
  const url = canonicalUrl(opts.base, opts.path, opts.pair);
  const lines = [];
  lines.push('<!DOCTYPE html>');
  lines.push(htmlTag());
  lines.push('<head>');
  lines.push('  <script>window.dataLayer = window.dataLayer || []; dataLayer.push({ \'gtm.start\': new Date().getTime(), event: \'gtm.js\' });</script>');
  lines.push('  <script async src="https://www.googletagmanager.com/gtm.js?id=GTM-TX38RWSL"></script>');
  lines.push('  <meta charset="UTF-8">');
  lines.push('  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">');
  lines.push('  <title>' + esc(opts.title) + '</title>');
  lines.push('  <meta name="description" content="' + esc(opts.description) + '">');
  lines.push('  ' + headLinks(opts.base, opts.path, opts.pair));
  lines.push('  <meta property="og:site_name" content="' + SITE_NAME + '">');
  lines.push('  <meta property="og:locale" content="' + ogLocale() + '">');
  lines.push('  <meta property="og:type" content="' + (opts.ogType || 'website') + '">');
  lines.push('  <meta property="og:url" content="' + esc(url) + '">');
  lines.push('  <meta property="og:title" content="' + esc(opts.ogTitle || opts.title) + '">');
  lines.push('  <meta property="og:description" content="' + esc(opts.description) + '">');
  lines.push(...(opts.ogImage ? ogImageTags(opts.ogImage, opts.ogImageSrc, opts.ogTitle || opts.title) : defaultOgTags(opts.base, opts.path, opts.ogTitle || opts.title)));
  lines.push('  <meta name="twitter:card" content="summary_large_image">');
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
  if (opts.hero) lines.push(opts.hero);
  else if (opts.band) {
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

// صورة الغلاف: أول ما يراه الزائر في المقال وفي لائحة المقالات
function coverHtml(a, loading) {
  const src = safeHref(a.image);
  return src ? '<img class="article-cover" src="' + esc(src) + '"' + sizeAttrs(src) + ' alt="' + (loading === 'lazy' ? '' : esc(a.title)) + '" loading="' + loading + '">' : '';
}

function renderArticlesIndex(base) {
  const cards = loadArticles().map(localArticle).map((a) =>
    '<div class="article-card"' + langAttr(a.title) + '>' + coverHtml(a, 'lazy') + '<h2><a href="/articles/' + esc(encodeURIComponent(a.slug)) + '">' + esc(a.title) + '</a></h2>' +
    '<p class="article-meta">' + (a.category ? '<span class="tag">' + esc(categoryOf(a)) + '</span> ' : '') + esc(articleDate(a.date)) + '</p>' +
    '<p>' + esc(a.description || '') + '</p></div>').join('\n');
  const body = '' +
    (cards ? '    <div class="article-list">' + cards + '</div>' : '    <p>' + T('ستنشر مقالات جديدة قريبا.', 'De nouveaux articles arrivent bientôt.') + '</p>');
  return shell({
    title: T('مقالات ونصائح لمباريات التوظيف بالمغرب', 'Conseils et guides pour les concours au Maroc') + ' - ' + SITE_NAME,
    description: T('أدلة ونصائح عملية للمترشحين لمباريات التوظيف بالمغرب: الوثائق المطلوبة، طريقة الترشيح، والتحضير للاختبارات.',
      'Guides et conseils pratiques pour les candidats aux concours de recrutement au Maroc : documents, candidature et préparation aux épreuves.'),
    base,
    path: '/articles',
    pair: true,
    active: 'articles',
    band: {
      title: T('📚 مقالات ونصائح للمترشحين', '📚 Conseils pour les candidats'),
      sub: T('أدلة عملية حول الوثائق والترشيح والتحضير لمباريات التوظيف بالمغرب.', 'Des guides pratiques sur les documents, la candidature et la préparation aux concours au Maroc.')
    },
    body
  });
}

function renderArticlePage(original, base) {
  const a = localArticle(original);
  const pair = hasFrench(original);
  const pathName = '/articles/' + encodeURIComponent(a.slug);
  const url = canonicalUrl(base, pathName, pair);
  let ogSrc = a.image;
  if (!ogSrc) { const mm = /!\[[^\]]*\]\(([^\s)]+)\)/.exec(String(a.body || '')); if (mm) ogSrc = mm[1]; }
  const ogImage = ogSrc ? absoluteUrl(base, ogSrc) : '';
  const related = loadArticles().filter((x) => x.slug !== a.slug).slice(0, 4).map(localArticle);
  const body = '    <nav class="crumbs" aria-label="' + T('مسار التصفح', 'Fil d’Ariane') + '"><a href="/">' + T('المباريات', 'Concours') + '</a> › <a href="/articles">' + T('نصائح', 'Conseils') + '</a></nav>\n    <article class="card">\n' +
    (isFr() && !pair ? '    <p class="info-banner">Cet article n’est disponible qu’en arabe pour le moment.</p>\n' : '') +
    '    ' + coverHtml(a, 'eager') + '\n' +
    '    <h1' + langAttr(a.title) + '>' + esc(a.title) + '</h1>\n' +
    '    <p class="article-meta">' + (a.category ? '<span class="tag">' + esc(categoryOf(a)) + '</span> ' : '') +
    T('نُشر في ', 'Publié le ') + esc(articleDate(a.date)) + (a.updated && a.updated !== a.date ? T(' · حُدّث في ', ' · Mis à jour le ') + esc(articleDate(a.updated)) : '') + '</p>\n' +
    '    ' + shareButton(a.title, url) + '\n' +
    '    <div class="article-body"' + langAttr(a.body) + '>' + renderArticleBody(a.body) + '</div>\n' +
    '    <p class="article-meta" style="margin-top:22px">' + T('المرجع الوحيد هو الإعلان الرسمي للجهة المنظمة للمباراة. تأكد منه قبل أي ترشيح.',
      'Seul l’avis officiel de l’organisme fait foi. Vérifiez-le avant toute candidature.') + '</p>\n' +
    '    </article>' +
    (related.length ? '\n    <section class="card"><h2 style="margin-top:0">' + T('مقالات أخرى', 'Autres articles') + '</h2><ul class="related-list">' + related.map((r) =>
      '<li><a href="/articles/' + esc(encodeURIComponent(r.slug)) + '"' + langAttr(r.title) + '>' + esc(r.title) + '</a></li>').join('') + '</ul></section>' : '');
  return shell({
    title: truncate(a.title, 70) + ' - ' + SITE_NAME,
    description: truncate(a.description, 160),
    base,
    path: pathName,
    pair,
    ogType: 'article',
    ogTitle: truncate(a.title, 90),
    ogImage,
    ogImageSrc: ogSrc,
    active: 'articles',
    body,
    jsonld: {
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: truncate(a.title, 110),
      description: truncate(a.description, 200),
      inLanguage: pair ? cur.lang : 'ar',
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
const SECTOR_TITLES_FR = {
  justice: 'Justice', health: 'Santé', edu: 'Enseignement et formation', security: 'Sécurité, protection civile et prisons',
  finance: 'Finances, douane et impôts', interior: 'Collectivités territoriales et Intérieur', enterprise: 'Établissements et entreprises publics',
  public: 'Administrations et ministères', other: 'Organisations internationales et secteur privé'
};
const titleOf = (sc) => T(sc.title, SECTOR_TITLES_FR[sc.key] || sc.title);

const LANDING_CITIES = JobFacets.CITIES.map((c) => ({ key: c.key, label: c.label, fr: c.fr, slug: CITY_SLUG_OVERRIDES[c.key] || c.key }));
const LANDING_SECTORS = JobFacets.SECTORS.map((sc) => ({
  key: sc.key, label: sc.label, fr: sc.fr, icon: sc.icon, title: SECTOR_TITLES[sc.key] || sc.label, slug: SECTOR_SLUGS[sc.key] || sc.key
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

// مفتوحة = مازال فيها الترشيح (اللوائح والنتائج وقانون المالية لا تحتسب)
const openRecruit = (r) => !r.expired && JobFacets.kindOf(r.job) === 'recruit';

// عدد المباريات المفتوحة لكل مدينة/قطاع (للصفحات الجامعة والـ sitemap)
function landingCounts(kind, nowTs) {
  const counts = {};
  listedJobs(loadJobs(), nowTs).forEach((r) => {
    const isOpen = openRecruit(r);
    const keys = kind === 'city' ? JobFacets.citiesOf(r.job).map((c) => c.key) : [JobFacets.sectorOf(r.job).key];
    keys.forEach((k) => {
      if (!counts[k]) counts[k] = { open: 0, all: 0 };
      counts[k].all++;
      if (isOpen) counts[k].open++;
    });
  });
  return counts;
}

function jobListItems(rows, nowTs) {
  return rows.map((r) => {
    const j = r.job;
    const d = JobFacets.daysLeft(j.deadline, nowTs);
    const dl = deadlineText(j);
    const meta = [bdi(orgOf(j))];
    if (d !== null) meta.push(esc(daysText(d)));
    else if (dl) meta.push(T('آخر أجل: ', 'Date limite : ') + bdi(truncate(oneLine(dl), 50)));
    return '<li><a href="/job/' + esc(encodeURIComponent(j.id)) + '"><span class="rl-t"' + langAttr(j.title) + '>' + esc(j.title) + '</span>' +
      '<small>' + meta.filter(Boolean).join(' · ') + '</small></a></li>';
  }).join('');
}

const LANDING_CSS = '\n    .lp-intro { color: var(--muted); line-height: 1.9; margin: 0 0 6px; }';

function landingLinks(kind, counts, currentKey) {
  const list = kind === 'city' ? LANDING_CITIES : LANDING_SECTORS;
  return '<div class="lp-links">' + list
    .filter((x) => counts[x.key] && counts[x.key].all)
    .sort((a, b) => counts[b.key].open - counts[a.key].open || counts[b.key].all - counts[a.key].all)
    .map((x) => '<a href="' + esc(kind === 'city' ? cityPath(x) : sectorPath(x)) + '"' + (x.key === currentKey ? ' aria-current="page"' : '') + '>' +
      (x.icon ? '<span aria-hidden="true">' + x.icon + '</span>' : '📍 ') + esc(kind === 'city' ? labelOf(x) : titleOf(x)) +
      (counts[x.key].open ? '<b>' + counts[x.key].open + '</b>' : '') + '</a>')
    .join('') + '</div>';
}

// "مباراة واحدة / مباراتان / 5 مباريات / 12 مباراة"، وبالفرنسية "5 concours"
function countWord(n, one, two, few, many) {
  if (n === 1) return one;
  if (n === 2) return two;
  return n + ' ' + (n >= 3 && n <= 10 ? few : many);
}
const nJobs = (n) => T(countWord(n, 'مباراة واحدة', 'مباراتان', 'مباريات', 'مباراة'), n + ' concours');
const nPosts = (n) => T(countWord(n, 'منصب واحد', 'منصبان', 'مناصب', 'منصبا'), n + (n > 1 ? ' postes' : ' poste'));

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
  const name = isCity ? labelOf(item) : titleOf(item);
  const pathName = isCity ? cityPath(item) : sectorPath(item);
  const url = base + pathName;
  const rows = landingJobs(kind, item.key, now);
  const open = rows.filter(openRecruit);
  const lists = rows.filter((r) => !r.expired && !openRecruit(r));
  const closed = rows.filter((r) => r.expired);
  const where = isCity ? T('في ' + name, 'à ' + name) : T('في قطاع ' + name, '- secteur ' + name);
  const heading = T('مباريات ', isCity ? 'Concours à ' : 'Concours : ') + name + ' ' + year;

  const title = T('مباريات ' + name + ' ' + year + ': آخر مباريات التوظيف ' + where, heading + ' - offres de recrutement') + ' - ' + SITE_NAME;
  const openText = nJobs(open.length) + T(' (المفتوحة حاليا)', open.length > 1 ? ' ouverts' : ' ouvert');
  const description = open.length
    ? openText + ' ' + where +
      T(': الشروط، الوثائق، آخر أجل والرابط الرسمي للترشيح.', ' : conditions, documents, date limite et lien officiel de candidature.')
    : T('مباريات التوظيف ' + where + ' ' + year + ': الإعلانات الجديدة، الشروط، الوثائق وآخر أجل للترشيح.',
      'Concours de recrutement ' + where + ' ' + year + ' : nouvelles annonces, conditions, documents et date limite.');

  const intro = isCity
    ? T('تجد هنا مباريات التوظيف التي تشمل مناصب في ' + name + ' ونواحيها: الجماعات، المستشفيات، الإدارات والمؤسسات العمومية. ' +
      'تتضمن كل مباراة الشروط والوثائق المطلوبة وآخر أجل والرابط الرسمي. اطلع أيضا على المباريات الوطنية، فهي مفتوحة أمام المترشحين من جميع المدن.',
      'Retrouvez ici les concours proposant des postes à ' + name + ' et dans sa région : communes, hôpitaux, administrations et établissements publics. ' +
      'Chaque concours présente les conditions, les documents, la date limite et le lien officiel. Pensez aussi aux concours nationaux, ouverts aux candidats de toutes les villes.')
    : T('تجد هنا مباريات التوظيف في قطاع ' + name + ' بالمغرب: الإعلانات الجديدة، عدد المناصب، الشروط، الوثائق وآخر أجل، مع الرابط الرسمي للترشيح.',
      'Retrouvez ici les concours de recrutement au Maroc dans le secteur « ' + name + ' » : nouvelles annonces, nombre de postes, conditions, documents et date limite, avec le lien officiel.');

  const Org = require('./organismes');
  const orgs = isCity ? [] : Org.LIST.filter((o) => o.s === item.key).map((o) => ({ o, n: Org.collect(o, now).open.length })).sort((a, b) => b.n - a.n).slice(0, 14);
  const counts = landingCounts(kind, now);
  const otherCounts = landingCounts(isCity ? 'sector' : 'city', now);
  const hubName = isCity ? T('المدن', 'Villes') : T('القطاعات', 'Secteurs');
  const body = '    <nav class="crumbs" aria-label="' + T('مسار التصفح', 'Fil d’Ariane') + '"><a href="/">' + T('المباريات', 'Concours') + '</a> › <a href="' + (isCity ? '/villes' : '/secteurs') + '">' +
      hubName + '</a> › ' + esc(name) + '</nav>\n' +
    '    <section class="card"><p class="lp-intro">' + esc(intro) + '</p></section>\n' +
    '    <section class="card"><h2 style="margin-top:0">✅ ' + T('المباريات المفتوحة ', 'Concours ouverts ') + esc(where) + ' (' + open.length + ')</h2>' +
    (open.length ? '<ul class="related-list">' + jobListItems(open, now) + '</ul>'
      : '<p class="lp-intro">' + T('لا توجد حاليا مباراة مفتوحة ', 'Aucun concours ouvert pour le moment ') + esc(where) + '. ' +
        T('عد لاحقا، أو تصفح <a href="/">كل المباريات</a>.', 'Revenez plus tard ou consultez <a href="/">tous les concours</a>.') + '</p>') +
    '</section>\n' +
    (lists.length ? '    <section class="card"><h2 style="margin-top:0">📋 ' + T('لوائح ونتائج ومواعيد', 'Listes, résultats et dates') + '</h2><ul class="related-list">' + jobListItems(lists, now) + '</ul></section>\n' : '') +
    (closed.length ? '    <section class="card"><h2 style="margin-top:0">⛔ ' + T('مباريات انتهت مؤخرا', 'Concours récemment terminés') + '</h2><ul class="related-list">' + jobListItems(closed, now) + '</ul></section>\n' : '') +
    (orgs.length ? '    <section class="card"><h2 style="margin-top:0">' + T('🏛️ حسب المؤسسة', '🏛️ Par organisme') + '</h2><div class="lp-links">' +
      orgs.map((x) => '<a href="' + Org.pathOf(x.o) + '">' + esc(Org.nameOf(x.o)) + (x.n ? '<b>' + x.n + '</b>' : '') + '</a>').join('') + '</div></section>\n' : '') +
    '    <section class="card"><h2 style="margin-top:0">' + (isCity ? T('📍 مباريات في مدن أخرى', '📍 Concours dans d’autres villes') : T('🏢 قطاعات أخرى', '🏢 Autres secteurs')) + '</h2>' + landingLinks(kind, counts, item.key) +
    '<h2>' + (isCity ? T('🏢 المباريات حسب القطاع', '🏢 Concours par secteur') : T('📍 المباريات حسب المدينة', '📍 Concours par ville')) + '</h2>' + landingLinks(isCity ? 'sector' : 'city', otherCounts, '') + '</section>';

  const html = shell({
    title,
    description: truncate(description, 160),
    base,
    path: pathName,
    active: 'jobs',
    band: {
      title: (isCity ? '📍 ' : (item.icon || '') + ' ') + heading,
      sub: open.length ? openText : T('آخر مباريات التوظيف ' + where, 'Derniers concours ' + where)
    },
    body,
    jsonld: isFr() ? null : {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'CollectionPage', name: heading, url, inLanguage: 'ar',
          isPartOf: { '@type': 'WebSite', name: SITE_NAME, url: base + '/' }
        },
        {
          '@type': 'BreadcrumbList', itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'المباريات', item: base + '/' },
            { '@type': 'ListItem', position: 2, name: hubName, item: base + (isCity ? '/villes' : '/secteurs') },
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
  const body = '    <nav class="crumbs" aria-label="' + T('مسار التصفح', 'Fil d’Ariane') + '"><a href="/">' + T('المباريات', 'Concours') + '</a> › ' + (isCity ? T('المدن', 'Villes') : T('القطاعات', 'Secteurs')) + '</nav>\n' +
    '    <section class="card"><p class="lp-intro">' + (isCity
      ? T('اختر مدينتك لتطلع على كل مباريات التوظيف التي تشمل مناصب فيها. الرقم هو عدد المباريات المفتوحة حاليا.',
        'Choisissez votre ville pour voir tous les concours qui y proposent des postes. Le chiffre indique le nombre de concours ouverts.')
      : T('اختر القطاع الذي يهمك لتطلع على كل مبارياته. الرقم هو عدد المباريات المفتوحة حاليا.',
        'Choisissez le secteur qui vous intéresse pour voir tous ses concours. Le chiffre indique le nombre de concours ouverts.')) + '</p>' +
    landingLinks(kind, counts, '') + '</section>\n' +
    '    <section class="card"><h2 style="margin-top:0">' + (isCity ? T('🏢 المباريات حسب القطاع', '🏢 Concours par secteur') : T('📍 المباريات حسب المدينة', '📍 Concours par ville')) + '</h2>' +
    landingLinks(isCity ? 'sector' : 'city', landingCounts(isCity ? 'sector' : 'city', now), '') + '</section>';
  return shell({
    title: (isCity ? T('مباريات التوظيف حسب المدينة ' + year + ': الرباط، الدار البيضاء، مراكش، فاس...', 'Concours par ville ' + year + ' : Rabat, Casablanca, Marrakech, Fès...')
      : T('مباريات التوظيف حسب القطاع ' + year + ': الصحة، التعليم، الجماعات...', 'Concours par secteur ' + year + ' : santé, enseignement, communes...')) + ' - ' + SITE_NAME,
    description: isCity ? T('كل مباريات التوظيف بالمغرب مرتبة حسب المدينة: المباريات المفتوحة في مدينتك، والشروط، وآخر أجل.',
      'Tous les concours de recrutement au Maroc classés par ville : concours ouverts près de chez vous, conditions et date limite.')
      : T('كل مباريات التوظيف بالمغرب مرتبة حسب القطاع: الصحة، التعليم، الجماعات، المالية، الأمن والمؤسسات العمومية.',
        'Tous les concours de recrutement au Maroc classés par secteur : santé, enseignement, communes, finances, sécurité et établissements publics.'),
    base,
    path: isCity ? '/villes' : '/secteurs',
    active: 'jobs',
    band: {
      title: isCity ? T('📍 المباريات حسب المدينة', '📍 Concours par ville') : T('🏢 المباريات حسب القطاع', '🏢 Concours par secteur'),
      sub: T('اختر واطلع على المباريات المفتوحة', 'Choisissez et découvrez les concours ouverts')
    },
    body
  }).replace('  </style>', LANDING_CSS + '\n  </style>');
}

/* ---------- وظائف عمومية وحكومية: المباريات المفتوحة مرتبة حسب الشهادة ---------- */

// شركات خاصة قد يصنفها التخمين ضمن قطاع عمومي: لا تدخل صفحة الوظائف العمومية
const PRIVATE_ORG_RE = /إنوي|\binwi\b/i;
const PUBLIC_LEVELS = [
  ['nobac', 'بشهادة التأهيل المهني أو دون باكالوريا', 'sans bac ou avec un diplôme de qualification'],
  ['bac', 'بدبلوم تقني أو بمستوى الباكالوريا', 'avec un diplôme de technicien ou le niveau bac'],
  ['bac2', 'بدبلوم تقني متخصص (باك+2)', 'avec un diplôme de technicien spécialisé (bac+2)'],
  ['licence', 'بالإجازة (باك+3)', 'avec une licence (bac+3)'],
  ['master', 'بالماستر أو دبلوم مهندس (باك+5)', 'avec un master ou un diplôme d’ingénieur (bac+5)'],
  ['doctorat', 'بالدكتوراه', 'avec un doctorat'],
  ['', 'بشهادات مختلفة حسب المنصب', 'avec un diplôme variable selon le poste']
];

function publicJobs(nowTs) {
  return listedJobs(loadJobs(), nowTs).filter((r) => openRecruit(r) && JobFacets.sectorOf(r.job).key !== 'other' &&
    !PRIVATE_ORG_RE.test(r.job.org + ' ' + r.job.title) && !ConcoursFr.isInternal(r.job));
}

function renderPublicJobs(base, nowTs) {
  const now = nowTs || Date.now();
  const year = yearOf(now);
  const rows = publicJobs(now).sort((a, b) => String(a.job.deadline || '9').localeCompare(String(b.job.deadline || '9')));
  const groups = PUBLIC_LEVELS.map(([key, ar, fr]) => ({
    id: 'niveau-' + (key || 'autres'), label: T(ar, fr),
    rows: rows.filter((r) => { const l = JobFacets.levelsOf(r.job); return key ? l.some((x) => x.key === key) : !l.length; })
  })).filter((g) => g.rows.length);
  const name = T('وظائف عمومية وحكومية', 'Emploi public');
  const body = '    <nav class="crumbs" aria-label="' + T('مسار التصفح', 'Fil d’Ariane') + '"><a href="/">' + T('المباريات', 'Concours') + '</a> › ' + name + '</nav>\n' +
    '    <section class="card"><p class="lp-intro">' + T(
      'تجد هنا الوظائف العمومية والحكومية المفتوحة للترشيح حاليا في الوزارات والجماعات الترابية والمستشفيات والجامعات والمؤسسات والمقاولات العمومية، مرتبة حسب الشهادة ثم حسب آخر أجل. اختر شهادتك:',
      'Retrouvez ici les emplois publics ouverts aux candidatures dans les ministères, communes, hôpitaux, universités, établissements et entreprises publics, classés par diplôme puis par date limite. Choisissez votre diplôme :') + '</p>' +
    '<div class="lp-links">' + groups.map((g) => '<a href="#' + g.id + '">🎓 ' + esc(g.label.charAt(0).toUpperCase() + g.label.slice(1)) + '<b>' + g.rows.length + '</b></a>').join('') + '</div>' +
    '<p class="lp-intro">' + T('قد يظهر الإعلان الواحد تحت أكثر من شهادة إذا كان يضم مناصب مختلفة. تأكد دائما من الشهادة والتخصص المطلوبين في الإعلان.',
      'Une même annonce peut apparaître sous plusieurs diplômes si elle regroupe des postes différents. Vérifiez toujours le diplôme et la spécialité exigés dans l’annonce.') + '</p></section>\n' +
    groups.map((g) => '    <section class="card" id="' + g.id + '"><h2 style="margin-top:0">' + T('وظائف عمومية ', 'Emplois publics ') + esc(g.label) + '</h2><ul class="related-list">' + jobListItems(g.rows, now) + '</ul></section>\n').join('') +
    (groups.length ? '' : '    <section class="card"><p class="lp-intro">' + T('لا توجد حاليا وظيفة عمومية مفتوحة للترشيح.', 'Aucun emploi public ouvert pour le moment.') + '</p></section>\n') +
    '    <section class="card"><h2 style="margin-top:0">' + T('أسئلة شائعة حول الوظائف العمومية', 'Questions fréquentes sur l’emploi public') + '</h2>' +
    '<h3>' + T('ما الفرق بين الوظائف العمومية والوظائف الحكومية؟', 'Fonction publique ou établissement public : quelle différence ?') + '</h3>' +
    '<p class="lp-intro">' + T('تستعمل العبارتان غالبا بالمعنى نفسه في الإعلانات. والمهم هو الجهة المشغلة: موظفو إدارات الدولة يخضعون للنظام الأساسي العام للوظيفة العمومية (الظهير الشريف رقم 1.58.008)، أما المؤسسات والمقاولات العمومية فلها في الغالب أنظمة خاصة بها، فاقرأ شروط كل إعلان.',
      'Les fonctionnaires de l’État relèvent du statut général de la fonction publique (dahir n° 1.58.008). Les établissements et entreprises publics ont le plus souvent leur propre statut : lisez les conditions de chaque annonce.') + '</p>' +
    '<h3>' + T('كيف يتم التوظيف في الوظيفة العمومية؟', 'Comment se fait le recrutement dans la fonction publique ?') + '</h3>' +
    '<p class="lp-intro">' + T('أساسا عن طريق المباراة، ضمانا للمساواة بين المترشحين. اطلع على <a href="/articles/concours-ecrit-ou-selection-sur-dossier">الفرق بين الاختبار والانتقاء على أساس الملف</a> وعلى <a href="/articles/documents-requis-concours-maroc">الوثائق المطلوبة عادة</a>.',
      'Principalement par concours, pour garantir l’égalité entre les candidats. Voir <a href="/articles/documents-requis-concours-maroc">les documents demandés</a>.') + '</p>' +
    '<h3>' + T('ما الدرجة والسلم المناسبان لشهادتي؟', 'Quel grade et quelle échelle pour mon diplôme ?') + '</h3>' +
    '<p class="lp-intro">' + T('تجد الجواب في مقال <a href="/articles/grades-echelles-fonction-publique-maroc">الدرجة والسلم في الوظيفة العمومية</a>، والأجور في مقال <a href="/articles/salaire-fonction-publique-maroc-2027">أجور الوظيفة العمومية 2027</a>.',
      'Voir <a href="/articles/grades-echelles-fonction-publique-maroc">grades et échelles de la fonction publique</a> et <a href="/articles/salaire-fonction-publique-maroc-2027">les salaires 2027</a>.') + '</p>' +
    '<h2>' + T('🏢 المباريات حسب القطاع', '🏢 Concours par secteur') + '</h2>' + landingLinks('sector', landingCounts('sector', now), '') + '</section>';
  return shell({
    title: T('وظائف عمومية وحكومية بالمغرب ' + year + ' حسب الشهادة', 'Emploi public au Maroc ' + year + ' : offres par diplôme') + ' - ' + SITE_NAME,
    description: T('وظائف عمومية ووظائف حكومية مفتوحة للترشيح بالمغرب ' + year + ': ابحث حسب شهادتك، من التأهيل المهني إلى الدكتوراه، مع الشروط وآخر أجل.',
      'Emplois publics ouverts au Maroc en ' + year + ' : cherchez selon votre diplôme, du niveau bac au doctorat, avec conditions et date limite.'),
    base,
    path: '/wadaif-omomiya',
    active: 'jobs',
    band: { title: '🏛️ ' + T('وظائف عمومية وحكومية بالمغرب ' + year, 'Emploi public au Maroc ' + year), sub: T('اختر شهادتك واطلع على الوظائف المفتوحة', 'Choisissez votre diplôme et découvrez les postes ouverts') },
    body
  }).replace('  </style>', LANDING_CSS + '\n    [id^="niveau-"] { scroll-margin-top: 76px; }\n    .lp-links + .lp-intro { margin-top: 14px; }\n    .card h3 { margin: 18px 0 2px; font-size: 16.5px; }\n  </style>');
}

// روابط الصفحات اللي فيها مباريات (للـ sitemap)
function landingSitemapPaths(nowTs) {
  const out = ['/villes', '/secteurs', '/wadaif-omomiya'];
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
  const main = ['/', '/cv'].concat(require('./namadij').PATHS, require('./psychotests').PATHS, require('./formations').PATHS, '/documents', DocModels.DOCS.map((d) => '/documents/' + d.id), '/tableaux', TableTemplates.LIST.map((x) => '/tableaux/' + x.id), '/presentations', DeckTemplates.LIST.map((x) => '/presentations/' + x.id), ['/soutenance', '/soutenance/modakkira', '/soutenance/maraji3', '/soutenance/lista', '/articles', '/about.html', '/contact.html', '/privacy-policy.html']);
  // الصفحات المترجمة كاملة وحدها تدخل بالفرنسية (المباريات والمدن أصلها العربي)
  const orgs = require('./organismes').sitemapPaths(nowTs || Date.now());
  const urls = main.concat(main.map(frPath), orgs, orgs.map(frPath), landingSitemapPaths(nowTs)).map((p) => ({ loc: base + p }));
  loadArticles().forEach((a) => {
    const p = '/articles/' + encodeURIComponent(a.slug);
    const d = a.updated || a.date;
    (hasFrench(a) ? [p, frPath(p)] : [p]).forEach((x) => {
      const entry = { loc: base + x };
      if (d && /^\d{4}-\d{2}-\d{2}$/.test(d)) entry.lastmod = d;
      urls.push(entry);
    });
  });
  listedJobs(loadJobs(), nowTs).filter((r) => !isThin(r.job)).forEach((r) => {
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
  renderNotFound,
  langAttr,
  truncate,
  countWord,
  examTs,
  T,
  inLang,
  frPath,
  shell,
  isThin,
  hasFrench,
  textLang,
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
  renderPublicJobs,
  HIDE_AFTER_DAYS,
  loadJobs,
  findJob,
  esc,
  getDeadlineTs,
  expiryInfo,
  isListed,
  yearsLabel,
  listedJobs,
  seoHead,
  renderIndexCards,
  fillHome,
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
