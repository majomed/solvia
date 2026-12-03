/* Cotizador 3D de Solvia: motor 3D propio sobre canvas (sin librerías). */
(function () {
  'use strict';
  var root = document.getElementById('v3'); if (!root) return;
  var cv = document.getElementById('v3cv'), ctx = cv.getContext('2d');
  var REDUCE = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var SIZES = { s: { cols: 6, rows: 2, name: 'Pequeño' }, m: { cols: 8, rows: 3, name: 'Mediano' }, l: { cols: 12, rows: 4, name: 'Grande' } };
  var PW = 1.134, PH = 2.278, GAP = 0.05, WALL = 3;
  var st = { type: 'casa', size: 'm', tilt: 20, day: new Date().getMonth(), hour: 12, on: [], strings: false, auto: !REDUCE, touched: false, yaw: 0.6, pitch: 0.46, dist: 0, play: false };
  var cam = {}, slotsScr = [], hover = -1, R = null, anim = [], dragging = false, lastT = 0, userAt = 0;
  var $ = function (id) { return document.getElementById(id); };
  var nf = function (n, d) { return Number(n).toLocaleString('es-MX', { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 }); };
  var DIAS = window.Solvia.solar.DIA_TIPICO, MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  var PAL = { night: '#0A1850', brown: '#14339A', brown2: '#2A4CC4', orange: '#1D41C4', yellow: '#D4AF37', cream: '#F5F8FE', cream2: '#D3DEF7' };

  /* ---- vectores ---- */
  function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function norm(a) { var l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
  function hex(h) { return [parseInt(h.substr(1, 2), 16), parseInt(h.substr(3, 2), 16), parseInt(h.substr(5, 2), 16)]; }
  function mix(a, b, t) { a = hex(a); b = hex(b); return 'rgb(' + Math.round(a[0] + (b[0] - a[0]) * t) + ',' + Math.round(a[1] + (b[1] - a[1]) * t) + ',' + Math.round(a[2] + (b[2] - a[2]) * t) + ')'; }

  /* ---- tipos de inmueble ---- */
  var TYPES = {
    casa: { name: 'Casa', roof: 'gable', wh: 3, tilt: 20, wall: '#FFFFFF', wallDark: '#C7D4EC', roofCol: '#9DB4E3' },
    negocio: { name: 'Negocio', roof: 'flat', wh: 4, tilt: 15, wall: '#FBF4DC', wallDark: '#D9BE6A', roofCol: '#CBD7EE' },
    escuela: { name: 'Escuela', roof: 'flat', wh: 3.8, tilt: 15, wall: '#E3ECFB', wallDark: '#9DB4E3', roofCol: '#CBD7EE' },
    bodega: { name: 'Bodega', roof: 'gable', wh: 4.8, tilt: 10, wall: '#EAF0FB', wallDark: '#8FA6D4', roofCol: '#7C93C9' }
  };
  function geo() {
    var z = SIZES[st.size], T = TYPES[st.type], t = st.tilt * Math.PI / 180, g = { z: z, T: T, t: t, cols: z.cols, rows: z.rows, cap: z.cols * z.rows, wh: T.wh, flat: T.roof === 'flat' };
    g.W = z.cols * PW + (g.flat ? 2.4 : 1.6);
    if (g.flat) { g.pitch = PH * Math.cos(t) + PH * Math.sin(t) * 1.3 + 0.2; g.D = z.rows * g.pitch + 1.8; g.L = 0; g.h = 0; }
    else { g.L = z.rows * PH + 0.9; g.D = 2 * g.L * Math.cos(t); g.h = g.L * Math.sin(t); }
    return g;
  }
  function slotCorners(g, i, lift) {
    var c = i % g.cols, r = Math.floor(i / g.cols), x0 = -g.cols * PW / 2 + c * PW + GAP / 2, x1 = x0 + PW - GAP, o = lift || 0;
    if (g.flat) {
      var zs = g.D / 2 - 0.9 - r * g.pitch, zn = zs - PH * Math.cos(g.t), ys = g.wh + 0.35 + o, yn = ys + PH * Math.sin(g.t);
      return [[x0, yn, zn], [x1, yn, zn], [x1, ys, zs], [x0, ys, zs]];
    }
    var s1 = g.L - 0.45 - r * PH - GAP / 2, s0 = s1 - (PH - GAP), n = [0, Math.cos(g.t), Math.sin(g.t)], off = 0.1 + o;
    function P(x, s) { return [x + n[0] * off, g.wh + g.h - s * Math.sin(g.t) + n[1] * off, s * Math.cos(g.t) + n[2] * off]; }
    return [P(x0, s0), P(x1, s0), P(x1, s1), P(x0, s1)];
  }

  /* ---- sol ---- */
  function sun() {
    var app = window.SolviaApp, lat = app && app.state && app.state() ? +app.state().lat : 24.8, p = window.Solvia.solar.sunPos(isFinite(lat) ? lat : 24.8, DIAS[st.day], st.hour);
    var el = p.elev * Math.PI / 180, az = p.azim * Math.PI / 180, ce = Math.cos(el);
    return { dir: norm([-Math.sin(az) * ce, Math.max(0.03, Math.sin(el)), Math.cos(az) * ce]), el: Math.max(0.03, el), raw: p.elev, az: p.azim, up: p.elev > 0 };
  }

  /* ---- cámara ---- */
  function fitDist(g) { return Math.hypot(g.W, g.D) * 1.6 + 20; }
  function setCam(w, h, g) {
    var tg = [0, g.wh * 0.8 + g.h * 0.5, 0], d = st.dist || fitDist(g);
    var p = [tg[0] + d * Math.sin(st.yaw) * Math.cos(st.pitch), tg[1] + d * Math.sin(st.pitch), tg[2] + d * Math.cos(st.yaw) * Math.cos(st.pitch)];
    var f = norm(sub(tg, p)), r = norm(cross(f, [0, 1, 0])), u = cross(r, f);
    cam = { p: p, f: f, r: r, u: u, w: w, h: h, k: Math.min(w * 0.95, h * 1.25) };
  }
  function proj(P) { var v = sub(P, cam.p), z = dot(v, cam.f); if (z < 0.2) return null; return [cam.w / 2 + cam.k * dot(v, cam.r) / z, cam.h * 0.5 - cam.k * dot(v, cam.u) / z, z]; }
  function pr(arr) { var o = []; for (var i = 0; i < arr.length; i++) { var q = proj(arr[i]); if (!q) return null; o.push(q); } return o; }
  function projClip(P) {
    var n = P.length, zc = P.map(function (p) { return dot(sub(p, cam.p), cam.f); }), res = [];
    for (var i = 0; i < n; i++) { var a = P[i], b = P[(i + 1) % n], za = zc[i], zb = zc[(i + 1) % n], ia = za >= 0.3, ib = zb >= 0.3;
      if (ia) res.push(a); if (ia !== ib) { var t = (0.3 - za) / (zb - za); res.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]); } }
    return res.length < 3 ? null : pr(res);
  }
  function depth(arr) { var c = [0, 0, 0]; arr.forEach(function (a) { c[0] += a[0]; c[1] += a[1]; c[2] += a[2]; }); c = [c[0] / arr.length, c[1] / arr.length, c[2] / arr.length]; var v = sub(c, cam.p); return Math.hypot(v[0], v[1], v[2]); }
  function lam(n, S) { return Math.max(0, dot(n, S.dir)); }
  function hx(a, b, t) { a = hex(a); b = hex(b); var f = function (i) { return ('0' + Math.round(a[i] + (b[i] - a[i]) * t).toString(16)).slice(-2); }; return '#' + f(0) + f(1) + f(2); }

  /* ---- constructores de geometría (lista estática) ---- */
  var IT = [], FL = [], LBL = [], NB = false;
  /* Grupos: cada objeto (casa, árbol, carro, caja…) es un grupo con su caja envolvente. El orden de dibujo se resuelve entre grupos
     con planos separadores y, dentro de un grupo, por profundidad con descarte de caras traseras. */
  var GRP = [], CG = null, HM = false, HOSTG = null, CULL = true;
  function newGroup() { GRP.push({ faces: [], min: [1e9, 1e9, 1e9], max: [-1e9, -1e9, -1e9], nb: NB }); return GRP.length - 1; }
  function hostGroup() { if (HOSTG === null) HOSTG = newGroup(); return HOSTG; }
  function grp(fn) { var own = CG === null; if (own) CG = HM ? hostGroup() : newGroup(); try { fn(); } finally { if (own) CG = null; } }
  function wrapG(f) { return function () { var a = arguments, self = this; grp(function () { f.apply(self, a); }); }; }
  function Q(p, n, base, o) {
    o = o || {}; var gid = CG !== null ? CG : (HM ? hostGroup() : newGroup());
    IT.push({ p: p, n: n, base: base, dark: o.dark || hx(base, '#0A1850', 0.55), stroke: o.stroke === undefined ? 'rgba(10,24,80,.45)' : o.stroke, bias: o.bias || 0, em: o.em, nb: NB, g: gid, cull: CULL && o.cull !== false });
    GRP[gid].faces.push(IT.length - 1);
  }
  function flat(p, col) { FL.push({ p: p, col: col }); }
  function box(cx, y0, cz, bw, bh, bd, base, o) {
    o = o || {}; var X0 = cx - bw / 2, X1 = cx + bw / 2, Z0 = cz - bd / 2, Z1 = cz + bd / 2, Y1 = y0 + bh;
    Q([[X0, y0, Z1], [X1, y0, Z1], [X1, Y1, Z1], [X0, Y1, Z1]], [0, 0, 1], o.front || base, o);
    Q([[X1, y0, Z0], [X1, y0, Z1], [X1, Y1, Z1], [X1, Y1, Z0]], [1, 0, 0], base, o);
    Q([[X0, y0, Z0], [X0, y0, Z1], [X0, Y1, Z1], [X0, Y1, Z0]], [-1, 0, 0], base, o);
    Q([[X0, y0, Z0], [X1, y0, Z0], [X1, Y1, Z0], [X0, Y1, Z0]], [0, 0, -1], base, o);
    Q([[X0, Y1, Z0], [X1, Y1, Z0], [X1, Y1, Z1], [X0, Y1, Z1]], [0, 1, 0], o.top || base, o);
  }
  function prism(cx, y0, cz, r, h, sides, base, o) {
    o = o || {}; var top = [], k;
    for (k = 0; k < sides; k++) {
      var a0 = k / sides * Math.PI * 2, a1 = (k + 1) / sides * Math.PI * 2, am = (a0 + a1) / 2;
      Q([[cx + Math.cos(a0) * r, y0, cz + Math.sin(a0) * r], [cx + Math.cos(a1) * r, y0, cz + Math.sin(a1) * r], [cx + Math.cos(a1) * r, y0 + h, cz + Math.sin(a1) * r], [cx + Math.cos(a0) * r, y0 + h, cz + Math.sin(a0) * r]], [Math.cos(am), 0, Math.sin(am)], base, o);
      top.push([cx + Math.cos(a0) * r, y0 + h, cz + Math.sin(a0) * r]);
    }
    Q(top, [0, 1, 0], o.top || base, o);
  }
  function sphere(cx, cy, cz, r, base, lon, lat, o) {
    o = Object.assign({ stroke: null }, o || {}); lon = lon || 10; lat = lat || 6;
    function P(i, j) { var th = i / lon * Math.PI * 2, ph = j / lat * Math.PI - Math.PI / 2; return [cx + r * Math.cos(ph) * Math.cos(th), cy + r * Math.sin(ph), cz + r * Math.cos(ph) * Math.sin(th)]; }
    for (var i = 0; i < lon; i++) for (var j = 0; j < lat; j++) { var p = [P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)], n = norm(sub([(p[0][0] + p[2][0]) / 2, (p[0][1] + p[2][1]) / 2, (p[0][2] + p[2][2]) / 2], [cx, cy, cz])); Q(p, n, base, o); }
  }
  function tree(x, z, sc) {
    sc = sc || 1; prism(x, 0, z, 0.16 * sc, 1.9 * sc, 6, '#5A6B99');
    sphere(x, 2.7 * sc, z, 1.35 * sc, '#7C98D6', 10, 6); sphere(x + 0.7 * sc, 2.2 * sc, z + 0.3 * sc, 0.9 * sc, '#9DB4E3', 8, 5); sphere(x - 0.6 * sc, 3.2 * sc, z - 0.2 * sc, 0.85 * sc, '#5C79BF', 8, 5);
  }
  function bush(x, z, r) { sphere(x, r * 0.7, z, r, '#7C98D6', 8, 5); }
  function pot(x, z) { prism(x, 0, z, 0.22, 0.4, 8, PAL.orange); sphere(x, 0.65, z, 0.3, '#7C98D6', 8, 4); }
  function window3(cx, cy, z, w, h) {
    Q([[cx - w / 2 - 0.08, cy - h / 2 - 0.08, z + 0.02], [cx + w / 2 + 0.08, cy - h / 2 - 0.08, z + 0.02], [cx + w / 2 + 0.08, cy + h / 2 + 0.08, z + 0.02], [cx - w / 2 - 0.08, cy + h / 2 + 0.08, z + 0.02]], [0, 0, 1], '#14339A', { bias: -0.5, stroke: null });
    Q([[cx - w / 2, cy - h / 2, z + 0.04], [cx + w / 2, cy - h / 2, z + 0.04], [cx + w / 2, cy + h / 2, z + 0.04], [cx - w / 2, cy + h / 2, z + 0.04]], [0, 0, 1], '#E3ECFB', { bias: -0.7, em: true, stroke: '#0A1850' });
    Q([[cx - 0.025, cy - h / 2, z + 0.05], [cx + 0.025, cy - h / 2, z + 0.05], [cx + 0.025, cy + h / 2, z + 0.05], [cx - 0.025, cy + h / 2, z + 0.05]], [0, 0, 1], '#14339A', { bias: -0.8, stroke: null });
    Q([[cx - w / 2, cy - 0.02, z + 0.05], [cx + w / 2, cy - 0.02, z + 0.05], [cx + w / 2, cy + 0.02, z + 0.05], [cx - w / 2, cy + 0.02, z + 0.05]], [0, 0, 1], '#14339A', { bias: -0.8, stroke: null });
    box(cx, cy - h / 2 - 0.14, z + 0.1, w + 0.3, 0.07, 0.2, '#E3ECFB');
  }
  function car(x, z, col, along) {
    var s0 = IT.length, hw = 0.9, i;
    extrude([[-2.1, 0.3], [2.1, 0.3], [2.2, 0.62], [1.95, 0.85], [-1.95, 0.85], [-2.2, 0.65]], -hw, hw, col);
    extrude([[-1.55, 0.85], [1.1, 0.85], [0.55, 1.4], [-0.75, 1.4]], -hw + 0.08, hw - 0.08, hx(col, '#F5F8FE', 0.18));
    [1, -1].forEach(function (s) { var zz = s * (hw - 0.07);
      Q([[-1.15, 0.92, zz], [0.95, 0.92, zz], [0.5, 1.33, zz], [-0.65, 1.33, zz]], [0, 0, s], '#0E1F63', { stroke: '#071040', bias: -1.2 });
      var hl = s * 0.55; Q([[2.21, 0.5, hl - 0.2], [2.21, 0.5, hl + 0.2], [2.21, 0.62, hl + 0.2], [2.21, 0.62, hl - 0.2]], [1, 0, 0], '#FBF4DC', { em: true, stroke: null, bias: -1 });
      Q([[-2.19, 0.55, s * 0.6 - 0.18], [-2.19, 0.55, s * 0.6 + 0.18], [-2.19, 0.66, s * 0.6 + 0.18], [-2.19, 0.66, s * 0.6 - 0.18]], [-1, 0, 0], '#B08A1A', { em: true, stroke: null, bias: -1 });
      [[1.3], [-1.3]].forEach(function (a) { wheel(a[0], 0.34, s * (hw - 0.06), 0.34, 0.24 * s, s); }); });
    Q([[0.55, 1.4, -hw + 0.1], [0.55, 1.4, hw - 0.1], [1.1, 0.88, hw - 0.1], [1.1, 0.88, -hw + 0.1]], [0.7, 0.7, 0], '#0E1F63', { stroke: '#071040', bias: -1 });
    for (i = s0; i < IT.length; i++) { var it = IT[i];
      it.p = it.p.map(function (p) { return along === 'z' ? [p[2] + x, p[1], p[0] + z] : [p[0] + x, p[1], p[2] + z]; });
      if (along === 'z') it.n = [it.n[2], it.n[1], it.n[0]]; }
  }
  /* perfil lateral (x,y, antihorario) extruido en z: carrocerías con pendientes */
  function extrude(prof, z0, z1, base, o) {
    var n = prof.length, i, a, b;
    Q(prof.map(function (p) { return [p[0], p[1], z1]; }), [0, 0, 1], base, o);
    Q(prof.map(function (p) { return [p[0], p[1], z0]; }), [0, 0, -1], base, o);
    for (i = 0; i < n; i++) { a = prof[i]; b = prof[(i + 1) % n]; var nx = b[1] - a[1], ny = -(b[0] - a[0]), l = Math.hypot(nx, ny) || 1;
      Q([[a[0], a[1], z0], [b[0], b[1], z0], [b[0], b[1], z1], [a[0], a[1], z1]], [nx / l, ny / l, 0], base, o); }
  }
  function wheel(x, y, z, r, w, side) {
    var N = 10, k, a0, a1, rim = [], z1 = z + side * w;
    for (k = 0; k < N; k++) { a0 = k / N * Math.PI * 2; a1 = (k + 1) / N * Math.PI * 2;
      Q([[x + Math.cos(a0) * r, y + Math.sin(a0) * r, z], [x + Math.cos(a1) * r, y + Math.sin(a1) * r, z], [x + Math.cos(a1) * r, y + Math.sin(a1) * r, z1], [x + Math.cos(a0) * r, y + Math.sin(a0) * r, z1]], [Math.cos((a0 + a1) / 2), Math.sin((a0 + a1) / 2), 0], '#071040', { stroke: null });
      rim.push([x + Math.cos(a0) * r, y + Math.sin(a0) * r, z1]); }
    Q(rim, [0, 0, side], '#071040', { stroke: null });
    var hub = []; for (k = 0; k < N; k++) { a0 = k / N * Math.PI * 2; hub.push([x + Math.cos(a0) * r * 0.55, y + Math.sin(a0) * r * 0.55, z1 + side * 0.01]); }
    Q(hub, [0, 0, side], '#EEF3FD', { stroke: null, bias: -1 });
  }
  /* camión moderno: cabina cab-over con parabrisas inclinado, deflector, caja aerodinámica y franja naranja; mira hacia +x (dir=-1 lo invierte) */
  function truck(cx, cz, dir) {
    dir = dir || 1; var save = IT.length, hw = 1.25;
    function X(x) { return cx + x * dir; }
    function P(prof) { var o = prof.map(function (p) { return [X(p[0]), p[1]]; }); return dir < 0 ? o.reverse() : o; }
    // chasis
    box(X(-2.2), 0.35, cz, 8.4, 0.3, 1.7, '#0E1F63');
    // caja (trailer) con esquina frontal superior biselada
    extrude(P([[-6.4, 0.75], [-0.2, 0.75], [-0.2, 3.3], [-0.55, 3.65], [-6.4, 3.65]]), cz - hw, cz + hw, '#F5F8FE', { stroke: 'rgba(10,24,80,.35)' });
    // franja cobalto y amarilla en ambos lados
    [1, -1].forEach(function (s) { var zz = cz + s * (hw + 0.02);
      Q([[X(-6.2), 1.2, zz], [X(-0.45), 1.2, zz], [X(-0.45), 1.85, zz], [X(-6.2), 1.85, zz]], [0, 0, s], '#1D41C4', { stroke: null, bias: -1 });
      Q([[X(-6.2), 1.95, zz], [X(-0.45), 1.95, zz], [X(-0.45), 2.12, zz], [X(-6.2), 2.12, zz]], [0, 0, s], '#D4AF37', { stroke: null, bias: -1 });
      Q([[X(-5.6), 2.55, zz], [X(-3.1), 2.55, zz], [X(-3.1), 3.2, zz], [X(-5.6), 3.2, zz]], [0, 0, s], '#14339A', { stroke: null, bias: -1 }); });
    // puertas traseras (línea central)
    Q([[X(-6.41), 0.9, cz - 0.02], [X(-6.41), 3.5, cz - 0.02], [X(-6.41), 3.5, cz + 0.02], [X(-6.41), 0.9, cz + 0.02]], [-dir, 0, 0], '#7C93C9', { stroke: null, bias: -1 });
    // cabina
    extrude(P([[0, 0.5], [2.15, 0.5], [2.3, 0.75], [2.3, 1.9], [1.75, 3.0], [0.7, 3.25], [0, 3.25]]), cz - hw, cz + hw, '#1D41C4', { stroke: 'rgba(10,24,80,.4)' });
    // deflector aerodinámico sobre la cabina
    extrude(P([[-0.2, 3.25], [0.7, 3.25], [0.1, 3.8], [-0.2, 3.8]]), cz - hw + 0.1, cz + hw - 0.1, '#F5F8FE', { stroke: 'rgba(10,24,80,.35)' });
    // parabrisas y ventanas laterales
    Q([[X(2.27), 1.95, cz - hw + 0.12], [X(2.27), 1.95, cz + hw - 0.12], [X(1.78), 2.93, cz + hw - 0.12], [X(1.78), 2.93, cz - hw + 0.12]], [dir * 0.88, 0.48, 0], '#0E1F63', { stroke: '#071040', bias: -1.5 });
    [1, -1].forEach(function (s) { var zz = cz + s * (hw + 0.02);
      Q([[X(0.35), 1.95, zz], [X(2.05), 1.95, zz], [X(1.68), 2.9, zz], [X(0.35), 2.9, zz]], [0, 0, s], '#0E1F63', { stroke: '#071040', bias: -1.5 });
      box(X(2.4), 2.05, cz + s * (hw + 0.3), 0.12, 0.45, 0.1, '#071040'); // espejos
      Q([[X(0.2), 0.9, zz], [X(1.0), 0.9, zz], [X(1.0), 1.7, zz], [X(0.2), 1.7, zz]], [0, 0, s], '#1A36A8', { stroke: 'rgba(10,24,80,.35)', bias: -0.8 }); // puerta
      var hl = cz + s * 0.85; Q([[X(2.31), 1.0, hl - 0.3], [X(2.31), 1.0, hl + 0.3], [X(2.31), 1.3, hl + 0.3], [X(2.31), 1.3, hl - 0.3]], [dir, 0, 0], '#FBF4DC', { em: true, stroke: null, bias: -1.5 }); });
    // rejilla y defensa
    Q([[X(2.31), 1.5, cz - 0.75], [X(2.31), 1.5, cz + 0.75], [X(2.31), 1.8, cz + 0.75], [X(2.31), 1.8, cz - 0.75]], [dir, 0, 0], '#0A1850', { stroke: null, bias: -1.5 });
    box(X(2.28), 0.45, cz, 0.22, 0.38, 2.5, '#0E1F63');
    // llantas: eje delantero y dos ejes traseros
    [[1.55], [-4.7], [-5.75]].forEach(function (a) { [1, -1].forEach(function (s) { wheel(X(a[0]), 0.52, cz + s * (hw - 0.05), 0.52, 0.34 * s, s); }); });
    // guardafangos traseros
    [1, -1].forEach(function (s) { box(X(-5.2), 1.0, cz + s * (hw + 0.02), 2.6, 0.1, 0.12, '#0E1F63'); });
  }
  /* casita de colonia: techo a dos aguas o a cuatro aguas, 1 o 2 pisos, cochera; face=+1 mira a +z, -1 a -z */
  function house(cx, cz, w, d, h, wall, roof, face, o) {
    o = o || {}; var f = face || 1, hw2 = w / 2, hd = d / 2, ov = 0.35, rh = o.hip ? 1.4 : 1.7, fl = o.floors || 1, H = h * fl;
    function Z(z) { return cz + z * f; }
    box(cx, 0, cz, w, H, d, wall);
    if (fl > 1) box(cx, h - 0.05, cz, w + 0.12, 0.12, d + 0.12, hx(wall, '#2A4CC4', 0.35));
    var ex = hw2 + ov, ez = hd + ov;
    if (o.hip) {
      var rx = hw2 * 0.35;
      Q([[cx - rx, H + rh, cz], [cx + rx, H + rh, cz], [cx + ex, H - 0.25, Z(ez)], [cx - ex, H - 0.25, Z(ez)]], [0, 0.6, 0.8 * f], roof, { dark: '#0E1F63', stroke: '#0A1850', cull: false });
      Q([[cx - rx, H + rh, cz], [cx + rx, H + rh, cz], [cx + ex, H - 0.25, Z(-ez)], [cx - ex, H - 0.25, Z(-ez)]], [0, 0.6, -0.8 * f], roof, { dark: '#0E1F63', stroke: '#0A1850', cull: false });
      Q([[cx + ex, H - 0.25, Z(-ez)], [cx + ex, H - 0.25, Z(ez)], [cx + rx, H + rh, cz]], [0.8, 0.6, 0], roof, { dark: '#0E1F63', stroke: '#0A1850', cull: false });
      Q([[cx - ex, H - 0.25, Z(-ez)], [cx - ex, H - 0.25, Z(ez)], [cx - rx, H + rh, cz]], [-0.8, 0.6, 0], roof, { dark: '#0E1F63', stroke: '#0A1850', cull: false });
    } else {
      Q([[cx - ex, H + rh, cz], [cx + ex, H + rh, cz], [cx + ex, H - 0.25, Z(ez)], [cx - ex, H - 0.25, Z(ez)]], [0, 0.6, 0.8 * f], roof, { dark: '#0E1F63', stroke: '#0A1850', cull: false });
      Q([[cx - ex, H + rh, cz], [cx + ex, H + rh, cz], [cx + ex, H - 0.25, Z(-ez)], [cx - ex, H - 0.25, Z(-ez)]], [0, 0.6, -0.8 * f], roof, { dark: '#0E1F63', stroke: '#0A1850', cull: false });
      Q([[cx + hw2, H, Z(-hd)], [cx + hw2, H, Z(hd)], [cx + hw2, H + rh, cz]], [1, 0, 0], wall, { stroke: 'rgba(20,40,75,.5)' });
      Q([[cx - hw2, H, Z(-hd)], [cx - hw2, H, Z(hd)], [cx - hw2, H + rh, cz]], [-1, 0, 0], wall, { stroke: 'rgba(20,40,75,.5)' });
    }
    var dx = o.garage ? cx + w * 0.22 : cx, zf = Z(hd + 0.02);
    box(dx, 0, zf, 1.0, 2.0, 0.1, '#14339A', { front: '#2A4CC4' });
    if (o.garage) box(cx - w * 0.22, 0, zf, w * 0.38, 2.1, 0.1, '#CBD7EE', { front: '#DCE5F4' });
    for (var r = 0; r < fl; r++) [-1, 1].forEach(function (s) {
      if (!o.garage && r === 0 && s === 0) return; if (o.garage && r === 0 && s < 0) return;
      var wx = cx + s * w * 0.3, y = 1.5 + r * h, z = Z(hd + 0.03);
      Q([[wx - 0.6, y - 0.5, z], [wx + 0.6, y - 0.5, z], [wx + 0.6, y + 0.5, z], [wx - 0.6, y + 0.5, z]], [0, 0, f], '#E3ECFB', { em: true, stroke: '#14339A', bias: -0.8 });
    });
    box(cx, 0, Z(hd + 0.7), o.garage ? w * 0.9 : 1.6, 0.12, 1.4, '#CBD7EE');
    if (o.car) car(cx - (o.garage ? w * 0.22 : -w * 0.3), Z(hd + 2.6), o.car, 'z');
  }
  /* terreno con esquinas redondeadas (nada de rectángulos duros) */
  function rrect(x0, z0, x1, z1, r, y, col, back) {
    var pts = [], c = [[x1 - r, z1 - r, 0], [x0 + r, z1 - r, 90], [x0 + r, z0 + r, 180], [x1 - r, z0 + r, 270]];
    c.forEach(function (q) { for (var k = 0; k <= 6; k++) { var a = (q[2] + k * 15) * Math.PI / 180; pts.push([q[0] + Math.cos(a) * r, y, q[1] + Math.sin(a) * r]); } });
    if (back) FL.unshift({ p: pts, col: col }); else flat(pts, col);
  }
  /* colonia alrededor: casas con distintos techos y pisos, árboles y carros */
  function neighbors(g, ROAD) {
    NB = false;
    var W2 = g.W / 2, D2 = g.D / 2, hz = D2 - 3.5, cols = [['#FFFFFF', '#9DB4E3'], ['#FBF4DC', '#7C93C9'], ['#E3ECFB', '#5C79BF'], ['#EAF0FB', '#6C93E8']];
    rrect(-W2 - 34, -D2 - 24, W2 + 34, ROAD - 5.2, 12, 0.015, '#D8E2F5', true);
    rrect(-W2 - 34, ROAD + 5.2, W2 + 34, ROAD + 26, 12, 0.015, '#D8E2F5', true);
    flat([[-W2 - 34, 0.02, ROAD + 3], [W2 + 34, 0.02, ROAD + 3], [W2 + 34, 0.02, ROAD + 5.2], [-W2 - 34, 0.02, ROAD + 5.2]], '#EAF0FB');
    [[-W2 - 17, hz, 0, 1, { hip: 1, garage: 1, car: '#D4AF37' }], [W2 + 19, hz, 1, 1, { floors: 2 }], [-W2 - 27, hz, 2, 1, { hip: 1 }], [W2 + 31, hz, 3, 1, { garage: 1, car: '#1D41C4' }],
     [-W2 - 12, -D2 - 12, 1, 1, { hip: 1 }], [W2 + 11, -D2 - 12, 2, 1, { floors: 2, hip: 1 }], [-W2 + 2, -D2 - 15, 3, -1, {}],
     [-W2 - 12, ROAD + 12, 3, -1, { hip: 1, garage: 1, car: '#EEF3FD' }], [W2 * 0.2, ROAD + 12, 0, -1, { floors: 2 }], [W2 + 15, ROAD + 12, 1, -1, { hip: 1 }]].forEach(function (c) {
      NB = { c: [c[0], c[1]] }; house(c[0], c[1], 8, 7, 2.9, cols[c[2]][0], cols[c[2]][1], c[3], c[4]);
    });
    [[-W2 - 21, D2 + 2, 1.1], [W2 + 9.5, D2 + 2.5, 1], [W2 + 21, D2 + 2, 1.2], [-W2 - 8, ROAD + 7.5, 1.1], [W2 + 6, ROAD + 7.5, 1], [W2 + 22, ROAD + 7.5, 1.1], [0, -D2 - 9, 1.2], [W2 + 3, -D2 - 10, 1], [-W2 - 20, -D2 - 4, 1.1], [W2 + 20, -D2 - 4, 1]].forEach(function (t) { NB = { c: [t[0], t[1]] }; tree(t[0], t[1], t[2]); });
    [[-W2 - 21, D2 + 4], [W2 + 9, D2 + 4.4], [-W2 - 9.5, D2 + 4]].forEach(function (b) { NB = { c: [b[0], b[1]] }; bush(b[0], b[1], 0.6); });
    NB = false;
  }
  function lamp(x, z) { prism(x, 0, z, 0.07, 4.2, 6, '#0A1850'); sphere(x, 4.35, z, 0.22, '#D4AF37', 8, 4, { em: true }); }
  function fence(x0, x1, z, gapA, gapB) {
    for (var x = x0; x <= x1 + .01; x += 1.4) { if (x > gapA && x < gapB) continue; box(x, 0, z, 0.1, 1.05, 0.1, '#14339A'); }
    var segs = [[x0, gapA], [gapB, x1]]; segs.forEach(function (s) { if (s[1] > s[0]) { box((s[0] + s[1]) / 2, 0.35, z, s[1] - s[0], 0.07, 0.06, '#2A4CC4'); box((s[0] + s[1]) / 2, 0.75, z, s[1] - s[0], 0.07, 0.06, '#2A4CC4'); } });
  }
  function walls(g, extra) {
    var W2 = g.W / 2, D2 = g.D / 2, H = g.wh, T = g.T;
    Q([[-W2, 0, D2], [W2, 0, D2], [W2, H, D2], [-W2, H, D2]], [0, 0, 1], T.wall, { dark: T.wallDark, stroke: '#14339A' });
    Q([[-W2, 0, -D2], [W2, 0, -D2], [W2, H, -D2], [-W2, H, -D2]], [0, 0, -1], T.wall, { dark: T.wallDark, stroke: '#14339A' });
    Q([[W2, 0, -D2], [W2, 0, D2], [W2, H, D2], [W2, H, -D2]], [1, 0, 0], T.wall, { dark: T.wallDark, stroke: '#14339A' });
    Q([[-W2, 0, -D2], [-W2, 0, D2], [-W2, H, D2], [-W2, H, -D2]], [-1, 0, 0], T.wall, { dark: T.wallDark, stroke: '#14339A' });
    box(0, 0, D2 + 0.01, g.W + 0.2, 0.25, 0.1, '#2A4CC4');
  }
  function gableRoof(g) {
    var W2 = g.W / 2, D2 = g.D / 2, H = g.wh, hr = H + g.h, ov = 0.4, ex = ov * Math.cos(g.t), ey = ov * Math.sin(g.t), T = g.T;
    Q([[W2, H, -D2], [W2, H, D2], [W2, hr, 0]], [1, 0, 0], T.wall, { dark: T.wallDark, stroke: '#14339A' });
    Q([[-W2, H, -D2], [-W2, H, D2], [-W2, hr, 0]], [-1, 0, 0], T.wall, { dark: T.wallDark, stroke: '#14339A' });
    Q([[-W2 - ov, hr, 0], [W2 + ov, hr, 0], [W2 + ov, H - ey, D2 + ex], [-W2 - ov, H - ey, D2 + ex]], [0, Math.cos(g.t), Math.sin(g.t)], T.roofCol, { dark: '#0E1F63', stroke: '#0A1850' });
    Q([[-W2 - ov, hr, 0], [W2 + ov, hr, 0], [W2 + ov, H - ey, -D2 - ex], [-W2 - ov, H - ey, -D2 - ex]], [0, Math.cos(g.t), -Math.sin(g.t)], T.roofCol, { dark: '#0E1F63', stroke: '#0A1850' });
    box(0, hr - 0.02, 0, g.W + 0.8, 0.12, 0.28, hx(T.roofCol, '#0A1850', 0.35));
  }
  function flatRoof(g, trim) {
    var W2 = g.W / 2, D2 = g.D / 2, H = g.wh;
    Q([[-W2, H, -D2], [W2, H, -D2], [W2, H, D2], [-W2, H, D2]], [0, 1, 0], g.T.roofCol, { dark: '#5A74B8', stroke: null });
    box(0, H, D2 - 0.07, g.W + 0.2, 0.55, 0.16, trim || g.T.wall); box(0, H, -D2 + 0.07, g.W + 0.2, 0.55, 0.16, trim || g.T.wall);
    box(W2 - 0.07, H, 0, 0.16, 0.55, g.D, trim || g.T.wall); box(-W2 + 0.07, H, 0, 0.16, 0.55, g.D, trim || g.T.wall);
  }
  function tinaco(x, y, z) { prism(x, y + 0.45, z, 0.62, 1.05, 12, '#F5F8FE'); sphere(x, y + 1.5, z, 0.62, '#F5F8FE', 12, 3, { dark: '#A9BEE8' }); box(x, y, z, 0.9, 0.45, 0.9, '#2A4CC4'); }
  function acUnit(x, y, z, face) { box(x, y, z, 0.9, 0.7, 0.35, '#EEF3FD'); Q([[x - 0.3, y + 0.15, z + 0.19], [x + 0.3, y + 0.15, z + 0.19], [x + 0.3, y + 0.55, z + 0.19], [x - 0.3, y + 0.55, z + 0.19]], [0, 0, 1], '#0A1850', { bias: -0.6, stroke: null }); }

  function buildStatic(g) {
    IT = []; FL = []; LBL = []; GRP = []; CG = null; HM = false; HOSTG = null; CULL = true; NB = false;
    var W2 = g.W / 2, D2 = g.D / 2, H = g.wh, type = st.type, ROAD = D2 + 11;
    // suelo plano: camino, calle, banqueta, pasto
    flat([[-200, 0.02, ROAD - 3], [200, 0.02, ROAD - 3], [200, 0.02, ROAD + 3], [-200, 0.02, ROAD + 3]], '#2E4A86');
    for (var d = -50; d < 50; d += 4) flat([[d, 0.03, ROAD - 0.1], [d + 2, 0.03, ROAD - 0.1], [d + 2, 0.03, ROAD + 0.1], [d, 0.03, ROAD + 0.1]], '#D4AF37');
    flat([[-60, 0.02, ROAD - 5.2], [60, 0.02, ROAD - 5.2], [60, 0.02, ROAD - 3], [-60, 0.02, ROAD - 3]], '#EAF0FB');
    rrect(-W2 - 5, -D2 - 6, W2 + 5, ROAD - 5.2, 3.5, 0.02, '#DCE5F4');
    flat([[-1, 0.03, D2], [1, 0.03, D2], [1, 0.03, ROAD - 5.2], [-1, 0.03, ROAD - 5.2]], '#EEF3FD');
    var cx = type === 'casa' || type === 'bodega' ? W2 + 3 : -W2 - 3;
    flat([[cx - 1.5, 0.03, D2 + 1], [cx + 1.5, 0.03, D2 + 1], [cx + 1.5, 0.03, ROAD - 5.2], [cx - 1.5, 0.03, ROAD - 5.2]], '#CBD7EE');
    HM = true; walls(g);
    if (type === 'casa') {
      gableRoof(g); box(-W2 * 0.55, H + g.h * 0.8, -D2 * 0.35, 0.7, 1.7, 0.7, '#A9BEE8'); tinaco(W2 * 0.45, H + g.h * 0.55, -D2 * 0.45);
      box(0, 0, D2 + 0.4, 1.8, 0.2, 0.9, '#CBD7EE'); box(0, 0, D2 + 0.02, 1.1, 2.15, 0.12, '#14339A', { front: '#2A4CC4' });
      Q([[0.2, 1.0, D2 + 0.1], [0.3, 1.0, D2 + 0.1], [0.3, 1.1, D2 + 0.1], [0.2, 1.1, D2 + 0.1]], [0, 0, 1], '#D4AF37', { bias: -2, stroke: null });
      window3(-W2 * 0.6, 1.65, D2, 1.3, 1.1); window3(W2 * 0.6, 1.65, D2, 1.3, 1.1);
      window3(W2, 1.65, 0, 0.1, 0.1); acUnit(W2 + 0.2, 0, -D2 * 0.4);
      HM = false; fence(-W2 - 4, W2 + 4, D2 + 6, -1.2, 1.2); car(cx, D2 + 4.3, PAL.orange, 'z');
      tree(-W2 - 3.2, D2 + 2.2, 1.1); tree(W2 + 5.5, -D2 * 0.3, 1.3); tree(-W2 - 3.6, -D2 * 0.6, 1);
      [-W2 * 0.8, -W2 * 0.35, W2 * 0.35, W2 * 0.8].forEach(function (x) { bush(x, D2 + 0.7, 0.4); }); pot(1.3, D2 + 0.7); pot(-1.3, D2 + 0.7);
    } else if (type === 'negocio') {
      flatRoof(g, '#1D41C4'); acUnit(-W2 * 0.4, H, -D2 * 0.35); box(W2 * 0.4, H, -D2 * 0.35, 1.2, 1.1, 1.2, '#EEF3FD'); prism(W2 * 0.4, H + 1.1, -D2 * 0.35, 0.45, 0.06, 10, '#0A1850');
      Q([[-W2 + 1.2, 0.2, D2 + 0.02], [W2 - 1.2, 0.2, D2 + 0.02], [W2 - 1.2, 2.7, D2 + 0.02], [-W2 + 1.2, 2.7, D2 + 0.02]], [0, 0, 1], '#4A5780', { bias: -0.5, stroke: '#0A1850' });
      Q([[-W2 + 1.35, 0.35, D2 + 0.04], [W2 - 1.35, 0.35, D2 + 0.04], [W2 - 1.35, 2.55, D2 + 0.04], [-W2 + 1.35, 2.55, D2 + 0.04]], [0, 0, 1], '#E3ECFB', { bias: -0.7, em: true, stroke: '#0A1850' });
      var nM = 6, aw = (g.W - 2.0) / nM; for (var i = 0; i < nM; i++) { var xa = -W2 + 1 + i * aw, col = i % 2 ? '#F5F8FE' : '#1D41C4'; Q([[xa, 3.0, D2 + 0.05], [xa + aw, 3.0, D2 + 0.05], [xa + aw, 2.45, D2 + 1.5], [xa, 2.45, D2 + 1.5]], [0, 0.55, 0.83], col, { stroke: null, bias: -1.2 }); }
      box(0, 3.1, D2 + 0.12, g.W - 1.2, 0.7, 0.18, '#14339A', { front: '#D4AF37' }); LBL.push({ t: 'Negocio', P: [0, 3.9, D2 + 0.3], bg: '#F5F8FE' });
      box(0, 0, D2 + 0.3, 1.1, 0.05, 0.1, '#0A1850'); HM = false; pot(-W2 + 0.9, D2 + 1); pot(W2 - 0.9, D2 + 1); lamp(W2 + 2.2, D2 + 3.8); car(cx, D2 + 4.5, '#D4AF37', 'z'); fence(-W2 - 3, W2 + 3, D2 + 6.2, -9999, 9999);
      tree(-W2 - 3, D2 + 2, 1.1); tree(W2 + 4, -D2 * .2, 1.2);
    } else if (type === 'escuela') {
      flatRoof(g, '#2A4CC4'); tinaco(-W2 * 0.6, H, -D2 * 0.4);
      var nW = Math.max(3, Math.round(g.W / 3)), sp = (g.W - 1.5) / nW; for (var k = 0; k < nW; k++) { var wx = -W2 + 0.75 + sp * (k + 0.5); if (Math.abs(wx) < 1.6) continue; window3(wx, 2.0, D2, 1.3, 1.4); }
      box(-1.1, 0, D2 + 1.7, 0.22, 3.3, 0.22, '#E3ECFB'); box(1.1, 0, D2 + 1.7, 0.22, 3.3, 0.22, '#E3ECFB'); box(0, 3.3, D2 + 0.9, 3.0, 0.28, 2.0, '#1D41C4');
      box(0, 0, D2 + 0.02, 1.9, 2.3, 0.12, '#14339A', { front: '#2A4CC4' }); box(0, 0, D2 + 1, 3, 0.15, 2, '#CBD7EE');
      LBL.push({ t: 'Escuela', P: [0, 4.2, D2 + 1.8], bg: '#F5F8FE' });
      HM = false; grp(function () { prism(W2 + 3, 0, D2 + 3, 0.07, 7.5, 6, '#EEF3FD'); Q([[W2 + 3, 7.4, D2 + 3], [W2 + 4.7, 7.4, D2 + 3], [W2 + 4.7, 6.5, D2 + 3], [W2 + 3, 6.5, D2 + 3]], [0, 0, 1], '#1D41C4', { stroke: '#0A1850', bias: -1 }); });
      box(-3.5, 0.3, D2 + 3, 1.8, 0.12, 0.5, '#2A4CC4'); box(-3.5, 0, D2 + 3, 1.6, 0.3, 0.1, '#0A1850');
      tree(-W2 - 3, D2 + 3, 1.2); tree(W2 + 1.5, D2 + 6, 1.1); tree(-W2 + 3, D2 + 7, 1); tree(W2 + 4, -D2 * .3, 1.3); lamp(-W2 * 0.6, D2 + 4);
    } else {
      gableRoof(g); for (var v = 0; v < 4; v++) prism(-W2 * 0.6 + v * W2 * 0.4, H + g.h + 0.0, 0, 0.3, 0.45, 8, '#EEF3FD');
      var rw = Math.min(4.2, g.W * 0.5); box(0, 0, D2 + 0.03, rw, 3.6, 0.12, '#CBD7EE', { front: '#DCE5F4' }); for (var s = 0.4; s < 3.6; s += 0.4) Q([[-rw / 2, s, D2 + 0.1], [rw / 2, s, D2 + 0.1], [rw / 2, s + 0.03, D2 + 0.1], [-rw / 2, s + 0.03, D2 + 0.1]], [0, 0, 1], '#0A1850', { stroke: null, bias: -1 });
      box(-W2 + 1.2, 0, D2 + 0.03, 1.1, 2.2, 0.12, '#14339A', { front: '#2A4CC4' }); box(0, 0, D2 + 0.015, g.W + 0.1, 0.4, 0.08, '#1D41C4');
      HM = false; box(W2 + 1.5, 0, D2 - 3, 3, 1.2, 4, '#7C93C9'); box(W2 + 1.5, 1.2, D2 - 3, 3, 0.12, 4, '#CBD7EE');
      [[W2 + 1.1, 1.32, D2 - 4.2], [W2 + 2, 1.32, D2 - 4.2], [W2 + 1.55, 1.9, D2 - 4.2]].forEach(function (b) { box(b[0], b[1], b[2], 0.8, 0.6, 0.8, '#A9BEE8'); });
      flat([[-W2 - 7.5, 0.03, D2 + 1.6], [-W2 + 4, 0.03, D2 + 1.6], [-W2 + 4, 0.03, ROAD - 5.2], [-W2 - 7.5, 0.03, ROAD - 5.2]], '#CBD7EE');
      truck(-W2 - 1.6, D2 + 3.9, 1);
      lamp(W2 + 4.5, D2 + 4); tree(-W2 - 3, -D2 * 0.2, 1.2); tree(W2 + 5, -D2 * .4, 1.3); bush(W2 + 0.8, D2 + 1, 0.5); bush(-W2 - 0.8, D2 + 1, 0.5);
    }
    HM = false; neighbors(g, ROAD);
    // inversor y baterías (siempre al este, cerca del frente; van pegados a la pared, es decir, dentro del grupo de la casa)
    HM = true; box(W2 + 0.2, 0.7, D2 - 1.3, 0.3, 0.9, 0.6, PAL.cream);
    if (st.mode !== 'red') box(W2 + 0.7, 0, D2 - 1.3, 0.8, 1.3, 0.6, PAL.orange);
    HM = false; finalizeGroups(g);
  }
  /* cajas envolventes de cada grupo (la casa incluye el espacio de los paneles) */
  function finalizeGroups(g) {
    GRP.forEach(function (G) { G.faces.forEach(function (fi) { IT[fi].p.forEach(function (P) { for (var k = 0; k < 3; k++) { if (P[k] < G.min[k]) G.min[k] = P[k]; if (P[k] > G.max[k]) G.max[k] = P[k]; } }); }); G.c = [0, 1, 2].map(function (k) { return (G.min[k] + G.max[k]) / 2; }); });
    if (HOSTG !== null) { var H = GRP[HOSTG]; for (var i = 0; i < g.cap; i++) { [0, 2.6].forEach(function (lift) { slotCorners(g, i, lift).forEach(function (P) { for (var k = 0; k < 3; k++) { if (P[k] < H.min[k]) H.min[k] = P[k]; if (P[k] > H.max[k]) H.max[k] = P[k]; } }); }); H.c = [0, 1, 2].map(function (k) { return (H.min[k] + H.max[k]) / 2; }); }
    }
    ordKey = '';
  }
  /* Orden entre grupos: A va antes que B (A atrás de B) si un plano separa sus cajas y la cámara está del lado de B.
     Las parejas sin plano separador se ordenan por distancia: se dibuja primero lo más lejano. */
  var ordKey = '', ordCache = [];
  function groupOrder() {
    var cp = cam.p, key = cp[0].toFixed(1) + '|' + cp[1].toFixed(1) + '|' + cp[2].toFixed(1) + '|' + builtKey + '|' + GRP.length;
    if (key === ordKey) return ordCache; ordKey = key;
    var n = GRP.length, i, j, k, adj = [], indeg = [], dist = [], done = [];
    for (i = 0; i < n; i++) { adj.push([]); indeg.push(0); done.push(false); var c = GRP[i].c; dist.push(Math.hypot(c[0] - cp[0], c[1] - cp[1], c[2] - cp[2])); }
    for (i = 0; i < n; i++) for (j = i + 1; j < n; j++) {
      var A = GRP[i], B = GRP[j], rel = 0;
      for (k = 0; k < 3 && !rel; k++) {
        if (A.max[k] <= B.min[k] + 1e-6) { if (cp[k] <= A.max[k]) rel = 1; else if (cp[k] >= B.min[k]) rel = -1; }     // rel 1: B detrás de A, se dibuja B primero
        else if (B.max[k] <= A.min[k] + 1e-6) { if (cp[k] <= B.max[k]) rel = -1; else if (cp[k] >= A.min[k]) rel = 1; }
      }
      if (rel === 1) { adj[j].push(i); indeg[i]++; } else if (rel === -1) { adj[i].push(j); indeg[j]++; }
    }
    var out = [];
    for (var step = 0; step < n; step++) {
      var best = -1;
      for (i = 0; i < n; i++) if (!done[i] && indeg[i] === 0 && (best < 0 || dist[i] > dist[best])) best = i;
      if (best < 0) { for (i = 0; i < n; i++) if (!done[i] && (best < 0 || indeg[i] < indeg[best] || (indeg[i] === indeg[best] && dist[i] > dist[best]))) best = i; }   // ciclo: se rompe por la menor dependencia
      done[best] = true; out.push(best); adj[best].forEach(function (m) { indeg[m]--; });
    }
    ordCache = out; return out;
  }
  box = wrapG(box); prism = wrapG(prism); sphere = wrapG(sphere); tree = wrapG(tree); pot = wrapG(pot); window3 = wrapG(window3); lamp = wrapG(lamp); fence = wrapG(fence); tinaco = wrapG(tinaco); acUnit = wrapG(acUnit); house = wrapG(house);
  (function () { var c = car, t = truck; car = wrapG(function () { var k = CULL; CULL = false; try { c.apply(null, arguments); } finally { CULL = k; } }); truck = wrapG(function () { var k = CULL; CULL = false; try { t.apply(null, arguments); } finally { CULL = k; } }); })();
  var builtKey = '';

  /* ---- dibujo ---- */
  function path(q) { ctx.beginPath(); ctx.moveTo(q[0][0], q[0][1]); for (var i = 1; i < q.length; i++) ctx.lineTo(q[i][0], q[i][1]); ctx.closePath(); }
  function label(txt, P, bg, fg) {
    var q = proj(P); if (!q) return; ctx.font = '600 13px "Plus Jakarta Sans","Inter",system-ui,sans-serif'; var w = ctx.measureText(txt).width + 16;
    ctx.fillStyle = bg || PAL.yellow; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(q[0] - w / 2, q[1] - 24, w, 22, 11) : ctx.rect(q[0] - w / 2, q[1] - 24, w, 22); ctx.fill();
    ctx.fillStyle = fg || PAL.night; ctx.textAlign = 'center'; ctx.fillText(txt, q[0], q[1] - 9);
  }
  function shadowPoly(g, S) {
    var H = g.wh + g.h * 0.5, k = H / Math.max(0.12, S.dir[1]), dx = -S.dir[0] * k, dz = -S.dir[2] * k, W2 = g.W / 2, D2 = g.D / 2, pts = [];
    [[-W2, -D2], [W2, -D2], [W2, D2], [-W2, D2]].forEach(function (c) { pts.push([c[0], c[1]]); pts.push([c[0] + dx, c[1] + dz]); });
    pts.sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; });
    function cr(o, a, b) { return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]); }
    var lo = [], up = [], i;
    for (i = 0; i < pts.length; i++) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], pts[i]) <= 0) lo.pop(); lo.push(pts[i]); }
    for (i = pts.length - 1; i >= 0; i--) { while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], pts[i]) <= 0) up.pop(); up.push(pts[i]); }
    lo.pop(); up.pop(); return lo.concat(up).map(function (p) { return [p[0], 0.05, p[1]]; });
  }
  var clouds = [[0.15, 0.12, 1], [0.55, 0.2, 0.8], [0.82, 0.1, 1.2]];
  function draw(ts) {
    var w = cv.clientWidth, h = cv.clientHeight, dpr = Math.min(2, window.devicePixelRatio || 1);
    if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var g = geo(), S = sun(), key = [st.type, st.size, st.tilt, st.mode0].join('|'); setCam(w, h, g);
    var Rr = R && !R.error ? R : null, mode = Rr ? Rr.inp.mode : 'red', key2 = key + '|' + mode; st.mode = mode;
    if (key2 !== builtKey) { builtKey = key2; buildStatic(g); }
    var k = Math.min(1, S.el / 0.9), sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, mix('#0A1850', '#3F67E3', k)); sky.addColorStop(0.6, mix('#14339A', '#A9C2F5', k)); sky.addColorStop(1, mix('#6C93E8', '#EAF0FB', k));
    ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);
    // sol
    var sp = proj([cam.p[0] + S.dir[0] * 80, cam.p[1] + S.dir[1] * 80, cam.p[2] + S.dir[2] * 80]);
    if (sp && dot(S.dir, cam.f) > -0.2) { var gr = ctx.createRadialGradient(sp[0], sp[1], 4, sp[0], sp[1], 90); gr.addColorStop(0, 'rgba(255,248,214,1)'); gr.addColorStop(0.18, 'rgba(212,175,55,.85)'); gr.addColorStop(1, 'rgba(212,175,55,0)'); ctx.fillStyle = gr; ctx.fillRect(sp[0] - 100, sp[1] - 100, 200, 200); }
    // nubes
    var drift = (ts || 0) * 0.004; clouds.forEach(function (c) {
      var cx = ((c[0] * w * 1.4 + drift * c[2] - st.yaw * 260) % (w * 1.4) + w * 1.4) % (w * 1.4) - w * 0.2, cy = c[1] * h * 0.8 + 20;
      ctx.fillStyle = 'rgba(255,255,255,' + (0.25 + 0.5 * k) + ')'; [[0, 0, 46], [38, 8, 34], [-36, 10, 30], [8, 14, 40]].forEach(function (b) { ctx.beginPath(); ctx.ellipse(cx + b[0] * c[2], cy + b[1], b[2] * c[2], b[2] * 0.5 * c[2], 0, 0, 7); ctx.fill(); });
    });
    // cerros lejanos
    var hz = proj([cam.p[0] + cam.f[0] * 300, 0, cam.p[2] + cam.f[2] * 300]), hy = hz ? hz[1] : h * 0.4;
    ctx.fillStyle = mix('#14339A', '#A9BEE8', 0.3 + 0.5 * k); ctx.beginPath(); ctx.moveTo(0, hy + 10);
    for (var xx = 0; xx <= w; xx += 12) ctx.lineTo(xx, hy - 26 - 22 * Math.sin(xx * 0.012 + st.yaw * 3) - 12 * Math.sin(xx * 0.031 + 1 + st.yaw * 5)); ctx.lineTo(w, hy + 10); ctx.closePath(); ctx.fill();
    // suelo: todo lo que queda bajo el horizonte, más calle, banquetas y terreno recortados al plano de la cámara
    ctx.fillStyle = mix('#0E1F63', '#E3ECFB', Math.min(1, 0.35 + k * 0.65)); ctx.fillRect(0, Math.min(h, hy), w, h);
    FL.forEach(function (f) { var q = projClip(f.p); if (!q) return; path(q); ctx.fillStyle = mix('#0A1850', f.col, Math.min(1, 0.45 + k * 0.55)); ctx.fill(); });
    var sh = pr(shadowPoly(g, S)); if (sh) { path(sh); ctx.fillStyle = 'rgba(10,24,80,' + (0.2 + 0.2 * k) + ')'; ctx.fill(); }
    // objetos por grupos (orden por planos separadores) y paneles justo después de la casa
    var amb = 0.38, i, onCount = 0; for (i = 0; i < st.on.length; i++) if (st.on[i]) onCount++;
    var ns = Rr && Rr.layout ? Rr.layout.ns : 8, ord = 0, COLS = [PAL.yellow, '#FFFFFF', '#7C9BEE', '#B08A1A'], nL = [0, Math.cos(g.t), Math.sin(g.t)], L = lam(nL, S), slots = [];
    slotsScr = [];
    for (i = 0; i < g.cap; i++) {
      if (anim[i] == null) anim[i] = st.on[i] ? 1 : 0;
      var tgt = st.on[i] ? 1 : 0; anim[i] += (tgt - anim[i]) * (REDUCE ? 1 : 0.2); if (Math.abs(tgt - anim[i]) < 0.01) anim[i] = tgt;
      var my = st.on[i] ? (ord++) : -1, lift = anim[i] < 0.03 ? 0 : (1 - anim[i]) * 2.5, q3 = slotCorners(g, i, lift), q = pr(q3);
      if (!q) continue;
      var ctr = [(q3[0][0] + q3[2][0]) / 2, (q3[0][1] + q3[2][1]) / 2, (q3[0][2] + q3[2][2]) / 2], facing = dot(nL, sub(cam.p, ctr)) > 0;
      if (!facing && !g.flat) continue;                 // el lado sur del techo a dos aguas no se ve desde atrás
      slotsScr[i] = q;
      slots.push({ o: anim[i] < 0.03 ? { ghost: true, i: i, p: q3 } : { panel: true, i: i, a: anim[i], p: q3, back: !facing, str: st.strings ? COLS[Math.floor(my / Math.max(1, ns)) % 4] : null }, d: depth(q3) });
    }
    slots.sort(function (a, b) { return b.d - a.d; });
    var camR = Math.hypot(cam.p[0], cam.p[1] - (g.wh * 0.8 + g.h * 0.5), cam.p[2]), order = groupOrder(), slotsDone = false;
    function paintSlots() {
      slotsDone = true;
      slots.forEach(function (sl) {
        var o = sl.o, q2 = pr(o.p); if (!q2) return;
        if (o.ghost) { if (o.back) return; path(q2); ctx.fillStyle = (hover === o.i) ? 'rgba(212,175,55,.5)' : 'rgba(255,255,255,.18)'; ctx.fill(); ctx.setLineDash([5, 4]); ctx.lineWidth = hover === o.i ? 2.5 : 1.2; ctx.strokeStyle = hover === o.i ? PAL.yellow : 'rgba(250,248,243,.6)'; ctx.stroke(); ctx.setLineDash([]); return; }
        if (o.back) { path(q2); ctx.globalAlpha = Math.min(1, o.a * 1.3); ctx.fillStyle = '#071040'; ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(184,204,243,.5)'; ctx.stroke(); ctx.globalAlpha = 1; return; }
        path(q2); ctx.globalAlpha = Math.min(1, o.a * 1.3); ctx.fillStyle = mix('#071040', '#2A4FD6', Math.min(1, 0.15 + L * 0.9)); ctx.fill();
        ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(184,204,243,.55)';
        for (var u = 1; u < 6; u++) { var tt = u / 6; ctx.beginPath(); ctx.moveTo(q2[0][0] + (q2[1][0] - q2[0][0]) * tt, q2[0][1] + (q2[1][1] - q2[0][1]) * tt); ctx.lineTo(q2[3][0] + (q2[2][0] - q2[3][0]) * tt, q2[3][1] + (q2[2][1] - q2[3][1]) * tt); ctx.stroke(); }
        for (var v = 1; v < 12; v++) { var s2 = v / 12; ctx.beginPath(); ctx.moveTo(q2[0][0] + (q2[3][0] - q2[0][0]) * s2, q2[0][1] + (q2[3][1] - q2[0][1]) * s2); ctx.lineTo(q2[1][0] + (q2[2][0] - q2[1][0]) * s2, q2[1][1] + (q2[2][1] - q2[1][1]) * s2); ctx.stroke(); }
        path(q2); ctx.lineWidth = o.str ? 3 : 2; ctx.strokeStyle = o.str || (hover === o.i ? PAL.yellow : PAL.cream2); ctx.stroke(); ctx.globalAlpha = 1;
      });
    }
    order.forEach(function (gid) {
      var G = GRP[gid];
      if (G.nb && G.nb.c && Math.hypot(cam.p[0] - G.nb.c[0], cam.p[2] - G.nb.c[1]) < camR * 0.6) return;
      var faces = [], fi, t, ctr;
      for (fi = 0; fi < G.faces.length; fi++) {
        t = IT[G.faces[fi]];
        if (t.cull) { ctr = t.p[0]; if (dot(t.n, sub(cam.p, ctr)) <= 0) continue; }
        faces.push({ t: t, d: depth(t.p) + t.bias });
      }
      faces.sort(function (a, b) { return b.d - a.d; });
      faces.forEach(function (pp) {
        var t = pp.t, q = pr(t.p); if (!q) return;
        path(q);
        ctx.fillStyle = t.em ? mix('#0E1F63', t.base, Math.min(1, 0.35 + k * 0.65)) : mix(t.dark, t.base, Math.min(1, amb + lam(t.n, S) * 0.75)); ctx.fill();
        if (t.stroke) { ctx.lineWidth = 1; ctx.strokeStyle = t.stroke; ctx.stroke(); }
      });
      if (gid === HOSTG) paintSlots();
    });
    if (!slotsDone) paintSlots();
    // cable
    var W2 = g.W / 2, D2 = g.D / 2;
    if (onCount) {
      var last = -1, j; for (j = 0; j < g.cap; j++) if (st.on[j] && (j % g.cols) === g.cols - 1) { last = j; break; } if (last < 0) for (j = g.cap - 1; j >= 0; j--) if (st.on[j]) { last = j; break; }
      var c0 = slotCorners(g, last, 0), A = [c0[2][0] + 0.2, c0[2][1], c0[2][2]], pts = [A, [W2 + 0.4, g.wh + 0.2, D2 + 0.1], [W2 + 0.2, 1.6, D2 - 1.3]], pp2 = pr(pts);
      if (pp2) { ctx.beginPath(); ctx.moveTo(pp2[0][0], pp2[0][1]); pp2.slice(1).forEach(function (a) { ctx.lineTo(a[0], a[1]); }); ctx.lineWidth = 3; ctx.strokeStyle = PAL.yellow; ctx.setLineDash([2, 6]); ctx.lineCap = 'round'; ctx.stroke(); ctx.setLineDash([]); }
    }
    ctx.textBaseline = 'alphabetic';
    LBL.forEach(function (l) { label(l.t, l.P, l.bg); });
    label('Inversor' + (Rr && Rr.layout && Rr.layout.nInverters > 1 ? ' ×' + Rr.layout.nInverters : ''), [W2 + 0.2, 2, D2 - 1.3]);
    if (mode !== 'red' && Rr && Rr.battery) label('Baterías ×' + Rr.battery.n, [W2 + 0.7, 1.9, D2 - 1.3], PAL.orange, '#F5F8FE');
    var cs = proj([0, 0.05, g.D / 2 + 14]); if (cs) { ctx.fillStyle = PAL.night; ctx.beginPath(); ctx.arc(cs[0], cs[1], 15, 0, 7); ctx.fill(); ctx.fillStyle = PAL.yellow; ctx.font = '700 15px "Plus Jakarta Sans","Inter",system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.fillText('S', cs[0], cs[1] + 5.5); }
  }

  /* ---- bucle ---- */
  var sunAt = 0;
  function frame(ts) {
    var dt = Math.min(50, ts - lastT); lastT = ts;
    if (st.auto && !dragging && ts - userAt > 1500) st.yaw += dt * 0.00018;
    if (st.play) { st.hour += dt * 0.0016; if (st.hour > 18) st.hour = 6; $('v3hr').value = st.hour; $('v3hrv').textContent = clock(st.hour); if (ts - sunAt > 250) { sunAt = ts; sunText(); } }
    if (visible) draw(ts);
    requestAnimationFrame(frame);
  }
  var visible = true; if ('IntersectionObserver' in window) new IntersectionObserver(function (e) { visible = e[0].isIntersecting; }).observe(cv);
  function clock(h) { var H = Math.floor(h), M = Math.round((h - H) * 60); if (M === 60) { H++; M = 0; } return H + ':' + (M < 10 ? '0' : '') + M + ' h'; }

  /* ---- datos / cotización: el asistente es la fuente de verdad (paneles y inclinación) ---- */
  var nT = function () { var a = window.SolviaApp; return a ? a.needed() : 0; };
  function count() { var n = 0; st.on.forEach(function (v) { if (v) n++; }); return n; }
  function fitSize(n) { var cap = SIZES[st.size].cols * SIZES[st.size].rows; if (n > cap) { st.size = n <= 24 ? 'm' : 'l'; anim = []; st.dist = 0; } }
  function setCount(n) { var g = geo(); n = Math.max(0, Math.min(g.cap, n)); st.on = []; for (var i = 0; i < g.cap; i++) st.on[i] = i < n; refresh(); }
  function commit() { var app = window.SolviaApp; if (app) app.setPanels(count()); else refresh(); }      // el usuario cambió algo: se avisa al asistente
  function fromApp() {                                                                                     // el asistente cambió algo: se refleja aquí
    var app = window.SolviaApp; if (!app || !app.state()) return; var s = app.state(), need = nT(), want = s.forcePanels > 0 ? s.forcePanels : need;
    if (isFinite(+s.tilt) && +s.tilt !== st.tilt) { st.tilt = Math.max(+$('v3tilt').min, Math.min(+$('v3tilt').max, +s.tilt)); $('v3tilt').value = st.tilt; }
    fitSize(want); setCount(Math.min(geo().cap, want)); syncUi();
  }
  function refresh() {
    var n = count(); $('v3n').value = n; $('v3cap').textContent = geo().cap;
    var app = window.SolviaApp; if (!app) return;
    R = n > 0 ? app.preview(n) : null; var need = nT();
    $('v3need').textContent = need || '—';
    var out = $('v3out'), mxn = function (v) { return '$' + nf(v, 0); }, g = geo();
    cv.setAttribute('aria-label', TYPES[st.type].name + ' en 3D con ' + n + ' paneles solares en el techo de ' + g.cap + ' lugares. Arrastra para girar.');
    if (!R) { out.innerHTML = '<p class="v3-empty">Toca los lugares punteados del techo, o usa el botón «Los que necesito», para empezar a cotizar.</p>'; return; }
    if (R.error) { out.innerHTML = '<p class="v3-empty">' + R.error + '</p>'; return; }
    var cov = R.use.covered * 100, warn = '', ss = R.site, gain = ss.hspGhi > 0 ? (ss.hspTilt / ss.hspGhi - 1) * 100 : 0;
    if (need > g.cap) warn += '<p class="v3-warn">Para cubrir tu consumo necesitas ' + need + ' paneles y este techo solo da ' + g.cap + '. Elige un techo más grande.</p>';
    else if (n < need) warn += '<p class="v3-warn">Con ' + n + ' de ' + need + ' paneles cubres ' + nf(cov, 0) + ' % de tu consumo.</p>';
    if (R.layout.nPanels !== n) warn += '<p class="v3-warn">Para tener strings iguales con este inversor se instalarían ' + R.layout.nPanels + ' paneles (el presupuesto ya los incluye).</p>';
    out.innerHTML = '<div class="v3-tiles"><div><i>Potencia</i><b>' + nf(R.layout.kWp, 2) + '<u>kWp</u></b></div><div><i>Producción</i><b>' + nf(R.prod.yearKwh, 0) + '<u>kWh/año</u></b></div><div><i>Cubre</i><b>' + nf(cov, 0) + '<u>%</u></b></div><div><i>Inversión</i><b>' + mxn(R.budget.total) + '</b></div><div><i>Ahorro año 1</i><b>' + mxn(R.bills.savings) + '</b></div><div><i>Retorno</i><b>' + (R.cash.payback == null ? '> 25' : nf(R.cash.payback, 1)) + '<u>años</u></b></div></div>' +
      '<p class="v3-comp"><span class="bd ' + R.compat.status + '">' + { ok: 'Compatible', nv: 'No verificado', warn: 'Advertencia', fail: 'Incompatible' }[R.compat.status] + '</span> ' + R.inverter.marca + ' ' + R.inverter.modelo + ' · ' + R.layout.ns + ' en serie × ' + R.layout.strings + ' string(s)</p>' +
      '<p class="v3-comp">Con ' + ss.tilt + '° de inclinación el panel recibe ' + nf(ss.hspTilt, 2) + ' HSP (' + (gain >= 0 ? '+' : '') + nf(gain, 1) + ' % frente al plano horizontal).</p>' + warn;
  }

  /* ---- interacción ---- */
  function pt(e) { var r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
  function hit(p) {
    var best = -1, bd = 1e9; for (var i = 0; i < slotsScr.length; i++) { var q = slotsScr[i]; if (!q) continue; var ins = false; for (var a = 0, b = q.length - 1; a < q.length; b = a++) { if (((q[a][1] > p[1]) !== (q[b][1] > p[1])) && (p[0] < (q[b][0] - q[a][0]) * (p[1] - q[a][1]) / (q[b][1] - q[a][1]) + q[a][0])) ins = !ins; } if (ins && q[0][2] < bd) { bd = q[0][2]; best = i; } }
    return best;
  }
  var drag = null;
  cv.addEventListener('pointerdown', function (e) { cv.setPointerCapture(e.pointerId); drag = { x: e.clientX, y: e.clientY, yaw: st.yaw, pitch: st.pitch, moved: 0 }; dragging = true; userAt = performance.now(); });
  cv.addEventListener('pointermove', function (e) {
    if (drag) { var dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.moved = Math.max(drag.moved, Math.hypot(dx, dy)); st.yaw = drag.yaw - dx * 0.006; st.pitch = Math.max(0.08, Math.min(1.3, drag.pitch + dy * 0.005)); userAt = performance.now(); }
    else { var h = hit(pt(e)); if (h !== hover) { hover = h; cv.style.cursor = h >= 0 ? 'pointer' : 'grab'; } }
  });
  function up(e) { if (!drag) return; var moved = drag.moved; drag = null; dragging = false; if (moved < 5) { var h = hit(pt(e)); if (h >= 0) { st.on[h] = !st.on[h]; commit(); } } }
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', function () { drag = null; dragging = false; });
  cv.addEventListener('wheel', function (e) { e.preventDefault(); var g = geo(), d = st.dist || fitDist(g); st.dist = Math.max(8, Math.min(90, d * (1 + e.deltaY * 0.001))); userAt = performance.now(); }, { passive: false });
  cv.addEventListener('keydown', function (e) { var m = { ArrowLeft: function () { st.yaw -= .1; }, ArrowRight: function () { st.yaw += .1; }, ArrowUp: function () { st.pitch = Math.min(1.3, st.pitch + .06); }, ArrowDown: function () { st.pitch = Math.max(.08, st.pitch - .06); }, '+': function () { zoom(-1); }, '-': function () { zoom(1); } }[e.key]; if (m) { m(); e.preventDefault(); userAt = performance.now(); } });
  function zoom(dir) { var g = geo(), d = st.dist || fitDist(g); st.dist = Math.max(8, Math.min(90, d * (dir > 0 ? 1.15 : 0.87))); }
  root.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return; var a = b.getAttribute('data-v3'), app = window.SolviaApp;
    if (b.hasAttribute('data-type')) { var keepN = count(); st.type = b.getAttribute('data-type'); st.tilt = TYPES[st.type].tilt; $('v3tilt').max = TYPES[st.type].roof === 'flat' ? 30 : 40; $('v3tilt').value = st.tilt; anim = []; st.dist = 0; fitSize(keepN); setCount(keepN); syncUi(); if (app) { app.setTilt(st.tilt); } commit(); return; }
    if (b.hasAttribute('data-size')) { st.size = b.getAttribute('data-size'); st.dist = 0; anim = []; var keep = count(); setCount(keep); syncUi(); commit(); return; }
    if (a === 'minus') { setCount(count() - 1); commit(); }
    else if (a === 'plus') { setCount(count() + 1); commit(); }
    else if (a === 'need') { if (app) app.setPanels(0); fromApp(); }
    else if (a === 'fill') { setCount(geo().cap); commit(); }
    else if (a === 'clear') { setCount(0); commit(); }
    else if (a === 'strings') { st.strings = !st.strings; syncUi(); }
    else if (a === 'auto') { st.auto = !st.auto; syncUi(); }
    else if (a === 'play') { st.play = !st.play; syncUi(); }
    else if (a === 'zin') zoom(-1); else if (a === 'zout') zoom(1);
  });
  $('v3tilt').addEventListener('input', function (e) { st.tilt = +e.target.value; $('v3tiltv').textContent = st.tilt + '°'; if (window.SolviaApp) window.SolviaApp.setTilt(st.tilt); });
  $('v3hr').addEventListener('input', function (e) { st.hour = +e.target.value; st.play = false; syncUi(); });
  $('v3day').addEventListener('change', function (e) { st.day = +e.target.value; syncUi(); });
  $('v3n').addEventListener('change', function (e) { var n = Math.max(0, Math.round(+e.target.value || 0)); fitSize(n); setCount(n); commit(); });
  function syncUi() {
    Array.prototype.forEach.call(root.querySelectorAll('[data-type]'), function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-type') === st.type); });
    $('v3tiltlab').textContent = TYPES[st.type].roof === 'flat' ? 'Inclinación de los paneles' : 'Inclinación del techo';
    Array.prototype.forEach.call(root.querySelectorAll('[data-size]'), function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-size') === st.size); });
    [['strings', st.strings], ['auto', st.auto], ['play', st.play]].forEach(function (p) { var b = root.querySelector('[data-v3="' + p[0] + '"]'); if (b) b.setAttribute('aria-pressed', p[1]); });
    $('v3hr').value = st.hour; $('v3hrv').textContent = clock(st.hour); $('v3tiltv').textContent = st.tilt + '°'; $('v3cap').textContent = geo().cap; $('v3day').value = st.day;
    sunText();
  }
  function sunText() {
    var S = sun(); $('v3sunv').textContent = S.up ? 'Altura del sol: ' + Math.round(S.raw) + '° · ' + (Math.abs(S.az) < 1 ? 'al sur' : Math.round(Math.abs(S.az)) + '° al ' + (S.az > 0 ? 'oeste' : 'este') + ' del sur') : (st.hour < 12 ? 'A esta hora el sol aún no sale en ' + MES[st.day] + '.' : 'A esta hora el sol ya se puso en ' + MES[st.day] + '.');
  }
  (function () { var d = $('v3day'); d.innerHTML = MES.map(function (m, i) { return '<option value="' + i + '">' + m.charAt(0).toUpperCase() + m.slice(1) + '</option>'; }).join(''); })();
  /* sincronía con el asistente */
  function visibleNow() { return root.offsetParent !== null; }
  document.addEventListener('solvia:update', function () { if (visibleNow()) fromApp(); });
  /* El tipo de inmueble de «Tus datos» elige el modelo 3D; si luego lo cambias a mano aquí, se respeta hasta que cambies el tipo en el paso 1.
     Importa que esto ocurra en cuanto cambia el tipo (aunque el visor no esté a la vista): si esperara a que abras el paso 2, el mismo proyecto daría
     números distintos según hayas pasado o no por ahí. La primera vez solo se alinea el modelo con lo que ya hay (no cambia inclinación ni paneles). */
  var TIPO3D = { 'Casa': 'casa', 'Departamento': 'casa', 'Escuela o aula': 'escuela', 'Negocio o comercio': 'negocio', 'Oficina': 'negocio', 'Bodega o nave': 'bodega' }, lastTipo = null;
  function followTipo() {
    var app = window.SolviaApp, s = app && app.state && app.state(); if (!s || s.tipo === lastTipo) return;
    var first = lastTipo === null; lastTipo = s.tipo;
    var want = TIPO3D[s.tipo]; if (!want || want === st.type) return;
    if (first) { st.type = want; $('v3tilt').max = TYPES[want].roof === 'flat' ? 30 : 40; anim = []; st.dist = 0; fromApp(); return; }
    var auto = !(s.forcePanels > 0), b = root.querySelector('[data-type="' + want + '"]');
    fromApp(); if (b) b.click();
    if (auto && app.setPanels) { app.setPanels(0); fromApp(); }          // el tamaño sigue siendo automático si el usuario no fijó los paneles
  }
  document.addEventListener('solvia:v3show', function () { followTipo(); fromApp(); });
  document.addEventListener('solvia:update', function () { followTipo(); });
  document.addEventListener('solvia:set-panels', function () { if (visibleNow()) fromApp(); });
  document.addEventListener('solvia:set-tilt', function () { if (visibleNow()) fromApp(); });
  function initial() { fromApp(); syncUi(); }
  window.addEventListener('load', function () { initial(); requestAnimationFrame(frame); });
  if (document.readyState === 'complete') { initial(); requestAnimationFrame(frame); }
})();
