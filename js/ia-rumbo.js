// Cómo juegan los rivales «Rumbo incierto»: qué les conviene construir y adónde mandan cada barco.
// Solo miran lo que está descubierto: lo que esconde el mar no lo saben.
import { HEX, CRUCE, BORDE } from './mapas.js';
import { suma, COSTE, LIMITE } from './base.js';
import { rumbo, CUADRILLA, REMO } from './rumbo.js';
import { valorCruce, ruido, caro } from './ia.js';

const cual = (L, f) => { let m = null, x0 = -1e9; for (const x of L) { const y = f(x); if (y > x0) { x0 = y; m = x; } } return m; };
const costa = (P, v) => CRUCE[v].e.some((e) => P.agua(e)), tapadas = (P) => Object.keys(P.J.rumbo.oculto).length;
// Sitios a la vista donde una familia podría fundar
const fundaciones = (P, j) => CRUCE.map((_, v) => v).filter((v) => costa(P, v) && rumbo.fundable(P, j, v)).map((v) => ({ v, x: valorCruce(P, j, v) }));
// Destinos a la vista para una tripulación: calas sin limpiar y aldeas sin amigos propios
const faenas = (P, j) => { const R = P.J.rumbo; return [...Object.keys(R.calas).filter((h) => rumbo.porTomar(P, h)), ...Object.keys(R.aldeas).filter((h) => !(h in R.oculto) && !R.aldeas[h].amigos.includes(j))].map(Number); };
const enReserva = (P, j, k) => { const p = P.J.jug[j]; return [...p.naves.map((x) => x.carga), ...Object.values(p.darsenas)].flat().filter((x) => x === k).length; };

export function metasRumbo(P, j, L, f) {
  const J = P.J, p = J.jug[j], R = J.rumbo, T = tapadas(P), nv = p.naves.length, pide = (que, w, o = {}) => L.push({ que, coste: COSTE[que], w: w * ruido(f), ...o }), pts = P.puntos(j), cerca = P.meta - pts <= 2;
  const A = rumbo.sitiosAtarazana(P, j); if (A.length) { const D = Object.keys(R.oculto); pide('atarazana', 3.5 + (cerca ? 1 : 0), { v: cual(A, (v) => -Math.min(9, ...D.map((h) => Math.hypot(HEX[h].x - CRUCE[v].x, HEX[h].y - CRUCE[v].y)))) }); }
  const S = rumbo.sitiosNave(P, j), F = p.poblados.length < LIMITE.poblado ? fundaciones(P, j) : [], best = cual(F, (x) => x.x), fam = enReserva(P, j, 'familia'), tri = enReserva(P, j, 'tripulacion'), G = faenas(P, j), hay = T || F.length || G.length;
  if (S.length && hay) { const D = Object.keys(R.oculto), e = cual(S, (k) => -Math.min(9, ...D.map((h) => Math.hypot(HEX[h].x - BORDE[k].x, HEX[h].y - BORDE[k].y)))), carga = Object.values(p.darsenas).some((c) => c.length); pide('nave', (nv ? (nv < 2 ? 2.7 : 1.5) : 4.1) + (carga ? 1 : 0) + (T > 5 ? 0.3 : -0.4), { e }); }
  const pon = (k) => { const C = rumbo.sitiosCarga(P, j, k); return C.find((c) => c.n !== undefined) || C[0]; };
  if (nv || p.m[0] + p.m[1] > 3) {
    const c = pon('familia'); if (c && p.poblados.length + fam < LIMITE.poblado && (best || T)) pide('familia', (best ? 3 + best.x * 0.09 : 2.5) - fam * 0.8 + (cerca ? 0.8 : 0), c);
    const t = pon('tripulacion'), busca = G.length + (R.encargos.includes('calas') || R.encargos.includes('ambar') ? Math.min(2, T * 0.12) : 0); if (t && busca > 0.5 && tri < (G.length ? 4 : 2)) pide('tripula', 2.5 + Math.min(1.4, G.length * 0.45) - tri * 0.45 + (cerca && G.length ? 0.8 : 0), t);
  }
}
// Con una aldea de trueque, lo que sobra se cambia por reales
export function antesRumbo(P, j, L) {
  const J = P.J, p = J.jug[j]; if (J.rumbo.trueques < rumbo.amigo(P, j, 'trueque').length && suma(p.m) > 3) { const F = L[0] ? caro(L[0]) : [], r = cual(p.m.map((_, i) => i).filter((i) => p.m[i] > (F[i] || 0)), (i) => p.m[i] - (F[i] || 0)); if (r !== null) return { t: 'trueque', r }; } return null;
}

