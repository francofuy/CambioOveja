// Dados con física para la partida compartida. En el móvil (Puno) el dedo tira de ellos con un muelle: ruedan, chocan y salen lanzados hacia arriba.
// En la pantalla común (Rueda) caen sobre el mapa con el impulso que traían. El número ya está decidido por el motor: se calcula la tirada y los dados se giran al empezar para que la cara que queda arriba sea esa.
// Unidad = media arista; x a la derecha, y hacia abajo, z hacia quien mira
import { h, icono } from './util.js';

const cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], punto = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const por = ([a, b, c, d], [e, f, g, i]) => [a * e - b * f - c * g - d * i, a * f + b * e + c * i - d * g, a * g - b * i + c * e + d * f, a * i + b * g - c * f + d * e];
const gira = (q, w, dt) => { const [x, y, z] = w.map((n) => n * dt * 0.5), r = por([1, x, y, z], q), l = Math.hypot(...r); return r.map((n) => n / l); };
const ejes = ([w, x, y, z]) => [[1 - 2 * (y * y + z * z), 2 * (x * y + z * w), 2 * (x * z - y * w)], [2 * (x * y - z * w), 1 - 2 * (x * x + z * z), 2 * (y * z + x * w)], [2 * (x * z + y * w), 2 * (y * z - x * w), 1 - 2 * (x * x + y * y)]];
const matriz = (q, x, y, z) => { const [a, b, c] = ejes(q); return `matrix3d(${[...a, 0, ...b, 0, ...c, 0].map((n) => n.toFixed(4))},${x.toFixed(1)},${y.toFixed(1)},${z.toFixed(1)},1)`; };
const NORMAL = { 1: [2, 1], 2: [0, 1], 3: [1, -1], 4: [1, 1], 5: [0, -1], 6: [2, -1] };   // cara: eje del cubo y sentido
export const arriba = (q) => { const E = ejes(q); let m = [0, -2]; for (const n in NORMAL) { const [e, s] = NORMAL[n], a = E[e][2] * s; if (a > m[1]) m = [+n, a]; } return m; };
const R2 = Math.SQRT1_2, GIROS = [[1, 0, 0, 0], [R2, R2, 0, 0], [R2, -R2, 0, 0], [R2, 0, R2, 0], [R2, 0, -R2, 0], [0, 1, 0, 0]];
const deCara = (n, g) => gira(GIROS.find((q) => arriba(q)[0] === n), [0, 0, g], 1);   // quieto, con la cara n arriba
const revuelto = () => { for (;;) { const u = [0, 0, 0, 0].map(() => Math.random() * 2 - 1), l = Math.hypot(...u); if (l > 0.1 && l < 1) return u.map((x) => x / l); } };
const ESQ = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => [i & 1 ? 1 : -1, i & 2 ? 1 : -1, i & 4 ? 1 : -1]), MASA = 1.5;   // MASA: inversa de la inercia de un cubo de arista 2
const empuja = (d, r, j) => { for (let k = 0; k < 3; k++) d.v[k] += j[k]; const t = cruz(r, j); for (let k = 0; k < 3; k++) d.w[k] += t[k] * MASA; };
// Contacto de un punto con un plano de normal n: rebote y rozamiento
function toca(d, r, n, e, mu) {
  const u = cruz(d.w, r), v = [0, 1, 2].map((k) => d.v[k] + u[k]), vn = punto(v, n); if (vn >= 0) return 0;
  const masa = (m) => { const c = cruz(r, m); return 1 + MASA * punto(c, c); }, jn = (-(1 + (vn < -2.2 ? e : 0)) * vn) / masa(n), t = v.map((x, k) => x - vn * n[k]), lt = Math.hypot(...t);
  empuja(d, r, n.map((x) => x * jn)); if (lt > 1e-4) { const m = t.map((x) => -x / lt), jt = Math.min(mu * jn, lt / masa(m)); empuja(d, r, m.map((x) => x * jt)); } return -vn;
}
// Rueda hasta pararse. D: lo que ha de salir en cada dado; f: fuerza (0 a 1); lado: hacia dónde (-1 a 1). Devuelve las posturas, 60 por segundo, y cuándo golpea la mesa
export function tirada(D, f = 0.5, lado = 0) {
  const n = D.length; for (let vez = 0; ; vez++) {
    const A = D.map((_, i) => { const k = (i - (n - 1) / 2) * (n > 2 ? 3 : 3.8), s = Math.sign(k); return { p: [k - lado * 2, 11.5 + (n > 2 && i === 1 ? 2.8 : 0), 4], v: [lado * 7 + s * 0.6, -(16 + 13 * f) * (1 + vez * 0.04 * (Math.random() - 0.5)), 5], w: [8 + 10 * f, lado * 8, s * 3].map((x) => x + (Math.random() - 0.5) * (4 + vez * 4)), q: revuelto(), dentro: false }; }), fr = [], golpes = [], paso = 1 / 240; let quieto = 0;
    for (let t = 0; t < 860 && quieto < 26; t++) {
      if (t % 4 === 0) fr.push(A.map((d) => [...d.p, ...d.q])); let golpe = 0;
      for (const d of A) {
        d.v[2] -= 58 * paso; for (let k = 0; k < 3; k++) { d.p[k] += d.v[k] * paso; d.w[k] *= 1 - 0.35 * paso; } d.q = gira(d.q, d.w, paso); const E = ejes(d.q), R = ESQ.map((c) => [0, 1, 2].map((k) => c[0] * E[0][k] + c[1] * E[1][k] + c[2] * E[2][k])); let hondo = 0;
        for (let it = 0; it < 4; it++) for (const r of R) { const z = d.p[2] + r[2]; if (z < 0.004) { golpe = Math.max(golpe, toca(d, r, [0, 0, 1], 0.42, 0.42)); hondo = Math.max(hondo, -z); } } d.p[2] += hondo * 0.5;
        if (d.p[1] < 2.6) d.dentro = true; for (const [k, s, lim] of [[0, -1, 6.2], [0, 1, 6.2], [1, 1, 3.9], ...(d.dentro ? [[1, -1, 3.3]] : [])]) if (-s * d.p[k] > lim) { d.p[k] = -s * lim; const m = [0, 0, 0]; m[k] = s; toca(d, [m[0] * -1.1, m[1] * -1.1, 0], m, 0.5, 0.3); }
      }
      for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const a = A[i], b = A[j], s = [0, 1, 2].map((k) => b.p[k] - a.p[k]), l = Math.hypot(...s) || 1; if (l >= 2.66) continue; const m = s.map((x) => x / l), vr = [0, 1, 2].reduce((q, k) => q + (b.v[k] - a.v[k]) * m[k], 0), x = (2.66 - l) * 0.12; for (let k = 0; k < 2; k++) { a.p[k] -= m[k] * x; b.p[k] += m[k] * x; } if (vr < 0) { const q = -0.72 * vr; empuja(a, m.map((u) => u * 1.1 + 0.1), m.map((u) => -u * q)); empuja(b, m.map((u) => -u * 1.1 + 0.1), m.map((u) => u * q)); golpe = Math.max(golpe, -vr); } }
      if (golpe > 5 && golpes.length < 6 && t - (golpes[golpes.length - 1] ?? -99) > 26) golpes.push(t);
      quieto = A.every((d) => Math.hypot(...d.v) < 0.5 && Math.hypot(...d.w) < 0.6 && d.p[2] < 1.06) ? quieto + 1 : 0;
    }
    const C = A.map((d) => arriba(d.q)); if (!(quieto >= 26 && C.every((c) => c[1] > 0.985)) && vez < 12) continue;
    // El giro previo que lleva la cara pedida a donde ha quedado la de arriba
    fr.push(A.map((d) => [...d.p, ...d.q])); const G = A.map((d, i) => GIROS.map((g) => [g, arriba(por(d.q, g))]).find(([, c]) => c[0] === D[i])?.[0] || quizas(d.q, D[i])); return { fr: fr.map((L) => L.map((a, i) => [...a.slice(0, 3), ...por(a.slice(3), G[i])])), golpes: golpes.map((t) => t / 240), seg: fr.length / 60 };
  }
}
function quizas(q, n) { for (const a of GIROS) for (const b of GIROS) { const g = por(a, b); if (arriba(por(q, g))[0] === n) return g; } return GIROS[0]; }   // dos cuartos de vuelta, si con uno no basta

