// Lo que los cinco escenarios de «Caminos y mareas» añaden a la mesa: redes, puentes, mulas, mastines y carros
import { pesca, rios, caravanas, compraReales, REDES, PUENTES, RECUA, TOPE_PECES } from './caminos.js';
import { asalto, TROTE, CARRERA, TOMA } from './asalto.js';
import { carretas, CARROS, VA, CARGA, PIENSO } from './carretas.js';
import { CRUCE, BORDE, otro } from './mapas.js';
import { REC, suma, cabe } from './base.js';
import { h, icono, lista, dibujo } from './util.js';
import { TROPA } from './islas.js';

export const mayus = (t) => t.charAt(0).toUpperCase() + t.slice(1), veces = (n, a, b = a + 's') => `${n} ${n === 1 ? a : b}`;
export const PECES = (n) => veces(n, 'pez', 'peces'), REAL = (n) => veces(n, 'real', 'reales');
export const junto = (M, L) => lista(L.filter((k) => M.J.hex[k].t !== 'mar').map((k) => M.terreno(k)));
export const arriba = () => [innerWidth / 2, innerHeight * 0.4];
// Sucesos iguales y seguidos de la misma persona se cuentan de una vez: devuelve todos, o nada si no es el primero
const tanda = (s, x) => { const de = x.S[x.i - 1]; if (de?.t === s.t && de.j === s.j) return null; const L = []; for (let k = x.i; x.S[k]?.t === s.t && x.S[k].j === s.j; k++) L.push(x.S[k]); return L; };
// Fila de jugadas de una hoja: coste con su dibujo, nombre, explicación y motivo si no se puede
export const jugada = (ic, n, t, d, no, f, k = '') => h('button.jugada' + (no ? '' : '.puede'), { 'data-k': k, prop: { disabled: !!no }, on: { click: f } }, h('span.vale', {}, icono(ic), n === '' ? null : h('b', { text: n })), h('span.que', {}, h('strong', { text: t }), h('small', { text: d }), no ? h('small.no', { text: no }) : null));

// ---------- reales, para los ríos, los lobos y la feria ----------
const POR = { orilla: 'por construir en la orilla', ribera: 'por construir en la orilla', puente: 'por el puente', peaje: 'de peaje', reparto: 'por la entrega', consuelo: 'de consuelo', baja: 'por el mastín que ha caído', senuelo: 'con el señuelo', rescate: 'por el rescate de la ciudad', filon: 'por el filón', hallazgo: 'por lo que descubres', cala: 'por limpiar la cala' };
export const OFICIO_REALES = (M) => { const p = M.J.jug[M.yo], no = M.noTurno('Podrás usar tus reales en tu turno.'); return { k: 'reales', ic: 'real', t: 'Reales', n: String(p.plata), voz: REAL(p.plata), abre: true, si: !no && compraReales(M.P, M.yo), no, f: () => M.comercio(-1, 'reales') }; };
export const NARRA_REALES = {
  async plata(M, s, x) {
    M.E.ponAnadidos(!x.pr); if (['compra', 'venta', 'trueque'].includes(s.por)) { if (s.n > 0) { M.toca('plata'); M.vuela(dibujo('real'), arriba(), M.destino(s.j)); } return M.pinta(); }
    // El consuelo de una tirada se cuenta de una vez, aunque sea para varias personas
    if (s.por === 'consuelo') { if (x.S[x.i - 1]?.por === 'consuelo') return; const L = []; for (let k = x.i; x.S[k]?.por === 'consuelo'; k++) L.push(x.S[k].j); M.toca('plata'); L.forEach((j, i) => M.vuela(dibujo('real'), arriba(), M.destino(j), i * 90)); const yo = L.includes(M.yo), T = [...(yo ? ['tú'] : []), ...L.filter((j) => j !== M.yo).map((j) => M.J.jug[j].nombre)]; M.anota(`${mayus(lista(T))} ${L.length > 1 ? (yo ? 'cobráis' : 'cobran') : yo ? 'cobras' : 'cobra'} 1 real de consuelo.`, L.length > 1 ? -1 : L[0]); M.pinta(); return x.pausa(420); }
    if (s.por === 'corsario') { M.anota(s.n < 0 ? M.dice(s.j, 'Pagas 1 real al corsario.', 'paga 1 real al corsario.') : M.dice(s.j, 'Tu corsario se lleva 1 real.', 'se lleva 1 real con su corsario.'), s.j); M.pinta(); return x.pausa(250); }
    const n = Math.abs(s.n), por = s.por === 'baja' && M.J.mur ? 'por el guardia que ha caído' : POR[s.por] || ''; if (s.n > 0) { M.toca('plata'); for (let k = 0; k < Math.min(3, n); k++) M.vuela(dibujo('real'), arriba(), M.destino(s.j), k * 90); }
    M.anota(s.por === 'orilla' && s.n < 0 ? M.dice(s.j, 'Devuelves 1 real: tu barco deja la orilla.', 'devuelve 1 real: su barco deja la orilla.') : M.dice(s.j, `${s.n > 0 ? 'Cobras' : 'Pagas'} ${REAL(n)} ${por}.`, `${s.n > 0 ? 'cobra' : 'paga'} ${REAL(n)} ${por}.`), s.j); M.pinta(); await x.pausa(s.por === 'peaje' ? 120 : 380);
  },
  async vende(M, s, x) { M.toca('trato'); M.anota(M.dice(s.j, `Vendes ${s.n} de ${NOMBRE(s.r)} por 1 real.`, `vende ${s.n} de ${NOMBRE(s.r)} por 1 real.`), s.j); await x.pausa(300); },
};
export const NOMBRE = (r) => [...REC, 'papel', 'paño', 'moneda'][r];

