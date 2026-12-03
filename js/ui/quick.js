/* Solvia · estimador rápido del inicio: usa el mismo motor (Solvia.compute) que el cotizador, con el panel y el precio del catálogo. */
(function () {
  'use strict';
  var S = window.Solvia, CAT = window.SOLVIA_CATALOG, EX = window.SOLVIA_EXAMPLE, U = window.SolviaUI, q = document.getElementById('quick'); if (!q) return;
  var $ = function (id) { return document.getElementById(id); }, kwh = $('qkwh'), tar = $('qtar'), hsp = $('qhsp'), last = null;
  function tarifaId() { var s = $('qtid'); return s ? s.value : 'plana'; }
  function toggleTar() { var r = $('qtar-row'); if (r) r.hidden = tarifaId() !== 'plana'; }
  function calc() {
    var k = +kwh.value, h = +hsp.value, t = +tar.value;
    $('qk').textContent = U.nf(k, 0);
    if (!(h >= 1 && h <= 9) || !(k > 0)) return;
    var L = window.SolviaLoc ? window.SolviaLoc.current() : { lat: 24.81 };
    var R = S.quick({ example: EX, kwhMes: k, hsp: h, lat: L.lat, tarifa: t > 0 ? t : 2.5, tarifaId: tarifaId() }, CAT);
    last = R;
    if (R.error) { $('qn').textContent = '0'; return; }
    $('qpanel').textContent = 'Paneles de ' + R.panel.w + ' W';
    $('qn').textContent = R.layout.nPanels; $('qkw').textContent = U.nf(R.layout.kWp, 2);
    $('qs').textContent = U.mxn0(R.bills.savings); $('qi').textContent = U.mxn0(R.budget.equipment);
    $('qpb').textContent = R.cash.payback == null ? '> 25' : U.nf(R.cash.payback, 1);
    var sun = $('qsun'); if (sun) { var w = Math.min(100, R.use.covered * 100); sun.style.setProperty('--w', w + '%'); sun.setAttribute('data-t', 'Cubre ' + U.nf(w, 0) + ' % de tu consumo'); }
  }
  [kwh, tar, hsp].forEach(function (e) { e.addEventListener('input', function () { if (e === hsp) hsp.dataset.touched = '1'; calc(); }); });
  var s = $('qtid'); if (s) s.addEventListener('change', function () { toggleTar(); calc(); });
  toggleTar();
  $('qgo').addEventListener('click', function () {
    var L = window.SolviaLoc ? window.SolviaLoc.current() : { lat: 24.81, label: 'Culiacán, Sinaloa', name: 'Sinaloa' };
    if (window.SolviaApp) window.SolviaApp.loadMonthly(+kwh.value, +tar.value, +hsp.value, L.lat, tarifaId(), L.name, L.label);
  });
  document.addEventListener('solvia:loc', function () { setTimeout(calc, 0); });
  calc();
})();
