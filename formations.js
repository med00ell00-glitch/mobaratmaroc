'use strict';

// التكوينات الجامعية: /formations (البحث)، صفحة لكل شهادة، وصفحة لكل جامعة.
// اللائحة فـ public/formations-data.json مأخوذة من مواقع الجامعات ولائحة الوزارة، ومصدر كل جامعة مكتوب معها
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const C = require('./public/formations-core');
const DATA = require('./public/formations-data.json');
const { layout, t, t2 } = require('./documents');

const ROOT = '/formations';
const ROWS = C.prepare(DATA);
const VERSION = crypto.createHash('sha256').update(fs.readFileSync(path.join(__dirname, 'public', 'formations-data.json'))).digest('hex').slice(0, 10);
const TOTAL = ROWS.length;
const { esc, title } = C;
const DATE = DATA.date.split('-').reverse().join('/');

const count = (list, key) => list.reduce((o, r) => { [].concat(r[key]).forEach((k) => { o[k] = (o[k] || 0) + 1; }); return o; }, {});
const BY_D = count(ROWS, 'd'), BY_F = count(ROWS, 'f');
// 5 جامعات، 23 جامعة، 145 تكوينا، 200 تكوين
const num = (n, few, acc, gen) => n + ' ' + (n % 100 >= 3 && n % 100 <= 10 ? few : n % 100 > 10 ? acc : gen);
const nForm = (n) => num(n, 'تكوينات', 'تكوينا', 'تكوين'), nUni = (n) => num(n, 'جامعات', 'جامعة', 'جامعة');
const uName = (u) => t(esc(u.ar), esc(u.fr));
const cityName = (i) => t(DATA.city[i][0], esc(DATA.city[i][1]));
const citiesOf = (ui) => { const c = count(ROWS.filter((r) => r.u === ui), 'c'); return Object.keys(c).sort((a, b) => c[b] - c[a]).map(Number); };
const PUBLIC = DATA.univ.filter((u) => u.k === 'p'), OTHER = DATA.univ.filter((u) => u.k !== 'p');
const ext = (url, label) => `<a href="${esc(url)}" target="_blank" rel="noopener">${label}</a>`;

const LEGAL = t(`هذا دليل يساعد على البحث، وليس موقعا رسميا لأي جامعة. راجعنا المصادر يوم ${DATE}. قد تتغير التكوينات وشروط القبول من سنة إلى أخرى، فتأكد دائما من موقع الجامعة قبل الترشيح أو الأداء.`,
  `Ce guide aide à chercher ; ce n’est le site officiel d’aucune université. Sources consultées le ${DATE}. Les formations et les conditions d’accès changent d’une année à l’autre : vérifiez toujours sur le site de l’université avant de candidater ou de payer.`);

