/* لائحة التحقق وأسئلة اللجنة: العلامات ما كتتحفظش، والسؤال العشوائي للتمرن */
(function () {
  'use strict';
  var root = document.getElementById('ckl');
  if (!root) return;
  var u = document.documentElement.lang === 'fr' ? 1 : 0, $ = function (id) { return document.getElementById(id); };
  var boxes = Array.prototype.slice.call(root.querySelectorAll('.ck input')), qs = Array.prototype.slice.call(document.querySelectorAll('#jury details')), last = -1;
  function count() {
    var n = boxes.filter(function (b) { return b.checked; }).length;
    $('ckN').textContent = u ? n + ' sur ' + boxes.length + (n === boxes.length ? ' : vous êtes prêt(e).' : '') : n + ' من ' + boxes.length + (n === boxes.length ? ': أنت جاهز للمناقشة.' : '');
    $('ckBar').style.width = 100 * n / boxes.length + '%';
  }
  function clear() { boxes.forEach(function (b) { b.checked = false; }); count(); }
  clear();
  root.addEventListener('change', count);
  $('ckClear').addEventListener('click', clear);
  $('qzGo').addEventListener('click', function () {
    var i; do { i = Math.floor(Math.random() * qs.length); } while (i === last); last = i;
    $('qzQ').textContent = qs[i].querySelector('summary').textContent; $('qzA').textContent = qs[i].querySelector('p').textContent;
    $('qzA').hidden = true; $('qzShow').hidden = false;
    $('qzGo').textContent = u ? 'Autre question' : 'سؤال آخر';
  });
  $('qzShow').addEventListener('click', function () { $('qzA').hidden = false; this.hidden = true; });
  $('ckPrint').addEventListener('click', function () {
    if (window.MMSave.noPrint()) return;
    var out = $('printRoot');
    out.innerHTML = '<div style="font-family:var(--font);padding:14mm;color:#111"><h1 style="font-size:20px;margin:0 0 8px">' + document.querySelector('h1').textContent + '</h1>' + Array.prototype.map.call(root.querySelectorAll('.ck'), function (s) {
      return '<div style="break-inside:avoid;margin-bottom:10px"><h2 style="font-size:15px;margin:0 0 3px">' + s.querySelector('h2').textContent + '</h2>' + Array.prototype.map.call(s.querySelectorAll('label'), function (l) { return '<div style="font-size:12.5px;line-height:1.75">' + (l.querySelector('input').checked ? '☑ ' : '☐ ') + l.textContent + '</div>'; }).join('') + '</div>';
    }).join('') + '</div>';
    window.print(); setTimeout(function () { out.innerHTML = ''; }, 800);
  });
  window.addEventListener('pagehide', clear);
})();
