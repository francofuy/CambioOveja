// La mesa: lleva los turnos, dibuja el marcador y la mano, pide las jugadas y cuenta lo que pasa
import { Partida, REC, GEN, DA, LIMITE, PUNTO, HEX, CRUCE, BORDE, suma, cabe, pips } from './motor.js';
import { segura, decidir, propone, aceptaTrato } from './ia.js';
import { EQUIPOS } from './paletas.js';
import { $, h, icono, trazo, lista, espera, guarda, dibujo, naipe } from './util.js';
import { FICHA } from './cartas.js';
import { compraReales, REALES, COMPRAS } from './caminos.js';
import { resumen } from './ampliaciones.js';
import { MESA_MAR } from './mesa-mar.js';
import { MESA_MURALLAS } from './mesa-murallas.js';
import { MESAS_CAMINOS } from './mesa-caminos.js';
import { MESAS_VARIANTES } from './mesa-variantes.js';
import { MESA_RUMBO } from './mesa-rumbo.js';
import { Leccion } from './mesa-lecciones.js';
import { LECCIONES, ejemploDe } from './lecciones.js';
import { VARIANTES, ajustes } from './combinaciones.js';
import { MESA_RED } from './mesa-red.js';
import { MESA_MANDO } from './mesa-mando.js';

const mayus = (t) => t.charAt(0).toUpperCase() + t.slice(1);
const MESAS = { mar: MESA_MAR, rumbo: MESA_RUMBO, murallas: MESA_MURALLAS, ...MESAS_CAMINOS, ...MESAS_VARIANTES }, TODO = [...REC, ...GEN];   // lo que cada ampliación añade a la mesa; recursos y géneros
const TERRENO = { bosque: 'bosque', pasto: 'pasto', trigal: 'trigal', cerro: 'cerro', monte: 'monte', desierto: 'desierto' };
export const RITMO = { calma: 1250, normal: 720, rapido: 260 }, FINO = { suave: 0.45, normal: 0.8, duro: 1 };
export const VECINOS = ['Nerea', 'Bruno', 'Olaia', 'Tadeo', 'Vera', 'Simón', 'Inés', 'Gael'];
// Lo que se construye: nombre, dónde se puede, qué se pide y la jugada que sale
const OBRA = {
  camino: { t: 'Camino', uno: 'un camino', tipo: 'borde', sitios: (P, j) => P.sitiosCamino(j), pide: 'Elige dónde va el camino', hace: (e) => ({ t: 'camino', e }), no: 'No te quedan caminos o no hay dónde ponerlos.' },
  poblado: { t: 'Poblado', uno: 'un poblado', tipo: 'cruce', sitios: (P, j) => P.sitiosPoblado(j), pide: 'Elige dónde va el poblado', hace: (v) => ({ t: 'poblado', v }), no: 'Ningún cruce libre: tiene que tocar un camino tuyo y dejar un cruce vacío hasta el siguiente edificio.' },
  ciudad: { t: 'Ciudad', uno: 'una ciudad', tipo: 'cruce', sitios: (P, j) => P.sitiosCiudad(j), pide: 'Elige qué poblado se convierte en ciudad', hace: (v) => ({ t: 'ciudad', v }), no: 'Una ciudad se construye encima de un poblado tuyo.' },
  carta: { t: 'Carta', uno: 'una carta', hace: () => ({ t: 'comprar' }) },
};
const esPunto = (t) => FICHA[t].g === 'Punto de victoria';
// En un trato, detrás de los recursos y los géneros van los reales, si el escenario los usa: listas de 6 o de 9
const esReal = (m, r) => (m.length === 6 || m.length === 9) && r === m.length - 1, cosa = (m, r) => (esReal(m, r) ? 'real' : TODO[r]);
const pila = (m) => lista(m.map((n, r) => (!n ? '' : esReal(m, r) ? plural(n, 'real', 'reales') : `${n} de ${TODO[r]}`)).filter(Boolean));
const uno = (r, n = 1) => REC.map((_, i) => (i === r ? n : 0));
// Posiciones más cercanas a las ideales (a) que guardan al menos la distancia g entre sí, sin salir de lo..hi
function separa(a, g, lo, hi) {
  const B = []; a.forEach((v, i) => { let b = [v - i * g, 1]; while (B.length && B[B.length - 1][0] > b[0]) { const c = B.pop(); b = [(c[0] * c[1] + b[0] * b[1]) / (c[1] + b[1]), c[1] + b[1]]; } B.push(b); });
  return B.flatMap(([v, n]) => Array(n).fill(v)).map((v, i) => Math.max(lo + i * g, Math.min(hi - (a.length - 1 - i) * g, v + i * g)));
}
const plural = (n, a, b = a + 's') => `${n} ${n === 1 ? a : b}`;

export class Mesa {
  constructor(app) { this.app = app; this.E = app.E; this.yo = 0; this.hilo = 0; this.sel = null; this.toma = null; this.manda = null; this.lec = null; this.red = null; this.lineas = []; this.raiz = $('#mesa'); }
  get J() { return this.P.J; }
  get pr() { return this.app.prueba || this.alDia; }   // sin animaciones: en las pruebas y al ponerse al día
  get fin() { return !this.P || !!this.ajena || !!this.red || this.J.fase === 'fin'; }   // ajena: la de un ejemplo que ya se ha dejado
  nombre(j) { return j === this.yo ? 'Tú' : this.J.jug[j].nombre; }
  dice(j, tu, el) { return j === this.yo ? tu : `${this.J.jug[j].nombre} ${el}`; }
  toca(q, x) { this.app.son.toca(q, x); }

  // ---------- empezar, seguir y dejar ----------
  nueva(o, viaje = false) {
    const azar = (a) => a.map((x) => [Math.random(), x]).sort((x, y) => x[0] - y[0]).map((x) => x[1]), col = o.colores || azar(Object.keys(EQUIPOS).filter((c) => c !== o.color)), nom = azar(VECINOS.filter((n) => n !== o.nombre));
    const jugadores = [{ nombre: o.nombre || 'Tú', color: o.color, bot: false }]; for (let i = 0; i < o.rivales; i++) jugadores.push({ nombre: nom[i], color: col[i], bot: true, fino: FINO[o.nivel] ?? 0.8 });
    this.lec = this.red = null; this.empieza(new Partida({ jugadores, tablero: o.tablero, semilla: o.semilla, con: o.con, esc: o.esc }), true, viaje);
  }
  sigue(J, viaje = false) { this.lec = this.red = null; this.empieza(new Partida({ J }), false, viaje); }
  // Un ejemplo de la guía: un tablero ya preparado y unos pasos (mesa-lecciones.js). No toca la partida guardada
  leccion(k, vuelve) { this.red = null; this.lec = new Leccion(this, k, vuelve); this.empieza(this.lec.P, false); }
  // Con viaje, la partida se monta ya, pero no echa a andar hasta que la cámara llega (llega())
  empieza(P, nueva, viaje = false) {
    this.P = P; this.ajena = false; this.yo = this.red ? this.red.yo : Math.max(0, P.J.jug.findIndex((p) => !p.bot)); this.alDia = this.visto = false; this.oferta = null; this.cubilete(false); this.mando = !!this.red && !this.red.tele; document.body.toggleAttribute('data-mando', this.mando); this.E.tele = !!this.red?.tele; this.extras = (P.J.con || []).map((k) => MESAS[k]).filter(Boolean); this.terrenos = Object.assign({ ...TERRENO }, ...this.extras.map((m) => m.terrenos || {})); this.presenta = nueva && this.extras.length > 0 && !this.E.tele; this.lineas = []; this.propuso = -1; this.timon = -1; this.toma = null; this.viaje = []; this.monta(); this.raiz.hidden = false; this.raiz.classList.toggle('llega', viaje); this.E.tablero(P.J, nueva && !viaje); if (viaje) this.E.estreno = true; this.guarda(); this.pinta(); this.mide(!viaje); this.E.vuela({ yaw: 0, pitch: 0.93, zoom: 1, x: 0, y: 0 }, viaje);
    this.anota(this.lec ? `Ejemplo: ${this.lec.L.n}.` : nueva ? `Isla nueva. Empieza ${this.nombre(P.J.turno) === 'Tú' ? 'tu turno' : P.J.jug[P.J.turno].nombre}.` : 'Seguimos donde lo dejaste.'); if (!viaje) this.corre(nueva ? 1500 : 500);
  }
  llega() { this.raiz.classList.remove('llega'); this.mide(); this.corre(this.E.calmado ? 300 : 900); }
  deja() { this.hilo++; this.cubilete(false); if (this.red) { if (this.red.tele) this.limpiaMira(); this.red = null; this.ajena = true; this.E.tele = this.mando = false; document.body.removeAttribute('data-mando'); } this.sel = this.toma = null; this.manda = null; this.E.marcas('cruce', []); this.E.deja(); this.E.conIslas = false; this.E.coloca(null); this.raiz.hidden = true; if (this.lec) { this.lec = null; this.ajena = true; } document.querySelectorAll('dialog.de-mesa').forEach((d) => d.close()); }
  guarda() { if (!this.lec && !this.red) guarda('partida', this.fin ? null : this.J); }
  async corre(antes = 0) {
    const yo = ++this.hilo, vivo = () => yo === this.hilo; await espera(this.pr ? 0 : antes); if (this.presenta && vivo()) { this.presenta = false; await this.reglas(true); }
    if (this.red) return this.correRed(vivo);
    while (vivo()) {
      const J = this.J; if (J.fase === 'fin') { await espera(this.pr ? 0 : 900); if (vivo()) this.final(); return; }
      if (this.lec && !(await this.lec.sigue(vivo))) return;
      const l = this.P.quien(), j = l.find((k) => J.jug[k].bot) ?? l[0];   // si hay varios por contestar, primero los automáticos
      const a = this.lec ? await this.lec.juega() : J.jug[j].bot ? await this.piensa(j) : await this.humano(j); if (!vivo()) return; if (!a) continue;
      let S; try { S = this.lec ? this.lec.haz(a) : this.P.hacer(a); } catch (e) { console.warn(e.message); if (J.jug[j].bot) S = this.P.hacer(segura(this.P, j)); else { this.brinda(e.message); continue; } }
      this.guarda(); await this.narra(S); if (vivo()) this.pinta();
    }
  }

