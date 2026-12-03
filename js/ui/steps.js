/* Solvia · contenido de los siete pasos del asistente. Cada paso tiene un formulario (se dibuja una vez) y una salida (se actualiza al teclear). */
(function (root) {
  'use strict';
  var U = root.SolviaUI, CH = root.SolviaCharts, S = root.Solvia, esc = U.esc, nf = U.nf, mxn = U.mxn, mxn0 = U.mxn0, tile = U.tile, badge = U.badge, chkList = U.chkList;
  var MODES = { red: 'Conectado a la red', hibrido: 'Híbrido (red + baterías)', aislado: 'Aislado (sin red)' };
  var MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  var PRESETS = [['Lámpara LED', 10, 6, 18], ['Computadora de escritorio', 100, 6, 9], ['Laptop', 50, 6, 9], ['Televisor LED', 80, 5, 18], ['Refrigerador eficiente', 150, 8, ''], ['Ventilador de techo', 60, 6, 10], ['Minisplit 1 tonelada (inverter)', 900, 4, 11], ['Proyector', 250, 5, 9], ['Bomba de agua 1/2 hp', 370, 1, 7], ['Router y equipo de red', 15, 24, '']];
  var AZ = [[0, 'Sur (0°), lo mejor en México'], [-45, 'Sureste (−45°)'], [45, 'Suroeste (+45°)'], [-90, 'Este (−90°)'], [90, 'Oeste (+90°)'], [180, 'Norte (180°)']];

  /* Una idea clave por paso: el concepto de circuitos que hay detrás de lo que se está capturando. */
  var IDEAS = [
    { t: 'Energía = potencia × tiempo', p: 'La potencia (kW) dice qué tan rápido se gasta la energía; la energía (kWh) es lo que se acumula y lo que cobra el recibo. Una lámpara de 18 W prendida 8 horas usa 18 W × 8 h = 144 Wh = 0.144 kWh. Una hora solar pico es 1 kWh de sol por m²: con 6 horas pico, un panel de 540 W produce cerca de 0.54 kW × 6 h × 0.8 ≈ 2.6 kWh al día.' },
    { t: 'En serie se suma el voltaje; en paralelo, la corriente', p: 'Los paneles de un string van en serie: sus <span class="mag v">voltajes</span> se suman y la <span class="mag i">corriente</span> es la misma. Varios strings van en paralelo y suman sus corrientes. Con 8 paneles de 44.88 V de Voc en serie, el arreglo llega a unos 359 V en circuito abierto. El inversor tiene un máximo de voltaje y de corriente, por eso Solvia lo revisa con la ficha técnica.' },
    { t: 'El inversor busca el punto de máxima potencia', p: 'Un panel puede entregar muchas combinaciones de <span class="mag v">voltaje</span> y <span class="mag i">corriente</span>, pero la <span class="mag p">potencia</span> P = V × I es máxima en un solo punto, el codo de su curva. El inversor lo rastrea (se llama MPPT). Si el arreglo pide más corriente de la que admite su entrada, el inversor recorta y se pierde producción.' },
    { t: 'La batería mueve energía del día a la noche', p: 'Se carga con el sobrante solar y se descarga cuando la carga supera lo que producen los paneles. Su capacidad se mide en kWh, pero solo se usa una parte (la profundidad de descarga) para no dañarla; por eso se compran más kWh nominales de los que realmente entrega.' },
    { t: 'Los kWh más caros son los primeros que quita la solar', p: 'CFE cobra por bloques (básico, intermedio y excedente), cada uno más caro. La producción solar descuenta primero los kWh del bloque más alto, así que cada kWh ahorrado vale más que el precio promedio. El VPN lleva a valor de hoy el dinero de cada año: si es positivo, el sistema devuelve más de lo que cuesta a la tasa elegida.' },
    { t: 'Un cable también es una resistencia', p: 'Por la ley de Ohm, la caída de tensión es ΔV = I × R. Esa tensión se pierde como calor. La resistencia R sube con la distancia y baja con un calibre más grueso, así que Solvia busca el calibre más delgado que mantenga la caída por debajo del límite.' },
    { t: 'Cómo leer el resultado', p: 'Mira tres cifras juntas: el retorno (en cuántos años se paga), el VPN (positivo significa que conviene a la tasa elegida) y el costo nivelado de la energía (lo que cuesta cada kWh solar; conviene si es menor que lo que hoy pagas por kWh).' }
  ];

  function build(ctx) {
    var CAT = ctx.CAT, st = ctx.st, R = ctx.R, rawFld = function () { return ctx.fld.apply(null, arguments); }, sel = ctx.sel;
    var fld = rawFld;
    function err(r) { return '<p class="note2">' + esc(r.error) + '</p>'; }
    function pdays(m) { return R().site.months[m].days; }

    /* ---------- 1. Tus datos y consumo ---------- */
    function formConsumo() {
      var s = st(), rows = s.apps.map(function (a, i) {
        var kwh = S.num(a.qty) * S.num(a.w) * S.num(a.h) / 1000;
        return '<tr><td data-l="Equipo"><input type="text" data-k="apps.' + i + '.name" data-t="s" value="' + esc(a.name) + '" aria-label="Nombre del equipo"></td>' +
          '<td data-l="Cantidad"><input type="number" min="1" step="1" data-k="apps.' + i + '.qty" data-t="n" value="' + esc(a.qty) + '" aria-label="Cantidad"></td>' +
          '<td data-l="Potencia (W)"><input type="number" min="0" step="any" data-k="apps.' + i + '.w" data-t="n" value="' + esc(a.w) + '" aria-label="Potencia en watts"></td>' +
          '<td data-l="Horas por día"><input type="number" min="0" max="24" step="any" data-k="apps.' + i + '.h" data-t="n" value="' + esc(a.h) + '" aria-label="Horas de uso por día"></td>' +
          '<td data-l="Hora de inicio"><input type="number" min="0" max="23" step="1" data-k="apps.' + i + '.start" data-t="n" value="' + esc(a.start) + '" placeholder="24 h" aria-label="Hora de inicio, de 0 a 23; vacío reparte el uso en las 24 horas"></td>' +
          '<td class="r" data-l="Energía (kWh/día)" data-rk="' + i + '">' + nf(kwh, 2) + '</td><td><button type="button" class="x" data-del="' + i + '" aria-label="Quitar ' + esc(a.name) + '">×</button></td></tr>';
      }).join('');
      var states = root.SOLVIA_STATES.lista.map(function (x) { return [x[0], x[0] === 'Sinaloa' ? 'Culiacán, Sinaloa' : x[0]]; });
      var model = S.solar.site({ lat: s.lat, hsp: s.hsp, tilt: 0, az: 0 });
      var gm = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(function (m) {
        var v = s.ghiMonthly && s.ghiMonthly[m] != null ? s.ghiMonthly[m] : '';
        return '<label class="gm"><span>' + MESES[m].slice(0, 3) + '</span><input type="number" step="0.01" min="0.5" max="12" data-gm="' + m + '" value="' + v + '" placeholder="' + nf(model.months[m].ghi, 2) + '" aria-label="Horas solares pico de ' + MESES[m] + '"></label>';
      }).join('');
      var prof = [];
      for (var h = 0; h < 24; h++) prof.push('<label class="gm"><span>' + h + ' h</span><input type="number" step="0.01" min="0" data-prof="' + h + '" aria-label="Carga a las ' + h + ' horas, en kW"></label>');
      var tipos = [['', 'Selecciona…'], ['Casa', 'Casa'], ['Departamento', 'Departamento'], ['Escuela o aula', 'Escuela o aula'], ['Negocio o comercio', 'Negocio o comercio'], ['Oficina', 'Oficina'], ['Bodega o nave', 'Bodega o nave'], ['Otro', 'Otro']];
      return '<h3>1. Tus datos y consumo</h3><p class="sub">Empieza con quién cotiza y dónde está el sitio. Después agrega los equipos y a qué hora se usan: con eso Solvia arma el perfil de 24 horas y lo compara con lo que produce el sol.</p>' +
        '<section class="datos" aria-labelledby="datos-t"><div class="datos-h"><span class="datos-ico" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7"/></svg></span><div><h4 id="datos-t">Tus datos</h4><p>Van en el encabezado de tu propuesta y en el PDF.</p></div></div>' +
        '<div class="cols">' + fld('Nombre o proyecto', 'cliente', { type: 'text', ph: 'Ej. Casa de la familia Pérez', len: 80 }) + sel('Tipo de inmueble', 'tipo', tipos) + '</div>' +
        '<div class="cols">' + fld('Correo (opcional)', 'correo', { type: 'email', ph: 'nombre@correo.com', ac: 'email', len: 80 }) + fld('Teléfono o WhatsApp (opcional)', 'telefono', { type: 'tel', ph: '667 123 4567', ac: 'tel', len: 24 }) + '</div>' +
        '<div class="cols">' + fld('Domicilio o colonia (opcional)', 'direccion', { type: 'text', ph: 'Calle y colonia', ac: 'street-address', len: 90 }) + sel('Estado (define sol y latitud)', 'estado', states, 'Las horas solares pico y la latitud salen de la capital del estado; ajústalas abajo si conoces tu sitio.') + '</div>' +
        '<p class="privacy"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg><span>Tus datos se guardan solo en este navegador y no se envían a ningún servidor. Salen únicamente en tu PDF y en la hoja impresa. El enlace para compartir lleva el nombre del proyecto, pero nunca tu correo, teléfono ni domicilio.</span></p></section>' +
        '<h4>Tus equipos y horarios</h4>' +
        '<div class="tbl"><table class="apps"><thead><tr><th>Equipo</th><th>Cant.</th><th>Potencia (W)</th><th>Horas/día</th><th>Inicio (h)</th><th>kWh/día</th><th></th></tr></thead><tbody id="rows">' + rows + '</tbody></table></div>' +
        '<div class="nav2" style="margin-top:12px"><span><label class="fld" style="display:inline-block;margin:0 8px 0 0"><span class="sr" style="position:absolute;left:-9999px">Equipo típico</span><select id="preset" aria-label="Agregar equipo típico"><option value="">+ Equipo típico…</option>' + PRESETS.map(function (p, i) { return '<option value="' + i + '">' + p[0] + ' · ' + p[1] + ' W</option>'; }).join('') + '</select></label></span>' +
        '<span><button type="button" class="btn line" data-act="addrow">+ Agregar fila vacía</button> <button type="button" class="btn line" data-act="example">Cargar ejemplo del aula</button> <button type="button" class="btn line" data-act="clear">Vaciar</button></span></div>' +
        '<p class="note2" style="margin-top:12px">«Inicio» es la hora del día en que el equipo se enciende; se usa durante las horas indicadas. Si lo dejas vacío, el consumo se reparte parejo en 24 horas (por ejemplo, un router). <strong>Potencia (W)</strong> es qué tan rápido se consume energía; <strong>energía (kWh)</strong> es cuánta se consume en un tiempo.</p>' +
        '<h4>Perfil de 24 horas</h4><div id="profstat"></div><details id="profdet"><summary>Editar el perfil hora por hora (kW promedio en cada hora)</summary><div class="gm-grid">' + prof.join('') + '</div><p><button type="button" class="btn line" data-act="profreset">Volver al perfil calculado con los equipos</button></p><p class="note2">Si cambias una hora, el consumo se toma de este perfil y la tabla de equipos solo sirve de referencia. Útil si tienes la curva de carga de un medidor inteligente.</p></details>' +
        '<h4>Datos del sitio</h4><div class="cols">' +
        fld('Horas solares pico anuales, HSP (h/día)', 'hsp', { step: '0.1', min: 1, max: 9, help: 'Es la radiación horizontal promedio del año en kWh/m² al día. Se reparte por mes y por hora con el modelo solar.' }) +
        fld('Latitud (°N)', 'lat', { step: '0.01', min: 14, max: 33, help: 'Define la altura del sol en cada mes y la duración del día.' }) +
        fld('Factor de desempeño, PR', 'pr', { step: '0.01', min: 0.5, max: 0.95, help: 'Resume pérdidas por temperatura, cableado, inversor y suciedad. 0.80 es un valor habitual.' }) +
        fld('Energía a cubrir (% del consumo)', 'cover', { step: '5', min: 10, max: 150, help: '100 % cubre todo el consumo; menos reduce el tamaño del sistema.' }) + '</div>' +
        '<details><summary>Horas solares pico mes por mes (opcional)</summary><p class="note2" style="margin-top:10px">Los números grises son lo que calcula el modelo para tu latitud y tu HSP anual. Si tienes datos medidos o de Global Solar Atlas, escríbelos aquí y reemplazan al modelo.</p><div class="gm-grid">' + gm + '</div><p><button type="button" class="btn line" data-act="gmreset">Volver al modelo</button></p></details>' +
        '<ul class="errs" id="errs" aria-live="polite"></ul><div id="out"></div>';
    }
    function outConsumo() {
      var r = R(); if (r.error) return err(r);
      var L = r.loads, m = st().monthSel, mo = r.sim.months[m], d = pdays(m);
      var months = MESES.map(function (n, i) { return '<option value="' + i + '"' + (i === +m ? ' selected' : '') + '>' + n + '</option>'; }).join('');
      var batTxt = r.battery ? ' · a baterías ' + nf(mo.toBat / d, 1) + ' · desde baterías ' + nf(mo.fromBat / d, 1) : '';
      return '<div class="tiles">' + tile('Diario', nf(L.dailyKwh, 2), 'kWh') + tile('Mensual', nf(L.monthlyKwh, 1), 'kWh') + tile('Anual', nf(L.annualKwh, 0), 'kWh') + tile('Potencia conectada', nf(L.connectedW / 1000, 2), 'kW') + tile('Pico del perfil', nf(L.peakKw, 2), 'kW', true) + '</div>' +
        (L.manual ? '<p class="note2">Estás usando un perfil horario editado a mano: el consumo diario sale de esas 24 cifras.</p>' : '<div class="chart2"><h5>Consumo diario por equipo</h5>' + CH.barsH(L.rows.map(function (x) { return { l: x.name, v: x.dailyKwh }; }), 'kWh', { label: 'Consumo diario por equipo' }) + '</div>') +
        '<h4>Producción solar contra carga, hora por hora</h4><label class="fld" style="max-width:260px"><span>Día típico de</span><select data-k="monthSel" data-t="n" aria-label="Mes del día típico">' + months + '</select></label>' +
        '<div class="chart2"><h5>Carga (azul claro) y producción (línea azul oscuro) en un día de ' + MESES[m] + ' · el dorado es lo que el sol cubre directo</h5>' + CH.hourly(r, m) + '</div>' +
        '<div class="tiles">' + tile('Producción', nf(mo.pv / d, 1), 'kWh/día') + tile('Consumo directo', nf(mo.direct / d, 1), 'kWh/día') + tile('Excedente', nf((mo.exp + mo.curt) / d, 1), 'kWh/día') + tile('Se compra a la red', nf(mo.imp / d, 1), 'kWh/día') + '</div>' +
        '<p class="note2">Cálculo de cada hora: producción = potencia instalada × irradiancia sobre el panel × PR (recortada por el inversor). El sol cubre primero la carga; el sobrante carga baterías (si hay), luego se exporta; lo que falta lo da la batería o la red' + batTxt + '. Este diseño usa ' + r.layout.nPanels + ' paneles (' + nf(r.layout.kWp, 2) + ' kWp), que puedes cambiar en el paso 2.</p>';
    }

    /* ---------- 2. Paneles y 3D ---------- */
    function optCard(kind, it, selected, extra, badgeHtml) {
      var ver = it.verificado === 'si' ? '' : '<span class="bd nv">' + (it.verificado === 'no' ? 'Sin verificar' : 'Verificar ficha') + '</span>';
      return '<button type="button" class="opt" data-pick="' + kind + '" data-id="' + it.id + '" aria-pressed="' + (selected ? 'true' : 'false') + '"><div class="ill">' + CH.product(kind === 'panelId' ? 'panel' : kind === 'inverterId' ? 'inverter' : 'battery') + '</div><div class="t">' + esc(it.marca + ' ' + it.modelo) + '</div><div class="m">' + extra + '</div><div class="p">' + (it.precio == null ? 'Captura el precio' : mxn(it.precio) + ' MXN') + '</div><div style="margin-top:6px">' + ver + (badgeHtml || '') + '</div></button>';
    }
    function formPaneles() {
      var s = st();
      return '<h3>2. Paneles y techo en 3D</h3><p class="sub">Coloca los módulos sobre tu techo: toca los lugares punteados, arrastra para girar y mueve el sol por mes y hora. Lo que ves aquí es lo que se cotiza: cada panel que agregas o quitas cambia la producción, el presupuesto y los pasos siguientes.</p>' +
        '<div id="v3slot"></div>' +
        '<h4>Panel solar</h4><p class="sub" style="margin-top:-4px">Elige el modelo. El techo en 3D y los números se actualizan al instante.</p><div class="opts">' +
        CAT.panels.map(function (p) { return optCard('panelId', p, s.panelId === p.id, p.w + ' W · ' + (p.voc != null && p.imp != null ? 'Voc ' + p.voc + ' V · Imp ' + p.imp + ' A' : 'especificaciones eléctricas sin verificar')); }).join('') + '</div>' +
        '<details><summary>Orientación y temperaturas de diseño (avanzado)</summary><div class="cols" style="margin-top:10px">' + sel('Orientación del techo', 'az', AZ, 'Hacia dónde mira el panel. En el hemisferio norte el sur produce más.', 'n') +
        fld('Temperatura mínima del sitio (°C)', 'tMin', { step: '1', help: 'A menos temperatura, más voltaje: define el máximo de paneles en serie.' }) + fld('Temperatura de celda en calor (°C)', 'tHot', { step: '1', help: 'A más temperatura, menos voltaje: define el mínimo del rango MPPT.' }) + '</div></details><div id="out"></div>';
    }
    function outPaneles() {
      var r = R(); if (r.error) return err(r);
      var l = r.layout, o = l.opt, s = r.sizing, site = r.site, sv = st(), opt = S.solar.optimalTilt({ lat: sv.lat, hsp: sv.hsp, az: sv.az, ghiMonthly: sv.ghiMonthly });
      var worst = r.site.months.reduce(function (a, m, i) { return m.hspTilt < a.v ? { v: m.hspTilt, i: i } : a; }, { v: 99, i: 0 });
      var fz = sv.forcePanels > 0 ? '<p class="note2">Usas ' + sv.forcePanels + ' paneles elegidos en el techo 3D. <button type="button" class="btn line" data-act="unforce" style="min-height:38px;padding:4px 14px;font-size:14px">Volver al cálculo automático (' + ctx.needed() + ')</button></p>' : '';
      return fz + '<div class="tiles">' + tile('Potencia FV requerida', nf(s.kWpReq, 2), 'kWp') + tile('Paneles mínimos', l.nMin, '') + tile('Paneles del diseño', l.nPanels, '', true) + tile('Potencia instalada', nf(l.kWp, 2), 'kWp') + '</div>' +
        '<p><strong>Cálculo:</strong> ' + nf(s.kWhDayTarget, 2) + ' kWh/día ÷ (' + nf(site.hspTilt, 2) + ' HSP en el plano inclinado × ' + nf(sv.pr, 2) + ' PR) = ' + nf(s.kWpReq, 3) + ' kWp → ' + nf(s.kWpReq * 1000, 0) + ' W ÷ ' + r.panel.w + ' W = ' + l.nMin + ' paneles.</p>' +
        '<p><strong>Sol en tu sitio:</strong> la radiación horizontal de ' + nf(site.hspGhi, 2) + ' HSP pasa a ' + nf(site.hspTilt, 2) + ' HSP con ' + site.tilt + '° de inclinación y orientación ' + (site.az === 0 ? 'sur' : site.az + '° del sur') + '. La inclinación que más energía anual da en tu latitud (' + nf(site.lat, 1) + '°) es ' + opt.tilt + '° (' + nf(opt.v, 2) + ' HSP). El peor mes es ' + MESES[worst.i] + ' con ' + nf(worst.v, 2) + ' HSP.' +
        (Math.abs(opt.tilt - site.tilt) >= 3 ? ' <button type="button" class="btn line" data-act="optilt" style="min-height:36px;padding:3px 12px;font-size:14px">Usar ' + opt.tilt + '°</button>' : '') + '</p>' +
        '<div class="chart2"><h5>Horas solares pico por mes</h5>' + CH.hspChart(r) + '</div>' +
        '<h4>Conexión serie / paralelo</h4>' + (o ? '<p>Con el inversor seleccionado se permiten entre <strong>' + o.nsMin + '</strong> y <strong>' + o.nsMax + '</strong> paneles en serie (Voc en frío ' + nf(o.vocCold, 1) + ' V por panel; Vmp en calor ' + nf(o.vmpHot, 1) + ' V). Diseño: <strong>' + l.ns + ' en serie × ' + l.strings + ' string(s)</strong>' + (l.nPanels !== l.nMin ? ' (se ajusta de ' + l.nMin + ' a ' + l.nPanels + ' paneles para tener strings iguales)' : '') + '.</p>' : '<p class="note2">Faltan datos eléctricos verificados del panel o del inversor, así que el arreglo es una estimación: ' + l.ns + ' en serie × ' + l.strings + ' string(s).</p>') +
        '<div class="chart2"><h5>Arreglo propuesto</h5>' + CH.layout(r) + '</div>' + (r.panel.nota ? '<p class="note2">' + esc(r.panel.nota) + '</p>' : '');
    }

    /* ---------- 3. Inversor ---------- */
    function modeHelp() { return { red: 'Conectado a la red: sin baterías, la red de CFE funciona como respaldo y los excedentes se compensan.', hibrido: 'Híbrido: se conecta a la red y guarda energía en baterías para respaldo y uso nocturno.', aislado: 'Aislado: no hay red; las baterías deben cubrir las noches y los días nublados.' }[st().mode]; }
    function formInversor() {
      var s = st(), modeBtns = Object.keys(MODES).map(function (m) { return '<button type="button" data-mode="' + m + '" aria-pressed="' + (s.mode === m) + '">' + MODES[m] + '</button>'; }).join('');
      return '<h3>3. Inversor</h3><p class="sub">El inversor convierte la corriente directa de los paneles en corriente alterna. Solvia revisa tensión, corriente y potencia con la ficha técnica.</p>' +
        '<span class="fld"><span style="font-weight:600;color:var(--ink-2)">Esquema del sistema</span></span><div class="tabs" role="group" aria-label="Esquema del sistema">' + modeBtns + '</div>' +
        '<p class="note2" id="modehelp">' + modeHelp() + '</p><div style="margin:10px 0"><button type="button" class="btn line" data-act="suggest">Sugerir el mejor inversor compatible</button></div><div class="opts" id="invopts"></div><div id="out"></div>';
    }
    function invOpts() {
      var s = st(), r = R();
      return CAT.inverters.map(function (i) {
        var info = (i.tipo === 'red' ? 'Red · ' : i.tipo === 'hibrido' ? 'Híbrido · ' : 'Aislado · ') + i.acKw + ' kW · ' + (i.vdcMax != null ? 'Vdc máx. ' + i.vdcMax + ' V · ' + i.mppt + ' MPPT' : 'límites FV sin verificar');
        var bd = '';
        if (r && !r.error) { var a = S.autoInverter({ inverters: [i] }, { panel: r.panel, nMin: r.layout.nMin, mode: s.mode, tMin: s.tMin, tHot: s.tHot, battery: s.mode === 'red' ? null : U.byId(CAT.batteries, s.batteryId), site: r.site }); bd = ' ' + badge(a[0] ? a[0].status : 'fail'); }
        return optCard('inverterId', i, s.inverterId === i.id, info, bd);
      }).join('');
    }
    function outInversor() {
      var r = R(); if (r.error) return err(r);
      var c = r.compat, inv = r.inverter, clipTxt = '';
      if (r.clip && r.clip.iLim != null && r.panel.imp > r.clip.iLim) clipTxt = '<p class="note2"><strong>Corriente del MPPT.</strong> El panel entrega hasta ' + nf(r.panel.imp, 2) + ' A en su punto de máxima potencia y cada entrada del inversor admite ' + nf(r.clip.iLim, 1) + ' A por string. Cuando el panel quiere dar más, el MPPT sube un poco el voltaje y el panel produce menos corriente: no se daña, solo recorta. Con la curva del panel, esa pérdida anual sale de <strong>' + nf(r.clip.loss * 100, 2) + ' %</strong>' + (r.clip.loss <= 0.03 ? ', menor al 3 % que Solvia acepta, así que la combinación es compatible.' : ', mayor al 3 %, por eso se marca como advertencia.') + ' La corriente de cortocircuito sí está dentro del límite del inversor (' + (inv.iscMaxMppt != null ? nf(r.panel.isc, 2) + ' A ≤ ' + inv.iscMaxMppt + ' A' : 'sin dato verificado') + ').</p>';
      return '<h4>Compatibilidad del ' + esc(inv.marca + ' ' + inv.modelo) + ' ' + badge(c.status) + '</h4>' + chkList(c.items) + clipTxt +
        '<div class="tiles">' + tile('Potencia FV (DC)', nf(c.dcKw, 2), 'kWp') + tile('Potencia del inversor (AC)', nf(c.acKw, 1), 'kW') + tile('Relación DC/AC', nf(c.ratio, 2), '', true) + tile('Inversores', r.layout.nInverters, '') + tile('Recorte por CA', nf(r.prod.acClipLoss * 100, 1), '%') + '</div>' +
        (inv.nota ? '<p class="note2">' + esc(inv.nota) + '</p>' : '') + (inv.datasheet ? '<p><a href="' + inv.datasheet + '" target="_blank" rel="noopener">Hoja de datos del fabricante ↗</a></p>' : '<p>Hoja de datos: no verificada.</p>');
    }

    /* ---------- 4. Baterías ---------- */
    function formBaterias() {
      var s = st();
      if (s.mode === 'red') return '<h3>4. Baterías</h3><p class="sub">Con el esquema «Conectado a la red» no se necesitan baterías.</p><p class="note2">Si quieres respaldo para apagones o uso nocturno, cambia el esquema a <strong>Híbrido</strong> o <strong>Aislado</strong>.</p><button type="button" class="btn line" data-mode="hibrido">Cambiar a híbrido</button><div id="out"></div>';
      return '<h3>4. Baterías</h3><p class="sub">Define cuántas horas de autonomía quieres y qué parte del consumo respaldar. Solvia calcula la cantidad, revisa la compatibilidad y simula cómo se cargan y descargan hora por hora.</p><div class="opts">' +
        CAT.batteries.map(function (b) { return optCard('batteryId', b, s.batteryId === b.id, b.quimica + ' · ' + (b.vNom ? b.vNom + ' V · ' + b.ah + ' Ah · ' : '') + nf(b.kwh, 2) + ' kWh · DoD ' + b.dod + ' %'); }).join('') + '</div>' +
        '<div class="cols">' + fld('Autonomía deseada (horas)', 'autonomyH', { step: '1', min: 1, max: 72, help: 'Horas que la batería sostiene las cargas respaldadas sin sol ni red.' }) + fld('Carga respaldada (% del consumo)', 'backupPct', { step: '5', min: 5, max: 100, help: 'Qué parte del consumo se mantiene en un apagón (ej. iluminación y cómputo).' }) +
        (s.mode === 'hibrido' ? fld('Reserva para apagones (% de la batería)', 'reservePct', { step: '5', min: 0, max: 90, help: 'La batería no baja de este nivel en uso diario, para tener respaldo si falla la red.' }) : '') + '</div><div id="out"></div>';
    }
    function outBaterias() {
      var r = R(); if (st().mode === 'red' || r.error || !r.battery) return '';
      var s = st(), b = U.byId(CAT.batteries, s.batteryId), B = r.battery, m = s.monthSel;
      var items = r.compat.items.filter(function (i) { return /atería|batería|puerto de batería/.test(i.t); });
      var life = r.batteryLife;
      return '<div class="tiles">' + tile('Energía útil necesaria', nf(B.needKwh, 2), 'kWh') + tile('Baterías', B.n, '', true) + tile('Capacidad nominal', nf(B.totalNominalKwh, 2), 'kWh') + tile('Autonomía lograda', nf(B.autonomyH, 1), 'h') + tile('Ciclos al año', nf(r.use.cyclesPerYear, 0), '') + (life ? tile('Vida estimada', nf(life.years, 1), 'años') : '') + '</div>' +
        '<p><strong>Cálculo:</strong> potencia promedio respaldada = ' + nf(r.loads.dailyKwh, 2) + ' kWh ÷ 24 h × ' + s.backupPct + ' % = ' + nf(B.avgKw * 1000, 0) + ' W. Energía = ' + nf(B.avgKw * 1000, 0) + ' W × ' + s.autonomyH + ' h ÷ ' + b.eficiencia + ' % de eficiencia = ' + nf(B.needKwh, 2) + ' kWh útiles; cada módulo aporta ' + nf(B.usableEach, 2) + ' kWh (DoD ' + b.dod + ' %).</p>' +
        '<p><strong>Conexión:</strong> ' + esc(B.conexion) + '.</p>' +
        '<div class="chart2"><h5>Día típico de ' + MESES[m] + ': carga, producción y nivel de la batería (línea verde punteada)</h5>' + CH.hourly(r, m) + '</div>' +
        (life ? '<p class="note2">Vida estimada = el menor entre 15 años de calendario y ' + (b.ciclos || 6000) + ' ciclos ÷ ' + nf(life.cyclesPerYear, 0) + ' ciclos al año = ' + nf(life.years, 1) + ' años. El costo del reemplazo entra en el flujo de efectivo.</p>' : '') +
        '<h4>Compatibilidad batería–inversor</h4>' + chkList(items.length ? items : [{ s: 'nv', t: 'Sin datos suficientes para validar la batería.' }]) + (b.nota ? '<p class="note2">' + esc(b.nota) + '</p>' : '');
    }

    /* ---------- 5. Tarifa y finanzas ---------- */
    function formEconomia() {
      var s = st(), isOff = s.mode === 'aislado', T = root.SOLVIA_TARIFFS, t26 = T.precios26;
      var tops = Object.keys(T.lista).map(function (id) { return [id, T.lista[id].nombre + ' (DAC desde ' + T.lista[id].dac + ' kWh)']; }).concat([['DAC', 'DAC (alto consumo), precio fijo por kWh'], ['plana', 'Tarifa plana (un solo precio por kWh)']]);
      var meses = MESES.map(function (n, i) { return [i + 1, n]; });
      var tiered = s.tarifaId !== 'plana' && s.tarifaId !== 'DAC';
      return '<h3>5. Tarifa y finanzas</h3><p class="sub">La tarifa de CFE tiene bloques: los primeros kWh del mes cuestan menos y los de más consumo cuestan más. Con paneles, los kWh caros son los primeros que dejas de pagar.</p><div class="cols">' +
        sel('Tarifa del recibo', 'tarifaId', tops, 'Está impresa en tu recibo. Si el consumo promedio de 12 meses supera el límite, CFE te pasa a DAC.') +
        (s.tarifaId === 'plana' ? fld('Precio por kWh (MXN)', 'tarifaPlano', { step: '0.01', min: 0, help: 'Promedio de tu recibo; 2.50 es un valor de ejemplo.' }) : '') +
        (s.tarifaId === 'DAC' || tiered ? fld('Precio DAC (MXN/kWh)', 'precioDAC', { step: '0.01', min: 0, ph: nf(T.dac.precio, 2), help: 'Precio de referencia; CFE publica uno distinto por región (≈4 a 7).' }) : '') +
        (tiered ? sel('Inicio del verano tarifario', 'veranoInicio', meses, 'El verano dura 6 meses seguidos y depende de tu localidad.', 'n') : '') +
        (s.tarifaId !== 'plana' ? sel('El recibo incluye IVA (16 %)', 'iva', [['true', 'Sí, mostrar con IVA'], ['false', 'No, sin IVA']], '', 'b') : '') + '</div>' +
        (tiered ? '<details><summary>Precios por kWh de CFE (editables)</summary><div class="cols" style="margin-top:10px">' + fld('Básico (MXN/kWh)', 'precios.b', { step: '0.001', min: 0, ph: nf(t26.b, 3) }) + fld('Intermedio (MXN/kWh)', 'precios.i', { step: '0.001', min: 0, ph: nf(t26.i, 3) }) + fld('Excedente (MXN/kWh)', 'precios.e', { step: '0.001', min: 0, ph: nf(t26.e, 3) }) + '</div><p class="note2">Vacío usa el precio de referencia de 2026. Los precios de verano son una estimación de Solvia; confírmalos con tu recibo.</p></details>' : '') +
        (isOff ? '' : '<span class="fld"><span style="font-weight:600;color:var(--ink-2)">Esquema de interconexión</span></span><div class="tabs" role="group" aria-label="Esquema de interconexión"><button type="button" data-scheme="medicion" aria-pressed="' + (s.scheme === 'medicion') + '">Medición neta</button><button type="button" data-scheme="facturacion" aria-pressed="' + (s.scheme === 'facturacion') + '">Facturación neta</button></div>' +
          '<div class="cols">' + (s.scheme === 'facturacion' ? fld('Precio de venta de excedentes (MXN/kWh)', 'exportPrice', { step: '0.01', min: 0, help: 'Supuesto editable; confírmalo con tu proveedor.' }) : '') + '</div>') +
        '<h4>Costos adicionales (supuestos editables)</h4><div class="cols">' + fld('Estructura y montaje (MXN por panel)', 'costs.estructura', { step: '50' }) + fld('Cableado y protecciones (MXN)', 'costs.cableado', { step: '100' }) + fld('Mano de obra (MXN)', 'costs.mano', { step: '100' }) + (isOff ? '' : fld('Trámite de interconexión (MXN)', 'costs.tramite', { step: '100' })) + '</div>' +
        '<details><summary>Supuestos del análisis financiero</summary><div class="cols" style="margin-top:10px">' + fld('Degradación anual del panel (%)', 'degr', { step: '0.1', min: 0, max: 3 }) + fld('Aumento anual de tarifa (%)', 'esc', { step: '0.5', min: 0, max: 15, help: '0 % es conservador.' }) + fld('Tasa de descuento (%)', 'desc', { step: '0.5', min: 0, max: 30, help: 'Lo que rendiría tu dinero en otra inversión; se usa para el VPN y el costo nivelado.' }) + fld('Mantenimiento anual (% del equipo)', 'om', { step: '0.1', min: 0, max: 5 }) + fld('Año de reemplazo del inversor', 'invYear', { step: '1', min: 5, max: 24, help: 'Los inversores suelen durar de 10 a 12 años.' }) + '</div></details>' +
        '<ul class="errs" id="errs" aria-live="polite"></ul><div id="out"></div>';
    }
    function budgetTable(r) {
      var rows = r.budget.items.map(function (i) { return '<tr><td>' + esc(i.k) + '<br><small>' + esc(i.desc) + '</small></td><td class="r">' + i.qty + '</td><td class="r">' + mxn(i.unit) + '</td><td class="r">' + mxn(i.total) + '</td><td><small>' + (i.verified ? esc(i.src) + ' · ' + i.date + (i.url ? ' · <a href="' + i.url + '" target="_blank" rel="noopener">fuente</a>' : '') : 'Supuesto editable') + '</small></td></tr>'; }).join('');
      return '<div class="tbl"><table><thead><tr><th>Concepto</th><th class="r">Cant.</th><th class="r">P. unitario</th><th class="r">Subtotal</th><th>Fuente / fecha</th></tr></thead><tbody>' + rows + '<tr class="tot"><td>Inversión total estimada</td><td></td><td></td><td class="r">' + mxn(r.budget.total) + '</td><td>MXN</td></tr></tbody></table></div>';
    }
    function tierTable(r) {
      var m = st().monthSel, b0 = r.bills.base.bills[m], b1 = r.bills.withSolar.bills[m];
      function det(b) {
        if (!b.det) return '<tr><td colspan="3">' + (b.tipo === 'DAC' ? 'Tarifa DAC: precio único por kWh más cargo fijo' : 'Tarifa plana') + '</td></tr>';
        return b.det.filter(function (x) { return x.kwh > 0; }).map(function (x) { return '<tr><td>' + { b: 'Básico', i: 'Intermedio', a: 'Intermedio alto', e: 'Excedente' }[x.t] + '</td><td class="r">' + nf(x.kwh, 1) + ' kWh × ' + mxn(x.p) + '</td><td class="r">' + mxn(x.cost) + '</td></tr>'; }).join('');
      }
      function tab(t, b) { return '<div class="tbl"><table style="min-width:0"><caption style="text-align:left;font-weight:700;color:var(--ink);padding:6px 0">' + t + ': ' + nf(b.kwh, 0) + ' kWh facturables</caption><tbody>' + det(b) + '<tr class="tot"><td colspan="2">Total con ' + (st().iva === false || st().tarifaId === 'plana' ? 'IVA no incluido' : 'IVA') + '</td><td class="r">' + mxn(b.total) + '</td></tr></tbody></table></div>'; }
      return '<div class="dash">' + tab('Sin solar, ' + MESES[m], b0) + tab('Con solar, ' + MESES[m], b1) + '</div>';
    }
    function sensTable(sn) {
      var rows = [sn.base].concat(sn.rows).map(function (x, i) { return '<tr' + (i === 0 ? ' class="tot"' : '') + '><td>' + x.label + '</td><td class="r">' + mxn0(x.invest) + '</td><td class="r">' + mxn0(x.savings) + '</td><td class="r">' + mxn0(x.npv) + '</td><td class="r">' + (x.irr == null ? '—' : nf(x.irr * 100, 1) + ' %') + '</td><td class="r">' + (x.payback == null ? '> 25' : nf(x.payback, 1)) + '</td></tr>'; }).join('');
      return '<div class="tbl"><table><thead><tr><th>Caso</th><th class="r">Inversión</th><th class="r">Ahorro año 1</th><th class="r">VPN</th><th class="r">TIR</th><th class="r">Retorno (años)</th></tr></thead><tbody>' + rows + '</tbody></table></div>';
    }
    function scenTable(sc) {
      return '<div class="sc-grid">' + sc.map(function (x) {
        var on = x.mode === st().mode, head = '<h5>' + MODES[x.mode] + (on ? ' · el que estás usando' : '') + '</h5>';
        if (x.error) return '<div class="sc' + (on ? ' on' : '') + '">' + head + '<p>' + esc(x.error) + '</p></div>';
        var q = x.R, rows = [['Inversor', q.inverter.marca + ' ' + q.inverter.modelo], ['Baterías', q.battery ? q.battery.n + ' × ' + ((U.byId(CAT.batteries, q.inp.batteryId) || {}).modelo || 'batería') : 'Sin baterías'], ['Inversión', mxn0(q.budget.total)], ['Ahorro año 1', mxn0(q.bills.savings)], ['VPN', mxn0(q.cash.npv)], ['TIR', q.cash.irr == null ? '—' : nf(q.cash.irr * 100, 1) + ' %'], ['Retorno', q.cash.payback == null ? '> 25 años' : nf(q.cash.payback, 1) + ' años'], ['Costo nivelado', mxn(q.cash.lcoe) + '/kWh'], ['Cubre del consumo', nf(q.use.covered * 100, 0) + ' %'], ['Respaldo en apagón', q.battery ? nf(q.battery.autonomyH, 1) + ' h' : 'No']];
        return '<div class="sc' + (on ? ' on' : '') + '">' + head + rows.map(function (p) { return '<div class="sc-row"><span>' + p[0] + '</span><b>' + esc(p[1]) + '</b></div>'; }).join('') + '</div>';
      }).join('') + '</div>';
    }
    function outEconomia() {
      var r = R(); if (r.error) return err(r);
      var u = r.use, c = r.cash, s = st(), sn = ctx.sens(), sc = ctx.scen(), m = s.monthSel;
      var months = MESES.map(function (n, i) { return '<option value="' + i + '"' + (i === +m ? ' selected' : '') + '>' + n + '</option>'; }).join('');
      var repl = r.repl.length ? '<ul class="plain">' + r.repl.map(function (x) { return '<li>Año ' + x.year + ': ' + x.what.toLowerCase() + ', ' + mxn0(x.cost) + '</li>'; }).join('') + '</ul>' : '';
      return '<div class="tiles">' + tile('Inversión', mxn0(r.budget.total), 'MXN', true) + tile('Ahorro año 1', mxn0(u.savings), 'MXN') + tile('Retorno', c.payback == null ? '> 25' : nf(c.payback, 1), 'años') + tile('VPN', mxn0(c.npv), 'MXN') + tile('TIR', c.irr == null ? '—' : nf(c.irr * 100, 1), '%') + tile('Costo nivelado', nf(c.lcoe, 2), 'MXN/kWh') + '</div>' +
        '<p class="note2"><strong>Cómo leerlo.</strong> El <strong>VPN</strong> (valor presente neto) suma los ahorros de 25 años traídos a hoy con una tasa de ' + nf(s.desc, 1) + ' % y resta la inversión: si es positivo, el sistema rinde más que esa tasa. La <strong>TIR</strong> es la tasa a la que el VPN sería cero. El <strong>costo nivelado</strong> (LCOE) es lo que te cuesta cada kWh solar a lo largo de la vida del sistema (' + mxn0(c.pvCost) + ' de costos traídos a hoy ÷ ' + nf(c.pvEnergy, 0) + ' kWh traídos a hoy); compáralo con lo que pagas a CFE.</p>' +
        (r.bills.base.dac ? '<p class="note2">Sin solar tu consumo promedio (' + nf(r.bills.base.avgKwh, 0) + ' kWh/mes) cae en <strong>DAC</strong>. Con solar' + (r.bills.withSolar.dac ? ' sigues en DAC.' : ' el consumo neto baja y sales de DAC, lo que explica gran parte del ahorro.') + '</p>' : '') +
        '<h4>Recibo mes por mes</h4><div class="chart2"><h5>MXN por mes sin solar y con solar</h5>' + CH.bills(r) + '</div>' +
        '<label class="fld" style="max-width:260px"><span>Ver el desglose de</span><select data-k="monthSel" data-t="n" aria-label="Mes del desglose">' + months + '</select></label>' + tierTable(r) +
        '<p style="margin-top:12px"><strong>Energía aprovechada:</strong> ' + nf(u.used, 0) + ' kWh/año de ' + nf(r.loads.annualKwh, 0) + ' kWh consumidos (autoconsumo directo ' + nf(u.direct, 0) + ' kWh' + (u.batUsed ? ', desde baterías ' + nf(u.batUsed, 0) + ' kWh' : '') + (u.credited ? ', compensados ' + nf(u.credited, 0) + ' kWh' : '') + '). Excedentes: ' + nf(u.exported, 0) + ' kWh/año.</p><p class="note2">' + esc(r.interconnection) + '</p>' +
        '<h4>Presupuesto</h4>' + budgetTable(r) +
        '<h4>Flujo de efectivo a 25 años</h4><div class="chart2"><h5>Ahorro acumulado menos inversión</h5>' + CH.cumLine(r) + '</div>' + (repl ? '<p><strong>Reemplazos considerados:</strong></p>' + repl : '') +
        '<div class="tbl"><table><thead><tr><th>Horizonte</th><th class="r">Ahorro acumulado</th><th class="r">Balance neto</th></tr></thead><tbody>' + [10, 15, 20, 25].map(function (y) { return '<tr><td>' + y + ' años</td><td class="r">' + mxn0(r.cumAt(y) + r.budget.total) + '</td><td class="r">' + mxn0(r.cumAt(y)) + '</td></tr>'; }).join('') + '</tbody></table></div>' +
        (sn ? '<h4>¿Y si cambian la tarifa o el precio?</h4><p class="sub" style="margin:0 0 8px">Cada renglón cambia un supuesto y deja los demás igual.</p>' + sensTable(sn) : '') +
        (sc ? '<h4>Red contra híbrido, lado a lado</h4><p class="sub" style="margin:0 0 8px">Cada columna usa el mejor inversor compatible del catálogo para ese esquema, con el mismo panel y la misma tarifa.</p>' + scenTable(sc) : '');
    }

    /* ---------- 6. Cables y protecciones ---------- */
    function formCables() {
      var s = st();
      return '<h3>6. Cables y protecciones</h3><p class="sub">Captura qué tan lejos están los equipos. Solvia calcula la caída de tensión con la ley de Ohm (ΔV = I × R) y elige el calibre más delgado que aguanta la corriente y no pierde más del límite.</p><div class="cols">' +
        fld('Distancia de los paneles al inversor (m, un solo sentido)', 'wire.dc', { step: '1', min: 1, max: 300, help: 'Del último panel al inversor, por el camino real del cable.' }) +
        fld('Distancia del inversor al tablero (m)', 'wire.ac', { step: '1', min: 1, max: 300 }) + (s.mode !== 'red' ? fld('Distancia de baterías al inversor (m)', 'wire.bat', { step: '0.5', min: 0.5, max: 30 }) : '') +
        fld('Temperatura del cable en el techo (°C)', 'wire.tAmb', { step: '1', min: 20, max: 90, help: 'Un cable al sol en el techo ronda los 70 °C y por eso aguanta menos corriente.' }) +
        fld('Caída máxima en CC (%)', 'wire.maxDc', { step: '0.5', min: 0.5, max: 5, help: 'Se recomienda 2 % o menos.' }) + fld('Caída máxima en CA (%)', 'wire.maxAc', { step: '0.5', min: 0.5, max: 5, help: 'Se recomienda 2 % o menos.' }) + '</div><ul class="errs" id="errs" aria-live="polite"></ul><div id="out"></div>';
    }
    function wiringTables(w) {
      var rows = w.items.map(function (i) { return '<tr><td>' + esc(i.k) + '<br><small>' + esc(i.detail) + '</small></td><td class="r"><b>' + esc(i.awg) + '</b> AWG</td><td class="r">' + nf(i.pct, 2) + ' %</td><td class="r">' + nf(i.loss, 0) + ' W</td><td>' + badge(i.ok ? 'ok' : 'fail') + '</td></tr>'; }).join('');
      var prot = w.protections.map(function (p) { return '<tr><td>' + esc(p.k) + '</td><td><b>' + esc(p.v) + '</b></td><td><small>' + esc(p.note) + '</small></td></tr>'; }).join('');
      return '<div class="tbl"><table><thead><tr><th>Tramo</th><th class="r">Calibre</th><th class="r">Caída</th><th class="r">Pérdida a plena carga</th><th>Estado</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
        '<h4>Protecciones</h4><div class="tbl"><table><thead><tr><th>Protección</th><th>Valor</th><th>Por qué</th></tr></thead><tbody>' + prot + '</tbody></table></div>';
    }
    function outCables() {
      var r = R(); if (r.error) return err(r); var w = r.wiring; if (!w) return '';
      function ohm(x, name, unit) {
        if (!x || !x.pick) return '';
        var c = x.pick.cable, v = c.vd;
        return '<li><strong>' + name + ':</strong> I = ' + nf(x.I, 2) + ' A, distancia ' + x.L + ' m por conductor. Resistencia R = ρ × 2L ÷ A = ' + nf(S.wiring.rho(75), 5) + ' Ω·mm²/m × ' + nf(2 * x.L, 0) + ' m ÷ ' + nf(c.mm2, 2) + ' mm² = ' + nf(v.R, 4) + ' Ω. Caída ΔV = I × R = ' + nf(x.I, 2) + ' × ' + nf(v.R, 4) + ' = <strong>' + nf(v.dv, 2) + ' V</strong>, que es ' + nf(v.pct, 2) + ' % de ' + nf(x.V, 0) + ' V (límite ' + x.maxPct + ' %). Calibre por caída: ' + (x.pick.byDv || 'ninguno de la tabla') + (x.pick.byDv ? ' AWG' : '') + '; por corriente (con ' + nf(x.pick.fT, 2) + ' de factor por temperatura, se necesitan ' + nf(x.pick.need, 1) + ' A): ' + (x.pick.byAmp || 'ninguno de la tabla') + (x.pick.byAmp ? ' AWG' : '') + '. ' + (x.pick.ok ? 'Se usa el más grueso: <strong>' + c.awg + ' AWG</strong>.' : '<strong>No cumple:</strong> el cable más grueso de la tabla (' + c.awg + ' AWG) queda en ' + nf(c.vd.pct, 2) + ' % de caída. Acorta la distancia o sube el límite permitido.') + '</li>';
      }
      return '<div class="tiles">' + tile('Cable de string (CC)', w.dc && w.dc.pick ? w.dc.pick.cable.awg : '—', 'AWG', true) + tile('Cable de CA', w.ac && w.ac.pick ? w.ac.pick.cable.awg : '—', 'AWG') + tile('Caída CC', w.dc && w.dc.pick ? nf(w.dc.pick.cable.vd.pct, 2) : '—', '%') + tile('Caída CA', w.ac && w.ac.pick ? nf(w.ac.pick.cable.vd.pct, 2) : '—', '%') + '</div>' +
        '<ul class="plain">' + ohm(w.dc, 'Paneles → inversor (CC)') + ohm(w.ac, 'Inversor → tablero (CA)') + ohm(w.bat, 'Baterías → inversor') + '</ul>' + wiringTables(w) +
        (w.notes.length ? '<ul class="errs">' + w.notes.map(function (n) { return '<li>' + esc(n) + '</li>'; }).join('') + '</ul>' : '') +
        '<p class="note2">Las ampacidades usan la tabla de conductores de cobre a 90 °C con factor por temperatura. Los valores son una guía de diseño: la instalación debe cumplir la NOM-001-SEDE vigente y la revisa un técnico o una unidad de verificación.</p>';
    }

    /* ---------- 7. Resultados ---------- */
    function formResultados() { return '<h3>7. Resultados y propuesta</h3><p class="sub">Resumen del sistema. Genera la propuesta con folio y firma, imprime la cotización o comparte un enlace con todos los datos.</p><div id="out"></div>'; }
    function outResultados() {
      var r = R(); if (r.error) return err(r);
      var c = r.compat, cs = r.cash, m = st().monthSel;
      var bar = '<div class="pdfbar"><p><strong>Propuesta técnica y económica.</strong> Incluye folio, vigencia de precios de 15 días, cálculo de cables y protecciones, finanzas y bloque de firma.</p><span class="pdfbtns"><button type="button" class="btn primary" data-act="pdf" id="pdfbtn">Generar PDF</button> <button type="button" class="btn line" data-act="print">Imprimir</button> <button type="button" class="btn line" data-act="share">Copiar enlace</button></span></div><p class="note2" id="shareout" hidden></p>';
      return '<div class="tiles">' + tile('Consumo', nf(r.loads.dailyKwh, 1), 'kWh/día') + tile('Sistema FV', nf(r.layout.kWp, 2), 'kWp', true) + tile('Producción', nf(r.prod.yearKwh, 0), 'kWh/año') + tile('Inversión', mxn0(r.budget.total), 'MXN') + tile('Retorno', cs.payback == null ? '> 25' : nf(cs.payback, 1), 'años', true) + tile('VPN', mxn0(cs.npv), 'MXN') + tile('TIR', cs.irr == null ? '—' : nf(cs.irr * 100, 1), '%') + tile('Costo nivelado', nf(cs.lcoe, 2), 'MXN/kWh') + tile('Compatibilidad', badge(c.status), '') + '</div>' + bar +
        '<div class="dash"><div class="chart2"><h5>Día típico de ' + MESES[m] + ': carga y producción</h5>' + CH.hourly(r, m) + '</div>' +
        '<div class="chart2"><h5>Producción y consumo por mes (kWh)</h5>' + CH.monthly(r) + '</div>' +
        '<div class="chart2"><h5>Recibo con y sin solar (MXN por mes)</h5>' + CH.bills(r) + '</div>' +
        '<div class="chart2"><h5>Ahorro acumulado a 25 años (MXN)</h5>' + CH.cumLine(r) + '</div>' +
        '<div class="chart2"><h5>Dónde se va la inversión (MXN)</h5>' + CH.barsH(r.budget.items.map(function (i) { return { l: i.k, v: i.total, c: i.verified ? '#3F67E3' : '#D4AF37' }; }), '', { dec: 0, lw: 235 }) + '<small>Azul: equipos con precio de tienda · dorado: supuestos editables.</small></div>' +
        '<div class="chart2"><h5>Consumo por equipo (kWh/día)</h5>' + CH.barsH(r.loads.rows.map(function (x) { return { l: x.name, v: x.dailyKwh }; }), 'kWh') + '</div></div>' +
        '<h4>Configuración eléctrica</h4><div class="chart2">' + CH.diagram(r) + '</div><h4>Verificación de compatibilidad ' + badge(c.status) + '</h4>' + chkList(c.items) +
        (r.warnings.length ? '<ul class="errs">' + r.warnings.map(function (w) { return '<li>' + esc(w) + '</li>'; }).join('') + '</ul>' : '') +
        '<p><a href="#memoria">Ver cómo se calcularon estos números, paso a paso ↓</a></p>' +
        '<div class="note2"><strong>Alcance.</strong> Es un dimensionamiento y una cotización preliminar, no un proyecto ejecutivo. Los ahorros son estimaciones que dependen de la tarifa, la radiación y las pérdidas; no se garantizan. Los precios provienen de Syscom (paneles) y PGI Energy (inversores y baterías), consultados el ' + CAT.fecha + '; los datos marcados como «no verificado» deben confirmarse con la ficha del fabricante.</div>';
    }

    return [[formConsumo, outConsumo], [formPaneles, outPaneles], [formInversor, outInversor], [formBaterias, outBaterias], [formEconomia, outEconomia], [formCables, outCables], [formResultados, outResultados]].map(function (v) { return { form: v[0], out: v[1] }; })
      .concat([{ invOpts: invOpts, modeHelp: modeHelp }]);
  }
  root.SolviaSteps = { build: build, IDEAS: IDEAS, MODES: MODES, MESES: MESES, PRESETS: PRESETS };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.SolviaSteps;
})(typeof window !== 'undefined' ? window : globalThis);
