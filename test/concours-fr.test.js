'use strict';

// الدليل الفرنسي "Concours Maroc" في /fr: لائحة تتحدث وحدها من jobs.json
const test = require('node:test');
const assert = require('node:assert/strict');
const app = require('../server');
const seo = require('../seo');
const C = require('../concours-fr');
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

test('the French home targets "concours maroc" and lists every open competition', async () => {
  const html = await page('/fr');
  assert.match(html, /<title>Concours Maroc 20\d\d/);
  const guide = (/<section class="guide"[\s\S]*?<\/section>/.exec(html) || [''])[0];
  const open = seo.listedJobs(seo.loadJobs(), Date.now()).filter((r) => !r.expired && JobFacets.kindOf(r.job) === 'recruit');
  assert.equal((guide.match(/<li><a href="\/fr\/job\//g) || []).length, open.length);
  for (const r of open) assert.ok(guide.includes('/fr/job/' + encodeURIComponent(r.job.id)), r.job.id);
  assert.doesNotMatch(guide, /undefined|null|NaN/);
});

test('the Arabic home has no French guide', async () => {
  const html = await page('/');
  assert.doesNotMatch(html, /class="guide"|mm:guide/);
});

test('organisations and roles are read from the Arabic listing', () => {
  const job = { org: 'وزارة الداخلية', title: 'وزارة الداخلية: 40 منصبا لمهندسين معماريين وتقنيين ومساعدين تقنيين' };
  assert.equal(C.orgFr(job), 'Ministère de l’Intérieur');
  assert.deepEqual(C.rolesFr(job), ['architectes', 'adjoints techniques', 'techniciens']);
  assert.equal(C.orgFr({ org: 'مؤسسة غير معروفة' }), '');
  assert.equal(C.isMoreThan({ title: 'أكثر من 300 منصب' }), true);
});
