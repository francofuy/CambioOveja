// «Caminos y mareas», primera parte: la pesca, los ríos y la ruta de la sal. Cada escenario es un módulo que se engancha al motor;
// sirven para la isla del juego básico y para los mapas de «Mar abierto» que los admiten.
import { HEX, CRUCE, BORDE, trazaMapa, orilla, islas, otro } from './mapas.js';
import { da, suma, cabe, azar, mezcla, COSTE } from './base.js';
import { siembra, puertos } from './mar.js';

export const ESCENARIOS = ['pesca', 'rios', 'caravanas', 'asalto', 'carretas'], NUMEROS = [2, 3, 3, 4, 4, 5, 5, 6, 6, 8, 8, 9, 9, 10, 10, 11, 11, 12];
export const TODAS = () => HEX.map((_, h) => h);
// Puntos para ganar: cuánto sube cada escenario según con qué se juegue
export const sube = (P, solo, murallas, mar) => { P.J.meta += P.con('mar') && P.con('murallas') ? murallas + mar : P.con('murallas') ? murallas : P.con('mar') ? mar : solo; };
// Isla del juego básico con algunas losas fijas; las demás se siembran por grupos
export function isla(J, o, fijo, grupos, veta) {
  const hex = TODAS().map((h) => ({ t: fijo[h] || '', n: 0 })); siembra(J, grupos, hex, o.tablero === 'azar' ? 1 : 40); J.hex = hex; J.puertos = puertos(J, [TODAS()], hex, 9, veta); J.ladron = hex.findIndex((h) => h.t === 'desierto'); return true;
}
// Islas en las que se empieza, de mayor a menor (en el juego básico, la única)
export function tierras(P) {
  if (P.J.rumbo) return [P.J.rumbo.casa]; if (!P.con('mar')) return [TODAS()]; const id = islas((h) => P.firme(h)), G = [], M = P.J.mar; id.forEach((k, h) => { if (k >= 0) (G[k] ??= []).push(h); });
  return G.sort((a, b) => b.length - a.length).filter((g) => (M.inicio.length ? g.some((h) => M.inicio.includes(M.isla[h])) : g.length > 3));
}
export const cambiaLosas = (J, a, b) => { [J.hex[a], J.hex[b]] = [J.hex[b], J.hex[a]]; if (J.ladron === a) J.ladron = b; else if (J.ladron === b) J.ladron = a; };
// Losa de interior más cercana al centro de una isla
export function corazon(P, isla) {
  const S = new Set(isla), x = isla.reduce((s, h) => s + HEX[h].x, 0) / isla.length, y = isla.reduce((s, h) => s + HEX[h].y, 0) / isla.length;
  return [...isla].map((h) => [h, Math.hypot(HEX[h].x - x, HEX[h].y - y) + HEX[h].e.filter((e) => !BORDE[e].h.some((k) => k !== h && S.has(k))).length * 3]).sort((a, b) => a[1] - b[1])[0][0];
}
const lados = (h, a, b) => { const L = HEX[h].e, d = Math.abs(L.indexOf(a) - L.indexOf(b)); return Math.min(d, 6 - d); };   // cuántos lados separan dos bordes de una losa

// ---------- Reales: la moneda de los ríos, el asalto y los carros ----------
export const REALES = 2, COMPRAS = 2;   // dos reales compran un recurso, como mucho dos veces por turno
export const cobra = (P, j, n, S, por) => { if (!n) return; P.J.jug[j].plata += n; S.push({ t: 'plata', j, n, por }); P.avisa('trasPlata', S); };
export const compraReales = (P, j) => { const J = P.J; return J.fase === 'jugar' && J.jug[j].plata >= REALES && (J.compras || 0) < COMPRAS; };
export const ACUNAR = {
  compra(P, a, { J, S, j, p, no }) { if (!compraReales(P, j) || !(a.r >= 0 && a.r < 5) || !J.banco[a.r]) no('compra con reales'); J.compras = (J.compras || 0) + 1; cobra(P, j, -REALES, S, 'compra'); P.recibe(j, a.r, 1, S); },
  vende(P, a, { J, S, j, p, no }) { const t = P.tasa(j, a.doy); if (J.fase !== 'jugar' || !(p.m[a.doy] >= t)) no('venta por reales'); p.m[a.doy] -= t; J.banco[a.doy] += t; S.push({ t: 'vende', j, r: a.doy, n: t }); cobra(P, j, 1, S, 'venta'); },
};
export const abreBolsas = (P, n = 0) => { for (const p of P.J.jug) p.plata ??= n; P.J.compras = 0; };

