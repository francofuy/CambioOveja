// Lo que ponen en el mar, en el tablero y en las islas de fichas los escenarios y las variantes de «Caminos y mareas».
import { HEX, CRUCE, BORDE, MAPA, otro } from './mapas.js';
import { EQUIPOS } from './paletas.js';
import { AGUA, SUELO } from './islas.js';
import { LUGAR } from './cauces.js';

const lin = (J, j) => EQUIPOS[J.jug[j]?.color]?.lin || [0.6, 0.6, 0.6], rueda = (k, n, m) => ((k * n) % m - (m - 1) / 2) / m, base = () => SUELO * (1 - MAPA.f);
// Dónde se apilan las cosas de cada cual en su isla: [x, y, z, escala]. En la mía, sobre el muelle; con guardias, en el hueco que dejan
const RINCON = {
  rival: { reales: [1.44, -0.36, 0.090, 2.1], peces: [-1.52, -0.88, 0.060, 2.0], zueco: [1.46, -0.40, 0.092, 1.9], rango: [-1.52, -0.36, 0.092, 1.75], ancla: [1.46, 0.60, 0.092, 1.7], vales: [-1.56, 0.74, 0.092, 1.7], presos: [-0.30, -1.02, 0.02, 1.1] },
  mia: { reales: [-2.98, -0.26, 0.092, 2.0], peces: [-3.90, -0.30, 0.092, 2.0], zueco: [-2.98, 0.10, 0.092, 2.0], rango: [-2.98, 0.30, 0.092, 1.75], ancla: [-2.24, 0.34, 0.075, 1.6], vales: [-3.92, 0.42, 0.092, 1.7], presos: [-3.12, 0.06, 0.092, 1.15] },
  tropa: { reales: [-3.02, -0.53, 0.092, 1.5], peces: [-3.26, 0.20, 0.092, 1.25], zueco: [-2.86, 0.52, 0.092, 1.3], rango: [-2.24, 0.60, 0.075, 1.5], vales: [-3.24, 0.52, 0.092, 1.2], presos: [-3.24, 0.36, 0.092, 0.9] },
};
// Con «Rumbo incierto», el muelle es de familias y marineros: lo demás se aprieta a su lado
const CON_RUMBO = {
  rival: { gallardete: [0.98, 0.88, 0.080, 1.7], peces: [-1.52, 0.86, 0.080, 1.35] },
  mia: { gallardete: [-0.50, 0.80, 0.075, 1.6], reales: [-2.98, 0.14, 0.092, 1.35], peces: [-3.24, 0.40, 0.092, 1.15], zueco: [-2.78, 0.44, 0.092, 1.1], rango: [-2.24, 0.60, 0.075, 1.5] },
  tropa: { gallardete: [-0.50, 0.80, 0.075, 1.6] },
};
export const rincon = (E, j, k) => { const t = E.islas?.[j]?.tipo, R = E.J.rumbo ? CON_RUMBO : null; if (!t) return null; return (t === 'mia' && E.tropa && (R?.tropa[k] || RINCON.tropa[k])) || R?.[t][k] || RINCON[t][k]; };

// Monedas en montones de cinco; a partir de veinte no caben más, pero el marcador lleva la cuenta
export function reales(E, J, L) {
  J.jug.forEach((p, j) => { const R = p.plata > 0 && rincon(E, j, 'reales'); if (!R) return; const [x, y, z, s] = R, mia = E.islas[j].tipo === 'mia', u = 0.112 * s; for (let k = 0; k < Math.min(20, p.plata); k++) { const m = Math.floor(k / 5), dx = mia ? (m % 2) * u - u / 2 : -(m % 2) * u, dy = (m > 1 ? -1 : 0) * u * 0.95; L.push({ k: `real${j}_${k}`, m: 'real', isla: j, x: x + dx + rueda(k, 7, 5) * 0.014, y: y + dy + rueda(k, 3, 7) * 0.014, z: z + (k % 5) * 0.0128 * s, s, g: k * 1.3, tarda: (k % 5) * 0.05 }); } });
}
const sello = (E, L, j, k, m, donde, dx = 0) => { const R = j >= 0 && rincon(E, j, donde); if (R) L.push({ k, m, isla: j, x: R[0] + dx, y: R[1], z: R[2], s: R[3], g: -0.15, a: 0 }); };
// Altura del suelo en un punto de una losa, medida una sola vez por tablero
const cota = (E, h, x, y) => { const k = `${h}_${x.toFixed(2)}_${y.toFixed(2)}`; return (E.cotas[k] ??= E.suelda(h, x, y)); };

