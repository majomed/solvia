/* Solvia · barra de progreso de lectura, destello en tarjetas que cambian y botón flotante. */
(function () {
  'use strict';
  var prog = document.getElementById('prog');
  if (prog) window.addEventListener('scroll', function () { var h = document.documentElement, max = h.scrollHeight - h.clientHeight; prog.style.width = (max > 0 ? h.scrollTop / max * 100 : 0) + '%'; }, { passive: true });
  var app = document.getElementById('app'), last = '';
  if (app && window.MutationObserver) new MutationObserver(function () {
    var t = app.querySelectorAll('.tile .v'), sig = Array.prototype.map.call(t, function (x) { return x.textContent; }).join('|');
    if (sig !== last) { last = sig; Array.prototype.forEach.call(t, function (x) { var p = x.parentNode; p.classList.remove('flash'); void p.offsetWidth; p.classList.add('flash'); }); }
  }).observe(app, { childList: true, subtree: true });
  /* El atajo al simulador se oculta mientras se ve la portada (ya tiene su botón) o el propio simulador. */
  function initFab() {
    var fab = document.getElementById('fab'), sim = document.getElementById('simulador'), hero = document.getElementById('inicio');
    if (!fab || !sim || !('IntersectionObserver' in window)) return;
    var seen = { sim: false, hero: false }, upd = function () { fab.classList.toggle('hide', seen.sim || seen.hero); };
    new IntersectionObserver(function (e) { seen.sim = e[0].isIntersecting; upd(); }).observe(sim);
    if (hero) new IntersectionObserver(function (e) { seen.hero = e[0].isIntersecting; upd(); }).observe(hero);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initFab); else initFab();
})();
