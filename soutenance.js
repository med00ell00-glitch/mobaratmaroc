'use strict';

// كل ما يحتاجه الطالب للمناقشة: /soutenance (الخطوات)، /soutenance/modakkira (البحث فـ Word)،
// /soutenance/maraji3 (المراجع)، /soutenance/lista (لائحة التحقق وأسئلة اللجنة)
const T = require('./public/thesis-model');
const R = require('./public/ref-model');
const { layout, t, t2, ICON_DL } = require('./documents');

const CSS = ['soutenance.css'];
const PATHS = ['/soutenance', '/soutenance/modakkira', '/soutenance/maraji3', '/soutenance/lista'];
const LEGAL = t('هذه أدوات مساعدة أعدها الموقع وليست نماذج رسمية لأي جامعة. إذا كانت كليتك تفرض دليلا أو نموذجا خاصا بها فاتبعه أولا. المضمون تكتبه أنت وتتحمل مسؤوليته.',
  'Ces outils d’aide sont préparés par notre site et ne sont ceux d’aucune université. Si votre établissement impose un guide ou un modèle, suivez-le d’abord. Le contenu est le vôtre et sous votre responsabilité.');
const KEEP = `<div class="hint"><b>${t('لا نحفظ أي شيء.', 'Rien n’est enregistré.')}</b> ${t('ما تكتبه لا يصل إلينا ولا يبقى في هذا الجهاز: يُمسح كل شيء عند إغلاق الصفحة، فحمّل ملفك قبل الخروج.', 'Ce que vous écrivez ne nous parvient pas et ne reste pas sur cet appareil : tout s’efface à la fermeture de la page. Téléchargez votre fichier avant de partir.')}</div>`;
const NOTES = `<div class="note" id="inAppNote" hidden>${t('أنت داخل تطبيق قد يمنع تحميل الملفات. قبل أن تبدأ، افتح القائمة (⋮ أو …) واختر «فتح في المتصفح».', 'Vous êtes dans une application qui peut bloquer les téléchargements. Avant de commencer, ouvrez le menu (⋮ ou …) puis « Ouvrir dans le navigateur ».')}</div>
      <noscript><div class="note">${t('تحتاج هذه الأداة إلى تفعيل JavaScript في المتصفح.', 'Cet outil nécessite JavaScript.')}</div></noscript>`;
const TOAST = '<div class="toast" id="docToast" role="status" aria-live="polite"></div>';
const top = (h1, p, name) => `<div class="dtop">
        <nav class="crumbs" aria-label="${t('مسار التصفح', 'Fil d’Ariane')}"><a href="/soutenance">${t('التحضير للمناقشة', 'Préparer sa soutenance')}</a> › ${name}</nav>
        <h1>${h1}</h1>
        <p>${p}</p>
      </div>`;
const opts = (key, list, cls) => `<div class="chips${cls || ''}">${list.map((o) => `<button type="button" data-opt="${key}" data-val="${o[0]}">${o[1]}</button>`).join('')}</div>`;
const lab = (a, b) => `<label class="l">${t(a, b)}</label>`;
const faq = (L) => `<h2 class="cv-h2">${t('أسئلة متكررة', 'Questions fréquentes')}</h2>
      <div class="card faq">
${L.map((q) => `        <details><summary>${t(q[0][0], q[0][1])}</summary><p>${t(q[1][0], q[1][1])}</p></details>`).join('\n')}
      </div>`;

