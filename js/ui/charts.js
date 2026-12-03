/* Gráficas SVG propias de Solvia (sin librerías). */
(function (root) {
  'use strict';
  /* Código de color: dorado = energía que viene del sol y lo que pagas con solar; azul rey = lo que consumes, los equipos y lo que pagas hoy; azul claro = la carga. */
  var NAVY = '#14339A', COB = '#1D41C4', AZ = '#3F67E3', SKY = '#B8CCF3', ICE = '#E3ECFB', IV = '#F5F8FE', INK = '#0A1850', INK2 = '#4A5780', SUN = '#D4AF37', SUNEDGE = '#B08A1A', GRID = '#DCE5F4';
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function nf(n, d) { return Number(n).toLocaleString('es-MX', { minimumFractionDigits: d, maximumFractionDigits: d }); }
  function niceStep(r) { var p = Math.pow(10, Math.floor(Math.log10(r || 1))), m = r / p; return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * p; }
  function wrapSvg(vb, inner, label) { return '<svg viewBox="' + vb + '" role="img" aria-label="' + esc(label) + '" class="ch">' + inner + '</svg>'; }

  function barsH(items, unit, o) {
    o = o || {}; var dec = o.dec == null ? 2 : o.dec, W = 640, lw = o.lw || 235, rh = 34, H = items.length * rh + 8, max = Math.max.apply(null, items.map(function (i) { return i.v; })) || 1, bw = W - lw - 110, s = '';
    items.forEach(function (it, i) {
      var y = 4 + i * rh, w = Math.max(2, bw * it.v / max);
      s += '<text x="0" y="' + (y + 20) + '" font-size="14" fill="' + INK + '">' + esc(it.l.length > 27 ? it.l.slice(0, 26) + '…' : it.l) + '</text>' +
        '<rect class="sb" x="' + lw + '" y="' + (y + 5) + '" width="' + w + '" height="20" rx="5" fill="' + (it.c || AZ) + '" style="animation-delay:' + i * 50 + 'ms"/>' +
        '<text x="' + (lw + w + 8) + '" y="' + (y + 20) + '" font-size="14" font-weight="700" fill="' + NAVY + '">' + nf(it.v, dec) + ' ' + unit + '</text>';
    });
    return wrapSvg('0 0 ' + W + ' ' + H, s, o.label || 'Gráfica de barras');
  }

  function cumLine(R) {
    var rows = R.cash.rows, N = rows.length, inv = R.budget.total, vals = [-inv].concat(rows.map(function (r) { return r.cum; })), W = 640, H = 320, L = 62, Rr = 20, T = 24, B = 36;
    var mn = Math.min.apply(null, vals), mx = Math.max.apply(null, vals), pad = (mx - mn) * 0.08; mn -= pad; mx += pad;
    var px = function (i) { return L + i / N * (W - L - Rr); }, py = function (v) { return T + (mx - v) / (mx - mn) * (H - T - B); }, s = '', step = niceStep((mx - mn) / 5);
    for (var t = Math.ceil(mn / step) * step; t <= mx; t += step) s += '<line x1="' + L + '" x2="' + (W - Rr) + '" y1="' + py(t) + '" y2="' + py(t) + '" stroke="#DCE5F4" stroke-width="1"/><text x="' + (L - 8) + '" y="' + (py(t) + 4) + '" text-anchor="end" font-size="12" fill="' + INK2 + '">' + nf(Math.abs(t) < 1 ? 0 : t / 1000, 0) + 'k</text>';
    s += '<line x1="' + L + '" x2="' + (W - Rr) + '" y1="' + py(0) + '" y2="' + py(0) + '" stroke="' + NAVY + '" stroke-width="1.6" stroke-dasharray="5 4"/>';
    [0, 5, 10, 15, 20, 25].filter(function (i) { return i <= N; }).forEach(function (i) { s += '<text x="' + px(i) + '" y="' + (H - 12) + '" text-anchor="middle" font-size="12" fill="' + INK2 + '">' + i + '</text>'; });
    s += '<text x="' + (W - Rr) + '" y="' + (H - 1) + '" text-anchor="end" font-size="12" fill="' + INK2 + '">años</text>';
    s += '<text x="' + L + '" y="14" font-size="12" fill="' + INK2 + '">MXN acumulados (ahorro menos inversión, mantenimiento y reemplazos)</text>';
    s += '<polyline class="cl" pathLength="1" points="' + vals.map(function (v, i) { return px(i) + ',' + py(v); }).join(' ') + '" fill="none" stroke="' + COB + '" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round"/>';
    (R.repl || []).forEach(function (r) { if (r.year <= N) s += '<circle cx="' + px(r.year) + '" cy="' + py(vals[r.year]) + '" r="5" fill="#fff" stroke="#C62828" stroke-width="2.5"/>'; });
    [10, 20].filter(function (y) { return y <= N; }).forEach(function (y) { s += '<circle cx="' + px(y) + '" cy="' + py(vals[y]) + '" r="5" fill="' + NAVY + '"/><text x="' + px(y) + '" y="' + (py(vals[y]) - 10) + '" text-anchor="middle" font-size="12.5" font-weight="700" fill="' + NAVY + '" stroke="#F5F8FE" stroke-width="4" stroke-linejoin="round" style="paint-order:stroke">' + nf(vals[y] / 1000, 0) + 'k</text>'; });
    var pb = R.cash.payback; if (pb != null) s += '<circle cx="' + px(pb) + '" cy="' + py(0) + '" r="7" fill="' + SUN + '" stroke="' + NAVY + '" stroke-width="2.5"/><text x="' + (px(pb) + 12) + '" y="' + (py(0) + 22) + '" font-size="13" font-weight="700" fill="' + NAVY + '" stroke="#F5F8FE" stroke-width="4" stroke-linejoin="round" style="paint-order:stroke">Retorno: ' + nf(pb, 1) + ' años</text>';
    if ((R.repl || []).length) s += '<circle cx="' + (W - 150) + '" cy="30" r="5" fill="#fff" stroke="#C62828" stroke-width="2.5"/><text x="' + (W - 140) + '" y="34" font-size="12" fill="' + INK2 + '">reemplazo de equipo</text>';
    return wrapSvg('0 0 ' + W + ' ' + H, s, 'Ahorro acumulado a ' + N + ' años. ' + (pb != null ? 'Retorno en ' + nf(pb, 1) + ' años.' : 'No se recupera la inversión en ' + N + ' años.'));
  }

  function layout(R) {
    var ns = R.layout.ns, st = R.layout.strings, shown = Math.min(ns, 14), pw = Math.min(44, 520 / shown), ph = pw * 0.64, rows = Math.min(st, 6), H = rows * (ph + 22) + 24, s = '';
    for (var r = 0; r < rows; r++) {
      var y = 8 + r * (ph + 22);
      s += '<text x="0" y="' + (y + ph / 2 + 4) + '" font-size="13" font-weight="700" fill="' + NAVY + '">String ' + (r + 1) + '</text>';
      for (var k = 0; k < shown; k++) { var x = 70 + k * (pw + 3); s += '<rect class="pnl" x="' + x + '" y="' + y + '" width="' + pw + '" height="' + ph + '" rx="3" fill="' + NAVY + '" stroke="' + AZ + '" stroke-width="1.2" style="animation-delay:' + (r * 40 + k * 20) + 'ms"/><path d="M' + x + ' ' + (y + ph / 2) + 'h' + pw + 'M' + (x + pw / 2) + ' ' + y + 'v' + ph + '" stroke="' + AZ + '" stroke-width="0.8"/>'; }
      s += '<text x="' + (74 + shown * (pw + 3)) + '" y="' + (y + ph / 2 + 4) + '" font-size="12.5" fill="' + INK2 + '">' + ns + ' en serie' + (ns > shown ? ' (se muestran ' + shown + ')' : '') + '</text>';
    }
    if (st > 6) s += '<text x="70" y="' + (H - 4) + '" font-size="12.5" fill="' + INK2 + '">… y ' + (st - 6) + ' string(s) más</text>';
    return wrapSvg('0 0 640 ' + H, s, 'Arreglo de ' + R.layout.nPanels + ' paneles: ' + st + ' string(s) de ' + ns + ' en serie');
  }

  function diagram(R) {
    var inp = R.inp, W = 640, H = R.battery ? 250 : 150, s = '';
    function box(x, y, w, h, t1, t2, fill, col) { var r = '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="12" fill="' + fill + '" stroke="' + NAVY + '" stroke-width="2"/><text x="' + (x + w / 2) + '" y="' + (y + 28) + '" text-anchor="middle" font-size="15" font-weight="700" fill="' + col + '">' + esc(t1) + '</text>'; (t2 || []).forEach(function (t, i) { r += '<text x="' + (x + w / 2) + '" y="' + (y + 48 + i * 15) + '" text-anchor="middle" font-size="12" fill="' + col + '">' + esc(t) + '</text>'; }); return r; }
    function arr(x1, x2, y) { return '<line x1="' + x1 + '" x2="' + (x2 - 6) + '" y1="' + y + '" y2="' + y + '" stroke="' + AZ + '" stroke-width="3"/><path d="M' + (x2 - 10) + ' ' + (y - 6) + 'L' + x2 + ' ' + y + 'L' + (x2 - 10) + ' ' + (y + 6) + 'z" fill="' + AZ + '"/>'; }
    s += box(0, 20, 140, 100, 'Arreglo FV', [R.layout.strings + ' string(s) × ' + R.layout.ns, nf(R.layout.kWp, 2) + ' kWp (DC)'], NAVY, IV);
    s += arr(140, 190, 70);
    s += box(190, 20, 150, 100, 'Inversor' + (R.layout.nInverters > 1 ? ' ×' + R.layout.nInverters : ''), [R.inverter.marca, R.inverter.modelo, nf(R.compat.acKw, 1) + ' kW (AC)'], '#FFFFFF', NAVY);
    s += arr(340, 390, 70);
    if (inp.mode !== 'aislado') { s += box(390, 20, 110, 100, 'Tablero AC', ['Protecciones'], ICE, NAVY); s += arr(500, 520, 70); s += box(520, 20, 120, 100, 'Medidor', ['bidireccional · CFE'], SUN, INK); }
    else s += box(390, 20, 250, 100, 'Cargas de la instalación', ['Tablero de cargas'], ICE, NAVY);
    if (R.battery) { s += '<line x1="265" x2="265" y1="120" y2="150" stroke="' + AZ + '" stroke-width="3"/>' + box(190, 150, 150, 90, 'Baterías', [R.battery.n + ' módulo(s)', nf(R.battery.totalNominalKwh, 1) + ' kWh'], NAVY, IV); }
    return wrapSvg('0 0 ' + W + ' ' + H, s, 'Diagrama de conexión: arreglo fotovoltaico, inversor' + (R.battery ? ', baterías' : '') + (inp.mode !== 'aislado' ? ', tablero y red' : ' y cargas'));
  }


  /* Día típico: carga contra producción, hora por hora (kW = kWh en cada hora). */
  function hourly(R, m) {
    var mo = R.sim.months[m], h = mo.hourly, W = 640, H = 300, L = 48, Rr = 14, T = 20, B = 36, w = W - L - Rr, hh = H - T - B, s = '', i, k;
    var all = h.load.concat(h.pv), mx = Math.max.apply(null, all) * 1.12 || 1, step = niceStep(mx / 4);
    mx = Math.ceil(mx / step) * step;
    var X = function (x) { return L + x / 24 * w; }, Y = function (v) { return T + hh - v / mx * hh; }, bw = w / 24 * 0.78;
    for (k = 0; k * step <= mx + 1e-9; k++) s += '<line x1="' + L + '" x2="' + (W - Rr) + '" y1="' + Y(k * step) + '" y2="' + Y(k * step) + '" stroke="#DCE5F4"/><text x="' + (L - 6) + '" y="' + (Y(k * step) + 4) + '" text-anchor="end" font-size="11.5" fill="' + INK2 + '">' + nf(k * step, step < 1 ? 1 : 0) + '</text>';
    for (i = 0; i < 24; i++) {
      var d = Math.min(h.load[i], h.pv[i]), rest = h.load[i] - d;
      s += '<rect x="' + (X(i) + (w / 24 - bw) / 2) + '" y="' + Y(h.load[i]) + '" width="' + bw + '" height="' + Math.max(0, hh * h.load[i] / mx) + '" fill="' + SKY + '"/>';
      if (d > 0) s += '<rect x="' + (X(i) + (w / 24 - bw) / 2) + '" y="' + Y(d) + '" width="' + bw + '" height="' + (hh * d / mx) + '" fill="' + SUN + '" stroke="' + SUNEDGE + '" stroke-width="1"/>';
      if (i % 3 === 0) s += '<text x="' + (X(i) + w / 48) + '" y="' + (H - 18) + '" text-anchor="middle" font-size="11.5" fill="' + INK2 + '">' + i + ' h</text>';
    }
    s += '<polyline points="' + h.pv.map(function (v, i) { return (X(i) + w / 48) + ',' + Y(v); }).join(' ') + '" fill="none" stroke="' + NAVY + '" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>';
    if (h.soc && R.battery) { var cap = R.sim.months[m].hourly.soc.reduce(function (a, b) { return Math.max(a, b); }, 0.0001); s += '<polyline points="' + h.soc.map(function (v, i) { return (X(i) + w / 48) + ',' + (T + hh - v / cap * hh * 0.9); }).join(' ') + '" fill="none" stroke="' + COB + '" stroke-width="2.2" stroke-dasharray="6 4"/>'; }
    s += '<text x="' + L + '" y="12" font-size="11.5" fill="' + INK2 + '">kW promedio en cada hora (hora solar)</text>';
    return wrapSvg('0 0 ' + W + ' ' + H, s, 'Perfil horario del día típico: la carga en azul claro, la parte cubierta directamente por el sol en dorado y la producción fotovoltaica como línea azul oscuro.');
  }
  /* Producción y consumo por mes. */
  function monthly(R) {
    var W = 640, H = 280, L = 52, Rr = 12, T = 22, B = 34, w = W - L - Rr, hh = H - T - B, s = '', i, prod = R.sim.months.map(function (m) { return m.pv; }), cons = R.sim.months.map(function (m) { return m.load; });
    var mx = Math.max.apply(null, prod.concat(cons)) * 1.1, step = niceStep(mx / 4); mx = Math.ceil(mx / step) * step;
    var Y = function (v) { return T + hh - v / mx * hh; }, cw = w / 12;
    for (var k = 0; k * step <= mx + 1e-9; k++) s += '<line x1="' + L + '" x2="' + (W - Rr) + '" y1="' + Y(k * step) + '" y2="' + Y(k * step) + '" stroke="#DCE5F4"/><text x="' + (L - 6) + '" y="' + (Y(k * step) + 4) + '" text-anchor="end" font-size="11.5" fill="' + INK2 + '">' + nf(k * step, 0) + '</text>';
    var names = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
    for (i = 0; i < 12; i++) {
      s += '<rect x="' + (L + i * cw + cw * 0.14) + '" y="' + Y(prod[i]) + '" width="' + cw * 0.72 + '" height="' + (hh * prod[i] / mx) + '" fill="' + SUN + '" stroke="' + SUNEDGE + '" stroke-width="1" rx="3"/>';
      s += '<text x="' + (L + i * cw + cw / 2) + '" y="' + (H - 14) + '" text-anchor="middle" font-size="11.5" fill="' + INK2 + '">' + names[i] + '</text>';
    }
    s += '<polyline points="' + cons.map(function (v, i) { return (L + i * cw + cw / 2) + ',' + Y(v); }).join(' ') + '" fill="none" stroke="' + NAVY + '" stroke-width="3"/>' + cons.map(function (v, i) { return '<circle cx="' + (L + i * cw + cw / 2) + '" cy="' + Y(v) + '" r="3.5" fill="' + NAVY + '"/>'; }).join('');
    s += '<text x="' + L + '" y="12" font-size="11.5" fill="' + INK2 + '">kWh por mes · barras: producción · línea: consumo</text>';
    return wrapSvg('0 0 ' + W + ' ' + H, s, 'Producción fotovoltaica contra consumo en cada mes');
  }
  /* Recibo mensual sin solar y con solar. */
  function bills(R) {
    var W = 640, H = 280, L = 56, Rr = 12, T = 22, B = 34, w = W - L - Rr, hh = H - T - B, s = '', i, b0 = R.bills.base.bills.map(function (b) { return b.total; }), b1 = R.bills.withSolar.bills.map(function (b) { return b.total; });
    var mx = Math.max.apply(null, b0.concat(b1)) * 1.1 || 1, step = niceStep(mx / 4); mx = Math.ceil(mx / step) * step;
    var Y = function (v) { return T + hh - v / mx * hh; }, cw = w / 12, names = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
    for (var k = 0; k * step <= mx + 1e-9; k++) s += '<line x1="' + L + '" x2="' + (W - Rr) + '" y1="' + Y(k * step) + '" y2="' + Y(k * step) + '" stroke="#DCE5F4"/><text x="' + (L - 6) + '" y="' + (Y(k * step) + 4) + '" text-anchor="end" font-size="11.5" fill="' + INK2 + '">' + nf(k * step / 1000, 1) + 'k</text>';
    for (i = 0; i < 12; i++) {
      s += '<rect x="' + (L + i * cw + cw * 0.08) + '" y="' + Y(b0[i]) + '" width="' + cw * 0.4 + '" height="' + (hh * b0[i] / mx) + '" fill="' + COB + '" rx="3"/>';
      s += '<rect x="' + (L + i * cw + cw * 0.52) + '" y="' + Y(b1[i]) + '" width="' + cw * 0.4 + '" height="' + Math.max(1.5, hh * b1[i] / mx) + '" fill="' + SUN + '" stroke="' + SUNEDGE + '" stroke-width="1" rx="3"/>';
      s += '<text x="' + (L + i * cw + cw / 2) + '" y="' + (H - 14) + '" text-anchor="middle" font-size="11.5" fill="' + INK2 + '">' + names[i] + '</text>';
    }
    s += '<text x="' + L + '" y="12" font-size="11.5" fill="' + INK2 + '">MXN por mes (con IVA si aplica) · azul: sin solar · dorado: con solar</text>';
    return wrapSvg('0 0 ' + W + ' ' + H, s, 'Recibo mensual estimado sin sistema solar y con sistema solar');
  }
  /* HSP mensual: horizontal contra plano inclinado. */
  function hspChart(R) {
    var W = 640, H = 240, L = 40, Rr = 12, T = 22, B = 30, w = W - L - Rr, hh = H - T - B, s = '', i, a = R.site.months.map(function (m) { return m.ghi; }), b = R.site.months.map(function (m) { return m.hspTilt; });
    var mx = Math.ceil(Math.max.apply(null, a.concat(b)) + 0.5), Y = function (v) { return T + hh - v / mx * hh; }, cw = w / 12, names = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
    for (var k = 0; k <= mx; k++) s += '<line x1="' + L + '" x2="' + (W - Rr) + '" y1="' + Y(k) + '" y2="' + Y(k) + '" stroke="#DCE5F4"/><text x="' + (L - 6) + '" y="' + (Y(k) + 4) + '" text-anchor="end" font-size="11.5" fill="' + INK2 + '">' + k + '</text>';
    for (i = 0; i < 12; i++) s += '<text x="' + (L + i * cw + cw / 2) + '" y="' + (H - 10) + '" text-anchor="middle" font-size="11.5" fill="' + INK2 + '">' + names[i] + '</text>';
    s += '<polyline points="' + a.map(function (v, i) { return (L + i * cw + cw / 2) + ',' + Y(v); }).join(' ') + '" fill="none" stroke="' + NAVY + '" stroke-width="2.6" stroke-dasharray="6 4"/>';
    s += '<polyline points="' + b.map(function (v, i) { return (L + i * cw + cw / 2) + ',' + Y(v); }).join(' ') + '" fill="none" stroke="' + COB + '" stroke-width="3.5"/>';
    s += '<text x="' + L + '" y="12" font-size="11.5" fill="' + INK2 + '">HSP (h/día) · línea punteada: plano horizontal · azul: panel inclinado ' + R.site.tilt + '°</text>';
    return wrapSvg('0 0 ' + W + ' ' + H, s, 'Horas solares pico por mes en plano horizontal y con la inclinación elegida');
  }

  function product(kind) { // ilustraciones propias (no son fotos del producto)
    if (kind === 'panel') return '<svg viewBox="0 0 160 110" aria-hidden="true"><rect x="12" y="12" width="136" height="86" rx="5" fill="#14339A" stroke="#0A1850" stroke-width="3"/><path d="M12 41h136M12 70h136M46 12v86M80 12v86M114 12v86" stroke="#3F67E3" stroke-width="1.4"/><polygon points="88,28 64,62 80,62 74,84 98,50 82,50" fill="#D4AF37"/></svg>';
    if (kind === 'inverter') return '<svg viewBox="0 0 160 110" aria-hidden="true"><rect x="34" y="10" width="92" height="90" rx="10" fill="#F5F8FE" stroke="#14339A" stroke-width="4"/><rect x="48" y="24" width="64" height="26" rx="4" fill="#14339A"/><polygon points="84,28 70,46 80,46 77,52 92,34 83,34" fill="#D4AF37"/><circle cx="56" cy="72" r="5" fill="#1D41C4"/><circle cx="80" cy="72" r="5" fill="#D4AF37"/><circle cx="104" cy="72" r="5" fill="#14339A"/><path d="M50 90h60" stroke="#14339A" stroke-width="3"/></svg>';
    return '<svg viewBox="0 0 160 110" aria-hidden="true"><rect x="22" y="26" width="116" height="66" rx="7" fill="#14339A" stroke="#0A1850" stroke-width="3"/><rect x="40" y="16" width="20" height="10" fill="#0A1850"/><rect x="100" y="16" width="20" height="10" fill="#0A1850"/><rect x="34" y="40" width="92" height="38" rx="4" fill="#F5F8FE"/><rect x="38" y="44" width="52" height="30" rx="3" fill="#1D41C4"/><polygon points="108,46 98,62 106,62 103,74 116,56 108,56" fill="#D4AF37"/></svg>';
  }
  root.SolviaCharts = { barsH: barsH, cumLine: cumLine, layout: layout, diagram: diagram, product: product, hourly: hourly, monthly: monthly, bills: bills, hspChart: hspChart, esc: esc, nf: nf };
})(window);
