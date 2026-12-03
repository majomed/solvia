/* Solvia · selector de ubicación: Culiacán (Sinaloa) por defecto y los demás estados de México. Guarda estado, HSP y latitud. */
(function () {
  'use strict';
  var D = window.SOLVIA_STATES, KEY = 'solvia_loc', el = document.getElementById('loc'); if (!el) return;
  function load() { try { return JSON.parse(localStorage.getItem(KEY)); } catch (e) { return null; } }
  function save(v) { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) { /* sin almacenamiento */ } }
  var stored = load(), cur = (stored || {}).name || 'Sinaloa';
  if (!D.lista.some(function (s) { return s[0] === cur; })) cur = 'Sinaloa';
  var sorted = D.lista.slice().sort(function (a, b) { return b[1] - a[1] || a[0].localeCompare(b[0], 'es'); });
  function label(n) { return n === 'Sinaloa' ? 'Culiacán, Sinaloa' : n; }
  function row(n) { return D.lista.filter(function (s) { return s[0] === n; })[0]; }
  function rank(n) { var h = row(n)[1]; return sorted.filter(function (s) { return s[1] > h; }).length + 1; }
  function nf(n) { return n.toFixed(1); }
  function info(n) { var r = row(n); return { name: n, label: label(n), hsp: r[1], lat: r[2] }; }
  function render() {
    var h = row(cur)[1], r = rank(cur), max = sorted[0][1], min = sorted[sorted.length - 1][1];
    el.querySelector('select').innerHTML = D.lista.map(function (s) { return '<option value="' + s[0] + '"' + (s[0] === cur ? ' selected' : '') + '>' + label(s[0]) + '</option>'; }).join('');
    el.querySelector('.loc-list').innerHTML = sorted.map(function (s) {
      var w = 18 + (s[1] - min) / (max - min) * 82;
      return '<li><button type="button" data-st="' + s[0] + '" aria-pressed="' + (s[0] === cur) + '"><span class="n">' + label(s[0]) + '</span><span class="b"><i style="width:' + w + '%"></i></span><span class="v">' + nf(s[1]) + '</span></button></li>';
    }).join('');
    el.querySelector('.loc-res').innerHTML = '<strong>' + label(cur) + '</strong> tiene <strong>' + nf(h) + ' horas solares pico al día</strong> y su latitud es de ' + row(cur)[2].toFixed(1) + '° norte. ' +
      (r <= 4 ? 'Está entre los estados con más sol de la tabla.' : 'Ocupa el lugar ' + r + ' de 32 en la tabla.') + ' Cada hora solar pico equivale a 1 kWh de energía solar por cada m² en un día.';
    var chip = document.getElementById('hero-loc'); if (chip) chip.querySelector('b').textContent = label(cur) + ' · ' + nf(h) + ' HSP';
    var ctx = document.getElementById('ctx-place'); if (ctx) ctx.textContent = label(cur);
    var qh = document.getElementById('qhsp'); if (qh && !qh.dataset.touched) { qh.value = h; qh.dispatchEvent(new Event('input')); }
  }
  function choose(n, notify) {
    cur = n; stored = { name: n }; save(stored); render();
    var d = info(n);
    document.dispatchEvent(new CustomEvent('solvia:loc', { detail: d }));
    if (notify && window.SolviaApp) window.SolviaApp.setLocation(d.label, d.hsp, d.lat, n);
  }
  el.addEventListener('click', function (e) { var b = e.target.closest('button[data-st]'); if (b) choose(b.getAttribute('data-st'), true); });
  el.querySelector('select').addEventListener('change', function (e) { choose(e.target.value, true); });
  window.SolviaLoc = { current: function () { var d = info(cur); d.stored = !!stored; return d; }, info: info, set: function (n, notify) { if (row(n)) choose(n, !!notify); } };
  render();
  document.dispatchEvent(new CustomEvent('solvia:loc', { detail: info(cur) }));
})();
