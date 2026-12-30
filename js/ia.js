// Rivales automáticos. decidir(P, j) devuelve la siguiente acción del jugador j en cualquier fase.
// Usan la misma información que se ve en la mesa; "fino" (0..1) regula lo bien que juegan.
import { REC, DA, COSTE, HEX, CRUCE, BORDE, LIMITE, pips, suma, cabe } from './motor.js';
import { mar, OBRAS, NIVELES_OBRA } from './mar.js';
import { metasMur, eligeMur, antesMur, antesDeTirar } from './ia-murallas.js';
import { metasCam, antesCam, eligeCam, salidaCam, seguraCam, entreTiradas } from './ia-caminos.js';
import { metasRumbo, antesRumbo, eligeRumbo, salidaRumbo } from './ia-rumbo.js';

const PESO = [1.02, 0.9, 1.12, 1.0, 1.08];
export const caro = (g) => g.coste || COSTE[g.que];
export const ruido = (f) => 1 + (Math.random() - 0.5) * 2 * (1 - f) * 0.7;

// Cuánto vale construir en un cruce: probabilidad, variedad de recursos y puerto
export function valorCruce(P, j, v) {
  const J = P.J, tengo = [0, 0, 0, 0, 0];
  if (j >= 0) for (const s of [...J.jug[j].poblados, ...J.jug[j].ciudades]) for (const h of CRUCE[s].h) { const r = DA[J.hex[h].t]; if (r >= 0) tengo[r] += pips(J.hex[h].n); }
  let x = 0; const aqui = new Set();
  for (const h of CRUCE[v].h) {
    const p = pips(J.hex[h].n); if (J.hex[h].t === 'oro') { x += p * 1.32; aqui.add(9); continue; } const r = DA[J.hex[h].t] ?? -1; if (r < 0) continue;
    x += p * PESO[r] * (tengo[r] ? (tengo[r] > 8 ? 0.8 : 0.95) : 1.35) * (aqui.has(r) ? 0.88 : 1); aqui.add(r);
  }
  x += aqui.size * 0.7;
  for (const u of J.puertos) { const b = BORDE[u.e]; if (b.a === v || b.b === v) x += u.t < 0 ? 1.4 : 0.6 + 0.16 * (tengo[u.t] + CRUCE[v].h.reduce((s, h) => s + (DA[J.hex[h].t] === u.t ? pips(J.hex[h].n) : 0), 0)); }
  if (P.mods.length) x += P.cuenta('valorCruce', j, v);
  return x;
}

// Mejor destino al que extender la red propia: anchura desde ella, con caminos por tierra y barcos por mar
export function destinoCamino(P, j, max = P.con('mar') ? 5 : 3) {
  const J = P.J, M = P.mods.length, B = P.con('mar') && J.jug[j].barcos.length < LIMITE.barco, C = J.jug[j].caminos.length < LIMITE.camino, cola = [], visto = new Set(), veda = J.corsario >= 0 ? new Set(HEX[J.corsario].e) : null; let mejor = null;
  const mira = (v, d, b, ini) => { const k = v * 2 + (b ? 1 : 0); if (visto.has(k)) return false; visto.add(k); cola.push([v, d, b, ini]); return true; }, ajeno = (v) => { const d = P.duenoCruce(v); return d >= 0 && d !== j; };
  const W = B && J.asalto ? P.mods[0].vivos(P, j) : null;   // de un puerto tomado por los lobos no zarpa nadie
  for (let v = 0; v < CRUCE.length; v++) { if (C && P.enlaza(j, v)) mira(v, 0, false, -1); if (B && P.enlaza(j, v, true) && (!W || W.has(v))) mira(v, 0, true, -1); }
  while (cola.length) {
    const [v, d, b, primero] = cola.shift(); if (d >= max) continue;
    for (const e of CRUCE[v].e) {
      if (P.duenoBorde(e) >= 0 || (M && (b ? !P.agua(e) || veda?.has(e) || P.pregunta('vedaBarco', j, e) : !P.tierra(e) || P.pregunta('vedaCamino', j, e)))) continue; const o = BORDE[e].a === v ? BORDE[e].b : BORDE[e].a; if (M ? P.corta(j, o) : ajeno(o)) continue;
      const ini = primero < 0 ? { e, b } : primero; if (!mira(o, d + 1, b, ini)) continue; let x = 0;
      if (P.libre(o) && (!M || (CRUCE[o].h.some((h) => P.firme(h)) && !P.pregunta('vedaPoblado', j, o, false)))) x = valorCruce(P, j, o) / (1 + (b ? 0.42 : 0.55) * d);
      if (M) x = Math.max(x, P.cuenta('interes', j, e, o, b) / (1 + 0.4 * d)); if (x && (!mejor || x > mejor.x)) mejor = { x, e: ini.e, barco: ini.b, v: o, d: d + 1 };
    }
  }
  return mejor;
}

