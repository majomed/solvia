/* Solvia · menú hamburguesa: abre y cierra la navegación en pantallas angostas. */
(function () {
  'use strict';
  var btn = document.getElementById('menuBtn'), nav = document.getElementById('mainNav'); if (!btn || !nav) return;
  function set(open) {
    nav.classList.toggle('open', open); btn.setAttribute('aria-expanded', String(open)); btn.setAttribute('aria-label', open ? 'Cerrar el menú' : 'Abrir el menú');
  }
  btn.addEventListener('click', function () { set(!nav.classList.contains('open')); });
  nav.addEventListener('click', function (e) { if (e.target.closest('a')) set(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && nav.classList.contains('open')) { set(false); btn.focus(); } });
  document.addEventListener('click', function (e) { if (nav.classList.contains('open') && !nav.contains(e.target) && !btn.contains(e.target)) set(false); });
  window.addEventListener('resize', function () { if (window.innerWidth > 1020) set(false); });
})();
