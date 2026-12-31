// El móvil como mando: sin mapa. Arriba, quién juega y qué pasa; en el centro, mis materiales, los dados o el sitio que estoy eligiendo; abajo, los botones.
// La lógica es la de siempre (mesa.js): aquí solo cambia lo que se ve. El tablero está en la pantalla común, y lo que se señala aquí se marca allí (red.mira)
import { REC, DA, HEX, CRUCE, BORDE, suma } from './motor.js';
import { h, icono, trazo, lista, espera, naipe } from './util.js';
import { FICHA } from './cartas.js';
import { Puno } from './dados.js';

export const LETRAS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';   // con más sitios que letras, se señalan sin letra
const FOTO = new Set(['bosque', 'pasto', 'trigal', 'cerro', 'monte', 'desierto']), AGUA = new Set(['mar', 'atunes', 'consulado']);
const FIGURA = { barco: 'nave', nave: 'nave', alista: 'guardia', muralla: 'muro', puente: 'madera', atarazana: 'ancla', familia: 'familia', tripulacion: 'tripulacion' };
const mayus = (t) => t.charAt(0).toUpperCase() + t.slice(1);

export const MESA_MANDO = {
  montaMando() {
    const yo = this.yo, color = this.J.jug[yo].color, b = (n, t, f, cl = '') => h('button.redondo' + cl, { 'aria-label': t, title: t, on: { click: f } }, trazo(n)), paso = (d) => () => { this.toca('clic'); this.otroSitio(d); }; this.armando = false; this.antesM = null; this.dicho = '';
    for (const [k, o] of Object.entries(this.placas)) { o.por = h('span.por'); o.e.prepend(k === 'carta' ? h('img.fig', { src: naipe('dorso_desarrollo', '_m'), alt: '', width: 40, height: 56 }) : icono(['camino', 'poblado', 'ciudad'].includes(k) ? `${k}_${color}` : FIGURA[k] || 'punto', 'fig')); o.e.append(o.por); }
    this.mini = h('div.minis', { 'aria-hidden': 'true' }, this.nap.map((x, r) => h('span', {}, icono([...REC, 'papel', 'paño', 'moneda'][r]), h('b', { text: '0' })))); this.mbot = h('div.mbot');
    this.disco = h('b.disco', { 'aria-live': 'polite' }); this.tierras = h('div.tierras'); this.msitio = h('section.msitio', { 'aria-label': 'Sitios' }, b('atras', 'Sitio anterior', paso(-1), '.flecha'), this.disco, this.tierras, b('sigue', 'Sitio siguiente', paso(1), '.flecha')); this.desliza(this.msitio);
    this.mdados = h('section.mdados', { 'aria-label': 'Dados' }); this.mtrato = h('section.mtrato', { 'aria-label': 'Te ofrecen un trato' });
    this.armar = h('button.gordo.armar', { text: 'Construir', on: { click: () => { this.armando = true; this.toca('clic'); this.pinta(); } } }); this.vuelta = b('atras', 'Volver', () => { this.armando = false; this.toca('clic'); this.pinta(); }, '.vuelta');
    const fija = !!screen.orientation?.lock && !!document.documentElement.requestFullscreen, gira = h('div.gira', {}, h('i.telefono'), h('p.t', { text: 'Gira el móvil' }), h('p', { text: 'Se juega en horizontal. Si la pantalla no gira, quita el bloqueo de rotación.' }), fija ? h('button.gordo.puede', { text: 'Ponerla en horizontal', on: { click: () => this.tumba() } }) : null);
    this.raiz.toggleAttribute('data-mando', true); this.raiz.replaceChildren(h('header.mcab', {}, this.vec[yo].e, this.av, this.mini, b('menu', 'Pausa y sala', () => this.pausa())), h('div.mcen', {}, this.mano, this.msitio, this.mdados, this.mtrato), this.oficios, h('footer.mpie', {}, this.vuelta, this.mia, this.cambio, this.armar, this.mbot, this.gordo), this.sitios, this.aire, gira);
  },
  async tumba() { try { if (!document.fullscreenElement) await document.documentElement.requestFullscreen(); await screen.orientation.lock('landscape'); } catch { /* el navegador no lo permite: se gira a mano */ } },
  // Qué toca enseñar en el centro
  vistaMando() { const J = this.J; return this.enCubilete ? 'dados' : this.sel ? 'sitio' : this.oferta && !this.manda ? 'trato' : J.turno === this.yo && J.fase !== 'fin' ? (this.armando && this.manda ? 'construir' : 'turno') : 'espera'; },
  pintaMando() {
    if (!this.mbot) return; const me = this.J.jug[this.yo], v = this.vistaMando(), D = this.raiz.dataset; if (this.J.turno !== this.yo) this.armando = false; if (D.vista !== v) { D.vista = v; if (v !== 'sitio') this.verSitio = ''; }
    [...this.mini.children].forEach((e, r) => { e.lastChild.textContent = me.m[r]; e.classList.toggle('nada', !me.m[r]); });
    if (this.antesM) me.m.forEach((n, r) => { const mas = n - this.antesM[r]; if (mas <= 0) return; const e = this.nap[r].e, q = h('i.mas', { text: '+' + mas }); e.querySelector('.mas')?.remove(); e.append(q); setTimeout(() => q.remove(), 3200); }); this.antesM = [...me.m];
    for (const k in this.placas) { const o = this.placas[k], no = o.e.getAttribute('aria-disabled') === 'true'; o.por.textContent = no ? o.e.title.replace(/:.*$/, '.') : ''; }
    this.raiz.toggleAttribute('data-cancela', !!this.sel?.cancela); this.armar.hidden = !Object.keys(this.placas).length; this.armar.classList.toggle('puede', !!this.manda && this.J.fase === 'jugar'); this.raiz.toggleAttribute('data-pide', !!this.mbot.children.length && !this.manda && !this.sel); this.raiz.toggleAttribute('data-sin-botones', v === 'espera' && !this.mbot.children.length);
    if (v === 'sitio') this.pintaSitio(); else if (v === 'trato') this.pintaTrato();
  },

  // ---------- elegir un sitio ----------
  ordena(S, L) { S.orden = S.tipo === 'cruce' ? L : [...L].sort((a, b) => this.E.punto(S.tipo, a)[0] - this.E.punto(S.tipo, b)[0]); S.id = S.orden[0] ?? -1; if (S.pieza === 'ladron') { const quien = (k) => CRUCE.flatMap((q, v) => (q.h.includes(k) ? [this.P.duenoCruce(v)] : [])).filter((j) => j >= 0); S.id = S.orden.find((k) => { const Q = quien(k); return Q.length && !Q.includes(this.yo); }) ?? S.id; } this.E.elige(S.id); },
  ponSitio(id) { const S = this.sel; if (!S || id === undefined || id === S.id) return; S.id = id; this.E.elige(id); this.avisoSel(); navigator.vibrate?.(8); },
  otroSitio(d) { const S = this.sel, L = S?.orden; if (L?.length) this.ponSitio(L[(L.indexOf(S.id) + d + L.length) % L.length]); },
  // Con el dedo se pasa al sitio que queda hacia ese lado del mapa
  haciaSitio(dx, dy) {
    const S = this.sel; if (!S?.orden || S.id < 0) return; const l = Math.hypot(dx, dy), [x, y] = this.E.punto(S.tipo, S.id); let m, d = 1e9;
    for (const id of S.orden) { if (id === S.id) continue; const p = this.E.punto(S.tipo, id), a = p[0] - x, b = p[1] - y, q = Math.hypot(a, b) || 1e-6, c = (a * dx - b * dy) / q / l; if (c < 0.45) continue; const w = q * (1 + 2.2 * (1 - c)); if (w < d) { d = w; m = id; } } this.ponSitio(m);
  },
  desliza(e) {
    let D = null; e.addEventListener('pointerdown', (x) => { if (x.target.closest('button')) return; D = [x.clientX, x.clientY]; e.setPointerCapture(x.pointerId); }); const fin = () => { D = null; }; e.addEventListener('pointerup', fin); e.addEventListener('pointercancel', fin);
    e.addEventListener('pointermove', (x) => { if (!D) return; const a = x.clientX - D[0], b = x.clientY - D[1]; if (Math.hypot(a, b) < 34) return; D = [x.clientX, x.clientY]; this.haciaSitio(a, b); });
  },
  pintaSitio() {
    const S = this.sel, J = this.J, id = S.id, i = S.orden?.indexOf(id) ?? -1, K = [S.tipo, S.clave, id, S.orden?.length].join(); if (K === this.verSitio) return; this.verSitio = K; this.msitio.toggleAttribute('data-solo', (S.orden?.length || 0) < 2); this.disco.hidden = id < 0;
    this.disco.replaceChildren(S.orden?.length > LETRAS.length ? trazo('mueve') : LETRAS[i] || ''); if (id < 0) return this.tierras.replaceChildren(h('p', { text: S.nota || 'Aquí no hay sitios.' }));
    const H = (S.tipo === 'losa' ? [id] : S.tipo === 'cruce' ? CRUCE[id].h : S.tipo === 'borde' ? BORDE[id].h : []).filter((k) => J.hex[k]), L = H.filter((k) => !AGUA.has(J.hex[k].t));
    this.tierras.replaceChildren(h('div.losas', {}, (L.length ? L : H.slice(0, 1)).map((k) => { const x = J.hex[k], r = DA[x.t]; return h('div.losa', {}, h('span.hex', { 'data-t': x.t }, FOTO.has(x.t) ? h('img', { src: `recursos/interfaz/t_${x.t}.webp`, alt: '', draggable: 'false' }) : null, x.n ? h('b' + (x.n === 6 || x.n === 8 ? '.rojo' : ''), { text: x.n2 ? `${x.n}·${x.n2}` : x.n }) : null), h('span', { text: !(r >= 0) ? mayus(this.terrenos[x.t] || x.t) : FICHA[REC[r]].n })); })), h('p', { text: this.describe(S.tipo, id) }));
  },
  // Lo que señalo se ve en la pantalla común
  senala() { const S = this.sel; this.red?.mira?.(S && { tipo: S.tipo, ids: S.orden || S.ids, id: S.id, pieza: S.pieza, j: S.j, de: S.de }); this.senalado = !!S; },
  calla() { if (this.senalado) { this.senalado = false; this.red?.mira?.(null); } },

  // ---------- un trato que me ofrecen ----------
  pintaTrato() {
    const o = this.oferta, lado = (t, m) => h('div.parte', {}, h('span', { text: t }), h('div.cartas', {}, m.map((n, r) => { if (!n) return null; const real = r === m.length - 1 && (m.length === 6 || m.length === 9), k = [...REC, 'papel', 'paño', 'moneda'][r]; return h('div.naipe', {}, real ? icono('real') : h('img', { src: naipe(k, '_m'), alt: FICHA[k].n, width: 200, height: 280 }), h('b', { text: n })); }))); if (this.verTrato === o.id && this.mtrato.children.length) return; this.verTrato = o.id;
    this.mtrato.replaceChildren(lado('Te da', o.doy), trazo('cambio'), lado('Le das', o.pido));
  },

  // ---------- los dados ----------
  // Se cogen con el dedo, se agitan (también moviendo el móvil) y se lanzan hacia arriba: caen en la pantalla común
  cubilete(si) {
    if (!this.mando || (si && (this.pagina || this.pr))) return; if (si && this.enCubilete && !this.lanza) return; this.puno?.quita(); this.puno = null; if (this.sacude) { removeEventListener('devicemotion', this.sacude); this.sacude = null; } this.lanza = null; this.enCubilete = si; if (!si) return;
    const P = (this.puno = new Puno(this.J.mur ? 3 : 2, { quieto: this.E.calmado, alGolpe: (f) => { this.toca('dado', 1); navigator.vibrate?.(Math.round(5 + 15 * f)); }, alSoltar: (f, lado) => { if (!this.manda || this.J.fase !== 'tirar') return; navigator.vibrate?.([10, 30, 18]); this.red.lanzo(f, lado); this.lanza = true; this.envia({ t: 'tirar' }); } })); this.mdados.replaceChildren(P.e); this.raiz.dataset.vista = 'dados'; P.mide();
    let n = 0, antes = 0; this.sacude = (e) => { const a = e.accelerationIncludingGravity; if (!a || a.x === null || !this.manda || this.puno !== P) return; const f = Math.abs(Math.hypot(a.x, a.y, a.z) - 9.8), t = Date.now(); if (f > 5) P.agita(Math.min(1, f / 18)); if (f > 14 && t - antes > 90) { n = t - antes < 700 ? n + 1 : 1; antes = t; if (n > 4) P.lanza(Math.min(1, f / 26), 0); } }; addEventListener('devicemotion', this.sacude);
  },
  suelta1() { if (!this.enCubilete) return; this.lanza = true; const P = this.puno; if (P && !P.libre) P.lanza(0.6, 0); this.toca('coge'); this.avisa('¡Allá van!'); setTimeout(() => { if (this.puno === P && this.lanza) this.mdados.replaceChildren(h('p.grito', { text: '¡Mira la pantalla!' })); }, 330); },
  mideMando() { this.puno?.mide(); const O = this.oficios; if (!O.hidden) O.removeAttribute('data-filas'); },
  // Lo que vuela en el móvil va y viene de la pantalla común, que queda por arriba
  manoDe(r) { const v = [this.nap[r]?.e, this.mini.children[r], this.mano].map((e) => e?.getBoundingClientRect()).find((q) => q?.width), p = v ? [v.left + v.width / 2, v.top + v.height / 2] : [innerWidth / 2, innerHeight + 40]; p.mio = true; return p; },
  deLejos() { return [innerWidth * (0.38 + Math.random() * 0.24), -50]; },
  siguen() { const J = this.J, n = this.P.n, L = []; for (let i = 1; i < n; i++) { const j = (J.turno + i) % n; if (j === this.yo) return L.length ? `Después, ${lista(L)}. Luego te toca.` : 'Después te toca.'; L.push(J.jug[j].nombre); } return ''; },
};
