// Todo el juego en un solo archivo que se abre con doble clic, sin servidor y sin internet: node herramientas/unico.mjs salida.html
// Une los módulos con esbuild (lo trae npx la primera vez; o la variable ESBUILD con la ruta del programa) y mete dentro estilos, letras, modelos, dibujos y la guía.
import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), sale = path.resolve(process.argv[2] || 'JUGAR.html'), en = (f) => path.join(raiz, f), lee = (f) => fs.readFileSync(en(f), 'utf8'), b64 = (f) => fs.readFileSync(en(f)).toString('base64');
const args = [en('js/principal.js'), '--bundle', '--format=iife', '--target=es2021', '--charset=utf8', '--minify-whitespace', '--log-level=warning'], N = process.platform === 'win32' ? 'npx.cmd' : 'npx';
const js = (process.env.ESBUILD ? execFileSync(process.env.ESBUILD, args, { maxBuffer: 1 << 28 }) : execFileSync(N, ['--yes', 'esbuild@0.28.2', ...args], { maxBuffer: 1 << 28, shell: process.platform === 'win32' })).toString('utf8').replace(/<\/(script)/gi, '<\\/$1').replace(/<!--/g, '<\\!--');
const MIME = { woff2: 'font/woff2', webp: 'image/webp' }, css = (lee('css/estilo.css') + lee('css/taller.css') + lee('css/mando.css')).replace(/url\(\.\.\/([^)]+\.(woff2|webp))\)/g, (_, f, t) => `url(data:${MIME[t]};base64,${b64(f)})`); if (/url\((?!data:)/.test(css)) throw new Error('Queda un archivo suelto en los estilos');
const TIPO = { json: 'application/json', txt: 'text/plain', webp: 'image/webp', pdf: 'application/pdf' }, L = []; (function mira(d) { for (const x of fs.readdirSync(en(d), { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1))) { const f = `${d}/${x.name}`; if (f === 'recursos/interfaz') continue; if (x.isDirectory()) mira(f); else if (TIPO[f.split('.').pop()]) L.push(f); } })('recursos');
// Los modelos y los datos ya son texto: van tal cual. Lo demás, en base 64
const texto = (f) => /\.(txt|json)$/.test(f), bloques = L.map((f) => { const t = texto(f) ? lee(f) : b64(f); if (texto(f) && /<\/script|<!--/i.test(t)) throw new Error(`${f} no se puede incluir tal cual`); return `<script type="incluido/${texto(f) ? 'texto' : 'base64'}" id="${f}">${t}</script>`; });

// Lo que el juego pide por su ruta sale de esos bloques, en vez de la red
function incluido(TIPO) {
  const D = new Map(), B = new Map(), RUTA = /^recursos\/[^?#]+$/, si = (u) => typeof u === 'string' && RUTA.test(u) && document.getElementById(u);
  const datos = (u) => { if (!D.has(u)) { const e = document.getElementById(u), t = e.textContent, tipo = TIPO[u.split('.').pop()]; let b; if (e.type.endsWith('texto')) b = new Blob([t], { type: tipo }); else { const s = atob(t), a = new Uint8Array(s.length); for (let i = 0; i < a.length; i++) a[i] = s.charCodeAt(i); b = new Blob([a], { type: tipo }); } D.set(u, b); } return D.get(u); };
  const ruta = (u) => { if (!si(u)) return u; if (!B.has(u)) B.set(u, URL.createObjectURL(datos(u))); return B.get(u); }, red = window.fetch.bind(window);
  window.fetch = async (u, o) => { if (!si(u)) return red(u, o); const b = datos(u); return new Response(b, { status: 200, headers: { 'content-type': b.type, 'content-length': String(b.size) } }); };
  const pone = Element.prototype.setAttribute; Element.prototype.setAttribute = function (k, v) { return pone.call(this, k, (k === 'src' && this instanceof HTMLImageElement) || (k === 'href' && this instanceof HTMLAnchorElement) ? ruta(v) : v); };
  const cambia = (C, k, f) => { const q = Object.getOwnPropertyDescriptor(C.prototype, k); if (q?.set) Object.defineProperty(C.prototype, k, { ...q, set(v) { q.set.call(this, f(v)); } }); };
  cambia(HTMLImageElement, 'src', ruta); cambia(HTMLAnchorElement, 'href', ruta); cambia(CSSStyleDeclaration, 'backgroundImage', (v) => String(v).replace(/url\((recursos\/[^)]+)\)/g, (_, u) => `url(${ruta(u)})`));
  // El botón de la guía guarda el PDF con la descarga normal del navegador
  window.claude ??= { use: async (que) => (que === 'downloads' ? { async save({ filename, data }) { const a = document.createElement('a'), u = URL.createObjectURL(data); a.href = u; a.download = filename.normalize('NFD').replace(/[\u0300-\u036f]/g, ''); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); } } : null) };
}
const cuerpo = lee('index.html').match(/<body>([\s\S]*?)<script type="module"/)[1].trim();
fs.writeFileSync(sale, `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8">
<title>Cambio Oveja</title>
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<style>${css}</style>
</head>
<body>
${cuerpo}
${bloques.join('\n')}
<script>(${incluido})(${JSON.stringify(TIPO)});</script>
<script>${js}</script>
</body>
</html>
`);
console.log(`${path.basename(sale)}: ${L.length} archivos dentro, ${(fs.statSync(sale).size / 1048576).toFixed(1)} MB`);
