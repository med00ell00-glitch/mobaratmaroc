/* استوديو البحث: كيعمر الغلاف والتصميم والصفحات الأولى، وكيوري الصفحات، وكيصاوب ملف Word داخل المتصفح.
 * حتى معلومة ما كتخرج من الجهاز وما كتتحفظ فيه: ملي كتتسد الصفحة كيتمسح كلشي. */
(function () {
  'use strict';
  var T = window.ThesisModel, root = document.getElementById('thesis');
  if (!root) return;
  var UI = document.documentElement.lang === 'fr' ? 'fr' : 'ar', u = UI === 'fr' ? 1 : 0;
  var $ = function (id) { return document.getElementById(id); }, all = function (s, n) { return Array.prototype.slice.call((n || root).querySelectorAll(s)); };
  var tr = function (a, f) { return u ? f : a; };
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  var FONTS = { plex: 'CV Plex', amiri: 'CV Amiri' }, PX = 96 / 72;
  var st, other = {}, dirty = false, partsSet = false, pageNo = {}, total = 0;
  // القيم كاينة غير فهاد المتغير: ما كنحفظو والو، لا فالمتصفح لا فالسيرفر (طلب من صاحب الموقع)
  function reset() { st = T.fresh('master', st ? st.lang : UI); other = {}; dirty = partsSet = false; pageNo = {}; }
  var untouched = function () { return st.rows.every(function (r) { return r.t === r.o; }) && st.rows.length === T.rows(st.plan, st.lang).length; };

  /* ---------- الخانات ---------- */
  var dir = function () { return st.lang === 'fr' ? 'ltr' : 'rtl'; };
  function input(k, l, o) {
    o = o || {};
    var li = st.lang === 'fr' ? 1 : 0, at = ' class="in" id="v_' + k + '" data-v="' + k + '" dir="' + (o.dir || dir()) + '" autocomplete="off"' + (o.ph ? ' placeholder="' + esc(o.ph[li]) + '"' : '');
    return '<div class="' + (o.wide ? 'wide' : '') + '"><label class="l" for="v_' + k + '">' + esc(l) + '</label>' + (o.area ? '<textarea' + at + ' maxlength="6000"></textarea>' : '<input type="text"' + at + ' maxlength="300">') + (o.sug ? '<div class="sug" dir="' + dir() + '" lang="' + st.lang + '">' + o.sug.map(function (s, i) { return '<button type="button" data-sug="' + k + '" data-i="' + i + '">' + esc(s) + '</button>'; }).join('') + '</div>' : '') + '</div>';
  }
  function fill() { all('[data-v]').forEach(function (n) { if (n.tagName !== 'BUTTON') n.value = st.v[n.dataset.v] || ''; }); marks(); }
  function buildCover() {
    $('tCover').innerHTML = '<div class="dgrid">' + T.fieldsOf(st.type).map(function (f) { return input(f.k, f.l[u], { area: f.area, wide: f.wide, ph: f.ph }); }).join('') + '</div>';
  }
  var PL = { ded: 1, thx: 1, abb: 1 };
  function buildParts() {
    $('tParts').innerHTML = T.PARTS.map(function (x) {
      var k = x[0], on = st.p[k], box = '';
      if (on && /^abs/.test(k)) { var d = k === 'absAr' ? 'rtl' : 'ltr'; box = '<div class="dgrid">' + input(k, tr('نص الملخص', 'Texte du résumé'), { area: 1, wide: 1, dir: d }) + input(k + 'K', tr('الكلمات المفاتيح', 'Mots-clés'), { wide: 1, dir: d }) + '</div>'; }
      else if (on && k === 'abb') box = '<div class="dgrid">' + input(k, tr('كل مختصر في سطر: المختصر ثم : ثم معناه', 'Une abréviation par ligne : sigle puis : puis sens'), { area: 1, wide: 1, ph: ['HCP : المندوبية السامية للتخطيط', 'HCP : Haut-Commissariat au Plan'] }) + '</div>';
      else if (on && PL[k]) box = '<div class="dgrid">' + input(k, tr('النص', 'Texte'), { area: 1, wide: 1, sug: T.SUG[k] && T.SUG[k][st.lang] }) + '</div>';
      return '<div class="tpart"><label class="dchk"><input type="checkbox" data-p="' + k + '"' + (on ? ' checked' : '') + '>' + esc(x[1][u]) + '</label>' + box + '</div>';
    }).join('');
  }
  var LV = u ? ['Partie', 'Chapitre', 'Section', 'Sous-section'] : ['قسم', 'فصل', 'مبحث', 'مطلب'];
  function buildRows() {
    $('tRows').innerHTML = st.rows.map(function (r, i) {
      var b = function (a, t, l, off) { return '<button type="button" class="cvb line xs" data-r="' + a + '" data-i="' + i + '" aria-label="' + l + '" title="' + l + '"' + (off ? ' disabled' : '') + '>' + t + '</button>'; };
      return '<div class="trow l' + r.l + '"><select class="in" data-l="' + i + '" aria-label="' + tr('المستوى', 'Niveau') + '">' + LV.map(function (x, n) { return '<option value="' + n + '"' + (n === r.l ? ' selected' : '') + '>' + x + '</option>'; }).join('') + '</select>' +
        '<input type="text" class="in" data-t="' + i + '" dir="' + dir() + '" maxlength="250" autocomplete="off" value="' + esc(r.t) + '" aria-label="' + tr('العنوان', 'Titre') + '">' +
        '<span class="tb">' + b('up', '↑', tr('إلى الأعلى', 'Monter'), !i) + b('down', '↓', tr('إلى الأسفل', 'Descendre'), i === st.rows.length - 1) + b('add', '+', tr('إضافة عنوان بعده', 'Ajouter un titre après')) + b('del', '✕', tr('حذف', 'Supprimer'), st.rows.length < 2) + '</span></div>';
    }).join('');
  }
  function buildLogos() {
    $('tLogos').innerHTML = st.logos.map(function (l, i) { return '<span class="tlogo"><img src="' + l.u + '" alt=""><button type="button" class="cvb red xs" data-logo="' + i + '">' + tr('حذف', 'Retirer') + '</button></span>'; }).join('');
    $('tLogoAdd').hidden = st.logos.length > 1;
  }
  function buildAll() { buildCover(); buildParts(); buildRows(); buildLogos(); fill(); }
  function marks() {
    all('[data-opt]').forEach(function (n) { var on = String(st[n.dataset.opt]) === n.dataset.val; n.classList.toggle('on', on); n.setAttribute('aria-pressed', on); });
    all('[data-color]').forEach(function (n) { n.classList.toggle('on', n.dataset.color === st.color); });
    ['bind', 'bare', 'demo'].forEach(function (k) { $('t_' + k).checked = st[k]; });
    all('[data-sug]').forEach(function (n) { n.classList.toggle('on', T.lines(st.v[n.dataset.sug]).indexOf(T.SUG[n.dataset.sug][st.lang][n.dataset.i]) >= 0); });
  }
  function setPlan(id) {
    if (!untouched() && !confirm(tr('سيتم تعويض العناوين التي كتبتها بالتصميم الجديد. هل تريد المتابعة؟', 'Vos titres seront remplacés par le nouveau plan. Continuer ?'))) return;
    st.plan = id; st.rows = T.rows(id, st.lang); buildRows(); changed();
  }
  function setType(id) {
    var clean = untouched(), f = T.fresh(id, st.lang); st.type = id;
    if (clean) { st.plan = f.plan; st.rows = f.rows; }
    if (!partsSet) st.p = f.p;
    buildAll(); changed();
  }
  // كل لغة عندها الغلاف والعناوين ديالها، والباقي مشترك
  function setLang(to) {
    if (to === st.lang) return;
    var old = st, wrote = !untouched() || Object.keys(st.v).some(function (k) { return !/^(year|abs)/.test(k) && T.one(st.v[k]); });
    other[old.lang] = old;
    var n = other[to] || T.fresh(old.type, to);
    ['type', 'look', 'color', 'font', 'line', 'bind', 'bare', 'demo', 'logos', 'p'].forEach(function (k) { n[k] = old[k]; });
    ['year', 'absAr', 'absFr', 'absEn', 'absArK', 'absFrK', 'absEnK'].forEach(function (k) { n.v[k] = old.v[k]; });
    var swap = n.plan !== old.plan; st = n;
    if (swap && untouched()) { st.plan = old.plan; st.rows = T.rows(old.plan, to); }
    buildAll(); changed();
    if (wrote) toast(tr('اكتب معلوماتك بلغة البحث. وما كتبته من قبل محفوظ في اللغة الأخرى.', 'Saisissez vos informations dans la langue du mémoire. Votre texte précédent est conservé dans l’autre langue.'));
  }

  /* ---------- المعاينة ---------- */
  function bd(t, l) { // الأرقام والحروف اللاتينية وسط العربية
    var s = esc(t);
    return l === 'ar' ? s.replace(/[A-Za-zÀ-ɏ0-9+](?:(?:[A-Za-zÀ-ɏ0-9 .,:\/@+_'’°%=?~()-]|&amp;)*[A-Za-zÀ-ɏ0-9%])?/g, function (m) { return /^(amp|lt|gt|quot)$/.test(m) ? m : '<bdi dir="ltr">' + m + '</bdi>'; }) : s;
  }
  var tx = function (t) { return bd(t, st.lang); };
  function coverHtml(b) {
    var mt = 'margin-top:' + (b.before || 0) * PX + 'px;';
    if (b.k === 'line') return '<div style="' + mt + 'font-size:' + b.sz * PX + 'px;text-align:center;' + (b.b ? 'font-weight:700;' : '') + (b.c ? 'color:var(--c)' : '') + '">' + tx(b.t) + '</div>';
    if (b.k === 'logos') return '<div class="lg' + (b.L.length > 1 ? ' two' : '') + '">' + b.L.map(function (l) { return '<img src="' + l.u + '" alt="">'; }).join('') + '</div>';
    if (b.k === 'title') return '<div class="ct ' + st.look + '" style="' + mt + 'font-size:' + b.sz * PX + 'px">' + tx(b.t) + (b.sub ? '<small>' + tx(b.sub) + '</small>' : '') + '</div>';
    var side = function (G) { return '<div>' + G.map(function (g) { return g.map(function (t, i) { return '<p' + (i ? '' : ' class="k"') + '>' + tx(t) + '</p>'; }).join(''); }).join('') + '</div>'; };
    if (b.k === 'two') return '<div class="cw" style="' + mt + '">' + (b.a.length ? side(b.a) : '') + (b.b.length ? side(b.b) : '') + '</div>';
    if (b.k === 'jury') return '<table class="jr">' + b.rows.map(function (r) { return '<tr><td>' + tx(r[0]) + '</td><td>' + tx(r[1]) + '</td></tr>'; }).join('') + '</table>';
    return '';
  }
  // بلوك ==> عناصر [html، كيبقى مع اللي بعدو]
  function items(b) {
    var sep = st.lang === 'fr' ? ' : ' : ': ', e = b.e ? ' e' : '';
    var line = function (h, lv) { return ['<div class="tl t' + lv + '"><span>' + tx(h.k === 'cap' ? h.w + ' ' + h.n + sep + h.t : (h.n ? h.n + ' ' : '') + h.t) + '</span><i></i><b data-no="' + h.id + '"></b></div>']; };
    var l = b.lang || st.lang, d = ' dir="' + (l === 'ar' ? 'rtl' : 'ltr') + '"';
    switch (b.k) {
      case 'fh': return [['<div class="fh"' + d + '>' + bd(b.t, l) + '</div>', 1]];
      case 'h': return [['<div class="h h' + b.d + (b.l === 0 ? ' part' : '') + '" data-id="' + b.id + '">' + tx((b.n ? b.n + ' ' : '') + b.t) + '</div>', 1]];
      case 'h2x': return [['<div class="h h1">' + tx(b.t) + '</div>', 1]];
      case 'p': return [['<div class="p' + e + (b.c ? ' c' : '') + (b.hang ? ' hang' : '') + '"' + d + '>' + (b.b ? '<b>' + bd(b.b, l) + '</b>' : '') + bd(b.t, l) + '</div>']];
      case 'src': return [['<div class="src">' + tx(b.t) + '</div>']];
      case 'cap': return [['<div class="cap" data-id="' + b.id + '">' + tx(b.w + ' ' + b.n + sep + b.t) + '</div>', b.of === 'tab']];
      case 'table': return [['<table class="tt"><tr>' + b.head.map(function (c) { return '<th>' + tx(c) + '</th>'; }).join('') + '</tr>' + b.rows.map(function (r) { return '<tr>' + r.map(function (c) { return '<td>' + tx(c) + '</td>'; }).join('') + '</tr>'; }).join('') + '</table>']];
      case 'fig': return [['<div class="fig">' + tx(b.t) + '</div>', 1]];
      case 'toc': return b.items.map(function (h) { return line(h, h.d); });
      case 'caps': return b.items.map(function (h) { return line(h, 1); });
      case 'abb': return b.rows.length ? b.rows.map(function (r) { return ['<div class="ab"><b>' + tx(r[0]) + '</b><span>' + tx(r[1]) + '</span></div>']; }) : [['<div class="p e">' + tx(b.e) + '</div>']];
    }
    return [];
  }
  var SHEET;
  function render() {
    var doc = T.build(st), H = 934, n = 0, no, box, parts = doc.body.some(function (b) { return b.l === 0; });
    SHEET.className = 'th ' + st.lang + (st.bind ? ' bind' : '');
    SHEET.dir = dir(); SHEET.lang = st.lang; SHEET.innerHTML = '';
    var css = { '--c': st.color, '--f': '"' + FONTS[st.font] + '"', '--z': st.size * PX + 'px', '--lh': st.line * 1.16 }; Object.keys(css).forEach(function (k) { SHEET.style.setProperty(k, css[k]); });
    pageNo = {};
    function page(kind) {
      var d = document.createElement('div'); d.className = 'tp ' + kind + (kind === 'cv' ? ' ' + st.look : ''); n++;
      d.innerHTML = (kind === 'bd' && doc.short ? '<div class="hd">' + tx(doc.short) + '</div>' : '') + '<div class="in"></div>' + (kind === 'cv' ? '' : '<div class="ft">' + (kind === 'fr' ? T.frontNo(no, st.lang) : no) + '</div>');
      SHEET.appendChild(d); box = d.querySelector('.in');
    }
    page('cv'); box.innerHTML = doc.cover.map(coverHtml).join('');
    [['fr', doc.front], ['bd', doc.body]].forEach(function (S) {
      no = 0; var next = function () { no++; page(S[0]); };
      if (S[1].length) next();
      S[1].forEach(function (b) {
        if (box.children.length && (b.k === 'fh' || (b.k === 'h' && (!b.n || b.d < (parts ? 2 : 1))))) next();
        items(b).forEach(function (it) {
          var w = document.createElement('div'); w.innerHTML = it[0];
          var el = w.firstChild; if (it[1]) el.dataset.keep = 1;
          box.appendChild(el);
          while (box.scrollHeight > H + 1) {
            var rest = null;
            if (el.classList.contains('p') && !el.querySelector('b')) rest = cut(el, H, box);
            var move = [el], q = el.previousElementSibling;
            if (rest) move = [rest]; else while (q && q.dataset.keep) { move.unshift(q); q = q.previousElementSibling; }
            if (!rest && move[0] === box.firstElementChild) break; // عنصر أكبر من الصفحة
            next(); move.forEach(function (m) { box.appendChild(m); }); el = move[move.length - 1];
          }
          all('[data-id]', box).concat(el.dataset.id ? [el] : []).forEach(function (m) { pageNo[m.dataset.id] = String(no); });
        });
      });
    });
    all('[data-no]', SHEET).forEach(function (m) { m.textContent = pageNo[m.dataset.no] || ''; });
    total = n; scale();
    $('pgCount').textContent = u ? n + ' pages' : n + (n > 10 ? ' صفحة' : ' صفحات');
  }
  // كيقسم فقرة طويلة على جوج صفحات. كيرجع الباقي ولا null
  function cut(el, H, box) {
    var words = el.textContent.split(' '), a = 0, b = words.length, l = el.dir === 'rtl' ? 'ar' : 'fr', set = function (k) { el.innerHTML = bd(words.slice(0, k).join(' '), l); };
    while (a < b) { var m = (a + b + 1) >> 1; set(m); if (box.scrollHeight > H + 1) b = m - 1; else a = m; }
    if (a < 12) { set(words.length); return null; }
    set(a); var r = el.cloneNode(false); r.innerHTML = bd(words.slice(a).join(' '), l); return r;
  }
  function scale() {
    var stage = $('pvStage'), cs = getComputedStyle(stage), k = Math.min(1, Math.max(240, stage.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight)) / 794), h = total * 1141 - 18;
    $('sheetHost').style.transform = 'scale(' + k + ')'; $('pvScale').style.width = 794 * k + 'px'; $('pvScale').style.height = h * k + 'px';
  }
  var rt;
  function changed() { dirty = true; marks(); clearTimeout(rt); rt = setTimeout(render, 160); }

  /* ---------- التحميل ---------- */
  function word() {
    try {
      clearTimeout(rt); render();
      var data = window.ThesisWord.make(T.build(st), st, function (id) { return pageNo[id] || ''; }), a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([data], { type: window.ThesisWord.MIME }));
      a.download = (T.type(st.type).n[st.lang === 'fr' ? 1 : 0] + ' ' + T.lines(st.v.by).slice(0, 1).join('')).replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '').slice(0, 90) + '.docx';
      document.body.appendChild(a); a.click(); a.remove(); dirty = false;
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 60000);
      toast(tr('تم تحميل ملف Word', 'Fichier Word téléchargé'));
    } catch (e) { if (window.console) console.warn('Word', e); toast(tr('تعذر إنشاء الملف، حاول مرة أخرى', 'Le fichier n’a pas pu être créé, réessayez')); }
  }
  function logo(file) {
    if (!file || !/^image\//.test(file.type)) return;
    var img = new Image(), url = URL.createObjectURL(file);
    img.onload = function () {
      var k = Math.min(1, 600 / Math.max(img.naturalWidth, img.naturalHeight, 1)), c = document.createElement('canvas');
      c.width = Math.max(1, Math.round((img.naturalWidth || 300) * k)); c.height = Math.max(1, Math.round((img.naturalHeight || 300) * k));
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
      if (st.logos.length < 2) st.logos = st.logos.concat({ u: c.toDataURL('image/png'), w: c.width, h: c.height });
      buildLogos(); changed();
    };
    img.onerror = function () { URL.revokeObjectURL(url); toast(tr('تعذر فتح هذه الصورة', 'Impossible d’ouvrir cette image')); };
    img.src = url;
  }
  var tt;
  function toast(s) { var n = $('docToast'); n.textContent = s; n.classList.add('on'); clearTimeout(tt); tt = setTimeout(function () { n.classList.remove('on'); }, 3800); }

  /* ---------- البداية ---------- */
  reset();
  (function () {
    var host = $('sheetHost'), r = host.attachShadow ? host.attachShadow({ mode: 'closed' }) : host;
    r.innerHTML = '<link rel="stylesheet" href="/soutenance.css"><div></div>'; SHEET = r.lastChild;
    r.firstChild.onload = function () { render(); };
  })();
  buildAll(); render();
  root.addEventListener('input', function (e) {
    var d = e.target.dataset;
    if (d.v) { st.v[d.v] = e.target.value; changed(); }
    else if (d.t) { st.rows[d.t].t = e.target.value; changed(); }
    else if (e.target.id === 'tColor') { st.color = e.target.value; changed(); }
  });
  root.addEventListener('change', function (e) {
    var n = e.target, d = n.dataset;
    if (d.p) { st.p[d.p] = n.checked; partsSet = true; buildParts(); fill(); var again = root.querySelector('[data-p="' + d.p + '"]'); if (again) again.focus(); changed(); }
    else if (d.l) { st.rows[d.l].l = +n.value; buildRows(); changed(); }
    else if (/^t_(bind|bare|demo)$/.test(n.id)) { st[n.id.slice(2)] = n.checked; changed(); }
    else if (n.id === 'tLogo') { logo(n.files[0]); n.value = ''; }
  });
  document.querySelector('.cvp').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    var d = b.dataset, i = +d.i, R = st.rows, val;
    if (d.sug) { var L = T.lines(st.v[d.sug]), s = T.SUG[d.sug][st.lang][i], at = L.indexOf(s); if (at >= 0) L.splice(at, 1); else L.push(s); st.v[d.sug] = L.join('\n'); $('v_' + d.sug).value = st.v[d.sug]; changed(); }
    else if (d.r) {
      if (d.r === 'up' && i) R.splice(i - 1, 0, R.splice(i, 1)[0]);
      else if (d.r === 'down') R.splice(i + 1, 0, R.splice(i, 1)[0]);
      else if (d.r === 'add') R.splice(i + 1, 0, { l: Math.max(1, R[i].l), t: '', h: '', o: '' });
      else if (d.r === 'del' && R.length > 1) R.splice(i, 1);
      buildRows(); changed();
      if (d.r === 'add') root.querySelector('[data-t="' + (i + 1) + '"]').focus();
    }
    else if (d.logo) { st.logos = st.logos.filter(function (x, n) { return n !== +d.logo; }); buildLogos(); changed(); }
    else if (d.color) { st.color = d.color; changed(); }
    else if (d.opt) {
      val = d.val;
      if (d.opt === 'lang') setLang(val); else if (d.opt === 'type') setType(val); else if (d.opt === 'plan') setPlan(val);
      else { st[d.opt] = /^(size|line)$/.test(d.opt) ? +val : val; changed(); }
    }
    else if (d.act === 'word') word();
    else if (d.act === 'wipe') { if (confirm(tr('هل تريد مسح كل ما كتبته؟', 'Effacer tout ce que vous avez saisi ?'))) { reset(); buildAll(); render(); toast(tr('تم مسح كل شيء', 'Tout est effacé')); } }
    else if (d.act === 'open') { document.body.classList.add('pv-open'); render(); }
    else if (d.act === 'close') document.body.classList.remove('pv-open');
  });
  window.addEventListener('beforeunload', function (e) { if (dirty) { e.preventDefault(); e.returnValue = ''; } });
  window.addEventListener('pagehide', function () { reset(); buildAll(); render(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') document.body.classList.remove('pv-open'); });
  if (/FBAN|FBAV|FB_IAB|Instagram|Messenger|TikTok|Snapchat/i.test(navigator.userAgent)) $('inAppNote').hidden = false;
  var rs; window.addEventListener('resize', function () { clearTimeout(rs); rs = setTimeout(scale, 120); });
  if ('IntersectionObserver' in window) new IntersectionObserver(function (en) { document.body.classList.toggle('in-studio', en[0].isIntersecting); }).observe(root);
  else document.body.classList.add('in-studio');
  if (document.fonts && document.fonts.load) Promise.all([400, 700].map(function (w) { return document.fonts.load(w + ' 16px "CV Amiri"', 'aأ'); })).then(render, render);
})();