/* ---------- /soutenance ---------- */
const STEPS = [
  [['اطلب التدريب أو الإذن بالبحث الميداني', 'Demandez votre stage ou l’accès au terrain'], ['رسائل وطلبات جاهزة بالعربية والفرنسية، بصيغة PDF أو Word.', 'Lettres et demandes prêtes, en français et en arabe, en PDF ou Word.'], [['/documents', 'الوثائق الجاهزة', 'Documents prêts', 1]]],
  [['جهز ملف البحث في Word', 'Préparez votre mémoire dans Word'], ['غلاف وشكر وملخص وفهرس وعناوين مرقمة تلقائيا. تملأ المعلومات وتختار التصميم، ثم تكتب بحثك في ملف مرتب من البداية.', 'Page de garde, remerciements, résumé, sommaire et titres numérotés automatiquement. Vous remplissez, choisissez le plan, puis vous rédigez dans un fichier déjà en ordre.'], [['/soutenance/modakkira', 'ابدأ ملف البحث', 'Commencer mon mémoire', 1]]],
  [['قدم نتائجك في جداول ومبيانات', 'Présentez vos résultats en tableaux et graphiques'], ['اكتب الأرقام ويحسب الموقع المجاميع والنسب، ثم حمّل الجدول أو المبيان.', 'Saisissez vos chiffres : totaux et pourcentages sont calculés, puis téléchargez le tableau ou le graphique.'], [['/tableaux', 'اصنع جدولا أو مبيانا', 'Créer un tableau', 1]]],
  [['نسق المراجع', 'Mettez vos références en forme'], ['كتاب أو مقال أو موقع أو نص قانوني: يخرج المرجع مكتوبا بطريقة APA أو ISO 690 أو بالطريقة المتداولة في الهوامش.', 'Livre, article, site ou texte de loi : la référence sort en APA, en ISO 690 ou en forme classique de note.'], [['/soutenance/maraji3', 'نسق مراجعي', 'Mettre en forme', 1]]],
  [['حضر عرض PowerPoint', 'Préparez votre PowerPoint'], ['شرائح مرتبة للإجازة والماستر والدكتوراه مع نصيحة في كل شريحة، ومؤقت للتمرن.', 'Diapositives ordonnées pour la licence, le master et le doctorat, avec un conseil sur chacune et un minuteur pour répéter.'], [['/presentations/monaqachat-master', 'الماستر', 'Master', 1], ['/presentations/monaqachat-ijaza', 'الإجازة', 'Licence', 1], ['/presentations/monaqachat-doctorat', 'الدكتوراه', 'Doctorat', 1], ['/presentations/3ard-tadrib', 'التدريب', 'Stage', 1]]],
  [['تحقق من كل شيء وتمرن على الأسئلة', 'Vérifiez tout et entraînez-vous aux questions'], ['لائحة ما قبل المناقشة ويومها، والأسئلة التي تطرحها اللجان غالبا مع طريقة الجواب.', 'Liste de contrôle avant et le jour J, et questions fréquentes des jurys avec la façon d’y répondre.'], [['/soutenance/lista', 'لائحة التحقق والأسئلة', 'Liste et questions', 1]]]
];
function renderHub(base) {
  return layout(base, PATHS[0], {
    stats: true, nav: 'pres', css: CSS, js: [],
    title: t('التحضير للمناقشة: ملف البحث في Word والمراجع والعرض', 'Préparer sa soutenance : mémoire Word, références, PowerPoint'),
    description: t('كل ما يحتاجه طالب الإجازة والماستر والدكتوراه للمناقشة مجانا: ملف بحث منظم في Word، تنسيق المراجع، جداول، عرض PowerPoint، وأسئلة اللجنة.', 'Tout pour la soutenance de licence, master ou doctorat, gratuitement : mémoire structuré dans Word, références, tableaux, PowerPoint et questions du jury.'),
    body: `    <section class="cvh dhero">
      <div class="cvh-in"><div>
        <span class="cvh-badge">${t('<b>مجاني</b> · دون تسجيل', '<b>Gratuit</b> · sans inscription')}</span>
        <h1>${t('من أول صفحة إلى <em>يوم المناقشة</em>', 'De la première page au <em>jour de la soutenance</em>')}</h1>
        <p class="lead">${t('ست خطوات لطلبة الإجازة والماستر والدكتوراه. كل أداة تعمل في الهاتف والحاسوب، بالعربية والفرنسية، ولا يصل إلينا أي شيء مما تكتبه. نساعدك في الشكل والترتيب، والمضمون عملك أنت.',
    'Six étapes pour la licence, le master et le doctorat. Chaque outil marche sur téléphone et ordinateur, en français et en arabe, et rien de ce que vous écrivez ne nous parvient. Nous aidons pour la forme et l’organisation ; le contenu reste votre travail.')}</p>
      </div></div>
    </section>
    <div class="cvw">
      <ol class="steps">
${STEPS.map((s) => `        <li><div class="step"><div><h2>${t(...s[0])}</h2><p>${t(...s[1])}</p><div class="lk">${s[2].map((l) => `<a${l[3] ? ' class="main"' : ''} href="${l[0]}">${t(l[1], l[2])}</a>`).join('')}</div></div></div></li>`).join('\n')}
      </ol>
      ${faq([
    [['هل يكتب الموقع البحث بدلا مني؟', 'Le site rédige-t-il le mémoire à ma place ?'], ['لا. نقدم لك ملفا منظما وإرشادات قصيرة في كل جزء، والبحث والأفكار والنتائج عملك أنت.', 'Non. Nous donnons un fichier organisé et de courts conseils dans chaque partie. La recherche, les idées et les résultats sont les vôtres.']],
    [['كليتي عندها نموذج خاص، ماذا أفعل؟', 'Ma faculté a son propre modèle, que faire ?'], ['اتبع نموذج كليتك أولا، واستعمل هنا ما ينقصك: المراجع أو الجداول أو العرض أو أسئلة اللجنة.', 'Suivez d’abord le modèle de votre faculté, et utilisez ici ce qui vous manque : références, tableaux, PowerPoint ou questions du jury.']],
    [['هل تحفظون ما أكتبه؟', 'Gardez-vous ce que j’écris ?'], ['لا. تُنشأ الملفات داخل جهازك ويُمسح كل شيء عند إغلاق الصفحة، لذلك حمّل ملفك قبل الخروج.', 'Non. Les fichiers sont créés sur votre appareil et tout s’efface à la fermeture. Téléchargez donc avant de partir.']]
  ])}
      <p class="dlegal">${LEGAL}</p>
    </div>`
  });
}

