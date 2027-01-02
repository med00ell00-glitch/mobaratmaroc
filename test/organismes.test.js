'use strict';

// صفحات المؤسسات: /organisme/<slug> و /organismes
const test = require('node:test');
const assert = require('node:assert/strict');
const app = require('../server');
const seo = require('../seo');
const Org = require('../organismes');
const JobFacets = require('../public/job-facets');

let server;
let base;
test.before(async () => {
  server = app.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  base = 'http://127.0.0.1:' + server.address().port;
});
test.after(() => new Promise((resolve) => server.close(resolve)));
const page = async (p) => (await fetch(base + p)).text();
const has = (html, job) => html.includes('/job/' + encodeURIComponent(job.id) + '"');

test('every listing has the page of its institution (new institution: add a line to organismes-data.js)', () => {
  const missing = seo.loadJobs().filter((j) => Org.needsPage(j) && !Org.forJob(j).length).map((j) => j.org + ' | ' + j.title);
  assert.deepEqual(missing, [], 'add these to organismes-data.js');
});

test('institutions are unique and well formed', () => {
  assert.equal(new Set(Org.LIST.map((o) => o.slug)).size, Org.LIST.length);
  assert.equal(new Set(Org.LIST.map((o) => o.ar)).size, Org.LIST.length);
  for (const o of Org.LIST) {
    assert.match(o.slug, /^[a-z0-9-]+$/);
    assert.ok(Org.GROUPS.some((g) => g[0] === o.g) && JobFacets.SECTORS.some((s) => s.key === o.s), o.slug);
    assert.ok(o.ar && o.fr && !/[\u0600-\u06ff]/.test(o.fr), o.slug);
  }
});

test('joint listings: the shares of the institutions add up to the listing', () => {
  const shares = {};
  for (const o of Org.LIST) for (const [id, v] of Object.entries(o.joint || {})) (shares[id] = shares[id] || []).push(v);
  for (const [id, list] of Object.entries(shares)) {
    const job = seo.findJob(id);
    if (!job) continue;
    assert.equal(list.reduce((n, v) => n + v[1], 0), JobFacets.positionsOf(job), id);
    const ends = (job.slots || [job]).map((s) => s.deadline).sort();
    assert.deepEqual([...new Set(list.map((v) => v[0]))].sort(), [...new Set(ends)], id);
  }
});

test('each page shows its own listings, in both languages, and only useful ones go to Google', async () => {
  const sitemap = await page('/sitemap.xml');
  const now = Date.now();
  for (const o of Org.LIST) {
    for (const p of ['/organisme/' + o.slug, '/fr/organisme/' + o.slug]) {
      const res = await fetch(base + p), html = await res.text();
      assert.equal(res.status, 200, p);
      assert.doesNotMatch(html, /undefined|NaN|\{\{t:|>null</, p);
      for (const r of Org.collect(o, now).rows) assert.ok(has(html, r.job), p + ' ' + r.job.id);
      const index = Org.indexable(o, now);
      assert.equal(/name="robots" content="noindex/.test(html), !index, p);
      assert.equal(sitemap.includes(p + '</loc>'), index, 'sitemap ' + p);
      for (const m of html.matchAll(/href="#([^"]+)"/g)) assert.ok(html.includes('id="' + m[1] + '"'), p + ' #' + m[1]);
    }
  }
});

test('a page does not claim an open competition after its deadline', () => {
  const at = Date.parse('2027-01-09T12:00:00Z');
  const job = seo.findJob('job-20261218-jama3at-29');
  if (!job) return;
  assert.equal(Org.collect(Org.find('commune-tiznit'), at).open.length, 0);
  assert.equal(Org.collect(Org.find('commune-tarsouat'), at).open.length, 1);
});

test('titles name the institution and do not repeat each other or the sector pages', async () => {
  const seen = new Set();
  for (const p of ['/organisme/ministere-sante', '/secteur/sante', '/organisme/ministere-justice', '/secteur/justice', '/organisme/oncf', '/wadaif-omomiya', '/organismes']) {
    const t = /<title>([^<]+)/.exec(await page(p))[1];
    assert.ok(!seen.has(t), t);
    seen.add(t);
  }
  assert.match(await page('/organisme/ministere-sante'), /<title>مباريات وزارة الصحة 20\d\d/);
  assert.match(await page('/fr/organisme/oncf'), /<title>Concours ONCF 20\d\d/);
  assert.equal((await fetch(base + '/organisme/does-not-exist')).status, 404);
});

test('the pages are reachable from the listings, the papers, the sectors, the menu and the footer', async () => {
  const job = seo.loadJobs().find((j) => j.org === 'وزارة العدل' && seo.isListed(j, Date.now()));
  if (job) assert.match(await page('/job/' + encodeURIComponent(job.id)), /href="\/organisme\/ministere-justice"/);
  assert.match(await page('/namadij/justice-delegues-judiciaires-3e-grade-droit-2019'), /href="\/organisme\/ministere-justice"/);
  assert.match(await page('/secteur/sante'), /href="\/organisme\/ministere-sante"/);
  for (const p of ['/', '/fr']) assert.match(await page(p), /href="(?:\/fr)?\/organismes"/);
});
