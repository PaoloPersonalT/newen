// Motor único de animación: personaje con esqueleto, IK, ritmo, cámara, luces y controles.
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.min.js';
import { GLTFLoader } from 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/environments/RoomEnvironment.js';
import { equipo } from '../gym.js?v=8';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), RAD = Math.PI / 180;
const X = V(1, 0, 0), Y = V(0, 1, 0), Z = V(0, 0, 1);
const giroX = a => Q().setFromAxisAngle(X, a), giroY = a => Q().setFromAxisAngle(Y, a);
const liso = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t) };
const entre = (v, a, b, s) => liso(a - s, a + s, v) * (1 - liso(b - s, b + s, v));

/* ---------- personaje (se carga una sola vez) ---------- */
let carga = null;
export const cargarPersonaje = () => carga ||= cargar();

async function cargar() {
  const gltf = await new GLTFLoader().loadAsync(new URL('./modelos/atleta.glb', import.meta.url).href);
  const raiz = gltf.scene; raiz.updateMatrixWorld(true);
  const huesos = {}, reposo = {};
  raiz.traverse(o => { if (o.isBone) { huesos[o.name] = o; reposo[o.name] = { p: o.getWorldPosition(V()), q: o.getWorldQuaternion(Q()), local: o.quaternion.clone() } } });
  const mallas = []; raiz.traverse(o => { if (o.isSkinnedMesh) { o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false; mallas.push(o) } });
  const pos = n => reposo[n].p, dist = (a, b) => pos(a).distanceTo(pos(b));
  const L = {
    muslo: dist('thigh_l', 'calf_l'), pierna: dist('calf_l', 'foot_l'), brazo: dist('upperarm_l', 'lowerarm_l'), ante: dist('lowerarm_l', 'hand_l'),
    tobillo: pos('foot_l').y, cadera: pos('thigh_l').clone().add(pos('thigh_r')).multiplyScalar(.5),
    izq: Math.sign(pos('thigh_l').x), // lado del mundo en que quedó el costado izquierdo
  };
  return { raiz, huesos, reposo, mallas, L };
}

/* ---------- calzado ---------- */
// superficie continua por secciones: suela plana, capellada redondeada y puntera
function zapatilla(largo) {
  const N = 28, M = 28, pos = [], col = [], idx = [], c = new THREE.Color();
  for (let i = 0; i <= N; i++) {
    const u = i / N, extremo = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u - .5) * 2, 5)), .42);
    const w = (.05 + .011 * liso(.3, .72, u) - .006 * liso(.75, 1, u)) * extremo, h = (.105 - .05 * liso(.3, .72, u) - .012 * liso(.75, 1, u)) * Math.max(.25, extremo);
    for (let k = 0; k <= M; k++) {
      const a = k / M * Math.PI * 2, cx = Math.cos(a), cy = Math.sin(a), e = .62;
      const y = Math.max(0, h / 2 + Math.sign(cy) * Math.pow(Math.abs(cy), cy < 0 ? .3 : e) * h / 2);
      pos.push(Math.sign(cx) * Math.pow(Math.abs(cx), e) * w, y + .002 * liso(.8, 1, u), u * largo);
      c.set(y < .02 ? '#e5e7eb' : y < .027 ? '#d9363e' : '#1b2130'); col.push(c.r, c.g, c.b);
    }
  }
  for (let i = 0; i < N; i++) for (let k = 0; k < M; k++) { const a = i * (M + 1) + k, b = a + M + 1; idx.push(a, a + 1, b, a + 1, b + 1, b) }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .62, side: THREE.DoubleSide })); m.castShadow = true; m.receiveShadow = true; return m;
}

