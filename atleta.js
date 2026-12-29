// Atleta: modelo humano con esqueleto (models/athlete.glb, maniquí "Xbot" de Mixamo tomado de los ejemplos de three.js).
// Cada hueso se coloca sobre las articulaciones que calcula anim3d.js, así manos y pies quedan donde dice el ejercicio.
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.min.js';
import { GLTFLoader } from 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/loaders/GLTFLoader.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), M4 = () => new THREE.Matrix4();
const liso = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t) };
const entre = (v, a, b, s = .035) => liso(a - s, a + s, v) * (1 - liso(b - s, b + s, v));

/* ---------- qué músculos trabaja cada ejercicio ---------- */
const NOMBRES = { cuadriceps: 'cuádriceps', isquios: 'isquiotibiales', gluteos: 'glúteos', gemelos: 'gemelos', biceps: 'bíceps', triceps: 'tríceps', pecho: 'pecho', dorsal: 'dorsal ancho', trapecio: 'trapecio', hombro: 'hombros', abdomen: 'abdomen', lumbar: 'zona lumbar' };
const REGLAS = [
  [/movilidad|Estiramiento|Retracción|Extensión torácica|Dorsiflexión|Basculación|Ángeles|Activación|Respiración/i, []],
  [/Peso muerto|rumano|Buenos días/i, ['isquios', 'gluteos']], [/cuádriceps/i, ['cuadriceps']], [/femoral/i, ['isquios']],
  [/Hip thrust|Puente|Patada de glúteo/i, ['gluteos']], [/Elevación de talones|gemelo/i, ['gemelos']],
  [/Plancha|Crunch|abdominal|Dead bug|Rueda|Elevación de piernas|Hollow|Mountain|Escaladores|Pallof/i, ['abdomen']],
  [/Sentadilla|Zancada|Step|Prensa|Desplante/i, ['cuadriceps', 'gluteos']],
  [/tríceps|francés|agarre cerrado|por encima de la cabeza|Fondos en silla|Fondos en paralelas para/i, ['triceps']],
  [/Curl|bíceps/i, ['biceps']], [/Encogimientos/i, ['trapecio']],
  [/Jalón|Dominada|Pullover|Remo(?! al mentón)/i, ['dorsal']], [/militar|hombro|Elevaciones|Vuelos|Face pull|mentón|Pike/i, ['hombro']],
  [/Press|Flexiones|Aperturas|Cruces|Fondos/i, ['pecho']],
  [/Hiperextensiones|Superman|Bird-dog/i, ['lumbar']]];
export const musculosDe = nombre => (REGLAS.find(r => r[0].test(nombre)) || [0, []])[1];
export const nombreMusculos = l => l.map(k => NOMBRES[k]).join(' y ');

