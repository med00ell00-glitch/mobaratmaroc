'use strict';

// صانع الجداول: الصفحات، الحساب، الدمج، وملفات Word و Excel
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const app = require('../server');
const M = require('../public/table-model');
const T = require('../public/table-templates');
const C = require('../public/table-chart');
const F = require('../public/table-files');

const DARIJA = /(^|[^\u0621-\u064A])(ديال[\u0621-\u064A]*|باش|اللي|بزاف|دابا|هاد|غادي|كلشي|واش|علاش|كيفاش|شحال|فين|ماشي|بغيتي|خاصك|كاين[\u0621-\u064A]*)(?![\u0621-\u064A])/;
let server, base;
test.before(async () => {
  server = app.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  base = 'http://127.0.0.1:' + server.address().port;
});
test.after(() => new Promise((resolve) => server.close(resolve)));
const measure = (s, z) => s.length * z * 0.55;

function sheet(rows, cols) {
  const st = M.blank('fr', rows.length, 0);
  cols.forEach((c, i) => { M.insCol(st, i, Object.assign(M.newCol(c.n || 'c' + i, c.t), c.o)); });
  rows.forEach((r, i) => r.forEach((v, j) => { st.rows[i][j].v = v; }));
  return st;
}

test('every table page renders in both languages, without Darija', async () => {
  for (const p of ['/tableaux'].concat(T.LIST.map((x) => '/tableaux/' + x.id))) {
    for (const url of [p, '/fr' + p]) {
      const res = await fetch(base + url);
      const body = await res.text();
      assert.equal(res.status, 200, url);
      assert.ok(!body.includes('{{t:') && !body.includes('undefined'), url);
      if (url === p) assert.equal((DARIJA.exec(body) || [])[2], undefined, url);
    }
  }
  assert.equal((await fetch(base + '/tableaux/nope')).status, 404);
});

