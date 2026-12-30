// «Mar abierto»: barcos, corsario, ríos de oro, islas por estrenar y tierras ocultas por la niebla.
// Cada escenario es un mapa propio con alguna regla añadida.
import { HEX, CRUCE, BORDE, MAPA, PLANOS, trazaMapa, vecinosHex, orilla, islas, otro } from './mapas.js';
import { da, COSTE, LIMITE, PUNTO, pips, suma, azar, dado, mezcla, cabe } from './base.js';

const LETRA = { b: 'bosque', p: 'pasto', t: 'trigal', c: 'cerro', m: 'monte', d: 'desierto', o: 'oro', '.': 'mar', k: 'cala', a: 'aldea', z: 'atunes' }, SIN = new Set(['desierto', 'mar', 'aldea', 'atunes']);   // losas sin número
const FUERA = { '.': 'mar', '?': 'niebla', f: 'islote', t: 'telar', d: 'desierto' };
const NORMAL = [6, 8, 5, 9, 4, 10, 3, 11, 5, 9, 6, 8, 4, 10, 2, 12, 3, 11, 5, 9, 4, 10, 3, 11, 6, 8], MANSO = [5, 9, 4, 10, 3, 11, 8, 6, 10, 4, 12, 2];
const SEIS = [[8, 5, 10, 3, 9, 12], [6, 9, 4, 11, 5, 2], [8, 9, 4, 11, 5, 12], [6, 5, 10, 3, 9, 2]];
// meta: puntos para ganar; premio: puntos por estrenar isla; inicio: islas donde se empieza; tipos: terrenos de cada isla (letras del mapa)
export const ESCENAS = {
  costas: { meta: 14, premio: 2, inicio: 'A', tipos: { 4: { A: 'bbbbppppttttcccmmmd', islotes: 'oobptccmm' }, 3: { A: 'bbbppptttccmmd', islotes: 'oobptcm' } } },
  archipielago: { meta: 13, premio: 2, inicio: 'ABCD', tipos: { 4: { A: 'bptcmb', B: 'bptcmp', C: 'bptcmt', D: 'bptcmm', islotes: 'oo' }, 3: { A: 'bptcmb', B: 'bptcmp', C: 'bptcmt', islotes: 'o' } } },
  niebla: { meta: 12, premio: 0, inicio: 'AB', tipos: { 4: { A: 'bbppttccm', B: 'bbppttcmm', oculto: 'oobbppttccmm....' }, 3: { A: 'bbpttcm', B: 'bpptccm', oculto: 'oobbppttcmm....' } } },
  dunas: { meta: 14, premio: 2, inicio: 'A', tipos: { 4: { A: 'bbbbppppttttcccmmm', x: 'obtcm', islotes: 'obptcm' }, 3: { A: 'bbbppptttccmmm', x: 'otcm', islotes: 'obptc' } } },
  faros: { meta: 13, premio: 0, inicio: 'A', tipos: { 4: { A: 'bbbbppppttttcccmmmd' }, 3: { A: 'bbbppptttccmmd' } } },
  telares: { meta: 14, premio: 0, inicio: 'AB', tipos: { 4: { A: 'bbppttccmm', B: 'bbppttccmm' }, 3: { A: 'bbppttcm', B: 'bpptccmm' } } },
  obras: { meta: 10, premio: 1, inicio: 'A', tipos: { 4: { A: 'bbbbbppppttttt'.concat('cccmmm'), islotes: 'oocmb' }, 3: { A: 'bbbppptttcccmm', islotes: 'oobpm' } } },
  nidos: { meta: 10, premio: 0, inicio: 'A', tipos: { 4: { A: 'bbbbppppttttcccmmm' }, 3: { A: 'bbbpppptttccmmm' } } },
  mundo: { meta: 12, premio: 1, inicio: '', tipos: { 4: { todo: 'bbbbbpppppttttt'.concat('ccccmmmmood', '.'.repeat(18)) }, 3: { todo: 'bbbbppppttttcccmmmood'.concat('.'.repeat(16)) } } },
};
// Grandes obras: requisito para empezarla y coste de cada uno de sus cuatro niveles
const casaEn = (P, j, V) => V.some((v) => P.duenoCruce(v) === j);
export const OBRAS = {
  fanal: { coste: [0, 0, 3, 0, 2], pide: (P, j) => P.J.puertos.some((u) => [BORDE[u.e].a, BORDE[u.e].b].some((v) => P.J.jug[j].ciudades.includes(v))) && P.J.jug[j].largo >= 5 },
  acueducto: { coste: [3, 1, 1, 0, 0], pide: (P, j) => casaEn(P, j, P.J.mar.estrecho) },
  jardines: { coste: [1, 0, 1, 3, 0], pide: (P, j) => casaEn(P, j, P.J.mar.yermo) },
  mirador: { coste: [0, 0, 1, 1, 3], pide: (P, j) => P.J.jug[j].ciudades.length > 0 && P.puntos(j) >= 6 },
  lonja: { coste: [1, 3, 0, 1, 0], pide: (P, j) => P.J.jug[j].ciudades.length >= 2 },
};
export const NIVELES_OBRA = 4, TELAS = 5, RESERVA = 10, BARRICADAS = 3;
const TALLERES = [3, 4, 5, 6, 8, 9, 10, 11];   // los números de los ocho talleres
// Rutas de «Nidos»: [columna de la escala, hacia dónde cae el poblado de salida, por qué lado se rodea]. Cada cual tiene la suya y no se cruzan
const RUTAS = { 4: [[-2.5, 0.5, -1], [2.5, -0.5, 1], [-0.5, -0.5, -1], [0.5, 0.5, 1]], 3: [[-2, 0.5, -1], [2, -0.5, 1], [0, 0.5, 1]] };
const cruz = (u, y) => CRUCE.findIndex((c) => Math.hypot(c.x / MAPA.f - u * Math.sqrt(3), c.y / MAPA.f - y) < 0.2), une2 = (a, b) => CRUCE[a].e.find((e) => otro(e, a) === b);