// la malla del pie se recoge dentro de la zapatilla
function calzar(P) {
  if (P.calzado) return; P.calzado = true;
  const { reposo: R, L } = P;
  for (const m of P.mallas) {
    if (!/Hero/i.test(m.material.name)) continue;
    const g = m.geometry, pos = g.attributes.position, p = V(), alto = L.tobillo + .02, pies = { 1: [], '-1': [] };
    m.updateWorldMatrix(true, false);
    const inv = m.matrixWorld.clone().invert();
    for (let i = 0; i < pos.count; i++) { m.getVertexPosition(i, p); p.applyMatrix4(m.matrixWorld); if (p.y < alto) pies[Math.sign(p.x) || 1].push([i, p.clone()]) }
    for (const s of ['l', 'r']) {
      const sx = Math.sign(R['foot_' + s].p.x), v = pies[sx]; if (!v.length) continue;
      const z0 = Math.min(...v.map(q => q[1].z)) - .008, z1 = Math.max(...v.map(q => q[1].z)) + .012, xc = R['foot_' + s].p.x + (R['ball_' + s].p.x - R['foot_' + s].p.x) * .7;
      // el pie queda escondido dentro de la zapatilla
      for (const [i, q] of v) {
        const k = 1 - liso(alto - .05, alto - .015, q.y);
        const d = q.clone().lerp(V(xc, .03 + (q.y - .03) * .4, z0 + .045 + (q.z - z0) * .68), k); d.applyMatrix4(inv); pos.setXYZ(i, d.x, d.y, d.z);
      }
      const zapato = zapatilla(z1 - z0); zapato.position.set(xc, 0, z0); P.raiz.add(zapato); zapato.updateMatrixWorld(true); P.huesos['foot_' + s].attach(zapato);
    }
    pos.needsUpdate = true; g.computeVertexNormals();
  }
}

