/* استوديو الجداول: شبكة الكتابة، الأدوات، المعاينة، والتحميل PDF و Word و Excel.
 * حتى حاجة ما كتخرج من الجهاز وما كتتحفظ فيه: ملي كتتسد الصفحة كيتمسح كلشي. */
(function () {
  'use strict';
  var M = window.TableModel, C = window.TableChart, T = window.TableTemplates, F = window.TableFiles;
  var UI = document.documentElement.lang === 'fr' ? 'fr' : 'ar', u = UI === 'fr' ? 1 : 0;
  var PAD = 48, FONTS = { plex: 'CV Plex', cairo: 'CV Cairo', amiri: 'CV Amiri' }, PADY = [2, 5, 11];
  var COLORS = ['#0a5c45', '#1d4f91', '#0e7490', '#4338ca', '#6a3fa0', '#be185d', '#b42318', '#b45309', '#4d7c0f', '#1f2937'];
  var FILLS = ['#fff3bf', '#ffe0cc', '#ffd6d6', '#fbd5e8', '#e5dbff', '#d0e6ff', '#cdf3ea', '#d8f5c9', '#e9ecef'];
  var INKS = ['#111827', '#b42318', '#b45309', '#0a5c45', '#1d4f91', '#6a3fa0'];
  var $ = function (id) { return document.getElementById(id); }, tr = function (a, f) { return u ? f : a; };
  var each = function (a, f) { Array.prototype.forEach.call(a, f); };
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }

  /* ==================== الورقة ==================== */
  var mcv = document.createElement('canvas').getContext('2d');
  function measurer(st) { return function (s, z, b) { mcv.font = (b ? 700 : 400) + ' ' + z + 'px "' + FONTS[st.font] + '"'; return mcv.measureText(s).width; }; }
  var TICK = '<svg viewBox="0 0 24 24"><path d="M9.2 18.6 3 12.4 5.1 10.3 9.2 14.4 18.9 4.7 21 6.8Z"/></svg>', CROSS = '<svg viewBox="0 0 24 24"><path d="M6.4 4.3 12 9.9 17.6 4.3 19.7 6.4 14.1 12 19.7 17.6 17.6 19.7 12 14.1 6.4 19.7 4.3 17.6 9.9 12 4.3 6.4Z"/></svg>';
  function rich(s, lang) { return M.runs(s, lang).map(function (r) { return r.l ? '<bdi dir="ltr">' + esc(r.s) + '</bdi>' : esc(r.s); }).join(''); }
  function lines(s) { return String(s || '').split('\n').map(function (x) { return x.trim(); }).filter(Boolean); }
  function dress(sheet, st) {
    sheet.className = 'sheet t-tab' + (st.ori === 'l' ? ' land' : ''); sheet.dir = st.lang === 'fr' ? 'ltr' : 'rtl'; sheet.lang = st.lang;
    sheet.style.setProperty('--ff', '"' + FONTS[st.font] + '"'); sheet.style.fontSize = st.fs * (st.font === 'amiri' ? 1.12 : 1) + 'px';
  }
  function dims(st) { return st.ori === 'l' ? { w: 1123, h: 794 } : { w: 794, h: 1123 }; }

  // جدول، ولا جزء منو: من السطر a حتى b من الجسم
  function tableHtml(st, tb, a, b, foot) {
    var vw = tb.v, all = b === vw.body.length, z = tb.fs * (st.font === 'amiri' ? 1.12 : 1), end = vw.foot.length ? vw.foot[vw.foot.length - 1] : vw.body[vw.body.length - 1];
    var side = function (n, x) { return x ? 'border-' + n + ':' + x[1] + 'px solid ' + x[0] + ';' : ''; };
    var cell = function (x, rs, lastRow, ghost) {
      var bt = lastRow && !all && end && end[0] ? end[0].bt || x.bt : x.bt;
      return '<td' + (x.cs > 1 ? ' colspan="' + x.cs + '"' : '') + (rs > 1 ? ' rowspan="' + rs + '"' : '') + ' style="text-align:' + (x.al === 'c' ? 'center' : x.al === 'e' ? 'end' : 'start') + ';color:' + x.fg + (x.bg ? ';background-color:' + x.bg : '') + (x.b ? ';font-weight:700' : '') + ';' +
        side('top', x.tp) + side('bottom', bt) + side('inline-start', x.s) + side('inline-end', x.e) + '">' + (ghost ? '' : x.k === 'chk' ? (x.t === 'v' ? TICK : CROSS) : rich(x.t, st.lang)) + '</td>';
    };
    var row = function (r, h) { return '<tr' + (h ? ' style="--rh:' + h + 'px"' : '') + '>' + r + '</tr>'; }, h = vw.head.map(function (r) { return row(r.map(function (x) { return cell(x, x.rs); }).join('')); }).join('');
    for (var i = a; i < b; i++) {
      var out = vw.body[i].map(function (x) { return { c: x.c, h: cell(x, Math.min(x.rs, b - i), i + Math.min(x.rs, b - i) === b) }; });
      // خانة مدموجة بدات فالصفحة اللي قبل
      if (i === a && a) for (var p = 0; p < a; p++) vw.body[p].forEach(function (x) { if (p + x.rs > a) out.push({ c: x.c, h: cell(x, Math.min(p + x.rs, b) - a, p + x.rs >= b, 1) }); });
      h += row(out.sort(function (m, n) { return m.c - n.c; }).map(function (o) { return o.h; }).join(''), tb.rh && tb.rh[i]);
    }
    if (foot) h += vw.foot.map(function (r) { return row(r.map(function (x) { return cell(x, 1); }).join('')); }).join('');
    return '<table style="font-size:' + z + 'px;--py:' + PADY[tb.dens] + 'px;--rh:' + (z * 1.5 + 2 * PADY[tb.dens]) + 'px"><colgroup>' + tb.w.map(function (w) { return '<col style="width:' + w + '%">'; }).join('') + '</colgroup><tbody>' + h + '</tbody></table>';
  }

  // كيصاوب الورقة: كيقيس كل بلوك وكيوزعهم على الصفحات. كيرجع عدد الصفحات
  function build(sheet, st, live) {
    dress(sheet, st);
    var D = dims(st), W = D.w - 2 * PAD, max = D.h - 2 * PAD, cx = M.compute(st), v = M.view(st, cx), wd = M.widths(st, W, v), ms = measurer(st), B = [], li = st.lang === 'fr' ? 1 : 0;
    var top = lines(st.org).map(function (s) { return '<div class="og">' + rich(s, st.lang) + '</div>'; }).join('') + (st.title ? '<div class="tt" style="color:' + M.dark(st.color) + '">' + rich(st.title, st.lang) + '</div>' : '') + lines(st.sub).map(function (s) { return '<div class="su">' + rich(s, st.lang) + '</div>'; }).join('');
    if (top) B.push({ h: top, cls: 'top' });
    var MT = { v: v, w: wd.w, fs: wd.fs, dens: st.dens, cls: '' }; B.push(MT);
    var sv = M.statsView(st, cx); if (sv) B.push({ v: sv, w: sv.w, fs: Math.min(st.fs, 13), dens: 1, cls: 'gap' });
    var half = null;
    st.charts.forEach(function (ch) {
      var s = ch.size === 's', w = s ? (W - 16) / 2 : W, g = C.layout(st, ch, w, ms, cx), h = g ? C.html(g, st.lang) : live ? '<div class="nochart" style="width:' + w + 'px">' + (ch.n ? '<b>' + esc(ch.n) + '</b>' : '') + ['اكتب الأرقام في الجدول ليظهر المبيان هنا', 'Remplissez le tableau : le graphique apparaîtra ici'][li] + '</div>' : '';
      if (h) { if (s && half) { half.h += h; half = null; } else { B.push({ h: h, cls: 'gap chr' }); half = s ? B[B.length - 1] : null; } }
      if (ch.m === 'cnt' && ch.tbl) { var f = M.freqView(st, ch, cx); if (f) { B.push({ v: f, w: f.w, fs: Math.min(st.fs, 13), dens: 1, cls: 'gap' }); half = null; } }
    });
    if (lines(st.note).length) B.push({ h: lines(st.note).map(function (s) { return '<div>' + rich(s, st.lang) + '</div>'; }).join(''), cls: 'gap nt' });
    if (st.signs.length) B.push({ h: (st.signs.length === 1 ? '<div></div>' : '') + st.signs.map(function (s) { return '<div>' + rich(s, st.lang) + '</div>'; }).join(''), cls: 'gap sg' });
    var wrap = function (b, inner) { return '<div class="bk ' + b.cls + '">' + inner + '</div>'; };
    sheet.innerHTML = '<div class="pg"><div class="tp" style="height:auto">' + B.map(function (b) { return wrap(b, b.v ? tableHtml(st, b, 0, b.v.body.length, 1) : b.h); }).join('') + '</div></div>';
    var k = sheet.getBoundingClientRect().width / D.w || 1, H = function (n) { return n.getBoundingClientRect().height / k; };
    // الأسطر كتكبر حتى يعمر الجدول الورقة، إلا كان كلشي داخل فورقة وحدة
    build.rh = null;
    if (st.fill) {
      var all = function () { return Array.prototype.reduce.call(sheet.querySelectorAll('.bk'), function (a, n) { return a + H(n); }, 0); }, mi = B.indexOf(MT), spare = max - 3 - all(), nb0 = v.body.length;
      if (spare > 0) {
        var node = sheet.querySelectorAll('.bk')[mi], trs = Array.prototype.map.call(node.querySelectorAll('tr'), H).slice(v.head.length, v.head.length + nb0);
        for (var t = 0; t < 3 && Math.abs(spare) > 1; t++) {
          MT.rh = (MT.rh || trs).map(function (h) { return Math.round((h + spare / nb0) * 100) / 100; });
          node.innerHTML = tableHtml(st, MT, 0, nb0, 1); spare = max - 3 - all();
        }
        if (spare < -2) MT.rh = null;
        build.rh = MT.rh;
      }
      if (!MT.rh) node && (node.innerHTML = tableHtml(st, MT, 0, nb0, 1));
    }
    var pages = [[]], y = 0, next = function () { pages.push([]); y = 0; }, push = function (h) { pages[pages.length - 1].push(h); };
    each(sheet.querySelectorAll('.bk'), function (n, i) {
      var b = B[i], h = H(n);
      if (!b.v) { if (y && y + h > max + .5) next(); push(wrap(b, b.h)); y += h; return; }
      var rows = Array.prototype.map.call(n.querySelectorAll('tr'), H), nh = b.v.head.length, nb = b.v.body.length, sum = function (a) { return a.reduce(function (p, q) { return p + q; }, 0); };
      var hh = sum(rows.slice(0, nh)), body = rows.slice(nh, nh + nb), fh = sum(rows.slice(nh + nb)), pad = Math.max(0, h - sum(rows));
      // الأسطر المدموجة كتبقى مجموعة إلا كانت كتدخل فصفحة
      var groups = [], g = null;
      for (var r = 0, to = 0; r < nb; r++) { if (r >= to) { g = { a: r, b: r + 1, h: 0 }; groups.push(g); to = r + 1; } b.v.body[r].forEach(function (x) { to = Math.max(to, r + x.rs); }); g.h += body[r]; g.b = r + 1; }
      groups = [].concat.apply([], groups.map(function (q) { if (q.h <= max - hh - fh) return [q]; var o = []; for (var j = q.a; j < q.b; j++) o.push({ a: j, b: j + 1, h: body[j] }); return o; }));
      if (y && y + pad + hh + groups[0].h + (groups.length === 1 ? fh : 0) > max + .5) next();
      var a = 0, used = y + pad + hh, first = true;
      var flush = function (e, last) { push(wrap(first ? b : { cls: '' }, tableHtml(st, b, a, e, last))); a = e; first = false; };
      groups.forEach(function (q, j) {
        var need = q.h + (j === groups.length - 1 ? fh : 0);
        if (used + need > max + .5 && q.a > a) { flush(q.a, 0); next(); used = hh; }
        used += need;
      });
      flush(nb, 1); y = used;
    });
    var np = pages.length;
    sheet.firstChild.innerHTML = pages.map(function (p, i) { return '<div class="tp" style="height:' + D.h + 'px">' + p.join('') + (st.pageNo && np > 1 ? '<div class="no">' + (i + 1) + ' / ' + np + '</div>' : '') + '</div>'; }).join('');
    sheet.style.minHeight = np * D.h + 'px';
    build.tight = wd.tight && v.body.concat(v.head).some(function (r) { return r.some(function (x) { return x.t && x.k !== 'num'; }); });
    return np;
  }

  /* ---------- صفحة اللائحة ---------- */
  var hubEl = $('tabHub');
  if (hubEl) { hub(); return; }
  function hub() {
    var paint = function (n) {
      var st = T.make(T.find(n.dataset.thumb), UI, true), d = document.createElement('div');
      if (n.dataset.thumb === 'jadwal-farigh') { st.zebra = 1; st.cols.forEach(function (c, i) { c.n = tr('العمود ', 'Colonne ') + (i + 1); }); while (st.rows.length < 12) M.insRow(st, 0); }
      n.innerHTML = ''; n.appendChild(d); n.classList.toggle('land', st.ori === 'l'); build(d, st);
    };
    var list = document.querySelectorAll('[data-thumb]'), all = function () { each(list, paint); };
    if (document.fonts) document.fonts.load('700 16px "CV Plex"', 'aأ').then(all, all); else all();
    var norm = function (s) { return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f\u064B-\u0652\u0654\u0655]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي'); }, q = $('tabQ');
    q.addEventListener('input', function () {
      var words = norm(q.value).split(/\s+/).filter(Boolean), any = false;
      each(hubEl.querySelectorAll('.dg'), function (g) {
        var shown = 0;
        each(g.querySelectorAll('.dcard'), function (c) { var t = norm(c.textContent), ok = words.every(function (w) { return t.indexOf(w) >= 0; }); c.hidden = !ok; if (ok) shown++; });
        g.hidden = !shown; if (shown) any = true;
      });
      $('tabNone').hidden = any;
    });
    var go = $('sizeGo'), href = go.getAttribute('href'), upd = function () {
      var r = Math.min(M.MAX_ROWS, Math.max(1, parseInt($('sizeR').value, 10) || 8)), c = Math.min(M.MAX_COLS, Math.max(1, parseInt($('sizeC').value, 10) || 4)); go.href = href + '#' + r + 'x' + c;
    };
    $('sizeR').addEventListener('input', upd); $('sizeC').addEventListener('input', upd); upd();
  }

  /* ==================== الحالة ==================== */
  var root = $('tabStudio');
  if (!root) return;
  var tp = T.find(root.dataset.id), st, sel = { r1: 0, c1: 0, r2: 0, c2: 0 }, tab = 'cell', dirty = false, busy = false, pages = 1, SHEET, past = [], future = [], typing = '';
  var grid = $('tGrid'), wrapG = $('tWrap');
  // الجدول كاين غير فهاد المتغير: ما كنحفظو والو، لا فالمتصفح لا فالسيرفر (طلب من صاحب الموقع)
  function fresh(lang) {
    st = T.make(tp, lang || UI, false);
    var m = /^#(\d{1,3})x(\d{1,2})$/.exec(location.hash);
    if (m && tp.id === 'jadwal-farigh') st = Object.assign(M.blank(st.lang, Math.min(M.MAX_ROWS, Math.max(1, +m[1])), Math.min(M.MAX_COLS, Math.max(1, +m[2]))), { ori: +m[2] > 6 ? 'l' : 'p', look: 'soft', fill: 1 });
    past = []; future = []; typing = ''; dirty = false; sel = { r1: 0, c1: 0, r2: 0, c2: 0 };
  }
  function colName(lang, i) { return (lang === 'fr' ? 'Colonne ' : 'العمود ') + (i + 1); }
  function snap(key) { // نسخة قبل التغيير، باش يقدر يرجع. key: الكتابة فنفس الخانة كتتحسب تغيير واحد
    if (key && key === typing) return;
    typing = key || ''; past.push(JSON.stringify(st)); if (past.length > 60) past.shift(); future = [];
  }
  function travel(from, to) { if (!from.length) return; to.push(JSON.stringify(st)); st = JSON.parse(from.pop()); typing = ''; clampSel(); all(); }
  function clampSel() { var R = st.rows.length - 1, K = st.cols.length - 1; sel.r1 = Math.min(sel.r1, R); sel.r2 = Math.min(sel.r2, R); sel.c1 = Math.min(sel.c1, K); sel.c2 = Math.min(sel.c2, K); }
  function norm(s) { return { r1: Math.min(s.r1, s.r2), r2: Math.max(s.r1, s.r2), c1: Math.min(s.c1, s.c2), c2: Math.max(s.c1, s.c2) }; }
  function area() { return sel.r1 < 0 ? { r1: 0, r2: -1, c1: sel.c1, c2: sel.c1 } : M.grow(st, sel); }

  /* ==================== شبكة الكتابة ==================== */
  var W0 = { text: 150, num: 110, date: 150, check: 74, no: 48, calc: 116 };
  function editable(col, v) { // كيفاش كيبان الرقم وهو كيتكتب
    if (col.t !== 'num') return v;
    var n = M.parseNum(v, col.unit === '%');
    return n == null ? v : String(col.unit === '%' ? M.clean(n * 100) : n).replace('.', ',');
  }
  function drawGrid() {
    var cx = M.compute(st), dir = st.lang === 'fr' ? 'ltr' : 'rtl', left = wrapG.scrollLeft;
    grid.dir = dir;
    var h = '<thead><tr><th class="rn"><button type="button" data-all title="' + tr('تحديد الكل', 'Tout sélectionner') + '">⛶</button></th>' + st.cols.map(function (c, i) {
      return '<th style="min-width:' + W0[c.t] * (c.t === 'text' ? Math.min(1.6, Math.max(.8, c.k)) : 1) + 'px"><button type="button" class="ch" data-col="' + i + '" aria-label="' + tr('خيارات العمود ', 'Options de la colonne ') + (i + 1) + '"><i>' + kindIcon(c) + '</i>' + tr('خيارات', 'Options') + ' ▾</button><textarea rows="1" data-h="' + i + '" maxlength="120" aria-label="' + tr('اسم العمود ', 'Nom de la colonne ') + (i + 1) + '" placeholder="' + (st.lang === 'fr' ? 'Nom' : 'الاسم') + '">' + esc(c.n) + '</textarea></th>';
    }).join('') + '</tr></thead><tbody>';
    st.rows.forEach(function (row, r) {
      h += '<tr><th class="rn"><button type="button" data-row="' + r + '" aria-label="' + tr('خيارات السطر ', 'Options de la ligne ') + (r + 1) + '">' + (r + 1) + '</button></th>';
      row.forEach(function (x, c) {
        if (cx.cover[r][c]) return;
        var m = M.mergeAt(st, r, c) || { rs: 1, cs: 1 }, col = st.cols[c], full = cx.full[r], at = ' data-r="' + r + '" data-c="' + c + '" aria-label="' + esc((col.n || tr('العمود ', 'Colonne ') + (c + 1)) + ' - ' + (r + 1)) + '"', bg = x.bg ? 'color:' + (x.fg || '#111827') + ';' : x.fg ? 'color:' + x.fg + ';' : '', al = x.al || col.al || (full || col.t !== 'text' ? 'c' : 's'), css = ' style="' + bg + (x.b ? 'font-weight:700;' : '') + 'text-align:' + { s: 'start', c: 'center', e: 'end' }[al] + '"', b;
        if (!full && (col.t === 'calc' || col.t === 'no')) b = '<output tabindex="0" class="ro"' + at + css + '>' + esc(auto(cx, r, c)) + '</output>';
        else if (!full && col.t === 'check') b = '<button type="button" class="ck' + (x.v ? ' ' + x.v : '') + '" data-ck' + at + css + '>' + (x.v === 'v' ? '✓' : x.v === 'x' ? '✗' : '') + '</button>';
        else if (!full && col.t === 'date' && (!x.v || M.parseDate(x.v))) b = '<input type="date"' + at + css + ' value="' + esc(x.v) + '">';
        else if (!full && col.t === 'num') b = '<input type="text" inputmode="decimal" autocomplete="off" maxlength="40" dir="ltr" class="' + (x.v && cx.val(r, c) == null ? 'bad' : '') + '"' + at + css + ' value="' + esc(editable(col, x.v)) + '">';
        else b = '<textarea rows="1" maxlength="' + M.MAX_TEXT + '"' + at + css + '>' + esc(x.v) + '</textarea>';
        h += '<td data-r="' + r + '" data-c="' + c + '"' + (x.bg ? ' style="background:' + x.bg + '"' : '') + (m.cs > 1 ? ' colspan="' + m.cs + '"' : '') + (m.rs > 1 ? ' rowspan="' + m.rs + '"' : '') + '>' + b + '</td>';
      });
      h += '</tr>';
    });
    grid.innerHTML = h + '</tbody><tfoot id="tFoot"></tfoot>';
    each(grid.querySelectorAll('textarea'), fit);
    foot(cx); wrapG.scrollLeft = left; mark();
  }
  function kindIcon(c) { return { text: tr('نص', 'Abc'), num: c.unit === '%' ? '%' : c.unit === 'DH' ? 'DH' : '123', date: '📅', check: '✓', no: '#', calc: 'ƒ' }[c.t]; }
  function auto(cx, r, c) { var v = cx.val(r, c); return st.cols[c].t === 'no' ? (v == null ? '' : String(v)) : M.fmt(v, st.cols[c], st.lang); }
  function fit(n) { n.style.height = 'auto'; n.style.height = n.scrollHeight + 'px'; }
  function foot(cx) {
    $('tFoot').innerHTML = M.view(st, cx).foot.map(function (r) { return '<tr><th class="rn"></th>' + r.map(function (x) { return '<td colspan="' + x.cs + '" style="text-align:' + (x.al === 'c' ? 'center' : 'start') + '">' + rich(x.t, st.lang) + '</td>'; }).join('') + '</tr>'; }).join('');
  }
  function recalc() { // الحساب بلا ما نعاودو رسم الشبكة (باش ما يضيعش المؤشر)
    var cx = M.compute(st);
    each(grid.querySelectorAll('output.ro'), function (n) { n.textContent = auto(cx, +n.dataset.r, +n.dataset.c); });
    foot(cx);
  }
  function mark() {
    var a = area();
    each(grid.querySelectorAll('td[data-r]'), function (n) {
      var r = +n.dataset.r, c = +n.dataset.c; n.classList.toggle('on', r >= a.r1 && r <= a.r2 && c >= a.c1 && c <= a.c2);
    });
    each(grid.querySelectorAll('thead th'), function (n, i) { n.classList.toggle('on', i - 1 >= a.c1 && i - 1 <= a.c2); });
  }
  function cellEl(r, c) { return grid.querySelector('td[data-r="' + r + '"][data-c="' + c + '"] > *'); }
  function focusCell(r, c) {
    if (r < 0) { var h = grid.querySelector('[data-h="' + c + '"]'); if (h) h.focus(); return; }
    var m = M.mergeAt(st, r, c); if (m) { r = m.r; c = m.c; }
    var n = cellEl(r, c); if (n) { n.focus(); if (n.select && n.type !== 'date') n.select(); }
  }

  /* ==================== الأدوات ==================== */
  var btn = function (act, label, cls, dis) { return '<button type="button" class="cvb line xs ' + (cls || '') + '" data-do="' + act + '"' + (dis ? ' disabled' : '') + '>' + label + '</button>'; };
  var chip = function (act, v, label, on) { return '<button type="button" data-do="' + act + '" data-v="' + esc(v) + '" class="' + (on ? 'on' : '') + '" aria-pressed="' + !!on + '">' + label + '</button>'; };
  var swatches = function (act, list, cur, none) {
    return '<div class="tsw">' + (none ? '<button type="button" class="no' + (cur ? '' : ' on') + '" data-do="' + act + '" data-v="" aria-label="' + tr('بلا لون', 'Aucune') + '">✕</button>' : '') + list.map(function (c) { return '<button type="button" style="background:' + c + '" class="' + (cur === c ? 'on' : '') + '" data-do="' + act + '" data-v="' + c + '" aria-label="' + c + '"></button>'; }).join('') +
      '<label class="cus' + (cur && list.indexOf(cur) < 0 ? ' on' : '') + '" title="' + tr('لون آخر', 'Autre couleur') + '"><input type="color" data-color="' + act + '" value="' + (cur || '#ffffff') + '" aria-label="' + tr('لون آخر', 'Autre couleur') + '"></label></div>';
  };
  var lab = function (t) { return '<label class="l">' + t + '</label>'; };
  var options = function (list, cur) { return list.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (String(o[0]) === String(cur) ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join(''); };
  function cname(c, i) { return c.n || tr('العمود ', 'Colonne ') + (i + 1); }
  var TYPES = [['text', '', ['نص', 'Texte']], ['num', '', ['رقم', 'Nombre']], ['num', 'DH', ['مبلغ (درهم)', 'Montant (DH)']], ['num', '%', ['نسبة %', 'Pourcentage']], ['date', '', ['تاريخ', 'Date']], ['check', '', ['✓ أو ✗', '✓ ou ✗']], ['no', '', ['ترقيم 1، 2، 3', 'Numéros 1, 2, 3']], ['calc', '', ['حساب تلقائي', 'Calcul automatique']]];
  var OPS = [['sum', ['جمع أعمدة', 'Additionner'], 'n'], ['sub', ['طرح: الأول ناقص الثاني', 'Soustraire : A − B'], 2], ['mul', ['ضرب: الأول × الثاني', 'Multiplier : A × B'], 2], ['div', ['قسمة: الأول ÷ الثاني', 'Diviser : A ÷ B'], 2], ['avg', ['معدل أعمدة', 'Moyenne de colonnes'], 'n'], ['pct', ['نسبة من المجموع %', 'Part du total %'], 1], ['run', ['رصيد متراكم (الداخل ناقص الخارج)', 'Solde cumulé (entrées − sorties)'], 2], ['yes', ['عدد ✓', 'Nombre de ✓'], 'k'], ['no', ['عدد ✗', 'Nombre de ✗'], 'k']];
  var opOf = function (k) { return OPS.filter(function (o) { return o[0] === k; })[0]; };
  function usable(col, op) { // الأعمدة اللي ممكن تدخل فالحساب، بلا دوران
    var k = op && op[2] === 'k';
    return st.cols.filter(function (c) { return c !== col && (k ? c.t === 'check' : M.isNum(c) && !M.depends(st, c.id, col.id)); });
  }
  function calcTools(col) {
    var op = opOf(col.op), list = usable(col, op), name = function (c) { return cname(c, st.cols.indexOf(c)); };
    var h = lab(tr('ماذا نحسب؟', 'Que calculer ?')) + '<select class="in" data-set="op">' + options([['', tr('اختر...', 'Choisir...')]].concat(OPS.map(function (o) { return [o[0], o[1][u]]; })), col.op) + '</select>';
    if (!op) return h;
    if (!list.length) return h + '<div class="hint">' + (op[2] === 'k' ? tr('أضف أولا عمودا من نوع ✓ أو ✗.', 'Ajoutez d’abord une colonne de type ✓ ou ✗.') : tr('أضف أولا عمودا فيه أرقام.', 'Ajoutez d’abord une colonne de nombres.')) + '</div>';
    if (typeof op[2] === 'number') {
      var L = op[0] === 'run' ? [tr('الداخل', 'Entrées'), tr('الخارج (اختياري)', 'Sorties (facultatif)')] : op[2] === 1 ? [tr('العمود', 'Colonne')] : [tr('الأول', 'A'), tr('الثاني', 'B')];
      return h + '<div class="r2">' + L.map(function (t, i) { return '<div>' + lab(t) + '<select class="in" data-set="of' + i + '">' + options([['', '...']].concat(list.map(function (c) { return [c.id, name(c)]; })), col.of[i] || '') + '</select></div>'; }).join('') + '</div>';
    }
    return h + lab(tr('الأعمدة المعنية', 'Colonnes concernées')) + '<div class="chips">' + list.map(function (c) { return chip('ofx', c.id, esc(name(c)), col.of.indexOf(c.id) >= 0); }).join('') + '</div>';
  }
  function tools() {
    var a = area(), head = sel.r1 < 0, x = head ? M.cell('') : st.rows[a.r1][a.c1], col = st.cols[sel.c1], many = a.r1 !== a.r2 || a.c1 !== a.c2, mg = !head && M.mergeAt(st, a.r1, a.c1), R = st.rows.length, K = st.cols.length, h;
    if (head && tab !== 'col') tab = 'col';
    each(document.querySelectorAll('[data-tab]'), function (n) { n.classList.toggle('on', n.dataset.tab === tab); n.setAttribute('aria-pressed', n.dataset.tab === tab); });
    if (tab === 'cell') {
      h = '<div class="tl">' + chip2('b', x.b, '<b>' + tr('غليظ', 'Gras') + '</b>') + ['s', 'c', 'e'].map(function (v, i) { return chip2('al:' + v, x.al === v, [tr('بداية', 'Début'), tr('وسط', 'Centre'), tr('نهاية', 'Fin')][i]); }).join('') + '</div>' +
        '<div class="tl">' + (many && !(mg && mg.rs === a.r2 - a.r1 + 1 && mg.cs === a.c2 - a.c1 + 1) ? btn('merge', tr('دمج الخانات المحددة', 'Fusionner la sélection')) : '') +
        btn('mergeE', tr('دمج مع التالية', 'Fusionner avec la suivante'), '', a.c2 >= K - 1) + btn('mergeB', tr('دمج مع التحتية', 'Fusionner avec celle du dessous'), '', a.r2 >= R - 1) + (mg ? btn('split', tr('فك الدمج', 'Séparer')) : '') + btn('clear', tr('مسح المحتوى', 'Vider')) + '</div>' +
        lab(tr('لون الخلفية', 'Couleur de fond')) + swatches('bg', FILLS, x.bg, 1) + lab(tr('لون الكتابة', 'Couleur du texte')) + swatches('fg', INKS, x.fg, 1);
    } else if (tab === 'row') {
      var full = mg && mg.c === 0 && mg.cs === K && K > 1;
      h = '<div class="tl">' + btn('rowUp', tr('+ سطر فوقه', '+ Ligne au-dessus')) + btn('rowDn', tr('+ سطر تحته', '+ Ligne en dessous')) + btn('rowDup', tr('نسخ السطر', 'Dupliquer')) + btn('rowMvU', '▲ ' + tr('إلى فوق', 'Monter'), '', a.r1 === 0) + btn('rowMvD', '▼ ' + tr('إلى تحت', 'Descendre'), '', a.r2 === R - 1) + '</div><div class="tl">' +
        (K > 1 ? btn('rowTitle', full ? tr('إلغاء سطر العنوان', 'Annuler la ligne de titre') : tr('اجعله سطر عنوان', 'En faire une ligne de titre')) : '') + btn('rowDel', tr('حذف السطر', 'Supprimer la ligne'), 'red', R < 2) + '</div>';
    } else {
      var isN = M.isNum(col), tots = M.totals(col);
      h = lab(tr('نوع العمود', 'Type de colonne')) + '<div class="chips">' + TYPES.map(function (t) { return chip('type', t[0] + '|' + t[1], t[2][u], col.t === t[0] && (t[0] !== 'num' || (t[1] ? col.unit === t[1] : col.unit !== 'DH' && col.unit !== '%'))); }).join('') + '</div>' + (col.t === 'calc' ? calcTools(col) : '');
      if (tots.length) h += lab(tr('في آخر الجدول', 'En bas du tableau')) + '<div class="chips">' + tots.map(function (f) { return chip('tot', f, col.t === 'check' ? tr('عدد ✓', 'Nombre de ✓') : M.FN_LABEL[f][u], col.tot.indexOf(f) >= 0); }).join('') + '</div>';
      if (col.tot.indexOf('wavg') >= 0) h += lab(tr('عمود المعاملات', 'Colonne des coefficients')) + '<select class="in" data-set="by">' + options([['', tr('اختر...', 'Choisir...')]].concat(st.cols.filter(function (c) { return c !== col && M.isNum(c); }).map(function (c) { return [c.id, cname(c, st.cols.indexOf(c))]; })), col.by) + '</select>';
      if (isN) h += '<div class="r2"><div>' + lab(tr('الأرقام بعد الفاصلة', 'Chiffres après la virgule')) + '<select class="in" data-set="dec">' + options([['', tr('تلقائي', 'Automatique')], [0, '0'], [1, '1'], [2, '2'], [3, '3']], col.dec == null ? '' : col.dec) + '</select></div><div>' + lab(tr('الوحدة (كغ، ساعة، درهم...)', 'Unité (kg, h, DH...)')) + '<input class="in" data-set="unit" maxlength="12" value="' + esc(col.unit) + '"></div></div>';
      h += '<div class="r2"><div>' + lab(tr('عرض العمود', 'Largeur')) + '<div class="tl">' + btn('w-', '−') + btn('w+', '+') + '</div></div><div>' + lab(tr('محاذاة', 'Alignement')) + '<div class="chips">' + ['s', 'c', 'e'].map(function (v, i) { return chip('cal', v, [tr('بداية', 'Début'), tr('وسط', 'Centre'), tr('نهاية', 'Fin')][i], col.al === v); }).join('') + '</div></div></div>' +
        lab(tr('عنوان مشترك فوق عدة أعمدة (اختياري)', 'Titre commun au-dessus de plusieurs colonnes (facultatif)')) + '<input class="in" data-set="g" maxlength="80" value="' + esc(col.g) + '"><div class="hint">' + tr('اكتب نفس العنوان في الأعمدة المتجاورة فتجتمع تحته.', 'Écrivez le même titre dans les colonnes voisines : elles se regroupent.') + '</div>' +
        '<div class="tl" style="margin-top:10px">' + btn('colA', tr('+ عمود قبله', '+ Colonne avant')) + btn('colB', tr('+ عمود بعده', '+ Colonne après')) + btn('colMvA', tr('تقديم', 'Avancer'), '', sel.c1 === 0) + btn('colMvB', tr('تأخير', 'Reculer'), '', sel.c1 === K - 1) + btn('colDel', tr('حذف العمود', 'Supprimer la colonne'), 'red', K < 2) + '</div>';
    }
    $('tTools').innerHTML = h;
    $('tWhere').textContent = tab === 'row' ? tr('السطر ', 'Ligne ') + (a.r1 + 1) : tab === 'col' ? cname(col, sel.c1) : many && !mg ? tr('خانات محددة', 'Cases sélectionnées') : cname(col, sel.c1) + ' · ' + (a.r1 + 1);
    $('nRows').textContent = R; $('nCols').textContent = K;
    $('undo').disabled = !past.length; $('redo').disabled = !future.length;
  }
  function chip2(act, on, label) { return '<button type="button" class="cvb line xs' + (on ? ' on' : '') + '" data-do="' + act + '" aria-pressed="' + !!on + '">' + label + '</button>'; }

  /* ---------- ارسم جدولك: ورقة A4 صغيرة كتتبع الأصبع ---------- */
  var PK = $('pkSheet');
  function numbered() { return st.cols[0].t === 'no' && !st.cols[0].n; }
  function resize(r, c) { // كنزيدو ولا كننقصو من الآخر، واللي مكتوب كيبقى
    r = Math.min(M.MAX_ROWS, Math.max(1, r)); c = Math.min(M.MAX_COLS, Math.max(1, c)); if (numbered()) c = Math.max(2, c);
    while (st.rows.length < r) M.insRow(st, st.rows.length);
    while (st.rows.length > r) M.delRow(st, st.rows.length - 1);
    while (st.cols.length < c) M.insCol(st, st.cols.length);
    while (st.cols.length > c) M.delCol(st, st.cols.length - 1);
    st.dens = r > (st.ori === 'l' ? 20 : 30) ? 0 : 1; clampSel();
  }
  function kind(v) {
    if (v === 'sq') { var b = M.blank(st.lang, st.ori === 'l' ? 14 : 29, 20); ['font', 'color', 'look', 'ori', 'fill'].forEach(function (k) { b[k] = st[k]; }); b.nohead = b.eq = 1; b.fill = 1; st = b; sel = { r1: 0, c1: 0, r2: 0, c2: 0 }; return; }
    if (st.cols.length === 20 && st.nohead && st.eq) { resize(15, 4); st.nohead = st.eq = 0; }
    if (v === 'no' && !numbered()) M.insCol(st, 0, Object.assign(M.newCol('', 'no'), { k: .5 }));
    if (v === 'plain' && numbered() && st.cols.length > 1) M.delCol(st, 0);
    clampSel();
  }
  function drawPick(live) {
    if (!PK) return;
    var l = st.ori === 'l', W = l ? 297 : 210, H = l ? 210 : 297, m = 13, w = W - 2 * m, h = H - 2 * m, R = st.rows.length, K = st.cols.length, nr = R + (st.nohead ? 0 : 1), s = '', no = numbered(), fr = st.lang === 'fr';
    var nw = no ? w / K * .5 : 0, cw = no ? (w - nw) / (K - 1) : w / K, x = m, line = function (a, b, c, d) { s += '<path d="M' + a.toFixed(1) + ' ' + b.toFixed(1) + 'L' + c.toFixed(1) + ' ' + d.toFixed(1) + '"/>'; };
    if (!st.nohead) s += '<rect x="' + m + '" y="' + m + '" width="' + w + '" height="' + (h / nr) + '" fill="' + M.mix(st.color, .22) + '" stroke="none"/>';
    for (var i = 0; i <= nr; i++) line(m, m + h * i / nr, m + w, m + h * i / nr);
    for (i = 0; i <= K; i++) { var p = no && i ? nw + (i - 1) * cw : i * cw; p = m + (fr ? p : w - p); line(p, m, p, m + h); }
    $('pkSvg').setAttribute('viewBox', '0 0 ' + W + ' ' + H); $('pkSvg').innerHTML = '<g fill="none" stroke="' + st.color + '" stroke-width="' + (nr > 45 ? .4 : .8) + '">' + s + '</g>';
    PK.style.aspectRatio = W + '/' + H; PK.classList.toggle('land', l); PK.classList.toggle('live', !!live);
    $('pkBig').textContent = K + ' × ' + R;
    [['pkC', K], ['pkR', R]].forEach(function (a) { if (document.activeElement !== $(a[0])) $(a[0]).value = a[1]; });
    $('pkColors').innerHTML = swatches('color', ['#374151', '#0a5c45', '#1d4f91', '#6a3fa0', '#b45309', '#be185d'], st.color);
    var sq = K === 20 && st.nohead && st.eq;
    each(root.querySelectorAll('[data-do="kind"],[data-do="size"]'), function (n) { var v = n.dataset.v, on = n.dataset.do === 'size' ? v === R + 'x' + K : sq ? v === 'sq' : v === (no ? 'no' : 'plain'); n.classList.toggle('on', on); n.setAttribute('aria-pressed', on); });
  }
  if (PK) (function () {
    var down = false, last = '';
    var move = function (e) {
      var b = PK.getBoundingClientRect(), l = st.ori === 'l', fx = (e.clientX - b.left) / b.width, fy = (e.clientY - b.top) / b.height, one = function (v) { return Math.min(1, Math.max(0, (v - .06) / .88)); };
      if (st.lang !== 'fr') fx = 1 - fx;
      var c = Math.max(1, Math.ceil(one(fx) * (l ? 14 : 10))), r = Math.max(1, Math.ceil(one(fy) * (l ? 25 : 40)));
      if (last === r + 'x' + c) return;
      last = r + 'x' + c; resize(r, c); drawPick(1); later();
    };
    PK.addEventListener('pointerdown', function (e) { if (e.button) return; e.preventDefault(); down = true; last = ''; snap(); try { PK.setPointerCapture(e.pointerId); } catch (x) { /* متصفح قديم */ } if (document.activeElement) document.activeElement.blur(); if (st.cols.length === 20 && st.nohead && st.eq) st.nohead = st.eq = 0; move(e); });
    PK.addEventListener('pointermove', function (e) { if (down) move(e); });
    ['pointerup', 'pointercancel'].forEach(function (n) { PK.addEventListener(n, function () { if (down) { down = false; all(); } }); });
    each([$('pkC'), $('pkR')], function (n) { n.addEventListener('change', function () { snap('pk'); resize(parseInt($('pkR').value, 10) || 1, parseInt($('pkC').value, 10) || 1); all(); n.value = n.id === 'pkC' ? st.cols.length : st.rows.length; }); });
  })();

  /* ---------- الشكل، النصوص، المبيانات ---------- */
  function look() {
    each(root.querySelectorAll('[data-opt]'), function (n) {
      var on = String(st[n.dataset.opt]) === n.dataset.v; n.classList.toggle('on', on); n.setAttribute('aria-pressed', on);
    });
    each(root.querySelectorAll('[data-flag]'), function (n) { n.checked = !!st[n.dataset.flag]; });
    each(root.querySelectorAll('[data-text]'), function (n) { n.value = n.dataset.text === 'signs' ? st.signs.join('\n') : st[n.dataset.text]; n.dir = st.lang === 'fr' ? 'ltr' : 'rtl'; });
    $('tColors').innerHTML = swatches('color', COLORS, st.color);
    $('fsVal').textContent = st.fs; drawPick();
    $('tvaOn').checked = st.tva != null; $('tvaRate').hidden = st.tva == null; $('tvaIn').value = st.tva == null ? '20' : String(st.tva).replace('.', ',');
    $('tvaHint').hidden = st.tva == null || M.taxCol(st) >= 0;
    var nums = st.cols.filter(M.isNum); $('statOn').checked = !!st.stats.on; $('statOn').disabled = !nums.length;
    $('statCols').innerHTML = st.stats.on && nums.length > 1 ? '<div class="chips">' + nums.map(function (c) { return chip('stat', c.id, esc(cname(c, st.cols.indexOf(c))), !st.stats.of.length || st.stats.of.indexOf(c.id) >= 0); }).join('') + '</div>' : '';
  }
  var CT = [['bar', 'أعمدة', 'Barres'], ['hbar', 'أشرطة أفقية', 'Barres horizontales'], ['stack', 'أعمدة متراكمة', 'Barres empilées'], ['line', 'خط', 'Courbe'], ['area', 'مساحة', 'Aire'], ['pie', 'دائرة', 'Camembert'], ['donut', 'حلقة', 'Anneau']];
  function charts() {
    var cx = M.compute(st), xs = st.cols.filter(function (c) { return c.t !== 'calc'; }), ys = st.cols.filter(M.isNum), name = function (c) { return cname(c, st.cols.indexOf(c)); };
    $('tCharts').innerHTML = st.charts.map(function (ch, i) {
      var pie = ch.t === 'pie' || ch.t === 'donut', d = M.chartData(st, ch, cx), cnt = ch.m === 'cnt', n = d ? (pie ? d.cats : d.series.map(function (s) { return s.n; })) : [];
      return '<div class="it-card" data-ch="' + i + '"><div class="it-bar"><strong>' + tr('المبيان ', 'Graphique ') + (i + 1) + '</strong>' + (d ? btn('png', tr('تحميل صورة', 'Télécharger l’image')) : '') + '<button type="button" class="ib del" data-do="chDel" aria-label="' + tr('حذف المبيان', 'Supprimer le graphique') + '">✕</button></div>' +
        lab(tr('الشكل', 'Forme')) + '<div class="chips">' + CT.map(function (t) { return chip('cht', t[0], t[1 + u], ch.t === t[0]); }).join('') + '</div>' +
        lab(tr('ماذا نرسم؟', 'Que représenter ?')) + '<div class="chips">' + chip('chm', 'val', tr('أرقام الأعمدة', 'Les nombres des colonnes'), !cnt) + chip('chm', 'cnt', tr('عدد مرات كل جواب', 'Le nombre de chaque réponse'), cnt) + '</div>' +
        lab(cnt ? tr('عمود الأجوبة', 'Colonne des réponses') : tr('الأسماء من العمود', 'Noms pris dans la colonne')) + '<select class="in" data-chs="x">' + options([['', '...']].concat(xs.map(function (c) { return [c.id, name(c)]; })), ch.x) + '</select>' +
        (cnt ? '<label class="dchk"><input type="checkbox" data-chf="tbl"' + (ch.tbl ? ' checked' : '') + '>' + tr('أضف جدول الأعداد والنسب المئوية', 'Ajouter le tableau des effectifs et pourcentages') + '</label>'
          : lab(pie ? tr('الأرقام من العمود', 'Nombres pris dans la colonne') : tr('الأرقام من الأعمدة', 'Nombres pris dans les colonnes')) + (ys.length ? '<div class="chips">' + ys.map(function (c) { return chip('chy', c.id, esc(name(c)), pie ? ch.y[0] === c.id : ch.y.indexOf(c.id) >= 0); }).join('') + '</div>' : '<div class="hint">' + tr('لا يوجد عمود أرقام بعد. اختر نوع العمود «رقم» من خيارات العمود.', 'Aucune colonne de nombres. Choisissez le type « Nombre » dans les options de colonne.') + '</div>')) +
        lab(tr('عنوان المبيان', 'Titre du graphique')) + '<input class="in" data-chs="n" maxlength="120" value="' + esc(ch.n) + '">' +
        '<div class="r2"><div>' + lab(tr('الحجم', 'Taille')) + '<div class="chips">' + chip('chz', 'l', tr('عرض كامل', 'Pleine largeur'), ch.size !== 's') + chip('chz', 's', tr('نصف العرض', 'Demi-largeur'), ch.size === 's') + '</div></div><div>' + lab(tr('الألوان', 'Couleurs')) + '<div class="chips">' + chip('chp', '', tr('متنوعة', 'Variées'), !ch.pal) + chip('chp', 'mono', tr('درجات لون واحد', 'Une seule teinte'), ch.pal === 'mono') + '</div></div></div>' +
        '<label class="dchk"><input type="checkbox" data-chf="vals"' + (ch.vals ? ' checked' : '') + '>' + tr('إظهار الأرقام على المبيان', 'Afficher les valeurs sur le graphique') + '</label>' +
        (n.length ? '<div class="chc">' + n.map(function (s, j) { return '<label><input type="color" data-chc="' + j + '" value="' + C.colorOf(st, ch, j, n.length) + '"><span>' + esc(s || '-') + '</span></label>'; }).join('') + '</div>' : '') +
        (d && d.neg ? '<div class="hint">' + tr('الدائرة لا تعرض الأرقام السالبة. اختر الأعمدة.', 'Un camembert n’affiche pas les nombres négatifs. Choisissez les barres.') + '</div>' : '') +
        (d ? '' : '<div class="hint">' + tr('اكتب الأرقام في الجدول ليظهر المبيان.', 'Remplissez le tableau pour voir le graphique.') + '</div>') + '</div>';
    }).join('');
    $('chAdd').hidden = st.charts.length >= 4;
  }
  function addChart() {
    var y = st.cols.filter(M.isNum), txt = st.cols.filter(function (c) { return c.t === 'text' || c.t === 'date'; }), cx = M.compute(st);
    var best = y.filter(function (c) { return cx.column(cx.idx[c.id]).length; })[0] || y[0];
    st.charts.push({ t: 'bar', m: best || !txt.length ? 'val' : 'cnt', x: (txt[0] || {}).id || '', y: best ? [best.id] : [], n: '', tbl: 0, size: 'l', vals: 1, pal: '', cols: {} });
  }

  /* ---------- المعاينة ---------- */
  function paper(host, mode, onCss) {
    if (!host.attachShadow) { var d = document.createElement('div'); host.appendChild(d); if (onCss) setTimeout(onCss, 0); return d; }
    var r = host.attachShadow({ mode: mode }), left = 2;
    r.innerHTML = '<link rel="stylesheet" href="/cv-builder.css"><link rel="stylesheet" href="/table-studio.css"><style>:host{display:block}</style><div class="sheet"></div>';
    each(r.querySelectorAll('link'), function (l) { l.onload = l.onerror = function () { if (!--left && onCss) onCss(); }; });
    return r.lastChild;
  }
  function render() {
    var stage = $('pvStage'), host = $('sheetHost'), sc = $('pvScale'), D = dims(st);
    host.style.transform = 'none'; host.style.width = D.w + 'px';
    pages = build(SHEET, st, true);
    var k = Math.min(1, Math.max(240, stage.clientWidth - 2 * parseFloat(getComputedStyle(stage).paddingLeft || 0)) / D.w);
    host.style.transform = 'scale(' + k + ')'; sc.style.width = D.w * k + 'px'; sc.style.height = pages * D.h * k + 'px';
    each(sc.querySelectorAll('.pbreak'), function (n) { n.remove(); });
    for (var i = 1; i < pages; i++) { var b = document.createElement('div'); b.className = 'pbreak'; b.style.top = i * D.h * k + 'px'; b.innerHTML = '<span>' + tr('نهاية الصفحة ', 'Fin de la page ') + i + '</span>'; sc.appendChild(b); }
    $('pgCount').textContent = pages === 1 ? tr('صفحة واحدة', '1 page') : u ? pages + ' pages' : pages === 2 ? 'صفحتان' : pages + (pages > 10 ? ' صفحة' : ' صفحات');
    $('tight').hidden = !(build.tight && st.ori === 'p');
  }
  var rt, ct;
  function later() { dirty = true; clearTimeout(rt); rt = setTimeout(render, 140); }
  function all() { dirty = true; drawGrid(); tools(); look(); charts(); later(); }
  function typed() { recalc(); $('undo').disabled = !past.length; $('redo').disabled = true; later(); clearTimeout(ct); ct = setTimeout(function () { if (!$('tCharts').contains(document.activeElement)) charts(); }, 500); }

  /* ==================== الأفعال ==================== */
  function full(r) { var m = M.mergeAt(st, r, 0); return !!m && m.cs === st.cols.length && st.cols.length > 1; }
  function act(b) {
    var d = b.dataset.do, v = b.dataset.v, a = area(), col = st.cols[sel.c1], chEl = b.closest('[data-ch]'), ch = chEl && st.charts[+chEl.dataset.ch];
    var put = function (f) { for (var r = a.r1; r <= a.r2; r++) for (var c = a.c1; c <= a.c2; c++) f(st.rows[r][c]); };
    if (d === 'png') return png(ch);
    if (d === 'undo') return travel(past, future);
    if (d === 'redo') return travel(future, past);
    snap();
    var ok = true, x = a.r1 >= 0 && a.r2 >= 0 ? st.rows[a.r1][a.c1] : null, K = st.cols.length;
    if (d === 'b') { var on = x.b ? 0 : 1; put(function (q) { q.b = on; }); }
    else if (d.slice(0, 3) === 'al:') { var al = x.al === d[3] ? '' : d[3]; put(function (q) { q.al = al; }); }
    else if (d === 'bg' || d === 'fg') put(function (q) { q[d] = v; });
    else if (d === 'clear') put(function (q) { q.v = ''; });
    else if (d === 'merge') { a = M.merge(st, a); sel = { r1: a.r1, c1: a.c1, r2: a.r1, c2: a.c1 }; }
    else if (d === 'mergeE' || d === 'mergeB') { if (d === 'mergeE') a.c2++; else a.r2++; a = M.merge(st, a); sel = { r1: a.r1, c1: a.c1, r2: a.r1, c2: a.c1 }; }
    else if (d === 'split') M.split(st, a);
    else if (d === 'rowUp') ok = M.insRow(st, a.r1);
    else if (d === 'rowDn') { ok = M.insRow(st, a.r2 + 1); if (ok) sel.r1 = sel.r2 = a.r2 + 1; }
    else if (d === 'rowDup') { ok = M.dupRow(st, a.r1); if (ok) sel.r1 = sel.r2 = a.r1 + 1; }
    else if (d === 'rowMvU') { if (M.move(st, 'r', a.r1, a.r1 - 1)) sel.r1 = sel.r2 = a.r1 - 1; }
    else if (d === 'rowMvD') { if (M.move(st, 'r', a.r2, a.r2 + 1)) sel.r1 = sel.r2 = a.r2 + 1; }
    else if (d === 'rowDel') { for (var r = a.r2; r >= a.r1; r--) M.delRow(st, r); clampSel(); sel.r2 = sel.r1; }
    else if (d === 'rowTitle') {
      if (full(a.r1)) M.split(st, { r1: a.r1, r2: a.r1, c1: 0, c2: K - 1 });
      else { M.split(st, { r1: a.r1, r2: a.r1, c1: 0, c2: K - 1 }); M.merge(st, { r1: a.r1, r2: a.r1, c1: 0, c2: K - 1 }); var t = st.rows[a.r1][0]; t.b = 1; if (!t.bg) t.bg = M.mix(st.color, .18); sel = { r1: a.r1, r2: a.r1, c1: 0, c2: 0 }; }
    }
    else if (d === 'type') { var p = v.split('|'); M.retype(st, sel.c1, p[0], p[1]); }
    else if (d === 'tot') { var i = col.tot.indexOf(v); if (i >= 0) col.tot.splice(i, 1); else { col.tot.push(v); if (v === 'wavg' && !col.by) { var w = st.cols.filter(function (c) { return c !== col && c.t === 'num'; }); if (w.length === 1) col.by = w[0].id; } } }
    else if (d === 'ofx') { i = col.of.indexOf(v); if (i >= 0) col.of.splice(i, 1); else col.of.push(v); }
    else if (d === 'cal') col.al = col.al === v ? '' : v;
    else if (d === 'w+' || d === 'w-') col.k = Math.min(4, Math.max(.3, M.round(col.k * (d === 'w+' ? 1.3 : 1 / 1.3), 3)));
    else if (d === 'colA') ok = M.insCol(st, sel.c1);
    else if (d === 'colB') { ok = M.insCol(st, sel.c1 + 1); if (ok) sel.c1 = sel.c2 = sel.c1 + 1; }
    else if (d === 'colMvA') { if (M.move(st, 'c', sel.c1, sel.c1 - 1)) sel.c1 = sel.c2 = sel.c1 - 1; }
    else if (d === 'colMvB') { if (M.move(st, 'c', sel.c1, sel.c1 + 1)) sel.c1 = sel.c2 = sel.c1 + 1; }
    else if (d === 'colDel') { M.delCol(st, sel.c1); clampSel(); sel.c2 = sel.c1; }
    else if (d === 'addR') ok = M.insRow(st, st.rows.length);
    else if (d === 'subR') { ok = M.delRow(st, st.rows.length - 1); clampSel(); }
    else if (d === 'addC') ok = M.insCol(st, K);
    else if (d === 'subC') { ok = M.delCol(st, K - 1); clampSel(); }
    else if (d === 'color') st.color = v;
    else if (d === 'size') { var z = v.split('x'); resize(+z[0], +z[1]); }
    else if (d === 'kind') kind(v);
    else if (d === 'fs+' || d === 'fs-') st.fs = Math.min(22, Math.max(9, st.fs + (d === 'fs+' ? 1 : -1)));
    else if (d === 'stat') { var nums = st.cols.filter(M.isNum).map(function (c) { return c.id; }), of = st.stats.of.length ? st.stats.of.slice() : nums; i = of.indexOf(v); if (i >= 0) of.splice(i, 1); else of.push(v); st.stats.of = of.length === nums.length ? [] : of; if (!of.length) st.stats.on = 0; }
    else if (d === 'chAdd') addChart();
    else if (d === 'chDel') st.charts.splice(+chEl.dataset.ch, 1);
    else if (d === 'cht') { ch.t = v; ch.cols = {}; }
    else if (d === 'chm') { ch.m = v; ch.cols = {}; if (v === 'cnt') { ch.tbl = 1; var tx = st.cols.filter(function (c) { return c.t === 'text'; }); if (!ch.x && tx[0]) ch.x = tx[tx.length - 1].id; } }
    else if (d === 'chy') { if (ch.t === 'pie' || ch.t === 'donut') ch.y = [v]; else { i = ch.y.indexOf(v); if (i >= 0) ch.y.splice(i, 1); else ch.y.push(v); } ch.cols = {}; }
    else if (d === 'chz') ch.size = v;
    else if (d === 'chp') { ch.pal = v; ch.cols = {}; }
    if (!ok) { past.pop(); toast(d === 'subR' || d === 'subC' ? tr('لا يمكن حذف آخر سطر أو عمود', 'Impossible de supprimer la dernière ligne ou colonne') : tr('وصلت إلى الحد الأقصى: 200 سطر و 20 عمودا', 'Maximum atteint : 200 lignes et 20 colonnes')); }
    all();
  }
  function setCol(k, v) {
    var c = st.cols[sel.c1]; snap('set' + k + sel.c1);
    if (k === 'op') {
      c.op = v; var op = opOf(v), list = usable(c, op).map(function (x) { return x.id; });
      c.of = c.of.filter(function (i) { return list.indexOf(i) >= 0; });
      if (op && op[2] === 'k') c.of = list; else if (op && typeof op[2] === 'number') { c.of = c.of.slice(0, op[2]); while (c.of.length < op[2] && list.length) { var nx = list.filter(function (i) { return c.of.indexOf(i) < 0; })[0]; if (!nx) break; c.of.push(nx); } }
      c.unit = v === 'pct' ? '%' : c.unit === '%' ? '' : c.unit; if (op && op[2] === 'k') { c.unit = ''; c.dec = 0; }
    } else if (/^of\d$/.test(k)) { var i = +k[2]; c.of[i] = v; if (!v) c.of.length = i; c.of = c.of.filter(Boolean); }
    else if (k === 'dec') c.dec = v === '' ? null : +v;
    else c[k] = v;
  }
  // تبديل لغة الجدول: الكلمات الجاهزة كيتبدلو بوحدهم، واللي كتبو الزائر كيبقى
  function setLang(to) {
    if (to === st.lang) return;
    snap();
    var a = st.lang === 'fr' ? 1 : 0, b = 1 - a, dic = {};
    T.words(tp).forEach(function (p) { dic['$' + p[a]] = p[b]; });
    var tx = function (s) { return Object.prototype.hasOwnProperty.call(dic, '$' + s) && s ? dic['$' + s] : s; };
    if (tp.id === 'jadwal-farigh') st.cols.forEach(function (c, i) { if (c.n === colName(st.lang, i)) c.n = colName(to, i); });
    st.title = tx(st.title); st.signs = st.signs.map(tx); st.cols.forEach(function (c) { c.n = tx(c.n); }); st.charts.forEach(function (h) { h.n = tx(h.n); });
    st.rows.forEach(function (r) { r.forEach(function (x) { x.v = tx(x.v); }); });
    st.lang = to; all();
  }

  /* ---------- الكتابة فالشبكة ---------- */
  function cellInput(n) {
    var r = +n.dataset.r, c = +n.dataset.c, col = st.cols[c];
    snap('c' + r + ',' + c);
    st.rows[r][c].v = col.t === 'num' && M.parseNum(n.value, col.unit === '%') != null ? M.normalize(col, n.value) : n.value;
    if (n.tagName === 'TEXTAREA') fit(n);
    typed();
  }
  grid.addEventListener('input', function (e) {
    var n = e.target;
    if (n.dataset.h != null) { snap('h' + n.dataset.h); if (st.nohead) { st.nohead = 0; look(); } st.cols[+n.dataset.h].n = n.value.replace(/\n/g, ' '); fit(n); typed(); } else if (n.dataset.r != null) cellInput(n);
  });
  grid.addEventListener('change', function (e) { // من بعد الكتابة: الرقم كيبان كيفما تفهم
    var n = e.target; if (n.dataset.r == null || n.type === 'date') return;
    var col = st.cols[+n.dataset.c], x = st.rows[+n.dataset.r][+n.dataset.c];
    if (col.t === 'num') { n.value = editable(col, x.v); n.classList.toggle('bad', !!x.v && M.parseNum(x.v, col.unit === '%') == null); }
  });
  function pick(r, c, extend) {
    if (extend && sel.r1 >= 0 && r >= 0) { sel.r2 = r; sel.c2 = c; } else sel = { r1: r, c1: c, r2: r, c2: c };
    mark();
  }
  grid.addEventListener('focusin', function (e) {
    var n = e.target; if (drag) return;
    if (n.dataset.h != null) { typing = ''; pick(-1, +n.dataset.h); tab = 'col'; tools(); } else if (n.dataset.r != null) { typing = ''; pick(+n.dataset.r, +n.dataset.c); tools(); }
  });
  var drag = null, downAt = null;
  grid.addEventListener('mousedown', function (e) {
    var td = e.target.closest('td[data-r]'); if (!td || e.button) return;
    if (e.shiftKey) { e.preventDefault(); pick(+td.dataset.r, +td.dataset.c, 1); tab = 'cell'; tools(); return; }
    drag = null; downAt = td;
  });
  grid.addEventListener('mouseover', function (e) {
    if (!downAt || !(e.buttons & 1)) return;
    var td = e.target.closest('td[data-r]'); if (!td || (td === downAt && !drag)) return;
    if (!drag) { drag = 1; pick(+downAt.dataset.r, +downAt.dataset.c); if (document.activeElement) document.activeElement.blur(); }
    window.getSelection().removeAllRanges(); pick(+td.dataset.r, +td.dataset.c, 1);
  });
  document.addEventListener('mouseup', function () { downAt = null; if (drag) { tab = 'cell'; tools(); setTimeout(function () { drag = null; }, 0); } });
  grid.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b || drag) return;
    if (b.dataset.col != null) { sel = { r1: 0, r2: st.rows.length - 1, c1: +b.dataset.col, c2: +b.dataset.col }; tab = 'col'; mark(); tools(); show(); }
    else if (b.dataset.row != null) { sel = { r1: +b.dataset.row, r2: +b.dataset.row, c1: 0, c2: st.cols.length - 1 }; tab = 'row'; mark(); tools(); show(); }
    else if (b.dataset.all != null) { sel = { r1: 0, r2: st.rows.length - 1, c1: 0, c2: st.cols.length - 1 }; tab = 'cell'; mark(); tools(); show(); }
    else if (b.dataset.ck != null && !e.shiftKey) { snap(); var x = st.rows[+b.dataset.r][+b.dataset.c]; x.v = x.v === 'v' ? 'x' : x.v === 'x' ? '' : 'v'; b.className = 'ck ' + x.v; b.textContent = x.v === 'v' ? '✓' : x.v === 'x' ? '✗' : ''; typed(); }
  });
  // الأدوات فوق الجدول: إلا كانو برا الشاشة كنطلعو ليهم
  function show() { var r = $('tBox').getBoundingClientRect(); if (r.top < 60) $('tBox').scrollIntoView({ block: 'start', behavior: 'smooth' }); }
  grid.addEventListener('keydown', function (e) {
    var n = e.target, h = n.dataset.h != null, r = h ? -1 : +n.dataset.r, c = +(h ? n.dataset.h : n.dataset.c); if (!h && n.dataset.r == null) return;
    if (e.isComposing) return;
    var m = !h && M.mergeAt(st, r, c), down = r + (m ? m.rs : 1), multi = n.tagName === 'TEXTAREA' && /\n/.test(n.value);
    if (e.key === 'Enter' && !e.shiftKey && n.tagName !== 'BUTTON') {
      e.preventDefault();
      if (down >= st.rows.length) { snap(); if (!M.insRow(st, st.rows.length)) { past.pop(); return; } all(); }
      focusCell(down, c);
    } else if (e.key === 'ArrowDown' && !multi && n.type !== 'date' && down < st.rows.length) { e.preventDefault(); focusCell(down, c); }
    else if (e.key === 'ArrowUp' && !multi && n.type !== 'date' && r >= 0) { e.preventDefault(); focusCell(r - 1, c); }
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') document.body.classList.remove('pv-open');
    var ae = document.activeElement, free = !ae || ae === document.body || ae.closest('#tTools') && ae.tagName === 'BUTTON', a = area(), many = a.r1 !== a.r2 || a.c1 !== a.c2;
    if ((e.key === 'Delete' || e.key === 'Backspace') && free && many && ae === document.body) { e.preventDefault(); act({ dataset: { do: 'clear' }, closest: function () { return null; } }); }
    if ((e.ctrlKey || e.metaKey) && !e.altKey && (free || grid.contains(ae))) {
      var k = e.key.toLowerCase();
      if (k === 'z' && !e.shiftKey) { e.preventDefault(); travel(past, future); } else if (k === 'y' || (k === 'z' && e.shiftKey)) { e.preventDefault(); travel(future, past); }
    }
  });
  document.addEventListener('copy', function (e) {
    var a = area(), ae = document.activeElement; if (ae !== document.body || (a.r1 === a.r2 && a.c1 === a.c2) || String(window.getSelection())) return;
    var cx = M.compute(st), out = [];
    for (var r = a.r1; r <= a.r2; r++) { var L = []; for (var c = a.c1; c <= a.c2; c++) { var t = st.cols[c].t, v = t === 'calc' || t === 'no' ? auto(cx, r, c) : t === 'date' ? M.dateText(st.rows[r][c].v) : t === 'num' ? editable(st.cols[c], st.rows[r][c].v) : st.rows[r][c].v; L.push(/[\t\n"]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v); } out.push(L.join('\t')); }
    e.clipboardData.setData('text/plain', out.join('\n')); e.preventDefault();
  });
  function pasteAt(at, text) {
    var data = M.parseTsv(text); snap();
    var w = Math.max.apply(null, data.map(function (x) { return x.length; })), ok = M.paste(st, at, data);
    M.guessTypes(st, at.c, at.c + w - 1); all();
    toast(ok ? tr('تم لصق الجدول', 'Tableau collé') : tr('تم اللصق حتى الحد الأقصى: 200 سطر و 20 عمودا', 'Collé jusqu’au maximum : 200 lignes et 20 colonnes'));
  }
  grid.addEventListener('paste', function (e) {
    var n = e.target, t = (e.clipboardData || window.clipboardData).getData('text'); if (!t || !(/\t/.test(t) || /\n./.test(t.trim()))) return;
    e.preventDefault(); pasteAt(n.dataset.h != null ? { r: -1, c: +n.dataset.h } : { r: +n.dataset.r, c: +n.dataset.c }, t);
  });
  $('pasteGo').addEventListener('click', function () {
    var t = $('pasteIn').value; if (!t.trim()) return;
    if (!/\t/.test(t)) { var ls = t.trim().split('\n'), s = [';', '|', ','].filter(function (q) { return ls.every(function (l) { return l.indexOf(q) > 0; }); })[0]; if (s) t = t.split(s).join('\t'); }
    var hd = $('pasteHead').checked, n = M.parseTsv(t), w = Math.min(M.MAX_COLS, Math.max.apply(null, n.map(function (x) { return x.length; }))), h = Math.min(M.MAX_ROWS, Math.max(1, n.length - (hd ? 1 : 0)));
    // جدول جديد بالقياس ديال اللي تلصق، مع نفس الشكل
    snap(); var b = M.blank(st.lang, h, w);
    ['title', 'sub', 'org', 'note', 'signs', 'font', 'fs', 'ori', 'dens', 'color', 'look', 'zebra', 'first', 'eq', 'center', 'pageNo', 'fill'].forEach(function (k) { b[k] = st[k]; });
    st = b; if (!hd) st.cols.forEach(function (c, i) { c.n = colName(st.lang, i); }); sel = { r1: 0, r2: 0, c1: 0, c2: 0 };
    pasteAt({ r: hd ? -1 : 0, c: 0 }, t); past.pop(); tools(); // تغيير واحد فالرجوع
    $('pasteIn').value = ''; $('pasteBox').open = false;
  });

  /* ==================== التحميل ==================== */
  function fileName() { return ((st.title || tp.n[st.lang === 'fr' ? 1 : 0]).replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '') || 'tableau').slice(0, 90); }
  function give(data, type, name) {
    return window.MMSave.give(new Blob([data], { type: type }), name);
  }
  function fonts() { var f = '"' + FONTS[st.font] + '"'; return document.fonts ? Promise.all([400, 700].map(function (w) { return document.fonts.load(w + ' 16px ' + f, 'aأ'); })) : Promise.resolve(); }
  function cleanPaper() {
    var host = document.createElement('div'), sheet, D = dims(st);
    host.setAttribute('aria-hidden', 'true'); host.style.cssText = 'position:fixed;top:0;left:-3000px;width:' + D.w + 'px;pointer-events:none';
    document.body.appendChild(host);
    var css = new Promise(function (ok) { sheet = paper(host, 'open', ok); }); dress(sheet, st);
    return Promise.all([css, fonts()]).then(function () { return { host: host, sheet: sheet, pages: build(sheet, st, false) }; }).catch(function (e) { host.remove(); throw e; });
  }
  // job كيرجع false إلا الملف مازال ما وصلش للزائر (داخل تطبيق)
  function run(label, done, job) {
    if (busy) return;
    busy = true; document.body.classList.add('pdf-busy'); toast(label);
    Promise.resolve().then(job).then(function (ok) { if (ok !== false) { dirty = false; toast(done); } }, function (e) {
      if (window.console) console.warn('file', e);
      toast(tr('تعذر إنشاء الملف، حاول مرة أخرى', 'Le fichier n’a pas pu être créé, réessayez'));
    }).then(function () { busy = false; document.body.classList.remove('pdf-busy'); });
  }
  function pdf() {
    run(tr('جار تحضير ملف PDF...', 'Préparation du PDF...'), tr('تم تحميل ملف PDF', 'PDF téléchargé'), function () {
      var pp;
      return Promise.all([import('/cv-pdf/cv-pdf.mjs'), cleanPaper()]).then(function (x) {
        pp = x[1]; return x[0].makePdf(pp.sheet, { font: st.font, pages: pp.pages, title: fileName(), lang: st.lang, land: st.ori === 'l' });
      }).then(function (data) { pp.host.remove(); return give(data, 'application/pdf', fileName() + '.pdf'); }, function (e) { if (pp) pp.host.remove(); if (window.console) console.warn('PDF', e); return printDoc(); });
    });
  }
  function printDoc() { // متصفح قديم: نافذة الطباعة
    if (window.MMSave.noPrint()) return false;
    return cleanPaper().then(function (p) {
      var out = $('printRoot'), s = p.sheet.cloneNode(true), old = document.title, css = document.createElement('style'); p.host.remove();
      css.textContent = '@page{size:A4 ' + (st.ori === 'l' ? 'landscape' : 'portrait') + ';margin:0}#printRoot .tp{break-after:page;overflow:hidden}#printRoot .tp:last-child{break-after:auto}'; s.style.minHeight = '0';
      each(s.querySelectorAll('.tp'), function (n) { n.style.height = parseFloat(n.style.height) - 2 + 'px'; });
      out.innerHTML = ''; out.appendChild(css); out.appendChild(s); document.title = fileName(); window.print();
      setTimeout(function () { document.title = old; out.innerHTML = ''; }, 800);
    });
  }
  function picture(ch, w) {
    var g = C.layout(st, ch, w, measurer(st)); if (!g) return Promise.resolve(null);
    var cv = document.createElement('canvas'), k = 3; cv.width = g.w * k; cv.height = g.h * k;
    var ctx = cv.getContext('2d'); ctx.scale(k, k); C.draw(g, ctx, '"' + FONTS[st.font] + '"', st.lang);
    return new Promise(function (ok, no) { cv.toBlob(function (b) { if (b) b.arrayBuffer().then(function (x) { ok({ png: new Uint8Array(x), w: g.w, h: g.h, alt: ch.n }); }, no); else no(new Error('png')); }, 'image/png'); });
  }
  // ارتفاع الأسطر كيفما كاين فالورقة، باش Word و Excel يعمرو الورقة حتى هوما
  function heights() { return st.fill ? cleanPaper().then(function (p) { p.host.remove(); return build.rh; }) : Promise.resolve(null); }
  function word() {
    run(tr('جار تحضير ملف Word...', 'Préparation du fichier Word...'), tr('تم تحميل ملف Word', 'Fichier Word téléchargé'), function () {
      var W = dims(st).w - 2 * PAD;
      return fonts().then(function () { return Promise.all(st.charts.map(function (ch) { return picture(ch, ch.size === 's' ? (W - 16) / 2 : W); })); }).then(function (p) { return heights().then(function (rh) { return give(F.docx(st, p, rh), F.DOCX, fileName() + '.docx'); }); });
    });
  }
  function excel() { run(tr('جار تحضير ملف Excel...', 'Préparation du fichier Excel...'), tr('تم تحميل ملف Excel', 'Fichier Excel téléchargé'), function () { return heights().then(function (rh) { return give(F.xlsx(st, rh), F.XLSX, fileName() + '.xlsx'); }); }); }
  function png(ch) { run(tr('جار تحضير الصورة...', 'Préparation de l’image...'), tr('تم تحميل الصورة', 'Image téléchargée'), function () { return fonts().then(function () { return picture(ch, 698); }).then(function (p) { return give(p.png, 'image/png', (ch.n.replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '') || 'graphique') + '.png'); }); }); }
  var tt;
  function toast(s) { var n = $('docToast'); n.textContent = s; n.classList.add('on'); clearTimeout(tt); tt = setTimeout(function () { n.classList.remove('on'); }, 3800); }

  /* ==================== البداية ==================== */
  fresh();
  SHEET = paper($('sheetHost'), 'closed', function () { render(); });
  all(); dirty = false;
  root.addEventListener('mousedown', function (e) { if (e.target.closest('#tTools button, .tbar button')) e.preventDefault(); }); // باش ما يضيعش التحديد
  document.querySelector('.cvp').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.dataset.do) act(b);
    else if (b.dataset.tab) { tab = b.dataset.tab; if (tab !== 'col' && sel.r1 < 0) sel = { r1: 0, r2: 0, c1: sel.c1, c2: sel.c1 }; mark(); tools(); }
    else if (b.dataset.opt === 'lang') setLang(b.dataset.v);
    else if (b.dataset.opt) { snap(); var v = b.dataset.v; st[b.dataset.opt] = /^\d+$/.test(v) ? +v : v; look(); later(); }
    else if (b.dataset.act === 'pdf') pdf();
    else if (b.dataset.act === 'word') word();
    else if (b.dataset.act === 'excel') excel();
    else if (b.dataset.act === 'sample') { snap(); var L = T.make(tp, st.lang, true); ['font', 'fs', 'ori', 'dens', 'color', 'look', 'zebra', 'first', 'eq', 'center', 'pageNo', 'fill', 'nohead'].forEach(function (k) { L[k] = st[k]; }); st = L; clampSel(); all(); toast(tr('هذا مثال. اضغط «تراجع» للعودة إلى جدولك', 'Ceci est un exemple. « Annuler » ramène votre tableau')); }
    else if (b.dataset.act === 'wipe') { if (confirm(tr('هل تريد مسح كل ما كتبته؟', 'Effacer tout ce que vous avez saisi ?'))) { fresh(st.lang); all(); dirty = false; toast(tr('تم مسح كل شيء', 'Tout est effacé')); } }
    else if (b.dataset.act === 'open') { document.body.classList.add('pv-open'); render(); }
    else if (b.dataset.act === 'close') document.body.classList.remove('pv-open');
  });
  root.addEventListener('input', function (e) {
    var n = e.target, d = n.dataset, el = n.closest('[data-ch]'), ch = el && st.charts[+el.dataset.ch];
    if (d.text) { snap('t' + d.text); if (d.text === 'signs') st.signs = lines(n.value).slice(0, 3); else st[d.text] = n.value; later(); }
    else if (d.set && n.tagName === 'INPUT') { setCol(d.set, n.value.trim() === '' ? '' : n.value); drawGrid(); later(); }
    else if (d.chs === 'n') { snap('chn'); ch.n = n.value; later(); }
    else if (d.chc != null) { snap('chc'); ch.cols = Object.assign({}, ch.cols); ch.cols[d.chc] = n.value; later(); }
    else if (d.color) { snap('color' + d.color); var a = area(); if (d.color === 'color') st.color = n.value; else for (var r = a.r1; r <= a.r2; r++) for (var c = a.c1; c <= a.c2; c++) st.rows[r][c][d.color] = n.value; later(); }
    else if (n.id === 'tvaIn') { var v = M.parseNum(n.value); if (v != null && v >= 0 && v <= 100) { snap('tva'); st.tva = v; recalc(); later(); } }
  });
  root.addEventListener('change', function (e) {
    var n = e.target, d = n.dataset, el = n.closest('[data-ch]'), ch = el && st.charts[+el.dataset.ch];
    if (d.set) { if (n.tagName === 'SELECT') setCol(d.set, n.value); else if (d.set === 'unit' && n.value.trim() === '%') M.retype(st, sel.c1, st.cols[sel.c1].t, '%'); all(); }
    else if (d.chs === 'x') { snap(); ch.x = n.value; ch.cols = {}; charts(); later(); }
    else if (d.chf) { snap(); ch[d.chf] = n.checked ? 1 : 0; later(); }
    else if (d.flag) { snap(); st[d.flag] = n.checked ? 1 : 0; later(); }
    else if (d.color) all();
    else if (n.id === 'tvaOn') { snap(); st.tva = n.checked ? 20 : null; all(); }
    else if (n.id === 'statOn') { snap(); st.stats.on = n.checked ? 1 : 0; st.stats.of = []; look(); later(); }
  });
  // تنبيه قبل ما يضيع اللي كتبو، ومسح ملي كيخرج من الصفحة (حتى بزر الرجوع ما يرجعوش)
  window.addEventListener('beforeunload', function (e) { if (dirty) { e.preventDefault(); e.returnValue = ''; } });
  window.addEventListener('pagehide', function () { fresh(); all(); clearTimeout(rt); render(); $('pasteIn').value = ''; dirty = false; });
  var rs, lastW = window.innerWidth;
  window.addEventListener('resize', function () { if (window.innerWidth === lastW) return; lastW = window.innerWidth; clearTimeout(rs); rs = setTimeout(render, 120); }); // لوحة المفاتيح ديال التليفون كتبدل غير الطول
  if ('IntersectionObserver' in window) new IntersectionObserver(function (en) { document.body.classList.toggle('in-studio', en[0].isIntersecting); }).observe(root);
  else document.body.classList.add('in-studio');
  fonts().then(render, render); if (document.fonts && document.fonts.ready) document.fonts.ready.then(render);
})();
