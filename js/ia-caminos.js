// Cómo juegan los rivales con «Caminos y mareas» y con las variantes.
import { HEX, CRUCE, BORDE, otro } from './mapas.js';
import { da, pips, suma, cabe, COSTE } from './base.js';
import { pesca, rios, caravanas, compraReales, COMPRAS, REALES } from './caminos.js';
import { asalto, TROTE, TOMA } from './asalto.js';
import { carretas, CARROS, VA, LUGARES, PIENSO } from './carretas.js';
import { dos } from './variantes.js';
import { valorCruce, utilidad, caro, ruido, destinoCamino, metas, bloqueado } from './ia.js';

const cual = (L, f) => { let m = null, x0 = -1e9; for (const x of L) { const y = f(x); if (y > x0) { x0 = y; m = x; } } return m; };
const rivales = (P, j) => P.enOrden().filter((i) => i !== j), peligro = (P, i) => P.puntosVisibles(i) + suma(P.J.jug[i].m) * 0.15;
const falta = (P, j, g) => caro(g).map((c, r) => Math.max(0, c - P.J.jug[j].m[r]));
// Lo que cambian mis puntos si mi bolsa varía en n reales (en los ríos cuenta quién es más rico y quién más pobre)
function vaiven(P, j, n) { if (!P.con('rios')) return 0; const V = (d) => { const L = P.J.jug.slice(0, P.n).map((p, i) => p.plata + (i === j ? d : 0)), x = L[j]; return (x === Math.max(...L) && L.filter((y) => y === x).length === 1 ? 1 : 0) - (x === Math.min(...L) ? 2 : 0); }; return V(n) - V(0); }

export function metasCam(P, j, L, f) {
  const J = P.J, p = J.jug[j];
  if (J.rios) { const S = rios.sitios(P, j); if (S.length) { const v = (e) => { const w = P.enlaza(j, BORDE[e].a) ? BORDE[e].b : BORDE[e].a; return Math.max(P.libre(w) ? valorCruce(P, j, w) : 0, ...CRUCE[w].v.map((o) => (P.libre(o) ? valorCruce(P, j, o) * 0.6 : 0))); }, e = cual(S, v); L.push({ que: 'puente', e, coste: COSTE.puente, w: (2.2 + v(e) * 0.07 + vaiven(P, j, 3) * 1.1 + (J.ruta !== j && p.largo >= 3 ? 0.5 : 0)) * ruido(f) }); } }
  if (J.asalto && J.mazo.length && !J.mur) { const T = J.asalto.costa.reduce((s, h) => s + J.asalto.lobos[h] * (HEX[h].v.some((v) => P.duenoCruce(v) === j) ? 1.2 : 0.35), 0); L.push({ que: 'carta', w: (2.1 + Math.min(2.2, T * 0.25) + (p.mastines.length < 2 ? 0.9 : 0) - (p.mastines.length > 4 ? 0.8 : 0)) * ruido(f) }); }
  if (J.carretas) {
    const N = CARROS[p.carro.nv + 1]; if (N) L.push({ que: 'mejoraCarro', coste: N.coste, w: (3.9 - p.carro.nv * 0.25 + (p.carro.nv === 4 ? 1.1 : 0)) * ruido(f) });
    const R = new Set((camino(P, j, meta(P, j)) || []).map((x) => x.e)), S = P.sitiosCamino(j).filter((e) => R.has(e)); if (S.length) L.push({ que: 'camino', e: S[0], w: (2.7 + S.length * 0.1) * ruido(f) });
  }
  if (p.rota >= 0) L.push({ que: 'repara', coste: COSTE.camino, w: 2.8 * ruido(f) });
}

