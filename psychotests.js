'use strict';

// تمارين الاختبارات السيكوتقنية: /tests-psychotechniques وصفحة لكل نوع، زيادة على تمرين اليوم والامتحان التجريبي.
// الأسئلة كتتولد فـ public/psy-core.js، والواجهة فـ public/psy-tests.js. هنا غير النصوص والمراجع
const C = require('./public/psy-core');
const { layout, t, t2 } = require('./documents');
const seo = require('./seo');
const { esc } = seo;

const ROOT = '/tests-psychotechniques';
const JS = ['psy-core.js', 'psy-tests.js'];
const CSS = ['formations.css', 'psy.css'];

// مراجع علمية منشورة (تأكدنا من كل واحد)
const REFS = {
  condon: ['Condon, D. M., & Revelle, W. (2014). The International Cognitive Ability Resource: Development and initial validation of a public-domain measure. Intelligence, 43, 52–64.', '10.1016/j.intell.2014.01.004'],
  sun: ['Sun, L., Liu, Y., & Luo, F. (2019). Automatic generation of number series reasoning items of high difficulty. Frontiers in Psychology, 10, 884.', '10.3389/fpsyg.2019.00884'],
  carpenter: ['Carpenter, P. A., Just, M. A., & Shell, P. (1990). What one intelligence test measures: A theoretical account of the processing in the Raven Progressive Matrices Test. Carnegie Mellon University.', null, 'https://apps.dtic.mil/sti/pdfs/ADA221448.pdf'],
  khemlani: ['Khemlani, S., & Johnson-Laird, P. N. (2012). Theories of the syllogism: A meta-analysis. Psychological Bulletin, 138(3), 427–457.', '10.1037/a0026841'],
  scharfen: ['Scharfen, J., Jansen, K., & Holling, H. (2018). Retest effects in working memory capacity tests: A meta-analysis. Psychonomic Bulletin & Review, 25, 2175–2199.', '10.3758/s13423-018-1461-6']
};
const refs = (keys) => `<div class="card psy-src"><ul dir="ltr">${keys.map((k) => { const [txt, doi, url] = REFS[k], u = url || 'https://doi.org/' + doi; return `<li><bdi dir="ltr" lang="en">${esc(txt)} <a href="${u}" target="_blank" rel="noopener">${doi ? 'doi:' + doi : 'PDF'}</a></bdi></li>`; }).join('')}</ul></div>`;

