// Un movimiento por ejercicio. Direcciones de brazo: [afuera, arriba, adelante] respecto del torso.
// Objetivos (T, F): posición en metros [afuera, altura, adelante].
const D = (u, f) => ({ u, f }), T = (x, y, z, polo) => ({ t: [x, y, z], polo }), F = (x = .13, y = .08, z = 0, polo) => ({ t: [x, y, z], polo });
const PIERNA = (u, f, pie) => ({ u, f, pie });
const hang = D([.16, -1, 0], [.08, -1, .08]), bajo = D([.05, -1, .14], [0, -1, .2]), guardia = D([.25, -1, .2], [-.3, .9, .5]);
const P = o => ({ hip: [0, .945, 0], a: hang, l: F(), ...o });
export const EXTRA = {};
export const MOV = {};
const m = (nombre, c, A, B, o = {}) => { MOV[nombre] = { c, A: P(A), B: P(B), ...o } };
const c = (nombre, texto, ciclo, o = {}) => { MOV[nombre] = { c: texto, ciclo, ...o } };

/* ---------- posturas base ---------- */
const suelo = -90;
// cuerpo en línea apoyado en los pies: hombros a la altura ys, pies a la altura yf
function linea(ys, yf = .12, zf = -.75) {
  const s = Math.asin(Math.max(-1, Math.min(1, (ys - yf) / 1.38))), co = Math.cos(s);
  return { hip: [0, yf + .87 * Math.sin(s), zf + .87 * co], p: 90 - s * 180 / Math.PI, l: { t: [.11, yf, zf], polo: [0, -1, .2], pie: [0, -1, .25] }, zs: zf + 1.38 * co };
}
const flexion = (o = {}) => {
  const { manoY = .035, pieY = .12, ancho = .26, arriba = .6, bajada = .42 } = o, a = linea(manoY + arriba - .03, pieY), b = linea(manoY + arriba - bajada, pieY), z = a.zs - .01;
  return [{ ...a, a: T(ancho, manoY, z, [.7, 0, -1]) }, { ...b, a: T(ancho, manoY, z, [.7, .2, -1]) }];
};
const sentado = (o = {}) => ({ hip: [0, .54, 0], l: F(.16, .08, .42), ...o });
const banca = (o = {}) => ({ hip: [0, .57, .2], p: -90, l: F(.3, .08, .62, [.4, 1, .3]), ...o });
const inclinado = (o = {}) => ({ hip: [0, .55, .12], p: -48, l: F(.28, .08, .55, [.3, .4, 1]), ...o });
const eqBanca = [['banco', .46, -.62, .34]];
const eqInclinado = [['banco', .455, -.02, .36], ['respaldo', [0, .418, .018], [0, .958, -.582]]];
const eqAsiento = [['banco', .45, -.2, .14]];
const respaldo = ['respaldo', [0, .5, -.17], [0, 1.12, -.17]];
const acostado = (o = {}) => ({ hip: [0, .13, 0], p: -90, a: D([.3, -1, 0], [.15, -1, 0]), l: F(.14, .08, .45, [0, 1, 0]), ...o });
const sentadilla = (o = {}) => ({ hip: [0, .52, -.22], p: 36, l: F(.18, .08, .02, [.35, 0, 1]), ...o });
const bisagra = (o = {}) => ({ hip: [0, .86, -.27], p: 78, l: F(.13, .08, 0), cab: -30, ...o });
const inclinadoRemo = (o = {}) => ({ hip: [0, .8, -.2], p: 58, l: F(.16, .08, .02), cab: -25, ...o });

/* ---------- pecho ---------- */
m('Press de banca plano con barra', 'Baja la barra al pecho y empuja', banca({ a: D([.45, 0, 1], [0, 0, 1]) }), banca({ a: D([1, -.5, -.05], [-.05, .05, 1]) }), { eq: [...eqBanca, ['rack', -.56, .98], 'barra'] });
m('Press de banca inclinado con mancuernas', 'Empuja en diagonal desde el pecho', inclinado({ a: D([.95, -.5, .1], [.05, .7, .72]) }), inclinado({ a: D([.25, .65, .75], [-.12, .72, .68]) }), { eq: [...eqInclinado, 'mancuernas'] });
m('Press de banca declinado en máquina', 'Empuja hacia abajo y al frente', { hip: [0, .66, .2], p: -108, a: D([1, -.3, .05], [0, -.25, 1]), l: F(.25, .3, .72, [0, 1, .3]) }, { hip: [0, .66, .2], p: -108, a: D([.3, .2, 1], [-.08, -.2, 1]), l: F(.25, .3, .72, [0, 1, .3]) }, { eq: [['respaldo', [0, .478, .27], [0, .283, -.53]], ['palanca', [.62, .5, -.55]], ['rodillo', 'muslo', [0, -.19, .05]]] });
m('Press en máquina convergente de pecho', 'Empuja juntando las manos al frente', sentado({ a: D([1, -.55, -.1], [.1, .05, 1]) }), sentado({ a: D([.2, -.15, 1], [-.35, .05, 1]) }), { eq: [...eqAsiento, respaldo, ['palanca', [.55, 1.55, -.25]]] });
m('Aperturas en máquina contractora (Peck Deck)', 'Junta los brazos delante del pecho', sentado({ a: D([1, -.05, -.05], [0, .15, 1]) }), sentado({ a: D([.15, -.1, 1], [-.35, .15, .9]) }), { eq: [...eqAsiento, respaldo, ['palanca', [.38, 1.6, -.1]]], elev: 22 });
m('Cruces en polea alta a media altura', 'Junta las manos frente al pecho', { p: 12, a: D([1, .25, -.1], [.75, .1, .6]), l: F(.14, .08, .15), lD: F(.14, .08, -.25) }, { p: 12, a: D([.2, -.35, .92], [-.45, -.2, .85]), l: F(.14, .08, .15), lD: F(.14, .08, -.25) }, { eq: [['polea', [1.05, 2.0, -.25], 'doble']] });
m('Cruces en polea baja al frente', 'Sube las manos desde abajo hasta el pecho', { p: 8, a: D([.7, -.75, -.15], [.55, -.8, .2]) }, { p: 8, a: D([.1, -.15, 1], [-.35, .35, .85]) }, { eq: [['polea', [1.05, .25, -.25], 'doble']] });
m('Press en banca con mancuernas en agarre neutro', 'Palmas enfrentadas: baja y empuja', banca({ a: D([.2, 0, 1], [0, 0, 1]) }), banca({ a: D([.45, -.85, -.15], [-.05, .15, 1]) }), { eq: [...eqBanca, 'mancuernasNeutro'] });
m('Fondos en paralelas inclinados hacia adelante', 'Baja inclinando el pecho y empuja', { hip: [0, .98, -.2], p: 32, a: T(.3, 1.16, .02, [.4, 0, -1]), l: PIERNA([0, -1, -.1], [0, -.35, -.9]) }, { hip: [0, .72, -.28], p: 48, a: T(.3, 1.16, .02, [.7, .3, -1]), l: PIERNA([0, -1, .1], [0, -.2, -1]) }, { eq: [['paralelas', 1.15, .3]] });
m('Flexiones de brazos (push-ups) estándar', 'Baja el pecho con el cuerpo en línea', ...flexion());
{ const [a, b] = flexion({ pieY: .58, manoY: .035, bajada: .4 }); m('Flexiones declinadas con pies elevados', 'Pies sobre el banco: baja y empuja', a, b, { eq: [['caja', [0, .23, -.82], [.6, .46, .3]]] }) }
m('Press inclinado en smith machine', 'La barra sube por guías en línea recta', inclinado({ a: T(.34, 1.45, -.18, [1, -.6, .2]) }), inclinado({ a: T(.34, 1.02, -.18, [1, -.6, .3]) }), { eq: [...eqInclinado, ['smith', -.18], 'barra'] });