// ---------- redes y mareas ----------
const RED = { 2: ['Costa limpia', 'El ladrón sale del tablero hasta que alguien lo traiga de vuelta.'], 3: ['Buen anzuelo', 'Robas una carta al azar a quien elijas.'], 4: ['Pescado por género', 'Tomas del banco 1 recurso, el que quieras.'], 5: ['Camino de pescadores', 'Pones un camino sin pagarlo.'], 7: ['Mensaje en una botella', 'Tomas una carta de desarrollo.'] };
// En «Rumbo incierto» no hay ladrón ni cartas: dos redes hacen otra cosa
const RED_RUMBO = { 2: ['Red de señuelos', 'En este turno, tus barcos pasan junto al corsario sin pagar.'], 7: ['Viento prestado', 'Un barco que ya se ha movido hace otro viaje.'] }, red = (M, k) => (M.J.rumbo && RED_RUMBO[k]) || RED[k];
const SIN_RED = { mover: 'Se usa al mover los barcos, cuando acabas de construir.', barco: 'Primero mueve algún barco.', ladron: 'El ladrón no molesta a nadie ahora.', nadie: 'Nadie más tiene cartas.', banco: 'El banco se ha quedado sin recursos.', sitio: 'No tienes dónde poner más caminos.', mazo: 'No quedan cartas.', fase: 'Podrás echar las redes en tu turno.' };
const PESCA = {
  terrenos: { lago: 'laguna' },
  oficios(M) { const P = M.P, J = M.J, yo = M.yo, n = suma(J.jug[yo].peces), no = M.noTurno(' '), z = J.pesca.zueco === yo; return [{ k: 'redes', ic: z ? 'zueco' : 'pez', t: 'Redes', n: String(n), voz: PECES(n) + (z ? ' y el zueco viejo' : ''), abre: true, si: !no && (REDES.some((k) => !pesca.noRed(P, yo, k)) || pesca.receptores(P, yo).length > 0), no: '', f: () => PESCA.redes(M) }]; },
  redes(M) {
    const P = M.P, J = M.J, yo = M.yo, L = J.jug[yo].peces, n = suma(L), no = M.noTurno('Podrás echar las redes en tu turno.'), z = J.pesca.zueco === yo, R = z && !no ? pesca.receptores(P, yo) : [];
    const d = M.hoja({ titulo: 'Echar las redes', clase: 'ancha' }, h('p', { text: L.length ? `En la cesta llevas ${PECES(n)} en ${veces(L.length, 'ficha')}: ${L.join(' + ')}. No hay cambio, así que se entregan las fichas que menos se pasen.` : 'Tu cesta está vacía. Pescas cuando sale el número de un caladero en el que tengas un edificio.' }),
      h('div.jugadas', {}, REDES.map((k) => { const c = pesca.coste(P, yo, k), f = pesca.noRed(P, yo, k); return jugada('pez', c, red(M, k)[0], k === 7 && J.mur && !J.rumbo ? 'Tomas una carta de ciudad del mazo que elijas.' : red(M, k)[1], no || (f === 'peces' ? `Te faltan ${PECES(c - n)}.` : f === 'ladron' && J.rumbo ? 'Ningún corsario te molesta ahora.' : f === 'ladron' && J.mur && !J.mur.ataques ? 'Hasta el primer asalto de los lobos, el ladrón no se mueve.' : f ? SIN_RED[f] : ''), () => { d.close(); PESCA.echa(M, k); }, k); })),
      z ? h('section.aparte', {}, icono('zueco'), h('div', {}, h('p', { text: `Llevas el zueco viejo: para ganar te hace falta 1 punto más. ${R.length ? 'Puedes pasárselo a:' : 'Solo puedes pasárselo, en tu turno, a quien tenga tus mismos puntos o más.'}` }), R.map((k) => h('button.chico.si', { text: J.jug[k].nombre, on: { click: () => { d.close(); M.envia({ t: 'zueco', a: k }); } } })))) : null);
  },
  async echa(M, k) {
    const P = M.P, J = M.J, yo = M.yo, a = { t: 'red', k }; if (!M.manda || M.sel || pesca.noRed(P, yo, k)) return;
    if (k === 2) { const tierra = J.ladron >= 0 && J.hex[J.ladron].t !== 'desierto', mar = P.con('mar') && J.corsario >= 0 && !P.pregunta('sinCorsario', M.yo); a.mar = tierra && mar ? await M.opciones(RED[2][0], '¿A quién echas?', [['Al ladrón', false], ['Al corsario', true]]) : mar && !tierra; if (a.mar === null) return; }
    if (k === 3) { a.de = await M.persona('¿A quién le robas una carta?', P.enOrden().filter((i) => i !== yo && suma(J.jug[i].m)), { cancela: true }); if (a.de === null) return M.descansa(); }
    if (k === 4) { const m = await M.recursos(RED[4][0], 'Elige qué recurso tomas del banco.', 1, (i, n) => J.banco[i] >= n); if (!m) return; a.r = m.findIndex((x) => x); }
    if (k === 7 && J.mur) a.g = await M.muestra(RED[7][0], 'Elige de qué mazo tomas la carta.', ['Taller', 'Lonja', 'Concejo'].map((t, g) => [`dorso_${t.toLowerCase()}`, `${t} (quedan ${J.mur.mazos[g].length})`, g, !J.mur.mazos[g].length]));
    if (M.manda) M.envia(a);
  },
  decide: {
    // La cesta está llena: se puede soltar una ficha para sacar otra, sin saber cuál será
    async cesta(M, j) { const L = [...new Set(M.J.jug[j].peces)].sort((a, b) => a - b), f = await M.opciones('Tu cesta está llena', `En la cesta caben ${TOPE_PECES} fichas, y ya las tienes. Si quieres, cambia una por otra del montón, que puede llevar 1, 2 o 3 peces o ser el zueco. ¿Cuál sueltas?`, [...L.map((n) => [`Una de ${PECES(n)}`, n]), ['Ninguna', 0]]); return f === null ? null : { t: 'elige', j, f }; },
  },
  columnas(P, j) { return [['Peces', suma(P.J.jug[j].peces) + (P.J.pesca.zueco === j ? ' y el zueco' : '')]]; },
  anade(M, tipo, id) { if (tipo === 'losa' && M.J.hex[id].t === 'lago' && M.sel?.pieza === 'ladron') return '. Con el ladrón ahí, no da peces'; if (tipo !== 'cruce') return ''; const L = M.J.pesca.bancos.filter((b) => b.v.includes(id)).map((b) => b.n); return L.length ? `, y caladero del ${lista(L.map(String))}` : ''; },
  consejo(M, a) { const J = M.J; return { red: () => `Paga ${PECES(pesca.coste(M.P, M.yo, a.k))} por «${red(M, a.k)[0]}»${a.k === 4 ? ` y pide ${REC[a.r]}` : a.k === 3 ? ` contra ${J.jug[a.de].nombre}` : ''}.`, zueco: () => `Pásale el zueco viejo a ${J.jug[a.a].nombre}.`, elige: () => (J.espera?.[0]?.que !== 'cesta' ? '' : a.f ? `Cambia una ficha de ${PECES(a.f)}: es fácil que te salga otra mejor.` : 'No cambies ninguna: ya son buenas.') }[a.t]?.(); },
  narra: {
    async pez(M, s, x) { const L = tanda(s, x); if (!L) return; const n = suma(L.map((q) => q.n)); M.E.ponAnadidos(!x.pr); M.toca('pez'); L.forEach((q, i) => M.vuela(dibujo('pez'), arriba(), M.destino(s.j), i * 110, 34 + q.n * 5)); M.anota(M.dice(s.j, `Pescas ${PECES(n)}.`, `pesca ${PECES(n)}.`), s.j); if (s.j === M.yo) M.avisa(`Pescas ${PECES(n)}`, { j: s.j }); M.pinta(); await x.pausa(500 + L.length * 90); },
    async cesta(M, s, x) { M.toca('posa'); M.anota(M.dice(s.j, `Con la cesta llena, cambias una ficha de ${PECES(s.n)} por otra.`, `cambia una ficha de ${PECES(s.n)} por otra.`), s.j); M.pinta(); await x.pausa(200); },
    async zueco(M, s, x) { M.E.ponAnadidos(!x.pr); M.toca(s.de < 0 ? 'no' : 'trato'); const t = s.de < 0 ? M.dice(s.j, 'En la red sale el zueco viejo: necesitas 1 punto más para ganar', 'saca el zueco viejo: necesita 1 punto más para ganar') : s.j === M.yo ? `${M.J.jug[s.de].nombre} te pasa el zueco viejo: necesitas 1 punto más` : M.dice(s.de, `Le pasas el zueco viejo a ${M.J.jug[s.j].nombre}`, `le pasa el zueco viejo a ${M.J.jug[s.j].nombre}`); M.anota(t + '.', s.j); M.avisa(t, { j: s.j }); M.pinta(); await x.pausa(1200); },
    async red(M, s, x) { M.E.ponAnadidos(!x.pr); M.toca('pez'); const t = `${PECES(suma(s.F))}: «${red(M, s.k)[0]}»`; M.anota(M.dice(s.j, `Entregas ${t}.`, `entrega ${t}.`), s.j); if (s.j !== M.yo) M.avisa(`${M.J.jug[s.j].nombre} entrega ${t}`, { j: s.j }); M.pinta(); await x.pausa(s.j === M.yo ? 250 : 750); },
  },
};

