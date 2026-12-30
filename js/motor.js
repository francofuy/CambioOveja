// Motor de reglas. No sabe nada de pantallas: recibe acciones, las valida, cambia el estado (J, que es JSON puro
// y se puede guardar) y devuelve los sucesos ocurridos. Las ampliaciones son módulos que se enganchan aquí.
import { REC, GEN, DA, da, COSTE, LIMITE, PUNTO, META, pips, suma, cabe, azar, dado, mezcla } from './base.js';
import { HEX, CRUCE, BORDE, COSTA, vecinosHex, trazaMapa, otro } from './mapas.js';
import { mar } from './mar.js';
import { rumbo } from './rumbo.js';
import { murallas } from './murallas.js';
import { pesca, rios, caravanas } from './caminos.js';
import { asalto } from './asalto.js';
import { carretas } from './carretas.js';
import { amistoso, muelles, sucesos, dos } from './variantes.js';
export { REC, GEN, DA, COSTE, LIMITE, PUNTO, META, pips, suma, cabe, HEX, CRUCE, BORDE, COSTA, vecinosHex, trazaMapa };

// Módulos disponibles, en el orden en que actúan
export const MODULOS = { mar, rumbo, murallas, pesca, rios, caravanas, asalto, carretas, amistoso, muelles, sucesos, dos };
const SECO = new Set(['mar', 'niebla', 'islote', 'telar', 'atunes', 'consulado']), MOJADO = new Set(['mar', 'atunes', 'consulado']);   // donde no se construye y, de eso, lo que es agua

// ---------- Tablero del juego básico ----------
function tablero(J, modo) {
  const T = [...Array(4).fill('bosque'), ...Array(4).fill('pasto'), ...Array(4).fill('trigal'), ...Array(3).fill('cerro'), ...Array(3).fill('monte'), 'desierto'];
  const N = [2, 3, 3, 4, 4, 5, 5, 6, 6, 8, 8, 9, 9, 10, 10, 11, 11, 12];
  const uno = () => {
    for (;;) {
      const t = mezcla(J, [...T]), n = mezcla(J, [...N]); let k = 0;
      const hex = t.map((x) => ({ t: x, n: x === 'desierto' ? 0 : n[k++] }));
      const rojo = (i) => hex[i].n === 6 || hex[i].n === 8;
      if (hex.every((h, i) => vecinosHex[i].every((o) => !(rojo(i) && rojo(o)) && !(h.n && h.n === hex[o].n)))) return hex;
    }
  };
  if (modo !== 'equilibrado') return uno();
  // De 160 repartos válidos se queda con el que mejor reparte probabilidad y terrenos
  let mejor = null, nota = 1e9;
  for (let i = 0; i < 160; i++) {
    const hex = uno(), porRec = [0, 0, 0, 0, 0], cuantos = [4, 4, 4, 3, 3];
    hex.forEach((h) => { if (h.n) porRec[DA[h.t]] += pips(h.n); });
    let n = 0;
    porRec.forEach((p, r) => { n += (p / cuantos[r] - 58 / 18) ** 2 * 4; });
    hex.forEach((h, a) => vecinosHex[a].forEach((b) => { if (h.t === hex[b].t) n += 0.7; }));
    CRUCE.forEach((c) => { const s = c.h.reduce((x, k) => x + pips(hex[k].n), 0); if (s > 11) n += (s - 11) * 0.8; });
    if (n < nota) { nota = n; mejor = hex; }
  }
  return mejor;
}