/* ---------- pintura: ropa y músculos con borde difuminado ---------- */
function pintar(P, musculos) {
  calzar(P);
  const { reposo: R, L } = P;
  const pr = new Set(musculos.principales), se = new Set(musculos.secundarios);
  for (const m of P.mallas) {
    if (!/Hero/i.test(m.material.name)) { if (/Hair/i.test(m.material.name)) { m.material.map = null; m.material.color.set('#3b2418') } continue }
    const g = m.geometry, n = g.attributes.position.count, ropa = new Float32Array(n * 4), mus = new Float32Array(n * 2);
    const nombres = m.skeleton.bones.map(b => b.name), si = g.attributes.skinIndex, sw = g.attributes.skinWeight, p = V();
    for (let i = 0; i < n; i++) {
      m.getVertexPosition(i, p); p.applyMatrix4(m.matrixWorld);
      const w = {}; for (let k = 0; k < 4; k++) { const v = sw.getComponent(i, k); if (v > 0) { const b = nombres[si.getComponent(i, k)]; w[b] = (w[b] || 0) + v } }
      const suma = re => Object.entries(w).reduce((s, [b, v]) => s + (re.test(b) ? v : 0), 0);
      const lado = Math.sign(p.x) === L.izq ? 'l' : 'r', sx = Math.sign(p.x) || 1;
      // coordenadas a lo largo de un segmento: t (0 a 1), adelante y hacia afuera
      const seg = (a, b) => { const A = R[a + lado].p, B = R[b + lado].p, ab = B.clone().sub(A), t = p.clone().sub(A).dot(ab) / ab.lengthSq(), r = p.clone().sub(A).addScaledVector(ab, -t), l = r.length() || 1; return { t, f: r.z / l, o: r.x * sx / l } };
      const piernas = suma(/thigh|pelvis/), muslo = seg('thigh_', 'calf_'), canilla = seg('calf_', 'foot_'), brazo = seg('upperarm_', 'lowerarm_');
      const tronco = suma(/pelvis|spine|clavicle/), y = p.y - L.cadera.y;
      // ropa
      let c = null, a = 0;
      const poner = (color, v) => { if (v > a) { a = v; c = color } };
      poner([.075, .09, .13], Math.max(entre(y, -.16, .11, .006) * liso(.3, .6, piernas + suma(/spine_01/)), suma(/thigh/) > .4 ? 1 - liso(.46, .47, muslo.t) : 0)); // short
      const hombro = suma(/upperarm/);
      poner([.05, .16, .5], Math.max(liso(.105, .115, y) * (p.y < R.neck_01.p.y + .005 ? 1 : 0) * liso(.35, .6, tronco + hombro * .5), hombro > .3 ? 1 - liso(.42, .44, brazo.t) : 0)); // polera
      const media = 1 - liso(L.tobillo + .03, L.tobillo + .036, p.y);
      poner([.55, .58, .62], media); // calcetín
      const cab = suma(/Head/), hy = p.y - R.Head.p.y, hz = p.z - R.Head.p.z;
      poner([.045, .022, .01], liso(.5, .8, cab) * liso(.128, .142, hy - hz * .55)); // pelo corto
      if (c) ropa.set([...c, a], i * 4);
      // músculos
      const zonas = {
        cuadriceps: () => liso(.35, .6, suma(/thigh/)) * entre(muslo.t, .14, .9, .06) * liso(-.25, .45, muslo.f * .85 + muslo.o * .35),
        gluteos: () => liso(.3, .6, piernas) * entre(y, -.13, .075, .025) * liso(.15, .6, -(p.z - R.pelvis.p.z) / .11) * liso(.012, .035, Math.abs(p.x) + .012),
        aductores: () => liso(.35, .6, suma(/thigh/)) * entre(muslo.t, .08, .62, .08) * liso(.35, .8, -muslo.o) * liso(-.7, -.2, muslo.f),
        soleo: () => liso(.35, .6, suma(/calf/)) * entre(canilla.t, .12, .68, .08) * liso(.15, .65, -canilla.f),
        lumbares: () => liso(.3, .6, suma(/pelvis|spine/)) * entre(y, .09, .28, .03) * liso(.1, .55, -(p.z - R.spine_02.p.z) / .1) * (1 - liso(.075, .11, Math.abs(p.x))),
      };
      let rojo = 0, naranja = 0;
      for (const [k, f] of Object.entries(zonas)) { if (pr.has(k)) rojo = Math.max(rojo, f()); else if (se.has(k)) naranja = Math.max(naranja, f()) }
      mus.set([rojo, naranja * (1 - rojo)], i * 2);
    }
    g.setAttribute('aRopa', new THREE.BufferAttribute(ropa, 4)); g.setAttribute('aMus', new THREE.BufferAttribute(mus, 2));
    const mat = m.material; mat.metalness = 0;
    mat.onBeforeCompile = s => {
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aRopa; attribute vec2 aMus; varying vec4 vRopa; varying vec2 vMus;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvRopa = aRopa; vMus = aMus;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vRopa; varying vec2 vMus;')
        .replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb, vRopa.rgb, vRopa.a);\nfloat tela = vRopa.a * step(vRopa.g, .2);\ndiffuseColor.rgb = mix(diffuseColor.rgb, vec3(.78,.012,.006), vMus.x*(.92-.2*tela));\ndiffuseColor.rgb = mix(diffuseColor.rgb, vec3(.95,.23,.0), vMus.y*(.9));');
    };
    mat.customProgramCacheKey = () => 'atleta'; mat.needsUpdate = true;
  }
}

