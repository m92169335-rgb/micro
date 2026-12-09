// ZOPILOTE — prueba de look.
// Sierra procedural con cañón, pista de tierra, avioneta tipo bush-plane,
// luz de hora dorada con sombras largas horneadas, neblina por capas y filtro de cine.
import * as THREE from './three.module.min.js';

const isTouch = matchMedia('(pointer:coarse)').matches || 'ontouchstart' in window;
if (isTouch) document.body.classList.add('touch');
const $ = s => document.querySelector(s);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

/* ============================ RUIDO ============================ */
function h2(i, j) { let h = (Math.imul(i, 374761393) + Math.imul(j, 668265263)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; }
function vn(x, z) {
  const i = Math.floor(x), j = Math.floor(z); let fx = x - i, fz = z - j;
  fx = fx * fx * (3 - 2 * fx); fz = fz * fz * (3 - 2 * fz);
  const a = h2(i, j), b = h2(i + 1, j), c = h2(i, j + 1), d = h2(i + 1, j + 1);
  return a + (b - a) * fx + (c - a) * fz + (a - b - c + d) * fx * fz;
}
function fbm(x, z, o) { let s = 0, a = .5, n = 0; for (let k = 0; k < o; k++) { s += a * vn(x, z); n += a; const nx = x * 1.6 - z * 1.2 + 17.3, nz = x * 1.2 + z * 1.6 - 9.1; x = nx; z = nz; a *= .5; } return s / n; }
function ridged(x, z, o) { let s = 0, a = .5, w = 1, n = 0; for (let k = 0; k < o; k++) { let v = 1 - Math.abs(vn(x, z) * 2 - 1); v *= v; v *= w; w = Math.min(1, v * 1.8); s += v * a; n += a; const nx = x * 1.6 - z * 1.2 + 5.7, nz = x * 1.2 + z * 1.6 + 3.3; x = nx; z = nz; a *= .5; } return s / n; }

/* ============================ TERRENO ============================ */
const canyonZ = x => 900 * Math.sin(x / 2300) + 400 * Math.sin(x / 970 + 1.3);
const canyonW = x => 230 + 90 * fbm(x / 900, 3.3, 2) + 200 * Math.exp(-((x / 1100) ** 2));
const floorH = x => 90 + x * 0.006 + 10 * fbm(x / 400, 7.1, 2);
// Pista: centrada en el cañón, alineada con él.
const STRIP = { L: 720, W: 24 };
STRIP.x = 0; STRIP.z = canyonZ(0);
{ const d = (canyonZ(1) - canyonZ(-1)) / 2; STRIP.a = Math.atan(d); }
STRIP.dx = Math.cos(STRIP.a); STRIP.dz = Math.sin(STRIP.a);
STRIP.h = floorH(0);
function stripLocal(x, z) { const rx = x - STRIP.x, rz = z - STRIP.z; return [rx * STRIP.dx + rz * STRIP.dz, -rx * STRIP.dz + rz * STRIP.dx]; }
function stripMask(x, z, pad) { const [u, v] = stripLocal(x, z); const du = Math.max(Math.abs(u) - STRIP.L / 2 - 30, 0), dv = Math.max(Math.abs(v) - STRIP.W / 2 - 14, 0); return 1 - smooth(0, pad, Math.hypot(du, dv)); }

function H(x, z) {
  const m = ridged(x / 4300 + 3.1, z / 4300 + 7.7, 6);
  const hills = fbm(x / 1100, z / 1100, 5);
  let h = 80 + m * 880 + hills * 220;
  const cz = canyonZ(x), d = Math.abs(z - cz), w = canyonW(x);
  h += 120 * smooth(4 * w, 2 * w, d) * hills;                      // lomas junto al cañón
  const fl = floorH(x) + 40 * smooth(0.25 * w, 1.2 * w, d);       // fondo con pendiente suave
  const k = Math.pow(smooth(3.0 * w, 0.4 * w, d), 1.6);
  h = lerp(h, fl, k);
  h += (ridged(x / 420 + 1.7, z / 420 + 2.3, 4) - .45) * 110 * (1 - k);   // barrancas
  h += (fbm(x / 140, z / 140, 3) - .5) * 16 * (1 - k * .7);       // rugosidad
  const sm = stripMask(x, z, 90);
  return lerp(h, STRIP.h, sm);
}

const SIZE = 14000, N = 448, CS = SIZE / N, HALF = SIZE / 2;
const HG = new Float32Array((N + 1) * (N + 1));
for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) HG[j * (N + 1) + i] = H(-HALF + i * CS, -HALF + j * CS);
function groundH(x, z) {
  const gx = clamp((x + HALF) / CS, 0, N - 1e-3), gz = clamp((z + HALF) / CS, 0, N - 1e-3);
  const i = gx | 0, j = gz | 0, fx = gx - i, fz = gz - j, r = N + 1;
  const a = HG[j * r + i], b = HG[j * r + i + 1], c = HG[(j + 1) * r + i], d = HG[(j + 1) * r + i + 1];
  return a + (b - a) * fx + (c - a) * fz + (a - b - c + d) * fx * fz;
}
function groundN(x, z) { const e = 6; return new THREE.Vector3(groundH(x - e, z) - groundH(x + e, z), 2 * e, groundH(x, z - e) - groundH(x, z + e)).normalize(); }

/* ============================ ESTILOS DE LUZ ============================ */
const C = h => new THREE.Color(h);
const PRESETS = [
  { name: 'ATARDECER', elev: 9, az: 78, sun: C('#ffc690'), sunI: 4.4, zen: C('#3e6aa6'), fog: C('#9cadc1'), fogSun: C('#ffb27a'), cover: .56, cLit: C('#fff1e0'), cDark: C('#8a8fa3'), env: 0.9, exp: 1.0, dens: 1.25e-4 },
  { name: 'MAÑANA', elev: 22, az: 120, sun: C('#fff0d8'), sunI: 5.2, zen: C('#2c66b8'), fog: C('#a9bdd4'), fogSun: C('#ffe0b8'), cover: .62, cLit: C('#ffffff'), cDark: C('#9aa5b6'), env: .7, exp: .88, dens: .9e-4 },
  { name: 'NUBLADO', elev: 40, az: 200, sun: C('#d4d8de'), sunI: 1.1, zen: C('#6c7783'), fog: C('#9198a1'), fogSun: C('#a8a8a6'), cover: .12, cLit: C('#c2c7cc'), cDark: C('#646b74'), env: 1.25, exp: 1.12, dens: 2.3e-4 },
];
let preset = PRESETS[0];
const sunDir = new THREE.Vector3();
function setSunDir(p) { const e = THREE.MathUtils.degToRad(p.elev), a = THREE.MathUtils.degToRad(p.az); sunDir.set(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)).normalize(); }
setSunDir(preset);

/* ============================ RENDER ============================ */
const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, isTouch ? 1.5 : 1.75));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NoToneMapping;
document.body.prepend(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(58, innerWidth / innerHeight, 0.3, 32000);

// Uniformes compartidos de neblina (todas las superficies usan la misma, igual que el cielo).
const FU = { uFogCol: { value: new THREE.Color() }, uFogSun: { value: new THREE.Color() }, uSunDir: { value: sunDir }, uFogDens: { value: 1e-4 }, uFogH: { value: 650 }, uFogBase: { value: 60 } };
function patch(mat, withVis) {
  mat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, FU);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vFogW;' + (withVis ? '\nattribute float aVis;\nvarying float vVis;' : ''))
      .replace('#include <fog_vertex>', `#include <fog_vertex>
        vec4 fw = vec4(transformed,1.0);
        #ifdef USE_INSTANCING
        fw = instanceMatrix * fw;
        #endif
        vFogW = (modelMatrix * fw).xyz;` + (withVis ? '\nvVis = aVis;' : ''));
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vFogW;\nuniform vec3 uFogCol,uFogSun,uSunDir;\nuniform float uFogDens,uFogH,uFogBase;' + (withVis ? '\nvarying float vVis;' : ''))
      .replace('#include <aomap_fragment>', (withVis ? 'reflectedLight.directDiffuse *= vVis; reflectedLight.directSpecular *= vVis;\n' : '') + '#include <aomap_fragment>')
      .replace('#include <fog_fragment>', `
        vec3 fd = vFogW - cameraPosition; float fdist = length(fd); vec3 frd = fd / max(fdist, 1.0);
        float fh = max(0.5 * (vFogW.y + cameraPosition.y) - uFogBase, 0.0);
        float famt = 1.0 - exp(-fdist * uFogDens * exp(-fh / uFogH));
        float fsd = max(dot(frd, uSunDir), 0.0);
        gl_FragColor.rgb = mix(gl_FragColor.rgb, mix(uFogCol, uFogSun, pow(fsd, 6.0)), famt);`);
  };
  mat.customProgramCacheKey = () => 'zp' + (withVis ? 1 : 0);
  return mat;
}

