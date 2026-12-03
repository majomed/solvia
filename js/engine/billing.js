/* Solvia · recibo de luz: tarifas escalonadas de CFE, DAC, tarifa plana, medición neta y facturación neta.
   Las tablas de tarifas están en data/tariffs.js (datos de referencia, editables). */
(function (root) {
  'use strict';
  var S = root.Solvia = root.Solvia || {};
  var T = root.SOLVIA_TARIFFS || (typeof require !== 'undefined' ? (function () { try { return require('../../data/tariffs.js'); } catch (e) { return null; } })() : null);
  S.setTariffs = function (t) { T = t; };
  var num = S.num;

  function isSummer(monthIdx, startMonth) { // startMonth 1–12; el verano dura 6 meses consecutivos
    var d = ((monthIdx + 1) - startMonth + 12) % 12; return d < 6;
  }
  // Bloques de la tarifa para un mes, con precios (sin IVA), escalados por los precios que el usuario editó.
  function blocks(sel, monthIdx) {
    var t = T.lista[sel.id]; if (!t) return null;
    var list = (t.verano && isSummer(monthIdx, num(sel.veranoInicio, T.veranoInicioDefault))) ? t.verano : t.fuera;
    var f = { b: 1, i: 1, a: 1 };
    if (sel.precios) {
      if (sel.precios.b > 0) f.b = sel.precios.b / T.precios26.b;
      if (sel.precios.i > 0) { f.i = sel.precios.i / T.precios26.i; f.a = f.i; }
    }
    return list.map(function (b) { return { kwh: b.kwh, p: b.p * f[b.t], t: b.t }; });
  }
  function excedente(sel) { return sel.precios && sel.precios.e > 0 ? sel.precios.e : T.excedente; }
  // Costo de energía (sin IVA) de kWh consumidos en un mes bajo una tarifa escalonada. Devuelve el detalle por bloque.
  function tieredCost(kwh, list, pEx) {
    var left = Math.max(0, kwh), cost = 0, det = [], i;
    for (i = 0; i < list.length; i++) { var q = Math.min(left, list[i].kwh); det.push({ t: list[i].t, kwh: q, p: list[i].p, cost: q * list[i].p }); cost += q * list[i].p; left -= q; }
    det.push({ t: 'e', kwh: left, p: pEx, cost: left * pEx }); cost += left * pEx;
    return { cost: cost, det: det };
  }
  // Recibo de un mes. kwh = kWh facturables (netos). dac = true cuando aplica DAC.
  function monthBill(kwh, sel, monthIdx, dac) {
    var ivaR = sel.iva === false ? 0 : T.iva, e, det = null;
    if (sel.id === 'plana') { var pf = num(sel.plano, 2.5); return { kwh: kwh, energy: kwh * pf, iva: 0, total: kwh * pf, det: null, tipo: 'plana' }; }
    if (dac) { var pd = sel.precioDAC > 0 ? sel.precioDAC : T.dac.precio; e = Math.max(0, kwh) * pd + T.dac.cargoFijo; return { kwh: kwh, energy: e, iva: e * ivaR, total: e * (1 + ivaR), det: null, tipo: 'DAC' }; }
    var billable = Math.max(kwh, T.consumoMinimo), r = tieredCost(billable, blocks(sel, monthIdx), excedente(sel));
    return { kwh: kwh, billable: billable, energy: r.cost, iva: r.cost * ivaR, total: r.cost * (1 + ivaR), det: r.det, tipo: 'escalonada' };
  }
  function dacApplies(monthly, sel) {
    if (sel.id === 'plana' || sel.id === 'DAC') return sel.id === 'DAC';
    var avg = S.sum(monthly) / 12; return avg > T.lista[sel.id].dac;
  }
  // Recibos del año para 12 consumos mensuales de kWh facturables.
  function yearBills(monthly, sel) {
    var dac = dacApplies(monthly, sel) || sel.id === 'DAC';
    var bills = monthly.map(function (k, m) { return monthBill(k, sel, m, dac); });
    return { bills: bills, total: S.sum(bills.map(function (b) { return b.total; })), dac: dac, avgKwh: S.sum(monthly) / 12 };
  }
  /* Liquidación anual con medición neta o facturación neta.
     imp[12], exp[12]: kWh importados de la red y exportados por mes. */
  function settle(imp, exp, scheme, sel, exportPrice) {
    var net = [], bank = 0, income = 0, m, billed = [];
    if (scheme === 'facturacion') {
      for (m = 0; m < 12; m++) { billed.push(imp[m]); income += exp[m] * num(exportPrice); }
    } else {
      for (m = 0; m < 12; m++) {
        var n = imp[m] - exp[m];
        if (n > 0) { var use = Math.min(bank, n); bank -= use; billed.push(n - use); }
        else { bank += -n; billed.push(0); }
      }
    }
    var yb = yearBills(billed, sel);
    return { billedKwh: billed, bills: yb.bills, billTotal: yb.total, income: income, net: yb.total - income, dac: yb.dac, bankEnd: bank, avgKwh: yb.avgKwh };
  }
  S.tariff = { isSummer: isSummer, blocks: blocks, tieredCost: tieredCost, monthBill: monthBill, yearBills: yearBills, settle: settle, dacApplies: dacApplies, excedente: excedente };
  if (typeof module !== 'undefined' && module.exports) module.exports = S;
})(typeof window !== 'undefined' ? window : globalThis);
