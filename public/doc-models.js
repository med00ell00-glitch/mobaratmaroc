/* الوثائق الجاهزة (/documents): النصوص والخانات ديال كل وثيقة، بالعربية والفرنسية.
 * كيخدم فالسيرفر (لائحة الوثائق و SEO) وفالمتصفح (المعاينة و PDF و Word).
 *
 * كل نص هنا مكتوب من عندنا. ما كنحطو لا شعار رسمي، لا ختم، لا نموذج ديال شي إدارة،
 * وما كاين حتى وثيقة كتشهد بشي حاجة باسم إدارة ولا شركة (شهادة عمل، شهادة أجرة...).
 *
 * build(o) كترجع لائحة ديال البلوكات (سطر، فقرة، جدول، إمضاء...)، ونفس اللائحة
 * كتولي HTML (doc-studio.js) ولا Word (doc-word.js).
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.DocModels = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // علامات داخل النص: قيمة كتبها الزائر، ولا خانة باقا خاوية (كتولي نقط)
  var V0 = '\u0001', V1 = '\u0002', E0 = '\u0003', E1 = '\u0004';

  var GROUPS = [
    { id: 'mowatin', t: ['طلبات وشكايات المواطنين', 'Demandes et réclamations des citoyens'], s: ['لكل من يريد مراسلة إدارة أو جماعة أو مؤسسة', 'Pour écrire à une administration, une commune ou un organisme'] },
    { id: 'talib', t: ['الطلبة: إجازة وماستر ودكتوراه', 'Étudiants : licence, master, doctorat'], s: ['طلبات موجهة إلى الكلية أو الأستاذ أو مؤسسة التدريب', 'Pour la faculté, l’encadrant ou l’organisme de stage'] },
    { id: 'charika', t: ['الباحثون عن عمل في الشركات', 'Recherche d’emploi en entreprise'], s: ['رسائل قصيرة إلى المشغل', 'Lettres courtes à l’employeur'] },
    { id: 'morachih', t: ['المترشحون للمباريات', 'Candidats aux concours'], s: ['وثائق ملف الترشيح', 'Pour le dossier de candidature'] },
    { id: 'mowadaf', t: ['الموظفون والأجراء', 'Fonctionnaires et salariés'], s: ['طلبات موجهة إلى الإدارة أو المشغل', 'Demandes adressées à l’administration ou à l’employeur'] },
    { id: 'idara', t: ['العمل الإداري اليومي', 'Travail administratif quotidien'], s: ['مراسلات ومحاضر وتقارير ولوائح', 'Courriers, comptes rendus, rapports et listes'] }
  ];

  var RECIP = [
    ['السيد المدير', 'السيدة المديرة', 'السيد رئيس الجماعة', 'السيد القائد', 'السيد المدير الإقليمي', 'السيد رئيس المصلحة'],
    ['Monsieur le Directeur', 'Madame la Directrice', 'Monsieur le Président de la commune', 'Monsieur le Caïd', 'Monsieur le Directeur provincial', 'Monsieur le Chef de service']
  ];

  /* الخانات المشتركة. shared = معلومات صاحب الوثيقة ولا الإدارة، كيبانو هوما اللولين */
  var FIELDS = {
    name: { l: ['الاسم الكامل', 'Nom complet'], ph: ['الاسم والنسب', 'Prénom Nom'], shared: 1 },
    cin: { l: ['رقم البطاقة الوطنية', 'N° de CIN'], ph: ['AB000000', 'AB000000'], shared: 1 },
    birth: { l: ['تاريخ الازدياد', 'Date de naissance'], type: 'date', shared: 1 },
    birthplace: { l: ['مكان الازدياد', 'Lieu de naissance'], ph: ['مثال: فاس', 'Ex. : Fès'], shared: 1 },
    address: { l: ['العنوان', 'Adresse'], ph: ['الرقم، الزنقة، الحي، المدينة', 'N°, rue, quartier, ville'], wide: 1, shared: 1 },
    phone: { l: ['الهاتف', 'Téléphone'], ph: ['06 00 00 00 00', '06 00 00 00 00'], type: 'tel', shared: 1 },
    job: { l: ['الإطار أو الوظيفة', 'Grade ou fonction'], ph: ['مثال: تقني من الدرجة الثالثة', 'Ex. : technicien de 3e grade'], shared: 1 },
    ppr: { l: ['رقم التأجير (اختياري)', 'N° de PPR (facultatif)'], shared: 1 },
    work: { l: ['مقر العمل', 'Lieu d’affectation'], ph: ['المصلحة أو المؤسسة', 'Service ou établissement'], shared: 1 },
    city: { l: ['حرر في (المدينة)', 'Fait à (ville)'], ph: ['مثال: الرباط', 'Ex. : Rabat'], shared: 1 },
    date: { l: ['تاريخ الوثيقة', 'Date du document'], type: 'date', today: 1 },
    to: { l: ['موجه إلى', 'Destinataire'], ph: ['السيد المدير', 'Monsieur le Directeur'], sug: RECIP, wide: 1 },
    toorg: { l: ['الإدارة أو المؤسسة', 'Administration ou organisme'], ph: ['اسم الإدارة والمدينة', 'Nom de l’administration et ville'], wide: 1 },
    via: { l: ['يرفع الطلب عبر', 'Transmission'], type: 'check', c: ['تحت إشراف السلم الإداري', 'Sous couvert de la voie hiérarchique'], wide: 1 },
    greet: { l: ['صيغة التحية', 'Formule d’ouverture'], sug: [['تحية طيبة وبعد،', 'سلام تام بوجود مولانا الإمام، وبعد،'], []], def: [0, -1], wide: 1, only: 'ar' },
    attach: { l: ['الوثائق المرفقة (اختياري، وثيقة في كل سطر)', 'Pièces jointes (facultatif, une par ligne)'], type: 'area', wide: 1, opt: 1 },
    org: { l: ['اسم الإدارة أو المؤسسة', 'Nom de l’administration ou de l’organisme'], wide: 1, shared: 1 },
    service: { l: ['المديرية أو القسم أو المصلحة', 'Direction, division ou service'], shared: 1 },
    ref: { l: ['الرقم الترتيبي (اختياري)', 'Numéro d’ordre (facultatif)'], ph: ['123/2027', '123/2027'] },
    signer: { l: ['صفة الموقع', 'Qualité du signataire'], ph: ['مثال: رئيس المصلحة', 'Ex. : le chef de service'], shared: 1 }
  };
  function f(key, over) {
    var o = {}, src = FIELDS[key] || {};
    Object.keys(src).forEach(function (k) { o[k] = src[k]; });
    Object.keys(over || {}).forEach(function (k) { o[k] = over[k]; });
    o.k = o.k || key;
    return o;
  }
  var ID = ['name', 'cin', 'address', 'phone'];
  var EMP = ['name', 'job', 'ppr', 'work'];
  var END = ['city', 'date'];
  function fields() {
    var out = [];
    Array.prototype.forEach.call(arguments, function (a) {
      (Array.isArray(a) ? a : [a]).forEach(function (x) { out.push(typeof x === 'string' ? f(x) : x); });
    });
    return out;
  }

  /* ---------- أجزاء مشتركة ---------- */
  function place(o) { return o.t(o.v('city') + '، في ' + o.v('date'), o.v('city') + ', le ' + o.v('date')); }
  function sender(o, emp) {
    var L = [{ t: o.v('name'), b: 1 }];
    if (emp) {
      L.push({ t: o.v('job') });
      if (o.has('ppr')) L.push({ t: o.t('رقم التأجير: ', 'N° de PPR : ') + o.v('ppr') });
      L.push({ t: o.t('مقر العمل: ', 'Affectation : ') + o.v('work') });
    } else {
      L.push({ t: o.t('رقم البطاقة الوطنية: ', 'CIN n° ') + o.v('cin') });
      if (o.knows('cne')) L.push({ t: o.t('رقم الطالب: ', 'N° étudiant : ') + o.v('cne') }, { t: o.t('المستوى والمسلك: ', 'Niveau et filière : ') + o.v('level') });
      else L.push({ t: o.t('العنوان: ', 'Adresse : ') + o.v('address') });
      L.push({ t: o.t('الهاتف: ', 'Tél. : ') + o.v('phone') });
    }
    return L;
  }
  // طلب موجه إلى إدارة: صاحب الطلب، المرسل إليه، الموضوع، النص، التحية، الإمضاء
  function request(o, subject, paras, emp) {
    var out = [
      { k: 'two', a: sender(o, emp), b: [{ t: place(o) }] },
      { k: 'to', lines: [{ t: o.t('إلى ', 'À ') + o.v('to'), b: 1 }, { t: o.v('toorg') }].concat(o.has('via') ? [{ t: o.t('تحت إشراف السلم الإداري', 'Sous couvert de la voie hiérarchique'), s: 1 }] : []) },
      { k: 'subj', rows: [[o.t('الموضوع:', 'Objet :'), subject]] },
      hello(o)
    ];
    paras.filter(Boolean).forEach(function (p) { out = out.concat(typeof p === 'string' ? [{ k: 'p', t: p, i: 1 }] : p); });
    out.push({ k: 'p', i: 1, t: o.t('وفي انتظار ردكم، تقبلوا فائق عبارات التقدير والاحترام.', 'Dans l’attente de votre réponse, je vous prie d’agréer, ' + o.or('to', 'Madame, Monsieur') + ', l’expression de ma considération distinguée.') });
    out.push({ k: 'sign', cols: [[{ t: o.t('الإمضاء', 'Signature') }, { t: o.v('name'), b: 1 }]] });
    return out.concat(attachments(o));
  }
  // بلا تحية إلا مسحها الزائر
  function hello(o) { return { k: 'p', t: o.fr ? o.or('to', 'Madame, Monsieur') + ',' : o.has('greet') ? o.v('greet') : '' }; }
  function attachments(o) {
    return o.has('attach') ? [{ k: 'h', t: o.t('المرفقات:', 'Pièces jointes :'), s: 1 }, { k: 'ul', items: o.lines('attach'), s: 1 }] : [];
  }
  // رأس مراسلة: اسم الإدارة كتابة فقط، بلا شعار
  function head(o) {
    var L = [{ t: o.v('org'), b: 1 }, { t: o.v('service') }];
    if (o.has('ref')) L.push({ t: o.t('رقم: ', 'N° ') + o.v('ref') });
    return { k: 'two', a: L, b: [{ t: place(o) }] };
  }
  function signer(o) { return { k: 'sign', cols: [[{ t: o.v('signer'), b: 1 }, { t: o.t('الإمضاء', 'Signature') }]] }; }
  function section(o, key, title) { return o.has(key) ? [{ k: 'h', t: title }].concat(o.text(key)) : []; }
  function numbered(rows) { return rows.map(function (r, i) { return [String(i + 1)].concat(r); }); }

  // خانات الطالب، والمرسل إليه فالكلية
  var STU = ['name', 'cin', f('cne', { l: ['رقم الطالب (CNE أو مسار)', 'N° étudiant (CNE ou Massar)'], shared: 1 }), 'phone',
    f('level', { l: ['المستوى والمسلك', 'Niveau et filière'], ph: ['مثال: ماستر، القانون الخاص', 'Ex. : master, droit privé'], shared: 1, wide: 1 })];
  var FAC = [f('to', { sug: [['السيد عميد الكلية', 'السيد مدير المؤسسة', 'السيد رئيس الشعبة', 'السيد منسق المسلك', 'الأستاذ(ة) المشرف(ة)'], ['Monsieur le Doyen de la faculté', 'Monsieur le Directeur de l’établissement', 'Monsieur le Chef du département', 'Monsieur le Coordonnateur de la filière', 'Madame, Monsieur le Professeur encadrant']] }),
    f('toorg', { l: ['الكلية أو المؤسسة', 'Faculté ou établissement'], ph: ['اسم المؤسسة والجامعة', 'Établissement et université'] })];

  var REQ = ['to', 'toorg'];
  var OFFICE = ['org', 'service', 'ref'];

  /* ---------- الوثائق ---------- */
  var DOCS = [
    {
      id: 'talab-khatti', g: 'mowatin', star: 1, n: ['طلب خطي عام', 'Demande écrite (tout sujet)'],
      d: ['نموذج يصلح لأي طلب: اكتب ما تريده فقط، والباقي جاهز.', 'Un modèle pour toute demande : écrivez l’essentiel, le reste est prêt.'],
      tip: ['إذا اشترطت الإدارة أن يكون الطلب بخط اليد، فحمل الوثيقة وانقل النص بيدك على ورقة بيضاء ثم وقع.', 'Si une demande manuscrite est exigée, téléchargez le document et recopiez le texte à la main sur une feuille blanche, puis signez.'],
      f: fields(ID, REQ,
        f('subject', { l: ['موضوع الطلب', 'Objet de la demande'], ph: ['مثال: طلب إصلاح الإنارة العمومية', 'Ex. : réparation de l’éclairage public'], wide: 1 }),
        f('what', { l: ['ماذا تطلب؟', 'Que demandez-vous ?'], type: 'area', wide: 1, lead: ['تبدأ الجملة هكذا: «ملتمسا منكم ...»', 'La phrase commence par : « solliciter de votre bienveillance ... »'], sug: [
          ['إصلاح الإنارة العمومية في الحي الذي أسكن فيه', 'ربط منزلي بشبكة الماء الصالح للشرب', 'تمكيني من نسخة من ملفي', 'تمكيني من أداء المبلغ المستحق على أقساط', 'منحي مهلة إضافية لاستكمال ملفي'],
          ['la réparation de l’éclairage public dans mon quartier', 'le raccordement de mon domicile au réseau d’eau potable', 'une copie de mon dossier', 'la possibilité de régler le montant dû en plusieurs versements', 'un délai supplémentaire pour compléter mon dossier']] }),
        f('why', { l: ['السبب أو التوضيح (اختياري)', 'Motif ou précisions (facultatif)'], type: 'area', wide: 1, opt: 1, ph: ['اشرح وضعيتك في جمل قصيرة وواضحة', 'Expliquez votre situation en phrases courtes et claires'] }),
        'attach', 'greet', END),
      build: function (o) {
        return request(o, o.v('subject'), [
          o.t('يشرفني أن أتقدم إلى سيادتكم بهذا الطلب، ' + o.g('ملتمسا', 'ملتمسة', 'ملتمسا(ة)') + ' منكم ' + o.v('what') + '.', 'J’ai l’honneur de solliciter de votre bienveillance ' + o.v('what') + '.')
        ].concat(o.has('why') ? [o.text('why')] : []));
      }
    },
    {
      id: 'chikaya', g: 'mowatin', n: ['شكاية', 'Réclamation'],
      d: ['لعرض مشكل على إدارة أو شركة خدمات وطلب حله.', 'Pour exposer un problème à une administration ou un prestataire et demander une solution.'],
      tip: ['اكتب الوقائع والتواريخ فقط، وتجنب عبارات الاتهام. واحتفظ بنسخة عليها ما يثبت الإيداع.', 'Tenez-vous aux faits et aux dates, sans accusation. Gardez une copie avec une preuve de dépôt.'],
      f: fields(ID, REQ,
        f('subject', { l: ['موضوع الشكاية', 'Objet de la réclamation'], ph: ['مثال: خطأ في فاتورة الماء', 'Ex. : erreur sur une facture d’eau'], wide: 1 }),
        f('since', { l: ['تاريخ وقوع المشكل', 'Date des faits'], type: 'date' }),
        f('facts', { l: ['ماذا وقع؟', 'Que s’est-il passé ?'], type: 'area', wide: 1 }),
        f('what', { l: ['ما الحل الذي تطلبه؟', 'Quelle solution demandez-vous ?'], type: 'area', wide: 1, sug: [
          ['مراجعة ملفي وتصحيح الخطأ', 'إصلاح العطب في أقرب وقت', 'مراجعة الفاتورة وإرجاع المبلغ الزائد', 'موافاتي بجواب كتابي'],
          ['le réexamen de mon dossier et la correction de l’erreur', 'la réparation de la panne dans les meilleurs délais', 'la vérification de la facture et le remboursement du trop-perçu', 'une réponse écrite']] }),
        'attach', 'greet', END),
      build: function (o) {
        return request(o, o.t('شكاية بخصوص: ', 'Réclamation : ') + o.v('subject'), [
          o.t('يؤسفني أن أعرض على سيادتكم المشكل التالي' + (o.has('since') ? '، الذي وقع بتاريخ ' + o.v('since') : '') + ':', 'Je me permets de porter à votre connaissance le problème suivant' + (o.has('since') ? ', survenu le ' + o.v('since') : '') + ' :'),
          o.text('facts'),
          o.t('لذا ألتمس من سيادتكم ' + o.v('what') + '.', 'Je sollicite donc de votre part ' + o.v('what') + '.')
        ]);
      }
    },
    {
      id: 'iltizam-sakan', g: 'mowatin', n: ['التزام السكن (إيواء)', 'Déclaration d’hébergement'],
      d: ['يصرح صاحب المسكن بأن شخصا يسكن معه: ابن، قريب، مكتر...', 'L’hébergeant déclare qu’une personne habite chez lui : enfant, proche...'],
      tip: ['يوقع هذا التصريح صاحب المسكن وليس الشخص الذي يسكن معه. واسأل الجهة المعنية إن كانت تطلب تصحيح الإمضاء أو نموذجا خاصا بها.', 'Ce document est signé par l’hébergeant, pas par la personne hébergée. Demandez au service concerné s’il exige une signature légalisée ou son propre modèle.'],
      f: fields('name', 'cin', 'address',
        f('own', { l: ['صفتك في المسكن', 'Votre qualité'], sug: [['مالك المسكن', 'مكتري المسكن'], ['propriétaire du logement', 'locataire du logement']], wide: 1 }),
        f('guest', { l: ['اسم الشخص الذي يسكن معك', 'Nom de la personne hébergée'] }),
        f('gcin', { l: ['رقم بطاقته الوطنية (اختياري)', 'Son n° de CIN (facultatif)'], opt: 1 }),
        f('link', { l: ['علاقته بك', 'Lien avec vous'], sug: [['ابني', 'ابنتي', 'أخي', 'أختي', 'زوجتي', 'زوجي'], ['mon fils', 'ma fille', 'mon frère', 'ma sœur', 'mon épouse', 'mon époux']], wide: 1 }),
        f('since', { l: ['يسكن معك منذ', 'Hébergé(e) depuis le'], type: 'date' }),
        f('use', { l: ['الغرض (اختياري)', 'Motif (facultatif)'], opt: 1, wide: 1, sug: [['الحصول على شهادة السكنى', 'إنجاز البطاقة الوطنية', 'تكوين ملف مدرسي'], ['obtenir un certificat de résidence', 'établir la carte nationale', 'constituer un dossier scolaire']] }),
        END),
      build: function (o) {
        return [
          { k: 'title', t: o.t('التزام السكن', 'Déclaration d’hébergement') },
          { k: 'p', t: o.t(o.g('أنا الموقع أسفله', 'أنا الموقعة أسفله', 'أنا الموقع(ة) أسفله') + ':', o.g('Je soussigné', 'Je soussignée', 'Je soussigné(e)') + ' :') },
          { k: 'kv', rows: [[o.t('الاسم الكامل', 'Nom complet'), o.v('name')], [o.t('رقم البطاقة الوطنية', 'CIN n°'), o.v('cin')], [o.t('العنوان', 'Adresse'), o.v('address')], [o.t('الصفة', 'Qualité'), o.v('own')]] },
          { k: 'p', t: o.t('أصرح وألتزم بأن الشخص الآتي ذكره:', 'déclare et certifie que la personne désignée ci-après :') },
          { k: 'kv', rows: [[o.t('الاسم الكامل', 'Nom complet'), o.v('guest')]].concat(o.has('gcin') ? [[o.t('رقم البطاقة الوطنية', 'CIN n°'), o.v('gcin')]] : [], [[o.t('علاقته بي', 'Lien avec moi'), o.v('link')]]) },
          { k: 'p', i: 1, t: o.t('يسكن معي في العنوان المذكور أعلاه منذ ' + o.v('since') + '.', 'habite avec moi à l’adresse indiquée ci-dessus depuis le ' + o.v('since') + '.') },
          { k: 'p', i: 1, t: o.has('use') ? o.t('وقد حررت هذا الالتزام من أجل ' + o.v('use') + '، وأتحمل المسؤولية الكاملة عن صحته.', 'Je fais cette déclaration pour le motif suivant : ' + o.v('use') + ', et j’en assume l’entière responsabilité.') : o.t('وقد حررت هذا الالتزام للإدلاء به عند الحاجة، وأتحمل المسؤولية الكاملة عن صحته.', 'La présente déclaration est établie pour servir et valoir ce que de droit, et j’en assume l’entière responsabilité.') },
          { k: 'sign', cols: [[{ t: o.t('حرر في ', 'Fait à ') + place(o) }, { t: o.t('الإمضاء', 'Signature'), b: 1 }]] }
        ];
      }
    },
    {
      id: 'talab-wathiqa', g: 'mowatin', n: ['طلب الحصول على وثيقة', 'Demande d’un document administratif'],
      d: ['لطلب شهادة أو نسخة من وثيقة أو من ملف.', 'Pour demander une attestation, une copie ou un extrait de dossier.'],
      f: fields(ID, REQ,
        f('doc', { l: ['الوثيقة المطلوبة', 'Document demandé'], wide: 1, sug: [
          ['شهادة السكنى', 'شهادة مدرسية', 'كشف النقط', 'نظير من شهادتي الدراسية', 'نسخة من ملفي الإداري'],
          ['un certificat de résidence', 'un certificat de scolarité', 'un relevé de notes', 'un duplicata de mon diplôme', 'une copie de mon dossier administratif']] }),
        f('about', { l: ['معلومات تساعد على إيجادها (اختياري)', 'Informations utiles (facultatif)'], ph: ['رقم الملف، السنة...', 'N° de dossier, année...'], opt: 1, wide: 1 }),
        f('use', { l: ['الغرض منها (اختياري)', 'Motif (facultatif)'], opt: 1, wide: 1, sug: [['استكمال ملف إداري', 'الترشح لمباراة', 'متابعة الدراسة'], ['compléter un dossier administratif', 'me présenter à un concours', 'poursuivre mes études']] }),
        'attach', 'greet', END),
      build: function (o) {
        return request(o, o.t('طلب الحصول على ', 'Demande de document : ') + o.bare('doc'), [
          o.t('يشرفني أن ألتمس من سيادتكم تمكيني من الوثيقة التالية: ' + o.v('doc') + (o.has('use') ? '، وذلك من أجل ' + o.v('use') : '') + '.', 'J’ai l’honneur de vous demander de bien vouloir me délivrer le document suivant : ' + o.v('doc') + (o.has('use') ? ', afin de ' + o.v('use') : '') + '.'),
          o.has('about') && o.t('ولتسهيل البحث، أوافيكم بالمعلومات التالية: ' + o.v('about') + '.', 'Pour faciliter vos recherches, voici les références utiles : ' + o.v('about') + '.')
        ]);
      }
    },
    {
      id: 'talab-tashih', g: 'mowatin', n: ['طلب تصحيح خطأ في وثيقة', 'Demande de rectification d’une erreur'],
      d: ['خطأ في اسم أو رقم أو تاريخ في وثيقة أو لائحة.', 'Erreur de nom, de numéro ou de date sur un document ou une liste.'],
      tip: ['يصلح هذا النموذج للوثائق واللوائح الإدارية. أما أخطاء رسوم الحالة المدنية (عقد الازدياد مثلا)، فاسأل عنها مكتب الحالة المدنية لأن لها مسطرة خاصة.', 'Ce modèle convient aux documents et listes administratifs. Pour une erreur d’état civil (acte de naissance, par exemple), renseignez-vous auprès du bureau d’état civil : la procédure est particulière.'],
      f: fields(ID, REQ,
        f('doc', { l: ['الوثيقة أو اللائحة', 'Document ou liste concernée'], ph: ['مثال: لائحة المترشحين لمباراة ...', 'Ex. : liste des candidats au concours ...'], wide: 1 }),
        f('wrong', { l: ['المكتوب خطأ', 'Mention erronée'] }), f('right', { l: ['الصواب', 'Mention correcte'] }),
        'attach', 'greet', END),
      build: function (o) {
        return request(o, o.t('طلب تصحيح خطأ', 'Demande de rectification d’une erreur'), [
          o.t('يشرفني أن أحيط سيادتكم علما بوجود خطأ يخص معلوماتي في الوثيقة التالية: ' + o.v('doc') + '.', 'J’ai l’honneur de vous signaler une erreur concernant mes informations dans le document suivant : ' + o.v('doc') + '.'),
          [{ k: 'table', w: [50, 50], head: [o.t('المكتوب في الوثيقة', 'Mention erronée'), o.t('الصواب', 'Mention correcte')], rows: [[o.v('wrong'), o.v('right')]] }],
          o.t('لذا ألتمس من سيادتكم التفضل بإعطاء تعليماتكم قصد تصحيح هذا الخطأ.', 'Je vous prie de bien vouloir faire procéder à la correction de cette erreur.')
        ]);
      }
    },
    {
      id: 'ighlaq-hisab', g: 'mowatin', n: ['طلب إغلاق حساب بنكي', 'Demande de clôture de compte bancaire'],
      d: ['طلب موجه إلى وكالتك البنكية.', 'Demande adressée à votre agence bancaire.'],
      tip: ['قبل الطلب، اسحب رصيدك وأوقف الاقتطاعات، وأرجع البطاقة ودفتر الشيكات، واحتفظ بنسخة عليها ما يثبت الإيداع.', 'Avant la demande : videz le compte, arrêtez les prélèvements, restituez carte et chéquier, et gardez une copie avec preuve de dépôt.'],
      f: fields(ID, f('to', { sug: [['السيد مدير الوكالة', 'السيدة مديرة الوكالة'], ['Monsieur le Directeur de l’agence', 'Madame la Directrice de l’agence']] }), f('toorg', { l: ['البنك والوكالة', 'Banque et agence'] }),
        f('num', { l: ['رقم الحساب', 'N° de compte'] }),
        f('back', { l: ['ما سترجعه للبنك (اختياري)', 'Moyens de paiement restitués (facultatif)'], opt: 1, wide: 1, sug: [['البطاقة البنكية', 'البطاقة البنكية ودفتر الشيكات'], ['la carte bancaire', 'la carte bancaire et le chéquier']] }),
        'greet', END),
      build: function (o) {
        return request(o, o.t('طلب إغلاق حساب بنكي', 'Demande de clôture de compte bancaire'), [
          o.t('يشرفني أن ألتمس منكم إغلاق حسابي البنكي المفتوح لدى وكالتكم تحت رقم ' + o.v('num') + '.', 'Je vous prie de bien vouloir procéder à la clôture de mon compte ouvert auprès de votre agence sous le numéro ' + o.v('num') + '.'),
          o.has('back') && o.t('وتجدون رفقته: ' + o.v('back') + '.', 'Je vous restitue ci-joint : ' + o.v('back') + '.'),
          o.t('وأرجو منكم تسليمي وثيقة تثبت إغلاق الحساب، وإخباري بأي مبلغ متبق علي أو لفائدتي.', 'Je vous remercie de me remettre un justificatif de clôture et de m’informer de tout solde restant dû ou à me restituer.')
        ]);
      }
    },
    {
      id: 'faskh-ichtirak', g: 'mowatin', n: ['طلب إلغاء اشتراك', 'Demande de résiliation d’abonnement'],
      d: ['هاتف، إنترنت، ناد رياضي، تأمين أو أي خدمة أخرى.', 'Téléphone, internet, salle de sport ou tout autre service.'],
      tip: ['راجع عقدك أولا: قد ينص على مدة دنيا أو أجل للإشعار. واحتفظ بما يثبت الإيداع.', 'Relisez d’abord votre contrat : il peut prévoir une durée minimale ou un préavis. Gardez une preuve de dépôt.'],
      f: fields(ID, 'to', f('toorg', { l: ['الشركة أو الوكالة', 'Société ou agence'] }),
        f('serv', { l: ['الخدمة', 'Service'], wide: 1, sug: [['الاشتراك في الإنترنت', 'الاشتراك الهاتفي', 'الاشتراك في النادي الرياضي'], ['abonnement internet', 'abonnement téléphonique', 'abonnement à la salle de sport']] }),
        f('num', { l: ['رقم العقد أو الخط', 'N° de contrat ou de ligne'] }),
        f('from', { l: ['ابتداء من (اختياري)', 'À compter du (facultatif)'], type: 'date', opt: 1 }),
        f('why', { l: ['السبب (اختياري)', 'Motif (facultatif)'], opt: 1, wide: 1 }),
        'attach', 'greet', END),
      build: function (o) {
        return request(o, o.t('طلب إلغاء اشتراك', 'Résiliation d’abonnement'), [
          o.t('يشرفني أن أطلب منكم إلغاء اشتراكي التالي: ' + o.v('serv') + '، رقم ' + o.v('num') + (o.has('from') ? '، وذلك ابتداء من ' + o.v('from') : '') + '.', 'Je vous prie de bien vouloir résilier mon abonnement suivant : ' + o.v('serv') + ', n° ' + o.v('num') + (o.has('from') ? ', à compter du ' + o.v('from') : '') + '.'),
          o.has('why') && o.t('وذلك للسبب التالي: ' + o.v('why') + '.', 'Motif de la résiliation : ' + o.v('why') + '.'),
          o.t('وأرجو منكم موافاتي بتأكيد كتابي للإلغاء، وبآخر فاتورة إن وجدت.', 'Je vous remercie de m’adresser une confirmation écrite ainsi que la dernière facture, le cas échéant.')
        ]);
      }
    },
    {
      id: 'talab-qard', g: 'mowatin', n: ['طلب قرض أو تسهيل بنكي', 'Demande de prêt ou de facilité bancaire'],
      d: ['طلب قرض، أو إعادة جدولة، أو تأجيل أقساط.', 'Demande de prêt, de rééchelonnement ou de report d’échéances.'],
      tip: ['قارن بين عدة عروض، واسأل عن الكلفة الإجمالية قبل التوقيع. ولا تلتزم بقسط يفوق قدرتك.', 'Comparez plusieurs offres et demandez le coût total avant de signer. Ne vous engagez pas au-delà de vos moyens.'],
      f: fields(ID, 'job', f('to', { sug: [['السيد مدير الوكالة', 'السيدة مديرة الوكالة'], ['Monsieur le Directeur de l’agence', 'Madame la Directrice de l’agence']] }), f('toorg', { l: ['البنك والوكالة', 'Banque et agence'] }),
        f('what', { l: ['ماذا تطلب؟', 'Que demandez-vous ?'], wide: 1, sug: [['الحصول على قرض', 'إعادة جدولة قرضي الحالي', 'تأجيل أداء أقساط قرضي'], ['un prêt', 'le rééchelonnement de mon prêt en cours', 'le report des échéances de mon prêt']] }),
        f('amount', { l: ['المبلغ بالدرهم', 'Montant en dirhams'] }), f('dur', { l: ['المدة', 'Durée'], ph: ['مثال: 24 شهرا', 'Ex. : 24 mois'] }),
        f('why', { l: ['الغرض أو السبب', 'Objet ou motif'], wide: 1 }),
        'attach', 'greet', END),
      build: function (o) {
        return request(o, o.t('طلب ', 'Demande : ') + o.bare('what'), [
          o.t('يشرفني أن أتقدم إليكم بهذا الطلب من أجل ' + o.v('what') + '، وفق ما يلي:', 'J’ai l’honneur de solliciter auprès de votre agence ' + o.v('what') + ', selon les éléments suivants :'),
          [{ k: 'kv', rows: [[o.t('المبلغ', 'Montant'), o.v('amount') + o.t(' درهم', ' dirhams')], [o.t('المدة', 'Durée'), o.v('dur')], [o.t('الغرض أو السبب', 'Objet ou motif'), o.v('why')], [o.t('المهنة', 'Profession'), o.v('job')]] }],
          o.t('وأبقى رهن إشارتكم لتقديم أي وثيقة أو توضيح ترونه ضروريا لدراسة الطلب.', 'Je reste à votre disposition pour tout document ou renseignement utile à l’étude de ma demande.')
        ]);
      }
    },
    {
      id: 'talab-tadrib', g: 'talib', n: ['طلب تدريب', 'Demande de stage'],
      d: ['للطلبة والمتدربين: تدريب في إدارة أو شركة.', 'Pour étudiants et stagiaires : stage en administration ou entreprise.'],
      f: fields(ID, REQ,
        f('school', { l: ['مؤسسة الدراسة أو التكوين', 'Établissement de formation'], wide: 1 }),
        f('spec', { l: ['التخصص والمستوى', 'Spécialité et niveau'], wide: 1 }),
        f('start', { l: ['من', 'Du'], type: 'date' }), f('end', { l: ['إلى غاية', 'Au'], type: 'date' }),
        f('dept', { l: ['المصلحة المرغوب فيها (اختياري)', 'Service souhaité (facultatif)'], opt: 1, wide: 1 }),
        'attach', 'greet', END),
      build: function (o) {
        return request(o, o.t('طلب تدريب', 'Demande de stage'), [
          o.t('أتابع دراستي في ' + o.v('school') + '، تخصص ' + o.v('spec') + '، ويشرفني أن ألتمس من سيادتكم قبولي لإجراء تدريب في مؤسستكم من ' + o.v('start') + ' إلى غاية ' + o.v('end') + '.', 'Actuellement en formation à ' + o.v('school') + ', spécialité ' + o.v('spec') + ', j’ai l’honneur de solliciter un stage au sein de votre établissement, du ' + o.v('start') + ' au ' + o.v('end') + '.'),
          o.has('dept') && o.t('وأرغب في إجراء هذا التدريب في المصلحة التالية: ' + o.v('dept') + '.', 'Je souhaiterais effectuer ce stage dans le service suivant : ' + o.v('dept') + '.'),
          o.t('وألتزم باحترام النظام الداخلي لمؤسستكم وبالمحافظة على السر المهني.', 'Je m’engage à respecter le règlement intérieur de votre établissement et le secret professionnel.')
        ]);
      }
    },
    {
      id: 'tadallom', g: 'mowatin', n: ['تظلم من قرار إداري', 'Recours gracieux'],
      d: ['لطلب مراجعة قرار صدر عن إدارة.', 'Pour demander la révision d’une décision administrative.'],
      tip: ['هناك آجال قانونية للطعن في القرارات. قدم التظلم بسرعة، واستشر محاميا إذا كان الأمر مهما.', 'Des délais légaux s’appliquent aux recours. Agissez vite et consultez un avocat si l’enjeu est important.'],
      f: fields(ID, REQ,
        f('dec', { l: ['القرار المعني', 'Décision concernée'], wide: 1 }),
        f('ddate', { l: ['تاريخ القرار أو التبليغ', 'Date de la décision ou de sa notification'], type: 'date' }),
        f('why', { l: ['لماذا تطلب المراجعة؟', 'Pourquoi demandez-vous sa révision ?'], type: 'area', wide: 1 }),
        'attach', 'greet', END),
      build: function (o) {
        return request(o, o.t('تظلم بخصوص: ', 'Recours gracieux : ') + o.v('dec'), [
          o.t('يشرفني أن أتقدم إلى سيادتكم بهذا التظلم بخصوص القرار المشار إليه أعلاه، والمؤرخ في ' + o.v('ddate') + '، وذلك للأسباب التالية:', 'J’ai l’honneur de former un recours gracieux contre la décision citée en objet, datée du ' + o.v('ddate') + ', pour les raisons suivantes :'),
          o.text('why', 3),
          o.t('لذا ألتمس من سيادتكم إعادة النظر في هذا القرار وموافاتي بجوابكم كتابة.', 'Je vous prie donc de bien vouloir réexaminer cette décision et de me répondre par écrit.')
        ]);
      }
    },
    {
      id: 'talab-maw3id', g: 'mowatin', n: ['طلب موعد أو مقابلة', 'Demande de rendez-vous'],
      d: ['لطلب لقاء مع مسؤول لعرض موضوع معين.', 'Pour demander un entretien avec un responsable.'],
      f: fields(ID, REQ,
        f('subject', { l: ['الموضوع الذي ستعرضه', 'Sujet à aborder'], wide: 1 }),
        f('when', { l: ['الأوقات المناسبة لك (اختياري)', 'Vos disponibilités (facultatif)'], ph: ['مثال: كل صباح قبل الساعة 11', 'Ex. : tous les matins avant 11 h'], opt: 1, wide: 1 }),
        'greet', END),
      build: function (o) {
        return request(o, o.t('طلب موعد', 'Demande de rendez-vous'), [
          o.t('يشرفني أن ألتمس من سيادتكم التفضل بتحديد موعد لمقابلتكم، قصد عرض الموضوع التالي: ' + o.v('subject') + '.', 'J’ai l’honneur de solliciter un rendez-vous afin de vous exposer le sujet suivant : ' + o.v('subject') + '.'),
          o.has('when') && o.t('والأوقات المناسبة لي هي: ' + o.v('when') + '. وأبقى رهن إشارتكم في أي موعد آخر.', 'Mes disponibilités : ' + o.v('when') + '. Je reste à votre disposition pour toute autre date.'),
          o.t('ويمكنكم الاتصال بي على رقم الهاتف المذكور أعلاه.', 'Vous pouvez me joindre au numéro de téléphone indiqué ci-dessus.')
        ]);
      }
    },
    {
      id: 'talab-3amal', g: 'charika', n: ['طلب عمل', 'Demande d’emploi'],
      d: ['طلب قصير موجه إلى مؤسسة أو شركة.', 'Une demande courte adressée à une entreprise ou un établissement.'],
      tip: ['لرسالة ترشيح مفصلة مع سيرة ذاتية، استعمل استوديو السيرة الذاتية في الموقع.', 'Pour une lettre de motivation détaillée avec un CV, utilisez le Studio CV du site.'],
      f: fields(ID, REQ,
        f('post', { l: ['العمل المطلوب', 'Poste recherché'], ph: ['مثال: محاسب', 'Ex. : comptable'] }),
        f('diploma', { l: ['الشهادة أو التكوين', 'Diplôme ou formation'] }),
        f('exp', { l: ['التجربة (اختياري)', 'Expérience (facultatif)'], ph: ['مثال: سنتان في محاسبة المقاولات', 'Ex. : deux ans en comptabilité d’entreprise'], opt: 1, wide: 1 }),
        'attach', 'greet', END),
      build: function (o) {
        return request(o, o.t('طلب عمل: ', 'Demande d’emploi : ') + o.v('post'), [
          o.t('يشرفني أن أتقدم إلى سيادتكم بهذا الطلب قصد العمل في مؤسستكم في منصب ' + o.v('post') + '.', 'J’ai l’honneur de vous présenter ma candidature au poste ' + o.de('post') + ' au sein de votre établissement.'),
          o.t('وأحيطكم علما بأنني ' + o.g('حاصل', 'حاصلة', 'حاصل(ة)') + ' على ' + o.v('diploma') + (o.has('exp') ? '، ولدي تجربة: ' + o.v('exp') : '') + '.', 'Je suis titulaire du diplôme suivant : ' + o.v('diploma') + '.' + (o.has('exp') ? ' Mon expérience : ' + o.v('exp') + '.' : '')),
          o.t('وأبقى رهن إشارتكم لإجراء مقابلة في الموعد الذي يناسبكم.', 'Je reste à votre disposition pour un entretien à la date qui vous conviendra.')
        ]);
      }
    },
    {
      id: 'tasrih-bicharaf', g: 'mowatin', n: ['تصريح بالشرف', 'Déclaration sur l’honneur'],
      d: ['عدم العمل، ضياع البطاقة الوطنية، صحة المعلومات، أو أي تصريح آخر.', 'Non-emploi, perte de la carte nationale, exactitude des informations ou autre.'],
      tip: ['لا تصرح إلا بما هو صحيح. وتأكد أولا إن كانت الإدارة تفرض نموذجا خاصا بها أو تصحيح الإمضاء.', 'Ne déclarez que des faits exacts. Vérifiez d’abord si l’administration impose son propre modèle ou une légalisation de signature.'],
      f: fields('name', 'cin', 'birth', 'birthplace', 'address',
        f('decl', { l: ['بماذا تصرح؟ (تصريح في كل سطر)', 'Que déclarez-vous ? (une déclaration par ligne)'], type: 'area', wide: 1, sug: [
          ['أن جميع المعلومات والوثائق الواردة في ملفي صحيحة', 'أنني لا أزاول أي عمل في الوقت الحالي', 'أن بطاقتي الوطنية ضاعت مني', 'أنني أسكن في العنوان المذكور أعلاه'],
          ['que toutes les informations et pièces de mon dossier sont exactes', 'que je n’exerce actuellement aucune activité professionnelle', 'que j’ai perdu ma carte nationale', 'que je réside à l’adresse indiquée ci-dessus']] }),
        END),
      build: function (o) {
        return [
          { k: 'title', t: o.t('تصريح بالشرف', 'Déclaration sur l’honneur') },
          { k: 'p', t: o.t(o.g('أنا الموقع أسفله', 'أنا الموقعة أسفله', 'أنا الموقع(ة) أسفله') + ':', o.g('Je soussigné', 'Je soussignée', 'Je soussigné(e)') + ' :') },
          { k: 'kv', rows: [
            [o.t('الاسم الكامل', 'Nom complet'), o.v('name')],
            [o.t('تاريخ ومكان الازدياد', 'Date et lieu de naissance'), o.v('birth') + o.t('، ', ', ') + o.v('birthplace')],
            [o.t('رقم البطاقة الوطنية', 'CIN n°'), o.v('cin')],
            [o.t('العنوان', 'Adresse'), o.v('address')]] },
          { k: 'p', t: o.t('أصرح بشرفي:', 'déclare sur l’honneur :') },
          { k: 'ul', items: o.lines('decl', 2) },
          { k: 'p', i: 1, t: o.t('وأتحمل المسؤولية الكاملة عن صحة هذا التصريح، الذي حررته للإدلاء به عند الحاجة.', 'J’assume l’entière responsabilité de l’exactitude de la présente déclaration, établie pour servir et valoir ce que de droit.') },
          { k: 'sign', cols: [[{ t: o.t('حرر في ', 'Fait à ') + place(o) }, { t: o.t('الإمضاء', 'Signature'), b: 1 }]] }
        ];
      }
    },

    {
      id: 'motaba3a-tarachoh', g: 'charika', n: ['رسالة متابعة بعد الترشيح أو المقابلة', 'Relance après candidature ou entretien'],
      d: ['لشكر المشغل والسؤال عن مآل ترشيحك.', 'Pour remercier l’employeur et demander où en est votre candidature.'],
      tip: ['انتظر أسبوعا على الأقل بعد الترشيح أو المقابلة، واكتف برسالة واحدة قصيرة.', 'Attendez au moins une semaine après la candidature ou l’entretien, et limitez-vous à une seule relance courte.'],
      f: fields(ID, f('to', { sug: [['السيد مدير الموارد البشرية', 'السيدة مديرة الموارد البشرية'], ['Monsieur le Directeur des ressources humaines', 'Madame la Directrice des ressources humaines']], ph: ['السيد مدير الموارد البشرية', 'Monsieur le Directeur des ressources humaines'] }), f('toorg', { l: ['الشركة', 'Entreprise'], ph: ['اسم الشركة والمدينة', 'Nom de l’entreprise et ville'] }),
        f('post', { l: ['المنصب', 'Poste'], wide: 1 }),
        f('step', { l: ['آخر خطوة', 'Dernière étape'], wide: 1, sug: [['المقابلة', 'إرسال ملف الترشيح'], ['l’entretien', 'l’envoi de ma candidature']] }),
        f('sdate', { l: ['تاريخها', 'Date'], type: 'date' }),
        'greet', END),
      build: function (o) {
        return request(o, o.t('متابعة ترشيح: ', 'Suivi de candidature : ') + o.v('post'), [
          o.t('أشكركم على الاهتمام الذي أوليتموه لترشيحي لمنصب ' + o.v('post') + '، وعلى الوقت الذي خصصتموه له. وكانت آخر خطوة هي ' + o.v('step') + ' بتاريخ ' + o.v('sdate') + '.', 'Je vous remercie de l’attention portée à ma candidature au poste ' + o.de('post') + '. La dernière étape a été ' + o.v('step') + ', le ' + o.v('sdate') + '.'),
          o.t('وما زلت ' + o.g('مهتما', 'مهتمة', 'مهتما(ة)') + ' بهذا المنصب، وأكون لكم ' + o.g('شاكرا', 'شاكرة', 'شاكرا(ة)') + ' لو تفضلتم بإخباري بمآل ترشيحي.', 'Ce poste m’intéresse toujours, et je vous serais reconnaissant' + o.g('', 'e', '(e)') + ' de bien vouloir m’informer de la suite donnée à ma candidature.'),
          o.t('وأبقى رهن إشارتكم لتقديم أي معلومة إضافية.', 'Je reste à votre disposition pour tout complément d’information.')
        ]);
      }
    },
    {
      id: 'risalat-master', g: 'talib', n: ['رسالة تحفيز للماستر أو الدكتوراه', 'Lettre de motivation (master ou doctorat)'],
      d: ['لملف الترشيح لمسلك الماستر أو لتكوين الدكتوراه.', 'Pour un dossier de candidature en master ou en doctorat.'],
      tip: ['غيّر الجمل الجاهزة بما يخصك: لجنة الانتقاء تقرأ عشرات الرسائل، وما يميز رسالتك هو مشروعك أنت.', 'Personnalisez les phrases prêtes : la commission lit des dizaines de lettres, c’est votre projet qui fait la différence.'],
      f: fields('name', 'cin', 'address', 'phone', FAC,
        f('prog', { l: ['المسلك أو التكوين المطلوب', 'Formation visée'], ph: ['مثال: ماستر تدبير الموارد البشرية', 'Ex. : master en gestion des ressources humaines'], wide: 1 }),
        f('diploma', { l: ['آخر شهادة حصلت عليها', 'Dernier diplôme obtenu'], ph: ['مثال: الإجازة في الاقتصاد', 'Ex. : licence en économie'], wide: 1 }),
        f('why', { l: ['لماذا هذا التكوين؟', 'Pourquoi cette formation ?'], type: 'area', wide: 1, sug: [
          ['يتوافق هذا التكوين مع المواد التي تفوقت فيها خلال دراستي.', 'أرغب في تعميق معارفي وتطوير قدراتي في البحث.', 'أنجزت بحث نهاية الدراسة في موضوع قريب من هذا التخصص.'],
          ['Cette formation correspond aux matières dans lesquelles j’ai le mieux réussi.', 'Je souhaite approfondir mes connaissances et développer mes capacités de recherche.', 'Mon projet de fin d’études portait sur un sujet proche de cette spécialité.']] }),
        f('plan', { l: ['مشروعك بعد التكوين أو موضوع بحثك', 'Votre projet ou sujet de recherche'], type: 'area', wide: 1 }),
        'attach', 'greet', END),
      build: function (o) {
        return request(o, o.t('رسالة تحفيز للترشح إلى: ', 'Candidature : ') + o.v('prog'), [
          o.t('يشرفني أن أتقدم إلى سيادتكم بترشيحي للتكوين التالي: ' + o.v('prog') + '، وأنا ' + o.g('حاصل', 'حاصلة', 'حاصل(ة)') + ' على ' + o.v('diploma') + '.', 'J’ai l’honneur de vous présenter ma candidature à la formation suivante : ' + o.v('prog') + '. Je suis titulaire du diplôme suivant : ' + o.v('diploma') + '.'),
          o.text('why', 3),
          o.t('أما مشروعي فهو كالتالي:', 'Mon projet est le suivant :'),
          o.text('plan', 3),
          o.t('وأبقى رهن إشارة لجنة الانتقاء لإجراء مقابلة أو تقديم أي توضيح.', 'Je reste à la disposition de la commission pour un entretien ou toute précision.')
        ]);
      }
    },
    {
      id: 'sahb-bac', g: 'talib', n: ['طلب سحب شهادة أصلية', 'Demande de retrait d’un diplôme original'],
      d: ['لسحب شهادة الباكالوريا أو شهادة أخرى من الكلية، مؤقتا أو نهائيا.', 'Retrait du baccalauréat ou d’un autre diplôme, provisoire ou définitif.'],
      tip: ['السحب النهائي قد يعني إلغاء التسجيل. اسأل مصلحة الشؤون الطلابية قبل تقديم الطلب.', 'Un retrait définitif peut entraîner l’annulation de l’inscription. Renseignez-vous auprès de la scolarité avant toute demande.'],
      f: fields(STU, FAC,
        f('doc', { l: ['الشهادة', 'Diplôme'], wide: 1, sug: [['شهادة الباكالوريا', 'شهادة الإجازة'], ['le baccalauréat', 'la licence']] }),
        f('mode', { l: ['نوع السحب', 'Type de retrait'], wide: 1, sug: [['سحبا مؤقتا', 'سحبا نهائيا'], ['provisoire', 'définitif']] }),
        f('use', { l: ['الغرض (اختياري)', 'Motif (facultatif)'], opt: 1, wide: 1, sug: [['الترشح لمباراة', 'التسجيل في مؤسسة أخرى'], ['me présenter à un concours', 'm’inscrire dans un autre établissement']] }),
        'greet', END),
      build: function (o) {
        return request(o, o.t('طلب سحب ', 'Demande de retrait : ') + o.bare('doc'), [
          o.t('يشرفني أن ألتمس من سيادتكم تمكيني من سحب ' + o.v('doc') + ' الأصلية المودعة بملفي لدى مؤسستكم ' + o.v('mode') + (o.has('use') ? '، وذلك من أجل ' + o.v('use') : '') + '.', 'J’ai l’honneur de solliciter le retrait (' + o.v('mode') + ') de l’original du diplôme suivant, déposé dans mon dossier : ' + o.v('doc') + (o.has('use') ? ', afin de ' + o.v('use') : '') + '.')
        ]);
      }
    },
    {
      id: 'talab-ichraf', g: 'talib', n: ['طلب الإشراف على بحث', 'Demande d’encadrement'],
      d: ['لمراسلة أستاذ من أجل الإشراف على بحث إجازة أو ماستر أو أطروحة.', 'Pour demander à un enseignant d’encadrer un mémoire ou une thèse.'],
      f: fields(STU, FAC,
        f('work', { k: 'kind', l: ['نوع البحث', 'Type de travail'], shared: 0, ph: null, wide: 1, sug: [['بحث الإجازة', 'رسالة الماستر', 'أطروحة الدكتوراه'], ['projet de fin d’études de licence', 'mémoire de master', 'thèse de doctorat']] }),
        f('subject', { l: ['الموضوع المقترح', 'Sujet proposé'], wide: 1 }),
        f('body', { l: ['فكرة البحث في بضعة أسطر', 'Le projet en quelques lignes'], type: 'area', wide: 1 }),
        'attach', 'greet', END),
      build: function (o) {
        return request(o, o.t('طلب الإشراف على ', 'Demande d’encadrement : ') + o.v('kind'), [
          o.t('يشرفني أن ألتمس منكم الإشراف على عملي الجامعي (' + o.v('kind') + ') الذي أعتزم إنجازه في الموضوع التالي: ' + o.v('subject') + '.', 'J’ai l’honneur de solliciter votre encadrement pour mon travail de recherche (' + o.v('kind') + ') sur le sujet suivant : ' + o.v('subject') + '.'),
          o.text('body', 3),
          o.t('وأبقى رهن إشارتكم لمناقشة الموضوع وتعديله حسب توجيهاتكم.', 'Je reste à votre disposition pour échanger sur ce sujet et l’adapter selon vos orientations.')
        ]);
      }
    },
    {
      id: 'talab-monaqacha', g: 'talib', n: ['طلب مناقشة بحث أو أطروحة', 'Demande de soutenance'],
      d: ['لطلب تحديد تاريخ المناقشة بعد إنهاء البحث.', 'Pour demander la programmation de la soutenance.'],
      tip: ['غالبا ما يشترط إذن الأستاذ المشرف. واسأل مؤسستك عن الوثائق المطلوبة وعدد نسخ البحث.', 'L’accord de l’encadrant est souvent exigé. Demandez à votre établissement la liste des pièces et le nombre d’exemplaires.'],
      f: fields(STU, FAC,
        f('kind', { l: ['نوع البحث', 'Type de travail'], wide: 1, sug: [['بحث الإجازة', 'رسالة الماستر', 'أطروحة الدكتوراه'], ['projet de fin d’études de licence', 'mémoire de master', 'thèse de doctorat']] }),
        f('subject', { l: ['عنوان البحث', 'Titre du travail'], wide: 1 }),
        f('prof', { l: ['الأستاذ(ة) المشرف(ة)', 'Encadrant(e)'] }),
        f('when', { l: ['الفترة المقترحة (اختياري)', 'Période souhaitée (facultatif)'], opt: 1 }),
        'attach', 'greet', END),
      build: function (o) {
        return request(o, o.t('طلب مناقشة ', 'Demande de soutenance : ') + o.v('kind'), [
          o.t('يشرفني أن أحيط سيادتكم علما بأنني أنهيت إعداد البحث التالي، وألتمس منكم الموافقة على برمجة مناقشته:', 'J’ai l’honneur de vous informer que j’ai achevé le travail suivant et de solliciter la programmation de sa soutenance :'),
          [{ k: 'kv', rows: [[o.t('نوع البحث', 'Type de travail'), o.v('kind')], [o.t('العنوان', 'Titre'), o.v('subject')], [o.t('الإشراف', 'Encadrement'), o.v('prof')]].concat(o.has('when') ? [[o.t('الفترة المقترحة', 'Période souhaitée'), o.v('when')]] : []) }],
          o.t('وأبقى رهن إشارتكم لاستكمال أي وثيقة مطلوبة.', 'Je reste à votre disposition pour compléter mon dossier si nécessaire.')
        ]);
      }
    },
    {
      id: 'bahth-midani', g: 'talib', n: ['طلب إجراء بحث ميداني', 'Demande d’autorisation d’enquête de terrain'],
      d: ['لطلب معطيات أو توزيع استمارة أو إجراء مقابلات داخل مؤسسة.', 'Pour recueillir des données, diffuser un questionnaire ou mener des entretiens.'],
      f: fields(STU, REQ,
        f('school', { l: ['مؤسسة الدراسة', 'Établissement d’études'], wide: 1 }),
        f('subject', { l: ['موضوع البحث', 'Sujet de recherche'], wide: 1 }),
        f('what', { l: ['ما تريد القيام به', 'Ce que vous souhaitez faire'], type: 'area', wide: 1, sug: [
          ['توزيع استمارة على الموظفين', 'إجراء مقابلات مع بعض المسؤولين', 'الاطلاع على معطيات إحصائية غير سرية'],
          ['diffuser un questionnaire auprès du personnel', 'mener des entretiens avec des responsables', 'consulter des données statistiques non confidentielles']] }),
        f('start', { l: ['من', 'Du'], type: 'date' }), f('end', { l: ['إلى غاية', 'Au'], type: 'date' }),
        'attach', 'greet', END),
      build: function (o) {
        return request(o, o.t('طلب الترخيص بإجراء بحث ميداني', 'Demande d’autorisation d’enquête de terrain'), [
          o.t('في إطار دراستي في ' + o.v('school') + '، أنجز بحثا في موضوع: ' + o.v('subject') + '.', 'Dans le cadre de mes études à ' + o.v('school') + ', je réalise une recherche sur le sujet suivant : ' + o.v('subject') + '.'),
          o.t('لذا ألتمس من سيادتكم الترخيص لي داخل مؤسستكم، من ' + o.v('start') + ' إلى غاية ' + o.v('end') + '، بما يلي:', 'Je sollicite donc l’autorisation, au sein de votre établissement, du ' + o.v('start') + ' au ' + o.v('end') + ', de :'),
          [{ k: 'ul', items: o.lines('what', 2) }],
          o.t('وألتزم باستعمال المعطيات لأغراض البحث العلمي فقط، وباحترام سريتها.', 'Je m’engage à n’utiliser ces données qu’à des fins de recherche et à en respecter la confidentialité.')
        ]);
      }
    },
    {
      id: 'talab-mobarat', g: 'morachih', n: ['طلب المشاركة في مباراة', 'Demande de participation à un concours'],
      d: ['الطلب الخطي الذي يرافق ملف الترشيح.', 'La demande manuscrite qui accompagne le dossier.'],
      tip: ['كثير من الإعلانات تطلب طلبا بخط اليد: انقل النص بيدك على ورقة بيضاء ثم وقع. وإذا أرفقت الإدارة نموذجا خاصا بها، فاستعمله.', 'Beaucoup d’avis exigent une demande manuscrite : recopiez le texte à la main puis signez. Si l’administration fournit son propre modèle, utilisez-le.'],
      f: fields(ID, 'birth', 'birthplace', REQ,
        f('post', { l: ['المنصب أو الدرجة كما في الإعلان', 'Poste ou grade (comme dans l’avis)'], wide: 1 }),
        f('cdate', { l: ['تاريخ المباراة (اختياري)', 'Date du concours (facultatif)'], type: 'date', opt: 1 }),
        f('diploma', { l: ['الشهادة', 'Diplôme'] }), f('spec', { l: ['التخصص', 'Spécialité'] }),
        'attach', 'greet', END),
      build: function (o) {
        return request(o, o.t('طلب المشاركة في مباراة توظيف ', 'Demande de participation au concours de recrutement : ') + o.v('post'), [
          o.t('يشرفني أن أتقدم إلى سيادتكم بطلب المشاركة في مباراة توظيف ' + o.v('post') + (o.has('cdate') ? '، المقرر إجراؤها بتاريخ ' + o.v('cdate') : '') + '.', 'J’ai l’honneur de solliciter ma participation au concours de recrutement suivant : ' + o.v('post') + (o.has('cdate') ? ', prévu le ' + o.v('cdate') : '') + '.'),
          o.t('وأحيطكم علما بأنني ' + o.g('مزداد', 'مزدادة', 'مزداد(ة)') + ' بتاريخ ' + o.v('birth') + ' في ' + o.v('birthplace') + '، و' + o.g('حاصل', 'حاصلة', 'حاصل(ة)') + ' على ' + o.v('diploma') + '، تخصص ' + o.v('spec') + '.', o.g('Né', 'Née', 'Né(e)') + ' le ' + o.v('birth') + ' à ' + o.v('birthplace') + ', je suis titulaire du diplôme suivant : ' + o.v('diploma') + ', spécialité ' + o.v('spec') + '.'),
          o.t('وتجدون رفقة هذا الطلب الوثائق المطلوبة في إعلان المباراة.', 'Vous trouverez ci-joint les pièces demandées dans l’avis de concours.')
        ]);
      }
    },
    {
      id: 'talab-moraja3a', g: 'morachih', n: ['طلب مراجعة نتيجة أو لائحة', 'Demande de réexamen d’un résultat'],
      d: ['إذا لم يظهر اسمك في لائحة، أو أردت مراجعة نتيجتك.', 'Si votre nom manque sur une liste ou pour faire vérifier un résultat.'],
      tip: ['قدم الطلب في أقرب وقت، وارفق وصل الإيداع أو التسجيل إن وجد.', 'Déposez la demande au plus vite, avec votre reçu de dépôt ou d’inscription si vous en avez un.'],
      f: fields(ID, REQ,
        f('post', { l: ['المباراة', 'Concours'], wide: 1 }),
        f('num', { l: ['رقم التسجيل أو الامتحان (اختياري)', 'N° d’inscription ou d’examen (facultatif)'], opt: 1 }),
        f('what', { l: ['ماذا تطلب؟', 'Que demandez-vous ?'], type: 'area', wide: 1, sug: [
          ['التحقق من سبب عدم ورود اسمي في لائحة المترشحين المدعوين', 'إعادة احتساب نقطي في الاختبار الكتابي', 'إفادتي بالسبب الذي أدى إلى عدم قبول ملفي'],
          ['la vérification de l’absence de mon nom sur la liste des candidats convoqués', 'la vérification du calcul de mes notes à l’épreuve écrite', 'la communication du motif de rejet de mon dossier']] }),
        'attach', 'greet', END),
      build: function (o) {
        return request(o, o.t('طلب مراجعة بخصوص مباراة ', 'Demande de réexamen, concours : ') + o.v('post'), [
          o.t('يشرفني أن أحيط سيادتكم علما بأنني ' + o.g('ترشحت', 'ترشحت', 'ترشحت') + ' للمباراة المذكورة أعلاه' + (o.has('num') ? ' تحت رقم ' + o.v('num') : '') + '.', 'J’ai l’honneur de vous informer que j’ai présenté ma candidature au concours cité en objet' + (o.has('num') ? ', sous le numéro ' + o.v('num') : '') + '.'),
          o.t('وألتمس من سيادتكم التفضل ب' + 'النظر في طلبي الرامي إلى ' + o.v('what') + '.', 'Je sollicite de votre bienveillance ' + o.v('what') + '.')
        ]);
      }
    },

    {
      id: 'talab-rokhsa', g: 'mowadaf', n: ['طلب رخصة (عطلة)', 'Demande de congé'],
      d: ['رخصة سنوية أو استثنائية أو غيرها.', 'Congé annuel, exceptionnel ou autre.'],
      f: fields(EMP, REQ, 'via',
        f('kind', { l: ['نوع الرخصة', 'Type de congé'], wide: 1, sug: [['رخصة سنوية', 'رخصة استثنائية', 'رخصة بدون أجر'], ['congé annuel', 'congé exceptionnel', 'congé sans solde']] }),
        f('days', { l: ['المدة', 'Durée'], ph: ['مثال: 10 أيام', 'Ex. : 10 jours'] }),
        f('start', { l: ['من', 'Du'], type: 'date' }), f('end', { l: ['إلى غاية', 'Au'], type: 'date' }),
        f('why', { l: ['السبب (اختياري)', 'Motif (facultatif)'], opt: 1, wide: 1 }),
        f('subst', { l: ['من سيعوضك؟ (اختياري)', 'Remplaçant(e) (facultatif)'], opt: 1 }),
        'attach', 'greet', END),
      build: function (o) {
        return request(o, o.t('طلب ' + o.v('kind'), 'Demande ' + o.de('kind')), [
          o.t('يشرفني أن ألتمس من سيادتكم الموافقة على استفادتي من ' + o.v('kind') + '، مدتها ' + o.v('days') + '، ابتداء من ' + o.v('start') + ' إلى غاية ' + o.v('end') + '.', 'J’ai l’honneur de solliciter votre accord pour une absence (' + o.v('kind') + ') d’une durée de ' + o.v('days') + ', du ' + o.v('start') + ' au ' + o.v('end') + '.'),
          o.has('why') && o.t('وذلك للسبب التالي: ' + o.v('why') + '.', 'Motif de la demande : ' + o.v('why') + '.'),
          o.has('subst') && o.t('وسيتولى القيام بمهامي خلال هذه المدة: ' + o.v('subst') + '.', 'Pendant cette période, mes tâches seront assurées par : ' + o.v('subst') + '.')
        ], 1);
      }
    },
    {
      id: 'talab-chahadat-3amal', g: 'mowadaf', n: ['طلب شهادة عمل أو أجرة', 'Demande d’attestation de travail ou de salaire'],
      d: ['لطلب شهادة من إدارتك أو مشغلك.', 'Pour demander une attestation à votre employeur.'],
      f: fields(EMP, REQ, 'via',
        f('doc', { l: ['الشهادة المطلوبة', 'Attestation demandée'], wide: 1, sug: [['شهادة عمل', 'شهادة أجرة', 'شهادة عمل وشهادة أجرة'], ['une attestation de travail', 'une attestation de salaire', 'une attestation de travail et une attestation de salaire']] }),
        f('use', { l: ['الغرض منها (اختياري)', 'Motif (facultatif)'], opt: 1, wide: 1, sug: [['تكوين ملف إداري', 'تكوين ملف قرض', 'طلب تأشيرة'], ['constituer un dossier administratif', 'constituer un dossier de crédit', 'demander un visa']] }),
        'greet', END),
      build: function (o) {
        return request(o, o.t('طلب ', 'Demande : ') + o.bare('doc'), [
          o.t('يشرفني أن ألتمس من سيادتكم تسليمي ' + o.v('doc') + (o.has('use') ? '، وذلك من أجل ' + o.v('use') : '') + '.', 'J’ai l’honneur de vous demander de bien vouloir me délivrer ' + o.v('doc') + (o.has('use') ? ', afin de ' + o.v('use') : '') + '.')
        ], 1);
      }
    },
    {
      id: 'tarkhis-mobarat', g: 'mowadaf', n: ['طلب الترخيص باجتياز مباراة', 'Demande d’autorisation de passer un concours'],
      d: ['للموظف الذي يريد المشاركة في مباراة إدارة أخرى.', 'Pour l’agent qui souhaite se présenter à un concours.'],
      f: fields(EMP, REQ, 'via',
        f('post', { l: ['المباراة والدرجة', 'Concours et grade'], wide: 1 }),
        f('corg', { l: ['الجهة المنظمة', 'Organisme organisateur'], wide: 1 }),
        f('cdate', { l: ['تاريخ المباراة (اختياري)', 'Date du concours (facultatif)'], type: 'date', opt: 1 }),
        'attach', 'greet', END),
      build: function (o) {
        return request(o, o.t('طلب الترخيص باجتياز مباراة', 'Demande d’autorisation de participer à un concours'), [
          o.t('يشرفني أن ألتمس من سيادتكم الترخيص لي باجتياز مباراة ' + o.v('post') + '، المنظمة من طرف ' + o.v('corg') + (o.has('cdate') ? '، بتاريخ ' + o.v('cdate') : '') + '.', 'J’ai l’honneur de solliciter l’autorisation de participer au concours suivant : ' + o.v('post') + ', organisé par ' + o.v('corg') + (o.has('cdate') ? ', le ' + o.v('cdate') : '') + '.'),
          o.t('وألتزم بمواصلة أداء مهامي بشكل عاد خلال فترة التحضير لهذه المباراة.', 'Je m’engage à continuer d’assurer normalement mes fonctions pendant la préparation de ce concours.')
        ], 1);
      }
    },
    {
      id: 'istiqala', g: 'mowadaf', n: ['طلب استقالة', 'Lettre de démission'],
      d: ['رسالة قصيرة وواضحة لإنهاء العمل.', 'Lettre courte et claire pour quitter son poste.'],
      tip: ['في القطاع الخاص، يشترط قانون الشغل أن يصحح إمضاء الأجير على الاستقالة لدى الجهة المختصة، مع احترام أجل الإخطار. أما الموظف العمومي فيخضع لنظامه الخاص.', 'Dans le secteur privé, le Code du travail exige une signature légalisée sur la démission et le respect du préavis. L’agent public relève de son propre statut.'],
      f: fields(EMP, REQ,
        f('last', { l: ['آخر يوم عمل', 'Dernier jour de travail'], type: 'date' }),
        f('why', { l: ['السبب (اختياري)', 'Motif (facultatif)'], opt: 1, wide: 1, sug: [['أسباب شخصية', 'الالتحاق بعمل آخر', 'متابعة الدراسة'], ['raisons personnelles', 'nouvel emploi', 'poursuite d’études']] }),
        'greet', END),
      build: function (o) {
        return request(o, o.t('طلب استقالة', 'Démission'), [
          o.t('يؤسفني أن أخبركم بقراري تقديم استقالتي من منصب ' + o.v('job') + ' الذي أشغله حاليا' + (o.has('why') ? '، وذلك للسبب التالي: ' + o.v('why') : '') + '.', 'Je vous informe de ma décision de démissionner du poste ' + o.de('job') + ' que j’occupe actuellement' + (o.has('why') ? ', pour le motif suivant : ' + o.v('why') : '') + '.'),
          o.t('وسيكون آخر يوم عمل لي هو ' + o.v('last') + '، بعد احترام أجل الإخطار المعمول به. وألتزم بتسليم مهامي والوثائق التي بحوزتي في أحسن الظروف.', 'Mon dernier jour de travail sera le ' + o.v('last') + ', dans le respect du préavis applicable. Je m’engage à transmettre mes dossiers dans de bonnes conditions.'),
          o.t('وألتمس منكم تسليمي شهادة العمل وتصفية مستحقاتي. وأشكركم على ثقتكم.', 'Je vous prie de me remettre mon certificat de travail et de procéder au règlement de mes droits. Je vous remercie de la confiance que vous m’avez accordée.')
        ], 1);
      }
    },
    {
      id: 'talab-tarqiya', g: 'mowadaf', n: ['طلب ترقية أو مراجعة الأجرة', 'Demande de promotion ou d’augmentation'],
      d: ['لعرض تجربتك وإنجازاتك وطلب تحسين وضعيتك.', 'Pour présenter votre parcours et demander une évolution.'],
      f: fields(EMP, REQ, 'via',
        f('what', { l: ['ماذا تطلب؟', 'Que demandez-vous ?'], wide: 1, sug: [['الاستفادة من الترقية', 'مراجعة أجرتي'], ['une promotion', 'une révision de mon salaire']] }),
        f('since', { l: ['تعمل هنا منذ', 'En poste depuis le'], type: 'date' }),
        f('done', { l: ['أهم إنجازاتك (إنجاز في كل سطر)', 'Vos principales réalisations (une par ligne)'], type: 'area', wide: 1 }),
        'attach', 'greet', END),
      build: function (o) {
        return request(o, o.t('طلب ', 'Demande : ') + o.bare('what'), [
          o.t('يشرفني أن أتقدم إلى سيادتكم بهذا الطلب من أجل ' + o.v('what') + '، علما أنني أعمل لديكم منذ ' + o.v('since') + '.', 'En poste depuis le ' + o.v('since') + ', j’ai l’honneur de solliciter ' + o.v('what') + '.'),
          o.t('وخلال هذه المدة، ساهمت في ما يلي:', 'Durant cette période, j’ai notamment contribué à :'),
          [{ k: 'ul', items: o.lines('done', 3) }],
          o.t('وأبقى رهن إشارتكم لمناقشة هذا الطلب في الوقت الذي يناسبكم.', 'Je reste à votre disposition pour en discuter au moment qui vous conviendra.')
        ], 1);
      }
    },
    {
      id: 'talab-intiqal', g: 'mowadaf', n: ['طلب انتقال', 'Demande de mutation'],
      d: ['للانتقال إلى مدينة أو مصلحة أخرى.', 'Pour changer de ville ou de service.'],
      f: fields(EMP, REQ, 'via',
        f('dest', { l: ['الوجهة المطلوبة', 'Affectation souhaitée'], wide: 1 }),
        f('since', { l: ['تعمل في المقر الحالي منذ', 'En poste depuis le'], type: 'date' }),
        f('why', { l: ['سبب الطلب', 'Motif'], type: 'area', wide: 1, sug: [['الالتحاق بأسرتي', 'أسباب صحية', 'تقريب مقر العمل من مقر السكن'], ['rapprochement familial', 'raisons de santé', 'rapprochement du lieu de résidence']] }),
        'attach', 'greet', END),
      build: function (o) {
        return request(o, o.t('طلب انتقال', 'Demande de mutation'), [
          o.t('يشرفني أن أتقدم إلى سيادتكم بطلب الانتقال من مقر عملي الحالي (' + o.v('work') + ')، الذي أعمل به منذ ' + o.v('since') + '، إلى ' + o.v('dest') + '.', 'J’ai l’honneur de solliciter ma mutation de mon affectation actuelle (' + o.v('work') + '), que j’occupe depuis le ' + o.v('since') + ', vers : ' + o.v('dest') + '.'),
          o.t('ويرجع سبب هذا الطلب إلى ما يلي: ' + o.v('why') + '.', 'Motif de ma demande : ' + o.v('why') + '.'),
          o.t('وأملي كبير في أن يحظى طلبي بموافقتكم.', 'J’espère que ma demande retiendra votre attention.')
        ], 1);
      }
    },
    {
      id: 'tabrir-ghiyab', g: 'mowadaf', n: ['تبرير غياب', 'Justification d’absence'],
      d: ['لتوضيح سبب الغياب وإرفاق ما يثبته.', 'Pour expliquer une absence et joindre un justificatif.'],
      f: fields(EMP, REQ, 'via',
        f('start', { l: ['الغياب من', 'Absence du'], type: 'date' }), f('end', { l: ['إلى غاية (اتركه فارغا ليوم واحد)', 'Au (vide pour un seul jour)'], type: 'date', opt: 1 }),
        f('why', { l: ['السبب', 'Motif'], wide: 1, sug: [['وعكة صحية', 'ظرف عائلي طارئ', 'موعد إداري'], ['un problème de santé', 'un imprévu familial', 'un rendez-vous administratif']] }),
        'attach', 'greet', END),
      build: function (o) {
        var one = o.has('start') && (!o.has('end') || o.raw('end') === o.raw('start'));
        return request(o, o.t('تبرير غياب', 'Justification d’absence'), [
          o.t('يشرفني أن أحيط سيادتكم علما بأنني تغيبت عن العمل ' + (one ? 'يوم ' + o.v('start') : 'من ' + o.v('start') + ' إلى غاية ' + o.v('end')) + '، بسبب ' + o.v('why') + '.', 'J’ai l’honneur de vous informer que j’ai été ' + o.g('absent', 'absente', 'absent(e)') + (one ? ' le ' + o.v('start') : ' du ' + o.v('start') + ' au ' + o.v('end')) + ', en raison du motif suivant : ' + o.v('why') + '.'),
          o.has('attach') && o.t('وتجدون رفقته ما يثبت ذلك.', 'Vous trouverez ci-joint les justificatifs correspondants.'),
          o.t('وأرجو من سيادتكم قبول هذا التبرير.', 'Je vous prie de bien vouloir accepter cette justification.')
        ], 1);
      }
    },

    {
      id: 'morasala', g: 'idara', n: ['مراسلة إدارية', 'Lettre administrative'],
      d: ['رسالة بين إدارتين أو مصلحتين، مع جمل جاهزة.', 'Courrier entre services, avec phrases prêtes.'],
      f: fields(OFFICE, 'to', 'toorg',
        f('subject', { l: ['الموضوع', 'Objet'], wide: 1 }),
        f('mref', { l: ['المرجع (اختياري)', 'Référence (facultatif)'], ph: ['مثال: رسالتكم رقم 45 بتاريخ ...', 'Ex. : votre lettre n° 45 du ...'], opt: 1, wide: 1 }),
        f('body', { l: ['نص المراسلة', 'Texte de la lettre'], type: 'area', wide: 1, big: 1, sug: [
          ['يشرفني أن أوافيكم رفقته بالوثائق المشار إليها أعلاه، قصد اتخاذ المتعين.', 'جوابا على مراسلتكم المشار إليها في المرجع أعلاه، يشرفني أن أحيطكم علما بما يلي:', 'يشرفني أن أطلب منكم موافاتي بالمعلومات التالية في أقرب الآجال:', 'تذكيرا بمراسلتي السابقة في الموضوع، أرجو منكم التفضل بموافاتي بجوابكم.'],
          ['J’ai l’honneur de vous transmettre ci-joint les documents cités en objet, pour suite à donner.', 'En réponse à votre courrier cité en référence, j’ai l’honneur de vous informer de ce qui suit :', 'J’ai l’honneur de vous demander de bien vouloir me communiquer, dans les meilleurs délais, les informations suivantes :', 'Suite à mon précédent courrier resté sans réponse, je vous prie de bien vouloir me faire part de votre retour.']] }),
        'attach', 'greet', 'signer', END),
      build: function (o) {
        return [head(o),
          { k: 'to', lines: [{ t: o.t('إلى ', 'À ') + o.v('to'), b: 1 }, { t: o.v('toorg') }] },
          { k: 'subj', rows: [[o.t('الموضوع:', 'Objet :'), o.v('subject')]].concat(o.has('mref') ? [[o.t('المرجع:', 'Réf. :'), o.v('mref')]] : []) },
          hello(o)
        ].concat(o.text('body', 4), [
          { k: 'p', i: 1, t: o.t('وتقبلوا فائق عبارات التقدير والاحترام.', 'Veuillez agréer, ' + o.or('to', 'Madame, Monsieur') + ', l’expression de ma considération distinguée.') },
          signer(o)], attachments(o));
      }
    },
    {
      id: 'da3wat-ijtima3', g: 'idara', n: ['دعوة لحضور اجتماع', 'Convocation à une réunion'],
      d: ['التاريخ والمكان وجدول الأعمال في صفحة واحدة.', 'Date, lieu et ordre du jour sur une page.'],
      f: fields(OFFICE, 'to', f('toorg', { opt: 1 }),
        f('subject', { l: ['موضوع الاجتماع', 'Objet de la réunion'], wide: 1 }),
        f('mdate', { l: ['تاريخ الاجتماع', 'Date de la réunion'], type: 'date' }), f('mtime', { l: ['الساعة', 'Heure'], type: 'time' }),
        f('mplace', { l: ['المكان', 'Lieu'], wide: 1 }),
        f('agenda', { l: ['جدول الأعمال (نقطة في كل سطر)', 'Ordre du jour (un point par ligne)'], type: 'area', wide: 1 }),
        'greet', 'signer', END),
      build: function (o) {
        return [head(o),
          { k: 'to', lines: [{ t: o.t('إلى ', 'À ') + o.v('to'), b: 1 }].concat(o.has('toorg') ? [{ t: o.v('toorg') }] : []) },
          { k: 'subj', rows: [[o.t('الموضوع:', 'Objet :'), o.t('دعوة لحضور اجتماع', 'Convocation à une réunion')]] },
          hello(o),
          { k: 'p', i: 1, t: o.t('يشرفني أن أدعوكم إلى حضور الاجتماع الذي سيخصص لموضوع: ' + o.v('subject') + '، وذلك وفق ما يلي:', 'J’ai l’honneur de vous inviter à la réunion consacrée au sujet suivant : ' + o.v('subject') + ', qui se tiendra comme suit :') },
          { k: 'kv', rows: [[o.t('التاريخ', 'Date'), o.v('mdate')], [o.t('الساعة', 'Heure'), o.v('mtime')], [o.t('المكان', 'Lieu'), o.v('mplace')]] },
          { k: 'h', t: o.t('جدول الأعمال', 'Ordre du jour') },
          { k: 'ol', items: o.lines('agenda', 3) },
          { k: 'p', i: 1, t: o.t('ونظرا لأهمية هذا الاجتماع، أرجو منكم الحضور في الوقت المحدد.', 'Compte tenu de l’importance de cette réunion, je vous remercie de votre présence et de votre ponctualité.') },
          signer(o)];
      }
    },
    {
      id: 'mahdar-ijtima3', g: 'idara', n: ['محضر اجتماع', 'Procès-verbal de réunion'],
      d: ['الحضور والنقاش والقرارات في جداول مرتبة.', 'Présents, discussions et décisions en tableaux clairs.'],
      f: fields('org', 'service',
        f('subject', { l: ['موضوع الاجتماع', 'Objet de la réunion'], wide: 1 }),
        f('mdate', { l: ['تاريخ الاجتماع', 'Date de la réunion'], type: 'date' }), f('mplace', { l: ['المكان', 'Lieu'] }),
        f('mtime', { l: ['بداية الاجتماع', 'Début'], type: 'time' }), f('mend', { l: ['نهاية الاجتماع', 'Fin'], type: 'time' }),
        f('chair', { l: ['رئيس(ة) الاجتماع', 'Président(e) de séance'] }), f('writer', { l: ['مقرر(ة) الاجتماع', 'Rapporteur(e)'] }),
        f('people', { l: ['الحاضرون (كل شخص في سطر: الاسم - الصفة)', 'Présents (un par ligne : Nom - Fonction)'], type: 'area', wide: 1, ph: ['الاسم والنسب - الصفة', 'Prénom Nom - Fonction'] }),
        f('absent', { l: ['المتغيبون (اختياري)', 'Absents (facultatif)'], type: 'area', wide: 1, opt: 1 }),
        f('agenda', { l: ['جدول الأعمال (نقطة في كل سطر)', 'Ordre du jour (un point par ligne)'], type: 'area', wide: 1 }),
        f('talk', { l: ['ملخص النقاش', 'Résumé des échanges'], type: 'area', wide: 1, big: 1 }),
        f('todo', { l: ['القرارات (كل قرار في سطر: القرار - المسؤول - الأجل)', 'Décisions (une par ligne : Décision - Responsable - Échéance)'], type: 'area', wide: 1, ph: ['القرار - المسؤول - الأجل', 'Décision - Responsable - Échéance'] }),
        END),
      build: function (o) {
        return [
          { k: 'two', a: [{ t: o.v('org'), b: 1 }, { t: o.v('service') }], b: [{ t: place(o) }] },
          { k: 'title', t: o.t('محضر اجتماع', 'Procès-verbal de réunion'), sub: o.v('subject') },
          { k: 'kv', rows: [
            [o.t('التاريخ', 'Date'), o.v('mdate')],
            [o.t('التوقيت', 'Horaire'), o.t('من ' + o.v('mtime') + ' إلى ' + o.v('mend'), 'de ' + o.v('mtime') + ' à ' + o.v('mend'))],
            [o.t('المكان', 'Lieu'), o.v('mplace')],
            [o.t('رئاسة الاجتماع', 'Présidence'), o.v('chair')],
            [o.t('تحرير المحضر', 'Rédaction'), o.v('writer')]] },
          { k: 'h', t: o.t('الحاضرون', 'Présents') },
          { k: 'table', w: [8, 46, 46], head: [o.t('ر.ت', 'N°'), o.t('الاسم الكامل', 'Nom complet'), o.t('الصفة', 'Fonction')], rows: numbered(o.rows('people', 2, 4)) }
        ].concat(o.has('absent') ? [{ k: 'h', t: o.t('المتغيبون', 'Absents') }, { k: 'ul', items: o.lines('absent') }] : [], [
          { k: 'h', t: o.t('جدول الأعمال', 'Ordre du jour') }, { k: 'ol', items: o.lines('agenda', 3) },
          { k: 'h', t: o.t('ملخص النقاش', 'Résumé des échanges') }], o.text('talk', 3), [
          { k: 'h', t: o.t('القرارات', 'Décisions') },
          { k: 'table', w: [54, 26, 20], head: [o.t('القرار', 'Décision'), o.t('المسؤول', 'Responsable'), o.t('الأجل', 'Échéance')], rows: o.rows('todo', 3, 3) },
          { k: 'p', t: o.t('ورفع الاجتماع في الساعة ' + o.v('mend') + '.', 'La séance a été levée à ' + o.v('mend') + '.') },
          { k: 'sign', cols: [[{ t: o.t('رئيس(ة) الاجتماع', 'Président(e) de séance'), b: 1 }, { t: o.v('chair') }], [{ t: o.t('مقرر(ة) الاجتماع', 'Rapporteur(e)'), b: 1 }, { t: o.v('writer') }]] }]);
      }
    },
    {
      id: 'ta9rir', g: 'idara', n: ['تقرير إداري', 'Rapport administratif'],
      d: ['تقديم وعرض وملاحظات واقتراحات.', 'Introduction, constats, observations et propositions.'],
      f: fields(OFFICE, 'to',
        f('subject', { l: ['موضوع التقرير', 'Objet du rapport'], wide: 1 }),
        f('intro', { l: ['تقديم', 'Introduction'], type: 'area', wide: 1, sug: [
          ['في إطار تتبع سير العمل بالمصلحة، يشرفني أن أعرض عليكم هذا التقرير.', 'بناء على التعليمات الموجهة إلي في الموضوع، أعددت هذا التقرير.'],
          ['Dans le cadre du suivi de l’activité du service, j’ai l’honneur de vous soumettre le présent rapport.', 'Conformément aux instructions reçues, j’ai établi le présent rapport.']] }),
        f('facts', { l: ['العرض: ما تم إنجازه أو معاينته', 'Faits constatés ou travaux réalisés'], type: 'area', wide: 1, big: 1 }),
        f('issues', { l: ['الصعوبات والملاحظات (اختياري)', 'Difficultés et observations (facultatif)'], type: 'area', wide: 1, opt: 1 }),
        f('advice', { l: ['الاقتراحات (اختياري)', 'Propositions (facultatif)'], type: 'area', wide: 1, opt: 1 }),
        'attach', 'signer', END),
      build: function (o) {
        return [head(o), { k: 'title', t: o.t('تقرير', 'Rapport'), sub: o.v('subject') },
          { k: 'p', t: o.t('مرفوع إلى ', 'À l’attention de : ') + o.v('to') },
          { k: 'h', t: o.t('1. تقديم', '1. Introduction') }].concat(o.text('intro', 2), [{ k: 'h', t: o.t('2. العرض', '2. Constats') }], o.text('facts', 4),
          section(o, 'issues', o.t('3. الصعوبات والملاحظات', '3. Difficultés et observations')),
          section(o, 'advice', (o.has('issues') ? '4' : '3') + o.t('. الاقتراحات', '. Propositions')), [signer(o)], attachments(o));
      }
    },
    {
      id: 'modakkira', g: 'idara', n: ['مذكرة داخلية', 'Note de service'],
      d: ['لإخبار الموظفين بتنظيم أو قرار داخلي.', 'Pour informer le personnel d’une consigne ou d’une organisation.'],
      f: fields(OFFICE,
        f('to', { ph: ['كافة موظفي المصلحة', 'L’ensemble du personnel du service'], sug: null }),
        f('subject', { l: ['الموضوع', 'Objet'], wide: 1 }),
        f('body', { l: ['نص المذكرة', 'Texte de la note'], type: 'area', wide: 1, big: 1, sug: [
          ['في إطار تحسين ظروف العمل، يخبر كافة الموظفين بما يلي:', 'يطلب من الجميع التقيد بمواعيد العمل المحددة.', 'على جميع المصالح المعنية السهر على تطبيق مضمون هذه المذكرة.'],
          ['Dans le cadre de l’amélioration des conditions de travail, le personnel est informé de ce qui suit :', 'Chacun est prié de respecter les horaires de travail fixés.', 'Les services concernés sont chargés de l’application de la présente note.']] }),
        f('from', { l: ['تطبق ابتداء من (اختياري)', 'Date d’application (facultatif)'], type: 'date', opt: 1 }),
        'signer', END),
      build: function (o) {
        return [head(o), { k: 'title', t: o.t('مذكرة داخلية', 'Note de service') },
          { k: 'subj', rows: [[o.t('إلى:', 'À :'), o.v('to')], [o.t('الموضوع:', 'Objet :'), o.v('subject')]] }
        ].concat(o.text('body', 4), o.has('from') ? [{ k: 'p', i: 1, t: o.t('ويبدأ العمل بهذه المذكرة ابتداء من ' + o.v('from') + '.', 'La présente note prend effet à compter du ' + o.v('from') + '.') }] : [], [signer(o)]);
      }
    },
    {
      id: 'war9at-irsal', g: 'idara', n: ['ورقة إرسال', 'Bordereau d’envoi'],
      d: ['جدول بالوثائق المرسلة وعددها وملاحظات، مع نسخة ترجع إليك موقعة.', 'Tableau des pièces transmises, nombre et observations, avec un exemplaire à retourner signé.'],
      f: fields(OFFICE, 'to', 'toorg',
        f('copies', { l: ['النسخ', 'Exemplaires'], type: 'check', c: ['نسختان في ورقة واحدة مع خط القص: واحدة للمرسل إليه، وواحدة ترجع إليك موقعة', 'Deux exemplaires sur une feuille, avec ligne de découpe : un pour le destinataire, un à retourner signé'], wide: 1 }),
        f('subject', { l: ['موضوع الإرسال (اختياري)', 'Objet de l’envoi (facultatif)'], wide: 1, opt: 1 }),
        f('items', { l: ['الوثائق المرسلة', 'Pièces transmises'], type: 'rows', wide: 1, opt: 1,
          cols: [['بيان الوثيقة', 'Désignation'], ['العدد', 'Nombre'], ['ملاحظات', 'Observations']],
          words: [
            [['طلب خطي', 'Demande écrite'], ['نسخة من البطاقة الوطنية', 'Copie de la CIN'], ['نسخة من الشهادة المحصل عليها', 'Copie du diplôme'], ['شهادة إدارية', 'Attestation administrative'], ['مراسلة', 'Lettre'], ['فاتورة', 'Facture'], ['محضر اجتماع', 'Procès-verbal de réunion'], ['تقرير', 'Rapport']],
            [['للاختصاص', 'Pour attribution'], ['للاطلاع', 'Pour information'], ['للتوقيع والإرجاع', 'Pour signature et retour'], ['قصد الدراسة', 'Pour étude'], ['للحفظ', 'Pour classement'], ['بناء على طلبكم', 'Suite à votre demande']]
          ],
          packs: [
            { n: ['ملف ترشيح', 'Dossier de candidature'], r: [[['طلب خطي', 'Demande écrite'], 1], [['نسخة من البطاقة الوطنية', 'Copie de la CIN'], 1], [['نسخة من الشهادة المحصل عليها', 'Copie du diplôme'], 1], [['السيرة الذاتية', 'Curriculum vitae'], 1]] },
            { n: ['ملف موظف', 'Dossier d’un agent'], r: [[['طلب المعني بالأمر', 'Demande de l’intéressé'], 1], [['شهادة إدارية', 'Attestation administrative'], 1], [['نسخة من البطاقة الوطنية', 'Copie de la CIN'], 1]] },
            { n: ['ملف مصاريف', 'Dossier de dépense'], r: [[['فاتورة', 'Facture'], 3], [['سند الطلب', 'Bon de commande'], 1], [['محضر التسليم', 'Procès-verbal de réception'], 1]] },
            { n: ['بريد إداري', 'Courrier administratif'], r: [[['مراسلة', 'Lettre'], 1], [['تقرير', 'Rapport'], 2], [['محضر اجتماع', 'Procès-verbal de réunion'], 1]] }
          ] }),
        f('sum', { l: ['المجموع', 'Total'], type: 'check', dv: '1', c: ['احسب مجموع الوثائق في آخر الجدول', 'Calculer le total des pièces en bas du tableau'], wide: 1 }),
        f('count', { l: ['أقل عدد من الأسطر', 'Nombre minimal de lignes'], type: 'number', dv: '5', min: 1, max: 40 }),
        'signer', END),
      build: function (o) {
        var min = Math.max(1, Math.min(40, parseInt(o.raw('count'), 10) || 5)), two = o.has('copies'), full = two && o.raw('_full') === '1';
        var raw = o.rows('items', 3, 1), nums = raw.filter(function (r) { return r[0]; }).map(function (r) { return r[1].replace(/[\u0001\u0002]/g, ''); });
        var total = o.has('sum') && nums.length > 1 && nums.every(function (n) { return /^\d{1,6}$/.test(n); }) ? nums.reduce(function (a, n) { return a + +n; }, 0) : 0;
        var one = function (label) {
          return (label ? [{ k: 'tag', t: label }] : []).concat([head(o),
            { k: 'to', lines: [{ t: o.t('إلى ', 'À ') + o.v('to'), b: 1 }, { t: o.v('toorg') }] },
            { k: 'title', box: 1, t: o.t('ورقة إرسال', 'Bordereau d’envoi') }],
          o.has('subject') ? [{ k: 'subj', rows: [[o.t('الموضوع:', 'Objet :'), o.v('subject')]] }] : [],
          [{ k: 'table', w: [8, 52, 12, 28], tall: Math.max(raw.length, min) > 9 ? 0 : 1, foot: total ? 1 : 0, head: [o.t('ر.ت', 'N°'), o.t('بيان الوثائق', 'Désignation des pièces'), o.t('العدد', 'Nombre'), o.t('ملاحظات', 'Observations')],
            rows: numbered(o.rows('items', 3, two && !full ? Math.min(min, 5) : min)).concat(total ? [['', o.t('المجموع', 'Total'), String(total), '']] : []) },
          { k: 'sign', cols: [[{ t: o.t('توصل بها', 'Reçu par'), b: 1 }, { t: o.t('الاسم والتاريخ والإمضاء', 'Nom, date et signature') }], [{ t: o.v('signer'), b: 1 }, { t: o.t('الإمضاء', 'Signature') }]] }]);
        };
        var A = o.t('نسخة المرسل إليه', 'Exemplaire du destinataire'), B = o.t('نسخة ترجع إلى المصدر بعد التوقيع', 'Exemplaire à retourner signé à l’expéditeur');
        return !two ? one() : full ? one(A).concat([{ k: 'brk' }], one(B)) : [{ k: 'halves', a: one(A), b: one(B) }];
      }
    },
    {
      id: 'wara9at-hodor', g: 'idara', n: ['لائحة الحضور', 'Feuille de présence'],
      d: ['جدول جاهز للطباعة والتوقيع، لاجتماع أو تكوين.', 'Tableau prêt à imprimer et à signer, pour réunion ou formation.'],
      f: fields('org', 'service',
        f('subject', { l: ['موضوع اللقاء أو التكوين', 'Objet de la rencontre ou formation'], wide: 1 }),
        f('mdate', { l: ['التاريخ', 'Date'], type: 'date' }), f('mplace', { l: ['المكان', 'Lieu'] }),
        f('people', { l: ['الأسماء (اختياري، كل شخص في سطر: الاسم - الصفة)', 'Noms (facultatif, un par ligne : Nom - Fonction)'], type: 'area', wide: 1, opt: 1, ph: ['الاسم والنسب - الصفة', 'Prénom Nom - Fonction'] }),
        f('count', { l: ['عدد الأسطر في الجدول', 'Nombre de lignes'], type: 'number', dv: '15', min: 1, max: 100 })),
      build: function (o) {
        var min = Math.max(1, Math.min(100, parseInt(o.raw('count'), 10) || 15));
        return [
          { k: 'two', a: [{ t: o.v('org'), b: 1 }, { t: o.v('service') }], b: [] },
          { k: 'title', t: o.t('لائحة الحضور', 'Feuille de présence'), sub: o.v('subject') },
          { k: 'kv', rows: [[o.t('التاريخ', 'Date'), o.v('mdate')], [o.t('المكان', 'Lieu'), o.v('mplace')]] },
          { k: 'table', w: [8, 38, 30, 24], tall: 1, head: [o.t('ر.ت', 'N°'), o.t('الاسم الكامل', 'Nom complet'), o.t('الصفة', 'Fonction'), o.t('الإمضاء', 'Signature')],
            rows: numbered(o.rows('people', 2, min).map(function (r) { return r.concat(''); })) }];
      }
    }
  ];

  /* ترتيب وثائق المواطنين حسب ما كيقلبو عليه الناس أكثر (دجنبر 2026: لوائح "الأكثر طلبا"
   * فـ katib.ma و talabe.ma و watiqati.ma) */
  var TOP = ['talab-khatti', 'tasrih-bicharaf', 'iltizam-sakan', 'chikaya', 'talab-wathiqa', 'talab-qard', 'ighlaq-hisab', 'faskh-ichtirak', 'tadallom'];
  var rank = function (d) { var i = TOP.indexOf(d.id); return i < 0 ? 99 : i; };
  DOCS = DOCS.map(function (d, i) { return [d, i]; }).sort(function (a, b) { return rank(a[0]) - rank(b[0]) || a[1] - b[1]; }).map(function (x) { return x[0]; });

  /* ---------- القيم ---------- */
  var MONTHS = [['يناير', 'فبراير', 'مارس', 'أبريل', 'ماي', 'يونيو', 'يوليوز', 'غشت', 'شتنبر', 'أكتوبر', 'نونبر', 'دجنبر'],
    ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre']];
  function dateText(iso, lang) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
    if (!m || !MONTHS[0][m[2] - 1]) return '';
    var d = +m[3];
    return (lang === 'fr' ? (d === 1 ? '1er' : d) : d) + ' ' + MONTHS[lang === 'fr' ? 1 : 0][m[2] - 1] + ' ' + m[1];
  }
  function clean(s) { return String(s === undefined || s === null ? '' : s).replace(/\r\n?/g, '\n').replace(/[\u0000-\u0009\u000B-\u001F\u007F\uFFFE\uFFFF]/g, ' '); }

  // de + حرف علة ==> d’ (ماعدا onze و oui). نفس القاعدة فـ cv-phrases.js
  function elide(s) { return /^(?:[aeiouàâäéèêëîïôöûüœæ]|h(?:ôt|ôpi|omme|uissier|ygi|istor|ydr))/i.test(s) && !/^(?:onz|oui)/i.test(s); }

  function find(id) { return DOCS.filter(function (d) { return d.id === id; })[0] || null; }

  /* values: {key: string}، lang: 'ar' | 'fr'، sex: '' | 'm' | 'f' */
  function build(doc, values, lang, sex) {
    var fr = lang === 'fr', li = fr ? 1 : 0, spec = {};
    doc.f.forEach(function (x) { spec[x.k] = x; });
    var dots = function (n) { return E0 + new Array(n + 1).join('.') + E1; };
    var val = function (k) {
      var x = spec[k] || {}, s = clean(values[k]).trim();
      if (x.type === 'date') return dateText(s, lang);
      if (x.type === 'time' && fr) return s.replace(':', ' h ');
      return s;
    };
    var wrap = function (s) { return V0 + s + V1; };
    // النقطة فالآخر كاينة ديجا فالجملة ديالنا
    var inline = function (k) { return (spec[k] || {}).type === 'area' ? join(val(k)) : val(k); };
    // سطور كتولي جملة وحدة: "كذا، وكذا" / "ceci, cela et ceci"
    var join = function (s) {
      var L = s.split('\n').map(function (x) { return x.replace(/^\s*[-•*]\s+/, '').replace(/[.،,;\s]+$/, '').trim(); }).filter(Boolean);
      return L.reduce(function (a, x, i) { return !i ? x : a + (fr ? (i < L.length - 1 ? ', ' : / et /.test(s) ? ' ainsi que ' : ' et ') : /^و/.test(x) ? '، ' : '، و') + x; }, '');
    };
    var o = {
      fr: fr,
      t: function (a, b) { return fr ? b : a; },
      g: function (m, f2, x) { return sex === 'm' ? m : sex === 'f' ? f2 : x; },
      raw: function (k) { return clean(values[k]); },
      knows: function (k) { return !!spec[k]; },
      has: function (k) { return spec[k] && spec[k].type === 'check' ? values[k] === '1' : !!val(k); },
      v: function (k) { var s = inline(k), x = spec[k] || {}; return s ? wrap(s) : dots(x.type === 'date' ? 18 : x.type === 'time' ? 8 : k === 'city' ? 14 : x.wide ? 44 : 26); },
      // "de comptable" / "d’ingénieur"
      de: function (k) { return (elide(inline(k)) ? 'd’' : 'de ') + o.v(k); },
      // بلا أداة فالموضوع: "un prêt" ==> "prêt"
      bare: function (k) { var s = o.v(k); return fr ? s.replace(/^(\u0001)(?:une?|le|la|les|des)\s+|^(\u0001)l’/i, '$1$2') : s; },
      or: function (k, d) { var s = inline(k); return s ? wrap(s) : d; },
      lines: function (k, blank) {
        var L = val(k).split('\n').map(function (s) { return s.replace(/^\s*[-•*]\s+/, '').trim(); }).filter(Boolean).map(wrap);
        while (!L.length || (L.length < (blank || 1) && !val(k))) L.push(dots(60));
        return L;
      },
      // فقرات: السطر اللي كيبدا بـ "-" كيولي نقطة فلائحة
      text: function (k, blank) {
        var out = [];
        val(k).split('\n').forEach(function (s) {
          s = s.trim(); if (!s) return;
          var m = /^[-•*]\s+(.+)$/.exec(s), last = out[out.length - 1];
          if (!m) out.push({ k: 'p', t: wrap(s), i: 1 });
          else if (last && last.k === 'ul') last.items.push(wrap(m[1]));
          else out.push({ k: 'ul', items: [wrap(m[1])] });
        });
        if (!out.length) for (var i = 0; i < (blank || 2); i++) out.push({ k: 'p', t: dots(fr ? 128 : 120) });
        return out;
      },
      rows: function (k, cols, min) {
        var R = val(k).split('\n').map(function (s) { return s.trim(); }).filter(Boolean).map(function (s) {
          // "|" من جدول الخانات. واللي كتب سطر بيدو كيفرق بـ " - "
          var p = s.indexOf('|') >= 0 ? s.split(/\s*\|\s*/) : s.split(/\s+[-–—]\s+/), r = p.slice(0, cols - 1);
          if (p.length >= cols) r.push(p.slice(cols - 1).join(' - '));
          while (r.length < cols) r.push('');
          return r.map(function (c) { return c ? wrap(c) : ''; });
        });
        while (R.length < min) R.push(new Array(cols + 1).join('|').split('|').slice(0, cols));
        return R;
      }
    };
    return doc.build(o).filter(function (b) {
      // نقطة وحدة إلا الزائر سالا كلامو بنقطة
      if (b.k === 'p' && b.t) b.t = b.t.replace(/([.؟!?])(\u0002)\./g, '$1$2');
      // الترقيم كيديروه حنا: "1- كذا" كتولي "كذا"
      if (b.k === 'ol') b.items = b.items.map(function (s) { return s.replace(/^(\u0001)\d{1,2}\s*[-.):]\s+/, '$1'); });
      return b.k !== 'p' || b.t;
    });
  }

  /* نص ==> أجزاء: {s, v: كتبها الزائر, e: خانة خاوية, l: لاتيني/أرقام (اتجاهها من اليسار)} */
  var LTR = /[A-Za-zÀ-ɏ0-9+](?:[A-Za-zÀ-ɏ0-9 .,:;\/@+_'’°%&#=?~()-]*[A-Za-zÀ-ɏ0-9%])?/g;
  function runs(text, lang) {
    var out = [], kind = '';
    String(text).split(/([\u0001-\u0004])/).forEach(function (s) {
      if (s === V0) { kind = 'v'; return; }
      if (s === E0) { kind = 'e'; return; }
      if (s === V1 || s === E1) { kind = ''; return; }
      if (!s) return;
      var push = function (t, l) { if (!t) return; var r = { s: t }; if (kind) r[kind] = 1; if (l) r.l = 1; out.push(r); };
      if (lang === 'fr' || kind === 'e') { push(s); return; }
      var at = 0, m; LTR.lastIndex = 0;
      while ((m = LTR.exec(s))) { push(s.slice(at, m.index)); push(m[0], 1); at = m.index + m[0].length; }
      push(s.slice(at));
    });
    return out;
  }

  return { GROUPS: GROUPS, DOCS: DOCS, find: find, build: build, runs: runs, elide: elide, dateText: dateText };
});
