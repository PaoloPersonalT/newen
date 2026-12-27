// Animaciones 3D de Newen ka Kimün: un movimiento por ejercicio, con giro de 360°.
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.min.js';
import { buscar } from './movimientos.js?v=5';
import { V, ARRIBA, RAD, mat, M, G, malla, bola, tramo, cil, equipo } from './gym.js?v=5';

const L = { torso: .52, brazo: .29, ante: .27, muslo: .44, pierna: .43, hombro: .2, cadera: .1 };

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
  for (const x of ['p', 'y', 'r', 'cur', 'tw', 'cab', 'cz', 'hombros', 'prot']) o[x] = num(A[x] || 0, B[x] || 0, k);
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
    const hom = pecho.clone().addScaledVector(lat, s * L.hombro).addScaledVector(up, -.02 + (o.hombros || 0)).addScaledVector(fwd, o.prot || 0);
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

/* ---------- escena ---------- */
let motor = null;
function crearMotor() {
  const render = new THREE.WebGLRenderer({ antialias: true, alpha: false });
  render.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); render.toneMapping = THREE.ACESFilmicToneMapping; render.toneMappingExposure = .98; render.shadowMap.enabled = true; render.shadowMap.type = THREE.PCFSoftShadowMap;
  render.domElement.style.cssText = 'width:100%;aspect-ratio:1;border-radius:16px;display:block;touch-action:none;cursor:grab;user-select:none';
  return render;
}
let entorno = null;
export const preparar = render => entorno ||= ambiente(render);
// reflejos suaves para que los metales se vean como metal
function ambiente(render) {
  const s = new THREE.Scene(); s.background = new THREE.Color('#7b8597');
  [[0, 5, 0, 6, 6], [-5, 2, 1, 1, 4], [5, 3, -2, 1, 4], [0, 2, 5, 4, 1]].forEach(([x, y, z, w, h]) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: '#ffffff', side: THREE.DoubleSide })); p.position.set(x, y, z); p.lookAt(0, 1, 0); s.add(p) });
  return new THREE.PMREMGenerator(render).fromScene(s, .04).texture;
}
function escenaBase() {
  const s = new THREE.Scene(); s.background = new THREE.Color('#dfe6f2'); s.environment = entorno;
  s.add(new THREE.HemisphereLight('#ffffff', '#5b6475', .9));
  const sol = new THREE.DirectionalLight('#ffffff', 1.6); sol.position.set(1.8, 3.8, 2.2); sol.castShadow = true; sol.shadow.mapSize.set(1024, 1024);
  Object.assign(sol.shadow.camera, { left: -2.6, right: 2.6, top: 3, bottom: -2.6 }); sol.shadow.normalBias = .02; s.add(sol);
  const suelo = new THREE.Mesh(new THREE.CircleGeometry(3.2, 72), mat('#7d8699', .95)); suelo.rotation.x = -Math.PI / 2; suelo.position.y = -.006; suelo.receiveShadow = true; s.add(suelo);
  const junta = new THREE.MeshBasicMaterial({ color: '#6d7689' });
  for (let i = -5; i <= 5; i++) { const v = i * .5, l = 2 * Math.sqrt(3.2 * 3.2 - v * v); [[v, 0, .008, l], [0, v, l, .008]].forEach(([x, z, w, d]) => { const m = new THREE.Mesh(G.caja, junta); m.position.set(x, -.005, z); m.scale.set(w, .001, d); s.add(m) }) }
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
  const eqs = (d.eq || []).map(e => { const g = new THREE.Group(); g.name = Array.isArray(e) ? e[0] : e; grupo.add(g); return equipo(g, e) }).filter(Boolean);
  const pintar = t => { const j = esqueleto(listo(fotograma(d, t))); yo(j); eqs.forEach(f => f(j, t)) };
  // encuadre: la persona con algo de máquina alrededor (se puede alejar con los dedos)
  const persona = new THREE.Box3(), todo = new THREE.Box3();
  for (const t of [0, .2, .4, .65, 1.2, 1.4]) { pintar(t); s.updateMatrixWorld(true); persona.expandByObject(yo.grupo); todo.expandByObject(yo.grupo); todo.expandByObject(grupo) }
  pintar(0);
  const rp = persona.getSize(V()).length() / 2, rt = todo.getSize(V()).length() / 2;
  const radio = Math.max(.75, Math.min(rt, Math.max(rp * 1.28, 1.05)));
  const centro = persona.getCenter(V()).lerp(todo.getCenter(V()), .35);
  const cam = new THREE.PerspectiveCamera(30, 1, .05, 40), dist = radio / Math.sin(15 * RAD) * .93 * (d.zoom || 1);
  const mira = d.zoom ? centro.clone().setY(1.46) : centro;
  const mirar = (ang, alt = d.elev ?? 16, zoom = 1) => { const el = alt * RAD, r = dist / zoom; cam.position.set(mira.x + Math.sin(ang) * Math.cos(el) * r, Math.max(.08, mira.y + Math.sin(el) * r), mira.z + Math.cos(ang) * Math.cos(el) * r); cam.lookAt(mira) };
  return { escena: s, cam, pintar, mirar, grupo, huesos: t => esqueleto(listo(fotograma(d, t))) };
}
// gira sola hasta que la persona la toca; después queda como la deje
export function control(lienzo, inicio) {
  const c = { ang: inicio.ang, alt: inicio.alt, zoom: 1, auto: true }, dedos = new Map(); let sep = 0, toque = 0;
  const limitar = () => { c.alt = Math.min(80, Math.max(-6, c.alt)); c.zoom = Math.min(2.6, Math.max(.45, c.zoom)) };
  const separacion = () => { const [a, b] = [...dedos.values()]; return Math.hypot(a.x - b.x, a.y - b.y) };
  lienzo.onpointerdown = e => { c.auto = false; dedos.set(e.pointerId, { x: e.clientX, y: e.clientY }); try { lienzo.setPointerCapture(e.pointerId) } catch (x) {} if (dedos.size === 2) sep = separacion();
    else if (dedos.size === 1) { if (e.timeStamp - toque < 300) Object.assign(c, { ang: inicio.ang, alt: inicio.alt, zoom: 1, auto: true }); toque = e.timeStamp } };
  lienzo.onpointermove = e => { const d = dedos.get(e.pointerId); if (!d) return; const dx = e.clientX - d.x, dy = e.clientY - d.y; d.x = e.clientX; d.y = e.clientY;
    if (dedos.size === 1) { c.ang -= dx * .011; c.alt += dy * .35 } else if (dedos.size === 2) { const n = separacion(); if (sep) c.zoom *= n / sep; sep = n } limitar() };
  lienzo.onpointerup = lienzo.onpointercancel = e => { dedos.delete(e.pointerId); sep = 0 };
  lienzo.onwheel = e => { e.preventDefault(); c.auto = false; c.zoom *= Math.exp(-e.deltaY * .0012); limitar() };
  return c;
}
export function definicion(nombre) { return buscar(nombre) }
export function mostrar(caja, nombre, dialogo) {
  const d = buscar(nombre); if (!d) return null;
  if (!motor) { motor = crearMotor(); preparar(motor) }
  const lienzo = motor.domElement; caja.replaceChildren(lienzo);
  lienzo.setAttribute('role', 'img'); lienzo.setAttribute('aria-label', d.c + ': figura en 3D haciendo el ejercicio');
  const lado = lienzo.clientWidth || 320; motor.setSize(lado, lado, false);
  const m = montar(d), v = control(lienzo, { ang: d.ang ?? .7, alt: d.elev ?? 16 }); let t = 0, antes = 0;
  const turno = lienzo.turno = (lienzo.turno || 0) + 1;
  const paso = ahora => {
    if (!dialogo.open || lienzo.turno !== turno) return;
    const dt = antes ? Math.min(ahora - antes, 60) / 1000 : 0; antes = ahora;
    t += dt / (d.seg || 2.8); if (v.auto) v.ang += dt * Math.PI * 2 / 14;
    m.pintar(t); m.mirar(v.ang, v.alt, v.zoom); motor.render(m.escena, m.cam); requestAnimationFrame(paso);
  };
  m.pintar(0); m.mirar(v.ang, v.alt, v.zoom); motor.render(m.escena, m.cam); requestAnimationFrame(paso);
  return d;
}
