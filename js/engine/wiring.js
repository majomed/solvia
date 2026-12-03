/* Solvia · cables y protecciones: caída de tensión con la ley de Ohm, calibre y dispositivos de protección.
   Caída de tensión (ida y vuelta): ΔV = I · R,  R = ρ · 2L / A,  ρ del cobre corregida a la temperatura del conductor.
   Ampacidad requerida (criterio NEC 690.8 / NOM-001-SEDE art. 690): 125 % × 125 % × Isc = 1.56 × Isc para el lado de CC;
   125 % de la corriente nominal para CA. Se divide entre el factor de temperatura ambiente. */
(function (root) {
  'use strict';
  var S = root.Solvia = root.Solvia || {};
  var CB = root.SOLVIA_CABLES || (typeof require !== 'undefined' ? (function () { try { return require('../../data/cables.js'); } catch (e) { return null; } })() : null);
  S.setCables = function (c) { CB = c; };
  var round = S.round;
  function rho(tC) { return CB.rho20 * (1 + CB.alfa * ((tC == null ? 75 : tC) - 20)); }
  function tempFactor(tAmb) { var f = CB.factorTemp, i; for (i = 0; i < f.length; i++) if (tAmb <= f[i][0]) return f[i][1]; return f[f.length - 1][1]; }
  function nextStd(list, v) { for (var i = 0; i < list.length; i++) if (list[i] >= v) return list[i]; return list[list.length - 1]; }
  function vdrop(o) { // o: I (A), L (m, un sentido), mm2, tC
    var R = rho(o.tC) * 2 * o.L / o.mm2, dv = o.I * R; return { R: R, dv: dv, pct: o.V > 0 ? dv / o.V * 100 : null, loss: o.I * o.I * R };
  }
  /* o: I (corriente de operación para la caída), Iamp (corriente de diseño para ampacidad), V (tensión nominal del tramo), L (m),
        maxPct (caída máxima %), tAmb (°C), tC (°C del conductor) */
  function pickCable(o) {
    var fT = tempFactor(o.tAmb), need = o.Iamp / fT, chosen = null, i, why = '';
    for (i = 0; i < CB.calibres.length; i++) {
      var c = CB.calibres[i], vd = vdrop({ I: o.I, L: o.L, mm2: c.mm2, tC: o.tC, V: o.V });
      var ampOk = c.amp >= need, dvOk = vd.pct != null ? vd.pct <= o.maxPct : true;
      if (ampOk && dvOk) { chosen = { awg: c.awg, mm2: c.mm2, amp: c.amp, ampDerated: c.amp * fT, vd: vd }; break; }
    }
    var byAmp = null, byDv = null;
    for (i = 0; i < CB.calibres.length; i++) { if (!byAmp && CB.calibres[i].amp >= need) byAmp = CB.calibres[i].awg; if (!byDv && vdrop({ I: o.I, L: o.L, mm2: CB.calibres[i].mm2, tC: o.tC, V: o.V }).pct <= o.maxPct) byDv = CB.calibres[i].awg; }
    if (chosen) why = 'por ampacidad ' + byAmp + ' AWG' + ' y por caída de tensión ' + byDv + ' AWG';
    else {
      /* Ningún calibre de la tabla cumple los dos criterios (p. ej. banco de baterías lejos del inversor o una caída máxima muy baja):
         se devuelve el más grueso como referencia, marcado como NO válido, para que la interfaz y el PDF lo muestren sin fallar. */
      var big = CB.calibres[CB.calibres.length - 1], vdb = vdrop({ I: o.I, L: o.L, mm2: big.mm2, tC: o.tC, V: o.V });
      chosen = { awg: big.awg, mm2: big.mm2, amp: big.amp, ampDerated: big.amp * fT, vd: vdb, noCumple: true };
      why = 'ningún calibre de la tabla cumple a la vez la ampacidad y el límite de caída; se muestra el más grueso (' + big.awg + ' AWG) como referencia';
      return { fT: fT, need: need, cable: chosen, byAmp: byAmp, byDv: byDv, why: why, ok: false };
    }
    return { fT: fT, need: need, cable: chosen, byAmp: byAmp, byDv: byDv, why: why, ok: true };
  }
  /* Calcula todo el cableado de un diseño.
     d: { panel, ns, strings, nInverters, inverter, battery?, dist:{dc,ac,bat}, vac, tAmb, maxPctDc, maxPctAc, clipI? } */
  function design(d) {
    var p = d.panel, inv = d.inverter, dist = d.dist || {}, tAmb = d.tAmb == null ? 70 : d.tAmb, tC = 75, out = { items: [], notes: [] };
    var vStr = p.vmp != null ? p.vmp * d.ns : null, iop = p.imp != null ? p.imp : null, isc = p.isc;
    // 1) Cable de string (CC): paneles → inversor
    if (isc != null && vStr != null && dist.dc > 0) {
      var maxDc = d.maxPctDc || 2, pk = pickCable({ I: iop, Iamp: 1.25 * 1.25 * isc, V: vStr, L: dist.dc, maxPct: maxDc, tAmb: tAmb, tC: tC });
      out.dc = { L: dist.dc, I: iop, V: vStr, Iamp: 1.5625 * isc, maxPct: maxDc, pick: pk };
      if (!pk.ok) out.notes.push('Cable de CC: ningún calibre de la tabla cumple el límite de ' + maxDc + ' % con ' + dist.dc + ' m. Acorta la distancia, sube la caída permitida o divide el tendido en más strings.');
      out.items.push({ k: 'Cable de string (CC)', awg: pk.cable && pk.cable.awg, detail: dist.dc + ' m por polo · ' + round(iop, 2) + ' A · ' + round(vStr, 0) + ' V', pct: pk.cable && pk.cable.vd.pct, loss: pk.cable && pk.cable.vd.loss * d.strings, ok: pk.ok });
    } else out.notes.push('Sin datos eléctricos verificados del panel: no se calculó el cable de CC.');
    // 2) Cable de CA: inversor → tablero
    var vac = d.vac || inv.vacNom || 230, iac = inv.acVA / vac;
    if (dist.ac > 0) {
      var maxAc = d.maxPctAc || 2, pa = pickCable({ I: iac, Iamp: 1.25 * iac, V: vac, L: dist.ac, maxPct: maxAc, tAmb: Math.min(tAmb, 40), tC: tC });
      out.ac = { L: dist.ac, I: iac, V: vac, Iamp: 1.25 * iac, maxPct: maxAc, pick: pa };
      if (!pa.ok) out.notes.push('Cable de CA: ningún calibre de la tabla cumple el límite de ' + maxAc + ' % con ' + dist.ac + ' m. Acorta la distancia o sube la caída permitida.');
      out.items.push({ k: 'Cable de CA (inversor → tablero)', awg: pa.cable && pa.cable.awg, detail: dist.ac + ' m por conductor · ' + round(iac, 1) + ' A · ' + vac + ' V', pct: pa.cable && pa.cable.vd.pct, loss: pa.cable && pa.cable.vd.loss, ok: pa.ok });
    }
    // 3) Cable de batería
    if (d.battery && dist.bat > 0 && inv.bateria !== false) {
      var vb = d.battery.vNom || 48, ib = (inv.acVA / vb) * 1.0, pbk = pickCable({ I: ib, Iamp: 1.25 * ib, V: vb, L: dist.bat, maxPct: 1, tAmb: Math.min(tAmb, 40), tC: tC });
      out.bat = { L: dist.bat, I: ib, V: vb, pick: pbk };
      if (!pbk.ok) out.notes.push('Cable de baterías: ningún calibre de la tabla mantiene la caída por debajo de 1 % con ' + dist.bat + ' m. Acerca el banco al inversor o usa dos conductores en paralelo por polo.');
      out.items.push({ k: 'Cable de batería (CC)', awg: pbk.cable && pbk.cable.awg, detail: dist.bat + ' m por polo · ' + round(ib, 0) + ' A · ' + vb + ' V', pct: pbk.cable && pbk.cable.vd.pct, loss: pbk.cable && pbk.cable.vd.loss, ok: pbk.ok });
    }
    // Protecciones
    var prot = [];
    if (isc != null) {
      var fuse = nextStd(CB.fusiblesDC, 1.56 * isc), maxF = p.maxFusible, fuseOk = maxF == null || fuse <= maxF;
      prot.push({ k: 'Fusible o interruptor de string (CC)', v: fuse + ' A, ≥ ' + (d.vocCold ? Math.ceil(d.vocCold * d.ns) : '—') + ' V CC', note: (d.strings >= 3 ? 'Obligatorio con 3 o más strings en paralelo. ' : 'Con 1–2 strings el fusible de string no es obligatorio, pero se recomienda el seccionador. ') + '1.56 × Isc = ' + round(1.56 * isc, 1) + ' A' + (maxF != null ? '; máximo en serie del panel ' + maxF + ' A' + (fuseOk ? '' : ' (¡se excede!)') : '') });
      prot.push({ k: 'Seccionador de CC', v: 'Corriente ≥ ' + round(1.25 * isc * Math.min(d.strings, 2), 0) + ' A, tensión ≥ ' + (d.vocCold ? Math.ceil(d.vocCold * d.ns) : '—') + ' V', note: 'Aísla los paneles del inversor para mantenimiento.' });
      prot.push({ k: 'Protector contra sobretensiones (DPS tipo II) CC', v: 'Uc ≥ ' + (d.vocCold ? Math.ceil(d.vocCold * d.ns) : '—') + ' V', note: 'Cerca del inversor.' });
    }
    var brk = nextStd(CB.breakers, 1.25 * iac * (d.nInverters || 1));
    prot.push({ k: 'Interruptor termomagnético de CA', v: brk + ' A, 2 polos', note: '125 % × ' + round(iac, 1) + ' A = ' + round(1.25 * iac, 1) + ' A por inversor (dispositivo normalizado inmediato superior).' });
    prot.push({ k: 'Protector contra sobretensiones (DPS tipo II) CA', v: 'Uc ≥ ' + Math.round(vac * 1.1) + ' V', note: 'En el tablero.' });
    var gbrk = brk, gnd = CB.tierra.filter(function (r) { return gbrk <= r[0]; })[0] || CB.tierra[CB.tierra.length - 1];
    prot.push({ k: 'Conductor de puesta a tierra de equipos', v: gnd[1] + ' AWG (Cu)', note: 'Según el dispositivo de sobrecorriente de ' + gbrk + ' A. Verificar con la NOM-001-SEDE.' });
    if (d.battery) { var bi = (inv.acVA / (d.battery.vNom || 48)) * 1.25; prot.push({ k: 'Fusible/interruptor de batería (CC)', v: nextStd(CB.breakers, bi) + ' A, ≥ ' + (d.battery.vNom || 48) + ' V CC', note: '125 % de la corriente máxima de descarga.' }); }
    out.protections = prot;
    out.ok = out.items.every(function (i) { return i.ok; });
    return out;
  }
  S.wiring = { rho: rho, tempFactor: tempFactor, vdrop: vdrop, pickCable: pickCable, design: design, nextStd: nextStd };
  if (typeof module !== 'undefined' && module.exports) module.exports = S;
})(typeof window !== 'undefined' ? window : globalThis);
