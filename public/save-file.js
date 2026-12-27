/* تسليم الملف للزائر (السيرة، الوثائق، الجداول، العروض).
 * متصفح عادي: تحميل مباشر. داخل تطبيق (فيسبوك، انستغرام...): التحميل كيقدر يتبلوكا بلا ما يبان،
 * داكشي علاش كنعطيو لوحة فيها "حفظ أو مشاركة" و"افتح في المتصفح". الملف ما كيخرجش من الجهاز إلا بيد الزائر. */
(function () {
  'use strict';
  var fr = document.documentElement.lang === 'fr', tr = function (a, b) { return fr ? b : a; };
  var ua = navigator.userAgent, android = /Android/i.test(ua);
  // iPhone: المتصفحات الحقيقية كلها فيها "Safari/"، والتطبيقات لا. الموقع المثبت على الشاشة (standalone) كيحمل عادي
  var inApp = /FBAN|FBAV|FB_IAB|Instagram|Messenger|TikTok|Snapchat|musical_ly|BytedanceWebview|LinkedInApp|\bLine\/|; wv\)/i.test(ua) ||
    (/iPhone|iPad|iPod/.test(ua) && !/Safari\//.test(ua) && !navigator.standalone);
  var panel, url = '';

  function download(href, name) {
    var a = document.createElement('a');
    a.href = href; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  }
  function button(cls, text, fn) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'cvb ' + cls; b.textContent = text; b.addEventListener('click', function () { fn(b); });
    return b;
  }
  function copyLink(b) {
    var link = location.origin + location.pathname, done = function () { b.textContent = tr('✓ نسخ الرابط: الصقه في المتصفح', '✓ Lien copié : collez-le dans le navigateur'); };
    var old = function () {
      var n = document.createElement('input'), ok = false; n.value = link; n.readOnly = true; b.after(n); n.select();
      try { ok = document.execCommand('copy'); } catch (e) {}
      if (ok) { n.remove(); done(); } else n.className = 'in'; // الرابط كيبقى باين باش يتنسخ باليد
    };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(link).then(done, old); else old();
  }
  function outside() { // أزرار الخروج للمتصفح
    var L = [button('line sm', tr('نسخ رابط الصفحة', 'Copier le lien de la page'), copyLink)];
    if (android) L.unshift(button('line sm', tr('فتح في المتصفح', 'Ouvrir dans le navigateur'), function () {
      location.href = 'intent://' + location.host + location.pathname + '#Intent;scheme=https;action=android.intent.action.VIEW;end';
    }));
    return L;
  }
  function close() {
    if (panel) panel.remove();
    if (url) URL.revokeObjectURL(url);
    panel = null; url = '';
  }
  function show(title, text, buttons) {
    close();
    panel = document.createElement('div');
    panel.className = 'savebox'; panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-labelledby', 'saveboxT');
    var h = document.createElement('b'), p = document.createElement('p'), r = document.createElement('div');
    h.id = 'saveboxT'; h.textContent = title; p.textContent = text; r.className = 'r';
    buttons.concat(outside(), button('soft sm', tr('إغلاق', 'Fermer'), close)).forEach(function (b) { r.appendChild(b); });
    panel.append(h, p, r); (document.querySelector('.cvp') || document.body).appendChild(panel);
    r.firstChild.focus();
  }
  var again = tr('إذا لم يعمل ذلك، افتح الصفحة في متصفح هاتفك واملأها هناك: ما كتبته هنا لا ينتقل معك.', 'Si cela ne marche pas, ouvrez la page dans le navigateur du téléphone et remplissez-la là-bas : ce que vous avez saisi ici ne suit pas.');

  window.MMSave = {
    inApp: inApp,
    // true: الملف تحمل. false: بانت اللوحة، والزائر باقي ما خدا الملف
    give: function (blob, name) {
      var href = URL.createObjectURL(blob);
      if (!inApp) { download(href, name); setTimeout(function () { URL.revokeObjectURL(href); }, 60000); return true; }
      var L = [], file = null;
      try { file = new File([blob], name, { type: blob.type }); if (!navigator.canShare || !navigator.canShare({ files: [file] })) file = null; } catch (e) { file = null; }
      if (file) L.push(button('green', tr('حفظ الملف أو مشاركته', 'Enregistrer ou partager'), function () { navigator.share({ files: [file] }).catch(function () {}); }));
      L.push(button(file ? 'line sm' : 'green', tr('تحميل', 'Télécharger'), function () { download(href, name); }));
      show(tr('ملفك جاهز', 'Votre fichier est prêt'), tr('أنت داخل تطبيق قد يمنع التحميل. ', 'Vous êtes dans une application qui peut bloquer le téléchargement. ') + again, L);
      url = href;
      return false;
    },
    // تعذر إنشاء PDF وما كايناش طباعة داخل التطبيق. false: متصفح عادي، كمل للطباعة
    noPrint: function () {
      if (!inApp) return false;
      show(tr('تعذر إنشاء الملف داخل هذا التطبيق', 'Fichier impossible à créer dans cette application'), again, []);
      return true;
    }
  };

  var note = document.getElementById('inAppNote');
  if (inApp && note) {
    note.hidden = false;
    var row = document.createElement('div'); row.className = 'r';
    outside().forEach(function (b) { row.appendChild(b); });
    note.appendChild(row);
  }
})();
