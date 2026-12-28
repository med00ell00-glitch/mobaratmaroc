'use strict';

// الإشعارات و التطبيق (PWA)
const test = require('node:test');
const assert = require('node:assert/strict');
const push = require('../api/push');
const app = require('../server');

const { validSubscription, planMessages, subKey } = push._test;

const KEYS = {
  p256dh: 'BNcRdreALRFXTkOOUHK1EtK2wtaz5Ry4YfYCA_0QTpQtUbVlUls0VJXg7A8u-Ts1XbjhazAkj7I99e8QcYP7DkM',
  auth: 'tBHItJI5svbpez7KI4CCXg'
};

test('subscription validation accepts real push services only', () => {
  assert.ok(validSubscription({ endpoint: 'https://fcm.googleapis.com/fcm/send/abc', keys: KEYS }));
  assert.ok(validSubscription({ endpoint: 'https://web.push.apple.com/QH-abc', keys: KEYS }));
  assert.ok(validSubscription({ endpoint: 'https://updates.push.services.mozilla.com/wpush/v2/abc', keys: KEYS }));
  assert.ok(validSubscription({ endpoint: 'https://wns2-par02p.notify.windows.com/w/?token=abc', keys: KEYS }));
  assert.equal(validSubscription({ endpoint: 'https://storage.googleapis.com/x', keys: KEYS }), null);
  assert.equal(validSubscription({ endpoint: 'https://evil.example/x', keys: KEYS }), null);
  assert.equal(validSubscription({ endpoint: 'http://fcm.googleapis.com/x', keys: KEYS }), null);
  assert.equal(validSubscription({ endpoint: 'https://fcm.googleapis.com:8443/x', keys: KEYS }), null);
  assert.equal(validSubscription({ endpoint: 'https://fcm.googleapis.com/x', keys: { p256dh: 'x', auth: 'y' } }), null);
});

const NOW = Date.parse('2026-12-19T12:00:00Z');
const listed = [
  { job: { id: 'job-a', title: 'وزارة الصحة: توظيف 100 ممرض', ministry: 'وزارة الصحة', deadline: '2026-12-30' }, expired: false },
  { job: { id: 'job-b', title: 'المديرية العامة للأمن الوطني: مباراة', ministry: 'الأمن الوطني', deadline: '2026-12-21' }, expired: false },
  { job: { id: 'job-c', title: 'جماعة فاس: لائحة الناجحين', ministry: 'جماعة فاس' }, expired: false },
  { job: { id: 'job-old', title: 'قديمة', deadline: '2026-12-01' }, expired: true }
];
function sub(key, sectors, saved) {
  return { key, rec: { sub: { endpoint: 'https://fcm.googleapis.com/' + key, keys: KEYS }, sectors, saved } };
}

test('new jobs go to matching sectors, several become one summary', () => {
  const subs = [sub('all', [], []), sub('health', ['health'], []), sub('justice', ['justice'], [])];
  const plan = planMessages(listed, ['job-c'], subs, NOW, []);
  assert.deepEqual(plan.fresh.map((x) => x.job.id), ['job-a', 'job-b']);
  const forAll = plan.messages.filter((m) => m.key === 'all');
  assert.equal(forAll.length, 1);
  assert.match(forAll[0].payload.title, /2/);
  const forHealth = plan.messages.filter((m) => m.key === 'health');
  assert.equal(forHealth.length, 1);
  assert.equal(forHealth[0].payload.url, '/job/job-a');
  assert.equal(plan.messages.filter((m) => m.key === 'justice').length, 0);
});

test('saved jobs get a reminder two days before the deadline, once', () => {
  const subs = [sub('s1', ['justice'], ['job-b', 'job-a'])];
  const ids = listed.map((x) => x.job.id);
  const plan = planMessages(listed, ids, subs, NOW, []);
  assert.equal(plan.messages.length, 1);
  assert.equal(plan.messages[0].payload.url, '/job/job-b');
  assert.deepEqual(plan.newReminders, ['s1:job-b:2']);
  const again = planMessages(listed, ids, subs, NOW, plan.newReminders);
  assert.equal(again.messages.length, 0);
});

test('subscription keys are stable hashes', () => {
  assert.equal(subKey('x'), subKey('x'));
  assert.notEqual(subKey('x'), subKey('y'));
});

/* ---------- المسارات ---------- */
let server;
let base;
test.before(async () => {
  delete process.env.KV_REST_API_URL;
  delete process.env.UPSTASH_REDIS_REST_URL;
  server = app.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  base = 'http://127.0.0.1:' + server.address().port;
});
test.after(() => new Promise((resolve) => server.close(resolve)));

test('manifest, service worker and offline page are served', async () => {
  const m = await fetch(base + '/manifest.webmanifest');
  assert.equal(m.status, 200);
  const manifest = await m.json();
  assert.equal(manifest.display, 'standalone');
  assert.ok(manifest.icons.some((i) => i.sizes === '512x512' && i.purpose === 'maskable'));
  for (const icon of manifest.icons.concat(manifest.screenshots)) {
    const r = await fetch(base + icon.src);
    assert.equal(r.status, 200, icon.src);
  }
  const sw = await fetch(base + '/sw.js');
  assert.equal(sw.status, 200);
  assert.match(sw.headers.get('cache-control'), /no-cache/);
  assert.match(await sw.text(), /KILL_SWITCH = false/);
  const off = await fetch(base + '/offline');
  assert.equal(off.status, 200);
  assert.match(await off.text(), /noindex/);
});

test('public pages link the manifest and the app script', async () => {
  for (const p of ['/', '/articles', '/cv', '/about.html']) {
    const body = await (await fetch(base + p)).text();
    assert.match(body, /rel="manifest" href="\/manifest.webmanifest"/, p);
    assert.match(body, /<script src="\/app.js" defer><\/script>/, p);
  }
  const admin = await (await fetch(base + '/admin.html')).text();
  assert.doesNotMatch(admin, /app\.js/);
});

test('push API stays off without Redis', async () => {
  const r = await fetch(base + '/api/push?action=key');
  assert.equal(r.status, 503);
});

test('calendar reminder for an open job', async () => {
  const seo = require('../seo');
  const open = seo.listedJobs(seo.loadJobs(), Date.now()).find((x) => !x.expired && /^\d{4}-\d{2}-\d{2}$/.test(x.job.deadline || ''));
  if (!open) return;
  const r = await fetch(base + '/job/' + encodeURIComponent(open.job.id) + '/tadkir.ics');
  assert.equal(r.status, 200);
  assert.match(r.headers.get('content-type'), /text\/calendar/);
  const ics = await r.text();
  assert.match(ics, /BEGIN:VEVENT\r\n/);
  assert.match(ics, new RegExp('DTSTART;VALUE=DATE:' + open.job.deadline.replace(/-/g, '')));
  for (const line of ics.split('\r\n')) assert.ok(Buffer.byteLength(line) <= 75, 'line too long: ' + line);
});
