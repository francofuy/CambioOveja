// Lo que «Rumbo incierto» añade a la mesa: atarazanas, barcos, familias y tripulaciones, el viaje de cada barco al acabar de construir,
// los encargos del Consulado y el corsario que cada cual pone a su nombre.
import { rumbo, PISTA, BULTO, BODEGA, NAVES, FAMILIAS, TRIPULANTES, CUADRILLA, REMO, peso } from './rumbo.js';
import { pesca } from './caminos.js';
import { BORDE } from './mapas.js';
import { REC, LIMITE, suma } from './base.js';
import { h, icono, lista, dibujo } from './util.js';
import { EQUIPOS } from './paletas.js';
import { BARCO, SITIO, deSitio, DOBLE } from './anadidos-rumbo.js';
import { OFICIO_REALES, NARRA_REALES, NOMBRE, REAL, veces, mayus, arriba, jugada } from './mesa-caminos.js';

const ENCARGO = {
  calas: ['Las calas', 'Calas', 'calas', 'Lleva tripulaciones a las calas de contrabandistas. Con tres, vengan de quien vengan, la cala cae. Al acabar ese turno, quienes han ido cobran 2 reales y avanzan un paso. Después tira un dado cada cual y le suma sus tripulaciones: quien más saca avanza otro.'],
  almadraba: ['La almadraba', 'Almadraba', 'atun', 'Al navegar, el dado del mar puede traer un banco de atunes a un caladero descubierto. Un barco vacío sube el atún y lo entrega en el Consulado: cada uno es un paso.'],
  ambar: ['El ámbar', 'Ámbar', 'ambar', 'Deja una tripulación en una aldea: te da un cofre de ámbar y un favor para el resto de la partida. Cada cofre que entregas en el Consulado es un paso.'],
};
const UNA = { familia: 'una familia', tripulacion: 'una tripulación', atun: 'un atún', ambar: 'un cofre de ámbar' }, VARIAS = { tripulacion: 'tripulaciones', ambar: 'cofres de ámbar' };
const FAVOR = { viento: ['la aldea de los vientos', 'tus barcos dan 1 paso más en cada turno'], polvora4: ['la aldea de la pólvora', 'también echas al corsario con un 4'], polvora5: ['la aldea de la pólvora', 'también echas al corsario con un 5'], trueque: ['la aldea del trueque', 'una vez por turno cambias 1 carta por 1 real'] };
const cosas = (L) => lista([...new Set(L)].map((k) => { const n = L.filter((x) => x === k).length; return n > 1 ? `${n} ${VARIAS[k]}` : UNA[k]; }));
const puntosDe = (P, j, k) => PISTA[k][Math.min(P.J.rumbo.pista[k][j], PISTA[k].length - 1)], pasosDe = (P, j) => P.J.rumbo.encargos.reduce((s, k) => s + P.J.rumbo.pista[k][j], 0);
const suya = (M, j) => (j < 0 ? 'nadie' : j === M.yo ? 'ti' : M.J.jug[j].nombre);
// Sitios donde embarcar algo, con el nombre que les da la escena
const bodegas = (P, j, k) => rumbo.sitiosCarga(P, j, k).map((s) => { const L = s.v !== undefined ? P.J.jug[j].darsenas[s.v] : rumbo.nave(P, j, s.n).carga, i = BULTO[k] > 1 ? DOBLE : peso(L); return s.v !== undefined ? SITIO(1, s.v, i) : SITIO(2, j * 10 + s.n, i); });
const deBodega = (id) => { const { k, a } = deSitio(id); return k === 1 ? { v: a } : { n: a % 10 }; };
const EMBARCA = 'Embarca en una atarazana tuya, o en un barco que esté a su lado, si queda sitio.';
// Una lista de jugadas para elegir una: [dibujo, título, explicación, valor]
const pide = (M, titulo, texto, L) => new Promise((ok) => { let r = null; const d = M.hoja({ titulo, alCerrar: () => ok(r) }, texto ? h('p', { text: texto }) : null, h('div.jugadas', {}, L.map(([ic, t, x, v]) => jugada(ic, '', t, x, '', () => { M.toca('clic'); r = v; d.close(); })))); });

