'use strict';

// العروض الجاهزة: /presentations (اللائحة) و /presentations/:id (الاستوديو).
// الشرائح والنصوص فـ public/deck-templates.js، والخدمة ديال المتصفح فـ public/deck-studio.js
const seo = require('./seo');
const T = require('./public/deck-templates');
const { COLORS, LOOKS } = require('./public/deck-layout');
const { layout, t, t2, ICON_DL } = require('./documents');

const { esc } = seo;
const pathOf = (x) => '/presentations/' + x.id;
const CSS = ['deck-studio.css'];
const BASE = ['table-model.js', 'table-chart.js', 'deck-templates.js', 'deck-layout.js'];
const JS = BASE.concat('doc-word.js', 'table-files.js', 'deck-pptx.js', 'deck-studio.js');

const card = (x) => `        <a class="pcard" href="${pathOf(x)}">
          <div class="th" data-deck="${x.id}" aria-hidden="true"></div>
          <div class="tx"><h3>${t2(x.n)}</h3><p>${t2(x.d)}</p><span class="go">${t(`${x.s.length + 1} شريحة · افتح واملأ`, `${x.s.length + 1} diapositives · Ouvrir et remplir`)}</span></div>
        </a>`;
const LEGAL = t('هذه نماذج مساعدة أعدها الموقع وليست نماذج رسمية لأي جامعة أو إدارة. إذا كانت مؤسستك تفرض نموذجا خاصا بها فاستعمل نموذجها. المضمون تكتبه أنت وتتحمل مسؤوليته.',
  'Ces modèles d’aide sont préparés par notre site et ne sont ceux d’aucune université ni administration. Si votre établissement impose son modèle, utilisez-le. Le contenu est le vôtre et sous votre responsabilité.');

