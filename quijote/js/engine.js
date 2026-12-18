// Motor: maqueta, luz, cámara de miniatura, 12 cuadros por segundo y el cambio de ojos.
import * as THREE from './three.module.min.js';
import { M, TX, R, rnd, lerp, clamp, SFX, musicEyes, woolM } from './lib.js';
import { tickPerson, tickHorse, updateDual, mk, ell, grp, page as pageMesh, pose, POSE } from './world.js';

export const FPS = 12;
export const E = {
  tick: 0, actors: [], duals: [], clickables: [], fx: [], spinners: [], waiters: [], tickFns: [],
  eyes: { v: 0, target: 0, enabled: false }, fade: 1, fadeTarget: 1,
  cam: { x: 0, y: 1.4, w: 9, tx: 0, ty: 1.4, tw: 9, h: 2.6, th: 2.6 }, envName: 'campo', speed: 1, paused: false,
};
let renderer, scene, camera, world, sky, ground, sun, hemi, fill;
let rtMain, rtBlur, quad, matDof, matFin, qScene, qCam, W = 0, H = 0;
const VS = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
const LIN = 'float lin(float d){return (near*far)/(far-d*(far-near));}';

/* ---------- arranque ---------- */
export function init(canvas, opts = {}) {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: !!opts.shots });
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  scene = new THREE.Scene(); E.scene = scene;
  camera = new THREE.PerspectiveCamera(30, 16 / 9, .1, 80); E.camera = camera;
  world = new THREE.Group(); scene.add(world); E.world = world;
  // luz
  sun = new THREE.DirectionalLight('#ffb36b', 3); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); const sc = sun.shadow.camera; sc.left = -9; sc.right = 9; sc.top = 9; sc.bottom = -4; sc.near = .5; sc.far = 40;
  sun.shadow.bias = -.0006; sun.shadow.normalBias = .02; sun.shadow.radius = 4;
  scene.add(sun, sun.target);
  hemi = new THREE.HemisphereLight('#ffbf8a', '#6b4a3a', .7); scene.add(hemi);
  fill = new THREE.DirectionalLight('#8aa0ff', .25); fill.position.set(-5, 4, 8); scene.add(fill);
  // reflejos para la hojalata y el latón: un cuarto de estudio con cielo y suelo
  {
    const env = new THREE.Scene();
    const g = new THREE.SphereGeometry(10, 32, 16), col = [];
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 10; const c = y > 0 ? new THREE.Color('#9fb0c8').lerp(new THREE.Color('#fff1dc'), 1 - y) : new THREE.Color('#5a4030').lerp(new THREE.Color('#c9a27c'), 1 + y); col.push(c.r, c.g, c.b); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    env.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
    const lamp = new THREE.Mesh(new THREE.PlaneGeometry(6, 3), new THREE.MeshBasicMaterial({ color: new THREE.Color('#fff2dd').multiplyScalar(4) })); lamp.position.set(4, 6, 3); lamp.lookAt(0, 0, 0); env.add(lamp);
    const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(env, .04).texture;
  }
  // cielo pintado (dos telones que se cambian con disolvencia de papel)
  const skyMat = new THREE.ShaderMaterial({
    uniforms: { tA: { value: TX.sky.q }, tB: { value: TX.sky.s }, e: { value: 0 }, dim: { value: 1 } },
    vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform sampler2D tA,tB;uniform float e,dim;varying vec2 vUv;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
void main(){vec3 a=texture2D(tA,vUv).rgb,b=texture2D(tB,vUv).rgb;float k=n(vUv*vec2(9.,5.))*.6+n(vUv*vec2(31.,17.))*.4;
float m=step(k,e*1.08-.04);vec3 c=mix(a,b,m);
c=pow(c,vec3(2.2));gl_FragColor=vec4(c*dim,1.);}`,
    depthWrite: false,
  });
  sky = new THREE.Mesh(new THREE.PlaneGeometry(80, 16), skyMat); sky.position.set(0, 5.5, -14); scene.add(sky);
  ground = new THREE.Mesh(new THREE.PlaneGeometry(600, 26), M.felt); ground.rotation.x = -Math.PI / 2; ground.position.set(0, 0, -3); ground.receiveShadow = true; scene.add(ground);
  M.felt.map.repeat.set(120, 5);
  buildPost();
  window.addEventListener('resize', resize); resize();
  canvas.addEventListener('pointerdown', onPick);
}

/* ---------- posproceso: profundidad de campo de miniatura + película ---------- */
function buildPost() {
  qScene = new THREE.Scene(); qCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  matDof = new THREE.ShaderMaterial({
    uniforms: { tCol: { value: null }, tDep: { value: null }, res: { value: new THREE.Vector2() }, near: { value: .1 }, far: { value: 80 }, focus: { value: 10 }, aper: { value: 1 }, maxB: { value: 10 } },
    vertexShader: VS,
    fragmentShader: `uniform sampler2D tCol,tDep;uniform vec2 res;uniform float near,far,focus,aper,maxB;varying vec2 vUv;${LIN}
float bs(float z){return clamp(aper*abs(z-focus)/z,0.,maxB);}
void main(){vec2 px=1./res;float cz=lin(texture2D(tDep,vUv).x);float cs=bs(cz);
vec3 col=texture2D(tCol,vUv).rgb;float tot=1.;float r=.9;
for(int i=0;i<160;i++){if(r>=maxB)break;float a=float(i)*2.39996;vec2 tc=vUv+vec2(cos(a),sin(a))*px*r;
vec3 sc=texture2D(tCol,tc).rgb;float sz=lin(texture2D(tDep,tc).x);float ss=bs(sz);if(sz>cz)ss=clamp(ss,0.,cs*2.);
float m=smoothstep(r-.5,r+.5,ss);col+=mix(col/tot,sc,m);tot+=1.;r+=1.1/r;}
gl_FragColor=vec4(col/tot,1.);}`
  });
  matFin = new THREE.ShaderMaterial({
    uniforms: { tCol: { value: null }, tBlur: { value: null }, tDep: { value: null }, res: { value: new THREE.Vector2() }, near: { value: .1 }, far: { value: 80 }, focus: { value: 10 }, aper: { value: 1 }, maxB: { value: 20 }, time: { value: 0 }, fade: { value: 1 }, expo: { value: 1 }, warm: { value: 1 }, cool: { value: 0 }, weave: { value: new THREE.Vector2() }, sat: { value: 1 } },
    vertexShader: VS,
    fragmentShader: `uniform sampler2D tCol,tBlur,tDep;uniform vec2 res,weave;uniform float near,far,focus,aper,maxB,time,fade,expo,warm,sat,cool;varying vec2 vUv;${LIN}
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
void main(){vec2 uv=vUv+weave;float cz=lin(texture2D(tDep,uv).x);float cs=clamp(aper*abs(cz-focus)/cz,0.,maxB);
vec3 s=texture2D(tCol,uv).rgb;vec3 b=texture2D(tBlur,uv).rgb;vec3 c=mix(s,b,smoothstep(.6,2.2,cs));
c+=max(b-.75,0.)*vec3(.3,.24,.16);
c*=expo;c=aces(c);c=pow(c,vec3(1./2.2));
float l=dot(c,vec3(.2126,.7152,.0722));
c=mix(vec3(l),c,sat);
c=mix(c,c*c*(3.-2.*c),.12);
vec3 wq=mix(c*vec3(.95,.97,1.06),c*vec3(1.05,1.,.93),smoothstep(.15,.8,l));
vec3 ws=c*vec3(1.01,1.,.97);
c=mix(ws,wq,warm);
c*=mix(vec3(1.),vec3(.62,.74,1.12),cool);
c=vec3(.04,.035,.03)+c*(vec3(.93,.9,.85)-vec3(.04,.035,.03));
vec2 q=(vUv-.5)*vec2(1.,.9);c*=mix(.68,1.,smoothstep(.95,.35,length(q)));
vec2 gp=floor(vUv*res/1.6);float gn=hash(gp+time)+hash(gp*1.31+time*1.7)-1.;
c+=gn*.028*(1.-.6*abs(l*2.-1.));
gl_FragColor=vec4(c*fade,1.);}`
  });
  quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), matDof); qScene.add(quad);
}
export function resize() {
  const c = renderer.domElement, r = c.getBoundingClientRect();
  const dpr = Math.min(2, devicePixelRatio || 1);
  let w = Math.round(r.width * dpr), h = Math.round(r.height * dpr);
  const cap = 1500 * 900; if (w * h > cap) { const k = Math.sqrt(cap / (w * h)); w = Math.round(w * k); h = Math.round(h * k); }
  if (w === W && h === H) return; W = w; H = h;
  renderer.setPixelRatio(1); renderer.setSize(w, h, false);
  rtMain?.dispose(); rtBlur?.dispose();
  rtMain = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: 4 });
  rtMain.depthTexture = new THREE.DepthTexture(w, h);
  rtBlur = new THREE.WebGLRenderTarget(w >> 1, h >> 1, { type: THREE.HalfFloatType });
  camera.aspect = w / h;
  // sube la escena un poco para que el diálogo no tape a los muñecos
  camera.setViewOffset(w, h, 0, Math.round(h * .11), w, h); camera.updateProjectionMatrix();
  E.aspect = w / h;
  draw();
}

/* ---------- ambientes de luz ---------- */
const ENV = {
  campo: { q: { sun: '#ffc184', si: 3.2, sp: [7, 3.4, 5], hs: '#a9b4e8', hg: '#7a5640', hi: .8, warm: .6, expo: 1.0, sat: 1.04 }, s: { sun: '#fff7ea', si: 2.9, sp: [1.5, 10, 4], hs: '#e5ecef', hg: '#a48c68', hi: 1.0, warm: 0, expo: 1.0, sat: .8 }, skyQ: 'q', skyS: 's', ground: 'felt' },
  noche: { q: { sun: '#9fb2ff', si: 1.1, sp: [-4, 6, 5], hs: '#4a5a9a', hg: '#2a2030', hi: .4, warm: 0, expo: 1.05, sat: .8, cool: .85 }, s: { sun: '#b7c3e8', si: 1, sp: [-3, 8, 5], hs: '#55607e', hg: '#2a2626', hi: .45, warm: 0, expo: 1.05, sat: .65, cool: .7 }, skyQ: 'night', skyS: 'night', ground: 'felt' },
  interior: { q: { sun: '#ffb877', si: 2.4, sp: [-5, 4, 4], hs: '#c49a76', hg: '#3a2418', hi: .6, warm: 1, expo: 1.1, sat: 1.05 }, s: { sun: '#fff2df', si: 2.2, sp: [-3, 6, 4], hs: '#d9cbb8', hg: '#5a4636', hi: .8, warm: 0, expo: 1.05, sat: .8 }, skyQ: 'q', skyS: 's', ground: 'wood', hideSky: true },
  mar: { q: { sun: '#ffd29a', si: 3, sp: [5, 5, 5], hs: '#ffe0b0', hg: '#8a7a60', hi: .9, warm: .7, expo: 1.05, sat: 1 }, s: { sun: '#fffaf0', si: 2.8, sp: [2, 9, 4], hs: '#e5eef2', hg: '#b8a888', hi: 1.1, warm: 0, expo: 1, sat: .85 }, skyQ: 'sea', skyS: 'sea', ground: 'sand' },
  cueva: { q: { sun: '#b9a6ff', si: 1.8, sp: [0, 8, 4], hs: '#6a7ad8', hg: '#3a2a4a', hi: .9, warm: .2, expo: 1.2, sat: 1.15, cool: .3 }, s: { sun: '#a08a70', si: .6, sp: [0, 8, 3], hs: '#3a3028', hg: '#100c0a', hi: .3, warm: 0, expo: 1.1, sat: .6, cool: .2 }, skyQ: 'night', skyS: 'night', ground: 'cave' },
};
export function setEnv(name) {
  E.envName = name; const en = ENV[name];
  sky.material.uniforms.tA.value = TX.sky[en.skyQ]; sky.material.uniforms.tB.value = TX.sky[en.skyS];
  sky.visible = !en.hideSky;
  ground.material = en.ground === 'wood' ? woodFloorM() : en.ground === 'sand' ? sandM() : en.ground === 'cave' ? caveM() : M.felt;
  applyLight();
}
let _wf, _sd;
function woodFloorM() { if (!_wf) { _wf = M.woodDark.clone(); _wf.color.set('#6e4a36'); _wf.map = M.woodDark.map.clone(); _wf.map.repeat.set(90, 6); _wf.map.rotation = Math.PI / 2; _wf.map.needsUpdate = true; } return _wf; }
let _cv; function caveM() { if (!_cv) { _cv = M.felt.clone(); _cv.color.set('#4a4058'); } return _cv; }
function sandM() { if (!_sd) { _sd = M.felt.clone(); _sd.map = TX.sand; TX.sand.repeat.set(120, 5); } return _sd; }
function applyLight() {
  const en = ENV[E.envName], e = E.eyes.v, a = en.q, b = en.s;
  const C = (x, y) => new THREE.Color(x).lerp(new THREE.Color(y), e);
  sun.color.copy(C(a.sun, b.sun)); sun.intensity = lerp(a.si, b.si, e) * E.lightK;
  const sp = a.sp.map((v, i) => lerp(v, b.sp[i], e));
  sun.position.set(E.cam.x + sp[0], sp[1], sp[2]); sun.target.position.set(E.cam.x, 0, 0);
  hemi.color.copy(C(a.hs, b.hs)); hemi.groundColor.copy(C(a.hg, b.hg)); hemi.intensity = lerp(a.hi, b.hi, e) * E.lightK;
  const fu = matFin.uniforms; fu.cool.value = lerp(a.cool || 0, b.cool || 0, e); fu.warm.value = lerp(a.warm, b.warm, e); fu.expo.value = lerp(a.expo, b.expo, e); fu.sat.value = lerp(a.sat, b.sat, e);
  sky.material.uniforms.e.value = e; sky.material.uniforms.dim.value = E.lightK;
}
E.lightK = 1;

/* ---------- mundo ---------- */
export function clearWorld() {
  while (world.children.length) world.remove(world.children[0]);
  E.actors = []; E.duals = []; E.clickables = []; E.fx = []; E.spinners = []; E.tickFns = [];
  E.eyes.v = 0; E.eyes.target = 0; E.lightK = 1;
}
export function place(obj, x = 0, z = 0, o = {}) {
  obj.position.x = x; obj.position.z = z; if (o.y != null) obj.position.y = o.y;
  if (o.ry != null) obj.rotation.y = o.ry; if (o.s != null) obj.scale.setScalar(o.s);
  obj.traverse(m => { if (m.isMesh) { m.castShadow = m.castShadow !== false && o.shadow !== false; m.receiveShadow = true; } });
  world.add(obj);
  if (obj.userData.dual) { E.duals.push(obj); updateDual(obj, E.eyes.v); }
  if (o.boil !== false) obj.userData.boil = { rx: obj.rotation.x, rz: obj.rotation.z, k: o.boilK ?? 1 };
  return obj;
}
// actor = muñeco o animal que camina por la maqueta
export function actor(P, x = 0, z = 0, facing = 1, o = {}) {
  const A = { P, x, z, facing, speed: o.speed ?? .09, target: null, y: 0, root: P.root, rider: null, mount: null, yaw: o.yaw, done: null, hidden: false, extra: { rx: 0, rz: 0, y: 0 } };
  world.add(P.root);
  P.root.traverse(m => { if (m.isMesh) m.receiveShadow = true; });
  if (P.kind === 'person') pose(P, POSE.stand, true);
  if (P.kind === 'twin') P.parts.forEach(p => p.kind === 'person' && pose(p, POSE.stand, true));
  E.actors.push(A); placeActor(A);
  return A;
}
export function mount(rider, horseA) {
  rider.mount = horseA; horseA.rider = rider;
  horseA.P.seat.add(rider.P.root);
  const s = rider.P.body.scale.x;
  rider.P.root.position.set(0, -.8 * s + .06, 0); rider.P.root.rotation.set(0, 0, 0);
  rider.P.riding = true; pose(rider.P, { ...POSE.stand, ...POSE.ride }, true);
}
export function dismount(rider, dx = .7) {
  const h = rider.mount; if (!h) return;
  h.P.seat.remove(rider.P.root); world.add(rider.P.root);
  rider.mount = null; h.rider = null; rider.P.riding = false;
  rider.x = h.x + dx * h.facing; rider.z = h.z + .5; rider.facing = h.facing;
  pose(rider.P, POSE.stand, true); placeActor(rider);
}
function placeActor(A) {
  if (A.mount) return;
  const r = A.root, P = A.P;
  r.position.set(A.x, A.y + A.extra.y, A.z);
  const k = P.kind === 'twin' ? P.parts[0].kind : P.kind;
  const base = A.yaw ?? (k === 'person' ? 1.05 : 1.42);
  r.rotation.set(A.extra.rx + (A.jx || 0), A.facing > 0 ? base : -base, A.extra.rz + (A.jz || 0));
  r.visible = !A.hidden;
}
export function walkTo(A, x, speed) {
  return new Promise(ok => {
    A.target = x; if (speed) A.speed = speed;
    A.facing = x >= A.x ? 1 : -1; A.done = ok;
  });
}

/* ---------- efectos: polvo, estrellitas, chispas ---------- */
export function dust(x, y, z, n = 6, col = '#d8c39a') {
  for (let i = 0; i < n; i++) {
    const m = mk(ell(.08, .08, .08, 8, 6), woolM(col), world, x + R(-.3, .3), y + R(0, .2), z + R(-.2, .2), false);
    E.fx.push({ m, life: 7 + (rnd() * 4 | 0), vx: R(-.04, .04), vy: R(.01, .03), grow: R(1.05, 1.1) });
  }
}
export function stars(x, y, z) {
  for (let i = 0; i < 5; i++) {
    const m = mk(new THREE.OctahedronGeometry(.07), M.gold, world, x, y, z, false);
    E.fx.push({ m, life: 24, orbit: { cx: x, cy: y, cz: z, a: i * 1.25, r: .28 } });
  }
}
function tickFx() {
  for (let i = E.fx.length - 1; i >= 0; i--) {
    const f = E.fx[i]; f.life--;
    if (f.orbit) { f.orbit.a += .5; f.m.position.set(f.orbit.cx + Math.cos(f.orbit.a) * f.orbit.r, f.orbit.cy + Math.sin(f.orbit.a * 2) * .05, f.orbit.cz + Math.sin(f.orbit.a) * f.orbit.r * .5); }
    else { f.m.position.x += f.vx; f.m.position.y += f.vy; f.m.scale.multiplyScalar(f.grow); }
    if (!f.orbit && f.life < 3) f.m.scale.multiplyScalar(.6);
    if (f.life <= 0) { world.remove(f.m); E.fx.splice(i, 1); }
  }
}

/* ---------- páginas perdidas y cosas que se tocan ---------- */
export function clickable(obj, fn, r = .5) {
  const hit = mk(new THREE.SphereGeometry(r, 8, 6), new THREE.MeshBasicMaterial({ visible: false }), obj, 0, r * .6, 0, false);
  hit.castShadow = false; hit.receiveShadow = false;
  E.clickables.push({ obj, hit, fn });
}
export function unclick(obj) { E.clickables = E.clickables.filter(c => c.obj !== obj); }
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
function onPick(ev) {
  if (!E.clickables.length) return;
  const r = renderer.domElement.getBoundingClientRect();
  ndc.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  const vis = E.clickables.filter(c => isShown(c.obj));
  const hits = ray.intersectObjects(vis.map(c => c.hit), false);
  if (hits.length) { const c = vis.find(c => c.hit === hits[0].object); ev.stopPropagation(); ev.preventDefault(); c.fn(); }
}
function isShown(o) { let p = o; while (p) { if (!p.visible) return false; p = p.parent; } return true; }
export function screenPos(obj) { const v = obj.getWorldPosition(new THREE.Vector3()); v.project(camera); return { x: (v.x + 1) / 2, y: (1 - v.y) / 2, on: v.z < 1 && Math.abs(v.x) < 1.05 && Math.abs(v.y) < 1.05 }; }

/* ---------- tiempo: 12 cuadros por segundo ---------- */
export function wait(n) { return new Promise(ok => E.waiters.push({ t: E.tick + Math.max(1, Math.round(n)), ok })); }
export const sec = s => Math.round(s * FPS);
export function untilTick(fn) { return new Promise(ok => E.tickFns.push(() => { if (fn()) { ok(); return true; } })); }
function tick() {
  E.tick++;
  // ojos
  const ey = E.eyes; let changed = false;
  if (ey.v !== ey.target) { ey.v = clamp(ey.v + Math.sign(ey.target - ey.v) * .25, 0, 1); changed = true; }
  let popped = false;
  for (const d of E.duals) popped = updateDual(d, ey.v) || popped;
  if (changed) { applyLight(); musicEyes(ey.v); SFX.wood(); }
  else if (E.lightDirty) { applyLight(); E.lightDirty = false; }
  // actores
  for (const A of E.actors) {
    if (A.target != null) {
      const d = A.target - A.x, st = Math.min(Math.abs(d), A.speed);
      A.x += Math.sign(d) * st; A.facing = d > 0 ? 1 : d < 0 ? -1 : A.facing;
      A.P.walking = Math.abs(A.target - A.x) > .001;
      if (!A.P.walking) { A.target = null; const f = A.done; A.done = null; f && f(); }
      if (A.rider) A.rider.P.walking = false;
    }
    if (A.P.kind === 'person') tickPerson(A.P); else if (A.P.kind === 'horse' || A.P.kind === 'lion') tickHorse(A.P);
    else if (A.P.kind === 'twin') { for (const p of A.P.parts) { p.walking = A.P.walking; if (A.P.speak) p.speak = A.P.speak; p.kind === 'person' ? tickPerson(p) : tickHorse(p); } if (A.P.speak) A.P.speak--; }
    // temblor de muñeco movido a mano
    A.jx = R(-.01, .01); A.jz = R(-.01, .01);
    placeActor(A);
  }
  // utilería
  for (const o of world.children) { const b = o.userData.boil; if (b) { o.rotation.x = b.rx + R(-.004, .004) * b.k; o.rotation.z = b.rz + R(-.004, .004) * b.k; } }
  for (const s of E.spinners) s.obj.rotation[s.axis || 'z'] += s.v;
  for (const c of E.clickables) if (c.obj.userData.sheet) { c.obj.userData.sheet.rotation.z = Math.sin(E.tick * .7) * .2; c.obj.position.y = .05 + Math.abs(Math.sin(E.tick * .35)) * .06; }
  for (const o of world.children) if (o.userData.flames) { o.userData.flames.children.forEach(f => f.scale.set(R(.75, 1.2), R(.7, 1.35), R(.75, 1.2))); if (o.userData.light) o.userData.light.intensity = R(2.4, 3.6); }
  tickFx();
  // cámara: se mueve a saltitos, como en una mesa de animación
  const C = E.cam;
  C.x += (C.tx - C.x) * .3; C.y += (C.ty - C.y) * .3; C.w += (C.tw - C.w) * .3; C.h += (C.th - C.h) * .3;
  if (Math.abs(C.tx - C.x) > .02) E.lightDirty = true;
  // fundido
  if (E.fade !== E.fadeTarget) { const d = E.fadeTarget - E.fade; E.fade = Math.abs(d) <= .2 ? E.fadeTarget : E.fade + Math.sign(d) * .2; }
  // quien espera
  for (let i = E.waiters.length - 1; i >= 0; i--) if (E.waiters[i].t <= E.tick) { const w = E.waiters[i]; E.waiters.splice(i, 1); w.ok(); }
  for (let i = E.tickFns.length - 1; i >= 0; i--) if (E.tickFns[i]()) E.tickFns.splice(i, 1);
  E.onTick && E.onTick();
  draw();
}
function placeCamera() {
  const C = E.cam, a = E.aspect || 1.6, vf = THREE.MathUtils.degToRad(camera.fov);
  const hf = 2 * Math.atan(Math.tan(vf / 2) * a);
  // ancho visible pedido en horizontal; en vertical (celular parado) se acerca un poco más
  const wv = a < 1 ? C.w * .62 : C.w;
  const dist = Math.max(wv / 2 / Math.tan(hf / 2), 3.4 / 2 / Math.tan(vf / 2));
  const lift = a < 1 ? .5 : 0;
  camera.position.set(C.x + R(-.006, .006), C.y + C.h * .75 + lift + R(-.004, .004), dist);
  camera.lookAt(C.x, C.y + lift * .6, 0);
  E.focusDist = dist;
  sky.position.x = C.x * .82; ground.position.x = Math.round(C.x / 20) * 20;
}
export function draw() {
  if (!rtMain) return;
  placeCamera();
  if (E.lightDirty) { applyLight(); E.lightDirty = false; }
  renderer.setRenderTarget(rtMain); renderer.render(scene, camera);
  const hu = matDof.uniforms, focus = E.focusDist ?? 10, aperK = 2.4;
  hu.tCol.value = rtMain.texture; hu.tDep.value = rtMain.depthTexture; hu.res.value.set(W >> 1, H >> 1);
  hu.near.value = camera.near; hu.far.value = camera.far; hu.focus.value = focus; hu.aper.value = aperK * (H >> 1) / 100; hu.maxB.value = Math.min(18, 10 * (H >> 1) / 400);
  quad.material = matDof; renderer.setRenderTarget(rtBlur); renderer.render(qScene, qCam);
  const fu = matFin.uniforms;
  fu.tCol.value = rtMain.texture; fu.tBlur.value = rtBlur.texture; fu.tDep.value = rtMain.depthTexture; fu.res.value.set(W, H);
  fu.near.value = camera.near; fu.far.value = camera.far; fu.focus.value = focus; fu.aper.value = aperK * H / 100; fu.maxB.value = hu.maxB.value * 2;
  fu.time.value = (E.tick % 97) * 1.37; fu.fade.value = E.fade;
  fu.weave.value.set(R(-.0006, .0006), R(-.0008, .0008));
  quad.material = matFin; renderer.setRenderTarget(null); renderer.render(qScene, qCam);
}
let last = 0, acc = 0;
export function start() {
  const loop = t => {
    requestAnimationFrame(loop);
    if (E.manual) return;
    const dt = Math.min(.25, (t - last) / 1000); last = t;
    if (E.paused) return;
    acc += dt * E.speed;
    let n = 0;
    while (acc >= 1 / FPS && n < 8) { acc -= 1 / FPS; n++; tick(); }
  };
  requestAnimationFrame(t => { last = t; loop(t); });
}
// para pruebas: avanzar el reloj a mano
export function step(n = 1) { for (let i = 0; i < n; i++) tick(); }
export function setCam(x, y = 1.4, w = 9, h = 2.6, snap = false) {
  const C = E.cam; C.tx = x; C.ty = y; C.tw = w; C.th = h;
  if (snap) { C.x = x; C.y = y; C.w = w; C.h = h; E.lightDirty = true; }
}
export function fadeTo(v) { E.fadeTarget = v; return untilTick(() => E.fade === v); }
