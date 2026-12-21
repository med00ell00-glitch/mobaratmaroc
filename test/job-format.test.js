'use strict';

const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const F = require('../public/job-format');
const { validateJobs } = require('../api/publish');

const jobs = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'jobs.json'), 'utf8'));

test('parseDeadlineText: date, time and note', () => {
  assert.deepStrictEqual(F.parseDeadlineText('الخميس 31 دجنبر 2026 على الساعة 16:30'),
    { deadline: '2026-12-31', deadlineTime: '16:30', deadlineNote: '' });
  assert.deepStrictEqual(F.parseDeadlineText('04 دجنبر 2026 - 16:30'),
    { deadline: '2026-12-04', deadlineTime: '16:30', deadlineNote: '' });
  assert.deepStrictEqual(F.parseDeadlineText('الإثنين 14 دجنبر 2026.'),
    { deadline: '2026-12-14', deadlineTime: '', deadlineNote: '' });
  // عدة تواريخ: أبعد تاريخ + النص كملاحظة
  assert.deepStrictEqual(F.parseDeadlineText('25 و31 دجنبر 2026 و7 يناير 2027'),
    { deadline: '2027-01-07', deadlineTime: '', deadlineNote: '25 و31 دجنبر 2026 و7 يناير 2027' });
  assert.deepStrictEqual(F.parseDeadlineText('حسب الإعلان الرسمي'),
    { deadline: '', deadlineTime: '', deadlineNote: 'حسب الإعلان الرسمي' });
});

test('normalizeJob takes the date from the note or the title', () => {
  const n = (o) => { const j = F.normalizeJob({ id: 'x', title: 'T', ...o }); return [j.deadline, j.deadlineTime, j.deadlineNote]; };
  assert.deepStrictEqual(n({ deadlineNote: '31 دجنبر 2026 - 16:30' }), ['2026-12-31', '16:30', undefined]);
  assert.deepStrictEqual(n({ deadlineNote: '25/12/2026' }), ['2026-12-25', undefined, undefined]);
  assert.deepStrictEqual(n({ deadlineNote: 'مباراة. آخر أجل للترشيح هو 30 دجنبر 2026' }), ['2026-12-30', undefined, undefined]);
  assert.deepStrictEqual(n({ title: 'مباراة. آخر أجل للترشيح هو 31 دجنبر 2026 و07 يناير 2027' }), ['2027-01-07', undefined, '31 دجنبر 2026 و07 يناير 2027']);
  assert.deepStrictEqual(n({ title: 'شفوي ليوم 27 دجنبر 2026' }), [undefined, undefined, undefined]);
  assert.deepStrictEqual(n({ deadlineNote: 'حسب الإعلان الرسمي' }), [undefined, undefined, 'حسب الإعلان الرسمي']);
});

test('formatDeadline', () => {
  assert.strictEqual(F.formatDeadline({ deadline: '2026-12-21', deadlineTime: '16:30' }), 'الإثنين 21 دجنبر 2026 على الساعة 16:30');
  assert.strictEqual(F.formatDeadline({ deadline: '2027-01-03' }), 'الأحد 3 يناير 2027');
  assert.strictEqual(F.formatDeadline({ deadline: '2026-12-21', deadlineNote: '17، 19 و21 دجنبر 2026' }), '17، 19 و21 دجنبر 2026');
  assert.strictEqual(F.formatDeadline({}), '');
});

test('normalizeJob merges legacy field names', () => {
  const j = F.normalizeJob({
    id: 'x', title: 'T', institution: 'Inst', ministry: 'Min',
    url: 'https://a', apply_url: 'https://a', form_url: 'https://f',
    req: 'short', description: 'longer text', location: 'Rabat', posts: '12',
    specializations: ['a'], pdf: 'https://p.pdf', image: '/uploads/202612/a.png',
    deadline: 'قبل 7 و 10 دجنبر 2026', has_pdf: 'false', custom: 1
  });
  assert.deepStrictEqual(j, {
    id: 'x', title: 'T', org: 'Inst', ministry: 'Min', city: 'Rabat', positions: 12,
    deadline: '2026-12-10', deadlineNote: 'قبل 7 و 10 دجنبر 2026',
    applyUrl: 'https://a', formUrl: 'https://f', details: 'longer text', specialties: ['a'],
    pdfs: [{ label: '', url: 'https://p.pdf' }], images: [{ label: '', url: '/uploads/202612/a.png' }],
    custom: 1
  });
});

test('normalizeJob: placeholder org falls back to ministry, old deadlineDate wins', () => {
  const j = F.normalizeJob({ id: 'x', title: 'T', org: 'الجهة المنظمة', ministry: 'وزارة العدل', deadline: '18 دجنبر 2026', deadlineDate: '2026-12-18' });
  assert.strictEqual(j.org, 'وزارة العدل');
  assert.strictEqual(j.deadline, '2026-12-18');
  assert.strictEqual(j.deadlineNote, undefined);
});

test('jobs.json is already normalized and valid', () => {
  assert.deepStrictEqual(F.normalizeJobs(jobs), jobs);
  for (const j of jobs) {
    for (const k of F.LEGACY_FIELDS) assert.ok(!(k in j), j.id + ' still has ' + k);
    if ('deadline' in j) assert.ok(F.isValidIso(j.deadline), j.id + ' deadline ' + j.deadline);
  }
  assert.strictEqual(validateJobs(jobs), '');
});
