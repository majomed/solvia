/* Solvia · asistente de cotización de 7 pasos: estado, eventos, cálculo, PDF, impresión y enlace para compartir. */
(function () {
  'use strict';
  var S = window.Solvia, CAT = window.SOLVIA_CATALOG, EX = window.SOLVIA_EXAMPLE, CH = window.SolviaCharts, U = window.SolviaUI, SG = window.SolviaState, ST = window.SolviaSteps;
  var esc = U.esc, nf = U.nf, mxn = U.mxn, mxn0 = U.mxn0, badge = U.badge, clone = U.clone;
  var STEPS = ['Tus datos y consumo', 'Paneles y 3D', 'Inversor', 'Baterías', 'Tarifa y finanzas', 'Cables', 'Resultados'], LAST = STEPS.length - 1;
  var MODES = ST.MODES, MESES = ST.MESES, PRESETS = ST.PRESETS;
  var state, R = null, step = 0, root, saveT, views, shared = false, park, v3, extrasKey = '', extras = {};
  var $ = function (id) { return document.getElementById(id); };

  /* ---------- campos ---------- */
  function fld(label, key, o) {
    o = o || {}; var v = U.getp(state, key), ty = o.type || 'number', str = ty === 'text' || ty === 'email' || ty === 'tel';
    return '<label class="fld"><span>' + label + '</span><input type="' + ty + '" data-k="' + key + '" data-t="' + (str ? 's' : 'n') + '" value="' + esc(v == null ? '' : v) + '"' + (o.ph != null ? ' placeholder="' + esc(o.ph) + '"' : '') + (o.ac ? ' autocomplete="' + o.ac + '"' : '') + (o.len ? ' maxlength="' + o.len + '"' : '') + (o.step ? ' step="' + o.step + '"' : '') + (o.min != null ? ' min="' + o.min + '"' : '') + (o.max != null ? ' max="' + o.max + '"' : '') + ' inputmode="' + (ty === 'email' ? 'email' : ty === 'tel' ? 'tel' : str ? 'text' : 'decimal') + '">' + (o.help ? '<small>' + o.help + '</small>' : '') + '</label>';
  }
  function sel(label, key, opts, help, type) {
    var v = U.getp(state, key);
    return '<label class="fld"><span>' + label + '</span><select data-k="' + key + '" data-t="' + (type || 's') + '">' + opts.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (String(v) === String(o[0]) ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select>' + (help ? '<small>' + help + '</small>' : '') + '</label>';
  }

  /* ---------- cálculo ---------- */
  function validate() {
    var errs = [];
    state.apps.forEach(function (a, i) {
      var n = a.name || 'Equipo ' + (i + 1);
      if (!(S.num(a.qty, -1) >= 1) || S.num(a.qty) !== Math.round(S.num(a.qty))) errs.push(n + ': la cantidad debe ser un número entero de 1 o más.');
      if (!(S.num(a.w, -1) > 0)) errs.push(n + ': la potencia debe ser mayor a 0 W (revisa la etiqueta del equipo).');
      if (!(S.num(a.h, -1) >= 0 && S.num(a.h, 99) <= 24)) errs.push(n + ': las horas por día deben estar entre 0 y 24.');
      if (a.start !== '' && a.start != null && !(S.num(a.start, -1) >= 0 && S.num(a.start, 99) <= 23)) errs.push(n + ': la hora de inicio debe estar entre 0 y 23 (o vacía).');
    });
    if (!(state.hsp >= 1 && state.hsp <= 9)) errs.push('Las horas solares pico (HSP) deben estar entre 1 y 9 h/día.');
    if (!(state.lat >= 14 && state.lat <= 33)) errs.push('La latitud debe estar entre 14° y 33° norte (México).');
    if (!(state.pr >= 0.5 && state.pr <= 0.95)) errs.push('El factor de desempeño (PR) debe estar entre 0.50 y 0.95.');
    if (step === 4 && state.tarifaId === 'plana' && !(state.tarifaPlano > 0)) errs.push('La tarifa debe ser mayor a 0 MXN/kWh.');
    if (step === 5) { [['dc', 'paneles al inversor'], ['ac', 'inversor al tablero']].forEach(function (p) { if (!(state.wire[p[0]] > 0)) errs.push('La distancia de ' + p[1] + ' debe ser mayor a 0 m.'); }); }
    return errs;
  }
  function blocking() { return !(state.hsp >= 1 && state.hsp <= 9) || !(state.lat >= 14 && state.lat <= 33) || !(state.pr >= 0.5 && state.pr <= 0.95); }
  function recompute() {
    state.hsp = state.hsp === '' ? '' : S.num(state.hsp); state.pr = state.pr === '' ? '' : S.num(state.pr);
    if (blocking()) R = { error: 'Revisa los datos del sitio: horas solares pico entre 1 y 9, latitud entre 14° y 33° y PR entre 0.50 y 0.95.' };
    else { try { R = S.compute(state, CAT); } catch (e) { R = { error: 'No se pudo calcular: ' + e.message }; if (window.console) console.error(e); } }
    document.dispatchEvent(new Event('solvia:update'));
    if (!shared) { clearTimeout(saveT); saveT = setTimeout(function () { state.step = step; SG.persist(state); }, 300); }
  }
  function key() { var s = clone(state); delete s.step; delete s.monthSel; return JSON.stringify(s); }
  function extra() { var k = key(); if (k !== extrasKey) { extrasKey = k; extras = {}; } return extras; }
  var ctx = {
    CAT: CAT, st: function () { return state; }, R: function () { return R; }, fld: fld, sel: sel,
    needed: function () { return API.needed(); },
    sens: function () { var e = extra(); if (e.sens === undefined) { try { e.sens = S.sensitivity(state, CAT); } catch (x) { e.sens = null; } } return e.sens; },
    scen: function () { var e = extra(); if (e.scen === undefined) { try { e.scen = S.scenarios(state, CAT, ['red', 'hibrido']); } catch (x) { e.scen = null; } } return e.scen; }
  };

  /* ---------- ubicación ---------- */
  function applyState(name) {
    var row = window.SOLVIA_STATES.lista.filter(function (s) { return s[0] === name; })[0]; if (!row) return;
    state.estado = name; state.hsp = row[1]; state.lat = row[2]; state.ghiMonthly = null; state.ubicacion = name === 'Sinaloa' ? 'Culiacán, Sinaloa' : name;
    if (window.SolviaLoc) window.SolviaLoc.set(name, false);
  }

  /* ---------- inicio ---------- */
  function init() {
    root = $('app'); if (!root) return;
    park = $('v3park'); v3 = $('v3');
    views = ST.build(ctx);
    state = clone(EX);
    var sv = SG.stored(); if (sv && typeof sv === 'object') state = SG.merge(state, sv);
    var sh = SG.fromHash();
    if (sh) { state = SG.merge(clone(EX), sh); shared = true; step = LAST; try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* sin historial */ } }
    ['panelId', 'inverterId', 'batteryId'].forEach(function (k) { var list = CAT[k === 'panelId' ? 'panels' : k === 'inverterId' ? 'inverters' : 'batteries']; if (!list.some(function (x) { return x.id === state[k]; })) state[k] = EX[k]; });
    if (!sh) { step = Math.min(LAST, Math.max(0, state.step || 0)); var L0 = window.SolviaLoc && window.SolviaLoc.current(); if (L0 && L0.stored && L0.name !== state.estado) applyState(L0.name); }
    state.wire = SG.merge(clone(EX.wire), state.wire || {}); state.costs = SG.merge(clone(EX.costs), state.costs || {});
    draw();
    if (shared) { var b = document.createElement('p'); b.className = 'note2'; b.id = 'sharednote'; b.innerHTML = '<strong>Abriste una cotización compartida.</strong> Puedes cambiar cualquier dato; tus cambios no modifican el enlace original. <button type="button" class="btn line" data-act="restart" style="min-height:36px;padding:3px 14px;font-size:14px">Empezar la mía</button>'; root.insertBefore(b, root.firstChild); setTimeout(function () { var c = $('cotizador'); if (c) c.scrollIntoView({ block: 'start' }); }, 200); }
    root.addEventListener('input', onInput); root.addEventListener('change', onInput); root.addEventListener('click', onClick);
    document.addEventListener('solvia:prices', function () { recompute(); update(); });
    window.addEventListener('beforeprint', function () { /* la hoja se arma antes de llamar a print() */ });
    document.dispatchEvent(new Event('solvia:ready'));
  }

  /* ---------- dibujo ---------- */
  function sideHtml() {
    if (!R || R.error) return '<h4>Tu sistema</h4><p class="hint">' + esc(R ? R.error : '') + '</p>';
    return '<h4>Tu sistema en vivo</h4><dl><dt>Consumo</dt><dd>' + nf(R.loads.dailyKwh, 1) + ' <small>kWh/día</small></dd><dt>Sistema fotovoltaico</dt><dd>' + R.layout.nPanels + ' <small>paneles · ' + nf(R.layout.kWp, 2) + ' kWp</small></dd>' +
      '<dt>Inversión estimada</dt><dd>' + mxn0(R.budget.total) + ' <small>MXN</small></dd><dt>Retorno</dt><dd>' + (R.cash.payback == null ? '> 25' : nf(R.cash.payback, 1)) + ' <small>años</small></dd><dt>Compatibilidad</dt><dd>' + badge(R.compat.status) + '</dd></dl>' +
      '<p class="hint">Esquema: ' + MODES[state.mode] + '. Estimación preliminar; los ahorros no están garantizados.</p>';
  }
  /* Inserta la idea clave del paso: en el paso 1, después de «Tus datos» (junto a los equipos); en los demás, después del párrafo introductorio. */
  function withIdea(html, i) {
    var I = window.SolviaSteps && window.SolviaSteps.IDEAS && window.SolviaSteps.IDEAS[i]; if (!I) return html;
    var box = '<div class="idea"><small>Idea clave</small><b>' + I.t + '</b><p>' + I.p + '</p></div>';
    var sec = i === 0 ? html.indexOf('</section>') : -1, p = html.indexOf('</p>'), k = sec >= 0 ? sec + 10 : p >= 0 ? p + 4 : -1;
    return k < 0 ? html + box : html.slice(0, k) + box + html.slice(k);
  }
  function draw() {
    recompute();
    if (v3 && park && v3.parentNode !== park) park.appendChild(v3);
    var nav = '<ol class="wz" role="list">' + STEPS.map(function (s, i) { return '<li><button type="button" data-go="' + i + '"' + (i === step ? ' aria-current="step"' : '') + (i < step ? ' class="done"' : '') + '><span class="n">' + (i < step ? '✓' : i + 1) + '</span>' + s + '</button></li>'; }).join('') + '</ol>';
    var shNote = $('sharednote'), keep = shNote ? shNote.outerHTML : '';
    root.innerHTML = keep + nav + '<div class="qt-grid"><div class="qcard" id="qcard">' + withIdea(views[step].form(), step) + '<div class="nav2"><button type="button" class="btn line" data-go="' + (step - 1) + '"' + (step === 0 ? ' disabled' : '') + '>Atrás</button>' +
      (step < LAST ? '<button type="button" class="btn primary sm2" data-go="' + (step + 1) + '">Siguiente</button>' : '<button type="button" class="btn line" data-act="restart">Empezar de nuevo</button>') + '</div></div><aside class="side" id="side" aria-label="Resumen del sistema"></aside></div>';
    if (step === 1 && v3) { var slot = $('v3slot'); if (slot) { slot.appendChild(v3); document.dispatchEvent(new Event('solvia:v3show')); } }
    // El stepper se redibuja con cada paso: se deja el paso activo a la vista (en celular el riel se desplaza).
    var wz = root.querySelector('.wz'), cur = wz && wz.querySelector('[aria-current="step"]');
    if (wz && cur && wz.scrollWidth > wz.clientWidth) wz.scrollLeft = Math.max(0, cur.parentNode.offsetLeft - (wz.clientWidth - cur.offsetWidth) / 2);
    update(true);
  }
  function update(full) {
    var o = $('out'); if (o) o.innerHTML = R ? views[step].out() : '';
    var sd = $('side'); if (sd) sd.innerHTML = sideHtml();
    var e = $('errs'); if (e) e.innerHTML = validate().map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('');
    if (step === 0) {
      state.apps.forEach(function (a, i) { var c = root.querySelector('[data-rk="' + i + '"]'); if (c) c.textContent = nf(S.num(a.qty) * S.num(a.w) * S.num(a.h) / 1000, 2); });
      if (R && !R.error) Array.prototype.forEach.call(root.querySelectorAll('[data-prof]'), function (inp) { if (document.activeElement !== inp) inp.value = (state.profile ? state.profile[+inp.getAttribute('data-prof')] : R.loads.hourly[+inp.getAttribute('data-prof')]); });
      var ps = $('profstat'); if (ps) ps.innerHTML = state.profile ? '<p class="note2">Perfil editado a mano. Consumo diario: ' + (R && !R.error ? nf(R.loads.dailyKwh, 2) : '—') + ' kWh.</p>' : '<p class="sub" style="margin:0 0 8px">Calculado con los equipos de arriba; cada hora muestra el kW promedio.</p>';
    }
    if (step === 2) { var io = $('invopts'); if (io) io.innerHTML = views[views.length - 1].invOpts(); }
  }
  function go(i) { step = Math.min(LAST, Math.max(0, i)); state.step = step; draw(); var c = document.querySelector('#cotizador .wz'); if (c && c.getBoundingClientRect().top < 0) c.scrollIntoView({ behavior: 'smooth', block: 'start' }); }

  /* ---------- eventos ---------- */
  function onInput(e) {
    var t = e.target; shared = false;
    if (t.id === 'preset') { if (t.value !== '') { var p = PRESETS[+t.value]; state.apps.push({ name: p[0], qty: 1, w: p[1], h: p[2], start: p[3] }); state.profile = null; draw(); } return; }
    if (t.hasAttribute && t.hasAttribute('data-gm')) { monthlyHsp(t); return; }
    if (t.hasAttribute && t.hasAttribute('data-prof')) { profileEdit(t); return; }
    var k = t.getAttribute && t.getAttribute('data-k'); if (!k) return;
    var ty = t.getAttribute('data-t'), v = t.value;
    if (ty === 'n') v = v === '' ? '' : parseFloat(v); else if (ty === 'b') v = v === 'true';
    if (k === 'estado') { applyState(v); draw(); return; }
    U.setp(state, k, v);
    if (typeof v === 'number' && !isFinite(v)) U.setp(state, k, '');
    if (k === 'hsp') state.ghiMonthly = null;
    if (k === 'tarifaId' || k === 'az') { draw(); return; }
    var bad = t.type === 'number' ? t.value !== '' && (+t.value < +(t.min || -1e12) || +t.value > +(t.max || 1e12)) : t.type === 'email' ? t.value !== '' && !t.checkValidity() : t.type === 'tel' ? t.value !== '' && t.value.replace(/\D/g, '').length < 10 : false;
    t.setAttribute('aria-invalid', bad ? 'true' : 'false');
    var focusKey = k; recompute(); update();
    if (!t.isConnected) { var n = root.querySelector('[data-k="' + focusKey + '"]'); if (n) n.focus(); }
  }
  function monthlyHsp(t) {
    var m = +t.getAttribute('data-gm'), base = S.solar.site({ lat: state.lat, hsp: state.hsp, tilt: 0, az: 0 }).months, a = (state.ghiMonthly || base.map(function (x) { return S.round(x.ghi, 2); })).slice();
    if (t.value === '') { a[m] = S.round(base[m].ghi, 2); } else a[m] = parseFloat(t.value);
    if (a.some(function (x) { return !(x > 0); })) return;
    state.ghiMonthly = a; state.hsp = S.round(S.sum(a.map(function (x, i) { return x * S.DIAS_MES[i]; })) / 365, 2);
    var h = root.querySelector('[data-k="hsp"]'); if (h) h.value = state.hsp;
    recompute(); update();
  }
  function profileEdit(t) {
    var h = +t.getAttribute('data-prof'); if (!state.profile) state.profile = R && !R.error ? R.loads.hourly.map(function (x) { return S.round(x, 3); }) : new Array(24).fill(0);
    var v = parseFloat(t.value); state.profile[h] = isFinite(v) && v >= 0 ? v : 0; recompute(); update();
  }
  function onClick(e) {
    var b = e.target.closest('button'); if (!b || !root.contains(b)) return;
    if (b.hasAttribute('data-go')) { go(+b.getAttribute('data-go')); return; }
    if (b.hasAttribute('data-del')) { state.apps.splice(+b.getAttribute('data-del'), 1); draw(); return; }
    if (b.hasAttribute('data-pick')) { state[b.getAttribute('data-pick')] = b.getAttribute('data-id'); draw(); return; }
    if (b.hasAttribute('data-mode')) { setMode(b.getAttribute('data-mode')); return; }
    if (b.hasAttribute('data-scheme')) { state.scheme = b.getAttribute('data-scheme'); draw(); return; }
    var a = b.getAttribute('data-act');
    if (a === 'addrow') { state.apps.push({ name: '', qty: 1, w: 0, h: 1, start: '' }); draw(); }
    else if (a === 'example') { var ex = clone(EX); ['apps', 'cliente', 'tipo', 'ubicacion', 'estado', 'hsp', 'lat', 'pr', 'profile', 'ghiMonthly'].forEach(function (k) { state[k] = ex[k]; }); draw(); }
    else if (a === 'clear') { state.apps = []; state.profile = null; draw(); }
    else if (a === 'profreset') { state.profile = null; draw(); }
    else if (a === 'gmreset') { state.ghiMonthly = null; draw(); }
    else if (a === 'suggest') suggest();
    else if (a === 'unforce') { API.setPanels(0); draw(); document.dispatchEvent(new CustomEvent('solvia:set-panels', { detail: { n: API.needed() } })); }
    else if (a === 'optilt') { var o = S.solar.optimalTilt({ lat: state.lat, hsp: state.hsp, az: state.az, ghiMonthly: state.ghiMonthly }); API.setTilt(o.tilt); draw(); document.dispatchEvent(new CustomEvent('solvia:set-tilt', { detail: { tilt: o.tilt } })); }
    else if (a === 'pdf') makePdf(b);
    else if (a === 'print') printSheet();
    else if (a === 'share') share();
    else if (a === 'restart') { state = clone(EX); shared = false; step = 0; var sn = $('sharednote'); if (sn) sn.remove(); draw(); document.dispatchEvent(new CustomEvent('solvia:set-panels', { detail: { n: API.needed() } })); window.scrollTo({ top: root.offsetTop - 80, behavior: 'smooth' }); }
  }
  function setMode(m) {
    state.mode = m;
    if (m !== 'red' && !U.byId(CAT.batteries, state.batteryId)) state.batteryId = CAT.batteries[0].id;
    recompute();
    if (R && !R.error && R.compat.status === 'fail') { var f = S.bestPair(state, CAT, m); if (f) { state.inverterId = f.inv.id; if (f.bat) state.batteryId = f.bat.id; } }
    draw();
  }
  function suggest() {
    recompute(); if (R.error) return;
    var f = S.bestPair(state, CAT, state.mode);
    if (f) { state.inverterId = f.inv.id; if (f.bat) state.batteryId = f.bat.id; draw(); }
    else { var o = $('modehelp'); if (o) o.textContent = 'Ningún inversor del catálogo es compatible con este panel y esquema. Cambia el panel o el esquema.'; }
  }

  /* ---------- folio, PDF, impresión y enlace ---------- */
  function meta() {
    var hoy = new Date();
    return { cliente: state.cliente || 'Cliente', ubicacion: state.ubicacion || 'Sin especificar', tipo: state.tipo || '', correo: (state.correo || '').trim(), telefono: (state.telefono || '').trim(), direccion: (state.direccion || '').trim(), fecha: U.fechaLarga(hoy), folio: U.folio(state, hoy), vence: U.fechaLarga(U.addDays(hoy, 15)), vigenciaDias: 15 };
  }
  function makePdf(btn, Rx) {
    Rx = Rx || R;
    if (!Rx || Rx.error) { btn.textContent = 'Primero agrega equipos'; return; }
    btn.disabled = true; var old = btn.textContent; btn.textContent = 'Generando…';
    setTimeout(function () {
      try {
        var m = meta(); try { m.sens = ctx.sens(); m.scen = ctx.scen(); } catch (e) { /* sin sensibilidad */ } var bytes = window.SolviaReport.build(Rx, CAT, m);
        var url = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' })), a = document.createElement('a');
        a.href = url; a.download = 'Solvia_' + m.folio + '_' + (state.cliente || 'cliente').replace(/[^\w\-]+/g, '_') + '.pdf'; document.body.appendChild(a); a.click(); a.remove();
        setTimeout(function () { URL.revokeObjectURL(url); }, 4000); btn.textContent = 'PDF generado ✓';
      } catch (err) { btn.textContent = 'Error al generar'; if (window.console) console.error(err); }
      setTimeout(function () { btn.disabled = false; btn.textContent = old; }, 2500);
    }, 30);
  }
  function sheetHtml(r) {
    var m = meta(), c = r.cash, w = r.wiring, items = r.budget.items;
    var tbl = function (head, rows, cls) { return '<table><thead><tr>' + head.map(function (h, i) { return '<th' + (cls && cls[i] ? ' class="r"' : '') + '>' + h + '</th>'; }).join('') + '</tr></thead><tbody>' + rows.map(function (rw) { return '<tr>' + rw.map(function (x, i) { return '<td' + (cls && cls[i] ? ' class="r"' : '') + '>' + x + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table>'; };
    var kpi = function (l, v) { return '<div><small>' + l + '</small><b>' + v + '</b></div>'; };
    return '<h1>Solvia · Propuesta de sistema fotovoltaico</h1><p><strong>Folio ' + m.folio + '</strong> · ' + esc(m.fecha) + ' · Precios vigentes hasta el ' + esc(m.vence) + ' (15 días)</p>' +
      '<p>Cliente: <strong>' + esc(m.cliente) + '</strong>' + (m.tipo ? ' · Inmueble: ' + esc(m.tipo) : '') + ' · Ubicación: ' + esc(m.ubicacion) + ' · Esquema: ' + MODES[state.mode] + '</p>' +
      (m.direccion || m.correo || m.telefono ? '<p>' + [m.direccion ? 'Domicilio: ' + esc(m.direccion) : '', m.correo ? 'Correo: ' + esc(m.correo) : '', m.telefono ? 'Teléfono: ' + esc(m.telefono) : ''].filter(Boolean).join(' · ') + '</p>' : '') +
      '<div class="ps-kpi">' + kpi('Sistema', nf(r.layout.kWp, 2) + ' kWp · ' + r.layout.nPanels + ' paneles') + kpi('Producción', nf(r.prod.yearKwh, 0) + ' kWh/año') + kpi('Inversión', mxn0(r.budget.total) + ' MXN') + kpi('Ahorro año 1', mxn0(r.bills.savings) + ' MXN') + kpi('Retorno', c.payback == null ? '> 25 años' : nf(c.payback, 1) + ' años') + kpi('VPN / TIR', mxn0(c.npv) + ' / ' + (c.irr == null ? '—' : nf(c.irr * 100, 1) + ' %')) + '</div>' +
      '<h2>Presupuesto</h2>' + tbl(['Concepto', 'Cant.', 'P. unitario', 'Subtotal'], items.map(function (i) { return [esc(i.k) + ' · ' + esc(i.desc), i.qty, mxn(i.unit), mxn(i.total)]; }).concat([['<b>Total estimado (MXN)</b>', '', '', '<b>' + mxn(r.budget.total) + '</b>']]), [false, true, true, true]) +
      '<h2>Producción y recibo</h2><p>Consumo: ' + nf(r.loads.annualKwh, 0) + ' kWh/año · Producción: ' + nf(r.prod.yearKwh, 0) + ' kWh/año · Cubre ' + nf(r.use.covered * 100, 0) + ' % · Recibo anual sin solar ' + mxn0(r.bills.baseTotal) + ' · con solar ' + mxn0(r.bills.withTotal) + ' · Costo nivelado ' + nf(c.lcoe, 2) + ' MXN/kWh.</p>' + CH.hourly(r, state.monthSel) +
      '<h2>Cables y protecciones</h2>' + (w ? tbl(['Tramo', 'Calibre', 'Caída'], w.items.map(function (i) { return [esc(i.k) + ' · ' + esc(i.detail), esc(i.awg) + ' AWG', nf(i.pct, 2) + ' %']; }), [0, 1, 1]) + tbl(['Protección', 'Valor'], w.protections.map(function (p) { return [esc(p.k), esc(p.v)]; })) : '') +
      '<h2>Ahorro acumulado a 25 años</h2>' + CH.cumLine(r) +
      '<p class="ps-note">Cotización preliminar, no es un proyecto ejecutivo. Los ahorros son estimaciones y no se garantizan. Precios de Syscom y PGI Energy consultados el ' + CAT.fecha + '; los supuestos editables deben confirmarse. Instalación sujeta a la NOM-001-SEDE vigente.</p>' +
      '<div class="ps-sign"><div>Cliente · ' + esc(m.cliente) + '<br>Nombre y firma</div><div>Solvia · Responsable de la propuesta<br>Nombre y firma</div></div>';
  }
  function printSheet() {
    if (!R || R.error) return;
    var s = $('print-sheet'); if (!s) return; s.innerHTML = sheetHtml(R); document.body.classList.add('has-sheet');
    var done = function () { document.body.classList.remove('has-sheet'); window.removeEventListener('afterprint', done); };
    window.addEventListener('afterprint', done); setTimeout(function () { window.print(); }, 60); setTimeout(done, 60000);
  }
  function share() {
    var url = SG.url(state, EX), out = $('shareout');
    function show(msg) { if (out) { out.hidden = false; out.innerHTML = msg + '<br><input type="text" readonly value="' + esc(url) + '" aria-label="Enlace de la cotización" onclick="this.select()" style="margin-top:8px">'; var i = out.querySelector('input'); if (i) i.select(); } }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(function () { show('<strong>Enlace copiado.</strong> Quien lo abra verá esta cotización con tus datos.'); }, function () { show('Copia el enlace para compartir la cotización.'); });
    else show('Copia el enlace para compartir la cotización.');
  }

  /* ---------- API pública (la usan el 3D, la ubicación y el estimador del inicio) ---------- */
  var API = window.SolviaApp = {
    result: function () { return R; }, state: function () { return state; }, step: function () { return step; },
    preview: function (n, tilt) { var s = clone(state); s.forcePanels = n; if (tilt != null) s.tilt = tilt; try { return S.compute(s, CAT); } catch (e) { return { error: e.message }; } },
    needed: function () { var s = clone(state); s.forcePanels = 0; try { var r = S.compute(s, CAT); return r.error ? 0 : r.sizing.nMin; } catch (e) { return 0; } },
    getPanels: function () { return state.forcePanels > 0 ? state.forcePanels : API.needed(); },
    setPanels: function (n) { shared = false; state.forcePanels = n > 0 && n !== API.needed() ? n : 0; recompute(); update(); },
    getTilt: function () { return state.tilt; },
    setTilt: function (t) { shared = false; state.tilt = t; recompute(); update(); },
    setLocation: function (label, hsp, lat, name) { if (!state) return; shared = false; if (name) state.estado = name; state.hsp = hsp; if (lat != null) state.lat = lat; state.ubicacion = label; state.ghiMonthly = null; draw(); },
    loadMonthly: function (kwh, tariff, hsp, lat, tarifaId, estado, label) {
      if (!state) return; shared = false;
      state.apps = [{ name: 'Consumo del recibo (promedio)', qty: 1, w: Math.round(kwh * 1000 / 30 / 24 * 10) / 10, h: 24, start: '' }]; state.profile = null; state.forcePanels = 0;
      state.tarifaId = tarifaId || 'plana'; if (tariff > 0) state.tarifaPlano = tariff; state.hsp = hsp; if (lat != null) state.lat = lat; if (estado) state.estado = estado; if (label) state.ubicacion = label; state.ghiMonthly = null; state.cliente = state.cliente && state.cliente !== EX.cliente ? state.cliente : 'Cliente'; step = 0; draw();
      document.dispatchEvent(new CustomEvent('solvia:set-panels', { detail: { n: API.needed() } }));
      var c = $('cotizador'); if (c) c.scrollIntoView({ behavior: 'smooth' });
    },
    goStep: function (i) { go(i); },
    pdf: function (btn) { makePdf(btn); }
  };
  // Accesos directos al techo en 3D (hero, sección «Cotizador 3D»): abren el paso 2 y llevan hasta la escena.
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('[data-open3d]'); if (!a || !state) return;
    e.preventDefault(); API.goStep(1);
    setTimeout(function () { var t = $('v3slot'); if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 80);
  });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
