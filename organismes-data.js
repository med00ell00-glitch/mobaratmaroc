'use strict';

/*
 * صفحات المؤسسات: /organisme/<slug>. سطر واحد لكل مؤسسة، والباقي (المباريات، اللوائح، المواعيد، النماذج) يُجمع وحده.
 *   slug   رابط الصفحة. لا يتغير بعد النشر
 *   g      المجموعة في /organismes (انظر GROUPS)، و s القطاع (مفاتيح job-facets) للون والأيقونة
 *   ar fr  الاسم القصير الذي يبحث عنه الناس. sig: الاختصار الذي يظهر في الشعار (ليس الشعار الرسمي)
 *   org    بداية اسم المؤسسة كما يكتب في jobs.json (org)، أو بداية العنوان إذا كان الإعلان باسم "جماعات ترابية"
 *   joint  إعلانات مشتركة تضم هذه المؤسسة مع غيرها: { id الإعلان: [آخر أجل المؤسسة، عدد مناصبها، تاريخ اختبارها إن عرف] }
 *   exams  بداية id أوراق الامتحانات السابقة (namadij-data.js)
 *   sites  مواقع وردت في إعلانات المؤسسة وتأكدنا منها
 *   about  [عربية، فرنسية]: معلومات مؤكدة فقط، مستخرجة من الإعلانات المنشورة
 * مؤسسة جديدة في jobs.json = سطر جديد هنا (test/organismes.test.js ينبه إلى ذلك).
 */
const EP = 'www.emploi-public.ma', SUP = 'recrutement.enssup.gov.ma';
const c7 = (deadline, posts) => ({ 'job-20261218-jama3at-29': [deadline, posts] });
const au5 = (deadline, posts, exam) => ({ 'job-20261229-agences-urbaines-11-postes': [deadline, posts, exam] });

const GROUPS = [
  ['ministeres', 'الوزارات', 'Ministères', '🏛️'],
  ['securite', 'الأمن والسجون والجمارك والوقاية المدنية', 'Sécurité, prisons, douane et protection civile', '🛡️'],
  ['sante', 'المستشفيات ومؤسسات الصحة', 'Hôpitaux et organismes de santé', '🩺'],
  ['universites', 'الجامعات', 'Universités', '🎓'],
  ['entreprises', 'المؤسسات والمقاولات العمومية', 'Établissements et entreprises publics', '🏭'],
  ['eau', 'وكالات الأحواض المائية', 'Agences de bassins hydrauliques', '💧'],
  ['urbanisme', 'الوكالات الحضرية', 'Agences urbaines', '🏗️'],
  ['collectivites', 'الجماعات والأقاليم', 'Communes, provinces et préfectures', '🏘️'],
  ['autres', 'المنظمات الدولية والقطاع الخاص', 'Organisations internationales et secteur privé', '🌍']
];

const abh = (slug, ar, fr) => ({ slug: 'abh-' + slug, g: 'eau', s: 'enterprise', sig: 'ABH', ar: 'وكالة الحوض المائي ' + ar, fr: 'Agence du bassin hydraulique ' + fr, org: ['وكالة الحوض المائي ' + ar], sites: [EP] });
const au = (slug, ar, fr, joint, sites) => ({ slug: 'agence-urbaine-' + slug, g: 'urbanisme', s: 'enterprise', sig: 'AU', ar: 'الوكالة الحضرية ' + ar, fr: 'Agence urbaine ' + fr, org: ['الوكالة الحضرية ' + ar], joint, sites: sites || [EP] });
const com = (slug, ar, fr, joint) => ({ slug: 'commune-' + slug, g: 'collectivites', s: 'interior', ar: 'جماعة ' + ar, fr: 'Commune ' + fr, org: ['جماعة ' + ar], joint, sites: [EP] });
const uni = (slug, sig, ar, fr, site, about) => ({ slug: 'universite-' + slug, g: 'universites', s: 'edu', sig, ar: 'جامعة ' + ar, fr: 'Université ' + fr, org: ['جامعة ' + ar.split(' ب')[0]], sites: [site, SUP].filter(Boolean), about });