// ---------- jugadas sueltas antes de gastar ----------
// En «Mesa para dos», mandar fuera al ladrón que estorba antes de cada tirada
export function entreTiradas(P, j) {
  const J = P.J; return J.jug[j].fichas !== undefined && !J.asalto && !J.carretas && bloqueado(P, j) && dos.puede(P, j) && dos.despejable(P) ? { t: 'despeja' } : null;
}
export function antesCam(P, j, L) {
  const J = P.J, p = J.jug[j], molesta = bloqueado(P, j);
  if (J.pesca) {
    const Z = pesca.receptores(P, j); if (Z.length) return { t: 'zueco', a: cual(Z, (i) => peligro(P, i)) }; const n = suma(p.peces), va = (k) => !pesca.noRed(P, j, k);
    if (molesta && va(2)) return { t: 'red', k: 2 }; if (va(4)) for (const g of L.slice(0, 2)) { const F = falta(P, j, g), r = F.findIndex((x) => x); if (suma(F) === 1 && r < 5 && J.banco[r]) return { t: 'red', k: 4, r }; }
    if (va(7)) return { t: 'red', k: 7, g: J.mur ? [0, 1, 2].find((g) => J.mur.mazos[g].length) : undefined }; if (va(5) && n < 7 && L[0]?.que === 'camino') return { t: 'red', k: 5 };
    if (va(3) && p.peces.length > 5) return { t: 'red', k: 3, de: cual(rivales(P, j).filter((i) => suma(J.jug[i].m)), (i) => peligro(P, i)) };
  }
  if (p.plata >= REALES && compraReales(P, j)) for (const g of L.slice(0, 2)) {
    const F = falta(P, j, g), n = suma(F), r = F.findIndex((x) => x); if (!n || r > 4 || F.slice(5).some((x) => x) || n > Math.min(COMPRAS - (J.compras || 0), Math.floor(p.plata / REALES)) || !J.banco[r]) continue;
    if (vaiven(P, j, -REALES * n) + (['poblado', 'ciudad', 'puente'].includes(g.que) ? 1 : 0) < 0) continue; if (J.carretas && p.plata - REALES * n < 2 && p.carro.nv < 3 && g.que !== 'mejoraCarro') continue; return { t: 'compra', r };
  }
  if (p.fichas !== undefined && dos.puede(P, j)) { const o = dos.otroJ(P, j), c = dos.coste(P, j); if (molesta && dos.despejable(P) && !J.asalto && !J.carretas) return { t: 'despeja' }; if (J.asalto && p.fichas > c + 1 && dos.despejable(P) && J.asalto.costa.some((h) => J.asalto.lobos[h] >= 2 && HEX[h].v.some((v) => P.duenoCruce(v) === j))) return { t: 'despeja' }; if (p.fichas >= c + 1 && suma(J.jug[o].m) >= 4 && L[0] && suma(falta(P, j, L[0])) >= 1 && suma(falta(P, j, L[0])) <= 2) return { t: 'forzoso' }; }
  return null;
}

