// Capa mínima sobre WebGL2: matrices, programas, texturas y destinos de dibujo. Sin librerías externas.
export const M4 = {
  mul(a, b, o = new Float32Array(16)) { for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; },
  // dx, dy desplazan la imagen (en unidades de -1 a 1) para centrar la isla en la zona libre de la interfaz
  persp(fovy, asp, n, f, dx = 0, dy = 0) { const k = 1 / Math.tan(fovy / 2); return new Float32Array([k / asp, 0, 0, 0, 0, k, 0, 0, -dx, -dy, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]); },
  orto(w, h, n, f) { return new Float32Array([1 / w, 0, 0, 0, 0, 1 / h, 0, 0, 0, 0, 2 / (n - f), 0, 0, 0, (f + n) / (n - f), 1]); },
  mira(e, t, u = [0, 0, 1]) {
    const z = nor([e[0] - t[0], e[1] - t[1], e[2] - t[2]]), x = nor(cruz(u, z)), y = cruz(z, x);
    return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -esc(x, e), -esc(y, e), -esc(z, e), 1]);
  },
  inv(m) {
    const o = new Float32Array(16), b = [];
    for (const [i, j] of [[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]]) b.push(m[i] * m[4 + j] - m[j] * m[4 + i]);
    for (const [i, j] of [[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]]) b.push(m[8 + i] * m[12 + j] - m[8 + j] * m[12 + i]);
    const d = 1 / (b[0] * b[11] - b[1] * b[10] + b[2] * b[9] + b[3] * b[8] - b[4] * b[7] + b[5] * b[6]);
    o[0] = (m[5] * b[11] - m[6] * b[10] + m[7] * b[9]) * d; o[1] = (m[2] * b[10] - m[1] * b[11] - m[3] * b[9]) * d; o[2] = (m[13] * b[5] - m[14] * b[4] + m[15] * b[3]) * d; o[3] = (m[10] * b[4] - m[9] * b[5] - m[11] * b[3]) * d;
    o[4] = (m[6] * b[8] - m[4] * b[11] - m[7] * b[7]) * d; o[5] = (m[0] * b[11] - m[2] * b[8] + m[3] * b[7]) * d; o[6] = (m[14] * b[2] - m[12] * b[5] - m[15] * b[1]) * d; o[7] = (m[8] * b[5] - m[10] * b[2] + m[11] * b[1]) * d;
    o[8] = (m[4] * b[10] - m[5] * b[8] + m[7] * b[6]) * d; o[9] = (m[1] * b[8] - m[0] * b[10] - m[3] * b[6]) * d; o[10] = (m[12] * b[4] - m[13] * b[2] + m[15] * b[0]) * d; o[11] = (m[9] * b[2] - m[8] * b[4] - m[11] * b[0]) * d;
    o[12] = (m[5] * b[7] - m[4] * b[9] - m[6] * b[6]) * d; o[13] = (m[0] * b[9] - m[1] * b[7] + m[2] * b[6]) * d; o[14] = (m[13] * b[1] - m[12] * b[3] - m[14] * b[0]) * d; o[15] = (m[8] * b[3] - m[9] * b[1] + m[10] * b[0]) * d;
    return o;
  },
  por(m, v) { return [0, 1, 2, 3].map((r) => m[r] * v[0] + m[4 + r] * v[1] + m[8 + r] * v[2] + m[12 + r] * (v[3] ?? 1)); },
  // giro (matriz 3x3 por columnas) + posición + escala
  comp(R, p, s = 1) { return new Float32Array([R[0] * s, R[1] * s, R[2] * s, 0, R[3] * s, R[4] * s, R[5] * s, 0, R[6] * s, R[7] * s, R[8] * s, 0, p[0], p[1], p[2], 1]); },
};
export const nor = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
export const cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const esc = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const M3 = {
  id: () => new Float32Array([1, 0, 0, 0, 1, 0, 0, 0, 1]),
  eje(v, a) { const [x, y, z] = nor(v), c = Math.cos(a), s = Math.sin(a), t = 1 - c; return new Float32Array([t * x * x + c, t * x * y + s * z, t * x * z - s * y, t * x * y - s * z, t * y * y + c, t * y * z + s * x, t * x * z + s * y, t * y * z - s * x, t * z * z + c]); },
  mul(a, b) { const o = new Float32Array(9); for (let c = 0; c < 3; c++) for (let r = 0; r < 3; r++) o[c * 3 + r] = a[r] * b[c * 3] + a[3 + r] * b[c * 3 + 1] + a[6 + r] * b[c * 3 + 2]; return o; },
};

