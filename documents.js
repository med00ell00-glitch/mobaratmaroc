'use strict';

// صفحات الوثائق الجاهزة: /documents (اللائحة) و /documents/:id (الاستوديو ديال كل وثيقة).
// النصوص ديال الوثائق فـ public/doc-models.js، والخدمة ديال المتصفح فـ public/doc-studio.js
const seo = require('./seo');
const M = require('./public/doc-models');

const { esc } = seo;
const t = (ar, fr) => '{{t:' + ar + '||' + fr + '}}';
const t2 = (pair) => t(esc(pair[0]), esc(pair[1]));
const pathOf = (d) => '/documents/' + d.id;
// الإحصائيات غير فصفحة اللائحة: الصفحات اللي كيكتب فيها الزائر ما فيها حتى سكريبت خارجي
const GTM = `  <script>
    window.dataLayer = window.dataLayer || [];
    dataLayer.push({ 'gtm.start': new Date().getTime(), event: 'gtm.js' });
  </script>
  <script async src="https://www.googletagmanager.com/gtm.js?id=GTM-TX38RWSL"></script>
`;
const ICON_DL = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11m-5-5 5 5 5-5M5 20h14"/></svg>';

function layout(base, pathname, o) {
  const html = seo.applyChrome(`<!DOCTYPE html>
<html lang="{{t:ar||fr}}" dir="{{t:rtl||ltr}}">
<head>
${o.stats ? GTM : ''}  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">
  <title>${o.title} - Mobaratmaroc</title>
  <meta name="description" content="${o.description}">
  <link rel="icon" type="image/png" sizes="48x48" href="/favicon-48.png">
  <link rel="icon" type="image/png" sizes="96x96" href="/favicon-96.png">
  <link rel="icon" type="image/png" sizes="192x192" href="/favicon-192.png">
  <link rel="apple-touch-icon" href="/apple-touch-icon.png">
  <!--mm:head-->
  <link rel="stylesheet" href="/cv-builder.css">
  <link rel="stylesheet" href="/doc-studio.css">
${(o.css || []).map((f) => `  <link rel="stylesheet" href="/${f}">\n`).join('')}</head>
<body>
  <!--mm:topbar:${o.nav || 'docs'}-->
  <main class="cvp">
${o.body}
  </main>
  <!--mm:footer:${o.nav || 'docs'}-->
  <div id="printRoot"></div>
${['save-file.js'].concat(o.js || ['doc-models.js', 'doc-word.js', 'doc-studio.js']).map((f) => `  <script src="/${f}" defer></script>\n`).join('')}</body>
</html>
`);
  const pick = (re) => (re.exec(html) || [])[1] || '';
  // العنوان والوصف فيهم ديجا esc، و seoHead كيدير esc مرة أخرى: كنحيدوها قبل
  const raw = (s) => s.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
  const head = seo.seoHead(base, pathname, {
    title: raw(pick(/<title>([^<]*)<\/title>/)),
    description: raw(pick(/<meta name="description" content="([^"]*)"/))
  });
  return html.replace('</head>', () => '  ' + head + '\n</head>');
}

const card = (d) => `        <a class="dcard${d.star ? ' star' : ''}" href="${pathOf(d)}">
          <div class="thumb" data-thumb="${d.id}" aria-hidden="true"></div>
          <div><h3>${t2(d.n)}</h3><p>${t2(d.d)}</p><span class="go">${t('املأ وحمّل', 'Remplir et télécharger')}</span></div>
        </a>`;

const LEGAL = t('هذه نماذج مساعدة كتبها الموقع، وليست وثائق رسمية ولا صادرة عن أي إدارة. راجع النص قبل التوقيع، وإذا كانت الإدارة تفرض نموذجا خاصا بها فاستعمل نموذجها.',
  'Ces modèles d’aide sont rédigés par notre site : ce ne sont pas des documents officiels et ils n’émanent d’aucune administration. Relisez le texte avant de signer et, si l’administration impose son propre formulaire, utilisez le sien.');

