// Dos focos fijos para todas las escenas. Agregar o quitar una luz obliga a la tarjeta a rehacer todos los materiales
// (en Windows, minutos). Por eso siempre estan aqui, apagados, y las escenas los toman prestados.
import * as THREE from 'three';

// una luz apagada no hace cuentas
THREE.ShaderChunk.lights_fragment_begin = THREE.ShaderChunk.lights_fragment_begin.replaceAll(
  'RE_Direct( directLight,',
  'if ( directLight.visible ) RE_Direct( directLight,',
);
const focos = [0, 1].map(() => new THREE.PointLight(0xffffff, 0, 10, 1.7));
/** Una muestra escondida de cada material que nace a media pelea (balas, rayos, chispas, piedras): queda listo desde la carga. */
const muestras = new THREE.Group();
{
  const punto = new THREE.BufferGeometry();
  punto.setAttribute('position', new THREE.Float32BufferAttribute([0, -900, 0], 3));
  const bola = new THREE.SphereGeometry(0.01, 3, 2);
  const suave = { transparent: true, depthWrite: false };
  muestras.add(
    new THREE.Mesh(bola, new THREE.MeshBasicMaterial()),
    new THREE.Mesh(bola, new THREE.MeshBasicMaterial(suave)),
    new THREE.Mesh(bola, new THREE.MeshBasicMaterial({ ...suave, side: THREE.DoubleSide })),
    new THREE.Mesh(bola, new THREE.MeshStandardMaterial({ roughness: 1 })),
    new THREE.Points(punto, new THREE.PointsMaterial({ size: 0.045, ...suave })),
  );
  const pintada = new THREE.InstancedMesh(bola, new THREE.MeshBasicMaterial(), 1);
  pintada.setColorAt(0, new THREE.Color());
  muestras.add(pintada); // los ojos de los robots colgados
  muestras.position.y = -900;
  muestras.children.forEach(m => {
    m.visible = false;
  });
}
export function ponFocos(escena) {
  escena.add(muestras);
  focos.forEach(f => {
    f.intensity = 0;
    f.libre = true;
    escena.add(f);
  });
}
export function prestaFoco(color, alcance, cae) {
  const f = focos.find(q => q.libre) || focos[1];
  f.libre = false;
  f.color.set(color);
  f.distance = alcance;
  f.decay = cae;
  f.intensity = 0;
  return f;
}
export function regresaFoco(f) {
  if (f) {
    f.intensity = 0;
    f.libre = true;
  }
}