// ---------- cómo se ven ----------
const PONE = { 1: 'rotateY(0deg)', 2: 'rotateY(90deg)', 3: 'rotateX(90deg)', 4: 'rotateX(-90deg)', 5: 'rotateY(-90deg)', 6: 'rotateY(180deg)' }, PUNTOS = { 1: [4], 2: [2, 6], 3: [2, 4, 6], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] }, SUCESO = { 2: 'taller', 4: 'lonja', 6: 'concejo' };
export const TIPOS = (n) => (n > 2 ? ['claro', 'rojo', 'suceso'] : n === 2 ? ['claro', 'claro'] : ['claro']);
// Un cubo de lado variable: --d es la arista
const cubo = (tipo) => h('div.dado3.' + tipo, {}, [1, 2, 3, 4, 5, 6].map((n) => h('span.cara', { estilo: { transform: `${PONE[n]} translateZ(calc(var(--d)*.493))` } }, tipo === 'suceso' ? icono(SUCESO[n] || 'lobo') : Array.from({ length: 9 }, (_, i) => h('i' + (PUNTOS[n].includes(i) ? '.on' : '') + (n === 1 ? '.uno' : ''))))));
const monta = (tipos) => tipos.map((t) => ({ sombra: h('i.sombra3'), e: cubo(t) }));