  // ---------- la mesa en pantalla ----------
  monta() {
    if (this.red?.tele) return this.montaTele();
    this.raiz.removeAttribute('data-tele'); this.raiz.removeAttribute('data-mando'); this.mbot = null; delete this.raiz.dataset.vista; const J = this.J, yo = this.yo, reverso = (n) => h('img', { src: naipe(n, '_m'), alt: '', width: 20, height: 28 }), mk = this.marca = Object.assign({ des: ['dorso_desarrollo', 'cartas de desarrollo', (P, j) => P.J.jug[j].cartas.length], gua: ['guardia', 'guardias jugadas', (P, j) => P.J.jug[j].guardias], rut: ['', 'caminos seguidos', (P, j) => P.J.jug[j].largo] }, ...this.extras.map((m) => (typeof m.marcador === 'function' ? m.marcador(this) : m.marcador) || {}).reverse()), dib = (n) => (n.startsWith('dorso') ? reverso(n) : icono(n)), premio = (n, t) => h('img.premio', { src: naipe(n, '_m'), alt: t, width: 30, height: 42, hidden: true });
    this.vec = J.jug.map((p, i) => {
      const mio = i === yo, nt = p.neutro, v = { pts: h('strong', { text: '0' }), ruta: premio('ruta', 'Tiene la Gran Ruta'), guardia: premio('gran_guardia', 'Tiene la Gran Guardia'), hueco: h('div.hueco') }, d = (n, ic, t) => { v[n] = h('b', { text: '0' }); return h('span.dato', { title: t }, ic, v[n], h('span.oculto', { text: t })); };
      v.e = h(mio ? 'button.yo' : 'button.vecino' + (nt ? '.neutro' : ''), { estilo: { '--equipo': EQUIPOS[p.color].css, '--sobre-equipo': EQUIPOS[p.color].tinta }, 'data-j': i, 'data-equipo': p.color, on: { click: () => this.recuento() } }, nt ? null : h('span.puntos', {}, v.pts, h('span.oculto', { text: 'puntos' })), h('span.nombre', { text: p.nombre }), nt ? h('span.datos', { text: 'No juega: ocupa sitio' }) : h('span.datos', {}, mio ? null : d('car', reverso('dorso_recurso'), 'cartas de recurso'), mio ? null : d('des', dib(mk.des[0]), mk.des[1]), mio && J.meta ? h('span.dato.meta', { text: `de ${J.meta}`, title: `Se gana con ${J.meta} puntos` }) : null, d('gua', dib(mk.gua[0]), mk.gua[1]), d('rut', icono(mk.rut[0] || 'camino_' + p.color), mk.rut[1])), h('span.premios', {}, v.ruta, v.guardia)); return v;
    });
    this.rivales = J.jug.map((_, i) => (yo + 1 + i) % J.jug.length).filter((i) => i !== yo);   // por orden de turno: izquierda, arriba y derecha
    this.obras = Object.assign({}, ...this.extras.map((m) => m.obras || {}), OBRA); this.extras.forEach((m) => m.retoca?.(this.obras, this)); this.obrasQuita(); this.nap = TODO.slice(0, J.banco.length).map((r, i) => { const n = h('b', { text: '0' }); return { n, e: h('button.naipe', { 'data-r': i, on: { click: () => this.comercio(i) } }, h('img', { src: naipe(r, '_m'), alt: FICHA[r].n, width: 200, height: 280, draggable: 'false' }), n) }; });
    // Un letrero delante de cada montón: lo que cuesta, qué tienes ya y cuántas quedan. Se pulsa o se arrastra igual que el montón
    this.placas = Object.fromEntries(Object.entries(this.obras).filter(([, O]) => !O.suelta).map(([k, { t }]) => {
      const q = h('span.quedan'), C = this.P.coste(this.obras[k].pago || k).flatMap((n, r) => Array.from({ length: n }, (_, i) => [r, i, icono(TODO[r])])), e = h('button.placa', { 'data-obra': k, on: { click: () => { if (!this.omite) this.toque(k); this.omite = false; }, pointerdown: (x) => { this.omite = false; if (x.button === 0 && k !== 'carta' && this.agarra(x, k)) e.setPointerCapture(x.pointerId); }, touchstart: (x) => { if (this.toma) { this.toma.sin = true; x.preventDefault(); } }, pointermove: (x) => this.arrastra(x), pointerup: (x) => this.suelta(x, true), pointercancel: (x) => this.suelta(x, true) } }, h('span.t', {}, t, q), h('span.coste', {}, C.map((x) => x[2])), h('span.gratis', { text: 'Gratis' })); return [k, { q, C, e }];
    }));
    this.cambio = h('button.gordo.cambio', { on: { click: () => (this.sel?.cancela ? this.sel.fin(null) : this.comercio()) } });
    this.gordo = h('button.gordo.sigue', { on: { click: () => this.adelante() } }); this.dev = h('div.desarrollo'); this.mano = h('div.mano', { role: 'group', 'aria-label': 'Tu mano' }, h('div.naipes', {}, this.nap.slice(0, 5).map((x) => x.e), this.nap.length > 5 ? h('div.generos', {}, this.nap.slice(5).map((x) => x.e)) : null), this.dev); this.raiz.dataset.naipes = this.nap.length;
    this.av = h('div.aviso', { role: 'status', 'aria-live': 'polite' }); this.reg = h('ol.registro', { 'aria-label': 'Lo que ha pasado' }); this.sitios = h('div.sitios', { role: 'group', 'aria-label': 'Sitios disponibles' }); this.aire = h('div.aire', { 'aria-hidden': 'true' });
    const b = (n, t, f) => h('button.redondo', { 'aria-label': t, title: t, on: { click: f } }, trazo(n)); this.utiles = h('div.utiles', {}, b('libro', 'Cómo se juega', () => this.app.guia()), b('consejo', 'Pedir consejo', () => this.aconseja()), b('centrar', 'Centrar la isla', () => this.app.centra()), b('menu', 'Pausa y ajustes', () => this.pausa()));
    this.oficios = h('div.oficios', { role: 'group', 'aria-label': 'Otras jugadas', hidden: !this.extras.some((m) => m.oficios) }); this.ofK = ''; this.mia = h('div.mia', { role: 'group', 'aria-label': 'Tus fichas y lo que cuestan' }, this.oficios, Object.values(this.placas).map((o) => o.e)); this.raiz.dataset.rivales = this.rivales.length; this.raiz.dataset.placas = Object.keys(this.placas).length; this.raiz.toggleAttribute('data-oficios', !this.oficios.hidden);
    this.raiz.toggleAttribute('data-leccion', !!this.lec); if (this.mando) return this.montaMando(); this.raiz.replaceChildren(h('div.vecinos', { role: 'group', 'aria-label': 'Marcador' }, this.rivales.map((j, i) => h('div.rincon.r' + (i + 1), {}, this.vec[j].e, this.vec[j].hueco))), ...(this.lec ? [this.lec.tarjeta()] : []), this.av, this.utiles, this.reg, this.sitios, h('div.abajo', {}, h('div.tuyo', {}, this.vec[yo].e, this.mano), this.mia, h('div.acciones', {}, this.cambio, this.gordo)), this.aire);
  }
  // Reparte la pantalla: la isla grande encaja en el mar que dejan libre los paneles, y la de cada cual, en su hueco
  mide(ya = false) {
    if (this.raiz.hidden || !this.P) return; if (this.red?.tele) return this.mideTele(ya); if (this.mando) return this.mideMando(); const E = this.E, W = this.raiz.clientWidth, H = this.raiz.clientHeight, r = (e) => { const q = e.getBoundingClientRect(); return [q.left, q.top, q.width, q.height]; }, lados = getComputedStyle(this.raiz).getPropertyValue('--lados').trim() === '1', bajo = H < 520;
    const m = r(this.mia), pl = r(this.placas.camino.e)[3], R = this.rivales.map((j) => [j, r(this.vec[j].hueco)]), izq = R.filter(([, q]) => q[0] + q[2] / 2 < W / 2).map(([, q]) => q[0] + q[2]), der = R.filter(([, q]) => q[0] + q[2] / 2 >= W / 2).map(([, q]) => q[0]);
    const lec = this.lec?.alto(), le = lec ? r(this.lec.e) : null, x0 = lados ? Math.max(...izq, le ? le[0] + le[2] : 0) + 4 : 2, x1 = lados ? Math.min(...der, W) - 4 : W - 2, y0 = lados ? (bajo ? 34 : 50) : lec ? le[1] + lec + 8 : Math.max(...R.map(([, q]) => q[1] + q[3])) + (H < 720 ? 44 : 62), y1 = m[1] + 2 - (this.oficios.hidden ? 0 : this.oficios.offsetHeight), Z = [x0, y0, Math.max(120, x1 - x0), Math.max(120, y1 - y0)], L = [{ j: this.yo, mia: true, rect: [m[0], m[1], m[2], m[3] - pl * 0.62] }, ...R.map(([j, q]) => ({ j, rect: q }))];
    this.raiz.style.setProperty('--alto-abajo', Math.round(H - m[1]) + 'px'); const K = JSON.stringify([W, H, Z, L].flat(4)); if (!ya && K === this.medida && E.islas) return; this.medida = K; E.conIslas = true; E.encuadra(Z, ya || E.calmado); E.coloca(L); if (!E.islas) { this.medida = ''; return; }   // aún en la sala
    const w = r(this.placas.camino.e)[2], O = Object.keys(this.placas).map((k) => [k, E.ancla(k, true)[0] - m[0]]).sort((a, b) => a[1] - b[1]), N = O.map((q) => q[0]), A = O.map((q) => q[1]), X = separa(A, w + 4, w / 2 + 2, m[2] - w / 2 - 2); N.forEach((k, i) => { const e = this.placas[k].e.style, p = w / 2 - 14; e.setProperty('--x', X[i].toFixed(1) + 'px'); e.setProperty('--pico', Math.max(-p, Math.min(p, A[i] - X[i])).toFixed(1) + 'px'); });
  }
  pinta() {
    if (this.red?.tele) return this.pintaTele();
    const P = this.P, J = this.J, E = this.E, yo = this.yo, me = J.jug[yo], mio = J.turno === yo && !!this.manda, tocaA = J.fase === 'fin' ? -1 : J.turno;
    if (this.traida && !this.sel && !(J.fase === 'salida' && J.turno === yo)) { const T = this.traida, C = E.meta; this.traida = null; if (Math.abs(C.x - T.x) + Math.abs(C.y - T.y) + Math.abs(C.zoom - T.zoom) < 1e-3) this.app.centra(); }   // el tablero vuelve a su sitio
    J.jug.forEach((p, i) => { const v = this.vec[i]; v.ruta.hidden = J.ruta !== i; if (p.neutro) return; const pt = i === yo ? P.puntos(i) : P.puntosVisibles(i), n = suma(p.m); if (+v.pts.textContent !== pt) { v.pts.textContent = pt; this.late(v.pts); } v.gua.textContent = this.marca.gua[2](P, i); v.rut.textContent = this.marca.rut[2](P, i); v.e.classList.toggle('turno', tocaA === i); v.guardia.hidden = J.guardia !== i; if (i === yo) return; const at = this.extras.find((m) => m.atril); v.car.textContent = n; v.des.textContent = this.marca.des[2](P, i); v.e.classList.toggle('cargado', n > P.limiteMano(i)); E.cartasDe(i, n, at ? at.atril(p) : p.cartas.length); });
    me.m.forEach((n, r) => { const c = this.nap[r]; if (+c.n.textContent !== n) { const sube = n > +c.n.textContent; c.n.textContent = n; if (sube) this.late(c.e); } c.e.dataset.n = Math.min(n, 4); c.e.setAttribute('aria-label', `${FICHA[TODO[r]].n}: ${n}. ${mio && J.fase === 'jugar' ? 'Comerciar' : ''}`); });
    const tipos = this.mias(); this.dev.replaceChildren(...tipos.map((t) => { const n = this.tengo.filter((c) => c === t).length, puede = mio && this.jugable(t); return h('button.naipe' + (puede ? '.lista' : ''), { 'data-n': Math.min(n, 4), 'data-t': t, 'aria-label': `${FICHA[t].n}${n > 1 ? ', ' + n : ''}${puede ? ', se puede jugar' : ''}`, on: { click: () => this.carta(t) } }, h('img', { src: naipe(t, '_m'), alt: '', width: 200, height: 280, draggable: 'false' }), n > 1 ? h('b', { text: n }) : null); })); this.dev.hidden = !tipos.length; this.dev.style.setProperty('--n', tipos.length);
    const quedan = { camino: LIMITE.camino - me.caminos.length, poblado: Math.max(0, LIMITE.poblado - me.poblados.length), ciudad: LIMITE.ciudad - me.ciudades.length + Object.keys(me.darsenas || {}).length, barco: LIMITE.barco - (me.barcos?.length || 0), carta: J.mazo.length, ...Object.fromEntries(Object.entries(this.obras).filter(([, O]) => O.quedan).map(([k, O]) => [k, O.quedan(P, yo)])) }, S = this.sel, L = Object.assign({ dados: mio && J.fase === 'tirar' }, ...this.extras.map((m) => m.invita?.(this) || {}));
    for (const k in this.placas) {
      const o = this.placas[k], gratis = !!S && !S.cancela && S.de < 0 && S.j === yo && (S.pieza === k || !!S.alt?.[k]), no = gratis ? '' : mio ? this.motivo(k) : 'Podrás construir en tu turno.', cl = o.e.classList; L[k] = !no; cl.toggle('puede', !no); cl.toggle('regalo', gratis); cl.toggle('cogida', S?.pieza === k && S.j === yo && S.de < 0); const pago = P.precio(yo, this.obras[k].pago || k); o.C.forEach(([r, i, e]) => { e.hidden = i >= pago[r]; e.classList.toggle('falta', me.m[r] <= i); }); o.q.textContent = '×' + quedan[k];
      o.e.setAttribute('aria-disabled', no ? 'true' : 'false'); o.e.title = no || (k === 'carta' ? 'Pulsa para comprarla' : 'Pulsa o arrastra para construir'); o.e.setAttribute('aria-label', `${this.obras[k].t}. ${gratis ? 'Gratis' : `Cuesta ${pila(pago)}`}. Quedan ${quedan[k]}. ${no}`);
    }
    E.puede(this.lec ? this.lec.llama(L) : L); E.turno(tocaA); const mz = this.extras.find((m) => m.mazos); if (mz) E.mazos(mz.mazos(J)); else E.mazo(J.mazo.length);
    this.ponOficios(); this.botones(); this.lec?.pon();
  }
  // Jugadas sueltas de las ampliaciones: una fila encima de mi isla
  ponOficios() {
    if (this.oficios.hidden) return; const m = this.J.jug[this.yo].m, L = this.extras.flatMap((x) => x.oficios?.(this) || []), K = JSON.stringify(L.map((o) => [o.k, o.t, o.n, o.no, o.si, o.mal, o.pasos, o.coste, o.coste?.map((n, r) => Math.min(n, m[r]))])); this.hace = Object.fromEntries(L.map((o) => [o.k, o])); if (K === this.ofK) return; this.ofK = K; const f = document.activeElement?.dataset?.oficio;
    this.oficios.replaceChildren(...L.map((o) => h('button.oficio' + (o.no || o.si === false ? '' : '.puede') + (o.abre ? '.abre' : '') + (o.mal ? '.mal' : '') + (o.ic ? '.con-ic' : ''), { 'data-oficio': o.k, title: o.no || '', 'aria-disabled': o.no ? 'true' : 'false', 'aria-label': `${o.t}${o.voz || o.n ? `, ${o.voz || o.n}` : ''}.${o.coste ? ` Cuesta ${pila(o.coste)}.` : ''} ${o.no}`, on: { click: () => this.oficio(o.k) } }, o.ic ? icono(o.ic) : null, h('span', { text: o.t }), o.pasos ? h('span.pasitos', {}, Array.from({ length: o.pasos[1] }, (_, i) => h('i' + (i < o.pasos[0] ? '.on' : '')))) : null, o.n ? h('small', { text: o.n }) : null, o.coste ? h('span.coste', {}, o.coste.flatMap((n, r) => Array.from({ length: n }, (_, i) => { const e = icono(TODO[r]); if (m[r] <= i) e.classList.add('falta'); return e; }))) : null)));
    const O = this.oficios; O.toggleAttribute('data-alta', L.some((o) => o.alta)); O.removeAttribute('data-filas'); if (O.scrollWidth > O.clientWidth + 6) O.setAttribute('data-filas', '2'); if (O.offsetHeight !== this.altoOf) { this.altoOf = O.offsetHeight; if (!this.mando) this.mide(); }   // si no caben en una fila, en pantallas anchas pasan a dos
    if (f) this.oficios.querySelector(`[data-oficio="${f}"]`)?.focus({ preventScroll: true });
  }
  oficio(k) { const o = this.hace[k]; if (!o || (this.lec && !this.sel && !this.lec.vale('oficio', k))) return; if (o.no) return this.brinda(o.no); if (this.sel) { if (!this.sel.cancela) return o.abre ? o.f() : this.brinda('Termina antes lo que está en marcha.'); this.sel.fin(null); } this.toca('clic'); o.f(); }
  noTurno(t) { const J = this.J; return J.turno !== this.yo || J.fase === 'inicio' || (!this.manda && !this.sel) ? t : J.fase === 'tirar' ? (J.segunda ? 'Te falta la segunda tirada.' : 'Primero tira los dados.') : J.fase !== 'jugar' || J.espera?.length ? 'Termina antes lo que está en marcha.' : ''; }
  descansa() { if (!this.manda || this.sel) return; this.reposo(); this.pinta(); }
  pila(m) { return pila(m); }
  // Los dos botones del turno. Mientras se elige sitio, pasan a ser «Construir aquí» y «Cancelar», que así quedan a mano del pulgar
  botones() {
    const J = this.J, S = this.sel, mio = J.turno === this.yo && !!this.manda, pon = (e, n, ic, si) => { if (e.dataset.t !== n) { e.dataset.t = n; e.replaceChildren(...(ic ? [ic()] : []), h('span', { text: n })); } e.classList.toggle('puede', si); e.setAttribute('aria-disabled', si ? 'false' : 'true'); };
    if (S?.cancela) pon(this.cambio, 'Cancelar', () => trazo('cerrar'), true); else pon(this.cambio, 'Comerciar', () => trazo('cambio'), mio && !S && J.fase === 'jugar' && (suma(J.jug[this.yo].m) > 0 || J.jug[this.yo].plata > 1));
    if (J.fase === 'fin') pon(this.gordo, 'Ver el resultado', null, true); else if (S) { const si = S.id >= 0; pon(this.gordo, si ? S.boton || this.obras[S.pieza]?.boton || { ladron: 'Moverlo aquí', corsario: 'Moverlo aquí', ciudad: J.fase === 'inicio' ? 'Construir aquí' : 'Convertir en ciudad', suelto: 'Mover este', barco: S.de >= 0 ? 'Navegar aquí' : 'Botar aquí' }[S.pieza] || 'Construir aquí' : S.sin || 'Elige un sitio', null, si || !!S.sin); } else if (!mio) pon(this.gordo, 'Espera…', null, false); else if (J.fase === 'tirar') pon(this.gordo, this.pagina ? 'Pasar la página' : 'Tirar los dados', () => icono(this.pagina ? 'almanaque' : 'dados'), true); else pon(this.gordo, this.extras.map((m) => m.acaba?.(this)).find(Boolean)?.[0] || 'Terminar turno', null, true);
    if (this.lec) { if (this.lec.lee) pon(this.gordo, 'Seguir', null, true); this.lec.senala(); } if (this.mando) this.pintaMando();
  }
  // Con el almanaque se pasa una página en vez de tirar; con «Murallas» se tiran además los otros dados
  get pagina() { return !!this.J.alma && !this.J.mur; }
  late(e) { if (!this.E.calmado && e.animate) e.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.22)' }, { transform: 'scale(1)' }], { duration: 360, easing: 'ease-out' }); }
  avisa(texto, { nota = '', botones = [], j = -1 } = {}) { this.av.replaceChildren(...(texto ? [h('div.linea', {}, j >= 0 ? h('i.color', { estilo: { background: EQUIPOS[this.J.jug[j].color].css } }) : null, h('p', { text: texto }), nota ? h('p.nota', { text: nota }) : null), botones.length && !this.mbot ? h('div.botones', {}, botones.map(([t, f, cl]) => h('button.chico' + (cl ? '.' + cl : ''), { text: t, on: { click: f } }))) : null].filter(Boolean) : [])); if (this.mbot) { this.mbot.replaceChildren(...(texto ? botones : []).map(([t, f, cl]) => h('button.gordo.puede' + (cl ? '' : '.cambio'), { text: t, on: { click: f } }))); this.pintaMando(); } this.lec?.senala(); }
  brinda(texto) { this.toca('no'); clearTimeout(this.tb); $('.brindis', this.raiz)?.remove(); const b = h('p.brindis', { role: 'alert', text: texto }); this.raiz.append(b); this.tb = setTimeout(() => b.remove(), 3200); }
  anota(texto, j = -1) { const l = h('li', {}, j >= 0 ? h('i.color', { estilo: { background: EQUIPOS[this.J.jug[j].color].css } }) : null, h('span', { text: texto })); this.lineas.push([texto, j]); this.reg.append(l); while (this.reg.children.length > 60) this.reg.firstChild.remove(); this.reg.scrollTop = this.reg.scrollHeight; }

