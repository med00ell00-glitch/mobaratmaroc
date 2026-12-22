'use strict';

// إشعارات المباريات (Web Push)
//
// كيخدم بـ Upstash Redis (نفس القاعدة ديال _rate-limit.js):
//   KV_REST_API_URL + KV_REST_API_TOKEN  أو  UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN
// إلا ما كانتش القاعدة، الإشعارات كتبقى مطفية والموقع كيخدم عادي.
// مفاتيح VAPID كتصاوب أوتوماتيكيا وكتتحفظ فـ Redis (push:vapid)،
// ولا تقدر تحطهم بيدك فـ VAPID_PUBLIC_KEY و VAPID_PRIVATE_KEY.
//
// /api/push?action=key          GET  : المفتاح العمومي (للمتصفح)
// /api/push?action=subscribe    POST : {subscription, sectors[], saved[], lang, replaces?}
// /api/push?action=unsubscribe  POST : {endpoint}
// /api/push?action=tick         POST : كيشوف واش كاينة مباريات جديدة ولا تذكير بآخر أجل، وكيصيفط
//   (كيتعيط عليه المتصفح ديال الزوار مرة كل شوية، والسيرفر كيخدمو مرة وحدة كل 5 دقايق على الأكثر)

const crypto = require('crypto');
const webpush = require('web-push');
const seo = require('../seo');
const JobFacets = require('../public/job-facets');
const rateLimit = require('./_rate-limit');

const SECTOR_KEYS = ['justice', 'health', 'edu', 'security', 'finance', 'interior', 'enterprise', 'public', 'other'];
const PUSH_HOSTS = [/\.googleapis\.com$/, /\.mozilla\.com$/, /\.notify\.windows\.com$/, /\.push\.apple\.com$/, /^web\.push\.apple\.com$/];
const ID_RE = /^[A-Za-z0-9_-]{1,80}$/;
const MAX_SAVED = 100;
const MAX_NEW_PER_TICK = 6;
const TICK_EVERY_S = 300;
const REMIND_DAYS = [2, 0];
const SUB_LIMIT = { windowMs: 60 * 60 * 1000, max: 30 };
const SEND_BATCH = 25;
// حماية: شحال من اشتراك كنقبلو فالمجموع، وشحال من مرة كل نسخة من السيرفر كتسول Redis على tick
const MAX_SUBS = 200000;
const LOCAL_TICK_GAP_MS = 60 * 1000;
let lastLocalTick = 0;

/* ---------- Redis ---------- */

function redisConfig() {
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || '';
  const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || '';
  if (!url || !token) return null;
  return { url: url.replace(/\/+$/, ''), token };
}

async function redis(cfg, commands) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4000);
  try {
    const resp = await fetch(cfg.url + '/pipeline', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + cfg.token, 'Content-Type': 'application/json' },
      body: JSON.stringify(commands),
      signal: controller.signal
    });
    if (!resp.ok) throw new Error('Redis HTTP ' + resp.status);
    const data = await resp.json();
    return data.map((item) => {
      if (item && item.error) throw new Error('Redis: ' + item.error);
      return item && item.result;
    });
  } finally {
    clearTimeout(timer);
  }
}

/* ---------- مفاتيح VAPID ---------- */

let vapidCache = null;

async function vapidKeys(cfg) {
  if (process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY) {
    return { publicKey: process.env.VAPID_PUBLIC_KEY, privateKey: process.env.VAPID_PRIVATE_KEY };
  }
  if (vapidCache) return vapidCache;
  const fresh = webpush.generateVAPIDKeys();
  // SET NX: إلا كانو مفاتيح من قبل كنخليوهم (باش الاشتراكات القديمة تبقى خدامة)
  const res = await redis(cfg, [['SET', 'push:vapid', JSON.stringify(fresh), 'NX'], ['GET', 'push:vapid']]);
  vapidCache = JSON.parse(res[1]);
  return vapidCache;
}

/* ---------- مساعدات ---------- */

function subKey(endpoint) {
  return crypto.createHash('sha256').update(String(endpoint)).digest('hex').slice(0, 40);
}