// ---------- puentes y reales ----------
const RIOS = {
  terrenos: { marisma: 'marisma' },
  obras: { puente: { t: 'Puente', uno: 'un puente', v: ['Tiendes un puente.', 'tiende un puente.'], tipo: 'borde', sitios: (P, j) => rios.sitios(P, j), pide: 'Elige dónde va el puente', boton: 'Tenderlo aquí', hace: (e) => ({ t: 'puente', e }), no: 'No te quedan puentes, o ningún camino tuyo llega a un paso del río.', quedan: (P, j) => PUENTES - P.J.jug[j].puentes.length } },
  oficios: (M) => [OFICIO_REALES(M)],
  columnas(P, j) { const p = P.J.jug[j]; return [['Reales', p.plata], ['Puentes', p.puentes.length]]; },
  puntos(P, j) { const K = P.J.rios; return [['Más reales', K.rico === j ? 1 : 0], ['Menos reales', K.pobres.includes(j) ? -2 : 0]]; },
  anade(M, tipo, id) { const K = M.J.rios; return tipo === 'borde' && K.orilla.includes(id) && ['camino', 'barco'].includes(M.sel?.pieza) ? ', en la orilla: 1 real' : tipo === 'cruce' && K.ribera.includes(id) && M.sel?.pieza === 'poblado' ? ', en la ribera: 1 real' : tipo === 'borde' && K.cruza.includes(id) ? ', sobre el río: 3 reales' : ''; },
  consejo: (M, a, donde) => ({ puente: () => `Un puente aquí: ${donde('borde', a.e).toLowerCase()}.`, compra: () => `Compra 1 de ${REC[a.r]} por 2 reales.`, vende: () => `Vende ${NOMBRE(a.doy)} por 1 real.` })[a.t]?.(),
  narra: {
    ...NARRA_REALES,
    async puente(M, s, x) { await M.posa(s, x); },
    async rico(M, s, x) { M.E.ponAnadidos(!x.pr); if (s.j < 0) { if (s.de >= 0) M.anota('Nadie destaca ya por su bolsa: el punto se queda sin dueño.'); return; } M.toca('premio'); const t = M.dice(s.j, 'Tienes la bolsa más llena: 1 punto', 'tiene la bolsa más llena: 1 punto'); M.anota(t + '.', s.j); M.avisa(t, { j: s.j }); M.pinta(); await x.pausa(700); },
    async pobre(M, s, x) { M.E.ponAnadidos(!x.pr); const yo = s.L.includes(M.yo), L = s.L.filter((j) => j !== M.yo).map((j) => M.J.jug[j].nombre), t = yo ? `Tu bolsa está entre las más vacías: 2 puntos menos` : `${lista(L)}: 2 puntos menos por tener la bolsa más vacía`; M.anota(t + '.', yo ? M.yo : s.L[0]); if (yo) M.avisa(t, { j: M.yo }); M.pinta(); await x.pausa(yo ? 700 : 250); },
  },
};

