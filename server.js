'use strict';

const express = require('express');
const path = require('path');

const chatHandler = require('./api/chat');
const publishHandler = require('./api/publish');

const app = express();

// إخفاء هوية Express لتقليل كشف معلومات السيرفر
app.disable('x-powered-by');

// رؤوس أمان أساسية لحماية الموقع والزوار
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  next();
});

// قراءة JSON (5MB لأن رفع الملفات كيمر بـ base64)
app.use(express.json({ limit: '5mb' }));

// ---------- واجهات API ----------
app.all('/api/chat', chatHandler);
app.all('/api/publish', publishHandler);

// أي مسار آخر تحت /api غير موجود
app.use('/api', (req, res) => {
  res.status(404).json({ error: 'Not found' });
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
    if (filePath.split(path.sep).includes('uploads')) {
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    }
  }
}));

function sendFileOr404(res, filePath) {
  res.sendFile(filePath, (err) => {
    if (err && !res.headersSent) {
      res.status(err.statusCode === 404 || err.code === 'ENOENT' ? 404 : 500)
        .type('text/plain; charset=utf-8')
        .send('الصفحة غير موجودة');
    }
  });
}

// منع أرشفة صفحة الإدارة وعدم تخزينها في الكاش
app.use('/admin.html', (req, res, next) => {
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  res.setHeader('Cache-Control', 'no-store');
  next();
});

// ملف المباريات: يجب أن يتحدث فور النشر
app.use('/jobs.json', (req, res, next) => {
  res.setHeader('Cache-Control', 'no-cache');
  next();
});

// الصفحة الرئيسية
app.get('/', (req, res) => sendFileOr404(res, path.join(__dirname, 'index.html')));
app.get('/index.html', (req, res) => sendFileOr404(res, path.join(__dirname, 'index.html')));

// صفحة إدارة المباريات
app.get('/admin.html', (req, res) => sendFileOr404(res, path.join(__dirname, 'admin.html')));

// صفحة تفاصيل المباراة
app.get('/job-details.html', (req, res) => sendFileOr404(res, path.join(__dirname, 'job-details.html')));

// صفحة من نحن
app.get('/about.html', (req, res) => sendFileOr404(res, path.join(__dirname, 'about.html')));

// صفحة اتصل بنا
app.get('/contact.html', (req, res) => sendFileOr404(res, path.join(__dirname, 'contact.html')));

// صفحة سياسة الخصوصية
app.get('/privacy-policy.html', (req, res) => sendFileOr404(res, path.join(__dirname, 'privacy-policy.html')));

// ملف المباريات JSON
app.get('/jobs.json', (req, res) => sendFileOr404(res, path.join(__dirname, 'jobs.json')));

// صفحة 404
app.use((req, res) => {
  res.status(404).type('html').send(
    '<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="UTF-8">' +
    '<meta name="viewport" content="width=device-width, initial-scale=1.0">' +
    '<meta name="robots" content="noindex"><title>الصفحة غير موجودة</title></head>' +
    '<body style="font-family:Tahoma,sans-serif;text-align:center;padding:60px 20px;color:#1e3d59">' +
    '<h1>404</h1><p>الصفحة اللي كتقلب عليها ما كايناش.</p>' +
    '<p><a href="/" style="color:#1565c0">الرجوع إلى الصفحة الرئيسية</a></p></body></html>'
  );
});

// معالجة الأخطاء (JSON غير صالح، أخطاء غير متوقعة...)
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  const isApi = req.path.startsWith('/api/');
  const status = err.status || err.statusCode || 500;
  if (status >= 500) console.error('Server error:', err && err.message);
  if (isApi) {
    return res.status(status).json({
      error: status === 413 ? 'الملف كبير بزاف' : (status === 400 ? 'طلب غير صالح' : 'وقع خطأ في السيرفر')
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
