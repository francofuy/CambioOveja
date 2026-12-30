// La casa del inicio: una sala con la mesa puesta, la isla de verdad encima y una persona que prepara la partida.
// Lo que se elige en el menú se pone o se quita de la mesa con sus manos; al empezar, la cámara sube, se acerca al tablero
// y el mar de la bandeja crece hasta borrar la sala. Los modelos salen de herramientas/blender/casa.py. 1 unidad = 6 cm
import { M3, M4, nor, cruz, esc } from './gl.js';
import { EQUIPOS } from './paletas.js';
import { LIBRE, mezcla, suave, copia } from './islas.js';

const MESA = -0.62, RADIO = 5.93, CASA = 5, FUERA = 4;             // altura de la mesa, radio del mar en la bandeja y modos de dibujo (ver sombreadores.js)
const v3 = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], resta = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], largo = (a) => Math.hypot(a[0], a[1], a[2]), mix3 = (a, b, k) => a.map((x, i) => mezcla(x, b[i], k));
const gira = (R, v) => [R[0] * v[0] + R[3] * v[1] + R[6] * v[2], R[1] * v[0] + R[4] * v[1] + R[7] * v[2], R[2] * v[0] + R[5] * v[1] + R[8] * v[2]];
const base = (X, Z) => { const x = nor(X), y = nor(cruz(Z, x)), z = cruz(x, y); return new Float32Array([...x, ...y, ...z]); };   // eje x hacia X y eje z lo más cerca posible de Z
const lim = (x, a, b) => Math.max(a, Math.min(b, x)), afloja = (dt, v) => 1 - Math.exp(-dt * v), sale = (k) => 1 - (1 - k) ** 3;

// Luz de la sala con cada paleta: sol que entra por la ventana, ambiente, lámpara, claridad de la ventana y rebote de la mesa
const LUZ = {
  brasa: { sol: [-11, 24, 10.5], k: 0.95, amb: [0.185, 0.122, 0.092], lampara: [8.6, 5.0, 2.3], ventana: [2.0, 1.25, 0.80], rebote: [0.75, 0.40, 0.20], niebla: 0.0048 },
  mediodia: { sol: [-11, 24, 15], k: 1.05, amb: [0.86, 0.84, 0.78], lampara: [2.0, 1.5, 1.0], ventana: [6.4, 6.8, 7.0], rebote: [0.95, 0.88, 0.76], niebla: 0.0022 },
  faro: { sol: [-11, 24, 13], k: 0.85, amb: [0.030, 0.036, 0.050], lampara: [5.6, 3.1, 1.25], ventana: [0.22, 0.36, 0.52], rebote: [0.40, 0.21, 0.09], niebla: 0.0055 },
  bruma: { sol: [-11, 24, 12], k: 0.80, amb: [0.52, 0.51, 0.46], lampara: [5.6, 3.9, 2.3], ventana: [4.0, 4.3, 4.2], rebote: [0.62, 0.50, 0.36], niebla: 0.0040 },
  caramelo: { sol: [-11, 24, 12.5], k: 1.0, amb: [0.94, 0.70, 0.80], lampara: [6.4, 4.3, 3.8], ventana: [5.4, 4.1, 4.9], rebote: [1.0, 0.70, 0.76], niebla: 0.0030 },
};
const FOCO = [[0.4, 4.4, 14.9, 9.5], [-11.1, 22.6, 6.4, 13], [0, 0.6, 0.3, 6]];
const HITOS = [[-19, 24, -4], [-3, 24, -4], [-19, 24, 17], [-3, 24, 17], [-15, -11, MESA], [15, -11, MESA], [-14, 9, MESA], [14, 9, MESA], [-4, 13, 11], [4, 13, 11], [0, 9, 12]];
// La persona: cadera, inclinación en reposo y sitio de las manos cuando no hacen nada
const CADERA = [0, 13.3, -5.4], INCLINA = 0.17, REPOSO = [[-4.7, 8.1, MESA + 0.62], [4.7, 8.1, MESA + 0.62]], PINZA = [2.25, 0.10, -1.12];
// De dónde salen las cosas: una cesta a la izquierda de la imagen y la caja del juego, abierta, a la derecha
const CESTA = [[-10.7, 6.2], [10.7, 6.3]], CESTO = [-11.9, 6.3, 0.3, 0.95], CAJON = [12.6, 5.6, -0.36, 0.84];

