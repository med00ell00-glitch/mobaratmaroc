'use strict';

// /wadaif-omomiya: الوظائف العمومية والحكومية حسب الشهادة
const test = require('node:test');
const assert = require('node:assert/strict');
const app = require('../server');
const seo = require('../seo');
const JobFacets = require('../public/job-facets');
const ConcoursFr = require('../concours-fr');

let server;
let base;
test.before(async () => {
  server = app.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  base = 'http://127.0.0.1:' + server.address().port;
});
test.after(() => new Promise((resolve) => server.close(resolve)));
const page = async (p) => (await fetch(base + p)).text();

test('the public jobs page targets its own words and is linked and in the sitemap', async () => {
  const html = await page('/wadaif-omomiya');
  assert.match(html, /<title>وظائف عمومية وحكومية بالمغرب 20\d\d/);
  assert.match(html, /<meta name="description" content="[^"]*وظائف حكومية/);
  assert.match(html, /<h1[^>]*>[^<]*وظائف عمومية وحكومية/);
  assert.doesNotMatch(html, /undefined|NaN|noindex/);
  assert.match(await page('/'), /href="\/wadaif-omomiya"/);
  assert.match(await page('/fr'), /href="\/fr\/wadaif-omomiya"/);
  assert.match(await page('/sitemap.xml'), /\/wadaif-omomiya<\/loc>/);
  const fr = await page('/fr/wadaif-omomiya');
  assert.match(fr, /<title>Emploi public au Maroc 20\d\d/);
  assert.doesNotMatch(fr, /وظائف عمومية/);
});

test('it lists every open public competition, without private, internal or closed ones', async () => {
  const html = await page('/wadaif-omomiya');
  for (const r of seo.listedJobs(seo.loadJobs(), Date.now())) {
    const open = !r.expired && JobFacets.kindOf(r.job) === 'recruit';
    const wanted = open && JobFacets.sectorOf(r.job).key !== 'other' && !/إنوي|inwi/i.test(r.job.org + r.job.title) && !ConcoursFr.isInternal(r.job);
    assert.equal(html.includes('href="/job/' + encodeURIComponent(r.job.id) + '"'), wanted, r.job.title);
  }
});

test('every link of its questions works', async () => {
  for (const p of ['/wadaif-omomiya', '/fr/wadaif-omomiya']) {
    const links = [...new Set([...(await page(p)).matchAll(/href="((?:\/fr)?\/articles\/[^"]+)"/g)].map((m) => m[1]))];
    assert.ok(links.length >= 3, p);
    for (const l of links) assert.equal((await fetch(base + l)).status, 200, l);
  }
});
