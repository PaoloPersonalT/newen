// Animaciones 3D de Newen ka Kimün: un movimiento por ejercicio, con giro de 360°.
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.min.js';
import { buscar } from './movimientos.js?v=8';
import { V, ARRIBA, RAD, mat, M, G, malla, bola, tramo, redonda, equipo } from './gym.js?v=8';

// modelo humano con esqueleto; si el equipo no puede cargarlo se usa la figura simple
let atleta = null;
let REGLAS = null;
try { REGLAS = await import('./atleta.js?v=8'); atleta = await REGLAS.cargar() } catch (e) { console.warn('No se pudo cargar el modelo 3D', e) }
let conMusculos = true;
const L = { torso: .52, brazo: .29, ante: .27, muslo: .44, pierna: .43, hombro: .2, cadera: .1 };

/* ---------- personaje ---------- */
const P = { polera2: mat('#1d4fd1', .8), blanco: mat('#f4f6fa', .55), labio: mat('#b96a5c', .6), iris: mat('#3b2a1e', .3), pielS: mat('#dc9c74', .7) };
const perfil = puntos => new THREE.LatheGeometry(puntos.map(([y, r]) => new THREE.Vector2(r, y)), 28);
// músculo: un sólido con relieve que se estira entre dos articulaciones
function miembro(g, m, puntos) {
  const x = malla(perfil(puntos), m, g);
  return (p, q) => { const d = q.clone().sub(p), l = d.length() || 1e-4; x.position.copy(p); x.scale.set(1, l, 1); x.quaternion.setFromUnitVectors(ARRIBA, d.divideScalar(l)) };
}
const elipse = (g, m, p, s) => { const x = bola(g, m, 1); x.position.set(...p); x.scale.set(...s); return x };
function mano(g, s) {
  const h = new THREE.Group(); g.add(h);
  const palma = malla(redonda(.05, .052, .03, .013), M.piel, h); palma.position.set(0, -.012, 0);
  [-.0165, -.0055, .0055, .0165].forEach((x, i) => { const k = i === 0 || i === 3 ? .9 : 1; const a = V(x, .012, .004), b = V(x, .036 * k, .014), c = V(x, .022 * k, .03); tramo(h, M.piel, .0078, .007)(a, b); tramo(h, M.piel, .007, .006)(b, c) });
  tramo(h, M.piel, .011, .009)(V(-s * .022, -.022, .006), V(-s * .03, .004, .022)); tramo(h, M.piel, .009, .0075)(V(-s * .03, .004, .022), V(-s * .016, .016, .03));
  return h;
}
function zapato(g) {
  const z = new THREE.Group(); g.add(z);
  const suela = malla(redonda(.104, .026, .235, .012), M.suela, z); suela.position.set(0, -.064, .045);
  const media = malla(redonda(.1, .016, .228, .007), P.blanco, z); media.position.set(0, -.048, .045);
  elipse(z, M.zapato, [0, -.028, .04], [.05, .038, .112]); elipse(z, M.zapato, [0, -.036, .11], [.048, .028, .052]); elipse(z, M.zapato, [0, -.012, -.012], [.046, .042, .056]);
  [.028, .052, .076].forEach((p, i) => { const c = malla(G.caja, M.corto, z); c.scale.set(.046 - i * .004, .006, .008); c.position.set(0, .011 - i * .007, p) });
  return z;
}
function rotulo(texto, color, ancho, alto) {
  const c = document.createElement('canvas'); c.width = 512; c.height = Math.round(512 * alto / ancho); const x = c.getContext('2d');
  x.fillStyle = color; x.font = `800 ${Math.round(c.height * .82)}px system-ui, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(texto, 256, c.height / 2, 500);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(new THREE.PlaneGeometry(ancho, alto), new THREE.MeshBasicMaterial({ map: t, transparent: true }));
}
function personaje(escena, d) {
  if (atleta) {
    escena.add(atleta.raiz);
    const eq = (d.eq || []).map(e => Array.isArray(e) ? e[0] : e).join(' '), nombre = d.nombre || '';
    const cierra = /barra|ez|mancuerna|rusa|polea|paralelas|smith|palanca|disco|rueda|soga|cuerdas|remoErg|ski|trineo|mochila|bici|eliptica/i.test(eq);
    const tipo = /supin|Curl (de b|con|concentrado|predicador|inclinado|alterno)/i.test(nombre) && !/martillo|femoral/i.test(nombre) ? 'supino'
      : /neutro|martillo|paralelas|triángulo|cuerda|Remo con mancuerna|Zancada|búlgara|Encogimientos|concentrado sentado.*martillo/i.test(nombre) || /mancuernasNeutro|mancuernaIN/.test(eq) ? 'neutro' : 'prono';
    atleta.pintarMusculos(conMusculos ? d.musculos : []);
    const info = { cierra, agarre: () => tipo };
    // con una sola mancuerna sujeta por las dos manos, se juntan en el agarre
    const juntas = eq.includes('mancuernaCopa'), unir = j => { const m = j.lados[0].mano.clone().lerp(j.lados[1].mano, .5); return { ...j, lados: j.lados.map(l => ({ ...l, mano: l.mano.clone().lerp(m, .72) })) } };
    const pintar = (j, resp = 0) => atleta.pintar(juntas ? unir(j) : j, info, resp);
    pintar.caja = (b, j) => { const cab = j.pecho.clone().addScaledVector(j.cuello, .3); [cab, j.cadera, ...j.lados.flatMap(l => [l.hom, l.codo, l.mano, l.rod, l.tob])].forEach(p => { b.expandByPoint(p.clone().addScalar(.09)); b.expandByPoint(p.clone().addScalar(-.09)) }) };
    return pintar;
  }
  const g = new THREE.Group(); escena.add(g);
  const lado = s => ({ muslo: miembro(g, M.piel, [[0, .074], [.25, .075], [.55, .064], [.82, .05], [1, .048]]), corto: miembro(g, M.corto, [[0, .086], [.3, .087], [.7, .074], [.96, .067], [1, .06]]),
    pierna: miembro(g, M.piel, [[0, .046], [.18, .052], [.36, .05], [.6, .036], [.85, .026], [1, .028]]), media: miembro(g, P.blanco, [[0, .031], [.15, .031], [1, .031]]),
    brazo: miembro(g, M.piel, [[0, .044], [.3, .045], [.55, .049], [.75, .043], [1, .033]]), manga: miembro(g, M.polera, [[0, .055], [.4, .054], [.94, .05], [1, .046]]), ribete: miembro(g, P.blanco, [[0, .0515], [1, .0505]]),
    ante: miembro(g, M.piel, [[0, .034], [.18, .041], [.45, .035], [.8, .024], [1, .022]]),
    rodilla: bola(g, M.piel, .048), codo: bola(g, M.piel, .033), deltoides: bola(g, M.polera, .058), cadera: bola(g, M.corto, .086), trapecio: tramo(g, M.polera, .048, .032), mano: mano(g, s), pie: zapato(g) });
  const lados = [lado(1), lado(-1)];
  const pelvis = new THREE.Group(), pecho = new THREE.Group(); g.add(pelvis, pecho);
  const corto = malla(perfil([[-.092, .001], [-.082, .07], [-.05, .128], [0, .15], [.045, .146], [.082, .134]]), M.corto, pelvis); corto.scale.z = .7;
  const abd = malla(perfil([[.07, .133], [.12, .127], [.18, .126], [.24, .132], [.285, .135]]), M.polera, pelvis); abd.scale.z = .72;
  const pretina = malla(perfil([[.064, .136], [.072, .1385], [.092, .136]]), P.blanco, pelvis); pretina.scale.z = .71;
  const caja = malla(perfil([[-.035, .13], [.04, .139], [.11, .166], [.175, .181], [.222, .175], [.252, .14], [.272, .085], [.282, .05]]), M.polera, pecho); caja.scale.z = .66;
  const frente = rotulo('NEWEN', '#ffffff', .15, .036); frente.position.set(0, .135, .1145); pecho.add(frente);
  const espalda = rotulo('KIMÜN', '#ffffff', .17, .042); espalda.position.set(0, .15, -.1165); espalda.rotation.y = Math.PI; pecho.add(espalda);
  const cuelloR = malla(perfil([[.27, .062], [.283, .058], [.29, .05]]), P.polera2, pecho); cuelloR.scale.z = .85;
  const cuello = miembro(g, M.piel, [[0, .056], [.4, .047], [1, .046]]), cabeza = new THREE.Group(); g.add(cabeza);
  elipse(cabeza, M.piel, [0, .012, -.004], [.1, .116, .108]); elipse(cabeza, M.piel, [0, -.036, .016], [.079, .078, .088]); elipse(cabeza, M.piel, [0, -.082, .062], [.033, .022, .028]);
  const pelo = malla(new THREE.SphereGeometry(1, 28, 16, 0, Math.PI * 2, 0, Math.PI * .5), M.pelo, cabeza); pelo.scale.set(.107, .123, .117); pelo.position.set(0, .024, -.01); pelo.rotation.x = -.34;
  elipse(cabeza, M.pelo, [0, .012, -.042], [.102, .094, .08]); elipse(cabeza, M.pelo, [.012, .103, .046], [.075, .034, .058]); elipse(cabeza, M.pelo, [-.035, .107, .02], [.062, .035, .065]);
  [-1, 1].forEach(s => { elipse(cabeza, P.blanco, [s * .035, .008, .094], [.017, .0095, .008]); elipse(cabeza, P.iris, [s * .035, .008, .1015], [.0075, .0075, .004]);
    const c = malla(redonda(.038, .009, .012, .004), M.pelo, cabeza); c.position.set(s * .036, .031, .1); c.rotation.z = -s * .08;
    elipse(cabeza, M.piel, [s * .099, -.006, -.002], [.014, .027, .019]); elipse(cabeza, P.pielS, [s * .109, -.006, .001], [.006, .015, .01]) });
  elipse(cabeza, M.piel, [0, -.014, .105], [.012, .026, .016]); elipse(cabeza, P.pielS, [0, -.028, .108], [.018, .011, .014]); elipse(cabeza, P.labio, [0, -.052, .097], [.024, .0075, .009]);
  const pintar = (j, resp = 0) => {
    pelvis.position.copy(j.cadera); pelvis.quaternion.copy(j.q); pecho.position.copy(j.medio); pecho.quaternion.copy(j.q2); pecho.scale.set(1 + resp * .012, 1, 1 + resp * .035);
    const base = j.pecho.clone().addScaledVector(j.up, .025), cab = j.pecho.clone().addScaledVector(j.up, .03).addScaledVector(j.cuello, .17).addScaledVector(j.fwd, j.cz);
    cuello(base, cab); cabeza.position.copy(cab); cabeza.quaternion.copy(j.qc);
    j.lados.forEach((l, i) => { const m = lados[i], en = (a, b, k) => a.clone().lerp(b, k);
      m.muslo(l.cad, l.rod); m.corto(l.cad, en(l.cad, l.rod, .62)); m.pierna(l.rod, l.tob); m.media(en(l.rod, l.tob, .82), l.tob); m.rodilla.position.copy(l.rod); m.cadera.position.copy(l.cad);
      m.brazo(l.hom, l.codo); m.manga(l.hom, en(l.hom, l.codo, .52)); m.ribete(en(l.hom, l.codo, .47), en(l.hom, l.codo, .53)); m.ante(l.codo, l.mano); m.codo.position.copy(l.codo); m.deltoides.position.copy(l.hom);
      m.trapecio(base.clone().addScaledVector(j.up, -.01), l.hom.clone().addScaledVector(j.up, .012));
      const eje = l.mano.clone().sub(l.codo).normalize(), x = j.lat.clone().addScaledVector(eje, -j.lat.dot(eje));
      if (x.lengthSq() < .05) x.copy(j.fwd).addScaledVector(eje, -j.fwd.dot(eje));
      x.normalize(); m.mano.position.copy(l.mano); m.mano.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, eje, x.clone().cross(eje)));
      m.pie.position.copy(l.tob); m.pie.quaternion.copy(l.qpie) });
  };
  pintar.caja = b => { g.updateMatrixWorld(true); b.expandByObject(g) }; return pintar;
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
// entorno neutro de estudio para los reflejos
let Sala = null;
try { Sala = (await import('https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/environments/RoomEnvironment.js')).RoomEnvironment } catch (e) { console.warn('Sin RoomEnvironment', e) }
function ambiente(render) {
  let s = Sala && new Sala(render);
  if (!s) { s = new THREE.Scene(); s.background = new THREE.Color('#9aa3b5') }
  return new THREE.PMREMGenerator(render).fromScene(s, .04).texture;
}
// sombra de contacto: mancha suave bajo lo que toca el suelo
let mancha = null;
function contacto(s, w, l, fuerza = .55) {
  if (!mancha) { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 6, 64, 64, 63); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(.55, 'rgba(0,0,0,.55)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); mancha = new THREE.CanvasTexture(c) }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: mancha, transparent: true, opacity: fuerza, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.scale.set(w, l, 1); m.position.y = .0015; m.renderOrder = 1; s.add(m); return m;
}
function escenaBase() {
  const s = new THREE.Scene(); s.background = new THREE.Color('#c9d3e4'); s.environment = entorno;
  s.add(new THREE.HemisphereLight('#f4f7ff', '#3d465c', .35));
  // tres puntos: principal cálida, relleno suave y recorte frío desde atrás
  const relleno = new THREE.DirectionalLight('#e8eeff', .55); relleno.position.set(-2.8, 1.8, 1.6); s.add(relleno);
  const recorte = new THREE.DirectionalLight('#8fbcff', 1.7); recorte.position.set(-1.6, 2.6, -2.8); s.add(recorte);
  const sol = new THREE.DirectionalLight('#ffe4c2', 1.9); sol.position.set(1.8, 3.8, 2.2); sol.castShadow = true; sol.shadow.mapSize.set(1024, 1024);
  Object.assign(sol.shadow.camera, { left: -2.6, right: 2.6, top: 3, bottom: -2.6 }); sol.shadow.normalBias = .02; s.add(sol);
  const suelo = new THREE.Mesh(new THREE.CircleGeometry(3.2, 72), mat('#7d8699', .95)); suelo.rotation.x = -Math.PI / 2; suelo.position.y = -.006; suelo.receiveShadow = true; s.add(suelo);
  const junta = new THREE.MeshBasicMaterial({ color: '#6d7689' });
  for (let i = -5; i <= 5; i++) { const v = i * .5, l = 2 * Math.sqrt(3.2 * 3.2 - v * v); [[v, 0, .008, l], [0, v, l, .008]].forEach(([x, z, w, d]) => { const m = new THREE.Mesh(G.caja, junta); m.position.set(x, -.005, z); m.scale.set(w, .001, d); s.add(m) }) }
  return s;
}
const suave = v => v * v * v * (v * (v * 6 - 15) + 10);
// fases como fracción de la repetición: esfuerzo, pausa, vuelta lenta, descanso
const pieza = (u, a, p, b) => u < a ? suave(u / a) : u < a + p ? 1 : u < a + p + b ? 1 - suave((u - a - p) / b) : 0;
const musculosDe = n => atleta ? REGLAS.musculosDe(n) : [];
const ritmo = (u, d) => d.seg ? pieza(u, .36, .1, .44) : d.baja ? pieza(u, .5, .1, .28) : pieza(u, .28, .12, .48);
// en qué fase va la repetición, para acompañarla con la respiración
export function fase(d, t) {
  if (d.ciclo || d.mantener || d.seg || d.sinFase) return null;
  const u = t % 1, [a, p, b] = d.baja ? [.5, .1, .28] : [.28, .12, .48];
  const tramoA = d.baja ? 'vuelta' : 'fuerza', tramoB = d.baja ? 'fuerza' : 'vuelta';
  return u < a ? tramoA : u < a + p ? 'pausa' : u < a + p + b ? tramoB : 'pausa';
}
export const segundos = d => d.seg || (d.ciclo || d.mantener ? 2.8 : 4.2);
// postura en el instante t (en repeticiones)
export function fotograma(d, t) {
  if (d.ciclo) return d.ciclo(t);
  const u = t % 1, k = d.mantener ? .5 - .5 * Math.cos(t * Math.PI * 2 / 1.4) : ritmo(u, d);
  let kA = k, kB = k;
  if (d.alterna) { const par = Math.floor(t) % 2 === 0; kA = par ? k : 0; kB = par ? 0 : k }
  const o = postura(d.A, d.B, kA, kB, k, d.cruzado);
  if (d.arco) { // las manos rodean las piernas en vez de ir en línea recta
    const s = d.arco * Math.sin(Math.PI * k), z = v => v && [v[0], v[1], v[2] + s];
    o.a = o.a.map(a => a.t ? { ...a, t: z(a.t) } : { ...a, u: z(a.u), f: z(a.f) });
  }
  return o;
}
const listo = o => o.a ? o : postura(o, o, 0, 0, 0);
// piso de goma bajo la estación
function colchoneta(s, caja) {
  const w = Math.min(3, caja.max.x - caja.min.x + .3), l = Math.min(3, caja.max.z - caja.min.z + .3), cx = (caja.max.x + caja.min.x) / 2, cz = (caja.max.z + caja.min.z) / 2;
  [[w, l, '#343b47', -.0045], [w - .1, l - .1, '#3f4754', -.0035]].forEach(([a, b, c, y]) => { const m = new THREE.Mesh(G.caja, mat(c, .97)); m.position.set(cx, y, cz); m.scale.set(a, .004, b); m.receiveShadow = true; s.add(m) });
}
export function montar(d) {
  d.musculos = musculosDe(d.nombre || '');
  const s = escenaBase(), yo = personaje(s, d), grupo = new THREE.Group(); s.add(grupo); let pies = [];
  const eqs = (d.eq || []).map(e => { const g = new THREE.Group(); g.name = Array.isArray(e) ? e[0] : e; grupo.add(g); return equipo(g, e) }).filter(Boolean);
  const pintar = t => { const j = esqueleto(listo(fotograma(d, t))), u = t % 1, f = fase(d, t);
    // el pecho se llena en la vuelta y se vacía en el esfuerzo
    j.lados.forEach((l, i) => { const h = Math.max(0, l.tob.y - .09); pies[i] && (pies[i].position.set(l.tob.x, .0017, l.tob.z + .03), pies[i].material.opacity = .6 * Math.max(0, 1 - h / .3)) });
    yo(j, f ? (d.baja ? (u < .6 ? suave(Math.min(1, u / .5)) : 1 - suave(Math.min(1, (u - .6) / .28))) : (u < .4 ? 1 - suave(Math.min(1, u / .28)) : suave(Math.min(1, (u - .4) / .48)))) : .5 + .5 * Math.sin(t * Math.PI * 2)); eqs.forEach(f => f(j, t)) };
  // encuadre: la persona con algo de máquina alrededor (se puede alejar con los dedos)
  const persona = new THREE.Box3(), todo = new THREE.Box3();
  for (const t of [0, .2, .4, .65, 1.2, 1.4]) { pintar(t); s.updateMatrixWorld(true); const j = esqueleto(listo(fotograma(d, t))); yo.caja(persona, j); yo.caja(todo, j); todo.expandByObject(grupo) }
  pintar(0);
  if ((d.eq || []).length) colchoneta(s, todo);
  s.updateMatrixWorld(true);
  // solo lo que está fijo en el suelo: lo que se mueve (barras, mancuernas) no deja mancha
  const bases = [], quietos = t => { pintar(t); s.updateMatrixWorld(true); const m = new Map(); grupo.traverse(o => { if (o.isMesh) m.set(o, new THREE.Box3().setFromObject(o)) }); return m };
  const otra = quietos(.45), una = quietos(0);
  una.forEach((b, o) => { const q = otra.get(o); if (!q || q.min.distanceTo(b.min) > .02 || b.min.y > .06) return; const t = b.getSize(V()), c = b.getCenter(V()); if (t.x < 1.6 && t.z < 1.6 && !bases.some(x => Math.hypot(x.x - c.x, x.z - c.z) < .15)) { bases.push(c); contacto(s, t.x + .16, t.z + .16, .45).position.set(c.x, .0015, c.z) } });
  pies = [contacto(s, .24, .4), contacto(s, .24, .4)]; pintar(0);
  const rp = persona.getSize(V()).length() / 2, rt = todo.getSize(V()).length() / 2;
  const radio = Math.max(.75, Math.min(rt, Math.max(rp * 1.28, 1.05)));
  const centro = persona.getCenter(V()).lerp(todo.getCenter(V()), .35);
  const cam = new THREE.PerspectiveCamera(35, 1, .05, 40), dist = radio / Math.sin(17.5 * RAD) * .93 * (d.zoom || 1);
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
export function definicion(nombre) { const d = buscar(nombre); if (d) d.nombre = nombre; return d }
// mapa muscular: se puede apagar; devuelve el texto de lo que trabaja
export function resaltar(d, si) {
  if (si !== undefined) { conMusculos = si; atleta?.pintarMusculos(si ? d.musculos : []) }
  return d.musculos?.length ? REGLAS.nombreMusculos(d.musculos) : '';
}
export function mostrar(caja, nombre, dialogo, alFase, musculos = true) {
  const d = definicion(nombre); if (!d) return null;
  conMusculos = musculos;
  if (!motor) { motor = crearMotor(); preparar(motor) }
  const lienzo = motor.domElement; caja.replaceChildren(lienzo);
  lienzo.setAttribute('role', 'img'); lienzo.setAttribute('aria-label', d.c + ': figura en 3D haciendo el ejercicio');
  const lado = lienzo.clientWidth || 320; motor.setSize(lado, lado, false);
  const m = montar(d), v = control(lienzo, { ang: d.ang ?? .7, alt: d.elev ?? 16 }); let t = 0, antes = 0;
  const turno = lienzo.turno = (lienzo.turno || 0) + 1;
  const paso = ahora => {
    if (!dialogo.open || lienzo.turno !== turno) return;
    const dt = antes ? Math.min(ahora - antes, 60) / 1000 : 0; antes = ahora;
    t += dt / segundos(d); if (v.auto) v.ang += dt * Math.PI * 2 / 14;
    m.pintar(t); m.mirar(v.ang, v.alt, v.zoom); motor.render(m.escena, m.cam); if (alFase) alFase(fase(d, t)); requestAnimationFrame(paso);
  };
  m.pintar(0); m.mirar(v.ang, v.alt, v.zoom); motor.render(m.escena, m.cam); requestAnimationFrame(paso);
  return d;
}
