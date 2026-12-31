// La partida compartida. La pantalla común lleva al árbitro (Sala): guarda la partida buena, comprueba cada jugada y la reparte. Todas las mesas, la de la pantalla y las de los móviles, son copias que aplican
// las mismas jugadas en el mismo orden: el motor es determinista (el azar va dentro de J), así que acaban igual. Tras cada una se compara una huella, y si algo no casa se pide la partida entera.
import { Partida } from './motor.js';
import { EQUIPOS } from './paletas.js';
import { guarda, lee } from './util.js';
import { abre, entra, nuevoCodigo } from './red.js';

export const huella = (J) => { const s = JSON.stringify(J); let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
const COLORES = Object.keys(EQUIPOS), limpia = (n) => String(n || '').replace(/\s+/g, ' ').trim().slice(0, 14), copia = (x) => JSON.parse(JSON.stringify(x));
export const ficha = () => { let f = lee('ficha'); if (!f) { f = Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, '0')).join(''); guarda('ficha', f); } return f; };   // con ella, quien recarga vuelve a su sitio

// Lo que ve una mesa de la red: jugadas que llegan en orden, y avisos de que algo ha cambiado
class Cable {
  constructor(o) { Object.assign(this, { cola: [], pend: false, oye: [], corta: null, tele: false, yo: -1, ofertas: new Map() }, o); }
  mete(m) { if (m.a?.t === '_bot' && m.a.j === this.yo) this.corta?.(null); this.cola.push(m); this.despierta(); }
  despierta() { this.oye.splice(0).forEach((f) => f()); }
  llega() { return this.cola.length ? Promise.resolve() : new Promise((ok) => this.oye.push(ok)); }
  corte() { return new Promise((ok) => { this.corta = ok; }); }
  reinicia(J, n) { this.cola = [{ J, n }]; this.pend = false; this.corta?.(null); this.despierta(); }
}