  // ---------- lo que puede hacer quien juega ----------
  motivo(k) {
    const P = this.P, J = this.J, yo = this.yo, me = J.jug[yo]; if (J.fase === 'tirar') return 'Primero tira los dados.'; if (J.fase !== 'jugar') return 'Termina antes lo que está en marcha.';
    const O = this.obras[k]; if (k === 'carta' && !J.mazo.length) return 'No quedan cartas de desarrollo.'; if (O.sitios && !O.sitios(P, yo).length) return typeof O.no === 'function' ? O.no(this) : O.no;
    const f = P.precio(yo, O.pago || k).map((n, r) => Math.max(0, n - me.m[r])); return suma(f) ? `Te falta ${pila(f)}.` : '';
  }
  envia(a) { const f = this.manda; this.manda = null; this.pinta(); f?.(a); }
  async obra(k) {
    if (!this.manda) return this.brinda(this.J.turno === this.yo ? 'Termina antes lo que está en marcha.' : 'Podrás construir en tu turno.'); if (this.sel) return; const no = this.motivo(k); if (no) return this.brinda(no); this.toca('clic'); const O = this.obras[k]; if (!O.sitios) return this.envia(O.hace());
    const id = await this.elige(O.tipo, O.sitios(this.P, this.yo), k, { texto: typeof O.pide === 'function' ? O.pide(this) : O.pide, cancela: true }); if (!this.manda) return; if (id === null) return this.descansa(); this.envia(O.hace(id));
  }
  // ---------- coger las fichas de mi isla ----------
  // Pulsar un montón, el mazo, los dados o un letrero, sin moverse
  toque(k) {
    const S = this.sel, J = this.J; if (this.lec && !S && !this.lec.vale('obra', k)) return; if (k === 'dados') { if (this.manda && J.fase === 'tirar') return this.adelante(); return this.brinda(J.turno === this.yo && J.fase !== 'inicio' ? (this.pagina ? 'Ya has pasado la página de este turno.' : 'Ya has tirado en este turno.') : this.pagina ? 'La página se pasa al empezar tu turno.' : 'Se tiran al empezar tu turno.'); }
    const mt = this.extras.find((m) => m.monton?.[k]); if (mt) { if (S && !S.cancela) return this.brinda(S.texto); S?.fin(null); this.toca('clic'); return mt.monton[k](this); }
    if (S && !S.cancela) { if (S.alt?.[k] && S.clave !== k) { this.toca('clic'); return S.cambia(k); } return S.pieza === k ? this.toca('clic') : this.brinda(`Ahora toca ${S.pieza === 'nave' && S.de >= 0 ? 'mover tus barcos' : S.pieza === 'ladron' ? 'mover al ladrón' : S.pieza === 'corsario' ? 'mover al corsario' : this.obras[S.pieza] ? 'colocar ' + this.obras[S.pieza].uno : 'elegir en el tablero'}.`); }
    if (S) { S.fin(null); if (S.pieza === k) return this.toca('clic'); } this.obra(k);
  }
  // Pulsar y mover: la ficha sale del montón, sigue al puntero y se queda donde se suelta, si el sitio vale
  agarra(e, k) {
    if (this.mando) return false;
    const x = e.clientX, y = e.clientY, raton = e.pointerType === 'mouse'; k ||= this.sel?.pieza === 'ladron' && this.E.ladronEn(x, y, raton ? 2 : 10) ? 'ladron' : this.E.pilaEn(x, y, raton ? 0 : 6); if (!k || this.toma) return false; this.toma = { p: e.pointerId, k, x, y, raton, va: false, no: false }; return true;
  }
  arrastra(e) {
    const T = this.toma; if (!T || T.p !== e.pointerId) return false; const x = e.clientX, y = e.clientY - (T.raton ? 0 : 58);   // con el dedo, la ficha va un poco por encima para poder verla
    if (!T.va) { if (Math.hypot(e.clientX - T.x, e.clientY - T.y) < (T.raton ? 6 : 10)) return true; T.va = true; if (T.k === 'dados' || T.k === 'carta' || T.k === 'mazos') T.no = true; else if (this.sel?.pieza !== T.k) this.toque(T.k); if (this.sel?.pieza !== T.k || this.sel.j !== this.yo) T.no = true; }
    const S = this.sel; if (T.no || !S) return true; const id = this.E.busca(x, y, T.raton ? 0.5 : 0.62); this.E.lleva(x, y); if (id !== S.id) { S.id = id; this.E.elige(id); this.avisoSel(); if (id >= 0 && !T.raton) navigator.vibrate?.(8); } return true;
  }
  suelta(e, placa = false) {
    const T = this.toma; if (!T || T.p !== e.pointerId) return false; this.toma = null; const bien = e.type === 'pointerup'; if (!T.va || T.k === 'dados' || T.k === 'mazos') { if (bien && (!placa || T.sin)) this.toque(T.k); return true; }   // con el dedo, el letrero no recibe clic (sin)
    if (placa) { this.omite = true; setTimeout(() => { this.omite = false; }, 60); }   // el clic que el navegador añade al soltar no cuenta
    const S = this.sel; if (T.no || !S) return true; if (bien && S.id >= 0) { S.fin(S.id); return true; } if (S.cancela) S.fin(null); else { S.id = -1; this.E.elige(-1); this.E.reposaMano(); this.avisoSel(); } return true;
  }
  cancela() { if (this.sel?.cancela) this.sel.fin(null); }
  adelante() { const S = this.sel; if (this.J.fase === 'fin') return this.final(); if (S) { if (S.id >= 0 || S.sin) { this.toca('clic'); S.fin(S.id >= 0 ? S.id : null); } return; } if (this.lec?.lee) return this.lec.lee(); const t = this.J.fase === 'tirar' ? 'tirar' : 'fin'; if (!this.manda || (this.lec && !this.lec.vale('turno', t))) return; this.envia({ t }); }
  // Deja a medias lo que se estuviera eligiendo, sin jugar nada
  suelta0() { const S = this.sel; this.sel = this.manda = null; this.viaje = []; document.querySelectorAll('dialog.de-mesa').forEach((d) => d.close()); if (S) { this.E.marcas(S.tipo, [], this.J.jug[S.j].color); this.E.deja(); this.sitios.replaceChildren(); this.calla(); } this.avisa(''); }
  reposo() { if (this.lec) return this.avisa(''); this.calla(); if (this.extras.some((m) => m.reposo?.(this))) return; if (this.mando) return this.reposoMando(); const J = this.J, me = J.jug[this.yo], novel = me.caminos.length + me.poblados.length + 2 * me.ciudades.length < 7, g = J.fase === 'tirar' && (this.P.puedeCarta(this.yo, 'guardia') || this.tengo.some((t) => this.extras.some((m) => m.puede?.(this, t)))); this.avisa(J.fase === 'tirar' ? (J.segunda ? `Segunda ${this.pagina ? 'página' : 'tirada'} de este turno` : this.pagina ? 'Te toca: pasa la página' : 'Te toca: tira los dados') : `Construye, comercia o ${this.extras.map((m) => m.acaba?.(this)).find(Boolean)?.[1] || 'termina el turno'}`, { nota: g ? 'Si quieres, puedes jugar antes una carta.' : J.fase !== 'jugar' ? '' : suma(me.m) > this.P.limiteMano(this.yo) ? `Más de ${this.P.limiteMano(this.yo)} cartas: con un 7 devolverás la mitad.` : novel && Object.keys(this.obras).filter((k) => k !== 'carta').some((k) => !this.motivo(k)) ? 'Arrastra una ficha de tu isla o pulsa su letrero.' : '' }); }
  reposoMando() { const J = this.J, n = suma(J.jug[this.yo].m), L = this.P.limiteMano(this.yo), tira = J.fase === 'tirar'; this.avisa(tira ? (this.pagina ? 'Te toca pasar la página' : J.segunda ? 'Te toca la segunda tirada' : 'Te toca tirar') : 'Es tu turno', { nota: tira ? (this.tengo.some((t) => this.jugable(t)) ? 'Si quieres, juega antes una carta.' : '') : J.fase !== 'jugar' ? '' : [this.dicho, n > L ? `Tienes más de ${L} cartas: con un 7 devolverás la mitad.` : ''].filter(Boolean).join(' ') }); }
  async humano(j) {
    const P = this.P, J = this.J, c = (t, n) => ({ texto: t, nota: n }), firmes = HEX.map((_, i) => i).filter((i) => i !== J.ladron && P.sitioLadron(i)); if (J.espera?.length) return this.contesta(j, J.espera[0]);
    switch (J.fase) {
      case 'inicio': {
        if (J.ultimo < 0) {
          const vuelta = Math.floor(J.paso / P.n), V = J.inicios || ['poblado', 'poblado'], gran = V[vuelta] === 'ciudad', astillero = gran && !vuelta && !!J.rumbo, que = astillero ? 'atarazana' : gran ? 'ciudad' : 'poblado', fin = vuelta === V.length - 1; this.toca('turno');
          const v = await this.elige('cruce', P.sitiosPoblado(j, true), que, astillero ? { ...c('Coloca tu atarazana', 'Un edificio de la costa del que salen tus barcos. Arrástrala desde tu isla o pulsa un cruce marcado.'), boton: 'Construir aquí' } : !vuelta ? c('Coloca tu primer poblado', 'Arrástralo desde tu isla o pulsa un cruce marcado.') : c(gran ? 'Coloca tu primera ciudad' : J.rumbo ? 'Coloca tu primer poblado' : `Coloca tu ${['', 'segundo', 'tercer'][vuelta]} poblado`, fin ? 'Con este edificio recibes ya una carta de cada terreno que toque.' : '')); return { t: 'poblado', v };
        }
        if (J.fletes) { this.toca('turno'); return this.trazo(j, `Coloca un camino junto a tu ${J.jug[j].poblados.length ? 'poblado' : 'ciudad'}`, 'Después eliges por dónde sale tu primer barco.'); }
        return this.trazo(j, 'Y un camino que salga de él', 'Mejor hacia donde quieras construir después.', 'Y un barco que salga de él');
      }
      case 'descartar': return this.devuelve(j, J.descartes[j]);
      case 'ladron': {
        const mar = P.con('mar') ? J.hex.map((_, i) => i).filter((i) => J.hex[i].t === 'mar' && i !== J.corsario && !P.pregunta('vedaCorsario', i)) : [], alt = {}; if (firmes.length) alt.ladron = { ids: firmes, ...c('Mueve al ladrón', 'Ese terreno deja de dar cartas y robas una a quien construya en él.'), t: 'Mover al ladrón' }; if (mar.length) alt.corsario = { ids: mar, ...c('Mueve al corsario', 'A su alrededor no se ponen ni se mueven barcos, y robas una carta a quien tenga uno allí.'), t: 'Mover al corsario' };
        const k = alt.ladron ? 'ladron' : 'corsario', h = await this.elige('losa', alt[k].ids, k, { ...alt[k], alt }); return { t: this.hecha, h };
      }
      case 'robar': return this.robas(j);
      case 'caminos': return this.trazo(j, J.gratis > 1 ? 'Coloca el primer camino gratis' : 'Coloca el camino gratis', '', 'Coloca un barco gratis');
      default: { for (const m of this.extras) if (m.fase?.[J.fase]) return m.fase[J.fase](this, j); return new Promise((ok) => { this.manda = ok; if (J.fase === 'tirar') { this.toca('turno'); if (this.red) this.cubilete(true); } this.reposo(); this.pinta(); }); }
    }
  }
  // Un camino o, si la partida los tiene, un barco: se cambia de uno a otro sin perder la jugada
  async trazo(j, texto, nota, conBarco) {
    const P = this.P, alt = {}, L = { camino: P.sitiosCamino(j), barco: P.sitiosBarco(j) }; if (L.camino.length) alt.camino = { ids: L.camino, texto, nota, t: 'Poner un camino' }; if (L.barco.length) alt.barco = { ids: L.barco, texto: conBarco, nota: 'Va por el agua y sirve para llegar a otras islas.', t: 'Poner un barco' };
    const k = alt.camino ? 'camino' : 'barco', e = await this.elige('borde', alt[k].ids, k, { ...alt[k], alt }); return { t: this.hecha, e };
  }
  // Decisiones que alguna regla deja en espera
  async contesta(j, q) {
    const J = this.J; if (q.que === 'oro') { const m = await this.recursos('Río de oro', `Elige ${plural(q.n, 'carta')} del banco, las que más te convengan.`, q.n, (i, n) => i < 5 && J.banco[i] >= n, true); return m && { t: 'elige', j, m: m.slice(0, 5) }; }
    for (const m of this.extras) if (m.decide?.[q.que]) return m.decide[q.que](this, j, q); return null;
  }
  // Marca los sitios válidos y espera a que se elija uno (con ratón, dedo o teclado). Con alt se puede cambiar de pieza a media elección
  // sin: texto del botón grande cuando se puede pasar sin elegir. mas: otros botones [texto, valor que devuelve]. En alt, una opción puede llevar otra pieza (pieza) u otra persona (j)
  elige(tipo, ids, pieza, { texto, nota = '', cancela = false, alt = null, de = -1, boton = '', sin = '', mas = [], j = this.yo, clave = pieza } = {}) {
    if (this.lec) { ids = this.lec.filtra(tipo, ids); for (const k in alt || {}) alt[k].ids = this.lec.filtra(tipo, alt[k].ids); }
    return new Promise((ok) => {
      const S = this.sel = { tipo, ids, pieza, texto, nota, cancela, alt, de, boton, sin, mas, j, clave, id: -1, fin: (id) => { if (this.sel !== S) return; this.sel = null; this.hecha = S.clave; this.E.marcas(tipo, [], this.J.jug[S.j].color); if (typeof id === 'number') this.E.sobre(id); else { this.E.deja(); this.calla(); } this.armando = false; this.sitios.replaceChildren(); this.avisa(''); ok(id); }, cambia: (k) => { const A = alt?.[k]; if (this.sel !== S || S.clave === k || !A) return; Object.assign(S, { clave: k, pieza: A.pieza || k, j: A.j ?? j, ids: A.ids, texto: A.texto, nota: A.nota || '', id: -1 }); this.E.deja(); muestra(); } };
      const muestra = () => { const orden = tipo === 'cruce' ? [...S.ids].sort((x, y) => this.vale(y) - this.vale(x)) : S.ids; this.E.coge(S.pieza, S.j, de); this.E.marcas(tipo, S.ids, this.J.jug[S.j].color, { pieza: S.pieza, de }); if (this.mando) this.ordena(S, orden); this.avisoSel(); this.pinta(); this.asoma(); this.sitios.replaceChildren(h('p', { text: S.texto }), ...orden.map((id) => h('button', { text: this.describe(tipo, id), on: { focus: () => { S.id = id; this.E.elige(id); this.avisoSel(); }, click: () => S.fin(id) } }))); }; muestra();
    });
  }
  avisoSel() { const S = this.sel, l = this.lec; if (!S) return; this.avisa(S.texto, { nota: this.mando ? (!S.nota || /tu isla|tablero|marcado/.test(S.nota) ? 'Míralo en la pantalla. Elige con las flechas o deslizando el dedo.' : S.nota) : S.id >= 0 ? this.describe(S.tipo, S.id) : l ? '' : S.nota, botones: [...Object.entries(S.alt || {}).filter(([k]) => k !== S.clave).map(([k, o]) => [o.t, () => S.cambia(k)]), ...S.mas.map(([t, v, cl]) => [t, () => { this.toca('clic'); S.fin(v); }, cl]), ...(this.mando && S.sin && S.id >= 0 ? [[S.sin, () => { this.toca('clic'); S.fin(null); }]] : [])].filter(([t]) => !l || l.ofrece(t)) }); this.botones(); if (this.mando) this.senala(); }
  // Si el aviso o las placas de abajo tapan algún sitio de los que se pueden elegir, la cámara los lleva a la parte libre. Con el dedo, además, acerca el barco que se mueve
  asoma() {
    const S = this.sel, E = this.E, z = E.zonaPx, C = E.meta, T = this.traida, casa = (o) => Math.abs(o.x) + Math.abs(o.y) + Math.abs(o.yaw || 0) + Math.abs(o.zoom - 1) + Math.abs(o.pitch - 0.93) < 1e-3; if (this.mando || !S || !z || !E.distM || E.sinImagen || S.tipo === 'bodega' || !(casa(C) || (T && Math.abs(C.x - T.x) + Math.abs(C.y - T.y) + Math.abs(C.zoom - T.zoom) < 1e-3))) return;
    const a = this.av.getBoundingClientRect(), O = this.oficios.hidden ? [] : [...this.oficios.children].map((e) => e.getBoundingClientRect()), dedo = matchMedia('(pointer: coarse)').matches, P = S.ids.map((id) => E.punto(S.tipo, id)), cerca = dedo && S.de >= 1000; if (!S.ids.length && !cerca) return; if (S.de >= 1000) P.push(E.puesto(S.pieza, S.de, S.j)); if (!P.length) return;
    const W = E.canvas.clientWidth, H = E.canvas.clientHeight, m = dedo ? 20 : 13, ve = (o) => { const V = E.vista(E.distM * o.zoom, 0, 0.93, o.x, o.y, E.zonaM).VP; return P.map((p) => E.proyecta(p[0], p[1], p[2], V)); }, y0 = Math.max(z[1], a.height ? a.bottom + 4 : 0), lado = W < H ? 58 : m, F = [z[0] + lado, y0 + m, z[0] + z[2] - lado, Math.min(z[1] + z[3], ...O.map((o) => o.top)) - m], nada = { x: 0, y: 0, zoom: 1, yaw: 0, pitch: 0.93 };
    const pon = (o) => { this.traida = casa(o) ? null : o; E.vuela(o); if (this.traida) this.traida = { ...E.meta }; }, tapa = ve(nada).some(([x, y]) => (y < a.bottom + m && x > a.left - m && x < a.right + m) || O.some((o) => y > o.top - 6 && y < o.bottom + 6 && x > o.left - 6 && x < o.right + 6)); if (!tapa && !cerca) { if (T) pon(nada); return; } if (F[3] - F[1] < 60) return;
    for (let zoom = cerca ? 0.5 : 1; zoom < 1.45; zoom *= 1.07) {
      const o = { ...nada, zoom, ...(cerca ? { x: P.reduce((s, p) => s + p[0], 0) / P.length, y: P.reduce((s, p) => s + p[1], 0) / P.length } : {}) }, falta = (a, b, c, d) => (cerca ? (c + d - a - b) / 2 : a < c ? c - a : b > d ? d - b : 0); let b;   // lo justo para que se vean o, si se acerca, en el centro
      for (let i = 0; i < 5; i++) { const Q = ve(o), X = Q.map((q) => q[0]), Y = Q.map((q) => q[1]), u = E.pxU / zoom; b = [Math.min(...X), Math.min(...Y), Math.max(...X), Math.max(...Y)]; o.x -= falta(b[0], b[2], F[0], F[2]) / u; o.y += falta(b[1], b[3], F[1], F[3]) / u / 0.8; }
      if (b[2] - b[0] <= F[2] - F[0] && b[3] - b[1] <= F[3] - F[1]) return pon(o);
    }
  }
  // Elegir a alguien con botones en el aviso
  persona(texto, L, { nota = '', dato = (p) => plural(suma(p.m), 'carta'), cancela = false } = {}) { return new Promise((ok) => { const f = (k) => { this.toca('clic'); this.avisa(''); ok(k); }; this.avisa(texto, { nota, botones: [...L.map((k) => [`${this.J.jug[k].nombre} (${dato(this.J.jug[k], k)})`, () => f(k), 'si']), ...(cancela ? [['Cancelar', () => f(null)]] : [])] }); }); }
  // Con el ratón, sin pulsar: la ficha elegida sigue al puntero. Devuelve el cursor que toca
  apunta(x, y) { const S = this.sel; if (S) { const id = this.E.busca(x, y); this.E.lleva(x, y); if (id !== S.id) { S.id = id; this.E.elige(id); this.avisoSel(); } return id >= 0 ? 'pointer' : 'grabbing'; } const k = this.E.pilaEn(x, y); return k ? (this.E.llama[k] ? (k === 'dados' || k === 'carta' || k === 'mazos' ? 'pointer' : 'grab') : k === 'mazos' ? 'pointer' : 'default') : ''; }
  pulsa(x, y, tacto) { const S = this.sel; if (!S) { if (this.extras.some((m) => m.toca?.(this, x, y, tacto ? 26 : 16))) return; return this.mira(this.E.islaEn(x, y)); } const id = this.E.busca(x, y, tacto ? 0.75 : 0.42); if (id < 0) return; if (!tacto || S.id === id) { this.toca('clic'); return S.fin(id); } S.id = id; this.E.elige(id); this.toca('clic'); this.avisoSel(); }
  // Acerca la cámara a la isla de un rival; otro toque, ahí o en el agua, vuelve al tablero
  mira(j) { const E = this.E, I = j >= 0 && j !== this.yo ? E.islas[j] : null, M = E.meta; if (I && !(M.zoom < 0.5 && Math.hypot(M.x - I.x, M.y - I.y) < 1)) { E.vuela({ x: I.x, y: I.y, zoom: 0.4 }); this.cerca = true; } else if (this.cerca) { this.cerca = false; this.app.centra(); } }
  vale(v) { return CRUCE[v].h.reduce((s, k) => s + (this.J.hex[k].t in DA || this.J.hex[k].t === 'oro' ? pips(this.J.hex[k].n) : 0), 0); }
  junta(v, k) { return CRUCE[v].h.includes(k); }
  terreno(k) { const x = this.J.hex[k]; return this.terrenos[x.t] + (x.n ? ' ' + x.n : ''); }
  describe(tipo, id) { for (const m of this.extras) { const t = m.describe?.(this, tipo, id); if (t) return t; } return this.sitio(tipo, id) + this.extras.map((m) => m.anade?.(this, tipo, id) || '').join(''); }
  sitio(tipo, id) {
    const J = this.J, moja = (k) => ['mar', 'atunes', 'consulado'].includes(J.hex[k].t); if (tipo === 'cruce') { const u = J.puertos.find((p) => BORDE[p.e].a === id || BORDE[p.e].b === id), n = this.vale(id); return `${mayus(lista(CRUCE[id].h.filter((k) => !moja(k)).map((k) => this.terreno(k))))}: ${n} cartas cada 36 tiradas${u ? `, con puerto ${u.t < 0 ? '3:1' : `2:1 de ${REC[u.t]}`}` : ''}`; }
    if (tipo === 'borde') { const b = BORDE[id].h.filter((k) => !moja(k)); if (!b.length) return 'En mar abierto'; return b.length > 1 ? `Entre ${this.terreno(b[0])} y ${this.terreno(b[1])}` : `En la costa, junto a ${this.terreno(b[0])}`; }
    const d = [...new Set(HEX[id].v.map((v) => this.P.duenoCruce(v)).filter((x) => x >= 0))]; return `${mayus(this.terreno(id))}: ${d.length ? 'con edificios de ' + lista(d.map((j) => (j === this.yo ? 'tu color' : J.jug[j].nombre))) : 'sin edificios'}`;
  }