function caminoLargo(P, j) {   // borde que más alarga la ruta
  const p = P.J.jug[j]; let m = null; const base = P.largo(j);
  for (const [S, L, barco] of [[P.sitiosCamino(j), p.caminos, false], [P.sitiosBarco(j), p.barcos, true]]) for (const e of S) { L.push(e); const g = P.largo(j) - base; L.pop(); if (!m || g > m.g) m = { e, g, barco }; }
  return m;
}

// Objetivos posibles, de más a menos interesante
export function metas(P, j) {
  const J = P.J, p = J.jug[j], L = [], pts = P.puntos(j), f = p.fino ?? 1;
  const ciu = P.sitiosCiudad(j).map((v) => ({ v, x: CRUCE[v].h.reduce((s, h) => s + pips(J.hex[h].n), 0) })).sort((a, b) => b.x - a.x)[0];
  if (ciu) L.push({ que: 'ciudad', v: ciu.v, coste: P.precio(j, 'ciudad'), w: (3.1 + ciu.x * 0.12) * ruido(f) });
  const sit = P.sitiosPoblado(j).map((v) => ({ v, x: valorCruce(P, j, v) })).sort((a, b) => b.x - a.x)[0];
  if (sit) L.push({ que: 'poblado', v: sit.v, coste: P.precio(j, 'poblado'), w: (3.5 + sit.x * 0.09) * ruido(f) });
  if (p.caminos.length < LIMITE.camino || (p.barcos && p.barcos.length < LIMITE.barco)) {
    const d = p.poblados.length < LIMITE.poblado || P.mods.length ? destinoCamino(P, j) : null;
    if (d && (!sit || d.x > 9)) L.push({ que: d.barco ? 'barco' : 'camino', e: d.e, w: ((sit ? 1.1 : 2.6) + d.x * 0.07 - d.d * (P.mods.length ? 0.16 : 0.25)) * ruido(f) });
    const rival = J.ruta >= 0 && J.ruta !== j ? J.jug[J.ruta].largo : 4;
    if (!J.sinRuta && J.ruta !== j && p.largo >= 3 && rival - p.largo <= 2) { const c = caminoLargo(P, j); if (c && c.g > 0) L.push({ que: c.barco ? 'barco' : 'camino', e: c.e, w: (pts >= P.meta - 3 ? 3.6 : 1.9) * ruido(f) }); }
  }
  if (P.mods.length) metasMar(P, j, L, f); if (J.rumbo) metasRumbo(P, j, L, f); if (J.mur) metasMur(P, j, L, f); if (P.mods.length) metasCam(P, j, L, f);
  if (J.mazo.length) { const g = J.guardia < 0 ? 3 : J.jug[J.guardia].guardias + 1; L.push({ que: 'carta', w: (1.7 + (J.guardia !== j && g - p.guardias <= 2 ? 0.8 : 0) + (!ciu && !sit ? 0.9 : 0)) * ruido(f) }); }
  return L.sort((a, b) => b.w - a.w);
}

