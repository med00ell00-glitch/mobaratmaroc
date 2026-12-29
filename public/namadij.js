// زر الطباعة فصفحة النموذج
(function () {
  var b = document.querySelector('[data-print]');
  if (!b || !window.print) return;
  b.hidden = false;
  b.addEventListener('click', function () { window.print(); });
})();
