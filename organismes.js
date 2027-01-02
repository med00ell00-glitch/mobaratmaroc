'use strict';

// صفحة لكل مؤسسة: /organisme/<slug>، والصفحة الجامعة /organismes.
// تجمع وحدها مباريات المؤسسة ولوائحها ومواعيدها ونماذج امتحاناتها. البيانات في organismes-data.js
const { GROUPS, LIST } = require('./organismes-data');
const seo = require('./seo');
const JobFacets = require('./public/job-facets');
const JobFormat = require('./public/job-format');
const ConcoursFr = require('./concours-fr');
const PAPERS = require('./namadij-data');
const { T, esc } = seo;
const { norm } = JobFacets;

const ROOT = '/organismes';
const pathOf = (o) => '/organisme/' + o.slug;
const nameOf = (o) => T(o.ar, o.fr);
const SECTOR = {};
JobFacets.SECTORS.forEach((s) => { SECTOR[s.key] = s; });
const find = (slug) => LIST.find((o) => o.slug === slug) || null;

// بداية الاسم، مع نهاية كلمة بعدها: "جماعة مراكش" لا تصدق على "جماعة مراكشية"
const starts = (text, name) => text.startsWith(name) && !/[\u0621-\u064aa-z0-9]/.test(text.charAt(name.length));
LIST.forEach((o) => { o.keys = o.org.map((x) => norm(x)); });
const GENERIC_ORG = norm('جماعات ترابية');

// المؤسسات التي يخصها الإعلان: صاحبة المباراة أولا، ثم المشاركة في إعلان مشترك
function forJob(job) {
  const org = norm(job.org).trim();
  const text = org === GENERIC_ORG ? norm(job.title).trim() : org;
  const own = LIST.filter((o) => o.keys.some((k) => starts(text, k)));
  return own.concat(LIST.filter((o) => !own.includes(o) && o.joint && o.joint[job.id]));
}
const isOwner = (o, job) => !(o.joint && o.joint[job.id]);
// في الإعلان المشترك لكل مؤسسة أجلها ومناصبها: لا نعرض لها أجل غيرها
function jobFor(o, job) {
  if (isOwner(o, job)) return job;
  const [deadline, positions, examDate] = o.joint[job.id];
  return Object.assign({}, job, { deadline, positions, examDate: examDate || '', slots: undefined, deadlineNote: '', joint: true });
}

// إعلان لا تظهر له صفحة مؤسسة عن قصد: ليس مؤسسة
const NOT_ORG_RE = /^الميزانيه العامه/;
const needsPage = (job) => !NOT_ORG_RE.test(norm(job.org)) && !!String(job.org || '').trim();

const papersOf = (o) => (o.exams ? PAPERS.filter((x) => o.exams.some((e) => x.id.startsWith(e))).sort((a, b) => (a.date < b.date ? 1 : -1)) : []);
// الأكثر تحديدا أولا: ورقة مديرية جهوية تذهب إلى صفحة المديرية، لا إلى الوزارة
const reach = (o, x) => Math.max(0, ...(o.exams || []).filter((e) => x.id.startsWith(e)).map((e) => e.length));
const forPaper = (x) => LIST.filter((o) => reach(o, x)).sort((a, b) => reach(b, x) - reach(a, x))[0] || null;

// إعلان بعدة آجال: الأجل القادم، لا آخرها
const nextDeadline = (job, now) => (Array.isArray(job.slots) && job.slots.map((s) => s.deadline).filter((d) => JobFacets.daysLeft(d, now) >= 0).sort()[0]) || job.deadline;

// "من 12 إلى 15 يناير": فترة، نعرض نهايتها وحدها
const isRange = (job) => /(?:^|[\s:])من\s.*\d.*(?:إلى|الى)\s/.test(String(job.examDate || ''));
// examDate قد يحمل موعدا ليس اختبارا: إيداع الملفات، صدور النتائج، الحضور بالوثائق
const isExamDate = (job) => !/^\s*(?:صدرت|إيداع|الحضور مع)/.test(String(job.examDate || ''));

// كل إعلانات المؤسسة، حتى القديمة التي خرجت من الرئيسية: الصفحة أرشيفها
function collect(o, now) {
  const rows = seo.loadJobs().filter((j) => forJob(j).includes(o)).map((j) => jobFor(o, j)).map((job) => ({
    job, expired: seo.expiryInfo(job, now).expired, results: JobFacets.kindOf(job) === 'results', next: nextDeadline(job, now), exam: isExamDate(job) ? seo.examTs(job) : null
  }));
  const today = Math.floor(now / 86400000) * 86400000;
  const byDeadline = (a, b) => String(a.next || '9').localeCompare(String(b.next || '9'));
  const open = rows.filter((r) => !r.expired && !r.results).sort(byDeadline);
  const lists = rows.filter((r) => r.results);
  const closed = rows.filter((r) => r.expired && !r.results).sort((a, b) => byDeadline(b, a));
  const papers = papersOf(o);
  return { rows, open, lists, closed, papers, today };
}

