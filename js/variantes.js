// Variantes que se suman a cualquier partida: ladrón considerado, señorío del muelle, almanaque y mesa para dos.
import { HEX, CRUCE, BORDE } from './mapas.js';
import { suma, cabe, azar, mezcla, pips, COSTE } from './base.js';
import { murallas } from './murallas.js';

// ---------- Ladrón considerado: no molesta a quien aún no ha pasado de los puntos de salida ----------
export const amistoso = {
  flojo: (P, j) => P.puntosVisibles(j) <= P.J.inicios.reduce((s, x) => s + (x === 'ciudad' ? 2 : 1), P.J.mar?.nidos ? 1 : 0),
  vedaLadron(P, h) { if (!['desierto', 'marisma'].includes(P.J.hex[h].t) && HEX[h].v.some((v) => { const d = P.duenoCruce(v); return d >= 0 && d < P.n && amistoso.flojo(P, d); })) return true; },
  vedaCorsario(P, h) { if (HEX[h].e.some((e) => { const d = P.J.jug.findIndex((p) => p.barcos?.includes(e)); return d >= 0 && amistoso.flojo(P, d); })) return true; },
  intocable(P, d) { if (amistoso.flojo(P, d)) return true; },
};

// ---------- Señorío del muelle: dos puntos para quien más puertos tenga ----------
export const enMuelles = (P, j, gran = 2) => { const p = P.J.jug[j], V = new Set(P.J.puertos.flatMap((u) => [BORDE[u.e].a, BORDE[u.e].b])); return p.poblados.filter((v) => V.has(v)).length + gran * p.ciudades.filter((v) => V.has(v)).length; };   // una ciudad cuenta doble para el Señorío y como un edificio más para el almanaque
export const muelles = {
  prepara(P) { P.J.muelle = -1; P.J.meta += 1; },
  repasa(P, S) {
    const J = P.J, L = J.jug.slice(0, P.n).map((_, j) => enMuelles(P, j)), max = Math.max(...L), de = J.muelle; if (de >= 0 && L[de] === max && max >= 3) return; const C = L.map((n, j) => (n === max ? j : -1)).filter((j) => j >= 0), a = max >= 3 && C.length === 1 ? C[0] : -1; if (a !== de) { J.muelle = a; S.push({ t: 'muelle', j: a, de, n: max }); }
  },
  trasPoblado(P, j, v, S) { muelles.repasa(P, S); }, trasCiudad(P, j, v, S) { muelles.repasa(P, S); }, finTurno(P, j, S) { muelles.repasa(P, S); }, trasAmarre(P, j, S) { muelles.repasa(P, S); },
  puntos: (P, j) => (P.J.muelle === j ? 2 : 0),
  valorCruce(P, j, v) { return P.J.puertos.some((u) => BORDE[u.e].a === v || BORDE[u.e].b === v) ? 0.8 : 0; },
};

