/* دخول لوحة الإدارة: خانة كود 2FA + مساعد التفعيل (Google Authenticator)
   كيتستعمل فـ admin.html و admin-articles.html */
(function () {
  'use strict';

  var SESSION_KEY = 'mm_admin_session_v3';
  var BASE32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

  // النسخة القديمة كانت كتحفظ كلمة السر نفسها فالمتصفح: كنمسحوها
  try { sessionStorage.removeItem('mm_admin_pw_v2'); } catch (e) {}

  var AdminLogin = { SESSION_KEY: SESSION_KEY, twoFactor: false };
  window.AdminLogin = AdminLogin;

  function base32Encode(bytes) {
    var out = '', bits = 0, value = 0;
    for (var i = 0; i < bytes.length; i++) {
      value = (value << 8) | bytes[i];
      bits += 8;
      while (bits >= 5) {
        out += BASE32[(value >>> (bits - 5)) & 31];
        bits -= 5;
      }
    }
    if (bits > 0) out += BASE32[(value << (5 - bits)) & 31];
    return out;
  }

  function base32Decode(s) {
    var out = [], bits = 0, value = 0;
    for (var i = 0; i < s.length; i++) {
      value = (value << 5) | BASE32.indexOf(s[i]);
      bits += 5;
      if (bits >= 8) { out.push((value >>> (bits - 8)) & 255); bits -= 8; }
    }
    return new Uint8Array(out);
  }

  async function totp(secret, step) {
    var key = await crypto.subtle.importKey('raw', base32Decode(secret), { name: 'HMAC', hash: 'SHA-1' }, false, ['sign']);
    var msg = new Uint8Array(8);
    var n = step;
    for (var i = 7; i >= 0; i--) { msg[i] = n & 255; n = Math.floor(n / 256); }
    var h = new Uint8Array(await crypto.subtle.sign('HMAC', key, msg));
    var off = h[h.length - 1] & 15;
    var bin = ((h[off] & 127) << 24) | (h[off + 1] << 16) | (h[off + 2] << 8) | h[off + 3];
    return String(bin % 1000000).padStart(6, '0');
  }

  async function checkCode(secret, code) {
    var step = Math.floor(Date.now() / 30000);
    for (var d = -1; d <= 1; d++) {
      if (await totp(secret, step + d) === code) return true;
    }
    return false;
  }

  function newSecret() {
    var bytes = new Uint8Array(20);
    crypto.getRandomValues(bytes);
    return base32Encode(bytes);
  }

  function setupPanel(box) {
    var secret = newSecret();
    var grouped = secret.match(/.{1,4}/g).join(' ');
    var link = 'otpauth://totp/Mobaratmaroc:admin?secret=' + secret + '&issuer=Mobaratmaroc';
    box.innerHTML =
      '<details style="margin-top:16px;text-align:right;font-size:13px;color:var(--muted)">' +
      '<summary style="cursor:pointer">🔐 فعّل 2FA (كود من التيليفون)</summary>' +
      '<ol style="padding-inline-start:20px;line-height:1.9;margin:10px 0">' +
      '<li>نزّل <b>Google Authenticator</b> فالتيليفون.</li>' +
      '<li>فالتطبيق: <b>+</b> ← <b>Enter a setup key</b>. الاسم: <b>Mobaratmaroc</b>. المفتاح:</li>' +
      '</ol>' +
      '<div style="direction:ltr;text-align:center;font:600 15px monospace;letter-spacing:1px;background:var(--card-2);border:1px solid var(--border);border-radius:8px;padding:10px;color:var(--text);user-select:all" data-secret>' + grouped + '</div>' +
      '<p style="text-align:center;margin:8px 0"><button type="button" data-copy style="padding:6px 12px;cursor:pointer;background:var(--card-2);color:var(--text);border:1px solid var(--border);border-radius:8px">📋 نسخ المفتاح</button> ' +
      '<a href="' + link + '" style="color:#60a5fa">أو حلّو فالتطبيق مباشرة</a></p>' +
      '<ol start="3" style="padding-inline-start:20px;line-height:1.9;margin:6px 0">' +
      '<li>دخل الكود اللي بان فالتطبيق باش نتأكدو:</li></ol>' +
      '<p style="text-align:center;margin:6px 0"><input data-test type="text" inputmode="numeric" maxlength="6" placeholder="123456" style="width:120px;text-align:center;padding:6px;background:var(--bg);color:var(--text);border:1px solid var(--border);border-radius:8px"> ' +
      '<button type="button" data-check style="padding:6px 12px;cursor:pointer;background:var(--card-2);color:var(--text);border:1px solid var(--border);border-radius:8px">تأكد</button></p>' +
      '<p data-result style="text-align:center;margin:6px 0"></p>' +
      '<ol start="4" style="padding-inline-start:20px;line-height:1.9;margin:6px 0">' +
      '<li>فـ <b>Vercel</b> ← Settings ← Environment Variables: زيد <b dir="ltr">ADMIN_TOTP_SECRET</b> وحط فيه المفتاح.</li>' +
      '<li>دير <b>Redeploy</b>. من دابا، الدخول كيطلب كلمة السر + الكود.</li>' +
      '</ol>' +
      '<p style="margin:6px 0">⚠️ ما تعطي هاد المفتاح لحتى واحد. إلا ضاع ليك التيليفون، حيد ADMIN_TOTP_SECRET من Vercel ودير Redeploy.</p>' +
      '</details>';

    box.querySelector('[data-copy]').addEventListener('click', function () {
      var btn = this;
      navigator.clipboard.writeText(secret).then(function () { btn.textContent = '✅ تنسخ'; }, function () {});
    });
    box.querySelector('[data-check]').addEventListener('click', async function () {
      var code = box.querySelector('[data-test]').value.replace(/\s/g, '');
      var res = box.querySelector('[data-result]');
      var ok = /^\d{6}$/.test(code) && await checkCode(secret, code);
      res.textContent = ok ? '✅ مزيان! التطبيق مضبوط. دوز للخطوة 4.' : '❌ الكود ما تطابقش. تأكد بلي دخلتي المفتاح صحيح.';
      res.style.color = ok ? '#4ade80' : '#f87171';
    });
  }

  async function init() {
    var data = {};
    try {
      var r = await fetch('/api/publish?target=status', { cache: 'no-store' });
      data = await r.json();
    } catch (e) {}
    AdminLogin.twoFactor = !!data.twoFactor;
    document.querySelectorAll('[data-2fa-code]').forEach(function (n) { n.hidden = !AdminLogin.twoFactor; });
    var box = document.querySelector('[data-2fa-setup]');
    if (box && !AdminLogin.twoFactor && window.crypto && crypto.subtle) setupPanel(box);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  // للتجارب
  AdminLogin._totp = totp;
  AdminLogin._base32Encode = base32Encode;
})();
