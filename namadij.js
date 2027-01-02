'use strict';

// نماذج امتحانات المباريات السابقة: /namadij (مرتبة حسب القطاع) و /namadij/:id (ورقة الامتحان).
// الأسئلة فـ namadij-data.js، وطريقة كتابتها مشروحة فأول الملف
const DATA = require('./namadij-data');
const { layout, t, t2 } = require('./documents');
const { esc, loadJobs, expiryInfo } = require('./seo');
const escHtml = esc;
const { SECTORS } = require('./public/job-facets');

const ROOT = '/namadij';
const byDate = (a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0);
const LIST = DATA.slice().sort(byDate);
const GROUPS = SECTORS.map((s) => ({ s, list: LIST.filter((x) => x.s === s.key) })).filter((g) => g.list.length);
const find = (id) => LIST.find((x) => x.id === id) || null;
const PATHS = [ROOT].concat(LIST.map((x) => ROOT + '/' + x.id));

const MONTHS = [['يناير', 'janvier'], ['فبراير', 'février'], ['مارس', 'mars'], ['أبريل', 'avril'], ['ماي', 'mai'], ['يونيو', 'juin'], ['يوليوز', 'juillet'], ['غشت', 'août'], ['شتنبر', 'septembre'], ['أكتوبر', 'octobre'], ['نونبر', 'novembre'], ['دجنبر', 'décembre']];
const when = (iso) => { const [y, m, d] = iso.split('-').map(Number), n = MONTHS[m - 1]; return [`${d ? d + ' ' : ''}${n[0]} ${y}`, `${d ? (d === 1 ? '1er' : d) + ' ' : ''}${n[1]} ${y}`]; };
const hours = (n) => t(n === 1 ? 'ساعة واحدة' : n === 2 ? 'ساعتان' : n + ' ساعات', n + ' h');
const duration = (v) => {
  if (!v) return '';
  const l = [].concat(v);
  if (l.length > 1 && new Set(l).size === 1) return hours(l[0]) + t(' لكل اختبار', ' par épreuve');
  return l.map(hours).join(t(' ثم ', ' puis '));
};
const nPapers = (n) => t(n === 1 ? 'نموذج واحد' : n === 2 ? 'نموذجان' : n + (n > 10 ? ' نموذجا' : ' نماذج'), n + (n > 1 ? ' sujets' : ' sujet'));
const langs = (x) => x.l || ['ar', 'fr'].filter((l) => new RegExp('^@' + l + '$', 'm').test(x.body));
const isQcm = (x) => (x.body.match(/^(a|أ)\) /gm) || []).length >= 10;