// صفحة بإعلان واحد تشبه صفحة الإعلان نفسها: تبقى للزوار خارج Google حتى يصبح فيها عنصران
const MIN_ITEMS_TO_INDEX = 2;
const indexable = (o, now) => {
  const c = collect(o, now || Date.now());
  return c.rows.filter((r) => isOwner(o, r.job) && !seo.isThin(r.job)).length + c.papers.length >= MIN_ITEMS_TO_INDEX;
};

/* ---------- أجزاء الصفحة ---------- */

const day = (iso) => JobFormat.formatDate(iso, T('ar', 'fr'));
const isoOf = (ts) => new Date(ts).toISOString().slice(0, 10);
const href = (j) => '/job/' + esc(encodeURIComponent(j.id));

// بالفرنسية: سطر مفهوم يلخص الإعلان، والعنوان العربي تحته
function frLine(j, now) {
  const internal = ConcoursFr.isInternal(j);
  const open = JobFacets.openPositions(j, now) || JobFacets.positionsOf(j);
  if (j.joint) return 'Annonce commune : ' + open + (open > 1 ? ' postes' : ' poste') + ' pour cet organisme';
  let roles = ConcoursFr.rolesFr(j).filter((x) => !(internal && x === 'cadres')).join(', ');
  if (open === 1) roles = roles.replace(/s(?=,|$)/g, '');
  const posts = open ? (ConcoursFr.isMoreThan(j) ? 'plus de ' : '') + open + (open > 1 ? ' postes' : ' poste') : '';
  const total = JobFacets.positionsOf(j);
  const note = open && open < total ? ' encore ouverts sur ' + total : '';
  const line = posts && roles ? posts + note + ' : ' + roles : posts + note || roles;
  return line ? line.charAt(0).toUpperCase() + line.slice(1) + (internal ? ' (réservé aux fonctionnaires)' : '') : '';
}

function item(r, now, kind) {
  const j = r.job, fr = T('', frLine(j, now));
  const left = JobFacets.daysLeft(r.next, now);
  const meta = [];
  let pill = '';
  if (j.joint && !fr) meta.push('إعلان مشترك، نصيب هذه المؤسسة: ' + seo.countWord(j.positions, 'منصب واحد', 'منصبان', 'مناصب', 'منصبا'));
  if (kind === 'open') {
    if (left !== null) {
      pill = '<span class="og-pill' + (left <= 3 ? ' hot' : left <= 7 ? ' warm' : '') + '">' + esc(JobFacets.daysLeftText(left, T('ar', 'fr'))) + '</span>';
      const many = r.next !== j.deadline;
      meta.push((many ? T('أقرب أجل: ', 'Première date limite : ') : T('آخر أجل: ', 'Date limite : ')) + day(r.next));
      if (many) meta.push(T('آخر أجل: ', 'Dernière : ') + day(j.deadline));
    } else meta.push(T('آخر أجل: انظر الإعلان', 'Date limite : voir l’annonce'));
  }
  if (r.exam !== null && r.exam >= Math.floor(now / 86400000) * 86400000) meta.push((isRange(j) ? T('الاختبارات إلى غاية: ', 'Épreuves jusqu’au ') : T('الاختبار: ', 'Épreuve : ')) + day(isoOf(r.exam)));
  else if (kind === 'closed' && JobFormat.isValidIso(j.deadline)) meta.push(T('انتهى الترشيح: ', 'Clos le ') + day(j.deadline));
  const pub = JobFacets.publishedIso(j);
  if (kind === 'lists' && pub) meta.push(T('نشر في ', 'Publié le ') + day(pub));
  return '<li><a class="og-i og-' + kind + '" href="' + href(j) + '">' +
    (fr ? '<b>' + esc(fr) + '</b><span class="og-ar" lang="ar" dir="rtl">' + esc(j.title) + '</span>' : '<b' + seo.langAttr(j.title) + '>' + esc(j.title) + '</b>') +
    '<span class="og-m">' + pill + meta.map((m) => '<span>' + esc(m) + '</span>').join('') + '</span></a></li>';
}
const list = (rows, now, kind) => '<ul class="og-l">' + rows.map((r) => item(r, now, kind)).join('') + '</ul>';

