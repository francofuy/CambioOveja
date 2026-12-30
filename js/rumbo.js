// «Rumbo incierto»: barcos que viajan, un mar por descubrir y hasta tres encargos del Consulado del Mar.
// Aquí un barco es una pieza que se mueve, no un tramo de ruta: por eso no se junta con «Mar abierto».
import { HEX, CRUCE, BORDE, VIAJES, trazaMapa, vecinosHex, otro } from './mapas.js';
import { da, COSTE, LIMITE, suma, cabe, dado, mezcla } from './base.js';
import { siembra } from './mar.js';
import { cobra, ACUNAR, abreBolsas } from './caminos.js';

export const ENCARGOS = ['calas', 'almadraba', 'ambar'], METAS = [8, 12, 15, 17];
export const BULTO = { familia: 2, atun: 2, tripulacion: 1, ambar: 1 }, BODEGA = 2;   // sitio que ocupa cada cosa, y sitio que hay en un barco o en una atarazana
export const PASOS = 4, REMO = 2, NAVES = 3, FAMILIAS = 2, TRIPULANTES = 9, CUADRILLA = 3, ATUNES = 6;
// Puntos según los pasos dados en cada encargo; quien va por delante lleva además el gallardete, que vale uno
export const PISTA = { calas: [0, 1, 1, 2, 2, 2, 3, 3], almadraba: [0, 1, 1, 2, 2, 2, 3, 3], ambar: [0, 1, 1, 2, 2, 3, 3] };
const CASA = { 4: ['bbbbpppttccmmm', [3, 3, 4, 4, 5, 6, 6, 8, 8, 9, 10, 10, 11, 11]], 3: ['bbbppttccmm', [3, 4, 5, 5, 6, 8, 8, 9, 9, 10, 11]] };
const LEJOS = [8, 5, 10, 4, 9, 6, 11, 3, 5, 9, 12, 8, 4, 10, 6, 2, 11, 9];   // números de las tierras por descubrir
const AMIGOS = { 4: ['viento', 'viento', 'polvora4', 'polvora5', 'trueque', 'trueque'], 3: ['viento', 'viento', 'polvora5', 'trueque'] };
const BANCOS = { 4: [[1], [2], [3], [4], [5], [6]], 3: [[1, 2], [3], [4, 5], [6]] };
export const encargosDe = (esc) => ENCARGOS.filter((k) => (esc?.rumbo ?? 'calas').split('+').includes(k));
export const peso = (L) => L.reduce((s, x) => s + BULTO[x], 0);

