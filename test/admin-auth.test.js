'use strict';

// تجارب الدخول: كلمة السر + 2FA (TOTP) + الجلسة
const test = require('node:test');
const assert = require('node:assert/strict');
const auth = require('../api/_admin-auth');

// RFC 6238: المفتاح "12345678901234567890" بصيغة Base32
const RFC_SECRET = 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ';

test('TOTP matches the RFC 6238 test vectors', () => {
  const key = auth.base32Decode(RFC_SECRET);
  assert.equal(auth.totpCode(key, 59 * 1000), '287082');
  assert.equal(auth.totpCode(key, 1111111109 * 1000), '081804');
  assert.equal(auth.totpCode(key, 2000000000 * 1000), '279037');
});

test('TOTP accepts one step of clock drift, not more', () => {
  const key = auth.base32Decode(RFC_SECRET);
  const now = 1111111109 * 1000;
  assert.ok(auth.matchTotp(key, auth.totpCode(key, now - 30000), now) >= 0);
  assert.ok(auth.matchTotp(key, auth.totpCode(key, now + 30000), now) >= 0);
  assert.equal(auth.matchTotp(key, auth.totpCode(key, now - 90000), now), -1);
  assert.equal(auth.matchTotp(key, 'abc', now), -1);
});

test('sessions expire and die when the password changes', () => {
  const now = Date.now();
  const token = auth.issueSession('pw-one', now);
  assert.ok(auth.verifySession(token, 'pw-one', now));
  assert.ok(!auth.verifySession(token, 'pw-two', now));
  assert.ok(!auth.verifySession(token, 'pw-one', now + 9 * 60 * 60 * 1000));
  assert.ok(!auth.verifySession(token.slice(0, -2) + (token.endsWith('AA') ? 'BB' : 'AA'), 'pw-one', now));
});

/* ---------- عبر السيرفر ---------- */

const app = require('../server');
let server;
let base;
const realFetch = globalThis.fetch;
const ENV_KEYS = ['ADMIN_PASSWORD', 'ADMIN_TOTP_SECRET', 'GITHUB_TOKEN', 'GITHUB_OWNER', 'GITHUB_REPO'];
const savedEnv = {};

test.before(async () => {
  for (const k of ENV_KEYS) savedEnv[k] = process.env[k];
  Object.assign(process.env, {
    ADMIN_PASSWORD: 'correct horse battery',
    GITHUB_TOKEN: 'x', GITHUB_OWNER: 'o', GITHUB_REPO: 'r'
  });
  // GitHub وهمي: ما كنخرجوش للأنترنيت
  globalThis.fetch = async (url, opts) => {
    if (String(url).startsWith('https://api.github.com/')) {
      return new Response(JSON.stringify({ sha: 'a'.repeat(40), content: Buffer.from('[]').toString('base64'), encoding: 'base64' }),
        { status: 200, headers: { 'Content-Type': 'application/json' } });
    }
    return realFetch(url, opts);
  };
  server = app.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  base = 'http://127.0.0.1:' + server.address().port;
});

test.after(() => new Promise((resolve) => {
  globalThis.fetch = realFetch;
  for (const k of ENV_KEYS) {
    if (savedEnv[k] === undefined) delete process.env[k]; else process.env[k] = savedEnv[k];
  }
  server.close(resolve);
}));

function call(headers) {
  return realFetch(base + '/api/publish', {
    headers: Object.assign({ 'X-Forwarded-For': '10.0.0.' + Math.floor(Math.random() * 250) }, headers)
  });
}

test('without 2FA: password gives a session that works on its own', async () => {
  delete process.env.ADMIN_TOTP_SECRET;
  const status = await (await realFetch(base + '/api/publish?target=status')).json();
  assert.equal(status.twoFactor, false);

  const bad = await call({ Authorization: 'Bearer nope' });
  assert.equal(bad.status, 401);

  const ok = await call({ Authorization: 'Bearer correct horse battery' });
  assert.equal(ok.status, 200);
  const session = ok.headers.get('x-admin-session');
  assert.match(session || '', /^v1\./);

  const again = await call({ Authorization: 'Bearer ' + session });
  assert.equal(again.status, 200);
});

