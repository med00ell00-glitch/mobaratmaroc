// زر الوضع الليلي (مشترك بين كل الصفحات). الاختيار كيتحفظ فـ localStorage
(function () {
  var root = document.documentElement;
  function current() {
    if (root.getAttribute('data-theme')) return root.getAttribute('data-theme');
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  function paint() {
    var dark = current() === 'dark';
    var btns = document.querySelectorAll('[data-theme-toggle]');
    for (var i = 0; i < btns.length; i++) {
      btns[i].textContent = dark ? '☀️' : '🌙';
      btns[i].setAttribute('aria-label', dark ? 'الوضع النهاري' : 'الوضع الليلي');
    }
  }
  document.addEventListener('click', function (e) {
    var btn = e.target.closest && e.target.closest('[data-theme-toggle]');
    if (!btn) return;
    var next = current() === 'dark' ? 'light' : 'dark';
    root.setAttribute('data-theme', next);
    try { localStorage.setItem('mm_theme', next); } catch (err) {}
    paint();
  });
  paint();
})();
