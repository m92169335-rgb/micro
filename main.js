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
// Pistas: centradas en el cañón, alineadas con él.
function makeStrip(x, L, W, name) {
  const s = { x, L, W, name, z: canyonZ(x), h: floorH(x) }, d = (canyonZ(x + 1) - canyonZ(x - 1)) / 2;
  s.a = Math.atan(d); s.dx = Math.cos(s.a); s.dz = Math.sin(s.a); return s;
}
const STRIP = makeStrip(0, 720, 24, 'Tepalcate');          // aeródromo del pueblo
const STRIP2 = makeStrip(-4300, 460, 20, 'Selva Muda');    // pista clandestina
// Mar al poniente: los cerros bajan en acantilados y el cañón desemboca en una playa.
const SEA_Y = 50, HALF0 = 6000;
const coastX = z => -5080 + 170 * Math.sin(z / 800 + .4) + 80 * Math.sin(z / 310 + 1.7);
// Pista de arena junto al mar (corre a lo largo de la costa) y pista privada de la Hacienda El Silencio (en una meseta).
function customStrip(x, z, ang, L, W, h, name) { return { x, z, L, W, h, name, a: ang, dx: Math.cos(ang), dz: Math.sin(ang) }; }
const PLAYA = (() => { const z = canyonZ(-5080) + 560, x = coastX(z) + 78, d = (coastX(z + 1) - coastX(z - 1)) / 2; return customStrip(x, z, Math.atan2(1, d), 380, 22, SEA_Y + 2.5, 'Playa del Faro'); })();
const STRIP3 = customStrip(-2300, canyonZ(-2300) - 1370, Math.PI / 6, 400, 20, 372, 'El Silencio');
const STRIPS = [STRIP, STRIP2, PLAYA, STRIP3];
// Explanadas planas (casa de la hacienda).
const PADS = [];
{ const u = 25, v = 64, x = STRIP3.x + u * STRIP3.dx - v * STRIP3.dz, z = STRIP3.z + u * STRIP3.dz + v * STRIP3.dx; PADS.push({ x, z, r: 46, h: STRIP3.h }); STRIP3.home = { x, z }; }
// Río en el fondo del cañón (se aparta de las pistas) y carretera federal en la otra orilla.
const riverZ = x => canyonZ(x) + 195 * Math.exp(-((x / 1000) ** 2)) + 70 * Math.exp(-(((x + 4300) / 900) ** 2)) + 32 * Math.sin(x / 260 + .7) * (1 - .85 * Math.exp(-(((x + 4300) / 650) ** 2)));
const riverW = x => 10 + 6 * fbm(x / 300, 1.9, 2);
// El río baja al nivel del mar al llegar a la playa.
const waterY = x => { const c = coastX(canyonZ(x)); return lerp(floorH(x) - .8, SEA_Y + .15, smooth(c + 460, c + 30, x)); };
const roadZ = x => canyonZ(x) - 88;
const ROAD_X0 = (() => { let x = -HALF0 + 60; while (x < coastX(roadZ(x)) + 90) x += 6; return x; })(); // la carretera termina antes de la playa
function stripLocal(x, z, S0 = STRIP) { const rx = x - S0.x, rz = z - S0.z; return [rx * S0.dx + rz * S0.dz, -rx * S0.dz + rz * S0.dx]; }
function stripAt(S0, u, v) { return [S0.x + u * S0.dx - v * S0.dz, S0.z + u * S0.dz + v * S0.dx]; }
function stripMask(x, z, pad, S0) {
  if (!S0) { let m = 0; for (const s0 of STRIPS) m = Math.max(m, stripMask(x, z, pad, s0)); return m; }
  const [u, v] = stripLocal(x, z, S0); const du = Math.max(Math.abs(u) - S0.L / 2 - 30, 0), dv = Math.max(Math.abs(v) - S0.W / 2 - 14, 0); return 1 - smooth(0, pad, Math.hypot(du, dv));
}
// Parcelas de cultivo junto a la pista de Tepalcate (lado del río) y el pueblo (del otro lado de la carretera).
const FIELDS = [[-230, -70], [-50, 110], [130, 290], [310, 470]].map(([u0, u1]) => ({ u0, u1, v0: 40, v1: 128 }));
const VILLAGE = { u0: -470, u1: -120, v0: -150, v1: -100 };
function inField(x, z, pad = 0) { const [u, v] = stripLocal(x, z); return FIELDS.some(f => u > f.u0 - pad && u < f.u1 + pad && v > f.v0 - pad && v < f.v1 + pad); }
function inVillage(x, z, pad = 0) { const [u, v] = stripLocal(x, z); return u > VILLAGE.u0 - pad && u < VILLAGE.u1 + pad && v > VILLAGE.v0 - pad && v < VILLAGE.v1 + pad; }
// ¿Se puede sembrar vegetación aquí? (no en pistas, carretera, parcelas ni pueblo)
const padMask = (x, z, extra = 0) => { let m = 0; for (const P of PADS) m = Math.max(m, 1 - smooth(P.r, P.r + 60 + extra, Math.hypot(x - P.x, z - P.z))); return m; };
function blocked(x, z, pad = 0) { return x < coastX(z) + 60 + pad || padMask(x, z, -40) > .02 || stripMask(x, z, 40) > .02 || Math.abs(z - roadZ(x)) < 9 + pad || inField(x, z, 6 + pad) || inVillage(x, z, 8 + pad); }

function Hbase(x, z) {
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
  h += (fbm(x / 38 + 5, z / 38, 2) - .5) * 4 * (1 - k * .8);       // detalle fino
  for (const S0 of STRIPS) h = lerp(h, S0.h, stripMask(x, z, 90, S0));
  for (const P of PADS) h = lerp(h, P.h, 1 - smooth(P.r, P.r + 60, Math.hypot(x - P.x, z - P.z)));
  return h;
}
// Terreno final: base + carretera aplanada + cauce del río.
function H(x, z) {
  let h = Hbase(x, z);
  const rd = Math.abs(z - roadZ(x));
  if (rd < 26 && x > ROAD_X0 - 40) h = lerp(h, Hbase(x, roadZ(x)) + .15, 1 - smooth(6, 26, rd));
  const dr = Math.abs(z - riverZ(x)), rw = riverW(x);
  h = lerp(h, Math.min(h, waterY(x) - 1.4), smooth(rw + 34, rw * .45, dr));
  // costa: acantilados que bajan a la playa y fondo marino
  const d = x - coastX(z);
  if (d < 1000) {
    const k = smooth(-10, 1000, d + (fbm(z / 500, 3.7, 2) - .5) * 160); // los cerros se aplastan cerca del mar sin perder su forma
    h = SEA_Y + 2.5 + (h - SEA_Y - 2.5) * (.03 + .97 * k * k * (3 - 2 * k) ** 0);
    h = lerp(h, SEA_Y - 3 - Math.min(Math.max(-d, 0) * .06, 40), smooth(28, -70, d));    for (const S0 of STRIPS) h = lerp(h, S0.h, stripMask(x, z, 90, S0)); // las pistas cerca del mar no se hunden
    for (const P of PADS) h = lerp(h, P.h, 1 - smooth(P.r, P.r + 60, Math.hypot(x - P.x, z - P.z)));
  }
  return h;
}

const SIZE = 12000, N = 576, CS = SIZE / N, HALF = SIZE / 2;
const HG = new Float32Array((N + 1) * (N + 1));
for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) HG[j * (N + 1) + i] = H(-HALF + i * CS, -HALF + j * CS);
const groundH = (x, z) => Math.max(rawH(x, z), SEA_Y);
const seaAt = (x, z) => rawH(x, z) < SEA_Y - .3;
function rawH(x, z) {
  const gx = clamp((x + HALF) / CS, 0, N - 1e-3), gz = clamp((z + HALF) / CS, 0, N - 1e-3);
  const i = gx | 0, j = gz | 0, fx = gx - i, fz = gz - j, r = N + 1;
  const a = HG[j * r + i], b = HG[j * r + i + 1], c = HG[(j + 1) * r + i], d = HG[(j + 1) * r + i + 1];
  // mismos triángulos que la malla dibujada: las ruedas y la pista quedan justo sobre el suelo que ves
  return fx + fz <= 1 ? a + (b - a) * fx + (c - a) * fz : d + (c - d) * (1 - fx) + (b - d) * (1 - fz);
}
function groundN(x, z) { const e = 6; return new THREE.Vector3(groundH(x - e, z) - groundH(x + e, z), 2 * e, groundH(x, z - e) - groundH(x, z + e)).normalize(); }

/* ============================ ESTILOS DE LUZ ============================ */
const C = h => new THREE.Color(h);
const PRESETS = [
  { name: 'ATARDECER', elev: 9, az: 78, sun: C('#ffc690'), sunI: 4.4, zen: C('#3e6aa6'), fog: C('#9cadc1'), fogSun: C('#ffb27a'), cover: .56, cLit: C('#fff1e0'), cDark: C('#8a8fa3'), env: 0.9, exp: 1.0, dens: 1.25e-4 },
  { name: 'MAÑANA', elev: 17, az: 112, sun: C('#fff0d8'), sunI: 5.2, zen: C('#2c66b8'), fog: C('#9bb3cd'), fogSun: C('#ffd9a8'), cover: .58, cLit: C('#ffffff'), cDark: C('#9aa5b6'), env: .7, exp: .84, dens: .58e-4 },
  { name: 'NUBLADO', elev: 40, az: 200, sun: C('#d4d8de'), sunI: 1.1, zen: C('#6c7783'), fog: C('#9198a1'), fogSun: C('#a8a8a6'), cover: .12, cLit: C('#c2c7cc'), cDark: C('#646b74'), env: 1.25, exp: 1.12, dens: 2.3e-4 },
  { name: 'NOCHE', night: 1, elev: 32, az: 230, sun: C('#8ea6e6'), sunI: .5, zen: C('#060b16'), fog: C('#141b28'), fogSun: C('#1d2638'), cover: .42, cLit: C('#3c4659'), cDark: C('#0b0f17'), env: .5, exp: 1.9, dens: 1.5e-4 },
];
const TORMENTA = { name: 'TORMENTA', night: 1, storm: 1, elev: 40, az: 250, sun: C('#7d8aa8'), sunI: .22, zen: C('#06080c'), fog: C('#0f131a'), fogSun: C('#141922'), cover: .02, cLit: C('#252b36'), cDark: C('#07090d'), env: .45, exp: 2.1, dens: 3.4e-4 };
const PRESET_BY_NAME = Object.fromEntries([...PRESETS, TORMENTA].map(p => [p.name, p]));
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
const FU = { uFogCol: { value: new THREE.Color() }, uFogSun: { value: new THREE.Color() }, uSunDir: { value: sunDir }, uFogDens: { value: 1e-4 }, uFogH: { value: 650 }, uFogBase: { value: 60 }, uCover: { value: .55 }, uTime: { value: 0 } };
// Ruido en GPU (el mismo que usa el cielo) para que la sombra de cada nube caiga donde está la nube.
const NOISE_GLSL = `
  float zh21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float zvn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
    return mix(mix(zh21(i), zh21(i+vec2(1,0)), f.x), mix(zh21(i+vec2(0,1)), zh21(i+vec2(1,1)), f.x), f.y); }
  float zfbm(vec2 p){ float s = 0.0, a = 0.5; mat2 m = mat2(1.6,1.2,-1.2,1.6); for(int i=0;i<5;i++){ s += a*zvn(p); p = m*p + 7.1; a *= 0.5; } return s / 0.96875; }
  float cloudShade(vec3 w){
    vec2 p = (w.xz + uSunDir.xz / max(uSunDir.y, 0.05) * (2700.0 - w.y)) * 0.00021 + vec2(uTime * 0.0035, 0.0);
    return 1.0 - 0.72 * smoothstep(uCover, uCover + 0.24, zfbm(p));
  }`;
function patch(mat, withVis, o = {}) {
  mat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, FU);
    if (o.wind) sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uTime;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        #ifdef USE_INSTANCING
        float wph = instanceMatrix[3].x * 0.31 + instanceMatrix[3].z * 0.23;
        transformed.x += sin(uTime * 1.9 + wph) * 0.09 * position.y * position.y;
        transformed.z += cos(uTime * 1.4 + wph * 1.3) * 0.05 * position.y * position.y;
        #endif`);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vFogW;' + (withVis ? '\nattribute float aVis;\nvarying float vVis;' : ''))
      .replace('#include <fog_vertex>', `#include <fog_vertex>
        vec4 fw = vec4(transformed,1.0);
        #ifdef USE_INSTANCING
        fw = instanceMatrix * fw;
        #endif
        vFogW = (modelMatrix * fw).xyz;` + (withVis ? '\nvVis = aVis;' : ''));
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vFogW;\nuniform vec3 uFogCol,uFogSun,uSunDir;\nuniform float uFogDens,uFogH,uFogBase,uCover,uTime;' + NOISE_GLSL + (withVis ? '\nvarying float vVis;' : ''))
      .replace('#include <aomap_fragment>', `{ float sh = cloudShade(vFogW)${withVis ? ' * vVis' : ''}; reflectedLight.directDiffuse *= sh; reflectedLight.directSpecular *= sh${o.matte ? ' * 0.3' : ''}; }
        #include <aomap_fragment>`)
      .replace('#include <fog_fragment>', `
        vec3 fd = vFogW - cameraPosition; float fdist = length(fd); vec3 frd = fd / max(fdist, 1.0);
        float fh = max(0.5 * (vFogW.y + cameraPosition.y) - uFogBase, 0.0);
        float famt = 1.0 - exp(-fdist * uFogDens * exp(-fh / uFogH));
        float fsd = max(dot(frd, uSunDir), 0.0);
        gl_FragColor.rgb = mix(gl_FragColor.rgb, mix(uFogCol, uFogSun, pow(fsd, 6.0)), famt);`);
  };
  if (o.macro) {
    const prev = mat.onBeforeCompile;
    mat.onBeforeCompile = sh => { prev(sh); sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', `
      vec4 sampledDiffuseColor = texture2D(map, vMapUv);
      float mac1 = texture2D(map, vMapUv * 0.067 + 0.37).r, mac2 = texture2D(map, vMapUv * 0.0091 + 0.61).r;
      diffuseColor.rgb *= sampledDiffuseColor.rgb * (0.5 + 0.6 * mac1) * (0.72 + 0.36 * mac2);`); };
  }
  mat.customProgramCacheKey = () => 'zp' + (withVis ? 1 : 0) + (o.wind ? 'w' : '') + (o.macro ? 'm' : '') + (o.matte ? 't' : '');
  return mat;
}

/* ---------- Cielo (mismo color de horizonte que la neblina) ---------- */
const SKY_GLSL = {
  vertexShader: `varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
  fragmentShader: `
  varying vec3 vDir;
  uniform vec3 uZen,uFogCol,uFogSun,uSunDir,uSunCol,uCam,uCLit,uCDark,uGround;
  uniform float uCover,uTime,uEnv,uStars;
  float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float zh21s(vec2 p){ p = fract(p * vec2(234.17, 311.73)); p += dot(p, p + 19.19); return fract(p.x * p.y); }
  float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
    return mix(mix(h21(i), h21(i+vec2(1,0)), f.x), mix(h21(i+vec2(0,1)), h21(i+vec2(1,1)), f.x), f.y); }
  float fbm(vec2 p){ float s = 0.0, a = 0.5; mat2 m = mat2(1.6,1.2,-1.2,1.6); for(int i=0;i<5;i++){ s += a*vn(p); p = m*p + 7.1; a *= 0.5; } return s / 0.96875; }
  void main(){
    vec3 rd = normalize(vDir); float sd = max(dot(rd, uSunDir), 0.0);
    vec3 hor = mix(uFogCol, uFogSun, pow(sd, 6.0));
    if (uEnv > 0.5 && rd.y < 0.0) { gl_FragColor = vec4(mix(hor, uGround, smoothstep(0.0, -0.25, rd.y)), 1.0); return; }
    float h = max(rd.y, 0.0), cAmt = 0.0;
    vec3 col = mix(hor, uZen, pow(h, 0.48));
    if (uStars > 0.0 && rd.y > 0.02) { vec2 sp = rd.xz / (rd.y + 0.12) * 300.0; float sh = zh21s(floor(sp)); col += vec3(0.85, 0.9, 1.0) * step(0.9965, sh) * uStars * smoothstep(0.02, 0.3, rd.y) * (0.5 + 0.5 * zh21s(floor(sp) + 7.0)); }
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
    gl_FragColor = vec4(col, 0.0);
  }`
};
const skyU = { uZen: { value: new THREE.Color() }, uFogCol: FU.uFogCol, uFogSun: FU.uFogSun, uSunDir: FU.uSunDir, uSunCol: { value: new THREE.Color() }, uCam: { value: new THREE.Vector3() }, uCLit: { value: new THREE.Color() }, uCDark: { value: new THREE.Color() }, uGround: { value: C('#4b3c2b') }, uCover: FU.uCover, uTime: FU.uTime, uEnv: { value: 0 }, uStars: { value: 0 } };
const sky = new THREE.Mesh(new THREE.SphereGeometry(20000, 48, 24), new THREE.ShaderMaterial({ ...SKY_GLSL, uniforms: skyU, side: THREE.BackSide, depthWrite: false }));
sky.renderOrder = -1; sky.frustumCulled = false; scene.add(sky);
// Cielo para el reflejo/luz ambiente (sin nubes que se muevan con la cámara).
const envU = { ...skyU, uCam: { value: new THREE.Vector3() }, uEnv: { value: 1 }, uTime: { value: 0 }, uStars: { value: 0 } };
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
function tileNoise(x, y, w, h, scale, oct) {
  const u = x / w, v = y / h, sx = x / scale, sy = y / scale, W = w / scale, Hh = h / scale;
  return fbm(sx, sy, oct) * (1 - u) * (1 - v) + fbm(sx - W, sy, oct) * u * (1 - v) + fbm(sx, sy - Hh, oct) * (1 - u) * v + fbm(sx - W, sy - Hh, oct) * u * v;
}
// Mapa de normales repetible: da relieve fino (piedritas, surcos, olas) sin más polígonos.
function normalTex(size, scale, oct, str, ridge) {
  const hh = new Float32Array(size * size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { let n = tileNoise(x, y, size, size, scale, oct); if (ridge) n = 1 - Math.abs(n * 2 - 1); hh[y * size + x] = n; }
  return canvasTex(size, size, g => {
    const im = g.createImageData(size, size), at = (x, y) => hh[((y + size) % size) * size + ((x + size) % size)];
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const dx = (at(x + 1, y) - at(x - 1, y)) * str, dy = (at(x, y + 1) - at(x, y - 1)) * str, l = Math.hypot(dx, dy, 1), k = (y * size + x) * 4;
      im.data[k] = (-dx / l * .5 + .5) * 255; im.data[k + 1] = (dy / l * .5 + .5) * 255; im.data[k + 2] = (1 / l * .5 + .5) * 255; im.data[k + 3] = 255;
    }
    g.putImageData(im, 0, 0);
  }, false);
}
const groundTex = canvasTex(512, 512, (g, w, h) => noiseFill(g, w, h, 178, 255, 26, 5), false);
groundTex.repeat.set(SIZE / 14, SIZE / 14);
const groundNrm = normalTex(256, 11, 4, 9); groundNrm.repeat.set(SIZE / 9, SIZE / 9);
/* ---------- Fotos reales (Poly Haven, CC0): cielo de atardecer y pista ----------
   Se cargan después del arranque: si no llegan, el juego sigue con las texturas dibujadas. */
const PH = { strips: [], sky: null, sunU: .61 };
const skyShaderMat = sky.material;
PH.skyMat = new THREE.ShaderMaterial({
  uniforms: { uMap: { value: null }, uRot: { value: 0 }, uK: { value: 1.15 }, uSun: { value: sunDir }, uSunCol: skyU.uSunCol }, side: THREE.BackSide, depthWrite: false,
  vertexShader: `varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: `uniform sampler2D uMap; uniform float uRot, uK; uniform vec3 uSun, uSunCol; varying vec3 vDir;
  void main() {
    vec3 d = normalize(vDir);
    vec2 uv = vec2(fract(atan(d.z, d.x) * 0.1591549 + 0.5 + uRot), asin(clamp(d.y, -1.0, 1.0)) * 0.3183099 + 0.5);
    float s = max(dot(d, normalize(uSun)), 0.0);
    vec3 col = texture2D(uMap, uv).rgb * uK + uSunCol * (pow(s, 1400.0) * 14.0 + pow(s, 60.0) * 0.9 + pow(s, 8.0) * 0.18); // disco y resplandor del sol del juego
    gl_FragColor = vec4(col, 0.0);
  }`
});
function phTex(f, srgb) {
  return new Promise(res => new THREE.TextureLoader().load('tex/' + f, t => {
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = renderer.capabilities.getMaxAnisotropy(); if (srgb) t.colorSpace = THREE.SRGBColorSpace; res(t);
  }, undefined, () => res(null)));
}
// El cielo de foto solo va con el atardecer; las otras horas siguen con el cielo dibujado (nubes que se mueven, estrellas, tormenta).
function phSky(p) {
  const use = !!(PH.sky && p && p.name === 'ATARDECER');
  sky.material = use ? PH.skyMat : skyShaderMat;
  // gira la foto para que su sol quede justo donde alumbra el sol del juego
  if (use) PH.skyMat.uniforms.uRot.value = PH.sunU - (Math.atan2(sunDir.z, sunDir.x) * 0.1591549 + 0.5);
}
function phLoad() {
  Promise.all([phTex('roca.jpg', true), phTex('roca_n.jpg'), phTex('monte.jpg', true), phTex('monte_n.jpg')]).then(([rd, rn, gd, gn]) => {
    if (!rd || !rn || !gd || !gn) return;
    TU.tRock.value = rd; TU.tRockN.value = rn; TU.tGrass.value = gd; TU.tGrassN.value = gn;
    TU.uRockAvg.value = avgColor(rd); TU.uGrassAvg.value = avgColor(gd); TU.ok = true; TU.uPhoto.value = GFX.tier <= 1 ? 1 : 0;
  });
  Promise.all([phTex('pista.jpg'), phTex('pista_n.jpg'), phTex('cielo.jpg', true)]).then(([sd, sn, sk]) => {
    if (sd && sn) for (const m of PH.strips) { // pista: grava y tierra de foto encima de las huellas de llanta
      const kx = (m.userData.W / 3.5).toFixed(2), prev = m.onBeforeCompile, key = m.customProgramCacheKey;
      m.onBeforeCompile = sh => {
        prev(sh); sh.uniforms.uDet = { value: sd };
        sh.fragmentShader = 'uniform sampler2D uDet;\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
          diffuseColor.rgb *= 0.55 + 0.9 * texture2D(uDet, vMapUv * vec2(${kx}, 13.1)).r;`);
      };
      m.customProgramCacheKey = () => key() + 'd';
      const n = sn.clone(); n.repeat.set(m.userData.W / 3.5, 13.1); n.needsUpdate = true;
      m.normalMap = n; m.normalScale = new THREE.Vector2(.8, .8); m.needsUpdate = true;
    }
    if (sk) { sk.generateMipmaps = false; sk.minFilter = THREE.LinearFilter; sk.wrapT = THREE.ClampToEdgeWrapping; PH.skyMat.uniforms.uMap.value = sk; PH.sky = sk; phSky(preset); }
  });
}
const waterNrm = normalTex(256, 18, 4, 6, true); waterNrm.repeat.set(1.6, 1.6);
const grassTex = canvasTex(128, 128, (g, w, h) => {
  g.clearRect(0, 0, w, h);
  for (let i = 0; i < 46; i++) {
    const x0 = 8 + Math.random() * (w - 16), lean = (Math.random() - .5) * 40, hh = h * (.45 + Math.random() * .55), c = 150 + Math.random() * 90;
    g.strokeStyle = `rgb(${c},${c * .93 | 0},${c * .7 | 0})`; g.lineWidth = 1.5 + Math.random() * 2.2;
    g.beginPath(); g.moveTo(x0, h); g.quadraticCurveTo(x0 + lean * .3, h - hh * .6, x0 + lean, h - hh); g.stroke();
  }
});
grassTex.wrapS = grassTex.wrapT = THREE.ClampToEdgeWrapping;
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
const COL = { grass: C('#84894c'), dry: C('#a3925a'), forest: C('#3f5229'), forest2: C('#56683a'), rock: C('#8c8374'), rock2: C('#a59b88'), dirt: C('#bb9b72'), river: C('#7b845c'), pale: C('#aaa58e'), riparian: C('#4d5e2e'), gravel: C('#a9a08e'), soil: C('#8a6f4e'), sand: C('#d6c19a'), wet: C('#6f6452') };
const tmpC = new THREE.Color(), tmpC2 = new THREE.Color();
function terrainColor(x, z, h, ny, out) {
  const slope = 1 - ny;
  const f = fbm(x / 650, z / 650, 4), f2 = fbm(x / 160 + 9, z / 160, 3);
  out.copy(COL.grass).lerp(COL.dry, smooth(.35, .7, fbm(x / 1800 + 4, z / 1800, 3)));
  const forest = smooth(.43, .56, f + (f2 - .5) * .25) * (1 - smooth(.3, .55, slope)) * (1 - smooth(900, 1250, h));
  out.lerp(tmpC.copy(COL.forest).lerp(COL.forest2, f2), forest * .92);
  const rock = smooth(.16, .4, slope + (f2 - .5) * .2);
  tmpC.copy(COL.rock).lerp(COL.rock2, .5 + .5 * Math.sin(h * .09 + f2 * 6)).multiplyScalar(.72 + .42 * ridged(x / 70, z / 70, 3));
  out.lerp(tmpC, rock);
  out.lerp(COL.pale, smooth(1000, 1350, h) * .6);
  const cz = canyonZ(x), d = Math.abs(z - cz), w = canyonW(x);
  out.lerp(COL.river, smooth(.5 * w, .1 * w, d) * .55 * (1 - stripMask(x, z, 60)));
  const dr = Math.abs(z - riverZ(x)), rw = riverW(x);
  out.lerp(COL.riparian, smooth(rw + 95, rw + 25, dr) * .7);      // franja verde junto al agua
  out.lerp(COL.gravel, smooth(rw + 30, rw + 8, dr) * .9);          // piedra de río
  out.lerp(COL.dirt, stripMask(x, z, 50) * .85);
  out.lerp(COL.dirt, (1 - smooth(5, 14, Math.abs(z - roadZ(x)))) * .7);                  // acotamiento de tierra
  { const dc = x - coastX(z); if (dc < 500) { const sand = smooth(SEA_Y + 9, SEA_Y + 3, h) * (1 - smooth(.25, .45, slope)); out.lerp(COL.sand, sand * .92); if (h < SEA_Y + .6) out.lerp(COL.wet, smooth(SEA_Y + .6, SEA_Y - 1.5, h)); } }
  if (inField(x, z, 14)) out.lerp(COL.soil, .8);
  if (inVillage(x, z, 16)) out.lerp(COL.dirt, .75);
  out.multiplyScalar(.82 + .36 * fbm(x / 60, z / 60, 3));
  return out;
}

/* ---------- Mallas del terreno ---------- */
const terrainMat = patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, map: groundTex, normalMap: groundNrm, normalScale: new THREE.Vector2(.85, .85), envMapIntensity: .6 }), true, { macro: true, matte: true });
// Fotos reales encima del terreno: roca de acantilado (proyectada por los 3 lados para que no se estire en las paredes)
// en lo empinado, y monte con pasto y piedras en lo demás. Se usan como detalle: el color de cada zona lo sigue poniendo terrainColor.
const TU = { tRock: { value: null }, tRockN: { value: null }, tGrass: { value: null }, tGrassN: { value: null }, uPhoto: { value: 0 }, uRockAvg: { value: new THREE.Vector3(1, 1, 1) }, uGrassAvg: { value: new THREE.Vector3(1, 1, 1) } };
{
  const prev = terrainMat.onBeforeCompile;
  terrainMat.onBeforeCompile = sh => {
    prev(sh); Object.assign(sh.uniforms, TU);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform sampler2D tRock, tRockN, tGrass, tGrassN; uniform float uPhoto; uniform vec3 uRockAvg, uGrassAvg;')
      .replace(/vec4 sampledDiffuseColor = texture2D\(map, vMapUv\);[\s\S]*?diffuseColor\.rgb \*= sampledDiffuseColor\.rgb \* \(0\.5 \+ 0\.6 \* mac1\) \* \(0\.72 \+ 0\.36 \* mac2\);/, `
      vec4 sampledDiffuseColor = texture2D(map, vMapUv);
      float mac1 = texture2D(map, vMapUv * 0.067 + 0.37).r, mac2 = texture2D(map, vMapUv * 0.0091 + 0.61).r;
      float zpRk = 0.0, zpFar = 1.0; vec3 zpDet = sampledDiffuseColor.rgb * (0.5 + 0.6 * mac1);
      if (uPhoto > 0.5) { // solo con gráficos medios o altos
        vec3 zpN = normalize(inverseTransformDirection(vNormal, viewMatrix));
        zpFar = smoothstep(150.0, 700.0, length(vFogW - cameraPosition));
        zpRk = smoothstep(0.13, 0.33, 1.0 - zpN.y + (mac1 - 0.5) * 0.22);
        vec3 zpGr = mix(texture2D(tGrass, vFogW.xz / 17.0).rgb, texture2D(tGrass, vFogW.xz / 140.0 + 0.3).rgb, 0.45) / uGrassAvg;
        vec3 zpFine = mix(vec3(1.0), mix(vec3(dot(zpGr, vec3(0.3333))), zpGr, 0.3) * vec3(1.02, 1.01, 0.94), 1.0 - zpFar * 0.5) * (0.5 + 0.6 * mac1);
        if (zpRk > 0.001) {
          // biplanar: la vista de arriba y la del lado que más mira la pared (4 lecturas en vez de 6)
          bool zpX = abs(zpN.x) > abs(zpN.z); float zpS = zpX ? abs(zpN.x) : abs(zpN.z), zpT = abs(zpN.y);
          float zpW = pow(zpS, 4.0) / (pow(zpS, 4.0) + pow(zpT, 4.0));
          vec2 zpSide = zpX ? vFogW.zy : vFogW.xy;
          vec3 zpR1 = mix(texture2D(tRock, vFogW.xz / 110.0).rgb, texture2D(tRock, zpSide / 110.0).rgb, zpW) / uRockAvg;
          vec3 zpR2 = mix(texture2D(tRock, vFogW.xz / 29.0 + 0.37).rgb, texture2D(tRock, zpSide / 29.0 + 0.37).rgb, zpW) / uRockAvg;
          vec3 zpRock = mix(zpR1 * mix(zpR2, vec3(1.0), zpFar * 0.8), zpR1, 0.3);
          zpFine = mix(zpFine, mix(vec3(dot(zpRock, vec3(0.3333))), zpRock, 0.75) * vec3(1.0, 0.97, 0.9), zpRk);
        }
        zpDet = zpFine;
      }
      diffuseColor.rgb *= zpDet * (0.72 + 0.36 * mac2);`)
      .replace('vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;', `vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
      if (uPhoto > 0.5) {
        vec3 zpRN = zpRk > 0.001 ? texture2D(tRockN, vNormalMapUv * 0.2368).xyz * 2.0 - 1.0 : vec3(0.0, 0.0, 1.0); zpRN.xy *= 1.5;
        vec3 zpGN = texture2D(tGrassN, vNormalMapUv * 0.529).xyz * 2.0 - 1.0;
        mapN = mix(mix(mapN, zpGN, 0.7), zpRN, zpRk); mapN.xy *= 1.0 - zpFar * 0.75;
      }`);
    if (!sh.fragmentShader.includes('zpRk') || !sh.fragmentShader.includes('zpRN')) console.warn('terreno: no se aplicaron las fotos');
  };
  const key = terrainMat.customProgramCacheKey; terrainMat.customProgramCacheKey = () => key() + 'photo';
}
function avgColor(tex) { // color promedio de una foto (para usarla como detalle sin cambiar el tono de la zona)
  const c = document.createElement('canvas'); c.width = c.height = 8; const g = c.getContext('2d'); g.drawImage(tex.image, 0, 0, 8, 8);
  const d = g.getImageData(0, 0, 8, 8).data; let r = 0, gg = 0, b = 0; const lin = v => Math.pow(v / 255, 2.2);
  for (let i = 0; i < d.length; i += 4) { r += lin(d[i]); gg += lin(d[i + 1]); b += lin(d[i + 2]); }
  return new THREE.Vector3(r / 64, gg / 64, b / 64);
}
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
    terrainColor(x, z, h, n.y, tmpC2);
    // oclusión: los huecos y barrancas reciben menos luz del cielo, las crestas más
    let avg = 0; for (const [di, dj] of [[-3, 0], [3, 0], [0, -3], [0, 3], [-2, -2], [2, 2], [-2, 2], [2, -2]]) avg += HG[clamp(j + dj, 0, N) * r + clamp(i + di, 0, N)];
    const ao = clamp(1 + (h - avg / 8) * .011, .62, 1.12);
    col[k * 3] = tmpC2.r * ao; col[k * 3 + 1] = tmpC2.g * ao; col[k * 3 + 2] = tmpC2.b * ao;
    vis[k] = VIS[k];
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('aVis', new THREE.BufferAttribute(vis, 1));
  g.computeBoundingSphere();
  terrain = new THREE.Mesh(g, terrainMat); terrain.receiveShadow = true; terrain.castShadow = false; scene.add(terrain); // las sombras de montañas ya van horneadas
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
const trunkCol = C('#3a2d22');
// Sombreado horneado en cada árbol: abajo y adentro más oscuro (como la luz real entre las hojas).
function shadeTree(g, lo) {
  g.computeBoundingBox(); const b = g.boundingBox, p = g.attributes.position, c = g.attributes.color, rr = Math.max(b.max.x, -b.min.x, b.max.z, -b.min.z) || 1;
  for (let i = 0; i < p.count; i++) {
    const t = (p.getY(i) - b.min.y) / (b.max.y - b.min.y), rad = Math.hypot(p.getX(i), p.getZ(i)) / rr;
    const k = lerp(lo, 1, Math.pow(t, .75)) * (.78 + .3 * Math.min(1, rad));
    c.setXYZ(i, c.getX(i) * k, c.getY(i) * k, c.getZ(i) * k);
  }
  return g;
}
const blob = (r, det, amt, seed, x, y, z, sy = .8) => {
  const g = jitterGeo(new THREE.IcosahedronGeometry(r, det), amt, seed); g.scale(1, sy, 1);
  // normales medio redondeadas: la copa se ve como follaje suave, no como piedra facetada
  const p = g.attributes.position, n = g.attributes.normal, v = new THREE.Vector3(), w = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.set(p.getX(i), p.getY(i) / sy, p.getZ(i)).normalize(); w.set(n.getX(i), n.getY(i), n.getZ(i)).lerp(v, .85).normalize(); n.setXYZ(i, w.x, w.y, w.z); }
  g.translate(x, y, z); return g;
};
const trunk = (r0, r1, h, x = 0, z = 0, tx = 0, tz = 0) => { const g = new THREE.CylinderGeometry(r1, r0, h, 5); g.translate(0, h / 2, 0); if (tx || tz) { g.rotateX(tz); g.rotateZ(-tx); } g.translate(x, 0, z); return g; };
const TREES = {
  // Encino: copa de varios bultos
  o: [shadeTree(merge([[blob(1, 1, .5, 1, 0, 1.65, 0), C('#55653a')], [blob(.68, 0, .55, 4, .62, 2.0, .25), C('#5f6e3e')], [blob(.62, 0, .55, 6, -.58, 1.85, -.3), C('#4c5c34')], [blob(.5, 0, .5, 8, .1, 2.35, -.45), C('#66733f')], [blob(.5, 0, .5, 9, -.25, 1.5, .62), C('#4f5f36')], [trunk(.12, .07, 1.5), trunkCol], [trunk(.05, .03, .9, .2, 0, .7, 0), trunkCol]]), .42),
      shadeTree(merge([[blob(1.25, 0, .4, 1, 0, 1.75, 0, .85), C('#56663a')]]), .5)],
  // Pino: varios pisos de ramas
  p: [shadeTree(merge([[jitterGeo(new THREE.ConeGeometry(.62, 1.1, 8).translate(0, .95, 0), .35, 2), C('#33412b')], [jitterGeo(new THREE.ConeGeometry(.52, 1.0, 8).translate(0, 1.45, 0), .35, 5), C('#394830')], [jitterGeo(new THREE.ConeGeometry(.4, .9, 7).translate(0, 1.9, 0), .3, 7), C('#3e4e33')], [jitterGeo(new THREE.ConeGeometry(.24, .7, 6).translate(0, 2.35, 0), .25, 3), C('#455537')], [trunk(.08, .04, 1.2), trunkCol]]), .38),
      shadeTree(merge([[new THREE.ConeGeometry(.6, 2.3, 6).translate(0, 1.4, 0), C('#3a4930')]]), .45)],
  // Mezquite / huizache: copa ancha y plana, de tierra seca
  m: [shadeTree(merge([[blob(.85, 1, .6, 11, 0, 1.3, 0, .58), C('#6a6c3b')], [blob(.62, 0, .6, 12, .7, 1.42, .25, .6), C('#727341')], [blob(.58, 0, .6, 13, -.68, 1.25, -.25, .6), C('#626536')], [blob(.45, 0, .6, 15, .1, 1.6, -.5, .6), C('#6e7040')], [trunk(.09, .05, 1.1, 0, 0, .18, .08), trunkCol]]), .42),
      shadeTree(merge([[blob(1.25, 0, .4, 11, 0, 1.3, 0, .45), C('#6a6c3b')]]), .5)],
  // Matorral
  b: [shadeTree(merge([[blob(1, 0, .55, 3, 0, .38, 0, .62), C('#7d7448')], [blob(.6, 0, .5, 14, .55, .3, .2, .6), C('#6c6a40')]]), .5),
      shadeTree(merge([[blob(1, 0, .5, 3, 0, .35, 0, .6), C('#77703f')]]), .55)],
};
const vegMat = patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95, map: leafTex, envMapIntensity: .7 }), false);
/* ---------- Árboles de cerca con hojas de verdad (fotos de Poly Haven, CC0) ----------
   Tronco + centro oscuro + racimos de hojas planos alrededor (como en los juegos grandes). De lejos siguen los bultos de siempre. */