// لكل نوع: الوصف، شنو كيقيس، الطريقة، الأساس العلمي
const INFO = {
  num: {
    d: ['اكتشف القاعدة التي تربط الأعداد، ثم أكمل المتتالية.', 'Trouvez la règle qui relie les nombres, puis complétez la suite.'],
    what: ['تطلب هذه الأسئلة استخراج قاعدة من أمثلة قليلة ثم تطبيقها. لا تحتاج إلى دروس رياضيات متقدمة: العمليات الأربع تكفي.', 'Il s’agit de déduire une règle à partir de quelques exemples, puis de l’appliquer. Aucune notion avancée n’est nécessaire : les quatre opérations suffisent.'],
    how: [['احسب الفرق بين كل عدد والذي قبله. إذا كان ثابتا، فقد وجدت القاعدة.', 'Calculez l’écart entre chaque nombre et le précédent. S’il est constant, la règle est trouvée.'], ['إذا كان الفرق يتغير بانتظام، ابحث عن قاعدة الفروق نفسها.', 'Si l’écart varie régulièrement, cherchez la règle des écarts.'], ['إذا كانت الأعداد تكبر بسرعة، جرب الضرب، أو جمع العددين السابقين.', 'Si les nombres grandissent vite, essayez une multiplication ou la somme des deux précédents.'], ['إذا كانت تصعد وتنزل، ابحث عن عمليتين تتناوبان أو عن متتاليتين متداخلتين.', 'S’ils montent et descendent, cherchez deux opérations alternées ou deux suites entrelacées.']],
    sci: ['تبين دراسة صن وليو ولوو (2019) أن المتتاليات التي تحتاج إلى خطوتين أصعب بكثير من التي تحتاج إلى خطوة واحدة. لذلك رتبنا المستويات من قاعدة واحدة إلى قواعد مركبة.', 'L’étude de Sun, Liu et Luo (2019) montre que les suites à deux étapes sont nettement plus difficiles que celles à une étape. Nos niveaux vont donc d’une règle simple à des règles composées.'], refs: ['sun', 'condon']
  },
  let: {
    d: ['نفس فكرة الأرقام، لكن بترتيب الحروف اللاتينية.', 'Le même principe, avec l’ordre des lettres de l’alphabet.'],
    what: ['تحول الحروف إلى مراتب (A = 1 ، B = 2 ...) ثم تبحث عن القاعدة. نستعمل الحروف اللاتينية في النسختين العربية والفرنسية.', 'On transforme les lettres en rangs (A = 1, B = 2...), puis on cherche la règle.'],
    how: [['احفظ مراتب بعض الحروف كعلامات: <bdi dir="ltr">E = 5, J = 10, O = 15, T = 20, Y = 25</bdi>.', 'Mémorisez quelques repères : E = 5, J = 10, O = 15, T = 20, Y = 25.'], ['اكتب الخطوة بين كل حرف والذي يليه.', 'Notez le pas entre chaque lettre et la suivante.'], ['في المجموعات (مثل <bdi dir="ltr">AC, BE</bdi>) ادرس الخانة الأولى وحدها، ثم الثانية وحدها.', 'Pour les groupes (AC, BE...), étudiez la première position seule, puis la deuxième.'], ['إذا لم تظهر قاعدة واحدة، افصل الحروف ذات الرتبة الفردية عن الزوجية.', 'Si aucune règle n’apparaît, séparez une lettre sur deux.']],
    sci: ['متتاليات الحروف والأرقام أحد الأنواع الأربعة في المقياس المفتوح ICAR الذي نشره كوندون وريفيل (2014) للباحثين.', 'Les suites de lettres et de nombres sont l’un des quatre types d’items de l’ICAR, l’outil ouvert publié par Condon et Revelle (2014) pour la recherche.'], refs: ['condon']
  },
  mat: {
    d: ['شبكة من تسعة أشكال تنقصها خانة. أي شكل يكملها؟', 'Une grille de neuf figures dont une manque. Laquelle la complète ?'],
    what: ['لا تحتاج إلى لغة ولا إلى حساب: المطلوب ملاحظة ما يتغير وما يبقى ثابتا في كل سطر.', 'Ni langue ni calcul : il faut repérer ce qui change et ce qui reste constant sur chaque ligne.'],
    how: [['ادرس صفة واحدة في كل مرة: الشكل، ثم العدد، ثم التلوين، ثم الاتجاه.', 'Étudiez un seul critère à la fois : forme, nombre, remplissage, orientation.'], ['استخرج القاعدة من السطر الأول، وتأكد منها في السطر الثاني.', 'Déduisez la règle de la première ligne et vérifiez-la sur la deuxième.'], ['احذف الاختيارات التي لا تحترم أول قاعدة وجدتها، ثم انتقل إلى الصفة التالية.', 'Éliminez les options contraires à la première règle trouvée, puis passez au critère suivant.'], ['إذا كانت الخانات خطوطا متراكبة، قارن: هل تجتمع الخطوط أم تختفي المشتركة منها؟', 'Si les cases sont des traits superposés, comparez : les traits s’additionnent-ils, ou les traits communs disparaissent-ils ?']],
    sci: ['وصف كاربنتر وجاست وشيل (1990) القواعد التي تبنى بها هذه المصفوفات: الثبات في السطر، والتدرج، وتوزيع ثلاث حالات، وجمع الأشكال أو طرحها. أشكالنا أصلية ومولدة بهذه القواعد، وليست منقولة من أي اختبار محمي.', 'Carpenter, Just et Shell (1990) ont décrit les règles de ces matrices : constance sur la ligne, progression, distribution de trois valeurs, addition ou soustraction de figures. Nos figures sont originales et générées avec ces règles ; elles ne reprennent aucun test protégé.'], refs: ['carpenter', 'condon']
  },
  log: {
    d: ['جمل قصيرة، والسؤال: ما الذي يمكن استنتاجه بيقين؟', 'Quelques phrases courtes : que peut-on conclure avec certitude ?'],
    what: ['تعتمد على المعطيات وحدها، حتى لو خالفت الواقع. والجواب "لا يمكن الجزم" قد يكون هو الصحيح.', 'On raisonne uniquement sur les données, même si elles contredisent la réalité. « On ne peut pas savoir » est parfois la bonne réponse.'],
    how: [['ارسم دوائر: "كل أ ب" تعني أن دائرة أ داخل دائرة ب.', 'Dessinez des cercles : « tous les A sont des B » place le cercle A dans le cercle B.'], ['ابحث عن مثال واحد يناقض الاستنتاج. إذا وجدته، فالاستنتاج غير مؤكد.', 'Cherchez un seul contre-exemple. S’il existe, la conclusion n’est pas certaine.'], ['"إذا حدث أ حدث ب" لا تعني أن ب لا يحدث إلا بسبب أ.', '« Si A alors B » ne veut pas dire que B n’arrive qu’à cause de A.'], ['في أسئلة الترتيب، ضع الأسماء على خط واحد من الأعلى إلى الأدنى.', 'Pour les classements, placez les noms sur une ligne, du plus haut au plus bas.']],
    sci: ['في مراجعة خيملاني وجونسون ليرد (2012)، بعض الأقيسة يجيب عنها 90% من الناس بشكل صحيح، وبعضها 1% فقط. ندرب هنا على الأشكال التي تخدع كثيرا، ومنها ما لا يسمح بأي استنتاج.', 'Dans la revue de Khemlani et Johnson-Laird (2012), certains syllogismes sont réussis par 90 % des personnes, d’autres par 1 % seulement. Nous travaillons aussi les formes trompeuses, y compris celles qui ne permettent aucune conclusion.'], refs: ['khemlani']
  },
  cal: {
    d: ['عمليات ونسب مئوية ومسائل قصيرة، بدون آلة حاسبة.', 'Opérations, pourcentages et petits problèmes, sans calculatrice.'],
    what: ['السرعة هنا تأتي من الطريقة: تفكيك العملية إلى خطوات سهلة.', 'La vitesse vient de la méthode : découper l’opération en étapes faciles.'],
    how: [['ابدأ بالعشرات ثم الآحاد: <bdi dir="ltr">47 + 38 = 47 + 30 + 8</bdi>.', 'Commencez par les dizaines, puis les unités : 47 + 38 = 47 + 30 + 8.'], ['النسب: احسب <bdi dir="ltr">10%</bdi> أولا، ثم ضاعف أو اقسم.', 'Pourcentages : calculez d’abord 10 %, puis multipliez ou divisez.'], ['الضرب والقسمة قبل الجمع والطرح، وما بين القوسين أولا.', 'Multiplications et divisions avant additions et soustractions ; parenthèses d’abord.'], ['قدر الجواب قبل الحساب: هذا يلغي اختيارات كثيرة.', 'Estimez le résultat avant de calculer : cela élimine plusieurs options.']],
    sci: ['نولد الأعداد في كل مرة، ونتحقق من كل عملية آليا. بعض الاختيارات الخاطئة تأتي من أخطاء شائعة، مثل الجمع قبل الضرب.', 'Les nombres changent à chaque fois et chaque opération est vérifiée automatiquement. Certaines mauvaises réponses viennent d’erreurs courantes, comme additionner avant de multiplier.'], refs: []
  },
  att: {
    d: ['قارن الرموز وعد العلامات المتشابهة بسرعة ودون خطأ.', 'Comparez des codes et comptez des signes semblables, vite et sans erreur.'],
    what: ['الأسئلة سهلة، والصعوبة في الدقة مع السرعة. يشبه ذلك مراجعة أرقام الملفات والبطائق في العمل الإداري.', 'Les questions sont simples : la difficulté est d’être à la fois rapide et précis, comme lorsqu’on vérifie des numéros de dossiers.'],
    how: [['قسم الرمز إلى مجموعات من ثلاث علامات وقارن مجموعة بمجموعة.', 'Découpez le code en groupes de trois signes et comparez groupe par groupe.'], ['في العد، انتقل سطرا بسطر واجمع بعد كل سطر.', 'Pour compter, avancez ligne par ligne et additionnez après chaque ligne.'], ['لا تعد من البداية عند الشك: أعد السطر الأخير فقط.', 'En cas de doute, ne recommencez pas tout : reprenez seulement la dernière ligne.'], ['خذ استراحة قصيرة بين التمارين: التعب يزيد الأخطاء.', 'Faites une courte pause entre les séries : la fatigue augmente les erreurs.']],
    sci: ['نستعمل علامات متقاربة في الشكل (مثل b و d و p و q) حتى يكون التركيز هو الفارق. تجنبنا الحروف التي لا يمكن تمييزها على الشاشة، مثل الحرف O والرقم 0 في الرمز نفسه.', 'Nous utilisons des signes proches (b, d, p, q) pour que l’attention fasse la différence, en évitant ceux qu’un écran rend impossibles à distinguer, comme la lettre O et le chiffre 0 dans un même code.'], refs: []
  }
};
const EXAMS = {
  quotidien: { kind: 'daily', n: ['تمرين اليوم', 'Série du jour'], title: ['تمرين اليوم: 12 سؤالا سيكوتقنيا جديدا كل يوم', 'Série du jour : 12 questions psychotechniques nouvelles chaque jour'],
    d: ['12 سؤالا من الأنواع الستة في 12 دقيقة. يتغير التمرين كل يوم عند منتصف الليل بتوقيت المغرب، وهو نفسه لجميع الزوار.', '12 questions des six types en 12 minutes. La série change chaque jour à minuit, heure du Maroc, et elle est la même pour tous.'] },
  'test-blanc': { kind: 'mock', n: ['امتحان تجريبي', 'Test blanc'], title: ['امتحان سيكوتقني تجريبي: 24 سؤالا بالوقت مع التصحيح', 'Test psychotechnique blanc : 24 questions chronométrées et corrigées'],
    d: ['24 سؤالا من الأنواع الستة في 25 دقيقة، من السهل إلى الصعب. في النهاية ترى نتيجتك في كل نوع مع شرح كل جواب. تتجدد الأسئلة في كل محاولة.', '24 questions des six types en 25 minutes, de la plus facile à la plus difficile. À la fin : votre score par type et l’explication de chaque réponse. Les questions changent à chaque essai.'] }
};
const typeOf = (id) => C.TYPES.find((x) => x.id === id) || null;
const find = (id) => (typeOf(id) || (Object.hasOwn(EXAMS, id) && EXAMS[id]) ? id : null);
const PATHS = [ROOT].concat(Object.keys(EXAMS).map((k) => ROOT + '/' + k), C.TYPES.map((x) => ROOT + '/' + x.id));

