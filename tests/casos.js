/* Solvia · casos de prueba con resultado calculado a mano.
   Cada caso lleva el cálculo paso a paso en el comentario; el motor tiene que dar el mismo número (con una tolerancia que se indica).
   Ejecutar:   node tests/casos.js        (necesita Node 14 o más nuevo; no instala nada)                                              */
'use strict';
const { S, C, T, EX } = require('./load.js');
const Cell = require('../js/sim/cell.js');

let fallos = 0, total = 0;
function igual(nombre, obtenido, esperado, tol) { // tol: error relativo (por defecto 0.1 %); si esperado es 0 se usa error absoluto
  total++;
  const err = esperado === 0 ? Math.abs(obtenido) : Math.abs(obtenido - esperado) / Math.abs(esperado);
  const ok = err <= (tol == null ? 0.001 : tol);
  if (!ok) fallos++;
  console.log('  ' + (ok ? 'OK ' : 'MAL') + '  ' + nombre + ': motor ' + (+obtenido).toPrecision(7) + ' · a mano ' + (+esperado).toPrecision(7));
}
function verdad(nombre, cond) { total++; if (!cond) fallos++; console.log('  ' + (cond ? 'OK ' : 'MAL') + '  ' + nombre); }
function caso(titulo, f) { console.log('\n' + titulo); f(); }

/* 1 ─ Consumo diario del aula (ejemplo del proyecto).
   Lámparas 12×18 W×8 h = 1,728 Wh · computadoras 10×100×6 = 6,000 · proyector 1×250×5 = 1,250 · ventiladores 4×60×6 = 1,440 ·
   minisplit 3×900×4 = 10,800 · router 1×15×24 = 360   →   21,578 Wh = 21.578 kWh/día.   Potencia conectada = 216+1000+250+240+2700+15 = 4,421 W.
   A las 11 h están encendidos todos los equipos: el perfil de 24 horas vale 4.421 kW y la suma de las 24 horas es el consumo diario. */
caso('Caso 1 · Consumo diario y perfil de 24 horas', () => {
  const L = S.loads(EX.apps);
  igual('kWh/día', L.dailyKwh, 21.578, 1e-9);
  igual('kWh/mes (×30)', L.monthlyKwh, 647.34, 1e-9);
  igual('potencia conectada (W)', L.connectedW, 4421, 1e-9);
  igual('pico a las 11 h (kW)', L.hourly[11], 4.421, 1e-9);
  igual('suma de las 24 horas (kWh)', L.hourly.reduce((a, b) => a + b, 0), 21.578, 1e-9);
});

/* 2 ─ Geometría solar en Culiacán (24.81 °N).
   21 de junio (n = 172): δ = 23.45·sen(360·(284+172)/365) = 23.4498°. Mediodía solar: elevación = 90 − φ + δ = 90 − 24.81 + 23.4498 = 88.640°.
   Ángulo de puesta de sol: ωs = arccos(−tan φ·tan δ) = arccos(−0.46228 × 0.43377) = 101.567° → día de 2·ωs/15 = 13.542 h.
   21 de diciembre (n = 355): δ = −23.4498°, elevación al mediodía = 41.740°, ωs = 78.433° → día de 10.458 h.
   Irradiación fuera de la atmósfera H0 = (24/π)·Gsc·E0·(cos φ cos δ sen ωs + (π·ωs/180) sen φ sen δ), con Gsc = 1.367 kW/m² y E0 = 1 + 0.033·cos(360 n/365):
   junio 11.234 kWh/m²·día (E0 = 0.96754) · diciembre 6.332 (E0 = 1.03251). */
caso('Caso 2 · Posición del sol y duración del día (lat 24.81 °N)', () => {
  const lat = 24.81, sol = S.solar;
  igual('declinación 21 jun (°)', sol.decl(172), 23.4498, 1e-5);
  igual('elevación al mediodía 21 jun (°)', sol.sunPos(lat, 172, 12).elev, 88.6398, 1e-5);
  igual('elevación al mediodía 21 dic (°)', sol.sunPos(lat, 355, 12).elev, 41.7402, 1e-5);
  igual('puesta de sol 21 jun (°)', sol.sunset(lat, sol.decl(172)), 101.567, 1e-5);
  igual('duración del día 21 dic (h)', 2 * sol.sunset(lat, sol.decl(355)) / 15, 10.458, 1e-4);
  igual('H0 21 jun (kWh/m²·día)', sol.h0(lat, 172), 11.234, 5e-4);
  igual('H0 21 dic (kWh/m²·día)', sol.h0(lat, 355), 6.332, 5e-4);
  verdad('al amanecer y al atardecer el sol está en el horizonte (elev ≈ 0 a ωs)', Math.abs(sol.sunPos(lat, 172, 12 + 101.567 / 15).elev) < 0.01);
});

