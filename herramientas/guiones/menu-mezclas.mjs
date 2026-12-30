// Enciende en el menú cada mezcla posible y comprueba que se pinta sin errores y que dice por qué no vale cada mapa.
// node herramientas/pagina.mjs herramientas/guiones/menu-mezclas.mjs [ancho alto]
export default async ({ abre, args }) => {
  const [w = 1280, h = 800] = args, p = await abre({ w: +w, h: +h, dpr: 1, previo: { ajustes: { paleta: 'brasa', calidad: 'media', rivales: 3 } } }), errores = []; p.on('pageerror', (e) => errores.push(e.message));
  const M = [['mar'], ['murallas'], ['mar', 'murallas'], ['rumbo'], ['rumbo', 'murallas'], ...['pesca', 'rios', 'caravanas', 'asalto', 'carretas'].flatMap((k) => [[k], ['mar', k], ['murallas', k], ['mar', 'murallas', k], ...(['pesca', 'rios', 'caravanas'].includes(k) ? [['rumbo', k]] : [])]), ['mar', 'amistoso', 'muelles', 'sucesos'], ['mar', 'murallas', 'asalto', 'amistoso']];
  await p.locator('#menu nav button:has-text("Jugar")').first().click(); await p.waitForSelector('#menu .panel .gordo'); const raros = [], P5 = ['pesca', 'rios', 'caravanas', 'asalto', 'carretas'];
  for (const con of M) {
    const r = await p.evaluate(async ([con, P5]) => {
      const q = (s) => document.querySelector('#menu .ampliar ' + s), pon = (k, si) => { const b = q(`[data-amplia="${k}"] .interruptor`); if (b && !b.disabled && (b.getAttribute('aria-checked') === 'true') !== si) b.click(); }, espera = async () => { for (let i = 0; i < 200 && q('.espera'); i++) await new Promise((r) => setTimeout(r, 10)); };
      for (const k of ['mar', 'rumbo', 'murallas', 'caminos', 'amistoso', 'muelles', 'sucesos']) pon(k, false); await espera(); for (const k of con) { if (P5.includes(k)) { pon('caminos', true); await espera(); q(`input[value="${k}"]`)?.click(); } else pon(k, true); await espera(); }
      return { con: [...app.aj.con], mapa: app.aj.esc.mar || 'el mapa de siempre', L: [...document.querySelectorAll('#menu .ampliar [data-amplia="mar"] .mapas label')].filter((e) => e.querySelector('input').disabled).map((e) => [e.textContent, e.title]), fin: document.querySelector('#menu .resumen')?.textContent.slice(0, 60) };
    }, [con, P5]);
    if ([...r.con].sort().join() !== [...con].sort().join()) errores.push(`pedí ${con.join('+')} y queda ${r.con.join('+')}`); raros.push(`${con.join('+')} · ${r.fin} ${con.includes('mar') ? `· ${r.mapa} · apagados: ${r.L.map((m) => m.join(' → ')).join(', ') || 'ninguno'}` : ''}`);
  }
  console.log(M.length, 'mezclas;', errores.length ? 'ERRORES ' + [...new Set(errores)].join(' | ') : 'sin errores'); console.log(raros.join('\n'));
};
