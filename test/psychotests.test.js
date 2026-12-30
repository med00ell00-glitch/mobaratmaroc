'use strict';

// تمارين الاختبارات السيكوتقنية: كل سؤال عندو جواب واحد صحيح. كنعاودو الحساب هنا بطريقة أخرى، ماشي بنفس الكود
const test = require('node:test');
const assert = require('node:assert/strict');
const app = require('../server');
const C = require('../public/psy-more');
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

test('Dominoes: brute force over all small rules leaves only the answer', () => {
  each('dom', (q, id) => {
    const want = q.key.split('/').map(Number), m = (n) => ((n % 7) + 7) % 7;
    for (const h of [0, 1]) {
      const v = q.dom.map((d) => d[h]), out = new Set();
      if (q.wide) { // v[i] = a + b·i + c·i(i-1)/2، ولا جوج متتاليات متداخلة
        for (let a = 0; a < 7; a++) for (let b = 0; b < 7; b++) for (let c = 0; c < 7; c++) { const f = (i) => m(a + b * i + c * i * (i - 1) / 2); if (v.every((x, i) => x === f(i))) out.add(f(v.length)); }
        if (v.length > 5) for (let a = 0; a < 7; a++) for (let b = 0; b < 7; b++) for (let c = 0; c < 7; c++) for (let d = 0; d < 7; d++) { const f = (i) => i % 2 ? m(c + d * (i - 1) / 2) : m(a + b * i / 2); if (v.every((x, i) => x === f(i))) out.add(f(v.length)); }
      } else for (const g of [v, [0, 3, 6, 1, 4, 7, 2, 5].map((i) => v[i])]) // القطعة الثالثة = p×الأولى + r×الثانية
        for (const [p, r] of [[1, 1], [1, -1], [-1, 1], [-1, 2]]) if (m(p * g[0] + r * g[1]) === g[2] && m(p * g[3] + r * g[4]) === g[5]) out.add(m(p * g[6] + r * g[7]));
      assert.deepEqual([...out], [want[h]], id + ' ' + v);
    }
  });
});

test('Spatial: one real rotation, true opposite faces, exact number of cubes', () => {
  // كيتحقق من المنشور بالمتجهات: الجيران فالورقة كيكون بيناتهم دوران 90°
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], neg = (a) => a.map((x) => 0 - x);
  each('spa', (q, id) => {
    if (q.rule === 'rot') {
      const pts = (p) => p.map(([x, y]) => [x * 2, y * 2]), sig = (p) => { const l = pts(p), cx = Math.min(...l.map((c) => c[0])) + Math.max(...l.map((c) => c[0])), cy = Math.min(...l.map((c) => c[1])) + Math.max(...l.map((c) => c[1])); return l.map(([x, y]) => [2 * x - cx, 2 * y - cy]); };
      const S = (l) => l.map((c) => c.map((z) => z + 0).join()).sort().join(';'), base = sig(q.shape);
      const all = [([x, y]) => [x, y], ([x, y]) => [0 - y, x], ([x, y]) => [0 - x, 0 - y], ([x, y]) => [y, 0 - x]].map((f) => S(base.map(f)));
      assert.deepEqual(q.opts.map((o) => all.includes(S(sig(o)))), q.opts.map((_, i) => i === q.a), id);
    } else if (q.rule === 'net') {
      const at = Object.fromEntries(q.net.map((c, i) => [c, i])), n = [], todo = [[0, [0, 0, 1], [1, 0, 0]]];
      while (todo.length) { const [i, N, X] = todo.pop(); if (n[i]) continue; n[i] = N; const Y = cross(N, X), [x, y] = q.net[i]; for (const [dx, dy, N2, X2] of [[1, 0, X, neg(N)], [-1, 0, neg(X), N], [0, 1, Y, X], [0, -1, neg(Y), X]]) { const j = at[[x + dx, y + dy]]; if (j !== undefined) todo.push([j, N2, X2]); } }
      assert.equal(new Set(n.map((v) => v.map((z) => z + 0).join())).size, 6, id);
      const i = q.names.indexOf(q.ask), j = n.findIndex((v) => v.every((z, k) => z === 0 - n[i][k]));
      assert.equal(q.names[j], q.key, id);
    } else {
      const H = q.heights; assert.equal(H.flat().reduce((a, b) => a + b), q.key, id);
      H.forEach((l, y) => l.forEach((h, x) => assert.ok((!x || h <= l[x - 1]) && (!y || h <= H[y - 1][x]), id))); // حتى عمود ما مخبي
    }
  });
});

test('Words: every bank entry is complete, and groups never overlap', () => {
  const { REL, GROUPS, ODD, LEX } = C._, ar = /^[\u0621-\u064a ]+$/, fr = /^[A-Za-zÀ-ÿœŒ’ -]+$/;
  for (const g of REL) { assert.ok(g.l.length >= 4, g.n[1]); for (const r of g.l) { assert.equal(r.length, 5, r[0][1]); for (const l of [0, 1]) assert.equal(new Set(r.map((w) => w[l])).size, 5, r[0][1]); r.forEach((w) => { assert.match(w[0], ar); assert.match(w[1], fr); }); } }
  for (const lv of [1, 2, 3]) for (const p of ODD[lv]) { const [a, b] = p.split(' '), G = GROUPS[a][1]; assert.ok(G.length >= 4 && GROUPS[b][1].every((w) => !G.some((v) => v[0] === w[0] || v[1] === w[1])), p); }
  for (const k in GROUPS) GROUPS[k][1].forEach((w) => { assert.match(w[0], ar, k); assert.match(w[1], fr, k); });
  LEX.forEach((L) => { assert.equal(L.length, 14); const w = L.flatMap((x) => x.slice(0, 3)); assert.equal(new Set(w).size, w.length); });
  each('ver', (q, id) => { if (q.rule === 'odd') assert.deepEqual(q.o.map((o) => GROUPS[q.groups[0]][1].some((w) => w[1] === o[1])), q.o.map((_, i) => i !== q.a), id); });
});