function renderHub(base) {
  const n = T.LIST.length;
  return layout(base, '/presentations', {
    stats: true, nav: 'pres', css: CSS, js: BASE.concat('deck-studio.js'),
    title: t('نماذج عروض PowerPoint جاهزة: مناقشة البحث وعروض إدارية', 'Modèles PowerPoint gratuits : soutenance, exposé et présentation'),
    description: t(`${n} عرضا جاهزا بالعربية والفرنسية: مناقشة الإجازة والماستر والدكتوراه، تقرير التدريب، حصيلة النشاط، تقديم مشروع. املأ الشرائح وحمّل ملف PowerPoint قابلا للتعديل أو PDF مجانا.`,
      `${n} présentations en français et en arabe : soutenance de licence, master et doctorat, rapport de stage, bilan, projet. Remplissez et téléchargez un PowerPoint modifiable ou un PDF.`),
    body: `    <section class="cvh dhero">
      <div class="cvh-in"><div>
        <span class="cvh-badge">${t('<b>مجاني</b> · دون تسجيل', '<b>Gratuit</b> · sans inscription')}</span>
        <h1>${t('عرضك <em>جاهز ومرتب</em>: املأ الشرائح وحمّل', 'Votre présentation <em>bien construite</em> : remplissez, téléchargez')}</h1>
        <p class="lead">${t('شرائح مرتبة مع نصيحة في كل واحدة: ماذا تكتب وماذا تقول. اختر التصميم واللون، ثم حمّل ملف PowerPoint تعدل فيه كل كلمة، أو PDF. لا يصل إلينا أي شيء مما تكتبه.',
    'Des diapositives dans le bon ordre, avec un conseil pour chacune : quoi écrire, quoi dire. Choisissez le style et la couleur, puis téléchargez un PowerPoint entièrement modifiable ou un PDF. Rien de ce que vous écrivez ne nous parvient.')}</p>
      </div></div>
    </section>
    <div class="cvw" id="deckHub">
${T.GROUPS.map((g) => `      <section class="dg">
        <h2>${t2(g.t)}</h2><p>${t2(g.s)}</p>
        <div class="pcards">
${T.LIST.filter((x) => x.g === g.id).map(card).join('\n')}
        </div>
      </section>`).join('\n')}
      <h2 class="cv-h2">${t('أسئلة متكررة', 'Questions fréquentes')}</h2>
      <div class="card faq">
        <details><summary>${t('هل يمكنني تعديل الملف في PowerPoint؟', 'Puis-je modifier le fichier dans PowerPoint ?')}</summary><p>${t('نعم. النصوص والجداول والمبيانات كلها قابلة للتعديل، وأي شريحة جديدة تضيفها تأخذ نفس التصميم. ويفتح الملف أيضا في Google Slides و LibreOffice.', 'Oui. Textes, tableaux et graphiques sont modifiables, et toute diapositive ajoutée reprend le même style. Le fichier s’ouvre aussi dans Google Slides et LibreOffice.')}</p></details>
        <details><summary>${t('كم شريحة أحتاج في المناقشة؟', 'Combien de diapositives pour une soutenance ?')}</summary><p>${t('اسأل أولا عن المدة المحددة في كليتك. وكقاعدة تقريبية: شريحة واحدة في الدقيقة على الأكثر. يخبرك الموقع إذا كان العدد كبيرا على المدة التي تكتبها.', 'Demandez d’abord la durée fixée par votre établissement. À titre indicatif : une diapositive par minute au maximum. Le site vous prévient si le nombre est trop élevé pour la durée indiquée.')}</p></details>
        <details><summary>${t('ما معنى النص بين [ ]؟', 'Que signifient les textes entre [ ] ?')}</summary><p>${t('هو إرشاد يذكرك بما يجب كتابته. يختفي عندما تكتب نصك، ويمكنك إخفاؤه كله قبل التحميل.', 'Ce sont des aides qui rappellent quoi écrire. Elles disparaissent dès que vous écrivez, et vous pouvez toutes les masquer avant le téléchargement.')}</p></details>
        <details><summary>${t('أين تذهب معلوماتي وصوري؟', 'Où vont mes textes et mes images ?')}</summary><p>${t('تبقى في جهازك. الملف يُنشأ داخل متصفحك، ولا نحفظ أي شيء: عند إغلاق الصفحة يُمسح كل شيء. حمّل ملف PowerPoint لتكمل العمل لاحقا.', 'Ils restent sur votre appareil. Le fichier est créé dans votre navigateur et rien n’est enregistré : tout s’efface à la fermeture. Téléchargez le PowerPoint pour continuer plus tard.')}</p></details>
      </div>
      <p class="dlegal">${t('تحضر مناقشة؟ <a href="/soutenance">ملف البحث في Word والمراجع وأسئلة اللجنة</a>.', 'Vous préparez une soutenance ? <a href="/soutenance">Mémoire Word, références et questions du jury</a>.')}</p>
      <p class="dlegal">${LEGAL}</p>
      <p class="dlegal">${t('تحتاج مبيانا أو إحصائيات لنتائجك؟ <a href="/tableaux">اصنع جدولك</a>. وطلبات التدريب والمناقشة في <a href="/documents">الوثائق الجاهزة</a>.', 'Des graphiques ou statistiques pour vos résultats ? <a href="/tableaux">Créez votre tableau</a>. Demandes de stage et de soutenance : <a href="/documents">documents prêts</a>.')}</p>
    </div>`
  });
}

