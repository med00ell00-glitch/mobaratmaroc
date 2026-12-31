'use strict';

// الإجازة والماستر والدكتوراه: المعطيات، البحث، والصفحات
const test = require('node:test');
const assert = require('node:assert/strict');
const app = require('../server');
const F = require('../formations');
const C = require('../public/formations-core');

let server, base;
test.before(async () => {
  server = app.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  base = 'http://127.0.0.1:' + server.address().port;
});
test.after(() => new Promise((resolve) => server.close(resolve)));
const get = async (p) => { const res = await fetch(base + p); return { status: res.status, body: await res.text() }; };

test('Every programme is complete, clean and listed once', () => {
  const seen = new Set();
  for (const r of F.DATA.rows) {
    const [e, type, title, fields, , url, end] = r, where = JSON.stringify(r);
    assert.ok(F.DATA.est[e] && C.TYPES[type], where);
    assert.ok(title.length > 1 && title === title.trim() && !/[<>@|]|\s{2}|[\u202a-\u202e\ufffd]/.test(title), where);
    assert.ok(!/(^|\s)ة/.test(title), 'reversed Arabic: ' + where);
    assert.ok(fields.length && fields.every((f) => C.FIELDS[f]), where);
    assert.ok(!url || /^https:\/\/[^\s"<>]+$/.test(F.DATA.univ[F.DATA.est[e][0]].b + url), where);
    assert.ok(!end || (end >= 2026 && end < 2035), where);
    const key = [e, type, C.fold(title)].join('|');
    assert.ok(!seen.has(key), 'twice: ' + where);
    seen.add(key);
  }
  const used = new Set(F.ROWS.map((r) => r.u));
  F.DATA.univ.forEach((u, i) => {
    assert.ok(used.has(i) && /^[a-z0-9-]+$/.test(u.id) && u.src.length, u.id);
    u.src.concat(u.dl ? [[u.dl]] : []).forEach((s) => assert.match(s[0], /^https:\/\/\S+$/));
  });
  assert.equal(new Set(F.PATHS).size, F.PATHS.length);
});

test('Search understands both languages, spelling variants and filters', () => {
  const find = (q, o) => C.search(F.ROWS, Object.assign({ q }, o));
  assert.equal(find('').length, F.TOTAL);
  assert.equal(find('zzzzz').length, 0);
  assert.deepEqual(find('قانون الاعمال').map((r) => r.t), find('قانون الأعمال').map((r) => r.t));
  assert.equal(find('Économie').length, find('economie').length);
  assert.ok(find('معلوميات').some((r) => /informatique/i.test(r.t)), 'Arabic word finds French titles');
  for (const [ar, fr] of [['محاسبة', /comptab/i], ['تمريض', /infirmi/i], ['قانون خاص', /droit priv|القانون الخاص/i], ['المحاسبة والمالية', /comptab/i], ['هندسة مدنية', /g[ée]nie civil/i], ['الأمن السيبراني', /cyber|السيبراني/i]]) {
    assert.ok(find(ar).length, ar);
    assert.match(find(ar).slice(0, 3).map((r) => r.t).join(' | '), fr, ar);
  }
  assert.ok(find('علم النفس').length, 'short word after «و»');
  assert.ok(find('الطب').length && !find('الطب').some((r) => r.t === 'التوازنات الطبيعية للأراضي: قواعد الإعداد والتنمية المستدامة'), 'الطب is not الطبيعة');
  assert.ok(find('قا').length && find('قانون ال').length, 'results stay while typing');
  assert.ok(find('bachelor cybersécurité').some((r) => r.type === 13) && find('الباشلور').some((r) => r.type === 13), 'bachelor en technologie');
  assert.equal(find('constructor').length, 0);
  assert.ok(find('master droit fes').every((r) => r.d === 'm' && F.DATA.city[r.c][1] === 'Fès'));
  assert.ok(find('master droit fes').length > 3);
  assert.ok(find('doctora').length && find('doctora').every((r) => r.d === 'd'));
  assert.match(find('cybersécurité')[0].t, /cybers[ée]curit/i);
  const u = F.DATA.univ.findIndex((x) => x.id === 'cadi-ayyad');
  assert.ok(find('', { d: 'm', u }).every((r) => r.d === 'm' && r.u === u));
});

test('Every page opens in both languages, shows its source and all its programmes', async () => {
  for (const p of F.PATHS) for (const pre of ['', '/fr']) {
    const { status, body } = await get(pre + p);
    assert.equal(status, 200, pre + p);
    assert.equal(body.match(/<h1/g).length, 1, pre + p);
    assert.ok(!body.includes('undefined') && !body.includes('{{t:') && !body.includes('NaN'), pre + p);
    const i = F.DATA.univ.findIndex((u) => p.endsWith('/' + u.id));
    if (i >= 0) {
      assert.ok(body.includes(C.esc(F.DATA.univ[i].src[0][0])), 'source on ' + p);
      assert.equal((body.match(/class="fm-p"/g) || []).length, F.ROWS.filter((r) => r.u === i).length, p);
    }
  }
  for (const bad of ['x', 'constructor', '__proto__', 'toString']) assert.equal((await get('/formations/' + bad)).status, 404, bad);
  assert.ok((await get('/sitemap.xml')).body.includes('/fr/formations/master<'));
  assert.equal((await get('/formations-data.json')).status, 200);
});
