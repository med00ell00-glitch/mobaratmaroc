'use strict';

// العربية فالروابط العادية، والفرنسية تحت /fr. المباريات كتبقى بالعربية فالجوج
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const app = require('../server');
const seo = require('../seo');

const ROOT = path.join(__dirname, '..');
const SITE = 'https://example.test';
let server;
let base;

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
const PAIRS = ['/', '/cv', '/namadij', '/namadij/finances-techniciens-3e-grade-sujet-general-2014', '/tests-psychotechniques', '/tests-psychotechniques/quotidien', '/tests-psychotechniques/matrices', '/formations', '/formations/master', '/formations/cadi-ayyad', '/formations/uic-casablanca', '/documents', '/documents/talab-khatti', '/tableaux', '/tableaux/mizaniyat-osra', '/presentations', '/presentations/monaqachat-master', '/soutenance', '/soutenance/modakkira', '/soutenance/maraji3', '/soutenance/lista', '/articles', '/about.html', '/contact.html', '/privacy-policy.html'];

test('main pages exist in both languages, point to each other and have a switch', async () => {
  for (const p of PAIRS) {
    const frPath = p === '/' ? '/fr' : '/fr' + p;
    for (const [url, lang, dir, other] of [[p, 'ar', 'rtl', frPath], [frPath, 'fr', 'ltr', p]]) {
      const { res, body } = await get(url);
      assert.equal(res.status, 200, url);
      assert.match(body, new RegExp('<html[^>]*lang="' + lang + '"[^>]*dir="' + dir + '"'), url);
      assert.ok(body.includes('rel="canonical" href="' + SITE + url + '"'), 'canonical ' + url);
      assert.ok(body.includes('hreflang="ar" href="' + SITE + p + '"'), 'hreflang ar ' + url);
      assert.ok(body.includes('hreflang="fr" href="' + SITE + frPath + '"'), 'hreflang fr ' + url);
      assert.ok(body.includes('href="' + other + '"'), 'language switch on ' + url);
      assert.ok(!body.includes('{{t:') && !body.includes('~ar~'), 'raw marker left on ' + url);
    }
  }
});

test('French job pages keep the job in its own language and point Google to the Arabic page', async () => {
  const { job } = seo.listedJobs(seo.loadJobs(), Date.now())[0];
  const url = '/job/' + encodeURIComponent(job.id);
  const { res, body } = await get('/fr' + url);
  assert.equal(res.status, 200);
  assert.match(body, /<html[^>]*lang="fr"/);
  assert.ok(body.includes(seo.esc(job.title)), 'title is not translated');
  assert.ok(body.includes('rel="canonical" href="' + SITE + url + '"'));
});

test('every article has an up to date French version', async () => {
  const fr = JSON.parse(fs.readFileSync(path.join(ROOT, 'articles.fr.json'), 'utf8'));
  for (const f of fr) {
    const a = seo.findArticle(f.slug);
    assert.ok(a, 'French version of an unknown article: ' + f.slug);
    if (!seo.hasFrench(a)) continue; // النسخة العربية تبدلات: كتبان العربية حتى تتعاود الترجمة
    const { res, body } = await get('/fr/articles/' + encodeURIComponent(f.slug));
    assert.equal(res.status, 200, f.slug);
    assert.ok(body.includes(seo.esc(f.title)), f.slug);
  }
});

test('an article changed after its translation falls back to Arabic', () => {
  const a = seo.loadArticles().find((x) => seo.hasFrench(x));
  if (!a) return;
  assert.equal(seo.hasFrench({ ...a, body: a.body + '\nجديد' }), false);
});

test('images and internal links in the pages exist', async () => {
  const seen = new Set();
  const queue = ['/', '/fr'];
  while (queue.length) {
    const url = queue.shift();
    if (seen.has(url)) continue;
    seen.add(url);
    const { res, body } = await get(url);
    assert.ok(res.status < 400, res.status + ' on ' + url);
    if (!/html/.test(res.headers.get('content-type') || '')) continue;
    for (const m of body.matchAll(/(?:href|src)="(\/(?!\/)[^"#?]*)/g)) if (!m[1].includes("'") && !seen.has(m[1])) queue.push(m[1].replace(/&amp;/g, '&'));
  }
  assert.ok(seen.size > 100, 'crawl found only ' + seen.size + ' links');
});

test('site texts have no Darija', () => {
  const files = ['index.html', 'cv.html', 'about.html', 'contact.html', 'privacy-policy.html', 'articles.json'];
  const re = /(^|[^\u0621-\u064A])(ديال[\u0621-\u064A]*|باش|اللي|بزاف|دابا|هاد|غادي|كلشي|واش|علاش|كيفاش|شحال|فين|ماشي|بغيتي|خاصك|كاين[\u0621-\u064A]*|وحدة|عندنا فالموقع)(?![\u0621-\u064A])/;
  for (const f of files) {
    const m = re.exec(fs.readFileSync(path.join(ROOT, f), 'utf8'));
    assert.equal(m && m[2], null, f);
  }
});
