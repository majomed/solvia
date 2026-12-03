/* Solvia · utilidades de interfaz compartidas. */
(function (root) {
  'use strict';
  var STL = { ok: 'Compatible', nv: 'No verificado', warn: 'Advertencia', fail: 'Incompatible' };
  var U = {
    STL: STL,
    esc: function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); },
    nf: function (n, d) { return Number(n).toLocaleString('es-MX', { minimumFractionDigits: d == null ? 2 : d, maximumFractionDigits: d == null ? 2 : d }); },
    mxn: function (n) { return '$' + U.nf(n, 2); },
    mxn0: function (n) { return '$' + U.nf(n, 0); },
    clone: function (o) { return JSON.parse(JSON.stringify(o)); },
    load: function (k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } },
    save: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* sin almacenamiento */ } },
    byId: function (list, id) { return list.filter(function (x) { return x.id === id; })[0]; },
    getp: function (o, path) { return path.split('.').reduce(function (a, k) { return a == null ? a : a[k]; }, o); },
    setp: function (o, path, v) { var p = path.split('.'), l = p.pop(), t = p.reduce(function (a, k) { if (a[k] == null) a[k] = {}; return a[k]; }, o); t[l] = v; },
    badge: function (s) { return '<span class="bd ' + s + '">' + STL[s] + '</span>'; },
    tile: function (l, v, u, hot) { return '<div class="tile' + (hot ? ' hot' : '') + '"><div class="l">' + l + '</div><div class="v">' + v + (u ? '<span class="u">' + u + '</span>' : '') + '</div></div>'; },
    chkList: function (items) { return '<ul class="chk">' + items.map(function (i) { return '<li>' + U.badge(i.s) + '<span>' + U.esc(i.t) + '</span></li>'; }).join('') + '</ul>'; },
    fechaLarga: function (d) { return d.toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric' }); },
    // Folio de la cotización: SOL-AAAAMMDD-XXXX; XXXX sale de los datos de la cotización (misma cotización, mismo folio en el día).
    folio: function (st, d) {
      var s = JSON.stringify([st.apps, st.panelId, st.inverterId, st.batteryId, st.mode, st.forcePanels, st.tarifaId, st.cliente]), h = 5381, i;
      for (i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0;
      var p = function (n) { return (n < 10 ? '0' : '') + n; };
      return 'SOL-' + d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + '-' + (h % 1679616).toString(36).toUpperCase().padStart(4, '0');
    },
    addDays: function (d, n) { var x = new Date(d.getTime()); x.setDate(x.getDate() + n); return x; }
  };
  root.SolviaUI = U;
  if (typeof module !== 'undefined' && module.exports) module.exports = U;
})(typeof window !== 'undefined' ? window : globalThis);