function renderHub(base) {
  const n = M.DOCS.length;
  return layout(base, '/documents', {
    stats: true,
    title: t('نماذج طلبات ووثائق إدارية جاهزة: Word و PDF مجانا', 'Modèles de demandes et documents administratifs : Word et PDF gratuits'),
    description: t(`${n} وثيقة جاهزة بالعربية والفرنسية: طلب خطي، تصريح بالشرف، التزام السكن، شكاية، طلب رخصة، استقالة، محضر اجتماع... املأ الخانات وحمّل PDF أو Word مجانا، ومعلوماتك تبقى في جهازك.`,
      `${n} documents prêts en français et en arabe : demande manuscrite, déclaration sur l’honneur, hébergement, réclamation, congé, démission, PV de réunion... Remplissez et téléchargez en PDF ou Word, gratuitement.`),
    body: `    <section class="cvh dhero">
      <div class="cvh-in"><div>
        <span class="cvh-badge">${t('<b>مجاني</b> · دون تسجيل', '<b>Gratuit</b> · sans inscription')}</span>
        <h1>${t('وثيقتك <em>جاهزة</em>: املأ وحمّل', 'Votre document est <em>prêt</em> : remplissez, téléchargez')}</h1>
        <p class="lead">${t('طلبات وشكايات ومراسلات ومحاضر بالعربية والفرنسية. اكتب معلوماتك في الخانات، واختر ملف PDF للطباعة أو ملف Word للتعديل. لا يصل إلينا أي شيء مما تكتبه.',
    'Demandes, réclamations, courriers et comptes rendus en français et en arabe. Remplissez les champs, puis choisissez PDF pour imprimer ou Word pour modifier. Rien de ce que vous écrivez ne nous parvient.')}</p>
        <div class="dfind"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg><input id="docQ" type="search" autocomplete="off" aria-label="${t('ابحث عن وثيقة', 'Rechercher un document')}" placeholder="${t('ابحث: طلب، شكاية، رخصة...', 'Rechercher : demande, congé, démission...')}"></div>
      </div></div>
    </section>
    <div class="cvw" id="docHub">
${M.GROUPS.map((g) => `      <section class="dg">
        <h2>${t2(g.t)}</h2><p>${t2(g.s)}${g.id === 'charika' ? t(' · <a href="/cv">سيرة ذاتية ورسالة ترشيح مفصلة</a>', ' · <a href="/cv">CV et lettre de motivation détaillée</a>') : ''}</p>
        <div class="dcards">
${M.DOCS.filter((d) => d.g === g.id).map(card).join('\n')}
        </div>
      </section>`).join('\n')}
      <div class="card dnone" id="docNone" hidden>${t('لم نجد وثيقة بهذا الاسم. جرب <a href="/documents/talab-khatti">الطلب الخطي العام</a>، فهو يصلح لأي موضوع.', 'Aucun document à ce nom. Essayez la <a href="/documents/talab-khatti">demande écrite générale</a>, valable pour tout sujet.')}</div>
      <h2 class="cv-h2">${t('أسئلة متكررة', 'Questions fréquentes')}</h2>
      <div class="card faq">
        <details><summary>${t('هل أختار PDF أم Word؟', 'PDF ou Word ?')}</summary><p>${t('اختر PDF إذا كانت الوثيقة نهائية وتريد طباعتها أو إرسالها. واختر Word إذا أردت تغيير جملة أو إضافة فقرة قبل الطباعة.', 'PDF si le document est définitif et prêt à imprimer ou envoyer. Word si vous voulez modifier une phrase ou ajouter un paragraphe.')}</p></details>
        <details><summary>${t('طلبوا مني طلبا بخط اليد، ماذا أفعل؟', 'On me demande une lettre manuscrite, que faire ?')}</summary><p>${t('املأ النموذج واقرأ النص على الشاشة، ثم انقله بخط يدك على ورقة بيضاء وضع توقيعك. الوثيقة المطبوعة لا تعوض الطلب بخط اليد إذا كان مشترطا.', 'Remplissez le modèle, puis recopiez le texte à la main sur une feuille blanche et signez. Un document imprimé ne remplace pas une demande manuscrite lorsqu’elle est exigée.')}</p></details>
        <details><summary>${t('هل يمكنني تحميل نموذج فارغ؟', 'Puis-je télécharger un modèle vierge ?')}</summary><p>${t('نعم. كل خانة تتركها فارغة تظهر على شكل نقط، فيمكنك طباعة الوثيقة وملؤها بالقلم.', 'Oui. Chaque champ laissé vide apparaît en pointillés : imprimez puis complétez au stylo.')}</p></details>
        <details><summary>${t('أين تذهب معلوماتي؟', 'Où vont mes informations ?')}</summary><p>${t('لا تغادر جهازك. يُنشأ الملف داخل متصفحك، ولا يُحفظ ما كتبته في أي مكان: عند إغلاق الصفحة يُمسح كل شيء، فحمّل وثيقتك قبل ذلك.', 'Elles ne quittent pas votre appareil. Le fichier est créé dans votre navigateur et votre saisie n’est enregistrée nulle part : tout s’efface à la fermeture de la page, téléchargez donc votre document avant.')}</p></details>
      </div>
      <p class="dlegal">${LEGAL}</p>
      <p class="dlegal">${t('تحتاج جدولا أو مبيانا؟ <a href="/tableaux">اصنع جدولك</a>.', 'Besoin d’un tableau ou d’un graphique ? <a href="/tableaux">Créez votre tableau</a>.')}</p>
      <p class="dlegal">${t('تحضر مناقشة بحثك؟ <a href="/soutenance">كل الخطوات: ملف البحث والمراجع والعرض</a>.', 'Une soutenance à préparer ? <a href="/soutenance">Toutes les étapes : mémoire, références, PowerPoint</a>.')}</p>
      <p class="dlegal">${t('تحتاج سيرة ذاتية ورسالة ترشيح؟ <a href="/cv">استعمل استوديو السيرة الذاتية</a>.', 'Besoin d’un CV et d’une lettre de motivation ? <a href="/cv">Utilisez le Studio CV</a>.')}</p>
    </div>`
  });
}