/* ---------- /soutenance/modakkira ---------- */
const COLORS = ['#12315c', '#0b5b46', '#7a1f2b', '#4a2f6b', '#8a5a12', '#1f2933'];
function renderThesis(base) {
  const btn = (act, cls, label) => `<button type="button" class="cvb ${cls}" data-act="${act}">${label}</button>`;
  const sec = (h, p, body) => `<div class="card scard"><h2>${t(...h)}</h2>${p ? `<p>${t(...p)}</p>` : ''}${body}</div>`;
  const check = (k, a, b) => `<label class="dchk"><input type="checkbox" id="t_${k}">${t(a, b)}</label>`;
  return layout(base, PATHS[1], {
    nav: 'pres', css: ['deck-studio.css'].concat(CSS), js: ['thesis-model.js', 'doc-word.js', 'thesis-word.js', 'thesis-studio.js'],
    title: t('نموذج بحث التخرج في Word: غلاف وفهرس وترقيم', 'Modèle de mémoire Word : page de garde, sommaire, plan'),
    description: t('ملف Word منظم لبحث الإجازة أو رسالة الماستر أو الدكتوراه أو تقرير التدريب: غلاف وشكر وملخص وفهرس وعناوين مرقمة. املأ وحمّل مجانا.', 'Fichier Word structuré pour mémoire de licence, master, thèse ou rapport de stage : page de garde, résumé, sommaire et titres numérotés. Gratuit.'),
    body: `    <div class="cvw">
      ${top(t('ملف البحث في Word، منظم من البداية', 'Votre mémoire dans Word, structuré dès le départ'), t('املأ الغلاف، رتب العناوين، ثم حمّل ملف Word واكتب بحثك فيه. الفهرس والترقيم جاهزان.', 'Remplissez la page de garde, organisez vos titres, puis rédigez dans le fichier Word. Sommaire et numérotation sont prêts.'), t('ملف البحث', 'Mémoire'))}
      ${NOTES}
      <div class="studio" id="thesis">
        <div class="ed">
          ${sec(['1. نوع البحث ولغته', '1. Type et langue'], null, `${opts('type', T.TYPES.map((x) => [x.id, t2(x.n)]))}${lab('لغة البحث', 'Langue du document')}${opts('lang', [['ar', 'العربية'], ['fr', 'Français']])}`)}
          ${sec(['2. الغلاف', '2. Page de garde'], ['الخانات الاختيارية الفارغة لا تظهر في الملف.', 'Les champs facultatifs vides n’apparaissent pas.'], `<div id="tCover"></div>
            ${lab('شعار مؤسستك (اختياري، من جهازك)', 'Logo de votre établissement (facultatif, depuis votre appareil)')}
            <div class="tlogos"><span id="tLogos"></span><label class="tfile" id="tLogoAdd">${t('+ اختر صورة', '+ Choisir une image')}<input type="file" id="tLogo" accept="image/*" aria-label="${t('اختر صورة الشعار', 'Choisir le logo')}"></label></div>`)}
          ${sec(['3. تصميم البحث', '3. Plan du travail'], ['اختر تصميما للبداية ثم غيّر العناوين كما تريد. المقدمة والخاتمة والمراجع تضاف وحدها.', 'Partez d’un plan puis changez les titres librement. Introduction, conclusion et références sont ajoutées automatiquement.'], `${opts('plan', T.PLANS.map((x) => [x.id, t2(x.n)]))}<div id="tRows"></div>`)}
          ${sec(['4. الصفحات الأولى والأخيرة', '4. Pages liminaires et finales'], ['اختر ما تطلبه كليتك. ما تتركه فارغا يظهر مكانه إرشاد قصير.', 'Cochez ce que demande votre établissement. Un court conseil remplace ce que vous laissez vide.'], '<div id="tParts"></div>')}
          ${sec(['5. الشكل', '5. Mise en forme'], ['الاختيارات الأولية هي الأكثر تداولا. راجع دليل كليتك.', 'Les réglages de départ sont les plus courants. Vérifiez le guide de votre établissement.'], `
            ${lab('الغلاف', 'Page de garde')}${opts('look', [['lines', t('خطان', 'Filets')], ['frame', t('إطار', 'Cadre')], ['band', t('شريط ملون', 'Bandeau')]])}
            ${lab('اللون', 'Couleur')}<div class="kcol">${COLORS.map((c, i) => `<button type="button" data-color="${c}" style="background:${c}" aria-label="${t('اللون', 'Couleur')} ${i + 1}"></button>`).join('')}<label title="${t('لون آخر', 'Autre couleur')}"><input type="color" id="tColor" value="#12315c" aria-label="${t('لون آخر', 'Autre couleur')}"></label></div>
            <div class="r2"><div>${lab('الخط', 'Police')}${opts('font', [['amiri', 'Times New Roman'], ['plex', 'Arial']])}</div><div>${lab('حجم الخط', 'Taille')}${opts('size', [[12, '12'], [13, '13'], [14, '14'], [16, '16']])}</div></div>
            ${lab('المسافة بين السطور', 'Interligne')}${opts('line', [[1.15, '1,15'], [1.5, '1,5'], [2, '2']])}
            ${check('bind', 'هامش إضافي للتجليد (1 سم)', 'Marge de reliure en plus (1 cm)')}
            ${check('demo', 'إضافة مثال لجدول وشكل مرقمين', 'Ajouter un exemple de tableau et de figure numérotés')}
            ${check('bare', 'ملف فارغ دون نصوص الإرشاد [ ]', 'Fichier vierge, sans les conseils [ ]')}`)}
          <div class="card ddl">
            <div class="row">${btn('word', 'word', ICON_DL + t('تحميل ملف Word', 'Télécharger le fichier Word'))}</div>
            <div class="hint">${t('بعد الكتابة في Word، اضغط بالزر الأيمن على الفهرس واختر «تحديث الحقل» لتتحدث العناوين وأرقام الصفحات. وعنوان جديد يأخذ رقمه تلقائيا إذا اخترت له نمط «عنوان».', 'Après la rédaction, faites un clic droit sur le sommaire puis « Mettre à jour les champs » pour actualiser titres et pages. Un nouveau titre se numérote seul avec un style « Titre ».')}</div>
            ${KEEP}
            <div style="margin-top:10px">${btn('wipe', 'red sm', t('مسح كل شيء', 'Tout effacer'))}</div>
          </div>
        </div>
        <div class="pv" id="pv">
          <div class="card pv-bar">
            <button type="button" class="cvb line sm pv-close" data-act="close">${t('✕ رجوع', '✕ Retour')}</button>
            <span class="pages" id="pgCount"></span><span class="grow"></span>
            ${btn('word', 'word sm', ICON_DL + 'Word')}
          </div>
          <div class="pv-stage" id="pvStage" tabindex="0" role="region" aria-label="${t('معاينة صفحات البحث', 'Aperçu des pages')}"><div class="pv-scale" id="pvScale"><div id="sheetHost" class="sheet-host" style="box-shadow:none"></div></div></div>
        </div>
      </div>
      <p class="dlegal">${LEGAL}</p>
      ${faq([
    [['كيف أضيف فصلا أو جدولا بعد التحميل؟', 'Comment ajouter un chapitre ou un tableau ensuite ?'], ['اكتب العنوان واختر نمط «عنوان 1» أو «عنوان 2» من شريط الأنماط في Word: يأخذ رقمه وحده. وللجدول أو الشكل استعمل «مراجع» ثم «إدراج تسمية توضيحية».', 'Écrivez le titre et appliquez le style « Titre 1 » ou « Titre 2 » : il se numérote seul. Pour un tableau ou une figure : onglet Références, puis « Insérer une légende ».']],
    [['كيف أحذف نصوص الإرشاد دفعة واحدة؟', 'Comment supprimer tous les conseils d’un coup ?'], ['كلها بنمط واحد اسمه «إرشاد (يحذف)»: من لوحة الأنماط اختر «تحديد كل المثيلات» ثم احذفها. أو حمّل الملف دون إرشادات.', 'Ils partagent un style nommé « Aide (à supprimer) » : dans le volet Styles, « Sélectionner toutes les occurrences », puis supprimez. Ou téléchargez le fichier vierge.']],
    [['أين أكتب الفصول؟', 'Où rédiger les chapitres ?'], ['في ملف Word بعد التحميل، فهناك تحفظ عملك وتتابعه. واحتفظ دائما بنسخة ثانية في مفتاح USB أو في بريدك.', 'Dans le fichier Word téléchargé, où votre travail est enregistré. Gardez toujours une deuxième copie sur une clé USB ou dans votre messagerie.']]
  ])}
      <p class="dlegal">${t('الخطوة الموالية: <a href="/soutenance/maraji3">تنسيق المراجع</a> أو <a href="/soutenance">كل الخطوات</a>.', 'Étape suivante : <a href="/soutenance/maraji3">les références</a> ou <a href="/soutenance">toutes les étapes</a>.')}</p>
    </div>
    <div class="mbar">
      ${btn('open', 'line sm', t('معاينة', 'Aperçu'))}
      ${btn('word', 'word sm', ICON_DL + 'Word')}
    </div>
    ${TOAST}`
  });
}