export class Partida {
  constructor(o) {
    if (o.J) { this.J = o.J; trazaMapa(this.J.celdas); this.engancha(); return; }
    const J = (this.J = { v: 1, s: (o.semilla ?? Math.floor(Math.random() * 2 ** 31)) | 0 });
    J.semilla = J.s; const con = Object.keys(MODULOS).filter((k) => o.con?.includes(k)); if (con.length) { J.v = 2; J.con = con; J.esc = { ...o.esc }; } this.engancha();
    const n = o.jugadores.length;
    if (!this.pregunta('tablero', J, o, n)) {
      trazaMapa(); J.hex = tablero(J, o.tablero || 'equilibrado');
      const tipos = mezcla(J, [-1, -1, -1, -1, 0, 1, 2, 3, 4]);           // -1: puerto 3:1; 0..4: 2:1 de ese recurso
      let p = 1; J.puertos = tipos.map((t, i) => { const e = COSTA[p % 30]; p += [3, 3, 4][i % 3]; return { e, t }; });
      J.ladron = J.hex.findIndex((h) => h.t === 'desierto');
    }
    this.avisa('losas', J, o, n);
    J.jug = o.jugadores.map((j) => ({ ...j, m: [0, 0, 0, 0, 0], cartas: [], guardias: 0, caminos: [], poblados: [], ciudades: [], largo: 0 }));
    J.banco = [19, 19, 19, 19, 19];
    J.mazo = mezcla(J, [...Array(14).fill('guardia'), 'cuadrilla', 'cuadrilla', 'hallazgo', 'hallazgo', 'acaparador', 'acaparador', ...PUNTO]);
    J.fase = 'inicio'; J.paso = 0; J.turno = o.primero ?? Math.floor(azar(J) * J.jug.length); J.primero = J.turno;
    J.ronda = 0; J.dados = null; J.jugada = false; J.gratis = 0; J.vuelve = 'jugar'; J.descartes = {};
    J.ruta = -1; J.guardia = -1; J.gana = -1; J.ultimo = -1; J.tiradas = Array(13).fill(0);
    if (con.length) { J.meta = META; J.espera = []; J.cola = []; J.inicios = ['poblado', 'poblado']; this.avisa('prepara', o, n); }
  }

  // ---------- Módulos ----------
  engancha() { this.mods = (this.J.con || []).map((k) => MODULOS[k]).filter(Boolean); }
  con(k) { return !!this.J.con?.includes(k); }
  avisa(h, ...a) { for (const m of this.mods) if (m[h]) m[h](this, ...a); }                                              // todos se enteran
  pregunta(h, ...a) { for (const m of this.mods) if (m[h]) { const r = m[h](this, ...a); if (r !== undefined) return r; } }   // contesta el primero que sepa
  cuenta(h, ...a) { let s = 0; for (const m of this.mods) if (m[h]) s += m[h](this, ...a) || 0; return s; }               // se suma lo que diga cada uno
  get meta() { return this.J.meta ?? META; }
  // Quién tiene que contestar ahora: normalmente quien tiene el turno; a veces, los demás
  quien() { const J = this.J; if (J.fase === 'fin') return []; if (J.espera?.length) return [J.espera[0].j]; if (J.fase === 'descartar') return Object.keys(J.descartes).map(Number); return [J.turno]; }
  pide(j, que, d = {}) { this.J.espera.push({ j, que, ...d }); }
  get n() { return this.J.nj ?? this.J.jug.length; }                                                     // personas de verdad: los neutrales van detrás y no juegan turnos
  enOrden() { const n = this.n; return Array.from({ length: n }, (_, i) => (this.J.turno + i) % n); }
  refugio() { return this.J.hex.findIndex((h) => h.t === 'desierto' || h.t === 'marisma'); }              // donde descansa el ladrón, o -1 si no hay sitio en el mapa

