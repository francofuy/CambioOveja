// Ejemplos para probar: un tablero preparado y unos pasos guiados que se juegan en la mesa de verdad, con las reglas del motor.
// Aquí solo están los tableros y los textos; quien los lleva a la mesa es mesa-lecciones.js, y la prueba es herramientas/casos/lecciones.mjs.
// Un paso con haz es una jugada: la de quien juega o, con j, la de un vecino. Sin haz, es algo que leer. sale dice qué suerte hace falta;
// va, que la mesa lo hace sola (acabar el turno cuando no queda nada por mover); ver, qué losas brillan; pulsa, el control por el que se entra, si no es el de la propia jugada, y boton, el del aviso que la remata.
import { Partida, suma } from './motor.js';
import { mar } from './mar.js';
import { caravanas } from './caminos.js';
import { rumbo } from './rumbo.js';

const hay = (t, f = () => true) => (S) => S.some((x) => x.t === t && f(x)), dados = (n) => (S) => S.some((x) => x.t === 'dados' && suma(x.d) === n), sin7 = (f) => (S, P) => f(S, P) && !dados(7)(S);
const guardia = (v, n, a) => ({ v, n, a, r: -1, s: -1 }), sube = (L, ...x) => { for (const k of x.reverse()) L.push(L.splice(L.indexOf(k), 1)[0]); };   // sube: lo próximo que saldrá de un mazo o de una bolsa
const abre = (J, h) => { const R = J.rumbo; J.hex[h] = R.oculto[h]; delete R.oculto[h]; };
const nave = (id, e, ...carga) => ({ id, e, carga }), muelle = (v) => ({ darsenas: { [v]: [] } });

// Costas lejanas, con la semilla 3: lo comparten tres ejemplos
const NEREA_MAR = { poblados: [40, 22], caminos: [27], barcos: [53] }, BRUNO_MAR = { poblados: [33, 68], caminos: [42, 92] };