test('nothing the visitor types is stored or sent', async () => {
  for (const f of ['table-studio.js', 'table-model.js', 'table-files.js', 'table-chart.js']) {
    const src = fs.readFileSync(path.join(__dirname, '..', 'public', f), 'utf8');
    assert.ok(!/localStorage|sessionStorage|indexedDB|document\.cookie|XMLHttpRequest|sendBeacon|fetch\(/.test(src), f);
  }
  assert.ok(!(await (await fetch(base + '/tableaux/makhzoun')).text()).includes('googletagmanager'));
});

test('templates are complete in both languages and their columns point to real columns', () => {
  assert.equal(new Set(T.LIST.map((x) => x.id)).size, T.LIST.length);
  for (const x of T.LIST) {
    assert.ok(T.GROUPS.some((g) => g.id === x.g), x.id);
    for (const lang of ['ar', 'fr']) for (const sample of [false, true]) {
      const st = T.make(x, lang, sample), cx = M.compute(st), v = M.view(st, cx), all = JSON.stringify([st, v]);
      assert.ok(!/undefined|NaN|Infinity/.test(all), x.id);
      if (lang === 'fr') assert.ok(!/[\u0600-\u06FF]/.test(all), 'Arabic in the French ' + x.id);
      else assert.equal((DARIJA.exec(all) || [])[2], undefined, x.id);
      const w = M.widths(st, 698, v).w.reduce((a, b) => a + b, 0);
      assert.ok(Math.abs(w - 100) < 0.01, x.id);
      if (sample) for (const ch of st.charts) for (const t of C.TYPES) {
        const g = C.layout(st, { ...ch, t }, 698, measure);
        assert.ok(g && !/NaN|undefined/.test(JSON.stringify([g.paths, g.texts])), x.id + ' ' + t);
      }
    }
  }
});

test('numbers are read the way people write them in Morocco', () => {
  const cases = { '1 250,50': 1250.5, '1.250,50': 1250.5, '1,250.50': 1250.5, '١٢٥٠٫٥': 1250.5, '1250 DH': 1250, '2500 درهم': 2500, '12,5': 12.5, '1.250.000': 1250000, '-5': -5, abc: null, '1.25.3': null, '': null };
  for (const k of Object.keys(cases)) assert.equal(M.parseNum(k), cases[k], k);
  assert.equal(M.parseNum('20%', true), 0.2);
  assert.equal(M.fmt(1234567.891, { unit: '' }), '1\u00a0234\u00a0567,89');
  assert.equal(M.fmt(1.005, { unit: '', dec: 2 }), '1,01');
  assert.equal(M.parseDate('31/02/2027'), null);
  assert.equal(M.parseDate('5/1/27'), '2027-01-05');
  assert.deepEqual(M.runs('-150', 'ar'), [{ s: '-150', l: 1 }]);
});

test('row formulas, totals and tax are right', () => {
  const st = sheet([['2', '10'], ['3', '0,5'], ['', '7'], ['texte', '1']], [{ t: 'num' }, { t: 'num' }, { t: 'calc' }, { t: 'calc' }, { t: 'calc' }]);
  const [a, b, mul, sub, run] = st.cols;
  Object.assign(mul, { op: 'mul', of: [a.id, b.id], tot: ['sum', 'avg'] }); Object.assign(sub, { op: 'sub', of: [a.id, b.id] }); Object.assign(run, { op: 'run', of: [a.id, b.id] });
  a.tot = ['wavg']; a.by = b.id; st.tva = 20;
  const cx = M.compute(st);
  assert.deepEqual([0, 1, 2, 3].map((r) => cx.val(r, 2)), [20, 1.5, null, null]);
  assert.deepEqual([0, 1, 2, 3].map((r) => cx.val(r, 3)), [-8, 2.5, -7, -1]);
  assert.deepEqual([0, 1, 2, 3].map((r) => cx.val(r, 4)), [-8, -5.5, -12.5, -13.5]);
  assert.equal(cx.total(2, 'sum'), 21.5);
  assert.equal(M.round(cx.total(0, 'wavg'), 6), M.round((2 * 10 + 3 * 0.5) / 10.5, 6));
  const foot = M.view(st, cx).foot.map((r) => r.find((x) => x.c === 2).t);
  assert.deepEqual(foot.slice(0, 4), ['21,5', '4,3', '25,8', '10,75']);
  // حساب دائري: ما كيطيحش
  mul.of = [sub.id]; sub.of = [mul.id];
  assert.equal(M.compute(st).val(0, 2), null);
  assert.ok(M.depends(st, mul.id, sub.id));
});

test('statistics use the sample standard deviation', () => {
  const a = [2, 4, 4, 4, 5, 5, 7, 9];
  assert.equal(M.agg(a, 'avg'), 5); assert.equal(M.agg(a, 'med'), 4.5);
  assert.equal(M.round(M.agg(a, 'sd'), 4), 2.1381);
  assert.equal(M.agg([3], 'sd'), null);
});

test('merged cells follow inserted, deleted and moved rows and columns', () => {
  const st = sheet([['a', 'b', 'c'], ['d', 'e', 'f'], ['g', 'h', 'i'], ['j', 'k', 'l']], [{}, {}, {}]);
  M.merge(st, { r1: 1, r2: 2, c1: 0, c2: 1 });
  assert.equal(st.rows[1][0].v, 'd e g h');
  M.insRow(st, 0); assert.deepEqual(st.mg, [{ r: 2, c: 0, rs: 2, cs: 2 }]);
  M.insRow(st, 3); assert.equal(st.mg[0].rs, 3);
  M.delRow(st, 2); assert.equal(st.rows[2][0].v, 'd e g h', 'content survives when its first row goes'); assert.equal(st.mg[0].rs, 2);
  M.insCol(st, 1); assert.equal(st.mg[0].cs, 3);
  M.delCol(st, 0); assert.equal(st.rows[2][0].v, 'd e g h');
  M.move(st, 'r', 0, 2); assert.equal(st.mg.length, 0, 'a move across a merge splits it');
  // كل خانة كتبان مرة وحدة
  M.merge(st, { r1: 0, r2: 1, c1: 0, c2: 1 });
  const area = M.view(st).body.flat().reduce((n, x) => n + x.rs * x.cs, 0);
  assert.equal(area, st.rows.length * st.cols.length);
});

test('a table pasted from Excel keeps its cells and finds the column types', () => {
  const st = M.blank('fr', 1, 1);
  M.paste(st, { r: -1, c: 0 }, M.parseTsv('Nom\tPrix\tDate\tTel\n"A ""x""\nb"\t1 250,50\t05/01/2027\t0612345678\nC\t3\t06/01/2027\t0700000000\n'));
  M.guessTypes(st, 0, 3);
  assert.deepEqual(st.cols.map((c) => c.n + ':' + c.t), ['Nom:text', 'Prix:num', 'Date:date', 'Tel:text']);
  assert.deepEqual(st.rows.map((r) => r.map((x) => x.v)), [['A "x"\nb', '1250.5', '2027-01-05', '0612345678'], ['C', '3', '2027-01-06', '0700000000']]);
  assert.equal(M.paste(st, { r: 0, c: 0 }, Array.from({ length: 300 }, () => ['x'])), false);
  assert.equal(st.rows.length, M.MAX_ROWS);
});

test('answers are counted, and pies fold into eight slices', () => {
  const st = sheet(['Oui', 'oui', 'Non', '', 'Oui '].map((v) => [v]), [{}]);
  const d = M.chartData(st, { t: 'bar', m: 'cnt', x: st.cols[0].id });
  assert.deepEqual([d.cats, d.series[0].v], [['Oui', 'Non'], [3, 1]]);
  const s2 = sheet(Array.from({ length: 12 }, (_, i) => ['n' + i, String(i + 1)]), [{}, { t: 'num' }]);
  const p = M.chartData(s2, { t: 'pie', m: 'val', x: s2.cols[0].id, y: [s2.cols[1].id] });
  assert.equal(p.cats.length, 8); assert.equal(p.series[0].v.reduce((a, b) => a + b, 0), 78);
});

test('Word and Excel files are valid zips, escape text and keep live formulas', () => {
  for (const lang of ['ar', 'fr']) {
    const st = T.make(T.find('3ard-as3ar'), lang, true);
    st.title = 'A <b> & "c"\u0001'; st.rows[0][1].v = '=1+1';
    const x = Buffer.from(F.xlsx(st)), w = Buffer.from(F.docx(st, [])), xs = x.toString('utf8'), ws = w.toString('utf8');
    for (const b of [x, w]) { assert.equal(b.readUInt32LE(0), 0x04034B50); assert.equal(b.readUInt32LE(b.length - 22), 0x06054B50); }
    for (const s of [xs, ws]) { assert.ok(s.includes('A &lt;b&gt; &amp; &quot;c&quot;')); assert.ok(!/undefined|NaN/.test(s)); }
    assert.ok(!xs.includes('<f>1+1</f>') && xs.includes('=1+1'), 'typed text never becomes a formula');
    assert.ok(/<f>SUM\(E\d+:E\d+\)<\/f><v>9150<\/v>/.test(xs) && /<v>10980<\/v>/.test(xs));
    assert.equal(xs.includes('rightToLeft="1"'), lang === 'ar'); assert.equal(ws.includes('<w:bidiVisual/>'), lang === 'ar');
  }
  const zaman = Buffer.from(F.docx(T.make(T.find('isti3mal-zaman'), 'ar', false), [])).toString('utf8');
  assert.ok(zaman.includes('>\u200e08:00 - 10:00<'), 'hours keep their order inside Arabic');
  const xs = Buffer.from(F.xlsx(T.make(T.find('mabi3at'), 'fr', true))).toString('utf8');
  assert.ok(xs.includes('<c:barChart>') && xs.includes("'Tableau'!$B$"));
});

test('the empty table has no invented headings, can drop its heading row and fills the page', () => {
  for (const lang of ['ar', 'fr']) {
    const st = T.make(T.find('jadwal-farigh'), lang, false);
    assert.ok(st.fill && st.cols.every((c) => c.n === ''));
    assert.equal(M.view(st).head.length, 1);
    st.nohead = 1;
    assert.equal(M.view(st).head.length, 0);
    assert.ok(M.view(st).body[0][0].tp, 'the first row keeps its top line');
    const rh = st.rows.map(() => 60), xs = Buffer.from(F.xlsx(st, rh)).toString('utf8'), ws = Buffer.from(F.docx(st, [], rh)).toString('utf8');
    assert.ok(!xs.includes('Print_Titles') && !xs.includes('<pane') && !/undefined|NaN/.test(xs + ws));
    assert.ok(/<w:trHeight w:val="8\d\d"/.test(ws));
  }
});
