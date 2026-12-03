/* Solvia · catálogo de equipos: precios editables guardados en este navegador. */
(function () {
  'use strict';
  var CAT = window.SOLVIA_CATALOG, CH = window.SolviaCharts, U = window.SolviaUI, esc = U.esc, mxn = U.mxn, PKEY = 'solvia_prices_v1', tab = 'panels';
  function applyPrices() {
    var ov = U.load(PKEY) || {};
    ['panels', 'inverters', 'batteries'].forEach(function (g) { CAT[g].forEach(function (it) { if (it._orig == null) { it._orig = it.precio; it._consulta = it.consulta; } it.precio = ov[it.id] != null ? ov[it.id].p : it._orig; it.consulta = ov[it.id] != null ? ov[it.id].d + ' (editado por ti)' : it._consulta; }); });
  }
  function specList(kind, it) {
    var r = [];
    function p(l, v, u) { r.push([l, v == null ? '<span style="color:#8A5A00;font-weight:600">no verificado</span>' : esc(v) + (u ? ' ' + u : '')]); }
    if (kind === 'panels') { p('Potencia', it.w, 'W'); p('Voc / Vmp', it.voc != null ? it.voc + ' / ' + (it.vmp != null ? it.vmp : 'sin verificar') : null, 'V'); p('Isc / Imp', it.isc != null ? it.isc + ' / ' + (it.imp != null ? it.imp : 'sin verificar') : null, 'A'); p('Coef. Voc', it.coefVoc, '%/°C'); p('Eficiencia', it.eficiencia, '%'); p('Dimensiones', it.dim ? it.dim.join(' × ') : null, 'mm'); p('Peso', it.pesoKg, 'kg'); }
    if (kind === 'inverters') { p('Tipo', { red: 'Conectado a red', hibrido: 'Híbrido', aislado: 'Aislado' }[it.tipo]); p('Potencia AC', it.acKw, 'kW'); p('Vdc máx.', it.vdcMax, 'V'); p('Rango MPPT', it.vMppMin != null ? it.vMppMin + '–' + it.vMppMax : null, 'V'); p('Entrada máx. / MPPT', it.iMaxMppt, 'A'); p('Isc máx. / MPPT', it.iscMaxMppt, 'A'); p('MPPT', it.mppt); if (it.bateria) p('Batería', it.vBatMin != null ? it.vBatMin + '–' + it.vBatMax : null, 'V'); }
    if (kind === 'batteries') { p('Química', it.quimica); p('Tensión', it.vNom, 'V'); p('Capacidad', it.ah, 'Ah'); p('Energía', it.kwh, 'kWh'); p('DoD', it.dod, '%'); p('Eficiencia', it.eficiencia, '%'); p('Ciclos', it.ciclos); }
    return '<dl>' + r.map(function (x) { return '<dt>' + x[0] + '</dt><dd>' + x[1] + '</dd>'; }).join('') + '</dl>';
  }
  function render() {
    var el = document.getElementById('catalogo-lista'); if (!el) return;
    var label = { panels: 'Paneles', inverters: 'Inversores', batteries: 'Baterías' }, ill = tab === 'panels' ? 'panel' : tab === 'inverters' ? 'inverter' : 'battery';
    var tabs = Object.keys(label).map(function (k) { return '<button type="button" data-ctab="' + k + '" aria-pressed="' + (k === tab) + '">' + label[k] + ' (' + CAT[k].length + ')</button>'; }).join('');
    el.innerHTML = '<div class="tabs" role="group" aria-label="Tipo de producto">' + tabs + '</div><div class="cgrid">' + CAT[tab].map(function (it) {
      var edited = /editado/.test(it.consulta);
      return '<article class="cprod"><div class="ph">' + CH.product(ill) + (it.foto ? '<img src="' + esc(it.foto) + '" alt="Foto de ' + esc(it.modelo) + '" loading="lazy" style="position:absolute;inset:8px;margin:auto;background:#fff;border-radius:10px">' : '') + '</div>' +
        '<div class="brand">' + esc(it.marca) + '</div><h4>' + esc(it.modelo) + '</h4>' + (it.verificado === 'si' ? '<span class="bd ok" style="align-self:flex-start">Ficha verificada</span>' : it.verificado === 'no' ? '<span class="bd fail" style="align-self:flex-start">No verificado</span>' : '<span class="bd nv" style="align-self:flex-start">Verificación parcial</span>') +
        specList(tab, it) + '<div class="price">' + (it.precio == null ? 'Sin precio' : mxn(it.precio) + ' <small style="font:500 14px var(--sans);color:var(--ink-2)">MXN</small>') + '</div>' +
        '<div class="meta">Proveedor: ' + esc(it.proveedor) + '<br>Precio consultado: ' + esc(it.consulta) + '<br>IVA: ' + (it.iva ? esc(it.iva) : 'no especificado por la tienda') + (it.palletQty ? '<br>Tarima de ' + it.palletQty + ' módulos: ' + mxn(it.precioPallet) + ' MXN + IVA' : '') + '</div>' +
        '<label class="pedit"><span>Editar precio</span><input type="number" min="0" step="0.01" value="' + (it.precio == null ? '' : it.precio) + '" placeholder="MXN" data-cprice="' + it.id + '" aria-label="Editar precio de ' + esc(it.modelo) + '"></label>' +
        (edited ? '<button type="button" class="btn line" data-creset="' + it.id + '" style="padding:6px 14px;min-height:36px;font-size:14px;align-self:flex-start">Restaurar precio original</button>' : '') +
        (it.nota ? '<div class="nota">' + esc(it.nota) + '</div>' : '') +
        '<div><a href="' + it.url + '" target="_blank" rel="noopener">Ver en la tienda ↗</a>' + (it.datasheet ? ' · <a href="' + it.datasheet + '" target="_blank" rel="noopener">Hoja de datos ↗</a>' : ' · <span class="meta">hoja de datos no verificada</span>') + '</div></article>';
    }).join('') + '</div>';
  }
  function init() {
    applyPrices(); render();
    var cat = document.getElementById('catalogo'); if (!cat) return;
    cat.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.hasAttribute('data-ctab')) { tab = b.getAttribute('data-ctab'); render(); }
      if (b.hasAttribute('data-creset')) { var ov = U.load(PKEY) || {}; delete ov[b.getAttribute('data-creset')]; U.save(PKEY, ov); applyPrices(); render(); document.dispatchEvent(new Event('solvia:prices')); }
    });
    cat.addEventListener('change', function (e) {
      var id = e.target.getAttribute && e.target.getAttribute('data-cprice'); if (!id) return;
      var v = parseFloat(e.target.value); if (!(v >= 0)) { e.target.setAttribute('aria-invalid', 'true'); return; }
      var ov = U.load(PKEY) || {}; ov[id] = { p: v, d: new Date().toISOString().slice(0, 10) }; U.save(PKEY, ov); applyPrices(); render(); document.dispatchEvent(new Event('solvia:prices'));
    });
  }
  applyPrices(); // antes de que el asistente calcule por primera vez
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