const leafAtlas = new THREE.TextureLoader().load('tex/hojas.png', () => { cardMat.visible = true; });
leafAtlas.colorSpace = THREE.SRGBColorSpace; leafAtlas.anisotropy = 4;
const cardMat = patch(new THREE.MeshStandardMaterial({ vertexColors: true, map: leafAtlas, alphaTest: .5, side: THREE.DoubleSide, roughness: .9, envMapIntensity: .7 }), false);
cardMat.visible = false;
{ const prev = cardMat.onBeforeCompile;
  cardMat.onBeforeCompile = sh => { prev(sh);
    sh.fragmentShader = sh.fragmentShader
      // sin voltear la normal por detrás: la copa se ilumina pareja como un volumen
      .replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replaceAll('normal *= faceDirection;', ''))
      // de lejos la textura se achica y las hojas "desaparecían": se compensa la transparencia
      .replace('#include <map_fragment>', `#include <map_fragment>
        vec2 tuv = vMapUv * vec2(2048.0, 512.0); float lodA = max(0.0, 0.5 * log2(max(dot(dFdx(tuv), dFdx(tuv)), dot(dFdy(tuv), dFdy(tuv)))));
        diffuseColor.a *= 1.0 + lodA * 0.3;`); };
  cardMat.customProgramCacheKey = () => 'zpcard'; }
function leafCards(lobes, slot, n, seed, size, pine) {
  let sd = seed * 7919 + 13; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const P = [], Nn = [], U = [], V3 = THREE.Vector3, up = new V3(), rt = new V3(), c = new V3(), tmp = new V3(), nn = new V3();
  let cx = 0, cy = 0, cz = 0, ws = 0; for (const [rad, x, y, z] of lobes) { const w = rad * rad; cx += x * w; cy += y * w; cz += z * w; ws += w; } cx /= ws; cy /= ws; cz /= ws;
  const quad = (h, w) => {
    const corners = [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]];
    for (const [a, b] of corners) {
      const px = c.x + rt.x * a * w / 2 + up.x * b * h / 2, py = c.y + rt.y * a * w / 2 + up.y * b * h / 2, pz = c.z + rt.z * a * w / 2 + up.z * b * h / 2;
      P.push(px, py, pz); U.push((slot + (a + 1) / 2) / 4, (b + 1) / 2);
      if (pine) nn.set(px, .45, pz); else nn.set(px - cx, (py - cy) * 1.2 + .35, pz - cz);
      nn.normalize(); Nn.push(nn.x, nn.y, nn.z);
    }
  };
  if (pine) { // pino: ramas que salen del tronco por pisos, un poco caídas
    const tiers = 7;
    for (let t = 0; t < tiers; t++) {
      const y = .5 + t * .31, len = 1.0 * (1 - t / (tiers + .5)) + .22, k = 8 - (t >> 1);
      for (let j = 0; j < k; j++) {
        const a = (j + r() * .6) / k * 6.283 + t;
        up.set(Math.cos(a), -.25 + r() * .3, Math.sin(a)).normalize();
        rt.crossVectors(up, tmp.set(0, 1, 0)).normalize().applyAxisAngle(up, (r() - .5) * 1.6);
        c.set(up.x * len * .5, y + up.y * len * .5, up.z * len * .5); quad(len * 1.15, len * 1.05);
      }
    }
    up.set(0, 1, 0); rt.set(1, 0, 0); c.set(0, 2.7, 0); quad(.6, .45); rt.set(0, 0, 1); quad(.6, .45); // punta
  } else for (let i = 0; i < n; i++) {
    let t = r() * ws, L = lobes[0]; for (const lb of lobes) { t -= lb[0] * lb[0]; if (t <= 0) { L = lb; break; } }
    const [rad, x, y, z, sy = .8] = L, k = .5 + r() * .45;
    up.set(r() * 2 - 1, r() * 1.5 - .4, r() * 2 - 1).normalize();
    c.set(x + up.x * rad * k, y + up.y * rad * sy * k, z + up.z * rad * k);
    rt.crossVectors(up, tmp.set(r() - .5, r() - .5, r() - .5)).normalize();
    const h = rad * size * (.8 + r() * .45); quad(h, h);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Nn, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  return g;
}
// junta el tronco/centro (material de siempre) con las hojas (material con transparencia) en una sola geometría con dos grupos
function withCards(solid, cards) {
  const g = new THREE.BufferGeometry(), na = solid.attributes.position.count, nb = cards.attributes.position.count;
  for (const k of ['position', 'normal', 'uv', 'color']) {
    const a = solid.attributes[k], b = cards.attributes[k], arr = new Float32Array((na + nb) * a.itemSize); arr.set(a.array, 0); arr.set(b.array, na * a.itemSize);
    g.setAttribute(k, new THREE.BufferAttribute(arr, a.itemSize));
  }
  g.addGroup(0, na, 0); g.addGroup(na, nb, 1); return g;
}
const leafWhite = C('#d4d9c2');
const OAK_L = [[1, 0, 1.65, 0], [.68, .62, 2.0, .25], [.62, -.58, 1.85, -.3], [.5, .1, 2.35, -.45], [.5, -.25, 1.5, .62]];
const MEZ_L = [[.85, 0, 1.3, 0, .58], [.62, .7, 1.42, .25, .6], [.58, -.68, 1.25, -.25, .6], [.45, .1, 1.6, -.5, .6]];
const BUSH_L = [[1, 0, .38, 0, .62], [.6, .55, .3, .2, .6]];
TREES.o[2] = withCards(shadeTree(merge([[blob(.7, 0, .35, 1, 0, 1.65, 0), C('#3c4a2a')], [blob(.45, 0, .35, 4, .55, 1.95, .2), C('#3f4c2b')], [blob(.42, 0, .35, 6, -.5, 1.8, -.25), C('#38462a')], [trunk(.12, .07, 1.6), trunkCol], [trunk(.05, .03, .95, .2, 0, .7, 0), trunkCol], [trunk(.05, .03, .9, -.15, .1, -.6, .4), trunkCol]]), .42),
  shadeTree(merge([[leafCards(OAK_L, 0, 34, 1, 1.4), leafWhite]]), .55));
TREES.m[2] = withCards(shadeTree(merge([[blob(.5, 0, .35, 11, 0, 1.3, 0, .5), C('#4a4d2c')], [trunk(.09, .05, 1.15, 0, 0, .18, .08), trunkCol], [trunk(.05, .03, .9, .1, 0, .75, .1), trunkCol], [trunk(.05, .03, .85, -.05, 0, -.7, -.2), trunkCol]]), .42),
  shadeTree(merge([[leafCards(MEZ_L, 1, 26, 2, 1.45), leafWhite]]), .6));
TREES.p[2] = withCards(shadeTree(merge([[new THREE.ConeGeometry(.46, 2.2, 7).translate(0, 1.45, 0), C('#223019')], [trunk(.08, .03, 2.7), trunkCol]]), .4),
  shadeTree(merge([[leafCards([[1, 0, 1.5, 0]], 2, 0, 3, 1, true), leafWhite]]), .5));
TREES.b[2] = withCards(shadeTree(merge([[blob(.6, 0, .4, 3, 0, .32, 0, .6), C('#4f4a2e')]]), .5),
  shadeTree(merge([[leafCards(BUSH_L, 3, 20, 4, 1.25), leafWhite]]), .6));
const grassMat = patch(new THREE.MeshStandardMaterial({ map: grassTex, alphaTest: .42, side: THREE.DoubleSide, roughness: 1, envMapIntensity: .6 }), false, { wind: true });
const rockMat = patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .92, map: groundTex, normalMap: groundNrm, envMapIntensity: .6 }), false);
const grassGeo = (() => { // tres planos cruzados, con la normal hacia arriba para que se iluminen como el suelo
  const parts = []; for (let k = 0; k < 3; k++) { const g = new THREE.PlaneGeometry(1.1, .75).translate(0, .37, 0); g.rotateY(k * Math.PI / 3); parts.push([g, C('#ffffff')]); }
  const g = merge(parts), n = g.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 1, 0); return g;
})();
const rockGeo = shadeTree(merge([[blob(1, 0, .6, 21, 0, .25, 0, .62), C('#9a8c79')]]), .6);
const vegGroup = new THREE.Group(); scene.add(vegGroup);
let vegChunks = [];
// Sombras de árboles solo cerca de la avioneta: copias que existen nada más en el pase de sombra (capa 1).
const SHG = 100, treeGrid = new Map(), casters = {};
for (const k of ['o', 'p', 'm']) { const m = new THREE.InstancedMesh(TREES[k][1], vegMat, 700); m.count = 0; m.castShadow = true; m.frustumCulled = false; m.layers.set(1); scene.add(m); casters[k] = m; }
sun.shadow.camera.layers.enable(1);
const casterAt = new THREE.Vector3(1e9, 0, 0);
function updateCasters(p) {
  if (p.distanceToSquared(casterAt) < 400) return; casterAt.copy(p);
  for (const k in casters) casters[k].count = 0;
  const gx = Math.floor(p.x / SHG), gz = Math.floor(p.z / SHG), mt = new THREE.Matrix4();
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const [k, arr] of treeGrid.get((gx + i) + ',' + (gz + j)) || []) {
    const m = casters[k]; if (m.count >= 700) continue; mt.fromArray(arr); m.setMatrixAt(m.count++, mt);
  }
  for (const k in casters) casters[k].instanceMatrix.needsUpdate = true;
}
function buildVegetation() {
  vegGroup.children.forEach(m => m.dispose && m.dispose()); vegGroup.clear(); vegChunks = []; treeGrid.clear(); casterAt.set(1e9, 0, 0);
  const CH = 1000, R = 4800, chunks = new Map(), dummy = new THREE.Object3D();
  const add = (kind, x, z, s, ry, col) => { const key = kind + ':' + Math.floor(x / CH) + ',' + Math.floor(z / CH); let a = chunks.get(key); if (!a) chunks.set(key, a = { kind, list: [], cx: (Math.floor(x / CH) + .5) * CH, cz: (Math.floor(z / CH) + .5) * CH }); a.list.push([x, z, s, ry, col]); };
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const tintCol = (x, z, a, b) => { const v = .55 + .45 * visAt(x, z), t = a + rnd() * b; return new THREE.Color(v * t, v * t * (.95 + rnd() * .1), v * t * .95); };
  for (let n = 0; n < 230000; n++) {
    const x = (rnd() * 2 - 1) * R, z = (rnd() * 2 - 1) * R + STRIP.z;
    const near = Math.exp(-(((z - canyonZ(x)) / 1500) ** 2)) * .65 + .35;
    if (rnd() > near) continue;
    if (blocked(x, z)) continue;
    const dr = Math.abs(z - riverZ(x)), rw = riverW(x);
    if (dr < rw + 6) continue;
    const h = groundH(x, z), ny = groundN(x, z).y, slope = 1 - ny;
    if (slope > .45) { // paredes: pinos sueltos agarrados de las repisas, como en las barrancas de verdad
      if (slope < .72 && h < 1300 && rnd() < .2 * (1 - smooth(.6, .72, slope))) add('p', x, z, 4 + rnd() * 5, rnd() * 6.3, tintCol(x, z, .85, .3));
      continue;
    }
    // Como en la sierra de verdad: bosque cerrado en barrancas y laderas que miran al norte (más húmedas),
    // claros y pastizal en las lomas secas. Así no queda "piel de leopardo".
    const f = fbm(x / 650, z / 650, 4) + (fbm(x / 160 + 9, z / 160, 3) - .5) * .3, rip = smooth(rw + 90, rw + 12, dr);
    const cav = (groundH(x - 70, z) + groundH(x + 70, z) + groundH(x, z - 70) + groundH(x, z + 70)) / 4 - h; // >0: barranca
    const nz = groundN(x, z).z, dens = f + clamp(cav, -40, 40) * .007 + clamp(-nz, -.4, .4) * .2;
    const col = tintCol(x, z, .9, .32);
    if ((dens > .445 || rnd() < rip * .55) && h < 1250) {
      const pine = h > 650 || (rnd() < .18 && !rip), big = 1 + clamp((dens - .46) * 2.2, 0, .55); // bosque cerrado: copas grandes que se tocan
      add(pine ? 'p' : 'o', x, z, (pine ? 6 + rnd() * 6 : 3.6 + rnd() * 3) * big, rnd() * 6.3, col);
    } else if (dens > .4 && rnd() < .28) add(rnd() < .5 ? 'm' : 'b', x, z, 1.6 + rnd() * 2.6, rnd() * 6.3, col); // orilla del bosque
    else if (dens > .22 && rnd() < .1) add('b', x, z, .9 + rnd() * 1.6, rnd() * 6.3, tintCol(x, z, .85, .3)); // matorral seco
    else if (rnd() < .012) add('m', x, z, 2.8 + rnd() * 2.4, rnd() * 6.3, col);                                   // mezquite solitario
  }
  window.__vegCount = {}; for (const c of chunks.values()) window.__vegCount[c.kind] = (window.__vegCount[c.kind] || 0) + c.list.length;
  for (const c of chunks.values()) {
    const [old, lo, hi] = TREES[c.kind], meshes = [hi, lo, old].map(g => new THREE.InstancedMesh(g, g.groups.length ? [vegMat, cardMat] : vegMat, c.list.length));
    c.list.forEach(([x, z, s, ry, col], i) => {
      dummy.position.set(x, groundH(x, z) - .15, z); dummy.rotation.set((rnd() - .5) * .08, ry, (rnd() - .5) * .08); dummy.scale.set(s, s * (.85 + rnd() * .3), s); dummy.updateMatrix();
      for (const m of meshes) { m.setMatrixAt(i, dummy.matrix); m.setColorAt(i, col); }
      if (c.kind !== 'b') { const key = Math.floor(x / SHG) + ',' + Math.floor(z / SHG); let a = treeGrid.get(key); if (!a) treeGrid.set(key, a = []); a.push([c.kind, dummy.matrix.toArray()]); }
    });
    meshes.forEach(m => { m.computeBoundingSphere(); m.receiveShadow = true; vegGroup.add(m); });
    meshes[1].visible = meshes[2].visible = false;
    vegChunks.push({ hi: meshes[0], lo: meshes[1], old: meshes[2], cx: c.cx, cz: c.cz, bush: c.kind === 'b' });
  }
  // Pasto que se mueve con el viento y piedras, alrededor de la pista y en el fondo del cañón.
  const grass = [], rocks = [];
  for (let n = 0; n < 60000 && grass.length < 16000; n++) {
    const u = (rnd() * 2 - 1) * 1300, v = (rnd() * 2 - 1) * (rnd() < .6 ? 90 : 260);
    const x = STRIP.x + u * STRIP.dx - v * STRIP.dz, z = STRIP.z + u * STRIP.dz + v * STRIP.dx;
    if (stripMask(x, z, 8) > .3 || Math.abs(z - roadZ(x)) < 6 || inField(x, z, 2) || inVillage(x, z, -6)) continue;
    const dr = Math.abs(z - riverZ(x)); if (dr < riverW(x) + 3) continue;
    if (groundN(x, z).y < .8) continue;
    if (fbm(x / 35, z / 35, 2) < .38 && rnd() < .7) continue;              // en manchones, no parejo
    grass.push([x, z]);
    if (rnd() < .09) rocks.push([x, z, .25 + rnd() ** 2 * 1.4]);
  }
  for (let n = 0; n < 2500; n++) {                                          // peñascos en las laderas
    const x = (rnd() * 2 - 1) * 2600, z = canyonZ(x) + (rnd() * 2 - 1) * 900;
    if (blocked(x, z, 10) || groundN(x, z).y < .7) continue;
    rocks.push([x, z, 1.5 + rnd() ** 2 * 5]);
  }
  const gm = new THREE.InstancedMesh(grassGeo, grassMat, grass.length);
  grass.forEach(([x, z], i) => {
    const s = .7 + rnd() * .8; dummy.position.set(x, groundH(x, z) - .05, z); dummy.rotation.set(0, rnd() * 6.3, 0); dummy.scale.set(s, s * (.7 + rnd() * .6), s); dummy.updateMatrix();
    gm.setMatrixAt(i, dummy.matrix); const v = .5 + .5 * visAt(x, z), g = rnd(); gm.setColorAt(i, new THREE.Color(.5 * v, (.45 + g * .08) * v, (.28 + g * .03) * v));
  });
  gm.computeBoundingSphere(); gm.receiveShadow = true; vegGroup.add(gm);
  const rm = new THREE.InstancedMesh(rockGeo, rockMat, rocks.length);
  rocks.forEach(([x, z, s], i) => {
    dummy.position.set(x, groundH(x, z) - s * .12, z); dummy.rotation.set(rnd() - .5, rnd() * 6.3, rnd() - .5); dummy.scale.set(s * (.8 + rnd() * .5), s, s * (.8 + rnd() * .5)); dummy.updateMatrix();
    rm.setMatrixAt(i, dummy.matrix); const v = (.6 + .4 * visAt(x, z)) * (.8 + rnd() * .3); rm.setColorAt(i, new THREE.Color(v, v * .97, v * .92));
  });
  rm.computeBoundingSphere(); rm.castShadow = rm.receiveShadow = true; vegGroup.add(rm);
  window.__vegCount = { chunks: vegChunks.length, trees: vegChunks.reduce((a, c) => a + c.hi.count, 0), grass: grass.length, rocks: rocks.length };
}
// Detalle según distancia: cerca árboles completos, lejos versiones simples.
function vegLOD() {
  const cx = camera.position.x, cz = camera.position.z, cy = Math.max(0, camera.position.y - groundH(cx, cz));
  for (const c of vegChunks) {
    const d = Math.hypot(Math.max(Math.abs(cx - c.cx) - 500, 0), Math.max(Math.abs(cz - c.cz) - 500, 0));
    // de cerca: árboles con hojas de foto en celulares potentes (ALTO/MEDIO); en los lentos, los de antes (más ligeros)
    const near = Math.hypot(d, cy) < GFX.near, cards = GFX.tier <= 1; c.hi.visible = near && cards; c.old.visible = near && !cards; c.lo.visible = !near && d < (c.bush ? 900 : 3200) * GFX.far;
  }
}

/* ---------- Río ---------- */
const waterMat = patch(new THREE.MeshStandardMaterial({ color: '#22322c', roughness: .035, metalness: 0, normalMap: waterNrm, normalScale: new THREE.Vector2(.55, .55), envMapIntensity: 1.5 }), false);
function buildRiver() {
  const P = [], U = [], I = [], step = 8, x0 = (() => { let x = -HALF; while (x < coastX(riverZ(x)) - 60) x += step; return x; })(), n = Math.floor((HALF - x0) / step);
  for (let k = 0; k <= n; k++) {
    const x = x0 + k * step, z0 = riverZ(x), sl = Math.hypot(1, (riverZ(x + 1) - riverZ(x - 1)) / 2), hw = (riverW(x) + 30) * sl, y = waterY(x);
    for (const s of [-1, 0, 1]) { P.push(x, y, z0 + s * hw); U.push(x / 46, s * hw / 46); }
    if (k) for (const [a, b] of [[0, 1], [1, 2]]) { const o = (k - 1) * 3; I.push(o + a, o + b, o + 3 + a, o + b, o + 3 + b, o + 3 + a); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals();
  const m = new THREE.Mesh(g, waterMat); m.receiveShadow = true; scene.add(m);
}

/* ---------- Pista, cerca, galera, manga de viento ---------- */
// Modo foto: la cámara gira alrededor de la avioneta; se arrastra para girar y se pellizca para acercar.
const PHOTO = { on: false, yaw: 2.4, pitch: .18, dist: 15, snap: null };
{
  const ptrs = new Map(); let pinch0 = 0, dist0 = 15;
  const cv = renderer.domElement;
  cv.addEventListener('pointerdown', e => { if (!PHOTO.on) return; ptrs.set(e.pointerId, [e.clientX, e.clientY]); if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch0 = Math.hypot(a[0] - b[0], a[1] - b[1]); dist0 = PHOTO.dist; } });
  addEventListener('pointermove', e => {
    if (!PHOTO.on || !ptrs.has(e.pointerId)) return; const p = ptrs.get(e.pointerId);
    if (ptrs.size === 1) { PHOTO.yaw -= (e.clientX - p[0]) * .008; PHOTO.pitch = clamp(PHOTO.pitch + (e.clientY - p[1]) * .006, -.35, 1.35); }
    ptrs.set(e.pointerId, [e.clientX, e.clientY]);
    if (ptrs.size === 2 && pinch0) { const [a, b] = [...ptrs.values()]; PHOTO.dist = clamp(dist0 * pinch0 / Math.max(20, Math.hypot(a[0] - b[0], a[1] - b[1])), 6, 60); }
  });
  const up = e => { ptrs.delete(e.pointerId); if (ptrs.size < 2) pinch0 = 0; };
  addEventListener('pointerup', up); addEventListener('pointercancel', up);
  cv.addEventListener('wheel', e => { if (PHOTO.on) PHOTO.dist = clamp(PHOTO.dist * (1 + Math.sign(e.deltaY) * .1), 6, 60); }, { passive: true });
}
// Viento: cambia despacio, sopla más fuerte en tormenta y cerca del mar, con ráfagas.
const WIND = { x: 0, z: 0, spd: 0, gust: 0, k: 1 }, WSOCKS = [];
function windTick(dt) {
  const t = T, dir = 1.2 + 1.1 * Math.sin(t / 170) + 1.4 * (vn(t * .006, 3.3) - .5);
  const coast = clamp(1 - (S.pos.x - coastX(S.pos.z)) / 900, 0, 1);
  let spd = (1.5 + 4 * vn(t * .015, 7.7)) * (stormOn ? 2.6 : 1) + coast * 3;
  WIND.gust = (vn(t * .9, 11.3) - .5) * 2 * spd * .35;
  spd = Math.max(0, spd + WIND.gust) * WIND.k * (AJ.dif === 'facil' ? .5 : 1);
  WIND.spd = spd; WIND.x = Math.cos(dir) * spd; WIND.z = Math.sin(dir) * spd;
  for (const [ws, sock] of WSOCKS) { ws.rotation.y = Math.atan2(-WIND.z, WIND.x) + Math.sin(t * 3 + ws.position.x) * .05 * spd / 8; sock.rotation.z = Math.PI / 2 - clamp(1.25 - spd / 7, .05, 1.25) + Math.sin(t * 7.3) * .03; }
}
function stripTorches(S0) {
  const pts = []; for (let u = -S0.L / 2; u <= S0.L / 2 + .1; u += 40) for (const sd of [-1, 1]) pts.push(stripAt(S0, u, sd * (S0.W / 2 + 3.2)));
  const posts = new THREE.InstancedMesh(new THREE.BoxGeometry(.12, 1.6, .12), M('#4a3626', { roughness: 1 }), pts.length);
  const fg = new THREE.SphereGeometry(.22, 8, 6); fg.scale(1, 1.6, 1); const fl = new THREE.InstancedMesh(fg, glowMat('#ffab4a', 7), pts.length);
  const d = new THREE.Object3D(); pts.forEach(([x, z], i) => { const y = groundH(x, z); d.position.set(x, y + .8, z); d.updateMatrix(); posts.setMatrixAt(i, d.matrix); d.position.y = y + 1.75; d.updateMatrix(); fl.setMatrixAt(i, d.matrix); });
  posts.castShadow = true; scene.add(posts, fl);
}
function stripTires(S0) {
  const pts = []; for (let u = -S0.L / 2; u <= S0.L / 2 + .1; u += 30) for (const sd of [-1, 1]) pts.push(stripAt(S0, u, sd * (S0.W / 2 + 1.2)));
  const im = new THREE.InstancedMesh(new THREE.TorusGeometry(.42, .17, 6, 12), patch(new THREE.MeshStandardMaterial({ color: '#eeeae2', roughness: .85 }), false), pts.length);
  const d = new THREE.Object3D(); pts.forEach(([x, z], i) => { d.position.set(x, groundH(x, z) + .1, z); d.rotation.set(Math.PI / 2 + (h2(i, 4) - .5) * .3, 0, 0); d.updateMatrix(); im.setMatrixAt(i, d.matrix); });
  im.castShadow = true; scene.add(im);
}
function buildStrip(S0, full) {
  // Tierra apisonada y clara (no lodo): textura que se repite en espejo, así se ve nítida de cerca.
  const tex = canvasTex(256, 1024, (g, w, h) => {
    const im = g.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const u = x / w, e = Math.min(u, 1 - u);
      const tr = Math.exp(-(((u - .37) / .05) ** 2)) + Math.exp(-(((u - .63) / .05) ** 2));
      const n = fbm(x / 5, y / 5, 3), n2 = fbm(x / 34 + 3, y / 34, 3), n3 = fbm(x / 90 + 9, y / 90, 2);
      let r = 205 + (n - .5) * 34 + (n2 - .5) * 26 + (n3 - .5) * 18 - tr * 16, gg = r * .87, b = r * .71;
      const edge = smooth(.2, .02, e); if (edge > 0) { const gr = fbm(x / 3, y / 3 + 5, 2); r = lerp(r, 150 + gr * 40, edge * .55); gg = lerp(gg, 140 + gr * 36, edge * .55); b = lerp(b, 90 + gr * 20, edge * .55); }
      const k = (y * w + x) * 4; im.data[k] = r; im.data[k + 1] = gg; im.data[k + 2] = b;
      im.data[k + 3] = 255 * smooth(0, .16, e + (n2 - .5) * .1);
    }
    g.putImageData(im, 0, 0);
    for (let i = 0; i < 900; i++) { const x = (.08 + Math.random() * .84) * w, y = Math.random() * h, l = Math.random() < .5; g.fillStyle = l ? `rgba(235,222,200,${.35 + Math.random() * .4})` : `rgba(110,92,70,${.25 + Math.random() * .35})`; g.beginPath(); g.arc(x, y, .6 + Math.random() * 1.4, 0, 7); g.fill(); }
  });
  tex.wrapS = THREE.ClampToEdgeWrapping; tex.wrapT = THREE.MirroredRepeatWrapping;
  // La malla sigue al terreno punto por punto: ya no flota ni se mete bajo el suelo.
  const W = S0.W + 16, Ln = S0.L + 60, g = new THREE.PlaneGeometry(W, Ln, Math.ceil(W / 3), Math.ceil(Ln / 4)); g.rotateX(-Math.PI / 2);
  const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) * Ln / 46);
  g.rotateY(-S0.a + Math.PI / 2); g.translate(S0.x, 0, S0.z);
  const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, groundH(p.getX(i), p.getZ(i)) + .06);
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, patch(new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 1, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, envMapIntensity: .6 }), false, { matte: true }));
  m.receiveShadow = true; m.renderOrder = 1; scene.add(m); m.material.userData.W = W; PH.strips.push(m.material);
  stripTires(S0);
  if (full === 'plain') return;
  if (!full) { buildJungleCamp(S0); return; }
  // Cerca de palos chuecos con alambre.
  const posts = [], wires = [];
  for (const side of [-1, 1]) for (let u = -S0.L / 2; u <= S0.L / 2; u += 3.2) {
    const v = side * (S0.W / 2 + 9 + Math.sin(u * .05) * 1.5);
    const x = S0.x + u * S0.dx - v * S0.dz, z = S0.z + u * S0.dz + v * S0.dx;
    const hgt = 1.15 + h2(u * 10 | 0, side) * .4; posts.push([x, z, hgt, (h2(u | 0, 3) - .5) * .25]);
    if (posts.length > 1 && Math.abs(u + S0.L / 2) > 1) { const [px, pz] = posts[posts.length - 2]; const gh = groundH(x, z); for (const hh of [.55, 1.0]) wires.push(px, groundH(px, pz) + hh, pz, x, gh + hh, z); }
  }
  const pm = new THREE.InstancedMesh(new THREE.BoxGeometry(.09, 1, .09), patch(new THREE.MeshStandardMaterial({ color: '#5c4a38', roughness: 1 }), false), posts.length);
  const d = new THREE.Object3D(); posts.forEach(([x, z, h, t], i) => { d.position.set(x, groundH(x, z) + h / 2 - .05, z); d.rotation.set(t, 0, t * .7); d.scale.set(1, h, 1); d.updateMatrix(); pm.setMatrixAt(i, d.matrix); });
  pm.castShadow = true; scene.add(pm);
  const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(wires, 3));
  scene.add(new THREE.LineSegments(wg, new THREE.LineBasicMaterial({ color: '#2b241d', transparent: true, opacity: .55 })));
  // Galera de lámina y tambos.
  const at = (u, v) => stripAt(S0, u, v);
  const shed = new THREE.Group();
  const wall = patch(new THREE.MeshStandardMaterial({ color: '#b9a98d', roughness: .95 }), false);
  const roof = patch(new THREE.MeshStandardMaterial({ color: '#a29a8e', roughness: .5, metalness: .35 }), false);
  wall.map = canvasTex(256, 128, (g, w, h) => { // block con manchas y salpicado de lodo abajo
    g.fillStyle = '#c4b499'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 1400; i++) { g.fillStyle = `rgba(${90 + Math.random() * 60},${70 + Math.random() * 40},50,${Math.random() * .12})`; g.fillRect(Math.random() * w, Math.random() * h, 2 + Math.random() * 7, 1 + Math.random() * 4); }
    const gr = g.createLinearGradient(0, h, 0, h * .55); gr.addColorStop(0, 'rgba(95,70,45,.55)'); gr.addColorStop(1, 'rgba(95,70,45,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(70,60,50,.18)'; for (let y = 8; y < h; y += 10) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
  });
  roof.map = canvasTex(256, 64, (g, w, h) => { // lámina acanalada con óxido
    for (let x = 0; x < w; x++) { const v = 150 + 55 * Math.sin(x / w * Math.PI * 28); g.fillStyle = `rgb(${v},${v * .97 | 0},${v * .93 | 0})`; g.fillRect(x, 0, 1, h); }
    for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(${120 + Math.random() * 40},${60 + Math.random() * 20},30,${.15 + Math.random() * .3})`; g.beginPath(); g.ellipse(Math.random() * w, Math.random() * h, 4 + Math.random() * 14, 2 + Math.random() * 6, 0, 0, 7); g.fill(); }
  });
  const b1 = new THREE.Mesh(new THREE.BoxGeometry(9, 3.2, 7), wall); b1.position.y = 1.6;
  const gab = new THREE.Shape(); gab.moveTo(-4.5, 0); gab.lineTo(4.5, 0); gab.lineTo(0, 1.3); gab.lineTo(-4.5, 0); // frontón
  for (const zz of [-3.5, 3.5]) { const gm = new THREE.Mesh(new THREE.ShapeGeometry(gab), wall); gm.position.set(0, 3.2, zz); if (zz < 0) gm.rotation.y = Math.PI; shed.add(gm); }
  for (const s of [-1, 1]) { const rp = new THREE.Mesh(new THREE.BoxGeometry(5.1, .06, 8.2), roof); rp.position.set(s * 2.3, 3.86, 0); rp.rotation.z = -s * .28; shed.add(rp); }
  const door = new THREE.Mesh(new THREE.BoxGeometry(4.5, 2.7, .1), patch(new THREE.MeshStandardMaterial({ color: '#2e2a25', roughness: 1 }), false)); door.position.set(0, 1.35, 3.52);
  shed.add(b1, door);
  // Camioneta vieja (pickup de los 80, sin marca)
  const truck = new THREE.Group(), paint = patch(new THREE.MeshStandardMaterial({ color: '#6f4f36', roughness: .55, metalness: .35 }), false);
  const tGlass = patch(new THREE.MeshStandardMaterial({ color: '#1a232b', roughness: .05, envMapIntensity: 1.5 }), false), tRub = patch(new THREE.MeshStandardMaterial({ color: '#1b1a18', roughness: .95 }), false);
  const chrome = patch(new THREE.MeshStandardMaterial({ color: '#c9cacb', roughness: .25, metalness: .9 }), false);
  const box = (w, h, d, x, y, z, m) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); truck.add(o); return o; };
  box(1.9, .55, 5.1, 0, .85, 0, paint); box(1.85, .75, 1.55, 0, 1.47, -.15, paint); box(1.7, .5, 1.5, 0, 1.47, -.15, tGlass).scale.set(1.09, .9, 1.03);
  box(1.88, .2, 1.4, 0, 1.18, -1.75, paint); box(1.95, .18, .12, 0, .62, -2.58, chrome); box(1.95, .18, .12, 0, .62, 2.58, chrome);
  for (const s of [-1, 1]) box(.06, .45, 2.3, s * .92, 1.32, 1.35, paint);
  box(1.8, .45, .06, 0, 1.32, 2.5, paint);
  for (const [x, z] of [[-.85, -1.6], [.85, -1.6], [-.85, 1.55], [.85, 1.55]]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(.38, .38, .28, 14), tRub); w.rotation.z = Math.PI / 2; w.position.set(x, .38, z); truck.add(w); }
  truck.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
  truck.position.set(-7.5, 0, 4.5); truck.rotation.y = .5; shed.add(truck);
  const crateM = patch(new THREE.MeshStandardMaterial({ color: '#8a6a45', roughness: .9 }), false);
  for (const [x, z, r] of [[-3.5, 5, .2], [-2.6, 5.3, -.3], [-3.1, 5.1, .1]]) { const c = new THREE.Mesh(new THREE.BoxGeometry(.8, .6, .6), crateM); c.position.set(x, .3 + (r === .1 ? .6 : 0), z); c.rotation.y = r; c.castShadow = c.receiveShadow = true; shed.add(c); }
  const rust = patch(new THREE.MeshStandardMaterial({ color: '#7c3f24', roughness: .8, metalness: .4 }), false);
  for (let i = 0; i < 3; i++) { const bb = new THREE.Mesh(new THREE.CylinderGeometry(.3, .3, .9, 14), rust); bb.position.set(-5.2 + i * .7, .45, -4.3); shed.add(bb); }
  const fallen = new THREE.Mesh(new THREE.CylinderGeometry(.3, .3, .9, 14), rust); fallen.rotation.set(Math.PI / 2, 0, .4); fallen.position.set(-3.4, .3, -4.6); shed.add(fallen);
  const barrelM = patch(new THREE.MeshStandardMaterial({ color: '#2f5878', roughness: .55, metalness: .3 }), false);
  for (let i = 0; i < 5; i++) { const bb = new THREE.Mesh(new THREE.CylinderGeometry(.3, .3, .9, 14), barrelM); bb.position.set(5.4 + (i % 3) * .66, .45, 2 - (i / 3 | 0) * .7); shed.add(bb); }
  shed.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; } });
  const [sx, sz] = at(-S0.L / 2 + 70, -S0.W / 2 - 26); shed.position.set(sx, groundH(sx, sz) - .1, sz); shed.rotation.y = -S0.a; scene.add(shed);
  // Manga de viento.
  const ws = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(.05, .06, 6, 6), roof); pole.position.y = 3;
  const sock = new THREE.Mesh(new THREE.CylinderGeometry(.35, .14, 2.2, 14, 1, true), patch(new THREE.MeshStandardMaterial({ color: '#e0641e', roughness: .9, side: THREE.DoubleSide }), false));
  sock.rotation.z = Math.PI / 2 - .15; sock.position.set(1.15, 5.8, 0); ws.add(pole, sock); ws.traverse(o => { if (o.isMesh) o.castShadow = true; });
  const [wx, wz] = at(-S0.L / 2 + 140, S0.W / 2 + 20); ws.position.set(wx, groundH(wx, wz), wz); ws.rotation.y = 2.2; scene.add(ws); WSOCKS.push([ws, sock]);
}

/* ============================ MUNDO DE LA HISTORIA ============================ */
// Luces que se prenden de noche (ventanas, faros, focos de la calle).
const nightMats = [];
function glowMat(hex, k = 4) { const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(hex).multiplyScalar(k) }); m.userData.day = new THREE.Color('#2a2622'); m.userData.night = m.color.clone(); nightMats.push(m); return m; }
let nightK = 0;
function setNight(k) { nightK = k; for (const m of nightMats) m.color.copy(m.userData.day).lerp(m.userData.night, k); for (const c of cones) c.visible = k > .5; }
const cones = []; // conos de luz falsos (faros entre la lluvia)
function lightCone(len, rad, hex, fall = .05, k = .16) {
  const g = new THREE.ConeGeometry(rad, len, 16, 1, true); g.translate(0, -len / 2, 0); g.rotateX(Math.PI / 2); // la punta en el origen y el haz hacia -z (adelante)
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uC: { value: new THREE.Color(hex) } },
    vertexShader: `varying float vZ; varying vec3 vN, vV; void main(){ vZ = -position.z; vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `varying float vZ; varying vec3 vN, vV; uniform vec3 uC; void main(){ float e = pow(abs(dot(vN, vV)), 1.5); gl_FragColor = vec4(uC * e * ${k.toFixed(4)} * exp(-vZ * ${fall.toFixed(4)}), 1.0); }` }));
  m.visible = false; cones.push(m); return m;
}
const MAT = {};
function M(hex, o = {}) { const k = hex + JSON.stringify(o); return MAT[k] || (MAT[k] = patch(new THREE.MeshStandardMaterial({ color: hex, roughness: .85, ...o }), false)); }
function box(w, h, d, mat, x = 0, y = 0, z = 0, parent) { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; if (parent) parent.add(o); return o; }
function placeOnGround(o, x, z, yaw = 0, dy = 0) { o.position.set(x, groundH(x, z) + dy, z); o.rotation.y = yaw; scene.add(o); return o; }
const stripYaw = S0 => -S0.a; // gira un objeto para que su eje X quede a lo largo de la pista

