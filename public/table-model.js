/* المحرك ديال صانع الجداول: البنية، الحساب، الدمج، والشكل ديال كل خانة.
 * بلا DOM: كيخدم فالمتصفح (PDF والمعاينة) وف Word و Excel وفالاختبارات. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.TableModel = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var MAX_ROWS = 200, MAX_COLS = 20, MAX_TEXT = 500;
  var NB = '\u00a0';
  var FN = ['sum', 'avg', 'wavg', 'min', 'max', 'count'];
  var FN_LABEL = {
    sum: ['المجموع', 'Total'], avg: ['المعدل', 'Moyenne'], wavg: ['المعدل حسب المعاملات', 'Moyenne pondérée'],
    min: ['أصغر قيمة', 'Minimum'], max: ['أكبر قيمة', 'Maximum'], count: ['العدد', 'Nombre']
  };
  var STAT_LABEL = {
    name: ['العمود', 'Colonne'], n: ['العدد', 'Effectif'], sum: ['المجموع', 'Somme'], avg: ['المعدل', 'Moyenne'], med: ['الوسيط', 'Médiane'],
    sd: ['الانحراف المعياري', 'Écart-type'], min: ['أصغر قيمة', 'Min'], max: ['أكبر قيمة', 'Max']
  };
  var STATS = ['n', 'sum', 'avg', 'med', 'sd', 'min', 'max'];
  var FREQ_LABEL = [['الجواب', 'Réponse'], ['العدد', 'Effectif'], ['النسبة', 'Pourcentage'], ['المجموع', 'Total']];
  var TAX_LABEL = [['المجموع دون الضريبة', 'Total HT'], ['الضريبة على القيمة المضافة', 'TVA'], ['المجموع مع الضريبة', 'Total TTC']];

  var L = function (st) { return st.lang === 'fr' ? 1 : 0; };
  function own(a, v) { return a.indexOf(v) >= 0; }

  /* ---------- الأرقام والتواريخ ---------- */
  function latin(s) {
    return String(s).replace(/[٠-٩]/g, function (c) { return c.charCodeAt(0) - 0x660; }).replace(/[۰-۹]/g, function (c) { return c.charCodeAt(0) - 0x6F0; });
  }
  // كيقبل: 1250.5 / 1 250,50 / 1.250,50 / ١٢٥٠ / 1250 DH. كيرجع null إلا ماشي رقم
  function parseNum(s, pct) {
    s = latin(s == null ? '' : s).replace(/٫/g, '.').replace(/٬/g, '').replace(/[\u200e\u200f\u2066-\u2069]/g, '').replace(/[−–]/g, '-').trim();
    s = s.replace(/(dhs?|mad|درهما?|دراهم)\.?$/i, '').replace(/[\s\u00a0\u202f]/g, '');
    if (/[%٪]$/.test(s)) { if (!pct) return null; s = s.slice(0, -1); }
    if (!/^[+-]?[\d.,]*\d[\d.,]*$/.test(s)) return null;
    var dot = s.lastIndexOf('.'), com = s.lastIndexOf(','), dec = Math.max(dot, com);
    if (dot >= 0 && com >= 0) {
      var other = dot > com ? ',' : '.';
      s = s.slice(0, dec).split(other).join('') + '.' + s.slice(dec + 1);
    } else if (dec >= 0) {
      var ch = s[dec], n = s.split(ch).length - 1;
      if (n > 1) { if (!/^[+-]?\d{1,3}([.,]\d{3})+$/.test(s)) return null; s = s.split(ch).join(''); } else s = s.replace(',', '.');
    }
    var v = Number(s);
    if (!isFinite(v)) return null;
    return pct ? clean(v / 100) : v;
  }
  function clean(v) { return +Number(v).toPrecision(14); }
  function round(v, d) { var p = Math.pow(10, d), x = Math.round(clean(Math.abs(v) * p)) / p; return v < 0 && x ? -x : x; }
  function decimals(col, v) {
    if (col.dec != null) return col.dec;
    var s = String(round(col.unit === '%' ? v * 100 : v, 2)), i = s.indexOf('.');
    return i < 0 ? 0 : s.length - i - 1;
  }
  function group(s) { return s.replace(/\B(?=(\d{3})+(?!\d))/g, NB); }
  function fmt(v, col, lang) {
    if (v == null) return '';
    var d = decimals(col, v), x = round(col.unit === '%' ? v * 100 : v, d), p = Math.abs(x).toFixed(d).split('.');
    return (x < 0 ? '-' : '') + group(p[0]) + (p[1] ? ',' + p[1] : '') + (col.unit === '%' ? (lang === 'fr' ? NB : '') + '%' : '');
  }
  function parseDate(s) {
    s = latin(s).trim();
    var m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(s), y, mo, d;
    if (m) { y = +m[1]; mo = +m[2]; d = +m[3]; } else {
      m = /^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{4}|\d{2})$/.exec(s);
      if (!m) return null;
      d = +m[1]; mo = +m[2]; y = +m[3]; if (y < 100) y += 2000;
    }
    var t = new Date(Date.UTC(y, mo - 1, d));
    if (t.getUTCFullYear() !== y || t.getUTCMonth() !== mo - 1 || t.getUTCDate() !== d) return null;
    var p = function (n, k) { return String(n).padStart(k, '0'); };
    return p(y, 4) + '-' + p(mo, 2) + '-' + p(d, 2);
  }
  function dateText(iso) { var m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(iso); return m ? m[3] + '/' + m[2] + '/' + m[1] : iso; }

  /* ---------- البنية ---------- */
  var seq = 0;
  function newCol(n, t) { return { id: 'k' + (++seq) + Math.random().toString(36).slice(2, 6), n: n || '', g: '', t: t || 'text', unit: '', dec: null, al: '', k: 1, tot: [], by: '', op: '', of: [] }; }
  function cell(v) { return { v: v || '', b: 0, al: '', bg: '', fg: '' }; }
  function newRow(st) { return st.cols.map(function () { return cell(''); }); }
  function blank(lang, r, c) {
    var st = { lang: lang, title: '', sub: '', org: '', note: '', signs: [], font: 'plex', fs: 14, ori: 'p', dens: 1, color: '#0a5c45', look: 'grid', zebra: 0, first: 0, eq: 0, center: 0, pageNo: 1, fill: 0, nohead: 0,
      cols: [], rows: [], mg: [], tva: null, stats: { on: 0, of: [] }, charts: [] };
    for (var i = 0; i < c; i++) st.cols.push(newCol(''));
    for (i = 0; i < r; i++) st.rows.push(newRow(st));
    return st;
  }
  function colAt(st, id) { for (var i = 0; i < st.cols.length; i++) if (st.cols[i].id === id) return i; return -1; }
  var isNum = function (c) { return c.t === 'num' || c.t === 'calc'; };

  /* ---------- الخانات المدموجة: لائحة {r,c,rs,cs} ---------- */
  function mergeAt(st, r, c) {
    for (var i = 0; i < st.mg.length; i++) { var m = st.mg[i]; if (r >= m.r && r < m.r + m.rs && c >= m.c && c < m.c + m.cs) return m; }
    return null;
  }
  // كيوسع التحديد حتى يدخل كل خانة مدموجة كيقيسها
  function grow(st, a) {
    var again = true, x = { r1: Math.min(a.r1, a.r2), r2: Math.max(a.r1, a.r2), c1: Math.min(a.c1, a.c2), c2: Math.max(a.c1, a.c2) };
    while (again) {
      again = false;
      st.mg.forEach(function (m) {
        var r2 = m.r + m.rs - 1, c2 = m.c + m.cs - 1;
        if (m.r > x.r2 || r2 < x.r1 || m.c > x.c2 || c2 < x.c1) return;
        if (m.r < x.r1) { x.r1 = m.r; again = true; } if (r2 > x.r2) { x.r2 = r2; again = true; }
        if (m.c < x.c1) { x.c1 = m.c; again = true; } if (c2 > x.c2) { x.c2 = c2; again = true; }
      });
    }
    return x;
  }
  function merge(st, area) {
    var a = grow(st, area), t = [], r, c;
    if (a.r1 === a.r2 && a.c1 === a.c2) return a;
    for (r = a.r1; r <= a.r2; r++) for (c = a.c1; c <= a.c2; c++) { var x = st.rows[r][c]; if (x.v) t.push(x.v); if (r !== a.r1 || c !== a.c1) x.v = ''; }
    st.rows[a.r1][a.c1].v = t.join(' ').slice(0, MAX_TEXT);
    split(st, a);
    st.mg.push({ r: a.r1, c: a.c1, rs: a.r2 - a.r1 + 1, cs: a.c2 - a.c1 + 1 });
    return a;
  }
  function split(st, a) {
    st.mg = st.mg.filter(function (m) { return m.r > a.r2 || m.r + m.rs - 1 < a.r1 || m.c > a.c2 || m.c + m.cs - 1 < a.c1; });
  }
  // زيادة ولا حذف سطر/عمود: ax هو 'r' ولا 'c'
  function shift(st, ax, at, add) {
    var len = ax + 's';
    st.mg = st.mg.filter(function (m) {
      if (add) { if (m[ax] >= at) m[ax]++; else if (m[ax] + m[len] > at) m[len]++; }
      else if (m[ax] > at) m[ax]--;
      else if (m[ax] + m[len] > at) m[len]--;
      return m.rs > 0 && m.cs > 0 && (m.rs > 1 || m.cs > 1);
    });
  }
  // قبل الحذف: إلا كانت الخانة الأصلية هي اللي غادي تتحيد، المحتوى كينتقل للي من بعدها
  function rescue(st, ax, at) {
    st.mg.forEach(function (m) {
      if (m[ax] !== at || m[ax + 's'] < 2) return;
      var to = ax === 'r' ? [m.r + 1, m.c] : [m.r, m.c + 1];
      st.rows[to[0]][to[1]] = st.rows[m.r][m.c];
    });
  }
  function insRow(st, at) { if (st.rows.length >= MAX_ROWS) return false; st.rows.splice(at, 0, newRow(st)); shift(st, 'r', at, 1); return true; }
  function delRow(st, at) { if (st.rows.length < 2) return false; rescue(st, 'r', at); st.rows.splice(at, 1); shift(st, 'r', at, 0); return true; }
  function insCol(st, at, col) {
    if (st.cols.length >= MAX_COLS) return false;
    st.cols.splice(at, 0, col || newCol('')); st.rows.forEach(function (r) { r.splice(at, 0, cell('')); });
    shift(st, 'c', at, 1); return true;
  }
  function delCol(st, at) {
    if (st.cols.length < 2) return false;
    var id = st.cols[at].id;
    rescue(st, 'c', at); st.cols.splice(at, 1); st.rows.forEach(function (r) { r.splice(at, 1); }); shift(st, 'c', at, 0);
    var not = function (x) { return x !== id; };
    st.cols.forEach(function (c) { c.of = c.of.filter(not); if (c.by === id) c.by = ''; });
    st.stats.of = st.stats.of.filter(not);
    st.charts.forEach(function (h) { h.y = h.y.filter(not); if (h.x === id) h.x = ''; });
    return true;
  }
  function move(st, ax, from, to) {
    var n = ax === 'r' ? st.rows.length : st.cols.length;
    if (to < 0 || to >= n) return false;
    var len = ax + 's', lo = Math.min(from, to), hi = Math.max(from, to);
    // الدمج اللي كيتقطع بالتحريك كيتحل
    st.mg = st.mg.filter(function (m) { return m[ax] > hi || m[ax] + m[len] - 1 < lo || m[len] === 1; });
    st.mg.forEach(function (m) { if (m[ax] === from) m[ax] = to; else if (from < to && m[ax] > from && m[ax] <= to) m[ax]--; else if (from > to && m[ax] >= to && m[ax] < from) m[ax]++; });
    var mv = function (a) { a.splice(to, 0, a.splice(from, 1)[0]); };
    if (ax === 'r') mv(st.rows); else { mv(st.cols); st.rows.forEach(mv); }
    return true;
  }
  function dupRow(st, at) {
    if (!insRow(st, at + 1)) return false;
    st.rows[at + 1] = st.rows[at].map(function (x) { return Object.assign({}, x); });
    st.mg.slice().forEach(function (m) { if (m.r === at && m.rs === 1) st.mg.push({ r: at + 1, c: m.c, rs: 1, cs: m.cs }); });
    return true;
  }
  function normalize(col, s) { // اللي كيكتبو الزائر ==> القيمة اللي كنحسبو بها
    s = String(s == null ? '' : s).replace(/[\u0000-\u0008\u000b-\u001f]/g, '').slice(0, MAX_TEXT);
    if (col.t === 'num') { var v = parseNum(s, col.unit === '%'); if (v != null) return String(col.unit === '%' ? clean(v * 100) : v); }
    if (col.t === 'date') return parseDate(s) || s.trim();
    if (col.t === 'check') return /^(v|1|x|oui|نعم|✓|✔)$/i.test(s.trim()) ? (s.trim() === 'x' ? 'x' : 'v') : /^(0|non|لا|✗|✘)$/i.test(s.trim()) ? 'x' : '';
    return s;
  }
  function retype(st, at, t, unit) {
    var c = st.cols[at];
    c.t = t; c.unit = unit || ''; c.dec = null;
    if (t !== 'calc') { c.op = ''; c.of = []; }
    st.rows.forEach(function (r) { if (t !== 'calc' && t !== 'no') r[at].v = normalize(c, r[at].v); });
    c.tot = c.tot.filter(function (f) { return own(totals(c), f); });
    if (!isNum(c)) {
      st.cols.forEach(function (x) { if (!(x.op === 'yes' || x.op === 'no')) x.of = x.of.filter(function (i) { return i !== c.id; }); if (x.by === c.id) x.by = ''; });
      st.charts.forEach(function (h) { h.y = h.y.filter(function (i) { return i !== c.id; }); });
      st.stats.of = st.stats.of.filter(function (i) { return i !== c.id; });
    }
  }
  function totals(c) { return isNum(c) ? FN : c.t === 'no' ? [] : ['count']; }
  // واش العمود a كيعتمد على العمود b (باش ما يكونش حساب دائري)
  function depends(st, a, b, seen) {
    if (a === b) return true;
    seen = seen || {}; if (seen[a]) return false; seen[a] = 1;
    var c = st.cols[colAt(st, a)];
    return !!c && c.t === 'calc' && c.of.some(function (i) { return depends(st, i, b, seen); });
  }
  // لصق من Excel: أسطر وأعمدة
  function parseTsv(text) {
    var out = [], row = [], s = '', q = false;
    text = String(text).replace(/\r\n?/g, '\n').replace(/\n$/, '');
    for (var i = 0; i < text.length; i++) {
      var ch = text[i];
      if (q) { if (ch === '"') { if (text[i + 1] === '"') { s += '"'; i++; } else q = false; } else s += ch; }
      else if (ch === '"' && s === '') q = true;
      else if (ch === '\t') { row.push(s); s = ''; }
      else if (ch === '\n') { row.push(s); out.push(row); row = []; s = ''; }
      else s += ch;
    }
    row.push(s); out.push(row);
    return out;
  }
  // at.r = -1: اللصق بدا من أسماء الأعمدة
  function paste(st, at, data) {
    var cut = false;
    data.forEach(function (line, i) {
      line.forEach(function (v, j) {
        var r = at.r + i, c = at.c + j;
        while (c >= st.cols.length) if (!insCol(st, st.cols.length)) { cut = true; return; }
        if (r < 0) { st.cols[c].n = v.trim().slice(0, 120); return; }
        while (r >= st.rows.length) if (!insRow(st, st.rows.length)) { cut = true; return; }
        var m = mergeAt(st, r, c); if (m && (m.r !== r || m.c !== c)) return;
        if (!own(['no', 'calc'], st.cols[c].t)) st.rows[r][c].v = normalize(st.cols[c], v.trim());
      });
    });
    return !cut;
  }
  // من بعد اللصق: عمود كلو أرقام كيولي رقمي بوحدو
  function guessTypes(st, from, to) {
    for (var c = from; c <= to && c < st.cols.length; c++) {
      var col = st.cols[c]; if (col.t !== 'text') continue;
      var v = st.rows.map(function (r) { return r[c].v.trim(); }).filter(Boolean); if (!v.length) continue;
      if (v.every(function (s) { return parseNum(s) != null && !/^\+?0\d/.test(latin(s)) && !/^\+/.test(s); })) retype(st, c, 'num');
      else if (v.every(function (s) { return parseNum(s, 1) != null && /[%٪]$/.test(s); })) retype(st, c, 'num', '%');
      else if (v.every(function (s) { return parseDate(s); })) retype(st, c, 'date');
    }
  }

  /* ---------- الحساب ---------- */
  function compute(st) {
    var R = st.rows.length, C = st.cols.length, idx = {}, memo = {}, busy = {}, cover = [], r, c;
    st.cols.forEach(function (x, i) { idx[x.id] = i; });
    for (r = 0; r < R; r++) cover.push([]);
    st.mg.forEach(function (m) { for (var i = m.r; i < m.r + m.rs; i++) for (var j = m.c; j < m.c + m.cs; j++) cover[i][j] = i === m.r && j === m.c ? 0 : 1; });
    // سطر عنوان: كلو مدموج، ما كيتحسبش وما كيترقمش
    var full = st.rows.map(function (_, i) { return C > 1 && st.mg.some(function (m) { return m.c === 0 && m.cs === C && i >= m.r && i < m.r + m.rs; }); });
    var no = [], k = 0; for (r = 0; r < R; r++) no.push(full[r] ? null : ++k);

    function val(r, c) {
      var key = r * 100 + c;
      if (key in memo) return memo[key];
      if (busy[key]) return null;
      busy[key] = 1;
      var v = null, col = st.cols[c];
      if (!cover[r][c] && !full[r]) {
        if (col.t === 'num') v = parseNum(st.rows[r][c].v, col.unit === '%');
        else if (col.t === 'no') v = no[r];
        else if (col.t === 'calc') v = formula(r, col);
      }
      delete busy[key];
      return (memo[key] = v);
    }
    function formula(r, col) {
      var of = col.of.map(function (i) { return idx[i]; }).filter(function (i) { return i != null; }), op = col.op;
      if (!of.length) return null;
      if (op === 'yes' || op === 'no') {
        var marks = of.map(function (i) { return cover[r][i] ? '' : st.rows[r][i].v; });
        return marks.some(Boolean) ? marks.filter(function (m) { return m === (op === 'yes' ? 'v' : 'x'); }).length : null;
      }
      var a = of.map(function (i) { return val(r, i); }), have = a.filter(function (v) { return v != null; });
      var add = function (s, v) { return s + v; };
      if (op === 'sum') return have.length ? clean(have.reduce(add, 0)) : null;
      if (op === 'avg') return have.length ? clean(have.reduce(add, 0) / have.length) : null;
      if (op === 'mul') return have.length === of.length ? clean(have.reduce(function (s, v) { return s * v; }, 1)) : null;
      if (op === 'sub') return have.length ? clean((a[0] || 0) - a.slice(1).reduce(function (s, v) { return s + (v || 0); }, 0)) : null;
      if (op === 'div') return of.length === 2 && have.length === 2 && a[1] ? clean(a[0] / a[1]) : null;
      if (op === 'pct') { var t = column(of[0]).reduce(add, 0); return a[0] != null && t ? clean(a[0] / t) : null; }
      if (op === 'run') { // الرصيد: الداخل ناقص الخارج، من الأول حتى هاد السطر
        if (!have.length) return null;
        var s = 0; for (var i = 0; i <= r; i++) s += (val(i, of[0]) || 0) - (of.length > 1 ? val(i, of[1]) || 0 : 0);
        return clean(s);
      }
      return null;
    }
    function column(c) { var out = []; for (var i = 0; i < R; i++) { var v = val(i, c); if (v != null) out.push(v); } return out; }
    function total(c, fn) {
      var col = st.cols[c];
      if (fn === 'count') {
        if (isNum(col)) return column(c).length;
        var n = 0; for (var i = 0; i < R; i++) if (!full[i] && !cover[i][c] && (col.t === 'check' ? st.rows[i][c].v === 'v' : st.rows[i][c].v.trim())) n++;
        return n;
      }
      if (fn === 'wavg') {
        var w = idx[col.by], s = 0, d = 0; if (w == null) return null;
        for (i = 0; i < R; i++) { var x = val(i, c), y = val(i, w); if (x != null && y != null) { s += x * y; d += y; } }
        return d ? clean(s / d) : null;
      }
      return agg(column(c), fn);
    }
    return { val: val, column: column, total: total, cover: cover, full: full, idx: idx };
  }
  function agg(a, fn) {
    if (fn === 'n') return a.length;
    if (!a.length) return fn === 'sum' ? 0 : null;
    var s = clean(a.reduce(function (x, y) { return x + y; }, 0)), m = s / a.length;
    if (fn === 'sum') return s;
    if (fn === 'avg') return clean(m);
    if (fn === 'min') return Math.min.apply(null, a);
    if (fn === 'max') return Math.max.apply(null, a);
    if (fn === 'med') { var b = a.slice().sort(function (x, y) { return x - y; }), h = b.length >> 1; return b.length % 2 ? b[h] : clean((b[h - 1] + b[h]) / 2); }
    if (fn === 'sd') return a.length < 2 ? null : clean(Math.sqrt(a.reduce(function (x, v) { return x + (v - m) * (v - m); }, 0) / (a.length - 1)));
    return null;
  }

  /* ---------- الألوان ---------- */
  function rgb(h) { var n = parseInt(h.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; }
  function mix(h, w, to) { var a = rgb(h), b = rgb(to || '#ffffff'); return '#' + a.map(function (v, i) { return Math.round(v * w + b[i] * (1 - w)).toString(16).padStart(2, '0'); }).join(''); }
  function lum(h) { var a = rgb(h).map(function (v) { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); return .2126 * a[0] + .7152 * a[1] + .0722 * a[2]; }
  function ink(bg) { var l = lum(bg); return 1.05 / (l + .05) >= 3.6 ? '#ffffff' : '#111827'; }
  // نفس اللون ولكن غامق بما يكفي باش يتقرا فوق الأبيض
  function dark(h) { for (var w = 1; w > 0; w -= .1) { var x = mix(h, w, '#000000'); if (1.05 / (lum(x) + .05) >= 4.5) return x; } return '#111827'; }

  /* ---------- الشكل: كل خانة بلونها وحدودها. بحال بحال ف PDF و Word و Excel ---------- */
  var LOOKS = ['grid', 'rows', 'soft', 'line', 'box', 'none'];
  // الحدود: tp فوق، bt تحت، s البداية، e النهاية. القيمة: [اللون، السمك px] ولا null
  function skin(st, kind, p) { // p: {top,bottom,left(أول عمود),right(آخر عمود),odd}
    var c = st.color, k = st.look, thin = [k === 'soft' ? mix(c, .3) : k === 'grid' ? mix(c, .45, '#9aa5a0') : '#cfd8d4', 1], thick = [dark(c), 2], no = null;
    var o = { bg: '', fg: '#111827', b: 0, tp: no, bt: no, s: no, e: no };
    var hd = kind === 'head' || kind === 'grp';
    if (hd) {
      o.b = 1;
      if (k === 'line' || k === 'none') o.fg = dark(c); else if (k === 'soft') { o.bg = mix(c, .14); o.fg = dark(c); } else { o.bg = c; o.fg = ink(c); }
    } else if (kind === 'foot') { o.b = 1; o.bg = k === 'line' || k === 'none' ? '' : mix(c, .12); }
    else if (st.zebra && p.odd) o.bg = mix(c, .06);
    if (kind === 'body' && st.first && p.left) { o.b = 1; if (!o.bg && k !== 'line' && k !== 'none') o.bg = mix(c, .1); }
    if (k === 'grid' || k === 'soft') { o.bt = thin; o.e = thin; if (p.left) o.s = thin; if (p.top) o.tp = thin; if (hd && k === 'grid') { o.e = p.right ? thin : [mix(c, .55), 1]; } }
    else if (k === 'rows') { o.bt = hd ? no : thin; }
    else if (k === 'line') { if (p.top) o.tp = thick; if (p.headEnd) o.bt = [dark(c), 1]; if (p.bottom) o.bt = thick; if (kind === 'foot' && p.footStart) o.tp = [dark(c), 1]; }
    else if (k === 'box') { if (p.top) o.tp = thick; if (p.bottom) o.bt = thick; if (p.left) o.s = thick; if (p.right) o.e = thick; }
    return o;
  }
  function unitText(st, col) { return col.unit && col.unit !== '%' ? ' (' + (col.unit === 'DH' ? ['درهم', 'DH'][L(st)] : col.unit) + ')' : ''; }
  function headText(st, col) { return (col.n + unitText(st, col)).trim(); }
  function align(st, col, x) { return (x && x.al) || col.al || (st.center ? 'c' : isNum(col) || own(['no', 'check', 'date'], col.t) ? 'c' : 's'); }

  // كل الخانات جاهزة للرسم: {t النص، v الرقم، k النوع، r، c، rs، cs، al، bg، fg، b، الحدود}
  function view(st, cx) {
    cx = cx || compute(st);
    var C = st.cols.length, R = st.rows.length, li = L(st), foot = footRows(st, cx), out = { head: [], body: [], foot: [] };
    var put = function (row, kind, x, p) { row.push(Object.assign(skin(st, kind, p), x)); };
    var hasG = st.cols.some(function (c) { return c.g.trim(); });
    if (hasG) {
      var g = [];
      for (var c = 0; c < C;) {
        var n = 1, t = st.cols[c].g.trim();
        if (t) while (c + n < C && st.cols[c + n].g.trim() === t) n++;
        put(g, 'grp', { t: t || headText(st, st.cols[c]), k: 'txt', c: c, cs: n, rs: t ? 1 : 2, al: 'c' }, { top: 1, left: !c, right: c + n === C, headEnd: !t });
        c += n;
      }
      out.head.push(g);
    }
    // بلا سطر العناوين. المبيانات كتحتاجو، فكيبقى معاها
    var bare = st.nohead && !hasG && !st.charts.length, h = [];
    st.cols.forEach(function (col, i) {
      if (hasG && !col.g.trim()) return;
      put(h, 'head', { t: headText(st, col), k: 'txt', c: i, cs: 1, rs: 1, al: own(['grid', 'soft'], st.look) ? 'c' : align(st, col) }, { top: !hasG, left: !i, right: i === C - 1, headEnd: 1 });
    });
    if (!bare) out.head.push(h);
    st.rows.forEach(function (row, r) {
      var a = [];
      row.forEach(function (x, c) {
        if (cx.cover[r][c]) return;
        var col = st.cols[c], m = mergeAt(st, r, c) || { rs: 1, cs: 1 }, v = cx.val(r, c), k = v != null ? 'num' : 'txt', t = x.v;
        if (col.t === 'no' && !cx.full[r]) t = v == null ? '' : String(v);
        else if (col.t === 'calc' && !cx.full[r]) t = fmt(v, col, st.lang);
        else if (col.t === 'num' && v != null) t = fmt(v, col, st.lang);
        else if (col.t === 'date' && parseDate(t)) { t = dateText(t); k = 'num'; }
        else if (col.t === 'check' && !cx.full[r]) { k = t ? 'chk' : 'txt'; }
        var o = { t: t, k: k, v: v, r: r, c: c, rs: m.rs, cs: m.cs, al: cx.full[r] && !x.al ? 'c' : align(st, col, x) };
        put(a, 'body', o, { top: bare && !r, bottom: r + m.rs === R && !foot.length, left: !c, right: c + m.cs === C, odd: r % 2 });
        o = a[a.length - 1];
        if (k === 'chk' && x.v === 'x') o.fg = '#b42318';
        if (x.bg) { o.bg = x.bg; o.fg = ink(x.bg); } if (x.fg) o.fg = x.fg; if (x.b) o.b = 1;
      });
      out.body.push(a);
    });
    foot.forEach(function (f, i) {
      var a = [];
      f.cells.forEach(function (x) { put(a, 'foot', x, { footStart: !i, bottom: i === foot.length - 1, left: !x.c, right: x.c + x.cs === C }); });
      out.foot.push(a);
    });
    return out;
  }
  function taxCol(st) { for (var i = st.cols.length - 1; i >= 0; i--) if (isNum(st.cols[i]) && own(st.cols[i].tot, 'sum')) return i; return -1; }
  function footRows(st, cx) {
    var li = L(st), out = [], C = st.cols.length, tc = st.tva == null ? -1 : taxCol(st);
    var line = function (fn, label, at, value) { // at: الأعمدة اللي فيها قيمة
      var cells = [], first = at[0], c = 0;
      if (first > 0) { cells.push({ t: label, k: 'txt', c: 0, cs: first, rs: 1, al: 's', label: 1 }); c = first; }
      var free = first === 0 ? st.cols.findIndex(function (_, i) { return !own(at, i); }) : -1;
      for (; c < C; c++) {
        var v = own(at, c) ? value(c) : null, col = st.cols[c], as = fn === 'count' ? { unit: '', dec: 0 } : col, t = own(at, c) ? fmt(v, as, st.lang) : '';
        if (c === free) cells.push({ t: label, k: 'txt', c: c, cs: 1, rs: 1, al: 's', label: 1 });
        else if (!c && free < 0 && first === 0) cells.push({ t: label + ': ' + t, k: 'txt', v: v, c: c, cs: 1, rs: 1, al: align(st, col), fn: fn, col: c, pre: label + ': ' });
        else cells.push({ t: t, k: v == null ? 'txt' : 'num', v: v, c: c, cs: 1, rs: 1, al: align(st, col), fn: own(at, c) ? fn : '', col: c });
      }
      out.push({ fn: fn, cells: cells });
    };
    FN.forEach(function (fn) {
      var at = []; st.cols.forEach(function (c, i) { if (own(c.tot, fn) && own(totals(c), fn)) at.push(i); });
      if (!at.length) return;
      line(fn, fn === 'sum' && tc >= 0 ? TAX_LABEL[0][li] : FN_LABEL[fn][li], at, function (c) { return cx.total(c, fn); });
      if (fn === 'sum' && tc >= 0) {
        var base = cx.total(tc, 'sum'), tax = round(base * st.tva / 100, 2);
        line('tax', TAX_LABEL[1][li] + ' ' + String(st.tva).replace('.', ',') + (li ? NB : '') + '%', [tc], function () { return tax; });
        line('ttc', TAX_LABEL[2][li], [tc], function () { return clean(base + tax); });
      }
    });
    return out;
  }

  // جدول صغير (إحصائيات ولا تكرارات) بنفس الشكل
  function mini(st, head, rows, lastFoot) {
    var n = rows.length, C = head.length, row = function (r, kind, i) {
      return r.map(function (x, c) {
        var o = typeof x === 'object' ? x : { t: x };
        return Object.assign(skin(st, kind, { top: kind === 'head', headEnd: kind === 'head', bottom: i === n - 1, footStart: kind === 'foot', left: !c, right: c === C - 1, odd: i % 2 }),
          { t: o.t, v: o.v, k: o.v == null ? 'txt' : 'num', c: c, r: i, cs: 1, rs: 1, al: c && kind !== 'head' || kind === 'head' ? 'c' : 's' });
      });
    };
    return {
      head: [row(head, 'head', 0)],
      body: rows.slice(0, lastFoot ? n - 1 : n).map(function (r, i) { return row(r, 'body', i); }),
      foot: lastFoot ? [row(rows[n - 1], 'foot', n - 1)] : [],
      w: head.map(function (_, i) { return i ? 74 / (C - 1) : 26; })
    };
  }
  function statCols(st) { return st.stats.on ? st.cols.filter(function (c) { return isNum(c) && (!st.stats.of.length || own(st.stats.of, c.id)); }) : []; }
  function statsView(st, cx) {
    var li = L(st), cols = statCols(st);
    if (!cols.length) return null;
    return mini(st, [STAT_LABEL.name[li]].concat(STATS.map(function (k) { return STAT_LABEL[k][li]; })), cols.map(function (c) {
      var a = cx.column(cx.idx[c.id]);
      return [headText(st, c)].concat(STATS.map(function (k) {
        var v = a.length ? agg(a, k) : k === 'n' ? 0 : null;
        return { t: k === 'n' ? String(v) : fmt(v, own(['avg', 'med', 'sd'], k) ? { unit: c.unit, dec: c.dec ? c.dec : null } : c, st.lang) || '-', v: v };
      }));
    }));
  }

  /* ---------- أرقام المبيان ---------- */
  function shown(st, cx, r, c) {
    var col = st.cols[c], t = st.rows[r][c].v;
    if (isNum(col) || col.t === 'no') return fmt(cx.val(r, c), col, st.lang) || (col.t === 'num' ? t.trim() : '');
    if (col.t === 'date') return dateText(t);
    if (col.t === 'check') return t === 'v' ? ['نعم', 'Oui'][L(st)] : t === 'x' ? ['لا', 'Non'][L(st)] : '';
    return t.replace(/\s+/g, ' ').trim();
  }
  function chartData(st, ch, cx) {
    cx = cx || compute(st);
    var xi = ch.x ? colAt(st, ch.x) : -1, rows = [], li = L(st), r, pie = ch.t === 'pie' || ch.t === 'donut';
    if (ch.m === 'cnt') {
      if (xi < 0) return null;
      var keys = [], count = {}, first = {};
      for (r = 0; r < st.rows.length; r++) {
        if (cx.full[r] || cx.cover[r][xi]) continue;
        var s = shown(st, cx, r, xi); if (!s) continue;
        var low = s.toLowerCase(); // Oui و oui جواب واحد
        if (!Object.prototype.hasOwnProperty.call(first, low)) { first[low] = s; count[s] = 0; keys.push(s); }
        count[first[low]]++;
      }
      if (!keys.length) return null;
      var num = isNum(st.cols[xi]), order = {}; keys.forEach(function (k, i) { order[k] = num ? parseNum(k, st.cols[xi].unit === '%') : i; });
      keys.sort(function (a, b) { return num ? order[a] - order[b] : count[b] - count[a] || order[a] - order[b]; });
      return fold({ cats: keys, series: [{ n: FREQ_LABEL[1][li], v: keys.map(function (k) { return count[k]; }), col: { unit: '', dec: 0 } }], cnt: 1, of: st.cols[xi].n });
    }
    var ys = ch.y.map(function (i) { return colAt(st, i); }).filter(function (i) { return i >= 0 && isNum(st.cols[i]); });
    if (pie) ys = ys.slice(0, 1); else ys = ys.slice(0, 8);
    if (!ys.length) return null;
    for (r = 0; r < st.rows.length; r++) if (!cx.full[r] && ys.some(function (c) { return cx.val(r, c) != null; })) rows.push(r);
    if (!rows.length) return null;
    var d = {
      cats: rows.map(function (r) { return xi >= 0 && !cx.cover[r][xi] ? shown(st, cx, r, xi) : xi >= 0 ? '' : String(r + 1); }), rows: rows, x: xi,
      series: ys.map(function (c) { return { n: headText(st, st.cols[c]) || String(c + 1), v: rows.map(function (r) { return cx.val(r, c); }), col: st.cols[c], c: c }; })
    };
    return fold(d);
    // الدائرة: 8 أجزاء على الأكثر، والباقي كيتجمع ف "أخرى"
    function fold(d) {
      if (!pie) return d;
      var v = d.series[0].v, a = v.map(function (x, i) { return { x: x, i: i }; }).filter(function (o) { return o.x > 0; });
      d.neg = v.some(function (x) { return x < 0; });
      if (a.length > 8) {
        var top = a.slice().sort(function (p, q) { return q.x - p.x; }).slice(0, 7), keep = a.filter(function (o) { return own(top, o); });
        var rest = clean(a.filter(function (o) { return !own(top, o); }).reduce(function (s, o) { return s + o.x; }, 0));
        d.cats = keep.map(function (o) { return d.cats[o.i]; }).concat([['أخرى', 'Autres'][li]]); d.series[0].v = keep.map(function (o) { return o.x; }).concat([rest]); d.folded = 1;
      } else { if (a.length < v.length) d.folded = 1; d.cats = a.map(function (o) { return d.cats[o.i]; }); d.series[0].v = a.map(function (o) { return o.x; }); }
      return a.length ? d : null;
    }
  }
  function freqView(st, ch, cx) {
    var d = chartData(st, { t: 'bar', m: 'cnt', x: ch.x }, cx), li = L(st); if (!d) return null;
    var v = d.series[0].v, t = v.reduce(function (a, b) { return a + b; }, 0), P = { unit: '%', dec: 1 };
    return mini(st, [d.of || FREQ_LABEL[0][li], FREQ_LABEL[1][li], FREQ_LABEL[2][li]], d.cats.map(function (c, i) {
      return [c, { t: String(v[i]), v: v[i] }, { t: fmt(v[i] / t, P, st.lang), v: v[i] / t }];
    }).concat([[FREQ_LABEL[3][li], { t: String(t), v: t }, { t: fmt(1, { unit: '%', dec: 0 }, st.lang), v: 1 }]]), true);
  }

  /* ---------- عرض الأعمدة (نسب مئوية) والخط اللي كيدخل ---------- */
  function widths(st, avail, vw) {
    var body = vw.body, f = function (s) { return Array.from(s).length; };
    var word = function (s) { return s.split(/[\s\u2028]+/).reduce(function (m, w) { return Math.max(m, f(w)); }, 0); };
    var min = [], want = [];
    st.cols.forEach(function (col, c) {
      var h = headText(st, col), lo = word(h) * 1.08, long = Math.min(f(h), 16);
      body.concat(vw.foot).forEach(function (row) {
        row.forEach(function (x) {
          if (x.c !== c || x.cs > 1 || !x.t) return;
          var one = x.k === 'num'; // الأرقام والتواريخ ما كيتقسموش
          lo = Math.max(lo, x.k === 'chk' ? 2 : one ? f(x.t) * (x.b ? 1.08 : 1) : Math.min(word(x.t), 22)); long = Math.max(long, x.k === 'chk' ? 2 : f(x.t));
        });
      });
      var need = col.t === 'no' ? 2 : col.t === 'check' ? 3 : col.t === 'date' ? 10 : isNum(col) ? 6 : 7;
      min.push(Math.max(lo, need)); want.push(Math.max(lo, need, Math.min(long, 45)) * col.k);
    });
    // أعمدة متساوية: اللي عندهم نفس الحجم المختار. وخانات ✓ ديما متساوية
    var key = function (c) { return st.eq ? c.k : c.t === 'check' ? 'v' + c.k : c.id; }, top = {};
    st.cols.forEach(function (c, i) { var t = top[key(c)] = top[key(c)] || [0, 0]; t[0] = Math.max(t[0], min[i]); t[1] = Math.max(t[1], want[i]); });
    st.cols.forEach(function (c, i) { min[i] = top[key(c)][0]; want[i] = top[key(c)][1]; });
    var CH = .6, PADX = 18, fs = st.fs, C = st.cols.length, sum = function (a) { return a.reduce(function (x, y) { return x + y; }, 0); };
    var fits = function (z) { return sum(min) * CH * z + PADX * C <= avail; };
    while (fs > 8 && !fits(fs)) fs -= .5;
    var lo = min.map(function (m) { return m * CH * fs + PADX; }), extra = avail - sum(lo), w;
    if (extra <= 0) { var t = sum(lo); w = lo.map(function (x) { return x / t; }); }
    else { var g = want.map(function (x, i) { return Math.max(x * CH * fs + PADX - lo[i], 0) + 6 * st.cols[i].k; }), tg = sum(g); w = lo.map(function (x, i) { return (x + extra * g[i] / tg) / avail; }); }
    return { w: w.map(function (x) { return x * 100; }), fs: fs, tight: fs < st.fs };
  }

  /* نص ==> أجزاء: الحروف اللاتينية والأرقام وسط العربية كتبقى من اليسار لليمين */
  var LTR = /[A-Za-zÀ-ɏ0-9+](?:[A-Za-zÀ-ɏ0-9 .,:;\/@+_'’°%&#=?~()\u00a0-]*[A-Za-zÀ-ɏ0-9%])?/g;
  function runs(s, lang) {
    s = String(s);
    if (lang === 'fr') return [{ s: s }];
    if (/^[-+\d\u00a0.,%\/:]*\d[\d\u00a0.,%\/:]*$/.test(s)) return [{ s: s, l: 1 }]; // رقم سالب: الناقص كيبقى على اليسار
    var out = [], at = 0, m; LTR.lastIndex = 0;
    while ((m = LTR.exec(s))) { if (m.index > at) out.push({ s: s.slice(at, m.index) }); out.push({ s: m[0], l: 1 }); at = m.index + m[0].length; }
    if (at < s.length) out.push({ s: s.slice(at) });
    return out;
  }

  return {
    MAX_ROWS: MAX_ROWS, MAX_COLS: MAX_COLS, MAX_TEXT: MAX_TEXT, FN: FN, FN_LABEL: FN_LABEL, LOOKS: LOOKS, STATS: STATS, STAT_LABEL: STAT_LABEL, FREQ_LABEL: FREQ_LABEL,
    parseNum: parseNum, fmt: fmt, round: round, clean: clean, parseDate: parseDate, dateText: dateText, blank: blank, newCol: newCol, cell: cell, colAt: colAt, isNum: isNum,
    mergeAt: mergeAt, grow: grow, merge: merge, split: split, insRow: insRow, delRow: delRow, insCol: insCol, delCol: delCol, move: move, dupRow: dupRow,
    normalize: normalize, retype: retype, totals: totals, depends: depends, parseTsv: parseTsv, paste: paste, guessTypes: guessTypes,
    compute: compute, agg: agg, view: view, headText: headText, taxCol: taxCol, statCols: statCols, statsView: statsView, chartData: chartData, freqView: freqView, widths: widths,
    mix: mix, ink: ink, dark: dark, runs: runs
  };
});
