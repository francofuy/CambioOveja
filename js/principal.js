// Arranque, menú, preparación de la partida, galería de cartas, guía y ajustes
import { Escena } from './escena.js';
import { Partida } from './motor.js';
import { decidir } from './ia.js';
import { NOMBRE, PALETAS, ORDEN, EQUIPOS, vistePaleta } from './paletas.js';
import { EFECTOS } from './sombreadores.js';
import { Mesa } from './mesa.js';
import { Sonido } from './sonido.js';
import { FICHA, GRUPOS, dorso } from './cartas.js';
import { $, h, icono, trazo, espera, guarda, lee, naipe } from './util.js';
import { AMPLIACIONES, HAY, mapaDe, metaDe } from './ampliaciones.js';
import { ESCENARIOS, VARIANTES, ajusta, aviso, cabeMapa, escenario, sinRumbo } from './combinaciones.js';
import { ENCARGOS, encargosDe } from './rumbo.js';
import { LECCIONES, ejemploDe } from './lecciones.js';
import { AMIGOS } from './amigos.js';
import { limpiaCodigo } from './red.js';

const BASE = { paleta: 'brasa', calidad: 'auto', sonido: true, ritmo: 'normal', ofertas: true, dia: true, vida: true, nivel: 'normal', rivales: 3, color: 'rojo', nombre: '', tablero: 'equilibrado', con: [], esc: {}, fx: Array(12).fill(1) };
const hexRGB = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255);

