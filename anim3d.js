// Animaciones 3D de Newen ka Kimün: un movimiento por ejercicio, con giro de 360°.
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.min.js';
import { buscar } from './movimientos.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), RAD = Math.PI / 180, ARRIBA = V(0, 1, 0);
const L = { torso: .52, brazo: .29, ante: .27, muslo: .44, pierna: .43, hombro: .2, cadera: .1 };

/* ---------- materiales y piezas ---------- */
const mat = (color, rough = .65, metal = 0) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal });
const M = { piel: mat('#e6ae86'), polera: mat('#2563eb'), corto: mat('#1e293b'), pelo: mat('#3a2416', .9), zapato: mat('#f8fafc', .5), suela: mat('#10b981'),
  negro: mat('#111827', .5, .3), disco: mat('#374151', .45, .4), metal: mat('#cbd5e1', .3, .8), marco: mat('#475569', .5, .6), tapiz: mat('#334155', .8), caja: mat('#a16207', .8), cuerda: mat('#d97706', .9), banda: mat('#f43f5e', .6), pelota: mat('#0ea5e9', .5), ojo: mat('#1f2937') };
const G = { esfera: new THREE.SphereGeometry(1, 24, 18), caja: new THREE.BoxGeometry(1, 1, 1) };
const cilindros = new Map();
const cil = (r1, r2) => { const k = r1 + ':' + r2; if (!cilindros.has(k)) cilindros.set(k, new THREE.CylinderGeometry(r2, r1, 1, 20, 1)); return cilindros.get(k) };
function malla(g, m, padre) { const x = new THREE.Mesh(g, m); x.castShadow = true; x.receiveShadow = true; padre.add(x); return x }
function bola(padre, m, r) { const x = malla(G.esfera, m, padre); x.scale.setScalar(r); return x }
// tramo redondeado entre dos puntos, con radios distintos en cada punta
function tramo(padre, m, r1, r2) {
  const c = malla(cil(r1, r2), m, padre), a = bola(padre, m, r1), b = bola(padre, m, r2);
  return (p, q) => { const d = q.clone().sub(p), l = d.length() || 1e-4; c.position.copy(p).addScaledVector(d, .5); c.scale.set(1, l, 1); c.quaternion.setFromUnitVectors(ARRIBA, d.divideScalar(l)); a.position.copy(p); b.position.copy(q) };
}

// cilindro plano (discos de las pesas), sin puntas redondeadas
function disco(padre, m, r, x, ancho, eje = 'x') { const c = malla(cil(r, r), m, padre); c.scale.y = ancho; if (eje === 'x') { c.rotation.z = Math.PI / 2; c.position.x = x } else { c.rotation.x = Math.PI / 2; c.position.z = x } return c }

