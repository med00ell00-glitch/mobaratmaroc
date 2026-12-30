'use strict';

// تمارين الاختبارات السيكوتقنية: كل سؤال عندو جواب واحد صحيح. كنعاودو الحساب هنا بطريقة أخرى، ماشي بنفس الكود
const test = require('node:test');
const assert = require('node:assert/strict');
const app = require('../server');
const C = require('../public/psy-core');
const P = require('../psychotests');

const N = Number(process.env.PSY_N) || 150; // أسئلة لكل نوع ومستوى
const each = (type, fn) => { for (let lv = 1; lv <= 3; lv++) for (let i = 0; i < N; i++) { const q = C.question(type, lv, 'test' + i); fn(q, `${type}${lv} test${i} ${q.rule}`); } };
const strip = (s) => s.replace(/<[^>]+>/g, '');
const num = (s) => Number(strip(s).replace('−', '-'));

test('Every question is complete: distinct options, one answer, both languages', () => {
  for (const { k } of C.TYPES) each(k, (q, id) => {
    assert.ok(q.a >= 0 && q.a < q.o.length && q.o.length >= 3 && q.o.length <= 6, id);
    for (const l of [0, 1]) {
      assert.equal(new Set(q.o.map((o) => o[l])).size, q.o.length, id);
      for (const s of [C.stem(q, l), q.why[l], ...q.o.map((o) => o[l])]) assert.ok(s && !/undefined|NaN|null|\[object/.test(s), id + ' ' + s);
    }
    assert.doesNotMatch(strip(q.q[1] + q.why[1] + (q.given || []).map((g) => g[1]).join('')), /[\u0600-\u06ff]/, id);
    if (q.key !== undefined) assert.equal(q.vals[q.a], q.key, id);
    assert.deepEqual(C.question(q.type, q.level, 'x'), C.question(q.type, q.level, 'x'));
  });
});

test('Series: no option other than the answer fits any known rule', () => {
  for (const type of ['num', 'let']) each(type, (q, id) => {
    if (q.rule === 'groups') { // كل خانة خطوة ثابتة
      const c = (w, j) => w.charCodeAt(j) - 64, w = q.seq;
      const next = [...w[0]].map((_, j) => { const d = c(w[1], j) - c(w[0], j); assert.ok(w.every((x, i) => c(x, j) === c(w[0], j) + d * i), id); return String.fromCharCode(64 + c(w[3], j) + d); }).join('');
      assert.equal(strip(q.o[q.a][0]), next, id);
      return;
    }
    const s = q.pos || q.seq;
    assert.deepEqual(C._.predict(s), [q.vals[q.a]], id + ' ' + s);
    if (type === 'num') assert.equal(num(q.o[q.a][0]), q.vals[q.a], id);
  });
  assert.deepEqual(C._.predict([2, 4, 8, 16, 32]), [64]);
  assert.deepEqual(C._.predict([1, 1, 2, 3, 5, 8]), [13]);
  assert.deepEqual(C._.predict([1, 4, 9, 16, 25]), [36]);
  assert.ok(C._.predict([2, 4, 8]).length > 1); // ثلاثة أعداد: كاين كثر من جواب
});

test('Matrices: only the answer obeys the rules', () => {
  each('mat', (q, id) => {
    const right = q.opts.filter((o) => {
      const all = q.cells.slice(0, 8).concat(o);
      if ('b' in o) return C._.solveLines(all.slice(0, 8).map((c) => c.b)).includes(o.b);
      return ['s', 'n', 'f', 't'].every((a) => { const v = all.map((c) => c[a]); return new Set(v.slice(0, 8)).size === 1 ? v[8] === v[0] : C._.solveAttr(v.slice(0, 8), a).includes(v[8]); });
    });
    assert.equal(right.length, 1, id);
    assert.equal(right[0], q.opts[q.a], id);
    assert.ok(q.cells.concat(q.opts).every((c) => 'b' in c || (c.n >= 1 && c.n <= 4)), id);
  });
});

test('Logic: checked against every possible situation', () => {
  const kinds = new Set();
  each('log', (q, id) => {
    kinds.add(q.rule);
    if (q.rule.startsWith('syl')) {
      // عوالم صغيرة: حتى لـ 4 ديال الناس، كل واحد فأي خليط من المجموعات
      const worlds = []; for (let n = 1, l = [[]]; n <= 4; n++) { l = l.flatMap((w) => [0, 1, 2, 3, 4, 5, 6, 7].filter((z) => !w.length || z >= w[w.length - 1]).map((z) => w.concat(z))); worlds.push(...l); }
      const T = ([k, x, y]) => (w) => { const X = w.filter((z) => z >> x & 1); return k === 'A' ? X.every((z) => z >> y & 1) : k === 'E' ? !X.some((z) => z >> y & 1) : k === 'I' ? X.some((z) => z >> y & 1) : X.some((z) => !(z >> y & 1)); };
      const full = worlds.filter((w) => [0, 1, 2].every((x) => w.some((z) => z >> x & 1)) && q.prem.every((p) => T(p)(w)));
      assert.ok(full.length, id);
      const sure = q.forms.map((f) => full.every(T(f)));
      assert.equal(sure.filter(Boolean).length, q.a === 3 ? 0 : 1, id);
      if (q.a < 3) assert.ok(sure[q.a], id);
    } else if (q.rule === 'order') {
      const names = q.o.map((o) => o[1]);
      const rel = q.given.map((g) => { const m = /note de (\S+) est (\S+) à celle de (\S+)$/.exec(g[1]); return m[2] === 'supérieure' ? [m[1], m[3]] : [m[3], m[1]]; });
      const fit = C._.perms(names).filter((p) => rel.every(([a, b]) => p.indexOf(a) < p.indexOf(b)));
      assert.equal(new Set(fit.map((p) => p[q.ask])).size, 1, id);
      assert.equal(names[q.a], fit[0][q.ask], id);
    } else assert.equal(q.a === 2, /ac|da/.test(q.rule), id);
  });
  assert.ok(kinds.size >= 14, [...kinds].join());
});

test('Mental arithmetic: the answer is recomputed from the text', () => {
  each('cal', (q, id) => {
    const x = num(q.o[q.a][1]), n = (strip(q.q[1]).match(/\d+/g) || []).map(Number);
    let y;
    if (q.rule === 'hole') y = Function('x', 'return ' + q.calc.replace('=', '===').replace('?', 'x').replace(/×/g, '*'))(x) && x;
    else if (q.rule === 'pct') y = n[0] * n[1] / 100;
    else if (q.rule === 'pct2') y = n[0] * (100 + (/augmente/.test(q.q[1]) ? n[1] : -n[1])) / 100;
    else if (q.rule === 'work') y = n[0] / n[1] * n[2];
    else if (q.rule === 'speed') y = n[0] * n[1] / 60;
    else y = Function('return ' + q.calc.replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-'))();
    assert.ok(Math.abs(y - x) < 1e-9, id + ' ' + q.q[1] + q.calc);
    const ar = (strip(q.q[0]).match(/\d+/g) || []).map(Number);
    if (q.rule === 'pct2' || q.rule === 'pct') assert.deepEqual(ar, n, id);
  });
});

test('Attention: one different pair, and the right count', () => {
  each('att', (q, id) => {
    if (q.rule === 'pairs') assert.deepEqual(q.pairs.map((p) => p[0] !== p[1]), q.pairs.map((_, i) => i === q.a), id);
    else assert.equal([...q.grid.join('')].filter((c) => c === q.mark).length, num(q.o[q.a][0]), id);
  });
});

test('The daily series changes every day, has 2 questions of each type and no repeats', () => {
  const seen = new Set();
  for (let i = 0; i < 400; i++) {
    const day = new Date(Date.UTC(2026, 11, 30 + i)).toISOString().slice(0, 10), l = C.daily(day);
    assert.equal(l.length, 12);
    for (const { k } of C.TYPES) assert.equal(l.filter((q) => q.type === k).length, 2, day);
    const sig = l.map((q) => C.stem(q, 0) + q.o.join());
    assert.equal(new Set(sig).size, 12, day);
    seen.add(sig.join());
  }
  assert.equal(seen.size, 400);
  assert.equal(C.mock('a').length, 24);
  assert.equal(C.today(new Date('2026-12-30T22:30:00Z')).slice(0, 7), '2026-12');
});

test('A series never asks the same question twice, even with other options', () => {
  for (const { k } of C.TYPES) for (let lv = 1; lv <= 3; lv++) for (let i = 0; i < 40; i++) {
    const l = C.training(k, lv, 'dup' + i).map((q) => C.stem(q, 0) + (q.pairs || ''));
    assert.equal(new Set(l).size, 10, k + lv + ' ' + i);
  }
});

test('Explanations: two alternating operations are really different, every step is a true equality', () => {
  each('num', (q, id) => { const m = /alternent : (.*?) puis (.*?)\. /.exec(strip(q.why[1])); if (m) assert.notEqual(m[1], m[2], id); });
  each('cal', (q, id) => {
    for (const s of strip(q.why[1]).split(' : ')[1].split(' ; ')) {
      const [l, r] = s.replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-').split(' = ');
      assert.equal(Function('return ' + l)(), Number(r), id + ' ' + s);
    }
  });
});

test('Pages open in both languages, are in the sitemap and unknown ones are 404', async () => {
  const server = app.listen(0, '127.0.0.1');
  await new Promise((r) => server.once('listening', r));
  const base = 'http://127.0.0.1:' + server.address().port;
  try {
    const map = await (await fetch(base + '/sitemap.xml')).text();
    for (const p of P.PATHS) for (const pre of ['', '/fr']) {
      const res = await fetch(base + pre + p), body = await res.text();
      assert.equal(res.status, 200, pre + p);
      assert.equal(body.match(/<h1/g).length, 1, p);
      assert.ok(!/undefined|NaN|\{\{t:|\|\|/.test(body.replace(/<script[\s\S]*?<\/script>/g, '')), pre + p);
      assert.ok(map.includes(pre + p + '<'), pre + p);
      assert.equal(/id="psy"/.test(body), p !== P.PATHS[0], p);
    }
    for (const bad of ['x', 'constructor', '__proto__']) assert.equal((await fetch(base + '/tests-psychotechniques/' + bad)).status, 404, bad);
    for (const s of ['البسيكوتقنية', 'السيكوتقني', 'tests psychotechniques']) assert.match(s, P.MENTION);
  } finally { await new Promise((r) => server.close(r)); }
});
