'use strict';

// عدّاد مشترك لتحديد عدد الطلبات (rate limit).
// كيستعمل Upstash Redis (اللي كيعوض Vercel KV فـ Vercel Marketplace) عبر REST API،
// باش العدّاد يكون مشترك بين جميع نسخ السيرفر (serverless instances).
// المتغيرات (كيزيدهم Vercel أوتوماتيكيا ملي كتربط قاعدة Upstash بالمشروع):
//   KV_REST_API_URL + KV_REST_API_TOKEN
//   أو UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN
// إلا ما كانوش، أو Redis ما جاوبش، كنرجعو للذاكرة المحلية (بحال قبل).

const net = require('net');

const REQUEST_TIMEOUT_MS = 1500;
const MAX_MEMORY_KEYS = 5000;

const memory = new Map();
let warnedMissing = false;

function redisConfig() {
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || '';
  const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || '';
  if (!url || !token) {
    if (!warnedMissing) {
      warnedMissing = true;
      console.warn('rate-limit: no shared Redis configured, using per-instance memory');
    }
    return null;
  }
  return { url: url.replace(/\/+$/, ''), token };
}

async function redisPipeline(cfg, commands) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const resp = await fetch(cfg.url + '/pipeline', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + cfg.token, 'Content-Type': 'application/json' },
      body: JSON.stringify(commands),
      signal: controller.signal
    });
    if (!resp.ok) throw new Error('Redis HTTP ' + resp.status);
    const data = await resp.json();
    if (!Array.isArray(data)) throw new Error('Redis: unexpected response');
    for (const item of data) {
      if (item && item.error) throw new Error('Redis: ' + item.error);
    }
    return data.map((item) => item && item.result);
  } finally {
    clearTimeout(timer);
  }
}

/* ---------- الذاكرة المحلية (احتياط) ---------- */

function memoryGet(key) {
  const entry = memory.get(key);
  if (!entry) return 0;
  if (entry.resetAt <= Date.now()) {
    memory.delete(key);
    return 0;
  }
  return entry.count;
}

function memoryIncr(key, windowMs) {
  const now = Date.now();
  if (memory.size > MAX_MEMORY_KEYS) {
    for (const [k, v] of memory) {
      if (v.resetAt <= now) memory.delete(k);
    }
  }
  const entry = memory.get(key);
  if (!entry || entry.resetAt <= now) {
    memory.set(key, { count: 1, resetAt: now + windowMs });
    return 1;
  }
  entry.count += 1;
  return entry.count;
}

/* ---------- الواجهة ---------- */

// كيزيد العدّاد بواحد وكيرجع القيمة الجديدة. النافذة كتبدا مع أول طلب.
async function increment(key, windowMs) {
  const cfg = redisConfig();
  if (cfg) {
    try {
      const results = await redisPipeline(cfg, [
        ['SET', key, '0', 'NX', 'PX', String(windowMs)],
        ['INCR', key]
      ]);
      return Number(results[1]) || 0;
    } catch (err) {
      console.error('rate-limit: Redis increment failed, using memory:', err.message);
    }
  }
  return memoryIncr(key, windowMs);
}

// كيرجع القيمة الحالية بلا ما يزيد.
async function get(key) {
  const cfg = redisConfig();
  if (cfg) {
    try {
      const results = await redisPipeline(cfg, [['GET', key]]);
      return Number(results[0]) || 0;
    } catch (err) {
      console.error('rate-limit: Redis get failed, using memory:', err.message);
    }
  }
  return memoryGet(key);
}

async function reset(key) {
  memory.delete(key);
  const cfg = redisConfig();
  if (!cfg) return;
  try {
    await redisPipeline(cfg, [['DEL', key]]);
  } catch (err) {
    console.error('rate-limit: Redis reset failed:', err.message);
  }
}

// عنوان الزائر. Vercel هو اللي كيكتب x-forwarded-for، الزائر ما يقدرش يزورو.
// فـ IPv6 كل واحد عندو ملايير ديال العناوين (/64): كنحسبوهم زائر واحد، وإلا الحد ما عندو معنى.
function clientIp(req) {
  const forwarded = req.headers && req.headers['x-forwarded-for'];
  const ip = forwarded ? String(forwarded).split(',')[0].trim() : ((req.socket && req.socket.remoteAddress) || '');
  if (!net.isIPv6(ip)) return ip || 'unknown';
  const mapped = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/i.exec(ip);
  if (mapped) return mapped[1];
  const [head, tail] = ip.toLowerCase().split('%')[0].split('::');
  const left = head ? head.split(':') : [];
  if (tail !== undefined) {
    const right = tail ? tail.split(':') : [];
    const width = right.length + (tail.includes('.') ? 1 : 0); // IPv4 فالآخر كيحسب بجوج
    while (left.length + width < 8) left.push('0');
    left.push(...right);
  }
  return left.slice(0, 4).map((part) => parseInt(part, 16).toString(16)).join(':') + '::/64';
}

module.exports = { increment, get, reset, clientIp };