class App {
  constructor() {
    const q = new URLSearchParams(location.search); this.prueba = q.has('prueba'); this.pruebaDia = q.has('dia'); this.aj = { ...BASE, ...(lee('ajustes') || {}) }; if (!PALETAS[this.aj.paleta]) this.aj.paleta = 'brasa'; if (!Array.isArray(this.aj.fx) || this.aj.fx.length !== 12) this.aj.fx = Array(12).fill(1); this.aj.con = (Array.isArray(this.aj.con) ? this.aj.con : []).filter((k) => HAY.includes(k)); this.aj.esc = { ...this.aj.esc }; if (q.has('paleta') && PALETAS[q.get('paleta')]) this.aj.paleta = q.get('paleta');
    this.semilla = this.prueba ? 11 : this.sortea(); this.canvas = $('#isla'); this.son = new Sonido(this.aj.sonido); this.donde = 'carga'; this.viste(this.aj.paleta);
    for (const t of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']) addEventListener(t, () => this.son.arranca(), true);   // en el móvil solo vale al levantar el dedo; y si algo lo interrumpe, vuelve con el siguiente toque
    document.addEventListener('visibilitychange', () => { this.son.calla(document.hidden); this.antes = null; });
  }
  salva() { guarda('ajustes', this.aj); }
  sortea() { return Math.floor(Math.random() * 2 ** 31); }
  viste(id) { vistePaleta(id); const l = ['mediodia', 'bruma', 'caramelo'].includes(id); document.documentElement.style.colorScheme = l ? 'light' : 'dark'; if (this.E) this.E.veloC = hexRGB(PALETAS[id].ui.fondo); }
  // Un ejemplo no es una partida: si había una a medias, es esa la que se conserva
  estado() { const M = this.mesa, otra = !!M?.lec || !!M?.ajena || !!M?.red; return { donde: M?.lec || M?.red ? 'menu' : this.donde, partida: otra ? this.previa || null : M?.fin === false ? M.J : null }; }

  // Lo que se elige en «Ampliaciones», tal como lo quiere el motor
  get extras() { const a = this.aj, q = ajusta(HAY.filter((k) => (k === 'dos' ? a.rivales === 1 : a.con.includes(k))), a.esc), esc = Object.fromEntries(q.con.filter((k) => AMPLIACIONES[k].mapas).map((k) => [k, mapaDe(k, q.esc)])); if (q.con.includes('rumbo')) esc.rumbo = encargosDe(q.esc).join('+'); return { con: q.con, esc }; }
  async arranca(antes) {
    const barra = $('#carga .barra'), i = $('i', barra), texto = $('#carga-texto'), avisa = (p) => { i.style.transform = `scaleX(${p})`; barra.setAttribute('aria-valuenow', Math.round(p * 100)); }; avisa(0.02);
    const D = []; let previo = 0, mide = true; const cuenta = (t) => { if (previo) D.push(t - previo); previo = t; if (mide) requestAnimationFrame(cuenta); }; requestAnimationFrame(cuenta);   // ritmo propio de la pantalla, antes de dibujar
    const guardada = antes?.partida || lee('partida'); this.previa = this.valida(guardada) ? guardada : null;
    try {
      await this.escena(avisa);
    } catch (e) {
      console.error(e); barra.hidden = true; const sin = String(e.message).includes('sin-webgl2'); texto.textContent = sin ? 'Este navegador no puede mostrar la isla: necesita WebGL 2. Prueba con una versión reciente de Chrome, Edge, Firefox o Safari, con la aceleración gráfica activada.' : `No se ha podido cargar la isla. ${e.message}`; $('#carga').append(h('button.ancho', { text: 'Reintentar', on: { click: () => location.reload() } })); return;
    }
    mide = false; this.ritmo = D.length > 7 ? Math.max(6, D.sort((a, b) => a - b)[Math.floor(D.length * 0.25)]) : 16.7; if (this.ritmo > 20 && !document.hidden && !this.prueba) { const R = []; let u = 0; for (let k = 0; k < 14; k++) { const t = await Promise.race([new Promise(requestAnimationFrame), new Promise((ok) => setTimeout(ok, 250, 0))]); if (!t) break; if (u) R.push(t - u); u = t; } if (R.length > 6) this.ritmo = Math.min(this.ritmo, Math.max(6, R.sort((a, b) => a - b)[R.length >> 1])); }   // cargando salen valores altos: se repite en calma
    this.E.base = this.ritmo;
    this.mesa = new Mesa(this); this.controles();
    this.canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.sinImagen = true; this.perdida?.close(); this.perdida = this.hoja({ titulo: 'Recuperando la imagen', fija: true }, h('p', { text: 'El dispositivo ha soltado la tarjeta gráfica. La isla vuelve en unos segundos y la partida está guardada.' }), h('footer', {}, h('button.gordo.puede', { text: 'Volver a cargar', on: { click: () => location.reload() } }))); });
    this.canvas.addEventListener('webglcontextrestored', () => this.rehace().catch((e) => console.error(e)));
    new ResizeObserver(() => this.mide()).observe(document.body); requestAnimationFrame(this.bucle);
    if (antes?.donde === 'mesa' && this.previa) { $('#menu').hidden = true; this.donde = 'mesa'; this.mesa.sigue(this.previa); await this.prueba1(); this.fuera(); return; }
    this.menu(); await this.prueba1(); this.fuera(); const sala = limpiaCodigo(new URLSearchParams(location.search).get('sala')); if (sala.length === 4) this.unirse(sala);   // se llega con el QR
  }
  // Crea la escena: al arrancar y cuando el dispositivo suelta la tarjeta gráfica y la devuelve
  async escena(avisa) {
    const E = (this.E = new Escena(this.canvas)), calma = matchMedia('(prefers-reduced-motion: reduce)').matches; E.nivel = this.aj.calidad === 'auto' ? this.tantea() : this.aj.calidad; E.fx = Float32Array.from(this.aj.fx); await E.carga('recursos/', avisa); E.paquete('puerto').catch((e) => console.warn(e.message)); E.oye = (k, x) => this.son.toca(k, x); this.vidas(); try { await E.paquetes([...this.extras.con, ...(this.previa?.con || []), ...((this.mesa?.P && this.mesa.J.con) || [])]); } catch (e) { console.warn(e.message); this.aj.con = []; if (this.previa?.con) this.previa = null; }
    E.veloC = hexRGB(PALETAS[this.aj.paleta].ui.fondo); E.calmado = true; E.paleta(this.aj.paleta, 0); E.calmado = calma;
  }
  vidas() { this.E.vida = this.aj.vida !== false && !this.mesa?.mando; }   // en el móvil que hace de mando no hay isla que animar
  async rehace() {
    const red = this.donde === 'mesa' && this.mesa.red, J = this.donde === 'mesa' && (red || !this.mesa.fin) ? this.mesa.J : null; await this.escena(); this.mesa.E = this.E; this.E.base = this.ritmo; document.querySelectorAll('dialog[open]').forEach((d) => d.close()); this.sinImagen = this.quieto = false; this.antes = null;
    if (J) { const l = this.mesa.lec; this.mesa.deja(); this.aMesa(() => (red ? this.mesa.enRed(J, red) : l ? this.mesa.leccion(l.k, l.vuelve) : this.mesa.sigue(J))); } else this.menu();
  }
  valida(J) { try { return !!J && (J.v === 1 ? J.hex.length === 19 : J.v === 2 && J.con.every((k) => HAY.includes(k)) && J.hex.length === (J.celdas?.length || 19)) && J.fase !== 'fin' && (!J.mur || Array.isArray(J.mur.feria)) && (!J.rumbo || J.fletes || J.fase !== 'inicio') && (!['faros', 'telares', 'obras', 'nidos'].includes(J.mar?.esc) || J.mar.v === 2) && J.jug.length > 1 && new Partida({ J }).puntos(0) >= 0; } catch { return false; } }
  fuera() { const c = $('#carga'); c.classList.add('sale'); setTimeout(() => c.remove(), this.prueba ? 0 : 420); }
  tantea() {
    if (!this.prueba) { const g = this.E.gl, x = g.getExtension('WEBGL_debug_renderer_info'), q = `${g.getParameter(g.RENDERER)} ${x ? g.getParameter(x.UNMASKED_RENDERER_WEBGL) : ''}`; this.sinGrafica = /swiftshader|llvmpipe|softpipe|software|basic render/i.test(q); if (this.sinGrafica) return 'minima'; }   // el navegador dibuja sin tarjeta gráfica
    const m = navigator.deviceMemory || 8, n = navigator.hardwareConcurrency || 4, dedo = matchMedia('(pointer: coarse)').matches; return m <= 3 || n <= 3 ? 'baja' : dedo || n <= 6 ? 'media' : 'alta';
  }
  // El procesador y la memoria no dicen cómo es la gráfica: se le toma el tiempo antes de enseñar nada y, si no llega, se empieza un nivel por debajo
  async prueba1() {
    if (this.prueba || this.aj.calidad !== 'auto' || this.sinGrafica || document.hidden) return; const cabe = Math.max(24, (this.ritmo || 16.7) * 1.35);
    for (let i = 0; i < 2 && ['alta', 'media'].includes(this.E.nivel); i++) { const t = this.E.tarda(); if (t <= cabe) break; await this.calidad(this.E.nivel === 'alta' && t < cabe * 2 ? 'media' : 'baja'); } this.E.reposa(1500);
  }
  // Isla de muestra para el menú: una partida a medias entre rivales automáticos
  demo() { const J = Object.keys(EQUIPOS).map((c) => ({ nombre: c, color: c, bot: true, fino: 1 })), P = new Partida({ jugadores: J, semilla: 11 }); let n = 230; while (n-- > 0 && P.J.fase !== 'fin') P.hacer(decidir(P, P.J.fase === 'descartar' ? +Object.keys(P.J.descartes)[0] : P.J.turno)); this.E.tablero(P.J, !this.prueba); }

  // ---------- bucle y cámara ----------
  bucle = (t) => {
    requestAnimationFrame(this.bucle); const ms = t - (this.antes ?? t); this.antes = t; if (document.hidden || this.quieto || this.sinImagen) return; const dt = Math.min(0.5, ms / 1000); this.E.avanza(dt); if (this.vitrina) this.mueveVitrina(dt); if (this.prueba || (this.mesa?.mando && this.donde === 'mesa')) return; this.E.dibuja();
    if (this.aj.calidad === 'auto' && ms > 0 && ms < 5000 && !this.cambiando) { const r = this.E.regula(ms); if (r) this.calidad(r); }
  };
  async calidad(n) { if (this.cambiando) return; this.cambiando = true; try { await this.E.calidad(n); } finally { this.cambiando = false; } }
  controles() {
    addEventListener('keydown', (e) => { if (e.key === 'Escape' && this.donde === 'mesa' && !$('dialog[open]')) this.mesa.cancela(); });   // la ficha vuelve a su montón
    const c = this.canvas, D = new Map(); let mov = 0, t0 = 0, doble = null; const med = () => { const v = [...D.values()]; return v.length > 1 ? { x: (v[0].x + v[1].x) / 2, y: (v[0].y + v[1].y) / 2, d: Math.hypot(v[0].x - v[1].x, v[0].y - v[1].y) } : null; };
    const arrastra = (dx, dy) => { const M = this.E.meta, k = M.zoom / this.E.pxU, C = Math.cos(M.yaw), S = Math.sin(M.yaw), a = -dx * k, b = dy * k / Math.sin(M.pitch); this.E.vuela({ x: M.x + a * C - b * S, y: M.y + a * S + b * C }); }, acerca = (f) => this.E.vuela({ zoom: this.E.meta.zoom * f });
    c.addEventListener('pointerdown', (e) => { c.setPointerCapture(e.pointerId); if (this.donde === 'mesa' && !D.size && e.button === 0 && this.mesa.agarra(e)) return; D.set(e.pointerId, { x: e.clientX, y: e.clientY, b: e.button }); mov = D.size > 1 ? 99 : 0; t0 = e.timeStamp; doble = med(); });
    c.addEventListener('pointermove', (e) => { if (this.donde === 'mesa' && this.mesa.arrastra(e)) return; const p = D.get(e.pointerId); if (!p) { if (this.donde === 'mesa' && e.pointerType === 'mouse') c.style.cursor = this.mesa.apunta(e.clientX, e.clientY); return; } const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; mov += Math.abs(dx) + Math.abs(dy); if (this.donde === 'menu' || mov < 6) return;
      if (D.size > 1) { const m = med(); if (doble) { acerca(doble.d / Math.max(20, m.d)); arrastra(m.x - doble.x, m.y - doble.y); } doble = m; } else if (p.b === 2 || e.shiftKey) arrastra(dx, dy); else { const M = this.E.meta; this.E.vuela({ yaw: Math.max(-0.8, Math.min(0.8, M.yaw - dx * 0.0045)), pitch: M.pitch + dy * 0.004 }); } });
    const suelta = (e) => { if (this.donde === 'mesa' && this.mesa.suelta(e)) return; const p = D.get(e.pointerId); if (!p) return; D.delete(e.pointerId); doble = med(); if (e.type === 'pointerup' && mov < 8 && e.timeStamp - t0 < 700 && this.donde === 'mesa' && p.b === 0) this.mesa.pulsa(e.clientX, e.clientY, e.pointerType !== 'mouse'); }; c.addEventListener('pointerup', suelta); c.addEventListener('pointercancel', suelta); c.addEventListener('contextmenu', (e) => e.preventDefault());
    c.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });   // los gestos los lleva el juego: sin esto, el navegador se come el primer toque tras soltar una ficha
    c.addEventListener('wheel', (e) => { e.preventDefault(); if (this.donde !== 'mesa') return; const M = this.E.meta, f = Math.exp(Math.max(-60, Math.min(60, e.deltaY)) * 0.0022), q = this.E.suelo(e.clientX, e.clientY), z = M.zoom; acerca(f); const k = 1 - M.zoom / z; if (q) this.E.vuela({ x: M.x + (q[0] - M.x) * k, y: M.y + (q[1] - M.y) * k }); }, { passive: false });
  }
  centra() { this.E.vuela({ yaw: 0, pitch: 0.93, zoom: 1, x: 0, y: 0 }); }
  mide() { if (!this.E || this.sinImagen) return; if (this.donde === 'mesa' || this.donde === 'viaje') { this.mesa.mide(); return; } const W = innerWidth, H = innerHeight, r = (q) => $('#menu ' + q)?.getBoundingClientRect(), a = r('h1'), n = r('.panel') || r('nav'); if (!a || !n || !n.width) return;   // la escena se encaja en lo que dejan libre el título y los botones
    if (W / H > 1.15) { const x = Math.max(a.right, n.right) + 14; this.E.encuadra([x, H * 0.03, Math.max(200, W - x - 14), H * 0.94]); } else { const y = a.height ? a.bottom - a.height * 0.10 : 10; this.E.encuadra([0, y, W, Math.max(150, n.top - y - 4)]); } }

  // ---------- ventanas ----------
  hoja({ titulo, clase = '', fija = false, alCerrar }, ...cuerpo) {
    const d = h('dialog.hoja' + (clase ? '.' + clase : ''), { 'aria-label': titulo }, h('header', {}, h('h2', { text: titulo }), fija ? null : h('button.redondo', { 'aria-label': 'Cerrar', on: { click: () => d.close() } }, trazo('cerrar'))), h('div.cuerpo', {}, ...cuerpo)); document.body.append(d);
    d.addEventListener('cancel', (e) => { if (fija) e.preventDefault(); }); d.addEventListener('close', () => { d.remove(); alCerrar?.(); }); d.addEventListener('pointerdown', (e) => { if (!fija && e.target === d) d.close(); }); d.showModal(); return d;
  }
  pantalla(titulo, clase, alCerrar, ...x) {   // ventana a pantalla completa; el escenario queda detrás, velado
    const d = h('dialog.pantalla.' + clase, { 'aria-label': titulo }, h('header', {}, h('h2', { text: titulo }), h('button.redondo', { 'aria-label': 'Cerrar', on: { click: () => d.close() } }, trazo('cerrar'))), ...x); document.body.append(d); document.body.classList.add('tapado'); this.E.desenMeta = 9; this.E.veloMeta = 0.74;
    d.addEventListener('close', () => { d.remove(); document.body.classList.remove('tapado'); this.E.desenMeta = 0; this.E.veloMeta = 0; alCerrar?.(); this.mide(); }); d.showModal(); return d;
  }
  inclina(img) { const m = h('div.inclina', {}, img); if (this.E.calmado) return m; m.addEventListener('pointermove', (e) => { const r = m.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5; img.style.transform = `perspective(900px) rotateY(${x * 22}deg) rotateX(${-y * 18}deg)`; }); m.addEventListener('pointerleave', () => { img.style.transform = ''; }); return m; }

  // ---------- menú ----------
  menu() {
    if (this.donde === 'mesa') { if (!this.mesa.lec && !this.mesa.ajena && !this.mesa.red) this.previa = this.mesa.fin ? null : this.mesa.J; this.mesa.deja(); } this.donde = 'menu'; const m = $('#menu'), sig = this.previa && lee('partida', this.previa) ? this.previa : null, b = (t, f, cl = '') => h('button.ancho' + cl, { text: t, on: { click: () => { this.son.toca('clic'); f(); } } });
    m.replaceChildren(h('div.cabeza', {}, h('h1', {}, h('img', { src: 'recursos/iconos/logo.webp', alt: NOMBRE, width: 1100, height: 619 })), h('p', { text: 'Levanta poblados, comercia con tus vecinos y llega antes que nadie a la meta.' }), h('nav' + (sig ? '.con-partida' : ''), { 'aria-label': 'Menú' }, sig ? b('Seguir la partida', () => this.viaja(() => this.mesa.sigue(sig, true)), '.si') : null, b(sig ? 'Partida nueva' : 'Jugar', () => this.preparar(), sig ? '.medio' : '.si'), b('Jugar con amigos', () => this.amigos(), '.medio'), b('Cartas', () => this.galeria(), '.trio'), b('Cómo se juega', () => this.guia(), '.trio'), b('Ajustes', () => this.ajustes(), '.trio'), h('claude-share', { hidden: true }, b('Compartir', () => {}))), h('div.pie', {}, this.paletas('m'), this.sinGrafica ? h('p.lento', { text: 'Este navegador dibuja sin tarjeta gráfica y la isla irá a saltos. Prueba a activar la aceleración por hardware en sus ajustes.' }) : null)));
    m.className = ''; m.hidden = false; this.E.deriva = 0; this.pon = null; this.sala(sig); this.mide(); $('#menu h1 img').addEventListener('load', () => this.mide());
  }
  // ---------- la sala del inicio: lo que hay en la mesa es lo que se ha elegido ----------
  ajenos(c = this.aj.color) { return Object.keys(EQUIPOS).filter((k) => k !== c); }
  // Con partida a medias se ve esa isla, tal como quedó; si no, la que se va a jugar
  sala(J = null, anima = false) {
    const E = this.E, a = this.aj; if (!J) { const L = [a.color, ...this.ajenos().slice(0, a.rivales)].map((c) => ({ nombre: c, color: c })); J = new Partida({ jugadores: L, tablero: a.tablero, semilla: this.semilla, ...this.extras }).J; } const ya = !E.sala; E.deja(); E.conIslas = false; E.coloca(null); E.tablero(J, anima && !ya); E.entraCasa(); E.alCoger = () => this.son.toca('coge'); E.alSoltar = () => this.son.toca('posa'); this.enMesa(J, ya); return J;
  }
  enMesa(J, ya = false) {
    const a = this.aj, n = J.jug.findIndex((p) => !p.bot), L = J.jug.map((p) => p.color), yo = L[Math.max(0, n)], con = J.con || (J.hex ? [] : this.extras.con), R = L.filter((c) => c !== yo).sort(); this.E.sala?.mesa({ mis: { equipo: yo }, rival1: { equipo: R[0] }, rival2: { equipo: R[1] }, rival3: R[2] && { equipo: R[2] }, mazo: true, tetera: a.nivel === 'suave', galletas: a.nivel === 'suave', taza: a.nivel === 'normal', arena: a.nivel === 'duro', vela: ['faro', 'brasa'].includes(a.paleta), mapa: false, barco: con.includes('mar'), torre: con.includes('murallas'), catalejo: con.includes('rumbo'), carro: con.some((k) => ESCENARIOS.includes(k)) }, ya);
  }
  // ---------- ejemplos de la guía ----------
  // Se juegan en la mesa de verdad. La partida que hubiera se queda como estaba y se retoma al salir
  async leccion(k, pag) {
    const M = this.mesa; if (M.red) { document.querySelectorAll('dialog[open]').forEach((d) => d.close()); M.brinda('Los ejemplos se prueban fuera de una partida con amigos.'); return true; } if (!LECCIONES[k] || this.donde === 'viaje' || this.donde === 'carga' || this.abriendo) return false; this.abriendo = true; try { await this.E.paquetes(LECCIONES[k].con); } catch (e) { console.warn(e.message); return false; } finally { this.abriendo = false; }
    const v = M.lec ? { ...M.lec.vuelve } : { donde: this.donde, vista: this.donde === 'mesa' ? this.E.meta && { ...this.E.meta } : null }; if (pag !== undefined) v.pag = pag; if (this.donde === 'mesa') { if (!M.lec) this.previa = M.fin ? null : M.J; M.deja(); } document.querySelectorAll('dialog[open]').forEach((d) => d.close()); this.aMesa(() => M.leccion(k, v)); return true;
  }
  saleLeccion() { const M = this.mesa, v = M.lec?.vuelve || {}; M.deja(); if (v.donde === 'mesa' && this.previa) this.aMesa(() => M.sigue(this.previa)); else this.menu(); if (v.pag === 'panel') this.preparar(); else if (v.pag !== undefined) this.guia(v.pag); }
  // El panel de partida nueva, con las ampliaciones del ejemplo ya puestas
  juegaAsi(L) { const a = this.aj; a.con = [...L.con]; a.esc = { ...a.esc, ...L.esc }; if (a.rivales < 2) a.rivales = 2; this.salva(); this.mesa.deja(); this.donde = 'menu'; this.menu(); this.preparar(); }
  aMesa(f) { $('#menu').hidden = true; this.donde = 'mesa'; this.E.deriva = 0; this.E.saleCasa(); f(); this.mide(); }   // directo, sin viaje
  // La cámara sube, se asoma al tablero y baja hasta la partida. monta() la prepara mientras tanto
  viaja(monta) {
    const C = this.E.sala, m = $('#menu'); if (!C) return this.aMesa(monta); this.donde = 'viaje'; this.pon = null; document.activeElement?.blur(); m.classList.add('sale'); this.son.toca('viaje'); C.viaja(null, () => { m.hidden = true; this.donde = 'mesa'; this.mesa.llega(); }); monta(); this.mide();
  }
  paletas(id) {
    const nota = h('p', { text: PALETAS[this.aj.paleta].d }), F = h('fieldset.paletas', {}, h('legend', { text: 'Paleta' }), h('div.muestras', {}, ORDEN.map((k) => { const P = PALETAS[k]; return h('label', { title: P.n }, h('input', { type: 'radio', name: 'paleta-' + id, value: k, prop: { checked: k === this.aj.paleta }, on: { change: () => { this.aj.paleta = k; this.salva(); this.viste(k); this.E.paleta(k); nota.textContent = P.d; this.son.toca('carta'); if (this.donde === 'menu' && this.E.sala) this.enMesa(this.E.J); document.querySelectorAll('.paletas input').forEach((x) => { x.checked = x.value === k; }); } } }), h('span.muestra', { estilo: { '--a': P.ui.fondo, '--b': P.muestra, '--c': P.ui.acento } }), h('span.n', { text: P.n })); })), nota); return F;
  }
  opciones(nombre, titulo, L, valor, alCambiar) { return h('fieldset.opciones', {}, h('legend', { text: titulo }), h('div.segmentos', {}, L.map(([v, t]) => h('label', {}, h('input', { type: 'radio', name: nombre, value: v, prop: { checked: v === valor }, on: { change: () => alCambiar(v) } }), h('span', { text: t }))))); }
  // Partida nueva: el panel ocupa el sitio de los botones y la persona va poniendo en la mesa lo que se elige
  preparar() {
    if (this.donde === 'mesa') { this.menu(); } const a = this.aj, m = $('#menu'), habia = this.previa, nom = h('input', { id: 'nombre', type: 'text', maxlength: 14, autocomplete: 'off', placeholder: 'Tu nombre', value: a.nombre }), pone = (isla = false) => { this.son.toca('clic'); if (isla) this.sala(null, true); else this.enMesa(this.sillas()); };
    const sale = () => { this.salva(); m.removeEventListener('keydown', esc); this.menu(); $('#menu nav button.' + (habia ? 'ancho:nth-child(2)' : 'si'))?.focus({ preventScroll: true }); }, esc = (e) => { if (e.key === 'Escape') { e.stopPropagation(); sale(); } };
    const par = h('p.nota', { hidden: a.rivales > 1 || a.con.includes('rumbo'), text: 'Para dos: ' + AMPLIACIONES.dos.d.charAt(0).toLowerCase() + AMPLIACIONES.dos.d.slice(1) }), amp = this.ampliar(pone, () => { par.hidden = a.rivales > 1 || a.con.includes('rumbo'); });
    const p = h('section.panel', { 'aria-label': 'Partida nueva' }, h('header', {}, h('button.redondo', { 'aria-label': 'Volver', on: { click: sale } }, trazo('atras')), h('h2', { text: 'Partida nueva', tabindex: -1 })), h('div.cuerpo', {}, habia ? h('p.nota', { text: 'Tienes una partida a medias. Si empiezas otra, la anterior se pierde.' }) : null,
      this.opciones('rivales', 'Vecinos', [[1, 'Uno'], [2, 'Dos'], [3, 'Tres']], a.rivales, (v) => { const era = a.rivales; a.rivales = v; par.hidden = v > 1 || a.con.includes('rumbo'); if ((era === 1) !== (v === 1)) amp.aplica(); else pone(); }), par, amp, h('fieldset.opciones', {}, h('legend', { text: 'Tu color' }), h('div.colores', {}, Object.entries(EQUIPOS).map(([k, e]) => h('label', {}, h('input', { type: 'radio', name: 'color', value: k, prop: { checked: k === a.color }, on: { change: () => { a.color = k; pone(); } } }), h('span', {}, icono('ciudad_' + k), e.n))))),
      this.opciones('nivel', 'Cómo juegan', [['suave', 'Tranquilos'], ['normal', 'Con oficio'], ['duro', 'A por todas']], a.nivel, (v) => { a.nivel = v; pone(); }), this.opciones('tablero', 'Isla', [['equilibrado', 'Equilibrada'], ['azar', 'Al azar']], a.tablero, (v) => { a.tablero = v; pone(true); }), h('button.chico.otra', { type: 'button', on: { click: () => { this.semilla = this.sortea(); pone(true); } } }, 'Cambiar de isla'),
      h('div.campo', {}, h('label', { for: 'nombre', text: 'Nombre' }), nom)),
      h('footer', {}, h('button.gordo.puede', { text: 'Empezar', on: { click: () => { a.nombre = nom.value.trim().slice(0, 14); this.salva(); m.removeEventListener('keydown', esc); const o = { nombre: a.nombre, color: a.color, colores: this.sillas().jug.slice(1, a.rivales + 1).map((x) => x.color), rivales: a.rivales, nivel: a.nivel, tablero: a.tablero, semilla: this.semilla, ...this.extras }; this.semilla = this.sortea(); this.viaja(() => this.mesa.nueva(o, true)); } } })));
    $('#menu nav').replaceWith(p); m.classList.add('prepara'); m.addEventListener('keydown', esc); if (habia) this.sala(null, true); this.mide(); p.querySelector('h2').focus({ preventScroll: true }); this.pon = pone;
  }
  // Ampliaciones: se encienden o se apagan. «Mar abierto» enseña sus mapas; «Caminos y mareas», sus escenarios, de uno en uno; las variantes se suman a cualquiera
  ampliar(pone, alCambiar) {
    const a = this.aj, caja = h('div.lista'), error = h('p.nota.error', { role: 'alert', hidden: true }), meta = h('div.resumen', { 'aria-live': 'polite' }); let turno = 0;
    const aplica = async () => { const yo = ++turno; error.hidden = true; pinta(); caja.classList.add('espera'); try { await this.E.paquetes(this.extras.con); } catch (e) { if (yo !== turno) return; console.warn(e.message); a.con = []; if (a.rivales === 1) a.rivales = 2; pinta(); error.textContent = 'No se han podido descargar las piezas. Comprueba la conexión y vuelve a probar.'; error.hidden = false; } finally { if (yo === turno) caja.classList.remove('espera'); } if (yo === turno && this.donde === 'menu') pone(true); };
    const fija = (con, esc = a.esc) => { const q = ajusta(con, esc); a.con = q.con; a.esc = q.esc; aplica(); }, pon = (k, si) => (si ? [...a.con.filter((x) => x !== k), k] : a.con.filter((x) => x !== k));
    const llave = (k, t, d, si, f, no = '') => h('button.interruptor', { type: 'button', role: 'switch', 'aria-checked': si ? 'true' : 'false', prop: { disabled: !!no }, on: { click: () => { f(!si); caja.querySelector(`[data-amplia="${k}"] .interruptor`)?.focus({ preventScroll: true }); } } }, h('span.t', {}, h('b', { text: t }), h('small', { text: no || d })), h('i'));
    const casillas = (nombre, L, f) => h('div.mapas', { role: 'group', 'aria-label': nombre }, L.map(([v, t, si]) => h('label', {}, h('input', { type: 'checkbox', value: v, prop: { checked: si }, on: { change: (e) => f(v, e.target.checked) } }), h('span', { text: t }))));
    const fichas = (nombre, k, L, vale, f) => h('div.mapas', { role: 'radiogroup', 'aria-label': nombre }, L.map(([v, t, no]) => h('label', { title: no || t }, h('input', { type: 'radio', name: 'elige-' + k, value: v, prop: { checked: v === vale, disabled: !!no }, on: { change: () => f(v) } }), h('span', { text: t }))));
    // El ejemplo que enseña justo esta mezcla, si lo hay
    const muestra = (con, esc) => { const k = ejemploDe(con.filter((c) => !VARIANTES.includes(c) && c !== 'dos'), esc); return k ? h('button.chico.ejemplo', { type: 'button', on: { click: async (e) => { const b = e.currentTarget; b.disabled = true; this.salva(); if (!(await this.leccion(k, 'panel'))) b.disabled = false; } } }, `Probar un ejemplo: ${LECCIONES[k].n}`) : ''; };
    const bloque = (k, ...x) => h('div.amplia', { 'data-amplia': k }, ...x), pinta = () => {
      const { con, esc } = this.extras, M = AMPLIACIONES.mar, e = escenario(con), mar = con.includes('mar'), N = AMPLIACIONES.rumbo, rumbo = con.includes('rumbo'), E = encargosDe(a.esc), choca = (k) => (rumbo && sinRumbo(k) ? `No encaja con «${N.n}»` : ''), foco = document.activeElement?.closest?.('.ampliar input')?.value;
      caja.replaceChildren(
        bloque('mar', llave('mar', M.n, M.d, mar, (si) => fija(si ? ['mar', ...a.con.filter((k) => k !== 'mar' && k !== 'rumbo')] : pon('mar', false))), mar ? fichas('Mapa de ' + M.n, 'mar', Object.entries(M.mapas).map(([k, m]) => [k, m.c, cabeMapa(con, k) ? '' : `No encaja con «${AMPLIACIONES[e && !cabeMapa([e], k) ? e : 'murallas'].n}»`]), esc.mar, (v) => fija(a.con, { ...a.esc, mar: v })) : null, mar ? h('p.nota', { text: `${M.mapas[esc.mar].n}. ${M.mapas[esc.mar].d}` }) : null),
        bloque('rumbo', llave('rumbo', N.n, N.d, rumbo, (si) => fija(si ? ['rumbo', ...a.con.filter((k) => k !== 'rumbo' && !sinRumbo(k))] : pon('rumbo', false))), rumbo ? casillas('Encargos del Consulado', ENCARGOS.map((k) => [k, N.encargos[k].n, E.includes(k)]), (k, si) => fija(a.con, { ...a.esc, rumbo: ENCARGOS.filter((x) => (x === k ? si : E.includes(x))).join('+') })) : null, rumbo ? h('p.nota', { text: E.length ? E.map((k) => N.encargos[k].d).join(' ') : 'Sin encargos: explorar, fundar y nada más. La partida es la más corta.' }) : null),
        bloque('murallas', llave('murallas', AMPLIACIONES.murallas.n, AMPLIACIONES.murallas.d, con.includes('murallas'), (si) => fija(pon('murallas', si)))),
        bloque('caminos', llave('caminos', 'Caminos y mareas', 'Pesca, ríos, sal, lobos o ferias: cinco maneras de cambiar la isla.', !!e, (si) => fija([...a.con.filter((x) => !ESCENARIOS.includes(x)), ...(si ? [ESCENARIOS.includes(this.ultimo) && !choca(this.ultimo) ? this.ultimo : 'pesca'] : [])])), e ? fichas('Escenario', 'caminos', ESCENARIOS.map((k) => [k, AMPLIACIONES[k].c, choca(k)]), e, (v) => { this.ultimo = v; fija([...a.con.filter((x) => !ESCENARIOS.includes(x)), v]); }) : null, e ? h('p.nota', { text: `${AMPLIACIONES[e].n}. ${AMPLIACIONES[e].d}` }) : null),
        ...VARIANTES.map((k) => bloque(k, llave(k, AMPLIACIONES[k].n, k === 'sucesos' && rumbo ? 'Páginas en vez de dados. En esta mezcla no traen sorpresas.' : AMPLIACIONES[k].d, con.includes(k), (si) => fija(pon(k, si)), choca(k)))));
      meta.replaceChildren(h('p.nota', {}, 'Se gana con ', h('b', { text: `${metaDe(con, esc, a.rivales + 1)} puntos` }), '.'), ...aviso(con, esc).map((t) => h('p.nota.ojo', { text: t })), muestra(con, esc)); if (foco) caja.querySelector(`input[value="${foco}"]`)?.focus({ preventScroll: true }); alCambiar?.();
    };
    pinta(); const f = h('fieldset.opciones.ampliar', {}, h('legend', { text: 'Ampliaciones' }), caja, meta, error); f.aplica = aplica; return f;
  }
  sillas() { const a = this.aj; return { jug: [a.color, ...this.ajenos().slice(0, a.rivales === 1 && !a.con.includes('rumbo') ? 3 : a.rivales)].map((c, i) => ({ color: c, bot: i > 0 })) }; }

  // ---------- ajustes: calidad, sonido y los doce efectos ----------
  ajustes() {
    const a = this.aj, S = (t, n, v, f) => { const b = h('button.interruptor', { role: 'switch', 'aria-checked': v ? 'true' : 'false', on: { click: () => { v = !v; b.setAttribute('aria-checked', v ? 'true' : 'false'); f(v); this.son.toca('clic'); } } }, h('span.t', {}, h('b', { text: t }), n ? h('small', { text: n }) : null), h('i')); b.pon = (x) => { if (x !== v) { v = x; b.setAttribute('aria-checked', v ? 'true' : 'false'); } }; return b; };
    const fx = EFECTOS.map(([t, n], i) => S(`${i + 1}. ${t}`, n, a.fx[i], (v) => { a.fx[i] = v ? 1 : 0; this.E.fx[i] = a.fx[i]; this.salva(); })), todos = (v) => { fx.forEach((b, i) => { b.pon(v); a.fx[i] = v ? 1 : 0; this.E.fx[i] = a.fx[i]; }); this.salva(); };
    this.hoja({ titulo: 'Ajustes', clase: 'ajustes' }, this.paletas('a'), S('Paso del día', 'La partida amanece y termina de noche. Apagado, la luz es siempre la de la paleta.', a.dia, (v) => { a.dia = v; this.salva(); if (this.donde === 'mesa') this.mesa.luzDia(1.2); }), S('Isla viva', 'Los terrenos trabajan, las casas se levantan con andamio y el final se celebra.', a.vida, (v) => { a.vida = v; this.salva(); this.vidas(); if (!v) this.E.limpiaVida(); }), this.opciones('calidad', 'Calidad de imagen', [['auto', 'Automática'], ['alta', 'Alta'], ['media', 'Media'], ['baja', 'Baja']], a.calidad, (v) => { a.calidad = v; this.salva(); this.calidad(v === 'auto' ? this.tantea() : v); }), this.opciones('ritmo', 'Ritmo de los vecinos', [['calma', 'Con calma'], ['normal', 'Normal'], ['rapido', 'Rápido']], a.ritmo, (v) => { a.ritmo = v; this.salva(); }),
      S('Sonido', '', a.sonido, (v) => { a.sonido = v; this.salva(); this.son.pon(v); }), S('Recibir ofertas', 'Los vecinos te proponen cambios en su turno.', a.ofertas, (v) => { a.ofertas = v; this.salva(); }), h('h3', { text: 'Los 12 efectos de la isla' }), h('p.nota', { text: 'Apaga uno y mira detrás qué cambia.' }), h('div.dos-botones', {}, h('button.chico', { text: 'Encender todos', on: { click: () => todos(true) } }), h('button.chico', { text: 'Apagar todos', on: { click: () => todos(false) } })), h('div.efectos', {}, fx));
  }

  // ---------- galería: cartas en relieve que se inclinan con el dedo o el ratón ----------
  galeria(n0 = 'lana') {
    const v = this.vitrina = { n: '', rx: 0, ry: 0, tx: 0, ty: 0, giro: 0, arrastra: null, visor: h('div.visor', { role: 'img', tabindex: 0 }) }, nom = h('h3'), tipo = h('p.tipo'), txt = h('p'), B = {}, pon = async (n) => {
      v.n = n; for (const k in B) B[k].setAttribute('aria-pressed', k === n); const F = FICHA[n]; nom.textContent = F.n; tipo.textContent = `${F.g}. ${F.c}`; txt.textContent = F.d; v.visor.setAttribute('aria-label', `Carta ${F.n} en relieve. Arrastra o usa las flechas para girarla.`); v.giro = this.E.calmado ? 0 : -Math.PI; v.tx = v.ty = 0; v.visor.style.backgroundImage = `url(${naipe(n, '_m')})`;
      try { const [t, d] = await Promise.all([this.E.texturaCarta('recursos/', n), this.E.texturaCarta('recursos/', dorso(n))]); if (v.n === n) { v.tex = t; v.dorso = d; v.visor.style.backgroundImage = 'none'; } } catch (e) { console.warn(e); } };
    const est = h('div.estante', {}, GRUPOS.map(([t, L]) => h('section', {}, h('h3', { text: t }), h('div.fila', {}, L.map((n) => (B[n] = h('button.mini', { 'aria-label': FICHA[n].n, 'aria-pressed': 'false', on: { click: () => { this.son.toca('carta'); pon(n); } } }, h('img', { src: naipe(n, '_m'), alt: '', width: 200, height: 280, loading: 'lazy', draggable: 'false' }))))))));
    const g = v.visor; g.addEventListener('pointerdown', (e) => { g.setPointerCapture(e.pointerId); v.arrastra = [e.clientX, e.clientY]; }); g.addEventListener('pointermove', (e) => { if (v.arrastra) { v.ty += (e.clientX - v.arrastra[0]) * 0.012; v.tx = Math.max(-0.9, Math.min(0.9, v.tx + (e.clientY - v.arrastra[1]) * 0.008)); v.arrastra = [e.clientX, e.clientY]; } else if (e.pointerType === 'mouse') { const r = g.getBoundingClientRect(), base = Math.round(v.ty / Math.PI) * Math.PI; v.ty = base + ((e.clientX - r.left) / r.width - 0.5) * 0.95; v.tx = ((e.clientY - r.top) / r.height - 0.5) * 0.6; } });
    const s = () => { if (!v.arrastra) return; v.arrastra = null; v.ty = Math.round(v.ty / Math.PI) * Math.PI; v.tx = 0; }; g.addEventListener('pointerup', s); g.addEventListener('pointercancel', s); g.addEventListener('pointerleave', () => { if (!v.arrastra) { v.ty = Math.round(v.ty / Math.PI) * Math.PI; v.tx = 0; } }); g.addEventListener('keydown', (e) => { const k = { ArrowLeft: [0, -0.35], ArrowRight: [0, 0.35], ArrowUp: [-0.25, 0], ArrowDown: [0.25, 0] }[e.key]; if (k) { e.preventDefault(); v.tx = Math.max(-0.9, Math.min(0.9, v.tx + k[0])); v.ty += k[1]; } });
    this.pantalla('Cartas', 'galeria', () => { this.vitrina = null; this.E.cartas = null; }, h('div.expo', {}, g, h('div.texto', {}, nom, tipo, txt, h('button.chico', { text: 'Dar la vuelta', on: { click: () => { v.ty = (Math.round(v.ty / Math.PI) + 1) * Math.PI; this.son.toca('carta'); } } }))), est); pon(n0);
  }
  mueveVitrina(dt) { const v = this.vitrina, k = 1 - Math.exp(-dt * 8), r = v.visor.getBoundingClientRect(), t = performance.now() / 1000, m = this.E.calmado || v.arrastra ? 0 : 1; v.rx += (v.tx - v.rx) * k; v.ry += (v.ty - v.ry) * k; v.giro *= Math.exp(-dt * 5); if (!v.tex) return; const lado = Math.min(r.width, r.height / 1.36), w = lado, H = lado * 1.36; this.E.cartas = [{ tex: v.tex, dorso: v.dorso, rect: [r.left + (r.width - w) / 2, r.top + (r.height - H) / 2, w, H], rx: v.rx + m * 0.07 * Math.sin(t * 0.9), ry: v.ry + v.giro + m * 0.14 * Math.sin(t * 0.7), s: 1.02 }]; }

  // ---------- guía: las páginas del PDF dentro del juego ----------
  // El enlace abre el PDF. En la página publicada, si el visor lo permite, lo guarda directamente
  async enlacePdf(a, url) {
    const falta = await fetch(url).then((r) => { r.body?.cancel().catch(() => {}); return !r.ok; }, () => false); if (falta) return; a.href = url; a.hidden = false; const t = a.lastChild;
    const D = await Promise.resolve(window.claude?.use?.('downloads')).catch(() => null); if (!D || !a.isConnected) return; t.textContent = 'Guardar el PDF'; let espera = false;
    const guarda = async (e) => { e.preventDefault(); if (espera) return; espera = true; t.textContent = 'Preparando'; try { const r = await fetch(url); if (!r.ok) throw new Error(r.status); await D.save({ filename: `${NOMBRE} - guía.pdf`, data: await r.blob() }); t.textContent = 'Guardado'; } catch (x) { if (x?.code === 'declined' || x?.code === 'rate_limited') t.textContent = 'Guardar el PDF'; else { t.textContent = 'Abrir el PDF'; a.removeEventListener('click', guarda); } } espera = false; }; a.addEventListener('click', guarda);
  }
  async guia(pag = 0) {
    const est = h('div.paginas', { tabindex: 0, 'aria-label': 'Páginas de la guía' }, h('p.nota', { text: 'Abriendo la guía' })), cuenta = h('output', { text: '' }), hojas = () => [...est.querySelectorAll('.hoja-guia')];
    // La página actual es la más cercana al centro; vale igual en fila que en columna (móvil apaisado)
    const actual = () => { const R = est.getBoundingClientRect(), x = R.left + R.width / 2, y = R.top + R.height / 2; let k = 0, m = 1e9; hojas().forEach((e, i) => { const r = e.getBoundingClientRect(), d = Math.max(r.left - x, x - r.right, 0) + Math.max(r.top - y, y - r.bottom, 0); if (d < m - 0.5) { m = d; k = i; } }); return k; };
    const lleva = (i, suave) => { const L = hojas(); if (!L.length) return; L[Math.max(0, Math.min(L.length - 1, i))].scrollIntoView({ behavior: suave && !this.E.calmado ? 'smooth' : 'auto', inline: 'center', block: 'start' }); }, mueve = (d) => lleva(actual() + d, true);
    const ind = h('nav.indice', { 'aria-label': 'Índice de la guía' }), pdf = h('a.chico', { target: '_blank', rel: 'noopener', hidden: true }, trazo('pdf'), h('span', { text: 'Abrir el PDF' })), d = this.pantalla('Cómo se juega', 'lector', () => { this.quieto = false; }, ind, est, h('footer', {}, h('button.redondo', { 'aria-label': 'Página anterior', on: { click: () => mueve(-1) } }, trazo('atras')), cuenta, h('button.redondo', { 'aria-label': 'Página siguiente', on: { click: () => mueve(1) } }, trazo('sigue')), pdf));
    // Lo que se puede pulsar en una página: un ejemplo, un salto a otra página o una web. Solo la página que se ve entra en el recorrido del tabulador
    const falla = h('p.nota.error', { role: 'alert', hidden: true, text: 'No se ha podido montar el ejemplo. Comprueba la conexión y vuelve a probar.' }), prueba = async (b, k, i) => { falla.hidden = true; b.classList.add('espera'); b.setAttribute('aria-busy', 'true'); const ok = await this.leccion(k, i); if (ok) return; b.classList.remove('espera'); b.removeAttribute('aria-busy'); falla.hidden = false; };
    const zona = (i, [x, y, w, t, que, v, n]) => { const p = { 'aria-label': n, tabindex: -1, estilo: { left: `${x}%`, top: `${y}%`, width: `${w}%`, height: `${t}%` } }; return que === 'web' ? h('a.zona', { ...p, href: v, target: '_blank', rel: 'noopener' }) : h(`button.zona.${que}${t > 5 ? '.suelta' : ''}`, { ...p, on: { click: (e) => (que === 'juega' ? prueba(e.currentTarget, v, i) : lleva(v)) } }); };
    d.querySelector('footer').before(falla); let G; try { const r = await fetch('recursos/guia/guia.json'); if (!r.ok) throw new Error(r.status); G = await r.json(); } catch (e) { est.replaceChildren(h('p.nota', { text: `No se ha podido abrir la guía (${e.message}).` })); return; }
    if (G.pdf) this.enlacePdf(pdf, G.pdf); est.replaceChildren(...G.paginas.map((p, i) => h('figure.hoja-guia', { 'data-i': i }, h('img', { src: `recursos/guia/${p.i}`, alt: `Página ${i + 1}: ${p.t}`, width: G.ancho, height: G.alto, loading: i < 3 ? 'eager' : 'lazy', draggable: 'false' }), h('figcaption.oculto', { text: p.x }), (p.z || []).map((z) => zona(i, z)))));
    G.indice.forEach(([t, i]) => ind.append(h('button', { text: t, on: { click: () => lleva(i) } }))); let vista = -1; const marca = () => { const i = actual(); if (i !== vista) { hojas().forEach((e, q) => { if (q === i || q === vista) e.querySelectorAll('.zona').forEach((z) => z.setAttribute('tabindex', q === i ? 0 : -1)); }); vista = i; } cuenta.textContent = `Página ${i + 1} de ${G.paginas.length}`; let k = 0; G.indice.forEach(([, x], q) => { if (x <= i) k = q; }); [...ind.children].forEach((b, q) => b.setAttribute('aria-current', q === k ? 'true' : 'false')); }; est.addEventListener('scroll', marca, { passive: true }); est.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') { e.preventDefault(); mueve(1); } if (e.key === 'ArrowLeft') { e.preventDefault(); mueve(-1); } });
    if (pag) est.querySelector(`[data-i="${pag}"]`)?.scrollIntoView({ inline: 'center', block: 'nearest' }); marca(); est.focus({ preventScroll: true }); setTimeout(() => { if (d.open) this.quieto = !this.prueba; }, 700);
  }
}

Object.assign(App.prototype, AMIGOS);
const app = (window.app = new App()), inicia = (d) => app.arranca(d);
if (window.claude?.hot?.ready) window.claude.hot.ready(inicia); else inicia();
window.claude?.hot?.snapshot?.(() => app.estado());
