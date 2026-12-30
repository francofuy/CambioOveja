// Cómo juegan los rivales con «Murallas»: mejoras, guardias, cartas de ciudad y decisiones ante la flota.
import { HEX, CRUCE, BORDE } from './mapas.js';
import { da, pips, suma, cabe, PUNTO } from './base.js';
import { murallas as M_, ALISTA, ACTIVA, MURO, PASOS, ACTAS, MANO_ACTAS } from './murallas.js';
import { valorCruce, planBanco, utilidad, caro, ruido, destinoCamino, metas } from './ia.js';

const renta = (P, v) => CRUCE[v].h.reduce((s, h) => s + pips(P.J.hex[h].n), 0);
// Cómo está la defensa: urgencia (0..1), si me tocaría perder una ciudad y si puedo llevarme el punto
export function defensa(P, j) {
  if (P.J.asalto) { const A = P.J.asalto, T = A.costa.reduce((s, h) => s + (HEX[h].v.some((v) => P.duenoCruce(v) === j) ? A.lobos[h] : A.lobos[h] * 0.3), 0); return { urge: Math.min(1, T / 6), falta: 0, mia: M_.fuerza(P, j), max: 9, riesgo: T > 3 }; }   // aquí no hay flota: aprietan los lobos de la costa
  const J = P.J, F = J.jug.map((_, i) => M_.fuerza(P, i)), total = suma(F), contra = M_.ciudades(P), otros = F.filter((_, i) => i !== j), V = J.jug.map((_, i) => i).filter((i) => i !== j && M_.sueltas(P, i).length);
  return { urge: J.mur.flota / PASOS, falta: contra - total, mia: F[j], max: Math.max(...otros), riesgo: M_.sueltas(P, j).length > 0 && total < contra && V.every((i) => F[i] >= F[j]) };
}
export function metasMur(P, j, L, f) {
  const J = P.J, p = J.jug[j], M = J.mur, D = defensa(P, j);
  for (let g = 0; g < 3; g++) {
    if (M_.noMejora(P, j, g)) continue; const n = p.niv[g], de = M.torre[g], w = 3.1 + n * 0.32 + (n === 2 ? 0.5 : 0) + (n === 3 && de < 0 ? 1.9 : 0) + (n === 3 && de >= 0 ? -0.9 : 0) + (n === 4 && de >= 0 && de !== j && J.jug[de].niv[g] < 5 ? 2.4 : 0) - (n === 4 && de === j ? 1.5 : 0);
    L.push({ que: 'mejora', g, coste: P.precio(j, 'mejora', M_.costeMejora(P, j, g)), w: w * ruido(f) });
  }
  const gloria = (n) => (D.falta - n <= 0 && D.mia + n > D.max ? 1.3 * D.urge : 0), dorm = M_.dormidos(P, j).map((v) => p.tropa.find((g) => g.v === v)).sort((a, b) => b.n - a.n)[0];
  if (dorm) L.push({ que: 'activa', v: dorm.v, coste: ACTIVA, w: ((1.0 + (D.riesgo ? 4.2 : 1.9) * D.urge + gloria(dorm.n)) * (0.85 + 0.2 * dorm.n)) * ruido(f) });
  const S = M_.sitiosGuardia(P, j); if (S.length && p.tropa.length < 4) L.push({ que: 'alista', v: sitioGuardia(P, j, S), coste: ALISTA, w: ((p.tropa.length ? 0.9 : 2.5) + (D.riesgo ? 2.4 : 0.8) * D.urge + gloria(1) * 0.6) * ruido(f) });
  const A = M_.ascendibles(P, j).map((v) => p.tropa.find((g) => g.v === v)).sort((a, b) => b.a - a.a || b.n - a.n)[0]; if (A) L.push({ que: 'asciende', v: A.v, coste: ALISTA, w: (1.1 + (D.riesgo && A.a ? 2.6 : 1.0) * D.urge + (A.a ? gloria(1) : 0)) * ruido(f) });
  const W = M_.sitiosMuro(P, j).sort((a, b) => renta(P, b) - renta(P, a))[0]; if (W !== undefined) L.push({ que: 'muralla', v: W, coste: MURO, w: (0.9 + (suma(p.m) > P.limiteMano(j) - 1 ? 1.3 : 0)) * ruido(f) });
}
// Un guardia estorba menos donde ya no cabe un poblado, y rinde más cortando el paso a otro o al lado del ladrón
function sitioGuardia(P, j, S) {
  const J = P.J; if (J.asalto) return S[Math.floor(Math.random() * S.length)]; let m = S[0], x0 = -1e9; for (const v of S) { let x = P.libre(v) ? -0.12 * valorCruce(P, j, v) : 1.2; if (CRUCE[v].e.some((e) => { const d = P.duenoBorde(e); return d >= 0 && d !== j; })) x += 0.8; if (J.ladron >= 0 && HEX[J.ladron].v.includes(v)) x += 0.6; x += CRUCE[v].h.length * 0.1; if (x > x0) { x0 = x; m = v; } } return m;
}

