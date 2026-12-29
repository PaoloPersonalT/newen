// Piezas y máquinas de gimnasio. Cada equipo devuelve (si se mueve) una función que sigue a la persona.
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.min.js';

export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), ARRIBA = V(0, 1, 0), RAD = Math.PI / 180;
export const mat = (color, rough = .65, metal = 0) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal });
export const M = { piel: mat('#e6ae86'), polera: mat('#2563eb'), corto: mat('#1e293b'), pelo: mat('#3a2416', .9), zapato: mat('#f8fafc', .5), suela: mat('#10b981'), ojo: mat('#1f2937'),
  acero: mat('#3b424d', .38, .75), cromo: mat('#e2e8f0', .14, .95), goma: mat('#15181d', .85, .05), cojin: mat('#1b1e24', .6, 0), placa: mat('#22262e', .38, .75), disco: mat('#181b20', .85, .05),
  rojo: mat('#d9363e', .5, .15), azul: mat('#2f6fe0', .5, .15), amarillo: mat('#eab308', .5), madera: mat('#b98048', .75), maderaO: mat('#7a5230', .8), pantalla: new THREE.MeshBasicMaterial({ color: '#38e0b0' }),
  cable: mat('#0c0e12', .5, .4), cuerda: mat('#c9973f', .95), banda: mat('#f43f5e', .6), pelota: mat('#0ea5e9', .55), tela: mat('#e5e7eb', .9), pared: mat('#aab6c9', .95) };
export const G = { esfera: new THREE.SphereGeometry(1, 24, 18), caja: new THREE.BoxGeometry(1, 1, 1) };
const cache = new Map(), geo = (k, f) => { if (!cache.has(k)) cache.set(k, f()); return cache.get(k) };
export const cil = (r1, r2, seg = 20) => geo(`c${r1}:${r2}:${seg}`, () => new THREE.CylinderGeometry(r2, r1, 1, seg, 1));
const toro = (r, t) => geo(`t${r}:${t}`, () => new THREE.TorusGeometry(r, t, 10, 32));
// caja con cantos redondeados (tapizados y piezas)
export const redonda = (w, h, d, r) => geo(`r${w}:${h}:${d}:${r}`, () => {
  const b = Math.min(r, w / 2 - .001, h / 2 - .001, d / 2 - .001), x = w / 2 - b, y = h / 2 - b, s = new THREE.Shape();
  s.moveTo(-x, -h / 2 + b); s.lineTo(x, -h / 2 + b); s.lineTo(x, y); s.lineTo(-x, y); s.lineTo(-x, -h / 2 + b);
  const g = new THREE.ExtrudeGeometry(s, { depth: d - 2 * b, bevelThickness: b, bevelSize: b, bevelSegments: 4, curveSegments: 4 }); g.translate(0, 0, -(d - 2 * b) / 2); return g });
export function malla(g, m, padre) { const x = new THREE.Mesh(g, m); x.castShadow = true; x.receiveShadow = true; padre.add(x); return x }
export function bola(padre, m, r) { const x = malla(G.esfera, m, padre); x.scale.setScalar(r); return x }
export function tramo(padre, m, r1, r2) {
  const c = malla(cil(r1, r2), m, padre), a = bola(padre, m, r1), b = bola(padre, m, r2);
  return (p, q) => { const d = q.clone().sub(p), l = d.length() || 1e-4; c.position.copy(p).addScaledVector(d, .5); c.scale.set(1, l, 1); c.quaternion.setFromUnitVectors(ARRIBA, d.divideScalar(l)); a.position.copy(p); b.position.copy(q) };
}
const P3 = a => Array.isArray(a) ? V(...a) : a.clone();
// tubo fijo entre dos puntos
// las estructuras gruesas son perfiles de acero con cantos suaves y tapas, como en las máquinas comerciales
const tubo = (g, a, b, r = .03, m = M.acero) => {
  const p = P3(a), q = P3(b);
  if (m !== M.acero || r < .028) { const f = tramo(g, m, r, r); f(p, q); return f }
  const d = q.clone().sub(p), l = d.length() || 1e-4, x = malla(redonda(r * 1.75, Math.round((l + r) * 500) / 500, r * 1.75, r * .34), m, g);
  d.divideScalar(l); x.position.copy(p).addScaledVector(d, l / 2); x.quaternion.setFromUnitVectors(ARRIBA, d);
  [p, q].forEach((e, i) => { const t = malla(redonda(r * 1.9, .012, r * 1.9, .005), M.goma, g); t.position.copy(e).addScaledVector(d, (i ? 1 : -1) * r * .52); t.quaternion.copy(x.quaternion) });
  return null };