const LIST = [
  /* ---------- الوزارات ---------- */
  {
    slug: 'ministere-sante', g: 'ministeres', s: 'health', ar: 'وزارة الصحة', fr: 'Ministère de la Santé', org: ['وزارة الصحة'], exams: ['sante-'],
    sites: ['www.sante.gov.ma', 'drh.sante.gov.ma', 'application.sante.gov.ma'],
    about: ['وزارة الصحة والحماية الاجتماعية توظف الممرضين وتقنيي الصحة والأطباء والصيادلة، وأيضا المتصرفين والمهندسين والتقنيين والمساعدين التقنيين. وتعلن المديريات الجهوية والمراكز الاستشفائية الجامعية والمجموعات الصحية الترابية عن مبارياتها الخاصة، ولكل واحدة صفحتها في الموقع.',
      'Le ministère de la Santé et de la Protection sociale recrute des infirmiers, techniciens de santé, médecins et pharmaciens, mais aussi des administrateurs, ingénieurs, techniciens et adjoints techniques. Les directions régionales, les CHU et les groupements sanitaires territoriaux publient leurs propres concours : chacun a sa page sur ce site.']
  },
  {
    slug: 'ministere-justice', g: 'ministeres', s: 'justice', ar: 'وزارة العدل', fr: 'Ministère de la Justice', org: ['وزارة العدل'], exams: ['justice-'],
    sites: ['justice.gov.ma', 'drh.justice.gov.ma'],
    about: ['وزارة العدل تنظم مباريات المنتدبين القضائيين والمحررين القضائيين للعمل في المحاكم، وتنظم أيضا مباراة ولوج مهنة المفوضين القضائيين. تنشر الوزارة لوائح أولية ثم لوائح نهائية للمدعوين قبل الاختبار، فتأكد من اسمك في اللائحة النهائية.',
      'Le ministère de la Justice organise les concours d’attachés judiciaires et de rédacteurs judiciaires pour les tribunaux, ainsi que l’examen d’accès à la profession de commissaire judiciaire. Il publie une liste provisoire puis une liste définitive des convoqués : vérifiez votre nom dans la liste définitive.']
  },
  {
    slug: 'ministere-finances', g: 'ministeres', s: 'finance', ar: 'وزارة الاقتصاد والمالية', fr: 'Ministère de l’Économie et des Finances', org: ['وزارة الاقتصاد والمالية'], exams: ['finances-', 'inspection-generale-finances'],
    sites: ['e-recrutement.finances.gov.ma', EP],
    about: ['وزارة الاقتصاد والمالية توظف المهندسين والتقنيين والمساعدين الإداريين للمالية، وتنظم المفتشية العامة للمالية مباراة مفتشي المالية. أما إدارة الجمارك فلها مبارياتها الخاصة وصفحتها المستقلة في الموقع.',
      'Le ministère de l’Économie et des Finances recrute des ingénieurs, des techniciens et des adjoints administratifs des finances, et l’Inspection générale des finances organise le concours des inspecteurs des finances. L’administration des douanes a ses propres concours et sa propre page sur ce site.']
  },
  {
    slug: 'ministere-education-nationale', g: 'ministeres', s: 'edu', ar: 'وزارة التربية الوطنية', fr: 'Ministère de l’Éducation nationale', org: ['وزارة التربية الوطنية'], exams: ['crmef-', 'centres-formation-instituteurs'],
    sites: ['www.men.gov.ma', 'concours.men.gov.ma'],
    about: ['وزارة التربية الوطنية تنظم مباريات سلك تأهيل أطر التدريس وسلك تكوين الأطر المختصة، ومباريات الأساتذة المساعدين، ومباريات مهنية خاصة بموظفيها. اللوائح ومراكز الاختبار تنشر غالبا حسب الأكاديمية الجهوية للتربية والتكوين التي ترشحت فيها.',
      'Le ministère de l’Éducation nationale organise les concours du cycle de qualification des enseignants et du cycle de formation des cadres spécialisés, des concours d’enseignants assistants et des concours professionnels réservés à ses agents. Listes et centres d’examen sont le plus souvent publiés par académie régionale.']
  },
  {
    slug: 'ministere-interieur', g: 'ministeres', s: 'interior', ar: 'وزارة الداخلية', fr: 'Ministère de l’Intérieur', org: ['وزارة الداخلية'], exams: ['interieur-', 'institut-royal-administration-territoriale'],
    sites: [EP, 'depot.emploi-public.ma'],
    about: ['وزارة الداخلية توظف المهندسين والتقنيين، كما أن ولوج السلك العادي للمعهد الملكي للإدارة الترابية يتم عن طريق مباراة. أما مباريات الجماعات والمجالس الإقليمية فلها صفحاتها الخاصة في الموقع.',
      'Le ministère de l’Intérieur recrute des ingénieurs et des techniciens ; l’accès au cycle normal de l’Institut royal de l’administration territoriale se fait aussi par concours. Les concours des communes et des conseils provinciaux ont leurs propres pages sur ce site.']
  },
  { slug: 'ministere-industrie-commerce', g: 'ministeres', s: 'public', ar: 'وزارة الصناعة والتجارة', fr: 'Ministère de l’Industrie et du Commerce', org: ['وزارة الصناعة والتجارة'], sites: [EP] },
  { slug: 'ministere-equipement-eau', g: 'ministeres', s: 'public', ar: 'وزارة التجهيز والماء', fr: 'Ministère de l’Équipement et de l’Eau', org: ['وزارة التجهيز'], sites: [EP] },
  { slug: 'ministere-amenagement-territoire-habitat', g: 'ministeres', s: 'public', ar: 'وزارة إعداد التراب الوطني والإسكان', fr: 'Ministère de l’Aménagement du territoire et de l’Habitat', org: ['وزارة إعداد التراب'], sites: [EP] },
  { slug: 'ministere-emploi', g: 'ministeres', s: 'public', ar: 'وزارة التشغيل', fr: 'Ministère de l’Emploi', org: ['وزارة التشغيل', 'وزارة الشغل'], sites: [EP] },
  { slug: 'ministere-famille-solidarite', g: 'ministeres', s: 'public', ar: 'وزارة الأسرة والتنمية الاجتماعية', fr: 'Ministère de la Famille et du Développement social', org: ['وزارة الأسرة', 'وزارة التضامن'], sites: [EP] },
  { slug: 'ministere-agriculture', g: 'ministeres', s: 'public', ar: 'وزارة الفلاحة', fr: 'Ministère de l’Agriculture', org: ['وزارة الفلاحة'], exams: ['agriculture-'], sites: [EP] },
  { slug: 'hcp', g: 'ministeres', s: 'public', sig: 'HCP', ar: 'المندوبية السامية للتخطيط', fr: 'Haut-Commissariat au Plan (HCP)', org: ['المندوبية السامية للتخطيط'], sites: [EP] },
  {
    slug: 'cndh', g: 'ministeres', s: 'public', sig: 'CNDH', ar: 'المجلس الوطني لحقوق الإنسان', fr: 'Conseil national des droits de l’Homme (CNDH)', org: ['المجلس الوطني لحقوق الإنسان'], sites: ['www.cndh.org.ma', EP],
    about: ['المجلس الوطني لحقوق الإنسان يوظف أطر التدبير والإشراف، في مقره بالرباط وفي لجانه الجهوية. انتبه إلى الفئة (أ أو ب) والتخصص المطلوبين في كل إعلان.',
      'Le CNDH recrute des cadres de gestion et d’encadrement pour son siège à Rabat et ses commissions régionales. Faites attention à la catégorie (A ou B) et à la spécialité exigées dans chaque avis.']
  },

  /* ---------- الأمن والسجون والجمارك ---------- */
  {
    slug: 'dgapr', g: 'securite', s: 'security', sig: 'DGAPR', ar: 'إدارة السجون', fr: 'Administration pénitentiaire (DGAPR)', org: ['المندوبية العامة لإدارة السجون'],
    sites: ['www.dgapr.gov.ma', EP],
    about: ['المندوبية العامة لإدارة السجون وإعادة الإدماج توظف مراقبي السجون وقواد السجون المساعدين، ذكورا وإناثا. لا تكتفي مبارياتها بالاختبار الكتابي، بل تضم أيضا اختبارا في الرياضة.',
      'La Délégation générale à l’administration pénitentiaire et à la réinsertion recrute des surveillants et des commandants adjoints de prison, hommes et femmes. Ses concours ne se limitent pas à l’écrit : ils comportent aussi une épreuve sportive.']
  },
  {
    slug: 'protection-civile', g: 'securite', s: 'security', ar: 'الوقاية المدنية', fr: 'Protection civile', org: ['المديرية العامة للوقاية المدنية', 'الوقاية المدنية'], sites: [],
    about: ['المديرية العامة للوقاية المدنية تنظم مباريات لتوظيف التلاميذ الضباط والتقنيين. تجد أسفله آخر لوائح المدعوين والناجحين ومواعيد الحضور.',
      'La Direction générale de la protection civile organise des concours d’élèves officiers et de techniciens. Vous trouverez ci-dessous les dernières listes de convoqués et d’admis, avec les dates de présence.']
  },
  {
    slug: 'douane', g: 'securite', s: 'finance', ar: 'إدارة الجمارك', fr: 'Administration des douanes', org: ['إدارة الجمارك'], exams: ['douane-'], sites: [],
    about: ['إدارة الجمارك والضرائب غير المباشرة توظف مهندسي الدولة والمفتشين. بعد الكتابي يجتاز المقبولون اختبارا في الرياضة (الجري لمسافة 1500 متر في المباريات الأخيرة) واختبارا شفويا.',
      'L’administration des douanes et impôts indirects recrute des ingénieurs d’État et des inspecteurs. Après l’écrit, les admissibles passent une épreuve sportive (course de 1500 mètres lors des derniers concours) et un oral.']
  },
  { slug: 'dgsn', g: 'securite', s: 'security', sig: 'DGSN', ar: 'الأمن الوطني', fr: 'Sûreté nationale (DGSN)', org: ['المديرية العامة للأمن الوطني', 'الأمن الوطني'], exams: ['dgsn-'], sites: [] },
  { slug: 'garde-royale', g: 'securite', s: 'security', ar: 'الحرس الملكي', fr: 'Garde royale', org: ['الحرس الملكي'], sites: ['recrutement.garderoyale.ma'] },

  /* ---------- الصحة ---------- */
  {
    slug: 'chu-oujda', g: 'sante', s: 'health', sig: 'CHU', ar: 'المستشفى الجامعي بوجدة', fr: 'CHU Mohammed VI d’Oujda', org: ['المركز الاستشفائي الجامعي محمد السادس بوجدة'], sites: [EP],
    about: ['المركز الاستشفائي الجامعي محمد السادس بوجدة يوظف الممرضين وتقنيي الصحة والصيادلة والأطباء، وأيضا المتصرفين والأطر الإدارية والتقنية.',
      'Le CHU Mohammed VI d’Oujda recrute des infirmiers, techniciens de santé, pharmaciens et médecins, ainsi que des administrateurs et des cadres administratifs et techniques.']
  },
  { slug: 'chu-marrakech', g: 'sante', s: 'health', sig: 'CHU', ar: 'المستشفى الجامعي بمراكش', fr: 'CHU Mohammed VI de Marrakech', org: ['المركز الاستشفائي الجامعي محمد السادس بمراكش'], exams: ['chu-marrakech-'], sites: [EP] },
  { slug: 'gst-fes-meknes', g: 'sante', s: 'health', sig: 'GST', ar: 'المجموعة الصحية الترابية فاس - مكناس', fr: 'Groupement sanitaire territorial Fès-Meknès', org: ['المجموعة الصحية الترابية لجهة فاس'], sites: ['www.gst-fm.ma', 'recrutement.gst-fm.ma'] },
  { slug: 'direction-sante-marrakech-safi', g: 'sante', s: 'health', ar: 'مديرية الصحة بجهة مراكش - آسفي', fr: 'Direction régionale de la Santé Marrakech-Safi', org: ['المديرية الجهوية للصحة والحماية الاجتماعية بجهة مراكش'], exams: ['sante-marrakech-safi-'], sites: ['www.sante.gov.ma', EP] },
  { slug: 'ammps', g: 'sante', s: 'health', sig: 'AMMPS', ar: 'الوكالة المغربية للأدوية', fr: 'Agence marocaine du médicament (AMMPS)', org: ['الوكالة المغربية للأدوية'], sites: [EP] },

  /* ---------- الجامعات ---------- */
  uni('ibn-tofail-kenitra', 'UIT', 'ابن طفيل بالقنيطرة', 'Ibn Tofaïl de Kénitra', 'www.uit.ac.ma',
    ['جامعة ابن طفيل بالقنيطرة توظف الأساتذة المحاضرين والمتصرفين والتقنيين في رئاسة الجامعة ومؤسساتها. حدد جيدا المؤسسة والتخصص عند التسجيل، لأن لكل منصب مباراته.',
      'L’université Ibn Tofaïl de Kénitra recrute des maîtres de conférences, des administrateurs et des techniciens pour sa présidence et ses établissements. Choisissez bien l’établissement et la spécialité : chaque poste a son propre concours.']),
  uni('mohammed-premier-oujda', 'UMP', 'محمد الأول بوجدة', 'Mohammed Premier d’Oujda', 'www.ump.ma',
    ['جامعة محمد الأول بوجدة توظف الأساتذة المحاضرين والمتصرفين لمؤسساتها في وجدة وبركان.',
      'L’université Mohammed Premier d’Oujda recrute des maîtres de conférences et des administrateurs pour ses établissements d’Oujda et de Berkane.']),
  uni('ibn-zohr-agadir', 'UIZ', 'ابن زهر بأكادير', 'Ibn Zohr d’Agadir', 'www.uiz.ac.ma',
    ['جامعة ابن زهر بأكادير لها مؤسسات في عدة مدن، لذلك تعلن عن مناصب للأساتذة المحاضرين والتقنيين في العيون والداخلة وكلميم وتيزنيت. انتبه إلى مدينة التعيين قبل الترشح.',
      'L’université Ibn Zohr d’Agadir a des établissements dans plusieurs villes : elle propose des postes de maîtres de conférences et de techniciens à Laâyoune, Dakhla, Guelmim et Tiznit. Vérifiez la ville d’affectation avant de postuler.']),
  uni('cadi-ayyad-marrakech', 'UCA', 'القاضي عياض بمراكش', 'Cadi Ayyad de Marrakech', ''),
  uni('mohammed-v-rabat', 'UM5', 'محمد الخامس بالرباط', 'Mohammed V de Rabat', ''),
  uni('sidi-mohamed-ben-abdellah-fes', 'USMBA', 'سيدي محمد بن عبد الله بفاس', 'Sidi Mohamed Ben Abdellah de Fès', ''),

  /* ---------- المؤسسات والمقاولات العمومية ---------- */
  {
    slug: 'oncf', g: 'entreprises', s: 'enterprise', sig: 'ONCF', ar: 'المكتب الوطني للسكك الحديدية', fr: 'ONCF', org: ['المكتب الوطني للسكك الحديدية'], sites: ['oncf.etalent.ma'],
    about: ['المكتب الوطني للسكك الحديدية (ONCF) يوظف التقنيين والأطر. في مباراة 680 منصبا (باك+2) مر المنتقون باختبارات بسيكوتقنية ثم بفحص طبي، لذلك من المفيد أن تتدرب على هذا النوع من الاختبارات.',
      'L’Office national des chemins de fer (ONCF) recrute des techniciens et des cadres. Pour le concours des 680 postes (bac+2), les candidats présélectionnés ont passé des tests psychotechniques puis une visite médicale : il est utile de s’entraîner à ce type de tests.']
  },
  {
    slug: 'ofppt', g: 'entreprises', s: 'edu', sig: 'OFPPT', ar: 'مكتب التكوين المهني', fr: 'OFPPT', org: ['مكتب التكوين المهني'], sites: ['recrutement.ofppt.ma', EP],
    about: ['مكتب التكوين المهني وإنعاش الشغل (OFPPT) يعلن بانتظام عن مناصب للمكونين، وأيضا للمستشارين في التوجيه وكتاب الإدارة والأطر الإدارية والقانونية.',
      'L’Office de la formation professionnelle et de la promotion du travail (OFPPT) publie régulièrement des postes de formateurs, mais aussi de conseillers en orientation, de secrétaires et de cadres administratifs et juridiques.']
  },
  { slug: 'anef', g: 'entreprises', s: 'security', sig: 'ANEF', ar: 'الوكالة الوطنية للمياه والغابات', fr: 'Agence nationale des Eaux et Forêts (ANEF)', org: ['الوكالة الوطنية للمياه والغابات'], sites: ['depot.emploi-public.ma'] },
  { slug: 'conservation-fonciere', g: 'entreprises', s: 'enterprise', sig: 'ANCFCC', ar: 'المحافظة العقارية', fr: 'Conservation foncière (ANCFCC)', org: ['الوكالة الوطنية للمحافظة العقارية'], exams: ['conservation-fonciere-'], sites: [] },
  { slug: 'srm-casablanca-settat', g: 'entreprises', s: 'enterprise', sig: 'SRM', ar: 'الشركة الجهوية متعددة الخدمات الدار البيضاء - سطات', fr: 'SRM Casablanca-Settat', org: ['الشركة الجهوية متعددة الخدمات الدار البيضاء'], sites: ['recrutement-srmcs.com'] },
  { slug: 'srm-souss-massa', g: 'entreprises', s: 'enterprise', sig: 'SRM', ar: 'الشركة الجهوية متعددة الخدمات سوس - ماسة', fr: 'SRM Souss-Massa', org: ['الشركة الجهوية متعددة الخدمات سوس'], sites: [EP] },
  { slug: 'bank-al-maghrib', g: 'entreprises', s: 'finance', sig: 'BAM', ar: 'بنك المغرب', fr: 'Bank Al-Maghrib', org: ['بنك المغرب'], sites: ['bkam.csod.com'] },
  { slug: 'cdg', g: 'entreprises', s: 'finance', sig: 'CDG', ar: 'صندوق الإيداع والتدبير', fr: 'Caisse de dépôt et de gestion (CDG)', org: ['صندوق الإيداع والتدبير'], sites: [EP] },
  { slug: 'fec', g: 'entreprises', s: 'finance', sig: 'FEC', ar: 'صندوق التجهيز الجماعي', fr: 'Fonds d’équipement communal (FEC)', org: ['صندوق التجهيز الجماعي'], sites: [EP] },
  { slug: 'acaps', g: 'entreprises', s: 'finance', sig: 'ACAPS', ar: 'هيئة مراقبة التأمينات والاحتياط الاجتماعي', fr: 'ACAPS', org: ['هيئة مراقبة التأمينات'], sites: ['www.acaps.ma'] },
  { slug: 'sorec', g: 'entreprises', s: 'enterprise', sig: 'SOREC', ar: 'الشركة الملكية لتشجيع الفرس', fr: 'SOREC', org: ['الشركة الملكية لتشجيع الفرس'], sites: [] },
  { slug: 'sntl', g: 'entreprises', s: 'enterprise', sig: 'SNTL', ar: 'الشركة الوطنية للنقل والوسائل اللوجيستيكية', fr: 'SNTL', org: ['الشركة الوطنية للنقل'], sites: ['sntl.ma', EP] },
  { slug: 'sonacos', g: 'entreprises', s: 'enterprise', ar: 'سوناكوس', fr: 'SONACOS', org: ['الشركة الوطنية لتسويق البذور', 'سوناكوس'], sites: [EP] },
  { slug: 'sonarges', g: 'entreprises', s: 'enterprise', ar: 'سونارجيس', fr: 'SONARGES', org: ['الشركة الوطنية لإنجاز وتدبير المنشآت الرياضية', 'سونارجيس'], sites: [EP] },
  { slug: 'marrakech-region-sport', g: 'entreprises', s: 'enterprise', sig: 'MRS', ar: 'مراكش الجهة للرياضة', fr: 'Marrakech Région Sport', org: ['شركة مراكش الجهة للرياضة', 'مراكش الجهة للرياضة'], sites: [EP] },
  { slug: 'oujda-amenagement', g: 'entreprises', s: 'enterprise', ar: 'شركة التنمية وجدة للتهيئة', fr: 'SDL Oujda Aménagement', org: ['شركة التنمية وجدة للتهيئة'], sites: ['depot.emploi-public.ma'] },
  { slug: 'fondation-mohammed-vi-education', g: 'entreprises', s: 'edu', sig: 'FM6E', ar: 'مؤسسة محمد السادس للتربية والتكوين', fr: 'Fondation Mohammed VI de l’éducation-formation', org: ['مؤسسة محمد السادس للنهوض بالأعمال الاجتماعية للتربية'], sites: ['www.fm6education.ma'] },
  { slug: 'ircam', g: 'entreprises', s: 'public', sig: 'IRCAM', ar: 'المعهد الملكي للثقافة الأمازيغية', fr: 'Institut royal de la culture amazighe (IRCAM)', org: ['المعهد الملكي للثقافة الأمازيغية'], sites: [] },
  { slug: 'odco', g: 'entreprises', s: 'enterprise', sig: 'ODCO', ar: 'مكتب تنمية التعاون', fr: 'Office du développement de la coopération (ODCO)', org: ['مكتب تنمية التعاون'], sites: [] },
  { slug: 'chambre-artisanat-fes-meknes', g: 'entreprises', s: 'enterprise', ar: 'غرفة الصناعة التقليدية فاس - مكناس', fr: 'Chambre d’artisanat Fès-Meknès', org: ['غرفة الصناعة التقليدية لجهة فاس'], sites: [EP] },
  {
    slug: 'ecole-nationale-superieure-administration', g: 'entreprises', s: 'public', sig: 'ENSA', ar: 'المدرسة الوطنية العليا للإدارة', fr: 'École nationale supérieure de l’administration', org: ['المدرسة الوطنية العليا للإدارة'], exams: ['ensa-administration'], sites: [],
    about: ['ولوج سلك التكوين الأساسي بالمدرسة الوطنية العليا للإدارة يتم عن طريق مباراة. إذا لم تجد أسفله إعلانا مفتوحا، فيمكنك الاستعداد مبكرا بنماذج الدورات السابقة.',
      'L’accès au cycle de formation de base de l’École nationale supérieure de l’administration se fait par concours. Si aucune annonce n’apparaît ci-dessous, vous pouvez déjà vous préparer avec les sujets des sessions passées.']
  },

  /* ---------- الأحواض المائية والوكالات الحضرية ---------- */
  abh('loukkos', 'اللكوس', 'du Loukkos'),
  abh('tensift', 'لتانسيفت', 'du Tensift'),
  abh('sakia-el-hamra', 'للساقية الحمراء ووادي الذهب', 'de Sakia El Hamra et Oued Eddahab'),
  abh('sebou', 'لسبو', 'du Sebou'),
  abh('moulouya', 'لملوية', 'de la Moulouya'),
  abh('oum-er-rbia', 'لأم الربيع', 'de l’Oum Er-Rbia'),
  abh('souss-massa', 'لسوس ماسة', 'du Souss-Massa'),
  au('al-hoceima', 'للحسيمة', 'd’Al Hoceïma', au5('2027-01-15', 4, '4 فبراير 2027')),
  au('berrechid-benslimane', 'لبرشيد - بن سليمان', 'de Berrechid-Benslimane', au5('2027-01-13', 3)),
  au('el-jadida-sidi-bennour', 'للجديدة - سيدي بنور', 'd’El Jadida-Sidi Bennour', au5('2027-01-08', 2, '4 فبراير 2027، 11 فبراير 2027'), ['auejsb.ma', EP]),
  au('meknes', 'لمكناس', 'de Meknès', au5('2027-01-15', 1, '22 يناير 2027')),
  au('kelaa-sraghna', 'لقلعة السراغنة', 'd’El Kelâa des Sraghna', au5('2027-01-13', 1)),

  /* ---------- الجماعات والأقاليم ---------- */
  {
    slug: 'conseils-provinciaux', g: 'collectivites', s: 'interior', ar: 'المجالس الإقليمية', fr: 'Conseils provinciaux', org: ['المجالس الإقليمية'], sites: [EP],
    about: ['المجالس الإقليمية تنظم مباريات مشتركة حسب الجهات لتوظيف الأطباء والبياطرة والممرضين وتقنيي الصحة. انتبه إلى جهتك عند البحث عن اسمك في اللوائح.',
      'Les conseils provinciaux organisent des concours communs, par région, pour recruter des médecins, vétérinaires, infirmiers et techniciens de santé. Repérez bien votre région lorsque vous cherchez votre nom dans les listes.']
  },
  { slug: 'province-fquih-ben-salah', g: 'collectivites', s: 'interior', ar: 'إقليم الفقيه بن صالح', fr: 'Province de Fquih Ben Salah', org: ['إقليم الفقيه بن صالح'], joint: { 'job-20261216-e4bl': ['2027-01-03', 4, '14 فبراير 2027'] }, sites: ['depot.emploi-public.ma'] },
  com('marrakech', 'مراكش', 'de Marrakech'),
  com('fnideq', 'الفنيدق', 'de Fnideq'),
  com('berrechid', 'برشيد', 'de Berrechid'),
  com('sidi-taibi', 'سيدي الطيبي', 'de Sidi Taïbi'),
  com('ras-ijerri', 'رأس إيجيري', 'de Ras Ijerri'),
  com('oulad-hamdane', 'أولاد حمدان', 'd’Oulad Hamdane'),
  com('tizght', 'تزغت', 'de Tizght'),
  com('tiznit', 'تيزنيت', 'de Tiznit', c7('2027-01-08', 11)),
  com('tinalt', 'تنالت', 'de Tinalt', c7('2027-01-08', 4)),
  com('tarsouat', 'تارسواط', 'de Tarsouat', c7('2027-01-15', 2)),
  com('el-mers', 'المرس', 'd’El Mers', c7('2027-01-06', 5)),
  com('el-mis-marmoucha', 'الميس مرموشة', 'd’El Mis Marmoucha', c7('2027-01-08', 3)),
  com('ait-oullal', 'آيت ولال', 'd’Aït Oullal', c7('2027-01-07', 3)),
  com('charqaoua', 'شرقاوة', 'de Charqaoua', c7('2027-01-04', 1)),

  /* ---------- الدولية والخاصة ---------- */
  { slug: 'inwi', g: 'autres', s: 'other', sig: 'inwi', ar: 'شركة إنوي', fr: 'inwi', org: ['شركة إنوي', 'إنوي', 'inwi'], sites: ['jobs.inwi.ma'] },
  { slug: 'oim-maroc', g: 'autres', s: 'other', sig: 'OIM', ar: 'المنظمة الدولية للهجرة بالمغرب', fr: 'Organisation internationale pour les migrations (OIM)', org: ['المنظمة الدولية للهجرة'], sites: [] },
  { slug: 'union-europeenne-maroc', g: 'autres', s: 'other', sig: 'UE', ar: 'بعثة الاتحاد الأوروبي بالمغرب', fr: 'Délégation de l’Union européenne au Maroc', org: ['بعثة الاتحاد الأوروبي'], sites: [] },
  { slug: 'aidsmo', g: 'autres', s: 'other', sig: 'AIDSMO', ar: 'المنظمة العربية للتنمية الصناعية والتقييس والتعدين', fr: 'Organisation arabe pour le développement industriel, la normalisation et les mines', org: ['المنظمة العربية للتنمية الصناعية'], sites: [] }
];
module.exports = { GROUPS, LIST, EP };
