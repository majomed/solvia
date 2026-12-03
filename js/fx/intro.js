(function () {
  'use strict';
  var o = document.getElementById('intro'); if (!o) return;
  // Solo en la primera visita de la sesión: después se quita sin mostrarse.
  var seen = false; try { seen = sessionStorage.getItem('solvia_intro') === '1'; } catch (e) { /* sin almacenamiento */ }
  if (seen) { o.remove(); return; }
  try { sessionStorage.setItem('solvia_intro', '1'); } catch (e) { /* sin almacenamiento */ }
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) { o.remove(); return; }
  var pv = document.getElementById('pv'), sp = document.getElementById('sparks'), done = false, timers = [];
  Array.prototype.forEach.call(pv.children, function (c, i) {
    var col = i % 8, row = Math.floor(i / 8), d = Math.hypot(col - 3.5, (row - 2) * 1.35);
    c.style.setProperty('--d', Math.round(d * 70) + 'ms');
  });
  for (var i = 0; i < 26; i++) {
    var s = document.createElement('span'), a = (i / 26) * Math.PI * 2 + Math.random() * .4, r = 110 + Math.random() * 190;
    s.style.setProperty('--dx', Math.cos(a) * r + 'px'); s.style.setProperty('--dy', Math.sin(a) * r * .8 + 'px'); sp.appendChild(s);
  }
  function finish() { if (done) return; done = true; timers.forEach(clearTimeout); o.remove(); document.body.classList.remove('lock'); }
  function leave() { if (done) return; o.classList.add('out'); timers.push(setTimeout(finish, 950)); }
  document.body.classList.add('lock'); o.classList.add('on');
  var skip = document.getElementById('introSkip'); skip.focus({ preventScroll: true });
  skip.addEventListener('click', leave);
  document.addEventListener('keydown', function k(e) { if (e.key === 'Escape') { leave(); document.removeEventListener('keydown', k); } });
  var started = false; function go() { if (started) return; started = true; o.classList.add('go'); timers.push(setTimeout(leave, 3900)); }
  if (document.fonts && document.fonts.ready) { document.fonts.ready.then(go); setTimeout(go, 700); } else go();
})();