// ---------- la ruta de la sal ----------
const SAL = {
  terrenos: { salina: 'salina' },
  oficios(M) { const R = M.J.sal, n = R.quedan; return [{ k: 'mulas', ic: 'mula', t: 'Mulas', n: String(n), voz: `quedan ${n} de ${RECUA}`, abre: true, si: false, no: '', f: () => SAL.recuas(M) }]; },
  recuas(M) {
    const P = M.P, J = M.J, C = caravanas.votan(P).map((r) => REC[r]); M.hoja({ titulo: 'Las recuas de la sal', clase: 'cuenta' }, h('p', { text: `Quedan ${J.sal.quedan} mulas de ${RECUA}. Cuando en un turno se levanta un poblado o una ciudad, al acabar se puja por el sitio de la siguiente con cartas de ${lista(C)}.` }),
      M.tabla(['Paso de mulas', 'Caminos con mula'], J.jug.slice(0, P.n).map((p, j) => [p, [String(caravanas.puntos(P, j)), String(p.caminos.filter((e) => J.sal.mulas.includes(e)).length)]])), h('p.nota', { text: 'Un poblado o una ciudad entre dos mulas vale 1 punto más, y un camino con una mula cuenta doble para la Gran Ruta.' }));
  },
  decide: {
    async voto(M, j) {
      const P = M.P, J = M.J, p = J.jug[j], C = caravanas.votan(P), nada = { t: 'elige', j, e: -1, m: p.m.map(() => 0) }, e = await M.elige('borde', caravanas.sitios(P), 'mula', { texto: 'Puja por el sitio de la siguiente mula', nota: `Pagas con ${lista(C.map((r) => REC[r]))}: tienes ${lista(C.map((r) => `${p.m[r]} de ${REC[r]}`))}.`, sin: 'No pujar', boton: 'Pujar aquí' }); if (e === null) return nada;
      const m = p.m.map(() => 0); let va = false; await new Promise((ok) => { const b = h('button.gordo.puede', { on: { click: () => { if (suma(m)) { va = true; d.close(); } } } }), K = M.contador(m, (r) => p.m[r], () => pinta(), C), pinta = () => { K.pinta(); b.disabled = !suma(m); b.textContent = suma(m) ? `Pujar ${M.pila(m)}` : 'Elige cuántas cartas pones'; }, d = M.hoja({ titulo: 'Tu puja', alCerrar: ok }, h('p', { text: `${M.describe('borde', e)}. Solo puedes pujar una vez, y las cartas se pierden ganes o no.` }), K.e, h('footer', {}, b)); pinta(); }); return va ? { t: 'elige', j, e, m } : null;
    },
    async mula(M, j, q) { const R = M.J.sal, e = await M.elige('borde', q.L || caravanas.sitios(M.P, q.otra ? R.ultima : q.sin), 'mula', { texto: q.L ? 'Hay empate: elige dónde va la mula' : q.otra || q.sin >= 0 ? 'Coloca otra mula, en una recua distinta' : 'Nadie ha pujado: elige dónde va la mula', nota: 'Alarga una de las tres recuas.', boton: 'Ponerla aquí' }); return { t: 'elige', j, e }; },
  },
  anade(M, tipo, id) { const J = M.J, R = J.sal; if (tipo === 'cruce') { const n = CRUCE[id].e.filter((e) => R.mulas.includes(e)).length; return n > 1 ? ', entre dos mulas: 1 punto más' : n ? ', junto a una mula' : ''; } if (tipo !== 'borde' || M.sel?.pieza !== 'mula') return ''; const V = R.votos.filter((v) => v.e === id && v.n); return V.length ? `. Han pujado ${lista(V.map((v) => `${v.j === M.yo ? 'tú' : J.jug[v.j].nombre} (${v.n})`))}` : ''; },
  columnas: (P, j) => [['Paso de mulas', caravanas.puntos(P, j)]], puntos: (P, j) => [['Paso de mulas', caravanas.puntos(P, j)]],
  consejo(M, a, donde) { const q = M.J.espera?.[0]; if (a.t !== 'elige' || !['voto', 'mula'].includes(q?.que)) return; return a.e < 0 ? 'No pujes: guarda tus cartas.' : `${q.que === 'voto' ? `Puja ${M.pila(a.m)} por este sitio` : 'Pon la mula aquí'}: ${donde('borde', a.e).toLowerCase()}.`; },
  narra: {
    async voto(M, s, x) { const n = suma(s.m); M.toca(n ? 'trato' : 'clic'); M.anota(n ? M.dice(s.j, `Pujas ${M.pila(s.m)} por la mula.`, `puja ${M.pila(s.m)} por la mula.`) : M.dice(s.j, 'No pujas.', 'no puja.'), s.j); if (n && s.j !== M.yo) M.avisa(`${M.J.jug[s.j].nombre} puja ${veces(n, 'carta')}`, { j: s.j, nota: M.describe('borde', s.e) }); M.pinta(); await x.pausa(n ? 800 : 200); },
    async recuento(M, s, x) { if (!s.V.length) return M.anota('Nadie puja: elige quien tiene el turno.'); const g = s.e >= 0 ? s.V.filter((v) => v.e === s.e).sort((a, b) => b.n - a.n)[0].j : -1; M.anota(g >= 0 ? M.dice(g, 'Ganas la puja.', 'gana la puja.') : 'La puja acaba en empate: elige quien tiene el turno.', g); await x.pausa(250); },
    async mula(M, s, x) { M.E.ponAnadidos(!x.pr); M.toca('mula'); M.anota(`Sale una mula: ${M.sitio('borde', s.e).toLowerCase()}.`); M.pinta(); await x.pausa(850); },
  },
};