/* ---------- /soutenance/maraji3 ---------- */
function renderRefs(base) {
  return layout(base, PATHS[2], {
    nav: 'pres', css: CSS, js: ['ref-model.js', 'doc-word.js', 'thesis-word.js', 'ref-studio.js'],
    title: t('تنسيق المراجع بطريقة APA و ISO 690 مجانا', 'Générateur de références APA 7 et ISO 690 gratuit'),
    description: t('املأ معلومات الكتاب أو المقال أو الموقع أو القانون، واحصل على المرجع مكتوبا بطريقة APA أو ISO 690 أو بالطريقة العربية، مع الإحالة داخل النص ولائحة في Word.', 'Livre, article, site, thèse ou loi : obtenez la référence en APA 7 ou ISO 690, l’appel dans le texte et la bibliographie dans Word.'),
    body: `    <div class="cvw">
      ${top(t('تنسيق المراجع', 'Mise en forme des références'), t('اختر نوع المرجع واملأ ما لديك من معلومات. ننظمها لك، وعليك التأكد من صحتها من المصدر نفسه.', 'Choisissez le type et remplissez ce que vous avez. Nous mettons en forme ; vérifiez les informations à la source.'), t('المراجع', 'Références'))}
      ${NOTES}
      <div class="rfs" id="refs">
        <div>
          <div class="card scard">
            ${lab('الطريقة (اختر واحدة لكل البحث)', 'Style (un seul pour tout le travail)')}${opts('style', R.STYLES.map((s) => [s[0], Array.isArray(s[1]) ? t2(s[1]) : s[1]]))}
            ${lab('نوع المرجع', 'Type de source')}${opts('type', R.TYPES.map((x) => [x[0], t2(x[1])]))}
            ${lab('لغة المرجع', 'Langue de la source')}${opts('lang', [['', t('تلقائيا', 'Automatique')], ['ar', 'العربية'], ['fr', 'Français'], ['en', 'English']])}
            <div class="dgrid" id="rForm"></div>
          </div>
          <div class="card scard">
            <h2>${t('المرجع', 'La référence')}</h2>
            <div class="rfout empty" id="rOut" aria-live="polite" style="margin-top:8px"></div>
            <div class="hint" id="rCite" hidden>${t('داخل النص: ', 'Dans le texte : ')}<bdi id="rCiteT"></bdi></div>
            <div class="rbtn"><button type="button" class="cvb green sm" id="rAdd"></button><button type="button" class="cvb soft sm" id="rCopyOne">${t('نسخ المرجع', 'Copier la référence')}</button><button type="button" class="cvb soft sm" id="rCopyCite">${t('نسخ الإحالة', 'Copier l’appel')}</button><button type="button" class="cvb line sm" id="rClear">${t('إفراغ الخانات', 'Vider les champs')}</button></div>
          </div>
        </div>
        <div>
          <div class="card scard">
            <h2>${t('لائحة المراجع', 'Bibliographie')} (<span id="rN">0</span>)</h2>
            <p>${t('مرتبة أبجديا، والمراجع العربية أولا.', 'Classée par ordre alphabétique, sources arabes en premier.')}</p>
            <div class="rbtn" id="rTools" hidden style="margin:0 0 12px"><button type="button" class="cvb word sm" id="rWord">${ICON_DL}Word</button><button type="button" class="cvb green sm" id="rCopyAll">${t('نسخ اللائحة كلها', 'Copier toute la liste')}</button><button type="button" class="cvb red sm" id="rWipe">${t('مسح الكل', 'Tout effacer')}</button></div>
            <ul class="rfl" id="rList"></ul>
            ${KEEP}
          </div>
        </div>
      </div>
      ${faq([
    [['أي طريقة أختار؟', 'Quel style choisir ?'], ['اسأل أستاذك المشرف أولا. تستعمل APA كثيرا في العلوم الإنسانية والتربية والتدبير، و ISO 690 معيار دولي عام، وتستعمل الهوامش كثيرا في القانون والآداب. المهم أن تحافظ على طريقة واحدة.', 'Demandez d’abord à votre encadrant. APA est très utilisé en sciences humaines, éducation et gestion ; ISO 690 est une norme internationale générale ; les notes de bas de page sont fréquentes en droit et en lettres. L’essentiel est de garder un seul style.']],
    [['كيف أكتب اسم المؤلف؟', 'Comment écrire l’auteur ?'], ['النسب ثم فاصلة ثم الاسم: «بنعلي، محمد». وإذا كان المؤلف مؤسسة فاكتب اسمها دون فاصلة. وإذا تعدد المؤلفون فاكتب كل واحد في سطر.', 'Nom, virgule, prénom : « Benali, Mohamed ». Pour un organisme, écrivez son nom sans virgule. Plusieurs auteurs : un par ligne.']],
    [['ماذا أفعل إذا لم أجد السنة أو المؤلف؟', 'Et s’il n’y a pas de date ou d’auteur ?'], ['اترك الخانة فارغة: يكتب «د.ت.» (دون تاريخ) مكان السنة، ويبدأ المرجع بالعنوان إذا غاب المؤلف.', 'Laissez le champ vide : « s.d. » (sans date) remplace l’année, et la référence commence par le titre s’il n’y a pas d’auteur.']]
  ])}
      <p class="dlegal">${LEGAL}</p>
      <p class="dlegal">${t('الخطوة الموالية: <a href="/presentations">عرض PowerPoint</a> أو <a href="/soutenance">كل الخطوات</a>.', 'Étape suivante : <a href="/presentations">le PowerPoint</a> ou <a href="/soutenance">toutes les étapes</a>.')}</p>
    </div>
    ${TOAST}`
  });
}