// ---------- Almanaque: treinta y seis páginas en vez de dados ----------
export const PAGINAS = { 2: ['brotes'], 3: ['pulso', ''], 4: ['tregua', 'tregua', ''], 5: ['alarde', 'peaje', '', ''], 6: ['fiebre', 'temblor', 'vecinos', '', ''], 7: ['ladron', 'ladron', 'ladron', 'ladron', 'ladron', 'ladron'], 8: ['fiebre', '', '', '', ''], 9: ['calma', '', '', ''], 10: ['auxilio', '', ''], 11: ['auxilio', ''], 12: ['calma'] };
export const SIN_USAR = 5;
const guardias = (P, j) => { const p = P.J.jug[j]; return p.tropa ? p.tropa.reduce((s, g) => s + (g.a ? g.n : 0), 0) : p.mastines ? p.mastines.length : p.guardias; };
const tope = (P, f) => { const L = P.enOrden().map((j) => [j, f(j)]), max = Math.max(...L.map((x) => x[1])); return max > 0 ? L.filter((x) => x[1] === max).map((x) => x[0]) : []; };
export const sucesos = {
  prepara(P) { P.J.alma = { mazo: [], carta: null, fiebre: false }; for (const p of P.J.jug) p.rota = -1; },
  pasa(P) { const A = P.J.alma; if (!A.mazo.length) { A.mazo = mezcla(P.J, Object.entries(PAGINAS).flatMap(([n, L]) => L.map((e) => [+n, e]))).slice(SIN_USAR); A.nuevo = true; } A.carta = A.mazo.pop(); return A.carta[0]; },
  dados(P) { if (P.con('murallas')) return; const n = sucesos.pasa(P), a = Math.max(1, n - 6), b = Math.min(6, n - 1), x = a + Math.floor(azar(P.J) * (b - a + 1)); return [x, n - x]; },   // los dados se colocan en el número de la página
  numero(P) { if (!P.con('murallas')) return; if (P.J.mur.fijo) { P.J.alma.carta = null; return; } return sucesos.pasa(P); },   // con «Murallas» se tiran además el dado rojo y el de sucesos; con los dados trucados no se pasa página
  suceso(P, n, S) {
    const J = P.J, A = J.alma; if (!A.carta) return; const c = J.rumbo ? '' : A.carta[1], O = P.enOrden(), j0 = J.turno; S.push({ t: 'pagina', n: A.carta[0], c, nuevo: !!A.nuevo }); A.nuevo = false;
    if (c === 'brotes') O.forEach((j) => P.pideOro(j, 1)); else if (c === 'alarde') tope(P, (j) => guardias(P, j)).forEach((j) => P.pideOro(j, 1));
    else if (c === 'calma') tope(P, (j) => enMuelles(P, j, 1)).forEach((j) => P.pideOro(j, 1)); else if (c === 'fiebre') A.fiebre = true;
    else if (c === 'pulso') { const T = tope(P, (j) => guardias(P, j)), g = !J.mur && !J.asalto && J.guardia >= 0 ? J.guardia : T.length === 1 ? T[0] : -1; if (g >= 0 && O.some((i) => i !== g && suma(J.jug[i].m))) P.pide(g, 'hurto'); }   // quien tiene la Gran Guardia, aunque haya empate; si no la tiene nadie, quien más guardias tenga en solitario
    else if (c === 'peaje') { if (J.ruta >= 0 && J.ruta < P.n && O.some((i) => i !== J.ruta && suma(J.jug[i].m))) P.pide(J.ruta, 'hurto'); }
    else if (c === 'tregua') { if (J.ladron >= 0 && !(J.mur && !J.mur.ataques) && J.ladron !== P.refugio()) { J.ladron = P.refugio(); J.enMar = false; S.push({ t: 'ladron', j: j0, h: J.ladron, fuera: J.ladron < 0 }); } }
    else if (c === 'temblor') O.filter((j) => J.jug[j].caminos.length && J.jug[j].rota < 0).forEach((j) => P.pide(j, 'temblor'));
    else if (c === 'vecinos') O.filter((j) => suma(J.jug[j].m)).forEach((j) => P.pide(j, 'regala', { a: [(j + 1) % P.n] }));
    else if (c === 'auxilio') { const V = O.map((j) => P.puntosVisibles(j)), max = Math.max(...V), menos = O.filter((_, i) => V[i] < max); if (menos.length) O.filter((j, i) => V[i] === max && suma(J.jug[j].m)).forEach((j) => P.pide(j, 'regala', { a: menos })); }
  },
  sinCiudad(P) { if (P.J.alma.fiebre) return true; }, reparto(P) { P.J.alma.fiebre = false; },
  // Un camino caído hay que levantarlo antes de hacer otro, y hasta entonces no se funda en ninguna de sus dos puntas
  vedaCamino(P, j) { if (P.J.jug[j].rota >= 0) return true; },
  vedaPoblado(P, j, v, ini) { const r = P.J.jug[j].rota; if (!ini && r >= 0 && CRUCE[v].e.includes(r)) return true; },
  elige: {
    hurto(P, q, a, { J, S, no, listo }) { if (a.de === q.j || !(a.de >= 0 && a.de < P.n) || !suma(J.jug[a.de].m)) no('a quién'); listo(); J.vuelve = J.fase; P.roba(q.j, a.de, S); },
    temblor(P, q, a, { S, p, no, listo }) { if (!p.caminos.includes(a.e)) no('camino'); listo(); p.rota = a.e; S.push({ t: 'cae', j: q.j, e: a.e }); },
    regala(P, q, a, { J, S, p, no, listo }) { if (!q.a.includes(a.a) || !(p.m[a.r] > 0)) no('regalo'); listo(); p.m[a.r]--; J.jug[a.a].m[a.r]++; S.push({ t: 'entrega', de: q.j, j: a.a, r: a.r, n: 1 }); if (J.espera[0]?.que === 'regala' && !suma(J.jug[J.espera[0].j].m)) J.espera.shift(); },
  },
  acciones: { repara(P, a, { J, S, j, p, no, paga }) { if (J.fase !== 'jugar' || !(p.rota >= 0) || !cabe(p.m, COSTE.camino)) no('arreglo'); paga(COSTE.camino); S.push({ t: 'repara', j, e: p.rota }); p.rota = -1; } },
};