  // ---------- Consultas ----------
  duenoCruce(v) { return this.J.jug.findIndex((p) => p.poblados.includes(v) || p.ciudades.includes(v)); }
  duenoBorde(e) { return this.J.jug.findIndex((p) => p.caminos.includes(e) || p.barcos?.includes(e) || p.puentes?.includes(e)); }
  firme(h) { return !SECO.has(this.J.hex[h].t); }                                                        // tierra en la que se construye
  agua(e) { const b = BORDE[e]; return b.h.length < 2 || b.h.some((h) => MOJADO.has(this.J.hex[h].t)); }   // borde por el que cabe un barco
  tierra(e) { return BORDE[e].h.some((h) => this.firme(h)); }
  corta(j, v) { const d = this.duenoCruce(v); return (d >= 0 && d !== j) || !!this.pregunta('corta', j, v); }   // edificio o pieza ajena que cierra el paso
  libre(v) { return this.duenoCruce(v) < 0 && CRUCE[v].v.every((o) => this.duenoCruce(o) < 0); }
  sitiosPoblado(j, inicio = false) {
    const p = this.J.jug[j]; if (p.poblados.length >= LIMITE.poblado) return []; const M = this.mods.length;
    return CRUCE.map((_, v) => v).filter((v) => this.libre(v) && (inicio || CRUCE[v].e.some((e) => p.caminos.includes(e) || p.barcos?.includes(e) || p.puentes?.includes(e))) && (!M || (CRUCE[v].h.some((h) => this.firme(h)) && !this.pregunta('vedaPoblado', j, v, inicio))));
  }
  // ¿Puede j seguir construyendo desde este cruce? Barcos y caminos solo se unen a través de un edificio propio
  enlaza(j, v, barco = false) { const d = this.duenoCruce(v); if (d >= 0) return d === j; const p = this.J.jug[j]; if (this.mods.length && this.corta(j, v)) return false; return CRUCE[v].e.some((e) => (barco ? p.barcos?.includes(e) : p.caminos.includes(e) || p.puentes?.includes(e))); }
  sitiosCamino(j) {
    const J = this.J, p = J.jug[j]; if (p.caminos.length >= LIMITE.camino) return []; const M = this.mods.length, vale = (e) => this.duenoBorde(e) < 0 && (!M || (this.tierra(e) && !this.pregunta('vedaCamino', j, e)));
    if (J.fase === 'inicio') return CRUCE[J.ultimo].e.filter(vale);
    return BORDE.map((_, e) => e).filter((e) => vale(e) && (this.enlaza(j, BORDE[e].a) || this.enlaza(j, BORDE[e].b)));
  }
  sitiosBarco(j, sin = -1) { return this.con('mar') ? mar.sitios(this, j, sin) : []; }
  barcosSueltos(j) { return this.con('mar') ? mar.sueltos(this, j) : []; }
  asaltables(j) { return this.con('mar') ? mar.asaltables(this, j) : []; }
  sitiosCiudad(j) { const p = this.J.jug[j]; return p.ciudades.length - (p.darsenas ? Object.keys(p.darsenas).length : 0) >= LIMITE.ciudad ? [] : p.poblados.filter((v) => !this.mods.length || !this.pregunta('vedaCiudad', j, v)); }
  tasa(j, r) {
    const p = this.J.jug[j]; let t = 4; if (this.mods.length) { const x = this.pregunta('tasa', j, r); if (x === 2) return 2; if (x) t = x; }
    for (const u of this.J.puertos) {
      const b = BORDE[u.e], mio = [b.a, b.b].some((v) => (p.poblados.includes(v) || p.ciudades.includes(v)) && !(this.mods.length && this.pregunta('tomado', v)));
      if (mio && u.t === r) return 2; if (mio && u.t === -1) t = Math.min(t, 3);
    }
    return t;
  }
  // Los puertos de alguien que dan ese cambio. Vacío si lo da el banco o una carta
  puertosDe(j, r, t) { const p = this.J.jug[j]; return t > 3 ? [] : this.J.puertos.filter((u) => u.t === (t === 2 ? r : -1) && [BORDE[u.e].a, BORDE[u.e].b].some((v) => (p.poblados.includes(v) || p.ciudades.includes(v)) && !(this.mods.length && this.pregunta('tomado', v)))).map((u) => u.e); }
  puntosVisibles(j) { const J = this.J, p = J.jug[j]; return p.poblados.length + 2 * p.ciudades.length + (J.ruta === j ? 2 : 0) + (J.guardia === j ? 2 : 0) + (this.mods.length ? this.cuenta('puntos', j) : 0); }
  puntos(j) { return this.puntosVisibles(j) + this.J.jug[j].cartas.filter((c) => PUNTO.includes(c.t)).length; }
  puedeCarta(j, t) { const J = this.J; return !PUNTO.includes(t) && J.turno === j && !J.jugada && (t === 'arre' ? J.fase === 'salida' : J.fase === 'tirar' || J.fase === 'jugar') && !J.espera?.length && J.jug[j].cartas.some((c) => c.t === t && c.r < J.ronda) && !(this.mods.length && this.pregunta('vedaCarta', j, t)); }
  coste(que) { return COSTE[que]; }
  precio(j, que, c = COSTE[que]) { return (this.mods.length && this.pregunta('precio', j, que, c)) || c; }   // lo que le cuesta a j ahora mismo
  puedePagar(j, que) { return cabe(this.J.jug[j].m, this.precio(j, que)); }
  limiteMano(j) { return 7 + (this.mods.length ? this.cuenta('mano', j) : 0); }
  victimas(j, h) { return [...new Set(HEX[h].v.map((v) => this.duenoCruce(v)))].filter((d) => d >= 0 && d !== j && suma(this.J.jug[d].m) > 0 && !(this.mods.length && this.pregunta('intocable', d))); }
  robables(j) { const J = this.J, x = this.mods.length ? this.pregunta('robables', j) : null; if (x) return x; return J.enMar ? this.victimasMar(j, J.corsario) : this.victimas(j, J.ladron); }   // a quién se puede robar ahora
  victimasMar(j, h) { return this.pregunta('victimasMar', j, h) || []; }