function validSubscription(sub) {
  if (!sub || typeof sub !== 'object') return null;
  const endpoint = String(sub.endpoint || '');
  if (endpoint.length > 1000) return null;
  let url;
  try { url = new URL(endpoint); } catch (e) { return null; }
  if (url.protocol !== 'https:' || url.port) return null;
  if (!PUSH_HOSTS.some((re) => re.test(url.hostname))) return null;
  const keys = sub.keys || {};
  const p256dh = String(keys.p256dh || '');
  const auth = String(keys.auth || '');
  if (!/^[A-Za-z0-9_-]{60,120}=*$/.test(p256dh) || !/^[A-Za-z0-9_-]{10,40}=*$/.test(auth)) return null;
  return { endpoint, keys: { p256dh, auth } };
}

function cleanList(list, ok, max) {
  if (!Array.isArray(list)) return [];
  const out = [];
  for (const v of list) {
    const s = String(v);
    if (ok(s) && out.indexOf(s) === -1) out.push(s);
    if (out.length >= max) break;
  }
  return out;
}

function sameOrigin(req) {
  const origin = req.headers.origin;
  if (!origin) return true; // sendBeacon و service worker ما كيصيفطوش ديما Origin
  try {
    return new URL(origin).host === String(req.headers.host || '');
  } catch (e) {
    return false;
  }
}

function clientIp(req) {
  const fwd = req.headers['x-forwarded-for'];
  if (fwd) return String(fwd).split(',')[0].trim();
  return (req.socket && req.socket.remoteAddress) || 'unknown';
}

// الساعة فالمغرب (UTC+1)
function moroccoHour(nowTs) {
  return new Date(nowTs + 60 * 60 * 1000).getUTCHours();
}

function moroccoDay(nowTs) {
  return new Date(nowTs + 60 * 60 * 1000).toISOString().slice(0, 10);
}

function shortTitle(text, max) {
  const t = String(text || '').replace(/\s+/g, ' ').trim();
  return t.length > max ? t.slice(0, max - 1) + '…' : t;
}

/* ---------- الإرسال ---------- */

async function sendAll(cfg, keys, messages) {
  // messages: [{key, sub, payload}]
  webpush.setVapidDetails(process.env.SITE_URL || 'https://www.mobaratmaroc.com', keys.publicKey, keys.privateKey);
  let sent = 0;
  const dead = [];
  for (let i = 0; i < messages.length; i += SEND_BATCH) {
    const batch = messages.slice(i, i + SEND_BATCH);
    await Promise.all(batch.map(async (m) => {
      try {
        await webpush.sendNotification(m.sub, JSON.stringify(m.payload), { TTL: m.ttl || 12 * 3600, urgency: m.urgency || 'normal' });
        sent += 1;
      } catch (err) {
        if (err && (err.statusCode === 404 || err.statusCode === 410)) dead.push(m.key);
        else console.error('push: send failed', err && (err.statusCode || err.message));
      }
    }));
  }
  if (dead.length) await redis(cfg, [['HDEL', 'push:subs'].concat(dead)]);
  return { sent, removed: dead.length };
}

function parseSubs(flat) {
  // HGETALL كيرجع [key, value, key, value...]
  const subs = [];
  for (let i = 0; i + 1 < (flat || []).length; i += 2) {
    try {
      const rec = JSON.parse(flat[i + 1]);
      if (rec && rec.sub) subs.push({ key: flat[i], rec });
    } catch (e) { /* سطر خاسر */ }
  }
  return subs;
}

