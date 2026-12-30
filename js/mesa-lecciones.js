// Los ejemplos en la mesa de verdad. Cada paso se lee en una tarjeta aparte, el control que toca queda marcado y solo vale la jugada del paso.
// Los vecinos hacen lo que diga el ejemplo, y la suerte también sale como la pide (js/lecciones.js).
import { LECCIONES, ORDEN, monta, hazCon, jugada, casa } from './lecciones.js';
import { h, trazo } from './util.js';

const DONDE = { losa: ['h', 'a'], cruce: ['v', 'de'], borde: ['e', 'de', 'a'] };   // qué dato de la jugada se elige en cada clase de sitio
const PAG = (n, ops, k) => `.cuerpo>:nth-child(${n + 1})>.ops:nth-of-type(${ops})>:nth-child(${k + 1})`;   // un recurso en la hoja de comerciar
// Qué marcar dentro de una hoja, si la jugada pasa por una
const EN_HOJA = {
  banco: (a) => ['[role=tab]:nth-child(2)', PAG(2, 1, a.doy), PAG(2, 2, a.pido)], compra: (a) => ['[role=tab]:nth-child(3)', PAG(3, 1, a.r)], mejora: (a) => [`[data-g="${a.g}"] footer button`],
  red: (a) => [`[data-k="${a.k}"]`, ...(a.k === 7 ? [`.escaparate>:nth-child(${a.g + 1})`] : []), ...(a.mar ? ['.numeros>:nth-child(2)'] : [])], zueco: () => ['.aparte .chico.si'], elige: (a) => (a.m ? a.m.map((n, r) => (n ? `[data-rec="${r}"] button:last-child` : '')).filter(Boolean) : []),
  acta: () => ['.ver .gordo'], guardia: () => ['.ver .gordo'], obra: (a) => (a.o ? [`[data-o="${a.o}"] button`] : []), asalta: () => ['.numeros>:first-child'], desembarca: () => ['.jugada:first-child'],
};

export class Leccion {
  constructor(M, k, vuelve) { this.M = M; this.k = k; this.L = LECCIONES[k]; this.vuelve = vuelve; this.i = 0; this.lee = this.hazlo = null; this.P = monta(k, { nombre: M.app.aj.nombre || undefined, color: M.app.aj.color }); }
  get paso() { return this.L.pasos[this.i]; }
  get mia() { const q = this.paso; return !!q?.haz && !q.j && !q.va; }
  // Los textos hablan de Nerea y de Bruno, que se llaman de otra manera si quien juega ya se llama así
  dice(t) { const J = this.P.J.jug; return t.replaceAll('Nerea', J[1].nombre).replaceAll('Bruno', J[2]?.nombre); }

  // ---------- la tarjeta ----------
  tarjeta() {
    this.num = h('b'); this.txt = h('p'); this.bot = h('button.chico', { on: { click: () => (this.lee || this.hazlo)?.() } }); this.alta = 0;
    return (this.e = h('section.leccion', { 'aria-label': `Ejemplo: ${this.L.n}` }, h('header', {}, h('h2', { text: this.L.n }), this.num, h('button.redondo', { 'aria-label': 'Salir del ejemplo', title: 'Salir del ejemplo', on: { click: () => this.M.app.saleLeccion() } }, trazo('cerrar'))), h('div.dicho', { 'aria-live': 'polite' }, this.txt), this.bot));
  }
  pon() {
    const q = this.paso, t = q ? this.dice(q.t) : ''; if (!q) return; this.num.textContent = `${this.i + 1} de ${this.L.pasos.length}`; if (this.txt.textContent !== t) { this.txt.textContent = t; if (!this.M.E.calmado) this.e.animate?.([{ transform: 'translateY(5px)', opacity: 0.55 }, { transform: 'none', opacity: 1 }], { duration: 260, easing: 'ease-out' }); }
    this.bot.textContent = this.lee ? 'Seguir' : 'Hazlo por mí'; this.bot.classList.toggle('si', !!this.lee); this.bot.classList.toggle('aqui', !!this.lee); this.bot.style.visibility = this.lee || this.hazlo ? '' : 'hidden';
  }
  // Lo que llega a medir con el texto más largo: así la isla no se mueve de un paso a otro
  alto() {
    const w = this.e?.offsetWidth; if (!w) return 0; if (this.alta && this.ancha === w) return this.alta; const p = this.txt, c = p.cloneNode(), base = this.e.offsetHeight - p.offsetHeight; Object.assign(c.style, { position: 'absolute', visibility: 'hidden', width: p.offsetWidth + 'px' }); c.setAttribute('aria-hidden', 'true'); p.parentNode.append(c); let m = 0;
    for (const q of this.L.pasos) { c.textContent = this.dice(q.t); m = Math.max(m, c.offsetHeight); } c.remove(); this.ancha = w; return (this.alta = base + m);
  }
  // Marca el control que toca pulsar
  senala() {
    const M = this.M, q = this.paso, R = M.raiz, S = M.sel, on = (e) => e?.classList.add('aqui'); R.querySelectorAll('.aqui').forEach((e) => e.classList.remove('aqui')); if (this.lee) { on(this.bot); return; } if (!this.hazlo || !this.mia) return; const { t, c } = q.haz;
    if (q.boton) for (const b of M.av.querySelectorAll('.botones button')) if (b.textContent.startsWith(q.boton)) return on(b);
    if (S) return S.id >= 0 && this.toca(S.tipo, S.id) ? on(M.gordo) : t === 'fin' && S.sin ? on(M.gordo) : undefined;
    if (q.pulsa) return on(R.querySelector(`[data-${q.pulsa.replace(':', '="')}"]`)); if (t === 'tirar' || t === 'fin') return on(M.gordo); if (t === 'banco') return on(M.cambio); on((M.placas[t === 'comprar' ? 'carta' : t] || {}).e || R.querySelector(`.desarrollo [data-t="${c || t}"]`) || R.querySelector(`[data-oficio="${t}"]`));
  }
  enHoja(d) { if (!this.hazlo || !this.mia) return d; const a = this.paso.haz; for (const s of EN_HOJA[a.t]?.(a) || []) d.querySelectorAll(s).forEach((e) => e.classList.add('aqui')); return d; }

