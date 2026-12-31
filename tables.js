'use strict';

// صانع الجداول: /tableaux (اللائحة) و /tableaux/:id (الاستوديو).
// الجداول الجاهزة فـ public/table-templates.js، والخدمة ديال المتصفح فـ public/table-studio.js
const seo = require('./seo');
const T = require('./public/table-templates');
const { layout, t, t2, guide, ICON_DL } = require('./documents');

const { esc } = seo;
const pathOf = (x) => '/tableaux/' + x.id;
const CSS = ['table-studio.css'];
const JS = ['table-model.js', 'table-templates.js', 'table-chart.js', 'doc-word.js', 'table-files.js', 'table-studio.js'];

const card = (x) => `        <a class="dcard${x.star ? ' star' : ''}" href="${pathOf(x)}">
          <div class="thumb" data-thumb="${x.id}" aria-hidden="true"></div>
          <div><h3>${t2(x.n)}</h3><p>${t2(x.d)}</p><span class="go">${t('افتح واملأ', 'Ouvrir et remplir')}</span></div>
        </a>`;
const LEGAL = t('هذه نماذج مساعدة أعدها الموقع، وليست وثائق رسمية. راجع الأرقام قبل استعمالها.', 'Ces modèles d’aide sont préparés par notre site : ce ne sont pas des documents officiels. Vérifiez vos chiffres avant de les utiliser.');

