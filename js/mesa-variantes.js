// Lo que las variantes añaden a la mesa: Señorío del muelle, almanaque y mesa para dos
import { dos, enMuelles } from './variantes.js';
import { REC, COSTE, suma } from './base.js';
import { h } from './util.js';
import { jugada, veces } from './mesa-caminos.js';

const FICHAS = (n) => veces(n, 'ficha');

// ---------- Señorío del muelle ----------
const MUELLES = {
  columnas: (P, j) => [['Muelles', enMuelles(P, j) + (P.J.muelle === j ? ' (+2)' : '')]], puntos: (P, j) => [['Señorío del muelle', P.J.muelle === j ? 2 : 0]],
  narra: { async muelle(M, s, x) { M.E.ponAnadidos(!x.pr); if (s.j < 0) { M.anota('El Señorío del muelle se queda sin dueño.'); return; } M.toca('premio'); const t = M.dice(s.j, `Mandas en los puertos: 2 puntos`, `manda en los puertos: 2 puntos`); M.anota(`${t}. ${s.j === M.yo ? 'Tienes' : 'Tiene'} ${s.n} en muelles.`, s.j); M.avisa(t, { j: s.j, nota: 'Señorío del muelle' }); M.pinta(); await x.pausa(1200); } },
};

// ---------- el almanaque ----------
export const PAGINA = {
  brotes: ['Brotes tiernos', 'Cada cual toma del banco el recurso que quiera.'], pulso: ['Un pulso', 'Quien tiene la Gran Guardia roba una carta a quien quiera. Si no es de nadie, quien más guardias haya jugado.'], tregua: ['Tregua', 'El ladrón vuelve a su refugio.'], alarde: ['Alarde', 'Quien más guardias ha jugado toma del banco 1 recurso.'], peaje: ['Peaje', 'Quien tiene la Gran Ruta roba una carta a quien quiera.'],
  fiebre: ['Fiebre', 'Con esta página las ciudades dan solo 1 carta.'], temblor: ['Temblor', 'A cada cual se le cae un camino. Hasta que lo levante no podrá hacer otros ni fundar en sus puntas.'], vecinos: ['Buenos vecinos', 'Cada cual regala una carta a quien juega después.'], ladron: ['Ronda el ladrón', 'Quien tenga demasiadas cartas devuelve la mitad.'], calma: ['Mar en calma', 'Quien más edificios tiene en puertos toma del banco 1 recurso.'], auxilio: ['Echar una mano', 'Quien va por delante regala una carta a quien vaya por detrás.'],
};
// Con guardias de verdad en el tablero no hay Gran Guardia: el pulso lo gana la fuerza
const pagina = ({ J }, c) => { const mas = J.mur ? 'Quien más suma con sus guardias despiertos' : 'Quien más mastines tiene'; return (J.mur || J.asalto) && c === 'pulso' ? [PAGINA.pulso[0], `${mas}, si nadie le iguala, roba una carta a quien quiera.`] : (J.mur || J.asalto) && c === 'alarde' ? [PAGINA.alarde[0], `${mas} toma del banco 1 recurso.`] : PAGINA[c]; };
const SUCESOS = {
  oficios(M) { const p = M.J.jug[M.yo]; if (!(p.rota >= 0)) return []; const f = COSTE.camino.map((n, r) => Math.max(0, n - p.m[r])); return [{ k: 'repara', ic: 'camino_' + p.color, t: 'Levantar el camino', coste: COSTE.camino, mal: true, no: M.noTurno('Podrás levantarlo en tu turno.') || (suma(f) ? `Te falta ${M.pila(f)}.` : ''), f: () => M.envia({ t: 'repara' }) }]; },
  decide: {
    async hurto(M, j) { const J = M.J, L = M.P.enOrden().filter((i) => i !== j && suma(J.jug[i].m)), de = L.length > 1 ? await M.persona(`${PAGINA[J.alma.carta[1]]?.[0] || 'Una página a tu favor'}: ¿a quién le robas una carta?`, L) : L[0]; return { t: 'elige', j, de }; },
    async temblor(M, j) { const L = M.J.jug[j].caminos, e = L.length > 1 ? await M.elige('borde', [...L], 'este', { texto: 'Temblor: elige qué camino tuyo se cae', nota: 'Sigue siendo tuyo. Levantarlo cuesta lo mismo que uno nuevo. Hasta entonces no podrás hacer otros ni fundar en sus puntas.', boton: 'Que caiga este' }) : L[0]; return { t: 'elige', j, e }; },
    async regala(M, j, q) {
      const J = M.J, p = J.jug[j], a = q.a.length > 1 ? await M.persona('¿A quién le regalas una carta?', q.a) : q.a[0], L = p.m.map((n, r) => (n ? r : -1)).filter((r) => r >= 0); if (L.length === 1) return { t: 'elige', j, r: L[0], a };
      const m = await M.recursos(PAGINA[J.alma.carta[1]]?.[0] || 'Un regalo', `Elige qué carta le regalas a ${J.jug[a].nombre}.`, 1, (i, n) => p.m[i] >= n, true, p.m.length); return m && { t: 'elige', j, r: m.findIndex((n) => n), a };
    },
  },
  anade(M, tipo, id) { if (tipo !== 'borde') return ''; const j = M.J.jug.findIndex((p) => p.rota === id); return j < 0 ? '' : ', con un camino caído'; },
  consejo(M, a, donde) { const J = M.J, q = J.espera?.[0]; if (a.t === 'repara') return 'Levanta el camino que se cayó.'; if (a.t !== 'elige') return; return { hurto: () => `Róbale a ${J.jug[a.de].nombre}.`, temblor: () => `Deja caer este: ${donde('borde', a.e).toLowerCase()}.`, regala: () => `Regala 1 de ${[...REC, 'papel', 'paño', 'moneda'][a.r]} a ${J.jug[a.a].nombre}.` }[q?.que]?.(); },
  narra: {
    async pagina(M, s, x) {
      M.toca('pagina'); if (s.nuevo) M.anota('El almanaque está recién barajado.'); const T = pagina(M, s.c); if (T) M.anota(`${T[0]}: ${T[1]}`); if (x.pr || (!T && M.J.mur)) return;
      const c = h('div.ensena.hoja-almanaque', { role: 'status' }, h('div.pagina-dia', {}, h('b', { text: s.n }), T ? h('strong', { text: T[0] }) : null, T ? h('p', { text: T[1] }) : null)); M.raiz.append(c); await x.espera(T ? (x.rap ? 1500 : 2600) : x.rap ? 450 : 850); c.classList.add('sale'); setTimeout(() => c.remove(), 260);
    },
    async cae(M, s, x) { M.E.ponAnadidos(!x.pr); M.toca('muralla'); M.anota(M.dice(s.j, `Se cae tu camino: ${M.sitio('borde', s.e).toLowerCase()}.`, 'pierde un camino con el temblor.'), s.j); M.pinta(); await x.pausa(500); },
    async repara(M, s, x) { M.E.ponAnadidos(!x.pr); M.toca('camino'); M.anota(M.dice(s.j, 'Levantas el camino caído.', 'levanta su camino caído.'), s.j); M.pinta(); await x.pausa(500); },
  },
};

