// Constantes y utilidades comunes a todas las reglas
export const REC = ['madera', 'lana', 'trigo', 'arcilla', 'mineral'], GEN = ['papel', 'paño', 'moneda'];   // recursos y géneros (los géneros, solo con «Murallas»)
export const DA = { bosque: 0, pasto: 1, trigal: 2, cerro: 3, monte: 4, desierto: -1 };   // lo que da cada terreno; el resto (mar, oro, lago…) no da un recurso fijo
export const da = (t) => DA[t] ?? -1;
export const COSTE = { camino: [1, 0, 0, 1, 0], poblado: [1, 1, 1, 1, 0], ciudad: [0, 0, 2, 0, 3], carta: [0, 1, 1, 0, 1], barco: [1, 1, 0, 0, 0], alista: [0, 1, 0, 0, 1], muralla: [0, 0, 0, 2, 0], puente: [1, 0, 0, 2, 0], atarazana: [0, 0, 2, 0, 2], nave: [1, 1, 0, 0, 0], familia: [1, 1, 1, 1, 0], tripula: [0, 1, 0, 0, 1] };
export const LIMITE = { camino: 15, poblado: 5, ciudad: 4, barco: 15 };
export const PUNTO = ['faro', 'molino', 'puente', 'campanario', 'feria'];
export const META = 10;
export const pips = (n) => (n ? 6 - Math.abs(7 - n) : 0);
export const suma = (m) => { let s = 0; for (const x of m) s += x; return s; };
export const cabe = (m, c) => c.every((x, i) => (m[i] || 0) >= x);
export const uno = (r, n = 1, k = 5) => Array.from({ length: k }, (_, i) => (i === r ? n : 0));

// Azar reproducible: la semilla viaja dentro del estado de la partida
export function azar(J) {
  let t = (J.s = (J.s + 0x6d2b79f5) | 0); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
export const dado = (J) => 1 + Math.floor(azar(J) * 6);
export const mezcla = (J, a) => { for (let i = a.length - 1; i > 0; i--) { const k = Math.floor(azar(J) * (i + 1)); [a[i], a[k]] = [a[k], a[i]]; } return a; };
