// Como se arma el cuerpo de cada robot para la fisica: que huesos van juntos, de que se cuelgan y cuanto pesan.
import * as THREE from 'three';

const lados = f => ['I', 'D'].flatMap(f);
/** [huesos, desde, hasta, radio, masa, padre, extra]. hasta puede ser un hueso o un desplazamiento. */
const PERSONA = [
  [['cadera', 'espina'], 'cadera', 'espina', 0.15, 22, null, { choca: 1, golpe: 0.8 }],
  [['pecho'], 'pecho', 'cuello', 0.17, 24, 'cadera', { abre: 0.45, choca: 1, golpe: 1.25 }],
  [['cuello', 'cabeza'], 'cuello', [0, 0.2, 0], 0.09, 6, 'pecho', { abre: 0.6, golpe: 1.4 }],
  ...lados(L => [
    [['hombro' + L], 'hombro' + L, 'codo' + L, 0.055, 4, 'pecho', { abre: 1.25 }],
    [['codo' + L, 'muneca' + L], 'codo' + L, [0, -0.36, 0], 0.045, 3, 'hombro' + L, { abre: 1.05 }],
    [['pierna' + L], 'pierna' + L, 'rodilla' + L, 0.075, 9, 'cadera', { abre: 0.85, golpe: 0.7 }],
    [['rodilla' + L, 'tobillo' + L], 'rodilla' + L, 'tobillo' + L, 0.06, 6, 'pierna' + L, { abre: 0.9, golpe: 0.5 }],
  ]),
];
const PERRO = [
  [['cuerpo'], [0, 0.04, 0.42], [0, 0.03, -0.44], 0.19, 40, null, { choca: 1 }],
  [['cuello', 'cabeza'], 'cuello', [0, 0.12, 0.34], 0.09, 8, 'cuerpo', { abre: 0.7, golpe: 1.3 }],
  [['cola', 'cola2'], 'cola', 'cola2', 0.035, 2, 'cuerpo', { abre: 0.8 }],
  ...lados(L =>
    ['A', 'P'].flatMap(F => [
      [[`m${F}${L}`], `m${F}${L}`, `c${F}${L}`, 0.07, 5, 'cuerpo', { abre: 0.9 }],
      [[`c${F}${L}`, `p${F}${L}`], `c${F}${L}`, `p${F}${L}`, 0.045, 3, `m${F}${L}`, { abre: 1 }],
    ]),
  ),
];
const listos = new Map();

/** El plan de cuerpos de una especie, o null si no es un robot que se pueda desplomar. */
export function esqueleto(h) {
  if (!h.robot) {
    return null;
  }
  if (!listos.has(h)) {
    listos.set(h, arma(h));
  }
  return listos.get(h);
}
function arma(h) {
  const en = n => new THREE.Vector3(...h.reposo[h.huesos.indexOf(n)]);
  const lista = h.huesos.includes('cadera') ? PERSONA : h.huesos.includes('mAI') ? PERRO : null;
  if (!lista) {
    // drones y garrapatas: caen enteros, como una cascara
    const r = Math.min(0.5, h.alto * 0.22);
    const c = en(h.huesos[0]);
    return [
      {
        huesos: h.huesos.map((_, i) => i),
        guia: 0,
        a: c.clone().add(new THREE.Vector3(-r * 0.35, 0, 0)),
        b: c.clone().add(new THREE.Vector3(r * 0.35, 0, 0)),
        r,
        masa: 18,
        choca: 1,
      },
    ];
  }
  const dueno = {};
  return lista.map(([huesos, desde, hasta, r, masa, padre, extra], i) => {
    huesos.forEach(n => (dueno[n] = i));
    const guia = h.huesos.indexOf(huesos[0]);
    const base = en(huesos[0]);
    const punto = q => (typeof q === 'string' ? en(q) : base.clone().add(new THREE.Vector3(...q)));
    return {
      huesos: huesos.map(n => h.huesos.indexOf(n)),
      guia,
      a: punto(desde),
      b: punto(hasta),
      r,
      masa,
      ...(padre ? { de: dueno[padre] } : {}),
      ...extra,
    };
  });
}
