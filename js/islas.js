// Las islas de las fichas: cada cual guarda en la suya lo que le queda por construir, y de ahí sale volando cada pieza hacia el tablero.
// Son métodos de la escena (js/escena.js los añade a la clase). La forma de las islas sale de herramientas/blender/exporta.py.
import { M3, M4 } from './gl.js';
import { HEX, CRUCE, BORDE, MAPA } from './mapas.js';
import { EQUIPOS } from './paletas.js';

export const AGUA = -0.03, SUELO = 0.085, LIBRE = 63;          // nivel del mar, altura del tablero, loseta "ninguna"
export const TAM = { camino: 1.24, poblado: 1.72, ciudad: 1.5, ladron: 3, barco: 1.42, corsario: 1.75, alista: 2.15, guardia2: 2.15, guardia3: 2.15, muralla: 1.5, puente: 1.24, mastin: 1.85, carro: 1.3, lobo: 2.0, mula: 1.5, nave: 1.42, atarazana: 1.5, familia: 1.9, tripulacion: 1.9, atun: 1.42, ambar: 1.42 };   // tamaño de cada ficha sobre el tablero, sin contar la escala del mapa
export const mezcla = (a, b, k) => a + (b - a) * k, suave = (k) => k * k * (3 - 2 * k);
export const giroCasa = (v) => ((v * 37) % 11 - 5) * 0.045;
export const copia = (x, y, z, s = 1, giro = 0, losa = LIBRE, modo = 0, sem = 0, c = [0, 0, 0], a = 0) => [x, y, z, s, giro, losa, modo, sem, c[0], c[1], c[2], a];
const AGUAS = new Set(['mar', 'niebla', 'islote', 'telar', 'atunes', 'consulado']);   // hexágonos sin tierra firme
export const BULTOS = ['familia', 'tripulacion', 'atun', 'ambar'];   // lo que viaja en los barcos de «Rumbo incierto»
export const TROPA = ['alista', 'guardia2', 'guardia3'];   // las fichas de guardia, por nivel. «alista» es la de nivel 1, como el letrero que la compra
const DE_RUMBO = new Set(['nave', 'atarazana', 'familia', 'tripulacion']);
const CUANTAS = { camino: 15, poblado: 5, ciudad: 4, atarazana: 4, barco: 15, nave: 3, familia: 2, tripulacion: 9, alista: 2, guardia2: 2, guardia3: 2, muralla: 3, puente: 3, mastin: 6, carro: 1 }, serie = (n, f) => Array.from({ length: n }, (_, k) => f(k)), tuerce = (k, n, m) => ((k * n) % m - (m - 1) / 2) / m;