/* 3 ─ Strings del arreglo. Panel LONGi 540 W: Voc 44.88 V, Vmp 37.11 V, coeficiente de Voc −0.20 %/°C. Inversor MIN 5000TL-X2: Vdc máx 550 V, MPPT mín 80 V, arranque 100 V.
   Voc en frío (0 °C) = 44.88·(1 + 0.002·(25 − 0)) = 47.124 V → máximo en serie = floor(550/47.124) = 11 (11×47.124 = 518.4 V; 12×47.124 = 565.5 V > 550).
   Vmp en calor (70 °C) = 37.11·(1 − 0.002·(70 − 25)) = 33.770 V → mínimo en serie = ceil(máx(80 V del MPPT, 100 V de arranque)/33.770) = ceil(2.96) = 3.
   Con 8 paneles: Voc frío del string = 8×47.124 = 376.99 V ≤ 550 V y Vmp = 8×37.11 = 296.88 V dentro de 80–550 V.
   Con 540 W y 6.361 HSP en el panel: kWp requerido = 21.578/(6.361×0.80) = 4.241 kWp → ceil(4,241 W/540 W) = 8 paneles. */
caso('Caso 3 · Strings, tensiones y número de paneles', () => {
  const pan = C.panels.find(p => p.id === 'lg-540'), inv = C.inverters.find(i => i.id === 'gw-min5000');
  const o = S.stringOptions(pan, inv, 8, 0, 70);
  igual('Voc en frío por panel (V)', o.vocCold, 47.124, 1e-6);
  igual('Vmp en calor por panel (V)', o.vmpHot, 33.7701, 1e-6);
  igual('máximo de paneles en serie', o.nsMax, 11, 0);
  igual('mínimo de paneles en serie', o.nsMin, 3, 0);
  const R = S.compute(EX, C);
  igual('paneles del diseño', R.layout.nPanels, 8, 0);
  igual('Voc frío del string de 8 (V)', 8 * o.vocCold, 376.992, 1e-6);
  igual('kWp requerido', R.sizing.kWpReq, 21.578 / (R.sizing.hspUsed * 0.80), 1e-9);
  igual('potencia instalada (kWp)', R.layout.kWp, 4.32, 1e-9);
});

/* 4 ─ Recibo escalonado de CFE (Tarifa 1E, enero = fuera de verano; bloques de 75 kWh básico y 125 kWh intermedio; excedente al resto).
   300 kWh: 75×1.125 = 84.375 · 125×1.369 = 171.125 · (300−75−125) = 100 kWh × 4.004 = 400.40   →   energía 655.90 MXN; IVA 16 % = 104.944; total 760.844 MXN.
   DAC: 500 kWh × 5.50 = 2,750.00 + cargo fijo 19.78 = 2,769.78; IVA 443.1648 → 3,212.9448 MXN.
   La tarifa 1E pasa a DAC si el promedio de 12 meses supera 2,000 kWh/mes: promedio 2,100 → DAC; 1,900 → no. */
caso('Caso 4 · Recibo escalonado, DAC y umbral', () => {
  const sel = { id: '1E', iva: true, veranoInicio: 4 };
  const b = S.tariff.monthBill(300, sel, 0, false);
  igual('energía 300 kWh en enero (MXN)', b.energy, 655.9, 1e-9);
  igual('total con IVA (MXN)', b.total, 760.844, 1e-9);
  igual('kWh del bloque excedente', b.det.find(x => x.t === 'e').kwh, 100, 1e-9);
  const d = S.tariff.monthBill(500, { id: 'DAC', iva: true }, 0, true);
  igual('DAC 500 kWh con IVA (MXN)', d.total, 3212.9448, 1e-9);
  verdad('promedio 2,100 kWh/mes → DAC', S.tariff.dacApplies(Array(12).fill(2100), sel) === true);
  verdad('promedio 1,900 kWh/mes → no DAC', S.tariff.dacApplies(Array(12).fill(1900), sel) === false);
});

