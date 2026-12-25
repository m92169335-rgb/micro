// Iluminacion de KUWON: la luz rebotada viene de Blender (cubos ambientales en una red 3D); el sol es directo, con sombra nitida.
import * as THREE from 'three';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';

export const SOL = new THREE.Vector3(11, -11.9, 5.5).normalize(); // hacia donde viaja la luz
export const comun = {
  tSondas: { value: null }, sMin: { value: new THREE.Vector3() }, sTam: { value: new THREE.Vector3() }, sN: { value: new THREE.Vector3() }, sRef: { value: 1 },
  tSol: { value: null }, tSolD: { value: null }, mSol: { value: new THREE.Matrix4() }, mSolD: { value: new THREE.Matrix4() }, cSol: { value: new THREE.Color(1, .60, .28).multiplyScalar(20) }, dSol: { value: SOL }, reloj: { value: 0 },
  uPuerta: { value: 0 },
};
export const GLSL = /* glsl */`
precision highp sampler3D;
uniform sampler3D tSondas; uniform vec3 sMin,sTam,sN; uniform float sRef,uPuerta; uniform highp sampler2D tSol,tSolD; uniform mat4 mSol,mSolD; uniform vec3 cSol,dSol;
vec3 cara(float f, vec3 u){ return texture(tSondas, vec3((f*sN.x+u.x*(sN.x-1.)+.5)/(6.*sN.x), (u.y*(sN.y-1.)+.5)/sN.y, (u.z*(sN.z-1.)+.5)/sN.z)).rgb; }
vec3 celda(vec3 p){ return clamp((p-sMin)/sTam, 0., 1.); }
vec3 alba(vec3 p){ float d=max(0.,26.-p.z); return vec3(1.,.60,.36)*uPuerta*2.6/(1.+d*d*.05)*smoothstep(13.,2.,length(p.xy-vec2(0.,4.))); } // luz de afuera cuando se abre la puerta
vec3 sonda(vec3 p, vec3 n){ vec3 u=celda(p+n*.3), q=n*n; return cara(n.x>0.?0.:1.,u)*q.x+cara(n.y>0.?2.:3.,u)*q.y+cara(n.z>0.?4.:5.,u)*q.z + alba(p)*max(0.,.35+.65*n.z); }
vec3 sondaMedia(vec3 p){ vec3 u=celda(p); return (cara(0.,u)+cara(1.,u)+cara(2.,u)+cara(3.,u)+cara(4.,u)+cara(5.,u))/6.+alba(p)*.5; }
float solLibre(vec3 p){ vec3 s=(mSol*vec4(p,1.)).xyz; if(any(lessThan(s,vec3(0.)))||any(greaterThan(s,vec3(1.)))) return 0.; return step(s.z-.0006, texture(tSol,s.xy).r); }
// sombra suave y limpia: 9 lecturas con mezcla bilineal, sin ruido
float pcf(highp sampler2D t, vec2 uv, float z, float n, float paso){ float r=0.; for(int a=-1;a<=1;a++) for(int b=-1;b<=1;b++){ vec2 q=(uv*n-.5)+vec2(float(a),float(b))*paso, i=floor(q), f=q-i; ivec2 c=ivec2(i);
  vec4 d=step(vec4(z), vec4(texelFetch(t,c,0).r,texelFetch(t,c+ivec2(1,0),0).r,texelFetch(t,c+ivec2(0,1),0).r,texelFetch(t,c+ivec2(1,1),0).r)); r+=mix(mix(d.x,d.y,f.x),mix(d.z,d.w,f.x),f.y); } return r/9.; }
float sombraSol(vec3 p, vec3 n){ p+=n*.03-dSol*.02; vec3 s=(mSol*vec4(p,1.)).xyz, d=(mSolD*vec4(p,1.)).xyz; if(any(lessThan(s,vec3(.001)))||any(greaterThan(s,vec3(.999)))) return 0.;
  float r=pcf(tSol,s.xy,s.z-.0004,4096.,1.); if(r>0.&&all(lessThan(abs(d.xy-.5),vec2(.49)))) r*=pcf(tSolD,d.xy,d.z-.002,1024.,1.3); return r; }`;

const MAPAS = THREE.ShaderChunk.lights_fragment_maps.replace('irradiance += getIBLIrradiance( geometryNormal );', 'irradiance += PI*sonda(vMundo, nMundo)*uOcl;')
  .replace('radiance += iblRadiance;', 'float kEsp=clamp(dot(sondaMedia(vMundo+nMundo*.4),vec3(.333))/sRef,.04,2.4)*uOcl; iblRadiance*=kEsp; REFLEJO radiance += iblRadiance;');