export class Sala {
  constructor(avisa) { this.avisa = avisa; this.sillas = []; this.P = null; this.n = 0; this.tratos = new Map(); this.cable = new Cable({ tele: true, manda: (a) => this.juega(a, -1), pide: () => this.cable.reinicia(copia(this.P.J), this.n), ofrece: (j, t, L) => this.ofrece(j, t, L), sala: this }); }
  static guardada() { const s = lee('sala'); return s?.J && s.J.fase !== 'fin' ? s : null; }
  async abre(previa = null) {
    if (previa) { this.sillas = previa.sillas.map((s) => ({ ...s, con: null })); this.P = new Partida({ J: previa.J }); this.n = previa.n || 0; }
    const antes = []; for (let i = 0; ; i++) { try { this.red = await abre(previa?.codigo || nuevoCodigo(), { mensaje: (c, m) => (this.red ? this.oye(c, m) : antes.push([c, m])), sale: (c) => this.sale(c) }); break; } catch (e) { if (e.tipo !== 'unavailable-id' || previa || i > 3) throw e; } } this.codigo = this.red.codigo; setTimeout(() => antes.forEach(([c, m]) => this.oye(c, m))); return this;
  }
  get dentro() { return this.sillas.filter((s) => s.con); }
  silla(c) { return this.sillas.find((s) => s.con === c); }
  color(quiere, de) { const no = this.sillas.filter((s) => s !== de).map((s) => s.color); return !no.includes(quiere) && COLORES.includes(quiere) ? quiere : COLORES.find((c) => !no.includes(c)); }
  nombre(n, de) { n = limpia(n) || 'Vecino'; let k = n, i = 2; while (this.sillas.some((s) => s !== de && s.nombre === k)) k = `${n.slice(0, 12)} ${i++}`; return k; }
  oye(c, m) {
    const s = this.silla(c);
    if (m.t === 'hola') {
      let q = this.sillas.find((x) => x.ficha === m.ficha); const vacias = this.sillas.filter((x) => !x.con); if (!q && this.P) q = vacias.find((x) => x.nombre === limpia(m.nombre)) || (vacias.length === 1 ? vacias[0] : null);   // con otro navegador, se vuelve al sitio que haya quedado libre
      if (!q) { if (this.P || this.sillas.length > 3) { this.red.manda(c, { t: 'lleno', por: this.P ? 'La partida ya ha empezado.' : 'La sala está llena.' }); return this.red.echa(c); } q = { ficha: String(m.ficha), color: this.color(m.color) }; q.nombre = this.nombre(m.nombre, q); this.sillas.push(q); }
      if (q.con && q.con !== c) { const v = q.con; q.con = null; this.red.echa(v); } q.con = c; q.ficha = String(m.ficha); if (this.P) { if (this.P.J.jug[q.j].bot) this.turna(q.j, false); this.estado(q); } return this.cambia();
    }
    if (!s) return;
    if (m.t === 'soy' && !this.P) { s.color = this.color(m.color, s); s.nombre = this.nombre(m.nombre, s); return this.cambia(); }
    if (m.t === 'adios') { s.con = null; if (!this.P) this.sillas = this.sillas.filter((x) => x !== s); return this.cambia(); }
    if (!this.P) return; if (m.t === 'estado') return this.estado(s);
    if (m.t === 'haz') { const a = m.a, e = a?.t === 'trato' && this.P.J.jug[a.con] && !this.P.J.jug[a.con].bot && ![...this.tratos.values()].some((T) => T.de === s.j && T.si?.has(a.con) && T.clave === JSON.stringify([a.doy, a.pido])) ? 'Ese trato ya no está en pie.' : this.juega(a, s.j); if (e) this.red.manda(c, { t: 'no', m: e }); return; }
    if (m.t === 'oferta') return this.pregona(m, s.j);
    if (m.t === 'dice') { const T = this.tratos.get(m.id); if (T?.L.includes(s.j)) T.dice(s.j, !!m.ok); return; }
    if (m.t === 'retira') return this.retira(m.id, s.j);
    // Lo que se ve en la pantalla sin ser una jugada: el sitio que alguien está eligiendo, cómo lanza los dados y qué vista se quiere
    const num = (x, a, b) => Math.max(a, Math.min(b, +x || 0)); if (m.t === 'mira') return this.cable.mirada?.(s.j, m.o); if (m.t === 'lanzo') return this.cable.tiro?.(s.j, num(m.f, 0, 1), num(m.lado, -1, 1)); if (m.t === 'vista') return this.cable.vista?.();
  }
  sale(c) { const s = this.silla(c); if (!s) return; s.con = null; if (!this.P) this.sillas = this.sillas.filter((x) => x !== s); for (const T of this.tratos.values()) if (T.L.includes(s.j)) T.dice(s.j, false); this.cambia(); }
  cambia() { this.sillas.forEach((s) => this.a(s, { t: 'sala', yo: this.sillas.indexOf(s), enJuego: !!this.P, sillas: this.sillas.map((x) => ({ nombre: x.nombre, color: x.color, aqui: !!x.con })) })); this.avisa(this); }
  a(s, m) { if (s?.con) this.red.manda(s.con, m); }
  estado(s) { this.a(s, { t: 'estado', J: this.P.J, n: this.n, yo: s.j }); }
  // Empieza la partida con quien haya y los automáticos que se pidan
  empieza(o, bots) {
    const G = this.dentro, todos = [...G.map((s) => ({ s, nombre: s.nombre, color: s.color, bot: false })), ...bots]; for (let i = todos.length - 1; i > 0; i--) { const k = Math.floor(Math.random() * (i + 1)); [todos[i], todos[k]] = [todos[k], todos[i]]; }
    this.sillas = G; todos.forEach((x, j) => { if (x.s) x.s.j = j; }); this.P = new Partida({ ...o, jugadores: todos.map(({ s, ...x }) => x) }); this.n = 0; this.cable.cola = []; this.cable.pend = false; this.guarda(); this.sillas.forEach((s) => this.estado(s)); this.cambia(); return copia(this.P.J);
  }
  // Una jugada de alguien (de: su asiento; -1, la pantalla, que solo juega por los automáticos). Se prueba en una copia: si no vale, no ha pasado nada. Devuelve el motivo, o nada
  juega(a, de) {
    const J = this.P.J; if (J.fase === 'fin') return 'La partida ha terminado.'; const q = a?.j ?? J.turno, p = J.jug[q]; if (!p || typeof a.t !== 'string' || a.t[0] === '_' || (de < 0 ? !p.bot : de !== q)) return 'Ahora no te toca.';
    const Q = new Partida({ J: copia(J) }); try { Q.hacer(a); } catch (e) { return e.message.replace('Jugada no válida: ', 'Eso no se puede: '); } this.P = Q; this.reparte(a, q); return '';
  }
  reparte(a, de) { for (const id of [...this.tratos.keys()]) this.retira(id); const m = { t: 'haz', a: copia(a), n: ++this.n, de, h: huella(this.P.J) }; this.sillas.forEach((s) => this.a(s, m)); this.cable.mete({ ...m, a: copia(a) }); if (de >= 0 || a.t === '_bot') this.guarda(); }
  // Un automático sigue por quien falta, o le devuelve el sitio
  turna(j, si) { const p = this.P.J.jug[j]; p.bot = si; p.fino = 0.8; this.reparte({ t: '_bot', j, si }, -1); }
  guarda() { guarda('sala', this.P.J.fase === 'fin' ? null : { codigo: this.codigo, n: this.n, J: this.P.J, sillas: this.sillas.map(({ con, ...s }) => s) }); }
  // Tratos entre personas: la oferta llega a los móviles y cada cual contesta
  pregona(m, de) { const J = this.P.J, L = (Array.isArray(m.a) ? m.a : []).filter((k) => k !== de && J.jug[k] && !J.jug[k].bot); if (J.turno !== de || J.fase !== 'jugar') return; const s = this.sillas.find((x) => x.j === de), id = String(m.id); const si = new Set(); this.tratos.set(id, { de, L, si, clave: JSON.stringify([m.doy, m.pido]), dice: (j, ok) => { if (ok) si.add(j); else si.delete(j); this.a(s, { t: 'respuesta', id, j, ok }); } }); this.llama(id, de, m, L); (Array.isArray(m.a) ? m.a : []).forEach((k) => { if (!L.includes(k) || !this.sillas.find((x) => x.j === k)?.con) this.a(s, { t: 'respuesta', id, j: k, ok: false }); }); }
  llama(id, de, t, L) { L.forEach((k) => this.a(this.sillas.find((x) => x.j === k), { t: 'oferta', id, de, doy: t.doy, pido: t.pido })); this.cable.pregon?.(de, t); }
  retira(id, de) { const T = this.tratos.get(id); if (!T || (de !== undefined && T.de !== de)) return; this.tratos.delete(id); T.L.forEach((k) => this.a(this.sillas.find((x) => x.j === k), { t: 'retira', id })); T.fin?.(null); this.cable.pregon?.(-1); }
  // La propone un automático: vale el primero que diga que sí; a los veinte segundos, la retira
  ofrece(j, t, L) { L = L.filter((k) => this.sillas.find((x) => x.j === k)?.con); if (!L.length) return Promise.resolve(null); return new Promise((ok) => { const id = 'b' + this.n, faltan = new Set(L), r = setTimeout(() => this.retira(id), 20000), T = { de: j, L, fin: (k) => { clearTimeout(r); ok(k); }, dice: (k, si) => { if (si) { T.fin(k); T.fin = null; this.retira(id); } else { faltan.delete(k); if (!faltan.size) this.retira(id); } } }; this.tratos.set(id, T); this.llama(id, j, t, L); }); }
  vuelve() { this.P = null; guarda('sala', null); this.sillas = this.sillas.filter((s) => s.con); this.cambia(); }   // otra partida con la misma gente
  cierra(olvida = false) { if (olvida) guarda('sala', null); this.red?.cierra(); this.red = null; }
}

