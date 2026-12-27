/* Service worker ديال مباريات المغرب
 * - الصفحات: كنجيبوها ديما من الانترنت أولا (باش المباريات تكون جديدة)،
 *   والنسخة المحفوظة كتخدم غير ملي ما كاينش الانترنت.
 * - الخط والأيقونات والصور: من الذاكرة، وكتتحدث فالخلفية.
 * - لوحة الإدارة و /api: ما كنقيسوهمش أبدا.
 * - الإشعارات: كنعرضو الإشعار، والكليك كيحل الصفحة ديال المباراة.
 *
 * زر الأمان: إلا وقع شي مشكل، بدل KILL_SWITCH لـ true ودير deploy:
 * كيتمسحو الذاكرة عند كاع الزوار وكيتحيد هاد الـ service worker.
 */
'use strict';

var KILL_SWITCH = false;
var VERSION = 'v3';
var PAGES = 'mm-pages-' + VERSION;
var ASSETS = 'mm-assets-' + VERSION;
var MAX_PAGES = 60;
var OFFLINE_URL = '/offline';
var PRECACHE = [
  OFFLINE_URL,
  '/fr' + OFFLINE_URL,
  '/ui.css',
  '/ui.js',
  '/app.js',
  '/favicon-96.png',
  '/favicon-192.png',
  '/fonts/ibm-plex-sans-arabic-arabic-400-normal.woff2',
  '/fonts/ibm-plex-sans-arabic-arabic-700-normal.woff2',
  '/fonts/ibm-plex-sans-arabic-latin-400-normal.woff2',
  '/fonts/ibm-plex-sans-arabic-latin-700-normal.woff2'
];

self.addEventListener('install', function (event) {
  if (KILL_SWITCH) { self.skipWaiting(); return; }
  event.waitUntil(
    caches.open(ASSETS)
      .then(function (cache) { return cache.addAll(PRECACHE); })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (k) {
        if (KILL_SWITCH || (k.indexOf('mm-') === 0 && k !== PAGES && k !== ASSETS)) return caches.delete(k);
        return null;
      }));
    }).then(function () {
      if (KILL_SWITCH) return self.registration.unregister();
      return self.clients.claim();
    })
  );
});

function skip(url) {
  return url.origin !== self.location.origin ||
    url.pathname.indexOf('/api/') === 0 ||
    url.pathname.indexOf('/admin') === 0 ||
    url.pathname === '/sw.js' ||
    url.pathname.slice(-4) === '.ics';
}

function trimPages() {
  return caches.open(PAGES).then(function (cache) {
    return cache.keys().then(function (keys) {
      if (keys.length <= MAX_PAGES) return null;
      return Promise.all(keys.slice(0, keys.length - MAX_PAGES).map(function (k) { return cache.delete(k); }));
    });
  });
}

// صفحة كنجيبوها ملي الزائر كيحط صبعو على الرابط، قبل ما يكمل الضغطة (app.js كيصيفط "warm").
// كتخدم مرة وحدة وفظرف 10 ثواني، باش المحتوى يبقى ديما جديد
var warm = null;
self.addEventListener('message', function (event) {
  var d = event.data || {};
  if (KILL_SWITCH || d.type !== 'warm' || !d.url) return;
  var url = new URL(d.url, self.location.origin);
  if (skip(url)) return;
  url.hash = '';
  if (warm && warm.url === url.href && Date.now() - warm.at < 10000) return;
  warm = { url: url.href, at: Date.now(), resp: fetch(url.href, { headers: { Accept: 'text/html' } }).catch(function () { return null; }) };
  event.waitUntil(warm.resp);
});
function fetchPage(request) {
  var w = warm;
  warm = null;
  if (!w || w.url !== request.url.split('#')[0] || Date.now() - w.at > 10000) return fetch(request);
  // جواب فيه تحويل ما كيتقبلش فالتنقل: كنعاودو الطلب عادي
  return w.resp.then(function (r) { return r && r.ok && !r.redirected ? r : fetch(request); });
}

// صفحة: الانترنت أولا، ومن بعد النسخة المحفوظة، ومن بعد صفحة "ما كاينش الانترنت"
function pageResponse(request) {
  return fetchPage(request).then(function (resp) {
    if (resp && resp.ok && resp.type === 'basic') {
      var copy = resp.clone();
      caches.open(PAGES).then(function (cache) {
        return cache.put(request, copy);
      }).then(trimPages).catch(function () {});
    }
    return resp;
  }).catch(function () {
    return caches.open(PAGES).then(function (cache) {
      return cache.match(request, { ignoreSearch: false }).then(function (hit) {
        if (hit) return hit;
        return caches.match((/^\/fr(\/|$)/.test(new URL(request.url).pathname) ? '/fr' : '') + OFFLINE_URL);
      });
    });
  });
}

