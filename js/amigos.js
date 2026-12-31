// «Jugar con amigos»: la pantalla común abre una sala con su código QR; cada cual entra con su móvil, y la partida se juega entre todos (sala.js, mesa-red.js)
import { Sala, Mando } from './sala.js';
import { WEB, encerrada, enlace, limpiaCodigo } from './red.js';
import { dibujaQR } from './qr.js';
import { EQUIPOS } from './paletas.js';
import { VECINOS, FINO } from './mesa.js';
import { $, h, icono, trazo, lista, guarda, lee } from './util.js';

const HORAS = 3 * 3600e3, dir = (u) => u.replace(/^https?:\/\//, '').replace(/\?.*$/, '').replace(/\/$/, '');
export const AMIGOS = {
  // Un panel en el sitio de los botones del menú
  tabla(titulo, alSalir, ...x) {
    const m = $('#menu'); if (!m.querySelector('nav')) { this.menu(); } const sale = () => { this.son.toca('clic'); alSalir?.(); this.menu(); }, p = h('section.panel.amigos', { 'aria-label': titulo }, h('header', {}, h('button.redondo', { 'aria-label': 'Volver', on: { click: sale } }, trazo('atras')), h('h2', { text: titulo, tabindex: -1 })), ...x);
    m.querySelector('nav').replaceWith(p); m.classList.add('prepara'); m.querySelector('.cartel-sala')?.remove(); this.mide(); p.querySelector('h2').focus({ preventScroll: true }); return p;
  },
  amigos() {
    if (encerrada()) return this.hoja({ titulo: 'Jugar con amigos' }, h('p', { text: 'Para jugar entre varios aparatos hace falta conectarlos entre sí, y dentro de Claude esta página no puede hacerlo. En la web del juego, sí:' }), h('p', {}, h('a', { href: WEB, target: '_blank', rel: 'noopener', text: dir(WEB) })));
    const g = Sala.guardada(), as = lee('asiento'), vuelve = as && Date.now() - as.cuando < HORAS ? as.codigo : '', dedo = matchMedia('(pointer: coarse)').matches && Math.min(innerWidth, innerHeight) < 620, cod = h('input', { id: 'codigo', type: 'text', maxlength: 4, autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', placeholder: 'ABCD', value: vuelve }), entra = () => { const c = limpiaCodigo(cod.value); if (c.length === 4) this.unirse(c); else cod.focus(); };
    cod.addEventListener('keydown', (e) => { if (e.key === 'Enter') entra(); });
    const abrir = h('section.via', {}, h('h3', { text: 'Esta es la pantalla de todos' }), h('p.nota', { text: 'Una tele o un ordenador que vea todo el mundo. Aquí salen el tablero y las fichas de cada cual, y un código QR para entrar.' }), g ? h('button.ancho.si', { text: `Seguir la partida de la sala ${g.codigo}`, on: { click: () => this.abreSala(g) } }) : null, h('button.ancho' + (g || dedo ? '' : '.si'), { text: 'Abrir una sala', on: { click: () => this.abreSala() } })), unir = h('section.via', {}, h('h3', { text: 'Este es mi móvil' }), h('p.nota', { text: 'Apunta con la cámara al QR de la pantalla, o escribe aquí su código.' }), h('div.campo.codigo', {}, h('label', { for: 'codigo', text: 'Código' }), cod, h('button.ancho' + (dedo ? '.si' : ''), { text: vuelve ? 'Volver a entrar' : 'Entrar', on: { click: entra } })));
    this.tabla('Jugar con amigos', null, h('div.cuerpo', {}, ...(dedo ? [unir, abrir] : [abrir, unir]), h('p.nota', { text: 'De una a cuatro personas; los sitios que falten los puede ocupar un vecino automático. Funciona mejor con todos en la misma wifi.' })));
  },
  espera(titulo, texto, alSalir) { return this.tabla(titulo, alSalir, h('div.cuerpo', {}, h('p.pensando', { role: 'status', text: texto }))); },
  falla(e, otra) { const p = this.tabla('Jugar con amigos', null, h('div.cuerpo', {}, h('p.nota.error', { role: 'alert', text: e.message })), h('footer', {}, h('button.gordo.puede', { text: 'Volver a probar', on: { click: otra } }))); p.querySelector('.gordo').focus({ preventScroll: true }); },
  async despierto() { try { this.vela = await navigator.wakeLock?.request('screen'); } catch { /* sin permiso: la pantalla se apagará como siempre */ } if (!this.velaOye) { this.velaOye = true; document.addEventListener('visibilitychange', () => { if (!document.hidden && (this.salon || this.mando)) this.despierto(); }); } },
  duerme() { this.vela?.release?.().catch(() => {}); this.vela = null; },
  entera() { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen?.().catch(() => {}); },

  // ---------- la pantalla común ----------
  async abreSala(previa = null) {
    let ido = false; this.espera('Abriendo la sala', previa ? 'Recuperando la partida…' : 'Un momento…', () => { ido = true; }); const S = new Sala(() => this.cambiaSala()); try { if (previa) await this.E.paquetes(previa.J.con || []); await S.abre(previa); } catch (e) { console.warn(e.message); if (!ido) this.falla(e, () => this.abreSala(previa)); return; } if (ido) return S.cierra();
    this.salon = S; this.despierto(); S.cable.pregon = (de, t) => { const M = this.mesa; if (M.red !== S.cable) return; if (de < 0) return M.avisa(''); M.avisa(`${M.J.jug[de].nombre} da ${M.pila(t.doy)} por ${M.pila(t.pido)}`, { j: de, nota: 'Se contesta desde el móvil.' }); }; if (previa) this.viaja(() => this.mesa.enRed(S.P.J, S.cable, true)); else this.vestibulo();
  },
  cambiaSala() { const M = this.mesa; if (this.donde === 'mesa' && M.red?.tele) M.rotula(); else this.pintaSala?.(); },
  vestibulo() {
    const S = this.salon, a = this.aj, url = enlace(S.codigo); let bots = 0; const gente = () => S.dentro, colores = () => { const G = gente().map((s) => s.color); return [...G, ...Object.keys(EQUIPOS).filter((c) => !G.includes(c)).slice(0, bots)]; };
    const pone = (isla = false) => { if (isla) this.sala(null, true); const L = colores(); this.enMesa({ jug: (L.length > 1 ? L : Object.keys(EQUIPOS)).map((color, i) => ({ color, bot: i > 0 })) }); }, ajusta = () => { const era = a.rivales; a.rivales = Math.max(1, Math.min(3, gente().length + bots - 1)); if (gente().length + bots < 2) a.rivales = 2; if ((era === 1) !== (a.rivales === 1)) amp.aplica(); else pone(); };
    const amp = this.ampliar((isla) => { this.son.toca('clic'); pone(isla); }, () => {}), sitios = h('ul.sitios-sala', { 'aria-live': 'polite' }), vec = h('div'), ya = h('button.gordo.puede', { on: { click: () => empieza() } }), empieza = async () => {
      const G = gente(), n = G.length + bots; if (!G.length || n < 2) return; ya.disabled = true; this.salva(); try { await this.E.paquetes(this.extras.con); } catch { ya.disabled = false; return; } const libres = VECINOS.filter((v) => !G.some((s) => s.nombre === v)).sort(() => Math.random() - 0.5), B = colores().slice(G.length).map((color, i) => ({ nombre: libres[i], color, bot: true, fino: FINO[a.nivel] ?? 0.8 })), J = S.empieza({ tablero: a.tablero, semilla: this.semilla, ...this.extras }, B); this.semilla = this.sortea(); this.pintaSala = null; $('.cartel-sala')?.remove(); this.viaja(() => this.mesa.enRed(J, S.cable, true));
    };
    const p = this.tabla('Partida con amigos', () => { this.pintaSala = null; this.cierraSala(); }, h('div.cuerpo', {}, vec, amp, this.opciones('nivel', 'Cómo juegan los automáticos', [['suave', 'Tranquilos'], ['normal', 'Con oficio'], ['duro', 'A por todas']], a.nivel, (v) => { a.nivel = v; }), this.opciones('tablero', 'Isla', [['equilibrado', 'Equilibrada'], ['azar', 'Al azar']], a.tablero, (v) => { a.tablero = v; pone(true); }), h('button.chico.otra', { type: 'button', on: { click: () => { this.semilla = this.sortea(); pone(true); } } }, 'Cambiar de isla')), h('footer', {}, ya));
    const q = dibujaQR(url); q.setAttribute('aria-label', 'Código QR para entrar en la sala'); $('#menu').append(h('aside.cartel-sala', { 'aria-label': 'Entrar en la sala' }, h('p.guia', { text: 'Apunta con la cámara del móvil' }), h('div.qr', {}, q), h('p.o', {}, 'o entra en ', h('b', { text: dir(url) }), ' con el código'), h('p.letras', { 'aria-label': 'Código ' + [...S.codigo].join(' ') }, [...S.codigo].map((c) => h('span', { text: c }))), sitios));
    let antes = -1; this.pintaSala = () => {
      const G = gente(), caben = 4 - G.length; bots = Math.min(bots, caben); if (G.length > antes && antes >= 0) this.son.toca('premio'); sitios.replaceChildren(...Array.from({ length: 4 }, (_, i) => { const s = G[i], c = colores()[i]; return h('li' + (s ? '.dentro' : c ? '.auto' : ''), { 'data-equipo': c || '' }, c ? h('i.color', { estilo: { background: EQUIPOS[c].css } }) : null, h('span', { text: s ? s.nombre : c ? 'Automático' : 'Libre' })); }));
      vec.replaceChildren(this.opciones('bots', 'Vecinos automáticos', Array.from({ length: caben + 1 }, (_, i) => [i, ['Ninguno', 'Uno', 'Dos', 'Tres', 'Cuatro'][i]]).filter(([i]) => i < 4), bots, (v) => { bots = v; ajusta(); this.pintaSala(); })); const n = G.length + bots; ya.classList.toggle('puede', G.length > 0 && n > 1); ya.disabled = !G.length || n < 2; ya.textContent = !G.length ? 'Esperando a que entre alguien' : n < 2 ? 'Falta alguien más o un automático' : `Empezar: ${n} en la mesa`; if (antes !== G.length) { antes = G.length; ajusta(); } else pone();
    }; this.pintaSala(); this.mide(); return p;
  },
  ensenaQR() { const S = this.salon; if (!S) return; const u = enlace(S.codigo); this.hoja({ titulo: 'Sala ' + S.codigo, clase: 'con-qr' }, h('div.qr', {}, dibujaQR(u)), h('p', {}, 'O entra en ', h('b', { text: dir(u) }), ' con el código ', h('b', { text: S.codigo }), '.')); },
  otraSala() { const S = this.salon; if (!S) return; this.mesa.deja(); this.donde = 'menu'; S.vuelve(); this.menu(); this.vestibulo(); },
  cierraSala() { this.salon?.cierra(); this.salon = null; this.pintaSala = null; this.duerme(); },
  dejaSala() { this.mesa.deja(); this.donde = 'menu'; if (this.salon) this.cierraSala(); this.cierraMando(); this.menu(); },

  // ---------- el móvil de cada cual ----------
  cierraMando() { if (!this.mando) return; const m = this.mando; this.mando = null; m.cierra(); if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); this.duerme(); this.corta(false); },
  corta(si) { $('.corte')?.remove(); if (si) document.body.append(h('p.corte', { role: 'status', text: 'Se ha cortado la conexión. Volviendo a entrar…' })); },
  unirse(codigo) {
    if (encerrada()) return this.amigos(); const a = this.aj, nom = h('input', { id: 'nombre', type: 'text', maxlength: 14, autocomplete: 'off', placeholder: 'Tu nombre', value: a.nombre }), colores = h('div.colores', {}, Object.entries(EQUIPOS).map(([k, e]) => h('label', {}, h('input', { type: 'radio', name: 'color', value: k, prop: { checked: k === a.color }, on: { change: () => { a.color = k; this.son.toca('clic'); this.enMesa(this.sillas()); } } }), h('span', {}, icono('ciudad_' + k), e.n))));
    const pasa = () => { a.nombre = nom.value.trim().slice(0, 14); if (!a.nombre) { nom.focus(); return; } this.salva(); if (matchMedia('(pointer: coarse)').matches) this.mesa.tumba(); this.entraSala(codigo); }; nom.addEventListener('keydown', (e) => { if (e.key === 'Enter') pasa(); });
    this.tabla('Sala ' + codigo, null, h('div.cuerpo', {}, h('div.campo', {}, h('label', { for: 'nombre', text: 'Nombre' }), nom), h('fieldset.opciones', {}, h('legend', { text: 'Tu color' }), colores)), h('footer', {}, h('button.gordo.puede', { text: 'Entrar', on: { click: pasa } })));
  },
  async entraSala(codigo) {
    const a = this.aj; let ido = false; this.espera('Sala ' + codigo, 'Entrando…', () => { ido = true; this.cierraMando(); }); this.cierraMando(); const Q = new Mando({ sala: (m) => this.esperaTurno(m), estado: (m) => this.llegaPartida(m), no: (t) => this.mesa.brinda(t), trato: (m) => this.mesa.ofrecen?.(m), corte: (si) => this.corta(si), lleno: (por) => this.fueraSala('No se puede entrar', por), cierra: () => this.fueraSala('La sala se ha cerrado', 'La pantalla común ha cerrado la partida. Allí queda guardada por si queréis seguir otro día.') }); this.mando = Q;
    try { await Q.entra(codigo, { nombre: a.nombre, color: a.color }); this.despierto(); } catch (e) { console.warn(e.message); this.mando = null; if (!ido) this.falla(e, () => this.entraSala(codigo)); }
  },
  fueraSala(t, x) { if (this.donde === 'mesa' || this.donde === 'viaje') this.mesa.deja(); this.donde = 'menu'; this.cierraMando(); this.menu(); this.hoja({ titulo: t }, h('p', { text: x })); },
  // Dentro de la sala, hasta que en la pantalla común se empiece
  esperaTurno(m) {
    if (m.enJuego) return; if (this.donde === 'mesa') { document.querySelectorAll('dialog[open]').forEach((d) => d.close()); this.mesa.deja(); this.donde = 'menu'; this.menu(); } const yo = m.sillas[m.yo], a = this.aj, otros = m.sillas.filter((_, i) => i !== m.yo).map((s) => s.nombre); a.color = yo.color; this.salva();
    this.tabla('Sala ' + this.mando.codigo, () => this.cierraMando(), h('div.cuerpo', {}, h('p.dentro-sala', {}, h('i.color', { estilo: { background: EQUIPOS[yo.color].css } }), `Estás dentro, ${yo.nombre}.`), h('p', { role: 'status', text: `${otros.length ? `También ${otros.length > 1 ? 'están' : 'está'} ${lista(otros)}. ` : ''}La partida se empieza en la pantalla común.` }), h('fieldset.opciones', {}, h('legend', { text: 'Tu color' }), h('div.colores', {}, Object.entries(EQUIPOS).map(([k, e]) => h('label', {}, h('input', { type: 'radio', name: 'color', value: k, prop: { checked: k === yo.color, disabled: m.sillas.some((s, i) => i !== m.yo && s.color === k) }, on: { change: () => { this.son.toca('clic'); this.mando.quien.color = k; this.mando.di({ t: 'soy', nombre: a.nombre, color: k }); } } }), h('span', {}, icono('ciudad_' + k), e.n)))))));
    this.enMesa(this.sillas());
  },
  async llegaPartida(m) {
    const M = this.mesa, C = this.mando.cable; if (M.red === C) return; if (this.donde === 'viaje' || this.llegando) return; this.llegando = true; document.querySelectorAll('dialog[open]').forEach((d) => d.close()); try { await this.E.paquetes(m.J.con || []); } catch (e) { console.warn(e.message); return this.fueraSala('No se ha podido entrar', 'No se han podido descargar las piezas de esta partida. Comprueba la conexión y vuelve a probar.'); } finally { this.llegando = false; }
    if (!this.mando || this.mando.cable !== C) return; const e = C.cola.shift(); this.corta(false); if (!e?.J) return this.mando.di({ t: 'estado' }); if (this.donde === 'mesa') M.deja(); this.aMesa(() => M.enRed(e.J, C));
  },
};
