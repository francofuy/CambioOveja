// Lo que la mesa añade cuando la partida es compartida: el ritmo lo marcan las jugadas que llegan (sala.js), la pantalla común enseña a todos y no juega, y el móvil saca los dados a primer plano
import { Partida, suma } from './motor.js';
import { segura } from './ia.js';
import { EQUIPOS } from './paletas.js';
import { h, icono, trazo, lista, espera, naipe } from './util.js';
import { huella } from './sala.js';

export const MESA_RED = {
  // cable: por donde llegan y se mandan las jugadas
  enRed(J, cable, viaje = false) { this.lec = null; this.red = cable; this.empieza(new Partida({ J: JSON.parse(JSON.stringify(J)) }), J.fase === 'inicio' && !J.paso && J.ultimo < 0, viaje); },
  async correRed(vivo) {
    const C = this.red; while (vivo()) {
      const m = C.cola.shift(), J = this.J; if (m) {
        C.pend = false; if (m.J) return this.empieza(new Partida({ J: JSON.parse(JSON.stringify(m.J)) }), false); this.alDia = C.cola.length > 3; const a = m.a;   // si se ha quedado atrás, se pone al día sin animaciones
        if (a.t === '_bot') { const p = J.jug[a.j]; p.bot = a.si; p.fino = 0.8; this.anota(a.si ? `Un vecino automático sigue por ${p.nombre}.` : `${p.nombre} vuelve a la partida.`, a.j); }
        else { let S; try { S = this.P.hacer(a); } catch (e) { console.warn(e.message); C.pend = true; C.pide(); continue; } if (huella(J) !== m.h) { console.warn('La mesa no coincide con la de la sala: se pide entera'); C.pend = true; C.pide(); continue; } if (a.t !== 'tirar') this.cubilete(false); await this.narra(S); if (!vivo()) return; }
        this.pinta(); continue;
      }
      this.alDia = false; if (J.fase === 'fin') { if (!this.visto) { this.visto = true; await espera(this.pr ? 0 : 900); if (!vivo()) return; this.final(); } await C.llega(); continue; }
      const L = this.P.quien(); let a = null; if (C.tele) { const j = L.find((k) => J.jug[k].bot); if (j !== undefined) { a = await this.piensa(j); if (!vivo()) return; if (!a) continue; if (!C.cola.length && C.manda(a)) C.manda(segura(this.P, j)); continue; } }
      else if (!C.pend && L.includes(this.yo)) {
        this.oferta = null; a = await Promise.race([this.humano(this.yo), C.corte()]); if (!vivo()) return; if (!a) { if (C.cola.length) { this.suelta0(); this.cubilete(false); } continue; }
        C.pend = true; if (a.t === 'tirar' && !this.pagina) this.suelta1(); else this.cubilete(false); C.manda(a); this.pinta(); if (a.t !== 'tirar') this.avisa('');
      }
      if (!C.cola.length) { if (!C.pend) this.aguarda(L); await C.llega(); }
    }
  },
  // Mientras juegan otros: a quién se espera, o la oferta que me hacen
  aguarda(L) {
    const J = this.J, o = this.oferta, q = J.espera?.[0]?.que; if (o) {
      const p = this.J.jug[this.yo], puede = o.pido.every((n, r) => n <= (r < p.m.length ? p.m[r] : p.plata || 0)), di = (ok) => () => { this.oferta = null; this.red.contesta(o.id, ok); this.toca(ok ? 'trato' : 'clic'); this.avisa(ok ? `Has aceptado. ${J.jug[o.de].nombre} decide` : `Turno de ${J.jug[o.de].nombre}`, { j: o.de }); };
      return this.avisa(`${J.jug[o.de].nombre} te da ${this.pila(o.doy)} por ${this.pila(o.pido)}`, { j: o.de, nota: puede ? `Tienes ${this.pila(p.m)}.` : 'No tienes lo que pide.', botones: puede ? [['Aceptar', di(true), 'si'], ['No, gracias', di(false)]] : [['No puedo', di(false)]] });
    }
    const n = lista(L.map((j) => J.jug[j].nombre)), que = { inicio: 'coloca su salida', ladron: 'mueve al ladrón', robar: 'elige a quién robar', caminos: 'coloca sus caminos' }[J.fase]; if (!L.length) return;
    this.avisa(J.fase === 'descartar' ? `${n} ${L.length > 1 ? 'devuelven' : 'devuelve'} la mitad de sus cartas` : q ? `${n} tiene que elegir` : que ? `${n} ${que}` : J.fase === 'tirar' && this.red.tele && !this.pagina ? `${n} tira los dados desde su móvil` : `Turno de ${n}`, { j: L[0] });
  },
  ofrecen(m) { if (m.t === 'oferta') { this.oferta = m; this.toca('trato'); navigator.vibrate?.(40); } else if (this.oferta?.id === m.id) this.oferta = null; else return; this.red.despierta(); },

  // ---------- los dados en el móvil ----------
  // La cámara baja a la bandeja y los dados se quedan flotando, grandes, hasta que se pulsan, se lanzan con el dedo o se agita el móvil
  cubilete(si) {
    if (si === !!this.enCubilete || (si && (this.pagina || this.pr || this.red?.tele))) return; this.enCubilete = si; const E = this.E;
    if (!si) { this.lanza = null; removeEventListener('devicemotion', this.sacude); E.guardaDados(); this.app.centra(); return; }
    E.cogeDados(); let n = 0, antes = 0; this.sacude = (e) => { const a = e.accelerationIncludingGravity; if (!a || !this.manda) return; const f = Math.abs(Math.hypot(a.x, a.y, a.z) - 9.8), t = Date.now(); if (f > 5) E.agita(Math.min(1, f / 18)); if (f > 11 && t - antes > 90) { n = t - antes < 700 ? n + 1 : 1; antes = t; if (n > 2 && !this.sel) this.toque('dados'); } }; addEventListener('devicemotion', this.sacude);
  },
  suelta1() { if (!this.enCubilete) return; navigator.vibrate?.([12, 40, 22]); this.toca('coge'); this.lanza = this.E.lanzaDados(); this.avisa('¡Allá van! Mira la pantalla común', { j: this.yo }); },
  // Los dados ruedan en la pantalla común; cuando allí se paran, aquí vuelven con lo que ha salido
  async recoge(D) { await this.lanza; await espera(1500); this.toca('dado', 1); await this.E.traeDados(D); },
  // La pantalla común se acerca al sitio donde van a caer
  async acerca() { const E = this.E, [x, y] = E.bal, s = E.balS; E.vuela({ x, y: y + 0.24 * s, zoom: 0.15, pitch: 1.02, yaw: 0 }); this.toca('coge'); await espera(E.calmado ? 0 : 620); },

  // ---------- la pantalla común ----------
  montaTele() {
    const J = this.J, reverso = (n) => h('img', { src: naipe(n, '_m'), alt: '', width: 20, height: 28 }), mk = this.marca = Object.assign({ des: ['dorso_desarrollo', 'cartas de desarrollo', (P, j) => P.J.jug[j].cartas.length], gua: ['guardia', 'guardias jugadas', (P, j) => P.J.jug[j].guardias], rut: ['', 'caminos seguidos', (P, j) => P.J.jug[j].largo] }, ...this.extras.map((m) => (typeof m.marcador === 'function' ? m.marcador(this) : m.marcador) || {}).reverse()), dib = (n) => (n.startsWith('dorso') ? reverso(n) : icono(n)), premio = (n, t) => h('img.premio', { src: naipe(n, '_m'), alt: t, width: 30, height: 42, hidden: true });
    this.vec = J.jug.map((p, i) => { const nt = p.neutro, v = { pts: h('strong', { text: '0' }), ruta: premio('ruta', 'Tiene la Gran Ruta'), guardia: premio('gran_guardia', 'Tiene la Gran Guardia'), hueco: h('div.hueco') }, d = (n, ic, t) => { v[n] = h('b', { text: '0' }); return h('span.dato', { title: t }, ic, v[n], h('span.oculto', { text: t })); }; v.e = h('button.vecino' + (nt ? '.neutro' : ''), { estilo: { '--equipo': EQUIPOS[p.color].css, '--sobre-equipo': EQUIPOS[p.color].tinta }, 'data-j': i, 'data-equipo': p.color, on: { click: () => this.recuento() } }, nt ? null : h('span.puntos', {}, v.pts, h('span.oculto', { text: 'puntos' })), h('span.nombre', { text: p.nombre }), nt ? h('span.datos', { text: 'No juega: ocupa sitio' }) : h('span.datos', {}, d('car', reverso('dorso_recurso'), 'cartas de recurso'), d('des', dib(mk.des[0]), mk.des[1]), d('gua', dib(mk.gua[0]), mk.gua[1]), d('rut', icono(mk.rut[0] || 'camino_' + p.color), mk.rut[1])), h('span.premios', {}, v.ruta, v.guardia)); return v; });
    this.obras = Object.assign({}, ...this.extras.map((m) => m.obras || {}), this.obrasBase); this.extras.forEach((m) => m.retoca?.(this.obras, this)); this.obrasQuita(); this.placas = {}; this.nap = []; this.rivales = J.jug.map((_, i) => i); this.dev = h('div'); this.mano = h('div'); this.oficios = h('div', { hidden: true });
    this.av = h('div.aviso', { role: 'status', 'aria-live': 'polite' }); this.reg = h('ol.registro', { 'aria-label': 'Lo que ha pasado' }); this.sitios = h('div'); this.aire = h('div.aire', { 'aria-hidden': 'true' }); const b = (n, t, f) => h('button.redondo', { 'aria-label': t, title: t, on: { click: f } }, trazo(n)); this.utiles = h('div.utiles', {}, b('entera', 'Pantalla completa', () => this.app.entera()), b('centrar', 'Centrar la isla', () => this.app.centra()), b('menu', 'Pausa y sala', () => this.pausa())); this.cartel = h('div.cartel');
    const R = { 2: [[0], [1]], 3: [[0], [1, 2]], 4: [[0, 3], [1, 2]] }[J.jug.length] || [[0, 3], [1, 2]], lado = (L, cl) => h('div.lado.' + cl, {}, L.map((j) => h('div.rincon', {}, this.vec[j].e, this.vec[j].hueco)));   // en el sentido del turno, alrededor de la mesa
    for (const k of ['rivales', 'placas', 'naipes', 'oficios', 'leccion']) delete this.raiz.dataset[k]; this.raiz.toggleAttribute('data-tele', true); this.raiz.replaceChildren(lado(R[0], 'izq'), lado(R[1], 'der'), this.av, this.utiles, this.cartel, this.aire); this.rotula();
  },
  // En una esquina, el código para volver a entrar; y si falta alguien, qué hacer
  rotula() {
    const S = this.red?.sala; if (!S || !this.cartel) return; const F = S.sillas.filter((s) => !s.con && !this.J.jug[s.j]?.bot && this.J.fase !== 'fin'); this.cartel.replaceChildren(h('p.codigo', {}, 'Sala ', h('b', { text: S.codigo })), ...F.map((s) => h('div.falta-alguien', {}, h('p', {}, h('i.color', { estilo: { background: EQUIPOS[s.color].css } }), `${s.nombre} se ha desconectado. Con el mismo código vuelve a su sitio.`), h('button.chico', { text: 'Que siga un automático', on: { click: () => S.turna(s.j, true) } })))); this.cartel.classList.toggle('falta', F.length > 0);
  },
  pintaTele() { const P = this.P, J = this.J, E = this.E, toca = J.fase === 'fin' ? -1 : J.turno, at = this.extras.find((m) => m.atril); J.jug.forEach((p, i) => { const v = this.vec[i]; v.ruta.hidden = J.ruta !== i; if (p.neutro) return; const pt = J.fase === 'fin' ? P.puntos(i) : P.puntosVisibles(i), n = suma(p.m); if (+v.pts.textContent !== pt) { v.pts.textContent = pt; this.late(v.pts); } v.gua.textContent = this.marca.gua[2](P, i); v.rut.textContent = this.marca.rut[2](P, i); v.e.classList.toggle('turno', toca === i); v.guardia.hidden = J.guardia !== i; v.car.textContent = n; v.des.textContent = this.marca.des[2](P, i); v.e.classList.toggle('cargado', n > P.limiteMano(i)); E.cartasDe(i, n, at ? at.atril(p) : p.cartas.length); }); E.turno(toca); const mz = this.extras.find((m) => m.mazos); if (mz) E.mazos(mz.mazos(J)); else E.mazo(J.mazo.length); this.rotula(); },
  mideTele(ya) {
    const E = this.E, W = this.raiz.clientWidth, H = this.raiz.clientHeight, r = (e) => { const q = e.getBoundingClientRect(); return [q.left, q.top, q.width, q.height]; }, R = this.rivales.map((j) => [j, r(this.vec[j].hueco)]), ancha = W / H > 1.1, izq = R.filter(([, q]) => q[0] + q[2] / 2 < W / 2), der = R.filter(([, q]) => q[0] + q[2] / 2 >= W / 2), x0 = ancha ? Math.max(0, ...izq.map(([, q]) => q[0] + q[2])) + 6 : 4, x1 = ancha ? Math.min(W, ...der.map(([, q]) => q[0])) - 6 : W - 4, y0 = ancha ? H * 0.085 : Math.max(...R.map(([, q]) => q[1] + q[3])) + 70, Z = [x0, y0, Math.max(120, x1 - x0), Math.max(120, H - y0 - 10)];
    const K = JSON.stringify([W, H, Z, R].flat(4)); if (!ya && K === this.medida && E.islas) return; this.medida = K; E.conIslas = true; E.tele = true; E.encuadra(Z, ya || E.calmado); E.coloca(R.map(([j, rect]) => ({ j, rect }))); if (!E.islas) this.medida = '';
  },
  pausaRed() {
    const t = this.red.tele, cod = t ? this.red.sala.codigo : this.app.mando?.codigo, b = (x, f, cl = '') => h('button.ancho' + cl, { text: x, on: { click: () => { d.close(); f?.(); } } }), d = this.hoja({ titulo: 'Pausa' }, h('div.lista-botones', {}, b('Seguir jugando', null, '.si'), this.extras.length ? b('Reglas de esta partida', () => this.reglas()) : null, b('Ajustes y efectos', () => this.app.ajustes()), b('Cartas en relieve', () => this.app.galeria()), b('Cómo se juega', () => this.app.guia()), t ? b('Enseñar el código QR', () => this.app.ensenaQR()) : null, b(t ? 'Cerrar la sala y salir' : 'Salir de la sala', () => this.app.dejaSala())), h('p.nota', { text: t ? `Sala ${cod}. La partida se guarda en este aparato: al volver a «Jugar con amigos» se puede seguir.` : `Sala ${cod}. Si sales, puedes volver a tu sitio con el mismo código.` }));
  },
};
