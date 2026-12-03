/* Solvia · finanzas: flujo a 25 años con degradación, aumento de tarifa, mantenimiento y reemplazos (inversor y baterías);
   retorno simple, valor presente neto (VPN), tasa interna de retorno (TIR) y costo nivelado de energía (LCOE). */
(function (root) {
  'use strict';
  var S = root.Solvia = root.Solvia || {};
  var num = S.num;
  function npv(rate, flows) { var v = 0; for (var t = 0; t < flows.length; t++) v += flows[t] / Math.pow(1 + rate, t); return v; }
  function irr(flows) {
    var lo = -0.99, hi = 5, flo = npv(lo, flows), fhi = npv(hi, flows), k;
    if (!(flo * fhi < 0)) return null;
    for (k = 0; k < 200; k++) { var mid = (lo + hi) / 2, f = npv(mid, flows); if (flo * f <= 0) { hi = mid; fhi = f; } else { lo = mid; flo = f; } }
    return (lo + hi) / 2;
  }
  /* o: invest, saving1, years, degr (%), esc (%), om (MXN/año, año 1), disc (%), prodYear1 (kWh/año),
         repl: [{year, cost, what}] (reemplazos en valores de hoy), omEsc (% anual, por defecto igual que inflación = esc) */
  function cashflow(o) {
    var years = o.years || 25, rows = [], cum = -o.invest, payback = null, prev, flows = [-o.invest], t;
    var repl = (o.repl || []).reduce(function (m, r) { m[r.year] = (m[r.year] || 0) + r.cost; return m; }, {});
    var dE = [], disc = num(o.disc, 0) / 100, pvCost = o.invest, pvEnergy = 0, rcost = {};
    for (t = 1; t <= years; t++) {
      var deg = Math.pow(1 - num(o.degr) / 100, t - 1), s = o.saving1 * deg * Math.pow(1 + num(o.esc) / 100, t - 1);
      var om = num(o.om) * Math.pow(1 + num(o.omEsc, num(o.esc)) / 100, t - 1), rp = repl[t] || 0, net = s - om - rp;
      prev = cum; cum += net; if (payback === null && cum >= 0) payback = (t - 1) + (-prev) / net;
      flows.push(net);
      pvCost += (om + rp) / Math.pow(1 + disc, t); pvEnergy += num(o.prodYear1) * deg / Math.pow(1 + disc, t);
      rows.push({ year: t, saving: s, om: om, repl: rp, net: net, cum: cum, pv: net / Math.pow(1 + disc, t) });
    }
    return { rows: rows, payback: payback, npv: npv(disc, flows), irr: irr(flows), lcoe: pvEnergy > 0 ? pvCost / pvEnergy : null, flows: flows, pvCost: pvCost, pvEnergy: pvEnergy, disc: disc };
  }
  S.finance = { npv: npv, irr: irr };
  S.cashflow = cashflow;
  if (typeof module !== 'undefined' && module.exports) module.exports = S;
})(typeof window !== 'undefined' ? window : globalThis);
