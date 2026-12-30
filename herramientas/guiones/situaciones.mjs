// Situaciones poco frecuentes, montadas a propósito, con su foto y el texto que se enseña: el ladrón en la laguna y en las dos marismas, la cesta de peces llena, una ciudad en ruinas y el mastín sin dueño.
// node herramientas/pagina.mjs herramientas/guiones/situaciones.mjs ancho alto tacto(0|1) prefijo-de-fotos [lago,marisma,marisma2,mueve,cesta,ruinas,obra,perro]
export default async ({ abre, foto, args }) => {
  const [w = '1280', h = '800', t = '0', pref = 'sit', cuales = 'lago,marisma,marisma2,mueve,cesta,ruinas,obra,perro'] = args, tacto = t === '1', p = await abre({ w: +w, h: +h, tacto, q: 'paleta=brasa' });
  await p.evaluate(async () => {
    const { Partida, HEX, CRUCE, BORDE } = await import('./js/motor.js'), { EQUIPOS } = await import('./js/paletas.js'), ia = await import('./js/ia.js'), { pesca } = await import('./js/caminos.js'), { murallas } = await import('./js/murallas.js'), { asalto } = await import('./js/asalto.js'); await app.E.paquetes(['pesca', 'murallas', 'asalto', 'rios']);
    const crea = (con, n = 3, s = 7, vueltas = 5) => { const P = new Partida({ jugadores: ['Mar', 'Nerea', 'Bruno'].slice(0, n).map((nombre, i) => ({ nombre, bot: i > 0, color: Object.keys(EQUIPOS)[i], fino: 1 })), semilla: s, primero: 0, con }), J = P.J; let k = 0; while (k++ < 3000 && !(J.ronda >= vueltas * n && J.turno === 0 && J.fase === 'jugar' && !J.espera.length)) { const j = P.quien()[0]; P.hacer(ia.decidir(P, j) || ia.segura(P, j)); } return P; };
    const pon = (P) => { app.mesa.deja?.(); document.querySelectorAll('dialog[open]').forEach((d) => d.close()); app.aMesa(() => app.mesa.sigue(JSON.parse(JSON.stringify(P.J)))); };
    window.caso = {
      lago() { const P = crea(['pesca']), J = P.J; J.ladron = pesca.lago(P); pon(P); return 'laguna ' + J.ladron; },
      marisma() { const P = crea(['rios'], 3, 7, 1), J = P.J; J.ladron = P.refugio(); pon(P); return 'marisma ' + J.ladron; },
      marisma2() { const P = crea(['rios'], 3, 7, 1), J = P.J; J.ladron = J.hex.findLastIndex((h) => h.t === 'marisma'); pon(P); return 'marisma ' + J.ladron; },
      mueve() { const P = crea(['pesca']), J = P.J; J.fase = 'ladron'; J.vuelve = 'jugar'; pon(P); window.L = pesca.lago(P); return 'ladrón, laguna ' + window.L; },
      cesta() { const P = crea(['pesca']), J = P.J; J.jug[0].peces = [1, 1, 2, 2, 3, 3, 3]; J.espera = [{ j: 0, que: 'cesta' }]; pon(P); return J.jug[0].peces.join(); },
      ruinas() { const P = crea(['murallas']), J = P.J, p = J.jug[0]; while (p.poblados.length < 5) p.poblados.push(P.sitiosPoblado(0, true)[0]); while (p.ciudades.length < 2) p.ciudades.push(P.sitiosPoblado(0, true)[0]); J.espera = [{ j: 0, que: 'pierde' }]; pon(P); return p.ciudades.join(); },
      obra() { const P = crea(['murallas']), J = P.J, p = J.jug[0]; while (p.poblados.length < 5) p.poblados.push(P.sitiosPoblado(0, true)[0]); while (p.ciudades.length < 2) p.ciudades.push(P.sitiosPoblado(0, true)[0]); murallas.saquea(P, 0, p.ciudades[0], []); p.m = [3, 3, 3, 3, 3, 0, 0, 0]; pon(P); return JSON.stringify(p.ruinas); },
      perro() { const P = crea(['asalto', 'dos'], 2), J = P.J, F = HEX[J.asalto.f].e, E = BORDE.map((_, e) => e).filter((e) => P.tierra(e) && !F.includes(e)); J.jug[0].mastines = [E[4], E[20]]; J.jug[1].mastines = []; J.asalto.ajeno = E[30]; J.fase = 'jugar'; P.hacer({ t: 'fin' }); pon(P); return J.fase + ' ' + asalto.moviles(P, 0).join(); },
    };
  });
  for (const c of cuales.split(',')) {
    console.log(c, await p.evaluate((c) => window.caso[c](), c)); await p.waitForTimeout(300); if (['lago', 'marisma', 'marisma2'].includes(c)) await p.evaluate(async () => { const { HEX } = await import('./js/motor.js'), h = app.mesa.J.ladron; app.E.vuela({ x: HEX[h].x, y: HEX[h].y, zoom: 0.3 }); });
    if (c === 'obra') { await p.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => /^Ciudad/.test((x.getAttribute('aria-label') || x.textContent).trim())); b.id = 'pon_ciudad'; }); if (tacto) await p.tap('#pon_ciudad'); else await p.click('#pon_ciudad'); await p.waitForTimeout(250); }
    if (c === 'mueve') { await p.evaluate(() => { const M = app.mesa; M.sel.id = window.L; M.E.elige(window.L); M.avisoSel(); }); await p.waitForTimeout(100); }
    await foto(p, `${pref}_${c}.png`); console.log('   ', await p.evaluate(() => (document.querySelector('dialog[open]')?.innerText || document.querySelector('.aviso')?.innerText || '').replace(/\s+/g, ' ')));
  }
};
