'use strict';

// الوثائق الجاهزة: الصفحات، النصوص بالجوج لغات، وملف Word
const test = require('node:test');
const assert = require('node:assert/strict');
const app = require('../server');
const M = require('../public/doc-models');
const Word = require('../public/doc-word');

const DARIJA = /(^|[^\u0621-\u064A])(ديال[\u0621-\u064A]*|باش|اللي|بزاف|دابا|هاد|غادي|كلشي|واش|علاش|كيفاش|شحال|فين|ماشي|بغيتي|خاصك|كاين[\u0621-\u064A]*)(?![\u0621-\u064A])/;
let server, base;
test.before(async () => {
  server = app.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  base = 'http://127.0.0.1:' + server.address().port;
});
test.after(() => new Promise((resolve) => server.close(resolve)));

// قيمة مميزة لكل خانة، باش نتأكدو بلي كلها كتبان فالوثيقة
function filled(doc) {
  const v = {};
  doc.f.forEach((x, i) => {
    v[x.k] = x.type === 'date' ? `2027-03-${String(1 + i % 28).padStart(2, '0')}` : x.type === 'time' ? `1${i % 10}:30` : x.type === 'check' ? '1' : x.type === 'number' ? '20' : `قيمة${i}ق`;
  });
  return v;
}
const flat = (blocks) => JSON.stringify(blocks);

test('every document page renders in both languages, without Darija', async () => {
  for (const p of ['/documents'].concat(M.DOCS.map((d) => '/documents/' + d.id))) {
    for (const url of [p, '/fr' + p]) {
      const res = await fetch(base + url);
      const body = await res.text();
      assert.equal(res.status, 200, url);
      assert.ok(!body.includes('{{t:') && !body.includes('undefined'), url);
      if (url === p) assert.equal((DARIJA.exec(body) || [])[2], undefined, url);
      assert.ok(/<title>[^<]{10,}<\/title>/.test(body), url);
    }
  }
  assert.equal((await fetch(base + '/documents/nope')).status, 404);
});

test('every field of every document appears in the text, in both languages', () => {
  for (const d of M.DOCS) {
    assert.equal(new Set(d.f.map((x) => x.k)).size, d.f.length, 'duplicate field in ' + d.id);
    for (const lang of ['ar', 'fr']) {
      const v = filled(d), out = flat(M.build(d, v, lang, 'm'));
      for (const x of d.f) {
        if (x.k === 'via' || x.k === 'count' || (x.only && x.only !== lang)) continue;
        const want = x.type === 'date' ? M.dateText(v[x.k], lang) : x.type === 'time' && lang === 'fr' ? v[x.k].replace(':', ' h ') : v[x.k];
        assert.ok(out.includes(want), `${d.id} ${lang}: ${x.k}`);
      }
      // خاوية: ما كتطيحش وما فيها حتى undefined
      const empty = flat(M.build(d, {}, lang, ''));
      assert.ok(!/undefined|null|NaN|false/.test(empty), d.id + ' ' + lang);
      if (lang === 'ar') assert.equal((DARIJA.exec(empty) || [])[2], undefined, d.id);
      else assert.ok(!/[\u0600-\u06FF]/.test(empty), 'Arabic text in the French ' + d.id);
    }
  }
});

test('nothing the visitor types is stored or sent', async () => {
  const src = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'public', 'doc-studio.js'), 'utf8');
  assert.ok(!/localStorage|sessionStorage|indexedDB|document\.cookie|XMLHttpRequest|sendBeacon|fetch\(/.test(src));
  const body = await (await fetch(base + '/documents/talab-khatti')).text();
  assert.ok(!body.includes('googletagmanager'), 'no statistics script on the pages where people type');
});

test('suggestions exist in the same number in both languages', () => {
  for (const d of M.DOCS) for (const x of d.f) {
    if (x.sug && !x.only) assert.equal(x.sug[0].length, x.sug[1].length, d.id + ' ' + x.k);
    for (const k of ['l', 'ph', 'lead', 'c']) if (x[k]) assert.equal(x[k].length, 2, d.id + ' ' + x.k + ' ' + k);
  }
});

