'use strict';

const express = require('express');
const path = require('path');
const fs = require('fs');
const seo = require('./seo');
const documents = require('./documents');
const tables = require('./tables');
const presentations = require('./presentations');
const soutenance = require('./soutenance');
const formations = require('./formations');
const namadij = require('./namadij');
const organismes = require('./organismes');
const psychotests = require('./psychotests');

const chatHandler = require('./api/chat');
const publishHandler = require('./api/publish');
const pushHandler = require('./api/push');

const app = express();

const PUBLIC_CSP = [
  "base-uri 'self'",
  "object-src 'none'",
  "frame-ancestors 'self'",
  'upgrade-insecure-requests'
].join('; ');

const ADMIN_CSP = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data:",
  "connect-src 'self'",
  "frame-src 'none'",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'self'",
  "frame-ancestors 'none'"
].join('; ');

// إخفاء هوية Express لتقليل كشف معلومات السيرفر
app.disable('x-powered-by');

// رؤوس أمان أساسية لحماية الموقع والزوار
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  // المتصفح يخدم ديما بـ HTTPS مع هاد الموقع (سنة كاملة)
  res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
  // CSP خفيفة ما كتكسرش Google Analytics / AdSense
  res.setHeader('Content-Security-Policy', PUBLIC_CSP);
  next();
});

// لوحة الإدارة: CSP صارمة. حتى إلا دخل شي كود خبيث للصفحة،
// ما يقدرش يصيفط كلمة السر لشي سيرفر آخر (connect-src 'self')
// ولا يتحط الصفحة وسط موقع آخر (frame-ancestors 'none').
app.use(['/admin.html', '/admin-articles.html'], (req, res, next) => {
  res.setHeader('Content-Security-Policy', ADMIN_CSP);
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  next();
});

// قراءة JSON: المساعد كياخد غير رسائل قصيرة، والنشر 5MB لأن رفع الملفات كيمر بـ base64
const smallJson = express.json({ limit: '16kb' });
const bigJson = express.json({ limit: '5mb' });

// ---------- واجهات API ----------
app.all('/api/chat', smallJson, chatHandler);
app.all('/api/publish', bigJson, publishHandler);
app.all('/api/push', smallJson, pushHandler);

// أي مسار آخر تحت /api غير موجود
app.use('/api', (req, res) => {
  res.status(404).json({ error: 'Not found' });
});

// ---------- أيقونة الموقع (favicon) ----------
// مسارات حرفية باش Vercel يضم الملفات للـ function
const ICON_FILES = {
  // بعض المتصفحات كتطلب /favicon.ico دائما: كنعطيوها نفس صورة PNG
  '/favicon.ico': [path.join(__dirname, 'public', 'favicon-48.png'), 'image/png'],
  '/favicon-48.png': [path.join(__dirname, 'public', 'favicon-48.png'), 'image/png'],
  '/favicon-96.png': [path.join(__dirname, 'public', 'favicon-96.png'), 'image/png'],
  '/favicon-192.png': [path.join(__dirname, 'public', 'favicon-192.png'), 'image/png'],
  '/apple-touch-icon.png': [path.join(__dirname, 'public', 'apple-touch-icon.png'), 'image/png'],
  '/icon-512.png': [path.join(__dirname, 'public', 'icon-512.png'), 'image/png'],
  '/icon-maskable-192.png': [path.join(__dirname, 'public', 'icon-maskable-192.png'), 'image/png'],
  '/icon-maskable-512.png': [path.join(__dirname, 'public', 'icon-maskable-512.png'), 'image/png'],
  '/screenshots/home.jpg': [path.join(__dirname, 'public', 'screenshots', 'home.jpg'), 'image/jpeg'],
  '/screenshots/job.jpg': [path.join(__dirname, 'public', 'screenshots', 'job.jpg'), 'image/jpeg']
};
Object.keys(ICON_FILES).forEach((route) => {
  app.get(route, (req, res) => {
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.type(ICON_FILES[route][1]);
    res.sendFile(ICON_FILES[route][0], (err) => {
      if (err && !res.headersSent) res.status(404).end();
    });
  });
});

