// Geometría del tablero y mapas propios. Todo el juego lee estas listas (hexágonos, cruces y bordes);
// trazaMapa las rehace para otro mapa sin cambiar de objeto, así que nadie tiene que volver a pedirlas.
export const HEX = [], CRUCE = [], BORDE = [], COSTA = [], vecinosHex = [];
export const BASE = []; for (let r = -2; r <= 2; r++) for (let q = -2; q <= 2; q++) if (Math.abs(q + r) <= 2) BASE.push([q, r]);
// f: escala del mapa. Los mapas grandes se dibujan más pequeños para caber en el mismo sitio que la isla del juego básico
// n: qué mapa está trazado ahora; quien guarda índices de uno sabe así si siguen valiendo. celdas: con qué se trazó, para poder volver a él
export const MAPA = { f: 1, n: '', celdas: null };
const R3 = Math.sqrt(3), ANCHO = 5.05, FONDO = 4.95; let clave = '';

export function trazaMapa(celdas) {
  const C = celdas || BASE, k = C.join(' '); if (k === clave) return; clave = MAPA.n = k; MAPA.celdas = C; for (const L of [HEX, CRUCE, BORDE, COSTA, vecinosHex]) L.length = 0;
  const X = C.map(([q, r]) => R3 * (q + r / 2)), Y = C.map(([, r]) => 1.5 * r), medio = (L) => { const m = (Math.min(...L) + Math.max(...L)) / 2; return Math.abs(m) < 1e-9 ? 0 : m; }, ox = medio(X), oy = medio(Y);
  const vistos = new Map(), bordes = new Map();
  C.forEach(([q, r], id) => {
    const x0 = X[id], y0 = Y[id], h = { q, r, x: x0 - ox, y: y0 - oy, v: [], e: [] }; HEX.push(h);
    for (let i = 0; i < 6; i++) {
      const a = Math.PI / 180 * (30 + 60 * i), x = x0 + Math.cos(a), y = y0 + Math.sin(a), c = `${Math.round(x * 50)},${Math.round(y * 50)}`;
      if (!vistos.has(c)) vistos.set(c, CRUCE.push({ x: x - ox, y: y - oy, h: [], e: [], v: [] }) - 1); const v = vistos.get(c); h.v.push(v); CRUCE[v].h.push(id);
    }
    for (let i = 0; i < 6; i++) {
      const a = h.v[i], b = h.v[(i + 1) % 6], c = Math.min(a, b) + '-' + Math.max(a, b);
      if (!bordes.has(c)) { const A = CRUCE[a], B = CRUCE[b], e = BORDE.push({ a, b, h: [], x: (A.x + B.x) / 2, y: (A.y + B.y) / 2, ang: Math.atan2(B.y - A.y, B.x - A.x) }) - 1; bordes.set(c, e); A.e.push(e); B.e.push(e); A.v.push(b); B.v.push(a); }
      const e = bordes.get(c); h.e.push(e); BORDE[e].h.push(id);
    }
  });
  // Una losa [q, r, esquinas] lleva un cruce en el centro, unido por caminos a las esquinas marcadas (un bit por esquina)
  C.forEach(([, , c], id) => {
    if (!c) return; const h = HEX[id], v = CRUCE.push({ x: h.x, y: h.y, h: [id], e: [], v: [], c: true }) - 1; h.c = v;
    for (const a of h.v.filter((_, i) => c >> i & 1)) { const A = CRUCE[a], e = BORDE.push({ a: v, b: a, h: [id, id], x: (A.x + h.x) / 2, y: (A.y + h.y) / 2, ang: Math.atan2(A.y - h.y, A.x - h.x), c: true }) - 1; A.e.push(e); CRUCE[v].e.push(e); A.v.push(v); CRUCE[v].v.push(a); }
  });
  const f = (MAPA.f = Math.min(1, 1 / Math.max(...CRUCE.map((c) => Math.hypot(c.x / ANCHO, c.y / FONDO))))); if (f < 1) for (const L of [HEX, CRUCE, BORDE]) for (const o of L) { o.x *= f; o.y *= f; }
  HEX.forEach((h, i) => vecinosHex.push([...new Set(h.e.flatMap((e) => BORDE[e].h))].filter((o) => o !== i))); COSTA.push(...recorre(new Set(BORDE.map((_, i) => i).filter((i) => BORDE[i].h.length === 1)))[0]);
}
export const otro = (e, v) => (BORDE[e].a === v ? BORDE[e].b : BORDE[e].a);
// Ordena un conjunto de bordes en vueltas seguidas, de la más larga a la más corta
function recorre(E) {
  const V = []; while (E.size) { let e = E.values().next().value, v = BORDE[e].b; const L = []; for (;;) { L.push(e); E.delete(e); const s = CRUCE[v].e.find((k) => E.has(k)); if (s === undefined) break; v = otro(s, v); e = s; } V.push(L); } return V.sort((a, b) => b.length - a.length);
}
// Orilla de una isla (conjunto de hexágonos de tierra), en orden
export function orilla(isla) { const E = new Set(); isla.forEach((h) => HEX[h].e.forEach((e) => { if (!BORDE[e].h.some((k) => k !== h && isla.has(k))) E.add(e); })); return recorre(E); }
// Islas: grupos de hexágonos de tierra que se tocan
export function islas(tierra) {
  const id = HEX.map(() => -1); let n = 0; HEX.forEach((_, h) => { if (!tierra(h) || id[h] >= 0) return; const c = [h]; id[h] = n; while (c.length) for (const o of vecinosHex[c.pop()]) if (tierra(o) && id[o] < 0) { id[o] = n; c.push(o); } n++; }); return id;
}