// Objetivos propios de algunos mapas de «Mar abierto»
function metasMar(P, j, L, f) {
  const J = P.J, M = J.mar, p = J.jug[j]; if (!M) return;
  if (p.obra && p.nivel < NIVELES_OBRA && !(J.asalto && !OBRAS[p.obra].pide(P, j))) L.push({ que: 'obra', o: p.obra, coste: OBRAS[p.obra].coste, w: (4.4 + p.nivel * 0.5) * ruido(f) });
  // «Nidos»: la ruta avanza de barco en barco hasta el nido propio, y las cartas arman la flota
  if (M.nidos) { const R = M.nidos[j]; if (!R.b) return; const e = P.sitiosBarco(j)[0]; if (e !== undefined) L.push({ que: 'barco', e, w: (3.3 + p.barcos.length * 0.09) * ruido(f) }); if (J.mazo.length && p.guerra.length < R.e.length) L.push({ que: 'carta', w: (3.1 + (p.guerra.length < 3 ? 0.4 : 0)) * ruido(f) }); }
}
// ¿Merece la pena asaltar ya? Fallar cuesta uno o dos barcos sin armar: con tres de guerra compensa, y con dos solo si ya no quedan cartas
const asalta = (P, j) => { const f = P.J.jug[j].guerra?.length || 0; return P.asaltables(j).length > 0 && f >= (P.J.mazo.length ? 3 : 2); };

// Cambios con el banco que completan un coste, o null si no alcanzan
export function planBanco(P, j, coste) {
  const J = P.J, m = [...J.jug[j].m], plan = [];
  for (let vuelta = 0; vuelta < 6; vuelta++) {
    const falta = coste.findIndex((c, r) => m[r] < c); if (falta < 0) return plan;
    let doy = -1, sobra = 0;
    for (let r = 0; r < m.length; r++) { const t = P.tasa(j, r), s = m[r] - (coste[r] || 0) - t; if (r !== falta && s >= 0 && (doy < 0 || s - t > sobra)) { doy = r; sobra = s - t; } }
    if (doy < 0 || J.banco[falta] < 1) return null;
    m[doy] -= P.tasa(j, doy); m[falta]++; plan.push({ t: 'banco', doy, pido: falta });
  }
  return null;
}

// Utilidad de una mano: lo cerca que está de cada objetivo
export function utilidad(P, j, m, L) {
  const tope = P.limiteMano(j); let u = 0.05 * Math.min(suma(m), tope) - 0.12 * Math.max(0, suma(m) - tope);
  for (const g of L.slice(0, 4)) { const f = caro(g).reduce((s, c, r) => s + Math.max(0, c - m[r]), 0); u += g.w * Math.exp(-0.75 * f); }
  return u;
}
const tras = (m, da, recibe) => m.map((n, r) => n - (da[r] || 0) + (recibe[r] || 0));

// ¿Acepta j dar `pide` a cambio de `ofrece`? (visto desde quien responde)
export function aceptaTrato(P, j, de, ofrece, pide) {
  const J = P.J, p = J.jug[j], N = p.m.length; if (!cabe(p.m, pide.slice(0, N)) || (pide[N] || 0) > (p.plata || 0)) return false;   // tras los recursos van los reales
  if (P.puntosVisibles(de) >= P.meta - 2) return false;
  const L = metas(P, j), g = utilidad(P, j, tras(p.m, pide, ofrece), L) - utilidad(P, j, p.m, L) + ((ofrece[N] || 0) - (pide[N] || 0)) * (J.rios ? 0.7 : 0.45);
  return g > (P.puntosVisibles(de) >= P.meta - 4 ? 0.3 : 0.12) * (p.fino ?? 1);
}