/* ---------- Campamento en la selva ---------- */
function buildJungleCamp(S0) {
  const g = new THREE.Group(), wood = M('#5a4532'), thatch = M('#8a7448', { roughness: 1 });
  for (const [x, z] of [[-3, -2.5], [3, -2.5], [-3, 2.5], [3, 2.5]]) box(.18, 2.6, .18, wood, x, 1.3, z, g);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(5.4, 2, 4), thatch); roof.rotation.y = Math.PI / 4; roof.position.y = 3.4; roof.castShadow = true; g.add(roof);
  const tarp = M('#3f4a2c', { roughness: .9 });
  for (let i = 0; i < 6; i++) box(.9, .6, .6, M('#7d6141'), -1.5 + (i % 3) * .95, .3 + (i / 3 | 0) * .6, -.5, g);
  box(3.2, .1, 1.4, tarp, -.55, 1.26, -.5, g).rotation.z = .05;
  const bar = M('#2e4a63', { roughness: .5, metalness: .3 });
  for (let i = 0; i < 6; i++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(.3, .3, .9, 12), bar); b.position.set(5 + (i % 3) * .65, .45, 1.5 - (i / 3 | 0) * .65); b.castShadow = true; g.add(b); }
  const [x, z] = stripAt(S0, S0.L / 2 - 50, -(S0.W / 2 + 15)); placeOnGround(g, x, z, stripYaw(S0));
  S0.camp = new THREE.Vector3(x, groundH(x, z), z);
}

/* ---------- Carretera federal con postes de luz ---------- */
function buildRoad() {
  const tex = canvasTex(256, 512, (g, w, h) => {
    const im = g.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const n = fbm(x / 6, y / 6, 3), n2 = fbm(x / 40 + 2, y / 40, 2), v = 58 + (n - .5) * 34 + (n2 - .5) * 26, k = (y * w + x) * 4; im.data[k] = v; im.data[k + 1] = v * .98; im.data[k + 2] = v * .95; im.data[k + 3] = 255; }
    g.putImageData(im, 0, 0);
    g.fillStyle = 'rgba(214,176,70,.75)'; for (let y = 0; y < h; y += 256) g.fillRect(w / 2 - 4, y + 20, 8, 110);       // raya amarilla
    g.fillStyle = 'rgba(220,215,200,.45)'; g.fillRect(12, 0, 6, h); g.fillRect(w - 18, 0, 6, h);                     // orillas
    g.strokeStyle = 'rgba(20,20,20,.5)'; g.lineWidth = 1.5; for (let i = 0; i < 26; i++) { g.beginPath(); let x = Math.random() * w, y = Math.random() * h; g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (Math.random() - .5) * 26; y += Math.random() * 18; g.lineTo(x, y); } g.stroke(); }
    const sh = g.createLinearGradient(0, 0, w, 0); sh.addColorStop(0, 'rgba(120,95,65,.55)'); sh.addColorStop(.08, 'rgba(120,95,65,0)'); sh.addColorStop(.92, 'rgba(120,95,65,0)'); sh.addColorStop(1, 'rgba(120,95,65,.55)'); g.fillStyle = sh; g.fillRect(0, 0, w, h);
  });
  const P = [], U = [], I = [], W = 7.6, step = 6; let len = 0, prev = null, n = 0;
  for (let x = ROAD_X0; x <= HALF - 60; x += step, n++) {
    const z = roadZ(x), t = new THREE.Vector2(1, (roadZ(x + 1) - roadZ(x - 1)) / 2).normalize();
    if (prev) len += Math.hypot(x - prev[0], z - prev[1]); prev = [x, z];
    for (const s of [-1, 0, 1]) { const px = x - t.y * s * W / 2, pz = z + t.x * s * W / 2; P.push(px, groundH(px, pz) + .07, pz); U.push(.5 + s * .5, len / 8); }
    if (n) for (const [a, b] of [[0, 1], [1, 2]]) { const o = (n - 1) * 3; I.push(o + a, o + b, o + 3 + a, o + b, o + 3 + b, o + 3 + a); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals();
  const m = new THREE.Mesh(g, patch(new THREE.MeshStandardMaterial({ map: tex, roughness: .8, polygonOffset: true, polygonOffsetFactor: -2, envMapIntensity: .5 }), false, { matte: true })); m.receiveShadow = true; scene.add(m);
  // postes de madera con cables
  const poles = [], wires = [];
  for (let x = ROAD_X0 + 20; x < HALF - 80; x += 48) {
    const z = roadZ(x) - 7.5; if (stripMask(x, z, 20) > 0) continue;
    const y = groundH(x, z); poles.push([x, y, z]);
    if (poles.length > 1) { const [px, py, pz] = poles[poles.length - 2]; if (x - px < 60) for (const o of [-.7, .7]) wires.push(px, py + 7.6, pz + o, x, y + 7.6, z + o); }
  }
  const pm = new THREE.InstancedMesh(merge([[new THREE.CylinderGeometry(.11, .14, 8, 6).translate(0, 4, 0), C('#4d3d2c')], [new THREE.BoxGeometry(.12, .12, 1.8).translate(0, 7.7, 0), C('#4d3d2c')]]), patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }), false), poles.length);
  const d = new THREE.Object3D(); poles.forEach(([x, y, z], i) => { d.position.set(x, y, z); d.rotation.set(0, Math.atan2(1, (roadZ(x + 1) - roadZ(x - 1)) / 2) - Math.PI / 2, 0); d.updateMatrix(); pm.setMatrixAt(i, d.matrix); });
  pm.castShadow = true; scene.add(pm);
  const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(wires, 3));
  scene.add(new THREE.LineSegments(wg, new THREE.LineBasicMaterial({ color: '#1d1a17', transparent: true, opacity: .5 })));
}

/* ---------- Parcelas (se mojan al fumigarlas) ---------- */
const FCELLS = 12, FLANES = 3;
function buildFields() {
  const tex = canvasTex(128, 256, (g, w, h) => {
    g.fillStyle = '#6a5034'; g.fillRect(0, 0, w, h);
    for (let r = 0; r < 8; r++) { const y0 = r * h / 8; for (let x = 0; x < w; x += 2) { const v = .75 + Math.random() * .5; g.fillStyle = `rgb(${82 * v | 0},${118 * v | 0},${48 * v | 0})`; g.fillRect(x, y0 + h / 8 * .18 + Math.random() * 3, 2, h / 8 * .62 + Math.random() * 4); } }
  });
  const fieldMat = col => patch(new THREE.MeshStandardMaterial({ map: tex, color: col, vertexColors: true, roughness: .95, polygonOffset: true, polygonOffsetFactor: -3, envMapIntensity: .5 }), false, { matte: true });
  for (const f of FIELDS) {
    const nu = FCELLS * 2, nv = FLANES * 2, P = [], U = [], Cc = [], I = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const u = lerp(f.u0, f.u1, i / nu), v = lerp(f.v0, f.v1, j / nv), [x, z] = stripAt(STRIP, u, v);
      P.push(x, groundH(x, z) + .1, z); U.push(u / 22, v / 6); Cc.push(1, 1, 1);
      if (i && j) { const a = (j - 1) * (nu + 1) + i - 1, b = a + 1, c = a + nu + 1, d = c + 1; I.push(a, c, b, b, c, d); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(Cc, 3)); g.setIndex(I); g.computeVertexNormals();
    // la orientación de los triángulos depende del lado: si la normal sale hacia abajo, se voltea
    if (g.attributes.normal.getY(0) < 0) { for (let k = 0; k < I.length; k += 3) [I[k + 1], I[k + 2]] = [I[k + 2], I[k + 1]]; g.setIndex(I); g.computeVertexNormals(); }
    // cada parcela con su cultivo: alfalfa, maíz, frijol tierno, sorgo
    const fm = fieldMat(['#e6f2d0', '#b9cf9a', '#f2e8c0', '#d8e2b0'][FIELDS.indexOf(f) % 4]);
    f.mesh = new THREE.Mesh(g, fm); f.mesh.receiveShadow = true; scene.add(f.mesh);
    f.cov = new Uint8Array(FCELLS * FLANES); f.nu = nu;
  }
}
function resetFields() { for (const f of FIELDS) { f.cov.fill(0); const c = f.mesh.geometry.attributes.color; c.array.fill(1); c.needsUpdate = true; } }
function fieldDone(f) { let s = 0; for (const v of f.cov) s += v; return s / f.cov.length; }
function sprayAt(x, z) {
  const [u, v] = stripLocal(x, z);
  for (const f of FIELDS) {
    if (u < f.u0 || u > f.u1 || v < f.v0 - 6 || v > f.v1 + 6) continue;
    const ci = clamp(Math.floor((u - f.u0) / (f.u1 - f.u0) * FCELLS), 0, FCELLS - 1);
    for (const vv of [v - 26, v - 13, v, v + 13, v + 26]) {        // la avioneta riega una franja ancha (~55 m)
      const li = Math.floor((vv - f.v0) / (f.v1 - f.v0) * FLANES); if (li < 0 || li >= FLANES) continue;
      const k = li * FCELLS + ci; if (f.cov[k]) continue; f.cov[k] = 1;
      const c = f.mesh.geometry.attributes.color, nu = f.nu;
      for (let j = li * 2; j <= li * 2 + 2; j++) for (let i = ci * 2; i <= ci * 2 + 2; i++) c.setXYZ(j * (nu + 1) + i, .62, .72, .66);
      c.needsUpdate = true;
    }
    return f;
  }
  return null;
}