/* ---------- espalda ---------- */
const colgado = (y, o = {}) => ({ hip: [0, y, 0], a: T(.42, 2.12, 0, [1, -.5, 0]), l: PIERNA([0, -1, .1], [0, -.7, -.7]), ...o });
m('Dominadas pronas estrictas', 'Sube hasta pasar el mentón sobre la barra', colgado(1.07, { hip: [0, 1.07, -.03] }), colgado(1.47, { p: -13, hip: [0, 1.47, -.03] }), { eq: [['barraFija', 2.12, 0]] });
const jalon = (o = {}) => sentado({ p: -10, ...o });
const eqJalon = [...eqAsiento, ['rodillo', 'muslo', [0, .12, 0]]];
m('Jalón al pecho en polea alta con agarre amplio', 'Agarre ancho: lleva la barra al pecho', jalon({ p: -12, a: D([.6, 1, .15], [.35, 1, .15]) }), jalon({ p: -19, a: D([.9, -.5, .32], [-.16, 1, .36]) }), { eq: [...eqJalon, ['polea', [0, 2.15, -.06], 'barra', .92]] });
m('Jalón al pecho con agarre neutro cerrado', 'Manos juntas: codos pegados al cuerpo', jalon({ a: D([.05, .95, .35], [-.15, 1, .2]) }), jalon({ a: D([.25, -.9, .15], [-.45, .75, .6]) }), { eq: [...eqJalon, ['polea', [0, 2.15, .5]]] });
{ const o = { p: 82, hip: [0, .72, -.28] };
m('Remo con barra inclinado (Pendlay / pronado)', 'Lleva la barra desde el suelo al abdomen', inclinadoRemo({ ...o, a: T(.26, .25, .3, [.6, .3, -.7]) }), inclinadoRemo({ ...o, a: T(.27, .59, .1, [.6, .7, -.5]) }), { eq: ['barra'] }) }
{ const base = { hip: [0, .87, -.22], p: 82, cab: -20, aD: T(.19, .475, .42, [.3, 0, -1]), l: F(.22, .08, -.28), lD: F(.13, .505, -.66, [0, -1, .2]) };
m('Remo con mancuerna a una mano apoyado en banca', 'Tira el codo hacia atrás, sin girar', { ...base, aI: D([.12, -.1, 1], [.04, -.1, 1]) }, { ...base, aI: D([.3, -.74, -.6], [.03, -.14, .99]) }, { eq: [['banco', .4, -.74, .52, -.19], 'mancuernaI'] }) }
const remoSentado = (o = {}) => sentado({ l: F(.14, .28, .72, [0, 1, 0]), ...o });
m('Remo en polea baja sentado con triángulo', 'Lleva el triángulo al abdomen', remoSentado({ p: 18, a: D([.05, -.25, 1], [-.2, -.2, 1]) }), remoSentado({ p: -6, a: D([.3, -.8, -.5], [-.3, -.02, 1]) }), { eq: [...eqAsiento, ['polea', [0, .55, 1.15]], ['caja', [0, .18, .85], [.5, .3, .08]]] });
m('Remo en máquina con apoyo al pecho', 'Pecho apoyado: tira los codos atrás', sentado({ p: 14, a: D([.2, -.15, 1], [.05, -.05, 1]) }), sentado({ p: 14, a: D([.6, -.45, -.7], [0, .05, 1]) }), { eq: [...eqAsiento, ['respaldo', [0, .6, .222], [0, 1.1, .325]], ['palanca', [.42, .5, .65]]] });
m('Pullover en polea alta con cuerda o barra recta', 'Brazos casi rectos: baja hasta los muslos', { p: 25, hip: [0, .92, -.08], a: D([.22, .75, .65], [.14, .7, .7]) }, { p: 25, hip: [0, .92, -.08], a: D([.3, -.9, .33], [.14, -.92, .38]) }, { eq: [['polea', [0, 2.15, .95], 'barra']] });
m('Peso muerto convencional con barra', 'Levanta la barra del suelo con la espalda firme', { hip: [0, .56, -.3], p: 64, cab: -32, a: T(.23, .23, .13, [.5, .3, -1]), l: F(.13, .08, 0, [.3, 0, 1]) }, { a: T(.23, .87, .15, [.5, .3, -1]) }, { eq: ['barra'] });
m('Jalón dorsal en máquina unilateral', 'Un brazo a la vez: codo hacia la cadera', jalon({ a: D([.25, 1, .25], [.15, 1, .2]) }), jalon({ a: D([.55, -.85, -.1], [-.05, .9, .4]) }), { alterna: true, eq: [...eqJalon, ['palanca', [.68, 2.05, .6]]] });
{ const a = linea(.62, .1, -.85), z = .12; m('Remo invertido en barra baja o TRX', 'Cuerpo en línea: acerca el pecho a la barra', { hip: [0, .34, .05], p: -72, a: T(.3, 1.0, -.36, [1, 0, .3]), l: F(.11, .08, .9, [0, 1, 0]) }, { hip: [0, .56, .03], p: -58, a: T(.3, 1.0, -.36, [1, -.3, .3]), l: F(.11, .08, .9, [0, 1, 0]) }, { eq: [['barraFija', 1.0, -.36]] }) }
m('Hiperextensiones lumbares en banco romano', 'Baja el torso y sube hasta quedar en línea', { hip: [0, .92, 0], p: 130, a: D([.1, -.4, .5], [-.9, .3, .3]), l: PIERNA([0, -.72, -.7], [0, -.72, -.7], [0, -.5, .8]) }, { hip: [0, .92, 0], p: 46, a: D([.1, -.4, .5], [-.9, .3, .3]), l: PIERNA([0, -.72, -.7], [0, -.72, -.7], [0, -.5, .8]) }, { eq: [['respaldo', [0, .79, .055], [0, .64, -.092]], ['rodillo', 'tobillo', [0, .06, -.08]], ['vara', [0, 0, -.65], [0, .3, -.62]]] });

/* ---------- piernas y glúteos ---------- */
const enEspalda = D([.75, -.75, -.35], [.05, 1, -.1]);
m('Sentadilla trasera con barra (high bar / low bar)', 'Baja la cadera con la barra en la espalda', { a: enEspalda, p: 5, l: F(.19) }, sentadilla({ a: enEspalda, p: 42 }), { eq: [['rack', -.52, 1.38], 'barraEspalda'] });
const rack = D([.3, -.45, .85], [-.25, .9, -.3]);
m('Sentadilla frontal con barra o mancuernas', 'Barra adelante y torso erguido', { a: rack, l: F(.18) }, sentadilla({ a: rack, p: 18, hip: [0, .5, -.16] }), { eq: [['rack', -.45, 1.33], 'barra'] });
m('Prensa inclinada de piernas', 'Empuja la plataforma sin bloquear rodillas', { hip: [0, .42, -.1], p: -48, a: T(.3, .38, -.08), l: F(.17, .98, .52, [.3, 1, -.3]) }, { hip: [0, .42, -.1], p: -48, a: T(.3, .38, -.08), l: F(.17, .68, .28, [.5, 1, -.3]) }, { eq: [['caja', [0, .25, -.1], [.4, .1, .3]], ['respaldo', [0, .285, -.19], [0, .805, -.77]], 'prensa'], ang: 1.3 });
m('Extensión de cuádriceps en máquina sentada', 'Estira las rodillas y baja con control', sentado({ hip: [0, .72, 0], p: -12, a: T(.27, .66, .02), l: PIERNA([0, -.05, 1], [0, -1, -.15]) }), sentado({ hip: [0, .72, 0], p: -12, a: T(.27, .66, .02), l: PIERNA([0, -.05, 1], [0, -.08, 1], [0, 1, 0]) }), { eq: [['banco', .63, -.2, .28], ['respaldo', [0, .66, -.18], [0, 1.25, -.3]], ['maqPierna', 1]] });
m('Curl femoral tumbado en máquina', 'Boca abajo: lleva los talones a los glúteos', { hip: [0, .64, 0], p: 90, cab: -25, a: T(.2, .42, .62), l: PIERNA([0, 0, -1], [0, 0, -1], [0, -1, 0]) }, { hip: [0, .64, 0], p: 90, cab: -25, a: T(.2, .42, .62), l: PIERNA([0, 0, -1], [0, 1, .35], [0, 0, -1]) }, { eq: [['banco', .535, -.35, .62], ['maqPierna', -1]] });
m('Curl femoral sentado en máquina', 'Sentado: empuja el rodillo hacia atrás', sentado({ hip: [0, .72, 0], p: -12, a: T(.25, .7, .2), l: PIERNA([0, 0, 1], [0, -.15, 1], [0, 1, 0]) }), sentado({ hip: [0, .72, 0], p: -12, a: T(.25, .7, .2), l: PIERNA([0, 0, 1], [0, -.9, -.45]) }), { eq: [['banco', .63, -.2, .25], ['respaldo', [0, .66, -.18], [0, 1.25, -.3]], ['maqPierna', -1], ['rodillo', 'muslo', [0, .12, 0]]] });
m('Peso muerto rumano con barra o mancuernas', 'Cadera atrás, piernas casi rectas', { a: bajo }, bisagra({ a: D([.1, -.47, .88], [.05, -.47, .88]) }), { eq: ['barra'] });
m('Hip thrust con barra o en máquina', 'Espalda en el banco: sube la cadera', { hip: [0, .2, .06], p: -50, cab: 25, a: T(.34, .3, .12, [1, 1, 0]), l: F(.17, .08, .62, [0, 1, 0]) }, { hip: [0, .52, .17], p: -90, cab: 35, a: T(.34, .62, .2, [1, 1, 0]), l: F(.17, .08, .62, [0, 1, 0]) }, { eq: [['caja', [0, .22, -.52], [1, .44, .26]], 'barraCadera', ] });
m('Puente de glúteo en suelo o banca', 'Aprieta los glúteos y sube la cadera', acostado(), acostado({ hip: [0, .375, -.06], p: -118 }));
const adelante = (hip, o = {}) => ({ hip, l: F(.12, .08, .35), lD: F(.12, .14, -.45, [0, -.6, 1]), ...o });
c('Zancadas caminando o estáticas con mancuernas', 'Baja la rodilla trasera casi al suelo', t => {
  const u = t % 1, k = Math.sin(u * Math.PI) ** 2, par = Math.floor(t) % 2, fr = [F(.12, .08, .38), F(.12, .14 - .04 * k, -.42, [0, -.6, 1])];
  return { hip: [0, .86 - .34 * k, 0], a: [hang, hang], l: par ? [fr[1], fr[0]] : fr };
}, { eq: ['mancuernasNeutro'] });
m('Sentadilla búlgara con pie trasero elevado', 'Pie de atrás en el banco: baja recto', { hip: [0, .86, 0], p: 6, l: F(.12, .08, .25), lD: F(.12, .52, -.55, [0, -1, .6]) }, { hip: [0, .55, -.08], p: 18, l: F(.12, .08, .25), lD: F(.12, .52, -.55, [0, -1, .6]) }, { eq: [['banco', .43, -.8, -.52], 'mancuernasNeutro'] });
m('Elevación de talones de pie y sentado para gemelos', 'Sube en punta de pies y baja lento', { hip: [0, 1.04, 0], l: { t: [.13, .17, -.02], pie: [0, -.05, 1] } }, { hip: [0, 1.15, .02], l: { t: [.13, .28, .01], pie: [0, -.75, .65] } }, { eq: [['madera', [0, .045, .1], [.5, .09, .18]], 'mancuernasNeutro'] });

