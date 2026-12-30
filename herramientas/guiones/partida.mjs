// Juega una partida entera pulsando de verdad: arrastrar fichas, letreros, sitios del tablero (ratón o dedo), cambios, cartas y ofertas
export default async ({ abre, args, fallos }) => {
  const [w, h, t, pal, rivales, nivel, foto] = args, tacto = t === '1', p = await abre({ w: +w, h: +h, tacto, q: 'paleta=' + pal }), T0 = Date.now(), usos = {}, cuenta = (k) => { usos[k] = (usos[k] || 0) + 1; };
  const toca = async (l) => { const e = typeof l === 'string' ? p.locator(l).first() : l; try { if (!tacto) await e.click({ timeout: 4000 }); else { await p.evaluate(() => { window.__clic = 0; addEventListener('click', () => { window.__clic = 1; }, { capture: true, once: true }); }); await e.tap({ timeout: 4000 }); if (/camino|poblado|ciudad/.test(String(l))) await p.waitForTimeout(10); else await p.waitForFunction('window.__clic', null, { timeout: 2000, polling: 8 }).catch(() => { cuenta('TOQUE SIN CLIC'); }); } } catch (x) { console.log('NO SE PUEDE PULSAR', String(l), await p.evaluate(() => { const M = app.mesa, J = M.J; return JSON.stringify({ fase: J?.fase, turno: J?.turno, manda: !!M.manda, sel: M.sel?.pieza ?? null, toma: M.toma, cerca: M.cerca, ventanas: [...document.querySelectorAll('dialog')].map((d) => d.className + (d.open ? ' abierta' : '')), brindis: document.querySelector('.brindis')?.textContent, sigue: M.gordo?.textContent, cambio: M.cambio?.textContent }); })); await p.screenshot({ path: `atasco-${w}x${h}.png` }); throw x; } };
  // Arrastra una ficha desde su montón hasta el sitio
  const cdp = await p.context().newCDPSession(p), dedo = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] }), arrastra = async (k, [x1, y1]) => {
    const [x0, y0] = await p.evaluate((q) => { const E = app.E, z = E.zona3(q); return E.proyecta((z[0] + z[1]) / 2, (z[2] + z[3]) / 2, 0.15); }, k), y2 = y1 + (tacto ? 58 : 0); if (tacto) await dedo('touchStart', x0, y0); else { await p.mouse.move(x0, y0); await p.mouse.down(); }
    for (let i = 1; i <= 8; i++) { const x = x0 + (x1 - x0) * i / 8, y = y0 + (y2 - y0) * i / 8; if (tacto) await dedo('touchMove', x, y); else await p.mouse.move(x, y); } await p.waitForTimeout(12); if (tacto) await dedo('touchEnd'); else await p.mouse.up(); await p.waitForTimeout(12);
  };
  await toca('#menu nav button:has-text("Jugar")'); await toca(`#menu .panel label:has(input[name=rivales][value="${rivales}"])`); await toca(`#menu .panel label:has(input[name=nivel][value="${nivel}"])`); await toca('#menu .panel .gordo');
  await p.evaluate(() => { const E = app.E; for (let i = 0; i < 120; i++) E.avanza(0.05); E.dibuja(); });
  let n = 0, atasco = 0, ult = '';
  while (n++ < 1500 && Date.now() - T0 < 105000) {
    const q = await p.evaluate(async () => {
      const M = app.mesa, J = M.J, { decidir, propone } = await import('./js/ia.js'); if (J.fase === 'fin') return { fin: true };
      const dlg = document.querySelector('dialog.de-mesa[open]'), S = M.sel, base = { fase: J.fase, ronda: J.ronda, turno: J.turno, pts: J.jug.map((_, i) => M.P.puntos(i)) };
      if (J.fase === 'descartar' && dlg) return { ...base, que: 'descartar', a: decidir(M.P, M.yo) };
      if (S) { const a = decidir(M.P, M.yo), id = a ? (a.v ?? a.e ?? a.h) : S.ids[0], bueno = S.ids.includes(id) ? id : S.ids[0]; return { ...base, que: 'sitio', id: bueno, pieza: S.pieza, tipo: S.tipo, pt: (() => { const [x, y, z] = [...M.E.punto(S.tipo, bueno), 0.12]; return M.E.proyecta(x, y, z); })() }; }
      const bot = [...M.av.querySelectorAll('button')].map((b) => b.textContent); if (bot.length) return { ...base, que: bot.includes('Aceptar') ? 'oferta' : 'robar', bot };
      if (M.manda) { const a = decidir(M.P, M.yo), tr = J.fase === 'jugar' ? propone(M.P, M.yo) : null; return { ...base, que: 'turno', a, tr, m: J.jug[M.yo].m }; }
      return { ...base, que: 'espera' };
    });
    if (q.fin) break; const clave = JSON.stringify(q); atasco = clave === ult ? atasco + 1 : 0; ult = clave; if (atasco > 40) { console.log('ATASCO', clave.slice(0, 400)); break; }
    const REC = ['madera', 'lana', 'trigo', 'arcilla', 'mineral'];
    if (q.que === 'espera') { await p.waitForTimeout(25); continue; }
    if (q.que === 'descartar') { for (let r = 0; r < 5; r++) for (let k = 0; k < q.a.m[r]; k++) await toca(`dialog[open] [aria-label="Añadir ${REC[r]}"]`); await toca('dialog[open] footer button'); cuenta('descartar'); continue; }
    if (q.que === 'sitio') {
      const [x, y] = q.pt, dentro = await p.evaluate(([x, y]) => document.elementFromPoint(x, y)?.id === 'isla', [x, y]);
      if (dentro && q.pieza !== 'ladron' && n % 3 === 0) { await arrastra(q.pieza, [x, y]); cuenta('sitio arrastrando'); }
      else if (dentro && n % 4) { if (tacto) { await p.touchscreen.tap(x, y); const b = p.locator('.sigue.puede'); await b.waitFor({ timeout: 3000 }); await (n % 2 ? toca(b) : p.touchscreen.tap(x, y)); cuenta('sitio con el dedo'); } else { await p.mouse.move(x, y); await p.mouse.click(x, y); cuenta('sitio con ratón'); } }
      else { if (!dentro) cuenta('sitio tapado por un panel'); await p.evaluate(([id]) => { const M = app.mesa, S = M.sel, orden = S.tipo === 'cruce' ? [...S.ids].sort((a, b) => M.vale(b) - M.vale(a)) : S.ids; M.sitios.querySelectorAll('button')[orden.indexOf(id)].focus(); }, [q.id]); await p.keyboard.press('Enter'); cuenta('sitio con teclado'); }
      await p.waitForTimeout(5); const sigue = await p.evaluate((id) => !!app.mesa.sel?.ids.includes(id) && app.mesa.sel.id === id, q.id); if (sigue) cuenta('repetir'); continue;
    }
    if (q.que === 'oferta') { const si = n % 3 !== 0; await toca(`.aviso button:has-text("${si ? 'Aceptar' : 'No, gracias'}")`); cuenta(si ? 'acepta oferta' : 'rechaza oferta'); continue; }
    if (q.que === 'robar') { await toca('.aviso button'); cuenta('robar'); continue; }
    const a = q.a;
    if (q.tr && n % 2) { await toca('.cambio'); for (let r = 0; r < 5; r++) { for (let k = 0; k < q.tr.doy[r]; k++) await toca(`dialog[open] [aria-label="Dar ${REC[r]}"]`); for (let k = 0; k < q.tr.pido[r]; k++) await toca(`dialog[open] [aria-label="Pedir ${REC[r]}"]`); } await toca('dialog[open] .pagina:not([hidden]) footer button'); const b = p.locator('dialog[open] .resp button'); if (await b.count()) { await toca(b.first()); cuenta('trato con vecino'); continue; } cuenta('trato rechazado'); await toca('dialog[open] button.cierra, dialog[open] [aria-label="Cerrar"]'); }
    if (['poblado', 'camino', 'ciudad'].includes(a.t)) { await toca(`[data-obra="${a.t}"]`); cuenta(a.t); } else if (a.t === 'comprar') { await toca('[data-obra="carta"]'); cuenta('comprar'); }
    else if (a.t === 'tirar' && n % 2) { const q = await p.evaluate(() => { const E = app.E, z = E.zona3('dados'); return E.proyecta((z[0] + z[1]) / 2, (z[2] + z[3]) / 2, 0.15); }); await (tacto ? p.touchscreen.tap(...q) : p.mouse.click(...q)); cuenta('tirar tocando los dados'); }
    else if (a.t === 'tirar' || a.t === 'fin') { await toca('.sigue'); cuenta(a.t); }
    else if (a.t === 'banco') { await toca('.cambio'); await toca('dialog[open] [role=tab]:nth-child(2)'); await toca(p.locator('dialog[open] .ops').nth(0).locator('button').nth(a.doy)); await toca(p.locator('dialog[open] .ops').nth(1).locator('button').nth(a.pido)); await toca('dialog[open] .pagina:not([hidden]) footer button'); cuenta('banco'); }
    else { await toca(p.locator('.desarrollo button').last()); if ((await p.getAttribute('dialog[open] .otras [aria-pressed=true]', 'data-t', { timeout: 300 }).catch(() => a.t)) !== a.t) { await toca(`dialog[open] .otras [data-t="${a.t}"]`); cuenta('otra carta'); } await toca('dialog[open] .gordo'); cuenta(a.t); if (a.t === 'hallazgo') { await toca(`dialog[open] [aria-label="Añadir ${REC[a.a]}"]`); await toca(`dialog[open] [aria-label="Añadir ${REC[a.b]}"]`); await toca('dialog[open] footer button'); } if (a.t === 'acaparador') { await toca(`dialog[open] [aria-label="Añadir ${REC[a.r]}"]`); await toca('dialog[open] footer button'); } }
  }
  const f = await p.evaluate(() => { const M = app.mesa, J = M.J; return { fase: J.fase, ronda: J.ronda, gana: J.gana, yo: M.yo, pts: J.jug.map((_, i) => M.P.puntos(i)), guardada: localStorage.getItem('cambio-oveja:partida') }; }); if (f.fase === 'fin') await p.waitForSelector('dialog.final', { timeout: 8000 }); if (foto) await p.screenshot({ path: foto });
  console.log(`${w}×${h} ${pal}: ${f.fase === 'fin' ? 'TERMINADA' : 'SIN TERMINAR'} en ${f.ronda} turnos, puntos ${f.pts.join('-')}, gana ${f.gana === f.yo ? 'quien juega' : f.gana}, guardada ${f.guardada}, ${Math.round((Date.now() - T0) / 1000)} s`, JSON.stringify(usos));
};
