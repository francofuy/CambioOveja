// Apaga cada efecto por separado y mide cuánto cambia la imagen: node herramientas/efectos.mjs carpeta paleta
import { createRequire } from 'node:module'; import fs from 'node:fs'; const { chromium } = createRequire(import.meta.url)('playwright');
const [, , dir, pal = 'brasa', extra = ''] = process.argv; fs.mkdirSync(dir, { recursive: true });
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await (await b.newContext({ viewport: { width: 800, height: 500 } })).newPage(); p.on('pageerror', (e) => console.log('[pagina]', e.message));
await p.goto(`http://localhost:8123/herramientas/prueba.html?paleta=${pal}&${extra}`); await p.waitForFunction('window.listo', null, { timeout: 60000 }); console.log(await p.evaluate(() => JSON.stringify(window.errores)));
const r = await p.evaluate(async () => {
  const E = window.E, gl = E.gl, W = E.canvas.width, H = E.canvas.height, lee = () => { E.dibuja(); const d = new Uint8Array(W * H * 4); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, d); return [d, E.canvas.toDataURL('image/jpeg', 0.9)]; }, T = E.t, [base, f0] = lee(), out = [];
  for (let i = 0; i < 12; i++) { E.fx[i] = 0; const [d, f] = lee(); E.fx[i] = 1; let s = 0, n = 0; for (let k = 0; k < d.length; k += 4) { const e = Math.abs(d[k] - base[k]) + Math.abs(d[k + 1] - base[k + 1]) + Math.abs(d[k + 2] - base[k + 2]); s += e; if (e > 18) n++; } out.push([i + 1, +(s / (W * H * 3)).toFixed(2), +(100 * n / (W * H)).toFixed(1), f]); await new Promise((r) => setTimeout(r, 0)); } return { f0, out, err: gl.getError() };
});
const g = (n, f) => fs.writeFileSync(`${dir}/${n}.jpg`, Buffer.from(f.split(',')[1], 'base64')); g('todos', r.f0); console.log('error GL', r.err); r.out.forEach(([i, m, n, f]) => { console.log(`efecto ${i}: cambio medio ${m}, píxeles que cambian ${n} %`); g('sin' + i, f); }); await b.close();