// Maneras de repartir la carga entre un barco y el muelle que tiene al lado
function repartos(P, j, x) {
  const v = rumbo.enCasa(P, j, x)[0]; if (v === undefined) return []; const D = P.J.jug[j].darsenas[v], T = [...x.carga, ...D], V = new Map(), clave = (L) => [...L].sort().join('+');
  for (let k = 0; k < 1 << T.length; k++) { const A = T.filter((_, i) => k >> i & 1), B = T.filter((_, i) => !(k >> i & 1)), c = clave(A); if (c !== clave(x.carga) && !V.has(c) && peso(A) <= BODEGA && peso(B) <= BODEGA) V.set(c, { t: 'estiba', n: x.id, v, bodega: A, muelle: B }); } return [...V.values()];
}
const queda = (a) => `${a.bodega.length ? `A bordo, ${cosas(a.bodega)}` : 'El barco, vacío'}; en el muelle, ${a.muelle.length ? cosas(a.muelle) : 'nada'}.`;
// Lo que puede hacer un barco sin moverse de donde está: [texto del botón, jugada o función que la pregunta]
function lances(M, j, x) {
  const P = M.P, J = M.J, R = J.rumbo, p = J.jug[j], m = rumbo.mov(P, x.id), n = x.id, L = [], uno = (O, f) => (O.length === 1 ? O[0] : f);
  const F = rumbo.fundables(P, j, x).map((v) => ({ t: 'funda', n, v })); if (F.length) L.push(['Fundar un poblado', uno(F, async () => { const v = await M.elige('cruce', F.map((a) => a.v), 'poblado', { texto: 'Elige dónde fundas el poblado', cancela: true, boton: 'Fundar aquí' }); return v === null ? null : { t: 'funda', n, v }; }), 'si']);
  if (rumbo.entregable(P, x)) L.push(['Entregar la carga', { t: 'entrega', n }, 'si']);
  const Q = rumbo.pescas(P, j, x); if (Q.length) L.push(['Subir el atún', { t: 'iza', n, h: Q[0] }, 'si']);
  const G = rumbo.desembarcos(P, j, x).flatMap((k) => { const A = R.aldeas[k], C = R.calas[k]; if (A) return [['tripulacion', `Hacer amistad con ${FAVOR[A.v][0]}`, `Sube a bordo un cofre de ámbar y, desde ahora, ${FAVOR[A.v][1]}.`, { t: 'desembarca', n, h: k }]]; const T = Math.min(x.carga.filter((c) => c === 'tripulacion').length, CUADRILLA - C.gente.length); return Array.from({ length: T }, (_, i) => [k, T - i]).map(([q, t]) => ['tripulacion', t > 1 ? `Dejar ${t} en la cala` : 'Dejar una en la cala', C.gente.length + t >= CUADRILLA ? 'La cala cae: se cobra cuando acabes el turno.' : `Hacen falta ${CUADRILLA} para limpiarla, y serán ${C.gente.length + t}.`, { t: 'desembarca', n, h: q, k: t }]); });
  if (G.length === 1) L.push([G[0][3].k ? 'Desembarcar en la cala' : 'Hacer amistad en la aldea', G[0][3], 'si']); else if (G.length) L.push(['Desembarcar', () => pide(M, 'Desembarcar', '', G), 'si']);
  const B = rumbo.recogidas(P, j, x); if (B.length) L.push(['Recoger tripulación', { t: 'recoge', n, h: B[0] }]);
  if (rumbo.retable(P, j, x)) L.push(['Plantar cara', { t: 'reta', n }]);
  const C = repartos(P, j, x); if (C.length) L.push([x.carga.length ? 'Cambiar la carga' : 'Cargar en el muelle', uno(C, () => pide(M, 'Carga y descarga', 'Elige cómo quedan el barco y el muelle.', C.map((a) => ['nave', a.bodega.length ? mayus(cosas(a.bodega)) : 'Nada a bordo', queda(a), a])))]);
  if (!m.fin && !m.lana && p.m[1] > 0) L.push(['Remar (1 de lana)', { t: 'rema', n }]);
  if (J.pesca) { if (rumbo.teme(P, j).length && !pesca.noRed(P, j, 2)) L.push(['Burlar al corsario (2 peces)', { t: 'red', k: 2 }]); if ((m.movido || m.fin) && !pesca.noRed(P, j, 7)) L.push(['Otro viaje (7 peces)', { t: 'red', k: 7, n }]); }
  return L;
}
const destinos = (P, j, x) => { const D = rumbo.alcance(P, j, x.id); return { D, E: [...D].filter(([, c]) => c.vale).map(([e]) => e) }; };
const vivos = (M, j) => M.J.jug[j].naves.filter((x) => destinos(M.P, j, x).E.length || lances(M, j, x).length);

