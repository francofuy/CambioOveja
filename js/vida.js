// La isla se mueve con la partida: los terrenos trabajan cuando sale su número, el ladrón va andando, las casas se levantan con andamio, el final se celebra y la luz avanza con los puntos.
// Todo es adorno: nadie espera por ello más de lo que ya esperaba, y se puede cortar en cualquier momento.
import { M3 } from './gl.js';
import { HEX, CRUCE, MAPA } from './mapas.js';
import { PALETAS, EQUIPOS } from './paletas.js';
import { copia, mezcla, suave, LIBRE, SUELO } from './islas.js';
import { Malla, empaqueta } from './malla.js';
const az = (a = 1, b = 0) => b + Math.random() * (a - b), rebota = (k) => { const c = 1.70158; return 1 + (c + 1) * (k - 1) ** 3 + c * (k - 1) ** 2; }, inclina = (e, a) => M3.eje(e === 'x' ? [1, 0, 0] : [0, 1, 0], a), CORTE = Symbol('corte');
const CUANTAS = { alta: 1, media: 0.75, baja: 0.5, minima: 0.3 }, GENTE = 0.50, SE_ALZA = new Set(['poblado', 'ciudad', 'atarazana']);   // partículas según la calidad; tamaño de quien trabaja; lo que lleva andamio

// ---------- modelos: pocos y sencillos, hechos aquí mismo ----------
function modelos(E) {
  const base = (n) => E.info.materiales.find((m) => m.n === n), mate = (n, c1, c2, o = {}) => ({ n, c1, c2, e: 12, r: [0.7, 0.95], b: 0.8, be: 40, m: 0, t: 0, em: [0, 0, 0], q: 0, ...o });
  const L = [...['equipo', 'madera', 'tronco', 'cromo', 'piedra', 'oro', 'marca'].map(base), mate('algodon', [0.62, 0.60, 0.57], [0.86, 0.85, 0.82], { b: 1.1, t: 0.3 }), mate('piel', [0.55, 0.30, 0.18], [0.66, 0.38, 0.24]), mate('gris', [0.16, 0.18, 0.21], [0.26, 0.29, 0.33]), mate('polvo', [0.30, 0.22, 0.14], [0.45, 0.34, 0.22]), mate('noche', [0.01, 0.01, 0.015], [0.02, 0.02, 0.03])];
  const M = {}, m = (k, f) => f((M['v_' + k] = new Malla())), p = 0.5, palo = (a, A, B, r = 0.028) => a.tubo(A, B, r, r, 'tronco', 6), tabla = (a, h) => { for (const s of [-1, 1]) { a.caja([0, s * p, h], [p + 0.10, 0.10, 0.022], 'madera'); a.caja([s * p, 0, h - 0.045], [0.10, p + 0.06, 0.022], 'madera'); } };
  m('vecino', (a) => a.tubo([0, 0, 0], [0, 0, 0.62], 0.25, 0.13, 'equipo', 12).bola([0, 0, 0.76], 0.17, 'piel', 12).tubo([0, 0, 0.83], [0, 0, 0.86], 0.25, 0.25, 'madera', 12).tubo([0, 0, 0.86], [0, 0, 1.02], 0.16, 0.10, 'madera', 12).bola([0.17, -0.12, 0.42], 0.065, 'piel', 6).bola([0.17, 0.12, 0.42], 0.065, 'piel', 6).bola([0.15, -0.06, 0.79], 0.022, 'noche', 6).bola([0.15, 0.06, 0.79], 0.022, 'noche', 6));
  m('martillo', (a) => a.tubo([0, 0, 0], [0.42, 0, 0], 0.03, 0.03, 'madera', 6).caja([0.42, 0, 0], [0.06, 0.06, 0.13], 'cromo')); m('copo', (a) => a.bola([0, 0, 0], 0.5, 'algodon', 8, { abolla: 0.5 })); m('mota', (a) => a.bola([0, 0, 0], 0.5, 'polvo', 8, { abolla: 0.4 })); m('paja', (a) => a.caja([0, 0, 0], [0.5, 0.09, 0.09], 'oro')); m('astilla', (a) => a.caja([0, 0, 0], [0.5, 0.16, 0.10], 'madera')); m('chispa', (a) => a.bola([0, 0, 0], 0.5, 'marca', 6)); m('papel', (a) => a.caja([0, 0, 0], [0.5, 0.32, 0.05], 'equipo'));
  m('vagoneta', (a) => { a.caja([0, 0, 0.42], [0.42, 0.28, 0.20], 'madera').caja([0, 0, 0.64], [0.45, 0.31, 0.03], 'cromo').caja([0, 0, 0.20], [0.40, 0.18, 0.03], 'gris'); for (const x of [-0.25, 0.25]) for (const s of [-1, 1]) a.tubo([x, s * 0.22, 0.13], [x, s * 0.30, 0.13], 0.13, 0.13, 'cromo', 12); [[-0.2, 0.05, 0.16], [0.16, -0.08, 0.19], [0.02, 0.12, 0.15], [-0.05, -0.14, 0.14], [0.27, 0.12, 0.13]].forEach(([x, y, r], i) => a.bola([x, y, 0.68], r, i % 2 ? 'piedra' : 'cromo', 6)); });
  m('andamio_1', (a) => { for (const x of [-1, 1]) for (const y of [-1, 1]) palo(a, [x * p, y * p, 0], [x * p, y * p, 1.35]); tabla(a, 0.42); }); m('andamio_2', (a) => { tabla(a, 0.92); palo(a, [-p, -p, 0.1], [p, -p, 0.86]); palo(a, [p, p, 0.1], [-p, p, 0.86]); palo(a, [-p, p, 0.1], [-p, -p, 0.86]); });
  E.suma('vida', ...empaqueta(M, L));
}