/* ---------- /soutenance/lista ---------- */
const CHECK = [
  [['قبل إيداع البحث', 'Avant le dépôt'], [
    ['العنوان في الغلاف مطابق للعنوان المسجل في الكلية.', 'Le titre de la page de garde est celui déclaré à l’établissement.'],
    ['اسم المشرف وأعضاء اللجنة وصفاتهم مكتوبة دون خطأ.', 'Les noms et qualités de l’encadrant et du jury sont exacts.'],
    ['الإشكالية مكتوبة بوضوح في المقدمة، والخاتمة تجيب عنها.', 'La problématique est claire dans l’introduction et la conclusion y répond.'],
    ['كل مرجع مذكور في النص موجود في لائحة المراجع، والعكس صحيح.', 'Chaque source citée figure dans la bibliographie, et inversement.'],
    ['كل اقتباس بين علامتي تنصيص ومعه مصدره.', 'Chaque citation est entre guillemets avec sa source.'],
    ['كل جدول وشكل له رقم وعنوان ومصدر، ومذكور في النص.', 'Chaque tableau et figure a un numéro, un titre, une source, et est cité dans le texte.'],
    ['تم تحديث الفهرس وأرقام الصفحات بعد آخر تعديل.', 'Le sommaire et les numéros de page sont à jour après la dernière modification.'],
    ['قرأ البحث شخص آخر لتصحيح اللغة والأخطاء المطبعية.', 'Une autre personne a relu le texte pour la langue et les coquilles.'],
    ['وافق المشرف على النسخة النهائية.', 'L’encadrant a validé la version finale.'],
    ['عدد النسخ وشكلها وأجل الإيداع كما تطلب الكلية.', 'Nombre d’exemplaires, format et date de dépôt conformes aux règles.']]],
  [['العرض', 'La présentation'], [
    ['مدة العرض معروفة، وتمرنت عليه بصوت مرتفع ثلاث مرات على الأقل مع حساب الوقت.', 'La durée est connue et l’exposé a été répété à voix haute au moins trois fois, chronomètre en main.'],
    ['العرض يركز على الإشكالية والمنهج والنتائج ولا يعيد كل البحث.', 'L’exposé se concentre sur la problématique, la méthode et les résultats, sans tout reprendre.'],
    ['نص الشرائح قصير وواضح من آخر القاعة.', 'Le texte des diapositives est court et lisible du fond de la salle.'],
    ['الأرقام في الشرائح مطابقة للأرقام في البحث.', 'Les chiffres des diapositives sont ceux du mémoire.'],
    ['شرائح إضافية جاهزة بعد شريحة الشكر للجواب عن الأسئلة.', 'Des diapositives de réserve sont prêtes après la dernière, pour les questions.']]],
  [['ليلة المناقشة', 'La veille'], [
    ['العرض في مفتاح USB وفي البريد الإلكتروني، بصيغتي PowerPoint و PDF.', 'La présentation est sur clé USB et par courriel, en PowerPoint et en PDF.'],
    ['نسخة مطبوعة من البحث مع علامات على الصفحات المهمة.', 'Un exemplaire imprimé avec des repères aux pages importantes.'],
    ['التاريخ والساعة والقاعة مؤكدة، والطريق إليها معروفة.', 'Date, heure et salle confirmées, trajet prévu.'],
    ['البطاقة الوطنية وبطاقة الطالب والوثائق المطلوبة في الحقيبة.', 'Carte nationale, carte d’étudiant et documents demandés dans le sac.'],
    ['اللباس محضر، ونوم كاف.', 'Tenue prête et sommeil suffisant.']]],
  [['يوم المناقشة', 'Le jour J'], [
    ['الوصول قبل الموعد بنصف ساعة على الأقل.', 'Arriver au moins trente minutes en avance.'],
    ['تجربة الحاسوب وجهاز العرض وفتح الملف قبل دخول اللجنة.', 'Tester ordinateur et projecteur, et ouvrir le fichier avant l’arrivée du jury.'],
    ['قلم وورقة لتسجيل أسئلة اللجنة وملاحظاتها.', 'Un stylo et du papier pour noter questions et remarques.'],
    ['قارورة ماء، والهاتف مغلق أو صامت.', 'De l’eau, et le téléphone éteint ou en silencieux.'],
    ['بداية بتحية اللجنة وشكرها، ونهاية بخلاصة قصيرة.', 'Commencer par saluer et remercier le jury, finir par une courte conclusion.']]]
];
const JURY = [
  [['الموضوع والإشكالية', 'Sujet et problématique'], [
    [['لماذا اخترت هذا الموضوع؟', 'Pourquoi avez-vous choisi ce sujet ?'], ['اذكر سببا علميا أولا (نقص في الدراسات أو مشكلة ملموسة)، ثم سببا شخصيا أو مهنيا في جملة واحدة.', 'Donnez d’abord une raison scientifique (manque d’études, problème concret), puis une raison personnelle ou professionnelle en une phrase.']],
    [['لخص بحثك في دقيقتين.', 'Résumez votre travail en deux minutes.'], ['احفظ ملخصا من خمس جمل: الموضوع، السؤال، المنهج، النتيجة الأهم، والفائدة منها.', 'Préparez cinq phrases : sujet, question, méthode, résultat principal, utilité.']],
    [['ما هي إشكاليتك بالضبط؟', 'Quelle est exactement votre problématique ?'], ['أعد صياغتها كسؤال واحد واضح دون قراءة، ثم بين كيف قسمتها إلى أسئلة فرعية.', 'Reformulez-la en une seule question claire, sans lire, puis montrez les questions secondaires.']],
    [['ما الجديد الذي أضافه بحثك؟', 'Qu’apporte votre travail de nouveau ?'], ['كن دقيقا ومتواضعا: ميدان لم يدرس، معطيات حديثة، مقارنة، أو حل عملي.', 'Soyez précis et modeste : terrain peu étudié, données récentes, comparaison ou solution pratique.']],
    [['لماذا هذا العنوان؟', 'Pourquoi ce titre ?'], ['اشرح كل كلمة أساسية فيه وعلاقتها بحدود البحث: الموضوع والمكان والزمان.', 'Expliquez chaque mot important et son lien avec les limites : objet, lieu, période.']]]],
  [['المفاهيم والمراجع', 'Concepts et sources'], [
    [['عرّف المفهوم الأساسي في بحثك.', 'Définissez le concept central de votre travail.'], ['قدم تعريفا واحدا اعتمدته، مع صاحبه وسبب اختياره، دون سرد كل التعاريف.', 'Donnez la définition retenue, son auteur et la raison de ce choix, sans énumérer toutes les autres.']],
    [['ما أهم مرجع اعتمدت عليه؟', 'Quelle est votre source la plus importante ?'], ['اختر مرجعا قرأته فعلا، واذكر فكرته الأساسية وكيف استعملتها.', 'Choisissez une source réellement lue, donnez son idée principale et l’usage que vous en avez fait.']],
    [['هل مراجعك حديثة وكافية؟', 'Vos sources sont-elles récentes et suffisantes ?'], ['بين التوازن بين المراجع الأساسية القديمة والدراسات الحديثة، واعترف بما لم تستطع الوصول إليه.', 'Montrez l’équilibre entre ouvrages de base et études récentes, et reconnaissez ce que vous n’avez pas pu consulter.']],
    [['فيم يختلف بحثك عن الدراسات السابقة؟', 'En quoi votre travail diffère-t-il des études antérieures ?'], ['اذكر دراسة أو دراستين بالاسم، ثم الفرق في الميدان أو المنهج أو النتيجة.', 'Citez une ou deux études, puis la différence de terrain, de méthode ou de résultat.']]]],
  [['المنهج والميدان', 'Méthode et terrain'], [
    [['لماذا هذا المنهج وليس غيره؟', 'Pourquoi cette méthode et pas une autre ?'], ['اربط المنهج بسؤال البحث: ماذا أردت أن تقيس أو تفهم؟ ثم اذكر حدوده.', 'Reliez la méthode à la question : que vouliez-vous mesurer ou comprendre ? Puis citez ses limites.']],
    [['كيف اخترت العينة؟ وهل تمثل المجتمع كله؟', 'Comment avez-vous choisi l’échantillon ? Est-il représentatif ?'], ['اشرح طريقة الاختيار والعدد. وإذا لم تكن العينة ممثلة فقل ذلك بوضوح ولا تعمم النتائج.', 'Expliquez la méthode et le nombre. Si l’échantillon n’est pas représentatif, dites-le et ne généralisez pas.']],
    [['كيف بنيت الاستمارة أو دليل المقابلة؟', 'Comment avez-vous construit le questionnaire ou le guide d’entretien ?'], ['بين علاقة كل محور بفرضية، واذكر هل جربت الأداة على عدد قليل قبل استعمالها.', 'Montrez le lien entre chaque axe et une hypothèse, et dites si l’outil a été testé avant usage.']],
    [['ما الصعوبات التي واجهتك؟', 'Quelles difficultés avez-vous rencontrées ?'], ['اذكر صعوبة أو اثنتين مع الحل الذي وجدته، دون شكوى.', 'Citez une ou deux difficultés avec la solution trouvée, sans vous plaindre.']],
    [['كيف احترمت سرية المشاركين؟', 'Comment avez-vous protégé les participants ?'], ['اذكر الموافقة وإخفاء الأسماء وطريقة حفظ المعطيات.', 'Mentionnez l’accord, l’anonymat et la conservation des données.']]]],
  [['النتائج', 'Résultats'], [
    [['ما أهم نتيجة توصلت إليها؟', 'Quel est votre résultat le plus important ?'], ['نتيجة واحدة، رقم أو مثال يثبتها، ثم معناها بالنسبة للإشكالية.', 'Un seul résultat, un chiffre ou un exemple qui le prouve, puis son sens pour la problématique.']],
    [['هل تحققت فرضياتك؟', 'Vos hypothèses sont-elles confirmées ?'], ['أجب عن كل فرضية: تحققت كليا أو جزئيا أو لم تتحقق. الفرضية غير المحققة نتيجة أيضا.', 'Répondez pour chacune : confirmée, en partie ou non. Une hypothèse rejetée est aussi un résultat.']],
    [['اشرح هذا الجدول أو المبيان.', 'Expliquez ce tableau ou ce graphique.'], ['اقرأ العنوان والوحدة، ثم أبرز ملاحظة واحدة، ثم فسرها. راجع كل جداولك قبل المناقشة.', 'Lisez le titre et l’unité, dégagez une observation, puis expliquez-la. Revoyez tous vos tableaux avant.']],
    [['ما حدود بحثك؟', 'Quelles sont les limites de votre travail ?'], ['العينة أو المدة أو المكان أو الأداة. ثم قل كيف يمكن تجاوزها في بحث آخر.', 'Échantillon, durée, lieu ou outil. Dites ensuite comment les dépasser.']],
    [['ما الفائدة العملية من نتائجك؟', 'À quoi servent concrètement vos résultats ?'], ['قدم توصية واحدة أو اثنتين قابلتين للتطبيق، ومن يمكنه تطبيقها.', 'Proposez une ou deux recommandations applicables et précisez qui peut les appliquer.']]]],
  [['ما بعد البحث وأسئلة صعبة', 'Suite et questions délicates'], [
    [['لو أعدت البحث اليوم، ماذا ستغير؟', 'Si c’était à refaire, que changeriez-vous ?'], ['اختر شيئا واحدا محددا في المنهج أو الميدان، وبين ماذا تعلمت منه.', 'Choisissez un point précis de la méthode ou du terrain et dites ce que vous en avez appris.']],
    [['ما آفاق هذا البحث؟', 'Quelles sont les perspectives ?'], ['سؤال جديد أظهرته النتائج، أو ميدان آخر، أو تعميق في مرحلة دراسية لاحقة.', 'Une question née des résultats, un autre terrain, ou un approfondissement dans un cycle suivant.']],
    [['لا أتفق مع هذه الفكرة، بماذا تجيب؟', 'Je ne suis pas d’accord avec cette idée. Que répondez-vous ?'], ['اشكر الأستاذ، أعد فكرته بكلماتك، ثم قدم حجتك بهدوء. وإذا كان محقا فاعترف واشرح كيف ستصحح.', 'Remerciez, reformulez l’objection, puis donnez votre argument avec calme. Si elle est juste, reconnaissez-la et dites comment corriger.']],
    [['سؤال لا تعرف جوابه: ماذا تفعل؟', 'Une question dont vous ignorez la réponse : que faire ?'], ['لا تخترع. قل إن هذا الجانب لم يشمله البحث، واقترح كيف يمكن دراسته. ويمكنك طلب إعادة السؤال إذا لم تفهمه.', 'N’inventez rien. Dites que ce point dépasse votre étude et proposez une piste. Vous pouvez demander de répéter la question.']]]]
];
const nQ = JURY.reduce((n, g) => n + g[1].length, 0);
function renderList(base) {
  return layout(base, PATHS[3], {
    stats: true, nav: 'pres', css: CSS, js: ['soutenance.js'],
    title: t(`أسئلة لجنة المناقشة وأجوبتها، ولائحة التحقق`, `Questions du jury de soutenance et liste de contrôle`),
    description: t(`${nQ} سؤالا تطرحها لجان مناقشة الإجازة والماستر والدكتوراه غالبا مع طريقة الجواب، ولائحة لما قبل الإيداع والعرض ويوم المناقشة.`, `${nQ} questions fréquentes des jurys de licence, master et doctorat avec des conseils de réponse, et une liste de contrôle jusqu’au jour J.`),
    body: `    <div class="cvw">
      ${top(t('لائحة المناقشة وأسئلة اللجنة', 'Liste de contrôle et questions du jury'), t('ضع علامة على كل ما أنجزته، ثم تمرن على الأسئلة بصوت مرتفع.', 'Cochez ce qui est fait, puis entraînez-vous aux questions à voix haute.'), t('اللائحة والأسئلة', 'Liste et questions'))}
      <section id="ckl" style="margin-top:14px">
        <div class="ckb"><i id="ckBar"></i></div>
        <div class="kops" style="display:flex;flex-wrap:wrap;gap:8px;align-items:center"><b id="ckN" role="status" style="flex:1"></b><button type="button" class="cvb soft sm" id="ckPrint">${t('طباعة اللائحة', 'Imprimer la liste')}</button><button type="button" class="cvb line sm" id="ckClear">${t('إزالة العلامات', 'Tout décocher')}</button></div>
${CHECK.map((g) => `        <div class="card ck"><h2>${t(...g[0])}</h2>${g[1].map((x) => `<label><input type="checkbox" autocomplete="off"><span>${t(...x)}</span></label>`).join('')}</div>`).join('\n')}
        <p class="dlegal">${t('العلامات لا تُحفظ: اطبع اللائحة إذا أردت الرجوع إليها.', 'Les coches ne sont pas enregistrées : imprimez la liste pour la garder.')}</p>
      </section>
      <section id="jury">
        <h2 class="cv-h2">${t(`${nQ} سؤالا متوقعا من اللجنة`, `${nQ} questions probables du jury`)}</h2>
        <div class="card qz">
          <p class="q" id="qzQ" aria-live="polite">${t('تمرن: أجب بصوت مرتفع في دقيقة واحدة.', 'Entraînement : répondez à voix haute en une minute.')}</p>
          <p class="a" id="qzA" hidden></p>
          <button type="button" class="cvb green" id="qzGo">${t('اسألني سؤالا', 'Posez-moi une question')}</button>
          <button type="button" class="cvb line" id="qzShow" hidden>${t('كيف أجيب؟', 'Comment répondre ?')}</button>
        </div>
${JURY.map((g) => `        <h3 style="margin:20px 0 8px;font-size:18px">${t(...g[0])}</h3>
        <div class="card faq">
${g[1].map((q) => `          <details><summary>${t(...q[0])}</summary><p>${t(...q[1])}</p></details>`).join('\n')}
        </div>`).join('\n')}
      </section>
      <p class="dlegal">${t('هذه أسئلة شائعة للتمرن، وكل لجنة تطرح أسئلتها حسب البحث. راجع أيضا ما كتبه المشرف من ملاحظات.', 'Ce sont des questions courantes pour s’entraîner ; chaque jury pose les siennes selon le travail. Relisez aussi les remarques de votre encadrant.')}</p>
      <p class="dlegal">${t('لم تحضر العرض بعد؟ <a href="/presentations">عروض PowerPoint جاهزة</a>، أو <a href="/soutenance">كل الخطوات</a>.', 'Présentation pas encore prête ? <a href="/presentations">Modèles PowerPoint</a>, ou <a href="/soutenance">toutes les étapes</a>.')}</p>
    </div>`
  });
}

const PAGES = { modakkira: renderThesis, maraji3: renderRefs, lista: renderList };
module.exports = { PATHS, PAGES, CHECK, JURY, renderHub };
