# Cambio Oveja: notas del proyecto

Juego de mesa en 3D para el navegador. No usa bibliotecas: JavaScript en módulos, WebGL 2 y CSS.

## Verlo en local
`node herramientas/servidor.mjs` y abrir http://localhost:8123. Con `?prueba` el juego va paso a paso, sin animaciones (para las pruebas). `?paleta=faro` elige la paleta.

## El juego en un solo archivo
`node herramientas/unico.mjs JUGAR.html` une el código, los estilos, los modelos, los dibujos y la guía en un archivo que se abre con doble clic, sin servidor ni internet. Usa esbuild, que `npx` descarga la primera vez. El código del juego no cambia: lo que pide por su ruta (`recursos/…`) se sirve desde dentro del archivo. Hay que volver a crearlo después de cada cambio.

## Dónde está cada cosa
**Reglas** (no saben nada de pantallas)
- `js/base.js` constantes; `js/mapas.js` geometría y mapas propios; `js/motor.js` el juego básico, los turnos y la clase `Partida`. El estado `J` es JSON puro: se guarda, se copia y se vuelve a abrir tal cual.
- Ampliaciones: `js/mar.js` (Mar abierto), `js/murallas.js` (Murallas), `js/caminos.js` (pesca, ríos y sal), `js/asalto.js` (lobos), `js/carretas.js` (feria), `js/variantes.js`, `js/rumbo.js` (Rumbo incierto).
- `js/combinaciones.js` dice qué se puede jugar junto y qué cambia en cada pareja. `js/ampliaciones.js` tiene los nombres y las reglas en corto.

**Rivales**: `js/ia.js`, `js/ia-murallas.js`, `js/ia-caminos.js`, `js/ia-rumbo.js`. `decidir(P, j)` devuelve la siguiente acción de cualquiera, en cualquier fase; `segura(P, j)` es la salida de emergencia.

**Escena**: `js/gl.js`, `js/sombreadores.js` (los 12 efectos, cada uno con su interruptor `FX(i)`), `js/escena.js` (tablero y fotograma), `js/islas.js` (las islas de fichas), `js/cauces.js` (ríos y losas especiales), `js/anadidos*.js` (piezas de cada ampliación), `js/casa.js` (la casa del inicio y su personaje).

**Pantalla**: `js/principal.js` (arranque, menú, partida nueva, galería, lector de la guía, ajustes y viaje de la cámara), `js/mesa.js` (la partida), `js/mesa-*.js` (lo que añade cada ampliación), `js/util.js`, `js/sonido.js`, `js/cartas.js`, `js/paletas.js` (`NOMBRE` y las cinco paletas).

## Cómo se engancha una ampliación
- En el motor, cada módulo de `MODULOS` es un objeto con funciones que `Partida` llama por su nombre: `avisa` las ejecuta todas, `pregunta` se queda con la primera que conteste y `cuenta` las suma. Las jugadas nuevas van en `acciones`. Las decisiones pendientes se apuntan en `J.espera` con `P.pide(j, que)`.
- En la mesa, cada `MESA_*` puede traer `obras`, `oficios`, `monton`, `fase`, `decide`, `narra`, `consejo`, `puntos`, `columnas`, `describe`, `mazos` y otros. `mesa.js` los recorre en `this.extras`. Un oficio con `si: false` no se ilumina, pero se puede abrir.
- Lo que un módulo prohíbe se llama `veda…` (`vedaPoblado`, `vedaBarco`, `vedaCarta`, `vedaPuerto`…) y lo que pasa después de algo, `tras…` (`trasTrazo`, `trasDescubre`, `trasAmarre`…). `pregunta` se queda con lo primero que no sea `undefined`, así que quien no tenga nada que decir no devuelve `false`.
- Cada mapa de «Mar abierto» lleva en `js/ampliaciones.js` sus reglas en corto. `cambia` quita o reescribe las reglas generales que allí no valen, y `gana` dice cómo se gana.
- La hoja de reglas de una partida se adapta a la mezcla: en `reglas` y en `r`, una regla puede ser una función `(c) => texto`. `c('murallas')` dice si se juega con esa ampliación, y `c.mapa`, `c.lago`, `c.refugio` y `c.sinRuta`, cómo es el tablero. Si no devuelve nada, la regla no sale. Al cambiar una regla del motor hay que mirar ahí, en `JUNTAS`, en `FICHA` y los `texto` de cada mesa (cartas), en `lecciones.js` y en la guía. El reparto de caladeros por islas es `REPARTO`, en `js/caminos.js`.
- Para una pareja nueva: la regla en el módulo que toque, el resumen en `combinaciones.js` y un ejemplo en `lecciones.js`. En `JUNTAS`, una frase puede ir como `[frase, ampliación o mapa, …]`: entonces no se enseña si alguno de ellos también está en la mesa.
- El ladrón se pone junto a la ficha del número. Una losa sin ficha en la que pueda entrar necesita su sitio en `SIN_FICHA`, en `js/escena.js`.