// صفحات الشهادات
const PAGES = {
  licence: {
    d: 'l', h: ['الإجازة في الجامعات المغربية', 'Licences des universités marocaines'],
    ti: ['لائحة تكوينات الإجازة في المغرب حسب الجامعة والمجال', 'Liste des licences au Maroc par université et domaine'],
    s: ['ثلاث سنوات بعد البكالوريا (6 فصول)', '3 ans après le bac (6 semestres)'],
    p: [['تشمل اللائحة الإجازة العادية، ومسار التميز، والإجازة في العلوم والتقنيات، والإجازة في التربية.', 'La liste comprend la licence, le parcours d’excellence, la licence en sciences et techniques et la licence d’éducation.'],
      ['«الجذع المشترك» يعني أن الطلبة يبدؤون بدروس موحدة ثم يختارون المسار بعد ذلك.', '« Tronc commun » : les étudiants suivent d’abord des cours communs, puis choisissent leur parcours.']]
  },
  'licence-professionnelle': {
    d: 'lp', h: ['الإجازة المهنية والباشلور في التكنولوجيا', 'Licences professionnelles et bachelors en technologie'],
    ti: ['لائحة الإجازة المهنية والباشلور في التكنولوجيا بالمغرب', 'Licences professionnelles et bachelors en technologie au Maroc'],
    s: ['سنة واحدة غالبا بعد دبلوم سنتين (bac+2)', 'Souvent un an après un diplôme bac+2'],
    p: [['الباشلور في التكنولوجيا تمنحه المدارس العليا للتكنولوجيا (EST)، ومدته سنة واحدة بعد دبلوم سنتين (bac+2).', 'Le bachelor en technologie est délivré par les écoles supérieures de technologie (EST), en un an après un bac+2.'],
      ['أما الإجازات المهنية فهي التي تسميها الجامعات في مواقعها «مهنية». جامعات أخرى لا تنشر في لائحتها إلا الإجازة العادية ومسار التميز.', 'Les licences professionnelles sont celles que les universités nomment « professionnelles » sur leur site. D’autres universités ne publient que la licence et le parcours d’excellence.'],
      ['«تكوين مستمر» يعني شهادة تمنحها الجامعة نفسها، ويكون غالبا بمقابل. اسأل عن الثمن وعن قيمة الشهادة قبل التسجيل.', '« Formation continue » : diplôme délivré au nom de l’université, le plus souvent payant. Demandez le tarif et la valeur du diplôme avant de vous inscrire.']]
  },
  master: {
    d: 'm', h: ['الماستر في الجامعات المغربية', 'Masters des universités marocaines'],
    ti: ['لائحة تكوينات الماستر في المغرب حسب الجامعة والمجال', 'Liste des masters au Maroc par université et domaine'],
    s: ['سنتان بعد الإجازة (4 فصول)', '2 ans après la licence (4 semestres)'],
    p: [['تشمل اللائحة الماستر، ومسار التميز، والماستر المتخصص، والماستر في العلوم والتقنيات.', 'La liste comprend le master, le parcours d’excellence, le master spécialisé et le master en sciences et techniques.'],
      ['وجود الماستر في اللائحة لا يعني أن باب الترشيح مفتوح الآن. تواريخ الترشيح وشروطه تعلنها كل كلية في موقعها.', 'La présence d’un master dans la liste ne signifie pas que les candidatures sont ouvertes : chaque établissement annonce ses dates et ses conditions sur son site.']]
  },
  doctorat: {
    d: 'd', h: ['الدكتوراه في الجامعات المغربية', 'Doctorats des universités marocaines'],
    ti: ['لائحة تكوينات الدكتوراه في المغرب حسب الجامعة', 'Liste des formations doctorales au Maroc par université'],
    s: ['ثلاث سنوات بعد الماستر، قابلة للتمديد', '3 ans après le master, avec prolongation possible'],
    p: [['اللائحة تضم التكوينات التي نشرتها الجامعات فقط. الجامعات التي لم نجد لها لائحة كاملة مذكورة أسفل الصفحة.', 'La liste ne contient que les formations publiées par les universités. Celles dont nous n’avons pas trouvé la liste complète sont indiquées plus bas.'],
      ['مواضيع البحث المفتوحة والمشرفون تعلنها مراكز الدكتوراه في كل جامعة.', 'Les sujets ouverts et les encadrants sont annoncés par les centres d’études doctorales.']]
  }
};
const find = (id) => (Object.hasOwn(PAGES, id) ? { page: id } : (() => { const i = DATA.univ.findIndex((u) => u.id === id); return i < 0 ? null : { univ: i }; })());
const PATHS = [ROOT].concat(Object.keys(PAGES).map((k) => ROOT + '/' + k), DATA.univ.map((u) => ROOT + '/' + u.id));

