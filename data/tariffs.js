/* Tarifas domésticas de CFE (escalonadas) y DAC. Datos de REFERENCIA: verifica los tuyos en el recibo.
   - Tamaños de bloque y límites DAC: Diario Oficial de la Federación, acuerdo de tarifas domésticas (dof.gob.mx, nota 5506179).
   - Precios fuera de verano y de la Tarifa 1 (jun-2026): básico 1.125, intermedio 1.369, excedente 4.004 MXN/kWh (Uno TV, 2026; consumo mínimo 25 kWh/mes).
   - Precios de verano: el DOF publica precios más bajos que los de fuera de verano. Como no se encontró la tabla vigente, el precio de verano
     se ESTIMA como (precio DOF del bloque) × (precio 2026 ÷ precio DOF del mismo tipo de bloque). Es una estimación, no un dato oficial.
   - DAC: la CFE publica precios regionales de ≈4 a 7 MXN/kWh; aquí se usa un valor único editable. El cargo fijo es de referencia. */
(function (root) {
  var P26 = { b: 1.125, i: 1.369, e: 4.004 }, PDOF = { b: 0.793, i: 0.956, e: 2.802 };
  var K = { b: P26.b / PDOF.b, i: P26.i / PDOF.i, e: P26.e / PDOF.e };
  // bloque: [kWh del bloque, tipo ('b' básico, 'i' intermedio, 'a' intermedio alto), precio DOF de verano]
  function V(a) { return a.map(function (x) { return { kwh: x[0], t: x[1], pDof: x[2] }; }); }
  var FUERA = function (b, i) { return [{ kwh: b, t: 'b' }, { kwh: i, t: 'i' }]; };
  var LISTA = {
    '1':  { nombre: 'Tarifa 1', dac: 250, verano: null, fuera: FUERA(75, 65) },
    '1A': { nombre: 'Tarifa 1A', dac: 300, verano: V([[100, 'b', 0.697], [50, 'i', 0.822]]), fuera: FUERA(75, 75) },
    '1B': { nombre: 'Tarifa 1B', dac: 400, verano: V([[125, 'b', 0.697], [100, 'i', 0.822]]), fuera: FUERA(75, 100) },
    '1C': { nombre: 'Tarifa 1C', dac: 850, verano: V([[150, 'b', 0.697], [150, 'i', 0.822], [150, 'a', 1.050]]), fuera: FUERA(75, 100) },
    '1D': { nombre: 'Tarifa 1D', dac: 1000, verano: V([[175, 'b', 0.697], [225, 'i', 0.822], [200, 'a', 1.050]]), fuera: FUERA(75, 125) },
    '1E': { nombre: 'Tarifa 1E', dac: 2000, verano: V([[300, 'b', 0.583], [450, 'i', 0.726], [150, 'a', 0.948]]), fuera: FUERA(75, 125) },
    '1F': { nombre: 'Tarifa 1F', dac: 2500, verano: V([[300, 'b', 0.583], [900, 'i', 0.726], [1300, 'a', 1.768]]), fuera: FUERA(75, 125) }
  };
  // Precios 2026 por bloque (MXN/kWh, sin IVA)
  Object.keys(LISTA).forEach(function (id) {
    var T = LISTA[id];
    T.fuera.forEach(function (b) { b.p = P26[b.t]; });
    if (T.verano) T.verano.forEach(function (b) { b.p = b.pDof * (b.t === 'b' ? K.b : K.i); });
  });
  var T = {
    fuente: 'DOF (bloques y límites DAC) + precios CFE junio 2026 (Uno TV); verano estimado', consulta: '2026-12-01',
    precios26: P26, preciosDof: PDOF, factorVerano: K, excedente: P26.e,
    lista: LISTA, iva: 0.16, consumoMinimo: 25,
    dac: { precio: 5.5, cargoFijo: 19.78, nota: 'La CFE publica precios DAC regionales de ≈4 a 7 MXN/kWh; 5.50 es un valor de referencia editable. Cargo fijo de referencia.' },
    veranoInicioDefault: 4, // abril (el verano dura 6 meses consecutivos; depende de la localidad)
    nota: 'Datos de referencia. Para un cálculo exacto captura los precios y límites de tu recibo (Tarifa, bloques y DAC).'
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T; else root.SOLVIA_TARIFFS = T;
})(typeof window !== 'undefined' ? window : globalThis);