test('Word file is a valid zip, escapes what the visitor types and marks Arabic as right to left', () => {
  const d = M.find('talab-khatti');
  const b = Buffer.from(Word.make(M.build(d, { name: 'A <b> & "c"\u0001', phone: '06 00 00 00 00' }, 'ar', ''), { lang: 'ar', font: 'plex', title: 'x' }));
  assert.equal(b.readUInt32LE(0), 0x04034B50);
  assert.equal(b.readUInt32LE(b.length - 22), 0x06054B50);
  const s = b.toString('utf8');
  for (const e of ['&lt;', '&gt;', '&amp;', '&quot;']) assert.ok(s.includes(e), e);
  assert.ok(!s.includes('<b>') && !s.slice(s.indexOf('<w:body>'), s.indexOf('</w:body>')).includes('\u0001'));
  assert.ok(s.includes('<w:bidi/>') && s.includes('<w:rtl/>'));
  assert.ok(!Buffer.from(Word.make(M.build(d, {}, 'fr', ''), { lang: 'fr', font: 'plex' })).toString('utf8').includes('<w:rtl/>'));
});

const plain = (id, values, lang) => flat(M.build(M.find(id), values, lang, '')).replace(/\\u000[1-4]/g, '');

test('French "de" is elided before a vowel, and typed full stops or numbers are not doubled', () => {
  assert.match(plain('talab-3amal', { post: 'ingénieur' }, 'fr'), /au poste d’ingénieur/);
  assert.match(plain('talab-3amal', { post: 'comptable' }, 'fr'), /au poste de comptable/);
  assert.match(plain('istiqala', { job: 'Hôtesse' }, 'fr'), /du poste d’Hôtesse/);
  for (const w of ['responsable', 'huit agents', 'onze agents', 'oui']) assert.ok(!M.elide(w), w);
  assert.match(plain('talab-rokhsa', { kind: 'autorisation d’absence' }, 'fr'), /Demande d’autorisation/);
  assert.match(plain('talab-khatti', { what: 'le réexamen et la correction\nla réparation' }, 'fr'), /la correction ainsi que la réparation/);
  assert.match(plain('talab-khatti', { what: 'le réexamen\nla réparation' }, 'fr'), /le réexamen et la réparation/);
  assert.doesNotMatch(plain('talab-rokhsa', { why: 'raison de santé.' }, 'fr'), /santé\.\./);
  const list = M.build(M.find('mahdar-ijtima3'), { agenda: '1- الميزانية\n2) متفرقات\n2027 سنة' }, 'ar', '').find((b) => b.k === 'ol');
  assert.deepEqual(list.items.map((s) => s.replace(/[\u0001-\u0004]/g, '')), ['الميزانية', 'متفرقات', '2027 سنة']);
});

test('every page that gives a file loads save-file.js, which neither stores nor sends anything', async () => {
  const src = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'public', 'save-file.js'), 'utf8');
  assert.doesNotMatch(src, /localStorage|sessionStorage|indexedDB|fetch\(|XMLHttpRequest|sendBeacon|document\.cookie/);
  for (const p of ['/cv', '/fr/documents/talab-khatti', '/tableaux/mabi3at', '/presentations/' + require('../public/deck-templates').LIST[0].id]) {
    const html = await (await fetch(base + p)).text(), at = html.indexOf('src="/save-file.js"');
    assert.ok(at > 0 && at < html.search(/src="\/[a-z]+-(studio|builder)\.js"/), p);
  }
});

test('ورقة إرسال: total, two copies on one sheet, and cells that contain a dash', () => {
  const d = M.find('war9at-irsal'), items = 'تقرير - ملحق | 2 | للاطلاع\nفاتورة | 3 | ';
  const one = M.build(d, { items, sum: '1', count: '5' }, 'ar', ''), tb = one.find((b) => b.k === 'table');
  const txt = (r) => r.map((c) => c.replace(/[\u0001-\u0004]/g, ''));
  assert.deepEqual(txt(tb.rows[0]), ['1', 'تقرير - ملحق', '2', 'للاطلاع']);
  assert.deepEqual(txt(tb.rows[tb.rows.length - 1]), ['', 'المجموع', '5', '']);
  assert.equal(tb.rows.length, 6);
  // عدد ماشي رقم: ما كنكتبوش مجموع غالط
  assert.equal(M.build(d, { items: 'أ | 2 | \nب | نسختان | ', sum: '1' }, 'ar', '').find((b) => b.k === 'table').foot, 0);
  const two = M.build(d, { items, copies: '1' }, 'fr', '');
  assert.deepEqual(two.map((b) => b.k), ['halves']);
  assert.equal(M.build(d, { items, copies: '1', _full: '1' }, 'fr', '').filter((b) => b.k === 'brk').length, 1);
  const s = Buffer.from(Word.make(two, { lang: 'fr', font: 'plex' })).toString('utf8');
  assert.ok(s.includes('w:val="dashed"') && !/undefined|NaN/.test(s));
  for (const w of d.f.find((x) => x.type === 'rows').words.flat()) assert.equal(w.length, 2);
});