  // Longitud de la ruta continua más larga; un edificio ajeno la corta y barcos y caminos solo se suman si los une un edificio propio
  largo(j) {
    const p = this.J.jug[j], B = p.barcos?.length ? new Set(p.barcos) : null, mios = new Set([...p.caminos, ...(p.barcos || []), ...(p.puentes || [])]), usados = new Set(); let max = 0;
    const propio = (v) => p.poblados.includes(v) || p.ciudades.includes(v), pesa = this.mods.length ? (e) => 1 + this.cuenta('pesaBorde', j, e) : () => 1;
    const sigue = (v, n, e0) => {
      if (n > max) max = n; if (n && this.corta(j, v)) return;
      for (const e of CRUCE[v].e) if (mios.has(e) && !usados.has(e) && (!B || e0 < 0 || B.has(e) === B.has(e0) || propio(v))) { usados.add(e); sigue(otro(e, v), n + pesa(e), e); usados.delete(e); }
    };
    const salidas = new Set(); mios.forEach((e) => { salidas.add(BORDE[e].a); salidas.add(BORDE[e].b); });
    salidas.forEach((v) => sigue(v, 0, -1));
    return max;
  }

  // ---------- Cambios ----------
  hacer(a) {
    trazaMapa(this.J.celdas);
    const J = this.J, S = [], j = a.j ?? J.turno, p = J.jug[j], no = (x) => { throw new Error('Jugada no válida: ' + x); };
    if (J.fase === 'fin') no('la partida ha terminado');
    if (J.espera?.length) { const q = J.espera[0]; if (a.t !== 'elige' || j !== q.j) no('antes hay que elegir: ' + q.que); this.elige(q, a, S, no); this.sigue(S); this.mira(S); return S; }
    if (a.t !== 'descartar' && j !== J.turno) no('no es su turno');
    const paga = (c) => c.forEach((n, i) => { p.m[i] -= n; J.banco[i] += n; }), cobra = (que) => { paga(this.precio(j, que)); if (this.mods.length) this.avisa('trasPago', j, que); };
    const usaCarta = (t) => { if (!this.puedeCarta(j, t)) no('carta ' + t); p.cartas.splice(p.cartas.findIndex((c) => c.t === t && c.r < J.ronda), 1); J.jugada = true; S.push({ t: 'carta', j, c: t }); };

    switch (a.t) {
      case 'poblado': {
        const ini = J.fase === 'inicio';
        if (ini ? J.ultimo >= 0 : J.fase !== 'jugar') no('fase'); if (!ini && !this.puedePagar(j, 'poblado')) no('faltan recursos');
        if (!this.sitiosPoblado(j, ini).includes(a.v)) no('sitio');
        if (!ini) cobra('poblado'); const gran = ini && J.inicios?.[Math.floor(J.paso / this.n)] === 'ciudad';
        (gran ? p.ciudades : p.poblados).push(a.v); S.push({ t: gran ? 'ciudad' : 'poblado', j, v: a.v, ini });
        if (ini) {
          J.ultimo = a.v;
          if (J.paso >= this.n * ((J.inicios?.length || 2) - 1)) for (const h of CRUCE[a.v].h) { const r = da(J.hex[h].t); if (r >= 0) { p.m[r]++; J.banco[r]--; S.push({ t: 'produce', j, r, n: 1, h, v: a.v }); } }
        } else this.repasaRuta(S);
        if (this.mods.length) { this.avisa('trasPoblado', j, a.v, S, ini); if (ini && this.pregunta('sinTrazo')) this.siguienteInicio(S); }
        break;
      }
      case 'camino': {
        const ini = J.fase === 'inicio', gratis = J.fase === 'caminos';
        if (ini ? J.ultimo < 0 : !gratis && J.fase !== 'jugar') no('fase'); if (!ini && !gratis && !this.puedePagar(j, 'camino')) no('faltan recursos');
        if (!this.sitiosCamino(j).includes(a.e)) no('sitio');
        if (!ini && !gratis) cobra('camino');
        p.caminos.push(a.e); S.push({ t: 'camino', j, e: a.e }); this.trazado(j, a.e, S, ini, gratis);
        break;
      }
      case 'ciudad':
        if (J.fase !== 'jugar') no('fase'); if (!this.puedePagar(j, 'ciudad')) no('faltan recursos'); if (!this.sitiosCiudad(j).includes(a.v)) no('sitio');
        cobra('ciudad'); this.agranda(j, a.v, S);
        break;
      case 'comprar': {
        if (J.fase !== 'jugar') no('fase'); if (!this.puedePagar(j, 'carta')) no('faltan recursos'); if (!J.mazo.length) no('mazo vacío');
        cobra('carta'); const c = J.mazo.pop(); p.cartas.push({ t: c, r: J.ronda }); S.push({ t: 'compra', j, c }); if (this.mods.length) this.avisa('trasCompra', j, c, S);
        break;
      }
      case 'tirar': {
        if (J.fase !== 'tirar') no('fase');
        let d, n; do { d = this.pregunta('dados', j, a) || [dado(J), dado(J)]; n = this.pregunta('numero', d) ?? d[0] + d[1]; } while (this.mods.length && ((J.segunda && !J.alma && n === J.segunda) || this.pregunta('repite', n)));   // algunos resultados se vuelven a tirar
        J.dados = d; J.tiradas[n]++; S.push({ t: 'dados', j, d });
        if (!this.mods.length) { if (n !== 7) { this.produce(n, S); J.fase = 'jugar'; } else this.siete(S); break; }
        J.fase = 'jugar'; J.cola.push({ q: 'suceso', n }, { q: n === 7 ? 'siete' : 'produce', n }, { q: 'reparto', n }); this.avisa('trasDados', n);   // cada paso puede quedarse esperando una decisión
        break;
      }
      case 'descartar':
        if (J.fase !== 'descartar' || !J.descartes[j]) no('fase'); if (suma(a.m) !== J.descartes[j] || a.m.length > p.m.length || !cabe(p.m, a.m) || a.m.some((x) => x < 0)) no('descarte');
        paga(a.m); delete J.descartes[j]; S.push({ t: 'descarte', j, m: a.m });
        if (!Object.keys(J.descartes).length) this.trasDescarte(S);
        break;
      case 'ladron': {
        if (J.fase !== 'ladron') no('fase'); if (a.h === J.ladron || !this.sitioLadron(a.h)) no('el ladrón debe cambiar de sitio');
        J.ladron = a.h; J.enMar = false; S.push({ t: 'ladron', j, h: a.h }); this.aRobar(j, S);
        break;
      }
      case 'robar': if (J.fase !== 'robar' || !this.robables(j).includes(a.de)) no('robo'); this.roba(j, a.de, S); break;
      case 'guardia': {
        const f = J.fase; usaCarta('guardia'); if (!J.sinGuardia) p.guardias++; J.vuelve = f; if (!this.mods.length || !this.pregunta('usaGuardia', j, S)) this.sueltaLadron(S);
        if (p.guardias >= 3 && J.guardia !== j && (J.guardia < 0 || p.guardias > J.jug[J.guardia].guardias)) { S.push({ t: 'granGuardia', j, de: J.guardia }); J.guardia = j; }
        break;
      }
      case 'cuadrilla': {
        const f = J.fase, mas = this.mods.length ? this.cuenta('trazosLibres', j) : 0; if (!this.sitiosCamino(j).length && !mas) no('sin sitio para caminos');
        usaCarta('cuadrilla'); J.vuelve = f; J.fase = 'caminos'; J.gratis = Math.min(2, LIMITE.camino - p.caminos.length + mas);
        break;
      }
      case 'hallazgo': {
        if (![a.a, a.b].every((r) => r >= 0 && r < 5)) no('recurso'); const pide = [0, 0, 0, 0, 0]; pide[a.a]++; pide[a.b]++; if (!cabe(J.banco, pide)) no('el banco no tiene');
        usaCarta('hallazgo'); pide.forEach((n, r) => { if (n) this.recibe(j, r, n, S); });
        break;
      }
      case 'acaparador': {
        if (!(a.r >= 0 && a.r < 5)) no('recurso'); usaCarta('acaparador');
        J.jug.forEach((q, i) => { const n = q.m[a.r]; if (i !== j && n) { q.m[a.r] = 0; p.m[a.r] += n; S.push({ t: 'entrega', de: i, j, r: a.r, n }); } });
        break;
      }
      case 'banco': {
        const n = a.n || 1, t = this.tasa(j, a.doy);
        if (J.fase !== 'jugar' || a.doy === a.pido || !(p.m[a.doy] >= t * n) || !(J.banco[a.pido] >= n) || n < 1) no('cambio con el banco');
        p.m[a.doy] -= t * n; J.banco[a.doy] += t * n; p.m[a.pido] += n; J.banco[a.pido] -= n; S.push({ t: 'banco', j, doy: a.doy, pido: a.pido, tasa: t, n });
        break;
      }
      case 'trato': {
        const q = J.jug[a.con];
        if (J.fase !== 'jugar' || a.con === j || !q || !this.tratoValido(j, a.con, a.doy, a.pido)) no('trato');
        for (let r = 0; r < p.m.length; r++) { const d = a.doy[r] || 0, x = a.pido[r] || 0; p.m[r] += x - d; q.m[r] += d - x; }
        if (p.plata !== undefined) { const N = p.m.length, d = (a.doy[N] || 0) - (a.pido[N] || 0); p.plata -= d; q.plata += d; if (d) this.avisa('trasPlata', S); }
        S.push({ t: 'trato', j, con: a.con, doy: a.doy, pido: a.pido });
        break;
      }
      case 'fin':   // «salida»: en algunos escenarios, al acabar el turno aún se mueven piezas
        if (J.fase !== 'jugar' && J.fase !== 'salida') no('fase'); this.cierra(j, S, no);
        break;
      default: { const m = this.mods.find((x) => x.acciones?.[a.t]); if (!m) no(a.t); m.acciones[a.t](this, a, { J, S, j, p, no, paga, usaCarta }); }
    }
    if (this.mods.length) this.sigue(S);
    this.mira(S);
    return S;
  }
  mira(S) { const J = this.J; if (J.mur && J.asalto) for (const p of J.jug) p.mastines = p.tropa.map((g) => g.v); if (J.fase === 'inicio' || J.fase === 'fin' || J.espera?.length) return; const M = this.mods.length; if ((this.puntos(J.turno) >= this.meta && !(M && this.pregunta('aunNo', J.turno))) || (M && this.pregunta('gana', J.turno))) { J.gana = J.turno; J.fase = 'fin'; J.cola = []; S.push({ t: 'victoria', j: J.turno }); } }
  // Cierra el turno: primero la fase de movimiento, si la hay, y luego lo que cada módulo tenga pendiente
  cierra(j, S, no) {
    const J = this.J; if (this.mods.length) { const x = this.pregunta('nofin', j); if (x) no(x); if (J.fase === 'jugar' && this.pregunta('salida', j, S)) { J.fase = 'salida'; return; } J.fase = 'jugar'; this.avisa('finTurno', j, S); if (J.fase === 'fin') { J.espera = []; return; } if (J.espera.length) { J.cola.push({ q: 'pasa' }); return; } }
    this.pasa(S);
  }
  pasa(S) { const J = this.J; J.turno = (J.turno + 1) % this.n; J.compras = 0; J.segunda = 0; J.ronda++; J.fase = 'tirar'; J.jugada = false; J.dados = null; if (J.nuevos) J.nuevos = []; J.movido = false; S.push({ t: 'turno', j: J.turno }); if (this.mods.length) this.avisa('iniciaTurno', J.turno, S); }

