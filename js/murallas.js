// «Murallas»: géneros, mejoras de ciudad, guardias en los caminos, una flota de saqueadores y cartas de ciudad.
import { HEX, CRUCE, BORDE, otro } from './mapas.js';
import { da, suma, cabe, azar, dado, mezcla, uno, COSTE, LIMITE } from './base.js';
import { asalto } from './asalto.js';

export const RESCATE = 5;   // reales que salvan una ciudad de los lobos cuando se juega con «Puentes y reales»
export const PASOS = 7, MURO = COSTE.muralla, ALISTA = COSTE.alista, ACTIVA = [0, 0, 1, 0, 0], NIVELES = 5, MUROS = 3, MANO_ACTAS = 4;
// Las cartas de ciudad: de qué mazo sale cada una (0 taller, 1 lonja, 2 concejo) y cuántas hay; dieciocho por mazo. Las de punto se enseñan al robarlas
export const ACTAS = {
  trucado: { g: 0, n: 2 }, peones: { g: 0, n: 2 }, forja: { g: 0, n: 2 }, andamios: { g: 0, n: 2 }, albanil: { g: 0, n: 1 }, lindes: { g: 0, n: 2 }, cosecha: { g: 0, n: 2 }, planos: { g: 0, n: 2 }, veta: { g: 0, n: 2 }, biblioteca: { g: 0, n: 1, punto: true },
  tenderete: { g: 1, n: 6 }, diezmo: { g: 1, n: 4 }, mercado: { g: 1, n: 2 }, socio: { g: 1, n: 2 }, aduana: { g: 1, n: 2 }, contrato: { g: 1, n: 2 },
  chisme: { g: 2, n: 3 }, banquete: { g: 2, n: 2 }, soborno: { g: 2, n: 2 }, desvio: { g: 2, n: 2 }, campana: { g: 2, n: 2 }, zancadilla: { g: 2, n: 2 }, destierro: { g: 2, n: 2 }, ratones: { g: 2, n: 2 }, fuero: { g: 2, n: 1, punto: true },
};
export const PLANOS = [0, 0, 1, 0, 2], VARADERO = [0, 0, 1, 0, 1];   // lo que cuesta, con los planos, una ciudad o una atarazana
export const TIRADAS = Array.from({ length: 36 }, (_, i) => 11 + 10 * Math.floor(i / 6) + (i % 6));   // dado claro y dado rojo, en dos cifras
const DA_GENERO = { bosque: 5, pasto: 6, monte: 7 };   // lo que las ciudades sacan además del recurso