  // ---------- paneles ----------
  hoja(o, ...x) { const d = this.app.hoja({ ...o, clase: 'de-mesa' + (o.clase ? '.' + o.clase : '') }, ...x); return this.lec ? this.lec.enHoja(d) : d; }
  // Fila de recursos con botones de más y menos. tope(r) limita cada uno; con cuales, solo salen esos
  contador(m, tope, alCambiar, cuales = null) {
    const fila = TODO.slice(0, m.length).map((r, i) => { if (cuales && !cuales.includes(i)) return null; const n = h('output', { text: '0' }), a = h('button.paso', { 'aria-label': `Quitar ${r}`, on: { click: () => pon(-1) } }, trazo('menos')), b = h('button.paso', { 'aria-label': `Añadir ${r}`, on: { click: () => pon(1) } }, trazo('mas')), pon = (d) => { const v = m[i] + d; if (v < 0 || v > tope(i)) return; m[i] = v; this.toca('clic'); alCambiar(); }; return { e: h('div.rec', { 'data-rec': i }, icono(r), h('span', { text: FICHA[r].n }), h('div.pasos', {}, a, n, b)), pinta: () => { n.textContent = m[i]; a.disabled = m[i] <= 0; b.disabled = m[i] >= tope(i); } }; }).filter(Boolean);
    return { e: h('div.recs', {}, fila.map((f) => f.e)), pinta: () => fila.forEach((f) => f.pinta()) };
  }
  devuelve(j, n) {
    return new Promise((ok) => { const me = this.J.jug[j], m = me.m.map(() => 0), b = h('button.gordo.puede', { on: { click: () => { if (suma(m) === n) { listo = true; d.close(); ok({ t: 'descartar', j, m }); } } } }), C = this.contador(m, (r) => (suma(m) < n ? me.m[r] : m[r]), () => pinta()), pinta = () => { C.pinta(); const f = n - suma(m); b.textContent = f ? `Elige ${plural(f, 'carta')} más` : `Devolver ${pila(m)}`; b.disabled = f !== 0; }; let listo = false;
      const d = this.hoja({ titulo: `${this.J.roedores ? 'Los ratones' : 'Ha salido un 7'}: devuelve ${plural(n, 'carta')}`, fija: true, alCerrar: () => { if (!listo) ok(null); } }, h('p', { text: `Tienes ${suma(me.m)} cartas. ${this.J.roedores ? 'Tienes tantos puntos como quien los ha soltado, o más, así que hay que devolver la mitad al banco' : `Con más de ${this.P.limiteMano(j)} hay que devolver la mitad al banco`}: ${pila(me.m)}.` }), C.e, h('footer', {}, b)); pinta(); });
  }
  robas(j) { return new Promise((ok) => { const J = this.J, V = this.P.robables(j); this.avisa('¿A quién le robas una carta?', { botones: V.map((k) => [`${J.jug[k].nombre} (${plural(suma(J.jug[k].m), 'carta')}${J.enMar && J.jug[k].telas ? ` y ${plural(J.jug[k].telas, 'rollo')}` : ''})`, () => { this.avisa(''); ok({ t: 'robar', de: k }); }, 'si']) }); }); }
  recursos(titulo, texto, n, vale = () => true, fija = false, k = 5, cuales = null) {
    return new Promise((ok) => { const m = Array(k).fill(0); let r = null; const b = h('button.gordo.puede', { on: { click: () => { if (suma(m) === n) { r = m; d.close(); } } } }), C = this.contador(m, (i) => (suma(m) < n && vale(i, m[i] + 1) ? n : m[i]), () => pinta(), cuales), pinta = () => { C.pinta(); const f = n - suma(m); b.textContent = f ? `Elige ${plural(f, k > 5 ? 'carta' : 'recurso')}` : `Aceptar: ${n > 1 ? pila(m) : TODO[m.findIndex((x) => x)]}`; b.disabled = f !== 0; }, d = this.hoja({ titulo, fija, alCerrar: () => ok(r) }, h('p', { text: texto }), C.e, h('footer', {}, b)); pinta(); });
  }
  opciones(titulo, texto, L) { return new Promise((ok) => { let r = null; const d = this.hoja({ titulo, alCerrar: () => ok(r) }, h('p', { text: texto }), h('div.numeros' + (L.some(([t]) => String(t).length > 5) ? '.frases' : ''), {}, L.map(([t, v]) => h('button.ancho', { text: t, on: { click: () => { this.toca('clic'); r = v; d.close(); } } })))); }); }
  // Una carta entre varias: [dibujo, texto, valor, desactivada]
  muestra(titulo, texto, L, fija = true) { return new Promise((ok) => { let r = null; const d = this.hoja({ titulo, fija, clase: 'ancha', alCerrar: () => ok(r) }, h('p', { text: texto }), h('div.escaparate', {}, L.map(([c, t, v, no]) => h('button', { prop: { disabled: !!no }, on: { click: () => { this.toca('carta'); r = v; d.close(); } } }, h('img', { src: naipe(c, '_m'), alt: '', width: 200, height: 280 }), h('span', { text: t }))))); }); }
  // Mis cartas de desarrollo o de ciudad; sin repetir, las de punto primero y encima las que se juegan
  get tengo() { const p = this.J.jug[this.yo]; return [...p.cartas.map((c) => c.t), ...this.extras.flatMap((m) => m.enMano?.(p) || [])]; }
  mias() { const p = (t) => esPunto(t); return [...new Set(this.tengo)].sort((a, b) => p(b) - p(a)); }
  jugable(t) { return this.P.puedeCarta(this.yo, t) || this.extras.some((m) => m.puede?.(this, t)); }
  // Una carta de cerca. Si hay más de un tipo, abajo se pasa de una a otra: en la mano asoman poco
  carta(t0) {
    const P = this.P, J = this.J, yo = this.yo, T = this.mias(); if (!T.includes(t0)) return; let t = t0;
    const img = h('img', { alt: '', width: 560, height: 784 }), txt = h('p'), nota = h('p.nota'), mas = h('div.mas'), b = h('button.gordo.puede', { text: 'Jugar esta carta', on: { click: () => { d.close(); this.juega(t); } } }), B = T.length > 1 ? T.map((k) => h('button.mini', { 'data-t': k, 'aria-label': FICHA[k].n, on: { click: () => { this.toca('carta'); pon(k); } } }, h('img', { src: naipe(k, '_m'), alt: '', width: 200, height: 280, draggable: 'false' }))) : [];
    const d = this.hoja({ titulo: FICHA[t].n, clase: 'una' }, h('div.ver', {}, this.app.inclina(img), h('div', {}, txt, nota, b, mas)), B.length ? h('div.otras', { role: 'group', 'aria-label': 'Tus cartas' }, B) : null), pon = (k) => {
      t = k; const F = FICHA[t], punto = PUNTO.includes(t), puede = !!this.manda && !this.sel && this.jugable(t), suya = this.extras.find((m) => m.lleva?.(t)), por = suya ? (puede ? '' : suya.porQue(this, t)) : punto ? 'Cuenta sola: no hace falta jugarla.' : puede ? '' : J.turno !== yo || !this.manda ? 'Podrás jugarla en tu turno.' : J.jugada ? 'Ya has jugado una carta de desarrollo en este turno.' : J.jug[yo].cartas.every((c) => c.t !== t || c.r >= J.ronda) ? 'La has comprado en este turno: podrás jugarla en el siguiente.' : this.extras.map((m) => m.veto?.(this, t)).find(Boolean) || 'Termina antes lo que está en marcha.';
      $('h2', d).textContent = F.n; d.setAttribute('aria-label', F.n); img.src = naipe(t); txt.textContent = this.extras.map((m) => m.texto?.(t, this)).find(Boolean) || F.d; nota.textContent = por; nota.hidden = !por; b.hidden = !puede; mas.replaceChildren(...(puede ? this.extras.flatMap((m) => m.carta?.(this, t) || []) : []).map(([x, f]) => h('button.ancho', { text: x, on: { click: () => { d.close(); f(); } } }))); B.forEach((e) => e.setAttribute('aria-pressed', e.dataset.t === t));
    }; pon(t0);
  }
  async juega(t) {
    const J = this.J; if (!this.manda || !this.jugable(t)) return; const suya = this.extras.find((m) => m.lleva?.(t)); if (suya) return suya.juega(this, t); if (t === 'guardia') return this.envia({ t });
    if (t === 'cuadrilla') return this.P.sitiosCamino(this.yo).length + this.P.sitiosBarco(this.yo).length ? this.envia({ t }) : this.brinda('No tienes dónde poner más caminos.');
    if (t === 'hallazgo') { const m = await this.recursos('Hallazgo', 'Toma dos cartas del banco. Pueden ser iguales.', 2, (i, n) => J.banco[i] >= n); if (m && this.manda) { const l = m.flatMap((n, r) => Array(n).fill(r)); this.envia({ t, a: l[0], b: l[1] }); } return; }
    if (t === 'acaparador') { const m = await this.recursos('Acaparador', 'Elige un recurso. Los demás te darán todas las cartas que tengan de él.', 1); if (m && this.manda) this.envia({ t, r: m.findIndex((x) => x) }); }
  }
  comercio(r0 = -1, hoja = '') {
    if (!this.manda || this.sel) return; if (this.lec && !hoja && !this.lec.vale('cambio')) return; const P = this.P, J = this.J, yo = this.yo, me = J.jug[yo], plata = me.plata; if (J.fase !== 'jugar') return this.brinda(this.pagina ? 'Primero pasa la página.' : 'Primero tira los dados.'); if (!suma(me.m) && !(plata > 1)) return this.brinda('No tienes cartas que cambiar.'); this.toca('clic');
    const K = TODO.slice(0, J.banco.length); let doy = r0 >= 0 && me.m[r0] >= P.tasa(yo, r0) ? r0 : K.findIndex((_, r) => me.m[r] >= P.tasa(yo, r)), pido = -1; const manda = (a) => { hecho = true; d.close(); this.envia(a); }, C0 = this.red; let hecho = false, oferta = ''; const retira = () => { if (oferta && !hecho) C0.retira(oferta); oferta = ''; };
    // con el banco o los puertos
    const B1 = K.map((r, i) => h('button.op', { on: { click: () => { doy = i; if (pido === i) pido = -1; this.toca('clic'); banco(); } } }, icono(r), h('b', { text: `${P.tasa(yo, i)}:1` }), h('small', { text: `tienes ${me.m[i]}` }))), B2 = K.map((r, i) => h('button.op', { on: { click: () => { pido = i; this.toca('clic'); banco(); } } }, icono(r), h('small', { text: FICHA[r].n }))), bb = h('button.gordo.puede', { on: { click: () => { if (doy >= 0 && pido >= 0) manda({ t: 'banco', doy, pido, n: 1 }); } } });
    const banco = () => { B1.forEach((b, i) => { b.disabled = me.m[i] < P.tasa(yo, i); b.setAttribute('aria-pressed', i === doy); }); B2.forEach((b, i) => { b.disabled = i === doy || J.banco[i] < 1; b.setAttribute('aria-pressed', i === pido); }); bb.disabled = doy < 0 || pido < 0; bb.textContent = doy < 0 ? 'No te llega para ningún cambio' : pido < 0 ? 'Elige qué recibes' : `Cambiar ${P.tasa(yo, doy)} de ${K[doy]} por 1 de ${K[pido]}`; };
    const ops = 'div.ops' + (K.length > 5 ? '.ocho' : ''), pb = h('div.pagina', {}, h('h3', { text: 'Entregas' }), h(ops, {}, B1), h('h3', { text: 'Recibes' }), h(ops, {}, B2), h('p.nota', { text: J.rumbo ? 'Aquí no hay puertos: el banco cambia siempre 3 iguales por 1.' : 'El banco cambia 4 por 1. Con un edificio en un puerto baja a 3 por 1, o a 2 por 1 en el recurso del cartel.' }), h('footer', {}, bb));
    // con los vecinos: una fila por recurso; a la izquierda se da, a la derecha se pide. Los reales van en la última
    const C = plata === undefined ? K : [...K, 'real'], hay = (i) => (i < K.length ? me.m[i] : plata), N = C.map(() => 0); if (r0 >= 0 && me.m[r0]) N[r0] = -1; const res = h('div.respuestas', { 'aria-live': 'polite' }), das = () => N.map((n) => Math.max(0, -n)), pides = () => N.map((n) => Math.max(0, n));
    const F = C.map((r, i) => { const n = h('output'), pon = (d) => { N[i] = Math.max(-hay(i), Math.min(4, N[i] + d)); this.toca('clic'); vecinos(); }, a = h('button', { text: 'Dar', 'aria-label': `Dar ${r}`, on: { click: () => pon(-1) } }), b = h('button', { text: 'Pedir', 'aria-label': `Pedir ${r}`, on: { click: () => pon(1) } }), e = h('div.rec', {}, icono(r), h('span', { text: r === 'real' ? 'Reales' : FICHA[r].n }, h('small', { text: `tienes ${hay(i)}` })), a, n, b); return { e, pinta: () => { n.textContent = N[i] < 0 ? `das ${-N[i]}` : N[i] ? `pides ${N[i]}` : ''; e.classList.toggle('da', N[i] < 0); e.classList.toggle('pide', N[i] > 0); a.disabled = N[i] <= -hay(i); b.disabled = N[i] >= 4; } }; });
    const bv = h('button.gordo.puede', { on: { click: () => { const D = das(), Q = pides(); let si = 0; this.toca('trato'); retira(); const fila = (k, ok) => { const p = J.jug[k]; return h('div.resp', { 'data-con': k }, h('i.color', { estilo: { background: EQUIPOS[p.color].css } }), h('span', { text: ok === null ? `Esperando a ${p.nombre}…` : ok ? `${p.nombre} acepta` : `A ${p.nombre} no le interesa` }), ok ? h('button.chico.si', { text: `Cambiar con ${p.nombre}`, on: { click: () => manda({ t: 'trato', con: k, doy: D, pido: Q }) } }) : null); }, V = J.jug.map((_, k) => k).filter((k) => k !== yo && k < P.n), G = C0 ? V.filter((k) => !J.jug[k].bot) : []; if (G.length) { const id = (oferta = Math.random().toString(36).slice(2)); C0.ofertas.set(id, (k, ok) => { if (id !== oferta) return; if (ok) this.toca('trato'); res.querySelector(`[data-con="${k}"]`)?.replaceWith(fila(k, ok)); }); C0.oferta({ id, doy: D, pido: Q, a: G }); }
      res.replaceChildren(...V.map((k) => { if (G.includes(k)) return fila(k, null); const ok = P.tratoValido(yo, k, D, Q) && aceptaTrato(P, k, yo, D, Q); si += ok; return fila(k, ok); }), si || G.length ? '' : h('p.nota', { text: 'Prueba a ofrecer algo más o a pedir otra cosa.' })); res.scrollIntoView({ block: 'nearest' }); } } });
    const vecinos = () => { retira(); F.forEach((f) => f.pinta()); res.replaceChildren(); const D = das(), Q = pides(), ok = suma(D) && suma(Q); bv.disabled = !ok; bv.textContent = ok ? `Ofrecer ${pila(D)} por ${pila(Q)}` : 'Elige qué das y qué pides'; }, pv = h('div.pagina', {}, h('div.regateo', {}, F.map((f) => f.e)), res, h('footer', {}, bv));
    // con reales: dos compran un recurso, y el banco da uno por lo que valga un cambio
    let pr = null, reales = () => {}; if (plata !== undefined) {
      let x = null; const puede = compraReales(P, yo), quedan = COMPRAS - (J.compras || 0), pon = (q, r) => { x = [q, r]; this.toca('clic'); reales(); }, R1 = REC.map((r, i) => h('button.op', { prop: { disabled: !puede || !J.banco[i] }, on: { click: () => pon('compra', i) } }, icono(r), h('small', { text: FICHA[r].n }))), R2 = K.map((r, i) => h('button.op', { prop: { disabled: me.m[i] < P.tasa(yo, i) }, on: { click: () => pon('vende', i) } }, icono(r), h('b', { text: `${P.tasa(yo, i)}:1` }), h('small', { text: `tienes ${me.m[i]}` }))), br = h('button.gordo.puede', { on: { click: () => { if (x) manda(x[0] === 'compra' ? { t: 'compra', r: x[1] } : { t: 'vende', doy: x[1] }); } } });
      reales = () => { R1.forEach((b, i) => b.setAttribute('aria-pressed', x?.[0] === 'compra' && x[1] === i)); R2.forEach((b, i) => b.setAttribute('aria-pressed', x?.[0] === 'vende' && x[1] === i)); br.disabled = !x; br.textContent = !x ? 'Elige qué compras o qué vendes' : x[0] === 'compra' ? `Comprar 1 de ${REC[x[1]]} por ${REALES} reales` : `Vender ${P.tasa(yo, x[1])} de ${K[x[1]]} por 1 real`; };
      pr = h('div.pagina', {}, h('h3', { text: `Comprar por ${REALES} reales` }), h('div.ops', {}, R1), h('p.nota', { text: plata < REALES ? `Tienes ${plural(plata, 'real', 'reales')}: no te llega.` : quedan > 0 ? `Tienes ${plural(plata, 'real', 'reales')}. En este turno puedes comprar ${plural(quedan, 'vez', 'veces')}${quedan < COMPRAS ? ' más' : ''}.` : `Ya has comprado ${COMPRAS} veces en este turno.` }), h('h3', { text: 'Vender por 1 real' }), h(ops, {}, R2), h('footer', {}, br));
    }
    const T = [['Con los vecinos', pv], ['Con el banco', pb], ...(pr ? [['Con reales', pr]] : [])], tabs = T.map(([t], i) => h('button', { role: 'tab', text: t, on: { click: () => ve(i) } })), ve = (i) => { tabs.forEach((b, k) => { b.setAttribute('aria-selected', k === i); T[k][1].hidden = k !== i; }); }, d = this.hoja({ titulo: 'Comerciar', clase: 'trato', alCerrar: retira }, h('div.pestanas', { role: 'tablist' }, tabs), T.map((x) => x[1])); banco(); vecinos(); reales(); ve(hoja === 'reales' && pr ? 2 : r0 >= 0 && me.m[r0] >= P.tasa(yo, r0) ? 1 : 0);
  }
  // Ciudades y, en «Rumbo incierto», atarazanas
  grandes(p, k = 1) { const n = p.darsenas ? Object.keys(p.darsenas).length : 0; return [...(p.darsenas ? [['Atarazanas', n * k]] : []), ...(!p.darsenas || this.J.mur ? [['Ciudades', (p.ciudades.length - n) * k]] : [])]; }
  // De dónde salen los puntos de cada cual
  desglose(i) { const P = this.P, J = this.J, p = J.jug[i]; return [['Poblados', p.poblados.length], ...this.grandes(p, 2), ['Gran Ruta', J.ruta === i ? 2 : 0], ['Gran Guardia', J.guardia === i ? 2 : 0], ...this.extras.flatMap((m) => m.puntos?.(P, i) || []), ['Cartas de punto', i === this.yo || J.fase === 'fin' ? p.cartas.filter((c) => PUNTO.includes(c.t)).length : 0]]; }
  tabla(cab, filas) { return h('div.tabla', {}, h('table', {}, h('thead', {}, h('tr', {}, ['', ...cab].map((t) => h('th', { text: t, scope: 'col' })))), h('tbody', {}, filas.map(([p, celdas, cl]) => h('tr' + (cl || ''), {}, h('th', { scope: 'row' }, h('i.color', { estilo: { background: EQUIPOS[p.color].css } }), p.nombre), celdas.map((t) => h('td', {}, t))))))); }
  recuento() {
    const J = this.J, P = this.P, R = resumen(J), G = J.jug.slice(0, P.n), mano = this.marca.des[1].startsWith('cartas '), C = G.map((p, i) => [['Puntos', i === this.yo ? P.puntos(i) : P.puntosVisibles(i)], ['Poblados', p.poblados.length], ...this.grandes(p), ...(J.sinRuta ? [] : [['Ruta', p.largo + (J.ruta === i ? ' (+2)' : '')]]), ...(!J.asalto && !J.sinGuardia && (J.mazo.length || p.cartas.length || J.jug.some((q) => q.guardias)) ? [['Guardias', p.guardias + (J.guardia === i ? ' (+2)' : '')]] : []), ...this.extras.flatMap((m) => m.columnas?.(P, i) || []), ['Cartas', suma(p.m) + (mano ? ' y ' + this.marca.des[2](P, i) : '')]]), mz = this.extras.find((m) => m.mazos)?.mazos(J);
    this.hoja({ titulo: 'Marcador', clase: 'cuenta' }, this.tabla(C[0].map((x) => x[0]), G.map((p, i) => [p, C[i].map((x) => String(x[1]))])), h('p.nota', { text: `${R.gana[0]}${R.meta} puntos${R.gana[1]} Solo se gana en el turno propio. La última columna son las cartas de recurso${mano ? ` y ${this.marca.des[1].replace('cartas ', '')}` : ''} en la mano. ${mz ? `En los mazos del Taller, la Lonja y el Concejo quedan ${lista(mz.map(String))} cartas.` : J.rumbo ? '' : `Quedan ${J.mazo.length} cartas en el mazo.`}` }), h('h3', { text: 'Lo que ha pasado' }), h('ol.historia', {}, this.lineas.slice(-40).reverse().map(([t, j]) => h('li', {}, j >= 0 ? h('i.color', { estilo: { background: EQUIPOS[J.jug[j].color].css } }) : null, h('span', { text: t })))));
  }
  // Las reglas propias de esta partida, al empezar y desde la pausa
  reglas(empieza = false) {
    const R = resumen(this.J), k = this.lec ? null : ejemploDe((this.J.con || []).filter((c) => !VARIANTES.includes(c) && c !== 'dos'), this.J.esc); return new Promise((ok) => { const d = this.hoja({ titulo: R.titulo, clase: 'reglas', alCerrar: ok }, h('p.meta', {}, R.gana[0], h('strong', { text: `${R.meta} puntos` }), R.gana[1]), ...R.partes.flatMap((x) => [R.partes.length > 1 ? h('h3', { text: x.mapa ? `${x.n}: ${x.mapa}` : x.n }) : null, h('p', { text: x.d }), h('ul', {}, x.r.map((t) => h('li', { text: t })))]), ...ajustes(this.J.con || [], this.J.mar?.esc).flatMap((x) => [h('h3', { text: x.n }), h('ul', {}, x.r.map((t) => h('li', { text: t })))]), h('footer', {}, k ? h('button.ancho', { text: `Probar un ejemplo: ${LECCIONES[k].n}`, on: { click: () => this.app.leccion(k) } }) : null, h('button.gordo.puede', { text: empieza ? 'Empezar' : 'Seguir jugando', on: { click: () => d.close() } }))); });
  }
  obrasQuita() { for (const m of this.extras) for (const k of m.quita || []) delete this.obras[k]; }
  pausa() { if (this.red) return this.pausaRed(); const d = this.hoja({ titulo: 'Pausa' }, h('div.lista-botones', {}, h('button.ancho.si', { text: 'Seguir jugando', on: { click: () => d.close() } }), this.extras.length ? h('button.ancho', { text: 'Reglas de esta partida', on: { click: () => { d.close(); this.reglas(); } } }) : null, h('button.ancho', { text: 'Ajustes y efectos', on: { click: () => { d.close(); this.app.ajustes(); } } }), h('button.ancho', { text: 'Cartas en relieve', on: { click: () => { d.close(); this.app.galeria(); } } }), h('button.ancho', { text: 'Cómo se juega', on: { click: () => { d.close(); this.app.guia(); } } }), h('button.ancho', { text: this.lec ? 'Salir del ejemplo' : 'Salir al menú', on: { click: () => { d.close(); if (this.lec) this.app.saleLeccion(); else this.app.menu(); } } })), h('p.nota', { text: this.lec ? 'Los ejemplos no tocan tu partida guardada.' : 'La partida se guarda sola en este navegador.' })); }