  // Pasos pendientes de una tirada (o de otra jugada larga): se detienen mientras alguien tenga que decidir algo
  sigue(S) {
    const J = this.J; while (J.cola.length && !J.espera.length && J.fase === 'jugar') {
      const x = J.cola.shift(); if (x.q === 'suceso') this.avisa('suceso', x.n, S); else if (x.q === 'produce') this.produce(x.n, S); else if (x.q === 'siete') this.siete(S); else if (x.q === 'reparto') this.avisa('reparto', x.n, S); else if (x.q === 'pasa') this.pasa(S); else this.pregunta('paso', x, S);
    }
  }
  elige(q, a, S, no) {
    const J = this.J, p = J.jug[q.j];
    if (q.que === 'oro') { const m = a.m; if (!m || m.length !== 5 || suma(m) !== q.n || m.some((x) => x < 0) || !cabe(J.banco, m)) no('elección'); J.espera.shift(); m.forEach((n, r) => { if (n) this.recibe(q.j, r, n, S, q.h); }); return; }
    const m = this.mods.find((x) => x.elige?.[q.que]); if (!m) no(q.que); m.elige[q.que](this, q, a, { J, S, p, no, listo: () => J.espera.shift() });
  }
  recibe(j, r, n, S, h) { const J = this.J, k = Math.min(n, J.banco[r]); if (k <= 0) return 0; J.jug[j].m[r] += k; J.banco[r] -= k; S.push({ t: 'recibe', j, r, n: k, h }); return k; }
  // Oro: cada cual elige recursos; si el banco tiene menos, solo lo que quede
  pideOro(j, n, h) { const J = this.J, hay = suma(J.banco.slice(0, 5)); if (Math.min(n, hay) > 0) this.pide(j, 'oro', { n: Math.min(n, hay), h }); }
  agranda(j, v, S) { const p = this.J.jug[j]; p.poblados.splice(p.poblados.indexOf(v), 1); p.ciudades.push(v); S.push({ t: 'ciudad', j, v }); if (this.mods.length) this.avisa('trasCiudad', j, v, S); }   // un poblado pasa a ciudad
  // Después de poner un camino o un barco
  trazado(j, e, S, ini, gratis) {
    const J = this.J; this.repasaRuta(S); if (this.mods.length) this.avisa('trasTrazo', j, e, S, ini); if (ini && !(this.mods.length && this.pregunta('quieto', j))) this.siguienteInicio(S);
    if (gratis && (--J.gratis <= 0 || (!this.sitiosCamino(j).length && !(this.mods.length && this.cuenta('trazosLibres', j))))) { J.gratis = 0; J.fase = J.vuelve; }
  }
  sitioLadron(h) { return !!HEX[h] && (!this.mods.length || (this.firme(h) && !this.pregunta('vedaLadron', h))); }
  siete(S) {
    const J = this.J; J.descartes = {}; J.jug.forEach((q, i) => { const s = suma(q.m); if (s > this.limiteMano(i)) J.descartes[i] = Math.floor(s / 2); });
    J.vuelve = 'jugar'; S.push({ t: 'siete', descartes: { ...J.descartes } }); if (Object.keys(J.descartes).length) J.fase = 'descartar'; else this.trasDescarte(S);
  }
  trasDescarte(S) { this.J.fase = this.J.vuelve; if (this.J.roedores) { this.J.roedores = false; return; } if (!this.mods.length || (!this.pregunta('sinLadron') && !this.pregunta('trasSiete', S))) this.sueltaLadron(S); }
  // Quien tiene el turno mueve al ladrón; si no hay ninguna losa donde pueda ir, vuelve a su refugio
  sueltaLadron(S) {
    const J = this.J; if (!this.mods.length || HEX.some((_, h) => h !== J.ladron && this.sitioLadron(h)) || (this.con('mar') && J.hex.some((h, i) => h.t === 'mar' && i !== J.corsario && !this.pregunta('vedaCorsario', i)))) { J.fase = 'ladron'; return; }
    J.ladron = this.refugio(); J.enMar = false; S.push({ t: 'ladron', j: J.turno, h: J.ladron, fuera: J.ladron < 0 }); if (J.ladron >= 0) this.aRobar(J.turno, S); else J.fase = J.vuelve;   // también allí se roba a quien se pueda
  }
  aRobar(j, S) { const J = this.J, v = this.robables(j); if (!v.length) J.fase = J.vuelve; else if (v.length === 1) this.roba(j, v[0], S); else J.fase = 'robar'; }
  roba(j, de, S) { if (!this.mods.length || !this.pregunta('antesRobo', j, de, S)) this.robaCarta(j, de, S); }
  robaCarta(j, de, S) {
    const J = this.J, m = J.jug[de].m, s = suma(m); if (!s) { J.fase = J.vuelve; return; } let k = Math.floor(azar(J) * s), r = 0; while (k >= m[r]) k -= m[r++];
    m[r]--; J.jug[j].m[r]++; S.push({ t: 'robo', j, de, r }); J.fase = J.vuelve;
  }