// Malla con esqueleto: un brazo entero (manga, muñeca y mano) que se dobla en la CPU y se sube en cada fotograma
class Brazo {
  constructor(E, m, bin, lado, K) {
    const gl = E.gl, n = m.v[1], d = new DataView(bin, m.v[0], n * 12); this.E = E; this.n = 1; this.m = { ...m, c: [0, 0, 0], s: 40 }; this.lado = lado; this.sombra = this.espejo = true; this.num = n; this.K = K; this.giro = null;
    this.p = new Float32Array(n * 3); this.q = new Float32Array(n * 3); this.w = new Float32Array(n * 2); this.b = new ArrayBuffer(n * 12); this.i16 = new Int16Array(this.b); this.i8 = new Int8Array(this.b); const u8 = new Uint8Array(this.b), rep = new Int16Array(n * 4), [L1, L2] = K;
    for (let i = 0; i < n; i++) {
      const o = i * 12; for (let k = 0; k < 3; k++) { const y = k === 1 ? lado : 1; this.p[i * 3 + k] = (d.getInt16(o + k * 2, true) / 32767 * m.s + m.c[k]) * y; this.q[i * 3 + k] = d.getInt8(o + 8 + k) / 127 * y; rep[i * 4 + k] = this.p[i * 3 + k] / 40 * 32767; } rep[i * 4 + 3] = 32767;
      u8[o + 6] = d.getUint8(o + 6); u8[o + 7] = d.getUint8(o + 7); u8[o + 11] = d.getUint8(o + 11); const x = this.p[i * 3]; this.w[i * 2] = suave(lim((x - L1 + 1.0) / 2.0, 0, 1)); this.w[i * 2 + 1] = suave(lim((x - L1 - L2 + 0.55) / 0.75, 0, 1));
    }
    this.vao = gl.createVertexArray(); this.bv = gl.createBuffer(); this.br = gl.createBuffer(); this.bi = gl.createBuffer(); gl.bindVertexArray(this.vao); gl.bindBuffer(gl.ARRAY_BUFFER, this.bv); gl.bufferData(gl.ARRAY_BUFFER, this.b, gl.DYNAMIC_DRAW);
    [[0, 3, gl.SHORT, true, 0], [2, 2, gl.UNSIGNED_BYTE, false, 6], [1, 3, gl.BYTE, true, 8], [6, 1, gl.UNSIGNED_BYTE, true, 11]].forEach(([l, c, t, z, k]) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, c, t, z, 12, k); }); gl.bindBuffer(gl.ARRAY_BUFFER, this.br); gl.bufferData(gl.ARRAY_BUFFER, rep, gl.STATIC_DRAW); gl.enableVertexAttribArray(7); gl.vertexAttribPointer(7, 4, gl.SHORT, true, 8, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, E.casaGL.i); gl.bindBuffer(gl.ARRAY_BUFFER, this.bi); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(copia(0, 0, 0, 1, 0, LIBRE, CASA, 0.31)), gl.STATIC_DRAW); for (let k = 0; k < 3; k++) { gl.enableVertexAttribArray(3 + k); gl.vertexAttribPointer(3 + k, 4, gl.FLOAT, false, 48, k * 16); gl.vertexAttribDivisor(3 + k, 1); } gl.bindVertexArray(null);
  }
  // hombro, mano (muñeca), dirección de los dedos y dorso de la mano, en el mundo
  dobla(S, H, dedos, dorso) {
    const [L1, L2] = this.K; let d = resta(H, S), L = largo(d); const tope = L1 + L2 - 0.06; if (L > tope) { d = d.map((x) => x * tope / L); H = v3(S, d); L = tope; } const u = nor(d), polo = [this.lado * 0.85, 0.40, -0.75], q = v3(polo, u, -esc(polo, u)), p = nor(q), ca = lim((L1 * L1 + L * L - L2 * L2) / (2 * L1 * L), -1, 1), sa = Math.sqrt(1 - ca * ca), C = v3(v3(S, u, ca * L1), p, sa * L1);
    const M = base(dedos, dorso), zF = [M[6], M[7], M[8]], F = base(resta(H, C), zF), A = base(resta(C, S), [F[6], F[7], F[8]]), T = [[A, S, 0], [F, C, L1], [M, H, L1 + L2]].map(([R, o, x]) => [...R, o[0] - R[0] * x, o[1] - R[1] * x, o[2] - R[2] * x]), P = this.p, N = this.q, W = this.w, I = this.i16, B = this.i8, e = 32767 / 40;
    for (let i = 0; i < this.num; i++) {
      const j = i * 3, x = P[j], y = P[j + 1], z = P[j + 2], a = N[j], b = N[j + 1], c = N[j + 2], w1 = W[i * 2], w2 = W[i * 2 + 1], w0 = 1 - w1, k1 = w1 * (1 - w2), k2 = w1 * w2; let X = 0, Y = 0, Z = 0, U = 0, V = 0, O = 0;
      for (let t = 0; t < 3; t++) { const k = t === 0 ? w0 : t === 1 ? k1 : k2; if (k < 0.001) continue; const m = T[t]; X += k * (m[0] * x + m[3] * y + m[6] * z + m[9]); Y += k * (m[1] * x + m[4] * y + m[7] * z + m[10]); Z += k * (m[2] * x + m[5] * y + m[8] * z + m[11]); U += k * (m[0] * a + m[3] * b + m[6] * c); V += k * (m[1] * a + m[4] * b + m[7] * c); O += k * (m[2] * a + m[5] * b + m[8] * c); }
      I[i * 6] = X * e; I[i * 6 + 1] = Y * e; I[i * 6 + 2] = Z * e; const l = 127 / (Math.hypot(U, V, O) || 1); B[i * 12 + 8] = U * l; B[i * 12 + 9] = V * l; B[i * 12 + 10] = O * l;
    }
    this.sucio = true; this.mano = { H, M }; return this.mano;
  }
  borra() { const gl = this.E.gl; gl.deleteVertexArray(this.vao); [this.bv, this.br, this.bi].forEach((b) => gl.deleteBuffer(b)); }
  dibuja(P) { const gl = this.E.gl, m = this.m; if (this.sucio) { gl.bindBuffer(gl.ARRAY_BUFFER, this.bv); gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.b); this.sucio = false; } gl.uniform4f(P.u.uCaja, 0, 0, 0, 40); gl.uniformMatrix3fv(P.u.uGiro, false, ID); gl.bindVertexArray(this.vao); gl.drawElementsInstanced(gl.TRIANGLES, m.i[1], m.i[2] === 4 ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT, m.i[0], 1); this.E.cuenta += m.i[1] / 3; }
}
const ID = M3.id();

