/* التطبيق (PWA): التثبيت فالشاشة، الإشعارات، العمل بلا انترنت، وحركات صغيرة بحال التطبيقات.
 * كلشي كيتحفظ فالتليفون ديال الزائر (localStorage)، بلا حساب. */
(function () {
  'use strict';

  var doc = document;
  var root = doc.documentElement;
  var LS = window.localStorage;
  var lang = root.lang === 'fr' ? 'fr' : 'ar';
  function T(ar, fr) { return lang === 'fr' ? fr : ar; }
  var DAY = 86400000;
  var ua = navigator.userAgent || '';
  var isIOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var isAndroid = /Android/i.test(ua);
  var inApp = /FBAN|FBAV|FB_IAB|Instagram|Messenger|TikTok|Snapchat/i.test(ua);
  var standalone = (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
  var hasPush = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;

  var SECTORS = [
    ['health', '🩺', T('الصحة', 'Santé')],
    ['edu', '🎓', T('التعليم', 'Enseignement')],
    ['interior', '🏛️', T('الجماعات', 'Communes')],
    ['security', '🛡️', T('الأمن', 'Sécurité')],
    ['finance', '💰', T('المالية', 'Finances')],
    ['justice', '⚖️', T('العدل', 'Justice')],
    ['enterprise', '🏭', T('المكاتب والشركات', 'Offices et entreprises')],
    ['public', '🏢', T('إدارات أخرى', 'Autres administrations')],
    ['other', '🌍', T('دولية وخاصة', 'International et privé')]
  ];

  function get(k, d) { try { var v = LS.getItem(k); return v === null ? d : v; } catch (e) { return d; } }
  function set(k, v) { try { LS.setItem(k, v); } catch (e) {} }
  function getJson(k, d) { try { return JSON.parse(get(k, '')) || d; } catch (e) { return d; } }
  function track(name) { try { (window.dataLayer = window.dataLayer || []).push({ event: name }); } catch (e) {} }
  function el(tag, cls, html) { var n = doc.createElement(tag); if (cls) n.className = cls; if (html) n.innerHTML = html; return n; }

  if (standalone) {
    root.classList.add('is-app');
    if (!sessionStorage.getItem('mm_app_open')) { try { sessionStorage.setItem('mm_app_open', '1'); } catch (e) {} track('pwa_open'); }
  }

  // عدد الصفحات اللي شاف الزائر (باش ما نزعجوهش فأول ثانية)
  var views = (+get('mm_views', '0') || 0) + 1;
  set('mm_views', String(views));

  /* ---------- رسالة صغيرة (toast) ---------- */
  var toastTimer;
  function toast(text, ms) {
    var t = doc.getElementById('mmToast');
    if (!t) { t = el('div', 'mm-toast'); t.id = 'mmToast'; t.setAttribute('role', 'status'); doc.body.appendChild(t); }
    t.textContent = text;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('show'); }, ms || 3500);
  }

  /* ---------- بلا انترنت ---------- */
  function paintOnline() {
    root.classList.toggle('is-offline', !navigator.onLine);
    var b = doc.getElementById('mmOffline');
    if (!navigator.onLine) {
      if (!b) {
        b = el('div', 'mm-offline', T('📡 لا يوجد اتصال بالإنترنت: تتصفح النسخة المحفوظة في هاتفك', '📡 Hors connexion : vous consultez la version enregistrée sur votre téléphone'));
        b.id = 'mmOffline';
        var bar = doc.querySelector('.topbar');
        if (bar && bar.parentNode) bar.parentNode.insertBefore(b, bar.nextSibling); else doc.body.appendChild(b);
      }
    } else if (b) {
      b.remove();
    }
  }
  window.addEventListener('offline', paintOnline);
  window.addEventListener('online', function () { paintOnline(); toast(T('✅ عاد الاتصال بالإنترنت', '✅ Connexion rétablie')); });
  paintOnline();

  // كنحفظو عناوين المباريات اللي شاف، باش صفحة "بلا انترنت" تبينهم بالسمية
  if (/^(\/fr)?\/job\//.test(location.pathname)) {
    var titles = getJson('mm_titles', {});
    var h1 = doc.querySelector('h1');
    if (h1) {
      titles[location.pathname.replace(/^\/fr(?=\/)/, '')] = h1.textContent.trim().slice(0, 120);
      var keys = Object.keys(titles);
      if (keys.length > 60) delete titles[keys[0]];
      set('mm_titles', JSON.stringify(titles));
    }
  }

  // الرقم اللي فوق الأيقونة كيتمسح ملي يحل التطبيق
  if (navigator.clearAppBadge) navigator.clearAppBadge().catch(function () {});

  /* ---------- Service worker ---------- */
  var swReady = null;
  if ('serviceWorker' in navigator) {
    swReady = new Promise(function (resolve) {
      window.addEventListener('load', function () {
        navigator.serviceWorker.register('/sw.js').then(function () {
          return navigator.serviceWorker.ready;
        }).then(resolve).catch(function () { resolve(null); });
      });
    });
  }

  /* ---------- البطاقة التحتانية (sheet) ---------- */
  var openSheet = null;
  function closeSheet(reason) {
    if (!openSheet) return;
    var s = openSheet;
    openSheet = null;
    s.classList.remove('show');
    setTimeout(function () { s.remove(); }, 300);
    if (s._onClose) s._onClose(reason || 'close');
  }
  function sheet(html, onClose) {
    closeSheet('replaced');
    var s = el('div', 'mm-sheet');
    s.setAttribute('role', 'dialog');
    s.setAttribute('aria-modal', 'false');
    s.innerHTML = '<button type="button" class="mm-x" data-sheet-close aria-label="' + T('إغلاق', 'Fermer') + '">✕</button>' + html;
    s._onClose = onClose;
    doc.body.appendChild(s);
    requestAnimationFrame(function () { requestAnimationFrame(function () { s.classList.add('show'); }); });
    openSheet = s;
    return s;
  }
  doc.addEventListener('click', function (e) {
    if (e.target.closest && e.target.closest('[data-sheet-close]')) closeSheet('dismiss');
  });
  doc.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeSheet('dismiss'); });

  function snoozed(key) { return Date.now() < (+get(key, '0') || 0); }
  function snooze(key, days) { set(key, String(Date.now() + days * DAY)); }

  /* ---------- التثبيت (Add to Home Screen) ---------- */
  var deferredPrompt = null;
  var installBtns = doc.querySelectorAll('[data-app-install]');
  function showInstallButtons(on) {
    for (var i = 0; i < installBtns.length; i++) installBtns[i].hidden = !on;
  }
  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    deferredPrompt = e;
    showInstallButtons(true);
  });
  window.addEventListener('appinstalled', function () {
    deferredPrompt = null;
    showInstallButtons(false);
    closeSheet('installed');
    set('mm_installed', '1');
    track('pwa_install');
    toast(T('🎉 تم تثبيت التطبيق! ستجده في شاشة هاتفك', '🎉 Application installée ! Elle est sur l’écran de votre téléphone'));
  });
  if (isIOS && !standalone && !inApp) showInstallButtons(true);

  function iosSteps() {
    return '<ol class="mm-steps">' +
      '<li>' + T('اضغط زر المشاركة', 'Appuyez sur le bouton Partager') + ' <span class="mm-share-ico" aria-hidden="true">⬆︎</span> ' + T('في Safari', 'dans Safari') + '</li>' +
      '<li>' + T('انزل واختر <b>«إضافة إلى الشاشة الرئيسية»</b> <span aria-hidden="true">➕</span><br><small dir="ltr">(Sur l’écran d’accueil)</small>',
        'Descendez et choisissez <b>« Sur l’écran d’accueil »</b> <span aria-hidden="true">➕</span>') + '</li>' +
      '<li>' + T('اضغط <b>«إضافة»</b> <small dir="ltr">(Ajouter)</small>، وسيظهر التطبيق في شاشتك.', 'Appuyez sur <b>« Ajouter »</b> : l’application apparaît sur votre écran.') + '</li></ol>';
  }

  function installSheet(auto) {
    if (standalone) return false;
    var intro = '<div class="mm-sheet-head"><img src="/favicon-96.png" alt="" width="52" height="52">' +
      '<div><b>' + T('Mobaratmaroc في هاتفك', 'Mobaratmaroc sur votre téléphone') + '</b><small>' + T('مثل تطبيق: يفتح بضغطة واحدة، ويعمل دون إنترنت، ويخبرك بالجديد', 'Comme une application : un seul geste pour l’ouvrir, utilisable hors connexion, avec les nouveautés') + '</small></div></div>';
    if (deferredPrompt) {
      sheet(intro + '<div class="mm-actions"><button type="button" class="btn" data-do-install>📲 ' + T('ثبّت التطبيق', 'Installer') + '</button>' +
        '<button type="button" class="btn btn-ghost" data-sheet-close>' + T('لاحقا', 'Plus tard') + '</button></div>',
        function (r) { if (r === 'dismiss') snooze('mm_install_snooze', 14); });
      track(auto ? 'pwa_install_card' : 'pwa_install_click');
      return true;
    }
    if (isIOS && !inApp) {
      sheet(intro + iosSteps() + '<div class="mm-actions"><button type="button" class="btn btn-ghost" data-sheet-close>' + T('حسنا', 'Compris') + '</button></div>',
        function (r) { if (r === 'dismiss') snooze('mm_install_snooze', 21); });
      track(auto ? 'pwa_install_card_ios' : 'pwa_install_click_ios');
      return true;
    }
    if (inApp) return inAppSheet();
    return false;
  }

  // الزوار اللي جاو من فيسبوك/إنستغرام: المتصفح الداخلي ما كيقدرش يثبت ولا يصيفط إشعارات
  function inAppSheet() {
    var here = location.href.replace(/^https?:\/\//, '');
    var head = '<div class="mm-sheet-head"><img src="/favicon-96.png" alt="" width="52" height="52">' +
      '<div><b>' + T('افتح الموقع في متصفحك', 'Ouvrez le site dans votre navigateur') + '</b><small>' + T('لتثبيت التطبيق وتلقي إشعارات المباريات الجديدة', 'Pour installer l’application et recevoir les nouveaux concours') + '</small></div></div>';
    if (isAndroid) {
      sheet(head + '<div class="mm-actions"><a class="btn" href="intent://' + here.replace(/"/g, '') +
        '#Intent;scheme=https;package=com.android.chrome;end">🌐 ' + T('افتح في Chrome', 'Ouvrir dans Chrome') + '</a>' +
        '<button type="button" class="btn btn-ghost" data-sheet-close>' + T('لاحقا', 'Plus tard') + '</button></div>',
        function (r) { if (r === 'dismiss') snooze('mm_inapp_snooze', 7); });
    } else {
      sheet(head + '<ol class="mm-steps"><li>' + T('اضغط <b>⋯</b> في الأعلى', 'Appuyez sur <b>⋯</b> en haut') + '</li><li>' + T('اختر <b>«فتح في Safari»</b>', 'Choisissez <b>« Ouvrir dans Safari »</b>') + '</li></ol>' +
        '<div class="mm-actions"><button type="button" class="btn btn-ghost" data-sheet-close>' + T('حسنا', 'Compris') + '</button></div>',
        function (r) { if (r === 'dismiss') snooze('mm_inapp_snooze', 7); });
    }
    track('pwa_inapp_card');
    return true;
  }

  doc.addEventListener('click', function (e) {
    var t = e.target.closest && e.target;
    if (!t) return;
    if (t.closest('[data-app-install]')) { installSheet(false); return; }
    if (t.closest('[data-do-install]') && deferredPrompt) {
      var p = deferredPrompt;
      deferredPrompt = null;
      p.prompt();
      p.userChoice.then(function (c) {
        closeSheet(c && c.outcome === 'accepted' ? 'installed' : 'dismiss');
        if (!c || c.outcome !== 'accepted') showInstallButtons(false);
      }).catch(function () {});
    }
  });

  /* ---------- الإشعارات ---------- */
  var pushBtns = doc.querySelectorAll('[data-push-open]');
  function showPushButtons(on) { for (var i = 0; i < pushBtns.length; i++) pushBtns[i].hidden = !on; }
  // واش السيرفر واجد للإشعارات (كنتفقدو مرة فالنهار)
  function pushEnabled() {
    var cached = getJson('mm_push_srv', null);
    if (cached && Date.now() - cached.at < DAY) return Promise.resolve(cached.key || null);
    return fetch('/api/push?action=key', { cache: 'no-store' }).then(function (r) {
      return r.ok ? r.json() : { enabled: false };
    }).then(function (j) {
      var key = j && j.enabled ? j.publicKey : '';
      set('mm_push_srv', JSON.stringify({ at: Date.now(), key: key }));
      return key || null;
    }).catch(function () { return null; });
  }

  function b64ToBytes(base64) {
    var pad = '='.repeat((4 - base64.length % 4) % 4);
    var raw = atob((base64 + pad).replace(/-/g, '+').replace(/_/g, '/'));
    var out = new Uint8Array(raw.length);
    for (var i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
    return out;
  }

  function savedIds() { return getJson('mm_saved', []).slice(0, 100); }
  function prefs() { return getJson('mm_push_prefs', []); }

  // بصمة ما أرسلناه للسيرفر: نعيد الإرسال فقط إذا تغير شيء (حتى اللغة)
  function subSig() { return JSON.stringify(savedIds()) + '|' + JSON.stringify(prefs()) + (lang === 'fr' ? '|fr' : ''); }

  function sendSub(sub) {
    var body = { subscription: sub.toJSON(), sectors: prefs(), saved: savedIds(), lang: lang };
    set('mm_push_synced', subSig());
    return fetch('/api/push?action=subscribe', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body)
    }).then(function (r) { if (!r.ok) throw new Error('subscribe ' + r.status); });
  }

  function currentSub() {
    if (!swReady) return Promise.resolve(null);
    return swReady.then(function (reg) { return reg ? reg.pushManager.getSubscription() : null; }).catch(function () { return null; });
  }

  function subscribe(key) {
    return Notification.requestPermission().then(function (perm) {
      if (perm !== 'granted') {
        track('push_denied');
        throw new Error('denied');
      }
      return swReady.then(function (reg) {
        return reg.pushManager.getSubscription().then(function (old) {
          return old || reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToBytes(key) });
        });
      });
    }).then(function (sub) {
      return sendSub(sub).then(function () { track('push_subscribe'); return sub; });
    });
  }

  function chipsHtml(selected) {
    var all = !selected.length;
    return '<div class="mm-chips" role="group" aria-label="' + T('القطاعات', 'Secteurs') + '">' +
      '<button type="button" class="mm-chip" data-sector="" aria-pressed="' + all + '">✨ ' + T('الكل', 'Tous') + '</button>' +
      SECTORS.map(function (s) {
        return '<button type="button" class="mm-chip" data-sector="' + s[0] + '" aria-pressed="' + (selected.indexOf(s[0]) !== -1) + '">' +
          s[1] + ' ' + s[2] + '</button>';
      }).join('') + '</div>';
  }

  function readChips(box) {
    var out = [];
    var on = box.querySelectorAll('.mm-chip[data-sector]:not([data-sector=""])[aria-pressed="true"]');
    for (var i = 0; i < on.length; i++) out.push(on[i].getAttribute('data-sector'));
    return out;
  }

  doc.addEventListener('click', function (e) {
    var chip = e.target.closest && e.target.closest('.mm-chip[data-sector]');
    if (!chip) return;
    var box = chip.parentNode;
    var allBtn = box.querySelector('[data-sector=""]');
    if (chip === allBtn) {
      var c = box.querySelectorAll('.mm-chip');
      for (var i = 0; i < c.length; i++) c[i].setAttribute('aria-pressed', c[i] === allBtn ? 'true' : 'false');
      return;
    }
    chip.setAttribute('aria-pressed', chip.getAttribute('aria-pressed') === 'true' ? 'false' : 'true');
    allBtn.setAttribute('aria-pressed', readChips(box).length ? 'false' : 'true');
  });

  var askText = T('هل تريد إشعارا عند صدور مباراة جديدة؟', 'Être prévenu des nouveaux concours ?');

  function pushSheet(key, auto, sub) {
    var head = '<div class="mm-sheet-head"><span class="mm-bell" aria-hidden="true">🔔</span>' +
      '<div><b>' + (sub ? T('الإشعارات مفعلة ✅', 'Notifications activées ✅') : askText) + '</b>' +
      '<small>' + (sub ? T('غيّر القطاعات التي تهمك، أو أوقف الإشعارات.', 'Modifiez vos secteurs ou désactivez les notifications.')
        : T('إشعار في هاتفك وتذكير قبل آخر أجل للمباريات التي حفظتها ⭐. مجاني، ويمكنك إيقافه في أي وقت.', 'Une notification sur votre téléphone et un rappel avant la date limite des concours enregistrés ⭐. Gratuit, à désactiver quand vous voulez.')) + '</small></div></div>';
    var s = sheet(head + '<p class="mm-label">' + T('ما القطاعات التي تهمك؟', 'Quels secteurs vous intéressent ?') + '</p>' + chipsHtml(prefs()) +
      '<div class="mm-actions"><button type="button" class="btn" data-push-yes>' + (sub ? T('💾 حفظ', '💾 Enregistrer') : T('🔔 تفعيل الإشعارات', '🔔 Activer')) + '</button>' +
      (sub ? '<button type="button" class="btn btn-ghost" data-push-off>🔕 ' + T('إيقاف', 'Désactiver') + '</button>' : '<button type="button" class="btn btn-ghost" data-sheet-close>' + T('لاحقا', 'Plus tard') + '</button>') +
      '</div>', function (r) { if (r === 'dismiss' && !sub) snooze('mm_push_snooze', 5); });
    if (auto) track('push_card');

    s.querySelector('[data-push-yes]').addEventListener('click', function () {
      var btn = this;
      set('mm_push_prefs', JSON.stringify(readChips(s)));
      if (sub) {
        btn.disabled = true;
        sendSub(sub).then(function () { closeSheet('done'); toast(T('✅ تم حفظ اختياراتك', '✅ Vos choix sont enregistrés')); })
          .catch(function () { btn.disabled = false; toast(T('حدث خطأ، حاول مرة أخرى', 'Une erreur est survenue, réessayez')); });
        return;
      }
      btn.disabled = true;
      btn.textContent = '...';
      subscribe(key).then(function () {
        closeSheet('done');
        toast(T('✅ تم! ستصلك إشعارات المباريات الجديدة', '✅ C’est fait ! Vous serez prévenu des nouveaux concours'), 5000);
      }).catch(function (err) {
        closeSheet('done');
        if (err && err.message === 'denied') {
          snooze('mm_push_snooze', 60);
          toast(T('الإشعارات محظورة في المتصفح. يمكنك السماح بها من إعدادات الموقع 🔒', 'Notifications bloquées par le navigateur. Autorisez-les dans les réglages du site 🔒'), 6000);
        } else {
          toast(T('تعذر تفعيل الإشعارات الآن، حاول لاحقا', 'Impossible d’activer les notifications, réessayez plus tard'), 5000);
        }
      });
    });
    var off = s.querySelector('[data-push-off]');
    if (off) off.addEventListener('click', function () {
      var endpoint = sub.endpoint;
      sub.unsubscribe().catch(function () {}).then(function () {
        return fetch('/api/push?action=unsubscribe', {
          method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ endpoint: endpoint })
        });
      }).catch(function () {}).then(function () {
        set('mm_push_synced', '');
        closeSheet('done');
        toast(T('🔕 تم إيقاف الإشعارات', '🔕 Notifications désactivées'));
        track('push_unsubscribe');
      });
    });
    return true;
  }

  // آيفون فـ Safari (ماشي مثبت): الإشعارات كتخدم غير من بعد التثبيت
  function iosPushSheet() {
    sheet('<div class="mm-sheet-head"><span class="mm-bell" aria-hidden="true">🔔</span><div><b>' + askText + '</b>' +
      '<small>' + T('في آيفون، تعمل الإشعارات بعد إضافة التطبيق إلى الشاشة:', 'Sur iPhone, ajoutez d’abord l’application à l’écran d’accueil :') + '</small></div></div>' + iosSteps() +
      '<p class="mm-label">' + T('بعد ذلك افتح التطبيق من الشاشة وفعّل الإشعارات.', 'Ouvrez ensuite l’application depuis l’écran et activez les notifications.') + '</p>' +
      '<div class="mm-actions"><button type="button" class="btn btn-ghost" data-sheet-close>' + T('حسنا', 'Compris') + '</button></div>',
      function (r) { if (r === 'dismiss') snooze('mm_install_snooze', 21); });
    track('push_card_ios');
    return true;
  }

  var pushKey = null;
  doc.addEventListener('click', function (e) {
    if (!(e.target.closest && e.target.closest('[data-push-open]'))) return;
    if (isIOS && !standalone) { iosPushSheet(); return; }
    if (!pushKey) return;
    currentSub().then(function (sub) { pushSheet(pushKey, false, sub); });
  });

  // المحفوظة ⭐: إلا كان مشترك، كنصيفطو اللائحة للسيرفر (للتذكير بآخر أجل)
  var syncTimer;
  function syncSaved() {
    clearTimeout(syncTimer);
    syncTimer = setTimeout(function () {
      currentSub().then(function (sub) {
        if (!sub) return;
        if (subSig() !== get('mm_push_synced', '')) sendSub(sub).catch(function () {});
      });
    }, 800);
  }
  doc.addEventListener('click', function (e) {
    if (e.target.closest && e.target.closest('[data-save-job]')) {
      syncSaved();
      // أول مرة كيحفظ مباراة: فرصة مزيانة باش نقترحو التذكير
      if (pushKey && Notification.permission === 'default' && !snoozed('mm_push_snooze') && !openSheet) {
        setTimeout(function () { currentSub().then(function (sub) { if (!sub) pushSheet(pushKey, true, null); }); }, 600);
      }
    }
  });

  /* ---------- القائمة الكاملة (تليفون) ---------- */
  var menu = doc.getElementById('mmMenu');
  function closeMenu() {
    if (!menu || !menu.open) return;
    menu.style.transform = '';
    if (menu.close) menu.close(); else menu.removeAttribute('open');
  }
  function openMenu() {
    closeSheet('replaced');
    if (menu.showModal) menu.showModal(); else menu.setAttribute('open', '');
    menu.querySelector('.mn-in').scrollTop = 0;
  }
  if (menu) {
    doc.addEventListener('click', function (e) {
      var t = e.target;
      if (!t.closest) return;
      if (t.closest('.bottom-nav [data-nav="menu"]')) { e.preventDefault(); openMenu(); return; }
      // برا القائمة (الخلفية)، زر الإغلاق، أو أي اختيار من غير مفتاح الوضع الليلي
      if (t === menu || (menu.contains(t) && t.closest('a, button') && !t.closest('[data-theme-switch]'))) closeMenu();
    });
    // نجبدوها لتحت باش تسد
    var dragY = null, dragged = 0;
    menu.addEventListener('touchstart', function (e) {
      dragY = menu.querySelector('.mn-in').scrollTop <= 0 && e.touches.length === 1 ? e.touches[0].clientY : null;
      dragged = 0;
    }, { passive: true });
    menu.addEventListener('touchmove', function (e) {
      if (dragY === null) return;
      dragged = e.touches[0].clientY - dragY;
      if (dragged < 0) { dragY = null; dragged = 0; }
      menu.style.transition = 'none';
      menu.style.transform = dragged > 0 ? 'translateY(' + dragged + 'px)' : '';
    }, { passive: true });
    ['touchend', 'touchcancel'].forEach(function (ev) {
      menu.addEventListener(ev, function () {
        menu.style.transition = '';
        if (dragged > 90) closeMenu(); else menu.style.transform = '';
        dragY = null; dragged = 0;
      });
    });
    window.addEventListener('pagehide', closeMenu);
  }

  /* ---------- الشريط الفوقاني (تليفون): الرجوع، المشاركة، والعنوان ملي كنهبطو ---------- */
  var sameSite = doc.referrer.indexOf(location.origin + '/') === 0;
  doc.addEventListener('click', function (e) {
    var t = e.target.closest && e.target;
    if (!t) return;
    if (t.closest('[data-back]')) {
      // جا من صفحة أخرى فالموقع: كنرجعو لبلاصتو. جا من Google: كيمشي للرئيسية
      if ((history.state && history.state.pushed) || (sameSite && history.length > 1)) { e.preventDefault(); history.back(); }
    } else if (t.closest('[data-share]')) {
      var link = doc.querySelector('link[rel="canonical"]');
      var h = doc.querySelector('h1');
      navigator.share({ title: doc.title, text: h ? h.textContent.trim() : doc.title, url: lang === 'fr' || !link ? location.href.split('#')[0] : link.href }).catch(function () {});
      track('native_share');
    }
  });
  if (navigator.share && /^(\/fr)?\/(job|articles)\/./.test(location.pathname)) {
    var shareBtn = doc.querySelector('.tb-share');
    if (shareBtn) shareBtn.hidden = false;
  }
  var pageH1 = doc.querySelector('h1');
  var tbTitle = doc.querySelector('.topbar:not(.is-home) .tb-title');
  if (pageH1 && tbTitle && 'IntersectionObserver' in window) {
    tbTitle.textContent = pageH1.textContent.trim();
    tbTitle.dir = 'auto';
    new IntersectionObserver(function (list) {
      var x = list[list.length - 1];
      doc.querySelector('.topbar').classList.toggle('show-title', !x.isIntersecting && x.boundingClientRect.top < 60);
    }, { rootMargin: '-56px 0px 0px 0px' }).observe(pageH1);
  }

  /* ---------- التنقل السريع: كنجيبو الصفحة مع اللمسة، وخط صغير كيبين أن الصفحة جاية ---------- */
  function pageLink(e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a || a.target || a.hasAttribute('download') || a.origin !== location.origin || a.closest('[data-back]')) return null;
    return a.pathname + a.search === location.pathname + location.search ? null : a;
  }
  var warmTimer, barTimer;
  doc.addEventListener('touchstart', function (e) {
    clearTimeout(warmTimer);
    var a = pageLink(e);
    var sw = navigator.serviceWorker && navigator.serviceWorker.controller;
    // 60ms: باش التمرير بالصبع ما يجيب والو
    if (a && sw && navigator.onLine) warmTimer = setTimeout(function () { sw.postMessage({ type: 'warm', url: a.href }); }, 60);
  }, { passive: true });
  doc.addEventListener('touchmove', function () { clearTimeout(warmTimer); }, { passive: true });
  function stopBar() { clearTimeout(barTimer); root.classList.remove('is-loading'); }
  doc.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.shiftKey || e.button) return;
    var a = pageLink(e);
    if (!a || /\.ics$/.test(a.pathname)) return;
    clearTimeout(barTimer);
    barTimer = setTimeout(function () { root.classList.add('is-loading'); }, 120);
    setTimeout(stopBar, 12000);
  });
  window.addEventListener('pageshow', stopBar);
  window.addEventListener('pagehide', stopBar);

  /* ---------- عدد المحفوظة فوق ⭐ فالقائمة التحتانية ---------- */
  var savedTab = doc.querySelector('.bottom-nav [data-nav="saved"] .tab-ic');
  function paintSaved() { if (savedTab) { var n = getJson('mm_saved', []).length; if (n) savedTab.setAttribute('data-n', n > 99 ? '99+' : n); else savedTab.removeAttribute('data-n'); } }
  paintSaved();
  window.addEventListener('pageshow', paintSaved);
  window.addEventListener('storage', paintSaved);
  doc.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-save-job], .jc-fav');
    if (!b) return;
    setTimeout(function () {
      paintSaved();
      if (navigator.vibrate) navigator.vibrate(12);
      toast(b.getAttribute('aria-pressed') === 'true' ? T('⭐ حُفظت المباراة', '⭐ Concours enregistré') : T('أزيلت من المحفوظة', 'Retiré des favoris'), 1800);
    }, 0);
  });

  /* ---------- اختيار اللغة في أول زيارة ---------- */
  function langSheet() {
    var s = sheet('<div class="mm-sheet-head"><img src="/favicon-96.png" alt="" width="52" height="52">' +
      '<div><b dir="rtl" lang="ar">اختر لغة الموقع</b><small dir="ltr" lang="fr">Choisissez la langue du site</small></div></div>' +
      '<div class="mm-langs"><button type="button" class="mm-lang" data-pick="ar" lang="ar"><b>العربية</b><small>تصفح بالعربية</small></button>' +
      '<button type="button" class="mm-lang gold" data-pick="fr" lang="fr"><b>Français</b><small>Continuer en français</small></button></div>',
      function (r) { if (r === 'dismiss') set('mm_lang', lang); });
    s.addEventListener('click', function (e) {
      var b = e.target.closest('[data-pick]');
      if (!b) return;
      var pick = b.getAttribute('data-pick');
      set('mm_lang', pick);
      track('lang_' + pick);
      if (pick === lang) { closeSheet('done'); return; }
      var link = doc.querySelector('a[data-lang-set="' + pick + '"]');
      location.href = link.getAttribute('href') + location.search + location.hash;
    });
    return true;
  }
  // صفحة تعمير وثيقة ولا جدول: بلا بطاقات أوتوماتيكية، حيت كتغطي زر التحميل واللي كتبو الزائر ما محفوظش
  var writing = !!(doc.getElementById('docStudio') || doc.getElementById('tabStudio'));
  if (!writing && !get('mm_lang', '') && doc.querySelector('a[data-lang-set]')) setTimeout(function () { if (!openSheet && !(menu && menu.open)) langSheet(); }, 900);

  /* ---------- شكون البطاقة اللي تبان (وحدة فقط، وماشي فأول ثانية) ---------- */
  function autoCards() {
    if (openSheet || (menu && menu.open) || doc.hidden || !get('mm_lang', '')) return;
    var askedThisSession = false;
    try { askedThisSession = sessionStorage.getItem('mm_card_shown') === '1'; } catch (e) {}
    if (askedThisSession) return;
    var shown = false;
    if (hasPush && pushKey && Notification.permission === 'default' && !snoozed('mm_push_snooze') && (!isIOS || standalone)) {
      shown = pushSheet(pushKey, true, null);
    } else if (inApp && !snoozed('mm_inapp_snooze') && views >= 2) {
      shown = inAppSheet();
    } else if (isIOS && !standalone && !inApp && !snoozed('mm_install_snooze') && views >= 2) {
      shown = iosPushSheet();
    } else if (deferredPrompt && !snoozed('mm_install_snooze') && views >= 2) {
      shown = installSheet(true);
    }
    if (shown) { try { sessionStorage.setItem('mm_card_shown', '1'); } catch (e) {} }
  }

  pushEnabled().then(function (key) {
    pushKey = key;
    var canPush = !!key && (hasPush || isIOS);
    showPushButtons(canPush && !(isIOS && !standalone && inApp));
    if (key && hasPush && Notification.permission === 'granted') syncSaved();
    // البطاقة كتبان من بعد 15 ثانية فالصفحة (ولا 6 ثواني من الصفحة الثانية)
    if (!writing) setTimeout(autoCards, views >= 2 ? 6000 : 15000);
    // كنعلمو السيرفر يشوف واش كاين جديد (مرة كل 10 دقايق على الأكثر من هاد التليفون)
    if (key && Date.now() - (+get('mm_tick', '0') || 0) > 10 * 60000) {
      set('mm_tick', String(Date.now()));
      setTimeout(function () {
        try {
          if (navigator.sendBeacon) navigator.sendBeacon('/api/push?action=tick');
          else fetch('/api/push?action=tick', { method: 'POST', keepalive: true });
        } catch (e) {}
      }, 4000);
    }
  });

  /* ---------- القائمة التحتانية: كتخبى ملي كتهبط، وكترجع ملي كتطلع ---------- */
  var lastY = window.scrollY;
  var ticking = false;
  window.addEventListener('scroll', function () {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      var y = window.scrollY;
      var dy = y - lastY;
      if (Math.abs(dy) > 8) {
        var nearBottom = window.innerHeight + y >= doc.documentElement.scrollHeight - 40;
        doc.body.classList.toggle('nav-hidden', dy > 0 && y > 160 && !nearBottom && !openSheet);
        lastY = y;
      }
      ticking = false;
    });
  }, { passive: true });
})();
