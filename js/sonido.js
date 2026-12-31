// Sonidos sintetizados: no hay archivos de audio. Solo arranca después de un clic
export class Sonido {
  constructor(activo) { this.activo = activo; this.c = null; }
  arranca() { if (!this.activo) return; if (this.c) { if (this.c.state !== 'running') this.c.resume().catch(() => {}); return; } const A = window.AudioContext || window.webkitAudioContext; if (!A) return; try { this.c = new A(); } catch { return; } const c = this.c; this.sal = c.createGain(); this.sal.gain.value = 0.5; const k = c.createDynamicsCompressor(); this.sal.connect(k).connect(c.destination); const n = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; this.ruido = n; this.mar(); }
  pon(v) { this.activo = v; if (v) { this.arranca(); this.c?.resume(); } else this.c?.suspend(); }
  calla(v) { if (this.c && this.activo) v ? this.c.suspend() : this.c.resume(); }
  mar() { const c = this.c, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), o = c.createOscillator(), p = c.createGain(); s.buffer = this.ruido; s.loop = true; f.type = 'lowpass'; f.frequency.value = 420; g.gain.value = 0.035; o.frequency.value = 0.09; p.gain.value = 0.018; o.connect(p).connect(g.gain); s.connect(f).connect(g).connect(this.sal); s.start(); o.start(); }
  tono(f, t = 0, dur = 0.2, v = 0.2, tipo = 'triangle', f2 = f) { const c = this.c, o = c.createOscillator(), g = c.createGain(), a = c.currentTime + t; o.type = tipo; o.frequency.setValueAtTime(f, a); if (f2 !== f) o.frequency.exponentialRampToValueAtTime(f2, a + dur); g.gain.setValueAtTime(0.0001, a); g.gain.exponentialRampToValueAtTime(v, a + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, a + dur); o.connect(g).connect(this.sal); o.start(a); o.stop(a + dur + 0.05); }
  golpe(t = 0, f = 900, dur = 0.09, v = 0.5, q = 2) { const c = this.c, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(), a = c.currentTime + t; s.buffer = this.ruido; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; g.gain.setValueAtTime(v, a); g.gain.exponentialRampToValueAtTime(0.0001, a + dur); s.connect(b).connect(g).connect(this.sal); s.start(a, Math.random()); s.stop(a + dur + 0.05); }
  // El balido: una sierra con vibrato que pasa por dos resonancias, como una vocal
  oveja(t = 0, k = 1) { const c = this.c, o = c.createOscillator(), l = c.createOscillator(), lg = c.createGain(), g = c.createGain(), a = c.currentTime + t, d = 0.62; o.type = 'sawtooth'; o.frequency.setValueAtTime(330 * k, a); o.frequency.linearRampToValueAtTime(290 * k, a + d); l.frequency.value = 8.5; lg.gain.value = 26; l.connect(lg).connect(o.frequency); g.gain.setValueAtTime(0.0001, a); g.gain.exponentialRampToValueAtTime(0.16, a + 0.05); g.gain.setValueAtTime(0.16, a + d * 0.6); g.gain.exponentialRampToValueAtTime(0.0001, a + d); [760, 1750].forEach((f, i) => { const b = c.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = 5; const w = c.createGain(); w.gain.value = i ? 0.6 : 1; o.connect(b).connect(w).connect(g); }); g.connect(this.sal); o.start(a); l.start(a); o.stop(a + d + 0.05); l.stop(a + d + 0.05); }
  // El aullido: sube, se queda y cae, con un poco de temblor
  aullido(t = 0) { const c = this.c, o = c.createOscillator(), l = c.createOscillator(), lg = c.createGain(), g = c.createGain(), b = c.createBiquadFilter(), a = c.currentTime + t; o.type = 'triangle'; [[0, 245], [0.35, 430], [0.95, 455], [1.55, 300]].forEach(([d, f], i) => (i ? o.frequency.exponentialRampToValueAtTime(f, a + d) : o.frequency.setValueAtTime(f, a))); l.frequency.value = 5.2; lg.gain.value = 7; l.connect(lg).connect(o.frequency); b.type = 'lowpass'; b.frequency.value = 1100; g.gain.setValueAtTime(0.0001, a); g.gain.exponentialRampToValueAtTime(0.17, a + 0.3); g.gain.setValueAtTime(0.17, a + 0.95); g.gain.exponentialRampToValueAtTime(0.0001, a + 1.6); o.connect(b).connect(g).connect(this.sal); o.start(a); l.start(a); o.stop(a + 1.7); l.stop(a + 1.7); }
  toca(q, x) {
    if (!this.activo || !this.c || this.c.state !== 'running') return; const E = [523, 587, 659, 784, 880];
    switch (q) {
      case 'coge': this.golpe(0, 700, 0.06, 0.22, 1.2); break;
      case 'posa': this.golpe(0, 230, 0.13, 0.42, 1.1); this.golpe(0.03, 620, 0.07, 0.18, 1.4); break;
      case 'viaje': this.golpe(0, 300, 1.6, 0.16, 0.6); this.golpe(1.2, 520, 2.0, 0.20, 0.5); this.tono(196, 0.1, 1.6, 0.06, 'sine', 392); break;
      case 'clic': this.golpe(0, 2200, 0.03, 0.16, 3); break;
      case 'dado': this.golpe(0, 1500 - x * 260, 0.07, 0.55 - x * 0.12, 3); this.golpe(0.045, 1900, 0.05, 0.25, 4); break;
      case 'camino': this.golpe(0, 420, 0.12, 0.6, 1.4); this.golpe(0.10, 520, 0.10, 0.4, 1.4); break;
      case 'poblado': this.golpe(0, 260, 0.18, 0.8, 1); this.tono(196, 0.02, 0.22, 0.20, 'sine', 120); this.golpe(0.16, 900, 0.06, 0.25); break;
      case 'ciudad': this.golpe(0, 200, 0.24, 0.9, 1); this.tono(147, 0.02, 0.3, 0.25, 'sine', 90); [392, 523, 659].forEach((f, i) => this.tono(f, 0.14 + i * 0.09, 0.5, 0.10)); break;
      case 'alista': case 'guardia2': case 'guardia3': this.golpe(0, 260, 0.13, 0.5, 1.1); this.tono(1480, 0.02, 0.22, 0.05, 'triangle', 1420); this.tono(2230, 0.03, 0.14, 0.03, 'sine'); break;
      case 'muralla': [0, 0.13, 0.25].forEach((t, i) => { this.golpe(t, 170 + i * 40, 0.16, 0.7 - i * 0.12, 0.9); this.golpe(t + 0.03, 1100, 0.05, 0.12, 1.5); }); break;
      case 'lobo': this.aullido(); break;
      case 'mastin': [0, 0.19].forEach((t) => { this.tono(300, t, 0.12, 0.17, 'sawtooth', 150); this.golpe(t, 620, 0.09, 0.35, 1.1); }); break;   // dos ladridos cortos
      case 'carro': this.golpe(0, 240, 0.30, 0.22, 0.8); [0.03, 0.12, 0.20, 0.29].forEach((t, i) => this.golpe(t, 1300 - i * 90, 0.03, 0.14, 4)); break;   // traqueteo de ruedas
      case 'puente': [0, 0.10, 0.20, 0.30].forEach((t, i) => this.golpe(t, 380 + i * 55, 0.10, 0.5 - i * 0.05, 1.5)); this.golpe(0.40, 190, 0.18, 0.6, 1); break;
      case 'plata': [2350, 3130, 2790].forEach((f, i) => { this.tono(f, i * 0.055, 0.20, 0.055, 'sine'); this.tono(f * 1.51, i * 0.055, 0.10, 0.025, 'sine'); }); break;
      case 'pez': this.golpe(0, 900, 0.16, 0.34, 0.8); this.tono(520, 0.04, 0.11, 0.09, 'sine', 900); this.tono(430, 0.13, 0.10, 0.07, 'sine', 780); break;   // chapoteo
      case 'mula': [0, 0.13, 0.27, 0.40].forEach((t, i) => this.golpe(t, i % 2 ? 760 : 600, 0.05, 0.40, 3)); this.tono(1760, 0.05, 0.35, 0.03, 'sine'); break;   // cascos y un cencerro
      case 'campanita': [0, 0.34].forEach((t) => { this.tono(1175, t, 0.9, 0.09, 'sine'); this.tono(2489, t, 0.5, 0.035, 'sine'); this.tono(3322, t, 0.25, 0.018, 'sine'); }); this.golpe(0.05, 420, 0.5, 0.10, 0.6); break;   // la campana de un barco que atraca
      case 'barco': case 'nave': this.golpe(0, 300, 0.16, 0.5, 1.1); this.golpe(0.07, 760, 0.30, 0.30, 0.7); this.golpe(0.22, 520, 0.34, 0.18, 0.7); break;   // casco que entra en el agua
      case 'boga': [0, 0.30, 0.60].forEach((t, i) => { this.golpe(t, 640 + i * 60, 0.20, 0.24 - i * 0.05, 0.7); this.golpe(t + 0.12, 1500, 0.07, 0.06, 1.5); }); break;   // remos
      case 'atarazana': this.golpe(0, 210, 0.22, 0.8, 1); [0.12, 0.24, 0.36].forEach((t) => this.golpe(t, 980, 0.04, 0.32, 3)); [392, 587].forEach((f, i) => this.tono(f, 0.42 + i * 0.09, 0.42, 0.09)); break;   // martillos
      case 'familia': case 'tripulacion': [0, 0.09, 0.17].forEach((t, i) => this.golpe(t, 340 + i * 70, 0.05, 0.30 - i * 0.05, 1.8)); break;   // pasos en la cubierta
      case 'atun': this.golpe(0, 240, 0.13, 0.5, 0.9); this.golpe(0.05, 900, 0.14, 0.24, 0.8); break;
      case 'ambar': [1568, 2093].forEach((f, i) => this.tono(f, i * 0.07, 0.34, 0.06, 'sine')); this.golpe(0, 420, 0.06, 0.22, 1.6); break;
      case 'canon': this.golpe(0, 90, 0.42, 1, 0.7); this.golpe(0.01, 420, 0.16, 0.5, 0.6); this.golpe(0.20, 160, 0.7, 0.22, 0.5); break;
      case 'niebla': this.golpe(0, 900, 0.9, 0.12, 0.5); this.tono(392, 0.10, 0.9, 0.06, 'sine', 523); this.tono(659, 0.34, 0.7, 0.05, 'sine'); break;   // la bruma se abre
      case 'pagina': this.golpe(0, 2600, 0.20, 0.20, 0.6); this.golpe(0.11, 3600, 0.12, 0.14, 0.8); break;
      case 'campana': [523, 1048, 1390, 1782].forEach((f, i) => { this.tono(f, 0, 1.9 - i * 0.35, 0.13 / (i + 1), 'sine'); this.tono(f, 0.62, 1.7 - i * 0.3, 0.10 / (i + 1), 'sine'); }); break;
      case 'recurso': this.tono(E[x % 5], 0, 0.22, 0.13); this.tono(E[x % 5] * 2, 0.01, 0.12, 0.05, 'sine'); break;
      case 'lana': this.oveja(0, 0.95 + Math.random() * 0.25); break;
      case 'carta': this.golpe(0, 3200, 0.10, 0.22, 0.8); this.tono(659, 0.06, 0.25, 0.08); break;
      case 'ladron': this.tono(196, 0, 0.35, 0.16, 'sawtooth', 98); this.tono(185, 0.16, 0.45, 0.13, 'sawtooth', 82); break;
      case 'trato': this.tono(587, 0, 0.14, 0.12); this.tono(784, 0.10, 0.22, 0.12); break;
      case 'turno': this.tono(523, 0, 0.18, 0.12); this.tono(784, 0.12, 0.34, 0.12); break;
      case 'premio': [523, 659, 784, 1047].forEach((f, i) => this.tono(f, i * 0.09, 0.4, 0.12)); break;
      case 'victoria': [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => this.tono(f, i * 0.14, 0.55, 0.15)); this.oveja(1.2, 0.9); this.oveja(1.7, 1.15); break;
      case 'derrota': [392, 349, 311, 262].forEach((f, i) => this.tono(f, i * 0.2, 0.5, 0.12)); this.oveja(1, 0.8); break;
      case 'hacha': this.golpe(0, 1100, 0.07, 0.30, 3); this.golpe(0.01, 300, 0.09, 0.30, 1.4); break;
      case 'cae': this.golpe(0, 170, 0.32, 0.50, 0.8); this.golpe(0.03, 700, 0.16, 0.15, 0.8); break;
      case 'siega': this.golpe(0, 4200, 0.09, 0.06, 0.8); break;
      case 'pico': this.golpe(0, 1700, 0.06, 0.24, 5); this.tono(1320, 0, 0.12, 0.04); break;
      case 'martillo': this.golpe(0, 820, 0.06, 0.32, 3); break;
      case 'paso': this.golpe(0, 240, 0.09, 0.26, 1.1); break;
      case 'risa': [0, 0.15, 0.30, 0.47].forEach((t, i) => this.tono(250 - i * 22, t, 0.12, 0.11, 'sawtooth', 185 - i * 16)); break;   // la del ladrón
      case 'oveja': this.oveja(0, 0.85 + Math.random() * 0.25); this.oveja(0.3, 1 + Math.random() * 0.3); break;
      case 'cohete': this.golpe(0, 2600, 0.6, 0.05, 1.2); this.tono(420, 0, 0.6, 0.02, 'sine', 1300); break;
      case 'estalla': this.golpe(0, 110, 0.5, 0.6, 0.7); this.golpe(0.05, 1900, 0.7, 0.09, 0.5); break;
      case 'no': this.tono(180, 0, 0.12, 0.14, 'square', 150); break;
    }
  }
}