// El móvil: manda lo que juega y aplica lo que llega. Si se corta, vuelve a entrar solo
export class Mando {
  constructor(oyes) { this.oyes = oyes; this.cable = new Cable({ manda: (a) => this.di({ t: 'haz', a }), pide: () => this.di({ t: 'estado' }), oferta: (o) => this.di({ t: 'oferta', ...o }), retira: (id) => { this.cable.ofertas.delete(id); this.di({ t: 'retira', id }); }, contesta: (id, ok) => this.di({ t: 'dice', id, ok }), mira: (o) => this.di({ t: 'mira', o }), lanzo: (f, lado) => this.di({ t: 'lanzo', f, lado }), vista: () => this.di({ t: 'vista' }) }); }
  di(m) { this.red?.manda(m); }
  async entra(codigo, yo) { this.codigo = codigo; this.quien = yo; this.fuera = false; this.red = await entra(codigo, { mensaje: (m) => this.oye(m), sale: () => this.cae() }); this.di({ t: 'hola', ficha: ficha(), ...yo }); guarda('asiento', { codigo, cuando: Date.now() }); return this; }
  async cae() { this.red = null; if (this.fuera) return; this.oyes.corte?.(true); for (let i = 0; !this.fuera; i++) { try { await this.entra(this.codigo, this.quien); this.oyes.corte?.(false); return; } catch { await new Promise((r) => setTimeout(r, Math.min(8000, 1500 + i * 1000))); } } }
  oye(m) {
    const C = this.cable; if (m.t === 'sala') { this.lista = m; return this.oyes.sala?.(m); } if (m.t === 'lleno') { this.fuera = true; return this.oyes.lleno?.(m.por); } if (m.t === 'cierra') { this.fuera = true; return this.oyes.cierra?.(); }
    if (m.t === 'estado') { C.yo = m.yo; C.reinicia(m.J, m.n); return this.oyes.estado?.(m); } if (m.t === 'haz') return C.mete(m); if (m.t === 'no') { C.pend = false; C.despierta(); return this.oyes.no?.(m.m); }
    if (m.t === 'respuesta') return C.ofertas.get(m.id)?.(m.j, m.ok); if (m.t === 'oferta' || m.t === 'retira') return this.oyes.trato?.(m);
  }
  cierra() { this.fuera = true; guarda('asiento', null); this.red?.cierra(); this.red = null; }
}
