/* Solvia · baterías: dimensionamiento por autonomía. */
(function (root) {
  'use strict';
  var S = root.Solvia = root.Solvia || {};
  function sizeBattery(o) {
    var b = o.battery, cons = o.dailyKwh;
    var avgKw = cons * (o.backupPct / 100) / 24;
    var needKwh = avgKw * o.autonomyH / (b.eficiencia / 100);
    var usable = b.kwh * (b.dod / 100);
    var n = Math.max(1, Math.ceil(needKwh / usable));
    var actualH = n * usable * (b.eficiencia / 100) / (avgKw || 1e-9);
    var peakBackupW = o.connectedW * (o.backupPct / 100);
    return { avgKw: avgKw, needKwh: needKwh, usableEach: usable, n: n, totalNominalKwh: n * b.kwh, totalUsableKwh: n * usable, autonomyH: actualH, peakBackupW: peakBackupW,
      conexion: b.tension === 'baja' ? n + ' módulo(s) en paralelo sobre bus de ' + (b.vNom ? Math.round(b.vNom) : '48') + ' V (' + n * b.ah + ' Ah)' : n + ' módulo(s) de alta tensión; la configuración depende del fabricante (no verificado)' };
  }
  S.sizeBattery = sizeBattery;
  if (typeof module !== 'undefined' && module.exports) module.exports = S;
})(typeof window !== 'undefined' ? window : globalThis);
