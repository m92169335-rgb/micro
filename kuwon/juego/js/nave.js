// La fabrica Jiun: su escena, el rayo de luz del techo y el polvo que flota.
import * as THREE from 'three';
import { cargarLuz, comun, SombraSol } from './luz.js';
import { Mundo } from './mundo.js';

/** Carga la nave una sola vez; main.js la guarda para volver sin esperar. */
export async function cargarNave(render, BASE, rob, avance) {
  const env = await cargarLuz(render, BASE);
  const nave = { esc: new THREE.Scene(), esconder: [] };
  const escena = nave.esc;
  escena.background = new THREE.Color(0.02, 0.012, 0.007);
  escena.environment = env;
  avance(0.2);
  const taller = (nave.mundo = new Mundo(escena));
  await taller.cargar(BASE, rob.cuerpo.material, v => avance(0.2 + v * 0.6));
  const foco = new THREE.SpotLight(
    new THREE.Color(1, 0.9, 0.76),
    430,
    30,
    THREE.MathUtils.degToRad(7),
    0.5,
    2,
  );
  foco.position.set(0.8, 14.6, -1.6);
  foco.target.position.set(0, 1.4, -5);
  foco.castShadow = true;
  foco.shadow.radius = 0;
  foco.shadow.mapSize.set(2048, 2048);
  foco.shadow.camera.near = 8;
  foco.shadow.camera.far = 18;
  foco.shadow.bias = -0.0006;
  foco.shadow.normalBias = 0.02;
  foco.shadow.autoUpdate = false;
  nave.foco = foco;
  nave.cuenta = 0;
  escena.add(foco, foco.target);
  {
    const cuantos = 1400;
    const posiciones = new Float32Array(cuantos * 3);
    for (let i = 0; i < cuantos; i++) {
      posiciones.set([(Math.random() - 0.5) * 25, Math.random() * 11, -16 + Math.random() * 41], i * 3);
    }
    const geometria = new THREE.BufferGeometry();
    geometria.setAttribute('position', new THREE.BufferAttribute(posiciones, 3));
    const material = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { reloj: comun.reloj },
      vertexShader:
        'uniform float reloj;varying float a;void main(){vec3 p=position;p.x+=sin(reloj*.11+position.z*3.)*.7;p.y+=sin(reloj*.09+position.x*5.)*.5;p.z+=cos(reloj*.07+position.y*4.)*.7;vec4 v=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;gl_PointSize=clamp(9./-v.z,1.,5.);a=smoothstep(.4,1.4,-v.z)*(.35+.65*fract(position.x*7.));}',
      fragmentShader:
        'varying float a;void main(){gl_FragColor=vec4(vec3(1.,.74,.46)*.55,a*.34*smoothstep(.5,.1,length(gl_PointCoord-.5)));}',
    });
    const malla = new THREE.Points(geometria, material);
    malla.frustumCulled = false;
    escena.add(malla);
    nave.esconder.push(malla);
  }
  // lo de afuera de la puerta se carga aqui: salir no debe detener el juego
  await taller.mirador(BASE);
  nave.esconder.push(...taller.lejos, ...taller.piso);
  nave.sombra = new SombraSol(render);
  nave.nuevo = true;
  return nave;
}