export function eligeRumbo(P, j, q) {
  // El primer barco sale por el lado que mira a lo desconocido, y el edificio de un barrio que no juega, donde moleste a la otra persona
  if (q.que === 'grada') { const D = Object.keys(P.J.rumbo.oculto).map((h) => HEX[h]); return { t: 'elige', j, e: cual(rumbo.gradas(P, j), (k) => -Math.min(...D.map((h) => Math.hypot(h.x - BORDE[k].x, h.y - BORDE[k].y)))) }; }
  if (q.que === 'baliza') {
    const J = P.J, o = 1 - j, cerca = (i, v) => { const L = [...J.jug[i].poblados, ...J.jug[i].ciudades]; return L.length ? Math.max(0, 2.6 - Math.min(...L.map((w) => Math.hypot(CRUCE[w].x - CRUCE[v].x, CRUCE[w].y - CRUCE[v].y)))) : 0; }, mio = J.turno === j && q.gran ? cual(P.sitiosPoblado(j, true), (v) => valorCruce(P, j, v)) : null;
    return { t: 'elige', j, v: cual(rumbo.balizas(P, q.gran), (v) => valorCruce(P, o, v) * 0.35 + cerca(o, v) - cerca(j, v) - (mio !== null && Math.hypot(CRUCE[mio].x - CRUCE[v].x, CRUCE[mio].y - CRUCE[v].y) < 1.1 ? 6 : 0)) };
  }
  if (q.que !== 'corsario') return null; const J = P.J, valor = (i) => (i === j ? -2.5 : 0.8 + 0.18 * P.puntosVisibles(i) + Math.min(5, suma(J.jug[i].m)) * 0.12);
  const h = cual(rumbo.sitiosCorsario(P, j), (x) => J.jug.reduce((s, p, i) => s + p.naves.filter((n) => HEX[x].e.includes(n.e)).length * valor(i), 0) + (J.rumbo.bancos[x]?.hay ? 0.5 : 0) + Math.random() * 0.3), V = rumbo.presas(P, j, h); return { t: 'elige', j, h, de: V.length ? cual(V, valor) : undefined };
}