// ---------- Mapas propios de «Mar abierto» ----------
// Cada fila es una línea de hexágonos, de arriba (lejos) abajo (cerca), centrada. Letras: A-D islas donde se empieza, 1-9 islotes,
// x tierra tras las dunas, d desierto, . mar, ? oculto, f islote con faro apagado y t islote de telares (no se construye), _ fuera del mapa.
// En «Nidos», 1 son las escalas de cada ruta y 2 las losas de los nidos
const filas = (...F) => {
  const n = F.length, C = [], L = [], T = F.map((f) => f.trim().split(/\s+/)); let r0 = Math.round((n - 1) / 2); if ((T[0].length - 1 + r0) % 2) r0++;
  T.forEach((c, i) => { const r = r0 - i, k = c.length; if ((k - 1 + r) % 2) throw new Error('fila mal centrada: ' + F[i]); c.forEach((l, j) => { if (l !== '_') { C.push([j - (k - 1 + r) / 2, r]); L.push(l); } }); }); return { celdas: C, letras: L };
};
export const PLANOS = {
  costas: {
    4: filas('1 1 . 2 2', '. . . . . 2', 'A A A . . . .', 'A A A A A . 3 3', 'A A A A A . 3', 'A A A A . .', '. A A . 4'),
    3: filas('1 1 . 2', '. . . . 2', 'A A A A . .', 'A A A A . 3 3', 'A A A A . .', '. A A . .', '. . . 4'),
  },
  archipielago: {
    4: filas('A A . B B', 'A A . . B B', 'A A . . . B B', '. . . 1 1 . . .', 'C C . . . D D', 'C C . . D D', 'C C . D D'),
    3: filas('A A A .', 'A A . . .', 'A . . . B B', '. . 1 . B B .', 'C . . . B B', 'C C . . .', 'C C C .'),
  },
  niebla: {
    4: filas('? . B B B', '? ? . B B B', '? ? ? . . B B', 'A . ? ? ? ? . B', 'A A . . ? ? ?', 'A A A . ? ?', 'A A A . ?'),
    3: filas('? . B B', '? ? . B B', '? ? ? . B B', 'A . ? ? ? . B', 'A A . ? ? ?', 'A A . ? ?', 'A A . ?'),
  },
  dunas: {
    4: filas('x x x . 1', 'd d x x . 1', 'A A d d . . .', 'A A A A A . 2 2', 'A A A A A . .', 'A A A A . 3', '. A A . 3'),
    3: filas('x x . 1', 'd x x . 1', 'A d d . . .', 'A A A A . 2 2', 'A A A A . .', 'A A A . .', 'A A . 3'),
  },
  faros: {
    4: filas('. A A . f', '. A A A . .', '. A A A A . f', 'f . A A A A . .', '. . A A A . f', 'f . A A . .', '. . A . f'),
    3: filas('A . . f', 'A A A . .', '. A A A . f', 'f . A A A . .', '. A A A . f', '. . A . .', 'f . . f'),
  },
  telares: {
    4: filas('A A A A A', 'A A A A A .', '. . . . . . t', '. . t . . t . .', 't . . . . . .', '. B B B B B', 'B B B B B'),
    3: filas('A A A A', 'A A A A .', '. . . . . t', '. . t . t . .', 't . . . . .', '. B B B B', 'B B B B'),
  },
  obras: {
    4: filas('A d d . .', 'A A A A A .', 'A A A A . . 1', '. A A A A . . 1', 'A A . A . . 1', 'A A . . . .', 'A . . 2 2'),
    3: filas('d d . .', 'A A A A .', 'A A A . . 1', '. A A A . . 1', 'A . A . . .', 'A . . . 2', 'A . 2 2'),
  },
  nidos: {
    4: filas('2 . 2 2 . 2', '. . . . . . .', '. 1 . 1 1 . 1 .', '. . . . . . .', '. A A A A A A .', 'A A A A A A A', 'A A A A A .'),
    3: filas('2 . 2 . 2', '. . . . . .', '. 1 . 1 . 1 .', '. . . . . .', '. A A A A A .', 'A A A A A A', 'A A A A .'),
  },
  mundo: { 4: filas('? ? ? ? ?', '? ? ? ? ? ?', '? ? ? ? ? ? ?', '? ? ? ? ? ? ? ?', '? ? ? ? ? ? ?', '? ? ? ? ? ?', '? ? ? ? ?'), 3: filas('? ? ? ?', '? ? ? ? ?', '? ? ? ? ? ?', '? ? ? ? ? ? ?', '? ? ? ? ? ?', '? ? ? ? ?', '? ? ? ?') },
};
// ---------- Mapas propios de «Rumbo incierto» ----------
// A la isla de casa, ? mar por descubrir (la mitad a poniente y la mitad a levante), K el Consulado del Mar. Uno por número de encargos (0 a 3)
export const VIAJES = {
  4: [
    filas('? ? ? . ? ? ?', '? ? ? . . ? ? ?', '? ? . . . . . ? ?', '. . A A A A . .', '. A A A A A .', 'A A A A A .'),
    filas('? ? ? . ? ? ?', '? ? ? . . ? ? ?', '? ? . . K . . ? ?', '? ? . . . . ? ?', '. . A A A . .', '. A A A A A A .', '. A A A A A .'),
    filas('? ? . . ? ?', '? ? ? . ? ? ?', '? ? ? . . ? ? ?', '? ? . . K . . ? ?', '? ? . . . . ? ?', '. . A A A . .', '. A A A A A A .', '. A A A A A .'),
    filas('? ? ? . ? ? ?', '? ? ? . . ? ? ?', '? ? ? . K . ? ? ?', '? ? ? . . ? ? ?', '? ? . . . . . ? ?', '. . A A A A . .', '. A A A A A .', 'A A A A A .'),
  ],
  3: [
    filas('? ? . . ? ?', '? ? . . . ? ?', '? ? . . . . ? ?', '. . A A A . .', '. A A A A .', 'A A A A .'),
    filas('? ? . ? ?', '? ? . . ? ?', '? ? . K . ? ?', '? ? . . . . ? ?', '. . A A A . .', '. A A A A .', 'A A A A .'),
    filas('? ? ? . ? ? ?', '? ? ? . . ? ? ?', '? ? . . K . . ? ?', '? ? . . . . ? ?', '. . A A A . .', '. A A A A .', 'A A A A .'),
    filas('? ? . . ? ?', '? ? ? . ? ? ?', '? ? ? . . ? ? ?', '? ? . . K . . ? ?', '? ? . . . . ? ?', '. . A A A . .', '. A A A A .', 'A A A A .'),
  ],
};
trazaMapa(BASE);
