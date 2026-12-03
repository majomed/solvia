/* Solvia · paneles, strings y compatibilidad con el inversor.
   Incluye un modelo de un diodo del panel (Voc, Isc, Vmp, Imp de la ficha) para cuantificar cuánta energía se pierde cuando la corriente
   del panel (Imp) supera la corriente máxima de entrada del MPPT: el inversor limita la corriente y desplaza el punto de operación. */
(function (root) {
  'use strict';
  var S = root.Solvia = root.Solvia || {};
  var RANK = S.RANK, num = S.num, round = S.round;

  /* ---------- Modelo de un diodo del módulo (sin Rsh):  V(I) = a·ln((Iph − I)/I0 + 1) − I·Rs ---------- */
  function diodeModel(p) {
    if (p.voc == null || p.vmp == null || p.isc == null || p.imp == null) return null;
    var voc = p.voc, isc = p.isc, vmp = p.vmp, imp = p.imp;
    function resid(a) {
      var i0 = isc / (Math.exp(voc / a) - 1), ex = (isc - imp) / i0 + 1, x = Math.log(ex), rs = (a * x - vmp) / imp;
      var s = (i0 * ex / a) / (1 + i0 * rs * ex / a);
      return { r: s - imp / vmp, i0: i0, rs: rs };
    }
    var lo = voc / 70, hi = voc / 8, best = null, prev = null, a, k, n = 400;
    for (k = 0; k <= n; k++) {
      a = lo + (hi - lo) * k / n; var r = resid(a);
      if (isFinite(r.r) && r.rs >= 0) { if (prev && prev.r * r.r <= 0) { best = [prev.a, a]; break; } prev = { a: a, r: r.r }; } else prev = null;
    }
    if (!best) return { a: voc / 30, rs: 0, i0: isc / (Math.exp(30) - 1), isc: isc, approx: true };
    var l = best[0], h = best[1], m;
    for (k = 0; k < 80; k++) { m = (l + h) / 2; var rm = resid(m), rl = resid(l); if (rm.r * rl.r <= 0) h = m; else l = m; }
    var f = resid((l + h) / 2);
    return { a: (l + h) / 2, rs: f.rs, i0: f.i0, isc: isc };
  }
  function vAt(m, iph, i) { return m.a * Math.log((iph - i) / m.i0 + 1) - i * m.rs; }
  function curveAt(m, g) { // g en W/m²: devuelve punto de máxima potencia {i, v, p} del módulo a esa irradiancia
    var iph = m.isc * g / 1000, lo = 0, hi = iph * 0.9999, k, c = 0.381966;
    var x1 = lo + c * (hi - lo), x2 = hi - c * (hi - lo), f1 = x1 * vAt(m, iph, x1), f2 = x2 * vAt(m, iph, x2);
    for (k = 0; k < 60; k++) {
      if (f1 < f2) { lo = x1; x1 = x2; f1 = f2; x2 = hi - c * (hi - lo); f2 = x2 * vAt(m, iph, x2); }
      else { hi = x2; x2 = x1; f2 = f1; x1 = lo + c * (hi - lo); f1 = x1 * vAt(m, iph, x1); }
    }
    var i = (lo + hi) / 2; return { i: i, v: vAt(m, iph, i), p: i * vAt(m, iph, i) };
  }
  // Fracción de la potencia máxima disponible a la irradiancia g si la corriente del string se limita a iLim.
  function clipFraction(m, g, iLim) {
    if (!m || g <= 0) return 1;
    var mp = curveAt(m, g); if (iLim >= mp.i) return 1;
    var iph = m.isc * g / 1000; if (iLim >= iph) return 1;
    return Math.max(0, iLim * vAt(m, iph, iLim) / mp.p);
  }
  function clipTable(m, iLim) { // tabla cada 50 W/m² para evaluar rápido
    var t = [], g; for (g = 0; g <= 1300; g += 50) t.push(clipFraction(m, g, iLim));
    return function (gw) { var x = Math.min(1299.99, Math.max(0, gw)) / 50, i = Math.floor(x), f = x - i; return t[i] * (1 - f) + t[i + 1] * f; };
  }
  // Pérdida anual (fracción de la energía) por limitación de corriente del MPPT, según la irradiancia horaria del sitio.
  function mpptClipLoss(panel, iLim, site) {
    var m = diodeModel(panel); if (!m || iLim == null) return { loss: 0, model: m };
    var fr = clipTable(m, iLim), e0 = 0, e1 = 0;
    site.months.forEach(function (mo) { mo.hours.forEach(function (h) { if (h.gt <= 0) return; var g = h.gt * 1000, p = curveAt(m, g).p * mo.days; e0 += p; e1 += p * fr(g); }); });
    return { loss: e0 > 0 ? 1 - e1 / e0 : 0, model: m, frac: fr };
  }

  /* ---------- Dimensionamiento ---------- */
  function sizePanels(o) {
    var p = o.panel, kwhDay = o.dailyKwh * (o.cover / 100);
    var kWpReq = kwhDay / (o.hsp * o.pr);
    var n = Math.max(1, Math.ceil(kWpReq * 1000 / p.w));
    return { kWpReq: kWpReq, nMin: n, kWhDayTarget: kwhDay, hspUsed: o.hsp };
  }
  function stringOptions(panel, inv, n, tMin, tHot) {
    if (panel.voc == null || panel.vmp == null || panel.coefVoc == null || inv.vdcMax == null || inv.vMppMin == null) return null;
    var k = panel.coefVoc / 100;
    var vocCold = panel.voc * (1 + k * (tMin - 25));
    var vmpHot = panel.vmp * (1 + k * (tHot - 25));
    var nsMax = Math.floor(inv.vdcMax / vocCold);
    var nsMin = Math.ceil(Math.max(inv.vMppMin, inv.vArranque || 0) / vmpHot);
    if (nsMax < 1 || nsMin > nsMax) return { nsMin: nsMin, nsMax: nsMax, vocCold: vocCold, vmpHot: vmpHot, best: null };
    var best = null;
    for (var ns = nsMax; ns >= Math.max(1, nsMin); ns--) {
      var strings = Math.ceil(n / ns), tot = strings * ns;
      if (!best || tot < best.total) best = { ns: ns, strings: strings, total: tot };
    }
    return { nsMin: nsMin, nsMax: nsMax, vocCold: vocCold, vmpHot: vmpHot, best: best };
  }
  function worst(items) { return items.reduce(function (s, i) { return RANK[i.s] > RANK[s] ? i.s : s; }, 'ok'); }
  // Corriente máxima que puede circular por cada string si se reparten entre los MPPT de un inversor.
  function iLimString(inv, stringsPerInv) {
    if (inv.iMaxMppt == null) return null;
    var perMppt = Math.max(1, Math.ceil(stringsPerInv / (inv.mppt || 1)));
    return inv.iMaxMppt / perMppt;
  }

  /* ---------- Compatibilidad eléctrica ---------- */
  function checkInverter(o) {
    var inv = o.inverter, p = o.panel, items = [];
    function add(s, t) { items.push({ s: s, t: t }); }
    var nInv = o.nInverters || 1, stringsPer = Math.ceil(o.strings / nInv), nsel = o.ns, clip = null;
    if (o.mode === 'red' && inv.tipo === 'aislado') add('fail', 'Es un inversor aislado: no se interconecta a la red de CFE.');
    else if (o.mode === 'aislado' && inv.tipo !== 'aislado') add('fail', 'Para un sistema aislado se necesita un inversor-cargador de batería.');
    else if (o.mode === 'hibrido' && inv.tipo !== 'hibrido') add('fail', 'Un sistema híbrido necesita un inversor con puerto de batería y conexión a la red.');
    else add('ok', 'Tipo de inversor adecuado para el esquema ' + o.mode + '.');
    if (p.voc == null || p.vmp == null || p.isc == null || p.imp == null) {
      add('nv', 'El panel no tiene especificaciones eléctricas verificadas; no se pueden validar tensiones ni corrientes.');
    } else if (inv.vdcMax == null || inv.vMppMin == null || inv.iMaxMppt == null) {
      add('nv', 'El inversor no tiene límites de entrada fotovoltaica verificados; revisar su hoja de datos.');
    } else {
      var k = p.coefVoc / 100, vocCold = p.voc * (1 + k * (o.tMin - 25)), vmpHot = p.vmp * (1 + k * (o.tHot - 25));
      var vocS = vocCold * nsel, vmpHotS = vmpHot * nsel, vmpS = p.vmp * nsel;
      if (vocS > inv.vdcMax) add('fail', 'Voc en frío del string (' + round(vocS, 0) + ' V a ' + o.tMin + ' °C) supera el máximo del inversor (' + inv.vdcMax + ' V).');
      else add('ok', 'Voc en frío del string: ' + round(vocS, 0) + ' V ≤ ' + inv.vdcMax + ' V (máximo del inversor).');
      if (vmpHotS < inv.vMppMin) add('fail', 'Vmp en calor del string (' + round(vmpHotS, 0) + ' V a ' + o.tHot + ' °C) queda por debajo del rango MPPT (' + inv.vMppMin + ' V).');
      else if (vmpS > inv.vMppMax) add('warn', 'Vmp del string (' + round(vmpS, 0) + ' V) supera el rango MPPT (' + inv.vMppMax + ' V).');
      else add('ok', 'Vmp del string: ' + round(vmpS, 0) + ' V dentro del rango MPPT (' + inv.vMppMin + '–' + inv.vMppMax + ' V).');
      if (inv.iscMaxMppt != null && p.isc > inv.iscMaxMppt) add('fail', 'Isc del panel (' + p.isc + ' A) supera la corriente de cortocircuito máxima del MPPT (' + inv.iscMaxMppt + ' A).');
      else if (inv.iscMaxMppt != null) add('ok', 'Isc ' + p.isc + ' A ≤ ' + inv.iscMaxMppt + ' A (cortocircuito máx. del MPPT): es el límite de seguridad del equipo.');
      var il = iLimString(inv, stringsPer);
      if (p.imp > il) {
        // El inversor puede operar con Imp > corriente de entrada máxima: limita la corriente y pierde algo de energía. Se cuantifica.
        var loss = o.clipLoss;
        if (loss == null && o.site) loss = mpptClipLoss(p, il, o.site).loss;
        clip = { iLim: il, loss: loss };
        if (loss == null) add('warn', 'Imp del panel (' + p.imp + ' A) supera la corriente de entrada máxima por string (' + round(il, 1) + ' A): el inversor limita la corriente y pierde algo de energía en irradiancia alta.');
        else if (loss <= 0.03) add('ok', 'Imp ' + p.imp + ' A > ' + round(il, 1) + ' A de entrada máx. por string: el inversor limita la corriente solo en irradiancia alta; pérdida anual estimada de ' + round(loss * 100, 1) + ' % (≤ 3 %, aceptable). No hay riesgo: Isc está dentro del límite.');
        else add('warn', 'Imp ' + p.imp + ' A > ' + round(il, 1) + ' A de entrada máx. por string: pérdida anual estimada de ' + round(loss * 100, 1) + ' % por limitación de corriente (> 3 %). Considera otro inversor o menos paneles por MPPT.');
      } else add('ok', 'Imp ' + p.imp + ' A ≤ ' + round(il, 1) + ' A (entrada máxima del MPPT por string).');
      var cap = inv.mppt * (inv.stringsPorMppt || 1);
      if (stringsPer > cap) add('fail', 'Se requieren ' + stringsPer + ' strings por inversor y solo hay ' + cap + ' entradas.');
      else add('ok', stringsPer + ' string(s) por inversor, ' + cap + ' entrada(s) disponibles.');
    }
    var dcKw = o.nPanels * p.w / 1000, perInv = dcKw / nInv, acKw = inv.acKw;
    var ratio = perInv / acKw;
    if (inv.pvMaxW != null && perInv * 1000 > inv.pvMaxW) add('fail', 'Potencia FV por inversor (' + round(perInv, 2) + ' kWp) supera el máximo de entrada (' + inv.pvMaxW / 1000 + ' kWp).');
    if (ratio > 1.35) add('warn', 'Relación DC/AC de ' + round(ratio, 2) + ': arreglo muy grande para el inversor, habrá recorte frecuente.');
    else if (ratio < 0.8) add('warn', 'Relación DC/AC de ' + round(ratio, 2) + ': inversor sobredimensionado respecto al arreglo.');
    else add('ok', 'Relación DC/AC de ' + round(ratio, 2) + ' (rango recomendable 0.8–1.35).');
    if (o.battery) {
      var b = o.battery;
      if (!inv.bateria) add('fail', 'Este inversor no tiene puerto de batería.');
      else if (b.tension === 'alta' && inv.vBatMin != null && inv.vBatMax != null) add('nv', 'Batería de alta tensión: el rango del inversor es ' + inv.vBatMin + '–' + inv.vBatMax + ' V, pero la tensión de la batería no está verificada.');
      else if (b.vNom == null || inv.vBatMin == null) add('nv', 'La compatibilidad de tensión batería–inversor no está verificada (faltan datos del fabricante).');
      else if (b.vNom < inv.vBatMin || b.vNom > inv.vBatMax) add('fail', 'La tensión de la batería (' + b.vNom + ' V) está fuera del rango del inversor (' + inv.vBatMin + '–' + inv.vBatMax + ' V).');
      else add('ok', 'Tensión de batería ' + b.vNom + ' V dentro del rango del inversor.');
      if (b.tension === 'alta' && inv.tipo === 'aislado') add('fail', 'Una batería de alta tensión no es compatible con un inversor de 48 V.');
      if (b.tension === 'baja' && inv.tipo === 'hibrido' && inv.vBatMin >= 300) add('fail', 'Una batería de 48 V no es compatible con un inversor híbrido de alta tensión (' + inv.vBatMin + '–' + inv.vBatMax + ' V).');
    } else if (o.mode !== 'red') add('warn', 'Falta seleccionar una batería para el esquema ' + o.mode + '.');
    return { status: worst(items), items: items, dcKw: dcKw, acKw: acKw * nInv, ratio: ratio, clip: clip };
  }
  function autoInverter(cat, o) {
    var out = [];
    cat.inverters.forEach(function (inv) {
      var opt = stringOptions(o.panel, inv, o.nMin, o.tMin, o.tHot);
      var ns = opt && opt.best ? opt.best.ns : 1;
      var strings = opt && opt.best ? opt.best.strings : Math.ceil(o.nMin / 6);
      var cap = inv.mppt * (inv.stringsPorMppt || 1);
      var nInv = Math.max(1, Math.ceil(strings / cap));
      var nPanels = opt && opt.best ? opt.best.total : o.nMin;
      var r = checkInverter({ inverter: inv, panel: o.panel, mode: o.mode, ns: ns, strings: strings, nInverters: nInv, nPanels: nPanels, tMin: o.tMin, tHot: o.tHot, battery: o.battery, site: o.site });
      out.push({ inv: inv, status: r.status, nInv: nInv, cost: nInv * inv.precio, ratio: r.ratio });
    });
    out = out.filter(function (x) { return x.status !== 'fail'; });
    out.sort(function (a, b) { return (RANK[a.status] - RANK[b.status]) || (a.cost - b.cost); });
    return out;
  }
  S.pv = { diodeModel: diodeModel, curveAt: curveAt, vAt: vAt, clipFraction: clipFraction, clipTable: clipTable, mpptClipLoss: mpptClipLoss, iLimString: iLimString };
  S.sizePanels = sizePanels; S.stringOptions = stringOptions; S.checkInverter = checkInverter; S.autoInverter = autoInverter;
  if (typeof module !== 'undefined' && module.exports) module.exports = S;
})(typeof window !== 'undefined' ? window : globalThis);
