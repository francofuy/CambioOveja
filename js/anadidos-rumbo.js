// Lo que «Rumbo incierto» pone en la escena: barcos que navegan con su carga a la vista, marineros que van y vienen,
// calas, aldeas, bancos de atunes y el Consulado. Son métodos de la escena y dos listas para js/anadidos.js.
import { HEX, CRUCE, BORDE, MAPA } from './mapas.js';
import { EQUIPOS } from './paletas.js';
import { AGUA, SUELO, TAM, BULTOS, mezcla, suave } from './islas.js';
import { BULTO } from './rumbo.js';
import { reales, rincon } from './anadidos-caminos.js';

const lin = (J, j) => EQUIPOS[J.jug[j]?.color]?.lin || [0.6, 0.6, 0.6], base = () => SUELO * (1 - MAPA.f), PI = Math.PI;
const gira = (a, b, u) => a + (((b - a) % (2 * PI) + 3 * PI) % (2 * PI) - PI) * u;   // de un rumbo a otro por el lado corto
// Un barco se nombra por el borde en el que está y su número. Un bulto, por su sitio y su hueco: 1 muelle de una atarazana, 2 barco, 3 cala, 4 amigos de una aldea, 5 plaza de una aldea
export const BARCO = (e, n) => 1000 + e * 10 + n, SITIO = (k, a, i = 0) => (k * 1e4 + a) * 100 + i, deSitio = (id) => ({ k: Math.floor(id / 1e6), a: Math.floor(id / 100) % 1e4, i: id % 100 }), DOBLE = 9;   // el hueco 9 es el centro: para lo que ocupa los dos
const CALA = [[-0.46, -0.20], [0.06, -0.17], [0.46, -0.30]], FILON = [[-0.50, -0.16], [0.46, -0.16]], AMIGOS = [[-0.46, -0.34], [-0.17, -0.50], [0.17, -0.50], [0.46, -0.34]], PLAZA = [[-0.07, -0.19], [0.07, -0.19], [-0.07, -0.08], [0.07, -0.08]], ALTO_PLAZA = 0.116;
const AGUAS = new Set(['mar', 'atunes', 'consulado']);

