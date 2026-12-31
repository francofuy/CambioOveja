// Lo que «Mar abierto» añade a la mesa: el montón de barcos, las jugadas sueltas de cada mapa, sus decisiones y lo que se cuenta
import { mar, OBRAS, NIVELES_OBRA } from './mar.js';
import { BORDE, CRUCE, HEX } from './mapas.js';
import { REC, suma, cabe } from './base.js';
import { h, icono, lista } from './util.js';

const GRAN = {
  fanal: ['el Gran Fanal', 'una ciudad con puerto y una ruta de 5 o más'], acueducto: ['el Acueducto', 'un poblado o una ciudad en el estrecho'], jardines: ['los Jardines Altos', 'un poblado o una ciudad junto al desierto'], mirador: ['el Mirador', 'una ciudad y 6 puntos'], lonja: ['la Lonja', '2 ciudades'],
};
const mayus = (t) => t[0].toUpperCase() + t.slice(1), veces = (n, a, b = a + 's') => `${n} ${n === 1 ? a : b}`, solo = (k) => mayus(GRAN[k][0].replace(/^(el|la|los) /, ''));
const muelle = (r) => `un muelle ${r < 0 ? '3:1' : `2:1 de ${REC[r]}`}`, hallazgo = (M, q) => (q.q === 'punto' ? '1 punto' : q.q === 'carta' ? `una carta de ${M.J.mur ? 'ciudad' : 'desarrollo'}` : muelle(q.r)), rollos = (n) => veces(n, 'rollo') + ' de tela';
const taller = (J, v) => J.mar.aldeas?.find((a) => a.v === v), cunde = (a) => `el taller del ${a.n}, con ${a.q ? rollos(a.q) : 'la tela agotada'}`;
// Qué dados tiran una barricada con f barcos de guerra: los que saquen menos que f
const dados = (f) => (f > 6 ? 'cualquier dado' : f === 2 ? 'un 1' : `${f - 1} o menos`);

