/* Solvia · estado de la cotización: se guarda en el navegador y se puede compartir en la URL (solo las diferencias contra el ejemplo). */
(function (root) {
  'use strict';
  var U = root.SolviaUI, KEY = 'solvia_quote_v3';
  function isObj(x) { return x && typeof x === 'object' && !Array.isArray(x); }
  function merge(base, extra) { Object.keys(extra || {}).forEach(function (k) { base[k] = isObj(base[k]) && isObj(extra[k]) ? merge(base[k], extra[k]) : extra[k]; }); return base; }
  function b64e(s) { return btoa(unescape(encodeURIComponent(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function b64d(s) { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; return decodeURIComponent(escape(atob(s))); }
  var SKIP = { step: 1, monthSel: 1, correo: 1, telefono: 1, direccion: 1 }; // los datos de contacto nunca van en el enlace
  function diffFrom(st, ex) { var d = {}; Object.keys(st).forEach(function (k) { if (SKIP[k]) return; if (JSON.stringify(st[k]) !== JSON.stringify(ex[k])) d[k] = st[k]; }); return d; }
  var SG = {
    KEY: KEY,
    encode: function (st, ex) { return b64e(JSON.stringify(diffFrom(st, ex))); },
    decode: function (h) { try { var o = JSON.parse(b64d(h)); return isObj(o) ? o : null; } catch (e) { return null; } },
    fromHash: function () { var m = /[#&]q=([A-Za-z0-9_-]+)/.exec(location.hash || ''); return m ? SG.decode(m[1]) : null; },
    stored: function () { return U.load(KEY); },
    persist: function (st) { U.save(KEY, st); },
    merge: merge,
    url: function (st, ex) { return location.href.split('#')[0] + '#q=' + SG.encode(st, ex); }
  };
  root.SolviaState = SG;
  if (typeof module !== 'undefined' && module.exports) module.exports = SG;
})(typeof window !== 'undefined' ? window : globalThis);
