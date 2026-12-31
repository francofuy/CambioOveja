// Utilidades de interfaz: crear elementos, iconos de línea y textos comunes
export const $ = (s, r = document) => r.querySelector(s);
export const espera = (ms) => new Promise((r) => setTimeout(r, ms));
// h('button.clase', { text, on: { click }, 'aria-label': … }, hijos…). Los textos entran siempre como texto, nunca como HTML
export function h(que, p = {}, ...hijos) {
  const [tag, ...cl] = que.split('.'), e = document.createElement(tag || 'div'); if (cl.length) e.className = cl.join(' '); if (tag === 'button') e.type = 'button';
  for (const k in p) { const v = p[k]; if (v === undefined || v === null || v === false) continue; if (k === 'text') e.textContent = v; else if (k === 'on') for (const n in v) e.addEventListener(n, v[n]); else if (k === 'estilo') for (const n in v) e.style.setProperty(n, v[n]); else if (k === 'prop') Object.assign(e, v); else e.setAttribute(k, v === true ? '' : v); }
  e.append(...hijos.flat().filter((x) => x !== null && x !== undefined && x !== false)); return e;
}
const TRAZO = {
  mueve: 'M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3',
  libro: 'M4 5.5C6.5 4 9.5 4 12 6c2.5-2 5.5-2 8-.5v13c-2.5-1.5-5.5-1.5-8 .5-2.5-2-5.5-2-8-.5zM12 6v13',
  ajustes: 'M4 7h9M17 7h3M4 12h3M11 12h9M4 17h7M15 17h5M15 5v4M9 10v4M13 15v4',
  sonido: 'M4 10v4h3l5 4V6L7 10zM15.5 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11',
  mudo: 'M4 10v4h3l5 4V6L7 10zM16 10l5 5M21 10l-5 5',
  centrar: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5M12 9v6M9 12h6',
  cerrar: 'M6 6l12 12M18 6L6 18', atras: 'M14 5l-7 7 7 7', sigue: 'M10 5l7 7-7 7', menos: 'M6 12h12', mas: 'M6 12h12M12 6v12',
  cambio: 'M4 9h13l-3.5-3.500M20 15H7l3.5 3.5', lista: 'M5 7h14M5 12h14M5 17h9', consejo: 'M9 17h6M10 20h4M8.5 14.500a5.5 5.5 0 1 1 7 0c-.6.5-1 1.2-1 2.500h-5c0-1.3-.4-2-1-2.500z', menu: 'M5 7h14M5 12h14M5 17h14', entera: 'M5 10V5h5M19 14v5h-5M5 5l5.5 5.500M19 19l-5.5-5.5', vale: 'M5 12.500l4.5 4.500L19 7.5', pdf: 'M7 3.500h7l4 4v13H7zM14 3.500v4h4M12.5 11v5.500M10 14.200l2.5 2.5 2.5-2.5',
};
export function trazo(n) { const N = 'http://www.w3.org/2000/svg', s = document.createElementNS(N, 'svg'), p = document.createElementNS(N, 'path'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); s.setAttribute('class', 'trazo'); p.setAttribute('d', TRAZO[n]); s.append(p); return s; }
// Rutas de los dibujos: los archivos no llevan eñe
export const dibujo = (n) => `recursos/iconos/${n.replace('ñ', 'n')}.webp`, naipe = (n, s = '') => `recursos/cartas/${n.replace('ñ', 'n')}${s}.webp`;
export const icono = (n, clase = '') => h('img' + (clase ? '.' + clase : ''), { src: dibujo(n), alt: '', width: 64, height: 64, draggable: 'false', decoding: 'async' });
export const lista = (a) => (a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + (/^h?[ií](?![aeou])/i.test(a[a.length - 1]) ? ' e ' : ' y ') + a[a.length - 1]);   // «Bruno e Iker»

// Preferencias y partida guardada en este navegador (si no se puede, se juega igual)
const CLAVE = 'cambio-oveja:';
export const guarda = (k, v) => { try { v === null ? localStorage.removeItem(CLAVE + k) : localStorage.setItem(CLAVE + k, JSON.stringify(v)); } catch { /* sin almacenamiento */ } };
export const lee = (k, d = null) => { try { const v = localStorage.getItem(CLAVE + k); return v ? JSON.parse(v) : d; } catch { return d; } };