export const murallas = {
  prepara(P) {
    const J = P.J; J.meta = P.con('mar') ? J.meta + 2 : P.con('rumbo') ? J.meta + 5 : 13; J.inicios[1] = 'ciudad'; J.banco.push(12, 12, 12); J.mazo = [];
    J.jug.forEach((p) => { p.m.push(0, 0, 0); p.niv = [0, 0, 0]; p.tropa = []; p.muros = []; p.defensas = 0; p.actas = []; p.sellos = []; });
    J.mur = { flota: 0, ataques: 0, suerte: null, torre: [-1, -1, -1], torreV: [-1, -1, -1], tienda: null, feria: [], andamio: -1, blanco: 0, rojo: 0, fijo: false, contrato: [], mazos: [0, 1, 2].map((g) => mezcla(J, Object.entries(ACTAS).flatMap(([k, a]) => (a.g === g ? Array(a.n).fill(k) : [])))) };
  },

  // ---------- consultas ----------
  // En «Lobos en la costa» los guardias van por los bordes, así que no ocupan cruces
  tropaEn: (P, v) => (P.J.asalto ? null : murallas.duenoTropa(P, v)),
  duenoTropa(P, v) { for (let j = 0; j < P.J.jug.length; j++) { const g = P.J.jug[j].tropa.find((x) => x.v === v); if (g) return { j, g }; } return null; },
  fuerza: (P, j) => P.J.jug[j].tropa.reduce((s, g) => s + (g.a ? g.n : 0), 0),
  // Con «Rumbo incierto» las atarazanas no cuentan como ciudades: ni las atacan, ni llevan muralla ni monumento
  villas: (p) => (p.darsenas ? p.ciudades.filter((v) => !(v in p.darsenas)) : p.ciudades),
  ciudades: (P) => P.J.jug.reduce((s, p) => s + murallas.villas(p).length, 0),
  sueltas: (P, j) => murallas.villas(P.J.jug[j]).filter((v) => !P.J.mur.torreV.includes(v) && !P.pregunta('tomado', v)),   // ciudades sin monumento
  hueco: (P, j, n) => P.J.jug[j].tropa.filter((g) => g.n === n).length < 2,
  red: (P, j, v) => { const p = P.J.jug[j]; return CRUCE[v].e.filter((e) => p.caminos.includes(e) || p.barcos?.includes(e) || p.puentes?.includes(e)); },
  vacio: (P, v) => P.duenoCruce(v) < 0 && !murallas.tropaEn(P, v),
  plazas: (P, j) => CRUCE.map((_, v) => v).filter((v) => murallas.vacio(P, v) && murallas.red(P, j, v).length && !P.pregunta('vedaGuardia', j, v)),   // cruces libres de su red
  sitiosGuardia(P, j) { if (!murallas.hueco(P, j, 1)) return []; return P.J.asalto ? asalto.perrera(P) : murallas.plazas(P, j); },
  sitiosMuro: (P, j) => { const p = P.J.jug[j]; return p.muros.length >= MUROS ? [] : murallas.villas(p).filter((v) => !p.muros.includes(v)); },
  ascendibles: (P, j) => { const J = P.J, p = J.jug[j]; return p.tropa.filter((g) => g.n < 3 && g.s !== J.ronda && murallas.hueco(P, j, g.n + 1) && (g.n < 2 || p.niv[2] >= 3)).map((g) => g.v); },
  dormidos: (P, j) => P.J.jug[j].tropa.filter((g) => !g.a).map((g) => g.v),
  listos: (P, j) => P.J.jug[j].tropa.filter((g) => g.a && g.r !== P.J.ronda && !P.J.asalto).map((g) => g.v),   // actúan los que ya estaban activos antes de este turno
  // Cruces a los que llega un guardia por la red de su dueño; con «echa», también los de guardias ajenos más débiles
  alcance(P, j, de, n, echa) {
    const L = [], visto = new Set([de]), cola = [de];
    while (cola.length) for (const e of murallas.red(P, j, cola.shift())) for (const w of [BORDE[e].a, BORDE[e].b]) {
      if (visto.has(w)) continue; visto.add(w); const d = P.duenoCruce(w), t = murallas.tropaEn(P, w); if (t && t.j !== j) { if (echa && t.g.n < n) L.push(w); continue; } if (d >= 0 && d !== j) continue; cola.push(w); if (d < 0 && !t && !P.pregunta('vedaGuardia', j, w)) L.push(w);
    }
    return L;
  },
  destinos(P, j, v) { const g = P.J.jug[j].tropa.find((x) => x.v === v); return g ? murallas.alcance(P, j, v, g.n, true) : []; },
  // Guardias que pueden echar al ladrón (o al corsario) de al lado
  vigilantes(P, j) { const J = P.J; if (J.carretas) { const V = new Set(J.carretas.lobos.flatMap((e) => [BORDE[e].a, BORDE[e].b])); return murallas.listos(P, j).filter((v) => V.has(v)); } if (!J.mur.ataques) return []; const V = new Set([...(J.ladron >= 0 ? HEX[J.ladron].v : []), ...(P.con('mar') && J.corsario >= 0 ? HEX[J.corsario].v : [])]); return murallas.listos(P, j).filter((v) => V.has(v)); },
  rescatable: (P, j) => !!P.J.rios && P.J.jug[j].plata >= RESCATE,
  costeMejora: (P, j, g) => uno(5 + g, P.J.jug[j].niv[g] + 1, 8),
  // Por qué no se puede mejorar una pista, o '' si solo falta pagar
  noMejora(P, j, g) { const p = P.J.jug[j], n = p.niv[g]; return n >= NIVELES ? 'completa' : !murallas.villas(p).length ? 'ciudad' : n >= 3 && P.J.mur.torre[g] !== j && !murallas.sueltas(P, j).length ? 'otra ciudad' : ''; },
  // Losas donde cabe el tenderete (sin contar las que hayan tomado los lobos) y cuántas de un recurso tocan los edificios de j
  sitiosTienda: (P, j) => { const J = P.J, p = J.jug[j]; return [...new Set([...p.poblados, ...p.ciudades].flatMap((v) => CRUCE[v].h))].filter((h) => da(J.hex[h].t) >= 0 && J.mur.tienda?.h !== h && !(J.asalto && asalto.tomada(P, h))); },
  tocadas: (P, j, r) => { const p = P.J.jug[j]; return [...new Set([...p.poblados, ...p.ciudades].flatMap((v) => CRUCE[v].h))].filter((h) => da(P.J.hex[h].t) === r).length; },
  numerables(P) { const J = P.J; return J.hex.map((_, h) => h).filter((h) => { const x = J.hex[h]; return x.n && !x.n2 && ![2, 6, 8, 12].includes(x.n) && (da(x.t) >= 0 || x.t === 'oro' || x.t === 'filon') && !J.asalto?.costa.includes(h); }); },   // números que se pueden cambiar de sitio
  // Caminos y barcos con una punta suelta: sin edificio, guardia ni otro tramo de su dueño
  cabos(P) { const L = []; P.J.jug.forEach((p, j) => { const mio = (v, e) => p.poblados.includes(v) || p.ciudades.includes(v) || murallas.tropaEn(P, v)?.j === j || murallas.red(P, j, v).some((k) => k !== e); for (const e of [...p.caminos, ...(p.barcos || [])]) if ([BORDE[e].a, BORDE[e].b].some((v) => !mio(v, e))) L.push(e); }); return L; },
  tumbables: (P, j) => (P.J.asalto ? [] : P.J.jug.flatMap((p, i) => (i === j ? [] : p.tropa.map((g) => g.v))).filter((v) => murallas.red(P, j, v).length)),
  planeables(P, j) { const m = P.J.jug[j].m; return { ciudad: cabe(m, PLANOS) ? P.sitiosCiudad(j) : [], atarazana: P.J.rumbo && cabe(m, VARADERO) ? P.pregunta('varaderos', j) || [] : [] }; },
  vecinos: (P, j, h) => [...new Set(HEX[h].v.filter((v) => !P.pregunta('tomado', v)).map((v) => P.duenoCruce(v)))].filter((d) => d >= 0 && d !== j && suma(P.J.jug[d].m) && !P.pregunta('intocable', d)),
  // A quién o dónde se puede jugar una carta: null si no se puede; si no hace falta elegir nada, una lista vacía
  blancos(P, j, c) {
    const J = P.J, p = J.jug[j], M = J.mur, otros = J.jug.map((_, i) => i).filter((i) => i !== j), L = (x) => (x.length ? x : null), hay = (i) => suma(J.jug[i].m), pt = (i) => P.puntosVisibles(i), H = HEX.map((_, h) => h);
    if (c === 'trucado') return J.fase === 'tirar' && !J.segunda ? TIRADAS.filter((x) => !P.pregunta('repite', Math.floor(x / 10) + (x % 10))) : null; if (J.fase !== 'jugar') return null;
    switch (c) {
      case 'andamios': return M.andamio === j ? null : []; case 'cosecha': return murallas.tocadas(P, j, 2) && J.banco[2] ? [] : null; case 'veta': return murallas.tocadas(P, j, 4) && J.banco[4] ? [] : null;
      case 'peones': return P.sitiosCamino(j).length || P.cuenta('trazosLibres', j) ? [] : null; case 'albanil': return L(murallas.sitiosMuro(P, j)); case 'forja': return L(murallas.ascendibles(P, j));
      case 'planos': { const Q = murallas.planeables(P, j); return L([...new Set([...Q.ciudad, ...Q.atarazana])]); } case 'lindes': { const N = murallas.numerables(P); return new Set(N.map((h) => J.hex[h].n)).size > 1 ? N : null; }
      case 'tenderete': return L(murallas.sitiosTienda(P, j)); case 'mercado': return L([0, 1, 2, 3, 4, 5, 6, 7].filter((r) => P.tasa(j, r) > 2)); case 'aduana': return [5, 6, 7]; case 'diezmo': return [0, 1, 2, 3, 4];
      case 'contrato': return !M.contrato.length && suma(p.m.slice(0, 5)) && otros.some((i) => i < P.n && hay(i)) ? [] : null; case 'socio': return L(otros.filter((i) => pt(i) > pt(j) && hay(i)));
      case 'banquete': return otros.some((i) => pt(i) > pt(j) && hay(i)) ? [] : null; case 'ratones': return otros.some((i) => i < P.n && pt(i) >= pt(j) && hay(i) > 1) ? [] : null;
      case 'campana': return murallas.dormidos(P, j).length ? [] : null; case 'soborno': return L(otros.filter((i) => J.jug[i].tropa.length)); case 'chisme': return L(otros.filter((i) => J.jug[i].actas.length));
      case 'zancadilla': return J.asalto ? (J.asalto.costa.some((h) => J.asalto.lobos[h]) ? [] : null) : L(murallas.tumbables(P, j)); case 'desvio': return L(murallas.cabos(P).filter((e) => !P.pregunta('vedaQuitar', j, e)));
      case 'destierro': return J.carretas ? [] : J.asalto ? L(H.filter((h) => murallas.vecinos(P, j, h).length)) : !M.ataques ? null : J.rumbo ? [] : L(H.filter((h) => h !== J.ladron && P.sitioLadron(h)));
    }
    return null;
  },

  // ---------- ganchos ----------
  genero: (P, t) => DA_GENERO[t],
  corta(P, j, v) { const t = murallas.tropaEn(P, v); if (t && t.j !== j) return true; },
  vedaPoblado(P, j, v) { if (murallas.tropaEn(P, v)) return true; },
  vedaCiudad(P, j, v) { const R = P.J.jug[j].ruinas; if (R?.length && !R.includes(v)) return true; },
  trasCiudad(P, j, v) { const R = P.J.jug[j].ruinas, k = R ? R.indexOf(v) : -1; if (k >= 0) R.splice(k, 1); },
  ancla(P, j, v) { if (!P.J.asalto && P.J.jug[j].tropa.some((g) => g.v === v)) return true; },   // un guardia en la punta cierra la ruta de barcos
  tasa(P, j, r) { const J = P.J, M = J.mur; if ((j === J.turno && M.feria.includes(r)) || (r >= 5 && J.jug[j].niv[1] >= 3) || (M.tienda?.j === j && da(J.hex[M.tienda.h].t) === r)) return 2; },
  puntos(P, j) { const J = P.J, p = J.jug[j]; return J.mur.torre.filter((x) => x === j).length * 2 + p.defensas + p.sellos.length + (J.mur.tienda?.j === j ? 1 : 0); },
  mano: (P, j) => P.J.jug[j].muros.length * 2,
  sinLadron(P) { if (!P.J.mur.ataques && !P.J.asalto && !P.J.carretas) return true; },   // hasta el primer asalto, el ladrón y el corsario no se mueven
  precio(P, j, que, c) { if (P.J.mur.andamio !== j || que !== 'mejora') return; const q = [...c], k = c.findIndex((x) => x > 0); if (k >= 0) q[k]--; return q; },   // los andamios ahorran un género
  trasPago(P, j, que) { if (P.J.mur.andamio === j && que === 'mejora') P.J.mur.andamio = -1; },
  dados(P) { const J = P.J, M = J.mur, k = Math.floor(azar(J) * 6), d = M.rojo ? [M.blanco, M.rojo] : [dado(J), dado(J)]; M.fijo = M.rojo > 0; M.blanco = M.rojo = 0; M.suerte = k < 3 ? 'flota' : k - 3; return d; },
  suceso(P, n, S) {
    const J = P.J, M = J.mur; if (M.suerte === 'flota' && J.asalto) { asalto.unLobo(P, J.turno, n, S); return; } if (M.suerte === 'flota') { M.flota++; S.push({ t: 'flota', paso: M.flota }); if (M.flota >= PASOS) murallas.asalto(P, S); return; }
    const g = M.suerte, L = P.enOrden().filter((j) => J.jug[j].niv[g] && J.dados[1] <= J.jug[j].niv[g] + 1); S.push({ t: 'puerta', g, rojo: J.dados[1], L }); for (const j of L) murallas.saca(P, j, g, S);
  },
  reparto(P, n, S) { const J = P.J; if (n !== 7) for (const j of P.enOrden()) if (J.jug[j].niv[0] >= 3 && !J.cobro?.includes(j) && suma(J.banco.slice(0, 5))) P.pide(j, 'libre'); },
  finTurno(P, j) { const M = P.J.mur; M.feria = []; M.contrato = []; M.andamio = -1; M.blanco = M.rojo = 0; if (P.J.jug[j].actas.length > MANO_ACTAS) P.pide(j, 'sobra'); },

  // ---------- la flota ----------
  asalto(P, S) {
    const J = P.J, M = J.mur, F = J.jug.map((_, j) => murallas.fuerza(P, j)), total = suma(F), contra = murallas.ciudades(P), gana = total >= contra; M.flota = 0; M.ataques++; S.push({ t: 'asaltoFlota', F, total, contra, gana });
    if (gana) { const max = Math.max(...F), L = P.enOrden().filter((j) => F[j] === max); if (max > 0 && L.length === 1) { J.jug[L[0]].defensas++; S.push({ t: 'defensa', j: L[0] }); } else if (max > 0) for (const j of L) P.pide(j, 'premio'); }
    else { const V = P.enOrden().filter((j) => murallas.sueltas(P, j).length), min = Math.min(...V.map((j) => F[j])); for (const j of V.filter((x) => F[x] === min)) { const C = murallas.sueltas(P, j); if (C.length === 1 && !murallas.rescatable(P, j)) murallas.saquea(P, j, C[0], S); else P.pide(j, 'pierde'); } }
    for (const p of J.jug) for (const g of p.tropa) g.a = false; S.push({ t: 'descansan' });
  },
  // Si ya están en el tablero los cinco poblados, la ciudad queda en ruinas: cuenta como poblado, pero hay que levantarla antes que ninguna otra
  saquea(P, j, v, S) { const p = P.J.jug[j]; if (p.poblados.length >= LIMITE.poblado) (p.ruinas ||= []).push(v); p.ciudades.splice(p.ciudades.indexOf(v), 1); p.poblados.push(v); const m = p.muros.indexOf(v); if (m >= 0) p.muros.splice(m, 1); S.push({ t: 'saqueo', j, v }); },
  // Roba una carta de ciudad. Con más de cuatro en la mano hay que devolver: quien tiene el turno, al acabarlo; las demás personas, en el acto
  saca(P, j, g, S) {
    const J = P.J, p = J.jug[j], c = J.mur.mazos[g].pop(); if (!c) return; if (ACTAS[c].punto) { p.sellos.push(c); S.push({ t: 'sello', j, c }); return; }
    p.actas.push(c); S.push({ t: 'acta', j, c, g }); if (j !== J.turno && p.actas.length > MANO_ACTAS && !J.espera.some((q) => q.j === j && q.que === 'sobra')) P.pide(j, 'sobra');
  },
  // Un guardia al que echan se recoloca en su red o, si no le queda sitio, se retira
  reubica(P, t, v, S) { const V = murallas.alcance(P, t.j, v, t.g.n, false); if (V.length && t.j >= P.n) { t.g.v = V[0]; P.J.jug[t.j].tropa.push(t.g); S.push({ t: 'replie', j: t.j, de: v, v: V[0] }); } else if (V.length) P.pide(t.j, 'replie', { v, x: t.g }); else S.push({ t: 'retira', j: t.j, v }); },
  sube(P, j, v, S) { const J = P.J, g = J.jug[j].tropa.find((x) => x.v === v); g.n++; g.s = J.ronda; S.push({ t: 'asciende', j, v, n: g.n }); P.avisa('trasAscenso', j, g.n, S); },
  entrega(P, de, a, m, S, oculto) { const J = P.J; m.forEach((n, r) => { if (n) { J.jug[de].m[r] -= n; J.jug[a].m[r] += n; S.push({ t: 'entrega', de, j: a, r, n, ...(oculto ? { oculto } : {}) }); } }); },
  trueca(P, j, k, r, g, S) { const a = P.J.jug[j].m, b = P.J.jug[k].m; a[r]--; b[r]++; b[g]--; a[g]++; S.push({ t: 'trato', j, con: k, doy: uno(r, 1, 8), pido: uno(g, 1, 8) }); },
  // Un guardia deja a su dueño y otro del mismo nivel, o del más alto que quede libre, entra en el otro bando
  deserta(P, de, v, a, S) {
    const J = P.J, q = J.jug[de], g = q.tropa.find((x) => x.v === v); q.tropa.splice(q.tropa.indexOf(g), 1); S.push({ t: 'deserta', j: de, v, a }); P.repasaRuta(S); let n = g.n; while (n > 0 && !murallas.hueco(P, a, n)) n--; if (!n) return;
    if (J.asalto) { J.jug[a].tropa.push({ v, n, a: g.a, r: -1, s: -1 }); S.push({ t: 'acoge', j: a, v, n }); } else if (murallas.plazas(P, a).length) P.pide(a, 'acoge', { n, a: g.a });
  },
  erige(P, j, g, v, S) { const M = P.J.mur, de = M.torre[g]; M.torre[g] = j; M.torreV[g] = v; S.push({ t: 'monumento', j, g, v, de }); },

  elige: {
    libre(P, q, a, { S, no, listo }) { if (!(a.r >= 0 && a.r < 5) || !P.J.banco[a.r]) no('recurso'); listo(); P.recibe(q.j, a.r, 1, S); },
    premio(P, q, a, { J, S, no, listo }) { if (!(a.g >= 0 && a.g < 3) || (!J.mur.mazos[a.g].length && J.mur.mazos.some((m) => m.length))) no('mazo'); listo(); murallas.saca(P, q.j, a.g, S); },
    pierde(P, q, a, { S, p, no, listo }) { if (a.paga) { if (!murallas.rescatable(P, q.j)) no('reales'); listo(); S.push({ t: 'rescate', j: q.j }); p.plata -= RESCATE; S.push({ t: 'plata', j: q.j, n: -RESCATE, por: 'rescate' }); P.avisa('trasPlata', S); return; } if (!murallas.sueltas(P, q.j).includes(a.v)) no('ciudad'); listo(); murallas.saquea(P, q.j, a.v, S); },
    sobra(P, q, a, { J, S, p, no, listo }) { const i = p.actas.indexOf(a.c); if (i < 0) no('carta'); listo(); p.actas.splice(i, 1); J.mur.mazos[ACTAS[a.c].g].unshift(a.c); S.push({ t: 'devuelve', j: q.j, c: a.c }); if (p.actas.length > MANO_ACTAS) P.pide(q.j, 'sobra'); },
    monumento(P, q, a, { S, no, listo }) { if (!murallas.sueltas(P, q.j).includes(a.v)) no('ciudad'); listo(); murallas.erige(P, q.j, q.g, a.v, S); },
    replie(P, q, a, { S, p, no, listo }) { if (!murallas.alcance(P, q.j, q.v, q.x.n, false).includes(a.v)) no('cruce'); listo(); p.tropa.push({ ...q.x, v: a.v }); S.push({ t: 'replie', j: q.j, de: q.v, v: a.v }); P.repasaRuta(S); },
    // Lo que preguntan algunas cartas de ciudad
    templa(P, q, a, { S, no, listo }) { if (a.v === undefined) { listo(); return; } if (!murallas.ascendibles(P, q.j).includes(a.v)) no('ese guardia no'); listo(); murallas.sube(P, q.j, a.v, S); },   // el segundo ascenso de la forja, si se quiere
    socio(P, q, a, { J, S, no, listo }) { const o = J.jug[q.de], m = a.m; if (!m || m.length > o.m.length || m.some((x) => !(x >= 0)) || suma(m) !== q.n || !cabe(o.m, m)) no('cartas'); listo(); murallas.entrega(P, q.de, q.j, m, S, true); },
    brinda(P, q, a, { S, p, no, listo }) { const m = a.m; if (!m || m.length > p.m.length || m.some((x) => !(x >= 0)) || suma(m) !== q.n || !cabe(p.m, m)) no('cartas'); listo(); murallas.entrega(P, q.j, q.a, m, S, true); },
    cambia(P, q, a, { S, p, no, listo }) { if (!(a.g >= 5 && a.g < 8) || !p.m[a.g]) no('género'); listo(); murallas.trueca(P, q.a, q.j, q.r, a.g, S); },
    deserta(P, q, a, { J, S, no, listo }) { if (!(q.L || J.jug[q.de].tropa.map((g) => g.v)).includes(a.v)) no('ese guardia no'); listo(); murallas.deserta(P, q.de, a.v, q.a, S); },
    acoge(P, q, a, { S, p, no, listo }) { if (!murallas.plazas(P, q.j).includes(a.v)) no('cruce'); listo(); p.tropa.push({ v: a.v, n: q.n, a: q.a, r: -1, s: -1 }); S.push({ t: 'acoge', j: q.j, v: a.v, n: q.n }); P.repasaRuta(S); },
    recoloca(P, q, a, { J, S, p, no, listo }) {   // el tramo propio que se acaba de quitar, si se quiere volver a poner
      if (a.e === undefined) { listo(); return; } const b = q.pieza === 'barco'; if (!(b ? P.sitiosBarco(q.j) : P.sitiosCamino(q.j)).includes(a.e)) no('sitio'); listo(); (b ? p.barcos : p.caminos).push(a.e); if (b) (J.nuevos ||= []).push(a.e); S.push({ t: q.pieza, j: q.j, e: a.e, vuelve: true }); P.traslado = true; P.trazado(q.j, a.e, S, false, false); P.traslado = false;
    },
    espia(P, q, a, { J, S, p, no, listo }) { const o = J.jug[q.de], i = o.actas.indexOf(a.c); if (i < 0) no('carta'); listo(); o.actas.splice(i, 1); p.actas.push(a.c); S.push({ t: 'chisme', j: q.j, de: q.de, c: a.c }); },
  },

  acciones: {
    mejora(P, a, { J, S, j, p, no, paga }) {
      const g = a.g, M = J.mur; if (J.fase !== 'jugar') no('fase'); if (!(g >= 0 && g < 3) || murallas.noMejora(P, j, g)) no('esa mejora no'); const c = P.precio(j, 'mejora', murallas.costeMejora(P, j, g)); if (!cabe(p.m, c)) no('faltan géneros');
      paga(c); P.avisa('trasPago', j, 'mejora'); const n = ++p.niv[g]; S.push({ t: 'mejora', j, g, n }); if (J.asalto) asalto.unLobo(P, j, dado(J) + dado(J), S); const de = M.torre[g]; if (de === j || !(n === 4 && de < 0) && !(n === 5 && (de < 0 || J.jug[de].niv[g] < 5))) return;
      const C = murallas.sueltas(P, j); if (C.length === 1) murallas.erige(P, j, g, C[0], S); else P.pide(j, 'monumento', { g });
    },
    muralla(P, a, { J, S, j, p, no, paga }) { if (J.fase !== 'jugar' || !cabe(p.m, MURO)) no('faltan recursos'); if (!murallas.sitiosMuro(P, j).includes(a.v)) no('sitio'); paga(MURO); p.muros.push(a.v); S.push({ t: 'muralla', j, v: a.v }); },
    alista(P, a, { J, S, j, p, no, paga }) { if (J.fase !== 'jugar' || !cabe(p.m, ALISTA)) no('faltan recursos'); if (!murallas.sitiosGuardia(P, j).includes(a.v)) no('sitio'); paga(ALISTA); p.tropa.push({ v: a.v, n: 1, a: false, r: -1, s: -1 }); S.push({ t: 'alista', j, v: a.v }); P.repasaRuta(S); P.avisa('trasGuardia', j, 1, S); },
    asciende(P, a, { J, S, j, p, no, paga }) { if (J.fase !== 'jugar' || !cabe(p.m, ALISTA)) no('faltan recursos'); if (!murallas.ascendibles(P, j).includes(a.v)) no('ese guardia no'); paga(ALISTA); murallas.sube(P, j, a.v, S); },
    activa(P, a, { J, S, j, p, no, paga }) { if (J.fase !== 'jugar' || !cabe(p.m, ACTIVA)) no('faltan recursos'); if (!murallas.dormidos(P, j).includes(a.v)) no('ese guardia no'); paga(ACTIVA); const g = p.tropa.find((x) => x.v === a.v); g.a = true; g.r = J.ronda; S.push({ t: 'activa', j, v: a.v }); },
    // Mover un guardia; si en el cruce hay uno ajeno más débil, lo echa y su dueño lo recoloca
    marcha(P, a, { J, S, j, p, no }) {
      if (J.fase !== 'jugar' || !murallas.listos(P, j).includes(a.de)) no('ese guardia no puede moverse'); if (!murallas.destinos(P, j, a.de).includes(a.v)) no('sitio'); const g = p.tropa.find((x) => x.v === a.de), t = murallas.tropaEn(P, a.v); g.a = false;
      if (t) { const q = J.jug[t.j]; q.tropa.splice(q.tropa.indexOf(t.g), 1); g.v = a.v; S.push({ t: 'marcha', j, de: a.de, v: a.v, echa: t.j }); murallas.reubica(P, t, a.v, S); }
      else { g.v = a.v; S.push({ t: 'marcha', j, de: a.de, v: a.v }); } P.repasaRuta(S);
    },
    ahuyenta(P, a, { J, S, j, p, no }) { if (J.fase !== 'jugar' || !murallas.vigilantes(P, j).includes(a.v)) no('ese guardia no llega'); p.tropa.find((x) => x.v === a.v).a = false; J.vuelve = 'jugar'; S.push({ t: 'ahuyenta', j, v: a.v }); if (J.carretas) P.pide(j, 'lobo', { de: J.carretas.lobos.filter((e) => BORDE[e].a === a.v || BORDE[e].b === a.v) }); else P.sueltaLadron(S); },
    // Jugar una carta de ciudad: vuelve al fondo de su mazo y hace lo suyo
    acta(P, a, { J, S, j, p, no, paga }) {
      const c = a.c, x = a.x, M = J.mur, i = p.actas.indexOf(c); if (i < 0) no('no tienes esa carta'); const B = murallas.blancos(P, j, c); if (!B) no('esa carta ahora no');
      if (B.length && !(c === 'lindes' ? Array.isArray(x) && x.length === 2 && x.every((h) => B.includes(h)) && J.hex[x[0]].n !== J.hex[x[1]].n : c === 'planos' ? murallas.planeables(P, j)[a.en || 'ciudad']?.includes(x) : B.includes(x))) no('destino');
      p.actas.splice(i, 1); M.mazos[ACTAS[c].g].unshift(c); S.push({ t: 'juega', j, c, x }); const otros = P.enOrden().filter((k) => k !== j), pt = J.jug.map((_, k) => P.puntosVisibles(k)), hay = (k) => suma(J.jug[k].m);
      switch (c) {
        case 'andamios': M.andamio = j; break; case 'mercado': M.feria.push(x); break; case 'trucado': M.blanco = Math.floor(x / 10); M.rojo = x % 10; break;
        case 'cosecha': P.recibe(j, 2, 2 * murallas.tocadas(P, j, 2), S); break; case 'veta': P.recibe(j, 4, 2 * murallas.tocadas(P, j, 4), S); break;
        case 'peones': J.vuelve = 'jugar'; J.fase = 'caminos'; J.gratis = 2; break;
        case 'albanil': p.muros.push(x); S.push({ t: 'muralla', j, v: x }); break;
        case 'forja': murallas.sube(P, j, x, S); if (murallas.ascendibles(P, j).length) P.pide(j, 'templa'); break;
        case 'lindes': [J.hex[x[0]].n, J.hex[x[1]].n] = [J.hex[x[1]].n, J.hex[x[0]].n]; S.push({ t: 'lindes', j, h: [...x] }); break;
        case 'planos': if (a.en === 'atarazana') { paga(VARADERO); P.pregunta('vara', j, x, S); } else { paga(PLANOS); P.agranda(j, x, S); } break;
        case 'tenderete': M.tienda = { j, h: x }; S.push({ t: 'tenderete', j, h: x }); break;
        case 'aduana': case 'diezmo': { let n = 0; for (const k of otros) { const q = Math.min(c === 'aduana' ? 1 : 2, J.jug[k].m[x]); if (q) { murallas.entrega(P, k, j, uno(x, q, 8), S); n++; } } if (!n) S.push({ t: 'nada', j, r: x }); break; }
        case 'contrato': M.contrato = otros.filter(hay); break;
        case 'socio': if (hay(x) <= 2) murallas.entrega(P, x, j, [...J.jug[x].m], S, true); else P.pide(j, 'socio', { de: x, n: 2 }); break;
        case 'banquete': for (const k of otros.filter((q) => pt[q] > pt[j] && hay(q))) if (hay(k) <= 2) murallas.entrega(P, k, j, [...J.jug[k].m], S, true); else P.pide(k, 'brinda', { a: j, n: 2 }); break;
        case 'ratones': J.descartes = {}; for (const k of otros) if (pt[k] >= pt[j] && hay(k) > 1) J.descartes[k] = Math.floor(hay(k) / 2); J.vuelve = 'jugar'; J.roedores = true; J.fase = 'descartar'; S.push({ t: 'roen', j, descartes: { ...J.descartes } }); break;
        case 'campana': for (const g of p.tropa) if (!g.a) { g.a = true; g.r = J.ronda; } S.push({ t: 'campana', j }); break;
        case 'chisme': { const o = J.jug[x]; if (new Set(o.actas).size > 1) P.pide(j, 'espia', { de: x }); else { const y = o.actas.pop(); p.actas.push(y); S.push({ t: 'chisme', j, de: x, c: y }); } break; }
        case 'soborno': {   // la persona elige cuál se va; de un vecino neutral se va el más débil
          const T = J.jug[x].tropa, min = Math.min(...T.map((g) => g.n)), L = x < P.n ? T : T.filter((g) => g.n === min); if (L.length === 1) murallas.deserta(P, x, L[0].v, j, S); else P.pide(x < P.n ? x : j, 'deserta', { de: x, a: j, L: L.map((g) => g.v) }); break;
        }
        case 'zancadilla': { if (J.asalto) { P.pide(j, 'cepo'); break; } const t = murallas.duenoTropa(P, x), T = J.jug[t.j].tropa; T.splice(T.indexOf(t.g), 1); S.push({ t: 'tumba', j, de: t.j, v: x }); murallas.reubica(P, t, x, S); P.repasaRuta(S); break; }
        case 'desvio': {
          const de = P.duenoBorde(x), q = J.jug[de], b = !q.caminos.includes(x), T = b ? q.barcos : q.caminos, pieza = b ? 'barco' : 'camino'; T.splice(T.indexOf(x), 1); if (q.rota === x) q.rota = -1; if (J.nuevos) J.nuevos = J.nuevos.filter((e) => e !== x);
          S.push({ t: 'desvio', j, de, e: x, pieza }); P.avisa('trasQuitar', j, x, S); P.repasaRuta(S); if (de === j && (b ? P.sitiosBarco(j) : P.sitiosCamino(j)).length) P.pide(j, 'recoloca', { pieza }); break;
        }
        case 'destierro': {
          if (J.carretas) { P.pide(j, 'lobo'); break; } if (J.rumbo && !J.asalto) { P.pide(j, 'corsario', { todos: true }); break; } const V = murallas.vecinos(P, j, x); if (!J.asalto) { J.ladron = x; J.enMar = false; S.push({ t: 'ladron', j, h: x }); }
          for (const de of V) { const m = J.jug[de].m; let k = Math.floor(azar(J) * suma(m)), r = 0; while (k >= m[r]) k -= m[r++]; m[r]--; p.m[r]++; S.push({ t: 'robo', j, de, r }); } break;
        }
      }
    },
    // Con un contrato, un recurso para cada persona a cambio de un género, el que ella prefiera
    oferta(P, a, { J, S, j, p, no }) {
      const M = J.mur, i = M.contrato.indexOf(a.a); if (J.fase !== 'jugar' || i < 0) no('a quién'); if (!(a.r >= 0 && a.r < 5) || !p.m[a.r]) no('recurso'); const G = [5, 6, 7].filter((g) => J.jug[a.a].m[g]); M.contrato.splice(i, 1); S.push({ t: 'oferta', j, a: a.a, r: a.r, hay: G.length > 0 });
      if (G.length === 1) murallas.trueca(P, j, a.a, a.r, G[0], S); else if (G.length) P.pide(a.a, 'cambia', { a: j, r: a.r });
    },
  },

  // ---------- pistas para los rivales ----------
  valorCruce(P, j, v) { const J = P.J; let x = 0; for (const h of CRUCE[v].h) if (DA_GENERO[J.hex[h].t]) x += 0.10 * (6 - Math.abs(7 - J.hex[h].n)); return x; },
};
