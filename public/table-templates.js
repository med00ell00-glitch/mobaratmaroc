/* الجداول الجاهزة: كل جدول بالعربية والفرنسية [عربي، فرنسي].
 * r: أسطر جاهزة (كتبقى فالجدول)، x: مثال كيبان فاللائحة وفزر "مثال"، f: ارتباط الأعمدة بالحساب. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./table-model'));
  else root.TableTemplates = factory(root.TableModel);
})(typeof self !== 'undefined' ? self : this, function (M) {
  'use strict';

  var GROUPS = [
    { id: 'khawi', t: ['ابدأ من الصفر', 'Partir de zéro'], s: ['جدول فارغ تشكله كما تريد، أو تلصق فيه جدولا من Excel.', 'Un tableau vide à façonner librement, ou à remplir en collant un tableau Excel.'] },
    { id: 'dirassa', t: ['للطلبة والأساتذة', 'Étudiants et enseignants'], s: ['استعمالات الزمن والنقط ونتائج البحوث والاستمارات مع الرسوم البيانية.', 'Emplois du temps, notes, résultats de recherche et questionnaires avec graphiques.'] },
    { id: 'idara', t: ['للمكتب والإدارة', 'Bureau et administration'], s: ['الحضور والرخص والمراسلات والجرد وتتبع المهام.', 'Présence, congés, courrier, inventaire et suivi des tâches.'] },
    { id: 'tijara', t: ['للتجارة والحسابات', 'Commerce et comptes'], s: ['المداخيل والمصاريف والمخزون وعروض الأسعار، والمجموع يحسب تلقائيا.', 'Recettes, dépenses, stock et devis : les totaux se calculent tout seuls.'] },
    { id: 'hayat', t: ['للبيت والجمعيات', 'Maison et associations'], s: ['ميزانية الأسرة والمشتريات والاشتراكات والبرنامج الأسبوعي.', 'Budget familial, courses, cotisations et programme de la semaine.'] }
  ];

  var t = function (ar, fr, o) { return Object.assign({ n: [ar, fr], t: 'text' }, o); };
  var n = function (ar, fr, o) { return Object.assign({ n: [ar, fr], t: 'num' }, o); };
  var m = function (ar, fr, o) { return Object.assign({ n: [ar, fr], t: 'num', unit: 'DH', dec: 2 }, o); };
  var d = function (ar, fr, o) { return Object.assign({ n: [ar, fr], t: 'date' }, o); };
  var ck = function (ar, fr, o) { return Object.assign({ n: [ar, fr], t: 'check' }, o); };
  var f = function (ar, fr, op, of, o) { return Object.assign({ n: [ar, fr], t: 'calc', op: op, of: of }, o); };
  var NO = { n: ['رقم', 'N°'], t: 'no', k: .5 };
  var DH = { unit: 'DH', dec: 2 }, SUM = { tot: ['sum'] };
  var DAYS = [['الاثنين', 'Lundi'], ['الثلاثاء', 'Mardi'], ['الأربعاء', 'Mercredi'], ['الخميس', 'Jeudi'], ['الجمعة', 'Vendredi'], ['السبت', 'Samedi']];
  var SUN = [['الأحد', 'Dimanche']];
  var MONTHS = [['يناير', 'Janvier'], ['فبراير', 'Février'], ['مارس', 'Mars'], ['أبريل', 'Avril'], ['ماي', 'Mai'], ['يونيو', 'Juin'], ['يوليوز', 'Juillet'], ['غشت', 'Août'], ['شتنبر', 'Septembre'], ['أكتوبر', 'Octobre'], ['نونبر', 'Novembre'], ['دجنبر', 'Décembre']];
  var NAMES = [['سعيد ب.', 'Said B.'], ['مريم ع.', 'Meryem A.'], ['يوسف ل.', 'Youssef L.'], ['سلمى ك.', 'Salma K.'], ['حمزة ر.', 'Hamza R.'], ['إيمان د.', 'Imane D.']];
  var one = function (a) { return a.map(function (x) { return [x]; }); };
  var sum = function (o) { return Object.assign({}, DH, SUM, o); };

  var LIST = [
    { id: 'jadwal-farigh', g: 'khawi', star: 1, n: ['جدول فارغ للطباعة والكتابة', 'Tableau vide à imprimer'], d: ['ارسمه بإصبعك: اختر الأعمدة والأسطر، فيملأ الورقة كاملة. اطبعه واكتب فيه بالقلم، أو املأه هنا.', 'Dessinez-le du doigt : choisissez colonnes et lignes, il remplit toute la page. Imprimez-le ou remplissez-le ici.'],
      c: [t('', ''), t('', ''), t('', ''), t('', '')], e: 15, look: 'soft', fill: 1 },

    /* ---------- الطلبة والأساتذة ---------- */
    { id: 'isti3mal-zaman', g: 'dirassa', n: ['استعمال الزمن', 'Emploi du temps'], d: ['الأيام والحصص، مع إمكانية دمج الخانات للحصص الطويلة.', 'Jours et séances ; fusionnez les cases pour les séances longues.'], ori: 'l', color: '#1d4f91', first: 1, eq: 1, dens: 2,
      c: [t('اليوم', 'Jour', { k: .7 }), t('08:00 - 10:00', '08:00 - 10:00', { al: 'c' }), t('10:00 - 12:00', '10:00 - 12:00', { al: 'c' }), t('14:00 - 16:00', '14:00 - 16:00', { al: 'c' }), t('16:00 - 18:00', '16:00 - 18:00', { al: 'c' })], r: one(DAYS),
      x: [[DAYS[0], ['رياضيات', 'Mathématiques'], ['فيزياء', 'Physique'], ['لغة فرنسية', 'Français'], ''], [DAYS[1], ['معلوميات', 'Informatique'], ['معلوميات', 'Informatique'], '', ['رياضة', 'Sport']], [DAYS[2], ['فيزياء', 'Physique'], ['رياضيات', 'Mathématiques'], '', ''],
        [DAYS[3], ['لغة إنجليزية', 'Anglais'], ['اقتصاد', 'Économie'], ['أشغال تطبيقية', 'Travaux pratiques'], ['أشغال تطبيقية', 'Travaux pratiques']], [DAYS[4], ['قانون', 'Droit'], '', ['مراجعة', 'Révision'], ''], [DAYS[5], ['مكتبة', 'Bibliothèque'], '', '', '']] },
    { id: 'no9at-mo3addal', g: 'dirassa', n: ['النقط والمعدل بالمعاملات', 'Notes et moyenne avec coefficients'], d: ['اكتب النقطة والمعامل، ويحسب المعدل العام تلقائيا.', 'Saisissez la note et le coefficient : la moyenne générale se calcule toute seule.'], color: '#6a3fa0',
      c: [t('المادة', 'Matière', { k: 1.4 }), n('النقطة /20', 'Note /20', { dec: 2, tot: ['wavg'], by: 2 }), n('المعامل', 'Coefficient', SUM), f('النقطة × المعامل', 'Note × coefficient', 'mul', [1, 2], { dec: 2, tot: ['sum'] })], e: 8,
      x: [[['رياضيات', 'Mathématiques'], 14.5, 7], [['فيزياء وكيمياء', 'Physique-chimie'], 13, 7], [['علوم الحياة والأرض', 'SVT'], 15.25, 5], [['فلسفة', 'Philosophie'], 12, 2], [['لغة إنجليزية', 'Anglais'], 16, 2]], h: [{ t: 'bar', x: 0, y: [1], n: ['النقط حسب المواد', 'Notes par matière'] }] },
    { id: 'nata2ij-istimara', g: 'dirassa', n: ['نتائج استمارة مع المبيان', 'Résultats d’un questionnaire avec graphique'], d: ['اكتب أجوبة كل شخص، فتظهر الأعداد والنسب المئوية والمبيان. مناسب لبحث الإجازة والماستر.', 'Une ligne par répondant : effectifs, pourcentages et graphique apparaissent. Idéal pour un mémoire.'], color: '#0f766e', look: 'line',
      c: [NO, t('الجنس', 'Sexe'), n('السن', 'Âge'), t('المستوى الدراسي', 'Niveau d’études'), t('الجواب', 'Réponse')], e: 20,
      x: [['ذكر', 'Homme', 22, 'إجازة', 'Licence', 'موافق', 'D’accord'], ['أنثى', 'Femme', 24, 'ماستر', 'Master', 'موافق', 'D’accord'], ['أنثى', 'Femme', 21, 'إجازة', 'Licence', 'محايد', 'Neutre'], ['ذكر', 'Homme', 27, 'دكتوراه', 'Doctorat', 'موافق', 'D’accord'], ['أنثى', 'Femme', 23, 'ماستر', 'Master', 'غير موافق', 'Pas d’accord'], ['ذكر', 'Homme', 22, 'إجازة', 'Licence', 'محايد', 'Neutre'], ['أنثى', 'Femme', 25, 'ماستر', 'Master', 'موافق', 'D’accord'], ['ذكر', 'Homme', 20, 'إجازة', 'Licence', 'موافق', 'D’accord']]
        .map(function (r) { return ['', [r[0], r[1]], r[2], [r[3], r[4]], [r[5], r[6]]]; }), h: [{ t: 'pie', m: 'cnt', x: 4, tbl: 1, n: ['توزيع الأجوبة', 'Répartition des réponses'] }] },
    { id: 'jadwal-i7sa2i', g: 'dirassa', n: ['جدول إحصائي مع المعدل والانحراف المعياري', 'Tableau statistique : moyenne et écart-type'], d: ['قيم عدة عينات، مع المعدل والوسيط والانحراف المعياري ومبيان للمقارنة.', 'Valeurs de plusieurs échantillons avec moyenne, médiane, écart-type et graphique comparatif.'], color: '#334155', look: 'line',
      c: [t('التجربة', 'Essai'), n('العينة أ', 'Échantillon A'), n('العينة ب', 'Échantillon B')], stats: 1, r: one([['1', '1'], ['2', '2'], ['3', '3'], ['4', '4'], ['5', '5'], ['6', '6']]),
      x: [['1', 12.4, 11.8], ['2', 13.1, 12.6], ['3', 12.8, 12.1], ['4', 14.2, 12.9], ['5', 13.6, 13.4], ['6', 14, 13.1]], h: [{ t: 'line', x: 0, y: [1, 2], n: ['مقارنة العينتين', 'Comparaison des échantillons'] }] },
    { id: 'mo9arana', g: 'dirassa', n: ['جدول مقارنة', 'Tableau comparatif'], d: ['قارن بين نظريتين أو منتجين أو حلين حسب معايير تختارها.', 'Comparez deux théories, produits ou solutions selon vos critères.'], color: '#9a3412', first: 1,
      c: [t('المعيار', 'Critère', { k: .8 }), t('الخيار الأول', 'Option 1'), t('الخيار الثاني', 'Option 2')], r: one([['التعريف', 'Définition'], ['المزايا', 'Avantages'], ['العيوب', 'Inconvénients'], ['التكلفة', 'Coût'], ['الخلاصة', 'Conclusion']]),
      x: [[['التعريف', 'Définition'], ['دراسة بالأرقام', 'Étude chiffrée'], ['دراسة بالمقابلات', 'Étude par entretiens']], [['المزايا', 'Avantages'], ['نتائج قابلة للتعميم', 'Résultats généralisables'], ['فهم أعمق', 'Compréhension fine']], [['العيوب', 'Inconvénients'], ['تحتاج عينة كبيرة', 'Grand échantillon requis'], ['تحليل أطول', 'Analyse plus longue']], [['الخلاصة', 'Conclusion'], ['للقياس', 'Pour mesurer'], ['للتفسير', 'Pour expliquer']]] },
    { id: 'takhtit-ba7t', g: 'dirassa', n: ['تخطيط إنجاز البحث', 'Planning du mémoire'], d: ['مراحل بحث التخرج شهرا بشهر، ضع علامة على كل شهر.', 'Les étapes du mémoire mois par mois : cochez les mois concernés.'], ori: 'l', color: '#0e7490',
      c: [t('المرحلة', 'Étape', { k: 1.6 })].concat([1, 2, 3, 4, 5, 6].map(function (i) { return ck('الشهر ' + i, 'Mois ' + i); })), r: one([['اختيار الموضوع', 'Choix du sujet'], ['البحث عن المراجع', 'Recherche bibliographique'], ['العمل الميداني', 'Travail de terrain'], ['تحليل النتائج', 'Analyse des résultats'], ['التحرير', 'Rédaction'], ['التصحيح والمراجعة', 'Relecture et corrections'], ['المناقشة', 'Soutenance']]),
      x: [[['اختيار الموضوع', 'Choix du sujet'], 'v'], [['البحث عن المراجع', 'Recherche bibliographique'], 'v', 'v'], [['العمل الميداني', 'Travail de terrain'], '', 'v', 'v'], [['تحليل النتائج', 'Analyse des résultats'], '', '', 'v', 'v'], [['التحرير', 'Rédaction'], '', '', '', 'v', 'v'], [['التصحيح والمراجعة', 'Relecture et corrections'], '', '', '', '', 'v', 'v'], [['المناقشة', 'Soutenance'], '', '', '', '', '', 'v']] },
    { id: 'la2i7at-no9at', g: 'dirassa', n: ['لائحة نقط القسم', 'Relevé de notes de la classe'], d: ['نقط الفروض ومعدل كل تلميذ ومعدل القسم.', 'Notes des contrôles, moyenne par élève et moyenne de la classe.'], color: '#b45309', zebra: 1,
      c: [NO, t('الاسم الكامل', 'Nom et prénom', { k: 1.4 }), n('الفرض 1', 'Contrôle 1', { dec: 2 }), n('الفرض 2', 'Contrôle 2', { dec: 2 }), n('الفرض 3', 'Contrôle 3', { dec: 2 }), f('المعدل', 'Moyenne', 'avg', [2, 3, 4], { dec: 2, tot: ['avg', 'min', 'max'] })], e: 20,
      x: NAMES.map(function (p, i) { return ['', p, [14, 11.5, 16, 9, 13, 17.5][i], [12, 13, 15.5, 10.5, 14, 18][i], [15, 12, 17, 11, 12.5, 16][i]]; }) },
    { id: 'baramaj-moraja3a', g: 'dirassa', n: ['برنامج المراجعة', 'Planning de révision'], d: ['المواد والدروس والمدة وما أنجزته منها.', 'Matières, chapitres, durée et avancement.'], color: '#be185d', look: 'soft',
      c: [d('التاريخ', 'Date'), t('المادة', 'Matière'), t('الدرس', 'Chapitre', { k: 1.5 }), n('عدد الساعات', 'Heures', SUM), ck('تم', 'Fait')], e: 10,
      x: [['2027-01-04', ['قانون عام', 'Droit public'], ['التنظيم الإداري', 'Organisation administrative'], 3, 'v'], ['2027-01-05', ['مالية عمومية', 'Finances publiques'], ['قانون المالية', 'Loi de finances'], 2, 'v'], ['2027-01-06', ['ثقافة عامة', 'Culture générale'], ['مواضيع الساعة', 'Sujets d’actualité'], 2, ''], ['2027-01-07', ['لغة فرنسية', 'Français'], ['تلخيص نص', 'Résumé de texte'], 1.5, '']] },
    { id: 'maraji3-ba7t', g: 'dirassa', n: ['بطاقة تتبع المراجع', 'Suivi des sources'], d: ['المؤلف والعنوان والسنة والأفكار المهمة لكل مرجع.', 'Auteur, titre, année et idées clés de chaque source.'], ori: 'l', color: '#4d7c0f', look: 'rows',
      c: [NO, t('المؤلف', 'Auteur'), t('العنوان', 'Titre', { k: 1.4 }), t('السنة', 'Année', { al: 'c', k: .6 }), t('النوع', 'Type'), t('الأفكار المهمة', 'Idées clés', { k: 1.8 })], e: 12,
      x: [['', ['المؤلف 1', 'Auteur 1'], ['عنوان الكتاب', 'Titre du livre'], '2021', ['كتاب', 'Livre'], ['تعريف المفهوم الأساسي', 'Définition du concept clé']], ['', ['المؤلف 2', 'Auteur 2'], ['عنوان المقال', 'Titre de l’article'], '2023', ['مقال', 'Article'], ['منهجية الدراسة', 'Méthodologie de l’étude']], ['', ['المؤلف 3', 'Auteur 3'], ['عنوان الأطروحة', 'Titre de la thèse'], '2020', ['أطروحة', 'Thèse'], ['نتائج ميدانية', 'Résultats de terrain']]] },

    /* ---------- المكتب والإدارة ---------- */
    { id: '7odor-ghiyab', g: 'idara', n: ['لائحة الحضور والغياب', 'Feuille de présence et d’absence'], d: ['ضع ✓ للحضور و ✗ للغياب، ويحسب عدد الغيابات لكل شخص.', 'Marquez ✓ présent ou ✗ absent : les absences de chacun sont comptées.'], ori: 'l', color: '#0a5c45',
      c: [NO, t('الاسم الكامل', 'Nom et prénom', { k: 1.6 })].concat(DAYS.map(function (p) { return ck(p[0], p[1]); }), [f('الغيابات', 'Absences', 'no', [2, 3, 4, 5, 6, 7])]), e: 15,
      x: NAMES.map(function (p, i) { return ['', p].concat(['vvvvvv', 'vvxvvv', 'vvvvvv', 'xvvvxv', 'vvvvvx', 'vvvvvv'][i].split('')); }) },
    { id: 'tawqi3-7odor', g: 'idara', n: ['ورقة التوقيع في اجتماع', 'Feuille d’émargement'], d: ['الاسم والصفة والهاتف وخانة التوقيع، للطباعة.', 'Nom, fonction, téléphone et case signature, prête à imprimer.'], color: '#334155', dens: 2,
      c: [NO, t('الاسم الكامل', 'Nom et prénom', { k: 1.4 }), t('الصفة', 'Fonction'), t('الهاتف', 'Téléphone', { al: 'c' }), t('التوقيع', 'Signature', { k: 1.3 })], e: 15,
      x: NAMES.map(function (p) { return ['', p, ['عضو', 'Membre'], '06 00 00 00 00', '']; }) },
    { id: 'tatabo3-rokhas', g: 'idara', n: ['تتبع رخص الموظفين', 'Suivi des congés'], d: ['الرصيد والأيام المستعملة، والباقي يحسب تلقائيا.', 'Solde et jours pris : le reste se calcule tout seul.'], color: '#0369a1', zebra: 1,
      c: [NO, t('الاسم الكامل', 'Nom et prénom', { k: 1.5 }), t('المصلحة', 'Service'), n('الرصيد', 'Solde'), n('الأيام المستعملة', 'Jours pris', SUM), f('الباقي', 'Reste', 'sub', [3, 4], SUM)], e: 12,
      x: NAMES.slice(0, 5).map(function (p, i) { return ['', p, [['الموارد البشرية', 'RH'], ['المالية', 'Finances'], ['المعلوميات', 'Informatique'], ['المالية', 'Finances'], ['الاستقبال', 'Accueil']][i], 22, [10, 5, 15, 22, 8][i]]; }) },
    { id: 'sijil-morasalat', g: 'idara', n: ['سجل المراسلات الواردة والصادرة', 'Registre du courrier'], d: ['رقم المراسلة وتاريخها والمرسل والموضوع والمآل.', 'Numéro, date, expéditeur, objet et suite donnée.'], ori: 'l', color: '#7c2d12', look: 'grid',
      c: [NO, d('التاريخ', 'Date'), t('النوع', 'Type'), t('المرسل / المرسل إليه', 'Expéditeur / destinataire', { k: 1.4 }), t('الموضوع', 'Objet', { k: 2 }), t('المآل', 'Suite donnée')], e: 15,
      x: [['', '2027-01-04', ['واردة', 'Arrivée'], ['مصلحة التجهيز', 'Service équipement'], ['طلب لوازم مكتبية', 'Demande de fournitures'], ['تمت الإجابة', 'Répondu']], ['', '2027-01-05', ['صادرة', 'Départ'], ['المديرية', 'Direction'], ['التقرير الشهري', 'Rapport mensuel'], ['أرسل', 'Envoyé']], ['', '2027-01-06', ['واردة', 'Arrivée'], ['جمعية محلية', 'Association locale'], ['طلب قاعة', 'Demande de salle'], ['قيد الدراسة', 'En cours']]] },
    { id: 'tatabo3-maham', g: 'idara', n: ['تتبع المهام', 'Suivi des tâches'], d: ['المهمة والمسؤول والأجل ونسبة الإنجاز.', 'Tâche, responsable, échéance et avancement.'], color: '#4338ca', look: 'rows', zebra: 1,
      c: [NO, t('المهمة', 'Tâche', { k: 2 }), t('المسؤول', 'Responsable'), d('الأجل', 'Échéance'), n('نسبة الإنجاز', 'Avancement', { unit: '%', tot: ['avg'] }), t('ملاحظات', 'Observations', { k: 1.2 })], e: 12,
      x: [['', ['إعداد التقرير السنوي', 'Rapport annuel'], NAMES[0], '2027-01-15', 80, ''], ['', ['جرد المعدات', 'Inventaire du matériel'], NAMES[1], '2027-01-20', 50, ['بقي مستودع واحد', 'Reste un dépôt']], ['', ['تحيين الأرشيف', 'Mise à jour des archives'], NAMES[2], '2027-02-01', 25, '']], h: [{ t: 'hbar', x: 1, y: [4], n: ['تقدم المهام', 'Avancement des tâches'] }] },
    { id: 'jard-mo3iddat', g: 'idara', n: ['جرد المعدات والأثاث', 'Inventaire du matériel'], d: ['رقم الجرد والمكان والعدد والحالة.', 'Numéro d’inventaire, emplacement, quantité et état.'], color: '#3f6212',
      c: [NO, t('رقم الجرد', 'N° d’inventaire', { al: 'c' }), t('التسمية', 'Désignation', { k: 1.6 }), t('المكان', 'Emplacement'), n('العدد', 'Quantité', SUM), t('الحالة', 'État')], e: 15,
      x: [['', '001/27', ['حاسوب مكتبي', 'Ordinateur de bureau'], ['المكتب 1', 'Bureau 1'], 4, ['جيدة', 'Bon']], ['', '002/27', ['طابعة', 'Imprimante'], ['المكتب 2', 'Bureau 2'], 2, ['متوسطة', 'Moyen']], ['', '003/27', ['كرسي', 'Chaise'], ['قاعة الاجتماعات', 'Salle de réunion'], 20, ['جيدة', 'Bon']], ['', '004/27', ['خزانة', 'Armoire'], ['الأرشيف', 'Archives'], 6, ['للإصلاح', 'À réparer']]] },
    { id: 'ma3loumat-ittisal', g: 'idara', n: ['دليل الهاتف والاتصال', 'Liste de contacts'], d: ['الاسم والصفة والهاتف والبريد الإلكتروني.', 'Nom, fonction, téléphone et e-mail.'], color: '#0e7490', look: 'soft',
      c: [NO, t('الاسم الكامل', 'Nom et prénom', { k: 1.4 }), t('الصفة', 'Fonction'), t('الهاتف', 'Téléphone', { al: 'c' }), t('البريد الإلكتروني', 'E-mail', { k: 1.3 })], e: 15,
      x: NAMES.slice(0, 4).map(function (p, i) { return ['', p, [['مدير', 'Directeur'], ['محاسبة', 'Comptable'], ['تقني', 'Technicien'], ['كاتبة', 'Secrétaire']][i], '05 00 00 00 0' + (i + 1), 'nom' + (i + 1) + '@exemple.ma']; }) },
    { id: 'i7sa2iyat-chahriya', g: 'idara', n: ['إحصائيات شهرية مع المبيان', 'Statistiques mensuelles avec graphique'], d: ['أرقام كل شهر في السنة مع المجموع والمعدل ومبيان.', 'Chiffres de chaque mois avec total, moyenne et graphique.'], color: '#1d4f91', first: 1,
      c: [t('الشهر', 'Mois'), n('الطلبات الواردة', 'Demandes reçues', { tot: ['sum', 'avg'] }), n('الطلبات المعالجة', 'Demandes traitées', { tot: ['sum', 'avg'] }), f('نسبة المعالجة', 'Taux de traitement', 'div', [2, 1], { unit: '%', dec: 0 })], r: one(MONTHS),
      x: MONTHS.slice(0, 6).map(function (p, i) { return [p, [120, 135, 150, 128, 160, 142][i], [110, 128, 139, 125, 148, 140][i]]; }), h: [{ t: 'bar', x: 0, y: [1, 2], n: ['الطلبات حسب الشهور', 'Demandes par mois'] }] },

    /* ---------- التجارة والحسابات ---------- */
    { id: 'sondo9', g: 'tijara', n: ['دفتر الصندوق: الداخل والخارج', 'Journal de caisse'], d: ['سجل كل عملية، والرصيد يحسب بعد كل سطر.', 'Notez chaque opération : le solde se met à jour à chaque ligne.'], color: '#0a5c45',
      c: [d('التاريخ', 'Date'), t('البيان', 'Libellé', { k: 1.8 }), m('الداخل', 'Entrées', SUM), m('الخارج', 'Sorties', SUM), f('الرصيد', 'Solde', 'run', [2, 3], DH)], e: 15,
      x: [['2027-01-02', ['رصيد البداية', 'Solde initial'], 5000, ''], ['2027-01-03', ['مبيعات اليوم', 'Ventes du jour'], 1850, ''], ['2027-01-03', ['شراء سلعة', 'Achat de marchandise'], '', 1200], ['2027-01-04', ['مبيعات اليوم', 'Ventes du jour'], 2100, ''], ['2027-01-05', ['فاتورة الكهرباء', 'Facture d’électricité'], '', 430]] },
    { id: 'makhzoun', g: 'tijara', n: ['تتبع المخزون', 'Suivi de stock'], d: ['الكمية الأولى والداخل والخارج، والباقي وقيمته تلقائيا.', 'Stock initial, entrées, sorties ; le reste et sa valeur sont calculés.'], ori: 'l', color: '#9a3412', zebra: 1,
      c: [t('السلعة', 'Article', { k: 1.6 }), n('المخزون الأول', 'Stock initial'), n('الخارج', 'Sorties'), f('الباقي', 'Reste', 'sub', [1, 2]), m('ثمن الوحدة', 'Prix unitaire'), f('قيمة الباقي', 'Valeur du reste', 'mul', [3, 4], sum())], e: 15,
      x: [[['زيت 1 لتر', 'Huile 1 L'], 48, 30, '', 18.5], [['سكر 2 كغ', 'Sucre 2 kg'], 60, 42, '', 13], [['شاي 200 غ', 'Thé 200 g'], 35, 12, '', 22], [['دقيق 5 كغ', 'Farine 5 kg'], 25, 20, '', 34.5], [['قهوة 250 غ', 'Café 250 g'], 40, 16, '', 27]] },
    { id: '3ard-as3ar', g: 'tijara', n: ['عرض أسعار (دوفي)', 'Devis'], d: ['الكمية × الثمن، مع الضريبة والمجموع النهائي.', 'Quantité × prix, avec TVA et total TTC.'], color: '#1f2937', tva: 20, signs: [['التوقيع والخاتم', 'Signature et cachet']],
      c: [NO, t('البيان', 'Désignation', { k: 2.2 }), n('الكمية', 'Quantité'), m('ثمن الوحدة دون الضريبة', 'Prix unitaire HT'), f('المبلغ دون الضريبة', 'Montant HT', 'mul', [2, 3], sum())], e: 8,
      x: [['', ['صباغة الجدران (متر مربع)', 'Peinture murale (m²)'], 120, 35], ['', ['تركيب باب خشبي', 'Pose de porte en bois'], 3, 850], ['', ['إصلاح الكهرباء', 'Réfection électrique'], 1, 2400]] },
    { id: 'mabi3at', g: 'tijara', n: ['المبيعات الشهرية مع المبيان', 'Ventes mensuelles avec graphique'], d: ['المبيعات والمصاريف والربح لكل شهر.', 'Ventes, dépenses et bénéfice de chaque mois.'], color: '#0f766e',
      c: [t('الشهر', 'Mois'), m('المبيعات', 'Ventes', { dec: 0, tot: ['sum'] }), m('المصاريف', 'Dépenses', { dec: 0, tot: ['sum'] }), f('الربح', 'Bénéfice', 'sub', [1, 2], { unit: 'DH', dec: 0, tot: ['sum'] })], r: one(MONTHS),
      x: MONTHS.slice(0, 6).map(function (p, i) { return [p, [32000, 28500, 36000, 41000, 39500, 45000][i], [21000, 20500, 23000, 26000, 24500, 27000][i]]; }), h: [{ t: 'bar', x: 0, y: [1, 2], n: ['المبيعات والمصاريف', 'Ventes et dépenses'] }] },
    { id: 'doyoun-zobana2', g: 'tijara', n: ['ديون الزبناء', 'Crédits clients'], d: ['المبلغ والمدفوع والباقي لكل زبون.', 'Montant, payé et reste dû par client.'], color: '#b42318', look: 'rows',
      c: [t('الزبون', 'Client', { k: 1.5 }), d('التاريخ', 'Date'), m('المبلغ', 'Montant', SUM), m('المدفوع', 'Payé', SUM), f('الباقي', 'Reste', 'sub', [2, 3], sum())], e: 15,
      x: NAMES.slice(0, 5).map(function (p, i) { return [p, '2027-01-0' + (i + 2), [450, 1200, 300, 780, 150][i], [200, 1200, 100, 400, 0][i]]; }) },
    { id: 'ojour-3omal', g: 'tijara', n: ['حساب أيام العمال', 'Journées des ouvriers'], d: ['عدد الأيام × أجرة اليوم، ناقص التسبيق.', 'Jours travaillés × tarif journalier, moins les avances.'], color: '#854d0e',
      c: [t('الاسم الكامل', 'Nom et prénom', { k: 1.5 }), n('عدد الأيام', 'Jours', SUM), m('أجرة اليوم', 'Tarif journalier'), f('المستحق', 'Dû', 'mul', [1, 2], sum()), m('التسبيق', 'Avance', SUM), f('الباقي', 'Reste à payer', 'sub', [3, 4], sum())], e: 10, ori: 'l',
      x: NAMES.slice(0, 4).map(function (p, i) { return [p, [24, 22, 26, 18][i], [150, 180, 150, 200][i], '', [500, 0, 1000, 600][i]]; }) },

    /* ---------- البيت والجمعيات ---------- */
    { id: 'mizaniyat-osra', g: 'hayat', n: ['ميزانية الأسرة', 'Budget familial'], d: ['المتوقع والمصروف الفعلي والفرق، مع مبيان المصاريف.', 'Prévu, dépensé et écart, avec un graphique des dépenses.'], color: '#0a5c45',
      c: [t('المصروف', 'Dépense', { k: 1.4 }), m('المتوقع', 'Prévu', { dec: 0, tot: ['sum'] }), m('المصروف الفعلي', 'Dépensé', { dec: 0, tot: ['sum'] }), f('الفرق', 'Écart', 'sub', [1, 2], { unit: 'DH', dec: 0, tot: ['sum'] })],
      r: one([['الكراء أو السكن', 'Loyer ou logement'], ['التغذية', 'Alimentation'], ['الماء والكهرباء', 'Eau et électricité'], ['النقل', 'Transport'], ['الدراسة', 'Scolarité'], ['الصحة', 'Santé'], ['الهاتف والإنترنت', 'Téléphone et Internet'], ['الملابس', 'Vêtements'], ['مصاريف أخرى', 'Autres dépenses']]),
      x: [[['الكراء أو السكن', 'Loyer ou logement'], 2500, 2500], [['التغذية', 'Alimentation'], 2200, 2350], [['الماء والكهرباء', 'Eau et électricité'], 400, 380], [['النقل', 'Transport'], 600, 540], [['الدراسة', 'Scolarité'], 700, 700], [['الصحة', 'Santé'], 300, 150]], h: [{ t: 'donut', x: 0, y: [2], n: ['توزيع المصاريف', 'Répartition des dépenses'] }] },
    { id: 'la2i7at-tasawo9', g: 'hayat', n: ['لائحة المشتريات', 'Liste de courses'], d: ['المنتوج والكمية والثمن، ومجموع ما ستدفعه.', 'Produit, quantité, prix et total à payer.'], color: '#be185d', look: 'soft',
      c: [t('المنتوج', 'Produit', { k: 1.7 }), n('الكمية', 'Quantité'), m('الثمن', 'Prix'), f('المجموع', 'Total', 'mul', [1, 2], sum()), ck('تم', 'Pris')], e: 15,
      x: [[['خضر', 'Légumes'], 5, 6, '', 'v'], [['فواكه', 'Fruits'], 3, 12, '', 'v'], [['حليب', 'Lait'], 6, 7, '', ''], [['دجاج', 'Poulet'], 2, 38, '', '']] },
    { id: 'wajabat-osbo3', g: 'hayat', n: ['وجبات الأسبوع', 'Repas de la semaine'], d: ['الفطور والغداء والعشاء لكل يوم.', 'Petit-déjeuner, déjeuner et dîner de chaque jour.'], color: '#b45309', first: 1, eq: 1, dens: 2,
      c: [t('اليوم', 'Jour', { k: .7 }), t('الفطور', 'Petit-déjeuner', { al: 'c' }), t('الغداء', 'Déjeuner', { al: 'c' }), t('العشاء', 'Dîner', { al: 'c' })], r: one(DAYS.concat(SUN)),
      x: [[DAYS[0], ['خبز وجبن', 'Pain et fromage'], ['عدس', 'Lentilles'], ['شوربة', 'Soupe']], [DAYS[1], ['بيض', 'Œufs'], ['سمك', 'Poisson'], ['سلطة', 'Salade']], [DAYS[2], ['حليب وحبوب', 'Lait et céréales'], ['دجاج وخضر', 'Poulet et légumes'], ['شوربة', 'Soupe']], [DAYS[3], ['خبز وعسل', 'Pain et miel'], ['فاصوليا', 'Haricots'], ['معكرونة', 'Pâtes']], [DAYS[4], ['بيض', 'Œufs'], ['كسكس', 'Couscous'], ['فواكه', 'Fruits']]] },
    { id: 'ichtirakat', g: 'hayat', n: ['اشتراكات الجمعية أو العمارة', 'Cotisations (association ou immeuble)'], d: ['الواجب والمدفوع والباقي لكل منخرط أو شقة.', 'Dû, payé et reste par adhérent ou appartement.'], color: '#4338ca', zebra: 1,
      c: [NO, t('الاسم أو رقم الشقة', 'Nom ou n° d’appartement', { k: 1.6 }), m('الواجب', 'Dû', SUM), m('المدفوع', 'Payé', SUM), f('الباقي', 'Reste', 'sub', [2, 3], sum()), d('تاريخ الأداء', 'Date de paiement')], e: 15,
      x: [1, 2, 3, 4, 5].map(function (i) { return ['', ['الشقة ' + i, 'Appartement ' + i], 200, [200, 200, 100, 0, 200][i - 1], i === 4 ? '' : '2027-01-0' + (i + 2)]; }) },
    { id: 'barnamaj-nachat', g: 'hayat', n: ['برنامج يوم أو نشاط', 'Programme d’une journée'], d: ['التوقيت والفقرة والمكلف بها، لحفل أو يوم دراسي.', 'Horaire, activité et responsable, pour une fête ou une journée d’étude.'], color: '#6a3fa0', look: 'box',
      c: [t('التوقيت', 'Horaire', { al: 'c', k: .8 }), t('الفقرة', 'Activité', { k: 2 }), t('المكلف', 'Responsable'), t('المكان', 'Lieu')], e: 8,
      x: [['09:00', ['استقبال المشاركين', 'Accueil des participants'], ['لجنة التنظيم', 'Comité d’organisation'], ['المدخل', 'Entrée']], ['09:30', ['كلمة الافتتاح', 'Mot d’ouverture'], ['الرئيس', 'Le président'], ['القاعة الكبرى', 'Grande salle']], ['10:00', ['عرض ومناقشة', 'Exposé et débat'], ['ضيف اللقاء', 'L’invité'], ['القاعة الكبرى', 'Grande salle']], ['11:30', ['استراحة', 'Pause'], '', ['البهو', 'Hall']]] },
    { id: 'tawfir', g: 'hayat', n: ['تتبع الادخار', 'Suivi d’épargne'], d: ['ما وفرته كل شهر والمجموع المتراكم مع مبيان.', 'Épargne de chaque mois et cumul, avec un graphique.'], color: '#0369a1',
      c: [t('الشهر', 'Mois'), m('المبلغ', 'Montant', { dec: 0, tot: ['sum'] }), f('المجموع المتراكم', 'Cumul', 'run', [1], { unit: 'DH', dec: 0 })], r: one(MONTHS),
      x: MONTHS.slice(0, 6).map(function (p, i) { return [p, [500, 700, 400, 900, 600, 800][i]]; }), h: [{ t: 'area', x: 0, y: [2], n: ['تطور الادخار', 'Évolution de l’épargne'] }] }
  ];

  function find(id) { return LIST.filter(function (x) { return x.id === id; })[0]; }
  var pick = function (v, li) { return Array.isArray(v) ? v[li] : v == null ? '' : String(v); };

  // نموذج ==> جدول. sample: مع أسطر المثال
  function make(tp, lang, sample) {
    var li = lang === 'fr' ? 1 : 0, st = M.blank(lang, 0, 0), src = sample && tp.x ? tp.x : tp.r || [];
    st.title = tp.id === 'jadwal-farigh' ? '' : tp.n[li];
    ['ori', 'color', 'look', 'zebra', 'first', 'eq', 'dens', 'fill', 'nohead'].forEach(function (k) { if (tp[k] != null) st[k] = tp[k]; });
    if (tp.tva != null) st.tva = tp.tva;
    st.signs = (tp.signs || []).map(function (s) { return s[li]; });
    st.cols = tp.c.map(function (c) {
      var x = M.newCol(c.n[li], c.t);
      ['unit', 'dec', 'al', 'k', 'op'].forEach(function (k) { if (c[k] != null) x[k] = c[k]; });
      x.tot = (c.tot || []).slice();
      return x;
    });
    var id = function (i) { return st.cols[i].id; };
    tp.c.forEach(function (c, i) { if (c.of) st.cols[i].of = c.of.map(id); if (c.by != null) st.cols[i].by = id(c.by); });
    var total = sample ? src.length : Math.max(src.length, tp.e || 0) || 3;
    for (var r = 0; r < total; r++) st.rows.push(st.cols.map(function (_, c) { return M.cell(pick((src[r] || [])[c], li)); }));
    st.charts = (tp.h || []).map(function (h) { return { t: h.t, m: h.m || 'val', x: h.x == null ? '' : id(h.x), y: (h.y || []).map(id), n: h.n[li], tbl: h.tbl || 0, size: 'l', vals: 1, pal: '', cols: {} }; });
    if (tp.stats) st.stats.on = 1;
    return st;
  }
  // كل النصوص الجاهزة، باش يتبدلو ملي كتتبدل لغة الجدول
  function words(tp) {
    var out = [tp.n].concat(tp.signs || [], tp.c.map(function (c) { return c.n; }), (tp.h || []).map(function (h) { return h.n; }));
    [].concat(tp.r || [], tp.x || []).forEach(function (row) { row.forEach(function (v) { if (Array.isArray(v)) out.push(v); }); });
    return out;
  }
  return { GROUPS: GROUPS, LIST: LIST, find: find, make: make, words: words };
});
