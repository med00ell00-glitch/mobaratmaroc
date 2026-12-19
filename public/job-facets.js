/*
 * تصنيف المباريات للبحث والفلاتر: القطاع، المدينة، المستوى الدراسي، النوع (ترشيح ولا لوائح)، وتاريخ النشر.
 * كيخدم فالسيرفر (require) وفالمتصفح (window.JobFacets).
 * التصنيف كيتستخرج من النص (العنوان، المؤسسة، المدينة، التفاصيل) حيت أغلب المباريات ما فيهاش هاد الحقول.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.JobFacets = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // توحيد الحروف العربية للبحث (همزات، تشكيل، ة/ه، ى/ي)
  function norm(s) {
    return String(s || '')
      .toLowerCase()
      .replace(/[ً-ْـ]/g, '')
      .replace(/[أإآ]/g, 'ا')
      .replace(/ى/g, 'ي')
      .replace(/ة/g, 'ه')
      .replace(/\s+/g, ' ');
  }

  function str(v) {
    return typeof v === 'string' ? v.trim() : (typeof v === 'number' ? String(v) : '');
  }

  /* ---------- القطاع ---------- */
  // الترتيب مهم: أول قاعدة كتصدق هي اللي كتربح
  var SECTORS = [
    { key: 'justice', label: 'العدل والقضاء', icon: '⚖️', re: /العدل|القضائي|القضاءيه|المحاكم/ },
    { key: 'health', label: 'الصحة', icon: '🩺', re: /الصحه|الاستشفائي|المستشفي|مستشفي|الطبيه|ممرض/ },
    { key: 'edu', label: 'التعليم والتكوين', icon: '🎓', re: /التعليم|التربيه|جامعه|الجامعه|الاكاديميه|التكوين المهني|المدرسه الوطنيه|استاذ/ },
    { key: 'security', label: 'الأمن والسجون', icon: '🛡️', re: /السجون|الامن|الدرك|الوقايه المدنيه|القوات المسلحه|المياه والغابات/ },
    { key: 'finance', label: 'المالية والاقتصاد', icon: '💰', re: /الماليه|الاقتصاد|الضرائب|الجمارك|صندوق الايداع|الخزينه/ },
    { key: 'interior', label: 'الداخلية والجماعات', icon: '🏛️', re: /الداخليه|الجماعات|جماعه|الاقليمي|عماله|اقليم|جهه|ولايه|المجالس|المجلس/ },
    { key: 'enterprise', label: 'المؤسسات والمقاولات العمومية', icon: '🏭', re: /الشركه|المقاولات|المكتب الوطني|مكتب|الوكاله|مؤسسه|غرفه|office national|agence|\boncf\b|\bonee\b|\bocp\b/ },
    { key: 'public', label: 'إدارات عمومية أخرى', icon: '🏢', re: /وزاره|المندوبيه|الاداره|الامانه|التخطيط|عموميه|حكوميه/ },
    { key: 'other', label: 'أخرى (دولية وخاصة)', icon: '🌍', re: /$^/ }
  ];
  var SECTOR_BY_KEY = {};
  SECTORS.forEach(function (s) { SECTOR_BY_KEY[s.key] = s; });

  function sectorOf(job) {
    var texts = [str(job.org) + ' ' + str(job.ministry), str(job.category), str(job.title)];
    for (var t = 0; t < texts.length; t++) {
      var hay = norm(texts[t]);
      if (!hay) continue;
      for (var i = 0; i < SECTORS.length; i++) {
        if (SECTORS[i].re.test(hay)) return SECTORS[i];
      }
    }
    return SECTOR_BY_KEY.other;
  }

  /* ---------- المدينة ---------- */
  // [المفتاح، الاسم كيبان، أشكال أخرى ديال الاسم]
  var CITIES = [
    ['rabat', 'الرباط', []], ['sale', 'سلا', []], ['temara', 'تمارة', []], ['kenitra', 'القنيطرة', []],
    ['khemisset', 'الخميسات', []], ['sidikacem', 'سيدي قاسم', []], ['sidislimane', 'سيدي سليمان', []],
    ['casa', 'الدار البيضاء', ['البيضاء', 'كازا']], ['mohammedia', 'المحمدية', []], ['nouaceur', 'النواصر', []],
    ['mediouna', 'مديونة', []], ['benslimane', 'بنسليمان', []], ['berrechid', 'برشيد', []], ['settat', 'سطات', []],
    ['eljadida', 'الجديدة', []], ['sidibennour', 'سيدي بنور', []],
    ['marrakech', 'مراكش', []], ['safi', 'آسفي', []], ['essaouira', 'الصويرة', []], ['youssoufia', 'اليوسفية', []],
    ['kelaa', 'قلعة السراغنة', []], ['chichaoua', 'شيشاوة', []], ['haouz', 'الحوز', []], ['benguerir', 'ابن جرير', ['بنجرير', 'الرحامنة']],
    ['agadir', 'أكادير', []], ['inezgane', 'إنزكان', []], ['taroudant', 'تارودانت', []], ['tiznit', 'تزنيت', []],
    ['chtouka', 'اشتوكة آيت باها', ['شتوكة']], ['tata', 'طاطا', []],
    ['guelmim', 'كلميم', []], ['tantan', 'طانطان', []], ['sidiifni', 'سيدي إفني', []], ['assa', 'أسا', []],
    ['laayoune', 'العيون', []], ['smara', 'السمارة', []], ['boujdour', 'بوجدور', []], ['dakhla', 'الداخلة', []],
    ['fes', 'فاس', []], ['meknes', 'مكناس', []], ['ifrane', 'إفران', []], ['taza', 'تازة', []], ['sefrou', 'صفرو', []],
    ['hajeb', 'الحاجب', []], ['taounate', 'تاونات', []], ['boulemane', 'بولمان', []], ['missour', 'ميسور', []],
    ['moulayyacoub', 'مولاي يعقوب', []], ['elhajeb', 'الحاجب', []],
    ['tanger', 'طنجة', []], ['tetouan', 'تطوان', []], ['larache', 'العرائش', []], ['ksarkebir', 'القصر الكبير', []],
    ['chefchaouen', 'شفشاون', []], ['ouazzane', 'وزان', []], ['fnideq', 'الفنيدق', []], ['mdiq', 'المضيق', []],
    ['hoceima', 'الحسيمة', []], ['nador', 'الناظور', []], ['driouch', 'الدريوش', []],
    ['oujda', 'وجدة', []], ['berkane', 'بركان', []], ['taourirt', 'تاوريرت', []], ['guercif', 'جرسيف', []],
    ['figuig', 'فكيك', []], ['jerada', 'جرادة', []],
    ['benimellal', 'بني ملال', []], ['khouribga', 'خريبكة', []], ['fkihbensalah', 'الفقيه بن صالح', []],
    ['azilal', 'أزيلال', []], ['khenifra', 'خنيفرة', []],
    ['errachidia', 'الرشيدية', []], ['ouarzazate', 'ورزازات', []], ['zagora', 'زاكورة', []], ['tinghir', 'تنغير', []],
    ['midelt', 'ميدلت', []]
  ].filter(function (c, i, all) {
    return all.findIndex(function (o) { return o[1] === c[1]; }) === i;
  });

  // الاسم خاصو يكون كلمة بوحدو (ممكن قبلو ب / و / ل)، باش "سلا" ما تصدقش فـ "السلام"
  var B = '(?:^|[\\s,،.()\\-:/«"]|[\\s,،(\\-:/«"][وبل]|^[وبل])';
  var E = '(?=$|[\\s,،.()\\-:/»"؛])';
  CITIES.forEach(function (c) {
    var names = [c[1]].concat(c[2]).map(function (n) {
      return norm(n).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    });
    c.push(new RegExp(B + '(?:' + names.join('|') + ')' + E));
  });

  var CITY_LABEL = { national: 'وطنية (كل المغرب)' };
  CITIES.forEach(function (c) { CITY_LABEL[c[0]] = c[1]; });
  function cityLabel(key) { return CITY_LABEL[key] || key; }

  var NATIONAL_RE = /وزاره|المندوبيه|المديريه العامه|الوكاله الوطنيه|المكتب الوطني|الصندوق الوطني|الخزينه العامه|الامانه العامه|المجلس الاعلي|المحكمه الدستوريه|الدرك الملكي|القوات المسلحه|الامن الوطني/;

  // كترجع لائحة ديال {key,label}. "national" للمباريات الوطنية اللي ما فيهاش مدينة محددة
  function citiesOf(job) {
    var hay = norm([str(job.city), str(job.title), str(job.org), str(job.details).slice(0, 1500)].join(' \n '));
    var out = [];
    CITIES.forEach(function (c) {
      if (c[3].test(hay)) out.push({ key: c[0], label: c[1] });
    });
    if (!out.length && NATIONAL_RE.test(norm(str(job.org) + ' ' + str(job.ministry)))) {
      out.push({ key: 'national', label: 'وطنية (كل المغرب)' });
    }
    return out;
  }

  /* ---------- المستوى الدراسي ---------- */
  var LEVELS = [
    { key: 'doctorat', label: 'دكتوراه', re: /دكتوراه|doctorat|استاذ محاضر|استاذ التعليم العالي|طبيب/ },
    { key: 'master', label: 'ماستر / مهندس', re: /ماستر|master|مهندس|ingenieur|ingénieur|(?:^|[^\d])سلم\s*11(?!\d)|السلم\s*11(?!\d)/ },
    { key: 'licence', label: 'إجازة', re: /اجازه|licence|ليسانس|متصرف|(?:^|[^\d])سلم\s*10(?!\d)|السلم\s*10(?!\d)/ },
    { key: 'bac2', label: 'باك+2 / تقني متخصص', re: /تقني متخصص|التقني المتخصص|bac\s*\+\s*2|باك\s*\+\s*2|\bdts\b|\bbts\b|\bdut\b|(?:^|[^\d])سلم\s*9(?!\d)|السلم\s*9(?!\d)|تقني من الدرجه الثالثه|تقنيا من الدرجه الثالثه/ },
    { key: 'bac', label: 'باكالوريا', re: /باكالوريا|البكالوريا|بكالوريا|baccalaur|(?:^|[^\d])سلم\s*8(?!\d)|السلم\s*8(?!\d)|الدرجه الرابعه/ },
    { key: 'nobac', label: 'بلا باك / تأهيل مهني', re: /التاهيل المهني|شهاده الدروس|مستوي السنه|(?:^|[^\d])سلم\s*[67](?!\d)|السلم\s*[67](?!\d)|سائق|حارس/ }
  ];

  function levelsOf(job) {
    var specs = Array.isArray(job.specialties) ? job.specialties.map(function (s) {
      return typeof s === 'string' ? s : (s && s.name) || '';
    }).join(' ') : '';
    var hay = norm([str(job.title), specs, str(job.details)].join(' \n '));
    return LEVELS.filter(function (l) { return l.re.test(hay); }).map(function (l) { return { key: l.key, label: l.label }; });
  }

  /* ---------- النوع: ترشيح ولا لوائح/نتائج ---------- */
  var RESULTS_RE = /لوائح|شفوي|الشفويه|مواعد|مواعيد|مراكز اجراء|الطعون|اختبار الرياضه|مرشحي|لائحه|اللائحه|نتائج|النتائج|استدعاء|المدعوين|المقبولين|الناجحين|توصيف الاختبارات|ارجاء/;
  function kindOf(job) {
    return RESULTS_RE.test(norm(str(job.title) + ' ' + str(job.status))) ? 'results' : 'recruit';
  }

  /* ---------- تاريخ النشر ---------- */
  // YYYY-MM-DD من date، ولا من id بحال job-20261212-xxxx، ولا ''
  function publishedIso(job) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(str(job && job.date));
    if (!m) m = /^job-(\d{4})(\d{2})(\d{2})-/.exec(str(job && job.id));
    if (!m) return '';
    var mo = +m[2], d = +m[3];
    if (mo < 1 || mo > 12 || d < 1 || d > 31) return '';
    return m[1] + '-' + m[2] + '-' + m[3];
  }

  /* ---------- الأيام الباقية ---------- */
  // عدد الأيام بين اليوم (UTC، بحال seo.expiryInfo) وآخر أجل. 0 = اليوم آخر نهار، سالب = سالات
  function daysLeft(deadlineIso, nowTs) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(deadlineIso || ''))) return null;
    var now = new Date(nowTs || Date.now());
    var today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
    return Math.round((Date.parse(deadlineIso + 'T00:00:00Z') - today) / 86400000);
  }

  function daysLeftText(days) {
    if (days === null || days === undefined) return '';
    if (days < 0) return 'سالات';
    if (days === 0) return 'اليوم آخر نهار';
    if (days === 1) return 'باقي نهار واحد';
    if (days === 2) return 'باقي يومين';
    if (days <= 10) return 'باقي ' + days + ' أيام';
    return 'باقي ' + days + ' يوم';
  }

  // نص البحث الإضافي ديال المباراة (موحد ومختصر). العنوان والمؤسسة ماشي هنا حيت كيبانو فالبطاقة،
  // والمتصفح كيزيدهم من نص البطاقة. التفاصيل مقطوعة باش الصفحة تبقى خفيفة.
  function searchText(job) {
    var specs = Array.isArray(job.specialties) ? job.specialties.map(function (s) {
      return typeof s === 'string' ? s : (s && s.name) || '';
    }).join(' ') : '';
    var parts = [str(job.ministry), str(job.category), str(job.city), specs,
      citiesOf(job).map(function (c) { return c.label; }).join(' '),
      levelsOf(job).map(function (l) { return l.label; }).join(' '),
      str(job.details).slice(0, 600)];
    var seen = {};
    return norm(parts.join(' '))
      .replace(/[^\u0600-\u06FFa-z0-9+]+/g, ' ')
      .split(' ')
      .filter(function (w) { if (!w || seen[w]) return false; seen[w] = 1; return true; })
      .join(' ');
  }

  /* ---------- عدد المناصب ---------- */
  // من الحقل positions، ولا من العنوان ("توظيف 67 منصبا")، ولا 0
  function positionsOf(job) {
    if (typeof job.positions === 'number' && job.positions > 0) return job.positions;
    var m = /^\d+$/.test(str(job.positions)) ? [0, str(job.positions)] : null;
    if (!m) m = /(\d{1,5})\s*(?:منصبا|منصب|مناصب)/.exec(str(job.title));
    var n = m ? parseInt(m[1], 10) : 0;
    return n > 0 ? n : 0;
  }

  // كلشي فمرة وحدة (كيتستعمل فالسيرفر)
  function facetsOf(job) {
    return {
      sector: sectorOf(job),
      cities: citiesOf(job),
      levels: levelsOf(job),
      kind: kindOf(job),
      published: publishedIso(job),
      positions: positionsOf(job)
    };
  }

  return {
    norm: norm,
    SECTORS: SECTORS,
    CITIES: CITIES.map(function (c) { return { key: c[0], label: c[1] }; }),
    LEVELS: LEVELS,
    sectorOf: sectorOf,
    citiesOf: citiesOf,
    cityLabel: cityLabel,
    levelsOf: levelsOf,
    kindOf: kindOf,
    publishedIso: publishedIso,
    positionsOf: positionsOf,
    daysLeft: daysLeft,
    daysLeftText: daysLeftText,
    searchText: searchText,
    facetsOf: facetsOf
  };
});
