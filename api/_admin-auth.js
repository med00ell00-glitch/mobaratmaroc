'use strict';

// دخول لوحة الإدارة: كلمة السر + كود 2FA (Google Authenticator) + جلسة مؤقتة.
//
// ADMIN_PASSWORD     : كلمة السر (إجبارية)
// ADMIN_TOTP_SECRET  : المفتاح السري ديال 2FA بصيغة Base32 (اختياري).
//                      إلا كان موجود، الدخول كيطلب حتى الكود ديال 6 أرقام من التطبيق.
//
// من بعد الدخول، السيرفر كيعطي "جلسة" (token) صالحة 8 ساعات، والمتصفح كيخدم بيها
// بلاصة كلمة السر. ملي كتبدل كلمة السر أو المفتاح، جميع الجلسات القديمة كتبطل.

const crypto = require('crypto');
const rateLimit = require('./_rate-limit');

const SESSION_TTL_MS = 8 * 60 * 60 * 1000;
const TOTP_STEP_S = 30;
const TOTP_DIGITS = 6;
const TOTP_DRIFT_STEPS = 1; // كنقبلو الكود اللي قبل واللي من بعد (مشكل الساعة فالتيليفون)
const BASE32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

function cleanSecret(raw) {
  return String(raw || '').toUpperCase().replace(/[\s-]/g, '').replace(/=+$/, '');
}

function base32Decode(text) {
  const s = cleanSecret(text);
  if (!s || /[^A-Z2-7]/.test(s)) return null;
  let bits = 0;
  let value = 0;
  const out = [];
  for (const ch of s) {
    value = (value << 5) | BASE32.indexOf(ch);
    bits += 5;
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }
  return Buffer.from(out);
}

// المفتاح ديال 2FA: null = ما مفعّلش، false = موجود ولكن غالط
function totpKey() {
  const raw = process.env.ADMIN_TOTP_SECRET;
  if (!raw || !String(raw).trim()) return null;
  const key = base32Decode(raw);
  return key && key.length >= 10 ? key : false;
}

function hotp(key, counter) {
  const msg = Buffer.alloc(8);
  msg.writeBigUInt64BE(BigInt(counter));
  const h = crypto.createHmac('sha1', key).update(msg).digest();
  const off = h[h.length - 1] & 0x0f;
  const bin = ((h[off] & 0x7f) << 24) | (h[off + 1] << 16) | (h[off + 2] << 8) | h[off + 3];
  return String(bin % 10 ** TOTP_DIGITS).padStart(TOTP_DIGITS, '0');
}

function totpCode(key, timeMs) {
  return hotp(key, Math.floor(timeMs / 1000 / TOTP_STEP_S));
}

// كيرجع رقم الخطوة (step) إلا كان الكود صحيح، وإلا -1
function matchTotp(key, code, nowMs) {
  const c = String(code || '').replace(/\s/g, '');
  if (!/^\d{6}$/.test(c)) return -1;
  const step = Math.floor(nowMs / 1000 / TOTP_STEP_S);
  for (let d = -TOTP_DRIFT_STEPS; d <= TOTP_DRIFT_STEPS; d++) {
    const cand = hotp(key, step + d);
    if (crypto.timingSafeEqual(Buffer.from(cand), Buffer.from(c))) return step + d;
  }
  return -1;
}

function safeEqual(a, b) {
  const ha = crypto.createHash('sha256').update(String(a)).digest();
  const hb = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(ha, hb);
}

function sessionKey(password) {
  return crypto.createHash('sha256')
    .update('mm-admin-session|' + password + '|' + cleanSecret(process.env.ADMIN_TOTP_SECRET))
    .digest();
}

function signSession(password, expMs) {
  const payload = 'v1.' + expMs;
  const mac = crypto.createHmac('sha256', sessionKey(password)).update(payload).digest('base64url');
  return payload + '.' + mac;
}

function issueSession(password, nowMs) {
  return signSession(password, (nowMs || Date.now()) + SESSION_TTL_MS);
}

function verifySession(token, password, nowMs) {
  const m = /^v1\.(\d{10,16})\.([A-Za-z0-9_-]{43})$/.exec(String(token || ''));
  if (!m) return false;
  const exp = Number(m[1]);
  if (!(exp > (nowMs || Date.now()))) return false;
  return safeEqual(signSession(password, exp), token);
}

// الكود ما يتعاودش يتستعمل (إلا شي حد شافو من ورا كتافك)
async function codeAlreadyUsed(step) {
  const count = await rateLimit.increment('rl:totp-used:' + step, (TOTP_DRIFT_STEPS * 2 + 2) * TOTP_STEP_S * 1000);
  return count > 1;
}

// واش الطلب جاي بجلسة (ماشي بكلمة السر)
function hasSession(req) {
  return /^Bearer v1\./.test(String((req.headers && req.headers.authorization) || ''));
}

// النتيجة: { ok, session?, error? }
//  - Bearer v1.xxx  : جلسة
//  - Bearer <كلمة السر> + X-Admin-Code (إلا 2FA مفعّل) : دخول جديد، كيرجع session
async function authenticate(req, password, nowMs) {
  const now = nowMs || Date.now();
  const header = String((req.headers && req.headers.authorization) || '');
  const provided = header.startsWith('Bearer ') ? header.slice(7) : '';
  if (!provided) return { ok: false };

  if (hasSession(req)) {
    return { ok: verifySession(provided, password, now) };
  }

  if (!safeEqual(provided, password)) return { ok: false };

  const key = totpKey();
  if (key === false) return { ok: false, config: true };
  if (key) {
    const step = matchTotp(key, req.headers['x-admin-code'], now);
    if (step < 0) return { ok: false };
    if (await codeAlreadyUsed(step)) return { ok: false };
  }
  return { ok: true, session: issueSession(password, now) };
}

module.exports = {
  authenticate,
  hasSession,
  twoFactorEnabled: () => !!totpKey(),
  totpConfigBroken: () => totpKey() === false,
  // للتجارب
  totpCode,
  matchTotp,
  base32Decode,
  issueSession,
  verifySession
};