/* ---------- esqueleto: cada hueso se orienta, nunca se estira ---------- */
function base(dir, ref) { const y = dir.clone().normalize(), z = ref.clone().addScaledVector(y, -ref.dot(y)).normalize(), x = y.clone().cross(z); return Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)) }
function poner(P, nombre, qMundo) { const h = P.huesos[nombre]; h.parent.updateWorldMatrix(true, false); h.quaternion.copy(h.parent.getWorldQuaternion(Q()).invert().multiply(qMundo)); h.updateWorldMatrix(false, false) }
const aqui = (P, n) => { const h = P.huesos[n]; h.updateWorldMatrix(true, false); return h.getWorldPosition(V()) };
// orienta un hueso para que apunte en dir, con ref marcando su "cara"
function apuntar(P, n, hijo, ref0, dir, ref) { const R = P.reposo, d0 = R[hijo].p.clone().sub(R[n].p); poner(P, n, base(dir, ref).multiply(base(d0, ref0).invert()).multiply(R[n].q)) }
// IK de dos segmentos: devuelve la articulación del medio y el extremo alcanzado
function ik(raiz, fin, l1, l2, polo) {
  const d = fin.clone().sub(raiz); let n = d.length(); const u = d.divideScalar(n);
  n = Math.min(Math.max(n, Math.abs(l1 - l2) + .001), l1 + l2 - .0005);
  const a = (l1 * l1 - l2 * l2 + n * n) / (2 * n), h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  const p = polo.clone().addScaledVector(u, -polo.dot(u)).normalize();
  return [raiz.clone().addScaledVector(u, a).addScaledVector(p, h), raiz.clone().addScaledVector(u, n)];
}

// mano: dedos = hacia dónde apuntan, palma = hacia dónde mira; cierre 0 a 1
function mano(P, s, dedos, palma, cierre) {
  const R = P.reposo, along = R['middle_01_' + s].p.clone().sub(R['hand_' + s].p), cruz = R['index_01_' + s].p.clone().sub(R['pinky_01_' + s].p);
  const n0 = along.clone().cross(cruz).normalize(); if (n0.y > 0) n0.negate();
  poner(P, 'hand_' + s, base(dedos, palma).multiply(base(along, n0).invert()).multiply(R['hand_' + s].q));
  const eje = along.clone().cross(n0).normalize(); // gira los dedos hacia la palma
  for (const f of ['index', 'middle', 'ring', 'pinky', 'thumb']) for (let i = 1; i <= 3; i++) {
    const n = `${f}_0${i}_${s}`, h = P.huesos[n]; if (!h) continue;
    const local = R[n].q.clone().invert().multiply(Q().setFromAxisAngle(eje, cierre * (f === 'thumb' ? .3 : [.95, 1.25, .9][i - 1]))).multiply(R[n].q);
    h.quaternion.copy(R[n].local).multiply(local);
  }
  return n0;
}

