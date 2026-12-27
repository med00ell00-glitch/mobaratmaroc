// التكوينات الجامعية (/formations): الأسماء والبحث. نفس الملف للسيرفر والمتصفح.
// المعطيات فـ formations-data.json، والسطر فيها: [المؤسسة، النوع، العنوان، المجالات، العنوان بلغة أخرى، الرابط، نهاية الاعتماد]
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.FormationsCore = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // [الشهادة، العربية، الفرنسية]: الترتيب هو الرقم فالمعطيات
  const TYPES = [
    ['l', 'الإجازة', 'Licence'],
    ['l', 'الإجازة (مسار التميز)', 'Licence (parcours d’excellence)'],
    ['l', 'الإجازة في العلوم والتقنيات', 'Licence en sciences et techniques'],
    ['l', 'الإجازة في التربية', 'Licence d’éducation'],
    ['lp', 'الإجازة المهنية', 'Licence professionnelle'],
    ['lp', 'الإجازة المهنية (مسار التميز)', 'Licence professionnelle (excellence)'],
    ['lp', 'إجازة مهنية جامعية · تكوين مستمر', 'Licence pro d’université · formation continue'],
    ['m', 'الماستر', 'Master'],
    ['m', 'الماستر (مسار التميز)', 'Master (parcours d’excellence)'],
    ['m', 'الماستر المتخصص', 'Master spécialisé'],
    ['m', 'الماستر في العلوم والتقنيات', 'Master en sciences et techniques'],
    ['m', 'ماستر جامعي · تكوين مستمر', 'Master d’université · formation continue'],
    ['d', 'الدكتوراه', 'Doctorat']
  ];
  const DIPLOMAS = [
    ['l', 'الإجازة', 'Licence'],
    ['lp', 'الإجازة المهنية', 'Licence professionnelle'],
    ['m', 'الماستر', 'Master'],
    ['d', 'الدكتوراه', 'Doctorat']
  ];
  const FIELDS = [
    ['eco', 'الاقتصاد والتدبير والتجارة', 'Économie, gestion, commerce'],
    ['droit', 'القانون والعلوم السياسية', 'Droit et sciences politiques'],
    ['info', 'المعلوميات والذكاء الاصطناعي', 'Informatique et IA'],
    ['ing', 'الهندسة والطاقة والصناعة', 'Ingénierie, énergie, industrie'],
    ['phys', 'الفيزياء والكيمياء', 'Physique et chimie'],
    ['math', 'الرياضيات والإحصاء', 'Mathématiques et statistiques'],
    ['sante', 'الصحة والطب', 'Santé et médecine'],
    ['bio', 'البيولوجيا والفلاحة والتغذية', 'Biologie, agriculture, alimentation'],
    ['env', 'البيئة والماء والجغرافيا', 'Environnement, eau, géographie'],
    ['lang', 'اللغات والآداب والترجمة', 'Langues, lettres, traduction'],
    ['isl', 'الدراسات الإسلامية', 'Études islamiques'],
    ['shs', 'التاريخ والفلسفة وعلم النفس والاجتماع', 'Histoire, philosophie, psychologie, sociologie'],
    ['edu', 'التربية والتدريس', 'Éducation et enseignement'],
    ['com', 'الإعلام والتواصل والفنون', 'Médias, communication, arts'],
    ['sport', 'الرياضة والسياحة', 'Sport et tourisme'],
    ['autre', 'متعدد التخصصات', 'Pluridisciplinaire']
  ];

  // توحيد الكتابة: بلا همزات ولا تشكيل ولا حركات فرنسية
  function fold(s) {
    return String(s == null ? '' : s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f\u0610-\u061a\u064b-\u065f\u0670]/g, '')
      .replace(/ـ/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/œ/g, 'oe')
      .replace(/[^a-z0-9\u0621-\u064a\u2d30-\u2d7f]+/g, ' ').trim();
  }
  const STOP = new Set('de du des la le les l d en et a au aux un une of and in the for في و من الى على او'.split(' '));
  // كلمات كيكتبوها الناس بشكل آخر
  const SAME = { ijaza: 'الاجازه', ijasa: 'الاجازه', doctora: 'doctorat', doctorate: 'doctorat', phd: 'doctorat', doktora: 'doctorat', mastere: 'master', masters: 'master', bachelor: 'licence', pro: 'professionnelle', ia: 'intelligence artificielle', ai: 'intelligence artificielle', rh: 'ressources humaines', grh: 'ressources humaines', droit: 'droit', casa: 'casablanca', fez: 'fes', marrakesh: 'marrakech', tangier: 'tanger', tetuan: 'tetouan', psycho: 'psycholog', compta: 'comptab', eco: 'econom', info: 'informati', 'ليسانس': 'الاجازه', 'كازا': 'الدار البيضاء', 'اعلاميات': 'المعلوميات' };
  function words(q) {
    return fold(q).split(' ').filter((w) => w && !STOP.has(w)).map((w) => {
      w = SAME[w] || w;
      if (/^[\u0621-\u064a]/.test(w)) return w.length > 4 ? w.replace(/^(وال|بال|لل|ال)/, '') : w;
      return w.length > 5 ? w.replace(/e?s$/, '') : w;
    });
  }

  function prepare(data) {
    return data.rows.map((r) => {
      const e = data.est[r[0]], u = data.univ[e[0]], c = data.city[e[3]], ty = TYPES[r[1]];
      const row = { t: r[2], alt: r[4] || '', type: r[1], d: ty[0], f: r[3], e: r[0], u: e[0], c: e[3], url: r[5] ? u.b + r[5] : '', x: r[6] || 0 };
      const title = fold(row.t + ' ' + row.alt);
      row.k1 = ' ' + title;
      row.k2 = ' ' + title + ' ' + fold([e[1], e[2] || '', u.ar, u.fr, u.s, c[0], c[1], ty[1], ty[2]].concat(r[3].map((i) => FIELDS[i][1] + ' ' + FIELDS[i][2])).join(' '));
      return row;
    });
  }
  // o: { q, d, f, u, v } — كلها اختيارية. النتائج اللي فيها الكلمة فالعنوان هي الأولى
  function search(rows, o) {
    const w = words(o.q), first = [], rest = [];
    const has = (key, x) => key.includes(x.length < 4 ? ' ' + x : x);
    rows.forEach((r) => {
      if (o.d && r.d !== o.d) return;
      if (o.f != null && !r.f.includes(o.f)) return;
      if (o.u != null && r.u !== o.u) return;
      if (o.v != null && r.c !== o.v) return;
      if (!w.every((x) => has(r.k2, x))) return;
      (w.length && w.some((x) => has(r.k1, x)) ? first : rest).push(r);
    });
    return first.concat(rest);
  }

  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const isAr = (s) => /[\u0600-\u06ff]/.test(s);
  const title = (s) => { const l = isAr(s) ? 'ar' : 'fr'; return '<bdi lang="' + l + '">' + esc(s) + '</bdi>'; };
  // tr(ar, fr) كترجع النص بلغة الصفحة
  function accred(x, tr) {
    if (!x) return '';
    const y = (x - 1) + '/' + x;
    return x > 2026 ? '<span class="fx ok">' + tr('معتمد إلى نهاية ' + y, 'Accrédité jusqu’à fin ' + y) + '</span>'
      : '<span class="fx">' + tr('اعتماد منشور إلى نهاية ' + y + '، تأكد من التجديد', 'Accréditation publiée jusqu’à fin ' + y + ', renouvellement à vérifier') + '</span>';
  }
  return { TYPES, DIPLOMAS, FIELDS, fold, words, prepare, search, esc, title, accred };
});