// ---------- Pesca ----------
const LAGO = [2, 3, 11, 12], PECES = [...Array(11).fill(1), ...Array(10).fill(2), ...Array(8).fill(3), 0];   // el cero es el zueco viejo
export const TOPE_PECES = 7, REDES = [2, 3, 4, 5, 7];
// Cuántos caladeros lleva cada isla, de mayor a menor. En los demás mapas van todos a las tierras en las que se empieza
const REPARTO = { archipielago: [2, 2, 1, 1], niebla: [3, 3], telares: [3, 3], dunas: [4, 1, 1], obras: [4, 1, 1] };
// Caladeros: seis tramos de costa de dos bordes sin puerto, lo más separados posible
function caladeros(P, J, cuantos) {
  const sucio = new Set(J.puertos.map((u) => u.e)), L = [], r = P.con('mar') && REPARTO[J.mar.esc], G = []; if (r) { islas((h) => P.firme(h)).forEach((k, h) => { if (k >= 0) (G[k] ??= []).push(h); }); G.sort((a, b) => b.length - a.length); }
  const cupo = r && (J.mar.esc === 'archipielago' && !(G[3]?.length > 3) ? [2, 2, 2] : [...r]);   // con tres personas solo hay tres islas grandes
  for (const [i, g] of (r ? G : tierras(P)).entries()) { const E = orilla(new Set(g))[0] || [], N = E.length; E.forEach((a, k) => { const b = E[(k + 1) % N]; if (sucio.has(a) || sucio.has(b) || ![a, b].every((e) => BORDE[e].h.every((h) => P.firme(h) || J.hex[h].t === 'mar'))) return; const v = [BORDE[a].a, BORDE[a].b].find((x) => BORDE[b].a === x || BORDE[b].b === x); if (v !== undefined) L.push({ v: [otro(a, v), v, otro(b, v)], e: [a, b], i }); }); }
  const S = [], D = (p, q) => Math.hypot(CRUCE[p.v[1]].x - CRUCE[q.v[1]].x, CRUCE[p.v[1]].y - CRUCE[q.v[1]].y); let c = L[Math.floor(azar(J) * L.length)]; const cabe = (q) => !cupo || cupo[q.i] > 0; if (cupo) c = L.filter(cabe)[Math.floor(azar(J) * L.filter(cabe).length)];
  while (c && S.length < cuantos) { S.push(c); if (cupo) cupo[c.i]--; const libres = L.filter((q) => S.every((s) => !s.v.some((v) => q.v.includes(v)))), M = libres.filter(cabe); c = (M.length ? M : libres).map((q) => [q, Math.min(...S.map((s) => D(s, q))) + azar(J) * 0.3]).sort((a, b) => b[1] - a[1])[0]?.[0]; }
  const n = mezcla(J, [4, 5, 6, 8, 9, 10]); if (!cupo || J.mar.esc !== 'archipielago') return S.map(({ i, ...s }, k) => ({ ...s, n: n[k] }));
  const Q = [[4, 8], [6, 10], [5, 9]], N = {}; for (const i of [...new Set(S.map((s) => s.i))].sort((a, b) => S.filter((s) => s.i === b).length - S.filter((s) => s.i === a).length)) { const k = S.filter((s) => s.i === i).length; N[i] = k === 1 ? [Q[Q.length - 1].shift()] : Q.shift() || []; }   // las parejas de números, cada una en una isla
  return S.map(({ i, ...s }) => ({ ...s, n: N[i].shift() ?? 0 })).map((s, k, T) => (s.n ? s : { ...s, n: n.find((x) => !T.some((t) => t.n === x)) }));
}
// Fichas con las que se paga: las que menos desperdician, porque no hay cambio; a igualdad, las más pequeñas
export function bastan(L, c) { let m = null; for (let k = 1; k < 1 << L.length; k++) { let s = 0, n = 0; for (let i = 0; i < L.length; i++) if (k >> i & 1) { s += L[i]; n++; } if (s >= c && (!m || s < m.s || (s === m.s && n > m.n))) m = { s, n, k }; } return m && L.filter((_, i) => m.k >> i & 1); }
export const SIN_LAGO = ['archipielago', 'telares', 'obras', 'mundo'];   // mapas sin una losa rodeada de tierra donde ponerlo
export const pesca = {
  tablero(P, J, o) { trazaMapa(); const dentro = TODAS().filter((h) => HEX[h].e.every((e) => BORDE[e].h.length > 1)), lago = dentro[Math.floor(azar(J) * dentro.length)]; return isla(J, o, { [lago]: 'lago' }, [{ h: TODAS().filter((h) => h !== lago), tipos: 'bbbbppppttttcccmmm', nums: NUMEROS }]); },
  losas(P, J) {
    if (P.con('mar') && !SIN_LAGO.includes(J.mar.esc)) {
      if (J.mar.oculto) { const k = Object.keys(J.mar.oculto).filter((h) => J.mar.oculto[h].t === 'mar'); if (k.length) J.mar.oculto[k[Math.floor(azar(J) * k.length)]] = { t: 'lago', n: 0 }; }
      else { const T = tierras(P)[0], d = ['dunas', 'faros'].includes(J.mar.esc) ? -1 : J.hex.findIndex((h) => h.t === 'desierto'); let c = corazon(P, T); if (d < 0) c = T.filter((h) => da(J.hex[h].t) >= 0 && HEX[h].e.every((e) => BORDE[e].h.length > 1 && BORDE[e].h.every((k) => T.includes(k)))).sort((a, b) => Math.abs(7 - J.hex[b].n) - Math.abs(7 - J.hex[a].n))[0] ?? c; else if (d !== c) cambiaLosas(J, d, c); J.hex[c] = { t: 'lago', n: 0 }; J.ladron = P.refugio(); }
    }
    if (P.con('rumbo')) J.hex[corazon(P, J.rumbo.casa)] = { t: 'lago', n: 0 };
    J.pesca = { bancos: caladeros(P, J, 6), bolsa: mezcla(J, [...PECES]), vistos: [], zueco: -1 };
  },
  prepara(P) { for (const p of P.J.jug) p.peces = P.con('dos') ? [1, 1, 2, 2, 3] : []; if (P.con('dos')) { const B = P.J.pesca.bolsa; for (const x of [1, 1, 2, 2, 3, 1, 1, 2, 2, 3]) B.splice(B.indexOf(x), 1); } },
  lago: (P) => P.J.hex.findIndex((h) => h.t === 'lago'),
  // Lo que cuesta cada red; en una mesa de dos, un pez menos para quien va por detrás
  coste: (P, j, k) => k - (P.con('dos') && P.puntosVisibles(j) < Math.max(...P.enOrden().filter((i) => i !== j).map((i) => P.puntosVisibles(i))) ? 1 : 0),
  // Por qué no se puede echar una red ahora, o '' si se puede
  noRed(P, j, k) {
    const J = P.J, p = J.jug[j], R = J.rumbo, zarpa = R && J.fase === 'salida' && (k === 2 || k === 7); if (J.fase !== 'jugar' && !zarpa) return 'fase'; if (suma(p.peces) < pesca.coste(P, j, k)) return 'peces';
    if (R && k === 2) return J.corsario >= 0 && R.bandera !== j && R.salvo !== J.ronda ? '' : 'ladron'; if (R && k === 7) return zarpa ? (p.naves.some((x) => { const m = J.salida.mov[x.id]; return m && (m.movido || m.fin); }) ? '' : 'barco') : 'mover';   // en «Rumbo incierto», 2 peces burlan al corsario y 7 dan otro viaje a un barco
    if (k === 2) return (J.ladron >= 0 && J.hex[J.ladron].t !== 'desierto') || (P.con('mar') && J.corsario >= 0 && !P.pregunta('sinCorsario', j)) ? (J.mur && !J.mur.ataques ? 'ladron' : '') : 'ladron';
    if (k === 3) return P.enOrden().some((i) => i !== j && suma(J.jug[i].m)) ? '' : 'nadie'; if (k === 4) return suma(J.banco.slice(0, 5)) ? '' : 'banco'; if (k === 5) return P.sitiosCamino(j).length || P.cuenta('trazosLibres', j) ? '' : 'sitio';
    return J.mur ? (J.mur.mazos.some((m) => m.length) ? '' : 'mazo') : J.mazo.length ? '' : 'mazo';
  },
  vedaPuerto(P, e) { if (P.J.pesca.bancos.some((b) => b.e.includes(e))) return true; },
  aunNo(P, j) { if (P.J.pesca.zueco === j && P.puntos(j) < P.meta + 1) return true; },   // quien carga con el zueco necesita un punto más
  // De quién se puede desprender el zueco: de nadie que vaya por detrás
  receptores: (P, j) => (P.J.pesca.zueco === j ? P.enOrden().filter((i) => i !== j && P.puntosVisibles(i) >= P.puntosVisibles(j)) : []),
  saca(P, j, S) {
    const J = P.J, F = J.pesca, p = J.jug[j]; if (!F.bolsa.length) { if (!F.vistos.length) return; F.bolsa = mezcla(J, F.vistos); F.vistos = []; }
    const x = F.bolsa.pop(); if (!x) { F.zueco = j; S.push({ t: 'zueco', j, de: -1 }); return; } p.peces.push(x); S.push({ t: 'pez', j, n: x });
  },
  // Lo que se pesca de una vez. Con la cesta llena no caben más fichas, pero se puede cambiar una, la que se quiera, por otra del montón
  captura(P, j, n, S) { const F = P.J.pesca; for (; n > 0 && P.J.jug[j].peces.length < TOPE_PECES; n--) pesca.saca(P, j, S); if (n > 0 && F.bolsa.length + F.vistos.length) P.pide(j, 'cesta'); },
  trasPoblado(P, j, v, S, ini) { const L = pesca.lago(P); if (ini && !P.con('dos') && P.J.paso >= P.n * (P.J.inicios.length - 1) && (P.J.pesca.bancos.some((b) => b.v.includes(v)) || (L >= 0 && HEX[L].v.includes(v)))) pesca.captura(P, j, 1, S); },
  trasDescubre(P, j, h, t, S) { if (t === 'lago') pesca.captura(P, j, 1, S); },
  reparto(P, n, S) {
    const J = P.J, F = J.pesca, toca = new Map(), echa = (v) => { const d = P.duenoCruce(v); if (d >= 0 && d < P.n && !P.pregunta('tomado', v)) toca.set(d, (toca.get(d) || 0) + (J.jug[d].ciudades.includes(v) && !(v in (J.jug[d].darsenas || {})) ? 2 : 1)); }, L = pesca.lago(P);   // una atarazana pesca como un poblado
    for (const b of F.bancos) if (b.n === n) b.v.forEach(echa); if (L >= 0 && L !== J.ladron && LAGO.includes(n)) HEX[L].v.forEach(echa); for (const j of P.enOrden()) if (toca.has(j)) pesca.captura(P, j, toca.get(j), S);
  },
  elige: {
    cesta(P, q, a, { J, S, p, no, listo }) { const k = a.f ? p.peces.indexOf(a.f) : -1; if (a.f && k < 0) no('ficha'); listo(); if (k < 0) return; p.peces.splice(k, 1); S.push({ t: 'cesta', j: q.j, n: a.f }); pesca.saca(P, q.j, S); J.pesca.vistos.push(a.f); },
  },
  acciones: {
    red(P, a, { J, S, j, p, no }) {
      const k = a.k; if (!REDES.includes(k) || pesca.noRed(P, j, k)) no('esa red no'); if (k === 3 && !(a.de !== j && a.de >= 0 && a.de < P.n && suma(J.jug[a.de].m))) no('a quién'); if (k === 4 && !(a.r >= 0 && a.r < 5 && J.banco[a.r])) no('recurso'); if (k === 7 && !J.rumbo && J.mur && !J.mur.mazos[a.g]?.length) no('mazo'); if (k === 7 && J.rumbo && !J.salida.mov[a.n]) no('barco');
      const F = bastan(p.peces, pesca.coste(P, j, k)); for (const x of F) p.peces.splice(p.peces.indexOf(x), 1); J.pesca.vistos.push(...F); S.push({ t: 'red', j, k, F, n: a.n });
      if (J.rumbo && k === 2) J.rumbo.salvo = J.ronda; else if (J.rumbo && k === 7) { const m = J.salida.mov[a.n]; m.mp = P.pregunta('andar', j); m.fin = false; }
      else if (k === 2) { if (a.mar && J.corsario >= 0 && !P.pregunta('sinCorsario', j)) { J.corsario = -1; S.push({ t: 'corsario', j, h: -1, fuera: true }); } else if (J.ladron >= 0) { J.ladron = -1; J.enMar = false; S.push({ t: 'ladron', j, h: -1, fuera: true }); } else { J.corsario = -1; S.push({ t: 'corsario', j, h: -1, fuera: true }); } }
      else if (k === 3) { J.vuelve = 'jugar'; P.roba(j, a.de, S); } else if (k === 4) P.recibe(j, a.r, 1, S); else if (k === 5) { J.vuelve = 'jugar'; J.fase = 'caminos'; J.gratis = 1; }
      else if (J.mur) P.mods.find((m) => m.saca && m.erige).saca(P, j, a.g, S); else { const c = J.mazo.pop(); p.cartas.push({ t: c, r: J.ronda }); S.push({ t: 'compra', j, c, de: 'red' }); P.avisa('trasCompra', j, c, S); }
    },
    zueco(P, a, { J, S, j, no }) { if (J.fase !== 'jugar' || !pesca.receptores(P, j).includes(a.a)) no('zueco'); J.pesca.zueco = a.a; S.push({ t: 'zueco', j: a.a, de: j }); },
  },
  valorCruce(P, j, v) { let x = 0; for (const b of P.J.pesca.bancos) if (b.v.includes(v)) x += (6 - Math.abs(7 - b.n)) * 0.5; const L = pesca.lago(P); if (L >= 0 && HEX[L].v.includes(v)) x += 2.6; return x; },
};