/* ---------- Pueblo de Tepalcate ---------- */
const adobeTex = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#d9cfbd'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 2200; i++) { g.fillStyle = `rgba(${110 + Math.random() * 60},${90 + Math.random() * 40},70,${Math.random() * .1})`; g.fillRect(Math.random() * w, Math.random() * h, 2 + Math.random() * 9, 1 + Math.random() * 5); }
  const gr = g.createLinearGradient(0, h, 0, h * .6); gr.addColorStop(0, 'rgba(110,80,50,.5)'); gr.addColorStop(1, 'rgba(110,80,50,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 14; i++) { g.fillStyle = 'rgba(150,120,90,.35)'; const x = Math.random() * w, y = Math.random() * h; g.fillRect(x, y, 14 + Math.random() * 30, 8 + Math.random() * 16); }
});
function house(wallHex, w, d, h, opts = {}) {
  const g = new THREE.Group(), wall = patch(new THREE.MeshStandardMaterial({ color: wallHex, map: adobeTex, roughness: .95 }), false);
  box(w, h, d, wall, 0, h / 2, 0, g);
  if (opts.tile) { const tile = M('#9a4b2f', { roughness: .8 }); for (const s of [-1, 1]) { const r = box(w + .6, .14, d / 2 + .5, tile, 0, h + .55, s * d / 4, g); r.rotation.x = s * .38; } box(w, 1.1, .2, wall, 0, h + .4, 0, g).scale.set(1, 1, 1); }
  else { box(w + .1, .35, .25, wall, 0, h + .15, d / 2, g); box(w + .1, .35, .25, wall, 0, h + .15, -d / 2, g); box(.25, .35, d, wall, w / 2, h + .15, 0, g); box(.25, .35, d, wall, -w / 2, h + .15, 0, g); }
  const dark = M('#2b241e', { roughness: 1 }), frame = M(opts.trim || '#4f6a74', { roughness: .8 });
  box(1.1, 2.1, .08, frame, opts.doorX || 0, 1.05, d / 2 + .03, g);
  const win = glowMat(opts.lamp || '#ffb35a', 1.7);
  for (const x of opts.wins || [-w / 3, w / 3]) { const ww = new THREE.Mesh(new THREE.PlaneGeometry(.9, 1), win); ww.position.set(x, 1.6, d / 2 + .02); g.add(ww); box(1.05, .1, .1, frame, x, 1.08, d / 2 + .06, g); }
  return g;
}
function buildVillage() {
  const yaw = stripYaw(STRIP) + Math.PI / 2; // las fachadas miran hacia la carretera
  const spots = [[-450, -108, '#d8cdb6', 8, 6, 3.1, {}], [-430, -132, '#c99a6b', 7, 6, 3, { tile: 1 }], [-405, -110, '#b9c4c2', 9, 7, 3.3, {}], [-378, -134, '#e0c27a', 7, 6, 3, {}],
    [-352, -108, '#d6a29a', 8, 6, 3.2, { tile: 1 }], [-300, -112, '#e7dfcf', 13, 8, 3.6, { fonda: 1, wins: [-4, -1.5, 1.5, 4] }], [-250, -110, '#c6b38f', 8, 6, 3, {}], [-226, -136, '#9fb3a6', 7, 6, 3, { tile: 1 }],
    [-195, -112, '#d9cfbd', 9, 7, 3.1, {}], [-160, -134, '#d0a77c', 7, 6, 3, {}]];
  for (const [u, v, col, w, d, h, o] of spots) { const [x, z] = stripAt(STRIP, u, v); const hs = house(col, w, d, h, o); placeOnGround(hs, x, z, yaw, -.1); if (o.fonda) buildFonda(hs, w, d, h); }
  // iglesia blanca con campanario
  const ch = new THREE.Group(), wl = patch(new THREE.MeshStandardMaterial({ color: '#ece6da', map: adobeTex, roughness: .9 }), false);
  box(9, 7, 18, wl, 0, 3.5, 0, ch); box(4, 13, 4, wl, 0, 6.5, 9.5, ch); box(3, 2.4, 3, wl, 0, 14.2, 9.5, ch);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1.6, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), wl); dome.position.set(0, 15.4, 9.5); dome.castShadow = true; ch.add(dome);
  box(.15, 1.4, .15, M('#3b3631'), 0, 17.6, 9.5, ch); box(.8, .15, .15, M('#3b3631'), 0, 17.8, 9.5, ch);
  box(2.2, 3.4, .1, M('#4a3423'), 0, 1.7, 11.52, ch);
  const [cx, cz] = stripAt(STRIP, -320, -165); placeOnGround(ch, cx, cz, yaw + Math.PI, -.1); STRIP.church = ch.position.clone();
  // focos de la calle
  for (const u of [-440, -380, -320, -260, -200]) { const [x, z] = stripAt(STRIP, u, -97); const p = new THREE.Group(); box(.12, 5, .12, M('#3d3833'), 0, 2.5, 0, p); box(.9, .08, .08, M('#3d3833'), .45, 4.95, 0, p); const l = new THREE.Mesh(new THREE.SphereGeometry(.16, 8, 6), glowMat('#ffd59a', 5)); l.position.set(.85, 4.82, 0); p.add(l); placeOnGround(p, x, z, yaw); }
}
function buildFonda(hs, w, d, h) {
  const sign = canvasTex(512, 96, (g, W, Hh) => { g.fillStyle = '#7a2e22'; g.fillRect(0, 0, W, Hh); g.fillStyle = '#f2e6c8'; g.font = '700 46px Georgia,serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('FONDA DOÑA CUCA', W / 2, Hh / 2 + 2); g.strokeStyle = '#f2e6c8'; g.lineWidth = 3; g.strokeRect(8, 8, W - 16, Hh - 16); });
  const s = new THREE.Mesh(new THREE.PlaneGeometry(6, 1.1), patch(new THREE.MeshStandardMaterial({ map: sign, roughness: .7 }), false)); s.position.set(0, h - .35, d / 2 + .05); hs.add(s);
  const awn = canvasTex(64, 64, (g, W, Hh) => { for (let x = 0; x < W; x += 8) { g.fillStyle = (x / 8) % 2 ? '#e9e1cf' : '#2f6b5e'; g.fillRect(x, 0, 8, Hh); } });
  const a = new THREE.Mesh(new THREE.PlaneGeometry(w * .8, 2.2), patch(new THREE.MeshStandardMaterial({ map: awn, side: THREE.DoubleSide, roughness: .9 }), false)); a.rotation.x = -1.15; a.position.set(0, h - 1.15, d / 2 + .95); a.castShadow = true; hs.add(a);
  const red = M('#a3322a', { roughness: .6 });
  for (const x of [-3, 0, 3]) { box(1, .06, 1, red, x, .75, d / 2 + 2.2, hs); box(.06, .75, .06, red, x, .37, d / 2 + 2.2, hs); }
  hs.updateMatrixWorld(); STRIP.fonda = new THREE.Vector3(0, 0, d / 2 + 3).applyMatrix4(hs.matrixWorld); STRIP.fondaN = new THREE.Vector3(0, 0, 1).transformDirection(hs.matrixWorld);
}

/* ---------- Personajes (figuras sencillas, de lejos se leen bien) ---------- */
const clothNrm = (() => { // tela: tejido fino + pliegues suaves que se repiten
  const S = 256, hh = new Float32Array(S * S), cr = [];
  for (let i = 0; i < 6; i++) cr.push({ y: Math.random(), a: .25 + Math.random() * .5, w: .012 + Math.random() * .03, k: 1 + (i % 3), p: Math.random() * 6.3, q: Math.random() * 6.3 });
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    let h = (Math.random() - .5) * .025 + tileNoise(x, y, S, S, 9, 2) * .12;
    for (const c of cr) { let dy = (y / S - c.y - .025 * Math.sin(x / S * 6.283 * c.k + c.p)) % 1; if (dy > .5) dy -= 1; if (dy < -.5) dy += 1; h -= c.a * Math.exp(-((dy / c.w) ** 2)) * (.45 + .55 * Math.sin(x / S * 6.283 + c.q)); }
    hh[y * S + x] = h;
  }
  return canvasTex(S, S, g => {
    const im = g.createImageData(S, S), at = (x, y) => hh[((y + S) % S) * S + ((x + S) % S)];
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const dx = (at(x + 1, y) - at(x - 1, y)) * 2.4, dy = (at(x, y + 1) - at(x, y - 1)) * 2.4, l = Math.hypot(dx, dy, 1), k = (y * S + x) * 4;
      im.data[k] = (-dx / l * .5 + .5) * 255; im.data[k + 1] = (dy / l * .5 + .5) * 255; im.data[k + 2] = (1 / l * .5 + .5) * 255; im.data[k + 3] = 255;
    }
    g.putImageData(im, 0, 0);
  }, false);
})(); clothNrm.repeat.set(1.5, 1.5);
const CLOTH = {};
function MC(hex, rough = .88, extra = {}) { const k = hex + rough + JSON.stringify(extra); return CLOTH[k] || (CLOTH[k] = patch(new THREE.MeshStandardMaterial({ color: hex, roughness: rough, normalMap: clothNrm, normalScale: new THREE.Vector2(.5, .5), ...extra }), false)); }
const shade = (hex, k) => '#' + new THREE.Color(hex).multiplyScalar(k).getHexString();
/* ---------- Cabeza esculpida: cráneo, cuencas, nariz, labios y barbilla en una sola pieza ---------- */
// La cara se pinta en una textura propia de cada personaje (cejas, labios, barba, ojeras, arrugas) y
// los ojos tienen párpados que parpadean. La boca abre la quijada con la voz.
const HEAD_C = 1.672, MOUTH_Y = -.063, EYE_Y = .009, EYE_X = .031, HSEG = [88, 66];
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const e2 = (a, s) => Math.exp(-(a / s) * (a / s));
const _hp = { x: 0, y: 0, z: 0, fx: 0, fy: 0, nx: 0, ny: 0, nz: 0, wf: 0 };
// Dirección unitaria -> punto del cráneo (sin rasgos). Quijada más angosta abajo, nuca más llena.
function headBase(x, y, z, F) {
  const rx = .077 * (1 - F.jaw * sstep(-.3, -.95, y)), ry = .11, rz = z > 0 ? .095 : .104;
  let px = rx * x, py = ry * y, pz = rz * z;
  pz += .016 * sstep(-.55, -.9, y) * Math.max(z, 0);                                  // barbilla al frente
  const nl = Math.hypot(px / (rx * rx), py / (ry * ry), pz / (rz * rz)) || 1;
  _hp.x = px; _hp.y = py; _hp.z = pz; _hp.fx = px; _hp.fy = py;
  _hp.nx = px / (rx * rx) / nl; _hp.ny = py / (ry * ry) / nl; _hp.nz = pz / (rz * rz) / nl; _hp.wf = sstep(.22, .62, z);
  return _hp;
}
const lipQ = (a, w) => Math.exp(-Math.pow(a / w, 4));
function faceH(ax, fy, F) {
  let h = 0;
  h += .0055 * e2(fy - .031, .011) * e2(ax - .03, .03);                                // arco de las cejas
  if (!F.noSock) h -= .012 * e2(ax - EYE_X, .02) * e2(fy - EYE_Y, .0125);               // cuencas de los ojos
  h += .0048 * e2(ax - .049, .017) * e2(fy + .012, .017);                               // pómulos
  const n0 = .013, n1 = -.037, k = clamp((n0 - fy) / (n0 - n1), 0, 1);
  h += (.003 + .0175 * Math.pow(k, 1.6)) * F.nose * (fy < n1 ? e2(fy - n1, .0065) : 1) * (fy > n0 ? e2(fy - n0, .01) : 1) * e2(ax, .0066 + .0056 * k); // nariz
  h += .0052 * F.nose * e2(ax - .0128, .0056) * e2(fy - n1 + .0025, .0055);             // aletas de la nariz
  const lw = F.fem ? .0235 : .0225, my = MOUTH_Y;
  h += (F.fem ? .0056 : .0042) * e2(fy - my - .0066, .0052) * lipQ(ax, lw);             // labio de arriba
  h += (F.fem ? .0066 : .0052) * e2(fy - my + .0076, .006) * lipQ(ax * 1.1, lw);         // labio de abajo
  h -= .0028 * e2(fy - my, .0022) * lipQ(ax, lw);                                        // línea de la boca
  h -= .0024 * e2(fy - my + .0195, .005) * e2(ax, .02);                                  // hoyito bajo el labio
  h += .0065 * e2(fy + .098, .012) * e2(ax, .027) * F.chin;                              // barbilla
  h -= .0018 * e2(ax - .031, .009) * e2(fy - my - .014, .014);                           // surco de la nariz a la boca
  if (F.mus) h += .0024 * e2(fy - my - .0125, .0055) * e2(ax, .025);                    // bigote
  return h;
}
function headPt(x, y, z, F, off = 0) {
  const p = headBase(x, y, z, F), h = faceH(Math.abs(p.fx), p.fy, F) * p.wf + off;
  p.x += p.nx * h; p.y += p.ny * h; p.z += p.nz * h; return p;
}
// Punto de la superficie que queda frente a (fx, fy): para poner ojos, boca y lentes justo encima.
function surfAt(fx, fy, F) {
  let x = fx / .077, y = fy / .11;
  for (let i = 0; i < 6; i++) {
    const z = Math.sqrt(Math.max(.02, 1 - x * x - y * y)), p = headPt(x, y, z, F);
    x += (fx - p.x) / .073; y += (fy - p.y) / .11;
  }
  const z = Math.sqrt(Math.max(.02, 1 - x * x - y * y)); return headPt(x, y, z, F).z;
}
function hairThr(z, F) {
  const t = z >= 0 ? lerp(F.side, F.front, sstep(.25, .7, z)) : lerp(F.side, F.back, sstep(-.05, -.5, z));
  return t - (F.fem ? 0 : .036 * e2(z - .3, .1));                                         // patillas
}
// Malla de la cabeza (o del pelo / la gorra si se da keep y off).
function headGeo(F, off = 0, keep = null, offFn = null) {
  const gq = new THREE.SphereGeometry(1, HSEG[0], HSEG[1]), p = gq.attributes.position, n = p.count, ok = new Uint8Array(n);
  const jaw = keep ? null : new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), b = headBase(x, y, z, F), fy = b.fy;
    ok[i] = !keep || keep(z, fy) ? 1 : 0;
    const q = headPt(x, y, z, F, offFn ? offFn(z, fy) : off);
    p.setXYZ(i, q.x, q.y + HEAD_C, q.z);
    if (jaw) { // la quijada baja (y un poco hacia atrás) cuando habla
      const w = sstep(MOUTH_Y + .0005, MOUTH_Y - .003, fy) * sstep(-.35, .25, z) * (1 - sstep(-.115, -.135, fy) * .5);
      jaw[i * 3 + 1] = -.0115 * w; jaw[i * 3 + 2] = -.003 * w;
    }
  }
  if (keep) { // solo los triángulos que caen dentro de la zona (pelo, gorra)
    const ix = gq.index.array, out = [];
    for (let i = 0; i < ix.length; i += 3) if (ok[ix[i]] && ok[ix[i + 1]] && ok[ix[i + 2]]) out.push(ix[i], ix[i + 1], ix[i + 2]);
    gq.setIndex(out);
  }
  if (jaw) { gq.morphAttributes.position = [new THREE.Float32BufferAttribute(jaw, 3)]; gq.morphTargetsRelative = true; }
  gq.computeVertexNormals();
  // La costura de la esfera y los polos: promediar normales para que no se vea una raya.
  const nr = gq.attributes.normal, W = HSEG[0] + 1, v = new THREE.Vector3();
  for (let r = 0; r <= HSEG[1]; r++) { const a = r * W, b = a + HSEG[0]; v.set(nr.getX(a) + nr.getX(b), nr.getY(a) + nr.getY(b), nr.getZ(a) + nr.getZ(b)).normalize(); nr.setXYZ(a, v.x, v.y, v.z); nr.setXYZ(b, v.x, v.y, v.z); }
  for (const r of [0, HSEG[1]]) { v.set(0, 0, 0); for (let c = 0; c < W; c++) v.x += nr.getX(r * W + c), v.y += nr.getY(r * W + c), v.z += nr.getZ(r * W + c); v.normalize(); for (let c = 0; c < W; c++) nr.setXYZ(r * W + c, v.x, v.y, v.z); }
  return gq;
}
const skinNrm = normalTex(128, 5, 3, 1.4); skinNrm.repeat.set(26, 13);
const hairNrm = canvasTex(256, 256, (g, w, h) => { // mechones: rayas finas a lo largo (de la coronilla hacia abajo)
  const im = g.createImageData(w, h), hh = new Float32Array(w);
  for (let x = 0; x < w; x++) hh[x] = .5 + .3 * Math.sin(x * .9) * Math.sin(x * .23 + 1) + .2 * (Math.random() - .5);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const dx = (hh[(x + 1) % w] - hh[(x + w - 1) % w]) * 2.2, l = Math.hypot(dx, 1), k = (y * w + x) * 4;
    im.data[k] = (-dx / l * .5 + .5) * 255; im.data[k + 1] = 128; im.data[k + 2] = (1 / l * .5 + .5) * 255; im.data[k + 3] = 255;
  }
  g.putImageData(im, 0, 0);
}, false); hairNrm.repeat.set(30, 3);
// Textura de la cara pintada pixel por pixel sobre la misma forma de la cabeza.
function faceTex(F, skinHex, hairHex, browHex) {
  const W = 768, H = 384, sk = new THREE.Color(skinHex).convertLinearToSRGB(), hc = new THREE.Color(hairHex).convertLinearToSRGB(), bc = new THREE.Color(browHex).convertLinearToSRGB();
  return canvasTex(W, H, g => {
    const im = g.createImageData(W, H), d = im.data, lip = F.fem ? [sk.r * .84, sk.g * .56, sk.b * .56] : [sk.r * .88, sk.g * .68, sk.b * .66];
    for (let r = 0; r < H; r++) {
      const th = (r + .5) / H * Math.PI, sy = Math.cos(th), st = Math.sin(th);
      for (let c = 0; c < W; c++) {
        const ph = (c + .5) / W * Math.PI * 2, x = -Math.cos(ph) * st, z = Math.sin(ph) * st, b = headBase(x, sy, z, F);
        const fx = b.fx, fy = b.fy, ax = Math.abs(fx), front = b.wf;
        const nz = front > 0 ? vn(fx * 900 + 50, fy * 900) - .5 : (Math.random() - .5) * .6, nz2 = vn(fx * 180, fy * 180 + 9) - .5;
        let R = sk.r * (1 + nz2 * .12 + nz * .05), G = sk.g * (1 + nz2 * .1 + nz * .05), B = sk.b * (1 + nz2 * .1 + nz * .05);
        if (front > 0) {
          const blush = (e2(ax - .047, .02) * e2(fy + .02, .02) * .7 + e2(ax, .009) * e2(fy + .035, .008) * .6) * front * F.blush;
          R *= 1 + .1 * blush; G *= 1 - .06 * blush; B *= 1 - .05 * blush;
          const sock = e2(ax - EYE_X, .02) * e2(fy - EYE_Y - .002, .013) * front;                // ojeras / sombra de la cuenca
          R *= 1 - .2 * sock; G *= 1 - .24 * sock; B *= 1 - .2 * sock;
          const lm = clamp((e2(fy - MOUTH_Y - .0058, .0038) * lipQ(ax, F.fem ? .0225 : .021) + e2(fy - MOUTH_Y + .007, .0045) * lipQ(ax * 1.1, F.fem ? .0225 : .021)) * 1.25, 0, F.fem ? .95 : .75) * front;
          R = lerp(R, lip[0], lm); G = lerp(G, lip[1], lm); B = lerp(B, lip[2], lm);
          if (F.stub) { // barba de tres días: puntitos oscuros en quijada, barbilla y bigote
            const m = (fy < -.03 ? 1 : 0) * sstep(-.032, -.046, fy - (ax > .05 ? -.012 : 0)) * (1 - sstep(.062, .072, ax)) * (1 - .9 * lm) * (1 - e2(ax, .012) * e2(fy + .043, .006));
            const sp = Math.random() < .55 ? 1 : .35, k = m * .4 * sp * F.stub;
            R = lerp(R, hc.r, k); G = lerp(G, hc.g, k); B = lerp(B, hc.b, k);
          }
          if (F.mus) { const m = sstep(.004, 0, Math.abs(fy - MOUTH_Y - .0125) - .0055 + ax * ax * 4) * (1 - sstep(.025, .03, ax)) * (.75 + .25 * (vn(fx * 3000, fy * 300) > .45 ? 1 : 0)); R = lerp(R, bc.r, m); G = lerp(G, bc.g, m); B = lerp(B, bc.b, m); }
          // cejas: arco con pelitos
          const bx = ax - .012, bt = bx / .04;
          if (bt > -.1 && bt < 1.1) {
            const cy = .028 + .006 * Math.sin(Math.PI * clamp(bt * .9 + .05, 0, 1)), th2 = lerp(.0042, .0022, clamp(bt, 0, 1)) * (F.fem ? .8 : 1);
            const m = sstep(th2, th2 * .45, Math.abs(fy - cy)) * sstep(-.1, .08, bt) * sstep(1.1, .9, bt) * (.65 + .35 * (vn(ax * 2500 + fy * 900, fy * 400) > .4 ? 1 : 0)) * front;
            R = lerp(R, bc.r, m * .92); G = lerp(G, bc.g, m * .92); B = lerp(B, bc.b, m * .92);
          }
          if (F.age) { // arrugas: frente y patas de gallo
            const fr = sstep(.04, .05, fy) * (1 - sstep(.085, .095, fy)) * e2(ax, .05) * (Math.sin(fy * 520) > .82 ? 1 : 0) * .1;
            const cf = e2(ax - .06, .007) * e2(fy - EYE_Y, .012) * (Math.sin(Math.atan2(fy - EYE_Y, ax - .05) * 14) > .7 ? 1 : 0) * .12;
            const nl = e2(ax - .033 + (fy - MOUTH_Y) * .25, .0025) * sstep(-.075, -.06, fy) * (1 - sstep(-.03, -.02, fy)) * .12;
            const k = (fr + cf + nl) * F.age; R *= 1 - k; G *= 1 - k * 1.1; B *= 1 - k * 1.1;
          }
        }
        if (F.hair) { // el nacimiento del pelo, difuminado, para que no se vea una orilla dura
          const k = sstep(F.hthr(z) - .008, F.hthr(z) + .004, fy) * .9;
          R = lerp(R, hc.r * .9, k); G = lerp(G, hc.g * .9, k); B = lerp(B, hc.b * .9, k);
        }
        const i = (r * W + c) * 4; d[i] = clamp(R * 255, 0, 255); d[i + 1] = clamp(G * 255, 0, 255); d[i + 2] = clamp(B * 255, 0, 255); d[i + 3] = 255;
      }
    }
    g.putImageData(im, 0, 0);
  });
}
const mouthTex = canvasTex(64, 32, (g, w, h) => {
  const gr = g.createRadialGradient(w / 2, h / 2, 1, w / 2, h / 2, w / 2);
  gr.addColorStop(0, 'rgba(32,8,7,1)'); gr.addColorStop(.7, 'rgba(46,14,12,.95)'); gr.addColorStop(1, 'rgba(60,20,18,0)');
  g.setTransform(1, 0, 0, h / w, 0, 0); g.fillStyle = gr; g.fillRect(0, 0, w, w);
  g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = 'rgba(214,204,186,.7)'; g.fillRect(w * .22, h * .1, w * .56, h * .16);
});
const EYE_MAT = {}, FACE_Q = [];
// Pintar las caras poco a poco cuando el juego está quieto (y al momento si alguien sale antes).
function paintNextFace() { const p = FACE_Q.shift(); if (p) { p.done || p(); p.done = 1; } if (FACE_Q.length) setTimeout(paintNextFace, 250); }
setTimeout(paintNextFace, 4000);
function buildHead(g, o, skMat, mesh, ball) {
  const fem = !!(o.ponytail || o.bun || o.braid || o.dress || o.fem), kid = (o.scale || 1) < .75, short = !(o.longHair || o.ponytail || o.bun || o.braid);
  const old = !!o.age, hairHex = o.hair || '#1e1814', browHex = o.brow || (old ? shade(hairHex, .9) : hairHex);
  const F = { fem, jaw: fem ? .22 : .17, nose: fem ? .85 : (kid ? .75 : 1), chin: fem ? .7 : 1, mus: !!o.mustache, stub: o.stubble ? 1 : 0, age: old ? 1 : 0, blush: fem ? 1.2 : .8,
    front: fem ? .078 : .083, side: fem ? .016 : .024, back: o.longHair ? -.12 : (fem ? -.1 : -.085), hair: !o.bald };
  F.hthr = z => hairThr(z, F);
  const skinHex = '#' + skMat.color.getHexString();
  const tex = canvasTex(4, 4, gg => { gg.fillStyle = skinHex; gg.fillRect(0, 0, 4, 4); });
  const headMat = patch(new THREE.MeshStandardMaterial({ map: tex, roughness: .56, normalMap: skinNrm, normalScale: new THREE.Vector2(.22, .22) }), false);
  const head = new THREE.Mesh(headGeo(F), headMat); head.morphTargetInfluences = [0]; g.add(head);
  // Orejas
  for (const s of [-1, 1]) {
    const e = ball(.03, skMat, s * .0738, HEAD_C - .006, -.006, g, .3, 1, .62); e.rotation.y = s * .3;
    ball(.017, M(shade(skinHex, .82), { roughness: .6 }), s * .0765, HEAD_C - .006, -.003, g, .2, .75, .5).rotation.y = s * .3;
  }
  // Ojos: blanco, iris y pupila, metidos en la cuenca; párpados que parpadean con pestañas.
  const FN = Object.assign({}, F, { noSock: true });
  const ez = surfAt(EYE_X, EYE_Y, FN) - .0122, R = .0115, irisHex = o.eyes || '#3b2618';
  const scl = EYE_MAT.s || (EYE_MAT.s = M('#c4b9ab', { roughness: .18 })), pup = EYE_MAT.p || (EYE_MAT.p = M('#060505', { roughness: .1 }));
  const iris = M(irisHex, { roughness: .2 }), lidM = M(shade(skinHex, .93), { roughness: .6 }), lash = EYE_MAT.l || (EYE_MAT.l = M('#0d0a08', { roughness: .8 }));
  const lids = [];
  for (const s of [-1, 1]) {
    const ex = s * EYE_X, ey = HEAD_C + EYE_Y;
    ball(R, scl, ex, ey, ez, g);
    ball(.0058, iris, ex, ey, ez + R - .0016, g, 1, 1, .32);
    ball(.0027, pup, ex, ey, ez + R + .0001, g, 1, 1, .3);
    const lg = new THREE.Group(); lg.position.set(ex, ey, ez); g.add(lg);
    const up = new THREE.Mesh(new THREE.SphereGeometry(R + .0007, 18, 8, 0, Math.PI, 0, 1.3), lidM); lg.add(up);
    const lt = new THREE.Mesh(new THREE.TorusGeometry((R + .0008) * Math.sin(1.3), .0007, 4, 14, Math.PI), lash); lt.rotation.x = Math.PI / 2; lt.position.y = (R + .0007) * Math.cos(1.3); lg.add(lt);
    lg.rotation.x = -.06; lids.push(lg);
    const lo = new THREE.Mesh(new THREE.SphereGeometry(R + .0006, 18, 6, 0, Math.PI, Math.PI - 1.19, 1.19), lidM); lo.position.set(ex, ey, ez); g.add(lo);
  }
  // Boca: una franja curva oscura sobre la línea de los labios; la quijada (morph) baja con la voz.
  const mg = new THREE.PlaneGeometry(.04, 1, 12, 1), mp = mg.attributes.position;
  for (let i = 0; i < mp.count; i++) mp.setZ(i, surfAt(mp.getX(i), MOUTH_Y, F) + .0009);
  const mouth = new THREE.Mesh(mg, new THREE.MeshStandardMaterial({ map: mouthTex, transparent: true, depthWrite: false, roughness: .7, polygonOffset: true, polygonOffsetFactor: -2 }));
  mouth.position.set(0, HEAD_C + MOUTH_Y - .0004, 0); mouth.scale.y = .0016; mouth.renderOrder = 2; g.add(mouth);
  // Pelo con mechones (sigue la forma del cráneo y se mete bajo la piel en la orilla)
  const hairMat = M(hairHex, { roughness: .52, normalMap: hairNrm, normalScale: new THREE.Vector2(.9, .9) });
  if (F.hair) {
    const vol = o.cap || o.hat ? .003 : short ? .007 : .009, crown = o.cap || o.hat ? 0 : .004;
    g.add(new THREE.Mesh(headGeo(F, 0, (z, fy) => fy > F.hthr(z) - .006, (z, fy) => .0005 + vol * sstep(F.hthr(z) - .004, F.hthr(z) + .014, fy) + crown * sstep(.05, .11, fy)), hairMat));
  }
  if (o.longHair) mesh(new THREE.CapsuleGeometry(.06, .2, 4, 12), hairMat, 0, HEAD_C - .14, -.06, g, 1.25, 1, .55);
  if (o.bun) ball(.042, hairMat, 0, HEAD_C - .045, -.112, g, 1, .9, .9);
  if (o.ponytail) { const p = mesh(new THREE.CapsuleGeometry(.026, .2, 4, 10), hairMat, 0, HEAD_C - .13, -.122, g, 1, 1, .9); p.rotation.x = .28; ball(.012, M(o.bandana || '#3a2a20', { roughness: .7 }), 0, HEAD_C - .035, -.108, g, 1.6, 1, 1.2); }
  if (o.braid) { const cv = new THREE.CatmullRomCurve3([[.05, -.02, -.06], [.07, -.08, -.03], [.085, -.16, .03], [.09, -.27, .07], [.088, -.38, .085]].map(([x, y, z]) => new THREE.Vector3(x, HEAD_C + y, z))), tg = new THREE.TubeGeometry(cv, 40, .018, 10), tp = tg.attributes.position, tn = tg.attributes.normal, uv = tg.attributes.uv;
    for (let i = 0; i < tp.count; i++) { const t = uv.getX(i), k = (.75 + .25 * Math.abs(Math.sin(t * 60 + uv.getY(i) * 6.28))) * (1 - t * .45); tp.setXYZ(i, tp.getX(i) + tn.getX(i) * .018 * (k - 1), tp.getY(i) + tn.getY(i) * .018 * (k - 1), tp.getZ(i) + tn.getZ(i) * .018 * (k - 1)); } tg.computeVertexNormals(); g.add(new THREE.Mesh(tg, hairMat)); }
  if (o.hat) { // sombrero de ala ancha: copa a la medida de la cabeza
    const hm = M(o.hat, { roughness: .85 }); hm.side = THREE.DoubleSide; const Rb = o.brim || .29;
    const prof = [[Rb, .034], [Rb * .9, .008], [.1, 0], [.097, .02], [.09, .12], [.066, .143], [0, .134]].map(([x, y]) => new THREE.Vector2(x, y));
    mesh(new THREE.LatheGeometry(prof, 28), hm, 0, HEAD_C + .043, -.004, g, .9, 1, 1);
    mesh(new THREE.CylinderGeometry(.0975, .0975, .026, 28, 1, true), M(o.band || '#3a2a20', { roughness: .7, side: THREE.DoubleSide }), 0, HEAD_C + .056, -.004, g, .9, 1, 1);
  }
  if (o.cap) { // gorra: copa que abraza el cráneo + visera curva + botón
    const cm = M(o.cap, { roughness: .78, normalMap: clothNrm, normalScale: new THREE.Vector2(.5, .5) });
    const ct = z => z > 0 ? lerp(.022, .032, sstep(.2, .7, z)) : lerp(.022, -.008, sstep(-.1, -.6, z));
    g.add(new THREE.Mesh(headGeo(F, 0, (z, fy) => fy > ct(z), (z, fy) => .0025 + .007 * sstep(ct(z), ct(z) + .012, fy) + .0015 * sstep(.06, .11, fy)), cm));
    const vz = surfAt(0, .042, F);
    const vg = new THREE.CylinderGeometry(.08, .08, .005, 24, 1, false, -1.1, 2.2), vp = vg.attributes.position; for (let i = 0; i < vp.count; i++) vp.setY(i, vp.getY(i) - 1.3 * vp.getX(i) * vp.getX(i)); vg.computeVertexNormals();
    const v = mesh(vg, cm, 0, HEAD_C + .045, vz - .05, g, 1, 1, 1.35); v.rotation.x = .12;
    ball(.008, cm, 0, HEAD_C + .124, -.004, g, 1, .5, 1);
  }
  if (o.shades) { const sm = M('#0b0b0b', { roughness: .08, metalness: .5 }), lz = surfAt(EYE_X, EYE_Y + .004, F) + .0105; for (const s of [-1, 1]) ball(.0215, sm, s * .033, HEAD_C + EYE_Y + .002, lz, g, 1.25, .88, .25); mesh(new THREE.BoxGeometry(.024, .004, .004), sm, 0, HEAD_C + EYE_Y + .009, lz + .001, g); for (const s of [-1, 1]) mesh(new THREE.BoxGeometry(.003, .003, .09), sm, s * .073, HEAD_C + EYE_Y + .006, lz - .045, g); }
  const paint = () => { const t = faceTex(F, skinHex, hairHex, browHex); headMat.map = t; tex.dispose(); };
  FACE_Q.push(paint);
  return { head, mouth, lids, kid, paint };
}
function makeFigure(o = {}) {
  // Persona de la época (1983): cuerpo con hombros y cintura, cara con mandíbula, cejas y orejas,
  // y ropa que se reconoce de lejos (chamarra, traje, overol, rebozo, sombrero, botas, cinturón).
  const g = new THREE.Group(), DS = THREE.DoubleSide, fem0 = !!(o.ponytail || o.bun || o.braid || o.dress || o.fem);
  const sk = M(o.skin || '#a8775a', { roughness: .58 }), skD = M(shade(o.skin || '#a8775a', .78), { roughness: .6 }), sh = MC(o.shirt || '#d8d2c4', .88), pa = MC(o.pants || '#3b4a5e', .92);
  const hr = M(o.hair || '#1e1814', { roughness: .75 }), shoe = M(o.boots || '#3a2a1e', { roughness: .62 });
  const jk = o.jacket ? MC(o.jacket, o.leather ? .45 : .85, { metalness: o.leather ? .05 : 0 }) : null, sleeve = jk || sh;
  const mesh = (geo, mat, x, y, z, p = g, sx = 1, sy = 1, sz = 1) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); p.add(m); return m; };
  const ball = (r, mat, x, y, z, p, sx, sy, sz) => mesh(new THREE.SphereGeometry(r, 16, 12), mat, x, y, z, p, sx, sy, sz);
  const cyl = (rt, rb, h, mat, x, y, z, p, sx, sy, sz, open, t0 = 0, tl = Math.PI * 2) => mesh(new THREE.CylinderGeometry(rt, rb, h, 18, 1, !!open, t0, tl), mat, x, y, z, p, sx, sy, sz);
  const cap = (r, len, mat, x, y, z, p, sx, sy, sz) => mesh(new THREE.CapsuleGeometry(r, len, 5, 14), mat, x, y, z, p, sx, sy, sz);
  const lathe = (pts, mat, y, p, sz = 1) => mesh(new THREE.LatheGeometry(pts.map(([r, h]) => new THREE.Vector2(r, h)), 22), mat, 0, y, 0, p, 1, 1, sz);
  // Piernas (muslo más grueso que el tobillo) y botas.
  const legL = new THREE.Group(), legR = new THREE.Group();
  for (const [lg, x] of [[legL, -.092], [legR, .092]]) {
    lg.position.set(x, .93, 0); g.add(lg);
    lathe([[0, -.73], [.071, -.725], [.066, -.69], [.06, -.62], [.064, -.52], [.06, -.42], [.064, -.36], [.074, -.24], [.081, -.12], [.084, -.03], [.07, .03], [0, .05]], pa, 0, lg, .95); // pierna entera (muslo, rodilla, pantorrilla y bastilla)
    cyl(.058, .062, .16, shoe, 0, -.78, .005, lg);                 // caña de la bota
    ball(.064, shoe, 0, -.875, .045, lg, .95, .62, 1.75);           // pie
  }
  if (o.dress) cyl(.17, .3, .66, sh, 0, .56, 0, g, 1, 1, .9).material = Object.assign(sh.clone(), { side: DS });
  cyl(.165, .15, .18, pa, 0, 1.0, 0, g, 1, 1, .74);                 // cadera
  // Torso: ancho de hombros, angosto de cintura.
  const TORSO = [[0, 0], [.153, .005], [.156, .06], [.148, .14], [.158, .22], [.176, .3], [.186, .36], [.184, .41], [.16, .445], [.115, .475], [.075, .5], [.058, .52], [0, .525]];
  lathe(TORSO, sh, 1.03, g, .66); // cintura, pecho y hombros
  const torsoZ = y => { const h = y - 1.03; for (let i = 1; i < TORSO.length; i++) if (TORSO[i][1] >= h) { const [r0, h0] = TORSO[i - 1], [r1, h1] = TORSO[i]; return lerp(r0, r1, (h - h0) / (h1 - h0)) * .66; } return 0; }; // cintura, pecho y hombros
    if (!jk && !o.rebozo && !o.dress) { // cuello de camisa, botones
    cyl(fem0 ? .058 : .066, fem0 ? .063 : .072, .032, Object.assign(sh.clone(), { side: DS }), 0, 1.512, -.006, g, 1, 1, 1, true, .18, Math.PI * 2 - .36); // cuello de la camisa
    for (let i = 0; i < 4; i++) ball(.0055, M('#d8d0c0', { roughness: .4 }), 0, 1.43 - i * .09, torsoZ(1.43 - i * .09) + .002, g, 1, 1, .5);
  }
  if (o.belt !== false && !o.dress) { const bm = M('#2b1d14', { roughness: .5 }); cyl(.163, .163, .045, bm, 0, 1.08, 0, g, 1, 1, .76); mesh(new THREE.BoxGeometry(.055, .038, .012), M('#c9a24a', { roughness: .25, metalness: .8 }), 0, 1.08, .125); }
  if (jk) { // chamarra o saco abierto al frente
    mesh(new THREE.LatheGeometry([[.168, -.07], ...TORSO.slice(1, -1)].map(([r, h]) => new THREE.Vector2(r * 1.07 + .004, h)), 28, .24, Math.PI * 2 - .48), Object.assign(jk.clone(), { side: DS }), 0, 1.03, 0, g, 1, 1, .66);
    for (const sx of [-1, 1]) mesh(new THREE.BoxGeometry(.045, .16, .006), jk, sx * .052, 1.4, torsoZ(1.4) * 1.07 + .006, g).rotation.set(-.22, sx * .12, sx * .42); // solapas
    if (o.tie) mesh(new THREE.BoxGeometry(.035, .28, .01), M(o.tie, { roughness: .6 }), 0, 1.33, .102);
  }
  if (o.rebozo) { const rm = M(o.rebozo, { roughness: .95 }); rm.side = DS; cyl(.215, .26, .3, rm, 0, 1.36, 0, g, 1, 1, .72, true, .25, Math.PI * 2 - .5); ball(.16, rm, 0, 1.48, -.01, g, 1.4, .35, .85); }
  if (o.bandana) { const bm = M(o.bandana, { roughness: .8 }); mesh(new THREE.TorusGeometry(.06, .022, 8, 18), bm, 0, 1.5, .005, g).rotation.x = Math.PI / 2; mesh(new THREE.ConeGeometry(.05, .09, 3), bm, 0, 1.44, .07, g, 1, 1, .4).rotation.x = Math.PI; }
  // Brazos: manga (o piel si es manga corta) y mano.
  const armL = new THREE.Group(), armR = new THREE.Group();
  for (const [ar, x] of [[armL, -.206], [armR, .206]]) {
    ar.position.set(x, 1.45, 0); g.add(ar);
    lathe([[0, -.3], [.044, -.29], [.045, -.25], [.048, -.16], [.053, -.07], [.056, -.02], [.054, .005], [.045, .022], [.028, .032], [0, .036]], sleeve, 0, ar, 1); // hombro y brazo
    const fa = new THREE.Group(); fa.position.set(0, -.3, 0); ar.add(fa); ar.userData.fore = fa; // codo: el antebrazo dobla aquí
    if (o.short) { cyl(.062, .06, .1, sleeve, 0, -.2, 0, ar); ball(.045, sk, 0, 0, 0, fa); cap(.044, .26, sk, 0, -.15, .005, fa); } // manga corta
    else { ball(.047, sleeve, 0, 0, 0, fa); cap(.044, .24, sleeve, 0, -.14, .005, fa); } // antebrazo
    ball(.04, sk, 0, -.32, .012, fa, .62, 1.25, 1.05);              // mano
    ball(.017, sk, 0, -.30, .042, fa, .9, 1.6, .9);                 // pulgar
  }
  cyl(fem0 ? .05 : .058, fem0 ? .058 : .068, .13, sk, 0, 1.545, -.006, g);   // cuello
  const n0 = g.children.length;                                     // de aquí en adelante todo es cabeza
  const HD = buildHead(g, o, sk, mesh, ball), head = HD.head, mouth = HD.mouth;
  // La cabeza gira sobre el cuello: se mueven juntas cara, pelo, sombrero y boca.
  const NECK = 1.53, headG = new THREE.Group(); headG.position.y = NECK;
  for (const m of g.children.slice(n0)) { m.position.y -= NECK; headG.add(m); }
  g.add(headG); if (HD.kid) headG.scale.setScalar(1.22);
  g.scale.setScalar(o.scale || 1);
  g.userData = { armL, armR, legL, legR, head, headG, mouth, lids: HD.lids, paint: HD.paint, mouthY0: mouth.position.y, bk: 1 + Math.random() * 3, wave: 0, walk: 0, talk: 0, open: 0, yaw: 0, pitch: 0, look: null, ph: Math.random() * 9 };
  g.traverse(m => { if (m.isMesh) m.castShadow = true; });
  return g;
}
const _lk = new THREE.Vector3();
function animFigure(f, t, dt = 1 / 60) {
  const u = f.userData, k = Math.min(1, dt * 12);
  if (u.paint) { if (!u.paint.done) { u.paint(); u.paint.done = 1; } u.paint = null; }
  // Boca: sigue el volumen de la voz (u.talk 0..1), con un poco de inercia para que no tiemble.
  u.open += ((u.talk || 0) - u.open) * k; u.mouth.scale.y = .0016 + u.open * .011; u.mouth.position.y = u.mouthY0 - u.open * .0055; u.head.morphTargetInfluences[0] = u.open;
  // Parpadeo cada pocos segundos.
  u.bk -= dt; if (u.bk < 0) u.bk = 2.2 + Math.random() * 4.5; const bp = u.bk < .16 ? Math.sin(u.bk / .16 * Math.PI) : 0; for (const l of u.lids) l.rotation.x = -.04 + .72 * bp;
  // Gestos al hablar: manos que acompañan las frases, cabeza que asiente.
  const tk = u.open, g1 = Math.sin(t * 2.3 + u.ph), g2 = Math.sin(t * 1.7 + u.ph * 2);
  u.armR.rotation.z = u.wave ? 2.6 + Math.sin(t * 9 + u.ph) * .35 : .06 + Math.sin(t * 1.3 + u.ph) * .03 + tk * (.25 + .2 * g1);
  u.armL.rotation.z = -.06 - tk * (.12 + .1 * g2);
  const wk = u.walk || 0, s = wk ? Math.sin(t * 7 * Math.max(1, wk * .85) + u.ph) * .5 * Math.min(1.5, wk) : 0; u.legL.rotation.x = s; u.legR.rotation.x = -s;
  u.armL.rotation.x = -s * .7 - tk * (.35 + .25 * g2); u.armR.rotation.x = u.wave ? 0 : s * .7 - tk * (.5 + .3 * g1);
  // Poses de acción: cargar una caja, abrazar.
  if (!u.box && u.carry) { u.box = new THREE.Mesh(new THREE.BoxGeometry(.42, .3, .34), M('#9a7a52', { roughness: .9 })); u.box.position.set(0, 1.12, .36); u.box.castShadow = true; f.add(u.box); }
  if (u.box) u.box.visible = !!u.carry;
  // Codos: un poco doblados siempre, más al caminar y al hablar con las manos.
  const fL = u.armL.userData.fore, fR = u.armR.userData.fore;
  if (fL && fR) {
    fL.rotation.set(-.18 - Math.abs(s) * .35 - tk * (.55 + .3 * g2), 0, 0);
    fR.rotation.set(u.wave ? -.2 : -.18 - Math.abs(s) * .35 - tk * (.7 + .35 * g1), 0, u.wave ? -.5 + Math.sin(t * 9 + u.ph) * .45 : 0);
    if (u.wave) u.armR.rotation.z = 2.3 + Math.sin(t * 4.5 + u.ph) * .08;
  }
  if (u.carry) { u.armL.rotation.set(-.45, 0, .12); u.armR.rotation.set(-.45, 0, -.12); if (fL) { fL.rotation.set(-1.15, 0, 0); fR.rotation.set(-1.15, 0, 0); } u.box.position.set(0, 1.12 + Math.abs(s) * .03, .36); }
  if (u.hug) { const b = Math.sin(t * 1.4 + u.ph) * .04; u.armL.rotation.set(-1.05 + b, 0, -.42); u.armR.rotation.set(-1.05 - b, 0, .42); if (fL) { fL.rotation.set(-.15, 0, 1.25); fR.rotation.set(-.15, 0, -1.25); } }
  if (wk) f.position.y += 0; // (la altura la pone quien la mueve)
  // Mirar: voltea la cabeza hacia quien habla o a quien le habla (sin pasarse de lo natural).
  let ty = Math.sin(t * .37 + u.ph) * .12, tp = Math.sin(t * .29 + u.ph) * .03;
  if (u.look) {
    f.updateWorldMatrix(true, false); _lk.copy(u.look); f.worldToLocal(_lk); _lk.y -= 1.6;
    ty = Math.max(-.85, Math.min(.85, Math.atan2(_lk.x, _lk.z))); tp = Math.max(-.35, Math.min(.35, -Math.atan2(_lk.y, Math.hypot(_lk.x, _lk.z))));
  }
  const kk = Math.min(1, dt * 4); u.yaw += (ty - u.yaw) * kk; u.pitch += (tp + Math.sin(t * 6.3 + u.ph) * tk * .06 - u.pitch) * kk;
  u.headG.rotation.set(u.pitch, u.yaw, Math.sin(t * .5 + u.ph) * .02);
  u.headG.position.y = 1.53 + Math.sin(t * 1.6 + u.ph) * .004;     // respiración
}

