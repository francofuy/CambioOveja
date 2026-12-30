// Código QR propio: texto en bytes, corrección M, versiones 1 a 6 (hasta 106 letras: de sobra para una dirección). Devuelve una rejilla de verdaderos y falsos
const BLOQUES = [null, [10, [16]], [16, [28]], [26, [44]], [18, [32, 32]], [24, [43, 43]], [16, [27, 27, 27, 27]]];   // correctores por bloque y datos de cada uno
const EXP = [], LOG = []; for (let i = 0, x = 1; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x > 255) x ^= 0x11d; } for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
const por = (a, b) => (a && b ? EXP[LOG[a] + LOG[b]] : 0);
function correctores(datos, n) {
  let g = [1]; for (let i = 0; i < n; i++) { const q = Array(g.length + 1).fill(0); g.forEach((c, k) => { q[k] ^= c; q[k + 1] ^= por(c, EXP[i]); }); g = q; }
  const r = [...datos, ...Array(n).fill(0)]; for (let i = 0; i < datos.length; i++) { const f = r[i]; if (f) g.forEach((c, k) => { r[i + k] ^= por(c, f); }); } return r.slice(datos.length);
}
export function qr(texto) {
  const B = [...new TextEncoder().encode(texto)], v = BLOQUES.findIndex((b, i) => i && b[1].reduce((s, x) => s + x) >= B.length + 2); if (v < 1) throw new Error('El texto no cabe en el código');
  const [nc, L] = BLOQUES[v], total = L.reduce((s, x) => s + x), bits = []; const mete = (n, k) => { for (let i = k - 1; i >= 0; i--) bits.push((n >> i) & 1); };
  mete(4, 4); mete(B.length, 8); B.forEach((b) => mete(b, 8)); mete(0, Math.min(4, total * 8 - bits.length)); while (bits.length % 8) bits.push(0); const D = []; for (let i = 0; i < bits.length; i += 8) D.push(parseInt(bits.slice(i, i + 8).join(''), 2)); for (let i = 0; D.length < total; i++) D.push(i % 2 ? 0x11 : 0xec);
  let p = 0; const G = L.map((n) => D.slice(p, (p += n))), C = G.map((d) => correctores(d, nc)), S = []; for (let i = 0; i < Math.max(...L); i++) G.forEach((d) => { if (i < d.length) S.push(d[i]); }); for (let i = 0; i < nc; i++) C.forEach((d) => S.push(d[i]));
  const N = 17 + 4 * v, M = Array.from({ length: N }, () => Array(N).fill(null)), pon = (x, y, c) => { if (x >= 0 && y >= 0 && x < N && y < N) M[y][x] = c; };
  for (const [a, b] of [[0, 0], [N - 7, 0], [0, N - 7]]) for (let y = -1; y < 8; y++) for (let x = -1; x < 8; x++) { const r = Math.max(Math.abs(x - 3), Math.abs(y - 3)); pon(a + x, b + y, r === 3 || r < 2); }
  if (v > 1) { const c = N - 7; for (let y = -2; y < 3; y++) for (let x = -2; x < 3; x++) pon(c + x, c + y, Math.max(Math.abs(x), Math.abs(y)) !== 1); }
  for (let i = 8; i < N - 8; i++) { M[6][i] = i % 2 === 0; M[i][6] = i % 2 === 0; } M[N - 8][8] = true;
  const formato = (m) => { let d = (0 << 3) | m, r = d << 10; for (let i = 14; i > 9; i--) if ((r >> i) & 1) r ^= 0x537 << (i - 10); return ((d << 10) | r) ^ 0x5412; }, ponF = (Q, m) => { const f = formato(m), b = (i) => ((f >> i) & 1) === 1; for (let i = 0; i < 6; i++) Q[i][8] = b(i); Q[7][8] = b(6); Q[8][8] = b(7); Q[8][7] = b(8); for (let i = 9; i < 15; i++) Q[8][14 - i] = b(i); for (let i = 0; i < 8; i++) Q[8][N - 1 - i] = b(i); for (let i = 8; i < 15; i++) Q[N - 15 + i][8] = b(i); };
  ponF(M, 0); const libre = M.map((f) => f.map((c) => c === null)); let k = 0;
  for (let x = N - 1, sube = true; x > 0; x -= 2, sube = !sube) { if (x === 6) x--; for (let i = 0; i < N; i++) { const y = sube ? N - 1 - i : i; for (const c of [x, x - 1]) if (libre[y][c]) { M[y][c] = k < S.length * 8 ? ((S[k >> 3] >> (7 - (k & 7))) & 1) === 1 : false; k++; } } }
  const T = [(x, y) => (x + y) % 2, (x, y) => y % 2, (x) => x % 3, (x, y) => (x + y) % 3, (x, y) => ((y >> 1) + Math.floor(x / 3)) % 2, (x, y) => ((x * y) % 2) + ((x * y) % 3), (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2, (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2];
  const pena = (Q) => { let s = 0, n = 0; const lin = (g) => { for (let i = 0; i < N; i++) { let r = 1; for (let j = 1; j < N; j++) { if (g(i, j) === g(i, j - 1)) { r++; if (r === 5) s += 3; else if (r > 5) s++; } else r = 1; } for (let j = 0; j + 10 < N; j++) { const t = Array.from({ length: 11 }, (_, q) => (g(i, j + q) ? 1 : 0)).join(''); if (t === '10111010000' || t === '00001011101') s += 40; } } }; lin((i, j) => Q[i][j]); lin((i, j) => Q[j][i]); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { if (Q[y][x]) n++; if (x && y && Q[y][x] === Q[y - 1][x] && Q[y][x] === Q[y][x - 1] && Q[y][x] === Q[y - 1][x - 1]) s += 3; } return s + Math.floor(Math.abs((n / N / N) * 100 - 50) / 5) * 10; };
  let mejor = null, nota = 1e9; T.forEach((t, m) => { const Q = M.map((f, y) => f.map((c, x) => (libre[y][x] && !t(x, y) ? !c : c))); ponF(Q, m); const q = pena(Q); if (q < nota) { nota = q; mejor = Q; } }); return mejor;
}
// El mismo código como dibujo, con su margen blanco
export function dibujaQR(texto) { const Q = qr(texto), N = Q.length + 8, n = 'http://www.w3.org/2000/svg', s = document.createElementNS(n, 'svg'), p = document.createElementNS(n, 'path'); s.setAttribute('viewBox', `0 0 ${N} ${N}`); s.setAttribute('shape-rendering', 'crispEdges'); s.setAttribute('role', 'img'); p.setAttribute('d', Q.flatMap((f, y) => f.map((c, x) => (c ? `M${x + 4} ${y + 4}h1v1h-1z` : ''))).join('')); p.setAttribute('fill', '#14201f'); s.append(p); return s; }