const SEARCH = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg>';
function finder(fixed) {
  const sel = (name, label, any, options) => `<label><span>${label}</span><select name="${name}"><option value="">${any}</option>${options}</select></label>`;
  const opt = (v, label, n) => `<option value="${esc(v)}">${label}${n ? ` (${n})` : ''}</option>`;
  const uni = (L) => L.map((u) => opt(u.id, uName(u))).join('');
  const cities = Object.keys(count(ROWS, 'c')).map(Number).sort((a, b) => DATA.city[a][1].localeCompare(DATA.city[b][1], 'fr'));
  return `<div class="card fm-find" id="fmFind" data-src="/formations-data.json?v=${VERSION}"${fixed ? ` data-d="${fixed}"` : ''}>
        <form role="search" autocomplete="off">
          <div class="fm-q">${SEARCH}<input name="q" type="search" enterkeyhint="search" maxlength="80" aria-label="${t('ابحث عن تكوين', 'Rechercher une formation')}" placeholder="${t('مثال: قانون الأعمال، أكادير', 'Ex. : informatique, Agadir')}"></div>
          <div class="fm-s">
            ${fixed ? '' : sel('d', t('الشهادة', 'Diplôme'), t('كل الشهادات', 'Tous les diplômes'), C.DIPLOMAS.map((x) => opt(x[0], t(x[1], x[2]))).join(''))}
            ${sel('f', t('المجال', 'Domaine'), t('كل المجالات', 'Tous les domaines'), C.FIELDS.map((x) => opt(x[0], t(x[1], x[2]))).join(''))}
            ${sel('u', t('الجامعة', 'Université'), t('كل الجامعات', 'Toutes les universités'), `<optgroup label="${t('جامعات عمومية', 'Universités publiques')}">${uni(PUBLIC)}</optgroup><optgroup label="${t('جامعات أخرى', 'Autres universités')}">${uni(OTHER)}</optgroup>`)}
            ${sel('v', t('المدينة', 'Ville'), t('كل المدن', 'Toutes les villes'), cities.map((i) => opt(DATA.city[i][1], cityName(i))).join(''))}
          </div>
          <button type="button" class="fm-x" id="fmClear" hidden>${t('مسح الاختيارات', 'Effacer les filtres')}</button>
        </form>
        <noscript><p class="hint">${t('يحتاج البحث إلى JavaScript. يمكنك تصفح صفحات الجامعات أسفله دونه.', 'La recherche nécessite JavaScript. Les pages des universités ci-dessous restent accessibles sans lui.')}</p></noscript>
      </div>
      <section class="fm-out" id="fmOut" hidden aria-label="${t('النتائج', 'Résultats')}">
        <p class="fm-count" id="fmCount" role="status" aria-live="polite">${t('جار التحميل…', 'Chargement…')}</p>
        <ul class="fm-list" id="fmList"></ul>
        <button type="button" class="cvb line fm-more" id="fmMore" hidden></button>
      </section>`;
}

const tile = (id) => { const p = PAGES[id], x = C.DIPLOMAS.find((y) => y[0] === p.d); return `<a class="fm-t d-${p.d}" href="${ROOT}/${id}"><b>${t(x[1], x[2])}</b><strong>${BY_D[p.d]}</strong><small>${t2(p.s)}</small></a>`; };
const uCard = (u) => {
  const i = DATA.univ.indexOf(u), n = count(ROWS.filter((r) => r.u === i), 'd'), cs = citiesOf(i);
  return `<a class="fm-u" href="${ROOT}/${u.id}"><span class="fm-sig" aria-hidden="true">${esc(u.s)}</span><span class="fm-ut"><b>${uName(u)}</b><small>${cs.slice(0, 4).map(cityName).join(t('، ', ', '))}${cs.length > 4 ? '…' : ''}</small><span class="fm-c">${C.DIPLOMAS.filter((d) => n[d[0]]).map((d) => `<i class="d-${d[0]}">${t(d[1], d[2])} <em>${n[d[0]]}</em></i>`).join('')}</span></span></a>`;
};
const universities = () => `<h2 class="cv-h2">${t('الجامعات العمومية', 'Universités publiques')}</h2>
      <div class="fm-us">${PUBLIC.map(uCard).join('')}</div>
      <h2 class="cv-h2">${t('جامعات خاصة أو بشراكة مع الدولة', 'Universités privées ou en partenariat avec l’État')}</h2>
      <p class="fm-sub">${t('الدراسة فيها بمقابل، مع إمكانية المنحة في بعضها. باستثناء جامعة الأخوين، مصدرنا لائحة وزارة التعليم العالي للمسالك المعتمدة 2025-2026.', 'Études payantes, avec des bourses dans certaines. Sauf pour Al Akhawayn, notre source est la liste 2025-2026 des filières accréditées du ministère de l’Enseignement supérieur.')}</p>
      <div class="fm-us">${OTHER.map(uCard).join('')}</div>`;
const fieldLinks = (base, by) => C.FIELDS.map((f, i) => (by[i] ? `<a data-set="f=${f[0]}" href="${base}#f=${f[0]}">${t(f[1], f[2])} <em>${by[i]}</em></a>` : '')).join('');
const faq = (L) => `<h2 class="cv-h2">${t('أسئلة متكررة', 'Questions fréquentes')}</h2>
      <div class="card faq">
${L.map((q) => `        <details><summary>${t2(q[0])}</summary><p>${t2(q[1])}</p></details>`).join('\n')}
      </div>`;
