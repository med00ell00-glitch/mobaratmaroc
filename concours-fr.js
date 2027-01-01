'use strict';

/*
 * ملخص فرنسي للمباريات في الصفحة الرئيسية الفرنسية (/fr).
 * الإعلانات تبقى بالعربية، لكن من يبحث عن "concours maroc" يحتاج إلى لائحة يفهمها هو وGoogle.
 * كل شيء يستخرج من الإعلان نفسه: إذا لم نعرف اسم المؤسسة بالفرنسية يبقى كما هو بالعربية.
 */
const { norm } = require('./public/job-facets');

// الترتيب مهم: أول قاعدة تصدق هي التي تربح (النص موحد بـ norm: ة -> ه، أ -> ا)
const ORGS = [
  [/المستشفي الجامعي|الاستشفائي الجامعي/, 'Centre hospitalier universitaire (CHU)'],
  [/المديريه الجهويه للصحه/, 'Direction régionale de la Santé'],
  [/المجموعه الصحيه الترابيه/, 'Groupement sanitaire territorial'],
  [/الوكاله المغربيه للادويه/, 'Agence marocaine du médicament (AMMPS)'],
  [/وكاله الحوض الماءي|وكاله الحوض المائي/, 'Agence du bassin hydraulique'],
  [/الوكالات الحضريه|الوكاله الحضريه/, 'Agences urbaines'],
  [/الوكاله الوطنيه للمياه والغابات/, 'Agence nationale des Eaux et Forêts (ANEF)'],
  [/مكتب التكوين المهني/, 'OFPPT'],
  [/السكك الحديديه/, 'ONCF'],
  [/المكتب الوطني للكهرباء/, 'ONEE'],
  [/متعدده الخدمات/, 'Société régionale multiservices (SRM)'],
  [/المجلس الوطني لحقوق الانسان/, 'Conseil national des droits de l’Homme (CNDH)'],
  [/للثقافه الامازيغيه/, 'Institut royal de la culture amazighe (IRCAM)'],
  [/مؤسسه محمد السادس للنهوض/, 'Fondation Mohammed VI de l’éducation-formation'],
  [/صندوق التجهيز الجماعي/, 'Fonds d’équipement communal (FEC)'],
  [/صندوق الايداع والتدبير/, 'Caisse de dépôt et de gestion (CDG)'],
  [/بنك المغرب/, 'Bank Al-Maghrib'],
  [/سوناكوس/, 'SONACOS'],
  [/للنقل والوسائل اللوجيستيكيه/, 'SNTL'],
  [/مراكش الجهه للرياضه/, 'Marrakech Région Sport'],
  [/الاتحاد الاوروبي/, 'Délégation de l’Union européenne au Maroc'],
  [/المنظمه الدوليه للهجره/, 'Organisation internationale pour les migrations (OIM)'],
  [/المندوبيه الساميه للتخطيط/, 'Haut-Commissariat au Plan (HCP)'],
  [/اداره السجون/, 'Administration pénitentiaire (DGAPR)'],
  [/الوقايه المدنيه/, 'Protection civile'],
  [/الامن الوطني/, 'Sûreté nationale (DGSN)'],
  [/الجمارك/, 'Administration des douanes'],
  [/غرفه الصناعه التقليديه/, 'Chambre d’artisanat'],
  [/المجالس الاقليميه/, 'Conseils provinciaux'],
  [/جامعه محمد الاول/, 'Université Mohammed Premier'],
  [/جامعه محمد الخامس/, 'Université Mohammed V'],
  [/جامعه ابن زهر/, 'Université Ibn Zohr'],
  [/جامعه ابن طفيل/, 'Université Ibn Tofaïl'],
  [/جامعه سيدي محمد بن عبد الله/, 'Université Sidi Mohamed Ben Abdellah'],
  [/جامعه القاضي عياض/, 'Université Cadi Ayyad'],
  [/جامعه الحسن الثاني/, 'Université Hassan II'],
  [/جامعه الحسن الاول/, 'Université Hassan Premier'],
  [/جامعه عبد المالك السعدي/, 'Université Abdelmalek Essaâdi'],
  [/جامعه شعيب الدكالي/, 'Université Chouaïb Doukkali'],
  [/جامعه مولاي اسماعيل/, 'Université Moulay Ismaïl'],
  [/جامعه السلطان مولاي سليمان/, 'Université Sultan Moulay Slimane'],
  [/وزاره الداخليه/, 'Ministère de l’Intérieur'],
  [/وزاره العدل/, 'Ministère de la Justice'],
  [/وزاره الصحه/, 'Ministère de la Santé'],
  [/وزاره التربيه الوطنيه/, 'Ministère de l’Éducation nationale'],
  [/وزاره التعليم العالي/, 'Ministère de l’Enseignement supérieur'],
  [/وزاره الاقتصاد والماليه/, 'Ministère de l’Économie et des Finances'],
  [/وزاره الصناعه والتجاره/, 'Ministère de l’Industrie et du Commerce'],
  [/وزاره التجهيز/, 'Ministère de l’Équipement et de l’Eau'],
  [/وزاره اعداد التراب/, 'Ministère de l’Aménagement du territoire et de l’Urbanisme'],
  [/وزاره الفلاحه/, 'Ministère de l’Agriculture'],
  [/وزاره النقل/, 'Ministère du Transport et de la Logistique'],
  [/وزاره الشباب/, 'Ministère de la Jeunesse, de la Culture et des Sports'],
  [/وزاره الاوقاف/, 'Ministère des Habous et des Affaires islamiques'],
  [/وزاره (?:التشغيل|الشغل)/, 'Ministère de l’Emploi'],
  [/وزاره الشؤون الخارجيه/, 'Ministère des Affaires étrangères'],
  [/وزاره السياحه/, 'Ministère du Tourisme et de l’Artisanat'],
  [/وزاره الطاقه|وزاره الانتقال الطاقي/, 'Ministère de l’Énergie et des Mines'],
  [/^جماعات ترابيه/, 'Collectivités territoriales'],
  [/^جماعه /, 'Commune'],
  [/^(?:شركه )?(?:انوي|inwi)/, 'inwi']
];

