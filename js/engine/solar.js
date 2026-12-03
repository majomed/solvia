/* Solvia · geometría solar y radiación horaria.
   Modelo: día típico de cada mes (Klein, 1977); declinación de Cooper; irradiación extraterrestre H0; índice de claridad Kt constante
   escalado para que el promedio anual coincida con la HSP del estado; fracción difusa mensual de Erbs; reparto horario de
   Collares-Pereira y Rabl; transposición isotrópica de Liu y Jordan al plano inclinado (azimut sur = 0°, albedo 0.2 por defecto).
   Hora = hora solar verdadera (mediodía solar a las 12). */
(function (root) {
  'use strict';
  var S = root.Solvia = root.Solvia || {};
  var R = Math.PI / 180, GSC = 1.367; // kW/m²
  var DIA_TIPICO = [17, 47, 75, 105, 135, 162, 198, 228, 258, 288, 318, 344];

  function decl(n) { return 23.45 * Math.sin(2 * Math.PI * (284 + n) / 365); }            // °
  function e0(n) { return 1 + 0.033 * Math.cos(2 * Math.PI * n / 365); }
  function sunset(lat, d) { var x = -Math.tan(lat * R) * Math.tan(d * R); return Math.acos(Math.max(-1, Math.min(1, x))) / R; } // °
  function h0(lat, n) {            // kWh/m²·día sobre plano horizontal fuera de la atmósfera
    var d = decl(n), ws = sunset(lat, d);
    return 24 / Math.PI * GSC * e0(n) * (Math.cos(lat * R) * Math.cos(d * R) * Math.sin(ws * R) + Math.PI * ws / 180 * Math.sin(lat * R) * Math.sin(d * R));
  }
  function diffuseFraction(kt, ws) { // Erbs, fracción difusa mensual
    if (ws <= 81.4) return 1.391 - 3.560 * kt + 4.189 * kt * kt - 2.137 * kt * kt * kt;
    return 1.311 - 3.022 * kt + 3.427 * kt * kt - 1.821 * kt * kt * kt;
  }
  function sunPos(lat, n, hourSolar) {  // elevación y azimut (° desde el sur, + al oeste)
    var d = decl(n) * R, w = (hourSolar - 12) * 15 * R, p = lat * R;
    var cz = Math.sin(d) * Math.sin(p) + Math.cos(d) * Math.cos(p) * Math.cos(w);
    var sz = Math.sqrt(Math.max(0, 1 - cz * cz));
    var az = sz < 1e-6 ? 0 : Math.acos(Math.max(-1, Math.min(1, (cz * Math.sin(p) - Math.sin(d)) / (sz * Math.cos(p))))) / R;
    return { elev: Math.asin(Math.max(-1, Math.min(1, cz))) / R, azim: w < 0 ? -az : az, cosZ: cz };
  }
  function cosInc(lat, d, w, beta, gamma) {
    var p = lat * R, b = beta * R, g = gamma * R;
    return Math.sin(d) * Math.sin(p) * Math.cos(b) - Math.sin(d) * Math.cos(p) * Math.sin(b) * Math.cos(g) + Math.cos(d) * Math.cos(p) * Math.cos(b) * Math.cos(w) +
      Math.cos(d) * Math.sin(p) * Math.sin(b) * Math.cos(g) * Math.cos(w) + Math.cos(d) * Math.sin(b) * Math.sin(g) * Math.sin(w);
  }
  // Día típico: GHI diaria (kWh/m²) → 24 valores horarios en el plano horizontal y en el plano inclinado (kW/m² = kWh/m² por hora)
  function dayProfile(ghi, lat, n, beta, gamma, albedo) {
    albedo = albedo == null ? 0.2 : albedo;
    var d = decl(n), ws = sunset(lat, d), H0 = h0(lat, n), kt = H0 > 0 ? Math.min(0.85, ghi / H0) : 0, fd = Math.max(0, Math.min(1, diffuseFraction(kt, ws)));
    var Hd = ghi * fd, a = 0.409 + 0.5016 * Math.sin((ws - 60) * R), b = 0.6609 - 0.4767 * Math.sin((ws - 60) * R), cws = Math.cos(ws * R);
    var den = Math.sin(ws * R) - Math.PI * ws / 180 * cws, rt = [], rd = [], sRt = 0, sRd = 0, h, w;
    for (h = 0; h < 24; h++) {
      w = (h + 0.5 - 12) * 15;
      if (Math.abs(w) >= ws || den <= 0) { rt.push(0); rd.push(0); continue; }
      var cw = Math.cos(w * R);
      rt.push(Math.max(0, Math.PI / 24 * (a + b * cw) * (cw - cws) / den)); rd.push(Math.max(0, Math.PI / 24 * (cw - cws) / den));
      sRt += rt[h]; sRd += rd[h];
    }
    var out = [], tot = 0;
    for (h = 0; h < 24; h++) {
      w = (h + 0.5 - 12) * 15;
      var I = sRt > 0 ? ghi * rt[h] / sRt : 0, Id = sRd > 0 ? Hd * rd[h] / sRd : 0; if (Id > I) Id = I;
      var dr = d * R, Ib = I - Id, cz = Math.sin(dr) * Math.sin(lat * R) + Math.cos(dr) * Math.cos(lat * R) * Math.cos(w * R);
      var ci = Math.max(0, cosInc(lat, dr, w * R, beta, gamma));
      var Rb = cz > 0.05 ? Math.min(6, ci / cz) : 0;
      var It = I > 0 ? Ib * Rb + Id * (1 + Math.cos(beta * R)) / 2 + I * albedo * (1 - Math.cos(beta * R)) / 2 : 0;
      out.push({ h: h, ghi: I, gt: It }); tot += It;
    }
    return { n: n, decl: d, ws: ws, h0: H0, kt: kt, fd: fd, hours: out, ghi: ghi, hspTilt: tot };
  }
  // 12 meses: HSP mensual (horizontal) y en el plano inclinado.
  function site(o) {
    var lat = o.lat == null ? 24.8 : o.lat, beta = o.tilt == null ? 20 : o.tilt, gamma = o.az || 0, hsp = o.hsp, i;
    var h0m = DIA_TIPICO.map(function (n) { return h0(lat, n); });
    var ghi;
    if (o.ghiMonthly && o.ghiMonthly.length === 12 && o.ghiMonthly.every(function (v) { return v > 0; })) ghi = o.ghiMonthly.slice();
    else { var sw = 0; for (i = 0; i < 12; i++) sw += S.DIAS_MES[i] * h0m[i]; var k = hsp * 365 / sw; ghi = h0m.map(function (h) { return Math.min(0.85 * h, k * h); }); }
    var months = [], aGhi = 0, aT = 0;
    for (i = 0; i < 12; i++) {
      var p = dayProfile(ghi[i], lat, DIA_TIPICO[i], beta, gamma, o.albedo);
      p.m = i; p.days = S.DIAS_MES[i]; months.push(p); aGhi += ghi[i] * p.days; aT += p.hspTilt * p.days;
    }
    return { lat: lat, tilt: beta, az: gamma, hspGhi: aGhi / 365, hspTilt: aT / 365, months: months, source: o.ghiMonthly ? 'manual' : 'modelo' };
  }
  function optimalTilt(o) {
    var best = { tilt: 0, v: -1 }, b;
    for (b = 0; b <= 60; b++) { var s = site({ lat: o.lat, hsp: o.hsp, tilt: b, az: o.az, ghiMonthly: o.ghiMonthly }); if (s.hspTilt > best.v) best = { tilt: b, v: s.hspTilt }; }
    return best;
  }
  S.solar = { decl: decl, e0: e0, sunset: sunset, h0: h0, diffuseFraction: diffuseFraction, sunPos: sunPos, dayProfile: dayProfile, site: site, optimalTilt: optimalTilt, DIA_TIPICO: DIA_TIPICO, GSC: GSC };
  if (typeof module !== 'undefined' && module.exports) module.exports = S;
})(typeof window !== 'undefined' ? window : globalThis);
