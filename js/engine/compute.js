/* Solvia · orquestador: une consumo, sol, dimensionamiento, despacho, recibo, finanzas y cableado en un solo resultado. */
(function (root) {
  'use strict';
  var S = root.Solvia = root.Solvia || {};
  var num = S.num, round = S.round, TT = function () { return root.SOLVIA_TARIFFS || S._tariffs; };
  var VIDA_CALENDARIO_BAT = 15; // años; supuesto

  function tariffSel(inp) {
    var t = TT(), ts = num(inp.tariffScale, 1), p26 = t ? t.precios26 : { b: 1.125, i: 1.369, e: 4.004 }, pr = inp.precios || {};
    return {
      id: inp.tarifaId || 'plana', plano: num(inp.tarifaPlano, 2.5) * ts, veranoInicio: num(inp.veranoInicio, 4), iva: inp.iva !== false,
      precios: { b: (pr.b > 0 ? pr.b : p26.b) * ts, i: (pr.i > 0 ? pr.i : p26.i) * ts, e: (pr.e > 0 ? pr.e : p26.e) * ts },
      precioDAC: (inp.precioDAC > 0 ? inp.precioDAC : (t ? t.dac.precio : 5.5)) * ts
    };
  }
  function pick(list, id) { return list.filter(function (x) { return x.id === id; })[0]; }

  function compute(inp, cat) {
    var L = S.loads(inp.apps, inp.profile);
    var panel = pick(cat.panels, inp.panelId), inverter = pick(cat.inverters, inp.inverterId);
    var battery = inp.mode === 'red' ? null : (pick(cat.batteries, inp.batteryId) || null);
    var R = { loads: L, panel: panel, inverter: inverter, battery: battery, inp: inp, warnings: [] };
    if (panel && panel.precio == null) { R.error = 'El panel ' + panel.marca + ' ' + panel.modelo + ' no tiene precio. Captúralo en el catálogo o elige otro panel.'; return R; }
    if (!(L.dailyKwh > 0)) { R.error = 'Agrega al menos un equipo con consumo mayor a cero.'; return R; }
    var tilt = inp.tilt == null || inp.tilt === '' ? 20 : num(inp.tilt);
    var site = S.solar.site({ lat: inp.lat == null ? 24.8 : num(inp.lat, 24.8), hsp: num(inp.hsp), tilt: tilt, az: num(inp.az, 0), ghiMonthly: inp.ghiMonthly });
    R.site = site;
    var sp = S.sizePanels({ panel: panel, dailyKwh: L.dailyKwh, cover: inp.cover, hsp: site.hspTilt, pr: inp.pr });
    sp.hspGhi = site.hspGhi;
    if (inp.forcePanels > 0) { sp.nMin = Math.round(inp.forcePanels); sp.forced = true; }
    R.sizing = sp;
    var opt = S.stringOptions(panel, inverter, sp.nMin, inp.tMin, inp.tHot);
    var nPanels = sp.nMin, ns = null, strings = null, nInv = 1;
    if (opt && opt.best) { nPanels = opt.best.total; ns = opt.best.ns; strings = opt.best.strings; }
    else { strings = Math.ceil(sp.nMin / 10); ns = Math.ceil(sp.nMin / strings); nPanels = ns * strings; }
    nInv = Math.max(1, Math.ceil(strings / (inverter.mppt * (inverter.stringsPorMppt || 1))));
    var kWp = nPanels * panel.w / 1000;
    R.layout = { nMin: sp.nMin, nPanels: nPanels, ns: ns, strings: strings, nInverters: nInv, opt: opt, kWp: kWp, verified: !!opt };
    // limitación de corriente del MPPT
    var iLim = S.pv.iLimString(inverter, Math.ceil(strings / nInv)), clip = { loss: 0, frac: null };
    if (iLim != null && panel.imp != null && panel.imp > iLim) clip = S.pv.mpptClipLoss(panel, iLim, site);
    R.clip = { iLim: iLim, loss: clip.loss };
    R.compat = S.checkInverter({ inverter: inverter, panel: panel, mode: inp.mode, ns: ns, strings: strings, nInverters: nInv, nPanels: nPanels, tMin: inp.tMin, tHot: inp.tHot, battery: battery, clipLoss: clip.loss });
    if (battery) R.battery = S.sizeBattery({ battery: battery, dailyKwh: L.dailyKwh, backupPct: inp.backupPct, autonomyH: inp.autonomyH, connectedW: L.connectedW });
    if (R.battery && R.battery.peakBackupW > inverter.acVA * nInv) R.warnings.push('La carga respaldada máxima (' + round(R.battery.peakBackupW / 1000, 2) + ' kW) supera la potencia del inversor.');
    // despacho horario
    var acKw = inverter.acKw * nInv;
    var bat = battery ? { usableKwh: R.battery.totalUsableKwh, eta: battery.eficiencia / 100, pmaxKw: acKw, reservePct: inp.mode === 'hibrido' ? num(inp.reservePct, 20) : 0 } : null;
    var sim = S.dispatch.simulate({ site: site, kWp: kWp, pr: inp.pr, acKw: acKw, clipFn: clip.frac, loadHourly: L.hourly, battery: bat, mode: inp.mode });
    R.sim = sim;
    var y = sim.year, monthlyKwh = sim.months.map(function (m) { return m.pv; });
    R.prod = { yearKwh: y.pv, dayKwh: y.pv / 365, monthKwh: y.pv / 12, monthly: monthlyKwh, dcYearKwh: y.pvDc, acClipLoss: y.pvDc > 0 ? y.clipAc / y.pvDc : 0, mpptClipLoss: clip.loss, specificYield: y.pv / kWp };
    // recibo
    var sel = tariffSel(inp), loadM = sim.months.map(function (m) { return m.load; });
    var base = S.tariff.yearBills(loadM, sel), withS, income = 0, credited = 0, sold = 0, savings;
    if (inp.mode === 'aislado') {
      var ub = S.tariff.yearBills(sim.months.map(function (m) { return m.unmet; }), sel);
      withS = { bills: ub.bills, billTotal: ub.total, income: 0, net: ub.total, dac: ub.dac, billedKwh: sim.months.map(function (m) { return m.unmet; }) };
      savings = base.total - ub.total;
    } else {
      withS = S.tariff.settle(sim.months.map(function (m) { return m.imp; }), sim.months.map(function (m) { return m.exp; }), inp.scheme, sel, num(inp.exportPrice) * num(inp.tariffScale, 1));
      savings = base.total - withS.net; income = withS.income;
      if (inp.scheme === 'facturacion') sold = y.exp; else credited = Math.max(0, y.imp - S.sum(withS.billedKwh));
    }
    R.bills = { sel: sel, base: base, withSolar: withS, baseTotal: base.total, withTotal: withS.net, savings: savings };
    R.use = { direct: y.direct, batUsed: y.fromBat, exported: y.exp, imported: y.imp, unmet: y.unmet, curtailed: y.curt, credited: credited, sold: sold, income: income,
      used: y.direct + y.fromBat, savings: savings, covered: sim.coverage, selfConsumption: sim.selfConsumption, cyclesPerYear: sim.cyclesPerYear };
    // presupuesto
    var items = [], c = inp.costs, ps = num(inp.priceScale, 1);
    items.push({ k: 'Paneles', desc: panel.marca + ' ' + panel.modelo, qty: nPanels, unit: panel.precio * ps, verified: true, src: panel.proveedor, url: panel.url, date: panel.consulta });
    items.push({ k: 'Inversor', desc: inverter.marca + ' ' + inverter.modelo, qty: nInv, unit: inverter.precio * ps, verified: true, src: inverter.proveedor, url: inverter.url, date: inverter.consulta });
    if (battery) {
      items.push({ k: 'Baterías', desc: battery.marca + ' ' + battery.modelo, qty: R.battery.n, unit: battery.precio * ps, verified: true, src: battery.proveedor, url: battery.url, date: battery.consulta });
      if (battery.id === 'hw-luna7') items.push({ k: 'Módulo de potencia', desc: cat.extras.luna_power.nombre, qty: 1, unit: cat.extras.luna_power.precio * ps, verified: true, src: 'PGI Energy', url: battery.url, date: battery.consulta });
    }
    items.push({ k: 'Estructura y montaje', desc: 'Supuesto editable por panel', qty: nPanels, unit: c.estructura * ps, verified: false });
    items.push({ k: 'Cableado y protecciones', desc: 'Supuesto editable (cable solar, CC/CA, tierra); ver cálculo de calibres', qty: 1, unit: c.cableado * ps, verified: false });
    items.push({ k: 'Mano de obra', desc: 'Supuesto editable', qty: 1, unit: c.mano * ps, verified: false });
    if (inp.mode !== 'aislado') items.push({ k: 'Trámite de interconexión', desc: 'Supuesto editable', qty: 1, unit: c.tramite, verified: false });
    items.forEach(function (i) { i.total = i.qty * i.unit; });
    R.budget = { items: items, equipment: items.filter(function (i) { return i.verified; }).reduce(function (s, i) { return s + i.total; }, 0), total: items.reduce(function (s, i) { return s + i.total; }, 0) };
    // reemplazos
    var years = 25, repl = [], invYear = Math.round(num(inp.invYear, 10));
    if (invYear >= 1 && invYear < years) repl.push({ year: invYear, cost: nInv * inverter.precio * ps, what: 'Reemplazo del inversor' });
    if (battery && sim.cyclesPerYear > 0) {
      var life = Math.min(VIDA_CALENDARIO_BAT, (battery.ciclos || 6000) / sim.cyclesPerYear), ry = Math.floor(life);
      R.batteryLife = { years: life, cyclesPerYear: sim.cyclesPerYear };
      var by = ry; while (by >= 1 && by < years) { repl.push({ year: by, cost: R.battery.n * battery.precio * ps, what: 'Reemplazo de baterías' }); by += ry; }
    }
    R.repl = repl;
    var omYear = R.budget.equipment * num(inp.om, 0.5) / 100;
    R.cash = S.cashflow({ invest: R.budget.total, saving1: savings, years: years, degr: inp.degr, esc: inp.esc, om: omYear, disc: inp.desc, prodYear1: y.pv, repl: repl });
    R.cumAt = function (yr) { return R.cash.rows[Math.min(yr, years) - 1].cum; };
    R.interconnection = inp.mode === 'aislado' ? 'Sin interconexión: sistema aislado de la red.'
      : (inp.scheme === 'facturacion' ? 'Generación distribuida con facturación neta: la energía consumida se paga y la exportada se vende al precio indicado.'
        : 'Generación distribuida con medición neta: los excedentes se compensan kWh por kWh en el recibo (el crédito que sobre al cierre de los 12 meses no se contabiliza).');
    // cableado y protecciones
    var w = inp.wire || {};
    R.wiring = S.wiring.design({ panel: panel, ns: ns, strings: strings, nInverters: nInv, inverter: inverter, battery: battery, vocCold: opt ? opt.vocCold : null, dist: { dc: num(w.dc, 20), ac: num(w.ac, 15), bat: num(w.bat, 2) }, tAmb: num(w.tAmb, 70), vac: inverter.vacNom, maxPctDc: num(w.maxDc, 2), maxPctAc: num(w.maxAc, 2) });
    if (kWp > 500) R.warnings.push('Una potencia mayor a 500 kW sale del esquema simple de generación distribuida; consultar el proceso con CFE.');
    if (!R.layout.verified) R.warnings.push('Sin datos eléctricos verificados del panel/inversor: el arreglo en serie/paralelo es una estimación y debe confirmarse.');
    if (R.prod.acClipLoss > 0.03) R.warnings.push('El inversor recorta ' + round(R.prod.acClipLoss * 100, 1) + ' % de la producción por potencia máxima de CA.');
    if (R.wiring && !R.wiring.ok) R.warnings.push('Algún tramo de cable no cumple con el calibre máximo de la tabla: acorta la distancia o usa conductores en paralelo/canalización distinta.');
    if (inp.mode !== 'aislado' && base.dac) R.warnings.push('Con tu consumo, la tarifa sin solar es DAC (promedio de 12 meses por encima del límite de la tarifa ' + sel.id + '). Los ahorros incluyen salir de DAC si el consumo neto baja del límite.');
    return R;
  }

  /* Mejor par inversor/batería compatible para un esquema, con el panel y el tamaño del arreglo actuales. */
  function bestPair(inp, cat, mode) {
    var R0 = compute(inp, cat); if (!R0 || R0.error) return null;
    var bats = mode === 'red' ? [null] : cat.batteries.slice().sort(function (a, b) { return (a.id === inp.batteryId ? -1 : 0) - (b.id === inp.batteryId ? -1 : 0); });
    var found = null;
    bats.forEach(function (bt) {
      var best = S.autoInverter(cat, { panel: R0.panel, nMin: R0.layout.nMin, mode: mode, tMin: inp.tMin, tHot: inp.tHot, battery: bt, site: R0.site });
      if (best.length && (!found || S.RANK[best[0].status] < S.RANK[found.status] || (S.RANK[best[0].status] === S.RANK[found.status] && best[0].cost < found.cost))) found = { inv: best[0].inv, bat: bt, status: best[0].status };
    });
    return found;
  }
  /* Escenarios lado a lado (por ejemplo, red contra híbrido). */
  function scenarios(inp, cat, modes) {
    return (modes || ['red', 'hibrido']).map(function (m) {
      var st = S.clone(inp); st.mode = m; if (m !== 'red' && !st.batteryId) st.batteryId = cat.batteries[0].id;
      var f = bestPair(st, cat, m);
      if (!f) return { mode: m, error: 'Ningún inversor del catálogo es compatible con este panel y esquema.' };
      st.inverterId = f.inv.id; if (f.bat) st.batteryId = f.bat.id;
      return { mode: m, inp: st, R: compute(st, cat) };
    });
  }
  /* Sensibilidad a la tarifa y al precio del sistema. */
  function sensitivity(inp, cat) {
    var base = compute(inp, cat); if (base.error) return null;
    function run(label, patch) { var st = S.clone(inp); for (var k in patch) st[k] = patch[k]; var r = compute(st, cat); return { label: label, npv: r.cash.npv, payback: r.cash.payback, irr: r.cash.irr, savings: r.bills.savings, invest: r.budget.total }; }
    var rows = [
      run('Tarifa −20 %', { tariffScale: 0.8 }), run('Tarifa +20 %', { tariffScale: 1.2 }),
      run('Precio del sistema −20 %', { priceScale: 0.8 }), run('Precio del sistema +20 %', { priceScale: 1.2 }),
      run('Aumento anual de tarifa 0 %', { esc: 0 }), run('Aumento anual de tarifa 6 %', { esc: 6 })
    ];
    return { base: { label: 'Escenario base', npv: base.cash.npv, payback: base.cash.payback, irr: base.cash.irr, savings: base.bills.savings, invest: base.budget.total }, rows: rows };
  }
  /* Estimación rápida a partir del consumo mensual del recibo (hero). */
  function quick(o, cat) {
    var EX = o.example, st = S.clone(EX);
    st.apps = [{ name: 'Consumo del recibo (promedio)', qty: 1, w: Math.round(o.kwhMes * 1000 / 30 / 24 * 10) / 10, h: 24 }]; st.profile = null;
    st.hsp = o.hsp; st.lat = o.lat; st.tarifaId = o.tarifaId || 'plana'; st.tarifaPlano = o.tarifa; st.mode = 'red'; st.forcePanels = 0;
    var pr = bestPair(st, cat, 'red'); if (pr) st.inverterId = pr.inv.id;
    return compute(st, cat);
  }
  S.compute = compute; S.bestPair = bestPair; S.scenarios = scenarios; S.sensitivity = sensitivity; S.quick = quick; S.tariffSel = tariffSel;
  S._tariffs = null;
  if (typeof module !== 'undefined' && module.exports) module.exports = S;
})(typeof window !== 'undefined' ? window : globalThis);
