/* استوديو العروض: الزائر كيعمر الشرائح، وكيتصاوب ملف PowerPoint و PDF داخل المتصفح.
 * حتى معلومة ما كتخرج من الجهاز وما كتتحفظ فيه (لا صور، لا نصوص): ملي كتتسد الصفحة كيتمسح كلشي. */
(function () {
  'use strict';
  var T = window.DeckTemplates, D = window.DeckLayout, M = window.TableModel, UI = document.documentElement.lang === 'fr' ? 'fr' : 'ar', u = UI === 'fr' ? 1 : 0;
  var $ = function (id) { return document.getElementById(id); }, tr = function (a, f) { return u ? f : a; }, each = function (l, f) { Array.prototype.forEach.call(l, f); };
  var esc = function (s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); };
  var FONTS = { plex: 'CV Plex', amiri: 'CV Amiri' }, cx = document.createElement('canvas').getContext('2d'), memo = {};
  function measurer(font) {
    return function (s, z, b) { // العرض كيتناسب مع القياس: كنقيسو مرة وحدة
      var k = font + (b ? 1 : 0) + s;
      if (!(k in memo)) { cx.font = (b ? 700 : 400) + ' 100px "' + FONTS[font] + '"'; memo[k] = cx.measureText(s).width / 100; }
      return memo[k] * z;
    };
  }
  function slide(key, d) { return { t: d.t, d: d, v: {}, off: d.off ? 1 : 0 }; }
  function start(doc, lang) {
    var p = {}; T.COVER[doc.cover].forEach(function (f) { if (f.p) p[f.k] = f.p; });
    return { lang: lang, font: 'plex', look: doc.look, color: D.COLORS[doc.color][0], color2: D.COLORS[doc.color][1], cover: doc.cover, num: 1, foot: '', bare: 0,
      slides: [{ t: 'cover', d: { kind: doc.kind, p: p, tip: tr2('تأكد من الاسم الرسمي للمؤسسة وترتيب أسماء اللجنة مع إدارة كليتك أو رئيسك.', 'Vérifiez l’intitulé exact de l’établissement et l’ordre des noms auprès de votre administration.') }, v: {} }].concat(doc.s.map(function (k) { return slide(k, T.LIB[k]); })) };
  }
  function tr2(a, f) { return [a, f]; }
  function paint(host, st, i) {
    var L = D.build(st, i, measurer(st.font));
    var w = host.clientWidth || 200, b = host.querySelector('.dkbox');
    if (!b) { b = document.createElement('div'); b.className = 'dkbox'; host.appendChild(b); }
    b.style.setProperty('--dkf', '"' + FONTS[st.font] + '"');
    b.style.transform = 'scale(' + w / D.W + ')';
    b.innerHTML = D.html(L, st, measurer(st.font));
    return L;
  }
  function loadFonts(f) { return document.fonts ? Promise.all([400, 700].map(function (w) { return document.fonts.load(w + ' 16px "' + FONTS[f] + '"', 'aأ'); })).then(function () { memo = {}; }, function () {}) : Promise.resolve(); }

  /* ---------- اللائحة ---------- */
  if ($('deckHub')) {
    var thumbs = function () { each(document.querySelectorAll('[data-deck]'), function (n) { var st = start(T.find(n.dataset.deck), UI); st.slides[0].v.title = T.find(n.dataset.deck).n[u]; paint(n, st, 0); }); };
    loadFonts('plex').then(thumbs);
    var rz; window.addEventListener('resize', function () { clearTimeout(rz); rz = setTimeout(thumbs, 150); });
    return;
  }
  var root = $('deckStudio'); if (!root) return;
  var doc = T.find(root.dataset.deck), st, cur = 0, dirty = false, busy = false, undo = null, minutes = doc.min, rt, picking = false;
  var li = function () { return st.lang === 'fr' ? 1 : 0; };
  function fresh() { st = start(doc, st ? st.lang : UI); cur = 0; dirty = false; undo = null; minutes = doc.min; picking = false; }

  /* ---------- خانات الشريحة ---------- */
  function fieldHtml(s, f) {
    var id = 'k_' + f.k, dir = st.lang === 'fr' ? 'ltr' : 'rtl', lab = '<label class="l" for="' + id + '">' + esc(f.l[u]) + '</label>';
    if (f.type === 'grid') return '<label class="l">' + esc(f.l[u]) + '</label>' + (s.t === 'chart' ? chartOpts(s) : '') + gridHtml(s) + '<div class="hint">' + (s.t === 'chart' ? tr('العمود الأول للأسماء، والأعمدة الأخرى للأرقام. ', 'Première colonne : les noms ; colonnes suivantes : les nombres. ') : '') + tr('يمكنك نسخ خانات من Excel ولصقها هنا.', 'Vous pouvez coller ici des cellules copiées depuis Excel.') + '</div>';
    if (f.type === 'img') return '<label class="l" for="' + id + '">' + esc(f.l[u]) + '</label><div class="kimg">' + (s.v.img ? '<img alt="" src="' + s.v.img.src + '">' : '') + '<label class="cvb soft sm" for="' + id + '">' + (s.v.img ? tr('تغيير الصورة', 'Changer l’image') : tr('اختيار صورة', 'Choisir une image')) + '</label><input type="file" id="' + id + '" data-img accept="image/*" class="sr-only">' + (s.v.img ? '<button type="button" class="cvb red sm" data-do="noimg">' + tr('حذف الصورة', 'Retirer l’image') + '</button>' : '') + '</div><div class="hint">' + tr('الصورة تبقى في جهازك ولا تُرسل إلى أي مكان.', 'L’image reste sur votre appareil, elle n’est envoyée nulle part.') + '</div>';
    var x = shown(s, f.k), ph = esc(x.ph);
    return lab + (f.type === 'area' ? '<textarea class="in" rows="' + Math.min(9, Math.max(2, (x.v || x.ph).split('\n').length + 1)) + '" maxlength="6000"' : '<input type="text" class="in" maxlength="300" autocomplete="off" value="' + esc(x.v) + '"') + ' id="' + id + '" data-f="' + f.k + '" dir="' + dir + '" placeholder="' + ph + '">' + (f.type === 'area' ? esc(x.v) + '</textarea>' : '');
  }
  // النص الحقيقي (ولا العنوان الجاهز) والإرشاد
  function shown(s, k) {
    var v = s.v[k], r = D.val(Object.assign({}, st, { bare: 0 }), s, k);
    if (typeof v === 'string') return { v: v, ph: r.g ? r.t : '' };
    return r.g ? { v: '', ph: r.t } : { v: r.t, ph: '' };
  }
  function chartOpts(s) {
    var L = [['bar', tr('أعمدة', 'Colonnes')], ['hbar', tr('أشرطة أفقية', 'Barres')], ['stack', tr('أعمدة متراكمة', 'Empilées')], ['line', tr('خط', 'Courbe')], ['area', tr('مساحة', 'Aire')], ['pie', tr('دائرة', 'Secteurs')], ['donut', tr('حلقة', 'Anneau')]], v = s.v.ct || 'bar';
    return '<div class="chips" style="margin-bottom:8px">' + L.map(function (x) { return '<button type="button" data-ct="' + x[0] + '"' + (x[0] === v ? ' class="on"' : '') + '>' + x[1] + '</button>'; }).join('') + '</div>';
  }
  function gridHtml(s) {
    var G = D.gridOf(st, s);
    return '<div class="kg"><table dir="' + (st.lang === 'fr' ? 'ltr' : 'rtl') + '">' + G.map(function (r, i) {
      return '<tr>' + r.map(function (c, j) { return '<td><input type="text" data-g="' + i + ',' + j + '" maxlength="300" autocomplete="off" value="' + esc(c) + '" aria-label="' + tr('السطر ', 'Ligne ') + (i + 1) + tr('، العمود ', ', colonne ') + (j + 1) + '"' + (i ? '' : ' placeholder="' + (j || s.t !== 'chart' ? tr('العنوان', 'Titre') : '') + '"') + '></td>'; }).join('') + '</tr>';
    }).join('') + '</table></div><div class="kgb">' + [['r+', tr('+ سطر', '+ Ligne')], ['r-', tr('− سطر', '− Ligne')], ['c+', tr('+ عمود', '+ Colonne')], ['c-', tr('− عمود', '− Colonne')]].map(function (b) { return '<button type="button" class="cvb line xs" data-gd="' + b[0] + '">' + b[1] + '</button>'; }).join('') + '</div>';
  }
  function form() {
    var s = st.slides[cur], tip = s.d && s.d.tip, F = D.fieldsOf(st, s);
    $('kForm').innerHTML = '<div class="top"><b>' + tr('الشريحة ', 'Diapositive ') + (cur + 1) + '</b>' + (s.t === 'cover' ? '<span class="hint" style="margin:0">' + esc(T.TYPES.cover.n[u]) + '</span>' :
      '<select class="in" id="kType" aria-label="' + tr('شكل الشريحة', 'Forme de la diapositive') + '">' + Object.keys(T.TYPES).filter(function (k) { return k !== 'cover'; }).map(function (k) { return '<option value="' + k + '"' + (k === s.t ? ' selected' : '') + '>' + esc(T.TYPES[k].n[u]) + '</option>'; }).join('') + '</select>') + '</div>' +
      (tip ? '<div class="dtip">' + esc(tip[u]) + '</div>' : '') + '<div id="kWarn"></div>' + F.map(function (f) { return fieldHtml(s, f); }).join('') +
      (/^(cover|agenda|end)$/.test(s.t) ? '' : '<label class="dchk"><input type="checkbox" id="kPlan"' + (s.off ? '' : ' checked') + '>' + tr('إظهار عنوانها في شريحة المحاور', 'Afficher son titre dans le plan') + '</label>') +
      '<label class="l" for="kNotes">' + tr('ملاحظاتي الشفوية (لا يراها الحاضرون، وتظهر أسفل الشريحة في PowerPoint)', 'Mes notes à l’oral (invisibles pour le public, sous la diapositive dans PowerPoint)') + '</label><textarea class="in" id="kNotes" rows="2" maxlength="4000" dir="' + (st.lang === 'fr' ? 'ltr' : 'rtl') + '">' + esc(s.v.notes || '') + '</textarea>';
  }

  /* ---------- الرسم ---------- */
  function stage() {
    var L = paint($('kStage'), st, cur), w = $('kWarn'), s = st.slides[cur], can = /^(list|cards|steps|refs)$/.test(s.t) && D.lines(s.v.items || '').length > 1;
    if (w) w.innerHTML = L.over || L.small ? '<div class="kwarn">' + (L.over ? tr('الكتابة كثيرة ولا تسعها الشريحة.', 'Il y a trop de texte pour cette diapositive.') : tr('الكتابة كثيرة، فصار الخط صغيرا. من آخر القاعة لن يقرأها أحد: اختصر.', 'Trop de texte : les caractères deviennent petits et illisibles au fond de la salle. Raccourcissez.')) + (can ? '<br><button type="button" class="cvb line sm" data-do="split">' + tr('قسمها على شريحتين', 'Répartir sur deux diapositives') + '</button>' : '') + '</div>' : '';
    return L;
  }
  function strip() {
    var box = $('kStrip'), n = st.slides.length;
    while (box.children.length < n + 1) { var b = document.createElement('button'); b.type = 'button'; box.insertBefore(b, box.lastElementChild); if (!b.nextSibling) break; }
    while (box.children.length > n + 1) box.children[0].remove();
    st.slides.forEach(function (s, i) {
      var b = box.children[i]; b.dataset.go = i;
      if (!b.querySelector('i')) b.appendChild(document.createElement('i'));
      b.querySelector('i').textContent = i + 1;
      var L = paint(b, st, i);
      b.className = (i === cur ? 'on' : '') + (L.over ? ' warn' : '');
      b.setAttribute('aria-label', tr('الشريحة ', 'Diapositive ') + (i + 1) + ' : ' + (D.val(st, s, 'title').t || T.TYPES[s.t].n[u]));
      b.setAttribute('aria-current', i === cur);
    });
    // الغلاف والختام والمراجع والملاحق ما كيتحسبوش
    var c = st.slides.filter(function (s) { return !/^(cover|end|refs|agenda|section)$/.test(s.t); }).length, m = minutes;
    $('kCount').textContent = tr(n + (n > 10 ? ' شريحة' : ' شرائح'), n + ' diapositives');
    $('kFit').textContent = !m ? '' : c > m * 1.1 ? tr('شرائح كثيرة لهذه المدة: احذف أو اجمع بعضها.', 'C’est beaucoup pour cette durée : supprimez ou regroupez.') : c < m / 4 ? tr('شرائح قليلة لهذه المدة: خذ وقتك في الشرح.', 'C’est peu pour cette durée : prenez le temps d’expliquer.') : tr('العدد مناسب لهذه المدة.', 'Le nombre convient à cette durée.');
  }
  function ops() {
    var s = st.slides[cur], n = st.slides.length, dis = { up: cur < 2, down: !cur || cur === n - 1, dup: !cur || n >= 60, del: !cur || n < 3, prev: !cur, next: cur === n - 1, undo: !undo };
    each(root.querySelectorAll('[data-do]'), function (b) { if (b.dataset.do in dis) b.disabled = dis[b.dataset.do]; });
    $('kPos').textContent = (cur + 1) + ' / ' + n;
    $('kPick').hidden = !picking;
    each(root.querySelectorAll('[data-opt]'), function (b) { var on = String(st[b.dataset.opt]) === b.dataset.v; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    each(root.querySelectorAll('[data-color]'), function (b) { b.classList.toggle('on', b.dataset.color === st.color); });
    void s;
  }
  function looks() {
    var x = Object.assign({}, st, { slides: [st.slides[0]] });
    each($('kLooks').children, function (b) { x.look = b.dataset.v; paint(b.querySelector('.th'), x, 0); });
  }
  function all() { form(); stage(); strip(); ops(); looks(); }
  function later() { dirty = true; stage(); clearTimeout(rt); rt = setTimeout(function () { strip(); if (!cur) looks(); }, 260); }
  function go(i) {
    cur = Math.max(0, Math.min(st.slides.length - 1, i)); form(); stage(); ops();
    each($('kStrip').children, function (b, j) { b.classList.toggle('on', j === cur); b.setAttribute('aria-current', j === cur); });
    var b = $('kStrip').children[cur], box = $('kStrip'); // بلا ما تتحرك الصفحة
    if (b) { box.scrollLeft += b.getBoundingClientRect().left - box.getBoundingClientRect().left - box.clientWidth / 2 + b.offsetWidth / 2; if (box.scrollHeight > box.clientHeight + 4) box.scrollTop += b.getBoundingClientRect().top - box.getBoundingClientRect().top - 60; }
  }
  function snap() { undo = { s: st.slides.map(function (s) { return Object.assign({}, s, { v: Object.assign({}, s.v) }); }), c: cur }; dirty = true; }
  function act(a) {
    var s = st.slides[cur], L = st.slides;
    if (a === 'prev') return go(cur - 1);
    if (a === 'next') return go(cur + 1);
    if (a === 'undo') { if (undo) { st.slides = undo.s; cur = undo.c; undo = null; dirty = true; all(); } return; }
    if (a === 'add') { picking = !picking; ops(); if (picking) $('kPick').scrollIntoView({ block: 'nearest' }); return; }
    if (a === 'play') return play();
    snap();
    if (a === 'up' && cur > 1) { L.splice(cur - 1, 0, L.splice(cur, 1)[0]); cur--; }
    else if (a === 'down' && cur && cur < L.length - 1) { L.splice(cur + 1, 0, L.splice(cur, 1)[0]); cur++; }
    else if (a === 'dup' && cur && L.length < 60) { L.splice(cur + 1, 0, Object.assign({}, s, { v: JSON.parse(JSON.stringify(s.v)) })); cur++; }
    else if (a === 'del' && cur && L.length > 2) { L.splice(cur, 1); cur = Math.min(cur, L.length - 1); toast(tr('حُذفت الشريحة. زر «تراجع» يعيدها.', 'Diapositive supprimée. « Annuler » la rétablit.')); }
    else if (a === 'noimg') s.v.img = null;
    else if (a === 'split') {
      // الترتيب محفوظ، والنقطة الفرعية كتبقى مع نقطتها
      var it = D.lines(s.v.items), h = Math.ceil(it.length / 2); while (h < it.length - 1 && /^[-•*–]\s/.test(it[h]) && !it.slice(0, h).every(function (x) { return /^[-•*–]\s/.test(x); })) h++;
      var b = Object.assign({}, s, { v: Object.assign({}, s.v, { items: it.slice(h).join('\n'), title: D.val(st, s, 'title').t + tr2(' (تتمة)', ' (suite)')[li()], notes: '' }), off: 1 });
      s.v.items = it.slice(0, h).join('\n'); L.splice(cur + 1, 0, b);
    }
    all();
  }
  function add(t) {
    snap(); var d = T.LIB[T.MORE[t]] || { t: 'section', title: ['القسم الثاني', 'Deuxième partie'], p: {} };
    st.slides.splice(cur + 1, 0, { t: t, d: Object.assign({}, d, { plan: null }), v: {}, off: t === 'section' || d.off ? 1 : 0 }); picking = false; all(); go(cur + 1);
  }
  function retype(t) {
    var s = st.slides[cur], d = T.LIB[T.MORE[t]] || { p: {} }, v = s.v;
    snap();
    if (t === 'two' && v.items && !v.b1) v.b1 = v.items;
    if (s.t === 'two' && !v.items && (v.b1 || v.b2)) v.items = [v.b1, v.b2].filter(Boolean).join('\n');
    if (t === 'agenda') v.items = '';
    s.d = Object.assign({}, s.d, { p: Object.assign({}, d.p, s.d.p) }); s.t = t; all();
  }

  /* ---------- الشبكة والصورة ---------- */
  function grid() { var s = st.slides[cur]; if (!s.v.grid) s.v.grid = D.gridOf(st, s).map(function (r) { return r.slice(); }); return s.v.grid; }
  function resize(a) {
    snap(); var G = grid(), C = G[0].length, s = st.slides[cur], mr = s.t === 'chart' ? 25 : 15;
    if (a === 'r+' && G.length < mr) G.push(G[0].map(function () { return ''; }));
    else if (a === 'r-' && G.length > 2) G.pop();
    else if (a === 'c+' && C < 7) G.forEach(function (r) { r.push(''); });
    else if (a === 'c-' && C > (s.t === 'chart' ? 2 : 1)) G.forEach(function (r) { r.pop(); });
    form(); later(); ops();
  }
  function pasted(n, text) {
    var P = M.parseTsv(text), at = n.dataset.g.split(',').map(Number), G = grid(), mr = st.slides[cur].t === 'chart' ? 25 : 15, lost = false;
    snap(); G = grid();
    P.forEach(function (r, i) {
      var y = at[0] + i; if (y >= mr) { lost = true; return; }
      while (G.length <= y) G.push(G[0].map(function () { return ''; }));
      r.forEach(function (c, j) { var x = at[1] + j; if (x >= 7) { lost = true; return; } while (G[0].length <= x) G.forEach(function (q) { q.push(''); }); G[y][x] = D.clean(c).slice(0, 300); });
    });
    form(); later(); ops();
    if (lost) toast(tr('الجدول كبير على شريحة واحدة: أخذنا أوله فقط.', 'Tableau trop grand pour une diapositive : seul le début a été repris.'));
  }
  // الصورة كتعاود ترسم فـ canvas: كتصغار وكتتحيد منها البيانات المخفية (المكان، الجهاز)
  function photo(f) {
    var s = st.slides[cur], url = URL.createObjectURL(f), im = new Image(), bad = function () { URL.revokeObjectURL(url); toast(tr('تعذر فتح هذه الصورة. جرب صورة JPG أو PNG.', 'Image illisible. Essayez un fichier JPG ou PNG.')); };
    if (f.size > 25e6) { bad(); return; }
    im.onload = function () {
      var iw = im.naturalWidth || 800, ih = im.naturalHeight || 450, k = Math.min(1, 1600 / Math.max(iw, ih)), c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(iw * k)); c.height = Math.max(1, Math.round(ih * k));
      var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url); snap(); s.v.img = { src: c.toDataURL('image/jpeg', .88), w: c.width, h: c.height }; all();
    };
    im.onerror = bad; im.src = url;
  }

  /* ---------- التحميل ---------- */
  function title() { var t = D.val(st, st.slides[0], 'title'); return t.g || !t.t ? doc.n[li()] : t.t.replace(/\s+/g, ' '); }
  function give(data, type, ext) {
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([data], { type: type })); a.download = (title().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '').slice(0, 80) || 'presentation') + ext;
    document.body.appendChild(a); a.click(); a.remove(); dirty = false; setTimeout(function () { URL.revokeObjectURL(a.href); }, 60000);
  }
  function rest() { // شحال من شريحة باقي فيها الإرشاد
    var n = st.slides.filter(function (s) { return D.guides(st, s); }).length;
    return n ? tr('. ما زال نص الإرشاد بين [ ] في ' + n + (n > 10 || n < 3 ? ' شريحة' : ' شرائح') + ': غيّره قبل العرض.', '. Il reste des textes d’aide entre [ ] dans ' + n + ' diapositive' + (n > 1 ? 's' : '') + ' : remplacez-les avant de présenter.') : '';
  }
  var fail = function (e) { if (window.console) console.warn('deck', e); toast(tr('تعذر إنشاء الملف، حاول مرة أخرى', 'Le fichier n’a pas pu être créé, réessayez')); };
  function pptx() {
    loadFonts(st.font).then(function () { var f = window.DeckPptx.make(st, measurer(st.font), { title: title() }); give(f.data, window.DeckPptx.MIME, '.pptx'); toast(tr('تم تحميل ملف PowerPoint', 'Fichier PowerPoint téléchargé') + rest()); }).catch(fail);
  }
  function sheets() { return st.slides.map(function (_, i) { return D.html(D.build(st, i, measurer(st.font)), st, measurer(st.font)).replace('class="dk"', 'class="dk" data-page="' + i + '"'); }).join(''); }
  function pdf() {
    if (busy) return; busy = true; document.body.classList.add('pdf-busy'); toast(tr('جار تحضير ملف PDF...', 'Préparation du PDF...'));
    var host = document.createElement('div');
    host.setAttribute('aria-hidden', 'true'); host.style.cssText = 'position:fixed;top:0;left:-4000px;width:1280px;pointer-events:none';
    Promise.all([import('/cv-pdf/cv-pdf.mjs'), loadFonts(st.font)]).then(function (x) {
      host.innerHTML = '<div style=\'--dkf:"' + FONTS[st.font] + '"\'><div class="pg">' + sheets() + '</div></div>'; document.body.appendChild(host);
      return Promise.all(Array.prototype.map.call(host.querySelectorAll('img'), function (i) { return i.decode ? i.decode().catch(function () {}) : 0; })).then(function () { return x[0].makePdf(host.firstChild, { font: st.font, pages: st.slides.length, title: title(), lang: st.lang, size: [D.W, D.H] }); });
    }).then(function (data) { give(data, 'application/pdf', '.pdf'); toast(tr('تم تحميل ملف PDF', 'PDF téléchargé') + rest()); })
      .catch(function (e) { // متصفح قديم: نافذة الطباعة
        if (window.console) console.warn('PDF', e);
        var out = $('printRoot'); out.innerHTML = '<style>@page{size:1280px 720px;margin:0}#printRoot .dk{break-after:page}</style><div style=\'--dkf:"' + FONTS[st.font] + '"\'>' + sheets() + '</div>'; window.print(); setTimeout(function () { out.innerHTML = ''; }, 800);
      }).then(function () { host.remove(); busy = false; document.body.classList.remove('pdf-busy'); });
  }

  /* ---------- التمرن على العرض: ملء الشاشة مع الوقت ---------- */
  function play() {
    var n = document.createElement('div'), t0 = Date.now(), clock, back = document.activeElement;
    n.className = 'kplay'; n.setAttribute('role', 'dialog'); n.setAttribute('aria-label', tr('التمرن على العرض', 'Répétition'));
    n.innerHTML = '<div class="bx"></div><div class="tm"><button type="button" data-p="x" aria-label="' + tr('خروج', 'Quitter') + '">✕</button><button type="button" data-p="-1" aria-label="' + tr('السابقة', 'Précédente') + '">‹</button><span></span><button type="button" data-p="1" aria-label="' + tr('التالية', 'Suivante') + '">›</button></div>';
    document.body.appendChild(n);
    var bx = n.firstChild, lab = n.querySelector('span');
    var time = function () { var s = Math.floor((Date.now() - t0) / 1000); lab.textContent = (cur + 1) + '/' + st.slides.length + '  ·  ' + Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); };
    var show = function () { var w = Math.min(n.clientWidth, n.clientHeight * 16 / 9); bx.style.cssText = 'width:' + w + 'px;height:' + w * 9 / 16 + 'px;left:' + (n.clientWidth - w) / 2 + 'px;top:' + (n.clientHeight - w * 9 / 16) / 2 + 'px;overflow:hidden'; paint(bx, st, cur); time(); };
    var move = function (d) { var c = Math.max(0, Math.min(st.slides.length - 1, cur + d)); if (c !== cur) { cur = c; show(); } };
    var key = function (e) {
      var f = { ArrowRight: st.lang === 'fr' ? 1 : -1, ArrowLeft: st.lang === 'fr' ? -1 : 1, ArrowDown: 1, PageDown: 1, ' ': 1, ArrowUp: -1, PageUp: -1 }[e.key];
      if (e.key === 'Escape') close(); else if (f) { e.preventDefault(); move(f); }
    };
    function close() { clearInterval(clock); document.removeEventListener('keydown', key); window.removeEventListener('resize', show); document.removeEventListener('fullscreenchange', fs); n.remove(); if (document.fullscreenElement) document.exitFullscreen(); go(cur); strip(); if (back && back.focus) back.focus(); }
    var on = false; function fs() { if (document.fullscreenElement) on = true; else if (on) close(); }
    n.addEventListener('click', function (e) { var b = e.target.closest('[data-p]'); if (b) { if (b.dataset.p === 'x') close(); else move(+b.dataset.p); } else { var left = e.clientX < n.clientWidth / 2; move(left === (st.lang === 'fr') ? -1 : 1); } });
    document.addEventListener('keydown', key); window.addEventListener('resize', show); document.addEventListener('fullscreenchange', fs);
    clock = setInterval(time, 1000); show(); n.querySelector('button').focus();
    if (n.requestFullscreen) n.requestFullscreen().catch(function () {});
  }

  var tt;
  function toast(s) { var n = $('docToast'); n.textContent = s; n.classList.add('on'); clearTimeout(tt); tt = setTimeout(function () { n.classList.remove('on'); }, Math.max(3800, s.length * 60)); }

  /* ---------- البداية ---------- */
  fresh(); all();
  root.addEventListener('input', function (e) {
    var n = e.target, s = st.slides[cur];
    if (n.dataset.f) { s.v[n.dataset.f] = n.value; later(); }
    else if (n.dataset.g) { var a = n.dataset.g.split(','); grid()[a[0]][a[1]] = n.value; later(); }
    else if (n.id === 'kNotes') { s.v.notes = n.value; dirty = true; }
    else if (n.id === 'kFoot') { st.foot = n.value; later(); }
    else if (n.id === 'kMin') { minutes = Math.min(300, Math.max(0, parseInt(n.value, 10) || 0)); strip(); }
    else if (n.id === 'kColor') { st.color = n.value; st.color2 = '#d9a441'; later(); ops(); }
  });
  root.addEventListener('change', function (e) {
    var n = e.target;
    if (n.id === 'kType') retype(n.value);
    else if (n.id === 'kPlan') { st.slides[cur].off = n.checked ? 0 : 1; later(); }
    else if (n.id === 'kNum') { st.num = n.checked ? 1 : 0; later(); }
    else if (n.id === 'kBare') { st.bare = n.checked ? 1 : 0; later(); looks(); }
    else if (n.id === 'kColor') looks();
    else if ('img' in n.dataset && n.files && n.files[0]) { photo(n.files[0]); n.value = ''; }
  });
  root.addEventListener('paste', function (e) {
    var n = e.target, t = e.clipboardData && e.clipboardData.getData('text/plain');
    if (n.dataset && n.dataset.g && t && /[\t\n]/.test(t.replace(/\n$/, ''))) { e.preventDefault(); pasted(n, t); }
  });
  document.querySelector('.cvp').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b || b.closest('.kplay')) return;
    var d = b.dataset;
    if (d.do) act(d.do);
    else if (d.go) go(+d.go);
    else if (d.add) add(d.add);
    else if (d.gd) resize(d.gd);
    else if (d.ct) { st.slides[cur].v.ct = d.ct; form(); later(); }
    else if (d.color) { st.color = d.color; st.color2 = d.color2; dirty = true; stage(); strip(); looks(); ops(); }
    else if (d.opt) {
      var wrote = st.slides.some(function (s) { return Object.keys(s.v).some(function (k) { return s.v[k] && k !== 'img' && k !== 'ct'; }); }), chg = d.opt === 'lang' && d.v !== st.lang;
      st[d.opt] = d.v; dirty = dirty || wrote;
      loadFonts(st.font).then(all);
      if (chg && wrote) toast(tr('تغيرت العناوين والإرشادات. ما كتبته أنت يبقى كما هو: ترجمه بنفسك.', 'Titres et conseils ont changé de langue. Vos propres textes restent tels quels : à vous de les traduire.'));
    }
    else if (d.act === 'pptx') pptx();
    else if (d.act === 'pdf') pdf();
    else if (d.act === 'wipe') { if (confirm(tr('هل تريد مسح كل ما كتبته؟', 'Effacer tout ce que vous avez saisi ?'))) { reset(); toast(tr('تم مسح كل شيء', 'Tout est effacé')); } }
  });
  function reset() { fresh(); $('kFoot').value = ''; $('kMin').value = minutes; $('kNum').checked = true; $('kBare').checked = false; clearTimeout(rt); all(); }
  // تنبيه قبل ما يضيع اللي كتبو، ومسح ملي كيخرج من الصفحة (حتى بزر الرجوع ما يرجعوش)
  window.addEventListener('beforeunload', function (e) { if (dirty) { e.preventDefault(); e.returnValue = ''; } });
  window.addEventListener('pagehide', reset);
  if (/FBAN|FBAV|FB_IAB|Instagram|Messenger|TikTok|Snapchat/i.test(navigator.userAgent)) $('inAppNote').hidden = false;
  var rs, lastW = window.innerWidth;
  window.addEventListener('resize', function () { if (window.innerWidth === lastW) return; lastW = window.innerWidth; clearTimeout(rs); rs = setTimeout(function () { stage(); strip(); looks(); }, 120); });
  if ('IntersectionObserver' in window) new IntersectionObserver(function (en) { document.body.classList.toggle('in-studio', en[0].isIntersecting); }).observe(root);
  else document.body.classList.add('in-studio');
  loadFonts('plex').then(function () { stage(); strip(); looks(); });
})();