export const MESA_RUMBO = {
  obras: {
    nave: { t: 'Barco', uno: 'un barco', v: ['Botas un barco.', 'bota un barco.'], tipo: 'borde', sitios: (P, j) => rumbo.sitiosNave(P, j), pide: 'Elige por qué lado sale el barco', boton: 'Botarlo aquí', hace: (e) => ({ t: 'nave', e }), no: `Un barco sale del agua que toca una atarazana tuya, y no puedes tener más de ${NAVES}.`, quedan: (P, j) => NAVES - P.J.jug[j].naves.length },
    tripulacion: { t: 'Tripulación', uno: 'una tripulación', v: ['Embarcas una tripulación.', 'embarca una tripulación.'], tipo: 'bodega', pago: 'tripula', sitios: (P, j) => bodegas(P, j, 'tripulacion'), pide: 'Elige dónde embarca la tripulación', boton: 'Embarcarla aquí', hace: (id) => ({ t: 'tripula', ...deBodega(id) }), no: EMBARCA, quedan: (P, j) => TRIPULANTES - rumbo.usadas(P, j, 'tripulacion') },
    familia: { t: 'Familia', uno: 'una familia', v: ['Embarcas una familia.', 'embarca una familia.'], tipo: 'bodega', sitios: (P, j) => bodegas(P, j, 'familia'), pide: 'Elige dónde embarca la familia', boton: 'Embarcarla aquí', hace: (id) => ({ t: 'familia', ...deBodega(id) }), no: 'Una familia ocupa un barco entero: hace falta una atarazana tuya, o un barco a su lado, sin nada dentro.', quedan: (P, j) => FAMILIAS - rumbo.usadas(P, j, 'familia') },
    atarazana: { t: 'Atarazana', uno: 'una atarazana', v: ['Conviertes un poblado en atarazana.', 'convierte un poblado en atarazana.'], tipo: 'cruce', sitios: (P, j) => rumbo.sitiosAtarazana(P, j), pide: 'Elige qué poblado se convierte en atarazana', boton: 'Convertir este', hace: (v) => ({ t: 'atarazana', v }), no: 'Una atarazana se levanta encima de un poblado tuyo que toque el agua.', quedan: (P, j) => LIMITE.ciudad - Object.keys(P.J.jug[j].darsenas).length },
  },
  quita: ['carta'],
  // Con «Murallas» no caben tantos letreros: lo que se embarca pasa a la fila de botones. Las ciudades solo existen con ella
  retoca(O) { const a = O.atarazana; delete O.atarazana; O.atarazana = a; if (O.alista) for (const k of ['familia', 'tripulacion', 'puente']) { if (O[k]) O[k] = { ...O[k], suelta: true }; } else delete O.ciudad; },
  terrenos: { mar: 'mar', niebla: 'lo desconocido', cala: 'cala de contrabandistas', filon: 'filón', aldea: 'aldea', atunes: 'caladero de atunes', consulado: 'Consulado del Mar' },
  marcador(M) { const L = M.J.rumbo.encargos, D = { rut: L.length ? ['gallardete', 'pasos en los encargos', (P, j) => pasosDe(P, j)] : ['familia', 'familias embarcadas', (P, j) => rumbo.usadas(P, j, 'familia')] }; return M.J.mur ? D : { des: ['real', 'reales', (P, j) => P.J.jug[j].plata], gua: ['nave', 'barcos', (P, j) => P.J.jug[j].naves.length], ...D }; },
  acaba: (M) => (M.J.jug[M.yo].naves.length ? ['Zarpar', 'zarpa'] : null),
  siete: (M, j) => (j === M.yo ? ': colocas a tu corsario.' : `: ${M.J.jug[j].nombre} coloca a su corsario.`),
  oficios(M) {
    const P = M.P, J = M.J, yo = M.yo, p = J.jug[yo], R = J.rumbo, no = M.noTurno('Podrás hacerlo en tu turno.'), L = [], n = rumbo.velocidad(P, yo), A = rumbo.amigo(P, yo, 'trueque').length;
    if (R.encargos.length) L.push({ k: 'encargos', ic: 'gallardete', t: R.encargos.length > 1 ? 'Encargos' : ENCARGO[R.encargos[0]][0], n: String(rumbo.puntos(P, yo)), voz: veces(rumbo.puntos(P, yo), 'punto'), abre: true, si: false, no: '', f: () => MESA_RUMBO.encargos(M) });
    L.push({ k: 'barcos', ic: 'nave', t: 'Barcos', n: `${n} pasos`, voz: `${veces(p.naves.length, 'barco')}, ${n} pasos por turno`, abre: true, si: false, no: '', f: () => MESA_RUMBO.barcos(M) });
    for (const [k, O] of Object.entries(M.obras)) if (O.suelta) L.push({ k, ic: k === 'puente' ? 'real' : k, t: O.t, n: '×' + O.quedan(P, yo), voz: `quedan ${O.quedan(P, yo)}`, coste: P.precio(yo, O.pago || k), no: no || M.motivo(k), f: () => M.obra(k) });
    if (A) L.push({ k: 'trueque', ic: 'ambar', t: 'Trueque', n: `${A - R.trueques} de ${A}`, no: no || (R.trueques >= A ? 'Ya has hecho el trueque de este turno.' : suma(p.m) ? '' : 'No tienes cartas que cambiar.'), f: async () => { const m = await M.recursos('Trueque en la aldea', 'Elige la carta que cambias por 1 real.', 1, (r, q) => p.m[r] >= q, false, p.m.length); if (m && M.manda) M.envia({ t: 'trueque', r: m.findIndex((x) => x) }); else M.descansa(); } });
    if (!J.rios) L.push(OFICIO_REALES(M)); return L;
  },

  // ---------- hojas ----------
  encargos(M) {
    const P = M.P, J = M.J, R = J.rumbo, G = J.jug.slice(0, P.n); M.hoja({ titulo: R.encargos.length > 1 ? 'Encargos del Consulado' : ENCARGO[R.encargos[0]][0], clase: 'ancha' }, h('div.misiones', {}, R.encargos.map((k) => {
      const de = R.lider[k]; return h('section.mision', {}, h('h3', {}, icono(ENCARGO[k][2]), ENCARGO[k][0]), h('p', { text: ENCARGO[k][3] }),
        h('ol.recorrido', {}, PISTA[k].map((v, i) => { const Q = G.filter((_, j) => Math.min(R.pista[k][j], PISTA[k].length - 1) === i); return h('li' + (Q.some((q) => q === J.jug[M.yo]) ? '.mio' : ''), { 'aria-label': `Paso ${i}, ${veces(v, 'punto')}${Q.length ? `: ${lista(Q.map((q) => (q === J.jug[M.yo] ? 'tú' : q.nombre)))}` : ''}` }, h('b', { text: String(v) }), h('span', {}, Q.map((q) => h('i.color', { estilo: { background: EQUIPOS[q.color].css } })))); })),
        h('p.nota', { text: de < 0 ? 'El gallardete es para quien dé el primer paso: 1 punto.' : `${de === M.yo ? 'Llevas tú el gallardete' : `Lleva el gallardete ${J.jug[de].nombre}`}: 1 punto, mientras nadie le adelante.` }));
    })), h('p.nota', { text: 'Cada casilla es un paso, y el número, los puntos que da llegar hasta ahí. En la última ya no se avanza más.' }));
  },
  // Mis barcos y lo que hay en cada muelle. Desde aquí se tira carga o se retira un barco
  barcos(M) {
    // También mientras se navega: entonces la jugada responde a la pregunta de adónde va el barco
    const P = M.P, J = M.J, p = J.jug[M.yo], navega = J.fase === 'salida' && J.turno === M.yo && !J.espera?.length && M.sel?.pieza === 'nave', no = navega ? '' : M.noTurno('x'), dos = (t, si, f) => { const b = h('button.chico', { text: t, on: { click: () => { if (!b.dataset.ya) { b.dataset.ya = '1'; b.textContent = si; b.classList.add('si'); return M.toca('clic'); } d.close(); if (navega) M.sel?.fin(f); else M.envia(f); } } }); return b; };
    const fuera = (L, o) => (no ? [] : [...new Set(L)].map((k) => dos(`Dejar ${UNA[k]}`, k === 'familia' || k === 'tripulacion' ? 'Sí, que vuelva a la reserva' : 'Sí, por la borda', { t: 'suelta', k, ...o })));
    const d = M.hoja({ titulo: 'Tus barcos', clase: 'ancha' }, h('p', { text: `Cada barco da ${rumbo.velocidad(P, M.yo)} pasos por turno, y ${REMO} más por 1 de lana. Se mueven cuando acabas de construir. A bordo cabe una familia, un atún o dos cosas pequeñas.` }),
      p.naves.map((x) => h('section.aparte', {}, icono('nave'), h('div', {}, h('p', {}, h('strong', { text: x.carga.length ? mayus(cosas(x.carga)) : 'Sin carga' }), `. ${M.sitio('borde', x.e)}.`), fuera(x.carga, { n: x.id }), no ? null : dos('Retirar el barco', 'Sí, retirarlo con su carga', { t: 'suelta', k: 'barco', n: x.id })))),
      Object.entries(p.darsenas).map(([v, L]) => h('section.aparte', {}, icono('ancla'), h('div', {}, h('p', {}, h('strong', { text: L.length ? mayus(cosas(L)) : 'Muelle vacío' }), `. Atarazana de ${lista(M.sitio('cruce', +v).split(':')[0].toLowerCase().split(/, | y /))}.`), fuera(L, { v: +v })))), p.naves.length ? null : h('p.nota', { text: 'Ahora no tienes ningún barco. Bota uno desde una atarazana.' }));
  },

  // ---------- decisiones ----------
  decide: {
    async grada(M, j) { return { t: 'elige', j, e: await M.elige('borde', rumbo.gradas(M.P, j), 'nave', { texto: 'Elige por dónde sale tu primer barco', nota: 'Lleva a bordo una familia, para fundar lejos de casa.', boton: 'Botarlo aquí' }) }; },
    async baliza(M, j, q) { return { t: 'elige', j, v: await M.elige('cruce', rumbo.balizas(M.P, q.gran), q.gran ? 'atarazana' : 'poblado', { j: q.k, texto: `Coloca ${q.gran ? 'la atarazana' : 'el poblado'} d${M.J.jug[q.k].nombre.replace(/^E/, 'e')}`, nota: 'Este barrio no juega: solo ocupa sitio. Ponlo donde menos te estorbe, o donde más estorbe a la otra persona.', boton: 'Ponerlo aquí' }) }; },
    async corsario(M, j, q) {
      const P = M.P, hx = await M.elige('losa', rumbo.sitiosCorsario(P, j), 'corsario', { texto: 'Coloca a tu corsario en el mar', nota: q.todos ? 'Robas a cada persona que tenga un barco a su lado.' : 'Los demás pagan 1 real por pasar a su lado, y robas a quien ya tenga un barco allí.', boton: 'Ponerlo aquí' }), V = rumbo.presas(P, j, hx);
      const de = V.length > 1 && !q.todos ? await M.persona('¿A quién le robas?', V, { nota: 'Una carta al azar o, si no tiene, 1 real.', dato: (p) => (suma(p.m) ? veces(suma(p.m), 'carta') : REAL(p.plata)) }) : V[0]; return { t: 'elige', j, h: hx, de };
    },
  },
  // Al acabar de construir, los barcos se mueven de uno en uno. M.timon: el que se está llevando
  fase: {
    async salida(M, j) {
      const P = M.P, J = M.J, V = vivos(M, j), otea = rumbo.oteable(P), fin = () => { M.timon = -1; return { t: 'fin' }; }; if (!V.length && (!otea || !J.jug[j].naves.length)) return fin(); const x = V.find((q) => q.id === M.timon) || V[0] || J.jug[j].naves[0]; M.timon = x.id;
      const m = rumbo.mov(P, x.id), { D, E } = destinos(P, j, x), L = lances(M, j, x); if (otea) L.push(['Dado del mar', { t: 'otea' }]); if (V.length > 1) L.push(['Otro barco', { otro: V[(V.indexOf(x) + 1) % V.length].id }]); M.lejos = { x, D };
      const lleva = x.carga.length ? `Lleva ${cosas(x.carga)}` : 'Va vacío', anda = E.length || !m.fin ? ` y le ${m.mp === 1 ? 'queda 1 paso' : `quedan ${m.mp} pasos`}` : ' y ya ha acabado su viaje', paga = [...D.values()].some((c) => c.paga), echa = L.some(([, a]) => a.t === 'reta');
      const atado = !E.length && !m.fin && m.mp > 0, nota = `${lleva}${atado ? '. Pasar junto al corsario cuesta 1 real, y no lo tienes' : anda}.${echa ? ` Si plantas cara al corsario, lo echas con ${lista(rumbo.acierta(P, j).map(String)).replace(/ y (\d)$/, ' o $1')}.` : paga ? ' Pasar junto al corsario cuesta 1 real.' : !m.movido && J.ronda < 4 * P.n && [...D.values()].some((c) => c.h >= 0) ? ' Al tocar lo desconocido lo descubre, y ahí acaba su viaje.' : ''}${otea ? (m.movido && !m.fin && m.mp > 0 ? ' Si tiras el dado del mar, este barco se queda aquí.' : ' El dado del mar puede traer atunes a un caladero.') : ''}`;
      const r = await M.elige('borde', E, 'nave', { de: BARCO(x.e, x.id), texto: E.length ? `Elige adónde va ${J.jug[j].naves.length > 1 ? 'este' : 'el'} barco` : atado ? 'Este barco no puede salir de aquí' : 'Este barco no va más lejos', nota, boton: 'Navegar aquí', sin: 'Terminar turno', mas: L }); M.lejos = null;
      if (r === null) return fin(); if (typeof r === 'number') return { t: 'boga', n: x.id, via: rumbo.via(D, r) }; if (typeof r === 'function') return r(); if (r.otro !== undefined) { M.timon = r.otro; return null; } return r;
    },
  },

  // ---------- marcador, consejos y descripciones ----------
  columnas(P, j) { const R = P.J.rumbo, p = P.J.jug[j]; return [['Barcos', p.naves.length], ...(P.J.rios ? [] : [['Reales', p.plata]]), ...R.encargos.map((k) => [ENCARGO[k][1], `${R.pista[k][j]}${R.lider[k] === j ? ' (+1)' : ''}`])]; },
  puntos(P, j) { const R = P.J.rumbo; return [...R.encargos.map((k) => [ENCARGO[k][0], puntosDe(P, j, k)]), ['Gallardetes', R.encargos.filter((k) => R.lider[k] === j).length]]; },
  // Qué espera a un barco en un borde
  describe(M, tipo, id) {
    const P = M.P, J = M.J, R = J.rumbo, j = M.yo; if (tipo === 'bodega') { const { k, a } = deSitio(id); return k === 1 ? `En el muelle de tu atarazana de ${M.sitio('cruce', a).split(':')[0].toLowerCase()}` : `A bordo de un barco: ${M.sitio('borde', rumbo.nave(P, j, a % 10).e).toLowerCase()}`; }
    if (tipo === 'losa' && M.sel?.pieza === 'corsario') { const V = rumbo.presas(P, j, id), B = R.bancos[id]?.hay; return `${mayus(M.terreno(id))}: ${V.length ? `robas a ${lista(V.map((i) => J.jug[i].nombre))}` : 'sin barcos de nadie a su lado'}${B ? ', y se van los atunes' : ''}`; }
    if (tipo === 'borde' && M.lejos && M.sel?.pieza === 'nave') {
      const { x, D } = M.lejos, c = D.get(id), y = { ...x, e: id }, L = []; if (!c) return; if (c.h >= 0) L.push('descubre una losa y acaba su viaje');
      for (const v of rumbo.fundables(P, j, y)) L.push(`puede fundar en ${M.sitio('cruce', v).toLowerCase().replace(' cada 36 tiradas', '')}`); for (const k of rumbo.desembarcos(P, j, y)) L.push(R.aldeas[k] ? `llega a ${FAVOR[R.aldeas[k].v][0]}` : `llega a una cala con ${R.calas[k].gente.length} de ${CUADRILLA} tripulaciones`);
      if (rumbo.recogidas(P, j, y).length) L.push('puede recoger a tu tripulación'); if (rumbo.pescas(P, j, y).length) L.push('puede subir un atún'); if (rumbo.entregable(P, y)) L.push('puede entregar su carga'); if (rumbo.enCasa(P, j, y).length) L.push('llega a tu atarazana'); if (c.paga) L.push('paga 1 real al corsario'); return `A ${veces(c.d, 'paso')}${L.length ? `: ${lista(L)}` : `. ${M.sitio('borde', id)}`}`;
    }
  },
  anade(M, tipo, id) { if (tipo !== 'cruce') return ''; const n = M.J.hex.flatMap((x, i) => (x.t === 'filon' && M.junta(id, i) ? [x.n] : [])); return n.length ? `, y 2 reales con ${lista(n.map((k) => `el ${k}`))}` : ''; },
  consejo(M, a, donde) {
    const P = M.P, J = M.J, yo = M.yo, R = J.rumbo, barco = (f) => { if (M.timon !== a.n && M.sel?.fin) { M.sel.fin({ otro: a.n }); if (f) setTimeout(f, 60); } else f?.(); }, embarca = (k) => { if (!M.sel) M.obra(k); const L = bodegas(P, yo, k), id = L.find((q) => { const b = deBodega(q); return b.v === a.v && b.n === a.n; }); return `Embarca ${UNA[k]} aquí: ${donde('bodega', id ?? L[0]).toLowerCase()}.`; };
    return {
      atarazana: () => `Convierte en atarazana el poblado de ${donde('cruce', a.v)}.`, nave: () => `Bota un barco aquí: ${donde('borde', a.e).toLowerCase()}.`, familia: () => embarca('familia'), tripula: () => embarca('tripulacion'), trueque: () => `Cambia 1 de ${NOMBRE(a.r)} por 1 real en la aldea amiga.`, compra: () => `Compra 1 de ${REC[a.r]} por 2 reales.`, vende: () => `Vende ${NOMBRE(a.doy)} por 1 real.`,
      suelta: () => (a.k === 'barco' ? 'Retira ese barco: ya no te hace falta.' : `Deja ${UNA[a.k]}: ahora no sirve de nada a bordo.`), boga: () => { const e = a.via[a.via.length - 1]; barco(() => donde('borde', e)); return `Lleva ${J.jug[yo].naves.length > 1 ? 'este' : 'el'} barco hasta el sitio marcado.`; }, rema: () => { barco(); return `Paga 1 de lana y rema: ${REMO} pasos más.`; }, estiba: () => { barco(); return `Cambia la carga en el muelle. ${queda(a)}`; },
      funda: () => { barco(); return `Funda un poblado: ${M.sitio('cruce', a.v).toLowerCase()}.`; }, desembarca: () => { barco(); return R.aldeas[a.h] ? `Haz amistad con ${FAVOR[R.aldeas[a.h].v][0]}.` : 'Desembarca a la tripulación en la cala.'; }, recoge: () => { barco(); return 'Recoge a tu tripulación: sirve para otro viaje.'; }, iza: () => { barco(); return 'Sube el atún a bordo.'; }, entrega: () => { barco(); return 'Entrega la carga en el Consulado.'; }, reta: () => { barco(); return 'Planta cara al corsario: no pierdes nada por probar.'; }, otea: () => 'Tira el dado del mar antes de mover: puede traer un banco de atunes.',
      fin: () => (J.fase === 'salida' ? 'Deja los barcos donde están y termina el turno.' : J.jug[yo].naves.length ? 'Guarda lo que tienes y zarpa.' : undefined), elige: () => ({ corsario: () => `Coloca a tu corsario aquí: ${donde('losa', a.h).toLowerCase()}.`, grada: () => `Tu primer barco, por aquí: ${donde('borde', a.e).toLowerCase()}.`, baliza: () => `Ponlo aquí: ${donde('cruce', a.v).toLowerCase()}.` })[J.espera?.[0]?.que]?.(),
    }[a.t]?.();
  },

  // ---------- lo que se cuenta ----------
  narra: {
    ...NARRA_REALES,
    async atarazana(M, s, x) { await M.posa(s, x, s.ini ? ['Levantas tu primera atarazana.', 'levanta su primera atarazana.'] : null); },
    async bota(M, s, x) { await M.posa({ ...s, t: 'nave' }, x, s.ini ? ['Tu primer barco espera junto a la atarazana, con una familia a bordo.', 'bota su primer barco, con una familia a bordo.'] : null); },
    async embarca(M, s, x) { await M.posa({ ...s, t: s.k }, x); },
    async cardumen(M, s, x) {
      if (!x.pr) await M.E.tira([s.d, M.J.dados?.[1] || 1], (k) => M.toca('dado', k), 1); const t = M.dice(s.j, `Tiras el dado del mar y sale un ${s.d}`, `tira el dado del mar y saca un ${s.d}`) + (s.h >= 0 ? ': entra un banco de atunes' : { tapado: ', de un caladero sin descubrir', lleno: ', de un caladero que ya tiene un banco', corsario: ', del caladero en el que está el corsario' }[s.por]);
      if (s.h >= 0) { M.E.ponAnadidos(!x.pr); M.toca('pez'); M.E.brilla([s.h]); } M.anota(t + '.', s.j); M.avisa(t, { j: s.j }); await x.pausa(s.h >= 0 ? 950 : 800);
    },
    async boga(M, s, x) { M.toca('boga'); const g = M.E.surca(s.j, s.n, s.de, s.via, () => {}); M.E.piezas(M.J, !x.pr); const t = M.sitio('borde', s.e); M.anota(M.dice(s.j, `Llevas un barco ${t === 'En mar abierto' ? 'mar adentro' : t.charAt(0).toLowerCase() + t.slice(1)}.`, `lleva un barco ${t === 'En mar abierto' ? 'mar adentro' : t.charAt(0).toLowerCase() + t.slice(1)}.`), s.j); if (!x.pr) await x.espera(g * 900 + 60); },
    async rema(M, s, x) { M.toca('boga'); M.anota(M.dice(s.j, `Pagas 1 de lana y remas: ${REMO} pasos más.`, `paga 1 de lana y rema ${REMO} pasos más.`), s.j); M.pinta(); await x.pausa(250); },
    async descubre(M, s, x) {
      M.E.destapa(s.h, !x.pr); M.E.piezas(M.J, !x.pr); M.toca('niebla'); const que = s.tipo === 'mar' ? 'mar abierto' : s.tipo === 'cala' ? 'una cala de contrabandistas' : s.tipo === 'aldea' ? FAVOR[s.v][0] : s.tipo === 'atunes' ? `un caladero de atunes, con ${s.d.length > 1 ? `el ${s.d[0]} y el ${s.d[1]}` : `el ${s.d[0]}`} en el dado` : M.terreno(s.h);
      const t = s.solo ? `La marea deja ver ${que}` : M.dice(s.j, `Descubres ${que}`, `descubre ${que}`); M.anota(t + '.', s.j); M.avisa(t, { j: s.j, nota: s.tipo === 'aldea' ? `Quien deje allí una tripulación se lleva un cofre de ámbar, y ${FAVOR[s.v][1].replace(/^tus/, 'sus').replace('echas', 'echa').replace('cambias', 'cambia')}.` : s.tipo === 'cala' ? 'Cae con tres tripulaciones. Mientras tanto, a su lado no se construye.' : '' }); await x.pausa(s.tipo === 'aldea' || s.tipo === 'cala' ? 1500 : 1000);
    },
    async encargo(M, s, x) { if (s.tope) return M.anota(M.dice(s.j, `Ya estás en la última casilla de «${ENCARGO[s.k][0]}».`, `ya está en la última casilla de «${ENCARGO[s.k][0]}».`), s.j); M.E.ponAnadidos(!x.pr); M.anota(M.dice(s.j, `Avanzas en «${ENCARGO[s.k][0]}»: paso ${s.n}${s.pts ? `, ${veces(s.pts, 'punto')} más` : ''}.`, `avanza en «${ENCARGO[s.k][0]}»: paso ${s.n}${s.pts ? `, ${veces(s.pts, 'punto')} más` : ''}.`), s.j); if (s.pts) M.toca('premio'); M.pinta(); await x.pausa(s.j === M.yo ? 450 : 200); },
    async gallardete(M, s, x) { M.E.ponAnadidos(!x.pr); M.toca('premio'); const t = M.dice(s.j, `Llevas el gallardete de «${ENCARGO[s.k][0]}»: 1 punto`, `se lleva el gallardete de «${ENCARGO[s.k][0]}»: 1 punto`); M.anota(t + '.', s.j); M.avisa(t, { j: s.j }); M.pinta(); await x.pausa(800); },
    async desembarca(M, s, x) { const cae = s.van >= CUADRILLA; M.E.piezas(M.J, !x.pr, (p) => M.toca(p.t)); const q = s.k > 1 ? `${s.k} tripulaciones` : 'una tripulación', t = M.dice(s.j, `Dejas ${q} en la cala`, `deja ${q} en una cala`); M.anota(t + (cae ? ': cae, y se cobra al acabar el turno.' : '.'), s.j); M.avisa(t, { j: s.j, nota: cae ? 'La cala cae. Se cobra al acabar el turno.' : `Van ${s.van} de ${CUADRILLA}.` }); M.pinta(); await x.pausa(900); },
    async limpia(M, s, x) {
      M.toca('premio'); M.E.cambiaLosa(s.h, !x.pr); M.E.piezas(M.J, !x.pr); const t = `La cala queda limpia: ahora es un filón de ${s.n}`, L = s.L.filter((i) => i !== M.yo).map((i) => M.J.jug[i].nombre), tu = s.L.includes(M.yo), por = `${mayus(lista([...(tu ? ['tú'] : []), ...L]))} ${tu ? (L.length ? 'cobráis 2 reales por persona y avanzáis' : 'cobras 2 reales y avanzas') : L.length > 1 ? 'cobran 2 reales por persona y avanzan' : 'cobra 2 reales y avanza'} un paso.`; M.anota(`${t}. ${por}`); M.avisa(t, { nota: por }); M.pinta(); await x.pausa(1500);
    },
    // Quién avanza otro paso: a solas no hace falta dado; si no, cada cual tira uno y le suma sus tripulaciones
    async capitan(M, s, x) {
      const saca = (q) => `un ${q.d}, más ${q.k > 1 ? `${q.k} tripulaciones` : '1 tripulación'}: ${q.d + q.k}`, yo = s.j === M.yo, F = s.tiros.at(-1), max = F && Math.max(...F.map((q) => q.d + q.k));
      for (const Q of s.tiros) for (const q of Q) { if (!x.pr) await M.E.tira([q.d, M.J.dados?.[1] || 1], (k) => M.toca('dado', k), 1); const t = M.dice(q.j, `Sacas ${saca(q)}`, `saca ${saca(q)}`); M.anota(t + '.', q.j); M.avisa(t, { j: q.j, nota: 'Quien más sume avanza otro paso.' }); await x.pausa(750); }
      const t = M.dice(s.j, 'Avanzas otro paso', 'avanza otro paso'), por = !F ? 'Nadie más ha ido a la cala.' : F.filter((q) => q.d + q.k === max).length > 1 ? 'En un empate cuenta quién ha puesto más gente.' : '', deja = `Una de ${yo ? 'tus' : 'sus'} tripulaciones vuelve a la reserva.`;
      M.toca('premio'); M.E.piezas(M.J, !x.pr); M.anota(`${t}. ${deja}`, s.j); M.avisa(t, { j: s.j, nota: `${por} ${deja}`.trim() }); M.pinta(); await x.pausa(1200);
    },
    async amistad(M, s, x) { M.E.piezas(M.J, !x.pr, (p) => M.toca(p.t)); M.toca('trato'); const t = M.dice(s.j, `Haces amistad con ${FAVOR[s.v][0]}`, `hace amistad con ${FAVOR[s.v][0]}`); M.anota(t + '.', s.j); M.avisa(t, { j: s.j, nota: s.j === M.yo ? `Desde ahora, ${FAVOR[s.v][1]}. Llevas a bordo un cofre de ámbar.` : '' }); M.pinta(); await x.pausa(s.j === M.yo ? 1500 : 900); },
    async recoge(M, s, x) { M.E.piezas(M.J, !x.pr, (p) => M.toca(p.t)); M.anota(M.dice(s.j, `Recoges ${s.k > 1 ? '2 tripulaciones' : 'una tripulación'}.`, `recoge ${s.k > 1 ? '2 tripulaciones' : 'una tripulación'}.`), s.j); M.pinta(); await x.pausa(500); },
    async iza(M, s, x) { M.E.piezas(M.J, !x.pr, (p) => M.toca(p.t)); M.toca('pez'); M.anota(M.dice(s.j, 'Subes un atún a bordo.', 'sube un atún a bordo.'), s.j); M.pinta(); await x.pausa(800); },
    async entregas(M, s, x) { M.E.piezas(M.J, !x.pr); M.toca('trato'); const t = M.dice(s.j, `Entregas ${cosas(s.L)}`, `entrega ${cosas(s.L)}`); M.anota(t + '.', s.j); M.avisa(t, { j: s.j }); M.pinta(); await x.pausa(850); },
    async estiba(M, s, x) { M.E.piezas(M.J, !x.pr, (p) => M.toca(p.t)); M.anota(M.dice(s.j, 'Cambias la carga en el muelle.', 'cambia la carga en el muelle.'), s.j); M.pinta(); await x.pausa(s.j === M.yo ? 350 : 500); },
    async funda(M, s, x) { await M.posa({ ...s, t: 'poblado' }, x, ['La familia desembarca y funda un poblado.', 'funda un poblado con la familia de su barco.']); M.pinta(); },
    async vara(M, s, x) { M.E.piezas(M.J, !x.pr); M.anota(M.dice(s.j, 'Retiras un barco.', 'retira un barco.'), s.j); M.pinta(); await x.pausa(500); },
    async suelta(M, s, x) { M.E.piezas(M.J, !x.pr); M.anota(M.dice(s.j, `Dejas ${UNA[s.k]}.`, `deja ${UNA[s.k]}.`), s.j); M.pinta(); await x.pausa(400); },
    async corsario(M, s, x) { M.E.piezas(M.J, !x.pr); M.toca('ladron'); const t = M.dice(s.j, 'Colocas a tu corsario', 'coloca a su corsario'); M.anota(`${t}: ${M.terreno(s.h)}.`, s.j); M.avisa(t, { j: s.j, nota: s.j === M.yo ? '' : 'Pasar a su lado te cuesta 1 real.' }); await x.pausa(950); },
    async espantada(M, s, x) { M.E.ponAnadidos(!x.pr); M.toca('pez'); M.anota('El corsario espanta a los atunes.'); await x.pausa(450); },
    async reta(M, s, x) {
      const de = s.a === undefined || s.a < 0 ? 'al corsario' : `al corsario de ${suya(M, s.a)}`; M.toca('canon'); if (!x.pr) await M.E.tira([s.d, M.J.dados?.[1] || 1], (k) => M.toca('dado', k), 1); M.E.piezas(M.J, !x.pr); M.toca(s.ok ? 'premio' : 'no');
      const t = s.ok ? M.dice(s.j, `Sale un ${s.d}: echas ${de}`, `saca un ${s.d} y echa ${de}`) : M.dice(s.j, `Sale un ${s.d}: el corsario no se mueve`, `saca un ${s.d}: el corsario no se mueve`); M.anota(t + '.', s.j); M.avisa(t, { j: s.j }); M.pinta(); await x.pausa(1100);
    },
  },
};