// المواعيد المقبلة مجمعة حسب اليوم: آخر أجل للترشيح، وأيام الاختبارات
function agenda(c, now) {
  const days = {};
  const add = (iso, type, r) => {
    if (!iso || Date.parse(iso + 'T00:00:00Z') < c.today) return;
    const d = days[iso] = days[iso] || { end: [], exam: [], until: [] };
    if (!d[type].includes(r)) d[type].push(r);
  };
  c.rows.forEach((r) => {
    if (!r.results) {
      if (Array.isArray(r.job.slots)) r.job.slots.forEach((s) => add(s.deadline, 'end', r));
      else if (JobFormat.isValidIso(r.job.deadline)) add(r.job.deadline, 'end', r);
    }
    const range = isRange(r.job);
    if (r.exam !== null) JobFormat.parseArabicDates(r.job.examDate).forEach((iso) => { if (!range || Date.parse(iso + 'T00:00:00Z') === r.exam) add(iso, range ? 'until' : 'exam', r); });
  });
  const LABEL = { end: T('آخر أجل للترشيح', 'Date limite de candidature'), exam: T('موعد الاختبار', 'Jour de l’épreuve'), until: T('نهاية فترة الاختبارات', 'Fin de la période des épreuves') };
  return Object.keys(days).sort().slice(0, 6).map((iso) => {
    const [n, ...rest] = day(iso).split(' ');
    return '<li><time datetime="' + iso + '"><b>' + esc(n) + '</b><small>' + esc(rest.slice(0, -1).join(' ')) + '</small></time><div>' +
      ['end', 'until', 'exam'].filter((k) => days[iso][k].length).map((k) => '<p><em class="og-k ' + k + '">' + LABEL[k] + '</em>' +
        days[iso][k].map((r) => '<a href="' + href(r.job) + '"' + (T('', frLine(r.job, now)) ? '>' + esc(frLine(r.job, now)) : seo.langAttr(r.job.title) + '>' + esc(r.job.title)) + '</a>').join('') + '</p>').join('') + '</div></li>';
  }).join('');
}

const count = (n, one, two, few, many, fr1, frN) => T(seo.countWord(n, one, two, few, many), n + ' ' + (n > 1 ? frN : fr1));
const nOpen = (n) => count(n, 'مباراة واحدة مفتوحة', 'مباراتان مفتوحتان', 'مباريات مفتوحة', 'مباراة مفتوحة', 'concours ouvert', 'concours ouverts');
const nPapers = (n) => count(n, 'نموذج واحد', 'نموذجان', 'نماذج', 'نموذجا', 'sujet', 'sujets');
const nLists = (n) => count(n, 'إعلان واحد', 'إعلانان', 'إعلانات', 'إعلانا', 'annonce', 'annonces');

const badge = (o) => '<span class="og-b s-' + o.s + (o.sig ? ' sig' : '') + '" aria-hidden="true">' + (o.sig ? '<i style="--n:' + Math.max(3, o.sig.length) + '">' + o.sig + '</i>' : SECTOR[o.s].icon) + '</span>';