// ملفات ثابتة (الخط، الصور): من الذاكرة دغيا، وكتتحدث فالخلفية
function assetResponse(request) {
  return caches.open(ASSETS).then(function (cache) {
    return cache.match(request).then(function (hit) {
      var update = fetch(request).then(function (resp) {
        if (resp && resp.ok && resp.type === 'basic') cache.put(request, resp.clone());
        return resp;
      });
      if (hit) {
        update.catch(function () {});
        return hit;
      }
      return update;
    });
  });
}

// CSS و JS و jobs.json: الانترنت أولا باش أي تبديل فالتصميم يبان دغيا
function freshFirst(request) {
  return fetch(request).then(function (resp) {
    if (resp && resp.ok && resp.type === 'basic') {
      var copy = resp.clone();
      caches.open(ASSETS).then(function (cache) { return cache.put(request, copy); }).catch(function () {});
    }
    return resp;
  }).catch(function () {
    return caches.match(request).then(function (hit) {
      return hit || new Response('', { status: 504 });
    });
  });
}

self.addEventListener('fetch', function (event) {
  if (KILL_SWITCH) return;
  var request = event.request;
  if (request.method !== 'GET') return;
  var url = new URL(request.url);
  if (skip(url)) return;

  if (request.mode === 'navigate') {
    event.respondWith(pageResponse(request));
    return;
  }
  var path = url.pathname;
  if (/\.(css|js|json|webmanifest)$/.test(path)) {
    event.respondWith(freshFirst(request));
    return;
  }
  if (path.indexOf('/fonts/') === 0 || path.indexOf('/uploads/') === 0 || /\.(png|jpe?g|webp|svg|ico|woff2)$/.test(path)) {
    event.respondWith(assetResponse(request));
  }
});

/* ---------- الإشعارات ---------- */

self.addEventListener('push', function (event) {
  var data = {};
  try { data = event.data ? event.data.json() : {}; } catch (e) { data = { body: event.data && event.data.text() }; }
  var title = data.title || 'Mobaratmaroc';
  var options = {
    body: data.body || 'مباراة جديدة',
    icon: '/favicon-192.png',
    badge: '/favicon-96.png',
    // عناوين المباريات بالعربية، لذلك يحدد المتصفح اتجاه النص من محتواه
    dir: data.lang === 'fr' ? 'auto' : 'rtl',
    lang: data.lang === 'fr' ? 'fr' : 'ar',
    tag: data.tag || undefined,
    renotify: !!data.tag,
    data: { url: data.url || '/' }
  };
  if (data.image) options.image = data.image;
  event.waitUntil(Promise.all([
    self.registration.showNotification(title, options),
    // رقم صغير فوق أيقونة التطبيق (أندرويد وآيفون ملي يكون مثبت)
    self.navigator && self.navigator.setAppBadge ? self.navigator.setAppBadge().catch(function () {}) : null
  ]));
});

self.addEventListener('notificationclick', function (event) {
  event.notification.close();
  var target = (event.notification.data && event.notification.data.url) || '/';
  var url = new URL(target, self.location.origin);
  if (url.origin !== self.location.origin) url = new URL('/', self.location.origin);
  url.searchParams.set('utm_source', 'push');
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (list) {
      for (var i = 0; i < list.length; i++) {
        var c = list[i];
        if (new URL(c.url).origin === url.origin && 'navigate' in c) {
          return c.navigate(url.href).then(function (w) { return (w || c).focus(); });
        }
      }
      return self.clients.openWindow(url.href);
    })
  );
});

// المتصفح بدل الاشتراك (نادر): كنعاودو نسجلوه
self.addEventListener('pushsubscriptionchange', function (event) {
  var old = event.oldSubscription;
  event.waitUntil(
    fetch('/api/push?action=key').then(function (r) { return r.json(); }).then(function (k) {
      if (!k || !k.publicKey) return null;
      return self.registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlB64(k.publicKey)
      }).then(function (sub) {
        return fetch('/api/push?action=subscribe', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ subscription: sub.toJSON(), replaces: old ? old.endpoint : '' })
        });
      });
    }).catch(function () {})
  );
});

function urlB64(base64) {
  var pad = '='.repeat((4 - base64.length % 4) % 4);
  var raw = atob((base64 + pad).replace(/-/g, '+').replace(/_/g, '/'));
  var out = new Uint8Array(raw.length);
  for (var i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}