// Los dados en la mano. alSoltar(fuerza, lado) cuando se lanzan hacia arriba
export class Puno {
  constructor(n, { alSoltar, alGolpe, quieto }) {
    this.alSoltar = alSoltar; this.alGolpe = alGolpe; this.quieto = quieto; this.L = monta(TIPOS(n)); this.n = n; this.lado = 1; this.cuna = h('div.cuna3', {}, h('div.eje3', {}, this.L.map((d) => d.sombra), this.L.map((d) => d.e)));
    this.pista = h('p.pista3', {}, flecha(), h('span', { text: 'Agítalos y lánzalos hacia arriba' })); this.e = h('button.puno3', { 'aria-label': 'Lanzar los dados a la pantalla. Arrastra hacia arriba o pulsa Intro', on: { pointerdown: (e) => this.coge(e), pointermove: (e) => this.arrastra(e), pointerup: (e) => this.suelta(e), pointercancel: () => { this.dedo = null; }, click: (e) => { if (e.detail === 0) this.lanza(0.6, 0); } } }, this.cuna, this.pista);
    this.D = this.L.map((_, i) => ({ p: [0, 0], v: [0, 0], w: [0, 0, 0], q: deCara([5, 3, 1][i], i ? 0.16 : -0.14), z: 0 })); this.libre = this.fuera = false;
  }
  // Tamaño según el hueco que haya; se llama al aparecer y al girar el móvil
  mide() { const W = this.cuna.clientWidth || 600, H = this.cuna.clientHeight || 200, d = Math.min(150, H * 0.62, W / (this.n * 1.75)), k = this.d ? d / this.d : 0; this.d = d; this.m = d / 2; this.W = W; this.H = H; this.cuna.style.setProperty('--d', d.toFixed(1) + 'px'); this.D.forEach((x, i) => { x.p = k ? x.p.map((v) => v * k) : [this.hueco(i), 0]; }); this.pinta(); }
  hueco(i) { return (i - (this.n - 1) / 2) * this.d * 1.24; }
  pinta() { this.D.forEach((d, k) => { const { e, sombra: b } = this.L[k]; e.style.transform = matriz(d.q, d.p[0], d.p[1], this.m + d.z); b.style.transform = `translate3d(${(d.p[0] + 8 + d.z * 0.25).toFixed(1)}px,${(d.p[1] + 14 + d.z * 0.4).toFixed(1)}px,0) scale(${(1 + d.z / 260).toFixed(3)})`; b.style.opacity = Math.max(0, 0.75 - d.z / 160); }); }
  aqui(e) { const r = this.cuna.getBoundingClientRect(); return [e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2]; }
  coge(e) { if (this.libre || e.button) return; const [x, y] = this.aqui(e); try { this.e.setPointerCapture(e.pointerId); } catch { /* el puntero ya se ha ido */ } this.e.classList.add('cogido'); this.dedo = { id: e.pointerId, x, y, y0: y, v: [[e.timeStamp, x, y]] }; this.arranca(); }
  arrastra(e) { const d = this.dedo; if (!d || d.id !== e.pointerId) return; [d.x, d.y] = this.aqui(e); d.v.push([e.timeStamp, d.x, d.y]); while (d.v.length > 2 && e.timeStamp - d.v[0][0] > 100) d.v.shift(); }
  suelta(e) {
    const d = this.dedo; if (!d || d.id !== e.pointerId) return; this.arrastra(e); this.dedo = null; const a = d.v[0], dt = Math.max(16, e.timeStamp - a[0]), vx = (d.x - a[1]) / dt, vy = (d.y - a[2]) / dt, sube = d.y0 - d.y;
    if ((vy < -0.45 && sube > 28) || (sube > this.H * 0.55 && vy < 0.2)) return this.lanza(Math.min(1, Math.max(0.15, -vy / 3)), Math.max(-1, Math.min(1, vx / 1.6))); this.pista.lastChild.textContent = 'Un poco más fuerte, hacia la pantalla';
  }
  agita(f) { if (this.libre) return; for (const d of this.D) { d.v[0] += (Math.random() - 0.5) * 2600 * f; d.v[1] += (Math.random() - 0.5) * 1500 * f; } this.arranca(); }
  lanza(f = 0.5, lado = 0) { if (this.libre) return; this.libre = true; this.dedo = null; this.e.classList.add('lanzado'); for (const d of this.D) { d.v[1] = Math.min(d.v[1], -1700); d.v[0] = Math.max(-900, Math.min(900, d.v[0] + lado * 300)); } if (!this.quieto) this.arranca(); this.alSoltar(f, lado); }
  arranca() { if (this.cuadro) return; let antes = performance.now(); const paso = (t) => { const dt = Math.min(0.04, Math.max(0, t - antes) / 1000); antes = t; const n = Math.max(1, Math.round(dt * 240)); let vivo = false; for (let i = 0; i < n; i++) vivo = this.mueve(dt / n) || vivo; this.pinta(); this.cuadro = this.dedo || vivo || !dt ? requestAnimationFrame(paso) : 0; }; this.cuadro = requestAnimationFrame(paso); }
  mueve(s) {
    const f = this.dedo, D = this.D, M = this.m, X = this.W / 2 - M * 1.1, Y = this.H / 2 - M * 0.8; let vivo = false; if (this.libre && D.every((d) => d.p[1] < -this.H * 3)) return false;
    D.forEach((d, k) => {
      const dx = f ? f.x + this.hueco(k) * 0.92 - d.p[0] : 0, dy = f ? f.y - d.p[1] : 0; if (f) { d.v[0] += (dx * 260 - d.v[0] * 15) * s; d.v[1] += (dy * 260 - d.v[1] * 15) * s; } else if (!this.libre) { const r = Math.exp(-2.4 * s); d.v[0] *= r; d.v[1] *= r; }
      d.p[0] += d.v[0] * s; d.p[1] += d.v[1] * s; d.z += ((f || this.libre ? M * 0.49 : 0) - d.z) * Math.min(1, 14 * s); const vel = Math.hypot(d.v[0], d.v[1]), g = f ? 6 : 13; if (vel > 60) { d.w[0] += (-d.v[1] / M - d.w[0]) * g * s; d.w[1] += (d.v[0] / M - d.w[1]) * g * s; }
      // Cuanto más despacio va, más busca apoyarse en una cara
      const [c, m] = NORMAL[arriba(d.q)[0]], n = ejes(d.q)[c].map((x) => x * m), t = cruz(n, [0, 0, 1]), a = 230 / (1 + (vel / 260) ** 2), roce = Math.exp(-(vel < 260 ? 11 : 2) * s); for (let i = 0; i < 3; i++) d.w[i] = (d.w[i] + t[i] * a * s) * roce; d.q = gira(d.q, d.w, s);
      for (const [i, q, lim] of [[0, 1, X], [0, -1, X], [1, 1, Y], ...(this.libre || f ? [] : [[1, -1, Y]])]) if (q * d.p[i] > lim) { d.p[i] = q * lim; const v = q * d.v[i]; if (v > 0) { this.golpe(v); d.v[i] *= -0.55; d.w[2] += (q * d.v[1 - i]) / M * 0.35 * (i ? -1 : 1); } }
      if (vel > 4 || Math.hypot(...d.w) > 0.08 || d.z > 0.5 || 1 - n[2] > 0.0004) vivo = true;
    });
    const L = this.d * 1.13; for (let i = 0; i < D.length; i++) for (let j = i + 1; j < D.length; j++) { const a = D[i], b = D[j], x = b.p[0] - a.p[0], y = b.p[1] - a.p[1], l = Math.hypot(x, y) || 1; if (l >= L) continue; const n = [x / l, y / l], e = (L - l) / 2, vr = (b.v[0] - a.v[0]) * n[0] + (b.v[1] - a.v[1]) * n[1], vt = (b.v[1] - a.v[1]) * n[0] - (b.v[0] - a.v[0]) * n[1]; for (let k = 0; k < 2; k++) { a.p[k] -= n[k] * e; b.p[k] += n[k] * e; if (vr < 0) { a.v[k] += n[k] * vr * 0.8; b.v[k] -= n[k] * vr * 0.8; } } if (vr < -40) { this.golpe(-vr); for (const d of [a, b]) d.w[2] += (vt / M) * 0.3; a.w[1] += vr / M; b.w[1] -= vr / M; } }
    return vivo;
  }
  golpe(v) { const t = performance.now(); if (v < 420 || t - (this.ultimo || 0) < 70) return; this.ultimo = t; this.alGolpe?.(Math.min(1, v / 2400)); }
  quita() { cancelAnimationFrame(this.cuadro); this.cuadro = 0; this.dedo = null; this.e.remove(); }
}
const flecha = () => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); s.setAttribute('viewBox', '0 0 24 28'); s.setAttribute('aria-hidden', 'true'); s.setAttribute('class', 'flecha3'); p.setAttribute('d', 'M5 13l7-7 7 7M5 22l7-7 7 7'); s.append(p); return s; };

