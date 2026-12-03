/* Carga los módulos del motor en orden (en el navegador se cargan con <script>). */
const path = require('path'), root = path.join(__dirname, '..');
const T = require(path.join(root, 'data/tariffs.js')); require(path.join(root, 'data/cables.js'));
const C = require(path.join(root, 'data/catalog.js'));
['core', 'solar', 'pv', 'loads', 'battery', 'billing', 'dispatch', 'finance', 'wiring', 'compute'].forEach(m => require(path.join(root, 'js/engine', m + '.js')));
const S = globalThis.Solvia; S.setTariffs(T); S.setCables(require(path.join(root, 'data/cables.js'))); S._tariffs = T;
const EX = JSON.parse(JSON.stringify(require(path.join(root, 'js/example.js'))));
module.exports = { S, C, T, EX };