// Lo que puede haber en la mesa. p: sitio; g: giro; s: tamaño; a: altura del agarre; lado: mano que lo lleva (0, la de la izquierda de la imagen; 1, la otra); pie: huella [medio ancho, medio fondo]
export const COSAS = {
  mis: { m: 'cosa_fichas', p: [1.5, -8.75], g: 0.04, a: 0.55, lado: 1, equipo: true, pie: [3.0, 1.7] },
  rival1: { m: 'cosa_fichas', p: [-9.6, -1.7], g: 1.50, a: 0.55, lado: 0, equipo: true, pie: [3.0, 1.7] },
  rival2: { m: 'cosa_fichas', p: [9.6, -1.6], g: -1.52, a: 0.55, lado: 1, equipo: true, pie: [3.0, 1.7] },
  rival3: { m: 'cosa_fichas', p: [-8.6, -7.6], g: 0.72, a: 0.55, lado: 0, equipo: true, pie: [3.0, 1.7] },
  tetera: { m: 'cosa_tetera', p: [-9.5, 2.9], g: 2.5, a: 2.75, lado: 0, pie: [1.7, 1.6] }, galletas: { m: 'cosa_galletas', p: [-7.7, 6.0], g: 0.3, a: 0.5, lado: 0, pie: [1.9, 1.9] },
  taza: { m: 'cosa_taza', p: [8.7, 2.9], g: -0.7, a: 1.45, lado: 1, pie: [1.05, 1.05] }, arena: { m: 'cosa_arena', p: [-8.7, 3.2], g: 0.5, s: 1.1, a: 2.8, lado: 0, pie: [1.05, 1.05] },
  vela: { m: 'cosa_vela', p: [7.5, 5.7], g: 0.9, a: 1.3, lado: 1, pie: [1.35, 1.35], llama: 2.45 },
  // un juguete por cada ampliación
  barco: { m: 'cosa_barco', p: [5.75, -9.5], g: 1.0, a: 2.7, lado: 1, pie: [1.3, 0.75] }, torre: { m: 'cosa_torre', p: [-5.0, -9.1], g: -0.12, a: 3.2, lado: 0, pie: [1.6, 1.0] },
  carro: { m: 'cosa_carro', p: [-2.75, -9.4], g: 1.05, a: 1.6, lado: 0, pie: [1.2, 0.95] }, catalejo: { m: 'cosa_catalejo', p: [6.5, -9.75], g: 0.22, a: 0.7, lado: 1, pie: [1.9, 1.1] },
  mapa: { m: 'cosa_mapa', p: [13.4, -1.7], g: 1.3, a: 0.4, lado: 1, pie: [2.6, 1.8] }, mazo: { m: 'cosa_mazo', p: [8.6, -6.7], g: -0.3, a: 0.9, lado: 1, pie: [2.6, 1.5] },
};

