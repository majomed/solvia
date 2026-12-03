/* Solvia · Memoria de cálculo: muestra, con los datos de la cotización actual, cómo salen los números clave. */
(function () {
  'use strict';
  var U = window.SolviaUI, S = window.Solvia, nf = U.nf, esc = U.esc, body = document.getElementById('memoria-body'); if (!body) return;
  var MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'], timer = null;
  function f(n, d) { return nf(n, d == null ? 2 : d); }
  function card(n, title, steps, result, note) {
    return '<article class="mem-card"><h3><span class="mem-n">' + n + '</span>' + title + '</h3><ol class="mem-steps">' + steps.map(function (s) { return '<li>' + s + '</li>'; }).join('') + '</ol>' + (result ? '<p class="mem-r">' + result + '</p>' : '') + (note ? '<p class="mem-note">' + note + '</p>' : '') + '</article>';
  }
  function build() {
    var app = window.SolviaApp, R = app && app.result && app.result(), st = app && app.state && app.state();
    if (!R || R.error || !st) { body.innerHTML = '<p class="note2">' + (R && R.error ? esc(R.error) : 'Agrega equipos en el cotizador para ver el cálculo.') + '</p>'; return; }
    var L = R.loads, site = R.site, m = +st.monthSel || 0, sm = site.months[m], P = R.panel, I = R.inverter, o = R.layout.opt, out = [], k = 1;
    var eqs = L.rows.slice(0, 4).map(function (r) { return r.qty + ' × ' + f(r.w, 0) + ' W × ' + f(r.h, 1) + ' h ÷ 1000 = ' + f(r.dailyKwh, 3) + ' kWh'; });
    // 1 consumo
    out.push(card(k++, 'Consumo diario', ['Energía de cada equipo: E = cantidad × potencia × horas ÷ 1000.'].concat(eqs.map(function (e) { return e; })).concat(L.rows.length > 4 ? ['… y ' + (L.rows.length - 4) + ' equipos más.'] : []).concat(['Suma de todos: ' + f(L.dailyKwh, 3) + ' kWh/día. Mensual = ' + f(L.dailyKwh, 3) + ' × 30 = ' + f(L.monthlyKwh, 1) + ' kWh; anual = ' + f(L.dailyKwh, 3) + ' × 365 = ' + f(L.annualKwh, 0) + ' kWh.']),
      'E = ' + f(L.dailyKwh, 2) + ' kWh/día', L.manual ? 'El perfil horario se editó a mano, por eso el consumo sale de las 24 cifras.' : 'La potencia (kW) es la demanda en un instante; la energía (kWh) es potencia × tiempo.'));
    // 2 sol
    var phi = site.lat, rad = Math.PI / 180;
    out.push(card(k++, 'Posición del sol en ' + MESES[m], ['Latitud φ = ' + f(phi, 2) + '° N; día típico n = ' + sm.n + ' (día del año).', 'Declinación: δ = 23.45° · sen[360° × (284 + n) ÷ 365] = ' + f(sm.decl, 2) + '°.',
      'Ángulo de puesta del sol: ωs = arccos(−tan φ · tan δ) = arccos(−tan ' + f(phi, 1) + '° × tan ' + f(sm.decl, 1) + '°) = ' + f(sm.ws, 1) + '°, es decir, ' + f(2 * sm.ws / 15, 1) + ' horas de sol.',
      'Radiación extraterrestre diaria H₀ = ' + f(sm.h0, 2) + ' kWh/m² (con la constante solar de 1367 W/m² y la distancia Tierra-Sol del día).',
      'Índice de claridad Kt = ' + f(sm.kt, 3) + ' (se ajusta para que el promedio anual dé ' + f(site.hspGhi, 2) + ' HSP) → radiación horizontal ' + f(sm.ghi, 2) + ' kWh/m²·día. Fracción difusa (Erbs) = ' + f(sm.fd, 2) + '.'],
      'Horizontal ' + f(sm.ghi, 2) + ' HSP · inclinado ' + f(sm.hspTilt, 2) + ' HSP', 'El sol se reparte por hora con el modelo de Collares-Pereira y Rabl y se proyecta al panel inclinado ' + site.tilt + '° al sur con el modelo isotrópico de Liu y Jordan.'));
    // 3 dimensionamiento
    var s = R.sizing;
    out.push(card(k++, 'Cantidad de paneles', ['Energía a producir: ' + f(s.kWhDayTarget, 2) + ' kWh/día (' + f(st.cover, 0) + ' % del consumo).', 'Potencia necesaria: P = E ÷ (HSP × PR) = ' + f(s.kWhDayTarget, 2) + ' ÷ (' + f(s.hspUsed, 2) + ' × ' + f(st.pr, 2) + ') = ' + f(s.kWpReq, 3) + ' kWp.', 'Paneles: N = ⌈' + f(s.kWpReq * 1000, 0) + ' W ÷ ' + P.w + ' W⌉ = ' + R.layout.nMin + '.'],
      'N = ' + R.layout.nMin + ' paneles · diseño final: ' + R.layout.nPanels + ' (' + f(R.layout.kWp, 2) + ' kWp)', 'El PR agrupa pérdidas por temperatura, suciedad, cableado e inversor.'));
    // 4 strings
    if (o) {
      out.push(card(k++, 'Paneles en serie y en paralelo', ['Voc en frío: Voc × [1 + β × (Tmín − 25)] = ' + f(P.voc, 2) + ' × [1 + (' + f(P.coefVoc, 2) + ' %/°C) × (' + st.tMin + ' − 25)] = ' + f(o.vocCold, 2) + ' V.', 'Máximo en serie: ⌊Vdc máx ÷ Voc frío⌋ = ⌊' + I.vdcMax + ' ÷ ' + f(o.vocCold, 2) + '⌋ = ' + o.nsMax + '.', 'Vmp en calor = ' + f(o.vmpHot, 2) + ' V; mínimo en serie: ⌈V MPPT mín ÷ Vmp calor⌉ = ⌈' + I.vMppMin + ' ÷ ' + f(o.vmpHot, 2) + '⌉ = ' + o.nsMin + '.', 'En serie se suman los voltajes; en paralelo, las corrientes.'], 'Arreglo: ' + R.layout.ns + ' en serie × ' + R.layout.strings + ' string(s)', null));
    }
    // 5 corriente MPPT
    if (R.clip && R.clip.iLim != null) {
      out.push(card(k++, 'Corriente del inversor', ['Cada entrada MPPT admite ' + f(R.clip.iLim, 1) + ' A por string y el panel entrega hasta Imp = ' + f(P.imp, 2) + ' A' + (P.imp > R.clip.iLim ? ' (es mayor).' : ' (cabe).'), P.imp > R.clip.iLim ? 'Se resuelve la curva I-V del panel (modelo de un diodo) limitando la corriente a ' + f(R.clip.iLim, 1) + ' A y se integra la energía perdida hora por hora: ' + f(R.clip.loss * 100, 2) + ' % anual.' : 'No hay recorte por corriente.', 'Relación DC/AC = ' + f(R.compat.dcKw, 2) + ' kWp ÷ ' + f(R.compat.acKw, 1) + ' kW = ' + f(R.compat.ratio, 2) + ' (rango aceptado 0.80 a 1.35).'], 'Estado: ' + U.STL[R.compat.status], 'La corriente de cortocircuito (Isc = ' + f(P.isc, 2) + ' A) sí debe quedar por debajo del límite de Isc del inversor.'));
    }
    // 6 producción
    var mon = R.sim.months[m];
    out.push(card(k++, 'Producción solar', ['Cada hora: E = kWp × irradiancia sobre el panel (kW/m²) × PR, recortada por la potencia de CA del inversor.', 'Ejemplo, ' + MESES[m] + ': ' + f(R.layout.kWp, 2) + ' kWp × ' + f(sm.hspTilt, 2) + ' HSP × ' + f(st.pr, 2) + ' ≈ ' + f(R.layout.kWp * sm.hspTilt * st.pr, 1) + ' kWh/día; el despacho horario da ' + f(mon.pv / sm.days, 1) + ' kWh/día.', 'Año: suma de 12 días típicos × días de cada mes = ' + f(R.prod.yearKwh, 0) + ' kWh.'], R.prod.yearKwh ? f(R.prod.yearKwh, 0) + ' kWh/año (' + f(R.prod.specificYield, 0) + ' kWh por kWp)' : '', null));
    // 7 despacho
    var u = R.use;
    out.push(card(k++, 'Autoconsumo, excedentes y baterías', ['Cada hora, primero el sol cubre la carga; el sobrante carga las baterías (si hay) y luego se exporta; lo que falta lo da la batería y después la red.', 'Año: autoconsumo directo ' + f(u.direct, 0) + ' kWh' + (u.batUsed ? ', desde baterías ' + f(u.batUsed, 0) + ' kWh' : '') + ', exportado ' + f(u.exported, 0) + ' kWh, comprado a la red ' + f(u.imported, 0) + ' kWh.', 'Cobertura = (carga − compras) ÷ carga = ' + f(u.covered * 100, 1) + ' %. Autoconsumo = (producción − excedentes) ÷ producción = ' + f(u.selfConsumption * 100, 1) + ' %.'], null, 'Se simulan 12 días típicos de 24 horas; las baterías usan eficiencia de ida y vuelta, profundidad de descarga y reserva.'));
    // 8 recibo
    var b0 = R.bills.base.bills[m], b1 = R.bills.withSolar.bills[m], det = function (b) { return b.det ? b.det.filter(function (x) { return x.kwh > 0; }).map(function (x) { return f(x.kwh, 1) + ' kWh × $' + f(x.p, 3) + ' = $' + f(x.cost, 2); }).join(' + ') : (b.tipo === 'DAC' ? 'DAC: ' + f(b.kwh, 0) + ' kWh × precio + cargo fijo' : 'tarifa plana'); };
    out.push(card(k++, 'Recibo de luz en ' + MESES[m], ['Sin solar: ' + det(b0) + ' = $' + f(b0.energy, 2) + '; con IVA: $' + f(b0.total, 2) + '.', 'Con solar (' + f(b1.kwh, 0) + ' kWh facturables): ' + det(b1) + ' = $' + f(b1.energy, 2) + '; con IVA: $' + f(b1.total, 2) + '.', 'Ahorro anual = recibo sin solar − recibo con solar = $' + f(R.bills.baseTotal, 0) + ' − $' + f(R.bills.withTotal, 0) + '.'], 'Ahorro año 1 = $' + f(R.bills.savings, 0), R.bills.base.dac ? 'Sin solar tu consumo promedio cae en DAC. Con solar ' + (R.bills.withSolar.dac ? 'sigues en DAC.' : 'sales de DAC.') : 'La tarifa escalonada cobra más barato los primeros kWh; por eso quitar los últimos kWh ahorra más por kWh.'));
    // 9 finanzas
    var c = R.cash, r1 = c.rows[0], d = c.disc;
    out.push(card(k++, 'Flujo de efectivo, VPN, TIR y costo nivelado', ['Año t: flujo = ahorro − mantenimiento − reemplazos; el ahorro sube ' + f(st.esc, 1) + ' % por la tarifa y baja ' + f(st.degr, 1) + ' % por degradación.', 'Año 1: $' + f(r1.saving, 0) + ' − $' + f(r1.om, 0) + ' = $' + f(r1.net, 0) + '. Inversión: $' + f(R.budget.total, 0) + '.', 'VPN = −inversión + Σ flujo_t ÷ (1 + ' + f(d * 100, 1) + ' %)ᵗ para t = 1…25 = $' + f(c.npv, 0) + '.', 'TIR: la tasa que vuelve el VPN cero = ' + (c.irr == null ? 'no existe' : f(c.irr * 100, 1) + ' %') + '.', 'Costo nivelado = (inversión + costos futuros a valor presente) ÷ energía a valor presente = $' + f(c.pvCost, 0) + ' ÷ ' + f(c.pvEnergy, 0) + ' kWh = $' + f(c.lcoe, 2) + '/kWh.', 'Retorno simple: el año en que el acumulado cruza cero = ' + (c.payback == null ? 'más de 25 años' : f(c.payback, 1) + ' años') + '.'], 'VPN $' + f(c.npv, 0) + ' · TIR ' + (c.irr == null ? '—' : f(c.irr * 100, 1) + ' %') + ' · LCOE $' + f(c.lcoe, 2), R.repl.length ? 'Reemplazos: ' + R.repl.map(function (x) { return x.what.toLowerCase() + ' en el año ' + x.year + ' ($' + f(x.cost, 0) + ')'; }).join('; ') + '.' : null));
    // 10 cables
    var w = R.wiring;
    if (w && w.dc && w.dc.pick) {
      var cd = w.dc.pick.cable, ca = w.ac && w.ac.pick ? w.ac.pick.cable : null;
      out.push(card(k++, 'Cable y caída de tensión', ['Ley de Ohm: ΔV = I × R, con R = ρ × 2L ÷ A (ida y vuelta) y ρ del cobre a 75 °C = ' + f(S.wiring.rho(75), 5) + ' Ω·mm²/m.', 'CC: I = ' + f(w.dc.I, 2) + ' A, L = ' + w.dc.L + ' m, cable ' + cd.awg + ' AWG (' + f(cd.mm2, 2) + ' mm²): R = ' + f(cd.vd.R, 4) + ' Ω → ΔV = ' + f(cd.vd.dv, 2) + ' V = ' + f(cd.vd.pct, 2) + ' % de ' + f(w.dc.V, 0) + ' V.', ca ? 'CA: I = ' + f(w.ac.I, 1) + ' A, L = ' + w.ac.L + ' m, cable ' + ca.awg + ' AWG: ΔV = ' + f(ca.vd.dv, 2) + ' V = ' + f(ca.vd.pct, 2) + ' % de ' + w.ac.V + ' V.' : '', 'Ampacidad requerida (CC) = 1.25 × 1.25 × Isc ÷ factor de temperatura = ' + f(w.dc.Iamp, 1) + ' ÷ ' + f(w.dc.pick.fT, 2) + ' = ' + f(w.dc.pick.need, 1) + ' A; el ' + cd.awg + ' AWG aguanta ' + cd.amp + ' A a 90 °C.'].filter(Boolean), null, 'El calibre final es el más delgado que cumple por corriente y por caída. Verifica con la NOM-001-SEDE vigente.'));
    }
    // 11 equivalente de la celda / panel
    if (P.vmp && P.imp) {
      var rmp = P.vmp / P.imp;
      out.push(card(k++, 'Resistencia de máxima transferencia del panel', ['En el punto de máxima potencia, Rth = Vmp ÷ Imp = ' + f(P.vmp, 2) + ' V ÷ ' + f(P.imp, 2) + ' A = ' + f(rmp, 2) + ' Ω.', 'Equivalente de Thevenin en ese punto: Vth = 2 × Vmp = ' + f(2 * P.vmp, 2) + ' V; Norton: IN = 2 × Imp = ' + f(2 * P.imp, 2) + ' A.', 'Un MPPT busca esa carga: ajusta su voltaje de entrada hasta que el panel entrega Pmp = Vmp × Imp = ' + f(P.vmp * P.imp, 0) + ' W.'], null, 'La aproximación Vth = 2·Vmp, IN = 2·Imp vale cuando la resistencia dinámica de la celda es igual a Vmp/Imp; el simulador de celdas la calcula con la curva real.'));
    }
    body.innerHTML = '<div class="mem-grid">' + out.join('') + '</div><p class="mem-end">Los casos de prueba con resultados calculados a mano están en <code>tests/casos.js</code> (se ejecutan con <code>node tests/casos.js</code>).</p>';
  }
  function later() { clearTimeout(timer); timer = setTimeout(build, 250); }
  document.addEventListener('solvia:update', later); document.addEventListener('solvia:ready', later);
  later();
})();