// calcomanías: marca y peso
const texturas = new Map();
const textura = (k, w, h, pinta) => { if (!texturas.has(k)) { const c = document.createElement('canvas'); c.width = w; c.height = h; pinta(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; texturas.set(k, new THREE.MeshBasicMaterial({ map: t, transparent: true })) } return texturas.get(k) };
const letras = (x, txt, cx, cy, px, color) => { x.fillStyle = color; x.font = `800 ${px}px system-ui, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(txt, cx, cy) };
const marca = () => textura('marca', 512, 72, (x, w, h) => { x.fillStyle = '#d9363e'; x.fillRect(0, 0, w, h); letras(x, 'NEWEN KA KIMÜN', w / 2, h / 2 + 2, 46, '#fff') });
const ficha = () => textura('ficha', 200, 260, (x, w, h) => { x.fillStyle = '#eef1f6'; x.fillRect(0, 0, w, h); x.fillStyle = '#d9363e'; x.fillRect(0, 0, w, 44); letras(x, 'NEWEN', w / 2, 24, 30, '#fff');
  x.strokeStyle = '#1f2937'; x.lineWidth = 9; x.lineCap = 'round'; x.beginPath(); x.arc(100, 82, 16, 0, 7); x.moveTo(100, 100); x.lineTo(100, 160); x.lineTo(72, 205); x.moveTo(100, 160); x.lineTo(128, 205); x.moveTo(56, 92); x.lineTo(100, 118); x.lineTo(144, 92); x.stroke();
  [222, 238].forEach((y, i) => { x.fillStyle = '#9aa4b5'; x.fillRect(24, y, i ? 110 : 152, 7) }) });
const pesoDisco = n => textura('kg' + n, 256, 256, x => { letras(x, n + ' KG', 128, 58, 34, '#e5e7eb'); letras(x, 'NEWEN', 128, 200, 30, '#e5e7eb') });
function cartel(g, m, w, h, pos, ry = 0) { const c = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); c.position.set(...pos); c.rotation.y = ry; g.add(c); return c }
const linea = (g, m = M.cable, r = .007) => tramo(g, m, r, r);
const bloque = (g, m, pos, tam, r = .012) => { const x = malla(redonda(tam[0], tam[1], tam[2], r), m, g); x.position.set(...pos); return x };
function disco(g, m, r, ancho, pos, eje = 'x', seg = 32) { const c = malla(cil(r, r, seg), m, g); c.scale.y = ancho; if (eje === 'x') c.rotation.z = Math.PI / 2; else if (eje === 'z') c.rotation.x = Math.PI / 2; c.position.set(...pos); return c }
function aro(g, m, r, t, pos, eje = 'x') { const c = malla(toro(r, t), m, g); if (eje === 'x') c.rotation.y = Math.PI / 2; else if (eje === 'y') c.rotation.x = Math.PI / 2; c.position.set(...pos); return c }
const polea = (g, pos, eje = 'x') => { disco(g, M.goma, .052, .022, pos, eje); aro(g, M.cromo, .045, .006, pos, eje); disco(g, M.cromo, .012, .05, pos, eje) };
// disco olímpico
function plato(g, r, x, color = M.disco) { disco(g, color, r, .038, [x, 0, 0]); aro(g, color, r - .012, .014, [x, 0, 0]); disco(g, M.cromo, r * .24, .046, [x, 0, 0]); if (r > .1) [-1, 1].forEach(s => cartel(g, pesoDisco(r > .16 ? 20 : r > .13 ? 15 : 10), r * 1.7, r * 1.7, [x + s * .0345, 0, 0], s * Math.PI / 2)); if (color === M.disco) aro(g, M.rojo, r * .62, .007, [x + Math.sign(x || 1) * .02, 0, 0]) }
const grupo = (padre, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); padre.add(g); return g };

function barra(g, largo, r, ez) {
  const x = grupo(g); tubo(x, [-largo / 2, 0, 0], [largo / 2, 0, 0], .013, M.cromo); if (!ez && largo > 1) [[-.42, -.14], [-.05, .05], [.14, .42]].forEach(([a, b]) => tubo(x, [a, 0, 0], [b, 0, 0], .0138, M.acero));
  [-1, 1].forEach(s => { tubo(x, [s * (largo / 2 - .2), 0, 0], [s * largo / 2, 0, 0], .024, M.cromo); disco(x, M.cromo, .036, .025, [s * (largo / 2 - .2), 0, 0]);
    if (r > .02) { plato(x, r, s * (largo / 2 - .15)); if (r > .13) plato(x, r * .78, s * (largo / 2 - .1), M.azul); disco(x, M.acero, .034, .03, [s * (largo / 2 - .055), 0, 0]); aro(x, M.rojo, .03, .006, [s * (largo / 2 - .055), 0, 0]); disco(x, M.cromo, .027, .006, [s * (largo / 2), 0, 0]) } });
  if (ez) [[-.2, -.1], [.1, .2]].forEach(([a, b]) => { const m = (a + b) / 2; tubo(x, [a, 0, 0], [m, -.035, 0], .016, M.cromo); tubo(x, [m, -.035, 0], [b, 0, 0], .016, M.cromo) });
  return x;
}
function mancuerna(g) { const x = grupo(g); tubo(x, [-.08, 0, 0], [.08, 0, 0], .014, M.cromo); [-1, 1].forEach(s => { disco(x, M.goma, .062, .05, [s * .092, 0, 0], 'x', 6); disco(x, M.cromo, .024, .012, [s * .122, 0, 0]) }); return x }
function pesaRusa(g) { const x = grupo(g); bola(x, M.disco, .105).position.y = -.135; disco(x, M.disco, .06, .02, [0, -.232, 0], 'y'); aro(x, M.disco, .062, .018, [0, -.035, 0], 'z'); aro(x, M.amarillo, .028, .007, [0, -.035, 0], 'y'); return x }

/* ---------- torre de placas ---------- */
// ref(j) devuelve un punto del cuerpo: cuanto más se aleja del inicio, más suben las placas
function torre(g, x, z, alto, ref, rot = 0) {
  const t = grupo(g, x, 0, z); t.rotation.y = rot;
  bloque(t, M.acero, [0, .025, 0], [.46, .05, .26]);
  [-.19, .19].forEach(s => tubo(t, [s, .02, 0], [s, alto, 0], .03));
  tubo(t, [-.19, alto, 0], [.19, alto, 0], .034);
  [-.085, .085].forEach(s => tubo(t, [s, .05, 0], [s, alto - .04, 0], .009, M.cromo));
  const placa = y => bloque(t, M.placa, [0, y, 0], [.27, .038, .12], .008);
  for (let i = 0; i < 6; i++) placa(.075 + i * .043);
  const movil = grupo(t); for (let i = 6; i < 13; i++) movil.add(placa(.075 + i * .043));
  for (let i = 6; i < 13; i++) movil.add(bloque(t, M.tela, [-.09, .075 + i * .043, .062], [.035, .012, .004], .001));
  movil.add(bloque(t, M.amarillo, [0, .333, .066], [.045, .018, .02], .004));
  const c = linea(t); polea(t, [0, alto - .07, 0]);
  bloque(t, M.acero, [0, alto + .045, 0], [.46, .05, .14], .014); cartel(t, marca(), .42, .045, [0, alto + .045, .0715]); cartel(t, marca(), .42, .045, [0, alto + .045, -.0715], Math.PI);
  bloque(t, M.placa, [.19, 1.12, .036], [.105, .14, .006], .002); cartel(t, ficha(), .095, .128, [.19, 1.12, .0405]); [-1, 1].forEach(s => { bloque(t, M.goma, [s * .2, .012, .11], [.07, .024, .07], .008); bloque(t, M.goma, [s * .2, .012, -.11], [.07, .024, .07], .008); [.1, alto - .02].forEach(y => disco(t, M.cromo, .014, .012, [s * .19, y, .033], 'z', 12)) });
  [-.05, .05].forEach(x => bloque(t, M.acero, [x, alto - .07, 0], [.012, .13, .05], .003));
  for (let i = 0; i < 6; i++) bloque(t, M.tela, [-.09, .075 + i * .043, .062], [.035, .012, .004], .001);
  let r0 = null;
  const mover = j => { const p = ref(j); r0 ||= p.clone(); const h = Math.min(Math.max(0, alto - .85), p.distanceTo(r0) * .65); movil.position.y = h; c(V(0, .6 + h, 0), V(0, alto - .07, 0)) };
  return { mover, cima: V(x, alto - .02, z) };
}

/* ---------- equipos ---------- */
export function equipo(g, def) {
  const [tipo, ...p] = Array.isArray(def) ? def : [def];
  const mano = (j, i) => j.lados[i].mano, medio = j => mano(j, 0).clone().add(mano(j, 1)).multiplyScalar(.5);
  const tobillos = j => j.lados[0].tob.clone().add(j.lados[1].tob).multiplyScalar(.5), rodillas = j => j.lados[0].rod.clone().add(j.lados[1].rod).multiplyScalar(.5);
  const orientar = (o, a, b) => { const d = b.clone().sub(a); if (d.lengthSq() > 1e-6) o.quaternion.setFromUnitVectors(V(1, 0, 0), d.normalize()) };
  const EX = V(1, 0, 0);
  switch (tipo) {
    case 'barra': case 'ez': case 'barraCorta': { const b = barra(g, tipo === 'barra' ? 1.6 : tipo === 'ez' ? 1.08 : .7, tipo === 'barraCorta' ? .075 : tipo === 'ez' ? .11 : .17, tipo === 'ez');
      return j => { b.position.copy(medio(j)); orientar(b, mano(j, 1), mano(j, 0)) } }
    case 'barraEspalda': { const b = barra(g, 1.7, .19); return j => { b.position.copy(j.pecho).addScaledVector(j.fwd, -.135).addScaledVector(j.up, .03); b.quaternion.setFromUnitVectors(EX, j.lat) } }
    case 'barraCadera': { const b = barra(g, 1.6, .18); const c = linea(g, M.cojin, .045); return j => { b.position.copy(j.cadera).addScaledVector(j.fwd, .175).addScaledVector(j.up, .09); c(b.position.clone().add(V(-.18, 0, 0)), b.position.clone().add(V(.18, 0, 0))) } }
    case 'mancuernas': case 'mancuernasNeutro': case 'mancuernaD': case 'mancuernaI': case 'mancuernaIN': { const m = (tipo === 'mancuernaD' ? [1] : tipo === 'mancuernaI' || tipo === 'mancuernaIN' ? [0] : [0, 1]).map(i => [i, mancuerna(g)]);
      return j => m.forEach(([i, x]) => { x.position.copy(mano(j, i)); const l = j.lados[i]; let eje = tipo === 'mancuernaIN' ? j.fwd : j.lat; if (tipo === 'mancuernasNeutro') { const f = l.mano.clone().sub(l.codo).normalize(); eje = Math.abs(f.dot(j.lat)) > .7 ? j.fwd.clone().addScaledVector(f, -f.dot(j.fwd)) : f.cross(j.lat); eje.normalize() } x.quaternion.setFromUnitVectors(EX, eje) }) }
    case 'mancuernaCopa': { const x = mancuerna(g); x.rotation.z = Math.PI / 2; x.scale.setScalar(1.15); return j => { x.position.copy(medio(j)).addScaledVector(j.fwd, -.045) } }
    case 'disco': { const x = grupo(g); disco(x, M.disco, .17, .045, [0, 0, 0], 'z'); aro(x, M.disco, .155, .016, [0, 0, 0], 'z'); aro(x, M.rojo, .105, .008, [0, 0, .024], 'z'); disco(x, M.cromo, .038, .055, [0, 0, 0], 'z'); return j => { x.position.copy(medio(j)) } }
    case 'rusa': { const x = pesaRusa(g); return j => { const l = medio(j); x.position.copy(l); x.quaternion.setFromUnitVectors(V(0, -1, 0), l.clone().sub(j.pecho).normalize()) } }
    case 'rusas': { const m = [pesaRusa(g), pesaRusa(g)]; return j => m.forEach((x, i) => x.position.copy(mano(j, i))) }
    case 'mochila': { const x = grupo(g); bloque(x, M.azul, [0, -.11, 0], [.24, .18, .11], .045); bloque(x, M.goma, [0, -.13, .058], [.16, .09, .02], .009); aro(x, M.goma, .05, .011, [0, -.02, 0], 'z'); tubo(x, [-.08, -.035, .058], [.08, -.035, .058], .004, M.cromo);
      const c = [linea(g, M.goma, .012), linea(g, M.goma, .012)]; return j => { x.position.copy(p[0] === 'I' ? mano(j, 0) : medio(j)); if (p[0] !== 'I') c.forEach((v, i) => v(mano(j, i), x.position.clone().add(V((i ? -1 : 1) * .1, -.05, 0)))) } }

    /* poleas: torre con placas, cable por las roldanas y agarre */
    case 'polea': { const [a, modo = 'ambas', brazo] = p, doble = modo === 'doble';
      const torres = (doble ? [1, -1] : [null]).map(s => {
        const x = s === null ? a[0] : s * a[0], y = a[1], z = a[2], d = (doble || Math.abs(x) > Math.abs(z)) ? V(Math.sign(x) || 1, 0, 0) : V(0, 0, Math.sign(z) || 1);
        const alto = Math.max(y + .12, 1.95), base = V(x, 0, brazo ?? z).addScaledVector(d, .17), rot = Math.atan2(d.x, d.z);
        const t = torre(g, base.x, base.z, alto, doble ? j => mano(j, s > 0 ? 0 : 1) : medio, rot);
        const col = base.clone().addScaledVector(d, -.1).setY(alto - .04);
        if (brazo !== undefined) { // brazo superior desde la columna hasta la polea
          tubo(g, [x, y + .1, brazo + .07], [x, y + .1, z - .05], .034); tubo(g, [x, y + .1, z], [x, y + .03, z], .016); polea(g, [x, y + .06, brazo + .07], 'x'); tubo(g, [x, y + .165, brazo + .07], [x, y + .11, z], .006, M.cable) }
        tubo(g, col, col.clone().setY(.05), .006, M.cable); tubo(g, t.cima.clone().setY(alto - .04), col, .02);
        if (brazo === undefined) bloque(g, M.acero, [(x + col.x) / 2, y, (z + col.z) / 2], [.07, .09, .07]); polea(g, [x, y, z], Math.abs(d.x) ? 'z' : 'x');
        return { t, exit: V(x, y, z) } });
      if (doble) tubo(g, torres[0].t.cima, torres[1].t.cima, .036);
      const sube = j => torres.forEach(o => o.t.mover(j));
      if (modo === 'barra') { const b = grupo(g), c = linea(g), eje = linea(g, M.cromo, .016), asa = [linea(g, M.goma, .022), linea(g, M.goma, .022)];
        return j => { sube(j); const m = medio(j); b.position.copy(m); const d = mano(j, 0).clone().sub(mano(j, 1)); const l = d.length() / 2 + .09; d.normalize();
          const i = m.clone().addScaledVector(d, l), k = m.clone().addScaledVector(d, -l); asa[0](m.clone().addScaledVector(d, l - .2), i.clone().add(V(0, -.04, 0))); asa[1](m.clone().addScaledVector(d, -l + .2), k.clone().add(V(0, -.04, 0))); eje(m.clone().addScaledVector(d, l - .2), m.clone().addScaledVector(d, -l + .2)); c(torres[0].exit, m) } }
      if (modo === 'cuerda') { const c = linea(g), r = [linea(g, M.cuerda, .016), linea(g, M.cuerda, .016)], n = [bola(g, M.goma, .028), bola(g, M.goma, .028)], u = bola(g, M.cromo, .024);
        return j => { sube(j); const e = torres[0].exit, m = medio(j), nudo = m.clone().addScaledVector(e.clone().sub(m).normalize(), .2); u.position.copy(nudo); c(e, nudo); r.forEach((v, i) => { v(nudo, mano(j, i)); n[i].position.copy(mano(j, i)).addScaledVector(mano(j, i).clone().sub(nudo).normalize(), .06) }) } }
      const lados = modo === 'I' ? [0] : modo === 'D' ? [1] : [0, 1], asas = lados.map(() => ({ c: linea(g), t: [linea(g, M.cromo, .006), linea(g, M.cromo, .006)], g: linea(g, M.goma, .022) }));
      return j => { sube(j); asas.forEach((h, n) => { const i = lados[n], e = torres[doble ? i : 0].exit, m = mano(j, i), d = e.clone().sub(m).normalize(); let q = V(1, 0, 0).applyQuaternion(j.q); q.addScaledVector(d, -q.dot(d)); if (q.lengthSq() < .1) q = V(0, 0, 1).addScaledVector(d, -d.z); q.normalize().multiplyScalar(.06);
        const u = m.clone().addScaledVector(d, .1), x = m.clone().add(q), y = m.clone().sub(q); h.g(x, y); h.t[0](u, x); h.t[1](u, y); h.c(e, u) }) } }

    /* máquinas de placas con brazos */
    case 'palanca': { const [piv, en = 'mano'] = p, atras = piv[2] > 0 ? piv[2] + .28 : piv[2] - .28, alto = Math.max(piv[1] + .2, 1.45);
      const t = torre(g, 0, atras, alto, medio);
      const asas = [1, -1].map(s => { const x = s * piv[0]; tubo(g, [x, .04, piv[2]], [x, piv[1], piv[2]], .036); tubo(g, [x, .04, piv[2]], [x * .5, .04, atras], .03); tubo(g, [x, piv[1], piv[2]], [s * .19, Math.min(alto, piv[1] + .15), atras], .026);
        disco(g, M.cromo, .062, .09, [x, piv[1], piv[2]], 'x'); disco(g, M.goma, .045, .105, [x, piv[1], piv[2]], 'x'); disco(g, M.rojo, .024, .115, [x, piv[1], piv[2]], 'x'); bloque(g, M.goma, [x, .016, piv[2]], [.11, .032, .11], .01); return { b: linea(g, M.acero, .03), k: linea(g, M.acero, .026), p: grupo(g), a: linea(g, en === 'codo' ? M.cojin : M.goma, en === 'codo' ? .06 : .024) } });
      asas.forEach(a => disco(a.p, M.disco, .085, .04, [0, 0, 0]));
      tubo(g, [-piv[0], .04, piv[2]], [piv[0], .04, piv[2]], .03);
      return j => { t.mover(j); asas.forEach((a, i) => { const s = i ? -1 : 1, o = V(s * piv[0], piv[1], piv[2]), h = en === 'codo' ? j.lados[i].codo.clone().add(V(s * .1, .05, 0)) : mano(j, i), d = h.clone().sub(o).normalize();
        a.b(o, h); const c = o.clone().addScaledVector(d, -.22); a.k(o, c); a.p.position.copy(c); const f = mano(j, i).clone().sub(j.lados[i].codo).normalize(), eje = (en !== 'codo' && Math.abs(f.y) > .6 ? j.fwd.clone().addScaledVector(f, -f.dot(j.fwd)).normalize() : V(0, 1, 0)).multiplyScalar(.07); a.a(h.clone().sub(eje), h.clone().add(eje)) }) } }
    case 'maqPierna': { // extensión y curl: eje en la rodilla, rodillo en el tobillo y placas al costado
      const [cara = 1, lado = .62] = p; let listo = null;
      // punto de apoyo: parte baja de la canilla, por delante (extensión) o por detrás (curl)
      const apoyo = j => { const k = rodillas(j), t = tobillos(j), u = t.clone().sub(k).normalize(); return k.lerp(t, .82).add(V(0, u.z, -u.y).normalize().multiplyScalar(.108 * cara)) };
      return j => { if (!listo) { const k = rodillas(j), t = torre(g, lado + .1, k.z - .2, 1.35, tobillos, Math.PI / 2);
          tubo(g, [.34, .04, k.z], [.34, k.y, k.z], .034); tubo(g, [.34, .04, k.z], [lado, .04, k.z - .2], .03); tubo(g, [-.3, .04, k.z], [.34, .04, k.z], .03); tubo(g, [.34, k.y, k.z], t.cima, .014, M.cable);
          disco(g, M.cromo, .07, .08, [.33, k.y, k.z]); disco(g, M.goma, .05, .095, [.33, k.y, k.z]); listo = { o: V(.3, k.y, k.z), t, brazo: linea(g, M.acero, .028), eje: linea(g, M.cromo, .016), rod: linea(g, M.cojin, .066), tapa: [bola(g, M.cromo, .025), bola(g, M.cromo, .025)] } }
        listo.t.mover(j); const c = apoyo(j); listo.brazo(listo.o, V(.3, c.y, c.z)); listo.eje(V(.3, c.y, c.z), V(-.22, c.y, c.z)); listo.rod(c.clone().add(V(-.17, 0, 0)), c.clone().add(V(.17, 0, 0))); listo.tapa[0].position.set(-.24, c.y, c.z); listo.tapa[1].position.set(.3, c.y, c.z) } }
    case 'rodillo': { const [en, des = [0, 0, 0]] = p; const r = linea(g, M.cojin, .068), e = linea(g, M.acero, .02), s = linea(g, M.acero, .03);
      return j => { const c = (en === 'tobillo' ? tobillos(j) : en === 'muslo' ? j.lados[0].rod.clone().lerp(j.lados[0].cad, .25).add(j.lados[1].rod.clone().lerp(j.lados[1].cad, .25)).multiplyScalar(.5) : rodillas(j)).add(V(...des)); r(c.clone().add(V(-.2, 0, 0)), c.clone().add(V(.2, 0, 0))); e(c.clone().add(V(-.27, 0, 0)), c.clone().add(V(.33, 0, 0))); s(c.clone().add(V(.33, 0, 0)), V(.33, .03, c.z)) } }
    case 'prensa': { // prensa de 45°: carro sobre rieles con discos
      const u = V(0, .78, .625).normalize(), carro = grupo(g); carro.quaternion.setFromUnitVectors(V(0, 0, 1), u);
      bloque(carro, M.acero, [0, 0, .035], [.66, .5, .05]); bloque(carro, M.goma, [0, 0, .005], [.56, .42, .02]);
      [-1, 1].forEach(s => { tubo(carro, [s * .33, -.12, .06], [s * .62, -.12, .06], .024, M.cromo); const d = grupo(carro, s * .47, -.12, .06); plato(d, .2, 0); plato(d, .17, s * .05, M.azul); tubo(carro, [s * .3, -.2, .06], [s * .38, -.2, .12], .03) });
      let listo = false;
      return j => { const c = tobillos(j).addScaledVector(u, .11); carro.position.copy(c);
        if (!listo) { listo = true; [-1, 1].forEach(s => { const a = c.clone().addScaledVector(u, -.75).add(V(s * .38, -.06, .08)), b = c.clone().addScaledVector(u, .42).add(V(s * .38, -.06, .08)); tubo(g, a, b, .03, M.cromo); tubo(g, b, [b.x, .04, b.z + .15], .04); tubo(g, a, [a.x, .04, a.z], .04); tubo(g, [a.x, .04, a.z], [b.x, .04, b.z + .15], .035) });
          tubo(g, [-.38, .04, c.z + .7], [.38, .04, c.z + .7], .035); tubo(g, [-.38, .05, -.3], [.38, .05, -.3], .035) } } }
    case 'smith': { const [z] = p; [-1, 1].forEach(s => { tubo(g, [s * .74, .03, z], [s * .74, 2.05, z], .016, M.cromo); tubo(g, [s * .8, .03, z - .14], [s * .8, 2.1, z - .14], .038); tubo(g, [s * .8, .05, z - .4], [s * .8, .05, z + .45], .038); tubo(g, [s * .74, 2.05, z], [s * .8, 2.1, z - .14], .025);
        for (let y = .5; y < 1.9; y += .16) disco(g, M.acero, .014, .05, [s * .8, y, z - .09], 'z') }); tubo(g, [-.8, 2.1, z - .14], [.8, 2.1, z - .14], .038);
      const c = [1, -1].map(() => bloque(g, M.acero, [0, 1, z], [.08, .14, .09])); return j => c.forEach((x, i) => x.position.set((i ? -1 : 1) * .74, medio(j).y, z)) }
    case 'rack': { const [z, gancho, alto = 1.9, x = .6] = p; [-1, 1].forEach(s => { [z, z - .42].forEach(q => { tubo(g, [s * x, .03, q], [s * x, alto, q], .036); bloque(g, M.acero, [s * x, .012, q], [.13, .024, .13]) }); tubo(g, [s * x, alto, z], [s * x, alto, z - .42], .03); tubo(g, [s * x, .06, z - .42], [s * x, .06, z + .3], .03);
        tubo(g, [s * x, gancho, z], [s * x, gancho, z + .11], .022, M.cromo); tubo(g, [s * x, gancho, z + .11], [s * x, gancho + .07, z + .11], .02, M.cromo); for (let y = .4; y < alto - .1; y += .14) disco(g, M.goma, .012, .012, [s * x, y, z + .037], 'z') });
      tubo(g, [-x, alto, z - .42], [x, alto, z - .42], .03); return null }
    case 'barraFija': { const [y, z] = p; const x = .68;
      if (y < 1.4) { [-1, 1].forEach(s => { tubo(g, [s * x, .03, z], [s * x, y + .12, z], .042); tubo(g, [s * x, .045, z - .35], [s * x, .045, z + .35], .034) }); tubo(g, [-x, y, z], [x, y, z], .02, M.cromo); return null }
      [-1, 1].forEach(s => { [-.5, .5].forEach(d => { tubo(g, [s * x, .03, z + d], [s * x, y + .06, z + d], .04); bloque(g, M.acero, [s * x, .012, z + d], [.14, .024, .14]) }); tubo(g, [s * x, y + .06, z - .5], [s * x, y + .06, z + .5], .032); tubo(g, [s * x, .06, z - .5], [s * x, .06, z + .5], .03) });
      tubo(g, [-x, y + .06, z - .5], [x, y + .06, z - .5], .032); tubo(g, [-x, y, z], [x, y, z], .019, M.cromo); [-1, 1].forEach(s => tubo(g, [s * .34, y, z], [s * .52, y, z], .023, M.goma)); return null }
    case 'paralelas': { const [y, x = .3] = p; [-1, 1].forEach(s => { tubo(g, [s * x, y, -.22], [s * x, y, .3], .022, M.cromo); tubo(g, [s * x, y, -.02], [s * x, y, .22], .028, M.goma); tubo(g, [s * x, y, -.22], [s * .44, y - .08, -.46], .034); tubo(g, [s * .44, .04, -.46], [s * .44, y + .3, -.46], .04); tubo(g, [s * .44, .045, -.55], [s * .44, .045, .4], .036) });
      tubo(g, [-.44, y + .3, -.46], [.44, y + .3, -.46], .036); tubo(g, [-.44, .05, -.46], [.44, .05, -.46], .036); return null }

    /* bancos, apoyos y estructuras */
    case 'banco': { const [y, z0, z1, dx = 0] = p, c = (z0 + z1) / 2, l = z1 - z0; g.position.x = dx; [-1, 1].forEach(s => tubo(g, [s * .15, y - .012, z0 + .035], [s * .15, y - .012, z1 - .035], .006, M.rojo)); [z0 + .09, z1 - .09].forEach(z => [-1, 1].forEach(s => disco(g, M.cromo, .016, .012, [s * .036, y - .2, z]))); bloque(g, M.cojin, [0, y - .045, c], [.31, .09, l], .035); bloque(g, M.acero, [0, y - .11, c], [.09, .04, l * .86]);
      [z0 + .09, z1 - .09].forEach(z => { tubo(g, [0, .045, z], [0, y - .11, z], .034); tubo(g, [-.22, .035, z], [.22, .035, z], .032); [-.22, .22].forEach(x => bola(g, M.goma, .037).position.set(x, .035, z)) }); tubo(g, [0, .12, z0 + .09], [0, .12, z1 - .09], .022); return null }
    case 'respaldo': { const [a, b] = p, A = V(...a), B = V(...b), d = B.clone().sub(A), l = d.length(), x = grupo(g); x.position.copy(A).addScaledVector(d, .5); x.quaternion.setFromUnitVectors(ARRIBA, d.normalize());
      bloque(x, M.cojin, [0, 0, 0], [.3, l, .085], .035); [-1, 1].forEach(s => tubo(x, [s * .145, -l / 2 + .035, .034], [s * .145, l / 2 - .035, .034], .006, M.rojo)); bloque(x, M.acero, [0, 0, -.055], [.08, l * .8, .03]); tubo(g, [0, .045, x.position.z - .06], [0, x.position.y - .02, x.position.z - .04], .03); tubo(g, [-.2, .035, x.position.z - .06], [.2, .035, x.position.z - .06], .03); return null }
    case 'caja': { bloque(g, M.cojin, p[0], p[1], .035); return null }
    case 'madera': { const [pos, tam] = p; bloque(g, M.madera, pos, tam, .014); if (tam[1] > .3) { aro(g, M.maderaO, .06, .012, [pos[0] + tam[0] / 2 + .002, pos[1] + .06, pos[2]], 'x'); [-1, 1].forEach(s => bloque(g, M.maderaO, [pos[0], pos[1] + s * (tam[1] / 2 - .025), pos[2]], [tam[0] + .006, .03, tam[2] + .006], .008)) } return null }
    case 'vara': tubo(g, p[0], p[1], p[3] || .032, p[2] ? M.madera : M.acero); return null;
    case 'pared': { const [z] = p; const w = bloque(g, mat('#aab6c9', .95), [0, 1, z], [1.3, 2, .05]); w.castShadow = false; w.material.transparent = true; w.material.opacity = .45; return null }
    case 'foam': { const [c] = p; disco(g, M.pelota, .062, .52, c, 'x'); [-.18, -.06, .06, .18].forEach(d => aro(g, M.azul, .062, .006, [c[0] + d, c[1], c[2]])); return null }
    case 'silla': { const [z, y = .46, r = -1] = p; bloque(g, M.madera, [0, y - .03, z], [.44, .055, .4], .016); [-1, 1].forEach(a => [-1, 1].forEach(b => tubo(g, [a * .19, .02, z + b * .17], [a * .19, y - .05, z + b * .17], .023, M.maderaO))); bloque(g, M.madera, [0, y + .32, z + r * .2], [.44, .2, .04], .016); [-1, 1].forEach(a => { tubo(g, [a * .19, y, z + r * .2], [a * .19, y + .36, z + r * .2], .023, M.maderaO); tubo(g, [a * .19, .16, z - .17], [a * .19, .16, z + .17], .014, M.maderaO) }); return null }
    case 'escalones': { [0, 1, 2].forEach(i => { bloque(g, M.madera, [0, .09 * (i + 1), .2 + i * .28], [.82, .18 * (i + 1), .28], .01); bloque(g, M.goma, [0, .18 * (i + 1) + .005, .09 + i * .28], [.8, .012, .05], .004) }); return null }

    /* cardio */
    case 'cinta': { const [inc = 0] = p, c = grupo(g); c.rotation.x = -inc * RAD; bloque(c, M.goma, [0, -.04, -.02], [.56, .07, 1.7]); const rayas = []; for (let i = 0; i < 8; i++) rayas.push(bloque(c, M.placa, [0, -.003, 0], [.5, .004, .02], .001));
      [-1, 1].forEach(s => { bloque(c, M.acero, [s * .34, -.02, -.02], [.1, .1, 1.8], .03); tubo(g, [s * .36, 0, .72], [s * .36, 1.08, .66], .04); tubo(g, [s * .36, 1.05, .66], [s * .36, 1.0, .12], .025, M.cromo); tubo(g, [s * .36, 1.02, .44], [s * .36, 1.01, .2], .032, M.goma) });
      bloque(c, M.acero, [0, .03, .88], [.72, .17, .26], .06); tubo(g, [-.36, 1.08, .66], [.36, 1.08, .66], .03); const cons = bloque(g, M.acero, [0, 1.17, .68], [.46, .24, .07], .03); cons.rotation.x = .3; const pan = bloque(g, M.pantalla, [0, 1.18, .638], [.26, .12, .012], .003); pan.rotation.x = .3;
      return (j, t) => rayas.forEach((r, i) => r.position.z = .78 - ((t * .9 + i * .2) % 1.6)) }
    case 'bici': { const [tb] = p, recl = tb === 'recl', aire = tb === 'aire', zr = aire ? .56 : .46, rr = aire ? .3 : .24, rueda = grupo(g, 0, rr + .05, zr);
      aro(rueda, M.goma, rr, .028, [0, 0, 0]); disco(rueda, aire ? M.acero : M.placa, rr * (aire ? .45 : .82), .05, [0, 0, 0]); disco(rueda, M.cromo, .045, .09, [0, 0, 0]);
      for (let i = 0; i < (aire ? 10 : 5); i++) { const a = i * Math.PI * 2 / (aire ? 10 : 5); tubo(rueda, [0, 0, 0], [0, Math.cos(a) * rr, Math.sin(a) * rr], aire ? .022 : .01, aire ? M.acero : M.cromo) }
      const eje = V(0, .42, recl ? .46 : .08);
      tubo(g, [0, .1, -.34], [0, .1, zr + .1], .045); [-.34, zr + .1].forEach(z => { tubo(g, [-.27, .045, z], [.27, .045, z], .038); [-.27, .27].forEach(x => bola(g, M.goma, .045).position.set(x, .045, z)) });
      if (!recl) tubo(g, [0, .1, .02], [0, .67, -.25], .035); tubo(g, eje, [0, .1, .1], .045); tubo(g, [0, .12, .12], [0, .92, .42], .04); tubo(g, [0, .5, .2], [0, rr + .05, zr], .028); disco(g, M.cromo, .08, .07, [eje.x, eje.y, eje.z]);
      if (recl) { bloque(g, M.cojin, [0, .465, -.22], [.3, .085, .3], .035); const r = bloque(g, M.cojin, [0, .83, -.475], [.3, .56, .08], .035); r.rotation.x = -.3; tubo(g, [0, .1, -.3], [0, .5, -.25], .045) } else { bloque(g, M.cojin, [0, .695, -.26], [.15, .05, .24], .022); bloque(g, M.cojin, [0, .69, -.15], [.07, .04, .1], .018) }
      bloque(g, M.acero, [0, 1.07, .46], [.22, .13, .05], .02); bloque(g, M.pantalla, [0, 1.075, .43], [.15, .08, .01], .002);
      const b = [linea(g, M.cromo, .017), linea(g, M.cromo, .017)], ped = [bloque(g, M.goma, [0, 0, 0], [.11, .025, .14]), bloque(g, M.goma, [0, 0, 0], [.11, .025, .14])];
      const asas = aire ? [1, -1].map(() => [linea(g, M.acero, .026), linea(g, M.goma, .026)]) : (tubo(g, [-.24, 1.0, .38], [.24, 1.0, .38], .022, M.cromo), [-1, 1].forEach(s => tubo(g, [s * .14, 1.0, .38], [s * .24, 1.0, .38], .027, M.goma)), tubo(g, [0, .9, .42], [0, 1.02, .4], .03), null);
      return (j, t) => { rueda.rotation.x = t * (aire ? 9 : 7); b.forEach((v, i) => { const pie = j.lados[i].tob.clone().add(V(0, -.075, .05)); v(eje.clone().add(V(i ? -.08 : .08, 0, 0)), pie.clone().add(V(i ? .05 : -.05, 0, 0))); ped[i].position.copy(pie) }); asas && asas.forEach((a, i) => { const s = i ? -1 : 1, m = mano(j, i); a[0](V(s * .2, .32, .46), m); a[1](m.clone().add(V(0, -.05, 0)), m.clone().add(V(0, .08, 0))) }) } }
    case 'eliptica': { tubo(g, [0, .07, -.62], [0, .07, .6], .05); [-.62, .6].forEach(z => tubo(g, [-.3, .045, z], [.3, .045, z], .04)); tubo(g, [0, .06, .52], [0, 1.25, .46], .048); bloque(g, M.acero, [0, 1.34, .46], [.26, .18, .07], .03); bloque(g, M.pantalla, [0, 1.35, .42], [.17, .1, .012], .002);
      const rueda = grupo(g, 0, .3, -.54); disco(rueda, M.placa, .23, .09, [0, 0, 0]); aro(rueda, M.acero, .23, .025, [0, 0, 0]); tubo(rueda, [.06, -.17, 0], [.06, .17, 0], .018, M.cromo);
      const l = [1, -1].map(() => ({ riel: linea(g, M.acero, .028), pie: bloque(g, M.goma, [0, 0, 0], [.14, .04, .34], .015), br: linea(g, M.acero, .024), asa: linea(g, M.goma, .026) }));
      return (j, t) => { rueda.rotation.x = t * 6; l.forEach((o, i) => { const s = i ? -1 : 1, q = j.lados[i].tob, m = mano(j, i); o.pie.position.copy(q).add(V(0, -.09, .04)); o.riel(V(s * .14, .3, -.54), q.clone().add(V(0, -.11, .2))); o.br(V(s * .26, .2, .5), m); o.asa(m.clone().add(V(0, -.06, 0)), m.clone().add(V(0, .14, 0))) }) } }
    case 'escaladora': { const esc = []; for (let i = 0; i < 3; i++) { const e = grupo(g); bloque(e, M.goma, [0, 0, 0], [.56, .055, .2]); bloque(e, M.amarillo, [0, .03, -.08], [.56, .008, .03], .003); for (let k = 0; k < 4; k++) bloque(e, M.placa, [0, .029, -.035 + k * .035], [.5, .004, .01], .001); esc.push(e) }
      [-1, 1].forEach(s => { bloque(g, M.acero, [s * .36, .24, .1], [.09, .46, 1.0], .035); tubo(g, [s * .36, .05, .6], [s * .36, 1.3, .52], .045); tubo(g, [s * .36, 1.18, .5], [s * .36, .9, -.3], .022, M.cromo); tubo(g, [s * .36, 1.07, .2], [s * .36, .98, -.08], .03, M.goma); tubo(g, [s * .36, .3, -.36], [s * .36, .9, -.3], .03) });
      tubo(g, [-.36, 1.3, .52], [.36, 1.3, .52], .034); bloque(g, M.acero, [0, 1.42, .52], [.34, .2, .07], .03); bloque(g, M.pantalla, [0, 1.43, .48], [.22, .11, .012], .002);
      return (j, t) => esc.forEach((e, i) => { const u = ((i - t * 2) % 3 + 3) % 3; e.position.set(0, .06 + u * .17, -.35 + u * .27) }) }
    case 'remoErg': { tubo(g, [0, .17, -.78], [0, .17, .7], .042, M.cromo); const v = grupo(g, 0, .36, .84); disco(v, M.acero, .24, .14, [0, 0, 0]); aro(v, M.cromo, .24, .018, [.07, 0, 0]); aro(v, M.cromo, .24, .018, [-.07, 0, 0]); const asp = grupo(v); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; tubo(asp, [.085, 0, 0], [.085, Math.cos(a) * .21, Math.sin(a) * .21], .008, M.cromo) }
      tubo(g, [0, .02, .72], [0, .3, .84], .045); tubo(g, [0, .02, -.76], [0, .17, -.76], .038); [.72, -.76].forEach(z => tubo(g, [-.24, .035, z], [.24, .035, z], .032)); [-1, 1].forEach(s => { const pl = bloque(g, M.goma, [s * .13, .28, .52], [.11, .22, .035], .012); pl.rotation.x = .9 });
      tubo(g, [0, .4, .84], [0, .84, .66], .016); bloque(g, M.acero, [0, .92, .65], [.17, .14, .045], .016); bloque(g, M.pantalla, [0, .925, .622], [.12, .09, .01], .002);
      const silla = bloque(g, M.cojin, [0, .24, 0], [.25, .075, .24], .03), c = linea(g), asa = linea(g, M.goma, .022);
      return (j, t) => { asp.rotation.x = t * 9; silla.position.z = j.cadera.z; const m = medio(j); asa(mano(j, 0), mano(j, 1)); c(V(0, .42, .72), m) } }
    case 'ski': { [-1, 1].forEach(s => tubo(g, [s * .26, .03, .58], [s * .19, 2.12, .52], .038)); tubo(g, [-.19, 2.12, .52], [.19, 2.12, .52], .038); tubo(g, [-.34, .045, .58], [.34, .045, .58], .045); tubo(g, [0, .045, .2], [0, .045, .62], .038);
      disco(g, M.acero, .23, .12, [0, 1.62, .6], 'z'); aro(g, M.cromo, .23, .016, [0, 1.62, .53], 'z'); bloque(g, M.acero, [0, 1.3, .52], [.18, .13, .05], .016); bloque(g, M.pantalla, [0, 1.305, .49], [.12, .08, .01], .002); [-.2, .2].forEach(x => polea(g, [x, 2.07, .46]));
      const c = [linea(g), linea(g)], a = [linea(g, M.goma, .026), linea(g, M.goma, .026)]; return j => c.forEach((x, i) => { const m = mano(j, i); x(V((i ? -1 : 1) * .2, 2.07, .46), m); a[i](m.clone().add(V(-.055, 0, 0)), m.clone().add(V(.055, 0, 0))) }) }
    case 'trineo': { const x = grupo(g), [modo] = p; [-1, 1].forEach(s => { tubo(x, [s * .3, .045, -.36], [s * .3, .045, .36], .045); tubo(x, [s * .3, .045, -.36], [s * .3, .12, -.46], .04); tubo(x, [s * .28, .08, -.24], [s * .28, 1.08, -.24], .028); tubo(x, [s * .28, .8, -.24], [s * .28, 1.02, -.24], .034, M.goma) }); tubo(x, [-.3, .1, -.1], [.3, .1, -.1], .035); tubo(x, [-.3, .1, .2], [.3, .1, .2], .035); tubo(x, [0, .1, .05], [0, .55, .05], .026, M.cromo);
      [.16, .205, .25].forEach(y => disco(x, M.disco, .2, .04, [0, y, .05], 'y')); aro(x, M.rojo, .13, .008, [0, .272, .05], 'y');
      if (modo === 'tira') { x.position.z = 1.3; const c = [linea(g, M.cuerda, .016), linea(g, M.cuerda, .016)]; return j => c.forEach((v, i) => v(V((i ? -1 : 1) * .2, .2, 1.05), mano(j, i))) } x.position.z = .97; return null }
    case 'cuerdas': { bloque(g, M.acero, [0, .06, 1.55], [.34, .12, .2], .03); const n = 18, s = [0, 1].map(() => Array.from({ length: n }, () => linea(g, M.goma, .027)));
      return (j, t) => s.forEach((c, i) => { let a = mano(j, i); const m = a.clone(), fin = V((i ? -.08 : .08), .1, 1.5); c.forEach((v, k) => { const u = (k + 1) / n, q = m.clone().lerp(fin, u); q.y = m.y * Math.pow(1 - u, 1.4) + .06 + Math.sin(u * 14 - t * 25 + i * Math.PI) * .09 * (1 - u); v(a, q); a = q }) }) }
    case 'soga': { const n = 22, c = Array.from({ length: n }, () => linea(g, M.cuerda, .009)), a = [linea(g, M.goma, .022), linea(g, M.goma, .022)]; return (j, t) => { const i = mano(j, 0), k = mano(j, 1), ang = t * Math.PI * 4; let prev = i; const f = [0, 1].map(n => mano(j, n).clone().sub(j.lados[n].codo).normalize()); [i, k].forEach((m, n) => { const e = V(n ? -1 : 1, 0, 0).addScaledVector(f[n], n ? f[n].x : -f[n].x).normalize().multiplyScalar(.075); a[n](m.clone(), m.clone().add(e)) }); prev = i.clone().add(V(.075, 0, 0)); const fin = k.clone().add(V(-.075, 0, 0));
        const ini = prev.clone(); c.forEach((v, x) => { const u = (x + 1) / n, q = ini.clone().lerp(fin, u), s = Math.sin(u * Math.PI); q.y += -Math.cos(ang) * s * 1.02; q.z += Math.sin(ang) * s * 1.02; q.y = Math.max(q.y, .012); v(prev, q); prev = q }) } }
    case 'rueda': { const x = grupo(g); disco(x, M.goma, .095, .075, [0, 0, 0]); aro(x, M.amarillo, .055, .01, [.04, 0, 0]); aro(x, M.amarillo, .055, .01, [-.04, 0, 0]); tubo(x, [-.19, 0, 0], [.19, 0, 0], .015, M.cromo); [-1, 1].forEach(s => tubo(x, [s * .1, 0, 0], [s * .19, 0, 0], .024, M.goma)); return j => x.position.copy(medio(j)) }
    case 'toalla': { const [a] = p; const hoja = bloque(g, mat('#7a5230', .8), [a[0], 1.02, a[2] + .07], [.56, 2.04, .06]); hoja.material.transparent = true; hoja.material.opacity = .55; hoja.castShadow = false; [-.31, .31].forEach(x => tubo(g, [x, 0, a[2] + .07], [x, 2.08, a[2] + .07], .028, M.maderaO)); tubo(g, [-.31, 2.08, a[2] + .07], [.31, 2.08, a[2] + .07], .028, M.maderaO); bola(g, M.tela, .045).position.set(...a); bola(g, M.cromo, .032).position.set(.2, 1.0, a[2] + .02); const c = [linea(g, M.tela, .024), linea(g, M.tela, .024)]; return j => c.forEach((v, i) => v(V(...a), mano(j, i))) }
  }
  return null;
}
