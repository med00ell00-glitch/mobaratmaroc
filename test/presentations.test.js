'use strict';

// العروض الجاهزة: الصفحات، النصوص، القياس، وملف PowerPoint
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const app = require('../server');
const T = require('../public/deck-templates');
const D = require('../public/deck-layout');
const X = require('../public/deck-pptx');

const DARIJA = /(^|[^\u0621-\u064A])(ديال[\u0621-\u064A]*|باش|اللي|بزاف|دابا|هاد|غادي|كلشي|واش|علاش|كيفاش|شحال|فين|ماشي|بغيتي|خاصك|كاين[\u0621-\u064A]*)(?![\u0621-\u064A])/;
const ms = (s, z, b) => String(s).length * z * (b ? 0.56 : 0.52);
let server, base;
test.before(async () => {
  server = app.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  base = 'http://127.0.0.1:' + server.address().port;
});
test.after(() => new Promise((resolve) => server.close(resolve)));

function deck(doc, lang, over) {
  const p = {};
  T.COVER[doc.cover].forEach((f) => { if (f.p) p[f.k] = f.p; });
  return Object.assign({
    lang, font: 'plex', look: doc.look, color: D.COLORS[doc.color][0], color2: D.COLORS[doc.color][1], cover: doc.cover, num: 1, foot: 'x', bare: 0,
    slides: [{ t: 'cover', d: { kind: doc.kind, p }, v: {} }].concat(doc.s.map((k) => ({ t: T.LIB[k].t, d: T.LIB[k], v: {}, off: T.LIB[k].off })))
  }, over);
}
const textOf = (L) => L.els.map((e) => (e.ps ? e.ps.map((q) => q.t).join('\n') : e.G ? e.G.map((r) => r.join('\n')).join('\n') : '')).join('\n');
function unzip(data) {
  const b = Buffer.from(data), out = {};
  for (let at = 0; b.readUInt32LE(at) === 0x04034B50;) {
    const size = b.readUInt32LE(at + 18), n = b.readUInt16LE(at + 26), name = b.toString('utf8', at + 30, at + 30 + n);
    out[name] = b.subarray(at + 30 + n, at + 30 + n + size); at += 30 + n + size;
  }
  return out;
}

test('every presentation page renders in both languages, without Darija or statistics scripts', async () => {
  for (const p of ['/presentations'].concat(T.LIST.map((d) => '/presentations/' + d.id))) {
    for (const url of [p, '/fr' + p]) {
      const res = await fetch(base + url), body = await res.text();
      assert.equal(res.status, 200, url);
      assert.ok(!body.includes('{{t:') && !body.includes('undefined'), url);
      if (url === p) assert.equal((DARIJA.exec(body) || [])[2], undefined, url);
      if (p !== '/presentations') assert.ok(!body.includes('googletagmanager'), url);
    }
  }
  assert.equal((await fetch(base + '/presentations/nope')).status, 404);
  assert.ok((await (await fetch(base + '/sitemap.xml')).text()).includes('/presentations/monaqachat-master'));
});

test('templates: every text has both languages, no Darija, no Arabic in the French slides', () => {
  const walk = (x, at) => {
    if (typeof x === 'string') { assert.ok(!DARIJA.test(x), at + ': ' + x); return; }
    if (x && typeof x === 'object') for (const k of Object.keys(x)) walk(x[k], at + '.' + k);
  };
  walk(T.LIB, 'LIB'); walk(T.LIST, 'LIST'); walk(T.TYPES, 'TYPES'); walk(T.COVER, 'COVER');
  for (const d of T.LIST) for (const lang of ['ar', 'fr']) {
    const st = deck(d, lang);
    st.slides.forEach((s, i) => {
      const s1 = textOf(D.build(st, i, ms));
      assert.ok(s1 && !/undefined|null|NaN/.test(s1), d.id + ' ' + i);
      if (lang === 'fr') assert.ok(!/[\u0600-\u06FF]/.test(s1), d.id + ' ' + i + ' ' + s1);
    });
  }
});