export const LECCIONES = {
  turno: {
    n: 'Un turno completo', d: 'Tirar, cambiar con el banco y levantar un poblado.', con: [], s: 77,
    piezas: [{ poblados: [10, 19], caminos: [11, 22], m: [2, 1, 0, 1, 3] }, { poblados: [34, 1], caminos: [43, 0] }, { poblados: [15, 44], caminos: [17, 57] }],
    pasos: [
      { t: 'Empieza tu turno. Tira los dados: cobra quien tenga un edificio junto al número que salga.', haz: { t: 'tirar' }, sale: dados(8) },
      { t: 'Sale un 8 y cobras 1 de trigo. Te falta arcilla y te sobra mineral: abre «Comerciar» y cambia con el banco 3 de mineral por 1 de arcilla.', haz: { t: 'banco', doy: 4, pido: 3, n: 1 }, sin: 'Entrega mineral y pide arcilla, en la pestaña «Con el banco».' },
      { t: 'Pon un camino en el borde marcado. Arrástralo desde tu isla o pulsa su letrero.', haz: { t: 'camino', e: 26 } },
      { t: 'Al final del camino hay un cruce libre, y sus vecinos también lo están. Levanta ahí un poblado.', haz: { t: 'poblado', v: 20 } },
      { t: 'Ya tienes 1 punto más y cobras de otros dos terrenos. Termina el turno.', haz: { t: 'fin' } },
    ],
    fin: ['Primero se tira. Después se comercia y se construye, en el orden que quieras.', 'El banco cambia 4 por 1. Tu poblado está en un puerto, y por eso te ha pedido solo 3.', 'Entre dos edificios quedan siempre dos bordes como mínimo.'],
  },

  // ---------- una ampliación ----------
  mar: {
    n: 'A la isla de enfrente', d: 'Aparta al corsario, bota un barco y funda al otro lado.', con: ['mar'], esc: { mar: 'costas' }, s: 3, tira: true,
    piezas: [{ poblados: [55, 52], caminos: [69, 72], barcos: [74], m: [2, 2, 1, 1, 0] }, { ...NEREA_MAR, m: [0, 0, 1, 0, 2] }, BRUNO_MAR], pon(P, J) { J.corsario = 26; },
    pasos: [
      { t: 'Tu barco va hacia la isla de enfrente. El corsario está al lado y, mientras siga ahí, no puedes poner otro.', ver: [26, 20] },
      { t: 'Tira los dados.', haz: { t: 'tirar' }, sale: dados(7) },
      { t: 'Un 7. Puedes mover al ladrón o al corsario. Pulsa «Mover al corsario» y llévalo junto al barco de Nerea.', haz: { t: 'corsario', h: 13 }, boton: 'Mover al corsario' },
      { t: 'Le has quitado una carta a Nerea y tienes el paso libre. Bota un barco que siga al tuyo: cuesta 1 de madera y 1 de lana.', haz: { t: 'barco', e: 75 } },
      { t: 'El barco ya toca la otra orilla. Funda un poblado.', haz: { t: 'poblado', v: 57 } },
      { t: 'Tu primer poblado en esa isla vale 1 punto, y 2 más por estrenarla. Y está junto a un río de oro: con un 3 elegirás la carta que quieras.', ver: [20] },
    ],
    fin: ['Un barco va por el agua y sale de un edificio tuyo o de otro barco.', 'Con un 7 se mueve al ladrón o al corsario, no a los dos.', 'Junto al corsario no se ponen barcos ni se mueven los que ya están.'],
  },
  faros: {
    n: 'Un muelle a la deriva', d: 'Recoge lo que hay en la orilla de un islote.', con: ['mar'], esc: { mar: 'faros' }, s: 3,
    piezas: [{ poblados: [57, 54], caminos: [72], barcos: [77, 78], m: [2, 2, 2, 0, 0] }, { poblados: [20, 36], caminos: [24, 46], m: [1, 0, 0, 1, 0] }, { poblados: [23, 52], caminos: [29, 90], m: [0, 1, 0, 0, 1] }],
    pasos: [
      { t: 'En la orilla de cada islote hay tres hallazgos, y son de quien ponga antes un barco en ese borde. Tu ruta está a un paso.', ver: [27] },
      { t: 'Bota un barco en el borde marcado.', haz: { t: 'barco', e: 81 } },
      { t: 'Era un cofre: 1 punto más. Sigue por la orilla con otro barco.', haz: { t: 'barco', e: 102 } },
      { t: 'Un muelle de trigo. Se coloca al momento, en la costa y junto a un edificio tuyo. Pulsa el borde marcado.', haz: { t: 'elige', e: 75 } },
      { t: 'Ahora el banco te da 1 carta por 2 de trigo. Abre «Comerciar» y cambia tus 2 de trigo por 1 de mineral.', haz: { t: 'banco', doy: 2, pido: 4, n: 1 }, sin: 'Entrega trigo y pide mineral, en la pestaña «Con el banco».' },
      { t: 'Al empezar no hay ni un puerto en la isla: todos salen de los islotes.', ver: [3, 14, 15, 33, 36] },
    ],
    fin: ['Los hallazgos son puntos, cartas de desarrollo o muelles.', 'Un muelle que no cabe junto a tus edificios se guarda hasta que quepa.', 'En los islotes no se construye.'],
  },
  telares: {
    n: 'Tela en el islote', d: 'Llega a un taller y cobra cuando sale su número.', con: ['mar'], esc: { mar: 'telares' }, s: 3, tira: true,
    piezas: [{ poblados: [22, 67, 9], caminos: [91, 9], barcos: [46], telares: [36], telas: 1, m: [1, 0, 0, 0, 0] }, { poblados: [5, 70, 84], caminos: [5, 112, 115], m: [0, 0, 1, 1, 0] }, { poblados: [25, 80, 3], caminos: [108, 21], barcos: [32, 52], telares: [40], telas: 1, m: [0, 0, 0, 1, 1] }], pon(P, J) { for (const a of J.mar.aldeas) if ([36, 40].includes(a.v)) a.q--; },
    pasos: [
      { t: 'En este islote hay dos talleres, uno con un 6 y otro con un 9. Tu ruta ya llega al del 6, y por eso tienes 1 rollo de tela.', ver: [17] },
      { t: 'Tira los dados.', haz: { t: 'tirar' }, sale: dados(6) },
      { t: 'Un 6: el taller te da otro rollo, y tu pasto, 1 de lana. Con 2 rollos ya ganas 1 punto. Ahora bota un barco hasta el taller del 9.', haz: { t: 'barco', e: 90 } },
      { t: 'Llegar da el primer rollo en el acto. Ese barco ya no se mueve: una ruta que llega a un taller queda cerrada.', ver: [17] },
      { t: 'A cada taller le quedan los rollos que ves a su lado. Cuando solo tres tengan tela, la partida termina.', ver: [14, 17, 19, 22] },
    ],
    fin: ['Cada 2 rollos de tela valen 1 punto.', 'Los talleres tienen 5 rollos. Si no alcanzan para todos, el resto sale de una reserva.', 'Quien comercia con algún taller puede llevar al corsario junto a un barco ajeno y quitarle un rollo.'],
  },
  obras: {
    n: 'La primera piedra', d: 'Elige una gran obra y empieza a levantarla.', con: ['mar'], esc: { mar: 'obras' }, s: 3, tira: true,
    piezas: [{ poblados: [25], ciudades: [77], caminos: [105, 106, 31], m: [4, 2, 0, 1, 0] }, { ciudades: [36, 53], caminos: [45, 70], obra: 'lonja', nivel: 1, m: [0, 1, 0, 0, 1] }, { poblados: [23, 33], caminos: [29, 64], barcos: [], m: [0, 0, 1, 0, 1] }],
    pasos: [
      { t: 'Los banderines marcan sitios especiales. Quien construye junto a este estrecho puede levantar el Acueducto.', ver: [28, 24] },
      { t: 'Tira los dados.', haz: { t: 'tirar' }, sale: dados(6) },
      { t: 'Un 6: tu ciudad cobra 2 de trigo. Tu camino ya llega al estrecho, así que levanta un poblado en el cruce marcado.', haz: { t: 'poblado', v: 66 } },
      { t: 'Cumples lo que pide. Pulsa «Elegir una gran obra» y quédate el Acueducto: elegir es gratis, y será solo tuyo.', haz: { t: 'obra', o: 'acueducto' }, sin: 'Elige el Acueducto.' },
      { t: 'Cada obra tiene 4 niveles que cuestan lo mismo. Paga el primero: 3 de madera, 1 de lana y 1 de trigo.', haz: { t: 'obra' } },
      { t: 'Nerea también va por el nivel 1, con la Lonja. Con 10 puntos gana quien lleve la obra más avanzada, y con un empate no vale.' },
    ],
    fin: ['Quien termina el nivel 4 gana en el acto, tenga los puntos que tenga.', 'Es una obra por persona, y no se cambia. Puedes pagar varios niveles en un turno.', 'Las otras cuatro piden ciudades, un puerto con una ruta larga o un edificio junto al desierto.'],
  },
  nidos: {
    n: 'Al asalto', d: 'Rechaza a la flota, arma tus barcos y ataca tu nido.', con: ['mar'], esc: { mar: 'nidos' }, s: 3, tira: true,
    piezas: [{ poblados: [57, 71], ciudades: [88], caminos: [117, 120], barcos: [75, 74, 52, 51, 29, 30, 3], guerra: [75, 74, 52], cartas: [{ t: 'guardia', r: 0 }], m: [1, 0, 0, 0, 0] }, { poblados: [63, 92, 80], caminos: [126, 108], barcos: [85, 86, 65], guerra: [85], m: [0, 1, 1, 0, 0] }, { poblados: [61, 90, 99], caminos: [123, 136], barcos: [81, 80], guerra: [], m: [0, 0, 0, 1, 1] }], pon(P, J) { J.mar.paso = 9; J.corsario = 21; J.mazo.splice(J.mazo.indexOf('guardia'), 1); },
    pasos: [
      { t: 'Los flotadores de tu color llevan hasta tu nido. Te falta un barco para llegar, y de los que tienes, 3 ya son de guerra.', ver: [0] },
      { t: 'La flota corsaria se mueve en cada tirada, tantos pasos como diga el dado más bajo. Tira los dados.', haz: { t: 'tirar' }, sale: (S) => dados(6)(S) && hay('incursion', (x) => x.j === 0 && x.r === 'gana')(S) },
      { t: 'Ha dado 2 pasos y está junto a tu poblado. Como tienes más barcos de guerra que eso, la rechazas y eliges una carta: toma 1 de lana.', haz: { t: 'elige', m: [0, 1, 0, 0, 0] }, sin: 'Elige 1 de lana.' },
      { t: 'Con 1 de madera y 1 de lana, bota el último barco de tu ruta.', haz: { t: 'barco', e: 2 } },
      { t: 'En este mapa, cada Guardia convierte uno de tus barcos en barco de guerra. Juega la tuya.', haz: { t: 'guardia' } },
      { t: 'Con 4 barcos de guerra, el asalto sale bien si el dado marca 1, 2 o 3. Pulsa «Asaltar tu nido».', haz: { t: 'asalta' }, sale: hay('asalto', (x) => x.r === 'cae' && x.d === 2) },
      { t: 'Ha caído una de las 3 barricadas, y asaltar acaba tu turno. Cuando caigan las tres, el nido será un poblado tuyo.', ver: [0] },
    ],
    fin: ['Sin tu nido no se gana, aunque tengas 10 puntos.', 'Si la flota se para junto a ti y tienes menos barcos de guerra que pasos ha dado, pierdes cartas.', 'Si el dado iguala tus barcos de guerra, pierdes el barco más cercano al nido. Si los supera, los dos más cercanos.'],
  },
  murallas: {
    n: 'Que vienen los lobos', d: 'Despierta a tu guardia antes de que llegue la flota.', con: ['murallas'], s: 77,
    piezas: [{ poblados: [10], ciudades: [19], caminos: [11, 22, 21], tropa: [guardia(18, 2, false)], m: [1, 0, 1, 0, 1, 0, 1, 0] }, { poblados: [44], ciudades: [34], caminos: [43, 57], tropa: [guardia(31, 1, true)] }, { poblados: [1], ciudades: [15], caminos: [17, 0] }], pon(P, J) { J.mur.flota = 6; },
    pasos: [
      { t: 'A la flota le falta un paso para llegar. Los lobos atacan con 1 por cada ciudad de la isla: hay 3.' },
      { t: 'Solo está despierto el guardia de Nerea, que suma 1. El tuyo es de nivel 2 y duerme. Abre «Guardias» y despiértalo por 1 de trigo.', haz: { t: 'activa', v: 18 }, pulsa: 'oficio:tropa', boton: 'Despertar' },
      { t: 'Ahora la defensa suma 3. Termina el turno.', haz: { t: 'fin' } },
      { j: 1, t: 'Nerea tira los dos dados y el de sucesos.', haz: { t: 'tirar' }, sale: sin7(hay('asaltoFlota')) },
      { t: 'Tres contra tres: el empate es de la defensa. Has aportado más que nadie: 1 punto. Los guardias se duermen y la flota vuelve a empezar.' },
    ],
    fin: ['La flota avanza cuando el dado de sucesos saca un lobo, tire quien tire.', 'Si gana la isla, 1 punto para quien más aportó. Si hay empate a guardias, una carta de ciudad para cada cual.', 'Si ganan los lobos, quien menos aportó pierde una ciudad.'],
  },
  mejora: {
    n: 'Una ciudad que mejora', d: 'Sube la Lonja, saca partido al cambio y roba una carta.', con: ['murallas'], s: 77,
    piezas: [{ poblados: [10], ciudades: [19], caminos: [11, 22, 21], niv: [0, 2, 0], m: [0, 1, 0, 0, 0, 2, 3, 0] }, { poblados: [44], ciudades: [34], caminos: [43, 57] }, { poblados: [1], ciudades: [15], caminos: [17, 0] }],
    pasos: [
      { t: 'Tu Lonja está en el nivel 2, y subir al 3 cuesta 3 de paño. Abre «Mejoras» y súbela.', haz: { t: 'mejora', g: 1 }, pulsa: 'oficio:mejoras' },
      { t: 'Desde el nivel 3, el banco te cambia los géneros a 2 por 1. Abre «Comerciar» y entrega 2 de papel por 1 de mineral.', haz: { t: 'banco', doy: 5, pido: 4, n: 1 }, sin: 'Entrega papel y pide mineral, en la pestaña «Con el banco».' },
      { t: 'Con lana y mineral se alista un guardia. Ponlo en el cruce marcado, al final de tu camino.', haz: { t: 'alista', v: 18 } },
      { t: 'Termina el turno.', haz: { t: 'fin' } },
      { j: 1, t: 'Nerea tira. En el dado de sucesos sale la puerta de la Lonja.', haz: { t: 'tirar' }, sale: sin7(hay('puerta', (x) => x.g === 1 && x.L.includes(0))) },
      { t: 'Sale tu puerta y el dado rojo no pasa de 4: robas una carta de ciudad. Con cada nivel te vale un número más.' },
    ],
    fin: ['Papel, paño y moneda los dan las ciudades junto a bosques, pastos y montes.', 'El Taller, la Lonja y el Concejo mejoran por separado. Cada nivel cuesta una carta más que el anterior.', 'La primera persona que llega al nivel 4 levanta un monumento de 2 puntos.'],
  },
  pesca: {
    n: 'Cinco peces, un camino', d: 'Cobra en el caladero, echa las redes y quítate el zueco.', con: ['pesca'], s: 4, tira: true,
    piezas: [{ poblados: [19], ciudades: [9], caminos: [10, 21], m: [1, 1, 0, 0, 0] }, { poblados: [42], ciudades: [34], caminos: [43, 54] }, { poblados: [1, 26], caminos: [0, 31] }], pon(P, J) { const F = J.pesca; F.bolsa.splice(F.bolsa.indexOf(0), 1); F.zueco = 0; sube(F.bolsa, 3, 2); },
    pasos: [
      { t: 'Tu ciudad está junto al caladero del 10. Tira los dados.', haz: { t: 'tirar' }, sale: dados(10) },
      { t: 'Una ciudad saca 2 fichas, y salen 3 peces y 2 peces. Con 5 haces un camino sin gastar cartas. Abre «Redes» y elige el camino.', haz: { t: 'red', k: 5 }, pulsa: 'oficio:redes' },
      { t: 'Ponlo en el borde marcado.', haz: { t: 'camino', e: 12 } },
      { t: 'También llevas el zueco viejo, que te pide 1 punto más para ganar. Nerea va igual que tú: pásaselo. Está en «Redes».', haz: { t: 'zueco', a: 1 }, pulsa: 'oficio:redes' },
    ],
    fin: ['Junto a un caladero, un poblado saca 1 ficha y una ciudad, 2.', 'No hay cambio: si pagas un camino con 6 peces, pierdes el que sobra.', 'El zueco solo se pasa a quien vaya igual o por delante de ti.'],
  },
  rios: {
    n: 'Un puente que paga', d: 'Cruza el río, compra lo que falta y vigila tu bolsa.', con: ['rios'], s: 6,
    piezas: [{ poblados: [19, 10], caminos: [21, 25, 11], plata: 2, m: [2, 1, 0, 3, 0] }, { poblados: [42, 46], caminos: [54, 60], plata: 3 }, { poblados: [1, 26], caminos: [0, 31], plata: 1 }],
    pasos: [
      { t: 'Tu camino llega a la orilla de un río. Los caminos no cruzan el agua: hace falta un puente.', ver: [9, 10] },
      { t: 'Pon un puente. Cuesta 1 de madera y 2 de arcilla.', haz: { t: 'puente', e: 41 } },
      { t: 'El puente da 3 reales. Con 5 eres quien más tiene: 1 punto. Te falta trigo para un poblado: abre «Reales» y compra 1 por 2 reales.', haz: { t: 'compra', r: 2 }, pulsa: 'oficio:reales' },
      { t: 'Levanta el poblado al otro lado del puente.', haz: { t: 'poblado', v: 31 } },
      { t: 'Al comprar te habías quedado con 3 reales, como Nerea, y el punto no era de nadie. La orilla te da 1 más y vuelve a ser tuyo.' },
      { t: 'Bruno tiene menos reales que nadie, y por eso pierde 2 puntos.' },
    ],
    fin: ['En la orilla, un camino o un poblado dan 1 real. Un puente da 3.', 'Quien más reales tiene gana 1 punto, si nadie le iguala. Quien menos tiene pierde 2.', 'Comprar con reales es rápido, pero te puede costar puntos.'],
  },
  caravanas: {
    n: 'Que pase por tu puerta', d: 'Construye, puja por la mula y deja tu ciudad entre dos.', con: ['caravanas'], s: 8,
    piezas: [{ poblados: [20, 1], caminos: [28, 20], m: [0, 2, 2, 0, 3] }, { poblados: [43, 16], caminos: [58, 17], m: [1, 0, 1, 0, 0] }, { poblados: [38, 5], caminos: [52, 5], m: [0, 0, 0, 1, 0] }], pon(P, J) { caravanas.pone(P, 24, []); J.sal.obra = false; },
    pasos: [
      { t: 'De la salina salen tres recuas de mulas. La primera mula de una de ellas ha llegado junto a tu poblado.', ver: [9] },
      { t: 'Convierte ese poblado en ciudad: 2 de trigo y 3 de mineral.', haz: { t: 'ciudad', v: 20 } },
      { t: 'En este turno se ha levantado un edificio, así que al acabar sale otra mula. Termina el turno.', haz: { t: 'fin' } },
      { t: 'Cada cual puja una vez, con lana o con trigo. Elige el borde marcado, el que sigue la recua desde tu ciudad, y pon tus 2 de lana.', haz: { t: 'elige', e: 26, m: [0, 2, 0, 0, 0] }, sin: 'Pon las 2 de lana: con menos, Nerea te puede ganar.' },
      { j: 1, t: 'Nerea puja 1 carta por otro borde. Bruno no tiene lana ni trigo, y no puede pujar.', haz: { t: 'elige', e: 22, m: [0, 0, 1, 0, 0] } },
      { t: 'Tu puja es la mayor y la mula va donde querías. Tu ciudad queda entre dos mulas: 1 punto más.' },
    ],
    fin: ['Las cartas de la puja se gastan, ganes o no.', 'Un edificio entre dos mulas vale 1 punto más.', 'Un camino con una mula encima cuenta doble para la Gran Ruta.'],
  },
  asalto: {
    n: 'Dos mastines y un lobo', d: 'Consigue otro mastín y rodea al lobo.', con: ['asalto'], s: 480,
    piezas: [{ poblados: [7], ciudades: [23], caminos: [28, 23], mastines: [26], presos: 1, m: [0, 1, 1, 0, 1] }, { poblados: [42], ciudades: [34], caminos: [43, 54] }, { poblados: [26], ciudades: [15], caminos: [17, 31] }], pon(P, J) { J.asalto.lobos[6] = 1; J.asalto.quedan--; sube(J.mazo, 'adiestra'); },
    pasos: [
      { t: 'Un lobo ronda el pasto del 10, junto a tu ciudad. Para echarlo hacen falta más mastines que lobos alrededor de la losa, y solo tienes uno.', ver: [6] },
      { t: 'Compra una carta. En esta ampliación se juegan en el momento.', haz: { t: 'comprar' } },
      { t: 'Te da un mastín nuevo, que sale siempre del fortín. Colócalo en el borde marcado.', haz: { t: 'elige', e: 12 } },
      { t: 'Los mastines corren cuando acabas de construir. Termina el turno.', haz: { t: 'fin' } },
      { t: 'Elige al mastín del fortín y llévalo al otro lado del pasto. Puede correr hasta 3 bordes.', haz: { t: 'corre', de: 12, e: 29 } },
      { t: 'Con dos mastines junto a la losa ya basta. Termina el turno y empezará la pelea.', haz: { t: 'fin' }, sale: hay('batalla', (x) => x.h === 6 && !x.bajas.length) },
      { t: 'El lobo cae preso. Ya tenías otro, y cada 2 presos valen 1 punto.' },
    ],
    fin: ['Cada poblado y cada ciudad nuevos traen 3 lobos a la costa.', 'Una losa con 3 lobos no da nada, y a su alrededor no se construye.', 'Si varias personas rodean al mismo lobo, los presos se reparten.'],
  },
  carretas: {
    n: 'Una entrega en la feria', d: 'Lleva el queso, paga un peaje y vuelve a cargar.', con: ['carretas'], s: 5,
    piezas: [{ poblados: [7], ciudades: [31], caminos: [43, 58, 6], carro: { v: 33, nv: 1, carga: 'queso', hechas: 0 }, plata: 2, m: [1, 0, 0, 0, 0] }, { poblados: [42], ciudades: [23], caminos: [44, 42, 54], carro: { v: 42, nv: 1, carga: 'sal', hechas: 0 }, plata: 4 }, { poblados: [45], ciudades: [14], caminos: [20, 61], carro: { v: 45, nv: 1, carga: 'tinte', hechas: 0 }, plata: 5 }], pon(P, J) { sube(J.carretas.pilas.feria, 'tinte'); },
    pasos: [
      { t: 'Tu carro va cargado de queso, y el queso se entrega en la feria. Está a tres bordes.', ver: [18] },
      { t: 'El carro se mueve cuando acabas de construir y da 4 pasos. Pulsa el botón grande.', haz: { t: 'fin' } },
      { t: 'El primer borde es un camino de Nerea: gastas 1 paso y le pagas 1 real. Lleva el carro al cruce marcado.', haz: { t: 'rueda', v: 34 } },
      { t: 'El segundo camino es tuyo: 1 paso, sin pagar.', haz: { t: 'rueda', v: 43 } },
      { t: 'De aquí a la feria no hay camino, y eso cuesta 2 pasos.', haz: { t: 'rueda', v: 56 } },
      { t: 'Entregado: 1 punto y 1 real. A la vuelta te cargan tintes, que van al batán.', ver: [7] },
    ],
    fin: ['El queso y las mantas van a la feria, la sal a la quesería y los tintes al batán.', 'Por un camino ajeno se paga 1 real. Sin camino, cada borde cuesta 2 pasos.', 'Al mejorar el carro das más pasos y cobras más por entrega.'],
  },
  rumbo: {
    n: 'Tierra a la vista', d: 'Un barco explora, y el otro lleva a una familia.', con: ['rumbo'], esc: { rumbo: '' }, s: 5,
    piezas: [{ poblados: [82], ciudades: [66], ...muelle(66), caminos: [112], naves: [nave(0, 88), nave(1, 87, 'familia')], plata: 1, m: [1, 0, 1, 0, 0] }, { poblados: [71], ciudades: [55], ...muelle(55), caminos: [96], naves: [nave(0, 73, 'familia')], plata: 2 }, { poblados: [84], ciudades: [52], ...muelle(52), caminos: [115], naves: [nave(0, 67, 'familia')], plata: 2 }],
    pasos: [
      { t: 'Tienes dos barcos junto a tu atarazana. Uno va vacío y puede explorar. El otro lleva una familia.' },
      { t: 'Los barcos se mueven cuando acabas de construir. Pulsa «Zarpar».', haz: { t: 'fin' } },
      { t: 'Empieza por el barco vacío y llévalo hasta la niebla. Cada barco da 4 pasos por turno.', haz: { t: 'boga', n: 0, e: 63 } },
      { t: 'Había un cerro: te llevas 1 de arcilla, y ese barco ya no se mueve más en este turno. Acerca el otro a la tierra nueva.', haz: { t: 'boga', n: 1, e: 85 } },
      { t: 'Funda un poblado. No hay que pagar nada: la familia se pagó al embarcar.', haz: { t: 'funda', n: 1, v: 47 }, boton: 'Fundar' },
      { t: '1 punto más. El barco se queda allí, así que para la próxima familia tendrás que botar otro.', ver: [14] },
    ],
    fin: ['Los barcos viajan. No forman una ruta, como en «Mar abierto».', 'Tocar lo desconocido da 1 carta de esa tierra, o 2 reales si no es tierra, y acaba el viaje.', 'Solo las familias fundan en tierras nuevas.'],
  },
  calas: {
    n: 'Una cala limpia', d: 'Desembarca con dos tripulaciones y cumple un encargo.', con: ['rumbo'], esc: { rumbo: 'calas' }, s: 4,
    piezas: [{ poblados: [79], ciudades: [66], ...muelle(66), caminos: [108], naves: [nave(0, 114, 'tripulacion', 'tripulacion')], plata: 1, m: [0, 0, 1, 1, 0] }, { poblados: [95], ciudades: [63], ...muelle(63), caminos: [148], naves: [nave(0, 84, 'familia')], plata: 2 }, { poblados: [92], ciudades: [60], ...muelle(60), caminos: [127], naves: [nave(0, 79)], plata: 2 }], pon(P, J) { abre(J, 24); J.rumbo.calas[24].gente = [1]; },
    pasos: [
      { t: 'Esta cala es de contrabandistas. Cae cuando reúne 3 tripulaciones, sean de quien sean, y Nerea ya ha dejado una.', ver: [24] },
      { t: 'Tu barco lleva dos. Pulsa «Zarpar».', haz: { t: 'fin' } },
      { t: 'Acerca el barco a la cala.', haz: { t: 'boga', n: 0, e: 89 } },
      { t: 'Desembarca y deja a las dos en la cala.', haz: { t: 'desembarca', n: 0, h: 24, k: 2 }, boton: 'Desembarcar' },
      { t: 'Ya son 3 y la cala ha caído. Se cobra cuando dejas de mover barcos: termina el turno.', haz: { t: 'fin' }, sale: hay('capitan', (x) => x.j === 0 && x.tiros.length === 1 && x.tiros[0][0].d === 4 && x.tiros[0][1].d === 3) },
      { t: 'Cobráis 2 reales y avanzáis un paso cada cual. Luego tiráis un dado y le sumáis vuestras tripulaciones: 6 contra 4, así que tú avanzas otro paso. Entre los pasos y el gallardete ganas 2 puntos.', ver: [24] },
    ],
    fin: ['La cala es ahora un filón: cuando sale su número, paga 2 reales por cada edificio de alrededor.', 'Cada encargo tiene su camino de pasos, y quien va por delante lleva el gallardete, que vale 1 punto.', 'Quien avanza el segundo paso devuelve una de sus tripulaciones. Las demás esperan en la cala a que un barco las recoja.'],
  },

  // ---------- mezclas ----------
  'mar+murallas': {
    n: 'Un guardia en el agua', d: 'Un guardia también cierra el paso en el mar.', con: ['mar', 'murallas'], esc: { mar: 'costas' }, s: 3,
    piezas: [{ poblados: [52], ciudades: [55], caminos: [69, 72], barcos: [74], tropa: [guardia(56, 1, true)], m: [1, 1, 0, 0, 0, 0, 1, 0] }, { poblados: [22], ciudades: [40], caminos: [27], barcos: [53], m: [0, 0, 1, 0, 2, 0, 0, 0] }, { poblados: [68], ciudades: [33], caminos: [42, 92] }], pon(P, J) { J.corsario = 26; J.mur.ataques = 1; J.mur.flota = 2; },
    pasos: [
      { t: 'A este cruce solo llega tu barco, y aun así hay un guardia tuyo. Con mar, lo que vale para los caminos vale para los barcos.', ver: [26] },
      { t: 'El corsario te corta el paso. Tu guardia está despierto y a su lado. Abre «Guardias» y haz que lo eche.', haz: { t: 'ahuyenta', v: 56 }, pulsa: 'oficio:tropa', boton: 'Echar' },
      { t: 'Pulsa «Mover al corsario» y llévalo junto al barco de Nerea.', haz: { t: 'corsario', h: 13 }, boton: 'Mover al corsario' },
      { t: 'Le quitas una carta y tienes el paso libre. Bota otro barco.', haz: { t: 'barco', e: 75 } },
      { t: 'El guardia se ha dormido con el esfuerzo. Despertarlo cuesta 1 de trigo, como siempre.' },
    ],
    fin: ['Se juega a 2 puntos más que el mapa.', 'La flota cuenta las ciudades de todas las islas: cuantas más haya, más fuerte ataca.', 'El corsario, como el ladrón, no se mueve hasta el primer asalto.'],
  },
  'mar+pesca': {
    n: 'Peces que pagan barcos', d: 'Espanta al corsario y bota un barco sin gastar cartas.', con: ['mar', 'pesca'], esc: { mar: 'costas' }, s: 3,
    piezas: [{ poblados: [55, 52], caminos: [69, 72], barcos: [74], peces: [2, 2, 3], m: [1, 1, 1, 1, 0] }, NEREA_MAR, BRUNO_MAR], pon(P, J) { J.corsario = 26; for (const x of [2, 2, 3]) J.pesca.bolsa.splice(J.pesca.bolsa.indexOf(x), 1); },
    pasos: [
      { t: 'El corsario no te deja seguir. Con 2 peces lo sacas del mar: abre «Redes» y elige «El corsario».', haz: { t: 'red', k: 2, mar: true }, pulsa: 'oficio:redes' },
      { t: 'Te quedan 5 peces. Dan para un camino y, como en este mapa hay mar, también para un barco.', haz: { t: 'red', k: 5 }, pulsa: 'oficio:redes' },
      { t: 'Pulsa «Poner un barco» y llévalo hacia la isla.', haz: { t: 'barco', e: 75 }, boton: 'Poner un barco' },
      { t: 'Has llegado sin gastar una carta. Funda un poblado.', haz: { t: 'poblado', v: 57 } },
      { t: '3 puntos: 1 por el poblado y 2 por estrenar la isla.', ver: [20] },
    ],
    fin: ['2 peces echan al ladrón o al corsario, el que prefieras.', '5 peces pagan un camino o un barco.', 'Hay caladeros en la isla grande y, según el mapa, una laguna.'],
  },
  'mar+rios': {
    n: 'Un barco en la orilla', d: 'Donde el río llega al mar, los barcos también cobran.', con: ['mar', 'rios'], esc: { mar: 'costas' }, s: 3,
    piezas: [{ poblados: [55, 52], caminos: [69, 73], plata: 3, m: [1, 2, 0, 0, 0] }, { ...NEREA_MAR, plata: 6 }, { ...BRUNO_MAR, plata: 1 }], pon(P, J) { J.corsario = 33; },
    pasos: [
      { t: 'Tu poblado está donde un río llega al mar. En la orilla cobran los caminos y los poblados y, si se juega con mar, también los barcos.', ver: [25] },
      { t: 'Bota un barco en el borde marcado. Cuesta 1 de madera y 1 de lana.', haz: { t: 'barco', e: 74 } },
      { t: 'El río te da 1 real. Te falta madera para el siguiente barco: abre «Reales» y compra 1 por 2 reales.', haz: { t: 'compra', r: 0 }, pulsa: 'oficio:reales' },
      { t: 'Bota otro barco hacia la isla de enfrente.', haz: { t: 'barco', e: 75 } },
      { t: 'Este va mar adentro y no cobra. Ya tocas la otra isla: con las cartas de un poblado, puedes fundar en ella.', ver: [20] },
    ],
    fin: ['Cada barco en la orilla de un río da 1 real. Si luego lo mueves, lo devuelves.', 'Un barco no ocupa el sitio de un puente.', 'Los reales pagan cartas de recurso, 2 por cada una, y con ellas también se hacen barcos.'],
  },
  'mar+caravanas': {
    n: 'Mulas junto al agua', d: 'Funda en otra isla y lleva la recua por la costa.', con: ['mar', 'caravanas'], esc: { mar: 'costas' }, s: 3,
    piezas: [{ poblados: [55, 52], caminos: [69, 72], barcos: [74, 75], m: [1, 3, 1, 1, 0] }, { ...NEREA_MAR, m: [0, 0, 1, 0, 0] }, BRUNO_MAR], pon(P, J) { caravanas.pone(P, 71, []); caravanas.pone(P, 72, []); J.sal.obra = false; },
    pasos: [
      { t: 'Una recua de mulas ha llegado a tu poblado de la costa. Si se juega con mar, puede seguir por el borde del agua.', ver: [25] },
      { t: 'Tus barcos tocan la otra isla. Funda ahí un poblado.', haz: { t: 'poblado', v: 57 } },
      { t: '3 puntos: 1 por el poblado y 2 por estrenar la isla. Además pone en marcha a las mulas, aunque estén en la otra orilla. Termina el turno.', haz: { t: 'fin' } },
      { t: 'Puja por el borde donde tienes el barco y pon tus 2 de lana.', haz: { t: 'elige', e: 74, m: [0, 2, 0, 0, 0] }, sin: 'Pon las 2 de lana: con menos, Nerea te puede ganar.' },
      { j: 1, t: 'Nerea puja 1 de trigo por otro borde.', haz: { t: 'elige', e: 66, m: [0, 0, 1, 0, 0] } },
      { t: 'La mula va junto a tu barco. Tu poblado queda entre dos mulas: 1 punto más.' },
      { t: 'Un barco con mula cuenta doble. Con eso tu ruta llega a 5, y la Gran Ruta te da otros 2 puntos.' },
    ],
    fin: ['Las mulas van por los bordes de tierra y también por la costa.', 'Un camino o un barco con una mula al lado cuentan doble para la Gran Ruta.', 'Se juega a 2 puntos más que el mapa.'],
  },
  'mar+asalto': {
    n: 'Una isla sin lobos', d: 'Los lobos no salen de la isla grande. Los barcos, sí.', con: ['mar', 'asalto'], esc: { mar: 'costas' }, s: 3,
    piezas: [{ poblados: [55], ciudades: [52], caminos: [69, 72], barcos: [74], mastines: [46], m: [2, 2, 1, 1, 0] }, { poblados: [22], ciudades: [40], caminos: [27], barcos: [53] }, { poblados: [68], ciudades: [33], caminos: [42, 92] }], pon(P, J) { J.asalto.lobos[25] = 3; J.asalto.quedan -= 3; },
    pasos: [
      { t: 'Tres lobos han tomado el pasto del 5. Ya no da nada, y a su alrededor no se ponen caminos ni poblados.', ver: [25] },
      { t: 'Los barcos sí: el tuyo sale por la orilla de esa misma losa. Bota otro hacia la isla de enfrente.', haz: { t: 'barco', e: 75 } },
      { t: 'Funda un poblado al otro lado.', haz: { t: 'poblado', v: 57 }, sale: hay('desembarco', (x) => x.L.every((l) => l.ok && !l.toma)) },
      { t: '3 puntos: 1 por el poblado y 2 por estrenar la isla. Trae 3 lobos, como siempre, pero van a la isla grande, nunca a las demás.' },
    ],
    fin: ['Los lobos llegan solo a la isla de salida, y los mastines se quedan en ella.', 'No hay ladrón ni corsario: con un 7 robas una carta a quien quieras.', 'Fundar en otra isla trae los mismos 3 lobos, así que no descuides la grande.'],
  },
  'mar+carretas': {
    n: 'El carro cruza el mar', d: 'Con barcos, el agua cuesta lo mismo que un camino.', con: ['mar', 'carretas'], esc: { mar: 'costas' }, s: 4,
    piezas: [{ poblados: [57], ciudades: [53], caminos: [71, 72], barcos: [75, 96, 95], carro: { v: 57, nv: 2, carga: 'sal', hechas: 1 }, plata: 1, m: [0, 1, 0, 1, 0] }, { poblados: [33], ciudades: [39], caminos: [42, 50], carro: { v: 33, nv: 1, carga: 'queso', hechas: 1 }, plata: 3 }, { poblados: [66], ciudades: [35], caminos: [89, 44], carro: { v: 66, nv: 1, carga: 'tinte', hechas: 0 }, plata: 4 }],
    pasos: [
      { t: 'Tu carro está en la isla pequeña con sal para la quesería, que queda en la grande.', ver: [30] },
      { t: 'Pulsa el botón grande para ponerlo en marcha. Es de nivel 2 y da 5 pasos.', haz: { t: 'fin' } },
      { t: 'Donde tienes un barco, cruzar cuesta 1 paso, como por un camino tuyo.', haz: { t: 'rueda', v: 56 } },
      { t: 'Sigue por la orilla. Aquí también hay un barco.', haz: { t: 'rueda', v: 71 } },
      { t: 'Uno más.', haz: { t: 'rueda', v: 70 } },
      { t: 'Para entrar en la quesería no hay camino: 2 pasos.', haz: { t: 'rueda', v: 98 } },
      { t: 'Entregada: 1 punto y 2 reales. Sin tus barcos, solo cruzar el agua te habría costado 6 pasos.' },
    ],
    fin: ['En el agua, 1 paso donde haya un barco y 2 donde no.', 'Por el barco de otra persona también se paga peaje.', 'No hay ladrón ni corsario, y se juega a 3 puntos más que el mapa.'],
  },
  'murallas+rios': {
    n: 'Cinco reales por una ciudad', d: 'Los lobos ganan, pero tu bolsa puede salvarte.', con: ['murallas', 'rios'], s: 6,
    piezas: [{ poblados: [10], ciudades: [19], caminos: [21, 25, 11], plata: 7, m: [1, 0, 0, 1, 0, 0, 1, 0] }, { poblados: [42], ciudades: [34], caminos: [54, 58], tropa: [guardia(43, 1, true)], plata: 2 }, { poblados: [1], ciudades: [26], caminos: [0, 31], plata: 1 }], pon(P, J) { J.mur.flota = 6; },
    pasos: [
      { t: 'La flota está a un paso. Hay 3 ciudades y un solo guardia despierto, el de Nerea. Esta vez van a ganar los lobos.' },
      { t: 'No te llega para alistar a nadie. Termina el turno.', haz: { t: 'fin' } },
      { j: 1, t: 'Nerea tira, y sale un lobo.', haz: { t: 'tirar' }, sale: sin7(hay('asaltoFlota')) },
      { t: 'Bruno y tú sois quienes menos habéis aportado, y cada cual pierde una ciudad. Con los ríos hay otra salida: paga 5 reales y salva la tuya.', haz: { t: 'elige', paga: true }, boton: 'Pagar' },
      { t: 'Tu ciudad sigue en pie, y la de Bruno queda en poblado. Te quedan 2 reales, como a Nerea: nadie se lleva el punto de quien más tiene.' },
    ],
    fin: ['5 reales salvan una ciudad del asalto.', 'Los guardias pasan por los puentes, igual que por los caminos.', 'Los reales compran recursos, nunca géneros.'],
  },
  'murallas+pesca': {
    n: 'Siete peces y una campana', d: 'Los peces traen cartas de ciudad.', con: ['murallas', 'pesca'], s: 4,
    piezas: [{ poblados: [19], ciudades: [9], caminos: [10, 21], peces: [3, 3, 1], tropa: [guardia(18, 2, false), guardia(6, 1, false)], m: [1, 0, 0, 0, 1, 0, 0, 0] }, { poblados: [42], ciudades: [34], caminos: [43, 54] }, { poblados: [26], ciudades: [1], caminos: [0, 31] }], pon(P, J) { for (const x of [3, 3, 1]) J.pesca.bolsa.splice(J.pesca.bolsa.indexOf(x), 1); sube(J.mur.mazos[2], 'campana'); J.mur.flota = 5; },
    pasos: [
      { t: 'Con «Murallas» no hay cartas de desarrollo, y por 7 peces te llevas una carta de ciudad. Abre «Redes» y elige el mazo del Concejo.', haz: { t: 'red', k: 7, g: 2 }, pulsa: 'oficio:redes', sin: 'Elige el mazo del Concejo.' },
      { t: 'Una campana: despierta a todos tus guardias sin gastar trigo. Púlsala en tu mano y juégala.', haz: { t: 'acta', c: 'campana' } },
      { t: 'Tus dos guardias suman 3, lo mismo que atacarán los lobos: 1 por cada ciudad. A la flota le faltan dos pasos y la isla ya aguanta.' },
    ],
    fin: ['7 peces, una carta de ciudad del mazo que elijas.', '3 peces roban un recurso o un género. 4 peces solo traen recursos.', 'Se juega a 13 puntos, como «Murallas».'],
  },
  'murallas+caravanas': {
    n: 'Tres contra dos', d: 'Se puja con madera y arcilla, y las pujas se suman.', con: ['murallas', 'caravanas'], s: 8,
    piezas: [{ poblados: [1], ciudades: [20], caminos: [28, 20], m: [2, 0, 0, 1, 0, 0, 0, 0] }, { poblados: [16], ciudades: [43], caminos: [58, 17], m: [1, 0, 1, 0, 0, 0, 0, 0] }, { poblados: [5], ciudades: [38], caminos: [52, 5], m: [0, 0, 0, 1, 0, 0, 0, 0] }], pon(P, J) { caravanas.pone(P, 24, []); J.sal.obra = true; J.turno = 1; },
    pasos: [
      { t: 'Es el turno de Nerea, que acaba de levantar un edificio. Al terminar sale otra mula, y pujáis los tres.', ver: [9] },
      { j: 1, t: 'Nerea termina su turno.', haz: { t: 'fin' } },
      { j: 1, t: 'Con «Murallas», la lana y el trigo son para los guardias, y se puja con madera y arcilla. Nerea pone 1 de madera por este borde.', haz: { t: 'elige', e: 22, m: [1, 0, 0, 0, 0, 0, 0, 0] } },
      { j: 2, t: 'Bruno pone 1 de arcilla por el mismo sitio. Las dos pujas se suman: son 2.', haz: { t: 'elige', e: 22, m: [0, 0, 0, 1, 0, 0, 0, 0] } },
      { t: 'Tú quieres la mula junto a tu ciudad, y con 2 solo empatarías. Elige el borde marcado y pon las 3 cartas.', haz: { t: 'elige', e: 26, m: [2, 0, 0, 1, 0, 0, 0, 0] }, sin: 'Pon 2 de madera y 1 de arcilla.' },
      { t: 'Tres contra dos: la mula es tuya. La ciudad queda entre dos mulas y vale 1 punto más.' },
    ],
    fin: ['Gana el borde que más cartas junta entre todas las pujas.', 'Si empatan dos bordes, decide la persona que más haya puesto. Si aún empatan, quien tiene el turno.', 'Se juega a 15 puntos.'],
  },
  'murallas+asalto': {
    n: 'Un guardia que vale por dos', d: 'Los guardias hacen de mastines y pelean con su nivel.', con: ['murallas', 'asalto'], s: 480,
    piezas: [{ poblados: [7], ciudades: [23], caminos: [28, 23], tropa: [guardia(12, 2, false)], presos: 2, m: [0, 0, 1, 0, 0, 0, 0, 0] }, { poblados: [42], ciudades: [34], caminos: [43, 54] }, { poblados: [26], ciudades: [15], caminos: [17, 31] }], pon(P, J) { for (const p of J.jug) p.mastines = p.tropa.map((g) => g.v); J.asalto.lobos[6] = 1; J.asalto.quedan--; },
    pasos: [
      { t: 'Con esta mezcla no hay flota ni mastines: los guardias van por los bordes a echar a los lobos. Uno ronda tu pasto del 10.', ver: [6] },
      { t: 'Tu guardia es de nivel 2 y vale por dos, pero dormido no pelea. Abre «Guardias» y despiértalo por 1 de trigo.', haz: { t: 'activa', v: 12 }, pulsa: 'oficio:tropa', boton: 'Despertar' },
      { t: 'Los guardias se mueven cuando acabas de construir. Termina el turno.', haz: { t: 'fin' } },
      { t: 'Llévalo junto al lobo. Hasta 3 bordes va al trote. Con 4 o 5 llega más lejos, pero se duerme.', haz: { t: 'corre', de: 12, e: 29 } },
      { t: 'Está solo, y aun así son dos contra uno. Como no queda nadie por mover, tu turno acaba y empieza la pelea.', va: true, haz: { t: 'fin' }, sale: hay('batalla', (x) => x.h === 6 && !x.bajas.length) },
      { t: 'El lobo cae preso. Ya tenías dos y, con «Murallas», cada 3 presos valen 1 punto.' },
    ],
    fin: ['Los guardias se alistan junto al fortín y pelean con su nivel, si están despiertos.', 'No hay flota: cada lobo del dado de sucesos y cada mejora de ciudad traen 1 lobo a la costa.', 'Una muralla no protege de los lobos, pero una ciudad con monumento no se pierde.'],
  },
  'murallas+carretas': {
    n: 'Lobo fuera del camino', d: 'Un guardia despierto le abre paso a tu carro.', con: ['murallas', 'carretas'], s: 5,
    piezas: [{ poblados: [7], ciudades: [31], caminos: [43, 58, 6], tropa: [guardia(43, 1, true)], carro: { v: 34, nv: 1, carga: 'queso', hechas: 0 }, plata: 2, m: [0, 0, 1, 0, 0, 0, 0, 0] }, { poblados: [42], ciudades: [23], caminos: [44, 42, 54], carro: { v: 42, nv: 1, carga: 'sal', hechas: 0 }, plata: 4, m: [0, 1, 0, 0, 0, 0, 0, 0] }, { poblados: [45], ciudades: [14], caminos: [20, 61], carro: { v: 45, nv: 1, carga: 'tinte', hechas: 0 }, plata: 5 }], pon(P, J) { J.carretas.lobos = [58, 38, 25]; sube(J.carretas.pilas.feria, 'tinte'); },
    pasos: [
      { t: 'Tu carro lleva queso a la feria, pero hay un lobo en tu camino. Pasar cuesta 2 pasos más, y con 4 no llegas.', ver: [18] },
      { t: 'Tienes un guardia despierto a su lado. Abre «Guardias» y haz que lo eche.', haz: { t: 'ahuyenta', v: 43 }, pulsa: 'oficio:tropa', boton: 'Echar' },
      { t: 'Tú decides adónde va. Llévalo a un camino de Nerea y, además, le quitas una carta.', haz: { t: 'elige', de: 58, a: 42 } },
      { t: 'Camino libre. Pulsa el botón grande y pon el carro en marcha.', haz: { t: 'fin' } },
      { t: 'Por tu camino, 1 paso.', haz: { t: 'rueda', v: 43 } },
      { t: 'Y 2 más para entrar en la feria.', haz: { t: 'rueda', v: 56 } },
      { t: 'Entregado: 1 punto y 1 real. El guardia se ha dormido, y para volver a contar con él hace falta 1 de trigo.' },
    ],
    fin: ['Un guardia despierto echa a los lobos de los caminos de al lado, y luego se duerme.', 'No hay ladrón ni Gran Ruta.', 'Se juega a 15 puntos.'],
  },
  'rumbo+murallas': {
    n: 'Mientras el barco viaja', d: 'Explora sin dejar sola la isla de salida.', con: ['rumbo', 'murallas'], esc: { rumbo: '' }, s: 5,
    piezas: [{ poblados: [], ciudades: [66, 82], ...muelle(66), caminos: [112], naves: [nave(0, 88)], tropa: [guardia(83, 2, false)], plata: 1, m: [1, 0, 1, 0, 0, 0, 0, 0] }, { poblados: [], ciudades: [55, 71], ...muelle(55), caminos: [96], naves: [nave(0, 73, 'familia')], tropa: [guardia(72, 1, true)], plata: 2 }, { poblados: [], ciudades: [52, 84], ...muelle(52), caminos: [115], naves: [nave(0, 70, 'familia')], plata: 2 }], pon(P, J) { J.mur.flota = 6; },
    pasos: [
      { t: 'A la flota de los lobos le falta un paso. Ataca con 1 por cada ciudad, y las atarazanas no cuentan: son 3, no 6.' },
      { t: 'Solo está despierto el guardia de Nerea. Abre «Guardias» y despierta al tuyo, que es de nivel 2.', haz: { t: 'activa', v: 83 }, pulsa: 'oficio:tropa', boton: 'Despertar' },
      { t: 'La defensa ya suma 3. Los guardias no embarcan: se quedan cuidando la isla. Pulsa «Zarpar».', haz: { t: 'fin' } },
      { t: 'Lleva el barco hasta la niebla.', haz: { t: 'boga', n: 0, e: 63 } },
      { t: 'Has descubierto un cerro y te llevas 1 de arcilla. No queda ningún barco por mover, y tu turno acaba solo.', va: true, haz: { t: 'fin' } },
      { j: 1, t: 'Nerea tira, y en el dado de sucesos sale un lobo.', haz: { t: 'tirar' }, sale: sin7(hay('asaltoFlota')) },
      { t: 'Tres contra tres: la isla aguanta. Quien más ha aportado has sido tú, y ganas 1 punto.' },
    ],
    fin: ['Las atarazanas no cuentan para los lobos, y tampoco dan géneros.', 'Un guardia no se pone junto a lo que está por descubrir.', 'Hacen falta 5 puntos más que en «Rumbo incierto».'],
  },
  'rumbo+pesca': {
    n: 'Pasar sin pagar', d: 'Dos peces burlan al corsario.', con: ['rumbo', 'pesca'], esc: { rumbo: '' }, s: 5,
    piezas: [{ poblados: [82], ciudades: [66], ...muelle(66), caminos: [112], naves: [nave(0, 88)], peces: [2], plata: 0, m: [1, 0, 1, 0, 0] }, { poblados: [71], ciudades: [55], ...muelle(55), caminos: [96], naves: [nave(0, 73, 'familia')], plata: 2 }, { poblados: [84], ciudades: [52], ...muelle(52), caminos: [115], naves: [nave(0, 70, 'familia')], plata: 2 }], pon(P, J) { J.corsario = 8; J.rumbo.bandera = 1; J.pesca.bolsa.splice(J.pesca.bolsa.indexOf(2), 1); },
    pasos: [
      { t: 'Nerea ha puesto su corsario en este paso. Cruzarlo cuesta 1 real, y no te queda ninguno.', ver: [8] },
      { t: 'Pulsa «Zarpar» de todas formas.', haz: { t: 'fin' } },
      { t: 'Con 2 peces burlas al corsario durante todo el turno. Pulsa «Burlar al corsario».', haz: { t: 'red', k: 2 }, boton: 'Burlar' },
      { t: 'Ahora pasa a su lado y llega hasta la niebla.', haz: { t: 'boga', n: 0, e: 39 } },
      { t: 'Has descubierto un pasto y te llevas 1 de lana, sin pagar a nadie.', ver: [7] },
    ],
    fin: ['2 peces: pasas junto al corsario sin pagar en este turno.', '7 peces: un barco hace otro viaje.', 'Pescar no cuenta como recibir cartas, así que cobras igual el real de consuelo.'],
  },
  'rumbo+rios': {
    n: 'El río paga el peaje', d: 'Un real de la ribera abre el paso al barco.', con: ['rumbo', 'rios'], esc: { rumbo: '' }, s: 5,
    piezas: [{ poblados: [82], ciudades: [66], ...muelle(66), caminos: [112], naves: [nave(0, 88)], plata: 1, m: [1, 0, 0, 1, 0] }, { poblados: [71], ciudades: [55], ...muelle(55), caminos: [96], naves: [nave(0, 73, 'familia')], plata: 3 }, { poblados: [84], ciudades: [52], ...muelle(52), caminos: [115], naves: [nave(0, 70, 'familia')], plata: 0 }], pon(P, J) { J.corsario = 8; J.rumbo.bandera = 1; },
    pasos: [
      { t: 'El corsario de Nerea corta el paso: cruzarlo cuesta 1 real, y es justo lo que tienes. Pero sin reales perderías 2 puntos.', ver: [8] },
      { t: 'Un camino en la orilla del río da 1 real. Pon uno en el borde marcado.', haz: { t: 'camino', e: 129 } },
      { t: 'Con 2 reales ya puedes pagar tranquilamente. Pulsa «Zarpar».', haz: { t: 'fin' } },
      { t: 'Pasa junto al corsario y llega hasta la niebla. El real se paga por el camino.', haz: { t: 'boga', n: 0, e: 39 } },
      { t: 'Has descubierto un pasto y te llevas 1 de lana. Te queda 1 real: los 2 puntos los pierde Bruno, que no tiene ninguno.', ver: [7] },
    ],
    fin: ['Los ríos bajan solo por la isla de salida.', 'Es la misma bolsa: los reales de la ribera sirven para el corsario y para comprar cartas.', 'Se juega a los mismos puntos que «Rumbo incierto».'],
  },
  'rumbo+caravanas': {
    n: 'La recua se queda en casa', d: 'Fundar lejos también mueve a las mulas.', con: ['rumbo', 'caravanas'], esc: { rumbo: '' }, s: 5,
    piezas: [{ poblados: [82], ciudades: [66], ...muelle(66), caminos: [112], naves: [nave(0, 85, 'familia')], plata: 1, m: [0, 2, 0, 0, 0] }, { poblados: [71], ciudades: [55], ...muelle(55), caminos: [96], naves: [nave(0, 73, 'familia')], plata: 2, m: [0, 0, 1, 0, 0] }, { poblados: [84], ciudades: [52], ...muelle(52), caminos: [115], naves: [nave(0, 70, 'familia')], plata: 2 }], pon(P, J) { abre(J, 14); caravanas.pone(P, 89, []); J.sal.obra = false; },
    pasos: [
      { t: 'La salina está en la isla de salida, y las mulas no salen de ella. Una ha llegado a tu atarazana.', ver: [30] },
      { t: 'Tu barco lleva una familia y ya toca tierra nueva. Pulsa «Zarpar».', haz: { t: 'fin' } },
      { t: 'Funda un poblado.', haz: { t: 'funda', n: 0, v: 47 }, boton: 'Fundar' },
      { t: '1 punto más. Un poblado lejano también pone en marcha a las mulas: tu turno acaba y empieza la puja.', va: true, haz: { t: 'fin' } },
      { t: 'Elige el borde que sigue desde tu atarazana y pon tus 2 de lana.', haz: { t: 'elige', e: 87, m: [0, 2, 0, 0, 0] }, sin: 'Pon las 2 de lana: con menos, Nerea te puede ganar.' },
      { j: 1, t: 'Nerea puja 1 de trigo por otro borde.', haz: { t: 'elige', e: 93, m: [0, 0, 1, 0, 0] } },
      { t: 'La mula es tuya. La atarazana queda entre dos y vale 1 punto más.' },
    ],
    fin: ['Las mulas solo van por la isla de salida.', 'Cuentan todos los edificios nuevos, estén donde estén.', 'Es una partida más lenta: la recua invita a quedarse en casa, y los puntos de explorar están lejos.'],
  },
};
export const ORDEN = Object.keys(LECCIONES);
// El ejemplo de una ampliación o de una mezcla: el que usa justo esas, y mejor si es también el del mismo mapa del mar
export const ejemploDe = (con, esc) => { const L = ORDEN.filter((k) => LECCIONES[k].con.length === con.length && con.every((c) => LECCIONES[k].con.includes(c))); return L.find((k) => esc?.mar && LECCIONES[k].esc?.mar === esc.mar) || L[0] || null; };