test('with 2FA: password alone is refused, password + code works once', async () => {
  process.env.ADMIN_TOTP_SECRET = RFC_SECRET;
  try {
    const status = await (await realFetch(base + '/api/publish?target=status')).json();
    assert.equal(status.twoFactor, true);

    const noCode = await call({ Authorization: 'Bearer correct horse battery' });
    assert.equal(noCode.status, 401);

    const code = auth.totpCode(auth.base32Decode(RFC_SECRET), Date.now());
    const ok = await call({ Authorization: 'Bearer correct horse battery', 'X-Admin-Code': code });
    assert.equal(ok.status, 200);
    assert.match(ok.headers.get('x-admin-session') || '', /^v1\./);

    const replay = await call({ Authorization: 'Bearer correct horse battery', 'X-Admin-Code': code });
    assert.equal(replay.status, 401, 'the same code must not work twice');

    const wrongPw = await call({ Authorization: 'Bearer wrong', 'X-Admin-Code': code });
    assert.equal(wrongPw.status, 401);
  } finally {
    delete process.env.ADMIN_TOTP_SECRET;
  }
});

test('a broken ADMIN_TOTP_SECRET never lets anyone in', async () => {
  process.env.ADMIN_TOTP_SECRET = 'not base32 !!';
  try {
    const res = await call({ Authorization: 'Bearer correct horse battery' });
    assert.equal(res.status, 500);
    assert.equal(res.headers.get('x-admin-session'), null);
  } finally {
    delete process.env.ADMIN_TOTP_SECRET;
  }
});

test('many wrong passwords at the same moment cannot pass the limit', async () => {
  // Redis وهمي كيتعطل شوية بحال الحقيقي: هنا كيبان واش المحاولات كيتسابقو
  const store = new Map();
  const mocked = globalThis.fetch;
  process.env.KV_REST_API_URL = 'https://redis.test';
  process.env.KV_REST_API_TOKEN = 't';
  globalThis.fetch = async (url, opts) => {
    if (!String(url).startsWith('https://redis.test/')) return mocked(url, opts);
    await new Promise((resolve) => setTimeout(resolve, 30));
    const result = JSON.parse(opts.body).map(([cmd, key, value]) => {
      if (cmd === 'SET') { if (!store.has(key)) store.set(key, Number(value)); return { result: 'OK' }; }
      if (cmd === 'INCR') { store.set(key, (store.get(key) || 0) + 1); return { result: store.get(key) }; }
      if (cmd === 'DEL') { store.delete(key); return { result: 1 }; }
      return { result: store.has(key) ? String(store.get(key)) : null };
    });
    return new Response(JSON.stringify(result), { status: 200 });
  };
  try {
    const ip = { 'X-Forwarded-For': '203.0.113.77' };
    const tries = await Promise.all(Array.from({ length: 40 }, (_, i) =>
      call(Object.assign({ Authorization: 'Bearer guess-' + i }, ip))));
    assert.equal(tries.filter((r) => r.status === 401).length, 8);
    assert.equal(tries.filter((r) => r.status === 429).length, 32);
    // حتى كلمة السر الصحيحة كتتسنى من بعد الحد
    assert.equal((await call(Object.assign({ Authorization: 'Bearer correct horse battery' }, ip))).status, 429);
  } finally {
    globalThis.fetch = mocked;
    delete process.env.KV_REST_API_URL;
    delete process.env.KV_REST_API_TOKEN;
  }
});

test('a valid session is never counted as a failed attempt', async () => {
  const headers = { Authorization: 'Bearer ' + auth.issueSession('correct horse battery'), 'X-Forwarded-For': '203.0.113.78' };
  for (let i = 0; i < 12; i++) assert.equal((await call(headers)).status, 200);
});