// ---------- Ríos ----------
export const PUENTES = 3, PUENTE_REALES = 3;
// Un río se traza desde el mar hacia dentro, de losa en losa y sin giros cerrados. Devuelve las losas de la fuente a la boca y los bordes que cruza
function cauce(J, H, largo, ocupa, evita) {
  const mar = (e) => BORDE[e].h.filter((h) => H.has(h)).length === 1 && BORDE[e].h.every((h) => H.has(h) || J.hex?.[h]?.t === 'mar'), libre = (h) => H.has(h) && !ocupa(h);
  const B = [...H].filter(libre).flatMap((h) => HEX[h].e.filter((e) => mar(e) && !evita.has(e)).map((e) => [h, e])); if (!B.length) return null;
  const [h0, e0] = B[Math.floor(azar(J) * B.length)], L = [h0], E = [e0];
  while (L.length < largo) {
    const h = L[L.length - 1], S = HEX[h].e.filter((e) => lados(h, E[E.length - 1], e) >= 2).map((e) => [e, BORDE[e].h.find((k) => k !== h)]).filter(([, k]) => k !== undefined && libre(k) && !L.includes(k) && !HEX[k].e.some((e) => BORDE[e].h.some((q) => q !== k && q !== h && L.includes(q))));
    if (!S.length) return null; const [e, k] = S[Math.floor(azar(J) * S.length)]; L.push(k); E.push(e);
  }
  return { h: L.reverse(), e: E.reverse() };
}
function cauces(J, H, largos, evita = new Set()) {
  // Mejor si dos ríos no comparten ni un cruce; si la isla es pequeña, basta con que no compartan losa
  for (let i = 0; i < 700; i++) { const V = new Set(), L = new Set(), R = []; for (const l of largos) { const c = cauce(J, H, l, i < 500 ? (h) => HEX[h].v.some((v) => V.has(v)) : (h) => L.has(h), evita); if (!c) break; R.push(c); c.h.forEach((h) => { L.add(h); HEX[h].v.forEach((v) => V.add(v)); }); } if (R.length === largos.length) return R; }
  return [];
}
export const rios = {
  tablero(P, J, o) {
    trazaMapa(); J.hex = null; const R = cauces(J, new Set(TODAS()), [4, 3]), fijo = {}, boca = new Set(R.map((r) => r.e[r.e.length - 1])); for (const r of R) fijo[r.h[r.h.length - 1]] = 'marisma'; J.rios = { cauces: R };
    isla(J, o, fijo, [{ h: TODAS().filter((h) => !fijo[h]), tipos: 'bbbbpppptttcccmmm', nums: NUMEROS.slice(0, 17) }], (e) => boca.has(e)); J.hex.find((h) => h.n === 2).n2 = 12; J.ladron = P.refugio(); return true;   // el 2 y el 12 comparten losa
  },
  losas(P, J) {
    if (P.con('mar') || P.con('rumbo')) {   // en los mapas de «Mar abierto» y de «Rumbo incierto» los ríos bajan por la isla de salida
      const T = tierras(P), sin = new Set(J.puertos.map((u) => u.e)), R = T.length > 1 ? T.slice(0, 2).flatMap((g, i) => cauces(J, new Set(g), [i ? 3 : 4], sin)) : cauces(J, new Set(T[0]), T[0].length < 14 ? [3, 3] : [4, 3], sin); J.rios = { cauces: R }; let d = J.hex.findIndex((h, i) => h.t === 'desierto' && T[0].includes(i));
      for (const r of R) { const b = r.h[r.h.length - 1]; if (d >= 0 && d !== b) J.hex[d] = J.hex[b]; d = -1; J.hex[b] = { t: 'marisma', n: 0 }; } J.ladron = P.refugio();
    }
    const K = J.rios, cruza = K.cauces.flatMap((r) => r.e), H = K.cauces.flatMap((r) => r.h); K.cruza = cruza; K.orilla = [...new Set(H.flatMap((h) => HEX[h].e))].filter((e) => !cruza.includes(e)); K.ribera = [...new Set(H.flatMap((h) => HEX[h].v))]; K.rico = -1; K.pobres = [];
  },
  prepara(P) { abreBolsas(P); for (const p of P.J.jug) p.puentes = []; },
  empieza(P, S) { rios.repasa(P, S); },
  // El más rico, si está solo, y los que menos tienen (todos, si van empatados)
  repasa(P, S) {
    const J = P.J, K = J.rios; if (J.fase === 'inicio') return; const L = J.jug.slice(0, P.n).map((p) => p.plata), max = Math.max(...L), min = Math.min(...L), top = L.map((x, i) => (x === max ? i : -1)).filter((i) => i >= 0), rico = top.length === 1 ? top[0] : -1, pobres = L.map((x, i) => (x === min ? i : -1)).filter((i) => i >= 0);
    if (rico !== K.rico) S.push({ t: 'rico', j: rico, de: K.rico }); const nuevos = pobres.filter((i) => !K.pobres.includes(i)); if (nuevos.length) S.push({ t: 'pobre', L: nuevos }); K.rico = rico; K.pobres = pobres;
  },
  trasPlata(P, S) { rios.repasa(P, S); },
  puntos(P, j) { const K = P.J.rios; return P.J.fase === 'inicio' ? 0 : (K.rico === j ? 1 : 0) - (K.pobres.includes(j) ? 2 : 0); },
  sitios(P, j) { const p = P.J.jug[j]; return P.J.fase === 'inicio' || p.puentes.length >= PUENTES ? [] : P.J.rios.cruza.filter((e) => P.duenoBorde(e) < 0 && !P.pregunta('vedaPuente', e) && (P.enlaza(j, BORDE[e].a) || P.enlaza(j, BORDE[e].b))); },
  vedaCamino(P, j, e) { if (P.J.rios.cruza.includes(e)) return true; },
  vedaBarco(P, j, e) { if (P.J.rios.cruza.includes(e)) return true; },
  trasTrazo(P, j, e, S) { if (P.J.rios.orilla.includes(e)) cobra(P, j, 1, S, 'orilla'); },
  trasMover(P, j, de, e, S) { if (P.J.rios.orilla.includes(de) && P.J.jug[j].plata > 0) cobra(P, j, -1, S, 'orilla'); },   // el barco que se va devuelve su real
  vedaQuitar(P, j, e) { if (P.J.rios.orilla.includes(e) && !(P.J.jug[j].plata > 0)) return true; }, trasQuitar(P, j, e, S) { if (P.J.rios.orilla.includes(e)) cobra(P, j, -1, S, 'orilla'); },   // quitar un camino de la orilla con una carta cuesta un real
  trasPoblado(P, j, v, S) { if (P.J.rios.ribera.includes(v)) cobra(P, j, 1, S, 'ribera'); },
  acciones: {
    ...ACUNAR,
    puente(P, a, { J, S, j, p, no, paga }) { if (J.fase !== 'jugar' || !P.puedePagar(j, 'puente')) no('faltan recursos'); if (!rios.sitios(P, j).includes(a.e)) no('sitio'); paga(P.precio(j, 'puente')); p.puentes.push(a.e); S.push({ t: 'puente', j, e: a.e }); cobra(P, j, PUENTE_REALES, S, 'puente'); P.trazado(j, a.e, S, false, false); },
  },
  valorCruce(P, j, v) { return P.J.rios.ribera.includes(v) ? 1.1 : 0; }, interes: (P, j, e) => (P.J.rios.orilla.includes(e) ? (P.J.rios.pobres.includes(j) ? 6 : 2) : 0),
};