  // ---------- los vecinos automáticos ----------
  async piensa(j) {
    const P = this.P, J = this.J, ms = this.pr ? 0 : RITMO[this.app.aj.ritmo] || 720, sigue = J.fase === 'inicio' && (J.espera?.length ? true : J.ultimo >= 0 && !J.fletes);   // al empezar, el camino sale detrás de su poblado
    if (J.fase === 'tirar' || (J.fase === 'inicio' && !sigue)) this.avisa(`Turno de ${J.jug[j].nombre}`, { j }); this.E.turno(j); const rueda = J.fase === 'salida' && this.rodo === J.ronda; await espera(sigue || rueda ? 0 : ms * (J.rumbo && J.fase === 'salida' ? 0.15 : 0.6));   // un carro no se para en cada cruce
    if (J.fase === 'jugar' && !J.espera?.length && this.propuso !== J.ronda) { this.propuso = J.ronda; const t = propone(P, j), yo = this.hilo; if (t) { const r = await this.mercadea(j, t); if (yo !== this.hilo) return null; if (r) return r; } }
    const a = decidir(P, j), k = { camino: 'camino', barco: 'barco', poblado: J.fase === 'inicio' && J.inicios?.[Math.floor(J.paso / P.n)] === 'ciudad' ? (J.rumbo && J.paso < P.n ? 'atarazana' : 'ciudad') : 'poblado', atarazana: 'atarazana', nave: 'nave', familia: 'familia', tripula: 'tripulacion', ciudad: 'ciudad', ladron: 'ladron', alista: 'alista', muralla: 'muralla', marcha: 'guardia', puente: 'puente', corre: J.mur ? 'guardia' : 'mastin', rueda: 'carro' }[a?.t], quieta = { marcha: a?.de, corre: a?.de, rueda: J.jug[j].carro?.v }[a?.t] ?? -1; if (k && ms && !this.E.calmado) { const yo = this.hilo; if (this.E.coge(k, j, quieta)) this.avisa(`${J.jug[j].nombre} ${{ ladron: 'mueve al ladrón', guardia: 'mueve un guardia', mastin: 'mueve un mastín', carro: 'mueve su carro' }[k] || this.obras[k].v?.[1].slice(0, -1) || 'construye ' + this.obras[k].uno}`, { j }); await espera(ms * (sigue ? 0.35 : rueda ? 0 : 0.5)); if (yo !== this.hilo) return null; } this.rodo = a?.t === 'rueda' ? J.ronda : -1; return a;
  }
  async mercadea(j, t) {
    const P = this.P, J = this.J, O = J.jug.map((_, k) => k).filter((k) => k !== j && k < P.n && P.tratoValido(j, k, t.doy, t.pido)), si = O.filter((k) => J.jug[k].bot && aceptaTrato(P, k, j, t.doy, t.pido)).sort((a, b) => P.puntosVisibles(a) - P.puntosVisibles(b)), a = { t: 'trato', doy: t.doy, pido: t.pido };
    if (this.red) { const k = await this.red.ofrece(j, t, O.filter((q) => !J.jug[q].bot)); this.avisa(''); if (k !== null) return { ...a, con: k }; }
    if (O.includes(this.yo) && this.app.aj.ofertas !== false) { this.toca('trato'); const v = await new Promise((ok) => { this.avisa(`${J.jug[j].nombre} te da ${pila(t.doy)} por ${pila(t.pido)}`, { j, nota: `Tienes ${pila(J.jug[this.yo].m)}.`, botones: [['Aceptar', () => ok(true), 'si'], ['No, gracias', () => ok(false)]] }); this.ofrecido = ok; }); this.avisa(''); if (v) return { ...a, con: this.yo }; } return si.length ? { ...a, con: si[0] } : null;
  }
  // Consejo: lo que haría un buen jugador en tu lugar
  aconseja() {
    if (this.lec) return this.lec.ayuda(); const P = this.P, J = this.J, yo = this.yo; if (!P.quien().includes(yo)) return this.brinda('Espera a que te toque para pedir consejo.'); if (J.fase === 'fin') return;
    const f = J.jug[yo].fino; J.jug[yo].fino = 1; let a = null; try { a = decidir(P, yo); } finally { if (f === undefined) delete J.jug[yo].fino; else J.jug[yo].fino = f; } if (!a) return this.brinda('Ahora mismo no hay nada que decidir.');
    const donde = (tipo, id) => { const [x, y] = this.E.punto(tipo, id); this.E.vuela({ x: x * 0.35, y: y * 0.35, zoom: 0.8 }); if (!this.sel && this.placas[a.t]) this.obra(a.t); if (this.sel?.alt?.[a.t]) this.sel.cambia(a.t); if (this.sel && this.sel.ids.includes(id)) { this.sel.id = id; this.E.elige(id); this.avisoSel(); } return this.describe(tipo, id); };
    const T = { poblado: () => `Un poblado aquí: ${donde('cruce', a.v)}.`, ciudad: () => `Convierte en ciudad el poblado de ${donde('cruce', a.v)}.`, camino: () => `Un camino aquí: ${donde('borde', a.e).toLowerCase()}.`, comprar: () => 'Compra una carta de desarrollo.', tirar: () => (this.pagina ? 'Pasa la página del almanaque.' : 'Tira los dados.'), fin: () => 'Termina el turno y guarda lo que tienes.', guardia: () => 'Juega una Guardia para mover al ladrón.', cuadrilla: () => 'Juega la Cuadrilla y alarga tu ruta.', hallazgo: () => `Juega el Hallazgo y pide ${a.a === a.b ? '2 de ' + REC[a.a] : `${REC[a.a]} y ${REC[a.b]}`}.`, acaparador: () => `Juega el Acaparador y nombra ${REC[a.r]}.`, banco: () => `Cambia ${P.tasa(yo, a.doy)} de ${TODO[a.doy]} por 1 de ${TODO[a.pido]}.`, ladron: () => `Lleva al ladrón a ${donde('losa', a.h)}.`, robar: () => `Roba a ${J.jug[a.de].nombre}.`, descartar: () => `Devuelve ${pila(a.m)}.` }; const t = this.extras.map((m) => m.consejo?.(this, a, donde)).find(Boolean) || T[a.t]?.(); if (!t) return; this.toca('carta'); clearTimeout(this.tb); $('.brindis', this.raiz)?.remove(); const b = h('p.brindis.consejo', { role: 'alert' }, trazo('consejo'), h('span', { text: t })); this.raiz.append(b); this.tb = setTimeout(() => b.remove(), 6500);
  }

