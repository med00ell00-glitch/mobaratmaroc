// زر الوضع الليلي (مشترك بين كل الصفحات). الاختيار كيتحفظ فـ localStorage
(function () {
  var root = document.documentElement;
  var fr = root.lang === 'fr';
  function current() {
    return root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
  }
  function paint() {
    var dark = current() === 'dark';
    var btns = document.querySelectorAll('[data-theme-toggle]');
    for (var i = 0; i < btns.length; i++) {
      btns[i].textContent = dark ? '☀️' : '🌙';
      btns[i].setAttribute('aria-label', dark ? (fr ? 'Mode clair' : 'الوضع النهاري') : (fr ? 'Mode sombre' : 'الوضع الليلي'));
    }
    var sw = document.querySelector('[data-theme-switch]');
    if (sw) sw.setAttribute('aria-checked', dark ? 'true' : 'false');
  }
  document.addEventListener('click', function (e) {
    var btn = e.target.closest && e.target.closest('[data-theme-toggle]');
    if (!btn) return;
    var next = current() === 'dark' ? 'light' : 'dark';
    root.setAttribute('data-theme', next);
    try { localStorage.setItem('mm_theme', next); } catch (err) {}
    paint();
  });
  // مفتاح الوضع الليلي في قائمة الهاتف
  document.addEventListener('click', function (e) {
    if (e.target.closest && e.target.closest('[data-theme-switch]')) document.querySelector('[data-theme-toggle]').click();
  });
  // اختيار اللغة: يحفظ قبل الانتقال، ونبقى في نفس البحث ونفس المكان من الصفحة
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[data-lang-set]');
    if (!a) return;
    try { localStorage.setItem('mm_lang', a.getAttribute('data-lang-set')); } catch (err) {}
    if (e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    if (a.getAttribute('aria-current') !== 'true') location.replace(a.getAttribute('href') + location.search + location.hash); // replace: زر الرجوع لا يعلق بين اللغتين
  });
  paint();
})();