const FAQ = [
  [['من أين تأتي هذه المعلومات؟', 'D’où viennent ces informations ?'], ['من مواقع الجامعات نفسها، ومن لائحة وزارة التعليم العالي بالنسبة للجامعات الخاصة. في صفحة كل جامعة تجد رابط المصدر وسنته.', 'Des sites des universités elles-mêmes et, pour les universités privées, de la liste du ministère. La page de chaque université donne le lien de la source et son année.']],
  [['هل هذه كل التكوينات الموجودة في المغرب؟', 'Est-ce que toutes les formations du Maroc y sont ?'], ['هي ما وجدناه منشورا يوم المراجعة، وقد توجد تكوينات لم تنشرها الجامعة أو أضيفت بعد ذلك. لا تشمل اللائحة جامعة القرويين ولا مدارس المهندسين والمعاهد خارج الجامعات ولا المدارس الخاصة غير التابعة لجامعة.', 'C’est ce que nous avons trouvé publié à la date de consultation ; des formations non publiées ou ajoutées depuis peuvent manquer. La liste ne couvre ni l’université Al Quaraouiyine, ni les écoles et instituts hors universités, ni les écoles privées non rattachées à une université.']],
  [['كيف أترشح؟', 'Comment candidater ?'], ['الترشيح يكون لدى الجامعة أو الكلية وليس عندنا. افتح المصدر، ثم ابحث في موقع الكلية عن إعلان التسجيل وتواريخه.', 'Auprès de l’université ou de la faculté, pas chez nous. Ouvrez la source, puis cherchez l’avis d’inscription et ses dates sur le site de l’établissement.']],
  [['ماذا يعني «تأكد من التجديد»؟', 'Que signifie « renouvellement à vérifier » ?'], ['اعتماد المسلك في اللائحة المنشورة ينتهي مع السنة الجامعية 2025-2026. قد يكون جُدد بعد ذلك، فاطلب من الجامعة ما يثبت الاعتماد الجديد قبل التسجيل.', 'L’accréditation publiée s’arrête à la fin de l’année universitaire 2025-2026. Elle a pu être renouvelée depuis : demandez à l’université la preuve de la nouvelle accréditation avant de vous inscrire.']],
  [['هل تحفظون ما أبحث عنه؟', 'Gardez-vous mes recherches ?'], ['لا. البحث يتم داخل جهازك ولا يصل إلينا ما تكتبه.', 'Non. La recherche se fait sur votre appareil et ce que vous écrivez ne nous parvient pas.']]
];
const NEXT = `<div class="fm-next"><a href="/soutenance">${t('تحضير بحث التخرج والمناقشة', 'Préparer mémoire et soutenance')}</a><a href="/documents">${t('طلبات ووثائق جاهزة', 'Demandes et documents prêts')}</a><a href="/cv">${t('السيرة الذاتية', 'Créer mon CV')}</a></div>`;
const JS = ['formations-core.js', 'formations.js'];

function renderHub(base) {
  return layout(base, ROOT, {
    stats: true, nav: 'form', css: ['formations.css'], js: JS,
    title: t('دليل الإجازة والماستر والدكتوراه في الجامعات المغربية', 'Licence, master, doctorat : les formations des universités au Maroc'),
    description: t(`ابحث في ${nForm(TOTAL)} في ${nUni(DATA.univ.length)} مغربية: الإجازة، الإجازة المهنية، الماستر والدكتوراه، حسب المجال والمدينة، مع رابط المصدر.`, `Cherchez parmi ${TOTAL} formations de ${DATA.univ.length} universités marocaines : licence, licence professionnelle, master et doctorat, par domaine et par ville, avec la source.`),
    body: `    <section class="cvh dhero fm-hero">
      <div class="cvh-in"><div>
        <span class="cvh-badge">${t(`<b>${TOTAL}</b> تكوينا · <b>${DATA.univ.length}</b> جامعة · المصدر مع كل جامعة`, `<b>${TOTAL}</b> formations · <b>${DATA.univ.length}</b> universités · source indiquée`)}</span>
        <h1>${t('اعثر على <em>الإجازة أو الماستر أو الدكتوراه</em> التي تبحث عنها', 'Trouvez votre <em>licence, master ou doctorat</em>')}</h1>
        <p class="lead">${t('كل ما نشرته الجامعات المغربية في مكان واحد: اختر الشهادة والمجال والمدينة، ثم افتح المصدر للتأكد.', 'Ce que publient les universités marocaines, au même endroit : choisissez le diplôme, le domaine et la ville, puis ouvrez la source pour vérifier.')}</p>
      </div></div>
    </section>
    <div class="cvw fm">
      ${finder('')}
      <div id="fmBrowse">
        <div class="fm-ts">${Object.keys(PAGES).map(tile).join('')}</div>
        <h2 class="cv-h2">${t('حسب المجال', 'Par domaine')}</h2>
        <div class="fm-fs">${fieldLinks(ROOT, BY_F)}</div>
        ${universities()}
      </div>
      ${faq(FAQ)}
      <p class="dlegal">${LEGAL}</p>
      ${NEXT}
    </div>`
  });
}