// Dónde descansa cada ficha en la isla de su dueño: [x, y, z, giro, escala] en unidades del modelo. La última de cada lista es la primera que se coge
const montones = (x, y) => [5, 4, 3, 2, 1].flatMap((m, p) => serie(m, (i) => [x + tuerce(i + p * 3, 3, 5) * 0.03, y + (i - (m - 1) / 2) * 0.165, 0.106 + p * 0.060, tuerce(i + p, 5, 7) * 0.05]));
const SITIO = {
  rival: { camino: serie(15, (k) => [-0.90 + tuerce(k, 7, 5) * 0.03, -0.44 + (k % 3 - 1) * 0.170, 0.111 + Math.floor(k / 3) * 0.060, tuerce(k, 5, 7) * 0.06]), poblado: serie(5, (k) => [-0.92 + k * 0.46, 0.09, 0.115, tuerce(k, 37, 11) * 0.3]), ciudad: serie(4, (k) => [-0.92 + k * 0.62, 0.54, 0.113, 0]), barco: serie(15, (k) => [(k - 7) * 0.238, -1.44 + tuerce(k, 4, 5) * 0.05, -0.055, Math.PI / 2 + tuerce(k, 3, 7) * 0.10]), ...Object.fromEntries(TROPA.map((t, i) => [t, serie(2, (k) => [-1.60 + (i * 2 + k) * 0.235, -0.90 + tuerce(k + i, 3, 5) * 0.05, 0.090, tuerce(i * 2 + k, 5, 7) * 0.5, 0.62])])), muralla: serie(3, (k) => [1.44, 0.16, 0.100 + k * 0.150, k * 0.12, 0.72]), puente: serie(3, (k) => [-1.62 + k * 0.165, 0.32, 0.092, Math.PI / 2, 0.66]), mastin: serie(6, (k) => [-1.60 + k * 0.235, -0.90 + tuerce(k, 3, 5) * 0.05, 0.090, tuerce(k, 5, 7) * 0.5, 0.66]), carro: [[-1.48, 0.34, 0.092, 0.35, 0.8]],
    atarazana: serie(4, (k) => [-0.92 + k * 0.62, 0.56, 0.113, 0]), ciudad_a: serie(4, (k) => [-0.98 + k * 0.29, 0.54, 0.113, 0, 0.60]), atarazana_a: serie(4, (k) => [0.24 + k * 0.30, 0.56, 0.113, 0, 0.60]), nave: serie(3, (k) => [-0.95 + k * 0.95, -1.42 + tuerce(k, 2, 3) * 0.06, -0.055, 0.12]), tripulacion: serie(9, (k) => [-1.62 + k * 0.222, -0.90 + tuerce(k, 4, 5) * 0.05, 0.090, tuerce(k, 5, 7) * 0.5, 0.62]), familia: serie(2, (k) => [0.62 + k * 0.40, -0.90, 0.090, tuerce(k, 1, 2) * 0.2, 0.68]) },
  mia: { camino: montones(-1.44, 0.02), poblado: [[-0.24, 0.38], [0.24, 0.38], [-0.46, -0.14], [0, -0.14], [0.46, -0.14]].map(([x, y], k) => [x, y, 0.110, tuerce(k, 37, 11) * 0.3]), ciudad: [[-0.32, 0.38], [0.32, 0.38], [-0.32, -0.16], [0.32, -0.16]].map(([x, y]) => [1.44 + x, y, 0.108, 0]), barco: serie(15, (k) => [-3.98 + (k % 5) * 0.272 + tuerce(k, 4, 5) * 0.03, 0.62 - Math.floor(k / 5) * 0.66 + tuerce(k, 3, 7) * 0.05, -0.055, Math.PI / 2 + tuerce(k, 5, 9) * 0.12]), ...Object.fromEntries(TROPA.map((t, i) => [t, serie(2, (k) => [-3.93 + k * 0.37, -0.38 + i * 0.36, 0.090, tuerce(i * 2 + k, 5, 7) * 0.4, 0.78])])), muralla: serie(3, (k) => [-3.02, -0.10, 0.092 + k * 0.176, k * 0.10, 0.86]), puente: serie(3, (k) => [-3.74, (k - 1) * 0.36, 0.092, 0]), puente_t: serie(3, (k) => [-3.02, 0.29 + k * 0.125, 0.092, 0, 0.66]), mastin: serie(6, (k) => [-3.93 + (k % 2) * 0.40, -0.38 + Math.floor(k / 2) * 0.36, 0.090, tuerce(k, 5, 7) * 0.4, 0.82]), carro: [[-3.60, 0.02, 0.092, 0.3, 1.1]],
    atarazana: [[-0.32, 0.40], [0.32, 0.40], [-0.32, -0.12], [0.32, -0.12]].map(([x, y]) => [1.44 + x, y, 0.108, 0]), ...Object.fromEntries([['ciudad_a', 1.10], ['atarazana_a', 1.80]].map(([t, x]) => [t, [[-0.165, 0.34], [0.165, 0.34], [-0.165, -0.14], [0.165, -0.14]].map(([u, y]) => [x + u, y, 0.108, 0, 0.62])])), nave: serie(3, (k) => [-4.50 - k * 0.36, 0.02 + (k % 2) * 0.07, -0.055, Math.PI / 2]), tripulacion: serie(9, (k) => [-3.96 + (k % 3) * 0.25, 0.32 - Math.floor(k / 3) * 0.37 + tuerce(k, 3, 5) * 0.04, 0.092, tuerce(k, 5, 7) * 0.4, 0.80]), familia: [[-3.00, -0.12, 0.092, 0.06, 0.94], [-3.02, -0.44, 0.092, -0.05, 0.94]] },
};
// Lo que ocupa cada isla sobre el mar (x mín., x máx., y mín., y máx.). La mía cuenta con la balsa del mazo y los dados, amarrada a la derecha
const CAJA = { rival: [-1.84, 1.84, -1.08, 1.12], mia: [-2.44, 4.16, -1.06, 1.02] }, TOPE = { rival: 1.35, mia: 1.8 }, BALSA = [3.27, -0.06, 0.90];
// Con «Mar abierto» los barcos esperan amarrados: los míos, a la izquierda de mi isla; los de los demás, delante de la suya
const CON_BARCOS = { rival: [-1.86, 1.86, -1.76, 1.12], mia: [-4.16, 4.16, -1.06, 1.02] };
// Con «Murallas», los guardias y las murallas esperan en un muelle a la izquierda de mi isla. Si además hay barcos, se amarran más allá
const CON_TROPA = { rival: [-1.86, 1.86, -1.14, 1.12], mia: [-4.16, 4.16, -1.06, 1.02] }, CON_TODO = { rival: [-1.86, 1.86, -1.76, 1.12], mia: [-5.64, 4.16, -1.06, 1.02] }, MUELLE = -3.42, APARTE = -1.48;
// Escenarios que necesitan ese muelle aunque no haya guardias: puentes, mastines, monedas, peces o fichas de favor
const CON_MUELLE = new Set(['pesca', 'rios', 'asalto', 'carretas', 'dos', 'rumbo']);
// Con «Rumbo incierto», mis barcos esperan más allá del muelle, y los de los demás, delante de su isla
const CON_RUMBO = { rival: [-1.86, 1.86, -1.70, 1.12], mia: [-5.42, 4.16, -1.06, 1.02] };
const FAROL = { rival: { turno: [1.56, -0.66] }, mia: { camino: [-0.90, 0.80], poblado: [0.56, 0.82], ciudad: [2.02, 0.80], barco: [-2.66, 0.98], alista: [-3.78, 0.56, 0.085], muralla: [-2.86, 0.52, 0.085], muralla_p: [-2.80, -0.46, 0.085], puente: [-3.22, 0.54, 0.085], puente_t: [-2.80, 0.12, 0.085], nave: [-4.30, 0.74], tripulacion: [-3.60, 0.56, 0.085], familia: [-2.82, 0.56, 0.085], atarazana: [2.02, 0.80], ciudad_a: [1.10, 0.80], atarazana_a: [2.02, 0.80] } };
// Zonas que se pueden tocar en mi isla y en la balsa: [x0, x1, y0, y1, alto], y el centro de su letrero
const ZONA = { camino: [-2.10, -0.78, -0.62, 0.66, 0.36], poblado: [-0.70, 0.70, -0.62, 0.66, 0.42], ciudad: [0.78, 2.10, -0.62, 0.66, 0.72], barco: [-4.14, -2.72, -0.98, 0.98, 0.46], alista: [-4.14, -3.38, -0.62, 0.62, 0.46], muralla: [-3.36, -2.70, -0.62, 0.62, 0.60], muralla_p: [-3.36, -2.70, -0.62, 0.16, 0.60], puente: [-4.14, -3.32, -0.62, 0.62, 0.30], puente_t: [-3.36, -2.70, 0.18, 0.64, 0.26], nave: [-5.40, -4.28, -0.62, 0.62, 0.60], tripulacion: [-4.14, -3.34, -0.62, 0.62, 0.42], familia: [-3.30, -2.70, -0.62, 0.10, 0.32], atarazana: [0.78, 2.10, -0.62, 0.66, 0.60], ciudad_a: [0.76, 1.42, -0.62, 0.62, 0.50], atarazana_a: [1.46, 2.14, -0.62, 0.62, 0.45], mazos: [-0.56, 0.56, -0.56, -0.03, 0.30], carta: [-0.32, 0.32, -0.70, 0.02, 0.30], dados: [-0.52, 0.52, 0.10, 0.66, 0.34] };
const LETRERO = { nave: -4.86, tripulacion: -3.72, familia: -3.02, atarazana: 1.44, ciudad_a: 1.10, atarazana_a: 1.80, barco: -3.42, alista: -3.76, muralla: -3.02, puente: -3.74, puente_t: -3.02, camino: -1.44, poblado: 0, ciudad: 1.44, carta: BALSA[0] };
const onda = (x, y, f) => 0.050 * Math.sin(2.3 * x + 1.7 * y + f) + 0.035 * Math.sin(4.1 * x - 2.6 * y + 2 * f) + 0.040 * Math.sin(3.3 * y + 1.3 * f);
// Recorridos posibles de los barcos: [x, y, medio ancho, medio fondo, velocidad]
const RUMBOS = [[-2.3, -6.5, 0.5, 0.35, 0.10], [4.6, -7.2, 0.6, 0.4, 0.085], [-6.7, -1.6, 0.35, 0.7, 0.09], [6.6, 2.0, 0.3, 0.6, 0.075], [-5.9, -3.7, 0.3, 0.35, 0.09], [5.9, -3.9, 0.35, 0.3, 0.085], [-4.7, 4.6, 0.35, 0.3, 0.08], [0.9, 6.1, 0.6, 0.25, 0.08], [-6.2, 1.6, 0.25, 0.5, 0.09], [6.2, -1.0, 0.25, 0.5, 0.08], [-3.0, 5.9, 0.4, 0.25, 0.085], [6.0, 7.4, 0.5, 0.4, 0.07], [-7.6, 7.0, 0.6, 0.4, 0.07], [11.5, 7.0, 0.5, 0.5, 0.07], [-12.0, 8.0, 0.5, 0.5, 0.07]];