// ---------- decisiones sueltas ----------
const menosUtil = (P, j, L = metas(P, j)) => { const p = P.J.jug[j]; return cual(p.m.map((_, r) => r).filter((r) => p.m[r]), (r) => { const m = [...p.m]; m[r]--; return utilidad(P, j, m, L) + m[r] * 0.02; }); };
// Lo que aporta un mastín en este borde: librar una losa ya, acercarse a librarla o cuidar la casa propia
function valorPuesto(P, j, e, sin = -1) {
  const A = P.J.asalto, f = sin >= 0 ? asalto.fuerzaEn(P, P.J.jug[j].mastines.includes(sin) ? j : -1, sin) || 0.4 : 1; let x = 0; for (const h of new Set(BORDE[e].h)) {
    if (!(h in A.lobos)) continue; const w = A.lobos[h], K = HEX[h].e.reduce((s, k) => { const d = k === sin || k === e ? -2 : asalto.mastinEn(P, k); return s + (d >= 0 ? asalto.fuerzaEn(P, d, k) : d === -1 && A.ajeno === k ? 1 : 0); }, 0), mias = HEX[h].v.filter((v) => P.duenoCruce(v) === j).length;
    x += !w ? 0.25 * mias : K > w ? 1.4 : K + f > w ? 4 + 1.2 * w + mias * 1.6 + (w >= TOMA ? 2 + mias * 2 : 0) : (K + f) / (w + 1) * (2.2 + mias * 1.5 + w * 0.5);
  } return x;
}
const dano = (P, j, h) => HEX[h].v.reduce((s, v) => { const d = P.duenoCruce(v); return s + (d < 0 ? 0 : (P.J.jug[d].ciudades.includes(v) ? 2 : 1) * (d === j ? 1 : -0.45 - (P.puntosVisibles(d) >= P.meta - 4 ? 0.3 : 0))); }, 0);   // a quién perjudica un lobo en esta losa
export function eligeCam(P, j, q) {
  const J = P.J, p = J.jug[j], va = (o) => ({ t: 'elige', j, ...o });
  switch (q.que) {
    case 'voto': {
      const R = J.sal, C = caravanas.votan(P), S = caravanas.sitios(P), V = new Map(), L = metas(P, j), F = L[0] ? caro(L[0]) : []; for (const v of R.votos) if (v.n) V.set(v.e, (V.get(v.e) || 0) + v.n);
      const e = cual(S, (x) => caravanas.valorMula(P, j, x)), x = caravanas.valorMula(P, j, e), otros = Math.max(0, ...[...V].filter(([k]) => k !== e).map(([, n]) => n)), hace = Math.max(0, otros - (V.get(e) || 0) + 1), sobra = C.reduce((s, r) => s + Math.max(0, p.m[r] - (F[r] || 0)), 0), tope = Math.min(caravanas.fuerza(P, j), x > 2.4 ? sobra + 1 : x > 0.8 ? Math.min(2, sobra) : 0);
      const n = tope >= hace ? Math.min(tope, hace + (x > 2.4 && J.espera.length > 1 ? 1 : 0)) : 0, m = p.m.map(() => 0); for (let k = 0; k < n; k++) { const r = cual(C.filter((c) => p.m[c] > m[c]), (c) => p.m[c] - m[c] - (F[c] || 0) * 1.5); m[r]++; } return va({ e: n ? e : -1, m });
    }
    case 'mula': { const S = q.L || caravanas.sitios(P, q.otra ? J.sal.ultima : q.sin); return va({ e: cual(S, (x) => caravanas.valorMula(P, j, x)) }); }
    case 'adiestra': return va({ e: cual(asalto.perrera(P), (e) => Math.max(0, ...asalto.alcance(P, e, TROTE).map((k) => valorPuesto(P, j, k)))) });
    case 'veterano': return va({ e: cual(asalto.campo(P), (e) => valorPuesto(P, j, e) - (HEX[J.asalto.f].e.includes(e) ? 5 : 0)) });
    case 'aparta': return va({ e: cual(asalto.alcance(P, q.e, TROTE), (e) => valorPuesto(P, j, e)) });
    case 'orilla': return va({ h: cual(q.H, (h) => -dano(P, j, h) * (J.asalto.lobos[h] >= TOMA - 1 ? 3 : 1)) });
    case 'cepo': return va({ h: cual(J.asalto.costa.filter((h) => J.asalto.lobos[h]), (h) => dano(P, j, h) * (J.asalto.lobos[h] >= TOMA ? 3 : 1) + J.asalto.lobos[h] * 0.2) });
    case 'senuelo': { const de = cual(asalto.fuentes(P, q), (h) => (h < 0 ? -9 : dano(P, j, h) * J.asalto.lobos[h])); return va({ de, a: cual(asalto.metas(P, q, de), (h) => -dano(P, j, h) * (1 + J.asalto.lobos[h]) - (J.asalto.lobos[h] === TOMA - 1 && dano(P, j, h) > 0 ? 6 : 0)) }); }
    case 'lobo': { const R = new Set((camino(P, j, meta(P, j)) || []).map((x) => x.e)), de = cual(q.de || J.carretas.lobos, (e) => (R.has(e) ? 5 : 0) + (P.duenoBorde(e) === j ? 1 : 0)); return va({ de, a: cual(carretas.sitiosLobo(P, de, q.camino), (e) => { const d = P.duenoBorde(e); return (R.has(e) || d === j ? -9 : 0) + (d >= 0 && d < P.n && d !== j ? peligro(P, d) + (suma(J.jug[d].m) ? 2 : 0) : 0) + (BORDE[e].c ? 0.6 : 0); }) }); }
    case 'cesta': return va({ f: p.peces.includes(1) ? 1 : 0 });   // una ficha del montón lleva casi dos peces de media: solo compensa soltar las de uno
    case 'hurto': return va({ de: cual(rivales(P, j).filter((i) => suma(J.jug[i].m)), (i) => peligro(P, i)) });
    case 'temblor': return va({ e: cual(p.caminos, (e) => (CRUCE[BORDE[e].a].e.some((k) => k !== e && p.caminos.includes(k)) && CRUCE[BORDE[e].b].e.some((k) => k !== e && p.caminos.includes(k)) ? 0 : 1)) });
    case 'regala': return va({ r: menosUtil(P, j), a: cual(q.a, (i) => -peligro(P, i)) });
    case 'devuelve': { const m = p.m.map(() => 0), L = metas(P, j), t = [...p.m]; for (let k = 0; k < q.n; k++) { const r = cual(t.map((_, i) => i).filter((i) => t[i] && (q.g || i < 5 || !suma(t.slice(0, 5)))), (i) => { t[i]--; const x = utilidad(P, j, t, L); t[i]++; return x; }); t[r]--; m[r]++; } return va({ m }); }
    case 'neutral': { const S = dos.sitios(P, q.pieza), o = dos.otroJ(P, j), junto = (i, v) => CRUCE[v].e.some((e) => P.duenoBorde(e) === i); const x = cual(S, (s) => { const V = q.pieza === 'poblado' ? [s.x] : [BORDE[s.x].a, BORDE[s.x].b]; return V.reduce((t, v) => t + (junto(o, v) ? 2 + valorCruce(P, o, v) * 0.15 : 0) - (junto(j, v) ? 2.5 + valorCruce(P, j, v) * 0.15 : 0), 0) + Math.random() * 0.2; }); return va({ k: x.k, x: x.x }); }
  }
}