const NOTE = t('هذه تمارين للتدريب من إعداد الموقع. ليست أسئلة رسمية ولا تابعة لأي إدارة أو ناشر اختبارات، ولا تقيس الذكاء ولا تتنبأ بنتيجة مباراة. النوع والمدة يختلفان حسب المباراة: اعتمد على إعلان مباراتك.',
  'Ces exercices d’entraînement sont conçus par notre site. Ils ne sont ni officiels, ni liés à une administration ou à un éditeur de tests ; ils ne mesurent pas l’intelligence et ne prédisent pas le résultat d’un concours. Le type et la durée des épreuves varient : fiez-vous à l’avis de votre concours.');
const NOJS = `<noscript><p>${t('تحتاج التمارين إلى JavaScript.', 'Les exercices nécessitent JavaScript.')}</p></noscript>`;
const crumbs = `<nav class="crumbs" aria-label="${t('مسار التصفح', 'Fil d’Ariane')}"><a href="${ROOT}">${t('الاختبارات السيكوتقنية', 'Tests psychotechniques')}</a></nav>`;
const NEXT = `<div class="fm-next"><a href="/namadij">${t('نماذج امتحانات سابقة', 'Sujets d’anciens concours')}</a><a href="/">${t('المباريات المفتوحة الآن', 'Concours ouverts')}</a><a href="/articles">${t('نصائح للمباريات', 'Conseils pour les concours')}</a></div>`;
const PICTO = { num: '2 4 8', let: 'A C E', log: '∴', cal: '25%', att: 'b d p' };
const card = (x) => `<a class="psy-c sv-${x.c}" href="${ROOT}/${x.id}"><span aria-hidden="true">${PICTO[x.k] || C.cellSvg({ s: 3, n: 3, f: 1, t: 0 })}</span><span><b>${t2(x.n)}</b><small>${t2(INFO[x.k].d)}</small><em data-psy-best="${x.k}"></em></span></a>`;
const psy = (kind) => `<section class="card" id="psy" data-kind="${kind}" aria-label="${t('التمرين', 'Exercice')}">${NOJS}</section>`;