## Ejemplos que se juegan
`js/lecciones.js` tiene los 30. Cada uno lleva las ampliaciones (`con`, `esc`), cómo se prepara el tablero, los pasos (`t` texto, `haz` jugada que se espera, `j` si juega otra persona) y el repaso (`fin`). `monta(k)` construye la partida con el motor de verdad. `js/mesa-lecciones.js` pone la tarjeta, marca el control que toca y no deja hacer otra jugada. No tocan la partida guardada.
Se abren desde la guía, desde «Partida nueva» y desde «Reglas de esta partida».

## La guía
1. `node herramientas/ilustra.mjs carpeta nombre…` hace las ilustraciones con el motor gráfico. Las escenas están en `herramientas/escenas-guia.mjs`. Una escena puede partir de un ejemplo ya empezado (`lec`, `hasta`).
2. `python3 herramientas/guia-fotos.py carpeta` las recorta y las deja en `herramientas/guia/ilus/`.
3. Textos: `guia-textos.mjs` (juego básico y orden de las páginas), `guia-ampliaciones.mjs` (ampliaciones, mezclas, ejemplos y equivalencias) y `guia-piezas.mjs` (iconos, listas, `prueba()` para un ejemplo, `ir()` para saltar a otra página, `web()` para un enlace).
4. `node herramientas/guia.mjs` hace el PDF y `recursos/guia/guia.json`, y avisa de las páginas que se pasan de largo. En el JSON, `z` son las zonas que se pulsan: `[x %, y %, ancho %, alto %, 'juega' | 'ir' | 'web', valor, nombre]`.
5. `python3 herramientas/guia-imagenes.py` convierte las páginas en imágenes para el lector.

Lo que son números no se escribe a mano. Los puntos para ganar salen de `metaDe`, los cambios de cada pareja de `ajustes`, la tabla del carro de `CARROS` (`js/carretas.js`) y las páginas del almanaque de `PAGINAS` (`js/variantes.js`).

## El barco mercante
Al cambiar en un puerto (3:1 o 2:1), `mesa.travesia` pide a `js/mercante.js` un viaje: el barco atraca en el puerto, carga, navega hasta la isla de quien cambia y descarga. El 4:1 con el banco no lleva barco. La ruta se busca sobre el agua (`ruta`, una cuadrícula) sin rozar islas ni cartas; `franco` y `holgura` dicen cuánto sitio queda. Tocar la pantalla lo acelera; con movimiento reducido se usa el gesto corto de siempre. Los modelos son el paquete `puerto` (`herramientas/blender/amplia_puerto.py`).
Pruebas: `guiones/mercante-rutas.mjs` (todos los puertos, islas y mapas), `guiones/mercante-vivo.mjs` (un cambio con los botones, en tiempo real) y `guiones/mercante.mjs` (fotos de un viaje).

## Modelos, cartas e iconos
Guiones de Blender 5.3 en `herramientas/blender/`, que se ejecutan desde esa carpeta (z hacia arriba): `isla.py`, `casa.py`, `amplia*.py`, `cartas.py`, `escenas_*.py`, `iconos*.py`. `exporta.py` y `exporta_cartas.py` los pasan a `recursos/`.

