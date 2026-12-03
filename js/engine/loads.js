/* Solvia · consumo: tabla de equipos y perfil horario de 24 horas.
   Cada equipo se enciende a una hora de inicio durante h horas (con vuelta a medianoche). Si no tiene hora de inicio
   (campo vacío), su energía se reparte parejo en las 24 horas. El perfil horario puede reemplazarse a mano (24 valores en kW). */
(function (root) {
  'use strict';
  var S = root.Solvia = root.Solvia || {};
  var num = S.num;
  function schedule(qty, w, h, start) {
    var kw = qty * w / 1000, out = new Array(24).fill(0), i;
    if (!(h > 0) || !(kw > 0)) return out;
    if (start === '' || start == null || !isFinite(parseFloat(start)) || h >= 24) {
      for (i = 0; i < 24; i++) out[i] = kw * Math.min(24, h) / 24; return out;
    }
    var s = Math.floor(((Math.round(num(start)) % 24) + 24) % 24), left = h;
    for (i = 0; i < 24 && left > 0; i++) { out[(s + i) % 24] += kw * Math.min(1, left); left -= 1; }
    return out;
  }
  function loads(apps, profile) {
    var rows = (apps || []).map(function (a) {
      var q = Math.max(0, num(a.qty)), w = Math.max(0, num(a.w)), h = Math.min(24, Math.max(0, num(a.h)));
      var hr = schedule(q, w, h, a.start), wh = q * w * h;
      return { name: a.name || 'Equipo', qty: q, w: w, h: h, start: a.start, kw: q * w / 1000, dailyWh: wh, dailyKwh: wh / 1000, hourly: hr };
    });
    var hourly = new Array(24).fill(0), manual = false;
    rows.forEach(function (r) { for (var i = 0; i < 24; i++) hourly[i] += r.hourly[i]; });
    if (profile && profile.length === 24 && profile.some(function (v) { return num(v) > 0; })) { hourly = profile.map(function (v) { return Math.max(0, num(v)); }); manual = true; }
    var d = S.sum(hourly);
    var connected = rows.reduce(function (s, r) { return s + r.qty * r.w; }, 0);
    rows.forEach(function (r) { r.share = S.sum(rows.map(function (x) { return x.dailyKwh; })) > 0 ? r.dailyKwh / S.sum(rows.map(function (x) { return x.dailyKwh; })) : 0; });
    return { rows: rows, hourly: hourly, manual: manual, dailyKwh: d, monthlyKwh: d * 30, annualKwh: d * 365, connectedW: connected, peakKw: Math.max.apply(null, hourly) };
  }
  S.schedule = schedule; S.loads = loads;
  if (typeof module !== 'undefined' && module.exports) module.exports = S;
})(typeof window !== 'undefined' ? window : globalThis);