// الاسم كما يبحث عنه الناس، إذا كان أدق من اسم الوثيقة (عنوان الصفحة في Google)
const FR_TITLES = { 'war9at-irsal': 'Bordereau d’envoi administratif' };

// شرح قصير تحت الأداة، للوثائق اللي كيقلبو عليها الناس بزاف
const GUIDES = {
  'talab-3amal': [t('كيف تكتب طلب عمل؟', 'Comment rédiger une demande d’emploi ?'), [
    ['ماذا يجب أن يتضمن طلب العمل؟', 'Que doit contenir une demande d’emploi ?', 'اسمك ووسائل الاتصال بك، والجهة التي توجه إليها الطلب، والعمل المطلوب، وشهادتك، وتجربتك إن وجدت، ثم التاريخ والتوقيع.', 'Votre nom et vos coordonnées, le destinataire, le poste recherché, votre diplôme, votre expérience si vous en avez une, puis la date et la signature.'],
    ['ما الفرق بين طلب عمل ورسالة تحفيزية؟', 'Demande d’emploi ou lettre de motivation ?', 'طلب العمل قصير ومباشر: من أنت وما العمل الذي تطلبه. أما الرسالة التحفيزية فتشرح لماذا تناسب هذا المنصب بالذات. إذا طلب الإعلان رسالة تحفيزية، فاستعمل استوديو السيرة الذاتية.', 'La demande d’emploi est courte et directe : qui vous êtes et quel poste vous cherchez. La lettre de motivation explique pourquoi vous convenez à ce poste précis. Si l’annonce demande une lettre de motivation, utilisez le Studio CV.'],
    ['ليست لدي تجربة، ماذا أكتب؟', 'Je n’ai pas d’expérience, que mettre ?', 'اترك خانة التجربة فارغة، فلن تظهر في الطلب. واذكر شهادتك، وأرفق سيرة ذاتية فيها تداريبك.', 'Laissez la case « Expérience » vide : elle n’apparaîtra pas dans la demande. Indiquez votre diplôme et joignez un CV qui mentionne vos stages.'],
    ['هل يصلح هذا النموذج لمباراة توظيف عمومية؟', 'Ce modèle convient-il à un concours public ?', 'إذا فرض إعلان المباراة استمارة خاصة، فاستعملها هي. وإذا طلب «طلبا خطيا» فقط، فاستعمل نموذج الطلب الخطي واذكر فيه المباراة والدرجة.', 'Si l’avis de concours impose un formulaire, utilisez-le. S’il demande seulement une « demande écrite », prenez le modèle de demande écrite et précisez le concours et le grade.']
  ]],
  'war9at-irsal': [t('كيف تملأ ورقة الإرسال؟', 'Comment remplir un bordereau d’envoi ?'), [
    ['ما فائدة ورقة الإرسال؟', 'À quoi sert le bordereau d’envoi ?', 'ترافق الوثائق التي ترسلها من مصلحة إلى أخرى، وتذكر كل وثيقة وعددها. وعندما ترجع النسخة موقعة، يبقى عندك ما يبين أن الملف وصل.', 'Il accompagne les pièces transmises d’un service à un autre et indique chaque pièce et son nombre. L’exemplaire revenu signé vous permet de montrer que le dossier est arrivé.'],
    ['ماذا نكتب في كل عمود؟', 'Que mettre dans chaque colonne ?', 'في «بيان الوثائق» اسم الوثيقة وموضوعها، وفي «العدد» عدد النسخ، وفي «الملاحظات» الغرض من الإرسال: للاختصاص، أو للاطلاع، أو للتوقيع والإرجاع.', 'Dans « Désignation », le nom et l’objet de la pièce ; dans « Nombre », le nombre d’exemplaires ; dans « Observations », le but de l’envoi : pour attribution, pour information, pour signature et retour.'],
    ['كم نسخة أطبع؟', 'Combien d’exemplaires imprimer ?', 'نسختان في الغالب: واحدة تبقى مع الوثائق، وواحدة يوقعها المتوصل وترجع إليك. اختر «نسختان في ورقة واحدة» لتطبعهما معا وتقص الورقة من الوسط.', 'Deux le plus souvent : l’un reste avec les pièces, l’autre vous revient signé. Choisissez « Deux exemplaires sur une feuille » pour les imprimer ensemble et couper au milieu.'],
    ['هل يمكن تعديل ملف Word؟', 'Le fichier Word est-il modifiable ?', 'نعم، كل كلمة وكل سطر في الجدول. ويمكنك تحميله فارغا والاحتفاظ به لاستعماله كل مرة.', 'Oui, chaque mot et chaque ligne du tableau. Vous pouvez aussi le télécharger vierge et le garder pour vos prochains envois.']
  ]]
};
const guide = (g) => (g ? `      <section class="dguide"><h2>${g[0]}</h2><div class="card">${g[1].map((q) => `<h3>${t(q[0], q[1])}</h3><p>${t(q[2], q[3])}</p>`).join('')}</div></section>\n` : '');

