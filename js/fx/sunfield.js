/* Solvia · portada: una cuadrícula de celdas solares que se iluminan donde está el sol.
   El sol sigue al cursor (o al dedo); si nadie lo mueve, sale y se pone solo. Con "reducir movimiento" queda quieto. */
(function () {
  'use strict';
  var cv = document.getElementById('sunfield'); if (!cv || !cv.getContext) return;
  var hero = cv.parentNode, ctx = cv.getContext('2d');
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var W = 0, H = 0, dpr = 1, CELL = 46, GAP = 6, cols = 0, rows = 0;
  var sx = 0, sy = 0, tx = 0, ty = 0, lastMove = -1e9, running = false, visible = true, raf = 0, t0 = 0;
  // de apagada a encendida: azul marino, azul rey, azul claro, oro claro y oro
  var RAMP = [[0, 10, 24, 80, .55], [.25, 29, 65, 196, .72], [.5, 92, 134, 232, .86], [.75, 200, 214, 246, .94], [1, 236, 205, 110, 1]];
  function ramp(k) {
    for (var i = 1; i < RAMP.length; i++) {
      if (k <= RAMP[i][0]) {
        var a = RAMP[i - 1], b = RAMP[i], u = (k - a[0]) / (b[0] - a[0]);
        return 'rgba(' + Math.round(a[1] + (b[1] - a[1]) * u) + ',' + Math.round(a[2] + (b[2] - a[2]) * u) + ',' + Math.round(a[3] + (b[3] - a[3]) * u) + ',' + (a[4] + (b[4] - a[4]) * u).toFixed(3) + ')';
      }
    }
    return 'rgba(236,205,110,1)';
  }
  function rr(x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h); ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r); ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath();
  }
  function size() {
    var r = hero.getBoundingClientRect(); W = Math.max(1, Math.round(r.width)); H = Math.max(1, Math.round(r.height));
    dpr = Math.min(2, window.devicePixelRatio || 1); cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    CELL = W < 700 ? 34 : 46; GAP = W < 700 ? 5 : 6;
    cols = Math.ceil(W / (CELL + GAP)) + 1; rows = Math.ceil(H / (CELL + GAP)) + 1;
    if (!sx && !sy) { sx = tx = W * .72; sy = ty = H * .4; }
  }
  function idleTarget(t) {
    // el sol recorre un arco de izquierda a derecha cada ~16 s
    var u = (t / 16000) % 1; return { x: W * (.08 + .84 * u), y: H * (.78 - .6 * Math.sin(Math.PI * u)) };
  }
  function draw(now) {
    ctx.clearRect(0, 0, W, H);
    var R = Math.max(190, Math.min(W, H) * .34), R2 = R * R, step = CELL + GAP;
    for (var r = 0; r < rows; r++) {
      for (var c = 0; c < cols; c++) {
        var x = c * step, y = r * step, dx = x + CELL / 2 - sx, dy = y + CELL / 2 - sy, k = Math.exp(-(dx * dx + dy * dy) / R2 * 1.6);
        ctx.fillStyle = ramp(Math.min(1, k * 1.05));
        rr(x, y, CELL, CELL, 9); ctx.fill();
        if (k > .08) { ctx.strokeStyle = 'rgba(255,255,255,' + (k * .35).toFixed(3) + ')'; ctx.lineWidth = 1; ctx.stroke(); }
      }
    }
    var g = ctx.createRadialGradient(sx, sy, 0, sx, sy, R * 1.15);
    g.addColorStop(0, 'rgba(250,232,160,.55)'); g.addColorStop(.25, 'rgba(212,175,55,.18)'); g.addColorStop(1, 'rgba(212,175,55,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#E9C96B'; ctx.beginPath(); ctx.arc(sx, sy, 13, 0, 6.2832); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(sx, sy, 20 + 3 * Math.sin(now / 420), 0, 6.2832); ctx.stroke();
  }
  function frame(now) {
    raf = 0; if (!running) return;
    if (!t0) t0 = now;
    var t = idleTarget(now - t0 + 3500);
    if (now - lastMove > 2600) { tx = t.x; ty = t.y; }
    sx += (tx - sx) * .09; sy += (ty - sy) * .09;
    draw(now); raf = requestAnimationFrame(frame);
  }
  function start() { if (running || reduce || !visible || document.hidden) return; running = true; raf = requestAnimationFrame(frame); }
  function stop() { running = false; if (raf) cancelAnimationFrame(raf); raf = 0; }
  function move(e) {
    var r = hero.getBoundingClientRect(), p = e.touches ? e.touches[0] : e;
    if (p.clientY < r.top || p.clientY > r.bottom) return;
    tx = p.clientX - r.left; ty = p.clientY - r.top; lastMove = performance.now();
  }
  size(); draw(0);
  if (reduce) return;
  window.addEventListener('pointermove', move, { passive: true });
  window.addEventListener('touchmove', move, { passive: true });
  window.addEventListener('resize', function () { size(); if (!running) draw(0); });
  document.addEventListener('visibilitychange', function () { if (document.hidden) stop(); else start(); });
  if ('IntersectionObserver' in window) new IntersectionObserver(function (en) { visible = en[0].isIntersecting; if (visible) start(); else stop(); }).observe(hero);
  start();
})();
