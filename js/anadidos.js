// Piezas añadidas por las ampliaciones: sobre el tablero, en el mar o en la isla de cada cual.
// El estado de la partida se traduce en una lista de piezas con nombre propio; lo que aparece, cambia de sitio o desaparece se anima solo.
import { HEX, CRUCE, BORDE, MAPA } from './mapas.js';
import { EQUIPOS } from './paletas.js';
import { AGUA, SUELO, LIBRE, TAM, mezcla, suave, copia } from './islas.js';
import { LISTA_CAM, LUCES_CAM } from './anadidos-caminos.js';
import { LISTA_RUMBO, LUCES_RUMBO } from './anadidos-rumbo.js';

const rebota = (k) => { const c = 1.70158; return 1 + (c + 1) * (k - 1) ** 3 + c * (k - 1) ** 2; };
const lin = (J, j) => EQUIPOS[J.jug[j]?.color]?.lin || [0.6, 0.6, 0.6];

export const ANADIDOS = {
  limpiaAnadidos() { this.ex = new Map(); for (const k in (this.exL ||= {})) this.exL[k].vacia(); this.exSucio = false; },
  // Lista de piezas: { k: nombre, m: modelo, x, y, z, s, g, c: color, a: brillo, losa, modo, isla }. Con «isla», las medidas son las de la isla de ese jugador
  anadidos(J) { const L = []; for (const m of J.con || []) LISTA[m]?.(this, J, L); return L; },
  ponAnadidos(anima = true) {
    const J = this.J, X = (this.ex ||= new Map()), an = anima && !this.calmado, V = new Set(); if ((!J?.con && !X.size) || this.mapaN !== MAPA.n) return; for (const m of J.con || []) if (PAQUETE[m] && !this.paq[PAQUETE[m]]) return;   // con otro mapa ya trazado, el tablero de antes no vale
    for (const q of this.anadidos(J)) {
      const n = { x: 0, y: 0, z: 0, s: 1, g: 0, c: [0, 0, 0], a: 0, losa: LIBRE, modo: 0, isla: -1, ...q }; V.add(n.k); let o = X.get(n.k); if (o?.va) { X.delete(n.k); o = null; }
      if (!o) { o = { ...n, e: an ? 0 : 1, px: n.x, py: n.y, pz: n.z, pg: n.g }; X.set(n.k, o); if (an) this.anima(0.5, (k) => { o.e = Math.max(0.001, rebota(k)); this.exSucio = true; }, q.tarda || 0, 'x' + n.k); continue; }
      const lejos = Math.hypot(n.x - o.x, n.y - o.y, n.z - o.z) > 1e-4, otro = o.m !== n.m; const de = [o.px, o.py, o.pz, o.pg]; Object.assign(o, n); if (!lejos || !an) { if (!this.anims.some((a) => a.id === 'v' + n.k)) [o.px, o.py, o.pz, o.pg] = [n.x, n.y, n.z, n.g]; if (otro && an) this.anima(0.4, (k) => { o.e = 1 + 0.18 * Math.sin(k * Math.PI); this.exSucio = true; }, 0, 'x' + n.k); continue; }
      const d = Math.hypot(n.x - de[0], n.y - de[1]), alto = q.raso ? 0 : 0.5 + d * 0.10; this.anima(Math.min(1.5, (q.raso ? 0.7 + d * 0.16 : 0.55 + d * 0.05)) * this.prisa, (k) => { const u = suave(k); o.px = mezcla(de[0], o.x, u); o.py = mezcla(de[1], o.y, u); o.pz = mezcla(de[2], o.z, u) + alto * 4 * k * (1 - k); o.pg = mezcla(de[3], o.g, u); this.exSucio = true; }, 0, 'v' + n.k);
    }
    for (const [k, o] of X) if (!V.has(k) && !o.va) { if (!an) { X.delete(k); continue; } o.va = true; o.losa = LIBRE; const e0 = o.e, z0 = o.pz; this.anima(o.m.startsWith('losa_niebla') ? 0.9 : 0.32, (q) => { o.e = e0 * Math.max(0.001, 1 - q * q); if (o.m.startsWith('losa_niebla')) o.pz = z0 + 0.5 * q; this.exSucio = true; if (q >= 1 && X.get(k) === o) X.delete(k); }, 0, 'x' + k); }
    this.exSucio = true;
  },
  vuelcaAnadidos() {
    this.exSucio = false; const L = (this.exL ||= {}); for (const k in L) L[k].vacia();
    for (const o of this.ex?.values() || []) { let { px: x, py: y, pz: z, s } = o; if (o.isla >= 0) { const I = this.islas?.[o.isla]; if (!I) continue; x = I.x + x * I.s; y = I.y + y * I.s; z = I.z + z * I.s; s *= I.s; } if (!this.mod[o.m]) continue; (L[o.m] ||= this.lote(o.m, 4, o.plano ? { sombra: false, espejo: false } : {})).mete(copia(x, y, z, s * o.e, o.pg, o.losa, o.modo, (o.k.length * 0.37 + x * 0.61 + y * 0.29) % 1, o.c, o.a)); }
  },
  // El trozo de mar más despejado de los que se ven, donde la flota de los lobos se acerca paso a paso: [x, y, avance en x, avance en y, escala]
  buscaFlota() {
    const J = this.J, I = this.info, f = MAPA.f; if (!J?.mur || J.asalto || !this.islas || !this.zonaM) return null; const VP = this.vista(this.distM, 0, 0.93, 0, 0, this.zonaM).VP, [zx, zy, zw, zh] = this.zonaPx, cajas = this.islas.filter(Boolean).map((S) => this.caja(S.tipo).map((v, i) => v * S.s + (i < 2 ? S.x : S.y)));
    const redondos = [...HEX.map((h) => [h.x, h.y, 0.96 * f]), ...J.puertos.map((p) => { const [x, y, g] = this.puerto(p.e); return [x - Math.sin(g) * 0.55 * f, y + Math.cos(g) * 0.55 * f, 0.42 * f]; }), ...I.islotes.filter((_, q) => !this.oculto.has(q)).map(([x, y, r]) => [x, y, r * 1.15]), [I.faro[0], I.faro[1], 0.6]];
    const claro = (x, y) => { const [u, v] = this.proyecta(x, y, 0.2, VP), b = Math.min(u - zx, zx + zw - u, v - zy, zy + zh - v); if (b < 8) return -1; let d = 9; for (const [a, c, r] of redondos) d = Math.min(d, Math.hypot(x - a, y - c) - r); for (const [a, b2, c, e] of cajas) d = Math.min(d, Math.hypot(Math.max(a - x, 0, x - b2), Math.max(c - y, 0, y - e))); return d; };
    for (const s of [1, 0.8, 0.62]) {
      let m = null, mejor = 0.30 * s; const l = 3.1 * s; for (let a = 0; a < 360; a += 6) for (let r = 4.4; r < 7.6; r += 0.3) { const x = r * Math.cos(a * Math.PI / 180), y = r * Math.sin(a * Math.PI / 180); if (claro(x, y) < mejor) continue; for (let g = 0; g < 180; g += 15) { const u = Math.cos(g * Math.PI / 180), v = Math.sin(g * Math.PI / 180); let d = 9; for (let k = -4; k <= 4 && d > mejor; k++) d = Math.min(d, claro(x + u * l * k / 8, y + v * l * k / 8)); d = Math.min(d, 0.62 * s) - r * 0.004; if (d > mejor) { mejor = d; const q = Math.hypot(x + u, y + v) < Math.hypot(x - u, y - v) ? 1 : -1; m = [x, y, u * q, v * q, s]; } } }
      if (m) return m;
    } return null;
  },
  // Durante el asalto, la flota deja su sitio y se lanza contra la costa
  embiste(si) { this.asedio = si; this.ponAnadidos(); },
  lucesAnadidos(luz, pie) { const J = this.J, F = MAPA.f; for (const m of J.con || []) LUCES[m]?.(this, J, luz, pie, F); },
};
// Ampliaciones con modelos propios que hay que haber descargado antes
export const PAQUETE = { mar: 'mar', rumbo: 'rumbo', murallas: 'murallas', ...Object.fromEntries(['pesca', 'rios', 'caravanas', 'asalto', 'carretas', 'muelles', 'sucesos', 'dos'].map((k) => [k, 'caminos'])) };

