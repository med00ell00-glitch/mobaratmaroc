#!/usr/bin/env node
'use strict';

// روبو المباريات: كيخدم فالـ PC ديالك (فالمغرب، حيت emploi-public.ma ما كيتحلش من برا).
// كيشوف المباريات الجديدة فـ emploi-public.ma، كيجيب الصفحة و PDF الرسمي،
// وكيصيفطهم للموقع (/api/import) اللي كيقراهم بـ Gemini وكيزيدهم لـ jobs.json.
//
//   node robot.js            ➜ خدمة عادية (Task Scheduler كيشغلها كل ساعتين)
//   node robot.js --setup    ➜ كيصاوب config.json (رابط الموقع + مفتاح الروبو)
//   node robot.js --test     ➜ كيزيد غير آخر مباراة وحدة، باش تشوف واش كلشي خدام
//
// بلا حتى مكتبة: Node 20 ولا أحدث.

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const DIR = __dirname;
const CONFIG_FILE = path.join(DIR, 'config.json');
const SEEN_FILE = path.join(DIR, 'seen.json');
const LOG_FILE = path.join(DIR, 'robot.log');

const SOURCE = 'https://www.emploi-public.ma';
const LIST_PAGES = [
  SOURCE + '/ar/concours-liste',
  SOURCE + '/fr/concours-liste',
  SOURCE + '/ar',
  SOURCE + '/fr'
];
const DETAIL_RE = /(?:https?:\/\/(?:www\.)?emploi-public\.ma)?(\/(?:ar|fr)\/concours\/details\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})/gi;
const MAX_PER_RUN = 8;
const MAX_TRIES = 3;
const MAX_PDF_BYTES = 3 * 1024 * 1024;
const UA = 'MobaratmarocRobot/1.0 (+https://www.mobaratmaroc.com)';

/* ---------- أدوات ---------- */

function log(msg) {
  const line = new Date().toISOString().replace('T', ' ').slice(0, 19) + '  ' + msg;
  console.log(line);
  try {
    // كنخليو غير آخر ~200KB
    let old = '';
    try { old = fs.readFileSync(LOG_FILE, 'utf8'); } catch (e) {}
    if (old.length > 200000) old = old.slice(-150000);
    fs.writeFileSync(LOG_FILE, old + line + '\n');
  } catch (e) {}
}

function readJson(file, fallback) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { return fallback; }
}