const PAPER_MAX = 8;
function render(o, base, nowTs) {
  const now = nowTs || Date.now();
  const year = new Date(now).getUTCFullYear();
  const c = collect(o, now), name = nameOf(o);
  const url = base + pathOf(o), sector = seo.LANDING_SECTORS.find((s) => s.key === o.s);
  const group = GROUPS.find((g) => g[0] === o.g);
  const heading = T('مباريات ', 'Concours ') + name + ' ' + year;
  const has = [c.open.length && !c.lists.length && c.papers.length && T('المباريات المفتوحة', 'concours ouverts'), c.lists.length && T('اللوائح والنتائج', 'listes et résultats'), c.papers.length && T('نماذج الامتحانات', 'sujets d’examens')].filter(Boolean);
  const title = heading + (has.length ? T(': ', ' : ') + has.join(T(' و', ', ')) : T(': الشروط وآخر أجل', ' : conditions et dates'));
  const next = c.open.find((r) => JobFormat.isValidIso(r.next));
  const parts = [
    c.open.length ? nOpen(c.open.length) + (next ? T('، أقرب أجل ', ', première date limite le ') + day(next.next) : '') : T('آخر مباريات التوظيف', 'derniers concours de recrutement'),
    c.lists.length ? T('لوائح المدعوين والنتائج', 'listes des convoqués et résultats') : '',
    c.papers.length ? T('نماذج امتحانات سابقة', 'sujets des années passées') : ''
  ].filter(Boolean);
  const lead = heading + T(': ', ' : ') + parts.join(T('، ', ', ')) + '.';
  const tail = T(' مع الشروط والوثائق ومواعيد الاختبارات.', ' Conditions, documents et dates des épreuves.');
  const description = lead.length + tail.length <= 160 ? lead + tail : lead;

  const dates = agenda(c, now);
  const sections = [
    ['ouverts', '✅', T('المباريات المفتوحة', 'Concours ouverts'), c.open.length,
      c.open.length ? list(c.open, now, 'open') : '<p class="lp-intro">' + T('لا توجد حاليا مباراة مفتوحة للترشيح في هذه المؤسسة. ستظهر هنا فور نشرها في الموقع.', 'Aucun concours ouvert pour le moment dans cet organisme. Les nouvelles annonces s’afficheront ici dès leur publication sur le site.') + '</p>'],
    ['dates', '📅', T('المواعيد المقبلة', 'Prochaines dates'), 0, dates && '<ol class="og-ag">' + dates + '</ol>'],
    ['listes', '📋', T('اللوائح والنتائج', 'Listes et résultats'), c.lists.length, c.lists.length && list(c.lists, now, 'lists')],
    ['sujets', '📝', T('نماذج امتحانات سابقة', 'Sujets des années passées'), c.papers.length, c.papers.length && '<ul class="og-l og-p">' +
      c.papers.slice(0, PAPER_MAX).map((x) => '<li><a class="og-i" href="/namadij/' + x.id + '"><i class="og-y">' + x.date.slice(0, 4) + '</i><span><b>' + esc(T(x.t[0], x.t[1])) + '</b><small>' + esc(T(x.sp[0], x.sp[1])) + '</small></span></a></li>').join('') + '</ul>' +
      (c.papers.length > PAPER_MAX ? '<details class="og-more"><summary>' + T('عرض باقي النماذج', 'Voir les autres sujets') + ' (' + (c.papers.length - PAPER_MAX) + ')</summary><ul class="og-l og-p">' +
        c.papers.slice(PAPER_MAX).map((x) => '<li><a class="og-i" href="/namadij/' + x.id + '"><i class="og-y">' + x.date.slice(0, 4) + '</i><span><b>' + esc(T(x.t[0], x.t[1])) + '</b><small>' + esc(T(x.sp[0], x.sp[1])) + '</small></span></a></li>').join('') + '</ul></details>' : '')],
    ['clos', '🗂️', T('مباريات انتهى ترشيحها', 'Candidatures closes'), c.closed.length, c.closed.length && list(c.closed, now, 'closed')]
  ].filter((s) => s[4]);
  // لا مباراة مفتوحة: من يبحث عن المؤسسة الآن يريد اللوائح أولا
  if (!c.open.length && c.lists.length) sections.unshift(...sections.splice(sections.findIndex((s) => s[0] === 'listes'), 1));

  const siblings = LIST.filter((x) => x !== o && x.g === o.g).map((x) => ({ o: x, n: collect(x, now).open.length }))
    .sort((a, b) => b.n - a.n).slice(0, 10);
  const levels = [];
  c.rows.filter((r) => !r.job.joint && !r.results).forEach((r) => JobFacets.levelsOf(r.job).forEach((l) => { if (!levels.some((x) => x.key === l.key)) levels.push(l); }));
  levels.sort((a, b) => JobFacets.LEVELS.findIndex((x) => x.key === b.key) - JobFacets.LEVELS.findIndex((x) => x.key === a.key));

  const stat = (n, label, to) => '<a href="#' + to + '"><b>' + n + '</b><small>' + label + '</small></a>';
  const hero = '  <header class="job-hero pattern-band og-h s-' + o.s + '"><div class="wrap-narrow">' +
    '<nav class="crumbs" aria-label="' + T('مسار التصفح', 'Fil d’Ariane') + '"><a href="/">' + T('المباريات', 'Concours') + '</a> › <a href="' + ROOT + '">' + T('المؤسسات', 'Organismes') + '</a></nav>' +
    '<div class="og-t">' + badge(o) + '<div><h1>' + esc(heading) + '</h1><p>' + esc(c.open.length ? nOpen(c.open.length) : T('لا توجد مباراة مفتوحة حاليا', 'Aucun concours ouvert actuellement')) +
    (next ? ' · ' + T('أقرب أجل: ', 'première date limite : ') + esc(day(next.next)) : '') + '</p></div></div>' +
    '</div></header>';
  const tiles = [stat(c.open.length, T('مفتوحة', 'ouverts'), 'ouverts'),
    c.lists.length ? stat(c.lists.length, T('لوائح ونتائج', 'listes'), 'listes') : '',
    c.papers.length ? stat(c.papers.length, T('نماذج امتحانات', 'sujets'), 'sujets') : '',
    c.closed.length ? stat(c.closed.length, T('انتهى ترشيحها', 'terminés'), 'clos') : ''].filter(Boolean);
  const stats = tiles.length > 1 ? '    <div class="og-s">' + tiles.join('') + '</div>\n' : '';
  const about = '    <section class="card og-a"><p class="lp-intro">' + esc(o.about ? T(o.about[0], o.about[1])
    : T('تجد في هذه الصفحة كل ما نشرناه عن مباريات ' + o.ar + ': المناصب والشروط وآخر أجل، ثم اللوائح والنتائج عند صدورها.',
      'Retrouvez sur cette page tout ce que nous avons publié sur les concours de cet organisme (' + o.fr + ') : postes, conditions et date limite, puis listes et résultats dès leur parution.')) + '</p>' +
    (levels.length ? '<p class="og-lv"><b>' + T('المستويات الواردة في إعلاناتها:', 'Niveaux cités dans ses annonces :') + '</b> ' + levels.map((l) => '<span>🎓 ' + esc(T(l.label, l.fr)) + '</span>').join('') + '</p>' : '') +
    (o.sites.length ? '<p class="og-lv"><b>' + T('مواقع الترشيح والإعلانات الرسمية:', 'Sites officiels (avis et candidatures) :') + '</b> ' + o.sites.map((h) => '<a href="https://' + h + '/" target="_blank" rel="noopener noreferrer" dir="ltr">' + h.replace(/^www\./, '') + '</a>').join('') + '</p>' : '') + '</section>\n';

  const body = stats +
    sections.map(([id, ic, h, n, html], i) => (i === 1 ? about : '') + '    <section class="card" id="' + id + '"><h2>' + ic + ' ' + h + (n ? ' <small>' + n + '</small>' : '') + '</h2>' + html + '</section>\n').join('') + (sections.length < 2 ? about : '') +
    '    <section class="card"><h2>💡 ' + T('استعد للمباراة', 'Préparez le concours') + '</h2><div class="lp-links">' +
      '<a href="/articles/documents-requis-concours-maroc">📁 ' + T('الوثائق المطلوبة عادة', 'Documents demandés') + '</a>' +
      '<a href="/namadij">📝 ' + T('كل نماذج الامتحانات', 'Tous les sujets d’examens') + '</a>' +
      '<a href="/tests-psychotechniques">🧠 ' + T('اختبارات سيكوتقنية', 'Tests psychotechniques') + '</a>' +
      '<a href="/cv">📄 ' + T('السيرة الذاتية', 'Créer mon CV') + '</a>' +
      '<a href="' + seo.sectorPath(sector) + '">' + sector.icon + ' ' + T('كل مباريات قطاع ' + sector.title, 'Tout le secteur ' + sector.fr) + '</a></div></section>\n' +
    (siblings.length ? '    <section class="card"><h2>' + group[3] + ' ' + T('مؤسسات أخرى', 'Autres organismes') + '</h2><div class="lp-links">' +
      siblings.map((s) => '<a href="' + pathOf(s.o) + '">' + esc(nameOf(s.o)) + (s.n ? '<b>' + s.n + '</b>' : '') + '</a>').join('') +
      '</div><p class="og-all"><a href="' + ROOT + '">' + T('كل المؤسسات', 'Tous les organismes') + '</a></p></section>\n' : '') +
    '    <p class="og-n">' + T('موقع ' + seo.SITE_NAME + ' مستقل وغير تابع لهذه المؤسسة. يبقى الإعلان الرسمي هو المرجع.', seo.SITE_NAME + ' est un site indépendant, sans lien avec cet organisme. Seul l’avis officiel fait foi.') + '</p>';

  const html = seo.shell({
    title, description: seo.truncate(description, 160), base, path: pathOf(o), pair: true, active: 'jobs', hero, body,
    jsonld: {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'CollectionPage', name: heading, url: base + T(pathOf(o), seo.frPath(pathOf(o))), inLanguage: T('ar', 'fr'),
          about: { '@type': 'Organization', name }, isPartOf: { '@type': 'WebSite', name: seo.SITE_NAME, url: base + '/' }
        },
        {
          '@type': 'BreadcrumbList', itemListElement: [[T('المباريات', 'Concours'), T('/', '/fr')], [T('المؤسسات', 'Organismes'), T(ROOT, '/fr' + ROOT)], [name, T(pathOf(o), seo.frPath(pathOf(o)))]]
            .map((x, i) => ({ '@type': 'ListItem', position: i + 1, name: x[0], item: base + x[1] }))
        }
      ]
    }
  }).replace('  </style>', CSS + '  </style>');
  return indexable(o, now) ? html : html.replace('<meta name="description"', '<meta name="robots" content="noindex, follow">\n  <meta name="description"');
}

