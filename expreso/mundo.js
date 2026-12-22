// Mundo: relieve, montañas lejanas, bosque y nieve que cae.
import { THREE, escena, camara, G, SOL, conSol, textura, mapaLuz, mat, modelo, clamp, suave, azar, TACTIL, calidad, via } from './nucleo.js';
/* Lector de PNG propio: el lienzo del navegador puede alterar los datos en modo privado. */
async function png(u) {
  const b = new Uint8Array(await (await fetch(u)).arrayBuffer()), v = new DataView(b.buffer); let o = 8, W, H; const id = [];
  while (o < b.length) { const n = v.getUint32(o), t = String.fromCharCode(...b.subarray(o + 4, o + 8)); if (t === 'IHDR') { W = v.getUint32(o + 8); H = v.getUint32(o + 12); } if (t === 'IDAT') id.push(b.subarray(o + 8, o + 8 + n)); o += n + 12; }
  const d = new Uint8Array(await new Response(new Blob(id).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer()), R = W * 3, s = new Uint8Array(R * H); let i = 0;
  for (let y = 0; y < H; y++) {
    const f = d[i++], c = y * R, p = c - R;
    for (let x = 0; x < R; x++) { const A = x > 2 ? s[c + x - 3] : 0, B = y ? s[p + x] : 0, D = x > 2 && y ? s[p + x - 3] : 0; let q = 0; if (f === 1) q = A; else if (f === 2) q = B; else if (f === 3) q = A + B >> 1; else if (f === 4) { const e = A + B - D, a = Math.abs(e - A), g = Math.abs(e - B), h = Math.abs(e - D); q = a <= g && a <= h ? A : g <= h ? B : D; } s[c + x] = d[i++] + q; }
  }
  return { W, H, s };
}
export const ANCHO = 8192, FONDO = 4096, CEL = 4;
const [pa, pl] = await Promise.all([png('./tex/altura.png'), png('./tex/lejos.png')]), NX = pa.W, NZ = pa.H;
const alt = new Float32Array(NX * NZ); for (let i = 0; i < alt.length; i++) alt[i] = (pa.s[i * 3] * 256 + pa.s[i * 3 + 1]) / 65535 * 1800 - 100;
/** Altura del suelo en metros. */
export function H(x, z) {
  const fx = clamp(x / CEL, 0, NX - 1.001), fz = clamp(z / CEL, 0, NZ - 1.001), i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, k = j * NX + i;
  return u + v < 1 ? alt[k] + (alt[k + 1] - alt[k]) * u + (alt[k + NX] - alt[k]) * v : alt[k + NX + 1] + (alt[k + NX] - alt[k + NX + 1]) * (1 - u) + (alt[k + 1] - alt[k + NX + 1]) * (1 - v);
}
const tMasc = textura('mascara', false, false); tMasc.flipY = false;
export const bocas = [new THREE.Vector4(), new THREE.Vector4()], bocasY = new THREE.Vector4();   // portales del túnel: x, z, dirección
const tRoca = textura('roca'), tRocaN = textura('roca_n', false), tNieve = textura('nieve'), tNieveN = textura('nieve_n', false), tBal = textura('balasto');
export const alud = { value: new THREE.Vector4(0, 0, 0, 0) };
const matSuelo = lejos => {
  const m = new THREE.MeshStandardMaterial({ roughness: .86, side: THREE.FrontSide });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { tLuz: G.luz, tMasc: { value: tMasc }, tRoca: { value: tRoca }, tRocaN: { value: tRocaN }, tNieve: { value: tNieve }, tNieveN: { value: tNieveN }, tBal: { value: tBal }, uBoca: { value: bocas }, uBocaY: { value: bocasY }, uCueva: G.cueva });
    s.vertexShader = 'varying vec3 vP; varying vec3 vN0;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvP = position; vN0 = normal;');
    s.fragmentShader = `varying vec3 vP; varying vec3 vN0; uniform sampler2D tLuz, tMasc, tRoca, tRocaN, tNieve, tNieveN, tBal; uniform vec4 uBoca[2], uBocaY; uniform float uCueva; float solAqui, vAO; vec3 nMundo; float vRoca;
      float h1(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      float n1(vec2 p){ vec2 i = floor(p), f = fract(p); f *= f * (3. - 2. * f); return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + 1.), f.x), f.y); }\n` + s.fragmentShader
      .replace('#include <map_fragment>', `
      ${lejos ? 'nMundo = normalize(vN0); solAqui = 1.; vAO = 1.; float bos = 0., cama = 0.;' : `
      for (int i = 0; i < 2; i++) { vec2 d = vP.xz - uBoca[i].xy; float a = dot(d, uBoca[i].zw), l = abs(dot(d, vec2(-uBoca[i].w, uBoca[i].z))), y = vP.y - (i == 0 ? uBocaY.x : uBocaY.y); if (a > -5. && a < 34. && l < 4.6 && y > -.45 && y < 8.4) discard; }
      vec2 uvL = (vP.xz / 4. + .5) / vec2(2049., 1025.); vec3 lz = texture2D(tLuz, uvL).rgb, mk = texture2D(tMasc, uvL).rgb; nMundo.xz = lz.rg * 2. - 1.; nMundo.y = sqrt(max(.02, 1. - dot(nMundo.xz, nMundo.xz))); solAqui = lz.b * (1. - uCueva); vAO = mk.r; float bos = mk.g, cama = mk.b;`}
      float dist = length(vP - cameraPosition), cerca = 1. - smoothstep(60., 260., dist); vec3 N = nMundo;
      float ru = n1(vP.xz * .045) * .6 + n1(vP.xz * .19) * .4, ru2 = n1(vec2(vP.x + vP.z, vP.y * 2.2) * .06);
      vRoca = smoothstep(.27, .40, 1. - N.y + (ru - .5) * .2 + (ru2 - .5) * .1);
      vec3 w = pow(abs(N), vec3(4.)); w /= w.x + w.y + w.z; vec3 q = vP * .055; vec3 q2 = vP * .21;
      vec3 r1 = texture2D(tRoca, q.zy).rgb * w.x + texture2D(tRoca, q.xz).rgb * w.y + texture2D(tRoca, q.xy).rgb * w.z, r2 = texture2D(tRoca, q2.zy).rgb * w.x + texture2D(tRoca, q2.xz).rgb * w.y + texture2D(tRoca, q2.xy).rgb * w.z;
      vec3 roca = vec3(.30, .285, .28) * (r1 * 2.75) * mix(vec3(1.), r2 * 2.75, .55 * cerca + .1) * (.72 + .5 * ru2); { vec3 q3 = vP * .0085; vec3 r3 = texture2D(tRoca, q3.zy).rgb * w.x + texture2D(tRoca, q3.xz).rgb * w.y + texture2D(tRoca, q3.xy).rgb * w.z; roca = mix(roca, vec3(.30, .285, .28) * r3 * 3.2 * (.75 + .5 * ru2), smoothstep(150., 900., dist) * .75); }
      vec3 ns = texture2D(tNieve, vP.xz * .23).rgb * 2.75; vec3 nieve = vec3(.86, .905, .96) * mix(1., ns.g, .3 * cerca + .08) * (.94 + .1 * ru);
      vec3 col = mix(nieve, roca, vRoca); col = mix(col, vec3(.11, .15, .14), bos * .5 * smoothstep(150., 700., dist)); col = mix(col, col * .82, bos * .6);
      col = mix(col, vec3(.42, .39, .37) * texture2D(tBal, vP.xz * .5).rgb * 2.75, cama * smoothstep(.35, .75, n1(vP.xz * .9) + cama * .35) * .75);
      diffuseColor.rgb = col;`)
      .replace('#include <normal_fragment_maps>', `
      { vec3 a = texture2D(tNieveN, vP.xz * .23).xyz * 2. - 1., b = texture2D(tNieveN, vP.xz * .031).xyz * 2. - 1.; vec3 t = vec3(a.x, 0., -a.y) * .55 * cerca + vec3(b.x, 0., -b.y) * .28;
        vec3 c = texture2D(tRocaN, abs(nMundo.x) > abs(nMundo.z) ? vP.zy * .055 : vP.xy * .055).xyz * 2. - 1.; vec3 tr = (abs(nMundo.x) > abs(nMundo.z) ? vec3(0., c.y, c.x) : vec3(c.x, c.y, 0.)) * .8;
        nMundo = normalize(nMundo + mix(t, tr, vRoca)); normal = normalize((viewMatrix * vec4(nMundo, 0.)).xyz); }`)
      .replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight ); directLight.color *= solAqui;'))
      .replace('#include <aomap_fragment>', `reflectedLight.indirectDiffuse *= vAO * (1. - uCueva * .9); reflectedLight.indirectSpecular *= .35 * vAO;
        { vec2 g = floor(vP.xz * 26.); float e = h1(g); vec3 vd = normalize(cameraPosition - vP); float br = step(.985, e) * pow(max(0., sin(e * 900. + dot(vd, vec3(17., 31., 23.)))), 24.) * (1. - vRoca) * (1. - smoothstep(6., 34., dist)); reflectedLight.directSpecular += vec3(2.4) * br * solAqui; }`);
  };
  m.customProgramCacheKey = () => 'suelo' + lejos; return m;
};
const mSuelo = matSuelo(false), mLejos = matSuelo(true);

