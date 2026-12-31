// Lo que la mesa añade cuando la partida es compartida: el ritmo lo marcan las jugadas que llegan (sala.js), la pantalla común enseña el mapa y a quien juega. Lo que se ve en cada móvil está en mesa-mando.js
import { Partida, suma, CRUCE, BORDE, HEX } from './motor.js';
import { MAPA } from './mapas.js';
import { Rueda } from './dados.js';
import { LETRAS } from './mesa-mando.js';
import { segura } from './ia.js';
import { EQUIPOS } from './paletas.js';
import { h, icono, trazo, lista, espera, naipe, guarda, lee } from './util.js';
import { huella } from './sala.js';

export const MESA_RED = {
  // cable: por donde llegan y se mandan las jugadas
  enRed(J, cable, viaje = false) { this.lec = null; this.red = cable; this.empieza(new Partida({ J: JSON.parse(JSON.stringify(J)) }), J.fase === 'inicio' && !J.paso && J.ultimo < 0, viaje); },
  async correRed(vivo) {
    const C = this.red; while (vivo()) {
      const m = C.cola.shift(), J = this.J; if (m) {
        C.pend = false; if (m.J) return this.empieza(new Partida({ J: JSON.parse(JSON.stringify(m.J)) }), false); this.alDia = C.cola.length > 3; const a = m.a;   // si se ha quedado atrás, se pone al día sin animaciones
        if (a.t === '_bot') { const p = J.jug[a.j]; p.bot = a.si; p.fino = 0.8; this.anota(a.si ? `Un vecino automático sigue por ${p.nombre}.` : `${p.nombre} vuelve a la partida.`, a.j); }
        else { let S; try { S = this.P.hacer(a); } catch (e) { console.warn(e.message); C.pend = true; C.pide(); continue; } if (huella(J) !== m.h) { console.warn('La mesa no coincide con la de la sala: se pide entera'); C.pend = true; C.pide(); continue; } if (a.t !== 'tirar') this.cubilete(false); if (C.tele) this.limpiaMira(); await this.narra(S); if (!vivo()) return; }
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
      return this.avisa(`${J.jug[o.de].nombre} te da ${this.pila(o.doy)} por ${this.pila(o.pido)}`, { j: o.de, nota: !puede ? 'No tienes lo que pide.' : this.mando ? '' : `Tienes ${this.pila(p.m)}.`, botones: puede ? [['Aceptar', di(true), 'si'], ['No, gracias', di(false)]] : [['No puedo', di(false)]] });
    }
    const n = lista(L.map((j) => J.jug[j].nombre)), que = { inicio: 'coloca su salida', ladron: 'mueve al ladrón', robar: 'elige a quién robar', caminos: 'coloca sus caminos' }[J.fase]; if (!L.length) return;
    this.avisa(J.fase === 'descartar' ? `${n} ${L.length > 1 ? 'devuelven' : 'devuelve'} la mitad de sus cartas` : q ? `${n} tiene que elegir` : que ? `${n} ${que}` : J.fase === 'tirar' && this.red.tele && !this.pagina ? `${n} lanza los dados desde su móvil` : `Turno de ${n}`, { j: L[0], nota: this.red.tele || J.fase === 'inicio' ? '' : this.siguen() });
  },
  ofrecen(m) { if (m.t === 'oferta') { this.oferta = m; this.toca('trato'); navigator.vibrate?.(40); } else if (this.oferta?.id === m.id) this.oferta = null; else return; this.red.despierta(); },

  // ---------- los dados ----------
  // En la pantalla común caen sobre el mapa, con el impulso que traían del móvil (this.tiro). En los móviles se espera a que se paren allí
  async ruedaRed(D, golpe) {
    const E = this.E, T = this.tiro || {}, quieto = E.calmado; this.tiro = null; if (this.pr) return E.fijaDados(D);
    if (!this.red.tele) { await espera(quieto ? 300 : 2100); golpe(1); return; }
    this.limpiaMira(); this.ruedan?.quita(0); const R = (this.ruedan = new Rueda(this.campo, D)); await R.cae({ f: T.f ?? 0.35 + Math.random() * 0.4, lado: T.lado ?? Math.random() * 1.2 - 0.6, quieto, golpe: () => golpe(1) }); E.fijaDados(D); setTimeout(() => { R.quita(); if (this.ruedan === R) this.ruedan = null; }, 2100);
  },

  // ---------- la pantalla común ----------
  montaTele() {
    this.pintada = ''; this.mirando = this.ruedan = this.tiro = null; this.campo = h('div.campo3', { 'aria-hidden': 'true' }); this.verTodo ??= !!lee('mesa-entera'); this.red.mirada = (j, o) => this.miran(j, o); this.red.tiro = (j, f, lado) => { if (this.P.quien().includes(j)) this.tiro = { f, lado }; }; this.red.vista = () => this.cambiaVista(); const J = this.J, reverso = (n) => h('img', { src: naipe(n, '_m'), alt: '', width: 20, height: 28 }), mk = this.marca = Object.assign({ des: ['dorso_desarrollo', 'cartas de desarrollo', (P, j) => P.J.jug[j].cartas.length], gua: ['guardia', 'guardias jugadas', (P, j) => P.J.jug[j].guardias], rut: ['', 'caminos seguidos', (P, j) => P.J.jug[j].largo] }, ...this.extras.map((m) => (typeof m.marcador === 'function' ? m.marcador(this) : m.marcador) || {}).reverse()), dib = (n) => (n.startsWith('dorso') ? reverso(n) : icono(n)), premio = (n, t) => h('img.premio', { src: naipe(n, '_m'), alt: t, width: 30, height: 42, hidden: true });
    this.vec = J.jug.map((p, i) => { const nt = p.neutro, v = { pts: h('strong', { text: '0' }), ruta: premio('ruta', 'Tiene la Gran Ruta'), guardia: premio('gran_guardia', 'Tiene la Gran Guardia'), hueco: h('div.hueco') }, d = (n, ic, t) => { v[n] = h('b', { text: '0' }); return h('span.dato', { title: t }, ic, v[n], h('span.oculto', { text: t })); }; v.e = h('button.vecino' + (nt ? '.neutro' : ''), { estilo: { '--equipo': EQUIPOS[p.color].css, '--sobre-equipo': EQUIPOS[p.color].tinta }, 'data-j': i, 'data-equipo': p.color, on: { click: () => this.recuento() } }, nt ? null : h('span.puntos', {}, v.pts, h('span.oculto', { text: 'puntos' })), h('span.nombre', { text: p.nombre }), nt ? h('span.datos', { text: 'No juega: ocupa sitio' }) : h('span.datos', {}, d('car', reverso('dorso_recurso'), 'cartas de recurso'), d('des', dib(mk.des[0]), mk.des[1]), d('gua', dib(mk.gua[0]), mk.gua[1]), d('rut', icono(mk.rut[0] || 'camino_' + p.color), mk.rut[1])), h('span.premios', {}, v.ruta, v.guardia)); return v; });
    this.obras = Object.assign({}, ...this.extras.map((m) => m.obras || {}), this.obrasBase); this.extras.forEach((m) => m.retoca?.(this.obras, this)); this.obrasQuita(); this.placas = {}; this.nap = []; this.rivales = J.jug.map((_, i) => i); this.dev = h('div'); this.mano = h('div'); this.oficios = h('div', { hidden: true });
    this.av = h('div.aviso', { role: 'status', 'aria-live': 'polite' }); this.reg = h('ol.registro', { 'aria-label': 'Lo que ha pasado' }); this.sitios = h('div'); this.aire = h('div.aire', { 'aria-hidden': 'true' }); const b = (n, t, f) => h('button.redondo', { 'aria-label': t, title: t, on: { click: f } }, trazo(n)); this.bVista = h('button.chico', { on: { click: () => this.cambiaVista() } }); this.utiles = h('div.utiles', {}, this.bVista, b('entera', 'Pantalla completa', () => this.app.entera()), b('centrar', 'Centrar la isla', () => this.app.centra()), b('menu', 'Pausa y sala', () => this.pausa())); this.cartel = h('div.cartel');
    const R = { 2: [[0], [1]], 3: [[0], [1, 2]], 4: [[0, 3], [1, 2]] }[J.jug.length] || [[0, 3], [1, 2]], lado = (cl) => h('div.lado.' + cl); this.rinc = J.jug.map((_, j) => h('div.rincon', {}, this.vec[j].e, this.vec[j].hueco)); this.lados = R; this.izq = lado('izq'); this.der = lado('der');   // en el sentido del turno, alrededor de la mesa
    for (const k of ['rivales', 'placas', 'naipes', 'oficios', 'leccion']) delete this.raiz.dataset[k]; this.raiz.toggleAttribute('data-tele', true); this.raiz.replaceChildren(this.izq, this.der, this.campo, this.av, this.utiles, this.cartel, this.aire); this.reparteTele(); this.rotula();
  },
  // Dos vistas: la de quien juega (el mapa grande, su isla al lado y los demás en pequeño) o la mesa entera
  entera() { return this.verTodo || this.J.fase === 'fin'; },
  reparteTele() {
    const J = this.J, t = J.turno, todo = this.entera(), K = todo ? 'todo' : 't' + t; if (K === this.pintada) return; this.pintada = K; this.raiz.dataset.ver = todo ? 'todo' : 'turno'; this.bVista.textContent = this.verTodo ? 'Seguir a quien juega' : 'Ver toda la mesa'; const pon = (e, L) => e.replaceChildren(...L.map((j) => this.rinc[j]));
    if (todo) { pon(this.izq, this.lados[0]); pon(this.der, this.lados[1]); } else { const n = J.jug.length; pon(this.izq, [t]); pon(this.der, Array.from({ length: n - 1 }, (_, i) => (t + 1 + i) % n)); } this.rivales = todo ? J.jug.map((_, i) => i) : [t]; this.medida = '';
  },
  cambiaVista() { this.verTodo = !this.verTodo; guarda('mesa-entera', this.verTodo); this.toca('clic'); this.limpiaMira(); this.reparteTele(); this.pinta(); this.mide(); this.app.centra(); },

  // Lo que alguien está eligiendo en su móvil: se marca en el mapa, con letras, y la cámara se acerca
  miran(j, o) {
    const J = this.J, E = this.E; if (!o) { if (this.mirando?.j === j) this.limpiaMira(); return; } if (this.red.cola.length || !this.P.quien().includes(j)) return;
    const n = { cruce: CRUCE.length, borde: BORDE.length, losa: HEX.length, bodega: 1e7 }[o.tipo], vale = (x) => Number.isInteger(x) && x >= 0 && x < n, ids = (Array.isArray(o.ids) ? o.ids : []).filter(vale).slice(0, 200), pieza = /^[a-z_0-9]{1,20}$/.test(o.pieza || '') ? o.pieza : undefined, id = ids.includes(o.id) ? o.id : -1; if (!n || !ids.length) return this.limpiaMira(); const K = [j, o.tipo, pieza, ids].join(), M = this.mirando;
    try { if (M?.K !== K) { this.limpiaMira(true); E.marcas(o.tipo, ids, J.jug[j].color, { pieza, de: Number.isInteger(o.de) ? o.de : -1 }); this.mirando = { K, j, tipo: o.tipo, ids, L: ids.length > LETRAS.length ? [h('b.letra.si', { text: '' })] : ids.map((_, i) => h('b.letra', { text: LETRAS[i] })) }; this.campo.append(...this.mirando.L); this.sigueMira(this.mirando); } } catch (e) { console.warn(e.message); return this.limpiaMira(); }
    const Q = this.mirando; Q.id = id; E.elige(id); Q.L.forEach((e, i) => e.classList.toggle('si', Q.L.length === 1 && ids.length > 1 ? true : ids[i] === id)); if (id < 0) return; const [x, y] = E.punto(o.tipo, id); E.vuela({ x: x * 0.62, y: y * 0.62, zoom: this.entera() ? 0.55 : 0.66, yaw: 0, pitch: 0.93 });
  },
  sigueMira(Q) {
    const E = this.E, f = MAPA.f, solo = Q.ids.length > LETRAS.length, paso = () => { if (this.mirando !== Q) return; const R = this.campo.getBoundingClientRect(); Q.L.forEach((e, i) => { const id = solo ? Q.id : Q.ids[i]; e.hidden = !(id >= 0); if (e.hidden) return; const [x, y, z] = E.punto(Q.tipo, id), [a, b] = E.proyecta(x + (Q.tipo === 'losa' ? -0.5 * f : 0), y + (Q.tipo === 'losa' ? 0.42 * f : 0), z + (Q.tipo === 'losa' ? 0.1 : 0)); e.style.transform = `translate(${(a - R.left).toFixed(1)}px,${(b - R.top).toFixed(1)}px)`; }); requestAnimationFrame(paso); }; requestAnimationFrame(paso);
  },
  limpiaMira(sigue = false) { const Q = this.mirando; if (!Q) return; this.mirando = null; Q.L.forEach((e) => e.remove()); this.E.marcas(Q.tipo, [], this.J.jug[Q.j].color); if (!sigue) this.app.centra(); },
  // En una esquina, el código para volver a entrar; y si falta alguien, qué hacer
  rotula() {
    const S = this.red?.sala; if (!S || !this.cartel) return; const F = S.sillas.filter((s) => !s.con && !this.J.jug[s.j]?.bot && this.J.fase !== 'fin'); this.cartel.replaceChildren(h('p.codigo', {}, 'Sala ', h('b', { text: S.codigo })), ...F.map((s) => h('div.falta-alguien', {}, h('p', {}, h('i.color', { estilo: { background: EQUIPOS[s.color].css } }), `${s.nombre} se ha desconectado. Con el mismo código vuelve a su sitio.`), h('button.chico', { text: 'Que siga un automático', on: { click: () => S.turna(s.j, true) } })))); this.cartel.classList.toggle('falta', F.length > 0);
  },
  pintaTele() { this.reparteTele(); const P = this.P, J = this.J, E = this.E, toca = J.fase === 'fin' ? -1 : J.turno, at = this.extras.find((m) => m.atril); J.jug.forEach((p, i) => { const v = this.vec[i]; v.ruta.hidden = J.ruta !== i; if (p.neutro) return; const pt = J.fase === 'fin' ? P.puntos(i) : P.puntosVisibles(i), n = suma(p.m); if (+v.pts.textContent !== pt) { v.pts.textContent = pt; this.late(v.pts); } v.gua.textContent = this.marca.gua[2](P, i); v.rut.textContent = this.marca.rut[2](P, i); v.e.classList.toggle('turno', toca === i); v.guardia.hidden = J.guardia !== i; v.car.textContent = n; v.des.textContent = this.marca.des[2](P, i); v.e.classList.toggle('cargado', n > P.limiteMano(i)); E.cartasDe(i, n, at ? at.atril(p) : p.cartas.length); }); E.turno(toca); const mz = this.extras.find((m) => m.mazos); if (mz) E.mazos(mz.mazos(J)); else E.mazo(J.mazo.length); this.rotula(); if (!this.medida) this.mide(); },
  mideTele(ya) {
    const E = this.E, W = this.raiz.clientWidth, H = this.raiz.clientHeight, r = (e) => { const q = e.getBoundingClientRect(); return [q.left, q.top, q.width, q.height]; }, R = this.rivales.map((j) => [j, r(this.vec[j].hueco)]), ancha = W / H > 1.1, izq = R.filter(([, q]) => q[0] + q[2] / 2 < W / 2), der = R.filter(([, q]) => q[0] + q[2] / 2 >= W / 2), x0 = ancha ? Math.max(0, ...izq.map(([, q]) => q[0] + q[2])) + 6 : 4, x1 = ancha ? Math.min(W, ...der.map(([, q]) => q[0])) - 6 : W - 4, y0 = ancha ? H * 0.085 : Math.max(...R.map(([, q]) => q[1] + q[3])) + 70, solo = !this.entera(), u = Math.min(W / 100, H * 0.0178), Z = solo ? (ancha ? [x0, u, Math.max(120, W - x0 - u), Math.max(120, H - 7.5 * u)] : [4, y0, W - 8, Math.max(120, H - y0 - 12 * u)]) : [x0, y0, Math.max(120, x1 - x0), Math.max(120, H - y0 - 10)]; E.sinBalsa = solo; Object.assign(this.campo.style, { left: Z[0] + 'px', top: Z[1] + 'px', width: Z[2] + 'px', height: Z[3] + 'px' });
    const K = JSON.stringify([W, H, Z, R].flat(4)); if (!ya && K === this.medida && E.islas) return; this.medida = K; E.conIslas = true; E.tele = true; E.encuadra(Z, ya || E.calmado); E.coloca(R.map(([j, rect]) => ({ j, rect }))); if (!E.islas) this.medida = '';
  },
  pausaRed() {
    const t = this.red.tele, cod = t ? this.red.sala.codigo : this.app.mando?.codigo, b = (x, f, cl = '') => h('button.ancho' + cl, { text: x, on: { click: () => { d.close(); f?.(); } } }), d = this.hoja({ titulo: 'Pausa' }, h('div.lista-botones', {}, b('Seguir jugando', null, '.si'), this.extras.length ? b('Reglas de esta partida', () => this.reglas()) : null, b('Ajustes y efectos', () => this.app.ajustes()), b('Cartas en relieve', () => this.app.galeria()), b('Cómo se juega', () => this.app.guia()), t ? b(this.verTodo ? 'Seguir a quien juega' : 'Ver toda la mesa', () => this.cambiaVista()) : b('Cambiar la vista de la pantalla', () => this.red.vista()), t ? b('Enseñar el código QR', () => this.app.ensenaQR()) : null, b(t ? 'Cerrar la sala y salir' : 'Salir de la sala', () => this.app.dejaSala())), h('p.nota', { text: t ? `Sala ${cod}. La partida se guarda en este aparato: al volver a «Jugar con amigos» se puede seguir.` : `Sala ${cod}. Si sales, puedes volver a tu sitio con el mismo código.` }));
  },
};