export class Casa {
  constructor(E) {
    this.E = E; const J = E.casaInfo; this.K = J.brazo; this.hombro = J.hombro; this.cuello = J.cuello; this.lotes = []; this.t = 0; this.peso = 1; this.radio = RADIO; this.viaje = null; this.borra = 0; this.sinSombra = false; const L = (m, o) => { const l = E.nuevoLote(m, 1, o); this.lotes.push(l); return l; }, fijo = (m, modo = CASA, o = {}) => { const l = L(m, o); l.mete(copia(0, 0, 0, 1, 0, LIBRE, modo, 0.13)); return l; };
    fijo('casa_sala', CASA, { espejo: false }); this.techo = fijo('casa_techo', CASA, { espejo: false, sombra: false }); fijo('casa_mesa', CASA, { espejo: false }); fijo('casa_bandeja', CASA, { espejo: false }); fijo('casa_estante', CASA, { espejo: false, sombra: false }); fijo('casa_ciudad', FUERA, { sombra: false, espejo: false });
    (this.lampara = L('casa_lampara')).mete(copia(0.4, 4.4, 14.2, 1, 0.4, LIBRE, CASA, 0.2)); L('casa_silla').mete(copia(0, 15.9, -0.2, 1, 0, LIBRE, CASA, 0.6)); L('casa_oveja', { espejo: false }).mete(copia(12.2, 21.9, 11.4, 1, -0.9, LIBRE, CASA, 0.4)); { const c = L('casa_cesta', { espejo: false }); c.mete(copia(CESTO[0], CESTO[1], MESA, CESTO[3], CESTO[2], LIBRE, CASA, 0.7)); } L('cosa_caja', { espejo: false }).mete(copia(CAJON[0], CAJON[1], MESA, CAJON[3], CAJON[2], LIBRE, CASA, 0.2));
    this.torso = L('casa_torso'); this.torso.mete(copia(...CADERA, 1, 0, LIBRE, CASA, 0.5)); this.cabeza = L('casa_cabeza'); this.cabeza.mete(copia(0, 0, 0, 1.08, 0, LIBRE, CASA, 0.8)); this.brazos = [-1, 1].map((s) => new Brazo(E, E.mod.casa_brazo, E.casaBin, s === -1 ? 1 : -1, this.K)); this.brazos.forEach((b, i) => { b.lado = i ? 1 : -1; this.lotes.push(b); });
    this.inc = INCLINA; this.lad = 0; this.mira = [0, 0, 0]; this.miraA = [0, -1, 0]; this.sig = 2; this.manos = [0, 1].map((i) => ({ i, p: [...REPOSO[i]], meta: [...REPOSO[i]], baja: 0.12, tarea: null, lleva: null, t: 0 }));
    this.cosas = {}; for (const k in COSAS) { const c = COSAS[k]; if (!E.mod[c.m]) continue; const l = L(c.m); this.cosas[k] = { ...c, k, l, en: false, quiere: false, x: 0, y: 0, z: 0, g: c.g, e: 0, c: [0.6, 0.6, 0.6], de: null }; }
    this.cam = { yaw: -0.10, pitch: 0.40, d: 44, x: 0, y: 1.2, z: 2.6, fov: 0.56 }; this.pose(0); this.ponCosas();
  }

