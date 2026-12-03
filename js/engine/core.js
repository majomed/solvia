/* Solvia · núcleo del motor: utilidades comunes. Sin dependencias; funciona en el navegador y en Node (pruebas). */
(function (root) {
  'use strict';
  var S = root.Solvia = root.Solvia || {};
  S.RANK = { ok: 0, nv: 1, warn: 2, fail: 3 };
  S.num = function (x, d) { x = parseFloat(x); return isFinite(x) ? x : (d === undefined ? 0 : d); };
  S.round = function (x, n) { var p = Math.pow(10, n || 0); return Math.round(x * p) / p; };
  S.sum = function (a) { var s = 0; for (var i = 0; i < a.length; i++) s += a[i]; return s; };
  S.clamp = function (x, lo, hi) { return Math.min(hi, Math.max(lo, x)); };
  S.DIAS_MES = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  S.MESES = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
  S.clone = function (o) { return JSON.parse(JSON.stringify(o)); };
  if (typeof module !== 'undefined' && module.exports) module.exports = S;
})(typeof window !== 'undefined' ? window : globalThis);