// Reparte terrenos y números en cada grupo sin que se toquen dos rojos (6 u 8) ni dos números iguales
export function siembra(J, G, hex, veces) {
  const rojo = (h) => hex[h].n === 6 || hex[h].n === 8, mal = (h) => (hex[h].n ? vecinosHex[h].reduce((s, o) => s + (rojo(h) && rojo(o) ? 1 : 0) + (hex[h].n === hex[o].n ? 1 : 0), rojo(h) && (hex[h].t === 'oro' || (J.mar?.esc === 'obras' && vecinosHex[h].some((o) => hex[o].t === 'desierto'))) ? 1 : 0) : 0), todas = G.flatMap((g) => g.h);
  let mejor = null, nota = 1e9;
  for (let i = 0; i < veces * 4 && (i < veces || !mejor); i++) {
    for (const g of G) { const t = mezcla(J, [...g.tipos]), n = mezcla(J, [...g.nums]); let k = 0; g.h.forEach((h, q) => { const T = LETRA[t[q]]; hex[h] = { t: T, n: SIN.has(T) ? 0 : n[k++] }; }); }
    for (let v = 0; v < 400; v++) {
      const L = todas.filter((h) => mal(h)); if (!L.length) break; const a = L[Math.floor(azar(J) * L.length)], g = G.find((q) => q.h.includes(a)), C = g.h.filter((h) => h !== a && hex[h].n), b = C[Math.floor(azar(J) * C.length)]; if (b === undefined) continue;
      const antes = mal(a) + mal(b); [hex[a].n, hex[b].n] = [hex[b].n, hex[a].n]; if (mal(a) + mal(b) > antes) [hex[a].n, hex[b].n] = [hex[b].n, hex[a].n];
    }
    let x = todas.reduce((s, h) => s + mal(h), 0) * 50; const S = [0, 0, 0, 0, 0], N = [0, 0, 0, 0, 0]; for (const h of todas) { const r = da(hex[h].t); if (r >= 0) { S[r] += pips(hex[h].n); N[r]++; } for (const o of vecinosHex[h]) if (r >= 0 && hex[h].t === hex[o].t) x += 0.7; }
    const med = suma(S) / Math.max(1, suma(N)); S.forEach((p, r) => { if (N[r]) x += (p / N[r] - med) ** 2 * 4; }); CRUCE.forEach((c) => { const s = c.h.reduce((q, k) => q + pips(hex[k].n), 0); if (s > 11) x += (s - 11) * 0.8; });
    if (x < nota) { nota = x; mejor = todas.map((h) => ({ ...hex[h] })); if (veces === 1 && x < 50) break; }
  }
  todas.forEach((h, i) => { hex[h] = mejor[i]; });
}
// Puertos repartidos por la orilla de las islas de salida, sin compartir cruce y mirando a mar abierto
export function puertos(J, grupos, hex, total, veta) {
  const V = grupos.map((g) => orilla(new Set(g))[0]), largo = V.reduce((s, L) => s + L.length, 0), tipos = mezcla(J, [0, 1, 2, 3, 4, ...Array(Math.max(0, total - 5)).fill(-1)]), L = []; let quedan = total;
  V.forEach((E, i) => {
    const n = i === V.length - 1 ? quedan : Math.round(total * E.length / largo); quedan -= n; const N = E.length, off = Math.floor(azar(J) * N), puestos = [];
    const vale = (k) => { const e = E[((k % N) + N) % N]; return !veta?.(e) && BORDE[e].h.every((h) => hex[h].t !== 'niebla') && BORDE[e].h.filter((h) => hex[h].t !== 'mar').length < 2 && !puestos.some((q) => { const d = Math.abs(((k - q) % N + N) % N); return Math.min(d, N - d) < 2; }); };
    for (let c = 0; c < n; c++) { const k0 = off + Math.round(c * N / n); for (let d = 0; d < N; d++) { const k = [k0 + d, k0 - d].find(vale); if (k !== undefined) { puestos.push(((k % N) + N) % N); break; } } }
    puestos.forEach((k) => L.push(E[k]));
  });
  return L.map((e, i) => ({ e, t: tipos[i % tipos.length] }));
}

