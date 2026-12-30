// Partidas empezadas con una versión anterior del juego y seguidas con esta: ¿se ofrecen al abrir?, ¿se acaban sin jugadas rechazadas?
// node herramientas/casos/previas.mjs carpeta-de-la-version-anterior [semillas] ["mezcla;mezcla@mapa@personas;…"] [parte/partes]
import path from 'node:path'; import fs from 'node:fs'; import { pathToFileURL } from 'node:url';
import { Partida } from '../../js/motor.js'; import { decidir, segura } from '../../js/ia.js'; import { HAY } from '../../js/ampliaciones.js'; import { ajusta } from '../../js/combinaciones.js';
const TODAS = 'base;mar;mar@archipielago;mar@niebla;mar@dunas;mar@faros;mar@telares;mar@obras;mar@nidos;mar@mundo;murallas;pesca;rios;caravanas;asalto;carretas;rumbo;amistoso;muelles;sucesos;dos;mar+murallas;mar+pesca;mar+rios;mar+caravanas;mar+asalto;mar+carretas;murallas+rios;murallas+pesca;murallas+caravanas;murallas+asalto;murallas+carretas;rumbo+pesca;rumbo+rios;rumbo+caravanas;rumbo+murallas;rumbo@costas@2;pesca+dos;rios+dos;caravanas+dos;asalto+dos;carretas+dos;murallas+dos;mar+dos;asalto@costas@4;carretas@costas@4;rumbo@costas@4';
const [vieja, n = '3', lista = '', parte = '0/1'] = process.argv.slice(2); if (!vieja) { console.log('Falta la carpeta de la versión anterior.'); process.exit(1); }
const de = (f) => import(pathToFileURL(path.resolve(vieja, 'js', f)).href), V = await de('motor.js'), I = await de('ia.js'), [q, Q] = parte.split('/').map(Number);
const cuerpo = fs.readFileSync(new URL('../../js/principal.js', import.meta.url), 'utf8').match(/\n  valida\(J\) (\{.*\})\n/)[1], valida = new Function('HAY', 'Partida', 'J', cuerpo).bind(null, HAY, Partida);   // la misma condición que usa la pantalla de inicio
let T = { si: 0, no: 0, acaban: 0, rechazos: 0 };
for (const c of (lista || TODAS).split(';').filter((_, i) => i % Q === q)) {
  const [cc, mapa = 'costas', njs] = c.split('@'), con = ajusta(cc === 'base' ? [] : cc.split('+'), { mar: mapa }).con, k = con.includes('dos') ? 2 : +(njs || 3), r = { si: 0, no: 0, acaban: 0, rechazos: 0 }, err = new Map(), apunta = (m) => err.set(m, (err.get(m) || 0) + 1);
  for (let g = 0; g < +n; g++) for (const corte of [3, 25, 90, 200, 380]) {
    let E; try { const P = new V.Partida({ semilla: 500 + g, jugadores: Array.from({ length: k }, () => ({ fino: 0.9 })), con, esc: { mar: mapa } }); for (let i = 0; i < corte && P.J.fase !== 'fin'; i++) { const j = P.quien()[0]; try { P.hacer(I.decidir(P, j)); } catch { P.hacer(I.segura(P, j)); } } if (P.J.fase === 'fin') continue; E = JSON.parse(JSON.stringify(P.J)); } catch (e) { apunta('la versión anterior falla: ' + e.message); continue; }
    if (!valida(E)) { r.no++; continue; } r.si++;
    const P = new Partida({ J: E }), J = P.J; for (let p = 0; J.fase !== 'fin' && p < 6000; p++) { const j = P.quien()[0]; let a; try { a = decidir(P, j); P.hacer(a); } catch (e) { r.rechazos++; apunta(`${J.fase} ${J.espera?.[0]?.que || ''} ${JSON.stringify(a)?.slice(0, 80)} ${e.message}`); try { P.hacer(segura(P, j)); } catch (e2) { apunta('ni la salida segura: ' + e2.message); break; } } }
    if (J.fase === 'fin') r.acaban++; else apunta(`corte ${corte}, semilla ${500 + g}: se queda en ${J.fase}`);
  }
  for (const x in T) T[x] += r[x]; console.log(`${c.padEnd(26)} se ofrecen ${r.si}, no ${r.no}, acaban ${r.acaban}, rechazos ${r.rechazos}${[...err].slice(0, 4).map(([m, x]) => `\n    ${x}× ${m}`).join('')}`);
}
console.log(`En total se ofrecen ${T.si}, no se ofrecen ${T.no}, acaban ${T.acaban}, jugadas rechazadas ${T.rechazos}`);