// Oferta que j querría hacer a la mesa en su turno, o null
export function propone(P, j) {
  const J = P.J, p = J.jug[j], L = metas(P, j);
  for (const g of L.slice(0, 2)) {
    const c = caro(g), falta = c.map((n, r) => Math.max(0, n - p.m[r])); if (suma(falta) < 1 || suma(falta) > 2) continue;
    const pido = falta.findIndex((n) => n > 0); let doy = -1, s = 0;
    for (let r = 0; r < p.m.length; r++) { const q = p.m[r] - (c[r] || 0); if (r !== pido && q > s) { s = q; doy = r; } }
    if (doy < 0) continue;
    const uno = (r, n = 1) => p.m.map((_, i) => (i === r ? n : 0));
    return { doy: uno(doy, s >= 3 && P.puntos(j) < P.meta - 2 ? 2 : 1), pido: uno(pido), por: g.que };
  }
  return null;
}

export const caudal = (h) => (h.t === 'lago' ? 3 : pips(h.n));   // lo que da una losa: la laguna sale con cuatro números, pero solo da peces
function hexLadron(P, j) {
  const J = P.J, f = J.jug[j].fino ?? 1; let mejor = -1, nota = -1e9;
  J.hex.forEach((h, i) => {
    if (i === J.ladron || (P.mods.length && !P.sitioLadron(i))) return; let x = 0; const c = caudal(h);
    for (const v of HEX[i].v) { const d = P.duenoCruce(v); if (d < 0) continue; const k = J.jug[d].ciudades.includes(v) ? 2 : 1; x += d === j ? -3 * k * c : k * c * (0.6 + 0.16 * P.puntosVisibles(d)) + (suma(J.jug[d].m) ? 1 : 0); }
    x *= ruido(f); if (x > nota) { nota = x; mejor = i; }
  });
  // Mover al corsario deja al ladrón donde está: cuenta lo que ya estorba allí más lo que el corsario estorbe a los barcos
  let c = -1; if (P.con('mar') && P.J.corsario >= 0) {
    let queda = 0; if (J.ladron >= 0) for (const v of HEX[J.ladron].v) { const d = P.duenoCruce(v); if (d >= 0) queda += (d === j ? -3 : 0.6 + 0.16 * P.puntosVisibles(d)) * (J.jug[d].ciudades.includes(v) ? 2 : 1) * pips(J.hex[J.ladron].n); }
    J.hex.forEach((h, i) => { if (h.t !== 'mar' || i === J.corsario || P.pregunta('vedaCorsario', i)) return; let x = queda + (HEX[J.corsario].e.some((e) => J.jug[j].barcos.includes(e)) ? 3 : 0), hay = 0; for (const e of HEX[i].e) { const d = J.jug.findIndex((q) => q.barcos.includes(e)); if (d >= 0) { hay++; x += d === j ? -3 : 0.9 + 0.16 * P.puntosVisibles(d) + (suma(J.jug[d].m) || J.jug[d].telas ? 0.5 : 0); } } if (!hay) return; x *= ruido(f); if (x > nota) { nota = x; c = i; } });
  }
  return c >= 0 ? { t: 'corsario', h: c } : mejor >= 0 ? { t: 'ladron', h: mejor } : { t: 'corsario', h: marLibre(P) };
}
// Una losa de mar a la que pueda ir el corsario, para cuando al ladrón no le queda ninguna
const marLibre = (P) => P.J.hex.findIndex((h, i) => h.t === 'mar' && i !== P.J.corsario && !P.pregunta('vedaCorsario', i));

export const bloqueado = (P, j) => P.J.ladron >= 0 && HEX[P.J.ladron].v.some((v) => P.duenoCruce(v) === j) && caudal(P.J.hex[P.J.ladron]) >= 3;

