/* Catálogo Solvia. Paneles: Syscom (syscom.mx), precios de referencia consultados en Syscom el 2026-12-01; inversores y baterías: PGI Energy (pgienergy.mx), 2026-11-30.
   Regla: nada inventado. Un campo con null = "no verificado". Paneles Syscom: precio por pieza = precio de la tarima sin IVA ÷ módulos por tarima. Inversores y baterías: la tienda no especifica el IVA.
   Las especificaciones eléctricas provienen de la hoja de datos citada en "datasheet". */
(function (root) {
  var FECHA = '2026-11-30';
  var FECHA2 = '2026-12-01';
  var PGI = 'PGI Energy';
  var SYS = 'Syscom';
  var C = {
    fecha: FECHA,
    panels: [
      { id: 'lg-540', marca: 'LONGi', modelo: 'Hi-MO X10 Light LR7-60HVHL-540M (HPBC 2.0)', w: 540, voc: 44.88, vmp: 37.11, isc: 15.25, imp: 14.55,
        coefVoc: -0.20, coefPmax: -0.26, coefIsc: 0.05, eficiencia: 23.9, dim: [1990, 1134, 30], pesoKg: 16.3, celdas: 120, maxFusible: 25, maxSistemaV: 1500,
        precio: 2498.04, precioPallet: 89929.33, palletQty: 36, iva: 'no incluido (+IVA)', proveedor: SYS, url: 'https://www.syscom.mx/principal/listadopormarca/LONGI', consulta: FECHA2, datasheet: 'https://cdn.shopify.com/s/files/1/0550/2117/4826/files/ficha-tecnica-lr760hvhl540m.pdf',
        nota: 'Precio de Syscom por pieza = tarima de 36 módulos ($89,929.33 + IVA) ÷ 36. Especificaciones de la hoja de datos LR7-60HVHL; el Voc de 44.88 V coincide con la ficha de Syscom.', verificado: 'si' },
      { id: 'lp-660', marca: 'Leapton', modelo: 'LP182*210M66QNB660W (L-TOPCon bifacial)', w: 660, voc: 51.12, vmp: null, isc: 16.10, imp: null,
        coefVoc: null, coefPmax: null, coefIsc: null, eficiencia: 24.43, dim: [2382, 1134, 30], pesoKg: 32.2, celdas: null, maxFusible: null, maxSistemaV: 1500,
        precio: 2383.43, precioPallet: 88186.89, palletQty: 37, iva: 'no incluido (+IVA)', proveedor: SYS, url: 'https://www.syscom.mx/principal/listadopormarca/LEAPTON', consulta: FECHA2, datasheet: null,
        nota: 'Precio de Syscom por pieza = tarima de 37 módulos ($88,186.89 + IVA) ÷ 37. Syscom indica Voc 51.12 V; Isc, eficiencia y dimensiones vienen del distribuidor Ahlsell. Faltan Vmp e Imp, por eso no se puede verificar el arreglo en serie.', verificado: 'no' },
      { id: 'lg-645', marca: 'LONGi', modelo: 'Hi-MO X10 Explorer LR7-72HVH-645M (HPBC 2.0)', w: 645, voc: 53.80, vmp: 44.46, isc: 15.21, imp: 14.51,
        coefVoc: -0.20, coefPmax: -0.26, coefIsc: 0.05, eficiencia: 23.9, dim: [2382, 1134, 30], pesoKg: 28.5, celdas: 144, maxFusible: 25, maxSistemaV: 1500,
        precio: 2291.36, precioPallet: 82489.05, palletQty: 36, iva: 'no incluido (+IVA)', proveedor: SYS, url: 'https://www.syscom.mx/principal/listadopormarca/LONGI', consulta: FECHA2, datasheet: 'https://cdn.enfsolar.com/z/pp/2026/4/vqg0249zdg/lr7-72hvh.pdf',
        nota: 'Precio de Syscom por pieza = tarima de 36 módulos ($82,489.05 + IVA) ÷ 36. Especificaciones de la hoja de datos LR7-72HVH.', verificado: 'si' },
      { id: 'lp-730', marca: 'Leapton', modelo: 'LP210*210M66NB730W (TOPCon bifacial)', w: 730, voc: 49.4, vmp: null, isc: 18.74, imp: null,
        coefVoc: null, coefPmax: null, coefIsc: null, eficiencia: null, dim: null, pesoKg: null, celdas: 132, maxFusible: null, maxSistemaV: null,
        precio: 2357.30, precioPallet: 80148.23, palletQty: 34, iva: 'no incluido (+IVA)', proveedor: SYS, url: 'https://www.syscom.mx/principal/listadopormarca/LEAPTON', consulta: FECHA2, datasheet: null,
        nota: 'Precio de Syscom por pieza = tarima de 34 módulos ($80,148.23 + IVA) ÷ 34. Syscom indica Voc 49.4 V; Isc 18.74 A viene de un listado de otra tienda. No se encontró una hoja de datos de 730 W, así que Vmp e Imp no están verificados.', verificado: 'no' },
      { id: 'lg-645d', marca: 'LONGi', modelo: 'Hi-MO X10 Anti-Dust LR7-72HVHF-645M', w: 645, voc: 53.80, vmp: 44.46, isc: 15.21, imp: 14.51,
        coefVoc: -0.20, coefPmax: -0.26, coefIsc: 0.05, eficiencia: 23.9, dim: [2382, 1134, 30], pesoKg: null, celdas: 144, maxFusible: 25, maxSistemaV: 1500,
        precio: 2289.12, precioPallet: 80119.18, palletQty: 35, iva: 'no incluido (+IVA)', proveedor: SYS, url: 'https://www.syscom.mx/principal/listadopormarca/LONGI', consulta: FECHA2, datasheet: 'https://cdn.enfsolar.com/z/pp/2026/4/vqg0249zdg/lr7-72hvh.pdf',
        nota: 'Precio de Syscom por pieza = tarima de 35 módulos ($80,119.18 + IVA) ÷ 35. Syscom indica Voc 53.8 V; el resto de los valores eléctricos son los del LR7-72HVH-645M (misma potencia y plataforma). Confirmar con la ficha de la versión Anti-Dust.', verificado: 'parcial' },
      { id: 'lp-620', marca: 'Leapton', modelo: 'LP182*210M66NB620WBLK (TOPCon bifacial, marco negro)', w: 620, voc: 49.75, vmp: 41.06, isc: 15.93, imp: 15.10,
        coefVoc: -0.25, coefPmax: -0.30, coefIsc: 0.046, eficiencia: 22.95, dim: [2382, 1134, 30], pesoKg: 33.5, celdas: 132, maxFusible: 25, maxSistemaV: 1500,
        precio: 2049.59, precioPallet: 75834.75, palletQty: 37, iva: 'no incluido (+IVA)', proveedor: SYS, url: 'https://www.syscom.mx/principal/listadopormarca/LEAPTON', consulta: FECHA2, datasheet: 'https://www.ahlsell.se/external-assets/Documents/67/64/AssetDocument83596764.pdf',
        nota: 'Precio de Syscom por pieza = tarima de 37 módulos ($75,834.75 + IVA) ÷ 37. Syscom indica Voc 49.75 V; Vmp, Isc e Imp son de la hoja de la serie LP182*210M66NB 610–630 W (marco plateado). Confirmar con la ficha de la versión negra.', verificado: 'parcial' }
    ],
    inverters: [
      { id: 'gw-min5000', tipo: 'red', marca: 'Growatt', modelo: 'MIN 5000TL-X2', acKw: 5.0, acVA: 5000, fases: 1, vacNom: 230, mppt: 2, stringsPorMppt: 1,
        vdcMax: 550, vMppMin: 80, vMppMax: 550, vArranque: 100, iMaxMppt: 12.5, iscMaxMppt: 16, pvMaxW: 7000, bateria: false, vBatMin: null, vBatMax: null,
        precio: 13508.43, proveedor: PGI, url: 'https://www.pgienergy.mx/inversores-solares/', consulta: FECHA, datasheet: 'https://cdn.shopify.com/s/files/1/0259/7486/5967/files/MIN_2.5-6K_TL-X.pdf', verificado: 'parcial',
        nota: 'Valores de la hoja de datos de la familia MIN 2.5–6K TL-X (el modelo de la tienda es X2); confirmar la ficha del X2.' },
      { id: 'gw-min6000', tipo: 'red', marca: 'Growatt', modelo: 'MIN 6000TL-X2', acKw: 6.0, acVA: 6000, fases: 1, vacNom: 230, mppt: 2, stringsPorMppt: 1,
        vdcMax: 550, vMppMin: 80, vMppMax: 550, vArranque: 100, iMaxMppt: 12.5, iscMaxMppt: 16, pvMaxW: 8100, bateria: false, vBatMin: null, vBatMax: null,
        precio: 15784.31, proveedor: PGI, url: 'https://www.pgienergy.mx/inversores-solares/', consulta: FECHA, datasheet: 'https://cdn.shopify.com/s/files/1/0259/7486/5967/files/MIN_2.5-6K_TL-X.pdf', verificado: 'parcial',
        nota: 'Valores de la hoja de datos de la familia MIN 2.5–6K TL-X; confirmar la ficha del X2.' },
      { id: 'hw-6ktl', tipo: 'hibrido', marca: 'Huawei', modelo: 'SUN2000-6KTL-L1', acKw: 6.0, acVA: 6000, fases: 1, vacNom: 240, mppt: 2, stringsPorMppt: 1,
        vdcMax: 600, vMppMin: 90, vMppMax: 560, vArranque: 100, iMaxMppt: 12.5, iscMaxMppt: 18, pvMaxW: 9000, bateria: true, vBatMin: 350, vBatMax: 560,
        precio: 16768.07, proveedor: PGI, url: 'https://www.pgienergy.mx/inversores-solares/', consulta: FECHA,
        datasheet: 'https://solar.huawei.com/admin/asset/v1/pro/view/fc2bdc8911d8462dbc1a88dae66314cc.pdf', verificado: 'si',
        nota: 'Acepta baterías de alto voltaje (Huawei Smart ESS 5–30 kWh, 350–560 V, 5 kW de carga/descarga).' },
      { id: 'gw-spf3000', tipo: 'aislado', marca: 'Growatt', modelo: 'SPF 3000TL LVM-48P', acKw: 3.0, acVA: 3000, fases: 1, vacNom: 120, mppt: 1, stringsPorMppt: 1,
        vdcMax: null, vMppMin: null, vMppMax: null, vArranque: null, iMaxMppt: null, iscMaxMppt: null, pvMaxW: null, bateria: true, vBatMin: null, vBatMax: null,
        precio: 17941.46, proveedor: PGI, url: 'https://www.pgienergy.mx/inversores-solares/', consulta: FECHA, datasheet: null, verificado: 'parcial',
        nota: 'Inversor-cargador off-grid de baja tensión (batería 48 V). Límites de entrada fotovoltaica (Vdc, MPPT, corriente) no verificados: la verificación de strings queda como no verificable.' }
    ],
    batteries: [
      { id: 'pyl-us5000', marca: 'Pylontech', modelo: 'US5000', quimica: 'LiFePO4', vNom: 48, ah: 100, kwh: 4.8, dod: 95, eficiencia: 95, ciclos: 6000, tension: 'baja',
        precio: 32302.76, proveedor: PGI, url: 'https://www.pgienergy.mx/baterias-solares/', consulta: FECHA, datasheet: null, verificado: 'parcial',
        nota: 'Capacidad nominal 48 V / 100 Ah (4.8 kWh). DoD y eficiencia típicas del fabricante; verificar.' },
      { id: 'lfp-51', marca: 'Genérica LFP', modelo: 'LFP 51.2 V 100 Ah (6,000 ciclos)', quimica: 'LiFePO4', vNom: 51.2, ah: 100, kwh: 5.12, dod: 90, eficiencia: 95, ciclos: 6000, tension: 'baja',
        precio: 17089.00, proveedor: PGI, url: 'https://www.pgienergy.mx/baterias-solares/', consulta: FECHA, datasheet: null, verificado: 'parcial',
        nota: 'DoD 90 % y 6,000 ciclos según el título del producto en la tienda (el valor de ciclos se usa para estimar cuándo reemplazar la batería).' },
      { id: 'hw-luna7', marca: 'Huawei', modelo: 'LUNA2000-7-E1 (6.9 kWh)', quimica: 'LiFePO4', vNom: null, ah: null, kwh: 6.9, dod: 100, eficiencia: 95, ciclos: 6000, tension: 'alta',
        precio: 73343.50, proveedor: PGI, url: 'https://www.pgienergy.mx/baterias-solares/', consulta: FECHA, datasheet: null, verificado: 'parcial',
        nota: 'Alta tensión. Requiere módulo de potencia LUNA2000-10KW-C1 (precio de tienda $37,703.11 MXN); compatibilidad exacta con el SUN2000-6KTL-L1 no verificada. DoD y eficiencia sin verificar.' }
    ],
    extras: { luna_power: { nombre: 'Módulo de potencia Huawei LUNA2000-10KW-C1', precio: 37703.11 } }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = C; else root.SOLVIA_CATALOG = C;
})(typeof window !== 'undefined' ? window : globalThis);