// Un caladero queda en el mar, delante del cruce de en medio de sus dos bordes de costa
export function sitioBanco(E, J, b) {
  const f = MAPA.f, q = CRUCE[b.v[1]], T = q.h.filter((h) => E.firme(h)), x = T.reduce((s, h) => s + HEX[h].x, 0) / T.length, y = T.reduce((s, h) => s + HEX[h].y, 0) / T.length, d = Math.hypot(q.x - x, q.y - y), u = (q.x - x) / d, v = (q.y - y) / d, r = (T.length < 2 ? 0.56 : 0.66) * f; return [q.x + u * r, q.y + v * r, Math.atan2(v, u) - Math.PI / 2];
}

export const LISTA_CAM = {
  pesca(E, J, L) {
    const f = MAPA.f; J.pesca.bancos.forEach((b, i) => { const [x, y, g] = sitioBanco(E, J, b); L.push({ k: 'banco' + i, m: 'banco', x, y, z: AGUA, s: 0.96 * f, g, modo: 2.5 }, { k: 'corro' + i, m: 'ficha_' + b.n, x, y, z: AGUA + 0.016 * f, s: (E.escF || 1.3) * 0.94 * f, modo: 2.5 }); });
    J.jug.forEach((p, j) => { const R = p.peces?.length && rincon(E, j, 'peces'); if (!R) return; const [x, y, z, s] = R, mia = E.islas[j].tipo === 'mia', C = mia && !E.tropa ? 3 : mia ? 2 : 7, u = 0.168 * s; p.peces.forEach((n, k) => { for (let i = 0; i < n; i++) L.push({ k: `pez${j}_${k}_${i}`, m: 'pez', isla: j, x: x + (k % C) * u * (mia ? 1 : 0.86) + i * 0.012, y: y + Math.floor(k / C) * u + i * 0.010, z: z + i * 0.030 * s, s, g: rueda(k + i, 3, 5) * 1.1, tarda: i * 0.06 }); }); });
    sello(E, L, J.pesca.zueco, 'zueco', 'zueco', 'zueco');
  },
  rios(E, J, L) {
    const f = MAPA.f, z = base(); for (const { h: H, e: B } of J.rios.cauces) {
      H.forEach((h) => { const c = E.cursos[h]; L.push({ k: 'rio' + h, m: c.m, x: HEX[h].x, y: HEX[h].y, z, s: f, g: c.g, losa: h }); }); const e = B[B.length - 1], h = H[H.length - 1], b = BORDE[e]; L.push({ k: 'boca' + e, m: 'rio_boca', x: b.x, y: b.y, z, s: f, g: Math.atan2(b.y - HEX[h].y, b.x - HEX[h].x), losa: h });
    }
    reales(E, J, L); if (J.fase === 'inicio') return; sello(E, L, J.rios.rico, 'arca', 'arca', 'rango'); for (const j of J.rios.pobres) sello(E, L, j, 'escudilla' + j, 'escudilla', 'rango');
  },
  caravanas(E, J, L) {
    const f = MAPA.f, c = HEX[J.sal.h], D = (v) => Math.hypot(CRUCE[v].x - c.x, CRUCE[v].y - c.y); J.sal.mulas.forEach((e) => { const b = BORDE[e], [p, q] = D(b.a) <= D(b.b) ? [b.a, b.b] : [b.b, b.a], [x, y, z] = E.enBorde(e), agua = b.h.every((h) => !E.firme(h)); L.push({ k: 'mula' + e, m: 'mula', x, y, z: agua ? AGUA + 0.02 : z, s: 1.5 * f, g: Math.atan2(CRUCE[q].y - CRUCE[p].y, CRUCE[q].x - CRUCE[p].x) }); });
  },
  asalto(E, J, L) {
    const f = MAPA.f, A = J.asalto; for (const h of A.costa) {
      const n = A.lobos[h], [X, Y] = numero(E, h, f); for (let k = 0; k < n; k++) { const a = [3.45, 5.97, 1.32][k], x = X + 0.36 * f * Math.cos(a), y = Y + 0.33 * f * Math.sin(a); L.push({ k: `lobo${h}_${k}`, m: 'lobo', x, y, z: cota(E, h, x, y) - 0.004, s: 1.75 * f, g: [0.55, -0.5, 0.15][k], losa: h, tarda: k * 0.05 }); }
      if (n > 2) { const x = HEX[h].x - 0.10 * f, y = HEX[h].y + 0.22 * f; L.push({ k: 'pendon' + h, m: 'estandarte', x, y, z: cota(E, h, x, y), s: 1.55 * f, g: -0.12, losa: h, tarda: 0.25 }); }
    }
    if (A.ajeno >= 0) { const [x, y, z] = E.enBorde(A.ajeno); L.push({ k: 'ajeno', m: 'mastin', x, y, z, s: 1.85 * f, g: 0.1, c: [0.42, 0.42, 0.42] }); }
    J.jug.forEach((p, j) => { const R = p.presos > 0 && rincon(E, j, 'presos'); if (!R) return; const [x, y, z, s] = R, mia = E.islas[j].tipo === 'mia'; for (let k = 0; k < Math.min(6, p.presos); k++) L.push({ k: `preso${j}_${k}`, m: 'lobo', isla: j, x: x + (mia ? k % 2 : k) * 0.20 * (mia ? 1.35 : 1), y: y + (mia ? Math.floor(k / 2) * 0.24 : 0), z: z + (mia ? 0 : 0.03), s, g: 0.3 * rueda(k, 3, 5) }); }); reales(E, J, L);
  },
  carretas(E, J, L) {
    const f = MAPA.f, z = base(); HEX.forEach((H, h) => { if (!LUGAR.has(J.hex[h].t)) return; const c = H.c; for (const e of CRUCE[c].e) { const v = otro(e, c); L.push({ k: 'senda' + e, m: 'senda', x: H.x, y: H.y, z, s: f, g: Math.atan2(CRUCE[v].y - H.y, CRUCE[v].x - H.x), losa: h }); } });
    J.carretas.lobos.forEach((e, i) => { const [x, y, z] = E.enBorde(e), b = BORDE[e], enMar = b.h.length && b.h.every((h) => !E.firme(h)); L.push({ k: 'lobo' + i, m: 'lobo', x, y, z: enMar ? AGUA + 0.02 : z, s: 2.0 * f, g: ((e * 53) % 9 - 4) * 0.16 }); }); reales(E, J, L);
  },
  muelles(E, J, L) { sello(E, L, J.muelle, 'ancla', 'ancla', 'ancla'); },
  sucesos(E, J, L) { J.jug.forEach((p, j) => { if (p.rota >= 0) { const b = BORDE[p.rota]; L.push({ k: 'roto' + j, m: 'escombro', x: b.x, y: b.y, z: SUELO, s: 1.3 * MAPA.f, g: b.ang, c: lin(J, j) }); } }); },
  dos(E, J, L) { J.jug.forEach((p, j) => { const R = p.fichas > 0 && !p.neutro && rincon(E, j, 'vales'); if (!R) return; const [x, y, z, s] = R; for (let k = 0; k < Math.min(10, p.fichas); k++) L.push({ k: `vale${j}_${k}`, m: 'vale', isla: j, x: x + Math.floor(k / 5) * 0.125 * s + rueda(k, 3, 5) * 0.010, y: y + rueda(k, 2, 5) * 0.010, z: z + (k % 5) * 0.0145 * s, s, g: k * 0.5, c: lin(J, j) }); }); },
};
// Dónde está el número de una losa; antes de montar el tablero todavía no se sabe, y vale su sitio de costumbre
const numero = (E, h, f) => E.sitF[h] || [HEX[h].x, HEX[h].y - 0.36 * f];
const LUGARES = { feria: 1.1, queseria: 0.7, batan: 0.6 };
export const LUCES_CAM = {
  pesca(E, J, luz, pie, f) { for (const b of J.pesca.bancos) { const [x, y] = sitioBanco(E, J, b); pie(x, y, 0.27 * f, 0.27 * f, 0, 0.35); } },
  caravanas(E, J, luz, pie, f) { const c = HEX[J.sal.h]; luz(c.x - 0.40 * f, c.y + 0.30 * f, 0.5 * f, 0.55); luz(c.x, c.y - 0.52 * f, 0.4 * f, 0.5); for (const e of J.sal.mulas) { const b = BORDE[e]; pie(b.x, b.y, 0.21 * f, 0.11 * f, b.ang, 0.6); } },
  asalto(E, J, luz, pie, f) { const A = J.asalto, c = HEX[A.f]; luz(c.x, c.y - 0.17 * f, 0.75 * f, 1.5); for (const h of A.costa) if (A.lobos[h] > 2) { const [x, y] = numero(E, h, f); pie(x, y, 0.55 * f, 0.5 * f, 0, 0.35); } if (A.ajeno >= 0) { const b = BORDE[A.ajeno]; pie(b.x, b.y, 0.17 * f, 0.16 * f, 0, 0.6); } },
  carretas(E, J, luz, pie, f) { HEX.forEach((H, h) => { const k = LUGARES[J.hex[h].t]; if (!k) return; const g = E.puestas?.[h]?.[1] || 0; luz(H.x + 0.42 * f * Math.cos(g), H.y + 0.42 * f * Math.sin(g) - 0.08 * f, 0.75 * f, k); }); for (const e of J.carretas.lobos) { const b = BORDE[e]; pie(b.x, b.y, 0.15 * f, 0.18 * f, 0, 0.6); } },
};