/* ---------- Cielo (mismo color de horizonte que la neblina) ---------- */
const SKY_GLSL = {
  vertexShader: `varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
  fragmentShader: `
  varying vec3 vDir;
  uniform vec3 uZen,uFogCol,uFogSun,uSunDir,uSunCol,uCam,uCLit,uCDark,uGround;
  uniform float uCover,uTime,uEnv;
  float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
    return mix(mix(h21(i), h21(i+vec2(1,0)), f.x), mix(h21(i+vec2(0,1)), h21(i+vec2(1,1)), f.x), f.y); }
  float fbm(vec2 p){ float s = 0.0, a = 0.5; mat2 m = mat2(1.6,1.2,-1.2,1.6); for(int i=0;i<5;i++){ s += a*vn(p); p = m*p + 7.1; a *= 0.5; } return s / 0.96875; }
  void main(){
    vec3 rd = normalize(vDir); float sd = max(dot(rd, uSunDir), 0.0);
    vec3 hor = mix(uFogCol, uFogSun, pow(sd, 6.0));
    if (uEnv > 0.5 && rd.y < 0.0) { gl_FragColor = vec4(mix(hor, uGround, smoothstep(0.0, -0.25, rd.y)), 1.0); return; }
    float h = max(rd.y, 0.0);
    vec3 col = mix(hor, uZen, pow(h, 0.48));
    col += uSunCol * (pow(sd, 1400.0) * 26.0 + pow(sd, 48.0) * 0.32 + pow(sd, 5.0) * 0.07);
    if (rd.y > 0.005) {
      float t = (2700.0 - uCam.y) / rd.y;
      vec2 p = (uCam.xz + rd.xz * t) * 0.00021 + vec2(uTime * 0.0035, 0.0);
      float d = fbm(p);
      float c = smoothstep(uCover, uCover + 0.24, d);
      float d2 = fbm(p + uSunDir.xz * 0.05);
      float shade = clamp(0.55 + (d - d2) * 3.2, 0.0, 1.0);
      vec3 cc = mix(uCDark, uCLit, shade) + uFogSun * pow(sd, 3.0) * 0.6 * shade;
      cc = mix(hor, cc, smoothstep(0.0, 0.3, rd.y) * 0.85 + 0.15);
      col = mix(col, cc, c * smoothstep(0.005, 0.12, rd.y));
    }
    gl_FragColor = vec4(col, 1.0);
  }`
};
const skyU = { uZen: { value: new THREE.Color() }, uFogCol: FU.uFogCol, uFogSun: FU.uFogSun, uSunDir: FU.uSunDir, uSunCol: { value: new THREE.Color() }, uCam: { value: new THREE.Vector3() }, uCLit: { value: new THREE.Color() }, uCDark: { value: new THREE.Color() }, uGround: { value: C('#4b3c2b') }, uCover: { value: .55 }, uTime: { value: 0 }, uEnv: { value: 0 } };
const sky = new THREE.Mesh(new THREE.SphereGeometry(20000, 48, 24), new THREE.ShaderMaterial({ ...SKY_GLSL, uniforms: skyU, side: THREE.BackSide, depthWrite: false }));
sky.renderOrder = -1; sky.frustumCulled = false; scene.add(sky);
// Cielo para el reflejo/luz ambiente (sin nubes que se muevan con la cámara).
const envU = { ...skyU, uCam: { value: new THREE.Vector3() }, uEnv: { value: 1 }, uTime: { value: 0 } };
const envScene = new THREE.Scene();
envScene.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), new THREE.ShaderMaterial({ ...SKY_GLSL, uniforms: envU, side: THREE.BackSide, depthWrite: false })));
const pmrem = new THREE.PMREMGenerator(renderer);
let envRT = null;

/* ---------- Luz del sol ---------- */
const sun = new THREE.DirectionalLight(0xffffff, 4);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -70, right: 70, top: 70, bottom: -70, near: 1, far: 1600 });
sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.6;
scene.add(sun, sun.target);

/* ---------- Texturas procedurales ---------- */
function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = renderer.capabilities.getMaxAnisotropy(); return t;
}
function noiseFill(g, w, h, lo, hi, scale, oct) {
  const im = g.createImageData(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    // ruido repetible (tileable) mezclando 4 esquinas
    const u = x / w, v = y / h, sx = x / scale, sy = y / scale, W = w / scale, Hh = h / scale;
    const n = (fbm(sx, sy, oct) * (1 - u) * (1 - v) + fbm(sx - W, sy, oct) * u * (1 - v) + fbm(sx, sy - Hh, oct) * (1 - u) * v + fbm(sx - W, sy - Hh, oct) * u * v);
    const g8 = lerp(lo, hi, clamp((n - .25) * 2, 0, 1)) + (Math.random() - .5) * 18;
    const k = (y * w + x) * 4; im.data[k] = im.data[k + 1] = im.data[k + 2] = clamp(g8, 0, 255); im.data[k + 3] = 255;
  }
  g.putImageData(im, 0, 0);
}
const groundTex = canvasTex(512, 512, (g, w, h) => noiseFill(g, w, h, 178, 255, 26, 5), false);
groundTex.repeat.set(SIZE / 14, SIZE / 14);
const leafTex = canvasTex(256, 256, (g, w, h) => {
  noiseFill(g, w, h, 120, 255, 9, 3);
  for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(0,0,0,${.12 + Math.random() * .2})`; g.beginPath(); g.arc(Math.random() * w, Math.random() * h, 2 + Math.random() * 4, 0, 7); g.fill(); }
}, false);

/* ---------- Horneado de sombras largas (montañas sobre valles) ---------- */
const VIS = new Float32Array((N + 1) * (N + 1));
function bakeVis() {
  const sx = sunDir.x, sz = sunDir.z, hl = Math.hypot(sx, sz) || 1, dx = sx / hl, dz = sz / hl, tanE = sunDir.y / hl;
  const r = N + 1;
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
    const x = -HALF + i * CS, z = -HALF + j * CS, h0 = HG[j * r + i] + 3;
    let occ = -1e9, t = 18, st = 18;
    while (t < 7000) {
      const px = x + dx * t, pz = z + dz * t;
      if (px < -HALF || px > HALF || pz < -HALF || pz > HALF) break;
      const o = (groundH(px, pz) - (h0 + t * tanE)) / (8 + t * 0.035);
      if (o > occ) { occ = o; if (occ > 1) break; }
      st *= 1.07; t += st;
    }
    VIS[j * r + i] = 1 - smooth(-0.6, 0.6, occ);
  }
}
function visAt(x, z) { const gx = clamp(Math.round((x + HALF) / CS), 0, N), gz = clamp(Math.round((z + HALF) / CS), 0, N); return VIS[gz * (N + 1) + gx]; }

/* ---------- Colores del terreno ---------- */
const COL = { grass: C('#b09763'), dry: C('#c9ad78'), forest: C('#475a31'), forest2: C('#62703d'), rock: C('#9c8b75'), rock2: C('#bba98f'), dirt: C('#bb9b72'), river: C('#7b845c'), pale: C('#cbbfa5') };
const tmpC = new THREE.Color(), tmpC2 = new THREE.Color();
function terrainColor(x, z, h, ny, out) {
  const slope = 1 - ny;
  const f = fbm(x / 650, z / 650, 4), f2 = fbm(x / 160 + 9, z / 160, 3);
  out.copy(COL.grass).lerp(COL.dry, smooth(.35, .7, fbm(x / 1800 + 4, z / 1800, 3)));
  const forest = smooth(.47, .6, f + (f2 - .5) * .25) * (1 - smooth(.28, .5, slope)) * (1 - smooth(900, 1250, h));
  out.lerp(tmpC.copy(COL.forest).lerp(COL.forest2, f2), forest * .92);
  const rock = smooth(.32, .6, slope + (f2 - .5) * .2);
  tmpC.copy(COL.rock).lerp(COL.rock2, .5 + .5 * Math.sin(h * .09 + f2 * 6));
  out.lerp(tmpC, rock);
  out.lerp(COL.pale, smooth(1000, 1350, h) * .6);
  const cz = canyonZ(x), d = Math.abs(z - cz), w = canyonW(x);
  out.lerp(COL.river, smooth(.5 * w, .1 * w, d) * .55 * (1 - stripMask(x, z, 60)));
  out.lerp(COL.dirt, stripMask(x, z, 50) * .85);
  out.multiplyScalar(.82 + .36 * fbm(x / 60, z / 60, 3));
  return out;
}

