// «Camino de la feria»: tres lugares de encargo, un carro por persona, peajes y lobos cruzados en los caminos.
import { HEX, CRUCE, BORDE, BASE, trazaMapa, vecinosHex, otro } from './mapas.js';
import { suma, cabe, azar, dado, mezcla, PUNTO } from './base.js';
import { TODAS, NUMEROS, isla, sube, cobra, ACUNAR, abreBolsas, tierras, corazon } from './caminos.js';

// Adónde va cada mercancía y qué se carga en cada lugar
export const LUGARES = ['feria', 'queseria', 'batan'], VA = { queso: 'feria', manta: 'feria', sal: 'queseria', tinte: 'batan' }, CARGA = { feria: ['sal', 'tinte'], queseria: ['queso', 'tinte'], batan: ['manta', 'sal'] };
// Niveles del carro: pasos por turno, reales por entrega, tiradas con las que espanta a un lobo y lo que cuesta llegar a él
export const CARROS = [null, { mp: 4, pago: 1, echa: [] }, { mp: 5, pago: 2, echa: [6], coste: [1, 1, 0, 0, 1] }, { mp: 6, pago: 3, echa: [5, 6], coste: [1, 1, 0, 0, 1] }, { mp: 7, pago: 4, echa: [4, 5, 6], coste: [2, 1, 0, 0, 1] }, { mp: 7, pago: 5, echa: [3, 4, 5, 6], coste: [2, 1, 0, 0, 1] }];
export const BOLSA = 5, PIENSO = 2;
const pila = (J, k) => mezcla(J, CARGA[k].flatMap((c) => Array(6).fill(c)));