export const MESA_MAR = {
  obras: { barco: { t: 'Barco', uno: 'un barco', tipo: 'borde', sitios: (P, j) => P.sitiosBarco(j), pide: 'Elige dónde va el barco', hace: (e) => ({ t: 'barco', e }), no: 'No te quedan barcos o no hay dónde ponerlos: salen de un edificio o de otro barco tuyo.' } },
  retoca(O, M) { if (M.J.mar.nidos) O.barco = { ...O.barco, pide: 'Alarga tu ruta hacia el nido', no: (m) => (m.J.jug[m.yo].barcos.length < m.J.mar.nidos[m.yo].e.length ? 'Los lobos han tomado tu poblado de salida: de ahí no zarpa nadie.' : 'Tu ruta ya llega al nido.') }; },
  terrenos: { mar: 'mar', niebla: 'la niebla', oro: 'río de oro', islote: 'un islote', telar: 'un islote de talleres' },
  marcador: (M) => (M.J.mar.nidos ? { gua: ['gallardete', 'barcos de guerra', (P, j) => P.J.jug[j].guerra?.length || 0] } : {}),
  // Jugadas sueltas, en la fila de encima de mi isla
  oficios(M) {
    const P = M.P, J = M.J, yo = M.yo, p = J.jug[yo], e = J.mar.esc, no = M.noTurno('Podrás hacerlo en tu turno.'), L = [], paga = (c) => { const f = c.map((n, r) => Math.max(0, n - p.m[r])); return suma(f) ? `Te falta ${M.pila(f)}.` : ''; };
    if (e === 'obras') {
      const O = OBRAS[p.obra], fin = p.nivel >= NIVELES_OBRA; L.push(O ? { k: 'obra', alta: p.nivel > 0, t: `${solo(p.obra)}, nivel ${Math.min(NIVELES_OBRA, p.nivel + 1)}`, coste: O.coste, no: no || (fin ? 'Ya está terminada.' : J.asalto && !O.pide(P, yo) ? `Está parada: vuelve a hacer falta ${GRAN[p.obra][1]}.` : paga(O.coste)), f: () => M.envia({ t: 'obra' }) } : { k: 'obra', t: 'Elegir una gran obra', abre: true, si: !no && Object.keys(OBRAS).some((o) => !J.jug.some((q) => q.obra === o) && OBRAS[o].pide(P, yo)), no: '', f: () => MESA_MAR.elegirObra(M) });
    }
    if (J.mar.nidos) {
      const N = J.mar.nidos[yo], f = p.guerra.length, falta = N.e.length - p.barcos.length; if (N.b && J.fase !== 'inicio') L.push({ k: 'asalta', t: 'Asaltar tu nido', n: falta ? `a ${veces(falta, 'barco')}` : f > 1 ? `cae con ${dados(f)}` : 'con tan pocos barcos de guerra, imposible', no: no || (falta ? `Tu ruta todavía no llega: ${falta === 1 ? 'falta 1 barco' : `faltan ${falta} barcos`}.` : ''), f: () => MESA_MAR.asalta(M) });
    } else if (p.barcos.length) L.push({ k: 'mueve', t: 'Mover un barco', no: no || (J.movido ? 'Solo se mueve un barco por turno.' : P.barcosSueltos(yo).length ? '' : 'Se mueve el último barco de una ruta abierta, nunca en el turno en que lo pones.'), f: () => MESA_MAR.mueve(M) });
    return L;
  },
  async mueve(M, de = -1) {
    const P = M.P, yo = M.yo, L = P.barcosSueltos(yo); if (!M.manda || M.sel || !L.length) return; M.toca('clic'); if (de < 0) de = L.length === 1 ? L[0] : await M.elige('borde', L, 'suelto', { texto: 'Elige qué barco mueves', cancela: true }); if (de === null || !M.manda) return M.descansa();
    const e = await M.elige('borde', P.sitiosBarco(yo, de), 'barco', { texto: 'Elige adónde navega', cancela: true, de }); if (e === null || !M.manda) return M.descansa(); M.envia({ t: 'mueve', de, e });
  },
  // Antes de asaltar se ve qué pasa con cada dado: el turno acaba salga lo que salga
  async asalta(M) {
    const f = M.J.jug[M.yo].guerra.length, b = M.J.mar.nidos[M.yo].b, L = [f > 1 ? `Con ${dados(f)} cae ${b > 1 ? `una de las ${b} barricadas` : 'la última barricada y el nido es tuyo'}.` : '', f && f <= 6 ? `Con un ${f} pierdes el barco que está junto al nido.` : '', f < 6 ? `Con ${f === 5 ? 'un 6' : f ? `más de ${f}` : 'cualquier dado'} pierdes los dos que están más cerca.` : ''].filter(Boolean);
    const si = await M.opciones('Asaltar tu nido', `Tiras un dado contra tus ${veces(f, 'barco')} de guerra. ${L.join(' ')} Después acaba tu turno.`.replace('tus 1 ', 'tu único ').replace('contra tus 0 barcos de guerra', 'sin ningún barco de guerra'), [['Asaltar', true], ['Todavía no', false]]); if (!si || !M.manda) return M.descansa(); M.envia({ t: 'asalta' });
  },
  // Un barco suelto también se coge tocándolo en el mar
  toca(M, x, y, r) { if (!M.manda || M.sel || M.J.fase !== 'jugar') return false; const e = M.P.barcosSueltos(M.yo).find((q) => { const [a, b, c] = M.E.puesto('barco', q), v = M.E.proyecta(a, b, c + 0.1); return Math.hypot(v[0] - x, v[1] - y) < r; }); if (e === undefined) return false; MESA_MAR.mueve(M, e); return true; },
  // Elegir es gratis, pero solo se puede una vez; luego se paga nivel a nivel
  elegirObra(M) {
    const P = M.P, J = M.J, yo = M.yo, p = J.jug[yo], no = M.noTurno('Podrás elegirla en tu turno.'); const d = M.hoja({ titulo: 'Las grandes obras', clase: 'ancha' }, h('p', { text: `Una para cada cual, y no se cambia. Elegirla es gratis si cumples lo que pide. Luego pagas sus ${NIVELES_OBRA} niveles, uno a uno y todos al mismo precio.` }), h('div.obras', {}, Object.entries(OBRAS).map(([k, O]) => {
      const de = J.jug.findIndex((q) => q.obra === k), cumple = O.pide(P, yo), si = de < 0 && cumple && !no; return h('div.gran' + (si ? '.puede' : ''), { 'data-o': k }, h('strong', { text: mayus(GRAN[k][0]) }), h('span.coste', {}, O.coste.flatMap((n, r) => Array.from({ length: n }, (_, i) => { const e = icono(REC[r]); if (p.m[r] <= i) e.classList.add('falta'); return e; }))), h('small', { text: de >= 0 ? `La levanta ${de === yo ? 'tu gente' : J.jug[de].nombre}` : `${cumple ? 'Cumples' : 'Pide'}: ${GRAN[k][1]}` }), de < 0 ? h('button.chico' + (si ? '.si' : ''), { text: 'Elegir', prop: { disabled: !si }, on: { click: () => { d.close(); M.envia({ t: 'obra', o: k }); } } }) : null);
    })), no ? h('p.nota', { text: no }) : null);
  },
  // ---------- decisiones ----------
  decide: {
    async amarre(M, j, q) { const r = M.J.jug[j].muelles[0] ?? q.r, e = await M.elige('borde', mar.amarres(M.P, j), 'amarre', { texto: `Coloca ${muelle(r)}`, nota: 'Va en la costa, junto a uno de tus edificios y sin tocar otro muelle.', boton: 'Poner el muelle aquí' }); return e === null ? null : { t: 'elige', j, e }; },
    async botin(M, j, q) { const p = M.J.jug[q.de], tela = await M.opciones(`¿Qué le quitas a ${p.nombre}?`, `Tiene ${veces(suma(p.m), 'carta')} en la mano y ${rollos(p.telas)}. Dos rollos valen 1 punto.`, [['Un rollo de tela', true], ['Una carta al azar', false]]); return tela === null ? null : { t: 'elige', j, tela }; },
    async mazo(M, j) { const Z = M.J.mur.mazos, g = await M.muestra('En el islote había una carta de ciudad', 'Elige de qué mazo la tomas.', [['dorso_taller', 'El Taller'], ['dorso_lonja', 'La Lonja'], ['dorso_concejo', 'El Concejo']].map(([c, n], k) => [c, `${n} (quedan ${Z[k].length})`, k, !Z[k].length])); return g === null ? null : { t: 'elige', j, g }; },
  },
  // ---------- cartas ----------
  texto(t, { J }) {
    if (t === 'guardia' && J.mar.nidos) return 'Convierte en barco de guerra el barco tuyo sin armar que está más cerca de tu poblado de salida. Se puede jugar antes de tirar los dados.';
    if (t === 'guardia' && !J.carretas && J.mar.esc !== 'obras') return 'Mueve al ladrón, en tierra, o al corsario, en el mar, y roba una carta a alguien que tenga allí un poblado, una ciudad o un barco. Se puede jugar antes de tirar los dados. Con tres jugadas se opta a la Gran Guardia.';
    if (t === 'cuadrilla') return 'Construye dos caminos, dos barcos o uno de cada sin pagar. Tienen que continuar lo que ya tienes, como siempre.';
  },
  veto: (M, t) => (t === 'guardia' && M.J.mar.nidos ? 'Todos tus barcos son ya de guerra.' : ''),
  siete: (M, j) => (!M.J.mar.nidos ? '' : j === M.yo ? ': robas una carta a quien quieras.' : `: ${M.J.jug[j].nombre} roba una carta a quien quiera.`),
  // ---------- marcador ----------
  vecino(P, j) { const J = P.J, p = J.jug[j], e = J.mar.esc; return e === 'telares' ? [['Talleres', p.telares.length], ['Telas', p.telas]] : e === 'nidos' ? [['De guerra', p.guerra.length], ['Barricadas', J.mar.nidos[j]?.b ?? 0]] : e === 'obras' ? [['Gran obra', p.obra ? `${solo(p.obra)}, ${p.nivel}` : '—']] : []; },
  columnas(P, j) { return [['Barcos', P.J.jug[j].barcos.length], ...MESA_MAR.vecino(P, j)]; },
  puntos(P, j) { const p = P.J.jug[j]; return [['Islas nuevas', p.islotes.length * P.J.mar.premio], ['Hallazgos', p.faros || 0], ['Telas', Math.floor((p.telas || 0) / 2)]]; },
  porque(P, g) { const J = P.J, p = J.jug[g]; if (J.mar.aldeas && P.puntos(g) < P.meta) return 'Solo quedan tres talleres con tela: gana quien más puntos tiene.'; if (p.nivel >= NIVELES_OBRA) return `Ha terminado ${GRAN[p.obra][0]}.`; if (p.nivel) return `Tiene la obra más avanzada y ${P.puntos(g)} puntos.`; if (J.mar.nidos) return `Ha tomado su nido y tiene ${P.puntos(g)} puntos.`; return ''; },
  consejo(M, a, donde) {
    const J = M.J, q = J.espera?.[0]?.que; return { barco: () => `Un barco aquí: ${donde('borde', a.e).toLowerCase()}.`, mueve: () => `Mueve un barco hasta aquí: ${donde('borde', a.e).toLowerCase()}.`, corsario: () => { M.sel?.cambia?.('corsario'); return `Lleva al corsario a ${donde('losa', a.h).toLowerCase()}.`; }, obra: () => (a.o && !J.jug[M.yo].obra ? `Elige ${GRAN[a.o][0]}: es gratis y ya es solo tuya.` : `Paga otro nivel de ${GRAN[J.jug[M.yo].obra][0]}.`), asalta: () => `Asalta tu nido: cae con ${dados(J.jug[M.yo].guerra.length)}.`, guardia: () => (J.mar.nidos ? 'Juega una Guardia y arma otro barco.' : ''),
      elige: () => (a.m ? `Elige ${M.pila(a.m)}.` : q === 'amarre' ? `Pon el muelle aquí: ${donde('borde', a.e).toLowerCase()}.` : q === 'botin' ? (a.tela ? 'Quítale un rollo de tela.' : 'Róbale una carta.') : q === 'mazo' ? `Toma la carta ${['del Taller', 'de la Lonja', 'del Concejo'][a.g]}.` : '') }[a.t]?.();
  },
  // ---------- lo que se cuenta ----------
  narra: {
    async barco(M, s, x) { await M.posa(s, x, s.vuelve ? ['Vuelves a poner tu barco en otro sitio.', 'vuelve a poner su barco en otro sitio.'] : null); },
    async mueve(M, s, x) { const seg = M.E.navega(s.j, s.de, s.e, () => M.toca('barco')); M.E.piezas(M.J, !x.pr); M.anota(M.dice(s.j, 'Mueves un barco.', 'mueve un barco.'), s.j); if (!x.pr) await x.espera(seg * 860 + 80); },
    async corsario(M, s, x) { M.hampa = -1; M.E.piezas(M.J, !x.pr); M.toca('ladron'); if (s.fuera) { M.anota(M.J.mar.nidos ? 'Ha caído el último nido: la flota se va mar adentro.' : 'El corsario se va mar adentro.', s.j); return x.pausa(850); } M.anota(M.dice(s.j, 'Mueves al corsario.', 'mueve al corsario.'), s.j); await x.pausa(950); },
    async islote(M, s, x) { M.toca('premio'); const t = M.dice(s.j, `Estrenas una isla: ${veces(s.n, 'punto')} más`, `estrena una isla: ${veces(s.n, 'punto')} más`); M.anota(t + '.', s.j); M.avisa(t, { j: s.j }); M.pinta(); await x.pausa(1100); },
    async descubre(M, s, x) { M.E.destapa(s.h, !x.pr); M.E.ponAnadidos(!x.pr); M.toca('niebla'); M.anota(M.dice(s.j, `Descubres ${s.tipo === 'mar' ? 'mar abierto' : M.terreno(s.h)}.`, `descubre ${s.tipo === 'mar' ? 'mar abierto' : M.terreno(s.h)}.`), s.j); await x.pausa(1000); },
    async premio(M, s, x) { M.E.ponAnadidos(!x.pr); M.E.luces(); M.toca('premio'); const t = M.dice(s.j, `En la orilla del islote encuentras ${hallazgo(M, s)}`, `encuentra ${hallazgo(M, s)} en un islote`); M.anota(t + '.', s.j); M.avisa(t, { j: s.j }); M.pinta(); await x.pausa(1300); },
    async amarre(M, s, x) { M.E.ponPuertos(!x.pr); M.toca('poblado'); const t = M.dice(s.j, `Colocas ${muelle(s.r)}`, `coloca ${muelle(s.r)}`); M.anota(t + '.', s.j); M.avisa(t, { j: s.j }); M.pinta(); await x.pausa(900); },
    async telar(M, s, x) { M.anota(M.dice(s.j, `Tu ruta llega al taller del ${s.n}.`, `llega al taller del ${s.n}.`), s.j); await x.pausa(300); },
    async tela(M, s, x) { M.E.ponAnadidos(!x.pr); M.toca('lana'); const n = taller(M.J, s.v)?.n; M.anota(M.dice(s.j, `Cobras 1 rollo de tela del taller del ${n}${s.reserva ? ', de la reserva' : s.quedan ? `. Le ${s.quedan === 1 ? 'queda 1' : `quedan ${s.quedan}`}` : ', el último'}.`, `cobra 1 rollo de tela${s.reserva ? ' de la reserva' : ''}.`), s.j); M.pinta(); await x.pausa(450); },
    async roboTela(M, s, x) { M.toca('lana'); const t = s.de === M.yo ? `${M.J.jug[s.j].nombre} te quita un rollo de tela` : M.dice(s.j, `Quitas un rollo de tela a ${M.nombre(s.de)}`, `quita un rollo de tela a ${M.nombre(s.de)}`); M.anota(t + '.', s.j); if (s.j === M.yo || s.de === M.yo) M.avisa(t, { j: s.j }); M.pinta(); await x.pausa(850); },
    async obra(M, s, x) { M.E.ponAnadidos(!x.pr); M.toca('premio'); const n = GRAN[s.o][0], t = !s.n ? M.dice(s.j, `Eliges ${n}: ya es solo cosa tuya`, `elige ${n}`) : s.n >= NIVELES_OBRA ? M.dice(s.j, `Terminas ${n}`, `termina ${n}`) : M.dice(s.j, `Subes ${n} al nivel ${s.n}`, `sube ${n} al nivel ${s.n}`); M.anota(t + '.', s.j); M.avisa(t, { j: s.j }); M.pinta(); await x.pausa(1100); },
    async armar(M, s, x) { M.E.revuelta = true; M.toca('barco'); const t = M.dice(s.j, `Armas un barco: ya tienes ${s.n} de guerra`, `arma un barco: ya tiene ${s.n} de guerra`); M.anota(t + '.', s.j); if (s.j === M.yo) M.avisa(t, { j: s.j }); M.pinta(); await x.pausa(650); },
    // La flota va losa a losa, para que se vea cuánto avanza
    async flota(M, s, x) { M.anota(`La flota avanza ${veces(s.d, 'paso')}.`); if (!x.pr && !M.E.calmado) for (const k of s.via) { M.E.flotaEn = k; M.E.ponAnadidos(); await x.pausa(s.d > 3 ? 230 : 300); } M.E.flotaEn = null; M.E.ponAnadidos(!x.pr); M.E.luces(); await x.pausa(250); },
    async incursion(M, s, x) {
      M.toca(s.r === 'pierde' ? 'ladron' : 'premio'); const L = suma(s.m || []), g = `${veces(s.f, 'barco')} de guerra contra ${s.d}`, t = s.r === 'gana' ? M.dice(s.j, `Rechazas a la flota (${g}): elige una carta`, `rechaza a la flota (${g}) y elige una carta`) : s.r === 'igual' ? M.dice(s.j, `La flota te ataca y no puede contigo (${g})`, `resiste a la flota (${g})`) : !L ? M.dice(s.j, `La flota te ataca (${g}), pero no llevas nada`, 'sufre a la flota, pero no lleva nada') : M.dice(s.j, `La flota (${g}) se lleva ${M.pila(s.m)}`, `pierde ${veces(L, 'carta')} contra la flota`);
      M.anota(t + '.', s.j); M.avisa(t, { j: s.j }); M.pinta(); await x.pausa(s.j === M.yo ? 1400 : 800);
    },
    async asalto(M, s, x) {
      M.avisa(M.dice(s.j, 'Asaltas tu nido', 'asalta su nido'), { j: s.j }); if (!x.pr) await M.rueda([s.d, M.J.dados?.[1] || 1], (k) => M.toca('dado', k), 1); M.E.piezas(M.J, !x.pr); M.toca(s.r === 'cae' || s.r === 'toma' ? 'premio' : 'no');
      const g = `sale un ${s.d} contra ${veces(s.f, 'barco')}`, t = s.r === 'toma' ? M.dice(s.j, `Tomas tu nido (${g}): ya es un poblado tuyo`, `toma su nido (${g})`) : s.r === 'cae' ? M.dice(s.j, `Cae una barricada (${g}): ${s.quedan === 1 ? 'queda 1' : `quedan ${s.quedan}`}`, `derriba una barricada (${g})`) : M.dice(s.j, `El nido aguanta (${g}) y pierdes ${veces(s.E.length, 'barco')}`, `falla el asalto (${g}) y pierde ${veces(s.E.length, 'barco')}`); M.anota(t + '.', s.j); M.avisa(t, { j: s.j }); M.pinta(); await x.pausa(1500);
    },
  },
  // ---------- qué hay en cada sitio ----------
  describe(M, tipo, id) {
    const J = M.J, R = J.mar; if (tipo === 'borde') {
      if (M.sel?.pieza !== 'barco' && M.sel?.pieza !== 'suelto') return M.P.tierra(id) ? undefined : 'En mar abierto'; const q = R.premios?.[id], a = [BORDE[id].a, BORDE[id].b].map((v) => taller(J, v)).find((t) => t && !J.jug[M.yo].telares.includes(t.v)), N = R.nidos?.[M.yo];
      return q ? `En la orilla de un islote, donde hay ${hallazgo(M, q)}` : a ? `Hasta ${cunde(a)}` : N?.e.includes(id) ? (id === N.e[N.e.length - 1] ? 'Hasta tu nido' : [BORDE[id].a, BORDE[id].b].includes(N.m) ? 'Junto a tu escala' : 'En tu ruta hacia el nido') : M.P.tierra(id) ? undefined : 'En mar abierto';
    }
    if (tipo !== 'losa') return; const t = J.hex[id].t; if (t !== 'mar') return;
    const d = [...new Set(HEX[id].e.map((e) => J.jug.findIndex((p) => p.barcos.includes(e))).filter((x) => x >= 0))]; return `En el mar: ${d.length ? 'con barcos de ' + lista(d.map((j) => (j === M.yo ? 'tu color' : J.jug[j].nombre))) : 'sin barcos cerca'}`;
  },
  // Se añade a la descripción de un cruce: lo que tiene de especial en este mapa
  anade(M, tipo, id) { const R = M.J.mar; if (tipo !== 'cruce') return ''; return R.estrecho?.includes(id) ? '. En el estrecho: sirve para el Acueducto' : R.yermo?.includes(id) ? '. Junto al desierto: sirve para los Jardines Altos' : R.nidos?.[M.yo]?.m === id ? '. Es la escala de tu ruta' : ''; },
};
