// Una partida con ampliaciones, ya empezada, en tiempo real (sin modo de prueba): animaciones, esperas y sonido de cada suceso.
// node herramientas/pagina.mjs herramientas/guiones/vivo-amplia.mjs "asalto,murallas" ronda segundos [prefijo de fotos] [mapa de «Mar abierto»]
export default async ({ b, args, fallos }) => {
  const [mods, ronda, seg, pref, mapa = 'costas'] = args, con = mods.split(','), dos = con.includes('dos'), c = await b.newContext({ viewport: { width: 1000, height: 640 } }), p = await c.newPage(), T0 = Date.now();
  p.on('console', (m) => { if ((m.type() === 'error' || m.type() === 'warning') && !m.text().includes('ReadPixels')) { fallos.push(1); console.log('[' + m.type() + ']', m.text().slice(0, 400)); } }); p.on('pageerror', (e) => { fallos.push(1); console.log('[pagina]', e.message, (e.stack || '').split('\n').slice(1, 3).join(' ')); });
  await c.addInitScript((a) => { if (!localStorage.getItem('cambio-oveja:ajustes')) localStorage.setItem('cambio-oveja:ajustes', JSON.stringify(a)); }, { paleta: 'brasa', calidad: 'minima', ritmo: 'rapido', rivales: dos ? 1 : 3, con, esc: { mar: mapa, rumbo: 'calas+almadraba+ambar' }, ofertas: false });
  await p.goto('http://localhost:8123/index.html'); await p.waitForFunction('window.app && app.donde === "menu"', null, { timeout: 60000 });
  const e0 = await p.evaluate(async ([con, dos, ronda, mapa]) => {
    const { Partida } = await import('/js/motor.js'), { decidir } = await import('/js/ia.js'), { EQUIPOS } = await import('/js/paletas.js'), cs = Object.keys(EQUIPOS); let P; for (let sem = 2; sem < 20; sem++) { P = new Partida({ jugadores: ['Tú', 'Nerea', 'Bruno', 'Olaia'].slice(0, dos ? 2 : 4).map((n, i) => ({ nombre: n, color: cs[i], bot: i > 0, fino: 1 })), semilla: sem, con, esc: { mar: mapa, rumbo: 'calas+almadraba+ambar' } }); while (P.J.fase !== 'fin' && !(P.J.ronda >= ronda && P.J.fase === 'tirar' && P.J.turno === 0)) P.hacer(decidir(P, P.quien()[0])); if (P.J.fase !== 'fin') break; }
    await app.E.paquetes(con); const M = app.mesa, n0 = M.narra.bind(M); window.vio = {}; M.humano = async (j) => decidir(M.P, j);   // quien juega decide solo: así se ve todo lo demás sin tocar nada
    M.narra = async (S) => { const t = performance.now(); await n0(S); const d = performance.now() - t; for (const s of S) window.vio[s.t] = (window.vio[s.t] || 0) + 1; if (d > 12000) console.warn('narración larga', Math.round(d), S.map((s) => s.t).join(' ')); }; app.aMesa(() => M.sigue(P.J)); return [P.J.fase, P.J.ronda];
  }, [con, dos, +ronda, mapa]); let fotos = 0, quieto = 0, ult = '';
  while (Date.now() - T0 < +seg * 1000) {
    const q = await p.evaluate(() => { const J = app.mesa.J; document.querySelectorAll('dialog.de-mesa[open]').forEach((d) => d.close()); return J.fase === 'fin' ? 'fin' : JSON.stringify([J.ronda, J.turno, J.fase, window.vio]); }); if (q === 'fin') break; quieto = q === ult ? quieto + 1 : 0; ult = q; if (quieto > 120) { console.log('QUIETO', q); break; } if (pref && fotos < 5 && (Date.now() - T0) / 1000 > 12 + fotos * 7.3) await p.screenshot({ path: `${pref}_${fotos++}.png` }); await p.waitForTimeout(130);
  }
  console.log(mods, 'desde', e0.join(' '), 'hasta', await p.evaluate(() => [app.mesa.J.fase, app.mesa.J.ronda].join(' ')), JSON.stringify(await p.evaluate(() => window.vio)));
};