test('layout: text and shapes stay inside the slide in every style, and warns when there is too much text', () => {
  for (const [look] of D.LOOKS) for (const lang of ['ar', 'fr']) {
    const st = deck(T.find('monaqachat-doctorat'), lang, { look });
    st.slides.forEach((s, i) => {
      const L = D.build(st, i, ms);
      assert.equal(L.over, 0, `${look} ${lang} ${i}`);
      L.els.filter((e) => !e.d).forEach((e) => assert.ok(e.x >= -1 && e.y >= -1 && e.x + e.w <= 1281 && e.y + e.h <= 721, `${look} ${lang} ${i} ${e.k}`));
    });
  }
  const st = deck(T.find('3ard-farigh'), 'fr');
  st.slides[2].v.items = Array(60).fill('Une phrase assez longue pour remplir la diapositive entière').join('\n');
  const L = D.build(st, 2, ms);
  assert.equal(L.over, 1);
  assert.ok(L.els.every((e) => e.k !== 'text' || e.z >= 11), 'text must stay visible');
});

test('what the visitor writes replaces the help text; help can be hidden', () => {
  const st = deck(T.find('monaqachat-master'), 'fr');
  assert.ok(textOf(D.build(st, 3, ms)).includes('['));
  st.slides[3].v = { q: 'Ma question ?', items: 'Un\nDeux' };
  assert.ok(!textOf(D.build(st, 3, ms)).includes('['));
  assert.equal(D.guides(st, st.slides[3]), 0);
  st.bare = 1;
  st.slides.forEach((s, i) => assert.ok(!textOf(D.build(st, i, ms)).includes('['), 'slide ' + i));
  // المحاور من العناوين
  st.slides[2].v.title = 'Mon contexte';
  assert.ok(textOf(D.build(st, 1, ms)).includes('Mon contexte'));
});

test('PowerPoint file: every part is declared, every link exists, text is escaped', () => {
  for (const lang of ['ar', 'fr']) for (const id of ['monaqachat-master', 'ta9rir-nachat']) {
    const st = deck(T.find(id), lang);
    st.slides[0].v.title = 'A <b> & "c"\u0001';
    st.slides[0].v.img = { src: 'data:image/jpeg;base64,/9j/4AAQ', w: 100, h: 50 };
    st.slides[1].v.notes = 'note <1>\nb';
    const f = X.make(st, ms, { title: 'x' }), z = unzip(f.data), types = z['[Content_Types].xml'].toString();
    assert.equal(Object.keys(z).filter((n) => /^ppt\/slides\/slide\d+\.xml$/.test(n)).length, st.slides.length);
    for (const n of Object.keys(z)) {
      if (/\.xml$/.test(n) && n !== '[Content_Types].xml') assert.ok(types.includes('PartName="/' + n + '"'), 'not declared: ' + n);
      if (/\.rels$/.test(n)) {
        const dir = n.replace(/_rels\/[^/]+$/, '');
        for (const m of z[n].toString().matchAll(/Target="([^"]+)"/g)) assert.ok(z[path.posix.normalize(dir + m[1])], n + ' -> ' + m[1]);
      }
    }
    for (const m of types.matchAll(/PartName="\/([^"]+)"/g)) assert.ok(z[m[1]], 'missing ' + m[1]);
    const s1 = z['ppt/slides/slide1.xml'].toString();
    assert.ok(s1.includes('A &lt;b&gt; &amp; &quot;c&quot;') && !s1.includes('\u0001'));
    assert.equal(s1.includes('rtl="1"'), lang === 'ar');
    // أرقام المبيان موجودة ف Excel اللي داخل الملف
    assert.ok(Object.keys(z).some((n) => /embeddings\/.*\.xlsx$/.test(n)));
  }
});

test('nothing the visitor types is stored or sent', () => {
  for (const f of ['deck-studio.js', 'deck-layout.js', 'deck-pptx.js']) {
    const src = fs.readFileSync(path.join(__dirname, '..', 'public', f), 'utf8');
    assert.ok(!/localStorage|sessionStorage|indexedDB|document\.cookie|XMLHttpRequest|sendBeacon|fetch\(/.test(src), f);
  }
});