/* ---------- Mallas del terreno ---------- */
const terrainMat = patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, map: groundTex, envMapIntensity: .6 }), true);
let terrain, outer;
function buildTerrain() {
  const g = new THREE.PlaneGeometry(SIZE, SIZE, N, N); g.rotateX(-Math.PI / 2);
  const pos = g.attributes.position, nrm = g.attributes.normal, r = N + 1;
  const col = new Float32Array(pos.count * 3), vis = new Float32Array(pos.count);
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
    const k = j * r + i, x = -HALF + i * CS, z = -HALF + j * CS, h = HG[k];
    pos.setXYZ(k, x, h, z);
    const hl = HG[j * r + Math.max(i - 1, 0)], hr = HG[j * r + Math.min(i + 1, N)], hu = HG[Math.max(j - 1, 0) * r + i], hd = HG[Math.min(j + 1, N) * r + i];
    const n = tmpV.set(hl - hr, 2 * CS, hu - hd).normalize(); nrm.setXYZ(k, n.x, n.y, n.z);
    terrainColor(x, z, h, n.y, tmpC2); col[k * 3] = tmpC2.r; col[k * 3 + 1] = tmpC2.g; col[k * 3 + 2] = tmpC2.b;
    vis[k] = VIS[k];
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('aVis', new THREE.BufferAttribute(vis, 1));
  g.computeBoundingSphere();
  terrain = new THREE.Mesh(g, terrainMat); terrain.receiveShadow = true; terrain.castShadow = true; scene.add(terrain);
  // Anillo lejano (más grueso), hundido donde lo cubre el terreno fino.
  const O = 64000, ON = 150, go = new THREE.PlaneGeometry(O, O, ON, ON); go.rotateX(-Math.PI / 2);
  const op = go.attributes.position, oc = new Float32Array(op.count * 3), ov = new Float32Array(op.count).fill(1);
  for (let k = 0; k < op.count; k++) {
    const x = op.getX(k), z = op.getZ(k); let h = H(x, z) * (0.6 + 0.4 * smooth(30000, 9000, Math.hypot(x, z)));
    if (Math.abs(x) < HALF - 250 && Math.abs(z) < HALF - 250) h -= 120;
    op.setY(k, h); terrainColor(x, z, h, .85, tmpC2); oc[k * 3] = tmpC2.r; oc[k * 3 + 1] = tmpC2.g; oc[k * 3 + 2] = tmpC2.b;
  }
  go.computeVertexNormals(); go.setAttribute('color', new THREE.BufferAttribute(oc, 3)); go.setAttribute('aVis', new THREE.BufferAttribute(ov, 1));
  outer = new THREE.Mesh(go, terrainMat); scene.add(outer);
}
const tmpV = new THREE.Vector3();
function updateVisAttr() { const a = terrain.geometry.attributes.aVis; a.array.set(VIS); a.needsUpdate = true; }

/* ---------- Árboles y matorrales (por trozos, para que la cámara descarte lo que no ve) ---------- */
function jitterGeo(g, amt, seed) {
  const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); const n = 1 + (vn(x * 2.1 + seed, z * 2.1 + y * 1.7) - .5) * amt; p.setXYZ(i, x * n, y * n, z * n); }
  g.computeVertexNormals(); return g;
}
function merge(parts) {
  let n = 0; for (const [g] of parts) n += g.index ? g.index.count : g.attributes.position.count;
  const P = new Float32Array(n * 3), Nn = new Float32Array(n * 3), U = new Float32Array(n * 2), Cc = new Float32Array(n * 3); let o = 0;
  for (const [g0, col] of parts) {
    const g = g0.index ? g0.toNonIndexed() : g0, p = g.attributes.position, nn = g.attributes.normal, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++, o++) { P.set([p.getX(i), p.getY(i), p.getZ(i)], o * 3); Nn.set([nn.getX(i), nn.getY(i), nn.getZ(i)], o * 3); U.set(uv ? [uv.getX(i), uv.getY(i)] : [0, 0], o * 2); Cc.set([col.r, col.g, col.b], o * 3); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(Nn, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setAttribute('color', new THREE.BufferAttribute(Cc, 3)); return g;
}
const trunkCol = C('#4a3a2a');
const oakGeo = (() => {
  const a = jitterGeo(new THREE.IcosahedronGeometry(1, 1), .45, 1); a.scale(1, .78, 1); a.translate(0, 1.55, 0);
  const b = jitterGeo(new THREE.IcosahedronGeometry(.62, 1), .5, 4); b.translate(.55, 1.95, .2);
  const t = new THREE.CylinderGeometry(.07, .11, 1.2, 5); t.translate(0, .6, 0);
  return merge([[a, C('#5b6a3c')], [b, C('#66743f')], [t, trunkCol]]);
})();
const pineGeo = (() => {
  const a = jitterGeo(new THREE.ConeGeometry(.55, 1.4, 7), .3, 2); a.translate(0, 1.1, 0);
  const b = jitterGeo(new THREE.ConeGeometry(.42, 1.1, 7), .3, 5); b.translate(0, 1.75, 0);
  const t = new THREE.CylinderGeometry(.05, .08, .9, 5); t.translate(0, .45, 0);
  return merge([[a, C('#3d4b30')], [b, C('#46553a')], [t, trunkCol]]);
})();
const bushGeo = (() => { const a = jitterGeo(new THREE.IcosahedronGeometry(1, 0), .5, 3); a.scale(1, .6, 1); a.translate(0, .35, 0); return merge([[a, C('#7d7448')]]); })();
const vegMat = patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95, map: leafTex, envMapIntensity: .7 }), false);
const vegGroup = new THREE.Group(); scene.add(vegGroup);
function buildVegetation() {
  vegGroup.clear();
  const CH = 1000, R = 4600, chunks = new Map(), dummy = new THREE.Object3D();
  const add = (kind, x, z, s, ry, col) => { const key = kind + ':' + Math.floor(x / CH) + ',' + Math.floor(z / CH); let a = chunks.get(key); if (!a) chunks.set(key, a = { kind, list: [] }); a.list.push([x, z, s, ry, col]); };
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let n = 0; n < 90000; n++) {
    const x = (rnd() * 2 - 1) * R, z = (rnd() * 2 - 1) * R + STRIP.z;
    const near = Math.exp(-(((z - canyonZ(x)) / 1400) ** 2)) * .7 + .3;
    if (rnd() > near) continue;
    if (stripMask(x, z, 40) > .02) continue;
    const h = groundH(x, z), ny = groundN(x, z).y, slope = 1 - ny;
    if (slope > .42) continue;
    const f = fbm(x / 650, z / 650, 4) + (fbm(x / 160 + 9, z / 160, 3) - .5) * .25;
    const v = .55 + .45 * visAt(x, z), tint = .8 + rnd() * .35;
    const col = new THREE.Color(v * tint, v * tint * (.95 + rnd() * .1), v * tint * .95);
    if (f > .46 && h < 1250) {
      const pine = h > 650 || rnd() < .2;
      add(pine ? 'p' : 'o', x, z, pine ? 6 + rnd() * 5 : 3.6 + rnd() * 2.6, rnd() * 6.3, col);
    } else if (rnd() < .45) add('b', x, z, .9 + rnd() * 1.6, rnd() * 6.3, col);
  }
  for (const { kind, list } of chunks.values()) {
    const geo = kind === 'o' ? oakGeo : kind === 'p' ? pineGeo : bushGeo;
    const m = new THREE.InstancedMesh(geo, vegMat, list.length);
    list.forEach(([x, z, s, ry, col], i) => {
      dummy.position.set(x, groundH(x, z) - .15, z); dummy.rotation.set(0, ry, 0); dummy.scale.setScalar(s); dummy.updateMatrix();
      m.setMatrixAt(i, dummy.matrix); m.setColorAt(i, col);
    });
    m.computeBoundingSphere(); m.castShadow = kind !== 'b'; m.receiveShadow = true; vegGroup.add(m);
  }
}

