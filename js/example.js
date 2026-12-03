/* Ejemplo de aula (editable). Los consumos son supuestos de ejemplo, no mediciones. */
(function (root) {
  var EX = {
    cliente: 'Aula 301 (ejemplo)', tipo: 'Escuela o aula', correo: '', telefono: '', direccion: '', ubicacion: 'Culiacán, Sinaloa', estado: 'Sinaloa',
    lat: 24.81, hsp: 6.0, ghiMonthly: null, tilt: 15, az: 0,
    // start = hora de inicio (0–23); vacío = repartido en las 24 h
    apps: [
      { name: 'Lámpara LED 18 W', qty: 12, w: 18, h: 8, start: 8 },
      { name: 'Computadora de escritorio', qty: 10, w: 100, h: 6, start: 9 },
      { name: 'Proyector', qty: 1, w: 250, h: 5, start: 9 },
      { name: 'Ventilador de techo', qty: 4, w: 60, h: 6, start: 9 },
      { name: 'Minisplit 1 tonelada (inverter)', qty: 3, w: 900, h: 4, start: 11 },
      { name: 'Router y equipo de red', qty: 1, w: 15, h: 24, start: '' }
    ],
    profile: null,
    pr: 0.80, cover: 100, tMin: 0, tHot: 70, mode: 'red', scheme: 'medicion',
    panelId: 'lg-540', inverterId: 'gw-min5000', batteryId: 'lfp-51', autonomyH: 4, backupPct: 30, reservePct: 20,
    tarifaId: '1E', tarifaPlano: 2.5, veranoInicio: 4, iva: true, precios: null, precioDAC: null, exportPrice: 1.2,
    degr: 0.5, esc: 3, desc: 8, om: 0.5, invYear: 10,
    wire: { dc: 20, ac: 15, bat: 2, tAmb: 70, maxDc: 2, maxAc: 2 },
    costs: { estructura: 1200, cableado: 4500, mano: 8000, tramite: 3000 },
    monthSel: 5
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = EX; else root.SOLVIA_EXAMPLE = EX;
})(typeof window !== 'undefined' ? window : globalThis);
