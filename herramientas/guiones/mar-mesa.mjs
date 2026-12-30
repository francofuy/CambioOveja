// Los cuatro escenarios de «Mar abierto» con piezas propias: el tablero al empezar y a media partida, y cada decisión con su foto.
// node herramientas/pagina.mjs herramientas/guiones/mar-mesa.mjs ancho alto tacto carpeta paleta [faros,telares,obras,nidos] [jugadores]
export default async ({ abre, foto, args }) => {
  const [w = 1280, h = 800, t = '0', dir = '.', pal = 'brasa', cuales = 'faros,telares,obras,nidos', nj = '3'] = args, L = cuales.split(','), p = await abre({ w: +w, h: +h, tacto: t === '1', dpr: 1, previo: { ajustes: { paleta: pal, calidad: 'media', nivel: 'normal' } } });
  await p.evaluate(async () => {
    const { Partida } = await import('/js/motor.js'), { EQUIPOS } = await import('/js/paletas.js'), ia = await import('/js/ia.js'); await app.E.paquetes(['mar', 'murallas', 'caminos']);
    window.parte = (k, esc, con = [], semilla = 5) => new Partida({ jugadores: ['Mar', 'Nerea', 'Bruno', 'Iker'].slice(0, k).map((nombre, i) => ({ nombre, bot: i > 0, color: Object.keys(EQUIPOS)[i], fino: 1 })), semilla, primero: 0, con: ['mar', ...con], esc: { mar: esc } });
    window.hasta = (P, f) => { let n = 0; while (!f(P) && P.J.fase !== 'fin' && n++ < 4000) { const j = P.quien()[0]; P.hacer(ia.decidir(P, j) || ia.segura(P, j)); } return P; };
    window.busca = (k, esc, g, con) => { const f = (P) => g(P) && (P.J.fase !== 'jugar' || !P.J.espera.length || P.J.espera[0].que === 'amarre' || P.J.espera[0].que === 'botin'); for (let s = 1; s < 60; s++) { const P = hasta(parte(k, esc, con, s), f); if (f(P)) return P; } return null; };
    window.pon = (P) => { app.mesa.deja?.(); document.querySelectorAll('dialog[open]').forEach((d) => d.close()); app.aMesa(() => app.mesa.sigue(JSON.parse(JSON.stringify(P.J)))); };
  });
  const saca = async (n) => { await p.waitForTimeout(150); await foto(p, `${dir}/${n}.png`); console.log(n, JSON.stringify(await p.evaluate(() => ({ aviso: document.querySelector('.aviso')?.textContent.slice(0, 260), hoja: document.querySelector('dialog[open]')?.textContent.slice(0, 700), oficios: [...document.querySelectorAll('.oficio')].map((b) => b.textContent + (b.title ? ' [' + b.title + ']' : '')) })))); };
  const pon = (f) => p.evaluate(f, +nj);
  if (L.includes('faros')) {
    await pon((n) => pon(hasta(parte(n, 'faros'), (P) => P.J.ronda >= 1 && P.J.turno === 0 && P.J.fase === 'jugar'))); await saca('faros-1');
    await pon((n) => pon(busca(n, 'faros', (P) => P.J.espera[0]?.que === 'amarre' && P.J.espera[0].j === 0))); await saca('faros-2-amarre');
    await pon((n) => pon(busca(n, 'faros', (P) => Object.keys(P.J.mar.premios).length < 9 && P.J.turno === 0 && P.J.fase === 'jugar'))); await saca('faros-3');
  }
  if (L.includes('telares')) {
    await pon((n) => pon(hasta(parte(n, 'telares'), (P) => P.J.ronda >= 1 && P.J.turno === 0 && P.J.fase === 'jugar'))); await saca('telares-1');
    await pon((n) => pon(busca(n, 'telares', (P) => P.J.espera[0]?.que === 'botin' && P.J.espera[0].j === 0))); await p.waitForSelector('dialog[open]'); await saca('telares-2-botin');
    await pon((n) => pon(busca(n, 'telares', (P) => P.J.mar.aldeas.some((a) => !a.q) && P.J.turno === 0 && P.J.fase === 'jugar'))); await saca('telares-3');
  }
  if (L.includes('obras')) {
    await pon((n) => pon(hasta(parte(n, 'obras'), (P) => P.J.ronda >= 1 && P.J.turno === 0 && P.J.fase === 'jugar'))); await saca('obras-1');
    await pon((n) => pon(busca(n, 'obras', (P) => !P.J.jug[0].obra && P.J.jug[1].obra && P.J.turno === 0 && P.J.fase === 'jugar' && P.J.jug[0].ciudades.length > 1))); await p.click('[data-oficio="obra"]'); await saca('obras-2-elegir');
    await pon((n) => pon(busca(n, 'obras', (P) => P.J.jug[0].nivel > 1 && P.J.jug.filter((q) => q.nivel).length > 1 && P.J.turno === 0 && P.J.fase === 'jugar'))); await saca('obras-3');
  }
  if (L.includes('nidos')) {
    await pon((n) => pon(hasta(parte(n, 'nidos'), (P) => P.J.fase === 'inicio' && P.J.turno === 0))); await saca('nidos-0');
    await pon((n) => pon(hasta(parte(n, 'nidos'), (P) => P.J.ronda >= 1 && P.J.turno === 0 && P.J.fase === 'jugar'))); await saca('nidos-1');
    await pon((n) => pon(busca(n, 'nidos', (P) => P.J.turno === 0 && P.J.fase === 'jugar' && P.asaltables(0).length && P.J.jug[0].guerra.length > 2))); await p.click('[data-oficio="asalta"]'); await saca('nidos-2-asalto');
    await pon((n) => pon(busca(n, 'nidos', (P) => P.J.mar.nidos.some((N) => !N.b) && P.J.turno === 0 && P.J.fase === 'jugar' && P.J.jug[0].cartas.some((c) => c.t === 'guardia')))); await saca('nidos-3');
    await p.click('.desarrollo button[data-t="guardia"]'); await saca('nidos-4-guardia');
  }
};