/* ---------- Pista, cerca, galera, manga de viento ---------- */
function buildStrip() {
  const tex = canvasTex(256, 2048, (g, w, h) => {
    const im = g.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const u = x / w, e = Math.min(u, 1 - u);
      const tr = Math.exp(-(((u - .36) / .045) ** 2)) + Math.exp(-(((u - .64) / .045) ** 2));
      const n = fbm(x / 9, y / 9, 4), n2 = fbm(x / 40 + 3, y / 40, 3);
      let r = 176 - tr * 28 + (n - .5) * 60 + (n2 - .5) * 30, gg = r * .82, b = r * .62;
      const k = (y * w + x) * 4; im.data[k] = r; im.data[k + 1] = gg; im.data[k + 2] = b;
      im.data[k + 3] = 255 * smooth(0, .22, e + (n2 - .5) * .12);
    }
    g.putImageData(im, 0, 0);
    for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(70,55,40,${Math.random() * .5})`; g.beginPath(); g.arc(Math.random() * w, Math.random() * h, 1 + Math.random() * 3, 0, 7); g.fill(); }
  });
  tex.wrapS = THREE.ClampToEdgeWrapping;
  const W = STRIP.W + 16, g = new THREE.PlaneGeometry(W, STRIP.L + 60, 4, 40); g.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(g, patch(new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 1, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, envMapIntensity: .6 }), false));
  m.position.set(STRIP.x, STRIP.h + .05, STRIP.z); m.rotation.y = -STRIP.a + Math.PI / 2; m.receiveShadow = true; m.renderOrder = 1; scene.add(m);
  // Cerca de palos chuecos con alambre.
  const posts = [], wires = [];
  for (const side of [-1, 1]) for (let u = -STRIP.L / 2; u <= STRIP.L / 2; u += 3.2) {
    const v = side * (STRIP.W / 2 + 9 + Math.sin(u * .05) * 1.5);
    const x = STRIP.x + u * STRIP.dx - v * STRIP.dz, z = STRIP.z + u * STRIP.dz + v * STRIP.dx;
    const hgt = 1.15 + h2(u * 10 | 0, side) * .4; posts.push([x, z, hgt, (h2(u | 0, 3) - .5) * .25]);
    if (posts.length > 1 && Math.abs(u + STRIP.L / 2) > 1) { const [px, pz] = posts[posts.length - 2]; const gh = groundH(x, z); for (const hh of [.55, 1.0]) wires.push(px, groundH(px, pz) + hh, pz, x, gh + hh, z); }
  }
  const pm = new THREE.InstancedMesh(new THREE.BoxGeometry(.09, 1, .09), patch(new THREE.MeshStandardMaterial({ color: '#5c4a38', roughness: 1 }), false), posts.length);
  const d = new THREE.Object3D(); posts.forEach(([x, z, h, t], i) => { d.position.set(x, groundH(x, z) + h / 2 - .05, z); d.rotation.set(t, 0, t * .7); d.scale.set(1, h, 1); d.updateMatrix(); pm.setMatrixAt(i, d.matrix); });
  pm.castShadow = true; scene.add(pm);
  const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(wires, 3));
  scene.add(new THREE.LineSegments(wg, new THREE.LineBasicMaterial({ color: '#2b241d', transparent: true, opacity: .55 })));
  // Galera de lámina y tambos.
  const at = (u, v) => [STRIP.x + u * STRIP.dx - v * STRIP.dz, STRIP.z + u * STRIP.dz + v * STRIP.dx];
  const shed = new THREE.Group();
  const wall = patch(new THREE.MeshStandardMaterial({ color: '#b9a98d', roughness: .95 }), false);
  const roof = patch(new THREE.MeshStandardMaterial({ color: '#8d8a85', roughness: .45, metalness: .6 }), false);
  const b1 = new THREE.Mesh(new THREE.BoxGeometry(9, 3.4, 7), wall); b1.position.y = 1.7;
  const r1 = new THREE.Mesh(new THREE.BoxGeometry(10, .12, 8.2), roof); r1.position.y = 3.55; r1.rotation.z = .08;
  const door = new THREE.Mesh(new THREE.BoxGeometry(4.5, 2.8, .1), patch(new THREE.MeshStandardMaterial({ color: '#2e2a25', roughness: 1 }), false)); door.position.set(0, 1.4, 3.52);
  shed.add(b1, r1, door);
  const barrelM = patch(new THREE.MeshStandardMaterial({ color: '#2f5878', roughness: .55, metalness: .3 }), false);
  for (let i = 0; i < 5; i++) { const bb = new THREE.Mesh(new THREE.CylinderGeometry(.3, .3, .9, 14), barrelM); bb.position.set(5.4 + (i % 3) * .66, .45, 2 - (i / 3 | 0) * .7); shed.add(bb); }
  shed.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; } });
  const [sx, sz] = at(-STRIP.L / 2 + 70, -STRIP.W / 2 - 26); shed.position.set(sx, groundH(sx, sz) - .1, sz); shed.rotation.y = -STRIP.a; scene.add(shed);
  // Manga de viento.
  const ws = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(.05, .06, 6, 6), roof); pole.position.y = 3;
  const sock = new THREE.Mesh(new THREE.CylinderGeometry(.35, .14, 2.2, 14, 1, true), patch(new THREE.MeshStandardMaterial({ color: '#e0641e', roughness: .9, side: THREE.DoubleSide }), false));
  sock.rotation.z = Math.PI / 2 - .15; sock.position.set(1.15, 5.8, 0); ws.add(pole, sock); ws.traverse(o => { if (o.isMesh) o.castShadow = true; });
  const [wx, wz] = at(-STRIP.L / 2 + 140, STRIP.W / 2 + 20); ws.position.set(wx, groundH(wx, wz), wz); ws.rotation.y = 2.2; scene.add(ws);
}

/* ============================ AVIONETA "LA GOLONDRINA" ============================ */
// Nariz hacia -Z, origen = punto de contacto de las ruedas.
const plane = new THREE.Group(); scene.add(plane);
const exterior = new THREE.Group(); plane.add(exterior);
const cockpit = new THREE.Group(); plane.add(cockpit);
const AX = 1.35; // altura del eje del fuselaje
function cyl(a, b, r, mat) { const d = new THREE.Vector3().subVectors(b, a), m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), 8), mat); m.position.copy(a).addScaledVector(d, .5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); return m; }
function airfoil(chord, span, t) {
  const s = new THREE.Shape(), n = 18, pts = [];
  for (let i = 0; i <= n; i++) { const x = 1 - Math.cos(i / n * Math.PI / 2 * 2) ; const xx = (1 - Math.cos(i / n * Math.PI)) / 2; const yt = 5 * t * (0.2969 * Math.sqrt(xx) - 0.126 * xx - 0.3516 * xx * xx + 0.2843 * xx ** 3 - 0.1036 * xx ** 4); pts.push([xx, yt]); }
  s.moveTo(0, 0); for (const [x, y] of pts) s.lineTo(x * chord, y * chord + .02 * chord * Math.sin(x * Math.PI)); for (let i = pts.length - 1; i >= 0; i--) { const [x, y] = pts[i]; s.lineTo(x * chord, -y * chord * .55); }
  const g = new THREE.ExtrudeGeometry(s, { depth: span, bevelEnabled: false, curveSegments: 1 }); g.rotateY(-Math.PI / 2); return g; // envergadura en -X
}
function buildPlane() {
  const skin = canvasTex(1024, 512, (g, w, h) => {
    g.fillStyle = '#f1eee6'; g.fillRect(0, 0, w, h);
    const grd = g.createLinearGradient(0, 0, w, 0); // ligera suciedad abajo
    grd.addColorStop(0, 'rgba(120,100,70,.25)'); grd.addColorStop(.12, 'rgba(120,100,70,0)'); grd.addColorStop(.88, 'rgba(120,100,70,0)'); grd.addColorStop(1, 'rgba(120,100,70,.25)');
    g.fillStyle = grd; g.fillRect(0, 0, w, h);
    for (const [a, b, c] of [[.165, .215, '#9c2a22'], [.223, .233, '#c8a15a'], [.785, .835, '#9c2a22'], [.767, .777, '#c8a15a']]) { g.fillStyle = c; g.fillRect(a * w, 0, (b - a) * w, h * .94); }
    g.fillStyle = '#1b2026'; // ventanas
    const win = (u0, u1, v0, v1) => { g.beginPath(); g.roundRect(u0 * w, (1 - v1) * h, (u1 - u0) * w, (v1 - v0) * h, 18); g.fill(); };
    win(.28, .4, .3, .4); win(.28, .4, .41, .5); win(.6, .72, .3, .4); win(.6, .72, .41, .5);
    g.strokeStyle = 'rgba(60,60,60,.35)'; g.lineWidth = 2; for (const v of [.2, .52, .7]) { g.beginPath(); g.moveTo(0, (1 - v) * h); g.lineTo(w, (1 - v) * h); g.stroke(); }
  });
  const body = new THREE.MeshStandardMaterial({ map: skin, roughness: .38, metalness: .15 });
  const white = new THREE.MeshStandardMaterial({ color: '#f1eee6', roughness: .4, metalness: .15 });
  const red = new THREE.MeshStandardMaterial({ color: '#9c2a22', roughness: .4, metalness: .15 });
  const dark = new THREE.MeshStandardMaterial({ color: '#222', roughness: .7, metalness: .3 });
  const rubber = new THREE.MeshStandardMaterial({ color: '#1c1a18', roughness: .95 });
  const metal = new THREE.MeshStandardMaterial({ color: '#b7b9bb', roughness: .3, metalness: .85 });
  const glass = new THREE.MeshStandardMaterial({ color: '#1d2a36', roughness: .04, metalness: .1, envMapIntensity: 1.6 });
  [body, white, red, dark, rubber, metal, glass].forEach(m => patch(m, false));
  // Fuselaje (torneado) — perfil: [radio, z]
  const prof = [[0.05, -3.55], [0.36, -3.5], [0.5, -3.2], [0.56, -2.6], [0.6, -1.9], [0.64, -1.2], [0.64, -0.2], [0.6, 0.6], [0.48, 1.6], [0.34, 2.8], [0.2, 4.0], [0.12, 4.9], [0.03, 5.0]];
  const fg = new THREE.LatheGeometry(prof.map(([r, z]) => new THREE.Vector2(r, z)), 28); fg.rotateX(Math.PI / 2); fg.scale(.92, 1.12, 1);
  const fus = new THREE.Mesh(fg, body); fus.position.y = AX; exterior.add(fus);
  // Parabrisas
  const ws = new THREE.Mesh(new THREE.CylinderGeometry(.6, .62, .8, 20, 1, true, -1.15, 2.3), glass);
  ws.rotation.x = -1.05; ws.position.set(0, AX + .42, -1.05); exterior.add(ws);
  // Ala alta con puntas rojas
  const WY = AX + .64 * 1.12 + .06;
  const wing = new THREE.Mesh(airfoil(1.62, 9.6, .14), white); wing.position.set(4.8, WY, -.95); exterior.add(wing);
  for (const s of [-1, 1]) { const tip = new THREE.Mesh(airfoil(1.62, .7, .14), red); tip.position.set(s > 0 ? 5.5 : -4.8, WY, -.95); exterior.add(tip); }
  // Montantes
  for (const s of [-1, 1]) exterior.add(cyl(new THREE.Vector3(s * .52, AX - .45, -.45), new THREE.Vector3(s * 2.7, WY - .02, -.35), .035, metal));
  // Cola
  const hs = new THREE.Mesh(airfoil(.95, 3.6, .1), white); hs.position.set(1.8, AX + .18, 3.95); exterior.add(hs);
  const fin = new THREE.Shape(); fin.moveTo(3.55, 0); fin.lineTo(4.95, 0); fin.lineTo(5.05, 1.55); fin.lineTo(4.55, 1.62); fin.lineTo(4.1, .55); fin.lineTo(3.55, .15);
  const fing = new THREE.ExtrudeGeometry(fin, { depth: .08, bevelEnabled: false }); fing.rotateY(-Math.PI / 2);
  const finm = new THREE.Mesh(fing, red); finm.position.set(.04, AX + .12, 0); exterior.add(finm);
  // Tren de aterrizaje con llantas gordas para tierra
  const tire = new THREE.TorusGeometry(.25, .17, 10, 20); tire.rotateY(Math.PI / 2);
  for (const s of [-1, 1]) {
    exterior.add(cyl(new THREE.Vector3(s * .45, AX - .5, .15), new THREE.Vector3(s * 1.25, .42, .2), .05, metal));
    const t = new THREE.Mesh(tire, rubber); t.position.set(s * 1.27, .42, .2); exterior.add(t);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(.13, .13, .22, 12), metal); hub.rotation.z = Math.PI / 2; hub.position.copy(t.position); exterior.add(hub);
  }
  exterior.add(cyl(new THREE.Vector3(0, AX - .4, -2.55), new THREE.Vector3(0, .32, -2.7), .05, metal));
  const nt = new THREE.Mesh(new THREE.TorusGeometry(.18, .13, 10, 18).rotateY(Math.PI / 2), rubber); nt.position.set(0, .32, -2.7); exterior.add(nt);
  // Hélice
  const spin = new THREE.Mesh(new THREE.ConeGeometry(.2, .45, 18).rotateX(-Math.PI / 2), red); spin.position.set(0, AX, -3.75); exterior.add(spin);
  const prop = new THREE.Group(); prop.position.set(0, AX, -3.62);
  for (const a of [0, Math.PI]) { const bl = new THREE.Mesh(new THREE.BoxGeometry(.13, .95, .035), dark); bl.position.y = .5; const pv = new THREE.Group(); pv.rotation.z = a; pv.add(bl); bl.rotation.y = .35; prop.add(pv); }
  const disc = new THREE.Mesh(new THREE.CircleGeometry(1.02, 40), new THREE.MeshBasicMaterial({ color: '#cfc8bb', transparent: true, opacity: 0, depthWrite: false }));
  prop.add(disc); exterior.add(prop); plane.userData.prop = prop; plane.userData.disc = disc;
  exterior.traverse(o => { if (o.isMesh && o !== disc) { o.castShadow = true; o.receiveShadow = true; } });
  plane.userData.hideInCockpit = [fus, ws];
  buildCockpit(dark, metal);
}
function buildCockpit(dark, metal) {
  const beige = patch(new THREE.MeshStandardMaterial({ color: '#6f6656', roughness: .9 }), false);
  const panelTex = canvasTex(1024, 256, (g, w, h) => {
    g.fillStyle = '#26282a'; g.fillRect(0, 0, w, h);
    const dial = (cx, cy, r, label, ticks) => {
      g.fillStyle = '#0c0d0e'; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill();
      g.strokeStyle = '#6d6f72'; g.lineWidth = 5; g.stroke();
      g.strokeStyle = '#e8e4da'; g.lineWidth = 2;
      for (let i = 0; i < ticks; i++) { const a = -Math.PI * 1.25 + i / (ticks - 1) * Math.PI * 1.5 + Math.PI / 2; g.beginPath(); g.moveTo(cx + Math.cos(a) * r * .78, cy + Math.sin(a) * r * .78); g.lineTo(cx + Math.cos(a) * r * .92, cy + Math.sin(a) * r * .92); g.stroke(); }
      g.fillStyle = '#d9d4c8'; g.font = '600 15px Helvetica,Arial'; g.textAlign = 'center'; g.fillText(label, cx, cy + r * .55);
    };
    const D = [[150, 'KM/H', 13], [300, 'ALT', 11], [450, '', 0], [600, 'RPM', 9], [750, 'GAS', 5], [900, 'ACEITE', 5]];
    D.forEach(([x, l, t]) => dial(x, 128, 62, l, t));
    // horizonte artificial
    g.save(); g.beginPath(); g.arc(450, 128, 58, 0, 7); g.clip(); g.fillStyle = '#3d6c9c'; g.fillRect(380, 60, 140, 68); g.fillStyle = '#6a4a2c'; g.fillRect(380, 128, 140, 70); g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.moveTo(400, 128); g.lineTo(500, 128); g.stroke(); g.restore();
    g.fillStyle = '#e0a020'; g.fillRect(425, 126, 50, 4);
  });
  const dash = new THREE.Group(); dash.position.set(0, AX + .26, -1.3); cockpit.add(dash);
  const db = new THREE.Mesh(new THREE.BoxGeometry(1.18, .34, .32), dark); db.position.z = -.12; dash.add(db);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(1.1, .275), patch(new THREE.MeshStandardMaterial({ map: panelTex, roughness: .6 }), false)); face.position.z = .045; dash.add(face);
  const glare = new THREE.Mesh(new THREE.BoxGeometry(1.2, .05, .42), patch(new THREE.MeshStandardMaterial({ color: '#141516', roughness: .95 }), false)); glare.position.set(0, .19, -.06); dash.add(glare);
  const needleM = new THREE.MeshBasicMaterial({ color: '#f4efe0' });
  const needles = [150, 300, 600].map(px => { const n = new THREE.Mesh(new THREE.PlaneGeometry(.006, .05).translate(0, .022, 0), needleM); n.position.set((px / 1024 - .5) * 1.1, 0, .047); dash.add(n); return n; });
  plane.userData.needles = needles;
  for (const s of [-1, 1]) {
    // poste del parabrisas, puerta, techo
    cockpit.add(cyl(new THREE.Vector3(s * .5, AX + .38, -1.38), new THREE.Vector3(s * .44, AX + .8, -.72), .03, beige));
    cockpit.add(cyl(new THREE.Vector3(s * .56, AX - .1, -.7), new THREE.Vector3(s * .5, AX + .8, -.68), .035, beige));
    const door = new THREE.Mesh(new THREE.BoxGeometry(.04, .55, 1.6), beige); door.position.set(s * .6, AX - .05, -.2); cockpit.add(door);
    // volante
    const yk = new THREE.Group(); yk.position.set(s * .27, AX + .1, -1.05);
    const hb = new THREE.Mesh(new THREE.TorusGeometry(.12, .018, 8, 16, Math.PI), dark); hb.rotation.z = Math.PI; yk.add(hb);
    yk.add(cyl(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0, -.28), .015, metal)); cockpit.add(yk);
  }
  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.1, .04, 1.5), beige); roof.position.set(0, AX + .82, -.05); cockpit.add(roof);
  const compass = new THREE.Mesh(new THREE.BoxGeometry(.08, .07, .08), dark); compass.position.set(0, AX + .76, -.75); cockpit.add(compass);
  cockpit.visible = false;
}

/* ============================ POLVO ============================ */
const DUSTN = 420;
const dustGeo = new THREE.BufferGeometry();
const dPos = new Float32Array(DUSTN * 3), dAge = new Float32Array(DUSTN).fill(9), dVel = new Float32Array(DUSTN * 3), dSize = new Float32Array(DUSTN);
dustGeo.setAttribute('position', new THREE.BufferAttribute(dPos, 3)); dustGeo.setAttribute('aAge', new THREE.BufferAttribute(dAge, 1)); dustGeo.setAttribute('aSize', new THREE.BufferAttribute(dSize, 1));
const dustMat = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false,
  uniforms: { uCol: { value: C('#b89a76') }, uLight: { value: 1 }, uScale: { value: 400 } },
  vertexShader: `attribute float aAge; attribute float aSize; varying float vA; uniform float uScale;
    void main(){ vA = aAge; vec4 mv = modelViewMatrix * vec4(position,1.0); gl_Position = projectionMatrix * mv;
      gl_PointSize = aAge > 3.0 ? 0.0 : aSize * (1.0 + aAge * 2.2) * uScale / -mv.z; }`,
  fragmentShader: `varying float vA; uniform vec3 uCol; uniform float uLight;
    void main(){ vec2 c = gl_PointCoord - 0.5; float d = length(c); if (d > 0.5) discard;
      float a = smoothstep(0.5, 0.0, d) * clamp(1.0 - vA / 3.0, 0.0, 1.0) * 0.32;
      gl_FragColor = vec4(uCol * uLight, a); }`
});
const dust = new THREE.Points(dustGeo, dustMat); dust.frustumCulled = false; scene.add(dust);
let dustI = 0;
function puff(x, y, z, vx, vy, vz, s) { const i = dustI++ % DUSTN; dPos[i * 3] = x; dPos[i * 3 + 1] = y; dPos[i * 3 + 2] = z; dVel[i * 3] = vx; dVel[i * 3 + 1] = vy; dVel[i * 3 + 2] = vz; dAge[i] = 0; dSize[i] = s; }
function dustTick(dt) {
  for (let i = 0; i < DUSTN; i++) { if (dAge[i] > 3) continue; dAge[i] += dt; const k = Math.exp(-dt * 1.4); dVel[i * 3] *= k; dVel[i * 3 + 1] = dVel[i * 3 + 1] * k + .4 * dt; dVel[i * 3 + 2] *= k; dPos[i * 3] += dVel[i * 3] * dt; dPos[i * 3 + 1] += dVel[i * 3 + 1] * dt; dPos[i * 3 + 2] += dVel[i * 3 + 2] * dt; }
  dustGeo.attributes.position.needsUpdate = dustGeo.attributes.aAge.needsUpdate = dustGeo.attributes.aSize.needsUpdate = true;
}

/* ============================ POST (cine) ============================ */
const rtType = renderer.capabilities.isWebGL2 ? THREE.HalfFloatType : THREE.UnsignedByteType;
const rt = new THREE.WebGLRenderTarget(4, 4, { type: rtType, samples: renderer.capabilities.isWebGL2 ? 4 : 0 });
const post = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
  uniforms: { tScene: { value: rt.texture }, uExp: { value: 1 }, uTime: { value: 0 }, uRes: { value: new THREE.Vector2() }, uSunScr: { value: new THREE.Vector3() }, uSunCol: { value: new THREE.Color() } },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
  fragmentShader: `varying vec2 vUv; uniform sampler2D tScene; uniform float uExp, uTime; uniform vec2 uRes; uniform vec3 uSunScr, uSunCol;
    vec3 aces(vec3 x){ return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14), 0.0, 1.0); }
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
    vec3 toSRGB(vec3 c){ return mix(c * 12.92, 1.055 * pow(c, vec3(1.0/2.4)) - 0.055, step(0.0031308, c)); }
    void main(){
      vec3 c = texture2D(tScene, vUv).rgb;
      // destello suave del sol (si está en pantalla)
      if (uSunScr.z > 0.0) { vec2 d = (vUv - uSunScr.xy) * vec2(uRes.x / uRes.y, 1.0); float g = exp(-dot(d, d) * 9.0) * 0.35 + exp(-dot(d, d) * 70.0) * 0.6; c += uSunCol * g * uSunScr.z; }
      c *= uExp;
      c = aces(c);
      float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
      c = mix(c * vec3(0.94, 0.99, 1.06), c * vec3(1.05, 1.0, 0.9), smoothstep(0.15, 0.75, l)); // sombras frías, luces cálidas
      c = mix(vec3(l), c, 0.9);
      vec2 q = vUv - 0.5; c *= 1.0 - dot(q, q) * 0.55;               // viñeta
      c = toSRGB(c);
      c += (h(vUv * uRes + fract(uTime) * 91.7) - 0.5) * 0.035;      // grano de película
      gl_FragColor = vec4(c, 1.0);
    }`,
  depthTest: false, depthWrite: false
}));
const postScene = new THREE.Scene(); postScene.add(post);
const postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
function resize() {
  renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  const pr = renderer.getPixelRatio(); rt.setSize(Math.floor(innerWidth * pr), Math.floor(innerHeight * pr));
  post.material.uniforms.uRes.value.set(innerWidth * pr, innerHeight * pr); dustMat.uniforms.uScale.value = innerHeight * pr * .9;
}
addEventListener('resize', resize);

/* ============================ APLICAR ESTILO ============================ */
function applyPreset(p, rebake = true) {
  preset = p; setSunDir(p);
  FU.uFogCol.value.copy(p.fog); FU.uFogSun.value.copy(p.fogSun); FU.uFogDens.value = p.dens;
  skyU.uZen.value.copy(p.zen); skyU.uSunCol.value.copy(p.sun).multiplyScalar(p.sunI * .35); skyU.uCLit.value.copy(p.cLit); skyU.uCDark.value.copy(p.cDark); skyU.uCover.value = p.cover;
  sun.color.copy(p.sun); sun.intensity = p.sunI;
  post.material.uniforms.uExp.value = p.exp; post.material.uniforms.uSunCol.value.copy(p.sun).multiplyScalar(p.sunI * .12);
  dustMat.uniforms.uCol.value.copy(C('#b89a76')).lerp(p.sun, .25); dustMat.uniforms.uLight.value = .55 + p.sunI * .1;
  if (envRT) envRT.dispose(); envRT = pmrem.fromScene(envScene, 0.04); scene.environment = envRT.texture;
  for (const m of [terrainMat, vegMat]) m.envMapIntensity = p.env * .8;
  if (rebake && terrain) { bakeVis(); updateVisAttr(); buildVegetation(); }
}

/* ============================ VUELO ============================ */
const S = { pos: new THREE.Vector3(), yaw: 0, pitch: 0, roll: 0, V: 0, vs: 0, thr: 0, ground: true, crashed: 0, prop: 0, cam: 0, gpitch: 0 };
const IN = { p: 0, r: 0, brake: 0, kp: 0, kr: 0, tp: 0, tr: 0, tActive: false };
function resetPlane() {
  const u = -STRIP.L / 2 + 25;
  S.pos.set(STRIP.x + u * STRIP.dx, STRIP.h, STRIP.z + u * STRIP.dz);
  S.yaw = Math.atan2(-STRIP.dx, -STRIP.dz); S.pitch = 0; S.roll = 0; S.V = 0; S.vs = 0; S.thr = 0; S.ground = true; S.crashed = 0;
  camPos.copy(S.pos).add(new THREE.Vector3(Math.sin(S.yaw) * 16, 5, Math.cos(S.yaw) * 16));
  say('Sube el motor para despegar', 4);
}
const fwd = new THREE.Vector3(), upv = new THREE.Vector3(), tmpQ = new THREE.Quaternion();
function flight(dt) {
  if (S.crashed > 0) { S.crashed -= dt; if (S.crashed <= 0) resetPlane(); return; }
  const kb = 1 - Math.exp(-dt * 6);
  IN.p = lerp(IN.p, IN.tActive ? IN.tp : IN.kp, kb); IN.r = lerp(IN.r, IN.tActive ? IN.tr : IN.kr, kb);
  const V = S.V, eff = clamp((V - 6) / 22, 0, 1);
  const lift = Math.min(1, (V / 25) ** 2);
  if (!S.ground) {
    S.roll += (IN.r * 1.15 * eff - (Math.abs(IN.r) < .05 ? S.roll * .7 : 0)) * dt;
    S.roll = clamp(S.roll, -1.05, 1.05);
    S.pitch += (IN.p * .6 * eff * Math.cos(S.roll) - (1 - lift) * .45 - (Math.abs(IN.p) < .05 ? S.pitch * .12 : 0)) * dt;
    S.pitch = clamp(S.pitch, -.7, .55);
    const agl0 = S.pos.y - groundH(S.pos.x, S.pos.z);
    if (agl0 < 14 && IN.p < .3) { S.pitch = lerp(S.pitch, Math.max(S.pitch, -.04 + (14 - agl0) * .004), 1 - Math.exp(-dt * 2.5)); S.roll = lerp(S.roll, 0, 1 - Math.exp(-dt * 1.5)); }
    S.yaw -= Math.tan(S.roll) * 9.8 / Math.max(V, 18) * dt * .9;
    const target = -(1 - lift * (.55 + .45 * Math.cos(S.roll))) * 22;
    S.vs += (target - S.vs) * dt * 1.3;
  } else {
    S.roll = lerp(S.roll, 0, 1 - Math.exp(-dt * 8));
    S.yaw -= IN.r * .55 * Math.min(1, V / 8) * dt;
    if (IN.p > .1 && V > 21) S.pitch += IN.p * .5 * dt; else S.pitch = lerp(S.pitch, 0, 1 - Math.exp(-dt * 4));
    S.pitch = clamp(S.pitch, -.02, .2); S.vs = 0;
  }
  const thrust = S.thr * 4.4, drag = .00128 * V * V + (S.ground ? .25 + IN.brake * 4.5 : 0);
  S.V = Math.max(0, V + (thrust - drag - 9.8 * Math.sin(S.pitch)) * dt);
  fwd.set(-Math.sin(S.yaw) * Math.cos(S.pitch), Math.sin(S.pitch), -Math.cos(S.yaw) * Math.cos(S.pitch));
  S.pos.addScaledVector(fwd, S.V * dt); S.pos.y += S.vs * dt;
  const gh = groundH(S.pos.x, S.pos.z);
  if (S.pos.y <= gh) {
    const sink = -(fwd.y * S.V + S.vs), n = groundN(S.pos.x, S.pos.z);
    if (!S.ground && (sink > 8.5 || Math.abs(S.roll) > .45 || S.pitch < -.22 || n.y < .92)) return crash();
    if (S.ground && S.V > 12 && n.y < .9) return crash();
    if (!S.ground) { for (let k = 0; k < 16; k++) puff(S.pos.x + (Math.random() - .5) * 4, gh + .3, S.pos.z + (Math.random() - .5) * 4, (Math.random() - .5) * 5, 1 + Math.random() * 2, (Math.random() - .5) * 5, 2.2); say(sink < 2.5 ? 'Aterrizaje de seda' : 'Aterrizaste', 2.5); }
    S.pos.y = gh; S.ground = true;
  } else if (S.pos.y > gh + .4) S.ground = false;
  if (Math.abs(S.pos.x) > HALF - 600 || Math.abs(S.pos.z) > HALF - 600) say('Regresa a la sierra', 1);
  // Polvo al rodar
  if (S.ground && S.V > 3) {
    const n = Math.min(3, S.V / 8); for (let k = 0; k < n; k++) { const s = Math.random() < .5 ? -1 : 1; const ox = Math.cos(S.yaw) * s * 1.27, oz = -Math.sin(S.yaw) * s * 1.27; puff(S.pos.x + ox - fwd.x * .3, S.pos.y + .15, S.pos.z + oz - fwd.z * .3, -fwd.x * S.V * .15 + (Math.random() - .5) * 2, .6 + Math.random(), -fwd.z * S.V * .15 + (Math.random() - .5) * 2, .9 + S.V * .03); }
  } else if (S.pos.y - gh < 8 && S.thr > .4) { if (Math.random() < .5) puff(S.pos.x, gh + .2, S.pos.z, (Math.random() - .5) * 6, .5, (Math.random() - .5) * 6, 1.6); }
  plane.position.copy(S.pos); plane.rotation.set(S.pitch, S.yaw, -S.roll, 'YXZ');
  S.prop += (S.thr * 55 + 8) * dt; plane.userData.prop.rotation.z = S.prop;
  plane.userData.disc.material.opacity = S.cam === 1 ? clamp(S.thr * .05, 0, .04) : clamp(S.thr * .22, 0, .18);
  const nd = plane.userData.needles; nd[0].rotation.z = -clamp(S.V * 3.6 / 300, 0, 1) * 4.7 + 2.35; nd[1].rotation.z = -((S.pos.y % 1000) / 1000) * 6.283; nd[2].rotation.z = -(.15 + S.thr * .8) * 4.7 + 2.35;
}
function crash() {
  S.crashed = 3.2; S.V = 0; say('¡Te estrellaste! Volviendo a la pista…', 3);
  for (let k = 0; k < 60; k++) puff(S.pos.x + (Math.random() - .5) * 6, S.pos.y + Math.random() * 2, S.pos.z + (Math.random() - .5) * 6, (Math.random() - .5) * 12, 2 + Math.random() * 6, (Math.random() - .5) * 12, 3.5);
  shake = 1;
}

/* ============================ CÁMARA ============================ */
const camPos = new THREE.Vector3(), look = new THREE.Vector3();
let shake = 0;
function updateCamera(dt) {
  const cock = S.cam === 1;
  cockpit.visible = cock; plane.userData.hideInCockpit.forEach(m => m.visible = !cock);
  if (cock) {
    camera.near = .05; camera.fov = 70;
    plane.updateMatrixWorld(); camera.position.set(0, AX + .55, -.42).applyMatrix4(plane.matrixWorld);
    camera.quaternion.copy(plane.quaternion).multiply(tmpQ.setFromAxisAngle(tmpV.set(1, 0, 0), -.1));
  } else {
    camera.near = .3; camera.fov = 58;
    const back = 15 + S.V * .05, hgt = 4.2;
    const dx = Math.sin(S.yaw), dz = Math.cos(S.yaw);
    const want = tmpV.set(S.pos.x + dx * back, S.pos.y + hgt + Math.sin(S.pitch) * -6, S.pos.z + dz * back);
    camPos.lerp(want, 1 - Math.exp(-dt * (S.ground ? 5 : 3.2)));
    camPos.y = Math.max(camPos.y, groundH(camPos.x, camPos.z) + 1.6);
    camera.position.copy(camPos);
    look.set(S.pos.x - dx * 12, S.pos.y + 1.6 + Math.sin(S.pitch) * 8, S.pos.z - dz * 12);
    camera.lookAt(look);
    camera.rotateZ(-S.roll * .25);
  }
  const rumble = (S.ground ? Math.min(1, S.V / 30) * .03 : 0) + shake * .4; shake = Math.max(0, shake - dt);
  if (rumble > 0) { camera.rotateX((Math.random() - .5) * rumble * .3); camera.rotateY((Math.random() - .5) * rumble * .3); }
  camera.updateProjectionMatrix();
}

/* ============================ HUD Y MENSAJES ============================ */
let msgT = 0;
function say(t, s) { const m = $('#msg'); if (m.textContent !== t) m.textContent = t; m.style.opacity = 1; msgT = s; }
const CARD = ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO'];
function hud(dt) {
  let hd = (-THREE.MathUtils.radToDeg(S.yaw) % 360 + 360) % 360; // 0 = -Z (norte)
  $('#hdg').innerHTML = CARD[Math.round(hd / 45) % 8] + '<b>' + String(Math.round(hd) % 360).padStart(3, '0') + '°</b>';
  $('#spd').textContent = Math.round(S.V * 3.6);
  $('#alt').textContent = Math.round(S.pos.y).toLocaleString('es-MX');
  $('#agl').textContent = 'SOBRE EL SUELO ' + Math.max(0, Math.round(S.pos.y - groundH(S.pos.x, S.pos.z))) + ' M';
  $('#thr i').style.height = 'calc(' + (S.thr * 100) + '% - 8px * ' + S.thr + ')';
  $('#warn').style.opacity = !S.ground && S.V < 23 && !S.crashed ? (Math.sin(performance.now() / 120) > 0 ? 1 : .2) : 0;
  if (msgT > 0) { msgT -= dt; if (msgT <= 0) $('#msg').style.opacity = 0; }
}

/* ============================ CONTROLES ============================ */
const keys = {};
addEventListener('keydown', e => { keys[e.code] = 1; if (e.code === 'KeyC') toggleCam(); if (e.code === 'KeyH') nextPreset(); if (e.code === 'KeyR') resetPlane(); });
addEventListener('keyup', e => keys[e.code] = 0);
function keyTick(dt) {
  IN.kp = (keys.KeyW ? 1 : 0) - (keys.KeyS ? 1 : 0);
  IN.kr = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0);
  if (keys.ArrowUp || keys.ShiftLeft || keys.KeyE) S.thr = Math.min(1, S.thr + dt * .6);
  if (keys.ArrowDown || keys.ControlLeft || keys.KeyQ) S.thr = Math.max(0, S.thr - dt * .6);
  IN.brake = keys.Space || brakeTouch ? 1 : 0;
}
const joy = $('#joy'); let joyId = null, joyO = null, thrId = null, brakeTouch = false;
const thrEl = $('#thr');
function setThr(e) { const r = thrEl.getBoundingClientRect(); S.thr = clamp(1 - (e.clientY - r.top) / r.height, 0, 1); }
addEventListener('pointerdown', e => {
  if (!started || e.target.closest('button')) return;
  if (e.target.closest('#thr')) { thrId = e.pointerId; setThr(e); return; }
  if (e.clientX < innerWidth * .55 && joyId === null) { joyId = e.pointerId; joyO = [e.clientX, e.clientY]; joy.style.left = e.clientX + 'px'; joy.style.top = e.clientY + 'px'; joy.style.opacity = 1; IN.tActive = true; }
});
addEventListener('pointermove', e => {
  if (e.pointerId === thrId) setThr(e);
  if (e.pointerId === joyId) { const dx = clamp((e.clientX - joyO[0]) / 55, -1, 1), dy = clamp((e.clientY - joyO[1]) / 55, -1, 1); IN.tr = dx; IN.tp = -dy; joy.firstChild.style.transform = `translate(${dx * 37}px,${dy * 37}px)`; }
});
const endPtr = e => { if (e.pointerId === thrId) thrId = null; if (e.pointerId === joyId) { joyId = null; IN.tActive = false; IN.tp = IN.tr = 0; joy.style.opacity = 0; joy.firstChild.style.transform = ''; } };
addEventListener('pointerup', endPtr); addEventListener('pointercancel', endPtr);
const brk = $('#brk'); brk.addEventListener('pointerdown', () => brakeTouch = true); brk.addEventListener('pointerup', () => brakeTouch = false); brk.addEventListener('pointerleave', () => brakeTouch = false);
function toggleCam() { S.cam = 1 - S.cam; say(S.cam ? 'Cabina' : 'Cámara de persecución', 1.2); }
function nextPreset() { const i = (PRESETS.indexOf(preset) + 1) % PRESETS.length; say('Preparando ' + PRESETS[i].name.toLowerCase() + '…', 1); setTimeout(() => { applyPreset(PRESETS[i]); say(PRESETS[i].name, 1.8); }, 30); }
$('#bCam').onclick = toggleCam; $('#bHora').onclick = nextPreset; $('#bReset').onclick = resetPlane;

/* ============================ SONIDO ============================ */
// Motor de pistón de 6 cilindros sintetizado una vez en un bucle de 1.2 s (a 2000 RPM):
// cada explosión = "pop" de escape + golpe grave; encima, el "wup-wup" de la hélice de 2 palas.
// Al jugar, el bucle se acelera o frena según las RPM.
let AC = null, eng = null;
function engineBuffer(ac) {
  const sr = ac.sampleRate, dur = 1.2, n = Math.floor(sr * dur), buf = ac.createBuffer(1, n, sr), d = buf.getChannelData(0);
  const rps = 2000 / 60, fire = rps * 3, cyc = fire / 6, blade = rps * 2;
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const cyl = [1, .8, .94, .72, .9, .84];
  const nf = Math.round(dur * fire), L = Math.floor(sr * .035);
  for (let k = 0; k < nf; k++) {
    const t0 = Math.floor((k / fire + (rnd() - .5) * .0007) * sr), a = cyl[k % 6] * (.85 + rnd() * .3), f0 = 58 + rnd() * 16;
    let lp = 0;
    for (let i = 0; i < L; i++) {
      const t = i / sr; lp += ((rnd() * 2 - 1) - lp) * .22;
      d[(t0 + i) % n] += a * (lp * Math.exp(-t / .005) * 1.1 + Math.sin(6.2832 * f0 * t) * Math.exp(-t / .016) * .9);
    }
  }
  let p1 = 0, p2 = 0;
  for (let i = 0; i < n; i++) {
    const t = i / sr; p1 += ((rnd() * 2 - 1) - p1) * .1; p2 += (p1 - p2) * .1;
    d[i] += (p1 - p2) * Math.pow(.5 + .5 * Math.cos(6.2832 * blade * t), 3) * 1.4 + Math.sin(6.2832 * cyc * t) * .1;
  }
  // suavizado (dos pasos de filtro paso-bajo, calentado con el final del bucle para que no truene al repetir)
  let y1 = 0, y2 = 0;
  for (let i = n - 4000; i < n; i++) { y1 += (d[i] - y1) * .3; y2 += (y1 - y2) * .3; }
  const o = new Float32Array(n); let pk = 0;
  for (let i = 0; i < n; i++) { y1 += (d[i] - y1) * .3; y2 += (y1 - y2) * .3; o[i] = y2; pk = Math.max(pk, Math.abs(y2)); }
  for (let i = 0; i < n; i++) d[i] = o[i] / pk * .9;
  return buf;
}
function startAudio() {
  try {
    AC = new (window.AudioContext || window.webkitAudioContext)();
    const out = AC.createGain(); out.gain.value = .9; out.connect(AC.destination);
    const comp = AC.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 3; comp.connect(out);
    // motor
    const src = AC.createBufferSource(); src.buffer = engineBuffer(AC); src.loop = true; src.playbackRate.value = .35;
    const ws = AC.createWaveShaper(); const curve = new Float32Array(1024); for (let i = 0; i < 1024; i++) { const x = i / 511.5 - 1; curve[i] = Math.tanh(x * 1.8) / Math.tanh(1.8); } ws.curve = curve;
    const body = AC.createBiquadFilter(); body.type = 'lowshelf'; body.frequency.value = 140; body.gain.value = 4;
    const lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900; lp.Q.value = .6;
    const g = AC.createGain(); g.gain.value = 0;
    src.connect(ws); ws.connect(body); body.connect(lp); lp.connect(g); g.connect(comp);
    // viento
    const nb = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate), nd = nb.getChannelData(0); let w = 0;
    for (let i = 0; i < nd.length; i++) { w += ((Math.random() * 2 - 1) - w) * .08; nd[i] = w * 3; }
    const ns = AC.createBufferSource(); ns.buffer = nb; ns.loop = true;
    const bp = AC.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 500; bp.Q.value = .5;
    const wg = AC.createGain(); wg.gain.value = 0; ns.connect(bp); bp.connect(wg); wg.connect(comp);
    src.start(); ns.start();
    eng = { src, lp, g, wg, bp, body };
  } catch (e) { }
}
function audioTick() {
  if (!eng) return;
  const t = AC.currentTime, cock = S.cam === 1;
  const rpm = 750 + S.thr * 1850 + Math.min(S.V, 60) * 3;
  eng.src.playbackRate.setTargetAtTime(rpm / 2000, t, .35);          // el motor sube y baja con inercia
  eng.lp.frequency.setTargetAtTime((cock ? 420 : 750) + S.thr * (cock ? 700 : 1900), t, .3);
  eng.body.gain.setTargetAtTime(cock ? 9 : 4, t, .3);
  eng.g.gain.setTargetAtTime(S.crashed > 0 ? 0 : (.28 + S.thr * .42) * (cock ? 1.15 : .8), t, S.crashed > 0 ? .05 : .25);
  eng.wg.gain.setTargetAtTime(Math.min(.22, S.V / 260) * (cock ? .5 : 1), t, .4);
  eng.bp.frequency.setTargetAtTime(350 + S.V * 9, t, .4);
}

/* ============================ ARRANQUE ============================ */
let started = false, last = performance.now(), T = 0;
const sunScr = new THREE.Vector3();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(.05, (now - last) / 1000); last = now; T += dt;
  if (started) { keyTick(dt); flight(dt); }
  dustTick(dt); updateCamera(dt); hud(dt); audioTick();
  sky.position.copy(camera.position); skyU.uCam.value.copy(camera.position); skyU.uTime.value = T;
  sun.target.position.copy(S.pos); sun.position.copy(S.pos).addScaledVector(sunDir, 800); sun.shadow.camera.updateProjectionMatrix();
  // posición del sol en pantalla para el destello
  sunScr.copy(camera.position).addScaledVector(sunDir, 1000).project(camera);
  const vis = sunScr.z < 1 && Math.abs(sunScr.x) < 1.3 && Math.abs(sunScr.y) < 1.3 ? 1 : 0;
  const occl = groundH(camera.position.x + sunDir.x * 900, camera.position.z + sunDir.z * 900) > camera.position.y + sunDir.y * 900 ? 0 : 1;
  const pu = post.material.uniforms; pu.uSunScr.value.set(sunScr.x * .5 + .5, sunScr.y * .5 + .5, lerp(pu.uSunScr.value.z, vis * occl, .1)); pu.uTime.value = T;
  renderer.setRenderTarget(rt); renderer.render(scene, camera);
  renderer.setRenderTarget(null); renderer.render(postScene, postCam);
}

function boot() {
  resize();
  applyPreset(preset, false);
  bakeVis(); buildTerrain(); buildVegetation(); buildStrip(); buildPlane();
  resetPlane(); $('#msg').style.opacity = 0;
  // Vista del título: cámara baja junto a la pista
  requestAnimationFrame(frame);
  $('#load').style.display = 'none'; $('#go').classList.remove('hidden');
  $('#help').innerHTML = isTouch
    ? 'Dedo izquierdo: arrastra para subir, bajar y girar<br>Barra derecha: motor · CÁMARA cambia de vista · HORA cambia la luz'
    : 'W / S subir y bajar · A / D girar · ↑ / ↓ motor · Espacio frenar<br>C cámara · H hora del día · R reiniciar';
  window.__Z = { engineBuffer, keys, sim: sec => { for (let t = 0; t < sec; t += 1 / 60) { keyTick(1 / 60); flight(1 / 60); } }, snap: () => { camPos.set(S.pos.x + Math.sin(S.yaw) * 16, S.pos.y + 4.5, S.pos.z + Math.cos(S.yaw) * 16); }, cam: c => { S.cam = c; }, S, H, groundH, STRIP, applyPreset, PRESETS, resetPlane, camera, renderer };
}
$('#go').onclick = () => {
  started = true; document.body.classList.add('playing'); $('#title').classList.add('hidden'); startAudio();
  if (isTouch && document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(() => { });
  resetPlane();
};
setTimeout(boot, 30);
