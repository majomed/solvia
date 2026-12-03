/* Solvia · despacho hora por hora: producción FV, autoconsumo, baterías, importación y exportación.
   Se simula un día típico de cada mes (24 horas) y se multiplica por los días del mes.
   Orden de prioridad en cada hora: 1) la producción alimenta la carga; 2) el excedente carga la batería; 3) lo que sobra se exporta
   (o se desperdicia en aislado); 4) el faltante lo cubre la batería; 5) lo que falta lo toma de la red (o queda sin servicio en aislado). */
(function (root) {
  'use strict';
  var S = root.Solvia = root.Solvia || {};
  // Producción FV horaria (kWh de CA) de un mes: kWp × irradiancia en el plano × PR × limitación de corriente del MPPT, con tope de potencia del inversor.
  function pvHourly(site, m, kWp, pr, acKw, clipFn) {
    return site.months[m].hours.map(function (h) {
      var g = h.gt * 1000, dc = kWp * h.gt * pr * (clipFn && g > 0 ? clipFn(g) : 1);
      return Math.min(dc, acKw);
    });
  }
  function simulate(o) {
    var site = o.site, load = o.loadHourly, bat = o.battery, mode = o.mode, out = { months: [], year: {} };
    var cap = bat ? bat.usableKwh : 0, eta = bat ? Math.sqrt(bat.eta) : 1, pmax = bat ? (bat.pmaxKw || 1e9) : 0;
    var reserve = bat ? cap * Math.min(0.9, Math.max(0, (bat.reservePct || 0) / 100)) : 0;
    var keys = ['pv', 'pvDc', 'load', 'direct', 'toBat', 'fromBat', 'imp', 'exp', 'curt', 'unmet', 'batIn', 'batOut', 'clipAc'];
    var year = {}; keys.forEach(function (k) { year[k] = 0; });
    var totalDischarge = 0;
    for (var m = 0; m < 12; m++) {
      var days = site.months[m].days;
      var dcRaw = site.months[m].hours.map(function (h) { return o.kWp * h.gt * o.pr * (o.clipFn && h.gt > 0 ? o.clipFn(h.gt * 1000) : 1); });
      var pv = dcRaw.map(function (v) { return Math.min(v, o.acKw); });
      var soc = reserve, iter, h, rec = null;
      for (iter = 0; iter < 6; iter++) { // varias vueltas del mismo día para que el estado de carga se estabilice
        var r = { pv: pv.slice(), load: load.slice(), direct: [], imp: [], exp: [], curt: [], unmet: [], batIn: [], batOut: [], soc: [], toBat: [], fromBat: [] };
        for (h = 0; h < 24; h++) {
          var d = Math.min(pv[h], load[h]), sur = pv[h] - d, def = load[h] - d, chg = 0, dis = 0, drawn = 0;
          if (bat && sur > 0) { chg = Math.min(sur, (cap - soc) / eta, pmax); soc += chg * eta; sur -= chg; }
          if (bat && def > 0) { dis = Math.min(def, Math.max(0, soc - reserve) * eta, pmax); soc -= dis / eta; def -= dis; drawn = dis / eta; }
          r.direct.push(d); r.toBat.push(chg); r.fromBat.push(dis); r.batIn.push(chg * eta); r.batOut.push(drawn); r.soc.push(soc);
          if (mode === 'aislado') { r.exp.push(0); r.imp.push(0); r.curt.push(sur); r.unmet.push(def); }
          else { r.exp.push(sur); r.imp.push(def); r.curt.push(0); r.unmet.push(0); }
        }
        rec = r;
      }
      var mo = { m: m, days: days, hourly: rec };
      keys.forEach(function (k) { mo[k] = 0; });
      for (h = 0; h < 24; h++) {
        mo.pv += rec.pv[h]; mo.pvDc += dcRaw[h]; mo.load += load[h]; mo.direct += rec.direct[h]; mo.toBat += rec.toBat[h]; mo.fromBat += rec.fromBat[h];
        mo.imp += rec.imp[h]; mo.exp += rec.exp[h]; mo.curt += rec.curt[h]; mo.unmet += rec.unmet[h]; mo.batIn += rec.batIn[h]; mo.batOut += rec.batOut[h]; mo.clipAc += dcRaw[h] - pv[h];
      }
      keys.forEach(function (k) { mo[k] *= days; year[k] += mo[k]; });
      totalDischarge += mo.fromBat;
      out.months.push(mo);
    }
    out.year = year;
    out.cyclesPerYear = bat && cap > 0 ? totalDischarge / cap : 0;
    out.selfConsumption = year.pv > 0 ? (year.pv - year.exp - year.curt) / year.pv : 0;   // parte de la producción que se usa en el sitio
    out.coverage = year.load > 0 ? (year.load - year.imp - year.unmet) / year.load : 0;     // parte del consumo cubierta por el sistema
    return out;
  }
  S.dispatch = { simulate: simulate, pvHourly: pvHourly };
  if (typeof module !== 'undefined' && module.exports) module.exports = S;
})(typeof window !== 'undefined' ? window : globalThis);