export const NAVEGA = {
  flota(j, n) { return this.fic.find((p) => p.t === 'nave' && p.j === j && p.id >= 1000 && (p.id - 1000) % 10 === n); },
  // Un barco quieto en un borde. Junto a la costa se aparta hacia el mar; si hay dos, uno al lado del otro
  amarra(id, j) {
    const f = MAPA.f, n = id >= 1000 ? (id - 1000) % 10 : -1, e = n < 0 ? id : Math.floor((id - 1000) / 10), p = n < 0 ? this.manita?.p : this.flota(j, n), b = BORDE[e], L = this.J.jug.flatMap((q, i) => (q.naves || []).filter((x) => x.e === e).map((x) => i * 10 + x.id)), k = n < 0 ? L.length : Math.max(0, L.indexOf(j * 10 + n)), dos = L.length + (n < 0) > 1;
    const T = b.h.filter((h) => this.firme(h)), u = Math.sin(b.ang), v = -Math.cos(b.ang), H = HEX[T[0]], d = ((T.length === 1 ? Math.sign((b.x - H.x) * u + (b.y - H.y) * v) * (dos ? 0.31 : 0.21) : 0) + (dos ? (k - 0.5) * 0.25 : 0)) * f;
    return [b.x + u * d, b.y + v * d, AGUA - 0.035, TAM.nave * f, Math.cos(b.ang - (p?.mira ?? 0.2)) < 0 ? b.ang + PI : b.ang];
  },
  // Al pasar por una esquina de tierra, el barco se abre hacia el mar
  dobla(v) { const f = MAPA.f, q = CRUCE[v], T = q.h.filter((h) => this.firme(h)); if (!T.length) return [q.x, q.y]; const x = T.reduce((s, h) => s + HEX[h].x, 0) / T.length, y = T.reduce((s, h) => s + HEX[h].y, 0) / T.length, d = Math.hypot(q.x - x, q.y - y) || 1, r = (T.length < 2 ? 0.24 : 0.30) * f; return [q.x + (q.x - x) / d * r, q.y + (q.y - y) / d * r]; },
  // Una atarazana mira al agua, sin llegar a dar la espalda a quien juega
  mira(v) { const T = CRUCE[v].h.filter((h) => this.firme(h)), x = T.reduce((s, h) => s + HEX[h].x, 0) / (T.length || 1), y = T.reduce((s, h) => s + HEX[h].y, 0) / (T.length || 1), a = Math.atan2(CRUCE[v].y - y, CRUCE[v].x - x) + PI / 2, g = ((a + PI) % (2 * PI) + 2 * PI) % (2 * PI) - PI; return Math.max(-1.15, Math.min(1.15, T.length ? g : 0)); },
  // Navega de borde en borde. Devuelve los segundos que tarda
  surca(j, n, de, via, alCaer) {
    const p = this.fic.find((q) => q.t === 'nave' && q.j === j && q.id === BARCO(de, n)); if (!p) return 0; const f = MAPA.f, e = via[via.length - 1], mano = this.manita?.p === p, P = [[p.x, p.y]]; let a = de;
    for (const k of via) { const v = [BORDE[a].a, BORDE[a].b].find((x) => x === BORDE[k].a || x === BORDE[k].b); P.push(this.dobla(v), this.amarra(k, j).slice(0, 2)); a = k; } const u = P[P.length - 2]; p.mira = Math.atan2(BORDE[e].y - u[1], BORDE[e].x - u[0]); p.id = BARCO(e, n); if (mano) this.manita = null;
    const B = this.lugarDe(p); if (this.calmado) { this.para(p); this.asienta(p); alCaer?.(p); return 0; } if (Math.hypot(B[0] - p.x, B[1] - p.y) < 0.45 * f) return this.viaja(p, 0, alCaer, true, true); P[P.length - 1] = B.slice(0, 2);
    const Q = [], S = [0]; for (let i = 0; i < P.length - 1; i++) { const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(P.length - 1, i + 2)]; for (let s = 0; s < 10; s++) { const t = s / 10; Q.push([0, 1].map((m) => 0.5 * (2 * b[m] + (c[m] - a[m]) * t + (2 * a[m] - 5 * b[m] + 4 * c[m] - d[m]) * t * t + (3 * b[m] - a[m] - 3 * c[m] + d[m]) * t ** 3))); } } Q.push(P[P.length - 1]);
    for (let i = 1; i < Q.length; i++) S.push(S[i - 1] + Math.hypot(Q[i][0] - Q[i - 1][0], Q[i][1] - Q[i - 1][1])); const T = S[S.length - 1], en = (s) => { let i = 1; while (i < Q.length - 1 && S[i] < s) i++; const t = (s - S[i - 1]) / Math.max(1e-6, S[i] - S[i - 1]); return [mezcla(Q[i - 1][0], Q[i][0], t), mezcla(Q[i - 1][1], Q[i][1], t)]; };
    const g0 = p.g, z0 = p.z, s0 = p.s, seg = (0.34 + 0.34 * via.length) * this.prisa; p.vuela = p.surca = true;
    this.anima(seg, (k) => {
      const s = T * mezcla(k, suave(k), 0.75), [x, y] = en(s), [x2, y2] = en(Math.min(T, s + 0.22 * f)), h = Math.hypot(x2 - x, y2 - y) > 0.01 ? Math.atan2(y2 - y, x2 - x) : B[4], q = Math.min(1, k * 5); p.x = x; p.y = y; p.z = mezcla(z0, B[2], q); p.s = mezcla(s0, B[3], q); p.g = gira(gira(g0, h, suave(Math.min(1, k * seg / 0.28))), B[4], suave(Math.max(0, 1 - (1 - k) * seg / 0.22))); this.revuelta = true;
      if (k >= 1) { p.vuela = p.surca = false; this.asienta(p); alCaer?.(p); }
    }, 0, 'f' + p.k); return seg;
  },
  // Al llegar otro barco al mismo borde, el que estaba se arrima
  arrima(an) { for (const p of this.fic) { if (p.t !== 'nave' || p.id < 0 || p.vuela || this.manita?.p === p) continue; const B = this.lugarDe(p); if (Math.hypot(B[0] - p.x, B[1] - p.y) < 0.004) continue; if (an) this.viaja(p, 0, null, true, true); else this.asienta(p); } },

  // ---------- familias, marineros, atunes y ámbar ----------
  // Dónde está un bulto. En un barco o en un muelle se mueve con lo que lo lleva
  bulto(t, id, j) {
    const f = MAPA.f, { k, a, i } = deSitio(id), tierra = (h, L, z, s) => { const [dx, dy] = L[Math.min(i, L.length - 1)], x = HEX[h].x + dx * f, y = HEX[h].y + dy * f; return [x, y, z ?? this.cota(h, x, y), s * f, t === 'ambar' ? (i % 2 ? 0.12 : -0.10) : ((h * 7 + i * 5) % 9 - 4) * 0.10]; };
    if (k > 2) return k === 3 ? tierra(a, this.J.rumbo.calas[a]?.hecha ? FILON : CALA, null, TAM[t]) : k === 4 ? tierra(a, AMIGOS, null, TAM[t]) : tierra(a, PLAZA, base() + ALTO_PLAZA * f, TAM.ambar);
    const p = k === 1 ? this.fic.find((q) => q.t === 'atarazana' && q.id === a) : this.flota(Math.floor(a / 10), a % 10), P = p && p.s ? [p.x, p.y, p.z, p.s, p.g] : k === 1 ? this.puesto('atarazana', a) : [0, 0, -1, 0.001, 0], [dx, dy] = k === 1 ? [i === DOBLE ? 0 : i ? 0.075 : -0.075, -0.148] : [i === DOBLE ? 0.048 : i ? 0.010 : 0.086, 0], C = Math.cos(P[4]), S = Math.sin(P[4]);
    return [P[0] + (dx * C - dy * S) * P[3], P[1] + (dx * S + dy * C) * P[3], P[2] + 0.022 * P[3], P[3], i === DOBLE ? (C < 0 ? P[4] + PI : P[4]) : gira(0, C < 0 ? P[4] + PI : P[4], 0.35)];   // de cara a quien juega, vaya el barco hacia donde vaya
  },
  cota(h, x, y) { const k = `${h}_${x.toFixed(2)}_${y.toFixed(2)}`; return (this.cotas[k] ??= this.puestas[h] ? this.suelda(h, x, y) : 0.1) - 0.003; },
  sigueCarga() { for (const p of this.fic) { if (!BULTOS.includes(p.t) || p.id < 0) continue; const { k, a } = deSitio(p.id), q = k === 2 ? this.flota(Math.floor(a / 10), a % 10) : null; p.flota = q && !p.vuela && (!q.vuela || q.surca) && this.manita?.p !== q ? q.k : -1; if (k < 3 && !p.vuela && this.manita?.p !== p) [p.x, p.y, p.z, p.s, p.g] = this.bulto(p.t, p.id, p.j); } },
  // Lleva cada bulto a donde dice la partida: quien no cambia de sitio se queda, y quien cambia va directo del uno al otro
  cargas(J, an, mano, alCaer) {
    const R = J.rumbo, W = new Map(), pon = (t, j, id) => { const k = t + '|' + j; W.has(k) ? W.get(k).push(id) : W.set(k, [id]); }, lleva = (L, k, a, j) => L.forEach((t, i) => pon(t, t === 'familia' || t === 'tripulacion' ? j : -1, SITIO(k, a, BULTO[t] > 1 ? DOBLE : i)));
    J.jug.forEach((q, j) => { for (const x of q.naves) lleva(x.carga, 2, j * 10 + x.id, j); for (const v in q.darsenas) lleva(q.darsenas[v], 1, +v, j); }); for (const h in R.calas) (R.calas[h].hecha ? R.calas[h].quedan : R.calas[h].gente).forEach((j, i) => pon('tripulacion', j, SITIO(3, +h, i)));
    for (const h in R.aldeas) if (!(h in R.oculto)) { R.aldeas[h].amigos.forEach((j, i) => pon('tripulacion', j, SITIO(4, +h, i))); for (let i = 0; i < R.aldeas[h].cofres; i++) pon('ambar', -1, SITIO(5, +h, i)); }
    const todos = this.fic.filter((p) => BULTOS.includes(p.t)), V = [], lugar = (id) => Math.floor(id / 100);
    for (const k of new Set([...W.keys(), ...todos.map((p) => p.t + '|' + p.j)])) {
      const [t, j] = k.split('|'), F = new Set(W.get(k)), S = []; for (const p of todos) if (p.t === t && p.j === +j && p.id >= 0) { if (F.has(p.id)) F.delete(p.id); else S.push(p); }
      for (const id of [...F]) { const i = S.findIndex((p) => lugar(p.id) === lugar(id)); if (i >= 0) { V.push([S.splice(i, 1)[0], id]); F.delete(id); } }
      for (const id of F) { const p = mano && mano.t === t && mano.j === +j && mano.id < 0 && !V.some((x) => x[0] === mano) ? mano : S.shift() || this.fic.filter((q) => q.t === t && q.j === +j && q.id < 0 && !q.vuela && !V.some((x) => x[0] === q)).sort((x, y) => y.n - x.n)[0] || this.nuevaFicha(t, +j, 0, [0, 0, 0]); V.push([p, id]); }
      for (const p of S) V.push([p, -1]);
    }
    let seg = 0; if (V.some(([p]) => p === mano)) this.manita = null; V.forEach(([p, id], i) => {
      const nace = p.id < 0 && p.j < 0; if (id < 0 && p.j < 0) return this.entregado(p, an); p.id = id; if (!an) { this.para(p); return this.asienta(p); }
      if (nace && p.t === 'atun') { const B = Object.keys(R.bancos).map(Number).sort((x, y) => { const L = this.lugarDe(p), d = (h) => Math.hypot(HEX[h].x - L[0], HEX[h].y - L[1]); return d(x) - d(y); })[0]; if (B !== undefined) [p.x, p.y, p.z, p.s, p.g] = [HEX[B].x, HEX[B].y, AGUA, TAM.atun * MAPA.f * 0.6, 0]; }
      if (nace && p.t === 'ambar') { [p.x, p.y, p.z, p.s, p.g] = this.lugarDe(p); p.z += 0.5; p.s *= 0.2; } seg = Math.max(seg, this.viaja(p, i * 0.06, id >= 0 ? alCaer : null, p === mano));
    }); return seg;
  },
  // Lo que se entrega vuela hasta el Consulado; lo que se tira al mar, se hunde
  entregado(p, an) {
    const k = this.J.rumbo.k, f = MAPA.f, a = [p.x, p.y, p.z, p.s], H = HEX[k], va = k >= 0 && Math.hypot(H.x - p.x, H.y - p.y) < 2.2 * f; p.id = -1; if (!an) { this.para(p); p.s = 0; this.revuelta = true; return; } p.vuela = true;
    this.anima((va ? 0.85 : 0.6) * this.prisa, (q) => { const u = suave(q); if (va) { p.x = mezcla(a[0], H.x, u); p.y = mezcla(a[1], H.y, u); p.z = mezcla(a[2], 0.30 * f, u) + 0.55 * 4 * q * (1 - q) * f; p.s = a[3] * (q < 0.8 ? 1 : Math.max(0.001, (1 - q) / 0.2)); } else { p.z = a[2] - 0.14 * q; p.s = a[3] * Math.max(0.001, 1 - q); } this.revuelta = true; if (q >= 1) { p.vuela = false; p.s = 0; } }, 0, 'f' + p.k);
  },
  // La misma losa con otra cara: una cala limpia pasa a ser un filón
  cambiaLosa(i, anima = true) { const P = this.puestas[i]; if (P) { this.losaM[P[0]].cambia(P[4], 3, 0); (this.matas[i] || []).forEach(([l, q]) => l.cambia(q, 3, 0)); } this.cotas = {}; this.destapa(i, anima); },
};

