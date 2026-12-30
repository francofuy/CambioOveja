// Juega una partida con ampliaciones pulsando de verdad, desde el menú hasta el final.
// node herramientas/pagina.mjs herramientas/guiones/amplia.mjs ancho alto tacto paleta rivales "mar[,murallas…]" "mar=costas[,…]" [segundos] [foto]
export default async ({ abre, args }) => {
  const [w, h, t, pal, rivales, conT, escT, seg, foto] = args, tacto = t === '1', con = conT.split(','), esc = Object.fromEntries((escT || '').split(',').filter(Boolean).map((x) => x.split('='))), T0 = Date.now(), usos = {}, cuenta = (k) => { usos[k] = (usos[k] || 0) + 1; };
  const p = await abre({ w: +w, h: +h, tacto, dpr: 1, previo: { ajustes: { paleta: pal, calidad: 'media', rivales: con.includes('dos') ? 1 : +rivales, nivel: 'normal', con, esc } } }), REC = ['madera', 'lana', 'trigo', 'arcilla', 'mineral', 'papel', 'paño', 'moneda'];
  const pasos = [];   // lo último que se ha hecho, por si algo falla
  const toca = async (l) => { const e = typeof l === 'string' ? p.locator(l).first() : l; try { await (tacto ? e.tap({ timeout: 4000 }) : e.click({ timeout: 4000 })); if (tacto) await p.waitForTimeout(8); } catch (x) { console.log('NO SE PUEDE PULSAR', String(l), await p.evaluate(() => { const M = app.mesa, J = M.J; return JSON.stringify({ fase: J?.fase, turno: J?.turno, espera: J.espera, sel: M.sel?.pieza ?? null, ventanas: [...document.querySelectorAll('dialog')].map((d) => d.className), brindis: document.querySelector('.brindis')?.textContent }); })); console.log('LO ÚLTIMO', pasos.slice(-9).join('\n   ')); await p.screenshot({ path: `atasco-${w}x${h}.png` }); throw x; } };
  await toca('#menu nav button:has-text("Jugar")'); await toca('#menu .panel .gordo'); await p.evaluate(() => { const E = app.E; for (let i = 0; i < 120; i++) E.avanza(0.05); E.dibuja(); }); await p.waitForSelector('dialog.reglas footer .gordo', { timeout: 40000 }); await toca('dialog.reglas footer .gordo'); cuenta('reglas');
  // Elige un sitio del tablero con el ratón o el dedo y, una de cada cuatro veces, con el teclado
  const sitio = async (id) => {
    await p.waitForFunction(() => app.mesa.sel, null, { timeout: 4000 }); const q = await p.evaluate((id) => { const M = app.mesa, S = M.sel; if (!S.ids.includes(id)) id = S.ids[0]; const [x, y, z] = M.E.punto(S.tipo, id); return { id, pieza: S.pieza, tipo: S.tipo, pt: M.E.proyecta(x, y, z + 0.02) }; }, id), [x, y] = q.pt, dentro = await p.evaluate(([x, y]) => document.elementFromPoint(x, y)?.id === 'isla', [x, y]);
    if (dentro && n % 4) { if (tacto) { await p.touchscreen.tap(x, y); await p.waitForTimeout(10); const id = await p.evaluate(() => app.mesa.sel?.id ?? -9); if (id === q.id) await toca('.sigue.puede'); else if (id !== -9) { cuenta('el dedo cae en otro'); await p.evaluate((id) => app.mesa.sel?.fin(id), q.id); } } else { await p.mouse.move(x, y); const id = await p.evaluate(() => app.mesa.sel?.id ?? -9); if (id !== q.id) { cuenta('el ratón cae en otro'); await p.evaluate((id) => app.mesa.sel?.fin(id), q.id); } else await p.mouse.click(x, y); } cuenta('sitio ' + q.pieza); }
    else { if (!dentro) cuenta('tapado por un panel'); await p.evaluate(([id]) => { const M = app.mesa, S = M.sel, orden = S.tipo === 'cruce' ? [...S.ids].sort((a, b) => M.vale(b) - M.vale(a)) : S.ids; M.sitios.querySelectorAll('button')[orden.indexOf(id)].focus(); }, [q.id]); await p.keyboard.press('Enter'); cuenta('teclado ' + q.pieza); } await p.waitForTimeout(4);
  };
  const nom = (i) => p.evaluate((x) => app.mesa.J.jug[x].nombre, i), vecino = async (i) => toca(`.aviso button:has-text("${await nom(i)}")`);
  const pide = async (m) => { for (let r = 0; r < m.length; r++) for (let k = 0; k < m[r]; k++) await toca(`dialog[open] [aria-label="Añadir ${REC[r]}"]`); await toca('dialog[open] footer button'); }, uno = (r) => REC.map((_, i) => +(i === r));
  // «Murallas»: cada jugada por su camino en la interfaz
  const GUARDIA = { activa: 'Despertar', asciende: 'Ascender', marcha: 'Mover', ahuyenta: 'Echar al ' };
  const murallas = async (a) => {
    if (a.t === 'mejora') { await toca('[data-oficio="mejoras"]'); await toca(`dialog[open] .pista[data-g="${a.g}"] button`); }
    else if (GUARDIA[a.t]) { const de = a.de ?? a.v; await toca('[data-oficio="tropa"]'); if (await p.evaluate(() => !!app.mesa.sel)) { await p.evaluate((id) => app.mesa.sel.fin(id), de); await p.waitForSelector('.aviso button'); } await toca(`.aviso button:has-text("${GUARDIA[a.t]}")`); if (a.t === 'marcha') await sitio(a.v); }
    else if (a.t === 'acta') {
      await toca(p.locator('.desarrollo button').last()); if ((await p.getAttribute('dialog[open] .otras [aria-pressed=true]', 'data-t', { timeout: 300 }).catch(() => a.c)) !== a.c) await toca(`dialog[open] .otras [data-t="${a.c}"]`); await toca('dialog[open] .gordo'); const cara = (f, n) => toca(p.locator('dialog[open] .dosdados fieldset').nth(f).locator('button').nth(n - 1));
      if (['mercado', 'diezmo'].includes(a.c)) await pide(uno(a.x)); else if (a.c === 'aduana') await toca(p.locator('dialog[open] .escaparate button').nth(a.x - 5)); else if (a.c === 'trucado') { await cara(0, Math.floor(a.x / 10)); await cara(1, a.x % 10); await toca('dialog[open] footer button'); } else if (['socio', 'chisme', 'soborno'].includes(a.c)) await vecino(a.x);
      else if (a.c === 'lindes') { await sitio(a.x[0]); await sitio(a.x[1]); } else if (a.c === 'planos') { if (await p.locator('dialog[open]').count()) await toca(`dialog[open] button:has-text("${a.en === 'atarazana' ? 'Atarazana' : 'Ciudad'}")`); await sitio(a.x); } else if (a.x !== undefined) await sitio(a.x);
    } else if (a.t === 'oferta') { await vecino(a.a); await pide(uno(a.r)); } else return false; cuenta(a.t === 'acta' ? 'carta ' + a.c : a.t); return true;
  };
  // «Caminos y mareas»: hojas de redes, reales, carro y favores; y las respuestas que se dan en el tablero
  const reales = async (a) => { await toca('[data-oficio="reales"]'); await toca(p.locator('dialog[open] .pagina:not([hidden]) .ops').nth(a.t === 'compra' ? 0 : 1).locator('button').nth(a.t === 'compra' ? a.r : a.doy)); await toca('dialog[open] .pagina:not([hidden]) footer button'); };
  const caminos = async (a) => {
    if (a.t === 'red') { await toca('[data-oficio="redes"]'); await toca(`dialog[open] .jugada[data-k="${a.k}"]`); if (a.k === 2 && await p.locator('dialog[open]').count()) await toca(`dialog[open] button:has-text("${a.mar ? 'Al corsario' : 'Al ladrón'}")`); if (a.k === 3) await vecino(a.de); if (a.k === 4) await pide(uno(a.r)); if (a.k === 7 && a.g !== undefined) await toca(p.locator('dialog[open] .escaparate button').nth(a.g)); }
    else if (a.t === 'zueco') { await toca('[data-oficio="redes"]'); await toca(`dialog[open] .aparte button:has-text("${await nom(a.a)}")`); }
    else if (a.t === 'compra' || a.t === 'vende') await reales(a);
    else if (a.t === 'mejoraCarro') { await toca('[data-oficio="carro"]'); await toca('dialog[open] footer .gordo'); }
    else if (a.t === 'forzoso' || a.t === 'despeja' || a.t === 'licencia') { await toca('[data-oficio="favores"]'); await toca(`dialog[open] .jugada[data-k="${a.t === 'forzoso' && a.g ? 'forzoso_g' : a.t}"]`); if (a.t === 'licencia' && await p.evaluate(() => !!app.mesa.sel)) await sitio(a.v); }
    else return false; cuenta(a.t + (a.k ? ' ' + a.k : '')); return true;
  };
  // «Rumbo incierto»: embarcar, el viaje de cada barco y las hojas de carga
  const UNA = { familia: 'una familia', tripulacion: 'una tripulación', atun: 'un atún', ambar: 'un cofre de ámbar' }, VARIAS = { tripulacion: 'tripulaciones', ambar: 'cofres de ámbar' }, cosas = (L) => [...new Set(L)].map((k) => { const n = L.filter((x) => x === k).length; return n > 1 ? `${n} ${VARIAS[k]}` : UNA[k]; }).sort().join('+');
  const rumbo = async (a) => {
    if (a.t === 'suelta') { await toca('[data-oficio="barcos"]'); const b = p.locator('dialog[open] .aparte').filter({ hasText: a.k === 'barco' ? 'Retirar el barco' : UNA[a.k].split(' ').pop() }).locator(`button:has-text("${a.k === 'barco' ? 'Retirar el barco' : 'Dejar ' + UNA[a.k]}")`).first(), h = await b.elementHandle(); await toca(h); await toca(h); }
    else if (a.t === 'trueque') { await toca('[data-oficio="trueque"]'); await pide(uno(a.r)); }
    else if (a.t === 'tripula') await toca((await p.locator('[data-obra="tripulacion"]').count()) ? '[data-obra="tripulacion"]' : '[data-oficio="tripulacion"]');
    else return false; cuenta(a.t + (a.t === 'suelta' ? ' ' + a.k : '')); return true;
  };
  const jugadas = async (a) => {   // la hoja que pregunta cómo repartir la carga o a quién desembarcar
    const T = await p.$$eval('dialog[open] .jugada', (L) => L.map((e) => e.querySelector('b,strong')?.textContent || e.textContent)), minus = (t) => t.charAt(0).toLowerCase() + t.slice(1);
    const i = a.t === 'estiba' ? T.findIndex((t) => (t === 'Nada a bordo' ? '' : minus(t).split(/, | y /).sort().join('+')) === cosas(a.bodega)) : a.t === 'desembarca' ? T.findIndex((t) => (a.k > 1 ? t.startsWith(`Dejar ${a.k}`) : a.k ? t.startsWith('Dejar una') : t.startsWith('Hacer amistad') || !T.some((x) => x.startsWith('Hacer amistad')))) : -1; if (i < 0) console.log('NO ESTÁ EN LA HOJA', JSON.stringify(a), T); await toca(p.locator('dialog[open] .jugada').nth(Math.max(0, i))); cuenta('hoja de ' + a.t);
  };
  let n = 0, atasco = 0, ult = ''; const max = +(seg || 100) * 1000;
  while (n++ < 4000 && Date.now() - T0 < max) {
    const q = await p.evaluate(async () => {
      const M = app.mesa, J = M.J, { decidir } = await import('./js/ia.js'); if (J.fase === 'fin') return { fin: true }; const dlg = document.querySelector('dialog.de-mesa[open]'), S = M.sel, base = { fase: J.fase, ronda: J.ronda, turno: J.turno, espera: J.espera?.length || 0, pts: J.jug.map((_, i) => M.P.puntos(i)) }, mio = M.P.quien().includes(M.yo), a = mio ? decidir(M.P, M.yo) : null;
      const q = J.espera?.find((x) => x.j === M.yo); if (dlg && mio && q && ['voto', 'regala', 'devuelve'].includes(q.que)) return { ...base, que: 'hoja', cual: q.que, a };
      if (dlg && mio && (J.espera?.length || J.fase === 'descartar')) return { ...base, que: 'cuenta', cual: q?.que, de: q?.de, a };
      const bt = [...M.av.querySelectorAll('button')].map((b) => b.textContent), pt = (id) => { const [x, y, z] = M.E.punto(S.tipo, id); return M.E.proyecta(x, y, z + 0.02); }, ir = (id) => ({ ...base, que: 'sitio', id, pieza: S.pieza, tipo: S.tipo, pt: pt(id) }), pulsa = (texto) => ({ ...base, que: 'boton', texto, pieza: S?.pieza }), nadie = { ...base, que: 'salta', pieza: S?.pieza };
      if (J.fase === 'salida' && mio && a && !q) {
        if (dlg) return { ...base, que: 'jugadas', a }; if (S?.tipo === 'cruce' && a.t === 'funda') return ir(a.v);
        if (S?.pieza === 'nave') {
          if (a.t === 'fin') return nadie; if (a.t === 'suelta') return { ...base, que: 'turno', a }; if (a.n !== undefined && M.timon !== a.n) return pulsa('Otro barco'); if (a.t === 'boga') { const e = a.via[a.via.length - 1]; return S.ids.includes(e) ? ir(e) : { ...base, que: 'raro', a, bt }; }
          const B = [].concat({ rema: 'Remar', estiba: ['Cargar en el muelle', 'Cambiar la carga'], funda: 'Fundar un poblado', desembarca: ['Desembarcar en la cala', 'Hacer amistad en la aldea', 'Desembarcar'], recoge: 'Recoger tripulación', iza: 'Subir el atún', entrega: 'Entregar la carga', reta: 'Plantar cara', otea: 'Dado del mar', red: a.k === 2 ? 'Burlar al corsario' : 'Otro viaje' }[a.t] || '?'), t = bt.find((x) => B.some((b) => x.startsWith(b))); return t ? { ...pulsa(t), a } : { ...base, que: 'raro', a, bt };
        }
      }
      if (S?.tipo === 'bodega' && mio && a) { const { deSitio } = await import('./js/anadidos-rumbo.js'), id = S.ids.find((i) => { const s = deSitio(i); return a.v !== undefined ? s.k === 1 && s.a === a.v : s.k === 2 && s.a % 10 === a.n; }); return ir(id ?? S.ids[0]); }
      if (S && mio && a) {
        if (a.t === 'fin' || (q?.que === 'voto' && a.e < 0)) return nadie;
        if (a.t === 'corre') return ir(S.pieza === 'este' ? a.de : a.e);
        if (a.t === 'rueda') { const { rutas } = await import('./js/mesa-caminos.js'); return S.ids.includes(a.v) ? ir(a.v) : ir(S.ids[0]); }
        if (a.t === 'pienso') return pulsa('Dar pienso'); if (a.t === 'arre') return pulsa('¡Arre!'); if (a.t === 'espanta') return S.pieza === 'carro' ? pulsa('Espantar a un lobo') : ir(S.pieza === 'este' ? a.e : a.a);
        if (q?.que === 'neutral') return S.clave !== 'n' + a.k ? { ...base, que: 'cambia', a, texto: S.alt['n' + a.k].t } : ir(a.x);
        if (q?.que === 'senuelo') return ir(S.texto.includes('sale el') ? a.de : a.a); if (q?.que === 'lobo') return ir(S.pieza === 'este' ? a.de : a.a); if (q?.que === 'pierde' && a.paga) return pulsa('Pagar 5 reales'); if (q?.que === 'templa' && a.v === undefined) return pulsa('Con uno basta'); if (q?.que === 'recoloca' && a.e === undefined) return pulsa('No volver a ponerlo');
      }
      if (mio && a && !S && bt.length && q && ['hurto', 'regala', 'corsario'].includes(q.que)) return { ...base, que: 'quien', a: q.que !== 'regala' ? (J.jug[a.de] && bt.some((t) => t.includes(J.jug[a.de].nombre)) ? a.de : J.jug.findIndex((x) => bt[0].includes(x.nombre))) : a.a };
      if (S) { if (S.alt && S.alt[a.t] && a.t !== S.pieza) return { ...base, que: 'cambia', a, texto: S.alt[a.t].t }; let id = S.pieza === 'suelto' ? a.de : a.v ?? a.e ?? a.h; if (!S.ids.includes(id)) id = S.ids[0]; return { ...base, que: 'sitio', id, pieza: S.pieza, tipo: S.tipo, pt: (() => { const [x, y, z] = M.E.punto(S.tipo, id); return M.E.proyecta(x, y, z + 0.02); })() }; }
      const bot = [...M.av.querySelectorAll('button')].map((b) => b.textContent); if (bot.length && !(M.manda && J.mur?.contrato.length)) return { ...base, que: bot.includes('Aceptar') ? 'oferta' : 'robar', bot }; return { ...base, que: M.manda ? 'turno' : 'espera', a };
    });
    if (q.fin) break; const clave = JSON.stringify(q); pasos.push(clave.slice(0, 260)); atasco = clave === ult ? atasco + 1 : 0; ult = clave; if (atasco > 60) { console.log('ATASCO', clave.slice(0, 500)); await p.screenshot({ path: `atasco-${w}x${h}.png` }); break; } const a = q.a;
    if (q.que === 'raro') { console.log('NO HAY BOTÓN', JSON.stringify(q).slice(0, 700)); await p.evaluate((a) => app.mesa.sel?.fin(a), q.a); cuenta('sin botón'); continue; } if (q.que === 'jugadas') { await jugadas(a); continue; }
    if (q.que === 'espera') { await p.waitForTimeout(20); continue; }
    if (q.que === 'cuenta') { if (q.cual === 'cambia') { await pide(uno(a.g)); cuenta('cambia'); continue; } if (q.cual === 'botin') { await toca(`dialog[open] .numeros button:has-text("${a.tela ? 'rollo' : 'carta'}")`); cuenta('botín'); continue; } if (a.g !== undefined || a.c) { const k = a.c ? await p.evaluate(([c, de]) => [...new Set(app.mesa.J.jug[de].actas)].indexOf(c), [a.c, q.cual === 'espia' ? q.de : await p.evaluate(() => app.mesa.yo)]) : a.g; await toca(p.locator('dialog[open] .escaparate button').nth(k)); cuenta(q.cual === 'espia' ? 'chisme: elegir' : a.c ? 'devolver carta' : 'premio'); continue; } await pide(a.m || uno(a.r)); cuenta(q.cual || 'descartar'); continue; }
    if (q.que === 'salta') { await toca('.sigue'); cuenta(q.pieza === 'mula' ? 'no pujar' : 'fin de movimiento'); continue; } if (q.que === 'boton') { await toca(`.aviso button:has-text("${q.texto}")`); cuenta(q.texto); continue; } if (q.que === 'quien') { await vecino(q.a); cuenta('a quién'); continue; }
    if (q.que === 'hoja') { await pide(q.cual === 'regala' ? uno(a.r) : a.m); cuenta(q.cual); continue; }
    if (q.que === 'cambia') { await toca(`.aviso button:has-text("${q.texto}")`); cuenta('cambia a ' + a.t); continue; }
    if (q.que === 'sitio') { await sitio(q.id); continue; }
    if (q.que === 'oferta') { await toca('.aviso button:has-text("No, gracias")'); cuenta('oferta'); continue; } if (q.que === 'robar') { await toca('.aviso button'); cuenta('robar'); continue; }
    if (con.includes('murallas') && await murallas(a)) continue;
    if (await caminos(a)) continue; if (con.includes('rumbo') && await rumbo(a)) continue;
    const of = p.locator(`[data-oficio="${a.t}"]`); if (await p.locator(`[data-obra="${a.t}"]`).count()) { await toca(`[data-obra="${a.t}"]`); cuenta(a.t); } else if (a.t === 'comprar') { await toca('[data-obra="carta"]'); cuenta('comprar'); } else if (a.t === 'tirar' || a.t === 'fin') { await toca('.sigue'); cuenta(a.t); }
    else if (a.t === 'banco') { await toca('.cambio'); await toca('dialog[open] [role=tab]:nth-child(2)'); await toca(p.locator('dialog[open] .ops').nth(0).locator('button').nth(a.doy)); await toca(p.locator('dialog[open] .ops').nth(1).locator('button').nth(a.pido)); await toca('dialog[open] .pagina:not([hidden]) footer button'); cuenta('banco'); }
    else if (!a.carta && await of.count()) { await toca(of); if (a.t === 'obra' && await p.locator('dialog[open] .obras').count()) { const k = await p.evaluate((o) => { const O = [...document.querySelectorAll('dialog[open] .gran')]; return O.findIndex((e) => e.querySelector('button:not(:disabled)') && e.dataset.o === o); }, a.o); await toca(k >= 0 ? p.locator('dialog[open] .gran').nth(k).locator('button') : 'dialog[open] .gran button:not(:disabled)'); } if (a.t === 'asalta') await toca('dialog[open] .numeros button'); cuenta('oficio ' + a.t); }
    else { const c = a.carta ? 'guardia' : a.t; await toca(p.locator('.desarrollo button').last()); if ((await p.getAttribute('dialog[open] .otras [aria-pressed=true]', 'data-t', { timeout: 300 }).catch(() => c)) !== c) await toca(`dialog[open] .otras [data-t="${c}"]`); if (a.carta) { await toca('dialog[open] .mas button'); cuenta('guardia para armar'); continue; } await toca('dialog[open] .gordo'); cuenta(c); if (c === 'hallazgo') { await toca(`dialog[open] [aria-label="Añadir ${REC[a.a]}"]`); await toca(`dialog[open] [aria-label="Añadir ${REC[a.b]}"]`); await toca('dialog[open] footer button'); } if (c === 'acaparador') { await toca(`dialog[open] [aria-label="Añadir ${REC[a.r]}"]`); await toca('dialog[open] footer button'); } }
  }
  const f = await p.evaluate(() => { const M = app.mesa, J = M.J; return { fase: J.fase, ronda: J.ronda, gana: J.gana, yo: M.yo, pts: J.jug.map((_, i) => M.P.puntos(i)), sumas: J.jug.map((_, i) => M.desglose(i).reduce((s, x) => s + x[1], 0)), guardada: localStorage.getItem('cambio-oveja:partida') }; }); if (f.fase === 'fin') { await p.waitForSelector('dialog.final', { timeout: 8000 }); if (f.pts.join() !== f.sumas.join()) console.log('EL DESGLOSE NO CUADRA', f.pts, f.sumas); if (foto) await p.screenshot({ path: foto }); }
  console.log(`${w}×${h} ${escT} ${rivales}: ${f.fase === 'fin' ? 'TERMINADA' : 'SIN TERMINAR'} en ${f.ronda} turnos, puntos ${f.pts.join('-')}, gana ${f.gana === f.yo ? 'quien juega' : f.gana}, guardada ${f.guardada?.length ?? null}, ${Math.round((Date.now() - T0) / 1000)} s`, JSON.stringify(usos));
};