## Pruebas
Reglas, sin navegador:
- `node herramientas/pruebas.mjs 200`: juego básico y partidas entre rivales.
- `node herramientas/casos/mar.mjs`, `murallas.mjs`, `caminos.mjs`, `rumbo.mjs`: casos concretos de cada ampliación y de sus mezclas, comparados con el reglamento original.
- `node herramientas/casos/hojas.mjs`: las hojas de reglas de más de 800 mezclas y mapas, comparadas con el tablero que monta el motor.
- `node herramientas/casos/lecciones.mjs`: los 30 ejemplos se juegan como están escritos.
- `node herramientas/casos/previas.mjs carpeta-de-la-version-anterior`: partidas empezadas con otra versión, abiertas y acabadas con esta. Lo que no se pueda seguir se descarta en `valida`, en `js/principal.js`.

En el navegador, con el servidor en marcha: `node herramientas/pagina.mjs herramientas/guiones/NOMBRE.mjs …`
- `partida` 390 844 1 brasa 3 normal foto.png: una partida básica entera con toques reales.
- `amplia` 1280 800 0 brasa 2 murallas,rios "" 80 foto.png: lo mismo con ampliaciones. Sirve también para una partida con un solo vecino: `partida` no conoce las decisiones de «Mesa para dos».
- `favores` 1280 800 0 prefijo: la hoja de fichas de favor antes de tirar, entre las dos tiradas y al construir. `situaciones` 1280 800 0 prefijo: casos raros montados a propósito (el ladrón en la laguna, la cesta llena, una ciudad en ruinas, el mastín sin dueño). `almanaque` 390 844 1: que quepan sus once tarjetas.
- `lecciones` 390 844 1 todos: los ejemplos, a clics. `zonas` 390 844 1: los botones de la guía. `salidas` 390 844 1: repetir, siguiente, jugar así y volver.
- `vivo`, `vivo-amplia`, `vivo-lecciones`: en tiempo real, con animaciones. `vivo-amplia` admite al final un mapa de «Mar abierto».
- `mar-mesa`, `rumbo-mesa`, `cartas-ciudad`: cada botón y cada decisión de esas ampliaciones. `menu-mezclas`: enciende 30 mezclas en el menú y dice qué queda apagado y por qué.
- `guardado`, `contexto`, `fichas`, `lector`, `pantallas`, `contraste`, `reabre`: lo que dice su nombre. Cada guion explica sus argumentos en la primera línea.

`herramientas/marco.mjs` imita la página de Claude: marco aislado y política de contenido estricta.

## Al subir la página
Se sube todo menos `herramientas/`, `package.json` y `recursos/guia/guia.pdf`. La página no admite un PDF entre sus archivos: el PDF se sube aparte, como «asset». Por eso `recursos/guia/guia.json` se sube desde `herramientas/guia-publicada.json`, que es igual salvo el campo `pdf`, con la dirección de ese asset.

## Decisiones
- El nombre es «Cambio Oveja». «CATAN» es una marca registrada y por eso no se usa «CATAN't». Para cambiarlo: `NOMBRE` en `js/paletas.js`, `index.html`, `recursos/iconos/logo.webp` y la guía.
- Las ampliaciones funcionan como las expansiones del juego original. Son propios los nombres, los textos, los dibujos, las piezas y los mapas. La guía dice qué hay detrás de cada una y de cada carta.
- Una partida guardada de «Faros», «Telares», «Obras» o «Nidos» lleva `J.mar.v = 2`. Las anteriores a ese cambio de reglas no se abren.
- «Mar abierto» y «Rumbo incierto» no van juntas: la editorial del juego original también da por imposible esa pareja.
- «Rumbo incierto» trae sus propias reglas para dos personas, así que nunca lleva `dos`: `ajusta` la quita. Quien llame al motor directamente tiene que pasar antes por `ajusta`.
- Con «Mar abierto» y «Camino de la feria» ninguna losa lleva el 2 ni el 12: `sinExtremos`, en `js/carretas.js`, reparte otros números. Pagar 5 reales por una ciudad solo vale con ríos (`murallas.rescatable`). Con «Murallas» y «Lobos en la costa», un guardia despierto le quita el sitio a otro más débil, y quien lo pierde decide adónde va (`aparta`, en `js/asalto.js`).
- Con la cesta de peces llena queda pendiente la decisión `cesta`. Una ciudad que se pierde sin poblados en la reserva se apunta en `ruinas`, en su jugador, hasta que se vuelve a levantar.
- La editorial no publica reglas para tres expansiones a la vez. Aquí se suman los cambios de cada pareja.
- Las fuentes de la compatibilidad están en `herramientas/COMBINACIONES.md` y en la guía.
