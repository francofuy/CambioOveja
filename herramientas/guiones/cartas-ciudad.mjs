// Las hojas y los avisos de cada carta de ciudad, en una partida a medias de «Murallas» con la mano llena.
// node herramientas/pagina.mjs herramientas/guiones/cartas-ciudad.mjs ancho alto tacto carpeta [paleta] [módulos de más, separados por +] [cartas]
export default async ({ abre, foto, args, fallos }) => {
  const [w = 1280, h = 800, t = '0', dir = '.', pal = 'brasa', mas = '', cuales = ''] = args, p = await abre({ w: +w, h: +h, tacto: t === '1', dpr: 1, previo: { ajustes: { paleta: pal, calidad: 'media', nivel: 'normal' } } });
  const TODAS = ['trucado', 'lindes', 'planos', 'mercado', 'aduana', 'diezmo', 'contrato', 'socio', 'banquete', 'ratones', 'forja', 'albanil', 'tenderete', 'chisme', 'soborno', 'zancadilla', 'desvio', 'destierro', 'andamios', 'cosecha', 'veta', 'campana', 'peones'], L = cuales ? cuales.split(',') : TODAS;
  // Una partida jugada sola hasta que le toque a quien mira, con guardias por medio, y la mano llena
  await p.evaluate(async (mas) => {
    const { Partida } = await import('/js/motor.js'), { EQUIPOS } = await import('/js/paletas.js'), { murallas, ACTAS } = await import('/js/murallas.js'), ia = await import('/js/ia.js'), con = ['murallas', ...mas.split('+').filter(Boolean)]; await app.E.paquetes(con);
    window.estado = (fase) => {
      for (let s = 1; s < 400; s++) {
        const P = new Partida({ jugadores: ['Mar', 'Nerea', 'Bruno', 'Iker'].map((nombre, i) => ({ nombre, bot: i > 0, color: Object.keys(EQUIPOS)[i], fino: 1 })), semilla: s, con, esc: {} }), J = P.J; let n = 0;
        while (J.fase !== 'fin' && n++ < 2500) {
          const p = J.jug[0]; if (J.ronda > 40 && J.turno === 0 && J.fase === fase && !J.espera.length && J.mur.ataques && p.tropa.length && p.tropa.some((g) => !g.a)) {
            p.actas = Object.keys(ACTAS).filter((c) => !ACTAS[c].punto); for (let r = 0; r < 8; r++) { const x = Math.min(J.banco[r], Math.max(0, 4 - p.m[r])); p.m[r] += x; J.banco[r] -= x; } J.jug.slice(1).forEach((q, i) => { q.actas = ['chisme', 'cosecha', 'veta'].slice(0, 3 - i); for (let r = i; r < 8; r += 2) { const x = Math.min(J.banco[r], 2); q.m[r] += x; J.banco[r] -= x; } });
            if (Object.keys(ACTAS).every((c) => ACTAS[c].punto || (fase === 'tirar') !== (c === 'trucado') || murallas.blancos(P, 0, c))) return JSON.stringify(J);
          }
          const j = P.quien()[0], a = ia.decidir(P, j) || ia.segura(P, j); P.hacer(a);
        }
      } return null;
    }; window.E1 = estado('jugar'); window.E2 = estado('tirar');
  }, mas); console.log(await p.evaluate(() => [E1?.length, E2?.length]));
  const calla = () => p.evaluate(() => { document.querySelectorAll('dialog.carta-ensena button, dialog.ensena button').forEach((b) => b.click()); });
  let i = 0; for (const c of L) {
    const ok = await p.evaluate(async ([c]) => { const J = JSON.parse(c === 'trucado' ? E2 : E1); app.mesa.deja?.(); document.querySelectorAll('dialog[open]').forEach((d) => d.close()); app.aMesa(() => app.mesa.sigue(J)); return true; }, [c]); await p.waitForFunction(() => app.donde === 'mesa' && !!app.mesa.manda, null, { timeout: 20000 }).catch(() => console.log('NO LLEGA', c));
    const n = async (q) => { await calla(); await foto(p, `${dir}/${String(++i).padStart(2, '0')}-${c}-${q}.png`); }; await p.evaluate((c) => { app.mesa.carta(c); }, c); if (c === 'trucado' || c === 'desvio') await n('carta'); const b = p.locator('dialog.una .gordo'); if (!await b.isVisible()) { console.log('NO SE PUEDE JUGAR', c, await p.textContent('dialog.una .nota')); continue; } await b.click(); await p.waitForTimeout(60);
    // Avanza: a cada paso, foto y la opción que diría un rival
    for (let k = 0; k < 7; k++) {
      const s = await p.evaluate(() => { const M = app.mesa, d = document.querySelector('dialog.de-mesa[open]'); return { hoja: d ? d.querySelector('h2')?.textContent : '', sel: M.sel ? M.sel.pieza : '', aviso: [...M.av.querySelectorAll('button')].map((b) => b.textContent), espera: M.J.espera.map((q) => q.que + q.j).join(), manda: !!M.manda, fase: M.J.fase, contrato: M.J.mur.contrato.length }; });
      if (!s.hoja && !s.sel && !s.aviso.length) { if (s.manda || k) break; await p.waitForTimeout(80); continue; } await n(k); if (k === 0 || s.espera) console.log(c, k, JSON.stringify(s));
      if (s.hoja) { await p.evaluate(() => { const d = document.querySelector('dialog.de-mesa[open]'); const caras = d.querySelectorAll('.dosdados fieldset'); if (caras.length) { caras[0].querySelectorAll('button')[2].click(); caras[1].querySelectorAll('button')[4].click(); return; } const e = d.querySelector('.escaparate button:not(:disabled)'); if (e) return e.click(); for (let q = 0; q < 5; q++) { const f = d.querySelector('footer button'); if (f && !f.disabled) break; const m = [...d.querySelectorAll('button[aria-label^="Añadir"]')].find((x) => !x.disabled); if (!m) break; m.click(); } }); await p.waitForTimeout(20); if (await p.locator('dialog.de-mesa[open] footer button').count()) { await n(k + 'b'); await p.evaluate(() => { const d = document.querySelector('dialog.de-mesa[open]'); (d.querySelector('footer button:not(:disabled)') || d.querySelector('.ops button, .lista button, button.ancho'))?.click(); }); } else await p.evaluate(() => { const d = document.querySelector('dialog.de-mesa[open]'); (d?.querySelector('button.ancho') || null)?.click(); }); }
      else if (s.sel) await p.evaluate(() => { const S = app.mesa.sel; S.fin(S.ids[Math.floor(S.ids.length / 2)]); });
      else await p.evaluate(() => app.mesa.av.querySelector('button').click());
      await p.waitForTimeout(150);
    }
    await n('fin'); console.log(c, 'queda:', await p.evaluate(() => { return app.mesa.lineas.slice(-7).map((x) => x[0]).join(' | '); }));
  }
  console.log('avisos', fallos.length);
};
