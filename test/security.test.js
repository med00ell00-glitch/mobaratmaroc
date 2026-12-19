'use strict';

// تجارب الحماية: الرؤوس (headers) والمساعد المطفي
const test = require('node:test');
const assert = require('node:assert/strict');
const app = require('../server');

let server;
let base;

test.before(async () => {
  server = app.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  base = 'http://127.0.0.1:' + server.address().port;
});

test.after(() => new Promise((resolve) => server.close(resolve)));

test('public pages send security headers', async () => {
  const res = await fetch(base + '/');
  assert.match(res.headers.get('strict-transport-security') || '', /max-age=\d+/);
  assert.match(res.headers.get('content-security-policy') || '', /object-src 'none'/);
  assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
});

test('admin pages get a strict CSP and cannot be framed', async () => {
  for (const page of ['/admin.html', '/admin-articles.html']) {
    const res = await fetch(base + page);
    assert.equal(res.status, 200);
    const csp = res.headers.get('content-security-policy') || '';
    assert.match(csp, /connect-src 'self'/, page);
    assert.match(csp, /frame-ancestors 'none'/, page);
    assert.equal(res.headers.get('x-frame-options'), 'DENY');
    assert.equal(res.headers.get('cache-control'), 'no-store');
  }
});

test('chat endpoint is off unless CHAT_ENABLED=1', async () => {
  const prev = process.env.CHAT_ENABLED;
  delete process.env.CHAT_ENABLED;
  try {
    const res = await fetch(base + '/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: 'salam' })
    });
    assert.equal(res.status, 404);
  } finally {
    if (prev !== undefined) process.env.CHAT_ENABLED = prev;
  }
});

test('chat rejects requests from other websites', async () => {
  const prev = { on: process.env.CHAT_ENABLED, key: process.env.GEMINI_API_KEY };
  process.env.CHAT_ENABLED = '1';
  process.env.GEMINI_API_KEY = 'test-key-not-used';
  try {
    const res = await fetch(base + '/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: 'https://evil.example' },
      body: JSON.stringify({ message: 'salam' })
    });
    assert.equal(res.status, 403);
  } finally {
    if (prev.on === undefined) delete process.env.CHAT_ENABLED; else process.env.CHAT_ENABLED = prev.on;
    if (prev.key === undefined) delete process.env.GEMINI_API_KEY; else process.env.GEMINI_API_KEY = prev.key;
  }
});

test('chat refuses big bodies', async () => {
  const res = await fetch(base + '/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message: 'x'.repeat(100 * 1024) })
  });
  assert.equal(res.status, 413);
});

test('public pages are cached at the CDN, admin and API are not', async () => {
  for (const page of ['/', '/articles', '/villes', '/secteurs', '/cv', '/sitemap.xml']) {
    const res = await fetch(base + page);
    assert.equal(res.status, 200, page);
    assert.match(res.headers.get('vercel-cdn-cache-control') || '', /max-age=\d+/, page);
    assert.match(res.headers.get('cache-control') || '', /max-age=0/, page);
  }
  for (const page of ['/admin.html', '/admin-articles.html', '/api/publish?target=status']) {
    const res = await fetch(base + page);
    assert.equal(res.headers.get('vercel-cdn-cache-control'), null, page);
  }
});