/* ---------- hombros ---------- */
const pressA = D([.95, -.3, .25], [-.05, 1, .05]), pressB = D([.2, 1, .08], [-.12, 1, 0]);
m('Press militar de pie con barra', 'Empuja la barra por sobre la cabeza', { a: D([.45, -.8, .5], [-.1, 1, 0]) }, { a: D([.18, 1, .08], [-.05, 1, -.02]), cab: -6 }, { eq: ['barra'] });
m('Press de hombros sentado con mancuernas', 'Empuja hasta casi estirar los brazos', sentado({ a: pressA }), sentado({ a: pressB }), { eq: [...eqAsiento, respaldo, 'mancuernas'] });
m('Press en máquina de hombros', 'Empuja las asas hacia arriba', sentado({ a: D([.85, -.45, .35], [0, 1, .15]) }), sentado({ a: D([.3, .95, .15], [-.05, 1, .05]) }), { eq: [...eqAsiento, respaldo, ['palanca', [.55, 1.2, -.3]]] });
m('Elevaciones laterales con mancuernas', 'Abre los brazos hasta la altura del hombro', { hip: [0, .925, 0], a: D([.26, -1, .08], [.16, -1, .16]) }, { hip: [0, .925, 0], a: D([1, .03, .15], [1, -.12, .3]) }, { eq: ['mancuernasNeutro'], ang: 0 });
m('Elevaciones laterales en polea baja', 'Un brazo: sube hacia el lado', { aI: D([-.1, -1, .2], [-.2, -1, .3]), aD: T(.34, 1.02, 0, [1, 0, -.3]) }, { aI: D([1, 0, .15], [1, .02, .25]), aD: T(.34, 1.02, 0, [1, 0, -.3]) }, { eq: [['polea', [-.75, .2, .1], 'I']], ang: 0 });
m('Elevaciones laterales en máquina', 'Sube los codos contra los apoyos', sentado({ a: D([.15, -1, .1], [0, -.1, 1]) }), sentado({ a: D([1, -.05, .1], [0, -.1, 1]) }), { eq: [...eqAsiento, respaldo, ['palanca', [.3, 1.0, -.3], 'codo']], ang: 0 });
m('Vuelos posteriores (pájaros) inclinados con mancuernas', 'Inclinado: abre los brazos hacia atrás', bisagra({ p: 80, a: D([.1, -.2, 1], [0, -.2, 1]) }), bisagra({ p: 80, a: D([1, -.05, .1], [.95, -.15, .3]) }), { eq: ['mancuernasNeutro'], elev: 26 });
m('Face pull en polea alta con cuerda', 'Tira la cuerda hacia la cara, codos altos', { p: -5, a: D([.15, .25, 1], [-.1, .2, 1]) }, { p: -5, a: D([1, .25, -.2], [-.45, .75, .45]) }, { eq: [['polea', [0, 1.75, 1.0], 'cuerda']] });
m('Elevaciones frontales con disco, barra o mancuernas', 'Sube al frente hasta la altura de los ojos', { a: D([.05, -1, .3], [0, -1, .34]) }, { a: D([.05, .1, 1], [-.02, .15, 1]) }, { eq: ['disco'] });
m('Remo al mentón con barra o polea', 'Sube los codos por sobre las manos', { a: D([.1, -1, .15], [-.15, -1, .2]) }, { a: D([1, .15, .1], [-.45, -.86, .3]) }, { eq: ['ez'] });
m('Encogimientos de trapecio con mancuernas o barra', 'Sube los hombros hacia las orejas', { a: hang }, { hip: [0, .945, 0], a: D([.3, -1, -.05], [.02, -1, .05]), cab: 4, hombros: .09 }, { eq: ['mancuernasNeutro'] });

/* ---------- bíceps ---------- */
const codo = (f, u = [.12, -1, .05]) => D(u, f);
m('Curl de bíceps con barra recta o barra Z', 'Codos quietos: sube la barra', { a: codo([.14, -1, .42], [.14, -1, .17]) }, { a: codo([.05, .75, .65], [.14, -1, .12]) }, { eq: ['ez'] });
m('Curl alterno con mancuernas de pie o sentado', 'Sube un brazo y luego el otro', { a: codo([.24, -1, .2], [.18, -1, .05]) }, { a: codo([.05, .75, .65]) }, { alterna: true, eq: ['mancuernas'] });
m('Curl martillo con mancuernas (agarre neutro)', 'Palmas enfrentadas, como un martillo', { a: codo([.15, -1, .15]) }, { a: codo([.05, .7, .72]) }, { eq: ['mancuernasNeutro'] });
const scott = f => sentado({ p: 12, a: D([.12, -.6, .8], f) });
m('Curl en banco Scott (predicador) con barra Z o mancuerna', 'Brazos apoyados en el banco inclinado', scott([.05, -.55, .83]), scott([0, .95, .1]), { eq: [...eqAsiento, ['respaldo', [0, .655, .505], [0, 1.015, .225]], 'ez'] });
m('Curl en polea baja con barra o cuerda', 'La polea mantiene la tensión al subir', { a: codo([.1, -.95, .35]) }, { a: codo([.03, .75, .65]) }, { eq: [['polea', [0, .15, .65], 'barra']] });
m('Curl concentrado sentado con apoyo en muslo', 'Codo apoyado en el muslo: sube lento', sentado({ p: 34, l: F(.45, .08, .36), aI: D([-.18, -.52, .84], [-.45, -.45, .77]), aD: T(.25, .64, .36) }), sentado({ p: 34, l: F(.45, .08, .36), aI: D([-.18, -.52, .84], [-.32, .92, .22]), aD: T(.25, .64, .36) }), { eq: [...eqAsiento, 'mancuernaIN'] });
m('Curl inclinado en banca (cabeza larga)', 'Recostado: los brazos cuelgan atrás', inclinado({ a: D([.26, -.75, -.62], [.2, -.75, -.63]) }), inclinado({ a: D([.26, -.75, -.62], [.12, .5, .85]) }), { eq: [...eqInclinado, 'mancuernas'] });
m('Curl araña (spider curl) en banca inclinada', 'Pecho en el banco, brazos al frente', { hip: [0, .72, -.3], p: 48, cab: -20, a: D([.1, -.65, .76], [.06, -.65, .76]), l: F(.16, .08, -.68, [0, 0, 1]) }, { hip: [0, .72, -.3], p: 48, cab: -20, a: D([.1, -.65, .76], [0, .9, -.1]), l: F(.16, .08, -.68, [0, 0, 1]) }, { eq: [['respaldo', [0, .57, -.14], [0, .97, .24]], 'ez'] });