function renderDocument(d, base) {
  const g = M.GROUPS.find((x) => x.id === d.g);
  const near = M.DOCS.filter((x) => x.g === d.g && x !== d).slice(0, 6);
  const btn = (act, cls, label) => `<button type="button" class="cvb ${cls}" data-act="${act}">${label}</button>`;
  const opts = (key, list) => `<div class="chips">${list.map((x) => `<button type="button" data-opt="${key}" data-v="${x[0]}">${x[1]}</button>`).join('')}</div>`;
  return layout(base, pathOf(d), {
    title: t(`نموذج ${esc(d.n[0])} جاهز: Word و PDF مجانا`, `${esc(FR_TITLES[d.id] || d.n[1])} : modèle Word et PDF gratuit`),
    description: t(`${esc(d.n[0])}: ${esc(d.d[0])} نموذج بالعربية والفرنسية، املأ الخانات وحمّله مجانا بصيغة PDF أو Word دون تسجيل.`, `${esc(d.n[1])} : ${esc(d.d[1])} Modèle en français et en arabe à remplir et télécharger gratuitement en PDF ou Word, sans inscription.`),
    body: `    <div class="cvw">
      <div class="dtop">
        <nav class="crumbs" aria-label="${t('مسار التصفح', 'Fil d’Ariane')}"><a href="/documents">${t('الوثائق الجاهزة', 'Documents prêts')}</a> › ${t2(g.t)}</nav>
        <h1>${t2(d.n)}</h1>
        <p>${t2(d.d)}</p>
        <div class="dfast"><span>${t('تريده فارغا؟ حمّله مباشرة:', 'Modèle vierge ? Téléchargez-le directement :')}</span>${btn('word', 'word sm', ICON_DL + 'Word')}${btn('pdf', 'green sm', ICON_DL + 'PDF')}</div>
      </div>
      <div class="note" id="inAppNote" hidden>${t('أنت داخل تطبيق قد يمنع تحميل الملفات. قبل أن تبدأ، افتح القائمة (⋮ أو …) واختر «فتح في المتصفح».', 'Vous êtes dans une application qui peut bloquer les téléchargements. Avant de commencer, ouvrez le menu (⋮ ou …) puis « Ouvrir dans le navigateur ».')}</div>
      <noscript><div class="note">${t('تحتاج هذه الأداة إلى تفعيل JavaScript في المتصفح.', 'Cet outil nécessite JavaScript.')}</div></noscript>
      <div class="studio" id="docStudio" data-doc="${d.id}">
        <div class="ed">
          ${d.tip ? `<div class="dtip">${t2(d.tip)}${d.id === 'talab-3amal' ? t(' <a href="/cv">افتح الاستوديو</a>', ' <a href="/cv">Ouvrir le Studio CV</a>') : ''}</div>` : ''}
          <div class="card dset">
            <label class="l">${t('لغة الوثيقة', 'Langue du document')}</label>
            ${opts('lang', [['ar', 'العربية'], ['fr', 'Français']])}
            <div class="r2">
              <div><label class="l">${t('صيغة الكتابة', 'Accord')}</label>${opts('sex', [['m', t('مذكر', 'Masculin')], ['f', t('مؤنث', 'Féminin')], ['', t('الصيغتان', 'Les deux')]])}</div>
              <div><label class="l">${t('الخط', 'Police')}</label>${opts('font', [['plex', t('عصري', 'Moderne')], ['amiri', t('كلاسيكي', 'Classique')]])}</div>
            </div>
          </div>
          <div class="card dform" id="docFields"></div>
          <div class="card ddl">
            <div class="row">
              ${btn('pdf', 'green', ICON_DL + t('تحميل PDF', 'Télécharger PDF'))}
              ${btn('word', 'word', ICON_DL + t('تحميل Word', 'Télécharger Word'))}
            </div>
            <div class="hint">${t('الخانات الفارغة تظهر على شكل نقط لتملأها بالقلم. وملف Word يمكنك تعديل كل كلمة فيه.', 'Les champs vides apparaissent en pointillés, à compléter au stylo. Le fichier Word est entièrement modifiable.')}</div>
            <div class="hint"><b>${t('لا نحفظ أي شيء.', 'Rien n’est enregistré.')}</b> ${t('ما تكتبه لا يصل إلينا ولا يبقى في هذا الجهاز: يُمسح عند إغلاق الصفحة، فحمّل وثيقتك قبل الخروج.', 'Ce que vous écrivez ne nous parvient pas et ne reste pas sur cet appareil : tout s’efface à la fermeture de la page. Téléchargez votre document avant de partir.')}</div>
            <div style="margin-top:10px">${btn('wipe', 'red sm', t('مسح كل شيء', 'Tout effacer'))}</div>
          </div>
        </div>
        <div class="pv" id="pv">
          <div class="card pv-bar">
            <button type="button" class="cvb line sm pv-close" data-act="close">${t('✕ رجوع', '✕ Retour')}</button>
            <span class="pages" id="pgCount">${t('صفحة واحدة', '1 page')}</span><span class="grow"></span>
            ${btn('pdf', 'green sm', ICON_DL + 'PDF')}
            ${btn('word', 'word sm', ICON_DL + 'Word')}
          </div>
          <div class="pv-stage" id="pvStage"><div class="pv-scale" id="pvScale"><div id="sheetHost" class="sheet-host"></div></div></div>
        </div>
      </div>
${guide(GUIDES[d.id])}      <p class="dlegal">${LEGAL}</p>
      <section class="dg">
        <h2>${t('وثائق أخرى جاهزة', 'Autres documents prêts')}</h2><p></p>
        <div class="dcards">
${near.map((x) => card(x).replace(' star', '').replace(/\n\s*<div class="thumb"[^\n]*/, '')).join('\n')}
        </div>
        <p style="margin-top:14px"><a href="/documents">${t('كل الوثائق الجاهزة', 'Tous les documents prêts')}</a></p>
      </section>
    </div>
    <div class="mbar">
      ${btn('open', 'line sm', t('معاينة', 'Aperçu'))}
      ${btn('pdf', 'green sm', ICON_DL + 'PDF')}
      ${btn('word', 'word sm', ICON_DL + 'Word')}
    </div>
    <div class="toast" id="docToast" role="status" aria-live="polite"></div>`
  });
}

module.exports = { find: M.find, renderHub, renderDocument, layout, t, t2, guide, ICON_DL };
