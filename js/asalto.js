// «Lobos en la costa»: cada obra atrae lobos a la orilla; los mastines salen del fortín a echarlos.
import { HEX, CRUCE, BORDE, trazaMapa, orilla, vecinosHex } from './mapas.js';
import { suma, azar, dado, mezcla } from './base.js';
import { TODAS, isla, sube, cobra, ACUNAR, abreBolsas, tierras } from './caminos.js';
import { murallas } from './murallas.js';

export const MANADA = 36, MASTINES = 6, TOMA = 3, TROTE = 3, CARRERA = 5, CONSUELO = 3;
const REPITE = ['niebla', 'obras', 'nidos'];   // mapas donde los números de la orilla se repiten: allí nadie empieza con lobos y se cuentan losas, no números
export const LANCES = { adiestra: 14, veterano: 4, cepo: 4, senuelo: 4 };   // sus cartas se juegan nada más comprarlas

export const asalto = {
  // La orilla lleva los diez números distintos; el fortín y el desierto quedan enfrentados y nadie los toma
  tablero(P, J, o) {
    trazaMapa(); const C = TODAS().filter((h) => HEX[h].e.some((e) => BORDE[e].h.length < 2)), D = TODAS().filter((h) => !C.includes(h)), f = C[Math.floor(azar(J) * C.length)], d = C.map((h) => [h, Math.hypot(HEX[h].x - HEX[f].x, HEX[h].y - HEX[f].y)]).sort((a, b) => b[1] - a[1])[0][0];
    return isla(J, o, { [f]: 'fortin', [d]: 'desierto' }, [{ h: C.filter((h) => h !== f && h !== d), tipos: 'bbccpppmtt', nums: [2, 3, 4, 5, 6, 8, 9, 10, 11, 12] }, { h: D, tipos: 'bpcmmtt', nums: [3, 4, 5, 6, 8, 9, 10] }]);
  },
  losas(P, J) {
    const T = tierras(P)[0], O = orilla(new Set(T))[0], anillo = [...new Set(O.map((e) => BORDE[e].h.find((h) => T.includes(h))))]; let f = J.hex.findIndex((h) => h.t === 'fortin');
    if (f < 0) { f = anillo.filter((h) => J.hex[h].t !== 'oro' && J.hex[h].t !== 'desierto' && !J.mar.nidos?.some((R) => HEX[h].v.includes(R.s))).sort((a, b) => Math.abs(7 - (J.hex[b].n || 0)) - Math.abs(7 - (J.hex[a].n || 0)))[0]; J.hex[f] = { t: 'fortin', n: 0 }; }   // en un mapa de «Mar abierto», la losa de costa que menos da
    const i = anillo.indexOf(f), costa = [...anillo.slice(i + 1), ...anillo.slice(0, i)].filter((h) => J.hex[h].n); J.ladron = -1; if (P.con('mar') && !J.mar.nidos) J.corsario = -1; const rep = REPITE.includes(J.mar?.esc); if (P.con('mar') && !rep) asalto.numera(J, T, costa);
    J.asalto = { f, costa, isla: P.con('mar') ? T : null, lobos: Object.fromEntries(costa.map((h) => [h, !rep && (J.hex[h].n === 2 || J.hex[h].n === 12) ? 1 : 0])), quedan: MANADA, descarte: [], ajeno: -1 }; J.asalto.quedan -= Object.values(J.asalto.lobos).reduce((s, n) => s + n, 0);
  },
  // En los mapas de «Mar abierto», la orilla de la isla de salida se numera como en la isla base: el 2, el 12 y los demás una vez; si sobran losas, otro 2 y otro 12
  numera(J, T, costa) {
    const I = T.filter((h) => J.hex[h].n && !costa.includes(h)), bolsa = mezcla(J, [...costa, ...I].map((h) => J.hex[h].n)), K = [2, 12, ...mezcla(J, [3, 4, 5, 6, 8, 9, 10, 11]), 2, 12].slice(0, costa.length); for (const n of K) { const i = bolsa.indexOf(n); if (i >= 0) bolsa.splice(i, 1); } while (K.length < costa.length) K.push(bolsa.pop());
    const rojo = (n) => n === 6 || n === 8, todas = [...costa, ...I]; let m = null; for (let k = 0; k < 200 && m?.x !== 0; k++) { const N = [...mezcla(J, [...K]), ...mezcla(J, [...bolsa]).slice(0, I.length)], de = new Map(todas.map((h, i) => [h, N[i]])), x = todas.reduce((s, h) => s + (rojo(de.get(h)) ? vecinosHex[h].filter((o) => rojo(de.get(o) ?? J.hex[o].n)).length : 0), 0); if (!m || x < m.x) m = { x, de }; }
    for (const [h, n] of m.de) J.hex[h].n = n;
  },
  prepara(P) { const J = P.J; if (!J.mar?.nidos) J.inicios[1] = 'ciudad'; if (!P.con('murallas')) J.mazo = mezcla(J, Object.entries(LANCES).flatMap(([k, n]) => Array(n).fill(k))); abreBolsas(P); for (const p of J.jug) { p.mastines = []; p.presos = 0; } sube(P, 2, 0, J.mar?.nidos || J.mar?.esc === 'obras' ? 2 : 0); },

  // ---------- consultas ----------
  tomada: (P, h) => (P.J.asalto.lobos[h] || 0) >= TOMA,
  mastinEn: (P, e) => P.J.jug.findIndex((p) => p.mastines.includes(e)),
  libre: (P, e) => asalto.mastinEn(P, e) < 0 && P.J.asalto.ajeno !== e,
  perrera: (P) => HEX[P.J.asalto.f].e.filter((e) => asalto.libre(P, e)),
  campo: (P) => { const I = P.J.asalto.isla; return BORDE.map((_, e) => e).filter((e) => (I ? BORDE[e].h.some((h) => I.includes(h)) : P.tierra(e)) && asalto.libre(P, e)); },
  // Con «Murallas» los mastines son sus guardias: pelean con su fuerza y solo si están despiertos
  soldado: (P, j, e) => (P.con('murallas') && j >= 0 ? P.J.jug[j].tropa.find((g) => g.v === e) : null),
  fuerzaEn(P, j, e) { const g = asalto.soldado(P, j, e); return g ? (g.a ? g.n : 0) : 1; },
  // Bordes a los que llega un mastín: pasa por encima de todo, pero no se queda junto al fortín ni donde ya hay otro
  alcance(P, de, n) {
    const dist = new Map([[de, 0]]), cola = [de], F = HEX[P.J.asalto.f].e; while (cola.length) { const e = cola.shift(), d = dist.get(e); if (d < n) for (const v of [BORDE[e].a, BORDE[e].b]) for (const k of CRUCE[v].e) if (!dist.has(k) && P.tierra(k)) { dist.set(k, d + 1); cola.push(k); } }
    return [...dist.keys()].filter((e) => e !== de && !F.includes(e) && asalto.libre(P, e));
  },
  // Guardias ajenos más débiles a los que uno despierto puede quitar el sitio, sin pasar de los tres bordes
  echables(P, j, de) {
    const g = P.con('murallas') && asalto.soldado(P, j, de); if (!g?.a) return []; const L = P.J.jug.flatMap((p, i) => (i === j ? [] : p.tropa.filter((x) => x.n < g.n).map((x) => x.v))); if (!L.length) return [];
    const F = HEX[P.J.asalto.f].e, visto = new Map([[de, 0]]), cola = [de]; while (cola.length) { const e = cola.shift(), d = visto.get(e); if (d < TROTE) for (const v of [BORDE[e].a, BORDE[e].b]) for (const k of CRUCE[v].e) if (!visto.has(k) && P.tierra(k)) { visto.set(k, d + 1); cola.push(k); } }
    return L.filter((e) => visto.has(e) && !F.includes(e));
  },
  // Mastines que quien tiene el turno aún puede mover, y adónde llega cada uno (más lejos si paga un trigo). El que no es de nadie va el último
  moviles(P, j) { const J = P.J, S = J.salida, x = J.asalto.ajeno; return J.fase !== 'salida' || !S || S.ajeno ? [] : [...J.jug[j].mastines.filter((e) => !S.movidos.includes(e)), ...(x >= 0 && !asalto.encerrados(P, j).length ? [x] : [])]; },
  encerrados(P, j) { const J = P.J, F = HEX[J.asalto.f].e; return J.jug[j].mastines.filter((e) => F.includes(e) && !J.salida.movidos.includes(e) && asalto.alcance(P, e, TROTE).length); },   // los que aún tienen que salir del fortín
  destinos: (P, j, de) => [...asalto.alcance(P, de, (P.con('murallas') ? asalto.soldado(P, j, de)?.a : P.J.jug[j].m[2]) ? CARRERA : TROTE), ...asalto.echables(P, j, de)],

  // ---------- ganchos ----------
  seca(P, h) { if (asalto.tomada(P, h)) return true; },
  tomado(P, v) { const yermo = P.J.mar?.esc === 'obras', C = CRUCE[v].h.filter((h) => P.J.hex[h].t !== 'mar' && !(yermo && P.J.hex[h].t === 'desierto')); if (C.length && C.every((h) => asalto.tomada(P, h))) return true; },
  vedaPoblado(P, j, v) { if (CRUCE[v].h.some((h) => asalto.tomada(P, h))) return true; },
  vedaCamino(P, j, e) { if (BORDE[e].h.some((h) => asalto.tomada(P, h))) return true; },
  vedaCiudad(P, j, v) { if (asalto.tomado(P, v)) return true; },
  vedaLadron: () => true, vedaCorsario: () => true,
  puntos(P, j) { const p = P.J.jug[j]; return Math.floor(p.presos / (P.con('murallas') ? 3 : 2)) - p.poblados.filter((v) => asalto.tomado(P, v)).length - 2 * p.ciudades.filter((v) => asalto.tomado(P, v) && !P.J.mur?.torreV.includes(v)).length; },
  robables: (P, j) => P.enOrden().filter((i) => i !== j && suma(P.J.jug[i].m) && !P.pregunta('intocable', i)),
  trasSiete(P, S) { P.aRobar(P.J.turno, S); return true; },   // sin ladrón: quien saca un 7 roba a quien quiera
  trasPoblado(P, j, v, S, ini) { if (!ini) asalto.desembarco(P, j < P.n ? j : P.J.turno, S); },   // por el poblado de un barrio responde quien tiene el turno
  trasCiudad(P, j, v, S) { asalto.desembarco(P, j, S); },
  // Tres tiradas distintas (sin contar el 7): un lobo en la losa de costa con ese número, si no está ya tomada. En los mapas donde los números se repiten, se tira hasta que lleguen lobos a tres losas
  desembarco(P, j, S, hechas = [], L = []) {
    const J = P.J, A = J.asalto, rep = REPITE.includes(J.mar?.esc), cabe = (h) => !asalto.tomada(P, h) && !(rep && hechas.includes(h)), cierra = () => { if (L.length) { S.push({ t: 'desembarco', j, L }); asalto.recoge(P, S); } };
    while (hechas.length < TOMA && A.quedan > 0 && (!rep || A.costa.some(cabe))) {
      const n = dado(J) + dado(J), H = A.costa.filter((h) => J.hex[h].n === n), B = H.filter(cabe); if (n === 7 || (rep ? !B.length : hechas.includes(n) || (P.con('mar') && !H.length))) continue; const dos = !rep && (n === 2 || n === 12), M = dos ? B : asalto.menos(P, B);
      if (M.length > 1 && !dos) { cierra(); P.pide(j, 'orilla', { n, H: M, hechas }); return; }
      if (!rep) hechas.push(n); if (!M.length) L.push({ n, h: H[0] ?? -1, ok: false, toma: false }); for (const h of M) if (A.quedan > 0) { asalto.llega(P, h, n, L); if (rep) hechas.push(h); }
    }
    cierra();
  },
  menos(P, H) { const l = P.J.asalto.lobos, m = Math.min(...H.map((h) => l[h])); return H.filter((h) => l[h] === m); },   // las losas se llenan por igual; si empatan, elige quien construye
  llega(P, h, n, L) { const A = P.J.asalto; A.lobos[h]++; A.quedan--; L.push({ n, h, ok: true, toma: asalto.tomada(P, h) }); },
  // Con «Murallas» no hay flota: un lobo suelto por cada lobo del dado de sucesos y por cada mejora de ciudad
  unLobo(P, j, n, S) { const J = P.J, A = J.asalto, M = asalto.menos(P, A.costa.filter((h) => J.hex[h].n === n && !asalto.tomada(P, h))); if (A.quedan <= 0 || !M.length) return; if (M.length > 1) { P.pide(j, 'orilla', { n, H: M, hechas: null }); return; } const L = []; asalto.llega(P, M[0], n, L); S.push({ t: 'desembarco', j, L }); asalto.recoge(P, S); },
  recoge(P, S) { const M = P.J.mur; if (M?.tienda && asalto.tomada(P, M.tienda.h)) { S.push({ t: 'tenderete', j: -1, h: M.tienda.h }); M.tienda = null; } },   // el tenderete se pierde si los lobos toman su losa
  // Las cartas se juegan al momento
  trasCompra(P, j, c, S) {
    const J = P.J, A = J.asalto, p = J.jug[j]; if (!(c in LANCES)) return; p.cartas.splice(p.cartas.findIndex((x) => x.t === c), 1); A.descarte.push(c); if (!J.mazo.length) { J.mazo = mezcla(J, A.descarte); A.descarte = []; }
    if (c === 'adiestra') { if (J.mar?.nidos && P.mods[0].armable(P, j)) P.mods[0].arma(P, j, S); if (p.mastines.length < MASTINES && asalto.perrera(P).length) P.pide(j, 'adiestra'); } else if (c === 'veterano') { if (p.mastines.length < MASTINES) P.pide(j, 'veterano'); }
    else if (c === 'cepo') { if (A.costa.some((h) => A.lobos[h])) P.pide(j, 'cepo'); else { const d = J.mazo.pop(); p.cartas.push({ t: d, r: J.ronda }); S.push({ t: 'compra', j, c: d, de: 'cepo' }); asalto.trasCompra(P, j, d, S); } }
    else { cobra(P, j, 2, S, 'senuelo'); asalto.otroSenuelo(P, j, 2, []); }
  },
  mudable(P) { const q = { usadas: [] }; return asalto.fuentes(P, q)[0] >= 0 && asalto.metas(P, q).length > 0; },   // hay un lobo en la costa y otra losa adonde llevarlo
  otroSenuelo(P, j, k, usadas) { const q = { k, usadas }; if (k > 0 && asalto.fuentes(P, q).length && asalto.metas(P, q).length) P.pide(j, 'senuelo', q); },
  fuentes(P, q) { const A = P.J.asalto, L = A.costa.filter((h) => A.lobos[h] && !q.usadas.includes(h) && asalto.metas(P, q, h).length); return L.length ? L : A.quedan > 0 ? [-1] : []; },   // si en la costa no hay ninguno que pueda ir a otra losa, vienen del mar
  metas(P, q, de = -2) { const A = P.J.asalto; return A.costa.filter((h) => h !== de && !q.usadas.includes(h) && A.lobos[h] < TOMA); },
  arma(P, j, e, S, c) { const J = P.J, p = J.jug[j]; p.mastines.push(e); S.push({ t: 'mastin', j, e, c }); if (P.con('dos') && J.asalto.ajeno < 0) { const L = asalto.perrera(P); if (L.length) { J.asalto.ajeno = L[0]; S.push({ t: 'mastin', j: -1, e: L[0] }); } } },
  salida(P, j) { const J = P.J; if (J.jug[j].mastines.length || J.asalto.ajeno >= 0) { J.salida = { movidos: [] }; return true; } },
  nofin(P, j) { const J = P.J; if (J.fase === 'salida' && J.salida && asalto.encerrados(P, j).length) return 'los mastines tienen que salir del fortín'; },
  finTurno(P, j, S) { P.J.salida = null; asalto.batallas(P, S); },

  // Una losa de costa se libra cuando a su alrededor hay más mastines que lobos
  batallas(P, S) {
    const J = P.J, A = J.asalto, paga = P.con('dos') ? 2 : CONSUELO, va = (L) => L.map((j) => [j, j < 0 ? 3 : dado(J) + dado(J) + azar(J) * 0.5]).sort((a, b) => b[1] - a[1]).map((x) => x[0]);
    for (const h of A.costa) {
      const w = A.lobos[h]; if (!w) continue; const K = J.jug.flatMap((p, j) => p.mastines.filter((e) => HEX[h].e.includes(e)).map((e) => ({ j, e, f: asalto.fuerzaEn(P, j, e) }))).filter((k) => k.f); if (A.ajeno >= 0 && HEX[h].e.includes(A.ajeno)) K.push({ j: -1, e: A.ajeno, f: 1 }); if (K.reduce((s, k) => s + k.f, 0) <= w) continue;
      const Q = [...new Set(K.map((k) => k.j))], n = (j) => K.reduce((s, k) => s + (k.j === j ? k.f : 0), 0), presos = {}, oro = {}; let q = w;
      if (Q.length === 1) presos[Q[0]] = w; else {
        for (const j of w < Q.length ? va(Q) : Q) if (q > 0) { presos[j] = 1; q--; } else oro[j] = paga;   // un preso para cada cual; quien se queda sin él cobra
        if (q > 0) { const max = Math.max(...Q.map(n)), M = Q.filter((j) => n(j) === max), G = M.length > 1 ? va(M) : M; presos[G[0]] += q; for (const j of G.slice(1)) oro[j] = (oro[j] || 0) + paga; }   // el que sobra, para quien más mastines puso
      }
      A.lobos[h] = 0; const o = Math.floor(azar(J) * 3), bajas = K.filter((k) => k.j >= 0 && HEX[h].e.indexOf(k.e) % 3 === o); for (const j in presos) if (j >= 0) J.jug[j].presos += presos[j]; for (const k of K) { const g = asalto.soldado(P, k.j, k.e); if (g) g.a = false; }
      for (const b of bajas) { const p = J.jug[b.j], g = asalto.soldado(P, b.j, b.e); if (g) { let m = g.n - 1; while (m > 0 && !murallas.hueco(P, b.j, m)) m--; if (m > 0) { g.n = m; b.baja = m; continue; } p.tropa.splice(p.tropa.indexOf(g), 1); } p.mastines.splice(p.mastines.indexOf(b.e), 1); }   // un guardia de rango baja un escalón en vez de caer
      S.push({ t: 'batalla', h, w, K, presos, oro, o, bajas, abre: w >= TOMA }); for (const j in oro) if (j >= 0) cobra(P, +j, oro[j], S, 'consuelo'); for (const j of P.enOrden()) { const b = bajas.filter((k) => k.j === j).length; if (b) cobra(P, j, b * paga, S, 'baja'); }
      if (P.con('dos')) for (const j of P.enOrden()) { const n = (oro[j] || 0) / paga + bajas.filter((k) => k.j === j).length; if (n) { J.jug[j].fichas += n; S.push({ t: 'fichas', j, n }); } }   // entre dos, cada consuelo son 2 reales y una ficha de favor
    }
  },

  elige: {
    adiestra(P, q, a, { S, no, listo }) { if (!asalto.perrera(P).includes(a.e)) no('sitio'); listo(); asalto.arma(P, q.j, a.e, S, 'adiestra'); },
    veterano(P, q, a, { S, no, listo }) { if (!asalto.campo(P).includes(a.e)) no('sitio'); listo(); asalto.arma(P, q.j, a.e, S, 'veterano'); },
    cepo(P, q, a, { J, S, p, no, listo }) { if (!J.asalto.lobos[a.h]) no('losa'); listo(); J.asalto.lobos[a.h]--; p.presos++; S.push({ t: 'cepo', j: q.j, h: a.h }); },
    // El guardia al que le quitan el sitio se duerme y su dueño lo lleva a otro borde cercano
    aparta(P, q, a, { S, p, no, listo }) { if (!asalto.alcance(P, q.e, TROTE).includes(a.e)) no('sitio'); listo(); p.tropa.push({ ...q.x, v: a.e }); S.push({ t: 'replie', j: q.j, de: q.e, v: a.e }); },
    orilla(P, q, a, { J, S, no, listo }) { if (!q.H.includes(a.h)) no('losa'); listo(); const L = []; asalto.llega(P, a.h, q.n, L); asalto.desembarco(P, q.j, S, q.hechas ? [...q.hechas, REPITE.includes(J.mar?.esc) ? a.h : q.n] : [0, 0, 0], L); },
    senuelo(P, q, a, { J, S, no, listo }) { if (!asalto.fuentes(P, q).includes(a.de) || !asalto.metas(P, q, a.de).includes(a.a)) no('losa'); listo(); if (a.de < 0) J.asalto.quedan--; else J.asalto.lobos[a.de]--; J.asalto.lobos[a.a]++; S.push({ t: 'senuelo', j: q.j, de: a.de, a: a.a }); asalto.otroSenuelo(P, q.j, q.k - 1, [...q.usadas, a.de, a.a]); },
  },
  acciones: {
    ...ACUNAR,
    corre(P, a, { J, S, j, p, no, paga }) {
      if (!asalto.moviles(P, j).includes(a.de)) no('ese mastín no puede moverse'); const echa = asalto.echables(P, j, a.de).includes(a.e), cerca = echa || asalto.alcance(P, a.de, TROTE).includes(a.e); if (!cerca && !asalto.destinos(P, j, a.de).includes(a.e)) no('sitio'); const g = asalto.soldado(P, j, a.de), t = echa ? murallas.duenoTropa(P, a.e) : null; if (t) { const T = J.jug[t.j].tropa; T.splice(T.indexOf(t.g), 1); t.g.a = false; } if (g) { g.v = a.e; if (!cerca) g.a = false; } else if (!cerca) paga([0, 0, 1, 0, 0]);
      if (J.asalto.ajeno === a.de) { J.asalto.ajeno = a.e; J.salida.ajeno = true; } else p.mastines[p.mastines.indexOf(a.de)] = a.e; J.salida.movidos.push(a.e); S.push({ t: 'corre', j, de: a.de, e: a.e, trigo: !cerca && !g, ...(t ? { echa: t.j } : {}) }); if (t) { if (asalto.alcance(P, a.e, TROTE).length) P.pide(t.j, 'aparta', { e: a.e, x: t.g }); else S.push({ t: 'retira', j: t.j, v: a.e }); }
    },
  },
  valorCruce(P, j, v) { const J = P.J, C = CRUCE[v].h; return C.some((h) => ['fortin', 'desierto'].includes(J.hex[h].t)) ? 0.8 : C.every((h) => J.asalto.costa.includes(h) || J.hex[h].t === 'mar') ? -0.8 : 0; },
};