// المباريات المنشورة فالموقع اللي كتذكر هاد الاختبارات: اللائحة كتتحدث بوحدها مع كل مباراة جديدة
const MENTION = /سيكو[\s-]?تقني|psycho-?\s?techni/i;
function jobsSection(nowTs) {
  const rows = seo.listedJobs(seo.loadJobs(), nowTs).filter((r) => MENTION.test(JSON.stringify(r.job))).slice(0, 8);
  if (!rows.length) return '';
  return `<h2 class="cv-h2">${t('مباريات في الموقع تذكر الاختبارات السيكوتقنية', 'Concours du site qui mentionnent des tests psychotechniques')}</h2>
      <div class="card fm-info">${rows.map(({ job }) => `<p><a href="/job/${esc(encodeURIComponent(job.id))}" lang="ar" dir="rtl">${esc(job.title)}</a></p>`).join('')}</div>`;
}

const FAQ = [
  [['هل تتجدد الأسئلة؟', 'Les questions changent-elles ?'], ['نعم. تمرين اليوم يتغير كل يوم، والأسئلة في باقي التمارين تولد من جديد في كل محاولة وفق قواعد مضبوطة. ونتحقق آليا من أن لكل سؤال جوابا صحيحا واحدا بين الاختيارات.', 'Oui. La série du jour change chaque jour et, ailleurs, les questions sont générées à chaque essai selon des règles précises. Un contrôle automatique vérifie que chaque question n’a qu’une seule bonne réponse parmi les options.']],
  [['هل يفيد التدريب فعلا؟', 'S’entraîner est-il vraiment utile ?'], ['نعم، لكن في حدود. تبين الدراسات أن النتيجة تتحسن في المتوسط عند إعادة هذا النوع من الاختبارات، ثم يستقر التحسن بعد محاولات قليلة. الفائدة الأساسية هي معرفة أنواع الأسئلة وتنظيم الوقت.', 'Oui, dans certaines limites. Les études montrent un gain moyen lorsque l’on repasse ce type de tests, puis une stabilisation après quelques essais. L’intérêt principal est de connaître les types de questions et de gérer son temps.']],
  [['هل تحفظون نتائجي؟', 'Mes résultats sont-ils enregistrés ?'], ['تبقى نتائجك في جهازك فقط، ولا نرسلها إلى خوادمنا. تختفي إذا مسحت بيانات المتصفح.', 'Vos scores restent uniquement sur votre appareil et ne nous sont pas envoyés. Ils disparaissent si vous effacez les données du navigateur.']],
  [['هل كل المباريات فيها اختبار سيكوتقني؟', 'Tous les concours comportent-ils un test psychotechnique ?'], ['لا. كثير من المباريات تعتمد اختبارات كتابية وشفوية فقط. راجع الإعلان، ثم تدرب على <a href="/namadij">نماذج الامتحانات السابقة</a> إذا كان الاختبار كتابيا.', 'Non. Beaucoup de concours reposent seulement sur des épreuves écrites et orales. Lisez l’avis, puis entraînez-vous sur les <a href="/namadij">sujets d’anciens concours</a> si l’épreuve est écrite.']]
];