/** Conecta cualquier material estandar a la luz de la nave. extra: {vert, frag, color, normal, reflejo, uniforms} */
export function iluminar(m, extra = {}) {
  const previo = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => { if (previo) previo.call(m, s, r); Object.assign(s.uniforms, extra.base || comun, extra.uniforms || {});
    s.vertexShader = 'varying vec3 vMundo;varying float vOcl;\n#ifdef CON_OC\nattribute vec4 oc;\n#endif\n' + (extra.vertAntes ? 'uniform float reloj;\n' : '') + (extra.vertSuelo ? extra.glsl.slice(extra.glsl.indexOf('uniform sampler3D'), extra.glsl.indexOf('vec4 cara(')).replace('uniform sampler3D tSondas;', '').replace('uniform highp sampler2D tCas[3];', '') : '') + (extra.vert || '') + '\n' + s.vertexShader.replace('#include <project_vertex>', `${extra.vertAntes || ''}\n#include <project_vertex>
      vec4 wq=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nwq=instanceMatrix*wq;\n#endif\nvMundo=(modelMatrix*wq).xyz; vOcl=1.;\n#ifdef CON_OC\nvOcl=oc.r;\n#endif\n${extra.vertFin || ''}`);
    s.fragmentShader = 'varying vec3 vMundo;varying float vOcl;\n' + s.fragmentShader.replace('#include <common>', '#include <common>\n' + (extra.glsl || GLSL) + (extra.frag || ''))
      .replace('#include <map_fragment>', '#include <map_fragment>\nfloat uOcl=vOcl; ' + (extra.color || ''))
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + (extra.normal || '') + '\nvec3 nMundo=inverseTransformDirection(normal,viewMatrix);')
      .replace('#include <lights_fragment_begin>', `#include <lights_fragment_begin>
      { float ss=sombraSol(vMundo, nMundo); if(ss>0.){ IncidentLight sl; sl.color=cSol*ss; sl.direction=normalize((viewMatrix*vec4(-dSol,0.)).xyz); sl.visible=true; RE_Direct(sl, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight); } ${extra.traves || ''} }`)
      .replace('#include <lights_fragment_maps>', MAPAS.replace('REFLEJO', extra.reflejo || ''));
    for (const [k, c] of [['rug', 'roughnessmap'], ['met', 'metalnessmap']]) if (extra[k]) s.fragmentShader = s.fragmentShader.replace(`#include <${c}_fragment>`, extra[k]); if (extra.glsl) s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', '#include <opaque_fragment>\ngl_FragColor.rgb=clamp(gl_FragColor.rgb,vec3(0.),vec3(48.)); if(!(gl_FragColor.r+gl_FragColor.g+gl_FragColor.b<=150.)) gl_FragColor.rgb=vec3(.02);'); if (extra.brillo) s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', extra.brillo); };
  m.customProgramCacheKey = () => 'kw' + (extra.clave || m.name) + m.type; return m;
}

export async function cargarLuz(r, base) {
  const [info, bin, hdr] = await Promise.all([fetch(base + 'luz.json').then(x => x.json()), fetch(base + 'luz.bin').then(x => x.arrayBuffer()), new HDRLoader().loadAsync(base + 'entorno.hdr')]);
  const [nx, ny, nz] = info.n, t = new THREE.Data3DTexture(new Uint16Array(bin), nx * 6, ny, nz); t.format = THREE.RGBAFormat; t.type = THREE.HalfFloatType; t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true;
  comun.tSondas.value = t; comun.sMin.value.fromArray(info.min); comun.sTam.value.fromArray(info.max).sub(comun.sMin.value); comun.sN.value.set(nx, ny, nz);
  { // luminancia media cerca de la camara panoramica: referencia para escalar reflejos
    const d = new Uint16Array(bin), p = [0, 2.2, 3], g = p.map((v, k) => Math.round((v - info.min[k]) / (info.max[k] - info.min[k]) * (info.n[k] - 1))); let s = 0; for (let f = 0; f < 6; f++) for (let c = 0; c < 3; c++) s += THREE.DataUtils.fromHalfFloat(d[((g[2] * ny + g[1]) * nx * 6 + f * nx + g[0]) * 4 + c]); comun.sRef.value = s / 18; }
  hdr.mapping = THREE.EquirectangularReflectionMapping; const pm = new THREE.PMREMGenerator(r), e = pm.fromEquirectangular(hdr).texture; hdr.dispose(); pm.dispose(); return e;
}

/** Mapa de sombra del sol: uno fijo para la nave y otro pequeno que sigue al robot. */
export class SombraSol {
  constructor(r) { this.r = r; this.mat = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide }); const mk = (n) => { const t = new THREE.WebGLRenderTarget(n, n, { depthTexture: new THREE.DepthTexture(n, n, THREE.UnsignedIntType) }); return t; };
    this.fija = mk(4096); this.movil = mk(1024); comun.tSol.value = this.fija.depthTexture; comun.tSolD.value = this.movil.depthTexture; this.cf = new THREE.OrthographicCamera(-27, 27, 27, -27, 1, 90); this.cm = new THREE.OrthographicCamera(-1.7, 1.7, 1.7, -1.7, 1, 40); this.b = new THREE.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1); }
  #dibuja(esc, cam, obj, t, m, d) { cam.position.copy(obj).addScaledVector(SOL, -d); cam.up.set(0, 0, 1); cam.lookAt(obj); cam.updateMatrixWorld(); m.multiplyMatrices(this.b, cam.projectionMatrix).multiply(cam.matrixWorldInverse); const o = esc.overrideMaterial, bg = esc.background; esc.overrideMaterial = this.mat; esc.background = null; this.r.setRenderTarget(t); this.r.clear(); this.r.render(esc, cam); this.r.setRenderTarget(null); esc.overrideMaterial = o; esc.background = bg; }
  hornear(esc, ocultar) { const v = ocultar.map(o => o.visible); ocultar.forEach(o => { o.visible = false; }); this.#dibuja(esc, this.cf, new THREE.Vector3(0, 6, 4), this.fija, comun.mSol.value, 45); ocultar.forEach((o, i) => { o.visible = v[i]; }); }
  seguir(esc, robot, solo) { const v = solo.map(o => o.visible); solo.forEach(o => { o.visible = false; }); this.#dibuja(esc, this.cm, robot.position.clone().add(new THREE.Vector3(0, .95, 0)), this.movil, comun.mSolD.value, 20); solo.forEach((o, i) => { o.visible = v[i]; }); }
}
