// Pantallas para la guía: la mesa en el móvil con la posición de cada parte, una ficha en la mano y el panel de cambios.
// Uso: node pagina.mjs guiones/pantallas.mjs carpeta [movil|mano|trato]
import fs from 'node:fs';
const juega = async ([hasta, cartas]) => {   // lleva la partida hasta mi turno de esa ronda y me da una mano concreta
  const app = window.app; app.aMesa(() => app.mesa.nueva({ nombre: 'Tú', color: 'rojo', rivales: 3, nivel: 'normal', tablero: 'equilibrado', semilla: 77 })); const M = app.mesa, { decidir } = await import('./js/ia.js'), espera = (ms) => new Promise((r) => setTimeout(r, ms));
  for (let k = 0; k < 6000; k++) { await espera(2); const J = M.J, yo = M.yo; if (M.sel) { const a = decidir(M.P, yo); M.sel.fin(a.v ?? a.e ?? a.h); continue; } if (M.manda) { const a = decidir(M.P, yo); if (J.ronda > hasta && J.fase === 'jugar') break; if (['ciudad', 'poblado', 'camino', 'comprar', 'tirar', 'fin', 'banco'].includes(a.t)) M.envia(a); else M.envia({ t: J.fase === 'tirar' ? 'tirar' : 'fin' }); continue; } const d = document.querySelector('dialog.de-mesa'); if (d) { d.querySelectorAll('.paso:not(:disabled)[aria-label^="Añadir"]').forEach((b) => b.click()); d.querySelector('footer .gordo:not(:disabled)')?.click(); } document.querySelector('.aviso .botones button')?.click(); }
  const J = M.J, me = J.jug[M.yo]; me.m = cartas; me.cartas = [{ t: 'guardia', r: 3 }]; J.jug.forEach((q, i) => { if (i !== M.yo) q.m = q.m.map((n) => Math.min(n, 2)); }); M.pinta(); M.reposo(); M.mide(true);
};
const PARTES = {
  async movil({ abre, foto, dir }) {
    const p = await abre({ w: 390, h: 780, dpr: 3, tacto: true, q: 'paleta=mediodia' }); await p.evaluate(juega, [22, [2, 1, 2, 1, 0]]); await foto(p, dir + '/pantalla.png');
    const r = await p.evaluate(() => { const c = (s) => { const e = document.querySelector(s).getBoundingClientRect(); return [e.left, e.top, e.width, e.height].map(Math.round); }, E = app.E; return { vecinos: c('.rincon.r1'), aviso: c('.aviso'), utiles: c('.utiles'), mia: c('.mia'), placa: c('.placa'), mano: c('.mano'), naipes: c('.naipes'), acciones: c('.acciones'), balsa: E.proyecta(E.bal[0], E.bal[1], 0.2).map(Math.round) }; }); fs.writeFileSync(dir + '/pantalla.json', JSON.stringify(r)); console.log(JSON.stringify(r));
  },
  // Mi isla con un poblado en la mano, camino de un cruce libre
  async mano({ abre, foto, dir }) {
    const p = await abre({ w: 1280, h: 800, dpr: 3, q: 'paleta=mediodia' }); await p.evaluate(juega, [14, [2, 1, 1, 2, 2]]);
    const r = await p.evaluate(async () => {
      const M = app.mesa, P = M.P, J = M.J, E = app.E, yo = M.yo, me = J.jug[yo]; for (let k = 0; k < 3 && !P.sitiosPoblado(yo).length; k++) { const L = P.sitiosCamino(yo); let m = L[0]; for (const e of L) { me.caminos.push(e); const n = P.sitiosPoblado(yo).length; me.caminos.pop(); if (n) { m = e; break; } } me.caminos.push(m); } E.piezas(J, false); M.pinta();
      const pr = (z) => E.proyecta((z[0] + z[1]) / 2, (z[2] + z[3]) / 2, 0.15), pila = pr(E.zona3('poblado')); M.obra('poblado'); const V = P.sitiosPoblado(yo).map((v) => [v, E.proyecta(...E.punto('cruce', v))]).sort((a, b) => b[1][1] - a[1][1]), v = V[0][0]; M.sel.id = v; E.elige(v); M.avisoSel(); const m = document.querySelector('.mia').getBoundingClientRect(); return { pila, sitio: V[0][1], cx: m.left + m.width / 2 + 2 };
    }); const W = 600, H = 420, x = Math.round(r.cx - W / 2), y = 800 - H; await foto(p, dir + '/mano-toda.png'); await p.screenshot({ path: dir + '/mano.png', clip: { x, y, width: W, height: H }, animations: 'disabled' });
    fs.writeFileSync(dir + '/mano.json', JSON.stringify({ w: W * 3, h: H * 3, pila: [(r.pila[0] - x) * 3, (r.pila[1] - y) * 3], sitio: [(r.sitio[0] - x) * 3, (r.sitio[1] - y) * 3] })); console.log('mano', JSON.stringify(r));
  },
  async trato({ abre, dir }) {
    const p = await abre({ w: 390, h: 780, dpr: 3, tacto: true, q: 'paleta=mediodia' }); await p.evaluate(juega, [22, [3, 2, 2, 1, 0]]);
    await p.evaluate(async () => { const J = app.mesa.J, N = ['madera', 'lana', 'trigo', 'arcilla', 'mineral'], M = app.mesa, un = () => new Promise((r) => setTimeout(r, 60)), pulsa = (s) => document.querySelector(s).click(); let ya = false;
      for (const h of [[1, 2, 1, 2, 1], [0, 1, 1, 2, 2], [0, 2, 0, 3, 1], [1, 0, 2, 2, 2], [2, 0, 1, 2, 2]]) { if (ya) break; J.jug.forEach((q, i) => { if (i !== M.yo) q.m = h.map((x, k) => ((k + i) % 3 ? x : Math.max(x - 1, 0))); }); for (const [d, q] of [[0, 3], [0, 4], [1, 3], [2, 4], [1, 4]]) { document.querySelectorAll('dialog').forEach((x) => x.close()); await un(); M.comercio(); await un(); pulsa(`[aria-label="Dar ${N[d]}"]`); pulsa(`[aria-label="Pedir ${N[q]}"]`); pulsa('.pagina:not([hidden]) footer button'); await un(); const n = document.querySelectorAll('.resp button').length; if (n === 1 || n === 2) { ya = true; break; } } } if (!ya) throw new Error('nadie acepta el trato'); document.activeElement?.blur(); });
    await p.waitForTimeout(300); const d = await p.$('dialog.hoja'); await d.screenshot({ path: dir + '/trato.png', animations: 'disabled' }); console.log('trato listo');
  },
};
export default async ({ abre, foto, args }) => { const [dir, ...cuales] = args; fs.mkdirSync(dir, { recursive: true }); for (const n of cuales.length ? cuales : Object.keys(PARTES)) await PARTES[n]({ abre, foto, dir }); };
