// Las hojas de reglas dicen lo que hace el motor en cada mezcla y cada mapa: node herramientas/casos/hojas.mjs
import { Partida } from '../../js/motor.js';
import { AMPLIACIONES, resumen } from '../../js/ampliaciones.js';
import { ajusta, ajustes, mapasDe } from '../../js/combinaciones.js';
const K = Object.keys(AMPLIACIONES), MAPAS = Object.keys(AMPLIACIONES.mar.mapas), vistas = new Set(), mal = []; let n = 0;
const COLOR = ['rojo', 'azul', 'crema'], sub = K.reduce((L, k) => [...L, ...L.map((c) => [...c, k])], [[]]).filter((c) => c.length && c.length < 5);
for (const c0 of sub) for (const m of c0.includes('mar') ? MAPAS : ['']) {
  const { con, esc } = ajusta(c0, m ? { mar: m } : {}), mapa = con.includes('mar') ? esc.mar : '', id = con.join('+') + (mapa ? ':' + mapa : ''); if (vistas.has(id) || (mapa && !mapasDe(con).includes(mapa))) continue; vistas.add(id);
  const J = new Partida({ jugadores: COLOR.slice(0, con.includes('dos') ? 2 : 3).map((color, i) => ({ nombre: 'j' + i, color, bot: true, fino: 1 })), semilla: 4, con, esc }).J, R = resumen(J), H = R.partes.flatMap((p) => p.r), T = [...R.partes.map((p) => p.d), ...H, ...ajustes(con, mapa).flatMap((a) => a.r)].join('\n'), hay = (k) => con.includes(k);
  const ladron = !hay('asalto') && !hay('carretas') && !hay('rumbo') && mapa !== 'nidos', corsario = hay('rumbo') || (hay('mar') && !hay('asalto') && !hay('carretas') && !['nidos', 'obras'].includes(mapa));
  const di = (vale, t) => { n++; if (!vale) mal.push(`${id}: ${t}`); };
  di(H.every((t) => typeof t === 'string' && t.length > 9 && !/undefined|null|NaN|\[object|  |\.\.|=>/.test(t)), 'texto roto');
  di(R.partes.every((p) => p.r.length), 'hoja vacía');
  if (hay('murallas')) di(!/una Guardia|cartas? de Guardia|carta de desarrollo/.test(T), 'habla de cartas que no hay');
  if (!ladron) di(!/al ladrón|el ladrón (?!no se|sale)|El ladrón/.test(T.replace(/.*\bNo hay ladrón.*/g, '')), 'habla del ladrón');
  if (!corsario) di(!/al corsario|El corsario/.test(T), 'habla del corsario');
  if (J.sinRuta || hay('rumbo')) di(!/para la Gran Ruta/.test(T), 'habla de la Gran Ruta');
  if (hay('asalto')) di(!/la flota avanza un paso|Al séptimo paso|una flota de lobos/.test(T), 'habla de la flota');
  if (hay('pesca')) di(/hay una laguna|La laguna da|, una laguna/.test(T) === (J.hex.some((h) => h.t === 'lago') || Object.values(J.mar?.oculto || {}).some((h) => h.t === 'lago')), 'la laguna');
  if (/(junto|manda.*|va) al desierto/.test(T)) di(J.hex.some((h) => h.t === 'desierto'), 'habla del desierto');
  // con qué se empieza, contado en las vueltas de salida
  const E = [...new Set(H.map((t) => t.match(/^Empiezas con (.*?)\. |^Empiezas con (3 poblados|2 poblados y 1 ciudad)/)?.slice(1).find(Boolean)).filter(Boolean))], ciu = J.inicios.filter((x) => x === 'ciudad').length, pob = J.inicios.filter((x) => x === 'poblado').length;
  if (hay('rumbo') || mapa === 'nidos') di(E.length === 1, `salidas: ${E.join(' / ')}`); else if (ciu || pob > 2) { const q = E[0] || ''; di(E.length === 1 && (/2 poblados y 1 ciudad/.test(q) ? ciu === 1 && pob === 2 : /3 poblados/.test(q) ? pob === 3 && !ciu : /un poblado(, una| y una) ciudad/.test(q) && ciu === 1 && pob === 1), `salida ${J.inicios} contra «${E.join(' / ')}»`); } else di(!E.length, `salida de más: ${E}`);
}
console.log(`${vistas.size} mezclas y mapas, ${n} comprobaciones, ${mal.length} fallos`); const G = new Map(); for (const x of mal) { const [a, b] = [x.slice(0, x.indexOf(': ')), x.slice(x.indexOf(': ') + 2)]; G.set(b, [...(G.get(b) || []), a]); } for (const [b, L] of G) console.log(` ${b} (${L.length}): ${L.slice(0, 6).join(', ')}`); if (mal.length) process.exit(1);