export function descarte(P, j) {
  const J = P.J, m = [...J.jug[j].m], d = m.map(() => 0), L = metas(P, j);
  for (let k = J.descartes[j]; k > 0; k--) {
    let r = -1, u = -1e9; for (let i = 0; i < m.length; i++) if (m[i]) { m[i]--; const x = utilidad(P, j, m, L) + m[i] * 0.02; m[i]++; if (x > u) { u = x; r = i; } }
    m[r]--; d[r]++;
  }
  return { t: 'descartar', j, m: d };
}

// Decisiones sueltas que piden algunas ampliaciones
function elige(P, j, q) {
  const J = P.J, p = J.jug[j];
  if (q.que === 'oro') { const m = [...p.m], d = [0, 0, 0, 0, 0], L = metas(P, j); for (let k = 0; k < q.n; k++) { let r = -1, u = -1e9; for (let i = 0; i < 5; i++) if (J.banco[i] > d[i]) { m[i]++; const x = utilidad(P, j, m, L) - d[i] * 0.01; m[i]--; if (x > u) { u = x; r = i; } } m[r]++; d[r]++; } return { t: 'elige', j, m: d }; }
  if (q.que === 'amarre') { const valor = (e) => [BORDE[e].a, BORDE[e].b].reduce((s, v) => s + (p.ciudades.includes(v) ? 2 : p.poblados.includes(v) ? 1 : 0), 0); return { t: 'elige', j, e: mar.amarres(P, j).sort((a, b) => valor(b) - valor(a))[0] }; }
  if (q.que === 'botin') return { t: 'elige', j, tela: p.telas % 2 === 1 || J.jug[q.de].telas % 2 === 0 || suma(J.jug[q.de].m) < 2 };
  if (q.que === 'mazo') { const L = J.mur.mazos.map((m, g) => [g, m.length]).filter((x) => x[1]); return { t: 'elige', j, g: L[Math.floor(Math.random() * L.length)][0] }; }
  return (J.rumbo && eligeRumbo(P, j, q)) || eligeCam(P, j, q) || eligeMur(P, j, q) || { t: 'elige', j };
}
// Lo que promete zarpar por este borde nada más empezar: islotes y nieblas a dos o tres barcos
function rumboInicial(P, j, e0) {
  const J = P.J; let x = 0; const cola = [[e0, BORDE[e0].a === J.ultimo ? BORDE[e0].b : BORDE[e0].a, 1]], visto = new Set([J.ultimo]);
  while (cola.length) { const [e, v, d] = cola.shift(); if (visto.has(v)) continue; visto.add(v); x = Math.max(x, P.cuenta('interes', j, e, v, true) / (1 + 0.45 * (d - 1)), P.libre(v) && CRUCE[v].h.some((h) => P.firme(h)) && J.mar.inicio.length && !CRUCE[v].h.some((h) => J.mar.inicio.includes(J.mar.isla[h])) ? (valorCruce(P, j, v) + J.mar.premio * 4) / (1 + 0.45 * (d - 1)) : 0); if (d < 4) for (const k of CRUCE[v].e) if (P.agua(k) && P.duenoBorde(k) < 0) cola.push([k, BORDE[k].a === v ? BORDE[k].b : BORDE[k].a, d + 1]); }
  return x;
}

// Jugada mínima que siempre es legal en cada fase: red de seguridad para que la partida nunca se pare
export function segura(P, j) {
  const J = P.J; if (J.espera?.length) return elige(P, j, J.espera[0]);
  switch (J.fase) {
    case 'inicio': return J.ultimo < 0 ? { t: 'poblado', v: P.sitiosPoblado(j, true)[0] } : { t: 'camino', e: P.sitiosCamino(j)[0] };
    case 'tirar': return { t: 'tirar' };
    case 'descartar': { const m = J.jug[j].m, d = m.map(() => 0); let k = J.descartes[j]; for (let r = 0; r < m.length; r++) { d[r] = Math.min(m[r], k); k -= d[r]; } return { t: 'descartar', j, m: d }; }
    case 'ladron': { const h = HEX.findIndex((_, h) => h !== J.ladron && P.sitioLadron(h)); return h >= 0 ? { t: 'ladron', h } : { t: 'corsario', h: marLibre(P) }; }
    case 'robar': return { t: 'robar', de: P.robables(j)[0] };
    case 'caminos': { const c = P.sitiosCamino(j); return c.length ? { t: 'camino', e: c[0] } : { t: 'barco', e: P.sitiosBarco(j)[0] }; }
    case 'salida': return seguraCam(P, j);
    default: return { t: 'fin' };
  }
}