  // Los cambios entre jugadores exigen dar y recibir algo, y no el mismo recurso
  tratoValido(j, k, doy, pido) {
    const p = this.J.jug[j], q = this.J.jug[k], N = p.m.length; if (q.neutro || (doy[N] || 0) > (p.plata || 0) || (pido[N] || 0) > (q.plata || 0)) return false;   // tras los recursos van los reales, si el escenario los usa
    return suma(doy) > 0 && suma(pido) > 0 && [...doy, ...pido].every((n) => n >= 0) && doy.every((n, r) => !(n && pido[r])) && cabe(p.m, doy.slice(0, N)) && cabe(q.m, pido.slice(0, N));
  }

  siguienteInicio(S) {
    const J = this.J, n = this.n, vueltas = (J.inicios?.length || 2) + (J.fletes || 0); J.ultimo = -1; J.paso++;   // «fletes»: vueltas en las que ya no se construye en un cruce
    if (J.paso === vueltas * n) { J.turno = J.primero; J.fase = 'tirar'; J.ronda = 1; S.push({ t: 'turno', j: J.turno }); if (this.mods.length) this.avisa('empieza', S); return; }
    const w = Math.floor(J.paso / n), i = J.paso % n, k = w % 2 ? n - 1 - i : i; J.turno = (J.primero + k) % n; S.push({ t: 'turnoInicio', j: J.turno }); if (this.mods.length) this.avisa('vueltaInicio', J.turno, w, S);
  }

