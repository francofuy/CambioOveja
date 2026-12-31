# Cambio Oveja: notas del proyecto

Juego de mesa en 3D para el navegador. JavaScript en módulos, WebGL 2 y CSS, sin bibliotecas. La única excepción es PeerJS (`js/ajeno/`, licencia MIT), que solo se carga al jugar con amigos.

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

**Rendimiento** (en `js/escena.js`): `sombras` guarda en una textura las sombras de lo que está quieto y encima dibuja lo que se mece o se mueve. `turnos` decide qué se rehace: con la cámara quieta, sombras y reflejo en una imagen y niebla en la siguiente; si algo cambia, todo en cada una. Para que funcione, quien toque los datos de un `Lote` a mano debe poner `sucio = true` (sube su versión). `seVe` descarta lo que queda fuera de la imagen. En «Automática», `prueba1` (principal.js) le toma el tiempo a la gráfica al arrancar y `regula` ajusta sobre la marcha; `guiones/regula.mjs` lo prueba con aparatos simulados.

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
1. `node herramientas/ilustra.mjs carpeta nombre…` hace las ilustraciones con el motor gráfico, y los guiones `pantallas` y `amigos`, las fotos de la interfaz. Las escenas están en `herramientas/escenas-guia.mjs`. Una escena puede partir de un ejemplo ya empezado (`lec`, `hasta`).
2. `python3 herramientas/guia-fotos.py carpeta` las recorta y las deja en `herramientas/guia/ilus/`.
3. Textos: `guia-textos.mjs` (juego básico y orden de las páginas), `guia-ampliaciones.mjs` (ampliaciones, mezclas, ejemplos y equivalencias) y `guia-piezas.mjs` (iconos, listas, `prueba()` para un ejemplo, `ir()` para saltar a otra página, `web()` para un enlace).
4. `node herramientas/guia.mjs` hace el PDF y `recursos/guia/guia.json`, y avisa de las páginas que se pasan de largo. En el JSON, `z` son las zonas que se pulsan: `[x %, y %, ancho %, alto %, 'juega' | 'ir' | 'web', valor, nombre]`.
5. `python3 herramientas/guia-imagenes.py` convierte las páginas en imágenes para el lector.

Lo que son números no se escribe a mano. Los puntos para ganar salen de `metaDe`, los cambios de cada pareja de `ajustes`, la tabla del carro de `CARROS` (`js/carretas.js`) y las páginas del almanaque de `PAGINAS` (`js/variantes.js`).

## El barco mercante
Al cambiar en un puerto (3:1 o 2:1), `mesa.travesia` pide a `js/mercante.js` un viaje: el barco atraca en el puerto, carga, navega hasta la isla de quien cambia y descarga. El 4:1 con el banco no lleva barco. La ruta se busca sobre el agua (`ruta`, una cuadrícula) sin rozar islas ni cartas; `franco` y `holgura` dicen cuánto sitio queda. Tocar la pantalla lo acelera; con movimiento reducido se usa el gesto corto de siempre. Los modelos son el paquete `puerto` (`herramientas/blender/amplia_puerto.py`).
Pruebas: `guiones/mercante-rutas.mjs` (todos los puertos, islas y mapas), `guiones/mercante-vivo.mjs` (un cambio con los botones, en tiempo real) y `guiones/mercante.mjs` (fotos de un viaje).

