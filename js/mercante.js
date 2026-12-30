// El barco que hace los cambios en los puertos: atraca, carga lo que se entrega, busca su ruta por el agua y descarga en la isla de quien cambia.
import { HEX, MAPA } from './mapas.js';
import { AGUA, SUELO, LIBRE, mezcla, suave, copia } from './islas.js';

export const FARDO = ['madera', 'lana', 'trigo', 'arcilla', 'mineral', 'papel', 'tela', 'moneda'].map((n) => 'fardo_' + n);
const ESC = 2.1, PASO = 0.24, MANGA = 0.21;   // tamaño del barco, casilla de la carta de navegar y agua que necesita a cada lado
const PUESTO = [[0.040, -0.024], [0.100, 0.024], [0.040, 0.024], [0.100, -0.024], [0.070, 0]], CUBIERTA = 0.063;   // dónde va cada fardo en la bodega
const bota = (k) => { const c = 1.70158; return 1 + (c + 1) * (k - 1) ** 3 + c * (k - 1) ** 2; }, tope = (v, a, b) => Math.max(a, Math.min(b, v));

export const MERCANTE = {
  // Lo que estorba en el agua: [x, y, radio] y las cajas de las islas
  escollos() {
    const f = MAPA.f, I = this.info, S = (this.islas || []).filter(Boolean), R = HEX.flatMap((h, i) => (this.J.hex[i].t === 'mar' || this.J.hex[i].t === 'niebla' ? [] : [[h.x, h.y, 0.98 * f]]));
    this.J.puertos.forEach((p) => { const [x, y, g] = this.puerto(p.e); R.push([x - Math.sin(g) * 0.50 * f, y + Math.cos(g) * 0.50 * f, 0.22 * f]); }); I.islotes.forEach(([x, y, r], q) => { if (!this.oculto.has(q)) R.push([x, y, r]); }); if (!this.oculto.has('faro')) R.push([I.faro[0], I.faro[1], 0.6]);
    for (const p of this.fic) if (p.id >= 0 && p.s > 0 && (p.t === 'barco' || p.t === 'corsario')) R.push([p.x, p.y, 0.10 * f]); if (this.estela && !this.enCasa) { const [x, y, u, v, s] = this.estela; for (let k = -4; k <= 4; k++) R.push([x + u * k * 0.39 * s, y + v * k * 0.39 * s, 0.22 * s]); }
    const E = { R, N: HEX.flatMap((h, i) => (this.J.hex[i].t === 'niebla' ? [[h.x, h.y, 0.95 * f]] : [])), C: S.map((s) => this.caja(s.tipo).map((v, i) => v * s.s + (i < 2 ? s.x : s.y))) }; E.G = this.carta(E, Math.max(7, ...E.C.flat().map(Math.abs), ...HEX.map((h) => Math.max(Math.abs(h.x), Math.abs(h.y)) + 1.2 * f)) + 1.2); return E;
  },
  // Agua libre alrededor de un punto
  holgura(E, x, y) { let d = 3; for (const [a, b, r] of E.R) d = Math.min(d, Math.hypot(x - a, y - b) - r); for (const [a, b, c, e] of E.C) d = Math.min(d, Math.hypot(Math.max(a - x, 0, x - b), Math.max(c - y, 0, y - e))); return d; },
  franco(E, a, b, m = MANGA) { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.12); for (let i = 1; i < n; i++) { const x = mezcla(a[0], b[0], i / n), y = mezcla(a[1], b[1], i / n); if (this.holgura(E, x, y) < m || (E.N.length && this.enNiebla(E, x, y))) return false; } return true; },
  // La ruta más corta que no pasa pegada a nada (A* sobre una cuadrícula). La niebla se puede cruzar, pero se evita
  carta(E, L) { const n = Math.ceil(2 * L / PASO) + 1; return { L, n, H: new Float32Array(n * n).fill(NaN), en: (i) => i * PASO - L, de: (v) => tope(Math.round((v + L) / PASO), 0, n - 1) }; },
  ruta(E, a, b) {
    const { n, H, en, de } = E.G, hol = (k) => (Number.isNaN(H[k]) ? (H[k] = this.holgura(E, en(k % n), en((k / n) | 0))) : H[k]), MIN = MANGA * 0.8, cerca = (p) => { let m = -1, q = 9; const i = de(p[0]), j = de(p[1]); for (let u = -3; u <= 3; u++) for (let v = -3; v <= 3; v++) { const x = i + u, y = j + v; if (x < 0 || y < 0 || x >= n || y >= n || hol(y * n + x) < MIN) continue; const d = Math.hypot(en(x) - p[0], en(y) - p[1]); if (d < q) { q = d; m = y * n + x; } } return m; }, s = cerca(a), t = cerca(b); if (s < 0 || t < 0) return null;
    const G = new Float64Array(n * n).fill(Infinity), P = new Int32Array(n * n).fill(-1), ya = new Uint8Array(n * n), M = [[0, s]], tx = t % n, ty = (t / n) | 0, sube = (e) => { let i = M.push(e) - 1; while (i) { const p = (i - 1) >> 1; if (M[p][0] <= e[0]) break; M[i] = M[p]; i = p; } M[i] = e; }, saca = () => { const r = M[0], e = M.pop(); if (M.length) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= M.length) break; if (c + 1 < M.length && M[c + 1][0] < M[c][0]) c++; if (M[c][0] >= e[0]) break; M[i] = M[c]; i = c; } M[i] = e; } return r; }; G[s] = 0;
    while (M.length) { const k = saca()[1]; if (k === t) break; if (ya[k]) continue; ya[k] = 1; const x = k % n, y = (k / n) | 0; for (let u = -1; u <= 1; u++) for (let v = -1; v <= 1; v++) { if (!u && !v) continue; const X = x + u, Y = y + v; if (X < 0 || Y < 0 || X >= n || Y >= n) continue; const q = Y * n + X; if (ya[q]) continue; const h = hol(q); if (h < MIN) continue; const g = G[k] + Math.hypot(u, v) * (1 + 2.6 * Math.max(0, 0.6 - h) + (E.N.length && this.enNiebla(E, en(X), en(Y)) ? 4 : 0)); if (g < G[q]) { G[q] = g; P[q] = k; sube([g + Math.hypot(X - tx, Y - ty), q]); } } }
    if (P[t] < 0 && s !== t) return null; const R = [b]; for (let k = P[t]; k >= 0 && k !== s; k = P[k]) R.push([en(k % n), en((k / n) | 0)]); R.push(a); return { R: R.reverse(), v: G[t] * PASO };
  },
  enNiebla(E, x, y) { return E.N.some(([a, b, r]) => Math.hypot(x - a, y - b) < r); },
  // Quita los quiebros que sobran
  tensa(E, R) { const Q = [R[0]]; for (let i = 0; i < R.length - 1;) { let j = Math.min(R.length - 1, i + 26); while (j > i + 1 && !this.franco(E, R[i], R[j], MANGA * 1.3)) j--; Q.push(R[j]); i = j; } return this.curva(Q, 0.45); },
  curva(Q, d = 0.6) {   // redondea las esquinas sin apartarse de ellas y mide el recorrido, para ir a velocidad constante
    const R = [Q[0]]; for (let i = 1; i < Q.length - 1; i++) { const p = Q[i], [u, v] = [Q[i - 1], Q[i + 1]].map((q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, k = Math.min(d, l / 2) / l; return [mezcla(p[0], q[0], k), mezcla(p[1], q[1], k)]; }); for (let k = 0; k <= 5; k++) { const t = k / 5; R.push([0, 1].map((c) => mezcla(mezcla(u[c], p[c], t), mezcla(p[c], v[c], t), t))); } } if (Q.length > 1) R.push(Q[Q.length - 1]);
    let l = 0; const D = R.map((p, i) => (l += i ? Math.hypot(p[0] - R[i - 1][0], p[1] - R[i - 1][1]) : 0)); return { R, D, l };
  },
  enRuta(C, k) { const d = k * C.l, i = Math.max(1, C.D.findIndex((v) => v >= d - 1e-6)), a = C.R[i - 1], b = C.R[i], u = (d - C.D[i - 1]) / Math.max(1e-6, C.D[i] - C.D[i - 1]); return [mezcla(a[0], b[0], u), mezcla(a[1], b[1], u), Math.atan2(b[1] - a[1], b[0] - a[0])]; },
  // Un punto de agua abierta por donde llegar o marcharse, a la vista desde p y lo más despejado posible
  mar_abierto(E, p, dir, no = null) { let m = null, mejor = -9; for (const r of [2.3, 1.7, 1.2]) { for (let i = -6; i <= 6; i++) { const a = dir + i * 0.24, q = [p[0] + r * Math.cos(a), p[1] + r * Math.sin(a)], h = this.holgura(E, ...q); if (h < MANGA || !this.franco(E, p, q, MANGA * 0.9)) continue; const v = Math.min(h, 0.8) - Math.abs(i) * 0.05 - (no ? 0.35 * Math.max(0, Math.cos(a - no)) : 0); if (v > mejor) { mejor = v; m = q; } } if (m) return m; } return null; },

  // Todo el viaje. L: bordes de los puertos que dan este cambio. Devuelve null si ningún barco puede llegar; si no, { carga, llega, apura }
  comercia(j, L, doy, pido, nd, np, vel = 1) {
    const I = this.islas?.[j], f = MAPA.f; if (!I || !this.mod.mercante || this.calmado || this.enCasa || !L.length) return null; const E = this.escollos(), mia = I.tipo === 'mia', [c0, c1, c2, c3] = this.caja(I.tipo);
    // Atraque en la isla: en la mía, por el lado que mira al tablero; en las demás, delante de sus cartas
    const O = mia ? [-0.62, -0.30, 0.02, 0.34, 0.66, 0.98].map((k) => [mezcla(c0, c1, (k + 1) / 2), c3, 1]) : [[0.5, c2, -1], [-0.4, c2, -1], [1.2, c2, -1], [c0, -0.2, 0], [c1, -0.2, 0], [0, c3, 1]], A = O.map(([x, y, s]) => { const X = I.x + x * I.s, Y = I.y + y * I.s, q = s ? [X, Y + s * 0.27] : [X + Math.sign(x) * 0.27, Y], [u, v] = this.proyecta(q[0], q[1], 0.1); return { q, en: [mezcla(X, I.x + x * I.s * 0.85, 0.6), Y - s * 0.34 * I.s], ve: u > 12 && v > 12 && u < this.canvas.clientWidth - 12 && v < this.canvas.clientHeight - 12 }; });
    let V = null; for (const e of L) {
      const [x, y, g] = this.puerto(e), n = [-Math.sin(g), Math.cos(g)]; let q = null, h = MANGA * 0.75; for (const r of [0.98, 1.10, 0.90, 1.25]) for (const t of [0, 0.22, -0.22]) { const p = [x + (n[0] * r + n[1] * t) * f, y + (n[1] * r - n[0] * t) * f], d = Math.min(0.32, this.holgura(E, ...p)) - Math.abs(t) * 0.1 - Math.abs(r - 0.98) * 0.12; if (d > h) { h = d; q = p; } } if (!q) continue;
      A.forEach((a, i) => { if (this.holgura(E, ...a.q) < MANGA * 0.75) return; const C = this.ruta(E, q, a.q); if (!C) return; const v = C.v + i * 0.35 + (a.ve ? 0 : 4); if (!V || v < V.v) V = { v, C, q, a, n, x, y }; }); if (V && L.length === 1) break;
    }
    if (!V) return null; V.C = this.tensa(E, V.C.R); const dn = Math.atan2(V.n[1], V.n[0]), sal = this.enRuta(V.C, 0.02)[2], de = this.mar_abierto(E, V.q, dn, sal) || V.q, fin = this.enRuta(V.C, 0.98)[2], tras = this.mar_abierto(E, V.a.q, Math.atan2(V.a.q[1] - V.a.en[1], V.a.q[0] - V.a.en[0]), null);
    const muelle = [V.x + V.n[0] * 0.56 * f, V.y + V.n[1] * 0.56 * f], zM = 0.063 * f + SUELO * (1 - f), T = {}; T.a = 0.80; T.b = T.a + 0.10 * (Math.min(nd, 6) - 1) + 0.30; T.c = T.b + 0.26; T.d = T.c + tope(0.85 + V.C.l * 0.15, 1.25, 2.4); T.e = T.d + 0.34; T.f = T.e + 1.15;
    const Y = { j, t: 0, vel, prisa: 1, T, V, x: de[0], y: de[1], g: Math.atan2(V.q[1] - de[1], V.q[0] - de[0]), s: 0, F: [], esp: [], ult: 0, copos: 0, hecho: {} }; Y.ll = this.curva([de, [mezcla(de[0], V.q[0], 0.7), mezcla(de[1], V.q[1], 0.7)], V.q]); Y.sa = tras && this.curva([V.a.q, [mezcla(V.a.q[0], tras[0], 0.3), mezcla(V.a.q[1], tras[1], 0.3)], tras]); Y.sal = sal; Y.fin = fin;
    for (let i = 0; i < Math.min(nd, 6); i++) Y.F.push({ m: FARDO[doy], da: true, i, p: [muelle[0] + ((i % 3) - 1) * 0.15 * f * V.n[1] - (i > 2 ? 0.13 : 0) * f * V.n[0], muelle[1] - ((i % 3) - 1) * 0.15 * f * V.n[0] - (i > 2 ? 0.13 : 0) * f * V.n[1], zM] }); for (let i = 0; i < Math.min(np, 5); i++) Y.F.push({ m: FARDO[pido], da: false, i, p: [V.a.en[0] + (i - (Math.min(np, 5) - 1) / 2) * 0.17, V.a.en[1], (mia ? 0.10 : 0.09) * I.s] });
    const hito = (k) => new Promise((ok) => { Y.hecho[k] = ok; }); (this.viajes ||= []).push(Y); return { muelle: [muelle[0], muelle[1], zM + 0.1], costa: [V.a.en[0], V.a.en[1], 0.18 * I.s], carga: hito('b'), zarpa: hito('c'), llega: hito('d'), deja: hito('e'), apura: () => { Y.prisa = 4; } };
  },
  // Avanza todos los viajes y vuelca barco, fardos y espuma en sus lotes
  navegaMercantes(dt) {
    if (!this.viajes?.length && !this.viajeL?.sucio) return; const L = (this.viajeL ||= {}), pon = (m, c, o) => { (L[m] ||= this.loteAjeno(m, 4, o)).mete(c); }; for (const k in L) if (L[k].vacia) L[k].vacia(); L.sucio = false;
    for (const Y of [...(this.viajes || [])]) {
      const k0 = Y.t; Y.t += dt * Y.vel * Y.prisa; const { t, T, V } = Y, tramo = (a, b) => tope((t - a) / (b - a), 0, 1); let P, quieto = false;
      if (t < T.a) { const k = tramo(0, T.a); P = this.enRuta(Y.ll, 1 - (1 - k) ** 2); Y.s = bota(Math.min(1, k * 1.9)); if (k > 0.6) P[2] = Y.sal; } else if (t < T.c) { P = [...V.q, Y.sal]; Y.s = 1; quieto = true; } else if (t < T.d) { const k = tramo(T.c, T.d), q = k < 0.5 ? 2 * k * k : 1 - 2 * (1 - k) ** 2; P = this.enRuta(V.C, mezcla(k, q, 0.75)); } else if (t < T.e) { P = [...V.a.q, Y.fin]; quieto = true; } else { const k = tramo(T.e, T.f); P = Y.sa ? this.enRuta(Y.sa, k * k * (1.6 - 0.6 * k)) : [...V.a.q, Y.fin]; Y.s = 1 - suave(tope((k - 0.45) / 0.55, 0, 1)); }
      const dg = ((P[2] - Y.g) % (2 * Math.PI) + 3 * Math.PI) % (2 * Math.PI) - Math.PI, gira = 1 - Math.exp(-dt * Y.vel * Y.prisa * (quieto ? 5 : 7)), v = Math.hypot(P[0] - Y.x, P[1] - Y.y); Y.g += dg * gira; Y.x = P[0]; Y.y = P[1]; const s = ESC * Math.max(0, Y.s), z = AGUA - 0.028 + 0.012 * Math.sin(this.t * 2.1 + Y.j), C = Math.cos(Y.g), S = Math.sin(Y.g);
      if (s > 0.01) pon('mercante', copia(Y.x, Y.y, z, s, Y.g, LIBRE, 0, 0.31)); const abordo = (i) => { const [a, b] = PUESTO[i % 5]; return [Y.x + (a * C - b * S) * s, Y.y + (a * S + b * C) * s, z + CUBIERTA * s]; };
      for (const F of Y.F) {   // lo entregado salta del muelle a la bodega; lo recibido sale de ella y salta a tierra
        const e = 1.12 * s; let c = null, q = 1;
        if (F.da) { const a = T.a - 0.12 + F.i * 0.10, k = tramo(a, a + 0.42), n = tramo(0.42 + F.i * 0.06, 0.62 + F.i * 0.06); if (k >= 1 || n <= 0) continue; const [x, y, w] = abordo(4); q = k > 0.8 ? 1 - (k - 0.8) / 0.2 * 0.9 : bota(n); c = [mezcla(F.p[0], x, suave(k)), mezcla(F.p[1], y, suave(k)), mezcla(F.p[2], w - (k > 0.8 ? 0.02 : 0), k) + 0.42 * 4 * k * (1 - k)]; }
        else { const n = tramo(T.b - 0.04 + F.i * 0.05, T.b + 0.22 + F.i * 0.05), k = tramo(T.d + F.i * 0.06, T.d + 0.30 + F.i * 0.06), o = tramo(T.e + 0.05, T.e + 0.3); if (n <= 0 || o >= 1) continue; const [x, y, w] = abordo(Y.F.length > 1 && Y.F.filter((g) => !g.da).length > 1 ? F.i : 4); q = bota(n) * (1.25 + 0.15 * k) * (1 - o); c = [mezcla(x, F.p[0], suave(k)), mezcla(y, F.p[1], suave(k)), mezcla(w, F.p[2], k) + 0.45 * 4 * k * (1 - k)]; }
        if (q > 0.02) pon(F.m, copia(c[0], c[1], c[2], e * q / Math.max(0.2, Y.s || 1) * Math.min(1, Y.s || 1), F.da ? 0.3 * F.i : Y.g, LIBRE, 0, F.i * 0.2));
      }
      Y.ult += v; if (Y.ult > 0.06 && !quieto && Y.s > 0.3) { Y.ult = 0; const a = Math.abs(Math.sin(++Y.copos * 2.4)); for (const l of [-1, 0, 1]) Y.esp.push({ x: Y.x - (l ? 0.13 : 0.23) * C * s - l * 0.072 * S * s, y: Y.y - (l ? 0.13 : 0.23) * S * s + l * 0.072 * C * s, u: -l * S * 0.24, v: l * C * 0.24, t: 0, r: l ? 0.55 + 0.35 * a : 1.15 - 0.4 * a, g: Y.copos * 1.9 + l }); }
      Y.esp = Y.esp.filter((o) => (o.t += dt * Math.min(2, Y.prisa)) < 0.8); for (const o of Y.esp) { const k = o.t / 0.8; pon('espuma', copia(o.x + o.u * k, o.y + o.v * k, AGUA + 0.004, 1.7 * o.r * Math.sin(Math.PI * k ** 0.55), o.g, LIBRE), { sombra: false, espejo: false }); }
      for (const [k, m] of [['b', T.b], ['c', T.c], ['d', T.d], ['e', T.e]]) if (k0 < m && t >= m) Y.hecho[k]?.(); if (t >= T.f && !Y.esp.length) this.viajes.splice(this.viajes.indexOf(Y), 1);
    }
    if (!this.viajes.length) L.sucio = true;   // un fotograma más para vaciarlo todo
  },
  sinMercantes() { (this.viajes || []).forEach((Y) => Object.values(Y.hecho).forEach((f) => f())); this.viajes = []; if (this.viajeL) this.viajeL.sucio = true; },
};