// ملفات الشكل والسكريبت: كتتخزن فالـ CDN قراب من الزوار (كل deploy كيمسح الكاش ديالو)،
// والمتصفح كيسول ديما واش تبدلات، باش أي تصحيح يوصل دغيا
function assetCache(res) {
  res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
  res.setHeader('Vercel-CDN-Cache-Control', 'max-age=86400');
}

// ---------- التطبيق (PWA) ----------
// manifest: كيخلي الزائر يزيد أيقونة الموقع فالشاشة ديال التليفون
const MANIFESTS = {
  '/manifest.webmanifest': path.join(__dirname, 'public', 'manifest.webmanifest'),
  '/manifest-fr.webmanifest': path.join(__dirname, 'public', 'manifest-fr.webmanifest')
};
app.get(Object.keys(MANIFESTS), (req, res) => {
  res.setHeader('Cache-Control', 'public, max-age=3600');
  res.type('application/manifest+json');
  sendFileOr404(res, MANIFESTS[req.path]);
});
// service worker: ديما من السيرفر (no-cache) باش أي تصحيح يوصل دغيا
app.get('/sw.js', (req, res) => {
  res.setHeader('Cache-Control', 'no-cache, max-age=0');
  res.type('application/javascript; charset=utf-8');
  sendFileOr404(res, path.join(__dirname, 'public', 'sw.js'));
});
app.get('/app.js', (req, res) => {
  assetCache(res);
  res.type('application/javascript; charset=utf-8');
  sendFileOr404(res, path.join(__dirname, 'public', 'app.js'));
});

// ---------- الملفات الثابتة ----------
// ملاحظة: على Vercel يتم تجاهل express.static، والملفات الإضافية
// (robots.txt و ads.txt و sitemap.xml والصور...) يجب وضعها في مجلد public/
// وهي تُخدم تلقائيا من الجذر. هذا السطر مخصص للتشغيل المحلي فقط.
app.use(express.static(path.join(__dirname, 'public'), {
  dotfiles: 'ignore',
  index: false,
  setHeaders: (res, filePath) => {
    // الملفات المرفوعة من لوحة الإدارة أسماؤها فريدة، يمكن تخزينها طويلا
    const parts = filePath.split(path.sep);
    if (parts.includes('uploads') || parts.includes('fonts')) {
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    } else {
      assetCache(res);
    }
  }
}));

function sendFileOr404(res, filePath) {
  res.sendFile(filePath, (err) => {
    if (err && !res.headersSent) {
      res.status(err.statusCode === 404 || err.code === 'ENOENT' ? 404 : 500)
        .type('text/plain; charset=utf-8')
        .send('الصفحة غير موجودة / Page introuvable');
    }
  });
}

// منع أرشفة صفحة الإدارة وعدم تخزينها في الكاش
app.use(['/admin.html', '/admin-articles.html'], (req, res, next) => {
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  res.setHeader('Cache-Control', 'no-store');
  next();
});

// ملف المباريات: يجب أن يتحدث فور النشر
app.use('/jobs.json', (req, res, next) => {
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('X-Robots-Tag', 'noindex');
  next();
});

// حماية من الضغط (طوفان ديال الطلبات): الصفحات العمومية كتتخزن فالـ CDN ديال Vercel
// 5 دقايق. هكا إلا شي حد صيفط آلاف الطلبات، Vercel كيجاوب من الكاش بلا ما يخدم السيرفر.
// ملي كتنشر مباراة جديدة، Vercel كيدير deploy جديد وكيمسح الكاش، يعني المحتوى كيبان دغيا.
// المتصفح ديال الزائر ديما كيسول من جديد (max-age=0).
function cdnCache(res) {
  res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
  res.setHeader('Vercel-CDN-Cache-Control', 'max-age=300, stale-while-revalidate=3600');
}

// عنوان الموقع: SITE_URL (بعد شراء الدومين) وإلا من الطلب
function baseUrl(req) {
  const env = String(process.env.SITE_URL || '').trim().replace(/\/+$/, '');
  if (/^https?:\/\/[^\s]+$/i.test(env)) return env;
  const host = String(req.headers.host || '');
  const proto = String(req.headers['x-forwarded-proto'] || 'https').split(',')[0].trim();
  if (/^[a-z0-9.-]+(:\d+)?$/i.test(host) && /^https?$/.test(proto)) return proto + '://' + host;
  return 'https://localhost';
}