/* ---------- personaje ---------- */
function personaje(escena) {
  const g = new THREE.Group(); escena.add(g);
  const lado = () => ({ muslo: tramo(g, M.piel, .078, .052), corto: tramo(g, M.corto, .09, .068), pierna: tramo(g, M.piel, .052, .032), gemelo: tramo(g, M.piel, .05, .04), brazo: tramo(g, M.piel, .048, .036), manga: tramo(g, M.polera, .062, .048), ante: tramo(g, M.piel, .038, .024), mano: bola(g, M.piel, .034), pie: zapato(g) });
  const lados = [lado(), lado()];
  const pelvis = new THREE.Group(), pecho = new THREE.Group(); g.add(pelvis, pecho);
  const cad = bola(pelvis, M.corto, 1); cad.scale.set(.155, .115, .11);
  const abd = malla(cil(.128, .138), M.polera, pelvis); abd.scale.set(1, .27, .72); abd.position.y = .15;
  const caja = malla(cil(.13, .185), M.polera, pecho); caja.scale.set(1, .22, .66); caja.position.y = .11;
  const hombros = bola(pecho, M.polera, 1); hombros.scale.set(.205, .09, .12); hombros.position.y = .22;
  const union = bola(pecho, M.polera, 1); union.scale.set(.132, .09, .095);
  const cuello = tramo(g, M.piel, .05, .045), cabeza = new THREE.Group(); g.add(cabeza);
  const craneo = bola(cabeza, M.piel, 1); craneo.scale.set(.105, .125, .11);
  const pelo = malla(new THREE.SphereGeometry(1, 24, 14, 0, Math.PI * 2, 0, Math.PI * .5), M.pelo, cabeza); pelo.scale.set(.113, .132, .119); pelo.position.set(0, .012, -.008); pelo.rotation.x = -.38;
  const nuca = bola(cabeza, M.pelo, 1); nuca.scale.set(.1, .085, .07); nuca.position.set(0, .01, -.055);
  [-1, 1].forEach(s => { const o = bola(cabeza, M.ojo, .012); o.position.set(s * .036, .012, .103); const c = malla(G.caja, M.pelo, cabeza); c.scale.set(.034, .008, .01); c.position.set(s * .037, .04, .104); bola(cabeza, M.piel, .022).position.set(s * .105, -.005, 0) });
  const nariz = bola(cabeza, M.piel, 1); nariz.scale.set(.015, .024, .022); nariz.position.set(0, -.015, .11);
  const boca = malla(G.caja, M.ojo, cabeza); boca.scale.set(.04, .007, .006); boca.position.set(0, -.052, .098);
  const pintar = j => {
    pelvis.position.copy(j.cadera); pelvis.quaternion.copy(j.q); pecho.position.copy(j.medio); pecho.quaternion.copy(j.q2);
    const base = j.pecho.clone().addScaledVector(j.up, .03), cab = base.clone().addScaledVector(j.cuello, .17).addScaledVector(j.fwd, j.cz);
    cuello(base, cab); cabeza.position.copy(cab); cabeza.quaternion.copy(j.qc);
    j.lados.forEach((l, i) => { const m = lados[i];
      m.muslo(l.cad, l.rod); m.corto(l.cad, l.cad.clone().lerp(l.rod, .6)); m.pierna(l.rod, l.tob); m.gemelo(l.rod.clone().lerp(l.tob, .12), l.rod.clone().lerp(l.tob, .42));
      m.brazo(l.hom, l.codo); m.manga(l.hom, l.hom.clone().lerp(l.codo, .5)); m.ante(l.codo, l.mano); m.mano.position.copy(l.mano);
      m.pie.position.copy(l.tob); m.pie.quaternion.copy(l.qpie) });
  };
  pintar.grupo = g; return pintar;
}
function zapato(g) {
  const z = new THREE.Group(); g.add(z);
  const c = bola(z, M.zapato, 1); c.scale.set(.058, .05, .125); c.position.set(0, -.025, .045);
  const s = malla(G.caja, M.suela, z); s.scale.set(.1, .022, .21); s.position.set(0, -.066, .045);
  return z;
}

