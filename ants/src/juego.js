import * as T from 'three';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { Surface, Ant, damp, clamp, tangent, norm, rot } from './fisica.js';
const $ = s => document.querySelector(s), V = (x, y, z) => new T.Vector3(x, y, z);
const TOUCH = matchMedia('(pointer:coarse)').matches, TEST = location.hash === '#prueba';
const bytes = id => { const s = atob($('#' + id).textContent), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return a; };
const gunzip = async b => new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();

const NOISE = `
float h31(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float vn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}`;
const wind = { value: 0 };
// Material comun: color, rugosidad y sombra vienen de Blender. tri = textura real proyectada.
function mat(o = {}) {
  const { map, nor, scale = .2, bump = 0, bs = 30, sway, wrap, ...p } = o, m = new T.MeshStandardMaterial({ roughness: 1, metalness: 0, ...p });
  m.onBeforeCompile = s => {
    s.uniforms.uW = wind; if (map) { s.uniforms.uD = { value: map }; s.uniforms.uN = { value: nor }; }
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
attribute vec4 aCol;attribute vec4 aOcc;varying vec4 vC;varying float vO;varying vec3 vP,vG;uniform float uW;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
vC=vec4(aCol.rgb*aCol.rgb,aCol.a);vO=aOcc.r;vP=position;vG=normal;
#ifdef USE_INSTANCING
${sway ? `vec4 ip=instanceMatrix*vec4(0.,0.,0.,1.);float sw=position.y*position.y*${sway};transformed.x+=sin(uW*1.1+ip.x*.35+ip.z*.2)*sw;transformed.z+=sin(uW*.8+ip.z*.4)*sw*.7;` : ''}
vC.rgb*=.75+.5*fract(sin(dot(instanceMatrix[3].xz,vec2(12.98,78.23)))*4375.5);
#endif`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec4 vC;varying float vO;varying vec3 vP,vG;uniform sampler2D uD,uN;float lum;${NOISE}`)
      .replace('#include <color_fragment>', map ? `
vec3 gw=normalize(vG),tw=pow(abs(gw),vec3(5.));tw/=tw.x+tw.y+tw.z;vec3 tp=vP*${scale.toFixed(3)};
vec3 ta=texture2D(uD,tp.zy).rgb*tw.x+texture2D(uD,tp.xz).rgb*tw.y+texture2D(uD,tp.xy).rgb*tw.z;
vec3 tb=texture2D(uD,tp.zy*.23+.3).rgb*tw.x+texture2D(uD,tp.xz*.23+.3).rgb*tw.y+texture2D(uD,tp.xy*.23+.3).rgb*tw.z;
lum=dot(ta,vec3(.33));float nn=vn(vP*9.)*.6+vn(vP*23.)*.4;
ta=mix(vec3(lum)*vec3(1.08,1.,.9),ta,.6);ta=mix(ta,ta*(tb/max(dot(tb,vec3(.33)),.02)*.35+.65)*(.55+dot(tb,vec3(.33))*2.),.55);
float ms=smoothstep(.25,.7,vC.a+(nn-.5)*.7);
diffuseColor.rgb=mix(ta*vC.rgb*1.75,vec3(.120,.165,.036)*(.12+nn*nn*2.3)*(.7+lum),ms);`
        : `diffuseColor.rgb*=vC.rgb;${bump ? `float b0=vn(vP*${bs.toFixed(1)});diffuseColor.rgb*=.78+.44*b0;` : ''}`)
      .replace('#include <roughnessmap_fragment>', map ? 'float roughnessFactor=mix(clamp(1.02-lum*.55,.45,1.),.95,ms);' : 'float roughnessFactor=clamp(vC.a,.05,1.);')
      .replace('#include <normal_fragment_maps>', map ? `
vec2 nx=texture2D(uN,tp.zy).xy*2.-1.,ny=texture2D(uN,tp.xz).xy*2.-1.,nq=texture2D(uN,tp.xy).xy*2.-1.;
vec3 nw=normalize(gw+(vec3(0.,nx.y,nx.x)*tw.x+vec3(ny.x,0.,ny.y)*tw.y+vec3(nq.xy,0.)*tw.z)*1.25*(1.-ms*.6));
if(ms>.01){float e=.05;vec3 q=vP*14.;vec3 g=vec3(vn(q+vec3(e,0,0)),vn(q+vec3(0,e,0)),vn(q+vec3(0,0,e)))-vn(q);nw=normalize(nw-g/e*.75*ms);}
normal=normalize((viewMatrix*vec4(nw,0.)).xyz);` : bump ? `
{float e=.08;vec3 q=vP*${bs.toFixed(1)};vec3 g=vec3(vn(q+vec3(e,0,0)),vn(q+vec3(0,e,0)),vn(q+vec3(0,0,e)))-b0;normal=normalize(normal-normalize(normalMatrix_*g+1e-6)*length(g)/e*${bump.toFixed(3)});}` : '')
      .replace('#include <aomap_fragment>', `reflectedLight.indirectDiffuse*=vO;reflectedLight.indirectSpecular*=vO*vO;reflectedLight.directDiffuse*=.55+.45*vO;
${wrap ? `
#if NUM_DIR_LIGHTS>0
{float bl=pow(max(dot(-normalize(vViewPosition),-directionalLights[0].direction)*-1.,0.),3.);float bk=max(dot(-normal,directionalLights[0].direction),0.);reflectedLight.directDiffuse+=diffuseColor.rgb*directionalLights[0].color*(bk*.22+bl*.05)*${wrap.toFixed(2)}*vO;}
#endif` : ''}`);
    if (bump) { s.vertexShader = s.vertexShader.replace('varying vec3 vP,vG;', 'varying vec3 vP,vG;varying mat3 vNM;').replace('vP=position;', 'vP=position;vNM=normalMatrix;'); s.fragmentShader = s.fragmentShader.replace('varying vec3 vP,vG;', 'varying vec3 vP,vG;varying mat3 vNM;').replace('normalMatrix_', 'vNM'); }
  };
  m.customProgramCacheKey = () => JSON.stringify([!!map, scale, bump, bs, sway, wrap]);
  return m;
}

async function main() {
  const R = new T.WebGLRenderer({ antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: TEST });
  R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.0; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap;
  document.body.prepend(R.domElement);
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(56, 1, .05, 160);
  const load = $('#carga i'), prog = async p => { load.style.width = p + '%'; await new Promise(r => setTimeout(r, 16)); };
  await prog(12);
  const buf = await gunzip(bytes('d-modelos')), hl = new DataView(buf).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, hl))), G = {};
  for (const h of head) {
    let o = 4 + hl + h.o; const g = new T.BufferGeometry(), at = (n, A, c, nz) => { const a = new A(buf, o, h.v * c); o += a.byteLength; g.setAttribute(n, new T.BufferAttribute(a, c, nz)); };
    at('position', Float32Array, 3); at('normal', Int8Array, 4, true); at('aCol', Uint8Array, 4, true); at('aOcc', Uint8Array, 4, true);
    g.setIndex(new T.BufferAttribute(new Uint32Array(buf, o, h.i), 1)); G[h.n] = g;
  }
  await prog(40);
  const tex = async (id, srgb) => { const b = await createImageBitmap(new Blob([bytes('d-' + id)], { type: 'image/jpeg' }), { imageOrientation: 'flipY' }); const t = new T.Texture(b); t.flipY = false; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = T.SRGBColorSpace; t.needsUpdate = true; return t; };
  const [sd, sn, bd, bn, rd, rn] = await Promise.all([['suelo_d', 1], ['suelo_n'], ['corteza_d', 1], ['corteza_n'], ['piedra_d', 1], ['piedra_n']].map(a => tex(...a)));
  const hd = new HDRLoader().parse(bytes('d-cielo').buffer), env = new T.DataTexture(hd.data, hd.width, hd.height, T.RGBAFormat, hd.type);
  for (let i = 0, C = T.DataUtils.toHalfFloat(5), D = hd.data; i < D.length; i++) if (i % 4 < 3 && D[i] > C) D[i] = C; env.mapping = T.EquirectangularReflectionMapping; env.minFilter = env.magFilter = T.LinearFilter; env.flipY = true; env.needsUpdate = true;
  scene.environment = env; scene.background = env; scene.backgroundBlurriness = .22; scene.environmentIntensity = .7; scene.backgroundIntensity = .36;
  scene.fog = new T.FogExp2(0x6f7458, .0125);
  await prog(60);
  // Mundo
  const M = { soil: mat({ map: sd, nor: sn, scale: .16 }), bark: mat({ map: bd, nor: bn, scale: .13 }), rock: mat({ map: rd, nor: rn, scale: .11 }), leaf: mat({ bump: .10, bs: 5, wrap: 1.2 }), fungus: mat({ bump: .06, bs: 7, wrap: .5 }) };
  const solid = []; for (const n in M) { const m = new T.Mesh(G[n], M[n]); m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; scene.add(m); solid.push({ pos: G[n].attributes.position.array, idx: G[n].index.array }); }
  const W = new Surface(solid); await prog(82);
  const sunDir = V(-.52, .66, .54).normalize(), sun = new T.DirectionalLight(0xffdfb0, 4.3); sun.castShadow = true;
  sun.shadow.mapSize.set(TOUCH ? 1024 : 2048, TOUCH ? 1024 : 2048); const sc = sun.shadow.camera; sc.left = sc.bottom = -17; sc.right = sc.top = 17; sc.near = 1; sc.far = 90; sun.shadow.bias = -.0004; sun.shadow.normalBias = .03; scene.add(sun, sun.target);
  // Hierba, musgo, granos y gotas de rocio
  let sd0 = 7; const rnd = () => (sd0 = (sd0 * 16807) % 2147483647) / 2147483647, gy = (x, z, top = 12) => W.march(V(x, top, z), V(0, -1, 0), top + 6, .5);
  const D = new T.Object3D(), scat = (geo, m, list, sh) => { const I = new T.InstancedMesh(geo, m, list.length); list.forEach((q, i) => I.setMatrixAt(i, q)); I.castShadow = !!sh; I.receiveShadow = true; I.frustumCulled = false; scene.add(I); return I; };
  const put = (p, n, s, yaw, sy = s) => { D.position.copy(p); D.quaternion.setFromUnitVectors(V(0, 1, 0), n).multiply(new T.Quaternion().setFromAxisAngle(V(0, 1, 0), yaw)); D.scale.set(s, sy, s); D.updateMatrix(); return D.matrix.clone(); };
  const K = TOUCH ? .55 : 1, blades = [[], [], []], dew = [];
  for (let c = 0; c < 70 * K; c++) {
    const a = rnd() * 6.283, r = 9.5 + 27 * Math.sqrt(rnd()), cx = Math.cos(a) * r, cz = Math.sin(a) * r; if (cz < -28 && Math.abs(cx) < 20) continue;
    for (let i = 0; i < 9; i++) {
      const x = cx + (rnd() - .5) * 3.2, z = cz + (rnd() - .5) * 3.2, h = W.march(V(x, 2.2, z), V(0, -1, 0), 6, .3); if (!h || h.n.y < .7) continue;
      const s = 4.5 + rnd() * 8.5, k = i % 3, m = put(h.p.addScaledVector(V(0, 1, 0), -.15), V((rnd() - .5) * .25, 1, (rnd() - .5) * .25).normalize(), s * 1.0, rnd() * 6.283); blades[k].push(m);
      if (rnd() < .35) { const t = .35 + rnd() * .4, b = [.35, .75, 1.05][k]; dew.push(new T.Matrix4().compose(V(0, t * (1 - .28 * b * t * t) + .006, b * t * t * .9 * t).applyMatrix4(m), new T.Quaternion(), V(1, 1, 1).multiplyScalar(.05 + rnd() * .09))); }
    }
  }
  const gm = mat({ side: T.DoubleSide, sway: '.035', wrap: 2.6 }); blades.forEach((b, i) => scat(G['grass' + i], gm, b, true));
  const pts = (n, f) => { const p = G[n].attributes.position, q = G[n].attributes.normal, L = []; for (let i = 0; i < p.count; i++) if (rnd() < K) L.push(f(V().fromBufferAttribute(p, i), V().fromBufferAttribute(q, i).normalize())); return L; };
  const moss = pts('p_moss', (p, n) => put(p, n, .5 + rnd() * .75, rnd() * 6, .4 + rnd() * .55)), grain = pts('p_grain', (p, n) => put(p, n, .025 + rnd() ** 5 * .16, rnd() * 6)).concat(pts('p_mound', (p, n) => put(p, n, .04 + rnd() ** 3 * .17, rnd() * 6)));
  scat(G.moss, mat({ side: T.DoubleSide, wrap: 1.5 }), moss); scat(G.grain, mat({ bump: .25, bs: 4 }), grain, true);
  scat(G.drop, new T.MeshStandardMaterial({ color: 0xdfeee6, roughness: .03, metalness: .1, transparent: true, opacity: .34, envMapIntensity: 1.6 }), dew);
  const dc = document.createElement('canvas'); dc.width = dc.height = 32; { const c = dc.getContext('2d'), g = c.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, '#fff'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 32, 32); } const dot = new T.CanvasTexture(dc);
  const dustG = new T.BufferGeometry(), dp = new Float32Array(900); for (let i = 0; i < 900; i++) dp[i] = (rnd() - .5) * (i % 3 === 1 ? 14 : 30); dustG.setAttribute('position', new T.BufferAttribute(dp, 3));
  const dust = new T.Points(dustG, new T.PointsMaterial({ color: 0xffe2ae, size: .05, map: dot, transparent: true, opacity: .55, depthWrite: false, blending: T.AdditiveBlending })); dust.frustumCulled = false; scene.add(dust);

  // Hormiga armada con las piezas de Blender
  const chit = mat({ bump: .10, bs: 60, envMapIntensity: 1.35, wrap: .35 }), hairM = mat({ wrap: 1.4 }), rig = {}, piece = (g, k = g) => { const o = new T.Group(); for (const s of ['', '_hair']) if (G[g + s]) { const m = new T.Mesh(G[g + s], s ? hairM : chit); m.castShadow = !s; m.receiveShadow = !s; m.frustumCulled = false; o.add(m); } o.matrixAutoUpdate = false; scene.add(o); return rig[k] = o; };
  ['thorax', 'head', 'gaster', 'mandL', 'mandR'].forEach(n => piece(n)); for (const s of [0, 1]) { piece('scape', 'sc' + s); piece('funiculus', 'fu' + s); } for (let i = 0; i < 6; i++) for (const n of ['coxa', 'femur', 'knee', 'tibia', 'tarsus']) piece(n, n + i);
  const ant = new Ant(W, V(0, 1.2, 3.0), V(0, 0, 1)), bx = V(), bz = V(), m4 = new T.Matrix4(), E = new T.Euler();
  { const h = gy(0, 4.6, 8); ant.start.copy(h.p).y += .6; ant.reset(); }
  const bone = (o, a, b, up) => { const d = b.clone().sub(a), l = d.length(); bz.copy(d).divideScalar(l || 1); bx.crossVectors(up, bz).normalize(); o.matrix.makeBasis(bx, V().crossVectors(bz, bx), d).setPosition(a); o.matrixWorldNeedsUpdate = true; };
  const loc = (o, rx, ry, x, y, z, par) => { o.matrix.makeRotationFromEuler(E.set(rx, ry, 0, 'YXZ')).setPosition(x, y, z).premultiply(par); o.matrixWorldNeedsUpdate = true; };
  function pose() {
    const t = ant.time, sp = ant.vel.length(), up = ant.up, S = Math.sin, bp = ant.body.addScaledVector(up, S(t * 1.7) * .008 + S(t * (6 + sp * 5)) * .006 * Math.min(sp, 3));
    m4.makeBasis(ant.right, up, ant.fwd).setPosition(bp); loc(rig.thorax, ant.ground ? -sp * .006 : clamp(-ant.vel.y * .02, -.2, .25), 0, 0, 0, 0, m4); const B = rig.thorax.matrix;
    loc(rig.gaster, .12 + S(t * 1.7) * .025 + ant.sq * .9, ant.turn * .45, 0, -.01, -.55, B); loc(rig.head, .24 + S(t * .9) * .04 - ant.bite * .2, ant.turn * .8 + S(t * .53) * .08, 0, .04, .53, B);
    const hm = rig.head.matrix, op = .08 + .05 * S(t * 2.1) + S(ant.bite * Math.PI) * .6 + ant.bite * .1; loc(rig.mandL, 0, op, .095, -.055, .45, hm); loc(rig.mandR, 0, -op, -.095, -.055, .45, hm);
    for (const i of [0, 1]) {
      const s = i ? -1 : 1, w = S(t * 3.1 + s) * .14 + S(t * 5.3 + s * 2) * .06, a = V(s * .085, .115, .43), b = V(s * (.72 + w * .4), .60 + w * .5, .5).normalize().multiplyScalar(.45).add(a), c = V(s * (.2 + w), -.40 + w * 1.2, .95).normalize().multiplyScalar(.62).add(b);
      a.applyMatrix4(hm); b.applyMatrix4(hm); c.applyMatrix4(hm); bone(rig['sc' + i], a, b, up); bone(rig['fu' + i], b, c, up);
    }
    ant.legs.forEach((l, i) => { bone(rig['coxa' + i], ant.world(l.hip), l.coxa, up); bone(rig['femur' + i], l.coxa, l.knee, up); rig['knee' + i].matrix.makeTranslation(l.knee); rig['knee' + i].matrixWorldNeedsUpdate = true; bone(rig['tibia' + i], l.knee, l.ankle, up); bone(rig['tarsus' + i], l.ankle, l.toe, up); });
  }
  // Cinco gotas de miel escondidas en lugares altos
  const goals = [[V(-15.6, 14, -3), V(0, -1, 0)], [V(14, 14, 7), V(0, -1, 0)], [V(-3, 12, 12.5), V(0, -1, 0)], [V(3, 13, -12), V(0, 0, -1)], [V(22, 16, -14), V(0, -1, 0)]].map(([p, d]) => {
    const h = W.march(p, d, 40, .35), o = new T.Mesh(G.drop, new T.MeshStandardMaterial({ color: 0xffa51e, emissive: 0xff7a00, emissiveIntensity: .75, roughness: .08, envMapIntensity: 2 })); o.position.copy(h.p).addScaledVector(h.n, .42); o.scale.setScalar(.36); o.castShadow = true; scene.add(o); return o;
  }); let got = 0;
  // Camara
  const C = { pitch: .34, dist: 4.6, d: 4.6, focus: ant.pos.clone(), up: V(0, 1, 0), f: ant.view.clone() };
  function camera(dt) {
    C.focus.lerp(ant.pos.clone().addScaledVector(ant.up, .25), damp(16, dt)); C.up = norm(C.up.lerp(ant.up, damp(ant.ground ? 4.5 : 2.5, dt)), ant.up); C.f = norm(tangent(C.f.lerp(ant.view, damp(18, dt)), C.up), ant.view);
    const p = Math.min(1.35, C.pitch + clamp(1 - C.up.y, 0, 1) * .28), back = C.f.clone().multiplyScalar(-Math.cos(p)).addScaledVector(C.up, Math.sin(p)); let free = C.dist;
    for (let s = .6; s <= C.dist; s += .2) if (W.query(C.focus.clone().addScaledVector(back, s), .28)) { free = Math.max(1.3, s - .2); break; }
    C.d += (free - C.d) * damp(free < C.d ? 18 : 3, dt); cam.position.copy(C.focus).addScaledVector(back, C.d); cam.up.copy(C.up); cam.lookAt(C.focus.clone().addScaledVector(C.f, .5));
  }
  const snap = () => { C.focus.copy(ant.pos); C.up.copy(ant.up); C.f.copy(ant.view); C.d = C.dist; };
  // Acabado de imagen
  const rt = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: TOUCH ? 2 : 4 }), comp = new EffectComposer(R, rt); comp.addPass(new RenderPass(scene, cam)); const bloom = new UnrealBloomPass(new T.Vector2(4, 4), .16, .55, 1.6); comp.addPass(bloom); comp.addPass(new OutputPass());
  comp.addPass(new ShaderPass({ uniforms: { tDiffuse: { value: null } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'uniform sampler2D tDiffuse;varying vec2 u;void main(){vec2 q=u-.5;float r=dot(q,q);vec3 c;c.r=texture2D(tDiffuse,u+q*r*.006).r;c.g=texture2D(tDiffuse,u).g;c.b=texture2D(tDiffuse,u-q*r*.006).b;c=mix(vec3(dot(c,vec3(.3,.6,.1))),c,1.08);c=mix(c,c*c*(3.-2.*c),.22);gl_FragColor=vec4(c*(1.-r*.6),1.);}' }));
  let q = TOUCH ? 1 : Math.min(devicePixelRatio, 1.5); const size = () => { R.setPixelRatio(q); R.setSize(innerWidth, innerHeight); comp.setPixelRatio(q); comp.setSize(innerWidth, innerHeight); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); }; size(); addEventListener('resize', size);

  // Sonido hecho por codigo
  let ac, noiseB; const sound = () => { if (ac) return; ac = new (window.AudioContext || window.webkitAudioContext)(); noiseB = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate); const d = noiseB.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), l = ac.createOscillator(), lg = ac.createGain(); s.buffer = noiseB; s.loop = true; f.type = 'bandpass'; f.frequency.value = 420; f.Q.value = .5; g.gain.value = .035; l.frequency.value = .13; lg.gain.value = .018; l.connect(lg).connect(g.gain); s.connect(f).connect(g).connect(ac.destination); s.start(); l.start(); };
  const tick = v => { if (!ac) return; const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime; s.buffer = noiseB; f.type = 'bandpass'; f.frequency.value = v > 1 ? 500 : 2200 + Math.random() * 1600; f.Q.value = 1.4; g.gain.setValueAtTime(.05 * v, t); g.gain.exponentialRampToValueAtTime(.0001, t + (v > 1 ? .16 : .035)); s.connect(f).connect(g).connect(ac.destination); s.start(t, Math.random() * 2, .2); };
  const chime = n => { if (!ac) return;[0, 4, 7, 12].forEach((k, i) => { const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + i * .08; o.type = 'sine'; o.frequency.value = 440 * 2 ** ((k + n * 2) / 12); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.09, t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + .7); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + .8); }); };
  ant.onStep = v => tick(v);

  // Controles: teclado y mouse, control de Xbox, o dedos en el celular
  const key = {}, inp = { x: 0, y: 0, run: false, jump: false, bite: false }; let play = false, yaw = 0, pit = 0, pj = false, ps = false, lock = false;
  const setPlay = v => { play = v; document.body.classList.toggle('jugando', v); if (!v) { for (const k in key) key[k] = false; $('#bc').classList.remove('on'); if (document.pointerLockElement) document.exitPointerLock(); } };
  const grab = () => { if (TOUCH) return; try { const r = R.domElement.requestPointerLock(); if (r && r.catch) r.catch(() => { }); } catch { } };
  const go = () => { sound(); ac.resume(); setPlay(true); grab(); };
  $('#jugar').onclick = go; document.addEventListener('pointerlockchange', () => { const l = document.pointerLockElement === R.domElement; if (lock && !l) setPlay(false); lock = l; });
  addEventListener('keydown', e => { if (e.code === 'Escape') setPlay(false); if (e.code === 'Enter' && !play) { e.preventDefault(); go(); } if (!play) return; if (['Space', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault(); if (!e.repeat && e.code === 'Space') inp.jump = true; if (e.code === 'KeyR') { ant.reset(); snap(); } key[e.code] = true; }); addEventListener('keyup', e => key[e.code] = false); addEventListener('blur', () => { for (const k in key) key[k] = false; });
  let drag = null; R.domElement.addEventListener('mousedown', () => { if (play) { key.M = true; if (!lock) { drag = 1; grab(); } } }); addEventListener('mouseup', () => { key.M = false; drag = null; });
  addEventListener('mousemove', e => { if (play && (lock || drag)) { yaw -= e.movementX * .0024; pit += e.movementY * .002; } }); addEventListener('wheel', e => { C.dist = clamp(C.dist + Math.sign(e.deltaY) * .4, 2.2, 8); }, { passive: true });
  const st = { id: null, x: 0, y: 0 }, lk = { id: null, x: 0, y: 0 }, tch = { x: 0, y: 0 }, knob = $('#palanca i');
  if (TOUCH) {
    document.body.classList.add('tactil'); const cv = R.domElement; cv.style.touchAction = 'none';
    cv.addEventListener('pointerdown', e => { if (e.clientX < innerWidth * .45 && st.id === null) { st.id = e.pointerId; st.x = e.clientX; st.y = e.clientY; const p = $('#palanca'); p.style.left = st.x + 'px'; p.style.top = st.y + 'px'; p.classList.add('on'); } else if (lk.id === null) { lk.id = e.pointerId; lk.x = e.clientX; lk.y = e.clientY; } });
    addEventListener('pointermove', e => { if (e.pointerId === st.id) { let x = (e.clientX - st.x) / 52, y = (e.clientY - st.y) / 52; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } tch.x = x; tch.y = -y; knob.style.transform = `translate(${x * 34}px,${y * 34}px)`; } if (e.pointerId === lk.id) { yaw -= (e.clientX - lk.x) * .006; pit += (e.clientY - lk.y) * .005; lk.x = e.clientX; lk.y = e.clientY; } });
    const end = e => { if (e.pointerId === st.id) { st.id = null; tch.x = tch.y = 0; knob.style.transform = ''; $('#palanca').classList.remove('on'); } if (e.pointerId === lk.id) lk.id = null; }; addEventListener('pointerup', end); addEventListener('pointercancel', end);
    $('#bs').onpointerdown = () => inp.jump = true; const hold = (s, k) => { const b = $(s); b.onpointerdown = () => { key[k] = true; b.classList.add('on'); }; b.onpointerup = b.onpointercancel = b.onpointerleave = () => { key[k] = false; b.classList.remove('on'); }; }; hold('#bm', 'M'); $('#bc').onpointerdown = () => { key.RT = !key.RT; $('#bc').classList.toggle('on', key.RT); }; $('#bp').onclick = () => setPlay(false);
  }
  const dz = (x, y) => { const l = Math.hypot(x, y); return l < .18 ? [0, 0] : [x / l * Math.min(1, (l - .18) / .77), y / l * Math.min(1, (l - .18) / .77)]; };
  function read(dt) {
    inp.x = (key.KeyD || key.ArrowRight ? 1 : 0) - (key.KeyA || key.ArrowLeft ? 1 : 0) + tch.x; inp.y = (key.KeyW || key.ArrowUp ? 1 : 0) - (key.KeyS || key.ArrowDown ? 1 : 0) + tch.y; inp.run = !!(key.ShiftLeft || key.ShiftRight || key.RT); inp.bite = !!key.M;
    let g = null; try { g = [...navigator.getGamepads()].find(p => p && p.connected); } catch { }
    if (g) { const [lx, ly] = dz(g.axes[0], g.axes[1]), [rx, ry] = dz(g.axes[2] || 0, g.axes[3] || 0), b = i => g.buttons[i] && g.buttons[i].pressed; inp.x += lx; inp.y -= ly; yaw -= rx * Math.abs(rx) * 3.2 * dt; pit += ry * Math.abs(ry) * 2.2 * dt; inp.run = inp.run || b(7) || b(10); inp.bite = inp.bite || b(2); if (b(0) && !pj) { if (play) inp.jump = true; else go(); } pj = b(0); if (b(9) && !ps) play ? setPlay(false) : go(); ps = b(9); }
    const l = Math.hypot(inp.x, inp.y); if (l > 1) { inp.x /= l; inp.y /= l; }
  }
  const DT = 1 / 120, sim = mv => { ant.step(DT, mv, inp.run, inp.jump, inp.bite); inp.jump = false; if (ant.pos.y < -12) { ant.reset(); snap(); } };
  const draw = t => {
    pose(); wind.value = t; const c = ant.pos; sun.target.position.set(Math.round(c.x * 8) / 8, Math.round(c.y * 8) / 8, Math.round(c.z * 8) / 8); sun.position.copy(sun.target.position).addScaledVector(sunDir, 45);
    dust.position.set(Math.round(c.x / 30) * 0 + c.x + Math.sin(t * .1) * 2, c.y + 4 + Math.sin(t * .17), c.z + Math.cos(t * .08) * 2); goals.forEach((o, i) => { if (o.visible) { o.scale.setScalar(.36 + Math.sin(t * 2.4 + i) * .02); if (o.position.distanceTo(ant.pos) < 1.15) { o.visible = false; got++; chime(got); $('#gotas b').textContent = got; if (got === 5) { $('#fin').classList.add('on'); setTimeout(() => $('#fin').classList.remove('on'), 7000); } } } }); comp.render();
  };
  for (let i = 0; i < 180; i++) sim(V(0, 0, 0)); snap(); camera(.016); draw(0); await prog(100); $('#carga').remove(); document.body.classList.add('listo');
  let last = 0, acc = 0, slow = 0, t = 0;
  const loop = now => {
    requestAnimationFrame(loop); const dt = Math.min((now - last) / 1000, .1); last = now; t += dt; read(dt);
    if (play) {
      rot(ant.view, ant.up, yaw); C.pitch = clamp(C.pitch + pit, -.05, 1.25); acc = Math.min(acc + dt, .1);
      while (acc >= DT) { sim(ant.view.clone().multiplyScalar(inp.y).addScaledVector(V().crossVectors(ant.view, ant.up), inp.x)); acc -= DT; }
      // Si la compu no alcanza, baja un poco la resolucion en vez de trabarse
      slow = dt > 1 / 45 ? slow + dt : Math.max(0, slow - dt * .5); if (slow > 2.5 && q > .6) { q = Math.max(.6, q * .82); slow = 0; size(); }
    } else { inp.jump = false; ant.step(DT, V(0, 0, 0), false, false, false); if (!lock) rot(ant.view, ant.up, dt * .06); }
    yaw = pit = 0; camera(dt); draw(t);
  };
  window.ANTS = { ant, W, C, cam, sim, camera, draw, inp, V, rot, tangent, norm, snap, DT, R, goals, key, setPlay, sun }; if (!TEST) requestAnimationFrame(n => { last = n; loop(n); });
}
main().catch(e => { console.error(e); $('#carga') && ($('#carga p').textContent = 'No pudo abrir: ' + e.message); });
