/* أنواع إضافية من التمارين: الدومينو، التصور الفضائي، العلاقات بين الكلمات، الذاكرة، قراءة الجداول، تطبيق القواعد.
 * كيتزادو على psy-core.js (خاصو يتحمل قبل). نفس القاعدة: سؤال بجوابين ممكنين كيترمى.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./psy-core'));
  else if (root.PsyCore) factory(root.PsyCore);
})(typeof self !== 'undefined' ? self : this, function (C) {
  'use strict';
  var T = C._, ltr = T.ltr, both = T.both, uniq = T.uniq, choices = T.choices, MAKE = T.MAKE;
  var mod7 = function (n) { return ((n % 7) + 7) % 7; };
  var range = function (n) { var o = []; for (var i = 0; i < n; i++) o.push(i); return o; };
  var sign = function (n) { return (n < 0 ? '−' : '+') + Math.abs(n); };

  /* ---------- الدومينو: كل نصف من 0 إلى 6، ومن بعد 6 كترجع 0 ---------- */
  var PIPS = { 0: [], 1: [[0, 0]], 2: [[-6, -6], [6, 6]], 3: [[-6, -6], [0, 0], [6, 6]], 4: [[-6, -6], [6, 6], [-6, 6], [6, -6]], 5: [[-6, -6], [6, 6], [-6, 6], [6, -6], [0, 0]], 6: [[-6, -7], [6, 7], [-6, 7], [6, -7], [-6, 0], [6, 0]] };
  function domSvg(d) {
    var half = function (n, y) { return PIPS[n].map(function (p) { return '<circle cx="' + p[0] + '" cy="' + (p[1] + y) + '" r="2.5"/>'; }).join(''); };
    return '<svg class="pdm" viewBox="-15 -28 30 56" role="img" aria-label="' + d[0] + ' / ' + d[1] + '"><rect x="-13" y="-26" width="26" height="52" rx="5"/><path d="M-9 0H9"/>' + half(d[0], -13) + half(d[1], 13) + '</svg>';
  }
  // كل القواعد الممكنة لنصف واحد (بحساب 7)
  function solveHalf(s) {
    var n = s.length, out = [], i, L = s[n - 1], d = [];
    for (i = 1; i < n; i++) d.push(mod7(s[i] - s[i - 1]));
    var all = function (f, from) { for (var j = from; j < d.length; j++) if (!f(j)) return false; return true; };
    if (all(function (j) { return d[j] === d[0]; }, 1)) out.push(mod7(L + d[0]));
    var e = mod7(d[1] - d[0]);
    if (all(function (j) { return mod7(d[j] - d[j - 1]) === e; }, 1)) out.push(mod7(L + d[d.length - 1] + e));
    if (all(function (j) { return d[j] === d[j - 2]; }, 2)) out.push(mod7(L + d[d.length - 2])); // خطوتان بالتناوب
    if (n >= 6) { // متتاليتان متداخلتان
      var A = s.filter(function (v, z) { return z % 2 === n % 2; }), B = s.filter(function (v, z) { return z % 2 !== n % 2; });
      var ar = function (x) { return x.every(function (v, z) { return !z || mod7(v - x[z - 1]) === mod7(x[1] - x[0]); }); };
      if (ar(A) && ar(B)) out.push(mod7(A[A.length - 1] + A[1] - A[0]));
    }
    return uniq(out);
  }
  function solveGrid(v) { // 3×3: السطور ثم الأعمدة. القواعد: ثبات، خطوة، مجموع، فرق، ثلاث قيم موزعة
    var out = [];
    [[0, 1, 2, 3, 4, 5, 6, 7], [0, 3, 6, 1, 4, 7, 2, 5]].forEach(function (ix) {
      var g = ix.map(function (i) { return v[i]; }), R = [g.slice(0, 3), g.slice(3, 6)], x = g[6], y = g[7];
      var k = mod7(R[0][1] - R[0][0]);
      if (R.every(function (r) { return mod7(r[1] - r[0]) === k && mod7(r[2] - r[1]) === k; }) && mod7(y - x) === k) out.push(mod7(y + k));
      // خطوة تختلف من سطر إلى آخر
      if (R.every(function (r) { return mod7(r[1] - r[0]) === mod7(r[2] - r[1]); })) out.push(mod7(2 * y - x));
      if (R.every(function (r) { return mod7(r[0] + r[1]) === r[2]; })) out.push(mod7(x + y));
      if (R.every(function (r) { return mod7(r[0] - r[1]) === r[2]; })) out.push(mod7(x - y));
      if (R.every(function (r) { return mod7(r[1] - r[0]) === r[2]; })) out.push(mod7(y - x));
      if (uniq(R[0]).length === 3 && uniq(R[1]).length === 3 && R[1].every(function (z) { return R[0].indexOf(z) >= 0; }) && x !== y && R[0].indexOf(x) >= 0 && R[0].indexOf(y) >= 0) out.push(R[0].filter(function (z) { return z !== x && z !== y; })[0]);
    });
    return uniq(out);
  }
  var HALF = [['النصف الأعلى', 'Moitié du haut'], ['النصف الأسفل', 'Moitié du bas']];
  var LOOP = ['بعد 6 نعود إلى 0.', 'Après 6, on revient à 0.'];
  function domAnswers(r, X, extra) {
    var w = [[X[1], X[0]], [mod7(X[0] + 1), X[1]], [X[0], mod7(X[1] + 1)], [mod7(X[0] - 1), X[1]], [X[0], mod7(X[1] - 1)]].concat(extra).map(function (d) { return d.join('/'); });
    return choices(r, X.join('/'), r.mix(w), 5);
  }
  MAKE.dom = function (r, lv) {
    var h, s = [], X = [], why = [[], []], rule = [], grid = lv === 3 && r() < 0.5, n = lv === 3 ? 7 : 5, i;
    for (h = 0; h < 2; h++) (function () {
      var v = [], w, k, a = r.int(0, 6), e, z;
      if (grid) {
        k = r.pick(['step', 'sum', 'sum', 'diff']);
        if (k === 'step') { e = r.int(1, 3); z = r.mix(range(7)); for (i = 0; i < 9; i++) v.push(mod7(z[Math.floor(i / 3)] + e * (i % 3))); w = ['في كل سطر: ' + ltr('+' + e) + ' من قطعة إلى أخرى', 'sur chaque ligne, ' + ltr('+' + e) + ' d’un domino au suivant']; }
        else for (i = 0; i < 3; i++) { z = [r.int(0, 6), r.int(0, 6)]; v.push(z[0], z[1], mod7(k === 'sum' ? z[0] + z[1] : z[0] - z[1])); }
        if (k === 'sum') w = ['القطعة الثالثة = الأولى + الثانية', 'troisième domino = premier + deuxième'];
        if (k === 'diff') w = ['القطعة الثالثة = الأولى − الثانية', 'troisième domino = premier − deuxième'];
        X.push(v.pop()); z = solveGrid(v);
      } else {
        k = r.pick(lv === 1 ? ['step', 'step', 'same'] : lv === 2 ? ['step', 'acc', 'step'] : ['two', 'acc', 'step']);
        e = k === 'same' ? 0 : r.pick([1, 2, 3, -1, -2, -3]);
        if (k === 'two') { var e2 = r.pick([1, 2, -1, -2]), b = r.int(0, 6); for (i = 0; i <= n; i++) v.push(mod7(i % 2 ? b + e2 * (i - 1) / 2 : a + e * i / 2)); w = ['قاعدتان بالتناوب: القطع ذات الترتيب الفردي ' + ltr(sign(e)) + '، وذات الترتيب الزوجي ' + ltr(sign(e2)), 'un domino sur deux : rangs impairs ' + ltr(sign(e)) + ', rangs pairs ' + ltr(sign(e2))]; }
        else if (k === 'acc') { var f = r.int(0, 2); z = a; for (i = 0; i <= n; i++) { v.push(mod7(z)); z += f + i; } w = ['الخطوة تكبر بواحد كل مرة: ' + ltr(range(n).map(function (q) { return '+' + (f + q); }).join('  ')), 'le pas augmente de un à chaque fois : ' + ltr(range(n).map(function (q) { return '+' + (f + q); }).join('  '))]; }
        else { for (i = 0; i <= n; i++) v.push(mod7(a + e * i)); w = e ? [ltr(sign(e)) + ' في كل مرة', ltr(sign(e)) + ' à chaque fois'] : ['لا يتغير', 'ne change pas']; }
        X.push(v.pop()); z = solveHalf(v);
      }
      s.push(v); rule.push(k); why[0].push(HALF[h][0] + ': ' + w[0]); why[1].push(HALF[h][1] + ' : ' + w[1]);
      if (z.length !== 1 || z[0] !== X[h]) s.bad = true;
    })();
    if (s.bad || rule.join() === 'same,same') return null;
    var tiles = s[0].map(function (v, q) { return [v, s[1][q]]; });
    if (uniq(tiles.map(String)).length < 3) return null;
    if (lv === 1 && tiles.concat([X]).some(function (t, q, l) { return q && (Math.abs(t[0] - l[q - 1][0]) > 3 || Math.abs(t[1] - l[q - 1][1]) > 3); })) return null; // السهل: بلا دوران
    var c = domAnswers(r, X, [[mod7(X[0] + 1), mod7(X[1] - 1)], tiles[tiles.length - 1]]);
    if (!c) return null;
    var vals = c.o.map(function (o) { return o.split('/').map(Number); });
    return { rule: grid ? 'grid' : rule.slice().sort().join('+'), dom: tiles, wide: !grid, q: ['ما قطعة الدومينو الناقصة؟', 'Quel domino complète la suite ?'], pic: true, o: vals.map(function (d) { return both(domSvg(d)); }), a: c.a, key: X.join('/'), vals: c.o,
      why: [0, 1].map(function (l) { return why[l].join('. ') + '. ' + LOOP[l] + ' ' + (l ? 'Réponse : ' : 'الجواب: ') + ltr(X.join(' / ')) + '.'; }) };
  };

  /* ---------- التصور الفضائي ---------- */
  var norm = function (p) { var x = Math.min.apply(null, p.map(function (c) { return c[0]; })), y = Math.min.apply(null, p.map(function (c) { return c[1]; })); return p.map(function (c) { return [c[0] - x, c[1] - y]; }).sort(function (a, b) { return a[1] - b[1] || a[0] - b[0]; }); };
  var turn = function (p, n) { for (; n > 0; n--) p = p.map(function (c) { return [-c[1], c[0]]; }); return norm(p); };
  var flip = function (p) { return norm(p.map(function (c) { return [-c[0], c[1]]; })); };
  var turns = function (p) { return [0, 1, 2, 3].map(function (n) { return turn(p, n).join(';'); }); };
  function blob(r, n) { var p = [[0, 0]], has = { '0,0': 1 }; while (p.length < n) { var c = r.pick(p), d = r.pick([[1, 0], [-1, 0], [0, 1], [0, -1]]), q = [c[0] + d[0], c[1] + d[1]]; if (!has[q]) { has[q] = 1; p.push(q); } } return norm(p); }
  function shapeSvg(p) {
    var w = Math.max.apply(null, p.map(function (c) { return c[0]; })) + 1, h = Math.max.apply(null, p.map(function (c) { return c[1]; })) + 1, S = 5;
    return '<svg class="pc psh" viewBox="' + [(w - S) / 2 - 0.1, (h - S) / 2 - 0.1, S + 0.2, S + 0.2].map(function (v) { return Math.round(v * 100) / 100; }).join(' ') + '" aria-hidden="true">' + p.map(function (c) { return '<rect x="' + c[0] + '" y="' + c[1] + '" width="1" height="1"/>'; }).join('') + '</svg>';
  }
  function rotation(r, lv) {
    var n = lv + 3, p = blob(r, n), t = turns(p), dim = function (q) { return Math.max.apply(null, q.map(function (c) { return Math.max(c[0], c[1]); })) < 5; };
    if (uniq(t).length < 4 || t.indexOf(flip(p).join(';')) >= 0 || !dim(p)) return null;
    var k = r.pick(lv === 1 ? [1, 3] : [1, 2, 3]), X = turn(p, k), wrong = [], ids = [X.join(';')], i;
    var add = function (q) { var s = q.join(';'); if (t.indexOf(s) < 0 && ids.indexOf(s) < 0 && dim(q)) { ids.push(s); wrong.push(q); } };
    for (i = 0; i < (lv === 1 ? 1 : lv === 2 ? 2 : 3); i++) add(turn(flip(p), r.int(0, 3)));
    for (i = 0; i < 60 && wrong.length < 3; i++) { // نحركو مربع واحد
      var q = p.slice(); q.splice(r.int(0, n - 1), 1); var c = r.pick(q), d = r.pick([[1, 0], [-1, 0], [0, 1], [0, -1]]), z = [c[0] + d[0], c[1] + d[1]];
      if (q.some(function (x) { return x[0] === z[0] && x[1] === z[1]; })) continue;
      q.push(z); if (joined(q)) add(turn(norm(q), r.int(0, 3)));
    }
    if (wrong.length < 3) return null;
    var o = r.mix([X].concat(wrong.slice(0, 3)));
    var deg = k === 2 ? ltr('180°') : ltr('90°');
    return { rule: 'rot', shape: p, opts: o, pic: true, q: ['أي شكل هو نفس الشكل بعد تدويره فقط؟', 'Quelle figure est la même, simplement tournée ?'], fig: shapeSvg(p), o: o.map(function (s) { return both(shapeSvg(s)); }), a: o.indexOf(X),
      why: ['الجواب هو الشكل نفسه بعد دوران بـ ' + deg + (k === 1 ? ' مع عقارب الساعة' : k === 3 ? ' عكس عقارب الساعة' : '') + '. الأشكال الأخرى مقلوبة كما في المرآة، أو تغير فيها مكان مربع.', 'C’est la même figure après une rotation de ' + deg + (k === 1 ? ' dans le sens des aiguilles d’une montre' : k === 3 ? ' dans le sens inverse des aiguilles d’une montre' : '') + '. Les autres sont inversées comme dans un miroir ou ont un carré déplacé.'] };
  }
  function joined(p) { var seen = { 0: 1 }, todo = [0]; while (todo.length) { var a = p[todo.pop()]; p.forEach(function (b, i) { if (!seen[i] && Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) === 1) { seen[i] = 1; todo.push(i); } }); } return Object.keys(seen).length === p.length; }
  // طي المكعب: كندحرجو مكعب فوق المنشور، وكل مربع كياخد الوجه اللي نزل عليه. الوجهان المتقابلان: 0-1، 2-3، 4-5
  function fold(p) {
    var at = {}, face = {}; p.forEach(function (c, i) { at[c] = i; });
    var go = function (c, f) { // f = [تحت، فوق، شمال، جنوب، غرب، شرق]
      face[at[c]] = f[0];
      [[[0, -1], [f[2], f[3], f[1], f[0], f[4], f[5]]], [[0, 1], [f[3], f[2], f[0], f[1], f[4], f[5]]], [[-1, 0], [f[4], f[5], f[2], f[3], f[1], f[0]]], [[1, 0], [f[5], f[4], f[2], f[3], f[0], f[1]]]].forEach(function (m) {
        var q = [c[0] + m[0][0], c[1] + m[0][1]]; if (at[q] !== undefined && face[at[q]] === undefined) go(q, m[1]);
      });
    };
    go(p[0], [0, 1, 2, 3, 4, 5]);
    var l = p.map(function (c, i) { return face[i]; });
    return uniq(l).length === 6 ? l : null;
  }
  function net(r) {
    for (var p, f = null, t = 0; !f && t < 40; t++) { p = blob(r, 6); f = fold(p); }
    if (!f || Math.max.apply(null, p.map(function (c) { return Math.max(c[0], c[1]); })) > 4) return null;
    var N = r.mix(['A', 'B', 'C', 'D', 'E', 'F']), i = r.int(0, 5), j = f.indexOf(f[i] ^ 1);
    if (Math.abs(p[i][0] - p[j][0]) + Math.abs(p[i][1] - p[j][1]) < 2) return null;
    var w = Math.max.apply(null, p.map(function (c) { return c[0]; })) + 1, h = Math.max.apply(null, p.map(function (c) { return c[1]; })) + 1;
    var svg = '<svg class="pnet" viewBox="-0.1 -0.1 ' + (w + 0.2) + ' ' + (h + 0.2) + '" style="width:' + w * 48 + 'px" role="img" aria-label="' + N.join(' ') + '">' + p.map(function (c, z) { return '<rect x="' + c[0] + '" y="' + c[1] + '" width="1" height="1"/><text x="' + (c[0] + 0.5) + '" y="' + (c[1] + 0.68) + '">' + N[z] + '</text>'; }).join('') + '</svg>';
    var c = choices(r, N[j], r.mix(N.filter(function (x) { return x !== N[i]; })), 5), line = p[i][0] === p[j][0] || p[i][1] === p[j][1];
    return { rule: 'net', net: p, names: N, ask: N[i], fig: svg, q: ['نطوي هذا الشكل لنصنع مكعبا. أي وجه يكون مقابل الوجه ' + ltr(N[i]) + '؟', 'On plie ce patron pour former un cube. Quelle face est opposée à la face ' + ltr(N[i]) + ' ?'], o: c.o.map(both), a: c.a, key: N[j], vals: c.o,
      why: ['في المكعب، وجهان بينهما مربع واحد على خط مستقيم يكونان متقابلين. ' + (line ? 'هذه حالة ' : 'تتبع الطي مربعا بعد مربع: مقابل ') + ltr(N[i]) + (line ? ' و' : ' هو ') + ltr(N[j]) + '.', 'Sur un cube, deux faces séparées par un seul carré en ligne droite sont opposées. ' + (line ? 'C’est le cas de ' : 'En pliant carré par carré, la face opposée à ') + ltr(N[i]) + (line ? ' et ' : ' est ') + ltr(N[j]) + '.'] };
  }
  function stack(r, lv) { // الارتفاع ما كيزيدش جهة اللي كيشوف: كل عمود كيبان
    var n = lv === 1 ? 2 : 3, H = [], x, y, sum = 0, top = lv === 3 ? 4 : 3;
    for (y = 0; y < n; y++) { H.push([]); for (x = 0; x < n; x++) { var m = Math.min(x ? H[y][x - 1] : top, y ? H[y - 1][x] : top); H[y].push(r.int(Math.max(x + y < 2 ? 1 : 0, m - 2), m)); sum += H[y][x]; } }
    if (sum < 4 || uniq([].concat.apply([], H)).length < 2) return null;
    var g = '', P = function (a, b, c) { return [Math.round((a - b) * 8.66 * 10) / 10, Math.round(((a + b) * 5 - c * 10) * 10) / 10]; }, F = function (cls, l) { return '<polygon class="' + cls + '" points="' + l.map(function (q) { return P(q[0], q[1], q[2]).join(','); }).join(' ') + '"/>'; };
    for (y = 0; y < n; y++) for (x = 0; x < n; x++) for (var z = 0; z < H[y][x]; z++) g += F('c1', [[x, y, z + 1], [x + 1, y, z + 1], [x + 1, y + 1, z + 1], [x, y + 1, z + 1]]) + F('c2', [[x, y + 1, z + 1], [x + 1, y + 1, z + 1], [x + 1, y + 1, z], [x, y + 1, z]]) + F('c3', [[x + 1, y, z + 1], [x + 1, y + 1, z + 1], [x + 1, y + 1, z], [x + 1, y, z]]);
    var c = choices(r, sum, r.mix([sum + 1, sum - 1, sum + 2, sum - 2, sum + 3]), 5), t = H[0][0];
    var rows = H.map(function (l) { return l.reduce(function (a, b) { return a + b; }, 0); }).filter(Boolean).join(' + ') + ' = ' + sum;
    return { rule: 'cubes', heights: H, fig: '<svg class="pcu" viewBox="' + [-n * 8.66 - 1, -t * 10 - 1, n * 17.32 + 2, n * 10 + t * 10 + 2].join(' ') + '" style="width:' + (n === 2 ? 170 : 230) + 'px" aria-hidden="true">' + g + '</svg>',
      q: ['كم عدد المكعبات؟ كل مكعب موضوع على الأرض أو فوق مكعب آخر، ولا يوجد عمود مخفي.', 'Combien y a-t-il de cubes ? Chaque cube repose sur le sol ou sur un autre cube, et aucune colonne n’est cachée.'], o: c.o.map(function (v) { return both(ltr(v)); }), a: c.a, key: sum, vals: c.o,
      why: ['احسب المكعبات صفا بصف من الخلف إلى الأمام، ولا تنس المكعبات التي تحمل ما فوقها: ' + ltr(rows), 'Comptez rangée par rangée, du fond vers l’avant, sans oublier les cubes qui portent ceux du dessus : ' + ltr(rows)] };
  }
  MAKE.spa = function (r, lv) { return r.pick([[rotation, rotation, stack], [rotation, net, stack], [rotation, net, stack]][lv - 1])(r, lv); };

  /* ---------- العلاقات بين الكلمات. كل كلمة مراجعة باليد باللغتين ---------- */
  // [أ، ب، ثلاث كلمات قريبة من أ لكن ليست بنفس العلاقة]. الفرنسية بعد |
  var REL = [
    { lv: 1, n: ['المهنة ومكان العمل', 'le métier et son lieu de travail'], l: ['طبيب|médecin:مستشفى|hôpital:مريض|patient:دواء|médicament:وصفة|ordonnance', 'أستاذ|professeur:مدرسة|école:تلميذ|élève:درس|leçon:كتاب|livre', 'قاض|juge:محكمة|tribunal:قانون|loi:محام|avocat:حكم|jugement', 'فلاح|agriculteur:حقل|champ:قمح|blé:جرار|tracteur:محراث|charrue', 'ميكانيكي|mécanicien:ورشة|atelier:محرك|moteur:سيارة|voiture:زيت|huile'] },
    { lv: 1, n: ['البلد وعاصمته', 'le pays et sa capitale'], l: ['المغرب|Maroc:الرباط|Rabat:الدار البيضاء|Casablanca:مراكش|Marrakech:فاس|Fès', 'فرنسا|France:باريس|Paris:ليون|Lyon:مارسيليا|Marseille:نيس|Nice', 'إسبانيا|Espagne:مدريد|Madrid:برشلونة|Barcelone:إشبيلية|Séville:بلنسية|Valence', 'مصر|Égypte:القاهرة|Le Caire:الإسكندرية|Alexandrie:الأقصر|Louxor:أسوان|Assouan', 'إيطاليا|Italie:روما|Rome:ميلانو|Milan:نابولي|Naples:تورينو|Turin', 'ألمانيا|Allemagne:برلين|Berlin:ميونيخ|Munich:هامبورغ|Hambourg:فرانكفورت|Francfort', 'تركيا|Turquie:أنقرة|Ankara:إسطنبول|Istanbul:إزمير|Izmir:أنطاليا|Antalya', 'البرتغال|Portugal:لشبونة|Lisbonne:بورتو|Porto:براغا|Braga:فارو|Faro'] },
    { lv: 1, n: ['صغير الحيوان وأمه أو أبوه', 'le petit et l’animal adulte'], l: ['عجل|veau:بقرة|vache:حليب|lait:مزرعة|ferme:عشب|herbe', 'جرو|chiot:كلب|chien:قط|chat:عظم|os:حراسة|garde', 'شبل|lionceau:أسد|lion:نمر|tigre:لبدة|crinière:غابة|forêt', 'مهر|poulain:حصان|cheval:فارس|cavalier:سباق|course:حمار|âne', 'كتكوت|poussin:دجاجة|poule:بيضة|œuf:حبوب|grains:ريش|plumes', 'حمل|agneau:نعجة|brebis:صوف|laine:راع|berger:ذئب|loup'] },
    { lv: 2, n: ['المهنة وأداتها', 'le métier et son outil'], l: ['نجار|menuisier:منشار|scie:خشب|bois:طاولة|table:ورشة|atelier', 'كاتب|écrivain:قلم|stylo:رواية|roman:قارئ|lecteur:مكتبة|bibliothèque', 'رسام|peintre:فرشاة|pinceau:لوحة|tableau:لون|couleur:معرض|exposition', 'خياط|couturier:إبرة|aiguille:قماش|tissu:قميص|chemise:زبون|client', 'حلاق|coiffeur:مقص|ciseaux:شعر|cheveux:صالون|salon:زبون|client', 'مصور|photographe:آلة تصوير|appareil photo:صورة|photo:معرض|exposition:ضوء|lumière'] },
    { lv: 2, n: ['الشيء والمادة التي يصنع منها', 'l’objet et sa matière'], l: ['خبز|pain:دقيق|farine:خباز|boulanger:سكين|couteau:فطور|petit-déjeuner', 'طاولة|table:خشب|bois:نجار|menuisier:كرسي|chaise:مطبخ|cuisine', 'قميص|chemise:قماش|tissu:خياط|couturier:خزانة|armoire:سروال|pantalon', 'إطار|pneu:مطاط|caoutchouc:سيارة|voiture:طريق|route:ميكانيكي|mécanicien', 'كتاب|livre:ورق|papier:قارئ|lecteur:مكتبة|bibliothèque:كاتب|écrivain', 'جبن|fromage:حليب|lait:ثلاجة|réfrigérateur:سكين|couteau:خبز|pain'] },
    { lv: 2, n: ['الجزء والكل', 'la partie et le tout'], l: ['إصبع|doigt:يد|main:خاتم|bague:ظفر|ongle:قفاز|gant', 'صفحة|page:كتاب|livre:قلم|stylo:قارئ|lecteur:سطر|ligne', 'عجلة|roue:سيارة|voiture:طريق|route:مطاط|caoutchouc:سائق|conducteur', 'غرفة|chambre:منزل|maison:سرير|lit:باب|porte:نوم|sommeil', 'غصن|branche:شجرة|arbre:عصفور|oiseau:ريح|vent:ورقة|feuille', 'دقيقة|minute:ساعة|heure:ثانية|seconde:موعد|rendez-vous:تأخر|retard'] },
    { lv: 3, n: ['الكمية ووحدة قياسها', 'la grandeur et son unité'], l: ['الوزن|poids:كيلوغرام|kilogramme:ميزان|balance:ثقيل|lourd:كيس|sac', 'الطول|longueur:متر|mètre:مسطرة|règle:طريق|route:قصير|court', 'الزمن|temps:ثانية|seconde:رزنامة|calendrier:تأخر|retard:قديم|ancien', 'الحرارة|température:درجة|degré:ميزان الحرارة|thermomètre:صيف|été:نار|feu', 'الحجم|volume:لتر|litre:قنينة|bouteille:ماء|eau:كبير|grand'] },
    { lv: 3, n: ['الكمية وأداة قياسها', 'la grandeur et l’instrument qui la mesure'], l: ['الوزن|poids:ميزان|balance:كيلوغرام|kilogramme:ثقيل|lourd:كيس|sac', 'الطول|longueur:مسطرة|règle:متر|mètre:طريق|route:قصير|court', 'الزمن|temps:ساعة يد|montre:ثانية|seconde:تأخر|retard:قديم|ancien', 'الحرارة|température:ميزان الحرارة|thermomètre:درجة|degré:صيف|été:نار|feu', 'السرعة|vitesse:عداد السيارة|compteur:سائق|conducteur:طريق|route:كيلومتر|kilomètre'] },
    { lv: 3, n: ['السبب والنتيجة', 'la cause et l’effet'], l: ['المطر|pluie:الفيضان|inondation:الغيم|nuage:المظلة|parapluie:الشتاء|hiver', 'النار|feu:الدخان|fumée:الخشب|bois:الماء|eau:الإطفائي|pompier', 'التدريب|entraînement:التقدم|progrès:الملعب|stade:المدرب|entraîneur:الحذاء|chaussure', 'الجفاف|sécheresse:نقص الماء|manque d’eau:الشمس|soleil:الصحراء|désert:البئر|puits'] }
  ].map(function (g) { return { lv: g.lv, n: g.n, l: g.l.map(function (s) { return s.split(':').map(function (w) { return w.split('|'); }); }) }; });
  var W = function (s) { return s.split(' ').map(function (w) { return w.replace(/_/g, ' ').split('|'); }); };
  var GROUPS = {
    fruit: [['فواكه', 'des fruits'], W('تفاح|pomme برتقال|orange موز|banane عنب|raisin إجاص|poire تين|figue')],
    veg: [['خضر', 'des légumes'], W('جزر|carotte بصل|oignon بطاطس|pomme_de_terre ملفوف|chou لفت|navet سبانخ|épinard')],
    beast: [['ثدييات', 'des mammifères'], W('أسد|lion حصان|cheval بقرة|vache كلب|chien فيل|éléphant جمل|chameau')],
    bird: [['طيور', 'des oiseaux'], W('نسر|aigle حمامة|pigeon بومة|hibou نورس|mouette لقلق|cigogne غراب|corbeau')],
    metal: [['معادن', 'des métaux'], W('حديد|fer نحاس|cuivre ذهب|or فضة|argent ألومنيوم|aluminium رصاص|plomb')],
    home: [['أثاث', 'des meubles'], W('كرسي|chaise طاولة|table سرير|lit خزانة|armoire أريكة|canapé')],
    read: [['منشورات للقراءة', 'des publications à lire'], W('كتاب|livre جريدة|journal مجلة|revue رواية|roman قاموس|dictionnaire')],
    write: [['أدوات للكتابة أو الرسم', 'du matériel d’écriture'], W('قلم_حبر|stylo قلم_رصاص|crayon طباشير|craie قلم_تلوين|feutre')],
    road: [['وسائل نقل برية', 'des véhicules routiers'], W('سيارة|voiture حافلة|autobus شاحنة|camion دراجة_نارية|moto سيارة_أجرة|taxi')],
    sea: [['وسائل نقل بحرية', 'des bateaux'], W('سفينة|navire قارب|barque يخت|yacht عبارة|ferry')],
    care: [['مهن صحية', 'des métiers de la santé'], W('طبيب|médecin ممرض|infirmier صيدلي|pharmacien جراح|chirurgien')],
    craft: [['حرف يدوية', 'des métiers manuels'], W('نجار|menuisier حداد|forgeron خياط|couturier بناء|maçon سباك|plombier')],
    organ: [['أعضاء داخلية في الجسم', 'des organes internes'], W('قلب|cœur كبد|foie رئة|poumon كلية|rein معدة|estomac')],
    limb: [['أعضاء خارجية في الجسم', 'des parties externes du corps'], W('يد|main قدم|pied أذن|oreille أنف|nez ركبة|genou')],
    coast: [['مدن مغربية ساحلية', 'des villes côtières du Maroc'], W('طنجة|Tanger أكادير|Agadir الصويرة|Essaouira آسفي|Safi الجديدة|El_Jadida')],
    inland: [['مدن مغربية داخلية', 'des villes marocaines de l’intérieur'], W('فاس|Fès مراكش|Marrakech مكناس|Meknès بني_ملال|Béni_Mellal خنيفرة|Khénifra')],
    flat: [['أشكال مسطحة', 'des figures planes'], W('مثلث|triangle مربع|carré مستطيل|rectangle معين|losange خماسي|pentagone')],
    solid: [['مجسمات', 'des solides'], W('مكعب|cube أسطوانة|cylindre مخروط|cône هرم|pyramide موشور|prisme')],
    string: [['آلات وترية', 'des instruments à cordes'], W('عود|luth كمان|violon قيثارة|guitare تشيلو|violoncelle')],
    wind: [['آلات نفخ', 'des instruments à vent'], W('ناي|flûte بوق|trompette ساكسوفون|saxophone كلارينيت|clarinette')],
    planet: [['كواكب', 'des planètes'], W('المريخ|Mars زحل|Saturne المشتري|Jupiter الزهرة|Vénus عطارد|Mercure')],
    sky: [['أجرام ليست كواكب', 'des astres qui ne sont pas des planètes'], W('الشمس|Soleil القمر|Lune')]
  };
  // [المجموعة، مجموعة الدخيل]
  var ODD = { 1: ['fruit beast', 'beast fruit', 'metal home', 'home metal', 'read write', 'bird fruit', 'road organ', 'organ road', 'craft veg', 'veg craft'], 2: ['fruit veg', 'veg fruit', 'beast bird', 'bird beast', 'road sea', 'sea road', 'care craft', 'craft care'], 3: ['organ limb', 'limb organ', 'coast inland', 'inland coast', 'flat solid', 'solid flat', 'string wind', 'wind string', 'planet sky'] };
  // كلمة، مرادف، ضد. g: كلمات قريبة من بعضها ما كيتخلطوش فنفس السؤال
  var LEX = [
    'شجاع جريء جبان 1;كريم سخي بخيل 2;غني ثري فقير 2;حزين كئيب سعيد 3;واضح جلي غامض 4;قديم عتيق حديث 5;صعب عسير سهل 6;كثير وفير قليل 2;واسع فسيح ضيق 7;قوي متين ضعيف 1;نافع مفيد ضار 8;هادئ ساكن صاخب 9;ذكي فطن غبي 10;سريع عاجل بطيء 11',
    'courageux brave lâche 1;riche fortuné pauvre 2;triste morose joyeux 3;clair limpide obscur 4;ancien vieux récent 5;difficile ardu facile 6;abondant copieux rare 2;vaste spacieux étroit 7;solide robuste fragile 1;utile profitable nuisible 8;calme paisible bruyant 9;intelligent futé sot 10;rapide véloce lent 11;content satisfait mécontent 3'
  ].map(function (s) { return s.split(';').map(function (x) { return x.split(' '); }); });

  function analogy(r, lv) {
    var G = r.pick(REL.filter(function (g) { return g.lv === lv; })), p = r.mix(G.l).slice(0, 2), A = p[0], B = p[1], o = r.mix(B.slice(1));
    return { rule: 'ana', link: [[A[0], A[1]], [B[0]]], q: ['ما الكلمة التي تكمل العلاقة نفسها؟', 'Quel mot complète la même relation ?'], o: o, a: o.indexOf(B[1]), key: B[1][1], vals: o.map(function (x) { return x[1]; }),
      why: ['العلاقة هنا: ' + G.n[0] + '. إذن: ' + B[0][0] + ' ← ' + B[1][0] + '.', 'La relation est : ' + G.n[1] + '. Donc : ' + B[0][1] + ' → ' + B[1][1] + '.'] };
  }
  function odd(r, lv) {
    var k = r.pick(ODD[lv]).split(' '), G = GROUPS[k[0]], O = GROUPS[k[1]], x = r.pick(O[1]), l = r.mix(G[1]).slice(0, 4), o = r.mix(l.concat([x]));
    return { rule: 'odd', q: ['ما الكلمة الدخيلة؟', 'Quel est l’intrus ?'], o: o, a: o.indexOf(x), key: x[1], vals: o.map(function (y) { return y[1]; }), groups: k,
      why: ['الكلمات الأخرى: ' + G[0][0] + '. أما «' + x[0] + '» فلا تنتمي إليها.', 'Les autres sont ' + G[0][1] + ' ; « ' + x[1] + ' » n’en fait pas partie.'] };
  }
  function lexical(r) {
    var anti = r() < 0.5, i = r.int(0, LEX[0].length - 1), pos = r.int(0, 3), out = [0, 1].map(function (l) {
      var T0 = LEX[l][i], X = T0[anti ? 2 : 1], w = r.mix(LEX[l].filter(function (y) { return y[3] !== T0[3]; })).slice(0, 2).map(function (y) { return y[anti ? 2 : 1]; }), o = r.mix(w.concat(T0[anti ? 1 : 2]));
      o.splice(pos, 0, X); return { w: T0, o: o };
    });
    var a = out[0].w, f = out[1].w;
    return { rule: anti ? 'ant' : 'syn', lex: [a, f], q: [(anti ? 'ما ضد كلمة «' : 'ما مرادف كلمة «') + a[0] + '»؟', (anti ? 'Quel est le contraire de « ' : 'Quel est le synonyme de « ') + f[0] + ' » ?'], o: out[0].o.map(function (x, z) { return [x, out[1].o[z]]; }), a: pos,
      why: ['«' + a[0] + '»: مرادفها «' + a[1] + '» وضدها «' + a[2] + '».', '« ' + f[0] + ' » : synonyme « ' + f[1] + ' », contraire « ' + f[2] + ' ».'] };
  }
  MAKE.ver = function (r, lv) { return r.pick([[analogy, odd, lexical], [analogy, odd, lexical], [analogy, analogy, odd]][lv - 1])(r, lv); };

  /* ---------- الذاكرة: كيبان شي حاجة بضع ثوان، ثم السؤال ---------- */
  MAKE.mem = function (r, lv) {
    var kind = r.pick(['digits', 'grid', 'list']), i, c;
    if (kind === 'digits') {
      var n = 3 + 2 * lv, s = ''; for (i = 0; i < n; i++) { var ch; do ch = String(r.int(0, 9)); while (s && ch === s.charAt(i - 1)); s += ch; }
      var w = []; for (i = 0; i < 12; i++) { var j = r.int(1, n - 2); w.push(r() < 0.5 ? s.slice(0, j) + s.charAt(j + 1) + s.charAt(j) + s.slice(j + 2) : s.slice(0, j) + (Number(s.charAt(j)) + r.int(1, 8)) % 10 + s.slice(j + 1)); }
      c = choices(r, s, w, 4); if (!c) return null;
      return { rule: 'digits', memo: both('<div class="pe" dir="ltr">' + s + '</div>'), sec: [4, 6, 8][lv - 1], q: ['ما العدد الذي ظهر؟', 'Quel nombre avez-vous vu ?'], o: c.o.map(function (v) { return both(ltr(v)); }), a: c.a, key: s, vals: c.o,
        why: ['العدد هو ' + ltr(s) + '. قسم الأرقام إلى مجموعات من رقمين أو ثلاثة لتحفظها بسهولة.', 'Le nombre était ' + ltr(s) + '. Regroupez les chiffres par deux ou trois pour les retenir.'] };
    }
    if (kind === 'grid') {
      var S = lv === 1 ? 3 : 4, k = [3, 4, 6][lv - 1], all = range(S * S), on = r.mix(all).slice(0, k), id = function (l) { return l.slice().sort(function (a, b) { return a - b; }).join('.'); }, wr = [];
      for (i = 0; i < 14; i++) { var m = on.slice(); m[r.int(0, k - 1)] = r.pick(all.filter(function (z) { return on.indexOf(z) < 0; })); wr.push(id(m)); }
      c = choices(r, id(on), wr, 4); if (!c) return null;
      var svg = function (d) { var l = d.split('.').map(Number); return '<svg class="pc pgr" viewBox="-0.1 -0.1 ' + (S + 0.2) + ' ' + (S + 0.2) + '" aria-hidden="true">' + all.map(function (z) { return '<rect' + (l.indexOf(z) >= 0 ? ' class="on"' : '') + ' x="' + z % S + '" y="' + Math.floor(z / S) + '" width="1" height="1"/>'; }).join('') + '</svg>'; };
      return { rule: 'grid', memo: both('<div class="pfig">' + svg(id(on)) + '</div>'), sec: [3, 4, 6][lv - 1], q: ['أي شبكة رأيت؟', 'Quelle grille avez-vous vue ?'], pic: true, o: c.o.map(function (d) { return both(svg(d)); }), a: c.a, key: id(on), vals: c.o,
        why: ['ابحث عن شكل تكونه الخانات الملونة (خط، زاوية، حرف) بدل حفظ كل خانة وحدها.', 'Cherchez une forme dans les cases colorées (ligne, angle, lettre) au lieu de retenir chaque case.'] };
    }
    var N = r.mix(T.NAMES).slice(0, lv + 2), V = []; while (V.length < N.length + 1) { var x = r.int(11, 98); if (V.indexOf(x) < 0) V.push(x); }
    var t = r.int(0, N.length - 1), o = r.mix(V).slice(); if (o.length > 5) { o = r.mix([V[t]].concat(o.filter(function (v) { return v !== V[t]; }).slice(0, 4))); }
    return { rule: 'list', memo: [0, 1].map(function (l) { return '<ul class="pg pml">' + N.map(function (p, z) { return '<li>' + p[l] + ' <b>' + ltr(V[z]) + '</b></li>'; }).join('') + '</ul>'; }), sec: 3 + 3 * lv, pairs2: N.map(function (p, z) { return [p[1], V[z]]; }),
      q: ['ما الرقم المكتوب أمام اسم ' + N[t][0] + '؟', 'Quel numéro était associé à ' + N[t][1] + ' ?'], o: o.map(function (v) { return both(ltr(v)); }), a: o.indexOf(V[t]), key: V[t], vals: o,
      why: [N[t][0] + ': ' + ltr(V[t]) + '. اربط كل اسم برقمه بصوت خافت، ثم أعد القائمة قبل أن تختفي.', N[t][1] + ' : ' + ltr(V[t]) + '. Associez chaque nom à son numéro à voix basse, puis répétez la liste avant qu’elle disparaisse.'] };
  };

  /* ---------- قراءة الجداول ---------- */
  var CITY = [['الرباط', 'Rabat'], ['فاس', 'Fès'], ['طنجة', 'Tanger'], ['أكادير', 'Agadir'], ['وجدة', 'Oujda'], ['مراكش', 'Marrakech']];
  MAKE.tab = function (r, lv) {
    var R = r.mix(CITY).slice(0, lv === 1 ? 3 : 4), Y = [2024, 2025, 2026], D = R.map(function () { return Y.map(function () { return r.int(4, 40) * 10; }); });
    var i = r.int(0, R.length - 1), j = r.int(0, 2), k = r.pick([['max', 'sum', 'diff'], ['avg', 'col', 'best', 'diff'], ['pct', 'share', 'best', 'avg']][lv - 1]), x, q, st, w = [], names = false;
    if (k === 'pct') { do { D[i][0] = r.int(4, 24) * 10; x = r.pick([5, 10, 15, 20, 25, 30, 40, 50, 60, 75, 100]); D[i][2] = D[i][0] * (100 + x) / 100; } while (D[i][2] % 10); }
    if (k === 'share') { do D.forEach(function (d) { d[j] = r.int(4, 24) * 10; }); while (D[i][j] * 100 % (5 * D.reduce(function (a, d) { return a + d[j]; }, 0))); }
    var add = function (l) { return l.reduce(function (a, b) { return a + b; }, 0); }, col = D.map(function (d) { return d[j]; }), row = D[i];
    if (k === 'max') { x = Math.max.apply(null, col); if (col.filter(function (v) { return v === x; }).length > 1) return null; i = col.indexOf(x); names = true; q = ['أي مدينة سجلت أكبر عدد من المترشحين سنة ' + ltr(Y[j]) + '؟', 'Quelle ville compte le plus de candidats en ' + Y[j] + ' ?']; st = x + ' > ' + col.filter(function (v) { return v !== x; }).join(', '); }
    if (k === 'sum') { x = add(row); q = ['ما مجموع المترشحين في ' + R[i][0] + ' خلال السنوات الثلاث؟', 'Quel est le total des candidats à ' + R[i][1] + ' sur les trois années ?']; st = row.join(' + ') + ' = ' + x; w = [add(col)]; }
    if (k === 'col') { x = add(col); q = ['ما مجموع المترشحين في كل المدن سنة ' + ltr(Y[j]) + '؟', 'Quel est le total des candidats, toutes villes réunies, en ' + Y[j] + ' ?']; st = col.join(' + ') + ' = ' + x; w = [add(row)]; }
    if (k === 'diff') { if (row[2] <= row[0]) return null; x = row[2] - row[0]; q = ['بكم زاد عدد المترشحين في ' + R[i][0] + ' بين ' + ltr(2024) + ' و' + ltr(2026) + '؟', 'De combien le nombre de candidats à ' + R[i][1] + ' a-t-il augmenté entre 2024 et 2026 ?']; st = row[2] + ' − ' + row[0] + ' = ' + x; w = [Math.abs(row[1] - row[0]), Math.abs(row[2] - row[1])]; }
    if (k === 'avg') { x = add(row) / 3; if (x % 1) return null; q = ['ما المعدل السنوي للمترشحين في ' + R[i][0] + '؟', 'Quelle est la moyenne annuelle des candidats à ' + R[i][1] + ' ?']; st = '(' + row.join(' + ') + ') ÷ 3 = ' + x; w = [row[1]]; }
    if (k === 'best') { var up = D.map(function (d) { return d[2] - d[0]; }); x = Math.max.apply(null, up); if (x <= 0 || up.filter(function (v) { return v === x; }).length > 1) return null; i = up.indexOf(x); names = true; q = ['أي مدينة عرفت أكبر زيادة في عدد المترشحين بين ' + ltr(2024) + ' و' + ltr(2026) + '؟', 'Quelle ville a connu la plus forte hausse (en nombre de candidats) entre 2024 et 2026 ?']; st = D[i][2] + ' − ' + D[i][0] + ' = ' + x; }
    if (k === 'pct') { x = (row[2] - row[0]) * 100 / row[0]; if (x % 5 || x <= 0 || x > 200) return null; q = ['ما نسبة الزيادة في عدد المترشحين في ' + R[i][0] + ' بين ' + ltr(2024) + ' و' + ltr(2026) + '؟', 'Quel est le pourcentage d’augmentation des candidats à ' + R[i][1] + ' entre 2024 et 2026 ?']; st = '(' + row[2] + ' − ' + row[0] + ') ÷ ' + row[0] + ' × 100 = ' + x + '%'; w = [Math.round((row[2] - row[0]) * 20 / row[2]) * 5]; }
    if (k === 'share') { x = col[i] * 100 / add(col); if (x % 5) return null; q = ['ما حصة ' + R[i][0] + ' من مجموع المترشحين سنة ' + ltr(Y[j]) + '؟', 'Quelle part du total des candidats de ' + Y[j] + ' revient à ' + R[i][1] + ' ?']; st = col[i] + ' ÷ ' + add(col) + ' × 100 = ' + x + '%'; }
    var c, o;
    if (names) { o = R.slice(); c = { a: i }; } else {
      var g = k === 'pct' || k === 'share' ? 5 : 10, u = g === 5 ? '%' : '';
      c = choices(r, x, w.concat(r.mix([x + g, x - g, x + 2 * g, x - 2 * g, x + 5 * g])).filter(function (v) { return v > 0; }), 5); if (!c) return null;
      o = c.o.map(function (v) { return both(ltr(v + u)); });
    }
    var tb = [0, 1].map(function (l) { return '<div class="ptb"><table><caption>' + (l ? 'Nombre de candidats (données d’exercice)' : 'عدد المترشحين (أرقام للتمرين فقط)') + '</caption><tr><th>' + (l ? 'Ville' : 'المدينة') + '</th>' + Y.map(function (y) { return '<th>' + y + '</th>'; }).join('') + '</tr>' + D.map(function (d, z) { return '<tr><th>' + R[z][l] + '</th>' + d.map(function (v) { return '<td>' + v + '</td>'; }).join('') + '</tr>'; }).join('') + '</table></div>'; });
    return { rule: k, table: tb, data: D, rows: R, at: [i, j], q: q, o: o, a: c.a, key: names ? R[i][1] : x, vals: names ? R.map(function (z) { return z[1]; }) : c.o, why: [(names ? R[i][0] + ': ' : 'الحساب: ') + ltr(st), (names ? R[i][1] + ' : ' : 'Calcul : ') + ltr(st)] };
  };

  /* ---------- تطبيق القواعد: ملف مترشح ولائحة قواعد بالترتيب ---------- */
  var DIP = [['باكالوريا', 'Baccalauréat'], ['دبلوم تقني', 'Diplôme de technicien'], ['إجازة', 'Licence']];
  var OUT = { no: ['مرفوض', 'Refusé'], miss: ['ملف ناقص', 'Dossier incomplet'], wait: ['لائحة الانتظار', 'Liste d’attente'], ok: ['مقبول', 'Accepté'] };
  MAKE.con = function (r, lv) {
    var age = r.pick([30, 35, 40, 45]), dip = r.int(1, 2), xp = r.int(2, 5), p = { age: r.int(age - 6, age + 4), dip: r.int(0, 2), cin: r() < 0.65, xp: r.int(0, 7), pub: r() < 0.5 }, bonus = 5;
    var rules = [
      { t: ['إذا كان السن أكبر من ' + ltr(age) + ' سنة: مرفوض', 'Si l’âge dépasse ' + age + ' ans : refusé'], f: function (q) { return q.age > age; }, out: 'no' },
      { t: ['إذا كانت الشهادة أقل من ' + DIP[dip][0] + ': مرفوض', 'Si le diplôme est inférieur à « ' + DIP[dip][1] + ' » : refusé'], f: function (q) { return q.dip < dip; }, out: 'no' },
      { t: ['إذا كانت نسخة البطاقة الوطنية غير موجودة: ملف ناقص', 'Si la copie de la carte nationale manque : dossier incomplet'], f: function (q) { return !q.cin; }, out: 'miss' }
    ];
    if (lv > 1) rules.push({ t: ['إذا كانت الخبرة أقل من ' + (xp === 2 ? 'سنتين' : ltr(xp) + ' سنوات') + ': لائحة الانتظار', 'Si l’expérience est inférieure à ' + xp + ' ans : liste d’attente'], f: function (q) { return q.xp < xp; }, out: 'wait' });
    if (lv === 3) {
      rules[0] = { t: ['إذا كان السن أكبر من ' + ltr(age) + ' سنة: مرفوض، إلا إذا كان المترشح موظفا، فالحد هو ' + ltr(age + bonus) + ' سنة', 'Si l’âge dépasse ' + age + ' ans : refusé, sauf si le candidat est fonctionnaire (limite : ' + (age + bonus) + ' ans)'], f: function (q) { return q.age > (q.pub ? age + bonus : age); }, out: 'no' };
      rules = r.mix(rules); p.age = r.int(age - 3, age + 7);
    }
    var hit = -1; rules.forEach(function (x, z) { if (hit < 0 && x.f(p)) hit = z; });
    var X = hit < 0 ? 'ok' : rules[hit].out, keys = lv > 1 ? ['ok', 'miss', 'wait', 'no'] : ['ok', 'miss', 'no'];
    if (X === 'no' && r() < 0.45) return null; // باش الأجوبة تكون متوازنة
    var list = rules.map(function (x) { return x.t; }).concat([['في الحالات الأخرى: مقبول', 'Dans tous les autres cas : accepté']]);
    var yrs = function (n) { return n === 0 ? 'لا شيء' : n === 1 ? 'سنة واحدة' : n === 2 ? 'سنتان' : ltr(n) + (n < 11 ? ' سنوات' : ' سنة'); };
    var card = [[['السن', 'Âge'], [ltr(p.age) + ' سنة', p.age + ' ans']], [['الشهادة', 'Diplôme'], DIP[p.dip]], [['نسخة البطاقة الوطنية', 'Copie de la carte nationale'], p.cin ? ['موجودة', 'Fournie'] : ['غير موجودة', 'Absente']]];
    if (lv > 1) card.push([['الخبرة', 'Expérience'], [yrs(p.xp), p.xp ? p.xp + (p.xp > 1 ? ' ans' : ' an') : 'Aucune']]);
    if (lv === 3) card.push([['موظف', 'Fonctionnaire'], p.pub ? ['نعم', 'Oui'] : ['لا', 'Non']]);
    var tb = [0, 1].map(function (l) { return '<ol class="pg prl">' + list.map(function (x) { return '<li>' + x[l] + '</li>'; }).join('') + '</ol><div class="ptb"><table><caption>' + (l ? 'Dossier du candidat' : 'ملف المترشح') + '</caption>' + card.map(function (x) { return '<tr><th>' + x[0][l] + '</th><td>' + x[1][l] + '</td></tr>'; }).join('') + '</table></div>'; });
    return { rule: 'r' + (hit < 0 ? 'ok' : X), table: tb, prof: p, lim: { age: age, dip: dip, xp: xp }, order: rules.map(function (x) { return x.t[1]; }), q: ['طبق القواعد بالترتيب وتوقف عند أول قاعدة تنطبق. ما القرار؟ (الشهادات من الأدنى إلى الأعلى: باكالوريا، دبلوم تقني، إجازة)', 'Appliquez les règles dans l’ordre et arrêtez-vous à la première qui s’applique. Quelle est la décision ? (Diplômes, du plus bas au plus élevé : baccalauréat, technicien, licence)'],
      o: keys.map(function (z) { return OUT[z]; }), a: keys.indexOf(X), key: X, vals: keys,
      why: hit < 0 ? ['لا تنطبق أي قاعدة من القواعد السابقة، إذن نطبق الأخيرة: مقبول.', 'Aucune des règles précédentes ne s’applique : on prend la dernière, accepté.'] : ['أول قاعدة تنطبق هي رقم ' + ltr(hit + 1) + '، إذن القرار: ' + OUT[X][0] + '. لا ننظر إلى القواعد التي بعدها.', 'La première règle qui s’applique est la n° ' + (hit + 1) + ' : ' + OUT[X][1].toLowerCase() + '. On ne regarde pas les suivantes.'] };
  };

  C.domSvg = domSvg;
  T.solveHalf = solveHalf; T.solveGrid = solveGrid; T.REL = REL; T.GROUPS = GROUPS; T.ODD = ODD; T.LEX = LEX;
  return C;
});
