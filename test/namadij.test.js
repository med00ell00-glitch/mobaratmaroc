'use strict';

// نماذج الامتحانات: كل ورقة كاملة المعلومات، وكل صفحة كتفتح باللغتين
const test = require('node:test');
const assert = require('node:assert/strict');
const app = require('../server');
const N = require('../namadij');

let server, base;
test.before(async () => {
  server = app.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  base = 'http://127.0.0.1:' + server.address().port;
});
test.after(() => new Promise((resolve) => server.close(resolve)));
const get = async (p) => { const res = await fetch(base + p); return { status: res.status, body: await res.text() }; };

test('Every paper names its administration, date and test', () => {
  assert.equal(new Set(N.PATHS).size, N.PATHS.length);
  for (const x of N.LIST) {
    assert.match(x.id, /^[a-z0-9-]+$/);
    assert.match(x.date, /^20\d\d-(0[1-9]|1[0-2])(-[0-3]\d)?$/, x.id);
    assert.ok(x.id.endsWith(x.date.slice(0, 4)), x.id);
    assert.ok(N.GROUPS.some((g) => g.s.key === x.s), x.id);
    for (const k of ['org', 't', 'sp']) assert.ok(x[k].length === 2 && x[k].every(Boolean), x.id + ' ' + k);
    for (const k of ['dur', 'coef']) if (k in x) assert.ok([].concat(x[k]).every((v) => v > 0 && v < 7), x.id + ' ' + k);
    assert.match(x.body.trim(), /^@(ar|fr)\n/, x.id);
    assert.equal((x.body.match(/^~~~$/gm) || []).length % 2, 0, x.id);
    assert.doesNotMatch(x.body, /alwadifa|jobdiali|https?:|www\.|\{\{t:/i, x.id);
    const tables = x.body.match(/(^\|.*\|\n?)+/gm) || [];
    for (const tb of tables) assert.equal(new Set(tb.trim().split('\n').map((l) => l.split('|').length)).size, 1, x.id);
  }
});

test('Numbered questions follow each other without a gap', () => {
  for (const x of N.LIST) {
    let prev = 0;
    for (const line of x.body.split('\n')) {
      const m = /^(\d+)\. /.exec(line);
      if (!m) continue;
      assert.ok(+m[1] === prev + 1 || +m[1] === 1, x.id + ': ' + line);
      prev = +m[1];
    }
  }
});

test('Every page opens in both languages and shows the whole paper', async () => {
  for (const p of N.PATHS) for (const pre of ['', '/fr']) {
    const { status, body } = await get(pre + p);
    assert.equal(status, 200, pre + p);
    assert.equal(body.match(/<h1/g).length, 1, pre + p);
    assert.ok(!body.includes('undefined') && !body.includes('{{t:') && !body.includes('NaN'), pre + p);
    const x = N.LIST.find((y) => p.endsWith('/' + y.id));
    if (x) assert.equal((body.match(/<p class="q">/g) || []).length, (x.body.match(/^\d+(\.\d+)*\. /gm) || []).length, p);
    else for (const y of N.LIST) assert.ok(body.includes(pre + '/namadij/' + y.id + '"'), y.id);
  }
  for (const bad of ['x', 'constructor', '__proto__']) assert.equal((await get('/namadij/' + bad)).status, 404, bad);
  assert.ok((await get('/sitemap.xml')).body.includes('/fr/namadij<'));
});

test('A listing and its past papers link to each other', async () => {
  const seo = require('../seo');
  const job = seo.loadJobs().find((j) => j.papers);
  if (!job) return;
  const papers = N.forJob(job);
  assert.ok(papers.length, job.id);
  for (const pre of ['', '/fr']) {
    const page = (await get(pre + '/job/' + job.id)).body;
    for (const x of papers) assert.ok(page.includes(pre + '/namadij/' + x.id + '"'), pre + x.id);
    assert.ok(!page.includes('{{t:'));
    assert.equal((await get(pre + '/namadij/' + papers[0].id)).body.includes('/job/' + job.id), !seo.expiryInfo(job, Date.now()).expired);
  }
});