/* 5 ─ Caída de tensión y calibre (ley de Ohm).
   Resistividad del cobre a 75 °C: ρ = 0.0172·(1 + 0.00393·(75 − 20)) = 0.020918 Ω·mm²/m.
   Tramo de CC: I = 14.55 A, 20 m (ida y vuelta = 40 m), 8 AWG = 8.37 mm²:  R = 0.020918×40/8.37 = 0.099965 Ω;  ΔV = I·R = 1.4545 V = 0.4899 % de 296.88 V.
   Ampacidad: 1.25×1.25×15.25 A = 23.83 A; con cable a 70 °C el factor es 0.58 → se necesitan 41.08 A: 10 AWG (40 A) no alcanza, 8 AWG (55 A) sí → 8 AWG.
   Tramo de CA: I = 5,000/230 = 21.739 A, 15 m, 12 AWG = 3.31 mm²: R = 0.020918×30/3.31 = 0.18959 Ω; ΔV = 4.1215 V = 1.792 % de 230 V. */
caso('Caso 5 · Caída de tensión y calibre del cable', () => {
  igual('resistividad a 75 °C', S.wiring.rho(75), 0.02091778, 1e-6);
  const v = S.wiring.vdrop({ I: 14.55, L: 20, mm2: 8.37, tC: 75, V: 296.88 });
  igual('R del tramo de CC (ohm)', v.R, 0.099965, 1e-4);
  igual('ΔV del tramo de CC (V)', v.dv, 1.4545, 1e-4);
  igual('caída de CC (%)', v.pct, 0.4899, 1e-3);
  const pick = S.wiring.pickCable({ I: 14.55, Iamp: 1.25 * 1.25 * 15.25, V: 296.88, L: 20, maxPct: 2, tAmb: 70, tC: 75 });
  igual('corriente de diseño ÷ factor de temperatura (A)', pick.need, 23.828125 / 0.58, 1e-6);
  verdad('calibre de CC = 8 AWG', pick.cable.awg === '8');
  const R = S.compute(EX, C);
  verdad('el cotizador da 8 AWG en CC y 12 AWG en CA', R.wiring.dc.pick.cable.awg === '8' && R.wiring.ac.pick.cable.awg === '12');
  igual('caída de CA (%)', R.wiring.ac.pick.cable.vd.pct, 1.792, 1e-3);
});

/* 6 ─ Finanzas. Inversión 1,000, ahorro de 300 al año durante 5 años, tasa 10 %, sin degradación ni aumento de tarifa ni mantenimiento.
   Factor de anualidad = (1 − 1.1⁻⁵)/0.10 = 3.790787 → VPN = −1,000 + 300×3.790787 = 137.236.
   TIR: 300×(1 − (1+r)⁻⁵)/r = 1,000 → r = 15.238 %.   Retorno simple = 1,000/300 = 3.333 años.
   Costo nivelado con 1,000 kWh/año: costos en valor presente 1,000 ÷ energía en valor presente (1,000×3.790787) = 0.26380 MXN/kWh.
   Si se agrega un reemplazo de 100 en el año 2, el VPN baja 100/1.1² = 82.645. */
caso('Caso 6 · VPN, TIR, retorno y costo nivelado', () => {
  const base = { invest: 1000, saving1: 300, years: 5, degr: 0, esc: 0, om: 0, disc: 10, prodYear1: 1000 };
  const c = S.cashflow(base);
  igual('VPN', c.npv, 137.2360, 1e-6);
  igual('TIR', c.irr, 0.152382, 1e-5);
  igual('retorno simple (años)', c.payback, 1000 / 300, 1e-9);
  igual('costo nivelado (MXN/kWh)', c.lcoe, 0.263797, 1e-5);
  const r = S.cashflow(Object.assign({}, base, { repl: [{ year: 2, cost: 100, what: 'reemplazo' }] }));
  igual('baja del VPN por el reemplazo del año 2', c.npv - r.npv, 82.6446, 1e-5);
  const R = S.compute(EX, C);
  verdad('el ejemplo incluye el reemplazo del inversor en el año 10', R.repl.some(x => x.year === 10));
});