// Caen en la pantalla común. Resuelve cuando se paran; se quitan con quita()
export class Rueda {
  constructor(raiz, D) { this.L = monta(TIPOS(D.length)); this.D = D; this.e = h('div.rueda3', { 'aria-hidden': 'true' }, h('div.mesa3', {}, this.L.map((d) => d.sombra), this.L.map((d) => d.e))); raiz.append(this.e); }
  cae({ f = 0.5, lado = 0, quieto = false, golpe = () => {} } = {}) {
    const T = tirada(this.D, f, lado), fin = T.fr.length - 1, U = parseFloat(getComputedStyle(this.e).getPropertyValue('font-size')) * 0.5, G = [...T.golpes]; if (quieto) { this.pon(T.fr, fin, U); return new Promise((ok) => setTimeout(ok, 300)); }
    return new Promise((ok) => { const t0 = performance.now(); let hecho = false; const acaba = () => { if (hecho) return; hecho = true; clearTimeout(seguro); this.pon(T.fr, fin, U); ok(); }, seguro = setTimeout(acaba, T.seg * 1000 + 900), paso = (t) => { if (hecho) return; const x = Math.max(0, Math.min(fin, (t - t0) * 0.06)); while (G.length && x / 60 >= G[0]) { G.shift(); golpe(); } this.pon(T.fr, x, U); if (x < fin) requestAnimationFrame(paso); else acaba(); }; requestAnimationFrame(paso); });
  }
  pon(fr, x, U) {
    const i = Math.floor(x), f = x - i, A = fr[i], B = fr[Math.min(fr.length - 1, i + 1)]; this.L.forEach(({ e, sombra: o }, k) => {
      const a = A[k], b = B[k], s = a[3] * b[3] + a[4] * b[4] + a[5] * b[5] + a[6] * b[6] < 0 ? -1 : 1, m = a.map((n, j) => n + ((j > 2 ? s : 1) * b[j] - n) * f), l = Math.hypot(...m.slice(3)), z = Math.max(0, m[2] - 1);
      e.style.transform = matriz(m.slice(3).map((n) => n / l), m[0] * U, m[1] * U, m[2] * U); o.style.transform = `translate3d(${((m[0] + 0.18 + z * 0.3) * U).toFixed(1)}px,${((m[1] + 0.2 + z * 0.25) * U).toFixed(1)}px,0) scale(${(1 + z * 0.08).toFixed(3)})`; o.style.opacity = Math.max(0.15, 0.8 - z * 0.13);
    });
  }
  quita(ms = 400) { this.e.classList.add('sale'); setTimeout(() => this.e.remove(), ms); }
}