  produce(n, S) {
    const J = this.J, toca = [], pide = J.banco.map(() => new Map()), oro = new Map(), M = this.mods.length, N = this.n, pobre = M && this.pregunta('sinCiudad');
    J.hex.forEach((h, i) => {
      if ((h.n !== n && h.n2 !== n) || i === J.ladron || (M && this.pregunta('seca', i))) return; const r = da(h.t); if (r < 0 && h.t !== 'oro') return;
      for (const v of HEX[i].v) {
        const d = this.duenoCruce(v); if (d < 0 || d >= N) continue; const gran = !pobre && J.jug[d].ciudades.includes(v) && !(J.jug[d].darsenas && v in J.jug[d].darsenas); let k = gran ? 2 : 1;   // una atarazana da como un poblado
        if (r < 0) { if (!oro.has(d)) oro.set(d, { n: 0, h: i }); oro.get(d).n += k; continue; }
        const g = gran && M ? this.pregunta('genero', h.t) : undefined; if (g !== undefined) { k = 1; toca.push({ t: 'produce', j: d, r: g, n: 1, h: i, v }); pide[g].set(d, (pide[g].get(d) || 0) + 1); }
        toca.push({ t: 'produce', j: d, r, n: k, h: i, v }); pide[r].set(d, (pide[r].get(d) || 0) + k);
      }
    });
    // Si el banco no llega para todos, nadie recibe ese recurso; si solo afecta a una persona, se lleva lo que quede
    const falta = pide.map((m, r) => { const t = [...m.values()].reduce((x, y) => x + y, 0); return t > J.banco[r] ? (m.size === 1 ? 'resto' : 'nada') : ''; });
    for (const s of toca) {
      let k = s.n; if (falta[s.r] === 'nada') continue; if (falta[s.r] === 'resto') k = Math.min(k, J.banco[s.r]); if (!k) continue;
      J.jug[s.j].m[s.r] += k; J.banco[s.r] -= k; S.push({ ...s, n: k });
    }
    falta.forEach((f, r) => { if (f) S.push({ t: 'agotado', r }); });
    if (this.mods.length) J.cobro = [...new Set([...S.filter((s) => s.t === 'produce').map((s) => s.j), ...oro.keys()])];   // quién ha recibido algo en esta tirada
    if (oro.size) for (const j of this.enOrden()) if (oro.has(j)) this.pideOro(j, oro.get(j).n, oro.get(j).h);
  }

  repasaRuta(S) {
    const J = this.J; J.jug.forEach((p, i) => { p.largo = this.largo(i); }); if (J.sinRuta) return;
    const max = Math.max(...J.jug.map((p) => p.largo)), antes = J.ruta;
    if (antes >= 0 && J.jug[antes].largo === max && max >= 5) return;           // en caso de empate la conserva quien la tenía
    const c = J.jug.map((p, i) => i).filter((i) => J.jug[i].largo === max);
    J.ruta = max >= 5 && c.length === 1 ? c[0] : -1;
    if (J.ruta !== antes) S.push({ t: 'granRuta', j: J.ruta, de: antes, n: max });
  }
}