// ---------- mesa para dos ----------
const barrio = (M, k) => M.J.jug[k].nombre.replace('El ', 'el ');   // «El barrio de arriba», dentro de una frase
const PIEZA = { camino: ['camino', 'un camino'], poblado: ['poblado', 'un poblado'], guardia: ['alista', 'un guardia'] };
const DOS = {
  oficios(M) { const P = M.P, J = M.J, p = J.jug[M.yo], no = M.noTurno(' '); if (J.pesca) return []; return [{ k: 'favores', ic: 'favor', t: 'Favores', n: String(p.fichas), voz: FICHAS(p.fichas), abre: true, si: J.turno === M.yo && !!M.manda && dos.puede(P, M.yo) && (suma(J.jug[dos.otroJ(P, M.yo)].m) > 0 || dos.despejable(P)), no: '', f: () => DOS.favores(M) }]; },
  favores(M) {
    const P = M.P, J = M.J, yo = M.yo, p = J.jug[yo], o = dos.otroJ(P, yo), q = J.jug[o], c = dos.coste(P, yo), mio = J.turno === yo && !!M.manda, no = mio && dos.aTiempo(P) ? '' : M.noTurno('Podrás pedir favores en tu turno.'), una = suma(q.m.slice(0, 5)) === 1, ya = mio && J.favor === J.ronda ? 'Ya has pedido un favor en este turno.' : '', echado = mio && J.licencia === J.ronda ? 'Ya has licenciado a alguien en este turno.' : '', caro = (n) => (p.fichas < n ? `Te ${n - p.fichas === 1 ? 'falta' : 'faltan'} ${FICHAS(n - p.fichas)}.` : ''), nada = (m) => (suma(m) ? '' : `${q.nombre} no tiene cartas.`), va = (a) => () => { d.close(); M.envia(a); };
    const echa = J.asalto ? ['Un lobo menos', 'Cambias de losa a un lobo.', 'No hay lobos en la costa.'] : J.carretas ? ['Camino despejado', 'Llevas un lobo a un borde sin camino.', ''] : ['Que se vaya el ladrón', `${P.refugio() < 0 ? 'Sale del tablero' : 'Vuelve a su refugio'} y deja libre su terreno.`, J.mur && !J.mur.ataques ? 'Hasta el primer asalto de los lobos, el ladrón no se mueve.' : P.refugio() < 0 ? 'El ladrón no está en el tablero.' : 'El ladrón ya está en su refugio.'], nidos = !!J.mar?.nidos;
    const filas = [jugada('favor', c, 'Cambio forzoso', una ? `Tomas la única carta de ${q.nombre} y le devuelves 2, las que quieras.` : `Tomas 2 cartas al azar de ${q.nombre} y le devuelves las 2 que quieras.`, ya || no || caro(c) || nada(q.m.slice(0, 5)), va({ t: 'forzoso' }), 'forzoso'), J.mur ? jugada('favor', 2 * c, 'Cambio forzoso con géneros', 'Igual, pero también entran el papel, el paño y la moneda.', ya || no || caro(2 * c) || nada(q.m), va({ t: 'forzoso', g: true }), 'forzoso_g') : null, nidos && !J.asalto ? null : jugada('favor', c, echa[0], echa[1], ya || no || caro(c) || (dos.despejable(P) ? '' : echa[2]), va({ t: 'despeja' }), 'despeja'),
      (J.asalto || nidos) && !J.mur ? null : J.mur ? jugada('carnero', '', 'Licenciar a un guardia', 'Vuelve a tu isla y recibes tantas fichas como su nivel. Una vez por turno.', echado || no || (p.tropa.length ? '' : 'No tienes guardias.'), () => { d.close(); DOS.licencia(M); }, 'licencia') : jugada('guardia', '', 'Licenciar a una Guardia', 'Retiras una Guardia ya jugada y recibes 2 fichas. Una vez por turno.', echado || no || (p.guardias ? '' : 'Aún no has jugado ninguna Guardia.'), va({ t: 'licencia' }), 'licencia')];
    const d = M.hoja({ titulo: 'Fichas de favor', clase: 'ancha' }, h('p', { text: `Tienes ${FICHAS(p.fichas)} y ${q.nombre} tiene ${q.fichas}. ${c > 1 ? 'Como vas por delante, cada favor te cuesta 2.' : 'Cada favor te cuesta 1.'} Solo puedes pedir uno por turno, antes de tirar o cuando construyes. Ganas fichas al levantar un poblado ${['junto al mar (1)', J.hex.some((x) => x.t === 'desierto') ? 'junto al desierto (2)' : '', J.rios ? 'junto a la marisma (2)' : '', J.carretas ? 'junto a la feria, la quesería o el batán (1)' : ''].filter(Boolean).join(' o ')}.` }), h('div.jugadas', {}, filas));
  },
  async licencia(M) { const L = M.J.jug[M.yo].tropa.map((g) => g.v), v = L.length > 1 ? await M.elige(M.J.asalto ? 'borde' : 'cruce', L, 'guardia', { texto: 'Elige qué guardia vuelve a tu isla', cancela: true, boton: 'Licenciar a este' }) : L[0]; if (v === null || !M.manda) return M.descansa(); M.envia({ t: 'licencia', v }); },
  decide: {
    // Lo que trae para un barrio neutral cada pieza propia: se elige barrio y sitio
    async neutral(M, j, q) {
      const S = dos.sitios(M.P, q.pieza), K = [...new Set(S.map((s) => s.k))], [pieza, un] = PIEZA[q.pieza], tipo = q.pieza === 'camino' || (q.pieza === 'guardia' && M.J.asalto) ? 'borde' : 'cruce', alt = Object.fromEntries(K.map((k) => { const n = barrio(M, k); return ['n' + k, { pieza, j: k, ids: S.filter((s) => s.k === k).map((s) => s.x), texto: `Coloca ${un} d${n}`, nota: 'Donde menos te estorbe, o donde más estorbe a la otra persona.', t: `Mejor uno d${n}` }]; })), c = 'n' + K[0];
      const x = await M.elige(tipo, alt[c].ids, pieza, { ...alt[c], alt, clave: c, boton: 'Ponerlo aquí' }); return { t: 'elige', j, k: +M.hecha.slice(1), x };
    },
    async devuelve(M, j, q) { const p = M.J.jug[j], n = q.n, base = (m) => suma(m.slice(0, 5)), m = await M.recursos('Cambio forzoso', `${q.toma < n ? `${M.J.jug[q.a].nombre} solo tenía 1 carta, y ya es tuya` : `Has tomado ${veces(n, 'carta')}`}. Elige ${n === 1 ? 'cuál' : `qué ${n}`} le devuelves.`, n, (i, k) => p.m[i] >= k && (q.g || i < 5 || base(p.m) < n), true, p.m.length); return m && { t: 'elige', j, m }; },
  },
  consejo(M, a, donde) {
    const J = M.J, q = J.espera?.[0]; if (a.t === 'elige' && q?.que === 'neutral') { M.sel?.cambia?.('n' + a.k); return `Uno d${barrio(M, a.k)}, aquí: ${donde(q.pieza === 'camino' ? 'borde' : 'cruce', a.x).toLowerCase()}.`; } if (a.t === 'elige' && q?.que === 'devuelve') return `Devuelve ${M.pila(a.m)}.`;
    return { forzoso: () => 'Usa una ficha de favor para cambiar 2 cartas a la fuerza.', despeja: () => (J.asalto || J.carretas ? 'Usa una ficha de favor para apartar a un lobo.' : 'Usa una ficha de favor para que se vaya el ladrón.'), licencia: () => `Licencia a ${J.mur ? 'un guardia' : 'una Guardia'} y recibe fichas.` }[a.t]?.();
  },
  narra: {
    async fichas(M, s, x) { M.E.ponAnadidos(!x.pr); M.toca('trato'); M.anota(M.dice(s.j, `Recibes ${FICHAS(s.n)} de favor${s.por === 'licencia' ? ' por la licencia' : ''}.`, `recibe ${FICHAS(s.n)} de favor.`), s.j); M.pinta(); await x.pausa(450); },
    async favor(M, s, x) { M.E.ponAnadidos(!x.pr); M.toca('trato'); const J = M.J, q = s.k === 'forzoso' ? 'cambiar 2 cartas a la fuerza' : J.asalto || J.carretas ? 'apartar a un lobo' : 'echar al ladrón', t = M.dice(s.j, `Gastas ${FICHAS(s.n)} para ${q}`, `gasta ${FICHAS(s.n)} para ${q}`); M.anota(t + '.', s.j); if (s.j !== M.yo) M.avisa(t, { j: s.j }); M.pinta(); await x.pausa(s.j === M.yo ? 250 : 900); },
  },
};
export const MESAS_VARIANTES = { muelles: MUELLES, sucesos: SUCESOS, dos: DOS };