export const mar = {
  tablero(P, J, o, n) {
    const id = J.esc.mar in ESCENAS ? J.esc.mar : 'costas', E = ESCENAS[id], N = n >= 4 ? 4 : 3, plano = PLANOS[id][N], T = E.tipos[N], L = plano.letras; J.esc.mar = id; J.celdas = plano.celdas; trazaMapa(J.celdas);
    const hex = L.map((l) => ({ t: FUERA[l] || '', n: 0 })), M = J.mar = { esc: id, premio: E.premio, inicio: [], movido: false }, de = (f) => L.map((l, h) => (f(l) ? h : -1)).filter((h) => h >= 0), G = [], veces = o.tablero === 'azar' ? 1 : 40;
    const nums = (k, lista) => lista.slice(0, k), seis = mezcla(J, [0, 1, 2, 3]); let q = 0; M.v = 2;
    if (id === 'mundo') G.push({ h: de(() => true), tipos: T.todo, nums: nums(T.todo.replace(/[.d]/g, '').length, NORMAL) });
    for (const l of ['A', 'B', 'C', 'D', 'x']) if (T[l]) { const h = de((x) => x === l), k = T[l].replace(/d/g, '').length; G.push({ h, tipos: T[l], nums: id === 'archipielago' ? SEIS[seis[q++]] : id === 'telares' ? (k === 10 ? [6, 8, 5, 9, 4, 10, 3, 11, 12, 2] : l === 'A' ? [6, 8, 5, 9, 4, 10, 3, 12] : [6, 8, 5, 9, 4, 10, 11, 2]) : l === 'x' ? nums(k, MANSO) : id === 'niebla' && l === 'B' ? nums(k, [8, 6, 9, 5, 10, 4, 11, 3, 12]) : nums(k, NORMAL) }); }
    if (T.islotes) { const h = de((x) => /\d/.test(x)); G.push({ h, tipos: T.islotes, nums: nums(h.length, MANSO) }); }
    if (T.oculto) { const h = de((x) => x === '?'); G.push({ h, tipos: T.oculto, nums: nums(T.oculto.replace(/\./g, '').length, MANSO) }); }
    siembra(J, G, hex, veces); J.hex = hex; if (id === 'obras') mar.lindes(J, L); if (id === 'nidos') mar.montaNidos(J, L, n, N);
    if (T.oculto) { M.oculto = {}; for (const h of de((x) => x === '?')) { M.oculto[h] = hex[h]; hex[h] = { t: 'niebla', n: 0 }; } }
    // Regiones: con qué isla cuenta cada hexágono a la hora de estrenarla
    M.isla = id === 'mundo' ? islas((h) => P.firme(h)).map((k) => (k < 0 ? '' : String(k))) : L.map((l, h) => (P.firme(h) && l !== 'd' ? l : ''));
    if (E.inicio) M.inicio = [...E.inicio];
    const casa = id === 'mundo' ? Object.values(M.isla.reduce((g, k, h) => { if (k !== '') (g[k] ??= []).push(h); return g; }, {})).filter((g) => g.length > 3) : ['A', 'B', 'C', 'D'].map((l) => de((x) => x === l || (l === 'A' && x === 'd' && id !== 'dunas'))).filter((g) => g.length);
    J.puertos = id === 'faros' ? [] : puertos(J, casa, hex, N === 4 ? 9 : 8, id === 'obras' ? (e) => [BORDE[e].a, BORDE[e].b].some((v) => M.cerrado.includes(v)) : id === 'nidos' ? (e) => M.nidos.some((R) => [BORDE[e].a, BORDE[e].b].some((v) => v === R.s || v === R.p)) : undefined);
    if (id === 'faros') mar.esconde(J, casa[0], de((x) => x === 'f')); if (id === 'telares') mar.talleres(J, de((x) => x === 't'));
    J.ladron = id === 'nidos' ? -1 : hex.findIndex((h) => (id === 'telares' ? h.n === 12 : h.t === 'desierto')); if (id === 'archipielago') J.ladron = hex.findIndex((h, i) => h.t === 'oro' && /\d/.test(L[i]));
    const lejos = hex.map((h, i) => (h.t === 'mar' ? [i, vecinosHex[i].filter((k) => hex[k].t === 'mar').length + azar(J) * 0.4] : null)).filter(Boolean).sort((x, y) => y[1] - x[1]); J.corsario = id === 'nidos' ? M.vuelta[M.paso] : id === 'obras' || !lejos.length ? -1 : lejos[0][0];
    return true;
  },
  // «Faros»: 18 hallazgos en los tres bordes de cada islote que más lejos quedan de la isla grande. Seis son carteles de muelle, ocho valen un punto y cuatro son cartas
  esconde(J, isla, F) {
    const x = isla.reduce((s, h) => s + HEX[h].x, 0) / isla.length, y = isla.reduce((s, h) => s + HEX[h].y, 0) / isla.length, R = mezcla(J, [-1, 0, 1, 2, 3, 4]), C = mezcla(J, ['carta', 'carta', 'carta', 'carta', 'punto', 'punto']); J.mar.premios = {};
    F.forEach((h, i) => { const E = [...HEX[h].e].sort((a, b) => Math.hypot(BORDE[b].x - x, BORDE[b].y - y) - Math.hypot(BORDE[a].x - x, BORDE[a].y - y)), L = mezcla(J, [E[1], E[2]]); [[E[0], { q: 'muelle', r: R[i] }], [L[0], { q: 'punto' }], [L[1], { q: C[i] }]].forEach(([e, q]) => { J.mar.premios[e] = { ...q, h }; }); });
  },
  // «Telares»: en cada islote, un taller al norte y otro al sur, con su número y cinco rollos. Los rojos no comparten islote
  talleres(J, T) { const M = J.mar; let z; do z = mezcla(J, [...TALLERES]); while (T.some((_, i) => z[2 * i] + z[2 * i + 1] === 14 && Math.abs(z[2 * i] - 7) === 1)); M.aldeas = T.flatMap((h, i) => [1, 4].map((k, q) => ({ v: HEX[h].v[k], h, n: z[2 * i + q], q: TELAS }))); M.reserva = RESERVA; },
  // «Obras»: el estrecho es el único borde de mar con tierra de la isla grande en las dos puntas; el yermo, los cruces entre el desierto y lo demás
  lindes(J, L) {
    const M = J.mar, A = (h) => L[h] === 'A', agua = (h) => L[h] === '.', e = BORDE.findIndex((b) => b.h.length === 2 && b.h.every(agua) && [b.a, b.b].every((v) => CRUCE[v].h.some(A))); M.estrecho = [BORDE[e].a, BORDE[e].b]; M.yermo = CRUCE.map((_, v) => v).filter((v) => CRUCE[v].h.some(A) && CRUCE[v].h.some((h) => L[h] === 'd'));
    M.cerrado = [...new Set([...M.yermo, ...M.estrecho, ...M.estrecho.flatMap((v) => CRUCE[v].v)])];   // aquí no se empieza
  },
  // «Nidos»: a cada cual le toca un poblado en la costa, una ruta de ocho barcos, una escala a mitad de camino y su nido al final. La flota da vueltas entre medias
  montaNidos(J, L, n, N) {
    const M = J.mar, fila = (y, a, b) => HEX.map((h, i) => [i, h.x / MAPA.f / Math.sqrt(3), h.y / MAPA.f]).filter(([, x, q]) => Math.abs(q - y) < 0.2 && x > a - 0.1 && x < b + 0.1).sort((p, q) => p[1] - q[1]).map((p) => p[0]), W = N === 4 ? 3.5 : 3;
    HEX.map((h, i) => [i, h.x]).filter(([i]) => /[12]/.test(L[i])).sort((a, b) => a[1] - b[1]).forEach(([i]) => { const uno = L[i] === '1', k = HEX.filter((h, q) => L[q] === L[i] && h.x < HEX[i].x - 0.1).length; J.hex[i] = { t: uno ? 'monte' : 'oro', n: uno ? [6, 8][k % 2] : [4, 10][k % 2] }; });
    M.nidos = RUTAS[N].slice(0, n).map(([x, d, s]) => { const V = [[x + d, -1], [x, -0.5], [x, 0.5], [x + s / 2, 1], [x + s / 2, 2], [x, 2.5], [x, 3.5], [x + s / 2, 4], [x + s / 2, 5]].map(([a, b]) => cruz(a, b)); return { s: V[0], p: V[1], m: V[5], v: V[8], e: V.slice(1).map((v, k) => une2(V[k], v)), b: BARRICADAS }; });
    M.vuelta = [...fila(3, -9, 9), ...fila(1.5, W, W), ...fila(0, -9, 9).reverse(), ...fila(1.5, -W, -W)]; M.paso = M.vuelta.length - 1;
  },
  prepara(P, o, n) {
    const J = P.J, E = ESCENAS[J.mar.esc]; J.meta = E.meta; J.nuevos = []; J.jug.forEach((p) => { p.barcos = []; p.islotes = []; p.casa = []; });
    if (J.mar.esc === 'telares') { J.sinRuta = true; J.inicios.push('poblado'); J.jug.forEach((p) => { p.telas = 0; p.telares = []; }); }
    if (J.mar.esc === 'faros') J.jug.forEach((p) => { p.faros = 0; p.muelles = []; }); if (J.mar.esc === 'obras') J.jug.forEach((p) => { p.obra = null; p.nivel = 0; });
    if (J.mar.nidos) { J.sinRuta = J.sinGuardia = true; J.jug.forEach((p, j) => { const N = J.mar.nidos[j]; p.guerra = []; p.poblados.push(N.s); p.barcos.push(N.e[0]); }); J.mazo = n >= 4 ? J.mazo.map((c) => (PUNTO.includes(c) ? 'guardia' : c)) : J.mazo.filter((c) => !PUNTO.includes(c)); }   // entre cuatro, las cartas de punto hacen de guardias; entre menos, se quitan
  },
  // Las cuatro cartas de los islotes se apartan del mazo al empezar
  empieza(P) { const J = P.J; J.nuevos = []; if (J.mar.premios && J.mazo.length) for (const e in J.mar.premios) { const q = J.mar.premios[e]; if (q.q === 'carta') q.c = J.mazo.pop(); } },

  // ---------- Dónde se puede ----------
  sitios(P, j, sin = -1) {
    if (P.J.mar.nidos) { const e = P.J.fase === 'inicio' || sin >= 0 || !mar.salva(P, j) ? undefined : mar.rutaDe(P, j)[P.J.jug[j].barcos.length]; return e === undefined ? [] : [e]; }   // una sola ruta, siempre por delante
    const J = P.J, p = J.jug[j]; if (p.barcos.length - (sin >= 0 ? 1 : 0) >= LIMITE.barco) return []; const B = J.corsario >= 0 ? new Set(HEX[J.corsario].e) : new Set(), vale = (e) => P.duenoBorde(e) < 0 && P.agua(e) && !B.has(e) && !P.pregunta('vedaBarco', j, e);
    if (J.fase === 'inicio') return J.ultimo < 0 ? [] : CRUCE[J.ultimo].e.filter(vale); const V = J.asalto ? mar.vivos(P, j, sin) : null, une = (v) => { if (V && !V.has(v)) return false; const d = P.duenoCruce(v); if (d >= 0) return d === j; return !P.corta(j, v) && CRUCE[v].e.some((e) => e !== sin && p.barcos.includes(e)); };
    return BORDE.map((_, e) => e).filter((e) => e !== sin && vale(e) && (une(BORDE[e].a) || une(BORDE[e].b)));
  },
  // Con «Lobos en la costa», una ruta solo crece o cambia mientras llegue a algún edificio propio que no esté tomado
  vivos(P, j, sin = -1) { const p = P.J.jug[j], V = new Set(), cola = [...p.poblados, ...p.ciudades].filter((v) => !P.pregunta('tomado', v)); while (cola.length) { const v = cola.pop(); if (V.has(v)) continue; V.add(v); for (const e of CRUCE[v].e) if (e !== sin && p.barcos.includes(e)) cola.push(otro(e, v)); } return V; },
  // Barcos del extremo de una ruta abierta: se puede mover uno por turno, si no es de este turno ni lo retiene el corsario
  sueltos(P, j) {
    const J = P.J, p = J.jug[j]; if (J.movido || J.fase !== 'jugar' || J.mar.nidos) return []; const T = new Set((J.mar.aldeas || []).map((a) => a.v)), B = J.corsario >= 0 ? new Set(HEX[J.corsario].e) : new Set();   // una ruta que llega a un taller queda cerrada
    return p.barcos.filter((e) => !J.nuevos.includes(e) && !B.has(e) && [BORDE[e].a, BORDE[e].b].some((v) => P.duenoCruce(v) !== j && !CRUCE[v].e.some((k) => k !== e && p.barcos.includes(k)) && !T.has(v) && !P.pregunta('ancla', j, v)) && (!J.asalto || mar.vivos(P, j).has(BORDE[e].a)) && mar.sitios(P, j, e).length);
  },
  region: (P, v) => [...new Set(CRUCE[v].h.map((h) => P.J.mar.isla[h]).filter((k) => k !== ''))],
  estrena(P, j, v) { const M = P.J.mar, p = P.J.jug[j], R = mar.region(P, v); return M.premio && R.length && !R.some((k) => p.casa.includes(k)) ? R.filter((k) => !p.islotes.includes(k)) : []; },
  // ---------- «Nidos» ----------
  rutaDe: (P, j) => P.J.mar.nidos?.[j]?.e || [],
  salva: (P, j) => !P.pregunta('tomado', P.J.mar.nidos[j]?.s),   // con «Lobos en la costa», nada zarpa de un poblado tomado
  armable: (P, j) => { const p = P.J.jug[j]; return p.barcos.length > p.guerra.length && mar.salva(P, j); },
  // Pasa a ser de guerra el barco sin armar más cercano al poblado de salida, como en la edición de 2025. En la de 2015 era el más adelantado: con ella se pierden primero los armados y, sin más guardias en el mazo, la partida se puede quedar sin salida
  arma(P, j, S) { const p = P.J.jug[j], e = p.barcos.find((x) => !p.guerra.includes(x)); if (e === undefined) return; p.guerra.push(e); S.push({ t: 'armar', j, e, n: p.guerra.length }); },
  usaGuardia(P, j, S) { if (!P.J.mar.nidos) return; mar.arma(P, j, S); return true; },
  vedaCarta(P, j, t) { if (t === 'guardia' && P.J.mar.nidos && !mar.armable(P, j)) return true; },
  // Antes de repartir, la flota avanza lo que diga el dado más bajo y ataca a quien tenga algo en la costa donde se para
  suceso(P, n, S) {
    const J = P.J, M = J.mar; if (!M.nidos || J.corsario < 0) return; const d = Math.min(J.dados[0], J.dados[1]), via = Array.from({ length: d }, (_, k) => M.vuelta[(M.paso + k + 1) % M.vuelta.length]); M.paso = (M.paso + d) % M.vuelta.length; J.corsario = M.vuelta[M.paso]; S.push({ t: 'flota', d, via, h: J.corsario }); const V = HEX[J.corsario].v;
    for (const j of P.enOrden()) {
      const p = J.jug[j]; if (!V.some((v) => P.duenoCruce(v) === j)) continue; const f = p.guerra.length, x = { t: 'incursion', j, d, f, r: f > d ? 'gana' : f < d ? 'pierde' : 'igual' }; S.push(x); if (f > d) P.pideOro(j, 1); if (f >= d) continue; x.m = p.m.map(() => 0);
      for (let q = 1 + p.ciudades.length; q > 0 && suma(p.m); q--) { let k = Math.floor(azar(J) * suma(p.m)), r = 0; while (k >= p.m[r]) k -= p.m[r++]; p.m[r]--; J.banco[r]++; x.m[r]++; }
    }
  },
  trasSiete(P, S) { if (P.J.mar.nidos) { P.aRobar(P.J.turno, S); return true; } },
  robables(P, j) { if (P.J.mar.nidos) return P.enOrden().filter((i) => i !== j && suma(P.J.jug[i].m) && !P.pregunta('intocable', i)); },

  // ---------- Lo que no se puede ----------
  // Dónde cabe un cartel de muelle: en la costa, junto a un edificio propio y sin tocar otro puerto ni compartir su mar
  amarres(P, j) {
    const J = P.J, p = J.jug[j], lleno = new Set(J.puertos.flatMap((u) => [BORDE[u.e].a, BORDE[u.e].b])), mares = new Set(J.puertos.flatMap((u) => BORDE[u.e].h.filter((h) => !P.firme(h))));
    return [...new Set([...p.poblados, ...p.ciudades].flatMap((v) => CRUCE[v].e))].filter((e) => P.tierra(e) && P.agua(e) && ![BORDE[e].a, BORDE[e].b].some((v) => lleno.has(v)) && !BORDE[e].h.some((h) => mares.has(h)) && !P.pregunta('vedaPuerto', e));
  },
  amarra(P, j) { const p = P.J.jug[j]; if (p.muelles?.length && !P.J.espera.some((q) => q.que === 'amarre' && q.j === j) && mar.amarres(P, j).length) P.pide(j, 'amarre', { r: p.muelles[0] }); },
  vedaCamino(P, j, e) { const M = P.J.mar; if (M.nidos && !BORDE[e].h.some((h) => M.isla[h] === 'A')) return true; },
  vedaBarco(P, j, e) { if (P.J.mar.nidos && mar.sitios(P, j)[0] !== e) return true; },
  vedaLadron(P, h) { const M = P.J.mar; if (M.nidos || (M.premios && !P.J.hex[h].n && P.J.hex[h].t !== 'salina')) return true; },   // con los faros, el ladrón no vuelve al desierto
  vedaCorsario(P) { const J = P.J, M = J.mar; if (M.nidos || M.esc === 'obras' || mar.sinCorsario(P, J.turno)) return true; },   // con los telares, solo lo mueve quien comercia con algún taller
  sinCorsario(P, j) { const J = P.J; if (J.mar.aldeas && !J.jug[j].telares.length) return true; },
  vedaPoblado(P, j, v, inicio) { const J = P.J, M = J.mar; if (inicio && M.cerrado?.includes(v)) return true; if (M.nidos) { const N = M.nidos[j]; if (!CRUCE[v].h.some((h) => M.isla[h] === 'A') && v !== N?.m) return true; if (N?.b && J.jug[j].poblados.length >= LIMITE.poblado - 1) return true; } if (inicio && (CRUCE[v].h.some((h) => J.hex[h].t === 'niebla') || (M.inicio.length && !CRUCE[v].h.some((h) => M.inicio.includes(M.isla[h]))))) return true; },
  victimasMar(P, j, h) { return h < 0 ? [] : [...new Set(HEX[h].e.map((e) => P.J.jug.findIndex((p) => p.barcos.includes(e))))].filter((d) => d >= 0 && d !== j && (suma(P.J.jug[d].m) > 0 || P.J.jug[d].telas > 0)); },
  trazosLibres(P, j) { return P.J.jug[j].barcos.length < LIMITE.barco ? mar.sitios(P, j).length : 0; },
  puntos(P, j) { const p = P.J.jug[j]; return p.islotes.length * P.J.mar.premio + (p.faros || 0) + Math.floor((p.telas || 0) / 2); },
  // Con las grandes obras y los nidos no basta con los puntos
  aunNo(P, j) { const J = P.J, p = J.jug[j]; if (J.mar.esc === 'obras' && !(p.nivel > 0 && J.jug.every((q, i) => i === j || !(q.nivel >= p.nivel)))) return true; if (J.mar.nidos && J.mar.nidos[j]?.b !== 0) return true; },
  gana(P, j) { return P.J.mar.esc === 'obras' && P.J.jug[j].nivel >= NIVELES_OBRA ? true : undefined; },

  // ---------- Lo que pasa después de construir ----------
  trasPoblado(P, j, v, S, ini) {
    const J = P.J, p = J.jug[j], M = J.mar; if (ini) { for (const k of mar.region(P, v)) if (!p.casa.includes(k)) p.casa.push(k); return; }
    for (const k of mar.estrena(P, j, v)) { p.islotes.push(k); S.push({ t: 'islote', j, v, n: M.premio }); } mar.amarra(P, j);
  },
  trasTrazo(P, j, e, S) {
    const J = P.J, M = J.mar, p = J.jug[j], es = p.barcos.includes(e);
    if (M.oculto) for (const v of [BORDE[e].a, BORDE[e].b]) for (const h of CRUCE[v].h) if (M.oculto[h]) { const x = J.hex[h] = M.oculto[h]; delete M.oculto[h]; S.push({ t: 'descubre', j, h, tipo: x.t, n: x.n }); P.avisa('trasDescubre', j, h, x.t, S); const r = da(x.t); if (r >= 0) P.recibe(j, r, 1, S, h); else if (x.t === 'oro') P.pideOro(j, 1, h); }
    if (!es) return;
    // Lo que haya en ese borde del islote es para el primer barco que llegue
    const q = M.premios?.[e]; if (q) {
      delete M.premios[e]; if (q.q === 'punto') p.faros++; S.push({ t: 'premio', j, e, h: q.h, q: q.q, r: q.r });
      if (q.q === 'muelle') { p.muelles.push(q.r); mar.amarra(P, j); } else if (q.c) { p.cartas.push({ t: q.c, r: J.ronda }); S.push({ t: 'compra', j, c: q.c, de: 'islote' }); P.avisa('trasCompra', j, q.c, S); } else if (q.q === 'carta' && J.mur?.mazos.some((m) => m.length)) P.pide(j, 'mazo');
    }
    for (const a of M.aldeas || []) if ((a.v === BORDE[e].a || a.v === BORDE[e].b) && !p.telares.includes(a.v)) { p.telares.push(a.v); S.push({ t: 'telar', j, v: a.v, n: a.n }); if (a.q > 0) { a.q--; p.telas++; S.push({ t: 'tela', j, v: a.v, quedan: a.q }); } }
  },
  // Sale el número de un taller: un rollo por persona. Si no le llega para todas, el resto sale de la reserva; si no le queda ninguno, no hay reparto
  reparto(P, n, S) { const J = P.J, M = J.mar; for (const a of M.aldeas || []) if (a.n === n && a.q > 0) for (const j of P.enOrden()) if (J.jug[j].telares.includes(a.v)) { const suyo = a.q > 0; if (suyo) a.q--; else if (M.reserva > 0) M.reserva--; else continue; J.jug[j].telas++; S.push({ t: 'tela', j, v: a.v, quedan: a.q, reserva: !suyo }); } },
  // El corsario se lleva una carta o un rollo de tela, a elección de quien lo mueve
  antesRobo(P, j, de, S) { const J = P.J, q = J.jug[de]; if (!J.enMar || !['ladron', 'robar'].includes(J.fase) || !(q.telas > 0)) return; J.fase = J.vuelve; if (suma(q.m)) P.pide(j, 'botin', { de }); else mar.quitaTela(P, j, de, S); return true; },
  quitaTela(P, j, de, S) { P.J.jug[de].telas--; P.J.jug[j].telas++; S.push({ t: 'roboTela', j, de }); },
  // La temporada de los telares se acaba cuando solo quedan tres talleres con tela: gana quien más puntos tenga
  finTurno(P, j, S) {
    const J = P.J, M = J.mar; if (!M.aldeas || M.aldeas.filter((a) => a.q > 0).length > 3) return;
    const O = J.jug.map((_, i) => i).sort((a, b) => P.puntos(b) - P.puntos(a) || J.jug[b].telas - J.jug[a].telas || a - b); J.gana = O[0]; J.fase = 'fin'; J.cola = []; S.push({ t: 'victoria', j: O[0], por: 'telares' });
  },

  elige: {
    amarre(P, q, a, { J, S, p, no, listo }) { if (!mar.amarres(P, q.j).includes(a.e)) no('sitio'); listo(); const t = p.muelles.shift(); J.puertos.push({ e: a.e, t }); S.push({ t: 'amarre', j: q.j, e: a.e, r: t }); P.avisa('trasAmarre', q.j, S); mar.amarra(P, q.j); },
    botin(P, q, a, { J, S, no, listo }) { if (a.tela !== true && a.tela !== false) no('botín'); listo(); if (a.tela) mar.quitaTela(P, q.j, q.de, S); else { J.vuelve = J.fase; P.robaCarta(q.j, q.de, S); } },
    mazo(P, q, a, { J, S, no, listo }) { if (!J.mur.mazos[a.g]?.length) no('mazo'); listo(); P.mods.find((m) => m.saca && m.erige).saca(P, q.j, a.g, S); },
  },
  acciones: {
    barco(P, a, { J, S, j, p, no, paga }) {
      const ini = J.fase === 'inicio', gratis = J.fase === 'caminos'; if (ini ? J.ultimo < 0 : !gratis && J.fase !== 'jugar') no('fase'); if (!ini && !gratis && !cabe(p.m, COSTE.barco)) no('faltan recursos'); if (!mar.sitios(P, j).includes(a.e)) no('sitio');
      if (!ini && !gratis) paga(COSTE.barco); p.barcos.push(a.e); if (!ini) J.nuevos.push(a.e); S.push({ t: 'barco', j, e: a.e }); P.trazado(j, a.e, S, ini, gratis);
    },
    mueve(P, a, { J, S, j, p, no }) {
      if (J.fase !== 'jugar') no('fase'); if (!mar.sueltos(P, j).includes(a.de)) no('ese barco no se puede mover'); if (!mar.sitios(P, j, a.de).includes(a.e)) no('sitio');
      p.barcos.splice(p.barcos.indexOf(a.de), 1, a.e); J.movido = true; S.push({ t: 'mueve', j, de: a.de, e: a.e }); P.avisa('trasMover', j, a.de, a.e, S); P.repasaRuta(S); P.avisa('trasTrazo', j, a.e, S, false);
    },
    corsario(P, a, { J, S, j, no }) { if (J.fase !== 'ladron') no('fase'); if (J.hex[a.h]?.t !== 'mar' || a.h === J.corsario || P.pregunta('vedaCorsario', a.h)) no('sitio'); J.corsario = a.h; J.enMar = true; S.push({ t: 'corsario', j, h: a.h }); P.aRobar(j, S); },
    // Una gran obra por persona. Primero se elige, gratis, una de las que quedan y cuyo requisito se cumple: ya es solo suya. Después se paga nivel a nivel
    obra(P, a, { J, S, j, p, no, paga }) {
      if (J.mar.esc !== 'obras' || J.fase !== 'jugar') no('fase'); const k = p.obra || a.o, O = OBRAS[k]; if (!O || (!p.obra && J.jug.some((q) => q.obra === k)) || ((!p.obra || J.asalto) && !O.pide(P, j))) no('esa obra no');
      if (!p.obra) { p.obra = k; S.push({ t: 'obra', j, o: k, n: 0 }); return; } if (p.nivel >= NIVELES_OBRA) no('ya está terminada'); if (!cabe(p.m, O.coste)) no('faltan recursos'); paga(O.coste); p.nivel++; S.push({ t: 'obra', j, o: k, n: p.nivel });
    },
    // Asalto al nido propio, cuando la ruta ya llega. Con más barcos de guerra que puntos en el dado cae una barricada; si empatan se pierde el primer barco, y si no, los dos primeros. Después acaba el turno
    asalta(P, a, { J, S, j, p, no }) {
      if (J.fase !== 'jugar') no('fase'); if (!mar.asaltables(P, j).length) no('nido'); const N = J.mar.nidos[j], d = dado(J), f = p.guerra.length, x = { t: 'asalto', j, v: N.v, d, f, r: 'cae' }; S.push(x);
      if (f > d) { x.quedan = --N.b; if (!N.b) { x.r = 'toma'; p.poblados.push(N.v); if (J.mar.nidos.every((q) => !q.b)) { J.corsario = -1; S.push({ t: 'corsario', j, h: -1, fuera: true }); } } }
      else { x.r = f === d ? 'empata' : 'pierde'; x.quedan = N.b; x.E = p.barcos.splice(f === d ? -1 : -2); p.guerra = p.guerra.filter((e) => !x.E.includes(e)); }
      P.mira(S); if (J.fase !== 'fin') P.cierra(j, S, no);
    },
  },
  asaltables(P, j) { const N = P.J.mar.nidos?.[j]; return N?.b && P.J.jug[j].barcos.length >= N.e.length ? [N.v] : []; },

  // ---------- Pistas para los rivales automáticos ----------
  valorCruce(P, j, v) { const J = P.J, M = J.mar; if (j < 0) return 0; if (J.fase === 'inicio') return CRUCE[v].e.some((e) => P.agua(e)) ? 0.9 : 0; let x = mar.estrena(P, j, v).length * M.premio * 4.2; if (M.esc === 'obras' && !J.jug[j].obra) for (const [k, V] of [['acueducto', M.estrecho], ['jardines', M.yermo]]) if (V.includes(v) && !J.jug.some((q) => q.obra === k)) x += 3.4; if (J.jug[j].muelles?.length && CRUCE[v].e.some((e) => P.agua(e))) x += 1.5; return x; },
  // Lo que se gana llegando con un camino o un barco a este borde y este cruce
  interes(P, j, e, v, barco) {
    const J = P.J, M = J.mar, p = J.jug[j]; let x = 0; if (M.oculto) for (const h of CRUCE[v].h) if (M.oculto[h]) x += 3.4; if (!barco) return x;
    if (M.premios?.[e]) x += { punto: 11, carta: 6.5, muelle: 5 }[M.premios[e].q]; for (const a of M.aldeas || []) if (a.v === v && a.q > 0 && !p.telares.includes(v)) x += 5.5 + pips(a.n) * 1.2; return x;
  },
};
