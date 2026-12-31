/* استوديو الوثائق الجاهزة: كيعمر الورقة من الخانات، وكيصاوب PDF و Word داخل المتصفح.
 * حتى معلومة ما كتخرج من الجهاز وما كتتحفظ فيه: ملي كتتسد الصفحة كيتمسح كلشي. */
(function () {
  'use strict';
  var M = window.DocModels, UI = document.documentElement.lang === 'fr' ? 'fr' : 'ar', u = UI === 'fr' ? 1 : 0;
  var PAGE_W = 794, PAGE_H = 1123, PAD = 62;
  var FONTS = { plex: 'CV Plex', amiri: 'CV Amiri' };
  var $ = function (id) { return document.getElementById(id); };
  var tr = function (a, f) { return UI === 'fr' ? f : a; };
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }

  /* ---------- البلوكات ==> HTML ---------- */
  function sheetHtml(blocks, lang) {
    var tx = function (t) {
      return M.runs(t, lang).map(function (r) {
        var s = esc(r.s);
        if (r.l) s = '<bdi dir="ltr">' + s + '</bdi>';
        return r.e ? '<span class="gh">' + s + '</span>' : s;
      }).join('');
    };
    var ln = function (x) { return '<div class="ln' + (x.b ? ' b' : '') + (x.s ? ' s' : '') + '">' + tx(x.t) + '</div>'; };
    var last = function (a, i) { return i === a.length - 1 ? ' last' : ''; };
    var block = function (b) {
      switch (b.k) {
        case 'two': return '<div class="two"><div>' + b.a.map(ln).join('') + '</div><div>' + b.b.map(ln).join('') + '</div></div>';
        case 'to': return '<div class="to">' + b.lines.map(ln).join('') + '</div>';
        case 'tag': return '<div class="tag">' + tx(b.t) + '</div>';
        case 'brk': return '<div class="nxp"></div>';
        // خط القص: قطع صغار، باش يبان فـ PDF حتى هو
        case 'halves': return '<div class="hf">' + b.a.map(block).join('') + '</div><div class="cutl">' + new Array(61).join('<i></i>') + '</div><div class="hf">' + b.b.map(block).join('') + '</div>';
        case 'title': return '<div class="tt' + (b.box ? ' box' : '') + '">' + (b.box ? '<div>' + tx(b.t) + '</div>' : '') + (b.box ? '' : tx(b.t)) + (b.sub ? '<small>' + tx(b.sub) + '</small>' : '') + '</div>';
        case 'subj': return b.rows.map(function (r, i) { return '<div class="sb' + last(b.rows, i) + '">' + tx(r[0]) + ' ' + tx(r[1]) + '</div>'; }).join('');
        case 'p': return '<div class="p' + (b.i ? ' i' : '') + '">' + tx(b.t) + '</div>';
        case 'h': return '<div class="h' + (b.s ? ' s' : '') + '">' + tx(b.t) + '</div>';
        case 'ul': case 'ol': return b.items.map(function (t, i) { return '<div class="li' + (b.s ? ' s' : '') + '"><span class="mk">' + (b.k === 'ul' ? '•' : (i + 1) + '.') + '</span><div>' + tx(t) + '</div></div>'; }).join('');
        case 'kv': return b.rows.map(function (r, i) { return '<div class="kv' + last(b.rows, i) + '"><div>' + tx(r[0]) + '</div><div>' + tx(r[1]) + '</div></div>'; }).join('');
        case 'table': return [b.head].concat(b.rows).map(function (r, i) {
          return '<div class="tr' + (i ? '' : ' hd') + (b.tall ? ' tall' : '') + (i === b.rows.length ? ' last' + (b.foot ? ' ft' : '') : '') + '">' + r.map(function (c, j) {
            return '<div class="td' + (!i || b.w[j] <= 12 ? ' c' : '') + '" style="width:' + b.w[j] + '%"><div>' + tx(c) + '</div></div>';
          }).join('') + '</div>';
        }).join('');
        case 'sign': return '<div class="sg">' + (b.cols.length === 1 ? '<div></div>' : '') + b.cols.map(function (c) { return '<div>' + c.map(ln).join('') + '</div>'; }).join('') + '</div>';
      }
      return '';
    };
    return '<div class="pg' + (blocks[0].k === 'halves' ? ' hv' : '') + '">' + blocks.map(block).join('') + '</div>';
  }
  function dress(sheet, lang, font) {
    sheet.className = 'sheet t-doc' + (font === 'amiri' ? ' fa' : '');
    sheet.dir = lang === 'fr' ? 'ltr' : 'rtl'; sheet.lang = lang;
    sheet.style.setProperty('--ff', '"' + FONTS[font] + '"');
  }

  /* ---------- صفحة اللائحة ---------- */
  var grid = $('docHub');
  if (grid) { hub(); return; }
  function hub() {
    Array.prototype.forEach.call(document.querySelectorAll('[data-thumb]'), function (n) {
      var d = document.createElement('div');
      dress(d, UI, 'plex');
      d.innerHTML = sheetHtml(M.build(M.find(n.dataset.thumb), {}, UI, ''), UI);
      n.appendChild(d);
    });
    var norm = function (s) { return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f\u064B-\u0652\u0654\u0655]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي'); };
    var q = $('docQ');
    q.addEventListener('input', function () {
      var words = norm(q.value).split(/\s+/).filter(Boolean), any = false;
      Array.prototype.forEach.call(grid.querySelectorAll('.dg'), function (g) {
        var shown = 0;
        Array.prototype.forEach.call(g.querySelectorAll('.dcard'), function (c) {
          var t = norm(c.textContent), ok = words.every(function (w) { return t.indexOf(w) >= 0; });
          c.hidden = !ok; if (ok) shown++;
        });
        g.hidden = !shown; if (shown) any = true;
      });
      $('docNone').hidden = any;
    });
  }

  /* ---------- القيم ----------
   * كل لغة عندها القيم ديالها (الاسم بالعربية والفرنسية ماشي بحال بحال)،
   * والأرقام والتواريخ مشتركة بين الجوج. */
  var root = $('docStudio');
  if (!root) return;
  var doc = M.find(root.dataset.doc), spec = {}, st, dirty = false, pages = 1, SHEET, busy = false;
  doc.f.forEach(function (x) { spec[x.k] = x; });

  function box(x) {
    var b = /^(date|time|tel|number|check)$/.test(x.type || '') || /^(cin|gcin|cne|ppr|ref|num|amount)$/.test(x.k) ? 'x' : st.lang;
    var home = x.shared ? st.me : (st.docs[doc.id] = st.docs[doc.id] || {});
    return (home[b] = home[b] || {});
  }
  function get(k) { var x = spec[k], b = box(x); return typeof b[k] === 'string' ? b[k] : ''; }
  function set(k, v) { box(spec[k])[k] = v; }
  function isObj(x) { return x && typeof x === 'object' && !Array.isArray(x); }
  // القيم كاينة غير فهاد المتغير: ما كنحفظو والو، لا فالمتصفح لا فالسيرفر (طلب من صاحب الموقع)
  function fresh() { st = { lang: st ? st.lang : UI, font: st ? st.font : 'plex', sex: '', me: {}, docs: {} }; dirty = false; defaults(); }
  function defaults() {
    var li = st.lang === 'fr' ? 1 : 0;
    doc.f.forEach(function (x) {
      var b = box(x);
      if (typeof b[x.k] === 'string') return;
      if (x.today) { var d = new Date(), p = function (n) { return (n < 10 ? '0' : '') + n; }; b[x.k] = d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); }
      else if (x.dv) b[x.k] = x.dv;
      else if (x.def && x.def[li] >= 0) b[x.k] = x.sug[li][x.def[li]];
    });
  }

  /* ---------- الخانات ---------- */
  function fieldHtml(x) {
    if (x.only && x.only !== st.lang) return '';
    var id = 'f_' + x.k, li = st.lang === 'fr' ? 1 : 0, ph = x.ph ? ' placeholder="' + esc(x.ph[li]) + '"' : '';
    if (x.type === 'rows') return rowsHtml(x, li);
    if (x.type === 'check') return '<label class="dchk wide"><input type="checkbox" data-f="' + x.k + '">' + esc(x.c[u]) + '</label>';
    var dir = /^(tel)$/.test(x.type || '') || x.k === 'cin' ? 'ltr' : st.lang === 'fr' ? 'ltr' : 'rtl';
    var at = ' class="in' + (x.big ? ' big' : '') + '" id="' + id + '" data-f="' + x.k + '" dir="' + dir + '"' + ph;
    var ctl = x.type === 'area' ? '<textarea' + at + ' maxlength="6000"></textarea>'
      : '<input' + at + ' type="' + (x.type || 'text') + '"' + (x.type === 'number' ? ' min="' + x.min + '" max="' + x.max + '"' : /^(date|time)$/.test(x.type || '') ? '' : ' maxlength="300"') + ' autocomplete="off">';
    var sug = x.sug && x.sug[li].length ? '<div class="sug" lang="' + st.lang + '" dir="' + dir + '">' + x.sug[li].map(function (s, i) { return '<button type="button" data-sug="' + x.k + '" data-i="' + i + '">' + esc(s) + '</button>'; }).join('') + '</div>' : '';
    return '<div class="' + (x.wide ? 'wide' : '') + '"><label class="l" for="' + id + '">' + esc(x.l[u]) + '</label>' + (x.lead ? '<span class="lead">' + esc(x.lead[u]) + '</span>' : '') + ctl + sug + '</div>';
  }
  function buildForm() {
    var me = doc.f.filter(function (x) { return x.shared; }), it = doc.f.filter(function (x) { return !x.shared; });
    // المشتركة (الاسم، العنوان...) لوحدها، ومن بعد ما يخص هاد الوثيقة
    $('docFields').innerHTML = '<fieldset><legend>' + tr('المعلومات الأساسية', 'Informations de base') + '</legend><div class="dgrid">' + me.map(fieldHtml).join('') + '</div></fieldset>' +
      '<fieldset><legend>' + tr('مضمون الوثيقة', 'Contenu du document') + '</legend><div class="dgrid">' + it.map(fieldHtml).join('') + '</div></fieldset>';
    Array.prototype.forEach.call(root.querySelectorAll('[data-f]'), function (n) {
      if (n.type === 'checkbox') n.checked = get(n.dataset.f) === '1'; else n.value = get(n.dataset.f);
    });
    marks();
  }
  /* جدول الوثائق: كل سطر خانات. القيمة كتبقى نص: "بيان | عدد | ملاحظة" */
  function cellsOf(k) { return linesOf(k).map(function (s) { var p = s.split('|').map(function (c) { return c.trim(); }); while (p.length < 3) p.push(''); return p; }); }
  function rowHtml(x, r, i, li) {
    var dir = li ? 'ltr' : 'rtl', at = function (j, ph) { return ' class="in" data-cell="' + j + '" dir="' + dir + '" maxlength="200" autocomplete="off" aria-label="' + esc(x.cols[j][u]) + ' ' + (i + 1) + '" placeholder="' + esc(ph) + '" value="' + esc(r[j]) + '"'; };
    return '<div class="rw" data-row="' + i + '"><b class="rn">' + (i + 1) + '</b><input' + at(0, x.cols[0][li]) + '>' +
      '<div class="rq"><button type="button" data-rw="less" aria-label="' + tr('أنقص العدد', 'Diminuer') + '">−</button><input' + at(1, '1') + ' inputmode="numeric"><button type="button" data-rw="more" aria-label="' + tr('زد العدد', 'Augmenter') + '">+</button></div>' +
      '<input' + at(2, x.cols[2][li]) + '><div class="ra"><button type="button" data-rw="up" aria-label="' + tr('إلى فوق', 'Monter') + '"' + (i ? '' : ' disabled') + '>▲</button><button type="button" class="del" data-rw="del" aria-label="' + tr('حذف السطر', 'Supprimer la ligne') + '">✕</button></div></div>';
  }
  function rowsHtml(x, li) {
    var R = cellsOf(x.k), dir = li ? 'ltr' : 'rtl'; if (!R.length) R = [['', '', '']];
    var chips = function (list, act) { return '<div class="sug" lang="' + st.lang + '" dir="' + dir + '">' + list.map(function (w, i) { return '<button type="button" data-rw="' + act + '" data-i="' + i + '">' + esc((w.n || w)[li]) + '</button>'; }).join('') + '</div>'; };
    return '<div class="wide rows" data-rows="' + x.k + '"><div class="l">' + esc(x.l[u]) + '</div><span class="lead">' + tr('ابدأ بملف جاهز بضغطة واحدة:', 'Partez d’un dossier type :') + '</span>' + chips(x.packs, 'pack') +
      '<div class="rl">' + R.map(function (r, i) { return rowHtml(x, r, i, li); }).join('') + '</div><button type="button" class="addb" data-rw="add">' + tr('+ إضافة وثيقة', '+ Ajouter une pièce') + '</button>' +
      '<span class="lead">' + tr('وثائق متداولة:', 'Pièces courantes :') + '</span>' + chips(x.words[0], 'word') +
      '<span class="lead">' + tr('الملاحظة، للسطر الذي تكتب فيه:', 'Observation, pour la ligne en cours :') + '</span>' + chips(x.words[1], 'note') +
      '<div class="hint">' + tr('عندك لائحة في Excel؟ انسخها وألصقها في أول خانة.', 'Une liste dans Excel ? Copiez-la et collez-la dans la première case.') + '</div></div>';
  }
  var curRow = 0;
  function readRows(box) {
    return Array.prototype.map.call(box.querySelectorAll('.rw'), function (n) { return Array.prototype.map.call(n.querySelectorAll('[data-cell]'), function (c) { return c.value.replace(/[|\n]/g, ' ').trim(); }); });
  }
  function putRows(box, R, focus) { // كنعاودو نرسمو الأسطر من بعد زيادة ولا حذف
    var x = spec[box.dataset.rows], li = st.lang === 'fr' ? 1 : 0; if (!R.length) R = [['', '', '']];
    box.querySelector('.rl').innerHTML = R.map(function (r, i) { return rowHtml(x, r, i, li); }).join('');
    if (focus != null) { curRow = focus; var n = box.querySelectorAll('.rw')[focus]; if (n) n.querySelector('input').focus(); }
    saveRows(box);
  }
  function saveRows(box) { set(box.dataset.rows, readRows(box).filter(function (r) { return r.join(''); }).map(function (r) { return r.join(' | '); }).join('\n')); changed(); }
  function rowAct(b) {
    var box = b.closest('[data-rows]'), x = spec[box.dataset.rows], li = st.lang === 'fr' ? 1 : 0, R = readRows(box), d = b.dataset.rw, n = b.closest('.rw'), i = n ? +n.dataset.row : 0, c;
    var add = function (row) { var at = R.findIndex(function (r) { return !r.join(''); }); if (at >= 0) R[at] = row; else { if (R.length >= 60) return R.length - 1; R.push(row); at = R.length - 1; } return at; };
    if (d === 'less' || d === 'more') { c = n.querySelector('[data-cell="1"]'); c.value = Math.max(1, Math.min(9999, (parseInt(c.value, 10) || 0) + (d === 'more' ? 1 : -1))); return saveRows(box); }
    if (d === 'add') { R.push(['', '', '']); return putRows(box, R, R.length - 1); }
    if (d === 'del') { R.splice(i, 1); curRow = 0; return putRows(box, R); }
    if (d === 'up') { R.splice(i - 1, 0, R.splice(i, 1)[0]); return putRows(box, R); }
    if (d === 'word') { curRow = add([x.words[0][b.dataset.i][li], '1', '']); return putRows(box, R); }
    if (d === 'note') { if (!R[curRow]) curRow = 0; R[curRow][2] = x.words[1][b.dataset.i][li]; return putRows(box, R); }
    if (d === 'pack') { x.packs[b.dataset.i].r.forEach(function (r) { add([r[0][li], String(r[1]), '']); }); putRows(box, R); }
  }
  // كلمات الجدول الجاهزة كيتترجمو مع اللغة
  function rowWords(x) { return [].concat(x.words[0], x.words[1], [].concat.apply([], x.packs.map(function (p) { return p.r.map(function (r) { return r[0]; }); }))); }
  function linesOf(k) { return get(k).split('\n').map(function (s) { return s.trim(); }).filter(Boolean); }
  function marks() {
    var li = st.lang === 'fr' ? 1 : 0;
    Array.prototype.forEach.call(root.querySelectorAll('[data-sug]'), function (n) {
      var on = linesOf(n.dataset.sug).indexOf(spec[n.dataset.sug].sug[li][n.dataset.i]) >= 0;
      n.classList.toggle('on', on); n.setAttribute('aria-pressed', on);
    });
    Array.prototype.forEach.call(root.querySelectorAll('[data-opt]'), function (n) {
      var on = st[n.dataset.opt] === n.dataset.v;
      n.classList.toggle('on', on); n.setAttribute('aria-pressed', on);
    });
  }
  function pick(k, i) {
    var x = spec[k], s = x.sug[st.lang === 'fr' ? 1 : 0][i], L = linesOf(k), at = L.indexOf(s);
    if (x.type !== 'area') set(k, at >= 0 ? '' : s);
    else { if (at >= 0) L.splice(at, 1); else L.push(s); set(k, L.join('\n')); }
    var n = $('f_' + k); n.value = get(k);
    changed();
  }
  // تبديل لغة الوثيقة: الجمل الجاهزة كتترجم بوحدها، واللي كتبو الزائر كيبقى محفوظ فلغتو
  function setLang(to) {
    if (to === st.lang) return;
    var from = st.lang === 'fr' ? 1 : 0, ti = to === 'fr' ? 1 : 0, moved = {}, lost = false;
    doc.f.forEach(function (x) {
      if (box(x) === (x.shared ? st.me.x : st.docs[doc.id].x)) return;
      var L = linesOf(x.k); if (!L.length) return;
      if (x.type === 'rows') {
        var W = rowWords(x), ok = true, out = cellsOf(x.k).map(function (r) { return r.map(function (c) { if (!c || /^\d+$/.test(c)) return c; var w = W.filter(function (p) { return p[from] === c; })[0]; if (!w) ok = false; return w ? w[ti] : c; }).join(' | '); });
        if (ok) moved[x.k] = out.join('\n'); else lost = true;
        return;
      }
      var idx = x.sug ? L.map(function (s) { return x.sug[from].indexOf(s); }) : [-1];
      if (idx.every(function (i) { return i >= 0 && x.sug[ti][i]; })) moved[x.k] = idx.map(function (i) { return x.sug[ti][i]; }).join('\n');
      else if (!x.only) lost = true;
    });
    st.lang = to; defaults();
    Object.keys(moved).forEach(function (k) { if (!get(k)) set(k, moved[k]); });
    lost = lost && doc.f.some(function (x) { return !x.only && !x.opt && !get(x.k); });
    buildForm(); changed();
    if (lost) toast(tr('اكتب معلوماتك بلغة الوثيقة. وما كتبته من قبل محفوظ في اللغة الأخرى.', 'Saisissez vos informations dans la langue du document. Votre texte précédent est conservé dans l’autre langue.'));
  }

  /* ---------- الورقة ---------- */
  function paper(host, mode, onCss) {
    if (!host.attachShadow) { var d = document.createElement('div'); host.appendChild(d); if (onCss) setTimeout(onCss, 0); return d; }
    var r = host.attachShadow({ mode: mode }), left = 2;
    r.innerHTML = '<link rel="stylesheet" href="/cv-builder.css"><link rel="stylesheet" href="/doc-studio.css"><style>:host{display:block}</style><div class="sheet"></div>';
    Array.prototype.forEach.call(r.querySelectorAll('link'), function (l) { l.onload = l.onerror = function () { if (!--left && onCss) onCss(); }; });
    return r.lastChild;
  }
  var tall = false; // النسختان ما دخلوش فورقة وحدة: كل وحدة فورقتها
  function blocks() {
    var v = { _full: tall ? '1' : '' }; doc.f.forEach(function (x) { v[x.k] = get(x.k); });
    return M.build(doc, v, st.lang, st.sex);
  }
  // كيقسم الفقرة فبداية أول سطر كيفوت الحد. كيرجع النصف الثاني، ولا null
  function splitPara(el, limit, top, k) {
    var walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), n, r = document.createRange();
    while ((n = walk.nextNode())) {
      r.selectNodeContents(n);
      if ((r.getBoundingClientRect().bottom - top) / k <= limit) continue;
      var a = 0, b = n.length;
      while (a < b) { // أول حرف تحت الحد
        var m = (a + b) >> 1;
        r.setStart(n, m); r.setEnd(n, m + 1);
        var q = r.getClientRects(), low = q.length && (q[q.length - 1].bottom - top) / k > limit;
        if (low) b = m; else a = m + 1;
      }
      if (a >= n.length) continue;
      r.setStart(n, a); r.setEnd(el, el.childNodes.length);
      var second = el.cloneNode(false); second.classList.remove('i');
      second.appendChild(r.extractContents());
      if (!el.textContent.trim() || !second.textContent.trim()) { while (second.firstChild) el.appendChild(second.firstChild); return null; }
      el.classList.add('cut'); el.after(second);
      return second;
    }
    return null;
  }
  function paginate(sheet) {
    var pg = sheet.querySelector('.pg');
    if (pg.classList.contains('hv')) {
      sheet.style.minHeight = pg.style.minHeight = PAGE_H + 'px';
      return Array.prototype.some.call(pg.querySelectorAll('.hf'), function (n) { return n.scrollHeight > n.clientHeight + 1; }) ? 0 : 1;
    }
    sheet.style.minHeight = pg.style.minHeight = '';
    var o = sheet.getBoundingClientRect(), k = o.width / PAGE_W;
    if (!k) return 1;
    var page = 1, y = function (n) { var r = n.getBoundingClientRect(); return { t: (r.top - o.top) / k, b: (r.bottom - o.top) / k }; };
    for (var el = pg.firstElementChild; el && page < 40; el = el.nextElementSibling) {
      var p = y(el), limit = page * PAGE_H - PAD;
      var brk = el.previousElementSibling && el.previousElementSibling.classList.contains('nxp');
      if (p.b <= limit && !brk) continue;
      var target = el;
      if (!brk && el.classList.contains('p') && p.t < limit - 60) {
        var cut = splitPara(el, limit, o.top, k);
        if (cut) target = cut;
      }
      var prev = target.previousElementSibling;
      // الإمضاء كيبقى مع آخر جملة
      if (brk) prev = null;
      if (target.classList.contains('sg') && prev && prev.classList.contains('p') && y(prev).b - y(prev).t < 120) { target = prev; prev = target.previousElementSibling; }
      // العنوان ولا رأس الجدول ما كيبقاش بوحدو فآخر الصفحة
      while (prev && /\b(h|hd)\b/.test(prev.className)) { target = prev; prev = target.previousElementSibling; }
      var want = page * PAGE_H + PAD, t = y(target);
      page++;
      if (t.t >= want) { el = target.previousElementSibling || target; continue; }
      if (target.classList.contains('tr')) target.classList.add('brk');
      target.style.marginTop = (parseFloat(getComputedStyle(target).marginTop) || 0) + 'px';
      // جوج مرات: الهوامش كيقدرو يتداخلو مع العنصر اللي قبل
      for (var i = 0; i < 2; i++) target.style.marginTop = (parseFloat(target.style.marginTop) + want - y(target).t) + 'px';
      if (y(target).b > page * PAGE_H - PAD && target.classList.contains('p')) el = target.previousElementSibling || target;
      else el = target;
    }
    var n = Math.max(page, Math.ceil((y(pg).b - PAD - 6) / PAGE_H));
    sheet.style.minHeight = pg.style.minHeight = n * PAGE_H + 'px';
    return n;
  }
  // كيعمر الورقة. إلا النسختان ما دخلوش فورقة وحدة كنعاودو بجوج ورقات
  function fillSheet(sheet) {
    tall = false; sheet.innerHTML = sheetHtml(blocks(), st.lang);
    var n = paginate(sheet);
    if (!n) { tall = true; sheet.innerHTML = sheetHtml(blocks(), st.lang); n = paginate(sheet); }
    return n;
  }
  function render() {
    dress(SHEET, st.lang, st.font);
    var stage = $('pvStage'), host = $('sheetHost'), sc = $('pvScale');
    host.style.transform = 'none';
    pages = fillSheet(SHEET);
    var k = Math.min(1, Math.max(240, stage.clientWidth - 2 * parseFloat(getComputedStyle(stage).paddingLeft || 0)) / PAGE_W);
    host.style.transform = 'scale(' + k + ')';
    sc.style.width = PAGE_W * k + 'px'; sc.style.height = pages * PAGE_H * k + 'px';
    Array.prototype.forEach.call(sc.querySelectorAll('.pbreak'), function (n) { n.remove(); });
    for (var i = 1; i < pages; i++) {
      var b = document.createElement('div'); b.className = 'pbreak'; b.style.top = i * PAGE_H * k + 'px';
      b.innerHTML = '<span>' + tr('نهاية الصفحة ', 'Fin de la page ') + i + '</span>'; sc.appendChild(b);
    }
    $('pgCount').textContent = pages === 1 ? tr('صفحة واحدة', '1 page') : UI === 'fr' ? pages + ' pages' : pages === 2 ? 'صفحتان' : pages + (pages > 10 ? ' صفحة' : ' صفحات');
  }
  var rt;
  function changed() { dirty = true; marks(); clearTimeout(rt); rt = setTimeout(render, 60); }

  /* ---------- التحميل ---------- */
  function fileName() {
    var li = st.lang === 'fr' ? 1 : 0;
    return (doc.n[li] + ' ' + (spec.name ? get('name') : '')).replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '').slice(0, 90);
  }
  function give(data, type, ext) {
    if (!window.MMSave.give(new Blob([data], { type: type }), fileName() + ext)) return;
    dirty = false; toast(ext === '.pdf' ? tr('تم تحميل ملف PDF', 'PDF téléchargé') : tr('تم تحميل ملف Word', 'Fichier Word téléchargé'));
  }
  // ورقة بالقياس الحقيقي، خارج الشاشة
  function cleanPaper() {
    var host = document.createElement('div'), sheet;
    host.setAttribute('aria-hidden', 'true');
    host.style.cssText = 'position:fixed;top:0;left:-3000px;width:' + PAGE_W + 'px;pointer-events:none';
    document.body.appendChild(host);
    var css = new Promise(function (ok) { sheet = paper(host, 'open', ok); }), fam = '"' + FONTS[st.font] + '"';
    dress(sheet, st.lang, st.font);
    return Promise.all([css, document.fonts ? Promise.all([400, 700].map(function (w) { return document.fonts.load(w + ' 16px ' + fam, 'aأ'); })) : 0])
      .then(function () { return { host: host, sheet: sheet, pages: fillSheet(sheet) }; })
      .catch(function (e) { host.remove(); throw e; });
  }
  function pdf() {
    if (busy) return;
    busy = true; document.body.classList.add('pdf-busy');
    toast(tr('جار تحضير ملف PDF...', 'Préparation du PDF...'));
    var pp;
    Promise.all([import('/cv-pdf/cv-pdf.mjs'), cleanPaper()]).then(function (x) {
      pp = x[1];
      return x[0].makePdf(pp.sheet, { font: st.font, pages: pp.pages, title: fileName(), lang: st.lang });
    }).then(function (data) {
      give(data, 'application/pdf', '.pdf');
    }).catch(function (e) {
      if (window.console) console.warn('PDF', e);
      return printDoc(); // متصفح قديم: نافذة الطباعة
    }).then(function () { if (pp) pp.host.remove(); busy = false; document.body.classList.remove('pdf-busy'); });
  }
  function printDoc() {
    if (window.MMSave.noPrint()) return;
    return cleanPaper().then(function (p) {
      var out = $('printRoot'), s = p.sheet.cloneNode(true), old = document.title;
      p.host.remove();
      var h = (p.pages * 297 - 0.6) + 'mm';
      s.style.minHeight = '0'; s.style.height = h; s.querySelector('.pg').style.minHeight = h;
      out.innerHTML = ''; out.appendChild(s); document.title = fileName();
      window.print();
      setTimeout(function () { document.title = old; out.innerHTML = ''; }, 800);
    }).catch(function () { toast(tr('تعذر إنشاء الملف، حاول مرة أخرى', 'Le fichier n’a pas pu être créé, réessayez')); });
  }
  function word() {
    try {
      render();
      give(window.DocWord.make(blocks(), { lang: st.lang, font: st.font, title: doc.n[st.lang === 'fr' ? 1 : 0] }), window.DocWord.MIME, '.docx');
    } catch (e) {
      if (window.console) console.warn('Word', e);
      toast(tr('تعذر إنشاء الملف، حاول مرة أخرى', 'Le fichier n’a pas pu être créé, réessayez'));
    }
  }
  var tt;
  function toast(s) { var n = $('docToast'); n.textContent = s; n.classList.add('on'); clearTimeout(tt); tt = setTimeout(function () { n.classList.remove('on'); }, 3800); }
  function wipe() {
    if (!confirm(tr('هل تريد مسح كل ما كتبته؟', 'Effacer tout ce que vous avez saisi ?'))) return;
    fresh(); buildForm(); render(); toast(tr('تم مسح كل شيء', 'Tout est effacé'));
  }

  /* ---------- البداية ---------- */
  fresh();
  SHEET = paper($('sheetHost'), 'closed', function () { render(); });
  buildForm(); render();
  root.addEventListener('input', function (e) {
    if (e.target.dataset.cell) return saveRows(e.target.closest('[data-rows]'));
    var k = e.target.dataset.f; if (!k) return;
    set(k, e.target.type === 'checkbox' ? (e.target.checked ? '1' : '') : e.target.value); changed();
  });
  root.addEventListener('focusin', function (e) { var n = e.target.closest('.rw'); if (n) curRow = +n.dataset.row; });
  root.addEventListener('keydown', function (e) { // Enter: السطر الموالي، بلا فأرة
    if (e.key !== 'Enter' || !e.target.dataset.cell || e.isComposing) return;
    e.preventDefault();
    var box = e.target.closest('[data-rows]'), R = readRows(box), i = curRow + 1;
    if (i >= R.length) R.push(['', '', '']);
    putRows(box, R, i);
  });
  root.addEventListener('paste', function (e) { // لائحة من Excel
    var t = e.target.dataset.cell && e.clipboardData && e.clipboardData.getData('text'); if (!t || !/[\t\n]/.test(t.trim())) return;
    e.preventDefault();
    var box = e.target.closest('[data-rows]'), R = readRows(box), at = curRow, from = +e.target.dataset.cell;
    t.replace(/\r/g, '').split('\n').filter(function (s) { return s.trim(); }).slice(0, 60).forEach(function (s, i) { var r = R[at + i] = R[at + i] || ['', '', '']; s.split('\t').forEach(function (c, j) { if (from + j < 3) r[from + j] = c.replace(/^"|"$/g, '').trim().slice(0, 200); }); });
    putRows(box, R.slice(0, 60));
  });
  document.querySelector('.cvp').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.dataset.rw) rowAct(b);
    else if (b.dataset.sug) pick(b.dataset.sug, +b.dataset.i);
    else if (b.dataset.opt === 'lang') setLang(b.dataset.v);
    else if (b.dataset.opt) { st[b.dataset.opt] = b.dataset.v; changed(); }
    else if (b.dataset.act === 'pdf') pdf();
    else if (b.dataset.act === 'word') word();
    else if (b.dataset.act === 'wipe') wipe();
    else if (b.dataset.act === 'open') { document.body.classList.add('pv-open'); render(); }
    else if (b.dataset.act === 'close') document.body.classList.remove('pv-open');
  });
  // تنبيه قبل ما يضيع اللي كتبو، ومسح ملي كيخرج من الصفحة (حتى بزر الرجوع ما يرجعوش)
  window.addEventListener('beforeunload', function (e) { if (dirty) { e.preventDefault(); e.returnValue = ''; } });
  window.addEventListener('pagehide', function () { fresh(); buildForm(); render(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') document.body.classList.remove('pv-open'); });
  var rs; window.addEventListener('resize', function () { clearTimeout(rs); rs = setTimeout(render, 120); });
  if ('IntersectionObserver' in window) new IntersectionObserver(function (en) { document.body.classList.toggle('in-studio', en[0].isIntersecting); }).observe(root);
  else document.body.classList.add('in-studio');
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(render);
})();
