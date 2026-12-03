/* Generador de PDF propio de Solvia (PDF 1.4). Sin librerías externas.
   Usa Plus Jakarta Sans incrustada (js/pdf/fonts.js), la misma tipografía de la página; si ese módulo no cargara, cae a Helvetica. */
(function (root) {
  'use strict';
  var W_R = [278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,
    667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,
    556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584];
  var W_B = [278,333,474,556,556,889,722,238,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,333,333,584,584,584,611,975,
    722,722,722,722,667,611,778,722,278,556,722,611,833,722,778,667,778,722,667,611,722,667,944,667,667,611,333,278,333,584,556,333,
    556,611,556,611,556,333,611,611,278,278,556,278,889,611,611,611,611,389,556,333,611,556,778,556,556,500,389,280,389,584];
  var CP = { 0x20AC:0x80, 0x2026:0x85, 0x2018:0x91, 0x2019:0x92, 0x201C:0x93, 0x201D:0x94, 0x2022:0x95, 0x2013:0x96, 0x2014:0x97 };
  function enc(s) { // texto → cadena de bytes cp1252
    s = String(s == null ? '' : s).replace(/[≤]/g, '<=').replace(/[≥]/g, '>=').replace(/→/g, '->').replace(/−/g, '-').replace(/[⁻]/g, '-').replace(/⁺/g, '+').replace(/\s?Ω/g, ' ohm').replace(/ρ/g, 'rho').replace(/Δ/g, 'Delta ').replace(/≈/g, '~').replace(/∞/g, 'inf.').replace(/≠/g, '!=');
    var out = '';
    for (var i = 0; i < s.length; i++) {
      var c = s.charCodeAt(i);
      if (c < 256) out += s[i];
      else if (CP[c]) out += String.fromCharCode(CP[c]);
      else { var b = s[i].normalize('NFD')[0]; out += b.charCodeAt(0) < 256 ? b : '?'; }
    }
    return out;
  }
  function esc(s) { return enc(s).replace(/([\\()])/g, '\\$1').replace(/[\r\n]/g, ' '); }
  function FONTS() { return (typeof root !== 'undefined' && root.SolviaPDFFonts) || null; }
  function width(s, size, bold) {
    var t = enc(s), w = 0, F = FONTS();
    if (F) {                                   // anchos reales de Plus Jakarta Sans para los códigos 32 a 255
      var tw = (bold ? F.bold : F.regular).w;
      for (var j = 0; j < t.length; j++) { var k = t.charCodeAt(j); w += k >= 32 && k <= 255 ? tw[k - 32] : 0; }
      return w * size / 1000;
    }
    var tab = bold ? W_B : W_R;                // respaldo: Helvetica
    for (var i = 0; i < t.length; i++) { var c = t.charCodeAt(i); w += (c >= 32 && c <= 126) ? tab[c - 32] : (c >= 192 ? (tab[(t[i].normalize('NFD')[0] || 'a').charCodeAt(0) - 32] || 556) : 556); }
    return w * size / 1000;
  }
  function bin(b64) { return typeof atob === 'function' ? atob(b64) : Buffer.from(b64, 'base64').toString('latin1'); }
  function rgb(h) { h = h.replace('#', ''); return [parseInt(h.substr(0, 2), 16) / 255, parseInt(h.substr(2, 2), 16) / 255, parseInt(h.substr(4, 2), 16) / 255].map(function (x) { return +x.toFixed(4); }).join(' '); }
  function f(n) { return (+n).toFixed(2); }

  function Doc(W, H) {
    this.W = W || 595.28; this.H = H || 841.89; this.pages = []; this.cur = null;
  }
  Doc.prototype = {
    page: function () { this.cur = { c: [], links: [] }; this.pages.push(this.cur); return this; },
    _p: function (s) { this.cur.c.push(s); },
    y: function (y) { return this.H - y; },
    rect: function (x, y, w, h, o) {
      o = o || {};
      if (o.fill) this._p(rgb(o.fill) + ' rg');
      if (o.stroke) this._p(rgb(o.stroke) + ' RG ' + f(o.lw || 1) + ' w');
      this._p(f(x) + ' ' + f(this.y(y + h)) + ' ' + f(w) + ' ' + f(h) + ' re ' + (o.fill && o.stroke ? 'B' : o.fill ? 'f' : 'S'));
    },
    rrect: function (x, y, w, h, r, o) {
      o = o || {}; r = Math.min(r, w / 2, h / 2); var k = 0.5523 * r, Y = this.y.bind(this);
      var X0 = x, X1 = x + w, Y0 = Y(y), Y1 = Y(y + h);
      if (o.fill) this._p(rgb(o.fill) + ' rg'); if (o.stroke) this._p(rgb(o.stroke) + ' RG ' + f(o.lw || 1) + ' w');
      this._p([f(X0 + r), f(Y1), 'm', f(X1 - r), f(Y1), 'l', f(X1 - r + k), f(Y1), f(X1), f(Y1 + r - k), f(X1), f(Y1 + r), 'c',
        f(X1), f(Y0 - r), 'l', f(X1), f(Y0 - r + k), f(X1 - r + k), f(Y0), f(X1 - r), f(Y0), 'c',
        f(X0 + r), f(Y0), 'l', f(X0 + r - k), f(Y0), f(X0), f(Y0 - r + k), f(X0), f(Y0 - r), 'c',
        f(X0), f(Y1 + r), 'l', f(X0), f(Y1 + r - k), f(X0 + r - k), f(Y1), f(X0 + r), f(Y1), 'c', (o.fill && o.stroke ? 'B' : o.fill ? 'f' : 'S')].join(' '));
    },
    circle: function (cx, cy, r, o) {
      o = o || {}; var k = 0.5523 * r, Y = this.H - cy;
      if (o.fill) this._p(rgb(o.fill) + ' rg'); if (o.stroke) this._p(rgb(o.stroke) + ' RG ' + f(o.lw || 1) + ' w');
      this._p([f(cx + r), f(Y), 'm', f(cx + r), f(Y + k), f(cx + k), f(Y + r), f(cx), f(Y + r), 'c', f(cx - k), f(Y + r), f(cx - r), f(Y + k), f(cx - r), f(Y), 'c',
        f(cx - r), f(Y - k), f(cx - k), f(Y - r), f(cx), f(Y - r), 'c', f(cx + k), f(Y - r), f(cx + r), f(Y - k), f(cx + r), f(Y), 'c', (o.fill && o.stroke ? 'B' : o.fill ? 'f' : 'S')].join(' '));
    },
    line: function (x1, y1, x2, y2, o) {
      o = o || {}; this._p(rgb(o.color || '#000000') + ' RG ' + f(o.lw || 1) + ' w' + (o.dash ? ' [' + o.dash + '] 0 d' : ' [] 0 d') + ' ' + f(x1) + ' ' + f(this.y(y1)) + ' m ' + f(x2) + ' ' + f(this.y(y2)) + ' l S');
    },
    poly: function (pts, o) {
      o = o || {}; if (o.fill) this._p(rgb(o.fill) + ' rg'); if (o.stroke) this._p(rgb(o.stroke) + ' RG ' + f(o.lw || 1) + ' w' + (o.dash ? ' [' + o.dash + '] 0 d' : ' [] 0 d'));
      var s = pts.map(function (p, i) { return f(p[0]) + ' ' + f(this.y(p[1])) + (i ? ' l' : ' m'); }, this).join(' ');
      this._p(s + (o.close === false ? '' : ' h') + ' ' + (o.fill && o.stroke ? 'B' : o.fill ? 'f' : 'S'));
    },
    text: function (s, x, y, o) {
      o = o || {}; var size = o.size || 10, bold = !!o.bold, w = width(s, size, bold);
      if (o.align === 'right') x -= w; else if (o.align === 'center') x -= w / 2;
      this._p('BT ' + rgb(o.color || '#0A1850') + ' rg /' + (bold ? 'F2' : 'F1') + ' ' + size + ' Tf ' + f(x) + ' ' + f(this.y(y)) + ' Td (' + esc(s) + ') Tj ET');
      if (o.link) this.cur.links.push({ x: x, y: y - size, w: w, h: size + 3, url: o.link });
      return w;
    },
    wrap: function (s, w, size, bold) {
      var words = String(s).split(/\s+/), lines = [], cur = '';
      words.forEach(function (wd) {
        var t = cur ? cur + ' ' + wd : wd;
        if (width(t, size, bold) <= w || !cur) cur = t; else { lines.push(cur); cur = wd; }
      });
      if (cur) lines.push(cur); return lines;
    },
    para: function (s, x, y, w, o) { // devuelve la y final
      o = o || {}; var size = o.size || 10, lh = o.lh || size * 1.4, lines = this.wrap(s, w, size, o.bold);
      lines.forEach(function (ln, i) { this.text(ln, x, y + i * lh, o); }, this);
      return y + lines.length * lh;
    },
    build: function () {
      var objs = [], self = this;
      function add(s) { objs.push(s); return objs.length; }
      add('<< /Type /Catalog /Pages 2 0 R >>');
      add(''); // Pages, se rellena luego
      var f1, f2, F = FONTS();
      function embed(fn, tag) {                // TrueType incrustado, codificación WinAnsi (un byte por carácter)
        var data = bin(fn.b64), ff = add('<< /Length ' + data.length + ' /Length1 ' + data.length + ' >>\nstream\n' + data + '\nendstream'), nm = tag + '+' + fn.name;
        var fd = add('<< /Type /FontDescriptor /FontName /' + nm + ' /Flags 32 /FontBBox [' + fn.bbox.join(' ') + '] /ItalicAngle 0 /Ascent ' + fn.asc + ' /Descent ' + fn.desc + ' /CapHeight ' + fn.cap + ' /StemV ' + fn.stemV + ' /FontFile2 ' + ff + ' 0 R >>');
        return add('<< /Type /Font /Subtype /TrueType /BaseFont /' + nm + ' /FirstChar 32 /LastChar 255 /Widths [' + fn.w.join(' ') + '] /Encoding /WinAnsiEncoding /FontDescriptor ' + fd + ' 0 R >>');
      }
      if (F) { f1 = embed(F.regular, 'SLVRGL'); f2 = embed(F.bold, 'SLVBLD'); }
      else {
        f1 = add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
        f2 = add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
      }
      var kids = [];
      this.pages.forEach(function (pg) {
        var content = pg.c.join('\n'), cid = add('<< /Length ' + content.length + ' >>\nstream\n' + content + '\nendstream');
        var annots = pg.links.map(function (l) {
          return add('<< /Type /Annot /Subtype /Link /Rect [' + f(l.x) + ' ' + f(self.H - l.y - l.h) + ' ' + f(l.x + l.w) + ' ' + f(self.H - l.y) + '] /Border [0 0 0] /A << /S /URI /URI (' + esc(l.url) + ') >> >>');
        });
        var pid = add('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + f(self.W) + ' ' + f(self.H) + '] /Resources << /Font << /F1 ' + f1 + ' 0 R /F2 ' + f2 + ' 0 R >> >> /Contents ' + cid + ' 0 R' +
          (annots.length ? ' /Annots [' + annots.map(function (a) { return a + ' 0 R'; }).join(' ') + ']' : '') + ' >>');
        kids.push(pid);
      });
      objs[1] = '<< /Type /Pages /Kids [' + kids.map(function (k) { return k + ' 0 R'; }).join(' ') + '] /Count ' + kids.length + ' >>';
      var out = '%PDF-1.4\n', offs = [];
      objs.forEach(function (o, i) { offs.push(out.length); out += (i + 1) + ' 0 obj\n' + o + '\nendobj\n'; });
      var xr = out.length;
      out += 'xref\n0 ' + (objs.length + 1) + '\n0000000000 65535 f \n' + offs.map(function (o) { return ('0000000000' + o).slice(-10) + ' 00000 n \n'; }).join('');
      out += 'trailer\n<< /Size ' + (objs.length + 1) + ' /Root 1 0 R /Info << /Title (' + esc(this.title || 'Propuesta Solvia') + ') /Producer (Solvia) >> >>\nstartxref\n' + xr + '\n%%EOF';
      var bytes = new Uint8Array(out.length);
      for (var i = 0; i < out.length; i++) bytes[i] = out.charCodeAt(i) & 255;
      return bytes;
    }
  };
  root.SolviaPDF = { Doc: Doc, width: width, enc: enc };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.SolviaPDF;
})(typeof window !== 'undefined' ? window : globalThis);