// ---------- la hora ----------
const plana = (p) => { const o = {}; for (const c in p) if (!['ui', 'n', 'd', 'muestra', 'tinte'].includes(c)) o[c] = [].concat(p[c]); return o; }, { brasa: B, mediodia: M, faro: N } = PALETAS;
const HORAS = [[0, { ...B, sol: [0.72, -0.30, 0.55], solC: [6.2, 4.3, 3.0], cenit: [0.20, 0.27, 0.48], medio: [0.52, 0.44, 0.54], horizonte: [1.0, 0.66, 0.50], aguaS: [0.10, 0.46, 0.54], niebla: [0.92, 0.70, 0.60], nieblaB: 0.022 }], [0.36, M], [0.66, B], [0.76, { ...B, solC: [4.2, 2.2, 1.3], cenit: [0.07, 0.08, 0.22], medio: [0.26, 0.20, 0.32], lamp: 1.7, exp: 0.66 }], [0.90, N], [1, N]].map(([k, p]) => [k, plana(p)]);   // de 0, el amanecer, a 1, la noche cerrada
export function luzDeHora(k) {
  let i = 0; while (i < HORAS.length - 2 && k > HORAS[i + 1][0]) i++; const [t0, a] = HORAS[i], [t1, b] = HORAS[i + 1], u = suave(Math.max(0, Math.min(1, (k - t0) / (t1 - t0)))), P = {}; for (const c in b) P[c] = b[c].map((v, e) => mezcla(a[c][e], v, u)); if (k < 0.36) { const m = Math.sin(Math.PI * k / 0.36); P.exp[0] *= 1 - 0.17 * m; P.nieblaB[0] *= 1 - 0.4 * m; } const l = Math.hypot(...P.sol); P.sol = P.sol.map((v) => v / l); return P;
}

