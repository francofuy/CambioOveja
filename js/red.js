// Conexión directa entre navegadores (WebRTC). Un servicio público de presentación (PeerJS) pone en contacto a los aparatos por el código de la sala; a partir de ahí, las jugadas van de uno a otro sin pasar por nadie.
// Para probar sin internet: ?senal=localhost:9000 con un servidor «peer» propio
export const WEB = 'https://francofuy.github.io/CambioOveja/';
const PRE = 'cambio-oveja-', LETRAS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', CALLA = 14000, LATE = 4000;
// Dentro de Claude, la página no puede conectar con nada de fuera: ahí se manda a la web
export const encerrada = () => /claudeusercontent|claude\.(ai|site)/.test(location.hostname) || !!window.claude?.hot;
export const nuevoCodigo = () => Array.from(crypto.getRandomValues(new Uint8Array(4)), (b) => LETRAS[b % LETRAS.length]).join('');   // 32 letras y cifras que no se confunden entre sí
export const limpiaCodigo = (t) => String(t || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4);
// La dirección a la que lleva el QR: esta misma página si ya está en la web; si no (archivo suelto, artefacto), la de GitHub
export function enlace(codigo) { const l = location, web = /^https?:$/.test(l.protocol) && !/claudeusercontent|claude\.(ai|site)/.test(l.hostname) && window.top === window, q = new URLSearchParams(l.search), s = q.get('senal'); return `${web ? l.origin + l.pathname.replace(/index\.html$/, '') : WEB}?sala=${codigo}${web && s ? '&senal=' + s : ''}${web && q.has('prueba') ? '&prueba' : ''}`; }
const FALLOS = { 'browser-incompatible': 'Este navegador no permite conectar aparatos entre sí.', 'peer-unavailable': 'No hay ninguna sala abierta con ese código.', network: 'No se ha podido llegar al servicio que presenta los aparatos. Comprueba la conexión a internet.', tiempo: 'La sala no contesta. Prueba a poner los dos aparatos en la misma wifi.' };
const fallo = (t) => Object.assign(new Error(FALLOS[t] || FALLOS.network), { tipo: t });
let lib = null; const carga = async () => { if (!('RTCPeerConnection' in window)) throw fallo('browser-incompatible'); await (lib ||= import('./ajeno/peerjs.min.js')); return window.Peer; };
async function presenta(id) {   // da de alta este aparato en el servicio; sin id, uno cualquiera
  const Peer = await carga(), s = new URLSearchParams(location.search).get('senal'), o = { debug: 0, ...(s ? { host: s.split(':')[0], port: +s.split(':')[1] || 9000, path: '/', secure: false, config: { iceServers: [] } } : {}) };
  return new Promise((ok, no) => { const p = id ? new Peer(id, o) : new Peer(o), t = setTimeout(() => { p.destroy(); no(fallo('network')); }, 15000); let hecho = false; p.once('open', () => { hecho = true; clearTimeout(t); ok(p); }); p.on('error', (e) => { if (hecho) return; clearTimeout(t); p.destroy(); no(fallo(e.type)); }); });   // una vez dentro, un fallo del servicio no corta lo que ya está conectado
}
// Si se pierde el servicio de presentación, lo ya conectado sigue; se vuelve a llamar para que puedan entrar otros
const insiste = (p) => p.on('disconnected', () => { const f = () => { if (p.destroyed || !p.disconnected) return; try { p.reconnect(); } catch { /* ya lo intentará otra vez */ } setTimeout(f, 6000); }; setTimeout(f, 1200); });
const manda = (c, m) => { if (c.open) try { c.send(JSON.stringify(m)); } catch (e) { console.warn(e.message); } }, lee = (d) => { try { const m = JSON.parse(d); return m && typeof m === 'object' ? m : null; } catch { return null; } };
// Vigila una conexión: si calla demasiado, se da por perdida
function vigila(c, alMensaje, alPerder) {
  let oido = Date.now(), fin = false; const acaba = () => { if (fin) return; fin = true; clearInterval(r); try { c.close(); } catch { /* ya estaba cerrada */ } alPerder(); }, r = setInterval(() => { if (Date.now() - oido > CALLA) return acaba(); manda(c, { t: 'late' }); }, LATE);
  c.on('data', (d) => { oido = Date.now(); const m = lee(d); if (m && m.t !== 'late') alMensaje(m); }); c.on('close', acaba); c.on('error', acaba); return acaba;
}

// La pantalla común abre la sala y atiende a quien llega
export async function abre(codigo, { mensaje, sale }) {
  let p = null; for (let i = 0; !p; i++) { try { p = await presenta(PRE + codigo); } catch (e) { if (e.tipo !== 'unavailable-id' || i > 7) throw e; await new Promise((r) => setTimeout(r, 1500)); } }   // al recargar, el código tarda unos segundos en quedar libre
  insiste(p); const G = new Set(); p.on('connection', (c) => c.on('open', () => { G.add(c); vigila(c, (m) => mensaje(c, m), () => { G.delete(c); sale(c); }); }));
  return { codigo, manda, todos: (m) => G.forEach((c) => manda(c, m)), echa: (c) => setTimeout(() => c.close(), 300), cierra: () => { G.forEach((c) => manda(c, { t: 'cierra' })); setTimeout(() => p.destroy(), 250); } };
}
// Un móvil entra en la sala
export async function entra(codigo, { mensaje, sale }) {
  const p = await presenta(); insiste(p);
  return new Promise((ok, no) => { const c = p.connect(PRE + codigo, { reliable: true }), t = setTimeout(() => { p.destroy(); no(fallo('tiempo')); }, 15000), mal = (e) => { if (hecho) return; clearTimeout(t); p.destroy(); no(fallo(e.type)); }; let hecho = false; p.on('error', mal); c.on('error', mal); c.on('open', () => { hecho = true; clearTimeout(t); const acaba = vigila(c, mensaje, () => { p.destroy(); sale(); }); ok({ manda: (m) => manda(c, m), cierra: () => { manda(c, { t: 'adios' }); setTimeout(acaba, 200); } }); }); });
}