const VECINOS = ['Nerea', 'Bruno'], COLORES = ['azul', 'crema', 'teja', 'rojo'];
// Monta el tablero de un ejemplo: la partida empezada, con las piezas de cada cual y las cartas sacadas del banco
export function monta(k, { nombre = 'Tú', color = 'rojo' } = {}) {
  const L = LECCIONES[k], C = COLORES.filter((c) => c !== color), jugadores = L.piezas.map((_, j) => (j ? { nombre: VECINOS[j - 1] === nombre ? 'Olaia' : VECINOS[j - 1], color: C[j - 1], bot: true, fino: 1 } : { nombre, color, bot: false }));
  const P = new Partida({ jugadores, semilla: L.s, con: L.con, esc: { ...L.esc }, primero: 0 }), J = P.J; J.paso = P.n * ((J.inicios?.length || 2) + (J.fletes || 0)); J.ronda = 3 * P.n; J.turno = 0; J.fase = P.con('nada') || L.tira || !L.con.length ? 'tirar' : 'jugar';
  L.piezas.forEach((x, j) => { const p = J.jug[j], q = structuredClone(x); Object.assign(p, q, { poblados: q.poblados || [], ciudades: q.ciudades || [], caminos: q.caminos || [], m: p.m.map((_, r) => q.m?.[r] || 0) }); if (p.casa) p.casa = [...new Set([...p.poblados, ...p.ciudades].flatMap((v) => mar.region(P, v)))].filter((r) => /[A-D]/.test(r)); });
  L.pon?.(P, J); for (const p of J.jug) p.m.forEach((n, r) => { J.banco[r] -= n; }); if (J.rios) { J.fase === 'jugar' && P.avisa('empieza', []); }
  J.jug.forEach((p, j) => { p.largo = P.largo(j); }); return P;
}
// Hace la jugada con la suerte que pide el paso: prueba semillas en una copia hasta dar con ella
export function hazCon(P, a, sale) {
  if (sale) { const de = JSON.stringify(P.J); for (let s = 1; s < 6000; s++) { const Q = new Partida({ J: JSON.parse(de) }); Q.J.s = s; let S; try { S = Q.hacer(structuredClone(a)); } catch (e) { throw new Error(`${e.message} (al buscar la suerte)`); } if (sale(S, Q)) { P.J.s = s; break; } if (s === 5999) throw new Error('no sale lo que pide el paso'); } }
  return P.hacer(a);
}
// La jugada de un paso, lista para el motor: a un barco hay que decirle por qué bordes va
export const jugada = (P, haz) => (haz.t === 'boga' ? { t: 'boga', n: haz.n, via: rumbo.via(rumbo.alcance(P, P.J.turno, haz.n), haz.e) } : structuredClone(haz));
// ¿Es esta la jugada que se espera? Basta con que coincida lo que dice el paso
export const casa = (haz, a) => !!a && Object.entries(haz).every(([k, v]) => JSON.stringify(k === 'e' && a.via ? a.via[a.via.length - 1] : a[k]) === JSON.stringify(v));