export const carretas = {
  tablero(P, J, o) {
    trazaMapa(); const E = TODAS().filter((h) => HEX[h].e.filter((e) => BORDE[e].h.length < 2).length === 3).sort((a, b) => Math.atan2(HEX[a].y, HEX[a].x) - Math.atan2(HEX[b].y, HEX[b].x)), k = Math.floor(azar(J) * 2), H = [E[k], E[k + 2], E[k + 4]], L = mezcla(J, [...LUGARES]), fijo = {}; H.forEach((h, i) => { fijo[h] = L[i]; });
    J.celdas = BASE.map(([q, r], h) => (H.includes(h) ? [q, r, HEX[h].v.reduce((m, v, i) => m | (CRUCE[v].h.length > 1 ? 1 << i : 0), 0)] : [q, r])); trazaMapa(J.celdas);
    return isla(J, o, fijo, [{ h: TODAS().filter((h) => !fijo[h]), tipos: P.con('murallas') ? 'bbbpppttttcccmmm' : 'bbbbppptttcccmmm', nums: NUMEROS.filter((n) => n !== 2 && n !== 12) }], (e) => BORDE[e].h.some((h) => fijo[h]));
  },
  losas(P, J) {
    if (P.con('mar')) {   // en un mapa de «Mar abierto», tres losas de la orilla bien separadas
      const T = tierras(P)[0], S = new Set(T), sin = new Set(J.puertos.flatMap((u) => BORDE[u.e].h)), C = T.filter((h) => HEX[h].e.filter((e) => !BORDE[e].h.some((k) => k !== h && S.has(k))).length >= 2 && !sin.has(h)), Q = (C.length > 4 ? C : T.filter((h) => HEX[h].e.some((e) => !BORDE[e].h.some((k) => k !== h && S.has(k))))), D = (a, b) => Math.hypot(HEX[a].x - HEX[b].x, HEX[a].y - HEX[b].y); let m = null;
      for (let i = 0; i < 80; i++) { const H = mezcla(J, [...Q]).slice(0, 3), x = Math.min(D(H[0], H[1]), D(H[1], H[2]), D(H[0], H[2])) - H.reduce((s, h) => s + (J.hex[h].n ? 0.06 * (6 - Math.abs(7 - J.hex[h].n)) : -0.4), 0); if (!m || x > m.x) m = { x, H }; }
      const L = mezcla(J, [...LUGARES]), libres = m.H.map((h) => J.hex[h].n); m.H.forEach((h, i) => { J.hex[h] = { t: L[i], n: 0 }; }); carretas.sinExtremos(J, libres); J.celdas = J.celdas.map((c, h) => (m.H.includes(h) ? [c[0], c[1], HEX[h].v.reduce((q, v, i) => q | (CRUCE[v].h.some((k) => k !== h && S.has(k)) ? 1 << i : 0), 0)] : c)); trazaMapa(J.celdas); J.puertos = J.puertos.filter((u) => !BORDE[u.e].h.some((h) => m.H.includes(h))); J.corsario = -1;
    }
    J.ladron = -1; const sitios = Object.fromEntries(LUGARES.map((k) => [k, J.hex.findIndex((h) => h.t === k)])), c = P.con('mar') ? corazon(P, tierras(P)[0].filter((h) => !LUGARES.includes(J.hex[h].t))) : HEX.findIndex((h) => !h.q && !h.r), g = Math.floor(azar(J) * 2);
    J.carretas = { sitios, pilas: Object.fromEntries(LUGARES.map((k) => [k, pila(J, k)])), lobos: [0, 2, 4].map((i) => HEX[c].e[i + g]) };
  },
  // Con el 2 y el 12 se tira otra vez, así que ninguna losa puede llevarlos: reciben los números que dejan libres los tres lugares o, si no bastan, uno de los flojos, sin juntar iguales ni rojos
  sinExtremos(J, libres) {
    const extremo = (n) => n === 2 || n === 12, rojo = (n) => n === 6 || n === 8, B = libres.filter((n) => n && !extremo(n)).sort((a, b) => Math.abs(7 - b) - Math.abs(7 - a));
    J.hex.forEach((h, i) => {
      if (!extremo(h.n)) return; const V = vecinosHex[i].map((k) => J.hex[k].n), cabe = (n) => !V.includes(n) && !(rojo(n) && (h.t === 'oro' || V.some(rojo))), k = B.findIndex(cabe);
      h.n = k >= 0 ? B.splice(k, 1)[0] : [3, 11, 4, 10, 5, 9].find(cabe) ?? 3;
    });
  },
  prepara(P) { const J = P.J; J.inicios[1] = 'ciudad'; J.sinRuta = true; abreBolsas(P, BOLSA); for (const p of J.jug) p.carro = { v: -1, nv: 1, carga: null, hechas: 0 }; if (!P.con('murallas')) J.mazo = mezcla(J, [...Array(16).fill('guardia'), ...Array(3).fill('cuadrilla'), ...Array(3).fill('arre'), ...PUNTO.slice(0, 3)]); sube(P, 3, 2, 3); },

  // ---------- consultas ----------
  lugar: (P, v) => (CRUCE[v]?.c ? P.J.hex[CRUCE[v].h[0]].t : null),
  centro: (P, k) => HEX[P.J.carretas.sitios[k]].c,
  // Los lados de un lugar de encargo que dan al mar no son camino
  vedado: (P, e) => !BORDE[e].c && P.agua(e) && BORDE[e].h.some((h) => LUGARES.includes(P.J.hex[h].t)),
  // Lo que cuesta pasar por un borde: 1 paso si hay camino, 2 si no lo hay o se ha caído, y 2 más si lo corta un lobo; el camino ajeno, además, un real
  coste(P, j, e) { const d = P.duenoBorde(e); return { mp: (d >= 0 && P.J.jug[d].rota !== e ? 1 : 2) + (P.J.carretas.lobos.includes(e) ? 2 : 0), peaje: d >= 0 && d !== j ? 1 : 0, d }; },
  pasos(P, j) { const J = P.J, S = J.salida, p = J.jug[j]; if (J.fase !== 'salida' || !S || S.fin) return []; return CRUCE[p.carro.v].e.filter((e) => !carretas.vedado(P, e)).map((e) => ({ e, v: otro(e, p.carro.v), ...carretas.coste(P, j, e) })).filter((x) => x.mp <= S.mp && x.peaje <= p.plata); },
  // Lobos que cortan el paso al carro y a los que aún puede intentar espantar
  molestos(P, j) { const J = P.J, S = J.salida, p = J.jug[j]; return J.fase === 'salida' && S && !S.fin && CARROS[p.carro.nv].echa.length ? J.carretas.lobos.filter((e) => (BORDE[e].a === p.carro.v || BORDE[e].b === p.carro.v) && !S.probados.includes(e)) : []; },
  sitiosLobo(P, de, sinCamino = false) { return BORDE.map((_, e) => e).filter((e) => e !== de && (P.tierra(e) || P.con('mar')) && !P.J.carretas.lobos.includes(e) && !carretas.vedado(P, e) && !(sinCamino && P.duenoBorde(e) >= 0)); },

  // ---------- ganchos ----------
  vedaPoblado(P, j, v) { if (CRUCE[v].c) return true; }, vedaCamino(P, j, e) { if (carretas.vedado(P, e)) return true; }, vedaBarco(P, j, e) { if (BORDE[e].c) return true; }, vedaLadron: () => true, vedaCorsario: () => true, vedaGuardia(P, j, v) { if (CRUCE[v].c) return true; },
  repite(P, n) { if (n === 2 || n === 12) return true; },
  puntos(P, j) { const c = P.J.jug[j].carro; return c.hechas + (c.nv === 5 ? 1 : 0); },
  trasSiete(P) { P.pide(P.J.turno, 'lobo'); return true; },   // sin ladrón: quien saca un 7 mueve un lobo
  usaGuardia(P, j) { P.J.fase = P.J.vuelve; P.pide(j, 'lobo'); return true; },
  trasPoblado(P, j, v, S, ini) { const c = P.J.jug[j].carro; if (ini && P.J.paso >= P.n * (P.J.inicios.length - 1)) { c.v = v; S.push({ t: 'carro', j, v }); } },
  salida(P, j) { const J = P.J; J.salida = carretas.nueva(J.jug[j]); return true; }, nueva: (p) => ({ mp: CARROS[p.carro.nv].mp, trigo: false, probados: [], fin: false, barrio: 0 }),
  finTurno(P) { P.J.salida = null; },
  llega(P, j, S) {
    const J = P.J, p = J.jug[j], c = p.carro, k = carretas.lugar(P, c.v); if (!k) return; J.salida.fin = true;
    if (c.carga && VA[c.carga] === k) { c.hechas++; S.push({ t: 'reparto', j, k, c: c.carga, n: c.hechas }); c.carga = null; cobra(P, j, CARROS[c.nv].pago, S, 'reparto'); }
    if (!c.carga) { const Q = J.carretas.pilas; if (!Q[k].length) Q[k] = pila(J, k); c.carga = Q[k].pop(); S.push({ t: 'carga', j, k, c: c.carga }); }
  },
  elige: {
    // Mover un lobo a otro camino; si es de otra persona, se le roba una carta
    lobo(P, q, a, { J, S, no, listo }) { const L = J.carretas.lobos, i = L.indexOf(a.de); if (i < 0 || (q.de && !q.de.includes(a.de)) || !carretas.sitiosLobo(P, a.de, q.camino).includes(a.a)) no('sitio'); listo(); L[i] = a.a; S.push({ t: 'lobo', j: q.j, de: a.de, a: a.a }); const d = P.duenoBorde(a.a); if (d >= 0 && d < P.n && d !== q.j && suma(J.jug[d].m) && !P.pregunta('intocable', d)) { J.vuelve = J.fase; P.roba(q.j, d, S); } },
  },
  acciones: {
    ...ACUNAR,
    mejoraCarro(P, a, { J, S, j, p, no, paga }) { const N = CARROS[p.carro.nv + 1]; if (J.fase !== 'jugar' || !N || !cabe(p.m, N.coste)) no('mejora del carro'); paga(N.coste); p.carro.nv++; S.push({ t: 'mejoraCarro', j, n: p.carro.nv }); },
    rueda(P, a, { J, S, j, p, no }) {
      const x = carretas.pasos(P, j).find((q) => q.v === a.v); if (!x) no('paso'); const de = p.carro.v; J.salida.mp -= x.mp; p.carro.v = a.v; S.push({ t: 'rueda', j, de, v: a.v, e: x.e }); if (x.peaje) { cobra(P, j, -1, S, 'peaje'); if (x.d < P.n) cobra(P, x.d, 1, S, 'peaje'); else if (++J.salida.barrio % 2 === 0) cobra(P, 1 - j, 1, S, 'peaje'); } carretas.llega(P, j, S);   // en una mesa de dos, de lo que se paga a los barrios, la mitad es para la otra persona
    },
    pienso(P, a, { J, S, j, p, no, paga }) { if (J.fase !== 'salida' || !J.salida || J.salida.fin || J.salida.trigo || !p.m[2]) no('pienso'); paga([0, 0, 1, 0, 0]); J.salida.trigo = true; J.salida.mp += PIENSO; S.push({ t: 'pienso', j }); },
    // Espantar a un lobo con el dado: si sale uno de los números del carro, se va a otro camino
    espanta(P, a, { J, S, j, p, no }) { if (!carretas.molestos(P, j).includes(a.e)) no('lobo'); if (!carretas.sitiosLobo(P, a.e).includes(a.a)) no('sitio'); const d = dado(J), ok = CARROS[p.carro.nv].echa.includes(d); if (ok) J.carretas.lobos[J.carretas.lobos.indexOf(a.e)] = a.a; else J.salida.probados.push(a.e); S.push({ t: 'espanta', j, e: a.e, d, ok, a: a.a }); },
    arre(P, a, { J, S, j, p, no, usaCarta }) { if (J.fase !== 'salida') no('fase'); usaCarta('arre'); J.salida = { ...carretas.nueva(p), trigo: J.salida.trigo, probados: J.salida.probados }; },   // otra vuelta, pero el pienso y cada lobo siguen siendo una vez por turno
  },
  valorCruce(P, j, v) { const J = P.J, H = CRUCE[v].h.map((h) => J.hex[h].t); return (H.some((t) => LUGARES.includes(t)) ? 1.4 : 0) + (j >= 0 && J.fase === 'inicio' && J.paso >= P.n ? 0.4 : 0); },
};
