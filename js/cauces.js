// Losas que no se colocan como las demás: las que cruza un río, a las que se les rebaja el relieve al paso del agua,
// y los lugares de encargo, que se giran para que su edificio quede en el lado sin sendas.
import { HEX, BORDE } from './mapas.js';

const LADO = Math.PI / 3, paso = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const LUGAR = new Set(['feria', 'queseria', 'batan']);
export const rumbo = (h, e) => Math.round(Math.atan2(BORDE[e].y - HEX[h].y, BORDE[e].x - HEX[h].x) / LADO);   // lado de la losa por el que cae un borde

// Cómo pasa el agua por una losa: la pieza que la cubre, su giro y lo que dista un punto del eje (en medidas de losa, radio 1)
export function curso(h, entra, sale) {
  const b = rumbo(h, sale), C = Math.cos(b * LADO), S = Math.sin(b * LADO);
  if (entra === undefined) return { m: 'rio_fuente', g: b * LADO, d: (x, y) => { const u = x * C + y * S, v = y * C - x * S; return Math.min(Math.hypot(u + 0.05, v) - 0.12, u < 0 ? Math.hypot(u, v) : Math.abs(v)); } };
  const a = rumbo(h, entra), k = ((b - a) % 6 + 6) % 6; if (k === 3) return { m: 'rio_recto', g: b * LADO, d: (x, y) => Math.abs(y * C - x * S) };
  const g = ((k === 2 ? a : b) - 3) * LADO, c = Math.cos(g), s = Math.sin(g), X = -Math.sqrt(3) / 2 * c + 1.5 * s, Y = -Math.sqrt(3) / 2 * s - 1.5 * c; return { m: 'rio_curva', g, d: (x, y) => Math.abs(Math.hypot(x - X, y - Y) - 1.5) };
}
export function cursos(J) { const M = {}; for (const { h: H, e: E } of J.rios?.cauces || []) H.forEach((h, i) => { M[h] = curso(h, i ? E[i - 1] : undefined, E[i]); }); return M; }
// Giro de una losa con río: la ficha del número, lejos del agua y a poder ser delante
export function orienta(d) { let m = 0, v = -9; for (const q of [0, 1, -1, 2, -2, 3]) { const a = q * LADO - Math.PI / 2, x = 0.36 * Math.cos(a), y = 0.36 * Math.sin(a), n = Math.min(d(x, y), 0.36) * 3 - y * 0.5 - Math.abs(q) * 0.01; if (n > v) { v = n; m = q; } } return m * LADO; }
// Giro de un lugar de encargo: el edificio (que en el modelo cae en +x) va entre las dos esquinas con menos sendas
export function encara(h) {
  const c = HEX[h].c, senda = new Set(BORDE.filter((b) => b.c && (b.a === c || b.b === c)).map((b) => (b.a === c ? b.b : b.a))); let m = 0, v = -9;
  for (const e of HEX[h].e) { const b = BORDE[e], r = rumbo(h, e), n = +!senda.has(b.a) + +!senda.has(b.b) + (b.h.length < 2 ? 0.4 : 0) + Math.sin(r * LADO) * 0.05; if (n > v) { v = n; m = r; } } return m * LADO;
}

export const CAUCES = {
  // Copia una losa con el relieve rebajado donde d(x, y) es pequeña. Devuelve el nombre del modelo nuevo
  talla(n, clave, g, d) {
    const m = this.mod[n], B = this.paq[m.paq || 'base'], gl = this.gl, N = m.v[1], u = new Uint8Array(B.bin, m.v[0], N * 12).slice(), D = new DataView(u.buffer), k = m.s / 32767, C = Math.cos(g), S = Math.sin(g);
    for (let i = 0, o = 0; i < N; i++, o += 12) {
      const x = D.getInt16(o, true) * k + m.c[0], y = D.getInt16(o + 2, true) * k + m.c[1], z = D.getInt16(o + 4, true) * k + m.c[2]; if (z < 0.004) continue; const q = d(x * C - y * S, x * S + y * C); if (q > 0.34) continue;
      const w = 1 - paso(0.165, 0.34, q), t = z + (0.03 + 0.062 * paso(0.11, 0.17, q) - z) * w; D.setInt16(o + 4, Math.max(-32767, Math.min(32767, Math.round((t - m.c[2]) / k))), true);
      const a = D.getInt8(o + 8) * (1 - w), b = D.getInt8(o + 9) * (1 - w), c = D.getInt8(o + 10) * (1 - w) + 127 * w, l = 127 / (Math.hypot(a, b, c) || 1); D.setInt8(o + 8, a * l); D.setInt8(o + 9, b * l); D.setInt8(o + 10, c * l); u[o + 11] += (235 - u[o + 11]) * Math.max(0, w) * 0.7;
    }
    const P = (this.paq[clave] = { v: gl.createBuffer(), i: gl.createBuffer(), bin: null, info: B.info }); gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, P.v); gl.bufferData(gl.ARRAY_BUFFER, u, gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, P.i); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint8Array(B.bin, m.i[0], m.i[1] * m.i[2]), gl.STATIC_DRAW);
    this.mod[clave] = { ...m, paq: clave, v: [0, N], i: [0, m.i[1], m.i[2]] }; (this.tallas ||= []).push(clave); return clave;
  },
  sueltaTallas() { for (const k of this.tallas || []) { this.gl.deleteBuffer(this.paq[k].v); this.gl.deleteBuffer(this.paq[k].i); delete this.paq[k]; delete this.mod[k]; } this.tallas = []; },
  // Altura de una losa ya puesta en un punto del tablero, para posar encima lo que no cabe en el llano de la ficha
  suelda(i, X, Y) {
    const P = this.puestas?.[i]; if (!P) return 0.1; const [n, g, f] = P, m = this.mod[n], B = this.paq[m.paq || 'base'], bin = B.bin, H = HEX[i], C = Math.cos(g), S = Math.sin(g), x = ((X - H.x) * C + (Y - H.y) * S) / f, y = ((Y - H.y) * C - (X - H.x) * S) / f; if (!bin) return this.altF[i] || 0.1;
    const V = new Int16Array(bin, m.v[0], m.v[1] * 6), T = m.i[2] === 4 ? new Uint32Array(bin, m.i[0], m.i[1]) : new Uint16Array(bin, m.i[0], m.i[1]), k = m.s / 32767, u = (x - m.c[0]) / k, v = (y - m.c[1]) / k; let z = -1e9;
    for (let t = 0; t < T.length; t += 3) { const a = T[t] * 6, b = T[t + 1] * 6, c = T[t + 2] * 6, d = (V[b + 1] - V[c + 1]) * (V[a] - V[c]) + (V[c] - V[b]) * (V[a + 1] - V[c + 1]); if (!d) continue; const p = ((V[b + 1] - V[c + 1]) * (u - V[c]) + (V[c] - V[b]) * (v - V[c + 1])) / d, q = ((V[c + 1] - V[a + 1]) * (u - V[c]) + (V[a] - V[c]) * (v - V[c + 1])) / d; if (p < 0 || q < 0 || p + q > 1) continue; z = Math.max(z, p * V[a + 2] + q * V[b + 2] + (1 - p - q) * V[c + 2]); }
    return z < -1e8 ? 0.1 : this.puestas[i][3] + (z * k + m.c[2]) * f;
  },
};
