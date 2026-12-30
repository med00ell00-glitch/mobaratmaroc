/* تمارين الاختبارات السيكوتقنية: توليد الأسئلة (كيخدم فالمتصفح وفالسيرفر وفـ test).
 * كل سؤال كيتولد من "بذرة": نفس البذرة = نفس السؤال، وهكا تمرين اليوم كيتبدل بوحدو كل نهار بلا سيرفر.
 * القاعدة الذهبية: ما كيخرج حتى سؤال إلا إلا كان عندو جواب واحد. كل نوع فيه "حلّال" مستقل
 * كيجرب كل القواعد الممكنة، وإلا لقى جوابين مختلفين كيترمى السؤال ويتولد واحد آخر.
 * النصوص: [عربية، فرنسية]. نوع جديد = سطر فـ TYPES + دالة فـ MAKE.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.PsyCore = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var TYPES = [
    { k: 'num', id: 'suites-numeriques', n: ['متتاليات الأرقام', 'Suites de nombres'], c: 'blue' },
    { k: 'let', id: 'suites-lettres', n: ['متتاليات الحروف', 'Suites de lettres'], c: 'violet' },
    { k: 'mat', id: 'matrices', n: ['مصفوفات الأشكال', 'Matrices de figures'], c: 'orange' },
    { k: 'log', id: 'logique', n: ['الاستنتاج المنطقي', 'Raisonnement logique'], c: 'green' },
    { k: 'cal', id: 'calcul-mental', n: ['الحساب الذهني', 'Calcul mental'], c: 'gold' },
    { k: 'att', id: 'attention', n: ['التركيز والدقة', 'Attention et précision'], c: 'red' },
    // هادو فـ psy-more.js
    { k: 'dom', id: 'dominos', n: ['الدومينو', 'Dominos'], c: 'violet' },
    { k: 'spa', id: 'spatial', n: ['التصور الفضائي', 'Raisonnement spatial'], c: 'blue' },
    { k: 'ver', id: 'verbal', n: ['العلاقات بين الكلمات', 'Raisonnement verbal'], c: 'orange' },
    { k: 'mem', id: 'memoire', n: ['الذاكرة', 'Mémoire'], c: 'green' },
    { k: 'tab', id: 'tableaux-de-donnees', n: ['قراءة الجداول', 'Lecture de tableaux'], c: 'gold' },
    { k: 'con', id: 'consignes', n: ['تطبيق القواعد', 'Application de consignes'], c: 'red' }
  ];

  /* ---------- عشوائية ببذرة ---------- */
  function rng(seed) {
    var h = 1779033703, s = String(seed), i;
    for (i = 0; i < s.length; i++) { h = Math.imul(h ^ s.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
    h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h = (h ^ (h >>> 16)) >>> 0;
    var r = function () {
      h = (h + 0x6D2B79F5) | 0;
      var t = Math.imul(h ^ (h >>> 15), 1 | h);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    r.int = function (a, b) { return a + Math.floor(r() * (b - a + 1)); };
    r.pick = function (l) { return l[Math.floor(r() * l.length)]; };
    r.mix = function (l) { var o = l.slice(), j, t, k; for (k = o.length - 1; k > 0; k--) { j = r.int(0, k); t = o[k]; o[k] = o[j]; o[j] = t; } return o; };
    return r;
  }
  var ltr = function (s) { return '<bdi dir="ltr">' + s + '</bdi>'; }; // الحساب كيتقرا من اليسار حتى وسط العربية
  var both = function (s) { return [s, s]; };
  var sign = function (n) { return (n < 0 ? '−' : '+') + Math.abs(n); };
  // العدد مع المعدود: 3 دقائق، 13 دقيقة، دقيقتين، 100 درهم
  var arN = function (n, w) { var m = n % 100; return n === 2 ? w[1] : ltr(n) + ' ' + (m > 2 && m < 11 ? w[2] : m > 10 ? w[3] : w[0]); };
  var DH = ['درهم', 'درهمين', 'دراهم', 'درهما'], MIN = ['دقيقة', 'دقيقتين', 'دقائق', 'دقيقة'], PCS = ['قطعة', 'قطعتين', 'قطع', 'قطعة'];
  var near = function (a, b) { return Math.abs(a - b) < 1e-9; };
  var uniq = function (l) { return l.filter(function (x, i) { return l.indexOf(x) === i; }); };

  // الجواب + اختيارات غالطة مختلفة، مخلطين
  function choices(r, answer, wrong, n) {
    var list = uniq(wrong.filter(function (w) { return w !== answer; })).slice(0, n - 1);
    if (list.length < n - 1) return null;
    var o = r.mix([answer].concat(list));
    return { o: o, a: o.indexOf(answer) };
  }

  /* ---------- حلّال المتتاليات: كل القواعد المعروفة، وشنو كتعطي كل وحدة ---------- */
  function simple(s) { // قاعدة واحدة على المتتالية كلها
    var out = [], n = s.length, d = [], i, L = s[n - 1];
    var all = function (from, f) { for (var j = from; j < n; j++) if (!f(j)) return false; return true; };
    for (i = 1; i < n; i++) d.push(s[i] - s[i - 1]);
    if (d.every(function (x) { return x === d[0]; })) out.push(L + d[0]);
    if (s[0] && all(1, function (j) { return s[j - 1] && near(s[j] / s[j - 1], s[1] / s[0]); })) out.push(L * s[1] / s[0]);
    return { p: out, d: d, all: all };
  }
  function predict(s) {
    var x = simple(s), out = x.p, d = x.d, n = s.length, L = s[n - 1], m = d.length, i;
    var dall = function (from, f) { for (var j = from; j < m; j++) if (!f(j)) return false; return true; };
    var e = d[1] - d[0];
    if (m > 2 && dall(1, function (j) { return d[j] - d[j - 1] === e; })) out.push(L + d[m - 1] + e);
    if (m > 2 && d[0] && dall(1, function (j) { return d[j - 1] && near(d[j] / d[j - 1], d[1] / d[0]); })) out.push(L + d[m - 1] * d[1] / d[0]);
    if (m > 3 && dall(2, function (j) { return d[j] === d[j - 1] + d[j - 2]; })) out.push(L + d[m - 1] + d[m - 2]);
    if (d[0]) { // × p + q
      var p = d[1] / d[0], q = s[1] - p * s[0];
      if (x.all(1, function (j) { return near(s[j], p * s[j - 1] + q); })) out.push(p * L + q);
    }
    var c = s[2] - s[1] - s[0]; // كل حد = مجموع الحدين قبله (+ ثابت)
    if (x.all(2, function (j) { return s[j] === s[j - 1] + s[j - 2] + c; })) out.push(L + s[n - 2] + c);
    if (x.all(2, function (j) { return s[j] === s[j - 1] * s[j - 2]; })) out.push(L * s[n - 2]);
    // عمليتان بالتناوب: + أو × فكل خطوة
    var step = function (from) {
      var ops = [], a = s[from + 1] - s[from], k = s[from] ? s[from + 1] / s[from] : null, okA = true, okK = k !== null;
      for (var j = from; j + 1 < n; j += 2) { if (s[j + 1] - s[j] !== a) okA = false; if (!s[j] || !near(s[j + 1] / s[j], k)) okK = false; }
      if (okA) ops.push(function (v) { return v + a; });
      if (okK) ops.push(function (v) { return v * k; });
      return ops;
    };
    if (n >= 5 && step(0).length && step(1).length) step((n - 1) % 2).forEach(function (f) { out.push(f(L)); });
    // متتاليتان متداخلتان
    if (n >= 6) {
      var A = [], B = [];
      for (i = 0; i < n; i++) (i % 2 === n % 2 ? A : B).push(s[i]);
      if (simple(B).p.length) out = out.concat(simple(A).p);
    }
    return uniq(out.map(function (v) { return Math.round(v * 1e6) / 1e6; }));
  }

  var SERIES = {
    add: function (r, lim) { var k = r.int(2, lim ? 4 : 13), down = r() < 0.35, a = lim ? (down ? r.int(21, 26) : r.int(1, 6)) : (down ? k * 6 + r.int(2, 40) : r.int(1, 30)); k = down ? -k : k; return { n: 5, f: function (i) { return a + k * i; }, why: function (s, x) { return ['نضيف نفس العدد في كل مرة: ' + ltr(sign(k)) + '. إذن ' + ltr(s[s.length - 1] + ' ' + sign(k).replace(/^(.)/, '$1 ') + ' = ' + x), 'On ajoute toujours le même nombre : ' + ltr(sign(k)) + '. Donc ' + ltr(s[s.length - 1] + ' ' + sign(k).replace(/^(.)/, '$1 ') + ' = ' + x)]; } }; },
    mul: function (r) { var k = r.pick([2, 2, 3, 3, 4]), a = r.int(1, k === 2 ? 9 : 5), down = r() < 0.3, N = 5; return { n: N, f: function (i) { return a * Math.pow(k, down ? N - i : i); }, why: function (s, x) { var o = down ? '÷' : '×'; return ['في كل مرة نجري نفس العملية: ' + ltr(o + ' ' + k) + '. إذن ' + ltr(s[N - 1] + ' ' + o + ' ' + k + ' = ' + x), 'La même opération se répète : ' + ltr(o + ' ' + k) + '. Donc ' + ltr(s[N - 1] + ' ' + o + ' ' + k + ' = ' + x)]; } }; },
    diff2: function (r, lim) { var d = r.int(1, lim ? 2 : 7), e = lim ? 1 : r.int(1, 5), a = r.int(1, lim ? 3 : 20); return { n: lim ? 5 : 6, f: function (i) { return a + d * i + e * i * (i - 1) / 2; }, why: diffWhy(['الفرق يكبر كل مرة بـ ' + ltr(e), 'l’écart augmente chaque fois de ' + ltr(e)]) }; },
    geo2: function (r) { var d = r.int(1, 4), k = r.pick([2, 2, 3]), a = r.int(1, 15); return { n: 5, f: function (i) { return a + d * (Math.pow(k, i) - 1) / (k - 1); }, why: diffWhy(['الفرق يُضرب كل مرة في ' + ltr(k), 'l’écart est multiplié chaque fois par ' + ltr(k)]) }; },
    alt: function (r, lim) { var a = r.int(2, lim ? 6 : 14), b = -r.int(1, a - 1), s0 = r.int(1, lim ? 8 : 25); if (!lim && r() < 0.3) b = a > 7 ? r.int(1, a - 1) : r.int(a + 1, 14); return { n: 6, f: function (i) { return s0 + a * Math.ceil(i / 2) + b * Math.floor(i / 2); }, why: opsWhy(sign(a), sign(b)) }; },
    altmul: function (r) { var k = r.pick([2, 2, 3]), c = r.int(1, 6) * (r() < 0.4 ? -1 : 1), first = r() < 0.5, s = [r.int(c < 0 ? 7 : 1, 9)]; for (var i = 1; i < 8; i++) s.push((i % 2 === 1) === first ? s[i - 1] * k : s[i - 1] + c); return { n: 6, f: function (j) { return s[j]; }, why: first ? opsWhy('× ' + k, sign(c)) : opsWhy(sign(c), '× ' + k) }; },
    lin: function (r) { var k = r.pick([2, 2, 3]), c = r.pick([-1, 1, 2, 3]), s = [r.int(2, 6)]; for (var i = 1; i < 7; i++) s.push(s[i - 1] * k + c); return { n: 5, f: function (j) { return s[j]; }, why: function (t, x) { var f = ltr('× ' + k + ' ' + (c < 0 ? '− ' : '+ ') + Math.abs(c)), g = ltr(t[4] + ' × ' + k + (c < 0 ? ' − ' : ' + ') + Math.abs(c) + ' = ' + x); return ['نفس العمليتين في كل مرة: ' + f + '. إذن ' + g, 'Les deux mêmes opérations à chaque fois : ' + f + '. Donc ' + g]; } }; },
    fib: function (r) { var a = r.int(1, 7), b = r.int(2, 9), c = r() < 0.6 ? 0 : r.int(1, 3), s = [a, b]; for (var i = 2; i < 8; i++) s.push(s[i - 1] + s[i - 2] + c); return { n: 6, f: function (j) { return s[j]; }, why: function (t, x) { var g = ltr(t[4] + ' + ' + t[5] + (c ? ' + ' + c : '') + ' = ' + x); return ['كل عدد هو مجموع العددين اللذين قبله' + (c ? '، مع إضافة ' + ltr(c) : '') + '. إذن ' + g, 'Chaque nombre est la somme des deux précédents' + (c ? ', plus ' + ltr(c) : '') + '. Donc ' + g]; } }; },
    two: function (r, lim) {
      var k1 = r.int(1, lim ? 3 : 9), k2 = r.int(1, lim ? 3 : 9), a = lim ? r.int(1, 8) : r.int(1, 20), b = lim ? r.int(17, 26) : r.int(40, 70);
      return { n: 8, two: [k1, -k2], f: function (i) { return i % 2 ? b - k2 * (i - 1) / 2 : a + k1 * i / 2; }, why: function (s, x, w) {
        w = w || String; var A = s.filter(function (v, i) { return i % 2 === 0; }).map(w).join(' ، '), B = s.filter(function (v, i) { return i % 2; }).map(w).join(' ، ');
        return ['هنا متتاليتان متداخلتان. الأولى: ' + ltr(A.replace(/،/g, '·')) + ' (' + ltr(sign(k1)) + ')، والثانية: ' + ltr(B.replace(/،/g, '·')) + ' (' + ltr(sign(-k2)) + '). الدور على الأولى، إذن الجواب ' + ltr(w(x)), 'Deux suites sont entrelacées. La première : ' + ltr(A.replace(/،/g, '·')) + ' (' + ltr(sign(k1)) + ') ; la seconde : ' + ltr(B.replace(/،/g, '·')) + ' (' + ltr(sign(-k2)) + '). C’est au tour de la première, donc ' + ltr(w(x))];
      } };
    }
  };
  function diffWhy(rule) {
    return function (s, x) {
      var d = s.slice(1).map(function (v, i) { return sign(v - s[i]); }).join('  '), L = s[s.length - 1], g = ltr(L + ' + ' + (x - L) + ' = ' + x);
      return ['الفروق بين الأعداد: ' + ltr(d) + '، أي أن ' + rule[0] + '. إذن ' + g, 'Les écarts sont ' + ltr(d) + ' : ' + rule[1] + '. Donc ' + g];
    };
  }
  function opsWhy(a, b) { // المتتالية فيها 6 حدود: الخطوة الموالية هي الثانية
    return function (s, x) {
      var g = ltr(s[5] + ' ' + b.replace(/^([+−])(\d)/, '$1 $2') + ' = ' + x);
      return ['عمليتان تتناوبان: ' + ltr(a) + ' ثم ' + ltr(b) + '. الدور الآن على ' + ltr(b) + '، إذن ' + g, 'Deux opérations alternent : ' + ltr(a) + ' puis ' + ltr(b) + '. C’est au tour de ' + ltr(b) + ', donc ' + g];
    };
  }

  var MAKE = {};
  MAKE.num = function (r, lv) {
    var kind = r.pick([['add', 'mul', 'add', 'alt'], ['diff2', 'alt', 'lin', 'geo2', 'fib'], ['two', 'altmul', 'fib', 'geo2', 'lin', 'two']][lv - 1]);
    var g = SERIES[kind](r), s = [], i;
    for (i = 0; i < g.n; i++) s.push(g.f(i));
    var x = g.f(g.n), p = predict(s), L = s[g.n - 1], d = L - s[g.n - 2];
    if (p.length !== 1 || p[0] !== x || s.concat(x).some(function (v) { return v < 0 || v > 5000 || v % 1; }) || uniq(s).length < 4) return null;
    var c = choices(r, x, r.mix([L + d, x + 1, x - 1, x + 2, x - 2, x + (d || 3), x - (d || 3), x + 10, L + s[g.n - 2], x - 10]).filter(function (v) { return v >= 0; }), 5);
    return c && { rule: kind, seq: s, q: ['ما العدد الموالي؟', 'Quel est le nombre suivant ?'], o: c.o.map(function (v) { return both(ltr(v)); }), a: c.a, why: g.why(s, x), key: x, vals: c.o };
  };

  var ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', L1 = function (n) { return ABC.charAt(n - 1); };
  MAKE.let = function (r, lv) {
    var i, s = [], x, c, why;
    if (lv > 1 && r() < 0.45) { // مجموعات: كل خانة عندها خطوتها
      var w = lv === 2 ? 2 : 3, st = [], k = [], j;
      for (j = 0; j < w; j++) { k.push(r.int(1, 3) * (lv === 3 && j === 2 ? -1 : 1)); st.push(k[j] > 0 ? r.int(1, 26 - 4 * k[j]) : r.int(1 - 4 * k[j], 26)); }
      var at = function (n) { return st.map(function (v, z) { return v + k[z] * n; }); }, word = function (l) { return l.map(L1).join(''); };
      if (uniq(k).length < 2) return null;
      for (i = 0; i < 4; i++) s.push(word(at(i)));
      x = at(4);
      var wr = []; for (j = 0; j < w; j++) [-1, 1, 2, -2].forEach(function (e) { var y = x.slice(); y[j] += e; if (y[j] > 0 && y[j] < 27) wr.push(word(y)); });
      c = choices(r, word(x), r.mix(wr), 5);
      var kt = k.map(sign).join(' · ');
      return c && { rule: 'groups', seq: s, q: ['ما المجموعة الموالية؟', 'Quel est le groupe suivant ?'], o: c.o.map(function (v) { return both(ltr(v)); }), a: c.a, key: word(x), vals: c.o,
        why: ['انظر إلى كل خانة وحدها. الخطوة في الأبجدية اللاتينية حسب ترتيب الخانات: ' + ltr(kt) + '. إذن الجواب ' + ltr(word(x)), 'Regardez chaque position séparément. Pas dans l’alphabet, position par position : ' + ltr(kt) + '. Donc ' + ltr(word(x))] };
    }
    var kind = r.pick([['add'], ['diff2', 'alt', 'add'], ['two', 'diff2', 'two', 'alt']][lv - 1]), g = SERIES[kind](r, true);
    for (i = 0; i < g.n; i++) s.push(g.f(i));
    x = g.f(g.n);
    var p = predict(s);
    if (p.length !== 1 || p[0] !== x || s.concat(x).some(function (v) { return v < 1 || v > 26; }) || uniq(s).length < 4) return null;
    c = choices(r, x, r.mix([x + 1, x - 1, x + 2, x - 2, x + 3, x - 3, 2 * s[g.n - 1] - s[g.n - 2]]).filter(function (v) { return v > 0 && v < 27; }), 5);
    if (!c) return null;
    if (kind === 'two') why = g.why(s, x, L1);
    else {
      var ds = s.concat(x).slice(1).map(function (v, z) { return sign(v - s[z]); }), last = ds.pop();
      why = ['الخطوات في الأبجدية اللاتينية: ' + ltr(ds.join('  ')) + '، والخطوة الموالية ' + ltr(last) + '. إذن ' + ltr(L1(s[g.n - 1]) + ' → ' + L1(x)), 'Pas dans l’alphabet : ' + ltr(ds.join('  ')) + ', puis ' + ltr(last) + '. Donc ' + ltr(L1(s[g.n - 1]) + ' → ' + L1(x))];
    }
    return { rule: kind, seq: s.map(L1), pos: s, q: ['ما الحرف الموالي؟', 'Quelle est la lettre suivante ?'], o: c.o.map(function (v) { return both(ltr(L1(v))); }), a: c.a, why: why, key: x, vals: c.o };
  };

  /* ---------- مصفوفات الأشكال ---------- */
  // خانة: s الشكل، n العدد، f التعبئة (0 فارغ، 1 مخطط، 2 مملوء)، t اتجاه السهم (0-7)
  var ATTR = { s: 6, n: 4, f: 3, t: 8 };
  var AN = { s: ['الشكل', 'la forme'], n: ['العدد', 'le nombre'], f: ['التلوين', 'le remplissage'], t: ['الاتجاه', 'l’orientation'] };
  // كل القواعد الممكنة لصفة وحدة (v: تسع قيم، الأخيرة مجهولة). كترجع القيم الممكنة للخانة 9
  function solveAttr(v, a) {
    var out = [], m = a === 't' ? 8 : 0, mod = function (x) { return m ? ((x % m) + m) % m : x; };
    [[0, 1, 2, 3, 4, 5, 6, 7], [0, 3, 6, 1, 4, 7, 2, 5]].forEach(function (ix) { // حسب السطور ثم حسب الأعمدة
      var g = ix.map(function (i) { return v[i]; }), A = g.slice(0, 3), B = g.slice(3, 6), x = g[6], y = g[7];
      var same = function (R) { return R[0] === R[1] && R[1] === R[2]; };
      if (same(A) && same(B) && x === y) out.push(x);
      if (uniq(A).length === 3 && uniq(B).length === 3 && B.every(function (z) { return A.indexOf(z) >= 0; }) && x !== y && A.indexOf(x) >= 0 && A.indexOf(y) >= 0) out.push(A.filter(function (z) { return z !== x && z !== y; })[0]);
      if (a !== 's') {
        var k = mod(A[1] - A[0]);
        if (k && [A, B].every(function (R) { return mod(R[1] - R[0]) === k && mod(R[2] - R[1]) === k; }) && mod(y - x) === k) out.push(mod(y + k));
      }
      if (a === 'n') {
        if (A[0] + A[1] === A[2] && B[0] + B[1] === B[2]) out.push(x + y);
        if (A[0] - A[1] === A[2] && B[0] - B[1] === B[2]) out.push(x - y);
      }
    });
    return uniq(out);
  }
  var RULES = {
    row: function (r, a) { var l = r.mix(range(a)).slice(0, 3); return { v: [0, 0, 0, 1, 1, 1, 2, 2, 2].map(function (i) { return l[i]; }), w: ['ثابت في كل سطر', 'reste identique sur chaque ligne'] }; },
    dist: function (r, a) { var l = r.mix(range(a)).slice(0, 3), up = r() < 0.5 ? [0, 1, 2, 1, 2, 0, 2, 0, 1] : [0, 1, 2, 2, 0, 1, 1, 2, 0]; return { v: up.map(function (i) { return l[i]; }), w: ['ثلاث حالات مختلفة، تظهر كل واحدة مرة في كل سطر', 'trois variantes, chacune présente une fois par ligne'] }; },
    prog: function (r, a) {
      if (a === 't') { var k = r.pick([1, 2, 7, 6]), s = r.mix(range('t')), v = []; for (var i = 0; i < 9; i++) v.push((s[Math.floor(i / 3)] + k * (i % 3)) % 8); var deg = k > 4 ? (8 - k) * 45 : k * 45; return { v: v, w: ['دوران بـ ' + ltr(deg + '°') + (k > 4 ? ' عكس عقارب الساعة' : ' مع عقارب الساعة') + ' من خانة إلى التي تليها', 'rotation de ' + ltr(deg + '°') + (k > 4 ? ' dans le sens inverse des aiguilles d’une montre' : ' dans le sens des aiguilles d’une montre') + ' d’une case à la suivante'] }; }
      var up = r() < 0.5, l = [1, 2, 3]; if (a === 'f') l = [0, 1, 2]; if (!up) l.reverse();
      return { v: l.concat(l, l), w: a === 'n' ? (up ? ['يزيد بواحد من خانة إلى التي تليها', 'augmente de un d’une case à la suivante'] : ['ينقص بواحد من خانة إلى التي تليها', 'diminue de un d’une case à la suivante']) : ['يتغير بنفس الترتيب في كل سطر', 'change dans le même ordre sur chaque ligne'] };
    },
    sum: function (r) { var p = r.mix([[1, 1], [1, 2], [2, 1], [2, 2], [3, 1], [1, 3]]).slice(0, 3), v = []; p.forEach(function (x) { v.push(x[0], x[1], x[0] + x[1]); }); return { v: v, w: ['العدد في الخانة الثالثة هو مجموع الخانتين الأولى والثانية', 'la troisième case contient la somme des deux premières'] }; }
  };
  function range(a) { var l = [], i; if (a === 'n') return [1, 2, 3, 4]; for (i = 0; i < ATTR[a]; i++) l.push(i); return l; }
  function matAttrs(r, lv) {
    var arrow = r() < 0.4, rot = arrow ? 't' : 's';
    var on = lv === 1 ? [rot] : lv === 2 ? [rot, r.pick(['n', 'f'])] : [rot, 'n', 'f'];
    var c = { s: arrow ? 6 : r.int(0, 5), n: 1, f: r.int(0, 2), t: 0 }, rules = [], cells = [], i;
    var v = {};
    on.forEach(function (a) {
      var k = a === 't' ? r.pick(['prog', 'prog', 'dist']) : a === 's' ? r.pick(lv === 1 ? ['dist', 'dist', 'row'] : ['dist', 'dist', 'dist', 'row']) : a === 'n' ? r.pick(lv === 3 ? ['sum', 'dist', 'prog'] : ['prog', 'row', 'dist']) : r.pick(['dist', 'row', 'prog']);
      var g = RULES[k](r, a); v[a] = g.v; rules.push({ a: a, k: k, w: g.w });
    });
    for (i = 0; i < 9; i++) { var cell = {}; Object.keys(c).forEach(function (a) { cell[a] = v[a] ? v[a][i] : c[a]; }); cells.push(cell); }
    for (var z = 0; z < on.length; z++) { var p = solveAttr(v[on[z]].slice(0, 8), on[z]); if (p.length !== 1 || p[0] !== v[on[z]][8]) return null; }
    if (rules.every(function (x) { return x.k === 'row'; })) return null;
    var X = cells[8], id = function (o) { return [o.s, o.n, o.f, o.t].join('.'); }, wrong = {};
    // اختيارات قريبة: كتبدل فيها صفة وحدة ولا جوج، من القيم المستعملة فالمصفوفة
    for (i = 0; i < 60 && Object.keys(wrong).length < 5; i++) {
      var o = { s: X.s, n: X.n, f: X.f, t: X.t }, many = lv > 1 && r() < 0.4 ? 2 : 1;
      r.mix(on).slice(0, many).forEach(function (a) { o[a] = r.pick(uniq(v[a].concat(a === 's' && lv === 1 ? range('s') : a === 't' ? range('t') : a === 'n' ? [1, 2, 3, 4] : []))); });
      if (id(o) !== id(X)) wrong[id(o)] = o;
    }
    var W = Object.keys(wrong); if (W.length < 5) return null;
    var opts = r.mix([X].concat(W.map(function (k) { return wrong[k]; })));
    return { rule: rules.map(function (x) { return x.a + ':' + x.k; }).join('+'), cells: cells, opts: opts, a: opts.indexOf(X), attrs: on,
      why: [0, 1].map(function (l) { return (l ? 'Lisez chaque ligne de gauche à droite. ' : 'اقرأ كل سطر من اليسار إلى اليمين. ') + rules.map(function (x) { return (l ? x.k === 'sum' ? cap(x.w[1]) : cap(AN[x.a][1]) + ' : ' + x.w[1] : x.k === 'sum' ? x.w[0] : AN[x.a][0] + ': ' + x.w[0]); }).join('. ') + '.'; }) };
  }
  var cap = function (s) { return s.charAt(0).toUpperCase() + s.slice(1); };
  // خطوط فوق خطوط: القطع مرقمة 0-7 (كل قطعة بت)
  var OPS = {
    or: { f: function (a, b) { return a | b; }, w: ['الخانة الثالثة تجمع كل خطوط الخانتين الأولى والثانية', 'La troisième case réunit tous les traits des deux premières'] },
    xor: { f: function (a, b) { return a ^ b; }, w: ['الخانة الثالثة تحتفظ بالخطوط الموجودة في خانة واحدة فقط، والخطوط المشتركة تختفي', 'La troisième case garde les traits présents dans une seule des deux premières ; les traits communs disparaissent'] },
    and: { f: function (a, b) { return a & b; }, w: ['الخانة الثالثة تحتفظ فقط بالخطوط المشتركة بين الخانتين الأولى والثانية', 'La troisième case ne garde que les traits communs aux deux premières'] },
    sub: { f: function (a, b) { return a & ~b; }, w: ['الخانة الثالثة هي الأولى بعد حذف خطوط الثانية', 'La troisième case est la première moins les traits de la deuxième'] },
    bus: { f: function (a, b) { return b & ~a; }, w: ['الخانة الثالثة هي الثانية بعد حذف خطوط الأولى', 'La troisième case est la deuxième moins les traits de la première'] }
  };
  function solveLines(v) { // نفس القواعد على السطور وعلى الأعمدة، زيادة على ثبات السطر/العمود وثلاث قيم موزعة
    var out = [];
    [[0, 1, 2, 3, 4, 5, 6, 7], [0, 3, 6, 1, 4, 7, 2, 5]].forEach(function (ix) {
      var g = ix.map(function (i) { return v[i]; });
      Object.keys(OPS).forEach(function (k) { var f = OPS[k].f; if (f(g[0], g[1]) === g[2] && f(g[3], g[4]) === g[5]) out.push(f(g[6], g[7])); });
      out = out.concat(solveAttr(ix[1] === 1 ? v : g, 's'));
    });
    return uniq(out);
  }
  var bits = function (n) { var c = 0; while (n) { c += n & 1; n >>= 1; } return c; };
  function matLines(r, lv) {
    var k = r.pick(lv === 2 ? ['or', 'or', 'and'] : ['xor', 'xor', 'and', 'sub']), f = OPS[k].f, v = [], i, x, y;
    for (i = 0; i < 3; i++) {
      x = r.int(1, 255); y = r.int(1, 255);
      if (bits(x) < 2 || bits(y) < 2 || bits(x) > 4 || bits(y) > 4 || !f(x, y) || x === y) return null;
      v.push(x, y, f(x, y));
    }
    var X = v[8], p = solveLines(v.slice(0, 8));
    if (p.length !== 1 || p[0] !== X) return null;
    var wr = [v[6] | v[7], v[6] ^ v[7], v[6] & v[7], v[6] & ~v[7], v[7] & ~v[6], v[2], v[5]]; for (i = 0; i < 8; i++) wr.push(X ^ (1 << i));
    var near4 = r.mix(wr.slice(0, 7)).concat(r.mix(wr.slice(7))).filter(function (z) { return z > 0; });
    var c = choices(r, X, near4, 6);
    return c && { rule: 'lines:' + k, cells: v.map(function (b) { return { b: b }; }), opts: c.o.map(function (b) { return { b: b }; }), a: c.a, why: [0, 1].map(function (l) { return (l ? 'Lisez chaque ligne de gauche à droite. ' : 'اقرأ كل سطر من اليسار إلى اليمين. ') + OPS[k].w[l] + '.'; }) };
  }
  MAKE.mat = function (r, lv) {
    var g = lv > 1 && r() < (lv === 2 ? 0.25 : 0.4) ? matLines(r, lv) : matAttrs(r, lv);
    if (!g) return null;
    g.q = ['أي شكل يكمل الخانة الفارغة؟', 'Quelle figure complète la case vide ?'];
    g.pic = true;
    g.o = g.opts.map(function (c) { return both(cellSvg(c)); });
    g.key = JSON.stringify(g.opts[g.a]); g.vals = g.opts.map(function (c) { return JSON.stringify(c); });
    return g;
  };

  /* رسم خانة وحدة. التعبئة (pf0 فارغ، pf1 نص لون، pf2 مملوء) جاية من psy.css */
  var POLY = { 1: [[-10, -10], [10, -10], [10, 10], [-10, 10]], 2: [[0, -12], [11.5, 9], [-11.5, 9]], 3: [[0, -13], [10, 0], [0, 13], [-10, 0]], 6: [[0, -14], [10, -1], [4, -1], [4, 13], [-4, 13], [-4, -1], [-10, -1]] };
  POLY[4] = [0, 1, 2, 3, 4].map(function (i) { var a = Math.PI * (2 * i / 5 - 0.5); return [12 * Math.cos(a), 12 * Math.sin(a)]; });
  POLY[5] = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(function (i) { var a = Math.PI * (i / 5 - 0.5), q = i % 2 ? 5.6 : 13.5; return [q * Math.cos(a), q * Math.sin(a)]; });
  var PLACE = { 1: [[0, 0]], 2: [[-16, 0], [16, 0]], 3: [[0, -15], [-16, 14], [16, 14]], 4: [[-16, -15], [16, -15], [-16, 15], [16, 15]] };
  var SEG = ['M-24-24H24', 'M24-24V24', 'M-24 24H24', 'M-24-24V24', 'M-24-24L24 24', 'M24-24L-24 24', 'M0-24V24', 'M-24 0H24'];
  var fx = function (n) { return Math.round(n * 10) / 10; };
  function cellSvg(c) {
    var g = '';
    if ('b' in c) { for (var i = 0; i < 8; i++) if (c.b & (1 << i)) g += '<path d="' + SEG[i] + '" fill="none"/>'; } else {
      var k = c.n === 1 ? 1.75 : 1, p = c.s === 0 ? '<circle r="11"' : '<polygon points="' + POLY[c.s].map(function (q) { return fx(q[0]) + ',' + fx(q[1]); }).join(' ') + '"';
      PLACE[c.n].forEach(function (q) { g += '<g transform="translate(' + q + ') scale(' + k + ') rotate(' + c.t * 45 + ')">' + p + ' class="pf' + c.f + '"/></g>'; });
    }
    return '<svg class="pc" viewBox="-34 -34 68 68" aria-hidden="true">' + g + '</svg>';
  }

  /* ---------- المنطق ---------- */
  // [بعد "كل/بعض"، خبر مرفوع جمع، منصوب جمع، مفرد، فرنسية جمع، مفرد]
  var SETS = [
    ['المهندسين', 'مهندسون', 'مهندسين', 'مهندس', 'ingénieurs', 'ingénieur'], ['الموظفين', 'موظفون', 'موظفين', 'موظف', 'fonctionnaires', 'fonctionnaire'],
    ['الرياضيين', 'رياضيون', 'رياضيين', 'رياضي', 'sportifs', 'sportif'], ['المترجمين', 'مترجمون', 'مترجمين', 'مترجم', 'traducteurs', 'traducteur'],
    ['المتطوعين', 'متطوعون', 'متطوعين', 'متطوع', 'bénévoles', 'bénévole'], ['المسافرين', 'مسافرون', 'مسافرين', 'مسافر', 'voyageurs', 'voyageur'],
    ['الموسيقيين', 'موسيقيون', 'موسيقيين', 'موسيقي', 'musiciens', 'musicien'], ['المحاسبين', 'محاسبون', 'محاسبين', 'محاسب', 'comptables', 'comptable'],
    ['السباحين', 'سباحون', 'سباحين', 'سباح', 'nageurs', 'nageur'], ['الرسامين', 'رسامون', 'رسامين', 'رسام', 'dessinateurs', 'dessinateur'],
    ['المصورين', 'مصورون', 'مصورين', 'مصور', 'photographes', 'photographe'], ['المدرسين', 'مدرسون', 'مدرسين', 'مدرس', 'professeurs', 'professeur']
  ];
  var SAY = { // A كل، E لا أحد، I بعض، O بعض ليس
    A: function (x, y) { return ['كل ' + x[0] + ' ' + y[1], 'Tous les ' + x[4] + ' sont des ' + y[4]]; },
    E: function (x, y) { return ['لا أحد من ' + x[0] + ' ' + y[3], 'Aucun ' + x[5] + ' n’est ' + y[5]]; },
    I: function (x, y) { return ['بعض ' + x[0] + ' ' + y[1], 'Certains ' + x[4] + ' sont des ' + y[4]]; },
    O: function (x, y) { return ['بعض ' + x[0] + ' ليسوا ' + y[2], 'Certains ' + x[4] + ' ne sont pas des ' + y[4]]; }
  };
  // نموذج = 7 مناطق فين يقدر يكون شي حد (بت 1 = المجموعة 0، بت 2 = 1، بت 4 = 2). كنجربو كل الحالات
  function holds(m, st) { // st = [النوع، المجموعة، المجموعة]
    var in1 = 1 << st[1], in2 = 1 << st[2], bothIn = false, only = false, z;
    for (z = 1; z < 8; z++) if (m & (1 << z) && z & in1) { if (z & in2) bothIn = true; else only = true; }
    return st[0] === 'A' ? !only : st[0] === 'E' ? !bothIn : st[0] === 'I' ? bothIn : only;
  }
  function entails(prem, c, nonEmpty) {
    for (var m = 0; m < 256; m += 2) {
      if (nonEmpty && [1, 2, 4].some(function (b) { for (var z = 1; z < 8; z++) if (m & (1 << z) && z & b) return false; return true; })) continue;
      if (prem.every(function (p) { return holds(m, p); }) && !holds(m, c)) return false;
    }
    return true;
  }
  // المقدمتان (المجموعات: 0 و 1 و 2، والوسطى هي 1)، النتيجة، المستوى، والشرح
  var FORMS = [
    [['A', 0, 1], ['A', 1, 2], ['A', 0, 2], 1, 'chain'], [['A', 0, 1], ['E', 1, 2], ['E', 0, 2], 1, 'out'], [['I', 0, 1], ['A', 1, 2], ['I', 0, 2], 1, 'some'],
    [['A', 0, 1], ['A', 2, 1], null, 2, 'twoin'], [['A', 0, 1], ['E', 2, 1], ['E', 0, 2], 2, 'out'], [['I', 0, 1], ['E', 1, 2], ['O', 0, 2], 2, 'someout'], [['I', 0, 1], ['I', 1, 2], null, 2, 'twosome'],
    [['A', 0, 1], ['I', 1, 2], null, 3, 'allsome'], [['O', 0, 1], ['A', 2, 1], ['O', 0, 2], 3, 'notin'], [['I', 0, 1], ['E', 2, 1], ['O', 0, 2], 3, 'someout'], [['I', 0, 1], ['A', 2, 1], null, 3, 'someall'], [['O', 0, 1], ['A', 1, 2], null, 3, 'notall']
  ];
  var SYL = {
    chain: function (a, b, c) { return ['كل ' + a[0] + ' داخل مجموعة ' + b[0] + '، وهذه المجموعة كلها داخل مجموعة ' + c[0] + '. إذن كل ' + a[0] + ' ' + c[1] + '.', 'Tous les ' + a[4] + ' sont dans le groupe des ' + b[4] + ', lui-même entièrement dans celui des ' + c[4] + '.']; },
    out: function (a, b, c) { return ['كل ' + a[0] + ' داخل مجموعة ' + b[0] + '، وهذه المجموعة لا تلتقي أبدا مع مجموعة ' + c[0] + '. إذن لا أحد من ' + a[0] + ' ' + c[3] + '.', 'Tous les ' + a[4] + ' sont dans le groupe des ' + b[4] + ', qui n’a aucun membre commun avec celui des ' + c[4] + '.']; },
    some: function (a, b, c) { return ['من ' + a[0] + ' من ينتمي إلى مجموعة ' + b[0] + '، وكل من في هذه المجموعة ينتمي إلى مجموعة ' + c[0] + '. لكن لا نعرف شيئا عن الباقين.', 'Une partie des ' + a[4] + ' est dans le groupe des ' + b[4] + ', et tout ce groupe est dans celui des ' + c[4] + '. On ne sait rien des autres.']; },
    someout: function (a, b, c) { return ['من ' + a[0] + ' من ينتمي إلى مجموعة ' + b[0] + '، وهذه المجموعة لا تلتقي مع مجموعة ' + c[0] + '. إذن هؤلاء ليسوا ' + c[2] + '، ولا نعرف شيئا عن الباقين.', 'Une partie des ' + a[4] + ' est dans le groupe des ' + b[4] + ', qui ne croise jamais celui des ' + c[4] + '. Ceux-là ne sont donc pas des ' + c[4] + ' ; on ne sait rien des autres.']; },
    twoin: function (a, b, c) { return ['المجموعتان داخل مجموعة ' + b[0] + '، لكن قد تلتقيان وقد لا تلتقيان. لا شيء مؤكد.', 'Les deux groupes sont dans celui des ' + b[4] + ', mais ils peuvent se croiser ou non. Rien n’est certain.']; },
    twosome: function (a, b, c) { return ['أعضاء مجموعة ' + b[0] + ' المذكورون في الجملة الأولى قد لا يكونون هم المذكورين في الجملة الثانية. لا شيء مؤكد.', 'Les ' + b[4] + ' de la première phrase ne sont pas forcément ceux de la seconde. Rien n’est certain.']; },
    allsome: function (a, b, c) { return ['مجموعة ' + b[0] + ' قد تكون أكبر من مجموعة ' + a[0] + '، و"بعض" قد تعني أشخاصا آخرين منها. لا شيء مؤكد.', 'Le groupe des ' + b[4] + ' peut être plus large que celui des ' + a[4] + ' : « certains » peut désigner d’autres personnes. Rien n’est certain.']; },
    notin: function (a, b, c) { return ['من ' + a[0] + ' من هو خارج مجموعة ' + b[0] + '، وكل ' + c[0] + ' داخلها. إذن هؤلاء لا يمكن أن يكونوا ' + c[2] + '.', 'Une partie des ' + a[4] + ' est hors du groupe des ' + b[4] + ', alors que tous les ' + c[4] + ' sont dedans. Ceux-là ne peuvent donc pas être des ' + c[4] + '.']; },
    someall: function (a, b, c) { return ['كل ' + c[0] + ' داخل مجموعة ' + b[0] + '، لكن هذه المجموعة قد تضم أيضا أشخاصا آخرين من ' + a[0] + '. لا شيء مؤكد.', 'Tous les ' + c[4] + ' sont dans le groupe des ' + b[4] + ', mais celui-ci peut contenir d’autres personnes, dont les ' + a[4] + ' en question. Rien n’est certain.']; },
    notall: function (a, b, c) { return ['من هو خارج مجموعة ' + b[0] + ' قد يكون داخل مجموعة ' + c[0] + ' وقد لا يكون. لا شيء مؤكد.', 'Être hors du groupe des ' + b[4] + ' n’empêche pas d’être dans celui des ' + c[4] + '. Rien n’est certain.']; }
  };
  var NONE = ['لا يمكن تأكيد أي استنتاج من هذه', 'Aucune de ces conclusions n’est certaine'];
  function syllogism(r, lv) {
    var F = r.pick(FORMS.filter(function (f) { return f[3] === lv; })), T = r.mix(SETS).slice(0, 3), prem = [F[0], F[1]];
    var pool = [['A', 0, 2], ['A', 2, 0], ['E', 0, 2], ['I', 0, 2], ['O', 0, 2], ['O', 2, 0]];
    var right = F[2], same = function (x, y) { return x.join() === y.join(); };
    // اختيار صحيح غير إلا اعتبرنا المجموعة ما خاوياش = جدل: ما كنحطوهش
    var sure = pool.filter(function (c) { return entails(prem, c, false); }), maybe = pool.filter(function (c) { return entails(prem, c, true); });
    if (right ? !sure.some(function (c) { return same(c, right); }) : maybe.length) return null;
    var wrong = r.mix(pool.filter(function (c) { return !maybe.some(function (m) { return same(m, c); }); }));
    var list = r.mix((right ? [right] : []).concat(wrong.slice(0, right ? 2 : 3)));
    var say = function (c) { return SAY[c[0]](T[c[1]], T[c[2]]); };
    if (list.length !== 3) return null;
    return { rule: 'syl:' + F[4], given: prem.map(say), q: ['اعتمد على الجملتين فقط. ما الاستنتاج المؤكد؟', 'En vous fiant uniquement à ces deux phrases, quelle conclusion est certaine ?'], o: list.map(say).concat([NONE]), a: right ? list.indexOf(right) : 3, why: SYL[F[4]].apply(null, T), prem: prem, forms: list };
  }
  // سلاسل: كل حدث [جملة، نفيها، بعد "إذا"، فرنسية، نفيها]
  var CHAINS = [
    [['الملف كامل', 'الملف غير كامل', 'كان الملف كاملا', 'le dossier est complet', 'le dossier n’est pas complet'], ['الملف مقبول', 'الملف غير مقبول', 'كان الملف مقبولا', 'le dossier est accepté', 'le dossier n’est pas accepté'], ['الاستدعاء مرسل', 'الاستدعاء غير مرسل', 'كان الاستدعاء مرسلا', 'la convocation est envoyée', 'la convocation n’est pas envoyée']],
    [['القطار متأخر', 'القطار غير متأخر', 'كان القطار متأخرا', 'le train est en retard', 'le train n’est pas en retard'], ['الاجتماع مؤجل', 'الاجتماع غير مؤجل', 'كان الاجتماع مؤجلا', 'la réunion est reportée', 'la réunion n’est pas reportée'], ['القاعة فارغة', 'القاعة غير فارغة', 'كانت القاعة فارغة', 'la salle est vide', 'la salle n’est pas vide']],
    [['المصباح الأحمر مشتعل', 'المصباح الأحمر غير مشتعل', 'كان المصباح الأحمر مشتعلا', 'le voyant rouge est allumé', 'le voyant rouge n’est pas allumé'], ['الآلة متوقفة', 'الآلة غير متوقفة', 'كانت الآلة متوقفة', 'la machine est arrêtée', 'la machine n’est pas arrêtée'], ['الباب مفتوح', 'الباب غير مفتوح', 'كان الباب مفتوحا', 'la porte est ouverte', 'la porte n’est pas ouverte']],
    [['اليوم يوم عطلة', 'اليوم ليس يوم عطلة', 'كان اليوم يوم عطلة', 'ce jour est férié', 'ce jour n’est pas férié'], ['المكتبة مغلقة', 'المكتبة غير مغلقة', 'كانت المكتبة مغلقة', 'la bibliothèque est fermée', 'la bibliothèque n’est pas fermée'], ['موقف السيارات فارغ', 'موقف السيارات غير فارغ', 'كان موقف السيارات فارغا', 'le parking est vide', 'le parking n’est pas vide']],
    [['الرمز السري صحيح', 'الرمز السري غير صحيح', 'كان الرمز السري صحيحا', 'le code est correct', 'le code n’est pas correct'], ['الحساب مفتوح', 'الحساب غير مفتوح', 'كان الحساب مفتوحا', 'le compte est ouvert', 'le compte n’est pas ouvert'], ['الرصيد ظاهر', 'الرصيد غير ظاهر', 'كان الرصيد ظاهرا', 'le solde est affiché', 'le solde n’est pas affiché']]
  ];
  var CANT = ['لا يمكن الجزم', 'On ne peut pas savoir'];
  function conditional(r, lv) {
    var C = r.pick(CHAINS), long = lv === 3, a = long ? 0 : r.int(0, 1), b = long ? 2 : a + 1; // المعطى والمطلوب فالطرفين
    var side = lv === 1 ? r.pick(['mp', 'mp', 'ac']) : r.pick(['mp', 'mt', 'mt', 'ac', 'da']);
    var fact = side === 'mp' ? [a, true] : side === 'da' ? [a, false] : side === 'mt' ? [b, false] : [b, true], ask = fact[0] === a ? b : a;
    var rules = []; for (var i = a; i < b; i++) rules.push([i, i + 1]);
    var may = [false, false]; // واش ممكن يكون المطلوب صحيح / غير صحيح: كنجربو كل الحالات
    for (var m = 0; m < 8; m++) {
      var v = [0, 1, 2].map(function (z) { return !!(m & (1 << z)); });
      if (v[fact[0]] === fact[1] && rules.every(function (x) { return !v[x[0]] || v[x[1]]; })) may[v[ask] ? 0 : 1] = true;
    }
    var st = function (z, yes) { return [C[z][yes ? 0 : 1], cap(C[z][yes ? 3 : 4])]; };
    var given = rules.map(function (x) { return ['إذا ' + C[x[0]][2] + '، فإن ' + C[x[1]][0], 'Si ' + C[x[0]][3] + ', alors ' + C[x[1]][3]]; });
    given = (long ? r.mix(given) : given).concat([st(fact[0], fact[1])]);
    var W = { mp: ['الشرط تحقق، إذن النتيجة تتحقق حتما.', 'La condition est remplie : la conséquence suit forcément.'],
      mt: ['لو كان الشرط متحققا لتحققت النتيجة. والنتيجة لم تتحقق، إذن الشرط لم يتحقق.', 'Si la condition était remplie, la conséquence le serait aussi. Elle ne l’est pas, donc la condition ne l’est pas non plus.'],
      ac: ['النتيجة قد تتحقق لسبب آخر لم تذكره القاعدة. لذلك لا نعرف هل تحقق الشرط.', 'La conséquence peut avoir une autre cause que la règle ne cite pas. On ne sait donc pas si la condition est remplie.'],
      da: ['القاعدة تقول ماذا يحدث إذا تحقق الشرط فقط، ولا تقول شيئا إذا لم يتحقق.', 'La règle dit seulement ce qui arrive si la condition est remplie ; elle ne dit rien dans le cas contraire.'] }[side];
    if (long) W = [W[0] + ' القاعدتان متصلتان: نتيجة الأولى هي شرط الثانية.', W[1] + ' Les deux règles s’enchaînent : la conséquence de l’une est la condition de l’autre.'];
    return { rule: 'if:' + side, given: given, q: ['ماذا نستنتج؟', 'Que peut-on conclure ?'], o: [st(ask, true), st(ask, false), CANT], a: may[0] && may[1] ? 2 : may[0] ? 0 : 1, why: W };
  }
  var NAMES = [['سارة', 'Sara'], ['يوسف', 'Youssef'], ['كريم', 'Karim'], ['نادية', 'Nadia'], ['سلمى', 'Salma'], ['مروان', 'Marouane'], ['خديجة', 'Khadija'], ['رشيد', 'Rachid'], ['ليلى', 'Leïla'], ['مريم', 'Meryem']];
  function perms(l) { if (l.length < 2) return [l]; var o = []; l.forEach(function (x, i) { perms(l.slice(0, i).concat(l.slice(i + 1))).forEach(function (p) { o.push([x].concat(p)); }); }); return o; }
  function ordering(r, lv) {
    var n = lv + 2, P = r.mix(NAMES).slice(0, n), order = r.mix(P.map(function (x, i) { return i; })), facts = [], i;
    for (i = 0; i + 1 < n; i++) facts.push([order[i], order[i + 1]]);
    // المستوى 3: "الثالث" ما كتعطاش مباشرة، غير بالمقارنات
    facts = r.mix(facts);
    var ok = perms(order.slice().sort()).filter(function (p) { return facts.every(function (f) { return p.indexOf(f[0]) < p.indexOf(f[1]); }); });
    var ask = r.pick(lv === 1 ? [0, n - 1] : [0, 1, n - 2, n - 1]), ans = uniq(ok.map(function (p) { return p[ask]; }));
    if (ans.length !== 1) return null;
    var Q = ask === 0 ? ['من حصل على أعلى نقطة؟', 'Qui a la meilleure note ?'] : ask === n - 1 ? ['من حصل على أدنى نقطة؟', 'Qui a la note la plus basse ?'] : ask === 1 ? ['من يوجد في الرتبة الثانية (من الأعلى إلى الأدنى)؟', 'Qui est au deuxième rang (de la meilleure note à la plus basse) ?'] : ['من يوجد في الرتبة ما قبل الأخيرة؟', 'Qui est à l’avant-dernier rang ?'];
    var given = facts.map(function (f) { var a = P[f[0]], b = P[f[1]]; return r() < 0.5 ? ['نقطة ' + a[0] + ' أعلى من نقطة ' + b[0], 'La note de ' + a[1] + ' est supérieure à celle de ' + b[1]] : ['نقطة ' + b[0] + ' أقل من نقطة ' + a[0], 'La note de ' + b[1] + ' est inférieure à celle de ' + a[1]]; });
    return { rule: 'order', given: given, q: Q, o: P.map(function (x) { return [x[0], x[1]]; }), a: ans[0], facts: facts, ask: ask, n: n,
      why: ['رتب الأسماء من أعلى نقطة إلى أدناها: ' + order.map(function (z) { return P[z][0]; }).join('، ثم ') + '.', 'Classez de la meilleure note à la plus basse : ' + order.map(function (z) { return P[z][1]; }).join(', puis ') + '.'] };
  }
  MAKE.log = function (r, lv) { return r.pick([syllogism, syllogism, conditional, ordering])(r, lv); };

  /* ---------- الحساب الذهني ---------- */
  MAKE.cal = function (r, lv) {
    var a, b, c, x, e, w, steps, kind = r.pick([['add', 'sub', 'mul', 'mix'], ['mix', 'pct', 'hole', 'div'], ['pct2', 'par', 'work', 'speed']][lv - 1]), q = null;
    if (kind === 'add') { a = r.int(16, 89); b = r.int(17, 98); x = a + b; e = a + ' + ' + b; steps = a + ' + ' + (b - b % 10) + ' = ' + (a + b - b % 10) + (b % 10 ? ', ' + (a + b - b % 10) + ' + ' + b % 10 + ' = ' + x : ''); }
    if (kind === 'sub') { b = r.int(17, 68); a = b + r.int(13, 79); x = a - b; e = a + ' − ' + b; steps = a + ' − ' + (b - b % 10) + ' = ' + (a - b + b % 10) + (b % 10 ? ', ' + (a - b + b % 10) + ' − ' + b % 10 + ' = ' + x : ''); }
    if (kind === 'mul') { a = r.int(12, 29); b = r.int(3, 9); x = a * b; e = a + ' × ' + b; steps = (a - a % 10) + ' × ' + b + ' = ' + (a - a % 10) * b + ', ' + a % 10 + ' × ' + b + ' = ' + a % 10 * b + ', ' + (a - a % 10) * b + ' + ' + a % 10 * b + ' = ' + x; }
    if (kind === 'mix') { a = r.int(8, 60); b = r.int(3, 12); c = r.int(3, 9); x = a + b * c; e = a + ' + ' + b + ' × ' + c; steps = b + ' × ' + c + ' = ' + b * c + ', ' + a + ' + ' + b * c + ' = ' + x; w = (a + b) * c; }
    if (kind === 'div') { b = r.int(3, 12); x = r.int(12, 45); a = b * x; e = a + ' ÷ ' + b; steps = b + ' × ' + x + ' = ' + a; }
    if (kind === 'pct') { b = r.pick([5, 10, 15, 20, 25, 30, 40, 60, 75]); a = r.int(2, 30) * 20; x = a * b / 100; e = b + '% × ' + a; steps = a + ' × ' + b + ' ÷ 100 = ' + x; q = ['كم تساوي ' + ltr(b + '%') + ' من ' + ltr(a) + '؟', 'Combien font ' + ltr(b + ' %') + ' de ' + ltr(a) + ' ?']; }
    if (kind === 'hole') { b = r.int(4, 12); x = r.int(6, 19); c = r.int(5, 40); a = b * x + c; e = b + ' × ? + ' + c + ' = ' + a; steps = a + ' − ' + c + ' = ' + b * x + ', ' + b * x + ' ÷ ' + b + ' = ' + x; q = ['ما العدد الناقص؟', 'Quel est le nombre manquant ?']; }
    if (kind === 'pct2') { b = r.pick([10, 15, 20, 25, 30, 40]); a = r.int(3, 40) * 20; var up = r() < 0.5; x = a + (up ? 1 : -1) * a * b / 100; w = a + (up ? -1 : 1) * a * b / 100; e = null; steps = a + ' × ' + b + ' ÷ 100 = ' + a * b / 100 + ', ' + a + (up ? ' + ' : ' − ') + a * b / 100 + ' = ' + x; q = up ? ['ثمن سلعة ' + arN(a, DH) + '، ثم زاد بنسبة ' + ltr(b + '%') + '. كم أصبح بالدرهم؟', 'Un article coûte ' + ltr(a) + ' DH, puis son prix augmente de ' + ltr(b + ' %') + '. Quel est le nouveau prix en DH ?'] : ['ثمن سلعة ' + arN(a, DH) + '، وعليها تخفيض بنسبة ' + ltr(b + '%') + '. كم أصبح الثمن بالدرهم؟', 'Un article à ' + ltr(a) + ' DH est en promotion : ' + ltr('−' + b + ' %') + '. Quel est le nouveau prix en DH ?']; }
    if (kind === 'par') { a = r.int(12, 40); b = r.int(3, 11); c = r.int(3, 9); var d = r.int(5, 40); x = (a - b) * c + d; e = '(' + a + ' − ' + b + ') × ' + c + ' + ' + d; steps = a + ' − ' + b + ' = ' + (a - b) + ', ' + (a - b) + ' × ' + c + ' = ' + (a - b) * c + ', ' + (a - b) * c + ' + ' + d + ' = ' + x; w = (a - b) * (c + d); }
    if (kind === 'work') { b = r.int(2, 6); a = r.int(2, 9) * b; var u = r.int(3, 14); x = a / b * u; e = null; steps = a + ' ÷ ' + b + ' = ' + a / b + ', ' + a / b + ' × ' + u + ' = ' + x; if (u === b || a === b) return null; q = ['تنتج آلة ' + arN(a, PCS) + ' في ' + arN(b, MIN) + '. كم قطعة تنتج في ' + arN(u, MIN) + ' بنفس السرعة؟', 'Une machine produit ' + ltr(a) + ' pièces en ' + ltr(b) + ' minutes. Combien en produit-elle en ' + ltr(u) + ' minutes, au même rythme ?']; }
    if (kind === 'speed') { b = r.pick([20, 30, 40, 45, 60, 80, 90, 100, 120]); c = r.pick([15, 30, 45, 90, 150]); x = b * c / 60; if (x % 1) return null; e = null; steps = b + ' × ' + c + ' ÷ 60 = ' + x; q = ['تسير سيارة بسرعة ' + ltr(b) + ' كلم في الساعة. كم كيلومترا تقطع في ' + arN(c, MIN) + '؟', 'Une voiture roule à ' + ltr(b) + ' km/h. Combien de kilomètres parcourt-elle en ' + ltr(c) + ' minutes ?']; }
    if (x % 1 || x < 1) return null;
    var wr = r.mix([x + 10, x - 10, x + 1, x - 1, x + 2, x - 2, x + 5, x - 5, x + 20]).filter(function (v) { return v > 0; });
    if (w > 0) wr.unshift(w);
    c = choices(r, x, wr, 5);
    if (!c) return null;
    var out = steps.split(', ').map(ltr).join(' ؛ ');
    return { rule: kind, calc: e, q: q || ['كم يساوي؟', 'Combien font ?'], o: c.o.map(function (v) { return both(ltr(v)); }), a: c.a, key: x, vals: c.o, why: [(kind === 'mix' ? 'الضرب قبل الجمع: ' : 'خطوة بخطوة: ') + out, (kind === 'mix' ? 'La multiplication passe avant l’addition : ' : 'Étape par étape : ') + out.replace(/؛/g, ';')] };
  };

  /* ---------- التركيز ---------- */
  MAKE.att = function (r, lv) {
    var i, j, x, rows = [], c;
    if (r() < 0.5) { // عد رمز وسط رموز كتشبهو
      var set = r.pick([['b', 'd', 'p', 'q'], ['6', '9', '8', '0'], ['M', 'N', 'W', 'V'], ['E', 'F', 'L', 'T'], ['O', 'Q', 'C', 'G']]), t = r.pick(set), w = 8 + lv * 2, h = 2 + lv; x = 0;
      for (i = 0; i < h; i++) { rows.push(''); for (j = 0; j < w; j++) { var ch = r.pick(set); if (ch === t) x++; rows[i] += ch; } }
      c = choices(r, x, r.mix([x + 1, x - 1, x + 2, x - 2, x + 3]).filter(function (v) { return v > 0; }), 5);
      return c && { rule: 'count', grid: rows, mark: t, q: ['كم مرة يظهر الرمز ' + ltr('<b class="pk">' + t + '</b>') + '؟', 'Combien de fois voit-on le signe ' + ltr('<b class="pk">' + t + '</b>') + ' ?'], o: c.o.map(function (v) { return both(ltr(v)); }), a: c.a, key: x, vals: c.o,
        why: ['العدد في كل سطر: ' + ltr(rows.map(function (l) { return l.split(t).length - 1; }).join(' + ') + ' = ' + x), 'Nombre par ligne : ' + ltr(rows.map(function (l) { return l.split(t).length - 1; }).join(' + ') + ' = ' + x)] };
    }
    var len = 5 + lv * 2, bad = r.int(0, 4), alpha = lv === 1 ? '0123456789' : 'ABCDEFGHJKLMNPRSTUVWXYZ23456789', pairs = [], where = 0; // بلا I و O و Q: كيتخلطو مع 1 و 0
    for (i = 0; i < 5; i++) {
      var s = ''; for (j = 0; j < len; j++) s += r.pick(alpha.split(''));
      var u = s;
      if (i === bad) {
        j = r.int(1, len - 2); where = j;
        if (s.charAt(j) === s.charAt(j + 1)) return null;
        u = r() < 0.5 ? s.slice(0, j) + s.charAt(j + 1) + s.charAt(j) + s.slice(j + 2) : s.slice(0, j) + r.pick(alpha.replace(s.charAt(j), '').split('')) + s.slice(j + 1);
      }
      pairs.push([s, u]);
    }
    var P = pairs[bad];
    var hi = function (z) { var out = ''; for (var y = 0; y < len; y++) out += P[0].charAt(y) !== P[1].charAt(y) ? '<u>' + z.charAt(y) + '</u>' : z.charAt(y); return '<code>' + out + '</code>'; };
    return { rule: 'pairs', q: ['في أي سطر يختلف الرمزان؟', 'Sur quelle ligne les deux codes sont-ils différents ?'], o: pairs.map(function (p) { return both('<bdi dir="ltr" class="pp"><code>' + p[0] + '</code><code>' + p[1] + '</code></bdi>'); }), a: bad, pairs: pairs,
      why: ['الاختلاف هنا: ' + ltr(hi(P[0]) + ' ≠ ' + hi(P[1])), 'La différence est ici : ' + ltr(hi(P[0]) + ' ≠ ' + hi(P[1]))] };
  };

  /* ---------- أسئلة وتمارين كاملة ---------- */
  function question(type, level, seed) {
    for (var i = 0; i < 400; i++) { var q = MAKE[type](rng(type + level + ':' + seed + ':' + i), level); if (q) { q.type = type; q.level = level; q.seed = String(seed); q.q = [q.q[0], q.q[1].replace(/ ([?!:;»])/g, '\u00a0$1').replace(/« /g, '«\u00a0')]; return q; } }
    throw new Error('no question ' + type + level);
  }
  // نفس نوع القاعدة ما كيتعاودش بزاف فنفس التمرين
  function series(plan, seed) {
    var seen = {}, body = {};
    return plan.map(function (p, i) {
      for (var j = 0; ; j++) {
        var q = question(p[0], p[1], seed + '/' + i + '/' + j), k = p[0] + q.rule, b = stem(q, 0) + (q.rule === 'pairs' || q.rule === 'odd' || q.memo ? q.o.slice().sort().join() : ''); // نفس المعطيات باختيارات أخرى = نفس السؤال
        if ((!body[b] || j > 80) && (j > 11 || (seen[k] || 0) <= Math.floor(j / 4))) { seen[k] = (seen[k] || 0) + 1; body[b] = 1; return q; }
      }
    });
  }
  var KEYS = TYPES.map(function (t) { return t.k; });
  var training = function (type, level, seed, n) { var p = []; for (var i = 0; i < (n || 10); i++) p.push([type, level]); return series(p, seed); };
  // تمرين اليوم: سؤال من كل نوع، والمستوى كيتبدل من نهار لنهار. نفسو عند كاع الناس
  function daily(day) { var n = Math.round(Date.parse(day + 'T00:00:00Z') / 864e5); return series(KEYS.map(function (k, i) { return [k, (n + i) % 3 + 1]; }), 'day' + day); }
  function mock(seed) { var p = []; [0, 1].forEach(function (h) { KEYS.forEach(function (k, i) { p.push([k, h ? 2 + i % 2 : 1 + i % 2]); }); }); return series(p, 'mock' + seed); }

  /* نص السؤال (HTML) بلغة وحدة: 0 عربية، 1 فرنسية */
  function stem(q, l) {
    var h = '';
    if (q.given) h += '<ul class="pg">' + q.given.map(function (g) { return '<li>' + g[l] + '.</li>'; }).join('') + '</ul>';
    if (q.seq) h += '<div class="ps" dir="ltr">' + q.seq.map(function (v) { return '<span>' + v + '</span>'; }).join('') + '<span class="pq">?</span></div>';
    if (q.cells) h += '<div class="pm" dir="ltr">' + q.cells.slice(0, 8).map(function (c) { return '<span>' + cellSvg(c) + '</span>'; }).join('') + '<span class="pq">?</span></div>';
    if (q.calc) h += '<div class="pe" dir="ltr">' + q.calc + '</div>';
    if (q.dom) h += '<div class="pdo' + (q.wide ? '' : ' g3') + '" dir="ltr">' + q.dom.map(function (d) { return '<span>' + api.domSvg(d) + '</span>'; }).join('') + '<span class="pq">?</span></div>';
    if (q.fig) h += '<div class="pfig" dir="ltr">' + q.fig + '</div>';
    if (q.link) h += '<div class="plk"><p>' + q.link[0][0][l] + ' <i>' + (l ? '→' : '←') + '</i> ' + q.link[0][1][l] + '</p><p>' + q.link[1][0][l] + ' <i>' + (l ? '→' : '←') + '</i> <b>؟</b></p></div>'.replace('؟', l ? '?' : '؟');
    if (q.table) h += q.table[l];
    if (q.grid) h += '<div class="pw" dir="ltr">' + q.grid.map(function (g) { return '<code>' + g + '</code>'; }).join('') + '</div>';
    return h + '<p class="pt">' + q.q[l] + '</p>';
  }

  // تاريخ اليوم بتوقيت المغرب
  function today(now) {
    try {
      var p = {}; new Intl.DateTimeFormat('en-US', { timeZone: 'Africa/Casablanca', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(now || new Date()).forEach(function (x) { p[x.type] = x.value; });
      return p.year + '-' + p.month + '-' + p.day;
    } catch (e) { return (now || new Date()).toISOString().slice(0, 10); }
  }

  var api = { TYPES: TYPES, question: question, training: training, daily: daily, mock: mock, stem: stem, today: today, cellSvg: cellSvg,
    _: { predict: predict, solveAttr: solveAttr, solveLines: solveLines, entails: entails, holds: holds, perms: perms, MAKE: MAKE, ltr: ltr, both: both, uniq: uniq, choices: choices, NAMES: NAMES } };
  return api;
});