export function contexto(canvas) {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, depth: true, stencil: false, powerPreference: 'high-performance', preserveDrawingBuffer: false });
  if (!gl) return null;
  gl.hdr = !!gl.getExtension('EXT_color_buffer_float') || !!gl.getExtension('EXT_color_buffer_half_float');
  gl.par = gl.getExtension('KHR_parallel_shader_compile');
  return gl;
}

// Compila sin bloquear: primero se lanzan todos los programas y luego se recogen
export function programa(gl, v, f, nombre) {
  const p = gl.createProgram(), sh = [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].map(([t, s]) => { const x = gl.createShader(t); gl.shaderSource(x, '#version 300 es\n' + s); gl.compileShader(x); gl.attachShader(p, x); return x; });
  gl.linkProgram(p);
  return { p, sh, nombre, u: {}, listo: false };
}
export const compilado = (gl, P) => P.listo || !gl.par || gl.getProgramParameter(P.p, gl.par.COMPLETION_STATUS_KHR);
export function remata(gl, P, muestreos) {
  if (P.listo) return P;
  if (!gl.getProgramParameter(P.p, gl.LINK_STATUS)) {
    const e = P.sh.map((s) => gl.getShaderInfoLog(s)).filter(Boolean).join('\n') || gl.getProgramInfoLog(P.p);
    throw new Error(`Sombreador ${P.nombre}: ${e}`);
  }
  P.sh.forEach((s) => gl.deleteShader(s));
  const n = gl.getProgramParameter(P.p, gl.ACTIVE_UNIFORMS);
  gl.useProgram(P.p);
  for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(P.p, i), k = a.name.replace('[0]', ''), l = gl.getUniformLocation(P.p, a.name); if (l === null) continue; P.u[k] = l; if (k in muestreos) gl.uniform1i(l, muestreos[k]); }
  const b = gl.getUniformBlockIndex(P.p, 'Marco'); if (b !== gl.INVALID_INDEX) gl.uniformBlockBinding(P.p, b, 0);
  P.listo = true;
  return P;
}

export function textura(gl, { w, h, i, f, t, datos = null, filtro, borde, mip = false }) {
  const x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x); gl.texImage2D(gl.TEXTURE_2D, 0, i, w, h, 0, f, t, datos);
  const F = filtro ?? gl.LINEAR, B = borde ?? gl.CLAMP_TO_EDGE;
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : F); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, F); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, B); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, B);
  if (mip) gl.generateMipmap(gl.TEXTURE_2D);
  return x;
}
export function imagen(gl, img, mip = true) {
  const x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  if (mip) gl.generateMipmap(gl.TEXTURE_2D);
  return x;
}

// Destino de dibujo: color HDR y, si se pide, profundidad legible y suavizado multimuestra
export function destino(gl, w, h, { prof = false, ms = 0, filtro } = {}) {
  const I = gl.hdr ? gl.RGBA16F : gl.RGBA8, tt = gl.hdr ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE, d = { w, h, ms, fb: gl.createFramebuffer(), usa: [] };
  d.tex = textura(gl, { w, h, i: I, f: gl.RGBA, t: tt, filtro }); d.usa.push(['Texture', d.tex]);
  gl.bindFramebuffer(gl.FRAMEBUFFER, d.fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, d.tex, 0);
  if (prof) { d.prof = textura(gl, { w, h, i: gl.DEPTH_COMPONENT24, f: gl.DEPTH_COMPONENT, t: gl.UNSIGNED_INT, filtro: gl.NEAREST }); d.usa.push(['Texture', d.prof]); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, d.prof, 0); }
  if (ms) {   // cada formato admite sus propias muestras; si no hay ninguna que sirva, se dibuja sin suavizado
    const caben = (i) => [...(gl.getInternalformatParameter(gl.RENDERBUFFER, i, gl.SAMPLES) || [])].filter((x) => x <= ms), A = caben(I), B = prof ? caben(gl.DEPTH_COMPONENT24) : A; ms = Math.max(0, ...A.filter((x) => B.includes(x)));
  }
  if (ms > 1) {
    d.fm = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, d.fm);
    const rb = (i, a) => { const r = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, r); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, ms, i, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, a, gl.RENDERBUFFER, r); d.usa.push(['Renderbuffer', r]); };
    rb(I, gl.COLOR_ATTACHMENT0); if (prof) rb(gl.DEPTH_COMPONENT24, gl.DEPTH_ATTACHMENT);
    if (!gl.isContextLost() && gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) { gl.deleteFramebuffer(d.fm); d.fm = null; }
  }
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  return d;
}
export function resuelve(gl, d) {
  if (!d.fm) return; gl.bindFramebuffer(gl.READ_FRAMEBUFFER, d.fm); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, d.fb);
  gl.blitFramebuffer(0, 0, d.w, d.h, 0, 0, d.w, d.h, gl.COLOR_BUFFER_BIT, gl.NEAREST); if (d.prof) gl.blitFramebuffer(0, 0, d.w, d.h, 0, 0, d.w, d.h, gl.DEPTH_BUFFER_BIT, gl.NEAREST);
}
export function suelta(gl, d) { if (!d) return; d.usa.forEach(([t, x]) => gl['delete' + t](x)); gl.deleteFramebuffer(d.fb); if (d.fm) gl.deleteFramebuffer(d.fm); }