  // ---------- contar lo que pasa ----------
  // Los dados ruedan: en mi mesa, en la bandeja; en una partida compartida, sobre el mapa de la pantalla común (mesa-red.js)
  rueda(D, golpe, uno = false) { if (!this.red) return this.E.tira(D, golpe, uno); return this.ruedaRed(uno ? D.slice(0, 1) : D, golpe); }
  centro(e) { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }
  destino(j, r = -1) { if (this.mando) return j === this.yo ? this.manoDe(r) : null; return j !== this.yo ? this.E.atrilEn(j) || this.centro(this.vec[j].e) : this.centro(r >= 0 && this.nap[r] ? this.nap[r].e : this.dev.hidden ? this.mano : this.dev); }   // la mano de cada cual: mis cartas o el atril de su isla
  vuela(src, de, a, retraso = 0, ancho = 38) { if (this.E.calmado || this.pr) return; if (this.mando) { if (!de?.mio && !a?.mio) return; if (!de?.mio) de = this.deLejos(); if (!a?.mio) a = this.deLejos(); } const i = h('img.volador', { src, alt: '', width: ancho, height: ancho, estilo: { left: de[0] + 'px', top: de[1] + 'px', width: ancho + 'px' } }); this.aire.append(i); const x = a[0] - de[0], y = a[1] - de[1], m = i.animate([{ transform: 'translate(-50%,-50%) scale(.2)', opacity: 0 }, { transform: 'translate(-50%,-150%) scale(1.15)', opacity: 1, offset: 0.28 }, { transform: `translate(calc(-50% + ${x}px), calc(-50% + ${y}px)) scale(.7)`, opacity: 1 }], { duration: 950, delay: retraso, easing: 'cubic-bezier(.3,.1,.25,1)', fill: 'backwards' }); m.onfinish = () => i.remove(); }
  async ensena(t, texto, j) { if (this.pr) return; const c = h('div.ensena', { role: 'status' }, h('img', { src: naipe(t), alt: FICHA[t].n, width: 560, height: 784 }), h('p', {}, j >= 0 ? h('i.color', { estilo: { background: EQUIPOS[this.J.jug[j].color].css } }) : null, texto)); this.raiz.append(c); await espera(this.app.aj.ritmo === 'rapido' ? 900 : 1700); c.classList.add('sale'); setTimeout(() => c.remove(), 260); }
  async narra(S) {
    const P0 = this.P, J = this.J, E = this.E, yo = this.yo, cola = [], pr = this.pr, tele = !!this.red?.tele, rap = this.app.aj.ritmo === 'rapido', pausa = (ms) => (pr ? null : espera(rap ? ms * 0.5 : ms)); E.prisa = rap ? 0.6 : this.app.aj.ritmo === 'calma' ? 1.15 : 1;
    for (let i = 0; i < S.length; i++) {
      const s = S[i], j = s.j; switch (s.t) {
        case 'dados': {
          const n = J.alma ? S.find((x) => x.t === 'pagina')?.n ?? s.d[0] + s.d[1] : s.d[0] + s.d[1], hoja = this.pagina; if (!this.lanza) this.avisa(hoja ? this.dice(j, 'Pasas la página', 'pasa la página') : this.dice(j, 'Tiras los dados', 'tira los dados'), { j }); const D = [...s.d, ...this.extras.flatMap((m) => m.dados?.(J) || [])]; if (!pr && !hoja) await this.rueda(D, (k) => this.toca('dado', k), 0, j);
          this.avisa(hoja ? `Sale el ${n}` : this.dice(j, `Sacas un ${n}`, `saca un ${n}`), { j }); if (tele && !pr && !J.jug[j].bot) { this.av.classList.add('tirada'); setTimeout(() => this.av.classList.remove('tirada'), 1500); } this.anota(hoja ? this.dice(j, `Pasas la página: sale el ${n}.`, `pasa la página: sale el ${n}.`) : this.dice(j, `Sacas un ${n}.`, `saca un ${n}.`), j); this.dicho = j === yo ? `Salió un ${n}.` : ''; if (n !== 7 && !S.some((x) => x.t === 'produce')) this.anota('Nadie recibe cartas.'); if (tele && !pr && !hoja) await espera(J.jug[j].bot ? 700 : 1250); else { if (this.enCubilete) this.cubilete(false); this.pintaMando(); await pausa(250); } break;
        }
        case 'produce': { const L = [s]; while (S[i + 1]?.t === 'produce') L.push(S[++i]); await this.reparte(L); break; }
        case 'poblado': case 'camino': case 'ciudad': if (s.mar || (s.t === 'ciudad' && S[i + 1]?.t === 'atarazana')) break; await this.posa(s, { pr, rap }, s.vuelve ? ['Vuelves a poner tu camino en otro sitio.', 'vuelve a poner su camino en otro sitio.'] : null); break;
        case 'compra': this.toca('carta'); E.mazo(J.mazo.length); this.vuela(naipe('dorso_desarrollo', '_m'), E.proyecta(E.bal[0], E.bal[1] - 0.3 * E.balS, 0.2), this.destino(j)); this.anota(s.de ? this.dice(j, `Consigues una carta: ${FICHA[s.c].n}.`, 'se lleva una carta de desarrollo.') : this.dice(j, `Compras una carta: ${FICHA[s.c].n}.`, 'compra una carta de desarrollo.'), j); if (j === yo) { this.pinta(); await this.ensena(s.c, s.de ? 'Has conseguido una carta' : 'Has comprado una carta', j); } else if (J.asalto && !J.mur) await this.ensena(s.c, `${J.jug[j].nombre} compra ${FICHA[s.c].n}`, j); else await pausa(500); break;
        case 'siete': this.toca('ladron'); this.anota('El 7 no da cartas' + (this.extras.map((m) => m.siete?.(this, J.turno)).find(Boolean) || (P0.pregunta('sinLadron') ? '. El ladrón no se mueve hasta el primer asalto de los lobos.' : ' y mueve al ladrón.'))); { const d = Object.keys(s.descartes); if (d.length) this.anota(`${lista(d.map((k) => this.nombre(+k)))}: demasiadas cartas, hay que devolver la mitad.`); } await pausa(500); break;
        case 'descarte': this.anota(this.dice(j, `Devuelves ${pila(s.m)}.`, `devuelve ${pila(s.m)}.`), j); s.m.forEach((n, r) => { if (n) this.vuela(dibujo(TODO[r]), this.destino(j, r), [innerWidth / 2, innerHeight * 0.4], r * 60); }); await pausa(500); break;
        case 'ladron': E.piezas(J, !pr); this.toca('ladron'); if (s.fuera) { this.anota('El ladrón se va de la isla.', j); await pausa(850); break; } this.anota(this.dice(j, `Llevas al ladrón a ${this.terreno(s.h)}.`, `lleva al ladrón a ${this.terreno(s.h)}.`), j); await pausa(850); break;
        case 'robo': this.vuela(j === yo || s.de === yo ? dibujo(TODO[s.r]) : naipe('dorso_recurso', '_m'), this.destino(s.de, s.r), this.destino(j, s.r)); this.toca('recurso', s.r); { const t = j === yo ? `Robas 1 de ${TODO[s.r]} a ${J.jug[s.de].nombre}.` : s.de === yo ? `${J.jug[j].nombre} te roba 1 de ${TODO[s.r]}.` : `${J.jug[j].nombre} roba una carta a ${J.jug[s.de].nombre}.`; this.anota(t, j); if (j === yo || s.de === yo) this.avisa(t, { j }); } await pausa(950); break;
        case 'carta': this.toca('carta'); this.anota(this.dice(j, `Juegas ${FICHA[s.c].n}.`, `juega ${FICHA[s.c].n}.`), j); this.pinta(); if (j !== yo) await this.ensena(s.c, this.dice(j, `Juegas ${FICHA[s.c].n}`, `juega ${FICHA[s.c].n}`), j); break;
        case 'granGuardia': case 'granRuta': { const c = s.t === 'granRuta' ? 'ruta' : 'gran_guardia'; if (s.j < 0) { this.anota(`Nadie tiene ya la ${FICHA[c].n}.`); break; } this.toca('premio'); const t = this.dice(s.j, `Consigues la ${FICHA[c].n}: 2 puntos`, `consigue la ${FICHA[c].n}: 2 puntos`); this.anota(t + '.', s.j); this.pinta(); await this.ensena(c, t, s.j); break; }
        case 'recibe': cola.push(`${s.n} de ${TODO[s.r]}`); this.vuela(dibujo(TODO[s.r]), s.h >= 0 ? E.proyecta(HEX[s.h].x, HEX[s.h].y, 0.3) : [innerWidth / 2, innerHeight * 0.4], this.destino(j, s.r), 120 * cola.length); this.toca('recurso', s.r); if (S[i + 1]?.t !== 'recibe') { this.anota(this.dice(j, `Tomas del banco ${lista(cola)}.`, `toma del banco ${lista(cola)}.`), j); await pausa(700); } break;
        case 'entrega': { const ve = !s.oculto || s.de === yo || j === yo, q = ve ? `${s.n} de ${TODO[s.r]}` : plural(s.n, 'carta'); this.vuela(ve ? dibujo(TODO[s.r]) : naipe('dorso_recurso', '_m'), this.destino(s.de, s.r), this.destino(j, s.r)); this.toca('recurso', s.r); this.anota(s.de === yo ? `Entregas ${q} a ${J.jug[j].nombre}.` : `${J.jug[s.de].nombre} ${j === yo ? 'te ' : ''}entrega ${q}${j === yo ? '' : ` a ${J.jug[j].nombre}`}.`, s.de); await pausa(500); break; }   // lo que pasa de mano a mano sin enseñarlo solo lo ven quienes lo tocan
        case 'banco': { const L = this.P.puertosDe(j, s.doy, s.tasa), en = L.length ? ' en el puerto' : ''; this.anota(this.dice(j, `Cambias${en} ${s.tasa * s.n} de ${TODO[s.doy]} por ${s.n} de ${TODO[s.pido]}.`, `cambia${en} ${s.tasa * s.n} de ${TODO[s.doy]} por ${s.n} de ${TODO[s.pido]}.`), j); if (!pr && (await this.travesia(s, L))) break; this.toca('trato'); this.vuela(dibujo(TODO[s.pido]), [innerWidth / 2, innerHeight * 0.35], this.destino(j, s.pido)); await pausa(400); break; }
        case 'trato': this.toca('trato'); s.doy.forEach((n, r) => { if (n) this.vuela(dibujo(cosa(s.doy, r)), this.destino(j, r), this.destino(s.con, r)); }); s.pido.forEach((n, r) => { if (n) this.vuela(dibujo(cosa(s.pido, r)), this.destino(s.con, r), this.destino(j, r), 150); }); if (s.doy[1] || s.pido[1]) this.toca('lana'); this.anota(j === yo ? `Das ${pila(s.doy)} a ${J.jug[s.con].nombre} por ${pila(s.pido)}.` : `${J.jug[j].nombre} da ${pila(s.doy)} ${s.con === yo ? 'y le das' : `a ${J.jug[s.con].nombre} por`} ${pila(s.pido)}.`, j); await pausa(850); break;
        case 'agotado': this.anota(`No queda ${TODO[s.r]} suficiente en el banco: no se reparte.`); break;
        case 'turno': if (j !== yo) this.avisa(`Turno de ${J.jug[j].nombre}`, { j }); break;
        default: { const m = this.extras.find((q) => q.narra?.[s.t]); if (m) await m.narra[s.t](this, s, { S, i, pr, rap, pausa, espera }); }
      }
    }
  }
  // Una pieza que sale de la isla de su dueño y se posa en el tablero
  async posa(s, { pr, rap }, dicho = null) { const E = this.E, seg = E.piezas(this.J, !pr, (p) => this.toca(p.t)), O = this.obras[s.t] || OBRA[s.t], v = dicho || O.v || [`Construyes ${O.uno}.`, `construye ${O.uno}.`]; if (!seg) this.toca(s.t); this.anota(this.dice(s.j, ...v), s.j); if (!pr) await espera(seg * 860 + (s.j === this.yo ? 40 : rap ? 60 : 140)); }
  // Un cambio en un puerto: el barco recoge lo que se entrega y trae lo que se recibe. Un toque en cualquier parte le da prisa
  async travesia(s, L) {
    if (this.mando) return false;
    const E = this.E, j = s.j, yo = j === this.yo, V = L.length && E.comercia(j, L, s.doy, s.pido, s.tasa * s.n, s.n, (yo ? 1 : 1.35) / E.prisa); if (!V) return false; const da = (q) => Promise.race([q, espera(7000)]), corre = () => V.apura(), quita = (r, n) => { const c = this.nap[r]; c.n.textContent = Math.max(0, +c.n.textContent - n); c.e.dataset.n = Math.min(+c.n.textContent, 4); };
    this.toca('campanita'); if (yo) { quita(s.doy, s.tasa * s.n); this.avisa(`Un barco lleva tu ${TODO[s.doy]}`, { j }); } const m = E.proyecta(...V.muelle), de = this.destino(j, s.doy); for (let i = 0; i < Math.min(6, s.tasa * s.n); i++) this.vuela(dibujo(TODO[s.doy]), de, m, i * 70, 34); const oye = setTimeout(() => addEventListener('pointerdown', corre), 250);
    try { await da(V.carga); this.toca('posa'); await da(V.zarpa); this.toca('barco'); await da(V.llega); this.toca('posa'); await da(V.deja); } finally { clearTimeout(oye); removeEventListener('pointerdown', corre); }
    const c = E.proyecta(...V.costa); for (let i = 0; i < Math.min(5, s.n); i++) this.vuela(dibujo(TODO[s.pido]), c, this.destino(j, s.pido), i * 80, 42); this.toca('recurso', Math.min(4, s.pido)); await espera(yo ? 620 : 300); return true;
  }
  async reparte(L) {
    const yo = this.yo, J = this.J, hs = [...new Set(L.map((s) => s.h))]; this.E.brilla(hs); const m = J.jug.map(() => J.banco.map(() => 0)); let k = 0;
    L.forEach((s) => { m[s.j][s.r] += s.n; const [x, y] = this.E.proyecta(HEX[s.h].x, HEX[s.h].y, 0.3); for (let i = 0; i < s.n; i++) this.vuela(dibujo(TODO[s.r]), [x, y], this.destino(s.j, s.r), 70 * k++, s.j === yo ? 46 : 34); }); const son = [...new Set(L.map((s) => s.r))]; son.forEach((r, i) => setTimeout(() => this.toca('recurso', r), this.pr ? 0 : 250 + i * 110)); if (m[yo]?.[1]) setTimeout(() => this.toca('lana'), 500);
    m.forEach((x, j) => { if (suma(x)) this.anota(this.dice(j, `Recibes ${pila(x)}.`, `recibe ${pila(x)}.`), j); }); if (yo >= 0 && suma(m[yo])) { this.avisa(`Recibes ${pila(m[yo])}`, { j: yo }); this.dicho += ` Recibes ${pila(m[yo])}.`; if (this.mando) this.pinta(); } if (!this.pr) await espera(this.app.aj.ritmo === 'rapido' ? 650 : 1050 + Math.min(500, k * 60));
  }