// ---------- cartas de ciudad: qué jugar y con qué destino, o null ----------
const falta = (P, j, g) => caro(g).map((n, r) => Math.max(0, n - P.J.jug[j].m[r]));
// Lo que rinde a j, y deja de rendir a los demás, una losa por cada punto de probabilidad
const interesLosa = (P, j, h) => HEX[h].v.reduce((s, v) => { const d = P.duenoCruce(v); return d < 0 ? s : s + (P.J.jug[d].ciudades.includes(v) ? 2 : 1) * (d === j ? 1.5 : -0.5); }, 0);
export function juegaActa(P, j, L, lleno = false) {
  const J = P.J, p = J.jug[j], D = defensa(P, j), otros = J.jug.map((_, i) => i).filter((i) => i !== j), hay = (i) => suma(J.jug[i].m), manos = otros.reduce((s, i) => s + hay(i), 0), mejora = L.find((g) => g.que === 'mejora');
  for (const c of new Set(p.actas)) {
    const B = M_.blancos(P, j, c); if (!B) continue; const va = (x, mas) => ({ t: 'acta', c, x, ...mas }), mejor = (nota) => B.map((x) => [x, nota(x)]).sort((a, b) => b[1] - a[1])[0];
    if (['cosecha', 'veta', 'banquete'].includes(c)) return va();
    if (c === 'tenderete') { const mio = J.mur.tienda?.j === j; if (mio && !lleno) continue; return va(mejor((h) => pips(J.hex[h].n) * (1 + HEX[h].v.filter((v) => P.duenoCruce(v) === j).length) - (HEX[h].v.some((v) => P.duenoCruce(v) === j) ? 0 : 50))[0]); }
    if (c === 'planos') { const Q = M_.planeables(P, j), en = Q.ciudad.length ? 'ciudad' : 'atarazana'; return va(Q[en].sort((a, b) => renta(P, b) - renta(P, a))[0], { en }); }
    if (c === 'peones') { const d = destinoCamino(P, j); if ((d && d.d <= 3) || J.ruta !== j || lleno) return va(); }
    if (c === 'albanil') return va(mejor((v) => renta(P, v))[0]);
    if (c === 'forja') return va(mejor((v) => { const g = p.tropa.find((x) => x.v === v); return g.n + (g.a ? 0.5 + D.urge : 0); })[0]);
    if (c === 'andamios') { if (mejora && (suma(falta(P, j, mejora)) <= 1 || (lleno && !suma(falta(P, j, mejora).slice(0, 5))))) return va(); }
    if (c === 'lindes') {   // el cambio que más gana y más quita
      let m = null; for (const a of B) for (const b of B) if (a < b && J.hex[a].n !== J.hex[b].n) { const x = (interesLosa(P, j, a) - interesLosa(P, j, b)) * (pips(J.hex[b].n) - pips(J.hex[a].n)); if (!m || x > m.x) m = { x, h: [a, b] }; }
      if (m && (m.x >= 3 || lleno)) return va(m.h);
    }
    if (c === 'mercado') { for (const g of L.slice(0, 2)) { const C = caro(g); if (cabe(p.m, C) || planBanco(P, j, C)) continue; for (const r of B) { J.mur.feria.push(r); const plan = planBanco(P, j, C); J.mur.feria.pop(); if (plan?.length) return va(r); } } if (lleno) return va(mejor((r) => p.m[r])[0]); }
    // Lo que tienen los demás en la mano no se ve: se calcula por los terrenos que tocan
    if (c === 'aduana') { const T = { 5: 'bosque', 6: 'pasto', 7: 'monte' }, m = mejor((g) => otros.filter((i) => hay(i) && J.jug[i].ciudades.some((v) => CRUCE[v].h.some((h) => J.hex[h].t === T[g]))).length + (mejora && falta(P, j, mejora)[g] ? 1.2 : 0)); if (lleno || (m[1] >= 1.2 && manos >= 5)) return va(m[0]); }
    if (c === 'diezmo') { const F = L[0] ? falta(P, j, L[0]) : []; if (manos < 6 && !lleno) continue; return va(mejor((r) => Math.min(6, J.hex.reduce((s, x, h) => (da(x.t) === r ? s + HEX[h].v.filter((v) => { const d = P.duenoCruce(v); return d >= 0 && d !== j; }).length * pips(x.n) * 0.1 : s), 0)) + (F[r] ? 2.5 : 0))[0]); }
    if (c === 'contrato') { const V = otros.filter((i) => i < P.n && hay(i) > 2 && J.jug[i].ciudades.length).length; if ((V && suma(p.m.slice(0, 5)) > V) || lleno) return va(); }
    if (c === 'socio') return va(mejor(hay)[0]);
    if (c === 'ratones') { const n = otros.reduce((s, i) => s + (i < P.n && P.puntosVisibles(i) >= P.puntosVisibles(j) ? Math.floor(hay(i) / 2) : 0), 0); if (n >= 4 || lleno) return va(); }
    if (c === 'campana') { const n = p.tropa.filter((g) => !g.a).reduce((s, g) => s + g.n, 0); if ((D.urge >= 0.55 && n >= 1) || lleno) return va(); }
    if (c === 'destierro') { if (!B.length) return va(); const m = mejor((h) => -interesLosa(P, j, h) * pips(J.hex[h].n) * 0.5 + 2.5 * M_.vecinos(P, j, h).length); if (m[1] >= 3 || lleno) return va(m[0]); }
    if (c === 'soborno') { if (lleno || J.asalto || M_.plazas(P, j).length) return va(mejor((i) => Math.max(...J.jug[i].tropa.map((g) => g.n)) + P.puntosVisibles(i) * 0.3)[0]); }
    if (c === 'zancadilla') { if (!B.length) return va(); const m = mejor((v) => { const t = M_.duenoTropa(P, v); return t.g.n * (t.g.a ? 1 : 0.6) + P.puntosVisibles(t.j) * 0.2 + (M_.alcance(P, t.j, v, t.g.n, false).length ? 0 : 1.5) + (P.libre(v) ? 0.8 : 0); }); if (m[1] >= 3 || lleno) return va(m[0]); }
    if (c === 'desvio') {   // contra quien tiene la Gran Ruta; nunca contra uno mismo
      const S = B.filter((e) => P.duenoBorde(e) !== j); if (!S.length) continue; const rey = J.ruta; let x = null;
      if (rey >= 0 && rey !== j) for (const e of S) { const q = J.jug[rey], T = q.caminos.includes(e) ? q.caminos : q.barcos?.includes(e) ? q.barcos : null; if (!T) continue; const i = T.indexOf(e); T.splice(i, 1); const n = P.largo(rey); T.splice(i, 0, e); if (n < q.largo && (n < 5 || J.jug.some((o, k) => k !== rey && o.largo > n))) x = e; }
      if (x !== null) return va(x); if (lleno) return va(S.sort((a, b) => P.puntosVisibles(P.duenoBorde(b)) - P.puntosVisibles(P.duenoBorde(a)))[0]);
    }
    if (c === 'chisme') return va(mejor((i) => J.jug[i].actas.length + P.puntosVisibles(i) * 0.1)[0]);
  }
  return null;
}
// Antes de tirar: la pareja de dados que más produce, con un dado rojo bajo si hay obras en marcha
export function antesDeTirar(P, j) {
  const J = P.J, p = J.jug[j]; if (!p.actas.includes('trucado')) return null; const B = M_.blancos(P, j, 'trucado'); if (!B) return null; const R = Array(13).fill(0);
  for (let n = 2; n <= 12; n++) if (n !== 7) J.hex.forEach((h, i) => { if ((h.n === n || h.n2 === n) && i !== J.ladron) R[n] += interesLosa(P, j, i); });
  const m = B.map((x) => [x, R[Math.floor(x / 10) + (x % 10)] + p.niv.filter((k) => k && x % 10 <= k + 1).length * 0.5]).sort((a, b) => b[1] - a[1])[0]; return m[1] >= 2.5 || p.actas.length >= MANO_ACTAS ? { t: 'acta', c: 'trucado', x: m[0] } : null;
}
// Las n cartas de una mano que más (o menos) convienen a j
function escoge(P, j, de, n, L, quita) {
  const m = [...P.J.jug[j].m], d = de.map(() => 0); for (let k = 0; k < n; k++) { let r = -1, u = -1e9; for (let i = 0; i < de.length; i++) if (de[i] > d[i]) { m[i] += quita ? -1 : 1; const x = utilidad(P, j, m, L) + (quita ? m[i] * 0.02 : 0); m[i] -= quita ? -1 : 1; if (x > u) { u = x; r = i; } } m[r] += quita ? -1 : 1; d[r]++; } return d;
}
export function antesMur(P, j, L) {
  const J = P.J, p = J.jug[j];
  if (J.mur.contrato.length && suma(p.m.slice(0, 5))) { const d = escoge(P, j, p.m.slice(0, 5), 1, L, true); return { t: 'oferta', a: J.mur.contrato[0], r: d.indexOf(1) }; }   // con un contrato, primero se reparte
  if (J.carretas && p.carro.v >= 0) { const v = M_.vigilantes(P, j)[0]; if (v !== undefined && J.mur.flota < PASOS - 2 && J.carretas.lobos.some((e) => (BORDE[e].a === v || BORDE[e].b === v) && P.duenoBorde(e) === j)) return { t: 'ahuyenta', v }; }
  // Echar al ladrón si me molesta, y apartar a un guardia propio que tapa un buen sitio
  if (J.ladron >= 0 && pips(J.hex[J.ladron].n) >= 2 && HEX[J.ladron].v.some((v) => P.duenoCruce(v) === j)) { const v = M_.vigilantes(P, j).find((x) => HEX[J.ladron].v.includes(x)); if (v !== undefined && J.mur.flota < PASOS - 1) return { t: 'ahuyenta', v }; }
  for (const v of M_.listos(P, j)) { const g = p.tropa.find((x) => x.v === v); if (J.mur.flota > 4) break; const D = M_.destinos(P, j, v), T = D.map((w) => ({ w, t: M_.tropaEn(P, w) })).filter((x) => x.t && x.t.g.n < g.n && P.puntosVisibles(x.t.j) >= P.puntosVisibles(j))[0]; if (T) return { t: 'marcha', de: v, v: T.w }; if (P.libre(v) && p.poblados.length < 5 && valorCruce(P, j, v) > 7 && cabe(p.m, P.precio(j, 'poblado'))) { const w = D.find((x) => !P.libre(x)); if (w !== undefined) return { t: 'marcha', de: v, v: w }; } }
  return juegaActa(P, j, L, p.actas.length >= MANO_ACTAS);
}
const APRECIO = ['tenderete', 'planos', 'chisme', 'soborno', 'diezmo', 'veta', 'cosecha', 'socio', 'banquete', 'forja', 'aduana', 'contrato', 'andamios', 'zancadilla', 'campana', 'ratones', 'destierro', 'peones', 'albanil', 'mercado', 'lindes', 'desvio', 'trucado'];
export function eligeMur(P, j, q) {
  const J = P.J, p = J.jug[j];
  switch (q.que) {
    case 'libre': { const L = metas(P, j); return { t: 'elige', j, r: [0, 1, 2, 3, 4].filter((r) => J.banco[r]).map((r) => { const m = [...p.m]; m[r]++; return [r, utilidad(P, j, m, L)]; }).sort((a, b) => b[1] - a[1])[0][0] }; }
    case 'premio': return { t: 'elige', j, g: [1, 0, 2].filter((g) => J.mur.mazos[g].length)[Math.random() < 0.6 ? 0 : 1] ?? [0, 1, 2].find((g) => J.mur.mazos[g].length) ?? 0 };
    case 'pierde': if (M_.rescatable(P, j) && p.plata >= 7) return { t: 'elige', j, paga: true }; return { t: 'elige', j, v: M_.sueltas(P, j).sort((a, b) => renta(P, a) - renta(P, b))[0] };
    case 'sobra': return { t: 'elige', j, c: [...p.actas].sort((a, b) => APRECIO.indexOf(b) - APRECIO.indexOf(a))[0] };
    case 'monumento': return { t: 'elige', j, v: M_.sueltas(P, j).sort((a, b) => renta(P, b) - renta(P, a))[0] };
    case 'templa': return { t: 'elige', j, v: M_.ascendibles(P, j).sort((a, b) => p.tropa.find((g) => g.v === b).n - p.tropa.find((g) => g.v === a).n)[0] };
    case 'socio': return { t: 'elige', j, m: escoge(P, j, J.jug[q.de].m, q.n, metas(P, j), false) };
    case 'brinda': return { t: 'elige', j, m: escoge(P, j, p.m, q.n, metas(P, j), true) };
    case 'cambia': { const d = escoge(P, j, p.m.map((n, r) => (r < 5 ? 0 : n)), 1, metas(P, j), true); return { t: 'elige', j, g: d.indexOf(1) }; }
    case 'deserta': { const T = J.jug[q.de].tropa.filter((g) => q.L.includes(g.v)).sort((a, b) => a.n - b.n || a.a - b.a); return { t: 'elige', j, v: T[0].v }; }
    case 'acoge': return { t: 'elige', j, v: sitioGuardia(P, j, M_.plazas(P, j)) };
    case 'recoloca': return { t: 'elige', j };
    case 'espia': return { t: 'elige', j, c: [...J.jug[q.de].actas].sort((a, b) => APRECIO.indexOf(a) - APRECIO.indexOf(b))[0] };
    case 'replie': return { t: 'elige', j, v: sitioGuardia(P, j, M_.alcance(P, j, q.v, q.x.n, false)) };
  }
}
