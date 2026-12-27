/* صانع السيرة الذاتية (CV) ورسالة الترشيح - Mobaratmaroc
 * كل شي كيخدم فالمتصفح: ما كنرسلو والو للسيرفر.
 * الأمان: كل نص ديال المستعمل كيدوز من esc() قبل ما يتزاد فالصفحة،
 * والألوان كتقبل غير صيغة #rrggbb، والصورة كتعاود ترسم فـ canvas (JPEG). */
(function () {
  'use strict';

  // لغة الواجهة = لغة الصفحة (/cv بالعربية، /fr/cv بالفرنسية). لغة الوثيقة نفسها فـ state.lang
  var UI = document.documentElement.lang === 'fr' ? 'fr' : 'ar';
  function tr(ar, fr) { return UI === 'fr' ? fr : ar; }

  var STORE = 'mm_cv_v2', OLD_STORE = 'mm_cv_v1', PHOTO_KEY = 'mm_cv_photo';
  var PAGE_H = 1123, PAGE_W = 794;
  var MAX = 4000; // أقصى طول لأي حقل نصي

  var COLORS = ['#1e3d59', '#0a5c45', '#1565c0', '#0e7490', '#6d28d9', '#8e2c48', '#b42318', '#b45309', '#8a6414', '#37474f', '#111827'];
  var FONTS = { plex: 'CV Plex', cairo: 'CV Cairo', amiri: 'CV Amiri' };
  var TPLS = [
    { id: 'prime', ar: 'احترافي', fr: 'Professionnel', tag: tr('موصى به', 'Recommandé') },
    { id: 'modern', ar: 'عصري', fr: 'Moderne' },
    { id: 'executive', ar: 'تنفيذي', fr: 'Exécutif' },
    { id: 'creative', ar: 'إبداعي', fr: 'Créatif' },
    { id: 'timeline', ar: 'خط زمني', fr: 'Chronologie' },
    { id: 'elegant', ar: 'أنيق', fr: 'Élégant' },
    { id: 'classic', ar: 'كلاسيكي', fr: 'Classique' },
    { id: 'ats', ar: 'بسيط رسمي', fr: 'Sobre (ATS)', tag: tr('للإدارة', 'Administration') }
  ];
  var TPL_IDS = TPLS.map(function (t) { return t.id; });
  // قوالب تحيدات: اللي كان خدام بيها كيتحل عندو الـ CV بالقالب الجديد بلا ما يضيع والو
  var OLD_TPLS = { zellige: 'prime' };
  var SIDE_TPLS = { modern: 1, creative: 1, executive: 1 };
  var SEC_KEYS = ['summary', 'exp', 'edu', 'skills', 'langs', 'certs', 'vol', 'interests', 'refs'];
  var SIDE_SECS = { skills: 1, langs: 1, interests: 1, refs: 1 };

  var T = {
    ar: { summary: 'نبذة', edu: 'التكوين والدبلومات', exp: 'التجربة المهنية', skills: 'المهارات', langs: 'اللغات', interests: 'الاهتمامات', contact: 'الاتصال', certs: 'الشهادات والتكوينات', vol: 'الأنشطة والعمل التطوعي', refs: 'المراجع', subj: 'الموضوع:', born: 'تاريخ الازدياد', lvl: ['', 'مبتدئ', 'متوسط', 'جيد', 'جيد جدا', 'ممتاز'], llvl: ['', 'مبتدئ', 'متوسط', 'جيد', 'متقدم', 'لغة أم'] },
    fr: { summary: 'Profil', edu: 'Formation', exp: 'Expérience professionnelle', skills: 'Compétences', langs: 'Langues', interests: "Centres d'intérêt", contact: 'Contact', certs: 'Certifications', vol: 'Activités & bénévolat', refs: 'Références', subj: 'Objet :', born: 'Né(e) le', lvl: ['', 'Débutant', 'Intermédiaire', 'Bon', 'Très bon', 'Expert'], llvl: ['', 'Débutant', 'Intermédiaire', 'Bon', 'Courant', 'Langue maternelle'] },
    en: { summary: 'Profile', edu: 'Education', exp: 'Work Experience', skills: 'Skills', langs: 'Languages', interests: 'Interests', contact: 'Contact', certs: 'Certifications & Training', vol: 'Activities & Volunteering', refs: 'References', subj: 'Subject:', born: 'Date of birth:', lvl: ['', 'Beginner', 'Intermediate', 'Good', 'Very good', 'Expert'], llvl: ['', 'Beginner', 'Intermediate', 'Good', 'Fluent', 'Native'] }
  };
  var SEC_UI = UI === 'fr'
    ? { summary: 'Profil', exp: 'Expérience', edu: 'Formation', skills: 'Compétences', langs: 'Langues', certs: 'Certifications', vol: 'Activités et bénévolat', interests: 'Centres d’intérêt', refs: 'Références' }
    : { summary: 'النبذة', exp: 'التجربة المهنية', edu: 'التكوين', skills: 'المهارات', langs: 'اللغات', certs: 'الدورات والتكوينات', vol: 'الأنشطة والتطوع', interests: 'الاهتمامات', refs: 'المراجع' };

  // نص حسب لغة الوثيقة
  function byLang(lang, ar, fr, en) { return lang === 'fr' ? fr : lang === 'en' ? en : ar; }
  function blankItem() { return { a: '', b: '', c: '', d: '' }; }
  function fresh() {
    return {
      v: 2, doc: 'cv', lang: UI, tpl: 'prime', color: COLORS[0], font: 'plex', fs: 100, sp: 100, shape: 'round', keepPhoto: false,
      name: '', title: '', phone: '', email: '', city: '', link: '', birth: '', extra: '',
      summary: '', edu: [blankItem()], exp: [blankItem()], certs: [], vol: [],
      skills: [], langs: [], interests: '', refs: '',
      order: SEC_KEYS.slice(), hidden: {},
      letter: { to: '', org: '', place: '', date: '', subject: '', body: '' }
    };
  }
  var state = fresh();
  var photo = '';

  /* ---------- أدوات ---------- */
  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function str(v) { return typeof v === 'string' ? v.slice(0, MAX) : (typeof v === 'number' ? String(v) : ''); }
  function lines(s) { return String(s || '').split(/[\n,،;]+/).map(function (x) { return x.trim(); }).filter(Boolean); }
  function isHex(c) { return typeof c === 'string' && /^#[0-9a-fA-F]{6}$/.test(c); }
  function clampN(v, lo, hi, d) { v = Number(v); return isFinite(v) ? Math.min(hi, Math.max(lo, Math.round(v))) : d; }
  var toastT;
  function toast(msg) {
    var t = $('cvToast'); t.textContent = msg; t.classList.add('on');
    clearTimeout(toastT); toastT = setTimeout(function () { t.classList.remove('on'); }, 2600);
  }

  /* ---------- تنظيف البيانات (من التخزين أو من ملف) ---------- */
  function cleanItems(arr, keepEmpty) {
    if (!Array.isArray(arr)) return keepEmpty ? [blankItem()] : [];
    var out = arr.slice(0, 30).map(function (it) {
      it = it || {};
      return { a: str(it.a), b: str(it.b), c: str(it.c), d: str(it.d) };
    });
    return out.length || !keepEmpty ? out : [blankItem()];
  }
  function cleanLevels(arr) {
    if (typeof arr === 'string') return lines(arr).slice(0, 40).map(parseLevelLine);
    if (!Array.isArray(arr)) return [];
    return arr.slice(0, 40).map(function (x) { x = x || {}; return { n: str(x.n).slice(0, 120), l: clampN(x.l, 0, 5, 0) }; });
  }
  function parseLevelLine(line) {
    var m = line.split(/\s*[:：]\s*/);
    return { n: m[0].slice(0, 120), l: 0, note: m[1] || '' };
  }
  function sanitize(s) {
    var o = fresh();
    if (!s || typeof s !== 'object') return o;
    ['name', 'title', 'phone', 'email', 'city', 'link', 'birth', 'extra', 'summary', 'interests', 'refs'].forEach(function (k) { o[k] = str(s[k]); });
    o.doc = s.doc === 'letter' ? 'letter' : 'cv';
    o.lang = T[s.lang] ? s.lang : 'ar';
    var tpl = OLD_TPLS[s.tpl] || s.tpl;
    o.tpl = TPL_IDS.indexOf(tpl) >= 0 ? tpl : o.tpl;
    o.color = isHex(s.color) ? s.color : o.color;
    o.font = FONTS[s.font] ? s.font : 'plex';
    o.fs = clampN(s.fs, 78, 120, 100);
    o.sp = clampN(s.sp, 60, 140, 100);
    o.shape = ['round', 'square', 'none'].indexOf(s.shape) >= 0 ? s.shape : 'round';
    o.keepPhoto = s.keepPhoto === true;
    o.edu = cleanItems(s.edu, true); o.exp = cleanItems(s.exp, true);
    o.certs = cleanItems(s.certs, false); o.vol = cleanItems(s.vol, false);
    o.skills = cleanLevels(s.skills); o.langs = cleanLevels(s.langs);
    // اللغات القديمة كانت "العربية: لغة أم" -> نحاولو نفهمو المستوى
    o.langs.forEach(function (x) {
      if (x.note) {
        var n = x.note.toLowerCase();
        x.l = /أم|maternelle|native/.test(n) ? 5 : /ممتاز|courant|fluent|متقدم/.test(n) ? 4 : /جيد|bon|good/.test(n) ? 3 : /متوسط|moyen|interm/.test(n) ? 2 : 1;
      }
      delete x.note;
    });
    o.skills.forEach(function (x) { delete x.note; });
    if (Array.isArray(s.order)) {
      var ord = s.order.filter(function (k, i, a) { return SEC_KEYS.indexOf(k) >= 0 && a.indexOf(k) === i; });
      SEC_KEYS.forEach(function (k) { if (ord.indexOf(k) < 0) ord.push(k); });
      o.order = ord;
    }
    if (s.hidden && typeof s.hidden === 'object') SEC_KEYS.forEach(function (k) { if (s.hidden[k] === true) o.hidden[k] = true; });
    var L = s.letter || {};
    ['to', 'org', 'place', 'date', 'subject', 'body'].forEach(function (k) { o.letter[k] = str(L[k]); });
    return o;
  }

  /* ---------- تراجع / إعادة (فالذاكرة فقط، كيتمسح ملي تتسد الصفحة) ---------- */
  var hist = [], hpos = -1, htime = 0, hkey = '';
  function record(key) {
    var j = JSON.stringify(state), cur = hist[hpos], now = Date.now();
    if (cur && cur.j === j && cur.p === photo) return;
    hist.length = hpos + 1;
    // الكتابة المتواصلة فنفس الخانة = خطوة وحدة
    if (key && key === hkey && now - htime < 1500 && hpos > 0) hist[hpos] = { j: j, p: photo };
    else { hist.push({ j: j, p: photo }); if (hist.length > 80) hist.shift(); hpos = hist.length - 1; }
    hkey = key || ''; htime = now;
    histButtons();
  }
  function histButtons() {
    Array.prototype.forEach.call(document.querySelectorAll('[data-hist]'), function (b) { b.disabled = b.dataset.hist === 'undo' ? hpos <= 0 : hpos >= hist.length - 1; });
  }
  function travel(dir) {
    var h = hist[hpos + dir]; if (!h) return;
    hpos += dir; hkey = '';
    state = sanitize(JSON.parse(h.j)); photo = h.p;
    closePop(); syncForm(); store(); histButtons();
  }

  function save(key) { record(key); store(); }
  function store() {
    try {
      localStorage.setItem(STORE, JSON.stringify(state));
      if (state.keepPhoto && photo) localStorage.setItem(PHOTO_KEY, photo); else localStorage.removeItem(PHOTO_KEY);
    } catch (e) {}
  }
  function load() {
    try {
      var raw = localStorage.getItem(STORE) || localStorage.getItem(OLD_STORE);
      if (raw) state = sanitize(JSON.parse(raw));
      var p = localStorage.getItem(PHOTO_KEY);
      if (state.keepPhoto && p && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(p)) photo = p;
    } catch (e) { state = fresh(); }
  }

  /* ---------- أيقونات صغيرة ---------- */
  var ICON = {
    phone: 'M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1z',
    email: 'M20 4H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2zm0 4-8 5-8-5V6l8 5 8-5z',
    city: 'M12 2a7 7 0 0 0-7 7c0 5.2 7 13 7 13s7-7.8 7-13a7 7 0 0 0-7-7zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5z',
    link: 'M10.6 13.4a1 1 0 0 0 1.4 0l4-4a3 3 0 0 0-4.2-4.2l-1.5 1.5 1.4 1.4 1.5-1.5a1 1 0 0 1 1.4 1.4l-4 4a1 1 0 0 0 0 1.4zm2.8-2.8a1 1 0 0 0-1.4 0l-4 4a3 3 0 0 0 4.2 4.2l1.5-1.5-1.4-1.4-1.5 1.5a1 1 0 0 1-1.4-1.4l4-4a1 1 0 0 0 0-1.4z',
    birth: 'M19 4h-1V2h-2v2H8V2H6v2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2zm0 16H5V9h14z',
    extra: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm1 15h-2v-6h2zm0-8h-2V7h2z'
  };
  function ico(k) { return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + ICON[k] + '"/></svg>'; }

  /* ---------- رسم الـ CV ---------- */
  // فالمعاينة: كل نص عندو عنوان (data-e) باش يتكتب نيشان فوق الورقة. فالـ PDF والصور المصغرة: بلا والو.
  var EDIT = false;
  function ghost(path) {
    var p = path.split('.'), l = state.lang, k = p.length === 3 ? p[0] + '.' + p[2] : path;
    var G = {
      name: ['الاسم الكامل', 'Prénom Nom', 'Full name'], title: ['المنصب أو التخصص', 'Poste ou spécialité', 'Job title'],
      phone: ['الهاتف', 'Téléphone', 'Phone'], email: ['البريد الإلكتروني', 'E-mail', 'Email'], city: ['المدينة', 'Ville', 'City'],
      summary: ['اكتب هنا نبذة من جملتين أو ثلاث عن مسارك وما تبحث عنه', 'Présentez-vous ici en 2 à 3 phrases', 'Introduce yourself here in 2 to 3 sentences'],
      'exp.a': ['المنصب', 'Poste', 'Position'], 'exp.b': ['المؤسسة، المدينة', 'Organisme, ville', 'Organisation, city'], 'exp.c': ['المدة', 'Période', 'Dates'], 'exp.d': ['المهام، كل مهمة في سطر', 'Missions, une par ligne', 'Tasks, one per line'],
      'edu.a': ['الشهادة', 'Diplôme', 'Degree'], 'edu.b': ['المؤسسة، المدينة', 'Établissement, ville', 'School, city'], 'edu.c': ['السنة', 'Année', 'Year'], 'edu.d': ['تفاصيل', 'Détails', 'Details'],
      'skills.n': ['مهارة', 'Compétence', 'Skill'], 'langs.n': ['لغة', 'Langue', 'Language'],
      'letter.to': ['المرسل إليه', 'Destinataire', 'Recipient'], 'letter.org': ['المؤسسة', 'Organisme', 'Organisation'], 'letter.place': ['المدينة', 'Ville', 'City'], 'letter.date': ['التاريخ', 'Date', 'Date'],
      'letter.subject': ['موضوع الرسالة', 'Objet de la lettre', 'Subject of the letter'], 'letter.body': ['اكتب نص الرسالة هنا', 'Écrivez votre lettre ici', 'Write your letter here']
    }[k];
    return G ? byLang(l, G[0], G[1], G[2]) : '';
  }
  function at(path) { return EDIT ? ' data-e="' + path + '" data-ph="' + esc(ghost(path)) + '"' : ''; }
  // خانة خاوية: كتبان غير فالمعاينة كنص رمادي "اكتب هنا"
  function show(v) { return v || EDIT; }

  function contactsHtml(s) {
    var t = T[s.lang];
    return ['phone', 'email', 'city', 'link', 'birth', 'extra'].filter(function (k) { return s[k] || (EDIT && (k === 'phone' || k === 'email' || k === 'city')); }).map(function (k) {
      return '<span' + (s[k] ? '' : ' class="gh"') + '>' + ico(k) + '<span class="v">' + (k === 'birth' ? esc(t.born) + ' ' : '') + '<mm-v' + at(k) + '>' + esc(s[k]) + '</mm-v></span></span>';
    }).join('');
  }
  function descHtml(d, path) {
    var ls = String(d || '').split(/\n+/).map(function (x) { return x.replace(/^\s*[-•·*]\s*/, '').trim(); }).filter(Boolean);
    if (!ls.length) return EDIT && /^exp/.test(path) ? '<div class="it-d gh"' + at(path) + '></div>' : '';
    if (ls.length === 1 && !/^\s*[-•·*]/.test(d)) return '<div class="it-d"' + at(path) + '>' + esc(ls[0]) + '</div>';
    return '<div class="it-d"' + at(path) + '><ul>' + ls.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>';
  }
  function itemsHtml(arr, k) {
    var g = EDIT && (k === 'exp' || k === 'edu');
    return arr.map(function (it, i) {
      var p = k + '.' + i + '.', filled = it.a || it.b || it.c || it.d;
      if (!filled && !g) return '';
      return '<div class="it' + (filled ? '' : ' gh') + '"><div class="it-h"><span' + at(p + 'a') + '>' + esc(it.a) + '</span>' + (it.c || g ? '<span class="it-p' + (it.c ? '' : ' gh') + '"' + at(p + 'c') + '>' + esc(it.c) + '</span>' : '') + '</div>' +
        (it.b || g ? '<div class="it-s' + (it.b ? '' : ' gh') + '"' + at(p + 'b') + '>' + esc(it.b) + '</div>' : '') + descHtml(it.d, p + 'd') + '</div>';
    }).join('');
  }
  function levelsHtml(arr, names, asBars, k) {
    if (!arr.some(function (x) { return x.n; })) return EDIT ? '<div class="tags gh"><span' + at(k + '.0.n') + '></span></div>' : '';
    var withLvl = arr.some(function (x) { return x.n && x.l > 0; });
    if (!withLvl && !asBars) return '<div class="tags">' + arr.map(function (x, i) { return x.n || EDIT ? '<span' + (x.n ? '' : ' class="gh"') + at(k + '.' + i + '.n') + '>' + esc(x.n) + '</span>' : ''; }).join('') + '</div>';
    return arr.map(function (x, i) {
      if (!x.n && !EDIT) return '';
      return '<div class="sk' + (x.n ? '' : ' gh') + '"><div class="sk-n"><span' + at(k + '.' + i + '.n') + '>' + esc(x.n) + '</span>' + (x.l ? '<em>' + esc(names[x.l]) + '</em>' : '') + '</div>' +
        (x.l ? '<div class="bar"><i style="width:' + (x.l * 20) + '%"></i></div>' : '') + '</div>';
    }).join('');
  }
  function sectionHtml(s, k) {
    var t = T[s.lang], body = '', empty = false;
    if (s.hidden[k]) return '';
    if (k === 'summary') { empty = !s.summary; body = show(s.summary) ? '<p class="txt"' + at(k) + '>' + esc(s.summary) + '</p>' : ''; }
    else if (k === 'exp' || k === 'edu' || k === 'vol' || k === 'certs') { empty = !s[k].some(function (x) { return x.a || x.b || x.c || x.d; }); body = itemsHtml(s[k], k); }
    else if (k === 'skills' || k === 'langs') { empty = !s[k].some(function (x) { return x.n; }); body = levelsHtml(s[k], k === 'langs' ? t.llvl : t.lvl, k === 'langs', k); }
    else if (k === 'interests') { var i = lines(s.interests); body = i.length ? '<p class="txt"' + at(k) + '>' + i.map(esc).join(' · ') + '</p>' : ''; }
    else if (k === 'refs') body = s.refs ? '<p class="ref"' + at(k) + '>' + esc(s.refs) + '</p>' : '';
    if (!body) return '';
    return '<section class="sec sec-' + k + (empty ? ' gh' : '') + '"><h2>' + esc(t[k]) + '</h2>' + body + '</section>';
  }
  function nameHtml(s, split) {
    var n = esc(s.name);
    if (!split) return n;
    var p = String(s.name).trim().split(/\s+/);
    if (p.length < 2) return n;
    return esc(p[0]) + ' <b>' + esc(p.slice(1).join(' ')) + '</b>';
  }
  function nmTag(s, split) { return '<h1 class="nm' + (s.name ? '' : ' gh') + '"' + at('name') + '>' + nameHtml(s, split) + '</h1>'; }
  function ttlTag(s, always) { return s.title || EDIT || always ? '<div class="ttl' + (s.title ? '' : ' gh') + '"' + at('title') + '>' + esc(s.title) + '</div>' : ''; }
  function hasContent(s) {
    return !!(s.name || s.title || s.summary || s.phone || s.email || s.edu.concat(s.exp).some(function (x) { return x.a || x.b || x.c || x.d; }) || s.skills.length || s.langs.length);
  }

  function cvHtml(s, tpl, pic) {
    var ph = (pic && s.shape !== 'none' && tpl !== 'ats') ? '<img class="ph' + (s.shape === 'round' ? ' round' : '') + '" src="' + pic + '" alt="">' : '';
    var ct = contactsHtml(s);
    var secs = s.order.slice();
    var all = function (list) { return list.map(function (k) { return sectionHtml(s, k); }).join(''); };
    var t = T[s.lang];
    if (SIDE_TPLS[tpl]) {
      var sideKeys = secs.filter(function (k) { return SIDE_SECS[k]; });
      var mainKeys = secs.filter(function (k) { return !SIDE_SECS[k]; });
      var contactSec = ct ? '<section class="sec sec-contact"><h2>' + esc(t.contact) + '</h2><div class="ct">' + ct + '</div></section>' : '';
      if (tpl === 'executive') {
        return '<div class="pg"><header class="hd">' + ph + '<div>' + nmTag(s) + ttlTag(s, true) + '<div class="ct">' + ct + '</div></div></header>' +
          '<div class="body"><div class="main">' + all(mainKeys) + '</div><aside class="side">' + all(sideKeys) + '</aside></div></div>';
      }
      if (tpl === 'creative') {
        return '<div class="pg"><div class="main">' + nmTag(s, true) + ttlTag(s) + all(mainKeys) + '</div>' +
          '<aside class="side">' + (ph || '<div class="nopic"></div>') + contactSec + all(sideKeys) + '</aside></div>';
      }
      return '<div class="pg"><aside class="side">' + ph + contactSec + all(sideKeys) + '</aside><div class="main">' + nmTag(s) + ttlTag(s, true) + all(mainKeys) + '</div></div>';
    }
    var inner = nmTag(s, tpl === 'timeline') + ttlTag(s) + '<div class="ct">' + ct + '</div>';
    var head = '<header class="hd">' + ph + (tpl === 'elegant' ? inner : '<div>' + inner + '</div>') + '</header>';
    // فالقوالب ديال عمود واحد: المهارات واللغات جنب لجنب باش يبقى الـ CV فصفحة وحدة
    var body = '', pairKeys = secs.filter(function (x) { return x === 'skills' || x === 'langs'; }), pairs = '';
    secs.forEach(function (k) {
      if (pairKeys.indexOf(k) >= 0) {
        pairs += sectionHtml(s, k);
        if (k === pairKeys[pairKeys.length - 1] && pairs) { body += pairs.split('<section').length > 2 ? '<div class="cols">' + pairs + '</div>' : pairs; }
      } else body += sectionHtml(s, k);
    });
    if (tpl === 'prime') return '<div class="pg">' + head + '<div class="cnt">' + body + '</div></div>';
    return '<div class="pg">' + head + body + '</div>';
  }

  function letterHtml(s) {
    var L = s.letter, t = T[s.lang];
    var ct = ['phone', 'email', 'city'].filter(function (k) { return show(s[k]); }).map(function (k) { return '<span' + (s[k] ? '' : ' class="gh"') + '>' + ico(k) + '<span class="v"><mm-v' + at(k) + '>' + esc(s[k]) + '</mm-v></span></span>'; }).join('');
    var v = function (k) { return show(L[k]) ? '<mm-v' + (L[k] ? '' : ' class="gh"') + at('letter.' + k) + '>' + esc(L[k]) + '</mm-v>' : ''; };
    return '<div class="pg"><header class="lh"><div>' + nmTag(s) + ttlTag(s) + '</div><div class="ct">' + ct + '</div></header>' +
      '<div class="lb"><div class="meta"><div class="to">' + [v('to'), v('org')].filter(Boolean).join('\n') + '</div><div class="dt">' + [v('place'), v('date')].filter(Boolean).join(byLang(s.lang, ' في ', ', le ', ', ')) + '</div></div>' +
      (show(L.subject) ? '<div class="subj' + (L.subject ? '' : ' gh') + '"><b>' + esc(t.subj) + '</b> ' + v('subject') + '</div>' : '') +
      '<div class="body' + (L.body ? '' : ' gh') + '"' + at('letter.body') + '>' + esc(L.body) + '</div><div class="sig">' + esc(s.name) + '<small>' + byLang(s.lang, 'الإمضاء', 'Signature', 'Signature') + '</small></div></div></div>';
  }

  function applySheet(sheet, s, tpl) {
    sheet.className = 'sheet t-' + tpl;
    sheet.dir = s.lang === 'ar' ? 'rtl' : 'ltr';
    sheet.lang = s.lang;
    sheet.style.setProperty('--ac', s.color);
    sheet.style.setProperty('--ff', '"' + FONTS[s.font] + '"');
    sheet.style.setProperty('--fs', (13.4 * s.fs / 100).toFixed(2) + 'px');
    sheet.style.setProperty('--sp', (s.sp / 100).toFixed(2));
  }

  /* ---------- "ورقة" معزولة ----------
   * الورقة كتترسم داخل shadow DOM مسدود، باش إضافات الوضع الليلي فالمتصفح
   * (Dark Reader وأخواتها) ما يقلبوش الأبيض لكحل ويخفيو الكتابة. */
  function makePaper(host) {
    if (host._paper) return host._paper;
    var paper;
    if (host.attachShadow) {
      var root = host.attachShadow({ mode: 'closed' });
      root.innerHTML = '<link rel="stylesheet" href="/cv-builder.css"><style>:host{display:block}</style><div class="sheet"></div>';
      paper = root.lastChild;
      // ملي يتحمل الـ CSS داخل الورقة، كنعاودو نحسبو عدد الصفحات
      root.firstChild.addEventListener('load', function () { clearTimeout(cssT); cssT = setTimeout(function () { if (SHEET) layout(); }, 30); });
    } else {
      paper = document.createElement('div'); paper.className = 'sheet'; host.appendChild(paper);
    }
    host._paper = paper;
    return paper;
  }
  var SHEET = null, cssT;

  /* ---------- المعاينة الكبيرة ---------- */
  var pages = 1;
  function render() {
    var s = state;
    EDIT = true;
    try {
      applySheet(SHEET, s, s.doc === 'letter' ? 'letter' : s.tpl);
      SHEET.innerHTML = s.doc === 'letter' ? letterHtml(s) : cvHtml(s, s.tpl, photo);
    } finally { EDIT = false; }
    SHEET.classList.add('live');
    if (!isPhone()) Array.prototype.forEach.call(SHEET.querySelectorAll('[data-e]'), function (n) {
      n.contentEditable = 'true'; n.spellcheck = false;
      n.setAttribute('role', 'textbox'); n.setAttribute('aria-label', n.dataset.ph || n.dataset.e);
    });
    layout();
    renderScore();
    scheduleThumbs();
  }
  /* تقسيم الصفحات: حتى سطر ولا عنوان ما يتقسم بين جوج صفحات. كترجع عدد الصفحات. */
  function paginate(sheet) {
    var pg = sheet.querySelector('.pg');
    if (!pg) return 1;
    Array.prototype.forEach.call(sheet.querySelectorAll('[data-pb]'), function (n) { n.style.marginTop = ''; n.removeAttribute('data-pb'); });
    sheet.style.minHeight = PAGE_H + 'px'; pg.style.minHeight = '';
    var box = sheet.getBoundingClientRect(), k = box.width / PAGE_W;
    if (!k) return 1; // المعاينة مخبية
    var count = function () { return Math.max(1, Math.ceil((pg.scrollHeight - 2) / PAGE_H)); };
    var FOOT = 30, HEAD = 40, SEL = '.sec > h2, .it, .it-h, .it-s, .it-d, .it-d li, .sk, .tags span, .txt, .ref, .meta, .subj, .sig, .ln-p';
    for (var b = 1; b < count() && b < 20; b++) {
      var line = b * PAGE_H, list = sheet.querySelectorAll(SEL), prevH2 = null;
      for (var i = 0; i < list.length; i++) {
        var n = list[i], r = n.getBoundingClientRect(), top = (r.top - box.top) / k, bot = (r.bottom - box.top) / k;
        if (n.localName === 'h2') { prevH2 = n; if (bot + 34 <= line - FOOT || top >= line + HEAD - 2) continue; }
        else if (bot <= line - FOOT || top >= line + HEAD - 2) { prevH2 = null; continue; }
        // عنصر طويل: كنقسموه من الداخل
        if (bot - top > 260 && n.localName !== 'h2') continue;
        if (n.classList.contains('it') || n.localName === 'h2' || !n.closest('.it') || (n.closest('.it').getBoundingClientRect().height / k > 260)) {
          var t = prevH2 && n !== prevH2 && prevH2.parentNode.contains(n) && prevH2.nextElementSibling && (prevH2.nextElementSibling === n || prevH2.nextElementSibling.firstElementChild === n) ? prevH2 : n;
          var tt = (t.getBoundingClientRect().top - box.top) / k, mt = parseFloat(getComputedStyle(t).marginTop) || 0;
          if (tt < line + HEAD - 2 && tt > (b - 1) * PAGE_H + HEAD) { t.style.marginTop = (mt + line + HEAD - tt) + 'px'; t.setAttribute('data-pb', ''); }
        }
        prevH2 = null;
      }
    }
    var c = count();
    sheet.style.minHeight = pg.style.minHeight = c * PAGE_H + 'px';
    return c;
  }
  function layout() {
    var sheet = SHEET, host = $('sheetHost'), box = $('pvScale'), stage = $('pvStage');
    // الخانات الخاوية (الرمادية) ما كتطلعش فالـ PDF: إلا فاتو صفحة كنخبيوهم
    sheet.classList.remove('noghost');
    pages = paginate(sheet);
    if (pages > 1) { sheet.classList.add('noghost'); pages = paginate(sheet); }
    var avail = Math.max(240, stage.clientWidth - 2 * parseFloat(getComputedStyle(stage).paddingLeft || 0));
    var k = Math.min(1, avail / PAGE_W);
    host.style.transform = 'scale(' + k + ')';
    box.style.width = PAGE_W * k + 'px';
    box.style.height = pages * PAGE_H * k + 'px';
    Array.prototype.forEach.call(box.querySelectorAll('.pbreak'), function (n) { n.remove(); });
    for (var i = 1; i < pages; i++) {
      var b = document.createElement('div');
      b.className = 'pbreak'; b.style.top = (i * PAGE_H * k) + 'px';
      b.innerHTML = '<span>' + tr('نهاية الصفحة ', 'Fin de la page ') + i + '</span>';
      box.appendChild(b);
    }
    var pc = $('pgCount');
    pc.textContent = pages === 1 ? tr('✓ صفحة واحدة', '✓ 1 page') : '' + (UI === 'fr' ? pages + ' pages' : pages === 2 ? 'صفحتان' : pages + ' صفحات');
    pc.classList.toggle('warn', pages > 1);
    $('fitBtn').hidden = pages === 1 || state.doc !== 'cv';
  }

  /* ---------- تصغير أوتوماتيكي لصفحة وحدة ---------- */
  function fitOnePage() {
    var steps = 0;
    while (pages > 1 && steps < 40) {
      if (state.sp > 70) state.sp -= 5;
      else if (state.fs > 82) state.fs -= 2;
      else break;
      steps++;
      render();
    }
    syncDesign(); save();
    toast(pages === 1 ? tr('✓ أصبحت السيرة الذاتية في صفحة واحدة', '✓ Votre CV tient sur une page') : tr('المعلومات أكثر مما تتسع له صفحة واحدة، حاول اختصار المهام', 'Trop d’informations pour une page, essayez de raccourcir les missions'));
  }

  /* ---------- قوة الـ CV ---------- */
  function renderScore() {
    var s = state, pts = 0, tips = [];
    function chk(ok, w, tip) { if (ok) pts += w; else tips.push(tip); }
    var filledExp = s.exp.filter(function (x) { return x.a; }), filledEdu = s.edu.filter(function (x) { return x.a; });
    chk(s.name, 10, tr('أضف الاسم الكامل', 'Ajoutez votre nom complet'));
    chk(s.title, 8, tr('اكتب المنصب الذي تبحث عنه (مثال: تقني في المعلوميات)', 'Indiquez le poste recherché (ex. : technicien informatique)'));
    chk(s.phone && s.email, 10, tr('أضف الهاتف والبريد الإلكتروني ليتواصلوا معك', 'Ajoutez votre téléphone et votre e-mail'));
    chk(s.city, 4, tr('أضف المدينة', 'Ajoutez votre ville'));
    chk(s.summary.length >= 80, 12, tr('اكتب نبذة من جملتين أو ثلاث (توجد جمل جاهزة)', 'Écrivez un profil de 2 à 3 phrases (phrases prêtes)'));
    chk(filledEdu.length, 14, tr('أضف شهاداتك', 'Ajoutez vos diplômes'));
    chk(filledEdu.some(function (x) { return x.c; }), 4, tr('أضف سنوات الحصول على الشهادات', 'Ajoutez les années de vos diplômes'));
    chk(filledExp.length, 12, tr('أضف تجربة أو تدريبا (التداريب تحتسب أيضا)', 'Ajoutez une expérience ou un stage (les stages comptent)'));
    chk(filledExp.some(function (x) { return x.d.length > 20; }), 8, tr('صف المهام التي قمت بها في تجربتك', 'Décrivez vos missions'));
    chk(s.skills.filter(function (x) { return x.n; }).length >= 4, 8, tr('أضف 4 مهارات على الأقل', 'Ajoutez au moins 4 compétences'));
    chk(s.langs.filter(function (x) { return x.n; }).length >= 2, 6, tr('أضف اللغات ومستواك فيها', 'Ajoutez vos langues et votre niveau'));
    chk(pages === 1, 4, tr('اجعل السيرة الذاتية في صفحة واحدة', 'Faites tenir le CV sur une page'));
    var p = Math.min(100, pts);
    var ring = $('scoreRing');
    ring.style.setProperty('--p', p);
    ring.style.setProperty('--c', p >= 80 ? '#12a374' : p >= 50 ? '#d69e2e' : '#c1272d');
    ring.querySelector('b').textContent = p + '%';
    $('scoreTitle').textContent = p >= 90 ? tr('سيرة ذاتية احترافية!', 'CV professionnel !') : p >= 70 ? tr('جيد جدا، اقتربت من النهاية', 'Très bien, vous y êtes presque') : p >= 40 ? tr('واصل، أنت في الطريق الصحيح', 'Continuez, vous êtes sur la bonne voie') : tr('جودة سيرتك الذاتية', 'Qualité de votre CV');
    $('scoreTips').innerHTML = tips.length ? tips.slice(0, 3).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') : '<li class="ok">' + tr('كل شيء مكتمل. حمّل ملف PDF، وبالتوفيق', 'Tout est complet. Téléchargez le PDF et bonne chance') + '</li>';
    // علامة ✓ على الأقسام الكاملة
    mark('accInfo', s.name && s.title && s.phone);
    mark('accSum', s.summary.length >= 80);
    mark('accEdu', filledEdu.length);
    mark('accExp', filledExp.length);
    mark('accSk', s.skills.length >= 3 && s.langs.length >= 1);
  }
  function mark(id, ok) { var n = $(id); if (n) n.classList.toggle('done', !!ok); }

  /* ---------- صور مصغرة للقوالب ---------- */
  var thumbT;
  function scheduleThumbs() { clearTimeout(thumbT); thumbT = setTimeout(renderThumbs, 350); }
  function renderThumbs() {
    var s = hasContent(state) ? state : sampleState(state.lang, state);
    var pic = hasContent(state) ? photo : SAMPLE_PIC;
    Array.prototype.forEach.call(document.querySelectorAll('.tcard'), function (card) {
      var id = card.dataset.tpl, mini = makePaper(card.querySelector('.mini'));
      applySheet(mini, s, id);
      mini.innerHTML = cvHtml(s, id, pic);
      card.classList.toggle('on', state.tpl === id && state.doc === 'cv');
    });
  }

  /* ---------- أمثلة وجمل جاهزة ---------- */
  // صورة رمزية (silhouette) للأمثلة فقط
  var SAMPLE_PIC = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 150"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#dfe9e4"/><stop offset="1" stop-color="#b9cdc4"/></linearGradient></defs><rect width="120" height="150" fill="url(#g)"/><circle cx="60" cy="58" r="26" fill="#7d958a"/><path d="M14 150c4-34 24-50 46-50s42 16 46 50z" fill="#7d958a"/></svg>');

  function sampleState(lang, base) {
    var x = function (ar, fr, en) { return byLang(lang, ar, fr, en); }, s = fresh();
    if (base) { s.tpl = base.tpl; s.color = base.color; s.font = base.font; s.shape = base.shape === 'none' ? 'round' : base.shape; s.order = base.order.slice(); }
    s.lang = lang;
    s.name = x('الاسم والنسب', 'Prénom Nom', 'First Last');
    s.title = x('تقنية متخصصة في التنمية المعلوماتية', 'Technicienne spécialisée en développement informatique', 'Software Development Technician');
    s.phone = '06 00 00 00 00'; s.email = 'nom@exemple.ma'; s.city = x('الرباط، المغرب', 'Rabat, Maroc', 'Rabat, Morocco');
    s.summary = x('تقنية متخصصة منضبطة، لدي سنتان من التجربة في تطوير مواقع الويب والدعم المعلوماتي. أطمح إلى وضع كفاءاتي في خدمة مؤسسة طموحة والمساهمة في تحديث خدماتها.',
      "Technicienne spécialisée rigoureuse, deux ans d'expérience en développement web et en support informatique. Motivée pour mettre mes compétences au service d'une structure ambitieuse et de la modernisation de ses services.",
      'Thorough technician with two years of experience in web development and IT support. Motivated to put my skills at the service of an ambitious organisation and help modernise its services.');
    s.exp = [
      { a: x('مطورة ويب', 'Développeuse web', 'Web Developer'), b: x('وكالة رقمية (مثال)، الرباط', 'Agence web (exemple), Rabat', 'Web agency (example), Rabat'), c: '2024 - 2026', d: x('- تطوير مواقع ويب لفائدة زبناء من القطاعين العام والخاص\n- صيانة قواعد البيانات MySQL\n- تكوين المستعملين', '- Développement de sites web pour des clients publics et privés\n- Maintenance des bases de données MySQL\n- Formation des utilisateurs', '- Built websites for public and private clients\n- Maintained MySQL databases\n- Trained users') },
      { a: x('متدربة في الدعم المعلوماتي', 'Stagiaire support informatique', 'IT Support Intern'), b: x('مؤسسة (مثال)', 'Organisme (exemple)', 'Organisation (example)'), c: '2023', d: x('- تركيب الحواسيب وإصلاحها', '- Installation et dépannage du parc informatique', '- Installed and repaired computers') }
    ];
    s.edu = [
      { a: x('دبلوم تقني متخصص في التنمية المعلوماتية', 'Diplôme de Technicien Spécialisé en Développement Informatique', 'Specialised Technician Diploma in Software Development'), b: x('معهد متخصص (مثال)، الرباط', 'Institut spécialisé (exemple), Rabat', 'Specialised institute (example), Rabat'), c: '2021 - 2023', d: x('ميزة حسن جدا', 'Mention Très bien', 'With high honours') },
      { a: x('باكالوريا علوم فيزيائية', 'Baccalauréat Sciences Physiques', 'Baccalaureate in Physical Sciences'), b: x('ثانوية تأهيلية، الرباط', 'Lycée qualifiant, Rabat', 'Secondary school, Rabat'), c: '2021', d: '' }
    ];
    s.certs = [{ a: x('تكوين في الشبكات المعلوماتية', 'Formation en réseaux informatiques', 'Computer networking course'), b: x('مركز تكوين (مثال)', 'Centre de formation (exemple)', 'Training centre (example)'), c: '2023', d: '' }];
    s.skills = [{ n: 'HTML / CSS / JavaScript', l: 5 }, { n: 'PHP & MySQL', l: 4 }, { n: x('الشبكات المعلوماتية', 'Réseaux informatiques', 'Computer networks'), l: 3 }, { n: 'Microsoft Office', l: 5 }, { n: x('العمل الجماعي', "Travail d'équipe", 'Teamwork'), l: 4 }];
    s.langs = [{ n: x('العربية', 'Arabe', 'Arabic'), l: 5 }, { n: x('الفرنسية', 'Français', 'French'), l: 4 }, { n: x('الإنجليزية', 'Anglais', 'English'), l: 3 }];
    s.interests = x('القراءة، العمل الجمعوي، المشي في الجبال', 'Lecture, Bénévolat associatif, Randonnée', 'Reading, Volunteering, Hiking');
    return s;
  }

  // الجمل الجاهزة والرسائل: cv-phrases.js
  var LIB = window.MM_CV.LIB, LETTERS = window.MM_CV.LETTERS;

  /* ---------- الفورم ---------- */
  var LBL = UI === 'fr' ? {
    exp: ['Poste', 'Organisme / entreprise', 'Période', 'Missions (une par ligne)'],
    edu: ['Diplôme', 'Établissement', 'Année', 'Mention ou détails (facultatif)'],
    certs: ['Certification / formation', 'Organisme', 'Année', 'Détails (facultatif)'],
    vol: ['Activité', 'Association / organisme', 'Période', 'Détails (facultatif)']
  } : {
    exp: ['المنصب', 'المؤسسة / الشركة', 'المدة', 'المهام (كل مهمة في سطر)'],
    edu: ['الشهادة', 'المؤسسة', 'السنة', 'الميزة أو تفاصيل (اختياري)'],
    certs: ['الدورة / التكوين', 'الجهة', 'السنة', 'تفاصيل (اختياري)'],
    vol: ['النشاط', 'الجمعية / الجهة', 'المدة', 'تفاصيل (اختياري)']
  };
  var PH = UI === 'fr' ? {
    exp: ['Ex. : stagiaire en comptabilité', 'Ex. : commune de Rabat', '2024 - 2025', '- Rédaction de rapports\n- Accueil des usagers'],
    edu: ['Ex. : licence en économie', 'Ex. : université Mohammed V', '2024', 'Ex. : mention Bien'],
    certs: ['Ex. : TOEIC', '', '2025', ''], vol: ['Ex. : membre d’une association', '', '', '']
  } : {
    exp: ['مثال: متدرب في المحاسبة', 'مثال: جماعة الرباط', '2024 - 2025', '- إعداد التقارير\n- استقبال المرتفقين'],
    edu: ['مثال: إجازة في الاقتصاد', 'مثال: جامعة محمد الخامس', '2024', 'مثال: ميزة حسن'],
    certs: ['مثال: شهادة TOEIC', '', '2025', ''], vol: ['مثال: عضو في جمعية', '', '', '']
  };
  function itemsForm(kind) {
    var L = LBL[kind], P = PH[kind], arr = state[kind];
    var html = arr.map(function (it, i) {
      var f = function (key, idx, big) {
        var attr = ' class="in" data-list="' + kind + '" data-i="' + i + '" data-f="' + key + '" placeholder="' + esc(P[idx]) + '"';
        return big ? '<textarea' + attr + '>' + esc(it[key]) + '</textarea>' : '<input' + attr + ' value="' + esc(it[key]) + '">';
      };
      var tasksIdea = kind === 'exp' ? '<div class="l-row"><label class="l">' + L[3] + '</label><button type="button" class="idea-btn" data-idea="task" data-i="' + i + '">' + tr('مهام جاهزة', 'Missions prêtes') + '</button></div><div class="ideabox" data-for="task-' + i + '"></div>' : '<label class="l">' + L[3] + '</label>';
      return '<div class="it-card"><div class="it-bar"><strong>' + (esc(it.a) || '#' + (i + 1)) + '</strong>' +
        '<button type="button" class="ib" data-act="up" data-k="' + kind + '" data-i="' + i + '" aria-label="' + tr('إلى الأعلى', 'Monter') + '">↑</button>' +
        '<button type="button" class="ib" data-act="down" data-k="' + kind + '" data-i="' + i + '" aria-label="' + tr('إلى الأسفل', 'Descendre') + '">↓</button>' +
        '<button type="button" class="ib del" data-act="del" data-k="' + kind + '" data-i="' + i + '" aria-label="' + tr('حذف', 'Supprimer') + '">✕</button></div>' +
        '<label class="l">' + L[0] + '</label>' + f('a', 0) +
        '<div class="r2"><div><label class="l">' + L[1] + '</label>' + f('b', 1) + '</div><div><label class="l">' + L[2] + '</label>' + f('c', 2) + '</div></div>' +
        tasksIdea + f('d', 3, true) + '</div>';
    }).join('');
    $(kind + 'List').innerHTML = html;
  }
  function levelsForm(kind) {
    var names = kind === 'langs' ? T[UI].llvl : T[UI].lvl;
    $(kind + 'List').innerHTML = state[kind].map(function (x, i) {
      var dots = '';
      for (var n = 1; n <= 5; n++) dots += '<button type="button" class="' + (x.l >= n ? 'on' : '') + '" data-lv="' + n + '" data-k="' + kind + '" data-i="' + i + '" title="' + esc(names[n]) + '" aria-label="' + esc(names[n]) + '"></button>';
      return '<div class="lvl-row"><input class="in" data-lvl="' + kind + '" data-i="' + i + '" value="' + esc(x.n) + '" placeholder="' + (kind === 'langs' ? tr('مثال: الفرنسية', 'Ex. : français') : tr('مثال: Excel', 'Ex. : Excel')) + '">' +
        '<span class="dots">' + dots + '</span><button type="button" class="ib del" data-act="del" data-k="' + kind + '" data-i="' + i + '" aria-label="' + tr('حذف', 'Supprimer') + '">✕</button></div>';
    }).join('');
  }
  function orderForm() {
    $('ordList').innerHTML = state.order.map(function (k, i) {
      return '<li class="' + (state.hidden[k] ? 'off' : '') + '"><span>' + SEC_UI[k] + '</span>' +
        '<button type="button" class="ib" data-ord="up" data-i="' + i + '" aria-label="' + tr('إلى الأعلى', 'Monter') + '">↑</button>' +
        '<button type="button" class="ib" data-ord="down" data-i="' + i + '" aria-label="' + tr('إلى الأسفل', 'Descendre') + '">↓</button>' +
        '<button type="button" class="ib" data-ord="eye" style="width:auto;padding:0 10px;font:inherit;font-size:12.5px" data-i="' + i + '" aria-label="' + tr('إظهار أو إخفاء', 'Afficher ou masquer') + '">' + (state.hidden[k] ? tr('إظهار', 'Afficher') : tr('إخفاء', 'Masquer')) + '</button></li>';
    }).join('');
  }
  function syncDesign() {
    $('colorSw').innerHTML = COLORS.map(function (c) {
      return '<button type="button" data-color="' + c + '" class="' + (state.color === c ? 'on' : '') + '" style="background:' + c + '" aria-label="' + tr('لون ', 'Couleur ') + c + '"></button>';
    }).join('') + '<label class="custom" title="' + tr('لون آخر', 'Autre couleur') + '"><input type="color" id="colorPick" value="' + state.color + '" aria-label="' + tr('اختر لونا آخر', 'Choisir une autre couleur') + '"></label>';
    setChips('fontCh', state.font); setChips('langCh', state.lang); setChips('shapeCh', state.shape);
    $('fsR').value = state.fs; $('spR').value = state.sp;
    $('fsV').textContent = state.fs + '%'; $('spV').textContent = state.sp + '%';
    Array.prototype.forEach.call(document.querySelectorAll('.docsw button'), function (b) { b.classList.toggle('on', b.dataset.doc === state.doc); });
    Array.prototype.forEach.call(document.querySelectorAll('[data-docpanel]'), function (n) { n.hidden = n.dataset.docpanel !== state.doc; });
  }
  function setChips(id, v) { Array.prototype.forEach.call($(id).querySelectorAll('button'), function (b) { b.classList.toggle('on', b.dataset.v === v); }); }
  function syncForm() {
    Array.prototype.forEach.call(document.querySelectorAll('[data-k]'), function (n) { if (n.tagName !== 'BUTTON') n.value = state[n.dataset.k] || ''; });
    Array.prototype.forEach.call(document.querySelectorAll('[data-lt]'), function (n) { n.value = state.letter[n.dataset.lt] || ''; });
    $('keepPhoto').checked = state.keepPhoto;
    ['exp', 'edu', 'certs', 'vol'].forEach(itemsForm);
    levelsForm('skills'); levelsForm('langs'); orderForm(); syncDesign(); photoPrev();
    render();
  }
  function photoPrev() {
    var p = $('phPrev');
    p.style.backgroundImage = photo ? 'url("' + photo + '")' : '';
    p.innerHTML = photo ? '' : '<svg viewBox="0 0 24 24" width="30" fill="#94a3b8" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-5 3.5-8 8-8s8 3 8 8z"/></svg>';
    $('phDel').hidden = !photo;
  }

  /* ---------- الأحداث ---------- */
  function onInput(e) {
    var n = e.target, d = n.dataset || {};
    if (d.k && n.tagName !== 'BUTTON') state[d.k] = str(n.value);
    else if (d.list) {
      var it = state[d.list][Number(d.i)]; if (!it) return;
      it[d.f] = str(n.value);
      if (d.f === 'a') { var st = n.closest('.it-card').querySelector('strong'); st.textContent = n.value || '#' + (Number(d.i) + 1); }
    } else if (d.lvl) { var x = state[d.lvl][Number(d.i)]; if (x) x.n = str(n.value).slice(0, 120); }
    else if (d.lt) state.letter[d.lt] = str(n.value);
    else if (n.id === 'fsR') { state.fs = clampN(n.value, 78, 120, 100); $('fsV').textContent = state.fs + '%'; }
    else if (n.id === 'spR') { state.sp = clampN(n.value, 60, 140, 100); $('spV').textContent = state.sp + '%'; }
    else if (n.id === 'colorPick') { if (isHex(n.value)) { state.color = n.value.toLowerCase(); Array.prototype.forEach.call($('colorSw').querySelectorAll('button'), function (b) { b.classList.remove('on'); }); } }
    else return;
    render(); save(d.k || (d.list && d.list + d.i + d.f) || (d.lvl && d.lvl + d.i) || (d.lt && 'l' + d.lt) || n.id);
  }

  function move(arr, i, dir) {
    var j = i + dir; if (j < 0 || j >= arr.length) return false;
    var t = arr[i]; arr[i] = arr[j]; arr[j] = t; return true;
  }

  function onClick(e) {
    var b = e.target.closest('button, [data-tpl]'); if (!b) return;
    var d = b.dataset;
    if (d.hist) { travel(d.hist === 'undo' ? -1 : 1); return; }
    if (d.act) {
      var arr = state[d.k], i = Number(d.i);
      if (d.act === 'del') { arr.splice(i, 1); if (!arr.length && (d.k === 'edu' || d.k === 'exp')) arr.push(blankItem()); }
      else if (!move(arr, i, d.act === 'up' ? -1 : 1)) return;
      if (d.k === 'skills' || d.k === 'langs') levelsForm(d.k); else itemsForm(d.k);
      render(); save(); return;
    }
    if (d.add) {
      if (d.add === 'skills' || d.add === 'langs') { state[d.add].push({ n: '', l: 0 }); levelsForm(d.add); var ins = $(d.add + 'List').querySelectorAll('input'); ins[ins.length - 1].focus(); }
      else { state[d.add].push(blankItem()); itemsForm(d.add); var cards = $(d.add + 'List').querySelectorAll('.it-card'); cards[cards.length - 1].querySelector('input').focus(); }
      save(); return;
    }
    if (d.lv) { var x = state[d.k][Number(d.i)]; var v = Number(d.lv); x.l = x.l === v ? 0 : v; levelsForm(d.k); render(); save(); return; }
    if (d.ord) {
      var oi = Number(d.i);
      if (d.ord === 'eye') { var key = state.order[oi]; if (state.hidden[key]) delete state.hidden[key]; else state.hidden[key] = true; }
      else move(state.order, oi, d.ord === 'up' ? -1 : 1);
      orderForm(); render(); save(); return;
    }
    if (d.color) { state.color = d.color; syncDesign(); render(); save(); return; }
    if (d.tpl) { state.tpl = d.tpl; state.doc = 'cv'; syncDesign(); render(); save(); toast(tr('✓ القالب: ', '✓ Modèle : ') + TPLS.filter(function (t) { return t.id === d.tpl; })[0][UI]); if (b.classList.contains('tcard')) $('studio').scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
    if (d.doc) { state.doc = d.doc; Array.prototype.forEach.call(document.querySelectorAll('[data-k="name"]'), function (n) { n.value = state.name; }); syncDesign(); render(); save(); return; }
    if (d.v && b.parentNode.id) {
      var grp = b.parentNode.id;
      if (grp === 'fontCh') state.font = d.v;
      if (grp === 'shapeCh') state.shape = d.v;
      if (grp === 'langCh') { if (state.lang === d.v) return; state.lang = d.v; }
      syncDesign(); render(); save(); return;
    }
    if (d.idea) { toggleIdeas(b, d.idea, d.i); return; }
    if (d.pick !== undefined) { pickIdea(b); return; }
    switch (b.id) {
      case 'pdfBtn': case 'pdfBtn2': case 'pdfBtnM': downloadPdf(); break;
      case 'fitBtn': fitOnePage(); break;
      case 'sampleBtn': loadSample(); break;
      case 'clearBtn': clearAll(); break;
      case 'exportBtn': exportJson(); break;
      case 'importBtn': $('importFile').click(); break;
      case 'letterFill': fillLetter(); break;
      case 'phDel': photo = ''; $('photo').value = ''; photoPrev(); render(); save(); break;
      case 'pvOpen': document.body.classList.add('pv-open'); layout(); break;
      case 'pvClose': closePop(); document.body.classList.remove('pv-open'); break;
      case 'resetSize': state.fs = 100; state.sp = 100; syncDesign(); render(); save(); break;
    }
  }

  /* أفكار جاهزة */
  var ideaSector = 'any';
  function toggleIdeas(btn, kind, i) {
    var box = kind === 'task' ? document.querySelector('.ideabox[data-for="task-' + i + '"]') : $('ideas-' + kind);
    if (box.innerHTML) { box.innerHTML = ''; return; }
    drawIdeas(box, kind, i);
  }
  function drawIdeas(box, kind, i) {
    var lang = state.lang, sec = LIB[ideaSector];
    var opts = Object.keys(LIB).map(function (k) { return '<option value="' + k + '"' + (k === ideaSector ? ' selected' : '') + '>' + LIB[k][UI] + '</option>'; }).join('');
    var list = kind === 'sum' ? sec.sum[lang] : kind === 'task' ? sec.task[lang] : sec.sk[lang];
    box.innerHTML = '<div class="ideas"><div class="ih">' + tr('المجال:', 'Domaine :') + ' <select data-sector="' + kind + '" data-i="' + (i || '') + '">' + opts + '</select></div>' +
      '<div class="il' + (kind === 'sk' ? ' chipz' : '') + '">' + list.map(function (x, n) { return '<button type="button" data-pick="' + n + '" data-kind="' + kind + '" data-i="' + (i || '') + '">' + esc(x) + '</button>'; }).join('') + '</div>' +
      '<div class="hint">' + tr('اضغط على جملة لإضافتها، ثم عدّلها لتناسبك.', 'Cliquez sur une phrase pour l’ajouter, puis adaptez-la.') + '</div></div>';
  }
  function pickIdea(b) {
    var kind = b.dataset.kind, list = LIB[ideaSector][kind === 'sum' ? 'sum' : kind === 'task' ? 'task' : 'sk'][state.lang];
    var txt = list[Number(b.dataset.pick)]; if (!txt) return;
    if (kind === 'sum') { state.summary = state.summary ? state.summary.trim() + ' ' + txt : txt; $('summary').value = state.summary; }
    else if (kind === 'task') {
      var it = state.exp[Number(b.dataset.i)]; if (!it) return;
      it.d = (it.d ? it.d.replace(/\s+$/, '') + '\n' : '') + '- ' + txt;
      var ta = document.querySelector('[data-list="exp"][data-i="' + b.dataset.i + '"][data-f="d"]'); if (ta) ta.value = it.d;
    } else {
      if (state.skills.some(function (x) { return x.n === txt; })) return;
      var empty = state.skills.filter(function (x) { return !x.n; })[0];
      if (empty) empty.n = txt; else state.skills.push({ n: txt, l: 0 });
      levelsForm('skills');
    }
    b.disabled = true; b.style.opacity = '.45';
    render(); save();
  }
  function onChange(e) {
    var n = e.target;
    if (n.dataset && n.dataset.sector) {
      ideaSector = LIB[n.value] ? n.value : 'any';
      var kind = n.dataset.sector, box = kind === 'task' ? document.querySelector('.ideabox[data-for="task-' + n.dataset.i + '"]') : $('ideas-' + kind);
      drawIdeas(box, kind, n.dataset.i);
    } else if (n.id === 'keepPhoto') { state.keepPhoto = n.checked; save(); }
    else if (n.id === 'importFile') importJson(n);
    else if (n.id === 'photo') readPhoto(n);
    else if (n.id === 'colorPick') { onInput(e); syncDesign(); }
  }

  /* الصورة: كتعاود ترسم فـ canvas (كتحيد أي حاجة خبيثة فالملف) */
  function readPhoto(input) {
    var f = input.files && input.files[0];
    if (!f) return;
    if (!/^image\/(jpeg|png|webp|gif|bmp)$/.test(f.type) || f.size > 15e6) { toast(tr('اختر صورة JPG أو PNG', 'Choisissez une image JPG ou PNG')); input.value = ''; return; }
    var url = URL.createObjectURL(f), img = new Image();
    img.onload = function () {
      // قص 3:4 من الوسط
      var tw = 360, th = 480, r = Math.max(tw / img.width, th / img.height);
      var w = img.width * r, h = img.height * r;
      var c = document.createElement('canvas'); c.width = tw; c.height = th;
      var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, tw, th);
      g.drawImage(img, (tw - w) / 2, (th - h) / 2.6, w, h);
      photo = c.toDataURL('image/jpeg', 0.86);
      URL.revokeObjectURL(url);
      if (state.shape === 'none') state.shape = 'round';
      photoPrev(); syncDesign(); render(); save();
    };
    img.onerror = function () { URL.revokeObjectURL(url); toast(tr('تعذرت قراءة هذه الصورة', 'Impossible de lire cette image')); };
    img.src = url;
  }

  /* ---------- الكتابة نيشان فوق الورقة ---------- */
  var phoneMq = window.matchMedia ? matchMedia('(max-width: 1080px)') : { matches: false };
  function isPhone() { return phoneMq.matches; }
  function isMulti(path) { return path === 'summary' || path === 'refs' || path === 'letter.body' || path === 'letter.to' || /\.d$/.test(path); }
  function getField(path) {
    var p = path.split('.');
    if (p.length === 1) return state[path];
    if (p.length === 2) return state.letter[p[1]];
    var it = state[p[0]][Number(p[1])];
    return it ? it[p[2]] : '';
  }
  function setField(path, v) {
    var p = path.split('.'), form;
    v = str(v);
    if (p.length === 1) { state[path] = v; form = document.querySelectorAll('[data-k="' + path + '"]'); }
    else if (p.length === 2) { state.letter[p[1]] = v; form = document.querySelectorAll('[data-lt="' + p[1] + '"]'); }
    else {
      var kind = p[0], i = Number(p[1]);
      if (p[2] === 'n') {
        if (!state[kind][i]) { state[kind][i] = { n: '', l: 0 }; levelsForm(kind); }
        state[kind][i].n = v = v.slice(0, 120);
        form = document.querySelectorAll('[data-lvl="' + kind + '"][data-i="' + i + '"]');
      } else {
        if (!state[kind][i]) return;
        state[kind][i][p[2]] = v;
        form = document.querySelectorAll('[data-list="' + kind + '"][data-i="' + i + '"][data-f="' + p[2] + '"]');
        if (p[2] === 'a' && form[0]) form[0].closest('.it-card').querySelector('strong').textContent = v || '#' + (i + 1);
      }
    }
    Array.prototype.forEach.call(form, function (n) { if (n.tagName !== 'BUTTON') n.value = v; });
    save('e' + path);
  }
  // كنقراو النص فقط، وأي تنسيق ولا HTML ملصوق ما كيدوزش
  function readEditable(el) {
    var out = '';
    (function walk(n) {
      Array.prototype.forEach.call(n.childNodes, function (c) {
        if (c.nodeType === 3) out += c.data;
        else if (c.localName === 'br') { if (c.nextSibling) out += '\n'; }
        else if (c.nodeType === 1) {
          if (/^(div|p|li|ul)$/.test(c.localName) && out && !/\n$/.test(out)) out += '\n';
          walk(c);
        }
      });
    })(el);
    out = out.replace(/\u00a0/g, ' ').replace(/\n+$/, '');
    var path = el.dataset.e;
    if (path === 'interests') return out.replace(/\s*·\s*/g, state.lang === 'ar' ? '، ' : ', ').replace(/\n/g, ' ');
    if (!isMulti(path)) return out.replace(/\s*\n\s*/g, ' ');
    if (/\.d$/.test(path) && el.querySelector('li')) return out.split('\n').filter(function (x) { return x.trim(); }).map(function (x) { return '- ' + x.trim(); }).join('\n');
    return out;
  }
  function editableOf(e) { return e.target && e.target.closest ? e.target.closest('[data-e]') : null; }
  function insertText(txt) { document.execCommand('insertText', false, txt); }
  function bindPaper() {
    var editing = false;
    SHEET.addEventListener('input', function (e) {
      var el = editableOf(e); if (!el) return;
      if (!el.textContent.trim() && !el.querySelector('li')) el.textContent = '';
      Array.prototype.forEach.call(el.querySelectorAll('[style]'), function (n) { n.removeAttribute('style'); });
      setField(el.dataset.e, readEditable(el));
      layout(); renderScore(); scheduleThumbs();
    });
    SHEET.addEventListener('focusin', function (e) { if (editableOf(e)) editing = true; });
    SHEET.addEventListener('focusout', function (e) {
      if (!editing || (e.relatedTarget && SHEET.contains(e.relatedTarget))) return;
      editing = false;
      setTimeout(function () { if (!editing) render(); }, 0);
    });
    SHEET.addEventListener('beforeinput', function (e) { if (/^format/.test(e.inputType) || e.inputType === 'insertFromDrop') e.preventDefault(); });
    SHEET.addEventListener('paste', function (e) {
      var el = editableOf(e); if (!el) return;
      e.preventDefault();
      var txt = (e.clipboardData ? e.clipboardData.getData('text/plain') : '').replace(/\r/g, '').slice(0, MAX);
      if (!isMulti(el.dataset.e)) { insertText(txt.replace(/\s*\n\s*/g, ' ')); return; }
      txt.split(/\n/).forEach(function (l, i) { if (i) document.execCommand('insertParagraph'); if (l) insertText(l); });
    });
    SHEET.addEventListener('keydown', function (e) {
      var el = editableOf(e); if (!el) return;
      if (e.key === 'Escape') { el.blur(); return; }
      if (e.key !== 'Enter' || e.isComposing || isMulti(el.dataset.e)) return;
      e.preventDefault();
      var p = el.dataset.e.split('.');
      if (p[2] === 'n' && el.textContent.trim()) { // Enter = مهارة/لغة جديدة
        var i = Number(p[1]) + 1;
        state[p[0]].splice(i, 0, { n: '', l: 0 });
        levelsForm(p[0]); render();
        var next = SHEET.querySelector('[data-e="' + p[0] + '.' + i + '.n"]'); if (next) next.focus();
      } else el.blur();
    });
    // فالتليفون: الكتابة فوق الورقة صغيرة بزاف، كتحل خانة كبيرة الفوق والورقة كتتبدل تحتها مباشرة
    SHEET.addEventListener('click', function (e) {
      if (!isPhone()) return;
      var el = editableOf(e), best = 34;
      // الكتابة صغيرة فالتليفون: كناخدو أقرب نص للأصبع
      if (!el) visibleFields().forEach(function (n) {
        var r = n.getBoundingClientRect(), dx = Math.max(r.left - e.clientX, 0, e.clientX - r.right), dy = Math.max(r.top - e.clientY, 0, e.clientY - r.bottom), d = Math.sqrt(dx * dx / 9 + dy * dy);
        if (d < best) { best = d; el = n; }
      });
      if (el) openPop(el.dataset.e);
    });
    if (phoneMq.addEventListener) phoneMq.addEventListener('change', function () { closePop(); render(); });
  }
  function visibleFields() { return Array.prototype.filter.call(SHEET.querySelectorAll('[data-e]'), function (n) { return n.getClientRects().length; }); }
  function nextField() {
    var now = $('edPopIn').dataset.path, list = visibleFields().map(function (n) { return n.dataset.e; }), i = list.indexOf(now);
    if (i >= 0 && i < list.length - 1) openPop(list[i + 1]); else closePop();
  }
  function openPop(path) {
    var pop = $('edPop'), multi = isMulti(path), p = path.split('.');
    var label = { name: tr('الاسم الكامل', 'Nom complet'), title: tr('المنصب أو التخصص', 'Poste ou spécialité'), phone: tr('الهاتف', 'Téléphone'), email: tr('البريد الإلكتروني', 'E-mail'), city: tr('المدينة', 'Ville'), link: tr('رابط', 'Lien'), birth: tr('تاريخ الازدياد', 'Date de naissance'), extra: tr('معلومة أخرى', 'Autre information'),
      'letter.to': tr('إلى', 'À'), 'letter.org': tr('المؤسسة', 'Organisme'), 'letter.place': tr('المدينة', 'Ville'), 'letter.date': tr('التاريخ', 'Date'), 'letter.subject': tr('الموضوع', 'Objet'), 'letter.body': tr('نص الرسالة', 'Texte de la lettre') }[path] ||
      (p.length === 3 && LBL[p[0]] ? LBL[p[0]]['abcd'.indexOf(p[2])] : SEC_UI[p[0]]);
    var old = $('edPopIn'), n = document.createElement(multi ? 'textarea' : 'input');
    n.id = 'edPopIn'; n.className = 'in'; n.dataset.path = path; n.value = getField(path) || '';
    n.setAttribute('aria-label', label);
    n.dir = path === 'phone' || path === 'email' || path === 'link' ? 'ltr' : state.lang === 'ar' ? 'rtl' : 'ltr';
    if (path === 'phone') n.type = 'tel'; if (path === 'email') n.type = 'email';
    old.parentNode.replaceChild(n, old);
    $('edPopLb').textContent = label;
    pop.hidden = false; document.body.classList.add('ed-pop');
    n.focus();
    var t = SHEET.querySelector('[data-e="' + path + '"]');
    if (t) { var y = t.getBoundingClientRect().top - pop.getBoundingClientRect().bottom - 40; $('pv').scrollTop += y; }
  }
  function closePop() { var pop = $('edPop'); if (pop) { pop.hidden = true; document.body.classList.remove('ed-pop'); } }

  /* ---------- PDF: ملف حقيقي كيتحمل نيشان، كيتصاوب داخل المتصفح (cv-pdf/) ---------- */
  function fileName() { return (state.doc === 'letter' ? byLang(state.lang, 'رسالة-', 'Lettre-', 'Cover-Letter-') : 'CV-') + (state.name || 'cv').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, ''); }
  // ورقة نقية (بلا الخانات الرمادية) بالقياس الحقيقي، خارج الشاشة
  function cleanPaper() {
    var host = document.createElement('div');
    host.setAttribute('aria-hidden', 'true');
    host.style.cssText = 'position:fixed;top:0;left:-3000px;width:' + PAGE_W + 'px;pointer-events:none';
    document.body.appendChild(host);
    var css = 0;
    if (host.attachShadow) {
      var root = host.attachShadow({ mode: 'open' });
      root.innerHTML = '<link rel="stylesheet" href="/cv-builder.css"><div class="sheet"></div>';
      css = new Promise(function (ok, no) { root.firstChild.onload = ok; root.firstChild.onerror = no; });
      host._paper = root.lastChild;
    }
    var sheet = makePaper(host), fam = '"' + FONTS[state.font] + '"';
    applySheet(sheet, state, state.doc === 'letter' ? 'letter' : state.tpl);
    sheet.innerHTML = state.doc === 'letter' ? letterHtml(state) : cvHtml(state, state.tpl, photo);
    // الرسالة: كل فقرة بوحدها باش تتقسم مزيان بين الصفحات
    var body = sheet.querySelector('.t-letter .body, .body');
    if (state.doc === 'letter' && body) body.innerHTML = state.letter.body.split('\n').map(function (l) { return '<div class="ln-p">' + (esc(l) || '&nbsp;') + '</div>'; }).join('');
    var fonts = document.fonts ? Promise.all([400, 700].map(function (w) { return document.fonts.load(w + ' 16px ' + fam, 'aأ'); })) : 0;
    var img = sheet.querySelector('img');
    return Promise.all([css, fonts, img && img.decode ? img.decode() : 0]).then(function () {
      return { host: host, sheet: sheet, pages: paginate(sheet) };
    }).catch(function (e) { host.remove(); throw e; });
  }
  var busy = false;
  function downloadPdf() {
    if (busy) return;
    if (!state.name) {
      toast(tr('أدخل الاسم على الأقل قبل التحميل', 'Saisissez au moins votre nom avant de télécharger'));
      if (document.body.classList.contains('pv-open')) openPop('name'); else { $('accInfo').open = true; var nm = $('name'); if (nm) nm.focus(); }
      return;
    }
    busy = true; document.body.classList.add('pdf-busy');
    toast(tr('جار تحضير ملف PDF...', 'Préparation du PDF...'));
    var name = fileName(), paper;
    Promise.all([import('/cv-pdf/cv-pdf.mjs'), cleanPaper()]).then(function (x) {
      paper = x[1];
      return x[0].makePdf(paper.sheet, { font: state.font, pages: paper.pages, title: name, lang: state.lang });
    }).then(function (data) {
      return giveFile(new Blob([data], { type: 'application/pdf' }), name + '.pdf');
    }).then(function () {
      toast(tr('تم تحميل ملف PDF', 'PDF téléchargé'));
    }).catch(function (e) {
      if (window.console) console.warn('PDF', e);
      return printDoc(); // متصفح قديم ولا بلا انترنت: نافذة الطباعة ديال قبل
    }).then(function () {
      if (paper) paper.host.remove();
      busy = false; document.body.classList.remove('pdf-busy');
    });
  }
  function giveFile(blob, name) {
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 60000);
  }

  /* الاحتياط: نافذة الطباعة */
  function printDoc() {
    return cleanPaper().then(function (paper) {
      var root = $('printRoot'), sheet = paper.sheet.cloneNode(true);
      paper.host.remove();
      // 1123px أكبر شوية من 297mm: كنحددو الطول بالـ mm باش ما تخرجش صفحة خاوية
      var hmm = (paper.pages * 297 - 0.6) + 'mm';
      sheet.style.minHeight = '0'; sheet.style.height = hmm;
      var pg = sheet.querySelector('.pg'); if (pg) pg.style.minHeight = hmm;
      root.innerHTML = ''; root.appendChild(sheet);
      var old = document.title;
      document.title = fileName();
      window.print();
      setTimeout(function () { document.title = old; root.innerHTML = ''; }, 800);
    }).catch(function () { toast(tr('تعذر إنشاء الملف، حاول مرة أخرى', 'Le fichier n’a pas pu être créé, réessayez')); });
  }

  function loadSample() {
    if (hasContent(state) && !confirm(tr('سيعوض المثال المعلومات التي كتبتها. هل تريد المتابعة؟', 'L’exemple remplacera vos informations. Continuer ?'))) return;
    var keep = state;
    state = sampleState(keep.lang, keep);
    state.doc = keep.doc; state.fs = keep.fs; state.sp = keep.sp;
    state.letter = { to: byLang(keep.lang, 'السيد مدير الموارد البشرية', 'Monsieur le Directeur des Ressources Humaines', 'Human Resources Manager'), org: byLang(keep.lang, 'المؤسسة (مثال)', 'Organisme (exemple)', 'Organisation (example)'), place: byLang(keep.lang, 'الرباط', 'Rabat', 'Rabat'), date: today(), subject: '', body: '' };
    syncForm(); fillLetter(true); save();
    toast(tr('✓ أضيف مثال جاهز، عوضه بمعلوماتك', '✓ Exemple ajouté, remplacez-le par vos informations'));
  }
  function today() {
    var d = new Date(); var p = function (n) { return (n < 10 ? '0' : '') + n; };
    return p(d.getDate()) + '/' + p(d.getMonth() + 1) + '/' + d.getFullYear();
  }
  function fillLetter(silent) {
    var s = state, L = s.letter, kind = $('ltKind').value;
    var x = function (ar, fr, en) { return byLang(s.lang, ar, fr, en); };
    var edu = s.edu.filter(function (e) { return e.a; })[0];
    var poste = s.title || x('[اسم المنصب]', '[intitulé du poste]', '[job title]');
    var sk = s.skills.filter(function (e) { return e.n; }).slice(0, 3).map(function (e) { return e.n; }).join(x('، ', ', ', ', '));
    var body = (LETTERS[kind] || LETTERS.concours)[s.lang].split('{poste}').join(poste).split('{org}').join(L.org || x('[اسم المؤسسة]', '[nom de l’organisme]', '[organisation]'))
      .split('{diplome}').join(edu ? edu.a : x('[شهادتك]', '[votre diplôme]', '[your degree]'))
      .split('{domaine}').join(sk || x('[مهاراتك]', '[vos compétences]', '[your skills]'));
    if (!silent && L.body && !confirm(tr('ستعوض الرسالة الجاهزة النص الذي كتبته. هل تريد المتابعة؟', 'La lettre prête remplacera votre texte. Continuer ?'))) return;
    L.body = body;
    var autoSubj = L.subject && L.subject.slice(-poste.length) === poste;
    if (!L.subject || autoSubj) L.subject = kind === 'stage' ? x('طلب تدريب: ', 'Demande de stage : ', 'Internship application: ') + poste
      : kind === 'company' ? x('الترشيح لمنصب ', 'Candidature au poste de ', 'Application for the position of ') + poste
        : x('طلب الترشيح لمباراة ', 'Candidature au concours de ', 'Application for the recruitment competition: ') + poste;
    if (!L.date) L.date = today();
    if (!L.to) L.to = x('السيد المدير المحترم', 'Monsieur le Directeur', 'The Manager');
    Array.prototype.forEach.call(document.querySelectorAll('[data-lt]'), function (n) { n.value = L[n.dataset.lt] || ''; });
    render(); save();
  }
  function clearAll() {
    if (!confirm(tr('هل أنت متأكد من مسح كل المعلومات من هذا الجهاز؟', 'Effacer toutes les informations de cet appareil ?'))) return;
    var keep = { lang: state.lang, tpl: state.tpl, color: state.color, font: state.font };
    state = fresh(); Object.keys(keep).forEach(function (k) { state[k] = keep[k]; });
    photo = ''; $('photo').value = '';
    try { localStorage.removeItem(STORE); localStorage.removeItem(OLD_STORE); localStorage.removeItem(PHOTO_KEY); } catch (e) {}
    syncForm(); record(); toast(tr('✓ تم مسح كل شيء', '✓ Tout est effacé'));
  }
  function exportJson() {
    var blob = new Blob([JSON.stringify(state, null, 1)], { type: 'application/json' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = 'mon-cv-mobaratmaroc.json';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
    toast(tr('✓ تم حفظ الملف. يمكنك استرجاعه لاحقا بزر «استرجاع»', '✓ Fichier enregistré. Utilisez « Restaurer » pour le reprendre'));
  }
  function importJson(input) {
    var f = input.files && input.files[0]; input.value = '';
    if (!f) return;
    if (f.size > 500000) { toast(tr('الملف كبير جدا', 'Fichier trop volumineux')); return; }
    var r = new FileReader();
    r.onload = function () {
      try { state = sanitize(JSON.parse(String(r.result))); syncForm(); save(); toast(tr('✓ تم استرجاع سيرتك الذاتية', '✓ Votre CV est restauré')); }
      catch (e) { toast(tr('هذا الملف ليس ملف سيرة ذاتية من هذا الموقع', 'Ce fichier n’est pas un CV de ce site')); }
    };
    r.readAsText(f);
  }

  /* ---------- البداية ---------- */
  function buildGallery() {
    $('gal').innerHTML = TPLS.map(function (t) {
      return '<button type="button" class="tcard" data-tpl="' + t.id + '"><div class="th">' + (t.tag ? '<span class="tg">' + t.tag + '</span>' : '') + '<div class="mini"></div></div><span class="tn">' + t[UI] + '</span></button>';
    }).join('');
  }
  function buildFan() {
    var fan = $('fan'); if (!fan) return;
    var cards = fan.querySelectorAll('.fc .mini');
    var combos = [['modern', '#1e3d59'], ['creative', '#b45309'], ['prime', '#0a5c45']];
    Array.prototype.forEach.call(cards, function (host, i) {
      var s = sampleState(UI), mini = makePaper(host); s.color = combos[i][1];
      applySheet(mini, s, combos[i][0]);
      mini.innerHTML = cvHtml(s, combos[i][0], SAMPLE_PIC);
    });
  }

  function init() {
    load();
    SHEET = makePaper($('sheetHost'));
    buildGallery(); buildFan();
    var root = document.querySelector('.cvp');
    root.addEventListener('input', onInput);
    root.addEventListener('change', onChange);
    root.addEventListener('click', onClick);
    bindPaper();
    $('edPop').addEventListener('input', function (e) { if (e.target.id === 'edPopIn') { setField(e.target.dataset.path, e.target.value); render(); } });
    $('edPop').addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.tagName === 'INPUT') { e.preventDefault(); nextField(); } });
    $('edPopNext').addEventListener('click', nextField);
    $('edPopOk').addEventListener('click', closePop);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { if (!$('edPop').hidden) closePop(); else document.body.classList.remove('pv-open'); }
      // Ctrl+Z / Ctrl+Y داخل الاستوديو
      if ((e.ctrlKey || e.metaKey) && !e.altKey && $('studio').contains(e.target)) {
        var k = e.key.toLowerCase();
        if (k === 'z' || k === 'y') { e.preventDefault(); travel(k === 'y' || e.shiftKey ? 1 : -1); }
      }
    });
    if (/FBAN|FBAV|FB_IAB|Instagram|Messenger|TikTok|Snapchat/i.test(navigator.userAgent)) $('inAppNote').hidden = false;
    var rt; window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(layout, 120); });
    syncForm(); record();
    // فالتليفون: شريط "المعاينة / PDF" كيبان غير ملي توصل للاستوديو
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (en) { document.body.classList.toggle('in-studio', en[0].isIntersecting); }).observe($('studio'));
    } else document.body.classList.add('in-studio');
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { layout(); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