/* ---------- Vehículos ---------- */
function makeTruck(hex) {
  const g = new THREE.Group(), paint = M(hex, { roughness: .5, metalness: .3 }), dark = M('#1b1a18', { roughness: .95 }), gl = M('#1a232b', { roughness: .1 });
  box(2.4, 2.3, 1.9, paint, 0, 1.75, -4.1, g); box(2.2, .9, .06, gl, 0, 2.2, -5.07, g);
  box(2.5, 2.7, 7, M('#b8b2a4', { roughness: .7 }), 0, 2.05, .6, g); box(2.5, .3, 9, dark, 0, .55, -.3, g);
  for (const z of [-3.9, 1.6, 3.2]) for (const x of [-1.05, 1.05]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(.5, .5, .4, 12), dark); w.rotation.z = Math.PI / 2; w.position.set(x, .5, z); g.add(w); }
  for (const x of [-.85, .85]) { const h = new THREE.Mesh(new THREE.SphereGeometry(.14, 8, 6), glowMat('#fff2d0', 8)); h.position.set(x, 1.1, -5.08); g.add(h); const c = lightCone(55, 9, '#fff0cc'); c.position.copy(h.position); c.rotation.x = -.06; g.add(c); const tl = new THREE.Mesh(new THREE.SphereGeometry(.1, 6, 4), glowMat('#ff2a1a', 6)); tl.position.set(x * 1.2, .9, 4.15); g.add(tl); }
  g.traverse(m => { if (m.isMesh && !m.material.isShaderMaterial) m.castShadow = true; }); g.visible = false; scene.add(g); return g;
}
function makeCar(hex = '#0d0e10') {
  const g = new THREE.Group(), paint = M(hex, { roughness: .22, metalness: .6, envMapIntensity: 1.4 }), dark = M('#151515', { roughness: .95 }), gl = M('#11161b', { roughness: .05 }), chrome = M('#cfd0d2', { roughness: .2, metalness: .9 });
  box(2, .7, 5.4, paint, 0, .72, 0, g); box(1.8, .62, 2.6, paint, 0, 1.36, .25, g); box(1.72, .5, 2.4, gl, 0, 1.38, .25, g).scale.set(1.05, .95, 1.02);
  box(2.02, .12, .1, chrome, 0, .5, -2.72, g); box(2.02, .12, .1, chrome, 0, .5, 2.72, g);
  for (const [x, z] of [[-.9, -1.7], [.9, -1.7], [-.9, 1.7], [.9, 1.7]]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(.36, .36, .25, 14), dark); w.rotation.z = Math.PI / 2; w.position.set(x, .36, z); g.add(w); }
  for (const x of [-.7, .7]) { const h = new THREE.Mesh(new THREE.SphereGeometry(.11, 8, 6), glowMat('#fff6e0', 9)); h.position.set(x, .78, -2.74); g.add(h); const c = lightCone(40, 7, '#fff3d6'); c.position.copy(h.position); c.rotation.x = -.08; g.add(c); }
  g.traverse(m => { if (m.isMesh && !m.material.isShaderMaterial) m.castShadow = true; }); g.visible = false; scene.add(g); return g;
}

/* ---------- Lluvia y relámpagos ---------- */
const RAINN = 2600;
const rain = (() => {
  const P = new Float32Array(RAINN * 6), E = new Float32Array(RAINN * 2);
  for (let i = 0; i < RAINN; i++) { const x = Math.random() * 70, y = Math.random() * 50, z = Math.random() * 70; P.set([x, y, z, x, y, z], i * 6); E[i * 2 + 1] = 1; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('aE', new THREE.BufferAttribute(E, 1));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uCam: { value: new THREE.Vector3() }, uT: { value: 0 }, uC: { value: new THREE.Color('#9aa7b8') }, uVel: { value: new THREE.Vector3() } },
    vertexShader: `attribute float aE; uniform vec3 uCam, uVel; uniform float uT; varying float vE;
      void main(){ vec3 box = vec3(70.0, 50.0, 70.0); vec3 p = position + vec3(uT * 4.0, -uT * 22.0, uT * 1.5) - uVel * uT;
        p = mod(p - uCam + box * 0.5, box) - box * 0.5 + uCam; p += (vec3(4.0, -22.0, 1.5) - uVel) * 0.045 * aE; vE = aE;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
    fragmentShader: `uniform vec3 uC; varying float vE; void main(){ gl_FragColor = vec4(uC, 0.32 * (1.0 - vE * 0.6)); }` });
  const l = new THREE.LineSegments(g, m); l.frustumCulled = false; l.visible = false; scene.add(l); return l;
})();
let flashT = 0, nextBolt = 4, stormOn = false;
function setStorm(on) { stormOn = on; rain.visible = on; nextBolt = 3 + Math.random() * 4; }
function stormTick(dt) {
  if (!stormOn) { flashT = 0; return; }
  rain.material.uniforms.uCam.value.copy(camera.position); rain.material.uniforms.uT.value = T;
  nextBolt -= dt; if (nextBolt < 0) { nextBolt = 5 + Math.random() * 9; flashT = .35; setTimeout(thunder, 500 + Math.random() * 1800); }
  flashT = Math.max(0, flashT - dt);
}

/* ---------- Luces de la avioneta y del coche ---------- */
const landLight = new THREE.SpotLight('#fff1d6', 0, 520, .32, .55, 1.15); landLight.position.set(0, 1.05, -2.5);
const carLight = new THREE.SpotLight('#fff3d6', 0, 120, .45, .5, 1.2); scene.add(carLight, carLight.target);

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
const RADIO_LCD = { c: null, tex: null, text: 'XEZOP  98.5 FM', x: 0 };
function drawRadioLCD(dt) {
  const c = RADIO_LCD.c; if (!c) return; const g = c.getContext('2d');
  g.fillStyle = '#081208'; g.fillRect(0, 0, c.width, c.height);
  g.font = '700 64px Courier New,monospace'; g.fillStyle = '#5cff7a'; g.textBaseline = 'middle';
  const t = RADIO_LCD.text, w = g.measureText(t).width;
  if (w <= c.width - 20) { g.textAlign = 'center'; g.fillText(t, c.width / 2, c.height / 2 + 4); }
  else { RADIO_LCD.x = (RADIO_LCD.x + dt * 110) % (w + 120); g.textAlign = 'left'; g.fillText(t, c.width - RADIO_LCD.x, c.height / 2 + 4); g.fillText(t, c.width - RADIO_LCD.x + w + 120, c.height / 2 + 4); }
  RADIO_LCD.tex.needsUpdate = true;
}
function setRadioText(t) { RADIO_LCD.text = (t || 'XEZOP  98.5 FM').toUpperCase(); RADIO_LCD.x = 0; drawRadioLCD(0); }
// Pintura y mejoras de la Golondrina (se compran en el hangar del mundo abierto).
const PAINT = { stripe: '#9c2a22', trim: '#c8a15a' }, UP = { motor: 0, tren: 0, plane: 'golondrina' };
// Dos avionetas: la Golondrina (ágil) y el Cóndor (grande, rápido, carga más; se compra en el hangar).
const PLANES = {
  golondrina: { thr: 1, roll: 1, pitch: 1, liftV: 25, drag: 1, loadK: 1, reg: 'XB-ZOP' },
  condor: { thr: 1.34, roll: .74, pitch: .82, liftV: 28.5, drag: .9, loadK: .4, reg: 'XB-CDR' },
};
const PL = () => PLANES[UP.plane] || PLANES.golondrina;
let repaint = null;
function buildPlane() {
  const drawSkin = (g, w, h) => {
    g.fillStyle = '#f1eee6'; g.fillRect(0, 0, w, h);
    const grd = g.createLinearGradient(0, 0, w, 0); // ligera suciedad abajo
    grd.addColorStop(0, 'rgba(120,100,70,.25)'); grd.addColorStop(.12, 'rgba(120,100,70,0)'); grd.addColorStop(.88, 'rgba(120,100,70,0)'); grd.addColorStop(1, 'rgba(120,100,70,.25)');
    g.fillStyle = grd; g.fillRect(0, 0, w, h);
    for (const [a, b, c] of [[.165, .215, PAINT.stripe], [.223, .233, PAINT.trim], [.785, .835, PAINT.stripe], [.767, .777, PAINT.trim]]) { g.fillStyle = c; g.fillRect(a * w, 0, (b - a) * w, h * .94); }
    g.fillStyle = '#1b2026'; // ventanas
    const win = (u0, u1, v0, v1) => { g.beginPath(); g.roundRect(u0 * w, (1 - v1) * h, (u1 - u0) * w, (v1 - v0) * h, 18); g.fill(); };
    win(.28, .4, .3, .4); win(.28, .4, .41, .5); win(.6, .72, .3, .4); win(.6, .72, .41, .5);
    g.strokeStyle = 'rgba(60,60,60,.35)'; g.lineWidth = 3; for (const v of [.2, .52, .7]) { g.beginPath(); g.moveTo(0, (1 - v) * h); g.lineTo(w, (1 - v) * h); g.stroke(); }
    // remaches y suciedad de escape en la panza
    g.fillStyle = 'rgba(70,70,70,.25)'; for (const v of [.2, .52, .7]) for (let x = 0; x < w; x += 9) g.fillRect(x, (1 - v) * h - 6, 2, 2);
    const ex = g.createLinearGradient(0, 0, w * .12, 0); ex.addColorStop(0, 'rgba(40,35,30,.45)'); ex.addColorStop(1, 'rgba(40,35,30,0)'); g.fillStyle = ex; g.fillRect(0, h * .45, w * .12, h * .45);
    // matrícula mexicana privada en los dos lados, leyendo de cola a nariz
    const reg = (u, rot) => {
      g.save(); g.translate(u * w, (1 - .675) * h); g.rotate(rot); g.font = '700 86px Helvetica,Arial'; g.textAlign = 'center'; g.textBaseline = 'middle';
      const RG = PL().reg, tw = g.measureText(RG).width; g.scale(300 / tw, 1); g.fillStyle = '#1d1f22'; g.fillText(RG, 0, 0); g.restore();
    };
    reg(.29, Math.PI / 2); reg(.71, -Math.PI / 2);
  };
  const skin = canvasTex(1024, 2048, drawSkin);
  const body = new THREE.MeshStandardMaterial({ map: skin, roughness: .38, metalness: .15 });
  const white = new THREE.MeshStandardMaterial({ color: '#f1eee6', roughness: .4, metalness: .15 });
  const red = new THREE.MeshStandardMaterial({ color: '#9c2a22', roughness: .4, metalness: .15 });
  const dark = new THREE.MeshStandardMaterial({ color: '#222', roughness: .7, metalness: .3 });
  const rubber = new THREE.MeshStandardMaterial({ color: '#1c1a18', roughness: .95 });
  const metal = new THREE.MeshStandardMaterial({ color: '#b7b9bb', roughness: .3, metalness: .85 });
  const glass = new THREE.MeshStandardMaterial({ color: '#1d2a36', roughness: .04, metalness: .1, envMapIntensity: 1.6 });
  [body, white, red, dark, rubber, metal, glass].forEach(m => patch(m, false));
  repaint = () => { const c = skin.image; drawSkin(c.getContext('2d'), c.width, c.height); skin.needsUpdate = true; red.color.set(PAINT.stripe); };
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
  const blades = []; for (const a of [0, Math.PI, 0]) { const bl = new THREE.Mesh(new THREE.BoxGeometry(.13, .95, .035), dark); bl.position.y = .5; const pv = new THREE.Group(); pv.rotation.z = a; pv.add(bl); bl.rotation.y = .35; prop.add(pv); blades.push(pv); }
  blades[2].visible = false; plane.userData.blades = blades;
  const disc = new THREE.Mesh(new THREE.CircleGeometry(1.02, 40), new THREE.MeshBasicMaterial({ color: '#cfc8bb', transparent: true, opacity: 0, depthWrite: false }));
  prop.add(disc); exterior.add(prop); plane.userData.prop = prop; plane.userData.disc = disc;
  // Luces de navegación (roja izquierda, verde derecha, blanca en la cola), antena y escape
  for (const [x, y, z, c] of [[-5.5, WY + .05, -.3, '#ff2a1a'], [5.5, WY + .05, -.3, '#29ff6a'], [0, AX + 1.62, 5.0, '#ffffff']]) {
    const l = new THREE.Mesh(new THREE.SphereGeometry(.06, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(6) })); l.position.set(x, y, z); exterior.add(l); (plane.userData.navs = plane.userData.navs || []).push(l);
  }
  exterior.add(cyl(new THREE.Vector3(0, WY + .08, .6), new THREE.Vector3(0, WY + .7, 1.0), .012, dark));
  exterior.add(cyl(new THREE.Vector3(.3, AX - .5, -2.4), new THREE.Vector3(.33, AX - .62, -1.7), .045, metal));
  // Piezas que solo lleva el Cóndor: góndola de carga en la panza, puntas de ala largas, aleta dorsal y escape doble
  const cd = new THREE.Group(); cd.name = 'condorParts'; cd.visible = false; exterior.add(cd);
  const podG = new THREE.CapsuleGeometry(.36, 2.4, 6, 14); podG.rotateX(Math.PI / 2); podG.scale(1.25, .78, 1);
  const pod = new THREE.Mesh(podG, white); pod.position.set(0, AX - .78, -.25); cd.add(pod);
  for (const z of [-.9, .5]) cd.add(cyl(new THREE.Vector3(0, AX - .5, z), new THREE.Vector3(0, AX - .62, z), .06, metal));
  for (const s of [-1, 1]) { const ext = new THREE.Mesh(airfoil(1.3, 1.1, .12), white); ext.position.set(s > 0 ? 6.6 : -5.5, WY + .01, -.8); cd.add(ext); const wl = new THREE.Mesh(new THREE.BoxGeometry(.05, .45, 1.1), red); wl.position.set(s * 6.62, WY + .2, -.25); cd.add(wl); }
  const dors = new THREE.Shape(); dors.moveTo(1.6, 0); dors.lineTo(3.7, 0); dors.lineTo(3.7, .22); dors.closePath();
  const dg = new THREE.ExtrudeGeometry(dors, { depth: .06, bevelEnabled: false }); dg.rotateY(-Math.PI / 2); const dm = new THREE.Mesh(dg, red); dm.position.set(.03, AX + .55, 0); cd.add(dm);
  cd.add(cyl(new THREE.Vector3(-.3, AX - .5, -2.4), new THREE.Vector3(-.33, AX - .62, -1.7), .045, metal));
  exterior.traverse(o => { if (o.isMesh && o !== disc) { o.castShadow = true; o.receiveShadow = true; } });
  plane.userData.hideInCockpit = [fus, ws];
  plane.add(landLight, landLight.target); landLight.target.position.set(0, -6, -60);
  prop.name = 'prop'; disc.name = 'disc';
  buildCockpit(dark, metal);
}
// El Cuervo: la misma avioneta, pintada de negro con franjas doradas.
function buildRival() { G.rival = makeRivalPlane('#141518', '#a8873e'); G.poetaPlane = makeRivalPlane('#efebe0', '#b8963e', .45); }
function makeRivalPlane(bodyHex, trimHex, rough = .32) {
  const r = exterior.clone(true), black = patch(new THREE.MeshStandardMaterial({ color: bodyHex, roughness: rough, metalness: .3 }), false), gold = patch(new THREE.MeshStandardMaterial({ color: trimHex, roughness: .35, metalness: .7 }), false);
  r.traverse(o => { if (!o.isMesh || o.material.isMeshBasicMaterial) return; const hx = o.material.color.getHexString(); if (o.material.map || hx === 'f1eee6') o.material = black; else if (hx === '9c2a22') o.material = gold; });
  const g = new THREE.Group(); g.add(r); g.userData.prop = r.getObjectByName('prop'); r.getObjectByName('disc').visible = false; g.visible = false; scene.add(g); return g;
}
function buildCockpit(dark, metal) {
  const beige = patch(new THREE.MeshStandardMaterial({ color: '#8c8270', roughness: .85 }), false);
  const trim = patch(new THREE.MeshStandardMaterial({ color: '#3b3630', roughness: .7 }), false);
  const leather = patch(new THREE.MeshStandardMaterial({ color: '#2e2620', roughness: .8 }), false);
  const panelTex = canvasTex(2048, 512, (g, w, h) => {
    g.fillStyle = '#2a2c2e'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 2500; i++) { g.fillStyle = `rgba(255,255,255,${Math.random() * .025})`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
    const screw = (x, y) => { g.fillStyle = '#5a5c5f'; g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); g.strokeStyle = '#222'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x - 4, y); g.lineTo(x + 4, y); g.stroke(); };
    const dial = (cx, cy, r, label, ticks, arcs) => {
      g.fillStyle = '#1b1c1d'; g.beginPath(); g.arc(cx, cy, r + 12, 0, 7); g.fill();
      for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) screw(cx + dx * (r + 4) * .78, cy + dy * (r + 4) * .78);
      g.fillStyle = '#0a0b0c'; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill();
      if (arcs) for (const [a0, a1, c] of arcs) { g.strokeStyle = c; g.lineWidth = 7; g.beginPath(); g.arc(cx, cy, r * .86, -Math.PI * 1.25 + a0 * Math.PI * 1.5 + Math.PI / 2 - Math.PI / 2, -Math.PI * 1.25 + a1 * Math.PI * 1.5); g.stroke(); }
      g.strokeStyle = '#e8e4da';
      for (let i = 0; i < ticks; i++) { const a = -Math.PI * 1.25 + i / (ticks - 1) * Math.PI * 1.5, big = i % 2 === 0; g.lineWidth = big ? 3 : 1.5; g.beginPath(); g.moveTo(cx + Math.cos(a) * r * (big ? .72 : .8), cy + Math.sin(a) * r * (big ? .72 : .8)); g.lineTo(cx + Math.cos(a) * r * .93, cy + Math.sin(a) * r * .93); g.stroke(); }
      g.fillStyle = '#d9d4c8'; g.font = '600 20px Helvetica,Arial'; g.textAlign = 'center'; g.fillText(L.t(label), cx, cy + r * .5);
      const gl = g.createLinearGradient(cx - r, cy - r, cx + r, cy + r); gl.addColorStop(0, 'rgba(255,255,255,.10)'); gl.addColorStop(.5, 'rgba(255,255,255,0)'); g.fillStyle = gl; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill();
    };
    // seis instrumentos de vuelo
    dial(200, 150, 82, 'KM/H', 15, [[.1, .55, '#3c8a3c'], [.55, .8, '#d6b12a']]); dial(380, 150, 82, '', 0); dial(560, 150, 82, 'ALT', 21);
    dial(200, 370, 82, 'GIRO', 9); dial(380, 370, 82, 'RUMBO', 25); dial(560, 370, 82, 'V/S', 13);
    // horizonte artificial
    g.save(); g.beginPath(); g.arc(380, 150, 80, 0, 7); g.clip(); g.fillStyle = '#3d6c9c'; g.fillRect(290, 60, 180, 90); g.fillStyle = '#6a4a2c'; g.fillRect(290, 150, 180, 95); g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.moveTo(310, 150); g.lineTo(450, 150); g.stroke();
    for (const k of [-2, -1, 1, 2]) { g.lineWidth = 2; g.beginPath(); g.moveTo(360, 150 + k * 16); g.lineTo(400, 150 + k * 16); g.stroke(); } g.restore();
    g.fillStyle = '#e0a020'; g.fillRect(345, 147, 70, 6); g.beginPath(); g.arc(380, 150, 6, 0, 7); g.fill();
    // radios con números verdes
    for (let i = 0; i < 3; i++) {
      const y = 70 + i * 120; g.fillStyle = '#121314'; g.fillRect(720, y, 380, 96); g.strokeStyle = '#3b3d40'; g.lineWidth = 3; g.strokeRect(720, y, 380, 96);
      g.fillStyle = '#081208'; g.fillRect(745, y + 22, 210, 52); g.fillStyle = '#5cff7a'; g.font = '700 40px Courier New,monospace'; g.textAlign = 'left'; g.fillText(['122.80', '118.30', '0 4 2 1'][i], 755, y + 62);
      for (const k of [0, 1]) { g.fillStyle = '#2c2e30'; g.beginPath(); g.arc(1005 + k * 52, y + 48, 20, 0, 7); g.fill(); g.strokeStyle = '#555'; g.stroke(); }
    }
    // motor: RPM grande y relojes chicos
    dial(1290, 190, 100, 'RPM x100', 13, [[.15, .78, '#3c8a3c'], [.92, 1, '#b03030']]);
    [['GAS IZQ', 1530, 140], ['GAS DER', 1720, 140], ['ACEITE °', 1530, 330], ['ACEITE PSI', 1720, 330]].forEach(([l, x, y]) => dial(x, y, 60, l, 5, [[.2, .8, '#3c8a3c']]));
    dial(1900, 235, 60, 'VOLTS', 5);
    // switches y letrero
    for (let i = 0; i < 9; i++) { const x = 760 + i * 44; g.fillStyle = '#15161a'; g.fillRect(x - 12, 452, 24, 34); g.fillStyle = '#c9c6c0'; g.fillRect(x - 4, 444, 8, 22); }
    g.fillStyle = '#b8b2a5'; g.font = '600 18px Helvetica,Arial'; g.textAlign = 'left'; g.fillText(L.lang === 'en' ? 'MASTER   PUMP   LIGHTS   NAV   BEACON' : 'MASTER   BOMBA   LUCES   NAV   FARO', 1220, 470);
    g.fillStyle = '#c9b78a'; g.fillRect(1220, 405, 300, 30); g.fillStyle = '#2a2318'; g.font = '700 17px Helvetica,Arial'; g.fillText(L.t('XB-ZOP · MANIOBRAS PROHIBIDAS'), 1228, 426);
  });
  const dash = new THREE.Group(); dash.position.set(0, AX + .2, -1.3); cockpit.add(dash);
  const db = new THREE.Mesh(new THREE.BoxGeometry(1.18, .34, .32), trim); db.position.z = -.12; dash.add(db);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(1.1, .275), patch(new THREE.MeshStandardMaterial({ map: panelTex, roughness: .55, metalness: .1, emissive: '#ffffff', emissiveMap: panelTex, emissiveIntensity: .32 }), false)); face.position.z = .045; dash.add(face);
  // visera redondeada sobre el tablero
  const visor = new THREE.Mesh(new THREE.CylinderGeometry(.09, .09, 1.2, 14, 1, false, 0, Math.PI), patch(new THREE.MeshStandardMaterial({ color: '#2a2320', roughness: .9 }), false));
  visor.rotation.z = Math.PI / 2; visor.rotation.y = 0; visor.position.set(0, .16, -.02); dash.add(visor);
  const needleM = new THREE.MeshBasicMaterial({ color: '#f4efe0' });
  const needles = [[200, 150, .038], [560, 150, .038], [1290, 190, .046]].map(([px, py, l]) => { const n = new THREE.Mesh(new THREE.PlaneGeometry(.005, l).translate(0, l * .42, 0), needleM); n.position.set((px / 2048 - .5) * 1.1, -(py / 512 - .5) * .275, .047); dash.add(n); return n; });
  plane.userData.needles = needles;
  for (const s of [-1, 1]) {
    // poste del parabrisas, puerta, techo
    cockpit.add(cyl(new THREE.Vector3(s * .52, AX + .4, -1.36), new THREE.Vector3(s * .47, AX + .8, -.74), .018, trim));
    cockpit.add(cyl(new THREE.Vector3(s * .57, AX - .1, -.7), new THREE.Vector3(s * .51, AX + .8, -.68), .013, trim));
    const door = new THREE.Mesh(new THREE.BoxGeometry(.04, .55, 1.6), beige); door.position.set(s * .6, AX - .05, -.2); cockpit.add(door);
    // volante
    const yk = new THREE.Group(); yk.position.set(s * .25, AX + .15, -1.0);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(.24, .035, .03), leather); yk.add(bar);
    for (const k of [-1, 1]) { const gp = cyl(new THREE.Vector3(k * .12, -.02, 0), new THREE.Vector3(k * .125, .09, -.01), .019, dark); yk.add(gp); }
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, .03, 14), leather); hub.rotation.x = Math.PI / 2; yk.add(hub);
    yk.add(cyl(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0, -.28), .015, metal)); cockpit.add(yk);
  }
  // perilla del motor: se mete y se saca con el acelerador
  const knob = new THREE.Group(); knob.position.set(0, AX + .07, -1.13); cockpit.add(knob);
  knob.add(cyl(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0, -.12), .006, metal));
  const kb = new THREE.Mesh(new THREE.SphereGeometry(.022, 12, 8), dark); kb.scale.z = .7; knob.add(kb);
  plane.userData.knob = knob;
  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.1, .04, 1.5), beige); roof.position.set(0, AX + .82, -.05); cockpit.add(roof);
  const compass = new THREE.Mesh(new THREE.BoxGeometry(.08, .07, .08), dark); compass.position.set(0, AX + .76, -.75); cockpit.add(compass);
  // Cofre del motor: lo que ve el piloto delante del parabrisas.
  const cowlM = patch(new THREE.MeshStandardMaterial({ color: '#ece8de', roughness: .34, metalness: .15 }), false);
  const cprof = [[.5, -1.42], [.49, -1.9], [.45, -2.5], [.38, -3.05], [.26, -3.45], [.05, -3.5]];
  const cg = new THREE.LatheGeometry(cprof.map(([r, z]) => new THREE.Vector2(r, z)), 24, Math.PI / 2 - 1.25, 2.5); cg.rotateX(Math.PI / 2);
  const cowl = new THREE.Mesh(cg, cowlM); cowl.scale.set(1.2, .62, 1); cowl.position.set(0, AX + .19, 0); cockpit.add(cowl);
  const stripe = new THREE.Mesh(new THREE.PlaneGeometry(.035, 1.9), patch(new THREE.MeshStandardMaterial({ color: '#9c2a22', roughness: .4 }), false));
  stripe.rotation.x = -Math.PI / 2 - .1; stripe.position.set(0, AX + .19 + .48 * .62 + .006, -2.35); cockpit.add(stripe);
  // Marco del parabrisas: poste del centro, travesaño de arriba y un vidrio con rayones que brilla con el sol.
  cockpit.add(cyl(new THREE.Vector3(0, AX + .4, -1.4), new THREE.Vector3(0, AX + .8, -.76), .009, trim));
  cockpit.add(cyl(new THREE.Vector3(-.5, AX + .8, -.76), new THREE.Vector3(.5, AX + .8, -.76), .02, trim));
  const scr = canvasTex(512, 512, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    for (let i = 0; i < 140; i++) { const x = Math.random() * w, y = Math.random() * h, l = 20 + Math.random() * 90, a = Math.random() * 6.3; g.strokeStyle = `rgba(255,255,255,${.04 + Math.random() * .08})`; g.lineWidth = .7; g.beginPath(); g.arc(w / 2, h * 1.4, Math.hypot(x - w / 2, y - h * 1.4), a, a + l / 400); g.stroke(); }
    for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(230,220,200,${Math.random() * .12})`; g.beginPath(); g.arc(Math.random() * w, Math.random() * h, Math.random() * 2.2, 0, 7); g.fill(); }
    const gr = g.createLinearGradient(0, h, 0, h * .6); gr.addColorStop(0, 'rgba(200,185,160,.16)'); gr.addColorStop(1, 'rgba(200,185,160,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });
  const glassM = new THREE.MeshBasicMaterial({ map: scr, transparent: true, opacity: .55, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false });
  const gl = new THREE.Mesh(new THREE.PlaneGeometry(1.02, .74), glassM); gl.position.set(0, AX + .6, -1.08); gl.rotation.x = 1.03; cockpit.add(gl); plane.userData.glass = glassM;
  // Horizonte artificial que sí se mueve
  const hzT = canvasTex(64, 256, (g, w, h) => { g.fillStyle = '#3d6c9c'; g.fillRect(0, 0, w, h / 2); g.fillStyle = '#6a4a2c'; g.fillRect(0, h / 2, w, h / 2); g.fillStyle = '#fff'; g.fillRect(0, h / 2 - 1.5, w, 3); for (const k of [-2, -1, 1, 2]) g.fillRect(w * .35, h / 2 + k * 14, w * .3, 2); });
  hzT.wrapS = hzT.wrapT = THREE.ClampToEdgeWrapping; hzT.repeat.set(1, .5);
  const hz = new THREE.Mesh(new THREE.CircleGeometry(.0425, 28), new THREE.MeshBasicMaterial({ map: hzT, fog: false }));
  hz.position.set((380 / 2048 - .5) * 1.1, -(150 / 512 - .5) * .275, .0462); dash.add(hz);
  const wingsym = new THREE.Mesh(new THREE.PlaneGeometry(.04, .0035), new THREE.MeshBasicMaterial({ color: '#e0a020', fog: false })); wingsym.position.copy(hz.position).setZ(.0475); dash.add(wingsym);
  plane.userData.hz = hz; plane.userData.hzT = hzT;
  // Pantalla de la radio: muestra la canción que suena.
  const rc = document.createElement('canvas'); rc.width = 512; rc.height = 128; const rtx = new THREE.CanvasTexture(rc); rtx.colorSpace = THREE.SRGBColorSpace;
  const rdisp = new THREE.Mesh(new THREE.PlaneGeometry(210 / 2048 * 1.1, 52 / 512 * .275), new THREE.MeshBasicMaterial({ map: rtx, fog: false }));
  rdisp.position.set((850 / 2048 - .5) * 1.1, -(238 / 512 - .5) * .275, .0465); dash.add(rdisp);
  RADIO_LCD.c = rc; RADIO_LCD.tex = rtx; drawRadioLCD(0);
  cockpit.visible = false;
}


/* ============================ ZOPILOTES (planean en círculos sobre el cañón) ============================ */
const birds = [];
function buildBirds() {
  const m = patch(new THREE.MeshStandardMaterial({ color: '#1c1916', roughness: .9, side: THREE.DoubleSide }), false);
  const wingS = new THREE.Shape(); wingS.moveTo(0, -.18); wingS.lineTo(.9, -.22); wingS.lineTo(1.55, -.1); wingS.lineTo(1.7, .05); wingS.lineTo(1.45, .2); wingS.lineTo(.6, .25); wingS.lineTo(0, .2);
  const mk = s => { const g = new THREE.ShapeGeometry(wingS); g.rotateX(-Math.PI / 2); if (s < 0) g.scale(-1, 1, 1); g.rotateZ(s * .16); return g; };
  const geo = merge([[mk(1), C('#fff')], [mk(-1), C('#fff')], [new THREE.CapsuleGeometry(.11, .5, 3, 6).rotateX(Math.PI / 2), C('#fff')], [new THREE.SphereGeometry(.07, 6, 4).translate(0, .02, -.42), C('#c9b4a6')], [new THREE.ConeGeometry(.16, .4, 4).rotateX(-Math.PI / 2).translate(0, 0, .45).scale(1, .3, 1), C('#fff')]]);
  const spots = [[STRIP.x - STRIP.dx * 520, STRIP.h + 170, STRIP.z - STRIP.dz * 520, 5], [1500, 380, canyonZ(1500), 4], [-1800, 420, canyonZ(-1800) + 300, 3]];
  let k = 0;
  for (const [cx, cy, cz, n] of spots) for (let i = 0; i < n; i++, k++) {
    const b = new THREE.Mesh(geo, m), sc = 1.0 + h2(k, 3) * .35; b.scale.setScalar(sc); scene.add(b);
    birds.push({ b, cx, cy: cy + i * 14, cz, r: 45 + h2(k, 1) * 70, a: h2(k, 2) * 6.3, w: (.16 + h2(k, 4) * .08) * (k % 2 ? 1 : -1), ph: h2(k, 5) * 9 });
  }
}
function birdTick(dt) {
  for (const o of birds) {
    o.a += o.w * dt; const s = Math.sign(o.w), x = o.cx + Math.cos(o.a) * o.r, z = o.cz + Math.sin(o.a) * o.r, y = o.cy + Math.sin(o.a * 2 + o.ph) * 6;
    o.b.position.set(x, y, z);
    o.b.rotation.set(0, Math.atan2(Math.sin(o.a) * s, -Math.cos(o.a) * s), 0, 'YXZ');
    o.b.rotation.z = -s * .32 + Math.sin(T * .7 + o.ph) * .06;
  }
}

/* ============================ POLVO ============================ */
const DUSTN = 900, FOAM = new THREE.Color('#e9eef0');
const dustGeo = new THREE.BufferGeometry();
const dPos = new Float32Array(DUSTN * 3), dAge = new Float32Array(DUSTN).fill(9), dVel = new Float32Array(DUSTN * 3), dSize = new Float32Array(DUSTN), dCol = new Float32Array(DUSTN * 3).fill(-1);
dustGeo.setAttribute('position', new THREE.BufferAttribute(dPos, 3)); dustGeo.setAttribute('aAge', new THREE.BufferAttribute(dAge, 1)); dustGeo.setAttribute('aSize', new THREE.BufferAttribute(dSize, 1)); dustGeo.setAttribute('aCol', new THREE.BufferAttribute(dCol, 3));
const dustMat = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false,
  uniforms: { uCol: { value: C('#b89a76') }, uLight: { value: 1 }, uScale: { value: 400 } },
  vertexShader: `attribute float aAge; attribute float aSize; attribute vec3 aCol; varying float vA; varying vec3 vC; uniform float uScale;
    void main(){ vA = aAge; vC = aCol; vec4 mv = modelViewMatrix * vec4(position,1.0); gl_Position = projectionMatrix * mv;
      gl_PointSize = aAge > 3.0 ? 0.0 : aSize * (1.0 + aAge * 2.2) * uScale / -mv.z; }`,
  fragmentShader: `varying float vA; varying vec3 vC; uniform vec3 uCol; uniform float uLight;
    void main(){ vec2 c = gl_PointCoord - 0.5; float d = length(c); if (d > 0.5) discard;
      float a = smoothstep(0.5, 0.0, d) * clamp(1.0 - vA / 3.0, 0.0, 1.0) * 0.32;
      gl_FragColor = vec4((vC.r < 0.0 ? uCol : vC) * uLight, a); }`
});
const dust = new THREE.Points(dustGeo, dustMat); dust.frustumCulled = false; scene.add(dust);
let dustI = 0;
function puff(x, y, z, vx, vy, vz, s, col) { const i = dustI++ % DUSTN; dPos[i * 3] = x; dPos[i * 3 + 1] = y; dPos[i * 3 + 2] = z; dVel[i * 3] = vx; dVel[i * 3 + 1] = vy; dVel[i * 3 + 2] = vz; dAge[i] = 0; dSize[i] = s; if (col) { dCol[i * 3] = col.r; dCol[i * 3 + 1] = col.g; dCol[i * 3 + 2] = col.b; } else dCol[i * 3] = -1; }
function dustTick(dt) {
  for (let i = 0; i < DUSTN; i++) { if (dAge[i] > 3) continue; dAge[i] += dt; const k = Math.exp(-dt * 1.4); dVel[i * 3] *= k; dVel[i * 3 + 1] = dVel[i * 3 + 1] * k + .4 * dt; dVel[i * 3 + 2] *= k; dPos[i * 3] += dVel[i * 3] * dt; dPos[i * 3 + 1] += dVel[i * 3 + 1] * dt; dPos[i * 3 + 2] += dVel[i * 3 + 2] * dt; }
  dustGeo.attributes.position.needsUpdate = dustGeo.attributes.aAge.needsUpdate = dustGeo.attributes.aSize.needsUpdate = dustGeo.attributes.aCol.needsUpdate = true;
}

