/*
 * شكل موحد لبيانات المباريات (jobs.json) — كيتخدم فالسيرفر (require) وفالمتصفح (window.JobFormat).
 *
 * الحقول الرسمية ديال كل مباراة:
 *   id, title                     (إجباريين)
 *   org                           المؤسسة المصدرة للإعلان
 *   ministry                      الوزارة / القطاع (اختياري)
 *   category, type, status        التصنيف ونوع الإعلان وحالته
 *   city, positions               مكان العمل وعدد المناصب
 *   date                          تاريخ النشر YYYY-MM-DD
 *   updatedAt                     آخر تعديل (ISO كامل)
 *   deadline                      آخر أجل YYYY-MM-DD (آخر نهار فالأجل)
 *   deadlineTime                  ساعة آخر أجل HH:MM (اختياري)
 *   deadlineNote                  نص كيتعرض بلاصة التاريخ ملي الأجل ما كيتكتبش بتاريخ واحد
 *                                 (عدة تواريخ، "حسب الإعلان الرسمي"...)
 *   examDate                      تاريخ المباراة (نص)
 *   applyUrl                      رابط الترشيح أو الإعلان الرسمي
 *   formUrl                       رابط استمارة ثانية (اختياري)
 *   details                       التفاصيل والشروط (نص)
 *   specialties                   [نص | {name, count, pdfUrl}]
 *   conditions, requirements, documents, steps   لوائح نصوص
 *   tables                        [{title, rows}]
 *   pdfs, images                  [{label, url}]
 *
 * normalizeJob كتقبل الأسماء القديمة (url, apply_url, organization, institution,
 * req, description, specializations, posts, location, pdf, pdfUrl, pdf_url, image...)
 * وكترجع غير الحقول الرسمية. هي idempotent: تطبيقها مرتين كيعطي نفس النتيجة.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.JobFormat = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var MONTHS = {
    'يناير': 1, 'جانفي': 1, 'فبراير': 2, 'فيفري': 2, 'مارس': 3,
    'أبريل': 4, 'ابريل': 4, 'أفريل': 4, 'ماي': 5, 'مايو': 5, 'يونيو': 6,
    'يوليوز': 7, 'يوليو': 7, 'غشت': 8, 'أغسطس': 8, 'اغسطس': 8,
    'شتنبر': 9, 'سبتمبر': 9, 'أكتوبر': 10, 'اكتوبر': 10,
    'نونبر': 11, 'نوفمبر': 11, 'دجنبر': 12, 'ديسمبر': 12
  };
  var MONTH_NAMES = ['يناير', 'فبراير', 'مارس', 'أبريل', 'ماي', 'يونيو', 'يوليوز', 'غشت', 'شتنبر', 'أكتوبر', 'نونبر', 'دجنبر'];
  var WEEKDAYS = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  var WEEKDAY_RE = /(?:الأحد|الاحد|الإثنين|الاثنين|الثلاثاء|الأربعاء|الاربعاء|الخميس|الجمعة|السبت)/g;
  var DATE_RE_SOURCE = '(\\d{1,2})\\s+(' + Object.keys(MONTHS).join('|') + ')\\s+(\\d{4})';
  var ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
  var TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
  var PLACEHOLDER_ORG = 'الجهة المنظمة';

  var FIELD_ORDER = [
    'id', 'title', 'org', 'ministry', 'category', 'type', 'status', 'city', 'positions',
    'date', 'updatedAt', 'deadline', 'deadlineTime', 'deadlineNote', 'examDate',
    'applyUrl', 'formUrl', 'details', 'specialties', 'conditions', 'requirements',
    'documents', 'steps', 'tables', 'pdfs', 'images'
  ];

  // أسماء قديمة كتتجمع فالحقول الرسمية وكتحيد
  var LEGACY_FIELDS = [
    'organization', 'institution', 'location', 'posts', 'deadlineDate', 'url', 'apply_url', 'form_url',
    'req', 'description', 'specializations', 'pdf', 'pdfUrl', 'pdf_url', 'pdfLabel', 'has_pdf', 'image', 'photo'
  ];

  function pad2(n) { return (n < 10 ? '0' : '') + n; }

  function str(v) {
    if (v === undefined || v === null) return '';
    return typeof v === 'string' ? v.trim() : (typeof v === 'number' ? String(v) : '');
  }

  function firstStr() {
    for (var i = 0; i < arguments.length; i++) {
      var s = str(arguments[i]);
      if (s) return s;
    }
    return '';
  }

  function isValidIso(iso) {
    if (!ISO_DATE_RE.test(String(iso || ''))) return false;
    var p = iso.split('-').map(Number);
    var d = new Date(Date.UTC(p[0], p[1] - 1, p[2]));
    return d.getUTCFullYear() === p[0] && d.getUTCMonth() === p[1] - 1 && d.getUTCDate() === p[2];
  }

  // كل التواريخ الكاملة (نهار شهر عام) اللي فالنص، بصيغة YYYY-MM-DD
  function parseArabicDates(text) {
    var out = [];
    var re = new RegExp(DATE_RE_SOURCE, 'g');
    var m;
    while ((m = re.exec(String(text || ''))) !== null) {
      var iso = m[3] + '-' + pad2(MONTHS[m[2]]) + '-' + pad2(Number(m[1]));
      if (isValidIso(iso)) out.push(iso);
    }
    // حتى الصيغة بالأرقام: 25/12/2026
    var num = /(?:^|[^\d\/])(\d{1,2})\/(\d{1,2})\/(\d{4})(?!\d)/g;
    while ((m = num.exec(String(text || ''))) !== null) {
      var iso2 = m[3] + '-' + pad2(Number(m[2])) + '-' + pad2(Number(m[1]));
      if (isValidIso(iso2)) out.push(iso2);
    }
    return out;
  }

  function parseTime(text) {
    var m = /(\d{1,2})\s*[:hH]\s*(\d{2})/.exec(String(text || ''));
    if (!m) return '';
    var t = pad2(Number(m[1])) + ':' + m[2];
    return TIME_RE.test(t) ? t : '';
  }

  var MONTH_NAMES_FR = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
  var WEEKDAYS_FR = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];

  function formatDate(iso, lang) {
    if (!isValidIso(iso)) return '';
    var p = iso.split('-').map(Number);
    if (lang === 'fr') return (p[2] === 1 ? '1er' : p[2]) + ' ' + MONTH_NAMES_FR[p[1] - 1] + ' ' + p[0];
    return p[2] + ' ' + MONTH_NAMES[p[1] - 1] + ' ' + p[0];
  }

  function weekdayOf(iso, lang) {
    if (!isValidIso(iso)) return '';
    return (lang === 'fr' ? WEEKDAYS_FR : WEEKDAYS)[new Date(iso + 'T00:00:00Z').getUTCDay()];
  }

  // النص اللي كيتعرض للزوار فخانة "آخر أجل"
  // (deadlineNote نص الإعلان نفسه، يبقى كما هو في اللغتين)
  function formatDeadline(job, lang) {
    if (!job) return '';
    var note = str(job.deadlineNote);
    if (note) return note;
    if (!isValidIso(job.deadline)) return str(job.deadline);
    var text = weekdayOf(job.deadline, lang) + ' ' + formatDate(job.deadline, lang);
    if (TIME_RE.test(str(job.deadlineTime))) text += (lang === 'fr' ? ' à ' : ' على الساعة ') + job.deadlineTime;
    return text;
  }

  // بداية نهار آخر أجل (UTC) بالميلي ثانية، أو null
  function deadlineTs(job) {
    if (!job || !isValidIso(job.deadline)) return null;
    return Date.parse(job.deadline + 'T00:00:00Z');
  }

  // كيحول نص الأجل القديم لـ {deadline, deadlineTime, deadlineNote}
  // التاريخ هو أبعد تاريخ فالنص. النص كيتحفظ كملاحظة غير إلا كان فيه شي حاجة ما كيعبر عليها التاريخ والساعة.
  function parseDeadlineText(text) {
    var raw = str(text);
    var out = { deadline: '', deadlineTime: '', deadlineNote: '' };
    if (!raw) return out;
    if (isValidIso(raw)) { out.deadline = raw; return out; }
    var dates = parseArabicDates(raw);
    if (!dates.length) { out.deadlineNote = raw; return out; }
    dates.sort();
    out.deadline = dates[dates.length - 1];
    out.deadlineTime = parseTime(raw);
    var rest = raw
      .replace(new RegExp(DATE_RE_SOURCE, 'g'), '')
      .replace(/\d{1,2}\/\d{1,2}\/\d{4}/g, '')
      .replace(WEEKDAY_RE, '')
      .replace(/(?:على\s+)?(?:الساعة\s+)?\d{1,2}\s*[:hH]\s*\d{2}/g, '')
      .replace(/[\s.,،\-–—:]+/g, '');
    if (dates.length > 1 || rest) out.deadlineNote = raw;
    return out;
  }

  // "المؤسسة: مباراة... آخر أجل للترشيح هو 30 دجنبر 2026" -> "30 دجنبر 2026" (ولا '' إلا ما كانش)
  function afterDeadlineWord(text) {
    var m = /آخر أجل(?:\s+للترشيح)?(?:\s+هو)?\s*:?\s*([\s\S]+)$/.exec(str(text));
    return m ? m[1].trim() : '';
  }

  function toLinkList(list) {
    var out = [];
    function add(url, label) {
      var u = str(url);
      if (!u) return;
      for (var i = 0; i < out.length; i++) if (out[i].url === u) return;
      out.push({ label: str(label), url: u });
    }
    for (var i = 0; i < list.length; i++) {
      var item = list[i];
      if (typeof item === 'string') add(item, '');
      else if (item && typeof item === 'object') {
        add(item.url || item.pdfUrl || item.pdf_url || item.link || item.href, item.label || item.title || item.name);
      }
    }
    return out;
  }

  function nonEmptyArray(v) {
    if (!Array.isArray(v)) return null;
    var a = v.filter(function (x) {
      return x !== null && x !== undefined && !(typeof x === 'string' && !x.trim());
    });
    return a.length ? a : null;
  }

  function normalizeJob(raw) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return raw;
    var j = {};

    j.id = str(raw.id) || raw.id;
    j.title = str(raw.title) || raw.title;

    var orgName = firstStr(raw.org, raw.organization, raw.institution);
    if (orgName === PLACEHOLDER_ORG) orgName = firstStr(raw.organization, raw.institution);
    if (!orgName || orgName === PLACEHOLDER_ORG) orgName = str(raw.ministry);
    if (orgName && orgName !== PLACEHOLDER_ORG) j.org = orgName;
    if (str(raw.ministry)) j.ministry = str(raw.ministry);

    ['category', 'type', 'status'].forEach(function (k) { if (str(raw[k])) j[k] = str(raw[k]); });

    var city = firstStr(raw.city, raw.location);
    if (city) j.city = city;
    if (typeof raw.positions === 'number') j.positions = raw.positions;
    else {
      var pos = firstStr(raw.positions, raw.posts);
      if (pos) j.positions = /^\d+$/.test(pos) ? Number(pos) : pos;
    }

    if (isValidIso(str(raw.date))) j.date = str(raw.date);
    if (str(raw.updatedAt)) j.updatedAt = str(raw.updatedAt);

    // آخر أجل: التاريخ المختار (deadlineDate القديم) كيغلب على النص
    var dl;
    if (isValidIso(str(raw.deadline))) {
      dl = { deadline: str(raw.deadline), deadlineTime: str(raw.deadlineTime), deadlineNote: str(raw.deadlineNote) };
    } else {
      dl = parseDeadlineText(raw.deadline);
      if (isValidIso(str(raw.deadlineDate))) {
        dl.deadline = str(raw.deadlineDate);
        if (!dl.deadlineNote && str(raw.deadline) && parseArabicDates(raw.deadline).indexOf(dl.deadline) === -1) {
          dl.deadlineNote = str(raw.deadline);
        }
      }
      if (str(raw.deadlineTime)) dl.deadlineTime = str(raw.deadlineTime);
      if (str(raw.deadlineNote)) dl.deadlineNote = str(raw.deadlineNote);
    }
    // الأجل مكتوب غير فالملاحظة ولا فالعنوان: كنخرجو منو التاريخ، باش المباراة تسالي فوقتها
    // وGoogle يعرف آخر أجل (validThrough)
    if (!dl.deadline) {
      var fromText = parseDeadlineText(afterDeadlineWord(dl.deadlineNote) || dl.deadlineNote);
      if (!fromText.deadline && !dl.deadlineNote) fromText = parseDeadlineText(afterDeadlineWord(raw.title));
      if (fromText.deadline) {
        dl = { deadline: fromText.deadline, deadlineTime: fromText.deadlineTime || dl.deadlineTime, deadlineNote: fromText.deadlineNote };
      }
    }
    if (dl.deadline) j.deadline = dl.deadline;
    if (dl.deadline && TIME_RE.test(dl.deadlineTime)) j.deadlineTime = dl.deadlineTime;
    if (dl.deadlineNote) j.deadlineNote = dl.deadlineNote;

    if (str(raw.examDate)) j.examDate = str(raw.examDate);

    var applyUrl = firstStr(raw.applyUrl, raw.apply_url, raw.url);
    var formUrl = firstStr(raw.formUrl, raw.form_url);
    if (!formUrl) {
      // رابط قديم مختلف على رابط الترشيح كيولي رابط الاستمارة باش ما يضيعش
      [raw.apply_url, raw.url].forEach(function (u) {
        if (!formUrl && str(u) && str(u) !== applyUrl) formUrl = str(u);
      });
    }
    if (applyUrl) j.applyUrl = applyUrl;
    if (formUrl && formUrl !== applyUrl) j.formUrl = formUrl;

    // التفاصيل: أطول نص بين الأسماء القديمة (هو اللي كان كيبان للزوار)
    var details = '';
    [raw.details, raw.req, raw.description].forEach(function (t) {
      if (typeof t === 'string' && t.trim().length > details.length) details = t.trim();
    });
    if (details) j.details = details;

    var specs = nonEmptyArray(raw.specialties) || nonEmptyArray(raw.specializations);
    if (specs) j.specialties = specs;
    ['conditions', 'requirements', 'documents', 'steps'].forEach(function (k) {
      var a = nonEmptyArray(raw[k]);
      if (a) j[k] = a;
    });
    var tables = nonEmptyArray(raw.tables);
    if (tables) j.tables = tables;

    var pdfs = toLinkList([].concat(
      Array.isArray(raw.pdfs) ? raw.pdfs : [],
      [{ url: raw.pdf, label: raw.pdfLabel }, { url: raw.pdfUrl, label: raw.pdfLabel }, { url: raw.pdf_url, label: raw.pdfLabel }]
    ));
    if (pdfs.length) j.pdfs = pdfs;
    var images = toLinkList([].concat(
      Array.isArray(raw.images) ? raw.images : [],
      [{ url: raw.image, label: '' }, { url: raw.photo, label: '' }]
    ));
    if (images.length) j.images = images;

    // ترتيب ثابت للحقول، وأي حقل آخر ماشي معروف كيبقى فالأخير باش ما يضيعش
    var ordered = {};
    FIELD_ORDER.forEach(function (k) { if (k in j) ordered[k] = j[k]; });
    Object.keys(raw).forEach(function (k) {
      if (FIELD_ORDER.indexOf(k) === -1 && LEGACY_FIELDS.indexOf(k) === -1) ordered[k] = raw[k];
    });
    return ordered;
  }

  function normalizeJobs(list) {
    return Array.isArray(list) ? list.map(normalizeJob) : [];
  }

  return {
    FIELD_ORDER: FIELD_ORDER,
    LEGACY_FIELDS: LEGACY_FIELDS,
    MONTHS: MONTHS,
    MONTH_NAMES: MONTH_NAMES,
    PLACEHOLDER_ORG: PLACEHOLDER_ORG,
    isValidIso: isValidIso,
    parseArabicDates: parseArabicDates,
    parseDeadlineText: parseDeadlineText,
    formatDate: formatDate,
    formatDeadline: formatDeadline,
    deadlineTs: deadlineTs,
    normalizeJob: normalizeJob,
    normalizeJobs: normalizeJobs
  };
});
