// Modelos sencillos hechos con código: cuentas, conos y cajas, en el mismo formato que los del juego
const cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const uni = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); }, mas = (a, b, k = 1) => a.map((x, i) => x + b[i] * k);
export class Malla {
  constructor() { this.v = []; this.i = []; }
  punto(p, n, m, ao = 1) { return this.v.push([p, n, m, ao]) - 1; }
  bola(c, r, m, n = 12, o = {}) {   // r: un radio o tres. abolla: la hace irregular, como un copo de algodón
    const R = Array.isArray(r) ? r : [r, r, r], a = Math.max(5, Math.round(n * 0.65)), b0 = this.v.length;
    for (let j = 0; j <= a; j++) for (let k = 0; k <= n; k++) { const t = Math.PI * j / a, f = 2 * Math.PI * k / n, d = [Math.sin(t) * Math.cos(f), Math.sin(t) * Math.sin(f), Math.cos(t)], q = 1 + (o.abolla || 0) * Math.sin(d[0] * 5 + 1) * Math.sin(d[1] * 6 + 2) * Math.sin(d[2] * 5); this.punto(c.map((x, i) => x + d[i] * R[i] * q), uni(d.map((x, i) => x / R[i])), m, 0.72 + 0.28 * (d[2] * 0.5 + 0.5)); }
    for (let j = 0; j < a; j++) for (let k = 0; k < n; k++) { const p = b0 + j * (n + 1) + k, q = p + n + 1; this.i.push(p, q, p + 1, p + 1, q, q + 1); } return this;
  }
  tubo(a, b, ra, rb, m, n = 8, tapas = true) {   // un cono, un cilindro o un palo entre dos puntos
    const d = uni(mas(b, a, -1)), u = uni(cruz(d, Math.abs(d[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1])), w = cruz(d, u), b0 = this.v.length, l = Math.hypot(...mas(b, a, -1)), t = (ra - rb) / l;
    for (let k = 0; k <= n; k++) { const f = 2 * Math.PI * k / n, e = mas(u.map((x) => x * Math.cos(f)), w, Math.sin(f)), N = uni(mas(e, d, t)); this.punto(mas(a, e, ra), N, m, 0.75); this.punto(mas(b, e, rb), N, m); }
    for (let k = 0; k < n; k++) { const p = b0 + k * 2; this.i.push(p, p + 2, p + 1, p + 1, p + 2, p + 3); }
    if (tapas) [[a, ra, -1], [b, rb, 1]].forEach(([c, r, s]) => { if (r < 1e-4) return; const o = this.punto(c, d.map((x) => x * s), m), p = this.v.length; for (let k = 0; k <= n; k++) { const f = 2 * Math.PI * k / n; this.punto(mas(c, mas(u.map((x) => x * Math.cos(f)), w, Math.sin(f)), r), d.map((x) => x * s), m); } for (let k = 0; k < n; k++) this.i.push(o, p + k, p + k + 1); }); return this;
  }
  caja(c, h, m, g = 0) {
    const C = Math.cos(g), S = Math.sin(g), G = ([x, y, z]) => [x * C - y * S, x * S + y * C, z];
    for (let e = 0; e < 3; e++) for (const s of [-1, 1]) { const n = [0, 0, 0]; n[e] = s; const u = (e + 1) % 3, w = (e + 2) % 3, b = this.v.length; for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const p = [0, 0, 0]; p[e] = s * h[e]; p[u] = i * h[u]; p[w] = j * h[w]; this.punto(mas(c, G(p)), G(n), m, p[2] < 0 ? 0.8 : 1); } this.i.push(b, b + 1, b + 2, b, b + 2, b + 3); } return this;
  }
  lamina(P, m) { const n = uni(cruz(mas(P[1], P[0], -1), mas(P[2], P[0], -1))), b = this.v.length; P.forEach((p) => this.punto(p, n, m)); for (let k = 1; k < P.length - 1; k++) this.i.push(b, b + k, b + k + 1); return this; }
}
// Un solo paquete con todas las mallas, listo para Escena.suma
export function empaqueta(M, materiales) {
  const N = materiales.map((m) => m.n), modelos = {}, T = []; let o = 0; const pon = (u) => { const a = o; T.push([o, u]); o += Math.ceil(u.byteLength / 4) * 4; return a; };
  for (const k in M) {
    const { v, i } = M[k], a = [0, 1, 2].map((e) => Math.min(...v.map((q) => q[0][e]))), b = [0, 1, 2].map((e) => Math.max(...v.map((q) => q[0][e]))), c = a.map((x, e) => (x + b[e]) / 2), s = Math.max(...a.map((x, e) => (b[e] - x) / 2)) || 1, B = new ArrayBuffer(v.length * 12), D = new DataView(B);
    v.forEach(([p, n, m, ao], q) => { const d = N.indexOf(m); if (d < 0) throw new Error('Falta el material ' + m); for (let e = 0; e < 3; e++) { D.setInt16(q * 12 + e * 2, Math.round((p[e] - c[e]) / s * 32767), true); D.setInt8(q * 12 + 8 + e, Math.round(n[e] * 127)); } D.setUint8(q * 12 + 6, d); D.setUint8(q * 12 + 11, Math.round(ao * 255)); });
    modelos[k] = { v: [pon(new Uint8Array(B)), v.length], i: [pon(new Uint8Array(new Uint16Array(i).buffer)), i.length, 2], c, s };
  }
  const F = new Uint8Array(o); T.forEach(([a, u]) => F.set(u, a)); return [{ materiales, modelos }, F.buffer];
}
