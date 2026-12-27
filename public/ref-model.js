/* تنسيق المراجع: كل مرجع خانات، وكيخرج أجزاء [{t: نص، i: مائل}] حسب الطريقة.
 * apa = APA 7، iso = ISO 690 (اسم-سنة)، trad = الطريقة المتداولة بالعربية فالهوامش (الاسم، العنوان، الناشر...). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.RefModel = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var F = {
    who: { l: ['المؤلف (كل مؤلف في سطر: النسب، الاسم)', 'Auteur (un par ligne : Nom, Prénom)'], ph: ['بنعلي، محمد', 'Benali, Mohamed'], area: 1 },
    org: { l: ['المؤلف أو الجهة (كل واحد في سطر: النسب، الاسم)', 'Auteur ou organisme (un par ligne : Nom, Prénom)'], ph: ['المندوبية السامية للتخطيط', 'Haut-Commissariat au Plan'], area: 1, k: 'who' },
    title: { l: ['العنوان', 'Titre'], area: 1 },
    year: { l: ['السنة', 'Année'], ph: ['2024', '2024'] },
    ed: { l: ['رقم الطبعة (إذا لم تكن الأولى)', 'N° d’édition (sauf la première)'], ph: ['2', '2'] },
    pub: { l: ['الناشر', 'Éditeur'] },
    place: { l: ['مكان النشر', 'Lieu de publication'] },
    eds: { l: ['منسق أو محرر الكتاب (كل واحد في سطر: النسب، الاسم)', 'Directeur de l’ouvrage (un par ligne : Nom, Prénom)'], area: 1 },
    book: { l: ['عنوان الكتاب الجماعي', 'Titre de l’ouvrage collectif'] },
    journal: { l: ['اسم المجلة', 'Nom de la revue'] },
    vol: { l: ['المجلد', 'Volume'], ph: ['12', '12'] },
    issue: { l: ['العدد', 'Numéro'], ph: ['3', '3'] },
    pages: { l: ['الصفحات (من - إلى)', 'Pages (de - à)'], ph: ['45-62', '45-62'] },
    kind: { l: ['نوع العمل', 'Type de travail'], ph: ['أطروحة دكتوراه', 'thèse de doctorat'] },
    univ: { l: ['الجامعة أو المؤسسة', 'Université ou établissement'] },
    site: { l: ['اسم الموقع', 'Nom du site'] },
    url: { l: ['الرابط أو DOI (إن وجد)', 'Lien ou DOI (s’il existe)'], ph: ['https://', 'https://'] },
    seen: { l: ['تاريخ الاطلاع', 'Date de consultation'], date: 1 },
    num: { l: ['رقم التقرير (اختياري)', 'N° du rapport (facultatif)'] },
    law: { l: ['النص القانوني كاملا: نوعه ورقمه وتاريخه وموضوعه', 'Texte complet : nature, numéro, date et objet'], ph: ['القانون رقم ... الصادر في ... المتعلق بـ...', 'Loi n° ... du ... relative à ...'], area: 1, k: 'title' },
    bo: { l: ['عدد الجريدة الرسمية وتاريخه', 'N° et date du Bulletin officiel'], ph: ['عدد ... بتاريخ ...', 'n° ... du ...'] },
    page: { l: ['الصفحة التي تستشهد بها (اختياري)', 'Page citée (facultatif)'], ph: ['56', '56'] }
  };
  var TYPES = [
    ['book', ['كتاب', 'Livre'], 'who title year ed pub place url page'],
    ['article', ['مقال في مجلة', 'Article de revue'], 'who title year journal vol issue pages url page'],
    ['chapter', ['فصل في كتاب جماعي', 'Chapitre d’ouvrage'], 'who title year eds book ed pages pub place page'],
    ['thesis', ['أطروحة أو بحث', 'Thèse ou mémoire'], 'who title year kind univ place url page'],
    ['web', ['صفحة في موقع', 'Page web'], 'org title year site url seen'],
    ['law', ['نص قانوني', 'Texte de loi'], 'law bo pages'],
    ['report', ['تقرير', 'Rapport'], 'org title year num pub place url page']
  ];
  var fieldsOf = function (t) { return TYPES.filter(function (x) { return x[0] === t; })[0][2].split(' ').map(function (k) { return Object.assign({ k: k }, F[k]); }); };
  var STYLES = [['apa', 'APA 7'], ['iso', 'ISO 690'], ['trad', ['الاسم ثم العنوان (المتداولة في الهوامش)', 'Nom puis titre (usuelle en note)']]];

  var clean = function (s) { return String(s == null ? '' : s).replace(/[\u0000-\u0009\u000b-\u001f\u007f\ufffe\uffff]/g, ' ').trim(); };
  var one = function (s) { return clean(s).replace(/\s+/g, ' ').replace(/[.,،؛;\s]+$/, ''); };
  function langOf(r) { return r.lang || (/[\u0600-\u06FF]/.test((r.title || '') + (r.who || '')) ? 'ar' : 'fr'); }
  function people(s) {
    return clean(s).split('\n').map(function (x) { return x.replace(/\s+/g, ' ').trim(); }).filter(Boolean).map(function (x) {
      var m = /^([^,،]+)[,،]\s*(.+)$/.exec(x); // بلا فاصلة: هيئة ولا اسم كامل
      return m ? { last: m[1].trim(), first: m[2].trim().replace(/[,،;]+$/, '') } : { last: x.replace(/[,،;]+$/, ''), first: '' };
    });
  }
  var initials = function (f) { return f.split(/\s+/).map(function (w) { return w.split('-').map(function (p) { return p ? Array.from(p)[0].toUpperCase() + '.' : ''; }).filter(Boolean).join('-'); }).join(' '); };
  var W = {
    ar: { and: ' و', c: '، ', nd: 'د.ت.', in_: 'في ', ed: function (n) { return 'ط. ' + n; }, dir: 'محرر', dirs: 'محررون', p: 'ص. ', pp: 'ص. ', al: ' وآخرون', vol: 'المجلد ', no: 'العدد ', seen: 'تاريخ الاطلاع: ', at: 'متاح على الرابط: ', on: '[على الإنترنت]', bo: 'الجريدة الرسمية ', col: ': ' },
    fr: { and: ' et ', c: ', ', nd: 's.d.', in_: 'In ', ed: function (n) { return n + (n === '1' ? 're' : 'e') + ' éd.'; }, dir: 'dir.', dirs: 'dir.', p: 'p. ', pp: 'p. ', al: ' et al.', vol: 'vol. ', no: 'n° ', seen: 'consulté le ', at: 'Disponible à l’adresse : ', on: '[en ligne]', bo: 'Bulletin officiel ', col: ' : ' },
    en: { and: ' & ', c: ', ', nd: 'n.d.', in_: 'In ', ed: function (n) { var d = n % 100; return n + (d > 10 && d < 14 ? 'th' : { 1: 'st', 2: 'nd', 3: 'rd' }[n % 10] || 'th') + ' ed.'; }, dir: 'Ed.', dirs: 'Eds.', p: 'p. ', pp: 'pp. ', al: ' et al.', vol: 'vol. ', no: 'no. ', seen: 'accessed ', at: 'Available at: ', on: '[online]', bo: 'Official Bulletin ', col: ': ' }
  };
  var MONTHS = { ar: ['يناير', 'فبراير', 'مارس', 'أبريل', 'ماي', 'يونيو', 'يوليوز', 'غشت', 'شتنبر', 'أكتوبر', 'نونبر', 'دجنبر'], fr: ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'], en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'] };
  function day(s, l) { var m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(s || ''); return m ? (+m[3]) + (l === 'fr' && +m[3] === 1 ? 'er' : '') + ' ' + MONTHS[l][m[2] - 1] + ' ' + m[1] : one(s); }
  var range = function (s) { return one(s).replace(/^\s*(?:pp?|ص)\.?\s*/i, '').replace(/\s*[-–—]\s*/g, '-'); };
  function link(s) { s = one(s).replace(/\s/g, ''); return /^10\.\d{4,}\//.test(s) ? 'https://doi.org/' + s : /^doi:/i.test(s) ? 'https://doi.org/' + s.slice(4) : s; }
  function join(L, w, max, al) {
    if (max && L.length > max) return L[0] + al;
    return L.length < 2 ? L[0] || '' : L.slice(0, -1).join(w.c) + w.and + L[L.length - 1];
  }

  /* مرجع ==> أجزاء */
  function format(r, style) {
    var P = build(r, style), last = '';
    P = P.map(function (p) { // نقطة وحدة كافية: "s.d.." ولا "؟."
      var t = p.t.replace(/\.{2,}/g, function (m) { return m.length === 2 ? '.' : m; });
      if (/[.?!؟]$/.test(last)) t = t.replace(/^\./, '');
      t = t.replace(/ {2,}/g, ' '); if (!last || / $/.test(last)) t = t.replace(/^[ ,،]+/, '');
      last = t || last; return p.i ? { t: t, i: 1 } : { t: t };
    }).filter(function (p) { return p.t; });
    P[P.length - 1].t = P[P.length - 1].t.replace(/\s+$/, '');
    return P;
  }
  function build(r, style) {
    var l = langOf(r), w = W[l], g = function (k) { return one(r[k]); }, A = people(r.who), E = people(r.eds), out = [];
    var add = function (t, i) { if (t) out.push(i ? { t: t, i: 1 } : { t: t }); };
    // النقطة: ما كتعاودش إلا كانت ديجا (؟ ! .)
    var dot = function (t) { return /[.?!؟…]$/.test(t) ? t : t + '.'; };
    var yr = g('year') || w.nd, ti = g('title') || (l === 'ar' ? '[العنوان]' : l === 'en' ? '[title]' : '[titre]'), ed = g('ed').replace(/\D/g, ''), url = link(r.url), pg = range(r.pages), t = r.type;
    if (ed === '1') ed = '';
    // المجلة والكتاب الجماعي ضروريين: كيبان مكانهم إلا خاويين
    var need = { article: ['journal', ['[اسم المجلة]', '[nom de la revue]', '[journal]']], chapter: ['book', ['[عنوان الكتاب]', '[titre de l’ouvrage]', '[book title]']] }[t];
    if (need && !g(need[0])) { r = Object.assign({}, r); r[need[0]] = need[1][{ ar: 0, fr: 1, en: 2 }[l]]; }
    var bo = g('bo') ? w.bo + g('bo').replace(/^(الجريدة الرسمية|bulletin officiel|b\.?o\.?)\s*/i, '') : '';
    if (t === 'law') {
      if (style === 'trad') { add(ti); if (bo) { add(w.c); add(bo, 1); } if (pg) add(w.c + w.p + pg); add('.'); } else { add(dot(ti) + (bo ? ' ' : '')); if (bo) add(bo, 1); if (pg) add((bo ? w.c : ' ') + w.p + pg); if (bo || pg) add('.'); }
      return out;
    }
    if (style === 'apa') {
      var nm = function (p, rev) { var f = l === 'ar' ? p.first : initials(p.first); return p.first ? (rev ? f + ' ' + p.last : p.last + w.c + f) : p.last; };
      var many = A.map(function (p) { return nm(p); }), who = l === 'en' && many.length > 1 ? many.slice(0, -1).join(', ') + ', & ' + many[many.length - 1] : join(many, w);
      if (many.length > 20) who = many.slice(0, 19).join(w.c) + w.c + '… ' + many[many.length - 1];
      var par = function (L) { L = L.filter(Boolean); return L.length ? ' (' + L.join(w.c) + ')' : ''; };
      if (who) add(who + ' (' + yr + '). ');
      var y2 = who ? '' : ' (' + yr + ')'; // بلا مؤلف: العنوان كيجي الأول
      if (t === 'article') {
        add(dot(ti + y2) + ' '); add(g('journal'), 1);
        if (g('vol')) { add(w.c); add(g('vol'), 1); if (g('issue')) add('(' + g('issue') + ')'); } else if (g('issue')) add(w.c + '(' + g('issue') + ')');
        if (pg) add((g('journal') || g('vol') || g('issue') ? w.c : '') + pg); if (g('journal') || g('vol') || g('issue') || pg) add('.');
      } else if (t === 'chapter') {
        add(dot(ti + y2) + ' ' + w.in_ + (E.length ? join(E.map(function (p) { return nm(p, 1); }), w) + ' (' + (E.length > 1 ? w.dirs : w.dir) + ')' + w.c : ''));
        add(g('book'), 1); add(par([ed && w.ed(ed), pg && w.pp + pg]) + '.'); if (g('pub')) add(' ' + dot(g('pub')));
      } else if (t === 'thesis') {
        add(ti, 1); add(y2 + ' [' + [g('kind') || F.kind.ph[l === 'ar' ? 0 : 1], g('univ')].filter(Boolean).join(w.c) + '].');
      } else {
        add(ti, 1); add(y2 + (t === 'report' ? par([g('num') && (/\D/.test(g('num')) ? g('num') : w.no + g('num'))]) : par([ed && w.ed(ed)])));
        add(/[.?!؟]$/.test(ti) && out[out.length - 1].t === ti ? '' : '.');
        var pb = t === 'web' ? g('site') : g('pub');
        if (pb && !(A.length === 1 && A[0].last === pb)) add(' ' + dot(pb)); // الناشر هو المؤلف: ما كيتعاودش
      }
      if (url) add(' ' + url);
      return out;
    }
    if (style === 'iso') {
      var up = function (s) { return l === 'ar' ? s : s.toUpperCase(); }, ni = function (p) { return up(p.last) + (p.first ? w.c + p.first : ''); }, w2 = l === 'en' ? Object.assign({}, w, { and: ' and ' }) : w;
      add(A.length ? join(A.map(ni), w2, 3, w.al) + w.c + yr + '. ' : '');
      var on = url ? ' ' + w.on : '', imp = [g('place'), g('pub')].filter(Boolean).join(w.col), y3 = A.length ? '' : (imp ? w.c : ' ') + yr + '.';
      if (t === 'article') {
        add(dot(ti) + ' '); add(g('journal'), 1); add(on + '.');
        var d = [g('vol') && w.vol + g('vol'), g('issue') && w.no + g('issue'), pg && w.pp + pg].filter(Boolean).join(w.c); if (d) add(' ' + dot(d.charAt(0).toUpperCase() + d.slice(1)));
        if (!A.length) add(' ' + yr + '.');
      } else if (t === 'chapter') {
        add(dot(ti) + ' ' + (l === 'fr' ? 'In : ' : l === 'ar' ? 'في: ' : 'In: ') + (E.length ? join(E.map(ni), w2, 3, w.al) + ' (' + (E.length > 1 ? w.dirs : w.dir) + ')' + (l === 'ar' ? '، ' : l === 'fr' ? ', ' : ', ') : ''));
        add(g('book'), 1); add('.' + (ed ? ' ' + dot(w.ed(ed)) : '') + (imp ? ' ' + imp + (pg ? w.c : '.') : pg ? ' ' : '') + (pg ? w.pp + pg + '.' : '') + (A.length ? '' : ' ' + yr + '.'));
      } else {
        add(ti, 1); add(on + (on || !/[.?!؟]$/.test(ti) ? '.' : ''));
        if (t === 'thesis') add(' ' + dot((g('kind') || F.kind.ph[l === 'ar' ? 0 : 1]).replace(/^./, function (c) { return c.toUpperCase(); })) + (g('place') || g('univ') ? ' ' + dot([g('place'), g('univ')].filter(Boolean).join(w.col)) : '') + (A.length ? '' : ' ' + yr + '.'));
        else if (t === 'web') add((g('site') && !(A.length === 1 && A[0].last === g('site')) ? ' ' + dot(g('site')) : '') + (A.length ? '' : ' ' + yr + '.'));
        else add((t === 'report' && g('num') ? ' ' + dot((l === 'ar' ? 'تقرير رقم ' : l === 'en' ? 'Report no. ' : 'Rapport n° ') + g('num')) : '') + (ed ? ' ' + dot(w.ed(ed)) : '') + (imp ? ' ' + imp + (y3 && imp ? '' : '.') : '') + y3);
      }
      if (url) add(' ' + w.at + url + (r.seen ? ' [' + w.seen + day(r.seen, l) + ']' : ''));
      return out;
    }
    // المتداولة: محمد بنعلي، العنوان، الطبعة، الناشر، المكان، السنة، ص.
    var full = function (p) { return (p.first ? p.first + ' ' : '') + p.last; }, bits = [], push = function (t, i) { if (t) bits.push({ t: t, i: i }); };
    push(join(A.map(full), l === 'en' ? Object.assign({}, w, { and: ' and ' }) : w, 3, w.al));
    var q = l === 'fr' ? ['« ', ' »'] : l === 'ar' ? ['«', '»'] : ['“', '”'];
    if (t === 'article' || t === 'chapter') push(q[0] + ti + q[1]); else push(ti, 1);
    if (t === 'article') { push(g('journal'), 1); push(g('vol') && w.vol + g('vol')); push(g('issue') && w.no + g('issue')); }
    if (t === 'chapter') { push((l === 'ar' ? 'ضمن: ' : l === 'fr' ? 'in ' : 'in ') + g('book'), 1); if (E.length) push(((l === 'ar' ? 'تنسيق ' : l === 'fr' ? 'sous la direction de ' : 'ed. ') + join(E.map(full), w, 3, w.al)).replace(/ de ([AEIOUÀÂÉÈÊÎÔ])/, ' d’$1')); }
    if (t === 'thesis') { push(g('kind') || F.kind.ph[l === 'ar' ? 0 : 1]); push(g('univ')); }
    if (t === 'web') push(g('site') !== (A[0] && A[0].last) ? g('site') : '');
    if (t === 'report' && g('num')) push((l === 'ar' ? 'تقرير رقم ' : l === 'en' ? 'report no. ' : 'rapport n° ') + g('num'));
    if (ed) push(l === 'ar' ? 'الطبعة ' + ed : w.ed(ed));
    if (t !== 'article') { push(g('pub') !== (A[0] && A[0].last) ? g('pub') : ''); push(g('place')); }
    push(g('year') || w.nd); push(pg && w.pp + pg);
    if (url) push(url); if (url && r.seen) push(w.seen + day(r.seen, l));
    bits.forEach(function (b, i) { if (i) add(w.c); add(b.t, b.i); });
    add('.');
    return out;
  }
  // الإحالة داخل النص
  function cite(r, style) {
    var l = langOf(r), w = W[l], pg = range(r.page), P = pg ? w.c + (/-/.test(pg) ? w.pp : w.p) + pg : '';
    if (style === 'trad') { var s = plain(format(Object.assign({}, r, { pages: r.page || r.pages }), style)); return s; }
    if (r.type === 'law') return '(' + one(r.title).split(/\s+/).slice(0, 5).join(' ') + (one(r.title).split(/\s+/).length > 5 ? '…' : '') + ')';
    var A = people(r.who).map(function (p) { return p.last; });
    var who = !A.length ? (l === 'ar' ? '«' : '« ') + one(r.title).split(/\s+/).slice(0, 4).join(' ') + (l === 'ar' ? '»' : ' »') : A.length > 2 ? A[0] + w.al : join(A, w);
    return '(' + who + w.c + (one(r.year) || w.nd) + P + ')';
  }
  function plain(p) { return p.map(function (x) { return x.t; }).join(''); }
  function key(r) { var a = people(r.who)[0]; return (a ? a.last + ' ' + a.first : one(r.title)).replace(/^(ال|[Ll]['’]|[Ll]es? |[Ll]a )/, '') + ' ' + one(r.year); }
  // العربية أولا إلا كانت أكثر، وكل لغة مرتبة أبجديا
  function sort(L) {
    return L.slice().sort(function (a, b) { var x = langOf(a) === 'ar', y = langOf(b) === 'ar'; return x !== y ? (x ? -1 : 1) : key(a).localeCompare(key(b), x ? 'ar' : 'fr', { sensitivity: 'base' }); });
  }
  return { TYPES: TYPES, STYLES: STYLES, F: F, fieldsOf: fieldsOf, langOf: langOf, format: format, cite: cite, plain: plain, sort: sort, people: people };
});