function writeJson(file, value) {
  fs.writeFileSync(file, JSON.stringify(value, null, 2) + '\n');
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function get(url, asBuffer) {
  const res = await fetch(url, {
    headers: { 'User-Agent': UA, 'Accept-Language': 'ar,fr;q=0.8' },
    redirect: 'follow',
    signal: AbortSignal.timeout(30000)
  });
  if (!res.ok) throw new Error('HTTP ' + res.status + ' ' + url);
  return asBuffer ? Buffer.from(await res.arrayBuffer()) : res.text();
}

function decodeEntities(s) {
  return s
    .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (m, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (m, n) => String.fromCodePoint(parseInt(n, 16)));
}

// HTML ➜ نص مقروء
function htmlToText(html) {
  return decodeEntities(String(html)
    .replace(/<(script|style|noscript|svg|head)[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<(header|nav|footer)[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|li|tr|h\d|td|th|section)>/gi, '\n')
    .replace(/<[^>]+>/g, ' '))
    .replace(/[ \t\r\f\v]+/g, ' ')
    .replace(/ *\n[\s]*/g, '\n')
    .trim();
}

function detailLinks(html) {
  const out = [];
  let m;
  DETAIL_RE.lastIndex = 0;
  while ((m = DETAIL_RE.exec(html))) {
    const url = SOURCE + m[1];
    const id = m[1].split('/').pop().toLowerCase();
    if (!out.some((x) => x.id === id)) out.push({ id, url });
  }
  return out;
}

function pdfLinks(html, pageUrl) {
  const out = [];
  const re = /href\s*=\s*["']([^"']+)["']/gi;
  let m;
  while ((m = re.exec(html))) {
    const href = decodeEntities(m[1]);
    if (!/\.pdf(\?|#|$)|\/(download|telecharger|fichier|document|file)s?\//i.test(href)) continue;
    let abs;
    try { abs = new URL(href, pageUrl).href; } catch (e) { continue; }
    if (/^https?:/i.test(abs) && out.indexOf(abs) === -1) out.push(abs);
  }
  return out;
}

/* ---------- الإعدادات ---------- */

function setup(args) {
  const site = String(args[0] || '').trim().replace(/\/+$/, '');
  if (!/^https:\/\/[^\s/]+$/i.test(site)) {
    console.log('Rabt dyal site khasso ybda b https:// (mital: https://www.mobaratmaroc.com)');
    process.exit(1);
  }
  const old = readJson(CONFIG_FILE, {});
  const key = String(args[1] || '').trim() || old.key || crypto.randomBytes(24).toString('base64url');
  writeJson(CONFIG_FILE, { site, key });
  console.log('OK: config.json tsawb.');
  console.log('');
  console.log('IMPORT_ROBOT_KEY = ' + key);
  return key;
}

/* ---------- الموقع ديالنا ---------- */

async function api(cfg, body) {
  const res = await fetch(cfg.site + '/api/import', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Robot-Key': cfg.key },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(120000)
  });
  let data = {};
  try { data = await res.json(); } catch (e) {}
  if (!res.ok) {
    const err = new Error((data && data.error) || ('HTTP ' + res.status));
    err.status = res.status;
    throw err;
  }
  return data;
}

/* ---------- الخدمة ---------- */

async function findConcours() {
  const found = [];
  for (const url of LIST_PAGES) {
    try {
      const html = await get(url);
      const links = detailLinks(html);
      links.forEach((l) => { if (!found.some((f) => f.id === l.id)) found.push(l); });
      if (!links.length) {
        fs.writeFileSync(path.join(DIR, 'debug-list.html'), html);
      }
    } catch (e) {
      log('⚠️ ' + e.message);
    }
    if (found.length >= 10) break;
  }
  return found;
}

async function readConcours(item) {
  const html = await get(item.url);
  const text = htmlToText(html);
  const pdfs = pdfLinks(html, item.url);
  let pdf = '';
  let pdfUrl = '';
  for (const u of pdfs.slice(0, 3)) {
    try {
      const buf = await get(u, true);
      if (buf.slice(0, 4).toString('latin1') !== '%PDF') continue;
      pdfUrl = u;
      if (buf.length <= MAX_PDF_BYTES) pdf = buf.toString('base64');
      break;
    } catch (e) {
      log('   PDF ma t7elch: ' + u);
    }
  }
  return { text, pdf, pdfUrl };
}

async function run(testMode) {
  const cfg = readJson(CONFIG_FILE, null);
  if (!cfg || !cfg.site || !cfg.key) {
    log('❌ config.json na9es. 3awed chghel install-windows.bat');
    process.exit(1);
  }
  const seen = readJson(SEEN_FILE, null);
  const firstRun = !seen;
  const state = seen || { done: {}, tries: {} };

  let known;
  try {
    known = await api(cfg, { action: 'known' });
  } catch (e) {
    log('❌ Ma 9dertch nwsel l site (' + cfg.site + '): ' + e.message);
    process.exit(1);
  }
  const knownUrls = new Set((known.sourceUrls || []).map((u) => String(u).toLowerCase().replace(/\/+$/, '')));

  const list = await findConcours();
  if (!list.length) {
    log('❌ Ma l9it 7ta concours f emploi-public.ma. Sift lina robot/debug-list.html');
    process.exit(1);
  }
  log('L9it ' + list.length + ' concours f emploi-public.ma');

  let todo = list.filter((c) => !state.done[c.id] && !knownUrls.has(c.url.toLowerCase()));

  if (testMode) todo = todo.slice(0, 1);
  if (firstRun) {
    // أول مرة: اللي كاينين ديجا كيتحسبو قدام، ومن دابا غير الجداد كيتزادو
    // (فـ --test كنخليو غير وحدة باش تشوف النتيجة)
    const keep = testMode && todo[0] ? todo[0].id : '';
    list.forEach((c) => { if (c.id !== keep) state.done[c.id] = 'baseline'; });
    writeJson(SEEN_FILE, state);
    log('Awel merra: ' + list.length + ' concours t7sbo 9dam. Mn daba ghir l-jdad ghaytzadou.');
    if (!testMode) return;
  }
  todo = todo.slice(0, MAX_PER_RUN);
  if (!todo.length) { log('Walo jdid.'); return; }

  for (const c of todo) {
    log('➡️ ' + c.url);
    try {
      const data = await readConcours(c);
      const out = await api(cfg, {
        action: 'add',
        sourceUrl: c.url,
        text: data.text,
        pdf: data.pdf || undefined,
        pdfUrl: data.pdfUrl || undefined
      });
      if (out.added) log('   ✅ tzadet' + (out.draft ? ' (brouillon)' : '') + ': ' + out.title);
      else log('   ⏭️ ma tzadetch (' + out.skipped + ')');
      state.done[c.id] = new Date().toISOString().slice(0, 10);
      delete state.tries[c.id];
    } catch (e) {
      state.tries[c.id] = (state.tries[c.id] || 0) + 1;
      log('   ❌ ' + e.message + ' (mo7awala ' + state.tries[c.id] + '/' + MAX_TRIES + ')');
      if (state.tries[c.id] >= MAX_TRIES) state.done[c.id] = 'failed';
      if (e.status === 401 || e.status === 429) { writeJson(SEEN_FILE, state); break; }
    }
    writeJson(SEEN_FILE, state);
    await sleep(3000);
  }
}

if (require.main === module) {
  const args = process.argv.slice(2);
  if (args[0] === '--setup') {
    setup(args.slice(1));
  } else {
    run(args[0] === '--test').catch((e) => {
      log('❌ ' + (e && e.message));
      process.exit(1);
    });
  }
}

module.exports = { htmlToText, detailLinks, pdfLinks };