// من الكتابة البسيطة إلى HTML
function renderBody(body) {
  const esc = (v) => escHtml(v).replace(/ ([:;?!»])/g, '\u00a0$1').replace(/« /g, '«\u00a0'); // الفرنسية: العلامة تبقى مع كلمتها
  let out = '', open = '', code = null, table = null, sec = false;
  const close = () => { if (open) { out += `</${open}>`; open = ''; } };
  const endTable = () => { if (!table) return; const [h, ...rows] = table; out += `<div class="nm-tb"><table><thead><tr>${h.map((c) => `<th scope="col">${c}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`; table = null; };
  const item = (cls, mark, text) => { if (open !== 'ul') { close(); out += '<ul class="nm-l">'; open = 'ul'; } out += `<li class="${cls}">${mark ? `<b>${mark}</b> ` : ''}<span>${text}</span></li>`; };
  for (const line of body.trim().split('\n')) {
    if (line === '~~~') { if (code) { out += `<pre dir="ltr">${code.join('\n')}</pre>`; code = null; } else { close(); endTable(); code = []; } continue; }
    if (code) { code.push(escHtml(line)); continue; }
    if (line.startsWith('|')) { close(); (table = table || []).push(line.slice(1, -1).split('|').map((c) => esc(c.trim()))); continue; }
    endTable();
    let m;
    if ((m = /^@(ar|fr|en|es)$/.exec(line))) { close(); if (sec) out += '</section>'; out += `<section lang="${m[1]}" dir="${m[1] === 'ar' ? 'rtl' : 'ltr'}">`; sec = true; }
    else if ((m = /^(##?) (.+)/.exec(line))) { close(); const h = m[1] === '#' ? 'h2' : 'h3'; out += `<${h}>${esc(m[2])}</${h}>`; }
    else if ((m = /^- (.+)/.exec(line))) item('dot', '', esc(m[1]));
    else if ((m = /^(\d+(?:\.\d+)*\.) (.+)/.exec(line))) { close(); out += `<p class="q"><b>${m[1]}</b> <span>${esc(m[2])}</span></p>`; }
    else if ((m = /^([a-zأبج]\)) (.+)/.exec(line))) item('ch', m[1], esc(m[2]));
    else if ((m = /^> (.+)/.exec(line))) { close(); out += `<blockquote>${esc(m[1])}</blockquote>`; }
    else if ((m = /^! (.+)\|\|(.+)/.exec(line))) { close(); out += `<p class="nm-n" lang="{{t:ar||fr}}" dir="{{t:rtl||ltr}}">${t(escHtml(m[1]), esc(m[2]))}</p>`; }
    else if (line.trim()) { close(); out += `<p>${esc(line)}</p>`; }
  }
  close(); endTable();
  return out + (sec ? '</section>' : '');
}

const card = (x) => {
  const d = when(x.date), L = langs(x);
  return `<a class="nm-c s-${x.s}" href="${ROOT}/${x.id}"><span class="nm-y" aria-hidden="true">${x.date.slice(0, 4)}</span><span class="nm-t"><small>${t2(x.org)}</small><b>${t2(x.t)}</b><span>${t2(x.sp)}</span><i>${t2(d)}${isQcm(x) ? ' · ' + t('أسئلة باختيارات', 'QCM') : ''} · ${L.map((l) => (l === 'ar' ? t('بالعربية', 'en arabe') : t('بالفرنسية', 'en français'))).join(t(' و', ' et '))}</i></span></a>`;
};
const ORIGIN = t('هذه أسئلة وضعتها إدارات عمومية في مباريات سابقة. أعدنا كتابتها من صور أوراق الامتحان، ولا ننشر إلا ورقة يظهر عليها اسم الإدارة وتاريخ المباراة. الموقع مستقل وغير تابع لأي إدارة.',
  'Ces sujets ont été posés par des administrations publiques lors de concours passés. Nous les avons ressaisis à partir de photos des feuilles d’examen, et ne publions que des feuilles portant le nom de l’administration et la date du concours. Ce site est indépendant de toute administration.');
const CHANGED = t('قد تغير الإدارة البرنامج أو المدة أو المعامل من مباراة إلى أخرى: اعتمد دائما على إعلان مباراتك. بعض الأسئلة القديمة مرتبطة بقوانين أو أرقام أو برامج تغيرت منذ ذلك الحين.',
  'Le programme, la durée et le coefficient peuvent changer d’un concours à l’autre : fiez-vous toujours à l’avis de votre concours. Certaines questions anciennes portent sur des lois, des chiffres ou des logiciels qui ont évolué depuis.');
const NEXT = `<div class="fm-next"><a href="/">${t('المباريات المفتوحة الآن', 'Concours ouverts')}</a><a href="/articles">${t('نصائح للمباريات', 'Conseils pour les concours')}</a><a href="/cv">${t('السيرة الذاتية', 'Créer mon CV')}</a></div>`;
const FAQ = [
  [['هل توجد أجوبة؟', 'Y a-t-il des corrigés ?'], ['لا. الإدارات لا تنشر عادة الأجوبة، ولا نريد أن نعطيك جوابا غير مؤكد. جرب أن تجيب في المدة المكتوبة على الورقة، ثم راجع دروسك.', 'Non. Les administrations ne publient généralement pas de corrigé et nous ne voulons pas donner de réponse incertaine. Répondez dans le temps indiqué sur la feuille, puis vérifiez dans vos cours.']],
  [['هل ستتكرر نفس الأسئلة؟', 'Les mêmes questions reviennent-elles ?'], ['لا أحد يضمن ذلك. فائدة هذه النماذج أن تتعرف على شكل الاختبار ومستواه ونوع المواضيع.', 'Personne ne peut le garantir. Ces sujets servent à connaître la forme, le niveau et le type de thèmes.']],
  [['لم أجد القطاع الذي أبحث عنه، ماذا أفعل؟', 'Mon secteur n’y est pas, que faire ?'], ['نضيف النماذج بعد التأكد منها. إذا كانت عندك ورقة امتحان يظهر عليها اسم الإدارة والتاريخ، <a href="/contact.html">راسلنا</a>.', 'Nous ajoutons des sujets après vérification. Si vous avez une feuille d’examen où figurent l’administration et la date, <a href="/contact.html">écrivez-nous</a>.']]
];

function renderHub(base) {
  const n = LIST.length;
  return layout(base, ROOT, {
    stats: true, nav: 'nmd', css: ['formations.css', 'namadij.css'], js: [],
    title: t('نماذج امتحانات مباريات التوظيف السابقة بالمغرب حسب القطاع', 'Sujets d’anciens concours de recrutement au Maroc par secteur'),
    description: t(`${n} نموذجا من مباريات سابقة: العدل، المالية، التعليم، الصحة، الأمن، الداخلية... أسئلة مكتوبة بوضوح، مع اسم الإدارة والتاريخ والمدة والمعامل.`, `${n} sujets d’anciens concours : Justice, Finances, Enseignement, Santé, Sûreté nationale, Intérieur... Texte clair, avec l’administration, la date, la durée et le coefficient.`),
    body: `    <section class="cvh dhero">
      <div class="cvh-in"><div>
        <span class="cvh-badge">${t(`<b>${n}</b> نموذجا · <b>${GROUPS.length}</b> قطاعات`, `<b>${n}</b> sujets · <b>${GROUPS.length}</b> secteurs`)}</span>
        <h1>${t('تدرب على <em>امتحانات</em> المباريات السابقة', 'Entraînez-vous sur les <em>sujets</em> des anciens concours')}</h1>
        <p class="lead">${t('اختر قطاعك وافتح ورقة الامتحان: أسئلة مكتوبة بوضوح تقرؤها في هاتفك أو تطبعها.', 'Choisissez votre secteur et ouvrez la feuille d’examen : un texte clair, à lire sur votre téléphone ou à imprimer.')}</p>
      </div></div>
    </section>
    <div class="cvw nm">
      <nav class="fm-fs" aria-label="${t('القطاعات', 'Secteurs')}">${GROUPS.map((g) => `<a href="#${g.s.key}">${g.s.icon} ${t(g.s.label, g.s.fr)} <em>${g.list.length}</em></a>`).join('')}</nav>
      <div class="card fm-info"><p>${ORIGIN}</p></div>
${GROUPS.map((g) => `      <section class="nm-g" id="${g.s.key}"><h2 class="cv-h2">${g.s.icon} ${t(g.s.label, g.s.fr)} <small>${nPapers(g.list.length)}</small></h2>
        <div class="nm-cs">${g.list.map(card).join('')}</div></section>`).join('\n')}
      <h2 class="cv-h2">${t('أسئلة متكررة', 'Questions fréquentes')}</h2>
      <div class="card faq">
${FAQ.map((q) => `        <details><summary>${t2(q[0])}</summary><p>${t(q[1][0], q[1][1])}</p></details>`).join('\n')}
      </div>
      <p class="dlegal">${CHANGED}</p>
      ${NEXT}
    </div>`
  });
}

// رابط إلى صفحة المؤسسة صاحبة المباراة
function orgLink(x) {
  const Org = require('./organismes'), o = Org.forPaper(x);
  return o ? `<p><a href="${Org.pathOf(o)}">🏛️ ${t(`كل مباريات ${o.ar} ونماذجها`, `Concours et sujets : ${o.fr}`)}</a></p>` : '';
}

function render(x, base) {
  const g = GROUPS.find((y) => y.s.key === x.s), d = when(x.date), year = x.date.slice(0, 4);
  const fam = (y) => (y.t[1] === x.t[1] || y.id.replace(/-\d+$/, '') === x.id.replace(/-\d+$/, '') ? 0 : y.s === x.s ? 1 : 2); // نفس المباراة أولا، ثم نفس القطاع
  const near = LIST.filter((y) => y !== x).sort((a, b) => fam(a) - fam(b)).slice(0, 4);
  const now = Date.now(), open = loadJobs().filter((j) => j.papers && x.id.startsWith(j.papers) && !expiryInfo(j, now).expired);
  const coef = x.coef && t([].concat(x.coef).join(' ثم '), [].concat(x.coef).join(' puis '));
  const cell = (k, v) => (v ? `<div><dt>${k}</dt><dd>${v}</dd></div>` : '');
  return layout(base, ROOT + '/' + x.id, {
    stats: true, nav: 'nmd', css: ['formations.css', 'namadij.css'], js: ['namadij.js'],
    title: t(`نموذج مباراة ${esc(x.org[0])} ${year}: ${esc(x.t[0])}، ${esc(x.sp[0])}`, `Sujet de concours ${year} : ${esc(x.t[1])}, ${esc(x.sp[1])} (${esc(x.org[1])})`),
    description: t(`أسئلة الاختبار الكتابي لمباراة ${esc(x.t[0])} (${esc(x.sp[0])})، ${esc(x.org[0])}، ${d[0]}. اقرأ النموذج أو اطبعه مجانا.`, `Épreuve écrite du concours ${esc(x.t[1])} (${esc(x.sp[1])}), ${esc(x.org[1])}, ${d[1]}. À lire ou imprimer gratuitement.`),
    body: `    <div class="cvw nm s-${x.s}">
      <div class="dtop">
        <nav class="crumbs" aria-label="${t('مسار التصفح', 'Fil d’Ariane')}"><a href="${ROOT}">${t('نماذج الامتحانات', 'Sujets de concours')}</a> › <a href="${ROOT}#${x.s}">${t(g.s.label, g.s.fr)}</a></nav>
        <h1>${t2(x.t)}${t(':', '\u00a0:')} ${t2(x.sp)}</h1>
        <p>${t2(x.org)} · ${t2(d)}</p>
        ${orgLink(x)}
      </div>
      <button type="button" class="cvb green sm nm-print" data-print hidden>${t('طباعة أو حفظ PDF', 'Imprimer ou enregistrer en PDF')}</button>
      <article class="nm-sheet">
        <header><b>${t2(x.org)}</b><span>${t('مباراة:', 'Concours :')} ${t2(x.t)}</span>
          <dl>${cell(t('الاختبار', 'Épreuve'), t2(x.sp))}${cell(t('التاريخ', 'Date'), t2(d))}${cell(t('المدة', 'Durée'), duration(x.dur))}${cell(t('المعامل', 'Coefficient'), coef)}</dl>
        </header>
        ${renderBody(x.body)}
        <footer>${t('أعاد كتابته موقع mobaratmaroc.com من ورقة الامتحان، وليس وثيقة رسمية', 'Ressaisi par mobaratmaroc.com à partir de la feuille d’examen ; document non officiel')}</footer>
      </article>
${open.map((j) => `      <p class="card nm-open">📣 ${t('هذه المباراة مفتوحة للترشيح الآن:', 'Ce concours est ouvert en ce moment :')} <a href="/job/${encodeURIComponent(j.id)}" lang="ar" dir="auto">${esc(j.title)}</a></p>\n`).join('')}      <p class="dlegal">${ORIGIN}</p>
      <p class="dlegal">${CHANGED} ${t('وجدت خطأ في النقل؟ <a href="/contact.html">أخبرنا</a>.', 'Une erreur de saisie ? <a href="/contact.html">Signalez-la</a>.')}</p>
      <h2 class="cv-h2">${t('نماذج أخرى', 'Autres sujets')}</h2>
      <div class="nm-cs">${near.map(card).join('')}</div>
      ${NEXT}
    </div>`
  });
}

// أوراق المباريات السابقة لإعلان معين (papers فـ jobs.json = بداية id الأوراق)
const forJob = (job) => (job.papers ? LIST.filter((x) => x.id.startsWith(job.papers)) : []);
const jobLink = (x) => `<a href="${ROOT}/${x.id}">📝 ${t2(x.sp)} (${x.date.slice(0, 4)})</a>`;

module.exports = { forJob, jobLink, find, renderHub, render, renderBody, PATHS, LIST, GROUPS };
