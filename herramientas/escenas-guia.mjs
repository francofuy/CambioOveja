// Qué se ve en cada ilustración de la guía: tablero, piezas, cámara y marcas.
// Los números de cruce, borde y terreno se ven con la escena "mapa".
const P1 = { rojo: { poblados: [11], caminos: [12] }, azul: { ciudades: [23], caminos: [44] }, crema: { poblados: [24], caminos: [30] } };
export const ESCENAS = {
  mapa: { px: [1100, 1000], cam: { pitch: 1.36, zoom: 0.86 }, ids: true },
  portada: { px: [1080, 1620], paleta: 'brasa', semilla: 5, zona: [0, 560, 1080, 1060], cam: { yaw: -0.2, pitch: 0.62, zoom: 0.62 }, piezas: { rojo: { poblados: [30, 1], ciudades: [21], caminos: [37, 36, 20, 22, 21, 25] }, azul: { poblados: [44, 34], ciudades: [36], caminos: [56, 58, 46, 45] }, crema: { poblados: [11], ciudades: [24], caminos: [12, 11, 29] }, teja: { poblados: [16, 39], caminos: [17, 34, 50] } } },
  isla: { px: [1300, 1180], dpr: 2, cam: { pitch: 1.36, zoom: 0.80 } },
  cruces: { px: [1300, 900], sobre: ['hex', 9], cam: { pitch: 1.38, zoom: 0.37 }, dy: -0.05 },
  inicio: { px: [1300, 1000], cam: { pitch: 1.10, zoom: 0.80 }, piezas: { rojo: { poblados: [1, 34], caminos: [20, 42] }, azul: { poblados: [7, 38], caminos: [23, 52] }, crema: { poblados: [11, 42], caminos: [26, 53] }, teja: { poblados: [15, 44], caminos: [35, 56] } } },
  dados: { px: [1300, 760], paleta: 'brasa', dados: [5, 3], zona: [0, 0, 1300, 760], cam: { pitch: 0.74, zoom: 0.17, yaw: -0.2 }, libre: [6.95, -1.62], piezas: P1 },
  cobro: { px: [1300, 860], sobre: ['hex', 6], dy: -0.12, cam: { pitch: 0.98, zoom: 0.36 }, piezas: P1, brilla: [6] },
  donde: { px: [1300, 900], sobre: ['cruce', 14], dx: 0.1, dy: 0.05, cam: { pitch: 1.24, zoom: 0.40 }, piezas: { rojo: { poblados: [1], caminos: [20, 16] }, azul: { poblados: [29], caminos: [36] } } },
  puerto: { px: [1300, 800], sobre: ['borde', 48], dx: 0.15, dy: -0.05, cam: { pitch: 0.86, zoom: 0.30, yaw: 0.1 }, piezas: { rojo: { poblados: [35], caminos: [45] }, azul: { poblados: [22], caminos: [30] } } },
  ladron: { px: [1300, 860], paleta: 'brasa', sobre: ['hex', 6], dy: -0.05, cam: { pitch: 0.74, zoom: 0.215, yaw: -0.12 }, piezas: P1, ladron: 6 },
  ruta: { px: [1300, 760], sobre: ['cruce', 19], dx: 0.35, dy: 0.05, cam: { pitch: 1.20, zoom: 0.44 }, piezas: { rojo: { poblados: [1, 31], caminos: [20, 22, 21, 25, 41, 39, 38] } } },
  corte: { px: [1300, 760], sobre: ['cruce', 19], dx: 0.35, dy: 0.05, cam: { pitch: 1.20, zoom: 0.44 }, piezas: { rojo: { poblados: [1, 31], caminos: [20, 22, 21, 25, 41, 39, 38] }, azul: { poblados: [18], caminos: [23] } } },
  noche: { px: [1300, 860], paleta: 'faro', sobre: ['hex', 9], cam: { pitch: 0.56, zoom: 0.46, yaw: 0.25 }, piezas: { rojo: { poblados: [30, 1], ciudades: [21, 34, 23], caminos: [41, 43, 24, 28, 44, 39, 40, 20, 22] }, azul: { poblados: [18, 4], ciudades: [38], caminos: [23, 7, 4, 52, 49] }, crema: { ciudades: [36, 44], poblados: [11], caminos: [45, 48, 56, 12] }, teja: { poblados: [15, 48], ciudades: [25], caminos: [35, 37, 63] } } },
  ganar: { px: [1300, 860], paleta: 'brasa', sobre: ['hex', 10], cam: { pitch: 0.50, zoom: 0.44, yaw: -0.35 }, piezas: { rojo: { poblados: [30], ciudades: [21, 34, 23], caminos: [41, 43, 24, 28, 44, 39, 40] }, azul: { poblados: [18], caminos: [23, 7] }, crema: { ciudades: [36], caminos: [45, 48] } } },
};
// Las parejas "sin" y "con" de los doce efectos: fx1a … fx12b
const F = { px: [1280, 960] }, casas = { rojo: { poblados: [11, 24], ciudades: [21], caminos: [12, 24, 26, 28, 30] }, azul: { ciudades: [9, 23], caminos: [13, 14] }, crema: { poblados: [6] } };
const VISTAS = [
  { paleta: 'mediodia', sobre: ['hex', 4], cam: { pitch: 0.86, zoom: 0.17 } },
  { paleta: 'brasa', sobre: ['hex', 5], cam: { pitch: 0.62, zoom: 0.16 } },
  { paleta: 'brasa', libre: [3.86, 3.0], cam: { pitch: 0.55, yaw: -0.8 }, cerca: 0.12 },
  { paleta: 'mediodia', sobre: ['cruce', 21], cam: { pitch: 0.70, zoom: 0.15 }, piezas: casas },
  { paleta: 'mediodia', sobre: ['cruce', 24], dx: -0.1, cam: { pitch: 0.80, zoom: 0.17 }, piezas: casas },
  { paleta: 'brasa', sobre: ['hex', 6], cam: { pitch: 0.46, zoom: 0.17, yaw: 0.75 }, piezas: casas },
  { paleta: 'brasa', libre: [4.69, 5.12], cam: { pitch: 0.42, yaw: 0.6 }, cerca: 0.20 },
  { paleta: 'mediodia', sobre: ['borde', 14], dx: 0.5, dy: -0.35, cam: { pitch: 1.05, zoom: 0.24 }, piezas: casas },
  { paleta: 'faro', sobre: ['cruce', 21], cam: { pitch: 0.42, yaw: -0.4 }, cerca: 0.20, piezas: casas },
  { paleta: 'faro', cam: { pitch: 0.46, zoom: 0.62, yaw: 0.1 }, dy: 1.6, piezas: casas },
  { paleta: 'faro', sobre: ['cruce', 23], cam: { pitch: 0.62, zoom: 0.17, yaw: -0.15 }, piezas: casas },
  { paleta: 'brasa', cam: { pitch: 0.62, zoom: 0.55, yaw: -0.2 }, piezas: casas },
];
VISTAS.forEach((v, i) => { ESCENAS[`fx${i + 1}a`] = { ...F, ...v, fx: [i] }; ESCENAS[`fx${i + 1}b`] = { ...F, ...v }; });
// Ampliaciones: el tablero de cada ejemplo, después de tantos pasos
const L = (lec, hasta, sobre, zoom, o = {}) => ({ px: [1300, 860], lec, hasta, sobre, ...o, cam: { pitch: 0.98, zoom, ...o.cam } });
Object.assign(ESCENAS, {
  l_mar: L('mar', 5, ['cruce', 56], 0.34, { dx: 0.35, dy: 0.1 }), l_murallas: L('murallas', 2, ['flota'], 0.40, { dx: -0.6, dy: -0.4, zona: [240, 40, 820, 580], islas: [[420, 650, 460, 160], [20, 90, 200, 130], [1080, 90, 200, 130]] }), l_guardias: L('mejora', 3, ['cruce', 18], 0.28), l_pesca: L('pesca', 3, ['cruce', 9], 0.34), l_rios: L('rios', 4, ['borde', 41], 0.34),
  l_caravanas: L('caravanas', 5, ['cruce', 20], 0.36), l_asalto: L('asalto', 5, ['hex', 6], 0.32), l_carretas: L('carretas', 4, ['cruce', 43], 0.36), l_rumbo: L('rumbo', 5, ['cruce', 47], 0.42), l_calas: L('calas', 4, ['hex', 24], 0.36),
  l_faros: L('faros', 4, ['hex', 27], 0.34, { dx: -0.6 }), l_telares: L('telares', 3, ['hex', 17], 0.40), l_nidos: L('nidos', 6, ['hex', 0], 0.36, { dx: 0.9, dy: -1.15 }),
});
// Mezclas: un recorte pequeño para cada pareja
const X = (lec, hasta, sobre, zoom, o = {}) => ({ ...L(lec, hasta, sobre, zoom, o), px: [840, 700] });
Object.assign(ESCENAS, {
  x_mar_murallas: X('mar+murallas', 4, ['cruce', 56], 0.24), x_mar_pesca: X('mar+pesca', 3, ['cruce', 55], 0.28), x_mar_rios: X('mar+rios', 4, ['borde', 74], 0.26), x_mar_caravanas: X('mar+caravanas', 5, ['cruce', 55], 0.26), x_mar_asalto: X('mar+asalto', 3, ['hex', 25], 0.28), x_mar_carretas: X('mar+carretas', 4, ['cruce', 71], 0.30),
  x_murallas_pesca: X('murallas+pesca', 2, ['cruce', 9], 0.30), x_murallas_rios: X('murallas+rios', 1, ['cruce', 19], 0.30), x_murallas_caravanas: X('murallas+caravanas', 5, ['cruce', 20], 0.28), x_murallas_asalto: X('murallas+asalto', 4, ['hex', 6], 0.28), x_murallas_carretas: X('murallas+carretas', 1, ['cruce', 43], 0.30),
  x_rumbo_murallas: X('rumbo+murallas', 2, ['cruce', 83], 0.30), x_rumbo_pesca: X('rumbo+pesca', 3, ['hex', 8], 0.34, { dx: -0.4, dy: -0.9 }), x_rumbo_rios: X('rumbo+rios', 2, ['borde', 129], 0.30, { dy: 0.75 }), x_rumbo_caravanas: X('rumbo+caravanas', 6, ['cruce', 66], 0.32),
});
// Los nueve mapas de «Mar abierto», desde arriba
for (const k of ['costas', 'archipielago', 'niebla', 'dunas', 'faros', 'telares', 'obras', 'nidos', 'mundo']) ESCENAS['m_' + k] = { px: [560, 520], n: 4, semilla: 5, con: ['mar'], esc: { mar: k }, cam: { pitch: 1.36, zoom: 0.80 } };
ESCENAS.l_dos = { px: [1300, 860], n: 2, semilla: 5, con: ['dos'], cam: { pitch: 1.0, zoom: 0.66 }, piezas: { rojo: { poblados: [30, 1], ciudades: [21], caminos: [37, 36, 20, 22, 21, 25] }, azul: { poblados: [44, 34], ciudades: [36], caminos: [56, 58, 46, 45] }, crema: { poblados: [11, 24], caminos: [12, 11, 29] }, teja: { poblados: [16, 39], caminos: [17, 34, 50] } } };
// Las cinco grandes obras terminadas, en la isla de su dueño
for (const k of ['fanal', 'acueducto', 'jardines', 'mirador', 'lonja']) ESCENAS['o_' + k] = { px: [420, 340], n: 3, semilla: 3, con: ['mar'], esc: { mar: 'obras' }, piezas: { rojo: { obra: k, nivel: 4 } }, zona: [120, 0, 180, 130], islas: [[20, 190, 380, 140], [2, 2, 60, 30], [350, 2, 60, 30]], sobre: ['obra'], cerca: 0.145, dx: 0.30, dy: 1.75, cam: { pitch: 0.62, yaw: -0.25 } };
ESCENAS.m_grande = { px: [1300, 860], n: 4, semilla: 5, con: ['mar'], esc: { mar: 'costas' }, cam: { pitch: 1.24, zoom: 0.74 } };