/* ---------- cinemática ---------- */
function ik(r, t, l1, l2, polo) {
  const d = t.clone().sub(r); let n = d.length(); const u = n > 1e-5 ? d.divideScalar(n) : V(0, -1, 0);
  n = Math.min(Math.max(n, Math.abs(l1 - l2) + .02), l1 + l2 - .002);
  const a = (l1 * l1 - l2 * l2 + n * n) / (2 * n), h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  let p = polo.clone().addScaledVector(u, -polo.dot(u)); if (p.lengthSq() < 1e-6) p = V(0, 0, 1).addScaledVector(u, -u.z); p.normalize();
  return [r.clone().addScaledVector(u, a).addScaledVector(p, h), r.clone().addScaledVector(u, n)];
}
const unit = a => V(a[0], a[1], a[2]).normalize();
const giro = (a, b, k) => { const u = unit(a), q = new THREE.Quaternion().setFromUnitVectors(u, unit(b)); const r = u.applyQuaternion(new THREE.Quaternion().slerp(q, k)); return [r.x, r.y, r.z] };
const num = (a, b, k) => a + (b - a) * k;
const vec = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
// mezcla dos definiciones de extremidad: direcciones (giran) u objetivos (se desplazan)
function extremo(a, b, k) {
  const o = {};
  if (a.t) { o.t = vec(a.t, b.t || a.t, k); if (a.polo) o.polo = vec(a.polo, b.polo || a.polo, k); o.m = a.m }
  else { o.u = giro(a.u, (b.u || a.u), k); o.f = giro(a.f, (b.f || a.f), k) }
  o.pie = a.pie && b.pie ? vec(a.pie, b.pie, k) : a.pie;
  return o;
}
function postura(A, B, kA, kB, k, cruzado) {
  const o = { hip: vec(A.hip, B.hip, k) };
  for (const x of ['p', 'y', 'r', 'cur', 'tw', 'cab', 'cz', 'hombros']) o[x] = num(A[x] || 0, B[x] || 0, k);
  o.a = [extremo(A.aI || A.a, B.aI || B.a, kA), extremo(A.aD || A.a, B.aD || B.a, kB)];
  o.l = [extremo(A.lI || A.l, B.lI || B.l, cruzado ? kB : kA), extremo(A.lD || A.l, B.lD || B.l, cruzado ? kA : kB)];
  return o;
}
function esqueleto(o) {
  const e = (x, y, z) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x * RAD, y * RAD, z * RAD, 'YZX'));
  const yaw = e(0, o.y || 0, 0), q = e(o.p || 0, o.y || 0, o.r || 0), q2 = q.clone().multiply(e(o.cur || 0, o.tw || 0, 0));
  const cadera = V(...o.hip), medio = cadera.clone().add(V(0, L.torso / 2, 0).applyQuaternion(q));
  const up = V(0, 1, 0).applyQuaternion(q2), fwd = V(0, 0, 1).applyQuaternion(q2), lat = V(1, 0, 0).applyQuaternion(q2);
  const pecho = medio.clone().addScaledVector(up, L.torso / 2);
  const qc = q2.clone().multiply(e(o.cab || 0, -(o.tw || 0) * .6, 0)), cuello = V(0, 1, 0).applyQuaternion(qc);
  const lados = [1, -1].map((s, i) => {
    const hom = pecho.clone().addScaledVector(lat, s * L.hombro).addScaledVector(up, -.02 + (o.hombros || 0));
    const a = o.a[i], dir = d => lat.clone().multiplyScalar(s * d[0]).addScaledVector(up, d[1]).addScaledVector(fwd, d[2]).normalize();
    let codo, mano;
    if (a.t) [codo, mano] = ik(hom, V(s * a.t[0], a.t[1], a.t[2]), L.brazo, L.ante, dir(a.polo || [.5, -.3, -1]));
    else { codo = hom.clone().addScaledVector(dir(a.u), L.brazo); mano = codo.clone().addScaledVector(dir(a.f), L.ante) }
    const cad = cadera.clone().add(V(s * L.cadera, 0, 0).applyQuaternion(q));
    const l = o.l[i], mundo = d => V(s * d[0], d[1], d[2]).applyQuaternion(yaw);
    let rod, tob;
    if (l.t) [rod, tob] = ik(cad, V(s * l.t[0], l.t[1], l.t[2]), L.muslo, L.pierna, mundo(l.polo || [.1, 0, 1]));
    else { rod = cad.clone().addScaledVector(mundo(l.u).normalize(), L.muslo); tob = rod.clone().addScaledVector(mundo(l.f).normalize(), L.pierna) }
    // orientación del pie: la indicada, plano si está apoyado, o perpendicular a la canilla
    let punta = l.pie ? mundo(l.pie) : null;
    const eje = rod.clone().sub(tob).normalize();
    if (!punta) { punta = V(0, 0, 1).applyQuaternion(yaw); if (tob.y > .16 || Math.abs(eje.y) < .5) { punta = V(0, 0, 1).applyQuaternion(q); punta.addScaledVector(eje, -punta.dot(eje)); if (punta.lengthSq() < .01) punta = V(0, 1, 0).addScaledVector(eje, -eje.y) } }
    punta.normalize();
    const alto = eje.clone().addScaledVector(punta, -eje.dot(punta)).normalize(), lado = alto.clone().cross(punta).normalize();
    const qpie = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(lado, punta.clone().cross(lado), punta));
    return { hom, codo, mano, cad, rod, tob, qpie };
  });
  return { cadera, medio, pecho, up, fwd, lat, q, q2, qc, cuello, lados, cz: o.cz || 0 };
}