// مسارات مكتوبة صراحة باش Vercel يضمّ هاد الملفات للحزمة تلقائيا
const PAGE_FILES = {
  'index.html': path.join(__dirname, 'index.html'),
  'about.html': path.join(__dirname, 'about.html'),
  'contact.html': path.join(__dirname, 'contact.html'),
  'privacy-policy.html': path.join(__dirname, 'privacy-policy.html'),
  'admin.html': path.join(__dirname, 'admin.html'),
  'admin-articles.html': path.join(__dirname, 'admin-articles.html'),
  'cv.html': path.join(__dirname, 'cv.html'),
  'articles.fr.json': path.join(__dirname, 'articles.fr.json'),
  'articles.json': path.join(__dirname, 'articles.json'),
  'jobs.json': path.join(__dirname, 'jobs.json')
};

function readHtml(name) {
  try {
    return fs.readFileSync(PAGE_FILES[name], 'utf8');
  } catch (e) {
    return null;
  }
}

// كل صفحة عمومية لها نسختان: العربية في رابطها الأصلي، والفرنسية في نفس الرابط تحت /fr.
// render(req, res) كيرجع HTML، ولا null إلا كان جاوب بوحدو (404 أو تحويل)
function page(route, render, headers) {
  const handler = (lang) => (req, res) => {
    const pathname = lang === 'fr' ? (req.path.replace(/^\/fr(?=\/|$)/, '') || '/') : req.path;
    const html = seo.inLang(lang, pathname, () => render(req, res));
    if (html === null) return;
    (headers || cdnCache)(res);
    res.type('html').send(html);
  };
  app.get(route, handler('ar'));
  app.get(route === '/' ? '/fr' : '/fr' + route, handler('fr'));
}

// صفحة ثابتة + canonical و og و hreflang، والرئيسية كتجي فيها المباريات جاهزة (لمحركات البحث)
function staticPage(req, file, pathname, withCards) {
  const source = readHtml(file);
  if (source === null) throw new Error('missing page ' + file);
  // العلامات <!--mm:...--> (الشريط الفوقاني والفوتر) و {{t:عربية||français}}
  let html = seo.applyChrome(source);
  const titleMatch = html.match(/<title>([^<]*)<\/title>/i);
  const descMatch = html.match(/<meta name="description" content="([^"]*)"/i);
  const head = seo.seoHead(baseUrl(req), pathname, {
    title: titleMatch ? titleMatch[1] : '',
    description: descMatch ? descMatch[1] : ''
  });
  html = html.replace('</head>', () => '  ' + head + '\n</head>');
  if (withCards) {
    html = seo.fillHome(html, seo.loadJobs());
    html = html.replace('<div id="jobsList"></div>',
      () => '<div id="jobsList">' + seo.renderIndexCards(seo.loadJobs()) + '</div>');
  }
  return html;
}

// الصفحة الرئيسية
page('/', (req) => staticPage(req, 'index.html', '/', true));
app.get('/index.html', (req, res) => res.redirect(301, '/'));

// صفحة 404 بلغة الرابط
function notFound(req, res, isJob) {
  const lang = /^\/fr(\/|$)/.test(req.path) ? 'fr' : 'ar';
  const html = seo.inLang(lang, '/', () => seo.renderNotFound(baseUrl(req), isJob));
  res.status(404).type('html').send(html);
  return null;
}

// صفحة المباراة (مولّدة من السيرفر باش كل مباراة يكون عندها رابط وعنوان ووصف ديالها)
page('/job/:id', (req, res) => {
  const job = seo.findJob(req.params.id);
  return job ? seo.renderJobPage(job, { base: baseUrl(req), nowTs: Date.now() }) : notFound(req, res, true);
});

