/* Construye la propuesta técnica y económica en PDF a partir del resultado de Solvia.compute(). */
(function (root) {
  'use strict';
  var P = root.SolviaPDF || (typeof require !== 'undefined' ? require('./pdf.js') : null);
  var CR = '#F5F8FE', CR2 = '#E3ECFB', OR = '#1D41C4', YE = '#D4AF37', BR = '#14339A', BR2 = '#4A5780', INK = '#0A1850', NIGHT = '#0A1850', SKY = '#B8CCF3', SUNL = '#B08A1A'; // paleta azul rey y oro, igual que el sitio
  var ST = { ok: ['COMPATIBLE', '#0F6B4F'], nv: ['NO VERIFICADO', '#4A5780'], warn: ['ADVERTENCIA', '#8A5A00'], fail: ['INCOMPATIBLE', '#C62828'] };
  var M = 40, PW = 595.28, PH = 841.89, CW = PW - 2 * M;
  function mxn(n) { return '$' + Number(n).toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' MXN'; }
  function mxn0(n) { return '$' + Math.round(n).toLocaleString('es-MX') + ' MXN'; }
  function nf(n, d) { return Number(n).toLocaleString('es-MX', { minimumFractionDigits: d, maximumFractionDigits: d }); }

  /* Degradado de azul a oro, hecho con franjas finas (el PDF propio no trae degradados). */
  var DAWN = [[0, 29, 65, 196], [.52, 108, 147, 232], [1, 212, 175, 55]];
  function dawnAt(u) {
    for (var i = 1; i < DAWN.length; i++) if (u <= DAWN[i][0]) {
      var a = DAWN[i - 1], b = DAWN[i], k = (u - a[0]) / (b[0] - a[0]);
      return '#' + [1, 2, 3].map(function (j) { var v = Math.round(a[j] + (b[j] - a[j]) * k); return (v < 16 ? '0' : '') + v.toString(16); }).join('');
    }
    return '#D4AF37';
  }
  function dawnBar(d, x, y, w, h) { var n = 48, sw = w / n; for (var i = 0; i < n; i++) d.rect(x + i * sw, y, sw + 0.6, h, { fill: dawnAt(i / (n - 1)) }); }
  function logo(d, cx, cy, r) {
    d.circle(cx, cy, r, { fill: '#D4AF37' });
    d.circle(cx, cy, r * .95, { fill: '#0A1850' });
    d.circle(cx + r * .08, cy - r * .08, r * .85, { fill: '#1D41C4' });
    d.circle(cx + r * .22, cy - r * .22, r * .56, { fill: '#4D74E8' });
    d.poly([[124, 34], [72, 118], [106, 118], [92, 186], [150, 98], [114, 98]].map(function (p) { return [cx + (p[0] - 110) / 100 * r, cy + (p[1] - 110) / 100 * r]; }), { fill: YE, stroke: NIGHT, lw: Math.max(0.8, r * 0.05) });
  }
  var META = null;
  function chrome(d, title, n) {
    d.page();
    d.rect(0, 0, PW, PH, { fill: CR });
    d.rect(0, 0, PW, 54, { fill: BR });
    dawnBar(d, 0, 54, PW, 4);
    logo(d, M + 14, 27, 16);
    d.text('Solvia', M + 38, 33, { size: 16, bold: true, color: CR });
    d.text(title, PW - M, 33, { size: 11, bold: true, color: YE, align: 'right' });
    d.line(M, PH - 38, PW - M, PH - 38, { color: BR, lw: 0.6 });
    d.text('Solvia · A01744281 · Estimación preliminar' + (META ? ' · Folio ' + META.folio + ' · Precios vigentes hasta el ' + META.vence : ''), M, PH - 24, { size: 7.5, color: BR2 });
    d.text('Página ' + n, PW - M, PH - 24, { size: 8, bold: true, color: BR, align: 'right' });
  }
  function h2(d, s, y) { d.text(s, M, y, { size: 15, bold: true, color: BR }); d.rect(M, y + 5, 36, 3, { fill: YE }); return y + 24; }
  function table(d, x, y, cols, rows, o) {
    o = o || {}; var fs = o.size || 8.5, rh = o.rh || 17, tw = cols.reduce(function (s, c) { return s + c.w; }, 0);
    function header(yy) {
      d.rect(x, yy, tw, rh, { fill: BR });
      var cx = x; cols.forEach(function (c) { d.text(c.h, c.a === 'r' ? cx + c.w - 5 : cx + 5, yy + rh - 5.5, { size: fs, bold: true, color: CR, align: c.a === 'r' ? 'right' : 'left' }); cx += c.w; });
      return yy + rh;
    }
    y = header(y);
    rows.forEach(function (r, i) {
      var lines = 1, cells = cols.map(function (c, j) { var t = String(r[j] == null ? '' : r[j]); var l = c.wrap ? d.wrap(t, c.w - 10, fs, false) : [t]; lines = Math.max(lines, l.length); return l; });
      var h = Math.max(rh, lines * (fs + 2.4) + 6);
      if (o.pg && y + h > PH - 56) y = header(o.pg());
      d.rect(x, y, tw, h, { fill: r.hot ? '#FBF4DC' : i % 2 ? CR2 : '#FFFFFF' });
      var cx2 = x; cols.forEach(function (c, j) {
        cells[j].forEach(function (ln, k) { d.text(ln, c.a === 'r' ? cx2 + c.w - 5 : cx2 + 5, y + 11.5 + k * (fs + 2.4), { size: fs, color: INK, bold: r.bold, align: c.a === 'r' ? 'right' : 'left', link: (c.link && r.links && r.links[j]) ? r.links[j] : undefined }); });
        cx2 += c.w;
      });
      y += h;
    });
    d.line(x, y, x + tw, y, { color: BR, lw: 0.8 });
    return y;
  }
  function badge(d, st, x, y) {
    var t = ST[st][0], w = P.width(t, 7, true) + 12;
    d.rrect(x, y - 9, w, 12.5, 6, { fill: ST[st][1] }); d.text(t, x + 6, y, { size: 7, bold: true, color: '#FFFFFF' }); return w;
  }
  function bars(d, x, y, w, items, unit, o) { // barras horizontales
    o = o || {}; var max = Math.max.apply(null, items.map(function (i) { return i.v; })) || 1, lw = o.lw || 130, bh = o.bh || 13, gap = o.gap || 7, bw = w - lw - 70;
    items.forEach(function (it, i) {
      var yy = y + i * (bh + gap);
      d.text(it.l.length > 26 ? it.l.slice(0, 25) + '…' : it.l, x, yy + bh - 3, { size: 8, color: INK });
      d.rect(x + lw, yy, Math.max(1.5, bw * it.v / max), bh, { fill: it.c || '#3F67E3' });
      d.text(nf(it.v, o.dec == null ? 2 : o.dec) + ' ' + unit, x + lw + Math.max(1.5, bw * it.v / max) + 5, yy + bh - 3, { size: 8, bold: true, color: BR });
    });
    return y + items.length * (bh + gap);
  }
  function cumChart(d, x, y, w, h, R) {
    var rows = R.cash.rows, N = rows.length, inv = R.budget.total, vals = [-inv].concat(rows.map(function (r) { return r.cum; }));
    var mn = Math.min.apply(null, vals), mx = Math.max.apply(null, vals), pad = (mx - mn) * 0.06; mn -= pad; mx += pad;
    var px = function (i) { return x + 38 + i / N * (w - 50); }, py = function (v) { return y + h - 18 - (v - mn) / (mx - mn) * (h - 30); };
    d.rect(x, y, w, h, { fill: '#FFFFFF', stroke: BR, lw: 0.6 });
    var step = niceStep((mx - mn) / 4);
    for (var t = Math.ceil(mn / step) * step; t <= mx; t += step) { d.line(x + 38, py(t), x + w - 12, py(t), { color: '#DCE5F4', lw: 0.4 }); d.text(nf(Math.abs(t) < 1 ? 0 : t / 1000, 0) + 'k', x + 34, py(t) + 3, { size: 7, color: BR2, align: 'right' }); }
    d.line(x + 38, py(0), x + w - 12, py(0), { color: BR, lw: 1, dash: '3 2' });
    d.poly(vals.map(function (v, i) { return [px(i), py(v)]; }), { stroke: OR, lw: 2.4, close: false });
    [0, 5, 10, 15, 20, 25].forEach(function (i) { if (i <= N) d.text(String(i), px(i), y + h - 5, { size: 7, color: BR2, align: 'center' }); });
    [10, 20].forEach(function (yr) { if (yr <= N) { d.circle(px(yr), py(vals[yr]), 3, { fill: BR }); d.text(nf(vals[yr] / 1000, 0) + 'k', px(yr), py(vals[yr]) - 7, { size: 7.5, bold: true, color: BR, align: 'center' }); } });
    (R.repl || []).forEach(function (r) { if (r.year <= N) d.circle(px(r.year), py(vals[r.year]), 4, { fill: '#FFFFFF', stroke: BR, lw: 1.4 }); });
    var pb = R.cash.payback; if (pb != null) { d.circle(px(pb), py(0), 4.5, { fill: YE, stroke: BR, lw: 1.2 }); d.text('Retorno: ' + nf(pb, 1) + ' años', px(pb) + 8, py(0) + 14, { size: 8, bold: true, color: BR }); }
    d.text('MXN acumulados (ahorro menos inversión, mantenimiento y reemplazos) · eje horizontal: años', x + 42, y + 12, { size: 7.5, color: BR2 });
    if ((R.repl || []).length) { d.circle(x + w - 120, y + 10, 3.5, { fill: '#FFFFFF', stroke: BR, lw: 1.2 }); d.text('reemplazo de equipo', x + w - 112, y + 13, { size: 7, color: BR2 }); }
  }
  function hourChart(d, x, y, w, h, load, pv, unit) { // barras de carga (azul claro), parte cubierta por el sol (dorado) y línea de producción (azul marino)
    var mx = Math.max.apply(null, load.concat(pv)) * 1.12 || 1, step = niceStep(mx / 4); mx = Math.ceil(mx / step) * step;
    var X = function (i) { return x + 34 + i / 24 * (w - 44); }, Y = function (v) { return y + h - 20 - v / mx * (h - 32); }, bw = (w - 44) / 24 * 0.78;
    d.rect(x, y, w, h, { fill: '#FFFFFF', stroke: BR, lw: 0.6 });
    for (var k = 0; k * step <= mx + 1e-9; k++) { d.line(x + 34, Y(k * step), x + w - 10, Y(k * step), { color: '#DCE5F4', lw: 0.4 }); d.text(nf(k * step, step < 1 ? 1 : 0), x + 30, Y(k * step) + 3, { size: 7, color: BR2, align: 'right' }); }
    for (var i = 0; i < 24; i++) {
      var dd = Math.min(load[i], pv[i]), bx = X(i) + ((w - 44) / 24 - bw) / 2;
      if (load[i] > 0) d.rect(bx, Y(load[i]), bw, Y(0) - Y(load[i]), { fill: SKY });
      if (dd > 0) d.rect(bx, Y(dd), bw, Y(0) - Y(dd), { fill: YE });
      if (i % 3 === 0) d.text(i + ' h', X(i) + (w - 44) / 48, y + h - 7, { size: 7, color: BR2, align: 'center' });
    }
    d.poly(pv.map(function (v, i) { return [X(i) + (w - 44) / 48, Y(v)]; }), { stroke: BR, lw: 2, close: false });
    d.text(unit || 'kW promedio en cada hora', x + 38, y + 11, { size: 7.5, color: BR2 });
  }
  function niceStep(r) { var p = Math.pow(10, Math.floor(Math.log10(r || 1))), m = r / p; return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * p; }

  function build(R, cat, meta) {
    META = meta;
    var d = new P.Doc(), inp = R.inp, today = meta.fecha, n = 0, y;
    var MESES = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
    var MESES_L = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
    var TAR = root.SOLVIA_TARIFFS || (typeof globalThis !== 'undefined' ? globalThis.SOLVIA_TARIFFS : null) || { lista: {} };
    var tarName = inp.tarifaId === 'plana' ? 'Tarifa plana' : inp.tarifaId === 'DAC' ? 'DAC (alto consumo)' : ((TAR.lista[inp.tarifaId] || {}).nombre || 'Tarifa ' + inp.tarifaId);
    d.title = 'Propuesta solar Solvia · ' + meta.cliente + ' · ' + meta.folio;
    var MODE = { red: 'Interconectado a la red (CFE)', aislado: 'Aislado (off-grid)', hibrido: 'Híbrido (red + baterías)' };
    var bat = R.battery ? cat.batteries.filter(function (b) { return b.id === inp.batteryId; })[0] : null;
    var cur = '';
    function page(title) { cur = title; chrome(d, title, ++n); return 84; }
    function more() { return page(cur + ' (continuación)'); }
    function need(yy, h) { return yy + h > PH - 56 ? more() : yy; }
    function bullets(list, yy, size) { list.forEach(function (t) { yy = need(yy, 24); d.circle(M + 4, yy - 3, 2, { fill: OR }); yy = d.para(t, M + 14, yy, CW - 14, { size: size || 9, color: INK }) + 4; }); return yy; }
    function kvs(list, yy, lw) { list.forEach(function (r) { yy = need(yy, 24); d.text(r[0], M, yy, { size: 9, bold: true, color: BR2 }); yy = d.para(r[1], M + (lw || 150), yy, CW - (lw || 150), { size: 9.5, color: INK }) + 5; }); return yy; }
    function tiles(yy, items) { // fila de cifras
      var w = CW / items.length; d.rrect(M, yy, CW, 58, 10, { fill: CR2 });
      items.forEach(function (s, i) { d.text(String(s[0]).toUpperCase(), M + 14 + i * w, yy + 20, { size: 7.5, bold: true, color: BR2 }); d.text(s[1], M + 14 + i * w, yy + 42, { size: 13.5, bold: true, color: BR }); });
      return yy + 74;
    }

    /* Portada */
    d.page(); n++;
    d.rect(0, 0, PW, PH, { fill: NIGHT });
    for (var gx = 0; gx <= PW; gx += 60) d.line(gx, 0, gx, PH, { color: '#0F2A80', lw: 0.6 });
    for (var gy = 0; gy <= PH; gy += 60) d.line(0, gy, PW, gy, { color: '#0F2A80', lw: 0.6 });
    dawnBar(d, 0, 0, PW, 10); dawnBar(d, 0, PH - 10, PW, 10);
    logo(d, 150, 190, 70);
    d.text('Solvia', 240, 185, { size: 40, bold: true, color: CR });
    d.text('De tu recibo de luz a una propuesta solar clara', 240, 208, { size: 11, color: CR2 });
    d.text('PROPUESTA TÉCNICA Y ECONÓMICA', 50, 300, { size: 11, bold: true, color: YE });
    d.text('Sistema fotovoltaico', 50, 338, { size: 34, bold: true, color: CR });
    d.text(nf(R.layout.kWp, 2) + ' kWp · ' + MODE[inp.mode], 50, 366, { size: 15, color: CR2 });
    d.rrect(50, 392, CW, 196, 14, { fill: CR });
    var clip = function (t, n) { t = String(t || ''); return t.length > n ? t.slice(0, n - 1) + '…' : t; }, contacto = [meta.correo, meta.telefono].filter(Boolean).join(' · ');
    var kv = [['Folio', meta.folio], ['Fecha', today], ['Vigencia', 'Precios vigentes hasta el ' + meta.vence + ' (' + meta.vigenciaDias + ' días)'], ['Cliente', clip(meta.cliente, 58)]].concat(meta.tipo ? [['Inmueble', clip(meta.tipo, 58)]] : []).concat([['Ubicación', clip(meta.ubicacion, 58)]]).concat(meta.direccion ? [['Domicilio', clip(meta.direccion, 58)]] : []).concat(contacto ? [['Contacto', clip(contacto, 58)]] : []).concat([['Consumo', nf(R.loads.dailyKwh, 2) + ' kWh/día · ' + nf(R.loads.annualKwh, 0) + ' kWh/año']]);
    var kp = kv.length > 7 ? 19 : 25, ky0 = kv.length > 7 ? 414 : 418;
    kv.forEach(function (r, i) { d.text(r[0].toUpperCase(), 70, ky0 + i * kp, { size: 8, bold: true, color: BR2 }); d.text(r[1], 160, ky0 + i * kp, { size: r[0] === 'Folio' ? 12 : 10.5, bold: true, color: INK }); });
    var st = [['Inversión estimada', mxn0(R.budget.total)], ['Ahorro año 1', mxn0(R.use.savings)], ['Retorno', R.cash.payback == null ? '> 25 años' : nf(R.cash.payback, 1) + ' años'],
      ['VPN a 25 años', mxn0(R.cash.npv)], ['TIR', R.cash.irr == null ? 'No definida' : nf(R.cash.irr * 100, 1) + ' %'], ['Costo nivelado', '$' + nf(R.cash.lcoe, 2) + ' MXN/kWh']];
    st.forEach(function (s, i) { var x = 50 + (i % 3) * (CW / 3), yy = 636 + Math.floor(i / 3) * 62; d.text(s[0].toUpperCase(), x, yy, { size: 8, bold: true, color: YE }); d.text(s[1], x, yy + 23, { size: 15, bold: true, color: CR }); });
    d.text('Proyecto final TE1020 · Análisis de Circuitos Eléctricos · Matrícula A01744281', 50, 786, { size: 9, color: CR2 });
    d.text('Estimación preliminar. Los precios son de consulta y pueden cambiar. No sustituye un proyecto ejecutivo.', 50, 800, { size: 8, color: CR2 });

    /* 1. Consumo */
    y = page('Consumo del cliente'); y = h2(d, '1. Consumo eléctrico', 90);
    y = table(d, M, y, [{ h: 'Equipo', w: 170 }, { h: 'Cant.', w: 36, a: 'r' }, { h: 'Potencia (W)', w: 68, a: 'r' }, { h: 'Horas/día', w: 56, a: 'r' }, { h: 'Inicio', w: 44, a: 'r' }, { h: 'kWh/día', w: 70, a: 'r' }, { h: '% total', w: 71, a: 'r' }],
      R.loads.rows.map(function (r) { return [r.name, nf(r.qty, 0), nf(r.w, 0), nf(r.h, 1), r.start == null || r.start === '' ? '24 h' : r.start + ':00', nf(r.dailyKwh, 3), nf(r.share * 100, 1) + ' %']; }), { pg: more });
    y = need(y + 10, 80);
    y = tiles(y, [['Diario', nf(R.loads.dailyKwh, 2) + ' kWh'], ['Mensual (30 d)', nf(R.loads.monthlyKwh, 1) + ' kWh'], ['Anual (365 d)', nf(R.loads.annualKwh, 0) + ' kWh'], ['Potencia conectada', nf(R.loads.connectedW / 1000, 2) + ' kW']]);
    y = need(y, 190); d.text('Perfil de carga de 24 horas (kW promedio en cada hora)', M, y, { size: 10, bold: true, color: BR }); y += 8;
    hourChart(d, M, y, CW, 150, R.loads.hourly, R.loads.hourly.map(function () { return 0; }), 'kW promedio en cada hora (azul: carga)'); y += 166;
    y = need(y, 100); d.text('Consumo diario por equipo (kWh/día)', M, y, { size: 10, bold: true, color: BR }); y += 12;
    y = bars(d, M, y, CW, R.loads.rows.map(function (r) { return { l: r.name, v: r.dailyKwh }; }), 'kWh', { dec: 2, lw: 160 });
    y = need(y + 8, 40); d.para('Energía = cantidad × potencia × horas de uso. 1 kWh = 1,000 W durante 1 hora. Cada equipo se coloca en las horas del día en que funciona; si no tiene hora de inicio, su consumo se reparte parejo en las 24 horas.', M, y, CW, { size: 8.5, color: BR2 });

    /* 2. Sol y dimensionamiento */
    y = page('Sol y dimensionamiento'); y = h2(d, '2. Recurso solar y dimensionamiento', 90);
    y = kvs([
      ['Sitio', meta.ubicacion + ' · latitud ' + nf(inp.lat, 2) + ' °N'],
      ['Orientación e inclinación', 'Azimut ' + nf(inp.az, 0) + ' ° (0 ° = sur) · inclinación ' + nf(inp.tilt, 0) + ' °'],
      ['HSP, plano horizontal', nf(R.site.hspGhi, 2) + ' h/día en promedio anual (' + (R.site.source === 'modelo' ? 'modelo solar con latitud y día del año' : 'datos del usuario por mes') + ')'],
      ['HSP en el panel', nf(R.site.hspTilt, 2) + ' h/día con la inclinación y orientación elegidas'],
      ['Factor de desempeño (PR)', nf(inp.pr, 2) + ' (temperatura, cableado, inversor y suciedad)'],
      ['Potencia FV requerida', nf(R.sizing.kWhDayTarget, 2) + ' ÷ (' + nf(R.sizing.hspUsed, 2) + ' × ' + nf(inp.pr, 2) + ') = ' + nf(R.sizing.kWpReq, 3) + ' kWp'],
      ['Paneles mínimos', 'ceil(' + nf(R.sizing.kWpReq * 1000, 0) + ' W ÷ ' + R.panel.w + ' W) = ' + R.sizing.nMin],
      ['Paneles del diseño', R.layout.nPanels + (R.layout.nPanels !== R.layout.nMin ? ' (ajustado a strings iguales)' : '') + ' → ' + nf(R.layout.kWp, 2) + ' kWp'],
      ['Arreglo', R.layout.ns + ' paneles en serie × ' + R.layout.strings + ' string(s)' + (R.layout.nInverters > 1 ? ' en ' + R.layout.nInverters + ' inversores' : '')],
      ['Producción estimada', nf(R.prod.dayKwh, 2) + ' kWh/día · ' + nf(R.prod.monthKwh, 0) + ' kWh/mes · ' + nf(R.prod.yearKwh, 0) + ' kWh/año']], y);
    y = need(y + 6, 120); d.text('Horas solares pico por mes (h/día)', M, y, { size: 10, bold: true, color: BR }); y += 10;
    var ms = R.site.months, hx = M, cw12 = CW / 12;
    d.rect(M, y, CW, 17, { fill: BR }); d.rect(M, y + 17, CW, 17, { fill: '#FFFFFF' }); d.rect(M, y + 34, CW, 17, { fill: CR2 });
    ms.forEach(function (m, i) { var cx = hx + i * cw12 + cw12 / 2; d.text(MESES[i], cx, y + 12, { size: 8, bold: true, color: CR, align: 'center' }); d.text(nf(m.ghi, 2), cx, y + 29, { size: 8, color: INK, align: 'center' }); d.text(nf(m.hspTilt, 2), cx, y + 46, { size: 8, bold: true, color: BR, align: 'center' }); });
    y += 56; y = d.para('Fila 1: plano horizontal · Fila 2: plano del panel (inclinación ' + nf(inp.tilt, 0) + ' °, azimut ' + nf(inp.az, 0) + ' °). El modelo calcula la declinación solar (Cooper) y el ángulo de puesta de sol con la latitud del estado y el día típico de cada mes; con eso obtiene la irradiación en un día despejado, la reduce por claridad del cielo y la reparte hora por hora; después la transpone al plano inclinado.', M, y + 4, CW, { size: 7.5, color: BR2 }) + 10;
    y = need(y, 110); y += 4; d.text('Arreglo de paneles', M, y, { size: 10, bold: true, color: BR }); y += 10;
    var pw = Math.min(46, (CW - 100) / Math.min(R.layout.ns, 12)), ph = pw * 0.62, rowY = y, nShow = Math.min(R.layout.strings, 4);
    for (var s = 0; s < nShow; s++) {
      var yy = rowY + s * (ph + 18), cnt = Math.min(R.layout.ns, 12);
      d.text('String ' + (s + 1), M, yy + ph / 2 + 3, { size: 8, bold: true, color: BR });
      for (var k = 0; k < R.layout.ns && k < 12; k++) {
        d.rect(M + 55 + k * (pw + 3), yy, pw, ph, { fill: BR, stroke: OR, lw: 0.8 });
        d.line(M + 55 + k * (pw + 3), yy + ph / 2, M + 55 + k * (pw + 3) + pw, yy + ph / 2, { color: OR, lw: 0.5 });
        d.line(M + 55 + k * (pw + 3) + pw / 2, yy, M + 55 + k * (pw + 3) + pw / 2, yy + ph, { color: OR, lw: 0.5 });
      }
      d.text(R.layout.ns + ' en serie' + (R.layout.ns > 12 ? ' (se muestran 12)' : ''), M + 60 + cnt * (pw + 3), yy + ph / 2 + 3, { size: 8, color: BR2 });
    }
    y = rowY + nShow * (ph + 18);
    if (R.layout.strings > nShow) { d.text('… y ' + (R.layout.strings - nShow) + ' string(s) más', M + 55, y, { size: 8, color: BR2 }); y += 14; }
    if (R.layout.opt && R.layout.opt.best !== undefined) {
      var o = R.layout.opt; y = need(y + 8, 40);
      y = d.para('Límites de serie con este inversor: mínimo ' + o.nsMin + ' y máximo ' + o.nsMax + ' paneles. Voc en frío (' + inp.tMin + ' °C) por panel = ' + nf(o.vocCold, 1) + ' V; Vmp en calor (' + inp.tHot + ' °C) por panel = ' + nf(o.vmpHot, 1) + ' V.', M, y, CW, { size: 8.5, color: BR2 }) + 6;
    }

    /* 3. Componentes y compatibilidad */
    y = page('Componentes y compatibilidad'); y = h2(d, '3. Componentes seleccionados', 90);
    var comp = [['Panel', R.panel.marca + ' ' + R.panel.modelo, R.layout.nPanels, R.panel], ['Inversor', R.inverter.marca + ' ' + R.inverter.modelo, R.layout.nInverters, R.inverter]];
    if (bat) comp.push(['Batería', bat.marca + ' ' + bat.modelo, R.battery.n, bat]);
    comp.forEach(function (c) {
      var it = c[3]; d.rrect(M, y, CW, 50, 8, { fill: '#FFFFFF', stroke: BR, lw: 0.6 });
      var pr = mxn(it.precio) + ' c/u', src = it.proveedor + ' · consultado ' + it.consulta + (it.verificado === 'no' ? ' · NO VERIFICADO' : ''), qty = 'x ' + c[2];
      var right = Math.max(P.width(pr, 9, true), P.width(src, 7.5, false)), room = CW - 12 - 12 - right - 18 - P.width(qty, 12, true) - 10, nsz = 11;
      while (nsz > 8 && P.width(c[1], nsz, true) > room) nsz -= 0.5;          // el nombre se ajusta para no chocar con la cantidad ni con el precio
      d.text(c[0].toUpperCase(), M + 12, y + 17, { size: 7.5, bold: true, color: BR2 }); var nw = d.text(c[1], M + 12, y + 33, { size: nsz, bold: true, color: BR });
      d.text(qty, M + 12 + nw + 10, y + 33, { size: 12, bold: true, color: OR });                    // la cantidad va justo después del nombre
      d.text(pr, PW - M - 12, y + 20, { size: 9, bold: true, color: INK, align: 'right' });
      d.text(src, PW - M - 12, y + 34, { size: 7.5, color: BR2, align: 'right' });
      y += 58;
    });
    y += 4; y = h2(d, 'Verificación de compatibilidad eléctrica', y + 6);
    d.text('Resultado global:', M, y, { size: 10, bold: true, color: BR }); badge(d, R.compat.status, M + 90, y); y += 18;
    R.compat.items.forEach(function (it) { y = need(y, 30); badge(d, it.s, M, y); y = d.para(it.t, M + 92, y, CW - 92, { size: 8.5, color: INK }) + 6; });
    y = need(y + 4, 70);
    y = d.para('Relación DC/AC = ' + nf(R.compat.ratio, 2) + ' · pérdida anual por límite de corriente del MPPT = ' + nf(R.clip.loss * 100, 2) + ' %. Si la corriente del panel (Imp) supera la entrada del inversor, el MPPT sube un poco el voltaje y el panel produce menos corriente; no se daña, solo recorta. Solvia lo acepta cuando la corriente de cortocircuito (Isc) está dentro del límite del equipo y la pérdida anual es menor a 3 %.', M, y, CW, { size: 8.5, color: BR2 }) + 8;
    if (bat) {
      y = need(y, 90); d.text('Sistema de baterías', M, y, { size: 10, bold: true, color: BR }); y += 14;
      y = kvs([['Capacidad total', nf(R.battery.totalNominalKwh, 2) + ' kWh nominales · ' + nf(R.battery.totalUsableKwh, 2) + ' kWh útiles (DoD ' + bat.dod + ' %)'],
        ['Carga respaldada', inp.backupPct + ' % del consumo (promedio ' + nf(R.battery.avgKw * 1000, 0) + ' W, pico ' + nf(R.battery.peakBackupW / 1000, 2) + ' kW)'],
        ['Autonomía', 'Meta ' + inp.autonomyH + ' h · lograda ' + nf(R.battery.autonomyH, 1) + ' h'], ['Conexión', R.battery.conexion]], y, 110);
    }

    /* 4. Producción contra carga */
    y = page('Producción y carga'); y = h2(d, '4. Producción contra carga, hora por hora', 90);
    var mSel = Math.max(0, Math.min(11, +inp.monthSel || 5)), hm = R.sim.months[mSel].hourly;
    d.text('Día típico de ' + MESES_L[mSel] + ' (azul claro: carga · dorado: carga cubierta por el sol · línea azul oscuro: producción)', M, y, { size: 9, bold: true, color: BR }); y += 8;
    hourChart(d, M, y, CW, 170, hm.load, hm.pv, 'kW promedio en cada hora'); y += 186;
    var yr = R.sim.year;
    y = kvs([
      ['Producción FV al año', nf(R.prod.yearKwh, 0) + ' kWh (' + nf(R.prod.yearKwh / 12, 0) + ' kWh/mes en promedio)'],
      ['Consumo directo del sol', nf(R.use.direct, 0) + ' kWh/año (' + nf(R.use.selfConsumption * 100, 0) + ' % de lo que produce se usa en el momento)'],
      ['Desde baterías', nf(R.use.batUsed || 0, 0) + ' kWh/año'],
      ['Excedentes a la red', nf(R.use.exported, 0) + ' kWh/año' + (R.use.credited ? ' (' + nf(R.use.credited, 0) + ' kWh compensados en el recibo)' : '')],
      ['Compra a la red', nf(R.use.imported, 0) + ' kWh/año'],
      ['Cubre del consumo', nf(R.use.covered * 100, 0) + ' %']], y);
    y = need(y + 6, 150); d.text('Producción y consumo mensual (kWh)', M, y, { size: 10, bold: true, color: BR }); y += 10;
    var mw = CW / 12, mh = 110, mmax = Math.max.apply(null, R.prod.monthly.concat(R.sim.months.map(function (m) { return m.load; }))) * 1.1;
    d.rect(M, y, CW, mh + 24, { fill: '#FFFFFF', stroke: BR, lw: 0.6 });
    R.prod.monthly.forEach(function (v, i) { var bh = v / mmax * mh, x0 = M + i * mw + mw * 0.2; d.rect(x0, y + mh - bh + 6, mw * 0.6, bh, { fill: YE }); d.text(MESES[i], M + i * mw + mw / 2, y + mh + 18, { size: 7.5, color: BR2, align: 'center' }); });
    d.poly(R.sim.months.map(function (m, i) { return [M + i * mw + mw / 2, y + mh + 6 - m.load / mmax * mh]; }), { stroke: BR, lw: 1.8, close: false });
    y += mh + 36; d.text('Barras doradas: producción · línea azul oscuro: consumo', M, y, { size: 7.5, color: BR2 });

    /* 5. Cables y protecciones */
    y = page('Configuración eléctrica, cables y protecciones'); y = h2(d, '5. Diagrama de conexión', 90);
    var by = y + 14, bx = [M, M + 140, M + 280, M + 405];
    function box(x, yy, w, h, t1, t2, fill, col) { d.rrect(x, yy, w, h, 8, { fill: fill, stroke: BR, lw: 1 }); d.text(t1, x + w / 2, yy + 20, { size: 9.5, bold: true, color: col, align: 'center' }); (t2 || []).forEach(function (t, i) { d.text(t, x + w / 2, yy + 34 + i * 11, { size: 7.5, color: col, align: 'center' }); }); }
    function arrow(x1, y1, x2, y2) { d.line(x1, y1, x2, y2, { color: OR, lw: 2 }); var dir = x2 > x1 ? -1 : 1; d.poly([[x2, y2], [x2 + dir * 7, y2 - 4], [x2 + dir * 7, y2 + 4]], { fill: OR }); }
    box(bx[0], by, 110, 70, 'Arreglo FV', [R.layout.strings + ' string(s) × ' + R.layout.ns, nf(R.layout.kWp, 2) + ' kWp (DC)'], BR, CR);
    box(bx[1], by, 110, 70, 'Inversor' + (R.layout.nInverters > 1 ? ' ×' + R.layout.nInverters : ''), [R.inverter.marca, R.inverter.modelo, nf(R.compat.acKw, 1) + ' kW (AC)'], '#FFFFFF', BR);
    arrow(bx[0] + 110, by + 35, bx[1], by + 35);
    if (inp.mode !== 'aislado') { box(bx[2], by, 105, 70, 'Tablero AC', ['Interruptor AC', 'Protección sobretensión'], CR2, BR); arrow(bx[1] + 110, by + 35, bx[2], by + 35); box(bx[3], by, 110, 70, 'Medidor bidireccional', ['Red CFE'], YE, INK); arrow(bx[2] + 105, by + 35, bx[3], by + 35); }
    else { box(bx[2], by, 130, 70, 'Cargas de la instalación', ['Tablero de cargas'], CR2, BR); arrow(bx[1] + 110, by + 35, bx[2], by + 35); }
    if (R.battery) { box(bx[1], by + 100, 110, 56, 'Banco de baterías', [R.battery.n + ' módulo(s)', nf(R.battery.totalNominalKwh, 1) + ' kWh'], BR, CR); d.line(bx[1] + 55, by + 70, bx[1] + 55, by + 100, { color: OR, lw: 2 }); }
    y = by + (R.battery ? 176 : 92);
    y = h2(d, 'Caída de tensión y calibre del cable', y);
    var W = R.wiring || { dc: null, ac: null, items: [], notes: [], protections: [] }, W0 = W.dc || W.ac, rho = W0 && W0.pick && W0.pick.cable ? W0.pick.cable.vd.R * W0.pick.cable.mm2 / (2 * W0.L) : 0.0217;
    y = d.para('Ley de Ohm: caída de tensión ΔV = I × R, con R = ρ × 2L ÷ A (ida y vuelta, L = distancia en un sentido, A = área del conductor). El calibre se elige como el más grueso entre el que aguanta la corriente (ampacidad con factores de seguridad y de temperatura) y el que mantiene la caída por debajo del límite. ρ del cobre = ' + nf(rho, 4) + ' Ω·mm²/m (resistividad a 75 °C); la temperatura de trabajo del cable en el techo es de ' + (inp.wire && inp.wire.tAmb != null ? inp.wire.tAmb : 70) + ' °C.', M, y, CW, { size: 8.5, color: BR2 }) + 8;
    [['Paneles → inversor (CC)', W.dc], ['Inversor → tablero (CA)', W.ac]].forEach(function (t) {
      var w = t[1]; if (!w || !w.pick || !w.pick.cable) return; y = need(y, 70);
      d.text(t[0], M, y, { size: 9.5, bold: true, color: BR }); y += 12;
      var c = w.pick.cable;
      y = d.para('I = ' + nf(w.I, 2) + ' A · distancia ' + nf(w.L, 0) + ' m por conductor · R = ρ × 2L ÷ A = ' + nf(c.vd.R, 4) + ' Ω · ΔV = I × R = ' + nf(c.vd.dv, 2) + ' V = ' + nf(c.vd.pct, 2) + ' % de ' + nf(w.V, 0) + ' V (límite ' + nf(w.maxPct, 1) + ' %). ' + w.pick.why.charAt(0).toUpperCase() + w.pick.why.slice(1) + (w.pick.ok ? '. Se usa ' : '. ATENCIÓN, este tramo no cumple: cambia la distancia o el límite. Referencia con ') + c.awg + ' AWG (' + nf(c.mm2, 2) + ' mm²), con ampacidad corregida de ' + nf(c.ampDerated, 1) + ' A para una corriente de diseño de ' + nf(w.Iamp, 1) + ' A. Pérdida a plena carga: ' + nf(c.vd.loss, 0) + ' W.', M + 10, y, CW - 10, { size: 8.5, color: INK }) + 6;
    });
    y = need(y + 4, 40); d.text('Protecciones recomendadas', M, y, { size: 10, bold: true, color: BR }); y += 10;
    y = table(d, M, y, [{ h: 'Protección', w: 170, wrap: true }, { h: 'Valor', w: 130, wrap: true }, { h: 'Por qué', w: 215, wrap: true }], W.protections.map(function (p) { return [p.k, p.v, p.note]; }), { size: 8, pg: more });
    y = need(y + 8, 40);
    y = d.para('Esquema de interconexión: ' + R.interconnection + ' Las ampacidades usan la tabla de conductores de cobre a 90 °C con factor por temperatura. Es una guía de diseño: la instalación debe cumplir la NOM-001-SEDE vigente y ser revisada por una persona instaladora calificada.', M, y, CW, { size: 8.5, color: BR2 });

    /* 6. Presupuesto */
    y = page('Presupuesto'); y = h2(d, '6. Presupuesto desglosado', 90);
    var rows = R.budget.items.map(function (i) { var r = [i.k + ': ' + i.desc, String(i.qty), mxn(i.unit), mxn(i.total), i.verified ? (i.src + ' · ' + i.date) : 'Supuesto editable']; r.links = []; return r; });
    y = table(d, M, y, [{ h: 'Concepto', w: 190, wrap: true }, { h: 'Cant.', w: 34, a: 'r' }, { h: 'P. unitario', w: 82, a: 'r' }, { h: 'Subtotal', w: 90, a: 'r' }, { h: 'Fuente / fecha', w: 119, wrap: true }], rows, { size: 8, pg: more });
    y = need(y + 10, 76); d.rrect(M, y, CW, 56, 10, { fill: BR });
    d.text('EQUIPOS (precios de tienda)', M + 14, y + 20, { size: 8, bold: true, color: YE }); d.text(mxn(R.budget.equipment), M + 14, y + 40, { size: 13, bold: true, color: CR });
    d.text('INVERSIÓN TOTAL ESTIMADA', M + 260, y + 20, { size: 8, bold: true, color: YE }); d.text(mxn(R.budget.total), M + 260, y + 40, { size: 15, bold: true, color: CR });
    y += 74;
    y = d.para('Vigencia: los precios de esta propuesta son válidos durante ' + meta.vigenciaDias + ' días, hasta el ' + meta.vence + ' (folio ' + meta.folio + '). Pasado ese plazo hay que actualizar la consulta. Los precios de equipos fueron consultados en Syscom (paneles) y PGI Energy (inversores y baterías, ' + cat.fecha + ') y pueden cambiar sin previo aviso. Los precios de los paneles son por pieza y no incluyen IVA (tarima sin IVA ÷ módulos por tarima); en inversores y baterías la tienda no especifica el IVA. Las filas marcadas como "Supuesto editable" (estructura, cableado, mano de obra y trámite) son valores de ejemplo del proyecto, no precios de proveedor.', M, y, CW, { size: 8.5, color: BR2 });

    /* 7. Recibo de CFE */
    y = page('Recibo de CFE'); y = h2(d, '7. Recibo con tarifa escalonada, sin solar y con solar', 90);
    var B0 = R.bills.base, B1 = R.bills.withSolar;
    y = d.para(tarName + (inp.tarifaId === 'plana' || inp.tarifaId === 'DAC' ? '' : ': los primeros kWh del mes cuestan menos y los de más consumo cuestan más. Con paneles se dejan de pagar primero los kWh más caros.') + (B0.dac ? ' Sin solar el consumo promedio (' + nf(B0.avgKwh, 0) + ' kWh/mes) cae en DAC' + (B1.dac ? ' y con solar también.' : '; con solar baja y sale de DAC.') : '') + ' Montos ' + (inp.iva === false || inp.tarifaId === 'plana' ? 'sin IVA' : 'con IVA (16 %)') + '. Precios por kWh de referencia, editables en el cotizador.', M, y, CW, { size: 8.8, color: INK }) + 10;
    y = table(d, M, y, [{ h: 'Mes', w: 60 }, { h: 'kWh sin solar', w: 86, a: 'r' }, { h: 'Recibo sin solar', w: 100, a: 'r' }, { h: 'kWh con solar', w: 100, a: 'r' }, { h: 'Recibo con solar', w: 90, a: 'r' }, { h: 'Ahorro', w: 79, a: 'r' }],
      B0.bills.map(function (b, i) { var w = B1.bills[i]; return [MESES_L[i].charAt(0).toUpperCase() + MESES_L[i].slice(1), nf(b.kwh, 0), mxn0(b.total).replace(' MXN', ''), nf(w.kwh, 0), mxn0(w.total).replace(' MXN', ''), mxn0(b.total - w.total).replace(' MXN', '')]; }).concat([Object.assign(['Año', nf(B0.bills.reduce(function (a, b) { return a + b.kwh; }, 0), 0), mxn0(R.bills.baseTotal).replace(' MXN', ''), nf(B1.bills.reduce(function (a, b) { return a + b.kwh; }, 0), 0), mxn0(R.bills.withTotal).replace(' MXN', ''), mxn0(R.bills.savings).replace(' MXN', '')], { bold: true, hot: true })]), { size: 8.5, pg: more });
    y = need(y + 12, 120); d.text('Desglose por bloques de ' + MESES_L[mSel], M, y, { size: 10, bold: true, color: BR }); y += 12;
    var tn = { b: 'Básico', i: 'Intermedio', a: 'Intermedio alto', e: 'Excedente' };
    [['Sin solar', B0.bills[mSel]], ['Con solar', B1.bills[mSel]]].forEach(function (pair) {
      var b = pair[1], det = b.det ? b.det.filter(function (x) { return x.kwh > 0; }) : [];
      y = need(y, 30 + det.length * 12); d.text(pair[0] + ': ' + nf(b.kwh, 0) + ' kWh facturables · total ' + mxn(b.total), M, y, { size: 9, bold: true, color: BR2 }); y += 12;
      if (!b.det) { d.text(b.tipo === 'DAC' ? 'Tarifa DAC: precio único por kWh más cargo fijo' : 'Tarifa plana: un solo precio por kWh', M + 10, y, { size: 8.5, color: INK }); y += 12; }
      det.forEach(function (x) { d.text(tn[x.t] + ': ' + nf(x.kwh, 1) + ' kWh × ' + mxn(x.p) + ' = ' + mxn(x.cost), M + 10, y, { size: 8.5, color: INK }); y += 12; });
      y += 4;
    });

    /* 8. Análisis financiero */
    y = page('Análisis financiero'); y = h2(d, '8. Valor presente, retorno y costo de la energía (25 años)', 90);
    y = tiles(y, [['VPN', mxn0(R.cash.npv)], ['TIR', R.cash.irr == null ? '—' : nf(R.cash.irr * 100, 1) + ' %'], ['Retorno simple', R.cash.payback == null ? '> 25 años' : nf(R.cash.payback, 1) + ' años'], ['Costo nivelado', '$' + nf(R.cash.lcoe, 2) + '/kWh']]);
    y = d.para('El VPN suma los ahorros de 25 años traídos a hoy con una tasa de descuento de ' + nf(inp.desc, 1) + ' % y resta la inversión; si es positivo, el sistema rinde más que esa tasa. La TIR es la tasa con la que el VPN sería cero. El costo nivelado (LCOE) es el costo total en valor presente (' + mxn0(R.cash.pvCost) + ') dividido entre la energía total en valor presente (' + nf(R.cash.pvEnergy, 0) + ' kWh): es lo que cuesta cada kWh solar y se compara con lo que se paga a CFE.', M, y, CW, { size: 8.8, color: INK }) + 10;
    y = need(y, 210); cumChart(d, M, y, CW, 190, R); y += 206;
    y = table(d, M, y, [{ h: 'Horizonte', w: 100 }, { h: 'Ahorro acumulado', w: 140, a: 'r' }, { h: 'Inversión', w: 140, a: 'r' }, { h: 'Balance neto', w: 135, a: 'r' }],
      [10, 15, 20, 25].map(function (yr2) { var cum = R.cumAt(yr2) + R.budget.total; return [yr2 + ' años', mxn0(cum), mxn0(R.budget.total), mxn0(R.cumAt(yr2))]; }), { pg: more });
    y = need(y + 12, 80);
    var rp = (R.repl || []).map(function (r) { return r.what + ' en el año ' + r.year + ': ' + mxn0(r.cost); });
    y = d.para('Supuestos: degradación del panel ' + nf(inp.degr, 1) + ' % anual · aumento de la tarifa ' + nf(inp.esc, 1) + ' % anual · tasa de descuento ' + nf(inp.desc, 1) + ' % · operación y mantenimiento ' + nf(inp.om, 1) + ' % de la inversión al año. ' + (rp.length ? 'Reemplazos incluidos: ' + rp.join('; ') + '. ' : '') + 'No se incluye inflación general. El ahorro es una estimación, no una garantía.', M, y, CW, { size: 8.5, color: BR2 });

    /* 9. Sensibilidad y escenarios */
    var sn = meta.sens, sc = meta.scen;
    if (!sn && P.Doc && root.Solvia && root.Solvia.sensitivity) { try { sn = root.Solvia.sensitivity(inp, cat); } catch (e) { sn = null; } }
    if (!sc && root.Solvia && root.Solvia.scenarios) { try { sc = root.Solvia.scenarios(inp, cat, ['red', 'hibrido']); } catch (e) { sc = null; } }
    if (sn || sc) {
      y = page('Sensibilidad y escenarios'); y = h2(d, '9. ¿Y si cambian la tarifa o el precio?', 90);
      if (sn) {
        y = table(d, M, y, [{ h: 'Caso', w: 150 }, { h: 'Inversión', w: 80, a: 'r' }, { h: 'Ahorro año 1', w: 80, a: 'r' }, { h: 'VPN', w: 80, a: 'r' }, { h: 'TIR', w: 55, a: 'r' }, { h: 'Retorno', w: 70, a: 'r' }],
          [sn.base].concat(sn.rows).map(function (x, i) { var r = [x.label, mxn0(x.invest).replace(' MXN', ''), mxn0(x.savings).replace(' MXN', ''), mxn0(x.npv).replace(' MXN', ''), x.irr == null ? '—' : nf(x.irr * 100, 1) + ' %', x.payback == null ? '> 25 años' : nf(x.payback, 1) + ' años']; if (i === 0) r.bold = true; return r; }), { size: 8.5, pg: more });
        y += 14; y = d.para('Cada renglón cambia un supuesto (tarifa ±20 %, precio del sistema ±20 %, aumento anual de tarifa) y deja los demás igual. Cifras en MXN.', M, y, CW, { size: 8, color: BR2 }) + 14;
      }
      if (sc) {
        y = need(y, 210); y = h2(d, 'Red contra híbrido, lado a lado', y);
        var ok = sc.filter(function (x) { return !x.error; });
        if (ok.length) {
          var lab = ['Inversor', 'Baterías', 'Inversión', 'Ahorro año 1', 'VPN', 'TIR', 'Retorno', 'Costo nivelado', 'Cubre del consumo', 'Respaldo en apagón'];
          var colsS = [{ h: '', w: 125 }].concat(ok.map(function () { return { h: '', w: (CW - 125) / ok.length, a: 'r', wrap: true }; }));
          colsS.forEach(function (c, i) { if (i) c.h = { red: 'Conectado a la red', hibrido: 'Híbrido (red + baterías)', aislado: 'Aislado' }[ok[i - 1].mode] + (ok[i - 1].mode === inp.mode ? ' (el elegido)' : ''); });
          var data = lab.map(function (l, ri) {
            return [l].concat(ok.map(function (x) {
              var q = x.R; return [q.inverter.marca + ' ' + q.inverter.modelo, q.battery ? q.battery.n + ' × ' + ((cat.batteries.filter(function (b) { return b.id === q.inp.batteryId; })[0] || {}).modelo || 'batería') : 'Sin baterías', mxn0(q.budget.total), mxn0(q.bills.savings), mxn0(q.cash.npv), q.cash.irr == null ? '—' : nf(q.cash.irr * 100, 1) + ' %', q.cash.payback == null ? '> 25 años' : nf(q.cash.payback, 1) + ' años', '$' + nf(q.cash.lcoe, 2) + '/kWh', nf(q.use.covered * 100, 0) + ' %', q.battery ? nf(q.battery.autonomyH, 1) + ' h' : 'No'][ri];
            }));
          });
          y = table(d, M, y, colsS, data, { size: 8.5, pg: more });
          y += 14; y = d.para('Cada columna usa el mejor inversor compatible del catálogo para ese esquema, con el mismo panel y la misma tarifa.', M, y, CW, { size: 8, color: BR2 });
        }
      }
    }

    /* 10. Fuentes, consideraciones y aceptación */
    y = page('Fuentes, consideraciones y aceptación'); y = h2(d, '10. Fichas técnicas y fuentes', 90);
    var used = [R.panel, R.inverter]; if (bat) used.push(bat);
    used.forEach(function (it) {
      y = need(y, 56);
      d.text(it.marca + ' ' + it.modelo, M, y, { size: 9.5, bold: true, color: BR }); y += 12;
      d.text('Tienda: ' + it.url, M + 8, y, { size: 7.5, color: BR2, link: it.url }); y += 11;
      d.text(it.datasheet ? 'Hoja de datos: ' + it.datasheet : 'Hoja de datos: no verificada', M + 8, y, { size: 7.5, color: BR2, link: it.datasheet || undefined }); y += 11;
      y = d.para('Nota: ' + (it.nota || '—') + ' (consulta: ' + it.consulta + ')', M + 8, y, CW - 8, { size: 7.5, color: INK }) + 8;
    });
    y += 4; y = h2(d, 'Consideraciones y limitaciones', y + 4);
    y = bullets(['Esta propuesta es un dimensionamiento y una cotización preliminar; no es un proyecto ejecutivo autorizado para construcción.',
      'La producción depende del sitio real (sombras, orientación, inclinación, clima). Las horas solares pico mensuales salen de un modelo con la latitud del estado y se pueden reemplazar por datos medidos.',
      'Las tensiones máximas de string se calcularon con el coeficiente de temperatura de Voc y una temperatura mínima de ' + inp.tMin + ' °C.',
      'Los precios por kWh de verano y de DAC son valores de referencia editables: confirma los de tu recibo.',
      'Los datos marcados como "no verificado" deben confirmarse con la hoja de datos oficial antes de comprar.',
      'Se requiere trámite de interconexión ante la CFE y revisión por una persona instaladora calificada.',
      'Los ahorros dependen de la tarifa vigente, del consumo real y de los hábitos de uso; no se garantizan.'], y, 8.8);
    y = need(y + 14, 150);
    y = h2(d, 'Aceptación', y);
    d.rrect(M, y, CW, 120, 10, { fill: '#FFFFFF', stroke: BR, lw: 0.8 });
    d.text('Folio ' + meta.folio + ' · Fecha ' + today + ' · Precios vigentes hasta el ' + meta.vence + ' (' + meta.vigenciaDias + ' días)', M + 14, y + 20, { size: 8.5, bold: true, color: BR2 });
    d.para('Con mi firma acepto haber recibido esta propuesta preliminar y entiendo que la cotización formal y el proyecto ejecutivo se emiten después de una visita técnica.', M + 14, y + 34, CW - 28, { size: 7.5, color: INK });
    d.line(M + 24, y + 92, M + 24 + 200, y + 92, { color: BR, lw: 0.8 }); d.line(PW - M - 224, y + 92, PW - M - 24, y + 92, { color: BR, lw: 0.8 });
    d.text(meta.cliente, M + 124, y + 104, { size: 8.5, bold: true, color: BR, align: 'center' }); d.text('Cliente · nombre y firma', M + 124, y + 114, { size: 7, color: BR2, align: 'center' });
    d.text('Solvia', PW - M - 124, y + 104, { size: 8.5, bold: true, color: BR, align: 'center' }); d.text('Elaboró · nombre y firma', PW - M - 124, y + 114, { size: 7, color: BR2, align: 'center' });
    META = null;
    return d.build();
  }
  var out = { build: build, mxn: mxn };
  if (typeof module !== 'undefined' && module.exports) module.exports = out; else root.SolviaReport = out;
})(typeof window !== 'undefined' ? window : globalThis);