/* 7 ─ Baterías y balance de energía.
   Híbrido con LFP 51.2 V 100 Ah (5.12 kWh, DoD 90 %, eficiencia 95 %), 21.578 kWh/día, 30 % respaldado, 4 h de autonomía:
   potencia promedio = 21.578×0.30/24 = 0.2697 kW → energía necesaria = 0.2697×4/0.95 = 1.1356 kWh; útil por módulo = 5.12×0.90 = 4.608 kWh → ceil(0.2465) = 1 módulo.
   Balance en cada hora: lo que produce el sol = autoconsumo + a baterías + exportado + recortado; lo que se consume = autoconsumo + de baterías + comprado + sin cubrir. */
caso('Caso 7 · Dimensionamiento de baterías y balance de energía', () => {
  const bat = C.batteries.find(b => b.id === 'lfp-51');
  const b = S.sizeBattery({ battery: bat, dailyKwh: 21.578, backupPct: 30, autonomyH: 4, connectedW: 4421 });
  igual('potencia promedio respaldada (kW)', b.avgKw, 0.269725, 1e-6);
  igual('energía necesaria (kWh)', b.needKwh, 1.13568, 1e-4);
  igual('energía útil por módulo (kWh)', b.usableEach, 4.608, 1e-9);
  igual('módulos', b.n, 1, 0);
  const h = S.scenarios(EX, C, ['hibrido'])[0].R.sim.year;
  igual('producción = autoconsumo + baterías + exportado + recorte', h.pv, h.direct + h.toBat + h.exp + h.curt, 1e-6);
  igual('consumo = autoconsumo + descarga + compra + sin cubrir', h.load, h.direct + h.fromBat + h.imp + h.unmet, 1e-6);
  const g = S.compute(EX, C).sim.year;
  igual('red: producción = autoconsumo + exportado + recorte', g.pv, g.direct + g.exp + g.curt, 1e-6);
});

/* 8 ─ Celda solar: Thevenin y máxima transferencia de potencia, y la lectura boca abajo.
   En el punto de máxima potencia dP/dV = 0 → I + V·dI/dV = 0 → Rth = −dV/dI = Vmp/Imp (exacto). Entonces Vth = V + I·Rth = 2·Vmp e IN = Vth/Rth = 2·Imp.
   Con Voc = 20.03 V, Isc = 23 mA y Rs = 10 ohm la celda da Vmp = 16.75 V, Imp = 21.55 mA → carga óptima Vmp/Imp = 776.9 ohm.
   Boca abajo (medición: Voc = 8.95 V, Isc = 9 mA). Con a = N·Ns·VT = 1.3×33×0.02585 = 1.10897 V:
   luz residual que explica el Voc: f = e^((8.95 − 20.03)/a) = 4.58×10⁻⁵ → Isc = 4.58×10⁻⁵×23 mA = 1.05×10⁻⁶ A (el 1×10⁻⁶ A del simulador, 8,500 veces menos que los 9 mA medidos).
   Luz que explica los 9 mA: f = 9/23 = 0.3913 → Voc = 20.03 + a·ln(0.3913) = 20.03 − 1.04 = 18.99 V (no los 8.95 V medidos). Una sola luz no explica las dos lecturas. */
caso('Caso 8 · Equivalente de Thevenin y lectura boca abajo', () => {
  const c = Cell.cellF(1, 20.03, 0.023, { rs: 10 }), m = Cell.mpp(c), th = Cell.thevenin(c, m.v);
  igual('carga de máxima transferencia = Vmp/Imp (ohm)', th.rth, m.v / m.i, 1e-3);
  igual('Vth = 2·Vmp (V)', th.vth, 2 * m.v, 1e-3);
  igual('IN = 2·Imp (A)', th.iN, 2 * m.i, 1e-3);
  igual('Rth (ohm)', th.rth, 776.9, 2e-3);
  const bc = Cell.backCheck(20.03, 0.023, 8.95, 0.009, { rs: 10 });
  igual('Isc que predice la luz del Voc (A)', bc.iIfUniform, 1.05e-6, 0.02);
  igual('luz necesaria para 9 mA', bc.fFromI, 9 / 23, 1e-9);
  igual('Voc con esa luz (V)', bc.vIfUniform, 18.989, 1e-3);
  verdad('la lectura medida es miles de veces mayor que la predicha', 0.009 / bc.iIfUniform > 5000);
  verdad('la hipótesis de iluminación parcial deja menos de la mitad de las celdas encendidas', bc.lit < 0.5 && bc.nLit > 1);
});

console.log('\n' + (total - fallos) + ' de ' + total + ' comprobaciones correctas' + (fallos ? ' · ' + fallos + ' FALLARON' : ''));
process.exit(fallos ? 1 : 0);