/* ---------- postura en un instante ---------- */
const curva = (poses, d, k) => { // Catmull-Rom sobre las poses clave
  let i = 0; while (i < poses.length - 2 && d > poses[i + 1].d) i++;
  const p1 = poses[i], p2 = poses[i + 1], p0 = poses[i - 1] || p1, p3 = poses[i + 2] || p2, t = (d - p1.d) / (p2.d - p1.d), t2 = t * t, t3 = t2 * t;
  return .5 * (2 * p1[k] + (p2[k] - p0[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 + (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * t3);
};

function tronco(P, incl, aire) {
  const R = P.reposo;
  // la cadera es la bisagra; la columna queda neutra
  const reparto = [['pelvis', .7], ['spine_01', .12], ['spine_02', .1], ['spine_03', .08]];
  let suma = 0;
  for (const [n, k] of reparto) { suma += k; poner(P, n, giroX(incl * suma - (n === 'spine_03' ? aire * .012 : 0)).multiply(R[n].q)) }
}

function postura(P, f, d, dz, cabeza, aire) {
  const R = P.reposo, L = P.L;
  const centro = V(0, curva(f.poses, d, 'y'), curva(f.poses, dz, 'z'));
  // la pelvis se ubica de modo que el centro entre ambas caderas quede en "centro"
  const desfase = L.cadera.clone().sub(R.pelvis.p);
  const colocar = incl => {
    tronco(P, incl, aire);
    const h = P.huesos.pelvis, meta = centro.clone().sub(desfase.clone().applyQuaternion(giroX(incl * .7)));
    h.parent.updateWorldMatrix(true, false); h.position.copy(h.parent.worldToLocal(meta)); h.updateWorldMatrix(false, true);
    return aqui(P, 'neck_01').add(V(...f.barra.apoyo).applyQuaternion(giroX(incl)));
  };
  // primero la trayectoria del peso: se busca la inclinación que deja la barra sobre su línea
  let a = -5 * RAD, b = 75 * RAD;
  for (let i = 0; i < 18; i++) { const m = (a + b) / 2; if (colocar(m).z < f.barra.z) a = m; else b = m }
  const incl = (a + b) / 2, barra = colocar(incl);
  // cuello y cabeza: mirada al frente y algo abajo
  poner(P, 'neck_01', giroX(incl * .55).multiply(R.neck_01.q)); poner(P, 'Head', giroX(cabeza).multiply(R.Head.q));

  const lados = {};
  for (const s of ['l', 'r']) {
    const sx = s === 'l' ? L.izq : -L.izq, punta = f.pies.punta * RAD * sx;
    // pierna: tobillo fijo, rodilla en la dirección del pie
    const cad = aqui(P, 'thigh_' + s), tob = V(sx * f.pies.x, L.tobillo, f.pies.z), polo = V(Math.sin(punta * 1.15), 0, Math.cos(punta * 1.15));
    const [rod] = ik(cad, tob, L.muslo, L.pierna, polo);
    apuntar(P, 'thigh_' + s, 'calf_' + s, Z, rod.clone().sub(cad), polo);
    apuntar(P, 'calf_' + s, 'foot_' + s, Z, tob.clone().sub(aqui(P, 'calf_' + s)), polo);
    poner(P, 'foot_' + s, giroY(punta).multiply(R['foot_' + s].q));
    poner(P, 'ball_' + s, giroY(punta).multiply(R['ball_' + s].q));
    // brazo: la mano va a la barra
    const agarre = V(sx * f.manos.x, barra.y, barra.z), dedos = V(-sx * .12, .8, .5).normalize(), palma = V(-sx * .15, -.45, .88).normalize();
    const muneca = agarre.clone().addScaledVector(dedos, -.072).addScaledVector(palma, -.028);
    poner(P, 'clavicle_' + s, giroY(sx * 11 * RAD).multiply(giroX(incl)).multiply(R['clavicle_' + s].q));
    const hom = aqui(P, 'upperarm_' + s), poloB = V(sx * .35, -1, -.55).applyQuaternion(giroX(incl * .5));
    const [codo, fin] = ik(hom, muneca, L.brazo, L.ante, poloB);
    apuntar(P, 'upperarm_' + s, 'lowerarm_' + s, V(0, 0, -1), codo.clone().sub(hom), poloB);
    const n0 = (() => { const al = R['middle_01_' + s].p.clone().sub(R['hand_' + s].p), cr = R['index_01_' + s].p.clone().sub(R['pinky_01_' + s].p), n = al.cross(cr).normalize(); return n.y > 0 ? n.negate() : n })();
    apuntar(P, 'lowerarm_' + s, 'hand_' + s, n0, fin.clone().sub(codo), palma);
    mano(P, s, dedos, palma, 1);
    lados[s] = { cad, rod, tob: aqui(P, 'foot_' + s), hom, codo, mano: aqui(P, 'hand_' + s), agarre };
  }
  return { barra, incl, centro, lados };
}

/* ---------- ritmo ---------- */
const suave = t => .5 - .5 * Math.cos(Math.PI * t);
export const duracion = f => f.ritmo.reduce((s, r) => s + r[1], 0);
export function fase(f, t) {
  let u = ((t % duracion(f)) + duracion(f)) % duracion(f), d = 0;
  for (const [nombre, seg] of f.ritmo) {
    if (u <= seg) { const k = suave(u / seg); return { nombre, d: nombre === 'excentrica' ? k : nombre === 'concentrica' ? 1 - k : nombre === 'pausa' ? 1 : 0 } }
    u -= seg; if (nombre === 'excentrica') d = 1;
  }
  return { nombre: 'pausa2', d };
}

/* ---------- escena ---------- */
function escena(render) {
  const s = new THREE.Scene(); s.background = new THREE.Color('#c9d3e4');
  s.environment = new THREE.PMREMGenerator(render).fromScene(new RoomEnvironment(render), .04).texture;
  s.add(new THREE.HemisphereLight('#f4f7ff', '#3d465c', .3));
  const luz = (color, fuerza, x, y, z) => { const l = new THREE.DirectionalLight(color, fuerza); l.position.set(x, y, z); s.add(l); return l };
  luz('#e8eeff', .6, -2.8, 1.8, 1.6); luz('#8fbcff', 1.6, -1.6, 2.6, -2.8);
  const sol = luz('#ffe4c2', 1.8, 1.8, 3.8, 2.2); sol.castShadow = true; sol.shadow.mapSize.set(1024, 1024); sol.shadow.normalBias = .02;
  Object.assign(sol.shadow.camera, { left: -2.2, right: 2.2, top: 2.6, bottom: -2.2 });
  const piso = (r, color, y) => { const m = new THREE.Mesh(new THREE.CircleGeometry(r, 72), new THREE.MeshStandardMaterial({ color, roughness: .93 })); m.rotation.x = -Math.PI / 2; m.position.y = y; m.receiveShadow = true; s.add(m) };
  piso(3.4, '#7d8699', -.006);
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 4, 64, 64, 63);
  g.addColorStop(0, 'rgba(0,0,0,.75)'); g.addColorStop(.5, 'rgba(0,0,0,.4)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  const mancha = new THREE.CanvasTexture(c);
  s.contacto = (px, pz, w, l) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, l), new THREE.MeshBasicMaterial({ map: mancha, transparent: true, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.set(px, .0015, pz); s.add(m); return m };
  return s;
}

export const VISTAS = { 'tres-cuartos': [40, 12], lateral: [90, 4], frontal: [0, 4] };

/* ---------- montar un ejercicio en un contenedor ---------- */
export async function montar(caja, ficha, { automatico = true } = {}) {
  const P = await cargarPersonaje();
  const render = new THREE.WebGLRenderer({ antialias: true });
  render.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); render.toneMapping = THREE.ACESFilmicToneMapping; render.shadowMap.enabled = true; render.shadowMap.type = THREE.PCFSoftShadowMap;
  render.domElement.style.cssText = 'width:100%;aspect-ratio:1;display:block;border-radius:16px;touch-action:none;cursor:grab';
  caja.replaceChildren(render.domElement);
  const s = escena(render), cam = new THREE.PerspectiveCamera(32, 1, .05, 40);
  pintar(P, ficha.musculos); s.add(P.raiz);

  // equipo (piezas compartidas con gym.js)
  const g = new THREE.Group(); s.add(g);
  const rack = ficha.equipo.includes('rack') ? equipo(g, ['rack', -.55, 1.36]) : null;
  const antesBarra = g.children.length;
  const barra = ficha.equipo.includes('barra') ? equipo(g, 'barraEspalda') : null;
  g.children.slice(antesBarra).forEach(o => o.userData.barra = true);
  for (const sx of [-1, 1]) { s.contacto(sx * ficha.pies.x, ficha.pies.z + .06, .24, .4); s.contacto(sx * .6, -.55, .3, .3); s.contacto(sx * .6, -.97, .3, .3) }

  const aire = t => .5 - .5 * Math.cos(t * Math.PI * 2 / duracion(ficha));
  function poseEn(t) {
    // leve desfase: la cadera parte antes hacia atrás y la cabeza llega al final
    const d = fase(ficha, t).d, dz = fase(ficha, t + .07).d, dc = fase(ficha, t - .12).d;
    const j = postura(P, ficha, d, dz, dc * 12 * RAD, aire(t));
    rack?.(j);
    barra?.({ pecho: j.barra.clone().add(V(0, -.03, .135)), fwd: Z, up: Y, lat: X });
    return j;
  }

  const discos = []; g.traverse(o => { if (o.isMesh && o.geometry.type === 'CylinderGeometry' || o.isMesh && o.geometry.type === 'TorusGeometry' || o.geometry?.type === 'PlaneGeometry') { let p = o.parent, deBarra = false; while (p && p !== g) { if (p.userData.barra) deBarra = true; p = p.parent } if (deBarra) discos.push([o, o.material]) } });
  const velos = new Map(), transparentar = si => discos.forEach(([o, m]) => { if (!velos.has(m)) { const c = m.clone(); c.transparent = true; c.opacity = .18; c.depthWrite = false; velos.set(m, c) } o.material = si ? velos.get(m) : m });

  const est = { t: 0, pausa: false, vel: 1, ang: 0, alt: 0, zoom: 1 };
  const vista = n => { const [a, e] = VISTAS[n]; est.ang = a * RAD; est.alt = e * RAD; est.zoom = 1 };
  vista(ficha.camara.vista);
  function dibujar() {
    const m = V(...ficha.camara.mira), r = ficha.camara.distancia / est.zoom;
    transparentar(Math.abs(Math.sin(est.ang)) > .93);
    cam.position.set(m.x + Math.sin(est.ang) * Math.cos(est.alt) * r, m.y + Math.sin(est.alt) * r, m.z + Math.cos(est.ang) * Math.cos(est.alt) * r); cam.lookAt(m);
    render.render(s, cam);
  }
  const medir = () => { const l = render.domElement.clientWidth || 360; render.setSize(l, l, false) };
  medir(); addEventListener('resize', () => { medir(); dibujar() });

  // arrastrar para girar, pellizcar o rueda para acercar
  const dedos = new Map(), c = render.domElement;
  c.onpointerdown = e => { c.setPointerCapture(e.pointerId); dedos.set(e.pointerId, [e.clientX, e.clientY]) };
  c.onpointermove = e => {
    const a = dedos.get(e.pointerId); if (!a) return;
    const otro = [...dedos].find(([k]) => k !== e.pointerId)?.[1];
    if (otro) est.zoom *= Math.hypot(e.clientX - otro[0], e.clientY - otro[1]) / (Math.hypot(a[0] - otro[0], a[1] - otro[1]) || 1);
    else { est.ang -= (e.clientX - a[0]) * .01; est.alt = Math.min(1.2, Math.max(-.02, est.alt + (e.clientY - a[1]) * .006)) }
    est.zoom = Math.min(2.5, Math.max(.6, est.zoom)); dedos.set(e.pointerId, [e.clientX, e.clientY]); if (est.pausa) dibujar();
  };
  c.onpointerup = c.onpointercancel = e => dedos.delete(e.pointerId);
  c.onwheel = e => { e.preventDefault(); est.zoom = Math.min(2.5, Math.max(.6, est.zoom * Math.exp(-e.deltaY * .0012))); if (est.pausa) dibujar() };

  // solo se dibuja mientras se ve
  let antes = 0, visible = true, cuadro = 0;
  const paso = ahora => {
    cuadro = 0; const dt = antes ? Math.min(ahora - antes, 100) / 1000 : 0; antes = ahora;
    if (!est.pausa) est.t += dt * est.vel;
    poseEn(est.t); dibujar(); api.alCambiar?.(fase(ficha, est.t).nombre); seguir();
  };
  const seguir = () => { if (!cuadro && visible && !document.hidden && automatico) cuadro = requestAnimationFrame(paso) };
  new IntersectionObserver(e => { visible = e[0].isIntersecting; antes = 0; seguir() }).observe(c);
  document.addEventListener('visibilitychange', () => { antes = 0; seguir() });

  const api = {
    est, vista: n => { vista(n); poseEn(est.t); dibujar() }, pausar: v => { est.pausa = v }, velocidad: v => { est.vel = v },
    ficha, ver: t => { est.t = t; const j = poseEn(t); dibujar(); return j }, P, escena: s, alCambiar: null,
  };
  api.ver(0); seguir();
  return api;
}