export const ISLAS = {
  // Lotes que se crean una sola vez
  creaIslas() {
    const L = (m, n, o) => this.lote(m, n, o), tumba = (g) => M3.eje([1, 0, 0], g);
    this.pz = { camino: L('camino', 60), poblado: L('poblado', 20), ciudad: L('ciudad', 16), ladron: L('ladron', 1), barco: L('barco', 15) }; this.monton = L('camino_p', 45);
    this.islaL = { rival: L('isla_rival', 3), mia: L('isla_mia', 1) }; this.aro = { rival: L('aro_rival', 1, { sombra: false, espejo: false }), mia: L('aro_mia', 1, { sombra: false, espejo: false }) }; this.faroles = [L('farol_no', 6), L('farol_si', 6)];
    this.atril = [L('dorso_r', 40), L('dorso_d', 20)]; this.atril.forEach((l) => { l.giro = tumba(-0.56); }); this.mazoL = L('naipe', 25); this.mazoT = L('dorso_d', 1); this.mazoL.giro = this.mazoT.giro = tumba(-Math.PI / 2);
    this.fic = []; this.islas = null; this.oculto = new Set(); this.enTurno = -1; this.llama = {}; this.nMazo = 25; this.mazosN = null; this.tipos = ['camino', 'poblado', 'ciudad']; this.enCartas = []; this.prisa = 1; this.manita = null;
  },
  // Todas las fichas de una partida, cada una en su isla
  creaFichas(J) {
    this.sinMercantes(); this.fic = []; this.manita = null; this.J = J; this.naves = !!J.jug[0]?.barcos; const q0 = J.jug[0] || {}; this.tropa = !!q0.tropa; this.muelle = this.tropa || !!J.con?.some((m) => CON_MUELLE.has(m)); this.tipos = Object.keys(CUANTAS).filter((t) => (t === 'barco' ? this.naves : TROPA.includes(t) || t === 'muralla' ? this.tropa : t === 'puente' ? !!q0.puentes : t === 'mastin' ? !!q0.mastines && !this.tropa : t === 'carro' ? !!q0.carro : DE_RUMBO.has(t) ? !!J.rumbo : t === 'ciudad' ? !J.rumbo || this.tropa : true)); this.mazosN = J.mur ? J.mur.mazos.map((m) => m.length) : null; this.enCartas = J.jug.map(() => [0, 0]);
    J.jug.forEach((q, j) => { const c = EQUIPOS[q.color]?.lin || [0.6, 0.6, 0.6]; for (const t of this.tipos) for (let n = 0; n < (q.neutro && J.rumbo ? +(t === 'poblado' || t === 'atarazana') : CUANTAS[t]); n++) this.nuevaFicha(t, j, n, c); });   // los barrios de «Rumbo incierto» solo tienen dos edificios
    this.lad = { t: 'ladron', j: -1, n: 0, c: [0, 0, 0], k: 999, id: J.ladron, x: 0, y: 0, z: 0, s: 0, g: 0, a: 0, vuela: false }; this.fic.push(this.lad);
  },
  nuevaFicha(t, j, n, c = EQUIPOS[this.J.jug[j].color]?.lin || [0.6, 0.6, 0.6]) { const p = { t, j, n, c, k: this.fic.length, id: -1, x: 0, y: 0, z: 0, s: 0, g: 0, a: 0, vuela: false }; this.fic.push(p); return p; },
  // Lo que ocupa la isla de cada cual sobre el mar
  caja(tipo) { return (this.J?.rumbo ? CON_RUMBO : this.naves && this.muelle ? CON_TODO : this.naves ? CON_BARCOS : this.muelle ? CON_TROPA : CAJA)[tipo]; },
  aparte(t, tipo = 'mia') { return t === 'barco' && this.muelle && tipo === 'mia' ? APARTE : 0; },
  hueco(t) { return t === 'puente' && (this.tropa || this.J.rumbo) ? 'puente_t' : this.J.rumbo && this.tropa && (t === 'ciudad' || t === 'atarazana') ? t + '_a' : t === 'muralla' && this.tipos.includes('puente') ? 'muralla_p' : t; },   // con guardias, los puentes se aprietan en el muelle
  puesto(t, id, j = this.enTurno) {
    const f = MAPA.f; if (t === 'ladron') return [...this.sitioLadron(id), TAM.ladron * f, -0.35]; if (t === 'nave') return this.amarra(id, j); if (BULTOS.includes(t)) return this.bulto(t, id, j); if (t === 'corsario') return [HEX[id].x, HEX[id].y - 0.10 * f, AGUA - 0.035, TAM.corsario * f, 0.35]; const b = BORDE[id]; if (t === 'camino') return [b.x, b.y, SUELO + 0.03 * f, TAM.camino * f, b.ang]; if (t === 'puente') return [b.x, b.y, SUELO + 0.012 * f, TAM.puente * f, b.ang];
    if (t === 'mula') return [...this.enBorde(id), TAM.mula * f, b.ang]; if (t === 'mastin' || t === 'lobo' || (this.J.asalto && TROPA.includes(t))) return [...this.enBorde(id), TAM[t] * f, ((id * 37) % 11 - 5) * 0.07]; if (t === 'carro') return this.aparca(id, j);
    if (t === 'barco') { const c = b.h.filter((h) => this.firme(h)), k = c.length === 1 ? 0.20 * f : 0, H = HEX[c[0]], d = k ? Math.hypot(b.x - H.x, b.y - H.y) : 1; return [b.x + (k ? (b.x - H.x) / d * k : 0), b.y + (k ? (b.y - H.y) / d * k : 0), AGUA - 0.035, TAM.barco * f, Math.cos(b.ang) < -0.1 ? b.ang + Math.PI : b.ang]; }   // junto a la costa se aparta hacia el mar
    const q = CRUCE[id]; return [q.x, q.y, SUELO, TAM[t] * f, t === 'atarazana' ? this.mira(id) : TROPA.includes(t) ? giroCasa(id) * 1.6 : giroCasa(id) * (t === 'ciudad' || t === 'muralla' ? 0.6 : 1)];
  },
  // Sobre un borde: en el suelo o, si lo hay, encima del camino
  enBorde(e) { const b = BORDE[e]; return [b.x, b.y, SUELO + (this.J.jug.some((p) => p.caminos.includes(e) || p.puentes?.includes(e)) ? 0.066 : 0) * MAPA.f]; },
  // Un carro parado: delante del edificio que haya en su cruce, o en la plaza de un lugar de encargo. Si hay varios, uno al lado de otro
  aparca(v, j) {
    const f = MAPA.f, q = CRUCE[v], J = this.J, L = J.jug.map((p, i) => (p.carro?.v === v ? i : -1)).filter((i) => i >= 0), k = Math.max(0, L.indexOf(j)), n = Math.max(1, L.length), g = this.fic.find((p) => p.t === 'carro' && p.j === j)?.mira ?? 0;
    if (q.c) return [q.x + (k % 2 ? 0.05 : -0.03) * f, q.y - (k - (n - 1) / 2) * 0.25 * f, SUELO * (1 - f) + 0.120 * f, TAM.carro * f, g]; const casa = J.jug.some((p) => p.poblados.includes(v) || p.ciudades.includes(v)); return [q.x + (k % 2 ? 0.10 : 0) * f, q.y - ((casa ? 0.36 : 0) + k * 0.25) * f, SUELO + 0.02 * f, TAM.carro * f, g];
  },
  casa(t, j, n) { const I = this.islas?.[j], S = I && !(this.tropa && BULTOS.includes(t)) && (SITIO[I.tipo][this.hueco(t)] || SITIO[I.tipo][t]); if (!S?.[n]) return null; const [x, y, z, g, e = 1] = S[n]; return [I.x + (x + this.aparte(t, I.tipo)) * I.s, I.y + y * I.s, z * I.s + I.z, TAM[t] * I.s * e, g]; },
  lugarDe(p) { return p.id >= 0 && !(p === this.lad && !this.J.hex[p.id]) ? this.puesto(p.t, p.id, p.j) : this.casa(p.t, p.j, p.n); },
  asienta(p) { const v = this.lugarDe(p); if (v) [p.x, p.y, p.z, p.s, p.g] = v; else p.s = 0; this.revuelta = true; },
  // Pasa las fichas a los lotes que se dibujan
  vuelca() {
    if (this.J?.rumbo) this.sigueCarga(); this.revuelta = false; const P = this.pz; for (const t in P) P[t].vacia(); this.monton.vacia();
    for (const p of this.fic) { if (!(p.s > 0) || p.obra || (p.t === 'camino' && p.id >= 0 && p.id === this.J.jug[p.j]?.rota)) continue; const I = this.islas?.[p.j], m = this.modeloDe(p), l = p.t === 'camino' && p.id < 0 && !p.vuela && I && I.tipo === 'rival' ? this.monton : (P[m] ||= this.mod[m] && this.lote(m, 8)); if (!l) continue; if (l.n >= l.cap) l.crece(l.cap * 2); l.d.set([p.x, p.y, p.z, p.s, p.g, LIBRE, (p.t === 'barco' && !p.vuela) || (p.t === 'nave' && (!p.vuela || p.surca)) || p.flota >= 0 ? 2.5 : 0, ((p.flota >= 0 ? p.flota : p.k) * 0.31) % 1, p.c[0], p.c[1], p.c[2], this.manita?.p === p ? 0.34 : p.a], l.n * 12); l.n++; l.sucio = true;
      if (p.t === 'barco' && p.id >= 0 && this.mod.armas && this.J.jug[p.j]?.guerra?.includes(p.id)) { const q = (P.armas ||= this.lote('armas', 8)); if (q.n >= q.cap) q.crece(q.cap * 2); q.d.set(l.d.subarray((l.n - 1) * 12, l.n * 12), q.n * 12); q.n++; q.sucio = true; }   // un barco de guerra lleva además escudos, espolón y gallardete
      if (p.carga && this.mod['carga_' + p.carga]) { const m = 'carga_' + p.carga, l = (P[m] ||= this.lote(m, 4)), d = -0.02 * p.s; l.mete(copia(p.x + Math.cos(p.g) * d, p.y + Math.sin(p.g) * d, p.z + ((p.nv || 1) > 1 ? 0.142 : 0.078) * p.s, p.s * 0.95, p.g)); } }   // lo que lleva el carro, en la baca
  },
  // Una ciudad con monumento y un guardia despierto o dormido se dibujan con otro modelo
  modeloDe(p) { const n = TROPA.indexOf(p.t); return n >= 0 ? `guardia_${n + 1}_${p.on ? 1 : 0}` : p.t === 'carro' ? `carro_${p.nv || 1}` : p.t === 'ciudad' && p.mon >= 0 && p.id >= 0 ? `monumento_${p.mon}` : p.t; },
  libre(t, j) { let m = null; for (const p of this.fic) if (p.t === t && p.j === j && p.id < 0 && (!m || p.n > m.n)) m = p; return m; },   // la de arriba del montón

  // Pone al día caminos, poblados, ciudades y ladrón: lo nuevo sale de la isla de su dueño y lo que se retira vuelve a ella.
  // Devuelve cuánto tardan en segundos; alCaer(ficha) suena al posarse cada una en el tablero
  piezas(J, anima = true, alCaer) {
    this.J = J; if (!this.fic.length) this.creaFichas(J); const an = anima && !this.calmado, mano = this.manita?.p, V = [];
    J.jug.forEach((q, j) => [['ciudad', q.darsenas ? q.ciudades.filter((v) => !(v in q.darsenas)) : q.ciudades], ...(q.darsenas ? [['atarazana', Object.keys(q.darsenas).map(Number)], ['nave', q.naves.map((x) => 1000 + x.e * 10 + x.id)]] : []), ['poblado', q.poblados], ['camino', q.caminos], ['barco', q.barcos || []], ['puente', q.puentes || []], ...(this.tropa ? [] : [['mastin', q.mastines || []]]), ['carro', q.carro?.v >= 0 ? [q.carro.v] : []], ...(q.tropa ? [...TROPA.map((t, i) => [t, q.tropa.filter((g) => g.n === i + 1).map((g) => g.v)]), ['muralla', q.muros]] : [])].forEach(([t, L]) => {
      const faltan = new Set(L); for (const p of this.fic) if (p.t === t && p.j === j && p.id >= 0) { if (faltan.has(p.id)) faltan.delete(p.id); else { p.id = -1; V.push([p, 0]); } }
      for (const id of faltan) { const p = mano && mano.t === t && mano.j === j && mano.id < 0 ? mano : this.libre(t, j) || (this.tropa && t === 'poblado' ? this.nuevaFicha(t, j, 9) : null); if (!p) continue; p.id = id; V.push([p, (t === 'ciudad' || t === 'atarazana') && p !== mano ? 0.12 : 0]); }
    }));
    const nuevo = this.lad.id !== J.ladron && J.ladron >= 0 && an && this.vive(); if (this.lad.id !== J.ladron || mano === this.lad) { this.lad.id = J.ladron; V.push([this.lad, 0]); } if (V.some(([p]) => p === mano)) this.manita = null;
    let seg = 0; V.forEach(([p, e]) => { if (an) seg = Math.max(seg, p === this.lad && nuevo ? this.llegaLadron(p, p === mano, alCaer) : e + this.viaja(p, e, p.id >= 0 ? alCaer : null, p === mano)); else { this.para(p); this.asienta(p); } }); this.fic.forEach((p) => { if (!p.s) this.asienta(p); }); if (J.rumbo) { seg = Math.max(seg, this.cargas(J, an, mano, alCaer)); this.arrima(an); } if (this.tropa || J.carretas) this.estados(an); this.ponAnadidos(anima);
    this.apaga(J.ladron); this.luces(); this.avisos(); return seg;
  },
  // Quién está despierto y qué ciudades tienen monumento. Lo que cambia da un brinco
  estados(anima) {
    const J = this.J; for (const p of this.fic) {
      const n = TROPA.indexOf(p.t); if (n >= 0) { const on = p.id >= 0 && !!J.jug[p.j].tropa.find((g) => g.v === p.id)?.a; if (on === !!p.on) continue; p.on = on; } else if (p.t === 'carro') { const c = J.jug[p.j].carro; if (c.nv === (p.nv || 1) && c.carga === (p.carga ?? null)) continue; p.nv = c.nv; p.carga = c.carga; } else if (p.t === 'ciudad' && J.mur) { const g = p.id < 0 ? -1 : J.mur.torreV.indexOf(p.id); if (g === (p.mon ?? -1)) continue; p.mon = g; } else continue;
      if (anima && p.id >= 0 && !p.vuela) { const z = this.lugarDe(p)[2]; this.anima(0.42, (k) => { if (p.vuela) return; p.z = z + Math.sin(k * Math.PI) * 0.22 * MAPA.f; this.revuelta = true; }, 0, 'b' + p.k); }
    } this.revuelta = true;
  },
  // Un barco del extremo o un guardia que cambia de sitio va directo al nuevo, sin pasar por su isla
  navega(j, de, a, alCaer, tipos = ['barco']) { const p = this.fic.find((q) => tipos.includes(q.t) && q.j === j && q.id === de); if (!p) return 0; p.id = a; if (this.manita?.p === p) this.manita = null; if (this.calmado) { this.para(p); this.asienta(p); return 0; } if (p.t === 'carro') p.mira = CRUCE[a].x < CRUCE[de].x - 0.01 ? Math.PI : 0; return this.viaja(p, 0, alCaer, false, p.t === 'barco' || p.t === 'carro'); },
  para(p) { if (p.hilo) this.corta(p.hilo); p.vuela = false; this.anims = this.anims.filter((a) => a.id !== 'f' + p.k); },
  // Un salto en arco desde donde está la ficha hasta su sitio
  viaja(p, espera = 0, alCaer = null, enMano = false, raso = false) {
    if (p.hilo) this.corta(p.hilo); const B = this.lugarDe(p); if (!B) { this.para(p); p.s = 0; this.revuelta = true; return 0; } if (!p.s) { [p.x, p.y, p.z, p.s, p.g] = B; p.z += 1.3; }
    const a = [p.x, p.y, p.z, p.s, p.g], d = Math.hypot(B[0] - a[0], B[1] - a[1]), corto = d < 0.7, seg = (corto ? 0.36 : raso && p.t === 'carro' ? 0.34 + d * 0.22 : 0.86 + Math.min(0.34, d * 0.026)) * this.prisa, v0 = corto || enMano || (raso && p.t === 'carro') ? 0 : 0.17, v1 = corto ? 0.55 : 0.84, alto = corto || raso ? 0 : 0.85 + d * 0.10, per = p.t === 'camino' || p.t === 'barco' || p.t === 'puente' ? Math.PI : 2 * Math.PI, H = raso && p.t === 'carro' ? Math.atan2(B[1] - a[1], B[0] - a[0]) : null, tuerza = (x, y, u) => x + (((y - x) % (2 * Math.PI) + 3 * Math.PI) % (2 * Math.PI) - Math.PI) * u; let ya = false; p.vuela = true;
    this.anima(seg, (k) => {
      const b = this.lugarDe(p) || a, dg = ((b[4] - a[4]) % per + per * 1.5) % per - per / 2;
      if (k < v0) { const u = k / v0; p.z = a[2] + Math.sin(u * Math.PI) * 0.20 * a[3]; p.s = a[3] * (1 + 0.05 * Math.sin(u * Math.PI)); }
      else if (k < v1) { const u = (k - v0) / (v1 - v0), q = corto ? u : suave(u); p.x = mezcla(a[0], b[0], q); p.y = mezcla(a[1], b[1], q); p.z = corto ? mezcla(a[2], b[2], u * u) : mezcla(a[2], b[2], q) + alto * 4 * u * (1 - u); p.s = mezcla(a[3], b[3], q); p.g = H === null ? a[4] + dg * q : u < 0.2 ? tuerza(a[4], H, u / 0.2) : u > 0.85 ? tuerza(H, b[4], (u - 0.85) / 0.15) : H; }   // un carro rueda mirando hacia donde va
      else { const u = (k - v1) / (1 - v1); [p.x, p.y, p.z, , p.g] = b; p.s = b[3] * (1 + 0.11 * Math.sin(u * Math.PI)); if (!ya) { ya = true; alCaer?.(p); } }
      this.revuelta = true; if (k >= 1) { p.vuela = false; this.asienta(p); if (this.seAlza(p)) this.obra(p); this.luces(); }
    }, espera, 'f' + p.k); this.luces(); return seg;
  },

  // ---------- la ficha que se lleva en la mano: elegida con un toque o arrastrada ----------
  coge(t, j, de = -1) { if (!this.islas) return null; this.deja(); const p = t === 'ladron' ? this.lad : de >= 0 ? this.fic.find((q) => (q.t === t || (t === 'guardia' && TROPA.includes(q.t))) && q.j === j && q.id === de) : this.libre(t, j); if (!p) return null; if (!p.s) { if (p !== this.lad) return null; [p.x, p.y, p.z, p.s, p.g] = [this.bal[0], this.bal[1], 0.4, 0.5, -0.35]; }   // un ladrón que aún no ha entrado sale de la balsa
    this.para(p); this.manita = { p, q: null, sitio: -1 }; this.luces(); this.avisos(); return p; },
  lleva(px, py) { const M = this.manita; if (!M) return; const q = this.suelo(px, py, 0.5); if (q) M.q = q; },   // sigue al puntero, a media altura
  sobre(id) { if (this.manita) this.manita.sitio = id; },   // se posa en el aire sobre un sitio válido
  deja() { const M = this.manita; if (!M) return; this.manita = null; if (this.calmado) { this.asienta(M.p); this.luces(); } else this.viaja(M.p, 0, null, true); this.avisos(); },
  reposaMano() { const M = this.manita; if (M) { M.q = null; M.sitio = -1; } },   // vuelve a flotar sobre su montón
  sigueMano(dt) {
    const M = this.manita; if (!M) return; const p = M.p, c = this.lugarDe(p); let m;
    if (M.sitio >= 0) { m = this.puesto(p.t, M.sitio, p.j); m[2] += (p.t === 'ciudad' || p.t === 'atarazana' ? 0.46 : 0.17) * MAPA.f; } else if (M.q) m = [M.q[0], M.q[1], 0.5, TAM[p.t] * 1.18 * MAPA.f, p.t === 'ladron' ? -0.35 : 0]; else m = c ? [c[0], c[1], c[2] + (p.t === 'ladron' ? 0.24 : 0.34 * c[3]), c[3] * 1.06, c[4]] : [p.x, p.y, p.z, p.s, p.g];
    const k = this.calmado ? 1 : 1 - Math.exp(-dt * 15), per = p.t === 'camino' || p.t === 'barco' || p.t === 'puente' ? Math.PI : 2 * Math.PI, dg = ((m[4] - p.g) % per + per * 1.5) % per - per / 2;
    p.x += (m[0] - p.x) * k; p.y += (m[1] - p.y) * k; p.z += (m[2] + (this.calmado ? 0 : 0.028 * Math.sin(this.t * 3.4)) - p.z) * k; p.s += (m[3] - p.s) * k; p.g += dg * k; this.revuelta = true;
  },

  // ---------- montaje de las islas en los huecos que deja la interfaz ----------
  // L: por cada asiento, { j, mia, rect: [x, y, ancho, alto] en píxeles }. Sin L, el mar queda despejado (menú)
  coloca(L) {
    this.huecos = L; if (L && this.enCasa) return;   // esperan a que la sala desaparezca
    if (!L) { if (!this.islas) return; this.islas = null; this.despeja(); return; }
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight, VP = this.vista(this.distM, 0, 0.93, 0, 0, this.zonaM).VP, iVP = M4.inv(VP), S = [];
    const pr = (x, y, z = 0) => { const v = M4.por(VP, [x, y, z, 1]); return [(v[0] / v[3] * 0.5 + 0.5) * w, (0.5 - v[1] / v[3] * 0.5) * h]; }, su = (px, py) => this.suelo(px, py, 0, iVP) || [0, 0];
    for (const { j, mia, rect: [rx, ry, rw, rh] } of L) {
      const tipo = mia ? 'mia' : 'rival', C = this.caja(tipo), cx = rx + rw / 2, cy = ry + rh / 2 - (mia || rh > 8 ? 0 : 21); let s = 1, [x, y] = su(cx, cy);   // sin sitio para ella, la isla se queda detrás del nombre
      for (let i = 0; i < 7; i++) {
        const P = [[0, 2], [1, 2], [0, 3], [1, 3]].map(([a, b]) => pr(x + C[a] * s, y + C[b] * s)); if (!mia) P.push(pr(x, y + 0.75 * s, 0.68 * s)); const X = P.map((p) => p[0]), Y = P.map((p) => p[1]), x0 = Math.min(...X), x1 = Math.max(...X), y0 = Math.min(...Y), y1 = Math.max(...Y);
        const A = su(cx, cy), B = su((x0 + x1) / 2, (y0 + y1) / 2); x += A[0] - B[0]; y += A[1] - B[1]; s = Math.max(0.5, Math.min(TOPE[tipo], s * Math.min(rw / (x1 - x0), rh / (y1 - y0))));
      }
      S[j] = { j, tipo, x, y, s, z: this.islas?.[j]?.z ?? 0 };
    }
    const antes = !!this.islas; this.islas = S; if (!antes && this.estreno && !this.calmado) S.forEach((I, i) => { if (I) this.surge(I.j, (this.sala ? 0.05 : 0.25) + i * 0.12); }); this.estreno = false; this.despeja();
  },
  surge(j, e) { this.islas[j].z = -1.5; this.islas[j].honda = true; this.anima(0.95, (k) => { const I = this.islas?.[j]; if (!I) return; const c = 1.70158; I.z = -1.5 * -((c + 1) * (k - 1) ** 3 + c * (k - 1) ** 2); if (I.honda && I.z > -0.22) { I.honda = false; this.costa(); } if (k >= 1) I.z = 0; this.ponIslas(); }, e, 'isla' + j); },   // la orilla aparece cuando la isla asoma
  // Aparta islotes y barcos, rehace la orilla y recoloca todo lo que hay en las islas
  despeja() {
    const I = this.info, M = this.islas?.find((x) => x?.tipo === 'mia'), C = (this.islas || []).filter(Boolean).map((S) => this.caja(S.tipo).map((v, i) => v * S.s + (i < 2 ? S.x : S.y))), dist = (x, y) => Math.min(9, ...C.map(([a, b, c, d]) => Math.hypot(Math.max(a - x, 0, x - b), Math.max(c - y, 0, y - d))));
    this.oculto = new Set(I.islotes.flatMap(([x, y, r], q) => (this.enCasa || dist(x, y) < r * 1.15 + 0.30 ? [q] : []))); this.islotes.forEach((l, q) => { const no = this.oculto.has(q); l.cambia(0, 3, no ? 0 : 1); this.plantas[q].forEach(([v, i, s]) => v.cambia(i, 3, no ? 0 : s)); });
    const R = RUMBOS.filter(([x, y, a, b]) => dist(x, y) > Math.max(a, b) + 0.75 && I.islotes.every(([u, v, r], q) => this.oculto.has(q) || Math.hypot(u - x, v - y) > r + Math.max(a, b) + 0.5)); this.rumbo = [0, 1, 2, 3].map((i) => R[i] || [40 + i, 40, 0, 0, 0.1]);
    { const r = Math.max(6.6, ...C.map((v) => Math.max(-v[0], v[1], -v[2], v[3]) + 0.3)); this.luzL = this.enCasa ? 15 : Math.min(this.costaL, r); this.hitos = serie(12, (k) => [5.35 * Math.cos(k * Math.PI / 6), 5.35 * Math.sin(k * Math.PI / 6), k % 2 ? 0.95 : 0]).concat(C.flatMap(([a, b, c, d]) => [[a, c, 0], [b, c, 0], [a, d, 0], [b, d, 0], [a, d, 1.1], [b, d, 1.1]])); }
    if (M) { this.bal = [M.x + BALSA[0] * M.s, M.y + BALSA[1] * M.s]; this.balS = BALSA[2] * M.s; } else { this.balS = 1.05; this.colocaBalsa(); } this.costa(); this.ponIslas(); if (this.tropa) { this.estela = this.buscaFlota(); if (this.fic.length) this.ponAnadidos(false); } else if (this.J?.con && this.fic.length) this.ponAnadidos(false); this.luces();
  },
  // Coloca los modelos de las islas y las fichas que descansan en ellas
  ponIslas() {
    const A = this.islaL, S = (this.islas || []).filter(Boolean), M = S.find((x) => x.tipo === 'mia'); A.rival.vacia(); A.mia.vacia(); A.muelle?.vacia(); A.muelle_c?.vacia(); if (M && this.tropa && this.mod.muelle_guardia) (A.muelle ||= this.lote('muelle_guardia', 1)).mete(copia(M.x + MUELLE * M.s, M.y, M.z, M.s, 0, LIBRE, 0, 0.4, EQUIPOS[this.J.jug[M.j].color].lin)); else if (M && this.muelle && this.mod.muelle_camino) (A.muelle_c ||= this.lote('muelle_camino', 1)).mete(copia(M.x + MUELLE * M.s, M.y, M.z, M.s, 0, LIBRE, 0, 0.4, EQUIPOS[this.J.jug[M.j].color].lin)); S.forEach((I) => A[I.tipo].mete(copia(I.x, I.y, I.z, I.s, 0, LIBRE, 0, I.j * 0.27, EQUIPOS[this.J.jug[I.j].color].lin)));
    const z = AGUA + 0.03 + (M ? M.z : 0); this.balsa.vacia(); this.balsaM?.vacia(); (this.mazosN && this.mod.balsa_mazos ? (this.balsaM ||= this.loteAjeno('balsa_mazos')) : this.balsa).mete(copia(this.bal[0], this.bal[1], z, this.balS, M ? 0 : 0.2)); this.balZ = z; if (!this.rodando) this.ponDados();
    for (const p of this.fic) if (p.id < 0 && !p.vuela && this.manita?.p !== p) this.asienta(p); this.avisos(); this.ponCartas(); this.ponMazo(); this.exSucio = true;
  },
  // Avisos en el entorno: farol encendido y aro para quien tiene el turno; en mi isla, un farol por cada montón que me puedo permitir
  avisos() {
    const F = this.faroles, S = this.islas || []; F.forEach((l) => l.vacia()); this.aro.rival.vacia(); this.aro.mia.vacia(); const oro = [2.7, 1.5, 0.42].map((v) => v / this.pal.exp[0]); this.focos = [];   // de día la llama sola no se distingue: brilla el farol entero
    S.forEach((I) => { if (!I) return; const c = EQUIPOS[this.J.jug[I.j].color].lin, tu = I.j === this.enTurno, f = 1 / this.pal.exp[0]; if (tu) this.aro[I.tipo].mete(copia(I.x, I.y, AGUA + 0.02 + I.z, I.s, 0, LIBRE, 3, 0, c.map((v) => (v * 2.6 + 0.05) * f), 1)); Object.keys(FAROL[I.tipo]).forEach((t) => { if (t !== 'turno' && !this.tipos.includes(t)) return; const [x, y, z = 0.05] = FAROL[I.tipo][this.hueco(t)]; const si = I.tipo === 'mia' ? !!this.llama[t] : tu, X = I.x + (x + this.aparte(t, I.tipo)) * I.s, Y = I.y + y * I.s; F[+si].mete(copia(X, Y, z * I.s + I.z, 0.95 * I.s, 0, LIBRE, 0, 0, oro, si ? 0.95 / (0.65 + this.pal.lamp[0]) : 0)); if (si) this.focos.push([X, Y - 0.10 * I.s, I.s]); }); });
    const M = S.find((x) => x?.tipo === 'mia'); for (const p of this.fic) p.a = M && p.j === M.j && p.id < 0 && !p.vuela && this.llama[p.t] ? 0.16 : 0; this.revuelta = true;
  },
  puede(o) { const k = JSON.stringify(o); if (k === this.llamaK) return; this.llamaK = k; for (const p of this.fic) if (p.id < 0 && !p.vuela && this.manita?.p !== p) this.asienta(p); this.llama = o; this.avisos(); this.ponMazo(); if (!this.rodando) this.ponDados(); this.luces(); },
  turno(j) { if (j === this.enTurno) return; this.enTurno = j; this.avisos(); this.luces(); },
  // La ficha de arriba de cada montón que me puedo permitir da un brinco de vez en cuando; los dados, cuando toca tirarlos
  brinca() {
    const M = this.islas?.find((x) => x?.tipo === 'mia'); if (!M || this.calmado) return; const t = this.t, b = (f) => Math.max(0, Math.sin(t * 2.3 + f)) ** 10;
    this.tipos.forEach((k, i) => { if (!this.llama[k]) return; const p = this.libre(k, M.j); if (!p || p.vuela || this.manita?.p === p) return; const c = this.casa(k, M.j, p.n); p.z = c[2] + b(i * 1.1) * 0.13 * M.s; this.revuelta = true; });
    if (this.llama.carta && this.mazoT.n) this.mazoT.cambia(0, 2, this.mazoZ + b(3.3) * 0.11 * M.s); if (this.llama.mazos && this.mazosN) this.tapas?.forEach((l, i) => { if (l.n) l.cambia(0, 2, this.tapaZ[i] + b(3.3 + i * 0.7) * 0.11 * M.s); }); if (this.llama.dados && !this.rodando) this.dado.forEach((d, i) => d.cambia(0, 2, this.dadoZ + b(i * 0.5) * 0.16 * M.s));
  },

  // ---------- cartas: las de los rivales en su atril y el mazo en la balsa ----------
  cartasDe(j, nr, nd) { const a = this.enCartas[j]; if (a && a[0] === nr && String(a[1]) === String(nd)) return; this.enCartas[j] = [nr, nd]; this.ponCartas(); },   // nd: cuántas de desarrollo o, por mazos, de ciudad
  ponCartas() {
    const [R, D] = this.atril; R.vacia(); D.vacia(); this.atrilM?.forEach((l) => l.vacia()); (this.islas || []).forEach((I) => {
      if (!I || I.tipo !== 'rival') return; const [nr, q] = this.enCartas[I.j] || [0, 0], G = Array.isArray(q) ? q.flatMap((v, g) => Array(v).fill(g)) : null, nd = G ? G.length : q, n = nr + nd; if (!n) return; if (G && !this.atrilM && this.mod.dorso_c0) this.atrilM = [0, 1, 2].map((g) => { const l = this.lote('dorso_c' + g, 8); l.giro = R.giro; return l; }); const A = 0.33, x0 = -0.16, x1 = 1.17, hueco = nr && nd ? 0.10 : 0, p = Math.min(0.215, (x1 - x0 - hueco) / Math.max(1, n - 1)), e = Math.atan(0.085 * A / p);
      for (let k = 0; k < n; k++) { const d = k >= nr; (d ? (G && this.atrilM?.[G[k - nr]]) || D : R).mete(copia(I.x + (x0 + k * p + (d ? hueco : 0)) * I.s, I.y - 0.625 * I.s, 0.088 * I.s + I.z, A * I.s, e, LIBRE, 0, (k * 0.37) % 1)); }
    });
  },
  atrilEn(j) { const I = this.islas?.[j]; return I ? this.proyecta(I.x + (I.tipo === 'rival' ? 0.5 : 0) * I.s, I.y - 0.5 * I.s, 0.3 * I.s) : null; },   // en la pantalla
  mazo(n) { if (n === this.nMazo) return; this.nMazo = n; this.ponMazo(); this.luces(); },
  mazos(L) { if (String(L) === String(this.mazosN)) return; this.mazosN = L; this.ponMazo(); this.luces(); },   // los tres de «Murallas»
  ponMazo() {
    const L = this.mazoL, T = this.mazoT, s = this.balS, n = this.nMazo, A = 0.42 * s, e = 0.028 * A, y = this.bal[1] - 0.604 * s; L.vacia(); T.vacia(); this.tapas?.forEach((l) => l.vacia());
    if (this.mazosN && this.mod.dorso_c0) {
      this.tapas ||= [0, 1, 2].map((g) => { const l = this.loteAjeno('dorso_c' + g); l.giro = T.giro; return l; }); const B = 0.305 * s, f = 0.028 * B; this.tapaZ = this.mazosN.map((q, g) => { const x = this.bal[0] + (g - 1) * 0.372 * s, v = this.bal[1] - 0.505 * s, z = this.balZ + 0.054 * s; for (let k = 0; k < q; k++) L.mete(copia(x + tuerce(k, 7, 9) * 0.010 * s, v + tuerce(k, 5, 11) * 0.010 * s, z + (k + 0.5) * f, B, tuerce(k, 4, 13) * 0.05)); const a = z + q * f + 0.022 * B; if (q) this.tapas[g].mete(copia(x, v, a, B, tuerce(q, 5, 7) * 0.05)); return a; }); return;
    }
    if (!n) return;
    for (let k = 0; k < n; k++) L.mete(copia(this.bal[0] + tuerce(k, 7, 9) * 0.012 * s, y + tuerce(k, 5, 11) * 0.012 * s, this.balZ + 0.058 * s + (k + 0.5) * e, A, tuerce(k, 4, 13) * 0.05)); this.mazoZ = this.balZ + 0.058 * s + n * e + 0.022 * A; T.mete(copia(this.bal[0], y, this.mazoZ, A, tuerce(n, 5, 7) * 0.06));
  },

  // ---------- lo que se puede tocar ----------
  zona3(k) { const M = this.islas?.find((x) => x?.tipo === 'mia'); if (!M) return null; const Z = ZONA[this.hueco(k)], b = k === 'carta' || k === 'dados' || k === 'mazos', s = b ? this.balS : M.s, x = b ? this.bal[0] : M.x + this.aparte(k) * M.s, y = b ? this.bal[1] : M.y; return [x + Z[0] * s, x + Z[1] * s, y + Z[2] * s, y + Z[3] * s, Z[4] * s]; },
  pilaEn(px, py, margen = 0) {   // el montón, el mazo o los dados que hay bajo el puntero
    for (const k of [...(this.mazosN ? ['mazos'] : this.J?.rumbo ? [] : ['carta']), 'dados', ...['poblado', 'camino', 'ciudad', 'atarazana', 'barco', 'nave', 'alista', 'muralla', 'puente', ...(this.tropa ? [] : ['familia', 'tripulacion'])].filter((t) => this.tipos.includes(t))]) { const z = this.zona3(k); if (!z) return null; let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (const x of [z[0], z[1]]) for (const y of [z[2], z[3]]) for (const h of [0, z[4]]) { const q = this.proyecta(x, y, h); a = Math.min(a, q[0]); b = Math.max(b, q[0]); c = Math.min(c, q[1]); d = Math.max(d, q[1]); } if (px >= a - margen && px <= b + margen && py >= c - margen && py <= d + margen) return k; } return null;
  },
  ladronEn(px, py, margen = 0) { const p = this.lad, a = this.proyecta(p.x, p.y, p.z), b = this.proyecta(p.x, p.y, p.z + 0.4); return Math.hypot(px - (a[0] + b[0]) / 2, py - (a[1] + b[1]) / 2) < Math.max(16, a[1] - b[1]) * 0.8 + margen; },
  islaEn(px, py) { const q = this.suelo(px, py, 0.1); return q ? (this.islas || []).findIndex((I) => { if (!I) return false; const C = this.caja(I.tipo), x = (q[0] - I.x) / I.s, y = (q[1] - I.y) / I.s; return x > C[0] && x < C[1] && y > C[2] && y < C[3]; }) : -1; },   // de quién es la isla que hay bajo el puntero
  // Centro del borde delantero de cada montón, donde va su letrero: con la cámara actual o con la de partida
  ancla(k, base = false) { const M = this.islas?.find((x) => x?.tipo === 'mia'); if (!M) return null; const VP = base || !this.VP ? this.vista(this.distM, 0, 0.93, 0, 0, this.zonaM).VP : this.VP; return this.proyecta(M.x + ((LETRERO[this.hueco(k)] ?? LETRERO[k]) + this.aparte(k)) * M.s, M.y - 0.66 * M.s, 0.05 * M.s, VP); },

  // Distancia a la orilla (isla, islotes e islas de las fichas), para la profundidad del agua y la espuma
  costa() {
    const gl = this.gl, n = this.costaN, L = this.costaL, I = this.info, c = (i) => ((i + 0.5) / n * 2 - 1) * L;
    const J = this.J, K = JSON.stringify([MAPA.f, J?.celdas, J?.hex.map((h) => (h.t === 'mar' || h.t === 'niebla' || h.t === 'atunes' ? 0 : AGUAS.has(h.t) ? h.t : 1))]), g = (v) => Math.max(0, Math.min(n, Math.round((v / L * 0.5 + 0.5) * n)));
    if (this.costaK !== K && (!J || this.mapaN === MAPA.n)) {   // el tablero solo se vuelve a medir si cambia la tierra
      this.costaK = K; const B = (this.costaB = new Float32Array(n * n).fill(3)), A = [0, Math.PI / 3, 2 * Math.PI / 3].map((a) => [Math.cos(a), Math.sin(a)]), F = MAPA.f, R = F + 3;
      if (J) HEX.forEach((q, h) => { const t = J.hex[h].t; if (t === 'mar' || t === 'niebla' || t === 'atunes') return; const r = { islote: 0.52, telar: 0.74, consulado: 0.56 }[t];
        for (let j = g(q.y - R); j < g(q.y + R); j++) for (let i = g(q.x - R); i < g(q.x + R); i++) { const x = c(i) - q.x, y = c(j) - q.y, k = j * n + i; let e; if (r) e = Math.hypot(x, y) - (r + 0.05 * Math.sin(3 * Math.atan2(y, x) + h)) * F; else { e = -9; for (const a of A) e = Math.max(e, Math.abs(x * a[0] + y * a[1])); e -= 0.838 * F; } if (e < B[k]) B[k] = e; } });
    }
    // dos distancias por punto: a toda la tierra y solo a los islotes de alrededor, que ya estaban antes de nacer la isla
    const q0 = new Float32Array(n * n).fill(3); let d = q0; const pasa = (x, y, r, f) => { for (let j = g(y - r); j < g(y + r); j++) for (let i = g(x - r); i < g(x + r); i++) { const k = j * n + i, m = f(c(i) - x, c(j) - y); if (m < d[k]) d[k] = m; } };
    I.islotes.forEach(([x, y, r], q) => { if (this.oculto.has(q)) return; const O = I.orillas[q]; pasa(x, y, r * 1.5 + 2, (u, v) => { const t = ((Math.atan2(v, u) / Math.PI * 24) + 48) % 48, a = Math.floor(t); return (Math.hypot(u, v) - mezcla(O[a % 48], O[(a + 1) % 48], t - a)) * 1.6; }); });
    d = this.costaB.map((v, k) => Math.min(v, q0[k])); (this.islas || []).forEach((S) => { if (!S || S.honda) return; const [a, b, r, f] = I.islas[S.tipo], s = S.s; pasa(S.x, S.y, Math.max(a, b) * s + 2.2, (u, v) => { const x = u / s, y = v / s, qx = Math.abs(x) - a + r, qy = Math.abs(y) - b + r; return (Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r + onda(x, y, f)) * s; }); });
    const o = new Float32Array(n * n * 2); for (let k = 0; k < n * n; k++) { o[k * 2] = d[k]; o[k * 2 + 1] = q0[k]; }
    if (this.tCosta) { gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, this.tCosta); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, n, n, gl.RG, gl.FLOAT, o); } return o;
  },
};