/* ---------- tríceps ---------- */
const empuje = f => ({ p: 12, a: D([.12, -1, .08], f) });
m('Extensiones de tríceps en polea alta con cuerda', 'Estira los brazos y separa la cuerda', empuje([-.1, .15, 1]), empuje([.44, -1, .34]), { eq: [['polea', [0, 2.1, .6], 'cuerda']] });
m('Extensiones de tríceps en polea con barra recta o V', 'Codos pegados: empuja la barra abajo', { p: 12, a: D([.14, -1, .14], [.02, .25, 1]) }, { p: 12, a: D([.14, -1, .14], [.04, -1, .46]) }, { eq: [['polea', [0, 2.1, .66], 'barra']] });
m('Press francés (skull crushers) con barra Z o mancuernas', 'Acostado: baja la barra hacia la frente', banca({ a: D([.15, .2, 1], [0, .15, 1]) }), banca({ a: D([.15, .2, 1], [-.02, .95, -.3]) }), { eq: [...eqBanca, 'ez'] });
m('Extensión por encima de la cabeza con mancuerna o polea', 'Baja detrás de la cabeza y estira', { a: D([.2, 1, -.05], [-.25, 1, 0]) }, { a: D([.3, 1, .1], [-.5, -.35, -.8]) }, { eq: ['mancuernaCopa'] });
m('Fondos en paralelas para tríceps o entre bancos', 'Torso vertical: flexiona los codos', { hip: [0, .9, 0], p: 6, a: T(.3, 1.16, 0, [.2, 0, -1]), l: PIERNA([0, -1, .15], [0, -.3, -.9]) }, { hip: [0, .66, 0], p: 10, a: T(.3, 1.16, 0, [.3, 0, -1]), l: PIERNA([0, -1, .3], [0, -.2, -1]) }, { eq: [['paralelas', 1.15, .3]] });
const patada = f => inclinadoRemo({ p: 68, a: D([.2, -.96, -.2], f) });
m('Patada de tríceps con mancuerna o polea', 'Inclinado: estira el codo hacia atrás', patada([.05, -.37, .93]), patada([.08, -1, -.12]), { eq: ['mancuernasNeutro'] });
m('Press de banca con agarre cerrado', 'Manos juntas y codos pegados al torso', banca({ a: D([.05, .05, 1], [-.08, 0, 1]) }), banca({ a: D([.32, -.9, .15], [-.25, .25, .95]) }), { eq: [...eqBanca, ['rack', -.56, .98], 'barra'] });

/* ---------- core ---------- */
const antebrazos = (() => { const a = linea(.34); return { ...a, a: D([.05, -.98, -.18], [-.05, -.18, .98]) } })();
const plancha = y => { const a = linea(y); return { ...a, cab: -12, a: T(.19, .045, a.zs + .24, [.3, -1, -.4]) } };
m('Plancha frontal isométrica en antebrazos', 'Mantén el cuerpo en línea y respira', plancha(.33), plancha(.35), { mantener: true });
const lateral = (y, r) => ({ hip: [0, y, 0], r, aI: D([1, 0, 0], [1, 0, 0]), aD: D([1, 0, 0], [0, 0, 1]), lI: { t: [.855, .2, 0], polo: [0, 0, 1], pie: [0, 0, 1] }, lD: { t: [-.855, .08, 0], polo: [0, 0, 1], pie: [0, 0, 1] } });
m('Plancha lateral isométrica (izquierda y derecha)', 'De lado, sobre el antebrazo, cadera arriba', lateral(.23, 79), lateral(.27, 76), { mantener: true, ang: 0 });
m('Crunch abdominal en colchoneta o en polea alta', 'Sube solo los hombros del suelo', acostado({ a: D([.9, .35, .4], [-.8, .6, -.1]), cur: 4 }), acostado({ a: D([.9, .35, .4], [-.8, .6, -.1]), cur: 46, cab: 14 }));
m('Elevación de piernas colgado o en paralelas', 'Sube las piernas sin balancearte', colgado(1.07, { a: T(.25, 2.12, 0, [1, 0, 0]), l: PIERNA([0, -1, .05], [0, -1, 0], [0, -.3, 1]) }), colgado(1.07, { a: T(.25, 2.12, 0, [1, 0, 0]), p: -12, l: PIERNA([0, .05, 1], [0, 0, 1], [0, 1, 0]) }), { eq: [['barraFija', 2.12, 0]] });
const rod = (hip, p, z, y) => ({ hip, p, cab: -25, a: T(.07, .11, z, [1, 1, 0]), l: F(.11, .09, -.43, [0, -1, .5]) });
m('Rueda abdominal (ab wheel rollout)', 'Rueda hacia adelante sin arquear la espalda', rod([0, .5, .02], 80, .48), rod([0, .3, .3], 86, 1.08), { eq: ['rueda'] });
const bicho = { a: D([.12, 0, 1], [.05, 0, 1]), l: PIERNA([0, 1, 0], [0, 0, 1], [0, 1, 0]) };
m('Dead bug (bicho muerto) controlado', 'Estira brazo y pierna contrarios', acostado(bicho), acostado({ a: D([.15, 1, .12], [.1, 1, .1]), l: PIERNA([0, .25, 1], [0, .12, 1], [0, 1, 0]) }), { alterna: true, cruzado: true, elev: 24 });
const perro = (a, l) => ({ hip: [0, .52, -.25], p: 90, cab: -25, a, l });
m('Bird-dog (perro-pájaro)', 'Extiende brazo y pierna contrarios', perro(T(.2, .035, .26, [.3, 0, -1]), F(.11, .09, -.68, [0, -1, .3])), perro(T(.16, .56, .8, [.3, -1, 0]), { t: [.1, .55, -1.11], polo: [0, -1, 0], pie: [0, -1, 0] }), { alterna: true, cruzado: true });
const pallof = z => ({ hip: [0, .9, -.05], p: 4, a: T(.035, 1.28, z, [1, -.6, -.2]), l: F(.22, .08, 0, [.2, 0, 1]) });
m('Pallof press en polea o banda elástica', 'Empuja al frente sin dejar que te gire', pallof(.2), pallof(.54), { eq: [['polea', [1.1, 1.56, .2]]] });
const hollow = (y, cur) => acostado({ hip: [0, y, 0], cur, a: D([.12, 1, .25], [.08, 1, .25]), l: PIERNA([0, .32, 1], [0, .32, 1], [0, .5, 1]) });
m('Hollow body hold', 'Lumbar pegada al suelo y mantén', hollow(.14, 26), hollow(.14, 30), { mantener: true });