// تذكير بآخر أجل فالأجندة ديال التليفون (ملف .ics)
app.get(['/job/:id/tadkir.ics', '/fr/job/:id/tadkir.ics'], (req, res) => {
  const lang = req.path.startsWith('/fr/') ? 'fr' : 'ar';
  const job = seo.findJob(req.params.id);
  const ics = job ? seo.inLang(lang, req.path, () => seo.renderJobIcs(job, baseUrl(req))) : null;
  if (!ics) {
    return res.status(404).type('text/plain; charset=utf-8')
      .send(lang === 'fr' ? 'Pas de date limite pour ce concours' : 'لا يوجد آخر أجل لهذه المباراة');
  }
  cdnCache(res);
  res.setHeader('X-Robots-Tag', 'noindex');
  res.setHeader('Content-Disposition', 'inline; filename="mobara-tadkir.ics"');
  res.type('text/calendar; charset=utf-8').send(ics);
});

// الروابط القديمة job-details.html?id=... كتمشي للرابط الجديد
app.get('/job-details.html', (req, res) => {
  const id = typeof req.query.id === 'string' ? req.query.id : '';
  if (id && seo.findJob(id)) return res.redirect(301, '/job/' + encodeURIComponent(id));
  // بلا id هادي صفحة خاوية: كتمشي للرئيسية. id ما كاينش: 404
  return id ? notFound(req, res, true) : res.redirect(301, '/');
});

// أداة إنشاء السيرة الذاتية
page('/cv', (req) => staticPage(req, 'cv.html', '/cv', false));
app.get('/cv.html', (req, res) => res.redirect(301, '/cv'));

// الوثائق الجاهزة (طلبات، شكايات، محاضر...): PDF و Word كيتصاوبو فالمتصفح
page('/documents', (req) => documents.renderHub(baseUrl(req)));
page('/documents/:id', (req, res) => {
  const doc = documents.find(req.params.id);
  return doc ? documents.renderDocument(doc, baseUrl(req)) : notFound(req, res);
});

// صانع الجداول والمبيانات: PDF و Word و Excel كيتصاوبو فالمتصفح
page('/tableaux', (req) => tables.renderHub(baseUrl(req)));
page('/tableaux/:id', (req, res) => {
  const table = tables.find(req.params.id);
  return table ? tables.renderTable(table, baseUrl(req)) : notFound(req, res);
});

// العروض الجاهزة: PowerPoint و PDF كيتصاوبو فالمتصفح
page('/presentations', (req) => presentations.renderHub(baseUrl(req)));
page('/presentations/:id', (req, res) => {
  const deck = presentations.find(req.params.id);
  return deck ? presentations.renderDeck(deck, baseUrl(req)) : notFound(req, res);
});

// التحضير للمناقشة: ملف البحث، المراجع، ولائحة التحقق
page('/soutenance', (req) => soutenance.renderHub(baseUrl(req)));
page('/soutenance/:id', (req, res) => {
  const render = Object.hasOwn(soutenance.PAGES, req.params.id) && soutenance.PAGES[req.params.id];
  return render ? render(baseUrl(req)) : notFound(req, res);
});

// نماذج امتحانات المباريات السابقة
page('/namadij', (req) => namadij.renderHub(baseUrl(req)));
page('/namadij/:id', (req, res) => {
  const paper = namadij.find(req.params.id);
  return paper ? namadij.render(paper, baseUrl(req)) : notFound(req, res);
});

// تمارين الاختبارات السيكوتقنية
page('/tests-psychotechniques', (req) => psychotests.renderHub(baseUrl(req), Date.now()));
page('/tests-psychotechniques/:id', (req, res) => {
  const id = psychotests.find(req.params.id);
  return id ? psychotests.render(id, baseUrl(req)) : notFound(req, res);
});

// الإجازة والماستر والدكتوراه: البحث، صفحة لكل شهادة وصفحة لكل جامعة
page('/formations', (req) => formations.renderHub(baseUrl(req)));
page('/formations/:id', (req, res) => {
  const hit = formations.find(req.params.id);
  return hit ? formations.render(hit, baseUrl(req)) : notFound(req, res);
});

// صفحة "لا يوجد اتصال" (كتتحفظ فالتليفون وكتبان ملي يطيح الانترنت)
page('/offline', (req) => seo.renderOfflinePage(baseUrl(req)), (res) => {
  res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
  res.setHeader('X-Robots-Tag', 'noindex');
});

