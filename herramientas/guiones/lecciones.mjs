// Juega los ejemplos de la guía como lo haría una persona: pulsa solo lo que está marcado.
// node herramientas/pagina.mjs herramientas/guiones/lecciones.mjs W H tacto "ejemplo,ejemplo|todos" [carpeta de fotos] [paleta] [solo: usa «Hazlo por mí»]
export default async ({ abre, foto, args, fallos }) => {
  const [W = 1280, H = 800, t = 0, que = 'todos', dir = '', pal = 'brasa', solo = ''] = args, tacto = !!+t, p = await abre({ w: +W, h: +H, tacto, q: '?prueba&paleta=' + pal }); await p.waitForFunction(() => window.app?.donde === 'menu', null, { timeout: 60000 });
  const L = que === 'todos' ? await p.evaluate(async () => (await import('/js/lecciones.js')).ORDEN) : que.split(','); let mal = 0;
  const pulsa = async (x, y) => (tacto ? p.touchscreen.tap(x, y) : p.mouse.click(x, y));
  for (const k of L) {
    if (!(await p.evaluate((k) => window.app.leccion(k, 3), k))) { console.log('MAL', k, 'no se abre'); mal++; continue; } let i = -1, n = 0, veces = 0, pasos = 0; const total = await p.evaluate(() => window.app.mesa.lec.L.pasos.length), notas = [];
    for (;;) {
      await p.waitForFunction(() => { const M = window.app.mesa, l = M.lec; return document.querySelector('dialog.repaso') || (l && (l.lee || l.hazlo)); }, null, { timeout: 30000 }).catch(() => {});
      const e = await p.evaluate(() => { const M = window.app.mesa, l = M.lec; return { fin: !!document.querySelector('dialog.repaso'), i: l?.i, lee: !!l?.lee, mio: !!l?.hazlo, sel: M.sel ? { tipo: M.sel.tipo, ids: M.sel.ids, id: M.sel.id } : null, hoja: !!document.querySelector('dialog.de-mesa[open]') }; }); if (e.fin) break; if (!e.lee && !e.mio) { notas.push(`parado en el paso ${e.i + 1}`); mal++; break; }
      if (e.i !== i) { i = e.i; veces = 0; pasos++; if (dir) await foto(p, `${dir}/${k.replace('+', '-')}-${W}-${String(i + 1).padStart(2, '0')}.png`); } else if (++veces > 14) { notas.push(`atascado en el paso ${i + 1}: ${JSON.stringify(e)}`); mal++; if (dir) await foto(p, `${dir}/${k.replace('+', '-')}-${W}-atasco.png`); await p.evaluate(() => window.app.mesa.lec.hazlo?.()); await p.waitForTimeout(150); continue; }
      if (solo && e.mio) { await p.evaluate(() => window.app.mesa.lec.bot.click()); n++; await p.waitForTimeout(60); continue; }
      // Lo marcado, por orden: una hoja abierta, un sitio del tablero y los controles
      const d = await p.evaluate(() => {
        const M = window.app.mesa, E = window.app.E, medio = (b) => { b.scrollIntoView?.({ block: 'nearest' }); const r = b.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, tapa = (b, x, y) => { const q = document.elementFromPoint(x, y); return !(q === b || b.contains(q)); }, D = document.querySelector('dialog.de-mesa[open]');
        if (D) { const A = [...D.querySelectorAll('.aqui')].filter((b) => !b.disabled && b.offsetParent && b.getAttribute('aria-selected') !== 'true' && b.getAttribute('aria-pressed') !== 'true'), G = [...D.querySelectorAll('.gordo.puede')].filter((b) => !b.disabled && b.offsetParent && !b.classList.contains('aqui')), b = G.length && !A.some((x) => x.matches('[role=tab],.op')) && M.lec.paso.haz.m === undefined ? G[0] : A[0] || G[0]; const q = M.lec.paso.haz; if (q.m) { const falta = [...D.querySelectorAll('.rec')].find((r) => +r.querySelector('output').textContent < q.m[+r.dataset.rec]); const c = falta ? falta.querySelector('button:last-child') : G[0]; return c && { que: 'hoja', p: medio(c), t: c.textContent }; } return b && { que: 'hoja', p: medio(b), t: b.textContent, tapado: tapa(b, ...medio(b)) }; }
        const S = M.sel, avisoB = [...M.av.querySelectorAll('.aqui')][0]; if (avisoB) return { que: 'aviso', p: medio(avisoB), t: avisoB.textContent, tapado: tapa(avisoB, ...medio(avisoB)) };
        if (S && S.ids.length === 1 && S.id !== S.ids[0]) { return { que: 'sitio', t: S.tipo + S.ids[0] }; }
        const A = [...document.querySelectorAll('#mesa .aqui')]; if (!A.length) return null; const b = A[0]; return { que: 'control', p: medio(b), t: b.textContent, tapado: tapa(b, ...medio(b)) };
      });
      if (!d) { notas.push(`paso ${i + 1}: nada marcado`); await p.waitForTimeout(120); continue; } if (d.tapado) notas.push(`paso ${i + 1}: «${d.t}» queda tapado (${d.que})`);
      if (d.que === 'sitio') { await p.evaluate(() => { const E = window.app.E; for (let i = 0; i < 40; i++) E.avanza(0.05); }); const q = await p.evaluate(() => { const M = window.app.mesa, E = window.app.E, S = M.sel; if (!S) return null; const a = E.punto(S.tipo, S.ids[0]), P = E.proyecta(a[0], a[1], a[2]); return [P[0], P[1], document.elementFromPoint(P[0], P[1]) !== document.querySelector('#isla')]; }); if (q?.[2]) notas.push(`paso ${i + 1}: «${d.t}» queda tapado (sitio)`); if (q) await pulsa(q[0], q[1]); } else await pulsa(d.p[0], d.p[1]); n++; await p.waitForTimeout(90);
    }
    const f = await p.evaluate(() => ({ fin: !!document.querySelector('dialog.repaso'), pts: window.app.mesa.J?.jug.map((_, j) => window.app.mesa.P.puntos(j)) })); if (dir && f.fin) await foto(p, `${dir}/${k.replace('+', '-')}-${W}-fin.png`); if (!f.fin || pasos !== total) mal++;
    console.log(`${f.fin && !notas.length ? 'bien' : 'MAL '} ${k.padEnd(15)} ${pasos} de ${total} pasos, ${n} pulsaciones, puntos ${f.pts}${notas.length ? '\n     ' + [...new Set(notas)].join('\n     ') : ''}`);
  }
  await p.evaluate(() => window.app.saleLeccion()); await p.waitForFunction(() => document.querySelector('dialog.lector'), null, { timeout: 8000 }).catch(() => { console.log('MAL: al salir no vuelve a la guía'); mal++; }); console.log(mal ? `${mal} fallos` : 'todo bien', fallos.length ? fallos.slice(0, 5) : '');
};
