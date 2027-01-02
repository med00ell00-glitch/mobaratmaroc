'use strict';

// نماذج امتحانات المباريات السابقة. النص منقول كما هو من ورقة الامتحان التي تحمل اسم الإدارة وتاريخ المباراة.
// الكتابة: "# " عنوان، "- " نقطة، "1. " سؤال، "a) " اختيار، "| .. |" جدول (أول سطر هو العناوين)، "> " نص منقول، "! " ملاحظة منا،
// dur و coef: رقم واحد، أو [العام، الخاص] إذا كان في الصفحة اختباران، وتحذف إذا لم تظهر في الورقة. l: لغة الأسئلة إذا كانت العناوين وحدها بلغة أخرى. "@ar" / "@fr" (و "@en" / "@es") تبدل لغة ما بعدها، وما بين سطري ~~~ كود. لا تزد ورقة بلا اسم إدارة أو بلا تاريخ ظاهر عليها.
const R = String.raw;
const EDU = ['وزارة التربية الوطنية', 'Ministère de l’Éducation nationale'];
const JUS = ['وزارة العدل', 'Ministère de la Justice'];
const FIN = ['وزارة الاقتصاد والمالية', 'Ministère de l’Économie et des Finances'];
const IT = ['المعلوميات', 'Informatique'];
const FINR = ['وزارة الاقتصاد والمالية وإصلاح الإدارة', 'Ministère de l’Économie, des Finances et de la Réforme de l’administration'];
const IGF = [FIN[0] + ' (المفتشية العامة للمالية)', FIN[1] + ' (Inspection générale des finances)'];
const INSP = ['مفتشو المالية', 'Inspecteurs des finances'];
const JUSL = ['وزارة العدل والحريات', 'Ministère de la Justice et des Libertés'];
const INT = ['وزارة الداخلية', 'Ministère de l’Intérieur'];
const SAN = ['وزارة الصحة والحماية الاجتماعية', 'Ministère de la Santé et de la Protection sociale'];
const ENSA = ['المدرسة الوطنية العليا للإدارة', 'École nationale supérieure de l’administration (ENSA)'];
const ADM2 = ['متصرفون من الدرجة الثانية', 'Administrateurs de 2e grade'];
const ADM3 = ['متصرفون من الدرجة الثالثة', 'Administrateurs de 3e grade'];
const RED4 = ['محررون قضائيون من الدرجة الرابعة', 'Rédacteurs judiciaires de 4e grade'];
const IRAT = ['ولوج السلك العادي للمعهد الملكي للإدارة الترابية', 'Accès au cycle normal de l’Institut royal de l’administration territoriale'];
const GEN_ECO = ['اختبار عام + العلوم الاقتصادية', 'Épreuve générale + sciences économiques'];
const GEN_DROIT = ['اختبار عام + القانون الخاص', 'Épreuve générale + droit privé'];
const CHOIX_AR = 'اكتبوا حسب اختياركم باللغة العربية أو الفرنسية، في أحد الموضوعين التاليين:';
const CHOIX_FR = 'Traiter, selon votre choix, en arabe ou en français, l’un des sujets suivants :';
const CONSIGNE = 'الإجابة عن أحد المواضيع التالية باللغة العربية أو الفرنسية في حدود ورقة مزدوجة واحدة (4 صفحات).';

