/* هيكل البحث (مذكرة، رسالة، أطروحة، تقرير تدريب): الأنواع، التصاميم الجاهزة، وترتيب الأجزاء.
 * build(st) كيرجع أقسام فيها بلوكات، وكيستعملهم بجوج: المعاينة (thesis-studio.js) وملف Word (thesis-word.js). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.ThesisModel = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var TYPES = [
    { id: 'ijaza', n: ['بحث الإجازة', 'Mémoire de licence'], kind: ['بحث لنيل شهادة الإجازة', 'Mémoire de fin d’études en vue de l’obtention de la licence'], plan: 'field' },
    { id: 'master', n: ['رسالة الماستر', 'Mémoire de master'], kind: ['رسالة لنيل شهادة الماستر', 'Mémoire en vue de l’obtention du diplôme de master'], plan: 'field' },
    { id: 'doctorat', n: ['أطروحة الدكتوراه', 'Thèse de doctorat'], kind: ['أطروحة لنيل شهادة الدكتوراه', 'Thèse en vue de l’obtention du doctorat'], plan: 'field' },
    { id: 'pfe', n: ['مشروع نهاية الدراسة', 'Projet de fin d’études'], kind: ['تقرير مشروع نهاية الدراسة', 'Rapport de projet de fin d’études'], plan: 'tech' },
    { id: 'stage', n: ['تقرير التدريب', 'Rapport de stage'], kind: ['تقرير تدريب', 'Rapport de stage'], plan: 'stage' }
  ];
  var type = function (id) { return TYPES.filter(function (t) { return t.id === id; })[0] || TYPES[1]; };

  // [المستوى (0 قسم، 1 فصل، 2 مبحث، 3 مطلب)، العنوان، إرشاد]
  var PLANS = [
    { id: 'field', n: ['نظري وميداني', 'Théorie et terrain'], ar: [
      [1, 'الإطار النظري والمفاهيمي', 'مهد للفصل في بضعة أسطر: ما موضوعه وما علاقته بالإشكالية.'],
      [2, 'تحديد المفاهيم الأساسية', 'عرّف كل مفهوم اعتمادا على مراجع، ثم بين التعريف الذي ستعتمده في بحثك.'],
      [2, 'الدراسات السابقة', 'لخص أهم الدراسات: هدفها ومنهجها ونتيجتها، ثم بين ما الذي سيضيفه بحثك.'],
      [1, 'الإطار المنهجي للبحث', 'قدم الخطوات التي اتبعتها حتى يستطيع القارئ أن يحكم على نتائجك.'],
      [2, 'المنهج وأدوات جمع المعطيات', 'اذكر المنهج والأداة (استمارة أو مقابلة أو ملاحظة) وعلل اختيارك.'],
      [2, 'مجتمع البحث والعينة', 'حدد من شملهم البحث وعددهم وكيف اخترتهم وأين ومتى.'],
      [1, 'عرض النتائج ومناقشتها', 'ذكّر بترتيب العرض: حسب الفرضيات أو حسب محاور الاستمارة.'],
      [2, 'عرض النتائج وتحليلها', 'اعرض كل نتيجة في جدول أو مبيان، ثم اكتب تحته ما الذي يظهر فيه.'],
      [2, 'مناقشة الفرضيات', 'بين هل تحققت كل فرضية، وقارن نتائجك بالدراسات السابقة.']],
      fr: [
      [1, 'Cadre théorique et conceptuel', 'Introduisez le chapitre en quelques lignes : son objet et son lien avec la problématique.'],
      [2, 'Définition des concepts clés', 'Définissez chaque concept à partir de vos sources, puis précisez la définition retenue.'],
      [2, 'Revue de la littérature', 'Résumez les principaux travaux : but, méthode, résultat, puis ce que votre étude apporte.'],
      [1, 'Cadre méthodologique', 'Présentez votre démarche pour que le lecteur puisse juger vos résultats.'],
      [2, 'Méthode et outils de collecte', 'Indiquez la méthode et l’outil (questionnaire, entretien, observation) et justifiez ce choix.'],
      [2, 'Terrain et échantillon', 'Précisez qui a participé, combien, comment, où et quand.'],
      [1, 'Résultats et discussion', 'Annoncez l’ordre de présentation : par hypothèse ou par axe du questionnaire.'],
      [2, 'Présentation et analyse des résultats', 'Présentez chaque résultat dans un tableau ou un graphique, puis commentez-le.'],
      [2, 'Discussion des hypothèses', 'Dites si chaque hypothèse est confirmée et comparez avec les travaux antérieurs.']] },
    { id: 'sci', n: ['علمي وتجريبي', 'Scientifique et expérimental'], ar: [
      [1, 'الدراسة المرجعية', 'لخص ما وصلت إليه الأبحاث في موضوعك وما الذي بقي دون جواب.'],
      [2, 'معطيات عامة حول الموضوع', 'قدم المعلومات العلمية الضرورية لفهم عملك فقط.'],
      [2, 'حصيلة الأبحاث السابقة', 'رتب الأبحاث حسب الموضوع لا حسب المؤلف.'],
      [1, 'المواد وطرائق العمل', 'اكتب ما يكفي ليتمكن غيرك من إعادة التجربة.'],
      [2, 'المواد والأجهزة', 'اذكر المواد والأجهزة والعينات ومصدرها.'],
      [2, 'بروتوكول التجربة', 'صف الخطوات بالترتيب مع الشروط والقياسات وعدد التكرارات.'],
      [2, 'المعالجة الإحصائية', 'اذكر الاختبارات والبرنامج ومستوى الدلالة.'],
      [1, 'النتائج والمناقشة', 'قدم النتائج الأساسية أولا.'],
      [2, 'النتائج', 'اعرض النتائج في جداول ومبيانات دون تأويل.'],
      [2, 'المناقشة', 'فسر النتائج وقارنها بالمراجع واذكر حدود التجربة.']],
      fr: [
      [1, 'Étude bibliographique', 'Résumez l’état des connaissances et ce qui reste sans réponse.'],
      [2, 'Généralités sur le sujet', 'Donnez seulement les notions nécessaires pour comprendre votre travail.'],
      [2, 'Synthèse des travaux antérieurs', 'Classez les travaux par thème et non par auteur.'],
      [1, 'Matériel et méthodes', 'Écrivez assez de détails pour que l’expérience puisse être refaite.'],
      [2, 'Matériel', 'Indiquez produits, appareils, échantillons et leur origine.'],
      [2, 'Protocole expérimental', 'Décrivez les étapes dans l’ordre : conditions, mesures, répétitions.'],
      [2, 'Traitement statistique', 'Indiquez les tests, le logiciel et le seuil de signification.'],
      [1, 'Résultats et discussion', 'Présentez d’abord les résultats essentiels.'],
      [2, 'Résultats', 'Présentez tableaux et graphiques sans les interpréter.'],
      [2, 'Discussion', 'Expliquez les résultats, comparez-les aux sources et citez les limites.']] },
    { id: 'law', n: ['قسمان (قانون وآداب)', 'Deux parties (droit, lettres)'], ar: [
      [0, 'عنوان القسم الأول', 'قدم القسم في فقرة وأعلن عن فصليه.'],
      [1, 'عنوان الفصل', 'اكتب تمهيدا قصيرا يعلن عن المبحثين.'],
      [2, 'عنوان المبحث', 'اعرض الفكرة ثم أسندها إلى نص أو رأي فقهي أو حكم.'],
      [2, 'عنوان المبحث', 'أنه المبحث بجملة تربطه بما بعده.'],
      [1, 'عنوان الفصل', 'حافظ على التوازن بين الفصول من حيث عدد الصفحات.'],
      [2, 'عنوان المبحث', ''], [2, 'عنوان المبحث', ''],
      [0, 'عنوان القسم الثاني', 'اربط هذا القسم بالقسم الأول وبالإشكالية.'],
      [1, 'عنوان الفصل', ''], [2, 'عنوان المبحث', ''], [2, 'عنوان المبحث', ''],
      [1, 'عنوان الفصل', ''], [2, 'عنوان المبحث', ''], [2, 'عنوان المبحث', '']],
      fr: [
      [0, 'Titre de la première partie', 'Présentez la partie en un paragraphe et annoncez ses deux chapitres.'],
      [1, 'Titre du chapitre', 'Rédigez un court chapeau qui annonce les deux sections.'],
      [2, 'Titre de la section', 'Exposez l’idée puis appuyez-la sur un texte, un auteur ou une décision.'],
      [2, 'Titre de la section', 'Terminez par une phrase de transition.'],
      [1, 'Titre du chapitre', 'Gardez un équilibre entre les chapitres.'],
      [2, 'Titre de la section', ''], [2, 'Titre de la section', ''],
      [0, 'Titre de la deuxième partie', 'Reliez cette partie à la première et à la problématique.'],
      [1, 'Titre du chapitre', ''], [2, 'Titre de la section', ''], [2, 'Titre de la section', ''],
      [1, 'Titre du chapitre', ''], [2, 'Titre de la section', ''], [2, 'Titre de la section', '']] },
    { id: 'tech', n: ['مشروع تقني', 'Projet technique'], ar: [
      [1, 'السياق العام للمشروع', 'قدم في فقرة المؤسسة والحاجة التي جاء المشروع ليلبيها.'],
      [2, 'تقديم المؤسسة المستقبلة', 'اذكر النشاط والتنظيم والمصلحة التي اشتغلت فيها.'],
      [2, 'المشكلة والأهداف', 'صف الوضع الحالي ونقائصه ثم الأهداف القابلة للقياس.'],
      [1, 'التحليل والتصميم', 'اعرض الحاجيات قبل الحلول.'],
      [2, 'دفتر التحملات', 'افصل بين الحاجيات الوظيفية وغير الوظيفية.'],
      [2, 'تصميم الحل', 'أدرج الرسوم والمخططات مع شرح كل واحد منها.'],
      [1, 'الإنجاز والاختبار', 'ذكّر بالتخطيط الزمني للإنجاز.'],
      [2, 'الأدوات والتقنيات', 'علل كل اختيار تقني بجملة.'],
      [2, 'مراحل الإنجاز', 'اعرض أهم المراحل بالصور والرسوم.'],
      [2, 'الاختبارات والنتائج', 'بين كيف تحققت من بلوغ الأهداف.']],
      fr: [
      [1, 'Contexte général du projet', 'Présentez en un paragraphe l’organisme et le besoin.'],
      [2, 'Présentation de l’organisme d’accueil', 'Indiquez l’activité, l’organisation et le service où vous avez travaillé.'],
      [2, 'Problématique et objectifs', 'Décrivez l’existant et ses limites, puis des objectifs mesurables.'],
      [1, 'Analyse et conception', 'Présentez les besoins avant les solutions.'],
      [2, 'Cahier des charges', 'Séparez besoins fonctionnels et non fonctionnels.'],
      [2, 'Conception de la solution', 'Insérez schémas et diagrammes, et commentez chacun d’eux.'],
      [1, 'Réalisation et tests', 'Rappelez le planning de réalisation.'],
      [2, 'Outils et technologies', 'Justifiez chaque choix technique en une phrase.'],
      [2, 'Étapes de réalisation', 'Montrez les principales étapes avec captures ou photos.'],
      [2, 'Tests et résultats', 'Montrez comment vous avez vérifié que les objectifs sont atteints.']] },
    { id: 'stage', n: ['تدريب في مؤسسة', 'Stage en entreprise'], ar: [
      [1, 'تقديم المؤسسة المستقبلة', 'اكتب ما يفيد فهم تدريبك فقط.'],
      [2, 'النشاط والتاريخ', 'اذكر القطاع والنشاط وبعض الأرقام مع مصدرها.'],
      [2, 'التنظيم ومصلحة التدريب', 'أدرج الهيكل التنظيمي وحدد مكانك فيه.'],
      [1, 'سير التدريب', 'ذكّر بمدة التدريب وهدفه.'],
      [2, 'المهام المنجزة', 'صف كل مهمة: المطلوب، ما أنجزته، والنتيجة.'],
      [2, 'الأدوات والطرق المستعملة', 'اذكر البرامج والوثائق والأدوات التي تعلمت استعمالها.'],
      [1, 'حصيلة التدريب', 'اكتب حصيلة صريحة ومتوازنة.'],
      [2, 'المهارات المكتسبة', 'اربط كل مهارة بمهمة محددة.'],
      [2, 'الصعوبات والاقتراحات', 'اذكر الصعوبات وكيف تعاملت معها، ثم اقتراحا أو اقتراحين.']],
      fr: [
      [1, 'Présentation de l’organisme d’accueil', 'N’écrivez que ce qui aide à comprendre votre stage.'],
      [2, 'Activité et historique', 'Indiquez le secteur, l’activité et quelques chiffres avec leur source.'],
      [2, 'Organisation et service d’accueil', 'Insérez l’organigramme et situez votre poste.'],
      [1, 'Déroulement du stage', 'Rappelez la durée et l’objectif du stage.'],
      [2, 'Missions réalisées', 'Pour chaque mission : la demande, votre travail, le résultat.'],
      [2, 'Outils et méthodes', 'Citez les logiciels, documents et outils que vous avez appris à utiliser.'],
      [1, 'Bilan du stage', 'Rédigez un bilan honnête et équilibré.'],
      [2, 'Compétences acquises', 'Reliez chaque compétence à une mission précise.'],
      [2, 'Difficultés et propositions', 'Indiquez les difficultés, vos solutions, puis une ou deux propositions.']] }
  ];
  var plan = function (id) { return PLANS.filter(function (p) { return p.id === id; })[0] || PLANS[0]; };
  function rows(id, lang) { return plan(id)[lang].map(function (r) { return { l: r[0], t: r[1], h: r[2], o: r[1] }; }); }

  // خانات الغلاف: c = باش كتبان غير فهاد الأنواع
  var FIELDS = [
    { k: 'univ', l: ['الجامعة أو المؤسسة', 'Université ou établissement'], ph: ['جامعة ...', 'Université ...'] },
    { k: 'fac', l: ['الكلية أو المدرسة أو المعهد', 'Faculté, école ou institut'], ph: ['كلية ...', 'Faculté ...'] },
    { k: 'dept', l: ['الشعبة أو القسم', 'Département'], opt: 1 },
    { k: 'spec', l: ['التخصص أو المسلك', 'Filière ou spécialité'] },
    { k: 'lab', l: ['المختبر أو مركز الدكتوراه', 'Laboratoire ou centre doctoral'], opt: 1, c: ['doctorat', 'master'] },
    { k: 'title', l: ['عنوان البحث', 'Titre du travail'], area: 1, wide: 1 },
    { k: 'sub', l: ['عنوان فرعي (اختياري)', 'Sous-titre (facultatif)'], wide: 1, opt: 1 },
    { k: 'by', l: ['اسم الطالب أو الطلبة (كل اسم في سطر)', 'Nom de l’étudiant ou des étudiants (un par ligne)'], area: 1 },
    { k: 'sup', l: ['الأستاذ المشرف (كل اسم في سطر)', 'Encadrant (un par ligne)'], area: 1 },
    { k: 'org', l: ['المؤسسة المستقبلة', 'Organisme d’accueil'], c: ['stage', 'pfe'] },
    { k: 'tutor', l: ['المشرف في المؤسسة', 'Encadrant dans l’organisme'], c: ['stage', 'pfe'] },
    { k: 'period', l: ['مدة التدريب', 'Période du stage'], ph: ['من ... إلى ...', 'du ... au ...'], c: ['stage'] },
    { k: 'jury', l: ['لجنة المناقشة: كل عضو في سطر، الاسم ثم : ثم الصفة', 'Jury : un membre par ligne, nom puis : puis qualité'], ph: ['الأستاذ ... : رئيسا', 'Pr ... : Président'], area: 1, wide: 1, opt: 1 },
    { k: 'date', l: ['تاريخ المناقشة (اختياري)', 'Date de soutenance (facultatif)'], ph: ['15 يونيو 2027', '15 juin 2027'], opt: 1 },
    { k: 'year', l: ['السنة الجامعية', 'Année universitaire'] }
  ];
  var fieldsOf = function (id) { return FIELDS.filter(function (f) { return !f.c || f.c.indexOf(id) >= 0; }); };
  // أجزاء كيختارهم الطالب: [المفتاح، الاسم، مفعل فالبداية (نعم/لا/أنواع)]
  var PARTS = [
    ['ded', ['الإهداء', 'Dédicace'], 0], ['thx', ['الشكر', 'Remerciements'], 1],
    ['absAr', ['ملخص بالعربية', 'Résumé en arabe'], 1], ['absFr', ['ملخص بالفرنسية', 'Résumé en français'], 1], ['absEn', ['ملخص بالإنجليزية', 'Résumé en anglais'], 0],
    ['abb', ['لائحة المختصرات', 'Liste des abréviations'], 0], ['lot', ['لائحة الجداول', 'Liste des tableaux'], 1], ['lof', ['لائحة الأشكال', 'Liste des figures'], 1],
    ['ann', ['الملاحق', 'Annexes'], 1], ['full', ['فهرس مفصل في آخر البحث', 'Table des matières détaillée à la fin'], 0]
  ];
  var W = {
    ar: { by: ['إعداد الطالب:', 'إعداد الطلبة:', 'إعداد:'], sup: 'تحت إشراف:', tutor: 'المشرف في المؤسسة:', org: 'المؤسسة المستقبلة: ', period: 'مدة التدريب: ', spec: 'التخصص: ', dept: 'شعبة ', jury: 'لجنة المناقشة', date: 'تاريخ المناقشة: ', year: 'السنة الجامعية: ', ded: 'الإهداء', thx: 'شكر وتقدير', toc: 'المحتويات', full: 'الفهرس المفصل', abb: 'لائحة المختصرات', lot: 'لائحة الجداول', lof: 'لائحة الأشكال', intro: 'مقدمة عامة', end: 'خاتمة عامة', ref: 'لائحة المراجع', ann: 'الملاحق', annex: 'الملحق ', tab: 'جدول', fig: 'شكل', src: '[المصدر: ...]', levels: ['القسم', 'الفصل', '', ''] },
    fr: { by: ['Réalisé par :', 'Réalisé par :', 'Réalisé par :'], sup: 'Sous la direction de :', tutor: 'Encadrant dans l’organisme :', org: 'Organisme d’accueil : ', period: 'Période du stage : ', spec: 'Filière : ', dept: 'Département ', jury: 'Membres du jury', date: 'Soutenu le ', year: 'Année universitaire : ', ded: 'Dédicace', thx: 'Remerciements', toc: 'Sommaire', full: 'Table des matières', abb: 'Liste des abréviations', lot: 'Liste des tableaux', lof: 'Liste des figures', intro: 'Introduction générale', end: 'Conclusion générale', ref: 'Références bibliographiques', ann: 'Annexes', annex: 'Annexe ', tab: 'Tableau', fig: 'Figure', src: '[Source : ...]', levels: ['Partie', 'Chapitre', '', ''] }
  };
  var ABS = { ar: ['ملخص', 'الكلمات المفاتيح: ', '[لخص بحثك في 150 إلى 250 كلمة: الموضوع، الإشكالية، المنهج، أهم النتائج، والخلاصة. اكتبه في الأخير.]', '[من ثلاث إلى ست كلمات]'],
    fr: ['Résumé', 'Mots-clés : ', '[Résumez en 150 à 250 mots : sujet, problématique, méthode, principaux résultats et conclusion. À rédiger en dernier.]', '[trois à six mots]'],
    en: ['Abstract', 'Keywords: ', '[Summarise your work in 150 to 250 words: topic, research question, method, main results and conclusion. Write it last.]', '[three to six words]'] };
  var G = {
    ar: { title: '[عنوان البحث]', univ: '[اسم الجامعة]', fac: '[اسم الكلية]', by: '[اسم الطالب]', sup: '[اسم الأستاذ المشرف]', org: '[اسم المؤسسة]', spec: '[التخصص]',
      ded: '[اكتب إهداءك هنا في بضعة أسطر، أو احذف هذه الصفحة.]', thx: '[اشكر أولا الأستاذ المشرف، ثم أعضاء اللجنة، ثم كل من ساعدك فعلا في هذا العمل.]',
      intro: ['[مهد للموضوع: من العام إلى الخاص، دون إطالة.]', '[بين أهمية الموضوع وسبب اختياره.]', '[اكتب الإشكالية على شكل سؤال واضح، ثم الأسئلة الفرعية.]', '[اذكر الفرضيات إن وجدت، والمنهج المعتمد باختصار.]', '[أعلن عن تصميم البحث: ماذا يوجد في كل فصل.]'],
      end: ['[أجب عن الإشكالية مباشرة، ثم لخص أهم النتائج دون إضافة أفكار جديدة.]', '[اذكر حدود البحث والصعوبات التي أثرت على النتائج.]', '[اقترح توصيات أو آفاقا لأبحاث أخرى.]'],
      ref: '[أضف هنا كل المراجع التي ذكرتها في النص، مرتبة أبجديا وبطريقة واحدة. يمكنك تحضير اللائحة في صفحة تنسيق المراجع بالموقع ثم لصقها هنا.]', sec: '[اكتب هنا.]', close: '[خلاصة الفصل: ذكّر بأهم ما جاء فيه ومهد للفصل الموالي.]',
      tab: '[عنوان الجدول]', fig: '[عنوان الشكل]', figBox: '[ضع هنا الصورة أو المبيان]', annT: '[عنوان الملحق]', ann: '[ضع هنا الاستمارة أو الوثيقة أو الصور المكملة، واذكر رقم الملحق داخل النص.]', head: ['العنصر', 'العدد', 'النسبة'], abb: '[أضف المختصرات سطرا بسطر]' },
    fr: { title: '[Titre du travail]', univ: '[Nom de l’université]', fac: '[Nom de la faculté]', by: '[Nom de l’étudiant]', sup: '[Nom de l’encadrant]', org: '[Nom de l’organisme]', spec: '[Filière]',
      ded: '[Écrivez ici votre dédicace en quelques lignes, ou supprimez cette page.]', thx: '[Remerciez d’abord votre encadrant, puis les membres du jury, puis les personnes qui vous ont réellement aidé.]',
      intro: ['[Amenez le sujet, du général au particulier, sans longueur.]', '[Montrez l’intérêt du sujet et la raison de votre choix.]', '[Formulez la problématique par une question claire, puis les questions secondaires.]', '[Indiquez les hypothèses s’il y en a et la méthode, en bref.]', '[Annoncez le plan : ce que contient chaque chapitre.]'],
      end: ['[Répondez directement à la problématique, puis résumez les principaux résultats sans idée nouvelle.]', '[Indiquez les limites du travail et les difficultés qui ont pesé sur les résultats.]', '[Proposez des recommandations ou des pistes de recherche.]'],
      ref: '[Ajoutez ici toutes les sources citées dans le texte, par ordre alphabétique et dans un seul style. Vous pouvez préparer la liste sur la page des références du site, puis la coller ici.]', sec: '[Rédigez ici.]', close: '[Conclusion du chapitre : rappelez l’essentiel et annoncez le chapitre suivant.]',
      tab: '[Titre du tableau]', fig: '[Titre de la figure]', figBox: '[Insérez ici l’image ou le graphique]', annT: '[Titre de l’annexe]', ann: '[Placez ici le questionnaire, le document ou les photos utiles, et citez le numéro de l’annexe dans le texte.]', head: ['Élément', 'Nombre', 'Pourcentage'], abb: '[Ajoutez les abréviations ligne par ligne]' }
  };
  var SUG = {
    ded: { ar: ['إلى والديّ، على دعمهما وصبرهما طوال سنوات دراستي.', 'إلى إخوتي وأصدقائي الذين شجعوني.', 'إلى كل أساتذتي.'], fr: ['À mes parents, pour leur soutien et leur patience tout au long de mes études.', 'À mes frères, mes sœurs et mes amis, pour leurs encouragements.', 'À tous mes enseignants.'] },
    thx: { ar: ['أتقدم بخالص الشكر إلى الأستاذ المشرف على توجيهاته وملاحظاته طوال مدة إنجاز هذا العمل.', 'كما أشكر أعضاء لجنة المناقشة على قبولهم قراءة هذا البحث وتقييمه.', 'وأشكر كل من ساهم في هذا العمل بوقته أو بمعلوماته، وخاصة المشاركين في الدراسة.', 'وأشكر المؤسسة التي استقبلتني وكل العاملين بها على حسن تعاونهم.'], fr: ['Je remercie sincèrement mon encadrant pour ses conseils et ses remarques tout au long de ce travail.', 'Je remercie également les membres du jury d’avoir accepté de lire et d’évaluer ce travail.', 'Merci à toutes les personnes qui ont donné de leur temps ou partagé leurs informations, en particulier les participants à l’étude.', 'Je remercie l’organisme d’accueil et l’ensemble de son personnel pour leur collaboration.'] }
  };

  var lines = function (s) { return String(s || '').replace(/[\u0000-\u0009\u000b-\u001f\u007f\ufffe\uffff]/g, ' ').split('\n').map(function (x) { return x.replace(/\s+/g, ' ').trim(); }).filter(Boolean); };
  var one = function (s) { return lines(s).join(' '); };
  function fresh(id, lang, now) {
    var d = now || new Date(), y = d.getFullYear() - (d.getMonth() < 8 ? 1 : 0), p = {};
    PARTS.forEach(function (x) { p[x[0]] = !!x[2]; });
    if (id === 'stage') p.absAr = p.absFr = p.lot = false;
    return { type: id, lang: lang, plan: type(id).plan, rows: rows(type(id).plan, lang), v: { year: y + '-' + (y + 1) }, p: p, look: 'lines', color: '#12315c', font: 'amiri', size: lang === 'ar' ? 14 : 12, line: 1.5, bind: false, bare: false, demo: true, logos: [] };
  }

  /* ---------- الغلاف ----------
   * كل عنصر: {k:'line', t, sz (pt), b, c لون, before (pt)}، والفراغات كتوزع باش الصفحة تعمر بلا ما تفيض */
  function cover(st) {
    var w = W[st.lang], g = G[st.lang], v = st.v, T = type(st.type), li = st.lang === 'fr' ? 1 : 0, out = [], H = 685; // علو الكتابة: 29.7 سم ناقص الهوامش (pt)
    var ar = st.lang === 'ar', gap = 0, used = 0, seen = function (k) { return fieldsOf(st.type).some(function (f) { return f.k === k; }); };
    var high = function (t, sz, wide) { return Math.ceil(Array.from(t).length * sz * 0.52 / (wide || 440)) * sz * 1.25; };
    var add = function (t, o) { if (!t) return; o.k = 'line'; o.t = t; o.g = gap; gap = 0; used += high(t, o.sz) + (o.pad || 0); out.push(o); };
    var val = function (k) { return one(v[k]) || (st.bare ? '' : g[k] || ''); };
    if (st.logos && st.logos.length) { out.push({ k: 'logos', L: st.logos, g: 0 }); used += 78; gap = 0.6; }
    add(val('univ'), { sz: 15, b: 1 }); add(val('fac'), { sz: 14, b: 1 });
    if (one(v.dept)) add((/^(شعبة|قسم|d[ée]partement)/i.test(one(v.dept)) ? '' : w.dept) + one(v.dept), { sz: 12.5 });
    if (seen('lab') && one(v.lab)) add(one(v.lab), { sz: 12.5 });
    gap = 2;
    add(T.kind[li], { sz: 17, b: 1 });
    if (val('spec')) add(w.spec + val('spec'), { sz: 13.5 });
    gap = 1.8;
    var ti = val('title');
    if (ti) { out.push({ k: 'title', t: ti, sub: one(v.sub), sz: ti.length > 110 ? 18 : ti.length > 60 ? 21 : 24, g: gap }); used += high(ti, out[out.length - 1].sz, 400) + (one(v.sub) ? high(one(v.sub), 15) : 0) + 36; }
    gap = 1.8;
    var by = lines(v.by), sup = lines(v.sup), a = by.length ? by : st.bare ? [] : [g.by], b = sup.length ? sup : st.bare ? [] : [g.sup], B = b.length ? [[(st.type === 'stage' || st.type === 'pfe') && !ar ? 'Encadré par :' : w.sup].concat(b)] : [];
    if (seen('tutor') && one(v.tutor)) B.push([w.tutor].concat(lines(v.tutor)));
    if (a.length || B.length) { out.push({ k: 'two', a: a.length ? [[w.by[ar ? (by.length > 1 ? 1 : 2) : 0]].concat(a)] : [], b: B, g: gap }); used += Math.max(a.length + 1, B.reduce(function (n, x) { return n + x.length; }, 0)) * 18; gap = 1; }
    if (seen('org') && val('org')) add(w.org + val('org'), { sz: 13, b: 1 });
    if (seen('period') && one(v.period)) add(w.period + one(v.period), { sz: 12.5 });
    var J = lines(v.jury).map(function (x) { var m = /^(.*?)\s*[:：]\s*(.*)$/.exec(x); return m ? [m[1], m[2]] : [x, '']; });
    if (J.length) { gap = 1.2; add(w.jury, { sz: 13.5, b: 1, c: 1 }); out.push({ k: 'jury', rows: J, g: 0 }); used += J.length * 19 + 6; }
    if (one(v.date)) { gap = 0.8; add(w.date + one(v.date), { sz: 12.5 }); }
    gap = 1.6; add(one(v.year) ? w.year + one(v.year) : '', { sz: 13.5, b: 1 });
    var n = out.reduce(function (s, x) { return s + x.g; }, 0) || 1, free = Math.max(0, H - used - out.length * 4);
    out.forEach(function (x) { x.before = Math.round(Math.min(85 * x.g, free * x.g / n)) + (x.g ? 0 : 4); delete x.g; });
    return out;
  }

  /* ---------- الترقيم ---------- */
  function outline(st) {
    var L = st.rows.filter(function (r) { return one(r.t) || r.l < 2; }), parts = L.some(function (r) { return r.l === 0; }), c = [0, 0, 0, 0], w = W[st.lang];
    return L.map(function (r) {
      c[r.l]++; for (var i = r.l + 1; i < 4; i++) c[i] = 0;
      var num = r.l < 2 ? w.levels[r.l] + ' ' + c[r.l] + (st.lang === 'fr' ? ' :' : ':') : c.slice(1, r.l + 1).join('.');
      return { l: r.l, d: parts ? r.l : r.l - 1, t: one(r.t) || '[...]', n: num, h: r.t === r.o ? r.h : '' };
    });
  }

  function build(st) {
    var w = W[st.lang], g = G[st.lang], front = [], body = [], bare = st.bare, P = st.p, v = st.v, id = 0;
    var tip = function (t) { return { k: 'p', t: t, e: 1 }; };
    var text = function (L, s, e, o) { var x = lines(s); if (x.length) x.forEach(function (t) { L.push(Object.assign({ k: 'p', t: t }, o)); }); else if (!bare) L.push(Object.assign(tip(e), o)); else L.push({ k: 'p', t: '' }); };
    var fh = function (t, o) { front.push(Object.assign({ k: 'fh', t: t }, o)); };
    if (P.ded) { fh(w.ded); text(front, v.ded, g.ded, { c: 1 }); }
    if (P.thx) { fh(w.thx); text(front, v.thx, g.thx); }
    [['absAr', 'ar'], ['absFr', 'fr'], ['absEn', 'en']].sort(function (a, b) { return (b[1] === st.lang) - (a[1] === st.lang); }).forEach(function (a) {
      if (!P[a[0]]) return;
      var A = ABS[a[1]], o = { lang: a[1] };
      fh(A[0], o); text(front, v[a[0]], A[2], o);
      var key = one(v[a[0] + 'K']);
      if (key || !bare) front.push({ k: 'p', b: A[1], t: key || A[3], e: key ? 0 : 1, lang: a[1] });
    });
    fh(w.toc); var toc = { k: 'toc', max: P.full ? 2 : 3, items: [] }; front.push(toc);
    if (P.abb) { fh(w.abb); front.push({ k: 'abb', rows: lines(v.abb).map(function (x) { var m = /^(.*?)\s*[:：]\s*(.*)$/.exec(x); return m ? [m[1], m[2]] : [x, '']; }), e: bare ? '' : g.abb }); }
    var caps = { tab: [], fig: [] }, demo = st.demo && !bare;
    if (P.lot && demo) { fh(w.lot); front.push({ k: 'caps', of: 'tab', items: caps.tab }); }
    if (P.lof && demo) { fh(w.lof); front.push({ k: 'caps', of: 'fig', items: caps.fig }); }

    var all = [], full = { k: 'toc', max: 4, items: [], full: 1 };
    var head = function (b) { b.id = 'h' + (++id); body.push(b); all.push(b); };
    var cap = function (of, t) { var b = { k: 'cap', of: of, w: w[of], n: caps[of].length + 1, t: t, id: of + (caps[of].length + 1) }; caps[of].push(b); body.push(b); };
    head({ k: 'h', d: 0, t: w.intro }); if (!bare) g.intro.forEach(function (t) { body.push(tip(t)); }); else body.push({ k: 'p', t: '' });
    var O = outline(st), shown = 0;
    O.forEach(function (r, i) {
      head({ k: 'h', d: r.d, l: r.l, n: r.n, t: r.t });
      var next = O[i + 1];
      body.push(bare ? { k: 'p', t: '' } : tip(r.h ? '[' + r.h + ']' : g.sec));
      if (demo && r.l >= 2 && !shown++) {
        cap('tab', g.tab); body.push({ k: 'table', head: g.head, rows: [['...', '...', '...'], ['...', '...', '...']] }, { k: 'src', t: w.src });
        body.push({ k: 'fig', t: g.figBox }); cap('fig', g.fig); body.push({ k: 'src', t: w.src });
      }
      if (!bare && r.l > 0 && (!next || next.l < 2) && r.l >= 2) body.push(tip(next ? g.close : g.close.replace(/( ومهد| et annoncez).*/, '.]')));
    });
    head({ k: 'h', d: 0, t: w.end }); if (!bare) g.end.forEach(function (t) { body.push(tip(t)); }); else body.push({ k: 'p', t: '' });
    head({ k: 'h', d: 0, t: w.ref }); body.push(bare ? { k: 'p', t: '', hang: 1 } : Object.assign(tip(g.ref), { hang: 1 }));
    if (P.ann) { head({ k: 'h', d: 0, t: w.ann }); body.push({ k: 'h2x', t: w.annex + '1' + (st.lang === 'fr' ? ' : ' : ': ') + (bare ? '' : g.annT) }); body.push(bare ? { k: 'p', t: '' } : tip(g.ann)); }
    if (P.full) { body.push({ k: 'fh', t: w.full }); body.push(full); }
    toc.items = all.filter(function (h) { return h.d < toc.max; }); full.items = all;
    return { cover: cover(st), front: front, body: body, short: one(v.sub) && one(v.title).length > 70 ? one(v.title).slice(0, 67) + '…' : one(v.title).length > 80 ? one(v.title).slice(0, 77) + '…' : one(v.title) };
  }

  var ABJAD = 'أبجدهوزحطيكلمنسعفصقرشتثخذضظغ';
  // ترقيم الصفحات الأولى: i, ii, iii فالفرنسية و أ، ب، ج فالعربية
  function frontNo(n, lang) {
    if (lang === 'ar') return n <= 10 ? ABJAD[n - 1] : n < 20 ? ABJAD[9] + ABJAD[n - 11] : String(n);
    var R = [[10, 'x'], [9, 'ix'], [5, 'v'], [4, 'iv'], [1, 'i']], s = '';
    R.forEach(function (r) { while (n >= r[0]) { s += r[1]; n -= r[0]; } });
    return s;
  }
  return { TYPES: TYPES, PLANS: PLANS, PARTS: PARTS, FIELDS: FIELDS, SUG: SUG, W: W, G: G, type: type, rows: rows, fieldsOf: fieldsOf, fresh: fresh, outline: outline, build: build, frontNo: frontNo, lines: lines, one: one };
});