/* ============================ POST (cine) ============================ */
const rtType = renderer.capabilities.isWebGL2 ? THREE.HalfFloatType : THREE.UnsignedByteType;
const rt = new THREE.WebGLRenderTarget(4, 4, { type: rtType, samples: renderer.capabilities.isWebGL2 ? 4 : 0 });
// Pases a 1/4 de resolución: brillo (bloom) y rayos de sol entre montañas y árboles.
const rtQ = [0, 1, 2].map(() => new THREE.WebGLRenderTarget(4, 4, { type: rtType, depthBuffer: false }));
const FSV = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const LUM = `float lum(vec3 c){ return dot(c, vec3(0.2126, 0.7152, 0.0722)); }`;
const brightMat = new THREE.ShaderMaterial({ uniforms: { tSrc: { value: rt.texture }, uExp: { value: 1 }, uTx: { value: new THREE.Vector2() } }, vertexShader: FSV, depthTest: false, depthWrite: false,
  fragmentShader: `varying vec2 vUv; uniform sampler2D tSrc; uniform float uExp; uniform vec2 uTx; ${LUM}
    void main(){ vec4 s0 = 0.25 * (texture2D(tSrc, vUv + uTx * vec2(-1.0, -1.0)) + texture2D(tSrc, vUv + uTx * vec2(1.0, -1.0)) + texture2D(tSrc, vUv + uTx * vec2(-1.0, 1.0)) + texture2D(tSrc, vUv + uTx * vec2(1.0, 1.0))); vec3 c = s0.rgb * uExp; float l = lum(c); gl_FragColor = vec4(min(c, vec3(8.0)) * smoothstep(1.6, 3.6, l), (1.0 - s0.a) * smoothstep(0.55, 1.3, l)); }` });
const blurMat = new THREE.ShaderMaterial({ uniforms: { tSrc: { value: null }, uDir: { value: new THREE.Vector2() } }, vertexShader: FSV, depthTest: false, depthWrite: false,
  fragmentShader: `varying vec2 vUv; uniform sampler2D tSrc; uniform vec2 uDir;
    void main(){ vec4 c = texture2D(tSrc, vUv) * 0.227;
      c += (texture2D(tSrc, vUv + uDir * 1.38) + texture2D(tSrc, vUv - uDir * 1.38)) * 0.316;
      c += (texture2D(tSrc, vUv + uDir * 3.23) + texture2D(tSrc, vUv - uDir * 3.23)) * 0.070;
      gl_FragColor = c; }` });
const raysMat = new THREE.ShaderMaterial({ uniforms: { tSrc: { value: null }, uSunScr: { value: new THREE.Vector3() }, uAsp: { value: 1 } }, vertexShader: FSV, depthTest: false, depthWrite: false,
  fragmentShader: `varying vec2 vUv; uniform sampler2D tSrc; uniform vec3 uSunScr; uniform float uAsp;
    void main(){ vec2 d = uSunScr.xy - vUv; vec2 st = d / 30.0; vec2 p = vUv; float acc = 0.0, w = 1.0;
      for (int i = 0; i < 30; i++) { p += st; acc += texture2D(tSrc, p).a * w; w *= 0.96; }
      float fall = exp(-length(d * vec2(uAsp, 1.0)) * 1.8);
      gl_FragColor = vec4(vec3(acc / 30.0 * fall), 1.0); }` });