export const LISTA_RUMBO = {
  rumbo(E, J, L) {
    const f = MAPA.f, R = J.rumbo;
    BORDE.forEach((b, e) => { if (b.h.some((h) => E.firme(h)) || !b.h.some((h) => AGUAS.has(J.hex[h].t))) return; L.push({ k: 'cabo' + e, m: 'cabo', x: b.x, y: b.y, z: AGUA, s: f, g: b.ang, losa: b.h[0], modo: 2.5, plano: true }); });
    J.hex.forEach((h, i) => { if (!E.vistas.has(i)) L.push({ k: 'niebla' + i, m: 'losa_niebla_0', x: HEX[i].x, y: HEX[i].y, z: 0, s: f, g: (i * 2 % 6) * PI / 3, losa: i }); });
    for (const k in R.bancos) { if (k in R.oculto) continue; const B = R.bancos[k], { x, y } = HEX[k]; if (B.hay) L.push({ k: 'cardumen' + k, m: 'cardumen', x, y: y + 0.10 * f, z: AGUA, s: 1.05 * f, modo: 2.5, tarda: 0.1 }); B.d.forEach((d, i) => L.push({ k: `boya${k}_${i}`, m: 'boya_d' + d, x: x + (i - (B.d.length - 1) / 2) * 0.36 * f, y: y - 0.52 * f, z: AGUA, s: 1.45 * f, g: i ? -0.12 : 0.10, modo: 2.5 })); }
    for (const k in R.aldeas) { if (k in R.oculto) continue; const { x, y } = HEX[k]; L.push({ k: 'senal' + k, m: 'senal_' + R.aldeas[k].v.replace(/\d/, ''), x, y: y + 0.06 * f, z: base() + ALTO_PLAZA * f, s: 1.35 * f, losa: +k }); }
    if (J.corsario >= 0) { const [x, y, z, s, g] = E.puesto('corsario', J.corsario); L.push({ k: 'corsario', m: 'corsario', x, y, z, s, g, c: R.bandera >= 0 ? lin(J, R.bandera) : [0.42, 0.40, 0.36], modo: 2.5, raso: true }); }
    R.encargos.forEach((k, i) => { const j = R.lider[k], Q = j >= 0 && rincon(E, j, 'gallardete'); if (Q) L.push({ k: 'gall' + k, m: 'gallardete_' + k, isla: j, x: Q[0] + i * 0.30, y: Q[1], z: Q[2], s: Q[3], g: -0.1 }); }); reales(E, J, L);
  },
};
export const LUCES_RUMBO = {
  rumbo(E, J, luz, pie, f) {
    const R = J.rumbo; J.hex.forEach((h, i) => { const { x, y } = HEX[i]; if (h.t === 'cala') luz(x - 0.02 * f, y - 0.10 * f, 0.62 * f, 1.0); else if (h.t === 'aldea') luz(x, y - 0.05 * f, 0.75 * f, 0.9); else if (h.t === 'consulado') luz(x, y - 0.12 * f, 0.95 * f, 1.3); else if (h.t === 'filon') luz(x - 0.12 * f, y - 0.05 * f, 0.5 * f, 0.6); }); if (J.corsario >= 0) luz(HEX[J.corsario].x, HEX[J.corsario].y, 0.55 * f, 0.35);
  },
};