  // ---------- lo que hay en la mesa ----------
  // Pone la mesa de golpe (al entrar) o pide a la persona que la vaya cambiando
  mesa(Q, ya = false) {   // Q: { cosa: verdadero o { equipo } }
    for (const k in this.cosas) { const c = this.cosas[k], q = Q[k]; c.quiere = !!q; if (q?.equipo) { const n = EQUIPOS[q.equipo].lin; if (!c.eq) c.c = [...n]; else if (c.eq !== q.equipo) this.tine(c, n, ya || !c.en); c.eq = q.equipo; } if (ya) { c.en = c.quiere; c.de = null; this.asienta(c); } } this.ponCosas(); this.E.luces();
  }
  tine(c, n, ya) { if (ya) { c.c = [...n]; return; } const a = [...c.c]; this.E.anima(0.5, (k) => { c.c = mix3(a, n, suave(lim(k * 2 - 0.5, 0, 1))); c.salta = Math.sin(k * Math.PI) * 0.9; if (k >= 1) c.salta = 0; }, 0, 'tine' + c.k); this.atiende([c.p[0], c.p[1], 0], 1.1); }
  asienta(c) { [c.x, c.y] = c.p; c.z = MESA; c.g = COSAS[c.k].g; c.e = c.en ? 1 : 0; }
  ponCosas() { for (const k in this.cosas) { const c = this.cosas[k], l = c.l; l.vacia(); if (c.e > 0.01) l.mete(copia(c.x, c.y, c.z + (c.salta || 0), (c.s || 1) * c.e, c.g, LIBRE, CASA, 0.4, c.c)); } }
  huellas(luz, pie) {   // sombra de contacto y luz de las velas sobre la mesa
    for (const k in this.cosas) { const c = this.cosas[k]; if (c.e < 0.9 || c.de || !c.pie) continue; pie(c.x, c.y, c.pie[0] * 1.12, c.pie[1] * 1.12, c.g, 0.62); if (c.llama) luz(c.x, c.y, 4.6, 0.55); }
    pie(CESTO[0], CESTO[1], 2.6, 2.6, 0, 0.7); pie(CAJON[0], CAJON[1], 3.3, 2.5, -0.42, 0.7); this.manos.forEach((m) => { if (m.p[2] < MESA + 1.4) pie(m.p[0] * 0.93, m.p[1] - 1.1, 1.0, 1.5, 0, 0.35); });
  }
  get ocupada() { return Object.values(this.cosas).some((c) => c.quiere !== c.en || c.de); }

  // ---------- las manos ----------
  tareas() {
    for (const m of this.manos) {
      if (m.tarea) continue; const c = Object.values(this.cosas).find((q) => q.lado === m.i && !q.de && q.quiere !== q.en && !(q.quiere && Object.values(this.cosas).some((o) => o !== q && o.en && !o.quiere && Math.hypot(o.p[0] - q.p[0], o.p[1] - q.p[1]) < 2.6))); if (!c) { if (m.trabaja) { m.trabaja = false; m.meta = [...REPOSO[m.i]]; m.baja = 0.12; } continue; }
      m.trabaja = true; m.tarea = { c, pone: c.quiere, f: -1, t: 0, s: 0 }; c.de = m; this.fase(m);
    }
  }
  // Punto más cercano al sitio al que llega la mano; lo que falte, el objeto lo resbala
  alcance(p, i) { const s = [(i ? 1 : -1) * 3.0, 9.0], dx = p[0] - s[0], dy = p[1] - s[1], L = Math.hypot(dx, dy), t = Math.min(1, 11.2 / L); return [s[0] + dx * t, s[1] + dy * t]; }
  agarre(m, x, y, z) { const D = this.dedos(m, x, y), R = base(D.X, D.Z), q = gira(R, [PINZA[0], PINZA[1] * (m.i ? -1 : 1), PINZA[2]]); return [x - q[0], y - q[1], z - q[2]]; }
  dedos(m, x, y) { const s = [(m.i ? 1 : -1) * 2.9, 11.2], a = nor([x - s[0], y - s[1], 0]), b = m.baja; return { X: [a[0] * Math.cos(b), a[1] * Math.cos(b), -Math.sin(b)], Z: [a[0] * Math.sin(b), a[1] * Math.sin(b), Math.cos(b)] }; }
  fase(m) {
    const T = m.tarea, c = T.c, S = CESTA[m.i], q = this.alcance(c.p, m.i), a = c.a * (c.s || 1), prisa = this.pendientes > 3 ? 0.72 : 1; T.f++; T.t = 0; T.de = [...m.p]; const ir = (x, y, z, s, alto = 0) => { T.a = this.agarre(m, x, y, z); T.s = s * prisa * 1.15; T.alto = alto; T.xy = [x, y]; };
    if (T.pone) {
      if (T.f === 0) { m.baja = 0.55; ir(S[0], S[1], MESA + 1.3, 0.42, 1.6); } else if (T.f === 1) { m.lleva = c; c.e = 0.72; c.g = c.lado ? -0.42 : 0.3; ir(q[0], q[1], MESA + a, 0.62, 2.6); this.E.alCoger?.(); } else if (T.f === 2) { m.lleva = null; c.en = true; this.suelta(c, q); T.a = [...m.p]; T.a[2] += 1.0; T.s = 0.16; T.alto = 0; } else { m.tarea = null; }
    } else if (T.f === 0) { m.baja = 0.5; ir(q[0], q[1], MESA + a, 0.48, 1.9); c.vuelve = [c.x, c.y]; } else if (T.f === 1) { m.lleva = c; ir(S[0], S[1], MESA + 1.6, 0.56, 2.4); this.E.alCoger?.(); } else if (T.f === 2) { m.lleva = null; c.en = false; c.e = 0; c.de = null; this.E.alSoltar?.(); this.E.luces(); T.a = [...m.p]; T.a[2] += 0.8; T.s = 0.12; T.alto = 0; } else m.tarea = null;
  }
  suelta(c, q) { const d = Math.hypot(c.p[0] - q[0], c.p[1] - q[1]), x = q[0], y = q[1], g = c.g, G = COSAS[c.k].g; this.E.alSoltar?.(); if (d < 0.05) { c.de = null; this.asienta(c); this.E.luces(); return; } this.E.anima(0.30 + d * 0.05, (k) => { const e = sale(k); c.x = mezcla(x, c.p[0], e); c.y = mezcla(y, c.p[1], e); c.g = mezcla(g, G, e); if (k >= 1) { c.de = null; this.asienta(c); this.E.luces(); } }, 0, 'resbala' + c.k); }
  atiende(p, s = 1.5) { this.miraA = p; this.sig = s; }