const fsq = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), brightMat); fsq.frustumCulled = false;
const fsScene = new THREE.Scene(); fsScene.add(fsq);
const post = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
  uniforms: { uBloomK: { value: 1 }, tScene: { value: rt.texture }, tBloom: { value: rtQ[0].texture }, tRays: { value: rtQ[2].texture }, uExp: { value: 1 }, uTime: { value: 0 }, uRes: { value: new THREE.Vector2() }, uSunScr: { value: new THREE.Vector3() }, uSunCol: { value: new THREE.Color() }, uDbg: { value: 0 } },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
  fragmentShader: `varying vec2 vUv; uniform sampler2D tScene, tBloom, tRays; uniform float uBloomK, uExp, uTime, uDbg; uniform vec2 uRes; uniform vec3 uSunScr, uSunCol;
    vec3 aces(vec3 x){ return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14), 0.0, 1.0); }
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
    vec3 toSRGB(vec3 c){ return mix(c * 12.92, 1.055 * pow(c, vec3(1.0/2.4)) - 0.055, step(0.0031308, c)); }
    void main(){
      vec2 q0 = vUv - 0.5; float ca = dot(q0, q0) * 0.006;             // aberración de lente muy leve en las orillas
      vec3 c = vec3(texture2D(tScene, vUv + q0 * ca).r, texture2D(tScene, vUv).g, texture2D(tScene, vUv - q0 * ca).b);
      c += texture2D(tBloom, vUv).rgb * 0.55 * uBloomK / max(uExp, 0.01);
      if (uDbg > 0.5) { gl_FragColor = vec4(texture2D(tBloom, vUv).rgb * 0.3, 1.0); return; }
      c += uSunCol * texture2D(tRays, vUv).r * 2.6 * uSunScr.z * uBloomK;
      // destello suave del sol (si está en pantalla)
      if (uSunScr.z > 0.0) { vec2 d = (vUv - uSunScr.xy) * vec2(uRes.x / uRes.y, 1.0); float g = exp(-dot(d, d) * 9.0) * 0.35 + exp(-dot(d, d) * 70.0) * 0.6; c += uSunCol * g * uSunScr.z; }
      c *= uExp;
      c = aces(c);
      float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
      c = mix(c * vec3(0.94, 0.99, 1.06), c * vec3(1.05, 1.0, 0.9), smoothstep(0.15, 0.75, l)); // sombras frías, luces cálidas
      c = mix(vec3(l), c, 0.9);
      c = mix(c, c * c * (3.0 - 2.0 * c), 0.22);                       // curva de película (más contraste)
      c = c * 0.97 + vec3(0.018, 0.016, 0.014);                         // negros un poco levantados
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
  renderer.setPixelRatio(GFX.pr);
  renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  const pr = renderer.getPixelRatio(); rt.setSize(Math.floor(innerWidth * pr), Math.floor(innerHeight * pr));
  post.material.uniforms.uRes.value.set(innerWidth * pr, innerHeight * pr); dustMat.uniforms.uScale.value = innerHeight * pr * .9;
  const qw = Math.max(4, Math.floor(innerWidth * pr / 4)), qh = Math.max(4, Math.floor(innerHeight * pr / 4)); rtQ.forEach(t => t.setSize(qw, qh));
  raysMat.uniforms.uAsp.value = innerWidth / innerHeight; brightMat.uniforms.uTx.value.set(1 / (innerWidth * pr), 1 / (innerHeight * pr));
}
addEventListener('resize', resize);

/* ============================ APLICAR ESTILO ============================ */
function applyPreset(p, rebake = true) {
  preset = p; setSunDir(p);
  FU.uFogCol.value.copy(p.fog); FU.uFogSun.value.copy(p.fogSun); FU.uFogDens.value = p.dens;
  skyU.uZen.value.copy(p.zen); skyU.uSunCol.value.copy(p.sun).multiplyScalar(p.sunI * .35); skyU.uCLit.value.copy(p.cLit); skyU.uCDark.value.copy(p.cDark); skyU.uCover.value = p.cover;
  sun.color.copy(p.sun); sun.intensity = p.sunI;
  post.material.uniforms.uExp.value = p.exp; brightMat.uniforms.uExp.value = p.exp; FU.uCover.value = p.cover; post.material.uniforms.uSunCol.value.copy(p.sun).multiplyScalar(p.sunI * .12);
  dustMat.uniforms.uCol.value.copy(C('#b89a76')).lerp(p.sun, .25); dustMat.uniforms.uLight.value = .55 + p.sunI * .1;
  if (envRT) envRT.dispose(); envRT = pmrem.fromScene(envScene, 0.04); scene.environment = envRT.texture;
  for (const m of [terrainMat, vegMat, grassMat, rockMat]) m.envMapIntensity = p.env * .8;
  setNight(p.night ? 1 : 0); skyU.uStars.value = p.night && !p.storm ? 1 : 0; setStorm(!!p.storm);
  landLight.intensity = p.night ? 420 : 0;
  phSky(p);
  if (rebake && terrain) { bakeVis(); updateVisAttr(); buildVegetation(); }
}

/* ============================ VUELO ============================ */
const S = { fuel: 1, pos: new THREE.Vector3(), yaw: 0, pitch: 0, roll: 0, V: 0, vs: 0, thr: 0, ground: true, crashed: 0, prop: 0, cam: 0, gpitch: 0, load: 0, eFail: 0, sput: 1, sputT: 2, turb: 0, spray: 0, spraying: 0 };
const HOOK = {}; // la historia se cuelga aquí (choque, etc.)
const SMOKE = C('#2a2622'), MIST = C('#e8eef0');
const IN = { p: 0, r: 0, brake: 0, kp: 0, kr: 0, tp: 0, tr: 0, tActive: false };
/* ---------- Volar inclinando el celular (gravedad del acelerómetro, relativa a cómo lo tenías al empezar) ---------- */
const TILT = { g: null, g0: null };
function tiltScreen(a) { // pasa del eje del teléfono al eje de la pantalla (vertical u horizontal)
  const ang = ((screen.orientation && screen.orientation.angle) ?? window.orientation ?? 0) | 0;
  return ang === 90 ? [-a.y, a.x, a.z] : ang === -90 || ang === 270 ? [a.y, -a.x, a.z] : ang === 180 ? [-a.x, -a.y, a.z] : [a.x, a.y, a.z];
}
addEventListener('devicemotion', e => {
  const a = e.accelerationIncludingGravity; if (!a || a.x == null) return; const v = tiltScreen(a);
  if (!TILT.g) TILT.g = v; else for (let i = 0; i < 3; i++) TILT.g[i] += (v[i] - TILT.g[i]) * .22;
  if (!TILT.g0) TILT.g0 = TILT.g.slice();
});
function tiltCenter() { TILT.g0 = TILT.g ? TILT.g.slice() : null; }
async function enableTilt() {
  try { if (typeof DeviceMotionEvent !== 'undefined' && DeviceMotionEvent.requestPermission) { if (await DeviceMotionEvent.requestPermission() !== 'granted') return false; } } catch (e) { return false; }
  tiltCenter(); return true;
}
function tiltInput() {
  if (!AJ.tilt || !TILT.g || !TILT.g0) return null;
  const [r, u, z] = TILT.g, [r0, u0, z0] = TILT.g0, dead = (x, d) => Math.sign(x) * Math.max(0, Math.abs(x) - d);
  const roll = Math.atan2(r0 * u - u0 * r, r0 * r + u0 * u) * 57.3;   // girar como volante (a la derecha = positivo)
  const pitch = Math.atan2(u0 * z - z0 * u, u0 * u + z0 * z) * 57.3;  // inclinar la parte de arriba hacia afuera = positivo
  return [clamp(-dead(pitch, 3) / 22, -1, 1) * (AJ.inv ? -1 : 1), clamp(dead(roll, 3) / 28, -1, 1)];
}
// GASOLINA (solo en el mundo abierto): se gasta al volar y se carga sola al detenerte en una pista
const FUEL_SECS = 720; let fuelWarn = 0, fuelFill = 0;
function onAnyStrip() { for (const s of STRIPS) { const [u, v] = stripLocal(S.pos.x, S.pos.z, s); if (Math.abs(u) < s.L / 2 + 10 && Math.abs(v) < s.W / 2 + 8) return true; } return false; }
function fuelTick(dt) {
  if (!G.free || S.crashed) { fuelWarn = 0; return; }
  if (S.ground && S.V < 4 && onAnyStrip()) {
    if (S.fuel < .995) { S.fuel = Math.min(1, S.fuel + dt / 5); fuelFill = 1; say('CARGANDO GASOLINA · ' + Math.round(S.fuel * 100) + '%', .4); }
    else if (fuelFill) { fuelFill = 0; say('TANQUE LLENO', 1.6); }
    fuelWarn = 0; return;
  }
  if (S.thr > .03) S.fuel = Math.max(0, S.fuel - dt * (.25 + .75 * S.thr) / FUEL_SECS);
  if (S.fuel <= .2 && fuelWarn < 1) { fuelWarn = 1; buzz([40, 60, 40]); say('GASOLINA BAJA · ATERRIZA EN CUALQUIER PISTA PARA CARGAR', 4.5); }
  if (S.fuel <= 0 && fuelWarn < 2) { fuelWarn = 2; buzz([120, 60, 120]); say('¡SIN GASOLINA! PLANEA HASTA UNA PISTA', 5); }
}
function resetPlane() {
  const u = -STRIP.L / 2 + 25;
  S.pos.set(STRIP.x + u * STRIP.dx, STRIP.h, STRIP.z + u * STRIP.dz);
  S.yaw = Math.atan2(-STRIP.dx, -STRIP.dz); S.pitch = 0; S.roll = 0; S.V = 0; S.vs = 0; S.thr = 0; S.ground = true; S.crashed = 0; S.autoLand = S.landRoll = null; S.fuel = 1;
  camPos.copy(S.pos).add(new THREE.Vector3(Math.sin(S.yaw) * 16, 5, Math.cos(S.yaw) * 16));
  say('Sube el motor para despegar', 4);
}
const fwd = new THREE.Vector3(), upv = new THREE.Vector3(), tmpQ = new THREE.Quaternion();
/* ---------- Aterrizaje automático y frenado al rodar ---------- */
const LANDS = () => [STRIP, STRIP2, STRIP3, PLAYA];
const angTo = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
function axisYaw(S0) { const y1 = Math.atan2(-S0.dx, -S0.dz); return Math.abs(angTo(S.yaw, y1)) < Math.PI / 2 ? y1 : y1 + Math.PI; }
function centerOn(S0, k) { const [, w] = stripLocal(S.pos.x, S.pos.z, S0); S.pos.x += S0.dz * w * k; S.pos.z -= S0.dx * w * k; }
let altHint = 0;
function autoLandTick(dt) {
  if (S.ground) {
    if (S.autoLand) { S.landRoll = S.autoLand; S.autoLand = null; }
    if (S.landRoll) {
      if (S.thr > .6) { S.landRoll = null; return; } // si subes el motor, vuelves a despegar
      S.thr = 0; S.yaw += angTo(S.yaw, axisYaw(S.landRoll)) * Math.min(1, dt * 2.5); centerOn(S.landRoll, Math.min(1, dt * .8));
      if (S.V < .3) S.landRoll = null;
    }
    return;
  }
  if (S.autoLand) {
    const S0 = S.autoLand;
    if (IN.p > .8) { S.autoLand = null; S.thr = 1; say('¡ARRIBA! ATERRIZAJE CANCELADO', 1.6); return; }
    S.thr = 0; S.yaw += angTo(S.yaw, axisYaw(S0)) * Math.min(1, dt * 2); S.roll = lerp(S.roll, 0, 1 - Math.exp(-dt * 5)); centerOn(S0, Math.min(1, dt * 1.2));
    const agl = S.pos.y - groundH(S.pos.x, S.pos.z), desc = clamp(agl * .9, 1.6, 9);
    S.pitch = lerp(S.pitch, -Math.asin(clamp(desc / Math.max(S.V, 20), 0, .2)), 1 - Math.exp(-dt * 4)); S.vs = lerp(S.vs, 0, 1 - Math.exp(-dt * 4));
    if (S.V < 26) S.V = 26;
    return;
  }
  if ((S.airT || 0) < 6 || S.pitch > .1 || Math.sin(S.pitch) * S.V + S.vs > 1.5) return;
  const agl = S.pos.y - groundH(S.pos.x, S.pos.z);
  if (agl > 40) {
    const S0 = G.landTarget; altHint -= dt;
    if (S0 && altHint < 0) { const [u, w] = stripLocal(S.pos.x, S.pos.z, S0); if (Math.abs(u) < S0.L / 2 + 350 && Math.abs(w) < S0.W / 2 + 60 && Math.abs(angTo(S.yaw, axisYaw(S0))) < .7) { altHint = 3; say(`MÁS BAJITO: ${Math.round(agl)} M · BAJA A MENOS DE 40`, 2.2); } }
    return;
  }
  for (const S0 of LANDS()) {
    const [u, w] = stripLocal(S.pos.x, S.pos.z, S0); if (Math.abs(u) > S0.L / 2 - 15 || Math.abs(w) > S0.W / 2 + 30) continue;
    const ay = axisYaw(S0); if (Math.abs(angTo(S.yaw, ay)) > .7) continue;
    const ahead = S0.L / 2 - u * (Math.abs(angTo(ay, Math.atan2(-S0.dx, -S0.dz))) < 1 ? 1 : -1); if (ahead < 60) continue;
    if (G.landTarget !== S0 && (!G.free || S.thr > .55)) continue;
    S.autoLand = S0; say('ATERRIZAJE AUTOMÁTICO', 2.2); return;
  }
}
function flight(dt) {
  if (S.crashed > 0) { S.crashed -= dt; if (S.crashed <= 0) resetPlane(); return; }
  const kb = 1 - Math.exp(-dt * 6);
  const ti = !IN.tActive && !G.lock ? tiltInput() : null;
  IN.p = lerp(IN.p, IN.tActive ? IN.tp : ti ? ti[0] : IN.kp, kb); IN.r = lerp(IN.r, IN.tActive ? IN.tr : ti ? ti[1] : IN.kr, kb);
  const V = S.V, eff = clamp((V - 6) / 22, 0, 1);
  const P = PL(), lift = Math.min(1, (V / (P.liftV + 5 * S.load * P.loadK)) ** 2);
  // motor fallando: tose y se apaga a ratos
  if (S.eFail) { S.sputT -= dt; if (S.sputT < 0) { S.sput = S.sput > .5 ? .08 : 1; S.sputT = S.sput > .5 ? 1.2 + Math.random() * 2.4 : .25 + Math.random() * .5; } } else S.sput = 1;
  if (S.turb && !S.ground) { S.roll += (vn(T * 1.7, 3.1) - .5) * S.turb * 2.6 * dt; S.pitch += (vn(T * 1.3, 8.4) - .5) * S.turb * 1.1 * dt; S.vs += (vn(T * .9, 5.5) - .5) * S.turb * 9 * dt; }
  if (!S.ground) {
    S.roll += (IN.r * 1.15 * P.roll * eff - (Math.abs(IN.r) < .05 ? S.roll * .7 : 0)) * dt;
    S.roll = clamp(S.roll, -1.05, 1.05);
    S.pitch += (IN.p * .6 * P.pitch * eff * Math.cos(S.roll) - (1 - lift) * .45 - (Math.abs(IN.p) < .05 ? S.pitch * .12 : 0)) * dt;
    S.pitch = clamp(S.pitch, -.7, .55);
    const agl0 = S.pos.y - groundH(S.pos.x, S.pos.z);
    if ((S.airT || 0) < 5 && S.thr > .8 && Math.abs(IN.p) < .1 && !S.autoLand) S.pitch = lerp(S.pitch, .13, 1 - Math.exp(-dt * 2));
    if (agl0 < 14 && IN.p < .3 && S.pitch > -.32) { S.pitch = lerp(S.pitch, Math.max(S.pitch, -.04 + (14 - agl0) * .004), 1 - Math.exp(-dt * 2.5)); S.roll = lerp(S.roll, 0, 1 - Math.exp(-dt * 1.5)); }
    S.yaw -= Math.tan(S.roll) * 9.8 / Math.max(V, 18) * dt * .9;
    const target = -(1 - lift * (.55 + .45 * Math.cos(S.roll))) * 22;
    S.vs += (target - S.vs) * dt * 1.3;
  } else {
    S.roll = lerp(S.roll, 0, 1 - Math.exp(-dt * 8));
    S.yaw -= IN.r * .55 * Math.min(1, V / 8) * dt;
    if (IN.p > .1 && V > P.liftV - 4) S.pitch += IN.p * .5 * dt;
    else if (S.thr > .85 && V > P.liftV + 5 * S.load * P.loadK - 1 && IN.p > -.3 && !S.landRoll) S.pitch += .3 * dt; // despegue automático
    else S.pitch = lerp(S.pitch, 0, 1 - Math.exp(-dt * 4));
    S.pitch = clamp(S.pitch, -.02, .2); S.vs = 0;
  }
  autoLandTick(dt);
  if (IN.brake && S.ground) { S.thr = Math.max(0, S.thr - dt * 3); S.landRoll = null; }
  fuelTick(dt);
  const thrust = S.thr * (G.free && S.fuel <= 0 ? 0 : 1) * (S.eFail ? .5 * S.sput : 1) * 4.4 * P.thr * (1 + .16 * UP.motor) * (1 - .2 * S.load * P.loadK), drag = .00128 * P.drag * V * V + (S.ground ? .25 + (IN.brake || S.landRoll ? 8 : 0) : S.autoLand && V > 34 ? 4 : 0);
  S.V = Math.max(0, V + (thrust - drag - 9.8 * Math.sin(S.pitch)) * dt);
  fwd.set(-Math.sin(S.yaw) * Math.cos(S.pitch), Math.sin(S.pitch), -Math.cos(S.yaw) * Math.cos(S.pitch));
  S.pos.addScaledVector(fwd, S.V * dt); S.pos.y += S.vs * dt;
  if (!S.ground) { S.pos.x += WIND.x * dt; S.pos.z += WIND.z * dt; S.roll += WIND.gust * .004 * dt; } else if (S.V > 14) { S.pos.x += WIND.x * .08 * dt; S.pos.z += WIND.z * .08 * dt; }
  const gh = groundH(S.pos.x, S.pos.z);
  if (S.pos.y <= gh) {
    if (seaAt(S.pos.x, S.pos.z)) return crash('sea');
    const sink = -(fwd.y * S.V + S.vs), n = groundN(S.pos.x, S.pos.z);
    const ez = AJ.dif === 'facil'; // modo fácil: aguanta aterrizajes más duros
    if (!S.ground && !S.autoLand && (sink > (8.5 + 3.5 * UP.tren) * (ez ? 1.6 : 1) || Math.abs(S.roll) > (ez ? .62 : .45) || S.pitch < (ez ? -.3 : -.22) || n.y < .92)) return crash();
    if (S.ground && S.V > 12 && n.y < .9 && !S.landRoll) return crash();
    if (!S.ground) { for (let k = 0; k < 16; k++) puff(S.pos.x + (Math.random() - .5) * 4, gh + .3, S.pos.z + (Math.random() - .5) * 4, (Math.random() - .5) * 5, 1 + Math.random() * 2, (Math.random() - .5) * 5, 2.2); rateLanding(sink, fwd); }
    S.pos.y = gh; S.ground = true;
  } else if (S.pos.y > gh + .4) S.ground = false;
  if (!S.ground) S.airT = (S.airT || 0) + dt;
  if (Math.abs(S.pos.x) > HALF - 600 || Math.abs(S.pos.z) > HALF - 600) say('Regresa a la sierra', 1);
  // Polvo al rodar
  if (S.ground && S.V > 3) {
    const n = Math.min(3, S.V / 8); for (let k = 0; k < n; k++) { const s = Math.random() < .5 ? -1 : 1; const ox = Math.cos(S.yaw) * s * 1.27, oz = -Math.sin(S.yaw) * s * 1.27; puff(S.pos.x + ox - fwd.x * .3, S.pos.y + .15, S.pos.z + oz - fwd.z * .3, -fwd.x * S.V * .15 + (Math.random() - .5) * 2, .6 + Math.random(), -fwd.z * S.V * .15 + (Math.random() - .5) * 2, .9 + S.V * .03); }
  }
  // fumigación: neblina blanca detrás de las alas cuando vuelas bajito sobre una parcela
  S.spraying = 0;
  if (S.spray && !S.ground && S.pos.y - gh < 24) {
    const f = sprayAt(S.pos.x, S.pos.z);
    if (f) { S.spraying = 1; for (let k = 0; k < 3; k++) { const s = (Math.random() * 2 - 1) * 4.6; puff(S.pos.x + Math.cos(S.yaw) * s + fwd.x * -1.5, S.pos.y + AX + .3, S.pos.z - Math.sin(S.yaw) * s + fwd.z * -1.5, fwd.x * S.V * .2, -1.5, fwd.z * S.V * .2, 1.4, MIST); } }
  }
  if (S.eFail && Math.random() < (S.sput < .5 ? .9 : .35)) puff(S.pos.x - fwd.x * -3.2, S.pos.y + AX - .2, S.pos.z - fwd.z * -3.2, (Math.random() - .5) * 2, 1, (Math.random() - .5) * 2, 1.8, SMOKE);
  syncPlane(dt);
}
// Vuelo rasante: pegadito al suelo o entre las paredes del cañón da emoción (cámara, viento, polvo) y dinero.
const SKIM = { t: 0, can: 0, off: 0, k: 0, best: 0 };
function skimTick(dt) {
  const gh = groundH(S.pos.x, S.pos.z), agl = S.pos.y - gh, rx = Math.cos(S.yaw), rz = -Math.sin(S.yaw);
  const hl = groundH(S.pos.x - rx * 38, S.pos.z - rz * 38), hr = groundH(S.pos.x + rx * 38, S.pos.z + rz * 38);
  const gorge = Math.min(hl, hr) > S.pos.y + 4, wall = Math.max(hl, hr) > S.pos.y + 6; // entre dos paredes / pegado a una
  let on = !S.ground && !S.autoLand && !(S.crashed > 0) && !G.lock && (S.airT || 0) > 4 && S.V > 28 && !seaAt(S.pos.x, S.pos.z) && (agl < 14 || (gorge && agl < 45));
  if (on) for (const S0 of STRIPS) { const [u, w] = stripLocal(S.pos.x, S.pos.z, S0); if (Math.abs(u) < S0.L / 2 + 260 && Math.abs(w) < 140) { on = false; break; } }
  SKIM.k = lerp(SKIM.k, on ? 1 : 0, 1 - Math.exp(-dt * (on ? 2.5 : 1.5)));
  if (on) {
    SKIM.off = 0; SKIM.t += dt; if (gorge || wall) SKIM.can += dt;
    if (SKIM.t > 1.5) { const can = SKIM.can > SKIM.t * .4; say((can ? '¡EN EL CAÑÓN!' : '¡RASANTE!') + '   ' + Math.floor(SKIM.t) + ' s' + (G.free ? '   +' + skimPay().toLocaleString('es-MX', { style: 'currency', currency: 'MXN', maximumFractionDigits: 0 }) : ''), .4); }
  } else if (SKIM.t > 0) {
    SKIM.off += dt;
    if (SKIM.off > .9 || S.crashed > 0 || S.ground) {
      const t = SKIM.t, pay = skimPay(), can = SKIM.can > t * .4; SKIM.t = SKIM.can = SKIM.off = 0;
      if (t >= 3 && !(S.crashed > 0)) {
        const rec = HOOK.skim ? HOOK.skim(t, pay, can) : false;
        buzz(25); say((can ? '¡RASPASTE EL CAÑÓN!' : '¡VUELO RASANTE!') + '   ' + t.toFixed(1) + ' s' + (G.free ? '   +' + pay.toLocaleString('es-MX', { style: 'currency', currency: 'MXN', maximumFractionDigits: 0 }) : '') + (rec ? '   · ¡RÉCORD!' : ''), 3.2);
        radioBlip();
      }
    }
  }
  // polvo (o agua) que levanta la avioneta al pasar bajito
  if (!S.ground && agl < 16 && S.V > 20) {
    const k = (1 - agl / 16) * Math.min(1, S.V / 50), n = k * 1.6;
    const wet = Math.abs(S.pos.z - riverZ(S.pos.x)) < 30 || seaAt(S.pos.x, S.pos.z), wy = wet ? Math.max(gh, SEA_Y) : gh;
    for (let i = 0; i < n; i++) if (Math.random() < n - i) puff(S.pos.x + fwd.x * 6 + (Math.random() - .5) * 8, wy + .2, S.pos.z + fwd.z * 6 + (Math.random() - .5) * 8, (Math.random() - .5) * 8 - fwd.x * 6, 1 + Math.random() * 2.5, (Math.random() - .5) * 8 - fwd.z * 6, .8 + k * .9, wet ? MIST : undefined);
  }
}
// $80 por segundo bajito y $150 más por cada segundo pegado a las paredes; hasta $6,000.
function skimPay() { return Math.min(6000, Math.round((SKIM.t * 80 + SKIM.can * 150) / 50) * 50); }
function syncPlane(dt) {
  plane.position.copy(S.pos); plane.rotation.set(S.pitch, S.yaw, -S.roll, 'YXZ');
  S.prop += (G.free && S.fuel <= 0 ? 2 : S.thr * (S.eFail ? S.sput : 1) * 55 + 8) * dt; plane.userData.prop.rotation.z = S.prop;
  plane.userData.disc.material.opacity = S.cam === 1 ? clamp(S.thr * .05, 0, .04) : clamp(S.thr * .22, 0, .18);
  const nd = plane.userData.needles; nd[0].rotation.z = -clamp(S.V * 3.6 / 300, 0, 1) * 4.7 + 2.35; nd[1].rotation.z = -((S.pos.y % 1000) / 1000) * 6.283; nd[2].rotation.z = -(.15 + S.thr * .8) * 4.7 + 2.35; if (plane.userData.knob) plane.userData.knob.position.z = -1.13 - S.thr * .09;
  if (S.cam === 1 && plane.userData.hz) { plane.userData.hz.rotation.z = -S.roll; plane.userData.hzT.offset.y = .25 + clamp(S.pitch, -.6, .6) * .35; lcdT += dt; if (lcdT > .06) { drawRadioLCD(lcdT); lcdT = 0; } }
}
// «Sin luces»: apaga el faro de aterrizaje y las luces de navegación.
function setPlaneModel(id) {
  if (!PLANES[id]) id = 'golondrina'; const ch = UP.plane !== id; UP.plane = id; const c = id === 'condor';
  const cd = exterior.getObjectByName('condorParts'); if (cd) cd.visible = c;
  exterior.scale.set(c ? 1.1 : 1, c ? 1.08 : 1, c ? 1.14 : 1);
  const b = plane.userData.blades; if (b) { b[2].visible = c; b[0].rotation.z = 0; b[1].rotation.z = c ? 2.094 : Math.PI; b[2].rotation.z = 4.189; }
  if (ch && repaint) repaint();
}
function planeLights(on) { landLight.visible = on; for (const l of plane.userData.navs || []) l.visible = on; }
// Vibración corta (solo Android: el iPhone no la permite en páginas web)
function buzz(p) { if (!AJ.vib) return; try { if (navigator.vibrate) navigator.vibrate(p); } catch (e) { } }
function crash(kind) {
  buzz([90, 40, 220]);
  if (HOOK.crash) { S.crashed = 1e9; S.V = 0; HOOK.crash(kind); } else { S.crashed = 3.2; S.V = 0; say(kind === 'sea' ? '¡Caíste al mar! Volviendo a la pista…' : '¡Te estrellaste! Volviendo a la pista…', 3); }
  if (kind === 'sea') for (let k = 0; k < 50; k++) puff(S.pos.x + (Math.random() - .5) * 5, SEA_Y + .5, S.pos.z + (Math.random() - .5) * 5, (Math.random() - .5) * 8, 4 + Math.random() * 8, (Math.random() - .5) * 8, 2.6, FOAM);
  for (let k = 0; k < 60; k++) puff(S.pos.x + (Math.random() - .5) * 6, S.pos.y + Math.random() * 2, S.pos.z + (Math.random() - .5) * 6, (Math.random() - .5) * 12, 2 + Math.random() * 6, (Math.random() - .5) * 12, 3.5);
  shake = 1;
}

/* ============================ CÁMARA ============================ */
const camPos = new THREE.Vector3(), look = new THREE.Vector3();
let shake = 0;
let lastYaw = 0, lookYaw = 0, lcdT = 0; const headQ = new THREE.Quaternion(0, 0, 0, 0);
const SHOT = { on: false, pos: new THREE.Vector3(), look: new THREE.Vector3(), fov: 45 };
function updateCamera(dt) {
  if (SHOT.on) {
    cockpit.visible = false; plane.userData.hideInCockpit.forEach(m => m.visible = true);
    camera.near = .3; camera.fov = SHOT.fov; camera.position.copy(SHOT.pos); camera.lookAt(SHOT.look); camera.updateProjectionMatrix(); return;
  }
  const cock = S.cam === 1;
  cockpit.visible = cock; plane.userData.hideInCockpit.forEach(m => m.visible = !cock);
  if (cock) {
    camera.near = .05; camera.fov = 68 + SKIM.k * 5;
    // Cabeza del piloto (asiento izquierdo): vibra con el motor, la mueve el aire, se queda tantito atrás en las maniobras y mira hacia la vuelta.
    const tt = performance.now() / 1000, air = S.ground ? 0 : 1, rpm = .2 + S.thr * .8;
    const yawRate = dt > 0 ? ((S.yaw - lastYaw + Math.PI * 3) % (Math.PI * 2) - Math.PI) / dt : 0; lastYaw = S.yaw;
    lookYaw += (clamp(yawRate * .55, -.32, .32) - lookYaw) * (1 - Math.exp(-dt * 2.2));
    const bx = (Math.sin(tt * 1.3) * .006 + Math.sin(tt * 2.9 + 1) * .004) * air, by = (Math.sin(tt * 1.7 + 2) * .006 + Math.sin(tt * 3.7) * .003) * air;
    const vib = .0012 * rpm + (S.ground ? Math.min(1, S.V / 30) * .006 : 0);
    plane.updateMatrixWorld(); camera.position.set(-.22 + bx + (Math.random() - .5) * vib, AX + .6 + by + (Math.random() - .5) * vib, -.42).applyMatrix4(plane.matrixWorld);
    headQ.slerp(plane.quaternion, headQ.lengthSq() < .5 ? 1 : 1 - Math.exp(-dt * 7));
    camera.quaternion.copy(headQ).multiply(tmpQ.setFromAxisAngle(tmpV.set(0, 1, 0), lookYaw)).multiply(tmpQ.setFromAxisAngle(tmpV.set(1, 0, 0), -.13 + by * .4));
    if (plane.userData.glass) plane.userData.glass.opacity = .3 + .6 * Math.max(0, camera.getWorldDirection(tmpV).dot(sunDir)) ** 2;
  } else {
    camera.near = .3; camera.fov = 58 + clamp((S.V - 35) / 40, 0, 1) * 5 + SKIM.k * 6;
    const back = 15 + S.V * .05 - SKIM.k * 3, hgt = 4.2 - SKIM.k * 1.2;
    const dx = Math.sin(S.yaw), dz = Math.cos(S.yaw);
    const want = tmpV.set(S.pos.x + dx * back, S.pos.y + hgt + Math.sin(S.pitch) * -6, S.pos.z + dz * back);
    camPos.lerp(want, 1 - Math.exp(-dt * (S.ground ? 5 : 3.2)));
    camPos.y = Math.max(camPos.y, groundH(camPos.x, camPos.z) + 1.6);
    camera.position.copy(camPos);
    look.set(S.pos.x - dx * 12, S.pos.y + 1.6 + Math.sin(S.pitch) * 8, S.pos.z - dz * 12);
    camera.lookAt(look);
    camera.rotateZ(-S.roll * .25);
  }
  const rumble = (S.ground ? Math.min(1, S.V / 30) * .03 : 0) + shake * .4 + SKIM.k * Math.min(1, S.V / 60) * .05; shake = Math.max(0, shake - dt);
  if (rumble > 0) { camera.rotateX((Math.random() - .5) * rumble * .3); camera.rotateY((Math.random() - .5) * rumble * .3); }
  camera.updateProjectionMatrix();
}

/* ============================ HUD Y MENSAJES ============================ */
let msgT = 0;
// Calificación de aterrizajes: suave + centrado + derecho = 3 estrellas
function rateLanding(sink, fwd) {
  const air = S.airT; S.airT = 0;
  let S0 = null, uv = null;
  for (const s0 of STRIPS) { const p = stripLocal(S.pos.x, S.pos.z, s0); if (Math.abs(p[0]) < s0.L / 2 + 10 && Math.abs(p[1]) < s0.W / 2 + 4) { S0 = s0; uv = p; } }
  if (S.autoLand) { say('ATERRIZAJE AUTOMÁTICO · FRENANDO', 2.2); return; } // sin estrellas ni bono: el mérito fue del piloto automático
  if (!S0 || air < 5) { say(sink < 2.5 ? 'Aterrizaje de seda' : 'Aterrizaste', 2.5); return; }
  const fl = Math.hypot(fwd.x, fwd.z) || 1, ang = Math.acos(Math.min(1, Math.abs(fwd.x * S0.dx + fwd.z * S0.dz) / fl)) * 57.3;
  const suave = sink < 2.2, centrado = Math.abs(uv[1]) < S0.W * .2, derecho = ang < 7 && Math.abs(S.roll) < .1;
  const n = Math.max(1, suave + centrado + derecho);
  const tip = n === 3 ? '' : !suave ? 'Baja más suave' : !centrado ? 'Toca en el centro de la pista' : 'Llega derechito con la pista';
  showStars(n, tip);
  if (HOOK.land) HOOK.land(n, S0);
}
function showStars(n, tip) {
  buzz(n >= 3 ? [20, 50, 20, 50, 40] : 35);
  const el = $('#land'); if (!el) return;
  el.innerHTML = `<b>${'<i>★</i>'.repeat(n)}${'<i class="off">★</i>'.repeat(3 - n)}</b><span>${['', 'ATERRIZASTE', 'BUEN ATERRIZAJE', 'ATERRIZAJE PERFECTO'][n]}</span>${tip ? `<small>${tip}</small>` : ''}`;
  el.classList.remove('on'); void el.offsetWidth; el.classList.add('on');
  clearTimeout(showStars.t); showStars.t = setTimeout(() => el.classList.remove('on'), 3200);
  if (AC && SFX) { const t = AC.currentTime; for (let i = 0; i < n; i++) { const o = AC.createOscillator(), g = AC.createGain(); o.type = 'triangle'; o.frequency.value = [660, 880, 1320][i]; g.gain.setValueAtTime(0, t + i * .14); g.gain.linearRampToValueAtTime(.18, t + i * .14 + .02); g.gain.exponentialRampToValueAtTime(.001, t + i * .14 + .35); o.connect(g).connect(SFX); o.start(t + i * .14); o.stop(t + i * .14 + .4); } }
}
function say(t, s) { const m = $('#msg'); if (m.textContent !== t) m.textContent = t; m.style.opacity = 1; msgT = s; }
const CARD = ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO'];
function hud(dt) {
  let hd = (-THREE.MathUtils.radToDeg(S.yaw) % 360 + 360) % 360; // 0 = -Z (norte)
  $('#hdg').innerHTML = CARD[Math.round(hd / 45) % 8] + '<b>' + String(Math.round(hd) % 360).padStart(3, '0') + '°</b>';
  const wk = Math.round(WIND.spd * 3.6), we = $('#wind');
  if (we) { we.style.opacity = wk >= 4 ? 1 : 0; if (wk >= 4) { const fx = -Math.sin(S.yaw), fz = -Math.cos(S.yaw), rx = Math.cos(S.yaw), rz = -Math.sin(S.yaw); we.firstChild.style.transform = `rotate(${Math.atan2(WIND.x * rx + WIND.z * rz, WIND.x * fx + WIND.z * fz)}rad)`; we.lastChild.textContent = 'VIENTO ' + wk + ' KM/H'; we.classList.toggle('strong', wk >= 30); } }
  $('#spd').textContent = Math.round(S.V * 3.6);
  const agl = Math.max(0, Math.round(S.pos.y - groundH(S.pos.x, S.pos.z) - 1.1));
  $('#alt').textContent = agl.toLocaleString('es-MX');
  $('#inst').classList.toggle('low', !S.ground && agl < 20);
  $('#thr i').style.height = 'calc(' + (S.thr * 100) + '% - 8px * ' + S.thr + ')';
  $('#thrP').textContent = Math.round(S.thr * 100) + '%';
  { const fu = $('#fuel'); if (fu) { fu.style.display = G.free ? '' : 'none'; if (G.free) { fu.firstChild.style.height = (S.fuel * 100) + '%'; fu.classList.toggle('low', S.fuel <= .2); } } }
  minimap();
  $('#warn').style.opacity = !S.ground && S.V < PL().liftV - 2 && !S.crashed ? (Math.sin(performance.now() / 120) > 0 ? 1 : .2) : 0;
  if (msgT > 0) { msgT -= dt; if (msgT <= 0) $('#msg').style.opacity = 0; }
}

/* ============================ MINIMAPA ============================ */
// Se pinta una vez el relieve (sombreado + río + carretera + pistas) y luego se gira con el rumbo.
const MAPR = 2600; // metros del centro a la orilla del mapa
let mapImg = null, mapCtx = null, mapT = 0;
function buildMapImg() {
  const n = 512, c = document.createElement('canvas'); c.width = c.height = n; const x2 = c.getContext('2d'), im = x2.createImageData(n, n), d = im.data, m = SIZE / n;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = -HALF + (i + .5) * m, z = -HALF + (j + .5) * m, h = groundH(x, z);
    if (seaAt(x, z)) { const k = (j * n + i) * 4, dd = clamp((SEA_Y - rawH(x, z)) / 30, 0, 1); d[k] = 52 - dd * 18; d[k + 1] = 92 - dd * 25; d[k + 2] = 116 - dd * 20; d[k + 3] = 255; continue; }
    const sh = clamp(.62 + (groundH(x - m, z - m) - groundH(x + m, z + m)) / (m * 2.2), .25, 1.15);
    const t = clamp((h - 60) / 900, 0, 1), k = (j * n + i) * 4;
    d[k] = (70 + 70 * t) * sh; d[k + 1] = (78 + 48 * t) * sh; d[k + 2] = (52 + 40 * t) * sh; d[k + 3] = 255;
  }
  x2.putImageData(im, 0, 0);
  const P = (x, z) => [(x + HALF) / m, (z + HALF) / m];
  const line = (f, col, w, x0 = -HALF) => { x2.beginPath(); for (let x = x0; x <= HALF; x += 40) { const [a, b] = P(x, f(x)); x === x0 ? x2.moveTo(a, b) : x2.lineTo(a, b); } x2.strokeStyle = col; x2.lineWidth = w; x2.stroke(); };
  line(riverZ, 'rgba(110,170,200,.95)', 2.2, -5000); line(roadZ, 'rgba(235,220,190,.55)', 1.2, ROAD_X0);
  for (const S0 of STRIPS) { const [a, b] = P(...stripAt(S0, -S0.L / 2, 0)), [c2, d2] = P(...stripAt(S0, S0.L / 2, 0)); x2.beginPath(); x2.moveTo(a, b); x2.lineTo(c2, d2); x2.strokeStyle = '#f2c48d'; x2.lineWidth = 4; x2.stroke(); }
  mapImg = c;
}
function minimap() {
  const cv = $('#map'); if (!cv || !started) return;
  if ((mapT += 1) % 2) return; // cada 2 cuadros basta
  if (!mapImg) buildMapImg();
  const W = cv.clientWidth * Math.min(2, devicePixelRatio || 1) | 0; if (!W) return;
  if (cv.width !== W) { cv.width = cv.height = W; mapCtx = cv.getContext('2d'); }
  const c = mapCtx, r = W / 2, k = r / MAPR, m = SIZE / mapImg.width;
  c.save(); c.clearRect(0, 0, W, W); c.beginPath(); c.arc(r, r, r - 1, 0, 7); c.clip();
  c.translate(r, r); c.rotate(S.yaw); c.scale(k * m, k * m);
  c.drawImage(mapImg, -(S.pos.x + HALF) / m, -(S.pos.z + HALF) / m);
  c.restore();
  // objetivo y rival
  const dot = (p, col, sz) => {
    let dx = p.x - S.pos.x, dz = p.z - S.pos.z; const cs = Math.cos(S.yaw), sn = Math.sin(S.yaw);
    let px = (dx * cs - dz * sn) * k, py = (dx * sn + dz * cs) * k; const L = Math.hypot(px, py), lim = r - sz - 3;
    if (L > lim) { px *= lim / L; py *= lim / L; }
    c.save(); c.translate(r + px, r + py); c.rotate(Math.PI / 4); c.fillStyle = col; c.strokeStyle = 'rgba(0,0,0,.6)'; c.lineWidth = 1.5; c.fillRect(-sz / 2, -sz / 2, sz, sz); c.strokeRect(-sz / 2, -sz / 2, sz, sz); c.restore();
  };
  if (G.rival && G.rival.visible) dot(G.rival.position, '#20201f', W * .05);
  if (G.mapTarget) dot(G.mapTarget, '#f2c48d', W * .07);
  if (G.mapGold) for (const p of G.mapGold) { const dx = p.x - S.pos.x, dz = p.z - S.pos.z; if (dx * dx + dz * dz > MAPR * MAPR * .8) continue; const cs = Math.cos(S.yaw), sn = Math.sin(S.yaw); c.beginPath(); c.arc(r + (dx * cs - dz * sn) * k, r + (dx * sn + dz * cs) * k, W * .028, 0, 7); c.fillStyle = '#ffcc3a'; c.fill(); c.strokeStyle = 'rgba(60,40,0,.8)'; c.lineWidth = 1.2; c.stroke(); }
  // avioneta al centro, siempre hacia arriba
  c.save(); c.translate(r, r); c.fillStyle = '#fff'; c.strokeStyle = 'rgba(0,0,0,.7)'; c.lineWidth = 1.5; const a = W * .055;
  c.beginPath(); c.moveTo(0, -a * 1.3); c.lineTo(a, a); c.lineTo(0, a * .45); c.lineTo(-a, a); c.closePath(); c.fill(); c.stroke(); c.restore();
  c.beginPath(); c.arc(r, r, r - 1, 0, 7); c.strokeStyle = 'rgba(244,239,230,.45)'; c.lineWidth = 1.5; c.stroke();
  c.fillStyle = 'rgba(244,239,230,.85)'; c.font = `600 ${W * .09 | 0}px Helvetica,Arial`; c.textAlign = 'center'; c.textBaseline = 'middle';
  const nx = Math.sin(S.yaw) * (r - W * .09), ny = -Math.cos(S.yaw) * (r - W * .09); // el norte (-Z) gira alrededor
  c.fillText('N', r + nx, r + ny);
}

/* ============================ CONTROLES ============================ */
// Ajustes del jugador (se guardan en el celular)
const AJ = Object.assign({ sfx: 1, voz: 1, mus: .7, radio: .8, sens: 1, inv: false, gfx: 'auto', dif: 'normal', tilt: false, vib: true }, (() => { try { return JSON.parse(localStorage.getItem('zopilote_aj')) || {}; } catch (e) { return {}; } })());
/* ---------- Calidad gráfica: AUTO mide los cuadros por segundo y baja detalle si el celular se traba ---------- */
const GFX_T = [ // 0 ALTO · 1 MEDIO · 2 BAJO · 3 MÍNIMO
  { pr: Math.min(devicePixelRatio || 1, isTouch ? 1.5 : 1.75), sh: 2048, bloom: true, near: 240, far: 1 },
  { pr: Math.min(devicePixelRatio || 1, 1.2), sh: 1024, bloom: true, near: 200, far: .8 },
  { pr: 1, sh: 0, bloom: false, near: 160, far: .6 },
  { pr: .75, sh: 0, bloom: false, near: 120, far: .45 }];
const GFX = { tier: -1, pr: 1, bloom: true, near: 240, far: 1, acc: 0, n: 0, good: 0 };
function setGfx(t) {
  t = clamp(t | 0, 0, 3); if (t === GFX.tier) return; const q = GFX_T[t], hadSh = GFX.tier < 0 || GFX_T[GFX.tier].sh > 0;
  GFX.tier = t; Object.assign(GFX, { pr: q.pr, bloom: q.bloom, near: q.near, far: q.far });
  if (q.sh) { sun.shadow.mapSize.set(q.sh, q.sh); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } }
  sun.castShadow = q.sh > 0; renderer.shadowMap.enabled = q.sh > 0;
  if (hadSh !== q.sh > 0) scene.traverse(o => { if (o.material) for (const m of [].concat(o.material)) m.needsUpdate = true; });
  post.material.uniforms.uBloomK.value = q.bloom ? 1 : 0;
  TU.uPhoto.value = TU.ok && t <= 1 ? 1 : 0; // fotos del terreno: solo con gráficos medios o altos
  try { localStorage.setItem('zopilote_gfx_auto', String(t)); } catch (e) { }
  resize();
}
function gfxStart() { const a = +localStorage.getItem('zopilote_gfx_auto'); setGfx(AJ.gfx === 'auto' ? (isFinite(a) ? a : 0) : +AJ.gfx); }
function gfxTick(dt, rawDt) {
  if (AJ.gfx !== 'auto' || navigator.webdriver || !started || G.paused || document.hidden) { GFX.acc = GFX.n = 0; return; }
  GFX.acc += rawDt; GFX.n++;
  if (GFX.acc < 3) return;
  const fps = GFX.n / GFX.acc; GFX.acc = GFX.n = 0;
  if (fps < 38 && GFX.tier < 3) { GFX.good = 0; setGfx(GFX.tier + 1); }
  else if (fps > 57 && GFX.tier > 0) { if (++GFX.good >= 4) { GFX.good = 0; setGfx(GFX.tier - 1); } } // 12 s fluido: sube un nivel
  else GFX.good = 0;
}
function saveAJ() { try { localStorage.setItem('zopilote_aj', JSON.stringify(AJ)); } catch (e) { } if (SFX) SFX.gain.value = .9 * AJ.sfx; if (GFX.tier >= 0) { if (AJ.gfx !== 'auto') setGfx(+AJ.gfx); } }
const keys = {};
addEventListener('keydown', e => { keys[e.code] = 1; if (!started || G.lock) return; if (e.code === 'KeyC') toggleCam(); if (e.code === 'KeyH' && G.free) nextPreset(); if (e.code === 'KeyR' && G.free) resetPlane(); });
addEventListener('keyup', e => keys[e.code] = 0);
function keyTick(dt) {
  IN.kp = ((keys.KeyW ? 1 : 0) - (keys.KeyS ? 1 : 0)) * (AJ.inv ? -1 : 1);
  IN.kr = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0);
  if (keys.ArrowUp || keys.ShiftLeft || keys.KeyE) S.thr = Math.min(1, S.thr + dt * .6);
  if (keys.ArrowDown || keys.ControlLeft || keys.KeyQ) S.thr = Math.max(0, S.thr - dt * .6);
  brakeT -= dt; IN.brake = keys.Space || brakeTouch || brakeT > 0 ? 1 : 0; brk.classList.toggle('on', !!IN.brake);
}
const joy = $('#joy'); let joyId = null, joyO = null, thrId = null, brakeTouch = false, brakeT = 0;
const thrEl = $('#thr');
function setThr(e) { const r = thrEl.getBoundingClientRect(); S.thr = clamp(1 - (e.clientY - r.top) / r.height, 0, 1); }
addEventListener('pointerdown', e => {
  if (!started || G.lock || e.target.closest('button') || e.target.closest('.ui')) return;
  if (e.target.closest('#thr')) { thrId = e.pointerId; setThr(e); return; }
  if (e.clientX < innerWidth * .55 && joyId === null) { joyId = e.pointerId; joyO = [e.clientX, e.clientY]; joy.style.left = e.clientX + 'px'; joy.style.top = e.clientY + 'px'; joy.style.opacity = 1; IN.tActive = true; }
});
addEventListener('pointermove', e => {
  if (e.pointerId === thrId) setThr(e);
  if (e.pointerId === joyId) { const k = 55 / AJ.sens, dx = clamp((e.clientX - joyO[0]) / k, -1, 1), dy = clamp((e.clientY - joyO[1]) / k, -1, 1); IN.tr = dx; IN.tp = AJ.inv ? dy : -dy; joy.firstChild.style.transform = `translate(${dx * 37}px,${dy * 37}px)`; }
});
const endPtr = e => { if (e.pointerId === thrId) thrId = null; if (e.pointerId === joyId) { joyId = null; IN.tActive = false; IN.tp = IN.tr = 0; joy.style.opacity = 0; joy.firstChild.style.transform = ''; } };
addEventListener('pointerup', endPtr); addEventListener('pointercancel', endPtr);
const brk = $('#brk'); brk.addEventListener('pointerdown', e => { e.preventDefault(); brakeTouch = true; brakeT = 1.2; try { brk.setPointerCapture(e.pointerId); } catch (_) {} }); for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) brk.addEventListener(ev, () => brakeTouch = false);
function toggleCam() { S.cam = 1 - S.cam; headQ.set(0, 0, 0, 0); say(S.cam ? 'CABINA' : 'CÁMARA DE ATRÁS', .8); }
function nextPreset() { const i = (PRESETS.indexOf(preset) + 1) % PRESETS.length; say('Preparando ' + PRESETS[i].name.toLowerCase() + '…', 1); setTimeout(() => { applyPreset(PRESETS[i]); say(PRESETS[i].name, 1.8); }, 30); }
$('#bCam').onclick = toggleCam; $('#bHora').onclick = nextPreset;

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
let SFX = null;
function startAudio() {
  try {
    AC = new (window.AudioContext || window.webkitAudioContext)();
    const out = AC.createGain(); out.gain.value = .9 * AJ.sfx; out.connect(AC.destination); SFX = out;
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
    startAmbience(comp);
  } catch (e) { }
}
function audioTick() {
  if (!eng) return;
  const t = AC.currentTime, cock = S.cam === 1;
  const rpm = G.free && S.fuel <= 0 ? 260 + Math.min(S.V, 60) * 4 : 750 + S.thr * (S.eFail ? S.sput * .6 : 1) * 1850 + Math.min(S.V, 60) * 3;
  eng.src.playbackRate.setTargetAtTime(rpm / 2000, t, .35);          // el motor sube y baja con inercia
  eng.lp.frequency.setTargetAtTime((cock ? 420 : 750) + S.thr * (cock ? 700 : 1900), t, .3);
  eng.body.gain.setTargetAtTime(cock ? 9 : 4, t, .3);
  eng.g.gain.setTargetAtTime(S.crashed > 0 || G.muteEngine || !started ? 0 : (1 - .55 * G.duck) * (.28 + S.thr * .42) * (cock ? 1.15 : .8) * (S.eFail ? (S.sput > .5 ? 1 : .25) : 1) * (G.free && S.fuel <= 0 ? .18 : 1), t, S.crashed > 0 ? .05 : S.eFail ? .04 : .25);
  eng.wg.gain.setTargetAtTime((started ? 1 : 0) * (Math.min(.22, S.V / 260) + SKIM.k * .2) * (cock ? .6 : 1) * (1 - .6 * G.duck), t, .25);
  eng.bp.frequency.setTargetAtTime(350 + S.V * 9 + SKIM.k * 700, t, .3);
}

/* ---------- Ambiente: lluvia, olas, grillos, fuego y fiesta (todo sintetizado) ---------- */
const AMB = { party: null, fire: 0, coast: 0, chk: 0, cricketT: 0, beatT: 0, beat: 0 };
let amb = null;
function startAmbience(dest) {
  const sr = AC.sampleRate, buf = (sec, fn) => { const b = AC.createBuffer(1, sr * sec, sr), d = b.getChannelData(0); fn(d); return b; };
  const loop = (b, ...nodes) => { const s0 = AC.createBufferSource(); s0.buffer = b; s0.loop = true; let n = s0; for (const x of nodes) { n.connect(x); n = x; } const g = AC.createGain(); g.gain.value = 0; n.connect(g); g.connect(dest); s0.start(); return g; };
  const filt = (type, f, q = .7) => { const x = AC.createBiquadFilter(); x.type = type; x.frequency.value = f; x.Q.value = q; return x; };
  const white = buf(3, d => { for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; });
  const brown = buf(4, d => { let w = 0; for (let i = 0; i < d.length; i++) { w = (w + .02 * (Math.random() * 2 - 1)) / 1.02; d[i] = w * 3.5; } });
  // lluvia: siseo alto + golpeteo grave
  const rain = loop(white, filt('highpass', 1400), filt('lowpass', 7000));
  const rainLo = loop(brown, filt('lowpass', 420));
  // olas: ruido grave que sube y baja cada ~7 s
  const waveF = filt('lowpass', 600), waves = loop(brown, waveF);
  const lfo = AC.createOscillator(), lg = AC.createGain(); lfo.frequency.value = .14; lg.gain.value = 380; lfo.connect(lg); lg.connect(waveF.frequency); lfo.start();
  const waveAmp = AC.createGain(); waveAmp.gain.value = 0; // la amplitud también respira
  // fuego: rugido grave
  const fire = loop(brown, filt('bandpass', 260, .6));
  // fiesta: murmullo de gente
  const crowdF = filt('bandpass', 650, 1.2), crowd = loop(brown, crowdF);
  const clfo = AC.createOscillator(), cg = AC.createGain(); clfo.frequency.value = .9; cg.gain.value = 180; clfo.connect(cg); cg.connect(crowdF.frequency); clfo.start();
  const party = AC.createGain(); party.gain.value = 0; const partyLP = filt('lowpass', 700); party.connect(partyLP); partyLP.connect(dest); // música lejana, apagada por las paredes
  const ins = AC.createGain(); ins.gain.value = 0; ins.connect(dest); // grillos y chasquidos
  amb = { rain, rainLo, waves, fire, crowd, party, ins, white };
}
function chirp(f, t0, gain) { // un grillo: tres pulsitos rápidos
  const o = AC.createOscillator(), g = AC.createGain(); o.type = 'sine'; o.frequency.value = f; g.gain.value = 0; o.connect(g); g.connect(amb.ins);
  for (let k = 0; k < 3; k++) { const t = t0 + k * .045; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + .008); g.gain.linearRampToValueAtTime(0, t + .03); }
  o.start(t0); o.stop(t0 + .2);
}
function crackle(t0, gain) { const s0 = AC.createBufferSource(); s0.buffer = amb.white; const g = AC.createGain(), hp = AC.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 1800 + Math.random() * 2500; g.gain.setValueAtTime(gain, t0); g.gain.exponentialRampToValueAtTime(.0001, t0 + .03 + Math.random() * .05); s0.connect(hp); hp.connect(g); g.connect(amb.ins); s0.start(t0, Math.random() * 2, .1); }
function partyNote(f, t0, dur, gain, type = 'sawtooth') { const o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(gain, t0 + .01); g.gain.exponentialRampToValueAtTime(.0001, t0 + dur); o.connect(g); g.connect(amb.party); o.start(t0); o.stop(t0 + dur + .05); }
function ambTick(dt) {
  if (!amb) return;
  const t = AC.currentTime, cp = camera.position, h = Math.max(0, cp.y - groundH(cp.x, cp.z)), cock = S.cam === 1, on = started ? 1 : 0, low = 1 - Math.min(1, h / 220);
  const muff = cock ? .45 : 1, duck = 1 - .5 * G.duck;
  // ¿hay mar cerca? (se revisa dos veces por segundo)
  if ((AMB.chk -= dt) < 0) { AMB.chk = .5; let c = 0; for (const r of [0, 180, 420]) for (let a = 0; a < 6; a++) { if (seaAt(cp.x + Math.cos(a * 1.047) * r, cp.z + Math.sin(a * 1.047) * r)) { c = Math.max(c, 1 - r / 600); } } AMB.coast = c; }
  amb.rain.gain.setTargetAtTime(on * (stormOn ? .2 : 0) * muff * duck, t, .8); amb.rainLo.gain.setTargetAtTime(on * (stormOn ? .3 : 0) * duck, t, .8);
  amb.waves.gain.setTargetAtTime(on * AMB.coast * (.12 + .5 * low) * muff * duck * (.75 + .25 * Math.sin(t * .88)), t, .5);
  // fuego
  let fd = 1e9; for (const sp of FIRE.spots) fd = Math.min(fd, cp.distanceTo(sp[0]));
  const fv = FIRE.spots.length ? Math.max(0, 1 - fd / 260) : 0;
  amb.fire.gain.setTargetAtTime(on * fv * .7 * duck, t, .4);
  // fiesta
  const pd = AMB.party ? cp.distanceTo(AMB.party) : 1e9, pv = Math.max(0, 1 - pd / 700);
  amb.crowd.gain.setTargetAtTime(on * pv * pv * .22 * duck, t, .5); amb.party.gain.setTargetAtTime(on * pv * .5 * duck, t, .5);
  if (pv > 0 && on) { // una polka lejana: bajo en 1, acorde en 2
    AMB.beatT -= dt; if (AMB.beatT < 0) { const bpm = 116, q = 60 / bpm; AMB.beatT += q; const b = AMB.beat++ % 8, roots = [98, 98, 147, 147, 131, 131, 147, 98], r = roots[b];
      if (b % 2 === 0) partyNote(r * .5, t + .02, q * .8, .25, 'triangle'); else for (const m of [1, 1.26, 1.5]) partyNote(r * 2 * m, t + .02, q * .5, .05); }
  }
  // grillos de noche, cerca del suelo; chasquidos del fuego
  amb.ins.gain.setTargetAtTime(on * duck * muff, t, .3);
  const night = preset.night && !stormOn;
  if (night && on && h < 260 && (AMB.cricketT -= dt) < 0) { AMB.cricketT = .12 + Math.random() * .5; chirp(4200 + Math.random() * 900, t + .02, .012 * low * (S.ground ? 1 : .6)); }
  if (fv > 0 && on && Math.random() < dt * 9 * fv) crackle(t + .01, .18 * fv);
}
function noiseBurst(dur, f0, f1, gain, delay = 0) {
  if (!AC) return; const n = Math.floor(AC.sampleRate * dur), b = AC.createBuffer(1, n, AC.sampleRate), d = b.getChannelData(0);
  let w = 0; for (let i = 0; i < n; i++) { w += ((Math.random() * 2 - 1) - w) * .2; d[i] = w * Math.pow(1 - i / n, 2) * (i < 400 ? i / 400 : 1); }
  const src = AC.createBufferSource(); src.buffer = b; const lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(f0, AC.currentTime + delay); lp.frequency.exponentialRampToValueAtTime(f1, AC.currentTime + delay + dur);
  const g = AC.createGain(); g.gain.value = gain; src.connect(lp); lp.connect(g); g.connect(SFX || AC.destination); src.start(AC.currentTime + delay);
}
function thunder() { noiseBurst(3.5, 900, 60, 3.2); }
function radioBlip() {
  if (!AC) return; const o = AC.createOscillator(), g = AC.createGain(); o.type = 'square'; o.frequency.value = 1180; g.gain.setValueAtTime(.0001, AC.currentTime);
  g.gain.exponentialRampToValueAtTime(.05, AC.currentTime + .01); g.gain.exponentialRampToValueAtTime(.0001, AC.currentTime + .12); o.connect(g); g.connect(SFX || AC.destination); o.start(); o.stop(AC.currentTime + .15);
  noiseBurst(.18, 3000, 1500, .18, .1);
}

/* ============================ ARRANQUE ============================ */
// Puente con la historia (historia.js): todo lo que necesita para contar y jugar los capítulos.
/* ============================ MUNDO DE LOS ACTOS 2 Y 3 ============================ */
// Cosas que se animan solas cada cuadro (rotores, faro, torretas, fuego, espuma).
const TICKERS = [];

/* ---------- Mar, espuma de la orilla ---------- */
const seaMat = patch(new THREE.MeshStandardMaterial({ color: '#163541', roughness: .045, metalness: 0, normalMap: waterNrm, normalScale: new THREE.Vector2(.8, .8), envMapIntensity: 1.6 }), false);
const foamU = { uT: { value: 0 }, uL: { value: 1 } };
function buildSea() {
  const W = 70000, g = new THREE.PlaneGeometry(W, W, 1, 1); g.rotateX(-Math.PI / 2);
  const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * W / 70, uv.getY(i) * W / 70);
  const m = new THREE.Mesh(g, seaMat); m.position.set(-4400 - W / 2, SEA_Y, 0); m.receiveShadow = true; scene.add(m);
  // espuma: una franja blanca que va y viene sobre la orilla
  const P = [], U = [], I = []; let n = 0;
  for (let z = -HALF; z <= HALF; z += 8, n++) {
    let a = coastX(z) - 160, b = coastX(z) + 260; for (let k = 0; k < 18; k++) { const mid = (a + b) / 2; if (rawH(mid, z) < SEA_Y) a = mid; else b = mid; }
    for (const o of [-11, 2]) { P.push(a + o, SEA_Y + .07, z); U.push(o < 0 ? 0 : 1, z / 26); }
    if (n) { const q = (n - 1) * 2; I.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); }
  }
  const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); fg.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); fg.setIndex(I);
  const fm = new THREE.Mesh(fg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: foamU,
    vertexShader: `varying vec2 vU; varying float vD; void main(){ vU = uv; vec4 mv = modelViewMatrix * vec4(position,1.0); vD = -mv.z; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `varying vec2 vU; varying float vD; uniform float uT, uL;
      void main(){ float w = sin(vU.y * 5.0 - uT * 1.3) * .5 + .5, w2 = sin(vU.y * 13.0 + uT * .7) * .5 + .5;
        float edge = smoothstep(0.0, .45, vU.x) * smoothstep(1.0, .7, vU.x) * smoothstep(.85 - w * .5, .95, vU.x + w2 * .3);
        float a = edge * (.25 + .5 * w) * smoothstep(2600.0, 500.0, vD); gl_FragColor = vec4(vec3(.92, .95, .96) * uL, a * .7); }` }));
  fm.renderOrder = 2; scene.add(fm);
  TICKERS.push((dt, t) => { foamU.uT.value = t; foamU.uL.value = preset.night ? .22 : 1; });
}

