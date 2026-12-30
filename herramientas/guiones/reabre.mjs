// Reabre partidas a medias: los rivales juegan solos una partida de cada mezcla y, cada pocas jugadas, se monta la mesa desde el estado guardado.
// node herramientas/pagina.mjs herramientas/guiones/reabre.mjs "murallas;mar+asalto;…|todas" [cada cuántas jugadas] [semilla]
export default async ({ abre, args, fallos }) => {
  const [que = 'todas', cada = 60, semilla = 11] = args, p = await abre({ w: 900, h: 600, tacto: false, q: '?prueba&paleta=brasa' }); await p.waitForFunction(() => window.app?.donde === 'menu', null, { timeout: 60000 });
  const L = que === 'todas' ? await p.evaluate(async () => (await import('/js/lecciones.js')).ORDEN.map((k) => k)) : que.split(';'); let mal = 0;
  for (const k of L) {
    const r = await p.evaluate(async ([k, cada, semilla]) => {
      const { Partida } = await import('/js/motor.js'), ia = await import('/js/ia.js'), { LECCIONES } = await import('/js/lecciones.js'), X = LECCIONES[k] || { con: k.split('+'), esc: {} }, E = window.app.E; await E.paquetes(X.con);
      const P = new Partida({ jugadores: ['A', 'B', 'C'].map((nombre, i) => ({ nombre, bot: true, color: ['rojo', 'azul', 'crema'][i], fino: 1 })), semilla: +semilla, con: X.con, esc: { ...X.esc } }); let n = 0, veces = 0; const errores = new Set();
      while (P.J.fase !== 'fin' && n < 1500) { const j = P.quien()[0]; let a; try { a = ia.decidir(P, j) || ia.segura(P, j); P.hacer(a); } catch (e) { errores.add('jugada: ' + e.message); break; } if (++n % +cada === 0) { veces++; try { E.tablero(JSON.parse(JSON.stringify(P.J)), false); for (let i = 0; i < 3; i++) E.avanza(0.05); } catch (e) { errores.add(`${P.J.fase} en la jugada ${n}: ${(e.stack || e.message).split('\n').slice(0, 2).join(' ')}`); } } }
      return { n, veces, fase: P.J.fase, errores: [...errores].slice(0, 3) };
    }, [k, cada, semilla]); if (r.errores.length) mal++; console.log(`${r.errores.length ? 'MAL ' : 'bien'} ${k.padEnd(20)} ${r.veces} veces en ${r.n} jugadas (${r.fase})${r.errores.length ? '\n     ' + r.errores.join('\n     ') : ''}`);
  }
  console.log(mal ? `${mal} fallos` : 'todo bien', fallos.length ? fallos.slice(0, 4) : '');
};