export function decidir(P, j) {
  const J = P.J, p = J.jug[j], f = p.fino ?? 1; if (J.espera?.length) return elige(P, j, J.espera[0]);
  switch (J.fase) {
    case 'inicio': {
      if (J.ultimo < 0) { let b = null; for (const v of P.sitiosPoblado(j, true)) { const x = valorCruce(P, j, v) * ruido(f); if (!b || x > b.x) b = { v, x }; } return { t: 'poblado', v: b.v }; }
      let b = null;                                                              // camino hacia el mejor cruce libre a dos pasos
      for (const e of P.sitiosCamino(j)) { const o = BORDE[e].a === J.ultimo ? BORDE[e].b : BORDE[e].a; let x = 0; for (const w of CRUCE[o].v) if (w !== J.ultimo && P.libre(w)) x = Math.max(x, valorCruce(P, j, w)); if (!b || x > b.x) b = { e, x }; }
      if (P.con('mar')) for (const e of P.sitiosBarco(j)) { const x = rumboInicial(P, j, e); if (!b || x > b.x) b = { e, x, barco: true }; }
      return { t: b.barco ? 'barco' : 'camino', e: b.e };
    }
    case 'tirar': if (J.mur) { const x = antesDeTirar(P, j); if (x) return x; } return P.puedeCarta(j, 'guardia') && (J.mar?.nidos || bloqueado(P, j)) ? { t: 'guardia' } : entreTiradas(P, j) || { t: 'tirar' };
    case 'descartar': return descarte(P, j);
    case 'ladron': return hexLadron(P, j);
    case 'robar': return { t: 'robar', de: P.robables(j).sort((a, b) => P.puntosVisibles(b) - P.puntosVisibles(a) || suma(J.jug[b].m) - suma(J.jug[a].m))[0] };
    case 'caminos': { if (J.mar?.nidos && P.sitiosBarco(j).length) return { t: 'barco', e: P.sitiosBarco(j)[0] }; const d = destinoCamino(P, j), c = caminoLargo(P, j), q = d && (d.x > 5 || !c || !c.g) ? d : c; return { t: q.barco ? 'barco' : 'camino', e: q.e }; }
    case 'jugar': return turno(P, j, f);
    case 'salida': return J.rumbo ? salidaRumbo(P, j) : salidaCam(P, j);
  }
  return null;
}

