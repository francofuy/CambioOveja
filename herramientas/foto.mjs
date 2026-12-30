// Capturas del escenario: node herramientas/foto.mjs salida.png "calidad=alta&paleta=faro" [ancho] [alto] [escala]
import { createRequire } from 'node:module'; const { chromium } = createRequire(import.meta.url)('playwright');
const [, , sal, q = '', w = 1280, h = 800, dpr = 1] = process.argv;
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), c = await b.newContext({ viewport: { width: +w, height: +h }, deviceScaleFactor: +dpr }), p = await c.newPage();
p.on('console', (m) => { if (['error', 'warning'].includes(m.type())) console.log('[' + m.type() + ']', m.text().slice(0, 1500)); }); p.on('pageerror', (e) => console.log('[pagina]', e.message));
await p.goto('http://localhost:8123/herramientas/prueba.html?' + q); await p.waitForFunction('window.listo', null, { timeout: 110000 }); const r = await p.evaluate(() => ({ errores: window.errores, info: window.info })); console.log(JSON.stringify(r).slice(0, 3000));
if (!r.errores.length) { const d = await p.evaluate(() => { window.E.dibuja(); return document.getElementById('c').toDataURL('image/png'); }); (await import('node:fs')).writeFileSync(sal, Buffer.from(d.split(',')[1], 'base64')); } await b.close();