// البحث في المتصفح بنفس توحيد الحروف (أ/ا، ة/ه...)
const SEARCH_JS = '(function(){var q=document.getElementById("ogq"),N=document.getElementById("ogNone"),n=JobFacets.norm;q.hidden=false;' +
  'q.addEventListener("input",function(){var w=n(q.value).trim().split(" "),any=false;document.querySelectorAll(".og-g").forEach(function(g){var k=0;g.querySelectorAll(".og-c").forEach(function(c){' +
  'var ok=w.every(function(x){return c.getAttribute("data-q").indexOf(x)>-1});c.hidden=!ok;if(ok)k++});g.hidden=!k;if(k)any=true});N.hidden=any})})();';

function renderHub(base, nowTs) {
  const now = nowTs || Date.now();
  const year = new Date(now).getUTCFullYear();
  const data = LIST.map((o) => { const c = collect(o, now); return { o, open: c.open.length, lists: c.lists.length, papers: c.papers.length, closed: c.closed.length }; });
  const card = (d) => '<a class="og-c" href="' + pathOf(d.o) + '" data-q="' + esc(norm([d.o.ar, d.o.fr, d.o.sig || '', d.o.slug].concat(d.o.org).join(' '))) + '">' + badge(d.o) + '<span><b>' + esc(nameOf(d.o)) + '</b><small>' +
    ([d.open && '<em>' + nOpen(d.open) + '</em>', d.lists && T('لوائح: ', 'listes : ') + d.lists, d.papers && nPapers(d.papers)].filter(Boolean).join(' · ') || (d.closed ? T('مباريات سابقة: ', 'concours terminés : ') + d.closed : '')) + '</small></span></a>';
  const groups = GROUPS.map((g) => ({ g, list: data.filter((d) => d.o.g === g[0]).sort((a, b) => (b.open + b.lists + b.papers) - (a.open + a.lists + a.papers)) })).filter((x) => x.list.length);
  const body = '    <section class="card"><p class="lp-intro">' + T('اختر المؤسسة التي تهمك لتجد في صفحة واحدة مبارياتها المفتوحة ومواعيدها ولوائحها ونتائجها ونماذج امتحاناتها السابقة.',
    'Choisissez un organisme pour retrouver sur une seule page ses concours ouverts, ses dates, ses listes et résultats et ses sujets d’examens.') + '</p>' +
    '<input type="search" id="ogq" class="og-q" hidden autocomplete="off" placeholder="' + T('ابحث عن مؤسسة...', 'Chercher un organisme...') + '" aria-label="' + T('ابحث عن مؤسسة', 'Chercher un organisme') + '">' +
    '<nav class="lp-links" aria-label="' + T('أنواع المؤسسات', 'Types d’organismes') + '">' + groups.map((x) => '<a href="#' + x.g[0] + '">' + x.g[3] + ' ' + T(x.g[1], x.g[2]) + '<b>' + x.list.length + '</b></a>').join('') + '</nav></section>\n' +
    groups.map((x) => '    <section class="og-g" id="' + x.g[0] + '"><h2>' + x.g[3] + ' ' + T(x.g[1], x.g[2]) + '</h2><div class="og-cs">' + x.list.map(card).join('') + '</div></section>\n').join('') +
    '    <section class="card"><h2>' + T('تصفح بطريقة أخرى', 'Autres façons de chercher') + '</h2><div class="lp-links"><a href="/secteurs">🏢 ' + T('حسب القطاع', 'Par secteur') + '</a><a href="/villes">📍 ' + T('حسب المدينة', 'Par ville') + '</a><a href="/wadaif-omomiya">🎓 ' + T('حسب الشهادة', 'Par diplôme') + '</a></div></section>\n' +
    '    <p class="og-n" id="ogNone" role="status" hidden>' + T('لا توجد مؤسسة بهذا الاسم.', 'Aucun organisme ne correspond.') + '</p>\n    <script src="/job-facets.js"></script>\n    <script>' + SEARCH_JS + '</script>';
  return seo.shell({
    title: T('مباريات التوظيف حسب المؤسسة ' + year + ': الوزارات، الجامعات، ONCF...', 'Concours par organisme ' + year + ' : ministères, universités, ONCF...') + ' - ' + seo.SITE_NAME,
    description: T('صفحة لكل مؤسسة بالمغرب: وزارة الصحة، وزارة العدل، إدارة السجون، الجامعات، ONCF و OFPPT... المباريات المفتوحة واللوائح والنتائج والنماذج.',
      'Une page par organisme au Maroc : Santé, Justice, DGAPR, universités, ONCF, OFPPT... Concours ouverts, listes, résultats et sujets d’examens.'),
    base, path: ROOT, pair: true, active: 'jobs',
    band: { title: '🏛️ ' + T('المباريات حسب المؤسسة', 'Concours par organisme'), sub: T(LIST.length + ' مؤسسة، لكل واحدة صفحتها', LIST.length + ' organismes, chacun sa page') },
    body
  }).replace('  </style>', CSS + '  </style>');
}

