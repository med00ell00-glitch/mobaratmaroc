// البحث فالتكوينات: كلشي داخل المتصفح، واللي كيكتبو الزائر ما كيخرجش من جهازو
(function () {
  'use strict';
  const C = window.FormationsCore, $ = (s, el) => (el || document).querySelector(s), $$ = (s, el) => [...(el || document).querySelectorAll(s)];
  const FR = document.documentElement.lang === 'fr', tr = (ar, fr) => (FR ? fr : ar), at = FR ? 2 : 1, home = FR ? '/fr' : '';

  /* صفحة الجامعة: تصفية اللائحة الموجودة */
  const uni = $('#fmUni');
  if (uni) {
    const q = $('#fmUq'), none = $('#fmUnone'), chips = $$('[data-ud]'), items = $$('.fm-p', uni).map((el) => ({ el, d: el.dataset.d, k: ' ' + C.fold(el.textContent + ' ' + el.dataset.k) }));
    let d = '';
    const run = () => {
      const w = C.words(q.value);
      let n = 0;
      items.forEach((x) => { const ok = (!d || x.d === d) && w.every((z) => x.k.includes(z.length < 4 ? ' ' + z : z)); x.el.hidden = !ok; if (ok) n++; });
      $$('.fm-g', uni).forEach((g) => { g.hidden = !$('.fm-p:not([hidden])', g); });
      $$('.fm-e', uni).forEach((g) => { const c = $$('.fm-p:not([hidden])', g).length; g.hidden = !c; $('.fm-n', g).textContent = c; });
      chips.forEach((b) => b.setAttribute('aria-pressed', b.dataset.ud === d));
      none.hidden = !!n;
    };
    q.addEventListener('input', run);
    chips.forEach((b) => b.addEventListener('click', () => { d = b.dataset.ud; run(); }));
    const h = location.hash.slice(1);
    if (C.DIPLOMAS.some((x) => x[0] === h)) { d = h; run(); }
    return;
  }

  const box = $('#fmFind');
  if (!box) return;
  const form = $('form', box), out = $('#fmOut'), head = $('#fmCount'), list = $('#fmList'), more = $('#fmMore'), clear = $('#fmClear'), browse = $('#fmBrowse');
  const fixed = box.dataset.d || '', STEP = 30;
  let data, rows, found = [], shown = 0, asked = 0;
  form.addEventListener('submit', (e) => { e.preventDefault(); if (document.activeElement) document.activeElement.blur(); run(true); });

  const load = () => (load.p = load.p || fetch(box.dataset.src).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }).then((j) => { data = j; rows = C.prepare(j); }).catch((e) => { load.p = null; throw e; }));
  const val = () => ({
    q: form.q.value.trim(), d: fixed || form.d.value,
    f: form.f.value ? C.FIELDS.findIndex((x) => x[0] === form.f.value) : null,
    u: form.u.value ? data.univ.findIndex((x) => x.id === form.u.value) : null,
    v: form.v.value ? data.city.findIndex((x) => x[1] === form.v.value) : null
  });
  const active = () => !!(form.q.value.trim() || (!fixed && form.d.value) || form.f.value || form.u.value || form.v.value);

  function item(r) {
    const e = data.est[r.e], u = data.univ[r.u], c = data.city[r.c], ty = C.TYPES[r.type];
    return '<li class="fm-r d-' + r.d + '"><span class="fm-b">' + C.esc(ty[at]) + '</span><h3>' + C.title(r.t) + '</h3>' +
      (r.alt ? '<p class="fm-alt">' + C.title(r.alt) + '</p>' : '') +
      '<p class="fm-w">' + C.title(FR ? e[1] : e[2] || e[1]) + '<span>' + C.esc(c[FR ? 1 : 0]) + '</span></p>' + C.accred(r.x, tr) +
      '<p class="fm-l"><a href="' + home + '/formations/' + u.id + '">' + C.esc(FR ? u.fr : u.ar) + '</a>' +
      '<a class="src" target="_blank" rel="noopener" href="' + C.esc(r.url || u.src[0][0]) + '">' + (r.url ? tr('صفحة التكوين في موقع الجامعة', 'Page de la filière') : tr('المصدر', 'Source')) + '</a></p></li>';
  }
  function add() {
    list.insertAdjacentHTML('beforeend', found.slice(shown, shown + STEP).map(item).join(''));
    shown = Math.min(shown + STEP, found.length);
    more.hidden = shown >= found.length;
    more.textContent = tr('عرض المزيد (بقي ' + (found.length - shown) + ')', 'Afficher plus (encore ' + (found.length - shown) + ')');
  }
  function run(scroll) {
    const on = active() || !!fixed, id = ++asked;
    clear.hidden = !active();
    if (browse) browse.hidden = on;
    out.hidden = !on;
    // الاختيارات فالرابط باش يتشارك، والنص المكتوب لا
    const h = new URLSearchParams();
    ['d', 'f', 'u', 'v'].forEach((k) => { if (form[k] && form[k].value && !(k === 'd' && fixed)) h.set(k, form[k].value); });
    const next = h.toString();
    if (location.hash.slice(1) !== next) history.replaceState(history.state, '', location.pathname + location.search + (next ? '#' + next : ''));
    if (!on) return;
    load().then(() => {
      if (id !== asked) return;
      found = C.search(rows, val()); shown = 0; list.innerHTML = '';
      head.textContent = found.length ? tr(found.length + (found.length % 100 >= 3 && found.length % 100 <= 10 ? ' نتائج' : ' نتيجة'), found.length + (found.length > 1 ? ' résultats' : ' résultat')) : tr('لا توجد نتيجة. جرب كلمة أقصر أو احذف أحد الاختيارات.', 'Aucun résultat. Essayez un mot plus court ou retirez un filtre.');
      add();
      if (scroll) out.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
    }).catch(() => { if (id === asked) head.textContent = tr('تعذر تحميل اللائحة. تحقق من الاتصال ثم أعد المحاولة.', 'Liste non chargée. Vérifiez la connexion puis réessayez.'); });
  }
  function fromHash() {
    const h = new URLSearchParams(location.hash.slice(1));
    ['d', 'f', 'u', 'v'].forEach((k) => { if (form[k] && form[k].tagName === 'SELECT') { form[k].value = h.get(k) || ''; if (form[k].selectedIndex < 0) form[k].value = ''; } });
  }
  let wait;
  form.q.addEventListener('input', () => { clearTimeout(wait); wait = setTimeout(run, 140); });
  form.q.addEventListener('focus', () => load().catch(() => {}), { once: true });
  form.addEventListener('change', (e) => { if (e.target !== form.q) run(); });
  more.addEventListener('click', add);
  clear.addEventListener('click', () => { form.q.value = ''; ['d', 'f', 'u', 'v'].forEach((k) => { if (form[k] && form[k].tagName === 'SELECT') form[k].value = ''; }); run(); });
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[data-set]');
    if (!a) return;
    e.preventDefault();
    const h = new URLSearchParams(a.dataset.set);
    h.forEach((v, k) => { if (form[k]) form[k].value = v; });
    run(true);
  });
  window.addEventListener('hashchange', () => { fromHash(); run(); });
  fromHash();
  if (fixed || active()) run();
})();