// ---------- lobos en la costa ----------
const perros = (P) => (P.J.mur ? 'guardias' : 'mastines');
const ASALTO = {
  terrenos: { fortin: 'fortín' },
  marcador: { des: ['lobo', 'lobos presos', (P, j) => P.J.jug[j].presos], gua: ['mastin', 'mastines', (P, j) => P.J.jug[j].mastines.length] },
  retoca(O) { if (O.alista) O.alista = { ...O.alista, tipo: 'borde', pide: 'Elige por qué lado del fortín sale el guardia', no: 'No te quedan guardias de nivel 1, o no hay sitio junto al fortín.' }; },
  siete: (M, j) => (j === M.yo ? ': robas una carta a quien quieras.' : `: ${M.J.jug[j].nombre} roba una carta a quien quiera.`),
  oficios(M) { const P = M.P, J = M.J, A = J.asalto, n = suma(Object.values(A.lobos)), mia = A.costa.some((c) => asalto.tomada(P, c) && M.E && CRUCE.some((q, v) => q.h.includes(c) && P.duenoCruce(v) === M.yo)); return [{ k: 'lobos', ic: 'lobo', t: 'Lobos', n: String(n), voz: `${n} en la costa`, abre: true, si: false, mal: mia, no: '', f: () => ASALTO.lobos(M) }, OFICIO_REALES(M)]; },
  lobos(M) {
    const P = M.P, J = M.J, A = J.asalto, por = J.mur ? 3 : 2; M.hoja({ titulo: 'Lobos en la costa', clase: 'cuenta' }, h('p', { text: `Cada poblado o ciudad nueva atrae 3 lobos. Una losa con ${TOMA} queda tomada: no da nada y a su alrededor no se construye. Quedan ${A.quedan} por llegar.` }),
      h('div.costa', {}, A.costa.map((c) => { const n = A.lobos[c], K = J.jug.flatMap((p, j) => p.mastines.filter((e) => BORDE[e].h.includes(c)).map((e) => asalto.fuerzaEn(P, j, e))).reduce((s, f) => s + f, 0) + (A.ajeno >= 0 && BORDE[A.ajeno].h.includes(c) ? 1 : 0); return h('div' + (n >= TOMA ? '.tomada' : ''), {}, h('span', { text: mayus(M.terreno(c)) }), h('span.pasitos', { role: 'img', 'aria-label': veces(n, 'lobo', 'lobos') }, Array.from({ length: TOMA }, (_, i) => h('i' + (i < n ? '.on' : '')))), h('small', { text: n >= TOMA ? 'Tomada' : K ? `${K} de defensa` : '' })); })),
      M.tabla([mayus(perros(P)), 'Lobos presos', 'Reales'], J.jug.slice(0, P.n).map((p) => [p, [String(p.mastines.length), String(p.presos), String(p.plata)]])),
      h('p.nota', { text: `Al acabar tu turno mueves a tus ${perros(P)}: ${TROTE} bordes, o ${CARRERA} si ${J.mur ? 'el guardia se queda dormido después' : 'pagas 1 de trigo'}. Si alrededor de una losa hay más defensa que lobos, los lobos caen presos. Cada ${por} presos valen 1 punto.` }));
  },
  // Al terminar el turno, cada mastín puede correr una vez
  fase: {
    async salida(M, j) {
      const P = M.P, J = M.J, L = asalto.moviles(P, j).filter((e) => asalto.destinos(P, j, e).length), debe = P.pregunta('nofin', j), suelto = L.length > 1 && L.includes(J.asalto.ajeno); if (!L.length) return { t: 'fin' }; const uno = J.mur ? 'guardia' : 'mastín', de = await M.elige('borde', L, 'este', { texto: debe ? `Saca del fortín a tus ${perros(P)}` : `Mueve a tus ${perros(P)}, si quieres`, nota: `${L.length > 1 ? `Elige cuál se mueve. Cada uno corre` : `Tu ${uno} corre`} ${TROTE} bordes, o ${CARRERA} ${J.mur ? 'si después se duerme' : 'por 1 de trigo'}.${suelto ? ' El que no es de nadie va el último: si lo mueves, los tuyos ya se quedan donde están.' : ''}`, boton: `Mover este ${uno}`, sin: debe ? '' : 'Terminar turno' }); if (de === null) return { t: 'fin' };
      const e = await M.elige('borde', asalto.destinos(P, j, de), J.mur ? 'guardia' : 'mastin', { texto: `Elige adónde corre el ${uno}`, nota: `Alrededor de una losa hace falta más defensa que lobos.${asalto.echables(P, j, de).length ? ' También puede quitarle el sitio a un guardia más débil.' : ''}`, cancela: true, de, boton: 'Correr aquí' }); return e === null ? null : { t: 'corre', de, e };
    },
  },
  decide: {
    async adiestra(M, j) { const e = await M.elige('borde', asalto.perrera(M.P), 'mastin', { texto: 'Pon tu mastín junto al fortín', nota: 'Al acabar el turno tendrá que salir a correr.', boton: 'Ponerlo aquí' }); return { t: 'elige', j, e }; },
    async veterano(M, j) { const e = await M.elige('borde', asalto.campo(M.P), 'mastin', { texto: 'Pon a tu mastín veterano donde quieras', nota: 'Vale cualquier borde libre de la isla.', boton: 'Ponerlo aquí' }); return { t: 'elige', j, e }; },
    async aparta(M, j, q) { const e = await M.elige('borde', asalto.alcance(M.P, q.e, TROTE), TROPA[q.x.n - 1], { texto: 'Un guardia más fuerte le quita el sitio al tuyo', nota: 'Se duerme. Elige a qué borde se va.', boton: 'Llevarlo aquí' }); return { t: 'elige', j, e }; },
    async orilla(M, j, q) { const h = await M.elige('losa', q.H, 'senuelo', { texto: 'Elige a qué losa llega el lobo', nota: `Ha salido un ${q.n}, que está en ${q.H.length} losas con los mismos lobos.`, boton: 'Que llegue aquí' }); return { t: 'elige', j, h }; },
    async cepo(M, j) { const A = M.J.asalto, x = await M.elige('losa', A.costa.filter((c) => A.lobos[c]), 'cepo', { texto: 'Elige dónde atrapas a un lobo', nota: 'Cuenta como preso tuyo.', boton: 'Atrapar aquí' }); return { t: 'elige', j, h: x }; },
    async senuelo(M, j, q) {
      const P = M.P, F = asalto.fuentes(P, q); let de = F[0]; if (de >= 0) de = await M.elige('losa', F, 'senuelo', { texto: q.k > 1 ? 'Elige de qué losa sale el primer lobo' : 'Elige de qué losa sale el lobo', nota: 'Seguirá al señuelo hasta otra losa de la costa.', boton: 'Sacar a este' });
      const a = await M.elige('losa', asalto.metas(P, q, de), 'senuelo', { texto: de < 0 ? 'Elige a qué losa llega un lobo nuevo' : '¿A qué losa lo llevas?', nota: 'Con 3 lobos, la losa queda tomada.', boton: 'Llevarlo aquí', cancela: F.length > 1 }); return a === null ? null : { t: 'elige', j, de, a };
    },
  },
  describe(M, tipo, id) {
    const P = M.P, J = M.J, A = J.asalto, S = M.sel; if (tipo === 'losa') { const n = A.lobos[id]; return n === undefined ? undefined : `${mayus(M.terreno(id))}: ${n >= TOMA ? 'tomada por 3 lobos' : n ? veces(n, 'lobo', 'lobos') : 'sin lobos'}`; }
    if (tipo !== 'borde' || !S || !['mastin', 'este', 'guardia', 'alista'].includes(S.pieza)) return; const L = BORDE[id].h.filter((c) => A.lobos[c] !== undefined), lobos = L.map((c) => `${M.terreno(c)} ${A.lobos[c] ? `con ${veces(A.lobos[c], 'lobo', 'lobos')}` : 'sin lobos'}`), otro = S.de >= 0 && S.de !== id && J.mur ? asalto.mastinEn(P, id) : -1, lejos = S.de >= 0 && otro < 0 && !asalto.alcance(P, S.de, TROTE).includes(id); return `${S.pieza === 'este' && id === A.ajeno ? 'El mastín sin dueño. ' : ''}${lobos.length ? `Junto a ${lista(lobos)}` : M.sitio('borde', id)}${otro >= 0 ? `. Aparta al guardia de ${J.jug[otro].nombre}` : lejos ? `. Lejos: ${J.mur ? 'se queda dormido' : 'cuesta 1 de trigo'}` : ''}`;
  },
  columnas(P, j) { const p = P.J.jug[j]; return [[mayus(perros(P)), p.mastines.length], ['Lobos presos', p.presos], ['Reales', p.plata]]; },
  puntos(P, j) { const n = Math.floor(P.J.jug[j].presos / (P.J.mur ? 3 : 2)); return [['Lobos presos', n], ['Edificios tomados', asalto.puntos(P, j) - n]]; },
  consejo(M, a, donde) {
    const J = M.J, q = J.espera?.[0]; if (a.t === 'corre') { if (M.sel?.pieza === 'este' && M.sel.ids.includes(a.de)) M.sel.fin(a.de); setTimeout(() => donde('borde', a.e), 60); return `Lleva un ${J.mur ? 'guardia' : 'mastín'} hasta aquí: ${ASALTO.describe({ P: M.P, J, terreno: (k) => M.terreno(k), sitio: (t, i) => M.sitio(t, i), sel: { pieza: 'mastin', de: -1 } }, 'borde', a.e).toLowerCase()}.`; }
    if (a.t === 'compra') return `Compra 1 de ${REC[a.r]} por 2 reales.`; if (a.t !== 'elige' || !['adiestra', 'veterano', 'cepo', 'senuelo', 'orilla'].includes(q?.que)) return; return q.que === 'orilla' ? `Que llegue a ${donde('losa', a.h).toLowerCase()}.` : q.que === 'cepo' ? `Atrapa al lobo de ${donde('losa', a.h).toLowerCase()}.` : q.que === 'senuelo' ? `${a.de >= 0 ? `Saca un lobo de ${M.terreno(a.de)}` : 'Trae un lobo'} y llévalo a ${M.terreno(a.a)}.` : `Pon el mastín aquí: ${donde('borde', a.e).toLowerCase()}.`;
  },
  narra: {
    ...NARRA_REALES,
    async desembarco(M, s, x) { M.E.ponAnadidos(!x.pr); const L = s.L.filter((q) => q.ok).map((q) => q.h), T = s.L.filter((q) => q.toma).map((q) => q.h); if (!L.length) { M.anota('Los lobos no encuentran sitio: sus losas ya están tomadas.'); return x.pausa(400); } M.toca('lobo'); M.E.brilla(L); const t = L.length === 1 ? `Llega un lobo a ${M.terreno(L[0])}` : `Llegan ${L.length} lobos: ${lista(L.map((c) => M.terreno(c)))}`; M.anota(t + '.'); M.avisa(t, { nota: T.length ? `${mayus(lista(T.map((c) => M.terreno(c))))} ${T.length > 1 ? 'quedan tomados y no dan' : 'queda tomado y no da'} nada hasta que los ${perros(M.P)} ${T.length > 1 ? 'los' : 'lo'} libren.` : '' }); if (T.length) M.anota(`Los lobos toman ${lista(T.map((c) => M.terreno(c)))}.`); M.pinta(); await x.pausa(T.length ? 1700 : 1200); },
    async mastin(M, s, x) { const g = M.E.piezas(M.J, !x.pr, () => M.toca('mastin')); if (s.j < 0) { M.anota('Un mastín sin dueño se suma: quien acaba su turno puede moverlo después de los suyos.'); return x.pausa(500); } M.anota(M.dice(s.j, s.c === 'veterano' ? 'Tu mastín veterano ya está en su puesto.' : 'Tu mastín espera en el fortín.', s.c === 'veterano' ? 'coloca a su mastín veterano.' : 'pone un mastín en el fortín.'), s.j); M.pinta(); if (!x.pr) await x.espera(g * 860 + 60); },
    async cepo(M, s, x) { M.E.ponAnadidos(!x.pr); M.toca('mastin'); const t = M.dice(s.j, `Atrapas a un lobo en ${M.terreno(s.h)}`, `atrapa a un lobo en ${M.terreno(s.h)}`); M.anota(t + '.', s.j); M.avisa(t, { j: s.j }); M.pinta(); await x.pausa(900); },
    async senuelo(M, s, x) { M.E.ponAnadidos(!x.pr); M.toca('lobo'); M.anota(s.de < 0 ? M.dice(s.j, `Traes un lobo a ${M.terreno(s.a)}.`, `trae un lobo a ${M.terreno(s.a)}.`) : M.dice(s.j, `Llevas un lobo de ${M.terreno(s.de)} a ${M.terreno(s.a)}.`, `lleva un lobo de ${M.terreno(s.de)} a ${M.terreno(s.a)}.`), s.j); M.pinta(); await x.pausa(900); },
    async corre(M, s, x) { const g = M.E.navega(s.j, s.de, s.e, () => M.toca('mastin'), ['mastin', ...TROPA]); if (!g) M.E.ponAnadidos(!x.pr); if (!x.pr) await x.espera((g || 0.8) * 860 + 40); M.E.piezas(M.J, !x.pr); const q = M.J.mur ? 'guardia' : 'mastín'; M.anota(s.echa === undefined ? M.dice(s.j, `Tu ${q} corre${s.trigo ? ' lejos, por 1 de trigo' : ''}.`, `mueve un ${q}${s.trigo ? ' y paga 1 de trigo' : ''}.`) : M.dice(s.j, `Tu guardia aparta a uno de ${M.J.jug[s.echa].nombre}.`, `aparta a un guardia ${s.echa === M.yo ? 'tuyo' : `de ${M.J.jug[s.echa].nombre}`}.`), s.j); M.pinta(); await x.pausa(s.echa === undefined ? 120 : 700); },
    async batalla(M, s, x) {
      M.toca('mastin'); M.E.brilla([s.h]); const G = Object.entries(s.presos).filter(([j]) => j >= 0), t = `Los ${perros(M.P)} libran ${M.terreno(s.h)}`; M.anota(`${t}: ${veces(s.w, 'lobo', 'lobos')} menos.`); for (const [j, n] of G) M.anota(M.dice(+j, `Apresas ${veces(n, 'lobo', 'lobos')}.`, `apresa ${veces(n, 'lobo', 'lobos')}.`), +j);
      M.avisa(t, { nota: G.length ? `Presos: ${lista(G.map(([j, n]) => `${+j === M.yo ? 'tú' : M.J.jug[j].nombre} ${n}`))}.` : '' }); if (!x.pr) await x.pausa(700); M.E.piezas(M.J, !x.pr); for (const b of s.bajas) M.anota(b.baja ? M.dice(b.j, 'Tu guardia baja un nivel en la pelea.', 've cómo su guardia baja un nivel.') : M.dice(b.j, `Tu ${M.J.mur ? 'guardia' : 'mastín'} cae en la pelea y vuelve a tu isla.`, `pierde un ${M.J.mur ? 'guardia' : 'mastín'} en la pelea.`), b.j); M.pinta(); await x.pausa(1300);
    },
  },
};