/* ---------- losetas con nivel de detalle ---------- */
const TAM = 256, TC = 64, losas = []; const indices = {};
function indice(n) {
  if (indices[n]) return indices[n]; const a = [], w = n + 3; for (let j = 0; j < w - 1; j++) for (let i = 0; i < w - 1; i++) { const k = j * w + i; a.push(k, k + w, k + 1, k + 1, k + w, k + w + 1); }
  return indices[n] = new THREE.BufferAttribute(new Uint16Array(a), 1);
}
function geoLosa(tx, tz, st) {
  const n = TC / st, w = n + 3, p = new Float32Array(w * w * 3), no = new Int8Array(w * w * 4); let o = 0, mi = 1e9, ma = -1e9;
  for (let j = -1; j <= n + 1; j++) for (let i = -1; i <= n + 1; i++) {
    const a = clamp(i, 0, n) * st + tx * TC, b = clamp(j, 0, n) * st + tz * TC, f = i < 0 || j < 0 || i > n || j > n, h = alt[Math.min(b, NZ - 1) * NX + Math.min(a, NX - 1)]; mi = Math.min(mi, h); ma = Math.max(ma, h);
    p[o * 3] = a * CEL; p[o * 3 + 1] = h - (f ? 3 + st * 5 : 0); p[o * 3 + 2] = b * CEL; no[o * 4 + 1] = 127; o++;
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(no, 4, true)); g.setIndex(indice(n));
  const c = new THREE.Vector3((tx + .5) * TAM, (mi + ma) / 2, (tz + .5) * TAM); g.boundingSphere = new THREE.Sphere(c, Math.hypot(TAM * .71, (ma - mi) / 2 + 24)); return g;
}
for (let j = 0; j < FONDO / TAM; j++) for (let i = 0; i < ANCHO / TAM; i++) { const m = new THREE.Mesh(geoLosa(i, j, 8), mSuelo); m.receiveShadow = true; m.matrixAutoUpdate = false; escena.add(m); losas.push({ i, j, m, st: 8, g: { 8: m.geometry } }); }
const cola = [];
export function losasListas(todo) {
  const p = camara.position, k = [.7, 1, 1.35][calidad.n]; cola.length = 0;
  for (const t of losas) {
    const dx = Math.max(Math.abs((t.i + .5) * TAM - p.x) - TAM / 2, 0), dz = Math.max(Math.abs((t.j + .5) * TAM - p.z) - TAM / 2, 0), d = Math.hypot(dx, dz) / k, st = d < 240 ? 1 : d < 620 ? 2 : d < 1500 ? 4 : 8;
    if (st !== t.st) { if (t.g[st]) { t.m.geometry = t.g[st]; t.st = st; } else cola.push([d, t, st]); }
    if (d > 1400 && t.g[1]) { t.g[1].dispose(); delete t.g[1]; }
  }
  cola.sort((a, b) => a[0] - b[0]); for (const [, t, st] of cola.slice(0, todo ? 999 : 2)) { t.g[st] = geoLosa(t.i, t.j, st); t.m.geometry = t.g[st]; t.st = st; }
}
{ // cordillera lejana
  const { W, H: Hh, s } = pl, P = new Float32Array(W * Hh * 3), a = []; let o = 0; const L = 128, h = (i, j) => (s[(j * W + i) * 3] * 256 + s[(j * W + i) * 3 + 1]) / 65535 * 2600 - 100;
  for (let j = 0; j < Hh; j++) for (let i = 0; i < W; i++) { P[o++] = i * L - 10240; P[o++] = h(i, j) - 6; P[o++] = j * L - 11264; if (i < W - 1 && j < Hh - 1) { const x = i * L - 10240, z = j * L - 11264; if (x >= 256 && z >= 256 && x + L <= ANCHO - 256 && z + L <= FONDO - 256) continue; const k = j * W + i; a.push(k, k + W, k + 1, k + 1, k + W, k + W + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setIndex(a); g.computeVertexNormals(); const m = new THREE.Mesh(g, mLejos); m.frustumCulled = false; escena.add(m);
}
/* ---------- bosque ---------- */
export let nArboles = 0; const RCS = [85, 150, 210], uRC = { value: 210 }; let RC = 210, calA = -1; const cerca = [], celdas = new Map(); let ult = new THREE.Vector3(1e9, 0, 0);
export async function bosque() {
  const im = tMasc.image, c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x2 = c.getContext('2d', { willReadFrequently: true }); x2.drawImage(im, 0, 0); const d = x2.getImageData(0, 0, c.width, c.height).data;
  const mod = await modelo('pinos'), gA = n => { const o = mod.getObjectByName(n), l = []; o.traverse(k => k.isMesh && l.push(k)); return l; };
  const paso = TACTIL ? 9.5 : 8, T = 256, porLosa = new Map();
  for (let z = 8; z < FONDO - 8; z += paso) for (let x = 8; x < ANCHO - 8; x += paso) {
    const a = x + (azar() - .5) * paso * .95, b = z + (azar() - .5) * paso * .95, r = azar(), k = (Math.round(b / 4) * im.width + Math.round(a / 4)) * 4; if (d[k + 1] / 255 < .25 + r * .7) continue;
    const e = (.62 + azar() * .62) * (d[k + 1] > 200 ? 1 : .75), t = { x: a, y: H(a, b) - .3, z: b, e, g: azar() * 6.28, v: azar() * 3 | 0, c: .8 + azar() * .35 }; nArboles++;
    const q = (a / T | 0) + (b / T | 0) * 64; (porLosa.get(q) || porLosa.set(q, []).get(q)).push(t); const w = (a / 64 | 0) + (b / 64 | 0) * 256; (celdas.get(w) || celdas.set(w, []).get(w)).push(t);
  }
  // Lejos se dibuja un pino simple y cerca uno detallado; el sombreador oculta el que no toca.
  const oculta = (base, lejos) => { const m = base.clone(); conSol(m, lejos ? s => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n if (distance(instanceMatrix[3].xz, uOjo.xz) < uRC) transformed *= 0.;'); s.uniforms.uRC = uRC; s.vertexShader = 'uniform float uRC;\n' + s.vertexShader; } : s => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n { float D = distance(instanceMatrix[3].xz, uOjo.xz); if (D >= uRC) transformed *= 0.; float b = position.y * position.y * .0009; transformed.x += sin(uTiempo * 1.3 + instanceMatrix[3].x * .1) * b; transformed.z += cos(uTiempo * 1.1 + instanceMatrix[3].z * .1) * b; }'); s.uniforms.uRC = uRC; s.vertexShader = 'uniform float uRC;\n' + s.vertexShader; }); return m; };
  const mp = oculta(mat('pino'), true), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), P = new THREE.Vector3(), col = new THREE.Color();
  const pon = (t, k) => M.compose(P.set(t.x, t.y, t.z), Q.setFromAxisAngle(Y, t.g), E.set(t.e * k, t.e * k, t.e * k));
  const gl = gA('pinoL').find(m => m.material === mat('pino')).geometry;
  // Pino mini para el fondo del valle: 10 triángulos con los mismos colores promedio.
  const mini = (() => { gl.computeBoundingBox(); const B = gl.boundingBox, R = Math.max(B.max.x, B.max.z) * .92, h = B.max.y, A = Object.keys(gl.attributes), c = gl.attributes.color, pr = [0, 0, 0]; for (let i = 0; i < c.count; i++) { pr[0] += c.getX(i) / c.count; pr[1] += c.getY(i) / c.count; pr[2] += c.getZ(i) / c.count; }
    const l = [[R, h * .62, h * .1], [R * .66, h * .55, h * .45]].map(([r, a, y]) => new THREE.ConeGeometry(r, a, 5, 1, true).translate(0, y + a / 2, 0).toNonIndexed()), n = l.map(g => g.attributes.position.count), N = n[0] + n[1], G2 = new THREE.BufferGeometry(); for (const k of A) { if (k === 'color') { const w = new Float32Array(N * c.itemSize).fill(1); for (let i = 0; i < N; i++) w.set(pr, i * c.itemSize); G2.setAttribute(k, new THREE.BufferAttribute(w, c.itemSize)); } else { const s = l[0].attributes[k]; if (!s) continue; const w = new Float32Array(N * s.itemSize); w.set(l[0].attributes[k].array); w.set(l[1].attributes[k].array, n[0] * s.itemSize); G2.setAttribute(k, new THREE.BufferAttribute(w, s.itemSize)); } } return G2; })();
  const lejosL = [];
  for (const l of porLosa.values()) { const im2 = new THREE.InstancedMesh(gl, mp, l.length); l.forEach((t, i) => { im2.setMatrixAt(i, pon(t, [1, 1.27, .8][t.v])); im2.setColorAt(i, col.setScalar(t.c)); }); im2.computeBoundingSphere(); im2.matrixAutoUpdate = false; escena.add(im2); lejosL.push(im2); }
  const md = {}; ['pinoA', 'pinoB', 'pinoC'].forEach((n, v) => cerca.push(gA(n).map(m => { const q = new THREE.InstancedMesh(m.geometry, md[m.material.uuid] ??= oculta(m.material, false), 1100); q.castShadow = q.receiveShadow = true; q.frustumCulled = false; q.count = 0; q.setColorAt(0, col.setScalar(1)); escena.add(q); return q; })));
  bosqueCerca = () => {
    const p = camara.position; if (calA !== calidad.n) { calA = calidad.n; uRC.value = RC = RCS[calA]; ult.x = 1e9; } if (Math.hypot(p.x - ult.x, p.z - ult.z) < 22) return; ult.copy(p); const dm = [450, 700, 1100][calidad.n]; for (const m of lejosL) { const c = m.boundingSphere.center; m.geometry = Math.hypot(c.x - p.x, c.z - p.z) > dm ? mini : gl; } const n = [0, 0, 0], R = RC + 26, a = (p.x / 64 | 0), b = (p.z / 64 | 0);
    for (let j = b - 4; j <= b + 4; j++) for (let i = a - 4; i <= a + 4; i++) for (const t of celdas.get(i + j * 256) || []) { if (Math.hypot(t.x - p.x, t.z - p.z) > R || n[t.v] >= 1100) continue; pon(t, t.v === 2 ? 1.35 : 1); col.setScalar(t.c); for (const q of cerca[t.v]) { q.setMatrixAt(n[t.v], M); q.setColorAt(n[t.v], col); } n[t.v]++; }
    cerca.forEach((l, v) => l.forEach(q => { q.count = n[v]; q.instanceMatrix.needsUpdate = true; q.instanceColor.needsUpdate = true; }));
  };
}
export let bosqueCerca = () => { };
export function arbolesCerca(x, z, r) { const l = []; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) for (const t of celdas.get((x / 64 | 0) + i + ((z / 64 | 0) + j) * 256) || []) if (Math.hypot(t.x - x, t.z - z) < r) l.push(t); return l; }
/* ---------- nevada alrededor de la cámara ---------- */
const NC = TACTIL ? 2600 : 5000, pc = new Float32Array(NC * 3); for (let i = 0; i < NC * 3; i++) pc[i] = Math.random();
const copos = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(pc, 3)), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: G.tiempo, n: G.nevada, o: { value: new THREE.Vector3() }, v: { value: new THREE.Vector3() }, c: G.colSol, px: { value: 1 } },
  vertexShader: `uniform float t, n, px; uniform vec3 o, v; varying float a; void main(){ vec3 B = vec3(46., 30., 46.); vec3 p = position * B + v + vec3(sin(t * .8 + position.y * 40.) * .7, 0., cos(t * .7 + position.x * 40.) * .7); p = mod(p - o, B) - B * .5 + o; vec4 q = viewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * q; gl_PointSize = min(px * (26. + 22. * fract(position.x * 77.)) / max(.6, -q.z), px * 9.); a = step(position.z, n * .98) * smoothstep(23., 12., length(q.xyz)) * smoothstep(.5, 1.6, -q.z); }`,
  fragmentShader: 'uniform vec3 c; varying float a; void main(){ float d = length(gl_PointCoord - .5); gl_FragColor = vec4(mix(vec3(.8, .87, 1.), c, .35) * 1.05, a * smoothstep(.5, .12, d) * .85); }' }));
copos.frustumCulled = false; copos.renderOrder = 5; escena.add(copos);
export const viento = new THREE.Vector3(1.2, 0, .5); 
export function nieva(dt) { const u = copos.material.uniforms; copos.visible = G.nevada.value > .01 && G.cueva.value < .5; u.o.value.copy(camara.position); u.v.value.x += viento.x * dt; u.v.value.y -= (1.5 + viento.length() * .12) * dt; u.v.value.z += viento.z * dt; u.px.value = innerHeight / 700 * Math.min(devicePixelRatio, 2); }