function renderHub(base, nowTs) {
  return layout(base, ROOT, {
    stats: true, nav: 'nmd', css: CSS, js: JS,
    title: t('الاختبارات السيكوتقنية: تمارين مجانية مع التصحيح للمباريات بالمغرب', 'Tests psychotechniques gratuits et corrigés pour les concours au Maroc'),
    description: t('تدرب على الاختبارات السيكوتقنية: متتاليات، مصفوفات أشكال، منطق، حساب ذهني وتركيز. تمرين جديد كل يوم، ثلاثة مستويات، وشرح لكل جواب.', 'Entraînez-vous aux tests psychotechniques : suites, matrices, logique, calcul mental, attention. Une série nouvelle chaque jour, trois niveaux, chaque réponse expliquée.'),
    body: `    <section class="cvh dhero">
      <div class="cvh-in"><div>
        <span class="cvh-badge">${t('<b>6</b> أنواع · <b>3</b> مستويات · تمرين جديد كل يوم', '<b>6</b> types · <b>3</b> niveaux · une série nouvelle chaque jour')}</span>
        <h1>${t('تدرب على <em>الاختبارات السيكوتقنية</em>', 'Entraînez-vous aux <em>tests psychotechniques</em>')}</h1>
        <p class="lead">${t('منطق، متتاليات، أشكال، حساب وتركيز: أسئلة مبنية على قواعد معروفة في البحث العلمي، مع شرح كل جواب.', 'Logique, suites, figures, calcul et attention : des questions construites sur des règles issues de la recherche, avec l’explication de chaque réponse.')}</p>
        <div class="cvh-cta"><a class="cvb gold" href="${ROOT}/quotidien">${t('تمرين اليوم', 'Série du jour')}</a><a class="cvb ghost" href="${ROOT}/test-blanc">${t('امتحان تجريبي بالوقت', 'Test blanc chronométré')}</a></div>
        <p class="psy-day" data-psy-day></p>
      </div></div>
    </section>
    <div class="cvw psy">
      <h2 class="cv-h2">${t('اختر نوع التمرين', 'Choisissez un type d’exercice')}</h2>
      <div class="psy-cs">${C.TYPES.map(card).join('')}</div>
      <h2 class="cv-h2">${t('كيف تستعد؟', 'Comment se préparer ?')}</h2>
      <div class="psy-two"><div class="card"><ol>
        <li>${t('ابدأ بطريقة "تعلم" في كل نوع: يظهر الشرح مباشرة بعد جوابك.', 'Commencez chaque type en mode « Apprendre » : l’explication s’affiche juste après votre réponse.')}</li>
        <li>${t('عندما تفهم القواعد، انتقل إلى طريقة "امتحان" لتتعود على الوقت.', 'Une fois les règles comprises, passez en mode « Examen » pour vous habituer au temps.')}</li>
        <li>${t('أنجز <a href="' + ROOT + '/quotidien">تمرين اليوم</a> بانتظام: دقائق قليلة كل يوم أفضل من ساعات في الليلة الأخيرة.', 'Faites régulièrement la <a href="' + ROOT + '/quotidien">série du jour</a> : quelques minutes par jour valent mieux que des heures la veille.')}</li>
        <li>${t('قبل المباراة بأيام، جرب <a href="' + ROOT + '/test-blanc">الامتحان التجريبي</a> كاملا دون توقف.', 'Quelques jours avant le concours, faites un <a href="' + ROOT + '/test-blanc">test blanc</a> complet, sans interruption.')}</li>
      </ol></div></div>
      ${jobsSection(nowTs || Date.now())}
      <h2 class="cv-h2">${t('أسئلة متكررة', 'Questions fréquentes')}</h2>
      <div class="card faq">
${FAQ.map((q) => `        <details><summary>${t2(q[0])}</summary><p>${t(q[1][0], q[1][1])}</p></details>`).join('\n')}
      </div>
      <h2 class="cv-h2">${t('المراجع العلمية', 'Références scientifiques')}</h2>
      ${refs(Object.keys(REFS))}
      <p class="dlegal">${NOTE}</p>
      ${NEXT}
    </div>`
  });
}