// كيقرر شنو يتصيفط: مباريات جديدة (حسب القطاع) + تذكير بآخر أجل للمحفوظة
function planMessages(listed, sentIds, subs, nowTs, remindedToday) {
  const sentSet = new Set(sentIds);
  const fresh = listed.filter((x) => !x.expired && !sentSet.has(x.job.id)).slice(0, MAX_NEW_PER_TICK);
  const freshInfo = fresh.map((x) => ({ job: x.job, sector: JobFacets.sectorOf(x.job).key }));
  const byId = new Map(listed.map((x) => [x.job.id, x.job]));
  const remindSet = new Set(remindedToday);
  const messages = [];
  const newReminders = [];

  for (const s of subs) {
    // العناوين الصغيرة بلغة المشترك. عنوان المباراة يبقى كما نشر
    const fr = s.rec.lang === 'fr';
    const T = (ar, french) => (fr ? french : ar);
    const jobUrl = (j) => (fr ? '/fr' : '') + '/job/' + encodeURIComponent(j.id);
    const extra = fr ? { lang: 'fr' } : {};
    const sectors = Array.isArray(s.rec.sectors) ? s.rec.sectors : [];
    const mine = freshInfo.filter((f) => !sectors.length || sectors.indexOf(f.sector) !== -1);
    if (mine.length === 1) {
      const j = mine[0].job;
      messages.push({ key: s.key, sub: s.rec.sub, payload: {
        title: JobFacets.kindOf(j) === 'results' ? T('📋 لائحة جديدة', '📋 Nouvelle liste') : T('🆕 مباراة جديدة', '🆕 Nouveau concours'),
        body: shortTitle(j.title, 140),
        url: jobUrl(j),
        tag: 'new-' + j.id,
        ...extra
      } });
    } else if (mine.length > 1) {
      messages.push({ key: s.key, sub: s.rec.sub, payload: {
        title: T('🆕 إعلانات جديدة: ' + mine.length, '🆕 ' + mine.length + ' nouvelles annonces'),
        body: mine.map((m) => '• ' + shortTitle(m.job.title, 60)).join('\n'),
        url: (fr ? '/fr' : '/') + '?source=push',
        tag: 'new-batch',
        ...extra
      } });
    }

    const saved = Array.isArray(s.rec.saved) ? s.rec.saved : [];
    for (const id of saved) {
      const j = byId.get(id);
      if (!j) continue;
      const d = JobFacets.daysLeft(j.deadline, nowTs);
      if (d === null || REMIND_DAYS.indexOf(d) === -1) continue;
      const mark = s.key + ':' + id + ':' + d;
      if (remindSet.has(mark)) continue;
      newReminders.push(mark);
      messages.push({ key: s.key, sub: s.rec.sub, urgency: 'high', ttl: 6 * 3600, payload: {
        title: d === 0 ? T('⏰ اليوم آخر أجل!', '⏰ Dernier jour pour postuler !') : T('⏳ بقي يومان على آخر أجل', '⏳ Plus que 2 jours pour postuler'),
        body: shortTitle(j.title, 140),
        url: jobUrl(j),
        tag: 'remind-' + id,
        ...extra
      } });
    }
  }
  return { fresh, messages, newReminders };
}

async function tick(cfg, nowTs) {
  // مرة وحدة كل 5 دقايق، كيفما كان عدد الزوار
  const lock = await redis(cfg, [['SET', 'push:tick', '1', 'NX', 'EX', String(TICK_EVERY_S)]]);
  if (lock[0] !== 'OK') return { skipped: 'recent' };

  const listed = seo.listedJobs(seo.loadJobs(), nowTs);
  const day = moroccoDay(nowTs);
  const remKey = 'push:reminded:' + day;
  const [seeded, sentIds, flat, reminded] = await redis(cfg, [
    ['GET', 'push:seeded'],
    ['SMEMBERS', 'push:sent'],
    ['HGETALL', 'push:subs'],
    ['SMEMBERS', remKey]
  ]);

  // أول مرة: المباريات اللي كاينة دابا ما كنصيفطوهاش (غير الجداد من دابا لقدام)
  if (!seeded) {
    const ids = listed.map((x) => x.job.id);
    const cmds = [['SET', 'push:seeded', '1']];
    if (ids.length) cmds.push(['SADD', 'push:sent'].concat(ids));
    await redis(cfg, cmds);
    return { seeded: ids.length };
  }

  // ما كنصيفطوش فالليل (من 22h حتى 8h بتوقيت المغرب): كيتسناو للصباح
  const hour = moroccoHour(nowTs);
  if (hour < 8 || hour >= 22) return { skipped: 'night' };

  const subs = parseSubs(flat);
  const plan = planMessages(listed, sentIds || [], subs, nowTs, reminded || []);
  const cmds = [];
  if (plan.fresh.length) cmds.push(['SADD', 'push:sent'].concat(plan.fresh.map((x) => x.job.id)));
  if (plan.newReminders.length) cmds.push(['SADD', remKey].concat(plan.newReminders), ['EXPIRE', remKey, String(3 * 86400)]);
  if (cmds.length) await redis(cfg, cmds);
  if (!plan.messages.length) return { fresh: plan.fresh.length, sent: 0 };

  const keys = await vapidKeys(cfg);
  const result = await sendAll(cfg, keys, plan.messages);
  return Object.assign({ fresh: plan.fresh.length }, result);
}