  // ---------- final ----------
  final() {
    const J = this.J, P = this.P, g = J.gana, yo = this.yo, red = this.red; if (g < 0) return; if (red) this.cubilete(false); this.toca(g === yo ? 'victoria' : 'derrota'); this.pinta(); this.avisa(g === yo ? 'Has ganado la partida' : `Gana ${J.jug[g].nombre}`, { j: g }); this.E.vuela({ zoom: 0.8, pitch: 0.6, yaw: 0.35 });
    const F = J.jug.slice(0, P.n).map((p, i) => ({ i, p, t: this.desglose(i) })).sort((a, b) => (b.i === g) - (a.i === g) || P.puntos(b.i) - P.puntos(a.i)), C = F[0].t.map((_, k) => k).filter((k) => k < 2 || F.some((f) => f.t[k][1])), por = this.extras.map((m) => m.porque?.(P, g)).find(Boolean);
    const d = this.hoja({ titulo: g === yo ? '¡Has ganado!' : `Gana ${J.jug[g].nombre}`, clase: 'final' }, por ? h('p', { text: por }) : null, h('p', { text: `${plural(J.ronda, 'turno')} jugados. ${J.tiradas.reduce((m, n, k) => (n > m[0] ? [n, k] : m), [0, 0])[1]} fue el número que más salió.` }), this.tabla([...C.map((k) => F[0].t[k][0]), 'Total'], F.map((f) => [f.p, [...C.map((k) => String(f.t[k][1] || 0)), h('strong', { text: P.puntos(f.i) })], f.i === g ? '.gana' : ''])), red && !red.tele ? h('p.nota', { text: 'En la pantalla común se puede empezar otra partida con la misma gente.' }) : null, h('footer.dos', {}, red && !red.tele ? null : h('button.ancho.si', { text: 'Otra partida', on: { click: () => { d.close(); if (red) this.app.otraSala(); else this.app.preparar(); } } }), h('button.ancho', { text: (this.mando ? 'Cerrar' : 'Ver la isla'), on: { click: () => d.close() } }), h('button.ancho', { text: red ? 'Salir' : 'Menú', on: { click: () => { d.close(); if (red) this.app.dejaSala(); else this.app.menu(); } } })));
  }
}
Object.assign(Mesa.prototype, MESA_RED, MESA_MANDO, { obrasBase: OBRA });
