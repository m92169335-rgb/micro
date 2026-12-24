// Claude, el robot protagonista: carga, movimientos, manos, ojos y agua. Reutilizable por el visor y el juego.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const Q = THREE.Quaternion, qa = new Q(), qb = new Q(), v3 = new THREE.Vector3();
const suave = x => { x = Math.min(Math.max(x, 0), 1); return x * x * (3 - 2 * x); };
// Blender (x,y,z) -> three (x,z,-y)
const girar = (q, x, y, z) => { // euler XYZ de Blender, en grados
  const r = Math.PI / 180; q.setFromAxisAngle(v3.set(0, 1, 0), z * r); qb.setFromAxisAngle(v3.set(0, 0, -1), y * r); q.multiply(qb); qb.setFromAxisAngle(v3.set(1, 0, 0), x * r); return q.multiply(qb);
};
const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), E_ = new THREE.Vector3(), F = new THREE.Vector3(), N = new THREE.Vector3(), qf = new Q(), qp = new Q(), ALTO = ['espina', 'pecho', 'hombroI', 'hombroD', 'codoI', 'codoD', 'munecaI', 'munecaD'];
const aplicaM = (h, q) => { h.parent.getWorldQuaternion(qp); const p = qp.clone().invert(); h.quaternion.premultiply(qp).premultiply(q).premultiply(p); }, girarM = (h, eje, a) => { if (Math.abs(a) > 1e-4) aplicaM(h, new Q().setFromAxisAngle(eje, a)); };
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
    this.dano = 0; this.calor = 0; this.pc = 0; this.un = { dano: { value: 0 }, calor: { value: 0 } }; this.u = { abre: { value: 1 }, incl: { value: 0 }, corte: { value: 0 }, brillo: { value: 1 }, agua: { value: 1 }, t: { value: 0 } };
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
      const m = o.material = new THREE.MeshBasicMaterial({ color: 0xffffff, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -900 }); const cy = (b.min.y + b.max.y) / 2, h = (b.max.y - b.min.y) / 2;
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
    } else if (n === 'vidrio') { o.castShadow = false; o.renderOrder = 2; o.material = new THREE.MeshPhysicalMaterial({ color: 0xcfe9ee, transparent: true, opacity: .13, roughness: .04, clearcoat: 1, depthWrite: false }); this.vidrio = o.material;
    } else { const m = o.material; m.envMapIntensity = 1; for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap']) if (m[k]) m[k].anisotropy = 8; this.cuerpo = o; this.#grietas(m); }
  }

  /** La ceramica se agrieta con los golpes y se pone al rojo con el calor. */
  #grietas(m) {
    m.onBeforeCompile = s => { s.uniforms.uDano = this.un.dano; s.uniforms.uCalor = this.un.calor; s.vertexShader = 'varying vec3 vCue;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvCue=position;');
      s.fragmentShader = `varying vec3 vCue; uniform float uDano,uCalor; vec3 hq(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.xxy+p.yxx)*p.zyx); }
        float grieta(vec3 p){ vec3 i=floor(p),f=fract(p); float a=9.,b=9.; for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){ vec3 g=vec3(x,y,z); float d=length(g+hq(i+g)-f); if(d<a){ b=a; a=d; } else if(d<b) b=d; } return b-a; }\n` + s.fragmentShader.replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        if(uDano>.02){ vec3 pc=vCue*9.+sin(vCue.yzx*31.)*.12; float zo=smoothstep(1.05-uDano*1.1,1.25-uDano*1.1,hq(floor(vCue*4.5)).x+.25*sin(vCue.y*9.)), g=1.-smoothstep(.0,.035+.05*uDano,grieta(pc)); diffuseColor.rgb*=1.-g*zo*.92; roughnessFactor=mix(roughnessFactor,.95,g*zo); }`).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vec3(1.,.13,.02)*pow(uCalor,3.)*.35*smoothstep(.6,1.4,vCue.y);'); };
  }
  /** Postura encima de los brazos y el torso: cargar, empujar, apuntar mientras camina. null la quita. */
  capa(n) { if (n) this.capaN = n; this.capaM = n ? 1 : 0; }
  /** Pies al ras del piso en laderas y escalones. fn(x, z) = altura. */
  apoya(fn, y0, dt) {
    const h = this.huesos, k = 1 - Math.exp(-dt * 11); this.pie ||= { I: 0, D: 0, c: 0 }; const P = this.pie; if (!fn && Math.abs(P.I) + Math.abs(P.D) + Math.abs(P.c) < .004) { P.I = P.D = P.c = 0; return; } this.raiz.updateMatrixWorld(true); const m = { I: 0, D: 0 };
    if (fn) for (const L of 'ID') { h['tobillo' + L].getWorldPosition(A); m[L] = Math.min(.34, Math.max(-.34, fn(A.x, A.z) - y0)); } for (const L of 'ID') P[L] += (m[L] - P[L]) * k; P.c += (Math.min(0, P.I, P.D) - P.c) * k; if (Math.abs(P.I) + Math.abs(P.D) + Math.abs(P.c) < .012) return; h.cadera.position.y += P.c; h.cadera.updateMatrixWorld(true);
    for (const L of 'ID') { const dy = P[L] - P.c; if (Math.abs(dy) < .006) continue; const mu = h['pierna' + L], ro = h['rodilla' + L], to = h['tobillo' + L]; mu.getWorldPosition(A); ro.getWorldPosition(B); to.getWorldPosition(C); to.getWorldQuaternion(qf); const l1 = A.distanceTo(B), l2 = B.distanceTo(C), D = E_.copy(C); D.y += dy; const d0 = A.distanceTo(C), d1 = Math.min(A.distanceTo(D), (l1 + l2) * .998), an = (a, b, c) => Math.acos(Math.min(1, Math.max(-1, (a * a + b * b - c * c) / (2 * a * b))));
      N.copy(B).sub(A).cross(F.copy(C).sub(A)); if (N.lengthSq() < 1e-7) N.set(1, 0, 0).applyQuaternion(this.raiz.quaternion); N.normalize(); girarM(ro, N, -(an(l1, l2, d1) - an(l1, l2, d0))); girarM(mu, N, -(an(l1, d1, l2) - an(l1, d0, l2))); mu.updateMatrixWorld(true); to.getWorldPosition(C); qa.setFromUnitVectors(C.sub(A).normalize(), F.copy(D).sub(A).normalize()); aplicaM(mu, qa); mu.updateMatrixWorld(true); to.parent.getWorldQuaternion(qa); to.quaternion.copy(qa.invert().multiply(qf)); }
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
    this.t += dt; this.tc += dt * ritmo; if (this.fijo != null) this.tc = this.fijo; const c = this.clips[this.actual]; this.#muestra(this.actual, this.tc, this.pose);
    if (this.mezcla < 1) { this.mezcla = Math.min(1, this.mezcla + dt / this.durMezcla); const k = suave(this.mezcla); for (const j of this.orden) this.pose.q[j].slerpQuaternions(this.previa.q[j], qa.copy(this.pose.q[j]), k); this.pose.r.lerpVectors(this.previa.r, v3.copy(this.pose.r), k); }
    if (!c.ciclo && !c.queda && this.tc >= c.dur && this.alTerminar) { const f = this.alTerminar; this.alTerminar = null; f(); }
    this.pc += ((this.capaM || 0) - this.pc) * (1 - Math.exp(-dt * 11)); if (this.pc > .01 && this.capaN) { this.#muestra(this.capaN, 0, this.tmp); for (const j of ALTO) this.pose.q[j].slerp(this.tmp.q[j], this.pc); }
    { const v = this.vista || [0, 0], e = 1 - Math.exp(-dt * 6); this.vx = (this.vx || 0) + (v[0] - (this.vx || 0)) * e; this.vz = (this.vz || 0) + (v[1] - (this.vz || 0)) * e; if (Math.abs(this.vx) + Math.abs(this.vz) > .01) { this.pose.q.cuello.premultiply(qa.setFromAxisAngle(v3.set(0, 1, 0), this.vx * .35)); this.pose.q.cabeza.premultiply(qa.setFromAxisAngle(v3.set(0, 1, 0), this.vx * .45)).multiply(qa.setFromAxisAngle(v3.set(1, 0, 0), -this.vz * .5)); } this.raiz.rotation.z = 0; if (this.inclina) this.pose.q.cadera.premultiply(qa.setFromAxisAngle(v3.set(0, 0, 1), -this.inclina)); }
    this.un.dano.value += (this.dano - this.un.dano.value) * (1 - Math.exp(-dt * 5)); this.un.calor.value = this.calor;
    const s = 1 - Math.exp(-dt * 14); for (const L of 'ID') { const m = this.metaMano[L], a = this.mano[L]; a[0] += (m[0] - a[0]) * s; a[1] += (m[1] - a[1]) * s; a[2] += ((m[2] ?? m[0]) - a[2]) * s; }
    const e = 1 - Math.exp(-dt * 10); for (let i = 0; i < 4; i++) this.ojos[i] += (this.metaOjos[i] - this.ojos[i]) * e;
    this.parpadeo -= dt; if (this.parpadeo < -.16) this.parpadeo = 2.2 + Math.random() * 4; const p = this.parpadeo < 0 ? Math.abs(this.parpadeo + .08) / .08 : 1;
    const u = this.u; u.abre.value = this.ojos[0] * Math.max(p, .06); u.incl.value = this.ojos[1]; u.corte.value = this.ojos[2]; u.brillo.value = this.ojos[3]; u.t.value = this.t; if (this.vidrio) { this.al_ = (this.al_ || 0) + ((this.alarma || 0) - (this.al_ || 0)) * e; const a = this.al_; this.vidrio.emissive.setRGB(1, .015, .0); this.vidrio.emissiveIntensity = a * (1.0 + .5 * Math.sin(this.t * 6)); this.vidrio.color.setRGB(.8 - .72 * a, .92 - .91 * a, .94 - .94 * a); this.vidrio.opacity = .13 + a * .6; } u.agua.value += (this.nivel - u.agua.value) * e; if (this.halo) this.halo.emissiveIntensity = .05 * this.ojos[3];
    this.#aplica();
  }
  #aplica() {
    const h = this.huesos; for (const j of this.orden) h[j].quaternion.copy(this.pose.q[j]); h.cadera.position.copy(this.base).add(this.pose.r);
    for (const L of 'ID') { const s = L === 'I' ? 1 : -1, [f, p, ix] = this.mano[L]; [[34, 22], [22, 38], [10, 46]].forEach(([a, b], k) => girar(h[`dedo0${k}${L}`].quaternion, a * p, b * p * s, 0));
      for (let n = 1; n < 5; n++) [70, 85, 60].forEach((a, k) => girar(h[`dedo${n}${k}${L}`].quaternion, 0, a * (n === 1 ? ix : f) * s, 0)); }
  }
}
