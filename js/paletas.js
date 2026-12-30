// Paletas: cada una cambia a la vez la luz del escenario y los colores de la interfaz.
// Colores del escenario en lineal (r, g, b); los de la interfaz, en CSS.
export const NOMBRE = 'Cambio Oveja';
export const EQUIPOS = {
  rojo: { n: 'Rojo', lin: [0.5, 0.03, 0.025], css: '#c8321f', tinta: '#fff' },
  azul: { n: 'Azul', lin: [0.03, 0.13, 0.46], css: '#2468c4', tinta: '#fff' },
  crema: { n: 'Crema', lin: [0.78, 0.71, 0.58], css: '#ebe0c6', tinta: '#2b2118' },
  teja: { n: 'Naranja', lin: [0.80, 0.25, 0.025], css: '#e98420', tinta: '#2b1704' },
};
const g = (a) => { const [x, y, z] = a, l = Math.hypot(x, y, z); return [x / l, y / l, z / l]; };
export const PALETAS = {
  brasa: {
    n: 'Brasa', muestra: '#1f7f8c', d: 'Atardecer cálido y mar profundo',
    sol: g([-6, 3.2, 4.6]), solC: [6.6, 4.9, 3.2], cenit: [0.10, 0.17, 0.34], medio: [0.40, 0.38, 0.46], horizonte: [1.0, 0.62, 0.34], rebote: [0.10, 0.09, 0.08], amb: 1.45,
    borde: [1.0, 0.62, 0.34], bordeF: 1.0, niebla: [0.86, 0.60, 0.42], nieblaD: 1.15, nieblaB: 0.014, haz: 1.1, aguaS: [0.035, 0.42, 0.50], aguaP: [0.005, 0.050, 0.105], caus: 0.85, lamp: 1.0,
    exp: 0.56, sat: 1.10, contraste: 1.10, sombraT: [0.97, 0.99, 1.05], luzT: [1.04, 1.0, 0.95], estrellas: 0,
    ui: { fondo: '#2a1a16', panel: '#475957', panel2: '#547270', linea: '#869b93', tinta: '#fff4de', suave: '#f6f0dc', acento: '#f0a24b', sobre: '#2b1507', foco: '#ffd9a0', tintaSi: '#fffaf0', tintaNo: '#22312f', vaciado: '#1d2a2a', tintaV: '#fbeedd', hilo: '#cfc8b0', sombraSi: '0 1px 2px rgb(70 22 0/.9),0 0 5px rgb(90 30 0/.55)', sombraNo: 'none', relieve: '0 1px 1px rgb(0 0 0/.6)' },
  },
  mediodia: {
    n: 'Mediodía', muestra: '#2bb8c2', d: 'Sol alto, agua turquesa',
    sol: g([-4.2, -1.6, 7.4]), solC: [6.6, 6.0, 5.0], cenit: [0.16, 0.36, 0.78], medio: [0.44, 0.62, 0.84], horizonte: [0.82, 0.92, 0.96], rebote: [0.10, 0.17, 0.17], amb: 1.35,
    borde: [0.85, 0.95, 1.0], bordeF: 0.75, niebla: [0.70, 0.86, 0.94], nieblaD: 0.55, nieblaB: 0.006, haz: 0.12, aguaS: [0.08, 0.74, 0.70], aguaP: [0.010, 0.16, 0.25], caus: 1.25, lamp: 0.35,
    exp: 0.50, sat: 1.14, contraste: 1.06, sombraT: [0.97, 1.0, 1.04], luzT: [1.0, 1.0, 0.99], estrellas: 0,
    ui: { fondo: '#e4f2f1', panel: '#ffffff', panel2: '#d3e9e7', linea: '#a5cbc8', tinta: '#0f3436', suave: '#3e6467', acento: '#c2412b', sobre: '#ffffff', foco: '#0b5d63', tintaSi: '#ffffff', tintaNo: '#ffffff', vaciado: '#ffffff', tintaV: '#0f3436', hilo: '#4f8f92', sombraSi: '0 1px 2px rgb(70 10 0/.7)', sombraNo: '0 1px 2px rgb(0 34 40/.7)', relieve: 'none' },
  },
  faro: {
    n: 'Faro', muestra: '#1d5a6e', d: 'Luna, ventanas encendidas y el haz del faro',
    sol: g([-3.4, 5.0, 6.2]), solC: [0.95, 1.28, 1.75], cenit: [0.010, 0.022, 0.052], medio: [0.026, 0.058, 0.105], horizonte: [0.070, 0.130, 0.170], rebote: [0.012, 0.022, 0.030], amb: 1.25,
    borde: [0.42, 0.68, 0.92], bordeF: 0.95, niebla: [0.10, 0.18, 0.24], nieblaD: 1.1, nieblaB: 0.016, haz: 3.8, aguaS: [0.02, 0.24, 0.27], aguaP: [0.002, 0.022, 0.040], caus: 0.30, lamp: 2.3,
    exp: 0.95, sat: 1.06, contraste: 1.08, sombraT: [0.92, 1.0, 1.10], luzT: [1.03, 1.0, 0.96], estrellas: 1,
    ui: { fondo: '#0c2226', panel: '#163b46', panel2: '#235663', linea: '#5d8791', tinta: '#eef0e2', suave: '#b1cbc9', acento: '#ff8566', sobre: '#2b0d06', foco: '#ffd98a', tintaSi: '#2b0d06', tintaNo: '#12262b', vaciado: '#07181c', tintaV: '#eef0e2', hilo: '#7fa19f', sombraSi: 'none', sombraNo: 'none', relieve: '0 1px 1px rgb(0 0 0/.6)' },
  },
  bruma: {
    n: 'Bruma', muestra: '#7fa39b', d: 'Mañana nublada, luz suave',
    sol: g([-3.6, 1.6, 6.4]), solC: [2.7, 2.65, 2.45], cenit: [0.42, 0.50, 0.52], medio: [0.56, 0.63, 0.62], horizonte: [0.76, 0.80, 0.76], rebote: [0.13, 0.16, 0.15], amb: 1.6,
    borde: [0.88, 0.94, 0.90], bordeF: 0.65, niebla: [0.70, 0.76, 0.73], nieblaD: 1.35, nieblaB: 0.030, haz: 0.9, aguaS: [0.14, 0.36, 0.36], aguaP: [0.045, 0.090, 0.100], caus: 0.22, lamp: 0.8,
    tinte: { pasto: [0.055, 0.115, 0.035, 0.15, 0.225, 0.075], hoja1: [0.025, 0.055, 0.035, 0.055, 0.115, 0.06], hoja2: [0.075, 0.115, 0.035, 0.15, 0.19, 0.065], hoja3: [0.20, 0.12, 0.05, 0.32, 0.21, 0.09], trigo: [0.20, 0.13, 0.06, 0.33, 0.23, 0.11], espiga: [0.50, 0.34, 0.12, 0.74, 0.56, 0.24], cerro: [0.19, 0.055, 0.032, 0.37, 0.13, 0.075] },
    exp: 0.62, sat: 0.86, contraste: 1.0, sombraT: [0.98, 1.01, 1.02], luzT: [1.0, 1.0, 0.98], estrellas: 0,
    ui: { fondo: '#dce3de', panel: '#f1f5f1', panel2: '#c9d5cd', linea: '#9fb1a7', tinta: '#22352e', suave: '#48594f', acento: '#2f6b57', sobre: '#ffffff', foco: '#1f4d3e', tintaSi: '#ffffff', tintaNo: '#ffffff', vaciado: '#ffffff', tintaV: '#22352e', hilo: '#647a6f', sombraSi: '0 1px 2px rgb(4 30 20/.7)', sombraNo: '0 1px 2px rgb(14 32 24/.7)', relieve: 'none' },
  },
  caramelo: {
    n: 'Caramelo', muestra: '#7fcfd4', d: 'Rosa y menta, como de juguete',
    sol: g([-5.2, 0.6, 5.6]), solC: [6.0, 4.75, 4.45], cenit: [0.48, 0.46, 0.80], medio: [0.88, 0.62, 0.80], horizonte: [1.0, 0.76, 0.70], rebote: [0.22, 0.16, 0.22], amb: 1.25,
    borde: [1.0, 0.76, 0.86], bordeF: 0.85, niebla: [0.98, 0.74, 0.80], nieblaD: 0.9, nieblaB: 0.018, haz: 0.2, aguaS: [0.30, 0.82, 0.78], aguaP: [0.10, 0.34, 0.42], caus: 0.75, lamp: 0.5,
    tinte: { pasto: [0.17, 0.42, 0.26, 0.33, 0.62, 0.42], bosque: [0.10, 0.22, 0.16, 0.18, 0.32, 0.24], hoja1: [0.05, 0.25, 0.21, 0.11, 0.38, 0.32], hoja2: [0.26, 0.48, 0.30, 0.42, 0.62, 0.42], hoja3: [0.72, 0.24, 0.30, 0.88, 0.40, 0.42], trigo: [0.58, 0.38, 0.17, 0.74, 0.52, 0.27], espiga: [0.90, 0.60, 0.18, 1.0, 0.78, 0.36], cerro: [0.60, 0.17, 0.17, 0.80, 0.34, 0.31], monte: [0.26, 0.21, 0.40, 0.46, 0.38, 0.60], desierto: [0.82, 0.50, 0.40, 0.94, 0.70, 0.56], islote: [0.20, 0.28, 0.24, 0.44, 0.38, 0.46], tierra: [0.30, 0.17, 0.20, 0.46, 0.28, 0.30] },
    exp: 0.44, sat: 1.0, contraste: 0.96, sombraT: [1.03, 0.98, 1.06], luzT: [1.02, 0.99, 1.0], estrellas: 0,
    ui: { fondo: '#f8dfe4', panel: '#fff6f6', panel2: '#fbcdd6', linea: '#e6a3b3', tinta: '#4a1f35', suave: '#7c4a62', acento: '#0f7a70', sobre: '#ffffff', foco: '#a3295a', tintaSi: '#ffffff', tintaNo: '#ffffff', vaciado: '#ffffff', tintaV: '#4a1f35', hilo: '#c0809a', sombraSi: '0 1px 2px rgb(0 40 36/.7)', sombraNo: '0 1px 2px rgb(74 12 40/.7)', relieve: 'none' },
  },
};
export const ORDEN = ['brasa', 'mediodia', 'faro', 'bruma', 'caramelo'];
export function vistePaleta(id, raiz = document.documentElement) {
  const u = (PALETAS[id] || PALETAS.brasa).ui; for (const k in u) raiz.style.setProperty('--' + k, u[k]); raiz.dataset.paleta = id;
}