// Textura 3D de ruido que se repite sin costuras: valor en R y gradiente en GBA (de ahí salen color, relieve y rugosidad)
export function ruido3D(n = 64) {
  const N = n * n * n, v = new Float32Array(N); let am = 1, tot = 0, sem = 12345;
  const rnd = () => ((sem = Math.imul(sem ^ (sem >>> 15), 2246822519) + 0x6d2b79f5 | 0) >>> 0) / 4294967296;
  for (let f = 4; f <= 32; f *= 2) {
    const R = new Float32Array(f * f * f).map(rnd), idx = [], w = []; tot += am;
    for (let i = 0; i < n; i++) { const x = (i + 0.5) / n * f - 0.5, a = Math.floor(x), t = x - a; idx.push([(a + f) % f, (a + 1 + f) % f]); w.push(t * t * t * (t * (t * 6 - 15) + 10)); }
    for (let z = 0, k = 0; z < n; z++) for (let y = 0; y < n; y++) {
      const [z0, z1] = idx[z], [y0, y1] = idx[y], wz = w[z], wy = w[y], a = (z0 * f + y0) * f, b = (z0 * f + y1) * f, c = (z1 * f + y0) * f, d = (z1 * f + y1) * f;
      for (let x = 0; x < n; x++, k++) {
        const x0 = idx[x][0], x1 = idx[x][1], wx = w[x], p = R[a + x0] + (R[a + x1] - R[a + x0]) * wx, q = R[b + x0] + (R[b + x1] - R[b + x0]) * wx, r = R[c + x0] + (R[c + x1] - R[c + x0]) * wx, s = R[d + x0] + (R[d + x1] - R[d + x0]) * wx, m = p + (q - p) * wy;
        v[k] += am * (m + (r + (s - r) * wy - m) * wz);
      }
    }
    am *= 0.55;
  }
  const o = new Uint8Array(N * 4), g = n / 4 / 6; for (let i = 0; i < N; i++) v[i] /= tot;
  const c8 = (x) => Math.max(0, Math.min(255, Math.round(x * 255)));
  for (let z = 0, k = 0; z < n; z++) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++, k++) {
    const at = (X, Y, Z) => v[(((Z + n) % n) * n + ((Y + n) % n)) * n + ((X + n) % n)];
    o[k * 4] = c8((v[k] - 0.5) * 1.55 + 0.5); o[k * 4 + 1] = c8((at(x + 1, y, z) - at(x - 1, y, z)) * g + 0.5); o[k * 4 + 2] = c8((at(x, y + 1, z) - at(x, y - 1, z)) * g + 0.5); o[k * 4 + 3] = c8((at(x, y, z + 1) - at(x, y, z - 1)) * g + 0.5);
  }
  return o;
}
export function textura3D(gl, n, datos) {
  const x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_3D, x); gl.texImage3D(gl.TEXTURE_3D, 0, gl.RGBA8, n, n, n, 0, gl.RGBA, gl.UNSIGNED_BYTE, datos);
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  for (const e of ['S', 'T', 'R']) gl.texParameteri(gl.TEXTURE_3D, gl['TEXTURE_WRAP_' + e], gl.REPEAT);
  gl.generateMipmap(gl.TEXTURE_3D); return x;
}
