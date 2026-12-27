'use strict';

// التحضير للمناقشة: المراجع، ملف البحث فـ Word، والصفحات
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const app = require('../server');
const S = require('../soutenance');
const R = require('../public/ref-model');
const T = require('../public/thesis-model');
const W = require('../public/thesis-word');

const DARIJA = /(^|[^\u0621-\u064A])(ديال[\u0621-\u064A]*|باش|اللي|بزاف|دابا|هاد|غادي|كلشي|واش|علاش|كيفاش|شحال|فين|ماشي|بغيتي|خاصك|كاين[\u0621-\u064A]*)(?![\u0621-\u064A])/;
let server, base;
test.before(async () => {
  server = app.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  base = 'http://127.0.0.1:' + server.address().port;
});
test.after(() => new Promise((resolve) => server.close(resolve)));

function unzip(data) {
  const b = Buffer.from(data), out = {};
  for (let at = 0; b.readUInt32LE(at) === 0x04034B50;) {
    const size = b.readUInt32LE(at + 18), n = b.readUInt16LE(at + 26), name = b.toString('utf8', at + 30, at + 30 + n);
    out[name] = b.toString('utf8', at + 30 + n, at + 30 + n + size); at += 30 + n + size;
  }
  return out;
}
function wellFormed(xml, name) {
  const stack = [];
  for (const m of xml.replace(/<\?xml[^>]*\?>/, '').matchAll(/<(\/?)([\w:]+)((?:\s+[\w:]+="[^"<]*")*)\s*(\/?)>|<|&(?!(?:amp|lt|gt|quot|#\d+);)/g)) {
    assert.ok(m[2], `${name}: ${xml.slice(m.index, m.index + 60)}`);
    if (m[1]) assert.equal(stack.pop(), m[2], name); else if (!m[4]) stack.push(m[2]);
  }
  assert.equal(stack.length, 0, name);
}
const ref = (r, s) => R.plain(R.format(r, s));

test('References follow APA 7, ISO 690 and the classic form', () => {
  const book = { type: 'book', who: 'Marzano, Michela', title: 'La philosophie du corps', year: '2016', ed: '2', pub: 'PUF', place: 'Paris', page: '56' };
  assert.equal(ref(book, 'apa'), 'Marzano, M. (2016). La philosophie du corps (2e éd.). PUF.');
  assert.equal(ref(book, 'iso'), 'MARZANO, Michela, 2016. La philosophie du corps. 2e éd. Paris : PUF.');
  assert.equal(R.cite(book, 'apa'), '(Marzano, 2016, p. 56)');
  const art = { type: 'article', who: 'Jucker, Tommaso\nBouriaud, Olivier\nCoomes, David A.', title: 'Crown plasticity', year: '2015', journal: 'Functional Ecology', vol: '29', issue: '8', pages: '1078 - 1086', url: '10.1111/1365-2435.12428', lang: 'en' };
  assert.equal(ref(art, 'apa'), 'Jucker, T., Bouriaud, O., & Coomes, D. A. (2015). Crown plasticity. Functional Ecology, 29(8), 1078-1086. https://doi.org/10.1111/1365-2435.12428');
  assert.deepEqual(R.format(art, 'apa').filter((x) => x.i).map((x) => x.t), ['Functional Ecology', '29']);
  assert.equal(R.cite(art, 'apa'), '(Jucker et al., 2015)');
  const ar = { type: 'book', who: 'العروي، عبد الله', title: 'مفهوم الدولة', year: '2011', pub: 'المركز الثقافي العربي', place: 'الدار البيضاء' };
  assert.equal(ref(ar, 'apa'), 'العروي، عبد الله (2011). مفهوم الدولة. المركز الثقافي العربي.');
  assert.equal(ref(ar, 'trad'), 'عبد الله العروي، مفهوم الدولة، المركز الثقافي العربي، الدار البيضاء، 2011.');
  assert.deepEqual(R.sort([book, ar, art]).map((x) => x.title), [ar.title, art.title, book.title]);
});
test('References never show empty separators, whatever is missing', () => {
  const full = { who: 'Benali, Mohamed', title: 'Titre', year: '2020', ed: '3', pub: 'Dar', place: 'Rabat', eds: 'X, Y', book: 'Livre', journal: 'Revue', vol: '1', issue: '2', pages: '3-4', kind: 'mémoire', univ: 'UM5', site: 'Site', url: 'https://a.ma/b', seen: '2026-12-01', num: '7', bo: 'n° 5 du 1er mai 2020', page: '9' };
  for (const [type] of R.TYPES) for (const [style] of R.STYLES) for (const lang of ['ar', 'fr', 'en']) {
    const keys = R.fieldsOf(type).map((f) => ({ org: 'who', law: 'title' }[f.k] || f.k));
    const sets = keys.map((k) => keys.filter((x) => x !== k)).concat([keys, []], keys.map((k) => [k]));
    for (const set of sets) {
      const r = { type, lang }; set.forEach((k) => { r[k] = full[k]; });
      const out = ref(r, style);
      assert.doesNotMatch(out.replace('https://', ''), /undefined|NaN|\.\.(?!\.)|\(\)|,\s*[,.](?!\.)|،\s*[،.]|\s[.,]|:\s*[.,]|^\s|\s$|\s{2}/, `${type}/${style}/${lang}/${set}: ${out}`);
      assert.doesNotMatch(R.cite(r, style), /undefined|\(\s|,\s*\)/);
    }
  }
});

test('The Word file is valid, numbered, and safe for every type, plan and language', () => {
  for (const lang of ['ar', 'fr']) for (const type of T.TYPES) for (const plan of T.PLANS) {
    const st = T.fresh(type.id, lang, new Date('2026-12-27'));
    assert.equal(st.v.year, '2026-2027');
    st.plan = plan.id; st.rows = T.rows(plan.id, lang); T.PARTS.forEach((p) => { st.p[p[0]] = true; });
    Object.assign(st.v, { title: 'A & B <x> "y"', by: 'X & Y\nZ', jury: 'P <a> : Q', abb: 'HCP : x & y', thx: 'a < b\u0001' });
    const doc = T.build(st), files = unzip(W.make(doc, st, () => '7'));
    Object.keys(files).forEach((n) => wellFormed(files[n], n));
    const d = files['word/document.xml'], marks = [...d.matchAll(/w:bookmarkStart w:id="(\d+)" w:name="(\w+)"/g)];
    assert.equal(new Set(marks.map((m) => m[1])).size, marks.length);
    const names = new Set(marks.map((m) => m[2]));
    for (const m of d.matchAll(/w:anchor="(\w+)"/g)) assert.ok(names.has(m[1]), m[1]);
    assert.equal((d.match(/fldCharType="begin"/g) || []).length, (d.match(/fldCharType="end"/g) || []).length);
    for (const m of d.matchAll(/w:(?:pStyle|rStyle) w:val="(\w+)"/g)) assert.ok(files['word/styles.xml'].includes(`w:styleId="${m[1]}"`), m[1]);
    assert.equal((d.match(/<w:sectPr>/g) || []).length, 3);
    assert.match(d, /TOC \\o &quot;1-2&quot;/);
    assert.match(files['word/numbering.xml'], lang === 'ar' ? /الفصل %/ : /Chapitre %/);
  }
});
test('The outline restarts numbers and a bare file has no guidance', () => {
  const st = T.fresh('master', 'fr'); st.rows = T.rows('law', 'fr');
  assert.deepEqual(T.outline(st).map((x) => x.n).slice(0, 9), ['Partie 1 :', 'Chapitre 1 :', '1.1', '1.2', 'Chapitre 2 :', '2.1', '2.2', 'Partie 2 :', 'Chapitre 1 :']);
  st.bare = true; st.rows = [{ l: 1, t: 'Seul', h: 'x', o: 'Seul' }];
  assert.doesNotMatch(unzip(W.make(T.build(st), st))['word/document.xml'].replace(/<[^>]+>/g, ''), /\[/);
});
test('The bibliography Word file keeps italics', () => {
  const f = unzip(W.list('لائحة المراجع', [R.format({ type: 'book', who: 'A, B', title: 'T & U' }, 'apa'), R.format({ type: 'book', who: 'العروي، عبد الله', title: 'مفهوم' }, 'apa')], { lang: 'ar' }));
  Object.keys(f).forEach((n) => wellFormed(f[n], n));
  assert.match(f['word/document.xml'], /<w:i\/>.*T &amp; U/);
});

test('Pages open in both languages, in the sitemap, without tracking where people type', async () => {
  const map = await (await fetch(base + '/sitemap.xml')).text();
  for (const p of S.PATHS) for (const pre of ['', '/fr']) {
    const res = await fetch(base + pre + p), html = await res.text();
    assert.equal(res.status, 200, pre + p);
    const text = html.replace(/<script[\s\S]*?<\/script>|<[^>]+>/g, ' ');
    assert.doesNotMatch(html, /\{\{t:|undefined/);
    assert.doesNotMatch(text, DARIJA);
    if (/modakkira|maraji3/.test(p)) assert.doesNotMatch(html, /googletagmanager/);
    assert.ok(map.includes(pre + p + '<'), 'sitemap ' + pre + p);
    if (pre) assert.doesNotMatch(html, /<a href="\/(soutenance|presentations|documents|tableaux)(?![^>]*title="العربية")/);
  }
  for (const bad of ['/soutenance/x', '/soutenance/constructor', '/fr/soutenance/__proto__']) assert.equal((await fetch(base + bad)).status, 404, bad);
});
test('Questions and checks are complete in both languages', () => {
  const q = S.JURY.flatMap((g) => g[1]);
  assert.ok(q.length >= 20);
  q.forEach((x) => { assert.ok(x[0][0] && x[0][1] && x[1][0] && x[1][1]); });
  S.CHECK.forEach((g) => g[1].forEach((x) => assert.equal(x.length, 2)));
});
test('Nothing typed can be stored or sent', () => {
  for (const f of ['thesis-model.js', 'thesis-word.js', 'thesis-studio.js', 'ref-model.js', 'ref-studio.js', 'soutenance.js']) {
    const src = fs.readFileSync(path.join(__dirname, '../public', f), 'utf8');
    assert.doesNotMatch(src, /localStorage|sessionStorage|indexedDB|document\.cookie|sendBeacon|XMLHttpRequest|fetch\(|WebSocket/, f);
  }
});