// ---------- Mesa para dos: dos vecinos neutrales, dos tiradas por turno y fichas de favor ----------
export const FAVORES = 5;
export const dos = {
  prepara(P) {
    const J = P.J; J.nj = J.jug.length; const V = P.sitiosPoblado(0, true).map((v) => [v, CRUCE[v].h.reduce((s, h) => s + pips(J.hex[h].n), 0) + azar(J)]).sort((a, b) => b[1] - a[1]).map((x) => x[0]), D = (a, b) => Math.hypot(CRUCE[a].x - CRUCE[b].x, CRUCE[a].y - CRUCE[b].y), a = V[Math.min(3, V.length - 1)], b = V.slice(3).find((v) => D(v, a) > 2.6) ?? V[V.length - 1];
    for (const p of J.jug) p.fichas = J.pesca ? 0 : FAVORES; const vacio = JSON.stringify(J.jug[0]), libres = ['rojo', 'azul', 'crema', 'teja'].filter((c) => !J.jug.some((q) => q.color === c));
    [a, b].forEach((v, i) => { const p = JSON.parse(vacio); Object.assign(p, { nombre: ['El barrio de arriba', 'El barrio de abajo'][i], neutro: true, bot: true, color: libres[i] ?? 'crema', fichas: 0, poblados: [v] }); for (const k of ['peces', 'barcos', 'guerra']) if (p[k]) p[k] = []; J.jug.push(p); });
  },
  otroJ: (P, j) => (j ? 0 : 1),
  // Dos tiradas por turno, distintas
  trasDados(P, n) { if (!P.J.segunda) P.J.cola.push({ q: 'otra', n }); },
  paso(P, x) { if (x.q === 'otra') { P.J.fase = 'tirar'; P.J.segunda = x.n; return true; } },
  // Cada camino o poblado propio trae otro para un neutral, donde quiera quien ha construido
  sitios(P, que) { const L = []; for (let k = P.n; k < P.J.jug.length; k++) for (const x of que === 'poblado' ? P.sitiosPoblado(k) : que === 'guardia' ? murallas.sitiosGuardia(P, k) : P.sitiosCamino(k)) L.push({ k, x }); return L; },
  pide(P, j, que) { const q = que !== 'camino' && !dos.sitios(P, que).length ? 'camino' : que; if (dos.sitios(P, q).length) P.pide(j, 'neutral', { pieza: q }); },
  trasTrazo(P, j, e, S, ini) { if (!ini && !P.traslado && j < P.n && P.J.jug[j].caminos.includes(e)) dos.pide(P, j, 'camino'); },
  trasPoblado(P, j, v, S, ini) {
    const J = P.J; if (j >= P.n) return; if (!ini) dos.pide(P, j, 'poblado'); if (J.pesca) return;
    const T = CRUCE[v].h.map((h) => J.hex[h].t), n = (T.includes('desierto') || T.includes('marisma') ? 2 : 0) + (CRUCE[v].e.some((e) => P.agua(e)) ? 1 : 0) + (J.carretas && T.some((t) => ['feria', 'queseria', 'batan'].includes(t)) ? 1 : 0); if (n) { J.jug[j].fichas += n; S.push({ t: 'fichas', j, n }); }
  },
  // Con «Murallas», cada guardia propio trae otro neutral que no se activa, y sube de rango con los propios (hasta el segundo)
  trasGuardia(P, j) { if (j < P.n && !P.J.asalto) dos.pide(P, j, 'guardia'); },
  trasAscenso(P, j, n, S) { if (j >= P.n || n > 2 || P.J.asalto) return; for (let k = P.n; k < P.J.jug.length; k++) { const g = P.J.jug[k].tropa.find((x) => x.n === n - 1); if (g && murallas.hueco(P, k, n)) { g.n = n; S.push({ t: 'asciende', j: k, v: g.v, n }); return; } } },
  coste: (P, j) => (P.puntosVisibles(j) > P.puntosVisibles(dos.otroJ(P, j)) ? 2 : 1),
  // Un solo favor por turno, antes de tirar o al construir
  aTiempo: (P) => P.J.fase === 'jugar' || P.J.fase === 'tirar',
  toca: (P) => P.J.favor !== P.J.ronda && dos.aTiempo(P),
  licenciable: (P) => P.J.licencia !== P.J.ronda && dos.aTiempo(P),
  puede: (P, j) => dos.toca(P) && !P.J.pesca && P.J.jug[j].fichas >= dos.coste(P, j),
  despejable: (P) => { const J = P.J; return J.asalto ? P.mods.some((m) => m.mudable?.(P)) : J.carretas ? true : J.ladron >= 0 && J.ladron !== P.refugio() && !(J.mur && !J.mur.ataques); },
  elige: {
    neutral(P, q, a, { J, S, no, listo }) { const s = dos.sitios(P, q.pieza).find((x) => x.k === a.k && x.x === a.x); if (!s) no('sitio'); listo(); const p = J.jug[a.k]; if (q.pieza === 'poblado') { p.poblados.push(a.x); S.push({ t: 'poblado', j: a.k, v: a.x, neutro: true }); P.repasaRuta(S); P.avisa('trasPoblado', a.k, a.x, S, false); } else if (q.pieza === 'guardia') { p.tropa.push({ v: a.x, n: 1, a: false, r: -1, s: -1 }); S.push({ t: 'alista', j: a.k, v: a.x }); P.repasaRuta(S); } else { p.caminos.push(a.x); S.push({ t: 'camino', j: a.k, e: a.x, neutro: true }); P.repasaRuta(S); } },
    devuelve(P, q, a, { J, S, p, no, listo }) { const m = a.m; if (!m || m.length > p.m.length || m.some((x) => x < 0) || suma(m) !== q.n || !cabe(p.m, m) || (!q.g && suma(m.slice(5)) && suma(p.m.slice(0, 5)) >= q.n)) no('devolución'); listo(); m.forEach((n, r) => { if (n) { p.m[r] -= n; J.jug[q.a].m[r] += n; S.push({ t: 'entrega', de: q.j, j: q.a, r, n }); } }); },
  },
  acciones: {
    // Un favor: quitar dos cartas y devolver otras dos, o mandar al ladrón a su refugio
    forzoso(P, a, { J, S, j, p, no }) {   // si se quieren también los géneros, cuesta el doble
      const o = dos.otroJ(P, j), q = J.jug[o], N = a.g ? q.m.length : 5, c = dos.coste(P, j) * (a.g ? 2 : 1); if (!dos.puede(P, j) || p.fichas < c || !suma(q.m.slice(0, N))) no('favor'); p.fichas -= c; J.favor = J.ronda; S.push({ t: 'favor', j, k: 'forzoso', n: c }); let n = 0;
      for (let i = 0; i < 2 && suma(q.m.slice(0, N)); i++) { let k = Math.floor(azar(J) * suma(q.m.slice(0, N))), r = 0; while (k >= q.m[r]) k -= q.m[r++]; q.m[r]--; p.m[r]++; S.push({ t: 'robo', j, de: o, r }); n++; } P.pide(j, 'devuelve', { a: o, n: Math.min(2, suma(p.m)), toma: n, g: !!a.g });   // se devuelven dos aunque solo se haya podido tomar una
    },
    despeja(P, a, { J, S, j, p, no }) {
      if (!dos.puede(P, j) || !dos.despejable(P)) no('favor'); const c = dos.coste(P, j); p.fichas -= c; J.favor = J.ronda; S.push({ t: 'favor', j, k: 'despeja', n: c }); if (J.asalto) { P.pide(j, 'senuelo', { k: 1, usadas: [] }); return; } if (J.carretas) { P.pide(j, 'lobo', { camino: true }); return; }
      J.ladron = P.refugio(); J.enMar = false; S.push({ t: 'ladron', j, h: J.ladron, fuera: J.ladron < 0 });
    },
    // Una vez por turno, retirar una guardia ya jugada a cambio de dos fichas
    licencia(P, a, { J, S, j, p, no }) {
      if (!dos.licenciable(P)) no('una licencia por turno'); if (J.mur && !J.pesca) { const g = p.tropa.find((x) => x.v === a.v); if (!g) no('guardia'); J.licencia = J.ronda; p.tropa.splice(p.tropa.indexOf(g), 1); p.fichas += g.n; S.push({ t: 'retira', j, v: a.v }, { t: 'fichas', j, n: g.n, por: 'licencia' }); P.repasaRuta(S); return; }
      if (!p.guardias || J.pesca) no('guardia'); J.licencia = J.ronda; p.guardias--; p.fichas += 2; S.push({ t: 'fichas', j, n: 2, por: 'licencia' }); const de = J.guardia; if (de !== j) return; const o = dos.otroJ(P, j), g = J.jug[o].guardias; if (p.guardias < 3 || g >= p.guardias) { J.guardia = g >= 3 && g > p.guardias ? o : -1; S.push({ t: 'granGuardia', j: J.guardia, de }); }
    },
  },
};
