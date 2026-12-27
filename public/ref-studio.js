/* صفحة المراجع: الخانات ==> المرجع مكتوب، واللائحة مرتبة. كلشي فالمتصفح وما كيتحفظ والو. */
(function () {
  'use strict';
  var R = window.RefModel, root = document.getElementById('refs');
  if (!root) return;
  var u = document.documentElement.lang === 'fr' ? 1 : 0, tr = function (a, f) { return u ? f : a; }, $ = function (id) { return document.getElementById(id); };
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  var st;
  function reset() { st = { style: st ? st.style : 'apa', type: 'book', lang: '', v: {}, list: [], edit: -1 }; }
  var html = function (p) { return p.map(function (x) { return x.i ? '<i>' + esc(x.t) + '</i>' : esc(x.t); }).join(''); };
  var dir = function (r) { return R.langOf(r) === 'ar' ? 'rtl' : 'ltr'; };
  function cur() {
    var r = { type: st.type, lang: st.lang };
    R.fieldsOf(st.type).forEach(function (f) { var k = f.k === 'law' ? 'title' : f.k === 'org' ? 'who' : f.k; if (st.v[k]) r[k] = st.v[k]; });
    return r;
  }
  var filled = function (r) { return Object.keys(r).some(function (k) { return k !== 'type' && k !== 'lang' && String(r[k]).trim(); }); };
  function form() {
    $('rForm').innerHTML = R.fieldsOf(st.type).map(function (f) {
      var k = f.k === 'law' ? 'title' : f.k === 'org' ? 'who' : f.k, at = ' class="in" id="r_' + k + '" data-v="' + k + '" autocomplete="off"' + (f.k === 'url' ? ' dir="ltr"' : ' dir="auto"') + (f.ph ? ' placeholder="' + esc(f.ph[u]) + '"' : '');
      return '<div class="' + (f.area ? 'wide' : '') + '"><label class="l" for="r_' + k + '">' + esc(f.l[u]) + '</label>' + (f.area ? '<textarea' + at + ' maxlength="1500">' + esc(st.v[k] || '') + '</textarea>' : '<input type="' + (f.date ? 'date' : 'text') + '" maxlength="600"' + at + ' value="' + esc(st.v[k] || '') + '">') + '</div>';
    }).join('');
  }
  function show() {
    var r = cur(), has = filled(r), o = $('rOut');
    o.classList.toggle('empty', !has); o.dir = has ? dir(r) : ''; o.innerHTML = has ? html(R.format(r, st.style)) : tr('املأ الخانات وسيظهر المرجع هنا.', 'Remplissez les champs, la référence s’affiche ici.');
    $('rCite').hidden = !has; if (has) { $('rCiteT').textContent = R.cite(r, st.style); $('rCiteT').dir = dir(r); }
    $('rAdd').textContent = st.edit >= 0 ? tr('حفظ التعديل في اللائحة', 'Enregistrer la modification') : tr('+ إضافة إلى اللائحة', '+ Ajouter à la liste');
    Array.prototype.forEach.call(root.querySelectorAll('[data-opt]'), function (n) { var on = st[n.dataset.opt] === n.dataset.val; n.classList.toggle('on', on); n.setAttribute('aria-pressed', on); });
  }
  function list() {
    var L = R.sort(st.list); st.list = L;
    $('rList').innerHTML = L.length ? L.map(function (r, i) {
      var b = function (a, c, t) { return '<button type="button" class="cvb ' + c + ' xs" data-r="' + a + '" data-i="' + i + '">' + t + '</button>'; };
      return '<li><div class="rfout" dir="' + dir(r) + '">' + html(R.format(r, st.style)) + '</div><div class="cit">' + tr('داخل النص: ', 'Dans le texte : ') + '<bdi>' + esc(R.cite(r, st.style)) + '</bdi></div><div class="kgb">' + b('copy', 'soft', tr('نسخ المرجع', 'Copier')) + b('cite', 'soft', tr('نسخ الإحالة', 'Copier l’appel')) + b('edit', 'line', tr('تعديل', 'Modifier')) + b('del', 'red', tr('حذف', 'Supprimer')) + '</div></li>';
    }).join('') : '<li class="hint">' + tr('اللائحة فارغة. أضف أول مرجع.', 'La liste est vide. Ajoutez une première référence.') + '</li>';
    $('rN').textContent = L.length; $('rTools').hidden = !L.length;
  }
  function all() { form(); show(); list(); }
  // نسخ مع الخط المائل ملي المتصفح كيسمح
  function copy(plain, rich) {
    var ok = function () { toast(tr('تم النسخ', 'Copié')); }, old = function () {
      var t = document.createElement('textarea'); t.value = plain; t.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(t); t.select();
      var d = false; try { d = document.execCommand('copy'); } catch (e) { /* متصفح قديم */ }
      t.remove(); if (d) ok(); else toast(tr('تعذر النسخ، حدد النص وانسخه', 'Copie impossible : sélectionnez le texte'));
    };
    if (navigator.clipboard && window.ClipboardItem && navigator.clipboard.write) {
      navigator.clipboard.write([new window.ClipboardItem({ 'text/plain': new Blob([plain], { type: 'text/plain' }), 'text/html': new Blob([rich], { type: 'text/html' }) })]).then(ok, old);
    } else if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(plain).then(ok, old);
    else old();
  }
  var para = function (r) { return '<p dir="' + dir(r) + '">' + html(R.format(r, st.style)) + '</p>'; };
  function word() {
    try {
      var ar = st.list.filter(function (r) { return R.langOf(r) === 'ar'; }).length * 2 >= st.list.length, a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([window.ThesisWord.list(ar ? 'لائحة المراجع' : 'Références bibliographiques', st.list.map(function (r) { return R.format(r, st.style); }), { lang: ar ? 'ar' : 'fr' })], { type: window.ThesisWord.MIME }));
      a.download = (ar ? 'لائحة-المراجع' : 'references') + '.docx'; document.body.appendChild(a); a.click(); a.remove(); dirty = false;
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 60000); toast(tr('تم تحميل ملف Word', 'Fichier Word téléchargé'));
    } catch (e) { if (window.console) console.warn('Word', e); toast(tr('تعذر إنشاء الملف، حاول مرة أخرى', 'Le fichier n’a pas pu être créé, réessayez')); }
  }
  var tt, dirty = false;
  function toast(s) { var n = $('docToast'); n.textContent = s; n.classList.add('on'); clearTimeout(tt); tt = setTimeout(function () { n.classList.remove('on'); }, 3000); }

  reset(); all();
  root.addEventListener('input', function (e) { var k = e.target.dataset.v; if (k) { st.v[k] = e.target.value; dirty = true; show(); } });
  root.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    var d = b.dataset, r = st.list[d.i];
    if (d.opt) { st[d.opt] = d.val; if (d.opt === 'type') form(); show(); if (d.opt === 'style') list(); }
    else if (b.id === 'rAdd') {
      var c = cur(); if (!filled(c)) { toast(tr('املأ خانة واحدة على الأقل', 'Remplissez au moins un champ')); return; }
      if (st.edit >= 0) st.list[st.edit] = c; else st.list.push(c);
      st.edit = -1; st.v = {}; dirty = true; all(); toast(tr('المرجع في اللائحة', 'Référence ajoutée à la liste'));
    }
    else if (b.id === 'rClear') { st.v = {}; st.edit = -1; form(); show(); }
    else if (b.id === 'rCopyOne') copy(R.plain(R.format(cur(), st.style)), html(R.format(cur(), st.style)));
    else if (b.id === 'rCopyCite') copy(R.cite(cur(), st.style), esc(R.cite(cur(), st.style)));
    else if (b.id === 'rCopyAll') { copy(st.list.map(function (x) { return R.plain(R.format(x, st.style)); }).join('\n'), st.list.map(para).join('')); dirty = false; }
    else if (b.id === 'rWord') word();
    else if (b.id === 'rWipe') { if (confirm(tr('هل تريد مسح كل المراجع؟', 'Effacer toutes les références ?'))) { reset(); dirty = false; all(); } }
    else if (d.r === 'copy') copy(R.plain(R.format(r, st.style)), html(R.format(r, st.style)));
    else if (d.r === 'cite') copy(R.cite(r, st.style), esc(R.cite(r, st.style)));
    else if (d.r === 'del') { st.list.splice(+d.i, 1); if (st.edit === +d.i) st.edit = -1; else if (st.edit > +d.i) st.edit--; show(); list(); }
    else if (d.r === 'edit') { st.edit = +d.i; st.type = r.type; st.lang = r.lang || ''; st.v = Object.assign({}, r); form(); show(); $('rForm').scrollIntoView({ behavior: 'smooth', block: 'center' }); }
  });
  window.addEventListener('beforeunload', function (e) { if (dirty) { e.preventDefault(); e.returnValue = ''; } });
  window.addEventListener('pagehide', function () { reset(); dirty = false; all(); });
  if (/FBAN|FBAV|FB_IAB|Instagram|Messenger|TikTok|Snapchat/i.test(navigator.userAgent)) $('inAppNote').hidden = false;
})();