  // ---------- qué se puede tocar ----------
  // Solo se ofrece el sitio del paso. Si el paso se hace con un botón, no se ofrece ninguno
  toca(tipo, id) { const a = this.paso?.haz; return !!a && (DONDE[tipo] || []).some((k) => a[k] === id); }
  filtra(tipo, ids) { if (!this.mia || !DONDE[tipo]) return ids; const a = this.paso.haz, F = ids.filter((id) => this.toca(tipo, id)); return F.length || this.paso.boton || !DONDE[tipo].some((k) => k in a) ? F : ids; }
  ofrece(t) { return !this.mia || t.startsWith(this.paso.boton || '-'); }   // de los botones del aviso, solo el que hace falta
  // ¿Es este el control del paso? Si no lo es, lo dice
  vale(clase, k) {
    if (this.lee) { this.M.brinda('Pulsa «Seguir» para continuar.'); return false; } if (!this.hazlo) return false; const q = this.paso, { t } = q.haz, [c, x] = (q.pulsa || '').split(':');
    if (q.pulsa ? c === clase && x === k : { obra: k === (t === 'comprar' ? 'carta' : t === 'tirar' ? 'dados' : t), oficio: k === t, turno: k === t, cambio: t === 'banco' }[clase]) return true; this.ayuda(); return false;
  }
  ayuda() { const M = this.M, q = this.paso; if (this.lee) return M.brinda('Lee el paso y pulsa «Seguir».'); if (!this.hazlo) return M.brinda('Espera un momento.'); if (q.ver) M.E.brilla(q.ver); this.senala(); M.brinda(q.sin ? this.dice(q.sin) : 'Ahora toca lo que está marcado. Si te atascas, pulsa «Hazlo por mí».'); }
  llama(L) { const t = this.mia && this.hazlo ? this.paso.haz.t : ''; for (const k in L) L[k] = L[k] && k === (t === 'comprar' ? 'carta' : t === 'tirar' ? 'dados' : t); return L; }

  // ---------- el hilo del ejemplo ----------
  // Enseña lo que solo hay que leer, y se para antes de cada jugada. Devuelve false cuando se ha acabado
  async sigue(vivo) {
    for (;;) {
      const q = this.paso; if (!q) { this.acaba(); return false; } if (q.ver) this.M.E.brilla(q.ver); if (this.mia) return vivo(); this.M.avisa('');
      await new Promise((ok) => { this.lee = ok; this.M.pinta(); if (!this.M.app.prueba) this.bot.focus({ preventScroll: true }); }); this.lee = null; if (!vivo()) return false; this.M.toca('clic'); if (q.haz) { this.pon(); return true; } this.i++;
    }
  }
  async juega() {
    const M = this.M, q = this.paso, a = () => ({ ...jugada(this.P, q.haz), ...(q.haz.t === 'elige' ? { j: q.j || 0 } : {}) }); if (q.j || q.va) return a();
    const solo = new Promise((ok) => { this.hazlo = () => ok(this); }), r = await Promise.race([M.humano(0), solo]); this.hazlo = null; if (r !== this) { if (!r || casa(q.haz, r)) return r; M.brinda(q.sin ? this.dice(q.sin) : 'Esa jugada vale, pero este ejemplo va por otro sitio. Mira lo que está marcado.'); return null; }
    M.toca('clic'); M.suelta0(); return a();
  }
  haz(a) { const S = hazCon(this.P, a, this.paso.sale); this.i++; this.pon(); return S; }

  // ---------- al terminar ----------
  acaba() {
    const M = this.M, A = M.app, k2 = ORDEN[ORDEN.indexOf(this.k) + 1], v = this.vuelve || {}; let f = () => A.saleLeccion(); const va = (g) => () => { f = g; d.close(); }; M.toca('victoria');
    const d = M.hoja({ titulo: 'Ejemplo terminado', clase: 'repaso', alCerrar: () => { if (M.lec === this) f(); } }, h('h3', { text: this.L.n }), h('ul', {}, this.L.fin.map((t) => h('li', { text: this.dice(t) }))), h('footer', {}, k2 ? h('button.ancho.si', { text: `Siguiente: ${LECCIONES[k2].n}`, on: { click: va(() => A.leccion(k2, v.pag)) } }) : null, h('div', {}, h('button.ancho', { text: 'Jugar así', on: { click: va(() => A.juegaAsi(this.L)) } }), h('button.ancho', { text: 'Repetir', on: { click: va(() => A.leccion(this.k, v.pag)) } })), h('button.ancho', { text: v.pag === 'panel' ? 'Volver al menú' : v.pag !== undefined ? 'Volver a la guía' : v.donde === 'mesa' ? 'Volver a la partida' : 'Salir', on: { click: va(() => A.saleLeccion()) } })));
  }
}