/* ---------- cardio ---------- */
const R = Math.PI / 180, dir = (x, g) => [x, -Math.cos(g * R), Math.sin(g * R)];
function paso(t, { paso: A = 26, rodilla = 55, base = 6, muslo = 0, brazo = 25, codo = 25, lean = 3, alto = .94, rebote = .03, z = 0, ancho = .05, manos } = {}) {
  const u = t * Math.PI * 2;
  const pierna = f => { const th = muslo + A * Math.sin(u + f), k = base + rodilla * Math.max(0, Math.cos(u + f)); return { u: dir(.02, th), f: dir(.02, th - k) } };
  const br = f => { const s = -brazo * Math.sin(u + f); return { u: dir(.14, s), f: dir(ancho, s + codo) } };
  return { hip: [0, alto + rebote * Math.abs(Math.sin(u)), z], p: lean, a: manos || [br(0), br(Math.PI)], l: [pierna(0), pierna(Math.PI)] };
}
c('Caminata plana en trotadora', 'Paso cómodo y torso erguido', t => paso(t, { paso: 24, rodilla: 50, rebote: .02 }), { seg: 1.6, eq: [['cinta', 0]] });
c('Caminata inclinada en trotadora (8–12 %)', 'Subida: inclina un poco el cuerpo', t => paso(t, { paso: 26, rodilla: 62, muslo: 8, lean: 12, alto: .97, rebote: .02 }), { seg: 1.7, eq: [['cinta', 6]] });
c('Trote suave o carrera continua en trotadora', 'Ritmo parejo, aterriza suave', t => paso(t, { paso: 32, rodilla: 85, base: 18, brazo: 35, codo: 90, lean: 8, rebote: .06 }), { seg: 1, eq: [['cinta', 0]] });
c('Sprints / intervalos en trotadora', 'Máximo ritmo por intervalos cortos', t => paso(t, { paso: 48, rodilla: 110, base: 20, muslo: 10, brazo: 62, codo: 90, lean: 16, rebote: .07 }), { seg: .65, eq: [['cinta', 0]] });
const pedales = (t, cy, cz, r = .15) => [0, Math.PI].map(f => { const u = t * Math.PI * 2 + f; return { t: [.14, cy + r * Math.cos(u), cz + r * Math.sin(u)], polo: [0, .3, 1] } });
c('Bicicleta estática vertical', 'Pedalea con la espalda firme', t => ({ hip: [0, .83, -.2], p: 34, cab: -20, a: [T(.2, 1.0, .38), T(.2, 1.0, .38)], l: pedales(t, .42, .08) }), { seg: 1.2, eq: [['bici']] });
c('Bicicleta reclinada', 'Espalda apoyada, pedaleo suave', t => ({ hip: [0, .62, -.17], p: -18, a: [T(.25, .55, -.12, [.3, 0, -1]), T(.25, .55, -.12, [.3, 0, -1])], l: pedales(t, .5, .46) }), { seg: 1.4, eq: [['bici', 'recl']] });
c('Bicicleta de aire (Assault / Echo Bike)', 'Empuja brazos y piernas a la vez', t => { const s = .15 * Math.sin(t * Math.PI * 2); return { hip: [0, .83, -.2], p: 25, cab: -15, a: [T(.22, 1.2, .34 + s), T(.22, 1.2, .34 - s)], l: pedales(t, .42, .08) } }, { seg: 1, eq: [['bici', 'aire']] });
c('Elíptica', 'Movimiento fluido, sin impacto', t => { const u = t * Math.PI * 2, pie = f => ({ t: [.14, .26 + .07 * Math.max(0, Math.cos(u + f)), .22 * Math.sin(u + f)], polo: [0, 0, 1] }); return { hip: [0, 1.08, 0], p: 7, a: [T(.25, 1.28, .34 - .15 * Math.sin(u)), T(.25, 1.28, .34 + .15 * Math.sin(u))], l: [pie(0), pie(Math.PI)] } }, { seg: 1.5, eq: [['eliptica']] });
c('Máquina de escaleras (StairMaster)', 'Sube pisando con todo el pie', t => { const pie = f => { const p = (t + f) % 1, s = p < .5 ? 0 : (p - .5) * 2, u = p < .5 ? 2 - 2 * p : 1 + s * s * (3 - 2 * s); return { t: [.13, .173 + .17 * u + .1 * Math.sin(s * Math.PI), -.37 + .27 * u], polo: [0, 0, 1], pie: [0, 0, 1] } }; const mano = T(.36, 1.11, .2, [.3, 0, -1]); return { hip: [0, 1.2, -.08], p: 10, a: [mano, mano], l: [pie(0), pie(.5)] } }, { seg: 1.5, eq: [['escaladora']] });
const remoPies = { t: [.15, .32, .55], polo: [.2, 1, 0], pie: [0, .8, .6] };
m('Remo ergómetro (Concept2)', 'Piernas, torso y brazos, en ese orden', { hip: [0, .36, .12], p: 24, a: T(.19, .73, .66, [1, .1, -.5]), l: remoPies }, { hip: [0, .36, -.34], p: -18, a: T(.12, .66, -.27, [1, -.2, -1]), l: remoPies }, { eq: [['remoErg']] });
m('SkiErg', 'Tira desde arriba usando todo el cuerpo', { a: D([.2, .75, .65], [0, .95, .3]), l: F(.18) }, { hip: [0, .72, -.2], p: 48, a: D([.2, -.9, -.4], [.05, -.95, -.2]), l: F(.18) }, { eq: [['ski']] });
c('Saltar la cuerda', 'Saltos cortos sobre la punta de los pies', t => { const h = .1 * Math.max(0, -Math.cos(t * Math.PI * 4)); const a = T(.42, .95 + h, .1, [.3, 0, -1]); return { hip: [0, .94 + h, 0], a: [a, a], l: [F(.07, .08 + h, -.02), F(.07, .08 + h, -.02)] } }, { seg: 1.1, eq: ['soga'] });
c('Batalla de cuerdas (Battle Ropes)', 'Media sentadilla y ondas alternadas', t => { const s = .22 * Math.sin(t * Math.PI * 6); return { hip: [0, .72, -.14], p: 28, a: [T(.2, .98 + s, .42), T(.2, .98 - s, .42)], l: [F(.22, .08, 0, [.3, 0, 1]), F(.22, .08, 0, [.3, 0, 1])] } }, { seg: 1.2, eq: [['cuerdas']] });
// secuencias: posturas completas enlazadas
const lerp = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
const paso2 = (a, b, k) => ({ hip: lerp(a.hip, b.hip, k), p: a.p + (b.p - a.p) * k, a: [0, 1].map(i => ({ t: lerp(a.a[i].t, b.a[i].t, k), polo: a.a[i].polo })), l: [0, 1].map(i => ({ t: lerp(a.l[i].t, b.l[i].t, k), polo: a.l[i].polo })) });
const secuencia = claves => t => { const n = claves.length, u = (t % 1) * n, i = Math.floor(u), k = u - i; return paso2(claves[i], claves[(i + 1) % n], k * k * (3 - 2 * k)) };
const K = (hip, p, mano, pie, pm = [.6, 0, -1], pp = [.2, 0, 1]) => ({ hip, p, a: [0, 1].map(() => ({ t: mano, polo: pm })), l: [0, 1].map(() => ({ t: pie, polo: pp })) });
const dePie = K([0, .94, -.35], 0, [.26, .86, -.32], [.14, .08, -.35]), agachado = K([0, .45, -.45], 55, [.24, .035, .02], [.14, .08, -.35]);
const enPlancha = (() => { const a = linea(.6), z = a.zs; return K(a.hip, a.p, [.26, .035, z], [.135, .12, -.75], [.7, 0, -1], [0, -1, .2]) })();
const abajo = (() => { const a = linea(.22); return K(a.hip, a.p, [.26, .035, .55], [.12, .12, -.75], [.7, .2, -1], [0, -1, .2]) })();
const salto = K([0, 1.2, -.35], 0, [.3, 1.9, -.3], [.14, .34, -.35]);
c('Burpees completos', 'Plancha, flexión y salto', secuencia([dePie, agachado, enPlancha, abajo, enPlancha, agachado, salto]), { seg: 4.2 });
c('Burpees sin salto', 'Baja a plancha y vuelve a pararte', secuencia([dePie, agachado, enPlancha, enPlancha, agachado]), { seg: 3.6 });
c('Escaladores (Mountain Climbers)', 'Lleva las rodillas al pecho, alternando', t => { const a = linea(.6), s = Math.sin(t * Math.PI * 2), k = .5 + .5 * Math.sign(s) * Math.abs(s) ** .5;
  const ang = g => [.02, -Math.cos(g * R), Math.sin(g * R)], pierna = x => ({ u: ang(-64 + 124 * x), f: ang(-70 - 25 * x - 30 * Math.sin(x * Math.PI)), pie: [0, -1, .25] });
  return { hip: [0, a.hip[1] + .1, a.hip[2]], p: a.p + 11, cab: -18, a: [T(.25, .035, a.zs), T(.25, .035, a.zs)], l: [pierna(k), pierna(1 - k)] } }, { seg: 1.1, ang: 1.57 });
