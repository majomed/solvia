/* Solvia · física de la celda del simulador.
   Modelo de un diodo con resistencias parásitas:   I = Iph − I0·(e^((V + I·Rs)/a) − 1) − (V + I·Rs)/Rsh
   con a = N·Ns·VT. I0 e Iph se calculan para que la celda tenga exactamente el Voc y el Isc que se capturan a plena luz:
        I0  = (Isc·(1 + Rs/Rsh) − Voc/Rsh) / (e^(Voc/a) − e^(Isc·Rs/a))
        Iph = Isc·(1 + Rs/Rsh) + I0·(e^(Isc·Rs/a) − 1)
   Iluminación parcial: si solo una fracción `lit` de las celdas recibe luz, el resto se pone en bypass y la cadena equivale a
   `lit·Ns` celdas en serie (a, Rs y Rsh se escalan por lit). */
(function (root) {
  'use strict';
  var D = 0.2, RES = 0.00005, VT = 0.02585, N = 1.3, VCELL = 0.6;
  function perpBeta(elev) { return Math.round(90 - elev); }
  function eff(beta, elev, res) {
    var z = (90 - elev) * Math.PI / 180, b = beta * Math.PI / 180;
    var direct = Math.max(0, Math.cos(b - z)), sky = (1 + Math.cos(b)) / 2, norm = (1 - D) + D * (1 + Math.cos(z)) / 2;
    return ((1 - D) * direct + D * sky) / norm + (res == null ? RES : res);
  }
  function params(voc0, isc0, rs, rsh) {
    rs = rs > 0 ? rs : 0; rsh = rsh > 0 ? Math.max(rsh, 1.2 * voc0 / isc0) : Infinity;
    var Ns = Math.max(1, Math.round(voc0 / VCELL)), a = N * Ns * VT, k = isFinite(rsh) ? rs / rsh : 0, vsh = isFinite(rsh) ? voc0 / rsh : 0;
    var I0 = (isc0 * (1 + k) - vsh) / (Math.exp(voc0 / a) - Math.exp(isc0 * rs / a));
    var iph0 = isc0 * (1 + k) + I0 * (Math.exp(isc0 * rs / a) - 1);
    return { Ns: Ns, a: a, I0: I0, iph0: iph0, rs: rs, rsh: rsh, voc0: voc0, isc0: isc0 };
  }
  // f: fracción de luz (1 = plena luz perpendicular al sol); o: {rs, rsh, lit}
  function cellF(f, voc0, isc0, o) {
    o = o || {}; var p = params(voc0, isc0, o.rs, o.rsh), lit = o.lit > 0 && o.lit <= 1 ? o.lit : 1;
    var a = p.a * lit, rs = p.rs * lit, rsh = p.rsh * lit, I0 = p.I0, iph = f * p.iph0;
    function i(v) { // corriente para un voltaje dado (bisección: la función es decreciente en I)
      if (!(iph > 0)) return 0;
      var lo = 0, hi = iph, k, m, g;
      g = function (I) { return iph - I0 * (Math.exp((v + I * rs) / a) - 1) - (v + I * rs) / rsh - I; };
      if (g(0) <= 0) return 0;
      for (k = 0; k < 60; k++) { m = (lo + hi) / 2; if (g(m) > 0) lo = m; else hi = m; }
      return (lo + hi) / 2;
    }
    var Voc = 0;
    if (iph > 0) { var lo = 0, hi = a * Math.log(iph / I0 + 1) + 1e-9, k, m; for (k = 0; k < 60; k++) { m = (lo + hi) / 2; if (iph - I0 * (Math.exp(m / a) - 1) - m / rsh > 0) lo = m; else hi = m; } Voc = (lo + hi) / 2; }
    var c = { f: f, Voc: Voc, Isc: i(0), i: i, p: p, lit: lit, a: a };
    return c;
  }
  function cell(beta, elev, light, voc0, isc0, o) { return cellF(eff(beta, elev, o && o.res) * light / 100, voc0, isc0, o); }
  function point(c, mode, R) {
    if (mode === 'volts') return { v: c.Voc, i: 0 };
    if (mode === 'amperes') return { v: 0, i: c.Isc };
    if (c.Voc <= 0) return { v: 0, i: 0 };
    var lo = 0, hi = c.Voc, k, m;
    for (k = 0; k < 60; k++) { m = (lo + hi) / 2; if (c.i(m) - m / R > 0) lo = m; else hi = m; }
    var v = (lo + hi) / 2; return { v: v, i: v / R };
  }
  function mpp(c) { // máxima potencia por búsqueda de sección áurea (la potencia tiene un solo máximo)
    if (!(c.Voc > 0)) return { v: 0, i: 0, p: 0 };
    var lo = 0, hi = c.Voc, g = 0.381966, k, x1 = lo + g * (hi - lo), x2 = hi - g * (hi - lo), f1 = x1 * c.i(x1), f2 = x2 * c.i(x2);
    for (k = 0; k < 70; k++) {
      if (f1 < f2) { lo = x1; x1 = x2; f1 = f2; x2 = hi - g * (hi - lo); f2 = x2 * c.i(x2); }
      else { hi = x2; x2 = x1; f2 = f1; x1 = lo + g * (hi - lo); f1 = x1 * c.i(x1); }
    }
    var v = (lo + hi) / 2, i = c.i(v); return { v: v, i: i, p: v * i };
  }
  // Equivalente de Thevenin/Norton de la celda visto por la carga, linealizado en el voltaje v:  Rth = −dV/dI,  Vth = V + I·Rth,  IN = Vth/Rth
  function thevenin(c, v) {
    var h = Math.max(c.Voc * 1e-4, 1e-6), v0 = Math.max(0, v - h), v1 = Math.min(c.Voc, v + h), di = (c.i(v1) - c.i(v0)) / (v1 - v0);
    var i = c.i(v), rth = di < 0 ? -1 / di : Infinity, vth = v + i * rth;
    return { v: v, i: i, rth: rth, vth: vth, iN: isFinite(rth) ? vth / rth : i };
  }
  // Diagnóstico de la medición boca abajo: ¿puede una sola luz residual explicar Voc e Isc a la vez?
  function backCheck(voc0, isc0, vMeas, iMeas, o) {
    var p = params(voc0, isc0, o && o.rs, o && o.rsh), a = p.a, fFromV = (Math.exp(vMeas / a) - 1) / (Math.exp(voc0 / a) - 1);
    var fI = iMeas / isc0, c = cellF(fI, voc0, isc0, o), vAtI = c.Voc, vCell = vAtI / p.Ns, nLit = vCell > 0 ? vMeas / vCell : p.Ns;
    return { fFromV: fFromV, fFromI: fI, vIfUniform: vAtI, iIfUniform: fFromV * isc0, Ns: p.Ns, nLit: Math.min(p.Ns, nLit), lit: Math.min(1, nLit / p.Ns), vCell: vCell };
  }
  var API = { D: D, RES: RES, VT: VT, N: N, VCELL: VCELL, eff: eff, perpBeta: perpBeta, params: params, cellF: cellF, cell: cell, point: point, mpp: mpp, thevenin: thevenin, backCheck: backCheck };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.SolviaCell = API;
})(typeof window !== 'undefined' ? window : globalThis);
