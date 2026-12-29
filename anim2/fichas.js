// Cada ejercicio es una ficha de DATOS. El motor (motor.js) no sabe nada de ejercicios concretos.
export const FICHAS = {
  'sentadilla-barra': {
    nombre: 'Sentadilla trasera con barra',
    equipo: ['rack', 'barra'],
    musculos: { principales: ['cuadriceps', 'gluteos'], secundarios: ['aductores', 'soleo', 'lumbares'] },
    // puntos fijos para el IK
    pies: { x: .23, z: 0, punta: 27 },           // tobillos (m) y apertura de las puntas (grados)
    manos: { x: .42, sobre: 'barra' },
    // trayectoria del peso: la barra baja y sube en una línea vertical sobre el medio pie
    barra: { z: .074, apoyo: [0, -.025, -.118] }, // apoyo: posición respecto de la base del cuello
    // poses clave: cuánto ha bajado (0 a 1), cadera (alto en m, z en m); el tronco se calcula para cumplir la trayectoria
    poses: [
      { d: 0, y: .965, z: .032 },
      { d: .5, y: .728, z: -.075 },
      { d: 1, y: .447, z: -.104 },
    ],
    // ritmo en segundos, en orden; la sentadilla empieza bajando
    ritmo: [['excentrica', 2], ['pausa', .5], ['concentrica', 1], ['pausa2', .5]],
    camara: { vista: 'tres-cuartos', mira: [0, .9, -.05], distancia: 4.1 },
    fuente: 'ExRx (Barbell Squat) y pautas del documento: rodilla 110-130°, cadera 100-120°',
  },
};