// ---------- camino de la feria ----------
const LUGAR = { feria: ['la feria', 'feria'], queseria: ['la quesería', 'quesería'], batan: ['el batán', 'batán'] }, GENERO = { queso: 'queso', manta: 'mantas', sal: 'sal', tinte: 'tintes' };
const al = (k) => (k === 'batan' ? 'al batán' : `a ${LUGAR[k][0]}`);
// Cruces a los que llega el carro en este turno: el camino con menos peaje y, a igualdad, el de menos pasos
export function rutas(P, j) {
  const J = P.J, S = J.salida, p = J.jug[j], v0 = p.carro.v, R = new Map(); if (J.fase !== 'salida' || !S || S.fin || !(v0 >= 0)) return R; const D = new Map([[v0 + '|0', 0]]), Q = [[0, 0, v0, []]];
  while (Q.length) {
    Q.sort((a, b) => a[0] - b[0]); const [mp, pe, v, L] = Q.shift(); if (D.get(v + '|' + pe) < mp) continue; if (v !== v0) { const r = R.get(v); if (!r || pe < r.peaje || (pe === r.peaje && mp < r.mp)) R.set(v, { mp, peaje: pe, L }); if (CRUCE[v].c) continue; }
    for (const e of CRUCE[v].e) { if (carretas.vedado(P, e)) continue; const w = otro(e, v), k = carretas.coste(P, j, e), n = mp + k.mp, q = pe + k.peaje; if (w === v0 || n > S.mp || q > p.plata || (D.get(w + '|' + q) ?? 1e9) <= n) continue; D.set(w + '|' + q, n); Q.push([n, q, w, [...L, w]]); }
  } return R;
}
const destino = (c) => (c.carga ? `Llevas ${GENERO[c.carga]} ${al(VA[c.carga])}.` : 'Vas de vacío: carga en la feria, la quesería o el batán.');
const CARRETAS = {
  terrenos: { feria: 'feria', queseria: 'quesería', batan: 'batán' },
  marcador: { rut: ['carro', 'entregas del carro', (P, j) => P.J.jug[j].carro.hechas] },
  siete: (M, j) => (j === M.yo ? ': mueves un lobo a otro camino.' : `: ${M.J.jug[j].nombre} mueve un lobo a otro camino.`),
  texto: (t) => (t === 'guardia' ? 'Mueve un lobo a otro borde. Si lo dejas en el camino de otra persona, le robas una carta. Se puede jugar antes de tirar los dados.' : ''),
  lleva: (t) => t === 'arre', puede: () => false, porQue: (M) => (M.J.jugada ? 'Ya has jugado una carta de desarrollo en este turno.' : 'Se juega al mover el carro, cuando acabas el turno.'), juega() {},
  oficios(M) { const p = M.J.jug[M.yo], N = CARROS[p.carro.nv + 1], no = M.noTurno(' '); return [{ k: 'carro', ic: 'carro', t: 'Carro', pasos: [p.carro.nv, 5], n: p.carro.carga ? GENERO[p.carro.carga] : '', voz: `nivel ${p.carro.nv}. ${destino(p.carro)}`, abre: true, si: !no && !!N && cabe(p.m, N.coste), no: '', f: () => CARRETAS.carro(M) }, OFICIO_REALES(M)]; },
  carro(M) {
    const J = M.J, p = J.jug[M.yo], c = p.carro, N = CARROS[c.nv + 1], no = M.noTurno('Podrás mejorarlo en tu turno.'), falta = N ? N.coste.map((n, r) => Math.max(0, n - p.m[r])) : [], por = no || (suma(falta) ? `Te falta ${M.pila(falta)}.` : '');
    const d = M.hoja({ titulo: 'Tu carro', clase: 'ancha' }, h('div.encargo', {}, c.carga ? icono(c.carga) : icono('carro'), h('p', {}, h('strong', { text: destino(c) }), ` ${veces(c.hechas, 'entrega')} hasta ahora: ${veces(c.hechas, 'punto')}.`)),
      h('div.tabla', {}, h('table', {}, h('thead', {}, h('tr', {}, ['Nivel', 'Pasos', 'Por entrega', 'Espanta lobos con', 'Cuesta'].map((t) => h('th', { text: t, scope: 'col' })))), h('tbody', {}, [1, 2, 3, 4, 5].map((n) => { const K = CARROS[n]; return h('tr' + (n === c.nv ? '.gana' : ''), {}, h('th', { text: String(n) + (n === 5 ? ' (+1 punto)' : ''), scope: 'row' }), h('td', { text: String(K.mp) }), h('td', { text: REAL(K.pago) }), h('td', { text: K.echa.length ? lista(K.echa.map(String)) : 'nada' }), h('td', {}, K.coste ? h('span.coste', {}, K.coste.flatMap((k, r) => Array.from({ length: k }, () => icono(REC[r])))) : 'ya lo tienes')); })))),
      h('p.nota', { text: 'El queso y las mantas van a la feria, la sal a la quesería y los tintes al batán. El carro se mueve al acabar tu turno.' }), N ? h('footer', {}, por ? h('small', { text: por }) : null, h('button.gordo.puede', { text: `Mejorar al nivel ${N ? c.nv + 1 : ''}`, prop: { disabled: !!por }, on: { click: () => { d.close(); M.envia({ t: 'mejoraCarro' }); } } })) : null);
  },
  fase: {
    async salida(M, j) {
      const P = M.P, J = M.J, S = J.salida, p = J.jug[j], c = p.carro, V = (M.viaje ||= []); while (V.length) { const v = V.shift(); if (carretas.pasos(P, j).some((q) => q.v === v)) return { t: 'rueda', v }; V.length = 0; }
      const R = rutas(P, j), L = carretas.molestos(P, j), mas = []; if (P.puedeCarta(j, 'arre') && (S.fin || S.mp < CARROS[c.nv].mp)) mas.push(['¡Arre! Otra vuelta', { t: 'arre' }]); if (!S.fin && !S.trigo && p.m[2]) mas.push([`Dar pienso (1 trigo: ${PIENSO} pasos más)`, { t: 'pienso' }]); if (L.length) mas.push(['Espantar a un lobo', 'lobo']); if (!R.size && !mas.length) return { t: 'fin' };
      const x = await M.elige('cruce', [...R.keys()], 'carro', { texto: S.fin ? 'Tu carro ha llegado' : `Mueve tu carro: ${S.mp === 1 ? 'queda' : 'quedan'} ${veces(S.mp, 'paso')}`, nota: S.fin ? destino(c) : `${destino(c)} Por camino, 1 paso; por el campo, 2.`, de: c.v, boton: 'Rodar aquí', sin: 'Terminar turno', mas });
      if (x === null) return { t: 'fin' }; if (x === 'lobo') return CARRETAS.espanta(M, j, L); if (typeof x === 'object') return x; const r = R.get(x); V.push(...r.L.slice(1)); return { t: 'rueda', v: r.L[0] };
    },
  },
  async espanta(M, j, L) {
    const P = M.P, E = CARROS[M.J.jug[j].carro.nv].echa, e = L.length > 1 ? await M.elige('borde', L, 'este', { texto: '¿A qué lobo espantas?', cancela: true, boton: 'Espantar a este' }) : L[0]; if (e === null) return null;
    const a = await M.elige('borde', carretas.sitiosLobo(P, e), 'lobo', { texto: '¿Adónde quieres que huya?', nota: `Tiras un dado: huye con ${E.length > 1 ? `${E.slice(0, -1).join(', ')} o ${E[E.length - 1]}` : `un ${E[0]}`}. Si no, se queda donde está.`, cancela: true, boton: 'Que huya aquí' }); return a === null ? null : { t: 'espanta', e, a };
  },
  decide: {
    async lobo(M, j, q) {
      const P = M.P, L = q.de || M.J.carretas.lobos, de = L.length > 1 ? await M.elige('borde', [...L], 'este', { texto: 'Elige qué lobo se mueve', nota: q.camino ? 'Irá a un borde sin camino.' : 'Si lo dejas en el camino de otra persona, le robas una carta.', boton: 'Mover este lobo' }) : L[0]; if (de === null) return null;
      const a = await M.elige('borde', carretas.sitiosLobo(P, de, q.camino), 'lobo', { texto: 'Elige adónde va el lobo', nota: 'Pasar por su borde costará 2 pasos más.', cancela: L.length > 1, boton: 'Llevarlo aquí' }); return a === null ? null : { t: 'elige', j, de, a };
    },
  },
  describe(M, tipo, id) {
    const P = M.P, J = M.J, S = M.sel, c = J.jug[M.yo].carro; if (tipo === 'cruce') { const k = carretas.lugar(P, id); if (S?.pieza !== 'carro') return k ? `En ${LUGAR[k][0]}` : undefined; const r = (S.rutas ||= rutas(P, M.yo)).get(id); if (!r) return; return `${k ? `${mayus(LUGAR[k][1])}: ${c.carga && VA[c.carga] === k ? `entregas ${GENERO[c.carga]} y cargas otra cosa` : c.carga ? `aquí no se entrega ${GENERO[c.carga]}` : `cargas ${CARGA[k].map((g) => GENERO[g]).join(' o ')}`}` : `Junto a ${junto(M, CRUCE[id].h)}`}. ${veces(r.mp, 'paso')}${r.peaje ? ` y ${REAL(r.peaje)} de peaje` : ''}`; }
    if (tipo === 'borde' && BORDE[id].c) return `En el acceso ${al(carretas.lugar(P, CRUCE[BORDE[id].a].c ? BORDE[id].a : BORDE[id].b))}`;
    if (tipo === 'borde' && ['lobo', 'este'].includes(S?.pieza)) { const d = P.duenoBorde(id); return M.sitio('borde', id) + (d < 0 ? ', sin camino' : d === M.yo ? ', en tu camino' : `, en el camino de ${J.jug[d].nombre}`); }
  },
  columnas(P, j) { const p = P.J.jug[j]; return [['Entregas', p.carro.hechas], ['Carro', `nivel ${p.carro.nv}`], ['Reales', p.plata]]; }, puntos(P, j) { const c = P.J.jug[j].carro; return [['Entregas', c.hechas], ['Carro de nivel 5', c.nv === 5 ? 1 : 0]]; },
  consejo(M, a, donde) {
    const J = M.J, q = J.espera?.[0], c = J.jug[M.yo].carro; if (a.t === 'elige' && q?.que === 'lobo') return M.sel?.pieza === 'este' ? `Mueve a este lobo: ${donde('borde', a.de).toLowerCase()}.` : `Lleva al lobo hasta aquí: ${donde('borde', a.a).toLowerCase()}.`;
    return { mejoraCarro: () => `Mejora tu carro al nivel ${c.nv + 1}.`, rueda: () => { const v = meta(M); return `Sigue ${v.t}: ${donde('cruce', v.v).toLowerCase()}.`; }, pienso: () => 'Da pienso a tu carnero: con 2 pasos más llegas mejor.', espanta: () => 'Intenta espantar al lobo que te corta el paso.', arre: () => 'Juega ¡Arre! y da otra vuelta.', compra: () => `Compra 1 de ${REC[a.r]} por 2 reales.` }[a.t]?.();
  },
  narra: {
    ...NARRA_REALES,
    async carro(M, s, x) { const g = M.E.piezas(M.J, !x.pr, () => M.toca('carro')); M.anota(M.dice(s.j, 'Tu carro sale de tu ciudad.', 'saca su carro a la puerta.'), s.j); if (!x.pr) await x.espera(g * 700); },
    async rueda(M, s, x) { M.toca('carro'); const g = M.E.navega(s.j, s.de, s.v, () => {}, ['carro']); const mas = x.S[x.i + 1]; if (!x.pr) await x.espera(g * (mas && mas.t !== 'plata' ? 860 : 620)); if (!M.viaje?.length) M.pinta(); },
    async reparto(M, s, x) { M.toca('premio'); const t = M.dice(s.j, `Entregas ${GENERO[s.c]} en ${LUGAR[s.k][0]}: 1 punto`, `entrega ${GENERO[s.c]} en ${LUGAR[s.k][0]}: 1 punto`); M.vuela(dibujo(s.c), M.centro(M.vec[s.j].e), arriba()); M.anota(t + '.', s.j); M.avisa(t, { j: s.j }); M.pinta(); await x.pausa(1200); },
    async carga(M, s, x) { M.E.piezas(M.J, !x.pr); M.toca('posa'); M.anota(M.dice(s.j, `Cargas ${GENERO[s.c]} en ${LUGAR[s.k][0]}. Va ${al(VA[s.c])}.`, `carga ${GENERO[s.c]} en ${LUGAR[s.k][0]}.`), s.j); if (s.j === M.yo) M.avisa(`Cargas ${GENERO[s.c]}`, { j: s.j, nota: `Va ${al(VA[s.c])}.` }); M.pinta(); await x.pausa(s.j === M.yo ? 1100 : 450); },
    async lobo(M, s, x) { M.E.ponAnadidos(!x.pr); M.toca('lobo'); M.anota(M.dice(s.j, `Llevas un lobo a otro borde: ${M.sitio('borde', s.a).toLowerCase()}.`, `lleva un lobo a otro borde: ${M.sitio('borde', s.a).toLowerCase()}.`), s.j); M.pinta(); await x.pausa(950); },
    async mejoraCarro(M, s, x) { M.E.piezas(M.J, !x.pr); M.toca('premio'); const t = M.dice(s.j, `Tu carro sube al nivel ${s.n}`, `mejora su carro al nivel ${s.n}`), K = CARROS[s.n]; M.anota(t + (s.n === 5 ? ': 1 punto.' : '.'), s.j); M.avisa(t, { j: s.j, nota: s.j === M.yo ? `Ahora da ${K.mp} pasos y cobra ${REAL(K.pago)} por entrega.` : '' }); M.pinta(); await x.pausa(900); },
    async pienso(M, s, x) { M.toca('lana'); M.anota(M.dice(s.j, `Das pienso: ${PIENSO} pasos más.`, `da pienso a su carnero: ${PIENSO} pasos más.`), s.j); M.pinta(); await x.pausa(350); },
    async espanta(M, s, x) { if (!x.pr) await M.E.tira([s.d, M.J.dados?.[1] || 1], (k) => M.toca('dado', k), 1); M.E.ponAnadidos(!x.pr); M.toca(s.ok ? 'lobo' : 'no'); const t = s.ok ? M.dice(s.j, `Sale un ${s.d}: el lobo huye`, `saca un ${s.d} y espanta al lobo`) : M.dice(s.j, `Sale un ${s.d}: el lobo no se mueve`, `saca un ${s.d} y el lobo no se mueve`); M.anota(t + '.', s.j); M.avisa(t, { j: s.j }); M.pinta(); await x.pausa(1000); },
  },
};
// Adónde conviene llevar el carro: su destino, si llega, o el cruce alcanzable más cercano a él
function meta(M) { const P = M.P, R = rutas(P, M.yo), c = P.J.jug[M.yo].carro, D = c.carga ? [VA[c.carga]] : ['feria', 'queseria', 'batan'], C = D.map((k) => carretas.centro(P, k)).filter((v) => v !== c.v), d = (v) => Math.min(...C.map((k) => Math.hypot(CRUCE[k].x - CRUCE[v].x, CRUCE[k].y - CRUCE[v].y))), v = [...R.keys()].filter((q) => !CRUCE[q].c || C.includes(q)).sort((a, b) => d(a) - d(b) || R.get(a).mp - R.get(b).mp)[0] ?? c.v; return { v, t: C.includes(v) ? 'hasta tu destino' : 'por aquí' }; }

export const MESAS_CAMINOS = { pesca: PESCA, rios: RIOS, caravanas: SAL, asalto: ASALTO, carretas: CARRETAS };
