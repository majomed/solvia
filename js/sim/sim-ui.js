/* Solvia · interfaz del simulador de celdas: experimento, curvas, circuito equivalente, Thevenin/Norton y diagnóstico de la medición boca abajo. */
(function () {
  'use strict';
  var Cl = window.SolviaCell, $ = function (id) { return document.getElementById(id); };
  if (!Cl || !$('chart')) return;
  var DEF = { mv0: '19.84', mi0: '0.022', mv1: '20.03', mi1: '0.023', mv2: '8.95', mi2: '0.009' };
  var KEY = 'solvia_meas_v2';
  var S = { beta: 20, perp: true, elev: 70, light: 100, voc: 20.03, isc: 0.023, rlog: 2.9, mode: 'carga', rs: 1.0, rsh: 7, hyp: false, th: 'mpp' };
  var POS = ['Boca arriba', 'Perpendicular al sol', 'Boca abajo'];
  var BR = '#14339A', OR = '#3F67E3', YE = '#D4AF37', BR2 = '#4A5780', INK = '#0A1850', COB = '#1D41C4', AMB = '#B08A1A', AMBT = '#7A5B06', PK = '#0A1850', PKT = '#0A1850'; // V = azul rey · I = dorado (texto más oscuro para que se lea) · P = azul marino · cables en azul oscuro

  function perpBeta() { return Cl.perpBeta(S.elev); }
  function posBeta(j) { return j === 0 ? 0 : (j === 1 ? perpBeta() : 180); }
  function opts() { return { rs: Math.pow(10, S.rs), rsh: S.rsh >= 7 ? Infinity : Math.pow(10, S.rsh) }; }
  function nf(x, d) { return Number(x).toLocaleString('es-MX', { minimumFractionDigits: d, maximumFractionDigits: d }); }
  function tick(x) { var a = Math.abs(x); return a >= 10 ? x.toFixed(0) : a >= 1 ? x.toFixed(1) : a >= 0.1 ? x.toFixed(2) : x.toFixed(3); }
  function fmtR(R) { return !isFinite(R) ? '∞' : R >= 1e6 ? (R / 1e6).toFixed(1) + ' MΩ' : R >= 1000 ? (R / 1000).toFixed(1) + ' kΩ' : (R >= 100 ? R.toFixed(0) : R.toFixed(1)) + ' Ω'; }
  function fmtA(i) { return Math.abs(i) < 0.001 ? (i * 1e6 >= 1 ? (i * 1e6).toFixed(0) + ' µA' : i.toExponential(1) + ' A') : (i * 1000).toFixed(1) + ' mA'; }
  function sci(x) { if (!(x > 0)) return '0'; var e = Math.floor(Math.log10(x)), m = x / Math.pow(10, e); return m.toFixed(1) + '×10' + String(e).replace(/-/g, '⁻').replace(/0/g, '⁰').replace(/1/g, '¹').replace(/2/g, '²').replace(/3/g, '³').replace(/4/g, '⁴').replace(/5/g, '⁵').replace(/6/g, '⁶').replace(/7/g, '⁷').replace(/8/g, '⁸').replace(/9/g, '⁹'); }

  function backFit() { var v = parseFloat($('mv2').value), i = parseFloat($('mi2').value); return v > 0 && i > 0 ? Cl.backCheck(S.voc, S.isc, v, i, opts()) : null; }
  function getCell(beta) {
    var o = opts();
    if (S.hyp && beta === 180) { var b = backFit(); if (b) { o.lit = b.lit; return Cl.cellF(b.fFromI, S.voc, S.isc, o); } }
    return Cl.cell(beta, S.elev, S.light, S.voc, S.isc, o);
  }

  /* ---------- gráfica ---------- */
  function drawChart(c, pt, R) {
    var W = 600, H = 360, L = 64, Rm = 64, T = 18, B = 54, w = W - L - Rm, h = H - T - B;
    var ref = Cl.cellF(1, S.voc, S.isc, opts()), xmax = S.voc * 1.05, ymax = S.isc * 1.1, pmax = Cl.mpp(ref).p * 1.1 || 1;
    function X(v) { return L + v / xmax * w; } function YI(i) { return T + h - i / ymax * h; } function YP(p) { return T + h - p / pmax * h; }
    var s = '', k, t;
    for (k = 0; k <= 5; k++) {
      t = k / 5;
      s += '<line x1="' + L + '" x2="' + (L + w) + '" y1="' + (T + h - t * h) + '" y2="' + (T + h - t * h) + '" stroke="#14339A" stroke-opacity=".12"/>';
      s += '<text x="' + (L - 8) + '" y="' + (T + h - t * h + 5) + '" text-anchor="end" font-size="13" fill="' + AMBT + '">' + tick(t * ymax) + '</text>';
      s += '<text x="' + (L + w + 8) + '" y="' + (T + h - t * h + 5) + '" font-size="13" fill="' + PKT + '">' + tick(t * pmax) + '</text>';
      s += '<text x="' + (L + t * w) + '" y="' + (T + h + 20) + '" text-anchor="middle" font-size="13" fill="' + COB + '">' + tick(t * xmax) + '</text>';
    }
    s += '<rect x="' + L + '" y="' + T + '" width="' + w + '" height="' + h + '" fill="none" stroke="#0A1850" stroke-width="1.5"/>';
    s += '<text x="' + (L + w / 2) + '" y="' + (H - 10) + '" text-anchor="middle" font-size="14" font-weight="600" fill="' + COB + '">Voltaje (V)</text>';
    s += '<text transform="translate(16 ' + (T + h / 2) + ') rotate(-90)" text-anchor="middle" font-size="14" font-weight="600" fill="' + AMBT + '">Corriente (A)</text>';
    s += '<text transform="translate(' + (W - 14) + ' ' + (T + h / 2) + ') rotate(90)" text-anchor="middle" font-size="14" font-weight="600" fill="' + PKT + '">Potencia (W)</text>';
    if (S.mode === 'carga' && isFinite(R)) { var vE = Math.min(xmax, ymax * R); s += '<line x1="' + X(0) + '" y1="' + YI(0) + '" x2="' + X(vE) + '" y2="' + YI(vE / R) + '" stroke="#4A5780" stroke-width="2" stroke-dasharray="2 5" stroke-linecap="round"/>'; }
    if (c.Voc > 0) {
      var di = '', dp = '', n = 140, v;
      for (k = 0; k <= n; k++) { v = c.Voc * k / n; di += (k ? 'L' : 'M') + X(v).toFixed(1) + ' ' + YI(c.i(v)).toFixed(1); dp += (k ? 'L' : 'M') + X(v).toFixed(1) + ' ' + YP(v * c.i(v)).toFixed(1); }
      s += '<path d="' + dp + '" fill="none"  stroke="' + PK + '" stroke-width="3.5" stroke-dasharray="9 6" stroke-linecap="round"/>';
      s += '<path d="' + di + '"  fill="none" stroke="' + AMB + '" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>';
      var m = Cl.mpp(c), mx = X(m.v), my = YP(m.p);
      s += '<path d="M' + mx + ' ' + (my - 8) + 'L' + (mx + 8) + ' ' + my + 'L' + mx + ' ' + (my + 8) + 'L' + (mx - 8) + ' ' + my + 'Z" fill="#D4AF37" stroke="#14339A" stroke-width="2"/>';
      s += '<text x="' + mx + '" y="' + (my - 14) + '" text-anchor="middle" font-size="13" font-weight="700" fill="' + PKT + '">Pmáx</text>';
      s += '<circle cx="' + X(pt.v) + '" cy="' + YI(pt.i) + '" r="8" fill="#D4AF37" stroke="#14339A" stroke-width="3"/>';
    }
    $('chart').innerHTML = s;
    $('lg-load').style.display = (S.mode === 'carga') ? 'inline-flex' : 'none';
  }
  function drawDiagram() {
    var e = S.elev * Math.PI / 180, ce = Math.cos(e), se = Math.sin(e), R = 78, sx = 110 + R * ce, sy = 100 - R * se, dx = -ce, dy = se, px = se, py = ce, g = '', offs = [-22, 0, 22], k, o, a, b, ex, ey2;
    $('sun').setAttribute('cx', sx.toFixed(1)); $('sun').setAttribute('cy', sy.toFixed(1));
    for (k = 0; k < offs.length; k++) {
      o = offs[k]; a = sx + px * o + dx * 20; b = sy + py * o + dy * 20; ex = a + dx * 30; ey2 = b + dy * 30;
      g += '<path d="M' + a.toFixed(1) + ' ' + b.toFixed(1) + 'L' + ex.toFixed(1) + ' ' + ey2.toFixed(1) + 'M' + (ex - dx * 7 + px * 5).toFixed(1) + ' ' + (ey2 - dy * 7 + py * 5).toFixed(1) + 'L' + ex.toFixed(1) + ' ' + ey2.toFixed(1) + 'L' + (ex - dx * 7 - px * 5).toFixed(1) + ' ' + (ey2 - dy * 7 - py * 5).toFixed(1) + '"/>';
    }
    $('rays').innerHTML = g; $('cellg').setAttribute('transform', 'translate(110 100) rotate(' + S.beta + ')');
  }

  /* ---------- circuito equivalente ---------- */
  function zv(x, y1, y2, n) { var len = y2 - y1, d = 'M' + x + ' ' + y1 + 'L' + x + ' ' + (y1 + len * 0.15), k, seg = n * 2; for (k = 0; k < seg; k++) d += 'L' + (x + (k % 2 ? -7 : 7)) + ' ' + (y1 + len * (0.15 + 0.7 * (k + 0.5) / seg)); return d + 'L' + x + ' ' + (y1 + len * 0.85) + 'L' + x + ' ' + y2; }
  function zh(y, x1, x2, n) { var len = x2 - x1, d = 'M' + x1 + ' ' + y + 'L' + (x1 + len * 0.15) + ' ' + y, k, seg = n * 2; for (k = 0; k < seg; k++) d += 'L' + (x1 + len * (0.15 + 0.7 * (k + 0.5) / seg)) + ' ' + (y + (k % 2 ? -7 : 7)); return d + 'L' + (x1 + len * 0.85) + ' ' + y + 'L' + x2 + ' ' + y; }
  function P(d, col, w) { return '<path d="' + d + '" fill="none" stroke="' + (col || BR) + '" stroke-width="' + (w || 2.6) + '" stroke-linecap="round" stroke-linejoin="round"/>'; }
  function T(x, y, t, o) { o = o || {}; return '<text x="' + x + '" y="' + y + '" text-anchor="' + (o.a || 'middle') + '" font-size="' + (o.s || 13) + '" font-weight="' + (o.w || 600) + '" fill="' + (o.c || INK) + '">' + t + '</text>'; }
  function arrowUp(x, y1, y2) { return P('M' + x + ' ' + y1 + 'L' + x + ' ' + y2 + 'M' + (x - 6) + ' ' + (y2 + 9) + 'L' + x + ' ' + y2 + 'L' + (x + 6) + ' ' + (y2 + 9), AMB, 2.8); }
  function arrowR(y, x1, x2) { return P('M' + x1 + ' ' + y + 'L' + x2 + ' ' + y + 'M' + (x2 - 9) + ' ' + (y - 6) + 'L' + x2 + ' ' + y + 'L' + (x2 - 9) + ' ' + (y + 6), AMB, 2.8); }
  function dot(x, y) { return '<circle cx="' + x + '" cy="' + y + '" r="4" fill="' + BR + '"/>'; }
  function drawEq(c, pt, R) {
    var o = opts(), p = c.p, iph = c.f * p.iph0, s = '';
    s += P('M60 45H330M60 165H400M330 45H400') + dot(130, 45) + dot(200, 45) + dot(130, 165) + dot(200, 165);
    s += P('M60 45V83M60 127V165') + '<circle cx="60" cy="105" r="22" fill="#E3ECFB" stroke="' + BR + '" stroke-width="2.6"/>' + arrowUp(60, 118, 92);
    s += P('M130 45V78M130 98V165') + '<path d="M118 78H142L130 98Z" fill="' + YE + '" stroke="' + BR + '" stroke-width="2.6" stroke-linejoin="round"/>' + P('M118 98H142');
    s += P(zv(200, 45, 165, 3));
    s += P(zh(45, 260, 330, 3).replace('M260 45', 'M260 45')) + P('M200 45H260');
    s += P(zv(400, 45, 165, 3), OR) + arrowR(30, 340, 385) + T(362, 24, 'I', { c: AMBT });
    s += '<circle cx="330" cy="45" r="4.5" fill="#fff" stroke="' + BR + '" stroke-width="2.6"/><circle cx="330" cy="165" r="4.5" fill="#fff" stroke="' + BR + '" stroke-width="2.6"/>';
    s += P('M330 62V148', COB, 2.4) + '<path d="M325 140L330 150L335 140Z" fill="' + COB + '"/>' + T(344, 108, 'V', { a: 'start', c: COB });
    s += T(60, 190, 'Iph', { c: AMBT }) + T(130, 190, 'Diodo') + T(200, 190, 'Rsh') + T(295, 30, 'Rs') + T(430, 108, 'R', { a: 'start' }) + T(441, 112, 'L', { a: 'start', s: 10 });
    s += T(60, 14, nf(iph * 1000, iph < 0.01 ? 2 : 1) + ' mA', { c: AMBT, s: 12 }) + T(200, 14, 'Rsh = ' + fmtR(o.rsh), { c: BR2, s: 12 }) + T(295, 14, 'Rs = ' + fmtR(o.rs), { c: BR2, s: 12 });
    if (S.mode === 'carga' && isFinite(R)) s += T(400, 190, fmtR(R), { c: BR2, s: 12 });
    $('eqc').innerHTML = s;
    $('eqc-desc').textContent = 'Fuente de corriente Iph = ' + nf(iph * 1000, 2) + ' mA, en paralelo con un diodo y la resistencia de fuga Rsh = ' + fmtR(o.rsh) + ', y en serie la resistencia Rs = ' + fmtR(o.rs) + ' hacia la carga.';
  }
  function drawThev(c, pt, R) {
    var m = Cl.mpp(c), at = S.th === 'mpp' ? m.v : pt.v, th = Cl.thevenin(c, at), s1 = '', s2 = '';
    var rl = S.th === 'mpp' ? (m.i > 0 ? m.v / m.i : Infinity) : R;
    s1 += P('M50 73V40H130M230 40H280V60M280 140V160H50V117') + P(zh(40, 130, 230, 3)) + P(zv(280, 60, 140, 3), OR);
    s1 += '<circle cx="50" cy="95" r="22" fill="#E3ECFB" stroke="' + BR + '" stroke-width="2.6"/>' + T(50, 91, '+', { s: 15, c: COB }) + T(50, 108, '−', { s: 17, c: COB });
    s1 += T(180, 28, 'Rth') + T(305, 105, 'R', { a: 'start' }) + T(316, 109, 'L', { a: 'start', s: 10 });
    s1 += T(24, 182, 'Vth = ' + nf(th.vth, 2) + ' V', { a: 'start', c: COB, s: 13 }) + T(180, 66, fmtR(th.rth), { c: BR2, s: 12 });
    s2 += P('M50 73V40H110M110 40H230V60M230 140V160H50V117') + dot(110, 40) + dot(110, 160) + P('M110 40V60M110 140V160') + P(zv(110, 60, 140, 3)) + P(zv(230, 60, 140, 3), OR) + P('M110 160H50');
    s2 += '<circle cx="50" cy="95" r="22" fill="#E3ECFB" stroke="' + BR + '" stroke-width="2.6"/>' + arrowUp(50, 108, 82);
    s2 += T(128, 100, 'RN', { a: 'start' }) + T(255, 105, 'R', { a: 'start' }) + T(266, 109, 'L', { a: 'start', s: 10 });
    s2 += T(24, 182, 'IN = ' + fmtA(th.iN), { a: 'start', c: AMBT, s: 13 }) + T(128, 118, fmtR(th.rth), { a: 'start', c: BR2, s: 12 });
    $('thv-a').innerHTML = s1; $('thv-b').innerHTML = s2;
    var mp = m.i > 0 ? m.v / m.i : Infinity;
    $('thv-tbl').innerHTML = '<tr><th>Punto de referencia</th><td>' + (S.th === 'mpp' ? 'Máxima potencia: V = ' + nf(m.v, 2) + ' V, I = ' + fmtA(m.i) : 'Tu punto de operación: V = ' + nf(pt.v, 2) + ' V, I = ' + fmtA(pt.i)) + '</td></tr>' +
      '<tr><th>Thevenin</th><td>Vth = V + I·Rth = <b>' + nf(th.vth, 2) + ' V</b> · Rth = −dV/dI = <b>' + fmtR(th.rth) + '</b></td></tr>' +
      '<tr><th>Norton</th><td>IN = Vth/Rth = <b>' + fmtA(th.iN) + '</b> · RN = Rth = <b>' + fmtR(th.rth) + '</b></td></tr>' +
      '<tr><th>Máxima transferencia</th><td>' + (S.th === 'mpp' ? 'En el punto de máxima potencia Rth = Vmp/Imp = ' + nf(m.v, 2) + ' ÷ ' + nf(m.i * 1000, 2) + ' mA = <b>' + fmtR(mp) + '</b>, que es justo la carga ideal; además Vth = 2·Vmp y IN = 2·Imp.' : 'La carga de ' + fmtR(R) + ' ' + (isFinite(R) && Math.abs(Math.log(R / mp)) < 0.05 ? 'ya es la de máxima potencia.' : 'no es igual a Rth, así que no se extrae la potencia máxima. La ideal es ' + fmtR(mp) + '.')) + '</td></tr>';
    var bs = document.querySelectorAll('[data-th]'), k; for (k = 0; k < bs.length; k++) bs[k].setAttribute('aria-pressed', String(bs[k].getAttribute('data-th') === S.th));
  }

  /* ---------- tabla de mediciones ---------- */
  function fillTable() {
    var rows = '', j, saved = null;
    for (j = 0; j < POS.length; j++) rows += '<tr><td class="pos">' + POS[j] + '</td><td></td><td></td><td></td><td><input type="number" step="any" min="0" id="mv' + j + '" aria-label="Voltaje medido, ' + POS[j] + '"></td><td><input type="number" step="any" min="0" id="mi' + j + '" aria-label="Corriente medida, ' + POS[j] + '"></td><td id="dv' + j + '">—</td><td id="da' + j + '">—</td></tr>';
    $('cmp').innerHTML = rows;
    try { saved = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { /* sin almacenamiento */ }
    if (!saved) saved = DEF;
    for (j = 0; j < POS.length; j++) ['mv', 'mi'].forEach(function (pre) { var el = $(pre + j); if (saved[pre + j] !== undefined) el.value = saved[pre + j]; el.addEventListener('input', function () { saveMeas(); refreshTable(); finding(); }); });
    refreshTable();
  }
  function saveMeas() { var o = {}, j; for (j = 0; j < POS.length; j++) { o['mv' + j] = $('mv' + j).value; o['mi' + j] = $('mi' + j).value; } try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) { /* sin almacenamiento */ } }
  function diff(meas, sim) {
    if (meas === '' || isNaN(parseFloat(meas)) || !(sim > 0)) return '—';
    var m = parseFloat(meas), d = (m - sim) / sim * 100; if (Math.abs(d) < 1000) return (d > 0 ? '+' : '') + d.toFixed(1) + ' %';
    var r = m / sim; return r > 1 ? '×' + Math.round(r).toLocaleString('es-MX') + ' (ver nota)' : '÷' + Math.round(1 / r).toLocaleString('es-MX') + ' (ver nota)';
  }
  function refreshTable() {
    var j, c, tr = $('cmp').rows, isc;
    for (j = 0; j < POS.length; j++) {
      c = getCell(posBeta(j)); isc = c.Isc < 0.001 ? c.Isc.toExponential(1) : c.Isc.toFixed(3);
      tr[j].cells[1].textContent = (c.f * 100 < 0.1 ? (c.f * 100).toFixed(3) : (c.f * 100).toFixed(1)) + ' %';
      tr[j].cells[2].textContent = c.Voc.toFixed(2) + ' V'; tr[j].cells[3].textContent = isc + ' A';
      $('dv' + j).textContent = diff($('mv' + j).value, c.Voc); $('da' + j).textContent = diff($('mi' + j).value, c.Isc);
    }
  }
  /* nota visible: hallazgo del experimento boca abajo */
  function finding() {
    var box = $('finding'), v = parseFloat($('mv2').value), i = parseFloat($('mi2').value), u = Cl.cell(180, S.elev, S.light, S.voc, S.isc, opts());
    if (!(v > 0 && i > 0 && u.Isc > 0) || !(i / u.Isc > 20 || u.Isc / i > 20)) { box.hidden = true; return; }
    var b = Cl.backCheck(S.voc, S.isc, v, i, opts()), unif = Cl.cell(180, S.elev, S.light, S.voc, S.isc, { rs: opts().rs, rsh: Infinity });
    box.hidden = false;
    $('finding-body').innerHTML =
      '<p>Boca abajo mediste <strong>Voc = ' + nf(v, 2) + ' V</strong> e <strong>Isc = ' + nf(i * 1000, 1) + ' mA</strong>. El modelo ajusta la luz residual con el voltaje (≈ ' + (b.fFromV * 100 < 0.1 ? b.fFromV * 100 < 0.001 ? '< 0.001' : (b.fFromV * 100).toFixed(4) : (b.fFromV * 100).toFixed(2)) + ' % de la plena luz) y con esa luz la corriente sería de apenas <strong>' + sci(unif.Isc) + ' A</strong>: tu medición es unas <strong>' + Math.round(i / unif.Isc).toLocaleString('es-MX') + ' veces</strong> mayor.</p>' +
      '<p>Y al revés: la luz necesaria para dar ' + nf(i * 1000, 1) + ' mA es ≈ ' + nf(b.fFromI * 100, 0) + ' % de la plena luz, y con ella el Voc de una celda uniforme sería de ≈ <strong>' + nf(b.vIfUniform, 1) + ' V</strong>, no ' + nf(v, 2) + ' V. <strong>Una sola luz residual no puede explicar las dos lecturas a la vez.</strong></p>' +
      '<p><strong>Qué sí las explica: iluminación no uniforme.</strong> En un módulo de celdas en serie con diodos de bypass, la corriente de corto la fija la zona mejor iluminada (≈ ' + nf(b.fFromI * 100, 0) + ' %), mientras que el voltaje solo lo suman las celdas que reciben luz: ' + nf(v, 2) + ' V ÷ ' + nf(b.vCell, 3) + ' V por celda ≈ <strong>' + nf(b.nLit, 0) + ' de ' + b.Ns + ' celdas</strong> (' + nf(b.lit * 100, 0) + ' %). Las demás quedan sombreadas y en bypass.</p>' +
      '<p>Otras causas posibles: las dos lecturas se tomaron con distinta luz o posición, o con distinto rango del multímetro. <strong>Cómo comprobarlo:</strong> repite ambas lecturas seguidas sin mover la celda; luego tapa la mitad del respaldo con cartulina opaca. Si Isc cambia poco y Voc baja mucho, es iluminación parcial.</p>' +
      '<p class="small">Esto no es un error del simulador: es un resultado del experimento que el modelo uniforme no puede reproducir. La hipótesis se ajusta con tus dos lecturas, así que sirve para ilustrar la idea, no para demostrarla.</p>';
    $('hyp-btn').textContent = S.hyp ? 'Volver al modelo de luz uniforme' : 'Probar la hipótesis en el simulador';
    $('hyp-btn').setAttribute('aria-pressed', String(S.hyp));
  }

  var NOTES = {
    volts: 'Medir volts: el multímetro casi no toma corriente, así que la celda está en circuito abierto (I ≈ 0) y lees su voltaje máximo, Voc.',
    amperes: 'Medir amperes: el multímetro cierra el circuito con una resistencia casi nula (V ≈ 0) y lees la corriente de corto circuito, Isc.',
    carga: 'Con una carga, la celda entrega voltaje y corriente al mismo tiempo. Mueve R y busca el punto donde la potencia es máxima (rombo dorado). La marca bajo el control señala la resistencia que lo logra: R = Vmp/Imp.'
  };
  function render() {
    var c = getCell(S.beta), R = Math.pow(10, S.rlog), pt = Cl.point(c, S.mode, R), m = Cl.mpp(c), rm = m.i > 0 ? m.v / m.i : NaN;
    $('beta-v').textContent = S.beta + '°'; $('elev-v').textContent = S.elev + '°'; $('light-v').textContent = S.light + ' %';
    $('rl-v').textContent = fmtR(R); $('rbox').style.display = (S.mode === 'carga') ? 'block' : 'none'; $('modenote').textContent = NOTES[S.mode];
    $('rs-v').textContent = fmtR(Math.pow(10, S.rs)); $('rsh-v').textContent = S.rsh >= 7 ? '∞ (sin fugas)' : fmtR(Math.pow(10, S.rsh));
    var mk = $('rmark'), t = Math.log10(rm) / 5; if (isFinite(t) && t >= 0 && t <= 1) { mk.style.display = 'block'; mk.style.setProperty('--t', t); $('rmark-lab').textContent = 'R máx. potencia = ' + fmtR(rm); $('rmpp-txt').textContent = fmtR(rm); } else mk.style.display = 'none';
    $('o-v').textContent = pt.v.toFixed(2); $('o-i').textContent = pt.i.toFixed(3); $('o-ma').textContent = '= ' + (pt.i * 1000).toFixed(1) + ' mA'; $('o-p').textContent = (pt.v * pt.i).toFixed(3);
    $('ro-v').className = 'ro' + (S.mode === 'volts' ? ' hot' : ''); $('ro-i').className = 'ro' + (S.mode === 'amperes' ? ' hot' : ''); $('ro-p').className = 'ro' + (S.mode === 'carga' ? ' hot' : '');
    var fp = c.f * 100;
    $('summary').textContent = 'Luz efectiva: ' + (fp < 0.1 ? fp.toFixed(3) : fp.toFixed(1)) + ' % · Voc = ' + c.Voc.toFixed(2) + ' V · Isc = ' + c.Isc.toFixed(3) + ' A · Pmáx ≈ ' + m.p.toFixed(3) + ' W' + (S.hyp && S.beta === 180 ? ' · (hipótesis de luz parcial activa)' : '');
    var btns = document.querySelectorAll('[data-beta]'), k, key, on;
    for (k = 0; k < btns.length; k++) { key = btns[k].getAttribute('data-beta'); on = (key === '0' && S.beta === 0) || (key === 'perp' && S.beta === perpBeta()) || (key === '180' && S.beta === 180); btns[k].setAttribute('aria-pressed', String(on)); }
    btns = document.querySelectorAll('[data-mode]'); for (k = 0; k < btns.length; k++) btns[k].setAttribute('aria-pressed', String(btns[k].getAttribute('data-mode') === S.mode));
    $('beta').value = S.beta; $('rs').value = S.rs; $('rsh').value = S.rsh;
    drawDiagram(); drawChart(c, pt, R); drawEq(c, pt, R); drawThev(c, pt, R);
  }
  function all() { render(); refreshTable(); finding(); }

  var b = document.querySelectorAll('[data-beta]'), i;
  for (i = 0; i < b.length; i++) b[i].addEventListener('click', function () { var v = this.getAttribute('data-beta'); S.perp = (v === 'perp'); S.beta = S.perp ? perpBeta() : parseInt(v, 10); render(); });
  b = document.querySelectorAll('[data-mode]'); for (i = 0; i < b.length; i++) b[i].addEventListener('click', function () { S.mode = this.getAttribute('data-mode'); render(); });
  b = document.querySelectorAll('[data-th]'); for (i = 0; i < b.length; i++) b[i].addEventListener('click', function () { S.th = this.getAttribute('data-th'); render(); });
  $('beta').addEventListener('input', function () { S.perp = false; S.beta = parseInt(this.value, 10); render(); });
  $('elev').addEventListener('input', function () { S.elev = parseInt(this.value, 10); if (S.perp) S.beta = perpBeta(); all(); });
  $('light').addEventListener('input', function () { S.light = parseInt(this.value, 10); all(); });
  $('rl').addEventListener('input', function () { S.rlog = parseFloat(this.value); render(); });
  $('rs').addEventListener('input', function () { S.rs = parseFloat(this.value); all(); });
  $('rsh').addEventListener('input', function () { S.rsh = parseFloat(this.value); all(); });
  $('rl-mpp').addEventListener('click', function () { var c = getCell(S.beta), m = Cl.mpp(c); if (m.i > 0) { S.mode = 'carga'; S.rlog = Math.min(5, Math.max(0, Math.log10(m.v / m.i))); $('rl').value = S.rlog; render(); } });
  $('hyp-btn').addEventListener('click', function () { S.hyp = !S.hyp; if (S.hyp) { S.beta = 180; S.perp = false; } all(); });
  function onCell() { var v = parseFloat($('voc').value), a = parseFloat($('isc').value); if (v > 0 && a > 0) { S.voc = v; S.isc = a; all(); } }
  $('voc').addEventListener('input', onCell); $('isc').addEventListener('input', onCell);
  $('calib').addEventListener('click', function () {
    var v = parseFloat($('mv1').value), a = parseFloat($('mi1').value), msg = $('calib-msg');
    if (!(v > 0) || !(a > 0)) { msg.textContent = 'Escribe primero tus mediciones perpendicular al sol (V y A).'; return; }
    S.voc = v; S.isc = a; S.light = 100; $('voc').value = v; $('isc').value = a; $('light').value = 100; all();
    msg.textContent = 'Listo: el simulador usa Voc = ' + v + ' V e Isc = ' + a + ' A como luz completa (panel perpendicular al sol).';
  });
  fillTable(); all();
})();