module.exports = [
  // ---- مفتشو المالية (المفتشية العامة للمالية): كل الأوراق تبدأ بـ inspection-generale-finances ليصل إليها إعلان المباراة (papers فـ jobs.json) ----
  {
    id: 'inspection-generale-finances-inspecteurs-2025', s: 'finance', org: IGF, date: '2025-02-23', dur: 5,
    t: ['مفتشو المالية (الفوج 42)', 'Inspecteurs des finances (42e promotion)'], sp: ['الاختبار الكتابي (جزآن)', 'Épreuve écrite (deux parties)'],
    body: R`
@ar
يشمل هذا الاختبار الكتابي الجزئين التاليين:
# الجزء الأول (يحرر وجوبا باللغة العربية)
يشكل تعميم الحماية الاجتماعية إحدى المقومات الأساسية لتعزيز الدولة الاجتماعية.
انطلاقا من المنجزات المحققة والإكراهات المسجلة في هذا المجال، تناول بالتحليل والنقاش مساهمة هذا الورش الاستراتيجي في تحقيق نمو اقتصادي مستدام ودامج مع إبراز مستلزمات إنجاحه؟
# الجزء الثاني (يحرر وجوبا باللغة الفرنسية أو الإنجليزية أو الإسبانية)
@fr
En gestion, les 3E se réfèrent à l’Efficacité, l’Efficience et l’Économie. Pour le développement au Maroc, les 3E peuvent être actuellement l’Education, l’Eau et l’Energie.
Comment les finances publiques peuvent-elles mettre en équation les 3E de gestion et ces 3E de développement ?`
  },
  {
    id: 'inspection-generale-finances-inspecteurs-2017', s: 'finance', org: IGF, date: '2017-10-15',
    t: INSP, sp: ['الموضوع العام + المالية العمومية', 'Sujet général + finances publiques'],
    body: R`
@ar
# الموضوع العام (يحرر وجوبا باللغة العربية)
يعرف المغرب ضغطا كبيرا ومتزايدا على موارده المائية إلى درجة أن الآفاق المستقبلية قد تبدو مخيفة. ما هي، من وجهة نظركم، الأسباب وراء ذلك وكيف يمكن استدراك هذه الظاهرة أو على الأقل الحد من استفحالها؟
@fr
# Sujet 2 : Finances publiques
Durée : 3 h. Coefficient : 2. A traiter obligatoirement dans l’une des langues étrangères suivantes : français, anglais, espagnol.
Quelles sont, de votre point de vue, les marges d’amélioration des recettes et d’action sur les dépenses de l’Etat de nature à permettre le desserrement de sa contrainte de financement ?
@en
In your point of view, what are the ways to improve State incomes and to act on its expenditures that would permit to ease its financial constraint?
@es
¿Cuáles son, desde su punto de vista, los márgenes de mejoración de los ingresos y de acción sobre los gastos del Estado capaces de permitirle superar sus dificultades presupuestarias?`
  },
  {
    id: 'inspection-generale-finances-inspecteurs-2016', s: 'finance', org: IGF, date: '2016-07-17',
    t: INSP, sp: ['الموضوع الثاني: المالية العمومية', 'Sujet 2 : finances publiques'],
    body: R`
@fr
Sujet 2 : Finances publiques. A traiter obligatoirement dans une langue étrangère.
Les finances publiques marocaines entre l’impératif de maîtrise des équilibres macroéconomiques et la nécessité de satisfaire aux exigences de l’investissement public
@en
The Moroccan public finances between the constraint of macroeconomic balances and the need to meet the public investment requirements
! السؤال نفسه مكتوب أيضا بالإسبانية، لكن جزءا منه غير ظاهر في الصورة المتوفرة لدينا، فلم ننقله.||La même question figure aussi en espagnol, mais une partie est cachée sur la photo dont nous disposons : nous ne l’avons pas reprise.`
  },
  {
    id: 'inspection-generale-finances-inspecteurs-2014', s: 'finance', org: FIN, date: '2014-02-16', dur: [4, 3], coef: [2, 2],
    t: ['مفتشو المالية (هيئة التفتيش العام)', 'Inspecteurs des finances (corps d’inspection générale)'], sp: ['موضوع عام + المالية العامة', 'Sujet général + finances publiques'],
    body: R`
@ar
# الاختبار رقم 1
تحرير موضوع عام يهم المغرب أو بصفة عامة العالم المعاصر أو هما معا، يتعلق بالمظاهر السياسية والاقتصادية والاجتماعية والبشرية.
اكتبوا وجوبا باللغة العربية في الموضوع التالي:
تؤكد المؤشرات الاقتصادية والمالية لنهاية سنة 2013 وبداية 2014 أن مكونات الاقتصاد الدولي تتجه نحو الخروج من الأزمة العالمية، كل حسب خصوصياته.
ما هي السمات البارزة التي تطبع هذه المرحلة وكيف يتموقع الاقتصاد المغربي ضمن هذه الظرفية وما هي آفاقه على ضوء السياسات العمومية المتبعة؟
# الاختبار رقم 2
تحرير موضوع يتعلق بالمالية العامة.
اكتبوا حسب اختياركم باللغة الفرنسية أو الإسبانية أو الإنجليزية في الموضوع التالي:
@fr
Dans quelle mesure peut-on soutenir que les finances publiques sont un instrument de politique économique nécessaire à la stimulation de la croissance économique et au développement humain en période de récession et à la reprise de l’économie ?
@en
To which extent can we say that public finance is an economic policy tool necessary to the stimulation of economic growth and human development in recession time, and for the recovery of the economy?
@es
¿Hasta qué punto se puede decir que las finanzas públicas son un instrumento de la política económica necesario, al estímulo del crecimiento económico y del desarrollo humano en tiempos de recesión, y a la recuperación económica?`
  },
  {
    id: 'inspection-generale-finances-inspecteurs-2010', s: 'finance', org: FIN, date: '2010-11-28', dur: 4, coef: 2,
    t: ['مفتشو المالية (هيئة التفتيش العام)', 'Inspecteurs des finances (corps d’inspection générale)'], sp: ['الاختبار رقم 1: موضوع عام', 'Épreuve 1 : sujet général'],
    body: R`
@ar
الاختبار رقم 1: تحرير موضوع عام يهم المغرب أو بصفة عامة العالم المعاصر أو هما معا، يتعلق بالمظاهر السياسية والاقتصادية والاجتماعية والبشرية.
اكتبوا وجوبا باللغة العربية في الموضوع التالي:
إلى أي حد يمكن للجهوية المتقدمة أن تشكل حلا لإشكاليات الحكامة والنمو الاقتصادي والتنمية البشرية في المغرب؟`
  },
  // ---- متصرفو المالية من الدرجة الثانية: الاختبار العام والاختبار الخاص لنفس المباراة ----
  {
    id: 'finances-administrateurs-2e-grade-2023', s: 'finance', org: FIN, date: '2023-05-14', dur: 3,
    t: ADM2, sp: ['الاختبار الكتابي', 'Épreuve écrite'],
    body: R`
@ar
اكتبوا حسب اختياركم في أحد الموضوعين التاليين:
1. في نظركم، كيف يمكن ضمان توازن المالية العمومية بالمغرب في سياق يتسم بالإكراهات المتعلقة بالميزانية، من جهة، والحاجيات المتزايدة على الصعيدين الاجتماعي والاقتصادي من جهة أخرى؟
2. ما هي أهداف ورهانات مقتضيات قانون المالية لسنة 2023 المتعلقة بالمجالين الاقتصادي والاجتماعي؟
@fr
1. A votre avis, comment peut-on assurer l’équilibre des finances publiques marocaines dans un contexte caractérisé par des contraintes budgétaires, d’une part, et des besoins socio-économiques croissants, d’autre part ?
2. Quels sont les objectifs et les enjeux des dispositions de la loi de finances de l’année 2023 relatives aux domaines économique et social ?`
  },
  {
    id: 'douane-inspecteurs-1er-grade-2022', s: 'finance', org: FIN, date: '2022-07-03', dur: 2,
    t: ['مفتشو الجمارك من الدرجة الأولى', 'Inspecteurs des douanes de 1er grade'], sp: ['الاختبار الكتابي', 'Épreuve écrite'],
    body: R`
@ar
اكتبوا حسب اختياركم، في أحد الموضوعين التاليين:
1. عرفت التجارة الإلكترونية في المغرب تطورا كبيرا في السنوات الأخيرة. ما هي العوامل التي ساهمت في هذه الظاهرة والآثار الناجمة عنها والإجراءات الواجب اتخاذها لمواكبتها؟
2. المشروع الملكي لتعميم الحماية الاجتماعية بالمغرب: التحديات والآفاق؟
@fr
1. Le commerce électronique connaît un grand développement au Maroc ces dernières années. Quels sont les facteurs ayant contribué à ce phénomène, ses répercussions et les mesures à prendre pour l’accompagner ?
2. Le projet royal de généralisation de la protection sociale au Maroc : enjeux et perspectives ?`
  },
  {
    id: 'finances-administrateurs-2e-grade-2020', s: 'finance', org: FINR, date: '2020-11-22', dur: 2,
    t: ADM2, sp: ['الاختبار الكتابي', 'Épreuve écrite'],
    body: R`
@ar
اكتبوا حسب اختياركم في أحد الموضوعين التاليين:
1. يعتبر كل من اللاتركيز الإداري ورقمنة الإدارة وتبسيط المساطر الإدارية من أهم المرتكزات التي يقوم عليها ورش إصلاح الإدارة بالمغرب. ما هي أهم الإجراءات التي تم تنزيلها في هذا الصدد؟ وما مدى تأثيرها، في نظركم، على علاقة الإدارة بالمواطن/المرتفق؟
2. رفع المغرب خلال السنوات الأخيرة من وتيرة انفتاحه الاقتصادي والدبلوماسي على بلدان القارة الإفريقية. ما هي الأهداف المتوخاة من هذه السياسة؟ وما هي، في نظركم، أهم الإنجازات التي حققها المغرب في هذا الإطار من أجل تعزيز مكانته قاريا؟
@fr
1. La déconcentration administrative, la numérisation de l’Administration et la simplification des procédures administratives sont parmi les composantes les plus importantes du chantier de la réforme de l’Administration au Maroc. Quelles sont les principales mesures mises en œuvre à cet égard ? Et quel est, à votre avis, leur impact sur la relation entre l’Administration et le citoyen/usager ?
2. Durant ces dernières années, le Maroc a accéléré la cadence de son ouverture économique et diplomatique envers les pays du continent africain. Quels sont les objectifs escomptés de cette politique ? Et quelles sont, à votre avis, les principales réalisations enregistrées par notre pays à cet égard afin de renforcer son positionnement au niveau continental ?`
  },
  {
    id: 'inspection-generale-finances-inspecteurs-2020', s: 'finance', org: [FINR[0] + ' (المفتشية العامة للمالية)', FINR[1] + ' (Inspection générale des finances)'], date: '2020-11-22', dur: 2,
    t: INSP, sp: ['الاختبار الكتابي', 'Épreuve écrite'],
    body: R`
@ar
يحرر باللغة العربية أو بلغة أجنبية حسب اختيار المرشح.
إلى أي حد استطاعت السياسات التي انتهجها المغرب لمواجهة أزمة كوفيد 19 أن توفق بين ضرورة الإنعاش الاقتصادي ومتطلبات الحفاظ على التوازنات الماكرو اقتصادية على المدى المتوسط؟
@fr
Dans quelle mesure les politiques de réponse du Maroc à la crise de la Covid-19 permettent-elles de concilier entre la nécessité de la relance économique et le souci du maintien des équilibres macro-économiques à moyen terme ?
@en
To what extent do Morocco’s response policies to the Covid-19 crisis make it possible to conciliate between the need for economic recovery and the concern to maintain macroeconomic balances in the medium term?
@es
¿En qué medida las políticas de respuesta de Marruecos a la crisis del Covid-19 permiten conciliar la necesidad de recuperación económica y la preocupación por mantener los equilibrios macroeconómicos a medio plazo?`
  },
  {
    id: 'finances-administrateurs-2e-grade-economie-2019', s: 'finance', org: FIN, date: '2019-06-23', dur: [3, 4], coef: [2, 4],
    t: ADM2, sp: GEN_ECO,
    body: R`
@ar
# اختبار كتابي عام
يتعلق بمختلف المظاهر الاقتصادية أو الاجتماعية. ${CHOIX_AR}
1. ما هي في نظركم التدابير الممكن اتخاذها في مجال السياسات العمومية من أجل تحقيق تنمية مستدامة بالمغرب؟
2. ما هي في نظركم التدابير الكفيلة بتحسين علاقة الإدارة المغربية بالمواطن وبالمقاولة؟
# اختبار كتابي خاص: العلوم الاقتصادية
${CHOIX_AR}
1. ما هي في نظركم الإجراءات التي يمكن اتخاذها من أجل الرفع من مناصب الشغل بالمغرب؟
2. ما هي في نظركم التدابير الممكن اتخاذها في مجال المالية العمومية للتوفيق بين التوازنات الماكرو اقتصادية ومتطلبات التنمية الاجتماعية بالمغرب؟
@fr
# Épreuve générale
1. Quelles sont à votre avis les mesures à mettre en œuvre en matière de politiques publiques pour un développement durable au Maroc ?
2. Quelles sont à votre avis les mesures susceptibles d’améliorer la relation de l’administration marocaine avec le citoyen et l’entreprise ?
# Épreuve spécialisée : sciences économiques
1. Quelles sont, à votre avis, les mesures à prendre pour améliorer la création d’emplois au Maroc ?
2. Quelles sont, à votre avis, les mesures à mettre en œuvre en matière des finances publiques pour concilier entre les équilibres macroéconomiques et les exigences du développement social au Maroc ?`
  },
  {
    id: 'finances-administrateurs-2e-grade-economie-2018', s: 'finance', org: FIN, date: '2018-10-21', dur: [3, 4], coef: [2, 4],
    t: ADM2, sp: GEN_ECO,
    body: R`
@ar
# اختبار كتابي عام
يتعلق بمختلف المظاهر الاقتصادية أو الاجتماعية. ${CHOIX_AR}
1. ما هي في نظركم مقومات بناء نموذج تنموي جديد كفيل برفع التحديات الاجتماعية التي يعرفها المغرب؟
2. ما هي في نظركم الإجراءات الواجب اتخاذها من أجل الحد من ظاهرة الهدر المدرسي؟
# اختبار كتابي خاص: العلوم الاقتصادية
${CHOIX_AR}
1. الاستثمارات الخارجية المباشرة في المغرب: الواقع والآفاق.
2. ما هي الإجراءات الكفيلة بجعل السياسات القطاعية المعتمدة من طرف المغرب أكثر فعالية؟
@fr
# Épreuve générale
1. Quels sont, à votre avis, les fondements d’un nouveau modèle de développement susceptible de relever les défis sociaux que connaît le Maroc ?
2. Quels sont, à votre avis, les mécanismes qui devraient être mis en place pour lutter contre l’abandon scolaire ?
# Épreuve spécialisée : sciences économiques
1. Les investissements directs étrangers au Maroc : état des lieux et perspectives.
2. Quelles sont les mesures susceptibles d’améliorer l’efficacité des politiques sectorielles entreprises par le Maroc ?`
  },
  {
    id: 'finances-administrateurs-2e-grade-droit-prive-2017', s: 'finance', org: FIN, date: '2017-10-15', dur: [3, 4], coef: [2, 4],
    t: ADM2, sp: GEN_DROIT,
    body: R`
@ar
# اختبار كتابي عام
يتعلق بمختلف المظاهر الاقتصادية أو الاجتماعية. ${CHOIX_AR}
1. كيف يمكن أن يساهم ربط المسؤولية بالمحاسبة في ربح رهان التنمية؟
2. يلعب البحث العلمي دورا هاما في النمو الاقتصادي والاجتماعي. كيف يمكن في نظركم النهوض بالبحث العلمي بالمغرب؟
# اختبار كتابي خاص: القانون الخاص
${CHOIX_AR}
1. الإثراء بلا سبب على ضوء قانون الالتزامات والعقود.
2. مسطرة وإجراءات التنفيذ الجبري للأحكام.
@fr
# Épreuve générale
${CHOIX_FR}
1. Comment la relation entre responsabilité et reddition des comptes peut contribuer à relever le pari du développement ?
2. La recherche scientifique joue un rôle important dans le développement économique et social. Comment peut-on, à votre avis, promouvoir la recherche scientifique au Maroc ?
# Épreuve spécialisée : droit privé
${CHOIX_FR}
1. L’enrichissement sans cause à la lumière du code des obligations et contrats.
2. Procédure et mesures d’exécution forcée des jugements.`
  },
  {
    id: 'finances-administrateurs-2e-grade-droit-prive-2016', s: 'finance', l: ['ar'], org: FIN, date: '2016-09-25', dur: [3, 4], coef: [2, 4],
    t: ADM2, sp: GEN_DROIT,
    body: R`
@ar
# اختبار كتابي عام
يتعلق بمختلف المظاهر الاقتصادية أو الاجتماعية. ${CHOIX_AR}
1. إلى أي حد يمكن التوفيق بين متطلبات حماية البيئة ومستلزمات التنمية؟
2. هل يعتبر في نظركم اللجوء إلى التعليم الخصوصي حلا لإشكالية التعليم في بلادنا؟
# اختبار كتابي خاص: القانون الخاص
${CHOIX_AR}
1. تحصيل الديون العمومية بين مدونة التحصيل والقواعد العامة للقانون
2. العقود الرسمية والعقود العرفية وآثارها في ضمان الأمن التعاقدي`
  },
  {
    id: 'finances-administrateurs-2e-grade-droit-prive-2015', s: 'finance', org: FIN, date: '2015-11-22', dur: [3, 4], coef: [2, 4],
    t: ADM2, sp: GEN_DROIT,
    body: R`
@ar
# اختبار كتابي عام
يتعلق بمختلف المظاهر الاقتصادية أو الاجتماعية. ${CHOIX_AR}
1. الجهوية المتقدمة بالمغرب: الرهانات والآفاق.
2. في ظل تنامي السلوكات اللاحضارية بالمغرب، كيف يمكن محاربة هذه الظاهرة؟
# اختبار كتابي خاص: القانون الخاص
${CHOIX_AR}
1. دور التقادم، كأداة قانونية، في اكتساب الحقوق وانقضاء الالتزامات.
2. حجز وبيع الأصل التجاري بين مدونة التجارة والمسطرة المدنية.
@fr
# Épreuve générale
${CHOIX_FR}
1. La régionalisation avancée au Maroc : enjeux et perspectives.
2. Face à la montée de l’incivisme au Maroc, comment lutter contre ce phénomène ?
# Épreuve spécialisée : droit privé
${CHOIX_FR}
1. Le rôle de la prescription, en tant qu’outil juridique, dans l’acquisition des droits et l’extinction des obligations.
2. Saisie et vente du fonds de commerce entre le code du commerce et la procédure civile.`
  },
  {
    id: 'finances-administrateurs-2e-grade-droit-prive-novembre-2014', s: 'finance', org: FIN, date: '2014-11-09', dur: [3, 4], coef: [2, 4],
    t: ADM2, sp: GEN_DROIT,
    body: R`
@ar
# اختبار كتابي عام
يتعلق بمختلف المظاهر الاقتصادية أو الاجتماعية. ${CHOIX_AR}
1. بحكم موقعه الجغرافي وروابطه التاريخية بالقارة الإفريقية، كيف يمكن للمغرب في نظركم أن يعزز مكانته السياسية والاقتصادية والثقافية مع بلدان هذه القارة؟
2. يكتسي دور المرأة أهمية بالغة في بناء المجتمع. كيف تقيمون عمل المرأة المغربية ومساهمتها في مختلف الميادين؟ وما هي في نظركم الإكراهات التي تعترضها؟
# اختبار كتابي خاص: القانون الخاص
${CHOIX_AR}
1. الوسائل البديلة لتسوية المنازعات
2. الأمن القانوني كآلية لاستقرار العلاقات القانونية وتحقيق السلم داخل المجتمع
@fr
# Épreuve générale
${CHOIX_FR}
1. Eu égard à sa situation géographique et à ses liens historiques avec le continent africain, comment le Maroc peut-il, à votre avis, consolider sa position politique, économique et culturelle avec les pays de ce continent ?
2. La femme joue un rôle capital dans la société. Comment appréciez-vous le travail de la femme marocaine et sa participation dans différents domaines ? Et quelles sont, à votre avis, les contraintes auxquelles elle se heurte ?
# Épreuve spécialisée : droit privé
${CHOIX_FR}
1. Les voies alternatives de résolution du contentieux
2. La sécurité juridique comme mécanisme de stabilité des relations juridiques et de paix au sein de la société`
  },
  {
    id: 'finances-administrateurs-2e-grade-economie-fevrier-2014', s: 'finance', org: FIN, date: '2014-02-09', dur: [3, 4], coef: [2, 4],
    t: ADM2, sp: GEN_ECO,
    body: R`
@ar
# اختبار كتابي عام
يتعلق بمختلف المظاهر الاقتصادية أو الاجتماعية. ${CHOIX_AR}
1. تعتبر الإدارة الإلكترونية وسيلة من وسائل التدبير الحديث. كيف يمكن أن تساهم هذه الوسيلة في تطوير أداء الإدارة المغربية وتحسين علاقتها مع المواطن؟
2. دور المجتمع المدني في التنمية الاقتصادية والاجتماعية.
# اختبار كتابي خاص: العلوم الاقتصادية
${CHOIX_AR}
1. يعتبر تحسين مناخ الأعمال شرطا ضروريا لتقوية تنافسية الاقتصاد المغربي. ما هي في رأيكم التدابير اللازم اتخاذها لتحقيق هذا الهدف؟
2. يعتبر عجز المالية العامة من الخصائص البنيوية للاقتصاد المغربي. ما هي في رأيكم التدابير التي يمكن اتخاذها للتحكم في آثار هذا العجز؟
@fr
# Épreuve générale
${CHOIX_FR}
1. L’administration électronique constitue un moyen moderne de gestion. Comment peut-elle contribuer à l’amélioration du fonctionnement de l’administration marocaine et de sa relation avec le citoyen ?
2. Le rôle de la société civile dans le développement économique et social.
# Épreuve spécialisée : sciences économiques
${CHOIX_FR}
1. L’amélioration du climat des affaires constitue une condition indispensable pour renforcer la compétitivité de l’économie marocaine. Quelles sont, à votre avis, les mesures à prendre pour atteindre cet objectif ?
2. Le déficit des finances publiques constitue une caractéristique structurelle de l’économie marocaine. Quelles sont, à votre avis, les mesures à adopter pour maîtriser l’impact de ce déficit ?`
  },
  {
    id: 'finances-administrateurs-2e-grade-economie-2012', s: 'finance', org: FIN, date: '2012-10-21', dur: [3, 4], coef: [2, 4],
    t: ADM2, sp: GEN_ECO,
    body: R`
@ar
# اختبار كتابي عام
يتعلق بمختلف المظاهر الاقتصادية أو الاجتماعية. ${CHOIX_AR}
1. يحتل المغرب أحد المراكز الأولى في مجال حوادث السير في العالم رغم اتخاذ عدد من الإجراءات التحسيسية والزجرية من طرف السلطات العمومية. ما هي الانعكاسات الاقتصادية والاجتماعية لهذه الظاهرة وما هي الآليات الكفيلة للحد منها؟
2. تعد الشفافية من بين المظاهر الأساسية للديمقراطية والحكامة الجيدة. ما هي الآليات التي ينبغي على الإدارة العمومية المغربية اتخاذها من أجل تعزيز الشفافية على مستوى تدبير الشأن العام؟
# اختبار كتابي خاص: العلوم الاقتصادية
${CHOIX_AR}
1. هل يمكن في نظركم اعتبار الطاقات المتجددة حلا لتبعية المغرب في مجال الطاقة؟
2. تشكل المديونية العامة إحدى وسائل تمويل النفقات العمومية وإحدى أهم تحملات الميزانية. ما هي في نظركم آثار المديونية العمومية على الاقتصاد المغربي؟
@fr
# Épreuve générale
${CHOIX_FR}
1. Le Maroc occupe une des premières places au niveau des accidents de la circulation et ce, malgré les mesures de sensibilisation et de répression prises par les pouvoirs publics. Quels sont les impacts économiques et sociaux de ce phénomène et quels mécanismes pourraient être mis en place pour limiter les effets de ce fléau ?
2. La transparence constitue un des aspects fondamentaux de la démocratie et de la bonne gouvernance. Quels sont les mécanismes qui devraient être mis en place par l’administration publique marocaine pour consolider la transparence dans la gestion de la chose publique ?
# Épreuve spécialisée : sciences économiques
${CHOIX_FR}
1. Les énergies renouvelables sont-elles, à votre avis, la solution à la dépendance énergétique du Maroc ?
2. L’endettement public constitue un des moyens de financement de la dépense publique et une des charges budgétaires les plus importantes au Maroc. Quels sont, à votre avis, les effets de l’endettement public sur l’économie marocaine ?`
  },

  // ---- المعهد الملكي للإدارة الترابية ----
  {
    id: 'institut-royal-administration-territoriale-2023', s: 'interior', org: INT, date: '2023-02-26',
    t: IRAT, sp: ['ورقة بالعربية', 'Sujet en arabe'],
    body: R`
@ar
أجب على أحد الموضوعين التاليين:
## الموضوع الاختياري الأول
تحتل المسألة الاجتماعية مكانة أساسية في التوجه الجديد للتدبير العمومي، حيث دشن المغرب انطلاق جيل جديد من السياسات الاجتماعية التي تنبني على التشخيص الترابي الذي يجعل التدخلات العمومية أكثر قدرة على الاستهداف الجيد، وإشراك مختلف الفاعلين في خلق مشاريع للتنمية الاجتماعية.
حلل وناقش.
## الموضوع الاختياري الثاني
تعتبر استراتيجية النهوض بالاستثمار التي انخرط فيها المغرب ركيزة أساسية في المسار التنموي لبلادنا، علما أن من بين أهدافها تقليص الفوارق بين الأقاليم والعمالات في جلب الاستثمارات، وتوجيه الاستثمار نحو القطاعات الإنتاجية ذات القيمة المضافة العالية، مع الرفع من مساهمة الاستثمار الخاص الوطني، وتحسين مناخ الأعمال، وخلق فرص الشغل القار، وتعزيز جاذبية المملكة وجعلها قطبا قاريا ودوليا في مجال الاستثمارات الأجنبية المباشرة...
حلل وناقش.`
  },
  {
    id: 'institut-royal-administration-territoriale-2021', s: 'interior', org: INT, date: '2021-03-21', dur: [3, 3],
    t: IRAT, sp: ['ورقة بالعربية وورقة بالفرنسية', 'Sujet en arabe et sujet en français'],
    body: R`
@ar
# الورقة العربية
أجب على أحد الموضوعين التاليين:
## الموضوع الاختياري الأول
إن تحقيق الحكامة الترابية الجيدة في ظل الجهوية المتقدمة يتطلب استحضار وتفعيل مجموعة من الآليات والأدوات اللازمة لمواكبة ومساندة الجهة لبلوغ مرامي التدبير الجيد لشؤونها وممارسة الاختصاصات الموكولة إليها بكل فعالية واحترافية. فالركيزة الأساسية الأولى التي تقوم عليها الحكامة الجيدة للإدارات الترابية الجهوية هي أجرأة أسسها من أجل تحسين أداء الفاعلين المنتخبين والمستخدمين على المستوى الجهوي بشكل يتماشى مع طموحات واحتياجات المواطنين ومتطلبات التنمية الترابية.
في أفق الاستحقاقات الانتخابية التي ستعرفها بلادنا سنة 2021 لتجديد كافة المؤسسات الترابية المنتخبة، كيف يمكن في نظرك بلوغ أهداف هذه الحكامة؟
## الموضوع الاختياري الثاني
يرتبط الحق في الولوج إلى المعلومة بتكريس مفهوم الإدارة المواطنة في تجلياتها المتعددة.
كيف يمكن أن يساهم تعزيز الحق في الولوج إلى المعلومة في انفتاح الإدارة وفعالياتها؟
@fr
# Le sujet en français
Répondez, au choix, à l’un des sujets suivants :
## Sujet 1
Doit-on attendre de l’Etat qu’il protège le citoyen de tous les risques ?
Traitez ce sujet en évoquant le rôle des autres acteurs et forces vives de la société dans la protection contre les risques.
## Sujet 2
La relance économique post Covid-19 au Maroc : quelles contraintes, quels défis et quelles perspectives ?`
  },
  {
    id: 'institut-royal-administration-territoriale-2020', s: 'interior', org: INT, date: '2020-07-19', dur: [3, 3],
    t: IRAT, sp: ['ورقة بالعربية وورقة بالفرنسية', 'Sujet en arabe et sujet en français'],
    body: R`
@ar
# الورقة العربية
أجب على أحد الموضوعين التاليين:
## الموضوع الاختياري الأول
خلقت إعادة النظر في نموذجنا التنموي لمواكبة التطورات التي تعرفها المملكة المغربية دينامية جديدة انخرطت فيها جميع القوى الحية ببلادنا، وهي دينامية إيجابية في حد ذاتها وحبلى بالآمال. كما أنها أظهرت أن المغاربة مقتنعون بأن بمقدور بلادهم تحقيق مستوى عال من التنمية، خاصة وأن المغرب بلد يمتلك العديد من المؤهلات ويمكنه أن يتطلع إلى الطموح التنموي.
ما هي في تقديرك الخيارات الكبرى التي يمكن على أساسها بناء نموذج تنموي جديد يعتمد على المقاربة الترابية؟
## الموضوع الاختياري الثاني
دور الإدارة الإلكترونية في إطار سياسة تبسيط المساطر الإدارية.
@fr
# Le sujet en français
Répondez, au choix, à l’un des sujets suivants :
## Sujet 1
La pandémie du Covid-19 a eu des effets ravageurs sur tous les domaines de la vie et n’a épargné aucun endroit au Monde, même si l’impact de l’épidémie et la riposte à la crise diffère d’un pays à l’autre. Le Maroc ne fait pas l’exception, plusieurs secteurs ont été fragilisés et les vulnérabilités accentuées.
A la lumière de ce qui précède et compte tenu de votre suivi de la crise sanitaire, appréciez l’état de la gestion de cette pandémie et des mesures prises pour en atténuer les effets, en articulant votre analyse et argumentaire autour des axes suivants :
1. Les instruments juridiques et réglementaires au moyen desquels le gouvernement a instauré l’état d’urgence sanitaire et la gestion des phases de restriction et d’allègement ;
2. Le rôle du Ministère de l’Intérieur et de ses démembrements territoriaux dans la mise en œuvre de ces mesures de confinement et de déconfinement ;
3. Les mesures prises par le gouvernement, sur le plan du pilotage central et territorial, communicationnel, sanitaire et sécuritaire et socio-économique pour lutter contre les effets pervers de cette pandémie.
## Sujet 2
Face à l’accroissement de la criminalité sous toutes ses formes et à la persistance de la menace terroriste, comment, à votre avis, peut-on concilier les impératifs de la sécurité et de l’ordre public avec les exigences des droits de l’Homme ?`
  },
  {
    id: 'institut-royal-administration-territoriale-2019', s: 'interior', org: INT, date: '2019-04-28', dur: 3,
    t: IRAT, sp: ['ورقة بالعربية', 'Sujet en arabe'],
    body: R`
@ar
أجب على أحد الموضوعين التاليين:
## الموضوع الاختياري الأول
رغم جهودها الحثيثة وما راكمته من مكتسبات في شتى المجالات، خاصة من أجل إرساء أسس الجهوية المتقدمة ومحاربة الهشاشة والنهوض بالحقوق الاقتصادية والاجتماعية، ما زالت بلادنا في حاجة إلى تعبئة كافة المؤهلات والإمكانيات المتوفرة ومباشرة المزيد من الإصلاحات الهيكلية وتنفيذ استراتيجيات طموحة من خلال اعتماد نموذج تنموي جديد وفق مقاربة تشاركية، باعتباره السبيل الأمثل لمواجهة الإكراهات والتحديات وتحقيق التنمية المستدامة المنشودة.
حلل وناقش.
## الموضوع الاختياري الثاني
يقصد باللاتمركز الإداري عدم تركيز السلطة وتوزيعها بين البنيات والمستويات الإدارية المختلفة في التنظيم الإداري على مستوى الدولة.
وتتمثل مهمتها في:
1. نقل اختصاصات الإدارة المركزية إلى الإدارات البعيدة عنها جغرافيا للقيام بمهام معينة عهدت إليها؛
2. تخويل المصالح الجهوية والإقليمية صلاحيات اتخاذ القرارات.
إلى أي حد يمكن للاتمركز الإداري أن يكون رافعة لورش الجهوية المتقدمة؟`
  },
  {
    id: 'institut-royal-administration-territoriale-2018', s: 'interior', org: INT, date: '2018-06-24', dur: 3,
    t: IRAT, sp: ['ورقة بالعربية', 'Sujet en arabe'],
    body: R`
@ar
أجب على أحد الموضوعين التاليين:
## الموضوع الاختياري الأول
رغم الإكراهات والتحديات، تعمل بلادنا بثبات على إعطاء دفعة قوية للتنمية الجهوية باعتبارها رافدا أساسيا من روافد التنمية الوطنية المستدامة، وخاصة من خلال ترسيخ الديموقراطية المحلية وسياسة القرب، وتدعيم المقاربة التشاركية والحكامة الجيدة في تدبير الشؤون المحلية.
حلل وناقش.
## الموضوع الاختياري الثاني
الحكامة الجيدة وعلاقتها بمبدأ ربط المسؤولية بالمحاسبة.`
  },

  // ---- العدل ----
  {
    id: 'justice-delegues-judiciaires-3e-grade-droit-2019', s: 'justice', org: JUS, date: '2019-02-24', dur: 3, coef: 4,
    t: ['منتدبون قضائيون من الدرجة الثالثة', 'Délégués judiciaires de 3e grade'], sp: ['العلوم القانونية أو الشريعة', 'Sciences juridiques ou charia'],
    body: R`
@ar
المادة الثانية: اختبار في العلوم القانونية أو الشريعة.
تخصص: العلوم القانونية أو الشريعة (الشريعة أو الشريعة والقانون).
أجب على أحد الأسئلة التالية:
1. مسطرة كفالة الأطفال المهملين وأهم الإشكاليات المرتبطة بها.
2. التنفيذ على أشخاص القانون العام عن طريق مسطرة حجز ما للمدين لدى الغير.
3. تنازع الاختصاص بين المحاكم الإدارية والمحاكم التجارية.`
  },
  {
    id: 'justice-redacteurs-judiciaires-4e-grade-sujet-general-2017', s: 'justice', org: JUSL, date: '2017-01-15', dur: 2, coef: 2,
    t: RED4, sp: ['المادة الأولى: موضوع عام', 'Première épreuve : sujet général'],
    body: R`
@ar
المادة الأولى: موضوع عام يحرر وجوبا باللغة العربية.
ورد في الخطاب الملكي السامي بمناسبة الذكرى الرابعة عشرة لعيد العرش المجيد:
> «... ومهما تكن أهمية هذا الإصلاح، وما عبأنا له من نصوص تنظيمية، وآليات فعالة، فسيظل "الضمير المسؤول" للفاعلين فيه، هو المحك الحقيقي لإصلاحه...»
تحدث عن "الضمير المسؤول" ودوره في إصلاح منظومة العدالة.`
  },
  {
    id: 'justice-redacteurs-judiciaires-4e-grade-droit-2017', s: 'justice', org: JUSL, date: '2017-01-08', dur: 3, coef: 4,
    t: RED4, sp: ['المادة الثانية: مجال التخصص', 'Deuxième épreuve : spécialité'],
    body: R`
@ar
المادة الثانية: اختبار في مجال التخصصات المطلوبة.
أجب عن أحد السؤالين التاليين باختيارك:
1. الالتزام عن الغير القاصر.
2. تحدث عن الحماية القانونية للمرأة والطفل بين مدونة الأسرة والاتفاقيات الدولية التي صادقت عليها المملكة المغربية.`
  },

  // ---- المدرسة الوطنية العليا للإدارة ----
  {
    id: 'ensa-administration-dissertation-2020', s: 'public', org: ENSA, date: '2020-12-19', dur: 4,
    t: ['ولوج سلك التكوين الأساسي', 'Accès au cycle de formation initiale'], sp: ['الاختبار الأول: تحليل موضوع عام', 'Épreuve 1 : dissertation sur un sujet d’ordre général'],
    body: R`
@ar
أعادت الأزمات العالمية الأخيرة طرح النقاش حول دور الدولة. ما هي في نظركم عناصر هذا النقاش؟
تذكير هام: يمكن للمترشح، حسب اختياره، أن يحرر هذا الاختبار باللغة العربية أو الفرنسية، علما أنه يتعين تحرير الاختبار الثاني بلغة مخالفة.
@fr
Les crises mondiales récentes ont relancé le débat sur le rôle de l’Etat. Quels sont d’après vous les termes de ce débat ?
Rappel important : Les candidats peuvent rédiger cette épreuve en langue arabe ou en langue française (selon leur choix), sachant que la deuxième épreuve doit être rédigée en langue différente.`
  },

  // ---- الصحة والحماية الاجتماعية ----
  {
    id: 'sante-administrateurs-3e-grade-premiere-epreuve-janvier-2024', s: 'health', org: SAN, date: '2024-01-28', dur: 3, coef: 2,
    t: ADM3, sp: ['الاختبار الأول', 'Première épreuve'],
    body: R`
@ar
${CONSIGNE}
## الموضوع الأول
في السنوات الأخيرة، شكل تثمين الرأسمال البشري عنصرا حاسما في السياسة الصحية المغربية بهدف تجاوز النقص الحاصل في الموارد البشرية الصحية.
تحدث أكثر عن الموضوع.
## الموضوع الثاني
رقمنة النظام الصحي المغربي: نحو تحول عميق للمنظومة الصحية. ما هي أبعاد هذا التطور؟
@fr
## Sujet 1
Au cours de ces dernières années, la valorisation du capital humain revêt une importance décisive dans la politique de santé au Maroc, et ce pour surmonter la pénurie existante en matière des ressources humaines dans le secteur de santé.
Développez plus.
## Sujet 2
La digitalisation du système de santé marocain : vers une transformation en profondeur du système de santé. Quelles sont les dimensions de cette évolution ?`
  },
  {
    id: 'sante-administrateurs-3e-grade-droit-janvier-2024', s: 'health', org: SAN, date: '2024-01-28', dur: 3, coef: 3,
    t: ADM3, sp: ['الاختبار الثاني: العلوم القانونية', 'Deuxième épreuve : sciences juridiques'],
    body: R`
@ar
${CONSIGNE}
## الموضوع الأول
في إطار التدبير الإداري، يعتمد نشاط الإدارة على مجموعة من الوسائل، تحدث عن هذه الوسائل.
## الموضوع الثاني
شهد القطاع الصحي مجموعة من المستجدات التشريعية، خاصة على المستوى التنظيمي، أبرز الجانب التنظيمي من هذه القوانين والقوانين ذات الصلة.
@fr
## Sujet 1
Dans le cadre de la gestion administrative : L’action administrative est basée sur plusieurs moyens, parlez de ces moyens.
## Sujet 2
Le secteur de la santé a connu plusieurs nouveautés législatives, principalement sur le plan organisationnel.
Préciser ces principales lois, ainsi que les lois pertinentes.`
  },
  {
    id: 'sante-administrateurs-3e-grade-economie-gestion-janvier-2024', s: 'health', org: SAN, date: '2024-01-28', dur: 3, coef: 3,
    t: ADM3, sp: ['الاختبار الثاني: علوم الاقتصاد والتدبير', 'Deuxième épreuve : sciences économiques et gestion'],
    body: R`
@ar
${CONSIGNE}
## الموضوع الأول
يتطلب البلوغ لحكامة جيدة اعتماد التدبير الميزانياتي المرتكز حول النتائج. منهجية ترتكز على الانتقال من مقاربة مبنية على الوسائل إلى مقاربة مبنية على النتائج.
تحدث عن هذه الآلية وعن تأثيرها على الإدارة العمومية.
## الموضوع الثاني
ما هو تأثير الانتقال الرقمي في ترشيد نفقات قطاع الصحة وكيف يعزز ذلك نهوض هذا القطاع؟
@fr
## Sujet 1
Une bonne gouvernance des finances publiques suppose la mise en place d’une gestion budgétaire axée sur les résultats. Une logique qui se fond sur une migration d’une approche de moyens vers une approche de résultats.
Parlez de cette nouvelle pratique et son impact sur l’administration publique.
## Sujet 2
Quelles sont les répercussions de la digitalisation sur l’efficacité des dépenses du secteur de la santé et de quelle manière elle favorise leur amélioration et leur évolution ?`
  },
  {
    id: 'sante-administrateurs-3e-grade-langues-communication-janvier-2024', s: 'health', org: SAN, date: '2024-01-28', dur: 3, coef: 3,
    t: ADM3, sp: ['الاختبار الثاني: اللغات والتواصل', 'Deuxième épreuve : langues et communication'],
    body: R`
@ar
${CONSIGNE}
## الموضوع الأول
يكمن دور التواصل في البحث عن التدابير اللازمة لتحسين الأداء بالمؤسسة العمومية وصورتها، وتعزيز قيمة الموظفين من أجل خلق شعور بالانتماء. تحدث عن دور التواصل في الرفع من المردودية بالمؤسسات العمومية؟
## الموضوع الثاني
في خضم تعدد المناهج الحديثة في سبيل تحقيق الإدارة الناجحة للمؤسسات المجتمعية بما فيها المنظومة الصحية، اتخذت المؤسسات لنفسها الأسلوب المناسب حتى تحقق أهدافها المنشودة. وقد اتخذ التواصل الفعال النهج الأبرز والأنجح لتحقيق نجاح المؤسسات الصحية للوصول إلى أهدافها وبأعلى مستويات جودة الخدمات الصحية المقدمة. تحدث عن دور التواصل المؤسساتي الفعال داخل المؤسسة الصحية العمومية.
@fr
## Sujet 1
Le rôle de la communication est de rechercher dans l’existant les pratiques et mesures qui améliorent la performance globale de l’établissement public, son image, et valorisent le personnel afin de fédérer et créer un sentiment d’appartenance. Montrez comment la communication peut-elle être un levier important pour la performance globale de l’établissement public ?
! طرف الصورة المتوفرة لدينا مقطوع: أكملنا أواخر ثلاث كلمات في النص العربي للموضوع الثاني، ولم ننقل صيغته الفرنسية لأنها غير كاملة.||Le bord de la photo dont nous disposons est coupé : nous avons complété la fin de trois mots dans le texte arabe du sujet 2 et n’avons pas repris sa version française, incomplète.`
  },
  {
    id: 'sante-oriental-administrateurs-3e-grade-economie-gestion-novembre-2023', s: 'health', org: [SAN[0] + ' (جهة الشرق)', SAN[1] + ' (région de l’Oriental)'], date: '2023-11-19', dur: 3, coef: 2,
    t: ADM3, sp: ['الاختبار الأول: الاقتصاد والتدبير والبيئة', 'Première épreuve : économie, gestion et environnement'],
    body: R`
@ar
أجب عن أحد المواضيع التالية في حدود أربع صفحات (ورقة مزدوجة واحدة) باللغة الفرنسية أو العربية.
## الموضوع الأول
ترأس صاحب الجلالة الملك محمد السادس نصره الله، يومه 28 أكتوبر 2023، حفل توقيع اتفاقية متعلقة بإحداث برنامج الوحدات الطبية المتنقلة والمتصلة لفائدة العالم القروي. في رأيك، كيف يمكن لهذا البرنامج أن يساهم في تقليص الفوارق بين المناطق الحضرية والمناطق القروية في ما يتعلق بالولوج إلى الخدمات الصحية؟
## الموضوع الثاني
الانتقال نحو اقتصاد رقمي، يحترم التوازنات الإيكولوجية ويفتح فرص خلق الثروة والشغل المستدام، يعد الهدف الأمثل للمقاربات الإستراتيجية الجديدة للتنمية المستدامة، كيف تموقعون تجربة المغرب في هذا المجال وما هي التحديات التي يواجهها؟
@fr
Spécialité : Economie / Gestion / Modélisation et gestion de l’environnement.
## Sujet 1
Le 28 octobre 2023, Sa Majesté le Roi Mohammed VI, que Dieu L’assiste, a présidé la cérémonie de signature d’une convention relative au déploiement d’un programme d’unités médicales mobiles connectées en faveur du monde rural. À votre avis, comment le programme en question pourra-t-il contribuer à réduire les disparités, en matière d’accès aux soins, entre les zones urbaines et les zones rurales ?
## Sujet 2
La transition vers une économie verte respectueuse des équilibres écologiques et susceptible d’ouvrir de nouvelles opportunités de création de richesses et d’emplois durables, s’inscrit désormais comme un objectif majeur des nouvelles approches stratégiques du développement durable. Comment positionnez-vous l’expérience du Maroc dans ce domaine et quels sont les enjeux qu’il affronte ?
! في الموضوع الثاني كتبت الورقة «اقتصاد رقمي» بالعربية و«économie verte» (اقتصاد أخضر) بالفرنسية، ونقلنا النصين كما هما.||Dans le sujet 2, la feuille parle d’« économie numérique » en arabe et d’« économie verte » en français : nous avons gardé les deux textes tels quels.`
  },
  {
    id: 'sante-administrateurs-3e-grade-premiere-epreuve-juillet-2023', s: 'health', org: SAN, date: '2023-07-23',
    t: ADM3, sp: ['الاختبار الكتابي الأول', 'Première épreuve écrite'],
    body: R`
@ar
${CONSIGNE}
## الموضوع الأول
> «... فإن المملكة المغربية تدعم جميع المبادرات البناءة المتعددة الأطراف، وكذا العمل المشترك على المستوى القاري في هذا الميدان. حيث تكرس كل الجهود من أجل بناء نموذج صحي إفريقي متكامل، وتنخرط في بلورة الأسس الكفيلة ببناء منظومة صحية متماسكة على مستوى قارتنا، تعتمد البحث والتطوير مع كل الشركاء، وتسعى إلى توفير الإمكانات المادية والبشرية، وذلك من خلال برامج وسياسات استباقية...»
مقتطف من رسالة صاحب الجلالة الملك محمد السادس نصره الله إلى المشاركين في المناظرة الإفريقية الأولى للحد من المخاطر الصحية.
حلل مضامين هذا المقتطف.
## الموضوع الثاني
في ظل الإكراهات المرتبطة بالاستدامة الميزانياتية لمرافق الدولة العمومية، تحدث عن الأنماط التدبيرية الممكن اعتمادها في سبيل تعزيز الكفاءة المالية لهذه المؤسسات وتحقيق مبادئ الحكامة الجيدة.
@fr
## Sujet 1
> « ... Le Royaume du Maroc soutient toutes les initiatives multilatérales constructives et l’action conjointe menées dans ce domaine à l’échelle du continent. Il souscrit pleinement aux efforts visant à l’élaboration d’un modèle sanitaire africain intégré sur des bases de promotion de la Recherche et Développement en collaboration avec tous les partenaires et il encourage la conception de politiques et de programmes d’anticipation permettant d’assurer en la matière les ressources humaines et matérielles requises... »
Extrait du message de Sa Majesté le Roi Mohammed VI, que Dieu L’assiste, adressé aux participants à la 1ère Conférence africaine sur la réduction des risques en santé.
Analysez le contenu de cet extrait.
## Sujet 2
Face aux contraintes liées à la viabilité budgétaire des services publics, parlez des modes de gestion possibles pour renforcer l’efficience financière de ces services et réaliser les principes de la bonne gouvernance.`
  },
  {
    id: 'sante-marrakech-safi-administrateurs-2e-grade-mars-2023', s: 'health', org: [SAN[0] + ' (جهة مراكش آسفي)', SAN[1] + ' (région Marrakech-Safi)'], date: '2023-03-26', dur: 3, coef: 3,
    t: ADM2, sp: ['اختبار كتابي', 'Épreuve écrite'],
    body: R`
@ar
أجب عن أحد المواضيع الآتية في حدود أربع صفحات باللغة العربية أو اللغة الفرنسية.
## الموضوع الأول
انسجاما مع التوجيهات الملكية السامية الداعية إلى إصلاح الإدارة، ومع مضامين التصريح الحكومي في شقه المتعلق بالإدارة والرفع من جودة خدماتها، صادق مجلس الحكومة، يوم الخميس 09 فبراير 2023، على مشروع المرسوم رقم 2.22.81 يتعلق بتفويض السلطة والإمضاء.
حسب رأيك: ما هي العناصر الأساسية التي يقوم عليها هذا المشروع؟ وما هي الآليات المعتمدة لتنزيله؟
## الموضوع الثاني
يعتمد نجاح مشروع تعميم الحماية الاجتماعية على إنشاء إطار حكامة من أجل ضمان تكامل وتناسق الإجراءات المتخذة. وفي هذا الصدد، أعلن القانون الإطار المتعلق بالحماية الاجتماعية في عنوانه 3 (المادة 16) عن إنشاء آلية للقيادة تسهر بصفة خاصة على تتبع تنفيذ هذا الإصلاح؛
تحدث عن العناصر الأساسية التي تشكل هذه الآلية القيادية والمهام الموكلة إليها في إطار تعميم الحماية الاجتماعية.
## الموضوع الثالث
تعتبر منظمة الصحة العالمية، أن تمويل الصحة يعد ركيزة من الركائز الستة التي يقوم عليها قطاع الصحة.
حلل المقاربات التي يقوم عليها تمويل منظومة الصحة بالمغرب.
@fr
## Sujet 1
Conformément aux Hautes directives Royales de mise en œuvre de la Charte Nationale de la déconcentration administrative et de la réforme de l’administration, et au programme gouvernemental dans ses axes relatifs à la promotion et à l’amélioration de l’efficacité et la qualité des services administratifs, le jeudi 9 février 2023, le Conseil du gouvernement a adopté un projet de décret n° 2.12.801 sur la délégation des pouvoirs et la signature.
A votre avis : quels sont les principaux éléments sur lesquels repose ce projet ? Et quels sont les mécanismes adoptés pour sa mise en œuvre ?
## Sujet 2
La réussite du chantier de la généralisation de la protection sociale est tributaire de la mise en place d’un cadre de gouvernance permettant un pilotage et un déploiement efficace de la réforme. A ce titre, la loi-cadre relative à la protection sociale a annoncé, dans son titre 3 (article 16), la mise en place d’un mécanisme de pilotage qui veille, particulièrement, sur le suivi de sa mise en œuvre ;
Déterminez les composantes de ce mécanisme de pilotage en précisant les missions qui lui ont été attribuées dans le cadre de la généralisation de la protection sociale.
## Sujet 3
L’organisation mondiale de la santé a relevé que le financement de la santé est l’un des six piliers sur lesquels repose le secteur de la santé ;
Analysez les approches sur lesquelles repose le financement du système de santé marocain.
! رقم المرسوم مكتوب في الورقة بشكلين مختلفين بين النص العربي والنص الفرنسي، ونقلناهما كما هما.||Le numéro du décret diffère entre le texte arabe et le texte français de la feuille : nous les avons repris tels quels.`
  },
  {
    id: 'sante-administrateurs-2e-grade-droit-septembre-2022', s: 'health', org: SAN, date: '2022-09-04', dur: 3, coef: 3,
    t: ADM2, sp: ['العلوم القانونية', 'Sciences juridiques'],
    body: R`
@ar
أجب عن أحد المواضيع التالية باللغة الفرنسية أو العربية في حدود ورقة مزدوجة واحدة.
## الموضوع الأول
حسب الفقرة الأولى من الفصل 154 من الباب 12 من دستور 2011:
> "يتم تنظيم المرافق العمومية على أساس المساواة بين المواطنات والمواطنين في الولوج إليها، والإنصاف في تغطية التراب الوطني، والاستمرارية في أداء الخدمات..."
سؤال: حسب تحليلكم الشخصي، كيف استطاعت وزارة الصحة والحماية الاجتماعية، الحفاظ على الاستمرارية في تقديم الخدمات الصحية تزامنا مع جائحة كورونا؟
## الموضوع الثاني
تقوم المرافق العمومية على مبادئ أساسية من بينها: "قابلية المرفق العمومي للتعديل والتجديد والتغيير حسب التغيرات الاجتماعية والاقتصادية التي يعرفها المجتمع".
سؤال: كيف يتم تحقيق هذا المبدأ في ظل الحديث على الرقمنة والأنظمة المعلوماتية؟
## الموضوع الثالث
تعاني بلادنا في السنوات الأخيرة من ظاهرة هجرة الكفاءات الصحية.
سؤال: في نظركم، ما هي الأسباب وسبل الحد من هذه الظاهرة؟`
  },
  {
    id: 'sante-administrateurs-2e-grade-economie-gestion-septembre-2022', s: 'health', org: SAN, date: '2022-09-04', dur: 3, coef: 3,
    t: ADM2, sp: ['العلوم الاقتصادية والتدبيرية', 'Sciences économiques et de gestion'],
    body: R`
@ar
أجب عن أحد المواضيع الآتية في حدود أربع (04) صفحات باللغة العربية أو اللغة الفرنسية.
## الموضوع الأول
"أظهر وباء كوفيد 19 هشاشة المنظومة الصحية عالميا، كيف يمكن لهذه الجائحة أن تساهم في تطوير القطاع الصحي؟"
## الموضوع الثاني
"قدم النموذج التنموي الاقتصادي توصيات لعدة إشكاليات في مختلف الميادين. ما مساهمة هذا النموذج في ورش إصلاح المنظومة الصحية قصد الرقي بالخدمات المقدمة للمواطنين؟"
## الموضوع الثالث
@fr
> « Les données récentes du Haut-Commissariat au Plan soulignent que le Maroc connaît actuellement un contexte marqué par un taux d’inflation au plus haut de son niveau. »
Quelle analyse pouvez-vous présenter ?`
  },
  {
    id: 'sante-administrateurs-2e-grade-gestion-decembre-2021', s: 'health', org: SAN, date: '2021-12-05', dur: 3, coef: 3,
    t: ADM2, sp: ['التدبير / التسيير', 'Gestion / management'],
    body: R`
@ar
اختبار كتابي خاص يتعلق بمجال اختصاصات وزارة الصحة والحماية الاجتماعية أو بالتخصصات المطلوبة أو بالمهام أو الوظائف المطلوب شغلها.
أجب عن أحد المواضيع الآتية في حدود أربع صفحات باللغة العربية أو اللغة الفرنسية.
## الموضوع الأول
@fr
La pandémie covid-19 a mis à rude épreuve le système de santé marocain. À votre avis, quel est le modèle managérial adéquat à adopter pour pallier aux insuffisances du système de santé marocain ?
@ar
## الموضوع الثاني
تتولى وزارة الصحة والحماية الاجتماعية إعداد وتنفيذ السياسة الحكومية المتعلقة بصحة المواطنين، ويدخل في هذا الإطار تعميم الحماية الاجتماعية طبقا للتوجيهات الملكية السامية لصاحب الجلالة محمد السادس نصره الله.
حسب رأيك: ما هي العناصر الأساسية التي يقوم عليها هذا الورش؟ وما هي الآليات والمقومات الكفيلة بالتنزيل السليم له؟`
  },
  {
    id: 'finances-techniciens-3e-grade-sujet-general-2014', s: 'finance', org: FIN, date: '2014-12-28', dur: 2, coef: 2,
    t: ['تقنيون من الدرجة الثالثة', 'Techniciens de 3e grade'], sp: ['اختبار كتابي عام', 'Épreuve générale'],
    body: R`
@ar
اختبار كتابي عام: يتعلق بموضوع ذي طابع عام.
اكتبوا حسب اختياركم باللغة العربية أو الفرنسية، في أحد الموضوعين التاليين:
1. تحتل ظاهرة الشبكات الاجتماعية مكانة راجحة في حياتنا اليومية، حيث أصبحت تشكل أداة هامة للتواصل والتغيير. ما هي في رأيكم الآثار الاجتماعية والاقتصادية لهذه الظاهرة؟
2. انخرط المغرب خلال السنوات الأخيرة في سياسة طموحة للأوراش الكبرى والمهيكلة. ما هي في رأيكم الآثار المتوقعة لهذه السياسة على النمو الاقتصادي والاجتماعي للبلاد؟
@fr
Traiter selon votre choix, en arabe ou en français, l’un des sujets suivants :
1. Le phénomène des réseaux sociaux occupe aujourd’hui une place prépondérante dans notre vie quotidienne. Ces réseaux constituent un outil majeur de communication et de changement. Quel est à votre avis l’impact socio-économique de ce phénomène ?
2. Le Maroc a entrepris ces dernières années une politique ambitieuse de grands chantiers structurants. Quel est à votre avis l’impact de cette politique sur le développement socio-économique du pays ?`
  },
  {
    id: 'finances-techniciens-3e-grade-gestion-comptabilite-2014', s: 'finance', org: FIN, date: '2014-12-28', dur: 3, coef: 4,
    t: ['تقنيون من الدرجة الثالثة', 'Techniciens de 3e grade'], sp: ['تدبير المقاولات والمحاسبة والمالية', 'Gestion, comptabilité, finance et fiscalité'],
    body: R`
@fr
Épreuve n° 2. Spécialité : gestion d’entreprise ; gestion comptable ; finance - fiscalité et techniques comptables.
Répondre aux questions ci-après en précisant le numéro de la question et la lettre correspondante à la réponse de votre choix (exemple : Question 80, Réponse b).
1. A quel principe correspond cette affirmation : « il faut comptabiliser les opérations dès la réception des factures » :
a) Principe de prudence
b) Principe des droits constatés
c) Principe d’indépendance des exercices
2. Les documents de synthèse sont :
a) La balance et le livre-journal
b) Le bilan et le compte de produits et de charges
c) Le Grand livre et les comptes de produits et de charges
3. Parmi ces éléments, lequel ne rentre pas dans le calcul du fonds de roulement :
a) Capitaux propres
b) Dettes à court terme
c) Immobilisations corporelles
4. Cocher la ou les charge(s) non déductible(s), en matière de TVA, pour l’entreprise :
a) Les frais de transport
b) Les frais d’emballages non récupérables
c) Les acquisitions des locaux non liés à l’exploitation
5. Le compte bancaire de l’entreprise apparait s’il est à découvert :
a) A la trésorerie actif
b) A la trésorerie passif
c) Au financement permanent
6. Report à nouveau débiteur signifie :
a) Des bénéfices reportés dans l’attente d’une décision définitive de distribution ou de mise en réserve
b) Des bénéfices distribués sous forme de dividendes
c) Des pertes des exercices antérieurs reportés dans l’attente de bénéfices pour les compenser
7. Parmi les termes ci-dessous, lequel ne figure pas parmi les principes fondamentaux de la comptabilité tels que définis par le CGNC (Code Général de Normalisation Comptable) :
a) Coût historique
b) Importance significative
c) Régularité
8. Parmi les comptes de régularisation suivants, lequel est-il retracé au passif du bilan :
a) Produits constatés d’avance
b) Charges constatées d’avance
c) Charges à répartir sur plusieurs exercices
9. La comptabilité analytique permet de :
a) Déterminer l’assiette fiscale
b) Produire des preuves entre commerçants en justice
c) Localiser les zones de performance et de non performance au sein d’une entreprise
10. Les immobilisations sont-elles évaluées au bilan à :
a) Leur valeur résiduelle
b) L’amortissement
c) Leur valeur d’origine
11. Quelle distinction éventuelle pourrait-on faire entre les provisions et les amortissements :
a) Il n’y a pas de différences puisqu’il s’agit de deux appellations de la même notion
b) Les provisions correspondent à des pertes potentielles ou prévisibles alors que les amortissements traduisent des dépréciations effectives
c) Les amortissements concernent uniquement les immobilisations alors que les provisions concernent uniquement les stocks
12. Le(s)quel(s) de ces éléments ne fait (font) pas partie de l’actif du bilan :
a) Les stocks
b) Les capitaux propres
c) Les immobilisations
13. Le Conseil Economique et Social et Environnemental est un organe :
a) Exécutif
b) Législatif
c) Consultatif
14. La balance commerciale est :
a) Le compte statistique qui retrace l’ensemble des échanges de marchandises entre un pays et le reste du monde
b) La différence entre les importations et les exportations
c) Le compte statistique qui retrace l’ensemble des relations économiques effectuées durant une année entre un pays et le reste du monde
15. Bank Al-Maghrib utilise un taux :
a) Protecteur
b) Directeur
c) Conducteur
16. L’endossement d’un effet de commerce permet de :
a) Vendre l’effet à sa banque avant la date de l’échéance
b) Transférer la propriété de l’effet d’une personne à une autre
c) Encaisser à sa date d’échéance moyennant rémunération
17. Le système de retraite de la Caisse Marocaine des Retraites est un système de :
a) Répartition
b) Capitalisation
c) Mixte
18. Qu’est ce que l’inflation ?
a) Une augmentation du PIB
b) Une baisse du coût des intrants
c) Une hausse généralisée des prix
19. Tayssir est un programme :
a) D’aide à la création d’entreprise
b) D’aide à la scolarisation en milieu rural
c) D’aide à l’exportation
20. La trésorerie passive contient :
a) Les emprunts obligataires
b) Les titres et valeurs de placement
c) Les crédits d’escompte
21. L’approche genre est :
a) Une approche permettant de dégager le taux d’inflation dans un pays donné
b) Une approche utilisée par les comptables d’entreprises pour calculer les prélèvements sur salaires
c) Une approche qui analyse les relations entre les sexes (hommes et femmes) avec pour objet d’identifier les écarts et les inégalités dans les relations entre eux dans le cadre d’une analyse socio-économique
22. Au Maroc, « Emergence » est :
a) Un programme de protection de l’environnement
b) Une stratégie de soutien social
c) Un plan de développement industriel
23. Le contrat de crédit-bail :
a) Est un contrat de vente à crédit
b) Est un simple contrat de location
c) Est un contrat de location avec la possibilité pour le locataire d’acquérir le bien loué
24. Une modification des statuts d’une société anonyme doit être faite :
a) En assemblée générale ordinaire
b) En assemblée générale extraordinaire
c) Par le conseil d’administration
25. La croissance économique est mesurée par :
a) Le taux de croissance du PIB en dirhams
b) Le taux de croissance du PIB en volume
c) Le taux de croissance de la production industrielle
26. Les OPCVM (organismes de placement collectif en valeurs mobilières) sont :
a) Des sociétés d’investissement
b) Des fonds communs de placement (FCP)
c) Des sociétés d’investissement à capital variable (SICAV) et des fonds communs de placement
27. Quelles sont les ressources gérées par l’Etat pour le compte des collectivités territoriales :
a) T.V.A, fonds de concours
b) Taxe professionnelle, taxe d’habitation et taxe sur les services communaux
c) Part dans le produit T.V.A, IS et IR
28. Quelles sont les ressources que l’Etat transfère aux collectivités territoriales :
a) Taxe professionnelle, Taxe d’habitation
b) TVA + part IS, IR, fonds de concours
c) Taxe sur les services communaux
29. L’opération de recensement de la population est :
a) Une enquête de satisfaction
b) Une enquête exhaustive
c) Une enquête par sondage
30. Le résultat fiscal est :
a) Le résultat comptable
b) Le résultat comptable minoré des réintégrations fiscales et majoré des déductions fiscales
c) Le résultat comptable majoré des réintégrations fiscales et minoré des déductions fiscales
31. Dans quelle rubrique comptable sont inscrites les pertes sur créances irrécouvrables :
a) Les charges d’exploitation
b) Les charges financières
c) Les charges non courantes
32. Rôle des marchés financiers :
a) Les marchés financiers permettent la commercialisation des matières premières
b) Les marchés financiers sont l’une des sources de financement de l’économie, ils permettent aux agents économiques de se procurer des fonds pour financer leurs investissements
c) Les marchés financiers permettent aux entreprises de commercialiser leur production
33. La contribution des entreprises au Fonds de cohésion sociale sur les bénéfices nets au-delà de 100 MDH est de :
a) 1%
b) 1.5%
c) 2%
34. Lequel de ces impôts et taxes n’est pas fiscalement déductible :
a) L’impôt sur les sociétés
b) La taxe d’habitation
c) La taxe sur les services communaux
35. Laquelle de ces taxes n’est pas en vigueur au Maroc :
a) La taxe de licence
b) La taxe à l’essieu
c) La taxe sur les transactions financières
36. Le livre de paie du personnel de l’entreprise est coté, paraphé et visé par :
a) Le tribunal de première instance
b) L’inspecteur du travail
c) L’inspecteur de la Caisse Nationale de Sécurité Sociale (CNSS)
37. En droit fiscal, les documents comptables doivent-ils être conservés par le contribuable pendant :
a) 15 ans
b) 10 ans
c) 5 ans
38. Dans une économie d’endettement, les agents économiques se financent principalement par :
a) Autofinancement
b) Emission d’actions
c) Recours au crédit bancaire
39. Le chèque bancaire est un moyen de paiement :
a) A vue
b) A terme
c) Aucun des deux
40. La TVA est un impôt sur :
a) Le capital
b) La dépense
c) Le revenu`
  },
  {
    id: 'justice-ingenieurs-etat-developpement-informatique-2012', s: 'justice', l: ['fr'], org: JUSL, date: '2012-12-23', dur: 4, coef: 4,
    t: ['مهندسو الدولة من الدرجة الأولى', 'Ingénieurs d’État de 1er grade'], sp: ['التنمية المعلوماتية', 'Développement informatique'],
    body: R`
@ar
المادة الثانية: اختبار يتعلق بالتخصص أو التخصصات المطلوبة أو بالمهام أو بالوظائف المطلوب شغلها.
@fr
Option : Développement Informatique
# 1. Répondre de façon précise aux questions suivantes : (7 pts)
1.1. Procédures stockées ?
1.2. C# supporte t’il l’héritage multiple ?
1.3. A quoi sert un ViewState en Framework .NET ?
1.4. Les différentes méthodes possibles pour stocker de l’information entre deux états lors d’une navigation sur un Site Internet pour les pages ASP.NET.
1.5. De quelle classe sont dérivés tous les objets en Framework .NET ?
1.6. C’est quoi un Web Service Framework .NET ? il a quelle extension ?
1.7. Quelles sont les instructions de gestion des erreurs en Framework .NET ?
1.8. Comment trier un array dans le sens décroissant en 2 instructions ?
1.9. Quelle est la syntaxe qui permet de saisir toutes les exceptions possibles ?
1.10. Quelle est la différence entre une classe abstraite et une interface ?
1.11. Comment débugger une application ASP.NET ?
1.12. Quels sont les trois types de test que vous devriez tester dans vos tests unitaires ?
1.13. Quel est le rôle de la classe DataReader dans ADO.NET ?
1.14. Quel est le caractère de remplacement (wild card) en SQL ?
# 2. Dans un contexte de modélisation avec UML, expliquez les concepts suivants : (4 pts)
2.1. Diagramme de cas d’utilisation
2.2. Diagramme de Classe
2.3. Diagramme de séquence
2.4. Diagramme d’activité
# 3. Problème : (4 pts)
Une société de vente de voiture possède un ensemble de clients (IdClient, Nom, Prénom) dans différentes villes (IdVille, Nom), chaque client a un ensemble de commandes (IdCommande, Numéro, Date Commande) avec un groupe d’articles (IdArticle, Référence, PrixTTC).
3.1. Elaborer le diagramme de classe.
3.2. Ecrivez les ordres SQL pour répondre aux questions suivantes :
- Affichez le nom et la ville de tous les clients dont le nom comporte la lettre ‘F’.
- Affichez la liste triée par ordre alphabétique des clients dans la ville de ‘Rabat’ ayant réalisé des commandes dont le montant est supérieur à 5000 DH.
- Affichez pour chaque client le nombre des commandes entre les années 2010 et 2012.
3.3. Ecrivez en utilisant ‘Linq To SQL’ en langage C# la requête suivante :
- Affichez les articles dont le prix est supérieur à 500 Dh.
- Afficher nombre des clients par ville.
# 4. Application MVC Dot Net (Modèle Vue Contrôleur) : (5 pts)
1.1. Elaborer le schéma de Cycle de fonctionnement d’une application MVC Dot Net.
1.2. Donner une explication à ce code :
~~~
routes.MapRoute(
    "Default", // Route name
    "{controller}/{action}/{id}", // URL with parameters
    new { controller = "Home", action = "Index", id = UrlParameter.Optional } // Parameter defaults
);
~~~
1.3. Définir les notions suivantes :
- Fichier .edmx
- ActionResult
- ViewModel
- ViewData
1.4. Donner deux avantages du modèle MVC en développement`
  },
  {
    id: 'justice-redacteurs-judiciaires-developpement-2010', s: 'justice', l: ['fr'], org: JUS, date: '2010-07-11', dur: 3, coef: 4,
    t: ['محررون قضائيون من الدرجة الثالثة (السلم 9)', 'Rédacteurs judiciaires de 3e grade (échelle 9)'], sp: ['تنمية المعلوميات وأنظمة الإعلام', 'Développement informatique'],
    body: R`
@ar
المادة 2: اختبار في مجال التخصص التقني المطلوب (تنمية المعلوميات - أنظمة الإعلام). المباراة خاصة بالحاصلين على شهادة تقني متخصص.
@fr
# Partie I
1. Quelles sont les étapes d’un cycle de vie d’un logiciel ?
2. Définir l’architecture 3 tiers
3. Définir et expliquer à quoi servent les concepts suivants :
- Un Trigger
- Une contrainte d’intégrité
# Partie II
Soit les tables suivantes :
« Candidats » composé des champs suivants :
- Matricule : Numéro d’immatriculation du candidat (clé primaire)
- Nom : nom du candidat
- DateNaissance : date de naissance du candidat
- DateDiplome : date d’obtention du Diplôme
- Code_ecole : code de l’école qui a délivré le diplôme (clé étrangère)
« Ecole » composé des champs suivants :
- Code_ecole : code école (clé primaire)
- Lib_ecole : intitulé de l’école
Ecrire en langage SQL les requêtes permettant de :
1. Insérer dans la table « candidats » un nouveau candidat ayant le matricule 1200, nommé « Zakaria », né le 23 Juillet 1980, et qui a obtenu son diplôme le 11 Juillet 2001 délivré par l’école ayant le code 02.
2. Avoir la liste des candidats triée par Ecole.
3. Avoir la liste des candidats lauréats de l’école : « ISTA-CASA »
4. Mettre à jour la date de naissance du candidat ayant le matricule 1200 par la date = 23 Juillet 1978
5. Calculer l’âge moyen des candidats.
# Partie III
La société FACT est spécialisée dans le recyclage des toners d’imprimantes. Pour gérer une partie de leur métier le directeur accède à la base de données dont le schéma est le suivant :
~~~
CARTOUCHE (RefCartouche, DescCartouche, PrixCartoucheNeuve)
IMPRIMANTE (RefImprimante, DescImprimante, #CodeType)
TYPE (CodeType, LibelleType)
COMPATIBILITE (#RefImprimante, #RefCartouche)
~~~
- Un attribut (ou un ensemble d’attributs) souligné est une clé primaire. Un attribut précédé par # est une clé étrangère.
- La table CARTOUCHE renseigne sur tous les modèles de cartouches vendues par la société FACT.
- La table IMPRIMANTE renseigne sur tous les modèles d’imprimantes existantes. La table TYPE contient trois lignes (Imprimante Matricielle, Imprimante Laser, Imprimante à Jet d’encre).
- La table COMPATIBILITE permet de connaître toute imprimante acceptant un modèle de cartouche, et réciproquement, toutes les cartouches compatibles avec un modèle d’imprimante.
! في الورقة الأصلية سطر تحت (CodeType, LibelleType) وتحت (#RefImprimante, #RefCartouche).||Sur la feuille d’origine, (CodeType, LibelleType) et (#RefImprimante, #RefCartouche) sont soulignés.
1. Présenter le schéma du modèle conceptuel des données (MCD) du modèle logique indiqué ci-dessus.
2. Quelle est la définition, le rôle d’une clé étrangère
3. Exprimer la requête pour créer la table CARTOUCHE
4. Exprimer en langage SQL la requête permettant d’obtenir le Nombre et prix de vente moyen des cartouches compatibles avec les imprimantes à jet d’encre.
# Partie IV
Ecrire un algorithme qui lit deux nombres et écrit la somme s’ils sont tous les deux positifs et le produit s’ils sont tous les deux négatifs`
  },
  {
    id: 'justice-redacteurs-judiciaires-reseaux-maintenance-2010', s: 'justice', l: ['fr'], org: JUS, date: '2010-07-11', dur: 3, coef: 4,
    t: ['محررون قضائيون من الدرجة الثالثة (السلم 9)', 'Rédacteurs judiciaires de 3e grade (échelle 9)'], sp: ['الشبكات وصيانة الأنظمة المعلوماتية', 'Réseaux et maintenance informatique'],
    body: R`
@ar
المادة 2: اختبار في مجال التخصص التقني المطلوب (الشبكات - صيانة الأنظمة المعلوماتية). المباراة خاصة بالحاصلين على شهادة تقني متخصص.
@fr
Répondre aux questions de l’un des modules suivants selon votre choix :
# Module I : Option réseaux informatique
1. Un hub permet-il de filtrer des paquets dynamiquement ?
2. Un routeur agit au niveau 4 du modèle OSI. Vrai ou faux ?
3. Que signifient les points suivants d’Ethernet ?
a) accès avec écoute préalable en compétition (CSMA)
b) détection de collisions (CD)
4. Est-ce que le protocole IP permet une transmission des données par messages, datagrammes ou paquets ?
5. Que désigne précisément l’adresse IP 255.255.255.255 ? A quoi sert l’adresse IP 0.0.0.0 ? Et l’adresse 127.0.0.1 ?
6. Certains équipements actifs sont décrits comme des "switch de niveau 3". Quelles notions recouvre ce terme ?
7. Voici un exemple d’adresse Ethernet (MAC) : 08:00:20:18:ba:40 : Deux machines peuvent-elles posséder la même adresse ethernet ? Pourquoi ?
8. Sur l’internet, deux machines à deux endroits différents peuvent elles posséder la même adresse IPv4 ?, si oui, à quelle condition ? Dans le même réseau IPv4, deux machines différentes peuvent elles posséder la même adresse IPv4 à deux moments différents ? Citer un contexte d’utilisation.
9. Quelle est la différence de fonctionnement d’une carte ethernet en mode «Ethernet half duplex» et en mode «Ethernet full duplex» ?
10. Quelle est la distance maximum théorique qui peut séparer deux stations dans un réseau Ethernet 100 base T partagé ?
11. L’adressage IPV4 a été créé dans sa version de base en distinguant trois classes d’adresses associées à trois classes de réseaux notés A, B et C.
a) Comment est notée l’adresse d’un hôte et l’adresse d’un réseau dans chaque classe ?
b) Comment un ordinateur hôte ou un routeur reconnaissent-il qu’une adresse de destination appartient à l’une des classes ?
c) Quelle est la proportion relative du nombre d’adresses IPV4 affectées aux différentes classes A, B, C ?
d) Quelle est l’opération effectuée sur une adresse de station pour déterminer son adresse de réseau ?
e) Comment l’adresse d’un hôte destinataire est elle utilisée pour le routage ?
f) Quelles sont les valeurs de n1 et n2 pour les adresses suivantes : 17.234.16.45/n1, 207.12.231.23/n2. On rappelle que dans cette notation n est la longueur du préfixe définissant le réseau d’appartenance ou le nombre de bits en fort poids du masque.
12. Dans le mode NAT statique l’adresse IPV4 source privée est traduite en une adresse IPV4 source publique qui est toujours la même. La correspondance dans ce cas est bijective (biunivoque) : Quelle utilisation peut-on faire d’un tel mode de traduction d’adresses IP ? Quels sont les inconvénients ?
13. Dans le mode NAT dynamique, la traduction d’une adresse source IPV4 privée est effectuée vers une adresse source IPV4 publique qui est prise dans un bloc d’adresses publiques disponibles. Quel avantage nouveau obtient-on d’un tel mode de traduction d’adresses IP ?
14. Le troisième mode est connu sous différents noms (mode NAT avec surcharge NAT ‘overloading’ encore appelé NAT with PAT ‘Port Address Translation’). Quels en sont les avantages et les inconvénients ?
15. A quoi sert chacune des commandes suivantes : ipconfig, nslookup, ping, tracert ?
# Module II : Option maintenance
1. Peut-On partager un lecteur CD-ROM ? :
a) Non
b) Oui
2. A la mise sous tension, l’ordinateur ne démarre pas, le témoin "power" (indiquant que la mise sous tension est effective) est allumé. Celui du disque dur l’est aussi d’une manière continue. Quelles pourraient en être les raisons ?
3. Vous venez d’installer un nouveau disque dur et vous lisez sur le moniteur le message suivant : "Système d’exploitation absent". Pourquoi ? (Envisagez plusieurs scenarii)
4. TCP / IP veut dire
a) Transfuge Protocol International / Internet Partition
b) Transmission Control Protocol / Internet Protocol
c) Transfert Control Protocol / Internet Protocol
d) Transport Control Protocol / Internet Protocol
5. A quoi sert ARP ?
a) à trouver l’adresse MAC d’un ordinateur dont on connaît l’adresse IP
b) à trouver l’adresse IP d’un ordinateur dont on connaît l’adresse MAC
6. L’adresse IP : 129.1036.24.23 est une adresse valide ?
a) Oui
b) Non
7. Parmi ces trois adresses IP, quelle est celle de classe B ?
a) 15.236.25.125
b) 196.23.250.10
c) 132.10.251.20
8. L’adresse Physique de la carte réseau est codée sur :
a) Un octet
b) Quatre Octets
c) Six Octets
9. Pour connecter deux ordinateurs, j’ai besoin d’un câble :
a) RJ45 direct
b) RJ45 croisé
10. Un serveur DHCP est un ordinateur qui affecte des adresses automatiquement à d’autres ordinateurs de réseaux
a) Non
b) Oui
11. On est devant une machine qu’on souhaite acheter.
a) Comment on peut savoir la fréquence du processeur.
b) Comment on peut savoir la taille de la mémoire vive.
c) Comment on peut savoir la taille du disque dur.
d) Comment on peut savoir la taille de l’écran.
12. Décrire les étapes pour installer Windows XP.
13. Pour installer un serveur de réseau local, vous êtes amené(e) à choisir une carte Ultra-Wide SCSI enfichable sur port PCI et permettant la connexion de quinze périphériques. Le serveur doit être équipé des périphériques suivants :
- Deux disques durs Ultra Wide SCSI de 200 Go chacun,
- Deux lecteurs de CD-ROM 12x SCSI internes,
- Un lecteur de CD-ROM 12x externe SCSI,
- Une unité de sauvegarde Ioméga JAZ 1 Go externe SCSI.
Rappel : « Par défaut, la carte adaptateur est configurée comme ayant la priorité la plus élevée qui est 7. L’ordre des priorités est décroissante respectivement de 6 à 0 et de 15 à 8. L’ordre de chaînage des périphériques ne joue aucun rôle dans l’attribution des priorités ».
a) Un des deux disques durs SCSI doit être le disque de démarrage. Quel numéro d’ID doit-on lui affecter ?
b) Proposer une affectation des numéros d’ID aux différents périphériques chaînés à l’adaptateur.
c) Sachant que tous les périphériques sont des périphériques 16 bits, quels sont les types de câbles nécessaires pour la connexion des périphériques et combien en faut-il
d) Présenter de manière schématique le chaînage des différents périphériques en mettant en évidence la position des terminaisons.`
  },
  {
    id: 'environnement-administrateurs-2e-grade-2012', s: 'public', org: ['وزارة الطاقة والمعادن والماء والبيئة (قطاع البيئة)', 'Ministère de l’Énergie, des Mines, de l’Eau et de l’Environnement (Environnement)'], date: '2012-10-20', dur: [3, 3], coef: [2, 3],
    t: ['متصرفون من الدرجة الثانية', 'Administrateurs de 2e grade'], sp: ['الاختبار العام والاختبار الخاص', 'Épreuve générale et épreuve spéciale'],
    body: R`
@ar
# الاختبار الكتابي العام (3 ساعات، المعامل 2)
اكتب في أحد الموضوعين التاليين (لغة التحرير اختيارية):
1. يدعو الدستور الجديد السلطات العمومية إلى العمل على تعبئة كل الوسائل المتاحة لتيسير أسباب استفادة المواطنين، على قدم المساواة، من الحق في العيش في بيئة سليمة. انطلاقا من معرفتكم، كيف يمكن التوفيق بين التنمية الاقتصادية والرقي الاجتماعي مع ضمان بيئة سليمة للمواطنين؟
2. تعتبر التربية والإعلام والتحسيس من الركائز الأساسية للسياسة البيئية. انطلاقا من معرفتكم، كيف يمكن تسخير التربية والإعلام والتحسيس من أجل ترسيخ سلوكات بيئية مسؤولة جديدة لدى المواطنين وكذا جميع الفاعلين العموميين والخواص والمجتمع المدني؟
# الاختبار الكتابي الخاص (3 ساعات، المعامل 3)
اكتب في أحد الموضوعين التاليين (لغة التحرير اختيارية):
## الموضوع رقم 1
في إطار ترسيخ وتعزيز سياسة القرب في تدبير الشأن المحلي، أعطيت صلاحيات مهمة للفاعلين المحليين في العديد من المجالات بما فيها ميدان البيئة.
1. اذكر أهم الفاعلين المحليين في مجال التدبير البيئي والمحافظة على الثروات الطبيعية مع إبراز دور ومسؤولية كل واحد منهم؟
2. جسد هذا الدور وهذه المسؤولية من خلال تقديم أمثلة تتطرق إلى تدبير ميادين بيئية معينة؟
3. ما هو تقييمكم لواقع التدبير البيئي على المستوى المحلي؟
4. في حالة وجود إكراهات أو عوائق تحول دون تحقيق تدبير بيئي محلي ناجع، ما هي الإجراءات المقترحة لتحسين هذا التدبير والرفع من جودته؟
## الموضوع رقم 2
عرف المغرب في العقود الأخيرة نموا ديموغرافيا وتطورا سوسيواقتصاديا مهما مما أدى إلى بروز اختلالات بيئية وتفاقم الضغوطات على الموارد الطبيعية.
1. اذكر أهم المشاكل البيئية المطروحة مع إبراز الأسباب التي أدت إلى ظهورها؟
2. ما هي أهم الانعكاسات الصحية والبيئية والسوسيواقتصادية لهذه المشاكل مع الاستدلال ببعض الأمثلة؟
3. ما هي الإجراءات المتخذة من طرف السلطات العمومية للحد من هذه المشاكل والانعكاسات المترتبة عنها؟
4. ما هو تقييمكم لنجاعة الإجراءات المتخذة وما هي اقتراحاتكم لتعزيزها؟
@fr
# Épreuve écrite générale (3 heures, coefficient 2)
1. La nouvelle constitution appelle les pouvoirs publics à œuvrer à la mobilisation de tous les moyens à disposition pour faciliter l’égal accès des citoyens aux conditions leur permettant de jouir du droit à un environnement sain. Partant de vos connaissances, comment peut-on concilier entre le développement économique et le progrès social tout en garantissant un environnement sain aux citoyens ?
2. L’éducation, l’information et la sensibilisation constituent un pilier fondamental de la politique environnementale. Partant de vos connaissances, comment l’éducation, l’information et la sensibilisation peuvent être déployées pour ancrer de nouveaux comportements écologiquement responsables des citoyens ainsi que de l’ensemble des acteurs publics, privés et associatifs ?
# Épreuve écrite spéciale (3 heures, coefficient 3)
## Sujet n° 1
Dans le cadre de la consolidation et du renforcement de la politique de proximité dans la gestion des affaires locales, d’importantes prérogatives ont été attribuées aux acteurs locaux dans plusieurs domaines en l’occurrence le domaine de l’environnement.
1. Citer les principaux acteurs locaux de la gestion de l’environnement et de la préservation des ressources naturelles, tout en précisant leur rôle et responsabilité respectifs ?
2. Illustrer ce rôle et cette responsabilité en s’appuyant sur des exemples traitant la gestion de quelques domaines environnementaux ?
3. Quelle est votre appréciation de la réalité de la gestion de l’environnement au niveau local ?
4. En cas de contraintes ou d’obstacles entravant l’efficacité de la gestion de l’environnement local, quelles sont les mesures proposées pour en améliorer la performance ?
## Sujet n° 2
Le Maroc a connu ces dernières décennies un accroissement démographique ainsi qu’un développement socio-économique important qui ont induit l’émergence de problèmes environnementaux et la recrudescence des pressions sur les ressources naturelles.
1. Citer les principaux problèmes environnementaux, en précisant les causes qui ont conduit à leur émergence ?
2. Quels sont les principaux impacts sanitaires, environnementaux et socio-économiques de ces problèmes, en s’appuyant sur quelques exemples ?
3. Quelles sont les mesures entreprises par les pouvoirs publics pour atténuer ces problèmes et leurs impacts ?
4. Quelle est votre appréciation du degré d’efficacité des mesures entreprises et que proposez-vous pour les renforcer ?`
  },
  {
    id: 'agriculture-ingenieurs-etat-informatique-2012', s: 'public', org: ['وزارة الفلاحة والصيد البحري', 'Ministère de l’Agriculture et de la Pêche maritime'], date: '2012-11-24', dur: 3, coef: 4,
    t: ['مهندسو الدولة', 'Ingénieurs d’État'], sp: IT,
    body: R`
@fr
# Problématique : gestion des rendements des parcelles d’une exploitation agricole
Un agriculteur désire connaître les productions réalisées sur ses parcelles culturales. Une parcelle peut comporter plusieurs productions dans la même année civile.
Pour chaque parcelle, on veut connaître quelles productions ont été réalisées et à quelles dates. On désire également connaître le rendement de chaque production par parcelle, ainsi que les apports en N, P, K pour une période donnée.
Enfin, on doit pouvoir disposer de la quantité et du nom de l’engrais qui a été épandu sur chaque parcelle (à une date donnée).
L’agriculteur vous fournit les informations suivantes :
- Le nom de la parcelle et sa superficie
- Les coordonnées géographiques de la parcelle
- Le nom de la culture
- Les dates début et fin de production
- La quantité produite et l’unité dans laquelle elle est exprimée
- Le nom de l’engrais
- La proportion de N, de P et de K dans l’engrais
- La quantité d’engrais épandue à une date donnée sur une parcelle donnée et l’unité dans laquelle elle est exprimée.
# Travail demandé
1. Etablir le dictionnaire des données
2. Établir le modèle conceptuel des données correspondant puis le modèle logique associé.
3. Ecrire les instructions SQL permettant la création des tables et des relations entre les tables.
4. Rédiger un programme en PL/SQL (trigger) permettant la vérification des chevauchements des périodes de culture au sein de la même parcelle.
# Quelques définitions
- Parcelle : Une parcelle est généralement une superficie de terrain ayant une unité de propriété. Une parcelle peut être dans ce cas la propriété d’une personne privée ou publique, seule ou en groupe. En agriculture, elle désigne alors la division agricole (champ, pré, vignoble, verger, etc.) exploitée par la même personne ou le même groupe de personnes.
- Coordonnées géographiques : Par coordonnées géographiques (ou encore « repères géographiques ») d’un lieu, on entend la latitude, la longitude et l’altitude.
- Rendement : En agriculture, on appelle habituellement rendement la quantité de produit récolté (production) sur une surface cultivée donnée (superficie).
- Engrais : Les engrais sont des substances, le plus souvent des mélanges d’éléments minéraux, destinées à apporter aux plantes des compléments d’éléments nutritifs, de façon à améliorer leur croissance, et à augmenter le rendement et la qualité des cultures.
- Epandage : L’épandage est une technique agricole consistant à répandre divers produits sur des zones cultivées.
- N : Azote, P : Phosphore, K : Potassium`
  },
  {
    id: 'interieur-ingenieurs-etat-informatique-2012', s: 'interior', org: INT, date: '2012-11-16', dur: 4, coef: 4,
    t: ['مهندسو الدولة من الدرجة الأولى', 'Ingénieurs d’État de 1er grade'], sp: IT,
    body: R`
@fr
Documents non autorisés.
# Exercice 1 (Note sur 20)
1. Quelles sont les différents types de technologies Ethernet ? Quelles sont les « IEEE » associées ?
2. Quelle est la longueur maximale pour un câble Catégorie 5 100BaseTX ?
3. Citer au minimum 3 protocoles de routage.
4. Citer au minimum 3 types de trafic utilisés en environnement multimédia.
5. Vous êtes l’administrateur réseau d’une entreprise dont l’effectif est de 160 personnes réparties à parts égales sur 4 divisions et 4 niveaux (étages). Chaque division est autonome et aucune communication « Logique » inter-division n’est autorisée. Cependant ces divisions partagent des ressources communes (Serveurs de fichiers, serveurs d’application,...etc).
a) Dessiner l’architecture réseau local « optimale et hautement disponible » de cette entreprise en faisant apparaitre sur le schéma les équipements de concentration
b) Quelle est la classe d’adressage IPV4 la plus adaptée à vos besoins ?
c) Quelles sont les autres classes d’adressage connues en IPV4 ?
d) Quelles sont les adresses privées IPV4 de chaque classe ?
On suppose que l’adressage IP du réseau de l’entreprise est 10.10.10.0 et le masque est 255.255.255.0.
a) Combien de sous-réseau de 40 machines peut-on avoir dans ce réseau ? citez-les ?
b) Combien de machines peut-on avoir dans chaque sous-réseau ?
c) Quelle est l’adresse de diffusion pour chaque sous-réseau ?
d) Y-a-t-il d’autres méthodes de segmentation d’un réseau local autre que segmentation par sous-réseau ? si oui, lesquelles ?
e) Tous les utilisateurs de l’entreprise devront accéder à internet alors ils disposent des adresses privés non routable. Y a-t-il un protocole dédié pour ce genre de problème ? lequel ? décrivez-le.
# Exercice 2 (Note sur 20)
1. Citer au moins 3 types d’attaque virale les plus connues dans le monde. (nom de virus, objectif de l’attaque).
2. Citer au minimum 2 techniques les plus usuelles de piratage informatique.
3. Citer 3 mesures techniques pour sécuriser un poste de travail de type PC (Accès au poste et accès aux données).
4. Citer 3 mesures organisationnelles (Ou de comportement) pour sécuriser l’accès au poste de travail de type PC.
5. Citer au moins 3 algorithmes de cryptages. Quel est à votre avis le plus fiable et pourquoi ?
6. Donner la définition des terminologies suivantes :
a) Virus
b) Malware
c) Trojan
d) Man in the middle
e) Phishing
f) PKI
g) Firewall
h) IDS
i) Social engineering
j) Byod
k) Cloud
7. Dessiner le schéma d’architecture d’interconnexion d’un réseau d’entreprise au réseau internet.
# Exercice 3 (Note sur 20)
1. Que doit prendre en considération un administrateur système lorsqu’il attribue une adresse IP à un serveur réseau ?
a) Les adresses doivent être attribuées de manière dynamique aux serveurs à travers un DHCP
b) Les serveurs qui changent d’adresses IP de façon régulière ont un effet limité sur un réseau
c) Les adresses IP doivent être attribuées de façon statique aux serveurs par l’administrateur système
2. La résolution du nom de domaine se fait grâce à :
a) SMTP
b) HTTP
c) DHCP
d) DNS
3. Qu’est-ce qu’une API ?
a) Un point de jonction entre un logiciel et l’extérieur de celui-ci
b) Le couple formé d’une interface définissant la structure objet nécessaire à la réalisation d’un travail et de son implémentation
c) Une infrastructure logicielle qui facilite la conception des applications par l’utilisation de bibliothèques de classes ou de générateurs de programmes
4. Quel port du protocole TCP/IP l’HTTPS écoute par défaut ?
a) 137 et 138
b) 433
c) 1433
d) 8080
5. Lequel des protocoles suivants n’est pas un protocole de messagerie ?
a) SMTP
b) POP3
c) SFTP
d) IMAP4
6. Quel est le protocole utilisé lors d’une réplication inter-site ?
a) RDP
b) RPC
c) TSE
7. L’instruction suivante en SQL1 : “SELECT nom, Count(*) FROM Agent WHERE age>10 group by age;” permet :
a) Lister le nom de tous les agents de la table agent
b) Avoir le nombre de plus de 10 ans
c) Avoir le nombre par tranche d’âge
d) Ne fonctionne pas
8. Les bases de données DNS sont de type :
a) Réseaux
b) Hiérarchique
c) Relationnelle
d) Orientée objet
9. Dans la commande "p1 || p2" où p1 et p2 sont deux processus, p2 sera exécuté si ...
a) p1 se termine normalement
b) p1 se termine anormalement
c) quel que soit le code de retour de p1
10. Une seule des commandes suivantes est correcte (fichier étant un fichier régulier) :
a) ls < fichier
b) cat | fichier
c) cat < fichier
d) fichier | cat
# Exercice 4 (Note sur 20)
1. Soit a et b deux variables entiers, comment les permuter sans utiliser une 3e variable ?
2. Décrire les différents diagrammes UML.
3. Ecrire l’algorithme de la fonction qui reçoit un vecteur de n valeurs en entrée et le retourne trié.
4. Ecrire un algorithme qui permet de calculer le nombre de sièges attribués à n listes électorales d’une circonscription électorale donnée sur la base du nombre de voix obtenues par chacune de ces listes. Le calcul doit tenir compte des règles de gestion suivantes :
- Le suffrage exprimé est la somme des voix obtenues par chaque liste ;
- Le seuil d’éligibilité constitue 6% du Suffrage Exprimé ;
- Les listes dont les Voix Obtenus sont inférieures au Seuil d’éligibilité sont éliminées ;
- Les Voix Utiles (VU) sont obtenues par la somme des voix obtenus par les listes éligibles ;
- Le Quotient Electorale (QE) est la division du VU par le nombre de sièges ;
- Les Sièges sont répartis sur les listes éligibles par étapes. Par quotient Electoral : Sièges Obtenus par la liste (NSQ) = Partie Entière [Voix Obtenus (Liste) / QE]. Puis par la règle du plus fort reste (Si tous les sièges ne sont pas distribués) : Répartition des sièges restants par ordre décroissant des restes des voix (1 siège par liste).`
  },
  {
    id: 'dgsn-techniciens-specialises-developpement-2011', s: 'security', org: ['المديرية العامة للأمن الوطني', 'Direction générale de la Sûreté nationale (DGSN)'], date: '2011-10-29', dur: 4, coef: 4,
    t: ['تقنيون متخصصون (الدرجة الثالثة)', 'Techniciens spécialisés (3e grade)'], sp: ['التنمية المعلوماتية', 'Développement informatique'],
    body: R`
@fr
Matière : épreuve de spécialité (développement). Recopiez les N° questions et réponses sur votre feuille.
# I - Algorithme
Exercice 1 (1 point) : Ecrire un algorithme qui demande à l’utilisateur un nombre compris entre 1 et 3 jusqu’à ce que la réponse convienne.
Exercice 2 (1 point) : Ecrire un algorithme qui demande un nombre compris entre 10 et 20, jusqu’à ce que la réponse convienne. En cas de réponse supérieure à 20, on fera apparaître un message : « Plus petit ! », et inversement, « Plus grand ! » si le nombre est inférieur à 10.
Exercice 3 (1 point) : Ecrire un algorithme qui demande un nombre de départ, et qui ensuite affiche les dix nombres suivants. Par exemple, si l’utilisateur entre le nombre 17, le programme affichera les nombres de 18 à 27.
Exercice 4 (1 point) : Ecrire un algorithme qui demande un nombre de départ, et qui ensuite écrit la table de multiplication de ce nombre, présentée comme suit (cas où l’utilisateur entre le nombre 7) :
~~~
Table de 7 :
7 x 1 = 7
7 x 2 = 14
7 x 3 = 21
...
7 x 10 = 70
~~~
Exercice 5 (1 point) : Ecrire un algorithme qui demande un nombre de départ, et qui calcule la somme des entiers jusqu’à ce nombre. Par exemple, si l’on entre 5, le programme doit calculer : 1 + 2 + 3 + 4 + 5 = 15. NB : on souhaite afficher uniquement le résultat, pas la décomposition du calcul.
Exercice 6 (1 point) : Ecrire un algorithme qui demande l’âge d’un enfant à l’utilisateur. Ensuite, il l’informe de sa catégorie :
- "Poussin" de 6 à 7 ans
- "Pupille" de 8 à 9 ans
- "Minime" de 10 à 11 ans
- "Cadet" après 12 ans
Peut-on concevoir plusieurs algorithmes équivalents menant à ce résultat ?
# II - Algorithme VB (6 points)
Ecrire un sous-programme météo des-plages() qui demande à l’utilisateur la température de l’air (Tair), celle de l’eau (Teau) et la force du vent (entier >= 0), puis en fonction de ces données affiche :
- "baignade interdite" si la force du vent est supérieure à 7 ;
- "baignade déconseillée" si la force du vent est supérieure à 5 et inférieure ou égale à 7 ;
- sinon :
- si Tair>=30 et Teau>=20 : "baignade très agréable" ;
- si Tair>=30 et Teau<15 : "Risque d’hydrocution" ;
- si Tair<10 et Teau>=20 : "Attention à la sortie de l’eau" ;
- si Tair<10 et Teau<10 : "bain du 1er janvier ?".
# III - SQL (8 points)
Soit le modèle relationnel suivant relatif à la gestion des notes annuelles d’une promotion d’étudiants :
~~~
ETUDIANT (N°Etudiant, Nom, Prénom)
MATIERE (CodeMat, LibelléMat, CoeffMat)
EVALUER (N°Etudiant#, CodeMat#, Date_Evaluation, Note)
~~~
Remarques : Les clés primaires sont soulignées et les clés étrangères sont marquées par #
Créer les requêtes SQL suivantes :
1. Quel est le nombre total d’étudiants ?
2. Quelle est, parmi l’ensemble des notes, la note la plus haute et la note la plus basse ?
3. Quelles sont les notes de chaque étudiant dans chacune des matières ?
4. Quelles sont les moyennes par matière ? (On utilisera la requête de la question 3 comme table source)
5. Quelle est la moyenne générale de chaque étudiant ? (On utilisera la requête de la question 3 comme table source)
6. Quelle est la moyenne générale de la promotion ? (On utilisera la requête de la question 5 comme table source)
7. Quels sont les étudiants qui ont une moyenne générale supérieure ou égale à la moyenne générale de la promotion ? (On utilisera la requête de la question 5 comme table source)`
  },
  {
    id: 'conservation-fonciere-techniciens-specialises-reseaux-2012', s: 'enterprise', org: ['الوكالة الوطنية للمحافظة العقارية والمسح العقاري والخرائطية', 'Agence nationale de la Conservation foncière, du Cadastre et de la Cartographie (ANCFCC)'], date: '2012-12-16', dur: 3, coef: 2,
    t: ['تقنيون متخصصون في المعلوميات', 'Techniciens spécialisés en informatique'], sp: ['الشبكات', 'Réseaux'],
    body: R`
@fr
# Sujet (12 points)
D’après les dernières recherches dans le domaine de la sécurité de l’information, l’utilisateur est devenu la principale cause de l’insécurité et il peut être la principale victime s’il ne prend pas les dispositions nécessaires.
Ainsi, veuillez bien détailler les mesures obligatoires que doit prendre en compte tout utilisateur lors de :
- Utilisation des ressources informatiques (poste de travail, imprimante...) ;
- Utilisation de la messagerie électronique ;
- Navigation sur Internet.
# Question 01 (02 points)
Définissez ce qui suit :
- Intranet ;
- Extranet ;
- Internet ;
- Site web dynamique.
# Question 02 (02 points)
Citez les quatre (04) erreurs sur la table de routage ci-dessous :
| Numéro de ligne | Adresse réseau | Masque réseau | Adresse passerelle | Interface |
| 1 | 0.0.0.0 | 0.0.0.0 | 127.0.0.1 | 127.0.0.1 |
| 2 | 200.100.40.1 | 255.255.255.255 | 127.0.0.1 | 127.0.0.1 |
| 3 | 200.100.50.0 | 255.255.255.0 | 200.100.50.1 | 200.100.50.1 |
| 4 | 200.100.50.1 | 255.255.255.255 | 127.0.0.1 | 127.0.0.1 |
| 5 | 200.100.50.255 | 255.255.255.255 | 200.100.50.1 | 200.100.50.1 |
| 6 | 200.100.60.0 | 255.255.255.0 | 200.100.60.1 | 200.100.40.1 |
| 7 | 200.100.70.0 | 255.255.255.0 | 200.100.40.2 | 200.100.40.1 |
| 8 | 200.100.90.32 | 255.255.255.224 | 200.100.40.2 | 200.100.40.1 |
| 9 | 200.100.90.64 | 255.255.255.224 | 200.100.40.2 | 200.100.40.1 |
| 10 | 200.100.90.128 | 255.255.255.0 | 200.100.40.2 | 200.100.40.1 |
| 11 | 201.0.91.0 | 255.255.255.0 | 200.100.50.2 | 200.100.50.1 |
| 12 | 201.0.91.255 | 255.255.255.255 | 200.100.50.2 | 200.100.50.1 |
| 13 | 255.255.255.255 | 255.255.255.255 | 200.100.50.2 | 200.100.50.1 |
# Question 03 (02 points)
Quelle est la différence entre adresse privée et adresse publique ?
Renseignez les plages d’adresses privées pour les classes A, B et C dans le tableau ci-dessous :
| Classes d’adresses | Plages d’adresses privées | Masque réseau |
| A | … | … |
| B | … | … |
| C | … | … |
# Question 04 (02 points)
Renseigner le tableau ci-dessous :
| Nom du service ou protocole | TCP ou UDP | Port |
| Telnet | … | … |
| SMTP | … | … |
| DNS | … | … |
| NTP | … | … |`
  },
  {
    id: 'chu-marrakech-techniciens-maintenance-biomedicale-2011', s: 'health', org: ['المركز الاستشفائي الجامعي محمد السادس بمراكش', 'CHU Mohammed VI de Marrakech'], date: '2011-07-24', dur: 3,
    t: ['تقنيون من الدرجة الثالثة', 'Techniciens de 3e grade'], sp: ['الصيانة البيوطبية أو إلكتروميكانيك الأنظمة الآلية', 'Maintenance biomédicale ou électromécanique des systèmes automatisés'],
    body: R`
@fr
Épreuve de spécialité. Le candidat doit traiter au choix l’une des deux épreuves selon sa spécialité.
# Épreuve 1
Question 1 (6 points) : Quels sont les moyens sécuritaires de radioprotection utilisés pour empêcher la propagation des rayons X dans le cas de :
a) Installation d’une Table de radiologie télécommandée
b) Installation d’un Amplificateur de brillance
Question 2 (4 points) : Principe de fonctionnement d’un respirateur d’anesthésie ?
Question 3 (4 points) : Citez la composition standard des équipements d’une colonne de Coeliochirurgie ?
Question 4 (6 points) :
a) Définir la maintenance
b) Citer et définir les différentes formes de maintenance
c) Définir les 5 niveaux de maintenance
# Épreuve 2
Exercice 1 (4 points) : Dans un amplificateur différentiel les tensions U1 et U2 sont appliquées simultanément aux entrées d’un amplificateur opérationnel.
! الرسم غير منقول: مضخم عملياتي، مدخله السالب موصول بـ 3V عبر R1 وبالمخرج عبر R2، ومدخله الموجب موصول بـ 4V عبر R3 وبالأرض عبر R4، مع R1 = R2 = R3 = R4 = 10k.||Schéma non reproduit : l’entrée – (point B) est reliée à 3 V par R1 et à la sortie Uout par R2 ; l’entrée + (point A) est reliée à 4 V par R3 et à la masse par R4 ; R1 = R2 = R3 = R4 = 10k.
Calculer :
a) Les tensions : Uout, UA et UB
b) La tension UR1 et le courant IR1
c) La tension UR2 et le courant IR2
Exercice 2 (4 points) : Un vérin à double effet porte les caractéristiques suivantes :
- Pression : P = 3 bars
- Piston : diamètre = 40 mm
- Tige : diamètre = 10 mm, longueur = 200 mm
- Vitesse de sortie de la tige : 0.1 m/s
a) Calculer les forces de poussée Fp et de traction Ft de ce vérin ;
b) Calculer la masse maximale m que peut tirer ce vérin
c) Le temps t nécessaire pour pousser une charge
Exercice 3 (4 points) : Expliquez du point de vue technique les notions : perçage, filetage, taraudage, alésage et engrenage et spécifier, où est le cas, les outils nécessaires.
Exercice 4 (4 points) : Pour le montage redresseur à thyristor commandé par transistor unijonction présenté ci-dessous :
! رسم هذا التركيب غير منقول هنا.||Le schéma de ce montage n’est pas reproduit ici.
a) Nommer les éléments du montage ;
b) Expliquer le fonctionnement du circuit ;
c) Tracer le signal à la sortie de UJT ;
d) Par quel composant peut-on remplacer l’UJT ?
Exercice 5 (4 points) :
b) Citer et définir les différentes formes de maintenance
c) Définir les 5 niveaux de maintenance`
  },
  {
    id: 'ensa-administration-dissertation-2016', s: 'public', org: ENSA, date: '2016-11-26', dur: 4, coef: 3,
    t: ['ولوج سلك التكوين الأساسي', 'Accès au cycle de formation initiale'], sp: ['الاختبار الأول: تحليل موضوع عام', 'Épreuve 1 : dissertation sur un sujet d’ordre général'],
    body: R`
@ar
يتطلب الرفع من وتيرة التنمية الاقتصادية والاجتماعية والبيئية إدارة حديثة.
حلل هذه الإشكالية مبرزا حق المواطنين والمقاولات في الاستفادة من خدمة عمومية ذات جودة. وإلى أي مدى يمكن للتكنولوجيات الحديثة أن تساهم في ذلك؟
تذكير هام: يمكن للمترشح، حسب اختياره، أن يحرر هذا الاختبار باللغة العربية أو الفرنسية، علما أنه يتعين تحرير الاختبار الثاني بلغة مخالفة.
@fr
L’accélération du développement économique, social et environnemental exige une administration moderne.
Analysez cette problématique en mettant en avant le droit des citoyens et des entreprises d’accéder à un service public de qualité. Dans quelle mesure les nouvelles technologies peuvent-elles y contribuer ?
Rappel important : Les candidats peuvent rédiger cette épreuve en langue arabe ou en langue française (selon leur choix), sachant que la deuxième épreuve doit être rédigée en langue différente.`
  },
  {
    id: 'crmef-primaire-savoirs-pedagogiques-2012', s: 'edu', org: EDU, date: '2012-07', dur: 4, coef: 2,
    t: ['أساتذة التعليم الأولي والابتدائي (المراكز الجهوية لمهن التربية والتكوين)', 'Enseignants du préscolaire et du primaire (CRMEF)'], sp: ['الإنسانيات والمعارف والمهارات التربوية', 'Humanités et savoirs pédagogiques'],
    body: R`
@ar
أنجز(ي) الوضعيتين الآتيتين معا:
# الوضعية الأولى (10 ن)
> أليس بإمكاننا القول إن كل طفل يلعب فهو يتصرف كشاعر؟ بمعنى أنه يخلق عالما خاصا به أو بالأصح فإنه ينقل أشياء العالم الذي يعيش فيه إلى نسق جديد من إبداعه يوافق ذاته. وسيكون بالتالي ظلما أن نصف الطفل بأنه لا يأخذ الأشياء بجدية. إن العكس هو الصحيح، فهو يولي اللعب أهمية قصوى حيث يستخدم كمية وافرة من المؤثرات. إن نقيض اللعب بهذا المعنى ليس الجدية بل الواقع... فالطفل يميز جيدا عالم لعبه عن الواقع (فهو) حيث يبحث وبسرور على نقطة ارتكاز لكل الأشياء والوضعيات التي يتخيلها من خلال الأشياء الملموسة والمحسوسة النابعة من الواقع. لا شيء آخر غير هذا الارتكاز يميز لعب الطفل عن "حلم اليقظة"... كثيرة هي الأشياء، إن كانت واقعية، لا تثير المتعة التي يمكن على العكس أن تحققها من خلال اللعب الإيهامي.
1. وضح(ي) التقارب الذي أقامه "فرويد"، في هذا النص، بين هذه التصرفات الثلاثة: (5 ن)
- الإبداع الأدبي والشعري؛
- لعب الطفل؛
- حلم اليقظة.
2. انطلاقا من تجربتك وقراءاتك الشخصية، بين(ي) كيف يمكن للعب أن يسهم في إنماء شخصية الطفل. (5 ن)
# الوضعية الثانية (10 ن)
أثناء حلقة نقاش تربوية بين مجموعة من الأساتذة الممارسين بالتعليم الأولي والابتدائي، أثيرت قضية الحافزية نحو التعلم وعلاقتها بنزعة الطفل في هذه المرحلة التعليمية نحو اللعب. فهناك فريق من المشاركين في حلقة النقاش ذهب في اتجاه أن الميل نحو اللعب يؤثر سلبا على الحافزية نحو التعلم، بينما ذهب فريق آخر في الاتجاه المعاكس أي أن اللعب يعتبر ضروريا لتحفيز الطفل نحو التعلم.
اقرأ هذه الوضعية ثم أنجز(ي) ما يأتي:
- حدد(ي) المشكلة التربوية المطروحة في هذه الوضعية ووضح المفاهيم الرئيسة فيها (الطفل، الدافعية للتعلم، اللعب)؛ (5 ن)
- اقترح(ي) حلولا تربوية تراها كفيلة بتدبير المشكلة التي استخلصتها من الوضعية أعلاه، مع إبداء وجهة نظرك بصددها. (5 ن)
ملحوظة: يمكن للمترشح أن يكتب باللغة العربية أو الفرنسية.
@fr
Traitez les deux situations suivantes :
# Situation 1 (10 pts)
> Peut-être sommes-nous en droit de dire que tout enfant qui joue se comporte en poète, en tant qu’il se crée un monde à lui, ou, plus exactement, qu’il transpose les choses du monde où il vit dans un ordre nouveau à sa convenance. Il serait alors injuste de dire qu’il ne prend pas ce monde au sérieux ; tout au contraire, il prend très au sérieux son jeu, il y emploie de grandes quantités d’affects. Le contraire du jeu n’est pas le sérieux, mais la réalité... L’enfant distingue fort bien de la réalité le monde de ses jeux, il cherche volontiers un point d’appui aux objets et aux situations qu’il imagine dans les choses palpables et visibles du monde réel. Rien d’autre que cet appui ne différencie le jeu de l’enfant du « rêve éveillé » ... Bien des choses qui, si elles étaient réelles, ne sauraient provoquer de plaisir, y parviennent cependant dans le jeu de la fantaisie.
S. Freud, la création littéraire et le rêve éveillé
1. Développez le rapprochement que fait Freud entre ces trois conduites : (5 pts)
- La création littéraire ou poétique
- Le jeu de l’enfant
- Le « rêve éveillé »
2. En vous appuyant sur votre culture personnelle, montrez comment le jeu peut contribuer au développement de la personnalité de l’enfant. (5 pts)
# Situation 2 (10 pts)
Au cours d’une discussion pédagogique entre un groupe d’enseignants du primaire, a été soulevée la question de la motivation pour l’apprentissage et son rapport avec le penchant de l’enfant envers le jeu. Certains enseignants soutiennent que le penchant vers le jeu influence négativement la motivation pour l’apprentissage. Alors que d’autres estiment que le jeu constitue un facteur essentiel dans la motivation de l’enfant.
1. Identifiez le cas soulevé dans ce texte, en définissant ces trois concepts clés : l’enfant, la motivation, le jeu ; (5 pts)
2. Quel est votre point de vue personnel à ce sujet et que proposeriez-vous pour mettre pédagogiquement en pratique votre point de vue ? (5 pts)`
  },
  {
    id: 'crmef-secondaire-philosophie-2012', s: 'edu', org: EDU, date: '2012-07', dur: 4, coef: 1,
    t: ['أساتذة التعليم الثانوي التأهيلي (المراكز الجهوية لمهن التربية والتكوين)', 'Enseignants du secondaire qualifiant (CRMEF)'], sp: ['الفلسفة', 'Philosophie'],
    body: R`
@ar
# النص
> ولكن أي شيء أنا إذن؟ "أنا شيء مفكر" وما الشيء المفكر؟ إنه شيء يشك، ويفهم ويتصور، يثبت وينفي ويريد ويتخيل ويحس أيضا، حقا إنه ليس بالأمر اليسير أن تكون هذه كلها من خصائص طبيعتي، ولكن لما لا تكون من خصائصها؟ ألست أنا ذاك الشخص نفسه الذي يشك الآن في كل شيء على التقريب، وهو مع ذلك يفهم بعض الأشياء ويتصورها ويؤكد أنها وحدها صحيحة، وينكر سائر ما عداها، ويريد أن يعرف غيرها، ويأبى أن يخدع ويتصور أشياء كثيرة على الرغم منه أحيانا، ويحس منها الكثير أيضا بواسطة أعضاء الجسم؟ فهل هنالك من ذلك كله شيء لا يعادل في صحته اليقين بأني موجود، حتى لو كنت نائما دائما وكان من منحني الوجود يبذل كل ما في وسعه من مهارة لإضلالي؟ وهل هنالك أيضا صفة من هذه الصفات يمكن تمييزها عن فكري أو يمكن القول بأنها منفصلة عني؟ فبديهي كل البداهة أنني أنا الذي أشك وأنا الذي أفهم وأنا الذي أرغب، ولا حاجة إلى شيء لزيادة الإيضاح. ومن المحقق كذلك أن لدي القدرة على التخيل: لأنه على الرغم من أنه من الممكن - كما افترضت فيما سبق - أنه لا شيء مما أتخيل بحقيقي، فإن هذه القدرة على التخيل لا تنفك أن تكون جزءا من فكري، وأنا أخيرا الشخص عينه الذي يحس أي الذي يدرك أشياء معينة بواسطة الحواس (...) من هنا بدأت أعرف أي شيء أنا، بقدر من الوضوح والتميز يزيد عما كنت أعرف من قبل.
مرجع النص: ديكارت، تأملات ميتافيزيقية، التأمل الثاني، ترجمة عثمان أمين، المكتبة الأنجلومصرية، الطبعة الثانية 1974، ص 96-103.
# المطلوب
حلل(ي) النص تحليلا فلسفيا، وبين(ي) إلى أي حد يشكل الوعي حقيقة الأنا.
ملحوظة: المطلوب كتابة إنشاء فلسفي متكامل.`
  },
  {
    id: 'crmef-secondaire-education-physique-2012', s: 'edu', org: EDU, date: '2012-07', dur: 4, coef: 1,
    t: ['أساتذة التعليم الثانوي التأهيلي (المراكز الجهوية لمهن التربية والتكوين)', 'Enseignants du secondaire qualifiant (CRMEF)'], sp: ['التربية البدنية والرياضية', 'Éducation physique et sportive'],
    body: R`
@fr
Traitez les deux questions suivantes :
1. Discutez les similitudes et les différences entre le sport et l’Education Physique et Sportive ; (10 points)
2. Montrer comment l’amélioration du niveau de la pratique sportive nécessite une préparation régulière sollicitant les différents facteurs de la performance. (10 points)`
  },
  {
    id: 'centres-formation-instituteurs-maths-sciences-2011', s: 'edu', org: EDU, date: '2011-09', dur: 2, coef: 2,
    t: ['مراكز تكوين المعلمين والمعلمات', 'Centres de formation des instituteurs (CFI)'], sp: ['الرياضيات والعلوم', 'Mathématiques et sciences'],
    body: R`
@ar
# الرياضيات
تمرين 1 (3 ن): أحسب وبسط الأعداد A و B و A + B حيث:
~~~
A = 3/2 - 5/6 × 2/15
B = (7/6 - 3/4) ÷ 2/3
~~~
تمرين 2 (4 ن): حديقة مستطيلة الشكل محيطها هو 160m. ضاعفنا طولها مرتين وعرضها ثلاث مرات فأصبح محيطها 380m. أحسب الطول والعرض الأصليين لهذه الحديقة.
تمرين 3 (4 ن): انطلقت سيارة بسرعة متوسطة ثابتة 90km/h من مدينة A إلى مدينة B علما أن B تبعد عن A بمسافة 495km.
1. احسب المدة الزمنية التي استغرقتها هذه السيارة لقطع المسافة بين المدينتين.
2. وصلت السيارة إلى المدينة B على الساعة 3h15mn بعد الزوال، حدد ساعة انطلاق السيارة من المدينة A.
تمرين 4 (6 ن): ليكن ABCD متوازي أضلاع مركزه I ولتكن K منتصف القطعة [BC] و H مماثلة I بالنسبة للنقطة K. ولتكن M نقطة تقاطع المستقيمين (AB) و (CH).
1. أنشئ الشكل.
2. بين أن IBHC متوازي الأضلاع.
3. أ) بين أن المستقيم (IK) يوازي المستقيم (AB). ب) استنتج طبيعة الرباعي IBMH. علل جوابك.
تمرين 5 (3 ن):
1. أحسب المضاعف المشترك الأصغر للعددين 27 و 45.
2. حدد أصغر عدد صحيح طبيعي أكبر قطعا من 4 حيث باقي قسمته الإقليدية على كل من 27 و 45 هو 4.
# العلوم (تحرر في ورقة مستقلة عن الرياضيات)
## التمرين الأول (10 نقط)
من بين الاقتراحات الآتية، انقل على ورقة تحريرك حرف الاقتراح الصحيح.
1. دارة كهربائية مكونة من بطارية مسطحة وسلك موصل ومصباح، عند إضاءة المصباح فإن:
أ) التيار الكهربائي ينتقل من القطب الموجب إلى القطب السالب.
ب) التيار الكهربائي ينطلق من القطب السالب إلى القطب الموجب.
ج) التيار الكهربائي ينطلق من القطبين معا في آن واحد في اتجاه المصباح.
2. تحدث ظاهرة التركيب الضوئي عند النباتات اليخضورية:
أ) بتواجد الإضاءة.
ب) في غياب الإضاءة.
ج) بتواجد الإضاءة وكذلك في غيابها.
3. عندما يتمدد جسم صلب من حديد فإن:
أ) حجمه يتقلص.
ب) كتلته تزداد.
ج) حجمه يزداد وكتلته لا تتغير.
4. تعبر "نفاذية التربة" عن:
أ) حجم الفراغات المتواجدة بين حبيبات التربة.
ب) قدرة التربة على الاحتفاظ بالماء.
ج) سرعة اختراق الماء للتربة.
5. البارومتر جهاز لقياس:
أ) درجة الحرارة.
ب) الضغط الجوي.
ج) الرطوبة.
6. تنتج أمراض الفاقات الغذائية عن:
أ) الإفراط في التغذية.
ب) افتقار التغذية إلى بعض العناصر الاقتياتية الضرورية.
ج) تناول كمية كبيرة من العناصر الاقتياتية الضرورية.
7. عند الارتفاع في الغلاف الجوي:
أ) ترتفع درجة الحرارة والضغط معا.
ب) تنخفض درجة الحرارة والضغط معا.
ج) ترتفع درجة الحرارة وينخفض الضغط.
8. تعتبر الدهنيات أغذية:
أ) واقية.
ب) بانية.
ج) طاقية.
9. عدد أيام السنة الكبيسة:
أ) 365 يوما
ب) 366 يوما
ج) 377 يوما
10. يتشكل المشيج الأنثوي عند النباتات الزهرية على مستوى:
أ) الأسدية.
ب) المدقة.
ج) التويج.
## التمرين الثاني (5 نقط)
تمثل الوثيقة الآتية تركيبا للدارة الكهربائية المنزلية:
! الرسم غير منقول هنا: عداد، وثلاث صهيرات مرقمة، وفرن كهربائي، ومأخذا تيار، وأربعة مصابيح في الدارة الفرعية الأولى.||Schéma non reproduit : un compteur, trois fusibles numérotés, un four, deux prises et quatre lampes sur le premier circuit.
1. حدد نوع التركيب بين الدارة الفرعية الأولى وباقي الدارات الفرعية الأخرى. (2 ن)
2. تم إغفال تركيب عنصر مهم في هذه الدارة، حدد هذا العنصر ثم بين دوره وموضعه بالنسبة للعداد. (1.5 ن)
3. حدد رقم الصهيرة التي لم تركب تركيبا سليما. (1.5 ن)
## التمرين الثالث (5 نقط)
يلخص الجدول الآتي النظام الغذائي لكائنات تعيش في وسط بحري.
| الحيوان | نظامه الغذائي |
| بلانكتون حيواني (zooplancton) | بلانكتون نباتي (phytoplancton) |
| قرش (requin) | تون |
| أنشوفة (anchois) | إربيان |
| تون (thon) | أنشوفة |
| إربيان (crevette) | بلانكتون حيواني |
| حوت الوال (baleine) | بلانكتون حيواني |
1. اعتمادا على معطيات الجدول، أنجز سلسلة غذائية تتكون من أربع حلقات. (1 ن)
حدث في هذا الوسط صيد مفرط لحيتان الوال، مما نتج عنه ارتفاع في كمية الإربيان.
2. فسر الارتفاع في كمية الإربيان في هذا الوسط. (1 ن)
3. حدد انعكاسات الصيد المفرط لحيتان الوال على هذا الوسط البيئي. (1.5 ن)
4. ماذا تقترح للحفاظ على التوازن البيئي في هذا الوسط؟ (1.5 ن)`
  }
];
