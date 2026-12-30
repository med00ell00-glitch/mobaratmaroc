/* واجهة تمارين الاختبارات السيكوتقنية. الأسئلة من psy-core.js.
 * <div id="psy" data-kind="num|let|...|daily|mock|redo">
 * النتائج كتبقى غير فالجهاز (localStorage: mm_psy)، ما كنصيفطو والو. */
(function () {
  'use strict';
  var C = window.PsyCore, box = document.getElementById('psy'), fr = document.documentElement.lang === 'fr', L = fr ? 1 : 0;
  if (!C) return;
  var tr = function (ar, f) { return fr ? f : ar; };
  var KEYS = C.TYPES.map(function (t) { return t.k; }), KEY = 'mm_psy', store = load();
  function load() { var s; try { s = JSON.parse(localStorage.getItem(KEY)); } catch (e) { /* التخزين مسدود */ } s = s && typeof s === 'object' ? s : {}; if (!s.day || typeof s.day !== 'object') s.day = {}; if (!s.best || typeof s.best !== 'object') s.best = {}; if (!s.st || typeof s.st !== 'object') s.st = {}; s.err = (Array.isArray(s.err) ? s.err : []).filter(function (e) { return Array.isArray(e) && KEYS.indexOf(e[0]) >= 0 && e[1] >= 1 && e[1] <= 3 && typeof e[2] === 'string'; }); return s; }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) { /* بلا تخزين كيبقى التمرين خدام */ } }
  var ok2 = function (v) { return Array.isArray(v) && v.length === 2 && v.every(function (n) { return typeof n === 'number' && isFinite(n); }); };
  function prev(day) { var d = new Date(day + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() - 1); return d.toISOString().slice(0, 10); }
  function streak() { var d = C.today(), n = 0; if (!ok2(store.day[d])) d = prev(d); while (ok2(store.day[d])) { n++; d = prev(d); } return n; }
  var frac = function (a, b) { return '<bdi dir="ltr">' + a + ' / ' + b + '</bdi>'; };
  var clock = function (s) { return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); };

  /* الصفحة الرئيسية ديال التمارين: شنو درتي اليوم وأحسن نتائجك */
  var dayBox = document.querySelector('[data-psy-day]');
  if (dayBox) {
    var t0 = store.day[C.today()], n0 = streak();
    if (ok2(t0)) dayBox.innerHTML = '✓ ' + tr('أنجزت تمرين اليوم: ', 'Série du jour faite : ') + frac(t0[0], t0[1]) + (n0 > 1 ? ' · ' + tr('أيام متتالية: ', 'Jours d’affilée : ') + n0 : '');
    else if (n0) dayBox.innerHTML = tr('أيام التدريب المتتالية: ' + n0 + '. واصل اليوم.', 'Jours d’entraînement d’affilée : ' + n0 + '. Continuez aujourd’hui.');
  }
  Array.prototype.forEach.call(document.querySelectorAll('[data-psy-best]'), function (e) {
    var k = e.getAttribute('data-psy-best'), out = [1, 2, 3].filter(function (l) { return ok2(store.best[k + l]); }).map(function (l) { return tr('م', 'N') + l + ' : ' + frac(store.best[k + l][0], store.best[k + l][1]); });
    if (out.length) e.innerHTML = tr('أحسن نتائجك: ', 'Vos meilleurs scores : ') + out.join(' · ');
  });
  // مستواك فكل نوع، ومنين تبدا المراجعة
  var me = document.querySelector('[data-psy-me]'), okS = function (v) { return Array.isArray(v) && v.length === 3 && v.every(function (n) { return typeof n === 'number' && isFinite(n) && n >= 0; }) && v[0] > 0 && v[1] <= v[0]; };
  var ROOT = tr('', '/fr') + '/tests-psychotechniques', redoLink = function (c) { return '<a' + (c ? ' class="' + c + '"' : '') + ' href="' + ROOT + '/a-refaire">' + tr('راجع أخطاءك', 'Revoir mes erreurs') + ' (' + store.err.length + ')</a>'; };
  function bar(t, a, b, more) { return '<div class="sv-' + t.c + '"><span>' + t.n[L] + '</span><u><i style="width:' + Math.round(100 * a / b) + '%"></i></u><b>' + frac(a, b) + (more || '') + '</b></div>'; }
  if (me) {
    var known = C.TYPES.filter(function (t) { return okS(store.st[t.k]); }), rate = function (t) { return store.st[t.k][1] / store.st[t.k][0]; };
    if (known.length) {
      var low = known.filter(function (t) { return store.st[t.k][0] >= 5 && rate(t) < 0.8; }).sort(function (a, b) { return rate(a) - rate(b); })[0];
      me.innerHTML = '<h2 class="cv-h2">' + tr('مستواك', 'Votre niveau') + '</h2><div class="card psy-me">' + (store.err.length ? '<p>' + redoLink('cvb green sm') + '</p>' : '') +
        (low ? '<p>' + tr('النوع الذي يحتاج إلى تدريب أكثر: ', 'Le type à travailler en priorité : ') + '<a href="' + ROOT + '/' + low.id + '">' + low.n[L] + '</a></p>' : '') +
        '<div class="psy-bars">' + known.map(function (t) { var v = store.st[t.k]; return bar(t, v[1], v[0], '<small>' + Math.round(v[2] / v[0]) + tr(' ث/سؤال', ' s/question') + '</small>'); }).join('') + '</div><p class="psy-meta">' + tr('محسوب من كل أجوبتك على هذا الجهاز.', 'Calculé sur toutes vos réponses, sur cet appareil.') + '</p></div>';
    }
  }
  if (!box) return;

  var kind = box.getAttribute('data-kind'), exam = kind === 'daily' || kind === 'mock', redo = kind === 'redo';
  var level = 1, size = 10, timed = exam, sprint = false, Q, ans, at, timer, end, started, over, day, spent, since, seen, memoT, seed, keys;
  var MINUTES = { daily: 12, mock: 30 };
  var LEVELS = [tr('سهل', 'Facile'), tr('متوسط', 'Moyen'), tr('صعب', 'Difficile')];
  var perQ = { num: 60, let: 60, mat: 75, log: 75, cal: 45, att: 45, dom: 75, spa: 60, ver: 30, mem: 45, tab: 75, con: 60 };
  var limit = function () { return sprint ? 180 : exam ? MINUTES[kind] * 60 : perQ[kind] * size; };
  var count = function () { return kind === 'daily' ? 12 : kind === 'mock' ? 24 : redo ? Math.min(10, store.err.length) : size; };
  var btn = function (act, label, cls, more) { return '<button type="button" class="' + (cls || 'cvb green') + '" data-do="' + act + '"' + (more || '') + '>' + label + '</button>'; };
  var pressed = function (b) { return ' aria-pressed="' + !!b + '"'; };

  function intro() {
    stop(); Q = null;
    var h = '';
    if (redo) {
      if (!store.err.length) { box.innerHTML = '<div class="psy-in"><p class="psy-done">' + tr('لا توجد أخطاء للمراجعة الآن. عندما تخطئ في سؤال، تجده هنا لتعيده.', 'Aucune erreur à revoir pour l’instant. Les questions manquées apparaîtront ici.') + '</p><a class="cvb gold" href="' + ROOT + '/quotidien">' + tr('تمرين اليوم', 'Série du jour') + '</a></div>'; return; }
      h += '<p class="psy-done">' + tr('أسئلة للمراجعة: ', 'Questions à revoir : ') + store.err.length + '. ' + tr('عندما تجيب بشكل صحيح، يختفي السؤال من اللائحة.', 'Une question réussie disparaît de la liste.') + '</p>';
    } else if (!exam) {
      h += '<fieldset class="psy-set"><legend>' + tr('المستوى', 'Niveau') + '</legend>' + LEVELS.map(function (n, i) { return btn('lv' + (i + 1), n, 'psy-ch', pressed(level === i + 1)); }).join('') + '</fieldset>' +
        '<fieldset class="psy-set"><legend>' + tr('الطريقة', 'Mode') + '</legend>' + btn('m0', tr('تعلم: الشرح بعد كل سؤال', 'Apprendre : explication après chaque question'), 'psy-ch', pressed(!timed && !sprint)) + btn('m1', tr('امتحان: بالوقت والتصحيح في النهاية', 'Examen : chronomètre et correction à la fin'), 'psy-ch', pressed(timed && !sprint)) + (kind === 'mem' ? '' : btn('m2', tr('سرعة: أكبر عدد في 3 دقائق', 'Vitesse : le maximum en 3 minutes'), 'psy-ch', pressed(sprint))) + '</fieldset>' +
        (sprint ? '' : '<fieldset class="psy-set"><legend>' + tr('عدد الأسئلة', 'Nombre de questions') + '</legend>' + [10, 20].map(function (n) { return btn('n' + n, n, 'psy-ch', pressed(size === n)); }).join('') + '</fieldset>');
    }
    var done = kind === 'daily' && store.day[C.today()];
    if (ok2(done)) h += '<p class="psy-done">✓ ' + tr('نتيجتك اليوم: ', 'Votre score du jour : ') + frac(done[0], done[1]) + '. ' + tr('تجد تمرينا جديدا غدا. يمكنك إعادة تمرين اليوم للمراجعة، وتبقى نتيجتك الأولى هي المسجلة.', 'Une nouvelle série vous attend demain. Vous pouvez refaire celle-ci pour réviser ; votre premier score reste enregistré.') + '</p>';
    var c = count(), sb = store.best[kind + level + 's'];
    h += '<p class="psy-meta">' + (sprint ? '<bdi dir="ltr">3:00</bdi> ' + tr('دقائق', 'min') + (ok2(sb) ? ' · ' + tr('أحسن نتيجة: ', 'Record : ') + frac(sb[0], sb[1]) : '') : tr(c > 10 ? c + ' سؤالا' : c > 2 ? c + ' أسئلة' : c === 2 ? 'سؤالان' : 'سؤال واحد', c + (c > 1 ? ' questions' : ' question')) + (timed ? ' · <bdi dir="ltr">' + clock(limit()) + '</bdi> ' + tr('دقيقة', 'min') : ' · ' + tr('بدون وقت محدد', 'sans limite de temps'))) + '</p>' + btn('start', ok2(done) ? tr('إعادة تمرين اليوم', 'Refaire la série du jour') : tr('ابدأ الآن', 'Commencer'), 'cvb gold');
    if (!redo && !sprint && kind !== 'daily' && kind !== 'mem') h += '<p class="psy-pr">' + btn('print', tr('طباعة ورقة مع التصحيح', 'Imprimer un sujet avec corrigé'), 'cvb line sm') + '</p>';
    box.innerHTML = '<div class="psy-in">' + h + '</div>';
  }

  function start() {
    seed = Date.now().toString(36) + Math.random().toString(36).slice(2);
    day = C.today();
    Q = kind === 'daily' ? C.daily(day) : kind === 'mock' ? C.mock(seed) : redo ? store.err.slice(-10).reverse().map(function (e) { return C.question(e[0], e[1], e[2]); }) : sprint ? [] : C.training(kind, level, seed, size);
    keys = {}; if (sprint) Q.push(more());
    ans = Q.map(function () { return null; }); at = 0; over = false; started = Date.now(); spent = []; seen = []; since = 0;
    stop();
    if (timed) { end = started + limit() * 1000; timer = setInterval(tick, 500); }
    show();
  }
  // طريقة السرعة: سؤال جديد مور كل جواب، وما كيتعاودش ما دام باقي جديد
  function more() { for (var i = 0, q, k; i < 80; i++) { q = C.question(kind, level, seed + 'v' + Q.length + '.' + i); k = C.stem(q, 1); if (!keys[k]) break; } keys[k] = 1; return q; }
  function stop() { clearInterval(timer); clearInterval(memoT); timer = null; }
  function lap() { if (since) spent[at] = (spent[at] || 0) + (Date.now() - since) / 1000; since = 0; }
  function left() { return Math.max(0, Math.ceil((end - Date.now()) / 1000)); }
  function tick() {
    var s = left(), e = box.querySelector('.psy-clock');
    if (e) { e.firstChild.textContent = clock(s); e.classList.toggle('low', s <= 60); }
    if (s <= 0) finish(true);
  }

  // خانات الاختيارات. mark: كنبينو الصحيح والغالط
  function options(q, given, mark) {
    return '<div class="psy-o o-' + q.type + ' r-' + q.rule.replace(/[^a-z].*/, '') + (q.pic ? ' pic' : '') + '">' + q.o.map(function (o, i) {
      var cls = 'psy-a' + (mark && i === q.a ? ' yes' : '') + (mark && i === given && i !== q.a ? ' no' : '');
      var note = mark && i === q.a ? tr('الجواب الصحيح', 'Bonne réponse') : mark && i === given ? tr('جوابك', 'Votre réponse') : '';
      return '<button type="button" class="' + cls + '" data-a="' + i + '"' + (mark ? ' disabled' : pressed(given === i)) + (q.pic && q.type !== 'dom' ? ' aria-label="' + tr('الاختيار ', 'Option ') + (i + 1) + (note ? ' : ' + note : '') + '"' : '') + '><i aria-hidden="true">' + (mark && i === q.a ? '✓' : mark && i === given ? '✕' : i + 1) + '</i><span>' + o[L] + '</span>' + (note && !(q.pic && q.type !== 'dom') ? '<em class="psy-sr">' + note + '</em>' : '') + '</button>';
    }).join('') + '</div>';
  }

  function show(keep) {
    var q = Q[at];
    if (q.memo && !seen[at]) return memo(q);
    var known = !timed && ans[at] !== null, last = at === Q.length - 1;
    var T = C.TYPES.filter(function (t) { return t.k === q.type; })[0];
    var dots = Q.map(function (x, i) { var a = ans[i]; return '<i class="' + (i === at ? 'on ' : '') + (a === null ? '' : timed ? 'set' : a === x.a ? 'yes' : 'no') + '"></i>'; }).join('');
    box.innerHTML = '<div class="psy-top"><b>' + (sprint ? '✓ ' + ans.filter(function (a, i) { return a === Q[i].a; }).length + ' · ✕ ' + ans.filter(function (a, i) { return a !== null && a !== Q[i].a; }).length : tr('السؤال ', 'Question ') + frac(at + 1, Q.length)) + '</b><span>' + T.n[L] + ' · ' + LEVELS[q.level - 1] + '</span>' + (timed ? '<span class="psy-clock" role="timer"><bdi dir="ltr">' + clock(left()) + '</bdi></span>' : '') + '</div><div class="psy-dots" aria-hidden="true">' + (sprint ? '' : dots) + '</div>' +
      '<div class="psy-q" tabindex="-1">' + C.stem(q, L) + '</div>' + options(q, ans[at], known) +
      '<div class="psy-w" aria-live="polite">' + (known ? why(q, ans[at], true) : '') + '</div>' +
      '<div class="psy-nav">' + (sprint ? btn('finish', tr('إنهاء', 'Terminer'), 'cvb line sm') : timed ? btn('prev', tr('السابق', 'Précédent'), 'cvb line sm', at ? '' : ' disabled') : btn('quit', tr('إنهاء', 'Quitter'), 'cvb line sm')) +
      (sprint ? '' : timed ? btn(last ? 'finish' : 'next', last ? tr('إنهاء وتصحيح', 'Terminer et corriger') : tr('التالي', 'Suivant')) : known ? btn(last ? 'finish' : 'next', last ? tr('النتيجة', 'Résultat') : tr('السؤال التالي', 'Question suivante')) : '') + '</div>';
    if (!known && !since) since = Date.now();
    if (keep) return;
    top();
  }
  function top() {
    var e = box.querySelector('.psy-q'); if (e) e.focus({ preventScroll: true });
    var y = box.getBoundingClientRect().top; if (y < 0 || y > innerHeight * 0.45) scrollTo({ top: y + pageYOffset - 74, behavior: 'instant' });
  }
  // الحفظ أولا، ومن بعد السؤال. ما كيعاودش يبان حتى للتصحيح
  function memo(q) {
    var s = q.sec, i = at;
    clearInterval(memoT);
    box.innerHTML = '<div class="psy-top"><b>' + tr('السؤال ', 'Question ') + frac(at + 1, Q.length) + '</b><span>' + tr('الذاكرة', 'Mémoire') + '</span>' + (timed ? '<span class="psy-clock"><bdi dir="ltr">' + clock(left()) + '</bdi></span>' : '') + '</div><div class="psy-q" tabindex="-1"><p class="pt">' + tr('احفظ ما تراه', 'Mémorisez ce que vous voyez') + '</p>' + q.memo[L] + '</div><p class="psy-meta psy-cd">' + tr('يختفي بعد ', 'Disparaît dans ') + '<b>' + s + '</b>' + tr(' ث', ' s') + '</p><div class="psy-nav">' + btn('seen', tr('حفظته', 'C’est retenu')) + '</div>';
    memoT = setInterval(function () { var e = box.querySelector('.psy-cd b'); if (!e || at !== i) return clearInterval(memoT); e.textContent = --s; if (s <= 0) hide(); }, 1000);
    top();
  }
  function hide() { clearInterval(memoT); seen[at] = 1; show(); }
  function why(q, a, m) { return (m && q.memo ? '<div class="psy-mm">' + q.memo[L] + '</div>' : '') + '<div class="psy-why ' + (a === q.a ? 'yes' : 'no') + '"><b>' + (a === q.a ? tr('✓ جواب صحيح', '✓ Bonne réponse') : a === null ? tr('لم تجب', 'Sans réponse') : tr('✕ جواب خاطئ', '✕ Mauvaise réponse')) + '</b><p>' + q.why[L] + '</p></div>'; }

  function finish(late) {
    if (over) return;
    over = true; lap(); stop();
    if (sprint) { Q = Q.filter(function (q, i) { return ans[i] !== null; }); ans = ans.slice(0, Q.length); if (!Q.length) return intro(); }
    var good = 0, by = {}, sec = Math.round((Math.min(Date.now(), timed ? end : Infinity) - started) / 1000);
    Q.forEach(function (q, i) { var b = by[q.type] = by[q.type] || [0, 0]; b[1]++; if (ans[i] === q.a) { good++; b[0]++; }
      if (ans[i] !== null) { var v = okS(store.st[q.type]) ? store.st[q.type] : [0, 0, 0]; store.st[q.type] = [v[0] + 1, v[1] + (ans[i] === q.a ? 1 : 0), Math.round(v[2] + Math.min(300, spent[i] || 0))]; }
      store.err = store.err.filter(function (e) { return e.join() !== [q.type, q.level, q.seed].join(); }); // كيتزاد ولا كيتحيد حسب آخر جواب
      if (ans[i] !== q.a) store.err.push([q.type, q.level, q.seed]);
    });
    store.err = store.err.slice(-60);
    var rec = '', st = 0;
    if (kind === 'daily') {
      if (!ok2(store.day[day])) store.day[day] = [good, Q.length];
      Object.keys(store.day).sort().slice(0, -400).forEach(function (k) { delete store.day[k]; });
      st = streak();
    } else if (!redo) {
      var k = kind === 'mock' ? 'mock' : kind + level + (sprint ? 's' : ''), old = store.best[k];
      if (!ok2(old) || (sprint ? good > old[0] : good / Q.length > old[0] / old[1])) { store.best[k] = [good, Q.length]; if (ok2(old)) rec = tr('أحسن نتيجة لك حتى الآن', 'Votre meilleur score jusqu’ici'); }
    }
    save();
    var weak = Object.keys(by).filter(function (k) { return by[k][0] < by[k][1]; }).sort(function (a, b) { return by[a][0] / by[a][1] - by[b][0] / by[b][1]; })[0];
    var name = function (k) { return C.TYPES.filter(function (t) { return t.k === k; })[0]; };
    var bars = exam ? '<div class="psy-bars">' + C.TYPES.map(function (t) { return bar(t, by[t.k][0], by[t.k][1]); }).join('') + '</div>' : '';
    var tip = exam && weak ? '<p>' + tr('ابدأ مراجعتك بهذا النوع: ', 'À travailler en premier : ') + '<a href="' + tr('', '/fr') + '/tests-psychotechniques/' + name(weak).id + '">' + name(weak).n[L] + '</a></p>' : '';
    if (!exam && !redo && !sprint) tip = good >= 0.8 * Q.length && level < 3 ? '<p>' + tr('نتيجة جيدة. جرب المستوى الموالي.', 'Bon score. Essayez le niveau suivant.') + '</p>' : good < Q.length / 2 ? '<p>' + tr('اقرأ الشرح أسفله، ثم أعد التمرين بأسئلة جديدة.', 'Lisez les explications ci-dessous, puis recommencez avec de nouvelles questions.') + '</p>' : '';
    if (store.err.length && !redo && good < Q.length) tip += '<p>' + redoLink() + '</p>';
    if (redo) tip = '<p>' + tr('بقي للمراجعة: ', 'Restent à revoir : ') + store.err.length + '</p>';
    box.innerHTML = '<div class="psy-res" tabindex="-1"><strong>' + frac(good, Q.length) + '</strong><div><h2>' + (late ? tr('انتهى الوقت', 'Temps écoulé') : tr('نتيجتك', 'Votre résultat')) + '</h2><p>' + tr('المدة: ', 'Durée : ') + '<bdi dir="ltr">' + clock(sec) + '</bdi>' + (rec ? ' · ' + rec : '') + (st > 1 ? ' · ' + tr('أيام متتالية: ', 'Jours d’affilée : ') + st : '') + '</p>' + tip + '</div></div>' + bars +
      '<div class="psy-nav">' + (kind === 'daily' ? '<a class="cvb green" href="' + tr('', '/fr') + '/tests-psychotechniques">' + tr('كل التمارين', 'Tous les exercices') + '</a>' : (redo && !store.err.length ? '' : btn('again', redo ? tr('مواصلة المراجعة', 'Continuer') : tr('أسئلة جديدة', 'Nouvelles questions'))) + (!exam && !redo && level < 3 ? btn('up', tr('المستوى الموالي', 'Niveau suivant'), 'cvb gold') : '')) + btn('home', tr('رجوع', 'Retour'), 'cvb line') + '</div>' +
      '<h3 class="psy-h">' + tr('التصحيح مع الشرح', 'Correction expliquée') + '</h3>' + Q.map(function (q, i) { return '<details class="psy-r"' + (ans[i] !== q.a ? ' open' : '') + '><summary><i class="' + (ans[i] === q.a ? 'yes">✓' : 'no">✕') + '</i> ' + tr('السؤال ', 'Question ') + (i + 1) + ' · ' + name(q.type).n[L] + '</summary><div class="psy-q">' + C.stem(q, L) + '</div>' + options(q, ans[i], true) + why(q, ans[i], true) + '</details>'; }).join('');
    box.querySelector('.psy-res').focus({ preventScroll: true });
    scrollTo({ top: box.getBoundingClientRect().top + pageYOffset - 74, behavior: 'instant' });
  }

  box.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b || b.disabled) return;
    var a = b.getAttribute('data-a'), d = b.getAttribute('data-do');
    if (a !== null && Q && !over) {
      if (timed && left() <= 0) return finish(true);
      if (ans[at] === null || timed) lap();
      ans[at] = +a;
      if (sprint) { Q.push(more()); ans.push(null); at++; return show(); }
      show(true);
      var f = timed ? box.querySelector('[data-a="' + a + '"]') : box.querySelector('[data-do="next"],[data-do="finish"]');
      if (f) f.focus({ preventScroll: true });
      if (!timed) { var w = box.querySelector('.psy-nav').getBoundingClientRect(), lim = innerHeight - 90; if (w.bottom > lim) scrollBy({ top: w.bottom - lim, behavior: 'instant' }); }
      return;
    }
    if (!d) return;
    if (/^lv\d$/.test(d)) { level = +d.charAt(2); intro(); refocus(d); }
    else if (/^m\d$/.test(d)) { sprint = d === 'm2'; timed = d !== 'm0'; intro(); refocus(d); }
    else if (d === 'n10' || d === 'n20') { size = +d.slice(1); intro(); refocus(d); }
    else if (d === 'print') paper();
    else if (d === 'seen') hide();
    else if (d === 'start' || d === 'again') start();
    else if (d === 'up') { level++; start(); }
    else if (d === 'prev') { lap(); at--; show(); }
    else if (d === 'next') { lap(); at++; show(); }
    else if (d === 'finish') {
      var miss = ans.indexOf(null);
      // قبل التصحيح: كنديو الزائر للسؤال اللي نسى مرة وحدة، وإلا عاود ضغط كنصححو
      if (timed && !sprint && miss >= 0 && !b.hasAttribute('data-sure')) { b.setAttribute('data-sure', ''); b.textContent = tr('تأكيد التصحيح', 'Confirmer'); var n = ans.filter(function (x) { return x === null; }).length; box.querySelector('.psy-w').innerHTML = '<p class="psy-done">' + tr('أسئلة بدون جواب: ', 'Questions sans réponse : ') + n + '. ' + btn('miss', tr('العودة إليها', 'Y revenir'), 'cvb line sm') + '</p>'; } else finish(false);
    }
    else if (d === 'miss') { lap(); at = ans.indexOf(null); show(); }
    else if (d === 'home' || d === 'quit') { over = false; intro(); refocus('start'); }
  });
  // ورقة للطباعة: الأسئلة، ثم التصحيح فصفحة بوحدها. الذاكرة ما كتصلحش للورق
  function paper() {
    var sd = Date.now().toString(36), l = (kind === 'mock' ? C.mock(sd) : C.training(kind, level, sd, size)).filter(function (q) { return !q.memo; }), root = document.getElementById('printRoot');
    root.className = 'psy-paper';
    root.innerHTML = '<h1>' + document.querySelector('h1').textContent + (kind === 'mock' ? '' : ' · ' + LEVELS[level - 1]) + '</h1><p class="psy-meta">' + tr('الاسم: ........................ · التاريخ: ................ · النقطة: ', 'Nom : ........................ · Date : ................ · Note : ') + frac('.....', l.length) + '</p>' +
      l.map(function (q, i) { return '<section><b class="n">' + (i + 1) + '</b>' + C.stem(q, L) + '<ol class="psy-o o-' + q.type + (q.pic ? ' pic' : '') + '">' + q.o.map(function (o, j) { return '<li class="psy-a"><i>' + (j + 1) + '</i><span>' + o[L] + '</span></li>'; }).join('') + '</ol></section>'; }).join('') +
      '<div class="psy-key"><h2>' + tr('التصحيح', 'Corrigé') + '</h2>' + l.map(function (q, i) { return '<p><b>' + (i + 1) + '. ' + tr('الجواب ', 'Réponse ') + (q.a + 1) + '.</b> ' + q.why[L] + '</p>'; }).join('') + '<p class="psy-meta">www.mobaratmaroc.com/tests-psychotechniques</p></div>';
    window.print();
  }
  function refocus(d) { var e = box.querySelector('[data-do="' + d + '"]'); if (e) e.focus({ preventScroll: true }); }
  document.addEventListener('visibilitychange', function () { if (!document.hidden && timer) tick(); });
  intro();
})();