function turno(P, j, f) {
  const J = P.J, p = J.jug[j], L = metas(P, j), hace = (g) => (g.que === 'carta' ? { t: 'comprar' } : { t: g.que, v: g.v, e: g.e, o: g.o, g: g.g, n: g.n });
  const antes = P.mods.length ? antesDeConstruir(P, j, L) : null; if (antes) return antes;
  // Cartas de desarrollo
  if (!J.jugada) {
    const lider = J.guardia >= 0 ? J.jug[J.guardia].guardias : 2;
    if (P.puedeCarta(j, 'guardia') && (J.mar?.nidos || bloqueado(P, j) || (J.guardia !== j && p.guardias + 1 > lider) || p.cartas.filter((c) => c.t === 'guardia').length > 1)) return { t: 'guardia' };
    if (P.puedeCarta(j, 'cuadrilla') && P.sitiosCamino(j).length + P.sitiosBarco(j).length > 0 && p.caminos.length < LIMITE.camino - 1) { const d = destinoCamino(P, j); if ((d && d.d <= 2) || J.ruta !== j) return { t: 'cuadrilla' }; }
    if (P.puedeCarta(j, 'hallazgo')) for (const g of L.slice(0, 2)) {
      const falta = caro(g).flatMap((c, r) => Array(Math.max(0, c - p.m[r])).fill(r)); if (!falta.length || falta.length > 2) continue;
      const a = falta[0], b = falta[1] ?? a; if (J.banco[a] > (a === b ? 1 : 0) && J.banco[b] > 0) return { t: 'hallazgo', a, b };
    }
    if (P.puedeCarta(j, 'acaparador')) { const T = REC.map((_, r) => J.jug.reduce((s, q, i) => s + (i === j ? 0 : q.m[r]), 0) * PESO[r]), r = T.indexOf(Math.max(...T)); if (T[r] >= 3.6) return { t: 'acaparador', r }; }
  }
  // Construir: primero lo más valioso; si no alcanza, probar cambios con el banco
  for (const g of L) if (cabe(p.m, caro(g))) {
    const mejor = L[0]; if (g !== mejor && mejor.w > g.w * 1.25 && suma(p.m) < 7) {           // no gastar lo que hace falta para algo mejor y cercano
      const q = tras(p.m, caro(g), [0, 0, 0, 0, 0]), d = (m) => caro(mejor).reduce((s, c, r) => s + Math.max(0, c - m[r]), 0); if (d(q) > d(p.m) && d(p.m) <= 2) continue;
    }
    return hace(g);
  }
  for (const g of L.slice(0, suma(p.m) > 7 ? 4 : 2)) { if (g.que === 'camino' && suma(p.m) < 6) continue; const plan = planBanco(P, j, caro(g)); if (plan && plan.length && (plan.length < 3 || suma(p.m) > 7)) return plan[0]; }
  return asalta(P, j) ? { t: 'asalta' } : { t: 'fin' };   // el asalto acaba el turno: es lo último
}

// Jugadas gratuitas de las ampliaciones que conviene hacer antes de gastar
function antesDeConstruir(P, j, L) {
  const J = P.J, M = J.mar, p = J.jug[j]; if (J.mur) { const x = antesMur(P, j, L); if (x) return x; } { const x = (J.rumbo && antesRumbo(P, j, L)) || antesCam(P, j, L); if (x) return x; }
  // De las grandes obras que ya puede empezar, la que mejor paga con lo que recogen sus edificios
  if (M?.esc === 'obras' && !p.obra) { const da = [1, 1, 1, 1, 1]; for (const v of [...p.poblados, ...p.ciudades]) for (const h of CRUCE[v].h) { const r = DA[J.hex[h].t]; if (r >= 0) da[r] += pips(J.hex[h].n) * (p.ciudades.includes(v) ? 2 : 1); } const S = Object.keys(OBRAS).filter((o) => !J.jug.some((q) => q.obra === o) && OBRAS[o].pide(P, j)).map((o) => [o, OBRAS[o].coste.reduce((s, c, r) => s + c / da[r], 0)]).sort((a, b) => a[1] - b[1]); if (S.length) return { t: 'obra', o: S[0][0] }; }
  // Un barco suelto que ya no lleva a ninguna parte se lleva a donde haga falta
  if (M && !J.movido && L[0]?.que === 'barco' && !cabe(p.m, COSTE.barco)) {
    for (const e of P.barcosSueltos(j)) { const S = P.sitiosBarco(j, e); if (!S.length) continue; const i = p.barcos.indexOf(e), con = destinoCamino(P, j); p.barcos.splice(i, 1); const sin = destinoCamino(P, j); p.barcos.splice(i, 0, e); if (sin && con && sin.barco && sin.e !== e && sin.x >= con.x && S.includes(sin.e)) return { t: 'mueve', de: e, e: sin.e }; }
  }
  return null;
}
