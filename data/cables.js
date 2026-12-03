/* Conductores de cobre y protecciones normalizadas, para el cálculo de caída de tensión y calibre.
   Ampacidad: columna de 90 °C (cable fotovoltaico / THHW-2) de la tabla del NEC 310.16, base de la NOM-001-SEDE.
   Áreas: tabla 8 del NEC (mm²). Resistividad del cobre: 0.0172 Ω·mm²/m a 20 °C, coef. 0.00393 /°C.
   Confirma ampacidades y factores con la NOM-001-SEDE vigente y la ficha del fabricante del cable. */
(function (root) {
  var C = {
    fuente: 'NEC 310.16 (90 °C, Cu) y tabla 8; NOM-001-SEDE art. 690 y 310', consulta: '2026-12-01',
    rho20: 0.0172, alfa: 0.00393,
    calibres: [
      { awg: '14', mm2: 2.08, amp: 25 }, { awg: '12', mm2: 3.31, amp: 30 }, { awg: '10', mm2: 5.26, amp: 40 }, { awg: '8', mm2: 8.37, amp: 55 },
      { awg: '6', mm2: 13.3, amp: 75 }, { awg: '4', mm2: 21.2, amp: 95 }, { awg: '3', mm2: 26.7, amp: 115 }, { awg: '2', mm2: 33.6, amp: 130 },
      { awg: '1', mm2: 42.4, amp: 145 }, { awg: '1/0', mm2: 53.5, amp: 170 }, { awg: '2/0', mm2: 67.4, amp: 195 }, { awg: '3/0', mm2: 85.0, amp: 225 }, { awg: '4/0', mm2: 107, amp: 260 }
    ],
    // Factor de corrección por temperatura ambiente (NEC 310.15(B)(1), columna de 90 °C): [T máx °C, factor]
    factorTemp: [[30, 1.00], [35, 0.96], [40, 0.91], [45, 0.87], [50, 0.82], [55, 0.76], [60, 0.71], [65, 0.65], [70, 0.58], [75, 0.50], [80, 0.41]],
    // Valores normalizados de interruptores / fusibles (A)
    breakers: [10, 15, 20, 25, 30, 35, 40, 45, 50, 60, 70, 80, 90, 100, 110, 125, 150, 175, 200],
    fusiblesDC: [10, 12, 15, 20, 25, 30, 32, 40, 50, 63],
    // Conductor de puesta a tierra de equipos según el dispositivo de sobrecorriente (NEC 250.122, Cu): [A máx, AWG]
    tierra: [[15, '14'], [20, '12'], [60, '10'], [100, '8'], [200, '6']]
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = C; else root.SOLVIA_CABLES = C;
})(typeof window !== 'undefined' ? window : globalThis);
