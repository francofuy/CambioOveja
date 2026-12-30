// Que el barco llegue de cualquier puerto a cualquier isla, en todos los mapas, sin atravesar nada: ancho alto tacto [mitad: 0|1]
export default async ({ abre, args }) => {
  const [w = '1280', h = '800', t = '0', mitad] = args, p = await abre({ w: +w, h: +h, tacto: t === '1', q: 'paleta=brasa' }); await p.evaluate(() => Promise.all([app.E.paquetes(['mar', 'murallas', 'pesca', 'rumbo']), app.E.paquete('puerto')]));
  const L = await p.evaluate(async () => {
    const A = await import('./js/ampliaciones.js'), { Partida } = await import('./js/motor.js'), { decidir } = await import('./js/ia.js'); const mapas = Object.keys(A.AMPLIACIONES.mar.mapas || A.AMPLIACIONES.mar.esc || {}); return [mapas.length ? mapas : Object.keys(A.AMPLIACIONES.mar), Object.keys(A.AMPLIACIONES)];
  }); console.log(JSON.stringify(L));
  const casos = [[[]], [[]], [['murallas']], [['pesca']], [['rios']], [['asalto']], [['caravanas']], [['carretas']], [['murallas', 'asalto']], ...L[0].map((m) => [['mar'], m]), ...L[0].slice(0, 4).map((m) => [['mar', 'murallas'], m])]; let mal = 0, total = 0, ms = 0;
  for (const [i, [con, esc]] of casos.entries()) {
    if (mitad !== undefined && i % 2 !== +mitad) continue;
    const r = await p.evaluate(async ([con, esc, i]) => {
      document.querySelectorAll('dialog[open]').forEach((d) => d.close()); app.aMesa(() => app.mesa.nueva({ nombre: 'Prueba', color: 'rojo', rivales: 3, nivel: 'normal', semilla: 40 + i, con, esc: esc ? { mar: esc } : {} })); document.querySelectorAll('dialog[open]').forEach((d) => d.close()); const E = app.E, J = app.mesa.J; for (let k = 0; k < 60; k++) E.avanza(0.1); const o = { con: con.join('+') || 'básica', esc, puertos: J.puertos.length, n: 0, sin: [], roza: [], ms: 0, largo: 0, fuera: 0 };
      for (const q of J.puertos) for (let j = 0; j < 4; j++) { if (!E.islas?.[j]) continue; const t0 = performance.now(), V = E.comercia(j, [q.e], 0, 1, 3, 1); o.ms = Math.max(o.ms, performance.now() - t0); o.n++; if (!V) { o.sin.push(`${q.e}>${j}`); continue; } const Y = E.viajes.pop(), S = E.escollos(); let m = 9; for (let k = 0.03; k < 0.98; k += 0.02) m = Math.min(m, E.holgura(S, ...E.enRuta(Y.V.C, k))); o.largo = Math.max(o.largo, Y.V.C.l); if (m < 0.13) o.roza.push(`${q.e}>${j}:${m.toFixed(2)}`); if (!Y.V.a.ve) o.fuera++; } E.viajes = []; return o;
    }, [con, esc, i]).catch((e) => ({ error: e.message.slice(0, 300), con, esc })); total += r.n || 0; ms = Math.max(ms, r.ms || 0); if (r.error || r.sin.length || r.roza.length) mal++; console.log(r.error ? 'ERROR ' + JSON.stringify(r) : `${r.con} ${r.esc || ''}: ${r.puertos} puertos, ${r.n} viajes, más largo ${r.largo.toFixed(1)}, ${r.ms.toFixed(0)} ms` + (r.sin.length ? `, sin ruta ${r.sin.join(' ')}` : '') + (r.roza.length ? `, roza ${r.roza.join(' ')}` : '') + (r.fuera ? `, atraque fuera de la vista ${r.fuera}` : ''));
  } console.log(total, 'viajes, máximo', ms.toFixed(0), 'ms;', mal ? mal + ' mapas con algo que mirar' : 'todo bien');
};