  avanza(dt) {
    this.t += dt; if (this.viaje) this.sigueViaje(dt); else if (this.camM) { const k = this.E.calmado ? 1 : afloja(dt, 3.2); for (const q in this.camM) this.cam[q] += (this.camM[q] - this.cam[q]) * k; } this.pendientes = Object.values(this.cosas).filter((c) => c.quiere !== c.en).length; if (!this.viaje) this.tareas();
    for (const m of this.manos) {
      const T = m.tarea; if (T) {
        T.t += dt; const k = Math.min(1, T.t / T.s), e = suave(k); if (T.c.vuelve && T.f === 0 && !T.pone) { const c = T.c, q = this.alcance(c.p, m.i); if (Math.hypot(c.p[0] - q[0], c.p[1] - q[1]) > 0.05) { c.x = mezcla(c.vuelve[0], q[0], e); c.y = mezcla(c.vuelve[1], q[1], e); } }
        m.p = [mezcla(T.de[0], T.a[0], e), mezcla(T.de[1], T.a[1], e), mezcla(T.de[2], T.a[2], e) + T.alto * 4 * k * (1 - k) * 0.5]; if (T.xy) this.atiende([m.p[0], m.p[1] - 2.2, m.p[2] - 1], 0.6); if (k >= 1) this.fase(m);
      } else { const k = afloja(dt, 6); m.p = m.p.map((x, i) => x + (m.meta[i] - x) * k); }
    }
    this.pose(dt); if (!this.E.calmado || this.pendientes || this.viaje) this.ponCosas();
  }
  // Coloca torso, cabeza y brazos según dónde estén las manos
  pose(dt) {
    const E = this.E, t = this.t, c = E.calmado ? 0 : 1; let f = 0, l = 0; this.manos.forEach((m, i) => { const s = [(i ? 1 : -1) * 2.95, 10.9, 3.6], d = Math.hypot(m.p[0] - s[0], m.p[1] - s[1], m.p[2] - s[2]); f = Math.max(f, d - 8.0); if (m.tarea) l += lim(m.p[0] / 12, -1, 1) * 0.10; });
    const k = dt ? afloja(dt, 7) : 1; this.inc += (lim(INCLINA + Math.max(0, f) * 0.088, 0.1, 0.50) - this.inc) * k; this.lad += (l - this.lad) * k; const res = c * Math.sin(t * 1.5) * 0.008, Rt = M3.mul(M3.eje([0, 1, 0], this.lad), M3.eje([1, 0, 0], this.inc + res)); this.torso.giro = Rt; const at = (p) => v3(CADERA, gira(Rt, p)), N = at(this.cuello);
    // cabeza: hacia lo que mira, sin torcer el cuello más de la cuenta
    if ((this.sig -= dt) < 0 && !this.viaje) { this.sig = 2.4 + Math.random() * 3; this.miraA = Math.random() < 0.24 ? [Math.random() * 6 - 3, -22, 14] : [Math.random() * 8 - 4, Math.random() * 7 - 5, 0]; } const km = dt ? afloja(dt, 4.5) : 1; this.mira = this.mira.map((x, i) => x + (this.miraA[i] - x) * km);
    const o = v3(N, [0, 0, 2.7]), d = resta(this.mira, o), gy = lim(Math.atan2(d[0], -d[1]), -0.62, 0.62), gp = lim(Math.atan2(-d[2], Math.hypot(d[0], d[1])) * 0.62, -0.10, 0.40), Rc = M3.mul(M3.mul(M3.eje([0, 0, 1], gy), M3.eje([1, 0, 0], gp)), M3.eje([0, 1, 0], this.lad * 0.5 + c * 0.02 * Math.sin(t * 0.7))); this.cabeza.giro = Rc; const C = this.cabeza; C.cambia(0, 0, N[0]); C.cambia(0, 1, N[1]); C.cambia(0, 2, N[2]);
    this.manos.forEach((m, i) => { const S = at([this.hombro[0] * (i ? 1 : -1), this.hombro[1], this.hombro[2]]), D = this.dedos(m, m.p[0] + (m.tarea ? 0 : (i ? -1 : 1) * 1.5), m.p[1] - 1.5), M = this.brazos[i].dobla(S, m.p, D.X, D.Z), q = v3(M.H, gira(M.M, [PINZA[0], PINZA[1] * (i ? -1 : 1), PINZA[2]])), L = m.lleva; if (L) { L.e += (1 - L.e) * (dt ? afloja(dt, 9) : 1); L.x = q[0]; L.y = q[1]; L.z = q[2] - L.a * (L.s || 1) * L.e; const T = m.tarea, G = COSAS[L.k].g, g0 = L.lado ? -0.42 : 0.3, e = T ? suave(Math.min(1, T.t / T.s)) : 1; L.g = T?.pone ? mezcla(g0, G, e) : mezcla(G, g0, e); } });
  }

