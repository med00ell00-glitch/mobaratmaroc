/* رسم المبيان: كيحسب الأشكال والكتابة مرة وحدة، وكيتستعملو فالمعاينة و PDF (SVG)
 * وف Word وصورة PNG (canvas). الأرقام كلها على محور واحد. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./table-model'));
  else root.TableChart = factory(root.TableModel);
})(typeof self !== 'undefined' ? self : this, function (M) {
  'use strict';

  // ترتيب ثابت ومجرب مع عمى الألوان: ما يتبدلش الترتيب
  var PALETTE = ['#257de0', '#f47230', '#00b894', '#f2a600', '#ee7fac', '#008a17', '#6a4ce2', '#ec4647'];
  var INK = '#1f2937', MUTED = '#5b6470', GRID = '#e3e7ea', AXIS = '#aab3ba';
  var TYPES = ['bar', 'hbar', 'stack', 'line', 'area', 'pie', 'donut'];

  var n = function (v) { return String(Math.round(v * 100) / 100); };
  function colorOf(st, ch, i, count) {
    if (ch.cols && ch.cols[i]) return ch.cols[i];
    if (count === 1) return st.color;
    if (ch.pal === 'mono') return M.mix(st.color, 1 - .78 * i / Math.max(count - 1, 1));
    return PALETTE[i % 8];
  }
  function ticks(lo, hi) {
    if (lo === hi) { if (hi > 0) lo = 0; else if (lo < 0) hi = 0; else hi = 1; }
    var raw = (hi - lo) / 5, p = Math.pow(10, Math.floor(Math.log10(raw))), s = [1, 2, 2.5, 5, 10].filter(function (k) { return k * p >= raw * .999; })[0] * p;
    var a = Math.floor(lo / s + 1e-9), b = Math.ceil(hi / s - 1e-9), out = [];
    for (var i = a; i <= b; i++) out.push(M.clean(i * s));
    return out;
  }
  // عمود بزوايا مدورة فالطرف وقاعدة مربعة
  function barPath(x, y, w, h, dir) {
    var r = Math.min(4, w / 2, h / 2), x2 = x + w, y2 = y + h, P = function () { return Array.prototype.map.call(arguments, function (a) { return typeof a === 'number' ? n(a) : a; }).join(' '); };
    if (dir === 'up') return P('M', x, y2, 'L', x, y + r, 'A', r, r, 0, 0, 1, x + r, y, 'L', x2 - r, y, 'A', r, r, 0, 0, 1, x2, y + r, 'L', x2, y2, 'Z');
    if (dir === 'down') return P('M', x, y, 'L', x2, y, 'L', x2, y2 - r, 'A', r, r, 0, 0, 1, x2 - r, y2, 'L', x + r, y2, 'A', r, r, 0, 0, 1, x, y2 - r, 'Z');
    if (dir === 'right') return P('M', x, y, 'L', x2 - r, y, 'A', r, r, 0, 0, 1, x2, y + r, 'L', x2, y2 - r, 'A', r, r, 0, 0, 1, x2 - r, y2, 'L', x, y2, 'Z');
    if (dir === 'left') return P('M', x2, y, 'L', x + r, y, 'A', r, r, 0, 0, 0, x, y + r, 'L', x, y2 - r, 'A', r, r, 0, 0, 0, x + r, y2, 'L', x2, y2, 'Z');
    return P('M', x, y, 'L', x2, y, 'L', x2, y2, 'L', x, y2, 'Z');
  }
  function circle(x, y, r) { return 'M ' + n(x - r) + ' ' + n(y) + ' A ' + n(r) + ' ' + n(r) + ' 0 1 1 ' + n(x + r) + ' ' + n(y) + ' A ' + n(r) + ' ' + n(r) + ' 0 1 1 ' + n(x - r) + ' ' + n(y) + ' Z'; }

  /* W: العرض. measure(نص، قياس، غليظ) ==> العرض بالبيكسل. كيرجع null إلا ما كاين ما يترسم */
  function layout(st, ch, W, measure, cx) {
    var d = M.chartData(st, ch, cx);
    if (!d) return null;
    var fr = st.lang === 'fr', rtl = !fr, P = [], T = [], pie = ch.t === 'pie' || ch.t === 'donut', S = d.series, N = d.cats.length;
    var path = function (dd, fill, o) { P.push(Object.assign({ d: dd, fill: fill || '' }, o)); };
    var text = function (x, y, s, z, a, o) { if (s) T.push(Object.assign({ x: x, y: y, s: s, z: z, a: a, c: INK }, o)); };
    // البداية (يمين فالعربية): X كيقلب المحور الأفقي
    var X = function (x) { return rtl ? W - x : x; }, A = { s: rtl ? 'e' : 's', e: rtl ? 's' : 'e' };
    var cut = function (s, w, z, b) { if (measure(s, z, b) <= w) return s; var a = Array.from(s); while (a.length > 1 && measure(a.join('') + '…', z, b) > w) a.pop(); return a.join('').trim() + '…'; };
    var wrap = function (s, w, z, max) {
      var out = [], cur = '';
      s.split(' ').forEach(function (k) { var t = cur ? cur + ' ' + k : k; if (cur && measure(t, z) > w) { out.push(cur); cur = k; } else cur = t; });
      out.push(cur);
      if (out.length > max) out = out.slice(0, max - 1).concat([out.slice(max - 1).join(' ')]);
      return out.map(function (x) { return cut(x, w, z); });
    };
    var F = function (v, col) { return M.fmt(v, { unit: col.unit, dec: col.dec != null && col.dec > 0 && v === Math.round(v) ? 0 : col.dec }, st.lang); };
    var y = 6;
    if (ch.n) { wrap(ch.n, W - 20, 16, 2).forEach(function (s) { text(W / 2, y + 13, s, 16, 'm', { b: 1 }); y += 24; }); }

    if (pie) {
      var v = S[0].v, tot = v.reduce(function (a, b) { return a + b; }, 0), R = Math.min(W < 420 ? 82 : 105, W * .24), cxx = X(W * .27), rows = N, rh = 24, H = Math.max(2 * R + 20, rows * rh + 10), cy = y + H / 2, a = -Math.PI / 2;
      var pc = function (x) { return M.fmt(x / tot, { unit: '%', dec: M.round(x / tot * 100, 0) === M.round(x / tot * 100, 1) ? 0 : 1 }, st.lang); };
      v.forEach(function (x, i) {
        var c = colorOf(st, ch, i, N), da = x / tot * 2 * Math.PI, b = a + da, r0 = ch.t === 'donut' ? R * .58 : 0, p = function (r, t) { return n(cxx + r * Math.cos(t)) + ' ' + n(cy + r * Math.sin(t)); }, big = da > Math.PI ? 1 : 0, o = { stroke: '#ffffff', sw: 2 };
        if (N === 1) { path(circle(cxx, cy, R), c); if (r0) path(circle(cxx, cy, r0), '#ffffff'); }
        else path(r0 ? 'M ' + p(R, a) + ' A ' + n(R) + ' ' + n(R) + ' 0 ' + big + ' 1 ' + p(R, b) + ' L ' + p(r0, b) + ' A ' + n(r0) + ' ' + n(r0) + ' 0 ' + big + ' 0 ' + p(r0, a) + ' Z'
          : 'M ' + n(cxx) + ' ' + n(cy) + ' L ' + p(R, a) + ' A ' + n(R) + ' ' + n(R) + ' 0 ' + big + ' 1 ' + p(R, b) + ' Z', c, o);
        var mid = a + da / 2, rr = r0 ? (R + r0) / 2 : R * .66;
        if (ch.vals && da * rr > 34 && N > 1) text(cxx + rr * Math.cos(mid), cy + rr * Math.sin(mid), pc(x), 12, 'm', { b: 1, c: M.ink(c) });
        a = b;
        // اللائحة: اسم + النسبة، باش ما يبقاش اللون بوحدو
        var ly = cy - rows * rh / 2 + rh * (i + .5), lx = W * .54;
        path(barPath(rtl ? X(lx) - 13 : lx, ly - 6.5, 13, 13), c);
        var tail = pc(x) + (d.cnt ? '' : ''), tw = measure(tail, 13, 1);
        text(X(W - 6), ly, tail, 13, A.e, { b: 1 });
        text(X(lx + 21), ly, cut(d.cats[i] || '-', W - 6 - lx - 21 - tw - 12, 13), 13, A.s);
      });
      return { w: W, h: Math.ceil(y + H + 8), paths: P, texts: T, data: d };
    }

    // مفتاح الألوان
    if (S.length > 1) {
      var lines = [[]], w = 0;
      S.forEach(function (s, i) { var t = cut(s.n, W * .6, 13), k = measure(t, 13) + 36; if (w + k > W - 20 && lines[lines.length - 1].length) { lines.push([]); w = 0; } lines[lines.length - 1].push({ t: t, k: k, i: i }); w += k; });
      lines.forEach(function (L) {
        var x = (W - L.reduce(function (a, b) { return a + b.k; }, 0)) / 2;
        L.forEach(function (e) { path(barPath(rtl ? X(x + 2) - 12 : x + 2, y + 5, 12, 12), colorOf(st, ch, e.i, S.length)); text(X(x + 20), y + 11, e.t, 13, A.s); x += e.k; });
        y += 23;
      });
      y += 3;
    }
    var stack = ch.t === 'stack', all = [], i, j, col = S[0].col;
    var mixed = S.some(function (s) { return (s.col.unit === '%') !== (col.unit === '%'); });
    for (i = 0; i < N; i++) {
      var pos = 0, neg = 0;
      S.forEach(function (s) { var v = s.v[i]; if (v == null) return; if (stack) { if (v > 0) pos += v; else neg += v; } else all.push(v); });
      if (stack) all.push(pos, neg);
    }
    var lo = Math.min.apply(null, all), hi = Math.max.apply(null, all), isLine = ch.t === 'line' || ch.t === 'area';
    // الأعمدة دائما من الصفر. الخطوط كيقدرو يقربو للقيم إلا كانت بعيدة عليه
    if (!isLine || ch.t === 'area' || lo < 0 || lo < (hi - lo) * 1.5) { lo = Math.min(lo, 0); hi = Math.max(hi, 0); }
    var tk = ticks(lo, hi), t0 = tk[0], t1 = tk[tk.length - 1], tf = function (v) { return M.fmt(v, { unit: mixed ? '' : col.unit, dec: null }, st.lang); };
    var vf = function (v, s) { return F(v, s.col); };

    if (ch.t === 'hbar') {
      var th = Math.min(22, S.length > 1 ? 14 : 20), bh = Math.max(S.length * (th + 2) + 12, 30), lab = 0;
      d.cats.forEach(function (c) { lab = Math.max(lab, measure(c, 13)); }); lab = Math.min(lab, W * .34);
      var vw = 0; if (ch.vals) S.forEach(function (s) { s.v.forEach(function (v) { if (v != null) vw = Math.max(vw, measure(vf(v, s), 12, 1)); }); });
      var negs = t0 < 0 ? vw + 8 : 0, x0 = lab + 16 + negs, x1 = W - vw - 16, sx = function (v) { return x0 + (v - t0) / (t1 - t0) * (x1 - x0); }, top = y + 4, bot = top + N * bh;
      var every = Math.max(1, Math.ceil((measure(tf(t1), 12) + 12) / ((x1 - x0) / Math.max(1, tk.length - 1))));
      tk.forEach(function (v, q) { path(barPath(X(sx(v)) - .5, top, 1, bot - top), v === 0 ? AXIS : GRID); if (q % every === 0) text(X(sx(v)), bot + 12, tf(v), 12, 'm', { c: MUTED }); });
      d.cats.forEach(function (c, i) {
        text(X(x0 - negs - 10), top + bh * (i + .5), cut(c, lab, 13), 13, A.e);
        S.forEach(function (s, j) {
          var v = s.v[i]; if (v == null) return;
          var by = top + bh * i + (bh - S.length * (th + 2) + 2) / 2 + j * (th + 2), a = sx(0), b = sx(v), len = Math.abs(b - a), fwd = v >= 0;
          if (len > .3) path(barPath(X(rtl ? Math.max(a, b) : Math.min(a, b)), by, len, th, fwd === !rtl ? 'right' : 'left'), colorOf(st, ch, j, S.length));
          if (ch.vals) text(X(b + (fwd ? 6 : -6)), by + th / 2, vf(v, s), 12, fwd ? A.s : A.e, { b: 1 });
        });
      });
      return { w: W, h: Math.ceil(bot + 26), paths: P, texts: T, data: d };
    }

    var H2 = ch.h || (ch.size === 's' ? 190 : 235), ax = 0;
    tk.forEach(function (v) { ax = Math.max(ax, measure(tf(v), 12)); });
    var L0 = ax + 14, R0 = W - 8, ptop = y + (ch.vals ? 18 : 8), pbot = ptop + H2, slot = (R0 - L0) / N, sy = function (v) { return pbot - (v - t0) / (t1 - t0) * (pbot - ptop); };
    tk.forEach(function (v) { path(barPath(rtl ? X(R0) : L0, sy(v) - .5, R0 - L0, 1), v === 0 ? AXIS : GRID); text(X(L0 - 8), sy(v), tf(v), 12, A.e, { c: MUTED }); });
    var mx = function (i) { return X(L0 + slot * (i + .5)); };
    // أسماء تحت المحور: سطرين ولا ثلاثة، وإلا ضاق المكان كنبينو واحد من كل كذا
    var step = Math.max(1, Math.ceil(34 / slot)), deep = 1;
    d.cats.forEach(function (c, i) {
      if (i % step) return;
      var L = wrap(c, slot * step - 6, 12, 3); deep = Math.max(deep, L.length);
      L.forEach(function (s, k) { text(mx(i), pbot + 15 + k * 16, s, 12, 'm'); });
    });
    if (isLine) {
      S.forEach(function (s, j) {
        var c = colorOf(st, ch, j, S.length), seg = [], segs = [seg];
        s.v.forEach(function (v, i) { if (v == null) { if (seg.length) segs.push(seg = []); } else seg.push([mx(i), sy(v)]); });
        segs.forEach(function (q) {
          if (!q.length) return;
          var l = q.map(function (p, i) { return (i ? 'L ' : 'M ') + n(p[0]) + ' ' + n(p[1]); }).join(' ');
          if (ch.t === 'area' && q.length > 1) path(l + ' L ' + n(q[q.length - 1][0]) + ' ' + n(sy(0)) + ' L ' + n(q[0][0]) + ' ' + n(sy(0)) + ' Z', c, { op: .12 });
          if (q.length > 1) path(l, '', { stroke: c, sw: 2.2 });
        });
        if (N <= 40) s.v.forEach(function (v, i) { if (v != null) { path(circle(mx(i), sy(v), 5.5), '#ffffff'); path(circle(mx(i), sy(v), 4), c); } });
      });
      // القيم فوق النقط: غير ملي كاينة سلسلة وحدة وكاين المكان
      if (ch.vals && S.length === 1) {
        var lw = Math.max.apply(null, S[0].v.map(function (v) { return v == null ? 0 : measure(vf(v, S[0]), 12, 1); })) + 6, sk = Math.max(1, Math.ceil(lw / slot));
        S[0].v.forEach(function (v, i) { if (v != null && i % sk === 0) text(mx(i), sy(v) - 13, vf(v, S[0]), 12, 'm', { b: 1 }); });
      }
    } else {
      var g = stack ? 1 : S.length, bw = Math.min(stack || g === 1 ? 46 : 30, (slot * .76 - 2 * (g - 1)) / g), need = 0;
      bw = Math.max(bw, 1.5);
      S.forEach(function (s) { s.v.forEach(function (v) { if (v != null) need = Math.max(need, measure(vf(v, s), 11.5, 1)); }); });
      for (i = 0; i < N; i++) {
        var up = 0, dn = 0, sumv = 0, any = false;
        for (j = 0; j < S.length; j++) {
          var v2 = S[j].v[i]; if (v2 == null) continue;
          var c2 = colorOf(st, ch, j, S.length);
          if (stack) {
            var from = v2 >= 0 ? up : dn, to = from + v2, ya = sy(Math.max(from, to)), yb = sy(Math.min(from, to)); if (v2 >= 0) up = to; else dn = to; sumv += v2; any = true;
            var hh = yb - ya - (from ? 2 : 0);
            if (hh > .3) path(barPath(mx(i) - bw / 2, v2 >= 0 ? ya : ya + (from ? 2 : 0), bw, hh), c2);
            if (ch.vals && hh > 17 && need < bw - 4) text(mx(i), ya + hh / 2, vf(v2, S[j]), 11.5, 'm', { b: 1, c: M.ink(c2) });
          } else {
            var off = (j - (g - 1) / 2) * (bw + 2), bx = mx(i) + (rtl ? -off : off) - bw / 2, y0 = sy(0), y1 = sy(v2);
            if (Math.abs(y0 - y1) > .3) path(barPath(bx, Math.min(y0, y1), bw, Math.abs(y0 - y1), v2 >= 0 ? 'up' : 'down'), c2);
            if (ch.vals && need < (g === 1 ? slot - 4 : bw + 2)) text(bx + bw / 2, v2 >= 0 ? y1 - 9 : y1 + 9, vf(v2, S[j]), 11.5, 'm', { b: 1 });
          }
        }
        if (stack && any && ch.vals && need * 1.15 < slot - 4) text(mx(i), sy(up) - 9, M.fmt(sumv, { unit: mixed ? '' : col.unit, dec: null }, st.lang), 11.5, 'm', { b: 1 });
      }
    }
    return { w: W, h: Math.ceil(pbot + 10 + deep * 16 + 8), paths: P, texts: T, data: d };
  }

  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  // SVG للأشكال، و HTML للكتابة باش الحروف العربية يتقراو مزيان من PDF
  // k: تكبير (الشرائح)
  function html(g, lang, k) {
    k = k || 1;
    return '<div class="chw" style="width:' + n(g.w * k) + 'px;height:' + n(g.h * k) + 'px"><svg class="ch" width="' + n(g.w * k) + '" height="' + n(g.h * k) + '" viewBox="0 0 ' + g.w + ' ' + g.h + '">' + g.paths.map(function (p) {
      return '<path d="' + p.d + '" fill="' + (p.fill || 'none') + '"' + (p.op ? ' fill-opacity="' + p.op + '"' : '') + (p.stroke ? ' stroke="' + p.stroke + '" stroke-width="' + p.sw + '" stroke-linejoin="round" stroke-linecap="round"' : '') + '/>';
    }).join('') + '</svg>' + g.texts.map(function (t) {
      var b = 700 * k, tx = t.x * k, x = t.a === 's' ? tx : t.a === 'e' ? tx - b : tx - b / 2;
      return '<div class="cht" style="left:' + n(x) + 'px;top:' + n((t.y - 12) * k) + 'px;width:' + b + 'px;text-align:' + (t.a === 's' ? 'left' : t.a === 'e' ? 'right' : 'center') + ';font-size:' + n(t.z * k) + 'px;' + (k === 1 ? '' : 'line-height:' + n(24 * k) + 'px;') + 'color:' + t.c + (t.b ? ';font-weight:700' : '') + '">' +
        M.runs(t.s, lang).map(function (r) { return r.l ? '<bdi dir="ltr">' + esc(r.s) + '</bdi>' : esc(r.s); }).join('') + '</div>';
    }).join('') + '</div>';
  }
  function draw(g, ctx, family, lang) {
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, g.w, g.h);
    g.paths.forEach(function (p) {
      var q = new Path2D(p.d);
      if (p.fill) { ctx.globalAlpha = p.op || 1; ctx.fillStyle = p.fill; ctx.fill(q); ctx.globalAlpha = 1; }
      if (p.stroke) { ctx.strokeStyle = p.stroke; ctx.lineWidth = p.sw; ctx.lineJoin = ctx.lineCap = 'round'; ctx.stroke(q); }
    });
    ctx.textBaseline = 'middle';
    g.texts.forEach(function (t) {
      ctx.font = (t.b ? 700 : 400) + ' ' + t.z + 'px ' + family; ctx.fillStyle = t.c;
      ctx.direction = lang === 'fr' || /^[-\d]/.test(t.s) && !/[\u0600-\u06FF]/.test(t.s) ? 'ltr' : 'rtl';
      ctx.textAlign = t.a === 's' ? 'left' : t.a === 'e' ? 'right' : 'center';
      ctx.fillText(t.s, t.x, t.y + 1);
    });
  }
  return { TYPES: TYPES, PALETTE: PALETTE, colorOf: colorOf, layout: layout, html: html, draw: draw };
});