// ---------- el carro: ruta más barata hasta el siguiente encargo ----------
export function camino(P, j, destino) {
  const c = P.J.jug[j].carro; if (!(c.v >= 0) || destino === undefined) return null; const D = new Map([[c.v, 0]]), de = new Map(), Q = [[0, c.v]], hecho = new Set(), caroReal = P.J.jug[j].plata < 3 ? 1.4 : 0.55;
  while (Q.length) { Q.sort((a, b) => a[0] - b[0]); const [d, v] = Q.shift(); if (hecho.has(v)) continue; hecho.add(v); if (v === destino) break; if (v !== c.v && CRUCE[v].c) continue; for (const e of CRUCE[v].e) { if (carretas.vedado(P, e)) continue; const w = otro(e, v), k = carretas.coste(P, j, e), n = d + k.mp + k.peaje * caroReal; if (!hecho.has(w) && n < (D.get(w) ?? 1e9)) { D.set(w, n); de.set(w, { e, v }); Q.push([n, w]); } } }
  if (!de.has(destino)) return []; const L = []; for (let v = destino; v !== c.v;) { const x = de.get(v); L.unshift({ e: x.e, v }); v = x.v; } L.largo = D.get(destino); return L;
}
export function meta(P, j) { const c = P.J.jug[j].carro; if (c.carga) return carretas.centro(P, VA[c.carga]); const L = LUGARES.map((k) => carretas.centro(P, k)).filter((v) => v !== c.v); return cual(L, (v) => -(camino(P, j, v)?.largo ?? 99)); }
function mueveCarro(P, j) {
  const J = P.J, S = J.salida, p = J.jug[j]; if (S.fin) return P.puedeCarta(j, 'arre') ? { t: 'arre' } : { t: 'fin' }; const R = camino(P, j, meta(P, j)); if (!R?.length) return { t: 'fin' };
  const x = carretas.pasos(P, j).find((s) => s.v === R[0].v); if (x) return { t: 'rueda', v: x.v }; const k = carretas.coste(P, j, R[0].e), M = carretas.molestos(P, j);
  if (M.includes(R[0].e)) return { t: 'espanta', e: R[0].e, a: eligeCam(P, j, { que: 'lobo' }).a }; if (!S.trigo && p.m[2] && k.peaje <= p.plata && S.mp + PIENSO >= k.mp && (p.m[2] > 1 || R.length < 3)) return { t: 'pienso' };
  if (S.mp < carretas.nueva(p).mp && P.puedeCarta(j, 'arre')) return { t: 'arre' }; return { t: 'fin' };   // sin haber andado, la carta no serviría de nada
}
// ---------- los mastines: cada uno, adonde más ayude ----------
function muevePerros(P, j) {
  const J = P.J, F = HEX[J.asalto.f].e, V = asalto.moviles(P, j), x0 = J.asalto.ajeno; let m = null; for (const de of [...V.filter((e) => e !== x0), ...V.filter((e) => e === x0)]) { if (de === x0 && m) break; const base = F.includes(de) ? -9 : valorPuesto(P, j, de, de), cerca = new Set(asalto.alcance(P, de, TROTE)); for (const e of asalto.destinos(P, j, de)) { const x = valorPuesto(P, j, e, de) - base - (cerca.has(e) ? 0 : asalto.mastinEn(P, e) >= 0 ? 1.2 : 0.9) - (J.asalto.ajeno === de ? 0.5 : 0); if (x > 0.4 && (!m || x > m.x)) m = { x, de, e }; } }
  return m ? { t: 'corre', de: m.de, e: m.e } : { t: 'fin' };
}
export const salidaCam = (P, j) => (P.J.asalto ? muevePerros(P, j) : P.J.carretas ? mueveCarro(P, j) : { t: 'fin' });
// Lo mínimo legal en la fase de salida
export function seguraCam(P, j) { const J = P.J; if (J.asalto) for (const de of asalto.moviles(P, j)) if (HEX[J.asalto.f].e.includes(de)) { const D = asalto.alcance(P, de, TROTE); if (D.length) return { t: 'corre', de, e: D[0] }; } return { t: 'fin' }; }