function crumbs(name) {
  return `<nav class="crumbs" aria-label="${t('مسار التصفح', 'Fil d’Ariane')}"><a href="${ROOT}">${t('التكوينات الجامعية', 'Formations universitaires')}</a> › ${name}</nav>`;
}

function renderDiploma(id, base) {
  const p = PAGES[id], x = C.DIPLOMAS.find((y) => y[0] === p.d), rows = ROWS.filter((r) => r.d === p.d), by = count(rows, 'u'), n = BY_D[p.d];
  const with_ = DATA.univ.map((u, i) => ({ u, n: by[i] || 0 })).filter((z) => z.n).sort((a, b) => b.n - a.n);
  const missing = p.d === 'd' ? DATA.univ.filter((u) => u.nd) : [];
  return layout(base, ROOT + '/' + id, {
    stats: true, nav: 'form', css: ['formations.css'], js: JS,
    title: t2(p.ti),
    description: t(`${nForm(n)} في ${nUni(with_.length)} مغربية (${x[1]}). ابحث حسب المجال والجامعة والمدينة، مع رابط المصدر لكل جامعة.`, `${x[2]} : ${n} formations dans ${with_.length} universités marocaines. Cherchez par domaine, université et ville, avec le lien de la source.`),
    body: `    <div class="cvw fm">
      <div class="dtop">
        ${crumbs(t(x[1], x[2]))}
        <h1>${t2(p.h)}</h1>
        <p>${t(`${nForm(n)} في ${nUni(with_.length)}`, `${n} formations dans ${with_.length} universités`)} · ${t2(p.s)}</p>
      </div>
      <div class="fm-tabs">${Object.keys(PAGES).map((k) => { const y = C.DIPLOMAS.find((z) => z[0] === PAGES[k].d); return `<a class="d-${y[0]}" href="${ROOT}/${k}"${k === id ? ' aria-current="page"' : ''}>${t(y[1], y[2])}</a>`; }).join('')}</div>
      ${finder(p.d)}
      <div class="card fm-info">${p.p.map((z) => `<p>${t2(z)}</p>`).join('')}</div>
      <h2 class="cv-h2">${t('حسب المجال', 'Par domaine')}</h2>
      <div class="fm-fs">${fieldLinks(ROOT + '/' + id, count(rows, 'f'))}</div>
      <h2 class="cv-h2">${t('حسب الجامعة', 'Par université')}</h2>
      <div class="fm-fs">${with_.map((z) => `<a href="${ROOT}/${z.u.id}#${p.d}">${uName(z.u)} <em>${z.n}</em></a>`).join('')}</div>
      ${missing.length ? `<h2 class="cv-h2">${t('جامعات لائحتها غير منشورة أو جزئية', 'Universités sans liste complète publiée')}</h2>
      <div class="card fm-info">${missing.map((u) => `<p><a href="${ROOT}/${u.id}">${uName(u)}</a>: ${t2(u.nd)}${u.dl ? ' ' + ext(u.dl, t('مركز الدكتوراه', 'Centre doctoral')) : ''}</p>`).join('')}</div>` : ''}
      <p class="dlegal">${LEGAL}</p>
      ${NEXT}
    </div>`
  });
}