function renderDeck(x, base) {
  const g = T.GROUPS.find((q) => q.id === x.g);
  const near = T.LIST.filter((q) => q.g === x.g && q !== x);
  const btn = (act, cls, label) => `<button type="button" class="cvb ${cls}" data-act="${act}">${label}</button>`;
  const op = (a, cls, label, aria) => `<button type="button" class="cvb ${cls}" data-do="${a}"${aria ? ` aria-label="${aria}" title="${aria}"` : ''}>${label}</button>`;
  const opts = (key, list) => `<div class="chips">${list.map((o) => `<button type="button" data-opt="${key}" data-v="${o[0]}">${o[1]}</button>`).join('')}</div>`;
  const lab = (a, b) => `<label class="l">${t(a, b)}</label>`;
  return layout(base, pathOf(x), {
    nav: 'pres', css: CSS, js: JS,
    title: t(`${esc(x.n[0])}: نموذج PowerPoint جاهز`, `${esc(x.n[1])} : modèle PowerPoint`),
    description: t(`${esc(x.n[0])}. ${esc(x.d[0])} املأ الشرائح في هاتفك أو حاسوبك وحمّل ملف PowerPoint قابلا للتعديل أو PDF مجانا.`, `${esc(x.n[1])}. ${esc(x.d[1])} À remplir sur téléphone ou ordinateur, PowerPoint modifiable ou PDF gratuit.`),
    body: `    <div class="cvw">
      <div class="dtop">
        <nav class="crumbs" aria-label="${t('مسار التصفح', 'Fil d’Ariane')}"><a href="/presentations">${t('عروض PowerPoint', 'Présentations')}</a> › ${t2(g.t)}</nav>
        <h1>${t2(x.n)}</h1>
        <p>${t2(x.d)}</p>
      </div>
      <div class="note" id="inAppNote" hidden>${t('أنت داخل تطبيق قد يمنع تحميل الملفات. قبل أن تبدأ، افتح القائمة (⋮ أو …) واختر «فتح في المتصفح».', 'Vous êtes dans une application qui peut bloquer les téléchargements. Avant de commencer, ouvrez le menu (⋮ ou …) puis « Ouvrir dans le navigateur ».')}</div>
      <noscript><div class="note">${t('تحتاج هذه الأداة إلى تفعيل JavaScript في المتصفح.', 'Cet outil nécessite JavaScript.')}</div></noscript>
      <div class="kstudio" id="deckStudio" data-deck="${x.id}">
        <div class="kv">
          <div class="kstage" id="kStage"></div>
          <div class="kops">
            ${op('prev', 'line sm', t('السابقة', 'Précédente'))}<b id="kPos" dir="ltr">1 / 1</b>${op('next', 'line sm', t('التالية', 'Suivante'))}
            <span class="grow"></span>
            ${op('play', 'soft sm', t('▶ تمرن على العرض', '▶ Répéter'))}
          </div>
          <div class="kstrip" id="kStrip"><button type="button" class="add" data-do="add">${t('+ شريحة', '+ Diapositive')}</button></div>
          <div class="kops">
            ${op('up', 'line sm', t('تقديم', 'Avancer'), t('نقل الشريحة إلى الأمام', 'Avancer la diapositive'))}
            ${op('down', 'line sm', t('تأخير', 'Reculer'), t('نقل الشريحة إلى الخلف', 'Reculer la diapositive'))}
            ${op('dup', 'line sm', t('نسخ', 'Dupliquer'))}
            ${op('del', 'red sm', t('حذف', 'Supprimer'))}
            ${op('undo', 'line sm', t('تراجع', 'Annuler'))}
          </div>
          <div class="card kpick" id="kPick" hidden>
            ${Object.keys(T.MORE).concat('section').filter((k) => k !== 'agenda').map((k) => `<button type="button" class="cvb soft sm" data-add="${k}">+ ${t2(T.TYPES[k].n)}</button>`).join('\n            ')}
          </div>
          <div class="ktime"><span id="kCount"></span> · <label for="kMin">${t('مدة العرض بالدقائق', 'Durée en minutes')}</label> <input class="in" id="kMin" type="number" inputmode="numeric" min="1" max="300" value="${x.min}"> <span id="kFit" role="status"></span></div>
        </div>
        <div class="ked">
          <div class="card kform" id="kForm"></div>
          <div class="card dset">
            ${lab('لغة العرض', 'Langue de la présentation')}${opts('lang', [['ar', 'العربية'], ['fr', 'Français']])}
            ${lab('التصميم', 'Style')}<div class="klooks" id="kLooks">${LOOKS.map((l) => `<button type="button" data-opt="look" data-v="${l[0]}"><span class="th"></span>${t2(l[1])}</button>`).join('')}</div>
            ${lab('اللون', 'Couleur')}<div class="kcol">${COLORS.map((c, i) => `<button type="button" data-color="${c[0]}" data-color2="${c[1]}" style="background:linear-gradient(135deg,${c[0]} 62%,${c[1]} 62%)" aria-label="${t('اللون', 'Couleur')} ${i + 1}"></button>`).join('')}<label title="${t('لون آخر', 'Autre couleur')}"><input type="color" id="kColor" value="#0b6b50" aria-label="${t('لون آخر', 'Autre couleur')}"></label></div>
            ${lab('الخط', 'Police')}${opts('font', [['plex', t('عصري', 'Moderne')], ['amiri', t('كلاسيكي', 'Classique')]])}
            <label class="l" for="kFoot">${t('سطر أسفل كل شريحة (اختياري)', 'Pied de page (facultatif)')}</label><input type="text" class="in" id="kFoot" maxlength="120" autocomplete="off" placeholder="${t('مثال: عنوان مختصر للبحث', 'Ex. : titre court du travail')}">
            <label class="dchk"><input type="checkbox" id="kNum" checked>${t('ترقيم الشرائح', 'Numéroter les diapositives')}</label>
          </div>
          <div class="card ddl">
            <div class="row">
              ${btn('pptx', 'ppt', ICON_DL + 'PowerPoint')}
              ${btn('pdf', 'green', ICON_DL + 'PDF')}
            </div>
            <label class="dchk"><input type="checkbox" id="kBare">${t('إخفاء نصوص الإرشاد [ ] من الملف', 'Masquer les textes d’aide [ ] dans le fichier')}</label>
            <div class="hint">${t('ملف PowerPoint تعدل فيه كل كلمة. واحتفظ بنسخة PDF في مفتاح USB: تفتح في أي حاسوب.', 'Le PowerPoint est entièrement modifiable. Gardez aussi un PDF sur une clé USB : il s’ouvre sur n’importe quel ordinateur.')}</div>
            <div class="hint"><b>${t('لا نحفظ أي شيء.', 'Rien n’est enregistré.')}</b> ${t('ما تكتبه وصورك لا تصل إلينا ولا تبقى في هذا الجهاز: يُمسح كل شيء عند إغلاق الصفحة، فحمّل عرضك قبل الخروج.', 'Vos textes et vos images ne nous parviennent pas et ne restent pas sur cet appareil : tout s’efface à la fermeture de la page. Téléchargez votre présentation avant de partir.')}</div>
            <div style="margin-top:10px">${btn('wipe', 'red sm', t('مسح كل شيء', 'Tout effacer'))}</div>
          </div>
        </div>
      </div>
      <p class="dlegal">${t('تحضر مناقشة؟ <a href="/soutenance">ملف البحث في Word والمراجع وأسئلة اللجنة</a>.', 'Vous préparez une soutenance ? <a href="/soutenance">Mémoire Word, références et questions du jury</a>.')}</p>
      <p class="dlegal">${LEGAL}</p>
      <section class="dg">
        <h2>${t('عروض أخرى جاهزة', 'Autres présentations')}</h2><p></p>
        <div class="dcards">
${near.map((q) => `          <a class="dcard" href="${pathOf(q)}"><div><h3>${t2(q.n)}</h3><p>${t2(q.d)}</p></div></a>`).join('\n')}
        </div>
        <p style="margin-top:14px"><a href="/presentations">${t('كل العروض الجاهزة', 'Toutes les présentations')}</a></p>
      </section>
    </div>
    <div class="mbar">
      ${btn('pptx', 'ppt sm', ICON_DL + 'PowerPoint')}
      ${btn('pdf', 'green sm', ICON_DL + 'PDF')}
    </div>
    <div class="toast" id="docToast" role="status" aria-live="polite"></div>`
  });
}

module.exports = { find: T.find, renderHub, renderDeck };
