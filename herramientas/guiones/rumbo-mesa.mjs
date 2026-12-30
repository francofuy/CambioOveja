// La colocación inicial, el dado del mar y la conquista de una cala de «Rumbo incierto», con una foto de cada momento.
// node herramientas/pagina.mjs herramientas/guiones/rumbo-mesa.mjs ancho alto tacto carpeta [paleta]
export default async ({ abre, foto, args }) => {
  const [w = 1280, h = 800, t = '0', dir = '.', pal = 'faro'] = args, p = await abre({ w: +w, h: +h, tacto: t === '1', dpr: 1, previo: { ajustes: { paleta: pal, calidad: 'media', nivel: 'normal' } } });
  await p.evaluate(async () => {
    const { Partida } = await import('/js/motor.js'), { EQUIPOS } = await import('/js/paletas.js'), ia = await import('/js/ia.js'), { rumbo } = await import('/js/rumbo.js'); await app.E.paquetes(['rumbo']); window.R0 = rumbo;
    window.parte = (k, esc) => new Partida({ jugadores: ['Mar', 'Nerea', 'Bruno', 'Iker'].slice(0, k).map((nombre, i) => ({ nombre, bot: i > 0, color: Object.keys(EQUIPOS)[i], fino: 1 })), semilla: 5, primero: 0, con: ['rumbo'], esc: { rumbo: esc } });
    window.hasta = (P, f) => { let n = 0; while (!f(P) && P.J.fase !== 'fin' && n++ < 4000) { const j = P.quien()[0]; P.hacer(ia.decidir(P, j) || ia.segura(P, j)); } return P; };
    window.pon = (P) => { app.mesa.deja?.(); document.querySelectorAll('dialog[open]').forEach((d) => d.close()); app.aMesa(() => app.mesa.sigue(JSON.parse(JSON.stringify(P.J)))); };
  });
  const saca = async (n) => { await p.waitForTimeout(150); await foto(p, `${dir}/${n}.png`); console.log(n, JSON.stringify(await p.evaluate(() => ({ aviso: document.querySelector('.aviso')?.textContent.slice(0, 260), sel: app.mesa.sel?.pieza })))); };
  await p.evaluate(() => pon(hasta(parte(2, 'calas'), (P) => P.J.espera[0]?.que === 'baliza' && P.J.espera[0].j === 0))); await saca('1-baliza');
  await p.evaluate(() => pon(hasta(parte(3, 'calas'), (P) => P.J.paso >= 6 && P.J.turno === 0))); await saca('2-camino');
  await p.evaluate(() => pon(hasta(parte(3, 'calas'), (P) => P.J.espera[0]?.que === 'grada' && P.J.espera[0].j === 0))); await saca('3-grada');
  await p.evaluate(() => { const P = hasta(parte(3, 'almadraba'), (P) => P.J.fase === 'salida' && P.J.turno === 0 && R0.oteable(P) && P.J.jug[0].naves.length > 1); window.PA = P; pon(P); }); await saca('4-dado');
  await p.evaluate(() => { const P = PA, x = P.J.jug[0].naves[0], D = R0.alcance(P, 0, x.id), e = [...D].find(([, c]) => c.d === 1 && c.vale && c.h < 0)?.[0]; if (e !== undefined) P.hacer({ t: 'boga', n: x.id, via: [e] }); pon(P); }); await p.waitForTimeout(100); await p.evaluate(() => { app.mesa.timon = PA.J.jug[0].naves[0].id; app.mesa.sel?.fin({ otro: app.mesa.timon }); }); await saca('5-dado-a-medias');
  // Lo que se cuenta: cada aviso, por separado
  const cuenta = async (n, s, S = null) => { await p.evaluate(async ([s]) => { const { MESA_RUMBO: { narra } } = await import('/js/mesa-rumbo.js'); app.mesa.suelta0(); await narra[s.t](app.mesa, s, { pr: true, pausa: async () => {}, S: [s], i: 0 }); }, [s, S]); await saca(n); };
  await cuenta('6-atunes', { t: 'cardumen', j: 0, d: 4, h: await p.evaluate(() => +Object.keys(PA.J.rumbo.bancos).find((h) => !(h in PA.J.rumbo.oculto))) }); await cuenta('7-nada', { t: 'cardumen', j: 1, d: 2, h: -1, por: 'tapado' });
  await p.evaluate(() => { const P = hasta(parte(3, 'calas'), (P) => Object.values(P.J.rumbo.calas).some((c) => c.gente.length === 2) && P.J.turno === 0 && P.J.fase === 'jugar'); window.PC = P; pon(P); }); const c = await p.evaluate(() => +Object.keys(PC.J.rumbo.calas).find((h) => PC.J.rumbo.calas[h].gente.length === 2)); await cuenta('8-cae', { t: 'desembarca', j: 0, h: c, k: 1, n: 0, van: 3 });
  await cuenta('9-limpia', { t: 'limpia', h: c, n: 9, L: [0, 1] }); await cuenta('10-capitan', { t: 'capitan', j: 0, h: c, tiros: [[{ j: 0, d: 5, k: 1 }, { j: 1, d: 4, k: 2 }], [{ j: 0, d: 5, k: 2 }, { j: 1, d: 6, k: 1 }]] }); await cuenta('11-solo', { t: 'capitan', j: 1, h: c, tiros: [] });
  await p.evaluate(async () => { const { MESA_RUMBO } = await import('/js/mesa-rumbo.js'); app.mesa.suelta0(); MESA_RUMBO.encargos(app.mesa); }); await saca('12-encargos'); console.log((await p.evaluate(() => app.mesa.lineas.slice(-9).map((l) => l.texto || l.t || JSON.stringify(l)))).join('\n'));
};
