# Solvia · cotizador solar

Proyecto final de TE1020 (Análisis de Circuitos Eléctricos) · Matrícula A01744281.

Sitio estático para GitHub Pages: no tiene servidor ni base de datos, todo se calcula en el navegador. Funciona también abriendo `index.html` directamente (rutas relativas, scripts clásicos, sin módulos ES).

## Qué incluye

| Página o sección | Qué hace |
|---|---|
| **Inicio** (`index.html`) | Estimador rápido del hero (usa el mismo motor que el cotizador), cotizador de 7 pasos, catálogo con precios editables, simulador de celdas, explicación del efecto fotovoltaico y **Memoria de cálculo**. |
| **Cotizador 3D** | Sección de la página principal (`#cotizador-3d`) y botón «Ver mi techo en 3D» del inicio: abren directo el paso 2, donde el techo en 3D va arriba y el catálogo de paneles debajo. El modelo del techo sigue el tipo de inmueble que pongas en «Tus datos» (casa, escuela, negocio o bodega). La imagen de la sección (`assets/cotizador-3d.jpg`) es una captura del visor real. |
| **Cotizador** | 1 Tus datos y consumo (datos del cliente, perfil de 24 h, estado, horas solares pico por mes) · 2 Paneles y **3D** · 3 Inversor · 4 Baterías · 5 Tarifa y finanzas · 6 Cables y protecciones · 7 Resultados y PDF. |
| **Simulador de celdas** | Mediciones contra modelo de un diodo, circuito equivalente (Iph, diodo, Rs, Rsh), equivalente de Thevenin/Norton y carga de máxima transferencia (Vmp/Imp). Incluye la nota del hallazgo de la posición boca abajo. |
| **Acerca del proyecto** (`acerca.html`) | Situación-problema, solución, ruta de trabajo y entregable. |

Guardar y compartir: el estado del cotizador se guarda en el navegador y el botón **Copiar enlace** lo codifica en la URL (`#q=...`, solo las diferencias contra el ejemplo). **Imprimir** usa una hoja de impresión propia; **Generar PDF** crea la propuesta con folio (`SOL-AAAAMMDD-XXXX`), vigencia de precios de 15 días y bloque de firma.

## Diseño

El sistema visual se llama **Azul rey y oro**: superficies blancas y azul muy claro, azul rey para lo importante y un dorado (no un amarillo chillón) reservado para la luz del sol. La intención es que se vea sobria y profesional, sin competir con los números.

- **Paleta**: blanco y azul bajito para las superficies (`#FFFFFF`, `#F5F8FE`, `#E3ECFB`), azul rey (`#1D41C4`) para botones, enlaces y datos principales, azul marino (`#0A1850`) para texto y fondos profundos, y dorado (`#D4AF37`) para el acento. Para texto dorado sobre blanco se usa una versión más oscura (`#7A5B06`) que sí cumple contraste. Todos los valores viven en `css/tokens.css`; el resto de los CSS solo usa esas variables.
- **Código de color de las magnitudes**: azul rey = voltaje (V), dorado = corriente (I), azul marino = potencia (P = V × I). Se repite en el texto, las fórmulas, el simulador, las gráficas y el PDF. En las gráficas de la cotización: dorado = energía solar y «con solar», azul rey = consumo, equipos y «sin solar», línea azul oscuro = producción, y en el presupuesto el dorado marca los supuestos que se pueden editar.
- **Tipografía**: una sola familia, Plus Jakarta Sans, en pesos 400 a 800. Se carga desde Google Fonts, así que la primera visita necesita internet; sin conexión o si el servicio no responde, el sitio usa Inter o la fuente del sistema. El PDF no depende de internet: lleva **incrustada** la misma Plus Jakarta Sans (regular y negrita, solo los caracteres necesarios; `js/pdf/fonts.js`), así que se ve igual en cualquier lector. La fuente es de código abierto (licencia SIL OFL 1.1, copia en `assets/fonts/OFL.txt`). Si por algún motivo `fonts.js` no cargara, el PDF cae a Helvetica.
- **Forma**: encabezado flotante en forma de píldora, botones de píldora, tarjetas con esquinas redondeadas y secciones oscuras como bloques con margen.
- **Portada interactiva**: el fondo es una cuadrícula de celdas solares que el «sol» ilumina siguiendo el puntero o el dedo; sin movimiento del usuario hace un recorrido suave cada unos 15 segundos. Con *reducir movimiento* activado en el sistema queda estática, y se pausa cuando no está a la vista (`js/fx/sunfield.js`).
- **Conceptos a la vista**: la banda *Cómo leer los números* explica V, I y P antes del cotizador, y cada uno de los siete pasos abre con una **Idea clave** en una nota dorada (energía = potencia × tiempo, serie y paralelo, punto de máxima potencia, tarifas escalonadas, caída de tensión...). Las ideas están en `js/ui/steps.js` (`IDEAS`).
- **Accesibilidad**: todos los textos cumplen contraste WCAG AA (4.5:1; 3:1 en texto grande), incluido el título de la portada con el sol iluminando justo detrás.
- **Logo**: la celda solar con rayo dorado sobre un disco azul rey con aro dorado (`logo.svg`, favicon, PDF e imagen para compartir). En `assets/logo/` están las versiones para imprimir o subir a otras plataformas, con el texto convertido a trazos para que no dependan de la fuente: `solvia-logo` (fondo transparente, para fondos claros), `solvia-logo-fondo-blanco`, `solvia-logo-fondo-oscuro` y `solvia-simbolo` (solo el círculo), cada una en SVG y PNG (la horizontal, de 2640 × 1680 px).