/* ---------- Playa del Faro: antorchas, palapa, lancha, muelle y faro ---------- */
const FARO = {};
function buildPlaya() {
  const S0 = PLAYA, at = (u, v) => stripAt(S0, u, v), yaw = stripYaw(S0);
  // antorchas que marcan la pista de noche
  const post = M('#4a3626', { roughness: 1 }), flame = glowMat('#ffab4a', 7);
  for (let u = -S0.L / 2; u <= S0.L / 2; u += 38) for (const s of [-1, 1]) {
    const t = new THREE.Group(); box(.12, 1.6, .12, post, 0, .8, 0, t);
    const f = new THREE.Mesh(new THREE.SphereGeometry(.22, 8, 6), flame); f.position.y = 1.75; f.scale.y = 1.6; t.add(f);
    const [x, z] = at(u, s * (S0.W / 2 + 3)); placeOnGround(t, x, z);
  }
  // palapa con cajas
  const pal = new THREE.Group(), wood = M('#5a4532'), thatch = M('#9a8458', { roughness: 1 });
  for (const [x, z] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) box(.2, 2.8, .2, wood, x, 1.4, z, pal);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(5.6, 2.4, 10), thatch); roof.position.y = 3.6; roof.castShadow = true; pal.add(roof);
  for (let i = 0; i < 8; i++) box(.9, .6, .6, M('#7d6141'), -2 + (i % 4) * 1, .3 + (i / 4 | 0) * .6, .6, pal);
  { const [x, z] = at(-S0.L / 2 + 50, -(S0.W / 2 + 20)); placeOnGround(pal, x, z, yaw); S0.camp = new THREE.Vector3(x, groundH(x, z), z); }
  // lancha en la arena
  const boat = new THREE.Group(), hull = M('#e7e2d6', { roughness: .5 }), stripe = M('#2c5d7a', { roughness: .5 });
  const hs = new THREE.Shape(); hs.moveTo(-1.1, -3.2); hs.lineTo(1.1, -3.2); hs.lineTo(1.1, 2); hs.quadraticCurveTo(1, 3.6, 0, 4.4); hs.quadraticCurveTo(-1, 3.6, -1.1, 2); hs.lineTo(-1.1, -3.2);
  const hg = new THREE.ExtrudeGeometry(hs, { depth: .9, bevelEnabled: false }); hg.rotateX(Math.PI / 2); hg.translate(0, .95, 0);
  const hm = new THREE.Mesh(hg, hull); hm.castShadow = true; boat.add(hm); box(2.25, .14, 7.6, stripe, 0, .75, .5, boat).scale.set(1, 1, .92);
  box(.5, .6, .4, M('#2a2a2a'), 0, .95, -3.3, boat); boat.rotation.z = .12;
  { const [x, z] = at(-70, S0.W / 2 + 26); placeOnGround(boat, x, z, yaw + .4, -.25); }
  // muelle de madera hacia el mar
  const pier = new THREE.Group(), plank = M('#6b5640', { roughness: .95 });
  box(3, .25, 76, plank, 0, 2.2, -38, pier); for (let k = 0; k < 9; k++) for (const s of [-1, 1]) box(.25, 6, .25, wood, s * 1.3, -.6, -4 - k * 9, pier);
  { let u = -S0.L / 2 - 30, [x, z] = at(u, 0); let a = x - 160, b = x + 160; for (let k = 0; k < 16; k++) { const mid = (a + b) / 2; if (rawH(mid, z) < SEA_Y + .5) a = mid; else b = mid; }
    pier.position.set(b + 6, SEA_Y, z); pier.rotation.y = Math.PI / 2; scene.add(pier); S0.pier = new THREE.Vector3(b + 6 - 68, SEA_Y + 2.33, z); }
  // faro en el acantilado, con haz que gira
  const faro = new THREE.Group(), white = M('#ece8de', { roughness: .7 }), red = M('#a8382c', { roughness: .7 });
  const tower = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 2.3, 16, 16), white); tower.position.y = 8; faro.add(tower);
  for (const y of [4, 10]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(2.3 - y * .05 - .02, 2.3 - (y - 2) * .05, 2, 16), red); b.position.y = y; b.scale.setScalar(1.02); faro.add(b); }
  const deck = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.1, .3, 16), M('#2a2a2a')); deck.position.y = 16.2; faro.add(deck);
  const lamp = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 2, 12), glowMat('#fff0c0', 6)); lamp.position.y = 17.4; faro.add(lamp);
  const cap = new THREE.Mesh(new THREE.ConeGeometry(1.4, 1.4, 12), red); cap.position.y = 19.1; faro.add(cap);
  faro.traverse(o => { if (o.isMesh) o.castShadow = true; });
  const beam = new THREE.Group(); beam.position.y = 17.4; faro.add(beam);
  for (const s of [0, Math.PI]) { const c = lightCone(420, 30, '#fff1c8', .006, .03); c.rotation.y = s; c.rotation.x = -.04; beam.add(c); }
  { const [x, z] = at(S0.L / 2 + 95, -70); placeOnGround(faro, x, z, 0, -1.5); FARO.pos = faro.position.clone().add(new THREE.Vector3(0, 17.4, 0)); }
  TICKERS.push(dt => { beam.rotation.y += dt * .6; });
}

/* ---------- Hacienda El Silencio ---------- */
const HAC = {};
function buildHacienda() {
  const S0 = STRIP3, g = new THREE.Group(), wall = patch(new THREE.MeshStandardMaterial({ color: '#efe7d6', map: adobeTex, roughness: .95 }), false);
  const tile = M('#9a4b2f', { roughness: .8 }), stone = M('#b8aa92', { roughness: .95 }), wood = M('#4a3423', { roughness: .9 });
  // patio empedrado
  box(36, .2, 34, M('#b58f6c', { roughness: 1 }), 0, .1, 0, g);
  // tres alas alrededor del patio (casa grande en U), con portales de arcos
  const wing = (w, d, h, x, z, ry) => { const hs = house('#efe7d6', w, d, h, { tile: 1, wins: [-w / 3, -w / 9, w / 9, w / 3], lamp: '#ffc77a' }); hs.position.set(x, .2, z); hs.rotation.y = ry; g.add(hs); return hs; };
  wing(30, 8, 5.2, 0, -13, 0); wing(18, 7, 4.6, -12.5, 2, Math.PI / 2); wing(18, 7, 4.6, 12.5, 2, -Math.PI / 2);
  const col = new THREE.CylinderGeometry(.28, .32, 3.6, 10), arch = new THREE.TorusGeometry(1.35, .2, 6, 14, Math.PI);
  const portal = (x0, z0, ry, n) => { const p = new THREE.Group(); for (let i = 0; i <= n; i++) { const c = new THREE.Mesh(col, wall); c.position.set(-n * 1.5 + i * 3, 1.98, 0); c.castShadow = true; p.add(c); if (i < n) { const a = new THREE.Mesh(arch, wall); a.position.set(-n * 1.5 + i * 3 + 1.5, 3.65, 0); p.add(a); } }
    box(n * 3 + .8, .6, .7, wall, 0, 5.1, 0, p); box(n * 3 + 1.2, .14, 3.4, tile, 0, 5.45, -1.5, p).rotation.x = -.18; p.position.set(x0, 0, z0); p.rotation.y = ry; g.add(p); };
  portal(0, -7.6, 0, 8); portal(-7.6, 2, Math.PI / 2, 5); portal(7.6, 2, -Math.PI / 2, 5);
  // fuente al centro
  const basin = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.8, .8, 24), stone); basin.position.set(0, .6, 3); basin.castShadow = true; g.add(basin);
  const wat = new THREE.Mesh(new THREE.CircleGeometry(2.35, 24), waterMat); wat.rotation.x = -Math.PI / 2; wat.position.set(0, .96, 3); g.add(wat);
  const pil = new THREE.Mesh(new THREE.CylinderGeometry(.35, .5, 2.2, 12), stone); pil.position.set(0, 1.5, 3); g.add(pil);
  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(1, .5, .35, 16), stone); bowl.position.set(0, 2.6, 3); g.add(bowl);
  // barda con portón hacia la pista
  for (const [w, x, z, ry] of [[40, 0, -19, 0], [38, -19.5, 0, Math.PI / 2], [38, 19.5, 0, Math.PI / 2], [15, -12.5, 19, 0], [15, 12.5, 19, 0]]) { const b = box(w, 2.4, .5, wall, x, 1.2, z, g); b.rotation.y = ry; box(w + .3, .18, .7, tile, x, 2.45, z, g).rotation.y = ry; }
  for (const s of [-1, 1]) box(.8, 3.6, .8, wall, s * 5, 1.8, 19, g);
  box(10.8, .5, .8, wall, 0, 3.8, 19, g);
  // palmeras
  const trunkM = M('#6d5a44', { roughness: 1 }), frond = patch(new THREE.MeshStandardMaterial({ color: '#4f6b32', roughness: .9, side: THREE.DoubleSide }), false);
  const palm = (x, z, h) => { const p = new THREE.Group(); for (let i = 0; i < 6; i++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(.2 - i * .015, .24 - i * .015, h / 6 + .05, 8), trunkM); c.position.set(Math.sin(i * .35) * .5, h / 12 + i * h / 6, 0); c.rotation.z = -.06 * i; c.castShadow = true; p.add(c); }
    for (let k = 0; k < 8; k++) { const f = new THREE.Mesh(new THREE.PlaneGeometry(.9, 3.6), frond); f.geometry.translate(0, 1.8, 0); f.position.set(1.2, h, 0); f.rotation.set(1.05, k * Math.PI / 4, 0, 'YXZ'); f.castShadow = true; p.add(f); }
    p.position.set(x, 0, z); g.add(p); };
  for (const [x, z, h] of [[-15, 15, 9], [15, 15, 10], [-24, 22, 8], [24, 22, 9], [-6, 26, 8.5], [8, 27, 9.5]]) palm(x, z, h);
  // mesas de fiesta y foquitos
  const cloth = M('#f3efe6', { roughness: .9 });
  HAC.tables = [];
  for (const [x, z] of [[-6, 8], [6, 8], [-6, -1], [6, -1]]) { const t = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.15, .78, 18), cloth); t.position.set(x, .59, z); t.castShadow = true; g.add(t); HAC.tables.push([x, z]); }
  const bulbs = []; const bulbM = glowMat('#ffd27a', 6);
  const string = (a, b, n) => { for (let i = 0; i <= n; i++) { const t = i / n, p = a.clone().lerp(b, t); p.y -= Math.sin(t * Math.PI) * 1.2; bulbs.push(p); } };
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  string(V(-11, 5.3, -7.5), V(11, 5.3, 12), 16); string(V(11, 5.3, -7.5), V(-11, 5.3, 12), 16); string(V(-11, 5.3, 4), V(11, 5.3, 4), 12); string(V(-11, 5.3, 12), V(11, 5.3, 12), 12);
  const bm = new THREE.InstancedMesh(new THREE.SphereGeometry(.1, 6, 4), bulbM, bulbs.length); const d = new THREE.Object3D();
  bulbs.forEach((p, i) => { d.position.copy(p); d.updateMatrix(); bm.setMatrixAt(i, d.matrix); }); g.add(bm);
  for (const [x, z] of [[-11, 12], [11, 12]]) box(.14, 5.4, .14, wood, x, 2.7, z, g);
  // helipuerto con el helicóptero del Poeta
  const padTex = canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#5b5a57'; c.fillRect(0, 0, w, h); c.strokeStyle = '#e9e5da'; c.lineWidth = 10; c.beginPath(); c.arc(w / 2, h / 2, w * .42, 0, 7); c.stroke(); c.fillStyle = '#e9e5da'; c.font = '700 150px Georgia,serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('H', w / 2, h / 2 + 8); });
  const hp = new THREE.Mesh(new THREE.CircleGeometry(7, 32), patch(new THREE.MeshStandardMaterial({ map: padTex, roughness: .9 }), false)); hp.rotation.x = -Math.PI / 2; hp.position.set(32, .08, -4); hp.receiveShadow = true; g.add(hp);
  g.traverse(o => { if (o.isMesh && !o.material.isMeshBasicMaterial) o.receiveShadow = true; });
  const yaw = stripYaw(S0) + Math.PI / 2;
  g.position.set(S0.home.x, S0.h, S0.home.z); g.rotation.y = yaw; scene.add(g); g.updateMatrixWorld();
  const W = (x, z) => new THREE.Vector3(x, 0, z).applyMatrix4(g.matrixWorld);
  HAC.g = g; HAC.W = W; HAC.court = W(0, 3); HAC.gate = W(0, 22); HAC.pad = W(32, -4); HAC.yaw = yaw;
  HAC.heli = makeHeli('#e8e4da', '#b8963e'); HAC.heli.position.copy(HAC.pad); HAC.heli.rotation.y = yaw + 2.2; HAC.heli.visible = true;
}

/* ---------- Helicópteros ---------- */
const HELIS = [];
function makeHeli(hex = '#17191c', trim = '#2b2e33') {
  const g = new THREE.Group(), paint = M(hex, { roughness: .35, metalness: .45 }), tr = M(trim, { roughness: .4, metalness: .5 }), dark = M('#101215', { roughness: .6 }), gl = M('#0c1218', { roughness: .04, metalness: .3 });
  const body = new THREE.Mesh(new THREE.SphereGeometry(1.4, 20, 14), paint); body.scale.set(1, .95, 1.8); body.position.y = 1.6; g.add(body);
  const glass = new THREE.Mesh(new THREE.SphereGeometry(1.15, 18, 12), gl); glass.scale.set(.98, .8, 1.05); glass.position.set(0, 1.95, -1.15); g.add(glass);
  box(2.2, .3, 3, tr, 0, .95, .2, g);
  const boom = new THREE.Mesh(new THREE.CylinderGeometry(.16, .32, 6.4, 10), paint); boom.rotation.x = Math.PI / 2 - .07; boom.position.set(0, 2.05, 4.6); g.add(boom);
  box(.12, 1.5, 1, tr, 0, 2.75, 7.6, g).rotation.x = -.35; box(1.8, .08, .6, tr, 0, 2.2, 7.2, g);
  const tail = new THREE.Group(); tail.position.set(.22, 2.85, 7.75); for (const r of [0, Math.PI / 2]) { const b = box(.04, 1.5, .12, dark, 0, 0, 0, tail); b.rotation.x = r; } g.add(tail);
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(.14, .2, .7, 8), dark); mast.position.y = 3.1; g.add(mast);
  const rotor = new THREE.Group(); rotor.position.y = 3.45; for (const r of [0, Math.PI / 2]) { const b = box(10.4, .05, .32, dark, 0, 0, 0, rotor); b.rotation.y = r; } g.add(rotor);
  const disc = new THREE.Mesh(new THREE.CircleGeometry(5.2, 32), new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: .1, depthWrite: false })); disc.rotation.x = -Math.PI / 2; disc.position.y = 3.46; g.add(disc);
  for (const s of [-1, 1]) { const sk = new THREE.Mesh(new THREE.CylinderGeometry(.07, .07, 4.6, 8), dark); sk.rotation.x = Math.PI / 2; sk.position.set(s * 1.1, .1, -.2); g.add(sk); for (const z of [-1, .8]) box(.08, .9, .08, dark, s * .95, .5, z, g).rotation.z = s * .3; }
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  g.userData = { rotor, tail, disc, spin: 1 }; g.visible = false; scene.add(g); HELIS.push(g); return g;
}
TICKERS.push(dt => { for (const h of HELIS) if (h.visible && h.userData.spin) { h.userData.rotor.rotation.y += dt * 38 * h.userData.spin; h.userData.tail.rotation.x += dt * 60 * h.userData.spin; h.userData.disc.material.opacity = .14 * h.userData.spin; } });

/* ---------- Lancha de la Marina con reflector ---------- */
function makeBoat() {
  const g = new THREE.Group(), gray = M('#5f6a70', { roughness: .55, metalness: .3 }), white = M('#d9dcdc', { roughness: .6 }), dark = M('#1d2226');
  const hs = new THREE.Shape(); hs.moveTo(-2, -7); hs.lineTo(2, -7); hs.lineTo(2, 3); hs.quadraticCurveTo(1.8, 6, 0, 8); hs.quadraticCurveTo(-1.8, 6, -2, 3); hs.lineTo(-2, -7);
  const hg = new THREE.ExtrudeGeometry(hs, { depth: 2.2, bevelEnabled: false }); hg.rotateX(Math.PI / 2); hg.rotateY(Math.PI); hg.translate(0, 1.6, 0);
  g.add(new THREE.Mesh(hg, gray)); box(3, 2, 4.5, white, 0, 2.6, .5, g); box(3.1, .2, 4.8, dark, 0, 3.7, .5, g); box(2.8, .7, .1, M('#11161b', { roughness: .05 }), 0, 3.1, -1.76, g);
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(.06, .08, 3, 6), dark); mast.position.set(0, 5.2, 1); g.add(mast);
  for (const [x, c] of [[-1.6, '#ff3b2f'], [1.6, '#33ff7a']]) { const l = new THREE.Mesh(new THREE.SphereGeometry(.12, 6, 4), glowMat(c, 8)); l.position.set(x, 3.8, -1.5); g.add(l); }
  const head = new THREE.Group(); head.position.set(0, 4.1, -1.2); g.add(head);
  box(.5, .4, .6, dark, 0, 0, 0, head); const lens = new THREE.Mesh(new THREE.CircleGeometry(.2, 12), glowMat('#eef3ff', 10)); lens.position.z = -.31; lens.rotation.y = Math.PI; head.add(lens);
  const cone = lightCone(330, 26, '#e8efff', .007, .045); cone.rotation.x = -.1; head.add(cone); cone.userData.always = true;
  const pool = new THREE.Mesh(new THREE.CircleGeometry(16, 24), new THREE.MeshBasicMaterial({ color: '#c8d6ff', transparent: true, opacity: .35, blending: THREE.AdditiveBlending, depthWrite: false })); pool.rotation.x = -Math.PI / 2; pool.visible = false; scene.add(pool);
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  g.userData = { head, cone, pool }; g.visible = false; scene.add(g); return g;
}

/* ---------- Patrulla con torreta ---------- */
function makePolice() {
  const g = makeCar('#e8e5dc'); const blue = glowMat('#2e6bff', 10), red = glowMat('#ff2a20', 10), base = M('#1a1a1a');
  box(1.5, .12, .35, base, 0, 1.72, .3, g); const r = box(.62, .16, .3, red, -.4, 1.85, .3, g), b = box(.62, .16, .3, blue, .4, 1.85, .3, g);
  for (const s of [-1, 1]) box(.06, .32, 1.6, M('#1f3f7a', { roughness: .4 }), s * 1.01, .85, 0, g);
  g.userData.flash = [r, b]; return g;
}
const POLICE = [];
TICKERS.push((dt, t) => { const k = Math.sin(t * 14) > 0; for (const p of POLICE) if (p.visible) { p.userData.flash[0].visible = k; p.userData.flash[1].visible = !k; } });

/* ---------- Fuego (para el hangar en llamas) ---------- */
const FIREN = 600, fPos = new Float32Array(FIREN * 3), fVel = new Float32Array(FIREN * 3), fAge = new Float32Array(FIREN).fill(9), fSize = new Float32Array(FIREN);
const fireGeo = new THREE.BufferGeometry(); fireGeo.setAttribute('position', new THREE.BufferAttribute(fPos, 3)); fireGeo.setAttribute('aAge', new THREE.BufferAttribute(fAge, 1)); fireGeo.setAttribute('aSize', new THREE.BufferAttribute(fSize, 1));
const fireMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uScale: { value: 400 } },
  vertexShader: `attribute float aAge, aSize; varying float vA; uniform float uScale; void main(){ vA = aAge; vec4 mv = modelViewMatrix * vec4(position,1.0); gl_Position = projectionMatrix * mv; gl_PointSize = aAge > 1.3 ? 0.0 : aSize * (1.0 - aAge * .45) * uScale / -mv.z; }`,
  fragmentShader: `varying float vA; void main(){ vec2 c = gl_PointCoord - .5; float d = length(c); if (d > .5) discard; float k = clamp(vA / 1.3, 0.0, 1.0);
    vec3 col = mix(vec3(1.0, .85, .45), vec3(1.0, .32, .05), smoothstep(.0, .45, k)); col = mix(col, vec3(.25, .05, .0), smoothstep(.45, 1.0, k));
    gl_FragColor = vec4(col * smoothstep(.5, .0, d) * (1.0 - k) * 1.6, 1.0); }` });
const fire = new THREE.Points(fireGeo, fireMat); fire.frustumCulled = false; scene.add(fire);
const fireLight = new THREE.PointLight('#ff8a3a', 0, 60, 1.4); scene.add(fireLight);
const FIRE = { spots: [], i: 0, acc: 0 };
function setFire(spots) { FIRE.spots = spots || []; fireLight.intensity = 0; if (FIRE.spots.length) fireLight.position.copy(FIRE.spots[0][0]).add(new THREE.Vector3(0, 4, 0)); }
TICKERS.push((dt, t) => {
  fireMat.uniforms.uScale.value = innerHeight * .9;
  if (FIRE.spots.length) {
    FIRE.acc += dt * 260; while (FIRE.acc > 1) { FIRE.acc--; const [p, r] = FIRE.spots[(Math.random() * FIRE.spots.length) | 0], i = FIRE.i++ % FIREN;
      fPos[i * 3] = p.x + (Math.random() - .5) * r; fPos[i * 3 + 1] = p.y + Math.random() * .6; fPos[i * 3 + 2] = p.z + (Math.random() - .5) * r;
      fVel[i * 3] = (Math.random() - .5) * 1.2; fVel[i * 3 + 1] = 3 + Math.random() * 4; fVel[i * 3 + 2] = (Math.random() - .5) * 1.2; fAge[i] = Math.random() * .2; fSize[i] = 1.4 + Math.random() * 2.2; }
    if (Math.random() < .5) { const [p, r] = FIRE.spots[(Math.random() * FIRE.spots.length) | 0]; puff(p.x + (Math.random() - .5) * r, p.y + 4, p.z + (Math.random() - .5) * r, (Math.random() - .5) * 2, 4 + Math.random() * 3, (Math.random() - .5) * 2, 3.5, SMOKE); }
    fireLight.intensity = 55 + Math.sin(t * 23) * 12 + Math.sin(t * 7.3) * 10;
  } else fireLight.intensity = 0;
  for (let i = 0; i < FIREN; i++) { if (fAge[i] > 1.3) continue; fAge[i] += dt; fPos[i * 3] += fVel[i * 3] * dt; fPos[i * 3 + 1] += fVel[i * 3 + 1] * dt; fPos[i * 3 + 2] += fVel[i * 3 + 2] * dt; }
  fireGeo.attributes.position.needsUpdate = fireGeo.attributes.aAge.needsUpdate = fireGeo.attributes.aSize.needsUpdate = true;
});

const G = { THREE, S, IN, HOOK, SKIM, UP, PLANES, setPlaneModel, paintPlane: (stripe, trim) => { PAINT.stripe = stripe; PAINT.trim = trim; if (repaint) repaint(); }, SHOT, scene, camera, renderer, STRIP, STRIP2, STRIPS, PLAYA, STRIP3, SEA_Y, coastX, seaAt, HAC, FARO, makeHeli, makeBoat, makePolice, POLICE, setFire, stripYaw, lightCone, planeLights, FIELDS, groundH, roadZ, riverZ, canyonZ, stripAt, stripLocal, fieldDone, resetFields,
  makeFigure, animFigure, makeRivalPlane, makeTruck, makeCar, carLight, plane, say, puff, radioBlip, resetPlane, syncPlane, setNight, cones, keys,
  PRESETS, PRESET_BY_NAME, applyPreset: p => applyPreset(p), get preset() { return preset; }, drive: null, tick: null, lock: false, paused: false, muteEngine: false, duck: 0, get ac() { return AC; }, rival: null,
  PHOTO, WIND, AJ, saveAJ, buzz, GFX, setGfx, AMB, ambLevels: () => amb && Object.fromEntries(["rain", "waves", "fire", "crowd", "party", "ins"].map(k => [k, +amb[k].gain.value.toFixed(3)])), mapTarget: null, mapGold: null, setRadioText,
  snapCam: () => { camPos.set(S.pos.x + Math.sin(S.yaw) * 16, S.pos.y + 4.5, S.pos.z + Math.cos(S.yaw) * 16); }, free: false, landTarget: null,
  get started() { return started; }, set started(v) { if (v && !started) tiltCenter(); started = v; }, startAudio: () => { if (!AC) startAudio(); if (AJ.tilt) enableTilt(); }, enableTilt, tiltCenter, get tiltOk() { return !!TILT.g; }, smooth, lerp, clamp };
window.G = G;
let started = false, last = performance.now(), T = 0;
function photoCam() {
  const c = Math.cos(PHOTO.pitch), base = S.yaw + PHOTO.yaw, tgt = S.pos.clone().add(new THREE.Vector3(0, 1.3, 0));
  const pos = tgt.clone().add(new THREE.Vector3(Math.sin(base) * c * PHOTO.dist, Math.sin(PHOTO.pitch) * PHOTO.dist, Math.cos(base) * c * PHOTO.dist));
  pos.y = Math.max(pos.y, groundH(pos.x, pos.z) + .6);
  camera.near = .3; camera.fov = 45; camera.position.copy(pos); camera.lookAt(tgt); camera.updateProjectionMatrix();
}
const sunScr = new THREE.Vector3();
/* ---------- Columnas de luz: marcan el destino en el mundo y se ven más chicas a lo lejos ---------- */
const beacon = (() => {
  const tex = canvasTex(4, 128, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(.75, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,1)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  const mat = new THREE.MeshBasicMaterial({ color: '#ffc46e', map: tex, transparent: true, opacity: .5, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide });
  const geo = new THREE.CylinderGeometry(1, 1, 1, 14, 1, true); geo.translate(0, .5, 0);
  const grp = new THREE.Group(), cols = [new THREE.Mesh(geo, mat), new THREE.Mesh(geo, mat)]; cols.forEach(c => { c.renderOrder = 3; grp.add(c); }); grp.visible = false; scene.add(grp);
  return { grp, cols, mat };
})();
function beaconTick() {
  const t = G.mapTarget, show = t && started && !document.body.classList.contains('cine') && !PHOTO.on; beacon.grp.visible = !!show; if (!show) return;
  const P0 = G.landTarget, spots = P0 ? [stripAt(P0, -(P0.L / 2 - 40), 0), stripAt(P0, P0.L / 2 - 40, 0)] : [[t.x, t.z]];
  let near = 1e9;
  beacon.cols.forEach((c, i) => {
    c.visible = i < spots.length; if (!c.visible) return; const [x, z] = spots[i], d = Math.hypot(camera.position.x - x, camera.position.z - z); near = Math.min(near, d);
    c.position.set(x, groundH(x, z), z); c.scale.set(1.6 + d * .005, P0 ? 140 : 110, 1.6 + d * .005);
  });
  beacon.mat.opacity = (.32 + .1 * Math.sin(T * 3)) * smooth(40, 260, near);
}
function frame(now) {
  requestAnimationFrame(frame);
  const raw = (now - last) / 1000; last = now;
  if (!window.__manual) step(raw); // __manual: solo para grabar el tráiler cuadro por cuadro
}
window.__step = raw => step(raw);
function step(raw) {
  const dt = Math.min(.05, raw); T += dt; gfxTick(dt, Math.min(raw, .5));
  if (started && !G.paused) {
    if (G.drive) G.drive(dt);
    else { if (G.lock) { IN.kp = IN.kr = IN.tp = IN.tr = 0; IN.tActive = false; IN.brake = 0; } else keyTick(dt); windTick(dt); flight(dt); skimTick(dt); }
  }
  if (G.tick && !G.paused) G.tick(dt);
  beaconTick();
  for (const r of [G.rival, G.poetaPlane]) if (r && r.visible && !r.userData.still) r.userData.prop.rotation.z += 50 * dt;
  for (const f of TICKERS) f(dt, T);
  stormTick(dt);
  dustTick(dt); updateCamera(dt); hud(dt); audioTick(); birdTick(dt);
  if (window.__camO) { camera.position.fromArray(__camO[0]); camera.lookAt(...__camO[1]); }
  if (PHOTO.on) { photoCam(); if (S.cam === 1) for (const o of plane.userData.hideInCockpit) o.visible = true; cockpit.visible = false; exterior.visible = true; }
  ambTick(dt);
  vegLOD(); updateCasters(S.pos);
  FU.uTime.value = T; waterNrm.offset.set(T * .011, T * .004);
  sky.position.copy(camera.position); skyU.uCam.value.copy(camera.position);
  sun.target.position.copy(S.pos); sun.position.copy(S.pos).addScaledVector(sunDir, 800); sun.shadow.camera.updateProjectionMatrix();
  // posición del sol en pantalla para el destello
  sunScr.copy(camera.position).addScaledVector(sunDir, 1000).project(camera);
  const vis = sunScr.z < 1 && Math.abs(sunScr.x) < 1.3 && Math.abs(sunScr.y) < 1.3 ? 1 : 0;
  let occl = 1; for (let t = 60; t < 7000; t *= 1.5) if (groundH(camera.position.x + sunDir.x * t, camera.position.z + sunDir.z * t) > camera.position.y + sunDir.y * t) { occl = 0; break; } // ¿una montaña tapa el sol?
  const pu = post.material.uniforms; pu.uSunScr.value.set(sunScr.x * .5 + .5, sunScr.y * .5 + .5, lerp(pu.uSunScr.value.z, vis * occl * (preset.night ? .25 : 1), .1)); pu.uTime.value = T;
  const fl = flashT > 0 ? (Math.sin(flashT * 60) > -.3 ? flashT * 9 : 0) : 0; pu.uExp.value = preset.exp * (1 + fl); brightMat.uniforms.uExp.value = pu.uExp.value; skyU.uCLit.value.copy(preset.cLit).multiplyScalar(1 + fl * 3);
  renderer.setRenderTarget(rt); renderer.render(scene, camera);
  const pass = (mat, target) => { fsq.material = mat; renderer.setRenderTarget(target); renderer.render(fsScene, postCam); };
  const [A, B, Cq] = rtQ, tx = 1 / A.width, ty = 1 / A.height;
  if (GFX.bloom) {
  pass(brightMat, A);
  if (pu.uSunScr.value.z > .01) { raysMat.uniforms.tSrc.value = A.texture; raysMat.uniforms.uSunScr.value.copy(pu.uSunScr.value); pass(raysMat, Cq); }
  for (const k of [1, 2.2]) {
    blurMat.uniforms.tSrc.value = A.texture; blurMat.uniforms.uDir.value.set(tx * k, 0); pass(blurMat, B);
    blurMat.uniforms.tSrc.value = B.texture; blurMat.uniforms.uDir.value.set(0, ty * k); pass(blurMat, A);
  }
  }
  renderer.setRenderTarget(null); renderer.render(postScene, postCam);
  if (PHOTO.snap) { const cb = PHOTO.snap; PHOTO.snap = null; cb(renderer.domElement.toDataURL('image/jpeg', .92)); }
}


function boot() {
  gfxStart();
  applyPreset(preset, false);
  bakeVis(); buildTerrain(); buildRiver(); buildVegetation(); buildStrip(STRIP, true); buildStrip(STRIP2, false); buildStrip(STRIP3, 'plain'); buildSea(); buildPlaya(); stripTires(PLAYA); for (const S0 of [STRIP, STRIP2, STRIP3]) stripTorches(S0); buildHacienda(); phLoad(); buildRoad(); buildFields(); buildVillage(); buildPlane(); buildBirds();
  buildRival(); renderer.compile(scene, camera);
  resetPlane(); $('#msg').style.opacity = 0;
  // Vista del título: cámara baja junto a la pista
  requestAnimationFrame(frame);
  G.isTouch = isTouch;
  import('./historia.js').then(m => m.init(G));
  window.__Z = { engineBuffer, keys, sim: sec => { for (let t = 0; t < sec; t += 1 / 60) { keyTick(1 / 60); flight(1 / 60); } }, snap: () => { camPos.set(S.pos.x + Math.sin(S.yaw) * 16, S.pos.y + 4.5, S.pos.z + Math.cos(S.yaw) * 16); }, cam: c => { S.cam = c; }, S, H, groundH, riverZ, STRIP, scene, post, applyPreset, PRESETS, resetPlane, camera, renderer, GFX, setGfx };
}
setTimeout(boot, 30);