export const rumbo = {
  tablero(P, J, o, n) {
    const E = encargosDe(J.esc), N = n >= 4 ? 4 : 3, V = VIAJES[N][E.length], C = N === 4 ? 3 : 2; J.esc.rumbo = E.join('+'); J.celdas = V.celdas; trazaMapa(J.celdas);
    const L = V.letras, hex = L.map((l) => ({ t: { '.': 'mar', K: E.includes('almadraba') || E.includes('ambar') ? 'consulado' : 'mar', '?': 'niebla' }[l] || '', n: 0 })), casa = L.map((l, h) => (l === 'A' ? h : -1)).filter((h) => h >= 0), veces = o.tablero === 'azar' ? 1 : 40;
    // Cada mitad del mar esconde lo mismo: cinco o seis tierras, algo de agua y las losas de cada encargo
    const fondo = (i) => 'bptcm' + (N === 4 && !E.length ? 'tc'[i] + '.' : '') + (E.length < 3 || N === 3 ? '.' : '') + (N === 4 && E.length === 1 ? '.' : '') + E.map((k) => ({ calas: 'k', almadraba: 'z', ambar: 'a' }[k]).repeat(C)).join('');
    const lado = (s) => L.map((l, h) => (l === '?' && Math.sign(HEX[h].x) === s ? h : -1)).filter((h) => h >= 0), nums = mezcla(J, LEJOS.slice(0, [-1, 1].reduce((s, _, i) => s + fondo(i).replace(/[.za]/g, '').length, 0))); let k = 0;
    const G = [{ h: casa, tipos: CASA[N][0], nums: CASA[N][1] }, ...[-1, 1].map((s, i) => { const t = fondo(i), c = t.replace(/[.za]/g, '').length; k += c; return { h: lado(s), tipos: t, nums: nums.slice(k - c, k) }; })]; siembra(J, G, hex, veces); J.hex = hex; J.puertos = []; J.ladron = -1; J.corsario = -1;
    const R = J.rumbo = { encargos: E, casa, k: hex.findIndex((h) => h.t === 'consulado'), oculto: {}, calas: {}, aldeas: {}, bancos: {}, pista: {}, lider: {}, bandera: -1, trueques: 0, salvo: -1 }, A = mezcla(J, [...AMIGOS[N]]), B = mezcla(J, BANCOS[N].map((x) => [...x]));
    for (const h of G.slice(1).flatMap((g) => g.h)) { R.oculto[h] = hex[h]; hex[h] = { t: 'niebla', n: 0 }; const x = R.oculto[h]; if (x.t === 'cala') { R.calas[h] = { n: x.n, gente: [], hecha: false, quedan: [] }; x.n = 0; } if (x.t === 'aldea') R.aldeas[h] = { v: A.pop(), cofres: 0, amigos: [] }; if (x.t === 'atunes') R.bancos[h] = { d: B.pop(), hay: false }; }
    for (const e of E) { R.pista[e] = Array(n).fill(0); R.lider[e] = -1; } return true;
  },
  prepara(P) { const J = P.J; J.ladron = -1; J.meta = METAS[J.rumbo.encargos.length]; J.inicios = ['ciudad', 'poblado']; J.fletes = 1; J.sinRuta = true; J.mazo = [];
    // Entre dos, otros dos barrios ocupan sitio en la isla de casa: no juegan
    if (P.n === 2) { J.nj = 2; const libres = ['rojo', 'azul', 'crema', 'teja'].filter((c) => !J.jug.some((q) => q.color === c)); for (const i of [0, 1]) J.jug.push({ ...JSON.parse(JSON.stringify(J.jug[0])), nombre: ['El barrio de arriba', 'El barrio de abajo'][i], neutro: true, bot: true, color: libres[i] ?? 'crema' }); for (const k of J.rumbo.encargos) J.rumbo.pista[k].push(0, 0); }
    abreBolsas(P, 2); for (const p of J.jug) { p.naves = []; p.darsenas = {}; if (p.neutro) p.plata = 0; }
  },

  // ---------- consultas ----------
  esAtarazana: (P, j, v) => v in (P.J.jug[j].darsenas || {}),
  ocultas: (P, v) => CRUCE[v].h.filter((h) => h in P.J.rumbo.oculto),
  abre: (P, e) => [...new Set([...rumbo.ocultas(P, BORDE[e].a), ...rumbo.ocultas(P, BORDE[e].b)])],            // losas tapadas que tocan las puntas de un borde
  llena: (P, e) => P.J.jug.reduce((s, p) => s + p.naves.filter((x) => x.e === e).length, 0) >= 2,
  junto: (e, h) => HEX[h].v.includes(BORDE[e].a) || HEX[h].v.includes(BORDE[e].b),                                  // un barco está junto a una losa si una de sus puntas toca una esquina
  nave: (P, j, n) => P.J.jug[j].naves.find((x) => x.id === n),
  hueco: (L, k) => peso(L) + BULTO[k] <= BODEGA,
  // Piezas de un tipo que alguien tiene en juego: en barcos, en atarazanas, en calas y en aldeas
  usadas(P, j, k) { const p = P.J.jug[j], R = P.J.rumbo; let n = 0; for (const L of [...p.naves.map((x) => x.carga), ...Object.values(p.darsenas)]) n += L.filter((x) => x === k).length; if (k === 'tripulacion') { for (const c of Object.values(R.calas)) n += c.gente.filter((i) => i === j).length + c.quedan.filter((i) => i === j).length; for (const a of Object.values(R.aldeas)) n += a.amigos.filter((i) => i === j).length; } return n; },
  atunes: (P) => Object.values(P.J.rumbo.bancos).filter((b) => b.hay).length + P.J.jug.reduce((s, p) => s + [...p.naves.map((x) => x.carga), ...Object.values(p.darsenas)].flat().filter((x) => x === 'atun').length, 0),
  sitiosAtarazana(P, j) { const p = P.J.jug[j]; return Object.keys(p.darsenas).length >= LIMITE.ciudad ? [] : p.poblados.filter((v) => CRUCE[v].e.some((e) => P.agua(e)) && !P.pregunta('vedaAtarazana', j, v)); },
  // Un barco nuevo sale junto a una atarazana, nunca pegado a lo que está por descubrir
  sitiosNave(P, j) { const p = P.J.jug[j]; return p.naves.length >= NAVES ? [] : [...new Set(Object.keys(p.darsenas).flatMap((v) => CRUCE[v].e))].filter((e) => P.agua(e) && !rumbo.llena(P, e) && !rumbo.abre(P, e).length); },
  enCasa: (P, j, x) => [BORDE[x.e].a, BORDE[x.e].b].filter((v) => rumbo.esAtarazana(P, j, v)),                        // atarazanas propias junto a las que está un barco
  // Dónde se puede embarcar algo recién hecho: el muelle de una atarazana o un barco que esté a su lado
  sitiosCarga(P, j, k) { const p = P.J.jug[j]; if (rumbo.usadas(P, j, k) >= (k === 'familia' ? FAMILIAS : TRIPULANTES)) return []; return [...Object.keys(p.darsenas).filter((v) => rumbo.hueco(p.darsenas[v], k)).map((v) => ({ v: +v })), ...p.naves.filter((x) => rumbo.hueco(x.carga, k) && rumbo.enCasa(P, j, x).length).map((x) => ({ n: x.id }))]; },
  amigo: (P, j, v) => Object.values(P.J.rumbo.aldeas).filter((a) => a.amigos.includes(j) && a.v.startsWith(v)),
  velocidad: (P, j) => PASOS + rumbo.amigo(P, j, 'viento').length,
  acierta: (P, j) => [6, ...rumbo.amigo(P, j, 'polvora').map((a) => +a.v.slice(-1))].sort(),
  teme: (P, j) => { const J = P.J; return J.corsario >= 0 && J.rumbo.bandera !== j && J.rumbo.salvo !== J.ronda ? HEX[J.corsario].e : []; },     // bordes por los que hay que pagar al corsario
  mov: (P, n) => P.J.salida?.mov?.[n],
  // Bordes a los que llega un barco con los pasos que le quedan: distancia, borde anterior, losa que descubre y si paga al corsario
  alcance(P, j, n, tope) {
    const x = rumbo.nave(P, j, n), m = rumbo.mov(P, n), D = new Map(); if (!x || (tope === undefined && (!m || m.fin))) return D; const max = tope ?? m.mp, B = new Set(rumbo.teme(P, j)), plata = P.J.jug[j].plata, pagado = !!m?.peaje, cola = [x.e]; D.set(x.e, { d: 0, de: -1, h: -1, paga: false });
    while (cola.length) { const e = cola.shift(), c = D.get(e); if (c.d >= max || c.h >= 0) continue; for (const v of [BORDE[e].a, BORDE[e].b]) for (const k of CRUCE[v].e) { if (D.has(k) || !P.agua(k)) continue; const paga = c.paga || (!pagado && (B.has(k) || B.has(e))); if (paga && plata < 1) continue; const h = rumbo.abre(P, k)[0] ?? -1; D.set(k, { d: c.d + 1, de: e, h, paga }); cola.push(k); } }
    for (const [e, c] of D) c.vale = e !== x.e && !rumbo.llena(P, e); return D;
  },
  via(D, e) { const L = []; for (let k = e; D.get(k).de >= 0; k = D.get(k).de) L.unshift(k); return L; },
  // Lo que puede hacer un barco donde está
  fundables(P, j, x) { const p = P.J.jug[j]; return x.carga.includes('familia') && p.poblados.length < LIMITE.poblado ? [BORDE[x.e].a, BORDE[x.e].b].filter((v) => rumbo.fundable(P, j, v)) : []; },
  fundable: (P, j, v) => P.libre(v) && CRUCE[v].h.some((h) => P.firme(h)) && !P.pregunta('vedaPoblado', j, v, false),
  // Costados de la atarazana por los que puede salir el primer barco, y cruces donde cabe el edificio de un barrio que no juega
  gradas(P, j) { const L = CRUCE[+Object.keys(P.J.jug[j].darsenas)[0]].e.filter((e) => P.agua(e)), M = L.filter((e) => !rumbo.llena(P, e)); return M.length ? M : L; },
  balizas: (P, gran) => CRUCE.map((_, v) => v).filter((v) => P.libre(v) && CRUCE[v].h.some((h) => P.J.rumbo.casa.includes(h)) && (!gran || CRUCE[v].e.some((e) => P.agua(e)))),
  porTomar: (P, h) => { const R = P.J.rumbo; return !(h in R.oculto) && !R.calas[h].hecha && R.calas[h].gente.length < CUADRILLA; },        // cala que aún admite tripulaciones
  // El dado del mar solo se tira si puede traer algo: queda algún atún en la reserva y hay un caladero a la vista sin banco ni corsario
  oteable: (P) => { const J = P.J, R = J.rumbo; return J.fase === 'salida' && !!J.salida && !J.salida.oteado && R.encargos.includes('almadraba') && rumbo.atunes(P) < ATUNES && Object.keys(R.bancos).some((h) => !(h in R.oculto) && !R.bancos[h].hay && +h !== J.corsario); },
  desembarcos(P, j, x) { const R = P.J.rumbo; return x.carga.includes('tripulacion') ? [...Object.keys(R.calas).filter((h) => rumbo.porTomar(P, h)), ...Object.keys(R.aldeas).filter((h) => !(h in R.oculto) && !R.aldeas[h].amigos.includes(j) && R.aldeas[h].cofres)].map(Number).filter((h) => rumbo.junto(x.e, h)) : []; },
  recogidas(P, j, x) { const R = P.J.rumbo; return rumbo.hueco(x.carga, 'tripulacion') ? Object.keys(R.calas).map(Number).filter((h) => R.calas[h].quedan.includes(j) && rumbo.junto(x.e, h)) : []; },
  pescas(P, j, x) { const R = P.J.rumbo; return x.carga.length ? [] : Object.keys(R.bancos).map(Number).filter((h) => R.bancos[h].hay && rumbo.junto(x.e, h)); },
  entregable: (P, x) => P.J.rumbo.k >= 0 && x.carga.some((c) => c === 'atun' || c === 'ambar') && rumbo.junto(x.e, P.J.rumbo.k),
  retable(P, j, x) { const J = P.J, m = rumbo.mov(P, x.id); return J.fase === 'salida' && !!m && !m.movido && !m.probado && J.corsario >= 0 && J.rumbo.bandera !== j && rumbo.junto(x.e, J.corsario); },
  sitiosCorsario(P, j) { const J = P.J, R = J.rumbo, C = new Set(R.casa.flatMap((h) => vecinosHex[h])); return HEX.map((_, h) => h).filter((h) => (J.hex[h].t === 'mar' || J.hex[h].t === 'atunes') && !C.has(h) && !(h === J.corsario && R.bandera === j)); },
  presas: (P, j, h) => P.J.jug.map((_, i) => i).filter((i) => i !== j && P.J.jug[i].naves.some((x) => HEX[h].e.includes(x.e)) && (suma(P.J.jug[i].m) || P.J.jug[i].plata)),

  // ---------- ganchos ----------
  vedaLadron: () => true, vedaCiudad(P) { if (!P.con('murallas')) return true; },
  vedaPoblado(P, j, v, ini) {
    const J = P.J, R = J.rumbo; if (ini) return !CRUCE[v].h.some((h) => R.casa.includes(h)) || (J.paso < P.n && !CRUCE[v].e.some((e) => P.agua(e))) || undefined;
    if (rumbo.ocultas(P, v).length || CRUCE[v].h.some((h) => J.hex[h].t === 'cala' || (J.hex[h].t === 'aldea' && !R.aldeas[h].amigos.includes(j)))) return true;
  },
  vedaCamino(P, j, e) { const J = P.J, R = J.rumbo; if (rumbo.abre(P, e).length || BORDE[e].h.some((h) => J.hex[h].t === 'cala' || (J.hex[h].t === 'aldea' && !R.aldeas[h].amigos.includes(j)))) return true; },
  vedaGuardia: (P, j, v) => (rumbo.ocultas(P, v).length ? true : undefined),   // con «Murallas», nadie monta guardia ante lo desconocido
  tasa: () => 3,
  puntos(P, j) { const R = P.J.rumbo; return R.encargos.reduce((s, k) => s + PISTA[k][Math.min(R.pista[k][j] ?? 0, PISTA[k].length - 1)] + (R.lider[k] === j ? 1 : 0), 0); },
  trasPoblado(P, j, v, S, ini) {
    const J = P.J, p = J.jug[j]; if (!ini) return; const w = Math.floor(J.paso / P.n); if (!w) { p.darsenas[v] = []; S.push({ t: 'atarazana', j, v, ini }); }
    if (J.nj && (J.paso + 1) % P.n === 0) for (const i of [0, 1]) P.pide((J.primero + (w ? 1 - i : i)) % P.n, 'baliza', { k: P.n + i, gran: !w });   // entre dos, tras cada vuelta se colocan los edificios de los barrios
  },
  sinTrazo: () => true,   // primero todos los edificios; los caminos y los barcos, en una vuelta aparte
  vueltaInicio(P, j, w) { const J = P.J, p = J.jug[j]; if (w >= J.inicios.length) J.ultimo = p.poblados[0] ?? p.ciudades.find((v) => !(v in p.darsenas)); },
  trasTrazo(P, j, e, S, ini) { if (ini) P.pide(j, 'grada'); }, quieto: () => true,   // con el camino puesto falta elegir por dónde sale el primer barco
  iniciaTurno(P) { P.J.rumbo.trueques = 0; },
  // El filón paga dos reales por casa; y quien no ha recibido nada, cobra uno de consuelo
  reparto(P, n, S) {
    const J = P.J; if (n === 7) return; const paga = new Map(); J.hex.forEach((h, i) => { if (h.t === 'filon' && h.n === n) for (const v of HEX[i].v) { const d = P.duenoCruce(v); if (d >= 0 && d < P.n) paga.set(d, (paga.get(d) || 0) + 2); } });
    for (const j of P.enOrden()) if (paga.has(j)) cobra(P, j, paga.get(j), S, 'filon'); else if (!J.cobro?.includes(j)) cobra(P, j, 1, S, 'consuelo');
  },
  trasSiete(P) { P.pide(P.J.turno, 'corsario'); return true; },
  // Al acabar de construir se mueven los barcos
  salida(P, j) { const J = P.J, p = J.jug[j]; if (!p.naves.length) return; J.salida = { mov: Object.fromEntries(p.naves.map((x) => [x.id, rumbo.fresco(P, j)])) }; return true; },
  fresco: (P, j) => ({ mp: rumbo.velocidad(P, j), lana: false, peaje: false, movido: false, probado: false, fin: false }),
  andar: (P, j) => rumbo.velocidad(P, j),
  // Con los barcos ya quietos se cobran las calas que han caído en este turno, y puede que con eso se gane
  finTurno(P, j, S) { const J = P.J, C = J.rumbo.calas; J.salida = null; for (const h of Object.keys(C).map(Number)) if (!C[h].hecha && C[h].gente.length >= CUADRILLA) rumbo.limpia(P, h, S); P.mira(S); },

  // ---------- lo que pasa en el mar ----------
  descubre(P, j, h, S, solo) {
    const J = P.J, R = J.rumbo, x = R.oculto[h]; delete R.oculto[h]; J.hex[h] = x; S.push({ t: 'descubre', j, h, tipo: x.t, n: x.n, solo: !!solo, d: R.bancos[h]?.d, v: R.aldeas[h]?.v }); if (x.t === 'aldea') R.aldeas[h].cofres = P.n; if (solo) return;
    const r = da(x.t); if (r >= 0) P.recibe(j, r, 1, S, h); else cobra(P, j, 2, S, 'hallazgo'); P.avisa('trasDescubre', j, h, x.t, S); rumbo.cerradas(P, S);
  },
  // Una losa tapada a la que ya no llega el agua por ninguna punta se da la vuelta sola, para no dejar costas sin poder usarse
  cerradas(P, S) { const J = P.J, R = J.rumbo; for (const h of Object.keys(R.oculto).map(Number)) if (!HEX[h].v.some((v) => CRUCE[v].e.some((e) => P.agua(e) || BORDE[e].h.some((k) => k !== h && k in R.oculto)))) rumbo.descubre(P, -1, h, S, true); },
  avanza(P, j, k, S, por) {
    const R = P.J.rumbo, T = PISTA[k], de = R.lider[k]; if (R.pista[k][j] >= T.length - 1) { S.push({ t: 'encargo', j, k, n: R.pista[k][j], por, pts: 0, tope: true }); return; }   // en la última casilla ya no se avanza
    const n = ++R.pista[k][j]; S.push({ t: 'encargo', j, k, n, por, pts: T[n] - T[n - 1] }); if (de !== j && (de < 0 || n > R.pista[k][de])) { R.lider[k] = j; S.push({ t: 'gallardete', j, k, de }); }
  },
  // Una cala con tres tripulaciones se cobra al acabar el turno: 2 reales y un paso para cada persona que ha ido. Luego cada una tira un dado y le suma
  // sus tripulaciones: la que más saca da otro paso y devuelve una de las suyas. Si empatan, quien más haya puesto; y si no, vuelven a tirar
  limpia(P, h, S) {
    const J = P.J, C = J.rumbo.calas[h], n = (i) => C.gente.filter((x) => x === i).length, L = P.enOrden().filter(n), tiros = []; C.hecha = true; J.hex[h] = { t: 'filon', n: C.n }; S.push({ t: 'limpia', h, n: C.n, L });
    for (const i of L) { cobra(P, i, 2, S, 'cala'); rumbo.avanza(P, i, 'calas', S, 'cala'); }
    let T = L; while (T.length > 1) { const Q = T.map((j) => ({ j, d: dado(J), k: n(j) })), x = Math.max(...Q.map((q) => q.d + q.k)), A = Q.filter((q) => q.d + q.k === x), k = Math.max(...A.map((q) => q.k)); tiros.push(Q); T = A.filter((q) => q.k === k).map((q) => q.j); }
    const cap = T[0]; C.gente.splice(C.gente.indexOf(cap), 1); C.quedan = C.gente; C.gente = []; S.push({ t: 'capitan', j: cap, h, tiros }); rumbo.avanza(P, cap, 'calas', S, 'capitan');
  },
  varaderos: (P, j) => rumbo.sitiosAtarazana(P, j), vara(P, j, v, S) { const p = P.J.jug[j]; p.poblados.splice(p.poblados.indexOf(v), 1); p.ciudades.push(v); p.darsenas[v] = []; S.push({ t: 'atarazana', j, v }); P.avisa('trasCiudad', j, v, S); return true; },   // un poblado pasa a atarazana
  saquea(P, j, de, S) { const J = P.J; if (suma(J.jug[de].m)) { J.vuelve = J.fase; P.roba(j, de, S); } else if (J.jug[de].plata) { cobra(P, de, -1, S, 'corsario'); cobra(P, j, 1, S, 'corsario'); } },

  elige: {
    // El costado de la atarazana por el que sale el primer barco, con una familia a bordo. Con eso acaba la colocación de quien lo elige
    grada(P, q, a, { S, p, no, listo }) { if (!rumbo.gradas(P, q.j).includes(a.e)) no('sitio'); listo(); p.naves.push({ id: 0, e: a.e, carga: ['familia'] }); S.push({ t: 'bota', j: q.j, n: 0, e: a.e, carga: ['familia'], ini: true }); P.siguienteInicio(S); },
    // El edificio de un barrio que no juega
    baliza(P, q, a, { J, S, no, listo }) { if (!rumbo.balizas(P, q.gran).includes(a.v)) no('sitio'); listo(); const p = J.jug[q.k]; if (q.gran) { p.ciudades.push(a.v); p.darsenas[a.v] = []; S.push({ t: 'ciudad', j: q.k, v: a.v, ini: true, neutro: true }, { t: 'atarazana', j: q.k, v: a.v, ini: true, neutro: true }); } else { p.poblados.push(a.v); S.push({ t: 'poblado', j: q.k, v: a.v, ini: true, neutro: true }); } },
    // Colocar el corsario propio donde se quiera, lejos de casa, y robar a quien tenga un barco a su lado
    corsario(P, q, a, { J, S, no, listo }) {
      if (!rumbo.sitiosCorsario(P, q.j).includes(a.h)) no('sitio'); const V = rumbo.presas(P, q.j, a.h); if (V.length && !q.todos && !V.includes(a.de)) no('a quién'); listo(); J.corsario = a.h; J.rumbo.bandera = q.j; S.push({ t: 'corsario', j: q.j, h: a.h });
      const b = J.rumbo.bancos[a.h]; if (b?.hay) { b.hay = false; S.push({ t: 'espantada', h: a.h }); } for (const de of q.todos ? V : V.length ? [a.de] : []) rumbo.saquea(P, q.j, de, S);
    },
  },

  acciones: {
    ...ACUNAR,
    atarazana(P, a, { J, S, j, p, no, paga }) { if (J.fase !== 'jugar' || !P.puedePagar(j, 'atarazana')) no('faltan recursos'); if (!rumbo.sitiosAtarazana(P, j).includes(a.v)) no('sitio'); paga(P.precio(j, 'atarazana')); rumbo.vara(P, j, a.v, S); },
    nave(P, a, { J, S, j, p, no, paga }) { if (J.fase !== 'jugar' || !cabe(p.m, COSTE.nave)) no('faltan recursos'); if (!rumbo.sitiosNave(P, j).includes(a.e)) no('sitio'); paga(COSTE.nave); let id = 0; while (p.naves.some((x) => x.id === id)) id++; p.naves.push({ id, e: a.e, carga: [] }); S.push({ t: 'bota', j, n: id, e: a.e, carga: [] }); },
    familia(P, a, x) { rumbo.embarca(P, a, x, 'familia', 'familia'); }, tripula(P, a, x) { rumbo.embarca(P, a, x, 'tripulacion', 'tripula'); },
    // Una carta por un real, una vez por turno y por cada aldea de trueque amiga
    trueque(P, a, { J, S, j, p, no }) { const R = J.rumbo; if (J.fase !== 'jugar' || R.trueques >= rumbo.amigo(P, j, 'trueque').length || !(p.m[a.r] > 0)) no('trueque'); R.trueques++; p.m[a.r]--; J.banco[a.r]++; S.push({ t: 'vende', j, r: a.r, n: 1 }); cobra(P, j, 1, S, 'trueque'); },
    // Tirar carga por la borda o retirar un barco entero: vuelve a la reserva
    suelta(P, a, { J, S, j, p, no }) { if (J.fase !== 'jugar' && J.fase !== 'salida') no('fase'); if (a.k === 'barco') { const i = p.naves.findIndex((x) => x.id === a.n); if (i < 0) no('barco'); const [x] = p.naves.splice(i, 1); if (J.salida) delete J.salida.mov[x.id]; S.push({ t: 'vara', j, n: x.id, e: x.e, carga: x.carga }); return; } const L = a.v !== undefined ? p.darsenas[a.v] : rumbo.nave(P, j, a.n)?.carga, i = L ? L.indexOf(a.k) : -1; if (i < 0) no('carga'); L.splice(i, 1); S.push({ t: 'suelta', j, k: a.k, n: a.n, v: a.v }); },
    // Navegar por una lista de bordes seguidos. Descubrir una losa acaba el viaje
    boga(P, a, { J, S, j, p, no }) {
      const x = rumbo.nave(P, j, a.n), m = rumbo.mov(P, a.n); if (J.fase !== 'salida' || !x || !m || m.fin || !a.via?.length) no('barco'); let e = x.e, mp = m.mp, h = -1, paga = false; const B = new Set(rumbo.teme(P, j));
      a.via.forEach((k, i) => { if (h >= 0 || mp < 1 || k === e || !P.agua(k) || ![BORDE[e].a, BORDE[e].b].some((v) => CRUCE[v].e.includes(k))) no('rumbo'); if (!m.peaje && (B.has(k) || B.has(e))) paga = true; mp--; e = k; h = rumbo.abre(P, k)[0] ?? -1; }); if (e === x.e || rumbo.llena(P, e) || (paga && p.plata < 1)) no('destino');
      const de = x.e; x.e = e; m.mp = mp; m.movido = true; S.push({ t: 'boga', j, n: a.n, de, via: [...a.via], e }); if (paga) { m.peaje = true; cobra(P, j, -1, S, 'corsario'); if (J.rumbo.bandera >= 0) S.push({ t: 'tributo', j, a: J.rumbo.bandera }); } if (h >= 0) { m.mp = 0; m.fin = true; rumbo.descubre(P, j, h, S); }
    },
    rema(P, a, { J, S, j, p, no, paga }) { const m = rumbo.mov(P, a.n); if (J.fase !== 'salida' || !m || m.fin || m.lana || !p.m[1]) no('remos'); paga([0, 1, 0, 0, 0]); m.lana = true; m.mp += REMO; S.push({ t: 'rema', j, n: a.n }); },
    // Pasar carga entre un barco y la atarazana que tiene al lado: se dice cómo queda cada uno
    estiba(P, a, { J, S, j, p, no }) { const x = rumbo.nave(P, j, a.n), D = p.darsenas[a.v]; if (J.fase !== 'salida' || !x || !D || !rumbo.enCasa(P, j, x).includes(a.v)) no('muelle'); const A = [...x.carga, ...D].sort().join(), B = [...a.bodega, ...a.muelle].sort().join(); if (A !== B || peso(a.bodega) > BODEGA || peso(a.muelle) > BODEGA) no('carga'); x.carga = [...a.bodega]; p.darsenas[a.v] = [...a.muelle]; S.push({ t: 'estiba', j, n: a.n, v: a.v, bodega: a.bodega, muelle: a.muelle }); },
    funda(P, a, { J, S, j, p, no }) { const x = rumbo.nave(P, j, a.n); if (J.fase !== 'salida' || !x || !rumbo.fundables(P, j, x).includes(a.v)) no('sitio'); p.naves.splice(p.naves.indexOf(x), 1); delete J.salida.mov[a.n]; p.poblados.push(a.v); S.push({ t: 'funda', j, n: a.n, e: x.e, v: a.v }, { t: 'poblado', j, v: a.v, mar: true }); P.avisa('trasPoblado', j, a.v, S, false); },
    desembarca(P, a, { J, S, j, p, no }) {
      const x = rumbo.nave(P, j, a.n), R = J.rumbo; if (J.fase !== 'salida' || !x || !rumbo.desembarcos(P, j, x).includes(a.h)) no('desembarco'); const quita = () => x.carga.splice(x.carga.indexOf('tripulacion'), 1), A = R.aldeas[a.h];
      if (A) { quita(); A.amigos.push(j); A.cofres--; x.carga.push('ambar'); const m = J.salida.mov; if (A.v === 'viento') for (const k in m) if (!m[k].fin) m[k].mp++; S.push({ t: 'amistad', j, h: a.h, v: A.v, n: a.n }); return; }
      const C = R.calas[a.h], n = Math.min(x.carga.filter((k) => k === 'tripulacion').length, CUADRILLA - C.gente.length, a.k || 9); for (let i = 0; i < n; i++) { quita(); C.gente.push(j); } S.push({ t: 'desembarca', j, h: a.h, k: n, n: a.n, van: C.gente.length });   // con tres cae, pero no se cobra hasta acabar el turno
    },
    recoge(P, a, { J, S, j, p, no }) { const x = rumbo.nave(P, j, a.n); if (J.fase !== 'salida' || !x || !rumbo.recogidas(P, j, x).includes(a.h)) no('recogida'); const C = J.rumbo.calas[a.h]; let n = 0; while (rumbo.hueco(x.carga, 'tripulacion') && C.quedan.includes(j)) { C.quedan.splice(C.quedan.indexOf(j), 1); x.carga.push('tripulacion'); n++; } S.push({ t: 'recoge', j, n: a.n, h: a.h, k: n }); },
    // El dado del mar: una vez por turno, y nunca con un barco a medio viaje. El que ya haya salido se queda donde está
    otea(P, a, { J, S, j, no }) {
      if (!rumbo.oteable(P)) no('dado del mar'); const R = J.rumbo, d = dado(J), h = Object.keys(R.bancos).map(Number).find((k) => R.bancos[k].d.includes(d)), B = R.bancos[h], por = h in R.oculto ? 'tapado' : B.hay ? 'lleno' : h === J.corsario ? 'corsario' : ''; J.salida.oteado = true; for (const m of Object.values(J.salida.mov)) if (m.movido) m.fin = true;
      if (!por) B.hay = true; S.push({ t: 'cardumen', j, d, h: por ? -1 : h, por });
    },
    iza(P, a, { J, S, j, no }) { const x = rumbo.nave(P, j, a.n); if (J.fase !== 'salida' || !x || !rumbo.pescas(P, j, x).includes(a.h)) no('pesca'); J.rumbo.bancos[a.h].hay = false; x.carga.push('atun'); S.push({ t: 'iza', j, n: a.n, h: a.h }); },
    entrega(P, a, { J, S, j, no }) { const x = rumbo.nave(P, j, a.n); if (J.fase !== 'salida' || !x || !rumbo.entregable(P, x)) no('entrega'); const L = x.carga.filter((c) => c === 'atun' || c === 'ambar'); x.carga = x.carga.filter((c) => c !== 'atun' && c !== 'ambar'); S.push({ t: 'entregas', j, n: a.n, L }); for (const c of L) rumbo.avanza(P, j, c === 'atun' ? 'almadraba' : 'ambar', S, 'entrega'); },
    // Plantar cara al corsario con un barco que aún no se ha movido: si el dado acierta, se va y entra el propio
    reta(P, a, { J, S, j, no }) { const x = rumbo.nave(P, j, a.n); if (!x || !rumbo.retable(P, j, x)) no('corsario'); const d = dado(J), ok = rumbo.acierta(P, j).includes(d); J.salida.mov[a.n].probado = true; S.push({ t: 'reta', j, n: a.n, d, ok, a: J.rumbo.bandera }); if (ok) { J.rumbo.bandera = -1; J.corsario = -1; P.pide(j, 'corsario'); } },
  },
  embarca(P, a, { J, S, j, p, no, paga }, k, que) { if (J.fase !== 'jugar' || !cabe(p.m, COSTE[que])) no('faltan recursos'); if (!rumbo.sitiosCarga(P, j, k).some((s) => (a.v !== undefined ? s.v === a.v : s.n === a.n))) no('sitio'); paga(COSTE[que]); (a.v !== undefined ? p.darsenas[a.v] : rumbo.nave(P, j, a.n).carga).push(k); S.push({ t: 'embarca', j, k, v: a.v, n: a.n }); },

  // ---------- pistas para los rivales ----------
  valorCruce(P, j, v) {
    const J = P.J; if (J.fase !== 'inicio') return 0; const D = Object.keys(J.rumbo.oculto); if (J.paso >= P.n || !D.length) return 0; return 2.4 - Math.min(...D.map((h) => Math.hypot(HEX[h].x - CRUCE[v].x, HEX[h].y - CRUCE[v].y))) * 0.8;
  },
};