const en = (h) => [HEX[h].x, HEX[h].y], alto = (E, z) => SUELO * (1 - MAPA.f) + z * MAPA.f;
// Un faro se enciende en cuanto alguien se lleva algo de su islote; un nido se asienta en la losa de detrás, con la primera barricada hacia el mar
const encendido = (M, i) => Object.values(M.premios).filter((q) => q.h === i).length < 3;
const nidoEn = (J, N) => { const c = CRUCE[N.v], H = HEX[c.h.find((h) => J.hex[h].t !== 'mar') ?? c.h[0]], a = Math.atan2(c.y - H.y, c.x - H.x); return [c.x - 0.15 * MAPA.f * Math.cos(a), c.y - 0.15 * MAPA.f * Math.sin(a), a]; };
const LISTA = {
  ...LISTA_CAM, ...LISTA_RUMBO,
  mar(E, J, L) {
    const f = MAPA.f, M = J.mar, seco = (h) => !['mar', 'niebla', 'islote', 'telar'].includes(J.hex[h].t), p = E.mod, rutas = M.nidos && new Map(M.nidos.flatMap((N, j) => N.e.map((e) => [e, j])));
    // Líneas de flotadores por donde se navega; con los nidos, solo la ruta de cada cual y de su color
    BORDE.forEach((b, e) => { const j = rutas?.get(e); if (rutas ? j === undefined : b.h.some(seco) || !(b.h.length < 2 || b.h.some((h) => J.hex[h].t === 'mar')) || b.h.every((h) => J.hex[h].t !== 'mar')) return; const [x, y] = rutas ? E.puesto('barco', e) : [b.x, b.y]; L.push({ k: 'cabo' + e, m: rutas ? 'cabo_c' : 'cabo', c: rutas ? lin(J, j) : [0, 0, 0], x, y, z: AGUA, s: f, g: b.ang, losa: b.h[0], modo: 2.5, plano: true }); });
    J.hex.forEach((h, i) => {
      const [x, y] = en(i); if (!E.vistas.has(i)) L.push({ k: 'niebla' + i, m: 'losa_niebla_0', x, y, z: 0, s: f, g: (i * 2 % 6) * Math.PI / 3, losa: i });
      if (M.premios && h.t === 'islote') { const z = p.losa_islote_0.luz; L.push({ k: 'lin' + i, m: encendido(M, i) ? 'linterna_1' : 'linterna_0', x: x + z[0] * f, y: y + z[1] * f, z: alto(E, z[2]), s: f, losa: i }); }
    });
    // Lo que guarda cada islote espera en una balsa, en el borde por donde pasará el primer barco
    for (const e in M.premios || {}) { const q = M.premios[e], b = BORDE[e], n = q.q === 'muelle'; L.push({ k: 'flo' + e, m: 'flotador', x: b.x, y: b.y, z: AGUA - 0.005, s: 1.15 * f, modo: 2.5 }, { k: 'pre' + e, m: n ? 'cartel_' + ['todo', 'madera', 'lana', 'trigo', 'arcilla', 'mineral'][q.r + 1] : q.q === 'carta' ? 'hallazgo' : 'cofre', x: b.x, y: b.y, z: AGUA + 0.035 * f, s: (n ? 0.92 : q.q === 'carta' ? 1.25 : 1.7) * f, modo: n ? 3 : 2.5 }); }
    // Cada taller con su número y los rollos que le quedan; sin tela, cierra
    (M.aldeas || []).forEach((a, i) => {
      if (!a.q) return; const [x, y] = en(a.h), u = CRUCE[a.v].y > HEX[a.h].y ? 1 : -1, z = (E.altF?.[a.h] ?? 0.1) + 0.004; L.push({ k: 'num' + i, m: 'ficha_' + a.n, x, y: y + u * 0.40 * f, z, s: (E.escF || 1.3) * f, losa: a.h });
      for (let n = 0; n < a.q; n++) L.push({ k: `tela${i}_${n}`, m: 'rollo', x: x + 0.46 * f, y: y + (u * 0.26 + (n < 3 ? (1 - n) * 0.068 : (3.5 - n) * 0.068)) * f, z: z + (n < 3 ? 0.010 : 0.058) * f, s: 1.35 * f, g: 0.06 * (n % 3 - 1), losa: a.h });
    });
    // Banderines en los cruces que señala el mapa, mientras sirvan para algo
    const libre = (v) => !J.jug.some((q) => q.poblados.includes(v) || q.ciudades.includes(v)), poste = (v, c) => { if (libre(v)) L.push({ k: 'poste' + v, m: 'poste', x: CRUCE[v].x, y: CRUCE[v].y, z: E.puesto('poblado', v)[2], s: f, c }); };
    if (M.estrecho) for (const [V, o, c] of [[M.estrecho, 'acueducto', [0.03, 0.30, 0.42]], [M.yermo, 'jardines', [0.70, 0.36, 0.05]]]) if (!J.jug.some((q) => q.obra === o)) V.forEach((v) => poste(v, c));
    (M.nidos || []).forEach((N, j) => {
      const c = lin(J, j), [x, y, a] = nidoEn(J, N), z = E.puesto('poblado', N.v)[2]; poste(N.m, c); if (!N.b) return; L.push({ k: 'nido' + j, m: 'guarida', x, y, z, s: f, c });
      for (let n = 0; n < N.b; n++) { const g = a + [0, 2.05, -2.05][n]; L.push({ k: `emp${j}_${n}`, m: 'empalizada', x: x + 0.29 * f * Math.cos(g), y: y + 0.29 * f * Math.sin(g), z, s: 0.82 * f, g: g + Math.PI / 2 }); }
    });
    const c0 = E.flotaEn ?? J.corsario; if (c0 >= 0) { const [x, y, z, s, g] = E.puesto('corsario', c0); L.push({ k: 'corsario', m: 'corsario', x, y, z, s, g, c: [0.42, 0.40, 0.36], modo: 2.5, raso: true }); }
    J.jug.forEach((q, j) => { if (!q.obra) return; const mia = E.islas?.[j]?.tipo === 'mia'; for (let n = 1; n <= q.nivel; n++) L.push({ k: `obra${j}_${n}`, m: `obra_${q.obra}_${n}`, isla: j, x: mia ? -2.44 : 1.60, y: mia ? 0.98 : 1.0, z: 0.05, s: mia ? 1.5 : 1.45, g: -0.12, tarda: 0.1 }); });
  },
  murallas(E, J, L) {
    const f = MAPA.f, M = J.mur, t = M.tienda; if (t) { const [x, y] = en(t.h); L.push({ k: 'tienda', m: 'tenderete', x: x + 0.40 * f, y: y + 0.10 * f, z: (E.altF?.[t.h] ?? 0.1) - 0.012, s: 1.75 * f, g: -0.25, c: lin(J, t.j), losa: t.h }); }
    const R = E.enCasa ? null : E.estela; if (!R) return; const [x, y, u, v, s] = R, P = 0.36 * s, en7 = (k) => (k - 3.5) * P, n = E.asedio ? 7 : M.flota, g = Math.atan2(v, u), q = E.asedio ? 1.5 * s : 0;
    for (let k = 1; k <= 7; k++) L.push({ k: 'boya' + k, m: k <= n ? 'boya_1' : 'boya_0', x: x + u * en7(k) - v * 0.26 * s, y: y + v * en7(k) + u * 0.26 * s, z: AGUA, s: 1.35 * s, modo: 2.5 });
    L.push({ k: 'flota', m: 'flota', x: x + u * (en7(n) + q) + v * 0.10 * s, y: y + v * (en7(n) + q) - u * 0.10 * s, z: AGUA - 0.05, s: 1.25 * s, g, modo: 2.5, raso: true });
  },
};
const LUCES = {
  ...LUCES_CAM, ...LUCES_RUMBO,
  mar(E, J, luz, pie, f) {
    const M = J.mar; if (J.corsario >= 0) luz(HEX[J.corsario].x, HEX[J.corsario].y, 0.55 * f, 0.35); if (M.premios) J.hex.forEach((h, i) => { if (h.t === 'islote' && encendido(M, i)) luz(HEX[i].x, HEX[i].y + 0.1 * f, 0.95 * f, 1.1); });
    for (const a of M.aldeas || []) if (a.q) { const u = CRUCE[a.v].y > HEX[a.h].y ? 1 : -1; pie(HEX[a.h].x, HEX[a.h].y + u * 0.40 * f, 0.25 * f, 0.25 * f, 0, 0.5); }
    for (const N of M.nidos || []) if (N.b) { const [x, y] = nidoEn(J, N); pie(x, y, 0.22 * f, 0.22 * f, 0, 0.75); luz(x, y - 0.12 * f, 0.6 * f, 0.55); }
  },
  murallas(E, J, luz, pie, f) { const t = J.mur.tienda; if (t) { const [x, y] = en(t.h); pie(x + 0.40 * f, y + 0.10 * f, 0.22 * f, 0.17 * f, -0.25, 0.65); luz(x + 0.40 * f, y - 0.05 * f, 0.5 * f, 0.6); } if (E.estela && !E.enCasa) { const [x, y, u, v, s] = E.estela, k = (E.asedio ? 7 : J.mur.flota) - 3.5; luz(x + u * k * 0.36 * s, y + v * k * 0.36 * s, 0.9 * s, 0.5); } },
};