function orgFr(job) {
  const org = norm(job.org).trim();
  const hit = ORGS.find((o) => o[0].test(org));
  if (hit) return hit[1];
  return /[\u0600-\u06ff]/.test(org) ? '' : String(job.org || '').trim();
}

const ROLES = [
  [/مهندس\S* معماري\S*/g, 'architectes'],
  [/مساعد\S* (?:طبي\S* )?تقني\S*/g, 'adjoints techniques'],
  [/مساعد\S* اداري\S*/g, 'adjoints administratifs'],
  [/تقني\S* (?:في )?الصحه/g, 'techniciens de santé'],
  [/(?:استاذ|اساتذه) محاضر\S*/g, 'maîtres de conférences'],
  [/مهندس/g, 'ingénieurs'],
  [/(?<![\u0600-\u06ff])(?:و|ل|لل|ال|وال)?متصرف/g, 'administrateurs'],
  [/تقني/g, 'techniciens'],
  [/ممرض/g, 'infirmiers'],
  [/طبيب|اطباء|للاطباء/g, 'médecins'],
  [/صيادله|صيدلي/g, 'pharmaciens'],
  [/بيطري|بياطره/g, 'vétérinaires'],
  [/استاذ|اساتذه/g, 'enseignants'],
  [/مفتش/g, 'inspecteurs'],
  [/محرر/g, 'rédacteurs'],
  [/سائق/g, 'chauffeurs'],
  [/مكونين|مكونات/g, 'formateurs'],
  [/كاتب|كتاب اداره/g, 'secrétaires'],
  [/محللين|محلل/g, 'analystes'],
  [/(?<![\u0600-\u06ff])(?:و|ل|لل|ال|وال)?(?:اطر|اطار)(?![\u0600-\u06ff])/g, 'cadres']
];

// المهن المذكورة في العنوان، بلا اسم المؤسسة الذي يسبق النقطتين
function rolesFr(job) {
  const title = String(job.title || '');
  let rest = norm(title.indexOf(':') > 0 ? title.slice(title.indexOf(':') + 1) : title);
  const out = [];
  ROLES.forEach(([re, fr]) => {
    const next = rest.replace(re, ' ');
    if (next !== rest) out.push(fr);
    rest = next;
  });
  return out;
}

const isInternal = (job) => /مباراه مهنيه|خاصه بموظفي/.test(norm(job.title));
const isMoreThan = (job) => /(?:اكثر من|ازيد من) \d/.test(norm(job.title));

module.exports = { orgFr, rolesFr, isInternal, isMoreThan };
