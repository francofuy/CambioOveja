// Láminas de «Jugar con amigos» para la guía: la pantalla común y las dos vistas del móvil, dados y mano. Uso: node pagina.mjs guiones/amigos.mjs carpeta [tele|puno]
import fs from 'node:fs';
const monta = async (q) => { const tele = q === true; // una partida empezada, sin red: el árbitro o un cable de mentira
  const { Sala } = await import('./js/sala.js'), { Partida } = await import('./js/motor.js'), { decidir } = await import('./js/ia.js'); app.aj.con = []; const G = [['Ana', 'rojo'], ['Luis', 'azul'], ['Marta', 'crema'], ['Bruno', 'teja']], P = new Partida({ jugadores: G.map(([nombre, color], i) => ({ nombre, color, bot: i > 0, fino: 1 })), semilla: 77, tablero: 'equilibrado', primero: 0 }), fase = tele ? 'jugar' : q.fase; for (let k = 0; k < 5000 && !(P.J.ronda > 34 && P.J.turno === 0 && P.J.fase === fase); k++) P.hacer(decidir(P, P.quien()[0]));
  P.J.jug.forEach((p, i) => { p.m = [[2, 1, 2, 1, 0], [1, 2, 0, 1, 1], [0, 1, 2, 1, 0], [1, 1, 0, 0, 2]][i]; }); P.J.jug[0].cartas = tele || q.fase === 'tirar' ? [] : [{ t: 'guardia', r: 3 }]; app.prueba = true; if (tele) { const S = app.salon = new Sala(() => {}); S.codigo = 'KXWP'; S.P = P; app.aMesa(() => app.mesa.enRed(P.J, S.cable)); } else { app.aMesa(() => app.mesa.enRed(P.J, { cola: [], yo: 0, tele: false, pend: false, llega: () => new Promise(() => {}), corte: () => new Promise(() => {}), manda() {}, ofertas: new Map() })); }
  await new Promise((r) => setTimeout(r, 600)); const M = app.mesa, E = app.E; if (tele) M.avisa('Turno de Ana', { j: 0 }); else if (fase === 'tirar') { app.prueba = false; M.cubilete(true); } else M.reposo();
};
const PARTES = {
  async tele({ abre, foto, dir }) { const p = await abre({ w: 1280, h: 720, dpr: 2, q: 'paleta=mediodia' }); await p.evaluate(monta, true); await foto(p, dir + '/tele.png'); },
  async puno({ abre, dir }) { for (const [n, fase] of [['puno', 'tirar'], ['mando', 'jugar']]) { const p = await abre({ w: 844, h: 390, dpr: 3, tacto: true, q: 'paleta=mediodia' }); await p.evaluate(monta, { fase }); await p.waitForTimeout(900); await p.screenshot({ path: `${dir}/${n}.png` }); } },
};
export default async ({ abre, foto, args }) => { const [dir, ...cuales] = args; fs.mkdirSync(dir, { recursive: true }); for (const n of cuales.length ? cuales : Object.keys(PARTES)) { await PARTES[n]({ abre, foto, dir }); console.log(n, 'lista'); } };
