// Claude, el robot protagonista: carga, movimientos, manos, ojos y agua. Reutilizable por el visor y el juego.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const Q = THREE.Quaternion, qa = new Q(), qb = new Q(), v3 = new THREE.Vector3();
const suave = x => { x = Math.min(Math.max(x, 0), 1); return x * x * (3 - 2 * x); };
// Blender (x,y,z) -> three (x,z,-y)
const girar = (q, x, y, z) => { // euler XYZ de Blender, en grados
  const r = Math.PI / 180; q.setFromAxisAngle(v3.set(0, 1, 0), z * r); qb.setFromAxisAngle(v3.set(0, 0, -1), y * r); q.multiply(qb); qb.setFromAxisAngle(v3.set(1, 0, 0), x * r); return q.multiply(qb);
};
export const MANOS = { suelta: [.28, .3], puno: [1, 1], abierta: [.06, .05], arma: [.92, .45, .12] }; // [dedos, pulgar, indice]
export const OJOS = { // abre, inclinacion del parpado, corte inferior, brillo
  tranquilo: [1, 0, 0, 1], enojo: [.8, .9, 0, 1.45], sorpresa: [1.12, 0, 0, 1.6], feliz: [1, 0, .95, 1.15], triste: [.72, -.75, 0, .6], apagado: [0, 0, 0, 0] };

export async function cargarRobot({ glb, mov }) {
  const gltf = typeof glb === 'string' ? await new GLTFLoader().loadAsync(glb) : await new GLTFLoader().parseAsync(glb, '');
  const datos = typeof mov === 'string' ? await (await fetch(mov)).json() : mov;
  return new Robot(gltf, datos);
}

class Robot {
  constructor(gltf, datos) {
    this.raiz = new THREE.Group(); this.raiz.add(gltf.scene); this.huesos = {}; this.t = 0;
    this.u = { abre: { value: 1 }, incl: { value: 0 }, corte: { value: 0 }, brillo: { value: 1 }, agua: { value: 1 }, t: { value: 0 } };
    gltf.scene.traverse(o => {
      if (o.isBone) this.huesos[o.name] = o;
      if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false; this.#material(o); }
    });
    this.base = this.huesos.cadera.position.clone(); this.orden = Object.keys(this.huesos).filter(n => !n.startsWith('dedo'));
    this.clips = {};
    for (const [n, c] of Object.entries(datos)) {
      const g = {}; for (const [j, q] of Object.entries(c.giros)) { const a = g[j] = new Float32Array(q.length * 4); q.forEach(([w, x, y, z], i) => a.set([x, z, -y, w], i * 4)); }
      const r = new Float32Array(c.raiz.length * 3); c.raiz.forEach(([x, y, z], i) => r.set([x, z, -y], i * 3));
      this.clips[n] = { ...c, g, r, dur: c.cuadros / c.fps };
    }
    const vacia = () => ({ r: new THREE.Vector3(), q: Object.fromEntries(this.orden.map(n => [n, new Q()])) });
    this.pose = vacia(); this.previa = vacia(); this.tmp = vacia(); this.actual = 'quieto'; this.tc = 0; this.mezcla = 1; this.durMezcla = .2; this.alTerminar = null;
    this.mano = { I: [.28, .3, .28], D: [.28, .3, .28] }; this.metaMano = { I: MANOS.suelta, D: MANOS.suelta };
    this.ojos = [...OJOS.tranquilo]; this.metaOjos = OJOS.tranquilo; this.parpadeo = 3; this.nivel = 1;
    this.#muestra('quieto', 0, this.pose); this.#aplica();
  }