// روابط إلى صفحات المؤسسات في صفحة المباراة
const chip = (o) => '<a href="' + pathOf(o) + '">🏛️ ' + T('كل مباريات ', 'Tous les concours : ') + esc(nameOf(o)) + '</a>';

// أكثر المؤسسات نشاطا، لدليل الصفحة الرئيسية
function top(n, now) {
  return LIST.map((o) => ({ o, c: collect(o, now) })).filter((x) => x.c.open.length && indexable(x.o, now))
    .sort((a, b) => b.c.open.length - a.c.open.length || b.c.rows.length - a.c.rows.length).slice(0, n).map((x) => ({ href: pathOf(x.o), name: nameOf(x.o), open: x.c.open.length }));
}

const sitemapPaths = (now) => [ROOT].concat(LIST.filter((o) => indexable(o, now)).map(pathOf));

const CSS = `
    .lp-intro { color: var(--muted); line-height: 1.9; margin: 0; }
    .page > [id] { scroll-margin-top: 76px; }
    .og-h { padding-bottom: 50px; border-bottom: 4px solid var(--sc); }
    .og-h h1 { margin: 0 0 4px; }
    .og-h p { margin: 0; opacity: .92; font-size: 15px; line-height: 1.7; }
    .og-t { display: flex; align-items: center; gap: 16px; }
    .og-t > div { min-width: 0; }
    .og-b { flex: none; width: 46px; height: 46px; border-radius: 14px; display: grid; place-items: center; font-size: 23px; background: var(--sc-soft); color: var(--sc); container-type: inline-size; }
    .og-b i { font: 800 calc(112cqw / var(--n))/1 var(--font); direction: ltr; letter-spacing: -.02em; }
    .og-h .og-b { width: 74px; height: 74px; border-radius: 20px; font-size: 36px; background: #fff; box-shadow: 0 6px 20px rgba(0,0,0,.22); }
    .job-hero.og-h + .page { margin-top: -48px; }
    .og-s { display: flex; background: var(--card); border: 1px solid var(--line); border-radius: var(--radius); box-shadow: var(--shadow-lg); overflow: hidden; margin-bottom: 14px; position: relative; }
    .og-s a { flex: 1 1 0; min-width: 0; text-align: center; padding: 12px 4px 11px; text-decoration: none; color: var(--text); }
    .og-s a + a { border-inline-start: 1px solid var(--line); }
    .og-s a:hover { background: var(--brand-soft); }
    .og-s b { display: block; font-size: 25px; line-height: 1.25; color: var(--brand); }
    .og-s small { display: block; font-size: 12.5px; line-height: 1.5; color: var(--muted); }
    .card > h2:first-child, .og-g h2 { margin: 0 0 12px; font-size: 18.5px; line-height: 1.5; }
    .card h2 small { font-size: 13px; background: var(--brand-soft); color: var(--brand); border-radius: 999px; padding: 2px 10px; vertical-align: 2px; }
    .card .og-lv { display: flex; flex-wrap: wrap; gap: 7px; align-items: center; margin: 12px 0 0; font-size: 14px; line-height: 1.6; }
    .og-lv b { flex-basis: 100%; }
    .og-lv span, .og-lv a { border-radius: 999px; padding: 3px 11px; background: var(--gray-soft); font-size: 13.5px; }
    .og-lv a { color: var(--brand); background: var(--brand-soft); font-weight: 600; text-decoration: none; padding: 6px 13px; }
    .og-l { list-style: none; margin: 0; padding: 0; display: grid; gap: 9px; }
    .card .og-i { display: block; padding: 12px 14px; border: 1px solid var(--line); border-inline-start: 4px solid var(--line); border-radius: 13px; text-decoration: none; color: var(--text); background: var(--card); transition: border-color .15s, transform .15s; }
    .card .og-i:hover { border-color: var(--brand); }
    .card .og-i:active { transform: scale(.99); }
    .card .og-open { border-inline-start-color: var(--ok); }
    .card .og-lists { border-inline-start-color: var(--gold); }
    .og-i b { display: block; font-size: 15.5px; line-height: 1.7; font-weight: 600; overflow-wrap: anywhere; }
    .og-ar { display: block; font-size: 13.5px; font-weight: 500; line-height: 1.7; color: var(--muted); }
    .og-m { display: flex; flex-wrap: wrap; gap: 4px 12px; align-items: center; margin-top: 6px; font-size: 13px; font-weight: 500; line-height: 1.6; color: var(--muted); }
    .og-pill { background: var(--ok-soft); color: var(--ok); font-weight: 700; border-radius: 999px; padding: 1px 10px; }
    .og-pill.warm { background: var(--warn-soft); color: var(--warn); }
    .og-pill.hot { background: var(--danger-soft); color: var(--danger); }
    .og-p { grid-template-columns: repeat(auto-fill, minmax(270px, 1fr)); }
    .card .og-p .og-i { display: flex; gap: 12px; align-items: center; height: 100%; border-inline-start-width: 1px; }
    .og-p .og-i b { font-size: 14.5px; line-height: 1.6; }
    .og-p small { color: var(--muted); font-size: 13px; font-weight: 500; line-height: 1.6; display: block; }
    .og-y { flex: none; font: 700 14px/1 var(--font); background: var(--gold-soft); color: var(--text); border-radius: 10px; padding: 11px 8px; }
    .og-more { margin-top: 10px; }
    .og-more summary { cursor: pointer; font-weight: 700; color: var(--brand); padding: 11px 0; }
    .og-ag { list-style: none; margin: 0; padding: 0; }
    .og-ag li { display: flex; gap: 14px; padding: 12px 0; border-bottom: 1px dashed var(--line); }
    .og-ag li:first-child { padding-top: 0; }
    .og-ag li:last-child { border: 0; padding-bottom: 0; }
    .og-ag time { flex: none; width: 64px; align-self: flex-start; text-align: center; border: 1px solid var(--line); border-radius: 12px; overflow: hidden; background: var(--bg); }
    .og-ag time b { display: block; font-size: 23px; line-height: 1.5; }
    .og-ag time small { display: block; background: var(--brand); color: #fff; font-size: 12.5px; line-height: 1.8; }
    :root[data-theme="dark"] .og-ag time small { color: #06251b; }
    .og-ag div { min-width: 0; flex: 1; }
    .card .og-ag p { margin: 0; }
    .og-ag p + p { margin-top: 8px !important; }
    .card .og-ag a { display: block; color: var(--text); text-decoration: none; font-size: 14.5px; line-height: 1.7; font-weight: 500; padding: 4px 0; }
    .card .og-ag a:hover { color: var(--brand); text-decoration: underline; }
    .og-k { font-style: normal; font-size: 12.5px; font-weight: 700; border-radius: 999px; padding: 2px 10px; background: var(--brand-soft); color: var(--brand); }
    .og-k.end { background: var(--warn-soft); color: var(--warn); }
    .og-all { margin: 12px 0 0; }
    .og-all a { color: var(--brand); font-weight: 700; }
    .og-n { font-size: 13.5px; color: var(--muted); text-align: center; margin: 16px 0 0; line-height: 1.8; }
    .og-g { margin-top: 24px; }
    .og-g + .card { margin-top: 24px; }
    .og-cs { display: grid; grid-template-columns: repeat(auto-fill, minmax(270px, 1fr)); gap: 10px; }
    .og-c { display: flex; align-items: center; gap: 12px; padding: 12px; border: 1px solid var(--line); border-radius: 16px; background: var(--card); box-shadow: var(--shadow); color: var(--text); text-decoration: none; transition: border-color .15s, transform .15s; }
    .og-c[hidden], .og-g[hidden] { display: none; }
    .og-q { width: 100%; box-sizing: border-box; margin: 12px 0 4px; padding: 12px 16px; border: 1.5px solid var(--line); border-radius: 14px; background: var(--bg); color: var(--text); font: 500 16px/1.5 var(--font); }
    .og-q:focus { outline: none; border-color: var(--brand); }
    .og-q[hidden] { display: none; }
    .og-c:hover { border-color: var(--brand); transform: translateY(-2px); }
    .og-c > span:last-child { min-width: 0; }
    .og-c b { display: block; font-size: 15px; line-height: 1.6; }
    .og-c small { display: block; font-size: 13px; line-height: 1.6; color: var(--muted); }
    .og-c em { font-style: normal; color: var(--ok); font-weight: 700; }
    @media (max-width: 760px) {
      .og-h { padding-bottom: 46px; }
      .og-t { gap: 12px; }
      .og-h .og-b { width: 60px; height: 60px; border-radius: 17px; font-size: 29px; }
      .og-h p { font-size: 14px; }
      .og-s b { font-size: 22px; }
      .og-s small { font-size: 12px; }
      .og-cs, .og-p { grid-template-columns: minmax(0, 1fr); }
      .page > .card:not(.og-a) .lp-links a { min-height: 44px; }
    }
    @media (prefers-reduced-motion: reduce) { .og-i, .og-c { transition: none; } }
`;

module.exports = { LIST, GROUPS, ROOT, find, forJob, forPaper, needsPage, papersOf, collect, indexable, pathOf, nameOf, render, renderHub, chip, top, sitemapPaths };
