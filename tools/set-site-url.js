#!/usr/bin/env node
/* Solvia · fija la dirección pública del sitio en las etiquetas para compartir (og:image, og:url, twitter:image y canonical).
   Las redes sociales piden una dirección ABSOLUTA para la imagen de vista previa; con rutas relativas no la muestran.
   Uso:   node tools/set-site-url.js https://TU-USUARIO.github.io/TU-REPOSITORIO/
   Se puede ejecutar varias veces; siempre deja la última dirección. Requiere Node 14 o más nuevo y no instala nada. */
'use strict';
const fs = require('fs'), path = require('path');
const raw = process.argv[2];
if (!raw || !/^https?:\/\/[^\s]+$/.test(raw)) {
  console.error('Falta la dirección del sitio.\nEjemplo: node tools/set-site-url.js https://usuario.github.io/solvia/');
  process.exit(1);
}
const base = raw.replace(/\/+$/, '') + '/';
const root = path.join(__dirname, '..');
const pages = { 'index.html': '', 'acerca.html': 'acerca.html' };
let cambios = 0;
for (const file of Object.keys(pages)) {
  const fp = path.join(root, file);
  if (!fs.existsSync(fp)) continue;
  let h = fs.readFileSync(fp, 'utf8'), antes = h;
  const img = base + 'assets/og.png', url = base + pages[file];
  h = h.replace(/(<meta property="og:image" content=")[^"]*(")/, '$1' + img + '$2');
  h = h.replace(/(<meta name="twitter:image" content=")[^"]*(")/, '$1' + img + '$2');
  if (/<meta property="og:url"/.test(h)) h = h.replace(/(<meta property="og:url" content=")[^"]*(")/, '$1' + url + '$2');
  else h = h.replace(/(<meta property="og:type"[^>]*>)/, '$1\n<meta property="og:url" content="' + url + '">');
  if (/<link rel="canonical"/.test(h)) h = h.replace(/(<link rel="canonical" href=")[^"]*(")/, '$1' + url + '$2');
  else h = h.replace(/(<meta name="theme-color"[^>]*>)/, '$1\n<link rel="canonical" href="' + url + '">');
  if (h !== antes) { fs.writeFileSync(fp, h); cambios++; console.log('Actualizado ' + file); } else console.log('Sin cambios en ' + file);
}
console.log(cambios ? 'Listo. Sube los archivos modificados a GitHub.' : 'Nada que cambiar.');