// المقالات
page('/articles', (req) => seo.renderArticlesIndex(baseUrl(req)));
page('/articles/:slug', (req, res) => {
  const article = seo.findArticle(req.params.slug);
  if (article) return seo.renderArticlePage(article, baseUrl(req));
  // الروابط القديمة العشوائية (article-mx...) كتمشي للرابط الجديد
  const to = seo.articleRedirect(req.params.slug);
  if (to) { res.redirect(301, '/articles/' + encodeURIComponent(to)); return null; }
  // 404 حقيقية (التحويل لصفحة أخرى كيحسبو Google "soft 404")
  return notFound(req, res);
});

// صفحات المدن والقطاعات: /ville/marrakech ، /secteur/sante ، والصفحات الجامعة /villes و /secteurs
page('/villes', (req) => seo.renderLandingHub('city', baseUrl(req), Date.now()));
page('/secteurs', (req) => seo.renderLandingHub('sector', baseUrl(req), Date.now()));
page('/wadaif-omomiya', (req) => seo.renderPublicJobs(baseUrl(req), Date.now()));
page('/ville/:slug', (req, res) => {
  const city = seo.cityBySlug(req.params.slug);
  return city ? seo.renderLandingPage('city', city, baseUrl(req), Date.now()) : notFound(req, res);
});
page('/secteur/:slug', (req, res) => {
  const sector = seo.sectorBySlug(req.params.slug);
  return sector ? seo.renderLandingPage('sector', sector, baseUrl(req), Date.now()) : notFound(req, res);
});

// صفحة لكل مؤسسة: /organisme/ministere-sante ، والصفحة الجامعة /organismes
page('/organismes', (req) => organismes.renderHub(baseUrl(req), Date.now()));
page('/organisme/:slug', (req, res) => {
  const org = organismes.find(req.params.slug);
  return org ? organismes.render(org, baseUrl(req), Date.now()) : notFound(req, res);
});

// sitemap / robots / ads.txt
app.get('/sitemap.xml', (req, res) => {
  cdnCache(res);
  res.type('application/xml; charset=utf-8').send(seo.renderSitemap(baseUrl(req), Date.now()));
});
app.get('/robots.txt', (req, res) => {
  cdnCache(res);
  res.type('text/plain; charset=utf-8').send(seo.renderRobots(baseUrl(req)));
});
app.get('/ads.txt', (req, res) => {
  const body = seo.renderAdsTxt();
  if (!body) return res.status(404).type('text/plain; charset=utf-8').send('Not found');
  res.type('text/plain; charset=utf-8').send(body);
});

// صفحة إدارة المقالات
app.get('/admin-articles.html', (req, res) => sendFileOr404(res, PAGE_FILES['admin-articles.html']));

// صفحة إدارة المباريات
app.get('/admin.html', (req, res) => sendFileOr404(res, path.join(__dirname, 'admin.html')));

// صفحة من نحن
page('/about.html', (req) => staticPage(req, 'about.html', '/about.html', false));

// صفحة اتصل بنا
page('/contact.html', (req) => staticPage(req, 'contact.html', '/contact.html', false));

// صفحة سياسة الخصوصية
page('/privacy-policy.html', (req) => staticPage(req, 'privacy-policy.html', '/privacy-policy.html', false));

// ملف المباريات JSON
app.get('/jobs.json', (req, res) => sendFileOr404(res, path.join(__dirname, 'jobs.json')));

// صفحة 404
app.use((req, res) => notFound(req, res));

// معالجة الأخطاء (JSON غير صالح، أخطاء غير متوقعة...)
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  const isApi = req.path.startsWith('/api/');
  const status = err.status || err.statusCode || 500;
  if (status >= 500) console.error('Server error:', err && err.message);
  if (isApi) {
    return res.status(status).json({
      error: status === 413 ? 'الملف كبير جدا' : (status === 400 ? 'طلب غير صالح' : 'وقع خطأ في السيرفر')
    });
  }
  res.status(status).type('text/plain; charset=utf-8').send('وقع خطأ في السيرفر');
});

// تشغيل محلي: node server.js  (على Vercel يتم تصدير app فقط)
if (require.main === module) {
  const PORT = process.env.PORT || 3000;
  app.listen(PORT, () => console.log('Server running on http://localhost:' + PORT));
}

module.exports = app;