const caja = [['madera', [0, .22, .5], [.62, .44, .46]]];
const sobre = K([0, 1.3, .45], 0, [.26, 1.2, .5], [.15, .52, .45]), previo = K([0, .62, -.3], 38, [.3, .55, -.7], [.15, .08, -.2], [0, 0, -1]), vuelo = K([0, 1.35, .1], 20, [.25, 1.55, .55], [.15, .72, .15]);
const listoCaja = K([0, .94, -.22], 0, [.26, .86, -.2], [.15, .08, -.2]);
c('Saltos al cajón (Box Jumps)', 'Salta, aterriza suave y baja', secuencia([listoCaja, previo, vuelo, K([0, .95, .4], 30, [.26, 1.05, .8], [.15, .52, .45]), sobre, listoCaja]), { seg: 3.4, eq: caja });
const escalon = y => { const P0 = [0, .94, -.05], a = [.26, .86, -.02]; return t => { const k = (t % 1) * 4, i = Math.floor(k), s = k - i, q = s * s * (3 - 2 * s);
  const claves = [[[0, .94, -.05], [.12, .08, -.05], [.12, .08, -.05]], [[0, .98, .15], [.12, y + .08, .4], [.12, .08, -.05]], [[0, .94 + y, .42], [.12, y + .08, .4], [.12, y + .08, .42]], [[0, .98, .15], [.12, y + .08, .4], [.12, .08, -.05]]], x = claves[i], z = claves[(i + 1) % 4];
  const hip = lerp(x[0], z[0], q), mano = { t: [.27, hip[1] - .08, hip[2] + .03], polo: [.6, 0, -1] }; return { hip, a: [mano, mano], l: [1, 2].map(n => { const p = lerp(x[n], z[n], q); if (x[n][1] !== z[n][1]) p[1] += Math.sin(q * Math.PI) * .12; return { t: p, polo: [.1, 0, 1] } }) } } };
c('Step-ups rápidos al cajón o banca', 'Sube con un pie y luego el otro', escalon(.44), { seg: 2.2, eq: caja });
c('Trineo de empuje (Sled Push)', 'Cuerpo inclinado y pasos firmes', t => paso(t, { paso: 30, rodilla: 70, muslo: 8, lean: 46, alto: .84, z: -.1, manos: [T(.28, .98, .72), T(.28, .98, .72)] }), { seg: 1.4, eq: [['trineo', 'empuja']] });
c('Arrastre de trineo hacia atrás (Sled Pull)', 'Camina hacia atrás tirando las cuerdas', t => paso(-t, { paso: 24, rodilla: 45, muslo: 22, base: 30, lean: -12, alto: .8, manos: [T(.18, .95, .5, [.5, -.5, -1]), T(.18, .95, .5, [.5, -.5, -1])] }), { seg: 1.6, eq: [['trineo', 'tira']] });
c('Farmer’s walk (paseo del granjero)', 'Camina erguido cargando en ambas manos', t => paso(t, { paso: 22, rodilla: 48, rebote: .02, manos: [D([.2, -1, 0], [.12, -1, 0]), D([.2, -1, 0], [.12, -1, 0])] }), { seg: 1.7, eq: ['rusas'] });
m('Kettlebell swings', 'Impulsa con la cadera hasta el pecho', bisagra({ hip: [0, .78, -.26], p: 62, a: D([-.06, -.73, .66], [-.16, -.73, .66]), l: F(.24, .08, 0, [.3, 0, 1]) }), { a: D([-.1, .05, 1], [-.18, .08, 1]), p: -4, l: F(.24, .08, 0, [.3, 0, 1]) }, { seg: 1.9, eq: ['rusa'] });
m('Thrusters ligeros a altas repeticiones', 'Sentadilla y press en un solo impulso', sentadilla({ a: D([.4, -.55, .75], [-.15, 1, -.1]), p: 20, hip: [0, .5, -.17] }), { a: D([.2, 1, .06], [-.08, 1, 0]), l: F(.18) }, { seg: 2.2, eq: ['mancuernas'] });
const jack = (t, salta) => { const k = .5 - .5 * Math.cos(t * Math.PI * 2), h = salta * .09 * Math.abs(Math.sin(t * Math.PI * 2)); const a = { u: dir2(10 + 150 * k), f: dir2(12 + 162 * k) }, pie = F(.09 + .27 * k, .08 + h); return { hip: [0, .945 - .05 * k + h, 0], a: [a, a], l: [pie, pie] } };
function dir2(g) { return [Math.sin(g * R), -Math.cos(g * R), .04] }
c('Jumping jacks', 'Abre piernas y brazos al saltar', t => jack(t, 1), { seg: 1.2, ang: 0 });
c('Jumping jacks sin impacto', 'Abre un pie a la vez, sin saltar', t => { const k = .5 - .5 * Math.cos((t % 1) * Math.PI * 2), par = Math.floor(t) % 2, a = { u: dir2(10 + 150 * k), f: dir2(12 + 162 * k) }, q = F(.1 + .32 * k, .08 + .08 * Math.sin(k * Math.PI)), f = F(.1); return { hip: [(par ? -1 : 1) * .07 * k, .94 - .03 * k, 0], a: [a, a], l: par ? [f, q] : [q, f] } }, { seg: 1.8, ang: 0 });
c('Skipping alto', 'Rodillas a la altura de la cadera', t => paso(t, { paso: 45, muslo: 45, rodilla: 95, base: 5, brazo: 45, codo: 90, lean: 4, rebote: .05 }), { seg: .8 });
c('Talones a los glúteos (butt kicks)', 'Trota llevando los talones atrás', t => paso(t, { paso: 7, rodilla: 135, base: 8, brazo: 30, codo: 90, lean: 6, rebote: .05 }), { seg: .8 });
c('Sprints en el lugar por intervalos', 'Rápido, con brazos activos', t => paso(t, { paso: 35, muslo: 28, rodilla: 100, base: 15, brazo: 60, codo: 95, lean: 14, rebote: .05 }), { seg: .55 });
c('Desplazamientos laterales (skaters)', 'Salta de lado a lado como patinando', t => { const s = Math.sin(t * Math.PI * 2), h = .12 * Math.abs(Math.cos(t * Math.PI * 2)), x = .34 * s;
  const apoyo = (lado) => { const activo = s * lado > 0, k = Math.abs(s); return activo ? { t: [lado * (x + lado * .06), .08 + h, .05], polo: [.2, 0, 1] } : { t: [lado * (x + lado * .06) - .3 * k, .08 + .28 * k + h, -.34 * k], polo: [0, 0, 1] } };
  return { hip: [x, .8 + h * .7 - .08 * Math.abs(s), -.05], p: 28, a: [D([.2, -.7, .6 * s], [-.2, -.5, .8 * s + .2]), D([.2, -.7, -.6 * s], [-.2, -.5, -.8 * s + .2])], l: [apoyo(1), apoyo(-1)] } }, { seg: 1.5, ang: 0 });
c('Sentadillas con salto o rápidas al aire', 'Baja y despega con fuerza', secuencia([K([0, .94, 0], 0, [.3, .86, .02], [.17, .08, 0]), K([0, .55, -.2], 38, [.25, 1.0, .5], [.17, .08, 0], [.5, -1, 0], [.35, 0, 1]), K([0, 1.2, 0], 2, [.34, .95, -.2], [.17, .34, 0])]), { seg: 1.6 });
c('Zancadas alternas con salto o paso rápido', 'Cambia de pierna en el aire', t => { const u = t % 1, par = Math.floor(t) % 2, q = u < .65 ? 0 : (u - .65) / .35, k = q * q * (3 - 2 * q), h = .28 * Math.sin(q * Math.PI), d = Math.sin(Math.min(u / .65, 1) * Math.PI) * .16;
  const z = [par ? -.38 : .36, par ? .36 : -.38], pie = i => ({ t: [.12, .08 + h + (z[i] < 0 ? .06 : 0) * (1 - k), z[i] + (-z[i] - .02) * k], polo: [0, z[i] < 0 ? -.6 : 0, 1] });
  return { hip: [0, .72 - d + h + .06 * Math.sin(q * Math.PI), 0], a: [guardia, guardia], l: [pie(0), pie(1)] } }, { seg: 1.3 });
