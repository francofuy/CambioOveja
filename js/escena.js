// El escenario: carga los modelos, monta el tablero y dibuja cada fotograma con los doce efectos.
import { M4, M3, nor, contexto, programa, compilado, remata, textura, imagen, destino, resuelve, suelta, ruido3D, textura3D } from './gl.js';
import * as S from './sombreadores.js';
import { HEX, CRUCE, BORDE, MAPA, trazaMapa } from './mapas.js';
import { PALETAS, EQUIPOS } from './paletas.js';
import { ISLAS, TROPA, BULTOS, AGUA, SUELO, LIBRE, TAM, mezcla, suave, giroCasa, copia } from './islas.js';
import { Casa, HITOS as HITOS_CASA, FOCO } from './casa.js';
import { ANADIDOS, PAQUETE } from './anadidos.js';
import { NAVEGA } from './anadidos-rumbo.js';
import { MERCANTE } from './mercante.js';
import { VIDA, luzDeHora } from './vida.js';
import { CAUCES, LUGAR, cursos, orienta, encara } from './cauces.js';

const ESPECIAL = { monte: 1, trigo: 2, desierto: 3, equipo: 4, espiga: 5, pasto: 6, hoja1: 7, hoja2: 7, hoja3: 7, vequipo: 8, madera: 9, tronco: 9, brasa: 10, marca: 11, ficha: 12, num: 12, numr: 12, lana: 13, jerseyx: 14, jersey: 15, pelo: 16, llama: 10 };
const MATS = 192, EMITE = { ventana: 2.7 / 5.5, brasa: 5 / 12 };   // materiales que caben en la textura; intensidad de los que dan luz
// Dibujos distintos de cada terreno. Los mapas grandes los repiten girados, siempre con la ficha del número hacia la cámara
const AGUAS = new Set(['mar', 'niebla', 'islote', 'telar', 'atunes', 'consulado']), DE_FRENTE = new Set(['cala', 'filon', 'aldea', 'telar']);   // hexágonos sin tierra firme, y losas que siempre dan la cara
const SIN_FICHA = { lago: [[0.47, -0.42]], marisma: [[-0.27, -0.5], [0.27, -0.5], [0, -0.62], [-0.52, -0.3], [0.52, -0.3], [0, -0.28], [-0.56, 0.1], [0.56, 0.1], [-0.3, 0.05], [0.3, 0.05]] };   // dónde puede ponerse el ladrón en las losas que no llevan ficha
const DIBUJOS = { bosque: 4, pasto: 4, trigal: 4, cerro: 3, monte: 3, oro: 2 };
const UNIDAD = { tRuido: 0, tSombra: 1, tSombraZ: 2, tLuz: 3, tMat: 4, tCosta: 5, tReflejo: 6, tCol: 7, tProf: 8, tNie: 9, tBri: 10, tA: 11, tC: 12, tN: 13, tD: 14 };
export const NIVELES = {
  alta: { n: 'Alta', px: 3.2e6, dpr: 2, ms: 4, sombra: 3072, mu: 12, pcss: true, refl: 0.5, niebla: 0.5, pasos: 16, veg: 1 },
  media: { n: 'Media', px: 1.9e6, dpr: 1.5, ms: 4, sombra: 2048, mu: 8, pcss: false, refl: 0.4, niebla: 0.34, pasos: 10, veg: 0.8 },
  baja: { n: 'Baja', px: 0.95e6, dpr: 1, ms: 0, sombra: 1536, mu: 4, pcss: false, refl: 0.25, niebla: 0.25, pasos: 6, veg: 0.5 },
  // Solo para equipos sin tarjeta gráfica: sin reflejo, cáusticas ni niebla, y sombras cada cuatro fotogramas
  minima: { n: 'Mínima', px: 0.3e6, dpr: 1, ms: 0, sombra: 1024, mu: 2, pcss: false, refl: 0.1, niebla: 0.1, pasos: 4, veg: 0.35, sin: [6, 7, 9], cada: 4, brillo: 0.25 },
};
const sale = (k) => 1 - (1 - k) ** 3;
export const CARA_SUCESO = (q) => (q === 'flota' ? [1, 3, 5][Math.floor(Math.random() * 3)] : [2, 4, 6][q] || 1);   // cara del dado de sucesos: lobo en tres, y una puerta de cada color
const rebota = (k) => { const c = 1.70158; return 1 + (c + 1) * (k - 1) ** 3 + c * (k - 1) ** 2; };

// Conjunto de copias de un modelo; cada copia ocupa 12 números
class Lote {
  constructor(E, modelo, cap = 4, o = {}) {
    const gl = E.gl; this.E = E; this.nombre = modelo; this.m = E.mod[modelo]; if (!this.m) throw new Error('Falta el modelo ' + modelo);
    this.sombra = o.sombra !== false; this.espejo = o.espejo !== false; this.giro = o.giro || null; this.veg = !!o.veg; this.n = 0; this.cap = 0; this.vao = gl.createVertexArray(); this.buf = gl.createBuffer(); this.d = new Float32Array(0); this.crece(cap);
  }
  crece(cap) {
    const gl = this.E.gl, d = new Float32Array(cap * 12); d.set(this.d.subarray(0, Math.min(this.d.length, d.length))); this.d = d; this.cap = cap; this.sucio = true;
    gl.bindVertexArray(this.vao); const B = this.E.paq[this.m.paq || 'base']; gl.bindBuffer(gl.ARRAY_BUFFER, B.v); const o = this.m.v[0];
    [[0, 3, gl.SHORT, true, 0], [2, 2, gl.UNSIGNED_BYTE, false, 6], [1, 3, gl.BYTE, true, 8], [6, 1, gl.UNSIGNED_BYTE, true, 11]].forEach(([l, n, t, q, k]) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, t, q, 12, o + k); });
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, B.i); gl.bindBuffer(gl.ARRAY_BUFFER, this.buf); gl.bufferData(gl.ARRAY_BUFFER, d.byteLength, gl.DYNAMIC_DRAW);
    for (let k = 0; k < 3; k++) { gl.enableVertexAttribArray(3 + k); gl.vertexAttribPointer(3 + k, 4, gl.FLOAT, false, 48, k * 16); gl.vertexAttribDivisor(3 + k, 1); }
    gl.bindVertexArray(null);
  }
  mete(v) { if (this.n >= this.cap) this.crece(Math.max(4, this.cap * 2)); this.d.set(v, this.n * 12); this.sucio = true; return this.n++; }
  cambia(i, k, v) { const q = i * 12 + k; if (this.d[q] === Math.fround(v)) return; this.d[q] = v; this.sucio = true; }
  // Cada cambio sube la versión: así se sabe qué está quieto y no hay que volver a dibujar
  get sucio() { return this.pide; } set sucio(v) { this.pide = v; if (v) this.ver = (this.ver | 0) + 1; }
  get giro() { return this.gira; } set giro(v) { this.gira = v; this.ver = (this.ver | 0) + 1; }
  // Lo que se mueve solo en el sombreador: hojas, espigas, telas, lo que flota y las ovejas que brincan
  get inquieto() { if (this.verI !== this.ver) { this.verI = this.ver; let q = !!this.m.mece; for (let i = 0; i < this.n && !q; i++) q = this.d[i * 12 + 6] > 0; this.mueve = q; } return this.mueve; }
  // Caja que ocupan todas sus copias, para no dibujar lo que queda fuera de la imagen
  get caja() {
    if (this.verC === this.ver && this.nC === this.n) return this.bulto; this.verC = this.ver; this.nC = this.n; const c = this.m.c, a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9], r = Math.hypot(Math.abs(c[0]) + this.m.s, Math.abs(c[1]) + this.m.s, Math.abs(c[2]) + this.m.s);
    for (let i = 0; i < this.n; i++) { const R = r * Math.abs(this.d[i * 12 + 3]) + 0.35; for (let k = 0; k < 3; k++) { const v = this.d[i * 12 + k]; if (v - R < a[k]) a[k] = v - R; if (v + R > b[k]) b[k] = v + R; } } return (this.bulto = [a, b]);
  }
  vacia() { this.n = 0; }
  dibuja(P, parte = 1) {
    if (!this.n) return; const gl = this.E.gl, m = this.m;
    if (this.sucio) { gl.bindBuffer(gl.ARRAY_BUFFER, this.buf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.d.subarray(0, this.n * 12)); this.sucio = false; }
    gl.uniform4f(P.u.uCaja, m.c[0], m.c[1], m.c[2], m.s); gl.uniformMatrix3fv(P.u.uGiro, false, this.giro || ID3); gl.bindVertexArray(this.vao);
    gl.drawElementsInstanced(gl.TRIANGLES, m.i[1], m.i[2] === 4 ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT, m.i[0], Math.ceil(this.n * parte)); this.E.cuenta += m.i[1] / 3 * this.n * parte;
  }
  borra() { this.E.gl.deleteVertexArray(this.vao); this.E.gl.deleteBuffer(this.buf); }
}
const ID3 = M3.id();

export class Escena {
  constructor(canvas) {
    this.canvas = canvas; this.gl = contexto(canvas); if (!this.gl) throw new Error('sin-webgl2');
    this.t = 0; this.anims = []; this.fx = new Float32Array(12).fill(1); this.losas = new Float32Array(256); this.losas[255] = 1; this.lotes = []; this.manchas = []; this.nivel = 'media'; this.escala = 1; this.paletaId = 'brasa'; this.pal = plana(PALETAS.brasa);
    this.cam = { yaw: 0, pitch: 0.93, zoom: 1, x: 0, y: 0 }; this.meta = { ...this.cam }; this.deriva = 0; this.zona = [0, 0, 1, 1]; this.desen = 0; this.desenMeta = 0; this.velo = 0; this.veloMeta = 0; this.veloC = [0.1, 0.1, 0.1]; this.costaJ = null; this.dadosN = [1, 6]; this.calmado = false; this.cuenta = 0;
    this.luzL = 6.6; this.costaL = 14; this.costaN = 448; this.oculto = new Set(); this.islas = null; this.fic = []; this.conIslas = false; this.balS = 1.05; this.hitos = []; this.pal0 = null; this.sala = null; this.horaK = null; this.vida = true;
  }

