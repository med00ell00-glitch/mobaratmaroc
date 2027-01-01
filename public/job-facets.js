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

  // توحيد الحروف للبحث: همزات وتشكيل و ة/ه و ى/ي، والحركات الفرنسية (é -> e)
  function norm(s) {
    return String(s || '')
      .toLowerCase()
      .replace(/[à-ÿ]/g, function (c) { return c.normalize('NFD').charAt(0); })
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
    { key: 'justice', label: 'العدل والقضاء', fr: 'Justice', icon: '⚖️', re: /العدل|القضائي|القضاءيه|المحاكم/ },
    { key: 'health', label: 'الصحة', fr: 'Santé', icon: '🩺', re: /الصحه|الاستشفائي|المستشفي|مستشفي|الطبيه|ممرض/ },
    { key: 'edu', label: 'التعليم والتكوين', fr: 'Enseignement et formation', icon: '🎓', re: /التعليم|التربيه|جامعه|الجامعه|الاكاديميه|التكوين المهني|المدرسه الوطنيه|استاذ/ },
    { key: 'security', label: 'الأمن والسجون', fr: 'Sécurité et prisons', icon: '🛡️', re: /السجون|الامن|الدرك|الوقايه المدنيه|القوات المسلحه|الحرس الملكي|المياه والغابات/ },
    { key: 'finance', label: 'المالية والاقتصاد', fr: 'Finances et économie', icon: '💰', re: /الماليه|الاقتصاد|الضرائب|الجمارك|صندوق الايداع|الخزينه/ },
    { key: 'interior', label: 'الداخلية والجماعات', fr: 'Intérieur et communes', icon: '🏛️', re: /الداخليه|الجماعات|جماعه|الاقليمي|عماله|اقليم|جهه(?! للرياضه)|ولايه|المجالس|المجلس/ },
    { key: 'enterprise', label: 'المؤسسات والمقاولات العمومية', fr: 'Établissements et entreprises publics', icon: '🏭', re: /الشركه|المقاولات|المكتب الوطني|مكتب|الوكاله|مؤسسه|غرفه|office national|agence|\boncf\b|\bonee\b|\bocp\b/ },
    { key: 'public', label: 'إدارات عمومية أخرى', fr: 'Autres administrations', icon: '🏢', re: /وزاره|المندوبيه|الاداره|الامانه|التخطيط|عموميه|حكوميه/ },
    { key: 'other', label: 'أخرى (دولية وخاصة)', fr: 'Autres (international et privé)', icon: '🌍', re: /$^/ }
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
    ['agadir', 'أكادير', []], ['inezgane', 'إنزكان', []], ['taroudant', 'تارودانت', []], ['tiznit', 'تزنيت', ['تيزنيت']],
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

  // أسماء المدن بالفرنسية (للنسخة الفرنسية، وللإعلانات المنشورة بالفرنسية)
  var CITY_FR = {
    rabat: 'Rabat', sale: 'Salé', temara: 'Témara', kenitra: 'Kénitra', khemisset: 'Khémisset', sidikacem: 'Sidi Kacem',
    sidislimane: 'Sidi Slimane', casa: 'Casablanca', mohammedia: 'Mohammédia', nouaceur: 'Nouaceur',
    mediouna: 'Médiouna', benslimane: 'Benslimane', berrechid: 'Berrechid', settat: 'Settat', eljadida: 'El Jadida',
    sidibennour: 'Sidi Bennour', marrakech: 'Marrakech', safi: 'Safi', essaouira: 'Essaouira', youssoufia: 'Youssoufia',
    kelaa: 'El Kelâa des Sraghna', chichaoua: 'Chichaoua', haouz: 'Al Haouz', benguerir: 'Ben Guerir', agadir: 'Agadir',
    inezgane: 'Inezgane', taroudant: 'Taroudant', tiznit: 'Tiznit', chtouka: 'Chtouka-Aït Baha', tata: 'Tata',
    guelmim: 'Guelmim', tantan: 'Tan-Tan', sidiifni: 'Sidi Ifni', assa: 'Assa', laayoune: 'Laâyoune',
    smara: 'Es-Semara', boujdour: 'Boujdour', dakhla: 'Dakhla', fes: 'Fès', meknes: 'Meknès', ifrane: 'Ifrane',
    taza: 'Taza', sefrou: 'Sefrou', hajeb: 'El Hajeb', taounate: 'Taounate', boulemane: 'Boulemane', missour: 'Missour',
    moulayyacoub: 'Moulay Yacoub', tanger: 'Tanger', tetouan: 'Tétouan', larache: 'Larache', ksarkebir: 'Ksar El Kébir',
    chefchaouen: 'Chefchaouen', ouazzane: 'Ouezzane', fnideq: 'Fnideq', mdiq: 'M’diq', hoceima: 'Al Hoceïma',
    nador: 'Nador', driouch: 'Driouch', oujda: 'Oujda', berkane: 'Berkane', taourirt: 'Taourirt', guercif: 'Guercif',
    figuig: 'Figuig', jerada: 'Jerada', benimellal: 'Béni Mellal', khouribga: 'Khouribga',
    fkihbensalah: 'Fquih Ben Salah', azilal: 'Azilal', khenifra: 'Khénifra', errachidia: 'Errachidia',
    ouarzazate: 'Ouarzazate', zagora: 'Zagora', tinghir: 'Tinghir', midelt: 'Midelt'
  };

  // الاسم خاصو يكون كلمة بوحدو (ممكن قبلو ب / و / ل)، باش "سلا" ما تصدقش فـ "السلام"
  var B = '(?:^|[\\s,،.()\\-:/«"]|[\\s,،(\\-:/«"][وبل]|^[وبل])';
  var E = '(?=$|[\\s,،.()\\-:/»"؛])';
  CITIES.forEach(function (c) {
    var names = [c[1]].concat(c[2]).map(function (n) {
      return norm(n).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    });
    c.push(new RegExp(B + '(?:' + names.join('|') + ')' + E));
    c.push(CITY_FR[c[0]] || c[1]);
    c.push(new RegExp("(?:^|[^a-z'’-])" + norm(c[4]) + "(?![a-z'’-])"));
  });

  var CITY_LABEL = { national: 'وطنية (كل المغرب)' };
  CITY_FR.national = 'Nationaux (tout le Maroc)';
  CITIES.forEach(function (c) { CITY_LABEL[c[0]] = c[1]; });
  function cityLabel(key, lang) { return (lang === 'fr' && CITY_FR[key]) || CITY_LABEL[key] || key; }

  var NATIONAL_RE = /وزاره|المندوبيه|المديريه العامه|الوكاله الوطنيه|المكتب الوطني|الصندوق الوطني|الخزينه العامه|الامانه العامه|المجلس الاعلي|المحكمه الدستوريه|الدرك الملكي|القوات المسلحه|الحرس الملكي|الامن الوطني/;

  // كترجع لائحة ديال {key,label}. "national" للمباريات الوطنية اللي ما فيهاش مدينة محددة
  // "عدة جهات" / "جميع الجهات" / "عدة مدن" بلا أسماء: مباراة وطنية، وما كنقلبوش على مدينة وسط النص
  var MANY_PLACES_RE = /^(?:عده|جميع|كل) (?:مدن|المدن|جهات|الجهات)(?: (?:المملكه|بالمملكه))?$/;
  function citiesOf(job) {
    if (MANY_PLACES_RE.test(norm(str(job.city)).trim())) {
      return [{ key: 'national', label: CITY_LABEL.national, fr: CITY_FR.national }];
    }
    var hay = norm([str(job.city), str(job.title), str(job.org), str(job.details).slice(0, 1500)].join(' \n '));
    // "الإعلانات الجديدة" صفة وليست مدينة الجديدة
    hay = hay.replace(/([\u0621-\u064a]+) الجديده/g, function (m, w) {
      return !/^(?:[وبل])?(?:مدينه|جماعه|عماله|اقليم)$/.test(w) && /^(?:[وبلك])?ال|(?:ه|ات)$/.test(w) ? w : m;
    });
    var latin = norm([str(job.city), str(job.title), str(job.org)].join(' \n '));
    var out = [];
    CITIES.forEach(function (c) {
      if (c[3].test(hay) || c[5].test(latin)) out.push({ key: c[0], label: c[1], fr: c[4] });
    });
    if (!out.length && NATIONAL_RE.test(norm(str(job.org) + ' ' + str(job.ministry)))) {
      out.push({ key: 'national', label: CITY_LABEL.national, fr: CITY_FR.national });
    }
    return out;
  }

  /* ---------- المستوى الدراسي ---------- */
  var LEVELS = [
    { key: 'doctorat', label: 'دكتوراه', fr: 'Doctorat', re: /دكتوراه|doctorat|استاذ محاضر|استاذ التعليم العالي|طبيب/ },
    { key: 'master', label: 'ماستر / مهندس', fr: 'Master / ingénieur', re: /ماستر|باك\s*\+\s*5|bac\s*\+\s*5|master|مهندس|ingenieur|ingénieur|(?:^|[^\d])سلم\s*11(?!\d)|السلم\s*11(?!\d)/ },
    { key: 'licence', label: 'إجازة', fr: 'Licence', re: /اجازه|باك\s*\+\s*3|bac\s*\+\s*3|licence|ليسانس|(?:^|[^\d])سلم\s*10(?!\d)|السلم\s*10(?!\d)/ },
    { key: 'bac2', label: 'باك+2 / تقني متخصص', fr: 'Bac+2 / technicien spécialisé', re: /تقني متخصص|التقني المتخصص|bac\s*\+\s*2|باك\s*\+\s*2|\bdts\b|\bbts\b|\bdut\b|(?:^|[^\d])سلم\s*9(?!\d)|السلم\s*9(?!\d)|تقني من الدرجه الثالثه|تقنيا من الدرجه الثالثه/ },
    { key: 'bac', label: 'باكالوريا', fr: 'Baccalauréat', re: /باكالوريا|البكالوريا|بكالوريا|baccalaur|(?:^|[^\d])سلم\s*8(?!\d)|السلم\s*8(?!\d)|الدرجه الرابعه/ },
    { key: 'nobac', label: 'دون باكالوريا / تأهيل مهني', fr: 'Sans bac / qualification', re: /التاهيل المهني|شهاده الدروس|مستوي السنه|(?:^|[^\d])سلم\s*[67](?!\d)|السلم\s*[67](?!\d)|سائق|حارس/ }
  ];

  function levelsOf(job) {
    var specs = Array.isArray(job.specialties) ? job.specialties.map(function (s) {
      return typeof s === 'string' ? s : (s && s.name) || '';
    }).join(' ') : '';
    var hay = norm([str(job.title), specs, str(job.details)].join(' \n '));
    // "متصرف" وحدها كتعني إجازة، إلا إذا كانت المباراة غير ديال الدرجة الثانية (خاصها ماستر)
    var admin = /متصرف/.test(hay) &&
      (!/متصرف\S*(?: من)? الدرجه الثانيه/.test(hay) || /متصرف\S*(?: من)? الدرجه الثالثه/.test(hay));
    return LEVELS.filter(function (l) { return l.re.test(hay) || (l.key === 'licence' && admin); }).map(function (l) { return { key: l.key, label: l.label, fr: l.fr }; });
  }

  /* ---------- النوع: ترشيح ولا لوائح/نتائج ---------- */
  var RESULTS_RE = /لوائح|شفوي|الشفويه|مواعد|مواعيد|مراكز اجراء|الطعون|\bresultats?\b|\bconvocations?\b|\bliste des (?:candidats|admis)|اختبار الرياضه|مرشحي|لائحه|اللائحه|نتائج|النتائج|استدعاء|المدعوين|المقبولين|الناجحين|توصيف الاختبارات|ارجاء/;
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

  function daysLeftText(days, lang) {
    if (days === null || days === undefined) return '';
    if (lang === 'fr') {
      if (days < 0) return 'Terminé';
      if (days === 0) return 'Dernier jour';
      return days + (days === 1 ? ' jour restant' : ' jours restants');
    }
    if (days < 0) return 'انتهت';
    if (days === 0) return 'اليوم آخر يوم';
    if (days === 1) return 'بقي يوم واحد';
    if (days === 2) return 'بقي يومان';
    if (days <= 10) return 'بقيت ' + days + ' أيام';
    return 'بقي ' + days + ' يوما';
  }

  // الزائر الفرنسي يكتب "technicien" والإعلان مكتوب فيه "تقني": الكلمة الفرنسية تضاف لنص البحث
  var FR_KEYWORDS = [
    [/متصرف/, 'administrateur'], [/تقني/, 'technicien'], [/ممرض/, 'infirmier'], [/مهندس/, 'ingenieur'],
    [/استاذ/, 'professeur enseignant'], [/محرر/, 'redacteur'], [/طبيب/, 'medecin'], [/مساعد/, 'adjoint assistant'],
    [/منتدب قضائي/, 'attache judiciaire'], [/مهندس معماري/, 'architecte'], [/مفتش/, 'inspecteur'], [/مراقب/, 'surveillant'],
    [/سائق/, 'chauffeur conducteur'], [/محاسب/, 'comptabilite'], [/معلوميات|اعلاميات/, 'informatique'], [/قانون/, 'droit'],
    [/جماعه|جماعات/, 'commune'], [/وزاره/, 'ministere'], [/نتائج/, 'resultats'], [/لائحه|لوائح/, 'liste'], [/شفوي/, 'oral'],
    [/جمارك/, 'douane'], [/سجون/, 'prisons'], [/سلم/, 'echelle']
  ];

  // نص البحث الإضافي ديال المباراة (موحد ومختصر). العنوان والمؤسسة ماشي هنا حيت كيبانو فالبطاقة،
  // والمتصفح كيزيدهم من نص البطاقة. التفاصيل مقطوعة باش الصفحة تبقى خفيفة.
  function searchText(job) {
    var specs = Array.isArray(job.specialties) ? job.specialties.map(function (s) {
      return typeof s === 'string' ? s : (s && s.name) || '';
    }).join(' ') : '';
    var parts = [str(job.ministry), str(job.category), str(job.city), specs,
      citiesOf(job).map(function (c) { return c.label + ' ' + c.fr; }).join(' '),
      levelsOf(job).map(function (l) { return l.label + ' ' + l.fr; }).join(' '),
      sectorOf(job).fr,
      str(job.details).slice(0, 600)];
    var head = norm(str(job.title) + ' ' + specs + ' ' + str(job.org));
    FR_KEYWORDS.forEach(function (k) { if (k[0].test(head)) parts.push(k[1]); });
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
    if (!m) m = /(\d{1,5})\s*(?:منصبا|منصب|مناصب|postes?)/i.exec(str(job.title));
    var n = m ? parseInt(m[1], 10) : 0;
    return n > 0 ? n : 0;
  }

  // إعلان فيه عدة آجال: slots = [{deadline, positions, ownPage}]. المناصب التي فات أجلها لا تحسب مفتوحة
  function openPositions(job, nowTs) {
    if (!Array.isArray(job.slots)) return positionsOf(job);
    return job.slots.reduce(function (n, s) { return n + (daysLeft(s.deadline, nowTs) >= 0 ? s.positions : 0); }, 0);
  }
  // للمجموع في الرئيسية وصفحات المدن: ownPage = مناصب لها صفحة خاصة في الموقع، فلا تحسب مرتين
  function countedPositions(job, nowTs) {
    if (!Array.isArray(job.slots)) return positionsOf(job);
    return openPositions({ slots: job.slots.filter(function (s) { return !s.ownPage; }) }, nowTs);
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

  /* ---------- أجزاء الصفحة الرئيسية ---------- */
  // نفس الـ HTML من السيرفر ومن المتصفح: هكا الصفحة ما كتنقزش ملي كيخدم السكريبت.
  // كل مباراة: { expired, days, kind, pos, sector, href, title, org }
  function escHtml(t) {
    return String(t || '').replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
  }
  function adsText(n, lang) {
    if (lang === 'fr') return n + (n > 1 ? ' annonces' : ' annonce');
    return n === 1 ? 'إعلان واحد' : n === 2 ? 'إعلانان' : n + ' ' + (n <= 10 ? 'إعلانات' : 'إعلانا');
  }
  // مفتوحة = مازال فيها الترشيح. اللوائح والنتائج وقانون المالية ما كيتحسبوش
  function isOpenRecruit(j) { return !j.expired && j.kind === 'recruit'; }
  function isSoon(j) { return !j.expired && j.days !== null && j.days >= 0 && j.days <= 7; }

  function homeStats(list) {
    var open = list.filter(isOpenRecruit);
    return {
      open: open.length,
      posts: open.reduce(function (n, j) { return n + j.pos; }, 0),
      soon: list.filter(isSoon).length
    };
  }
  function statsHtml(list, lang) {
    var fr = lang === 'fr';
    var s = homeStats(list);
    return [
      ['📢', s.open, fr ? 'concours ouverts' : 'مباراة مفتوحة', ''],
      ['👥', s.posts, fr ? 'postes à pourvoir' : 'منصب للترشيح', ' gold'],
      ['⏳', s.soon, fr ? 'bientôt terminés' : 'تنتهي قريبا', '']
    ].map(function (c) {
      return '<div class="stat' + c[3] + '"><span class="ico" aria-hidden="true">' + c[0] + '</span><div><b>' + c[1] + '</b><small>' + c[2] + '</small></div></div>';
    }).join('');
  }
  function soonHtml(list, lang) {
    return list.filter(isSoon).sort(function (a, b) { return a.days - b.days; }).slice(0, 10).map(function (j) {
      var d = j.days;
      var label = lang === 'fr'
        ? (d === 0 ? '<b>Auj.</b> dernier jour' : '<b>' + d + '</b> ' + (d === 1 ? 'jour restant' : 'jours restants'))
        : (d === 0 ? '<b>اليوم</b> آخر يوم' : d === 1 ? '<b>1</b> يوم متبق' : d === 2 ? '<b>2</b> يومان متبقيان' : '<b>' + d + '</b> أيام متبقية');
      return '<article class="soon-card' + (d > 3 ? ' mid' : '') + '"><span class="count">⏳ ' + label + '</span>' +
        '<a dir="auto" href="' + escHtml(j.href) + '">' + escHtml(j.title) + '</a>' +
        '<small dir="auto">' + escHtml(j.org) + '</small></article>';
    }).join('');
  }
  function tilesHtml(list, lang) {
    var n = {};
    list.forEach(function (j) { if (!j.expired) n[j.sector] = (n[j.sector] || 0) + 1; });
    return SECTORS.filter(function (s) { return n[s.key]; }).map(function (s) {
      return '<button type="button" class="sector s-' + s.key + '" data-sector="' + s.key + '" aria-pressed="false">' +
        '<span class="ico" aria-hidden="true">' + s.icon + '</span><b>' + escHtml(lang === 'fr' && s.fr ? s.fr : s.label) + '</b><small>' + adsText(n[s.key], lang) + '</small></button>';
    }).join('');
  }

  return {
    homeStats: homeStats,
    statsHtml: statsHtml,
    soonHtml: soonHtml,
    tilesHtml: tilesHtml,
    isSoon: isSoon,
    adsText: adsText,
    norm: norm,
    SECTORS: SECTORS,
    CITIES: CITIES.map(function (c) { return { key: c[0], label: c[1], fr: c[4] }; }),
    LEVELS: LEVELS,
    sectorOf: sectorOf,
    citiesOf: citiesOf,
    cityLabel: cityLabel,
    levelsOf: levelsOf,
    kindOf: kindOf,
    publishedIso: publishedIso,
    positionsOf: positionsOf,
    openPositions: openPositions,
    countedPositions: countedPositions,
    daysLeft: daysLeft,
    daysLeftText: daysLeftText,
    searchText: searchText,
    facetsOf: facetsOf
  };
});