## Tus datos

El primer paso del cotizador empieza con **Tus datos**: nombre o proyecto, tipo de inmueble, correo, teléfono o WhatsApp, domicilio o colonia y estado (que define las horas solares y la latitud). Ningún dato es obligatorio: si dejas el nombre vacío, la propuesta dice «Cliente»; el correo, el teléfono y el domicilio solo aparecen si los llenas (el correo y el teléfono se validan al escribir).

- Los datos se guardan únicamente en el navegador (`localStorage`); no se envían a ningún servidor.
- Salen en la portada del PDF (cliente, inmueble, domicilio y contacto) y en la hoja impresa.
- El botón **Copiar enlace** incluye el nombre del proyecto, pero nunca correo, teléfono ni domicilio (`SKIP` en `js/ui/state.js`).

## Demostración con el aula (caso de estudio)

La página abre con el **Aula 301** ya cargada, así que no hay que capturar nada para empezar. Si alguien cambia datos, el botón *Cargar ejemplo del aula* (paso 1) deja todo como al inicio.

**El caso.** Aula en Culiacán, Sinaloa (6.0 HSP, tarifa CFE 1E, medición neta). Seis tipos de equipo: 12 lámparas LED de 18 W, 10 computadoras de 100 W, un proyector de 250 W, 4 ventiladores de 60 W, 3 minisplit de 900 W y un router de 15 W. Los consumos son supuestos de ejemplo, no mediciones.

**Lo que debe salir** (se puede comprobar a mano: 12×18×8 + 10×100×6 + 250×5 + 4×60×6 + 3×900×4 + 15×24 = 21,578 Wh/día):

| Concepto | Resultado |
|---|---|
| Consumo | 21.6 kWh/día (647 kWh/mes), pico de 4.4 kW |
| Sistema | 8 paneles LONGi de 540 W = 4.32 kWp con inversor Growatt MIN 5000TL-X2 (compatible) |
| Producción | unos 7,900 kWh al año, cubre cerca del 70 % del consumo |
| Recibo anual | de $18,763 a $450 con paneles |
| Inversión | $58,593 MXN |
| Retorno | 3.1 años; TIR 33 %; VPN $175,326 a 25 años |

**Guion de 5 minutos.**
1. *Inicio:* la estimación rápida ya da el resultado del aula. Pulsa *Ver mi techo en 3D*.
2. *Paso 1, Tus datos y consumo:* muestra la lista de equipos y cambia las computadoras de 10 a 25; el consumo sube a 30.6 kWh/día y los paneles de 8 a 12. Pulsa *Cargar ejemplo del aula* para volver.
3. *Paso 2, Paneles y 3D:* agrega y quita paneles sobre el techo, gira la escena y cambia la hora del día.
4. *Pasos 3 y 4:* cambia de inversor (el sistema avisa si no es compatible) y prueba el modo híbrido con batería.
5. *Paso 5, Tarifa y finanzas:* compara la tarifa 1E con DAC; con DAC el recibo sin paneles pasa de $18,763 a más de $50,000 y el retorno baja a poco más de un año.
6. *Paso 6, Cables:* revisa calibres y caída de tensión; si se pide una caída imposible, el sistema lo marca como «No cumple».
7. *Paso 7, Resultados:* genera la propuesta en PDF (11 páginas, con folio, vigencia y memoria de cálculo).

## Cómo publicarlo en GitHub Pages