export const VIDA = {
  montaVida() { modelos(this); this.vd = { pasos: [], hilos: new Set(), p: [], L: {}, ocupa: new Set(), alt: new Map() }; },
  vive() { return !!this.vd && this.vida !== false && !this.calmado && !this.enCasa; },
  suena(q, x) { this.oye?.(q, x); },
  // Con k de 0 a 1, la luz es la de esa hora; con null, la de la paleta. El sol se mueve a pasitos: así las sombras no se rehacen en cada imagen
  hora(k, seg = 5) {
    this.horaK = k; if (this.anims.some((a) => a.id === 'paleta')) { this.tinte = this.tintes(this.paletaId); this.pintaMat(this.tinte); } const a = { ...this.pal }, b = k === null ? plana(PALETAS[this.paletaId]) : luzDeHora(k); let n = 0;
    if (!seg || this.calmado) { this.anims = this.anims.filter((x) => x.id !== 'paleta'); this.pal = b; this.avisos(); return; }
    this.anima(seg, (u) => { const q = suave(u), o = {}; for (const c in b) o[c] = b[c].map((v, i) => mezcla(a[c][i], v, q)); if (u < 1 && n++ % 5) o.sol = this.pal.sol; else { const l = Math.hypot(...o.sol); o.sol = o.sol.map((v) => v / l); } this.pal = o; if (u >= 1) this.avisos(); }, 0, 'paleta').fijo = true;
  },

  // ---------- hilos: cada escena corre con el suyo y se corta entera, sin dejar nada a medias ----------
  corre(f) {
    const V = this.vd, H = { roto: false, fin: [], alFin: (g) => H.fin.push(g), lote: (m, o) => { const l = this.lote(m, 1, o); l.leve = true; H.fin.push(() => { const i = this.lotes.indexOf(l); if (i >= 0) this.lotes.splice(i, 1); l.borra(); }); return l; }, anda: (seg, g = () => {}) => new Promise((si, no) => { if (H.roto) return no(CORTE); V.pasos.push({ H, t: 0, seg, f: g, si, no }); }) };
    V.hilos.add(H); (async () => { try { await f(H); } catch (e) { if (e !== CORTE) console.warn(e); } finally { this.corta(H); } })(); return H;
  },
  corta(H) { if (!H || H.roto) return; const V = this.vd; H.roto = true; V.pasos = V.pasos.filter((p) => { if (p.H === H) p.no(CORTE); return p.H !== H; }); V.hilos.delete(H); while (H.fin.length) H.fin.pop()(); },
  limpiaVida() { const V = this.vd; if (!V) return; [...V.hilos].forEach((H) => this.corta(H)); V.p = []; for (const k in V.L) { V.L[k].vacia(); V.L[k].sucio = true; } V.ocupa.clear(); V.alt.clear(); },
  avanzaVida(dt) {
    const V = this.vd; if (!V) return; for (const p of [...V.pasos]) { if (p.H.roto) continue; p.t += dt; const k = Math.min(1, p.t / p.seg); p.f(k, dt); if (k >= 1 && !p.H.roto) { V.pasos.splice(V.pasos.indexOf(p), 1); p.si(); } }
    if (!V.p.length && !V.con) return; for (const k in V.L) V.L[k].vacia(); const L = V.p; V.p = [];
    const siguen = L.filter((p) => { if ((p.t += dt) >= p.vida) { p.fin?.(p); return false; } const r = Math.exp(-p.roce * dt); p.vx *= r; p.vy *= r; p.vz = p.vz * r - p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.giro += p.vg * dt; if (p.piso !== null && p.z < p.piso) { p.z = p.piso; p.vz *= -0.35; p.vx *= 0.6; p.vy *= 0.6; } p.rastro?.(p); return true; }); V.p = siguen.concat(V.p); V.con = V.p.length > 0;
    for (const p of V.p) { const k = p.t / p.vida, s = p.s * Math.min(1, k / p.crece) * (1 - k ** 3); if (s > 0) (V.L[p.m] ||= Object.assign(this.lote('v_' + p.m, 64, { sombra: false, espejo: p.m === 'chispa' }), { leve: true })).mete(copia(p.x, p.y, p.z, s, p.giro, LIBRE, 0, 0.3, p.c, p.a)); } for (const k in V.L) V.L[k].sucio = true;
  },
  echa(m, o) { const V = this.vd; if (V.p.length < 900) V.p.push({ m, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, g: 0, roce: 0, vida: 1, s: 0.1, giro: az(6), vg: 0, c: [0, 0, 0], a: 0, t: 0, piso: null, crece: 0.18, ...o }); },
  polvo(x, y, z, n = 8, m = 'mota', s = 0.07, f = 0.35) { const F = MAPA.f; n = Math.max(1, Math.round(n * CUANTAS[this.nivel])); for (let i = 0; i < n; i++) { const a = az(6.28), v = az(f, f * 0.4) * F; this.echa(m, { x, y, z, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: az(0.5, 0.1) * f, g: m === 'copo' ? -0.05 : 0.5, roce: 1.8, vida: az(1.1, 0.6), s: az(s * 1.3, s * 0.6) * F, vg: az(3, -3) }); } },
  // Altura del suelo en cualquier punto del tablero; se recuerda, porque medirla cuesta
  alto(x, y) { const A = this.vd.alt, c = Math.round(x * 16) * 4096 + Math.round(y * 16); if (A.has(c)) return A.get(c); let m = 0, d = 1e9; HEX.forEach((h, i) => { const e = Math.hypot(h.x - x, h.y - y); if (e < d) { d = e; m = i; } }); let z = d > 0.98 * MAPA.f || !this.puestas?.[m] ? SUELO : this.suelda(m, x, y); z = Number.isFinite(z) ? Math.max(SUELO, z) : SUELO; A.set(c, z); return z; },
  obrero(H, c, m = 'vecino') { const l = H.lote('v_' + m); return (x, y, z, g, s, t = 0) => { l.vacia(); if (s > 0) { l.giro = t ? inclina('y', t) : null; l.mete(copia(x, y, z, s, g, LIBRE, 0, 0.3, c)); } l.sucio = true; }; },

  // ---------- cosecha: cada terreno trabaja a su manera cuando sale su número. L: [losa, color de quien cobra] ----------
  cosecha(L) {
    if (!this.vive()) return; for (const [h, c] of L) { const V = this.vd, f = FAENA[this.J.hex[h]?.t] || FAENA.otra; if (V.ocupa.has(h)) continue; V.ocupa.add(h); this.corre(async (H) => { H.alFin(() => V.ocupa.delete(h)); await f(this, H, h, c); }); }
  },

  // ---------- el ladrón ----------
  // Va andando si todo el camino es tierra; si hay agua en medio, salta. Devuelve lo que tarda
  llegaLadron(p, enMano, alCaer) {
    const h = p.id, A = [p.x, p.y, p.z, p.s, p.g], C = this.lugarDe(p), f = MAPA.f; if (!C) return this.viaja(p, 0, alCaer, enMano); const d = Math.hypot(C[0] - A[0], C[1] - A[1]), tierra = (x, y) => { let m = -1, e = 1e9; HEX.forEach((q, i) => { const r = Math.hypot(q.x - x, q.y - y); if (r < e) { e = r; m = i; } }); return e < f && this.firme(m) && this.J.hex[m].t !== 'niebla' && !!this.puestas[m]; };
    let anda = !enMano && p.s > 0 && d > 0.3; for (let i = 0; i <= 12 && anda; i++) anda = tierra(mezcla(A[0], C[0], i / 12), mezcla(A[1], C[1], i / 12)); p.anda = true; const l = this.pz.ladron, acaba = () => { p.anda = false; p.hilo = null; if (l) l.giro = null; if (!this.anims.some((a) => a.id === 'apaga')) this.apaga(this.J.ladron); };
    if (!anda) { const seg = this.viaja(p, 0, alCaer, enMano); p.hilo = this.corre(async (H) => { H.alFin(acaba); await H.anda(seg + 0.02); this.planta(H, h, C); p.hilo = null; }); return seg; }
    const n = Math.max(5, Math.min(14, Math.round(d / (0.36 * f)))), seg = Math.min(2.6, n * 0.2) * this.prisa, g = Math.max(-0.9, Math.min(0.9, (C[0] - A[0]) * 0.3 / f)); p.vuela = true; this.luces();
    p.hilo = this.corre(async (H) => {
      H.alFin(() => { p.vuela = false; acaba(); this.asienta(p); this.luces(); }); let u0 = -1; this.suena('risa');
      await H.anda(seg, (k) => { const u = k * n, r = u - Math.floor(u), x = mezcla(A[0], C[0], k), y = mezcla(A[1], C[1], k), z = k < 1 ? this.alto(x, y) : C[2]; p.x = x; p.y = y; p.z = z + Math.sin(r * Math.PI) * 0.15 * f; p.s = mezcla(A[3], C[3], k); p.g = k > 0.9 ? mezcla(g, C[4], (k - 0.9) * 10) : mezcla(A[4], g, Math.min(1, k * 6)); if (l) l.giro = inclina('y', Math.sin(u * Math.PI) * 0.17 * (1 - k ** 8)); this.revuelta = true; if (Math.floor(u) !== u0) { u0 = Math.floor(u); this.suena('paso'); this.polvo(x, y, z, 3, 'mota', 0.08, 0.25); } });
      alCaer?.(p); this.planta(H, h, C); }); return seg;
  },
  // Se planta: polvo, y la losa se queda a oscuras
  planta(H, h, C) { const o = h * 4 + 2; this.suena('cae'); this.polvo(C[0], C[1], C[2], 14, 'mota', 0.12, 0.6); this.anima(0.7, (k) => { if (this.J?.ladron === h) this.losas[o] = 0.55 * suave(k) + 0.5 * Math.sin(k * Math.PI); }, 0, 'apaga'); },
  // La carta sale de una casa de la víctima y acaba en la bolsa, siempre del revés
  hurta(j) {
    const p = this.lad, h = this.J.ladron, q = this.J.jug[j]; if (!this.vive() || h < 0 || !q || p.vuela || !(p.s > 0) || !this.mod.dorso_r) return 0; const v = HEX[h].v.filter((c) => q.poblados.includes(c) || q.ciudades.includes(c)).sort((a, b) => CRUCE[a].y - CRUCE[b].y)[0]; if (v === undefined) return 0; const C = CRUCE[v], f = MAPA.f, seg = 0.85 * this.prisa, z0 = p.z;
    p.hilo = this.corre(async (H) => { const l = H.lote('dorso_r', { sombra: false, espejo: false }), P = this.pz.ladron; H.alFin(() => { p.hilo = null; if (P) P.giro = null; this.asienta(p); }); l.giro = inclina('x', -0.5); await H.anda(seg, (k) => { const u = suave(k); l.vacia(); l.mete(copia(mezcla(C.x, p.x + 0.12 * f, u), mezcla(C.y, p.y - 0.05 * f, u), mezcla(0.35, z0 + 0.40 * f, u) + 0.6 * 4 * k * (1 - k), 0.5 * f * Math.min(1, k * 5, (1 - k) * 6), Math.sin(k * 9) * 0.4, LIBRE)); }); l.vacia(); l.sucio = true; this.suena('risa'); await H.anda(0.7, (k) => { p.z = z0 + Math.abs(Math.sin(k * 6.283)) * 0.13 * f; if (P) P.giro = inclina('y', Math.sin(k * 15) * 0.12 * (1 - k)); this.revuelta = true; }); }); return seg;
  },

  // ---------- construir por partes ----------
  seAlza(p) { return p.id >= 0 && SE_ALZA.has(p.t) && this.vive(); },
  obra(p) {
    const f = MAPA.f, [x, y, z, s, g] = this.lugarDe(p), gran = p.t !== 'poblado', T = this.prisa, a = (gran ? 0.62 : 0.46) * f, m = this.modeloDe(p), v = p.id;
    const sitios = CRUCE[v].h.filter((h) => this.firme(h) && this.puestas[h]).sort((q, r) => HEX[q].y - HEX[r].y).slice(0, 2).map((h) => { const H = HEX[h], d = Math.hypot(H.x - x, H.y - y), r = (gran ? 0.47 : 0.40) * f, X = x + (H.x - x) / d * r, Y = y + (H.y - y) / d * r; return [X, Y, this.alto(X, Y), Math.atan2(y - Y, x - X)]; });
    p.obra = true; p.hilo = this.corre(async (H) => {
      H.alFin(() => { p.obra = false; p.hilo = null; this.revuelta = true; this.luces(); }); const A = [1, 2].map((n) => H.lote('v_andamio_' + n)), c = H.lote(m), G = sitios.map(() => this.obrero(H, p.c)), Q = sitios.map(() => this.obrero(H, p.c, 'martillo')); let t = 0, q0 = 0;
      const pon = (i, k, baja = 0) => { A[i].vacia(); if (k > 0) A[i].mete(copia(x, y, z + (1 - Math.min(1, k)) * 0.35 * f - baja, a * Math.min(1, k * 3), g, LIBRE)); A[i].sucio = true; }, casa = (k) => { c.vacia(); c.giro = [1, 0, 0, 0, 1, 0, 0, 0, Math.max(0.04, k)]; c.mete(copia(x, y, z, s, g, LIBRE, 0, 0, p.c)); };
      const tajo = (k, dt) => { t += dt; sitios.forEach(([X, Y, Z, r], i) => { const b = Math.max(0, Math.sin(t * 15 + i * 1.6)) * 0.45; G[i](X, Y, Z, r, GENTE * f * k, b); Q[i](X + Math.cos(r) * 0.09 * f + Math.sin(r) * 0.05 * f, Y + Math.sin(r) * 0.09 * f - Math.cos(r) * 0.05 * f, Z + 0.20 * f, r, 0.48 * f * k, b * 2.6 - 0.9); }); const q = Math.floor((t * 15 + 1.6) / 6.283); if (q !== q0) { q0 = q; this.suena('martillo'); this.polvo(x + az(0.18, -0.18) * f, y - 0.18 * f, z + 0.05, 3, 'mota', 0.06, 0.25); } };
      casa(1); await H.anda(0.22 * T, (k, dt) => { casa(1 - 0.96 * k); pon(0, rebota(k)); tajo(k, dt); }); await H.anda(0.2 * T, (k, dt) => { pon(1, rebota(k)); tajo(1, dt); });
      await H.anda((gran ? 1.5 : 1.15) * T, (k, dt) => { const n = 4, e = k * n % 1; casa(k >= 1 ? 1 : (Math.floor(k * n) + rebota(Math.min(1, e * 1.6))) / n); tajo(1, dt); });
      this.suena('cae'); this.polvo(x, y, z, 18, 'mota', 0.12, 0.7); this.polvo(x, y, z + 0.25 * f, 6, 'copo', 0.09, 0.4); await H.anda(0.38 * T, (k, dt) => { pon(0, 1, k * k * 0.75 * f); pon(1, 1, k * k * 0.75 * f); c.cambia(0, 3, s * (1 + 0.12 * Math.sin(k * Math.PI))); sitios.forEach(([X, Y, Z, r], i) => { G[i](X, Y, Z + Math.sin(k * Math.PI) * 0.12 * f, r, GENTE * f); Q[i](0, 0, 0, 0, 0); }); });
      await H.anda(0.25 * T, (k) => { pon(0, 0); pon(1, 0); sitios.forEach(([X, Y, Z, r], i) => G[i](X, Y, Z, r, GENTE * f * (1 - k))); });
    });
  },

  // ---------- final con fiesta: fuegos sobre la isla, papelillos y las casas de quien gana encendidas ----------
  fiesta(j, seg = 24) {
    if (!this.vive()) return false; const q = this.J.jug[j], C = [...q.poblados, ...q.ciudades].map((v) => CRUCE[v]), T = [[6, 0.9, 0.35], [0.7, 2.2, 6], [6, 4.4, 0.9], [4.6, 0.8, 5], [0.8, 5, 1.6]], K = CUANTAS[this.nivel], colores = this.J.jug.map((p) => EQUIPOS[p.color].lin);
    this.corre(async (H) => {
      H.alFin(() => { this.velas = null; if (this.J) this.luces(); }); let e = 1.4, l = 0, t = 0; await H.anda(seg, (k, dt) => {
        t += dt; l += dt; if (l > 0.16) { l = 0; this.velas = C.map((c, i) => [c.x, c.y, (1.4 + 0.6 * Math.sin(t * 5 + i * 1.7)) * Math.min(1, t, (1 - k) * 8)]); this.luces(); } e -= dt; if (e > 0 || k > 0.93) return;
        e = az(0.75, 0.32) / Math.max(0.6, K); const a = az(6.28), r = az(4.6, 1.2), x = Math.cos(a) * r, y = Math.sin(a) * r * 0.6 + 1.7, h = az(2.7, 1.8), c = T[Math.floor(az(T.length))], f = 1.3 / this.pal.exp[0], col = c.map((v) => v * f), n = Math.round(56 * K); this.suena('cohete');
        this.echa('chispa', { x, y, z: 0.1, vz: h / 0.75, vida: 0.75, s: 0.13, c: [3 * f, 2.2 * f, 1.2 * f], crece: 0.01, rastro: (p) => this.echa('chispa', { x: p.x, y: p.y, z: p.z, vz: -0.2, vida: 0.35, s: 0.08, c: [2 * f, 1.1 * f, 0.4 * f], crece: 0.01 }), fin: (p) => { this.suena('estalla'); for (let i = 0; i < n; i++) { const b = Math.acos(1 - 2 * (i + 0.5) / n), g = i * 2.39996, v = az(2.6, 2.1); this.echa('chispa', { x: p.x, y: p.y, z: p.z, vx: Math.sin(b) * Math.cos(g) * v, vy: Math.sin(b) * Math.sin(g) * v, vz: Math.cos(b) * v, g: 0.75, roce: 1.7, vida: az(1.9, 1.3), s: 0.17, c: col, crece: 0.02 }); } } });
        if (C.length) for (let i = 0; i < 8 * K; i++) { const o = C[Math.floor(az(C.length))]; this.echa('papel', { x: o.x, y: o.y, z: 0.45, vx: az(0.7, -0.7), vy: az(0.7, -0.7), vz: az(1.9, 1.1), g: 1.5, roce: 1.1, vida: 2.6, s: 0.13, vg: az(9, -9), c: colores[Math.floor(az(colores.length))], piso: SUELO + 0.02 }); }
      });
    }); return true;
  },
};