/* ---------- equipos ---------- */
function pesas(g) {
  const barra = (largo, r, ez) => { const x = new THREE.Group(); g.add(x); const eje = tramo(x, M.metal, .015, .015); eje(V(-largo / 2, 0, 0), V(largo / 2, 0, 0)); [-1, 1].forEach(s => { disco(x, M.negro, r, s * (largo / 2 - .105), .035); disco(x, M.disco, r * .78, s * (largo / 2 - .065), .03); disco(x, M.metal, .028, s * (largo / 2 - .04), .025) }); return x };
  const manc = () => { const x = new THREE.Group(); g.add(x); tramo(x, M.metal, .014, .014)(V(-.09, 0, 0), V(.09, 0, 0)); [-1, 1].forEach(s => disco(x, M.negro, .058, s * .095, .045)); return x };
  const rusa = () => { const x = new THREE.Group(); g.add(x); bola(x, M.negro, .1).position.y = -.13; const a = malla(new THREE.TorusGeometry(.062, .016, 10, 24), M.negro, x); a.position.y = -.035; return x };
  return { barra, manc, rusa };
}
const EJE = V(1, 0, 0);
const orientar = (o, a, b) => { const d = b.clone().sub(a); if (d.lengthSq() > 1e-6) o.quaternion.setFromUnitVectors(EJE, d.normalize()) };
// cada equipo crea sus piezas y devuelve la función que las actualiza con la postura
function equipo(g, def) {
  const [tipo, ...p] = Array.isArray(def) ? def : [def], P = pesas(g), mano = (j, i) => j.lados[i].mano;
  const medio = j => mano(j, 0).clone().add(mano(j, 1)).multiplyScalar(.5);
  const fija = (m, pos, tam) => { const x = malla(G.caja, m, g); x.position.set(...pos); x.scale.set(...tam); return x };
  const vara = (m, r, a, b) => tramo(g, m, r, r)(V(...a), V(...b));
  const linea = (m = M.negro, r = .008) => tramo(g, m, r, r);
  switch (tipo) {
    case 'barra': case 'ez': case 'barraCorta': { const b = P.barra(tipo === 'barra' ? 1.5 : tipo === 'ez' ? 1.05 : .62, tipo === 'barraCorta' ? .075 : tipo === 'ez' ? .12 : .17);
      return j => { b.position.copy(medio(j)); orientar(b, mano(j, 1), mano(j, 0)) } }
    case 'barraEspalda': { const b = P.barra(1.6, .18); return j => { b.position.copy(j.pecho).addScaledVector(j.fwd, -.13).addScaledVector(j.up, .03); b.quaternion.setFromUnitVectors(EJE, j.lat) } }
    case 'barraCadera': { const b = P.barra(1.5, .17); return j => { b.position.copy(j.cadera).addScaledVector(j.fwd, .14); b.quaternion.identity() } }
    case 'mancuernas': case 'mancuernasNeutro': case 'mancuernaD': case 'mancuernaI': { const m = (tipo === 'mancuernaD' ? [1] : tipo === 'mancuernaI' ? [0] : [0, 1]).map(i => [i, P.manc()]);
      return j => m.forEach(([i, x]) => { x.position.copy(mano(j, i)); const l = j.lados[i]; const eje = tipo === 'mancuernasNeutro' ? l.mano.clone().sub(l.codo).cross(j.lat).normalize() : j.lat; x.quaternion.setFromUnitVectors(EJE, eje.lengthSq() > .5 ? eje : j.fwd) }) }
    case 'mancuernaCopa': { const x = P.manc(); x.rotation.z = Math.PI / 2; return j => { x.position.copy(medio(j)).addScaledVector(ARRIBA, -.04) } }
    case 'disco': { const x = new THREE.Group(); g.add(x); disco(x, M.negro, .16, 0, .045, 'z'); disco(x, M.metal, .035, 0, .055, 'z'); return j => { x.position.copy(medio(j)) } }
    case 'rusa': { const x = P.rusa(); return j => { const l = medio(j); x.position.copy(l); const d = l.clone().sub(j.pecho).normalize(); x.quaternion.setFromUnitVectors(V(0, -1, 0), d) } }
    case 'rusas': { const m = [P.rusa(), P.rusa()]; return j => m.forEach((x, i) => x.position.copy(mano(j, i))) }
    case 'mochila': { const x = new THREE.Group(); g.add(x); const c = malla(G.caja, M.tapiz, x); c.scale.set(.3, .2, .15); c.position.y = -.13; vara; const a = malla(new THREE.TorusGeometry(.07, .014, 8, 20), M.negro, x); a.position.y = -.03;
      return j => { x.position.copy(p[0] === 'D' ? mano(j, 1) : medio(j)) } }
    case 'polea': { const [a, modo = 'ambas'] = p; const manos = modo === 'ambas' || modo === 'cuerda' ? [0, 1] : modo === 'I' ? [0] : modo === 'D' ? [1] : [0, 1];
      const lado = modo === 'doble' ? [1, -1] : [null];
      lado.forEach(s => { const x = s === null ? a[0] : s * a[0]; vara(M.marco, .03, [x, 0, a[2]], [x, Math.max(a[1], 1.2) + .1, a[2]]); bola(g, M.metal, .045).position.set(x, a[1], a[2]); fija(M.marco, [x, .03, a[2]], [.3, .05, .3]) });
      if (modo === 'barra') { const b = P.barra(.7, .001), c = linea(); return j => { const m = medio(j); b.position.copy(m); orientar(b, mano(j, 1), mano(j, 0)); c(V(...a), m) } }
      const cables = manos.map(() => linea(modo === 'cuerda' ? M.cuerda : M.negro, modo === 'cuerda' ? .016 : .008));
      return j => cables.forEach((c, n) => { const i = manos[n], s = modo === 'doble' ? (i ? -1 : 1) : 1; c(V(s * a[0], a[1], a[2]), mano(j, i)) }) }
    case 'palanca': { const [piv] = p; const r = [1, -1].map(s => { bola(g, M.marco, .05).position.set(s * piv[0], piv[1], piv[2]); vara(M.marco, .035, [s * piv[0], 0, piv[2]], [s * piv[0], piv[1], piv[2]]); return linea(M.marco, .025) });
      const asas = [0, 1].map(() => linea(M.negro, .02));
      return j => r.forEach((c, i) => { const s = i ? -1 : 1, m = mano(j, i); c(V(s * piv[0], piv[1], piv[2]), m); asas[i](m.clone().add(V(0, -.05, 0)), m.clone().add(V(0, .05, 0))) }) }
    case 'caja': fija(p[2] || M.tapiz, p[0], p[1]); return null;
    case 'madera': fija(M.caja, p[0], p[1]); return null;
    case 'banco': { const [y, z0, z1] = p; fija(M.tapiz, [0, y - .05, (z0 + z1) / 2], [.3, .1, z1 - z0]); [z0 + .08, z1 - .08].forEach(z => { vara(M.marco, .025, [0, 0, z], [0, y - .1, z]); vara(M.marco, .025, [-.18, .025, z], [.18, .025, z]) }); return null }
    case 'respaldo': { const [a, b] = p; const A = V(...a), B = V(...b), d = B.clone().sub(A), x = malla(G.caja, M.tapiz, g); x.position.copy(A).addScaledVector(d, .5); x.scale.set(.28, d.length(), .08); x.quaternion.setFromUnitVectors(ARRIBA, d.normalize()); vara(M.marco, .025, [0, 0, x.position.z], [0, x.position.y, x.position.z]); return null }
    case 'vara': vara(p[2] ? M.caja : M.marco, p[3] || .028, p[0], p[1]); return null;
    case 'barraFija': { const [y, z, ancho = 1.3] = p; vara(M.metal, .022, [-ancho / 2, y, z], [ancho / 2, y, z]); [-1, 1].forEach(s => vara(M.marco, .035, [s * ancho / 2, 0, z], [s * ancho / 2, y + .05, z])); return null }
    case 'paralelas': { const [y, x = .3] = p; [-1, 1].forEach(s => { vara(M.metal, .022, [s * x, y, -.3], [s * x, y, .3]); [-.3, .3].forEach(z => vara(M.marco, .03, [s * x, 0, z], [s * x, y, z])) }); return null }
    case 'rodillo': { const [en, des = [0, 0, 0]] = p; const r = linea(M.tapiz, .065); return j => { const c = (en === 'tobillo' ? j.lados[0].tob.clone().add(j.lados[1].tob) : en === 'muslo' ? j.lados[0].rod.clone().lerp(j.lados[0].cad, .25).add(j.lados[1].rod.clone().lerp(j.lados[1].cad, .25)) : j.lados[0].rod.clone().add(j.lados[1].rod)).multiplyScalar(.5).add(V(...des)); r(c.clone().add(V(-.24, 0, 0)), c.clone().add(V(.24, 0, 0))) } }
    case 'plataforma': { const x = fija(M.marco, [0, 0, 0], [.6, .05, .34]); const [rot = 0] = p; x.rotation.x = rot * RAD; return j => { x.position.copy(j.lados[0].tob).add(j.lados[1].tob).multiplyScalar(.5).add(V(0, .02, .11).applyAxisAngle(EJE, 0)) } }
    case 'pared': { const [z] = p; fija(mat('#94a3b8', .9), [0, 1, z], [1.3, 2, .04]).castShadow = false; return null }
    case 'cinta': { const [inc = 0] = p; const c = new THREE.Group(); g.add(c); c.rotation.x = -inc * RAD; const b = malla(G.caja, M.negro, c); b.scale.set(.62, .08, 1.7); b.position.y = -.045;
      [-1, 1].forEach(s => { vara(M.marco, .03, [s * .36, 0, .75], [s * .36, 1.05, .65]); vara(M.metal, .02, [s * .36, 1.05, .65], [s * .36, 1.05, .2]) }); vara(M.marco, .03, [-.36, 1.05, .66], [.36, 1.05, .66]); fija(M.tapiz, [0, 1.12, .68], [.3, .18, .04]); return null }
    case 'bici': { const [tipoB] = p, rueda = (z, r) => { const t = malla(new THREE.TorusGeometry(r, .03, 10, 36), M.negro, g); t.rotation.y = Math.PI / 2; t.position.set(0, r + .03, z) };
      if (tipoB === 'aire') rueda(.55, .3); else rueda(.45, .24);
      vara(M.marco, .035, [0, .28, .1], [0, .72, -.22]); vara(M.marco, .035, [0, .28, .1], [0, .9, .42]); vara(M.marco, .035, [0, .28, .1], [0, .3, .45]); vara(M.marco, .04, [-.25, .04, -.3], [.25, .04, -.3]); vara(M.marco, .04, [-.25, .04, .55], [.25, .04, .55]); vara(M.marco, .03, [0, .04, -.3], [0, .28, .1]);
      if (tipoB === 'recl') { fija(M.tapiz, [0, .52, -.25], [.28, .08, .28]); const r = fija(M.tapiz, [0, .82, -.44], [.28, .55, .07]); r.rotation.x = -.3 } else fija(M.tapiz, [0, .75, -.23], [.17, .06, .26]);
      const bielas = [linea(M.metal, .018), linea(M.metal, .018)]; const eje = V(0, .34, tipoB === 'recl' ? .3 : .08);
      const asas = tipoB === 'aire' ? [linea(M.marco, .025), linea(M.marco, .025)] : (vara(M.metal, .022, [-.22, 1.0, .38], [.22, 1.0, .38]), vara(M.marco, .025, [0, .9, .42], [0, 1.0, .38]), null);
      return j => { bielas.forEach((b, i) => b(eje, j.lados[i].tob.clone().add(V(i ? .02 : -.02, -.06, .03)))); asas && asas.forEach((a, i) => a(V((i ? -1 : 1) * .2, .3, .45), mano(j, i))) } }
    case 'eliptica': { vara(M.marco, .05, [0, .06, -.6], [0, .06, .55]); vara(M.marco, .04, [0, .06, .5], [0, 1.2, .45]); const t = malla(new THREE.TorusGeometry(.2, .035, 10, 32), M.negro, g); t.rotation.y = Math.PI / 2; t.position.set(0, .28, -.55);
      const pedal = [linea(M.tapiz, .035), linea(M.tapiz, .035)], brazo = [linea(M.marco, .022), linea(M.marco, .022)];
      return j => [0, 1].forEach(i => { const t = j.lados[i].tob; pedal[i](t.clone().add(V(0, -.09, -.12)), t.clone().add(V(0, -.09, .18))); brazo[i](V((i ? -1 : 1) * .24, .2, .5), mano(j, i)) }) }
    case 'escaladora': { const esc = []; for (let i = 0; i < 4; i++) esc.push(fija(M.negro, [0, 0, 0], [.6, .05, .26])); [-1, 1].forEach(s => { vara(M.marco, .04, [s * .36, 0, .6], [s * .36, 1.25, .5]); vara(M.metal, .022, [s * .36, 1.15, .5], [s * .36, .9, -.3]); vara(M.marco, .04, [s * .34, .05, -.45], [s * .34, .75, .55]) });
      return (j, t) => esc.forEach((e, i) => { const u = ((i - t * 2) % 4 + 4) % 4; e.position.set(0, .06 + u * .17, -.3 + u * .22) }) }
    case 'escalones': { [0, 1, 2].forEach(i => fija(M.caja, [0, .09 * (i + 1), .2 + i * .28], [.8, .18 * (i + 1), .28])); return null }
    case 'remoErg': { vara(M.metal, .035, [0, .18, -.75], [0, .18, .7]); const t = malla(new THREE.TorusGeometry(.2, .05, 10, 30), M.negro, g); t.rotation.y = Math.PI / 2; t.position.set(0, .34, .82); vara(M.marco, .04, [0, 0, .7], [0, .3, .82]); vara(M.marco, .04, [0, 0, -.72], [0, .18, -.72]); [-1, 1].forEach(s => fija(M.negro, [s * .13, .28, .52], [.11, .2, .04]));
      const silla = fija(M.tapiz, [0, .24, 0], [.24, .07, .24]), c = linea(), b = P.barra(.5, .001); return j => { silla.position.z = j.cadera.z; const m = medio(j); b.position.copy(m); c(V(0, .42, .78), m) } }
    case 'ski': { [-1, 1].forEach(s => { vara(M.marco, .04, [s * .28, 0, .55], [s * .2, 2.1, .5]) }); vara(M.marco, .04, [-.2, 2.1, .5], [.2, 2.1, .5]); fija(M.tapiz, [0, 1.6, .55], [.3, .5, .1]); const c = [linea(), linea()]; return j => c.forEach((x, i) => x(V((i ? -1 : 1) * .2, 2.08, .45), mano(j, i))) }
    case 'trineo': { const x = new THREE.Group(); g.add(x); const q = (m, pos, tam) => { const c = malla(G.caja, m, x); c.position.set(...pos); c.scale.set(...tam) }; q(M.marco, [0, .1, 0], [.7, .1, .55]); q(M.negro, [0, .28, 0], [.3, .22, .3]); [-1, 1].forEach(s => tramo(x, M.metal, .025, .025)(V(s * .28, .1, -.22), V(s * .28, 1.05, -.22)));
      const [modo] = p; if (modo === 'tira') { x.position.z = 1.3; const c = [linea(M.cuerda, .016), linea(M.cuerda, .016)]; return j => c.forEach((v, i) => v(V((i ? -1 : 1) * .2, .2, 1.05), mano(j, i))) } x.position.z = .95; return null }
    case 'cuerdas': { vara(M.marco, .05, [0, 0, 1.5], [0, .25, 1.5]); const n = 14, s = [0, 1].map(() => Array.from({ length: n }, () => linea(M.tapiz, .026)));
      return (j, t) => s.forEach((c, i) => { const m = mano(j, i), fin = V((i ? -.08 : .08), .1, 1.5); let a = m; c.forEach((v, k) => { const u = (k + 1) / n, q = m.clone().lerp(fin, u); q.y = m.y * Math.pow(1 - u, 1.4) + .06 + Math.sin(u * 14 - t * 25 + i * Math.PI) * .09 * (1 - u); v(a, q); a = q }) }) }
    case 'soga': { const n = 18, c = Array.from({ length: n }, () => linea(M.cuerda, .009)); return (j, t) => { const a = mano(j, 0), b = mano(j, 1), ang = t * Math.PI * 4; let prev = a; c.forEach((v, k) => { const u = (k + 1) / n, q = a.clone().lerp(b, u), s = Math.sin(u * Math.PI); q.y += -Math.cos(ang) * s * 1.02; q.z += Math.sin(ang) * s * 1.02; q.y = Math.max(q.y, .012); v(prev, q); prev = q }) } }
    case 'rueda': { const x = new THREE.Group(); g.add(x); disco(x, M.negro, .09, 0, .07); tramo(x, M.metal, .016, .016)(V(-.18, 0, 0), V(.18, 0, 0)); return j => x.position.copy(medio(j)) }
    case 'banda': { const c = linea(M.banda, .012); return j => c(mano(j, 0), mano(j, 1)) }
    case 'bandaFija': { const a = V(...p[0]), c = [linea(M.banda, .012), linea(M.banda, .012)]; vara(M.marco, .03, [a.x, 0, a.z], [a.x, a.y + .05, a.z]); return j => c.forEach((v, i) => v(a, mano(j, i))) }
    case 'trx': { const [y, z] = p; vara(M.marco, .03, [-.3, y, z], [.3, y, z]); [-1, 1].forEach(s => vara(M.marco, .03, [s * .3, 0, z], [s * .3, y, z])); const c = [linea(M.cuerda, .012), linea(M.cuerda, .012)]; return j => c.forEach((v, i) => v(V((i ? -1 : 1) * .1, y, z), mano(j, i))) }
    case 'toalla': { const [a] = p; const c = [linea(M.zapato, .025), linea(M.zapato, .025)]; fija(M.caja, [a[0], 1, a[2] + .06], [.5, 2, .06]); return j => c.forEach((v, i) => v(V(a[0], a[1], a[2]), mano(j, i))) }
    case 'foam': { vara(M.pelota, .09, [p[0][0] - .25, p[0][1], p[0][2]], [p[0][0] + .25, p[0][1], p[0][2]]); return null }
    case 'silla': { const [z, y = .46] = p; fija(M.caja, [0, y - .03, z], [.44, .06, .4]); [-1, 1].forEach(a => [-1, 1].forEach(b => vara(M.caja, .025, [a * .19, 0, z + b * .17], [a * .19, y - .05, z + b * .17]))); fija(M.caja, [0, y + .3, z - .2], [.44, .32, .05]); [-1, 1].forEach(a => vara(M.caja, .025, [a * .19, y, z - .2], [a * .19, y + .2, z - .2])); return null }
  }
  return null;
}