1. Sube **todo el contenido de esta carpeta** a la raíz del repositorio (carpetas `css`, `js`, `data`, `assets`, `tests`, `tools` y los archivos `index.html`, `acerca.html`, `logo.svg`, `README.md`). Si arrastras la carpeta, entra a ella primero y arrastra su contenido.
2. En el repositorio: *Settings → Pages → Build and deployment → Deploy from a branch → `main` / `(root)` → Save*.
3. Espera uno o dos minutos. La dirección queda como `https://TU-USUARIO.github.io/TU-REPOSITORIO/`.
4. **Vista previa al compartir (og:image).** Las redes piden una dirección absoluta para la imagen. Con Node instalado ejecuta una vez:

   ```
   node tools/set-site-url.js https://TU-USUARIO.github.io/TU-REPOSITORIO/
   ```

   Eso reescribe `og:image`, `og:url`, `twitter:image` y `canonical` en `index.html` y `acerca.html`; vuelve a subir esos dos archivos. Si no lo haces, el sitio funciona igual, solo que la vista previa no mostrará la imagen.

Si la página parece vieja después de subir cambios, recarga sin caché (Ctrl + Shift + R).

## Estructura

```
index.html · acerca.html · logo.svg
assets/og.png                      imagen de vista previa (1200 × 630)
assets/cotizador-3d.jpg            captura del visor 3D para la sección del inicio
assets/logo/                       logotipo en SVG y PNG (transparente, blanco, oscuro y solo símbolo)
assets/fonts/OFL.txt               licencia de la fuente incrustada en el PDF
css/                               un archivo por tema (tokens, header, hero, wizard, view3d, sim, memoria, print...)
data/                              catálogo, estados, tarifas de CFE y tabla de cables
js/engine/                         motor de cálculo sin interfaz (solar, pv, loads, battery, dispatch, billing, finance, wiring, compute)
js/ui/                             asistente (wizard, steps, charts), catálogo editable, estado y enlace, memoria de cálculo
js/view3d/view3d.js                cotizador 3D (canvas 2D con orden de dibujo por grupos)
js/sim/                            física de la celda y su interfaz
js/pdf/                            generador de PDF propio (sin librerías); fonts.js trae la fuente incrustada
js/fx/                             menú hamburguesa, barra de progreso, animación de introducción
tests/casos.js                     casos de prueba con resultados calculados a mano
tools/set-site-url.js              fija la URL pública en las etiquetas para compartir
```

Los módulos son scripts clásicos con espacios de nombres globales (`Solvia`, `SolviaUI`, `SolviaApp`...). El orden de los `<script>` en `index.html` importa: datos, motor, interfaz, PDF, 3D, simulador y efectos.

## Pruebas

```
node tests/casos.js
```

Ocho casos con el cálculo paso a paso en el comentario (consumo, geometría solar, strings, recibo escalonado y DAC, caída de tensión y calibre, VPN/TIR/costo nivelado, baterías y balance de energía, Thevenin y lectura boca abajo). Termina con código 1 si algo no coincide. No instala nada.

## Qué es dato y qué es estimación

- **Precios de equipos**: de las tiendas citadas (Syscom, PGI Energy) con fecha de consulta; se pueden editar en el catálogo.
- **Tarifas de CFE**: tamaños de bloque y límites DAC salen del DOF; los precios fuera de verano son de 2026; los **precios de verano y el precio DAC son estimaciones de referencia, editables**. Confirma los de tu recibo.
- **Horas solares pico por mes**: salen de un modelo con la latitud del estado y el día típico de cada mes (declinación de Cooper, Collares-Pereira y Rabl, Liu y Jordan), escalado para que el promedio anual coincida con el del estado. Se pueden reemplazar por datos medidos.
- **Compatibilidad panel-inversor**: ningún inversor del catálogo admite 14.55 A por entrada, así que el ejemplo se acepta porque la corriente de cortocircuito (15.25 A) está dentro del límite del equipo y el recorte anual calculado (≈ 0.6 %) es menor a 3 %.
- Es un dimensionamiento preliminar, no un proyecto ejecutivo; los ahorros no están garantizados.

## Opcional: three.js

El 3D actual dibuja en un canvas 2D con orden de pintor por grupos. Cambiarlo a three.js daría buffer de profundidad real (sin solapamientos), sombras, materiales y cámara orbital, a cambio de cargar una biblioteca de unos 600 KB, depender de una CDN o copiarla al repositorio, y perder el control fino y la carga instantánea desde `file://`. Por ahora no hace falta para el alcance del proyecto.
