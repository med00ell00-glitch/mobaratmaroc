'use strict';

// تجربة سريعة للصفحات الأساسية: كنشغلو السيرفر على بورت عشوائي ونطلبو الصفحات
const test = require('node:test');
const assert = require('node:assert/strict');
const app = require('../server');
const seo = require('../seo');

let server;
let base;
// عنوان ثابت للموقع باش الروابط فـ sitemap و robots تكون معروفة
const SITE = 'https://example.test';

test.before(async () => {
  process.env.SITE_URL = SITE;
  server = app.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  base = 'http://127.0.0.1:' + server.address().port;
});

test.after(() => new Promise((resolve) => server.close(resolve)));

async function get(pathname) {
  const res = await fetch(base + pathname, { redirect: 'manual' });
  return { res, body: await res.text() };
}

function assertHtmlPage(res, body) {
  assert.equal(res.status, 200);
  assert.match(res.headers.get('content-type'), /text\/html/);
  assert.match(body, /<title>[^<]+<\/title>/);
  assert.match(body, /rel="canonical"/);
}

test('home page renders job cards server-side', async () => {
  const { res, body } = await get('/');
  assertHtmlPage(res, body);
  assert.doesNotMatch(body, /<div id="jobsList"><\/div>/, 'jobs were not injected');
  const first = seo.listedJobs(seo.loadJobs(), Date.now())[0];
  if (first) assert.ok(body.includes('/job/' + encodeURIComponent(first.job.id)), 'first listed job missing from home');
});

test('job page renders for every job in jobs.json', async () => {
  for (const job of seo.loadJobs()) {
    const { res, body } = await get('/job/' + encodeURIComponent(job.id));
    assert.equal(res.status, 200, 'job ' + job.id);
    assert.ok(body.includes(seo.esc(job.title)), 'title missing on job ' + job.id);
  }
});

test('unknown job returns 404', async () => {
  const { res } = await get('/job/does-not-exist-xyz');
  assert.equal(res.status, 404);
});

test('old job-details links redirect to /job/:id', async () => {
  const job = seo.loadJobs()[0];
  const { res } = await get('/job-details.html?id=' + encodeURIComponent(job.id));
  assert.equal(res.status, 301);
  assert.equal(res.headers.get('location'), '/job/' + encodeURIComponent(job.id));
});

test('articles index lists every article', async () => {
  const { res, body } = await get('/articles');
  assertHtmlPage(res, body);
  for (const a of seo.loadArticles()) {
    assert.ok(body.includes('/articles/' + encodeURIComponent(a.slug)), 'missing article ' + a.slug);
  }
});

test('every article page renders', async () => {
  for (const a of seo.loadArticles()) {
    const { res, body } = await get('/articles/' + encodeURIComponent(a.slug));
    assertHtmlPage(res, body);
    assert.ok(body.includes(seo.esc(a.title)), 'title missing on article ' + a.slug);
  }
});

test('unknown article redirects to /articles', async () => {
  const { res } = await get('/articles/does-not-exist-xyz');
  assert.equal(res.status, 302);
  assert.equal(res.headers.get('location'), '/articles');
});

test('sitemap.xml lists main pages, articles and open jobs', async () => {
  const { res, body } = await get('/sitemap.xml');
  assert.equal(res.status, 200);
  assert.match(res.headers.get('content-type'), /xml/);
  assert.match(body, /^<\?xml/);
  for (const p of ['/', '/cv', '/articles']) assert.ok(body.includes('<loc>' + SITE + p + '</loc>'), 'missing ' + p);
  for (const a of seo.loadArticles()) assert.ok(body.includes('/articles/' + encodeURIComponent(a.slug)), 'missing article ' + a.slug);
  for (const r of seo.listedJobs(seo.loadJobs(), Date.now())) {
    assert.ok(body.includes('/job/' + encodeURIComponent(r.job.id)), 'missing job ' + r.job.id);
  }
});

test('robots.txt points to the sitemap', async () => {
  const { res, body } = await get('/robots.txt');
  assert.equal(res.status, 200);
  assert.ok(body.includes('Sitemap: ' + SITE + '/sitemap.xml'));
});

test('CV builder page renders', async () => {
  const { res, body } = await get('/cv');
  assertHtmlPage(res, body);
  const old = await get('/cv.html');
  assert.equal(old.res.status, 301);
  assert.equal(old.res.headers.get('location'), '/cv');
});

test('static pages render', async () => {
  for (const p of ['/about.html', '/contact.html', '/privacy-policy.html']) {
    const { res, body } = await get(p);
    assertHtmlPage(res, body);
  }
});

test('jobs.json is served as valid JSON', async () => {
  const { res, body } = await get('/jobs.json');
  assert.equal(res.status, 200);
  assert.ok(Array.isArray(JSON.parse(body)));
});

test('unknown page returns 404', async () => {
  const { res } = await get('/no-such-page');
  assert.equal(res.status, 404);
});