  // ---------- cámara y viaje hasta la partida ----------
  // Encaja la bandeja y a la persona en la zona libre de la pantalla
  encuadra(Z, ya) {
    const E = this.E, W = E.canvas.clientWidth || 1, H = E.canvas.clientHeight || 1, C = this.camM = { ...this.cam }, an = Z[2] * W / (Z[3] * H); C.pitch = an < 0.9 ? 0.52 : an > 1.5 ? 0.34 : 0.42; C.yaw = an < 0.9 ? 0.05 : 0.15; const lado = an < 0.75 ? 10.4 : 11.2, P = [[-lado, -4, MESA], [lado, -4, MESA], [-7, -9.6, MESA], [7, -9.6, MESA], [0, 9.5, 11.4], [-4.6, 11, 5], [4.6, 11, 5]]; if (an > 1.2) P.push([-lado, 5, 6], [lado, 5, 6]);
    let lo = 14, hi = 110; const ok = (d) => { const M = E.vista(d, C.yaw, C.pitch, C.x, C.y, Z, C).VP; return P.every((p) => { const v = M4.por(M, p); return Math.abs(v[0] / v[3] - Z[0]) <= Z[2] && Math.abs(v[1] / v[3] - Z[1]) <= Z[3]; }); }; for (let i = 0; i < 18; i++) { const d = (lo + hi) / 2; if (ok(d)) hi = d; else lo = d; } C.d = hi; this.camM = C; this.techo.oculto = C.z + hi * Math.sin(C.pitch) > 26;   // en pantallas altas la cámara queda por encima del techo
    if (ya) { this.cam = { ...C }; this.vista0 = true; }
  }
  get foco() { const o = this.E.ojo, C = this.cam; return o ? Math.hypot(o[0], o[1] - 2, o[2] - 1) : C.d; }   // lo nítido: la mesa y las manos
  vista() { const C = this.cam, E = this.E, b = E.calmado || this.viaje ? 0 : 1; return E.vista(C.d, C.yaw + b * 0.035 * Math.sin(this.t * 0.16), C.pitch + b * 0.012 * Math.sin(this.t * 0.21), C.x, C.y, E.zona, C); }
  // Sube, se asoma al tablero desde arriba y baja a la cámara de juego. alCambiar: la sala ya no se ve; alLlegar: empieza la partida
  viaja(alCambiar, alLlegar) {
    const E = this.E; for (const m of this.manos) { m.tarea = null; if (m.lleva) { m.lleva.de = null; m.lleva = null; } m.meta = [(m.i ? 1 : -1) * 8.6, 9.4, MESA + 0.7]; m.baja = 0.1; } for (const k in this.cosas) { const c = this.cosas[k]; c.de = null; if (c.en !== c.quiere) { c.en = c.quiere; this.asienta(c); } } this.miraA = [0, 0, 0]; this.sig = 99;
    this.viaje = { t: 0, a: { ...this.cam }, alCambiar, alLlegar, paso: 0, seg: E.calmado ? 0.05 : 4 }; this.techo.vacia();
  }
  sigueViaje(dt) {
    const V = this.viaje, E = this.E; V.t += Math.min(dt, 0.12); const u = Math.min(1, V.t / V.seg), A = V.a, D = E.distM || 24, C = this.cam, tr = (a, b) => suave(lim((u - a) / (b - a), 0, 1)), sube = tr(0, 0.46), baja = tr(0.13, 0.72), fin = tr(0.62, 1);
    C.yaw = mezcla(A.yaw, 0, tr(0, 0.55)); C.pitch = mezcla(mezcla(A.pitch, 1.51, sube), 0.93, fin); C.d = Math.exp(mezcla(mezcla(Math.log(A.d), Math.log(D * 0.88), baja), Math.log(D), fin)); for (const q of ['x', 'y', 'z']) C[q] = mezcla(A[q], 0, sube); C.fov = mezcla(A.fov, 0.46, sube);
    // la lámpara se aparta hacia arriba; la ola nace en el borde de la bandeja y se lleva la mesa, la persona y la sala
    this.lampara.cambia(0, 2, 14.2 + 60 * tr(0, 0.30)); this.radio = RADIO + 74 * lim((u - 0.29) / 0.49, 0, 1) ** 2.1; this.peso = 1 - tr(0.36, 0.76); this.borra = tr(0.32, 0.46) * (1 - tr(0.57, 0.74));
    if (V.paso === 0 && u >= 0.50) { V.paso = 1; this.sinSombra = true; } if (V.paso === 1 && u >= 0.77) { V.paso = 2; E.dejaSala(); V.alCambiar?.(); } if (u >= 1) { const f = V.alLlegar; this.viaje = null; E.saleCasa(); f?.(); }
  }
  luz(p) {   // mezcla la luz de la sala con la del juego según avanza el viaje
    const L = LUZ[this.E.paletaId] || LUZ.brasa, A = this.luzA || L, k = this.luzK ?? 1, m = (n) => (Array.isArray(L[n]) ? mix3(A[n], L[n], k) : mezcla(A[n], L[n], k)), w = this.peso; return { sol: nor(mix3(p.sol, nor(m('sol')), w)), solC: mix3(p.solC, p.solC.map((x) => x * m('k')), w), amb: m('amb'), focos: ['lampara', 'ventana', 'rebote'].map((n) => m(n).map((x) => x * w)), niebla: m('niebla') };
  }
  // Al cambiar de paleta, la luz de la sala pasa de una a otra sin salto (también si se cambia a mitad de camino)
  cambiaLuz(de, seg) {
    if (!seg || !LUZ[de]) { this.luzA = null; this.luzK = 1; return; } const B = LUZ[de], A = this.luzA || B, k = this.luzK ?? 1, o = {}; for (const n in B) o[n] = Array.isArray(B[n]) ? mix3(A[n], B[n], k) : mezcla(A[n], B[n], k);
    this.luzA = o; this.luzK = 0; this.E.anima(seg, (q) => { this.luzK = suave(q); }, 0, 'luzcasa').fijo = true;
  }
}
export { FOCO, HITOS, RADIO };
