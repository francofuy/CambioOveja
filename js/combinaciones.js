// Qué se puede jugar junto. Resume los documentos de combinación que publica el editor del juego original (la tabla completa y las
// fuentes están en la guía y en herramientas/COMBINACIONES.md) y lo que aporta el motor donde no hay nada publicado.
import { AMPLIACIONES, enlaza } from './ampliaciones.js';

export const ESCENARIOS = ['pesca', 'rios', 'caravanas', 'asalto', 'carretas'], VARIANTES = ['amistoso', 'muelles', 'sucesos'];
// Mapas de «Mar abierto» en los que encaja cada escenario; con asterisco, los que necesitan cambios en el mapa
const MAPAS = {
  pesca: ['costas', 'archipielago', 'niebla', 'dunas', 'faros', 'telares', 'obras', 'mundo'], rios: ['costas', 'niebla', 'dunas', 'faros', 'mundo'], caravanas: ['costas', 'archipielago', 'dunas', 'faros', 'mundo'],
  asalto: ['costas', 'niebla', 'dunas', 'faros', 'obras', 'nidos'], carretas: ['costas', 'dunas', 'mundo'],
};
export const escenario = (con) => ESCENARIOS.find((k) => con.includes(k));
// En «Nidos» los barcos se arman con cartas de guardia, y con «Murallas» no las hay
export const mapasDe = (con) => { const e = escenario(con); return (e ? MAPAS[e] : Object.keys(AMPLIACIONES.mar.mapas)).filter((k) => k !== 'nidos' || !con.includes('murallas')); };
export const cabeMapa = (con, mapa) => mapasDe(con).includes(mapa);
// Deja una mezcla que se pueda jugar: un solo escenario y un mapa que le vaya
// «Rumbo incierto» y «Mar abierto» se excluyen (en uno los barcos viajan y en el otro son la ruta): se queda la que venga antes en la lista
const SIN_RUMBO = ['mar', 'asalto', 'carretas', 'amistoso', 'muelles', 'dos'];
export const sinRumbo = (k) => SIN_RUMBO.includes(k);
export function ajusta(con, esc) { if (con.includes('rumbo')) con = con.indexOf('mar') >= 0 && con.indexOf('mar') < con.indexOf('rumbo') ? con.filter((k) => k !== 'rumbo') : con.filter((k) => !sinRumbo(k)); const e = ESCENARIOS.filter((k) => con.includes(k)).slice(0, 1), C = con.filter((k) => !ESCENARIOS.includes(k) || e.includes(k)), E = { ...esc }; if (C.includes('mar') && !cabeMapa(C, E.mar || AMPLIACIONES.mar.mapa)) E.mar = mapasDe(C)[0]; return { con: C, esc: E }; }