/* ---------- الواجهة ---------- */

async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const action = String((req.query && req.query.action) || '');
  const cfg = redisConfig();
  if (!cfg) return res.status(503).json({ enabled: false });

  try {
    if (action === 'key' && req.method === 'GET') {
      const keys = await vapidKeys(cfg);
      return res.json({ enabled: true, publicKey: keys.publicKey });
    }

    if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
    if (!sameOrigin(req)) return res.status(403).json({ error: 'Forbidden' });

    if (action === 'tick') {
      // إلا شي حد بقا يصيفط tick بزاف، ما كنخسروش الطلبات ديال Redis عليه
      const now = Date.now();
      if (now - lastLocalTick < LOCAL_TICK_GAP_MS) return res.json({ ok: true, skipped: 'recent' });
      lastLocalTick = now;
      const out = await tick(cfg, now);
      return res.json(Object.assign({ ok: true }, out));
    }

    const body = req.body && typeof req.body === 'object' ? req.body : {};

    if (action === 'subscribe') {
      const count = await rateLimit.increment('rl:push-sub:' + clientIp(req), SUB_LIMIT.windowMs);
      if (count > SUB_LIMIT.max) return res.status(429).json({ error: 'Too many requests' });
      const sub = validSubscription(body.subscription);
      if (!sub) return res.status(400).json({ error: 'Invalid subscription' });
      const key = subKey(sub.endpoint);
      let sectors = cleanList(body.sectors, (s) => SECTOR_KEYS.indexOf(s) !== -1, SECTOR_KEYS.length);
      let saved = cleanList(body.saved, (s) => ID_RE.test(s), MAX_SAVED);
      let lang = body.lang === 'fr' ? 'fr' : 'ar';
      const cmds = [];
      // المتصفح بدل الاشتراك: كنحتفظو بالاختيارات القديمة
      if (body.replaces && !body.sectors && !body.saved) {
        const oldKey = subKey(String(body.replaces));
        const old = await redis(cfg, [['HGET', 'push:subs', oldKey]]);
        try {
          const rec = JSON.parse(old[0] || 'null');
          if (rec) { sectors = rec.sectors || []; saved = rec.saved || []; lang = rec.lang === 'fr' ? 'fr' : 'ar'; }
        } catch (e) { /* لا شيء */ }
        cmds.push(['HDEL', 'push:subs', oldKey]);
      }
      const [total, exists] = await redis(cfg, [['HLEN', 'push:subs'], ['HEXISTS', 'push:subs', key]]);
      if (!exists && Number(total) >= MAX_SUBS) return res.status(503).json({ error: 'Full' });
      const rec = { sub, sectors, saved, lang, at: new Date().toISOString().slice(0, 10) };
      cmds.push(['HSET', 'push:subs', key, JSON.stringify(rec)]);
      await redis(cfg, cmds);
      return res.json({ ok: true });
    }

    if (action === 'unsubscribe') {
      const endpoint = String(body.endpoint || '');
      if (!endpoint || endpoint.length > 1000) return res.status(400).json({ error: 'Invalid' });
      const count = await rateLimit.increment('rl:push-sub:' + clientIp(req), SUB_LIMIT.windowMs);
      if (count > SUB_LIMIT.max) return res.status(429).json({ error: 'Too many requests' });
      await redis(cfg, [['HDEL', 'push:subs', subKey(endpoint)]]);
      return res.json({ ok: true });
    }

    return res.status(404).json({ error: 'Not found' });
  } catch (err) {
    console.error('push:', err && err.message);
    return res.status(500).json({ error: 'Server error' });
  }
}

module.exports = handler;
module.exports._test = { validSubscription, planMessages, subKey };