// ---------- La ruta de la sal: recuas de mulas que salen de la salina ----------
export const RECUA = 22;
export const caravanas = {
  tablero(P, J, o) { trazaMapa(); const c = HEX.findIndex((h) => !h.q && !h.r); return isla(J, o, { [c]: 'salina' }, [{ h: TODAS().filter((h) => h !== c), tipos: 'bbbbppppttttcccmmm', nums: NUMEROS }]); },
  losas(P, J) {
    if (P.con('mar') || P.con('rumbo')) { const g = tierras(P)[0], c = corazon(P, g), d = J.hex.findIndex((h, i) => h.t === 'desierto' && g.includes(i)); if (d >= 0 && d !== c) cambiaLosas(J, d, c); J.hex[c] = { t: 'salina', n: 0 }; J.ladron = J.hex.findIndex((h) => h.t === 'desierto'); }
    const h = J.hex.findIndex((x) => x.t === 'salina'), k = Math.floor(azar(J) * 2); J.sal = { h, mulas: [], puntas: [0, 2, 4].map((i) => HEX[h].v[i + k]), sale: [true, true, true], quedan: RECUA, obra: false, votos: [] };
  },
  prepara(P) { sube(P, 2, 2, 2); },
  // Con qué se vota: lana y trigo (con «Murallas», madera y arcilla, que allí sobran)
  votan: (P) => (P.con('murallas') ? [0, 3] : [1, 2]),
  fuerza: (P, j) => caravanas.votan(P).reduce((s, r) => s + P.J.jug[j].m[r], 0),
  // Bordes donde puede ponerse la siguiente mula: a continuación de cada recua
  sitios(P, sin = -1) { const R = P.J.sal, L = []; if (R.quedan <= 0) return L; R.puntas.forEach((v, i) => { if (i === sin) return; for (const e of CRUCE[v].e) if (!R.mulas.includes(e) && !L.includes(e) && !BORDE[e].c && (P.tierra(e) || (P.con('mar') && P.agua(e))) && !(R.sale[i] && HEX[R.h].e.includes(e))) L.push(e); }); return L; },
  ruta(P, e) { const R = P.J.sal; return R.puntas.findIndex((v, i) => (BORDE[e].a === v || BORDE[e].b === v) && !(R.sale[i] && HEX[R.h].e.includes(e))); },
  pone(P, e, S) { const R = P.J.sal, i = caravanas.ruta(P, e), v = R.puntas[i], w = otro(e, v); R.puntas.forEach((x, k) => { if (x === v) { R.puntas[k] = w; R.sale[k] = false; } }); R.mulas.push(e); R.quedan--; S.push({ t: 'mula', e, i, de: v, a: w }); P.repasaRuta(S); return i; },
  cargado: (P, v) => CRUCE[v].e.filter((e) => P.J.sal.mulas.includes(e)).length > 1,   // cruce por el que pasa una recua
  puntos(P, j) { const p = P.J.jug[j]; return P.J.sal.mulas.length ? [...p.poblados, ...p.ciudades].filter((v) => caravanas.cargado(P, v)).length : 0; },
  pesaBorde: (P, j, e) => (P.J.sal.mulas.includes(e) ? 1 : 0),
  vedaLadron(P, h) { if (h === P.J.sal.h) return true; },
  trasPoblado(P, j, v, S, ini) { if (!ini) P.J.sal.obra = true; }, trasCiudad(P) { P.J.sal.obra = true; },
  // Al acabar un turno en el que se ha construido, todos pueden pujar por el sitio de la siguiente mula
  finTurno(P, j, S) { const R = P.J.sal; if (!R.obra) return; R.obra = false; R.votos = []; if (!caravanas.sitios(P).length) return; const L = P.enOrden().filter((i) => caravanas.fuerza(P, i)); if (!L.length) caravanas.recuenta(P, S); else for (const i of L) P.pide(i, 'voto'); },
  // Gana el sitio con más votos; si empatan, quien más haya puesto por su cuenta; y si aún empatan, elige quien tiene el turno
  recuenta(P, S) {
    const J = P.J, R = J.sal, V = R.votos.filter((v) => v.n > 0), por = new Map(); for (const v of V) por.set(v.e, (por.get(v.e) || 0) + v.n); const max = Math.max(0, ...por.values()), E = [...por.keys()].filter((e) => por.get(e) === max), S1 = V.filter((v) => E.includes(v.e)).sort((a, b) => b.n - a.n), solo = S1.length && (S1.length === 1 || S1[0].n > S1[1].n || E.length === 1);
    S.push({ t: 'recuento', V, e: solo ? S1[0].e : -1 }); if (solo) { const i = caravanas.pone(P, S1[0].e, S); if (P.con('dos') && caravanas.sitios(P, i).length) P.pide(S1[0].j, 'mula', { sin: i }); } else { const j = J.turno; if (P.con('dos')) { P.pide(j, 'mula', { L: E.length > 1 ? E : undefined }); P.pide(P.enOrden()[1], 'mula', { otra: true }); } else P.pide(j, 'mula', { L: E.length > 1 ? E : undefined }); }
  },
  elige: {
    voto(P, q, a, { J, S, p, no, listo }) {
      const R = J.sal, C = caravanas.votan(P), m = a.m || p.m.map(() => 0), n = suma(m); if (m.length > p.m.length || m.some((x, r) => x < 0 || (x && !C.includes(r))) || !cabe(p.m, m) || (n && !caravanas.sitios(P).includes(a.e))) no('voto'); listo(); m.forEach((x, r) => { p.m[r] -= x; J.banco[r] += x; }); R.votos.push({ j: q.j, e: n ? a.e : -1, n }); S.push({ t: 'voto', j: q.j, e: n ? a.e : -1, m });
      if (!J.espera.some((x) => x.que === 'voto')) caravanas.recuenta(P, S);
    },
    mula(P, q, a, { J, S, no, listo }) { const L = q.L || caravanas.sitios(P, q.otra ? J.sal.ultima : q.sin); if (!L.length) { listo(); return; } if (!L.includes(a.e)) no('sitio'); listo(); J.sal.ultima = caravanas.pone(P, a.e, S); if (J.espera[0]?.otra && !caravanas.sitios(P, J.sal.ultima).length) J.espera.shift(); },
  },
  // Lo que vale para j una mula en este borde: dejar entre dos mulas un edificio suyo, doblar un camino suyo
  valorMula(P, j, e) {
    const J = P.J, v = J.sal.puntas[caravanas.ruta(P, e)], w = otro(e, v), de = (x, k) => { const d = P.duenoCruce(x); if (d < 0) return P.libre(x) ? (CRUCE[x].e.some((q) => P.duenoBorde(q) === j) ? 0.5 : -0.1) * k : 0; return (d === j ? 3 : -0.9 - 0.12 * P.puntosVisibles(d)) * k; }, b = P.duenoBorde(e);
    return (J.sal.mulas.some((q) => CRUCE[v].e.includes(q)) ? de(v, 1) : 0) + de(w, CRUCE[w].e.some((q) => J.sal.mulas.includes(q)) ? 1 : 0.45) + (b === j ? 0.6 : b >= 0 ? -0.25 : 0);
  },
  valorCruce(P, j, v) { const R = P.J.sal, n = CRUCE[v].e.filter((e) => R.mulas.includes(e)).length; let x = n > 1 ? 4.2 : n === 1 && R.puntas.includes(v) ? 1.8 : 0; if (P.J.fase === 'inicio') { const c = HEX[R.h], d = Math.hypot(CRUCE[v].x - c.x, CRUCE[v].y - c.y); if (R.puntas.includes(v)) x += 1.2; else if (d < 2.2) x += 0.5; } return x; },
};