function renderHub(base) {
  const n = T.LIST.length;
  return layout(base, '/tableaux', {
    stats: true, nav: 'tables', css: CSS, js: JS,
    title: t('إنشاء جدول ومبيان مجانا: PDF و Word و Excel', 'Créer un tableau et un graphique gratuitement : PDF, Word, Excel'),
    description: t(`اصنع جدولك كما تريد أو اختر من ${n} نموذجا جاهزا: الحضور والغياب، الميزانية، استعمال الزمن، المخزون، النقط... حساب تلقائي ومبيانات، وتحميل PDF و Word و Excel مجانا.`,
      `Créez votre tableau ou partez de ${n} modèles : présence, budget, emploi du temps, stock, notes, devis... Totaux automatiques, graphiques, téléchargement en PDF, Word et Excel.`),
    body: `    <section class="cvh dhero">
      <div class="cvh-in"><div>
        <span class="cvh-badge">${t('<b>مجاني</b> · دون تسجيل', '<b>Gratuit</b> · sans inscription')}</span>
        <h1>${t('اصنع <em>جدولك</em> بالشكل الذي تريد', 'Créez <em>votre tableau</em>, à votre façon')}</h1>
        <p class="lead">${t('اختر جدولا جاهزا أو ابدأ من الصفر. غيّر الألوان والخط والأعمدة، ودع الموقع يحسب المجموع والمعدل ويرسم المبيان. ثم حمّل PDF أو Word أو Excel. لا يصل إلينا أي شيء مما تكتبه.',
    'Partez d’un modèle ou de zéro. Changez couleurs, police et colonnes ; le site calcule totaux et moyennes et trace le graphique. Puis téléchargez en PDF, Word ou Excel. Rien de ce que vous écrivez ne nous parvient.')}</p>
        <div class="tsize"><b>${t('جدول جديد:', 'Nouveau tableau :')}</b>
          <label>${t('الأسطر', 'Lignes')} <input id="sizeR" type="number" inputmode="numeric" min="1" max="200" value="8"></label>
          <label>${t('الأعمدة', 'Colonnes')} <input id="sizeC" type="number" inputmode="numeric" min="1" max="20" value="4"></label>
          <a class="cvb gold" id="sizeGo" href="/tableaux/jadwal-farigh">${t('أنشئ الجدول', 'Créer le tableau')}</a></div>
        <div class="dfind"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg><input id="tabQ" type="search" autocomplete="off" aria-label="${t('ابحث عن جدول', 'Rechercher un tableau')}" placeholder="${t('ابحث: ميزانية، غياب، نقط...', 'Rechercher : budget, présence, notes...')}"></div>
      </div></div>
    </section>
    <div class="cvw" id="tabHub">
${T.GROUPS.map((g) => `      <section class="dg">
        <h2>${t2(g.t)}</h2><p>${t2(g.s)}</p>
        <div class="dcards">
${T.LIST.filter((x) => x.g === g.id).map(card).join('\n')}
        </div>
      </section>`).join('\n')}
      <div class="card dnone" id="tabNone" hidden>${t('لم نجد جدولا بهذا الاسم. <a href="/tableaux/jadwal-farigh">ابدأ من جدول فارغ</a>.', 'Aucun tableau à ce nom. <a href="/tableaux/jadwal-farigh">Partez d’un tableau vide</a>.')}</div>
      <h2 class="cv-h2">${t('أسئلة متكررة', 'Questions fréquentes')}</h2>
      <div class="card faq">
        <details><summary>${t('كيف يحسب الجدول المجموع أو المعدل؟', 'Comment obtenir un total ou une moyenne ?')}</summary><p>${t('اضغط «خيارات» فوق العمود، واختر النوع «رقم» أو «مبلغ»، ثم «المجموع» أو «المعدل» في آخر الجدول. ويمكنك إضافة عمود «حساب تلقائي» للضرب والطرح والرصيد.', 'Touchez « Options » au-dessus de la colonne, choisissez le type « Nombre » ou « Montant », puis « Total » ou « Moyenne ». Une colonne « Calcul automatique » sait multiplier, soustraire ou tenir un solde.')}</p></details>
        <details><summary>${t('أي ملف أختار: PDF أم Word أم Excel؟', 'PDF, Word ou Excel ?')}</summary><p>${t('PDF للطباعة والإرسال. Word لإدراج الجدول في بحث أو تقرير. و Excel لمتابعة العمل على الأرقام: الحساب يبقى تلقائيا فيه.', 'PDF pour imprimer ou envoyer. Word pour insérer le tableau dans un mémoire ou un rapport. Excel pour continuer à travailler : les calculs y restent automatiques.')}</p></details>
        <details><summary>${t('عندي جدول في Excel، هل يمكن استعماله هنا؟', 'J’ai déjà un tableau Excel, puis-je l’utiliser ?')}</summary><p>${t('نعم. انسخ الخانات من Excel أو Google Sheets، ثم ألصقها في الجدول أو في خانة «لصق جدول جاهز».', 'Oui. Copiez les cellules depuis Excel ou Google Sheets, puis collez-les dans le tableau ou dans « Coller un tableau existant ».')}</p></details>
        <details><summary>${t('هل يحفظ الموقع جدولي؟', 'Mon tableau est-il conservé ?')}</summary><p>${t('لا. لا يصل إلينا شيء ولا يبقى في جهازك: عند إغلاق الصفحة يُمسح كل شيء. حمّل ملف Excel إذا أردت إتمام العمل لاحقا.', 'Non. Rien ne nous parvient et rien ne reste sur votre appareil : tout s’efface à la fermeture de la page. Téléchargez le fichier Excel pour continuer plus tard.')}</p></details>
      </div>
      <p class="dlegal">${LEGAL}</p>
      <p class="dlegal">${t('تحتاج طلبا خطيا أو محضر اجتماع؟ <a href="/documents">تصفح الوثائق الجاهزة</a>.', 'Besoin d’une demande ou d’un compte rendu ? <a href="/documents">Voir les documents prêts</a>.')}</p>
    </div>`
  });
}

const GUIDE = [t('جدول فارغ بصيغة PDF أو Word أو Excel: أيها تختار؟', 'Tableau vide en PDF, Word ou Excel : lequel choisir ?'), [
  ['أريد جدولا أطبعه وأكتب فيه بالقلم', 'Je veux l’imprimer et écrire au stylo', 'حمّل PDF. الجدول يملأ ورقة A4 كاملة، وارتفاع الأسطر يتغير حسب عددها، فلا يبقى فراغ في آخر الورقة.', 'Prenez le PDF. Le tableau occupe toute la page A4 : la hauteur des lignes s’adapte à leur nombre, sans vide en bas.'],
  ['أريد أن أكتب فيه بالحاسوب', 'Je veux le remplir à l’ordinateur', 'اكتب مباشرة في الجدول أسفل هذه الصفحة، أو حمّل Word أو Excel واملأه في جهازك.', 'Écrivez directement dans le tableau de cette page, ou téléchargez Word ou Excel et complétez-le chez vous.'],
  ['كم سطرا يكفي للكتابة باليد؟', 'Combien de lignes pour écrire à la main ?', 'بين 15 و 25 سطرا تعطي أسطرا مريحة على ورقة عمودية. وإذا زادت الأعمدة على ستة فالورقة الأفقية أفضل.', 'Entre 15 et 25 lignes, l’écriture reste confortable sur une page portrait. Au-delà de six colonnes, préférez le format paysage.'],
  ['هل أحتاج برنامجا أو حسابا؟', 'Faut-il un logiciel ou un compte ?', 'لا. يُصنع الجدول داخل متصفحك في الهاتف أو الحاسوب، دون تسجيل، ولا يصل إلينا شيء مما تكتبه.', 'Non. Le tableau est créé dans votre navigateur, sur téléphone ou ordinateur, sans inscription, et rien de ce que vous écrivez ne nous parvient.']
]];