c('Step-up continuo en silla firme o escalón', 'Sube y baja sin detenerte', escalon(.4), { seg: 2.4, eq: [['silla', .5, .4, 1]] });
c('Subir y bajar escaleras', 'Peldaño a peldaño, con todo el pie', t => { const u = (t % 1) * 2, s = u < 1 ? u : 2 - u, pie = f => { const v = s * 2.6 + f, n = Math.floor(v), k = v - n, e = Math.min(3, Math.max(0, f ? Math.floor((n + 1) / 2) * 2 - 1 : Math.ceil((n) / 2) * 2)), sig = Math.min(3, Math.max(0, f ? Math.floor((n + 2) / 2) * 2 - 1 : Math.ceil((n + 1) / 2) * 2)); const z0 = e ? .2 + (e - 1) * .28 : -.12, z1 = sig ? .2 + (sig - 1) * .28 : -.12; return { t: [.12, .08 + .18 * (e + (sig - e) * k) + (sig !== e ? .1 * Math.sin(k * Math.PI) : 0), z0 + (z1 - z0) * k], polo: [0, 0, 1] } };
  const z = -.08 + .66 * s; return { hip: [0, .92 + .44 * s, z], p: 10, a: [D([.14, -1, .25 * Math.sin(s * 16)], [0, -.6, .8]), D([.14, -1, -.25 * Math.sin(s * 16)], [0, -.6, .8])], l: [pie(0), pie(1)] } }, { seg: 5, eq: [['escalones']] });
c('Shadow boxing', 'Guardia alta y golpes al frente', t => { const u = t * Math.PI * 2, g1 = Math.max(0, Math.sin(u)) ** 3, g2 = Math.max(0, -Math.sin(u)) ** 3, br = k => ({ u: giroSimple([.3, -.95, .25], [0, 0, 1], k), f: giroSimple([-.35, .85, .45], [-.08, .02, 1], k) }); return { hip: [0, .89 + .015 * Math.sin(u * 2), 0], p: 10, tw: 22 * (g2 - g1), a: [br(g1), br(g2)], l: [F(.2, .08, .2), F(.2, .08, -.2)] } }, { seg: 1.2 });
function giroSimple(a, b, k) { const v = a.map((x, i) => x + (b[i] - x) * k), n = Math.hypot(...v) || 1; return v.map(x => x / n) }
c('Bailoterapia / marcha activa en casa', 'Muévete al ritmo, marcha y brazos', t => { const u = t * Math.PI * 2, x = .22 * Math.sin(u / 2), br = s => ({ u: giroSimple([.9, -.5, .1], [.5, .85, .1], s), f: giroSimple([.1, .1, 1], [-.1, 1, .2], s) }), s = .5 + .5 * Math.sin(u), pie = (l, f) => ({ t: [.14 + l * x * .3, .08 + .2 * Math.max(0, Math.sin(u + f)), .05 * Math.sin(u + f)], polo: [.2, 0, 1] });
  return { hip: [x, .91 + .03 * Math.abs(Math.sin(u)), 0], tw: 14 * Math.sin(u / 2), a: [br(s), br(1 - s)], l: [pie(1, 0), pie(-1, Math.PI)] } }, { seg: 1.3, ang: 0 });

/* ---------- correctivos y postura ---------- */
m('Retracción cervical (chin tuck)', 'Lleva el mentón atrás sin agachar la cabeza', { cz: .065, a: hang }, { cz: -.02, a: hang }, { ang: 1.57, seg: 3.4, zoom: .55 });
m('Extensión torácica en pared o foam roller', 'Abre el pecho sobre el rodillo', acostado({ hip: [0, .15, 0], p: -77, cur: 16, a: D([.85, .5, .2], [-.8, .6, -.1]) }), acostado({ hip: [0, .16, 0], p: -76, cur: -10, cab: -12, a: D([.85, .6, 0], [-.8, .6, -.1]) }), { seg: 4, eq: [['foam', [0, .062, -.3]]] });
m('Ángeles en pared (wall angels)', 'Desliza los brazos sin separarlos de la pared', { a: D([1, -.45, -.05], [.05, 1, -.05]), l: F(.15, .08, .06) }, { a: D([.5, .9, -.05], [.12, 1, -.05]), l: F(.15, .08, .06) }, { seg: 4, ang: 0, eq: [['pared', -.19]] });
const gato = (cur, prot) => ({ hip: [0, .52, -.25], p: 82, cur, prot, cab: -20, a: T(.21, .035, .27, [.3, 0, -1]), l: F(.11, .09, -.68, [0, -1, .3]) });
m('Activación escapular en cuadrupedia o con polea/banda', 'Junta y separa las escápulas sin doblar codos', gato(-9, .036), gato(9, -.04), { seg: 3.4 });
const marco = [['vara', [.56, 0, 0], [.56, 2.1, 0], '#a16207', .04], ['vara', [-.56, 0, 0], [-.56, 2.1, 0], '#a16207', .04], ['vara', [-.56, 2.1, 0], [.56, 2.1, 0], '#a16207', .04]];
m('Estiramiento de pectoral menor en marco de puerta', 'Antebrazo en el marco: avanza el cuerpo', { hip: [0, .94, -.02], aI: T(.53, 1.62, 0, [1, -.5, 0]), aD: T(.3, .86, .02), l: F(.12, .08, .2), lD: F(.12, .08, -.2) }, { hip: [-.02, .93, .13], tw: -12, aI: T(.53, 1.62, 0, [1, -.5, -.3]), aD: T(.3, .86, .17), l: F(.12, .08, .2), lD: F(.12, .08, -.2) }, { seg: 5, eq: marco });
const rot = f => ({ aI: D([.06, -1, 0], f), aD: hang });
m('Rotación externa de hombro con banda o mancuerna ligera', 'Codo pegado: gira el antebrazo hacia afuera', rot([-.65, 0, .76]), rot([1, 0, .2]), { ang: 0, seg: 3, eq: [['bandaFija', [-.9, 1.1, .15]]] });
MOV['Rotación externa de hombro con banda o mancuerna ligera'].eq = [['polea', [-.85, 1.2, .6], 'I']];
m('Dorsiflexión de tobillo en pared (knee-to-wall)', 'Lleva la rodilla a la pared sin levantar el talón', { hip: [0, .78, -.14], a: T(.2, 1.3, .42, [.6, -1, 0]), l: F(.11, .08, .14), lD: F(.11, .14, -.55, [0, -.5, 1]) }, { hip: [0, .72, .06], p: 4, a: T(.2, 1.26, .42, [.6, -1, 0]), l: F(.11, .08, .14), lD: F(.11, .14, -.55, [0, -.5, 1]) }, { seg: 3.4, ang: 1.57, eq: [['pared', .46]] });
m('Basculación pélvica y respiración diafragmática', 'Pega la zona lumbar al suelo y respira', acostado({ p: -90, a: D([.2, -.85, .5], [-.8, -.3, .5]) }), acostado({ hip: [0, .17, 0], p: -97, cur: 7, a: D([.2, -.85, .5], [-.8, -.3, .5]) }), { seg: 4.5 });