// Lo que hace cada terreno: menos de dos segundos y sin mover la cámara
const entra = (k) => Math.min(1, k * 8, (1 - k) * 8), FAENA = {
  async bosque(E, H, h, c) {
    const f = MAPA.f, T = E.prisa, A = (E.matas[h] || []).filter(([l]) => /conifera|roble/.test(l.nombre)).map(([l, i, s]) => ({ l, i, s, x: l.d[i * 12], y: l.d[i * 12 + 1], z: l.d[i * 12 + 2] })).filter((a) => a.y < HEX[h].y + 0.25 * f).sort((a, b) => a.y - b.y).filter((a, n, L) => !L.slice(0, n).some((o) => Math.hypot(o.x - a.x, o.y - a.y) < 0.34 * f)).slice(0, 2);
    await Promise.all(A.map(async (a, n) => {
      const v = E.obrero(H, c), d = n % 2 ? 1 : -1, x = a.x - d * 0.19 * f, y = a.y - 0.07 * f, g = d > 0 ? 0 : Math.PI, s = GENTE * f; await H.anda(0.01 + n * 0.22 * T); await H.anda(0.18 * T, (k) => v(x, y, a.z, g, s * rebota(k)));
      for (let q = 0; q < 2; q++) { await H.anda(0.23 * T, (k) => v(x, y, a.z, g, s, Math.sin(k * Math.PI) * 0.5)); E.suena('hacha'); E.polvo(a.x, a.y, a.z + 0.06, 4, 'astilla', 0.06, 0.5); }
      const t = H.lote(a.l.nombre); a.l.cambia(a.i, 3, 0); H.alFin(() => a.l.cambia(a.i, 3, a.s)); await H.anda(0.6 * T, (k) => { t.vacia(); t.giro = inclina('y', d * 1.45 * k * k); t.mete(copia(a.x, a.y, a.z, a.s, 0, LIBRE)); }); E.suena('cae'); E.polvo(a.x + d * 0.14 * f, a.y, a.z, 8);
      await H.anda(0.2 * T, (k) => v(x, y, a.z, g, s * (1 - k))); t.vacia(); t.sucio = true; await H.anda(0.55 * T, (k) => a.l.cambia(a.i, 3, a.s * rebota(k)));
    }));
  },
  async pasto(E, H, h) {
    const O = (E.matas[h] || []).filter(([l]) => l.nombre === 'oveja').map(([l, i]) => ({ l, i, x: l.d[i * 12], y: l.d[i * 12 + 1], z: l.d[i * 12 + 2], g: l.d[i * 12 + 4] })); H.alFin(() => O.forEach((o) => { o.l.cambia(o.i, 2, o.z); o.l.cambia(o.i, 4, o.g); })); E.suena('oveja');
    await Promise.all(O.map(async (o, n) => { await H.anda(0.01 + n * 0.09); for (let q = 0; q < 3; q++) { const g = o.g + q * 2.094; await H.anda(0.44 * E.prisa, (k) => { o.l.cambia(o.i, 2, o.z + Math.sin(k * Math.PI) * 0.42 * MAPA.f); o.l.cambia(o.i, 4, g + suave(k) * 2.094); }); E.polvo(o.x, o.y, o.z, 2, 'copo', 0.06, 0.25); } }));
  },
  async trigal(E, H, h, c) {
    const f = MAPA.f, C = HEX[h], v = [0, 1].map(() => E.obrero(H, c)); let e = 0; await H.anda(1.8 * E.prisa, (k, dt) => { e += dt; const echa = e > 0.07; if (echa) { e = 0; E.suena('siega'); } v.forEach((p, i) => { const s = i ? -1 : 1, x = C.x + s * mezcla(-0.55, 0.55, k) * f, y = C.y + (i ? 0.38 : 0.02) * f; p(x, y, E.alto(x, y) + Math.abs(Math.sin(k * 20)) * 0.04 * f, i ? Math.PI : 0, GENTE * f * entra(k), Math.sin(k * 20) * 0.25); if (echa) E.polvo(x + az(0.1, -0.1) * f, y, 0.17, 3, 'paja', 0.09, 0.6); }); });
  },
  async cerro(E, H, h, c) {
    const f = MAPA.f, C = HEX[h], v = [0, 1].map(() => E.obrero(H, c)), P = [[-0.42, -0.25], [0.36, 0.18]].map(([x, y]) => [C.x + x * f, C.y + y * f, E.alto(C.x + x * f, C.y + y * f)]); let g = 0; await H.anda(1.8 * E.prisa, (k) => { P.forEach(([x, y, z], i) => v[i](x, y, z, i ? Math.PI : 0, GENTE * f * entra(k), Math.max(0, Math.sin(k * 25 + i * 2)) * 0.55)); const q = Math.floor(k * 25 / 6.283); if (q !== g) { g = q; E.suena('pico'); P.forEach(([x, y, z], i) => E.polvo(x + (i ? -0.17 : 0.17) * f, y, z, 5, 'mota', 0.09, 0.5)); } });
  },
  async monte(E, H, h) {
    const f = MAPA.f, C = HEX[h], l = H.lote('v_vagoneta'), a = [C.x + 0.10 * f, C.y - 0.12 * f], b = [C.x - 0.52 * f, C.y - 0.52 * f], s = 0.56 * f, g = Math.atan2(b[1] - a[1], b[0] - a[0]); let e = 0; E.suena('carro'); await H.anda(1.2 * E.prisa, (k, dt) => { const u = k * k, x = mezcla(a[0], b[0], u), y = mezcla(a[1], b[1], u), z = E.alto(x, y); l.vacia(); l.mete(copia(x, y, z + Math.abs(Math.sin(k * 40)) * 0.012, s * Math.min(1, k * 7), g, LIBRE)); e += dt; if (e > 0.09) { e = 0; E.polvo(x, y, z, 2, 'mota', 0.07, 0.3); } });
    E.suena('pico'); E.polvo(b[0], b[1], 0.12, 12, 'mota', 0.1, 0.7); await H.anda(0.5 * E.prisa); await H.anda(0.2, (k) => l.cambia(0, 3, s * (1 - k)));
  },
  // Lo que traen las ampliaciones: un puñado de destellos dorados
  async otra(E, H, h) { const C = HEX[h], f = MAPA.f; for (let q = 0; q < 3; q++) { const k = 0.9 / E.pal.exp[0], n = Math.round(7 * CUANTAS[E.nivel]); for (let i = 0; i < n; i++) E.echa('chispa', { x: C.x + az(0.5, -0.5) * f, y: C.y + az(0.5, -0.5) * f, z: 0.15, vz: az(0.9, 0.5), g: 0.8, vida: az(1.1, 0.7), s: 0.05 * f, c: [2.6 * k, 1.7 * k, 0.5 * k] }); await H.anda(0.3 * E.prisa); } },
};