function renderUniversity(i, base) {
  const u = DATA.univ[i], rows = ROWS.filter((r) => r.u === i), n = count(rows, 'd'), cs = citiesOf(i);
  const item = (r) => {
    const label = C.TYPES[r.type], plain = r.type === 0 || r.type === 4 || r.type === 7 || r.type === 12;
    const key = r.f.map((f) => C.FIELDS[f][1] + ' ' + C.FIELDS[f][2]).join(' ');
    const name = title(r.t);
    return `<li class="fm-p" data-d="${r.d}" data-k="${esc(key)}">${r.url ? ext(r.url, name) : name}${r.alt ? `<small>${title(r.alt)}</small>` : ''}${plain ? '' : `<span class="fm-k">${t(label[1], label[2])}</span>`}${r.x > 2026 ? C.accred(r.x, t) : ''}</li>`;
  };
  const ests = DATA.est.map((e, k) => ({ e, k, rows: rows.filter((r) => r.e === k) })).filter((z) => z.rows.length);
  return layout(base, ROOT + '/' + u.id, {
    stats: true, nav: 'form', css: ['formations.css'], js: JS,
    title: t(`${esc(u.ar)}: لائحة الإجازة والماستر${n.d ? ' والدكتوراه' : ''}`, `${esc(u.fr)} : licences, masters${n.d ? ', doctorats' : ''}`),
    description: t(`${nForm(rows.length)} في ${esc(u.ar)} (${cs.slice(0, 3).map((c) => DATA.city[c][0]).join('، ')}) مرتبة حسب الكلية والشهادة، مع رابط المصدر.`, `${rows.length} formations de l’${esc(u.fr)} (${cs.slice(0, 3).map((c) => esc(DATA.city[c][1])).join(', ')}), classées par établissement et diplôme, avec la source.`),
    body: `    <div class="cvw fm">
      <div class="dtop">
        ${crumbs(uName(u))}
        <h1>${uName(u)}</h1>
        <p>${t(nForm(rows.length), `${rows.length} formations`)} · ${cs.map(cityName).join(t('، ', ', '))}</p>
      </div>
      <div class="card fm-src"><b>${t('المصدر', 'Source')}</b> <span>${t2(u.w)}</span><div>${u.src.map((s) => ext(s[0], t(s[1], s[2]))).join('')}</div>${u.nd ? `<p>${t2(u.nd)}${u.dl ? ' ' + ext(u.dl, t('مركز الدكتوراه', 'Centre doctoral')) : ''}</p>` : ''}</div>
      ${rows.some((r) => r.x) ? `<div class="card fm-info fm-warn"><p>${t('اعتماد التكوينات التي لا تحمل علامة خضراء منشور إلى نهاية السنة الجامعية 2025/2026. قد يكون جُدد بعد ذلك، فاطلب من الجامعة ما يثبت الاعتماد الجديد قبل التسجيل.', 'Pour les formations sans étiquette verte, l’accréditation publiée va jusqu’à la fin de l’année 2025/2026. Elle a pu être renouvelée depuis : demandez-en la preuve à l’université avant de vous inscrire.')}</p></div>` : ''}
      <div class="card fm-find"><div class="fm-q">${SEARCH}<input id="fmUq" type="search" maxlength="80" autocomplete="off" enterkeyhint="search" aria-label="${t('ابحث في هذه الجامعة', 'Rechercher dans cette université')}" placeholder="${t('ابحث في هذه الجامعة', 'Rechercher dans cette université')}"></div>
        <div class="fm-tabs" role="group" aria-label="${t('الشهادة', 'Diplôme')}"><button type="button" data-ud="" aria-pressed="true">${t('الكل', 'Tout')} <em>${rows.length}</em></button>${C.DIPLOMAS.filter((d) => n[d[0]]).map((d) => `<button type="button" class="d-${d[0]}" data-ud="${d[0]}" aria-pressed="false">${t(d[1], d[2])} <em>${n[d[0]]}</em></button>`).join('')}</div>
      </div>
      <div id="fmUni">
${ests.map((z) => `        <section class="card fm-e"><h2>${t(esc(z.e[2] || z.e[1]), esc(z.e[1]))} <small>${cityName(z.e[3])} · <span class="fm-n">${z.rows.length}</span></small></h2>
${C.DIPLOMAS.map((d) => { const L = z.rows.filter((r) => r.d === d[0]); return L.length ? `          <div class="fm-g d-${d[0]}"><h3>${t(d[1], d[2])}</h3><ul>${L.map(item).join('')}</ul></div>` : ''; }).filter(Boolean).join('\n')}
        </section>`).join('\n')}
      </div>
      <p class="card dnone" id="fmUnone" hidden>${t('لا توجد نتيجة في هذه الجامعة.', 'Aucun résultat dans cette université.')} <a href="${ROOT}">${t('ابحث في كل الجامعات', 'Chercher dans toutes les universités')}</a></p>
      <p class="dlegal">${LEGAL}</p>
      ${NEXT}
    </div>`
  });
}
const render = (hit, base) => (hit.page ? renderDiploma(hit.page, base) : renderUniversity(hit.univ, base));

module.exports = { find, renderHub, render, PATHS, DATA, ROWS, TOTAL };
