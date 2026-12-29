'use strict';

// التصنيف ديال الفلاتر (القطاع، المدينة، الدبلوم، النوع) اللي كيتستعمل فالصفحة الرئيسية
const test = require('node:test');
const assert = require('node:assert/strict');
const F = require('../public/job-facets');
const seo = require('../seo');

test('sectorOf picks the sector from org, category then title', () => {
  assert.equal(F.sectorOf({ org: 'وزارة العدل' }).key, 'justice');
  assert.equal(F.sectorOf({ org: 'المركز الاستشفائي الجامعي محمد السادس بوجدة' }).key, 'health');
  assert.equal(F.sectorOf({ org: 'المندوبية العامة لإدارة السجون وإعادة الإدماج' }).key, 'security');
  assert.equal(F.sectorOf({ org: 'جماعة ميسور - إقليم بولمان' }).key, 'interior');
  assert.equal(F.sectorOf({ org: 'شركة مراكش الجهة للرياضة', category: 'المؤسسات والمقاولات العمومية' }).key, 'enterprise');
  assert.equal(F.sectorOf({ org: 'بعثة الاتحاد الأوروبي بالمغرب', category: 'أخرى' }).key, 'other');
});

test('citiesOf matches whole city names only', () => {
  const keys = (job) => F.citiesOf(job).map((c) => c.key);
  assert.deepEqual(keys({ title: 'مباراة بمدينة فاس', org: 'جماعة' }), ['fes']);
  assert.deepEqual(keys({ title: 'إجراء الاختبار بالرباط وسلا' }), ['rabat', 'sale']);
  // "سلا" ماشي "السلام"
  assert.deepEqual(keys({ title: 'مؤسسة السلام للتنمية' }), []);
  assert.deepEqual(keys({ title: 'مباراة لتوظيف 90 محرر', org: 'وزارة العدل' }), ['national']);
  assert.equal(F.cityLabel('casa'), 'الدار البيضاء');
});

test('levelsOf reads diploma words and salary scales', () => {
  const keys = (job) => F.levelsOf(job).map((l) => l.key);
  assert.deepEqual(keys({ title: 'مسؤول (باك+5) وإطار (باك+3)' }), ['master', 'licence']);
  assert.deepEqual(keys({ title: 'مباراة لتوظيف محرر قضائي من الدرجة الرابعة - سلم 8' }), ['bac']);
  assert.deepEqual(keys({ title: 'مباراة لتوظيف تقني من الدرجة الثالثة - سلم 9' }), ['bac2']);
  assert.deepEqual(keys({ title: 'منتدب قضائي - سلم 11' }), ['master']);
  assert.deepEqual(keys({ title: 'منتدب قضائي - سلم 10' }), ['licence']);
  // متصرف من الدرجة الثانية خاصو ماستر، ماشي إجازة
  assert.deepEqual(keys({ title: 'متصرفان في المالية', details: 'متصرف من الدرجة الثانية (السلم 11)' }), ['master']);
  assert.deepEqual(keys({ title: 'مباراة لتوظيف 30 متصرفا' }), ['licence']);
  assert.deepEqual(keys({ title: 'أستاذ محاضر', details: 'شهادة الدكتوراه' }), ['doctorat']);
});

test('kindOf separates lists/results from recruitment', () => {
  assert.equal(F.kindOf({ title: 'وزارة العدل: اللوائح الأولية لمرشحي مباراة' }), 'results');
  assert.equal(F.kindOf({ title: 'النتائج النهائية لمباريات توظيف' }), 'results');
  assert.equal(F.kindOf({ title: 'مباراة لتوظيف 30 متصرفا' }), 'recruit');
});

test('publishedIso, positionsOf and daysLeft', () => {
  assert.equal(F.publishedIso({ date: '2026-12-12' }), '2026-12-12');
  assert.equal(F.publishedIso({ id: 'job-20261210-abcd' }), '2026-12-10');
  assert.equal(F.publishedIso({ id: 'x' }), '');
  assert.equal(F.positionsOf({ title: 'توظيف 67 منصبا في الأطر' }), 67);
  assert.equal(F.positionsOf({ positions: 12, title: 'x' }), 12);
  const now = Date.parse('2026-12-13T10:00:00Z');
  assert.equal(F.daysLeft('2026-12-13', now), 0);
  assert.equal(F.daysLeft('2026-12-20', now), 7);
  assert.equal(F.daysLeft('2026-12-12', now), -1);
  assert.equal(F.daysLeft('', now), null);
  assert.equal(F.daysLeftText(0), 'اليوم آخر يوم');
  assert.equal(F.daysLeftText(-3), 'انتهت');
});

test('home cards carry filter data for every listed job', () => {
  const html = seo.renderIndexCards(seo.loadJobs(), Date.now());
  const listed = seo.listedJobs(seo.loadJobs(), Date.now());
  assert.equal((html.match(/<article class="jc/g) || []).length, listed.length);
  listed.forEach((r) => assert.ok(html.includes('data-id="' + seo.esc(r.job.id) + '"'), 'missing card ' + r.job.id));
  assert.doesNotMatch(html, /data-sector=""/);
});

test('"عدة جهات" كتعطي وطنية، ماشي مدينة مذكورة وسط النص', () => {
  const details = 'جهة الداخلة وادي الذهب: لائحة الأطباء فقط.';
  for (const city of ['عدة جهات بالمملكة', 'جميع الجهات', 'عدة مدن بالمملكة']) {
    assert.deepEqual(F.citiesOf({ city, details }).map((c) => c.key), ['national']);
  }
  assert.ok(F.citiesOf({ city: 'عدة مدن (طنجة، آسفي)' }).some((c) => c.key === 'tanger'));
});
