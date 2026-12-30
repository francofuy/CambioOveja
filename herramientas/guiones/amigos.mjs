// Láminas de «Jugar con amigos» para la guía: la pantalla común y los dados grandes en el móvil. Uso: node pagina.mjs guiones/amigos.mjs carpeta [tele|puno]
import fs from 'node:fs';
const monta = async (tele) => {   // una partida empezada, sin red: el árbitro o un cable de mentira
  const { Sala } = await import('./js/sala.js'), { Partida } = await import('./js/motor.js'), { decidir } = await import('./js/ia.js'); app.aj.con = []; const G = [['Ana', 'rojo'], ['Luis', 'azul'], ['Marta', 'crema'], ['Bruno', 'teja']], P = new Partida({ jugadores: G.map(([nombre, color], i) => ({ nombre, color, bot: tele === 'x' || i > 0, fino: 1 })), semilla: 77, tablero: 'equilibrado', primero: 0 }), fase = tele ? 'jugar' : 'tirar'; for (let k = 0; k < 5000 && !(P.J.ronda > 34 && P.J.turno === 0 && P.J.fase === fase); k++) P.hacer(decidir(P, P.quien()[0]));
  P.J.jug.forEach((p, i) => { p.m = [[2, 1, 2, 1, 0], [1, 2, 0, 1, 1], [0, 1, 2, 1, 0], [1, 1, 0, 0, 2]][i]; }); app.prueba = true; if (tele) { const S = app.salon = new Sala(() => {}); S.codigo = 'KXWP'; S.P = P; app.aMesa(() => app.mesa.enRed(P.J, S.cable)); } else { app.aMesa(() => app.mesa.enRed(P.J, { cola: [], yo: 0, tele: false, pend: false, llega: () => new Promise(() => {}), corte: () => new Promise(() => {}), manda() {}, ofertas: new Map() })); }
  await new Promise((r) => setTimeout(r, 600)); const M = app.mesa, E = app.E; if (tele) M.avisa('Turno de Ana', { j: 0 }); else { app.prueba = false; M.cubilete(true); app.prueba = true; for (let i = 0; i < 44; i++) E.avanza(0.05); M.reposo(); }
};
const PARTES = {
  async tele({ abre, foto, dir }) { const p = await abre({ w: 1280, h: 720, dpr: 2, q: 'paleta=mediodia' }); await p.evaluate(monta, true); await foto(p, dir + '/tele.png'); },
  async puno({ abre, dir }) { const p = await abre({ w: 390, h: 780, dpr: 2, tacto: true, q: 'paleta=mediodia' }); await p.evaluate(monta, false); await p.evaluate(() => app.E.dibuja()); await p.screenshot({ path: dir + '/puno.png' }); },
};
export default async ({ abre, foto, args }) => { const [dir, ...cuales] = args; fs.mkdirSync(dir, { recursive: true }); for (const n of cuales.length ? cuales : Object.keys(PARTES)) { await PARTES[n]({ abre, foto, dir }); console.log(n, 'lista'); } };
