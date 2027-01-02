'use strict';

// تجربة سريعة للصفحات الأساسية: كنشغلو السيرفر على بورت عشوائي ونطلبو الصفحات
const test = require('node:test');
const assert = require('node:assert/strict');
const app = require('../server');
const seo = require('../seo');
const JobFormat = require('../public/job-format');
const JobFacets = require('../public/job-facets');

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

test('home numbers count only announcements still open to applications, and arrive in the HTML', async () => {
  const now = Date.now();
  const open = seo.listedJobs(seo.loadJobs(), now).filter((r) => !r.expired && JobFacets.kindOf(r.job) === 'recruit');
  for (const p of ['/', '/fr']) {
    const { body } = await get(p);
    const nums = [...body.matchAll(/<div class="stat[^"]*">.*?<b>(\d+)<\/b>/g)].map((m) => Number(m[1]));
    assert.equal(nums.length, 2, p); // لا مجموع للمناصب: طلب صاحب الموقع حذفه
    assert.equal(nums[0], open.length, p);
    assert.match(body, /class="sector s-/, 'sector tiles missing on ' + p);
    assert.doesNotMatch(body, /<!--mm:/, 'unfilled marker on ' + p);
  }
  const list = [{ expired: false, days: null, kind: 'results', pos: 49654 }, { expired: false, days: 3, kind: 'recruit', pos: 4 }, { expired: true, days: -1, kind: 'recruit', pos: 9 }];
  assert.deepEqual(JobFacets.homeStats(list), { open: 1, soon: 1 });
});

test('every page shares with an image, and local images reserve their space', async () => {
  for (const p of ['/', '/fr', '/cv', '/namadij', '/fr/documents', '/tableaux', '/presentations', '/soutenance', '/formations', '/tests-psychotechniques', '/articles', '/villes', '/about.html']) {
    const { body } = await get(p);
    const m = /property="og:image" content="https?:\/\/[^/"]+([^"]+)"/.exec(body);
    assert.ok(m, 'no og:image on ' + p);
    assert.match(body, /og:image:width" content="1200"/, p);
    assert.equal((await get(m[1])).res.status, 200, m[1]);
  }
  for (const job of seo.loadJobs()) assert.match(seo.renderJobPage(job, { base: SITE, nowTs: Date.now() }), /property="og:image"/, job.id);
  const { body } = await get('/articles');
  for (const img of body.match(/<img class="article-cover"[^>]*>/g)) assert.match(img, / width="\d+" height="\d+"/);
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

test('unknown article returns 404', async () => {
  const { res } = await get('/articles/does-not-exist-xyz');
  assert.equal(res.status, 404);
});

test('job-details without a known id is not a blank 200 page', async () => {
  const empty = await get('/job-details.html');
  assert.equal(empty.res.status, 301);
  assert.equal(empty.res.headers.get('location'), '/');
  assert.equal((await get('/job-details.html?id=nope-xyz')).res.status, 404);
});

// بيانات عروض الشغل اللي كيقرا Google
function jobPosting(job, nowTs) {
  const html = seo.renderJobPage(job, { base: SITE, nowTs });
  for (const m of html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)) {
    const d = JSON.parse(m[1]);
    if (d['@type'] === 'JobPosting') return d;
  }
  return null;
}

test('JobPosting data has the fields Google needs', () => {
  const now = Date.parse('2026-12-21T12:00:00Z');
  const base = { id: 'job-20261220-x', title: 'بنك المغرب: توظيف 06 مكلفين في عدة تخصصات. آخر أجل للترشيح هو 29 دجنبر 2026', org: 'بنك المغرب',
    city: 'الرباط، طنجة', tables: [{ rows: [['مكلف بالدراسات', '2', 'https://x.test/a']] }] };
  const ld = jobPosting(JobFormat.normalizeJob(base), now);
  assert.equal(ld.title, 'توظيف 06 مكلفين في عدة تخصصات');
  assert.equal(ld.validThrough, '2026-12-29T23:59:00+00:00');
  assert.equal(ld.datePosted, '2026-12-20');
  assert.equal(ld.hiringOrganization.name, 'بنك المغرب');
  assert.deepEqual(ld.jobLocation.map((p) => p.address.addressLocality), ['الرباط', 'طنجة']);
  assert.ok(ld.jobLocation.every((p) => p.address.addressRegion && p.address.addressCountry === 'MA'));
  assert.match(ld.description, /<li>مكلف بالدراسات - 2<\/li>/);
  // سالات، ولا إعلان جامع، ولا قديمة بلا أجل: بلا بيانات
  assert.equal(jobPosting(JobFormat.normalizeJob(base), now + 20 * 86400000), null);
  assert.equal(jobPosting({ ...base, org: 'جماعات ترابية' }, now), null);
  const undated = { ...base, title: 'توظيف مكلفين' };
  assert.ok(jobPosting(undated, now));
  assert.equal(jobPosting(undated, now + 60 * 86400000), null);
});

test('every city has a region for Google', () => {
  for (const c of JobFacets.CITIES) assert.ok(seo.REGION_OF[c.key], c.key);
});

test('sitemap.xml lists main pages, articles and open jobs', async () => {
  const { res, body } = await get('/sitemap.xml');
  assert.equal(res.status, 200);
  assert.match(res.headers.get('content-type'), /xml/);
  assert.match(body, /^<\?xml/);
  for (const p of ['/', '/cv', '/articles']) assert.ok(body.includes('<loc>' + SITE + p + '</loc>'), 'missing ' + p);
  for (const a of seo.loadArticles()) assert.ok(body.includes('/articles/' + encodeURIComponent(a.slug)), 'missing article ' + a.slug);
  for (const r of seo.listedJobs(seo.loadJobs(), Date.now())) {
    assert.equal(body.includes('/job/' + encodeURIComponent(r.job.id)), !seo.isThin(r.job), 'job ' + r.job.id);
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
  assert.ok(body.includes('/cv-builder.js'), 'CV builder script missing');
  assert.ok(body.includes('/cv-builder.css'), 'CV builder styles missing');
  for (const asset of ['/cv-builder.js', '/cv-builder.css', '/fonts/amiri-arabic-400-normal.woff2', '/fonts/cairo-latin-700-normal.woff2', '/cv-phrases.js', '/cv-pdf/cv-pdf.mjs', '/cv-pdf/harfbuzz.mjs', '/cv-pdf/harfbuzz-core.mjs', '/cv-pdf/harfbuzz.wasm', '/cv-pdf/fonts/ibm-plex-sans-arabic-arabic-400-normal.ttf']) {
    const a = await get(asset);
    assert.equal(a.res.status, 200, asset);
  }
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

test('city and sector landing pages render and are in the sitemap', async () => {
  for (const p of ['/villes', '/secteurs', '/ville/marrakech', '/ville/casablanca', '/secteur/sante', '/secteur/enseignement']) {
    const { res, body } = await get(p);
    assertHtmlPage(res, body);
    assert.ok(body.includes('rel="canonical" href="' + SITE + p + '"'), 'canonical on ' + p);
  }
  const { body: m } = await get('/ville/marrakech');
  assert.match(m, /<title>مباريات مراكش \d{4}/);
  const { res } = await get('/ville/does-not-exist');
  assert.equal(res.status, 404);
  const { body: sm } = await get('/sitemap.xml');
  assert.ok(sm.includes(SITE + '/villes'));
  assert.ok(sm.includes(SITE + '/secteurs'));
  assert.match(sm, /\/(ville|secteur)\/[a-z-]+</);
});

test('cities with a single job stay open to visitors but out of Google and the sitemap', async () => {
  const counts = seo.landingCounts('city', Date.now());
  const { body: sm } = await get('/sitemap.xml');
  for (const c of seo.LANDING_CITIES) {
    const n = counts[c.key] ? counts[c.key].all : 0;
    const { res, body } = await get('/ville/' + c.slug);
    assert.equal(res.status, 200, c.slug);
    assert.equal(/name="robots" content="noindex/.test(body), n < 2, 'noindex on ' + c.slug);
    assert.equal(sm.includes('/ville/' + c.slug + '<'), n >= 2, 'sitemap for ' + c.slug);
  }
});

test('old random article links redirect 301 to the new ones', async () => {
  for (const [from, to] of Object.entries(seo.ARTICLE_REDIRECTS)) {
    assert.ok(seo.findArticle(to), 'article ' + to + ' exists');
    const { res } = await get('/articles/' + from);
    assert.equal(res.status, 301, from);
    assert.equal(res.headers.get('location'), '/articles/' + to);
  }
});

test('home has one brand name in WebSite + Organization JSON-LD with social links', async () => {
  const { body } = await get('/');
  const m = /<script type="application\/ld\+json">(.*?)<\/script>/.exec(body);
  assert.ok(m, 'JSON-LD missing');
  const graph = JSON.parse(m[1])['@graph'];
  const site = graph.find((x) => x['@type'] === 'WebSite');
  const org = graph.find((x) => x['@type'] === 'Organization');
  assert.equal(site.name, 'Mobaratmaroc');
  assert.ok(site.alternateName.includes('مباريات المغرب'));
  assert.deepEqual(org.sameAs, [seo.SOCIAL.facebook, seo.SOCIAL.whatsapp].filter(Boolean));
  assert.match(body, /og:site_name" content="Mobaratmaroc"/);
  if (seo.SOCIAL.whatsapp) assert.ok(body.includes(seo.SOCIAL.whatsapp), 'footer whatsapp link');
});

test('tables in articles render as HTML tables and escape their content', () => {
  const html = seo.renderArticleBody('| أ | ب |\n| --- | --- |\n| **1** | <script> |');
  assert.match(html, /<table class="job-table"><thead><tr><th>أ<\/th><th>ب<\/th><\/tr><\/thead>/);
  assert.ok(html.includes('<td><strong>1</strong></td><td>&lt;script&gt;</td>'));
  assert.ok(!seo.renderArticleBody('| سطر عادي |').includes('<table'));
});

test('the cover comes first in the article and in the articles list', async () => {
  const a = seo.loadArticles().find((x) => x.image);
  const { body } = await get('/articles/' + a.slug);
  assert.ok(body.indexOf('class="article-cover"') > 0 && body.indexOf('class="article-cover"') < body.indexOf('<h1'));
  assert.equal(body.split('src="' + a.image + '"').length, 2, 'cover shown once');
  const { body: list } = await get('/articles');
  assert.ok(list.includes('src="' + a.image + '"'));
});

test('جدول عربي فيه روابط طويلة كيبقى من اليمين لليسار', async () => {
  const { body } = await get('/job/job-20261224-v360');
  assert.ok(body.includes('class="table-wrap"'));
  assert.ok(!/class="table-wrap"[^>]*dir="ltr"/.test(body));
});

test('site is light by default: dark mode only when the visitor chose it', async () => {
  const boot = (store) => {
    const attrs = {};
    const code = /<script>(try\{var t=.*?)<\/script>/.exec(seo.applyChrome('<!--mm:head-->'))[1];
    // matchMedia تجيب دائما "داكن": جهاز في الوضع الليلي
    new Function('localStorage', 'document', 'window', 'matchMedia', code)(
      { getItem: (k) => store[k] || null },
      { documentElement: { setAttribute: (k, v) => { attrs[k] = v; } } },
      { matchMedia: true }, () => ({ matches: true }));
    return attrs['data-theme'];
  };
  assert.equal(boot({}), 'light');
  assert.equal(boot({ mm_theme: 'light' }), 'light');
  assert.equal(boot({ mm_theme: 'dark' }), 'dark');
});

test('CV phrases exist in Arabic, French and English for every field', () => {
  const box = { window: {} };
  const file = require('node:path').join(__dirname, '..', 'public', 'cv-phrases.js');
  require('node:vm').runInNewContext(require('node:fs').readFileSync(file, 'utf8'), box);
  const { LIB, LETTERS } = box.window.MM_CV;
  for (const [id, f] of Object.entries(LIB)) {
    for (const kind of ['sum', 'task', 'sk']) {
      assert.ok(f[kind].ar.length >= 3, id + ' ' + kind);
      for (const l of ['fr', 'en']) assert.equal(f[kind][l].length, f[kind].ar.length, `${id} ${kind} ${l}`);
    }
  }
  for (const [id, t] of Object.entries(LETTERS)) {
    for (const l of ['ar', 'fr', 'en']) for (const v of ['{poste}', '{org}', '{diplome}', '{domaine}']) assert.ok(t[l].includes(v), `${id} ${l} ${v}`);
  }
});

test('phone chrome: every page has the tab bar, a back button and the full menu', async () => {
  for (const [pathname, tab] of [['/', 'jobs'], ['/articles', 'articles'], ['/cv', 'menu'], ['/documents', 'menu'], ['/villes', 'jobs']]) {
    const { body } = await get(pathname);
    const nav = body.match(/<nav class="bottom-nav"[\s\S]*?<\/nav>/)[0];
    assert.equal((nav.match(/data-nav="/g) || []).length, 5, pathname);
    if (tab !== 'jobs' || pathname === '/') assert.match(nav, new RegExp('aria-current="(page|true)" data-nav="' + tab + '"'), pathname);
    assert.equal((nav.match(/aria-current=/g) || []).length, 1, pathname);
    assert.match(body, /class="tb-back" href="\/" data-back/, pathname);
    const menu = body.match(/<dialog class="mm-menu"[\s\S]*?<\/dialog>/)[0];
    for (const href of ['/cv', '/documents', '/tableaux', '/presentations', '/soutenance', '/articles', '/villes', '/secteurs', '/privacy-policy.html']) {
      assert.ok(menu.includes('href="' + href + '"'), 'menu link ' + href);
    }
    assert.ok(body.includes('id="site-links"'), 'menu works without JavaScript');
    assert.ok(body.includes('viewport-fit=cover'), pathname);
  }
});

test('a closed competition stays on Google until its exam has passed', () => {
  const day = (iso) => Date.parse(iso + 'T12:00:00Z');
  const job = { id: 'x', title: 'x', deadline: '2026-12-02', examDate: 'الأحد 31 يناير 2027' };
  assert.equal(seo.isListed(job, day('2027-01-30')), true);
  assert.equal(seo.isListed(job, day('2027-02-10')), true);
  assert.equal(seo.isListed(job, day('2027-02-20')), false);
  assert.equal(seo.isListed({ ...job, examDate: '' }, day('2027-01-30')), false);
});

test('job titles reach Google whole, and the same employer\'s pages are linked', async () => {
  const id = 'justice-greffier-2eme-2026';
  const job = seo.loadJobs().find((j) => j.id === id);
  if (!job) return; // خرجت من jobs.json
  const { body } = await get('/job/' + id);
  assert.ok(body.includes('<title>' + job.title + '</title>'));
  if (!seo.isListed(job, Date.now())) return;
  assert.doesNotMatch(body, /noindex/);
  assert.match(body, /href="\/job\/justice-redacteur-4eme-2026"/);
});

test('the home title follows the calendar', async () => {
  assert.equal(seo.yearsLabel(Date.parse('2026-12-27')), '2026 و2027');
  assert.equal(seo.yearsLabel(Date.parse('2027-01-02')), '2027');
  assert.doesNotMatch((await get('/')).body, /\{\{/);
});

test('إعلان بعدة آجال: لا تحسب المناصب التي فات أجلها', () => {
  const JobFacets = require('../public/job-facets');
  const job = { positions: 410, slots: [
    { deadline: '2026-12-31', positions: 100 },
    { deadline: '2027-01-13', positions: 70 },
    { deadline: '2027-02-19', positions: 240 }
  ] };
  const now = Date.parse('2027-01-01T12:00:00Z');
  assert.strictEqual(JobFacets.openPositions(job, now), 310);
  assert.strictEqual(JobFacets.openPositions(job, Date.parse('2027-01-14T12:00:00Z')), 240);
  // في jobs.json: مجموع slots يساوي positions، وآخر أجل فيها هو أجل الإعلان
  require('../seo').loadJobs().filter((j) => j.slots).forEach((j) => {
    assert.strictEqual(j.slots.reduce((n, s) => n + s.positions, 0), j.positions, j.id);
    assert.strictEqual(j.slots.map((s) => s.deadline).sort().pop(), j.deadline, j.id);
  });
});

test('إعلان لم يطابق مع مصدره الرسمي: تنبيه باللغتين، ولا يظهر في غيره', async () => {
  const jobs = seo.loadJobs();
  const open = (j) => !(JobFacets.daysLeft(j.deadline) < 0);
  const flagged = jobs.filter((j) => j.unverified && open(j));
  for (const j of flagged) {
    assert.match((await get('/job/' + encodeURIComponent(j.id))).body, /class="verify-note"[^]*تأكد من الإعلان الرسمي/, j.id);
    assert.match((await get('/fr/job/' + encodeURIComponent(j.id))).body, /class="verify-note"[^]*Vérifiez l’annonce officielle/, j.id);
    if (j.unverified !== true) assert.ok(j.unverified.ar && j.unverified.fr, j.id);
  }
  const other = jobs.find((j) => !j.unverified && open(j));
  assert.doesNotMatch((await get('/job/' + encodeURIComponent(other.id))).body, /class="verify-note"/);
});