/* ---------- escena ---------- */
let motor = null;
function crearMotor() {
  const render = new THREE.WebGLRenderer({ antialias: true, alpha: false });
  render.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); render.shadowMap.enabled = true; render.shadowMap.type = THREE.PCFSoftShadowMap;
  render.domElement.style.cssText = 'width:100%;aspect-ratio:1;border-radius:16px;display:block;touch-action:pan-y;cursor:grab';
  return render;
}
function escenaBase() {
  const s = new THREE.Scene(); s.background = new THREE.Color('#e4eefd');
  s.add(new THREE.HemisphereLight('#ffffff', '#8fa3c8', 1.5));
  const sol = new THREE.DirectionalLight('#ffffff', 1.7); sol.position.set(1.8, 3.5, 2.2); sol.castShadow = true; sol.shadow.mapSize.set(1024, 1024);
  Object.assign(sol.shadow.camera, { left: -2.2, right: 2.2, top: 2.6, bottom: -2.2 }); sol.shadow.normalBias = .02; s.add(sol);
  const suelo = new THREE.Mesh(new THREE.CircleGeometry(1.55, 64), mat('#c6d6f2', .95)); suelo.rotation.x = -Math.PI / 2; suelo.position.y = -.004; suelo.receiveShadow = true; s.add(suelo);
  const aro = new THREE.Mesh(new THREE.RingGeometry(1.55, 1.6, 64), new THREE.MeshBasicMaterial({ color: '#2563eb' })); aro.rotation.x = -Math.PI / 2; s.add(aro);
  for (let i = 0; i < 12; i++) { const m = new THREE.Mesh(G.caja, new THREE.MeshBasicMaterial({ color: '#8ea9df' })); const a = i * Math.PI / 6; m.position.set(Math.sin(a) * 1.4, 0, Math.cos(a) * 1.4); m.rotation.y = a; m.scale.set(.02, .002, .14); s.add(m) }
  return s;
}
const suave = v => v * v * v * (v * (v * 6 - 15) + 10);
const ritmo = u => u < .36 ? suave(u / .36) : u < .46 ? 1 : u < .9 ? 1 - suave((u - .46) / .44) : 0;
// postura en el instante t (en repeticiones)
export function fotograma(d, t) {
  if (d.ciclo) return d.ciclo(t);
  const u = t % 1, k = d.mantener ? .5 - .5 * Math.cos(t * Math.PI * 2 / 1.4) : ritmo(u);
  let kA = k, kB = k;
  if (d.alterna) { const par = Math.floor(t) % 2 === 0; kA = par ? k : 0; kB = par ? 0 : k }
  return postura(d.A, d.B, kA, kB, k, d.cruzado);
}
const listo = o => o.a ? o : postura(o, o, 0, 0, 0);
export function montar(d) {
  const s = escenaBase(), yo = personaje(s), grupo = new THREE.Group(); s.add(grupo);
  const eqs = (d.eq || []).map(e => equipo(grupo, e)).filter(Boolean);
  const pintar = t => { const j = esqueleto(listo(fotograma(d, t))); yo(j); eqs.forEach(f => f(j, t)) };
  // encuadre: caja que contiene todo el movimiento
  const caja = new THREE.Box3();
  for (const t of [0, .2, .4, .65, 1.2, 1.4]) { pintar(t); s.updateMatrixWorld(true); caja.expandByObject(yo.grupo); caja.expandByObject(grupo) }
  const centro = caja.getCenter(V()), tam = caja.getSize(V()), radio = Math.max(tam.length() / 2, .7);
  const cam = new THREE.PerspectiveCamera(30, 1, .1, 30), dist = radio / Math.sin(15 * RAD) * .94 * (d.zoom || 1);
  const mira = d.zoom ? centro.clone().setY(1.46) : centro;
  const mirar = ang => { const el = (d.elev ?? 14) * RAD; cam.position.set(centro.x + Math.sin(ang) * Math.cos(el) * dist, centro.y + Math.sin(el) * dist, centro.z + Math.cos(ang) * Math.cos(el) * dist); cam.lookAt(mira) };
  return { escena: s, cam, pintar, mirar };
}
export function definicion(nombre) { return buscar(nombre) }
export function mostrar(caja, nombre, dialogo) {
  const d = buscar(nombre); if (!d) return null;
  motor ||= crearMotor();
  const lienzo = motor.domElement; caja.replaceChildren(lienzo);
  lienzo.setAttribute('role', 'img'); lienzo.setAttribute('aria-label', d.c + ': figura en 3D haciendo el ejercicio, girando');
  const lado = lienzo.clientWidth || 320; motor.setSize(lado, lado, false);
  const m = montar(d); let t = 0, ang = d.ang ?? .7, antes = 0, arrastre = null;
  lienzo.onpointerdown = e => { arrastre = e.clientX; lienzo.setPointerCapture(e.pointerId) };
  lienzo.onpointermove = e => { if (arrastre !== null) { ang -= (e.clientX - arrastre) * .012; arrastre = e.clientX } };
  lienzo.onpointerup = lienzo.onpointercancel = () => { arrastre = null };
  const turno = lienzo.turno = (lienzo.turno || 0) + 1;
  const paso = ahora => {
    if (!dialogo.open || lienzo.turno !== turno) return;
    const dt = antes ? Math.min(ahora - antes, 60) / 1000 : 0; antes = ahora;
    t += dt / (d.seg || 2.8); if (arrastre === null) ang += dt * Math.PI * 2 / 11;
    m.pintar(t); m.mirar(ang); motor.render(m.escena, m.cam); requestAnimationFrame(paso);
  };
  m.pintar(0); m.mirar(ang); motor.render(m.escena, m.cam); requestAnimationFrame(paso);
  return d;
}