  #material(o) {
    const n = o.material.name, u = this.u;
    if (n === 'ojo') {
      o.geometry.computeBoundingBox(); const b = o.geometry.boundingBox; o.castShadow = false;
      const m = o.material = new THREE.MeshBasicMaterial({ color: 0xffffff }); const cy = (b.min.y + b.max.y) / 2, h = (b.max.y - b.min.y) / 2;
      m.onBeforeCompile = s => { Object.assign(s.uniforms, { uA: u.abre, uI: u.incl, uC: u.corte, uB: u.brillo });
        s.vertexShader = 'varying vec3 vO;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position;');
        s.fragmentShader = `varying vec3 vO;uniform float uA,uI,uC,uB;\n` + s.fragmentShader.replace('#include <color_fragment>', `
          float y=(vO.y-${cy.toFixed(5)})/${h.toFixed(5)}, x=(abs(vO.x)-.0415)/.0135;
          float techo=uA-(uI>0.?uI*(.45-x*.55):-uI*(.45+x*.55)); float piso=mix(-uA,.05-x*x*.55,uC);
          if(y>techo||y<piso) discard;
          diffuseColor.rgb=vec3(2.5,.95,.07)*uB*(.82+.18*smoothstep(1.,.2,length(vec2(x*.7,y))));`); };
    } else if (n === 'halo') { o.castShadow = false; o.material = new THREE.MeshStandardMaterial({ color: 0x050302, roughness: .25, emissive: 0xff5a00, emissiveIntensity: .05 }); this.halo = o.material;
    } else if (n === 'visor') { o.material = new THREE.MeshPhysicalMaterial({ color: 0x030303, roughness: .08, clearcoat: 1, clearcoatRoughness: .03, envMapIntensity: .9 });
    } else if (n === 'agua') {
      o.geometry.computeBoundingBox(); const b = o.geometry.boundingBox; o.castShadow = false;
      const m = o.material = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
      m.onBeforeCompile = s => { Object.assign(s.uniforms, { uN: u.agua, uT: u.t }); s.vertexShader = 'varying vec3 vO;varying vec3 vN2;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position;vN2=normalize(mat3(modelViewMatrix)*normal);');
        s.fragmentShader = 'varying vec3 vO;varying vec3 vN2;uniform float uN,uT;\n' + s.fragmentShader.replace('#include <color_fragment>', `
          float y=(vO.y-${b.min.y.toFixed(4)})/${(b.max.y - b.min.y).toFixed(4)}; float ola=uN+.012*sin(vO.x*70.+uT*2.6)+.008*sin(vO.z*90.-uT*3.4); if(y>ola) discard;
          float f=pow(1.-abs(vN2.z),1.6), c=.5+.5*sin(vO.x*120.+uT*1.7+sin(vO.y*60.-uT)*2.)*sin(vO.y*85.+uT*1.1);
          diffuseColor.rgb=mix(vec3(.01,.20,.30),vec3(.05,.75,1.),f*.7+c*.16)*(.75+.5*y)+vec3(.25,.9,1.)*smoothstep(.035,.0,ola-y)*.8;`); };
    } else if (n === 'tinta') { o.castShadow = false; o.material = new THREE.MeshStandardMaterial({ color: 0x14110f, roughness: .75, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -1000 });
      o.material.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed+=normal*.0022;'); }; // la malla ligera hunde un poco las letras
    } else if (n === 'burbuja') { o.castShadow = false; o.material = new THREE.MeshBasicMaterial({ color: new THREE.Color(.45, 1.3, 1.6) });
      o.material.onBeforeCompile = s => { s.uniforms.uT = u.t; s.vertexShader = 'uniform float uT;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.y+=sin(uT*1.3+floor(position.x*90.)*2.)*.006;'); };
    } else if (n === 'vidrio') { o.castShadow = false; o.renderOrder = 2; o.material = new THREE.MeshPhysicalMaterial({ color: 0xcfe9ee, transparent: true, opacity: .13, roughness: .04, clearcoat: 1, depthWrite: false });
    } else { const m = o.material; m.envMapIntensity = 1; for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap']) if (m[k]) m[k].anisotropy = 8; this.cuerpo = o; }
  }

  #muestra(n, t, p) {
    const c = this.clips[n], N = c.cuadros; let f = t * c.fps, i, k;
    if (c.ciclo) { f = ((f % N) + N) % N; i = Math.floor(f); k = (i + 1) % N; } else { f = Math.min(f, N - 1); i = Math.min(Math.floor(f), N - 2); k = i + 1; }
    const u = f - i; for (const j of this.orden) { const a = c.g[j]; if (a) p.q[j].slerpQuaternions(qa.fromArray(a, i * 4), qb.fromArray(a, k * 4), u); else p.q[j].identity(); }
    p.r.fromArray(c.r, i * 3).lerp(v3.fromArray(c.r, k * 3), u); return p;
  }
  #copia(a, b) { b.r.copy(a.r); for (const j of this.orden) b.q[j].copy(a.q[j]); }

  /** Cambia de movimiento con una transicion suave. */
  hacer(n, { fundido = .2, alTerminar = null } = {}) {
    if (n === this.actual && this.clips[n].ciclo) return; this.#copia(this.pose, this.previa); this.mezcla = 0; this.durMezcla = fundido; this.fase0 = this.clips[this.actual].ciclo && this.clips[n].ciclo && this.actual !== 'quieto' ? this.tc / this.clips[this.actual].dur % 1 : 0;
    this.actual = n; this.tc = this.clips[n].ciclo ? this.fase0 * this.clips[n].dur : 0; this.alTerminar = alTerminar;
  }
  manos(d, i = d) { this.metaMano.D = MANOS[d]; this.metaMano.I = MANOS[i]; }
  sentir(e) { this.metaOjos = OJOS[e]; }

  actualizar(dt, ritmo = 1) {
    this.t += dt; this.tc += dt * ritmo; const c = this.clips[this.actual]; this.#muestra(this.actual, this.tc, this.pose);
    if (this.mezcla < 1) { this.mezcla = Math.min(1, this.mezcla + dt / this.durMezcla); const k = suave(this.mezcla); for (const j of this.orden) this.pose.q[j].slerpQuaternions(this.previa.q[j], qa.copy(this.pose.q[j]), k); this.pose.r.lerpVectors(this.previa.r, v3.copy(this.pose.r), k); }
    if (!c.ciclo && !c.queda && this.tc >= c.dur && this.alTerminar) { const f = this.alTerminar; this.alTerminar = null; f(); }
    const s = 1 - Math.exp(-dt * 14); for (const L of 'ID') { const m = this.metaMano[L], a = this.mano[L]; a[0] += (m[0] - a[0]) * s; a[1] += (m[1] - a[1]) * s; a[2] += ((m[2] ?? m[0]) - a[2]) * s; }
    const e = 1 - Math.exp(-dt * 10); for (let i = 0; i < 4; i++) this.ojos[i] += (this.metaOjos[i] - this.ojos[i]) * e;
    this.parpadeo -= dt; if (this.parpadeo < -.16) this.parpadeo = 2.2 + Math.random() * 4; const p = this.parpadeo < 0 ? Math.abs(this.parpadeo + .08) / .08 : 1;
    const u = this.u; u.abre.value = this.ojos[0] * Math.max(p, .06); u.incl.value = this.ojos[1]; u.corte.value = this.ojos[2]; u.brillo.value = this.ojos[3]; u.t.value = this.t; u.agua.value += (this.nivel - u.agua.value) * e; if (this.halo) this.halo.emissiveIntensity = .05 * this.ojos[3];
    this.#aplica();
  }
  #aplica() {
    const h = this.huesos; for (const j of this.orden) h[j].quaternion.copy(this.pose.q[j]); h.cadera.position.copy(this.base).add(this.pose.r);
    for (const L of 'ID') { const s = L === 'I' ? 1 : -1, [f, p, ix] = this.mano[L]; [[34, 22], [22, 38], [10, 46]].forEach(([a, b], k) => girar(h[`dedo0${k}${L}`].quaternion, a * p, b * p * s, 0));
      for (let n = 1; n < 5; n++) [70, 85, 60].forEach((a, k) => girar(h[`dedo${n}${k}${L}`].quaternion, 0, a * (n === 1 ? ix : f) * s, 0)); }
  }
}
