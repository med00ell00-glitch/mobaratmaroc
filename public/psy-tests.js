/* واجهة تمارين الاختبارات السيكوتقنية. الأسئلة من psy-core.js.
 * <div id="psy" data-kind="num|let|mat|log|cal|att|daily|mock">
 * النتائج كتبقى غير فالجهاز (localStorage: mm_psy)، ما كنصيفطو والو. */
(function () {
  'use strict';
  var C = window.PsyCore, box = document.getElementById('psy'), fr = document.documentElement.lang === 'fr', L = fr ? 1 : 0;
  if (!C) return;
  var tr = function (ar, f) { return fr ? f : ar; };
  var KEY = 'mm_psy', store = load();
  function load() { var s; try { s = JSON.parse(localStorage.getItem(KEY)); } catch (e) { /* التخزين مسدود */ } s = s && typeof s === 'object' ? s : {}; if (!s.day || typeof s.day !== 'object') s.day = {}; if (!s.best || typeof s.best !== 'object') s.best = {}; return s; }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) { /* بلا تخزين كيبقى التمرين خدام */ } }
  var ok2 = function (v) { return Array.isArray(v) && v.length === 2 && v.every(function (n) { return typeof n === 'number' && isFinite(n); }); };
  function prev(day) { var d = new Date(day + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() - 1); return d.toISOString().slice(0, 10); }
  function streak() { var d = C.today(), n = 0; if (!ok2(store.day[d])) d = prev(d); while (ok2(store.day[d])) { n++; d = prev(d); } return n; }
  var days = function (n) { return tr(n === 1 ? 'يوم واحد' : n === 2 ? 'يومان' : n + (n % 100 > 2 && n % 100 < 11 ? ' أيام' : n % 100 > 10 ? ' يوما' : ' يوم'), n + (n > 1 ? ' jours' : ' jour')); };
  var frac = function (a, b) { return '<bdi dir="ltr">' + a + ' / ' + b + '</bdi>'; };
  var clock = function (s) { return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); };

  /* الصفحة الرئيسية ديال التمارين: شنو درتي اليوم وأحسن نتائجك */
  var dayBox = document.querySelector('[data-psy-day]');
  if (dayBox) {
    var t0 = store.day[C.today()], n0 = streak();
    if (ok2(t0)) dayBox.innerHTML = '✓ ' + tr('أنجزت تمرين اليوم: ', 'Série du jour faite : ') + frac(t0[0], t0[1]) + (n0 > 1 ? ' · ' + tr('أيام متتالية: ', 'Jours d’affilée : ') + n0 : '');
    else if (n0) dayBox.innerHTML = tr('تدربت ' + days(n0) + ' على التوالي. واصل اليوم.', 'Vous vous êtes entraîné ' + days(n0) + ' d’affilée. Continuez aujourd’hui.');
  }
  Array.prototype.forEach.call(document.querySelectorAll('[data-psy-best]'), function (e) {
    var k = e.getAttribute('data-psy-best'), out = [1, 2, 3].filter(function (l) { return ok2(store.best[k + l]); }).map(function (l) { return tr('م', 'N') + l + ' : ' + frac(store.best[k + l][0], store.best[k + l][1]); });
    if (out.length) e.innerHTML = tr('أحسن نتائجك: ', 'Vos meilleurs scores : ') + out.join(' · ');
  });
  if (!box) return;

  var kind = box.getAttribute('data-kind'), exam = kind === 'daily' || kind === 'mock';
  var level = 1, timed = exam, Q, ans, at, timer, end, started, over, day;
  var MINUTES = { daily: 12, mock: 25 };
  var LEVELS = [tr('سهل', 'Facile'), tr('متوسط', 'Moyen'), tr('صعب', 'Difficile')];
  var perQ = { num: 60, let: 60, mat: 75, log: 75, cal: 45, att: 45 };
  var limit = function () { return exam ? MINUTES[kind] * 60 : perQ[kind] * 10; };
  var count = kind === 'daily' ? 12 : kind === 'mock' ? 24 : 10;
  var btn = function (act, label, cls, more) { return '<button type="button" class="' + (cls || 'cvb green') + '" data-do="' + act + '"' + (more || '') + '>' + label + '</button>'; };
  var pressed = function (b) { return ' aria-pressed="' + !!b + '"'; };

  function intro() {
    stop(); Q = null;
    var h = '';
    if (!exam) {
      h += '<fieldset class="psy-set"><legend>' + tr('المستوى', 'Niveau') + '</legend>' + LEVELS.map(function (n, i) { return btn('lv' + (i + 1), n, 'psy-ch', pressed(level === i + 1)); }).join('') + '</fieldset>' +
        '<fieldset class="psy-set"><legend>' + tr('الطريقة', 'Mode') + '</legend>' + btn('m0', tr('تعلم: الشرح بعد كل سؤال', 'Apprendre : explication après chaque question'), 'psy-ch', pressed(!timed)) + btn('m1', tr('امتحان: بالوقت والتصحيح في النهاية', 'Examen : chronomètre et correction à la fin'), 'psy-ch', pressed(timed)) + '</fieldset>';
    }
    var done = kind === 'daily' && store.day[C.today()];
    if (ok2(done)) h += '<p class="psy-done">✓ ' + tr('نتيجتك اليوم: ', 'Votre score du jour : ') + frac(done[0], done[1]) + '. ' + tr('تجد تمرينا جديدا غدا. يمكنك إعادة تمرين اليوم للمراجعة، وتبقى نتيجتك الأولى هي المسجلة.', 'Une nouvelle série vous attend demain. Vous pouvez refaire celle-ci pour réviser ; votre premier score reste enregistré.') + '</p>';
    h += '<p class="psy-meta">' + count + tr(count > 10 ? ' سؤالا' : ' أسئلة', ' questions') + (timed ? ' · <bdi dir="ltr">' + clock(limit()) + '</bdi> ' + tr('دقيقة', 'min') : ' · ' + tr('بدون وقت محدد', 'sans limite de temps')) + '</p>' + btn('start', ok2(done) ? tr('إعادة تمرين اليوم', 'Refaire la série du jour') : tr('ابدأ الآن', 'Commencer'), 'cvb gold');
    box.innerHTML = '<div class="psy-in">' + h + '</div>';
  }

  function start() {
    var seed = Date.now().toString(36) + Math.random().toString(36).slice(2);
    day = C.today();
    Q = kind === 'daily' ? C.daily(day) : kind === 'mock' ? C.mock(seed) : C.training(kind, level, seed);
    ans = Q.map(function () { return null; }); at = 0; over = false; started = Date.now();
    stop();
    if (timed) { end = started + limit() * 1000; timer = setInterval(tick, 500); }
    show();
  }
  function stop() { clearInterval(timer); timer = null; }
  function left() { return Math.max(0, Math.ceil((end - Date.now()) / 1000)); }
  function tick() {
    var s = left(), e = box.querySelector('.psy-clock');
    if (e) { e.firstChild.textContent = clock(s); e.classList.toggle('low', s <= 60); }
    if (s <= 0) finish(true);
  }

  // خانات الاختيارات. mark: كنبينو الصحيح والغالط
  function options(q, given, mark) {
    return '<div class="psy-o o-' + q.type + ' r-' + q.rule.replace(/[^a-z].*/, '') + '">' + q.o.map(function (o, i) {
      var cls = 'psy-a' + (mark && i === q.a ? ' yes' : '') + (mark && i === given && i !== q.a ? ' no' : '');
      var note = mark && i === q.a ? tr('الجواب الصحيح', 'Bonne réponse') : mark && i === given ? tr('جوابك', 'Votre réponse') : '';
      return '<button type="button" class="' + cls + '" data-a="' + i + '"' + (mark ? ' disabled' : pressed(given === i)) + (q.type === 'mat' ? ' aria-label="' + tr('الاختيار ', 'Option ') + (i + 1) + (note ? ' : ' + note : '') + '"' : '') + '><i aria-hidden="true">' + (mark && i === q.a ? '✓' : mark && i === given ? '✕' : i + 1) + '</i><span>' + o[L] + '</span>' + (note && q.type !== 'mat' ? '<em class="psy-sr">' + note + '</em>' : '') + '</button>';
    }).join('') + '</div>';
  }

  function show(keep) {
    var q = Q[at], known = !timed && ans[at] !== null, last = at === Q.length - 1;
    var T = C.TYPES.filter(function (t) { return t.k === q.type; })[0];
    var dots = Q.map(function (x, i) { var a = ans[i]; return '<i class="' + (i === at ? 'on ' : '') + (a === null ? '' : timed ? 'set' : a === x.a ? 'yes' : 'no') + '"></i>'; }).join('');
    box.innerHTML = '<div class="psy-top"><b>' + tr('السؤال ', 'Question ') + frac(at + 1, Q.length) + '</b><span>' + T.n[L] + ' · ' + LEVELS[q.level - 1] + '</span>' + (timed ? '<span class="psy-clock" role="timer"><bdi dir="ltr">' + clock(left()) + '</bdi></span>' : '') + '</div><div class="psy-dots" aria-hidden="true">' + dots + '</div>' +
      '<div class="psy-q" tabindex="-1">' + C.stem(q, L) + '</div>' + options(q, ans[at], known) +
      '<div class="psy-w" aria-live="polite">' + (known ? why(q, ans[at]) : '') + '</div>' +
      '<div class="psy-nav">' + (timed ? btn('prev', tr('السابق', 'Précédent'), 'cvb line sm', at ? '' : ' disabled') : btn('quit', tr('إنهاء', 'Quitter'), 'cvb line sm')) +
      (timed ? btn(last ? 'finish' : 'next', last ? tr('إنهاء وتصحيح', 'Terminer et corriger') : tr('التالي', 'Suivant')) : known ? btn(last ? 'finish' : 'next', last ? tr('النتيجة', 'Résultat') : tr('السؤال التالي', 'Question suivante')) : '') + '</div>';
    if (keep) return;
    var e = box.querySelector('.psy-q'); if (e) e.focus({ preventScroll: true });
    var y = box.getBoundingClientRect().top; if (y < 0 || y > innerHeight * 0.45) scrollTo({ top: y + pageYOffset - 74, behavior: 'instant' });
  }
  function why(q, a) { return '<div class="psy-why ' + (a === q.a ? 'yes' : 'no') + '"><b>' + (a === q.a ? tr('✓ جواب صحيح', '✓ Bonne réponse') : a === null ? tr('لم تجب', 'Sans réponse') : tr('✕ جواب خاطئ', '✕ Mauvaise réponse')) + '</b><p>' + q.why[L] + '</p></div>'; }

  function finish(late) {
    if (over) return;
    over = true; stop();
    var good = 0, by = {}, sec = Math.round((Math.min(Date.now(), timed ? end : Infinity) - started) / 1000);
    Q.forEach(function (q, i) { var b = by[q.type] = by[q.type] || [0, 0]; b[1]++; if (ans[i] === q.a) { good++; b[0]++; } });
    var rec = '', st = 0;
    if (kind === 'daily') {
      if (!ok2(store.day[day])) store.day[day] = [good, Q.length];
      Object.keys(store.day).sort().slice(0, -400).forEach(function (k) { delete store.day[k]; });
      st = streak();
    } else {
      var k = kind === 'mock' ? 'mock' : kind + level, old = store.best[k];
      if (!ok2(old) || good / Q.length > old[0] / old[1]) { store.best[k] = [good, Q.length]; if (ok2(old)) rec = tr('أحسن نتيجة لك حتى الآن', 'Votre meilleur score jusqu’ici'); }
    }
    save();
    var weak = Object.keys(by).filter(function (k) { return by[k][0] < by[k][1]; }).sort(function (a, b) { return by[a][0] / by[a][1] - by[b][0] / by[b][1]; })[0];
    var name = function (k) { return C.TYPES.filter(function (t) { return t.k === k; })[0]; };
    var bars = exam ? '<div class="psy-bars">' + C.TYPES.map(function (t) { var b = by[t.k]; return '<div class="sv-' + t.c + '"><span>' + t.n[L] + '</span><u><i style="width:' + Math.round(100 * b[0] / b[1]) + '%"></i></u><b>' + frac(b[0], b[1]) + '</b></div>'; }).join('') + '</div>' : '';
    var tip = exam && weak ? '<p>' + tr('ابدأ مراجعتك بهذا النوع: ', 'À travailler en premier : ') + '<a href="' + tr('', '/fr') + '/tests-psychotechniques/' + name(weak).id + '">' + name(weak).n[L] + '</a></p>' : '';
    if (!exam) tip = good >= 8 && level < 3 ? '<p>' + tr('نتيجة جيدة. جرب المستوى الموالي.', 'Bon score. Essayez le niveau suivant.') + '</p>' : good < 5 ? '<p>' + tr('اقرأ الشرح أسفله، ثم أعد التمرين بأسئلة جديدة.', 'Lisez les explications ci-dessous, puis recommencez avec de nouvelles questions.') + '</p>' : '';
    box.innerHTML = '<div class="psy-res" tabindex="-1"><strong>' + frac(good, Q.length) + '</strong><div><h2>' + (late ? tr('انتهى الوقت', 'Temps écoulé') : tr('نتيجتك', 'Votre résultat')) + '</h2><p>' + tr('المدة: ', 'Durée : ') + '<bdi dir="ltr">' + clock(sec) + '</bdi>' + (rec ? ' · ' + rec : '') + (st > 1 ? ' · ' + tr('أيام متتالية: ', 'Jours d’affilée : ') + st : '') + '</p>' + tip + '</div></div>' + bars +
      '<div class="psy-nav">' + (kind === 'daily' ? '<a class="cvb green" href="' + tr('', '/fr') + '/tests-psychotechniques">' + tr('كل التمارين', 'Tous les exercices') + '</a>' : btn('again', tr('أسئلة جديدة', 'Nouvelles questions')) + (!exam && level < 3 ? btn('up', tr('المستوى الموالي', 'Niveau suivant'), 'cvb gold') : '')) + btn('home', tr('رجوع', 'Retour'), 'cvb line') + '</div>' +
      '<h3 class="psy-h">' + tr('التصحيح مع الشرح', 'Correction expliquée') + '</h3>' + Q.map(function (q, i) { return '<details class="psy-r"' + (ans[i] !== q.a ? ' open' : '') + '><summary><i class="' + (ans[i] === q.a ? 'yes">✓' : 'no">✕') + '</i> ' + tr('السؤال ', 'Question ') + (i + 1) + ' · ' + name(q.type).n[L] + '</summary><div class="psy-q">' + C.stem(q, L) + '</div>' + options(q, ans[i], true) + why(q, ans[i]) + '</details>'; }).join('');
    box.querySelector('.psy-res').focus({ preventScroll: true });
    scrollTo({ top: box.getBoundingClientRect().top + pageYOffset - 74, behavior: 'instant' });
  }

  box.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b || b.disabled) return;
    var a = b.getAttribute('data-a'), d = b.getAttribute('data-do');
    if (a !== null && Q && !over) {
      if (timed && left() <= 0) return finish(true);
      ans[at] = +a; show(true);
      var f = timed ? box.querySelector('[data-a="' + a + '"]') : box.querySelector('[data-do="next"],[data-do="finish"]');
      if (f) f.focus({ preventScroll: true });
      if (!timed) { var w = box.querySelector('.psy-nav').getBoundingClientRect(), lim = innerHeight - 90; if (w.bottom > lim) scrollBy({ top: w.bottom - lim, behavior: 'instant' }); }
      return;
    }
    if (!d) return;
    if (/^lv\d$/.test(d)) { level = +d.charAt(2); intro(); refocus(d); }
    else if (d === 'm0' || d === 'm1') { timed = d === 'm1'; intro(); refocus(d); }
    else if (d === 'start' || d === 'again') start();
    else if (d === 'up') { level++; start(); }
    else if (d === 'prev') { at--; show(); }
    else if (d === 'next') { at++; show(); }
    else if (d === 'finish') {
      var miss = ans.indexOf(null);
      // قبل التصحيح: كنديو الزائر للسؤال اللي نسى مرة وحدة، وإلا عاود ضغط كنصححو
      if (timed && miss >= 0 && !b.hasAttribute('data-sure')) { b.setAttribute('data-sure', ''); b.textContent = tr('تأكيد التصحيح', 'Confirmer'); var n = ans.filter(function (x) { return x === null; }).length; box.querySelector('.psy-w').innerHTML = '<p class="psy-done">' + tr('أسئلة بدون جواب: ', 'Questions sans réponse : ') + n + '. ' + btn('miss', tr('العودة إليها', 'Y revenir'), 'cvb line sm') + '</p>'; } else finish(false);
    }
    else if (d === 'miss') { at = ans.indexOf(null); show(); }
    else if (d === 'home' || d === 'quit') { over = false; intro(); refocus('start'); }
  });
  function refocus(d) { var e = box.querySelector('[data-do="' + d + '"]'); if (e) e.focus({ preventScroll: true }); }
  document.addEventListener('visibilitychange', function () { if (!document.hidden && timer) tick(); });
  intro();
})();
