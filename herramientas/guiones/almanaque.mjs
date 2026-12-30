// Las once páginas con suceso del almanaque: mide cada tarjeta y dice si se sale de la pantalla.
// node herramientas/pagina.mjs herramientas/guiones/almanaque.mjs ancho alto tacto(0|1) [prefijo-de-foto]
export default async ({ abre, foto, args }) => {
  const [w, h, t, pref] = args, p = await abre({ w: +w, h: +h, tacto: t === '1', q: 'paleta=mediodia' });
  await p.evaluate(async () => {
    const { Partida } = await import('./js/motor.js'), { EQUIPOS } = await import('./js/paletas.js'), ia = await import('./js/ia.js');
    const P = new Partida({ jugadores: ['Mar', 'Nerea', 'Bruno'].map((nombre, i) => ({ nombre, bot: i > 0, color: Object.keys(EQUIPOS)[i], fino: 1 })), semilla: 4, primero: 0, con: ['sucesos'] }), J = P.J; let k = 0; while (k++ < 3000 && !(J.ronda >= 9 && J.turno === 0 && J.fase === 'jugar' && !J.espera.length)) { const j = P.quien()[0]; P.hacer(ia.decidir(P, j) || ia.segura(P, j)); }
    app.mesa.deja?.(); app.aMesa(() => app.mesa.sigue(JSON.parse(JSON.stringify(P.J))));
  }); await p.waitForTimeout(400);
  const r = await p.evaluate(async () => {
    const V = await import('./js/mesa-variantes.js'), M = app.mesa, s = [], N = M.extras.find((x) => x.narra?.pagina).narra.pagina;
    for (const c of Object.keys(V.PAGINA)) { N(M, { n: 3, c }, { pr: false, rap: false, espera: () => new Promise(() => {}) }); await new Promise((q) => setTimeout(q, 80)); const e = [...document.querySelectorAll('.hoja-almanaque')].pop(), d = e.querySelector('.pagina-dia'), b = d.getBoundingClientRect(); const mal = [...d.children].filter((x) => { const q = x.getBoundingClientRect(); return q.left < b.left - 0.5 || q.right > b.right + 0.5 || q.bottom > b.bottom + 0.5 || x.scrollWidth > x.clientWidth + 1; }).map((x) => x.tagName); s.push([c, Math.round(b.width) + '×' + Math.round(b.height), b.top >= 0 && b.bottom <= innerHeight && b.left >= 0 && b.right <= innerWidth ? 'cabe' : 'SE SALE', mal.join(',')].join(' ')); if (c !== 'pulso') e.remove(); else window.guarda = e, e.style.visibility = 'hidden'; }
    window.guarda.style.visibility = ''; return s;
  });
  console.log(r.join('\n')); if (pref) await foto(p, pref + '_pulso.png');
};