// Lo que cambia al juntar dos ampliaciones: [las dos, lo que hay que saber]. Una frase con otras ampliaciones detrás no vale si también se juega con alguna de ellas, o en ese mapa
const JUNTAS = [
  ['mar', 'murallas', [['Los guardias también se ponen en los cruces del mar si allí llega un barco tuyo.', 'asalto'], ['Los lobos cuentan las ciudades de todas las islas.', 'asalto'], ['El corsario, como el ladrón, espera al primer asalto.', 'asalto', 'carretas', 'obras'], 'Un río de oro da a las ciudades recursos, no géneros.']],
  ['mar', 'pesca', ['5 peces también pagan un barco.', ['Con 2 peces puedes sacar del mar al corsario.', 'obras']]],
  ['mar', 'rios', ['Cada barco en la orilla de un río da 1 real, que devuelves si lo mueves. Un barco no ocupa el sitio de un puente.']],
  ['mar', 'caravanas', ['Las mulas pueden seguir por el borde del agua, junto a los barcos.']],
  ['mar', 'asalto', ['Los lobos llegan solo a la isla de salida, aunque construyas en otra. No hay corsario.', 'Si un número está en varias losas de la orilla, el lobo va a la que menos tiene; si empatan, elige quien construye.', 'Un barco solo zarpa de un edificio que los lobos no hayan tomado.']],
  ['mar', 'carretas', ['Los carros cruzan el mar: 1 paso si hay un barco y 2 si no. No hay corsario.']],
  ['murallas', 'pesca', ['7 peces traen una carta de ciudad del mazo que elijas. 3 peces roban un recurso o un género.']],
  ['murallas', 'rios', ['Los guardias pasan por los puentes.', 'Los reales compran recursos, no géneros. Pagar 5 reales salva una ciudad del asalto.', 'La carta Desvío no quita puentes, y quitar un camino de la orilla cuesta 1 real.']],
  ['murallas', 'caravanas', ['Se puja con madera y arcilla, en lugar de lana y trigo.']],
  ['murallas', 'asalto', ['Los guardias hacen de mastines: salen junto al fortín y, despiertos, pelean con su nivel.', 'Corren 3 bordes. Con 4 o 5, o después de pelear, se duermen. Uno despierto le quita el sitio a otro más débil, y el de nivel 2 o 3 que cae baja un nivel.', 'No hay flota: cada lobo del dado de sucesos y cada mejora de ciudad traen 1 lobo a la costa. Cada 3 presos valen 1 punto.', 'Zancadilla atrapa a un lobo, Destierro toma una carta de cada persona de una losa y Lindes solo mueve números del centro. El tenderete se pierde si los lobos toman su losa.']],
  ['murallas', 'carretas', ['Un guardia despierto echa a un lobo que corte un camino a su lado. La carta Destierro también mueve a uno.']],
  ['murallas', 'dos', [['Cada guardia tuyo trae otro neutral, que sube de nivel con los tuyos hasta el segundo. No se despierta.', 'asalto'], 'Los Dados trucados solo valen para la primera tirada del turno.', ['Licenciar a un guardia da tantas fichas de favor como su nivel, y un cambio forzoso con géneros cuesta el doble.', 'pesca']]],
  ['rios', 'dos', ['La marisma hace de desierto: allí vuelve el ladrón, y un poblado a su lado te da 2 fichas de favor.']],
  ['caravanas', 'dos', ['En cada puja salen dos mulas, de recuas distintas. Quien gana pone las dos. Si nadie gana, cada cual pone una.']],
  ['asalto', 'dos', ['Los poblados de los barrios también atraen lobos. Un favor cambia a uno de losa.', ['Con el primer mastín sale otro que no es de nadie. En tu turno puedes moverlo, después de los tuyos.', 'murallas'], 'Por cada baja tuya, y cuando un reparto de presos te deja sin ninguno, cobras 2 reales y 1 ficha de favor.']],
  ['carretas', 'dos', ['Un favor lleva un lobo a un borde sin camino.', 'De los peajes que pagas a los barrios, la mitad es para la otra persona.', 'Un poblado junto a la feria, la quesería o el batán te da 1 ficha de favor.']],
  ['carretas', 'sucesos', ['Un camino caído por el temblor cuesta 2 pasos, como si no lo hubiera.']],
  ['pesca', 'dos', ['El pescado hace de fichas de favor: empiezas con 5 fichas y, si vas por detrás, cada red te cuesta 1 pez menos.']],
  ['rumbo', 'murallas', ['Empiezas con una atarazana y una ciudad. Los lobos no cuentan las atarazanas, que tampoco dan géneros.', 'Los guardias no se ponen junto a lo que está por descubrir, ni embarcan. Los reales compran recursos, no géneros.', 'La carta Destierro pone tu corsario y roba a todos los barcos de al lado. Con Planos, un poblado puede pasar a atarazana.', 'Hacen falta 5 puntos más para ganar.']],
  ['rumbo', 'pesca', ['No hay ladrón ni cartas de desarrollo: con 2 peces pasas junto al corsario sin pagar en ese turno, y con 7 un barco hace otro viaje.', 'Los caladeros y la laguna están en la isla de salida. Pescar no cuenta como recibir cartas: cobras igual el real de consuelo.']],
  ['rumbo', 'rios', ['Los ríos bajan por la isla de salida, y los reales de la ribera sirven también para el corsario.']],
  ['rumbo', 'caravanas', ['La salina está en la isla de salida, y las mulas no salen de ella.']],
  ['rumbo', 'sucesos', ['Del almanaque solo cuentan los números: las páginas no traen sorpresas.']],
  ['murallas', 'sucesos', ['Con cada página se tiran además el dado rojo y el de sucesos.']],
];
export const ajustes = (con, mapa) => JUNTAS.filter(([a, b]) => con.includes(a) && con.includes(b)).map(([a, b, t]) => ({ a, b, n: `«${AMPLIACIONES[a].n}» con «${AMPLIACIONES[b].n}»`, r: t.filter((x) => typeof x === 'string' || !x.slice(1).some((k) => con.includes(k) || k === mapa)).map((x) => (typeof x === 'string' ? x : x[0])) }));
const GRANDES = (con) => ['mar', 'rumbo', 'murallas'].filter((k) => con.includes(k)).length + (escenario(con) ? 1 : 0);
// Lo que conviene saber antes de empezar con una mezcla. «propia»: no hay reglas publicadas para las tres a la vez y se suman las de cada pareja
export function aviso(con, esc) {
  const e = escenario(con), L = []; if (con.includes('mar') && e && mapasDe(con).length < 8) L.push(`${AMPLIACIONES[e].n} encaja en ${mapasDe(con).length} de los 9 mapas de «Mar abierto».`); else if (con.includes('mar') && con.includes('murallas') && !e) L.push('Con «Murallas» no se juegan los nidos de corsarios: allí los barcos se arman con cartas de guardia, y aquí no las hay.');
  if (con.includes('mar') && con.includes('murallas') && ['archipielago', 'niebla', 'faros', 'telares'].includes(esc?.mar)) L.push('Con «Murallas» van mejor «Costas lejanas» y «Tras las dunas»: con muchas islas crecen las ciudades y los lobos atacan con más fuerza.');
  if (con.includes('rumbo') && con.includes('caravanas')) L.push('Quien publica el juego original no recomienda esta pareja: las mulas alargan la isla de salida y tiran en contra de explorar. Funciona, pero es más lenta.');
  if (con.includes('rumbo') && con.includes('murallas')) L.push('Mezcla para quien ya conoce las dos por separado: mejor con un solo encargo.');
  if (GRANDES(con) > 2) L.push('Tres ampliaciones a la vez es una mezcla nuestra: no hay reglas publicadas para jugarlas juntas y aquí se suman las de cada pareja. La partida es larga.'); else if (con.includes('murallas') && e && !con.includes('rumbo')) L.push('Mezcla para quien ya conoce las dos por separado.');
  return L;
}
export const mezcla = (con) => enlaza(con.map((k) => AMPLIACIONES[k].n));