test('Memory: the answer is what was shown', () => {
  each('mem', (q, id) => {
    const right = strip(q.o[q.a][0]);
    if (q.rule === 'digits') assert.equal(strip(q.memo[0]), right, id);
    else if (q.rule === 'grid') assert.deepEqual(q.o.map((o) => q.memo[0].includes(o[0])), q.o.map((_, i) => i === q.a), id);
    else for (const l of [0, 1]) { const rows = [...q.memo[l].matchAll(/<li>(.*?) <b>(.*?)<\/b>/g)], who = rows.filter((r) => q.q[l].includes(r[1])); assert.equal(who.length, 1, id); assert.equal(strip(who[0][2]), right, id); }
    assert.ok(!C.stem(q, 0).includes(q.memo[0]), id);
  });
});

test('Tables: recomputed from the table that is displayed', () => {
  each('tab', (q, id) => {
    const D = [...q.table[1].matchAll(/<tr><th>([^<]+)<\/th>((?:<td>\d+<\/td>)+)/g)].map((r) => [r[1], ...r[2].match(/\d+/g).map(Number)]), t = strip(q.q[1]);
    const row = D.find((d) => t.includes('à ' + d[0])), yr = /en (202\d)|de (202\d)/.exec(t), c = yr && Number(yr[1] || yr[2]) - 2023, col = D.map((d) => d[c]), sum = (l) => l.reduce((a, b) => a + b), ans = strip(q.o[q.a][1]);
    const top = (l) => { const m = Math.max(...l); assert.equal(l.filter((v) => v === m).length, 1, id); return D[l.indexOf(m)][0]; };
    const x = { max: () => top(col), best: () => top(D.map((d) => d[3] - d[1])), sum: () => sum(row.slice(1)), col: () => sum(col), diff: () => row[3] - row[1], avg: () => sum(row.slice(1)) / 3, pct: () => (row[3] - row[1]) / row[1] * 100, share: () => row[c] / sum(col) * 100 }[q.rule]();
    if (typeof x === 'string') assert.equal(ans, x, id); else assert.ok(Math.abs(parseInt(ans, 10) - x) < 1e-9, id + ' ' + ans + ' ' + x);
  });
});

test('Rules: the decision is replayed from the French text', () => {
  each('con', (q, id) => {
    const cell = (n) => (new RegExp('<th>' + n + '</th><td>([^<]*)').exec(q.table[1]) || [])[1], dip = ['Baccalauréat', 'Diplôme de technicien', 'Licence'], int = (s) => parseInt(s, 10) || 0;
    let d = 'Accepté';
    for (const li of [...q.table[1].matchAll(/<li>(.*?)<\/li>/g)].map((m) => m[1])) {
      const n = (li.match(/\d+/g) || []).map(Number), out = /refusé/.test(li) ? 'Refusé' : /incomplet/.test(li) ? 'Dossier incomplet' : /attente/.test(li) ? 'Liste d’attente' : 'Accepté';
      const hit = /âge/.test(li) ? int(cell('Âge')) > (n.length > 1 && cell('Fonctionnaire') === 'Oui' ? n[1] : n[0]) : /inférieur à «/.test(li) ? dip.indexOf(cell('Diplôme')) < dip.indexOf(/« (.*?) »/.exec(li)[1]) : /carte/.test(li) ? cell('Copie de la carte nationale') === 'Absente' : /expérience/.test(li) ? int(cell('Expérience')) < n[0] : true;
      if (hit) { d = out; break; }
    }
    assert.equal(q.o[q.a][1], d, id);
  });
});

test('The daily series changes every day, has 1 question of each type and no repeats', () => {
  const seen = new Set();
  for (let i = 0; i < 400; i++) {
    const day = new Date(Date.UTC(2026, 11, 30 + i)).toISOString().slice(0, 10), l = C.daily(day);
    assert.equal(l.length, 12);
    for (const { k } of C.TYPES) assert.equal(l.filter((q) => q.type === k).length, 1, day);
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
    const l = C.training(k, lv, 'dup' + i).map((q) => C.stem(q, 0) + (q.pairs || '') + (q.memo || q.rule === 'odd' ? q.o.join() : ''));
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
    const redo = await (await fetch(base + '/fr/tests-psychotechniques/a-refaire')).text();
    assert.match(redo, /noindex/); assert.match(redo, /data-kind="redo"/); assert.ok(!map.includes('a-refaire'));
    for (const bad of ['x', 'constructor', '__proto__']) assert.equal((await fetch(base + '/tests-psychotechniques/' + bad)).status, 404, bad);
    for (const s of ['البسيكوتقنية', 'السيكوتقني', 'tests psychotechniques']) assert.match(s, P.MENTION);
  } finally { await new Promise((r) => server.close(r)); }
});
