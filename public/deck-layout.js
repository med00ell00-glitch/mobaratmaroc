/* محرك الشرائح: كيحسب البلاصة والقياس ديال كل عنصر مرة وحدة (1280×720)،
 * ونفس الحساب كيتستعمل فالمعاينة و PDF (HTML) وف PowerPoint (deck-pptx.js).
 * كنحسبو بحال شريحة من اليسار، وفالعربية كنقلبوها كاملة فالآخر. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./table-model'), require('./table-chart'), require('./deck-templates'));
  else root.DeckLayout = factory(root.TableModel, root.TableChart, root.DeckTemplates);
})(typeof self !== 'undefined' ? self : this, function (M, Chart, T) {
  'use strict';

  var W = 1280, H = 720, LH = 1.34;
  // [اللون الرئيسي، اللون الثاني]
  var COLORS = [['#0b6b50', '#d9a441'], ['#1f3a68', '#e0a030'], ['#1d5fbf', '#f28c38'], ['#8a1f3d', '#c99a4b'], ['#5b3a9b', '#e58fb1'], ['#0f6f78', '#f0a35e'], ['#374151', '#2f9e8f'], ['#a8492a', '#2f6f73']];
  var LOOKS = [['panel', ['أكاديمي', 'Académique']], ['band', ['شريط ملون', 'Bandeau']], ['side', ['عمود جانبي', 'Colonne']], ['soft', ['ناعم', 'Doux']], ['classic', ['كلاسيكي', 'Classique']], ['dark', ['داكن', 'Sombre']]];

  function palette(st) {
    var a = M.dark(st.color), dk = st.look === 'dark', b = st.color2 || '#d9a441';
    var P = { acc: a, acc2: b, bg: '#ffffff', ink: '#1b2430', mut: '#5b6674', card: M.mix(a, .07), line: M.mix(a, .22), title: a, onAcc: '#ffffff', soft: M.mix(a, .55, '#ffffff') };
    if (st.look === 'soft') { P.bg = M.mix(a, .08); P.card = '#ffffff'; }
    if (st.look === 'classic') { P.bg = '#fdfbf6'; P.card = M.mix(a, .06, '#fdfbf6'); }
    if (dk) { P.bg = M.mix(a, .22, '#0b0f16'); P.ink = '#f4f6f8'; P.mut = '#b9c2cd'; P.card = M.mix(a, .42, '#141a24'); P.line = M.mix(a, .7, '#3a4452'); P.title = '#ffffff'; }
    P.ac = dk ? b : a; // لون التزيين فوق الخلفية
    P.onAc = M.ink(P.ac);
    return P;
  }

  /* ---------- قراءة ما كتبه الزائر ---------- */
  var clean = function (s) { return String(s == null ? '' : s).replace(/[\u0000-\u0008\u000b-\u001f\u007f\ufffe\uffff]/g, ''); };
  function lines(s) { return clean(s).split('\n').map(function (x) { return x.trim(); }).filter(Boolean); }
  // قيمة الخانة: {t: النص, g: 1 إلا كان إرشاد}
  function val(st, s, k) {
    var li = st.lang === 'fr' ? 1 : 0, v = s.v[k];
    if (typeof v === 'string' && (v.trim() || k === 'title' && s.t !== 'cover')) return { t: clean(v).trim(), g: 0 };
    if (k === 'title' && s.d && s.d.title) return { t: s.d.title[li], g: 0 };
    if (k === 'kind' && s.d && s.d.kind) return typeof v === 'string' ? { t: '', g: 0 } : { t: s.d.kind[li], g: 0 };
    var p = s.d && s.d.p && s.d.p[k];
    // عناوين العمودين كتبقى نص عادي
    if (p && (k === 'h1' || k === 'h2')) return typeof v === 'string' ? { t: '', g: 0 } : { t: p[li], g: 0 };
    return p && !st.bare ? { t: p[li], g: 1 } : { t: '', g: 0 };
  }
  var mark = function (x, t) { return x.g ? '[' + t + ']' : t; };
  function items(st, s, k) {
    var x = val(st, s, k || 'items');
    return lines(x.t).map(function (t) { var m = /^[-•*–]\s+(.+)$/.exec(t); return { t: mark(x, m ? m[1] : t), sub: !!m, g: x.g }; });
  }
  // "عنوان: شرح"
  function pairs(st, s) {
    var x = val(st, s, 'items');
    return lines(x.t).map(function (t) {
      t = t.replace(/^[-•*–]\s+/, '');
      var m = /^(.{1,90}?)\s*(?:\||:(?!\/\/|\d)|：)\s*(.+)$/.exec(t);
      return m ? { a: m[1], b: mark(x, m[2]), g: x.g } : { a: mark(x, t), b: '', g: x.g };
    });
  }
  function gridOf(st, s) {
    var g = s.v.grid, d = s.d && s.d.p && s.d.p.grid;
    return g || (d ? d[st.lang === 'fr' ? 1 : 0] : [['', ''], ['', '']]);
  }
  function guides(st, s) { // عدد الخانات اللي باقي فيها الإرشاد
    if (st.bare) return 0;
    var n = 0;
    fieldsOf(st, s).forEach(function (f) { if (f.type !== 'grid' && f.type !== 'img' && val(st, s, f.k).g) n++; });
    if (s.t === 'image' && !s.v.img) n++;
    if (s.t === 'chart' && !chartState(st, s).real) n++;
    return n;
  }
  function fieldsOf(st, s) { return s.t === 'cover' ? T.COVER[st.cover] : T.TYPES[s.t].f; }
  function planOf(st) {
    return st.slides.filter(function (s) { return s.t !== 'cover' && s.t !== 'agenda' && s.t !== 'end' && !s.off; }).map(function (s) { return s.d && s.d.plan && typeof s.v.title !== 'string' ? s.d.plan[st.lang === 'fr' ? 1 : 0] : val(st, s, 'title').t; }).filter(Boolean)
      .filter(function (t, i, a) { return a.indexOf(t) === i; });
  }

  /* ---------- قياس الكتابة ---------- */
  function wrapCount(ms, t, w, z, b) {
    var n = 1, cur = 0, sp = ms(' ', z, b);
    String(t).split(/\s+/).forEach(function (k) {
      var l = ms(k, z, b) * 1.03;
      if (l > w) { if (cur) n++; n += Math.ceil(l / w) - 1; cur = l % w; return; }
      if (cur && cur + sp + l > w) { n++; cur = l; } else cur += (cur ? sp : 0) + l;
    });
    return n;
  }
  function height(ms, ps, w, z) {
    var h = 0;
    ps.forEach(function (p, i) { var pz = z * (p.k || 1); h += wrapCount(ms, p.t, w - (p.ind || 0) - (p.bu ? z * .95 : 0), pz, p.b) * pz * LH + (i ? (p.gap == null ? 0 : p.gap * z) : 0); });
    return h;
  }
  // أكبر قياس كيدخل فالبلاصة
  function fit(ms, ps, w, h, max, min) {
    for (var z = max; z > min; z--) if (height(ms, ps, w, z) <= h) return { z: z, over: 0 };
    return { z: min, over: height(ms, ps, w, min) > h + 2 ? 1 : 0 };
  }

  /* ---------- الرسم ---------- */
  function build(st, idx, ms) {
    var s = st.slides[idx], P = palette(st), fr = st.lang === 'fr', E = [], over = 0, small = 0;
    var put = function (o) { E.push(o); return o; };
    var rect = function (x, y, w, h, fill, o) { return put(Object.assign({ k: 'rect', x: x, y: y, w: w, h: h, fill: fill, r: 0 }, o)); };
    var oval = function (x, y, d, fill, o) { return put(Object.assign({ k: 'oval', x: x, y: y, w: d, h: d, fill: fill }, o)); };
    // text: ps = فقرات {t,b,c,k,bu,ind,gap,al}
    var text = function (x, y, w, h, ps, max, min, o) {
      o = o || {};
      ps = (Array.isArray(ps) ? ps : [ps]).filter(function (p) { return p && p.t; });
      if (!ps.length) return null;
      var f = o.z ? { z: o.z, over: 0 } : fit(ms, ps, w, h, max, min);
      if (f.over) over = 1;
      return put(Object.assign({ k: 'text', x: x, y: y, w: w, h: h, ps: ps, va: 't', al: 's', c: P.ink }, o, { z: f.z }));
    };
    var p = function (t, o) { return Object.assign({ t: t }, o); };
    var tx = function (k) { var x = val(st, s, k); return x.t ? p(x.g ? '[' + x.t + ']' : x.t, x.g ? { g: 1 } : {}) : null; };
    var gh = function (q, it) { if (it.g) { q.g = 1; } return q; };

    if (s.t === 'cover') { cover(); return done('cover'); }
    if (s.t === 'section' || s.t === 'end') { plate(); return done('plate'); }

    /* ---------- إطار الشريحة: خلفية وعنوان ورقم ---------- */
    var B, foot = { y: 672, c: P.mut }, look = st.look, title = tx('title'), tz;
    var bg = function (f) { f.d = 1; return f; };
    if (look === 'band') {
      bg(rect(0, 0, W, 116, P.acc)); bg(rect(0, 116, W, 6, P.acc2));
      tz = { x: 64, y: 14, w: 1152, h: 88, c: P.onAcc, va: 'm' }; B = { x: 64, y: 156, w: 1152, h: 492 };
    } else if (look === 'side') {
      bg(rect(0, 0, 92, H, P.acc)); bg(rect(92, 0, 6, H, P.acc2));
      tz = { x: 146, y: 36, w: 1070, h: 84, c: P.title, va: 'm' }; B = { x: 146, y: 150, w: 1070, h: 500 };
      foot.side = 1;
    } else if (look === 'soft') {
      bg(rect(40, 118, 1200, 540, '#ffffff', { r: 26 })); bg(oval(1130, -70, 210, M.mix(P.acc, .16))); bg(oval(1086, 30, 60, P.acc2, { op: .5 }));
      tz = { x: 64, y: 22, w: 1010, h: 82, c: P.title, va: 'm' }; B = { x: 76, y: 146, w: 1128, h: 486 };
      P = Object.assign({}, P, { card: M.mix(P.acc, .08) });
    } else if (look === 'classic') {
      bg(put({ k: 'frame', x: 22, y: 22, w: W - 44, h: H - 44, fill: P.acc, lw: 2 })); bg(put({ k: 'frame', x: 30, y: 30, w: W - 60, h: H - 60, fill: P.acc2, lw: 1 }));
      bg(rect(560, 126, 160, 3, P.acc2));
      tz = { x: 90, y: 42, w: 1100, h: 78, c: P.title, va: 'm', al: 'c' }; B = { x: 84, y: 154, w: 1112, h: 484 };
      foot.y = 648;
    } else if (look === 'dark') {
      bg(rect(0, 0, 10, H, P.acc2)); bg(oval(1120, -110, 260, P.acc, { op: .55 }));
      tz = { x: 64, y: 34, w: 1040, h: 84, c: P.title, va: 'm' }; B = { x: 64, y: 150, w: 1152, h: 498 };
    } else {
      bg(rect(64, 48, 8, 62, P.acc2)); bg(rect(64, 128, 1152, 2, P.line)); bg(rect(0, 706, W, 14, P.acc));
      tz = { x: 92, y: 36, w: 1124, h: 86, c: P.title, va: 'm' }; B = { x: 64, y: 156, w: 1152, h: 494 };
      foot.y = 664;
    }
    if (title) { title.b = 1; text(tz.x, tz.y, tz.w, tz.h, title, 40, 22, { c: tz.c, va: tz.va, al: tz.al || 's', ph: 'title', lh: 1.2 }); }
    var num = String(idx + 1);
    if (st.num) {
      if (foot.side) text(0, 640, 92, 50, p(num, { b: 1 }), 0, 0, { z: 24, c: P.onAcc, al: 'c', va: 'm', ph: 'num' });
      else text(look === 'classic' ? 1100 : 1136, foot.y, 80, 28, p(num, { b: 1 }), 0, 0, { z: 17, c: P.mut, al: 'e', va: 'm', ph: 'num' });
    }
    if (st.foot) text(foot.side ? 146 : look === 'classic' ? 100 : 64, foot.side ? 676 : foot.y, 960, 28, p(clean(st.foot)), 16, 11, { c: P.mut, va: 'm', ph: 'ftr' });

    ({ agenda: agenda, list: list, refs: refs, cards: cards, steps: steps, focus: focus, two: two, kpi: kpi, table: table, chart: chart, image: image })[s.t]();
    return done('body');

    function done(lay) {
      if (st.lang !== 'fr') E.forEach(function (e) { e.x = W - e.x - e.w; });
      // سطر كلو باللاتيني وسط عرض عربي: كيتقرا من اليسار (والمراجع كيبداو من اليسار)
      if (st.lang !== 'fr') E.forEach(function (e) { if (e.ps) e.ps = e.ps.map(function (p) { return /[A-Za-zÀ-ɏ]{2}/.test(p.t) && !/[\u0600-\u06ff]/.test(p.t) ? Object.assign({}, p, { ltr: 1, left: s.t === 'refs' && p.bu ? 1 : 0 }) : p; }); });
      E.forEach(function (e) { if (e.k === 'text' && e.z < 20 && !e.ph && !e.note) small = 1; });
      return { els: E, bg: P.bg, P: P, lay: lay, over: over, small: small, guide: guides(st, s) };
    }

    /* ---------- المضمون ---------- */
    function bullets(L, x, y, w, h, max, min, o) {
      var ps = L.map(function (it, i) { return gh(p(it.t, { bu: it.sub ? '–' : '•', bc: P.ac, ind: it.sub ? 34 : 0, k: it.sub ? .88 : 1, gap: it.sub ? .18 : .5 }), it); });
      if (!ps.length) return null;
      var f = fit(ms, ps, w, h, max, min), extra = (h - height(ms, ps, w, f.z)) / Math.max(ps.length, 2);
      // الفراغ كيتفرق بين النقط
      if (extra > 0) ps.forEach(function (q) { if (q.bu === '•') q.gap += Math.min(extra / f.z * .8, .85); });
      return text(x, y, w, h, ps, max, min, Object.assign({ z: f.over ? 0 : f.z }, o));
    }
    function list() { bullets(items(st, s), B.x + 6, B.y + 6, B.w - 12, B.h - 12, 34, 16, { ph: 'body' }); }
    function refs() {
      var ps = items(st, s).map(function (it) { return gh(p(it.t, { gap: .45, bu: '•', bc: P.ac }), it); });
      text(B.x + 6, B.y + 6, B.w - 12, B.h - 12, ps, 23, 12, { ph: 'body', note: 1 });
    }
    function agenda() {
      var x = val(st, s, 'items'), L = lines(x.t);
      if (!L.length) L = planOf(st);
      L = L.map(function (t) { return t.replace(/^[-•*–]\s+|^\d+[.)-]\s+/, ''); }).slice(0, 24);
      var n = L.length; if (!n) return;
      var cols = n > 5 ? 2 : 1, rows = Math.ceil(n / cols), gap = 40, cw = (B.w - gap * (cols - 1)) / cols, rh = Math.min(84, B.h / rows), d = Math.min(46, rh * .72), z = 30;
      L.forEach(function (t) { z = Math.min(z, fit(ms, [p(t)], cw - d - 26, rh - 6, 28, 12).z); });
      var y0 = B.y + (B.h - rh * rows) / 2 * (n > 5 ? .5 : .6);
      L.forEach(function (t, i) {
        var cx = B.x + Math.floor(i / rows) * (cw + gap), cy = y0 + (i % rows) * rh;
        oval(cx, cy + (rh - d) / 2, d, i % 2 ? P.acc2 : P.acc);
        text(cx, cy + (rh - d) / 2, d, d, p(String(i + 1), { b: 1 }), 0, 0, { z: Math.round(d * .46), c: i % 2 ? M.ink(P.acc2) : '#ffffff', al: 'c', va: 'm', note: 1 });
        text(cx + d + 20, cy + 3, cw - d - 26, rh - 6, p(t), 0, 0, { z: z, va: 'm' });
      });
    }
    // قياس واحد للبطاقات كلها
    function same(L, w, h, max, min) { var z = max, o = 0; L.forEach(function (ps) { ps = ps.filter(function (q) { return q.t; }); if (!ps.length) return; var f = fit(ms, ps, w, h, max, min); z = Math.min(z, f.z); if (f.over) o = 1; }); if (o) over = 1; return z; }
    function cards() {
      var L = pairs(st, s).slice(0, 9), n = L.length; if (!n) return;
      var cols = n <= 3 ? n : n === 4 ? 2 : 3, rows = Math.ceil(n / cols), g = 24, cw = (B.w - g * (cols - 1)) / cols, ch = Math.min(rows === 1 ? 420 : 236, (B.h - g * (rows - 1)) / rows);
      var P1 = L.map(function (q) { return [p(q.a, { b: 1, c: P.title }), gh(p(q.b, { gap: .4, k: .9 }), q)]; });
      var z = same(P1, cw - 52, ch - 56, 30, 14);
      // العلو على حساب الكتابة، والبطاقات فالوسط
      ch = Math.min(ch, Math.max(200, 76 + Math.max.apply(null, P1.map(function (ps) { return height(ms, ps.filter(function (q) { return q.t; }), cw - 52, z); }))));
      var y0 = B.y + (B.h - rows * ch - g * (rows - 1)) / 2.6;
      L.forEach(function (q, i) {
        var x = B.x + (i % cols) * (cw + g), y = y0 + Math.floor(i / cols) * (ch + g);
        rect(x, y, cw, ch, P.card, { r: 14 }); rect(x + 26, y, 64, 7, i % 2 ? P.acc2 : P.ac);
        text(x + 26, y + 30, cw - 52, ch - 46, P1[i], 0, 0, { z: z, va: 't' });
      });
    }
    function steps() {
      var L = pairs(st, s).slice(0, 8), n = L.length; if (!n) return;
      if (n <= 5) {
        var g = 10, cw = (B.w - g * (n - 1)) / n, y0 = B.y + 34, bh = 92, P1 = L.map(function (q) { return [p(q.a, { b: 1, c: P.title }), gh(p(q.b, { gap: .45, k: .92 }), q)]; }), z = same(P1, cw - 26, B.h - bh - 80, 29, 14);
        L.forEach(function (q, i) {
          var x = B.x + i * (cw + g), f = i % 2 ? P.acc2 : P.acc;
          put({ k: 'arrow', x: x, y: y0, w: cw, h: bh, fill: f });
          text(x + 14, y0, cw - 54, bh, p(String(i + 1), { b: 1 }), 0, 0, { z: 42, c: M.ink(f), al: 'c', va: 'm' });
          text(x + 8, y0 + bh + 24, cw - 26, B.h - bh - 72, P1[i], 0, 0, { z: z });
        });
        return;
      }
      var rows = Math.ceil(n / 2), rh = B.h / rows, w2 = (B.w - 40) / 2, P2 = L.map(function (q) { return [p(q.a, { b: 1, c: P.title }), gh(p(q.b, { k: .92 }), q)]; }), z2 = same(P2, w2 - 80, rh - 12, 25, 13);
      L.forEach(function (q, i) {
        var x = B.x + Math.floor(i / rows) * (w2 + 40), y = B.y + (i % rows) * rh, f = i % 2 ? P.acc2 : P.acc;
        oval(x, y + 6, 54, f); text(x, y + 6, 54, 54, p(String(i + 1), { b: 1 }), 0, 0, { z: 26, c: M.ink(f), al: 'c', va: 'm' });
        text(x + 74, y + 8, w2 - 80, rh - 12, P2[i], 0, 0, { z: z2 });
      });
    }
    function focus() {
      var q = tx('q'), L = items(st, s).slice(0, 8), n = L.length, qh = q ? (n ? Math.min(230, B.h * .46) : B.h * .7) : 0, y = B.y + (n ? 0 : B.h * .12);
      if (q) {
        q.b = 1;
        rect(B.x, y, B.w, qh, P.card, { r: 16 }); rect(B.x, y + 22, 10, qh - 44, P.acc2, { r: 5 });
        text(B.x + 50, y + 14, B.w - 100, qh - 28, q, 40, 20, { al: 'c', va: 'm', c: P.title });
      }
      if (!n) return;
      var top = q ? B.y + qh + 28 : B.y + 6, h = B.y + B.h - top, cols = n > 4 ? 2 : 1, rows = Math.ceil(n / cols), rh = Math.min(82, h / rows), cw = (B.w - 36 * (cols - 1)) / cols, d = Math.min(38, rh * .74);
      var z = same(L.map(function (it) { return [p(it.t)]; }), cw - d - 24, rh - 4, 28, 13);
      L.forEach(function (it, i) {
        var x = B.x + Math.floor(i / rows) * (cw + 36), yy = top + (i % rows) * rh;
        oval(x, yy + (rh - d) / 2, d, P.ac); text(x, yy + (rh - d) / 2, d, d, p(String(i + 1), { b: 1 }), 0, 0, { z: Math.round(d * .5), c: P.onAc, al: 'c', va: 'm', note: 1 });
        text(x + d + 18, yy + 2, cw - d - 24, rh - 4, gh(p(it.t), it), 0, 0, { z: z, va: 'm' });
      });
    }
    function two() {
      var g = 32, cw = (B.w - g) / 2;
      [['h1', 'b1', P.acc], ['h2', 'b2', P.acc2]].forEach(function (c, i) {
        var x = B.x + i * (cw + g), hd = tx(c[0]), L = items(st, s, c[1]);
        rect(x, B.y, cw, B.h, P.card, { r: 14 });
        if (hd) { hd.b = 1; rect(x, B.y, cw, 66, c[2], { r: 14 }); rect(x, B.y + 40, cw, 26, c[2]); text(x + 24, B.y + 4, cw - 48, 58, hd, 27, 16, { c: M.ink(c[2]), va: 'm', al: 'c' }); }
        bullets(L, x + 26, B.y + (hd ? 88 : 24), cw - 52, B.h - (hd ? 106 : 48), 27, 14);
      });
    }
    function kpi() {
      var L = pairs(st, s).slice(0, 4), n = L.length, nt = tx('note'); if (!n) return;
      var g = 26, cw = Math.min(380, (B.w - g * (n - 1)) / n), ch = 290, x0 = B.x + (B.w - n * cw - g * (n - 1)) / 2, y = B.y + (B.h - ch - (nt ? 60 : 0)) / 2;
      var z1 = 84, z2 = same(L.map(function (q) { return [p(q.b)]; }), cw - 40, 108, 25, 14);
      L.forEach(function (q) { z1 = Math.min(z1, fit(ms, [p(q.a, { b: 1 })], cw - 36, 124, 84, 20).z); });
      L.forEach(function (q, i) {
        var x = x0 + i * (cw + g);
        rect(x, y, cw, ch, P.card, { r: 16 }); rect(x, y + ch - 8, cw, 8, i % 2 ? P.acc2 : P.acc);
        text(x + 18, y + 22, cw - 36, 124, gh(p(q.a, { b: 1 }), q), 0, 0, { z: z1, c: P.ac, al: 'c', va: 'm', lh: 1.15 });
        text(x + 20, y + 154, cw - 40, 112, gh(p(q.b), q), 0, 0, { z: z2, al: 'c' });
      });
      if (nt) text(B.x, y + ch + 22, B.w, 44, nt, 21, 13, { al: 'c', c: P.mut, note: 1 });
    }
    function table() {
      var G = gridOf(st, s).map(function (r) { return r.map(function (c) { return clean(c).replace(/\s+/g, ' ').trim(); }); }), C = G[0].length, R = G.length, nt = tx('note'), h = B.h - (nt ? 46 : 0);
      // عرض الأعمدة على حساب الكتابة
      var wt = G[0].map(function (_, c) { return Math.min(40, Math.max(9, Math.max.apply(null, G.map(function (r) { return r[c].length; })))); }), sum = wt.reduce(function (a, b) { return a + b; }, 0);
      var ws = wt.map(function (x) { return Math.max(B.w * .08, x / sum * B.w); }), k = B.w / ws.reduce(function (a, b) { return a + b; }, 0); ws = ws.map(function (x) { return x * k; });
      var z, hs, tot;
      for (z = 25; z >= 11; z--) {
        hs = G.map(function (r, i) { return Math.max.apply(null, r.map(function (c, j) { return wrapCount(ms, c, ws[j] - 26, z, !i); })) * z * LH + Math.max(10, z * .7); });
        tot = hs.reduce(function (a, b) { return a + b; }, 0); if (tot <= h) break;
      }
      if (z < 11) { z = 11; over = 1; }
      if (z < 18) small = 1;
      var add = Math.min(26, Math.max(0, (h - tot) / R)); hs = hs.map(function (x) { return x + add; }); tot += add * R;
      put({ k: 'table', x: B.x, y: B.y, w: B.w, h: tot, G: G, ws: ws, hs: hs, z: z, hc: P.acc, hi: P.onAcc, c: P.ink, odd: P.card, even: P.bg === '#ffffff' || st.look === 'soft' ? '#ffffff' : P.bg, line: P.line });
      if (nt) text(B.x, B.y + tot + 12, B.w, 34, nt, 19, 12, { c: P.mut, note: 1 });
    }
    function chart() {
      var cs = chartState(st, s), L = items(st, s), cw = L.length ? B.w * .62 : B.w, pad = 18;
      if (!cs.real && st.bare) return;
      rect(B.x, B.y, cw, B.h, '#ffffff', { r: 14, line: P.line });
      put({ k: 'chart', x: B.x + pad, y: B.y + pad, w: cw - 2 * pad, h: B.h - 2 * pad, cs: cs });
      if (L.length) bullets(L, B.x + cw + 34, B.y + 14, B.w - cw - 40, B.h - 28, 26, 14, {});
    }
    function image() {
      var im = s.v.img, L = items(st, s), cap = tx('cap'), iw = L.length ? B.w * .56 : B.w, ih = B.h - (cap ? 46 : 0);
      if (im) {
        var k = Math.min(iw / im.w, ih / im.h), w = im.w * k, h = im.h * k, x = B.x + (iw - w) / 2, y = B.y + (ih - h) / 2;
        put({ k: 'img', x: x, y: y, w: w, h: h, src: im.src, alt: cap && !cap.g ? cap.t : (title ? title.t : '') });
        if (cap) text(B.x, y + h + 10, iw, 36, cap, 19, 12, { al: 'c', c: P.mut, note: 1 });
      } else if (!st.bare) {
        rect(B.x, B.y, iw, ih, P.card, { r: 14, line: P.ac, dash: 1 });
        text(B.x + 40, B.y, iw - 80, ih, p('[' + (fr ? 'Votre image ou schéma ici' : 'ضع صورتك أو رسمك هنا') + ']', { g: 1 }), 0, 0, { z: 26, al: 'c', va: 'm', c: P.mut });
        if (cap) text(B.x, B.y + ih + 10, iw, 36, cap, 19, 12, { al: 'c', c: P.mut, note: 1 });
      }
      if (L.length) bullets(L, B.x + iw + 34, B.y + 10, B.w - iw - 40, B.h - 20, 27, 14, {});
    }

    /* ---------- الغلاف ---------- */
    function cover() {
      var li = fr ? 1 : 0, ac = st.cover === 'acad', R, C = { head: P.ink, mut: P.mut, title: P.title, bar: P.acc2, lab: P.ac }, al = 's', im = s.v.img;
      var L = st.look;
      if (L === 'band') {
        bg0(rect(0, 0, W, 430, P.acc)); bg0(rect(0, 430, W, 8, P.acc2)); bg0(oval(1040, -160, 380, '#ffffff', { op: .07 })); bg0(oval(1130, 190, 170, '#ffffff', { op: .07 }));
        R = { x: 84, w: 1112, top: 40, tt: 158, th: 236, by: 474, bh: 200 }; C.head = '#ffffff'; C.mut = M.mix(P.acc, .2); C.title = '#ffffff';
      } else if (L === 'side') {
        bg0(rect(0, 0, 330, H, P.acc)); bg0(rect(330, 0, 8, H, P.acc2)); bg0(oval(-90, 480, 330, '#ffffff', { op: .08 })); bg0(oval(150, -70, 220, '#ffffff', { op: .08 }));
        R = { x: 392, w: 824, top: 44, tt: 172, th: 250, by: 470, bh: 200 };
      } else if (L === 'soft') {
        bg0(oval(-120, -140, 420, M.mix(P.acc, .2))); bg0(oval(1010, 480, 400, M.mix(P.acc, .2))); bg0(oval(1050, 90, 90, P.acc2, { op: .6 })); bg0(rect(90, 50, 1100, 620, '#ffffff', { r: 34 }));
        R = { x: 150, w: 980, top: 78, tt: 188, th: 224, by: 454, bh: 188 }; al = 'c';
      } else if (L === 'classic') {
        bg0(put({ k: 'frame', x: 24, y: 24, w: W - 48, h: H - 48, fill: P.acc, lw: 4 })); bg0(put({ k: 'frame', x: 36, y: 36, w: W - 72, h: H - 72, fill: P.acc2, lw: 1.5 }));
        R = { x: 110, w: 1060, top: 62, tt: 184, th: 226, by: 462, bh: 184 }; al = 'c';
      } else if (L === 'dark') {
        bg0(oval(830, -190, 640, P.acc, { op: .5 })); bg0(oval(1010, 380, 330, P.acc, { op: .35 })); bg0(rect(0, 0, 14, H, P.acc2));
        R = { x: 84, w: 1040, top: 44, tt: 166, th: 250, by: 470, bh: 200 };
      } else {
        bg0(rect(0, 0, W, 26, P.acc)); bg0(rect(0, 26, W, 6, P.acc2)); bg0(rect(0, 452, W, 268, P.card));
        R = { x: 84, w: 1112, top: 62, tt: 170, th: 256, by: 480, bh: 200 };
      }
      function bg0(o) { o.d = 1; return o; }
      var hw = R.w;
      if (im) { // الشعار ديال الزائر، فوق بطاقة بيضاء
        var kb = Math.min(150 / im.w, 88 / im.h), w = im.w * kb, h = im.h * kb, lx = R.x + R.w - w;
        rect(lx - 10, R.top - 10, w + 20, h + 20, '#ffffff', { r: 8 }); put({ k: 'img', x: lx, y: R.top, w: w, h: h, src: im.src, alt: 'logo' }); hw = R.w - w - 40;
      }
      var hd = [tx('org'), tx('unit')].filter(Boolean); if (hd[0]) hd[0].b = 1; if (hd[1]) { hd[1].k = .88; hd[1].c = C.mut; }
      text(R.x, R.top, hw, 80, hd, 27, 14, { c: C.head, al: im ? 's' : al });
      var kd = tx('kind'), tt = tx('title');
      if (tt) tt.b = 1;
      var kh = kd ? 40 : 0;
      if (kd) text(R.x, R.tt, R.w, 34, kd, 23, 13, { c: C.title === '#ffffff' ? P.acc2 : C.lab, al: al, va: 'm' });
      if (kd && C.title === '#ffffff') E[E.length - 1].c = L === 'band' ? '#ffffff' : P.acc2;
      text(R.x, R.tt + kh, R.w, R.th - kh - 14, tt, 54, 22, { c: C.title, al: al, va: 'm', ph: 'ctitle', lh: 1.25 });
      rect(al === 'c' ? R.x + R.w / 2 - 60 : R.x, R.tt + R.th - 2, 120, 5, P.acc2);
      // تحت: الأسماء
      var cols = [['who', T.COVER_LABEL.who[st.cover][li]]].concat(ac ? [['sup', T.COVER_LABEL.sup[li]], ['jury', T.COVER_LABEL.jury[li]]] : []).map(function (c) {
        var v = val(st, s, c[0]); return { l: c[1], L: lines(v.t).slice(0, 8), g: v.g };
      }).filter(function (c) { return c.L.length; });
      var dt = tx('date'), n = cols.length, wt = cols.map(function (c, i) { return i === 2 ? 1.35 : 1; }), ts = wt.reduce(function (a, b) { return a + b; }, 0), nh = R.bh - (dt ? 36 : 0), xx = R.x;
      var P1 = cols.map(function (c) { return [p(c.l, { k: .82, c: C.lab, b: 1 })].concat(c.L.map(function (t, i) { return p(c.g ? '[' + t + ']' : t, { b: 1, gap: i ? .04 : .12, g: c.g }); })); }), z = 27;
      P1.forEach(function (ps, i) { var f = fit(ms, ps, R.w * wt[i] / ts - 24, nh, 25, 12); z = Math.min(z, f.z); if (f.over) over = 1; });
      cols.forEach(function (c, i) { var w = R.w * wt[i] / ts; text(xx, R.by, w - 24 * (n > 1 ? 1 : 0), nh, P1[i], 0, 0, { z: z, al: al, note: 1 }); xx += w; });
      if (dt) text(R.x, R.by + R.bh - 32, R.w, 32, dt, 20, 12, { c: P.mut, al: al, va: 'm', note: 1 });
    }
    // فاصل وختام
    function plate() {
      var dk = P.bg !== '#ffffff' && st.look === 'dark', f = dk ? P.bg : P.acc, end = s.t === 'end', bgr = function (o) { o.d = 1; };
      bgr(rect(0, 0, W, H, f)); bgr(oval(-150, 420, 460, dk ? P.acc : '#ffffff', { op: dk ? .5 : .08 })); bgr(oval(960, -170, 440, dk ? P.acc : '#ffffff', { op: dk ? .5 : .08 })); bgr(rect(580, 398, 120, 5, P.acc2));
      var t = tx('title'), q = tx('q'), c = end ? tx('contact') : null;
      if (t) t.b = 1;
      text(120, 200, 1040, 178, t, 62, 26, { c: '#ffffff', al: 'c', va: 'b', ph: 'ctitle', lh: 1.25 });
      text(160, 428, 960, 110, q, 30, 16, { c: '#ffffff', al: 'c' });
      if (c) text(160, 590, 960, 44, c, 22, 13, { c: P.acc2, al: 'c', va: 'm', note: 1 });
    }
  }

  /* ---------- المبيان ---------- */
  function chartState(st, s) {
    var G = gridOf(st, s), li = st.lang === 'fr' ? 1 : 0, C = Math.max(2, G[0].length), type = s.v.ct || 'bar', x = M.blank(st.lang, 0, 0), any = false;
    var head = G[0], body = G.slice(1).filter(function (r) { return r.some(function (c) { return String(c).trim(); }); });
    body.forEach(function (r) { for (var c = 1; c < C; c++) if (M.parseNum(clean(r[c] || '')) != null) any = true; });
    if (!any) {
      body = ['أ', 'ب', 'ج', 'د'].map(function (k, i) { return [(li ? 'Exemple ' + 'ABCD'[i] : 'مثال ' + k), ['40', '65', '30', '55'][i]]; });
      C = 2; head = ['', li ? 'Chiffres d’exemple' : 'أرقام للمثال فقط'];
    }
    x.color = M.dark(st.color); x.font = st.font;
    x.cols.push(M.newCol(clean(head[0] || '')));
    for (var c = 1; c < C; c++) { var col = M.newCol(clean(head[c] || ''), 'num'); if (/%|٪/.test(head[c] || '') || body.some(function (r) { return /[%٪]/.test(r[c] || ''); })) col.unit = '%'; x.cols.push(col); }
    x.rows = body.slice(0, 40).map(function (r) { return x.cols.map(function (col, c) { var v = clean(r[c] || ''); if (c && col.unit === '%' && v && !/[%٪]/.test(v)) v += '%'; var n = c ? M.parseNum(v, col.unit === '%') : v; return M.cell(c ? (n == null ? '' : M.normalize(col, v)) : v); }); });
    var ch = { t: type, m: 'val', x: x.cols[0].id, y: x.cols.slice(1).map(function (q) { return q.id; }), n: any ? '' : (li ? 'Exemple : saisissez vos chiffres' : 'مثال: ضع أرقامك في الجدول'), vals: s.v.cv === 0 ? 0 : 1, size: 'l', pal: '', cols: {} };
    if (x.cols.length > 2 && !x.cols.slice(1).some(function (q) { return q.n; })) x.cols.slice(1).forEach(function (q, i) { q.n = (li ? 'Série ' : 'السلسلة ') + (i + 1); });
    return { st: x, ch: ch, real: any };
  }
  // رسم المبيان بالقياس ديال البلاصة. k: التكبير
  function chartDraw(cs, w, h, ms) {
    var pie = cs.ch.t === 'pie' || cs.ch.t === 'donut', k = pie ? Math.min(w / 520, h / 270) : cs.ch.t === 'hbar' ? 2 : w > 900 ? 1.55 : 1.4, g = null;
    for (var i = 0; i < 8; i++) {
      var o = Object.assign({}, cs.ch, { h: 0 });
      g = Chart.layout(cs.st, o, pie ? 520 : w / k, ms); if (!g) return null;
      if (!pie && cs.ch.t !== 'hbar') { o.h = Math.max(90, 235 + (h / k - g.h)); g = Chart.layout(cs.st, o, w / k, ms); }
      if (g.h * k <= h + 1) break;
      k *= Math.max(.7, h / (g.h * k)) * .99;
    }
    return { g: g, k: k };
  }

  /* ---------- HTML ---------- */
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  var n = function (v) { return Math.round(v * 100) / 100; };
  function runs(t, lang) { return M.runs(t, lang).map(function (r) { return r.l ? '<bdi dir="ltr">' + esc(r.s) + '</bdi>' : esc(r.s); }).join(''); }
  function rgba(h, a) { return 'rgba(' + [1, 3, 5].map(function (i) { return parseInt(h.slice(i, i + 2), 16); }).join(',') + ',' + a + ')'; }
  function html(L, st, ms) {
    var fr = st.lang === 'fr', AL = fr ? { s: 'left', c: 'center', e: 'right' } : { s: 'right', c: 'center', e: 'left' };
    var box = function (e, css, inner, cls) { return '<div' + (cls ? ' class="' + cls + '"' : '') + ' style="position:absolute;left:' + n(e.x) + 'px;top:' + n(e.y) + 'px;width:' + n(e.w) + 'px;height:' + n(e.h) + 'px;' + css + '">' + (inner || '') + '</div>'; };
    return '<div class="dk" dir="' + (fr ? 'ltr' : 'rtl') + '" lang="' + st.lang + '" style="background-color:' + L.bg + '">' + L.els.map(function (e) {
      var f = e.fill && (e.op ? rgba(e.fill, e.op) : e.fill);
      switch (e.k) {
        case 'rect': return box(e, 'background-color:' + f + ';border-radius:' + (e.r || 0) + 'px;' + (e.line ? 'border:1.5px solid ' + e.line + ';' : ''));
        case 'oval': return box(e, 'background-color:' + f + ';border-radius:50%;');
        case 'frame': return box(e, 'border:' + e.lw + 'px solid ' + e.fill + ';');
        case 'arrow': return box(e, 'background-color:' + f + ';clip-path:polygon(' + (fr ? '0% 0%,' + n(100 - 2600 / e.w) + '% 0%,100% 50%,' + n(100 - 2600 / e.w) + '% 100%,0% 100%' : '100% 0%,' + n(2600 / e.w) + '% 0%,0% 50%,' + n(2600 / e.w) + '% 100%,100% 100%') + ');');
        case 'img': return '<img class="ph" alt="' + esc(e.alt || '') + '" src="' + esc(e.src) + '" style="position:absolute;left:' + n(e.x) + 'px;top:' + n(e.y) + 'px;width:' + n(e.w) + 'px;height:' + n(e.h) + 'px">';
        case 'text': return box(e, 'display:flex;flex-direction:column;justify-content:' + { t: 'flex-start', m: 'center', b: 'flex-end' }[e.va] + ';color:' + e.c + ';text-align:' + AL[e.al] + ';', e.ps.map(function (p, i) {
          var z = e.z * (p.k || 1), css = 'font-size:' + n(z) + 'px;line-height:' + (e.lh || LH) + ';' + (p.b ? 'font-weight:700;' : '') + (p.c ? 'color:' + p.c + ';' : '') + (p.g ? 'opacity:.62;' : '') + (i && p.gap ? 'margin-top:' + n(p.gap * e.z) + 'px;' : '');
          var dr = p.ltr ? ' dir="ltr"' : ''; if (p.ltr) css += 'text-align:' + (p.left ? 'left' : AL[e.al]) + ';';
          return p.bu ? '<div class="li"' + (p.left ? dr : '') + ' style="' + css + (p.ind ? 'padding-inline-start:' + p.ind + 'px;' : '') + '"><span style="width:' + n(e.z * .95) + 'px;color:' + p.bc + '">' + p.bu + '</span><div' + dr + '>' + runs(p.t, st.lang) + '</div></div>' : '<div' + dr + ' style="' + css + '">' + runs(p.t, st.lang) + '</div>';
        }).join(''));
        case 'table': var y = 0; return box(e, '', e.G.map(function (r, i) {
          var x = 0, out = r.map(function (c, j) {
            var w = e.ws[j], o = { x: fr ? x : e.w - x - w, y: y, w: w, h: e.hs[i] }; x += w;
            return box(o, 'background-color:' + (i ? (i % 2 ? e.odd : e.even) : e.hc) + ';color:' + (i ? e.c : e.hi) + ';border-bottom:1px solid ' + e.line + ';font-size:' + e.z + 'px;line-height:' + LH + ';display:flex;align-items:center;padding:0 13px;' + (i ? '' : 'font-weight:700;'), '<div style="width:100%;text-align:' + (!i || /^[\d\s.,%٪+-]+$/.test(c) ? 'center' : AL.s) + '">' + runs(c, st.lang) + '</div>');
          }).join(''); y += e.hs[i]; return out;
        }).join(''));
        case 'chart': var d = chartDraw(e.cs, e.w, e.h, ms); if (!d) return '';
          return box(e, '', '<div style="position:absolute;direction:ltr;left:' + n((e.w - d.g.w * d.k) / 2) + 'px;top:' + n((e.h - d.g.h * d.k) / 2) + 'px">' + Chart.html(d.g, st.lang, d.k) + '</div>');
      }
      return '';
    }).join('') + '</div>';
  }

  return { W: W, H: H, LH: LH, COLORS: COLORS, LOOKS: LOOKS, palette: palette, build: build, html: html, val: val, items: items, planOf: planOf, gridOf: gridOf, guides: guides, fieldsOf: fieldsOf, chartState: chartState, lines: lines, clean: clean };
});