/* ---------- casa / poco material ---------- */
m('Sentadilla al aire o a silla/sofá', 'Siéntate hacia atrás y vuelve a subir', { a: D([.1, -1, .1], [0, -1, .2]), l: F(.17, .08, .08) }, { hip: [0, .55, -.24], p: 34, a: D([.05, -.05, 1], [-.02, 0, 1]), l: F(.17, .08, .08, [.3, 0, 1]) }, { eq: [['silla', -.34]] });
c('Zancadas reversas o estáticas sin peso o con mochilas', 'Da el paso hacia atrás y baja', t => { const u = t % 1, k = Math.sin(u * Math.PI) ** 2, par = Math.floor(t) % 2, q = Math.min(1, k * 1.5), l = [F(.12, .08, .12), F(.12, .08 + .06 * q + .08 * Math.sin(q * Math.PI), .12 - .72 * q, [0, -.6 * q, 1])], a = D([.3, -1, -.1], [-.55, .2, .8]); return { hip: [0, .93 - .4 * k, -.05 - .12 * k], a: [a, a], l: par ? [l[1], l[0]] : l } }, { seg: 3 });
m('Puente de glúteo a dos piernas o a una', 'Con una pierna estirada: sube la cadera', acostado({ lD: PIERNA([0, .35, 1], [0, .35, 1], [0, 1, 0]) }), acostado({ hip: [0, .375, -.06], p: -118, lD: PIERNA([0, .75, .65], [0, .75, .65], [0, .6, -.8]) }));
{ const a = linea(.86, .12), b = linea(.62, .12); m('Flexiones en suelo, inclinadas o de rodillas', 'Manos en alto para que sea más fácil', { ...a, a: T(.26, .48, a.zs + .05, [.7, -.3, -1]) }, { ...b, a: T(.26, .48, a.zs + .05, [.7, .2, -1]) }, { eq: [['caja', [0, .23, a.zs + .1], [.8, .46, .3]]] }) }
m('Remo con toalla o sábana en puerta, o en mesa resistente', 'Échate atrás y tira con los codos', { hip: [0, .86, -.18], p: -20, a: T(.08, 1.12, .42, [.5, -.4, -1]), l: F(.14, .08, .2) }, { hip: [0, .92, .03], p: -6, a: T(.14, 1.12, .2, [.6, -.3, -1]), l: F(.14, .08, .2) }, { eq: [['toalla', [0, 1.12, .7]]] });
m('Fondos en silla o borde de sofá estable', 'Manos en el borde: baja flexionando codos', { hip: [0, .54, .14], a: T(.21, .48, -.08, [.15, 0, -1]), l: F(.13, .08, .62, [0, 1, .3]) }, { hip: [0, .28, .16], a: T(.21, .48, -.08, [.15, 0, -1]), l: F(.13, .08, .62, [0, 1, .3]) }, { eq: [['silla', -.27]] });
const mixto = (cur, l) => acostado({ a: D([.35, -1, 0], [.2, -1, 0]), cur, l });
m('Planchas, crunch y elevaciones de piernas en colchoneta', 'Circuito de abdomen en el suelo', mixto(4, PIERNA([0, .1, 1], [0, .08, 1], [0, 1, 0])), mixto(28, PIERNA([0, 1, .1], [0, 1, .1], [0, 0, -1])));
c('Caminata inclinada en trotadora (15–20 min, 8–12 %)', 'Paso largo y constante en subida', t => paso(t, { paso: 29, rodilla: 65, muslo: 9, lean: 13, alto: .97, rebote: .02 }), { seg: 1.8, eq: [['cinta', 7]] });

/* ---------- otros nombres usados en rutinas ---------- */
m('Buenos días a una pierna con peso corporal o mancuerna', 'En un pie: inclina el torso y vuelve', { a: D([.22, -1, .16], [.14, -1, .2]), lD: F(.1, .12, -.12, [0, 0, 1]) }, { hip: [0, .88, -.1], p: 80, cab: -30, a: D([.08, -.15, 1], [.04, -.15, 1]), lD: PIERNA([0, -.05, -1], [0, -.05, -1], [0, -1, 0]) }, { eq: ['mancuernasNeutro'] });
const rodillas = y => { const s = Math.asin((y - .1) / .93), p = 90 - s * 180 / Math.PI, z = -.3; return { hip: [0, .1 + .44 * Math.sin(s), z + .44 * Math.cos(s)], p, cab: -15, a: T(.26, .035, z + .93 * Math.cos(.55), [.7, 0, -1]), l: PIERNA([0, -Math.sin(s), -Math.cos(s)], [0, .5, -.87], [0, 0, -1]) } };
m('Flexiones con rodillas apoyadas', 'Rodillas en el suelo y cuerpo en línea', rodillas(.58), rodillas(.24));
m('Press de hombros con mancuernas en banco sin respaldo (exigencia de core)', 'Sin respaldo: abdomen firme', sentado({ a: pressA }), sentado({ a: pressB }), { eq: [...eqAsiento, 'mancuernas'] });
m('Remo con mochila a dos manos', 'Inclinado: lleva la mochila al abdomen', inclinadoRemo({ a: D([.04, -.2, .98], [-.22, -.18, .96]) }), inclinadoRemo({ a: D([.55, -.8, -.25], [-.5, -.02, .86]) }), { eq: [['mochila']] });
m('Remo con mochila a una mano', 'Un brazo a la vez, sin girar el torso', { ...inclinadoRemo(), l: F(.16, .08, .2), lD: F(.16, .08, -.3), aI: D([.34, -.4, .85], [.22, -.4, .89]), aD: T(.14, .66, .34) }, { ...inclinadoRemo(), l: F(.16, .08, .2), lD: F(.16, .08, -.3), aI: D([.55, -.35, -.76], [.2, -.6, .77]), aD: T(.14, .66, .34) }, { eq: [['mochila', 'I']] });

const limpio = s => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();
const vacias = new Set('con de en a o y la el al del para por sin un una los las mancuernas mancuerna barra polea maquina banco banca'.split(' '));
const palabras = s => new Set(limpio(s).split(/[^a-z0-9]+/).filter(w => w && !vacias.has(w)).map(w => w.replace(/(es|s)$/, '')));
// por nombre exacto; si el coach escribió otro nombre, el más parecido
export function buscar(nombre) {
  const q = limpio(nombre); let mejor = null, puntos = 0;
  const qp = palabras(nombre);
  for (const k in MOV) {
    if (limpio(k) === q) return MOV[k];
    const kp = palabras(k), comun = [...qp].filter(w => kp.has(w)).length;
    let p = comun / (qp.size + kp.size - comun || 1);
    if (limpio(k).startsWith(q) && q.length > 5) p += .5;
    if ([...qp][0] && [...qp][0] === [...kp][0]) p += .15;
    if (p > puntos) { puntos = p; mejor = MOV[k] }
  }
  return puntos >= .3 ? mejor : null;
}

// en estos, el primer tramo del recorrido es la bajada (fase lenta)
{
  ['Press de banca plano con barra', 'Press en banca con mancuernas en agarre neutro', 'Fondos en paralelas inclinados hacia adelante', 'Flexiones de brazos (push-ups) estándar', 'Flexiones declinadas con pies elevados', 'Press inclinado en smith machine', 'Sentadilla trasera con barra (high bar / low bar)', 'Sentadilla frontal con barra o mancuernas', 'Prensa inclinada de piernas', 'Peso muerto rumano con barra o mancuernas', 'Sentadilla búlgara con pie trasero elevado', 'Press francés (skull crushers) con barra Z o mancuernas', 'Extensión por encima de la cabeza con mancuerna o polea', 'Fondos en paralelas para tríceps o entre bancos', 'Press de banca con agarre cerrado', 'Rueda abdominal (ab wheel rollout)', 'Sentadilla al aire o a silla/sofá', 'Flexiones en suelo, inclinadas o de rodillas', 'Fondos en silla o borde de sofá estable', 'Buenos días a una pierna con peso corporal o mancuerna', 'Flexiones con rodillas apoyadas'].forEach(n => { if (MOV[n]) MOV[n].baja = true; else console.warn('sin movimiento', n) });
  MOV['Peso muerto convencional con barra'].arco = .15;
  MOV['Remo con barra inclinado (Pendlay / pronado)'].arco = .08;
  // movilidad: sin indicador de esfuerzo
  Object.keys(MOV).filter(n => /Retracción|Extensión torácica|Ángeles en pared|Activación escapular|Estiramiento|Dorsiflexión|Basculación|Dead bug|Bird-dog/.test(n)).forEach(n => MOV[n].sinFase = true);
  // que la pared no tape a la persona
  Object.keys(MOV).filter(n => /Dorsiflexión/.test(n)).forEach(n => MOV[n].ang = 1.55);
  // pies fijos: el mismo apoyo al inicio y al final del recorrido
  Object.keys(MOV).filter(n => /Sentadilla (trasera|frontal)|Thrusters|Kettlebell swings|Remo invertido/.test(n)).forEach(n => { const d = MOV[n]; if (d.A?.l?.t && d.B?.l) d.B.l = { ...d.B.l, t: d.A.l.t } });
  // extensión y curl: la cámara parte por el lado sin torre para que se vea la pierna
  Object.keys(MOV).filter(n => /Extensión de cuádriceps|Curl femoral (sentado|tumbado)/.test(n)).forEach(n => MOV[n].ang = -1.15);
  // sentadillas: puntas un poco hacia afuera y rodillas siguiendo la punta del pie
  ['Sentadilla trasera con barra (high bar / low bar)', 'Sentadilla frontal con barra o mancuernas', 'Sentadilla al aire o a silla/sofá'].forEach(n => { const d = MOV[n]; [d.A, d.B].forEach(p => { if (p.l) p.l = { ...p.l, pie: [.32, 0, 1], polo: [.32, 0, 1] } }) });
  // sentadilla con barra: misma profundidad que la versión aprobada (cadera a la altura de la rodilla)
  Object.assign(MOV['Sentadilla trasera con barra (high bar / low bar)'].B, { hip: [0, .43, -.17], p: 38 });
}