// ---------- los viajes ----------
// Todo lo que un barco puede hacer y adónde tiene que ir para hacerlo, con lo que vale
function tareas(P, j, x, ocupado) {
  const J = P.J, p = J.jug[j], R = J.rumbo, m = rumbo.mov(P, x.id), D = rumbo.alcance(P, j, x.id, 40), vel = rumbo.velocidad(P, j), mp = m.fin ? 0 : m.mp, L = [], tr = x.carga.filter((c) => c === 'tripulacion').length, bot = x.carga.filter((c) => c === 'atun' || c === 'ambar').length, fam = x.carga.includes('familia');
  const G = faenas(P, j), F = fam && p.poblados.length < LIMITE.poblado ? new Map(fundaciones(P, j).map((s) => [s.v, s.x])) : null, T = tapadas(P), alPuerto = !x.carga.length;
  for (const [e, c] of D) {
    if (c.d && !c.vale) continue; const t = c.d <= mp ? (c.d / Math.max(1, mp)) * 0.4 : 0.5 + Math.ceil((c.d - mp) / vel), pon = (tipo, v, o = {}, clave = tipo + ':' + (o.h ?? o.v ?? e)) => { if (!ocupado.has(clave)) L.push({ e, d: c.d, tipo, x: (v - (c.paga ? 0.7 : 0)) / (1 + t), clave, ...o }); };
    if (c.h >= 0) { pon('explora', 2.7 + (fam ? 1.3 : 0) + (tr ? 1 : 0) + (alPuerto ? 0.4 : 0) - bot * 0.8, {}, 'explora:' + c.h); continue; }
    const V = [BORDE[e].a, BORDE[e].b], junto = (h) => rumbo.junto(e, h);
    if (F) for (const v of V) if (F.has(v)) pon('funda', 6 + F.get(v) * 0.3, { v });
    if (tr) for (const h of G) if (junto(h)) { const C = R.calas[h]; if (C) { const n = C.gente.length, van = n + tr; pon('desembarca', van >= CUADRILLA ? 8.5 : 3.4 + tr * 1.1 + n * 0.7, { h }); } else pon('desembarca', 7, { h }); }
    if (bot && R.k >= 0 && junto(R.k)) pon('entrega', 6.5 * bot);
    if (alPuerto) { for (const h of Object.keys(R.bancos).map(Number)) if (R.bancos[h].hay && !(h in R.oculto) && junto(h)) pon('iza', 5.4, { h }); }
    if (!fam && peso1(x.carga)) for (const h of Object.keys(R.calas).map(Number)) { const n = R.calas[h].quedan.filter((i) => i === j).length; if (n && junto(h)) pon('recoge', (G.length || T ? 1.9 : 0.1) * n, { h }); }
    if (alPuerto) for (const v of V) if (p.darsenas[v]?.length) pon('carga', 4.6 + (p.darsenas[v].includes('familia') ? 1 : 0), { v });
  }
  return { D, m, L: L.sort((a, b) => b.x - a.x) };
}
const peso1 = (C) => C.every((k) => k === 'tripulacion' || k === 'ambar') && C.length < 2;
export function salidaRumbo(P, j) {
  const J = P.J, p = J.jug[j], ocupado = new Set(), vacios = p.naves.filter((x) => !x.carga.length), C = Object.keys(J.rumbo.bancos).filter((h) => !(h in J.rumbo.oculto)).map(Number);
  // El dado del mar, antes de mover nada si hay un barco vacío que pueda aprovecharlo
  if (vacios.length && rumbo.oteable(P) && p.naves.every((x) => !J.salida.mov[x.id].movido)) return { t: 'otea' };
  for (const x of p.naves) if (rumbo.retable(P, j, x)) return { t: 'reta', n: x.id };
  for (const x of p.naves) {
    if (x.carga.includes('tripulacion') && !faenas(P, j).length && !tapadas(P)) return { t: 'suelta', n: x.id, k: 'tripulacion' }; if (x.carga.includes('familia') && (p.poblados.length >= LIMITE.poblado || (!tapadas(P) && !fundaciones(P, j).length))) { if (p.poblados.length >= LIMITE.poblado ? !rumbo.sitiosAtarazana(P, j).length : true) return { t: 'suelta', n: x.id, k: 'familia' }; }
    const { D, m, L } = tareas(P, j, x, ocupado), g = L[0]; if (!g || g.x < 0.12) continue; ocupado.add(g.clave);
    if (!g.d) {
      if (g.tipo === 'carga') { const M = [...p.darsenas[g.v]], B = M.includes('familia') ? ['familia'] : M.slice(0, 2), Q = [...M]; for (const k of B) Q.splice(Q.indexOf(k), 1); return { t: 'estiba', n: x.id, v: g.v, bodega: B, muelle: Q }; }
      return { t: g.tipo, n: x.id, v: g.v, h: g.h };
    }
    if (m.fin || m.mp < 1) continue; const falta = g.d - m.mp; if (falta > 0 && !m.lana && p.m[1] && (falta <= REMO ? p.m[1] > 1 || g.x > 1.6 : p.m[1] > 2)) return { t: 'rema', n: x.id };
    let via = rumbo.via(D, g.e).slice(0, m.mp); while (via.length && !D.get(via[via.length - 1]).vale) via.pop(); if (!via.length) continue; return { t: 'boga', n: x.id, via };
  }
  if (rumbo.oteable(P) && vacios.some((x) => C.some((h) => rumbo.junto(x.e, h)))) return { t: 'otea' }; return { t: 'fin' };
}
