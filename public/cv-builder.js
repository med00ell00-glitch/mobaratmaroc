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

  var COLORS = ['#0a5c45', '#1e3d59', '#1565c0', '#0e7490', '#6d28d9', '#8e2c48', '#b42318', '#b45309', '#8a6414', '#37474f', '#111827'];
  var FONTS = { plex: 'CV Plex', cairo: 'CV Cairo', amiri: 'CV Amiri' };
  var TPLS = [
    { id: 'zellige', ar: 'زليج مغربي', fr: 'Zellige', tag: tr('حصري', 'Exclusif') },
    { id: 'modern', ar: 'عصري', fr: 'Moderne', tag: tr('الأكثر طلبا', 'Populaire') },
    { id: 'executive', ar: 'تنفيذي', fr: 'Exécutif' },
    { id: 'creative', ar: 'إبداعي', fr: 'Créatif' },
    { id: 'timeline', ar: 'خط زمني', fr: 'Chronologie' },
    { id: 'elegant', ar: 'أنيق', fr: 'Élégant' },
    { id: 'classic', ar: 'كلاسيكي', fr: 'Classique' },
    { id: 'ats', ar: 'بسيط رسمي', fr: 'Sobre (ATS)', tag: tr('للإدارة', 'Administration') }
  ];
  var TPL_IDS = TPLS.map(function (t) { return t.id; });
  var SIDE_TPLS = { modern: 1, creative: 1, executive: 1 };
  var SEC_KEYS = ['summary', 'exp', 'edu', 'skills', 'langs', 'certs', 'vol', 'interests', 'refs'];
  var SIDE_SECS = { skills: 1, langs: 1, interests: 1, refs: 1 };

  var T = {
    ar: { summary: 'نبذة', edu: 'التكوين والدبلومات', exp: 'التجربة المهنية', skills: 'المهارات', langs: 'اللغات', interests: 'الاهتمامات', contact: 'الاتصال', certs: 'الشهادات والتكوينات', vol: 'الأنشطة والعمل التطوعي', refs: 'المراجع', subj: 'الموضوع:', born: 'تاريخ الازدياد', lvl: ['', 'مبتدئ', 'متوسط', 'جيد', 'جيد جدا', 'ممتاز'], llvl: ['', 'مبتدئ', 'متوسط', 'جيد', 'متقدم', 'لغة أم'] },
    fr: { summary: 'Profil', edu: 'Formation', exp: 'Expérience professionnelle', skills: 'Compétences', langs: 'Langues', interests: "Centres d'intérêt", contact: 'Contact', certs: 'Certifications', vol: 'Activités & bénévolat', refs: 'Références', subj: 'Objet :', born: 'Né(e) le', lvl: ['', 'Débutant', 'Intermédiaire', 'Bon', 'Très bon', 'Expert'], llvl: ['', 'Débutant', 'Intermédiaire', 'Bon', 'Courant', 'Langue maternelle'] }
  };
  var SEC_UI = UI === 'fr'
    ? { summary: 'Profil', exp: 'Expérience', edu: 'Formation', skills: 'Compétences', langs: 'Langues', certs: 'Certifications', vol: 'Activités et bénévolat', interests: 'Centres d’intérêt', refs: 'Références' }
    : { summary: 'النبذة', exp: 'التجربة المهنية', edu: 'التكوين', skills: 'المهارات', langs: 'اللغات', certs: 'الدورات والتكوينات', vol: 'الأنشطة والتطوع', interests: 'الاهتمامات', refs: 'المراجع' };

  function blankItem() { return { a: '', b: '', c: '', d: '' }; }
  function fresh() {
    return {
      v: 2, doc: 'cv', lang: UI, tpl: 'zellige', color: COLORS[0], font: 'plex', fs: 100, sp: 100, shape: 'round', keepPhoto: false,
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
    o.lang = s.lang === 'fr' ? 'fr' : 'ar';
    o.tpl = TPL_IDS.indexOf(s.tpl) >= 0 ? s.tpl : o.tpl;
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

  function save() {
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
  function contactsHtml(s) {
    var t = T[s.lang];
    return ['phone', 'email', 'city', 'link', 'birth', 'extra'].filter(function (k) { return s[k]; }).map(function (k) {
      var v = k === 'birth' ? t.born + ' ' + s[k] : s[k];
      return '<span>' + ico(k) + '<span class="v">' + esc(v) + '</span></span>';
    }).join('');
  }
  function descHtml(d) {
    var ls = String(d || '').split(/\n+/).map(function (x) { return x.replace(/^\s*[-•·*]\s*/, '').trim(); }).filter(Boolean);
    if (!ls.length) return '';
    if (ls.length === 1 && !/^\s*[-•·*]/.test(d)) return '<div class="it-d">' + esc(ls[0]) + '</div>';
    return '<div class="it-d"><ul>' + ls.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>';
  }
  function itemsHtml(arr) {
    return arr.filter(function (it) { return it.a || it.b || it.c || it.d; }).map(function (it) {
      return '<div class="it"><div class="it-h"><span>' + esc(it.a) + '</span>' + (it.c ? '<span class="it-p">' + esc(it.c) + '</span>' : '') + '</div>' +
        (it.b ? '<div class="it-s">' + esc(it.b) + '</div>' : '') + descHtml(it.d) + '</div>';
    }).join('');
  }
  function levelsHtml(arr, names, asBars) {
    var items = arr.filter(function (x) { return x.n; });
    if (!items.length) return '';
    var withLvl = items.some(function (x) { return x.l > 0; });
    if (!withLvl && !asBars) return '<div class="tags">' + items.map(function (x) { return '<span>' + esc(x.n) + '</span>'; }).join('') + '</div>';
    return items.map(function (x) {
      return '<div class="sk"><div class="sk-n"><span>' + esc(x.n) + '</span>' + (x.l ? '<em>' + esc(names[x.l]) + '</em>' : '') + '</div>' +
        (x.l ? '<div class="bar"><i style="width:' + (x.l * 20) + '%"></i></div>' : '') + '</div>';
    }).join('');
  }
  function sectionHtml(s, k) {
    var t = T[s.lang], body = '';
    if (s.hidden[k]) return '';
    if (k === 'summary') body = s.summary ? '<p class="txt">' + esc(s.summary) + '</p>' : '';
    else if (k === 'exp' || k === 'edu' || k === 'vol' || k === 'certs') body = itemsHtml(s[k]);
    else if (k === 'skills') body = levelsHtml(s.skills, t.lvl, false);
    else if (k === 'langs') body = levelsHtml(s.langs, t.llvl, true);
    else if (k === 'interests') { var i = lines(s.interests); body = i.length ? '<p class="txt">' + i.map(esc).join(' · ') + '</p>' : ''; }
    else if (k === 'refs') body = s.refs ? '<p class="ref">' + esc(s.refs) + '</p>' : '';
    if (!body) return '';
    return '<section class="sec sec-' + k + '"><h2>' + esc(t[k]) + '</h2>' + body + '</section>';
  }
  function nameHtml(s, split) {
    var n = esc(s.name);
    if (!split) return n;
    var p = String(s.name).trim().split(/\s+/);
    if (p.length < 2) return n;
    return esc(p[0]) + ' <b>' + esc(p.slice(1).join(' ')) + '</b>';
  }
  function hasContent(s) {
    return !!(s.name || s.title || s.summary || s.phone || s.email || itemsHtml(s.edu) || itemsHtml(s.exp) || s.skills.length || s.langs.length);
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
        return '<div class="pg"><header class="hd">' + ph + '<div><h1 class="nm">' + esc(s.name) + '</h1><div class="ttl">' + esc(s.title) + '</div><div class="ct">' + ct + '</div></div></header>' +
          '<div class="body"><div class="main">' + all(mainKeys) + '</div><aside class="side">' + all(sideKeys) + '</aside></div></div>';
      }
      if (tpl === 'creative') {
        return '<div class="pg"><div class="main"><h1 class="nm">' + nameHtml(s, true) + '</h1>' + (s.title ? '<div class="ttl">' + esc(s.title) + '</div>' : '') + all(mainKeys) + '</div>' +
          '<aside class="side">' + (ph || '<div class="nopic"></div>') + contactSec + all(sideKeys) + '</aside></div>';
      }
      return '<div class="pg"><aside class="side">' + ph + contactSec + all(sideKeys) + '</aside><div class="main"><h1 class="nm">' + esc(s.name) + '</h1><div class="ttl">' + esc(s.title) + '</div>' + all(mainKeys) + '</div></div>';
    }
    var head = '<header class="hd">' + ph + '<div><h1 class="nm">' + nameHtml(s, tpl === 'timeline') + '</h1>' + (s.title ? '<div class="ttl">' + esc(s.title) + '</div>' : '') + '<div class="ct">' + ct + '</div></div></header>';
    if (tpl === 'elegant') head = '<header class="hd">' + ph + '<h1 class="nm">' + esc(s.name) + '</h1>' + (s.title ? '<div class="ttl">' + esc(s.title) + '</div>' : '') + '<div class="ct">' + ct + '</div></header>';
    // فالقوالب ديال عمود واحد: المهارات واللغات جنب لجنب باش يبقى الـ CV فصفحة وحدة
    var body = '', pairKeys = secs.filter(function (x) { return x === 'skills' || x === 'langs'; }), pairs = '';
    secs.forEach(function (k) {
      if (pairKeys.indexOf(k) >= 0) {
        pairs += sectionHtml(s, k);
        if (k === pairKeys[pairKeys.length - 1] && pairs) { body += pairs.split('<section').length > 2 ? '<div class="cols">' + pairs + '</div>' : pairs; }
      } else body += sectionHtml(s, k);
    });
    if (tpl === 'zellige') return '<div class="pg"><div class="zband"></div>' + head + '<div class="zband b"></div><div class="cnt">' + body + '</div></div>';
    return '<div class="pg">' + head + body + '</div>';
  }

  function letterHtml(s) {
    var L = s.letter, t = T[s.lang];
    var ct = ['phone', 'email', 'city'].filter(function (k) { return s[k]; }).map(function (k) { return '<span>' + ico(k) + '<span class="v">' + esc(s[k]) + '</span></span>'; }).join('');
    var dateLine = [L.place, L.date].filter(Boolean).join(s.lang === 'fr' ? ', le ' : ' في ');
    return '<div class="pg"><header class="lh"><div><h1 class="nm">' + esc(s.name) + '</h1>' + (s.title ? '<div class="ttl">' + esc(s.title) + '</div>' : '') + '</div><div class="ct">' + ct + '</div></header>' +
      '<div class="lb"><div class="meta"><div class="to">' + esc([L.to, L.org].filter(Boolean).join('\n')) + '</div><div class="dt">' + esc(dateLine) + '</div></div>' +
      (L.subject ? '<div class="subj"><b>' + esc(t.subj) + '</b> ' + esc(L.subject) + '</div>' : '') +
      '<div class="body">' + esc(L.body) + '</div><div class="sig">' + esc(s.name) + '<small>' + (s.lang === 'fr' ? 'Signature' : 'الإمضاء') + '</small></div></div></div>';
  }

  function applySheet(sheet, s, tpl) {
    sheet.className = 'sheet t-' + tpl;
    sheet.dir = s.lang === 'fr' ? 'ltr' : 'rtl';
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
    var sheet = SHEET, s = state;
    if (s.doc === 'letter') {
      applySheet(sheet, s, 'letter');
      sheet.innerHTML = (s.name || s.letter.body) ? letterHtml(s) : '<div class="empty">' + tr('ابدأ بكتابة الاسم ثم اضغط «رسالة جاهزة»', 'Saisissez votre nom puis cliquez sur « Lettre prête »') + '</div>';
    } else {
      applySheet(sheet, s, s.tpl);
      sheet.innerHTML = hasContent(s) ? cvHtml(s, s.tpl, photo) : '<div class="empty">' + tr('تظهر المعاينة هنا مباشرة عندما تبدأ الكتابة ✍️<br>أو اضغط <b>«مثال جاهز»</b> لترى النتيجة.', 'L’aperçu s’affiche ici dès que vous écrivez ✍️<br>ou cliquez sur <b>« Exemple »</b> pour voir le résultat.') + '</div>';
    }
    layout();
    renderScore();
    scheduleThumbs();
  }
  function layout() {
    var sheet = SHEET, host = $('sheetHost'), pg = sheet.querySelector('.pg'), box = $('pvScale'), stage = $('pvStage');
    sheet.style.minHeight = PAGE_H + 'px';
    if (pg) pg.style.minHeight = '';
    var h = pg ? pg.scrollHeight : PAGE_H;
    pages = Math.max(1, Math.ceil((h - 2) / PAGE_H));
    sheet.style.minHeight = pages * PAGE_H + 'px';
    if (pg) pg.style.minHeight = pages * PAGE_H + 'px';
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
    pc.textContent = pages === 1 ? tr('✓ صفحة واحدة', '✓ 1 page') : '⚠ ' + (UI === 'fr' ? pages + ' pages' : pages === 2 ? 'صفحتان' : pages + ' صفحات');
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
    chk(s.summary.length >= 80, 12, tr('اكتب نبذة من جملتين أو ثلاث (توجد أفكار جاهزة 💡)', 'Écrivez un profil de 2 à 3 phrases (idées prêtes 💡)'));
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
    $('scoreTitle').textContent = p >= 90 ? tr('سيرة ذاتية احترافية! 🔥', 'CV professionnel ! 🔥') : p >= 70 ? tr('جيد جدا، اقتربت من النهاية', 'Très bien, vous y êtes presque') : p >= 40 ? tr('واصل، أنت في الطريق الصحيح', 'Continuez, vous êtes sur la bonne voie') : tr('جودة سيرتك الذاتية', 'Qualité de votre CV');
    $('scoreTips').innerHTML = tips.length ? tips.slice(0, 3).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') : '<li class="ok">' + tr('كل شيء مكتمل. حمّل ملف PDF، وبالتوفيق 🤲', 'Tout est complet. Téléchargez le PDF et bonne chance 🤲') + '</li>';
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
    var fr = lang === 'fr', s = fresh();
    if (base) { s.tpl = base.tpl; s.color = base.color; s.font = base.font; s.shape = base.shape === 'none' ? 'round' : base.shape; s.order = base.order.slice(); }
    s.lang = lang;
    s.name = fr ? 'Prénom Nom' : 'الاسم والنسب';
    s.title = fr ? 'Technicienne spécialisée en développement informatique' : 'تقنية متخصصة في التنمية المعلوماتية';
    s.phone = '06 00 00 00 00'; s.email = 'nom@exemple.ma'; s.city = fr ? 'Rabat, Maroc' : 'الرباط، المغرب';
    s.summary = fr ? "Technicienne spécialisée rigoureuse, deux ans d'expérience en développement web et en support informatique. Motivée pour mettre mes compétences au service de l'administration publique et de la modernisation des services aux citoyens."
      : 'تقنية متخصصة منضبطة، لدي سنتان من التجربة في تطوير مواقع الويب والدعم المعلوماتي. أطمح إلى وضع كفاءاتي في خدمة الإدارة العمومية وتحديث الخدمات المقدمة للمواطنين.';
    s.exp = [
      { a: fr ? 'Développeuse web' : 'مطورة ويب', b: fr ? 'Agence web (exemple), Rabat' : 'وكالة رقمية (مثال)، الرباط', c: '2024 - 2026', d: fr ? '- Développement de 12 sites web pour des clients publics et privés\n- Maintenance des bases de données MySQL\n- Formation des utilisateurs' : '- تطوير 12 موقع ويب لفائدة زبناء من القطاع العام والخاص\n- صيانة قواعد البيانات MySQL\n- تكوين المستعملين' },
      { a: fr ? 'Stagiaire support informatique' : 'متدربة في الدعم المعلوماتي', b: fr ? 'Commune (exemple)' : 'جماعة ترابية (مثال)', c: '2023', d: fr ? '- Installation et dépannage du parc informatique (80 postes)' : '- تركيب وإصلاح الحواسيب (80 جهازا)' }
    ];
    s.edu = [
      { a: fr ? 'Diplôme de Technicien Spécialisé en Développement Informatique' : 'دبلوم تقني متخصص في التنمية المعلوماتية', b: fr ? 'ISTA - OFPPT, Rabat' : 'معهد التكنولوجيا التطبيقية (OFPPT)، الرباط', c: '2021 - 2023', d: fr ? 'Mention Très bien' : 'ميزة حسن جدا' },
      { a: fr ? 'Baccalauréat Sciences Physiques' : 'باكالوريا علوم فيزيائية', b: fr ? 'Lycée qualifiant, Rabat' : 'ثانوية تأهيلية، الرباط', c: '2021', d: '' }
    ];
    s.certs = [{ a: fr ? 'Certification Cisco CCNA 1' : 'شهادة Cisco CCNA 1', b: 'Cisco Networking Academy', c: '2023', d: '' }];
    s.skills = [{ n: 'HTML / CSS / JavaScript', l: 5 }, { n: 'PHP & MySQL', l: 4 }, { n: fr ? 'Réseaux informatiques' : 'الشبكات المعلوماتية', l: 3 }, { n: 'Microsoft Office', l: 5 }, { n: fr ? "Travail d'équipe" : 'العمل الجماعي', l: 4 }];
    s.langs = [{ n: fr ? 'Arabe' : 'العربية', l: 5 }, { n: fr ? 'Français' : 'الفرنسية', l: 4 }, { n: fr ? 'Anglais' : 'الإنجليزية', l: 3 }];
    s.interests = fr ? 'Lecture, Bénévolat associatif, Randonnée' : 'القراءة، العمل الجمعوي، المشي في الجبال';
    return s;
  }

  var LIB = {
    it: { ar: 'المعلوميات', fr: 'Informatique',
      sum: { ar: ['تقني متخصص في المعلوميات، متمكن من تطوير التطبيقات وصيانة الشبكات، أبحث عن فرصة للمساهمة في التحول الرقمي للإدارة العمومية.', 'خريج في التنمية المعلوماتية، شغوف بحل المشاكل التقنية والتعلم المستمر، وقادر على العمل بفعالية ضمن فريق.'], fr: ["Technicien spécialisé en informatique, maîtrisant le développement d'applications et la maintenance réseau, souhaitant contribuer à la transformation digitale de l'administration.", "Diplômé en développement informatique, passionné par la résolution de problèmes techniques et l'apprentissage continu."] },
      task: { ar: ['تطوير وصيانة تطبيقات الويب', 'تركيب وإصلاح الحواسيب والطابعات', 'إدارة الشبكة المحلية وحسابات المستخدمين', 'تكوين ومساعدة الموظفين في استعمال البرامج', 'حماية المعطيات وأخذ نسخ احتياطية'], fr: ["Développement et maintenance d'applications web", 'Installation et dépannage du parc informatique', 'Administration du réseau local et des comptes utilisateurs', 'Assistance et formation des utilisateurs', 'Sauvegarde et sécurité des données'] },
      sk: { ar: ['HTML / CSS / JavaScript', 'PHP & MySQL', 'Python', 'الشبكات (Cisco)', 'Windows Server', 'Microsoft Office', 'الأمن المعلوماتي', 'حل المشاكل'], fr: ['HTML / CSS / JavaScript', 'PHP & MySQL', 'Python', 'Réseaux (Cisco)', 'Windows Server', 'Microsoft Office', 'Sécurité informatique', 'Résolution de problèmes'] } },
    health: { ar: 'الصحة والتمريض', fr: 'Santé',
      sum: { ar: ['ممرض(ة) متعدد(ة) الاختصاصات، لدي تجربة في المستعجلات والعلاجات الأساسية، أتميز بالصبر وحسن التعامل مع المرضى.', 'خريج(ة) المعهد العالي للمهن التمريضية وتقنيات الصحة، متحمس(ة) للعمل في المستشفيات العمومية والمساهمة في تحسين جودة العلاج.'], fr: ['Infirmier(ère) polyvalent(e) avec une expérience aux urgences et en soins de base, reconnu(e) pour mon écoute et ma patience.', "Lauréat(e) de l'ISPITS, motivé(e) à servir dans les hôpitaux publics et à améliorer la qualité des soins."] },
      task: { ar: ['تقديم العلاجات التمريضية وتتبع حالة المرضى', 'تحضير وإعطاء الأدوية حسب الوصفة', 'استقبال وتوجيه المرضى في المستعجلات', 'تحسيس المواطنين في حملات التلقيح', 'ملء الملفات الطبية وتتبعها'], fr: ['Réalisation des soins infirmiers et suivi des patients', 'Préparation et administration des traitements', 'Accueil et orientation des patients aux urgences', 'Participation aux campagnes de vaccination', 'Tenue et suivi des dossiers médicaux'] },
      sk: { ar: ['العلاجات الأساسية', 'الإسعافات الأولية', 'تتبع العلامات الحيوية', 'التعقيم والنظافة', 'التواصل مع المرضى', 'العمل تحت الضغط'], fr: ['Soins de base', 'Premiers secours', 'Surveillance des constantes', 'Hygiène et asepsie', 'Communication avec les patients', 'Gestion du stress'] } },
    teach: { ar: 'التعليم', fr: 'Enseignement',
      sum: { ar: ['أستاذ(ة) متحمس(ة)، لدي تجربة في الدعم والتقوية، أؤمن بالتعلم النشيط وأجيد التواصل مع التلاميذ بطريقة بسيطة وواضحة.', 'حاصل(ة) على الإجازة مع رغبة قوية في مزاولة مهنة التدريس والمساهمة في تحسين جودة المدرسة العمومية.'], fr: ['Enseignant(e) motivé(e), expérimenté(e) en soutien scolaire, adepte des pédagogies actives et d\'une communication claire avec les élèves.', 'Titulaire d\'une licence, animé(e) par la vocation d\'enseigner et de contribuer à la qualité de l\'école publique.'] },
      task: { ar: ['تحضير الدروس والجذاذات', 'تقديم حصص الدعم والتقوية', 'تقويم التلاميذ وتتبع تقدمهم', 'تنشيط أندية تربوية', 'التواصل مع أولياء الأمور'], fr: ['Préparation des cours et fiches pédagogiques', 'Animation de séances de soutien scolaire', 'Évaluation et suivi des élèves', "Animation d'un club éducatif", 'Communication avec les parents'] },
      sk: { ar: ['التخطيط البيداغوجي', 'تدبير القسم', 'التقويم التربوي', 'استعمال التكنولوجيا في التعليم', 'التواصل', 'الصبر'], fr: ['Planification pédagogique', 'Gestion de classe', 'Évaluation', 'Numérique éducatif', 'Communication', 'Patience'] } },
    admin: { ar: 'الإدارة والتسيير', fr: 'Administration',
      sum: { ar: ['متصرف(ة) منظم(ة) ودقيق(ة)، متمكن(ة) من تدبير الملفات الإدارية والتواصل مع المرتفقين، أطمح إلى المساهمة في تحسين الخدمة العمومية.', 'خريج(ة) في التسيير، لدي قدرة على التنظيم وتسيير الوقت وإعداد التقارير بجودة عالية.'], fr: ['Profil administratif organisé et rigoureux, maîtrisant la gestion des dossiers et l\'accueil des usagers.', 'Diplômé(e) en gestion, doté(e) d\'un sens aigu de l\'organisation et de la rédaction de rapports.'] },
      task: { ar: ['تدبير البريد الوارد والصادر', 'إعداد التقارير والمراسلات الإدارية', 'استقبال وتوجيه المرتفقين', 'أرشفة الوثائق ورقيا ورقميا', 'تتبع ملفات الموارد البشرية'], fr: ['Gestion du courrier arrivée/départ', 'Rédaction de rapports et correspondances', 'Accueil et orientation des usagers', 'Archivage physique et numérique', 'Suivi des dossiers RH'] },
      sk: { ar: ['التحرير الإداري', 'Microsoft Excel', 'تدبير الأرشيف', 'الاستقبال والتواصل', 'تنظيم الوقت', 'السرية والأمانة'], fr: ['Rédaction administrative', 'Microsoft Excel', 'Gestion des archives', 'Accueil et communication', 'Gestion du temps', 'Discrétion'] } },
    eng: { ar: 'الهندسة والتقنيات', fr: 'Génie & technique',
      sum: { ar: ['تقني في الهندسة المدنية، لدي تجربة في تتبع الأوراش ومراقبة جودة الأشغال، متمكن من AutoCAD وقراءة التصاميم.', 'مهندس دولة، قادر على تسيير المشاريع من الدراسة إلى التنفيذ، مع احترام الآجال والميزانية.'], fr: ['Technicien en génie civil, expérimenté en suivi de chantiers et contrôle qualité, maîtrisant AutoCAD et la lecture de plans.', "Ingénieur d'État capable de piloter des projets de l'étude à la réalisation, dans le respect des délais et budgets."] },
      task: { ar: ['تتبع الأوراش ومراقبة جودة الأشغال', 'إنجاز التصاميم بـ AutoCAD', 'إعداد المتريات والتكاليف', 'تحرير محاضر الورش', 'التنسيق مع المقاولات ومكاتب الدراسات'], fr: ['Suivi de chantier et contrôle qualité', 'Réalisation de plans sur AutoCAD', 'Établissement des métrés et devis', 'Rédaction des PV de chantier', 'Coordination avec entreprises et BET'] },
      sk: { ar: ['AutoCAD', 'Robot / Covadis', 'تتبع الأوراش', 'المتريات', 'السلامة في الورش', 'MS Project'], fr: ['AutoCAD', 'Robot / Covadis', 'Suivi de chantier', 'Métrés', 'Sécurité chantier', 'MS Project'] } },
    fin: { ar: 'المحاسبة والمالية', fr: 'Finance & comptabilité',
      sum: { ar: ['محاسب(ة) دقيق(ة)، متمكن(ة) من المحاسبة العامة والتصريحات الضريبية، أطمح إلى العمل في المالية العمومية.', 'خريج(ة) في التدبير المالي والمحاسباتي، لدي حس تحليلي وقدرة على تتبع الميزانية.'], fr: ['Comptable rigoureux(se), maîtrisant la comptabilité générale et les déclarations fiscales.', 'Diplômé(e) en gestion financière et comptable, doté(e) d\'un esprit d\'analyse et du suivi budgétaire.'] },
      task: { ar: ['تسجيل العمليات المحاسبية', 'إعداد التصريحات الضريبية (TVA، IR)', 'تتبع تنفيذ الميزانية', 'المقاربة البنكية', 'إعداد القوائم التركيبية'], fr: ['Saisie des opérations comptables', 'Déclarations fiscales (TVA, IR)', "Suivi de l'exécution budgétaire", 'Rapprochements bancaires', 'Préparation des états de synthèse'] },
      sk: { ar: ['المحاسبة العامة', 'الجبايات', 'Sage / Excel', 'المالية العمومية', 'التحليل المالي', 'الدقة'], fr: ['Comptabilité générale', 'Fiscalité', 'Sage / Excel', 'Finances publiques', 'Analyse financière', 'Rigueur'] } },
    any: { ar: 'عام / خريج جديد', fr: 'Général / jeune diplômé',
      sum: { ar: ['خريج(ة) جديد(ة) متحمس(ة)، لدي قدرة كبيرة على التعلم والتأقلم، أبحث عن أول فرصة لإبراز كفاءاتي في خدمة الإدارة العمومية.', 'شخص جدي ومسؤول، أحب العمل الجماعي واحترام الوقت، ومستعد للتكوين والتطور باستمرار.'], fr: ["Jeune diplômé(e) motivé(e), doté(e) d'une grande capacité d'apprentissage, à la recherche d'une première opportunité au service de l'administration publique.", 'Personne sérieuse et responsable, appréciant le travail en équipe et la ponctualité.'] },
      task: { ar: ['المشاركة في تنظيم أنشطة جمعوية', 'استقبال الزبناء وتوجيههم', 'إعداد جداول Excel لتتبع العمل', 'العمل وسط فريق لتحقيق الأهداف'], fr: ["Participation à l'organisation d'activités associatives", 'Accueil et orientation de la clientèle', 'Tableaux de suivi sur Excel', "Travail en équipe pour atteindre les objectifs"] },
      sk: { ar: ['Microsoft Office', 'التواصل', 'العمل الجماعي', 'تنظيم الوقت', 'التأقلم', 'روح المسؤولية'], fr: ['Microsoft Office', 'Communication', "Travail d'équipe", 'Gestion du temps', 'Adaptabilité', 'Sens des responsabilités'] } }
  };
  var LETTER_TPL = {
    ar: 'السيد المحترم،\n\nيشرفني أن أتقدم إلى سيادتكم بطلب الترشيح لاجتياز مباراة {poste}، المعلن عنها من طرف {org}.\n\nأنا حاصل(ة) على {diplome}، وقد مكنني تكويني وتجربتي من اكتساب كفاءات أساسية مرتبطة بمجال {domaine}، إلى جانب روح المسؤولية والانضباط والقدرة على العمل ضمن فريق.\n\nإن رغبتي في الالتحاق بإدارتكم نابعة من إيماني بأهمية الخدمة العمومية، واستعدادي التام لوضع مؤهلاتي في خدمة أهدافكم.\n\nتجدون رفقته ملف الترشيح كاملا. وفي انتظار ردكم الإيجابي، تقبلوا سيادتكم فائق عبارات التقدير والاحترام.',
    fr: "Madame, Monsieur,\n\nJ'ai l'honneur de solliciter de votre haute bienveillance ma candidature au concours de recrutement de {poste}, organisé par : {org}.\n\nTitulaire d'un {diplome}, ma formation et mon expérience m'ont permis d'acquérir des compétences solides dans le domaine : {domaine}, ainsi qu'un grand sens des responsabilités, de la rigueur et du travail en équipe.\n\nIntégrer votre administration représente pour moi l'opportunité de mettre mes compétences au service de l'intérêt général.\n\nVous trouverez ci-joint mon dossier de candidature complet. Dans l'attente d'une suite favorable, je vous prie d'agréer, Madame, Monsieur, l'expression de mes salutations distinguées."
  };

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
      var tasksIdea = kind === 'exp' ? '<div class="l-row"><label class="l">' + L[3] + '</label><button type="button" class="idea-btn" data-idea="task" data-i="' + i + '">' + tr('💡 مهام جاهزة', '💡 Missions prêtes') + '</button></div><div class="ideabox" data-for="task-' + i + '"></div>' : '<label class="l">' + L[3] + '</label>';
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
        '<button type="button" class="ib" data-ord="eye" data-i="' + i + '" aria-label="' + tr('إظهار أو إخفاء', 'Afficher ou masquer') + '">' + (state.hidden[k] ? '🙈' : '👁') + '</button></li>';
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
    p.textContent = photo ? '' : '👤';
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
    render(); save();
  }

  function move(arr, i, dir) {
    var j = i + dir; if (j < 0 || j >= arr.length) return false;
    var t = arr[i]; arr[i] = arr[j]; arr[j] = t; return true;
  }

  function onClick(e) {
    var b = e.target.closest('button, [data-tpl]'); if (!b) return;
    var d = b.dataset;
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
      case 'pdfBtn': case 'pdfBtn2': case 'pdfBtnM': printDoc(); break;
      case 'fitBtn': fitOnePage(); break;
      case 'sampleBtn': loadSample(); break;
      case 'clearBtn': clearAll(); break;
      case 'exportBtn': exportJson(); break;
      case 'importBtn': $('importFile').click(); break;
      case 'letterFill': fillLetter(); break;
      case 'phDel': photo = ''; $('photo').value = ''; photoPrev(); render(); save(); break;
      case 'pvOpen': document.body.classList.add('pv-open'); layout(); break;
      case 'pvClose': document.body.classList.remove('pv-open'); break;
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
    box.innerHTML = '<div class="ideas"><div class="ih">💡 ' + tr('المجال:', 'Domaine :') + ' <select data-sector="' + kind + '" data-i="' + (i || '') + '">' + opts + '</select></div>' +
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

  /* PDF عبر نافذة الطباعة */
  function printDoc() {
    if (!state.name) { toast(tr('أدخل الاسم على الأقل قبل التحميل', 'Saisissez au moins votre nom avant de télécharger')); var nm = $('name'); if (nm) { $('accInfo').open = true; nm.focus(); } return; }
    var root = $('printRoot');
    var sheet = SHEET.cloneNode(true);
    // 1123px أكبر شوية من 297mm: كنحددو الطول بالـ mm باش ما تخرجش صفحة خاوية
    var hmm = (pages * 297 - 0.6) + 'mm';
    sheet.style.minHeight = '0'; sheet.style.height = hmm;
    var pg = sheet.querySelector('.pg'); if (pg) pg.style.minHeight = hmm;
    root.innerHTML = ''; root.appendChild(sheet);
    var old = document.title;
    document.title = (state.doc === 'letter' ? 'Lettre-' : 'CV-') + (state.name || 'cv').replace(/[^\p{L}\p{N}]+/gu, '-');
    var go = function () {
      window.print();
      setTimeout(function () { document.title = old; root.innerHTML = ''; }, 800);
    };
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(go); else go();
  }

  function loadSample() {
    if (hasContent(state) && !confirm(tr('سيعوض المثال المعلومات التي كتبتها. هل تريد المتابعة؟', 'L’exemple remplacera vos informations. Continuer ?'))) return;
    var keep = state;
    state = sampleState(keep.lang, keep);
    state.doc = keep.doc; state.fs = keep.fs; state.sp = keep.sp;
    state.letter = { to: keep.lang === 'fr' ? 'Monsieur le Directeur des Ressources Humaines' : 'السيد مدير الموارد البشرية', org: keep.lang === 'fr' ? 'Administration (exemple)' : 'الإدارة (مثال)', place: keep.lang === 'fr' ? 'Rabat' : 'الرباط', date: today(), subject: '', body: '' };
    syncForm(); fillLetter(true); save();
    toast(tr('✓ أضيف مثال جاهز، عوضه بمعلوماتك', '✓ Exemple ajouté, remplacez-le par vos informations'));
  }
  function today() {
    var d = new Date(); var p = function (n) { return (n < 10 ? '0' : '') + n; };
    return p(d.getDate()) + '/' + p(d.getMonth() + 1) + '/' + d.getFullYear();
  }
  function fillLetter(silent) {
    var s = state, L = s.letter, fr = s.lang === 'fr';
    var edu = s.edu.filter(function (x) { return x.a; })[0];
    var poste = s.title || (fr ? '[intitulé du poste]' : '[اسم المنصب]');
    var sk = s.skills.filter(function (x) { return x.n; }).slice(0, 3).map(function (x) { return x.n; }).join(fr ? ', ' : '، ');
    var body = LETTER_TPL[s.lang].split('{poste}').join(poste).split('{org}').join(L.org || (fr ? '[votre administration]' : '[اسم الإدارة]'))
      .split('{diplome}').join(edu ? edu.a : (fr ? '[votre diplôme]' : '[شهادتك]'))
      .split('{domaine}').join(sk || (fr ? '[votre domaine]' : '[مجالك]'));
    if (!silent && L.body && !confirm(tr('ستعوض الرسالة الجاهزة النص الذي كتبته. هل تريد المتابعة؟', 'La lettre prête remplacera votre texte. Continuer ?'))) return;
    L.body = body;
    if (!L.subject) L.subject = fr ? 'Candidature au concours de ' + poste : 'طلب الترشيح لمباراة ' + poste;
    if (!L.date) L.date = today();
    if (!L.to) L.to = fr ? 'Monsieur le Directeur' : 'السيد المدير المحترم';
    Array.prototype.forEach.call(document.querySelectorAll('[data-lt]'), function (n) { n.value = L[n.dataset.lt] || ''; });
    render(); save();
  }
  function clearAll() {
    if (!confirm(tr('هل أنت متأكد من مسح كل المعلومات من هذا الجهاز؟', 'Effacer toutes les informations de cet appareil ?'))) return;
    var keep = { lang: state.lang, tpl: state.tpl, color: state.color, font: state.font };
    state = fresh(); Object.keys(keep).forEach(function (k) { state[k] = keep[k]; });
    photo = ''; $('photo').value = '';
    try { localStorage.removeItem(STORE); localStorage.removeItem(OLD_STORE); localStorage.removeItem(PHOTO_KEY); } catch (e) {}
    syncForm(); toast(tr('✓ تم مسح كل شيء', '✓ Tout est effacé'));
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
    var combos = [['modern', '#1e3d59'], ['creative', '#b45309'], ['zellige', '#0a5c45']];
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
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') document.body.classList.remove('pv-open'); });
    var rt; window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(layout, 120); });
    syncForm();
    // فالتليفون: شريط "المعاينة / PDF" كيبان غير ملي توصل للاستوديو
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (en) { document.body.classList.toggle('in-studio', en[0].isIntersecting); }).observe($('studio'));
    } else document.body.classList.add('in-studio');
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { layout(); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