## Jugar con amigos
Una pantalla común (tele u ordenador) y un móvil por persona. Los aparatos se conectan entre sí (WebRTC). El servicio público y gratuito de PeerJS solo los presenta: el código de la sala, cuatro letras, es la dirección `cambio-oveja-XXXX`, y el QR lleva a `?sala=XXXX`.
- `js/red.js`: abrir, entrar y saber si alguien sigue ahí (señal cada 4 s; a los 14 s sin nada se da por perdido). `WEB` es la dirección de la página del juego: hay que cambiarla si se muda.
- `js/sala.js`: `Sala` (en la pantalla común) es el árbitro. Prueba cada jugada en una copia y la reparte con su número y una huella del estado. `Mando` (en el móvil) la aplica en su propia `Partida`; si la huella no coincide, pide el estado entero. Por eso el motor no puede usar nada al azar que no salga de `J`.
- `js/mesa-red.js`: lo que cambia en la mesa cuando la partida es compartida, y la pantalla común. `js/amigos.js`: menús, sala de espera y QR. `js/qr.js`: el dibujo del QR.
- `js/mesa-mando.js` y `css/mando.css`: el móvil. Va en horizontal y no enseña el mapa (tampoco lo dibuja, para no gastar batería). Tiene seis vistas (`data-vista`): `espera`, `turno`, `dados`, `construir`, `sitio` y `trato`. En vertical pide girarlo; en Android, al entrar pasa solo a pantalla completa y horizontal.
- Elegir un sitio: el móvil lo describe con palabras, y con una letra si hay hasta veinte; la pantalla común lo marca y se acerca. Va en el mensaje `mira`.
- La pantalla común sigue a quien juega (`data-ver="turno"`). «Ver toda la mesa» enseña las islas de todos (`entera`), y también se puede pedir desde el menú del móvil, con el mensaje `vista`.
- `js/dados.js`: los dados con peso y rebotes. `Puno` son los del móvil (se cogen, se agitan y se lanzan) y `Rueda`, los de la pantalla común. El móvil avisa de la fuerza y el lado con `lanzo`. El resultado lo pone siempre el motor: la tirada se calcula primero y luego se numeran las caras para que quede arriba la que toca.
- La sala se guarda en la pantalla común (`sala`) y el sitio de cada cual en su móvil (`asiento`, `ficha`), para volver tras un corte o una recarga.
- Límites: hace falta internet para entrar; algunas redes móviles o de empresa no dejan conectar dos aparatos; dentro de un artefacto de Claude no se permite, y el menú lo dice; los datos de todas las manos viajan a todos los móviles, aunque no se enseñen.

Pruebas, en `herramientas/red/`. `replica.mjs` no necesita nada. Las demás necesitan el servidor de la página (`node herramientas/servidor.mjs`, puerto 8123):
- `mono.mjs mar,murallas:45 -:45`: alguien pulsa botones al azar en el móvil con esas ampliaciones durante esos segundos (`-` es el juego básico). Avisa si se queda sin salida o si la pantalla común no sabe enseñar una elección.
- `fuera.mjs`: con el servicio público de PeerJS.
- `tele.mjs corto|todo`, `corte.mjs` y `mando.mjs [ampliaciones|-] [844x390] [salida|turno|cartas]`: con un servicio de presentación propio, `npx --yes peer --port 9000 -H 127.0.0.1`.

Las fotos van a la carpeta `DIR`.

## La interfaz de fieltro
`css/estilo.css` coloca y `css/taller.css` viste: fieltro cosido, pespuntes y botones de madera. Las texturas están en `recursos/interfaz/` (diez por paleta) y salen de `herramientas/blender/interfaz.py`, que las dibuja, e `interfaz-corta.py`, que las recorta. Los bordes son `border-image`: si cambia el tamaño de una textura, cambian sus cortes en `taller.css`. Los colores de cada paleta están en `js/paletas.js`; después de tocarlos, `guiones/contraste.mjs`.

## Modelos, cartas e iconos
Guiones de Blender 5.3 en `herramientas/blender/`, que se ejecutan desde esa carpeta (z hacia arriba): `isla.py`, `casa.py`, `amplia*.py`, `cartas.py`, `escenas_*.py`, `iconos*.py`. El ladrón está en `exporta.py` (`ladron_l`), y de ahí sale también su icono. `exporta.py` y `exporta_cartas.py` los pasan a `recursos/`.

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

**Isla viva** (`js/vida.js`, `js/malla.js`). Cinco escenas de adorno sobre el motor: `cosecha` (cada terreno trabaja cuando sale su número), `llegaLadron`/`hurta` (va andando si todo el camino es tierra, si no salta; la carta siempre del revés), `obra` (andamio y martillos al posarse un poblado, una ciudad o una atarazana), `fiesta` (fuegos y casas encendidas; en el móvil, papelillos) y `hora` (la luz según los puntos a la vista de quien va delante; de noche cuando está a un punto). Cada escena corre en un hilo (`corre`/`corta`) y `limpiaVida()` las corta todas al rehacer el tablero o salir. Los lotes con `leve` no obligan a rehacer las sombras en cada imagen. Se apagan en Ajustes (`aj.dia`, `aj.vida`) y con «reducir movimiento». Con `?prueba` la hora no cambia, salvo `?prueba&dia`.