  // ---------- carga ----------
  async carga(base, avisa = () => {}) {
    const gl = this.gl, lee = async (f, t) => { const r = await fetch(base + f); if (!r.ok) throw new Error(`No se pudo leer ${f} (${r.status})`); return r[t](); };
    const baja = async (f, k0, k1, tam) => {   // con avance real, por bytes recibidos
      const r = await fetch(base + f); if (!r.ok) throw new Error(`No se pudo leer ${f} (${r.status})`); if (!r.body) return r.arrayBuffer(); const L = r.body.getReader(), T = [], total = +r.headers.get('content-length') || tam; let n = 0;
      for (;;) { const { done, value } = await L.read(); if (done) break; T.push(value); n += value.length; avisa(k0 + (k1 - k0) * Math.min(1, n / total)); } const o = new Uint8Array(n); let q = 0; for (const t of T) { o.set(t, q); q += t.length; } return o.buffer;
    };
    const [js, txt, cj, ct] = await Promise.all([lee('modelos.json', 'json'), baja('modelos.txt', 0.02, 0.35, 2.6e6), lee('casa.json', 'json'), lee('casa.txt', 'arrayBuffer')]); this.origen = base; this.info = js; this.mod = {}; this.paq = {}; this.matB = []; this.matK = new Map(); avisa(0.35);
    this.matD = new Float32Array(MATS * 16); this.tMat = textura(gl, { w: MATS, h: 4, i: gl.RGBA32F, f: gl.RGBA, t: gl.FLOAT, datos: this.matD, filtro: gl.NEAREST });   // materiales en una textura de 4 filas
    this.suma('base', js, deBase64(txt)); this.suma('casa', cj, deBase64(ct)); this.casaInfo = cj; this.casaBin = this.paq.casa.bin; this.casaGL = this.paq.casa; this.montaVida(); gl.vertexAttrib4f(7, 0, 0, 0, 0);   // sin esqueleto, la textura sigue a la forma
    await espera(); this.tRuido = textura3D(gl, 64, ruido3D(64)); avisa(0.5); await espera(); this.tCosta = textura(gl, { w: this.costaN, h: this.costaN, i: gl.RG16F, f: gl.RG, t: gl.FLOAT, datos: this.costa() }); avisa(0.58);
    this.ubo = gl.createBuffer(); gl.bindBuffer(gl.UNIFORM_BUFFER, this.ubo); gl.bufferData(gl.UNIFORM_BUFFER, 1664, gl.DYNAMIC_DRAW); gl.bindBufferBase(gl.UNIFORM_BUFFER, 0, this.ubo); this.marco = new Float32Array(416);
    this.vacio = gl.createVertexArray(); this.agua(); this.manchasGL(); { const n = this.nivel === 'minima' ? 512 : 1024; this.tLuz = destino(gl, n, n); } this.cartaGL();
    await this.programas(avisa); this.fijos(); this.reposa(1500); avisa(1);
  }
  // Cada paquete de modelos trae los suyos y sus materiales: los que ya existen se reutilizan y los demás se añaden
  suma(clave, info, bin) {
    const gl = this.gl, u = new Uint8Array(bin), M = info.materiales.map((m) => {
      const k = JSON.stringify(m); if (this.matK.has(k)) return this.matK.get(k); const i = this.matB.length; if (i >= MATS) throw new Error('Demasiados materiales'); this.matK.set(k, i); this.matB.push({ n: m.n, c: [...m.c1, ...m.c2] }); const pon = (f, v) => this.matD.set(v, (f * MATS + i) * 4), e = m.em.map((x) => x * (EMITE[m.n] ?? 1));
      pon(0, [...m.c1, m.e]); pon(1, [...m.c2, m.be]); pon(2, [m.r[0], m.r[1], m.b, m.m > 0 ? m.m : -m.t]); pon(3, [...e, ESPECIAL[m.n] || 0]); return i; });
    for (const k in info.modelos) { const m = info.modelos[k]; for (let i = 0, o = m.v[0] + 6; i < m.v[1]; i++, o += 12) u[o] = M[u[o]]; this.mod[k] = { ...m, paq: clave, casa: clave === 'casa' }; let mece = false; for (let i = 0, o = m.v[0] + 6; i < m.v[1] && !mece; i++, o += 12) mece = [5, 7, 8].includes(this.matD[(3 * MATS + u[o]) * 4 + 3]); this.mod[k].mece = mece; }
    const P = (this.paq[clave] = { v: gl.createBuffer(), i: gl.createBuffer(), bin, info }); gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, P.v); gl.bufferData(gl.ARRAY_BUFFER, bin, gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, P.i); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, bin, gl.STATIC_DRAW); this.tinte = this.tintes(this.paletaId); this.pintaMat(this.tinte);
  }
  // Modelos de una ampliación: se descargan la primera vez que hacen falta
  paquete(clave) {
    this.enCamino ||= {}; if (this.paq[clave]) return Promise.resolve(); return (this.enCamino[clave] ||= (async () => {
      const L = await Promise.all([['json', 'json'], ['txt', 'arrayBuffer']].map(async ([x, t]) => { const r = await fetch(`${this.origen}amplia/${clave}.${x}`); if (!r.ok) throw new Error(`No se pudo leer ${clave}.${x} (${r.status})`); return r[t](); })); this.suma(clave, L[0], deBase64(L[1]));
    })().finally(() => { delete this.enCamino[clave]; }));
  }
  // Los programas dependen del nivel de calidad
  async programas(avisa = () => {}) {
    const gl = this.gl, N = NIVELES[this.nivel], pv0 = S.pantV('0.'), pv1 = S.pantV('1.');
    const L = { solido: [S.solidoV(false), S.solidoF({ muestras: N.mu, pcss: N.pcss })], solidoC: [S.solidoV(false), S.solidoF({ muestras: N.mu, pcss: N.pcss, casa: true })], espejoC: [S.solidoV(true), S.solidoF({ muestras: 2, espejo: true, casa: true })], aguaC: [S.aguaV, S.aguaF({ muestras: N.mu > 6 ? 6 : 3, casa: true })], espejo: [S.solidoV(true), S.solidoF({ muestras: 2, espejo: true })], prof: [S.profV, S.profF], agua: [S.aguaV, S.aguaF({ muestras: N.mu > 6 ? 6 : 3 })], cielo: [pv1, S.cieloF], niebla: [pv0, S.nieblaF({ pasos: N.pasos })], brillo: [pv0, S.brilloF], final: [pv0, S.finalF], mancha: [S.manchaV, S.manchaF], carta: [S.cartaV, S.cartaF], pega: [pv0, 'precision highp float; in vec2 vU; uniform sampler2D tA; layout(location=0) out vec4 s; void main(){ s=texture(tA,vU); }'] };
    const P = {}; for (const k in L) P[k] = programa(gl, L[k][0], L[k][1], k); const T = Object.keys(P); let hechos = 0;
    for (const k of T) { while (!compilado(gl, P[k])) await espera(12); remata(gl, P[k], UNIDAD); hechos++; avisa(0.6 + 0.38 * hechos / T.length); await espera(); }
    this.P = P; this.sombraGL(N.sombra); this.ajusta(true);
  }
  sombraGL(n) {
    const gl = this.gl; if (this.som) { if (this.som.n === n) return; [this.som, this.som.fija].forEach((q) => { gl.deleteTexture(q.tex); gl.deleteFramebuffer(q.fb); }); }
    const una = () => { const tex = textura(gl, { w: n, h: n, i: gl.DEPTH_COMPONENT24, f: gl.DEPTH_COMPONENT, t: gl.UNSIGNED_INT, filtro: gl.NEAREST }), fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, tex, 0); gl.drawBuffers([gl.NONE]); gl.bindFramebuffer(gl.FRAMEBUFFER, null); return { tex, fb }; };
    if (!this.sampC) { const s = this.sampC = gl.createSampler(), z = this.sampZ = gl.createSampler(); [s, z].forEach((x) => { gl.samplerParameteri(x, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.samplerParameteri(x, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); }); gl.samplerParameteri(s, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.samplerParameteri(s, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL); gl.samplerParameteri(s, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.samplerParameteri(s, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.samplerParameteri(z, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.samplerParameteri(z, gl.TEXTURE_MAG_FILTER, gl.NEAREST); }
    this.som = { n, ...una(), fija: una() }; this.cuadro = 0; this.nuevo = true;
  }
  agua() {   // malla radial: fina junto a la isla y enorme hacia el horizonte
    const gl = this.gl, V = [0, 0], I = [], R = [1, 2, 3, 4, 5, 6, 7, 8.5, 10.5, 13, 17, 23, 32, 60], n = 40;
    R.forEach((r, a) => { for (let i = 0; i < n; i++) { V.push(r * Math.cos(2 * Math.PI * i / n), r * Math.sin(2 * Math.PI * i / n)); const j = (i + 1) % n, p = 1 + a * n; if (!a) I.push(0, p + i, p + j); else I.push(p - n + i, p + i, p + j, p - n + i, p + j, p - n + j); } });
    this.mar = { vao: gl.createVertexArray(), n: I.length }; gl.bindVertexArray(this.mar.vao); const b = gl.createBuffer(), e = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(V), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, e); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(I), gl.STATIC_DRAW); gl.bindVertexArray(null);
  }
  manchasGL() {
    const gl = this.gl; this.man = { vao: gl.createVertexArray(), buf: gl.createBuffer() }; gl.bindVertexArray(this.man.vao); const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.man.buf); for (let k = 0; k < 2; k++) { gl.enableVertexAttribArray(1 + k); gl.vertexAttribPointer(1 + k, 4, gl.FLOAT, false, 32, k * 16); gl.vertexAttribDivisor(1 + k, 1); } gl.bindVertexArray(null);
  }

  // ---------- montaje ----------
  nuevoLote(modelo, cap, o) { return new Lote(this, modelo, cap, o); }
  lote(modelo, cap, o) { const l = this.nuevoLote(modelo, cap, o); this.lotes.push(l); return l; }
  loteAjeno(modelo, cap = 1, o) { const l = this.lote(modelo, cap, o); this.ajenos.add(l); return l; }   // no se dibuja mientras se está en la casa
  // La sala del inicio: mientras se está en ella, el mar es el de la bandeja y no hay islotes, barcos ni dados
  entraCasa() { if (!this.sala) this.sala = new Casa(this); this.enCasa = true; this.despeja(); this.cuadro = 0; return this.sala; }
  saleCasa() { const C = this.sala; if (!C) return; this.dejaSala(); this.sala = null; C.lotes.forEach((l) => l.borra?.()); this.cuadro = 0; Object.assign(this.cam, this.meta); this.dist = this.distM; if (this.zonaM) this.zona = [...this.zonaM]; }
  dejaSala() { if (!this.enCasa) return; this.enCasa = false; this.cuadro = 0; const L = this.huecos, a = this.escF, b = this.escM; this.huecos = null; if (L) this.coloca(L); else this.despeja(); this.anima(0.5, (k) => this.tokens(mezcla(a, b, suave(k))), 0, 'tokens'); }   // la ola ya ha tapado la sala: vuelve el mar abierto
  fijos() {
    const J = this.info; this.veg = {}; J.vegetacion.forEach((v) => { this.veg[v] = this.lote(v, v === 'mata' ? 1800 : 400, { espejo: v !== 'mata' && v !== 'oveja', veg: v === 'mata' }); });
    this.lote('faro', 1).mete(copia(...J.faro)); this.plantas = []; this.islotes = J.islotes.map((_, i) => { const l = this.lote('islote_' + i, 1); l.mete(copia(0, 0, 0)); this.plantas.push(this.plantar('islote_' + i, 0, 0, LIBRE)); return l; }); this.vegFija = Object.fromEntries(Object.entries(this.veg).map(([k, l]) => [k, l.n]));
    this.creaIslas(); this.marca = { cruce: this.lote('marca_cruce', 54, { sombra: false, espejo: false }), borde: this.lote('marca_borde', 72, { sombra: false, espejo: false }), losa: this.lote('marca_losa', 19, { sombra: false, espejo: false }) }; this.marca.bodega = this.marca.cruce;
    this.fant = { camino: this.lote('camino', 1, { sombra: false, espejo: false }), poblado: this.lote('poblado', 1, { sombra: false, espejo: false }), ciudad: this.lote('ciudad', 1, { sombra: false, espejo: false }), ladron: this.lote('ladron', 1, { sombra: false, espejo: false }) };
    this.muelles = this.lote('muelle', 9); this.carteles = ['todo', 'madera', 'lana', 'trigo', 'arcilla', 'mineral'].map((c) => this.lote('cartel_' + c, 4)); this.fichas = {}; [2, 3, 4, 5, 6, 8, 9, 10, 11, 12].forEach((n) => { this.fichas[n] = this.lote('ficha_' + n, 2, { espejo: false }); });
    this.barcos = this.lote('barco', 4); this.balsa = this.lote('balsa', 1); this.dado = [0, 1].map(() => this.lote('dado', 1)); this.losaL = [];
    this.rumbo = [[-2.3, -6.5, 0.5, 0.35, 0.10], [4.6, -7.2, 0.6, 0.4, 0.085], [-6.7, -1.6, 0.35, 0.7, 0.09], [6.6, 2.0, 0.3, 0.6, 0.075]]; ['rojo', 'crema', 'azul', 'teja'].forEach((c, i) => this.barcos.mete(copia(this.rumbo[i][0], this.rumbo[i][1], AGUA - 0.03, 1.9, 0, LIBRE, 0, i * 0.27, EQUIPOS[c].lin)));
    this.dado.forEach((d, i) => { d.mete(copia(0, 0, 0, 0.32, 0, LIBRE, 0, i * 0.4)); d.giro = cara(this.dadosN[i], i * 0.7 + 0.3); }); this.ajenos = new Set([this.lotes.find((l) => l.nombre === 'faro'), ...this.islotes, this.barcos, this.balsa, ...this.dado, this.mazoL, this.mazoT]); this.despeja();
  }
  plantar(clave, x, y, losa, z = 0, f = 1, g = 0, omite = null) {
    const P = this.paq[this.mod[clave].paq], e = P.info.instancias?.[clave], R = []; if (!e) return R; const [o, n, q] = e, a = new Int16Array(P.bin, o, n * 6), V = this.info.vegetacion, c = Math.cos(g) * f / q, d = Math.sin(g) * f / q;
    for (let i = 0; i < n; i++) { const k = i * 6, v = V[a[k]], s = a[k + 5] / 8192 * f, X = a[k + 1], Y = a[k + 2]; if (omite?.((X * c - Y * d) / f, (X * d + Y * c) / f)) continue; R.push([this.veg[v], this.veg[v].mete(copia(x + X * c - Y * d, y + X * d + Y * c, z + a[k + 3] / q * f, s, a[k + 4] / 5000 + g, losa, v === 'oveja' ? 2 : 0, (i * 0.618 + losa * 0.37) % 1)), s]); } return R;
  }
  // Descarga los modelos que necesitan estas ampliaciones
  paquetes(con = []) { return Promise.all([...new Set((con || []).map((m) => PAQUETE[m]).filter(Boolean))].map((k) => this.paquete(k))); }
  // Monta el tablero de una partida. Con animación, las losetas emergen del mar
  tablero(J, anima = true) {
    this.limpiaVida(); trazaMapa(J.celdas); this.mapaN = MAPA.n; for (const k in this.veg) { const l = this.veg[k]; l.n = this.vegFija[k]; } this.losaL.forEach((l) => { l.borra(); this.lotes.splice(this.lotes.indexOf(l), 1); }); this.sueltaTallas(); this.cotas = {}; this.cursos = cursos(J); this.puestas = []; this.matas = []; this.losaL = []; this.losaM = {}; this.cont = {}; Object.values(this.fichas).forEach((l) => l.vacia()); this.carteles.forEach((l) => l.vacia()); this.muelles.vacia(); this.anims = this.anims.filter((a) => a.fijo);
    this.J = J; this.vistas = new Set(); this.altF = []; this.sitF = []; this.ficha = []; this.limpiaAnadidos(); this.creaFichas(J); this.coloca(null); this.estreno = anima; this.nMazo = J.mazo.length; this.enTurno = -1; this.puede({}); if (this.balsa) this.ponMazo(); this.montaDados(J);   // al seguir una partida, la última tirada
    const f = MAPA.f, z = SUELO * (1 - f); J.hex.forEach((_, i) => this.ponLosa(i));
    this.ponPuertos(false);
    this.losas.fill(0); this.losas[255] = 1; if (anima && !this.calmado) { this.losas[255] = 0; this.anima(1.9, (k) => { this.losas[255] = k * k * (3 - 2 * k); }, 0, 'orilla');
      HEX.forEach((h, i) => { this.losas[i * 4] = -1.6; const r = Math.hypot(h.x, h.y) * 0.11 + (Math.atan2(h.y, h.x) + Math.PI) * 0.035; this.anima(0.95, (k) => { this.losas[i * 4] = -1.6 * (1 - rebota(k)); }, r); }); }
    this.costa(); this.piezas(J, false); if (this.losas[255] < 1) { this.lad.s = 0; this.revuelta = true; this.anima(1.15, (k) => { if (k >= 1 && !this.lad.s) this.viaja(this.lad); }, 0, 'cae'); }   // el ladrón cae cuando ya hay suelo
    this.luces(); this.tokens();
  }
  // Dos dados o, con «Murallas», tres: el claro, el rojo y el de sucesos
  montaDados(J) {
    const n = J.mur && this.mod.dado_suceso ? ['dado', 'dado_rojo', 'dado_suceso'] : ['dado', 'dado'], K = n.length; this.dadoL ||= { 2: this.dado }; this.dado.forEach((d) => d.vacia()); this.dado = this.dadoL[K] ||= n.map((m) => this.loteAjeno(m)); if (J.dados) this.dadosN = [...J.dados.slice(0, 2), CARA_SUCESO(J.mur?.suerte)];
    this.dado.forEach((d, i) => { d.vacia(); d.mete(copia(0, 0, 0, 0.32, 0, LIBRE, 0, i * 0.4)); d.giro = cara(this.dadosN[i] || 1, i * 0.7 + 0.3); }); this.ponDados();
  }
  // Los puertos con su cartel. Con «Los faros apagados» se van poniendo durante la partida: el último cae en su sitio
  ponPuertos(anima = true) {
    const f = MAPA.f, z = SUELO * (1 - f), L = this.J.puertos, pon = (cae = 0) => { this.muelles.vacia(); this.carteles.forEach((l) => l.vacia()); L.forEach((p, i) => { const [x, y, g, h] = this.puerto(p.e), n = [-Math.sin(g), Math.cos(g)], q = i === L.length - 1 ? cae : 0; this.muelles.mete(copia(x, y, z + q, f, g, h)); this.carteles[p.t + 1].mete(copia(x + n[0] * 0.60 * f, y + n[1] * 0.60 * f, 0.05 + q, 1.12 * Math.min(1, f * 1.12), 0, h, 3)); }); };
    pon(); if (anima && !this.calmado && L.length) this.anima(0.7, (k) => pon(1.6 * (1 - rebota(k))), 0, 'muelle'); if (anima) { this.costa(); this.luces(); }
  }
  // Una loseta con su vegetación y su número. La altura del suelo es la misma en todos los mapas, sea cual sea su escala
  ponLosa(i) {
    const h = this.J.hex[i], H = HEX[i], f = MAPA.f, z = SUELO * (1 - f); if (h.t === 'niebla') return; this.vistas.add(i); if (h.t === 'mar' || h.t === 'atunes') return; const V = DIBUJOS[h.t] || 1, c = (this.cont[h.t] = (this.cont[h.t] ?? -1) + 1), R = this.cursos[i], n0 = `losa_${h.t}_${c % V}`, g = DE_FRENTE.has(h.t) ? 0 : LUGAR.has(h.t) ? encara(i) : R ? (h.n ? orienta(R.d) : 0) : [0, 1, -1][Math.floor(c / V) % 3] * Math.PI / 3, n = R ? this.talla(n0, `${n0}~${i}`, g, R.d) : n0; let l = this.losaM[n]; if (!l) { l = this.losaM[n] = this.lote(n, 1); this.losaL.push(l); }
    this.puestas[i] = [n, g, f, z, l.mete(copia(H.x, H.y, z, f, g, i, 0, (i * 0.137) % 1))]; this.matas[i] = this.plantar(n0, H.x, H.y, i, z, f, g, R && ((x, y) => R.d(x, y) < 0.165)); this.altF[i] = z + f * this.mod[n].ficha; this.sitF[i] = [H.x + 0.36 * f * Math.sin(g), H.y - 0.36 * f * Math.cos(g), g];
    this.ponFicha(i);
  }
  ponFicha(i) {
    const h = this.J.hex[i], f = MAPA.f; if (!h.n || !this.sitF[i]) return; const g = this.sitF[i][2], pon = (n, k) => { const q = this.fichas[n], x = this.sitF[i][0] + k * f * Math.cos(g), y = this.sitF[i][1] + k * f * Math.sin(g); return [q, q.mete(copia(x, y, this.altF[i] + 0.004, (this.escF || 1.3) * f, 0, i)), x, y]; }; this.ficha[i] = h.n2 ? [...pon(h.n, -0.17), ...pon(h.n2, 0.17)] : pon(h.n, 0);   // dos fichas si comparten losa
  }
  ponFichas() { Object.values(this.fichas).forEach((l) => l.vacia()); this.ficha = []; this.vistas.forEach((i) => this.ponFicha(i)); this.tokens(); this.luces(); }   // todos los números otra vez: alguno ha cambiado de sitio
  // La niebla se abre: debajo aparece la loseta que escondía
  destapa(i, anima = true) { this.ponLosa(i); this.costa(); this.losas[i * 4] = 0; if (anima && !this.calmado) { this.losas[i * 4] = -0.7; this.anima(0.9, (k) => { this.losas[i * 4] = -0.7 * (1 - rebota(k)); }, 0.25); } this.luces(); }
  // Centro de un puerto, hacia dónde mira y el hexágono de tierra que lo sujeta
  puerto(e) { const b = BORDE[e], h = b.h.find((k) => this.firme(k)) ?? b.h[0], H = HEX[h]; return [b.x, b.y, Math.atan2(b.y - H.y, b.x - H.x) - Math.PI / 2, h]; }
  firme(h) { return !AGUAS.has(this.J.hex[h].t); }
  // El ladrón, junto a la ficha del número. En la laguna y en la marisma no la hay: va a la entrada del embarcadero o al suelo más seco, lejos del río
  sitioLadron(h) {
    const f = MAPA.f, H = HEX[h], L = SIN_FICHA[this.J?.hex[h].t], T = this.puestas?.[h]; if (!L || !T) { const [x, y, g] = this.sitF[h] || [H.x, H.y - 0.36 * f, 0]; return [x + (g < 0 ? 0.42 : -0.42) * f, y - 0.1 * f, (this.altF?.[h] ?? 0.1) - 0.012]; }
    if (T.seco) return [...T.seco]; const g = T[1], R = this.cursos[h], C = Math.cos(g), S = Math.sin(g), alto = (u, v) => this.suelda(h, H.x + u * f, H.y + v * f); let m = null;
    for (const [a, b] of L) { const u = a * C - b * S, v = a * S + b * C; if (R && R.d(u, v) < 0.3) continue; const z = L.length > 1 ? Math.min(...[[0, 0], [0.09, 0], [-0.09, 0], [0, 0.09], [0, -0.09]].map(([i, j]) => alto(u + i, v + j))) : alto(u, v); if (!m || z > m[2]) m = [H.x + u * f, H.y + v * f, z]; }
    m ||= [H.x, H.y, alto(0, 0)]; m[2] -= 0.012; T.seco = m; return [...m];
  }
  apaga(h) { const W = this.J?.asalto?.lobos; for (let i = 0; i < HEX.length; i++) this.losas[i * 4 + 2] = this.J && this.J.hex[i].n && ((i === h && !this.lad?.anda) || W?.[i] > 2) ? 0.55 : 0; }   // la losa del ladrón y las que ha tomado la manada
  tokens(s = this.escF || 1.3) { const antes = this.escF; this.escF = s; (this.ficha || []).forEach((f) => { if (f) for (let k = 0; k < f.length; k += 4) f[k].cambia(f[k + 1], 3, s * MAPA.f); }); if ((this.J?.pesca || this.J?.mar?.aldeas) && Math.abs(antes - s) > 1e-4) this.ponAnadidos(false); }
  luces() {   // charcos de luz y sombra de contacto de lo que se pone sobre el tablero
    const M = [], J = this.J, F = MAPA.f; if (!J) return; const luz = (x, y, r, k) => M.push(x, y, r, 0, 1.0 * k, 0.46 * k, 0.14 * k, 0), pie = (x, y, w, h, g, k) => M.push(x, y, w, g, k, 0, 0, h);
    for (const p of this.fic) {   // en el tablero, a tamaño natural; en las islas, a la escala de cada una
      if (p.vuela || p.obra || !(p.s > 0) || this.manita?.p === p || p.t === 'nave') continue; const q = p.s / TAM[p.t], en = p.id >= 0;
      if (BULTOS.includes(p.t)) { if (!en || p.id >= 3e6) pie(p.x, p.y, (p.t === 'familia' ? 0.17 : 0.13) * q, 0.12 * q, p.g, 0.55); } else if (p.t === 'atarazana') { luz(p.x, p.y - 0.06 * q, 0.75 * q, en ? 1.1 : 0.25); pie(p.x, p.y, 0.34 * q, 0.26 * q, p.g, 0.75); } else if (p.t === 'poblado') { luz(p.x, p.y - 0.06 * q, 0.62 * q, en ? 0.85 : 0.22); pie(p.x, p.y, 0.24 * q, 0.20 * q, p.g, 0.75); } else if (p.t === 'ciudad') { luz(p.x, p.y - 0.06 * q, 0.85 * q, en ? 1.25 : 0.25); pie(p.x, p.y, 0.32 * q, 0.22 * q, p.g, 0.8); } else if (p.t === 'ladron') { pie(p.x, p.y, 0.30 * F, 0.28 * F, 0, 0.6); luz(p.x + 0.29 * F, p.y - 0.30 * F, 1.0 * F, 1.5); } else if (p.t === 'muralla') { if (en || !p.n) pie(p.x, p.y, 0.40 * q, 0.36 * q, p.g, 0.7); } else if (TROPA.includes(p.t)) { pie(p.x, p.y, 0.19 * q, 0.17 * q, 0, 0.6); if (p.on) luz(p.x + 0.10 * q, p.y - 0.10 * q, 0.52 * q, 0.9); } else if (p.t === 'mastin') pie(p.x, p.y, 0.17 * q, 0.16 * q, 0, 0.6); else if (p.t === 'carro') pie(p.x - 0.04 * q * Math.cos(p.g), p.y - 0.04 * q * Math.sin(p.g), 0.25 * q, 0.13 * q, p.g, 0.65); else if (p.t !== 'barco' && (en || p.n < 5)) pie(p.x, p.y, 0.46 * q, 0.13 * q, p.g, 0.6);
    }
    this.sala?.huellas(luz, pie); (this.focos || []).concat(this.velas || []).forEach(([x, y, s]) => luz(x, y, 0.70 * s, 1.1)); if (this.balsa && this.mazosN && !this.enCasa) pie(this.bal[0], this.bal[1] - 0.295 * this.balS, 0.62 * this.balS, 0.30 * this.balS, 0, 0.55); else if (this.balsa && this.nMazo && !this.enCasa) pie(this.bal[0], this.bal[1] - 0.31 * this.balS, 0.27 * this.balS, 0.36 * this.balS, 0, 0.7);
    J.puertos.forEach((p) => { const [x, y, g] = this.puerto(p.e), n = [-Math.sin(g), Math.cos(g)]; luz(x + (n[0] * 0.68 + n[1] * 0.25) * F, y + (n[1] * 0.68 - n[0] * 0.25) * F, 0.55 * F, 0.55); }); this.lucesAnadidos(luz, pie);
    (this.ficha || []).forEach((f) => { if (f) for (let k = 0; k < f.length; k += 4) pie(f[k + 2], f[k + 3], 0.25 * F, 0.25 * F, 0, 0.5); }); this.manchas = new Float32Array(M); this.manchasSucias = true;
  }
  brilla(hs, seg = 1.5) { hs.forEach((h) => { const f = this.ficha[h]; this.anima(seg, (k) => { const e = Math.min(1, k * 7) * (1 - Math.max(0, k - 0.45) / 0.55); this.losas[h * 4 + 1] = e * 0.55; if (f && !this.calmado) for (let q = 0; q < f.length; q += 4) f[q].cambia(f[q + 1], 2, this.altF[h] + 0.004 + Math.abs(Math.sin(Math.min(1, k * 2.2) * Math.PI * 2)) * 0.22 * MAPA.f * (1 - Math.min(1, k * 2.2))); if (k >= 1) this.losas[h * 4 + 1] = 0; }); }); }

  // ---------- marcas y elección de sitio ----------
  marcas(tipo, ids = [], color = 'rojo', opc = {}) {
    const f = 1 / this.pal.exp[0]; Object.values(this.marca).forEach((l) => l.vacia()); this.op = { tipo, ids, color, pieza: opc.pieza, sel: null, aro: tipo === 'cruce' && opc.pieza === 'guardia' ? 1.55 : 1, blanco: [3.2 * f, 3.0 * f, 2.6 * f], tono: EQUIPOS[color].lin.map((x) => (x * 2.8 + 0.03) * f) };
    ids.forEach((id) => { const [x, y, z] = this.punto(tipo, id); this.marca[tipo].mete(copia(x, y, z + 0.035, MAPA.f, tipo === 'borde' ? BORDE[id].ang : 0, tipo === 'losa' ? id : LIBRE, 3, 0, this.op.blanco, 1)); });
    if (opc.de >= 1000) { const q = this.puesto(opc.pieza, opc.de); this.marca.cruce.mete(copia(q[0], q[1], AGUA + 0.05, 2.5 * MAPA.f, 0, LIBRE, 3, 0, this.op.tono, 1)); }   // un aro bajo el barco que se mueve
    this.elige(-1);
  }
  punto(tipo, id) { return tipo === 'cruce' ? [CRUCE[id].x, CRUCE[id].y, CRUCE[id].c ? SUELO + 0.05 : SUELO] : tipo === 'bodega' ? this.bulto('familia', id, -1).slice(0, 3) : tipo === 'borde' ? (['barco', 'suelto', 'nave'].includes(this.op?.pieza) ? this.puesto(this.op.pieza === 'nave' ? 'nave' : 'barco', id).slice(0, 2).concat(AGUA + 0.05) : [BORDE[id].x, BORDE[id].y, SUELO + 0.01]) : [HEX[id].x, HEX[id].y, this.firme(id) ? 0.10 : AGUA + 0.04]; }
  elige(id) {
    const O = this.op; if (!O || O.sel === id) return; O.sel = id; this.sobre(id); Object.values(this.fant).forEach((l) => l.vacia()); const l = this.marca[O.tipo]; O.ids.forEach((x, i) => { if (i >= l.n) return; const si = x === id; (si ? O.tono : O.blanco).forEach((v, k) => l.cambia(i, 8 + k, v)); l.cambia(i, 3, (si && (O.tipo === 'cruce' || O.tipo === 'bodega') ? 1.75 : 1) * O.aro * MAPA.f); });   // el aro asoma por debajo de un guardia que ya está puesto
    const pz = O.pieza; if (id < 0 || !this.mod[pz] || !TAM[pz] || this.manita) return; const [x, y, z, s, g] = this.puesto(pz, id); (this.fant[pz] ||= this.lote(pz, 1, { sombra: false, espejo: false })).mete(copia(x, y, z, s, g, LIBRE, 1, 0, EQUIPOS[O.color].lin, 0.9));   // sin ficha en la mano, se ve una de muestra
  }
  // De un punto de la pantalla al sitio válido más cercano
  busca(px, py, radio = 0.42) {
    const O = this.op; if (!O || !O.ids.length) return -1; const q = this.suelo(px, py, 0.1); if (!q) return -1; let m = -1, d = O.tipo === 'losa' ? 0.95 * MAPA.f : radio;
    for (const id of O.ids) { const [x, y] = this.punto(O.tipo, id), e = Math.hypot(q[0] - x, q[1] - y); if (e < d) { d = e; m = id; } } return m;
  }
  suelo(px, py, z = 0, iVP = this.iVP) {
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight, X = px / w * 2 - 1, Y = 1 - py / h * 2, f = (k) => { const v = M4.por(iVP, [X, Y, k, 1]); return [v[0] / v[3], v[1] / v[3], v[2] / v[3]]; }, a = f(-1), b = f(1), k = (z - a[2]) / (b[2] - a[2]); return k > 0 && k <= 1 ? [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k] : null;
  }
  proyecta(x, y, z = 0, VP = this.VP) { if (!VP) return [0, 0]; const v = M4.por(VP, [x, y, z, 1]); return [(v[0] / v[3] * 0.5 + 0.5) * this.canvas.clientWidth, (0.5 - v[1] / v[3] * 0.5) * this.canvas.clientHeight]; }

  // ---------- dados ----------
  // Sin islas de fichas (menú y láminas), la balsa flota donde cabe; durante la partida va amarrada a la mía
  colocaBalsa() { const z = this.zonaPx || [0, 0, this.canvas.clientWidth, this.canvas.clientHeight], a = z[2] / Math.max(1, z[3]); this.balS = 1.05; this.bal = a <= 1.12 ? [0, -6.35] : a < 1.45 ? [6.05, -4.05] : [7.15, -1.75]; }
  sitioDado(i) { const [x, y] = this.bal, s = this.balS; if (this.dado.length > 2) return [x + (i - 1) * 0.41 * s, y + (i === 1 ? 0.45 : 0.34) * s, this.balZ + 0.186 * s]; return [x + (i ? 0.24 : -0.23) * s, y + (i ? 0.42 : 0.34) * s, this.balZ + 0.202 * s]; }
  ponDados() { this.dado.forEach((d, i) => { const p = this.sitioDado(i); for (let k = 0; k < 3; k++) d.cambia(0, k, p[k]); d.cambia(0, 3, (this.dado.length > 2 ? 0.275 : 0.305) * this.balS); }); this.dadoZ = this.sitioDado(0)[2]; }
  tira(n, alGolpe = () => {}, uno = false) {   // uno: solo rueda el primer dado
    this.dadosN = n; const [x, y] = this.bal, S = this.balS, fin = n.map((k, i) => cara(k, Math.random() * 1.4 - 0.7 + i));
    if (this.calmado) { this.dado.forEach((d, i) => { if (fin[i]) d.giro = fin[i]; }); this.ponDados(); return espera(250); }
    return new Promise((ok) => {
      this.rodando = true; const D = this.dado.map((d, i) => ({ d, f: this.sitioDado(i), ox: x + [-0.5, 1.0, 0.3][i] * S, oy: y - 3.6 * S, eje: [Math.random() - 0.5, Math.random() - 0.5, (Math.random() - 0.5) * 0.4], v: 11 + Math.random() * 5, g: 0 }));
      const alt = (k) => { const T = [0, 0.42, 0.68, 0.85, 1], H = [0, 0.55, 0.22, 0.06]; if (k < T[1]) return 1.9 * (1 - (k / T[1]) ** 2) + 0; for (let i = 1; i < 4; i++) if (k < T[i + 1]) { const u = (k - T[i]) / (T[i + 1] - T[i]); return H[i] * 4 * u * (1 - u); } return 0; };
      let golpe = 0; this.anima(1.35, (k) => {
        [0.42, 0.68, 0.85].forEach((g, i) => { if (k >= g && golpe === i) { golpe++; alGolpe(i); } });
        D.forEach((e, i) => { if ((uno && i) || !fin[i]) return; const q = Math.min(1, k * (i ? 1 : 0.96) + (k >= 1 ? 1 : 0)), m = sale(q); e.d.cambia(0, 0, mezcla(e.ox, e.f[0], m)); e.d.cambia(0, 1, mezcla(e.oy, e.f[1], m)); e.d.cambia(0, 2, e.f[2] + alt(q) * S); e.d.giro = M3.mul(M3.eje(e.eje, e.v * (1 - q) ** 1.6), fin[i]); }); if (k >= 1) { this.rodando = false; this.ponDados(); ok(); }
      });
    });
  }

  // Deja en la bandeja lo que ha salido, sin tirarlos
  fijaDados(n) { n.forEach((k, i) => { if (k && this.dado[i]) { this.dadosN[i] = k; this.dado[i].giro = cara(k, i * 0.7 + 0.3); } }); this.ponDados(); }

  // ---------- animación, cámara y paletas ----------
  anima(seg, f, espera_ = 0, id) { if (id) this.anims = this.anims.filter((a) => a.id !== id); const a = { t: -espera_, seg, f, id }; this.anims.push(a); return a; }
  paleta(id, seg = 0.9) { const a = { ...this.pal }, b = this.horaK === null ? plana(PALETAS[id]) : luzDeHora(this.horaK), de = this.paletaId; this.paletaId = id; if (this.sala && de !== id) this.sala.cambiaLuz(de, this.calmado ? 0 : seg); if (!this.tMat) { this.pal = b; return; } const ta = this.tinte, tb = this.tintes(id); if (!seg || this.calmado) { this.pal = b; this.tinte = tb; this.pintaMat(tb); return; } this.anima(seg, (k) => { const q = suave(k), o = {}; this.tinte = ta.map((v, i) => mezcla(v, tb[i], q)); this.pintaMat(this.tinte); for (const c in b) o[c] = b[c].map((v, i) => mezcla(a[c][i], v, q)); this.pal = o; }, 0, 'paleta').fijo = true; }
  // Colores de los materiales que cada paleta cambia (hierba menta, montañas lila...)
  tintes(id) { const t = PALETAS[id].tinte || {}; return Float32Array.from(this.matB.flatMap((m) => t[m.n] || m.c)); }
  pintaMat(c) { const gl = this.gl, n = MATS; for (let i = 0; i < c.length / 6; i++) for (let f = 0; f < 2; f++) for (let k = 0; k < 3; k++) this.matD[(f * n + i) * 4 + k] = c[i * 6 + f * 3 + k]; gl.activeTexture(gl.TEXTURE0 + UNIDAD.tMat); gl.bindTexture(gl.TEXTURE_2D, this.tMat); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, n, 4, gl.RGBA, gl.FLOAT, this.matD); }
  vuela(o, ya = false) { Object.assign(this.meta, o); this.limita(); if (ya) Object.assign(this.cam, this.meta); }
  limita() { const m = this.meta; m.pitch = Math.max(0.42, Math.min(1.42, m.pitch)); m.zoom = Math.max(0.30, Math.min(1.5, m.zoom)); const r = Math.hypot(m.x, m.y), k = 4.6 + Math.max(0, 1 - m.zoom) * 9; if (r > k) { m.x *= k / r; m.y *= k / r; } }
  // Distancia a la que la isla entera cabe en la zona libre [x, y, ancho, alto] en píxeles. Sin «ya», la cámara va hasta allí poco a poco
  encuadra(z = this.zonaPx, ya = !this.dist || this.calmado) {   // con la sala a la vista, encuadra también a la persona
    const w = this.canvas.clientWidth || 1, h = this.canvas.clientHeight || 1; this.zonaPx = z; const [x, y, a, b] = z || [0, 0, w, h], Z = [(x + a / 2) / w * 2 - 1, 1 - (y + b / 2) / h * 2, a / w, b / h]; if ((!this.conIslas && !this.islas) || this.tele) { this.colocaBalsa(); if (this.balsa) this.ponIslas(); }
    let P = []; for (let i = 0; i < 24; i++) { const t = i / 24 * 2 * Math.PI; P.push([5.05 * Math.cos(t), 4.95 * Math.sin(t), i < 12 ? 0.35 : 0]); }
    if (this.conIslas && this.J?.celdas && this.mapaN === MAPA.n) P = CRUCE.map(({ x, y }) => [x + Math.sign(x) * 0.18, y + Math.sign(y) * 0.12, y > 0 ? 0.35 : 0]);   // un mapa que no es redondo se encuadra por su contorno
    if (P.length > 60 && this.J.mur && !this.J.asalto) { const n = Math.max(...P.map((p) => p[1])); P.push([-1.7, n + 1.15, 0], [1.7, n + 1.15, 0]); }   // con «Murallas», mar libre para la flota de los lobos
    if (!this.conIslas || (this.tele && !this.sinBalsa)) { const [u, v] = this.bal, r = 0.95; P.push([u + r, v, 0], [u, v - r, 0], [u - r, v, 0]); }
    if (this.tele && this.sinBalsa) P = P.map(([x, y, z]) => [x * 0.93, y * 0.93, z]);   // siguiendo a quien juega, el mapa llena la pantalla
    let lo = 6, hi = 60; for (let i = 0; i < 16; i++) { const d = (lo + hi) / 2, V = this.vista(d, 0, 0.93, 0, 0, Z).VP, ok = P.every((p) => { const v = M4.por(V, p); return Math.abs(v[0] / v[3] - Z[0]) <= Z[2] && Math.abs(v[1] / v[3] - Z[1]) <= Z[3]; }); if (ok) hi = d; else lo = d; }
    this.zonaM = Z; this.distM = hi; if (ya) { this.zona = [...Z]; this.dist = hi; }
    const px = h / (2 * Math.tan(this.fov / 2) * hi); this.escM = Math.max(1.42, Math.min(2.0, 18 / (px * 0.141 * MAPA.f))); this.tokens(this.enCasa ? 1.35 : this.escM); this.pxU = px; if (this.sala && !this.sala.viaje) this.sala.encuadra(Z, ya || !this.sala.vista0);
  }
  vista(d, yaw, pitch, x, y, Z = this.zona, K = null) {   // K: campo de visión y altura del centro, si no son los del juego
    const w = this.canvas.clientWidth || 1, h = this.canvas.clientHeight || 1, c = Math.cos(pitch), z = K?.z || 0, t = [x, y, z], e = [x + d * c * Math.sin(yaw), y - d * c * Math.cos(yaw), z + d * Math.sin(pitch)], fov = K?.fov || 0.46; this.fov = fov; const n = Math.max(0.3, d * 0.12), f = K ? d + 420 : d + 70, V = M4.mira(e, t), P = M4.persp(fov, w / h, n, f, Z[0], Z[1]); return { VP: M4.mul(P, V), ojo: e, n, f };
  }

  // ---------- calidad y tamaños ----------
  async calidad(id) { if (id === this.nivel && this.P) return; this.nivel = id; this.escala = 1; this.tope = 1.1; this.desde = null; this.tieso = false; const P = this.P; await this.programas(); if (P) for (const k in P) this.gl.deleteProgram(P[k].p); this.reposa(); }
  ajusta(fuerza = false) {
    const gl = this.gl, N = NIVELES[this.nivel], cw = Math.max(1, this.canvas.clientWidth), ch = Math.max(1, this.canvas.clientHeight), dpr = Math.min(window.devicePixelRatio || 1, N.dpr), k = Math.min(1, Math.sqrt(N.px / (cw * ch * dpr * dpr))), W = Math.round(cw * dpr * k), H = Math.round(ch * dpr * k);
    if (this.canvas.width !== W || this.canvas.height !== H) { this.canvas.width = W; this.canvas.height = H; fuerza = true; } if (!fuerza) return;
    const w = Math.max(2, Math.round(W * this.escala)), h = Math.max(2, Math.round(H * this.escala)), R = (q) => [Math.max(2, Math.round(w * q)), Math.max(2, Math.round(h * q))]; [this.dP, this.dR, this.dN, ...(this.dB || [])].forEach((d) => suelta(gl, d));
    this.dP = destino(gl, w, h, { prof: true, ms: N.ms }); this.dR = destino(gl, ...R(N.refl), { prof: true }); this.dN = destino(gl, ...R(N.niebla)); this.dB = []; for (let i = 0, a = R(N.brillo || 0.5); i < 5 && a[1] > 5; i++, a = [Math.max(2, a[0] >> 1), Math.max(2, a[1] >> 1)]) this.dB.push(destino(gl, ...a)); this.nuevo = true; this.encuadra();
  }

  // ---------- fotograma ----------
  avanza(dt) {
    this.t += this.calmado ? dt * 0.35 : dt; const C = this.cam, M = this.meta, k = 1 - Math.exp(-dt * 7); for (const q in M) C[q] += (M[q] - C[q]) * k; if (this.zonaM) { const z = 1 - Math.exp(-dt * 3.2); this.zona = this.zona.map((v, i) => v + (this.zonaM[i] - v) * z); this.dist += (this.distM - this.dist) * z; } { const z = 1 - Math.exp(-dt * 6); this.desen += (this.desenMeta - this.desen) * z; this.velo += (this.veloMeta - this.velo) * z; }
    for (const a of [...this.anims]) { if (!this.anims.includes(a)) continue; a.t += dt; if (a.t < 0) continue; const q = Math.min(1, a.t / a.seg); a.f(q); if (q >= 1) this.anims = this.anims.filter((x) => x !== a); }
    this.sala?.avanza(dt); this.brinca(); this.sigueMano(dt); this.navegaMercantes(dt); this.avanzaVida(dt); if (this.revuelta) this.vuelca(); if (this.exSucio) this.vuelcaAnadidos();
    const t = this.t; this.rumbo.forEach(([x, y, a, b, w], i) => { const f = t * w + i * 1.7, l = this.barcos, X = x + a * Math.cos(f), Y = y + b * Math.sin(f); l.cambia(i, 0, X); l.cambia(i, 1, Y); l.cambia(i, 2, AGUA - 0.03 + 0.014 * Math.sin(t * 1.3 + i * 2)); l.cambia(i, 4, Math.atan2(b * Math.cos(f), -a * Math.sin(f)) + 0.05 * Math.sin(t * 0.8 + i)); });
    const g = this.cam.yaw + (this.deriva ? Math.sin(t * 0.06) * this.deriva : 0); this.apunta(g); this.carteles.forEach((l) => { for (let i = 0; i < l.n; i++) { const X = l.d[i * 12], Y = l.d[i * 12 + 1]; l.cambia(i, 4, g + Math.max(-0.4, Math.min(0.4, (this.ojo ? Math.atan2(this.ojo[0] - X, Y - this.ojo[1]) - g : 0)))); } });
  }
  apunta(yaw = this.cam.yaw) { const C = this.cam, V = this.sala ? this.sala.vista() : this.vista((this.dist || 20) * C.zoom, yaw, C.pitch, C.x, C.y); this.VP = V.VP; this.iVP = M4.inv(V.VP); this.ojo = V.ojo; return V; }   // cámara de este momento
  // La caja de sombras se ciñe a lo que hay que cubrir: la isla y, durante la partida, las islas de las fichas
  cajaSol(sol) {
    const V = M4.mira([sol[0] * 14, sol[1] * 14, sol[2] * 14], [0, 0, 0], Math.abs(sol[2]) > 0.98 ? [0, 1, 0] : [0, 0, 1]), a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9];
    for (const p of this.sala && !this.sala.sinSombra ? HITOS_CASA : this.hitos) for (let i = 0; i < 3; i++) { const v = V[i] * p[0] + V[4 + i] * p[1] + V[8 + i] * p[2] + V[12 + i]; if (v < a[i]) a[i] = v; if (v > b[i]) b[i] = v; }
    const hx = (b[0] - a[0]) / 2 + 0.06, hy = (b[1] - a[1]) / 2 + 0.06, n = -b[2] - 3, f = -a[2] + 0.6, SVP = M4.mul(M4.orto(hx, hy, n, f), V), t = 2 * Math.max(hx, hy) / this.som.n; SVP[12] -= (a[0] + b[0]) / 2 / hx; SVP[13] -= (a[1] + b[1]) / 2 / hy;
    return { SVP, tx: 6.2 / hx / 2048, ty: 6.2 / hy / 2048, kz: 15 / (f - n) * Math.max(1, t / 0.0121) };   // tx, ty: 0,006 unidades del mundo en la textura; kz: escala de la profundidad
  }
  datos() {
    const M = this.marco, p = this.pal, C = this.cam, W = this.dP.w, H = this.dP.h, yaw = C.yaw + (this.deriva ? Math.sin(this.t * 0.06) * this.deriva : 0), V = this.apunta(yaw), K = this.sala, U = K?.luz(p), w = K ? K.peso : 0, sol = U ? U.sol : p.sol, solC = U ? U.solC : p.solC, haz = p.haz[0] * (1 - w);
    const { SVP, tx, ty, kz } = this.cajaSol(sol), a = this.t * 0.30, f = this.info.faro, rot = [Math.cos(a), Math.sin(a)], hz = nor([rot[0], rot[1], -0.115]), v = nor([-sol[0], -sol[1], 0]), lado = v[0] * Math.cos(yaw) + v[1] * Math.sin(yaw);
    M.set(V.VP, 0); M.set(SVP, 16); M.set(this.iVP, 32); this.SVP = SVP; let o = 48; const w4 = (x, w = 0) => { M[o] = x[0]; M[o + 1] = x[1]; M[o + 2] = x[2]; M[o + 3] = w; o += 4; };
    w4(V.ojo); w4(sol, V.n); w4(solC, V.f); w4(p.cenit, this.islas ? 4.2 : 0); w4(p.medio, p.amb[0]); w4(p.horizonte); w4(p.rebote); w4(p.borde, p.bordeF[0]); w4(p.niebla, mezcla(p.nieblaD[0], 1, w)); w4(p.aguaS, mezcla(p.nieblaB[0], U ? U.niebla : 0, w)); w4(p.aguaP, p.caus[0]); w4([f[0], f[1], f[2] + 0.92], kz); w4(hz); w4([1 * haz, 0.80 * haz, 0.50 * haz], p.estrellas[0]); w4([W, H, 1 / W], 1 / H); w4([this.t, p.lamp[0], tx], ty); M.set(this.fxE || this.fx, o); o += 12; w4([AGUA, this.luzL, this.costaL], lado * 0.9); M.set(this.losas, o); o += 256;
    w4([w, K ? K.radio : 1e4, mezcla(3.4, 31, w)], mezcla(0.95, 0.012, w)); w4(U ? U.amb : [0, 0, 0], K ? K.borra : 0); FOCO.forEach((f) => w4(f, f[3])); [0, 1, 2].forEach((i) => w4(U ? U.focos[i] : [0, 0, 0]));
    const gl = this.gl; gl.bindBuffer(gl.UNIFORM_BUFFER, this.ubo); gl.bufferSubData(gl.UNIFORM_BUFFER, 0, M);
  }
  ata(u, tex, samp = null, tipo) { const gl = this.gl; gl.activeTexture(gl.TEXTURE0 + UNIDAD[u]); gl.bindTexture(tipo || gl.TEXTURE_2D, tex); gl.bindSampler(UNIDAD[u], samp); }
  pant(P, d, w, h) { const gl = this.gl; gl.bindFramebuffer(gl.FRAMEBUFFER, d); gl.viewport(0, 0, w, h); gl.useProgram(P.p); gl.bindVertexArray(this.vacio); gl.drawArrays(gl.TRIANGLES, 0, 3); }
  dibuja() {
    const gl = this.gl, P = this.P, N = NIVELES[this.nivel], fx = this.fxE = N.sin ? this.fx.map((v, i) => (N.sin.includes(i) ? 0 : v)) : this.fx; if (!P || gl.isContextLost()) return; this.ajusta(); this.datos(); this.cuenta = 0; const K = this.sala, C = K ? 'C' : '', lotes = K ? [...this.lotes.filter((l) => !this.enCasa || !this.ajenos.has(l)), ...K.lotes.filter((l) => !l.oculto)] : this.lotes;
    gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.depthFunc(gl.LEQUAL); gl.colorMask(true, true, true, true); this.ata('tRuido', this.tRuido, null, gl.TEXTURE_3D); this.ata('tMat', this.tMat); this.ata('tCosta', this.tCosta);
    if (this.manchasSucias) this.pintaManchas(); this.ata('tLuz', this.tLuz.tex);
    // sombras del sol
    this.ata('tSombra', null); this.ata('tSombraZ', null); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); const T = this.turnos(lotes, N, K); if (T.sombra) this.sombras(lotes, N, K, T);
    this.ata('tSombra', this.som.tex, this.sampC); this.ata('tSombraZ', this.som.tex, this.sampZ);
    // 7. reflejo plano: la escena espejada respecto al nivel del mar
    this.ata('tReflejo', null); gl.clearColor(0, 0, 0, 0); if (fx[6] > 0.5 && T.reflejo) { gl.bindFramebuffer(gl.FRAMEBUFFER, this.dR.fb); gl.viewport(0, 0, this.dR.w, this.dR.h); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.useProgram(P['espejo' + C].p); for (const l of this.quieta.orden) if (l.espejo && this.seVe(l, true)) l.dibuja(P['espejo' + C]); } this.ata('tReflejo', this.dR.tex);
    // escena principal
    this.ata('tCol', null); this.ata('tProf', null); gl.bindFramebuffer(gl.FRAMEBUFFER, this.dP.fm || this.dP.fb); gl.viewport(0, 0, this.dP.w, this.dP.h); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.useProgram(P['solido' + C].p); for (const l of this.quieta.orden) if (this.seVe(l)) l.dibuja(P['solido' + C], l.veg ? N.veg : 1);
    gl.useProgram(P['agua' + C].p); gl.bindVertexArray(this.mar.vao); gl.drawElements(gl.TRIANGLES, K && K.radio < 6 ? 1320 : this.mar.n, gl.UNSIGNED_SHORT, 0); gl.depthMask(false); gl.useProgram(P.cielo.p); gl.bindVertexArray(this.vacio); gl.drawArrays(gl.TRIANGLES, 0, 3); resuelve(gl, this.dP); gl.disable(gl.DEPTH_TEST);
    this.ata('tCol', this.dP.tex); this.ata('tProf', this.dP.prof);
    // 10. niebla volumétrica   11. resplandor
    this.ata('tNie', null); if (fx[9] > 0.5 && T.niebla) this.pant(P.niebla, this.dN.fb, this.dN.w, this.dN.h); this.ata('tNie', this.dN.tex); this.ata('tBri', null);
    if (fx[10] > 0.5) { const B = this.dB, u = P.brillo.u.uP; gl.useProgram(P.brillo.p); B.forEach((d, i) => { const s = i ? B[i - 1] : this.dP; this.ata('tA', s.tex); gl.useProgram(P.brillo.p); gl.uniform4f(u, 1 / s.w, 1 / s.h, i ? 0 : 1, 1.15 / this.pal.exp[0]); this.pant(P.brillo, d.fb, d.w, d.h); }); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); for (let i = B.length - 1; i > 0; i--) { this.ata('tA', B[i].tex); gl.uniform4f(u, 1 / B[i].w, 1 / B[i].h, 2, 0.85); this.pant(P.brillo, B[i - 1].fb, B[i - 1].w, B[i - 1].h); } gl.disable(gl.BLEND); this.ata('tBri', B[0].tex); }
    // 9. contorno, 12. tono y salida
    const p = this.pal, U = P.final.u; gl.useProgram(P.final.p); gl.uniform4f(U.uAcab, p.exp[0], p.sat[0], p.contraste[0], Math.max(1, this.dP.h / 760)); gl.uniform3fv(U.uSomT, p.sombraT); gl.uniform3fv(U.uLuzT, p.luzT); gl.uniform4f(U.uDesen, this.desen > 0.3 ? this.desen * this.dP.h / 900 : 0, this.velo, K ? K.foco : 0, K && K.peso > 0.5 && N.ms ? 8.5 * this.dP.h / 900 : 0); gl.uniform3fv(U.uVelo, this.veloC); this.pant(P.final, null, this.canvas.width, this.canvas.height);
    if (this.cartas?.length) this.dibujaCartas(); this.ata('tCol', null); this.ata('tProf', null);
  }
  // Qué hay que rehacer en esta imagen. Con la cámara quieta y sin nada en marcha, las sombras y el reflejo se hacen en una y la niebla en la siguiente: no se nota y ahorra mucho.
  // En cuanto algo cambia o se mueve la cámara, se rehace todo en cada imagen. En la casa del inicio, siempre
  turnos(lotes, N, K) {
    const q = this.cuadro++, Q = (this.quieta ||= { vp: null, svp: null, fx: null, losas: new Float32Array(256), L: [] }), lejos = (a, b, e) => { if (!a) return true; for (let i = 0; i < 16; i++) if (Math.abs(a[i] - b[i]) > e) return true; return false; };
    const camara = lejos(Q.vp, this.VP, 1e-4), sol = lejos(Q.svp, this.SVP, 0); let algo = this.nuevo || !!K || this.anims.length > 0 || !Q.fx || this.fxE.some((v, i) => v !== Q.fx[i]), suelo = false;
    for (let i = 0; i < 256; i++) if (Q.losas[i] !== this.losas[i]) { suelo = true; break; } if (suelo) Q.losas.set(this.losas);
    if (Q.L.length !== lotes.length || lotes.some((l, i) => l !== Q.L[i])) { algo = true; Q.L = [...lotes]; const suelo = (l) => l.nombre?.startsWith('losa'); Q.orden = K ? lotes : [...lotes.filter((l) => !suelo(l)), ...lotes.filter(suelo)]; }   // el terreno, al final: así no se pinta el suelo que tapan los árboles y las casas
    for (const l of lotes) if (l.verT !== l.ver || l.nT !== l.n) { if (l.verT !== undefined) { l.vivo = q + 40; if (l !== this.barcos && !l.leve) algo = true; } l.verT = l.ver; l.nT = l.n; }
    if (camara) Q.vp = Array.from(this.VP); if (sol) Q.svp = Array.from(this.SVP); Q.fx = Float32Array.from(this.fxE); Q.suelo = suelo; const todo = algo || suelo || sol, par = q % 2 === 0, nuevo = this.nuevo; this.nuevo = false; if (nuevo) this.som.L = null;
    return { sombra: nuevo || (N.cada ? q % N.cada === 0 : todo || par), reflejo: todo || camara || par, niebla: todo || camara || !par, entera: !!K || sol || suelo };
  }
  // Dos capas: lo que está quieto se guarda aparte y solo se rehace si cambia; encima va lo que se mece o se mueve
  sombras(lotes, N, K, T) {
    const gl = this.gl, P = this.P.prof, S = this.som, q = this.cuadro - 1, pinta = (d, L, limpia) => { gl.bindFramebuffer(gl.FRAMEBUFFER, d.fb); gl.viewport(0, 0, S.n, S.n); if (limpia) gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 2); gl.useProgram(P.p); for (const l of L) l.dibuja(P, l.veg ? N.veg : 1); gl.disable(gl.POLYGON_OFFSET_FILL); };
    const L = lotes.filter((l) => l.sombra && l.n && !(l.m.casa && K?.sinSombra)); if (T.entera) { S.L = null; return pinta(S, L, true); }
    const quietos = L.filter((l) => !l.inquieto && !(l.vivo > q)), otros = L.filter((l) => l.inquieto || l.vivo > q), F = S.L;
    if (!F || F.length !== quietos.length || quietos.some((l, i) => F[i][0] !== l || F[i][1] !== l.ver || F[i][2] !== l.n)) { pinta(S.fija, quietos, true); S.L = quietos.map((l) => [l, l.ver, l.n]); }
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, S.fija.fb); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, S.fb); gl.blitFramebuffer(0, 0, S.n, S.n, 0, 0, S.n, S.n, gl.DEPTH_BUFFER_BIT, gl.NEAREST); pinta(S, otros, false);
  }
  // ¿Cae algo de este lote dentro de la imagen? Con «espejo», mira dónde está su reflejo
  seVe(l, espejo) {
    if (this.sala || this.quieta?.suelo || !l.n) return true; const [a, b] = l.caja, M = this.VP, z0 = espejo ? 2 * AGUA - b[2] : a[2], z1 = espejo ? 2 * AGUA - a[2] : b[2], F = [0, 0, 0, 0, 0];
    for (let i = 0; i < 8; i++) { const x = i & 1 ? b[0] : a[0], y = i & 2 ? b[1] : a[1], z = i & 4 ? z1 : z0, X = M[0] * x + M[4] * y + M[8] * z + M[12], Y = M[1] * x + M[5] * y + M[9] * z + M[13], W = M[3] * x + M[7] * y + M[11] * z + M[15]; if (X < -W) F[0]++; if (X > W) F[1]++; if (Y < -W) F[2]++; if (Y > W) F[3]++; if (W < 0) F[4]++; }
    return !F.includes(8);
  }
  pintaManchas() {
    const gl = this.gl, d = this.tLuz, P = this.P.mancha; this.manchasSucias = false; this.ata('tLuz', null); gl.disable(gl.DEPTH_TEST); gl.bindFramebuffer(gl.FRAMEBUFFER, d.fb); gl.viewport(0, 0, d.w, d.h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.useProgram(P.p); gl.uniform1f(P.u.uL, this.luzL);
    gl.bindVertexArray(this.man.vao); gl.bindBuffer(gl.ARRAY_BUFFER, this.man.buf); gl.bufferData(gl.ARRAY_BUFFER, this.manchas, gl.DYNAMIC_DRAW); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.manchas.length / 8); gl.disable(gl.BLEND);
  }

  // ---------- cartas en relieve (galería) ----------
  cartaGL() {   // rejilla con esquinas redondeadas: cara desplazada, canto y dorso
    const gl = this.gl, nx = 84, ny = 118, V = [], I = [], r = 0.136, at = (i, j) => j * (nx + 1) + i;
    const red = (x, y) => { const a = 1 - r, b = 1 - r / 1.4, u = (Math.abs(x) - a) / r, v = (Math.abs(y) - b) / (r / 1.4); if (u <= 0 || v <= 0) return [x, y]; return [Math.sign(x) * (a + r * u * Math.sqrt(1 - v * v / 2)), Math.sign(y) * (b + r / 1.4 * v * Math.sqrt(1 - u * u / 2))]; };
    for (let z = 1; z >= 0; z--) for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) V.push(...red(i / nx * 2 - 1, j / ny * 2 - 1), z); const D = (nx + 1) * (ny + 1);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) I.push(at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j), at(i + 1, j + 1), at(i, j + 1)); const q = (a, b) => I.push(a, b, b + D, a, b + D, a + D); for (let i = 0; i < nx; i++) { q(at(i, 0), at(i + 1, 0)); q(at(i, ny), at(i + 1, ny)); } for (let j = 0; j < ny; j++) { q(at(0, j), at(0, j + 1)); q(at(nx, j), at(nx, j + 1)); }
    for (let j = 0; j < ny; j += 2) for (let i = 0; i < nx; i += 2) I.push(D + at(i, j), D + at(i + 2, j), D + at(i + 2, j + 2), D + at(i, j), D + at(i + 2, j + 2), D + at(i, j + 2));
    this.car = { vao: gl.createVertexArray(), n: I.length }; gl.bindVertexArray(this.car.vao); const b = gl.createBuffer(), e = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(V), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, e); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(I), gl.STATIC_DRAW); gl.bindVertexArray(null); this.texC = {};
  }
  async texturaCarta(base, n) { if (!this.texC[n]) this.texC[n] = (async () => { const c = async (u) => { const r = await fetch(u); if (!r.ok) throw new Error(`No se pudo leer ${u} (${r.status})`); const i = new Image(), o = URL.createObjectURL(await r.blob()); i.src = o; try { await i.decode(); } finally { URL.revokeObjectURL(o); } return i; },   // como blob: así vale también dentro de un marco aislado
    f = n.replace('ñ', 'n'), [a, b] = await Promise.all([c(`${base}cartas/${f}.webp`), c(`${base}cartas/${f}_n.webp`)]); return { c: imagen(this.gl, a), n: imagen(this.gl, b) }; })().catch((e) => { delete this.texC[n]; throw e; }); return this.texC[n]; }
  // cartas: [{ tex, dorso, rect: [x, y, w, h] en píxeles de pantalla, rx, ry, op }]
  dibujaCartas() {
    const gl = this.gl, P = this.P, k = this.canvas.width / this.canvas.clientWidth; for (const c of this.cartas) {
      if (!c.tex) continue; const [x, y, w, h] = c.rect, W = Math.round(w * k), H = Math.round(h * k); if (W < 8 || H < 8) continue; if (!this.dC || this.dC.w !== W || this.dC.h !== H) { suelta(gl, this.dC); this.dC = destino(gl, W, H, { prof: true, ms: 4 }); }
      const d = 7, fv = 2 * Math.atan(1.62 / d), V = M4.mul(M4.persp(fv, W / H, 1, 20), M4.mira([0, 0, d], [0, 0, 0], [0, 1, 0])), R = M3.mul(M3.eje([0, 1, 0], c.ry), M3.eje([1, 0, 0], c.rx)), U = P.carta.u, s = this.pal.solC, m = Math.max(...s), q = [0, 1, 2].map((i) => 0.72 + 0.28 * s[i] / m);
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.dC.fm || this.dC.fb); gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.useProgram(P.carta.p); this.ata('tC', c.tex.c); this.ata('tN', c.tex.n); this.ata('tD', (c.dorso || c.tex).c); gl.uniformMatrix4fv(U.uM, false, M4.comp(R, [0, 0, 0], c.s || 1.08)); gl.uniformMatrix4fv(U.uCVP, false, V); gl.uniform1f(U.uAlto, c.alto ?? 0.34); gl.uniform3f(U.uOjoC, 0, 0, d); gl.uniform3f(U.uLuzC, -2.6, 3.4, 5.2); gl.uniform4f(U.uTono, q[0], q[1], q[2], 1);
      gl.bindVertexArray(this.car.vao); gl.drawElements(gl.TRIANGLES, this.car.n, gl.UNSIGNED_SHORT, 0); gl.depthMask(false); gl.disable(gl.DEPTH_TEST); this.dC.fm && resuelve(gl, this.dC); this.ata('tA', this.dC.tex); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(Math.round(x * k), Math.round(this.canvas.height - (y + h) * k), W, H); gl.useProgram(P.pega.p); gl.bindVertexArray(this.vacio); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.BLEND);
    }
  }
  // Ajusta sola la resolución para que vaya fluido. Si no basta, devuelve el nivel de calidad al que conviene pasar.
  // base: lo que tarda la pantalla en pedir cada imagen sin dibujar nada (16,7 ms a 60 por segundo; 33 con ahorro de batería)
  // Lo que tarda de verdad esta gráfica en dibujar una imagen, en milisegundos. Se espera a que acabe, leyendo un punto
  tarda(n = 4) {
    const gl = this.gl, p = new Uint8Array(4), L = [], una = () => { const t = performance.now(); this.nuevo = true; this.dibuja(); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, p); return performance.now() - t; };
    una(); for (let i = 0; i < n; i++) { L.push(una()); if (L[i] > 150) break; } return Math.min(...L);
  }
  reposa(ms = 700) { this.med = this.frames = this.lapso = 0; this.calma = ms; }
  regula(ms) {
    if ((this.calma = (this.calma || 0) - ms) > 0) return; this.med = this.med ? this.med * 0.9 + ms * 0.1 : ms; this.frames++; this.lapso += ms; if (this.frames < 40 && !(this.frames > 4 && this.lapso > 2000)) return;
    if (this.base && this.med < this.base * 0.9) this.base = Math.max(6, this.med);   // la medida del arranque pudo salir alta, con todo cargándose
    const m = this.med, s = this.escala, L = Object.keys(NIVELES), i = L.indexOf(this.nivel), base = this.base || 16.7, lento = Math.max(24, base * 1.35), agil = Math.max(18, base * 1.1), otra = () => { this.frames = this.lapso = 0; }, pon = (e) => { this.escala = e; this.ajusta(true); this.reposa(250); };
    const B = this.bajada; if (B && B.a === this.nivel) { this.bajada = null; if (m > B.m * 0.9 && m <= 55) { this.rendido = true; return B.de; } }   // tampoco sirvió bajar de nivel: el freno no es la imagen, así que se deja como estaba
    if (m > 55 && i < 2) return 'baja'; if (m > 110 && i === 2) return 'minima';
    if (i === 3 && (m < 320 || s < 1)) return otra();   // en el nivel mínimo la imagen ya va justa: no se reduce más salvo que sea imposible
    if (m > lento && !this.tieso && !this.rendido) {
      if (s > 0.56) { this.desde = this.desde || { m, s }; this.tope = s; return pon(Math.max(0.55, s * Math.max(0.6, Math.min(0.9, Math.sqrt(base * 1.1 / m))))); }
      const d = this.desde; this.desde = null; if (d && m > d.m * 0.88) { if (i < 2) { this.bajada = { de: this.nivel, a: L[i + 1], m }; return L[i + 1]; } this.tieso = true; return pon(d.s); }   // con menos puntos no va mejor: pesan las piezas y las sombras, y eso lo alivia el nivel siguiente
      if (m > lento * 1.25 && i < 2) return L[i + 1]; if (m > 60 && i === 2) return 'minima';
    } else if (m < lento) this.desde = null;
    if (m < agil && s < 1) { if (this.frames < 200) return; if (s + 0.08 < (this.tope || 1.1)) return pon(Math.min(1, s + 0.08)); } otra();
  }
}

// Los modelos viajan como texto en base64: un archivo binario no llegaría a quien abra la página con un enlace público
const deBase64 = (b) => { const s = atob(new TextDecoder().decode(b)), n = s.length, o = new Uint8Array(n); for (let i = 0; i < n; i++) o[i] = s.charCodeAt(i); return o.buffer; };
const espera = (ms = 0) => new Promise((r) => setTimeout(r, ms));
const plana = (p) => { const o = {}; for (const k in p) if (!['ui', 'n', 'd', 'muestra', 'tinte'].includes(k)) o[k] = Array.isArray(p[k]) ? [...p[k]] : [p[k]]; return o; };
// Giro que deja la cara n hacia arriba
function cara(n, g) { const h = Math.PI / 2, R = { 1: M3.id(), 6: M3.eje([1, 0, 0], Math.PI), 2: M3.eje([1, 0, 0], -h), 5: M3.eje([1, 0, 0], h), 3: M3.eje([0, 1, 0], -h), 4: M3.eje([0, 1, 0], h) }[n]; return M3.mul(M3.eje([0, 0, 1], g), R); }
Object.assign(Escena.prototype, ISLAS, ANADIDOS, CAUCES, NAVEGA, MERCANTE, VIDA);
export { cara };