function renderTable(x, base) {
  const g = T.GROUPS.find((q) => q.id === x.g);
  const near = T.LIST.filter((q) => q.g === (x.g === 'khawi' ? 'idara' : x.g) && q !== x).slice(0, 6);
  const btn = (act, cls, label) => `<button type="button" class="cvb ${cls}" data-act="${act}">${label}</button>`;
  const opts = (key, list) => `<div class="chips">${list.map((o) => `<button type="button" data-opt="${key}" data-v="${o[0]}">${o[1]}</button>`).join('')}</div>`;
  const lab = (a, b) => `<label class="l">${t(a, b)}</label>`;
  const text = (k, a, b, ph) => `<label class="l" for="t_${k}">${t(a, b)}</label><textarea class="in" rows="1" id="t_${k}" data-text="${k}" maxlength="${k === 'note' ? 1500 : 300}"${ph ? ` placeholder="${ph}"` : ''}></textarea>`;
  const flag = (k, a, b) => `<label class="dchk"><input type="checkbox" data-flag="${k}">${t(a, b)}</label>`;
  const step = (id, a, b, less, more, l2, m2) => `<div class="tstep"><span>${t(a, b)}</span><button type="button" data-do="${less}" aria-label="${l2}">−</button><b id="${id}">0</b><button type="button" data-do="${more}" aria-label="${m2}">+</button></div>`;
  const acc = (icon, a, b, body, open) => `<details class="card acc"${open ? ' open' : ''}><summary><span class="n">${icon}</span>${t(a, b)}</summary><div class="bd">${body}</div></details>`;
  const khawi = x.id === 'jadwal-farigh';
  return layout(base, pathOf(x), {
    nav: 'tables', css: CSS, js: JS,
    title: khawi ? t('جدول فارغ PDF جاهز للطباعة والكتابة (Word و Excel)', 'Tableau vide à imprimer : PDF, Word et Excel gratuits') : t(`${esc(x.n[0])}: نموذج جاهز Excel و Word و PDF`, `${esc(x.n[1])} : modèle Excel, Word et PDF`),
    description: khawi ? t('جدول فارغ بصيغة PDF و Word و Excel مجانا: ارسمه بإصبعك، اختر عدد الأعمدة والأسطر، فيملأ ورقة A4 كاملة. اطبعه واكتب فيه، دون تسجيل.', 'Tableau vierge gratuit en PDF, Word et Excel : dessinez-le du doigt, choisissez colonnes et lignes, il remplit toute la page A4. À imprimer, sans inscription.') : t(`${esc(x.n[0])}. ${esc(x.d[0])} املأه في هاتفك أو حاسوبك وحمّله مجانا بصيغة PDF أو Word أو Excel دون تسجيل.`, `${esc(x.n[1])}. ${esc(x.d[1])} À remplir sur téléphone ou ordinateur, gratuit, en PDF, Word ou Excel, sans inscription.`),
    body: `    <div class="cvw">
      <div class="dtop">
        <nav class="crumbs" aria-label="${t('مسار التصفح', 'Fil d’Ariane')}"><a href="/tableaux">${t('صانع الجداول', 'Créer un tableau')}</a> › ${t2(g.t)}</nav>
        <h1>${t2(x.n)}</h1>
        <p>${t2(x.d)}</p>
      </div>
      <div class="note" id="inAppNote" hidden>${t('أنت داخل تطبيق قد يمنع تحميل الملفات. قبل أن تبدأ، افتح القائمة (⋮ أو …) واختر «فتح في المتصفح».', 'Vous êtes dans une application qui peut bloquer les téléchargements. Avant de commencer, ouvrez le menu (⋮ ou …) puis « Ouvrir dans le navigateur ».')}</div>
      <noscript><div class="note">${t('تحتاج هذه الأداة إلى تفعيل JavaScript في المتصفح.', 'Cet outil nécessite JavaScript.')}</div></noscript>
      <div class="studio tstudio" id="tabStudio" data-id="${x.id}">
${khawi ? `        <section class="card pick" aria-label="${t('ارسم جدولك', 'Dessinez votre tableau')}">
          <div class="pkl"><div class="pks" id="pkSheet"><svg id="pkSvg" aria-hidden="true"></svg><b id="pkBig" aria-hidden="true"></b></div>
            <p>${t('مرّر إصبعك على الورقة', 'Glissez le doigt sur la feuille')}</p></div>
          <div class="pkr">
            <h2>${t('ارسم جدولك بإصبعك', 'Dessinez votre tableau du doigt')}</h2>
            <p>${t('كلما ابتعد إصبعك زادت الأعمدة والأسطر، والجدول يملأ الورقة كاملة. ثم حمّله.', 'Plus vous vous éloignez, plus il y a de colonnes et de lignes. Le tableau remplit toute la page. Puis téléchargez.')}</p>
            <div class="pkn"><label>${t('الأعمدة', 'Colonnes')} <input id="pkC" type="number" inputmode="numeric" min="1" max="20"></label><label>${t('الأسطر', 'Lignes')} <input id="pkR" type="number" inputmode="numeric" min="1" max="200"></label></div>
            ${lab('أحجام جاهزة', 'Tailles prêtes')}<div class="chips">${[[2, 20], [3, 20], [4, 15], [5, 20], [6, 25], [8, 30]].map((s) => `<button type="button" data-do="size" data-v="${s[1]}x${s[0]}">${s[0]} × ${s[1]}</button>`).join('')}</div>
            ${lab('نوع الورقة', 'Type de feuille')}<div class="chips"><button type="button" data-do="kind" data-v="plain">${t('جدول عادي', 'Tableau simple')}</button><button type="button" data-do="kind" data-v="no">${t('أسطر مرقمة', 'Lignes numérotées')}</button><button type="button" data-do="kind" data-v="sq">${t('مربعات صغيرة', 'Petits carreaux')}</button></div>
            <div class="r2"><div>${lab('سطر العناوين', 'Ligne de titres')}${opts('nohead', [[0, t('نعم', 'Oui')], [1, t('لا', 'Non')]])}</div><div>${lab('الورقة', 'Page')}${opts('ori', [['p', t('عمودية', 'Portrait')], ['l', t('أفقية', 'Paysage')]])}</div></div>
            <div class="tsw" id="pkColors"></div>
            <div class="row r3x">${btn('pdf', 'green', ICON_DL + 'PDF')}${btn('word', 'word', ICON_DL + 'Word')}${btn('excel', 'excel', ICON_DL + 'Excel')}</div>
          </div>
        </section>
` : ''}        <div class="ed">
          <div class="card tmain">
            <div class="tbar">
              ${step('nRows', 'الأسطر', 'Lignes', 'subR', 'addR', t('حذف آخر سطر', 'Retirer la dernière ligne'), t('زيادة سطر', 'Ajouter une ligne'))}
              ${step('nCols', 'الأعمدة', 'Colonnes', 'subC', 'addC', t('حذف آخر عمود', 'Retirer la dernière colonne'), t('زيادة عمود', 'Ajouter une colonne'))}
              <button type="button" class="cvb line xs" id="undo" data-do="undo">${t('تراجع', 'Annuler')}</button>
              <button type="button" class="cvb line xs" id="redo" data-do="redo">${t('إعادة', 'Rétablir')}</button>
              ${x.x ? btn('sample', 'soft xs', t('جرب بمثال', 'Voir un exemple')) : ''}
            </div>
            <div class="tbox" id="tBox">
              <div class="ttabs"><button type="button" data-tab="cell">${t('الخانة', 'Case')}</button><button type="button" data-tab="col">${t('العمود', 'Colonne')}</button><button type="button" data-tab="row">${t('السطر', 'Ligne')}</button><span id="tWhere"></span></div>
              <div id="tTools"></div>
            </div>
            <div class="twrap" id="tWrap"><table class="tg" id="tGrid"></table></div>
            <div class="hint">${t('اضغط خانة واكتب فيها. «خيارات» فوق كل عمود تحدد نوعه وحسابه، ورقم السطر يفتح أدوات السطر.', 'Touchez une case pour écrire. « Options » règle le type et le calcul de chaque colonne ; le numéro ouvre les outils de la ligne.')}</div>
            <details class="tpaste" id="pasteBox"><summary>${t('لصق جدول جاهز من Excel', 'Coller un tableau existant (Excel)')}</summary>
              <textarea class="in" id="pasteIn" rows="4" aria-label="${t('ألصق الجدول هنا', 'Collez le tableau ici')}" placeholder="${t('انسخ الخانات من Excel أو Google Sheets ثم ألصقها هنا', 'Copiez les cellules depuis Excel ou Google Sheets puis collez-les ici')}"></textarea>
              <label class="dchk"><input type="checkbox" id="pasteHead" checked>${t('السطر الأول فيه أسماء الأعمدة', 'La première ligne contient les noms des colonnes')}</label>
              <button type="button" class="cvb soft sm" id="pasteGo">${t('أنشئ الجدول', 'Créer le tableau')}</button>
            </details>
          </div>
          ${acc('Aa', 'العنوان والنصوص', 'Titre et textes', text('title', 'عنوان الجدول', 'Titre du tableau') + text('sub', 'سطر تحت العنوان (الفترة، القسم...)', 'Sous-titre (période, classe...)') + text('org', 'أعلى الصفحة (المؤسسة، الاسم...)', 'En haut de page (établissement, nom...)') + text('note', 'ملاحظة تحت الجدول', 'Note sous le tableau') + text('signs', 'التوقيع: سطر لكل موقع (ثلاثة على الأكثر)', 'Signatures : une par ligne (trois au plus)', t('مثال: توقيع المسؤول', 'Ex. : Signature du responsable')))}
          ${acc('🎨', 'الشكل والألوان', 'Forme et couleurs', `${lab('لون الجدول', 'Couleur du tableau')}<div id="tColors"></div>
            ${lab('شكل الجدول', 'Style du tableau')}${opts('look', [['grid', t('شبكة كاملة', 'Grille complète')], ['rows', t('خطوط أفقية', 'Lignes horizontales')], ['soft', t('ناعم', 'Doux')], ['line', t('أكاديمي', 'Académique')], ['box', t('إطار', 'Cadre')], ['none', t('بلا خطوط', 'Sans lignes')]])}
            ${flag('fill', 'الأسطر تملأ الورقة كاملة', 'Les lignes remplissent toute la page')}${flag('zebra', 'تلوين سطر من كل سطرين', 'Colorer une ligne sur deux')}${flag('first', 'إبراز العمود الأول', 'Mettre en valeur la première colonne')}${flag('eq', 'أعمدة متساوية العرض', 'Colonnes de même largeur')}${flag('center', 'توسيط كل الكتابة', 'Centrer tout le texte')}${flag('pageNo', 'ترقيم الصفحات', 'Numéroter les pages')}
            <div class="r2"><div>${lab('الورقة', 'Page')}${opts('ori', [['p', t('عمودية', 'Portrait')], ['l', t('أفقية', 'Paysage')]])}</div><div>${lab('ارتفاع الأسطر', 'Hauteur des lignes')}${opts('dens', [[0, t('ضيق', 'Serré')], [1, t('عادي', 'Normal')], [2, t('واسع', 'Large')]])}</div></div>
            <div class="r2"><div>${lab('الخط', 'Police')}${opts('font', [['plex', t('عصري', 'Moderne')], ['cairo', 'Cairo'], ['amiri', t('كلاسيكي', 'Classique')]])}</div><div>${lab('حجم الكتابة', 'Taille du texte')}${step('fsVal', '', '', 'fs-', 'fs+', t('تصغير', 'Réduire'), t('تكبير', 'Agrandir'))}</div></div>
            ${lab('لغة الجدول', 'Langue du tableau')}${opts('lang', [['ar', 'العربية'], ['fr', 'Français']])}`)}
          ${acc('📊', 'المبيانات والإحصائيات', 'Graphiques et statistiques', `<div id="tCharts"></div><button type="button" class="addb" id="chAdd" data-do="chAdd">${t('+ إضافة مبيان', '+ Ajouter un graphique')}</button>
            <label class="dchk"><input type="checkbox" id="statOn">${t('جدول إحصائي: العدد والمعدل والوسيط والانحراف المعياري', 'Tableau statistique : effectif, moyenne, médiane, écart-type')}</label><div id="statCols"></div><div class="hint">${t('الانحراف المعياري محسوب للعينة (القسمة على n − 1).', 'Écart-type d’échantillon (division par n − 1).')}</div>`, (x.h || x.stats) ? 1 : 0)}
          ${acc('٪', 'الضريبة على القيمة المضافة', 'TVA', `<label class="dchk"><input type="checkbox" id="tvaOn">${t('إضافة الضريبة والمجموع النهائي تحت الجدول', 'Ajouter la TVA et le total TTC sous le tableau')}</label><div id="tvaRate" hidden><label class="l" for="tvaIn">${t('النسبة %', 'Taux %')}</label><input class="in" id="tvaIn" inputmode="decimal" maxlength="6" dir="ltr" style="max-width:120px"></div><div class="hint" id="tvaHint" hidden>${t('اختر أولا «المجموع» لأحد أعمدة المبالغ من خيارات العمود.', 'Activez d’abord « Total » sur une colonne de montants, dans les options de colonne.')}</div>`, x.tva != null ? 1 : 0)}
          <div class="card ddl">
            <div class="row r3x">
              ${btn('pdf', 'green', ICON_DL + 'PDF')}
              ${btn('word', 'word', ICON_DL + 'Word')}
              ${btn('excel', 'excel', ICON_DL + 'Excel')}
            </div>
            <div class="hint">${t('ملف Excel فيه الحساب التلقائي والمبيانات، ويمكنك إتمام العمل عليه لاحقا.', 'Le fichier Excel garde les calculs et les graphiques : vous pourrez y continuer votre travail.')}</div>
            <div class="hint"><b>${t('لا نحفظ أي شيء.', 'Rien n’est enregistré.')}</b> ${t('ما تكتبه لا يصل إلينا ولا يبقى في هذا الجهاز: يُمسح عند إغلاق الصفحة، فحمّل جدولك قبل الخروج.', 'Ce que vous écrivez ne nous parvient pas et ne reste pas sur cet appareil : tout s’efface à la fermeture de la page. Téléchargez votre tableau avant de partir.')}</div>
            <div style="margin-top:10px">${btn('wipe', 'red sm', t('مسح كل شيء', 'Tout effacer'))}</div>
          </div>
        </div>
        <div class="pv" id="pv">
          <div class="card pv-bar">
            <button type="button" class="cvb line sm pv-close" data-act="close">${t('✕ رجوع', '✕ Retour')}</button>
            <span class="pages" id="pgCount">${t('صفحة واحدة', '1 page')}</span><span class="grow"></span>
            ${btn('pdf', 'green sm', 'PDF')}
            ${btn('word', 'word sm', 'Word')}
            ${btn('excel', 'excel sm', 'Excel')}
          </div>
          <div class="note" id="tight" hidden>${t('الأعمدة كثيرة على الورقة العمودية، فصغّرنا الخط. جرب الورقة الأفقية من «الشكل والألوان».', 'Beaucoup de colonnes pour une page portrait : le texte a été réduit. Essayez le format paysage dans « Forme et couleurs ».')}</div>
          <div class="pv-stage" id="pvStage"><div class="pv-scale" id="pvScale"><div id="sheetHost" class="sheet-host"></div></div></div>
        </div>
      </div>
${khawi ? guide(GUIDE) : ''}      <p class="dlegal">${LEGAL}</p>
      <section class="dg">
        <h2>${t('جداول أخرى جاهزة', 'Autres tableaux prêts')}</h2><p></p>
        <div class="dcards">
${near.map((q) => card(q).replace(/\n\s*<div class="thumb"[^\n]*/, '')).join('\n')}
        </div>
        <p style="margin-top:14px"><a href="/tableaux">${t('كل الجداول الجاهزة', 'Tous les tableaux prêts')}</a></p>
      </section>
    </div>
    <div class="mbar">
      ${btn('open', 'line sm', t('معاينة', 'Aperçu'))}
      ${btn('pdf', 'green sm', 'PDF')}
      ${btn('word', 'word sm', 'Word')}
      ${btn('excel', 'excel sm', 'Excel')}
    </div>
    <div class="toast" id="docToast" role="status" aria-live="polite"></div>`
  });
}

module.exports = { find: T.find, renderHub, renderTable };