// مثال محلول: نفس السؤال ديما (بذرة ثابتة)
function example(k) {
  const q = C.question(k, 2, 'exemple'), both = (f) => t(f(0), f(1));
  return `<div class="card psy-ex"><h3>${t('مثال محلول', 'Exemple corrigé')}</h3>${both((l) => C.stem(q, l))}
        <div class="psy-ans"><span>${t('الجواب:', 'Réponse :')}</span> ${both((l) => q.o[q.a][l])}</div><p>${both((l) => q.why[l])}</p></div>`;
}

function render(id, base) {
  const x = typeOf(id), e = !x && EXAMS[id];
  const others = C.TYPES.filter((y) => y !== x);
  if (e) {
    return layout(base, ROOT + '/' + id, {
      stats: true, nav: 'nmd', css: CSS, js: JS, title: t2(e.title), description: t2(e.d),
      body: `    <div class="cvw psy">
      <div class="dtop">${crumbs}<h1>${t2(e.n)}</h1><p>${t2(e.d)}</p></div>
      ${psy(e.kind)}
      <h2 class="cv-h2">${t('تدرب على نوع واحد', 'Travailler un seul type')}</h2>
      <div class="psy-cs">${others.map(card).join('')}</div>
      <p class="dlegal">${NOTE}</p>
      ${NEXT}
    </div>`
    });
  }
  const I = INFO[x.k];
  return layout(base, ROOT + '/' + id, {
    stats: true, nav: 'nmd', css: CSS, js: JS,
    title: t(`${esc(x.n[0])}: تمارين سيكوتقنية مع الشرح`, `${esc(x.n[1])} : exercices psychotechniques corrigés`),
    description: t(`${esc(I.d[0])} ثلاثة مستويات، أسئلة جديدة في كل محاولة، وشرح لكل جواب. مجانا.`, `${esc(I.d[1])} Trois niveaux, questions nouvelles à chaque essai, réponses expliquées. Gratuit.`),
    body: `    <div class="cvw psy">
      <div class="dtop">${crumbs}<h1>${t2(x.n)}</h1><p>${t2(I.d)}</p></div>
      ${psy(x.k)}
      <h2 class="cv-h2">${t('الطريقة', 'La méthode')}</h2>
      <div class="psy-two">
        <div class="card"><p>${t(I.what[0], I.what[1])}</p><ol>${I.how.map((h) => `<li>${t(h[0], h[1])}</li>`).join('')}</ol></div>
        ${example(x.k)}
      </div>
      <h2 class="cv-h2">${t('كيف بنينا هذه الأسئلة؟', 'Comment ces questions sont-elles construites ?')}</h2>
      <div class="card fm-info"><p>${t(I.sci[0], I.sci[1])}</p></div>
      ${I.refs.length ? refs(I.refs) : ''}
      <h2 class="cv-h2">${t('تمارين أخرى', 'Autres exercices')}</h2>
      <div class="psy-cs">${others.map(card).join('')}</div>
      <p class="dlegal">${NOTE} ${t('وجدت خطأ في سؤال؟ <a href="/contact.html">أخبرنا</a>.', 'Une erreur dans une question ? <a href="/contact.html">Signalez-la</a>.')}</p>
      ${NEXT}
    </div>`
  });
}

module.exports = { find, renderHub, render, PATHS, REFS, MENTION };