export async function cargar() {
  const gltf = await new GLTFLoader().loadAsync(new URL('./models/athlete.glb', import.meta.url).href);
  const raiz = gltf.scene; raiz.updateMatrixWorld(true);
  const mallas = []; raiz.traverse(o => o.isSkinnedMesh && mallas.push(o));
  // posición de reposo de cada hueso, en metros
  const huesos = [], reposo = new Map();
  raiz.traverse(o => { if (o.isBone) huesos.push(o) });
  mallas.forEach(m => m.skeleton.bones.forEach((b, i) => reposo.set(b, M4().copy(m.skeleton.boneInverses[i]).invert())));
  huesos.forEach(b => { if (!reposo.has(b)) reposo.set(b, b.matrixWorld.clone()) });
  const nom = b => b.name.replace(/^mixamorig:?/, ''), H = {};
  huesos.forEach(b => H[nom(b)] = b);
  const P = n => V().setFromMatrixPosition(reposo.get(H[n]));
  const mitad = (a, b) => P(a).add(P(b)).multiplyScalar(.5);
  const cadera0 = mitad('LeftUpLeg', 'RightUpLeg'), hombros0 = mitad('LeftArm', 'RightArm'), ancho0 = P('LeftArm').distanceTo(P('RightArm')) / 2;
  const k = .87 / (P('LeftUpLeg').distanceTo(P('LeftLeg')) + P('LeftLeg').distanceTo(P('LeftFoot')));

  /* ----- ropa y músculos pintados sobre la malla ----- */
  const tela = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .62, metalness: .02 });
  const info = mallas.map(m => {
    m.material = tela; m.castShadow = m.receiveShadow = true; m.frustumCulled = false;
    const g = m.geometry, pos = g.attributes.position, idx = g.attributes.skinIndex, peso = g.attributes.skinWeight, v = V(), lista = [];
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(m.bindMatrix);
      let mayor = 0, hueso = '';
      for (let c = 0; c < 4; c++) if (peso.getComponent(i, c) > mayor) { mayor = peso.getComponent(i, c); hueso = nom(m.skeleton.bones[idx.getComponent(i, c)]) }
      lista.push([v.x, v.y, v.z, hueso]);
    }
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(pos.count * 3), 3));
    return { g, lista };
  });
  const color = c => new THREE.Color(c), PIEL = color('#c98d68'), POLERA = color('#1f5fd6'), CORTO = color('#1b2434'), MEDIA = color('#e8ecf2'), ZAPATO = color('#eef1f5'), PELO = color('#2e1d12'), ROJO = color('#e8200a'), FRANJA = color('#dfe8ff');
  const fraccion = (p, a, b) => { const A = P(a), d = P(b).sub(A); return p.clone().sub(A).dot(d) / d.lengthSq() };
  const HY = cadera0.y, SY = hombros0.y, cabeza0 = P('Head');
  function regiones(x, y, z, h) {
    const lado = h.startsWith('Right') ? 'Right' : 'Left', base = h.replace(/^(Left|Right)/, ''), p = V(x, y, z), r = {};
    r.base = base;
    if (base === 'UpLeg') r.t = fraccion(p, lado + 'UpLeg', lado + 'Leg');
    if (base === 'Leg') r.t = fraccion(p, lado + 'Leg', lado + 'Foot');
    if (base === 'Arm') r.t = fraccion(p, lado + 'Arm', lado + 'ForeArm');
    const eje = base === 'UpLeg' ? P(lado + 'UpLeg').z : base === 'Leg' ? P(lado + 'Leg').z : base === 'Arm' ? P(lado + 'Arm').z : P('Spine1').z;
    r.frente = z - eje; return r;
  }
  function ropa(x, y, z, r) {
    const b = r.base;
    if (b.startsWith('Hand') || b === 'ForeArm' || b === 'Neck') return PIEL;
    if (b === 'Head' || b.startsWith('HeadTop') || b.endsWith('Eye')) { const dy = y - cabeza0.y, dz = z - cabeza0.z; return dy > .135 - Math.max(0, -dz) * .9 || (dz < -.01 && dy > .03) ? PELO : PIEL }
    if (b === 'Arm') return r.t < .5 ? POLERA : r.t < .56 ? FRANJA : PIEL;
    if (b === 'Foot' || b.startsWith('Toe')) return ZAPATO;
    if (b === 'Leg') return r.t > .84 ? MEDIA : PIEL;
    if (b === 'UpLeg') return r.t < .6 ? CORTO : PIEL;
    return y < HY + .09 ? CORTO : y < HY + .11 ? FRANJA : POLERA;
  }
  const ZONA = {
    cuadriceps: (x, y, z, r) => r.base === 'UpLeg' ? entre(r.t, .18, .93, .09) * liso(-.02, .04, r.frente) : 0,
    isquios: (x, y, z, r) => r.base === 'UpLeg' ? entre(r.t, .3, .95, .08) * liso(-.015, -.05, r.frente) : 0,
    gluteos: (x, y, z, r) => /Hips|UpLeg|Spine$/.test(r.base) ? entre(y, HY - .13, HY + .07) * liso(.0, -.05, z - cadera0.z) : 0,
    gemelos: (x, y, z, r) => r.base === 'Leg' ? entre(r.t, .06, .52, .08) * liso(.005, -.03, r.frente) : 0,
    biceps: (x, y, z, r) => r.base === 'Arm' ? entre(r.t, .35, .97, .09) * liso(-.012, .025, r.frente) : 0,
    triceps: (x, y, z, r) => r.base === 'Arm' ? entre(r.t, .22, .95, .09) * liso(.012, -.025, r.frente) : 0,
    hombro: (x, y, z, r) => r.base === 'Arm' ? 1 - liso(.18, .36, r.t) : r.base === 'Shoulder' ? liso(ancho0 - .1, ancho0 - .04, Math.abs(x)) : 0,
    pecho: (x, y, z, r) => /Spine|Shoulder/.test(r.base) ? entre(y, SY - .17, SY - .01) * liso(.01, .06, r.frente) * (1 - liso(.14, .19, Math.abs(x))) : 0,
    dorsal: (x, y, z, r) => /Spine|Shoulder|^Arm/.test(r.base) ? entre(y, SY - .34, SY - .05) * liso(-.0, -.05, r.frente) * liso(.015, .055, Math.abs(x)) : 0,
    trapecio: (x, y, z, r) => /Spine|Shoulder|Neck/.test(r.base) ? liso(SY - .14, SY - .07, y) * liso(.01, -.03, r.frente) * (1 - liso(.11, .16, Math.abs(x))) : 0,
    abdomen: (x, y, z, r) => /Hips|Spine/.test(r.base) ? entre(y, HY + .09, SY - .2) * liso(.02, .07, r.frente) * (1 - liso(.08, .13, Math.abs(x))) : 0,
    lumbar: (x, y, z, r) => /Hips|Spine/.test(r.base) ? entre(y, HY + .04, HY + .22) * liso(-.0, -.05, r.frente) * (1 - liso(.08, .13, Math.abs(x))) : 0,
  };
  info.forEach(o => o.r = o.lista.map(([x, y, z, h]) => regiones(x, y, z, h)));
  function pintarMusculos(lista = []) {
    const c = new THREE.Color();
    info.forEach(({ g, lista: l, r }) => { const a = g.attributes.color;
      l.forEach(([x, y, z], i) => { c.copy(ropa(x, y, z, r[i])); let w = 0; lista.forEach(m => w = Math.max(w, ZONA[m](x, y, z, r[i]))); if (w) c.lerp(ROJO, Math.min(1, w * 1.15)); a.setXYZ(i, c.r, c.g, c.b) });
      a.needsUpdate = true });
  }

  /* ----- poses ----- */
  const marco = (a, r) => { const y = r.clone().addScaledVector(a, -r.dot(a)); if (y.lengthSq() < 1e-6) y.set(0, 1, 0).addScaledVector(a, -a.y); y.normalize(); return M4().makeBasis(a, y, a.clone().cross(y)) };
  // transforma el segmento de reposo a0→b0 en a1→b1 (ref: hacia dónde mira su cara delantera)
  function segmento(a0, b0, r0, a1, b1, r1) {
    const u0 = b0.clone().sub(a0), u1 = b1.clone().sub(a1), l0 = u0.length(), l1 = u1.length() || 1e-4; u0.divideScalar(l0); u1.divideScalar(l1);
    const B0 = marco(u0, r0), B1 = marco(u1, r1);
    return M4().makeTranslation(a1.x, a1.y, a1.z).multiply(B1).multiply(M4().makeScale(l1 / l0, k, k)).multiply(B0.invert()).multiply(M4().makeTranslation(-a0.x, -a0.y, -a0.z));
  }
  const rigido = (p0, p1, q, s) => M4().compose(p1, q, s).multiply(M4().makeTranslation(-p0.x, -p0.y, -p0.z));
  const perp = (v, a) => v.clone().addScaledVector(a, -v.dot(a));
  // delantera de un miembro: la que tendría al girar sin torsión, inclinada hacia donde se dobla
  function delante(dir0, dir1, qBase, dobla, peso) {
    const r = V(0, 0, 1).applyQuaternion(qBase), a = dir0.clone().applyQuaternion(qBase);
    r.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(a, dir1));
    return perp(r, dir1).normalize().multiplyScalar(.45).addScaledVector(perp(dobla, dir1), peso);
  }
  const dedos = new Set(huesos.filter(b => /Hand(Thumb|Index|Middle|Ring|Pinky)\d/.test(b.name)));
  const giroDedo = new Map();
  dedos.forEach(b => { const hijo = b.children.find(c => c.isBone); if (!hijo) return; const n = +nom(b).slice(-1), pulgar = /Thumb/.test(b.name);
    const d = V().setFromMatrixPosition(reposo.get(hijo)).sub(V().setFromMatrixPosition(reposo.get(b))).normalize(), eje = d.clone().cross(V(0, -1, 0)).normalize();
    giroDedo.set(b, { eje, max: (pulgar ? [18, 30, 35] : [62, 80, 55])[n - 1] * Math.PI / 180 || 0 }) });

  function pintar(j, info = {}, resp = 0) {
    const { agarre = () => 'prono', cierra = true } = info;
    const D = {}, qI = new THREE.Quaternion();
    const s3 = V(k, k, k), torso = hombros0.y - cadera0.y, largo = j.pecho.distanceTo(j.cadera), ancho = k + (.2 / ancho0 - k) * .55;
    const curva = f => j.cadera.clone().multiplyScalar((1 - f) * (1 - f)).addScaledVector(j.medio, 2 * f * (1 - f)).addScaledVector(j.pecho, f * f);
    const tronco = (p0, f) => { const q = j.q.clone().slerp(j.q2, f), sc = V(k + (ancho - k) * f, largo / torso, k * (1 + resp * .03 * f));
      const base = V(cadera0.x, cadera0.y + torso * f, cadera0.z + (hombros0.z - cadera0.z) * f);
      return rigido(base, curva(f), q, sc) };
    D.Hips = tronco(cadera0, 0);
    ['Spine', 'Spine1', 'Spine2'].forEach(n => D[n] = tronco(P(n), Math.min(1, Math.max(0, (P(n).y - cadera0.y) / torso))));
    const pecho = rigido(hombros0, j.pecho, j.q2, V(ancho, largo / torso, k * (1 + resp * .03)));
    const cab = j.pecho.clone().addScaledVector(j.up, .035).addScaledVector(j.cuello, .165).addScaledVector(j.fwd, j.cz);
    const centro0 = cabeza0.clone().add(V(0, .075, .015));
    D.Head = rigido(centro0, cab, j.qc, s3); D.HeadTop_End = D.LeftEye = D.RightEye = D.Head;
    const nuca = cabeza0.clone().applyMatrix4(D.Head), cuello0 = P('Neck').applyMatrix4(pecho);
    D.Neck = segmento(P('Neck'), cabeza0, V(0, 0, 1), cuello0, nuca, V(0, 0, 1).applyQuaternion(j.q2.clone().slerp(j.qc, .5)));
    j.lados.forEach((l, i) => {
      const N = i ? 'Right' : 'Left', s = i ? -1 : 1, X = V(s, 0, 0), abajo = V(0, -1, 0);
      D[N + 'Shoulder'] = segmento(P(N + 'Shoulder'), P(N + 'Arm'), V(0, 0, 1), P(N + 'Shoulder').applyMatrix4(pecho), l.hom, V(0, 0, 1).applyQuaternion(j.q2));
      const codo = l.hom.clone().lerp(l.codo, .94);
      // mano: eje de los dedos y dirección del pulgar
      let e = l.mano.clone().sub(codo).normalize(), tipo = agarre(j, i), muneca;
      const enSuelo = l.mano.y < .13 && !cierra;
      if (enSuelo) { const h = V(j.up.x, 0, j.up.z); if (h.lengthSq() < .1) h.set(j.fwd.x, 0, j.fwd.z); e = h.normalize() }
      let t = tipo === 'supino' ? j.lat.clone().multiplyScalar(s) : tipo === 'neutro' ? j.fwd.clone().addScaledVector(j.up, .35) : j.lat.clone().multiplyScalar(-s);
      t = perp(t, e); if (t.lengthSq() < .08) t = perp(j.fwd.clone().add(j.up), e); t.normalize();
      const palma = e.clone().cross(t).multiplyScalar(i ? -1 : 1);
      muneca = enSuelo ? l.mano.clone().addScaledVector(e, -.055).add(V(0, .012, 0)) : l.mano.clone().addScaledVector(e, -.058).addScaledVector(palma, -.024);
      const u = codo.clone().sub(l.hom).normalize(), f = muneca.clone().sub(codo).normalize();
      const frente = delante(X, u, j.q2, f, 1.2);
      D[N + 'Arm'] = segmento(P(N + 'Arm'), P(N + 'ForeArm'), V(0, 0, 1), l.hom, codo, frente);
      D[N + 'ForeArm'] = segmento(P(N + 'ForeArm'), P(N + 'Hand'), V(0, 0, 1), codo, muneca, perp(t, f).multiplyScalar(.8).addScaledVector(perp(frente, f), .2));
      const R = marco(e, t).multiply(marco(X.clone(), V(0, 0, 1)).invert());
      D[N + 'Hand'] = rigido(P(N + 'Hand'), muneca, new THREE.Quaternion().setFromRotationMatrix(R), s3);
      // piernas y pies
      const fm = l.rod.clone().sub(l.cad).normalize(), fp = l.tob.clone().sub(l.rod).normalize();
      const rod = delante(abajo, fm, j.q, fp.clone().negate(), 1.6);
      D[N + 'UpLeg'] = segmento(P(N + 'UpLeg'), P(N + 'Leg'), V(0, 0, 1), l.cad, l.rod, rod);
      D[N + 'Leg'] = segmento(P(N + 'Leg'), P(N + 'Foot'), V(0, 0, 1), l.rod, l.tob, perp(V(0, 0, 1).applyQuaternion(l.qpie), fp).normalize().multiplyScalar(.6).addScaledVector(perp(rod, fp), .4));
      const suela = V(0, P(N + 'Foot').y * k - .077, 0).applyQuaternion(l.qpie);
      D[N + 'Foot'] = rigido(P(N + 'Foot'), l.tob.clone().add(suela), l.qpie, s3);
      D[N + 'ToeBase'] = D[N + 'Toe_End'] = D[N + 'Foot'];
    });
    // huesos en orden de padre a hijo
    huesos.forEach(b => {
      const n = nom(b);
      if (D[n]) b.matrixWorld.multiplyMatrices(D[n], reposo.get(b));
      else {
        const local = M4().copy(reposo.get(b.parent) || b.parent.matrixWorld).invert().multiply(reposo.get(b));
        const g = giroDedo.get(b);
        if (g) { const q = V(); const Q = new THREE.Quaternion(), S = V(); reposo.get(b).decompose(q, Q, S); const eje = g.eje.clone().applyQuaternion(Q.invert()); local.multiply(M4().makeRotationAxis(eje.normalize(), g.max * (cierra ? 1 : .15))) }
        b.matrixWorld.multiplyMatrices(b.parent.matrixWorld, local);
      }
    });
  }
  // las matrices de los huesos se escriben a mano: three.js no debe recalcularlas
  huesos.forEach(b => { b.matrixAutoUpdate = b.matrixWorldAutoUpdate = false; b.updateMatrixWorld = () => {} });
  return { raiz, pintar, pintarMusculos };
}
