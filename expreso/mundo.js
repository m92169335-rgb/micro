// Mundo: relieve, montañas lejanas, bosque y nieve que cae.
import { FR, THREE, FARO, ponFaro, escena, camara, G, SOL, conSol, textura, mapaLuz, mat, modelo, clamp, suave, azar, TACTIL, calidad, via } from './nucleo.js';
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
const [pa, pl] = await Promise.all([png(`./tex/${FR ? 'fr_' : ''}altura.png`), png(`./tex/${FR ? 'fr_' : ''}lejos.png`)]), NX = pa.W, NZ = pa.H;
const alt = new Float32Array(NX * NZ); for (let i = 0; i < alt.length; i++) alt[i] = (pa.s[i * 3] * 256 + pa.s[i * 3 + 1]) / 65535 * 1800 - 100;
/** Altura del suelo en metros. */
export function H(x, z) {
  const fx = clamp(x / CEL, 0, NX - 1.001), fz = clamp(z / CEL, 0, NZ - 1.001), i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, k = j * NX + i;
  return u + v < 1 ? alt[k] + (alt[k + 1] - alt[k]) * u + (alt[k + NX] - alt[k]) * v : alt[k + NX + 1] + (alt[k + NX] - alt[k + NX + 1]) * (1 - u) + (alt[k + 1] - alt[k + NX + 1]) * (1 - v);
}
const tMasc = textura('mascara', false, false); tMasc.flipY = false;
export const bocas = [new THREE.Vector4(), new THREE.Vector4()], bocasY = new THREE.Vector4();   // portales del túnel: x, z, dirección
const tRoca = textura('roca'), tHier = FR ? textura('fr_hierba') : null;
/** Cultivos de Francia: rojo lavanda, verde trigo, azul girasol. */
const pc0 = FR ? await png('./tex/fr_campo.png') : null; let tCam = null; if (FR) { const d = new Uint8Array(pc0.W * pc0.H * 4); for (let i = 0; i < pc0.W * pc0.H; i++) { d[i * 4] = pc0.s[i * 3]; d[i * 4 + 1] = pc0.s[i * 3 + 1]; d[i * 4 + 2] = pc0.s[i * 3 + 2]; d[i * 4 + 3] = 255; } tCam = new THREE.DataTexture(d, pc0.W, pc0.H); tCam.minFilter = THREE.LinearMipmapLinearFilter; tCam.magFilter = THREE.LinearFilter; tCam.generateMipmaps = true; tCam.anisotropy = 4; tCam.needsUpdate = true; }
/** Qué cultivo hay en un punto: 0 lavanda, 1 trigo, 2 girasol, -1 nada. */
export function cultivo(x, z) { if (!pc0) return -1; const k = (Math.round(clamp(z / CEL, 0, pc0.H - 1)) * pc0.W + Math.round(clamp(x / CEL, 0, pc0.W - 1))) * 3; for (let i = 0; i < 3; i++) if (pc0.s[k + i] > 150) return i; return -1; }
/** ¿Este punto cae en un camino de tierra? */
let datV = null; export function enVereda(x, z) { datV ??= x2V.getImageData(0, 0, VER, VER).data; for (let i = 0; i < 2; i++) { const R = verR[i], a = (x - R.x) / R.z, b = (z - R.y) / R.w; if (a > 0 && b > 0 && a < 1 && b < 1) return datV[((i * VER / 2 + (b * VER / 2 | 0)) * VER + (a * VER | 0)) * 4] > 30; } return false; }
export const alud = { value: new THREE.Vector4(0, 0, 0, 0) };
/** Veredas pisadas en la nieve de los dos pueblos: un lienzo, mitad de arriba Edelmatt y mitad de abajo Hohgrat. */
const VER = 1024, cVer = document.createElement('canvas'); cVer.width = cVer.height = VER; const x2V = cVer.getContext('2d'); x2V.fillRect(0, 0, VER, VER); const tVer = new THREE.CanvasTexture(cVer); tVer.flipY = false; tVer.anisotropy = 4;
const verR = FR ? [new THREE.Vector4(690, 1870, 420, 210), new THREE.Vector4(6880, 2205, 640, 320)] : [new THREE.Vector4(690, 2240, 420, 210), new THREE.Vector4(6920, 2420, 380, 190)];
export function vereda(z, pts, ancho = 2) { const R = verR[z], m = VER / R.z, y0 = z * VER / 2; x2V.save(); x2V.beginPath(); x2V.rect(0, y0, VER, VER / 2); x2V.clip(); x2V.strokeStyle = '#fff'; x2V.lineWidth = ancho * m; x2V.lineCap = x2V.lineJoin = 'round'; x2V.filter = 'blur(1.6px)'; x2V.beginPath(); const P = pts.map(([x, y]) => [(x - R.x) * m, y0 + (y - R.y) * m]); x2V.moveTo(...P[0]); if (P.length === 1) x2V.lineTo(P[0][0] + .1, P[0][1]); for (let i = 1; i < P.length; i++) { const a = P[i], b = P[i + 1]; b ? x2V.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2) : x2V.lineTo(...a); } x2V.stroke(); x2V.restore(); tVer.needsUpdate = true; }
const glSol = `vec3(${SOL.x.toFixed(4)},${SOL.y.toFixed(4)},${SOL.z.toFixed(4)})`;
/** Ruido ya calculado: cada punto guarda sus cuatro esquinas, así el teléfono lee una vez en lugar de hacer cuatro cuentas. */
const tRui = (() => { const n = 512, v = new Uint8Array(n * n), d = new Uint8Array(n * n * 4); let s = 4711; for (let i = 0; i < v.length; i++) { s = Math.imul(s ^ s >>> 15, 0x2c1b3c6d) + 0x9e3779b9 | 0; let q = Math.imul(s ^ s >>> 13, 0x297a2d39); q ^= q >>> 16; v[i] = q & 255; }
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const k = (j * n + i) * 4, a = (i + 1) % n, b = (j + 1) % n; d[k] = v[j * n + i]; d[k + 1] = v[j * n + a]; d[k + 2] = v[b * n + i]; d[k + 3] = v[b * n + a]; }
  const t = new THREE.DataTexture(d, n, n); t.needsUpdate = true; return t; })();
const matSuelo = lejos => {
  const m = new THREE.MeshStandardMaterial({ roughness: .86, side: THREE.FrontSide });
  m.onBeforeCompile = s => { ponFaro(s);
    Object.assign(s.uniforms, { tLuz: G.luz, tMasc: { value: tMasc }, tRoca: { value: tRoca }, tRui: { value: tRui }, uBoca: { value: bocas }, uBocaY: { value: bocasY }, uCueva: G.cueva, tVer: { value: tVer }, uVer: { value: verR }, tHier: { value: tHier }, tCam: { value: tCam }, uT: G.tiempo });
    s.vertexShader = 'varying vec3 vP; varying vec3 vN0;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvP = position; vN0 = normal;');
    s.fragmentShader = FARO + `varying vec3 vP; varying vec3 vN0; uniform sampler2D tLuz, tMasc, tRoca; uniform highp sampler2D tRui; uniform vec4 uBoca[2], uBocaY; uniform float uCueva; float solAqui, vAO; vec3 nMundo; float vRoca; vec3 gBulto; uniform sampler2D tVer, tHier, tCam; uniform vec4 uVer[2]; uniform float uT; float surc = 0.;
      float h1(vec2 p){ p = mod(p, 1024.); vec3 q = fract(p.xyx * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
      // ruido con su pendiente exacta: (valor, d/dx, d/dy). Así el relieve sale liso, sin cuadritos.
      vec3 nd(vec2 p){ vec2 i = floor(p), f = fract(p), u = f * f * (3. - 2. * f), d = 6. * f * (1. - f); vec4 q = texelFetch(tRui, ivec2(i) & 511, 0); float a = q.x, b = q.y, c = q.z, e = q.w, k = a - b - c + e; return vec3(a + (b - a) * u.x + (c - a) * u.y + k * u.x * u.y, d * vec2(b - a + k * u.y, c - a + k * u.x)); }
      float n1(vec2 p){ return nd(p).x; }
      vec3 grieta(vec2 p, vec2 e){ vec3 n = nd(p * e); float s = n.x * 2. - 1., v = 1. - abs(s); return vec3(v * v, -4. * v * sign(s) * n.yz * e); }
      vec3 sin2(vec2 p, vec2 a, vec2 b, float s){ float k = n1(p * .9 + s * 7.) * 6., i = floor(k), f = smoothstep(.3, .7, fract(k)); vec3 c = vec3(0.); if (f < .999) c += textureGrad(tRoca, p + sin(vec2(3., 7.) * (i + s)) * .5, a, b).rgb * (1. - f); if (f > .001) c += textureGrad(tRoca, p + sin(vec2(3., 7.) * (i + 1. + s)) * .5, a, b).rgb * f; return c; }
      vec3 roc(vec3 q, vec3 a, vec3 b, vec3 N, float s){ vec3 A = abs(N), w = pow(A, vec3(5.)); w /= w.x + w.y + w.z; w = max(w - .08, 0.); w /= w.x + w.y + w.z; vec3 c = vec3(0.); if (w.x > 0.) c += sin2(q.zy, a.zy, b.zy, s) * w.x; if (w.y > 0.) c += sin2(q.xz, a.xz, b.xz, s) * w.y; if (w.z > 0.) c += sin2(q.xy, a.xy, b.xy, s) * w.z; return c; }\n` + s.fragmentShader
      .replace('#include <map_fragment>', `
      ${lejos ? 'nMundo = normalize(vN0); solAqui = 1.; vAO = 1.; float bos = 0.;' : `
      for (int i = 0; i < 2; i++) { vec2 d = vP.xz - uBoca[i].xy; float a = dot(d, uBoca[i].zw), l = abs(dot(d, vec2(-uBoca[i].w, uBoca[i].z))), y = vP.y - (i == 0 ? uBocaY.x : uBocaY.y); if (a > -5. && a < 34. && l < 4.6 && y > -.45 && y < 8.4) discard; }
      vec2 uvL = (vP.xz / 4. + .5) / vec2(2049., 1025.); vec3 lz = texture2D(tLuz, uvL).rgb, mk = texture2D(tMasc, uvL).rgb; nMundo.xz = lz.rg * 2. - 1.; nMundo.y = sqrt(max(.02, 1. - dot(nMundo.xz, nMundo.xz))); solAqui = smoothstep(.06, .9, lz.b) * (1. - uCueva); nMundo = normalize(mix(normalize(vN0), nMundo, smoothstep(70., 220., length(vP - cameraPosition)))); vAO = mix(.42, 1., min(1., mk.r * 1.08)); float bos = mk.g;`}
      float dist = length(vP - cameraPosition), cerca = 1. - smoothstep(60., 260., dist); vec3 N = nMundo;
      float ru = n1(vP.xz * .045) * .5 + n1(vP.xz * .19) * .3 + n1(vP.xz * .83) * .2, ru2 = n1(vec2(vP.x * .35 + vP.z * .35, vP.y * 2.2 + n1(vP.xz * .02) * 30.) * .06);
      float pend = 1. - N.y + (ru - .5) * .24 + (ru2 - .5) * .12, fd = 1. - smoothstep(250., 1100., dist), emp = 0.; vec3 r1 = vec3(.75), gg = vec3(0.), roca = vec3(.25), dX = dFdx(vP), dY = dFdy(vP); vRoca = 0.;
      ${FR ? 'emp = smoothstep(.72, .5, min(abs(normalize(cross(dX, dY)).y), N.y));' : ''}
      // La roca es lo más caro: solo se calcula donde de verdad puede asomarse.
      if (emp > 0. || pend > .315 - .15) {
        // Detalle parejo a cualquier distancia: dos escalas vecinas que se funden, sin repetición visible.
        float lg = clamp(log(dist / 22. + .001) / 1.2528, 0., 3.), i0 = min(floor(lg), 2.), e0 = .23 * pow(3.5, -i0), fu = smoothstep(.25, .75, lg - i0); r1 = vec3(0.);
        if (fu < .999) r1 += roc(vP * e0, dX * e0, dY * e0, N, i0) * (1. - fu); if (fu > .001) r1 += roc(vP * e0 / 3.5, dX * e0 / 3.5, dY * e0 / 3.5, N, i0 + 1.) * fu; r1 *= 2.75; float lu = dot(r1, vec3(.33));
        vRoca = max(emp, smoothstep(-.035, .035 + dist * .00002, pend - .315 + (lu - .75) * .13));
        if (vRoca > 0.) { vec2 pq = vec2(vP.x * .62 + vP.z * .78, vP.y * .55) + n1(vP.xz * .03) * 6.; gg = grieta(pq, vec2(.075, .05)) * .55; if (fd > 0.) gg += grieta(pq + 9., vec2(.21, .13)) * .3 * fd; if (cerca > 0.) gg += grieta(pq + 5., vec2(.6, .34)) * .15 * cerca;
          roca = mix(vec3(.27, .262, .262), vec3(.34, .305, .27), n1(vP.xz * .011 + vP.y * .013)) * mix(vec3(lu), r1, .5) * (.62 + .62 * ru2); roca *= (.8 + .3 * smoothstep(.2, .9, N.y)) * mix(1.15, .5, smoothstep(.35, .95, gg.x)); } }
      
      ${FR ? `
      // Francia: pasto alpino que se vuelve campo seco, cultivos en surcos y nieve solo en lo alto
      float E = smoothstep(1900., 3900., vP.x + (n1(vP.xz * .0021) - .5) * 1100.), seco = smoothstep(.25, .75, n1(vP.xz * .0065) * .6 + n1(vP.xz * .031) * .4);
      vec3 th = mix(texture2D(tHier, vP.xz * .31).rgb, texture2D(tHier, mat2(.8, .6, -.6, .8) * vP.xz * .047).rgb, .3 + .5 * smoothstep(8., 70., dist)) * 2.75; th = mix(vec3(1.), th, 1. - smoothstep(200., 900., dist) * .7);
      vec3 nieve = mix(mix(vec3(.105, .165, .040), vec3(.21, .25, .075), ru), mix(vec3(.20, .215, .07), vec3(.40, .335, .165), seco * .75 + ru * .25), E) * th;
      nieve = mix(nieve, vec3(.10, .135, .055), ${lejos ? '.75 * smoothstep(.45, .6, n1(vP.xz * .0043) * .6 + n1(vP.xz * .013) * .4)' : '0.'});
      float plan = 0.; ${lejos ? '' : `{ vec3 cm = texture2D(tCam, uvL).rgb; plan = smoothstep(.3, .7, max(cm.r, max(cm.g, cm.b))); if (plan > .001) {
        float V = -vP.x * .970296 + vP.z * .241922, v = V / 1.7, w = fwidth(v), a = smoothstep(.22, .75, w), on = .5 + .5 * cos(v * 6.28318), ma = n1(vP.xz * .4) * .5 + n1(vP.xz * 2.3) * .5; vec3 tierra = vec3(.36, .275, .185) * (.8 + .4 * ma);
        float kL = mix(smoothstep(.25, .75, on + (ma - .5) * .5), .8, a), kT = mix(smoothstep(.05, .5, on + (ma - .3) * .7), .9, a), on2 = n1(vP.xz * .035 + vec2(uT * .35, 0.));
        vec3 cu = mix(tierra, mix(vec3(.225, .135, .47), vec3(.36, .235, .66), ma * .6 + on2 * .4), kL) * cm.r + mix(tierra, mix(vec3(.55, .385, .13), vec3(.78, .60, .27), ma * .4 + on2 * .6), kT) * cm.g + mix(tierra * .8, mix(vec3(.23, .28, .07), vec3(.82, .52, .04), smoothstep(.35, .6, ma)), kT) * cm.b;
        nieve = mix(nieve, cu / max(.001, cm.r + cm.g + cm.b), plan); surc = -sin(v * 6.28318) * .55 * plan * (1. - a); } }`}
      float pie = vP.y - (610. + 1100. * smoothstep(1500., 3600., vP.x)) + (ru - .5) * 190.; float nv = smoothstep(-35., 45., pie + 60. * (N.y - .8)); nieve = mix(nieve, vec3(.90, .93, .97), nv);
      { float ag = 219. + (vP.z > 2420. ? -.018 : -.03) * (vP.z - 2420.), pl = smoothstep(4.2, 2.2, abs(vP.y - ag)) * step(3500., vP.x) * step(vP.x, 4500.); nieve = mix(nieve, vec3(.50, .46, .38) * (.7 + .6 * n1(vP.xz * 1.9)), pl); vRoca *= 1. - pl; }
      vRoca *= 1. - plan; roca = mix(roca, roca * vec3(1.65, 1.45, 1.2) + vec3(.05, .042, .03), .35 + .65 * E);` : `vec3 nieve = vec3(.925, .945, .975) * (.96 + .05 * ru);`}
      vec3 o1 = nd(vP.xz * .021), o2 = nd(mat2(.86, .5, -.5, .86) * vP.xz * vec2(.06, .2)), o3 = nd(mat2(.86, .5, -.5, .86) * vP.xz * vec2(.32, 1.15)); mat2 gi = mat2(.86, -.5, .5, .86);
      vec2 gn = o1.yz * .021 * 2.2 + gi * (o2.yz * vec2(.06, .2)) * .75 * fd + gi * (o3.yz * vec2(.32, 1.15)) * .07 * cerca; ${FR ? 'gn = gn * .6 + vec2(-.970296, .241922) * surc;' : ''} gBulto = mix(vec3(gn.x, 0., gn.y), -vec3(.62 * gg.y, .55 * gg.z, .78 * gg.y) * 3.4, vRoca);
      ${lejos ? '' : `{ vec2 vu = (vP.xz - uVer[0].xy) / uVer[0].zw; float k = 0.; if (vu.x > 0. && vu.x < 1. && vu.y > 0. && vu.y < 1.) k = texture2D(tVer, vec2(vu.x, vu.y * .5)).r; else { vu = (vP.xz - uVer[1].xy) / uVer[1].zw; if (vu.x > 0. && vu.x < 1. && vu.y > 0. && vu.y < 1.) k = texture2D(tVer, vec2(vu.x, .5 + vu.y * .5)).r; }
        ${FR ? `k = smoothstep(.15, .6, k + (ru - .5) * .35 * step(.01, k)); nieve = mix(nieve, vec3(.60, .50, .36) * (.72 + .45 * n1(vP.xz * 3.1) * n1(vP.xz * .7 + 5.) + .12 * ru), k * .93); vRoca *= 1. - k; }` : `
        // huellas de botas: un óvalo por celda, girado al azar, con su borde hundido
        k = smoothstep(.12, .7, k); if (k > .01 && dist < 34.) { float ti = 0.; vec2 gt = vec2(0.); for (int c = 0; c < 2; c++) { vec2 q = vP.xz * 1.9 + float(c) * 17.37, id = floor(q), f = fract(q) - .5; float r = h1(id + float(c) * 31.), an = (r - .5) * 2.4 + float(c) * 1.3, co = cos(an), si = sin(an); f += (vec2(h1(id + 3.), h1(id + 9.)) - .5) * .3; vec2 o = vec2(co * f.x + si * f.y, -si * f.x + co * f.y) / vec2(.31, .125); float d = length(o), m = smoothstep(1.12, .78, d) * step(1. - k * .6, h1(id + 21.)); ti = max(ti, m); float w = smoothstep(.62, .95, d) * smoothstep(1.35, 1., d) * step(1. - k * .6, h1(id + 21.)); vec2 e = o / max(d, .01) / vec2(.31, .125); gt += normalize(vec2(co * e.x - si * e.y, si * e.x + co * e.y)) * w; }
          float ce = 1. - smoothstep(10., 34., dist); nieve *= 1. - ti * .13 * ce; gBulto.xz += gt * .5 * ce * (1. - vRoca); } nieve *= mix(vec3(1.), vec3(.90, .91, .93), k); }`}`}
      vec3 col = mix(nieve, roca, vRoca); col = mix(col, ${FR ? 'vec3(.085, .12, .045)' : 'vec3(.11, .15, .14)'}, bos * .5 * smoothstep(150., 700., dist)); col = mix(col, col * .82, bos * .6);
      diffuseColor.rgb = col;`)
      .replace('#include <normal_fragment_maps>', `
      { vec3 g = gBulto - nMundo * dot(gBulto, nMundo); nMundo = normalize(nMundo - g); normal = normalize((viewMatrix * vec4(nMundo, 0.)).xyz); }`)
      .replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight ); directLight.color *= solAqui;') + `
{ float nl = dot(nMundo, ${glSol}); reflectedLight.directDiffuse *= mix(1., clamp((nl * .84 + .16) / max(nl, .1), 1., 1.8), 1. - vRoca); }`)
      .replace('#include <aomap_fragment>', `reflectedLight.indirectDiffuse *= vAO * (1. - uCueva * .9); reflectedLight.indirectSpecular *= .35 * vAO; FARO(vP, nMundo)`);
  };
  m.customProgramCacheKey = () => 'suelo' + lejos + FR; return m;
};
const mSuelo = matSuelo(false), mLejos = matSuelo(true);

/* ---------- losetas con nivel de detalle ---------- */
const TAM = 256, TC = 64, losas = []; const indices = {};
function indice(n) {
  if (indices[n]) return indices[n]; const a = [], w = n + 3; for (let j = 0; j < w - 1; j++) for (let i = 0; i < w - 1; i++) { const k = j * w + i; a.push(k, k + w, k + 1, k + 1, k + w, k + w + 1); }
  return indices[n] = new THREE.BufferAttribute(new Uint16Array(a), 1);
}
function geoLosa(tx, tz, st) {
  const n = TC / st, w = n + 3, p = new Float32Array(w * w * 3), no = new Int16Array(w * w * 4); let o = 0, mi = 1e9, ma = -1e9;
  for (let j = -1; j <= n + 1; j++) for (let i = -1; i <= n + 1; i++) {
    const a = clamp(i, 0, n) * st + tx * TC, b = clamp(j, 0, n) * st + tz * TC, f = i < 0 || j < 0 || i > n || j > n, h = alt[Math.min(b, NZ - 1) * NX + Math.min(a, NX - 1)]; mi = Math.min(mi, h); ma = Math.max(ma, h);
    p[o * 3] = a * CEL; p[o * 3 + 1] = h - (f ? 3 + st * 5 : 0); p[o * 3 + 2] = b * CEL; { const I = Math.min(a, NX - 1), K2 = Math.min(b, NZ - 1), dx = (alt[K2 * NX + Math.min(I + 1, NX - 1)] - alt[K2 * NX + Math.max(I - 1, 0)]) / 8, dz = (alt[Math.min(K2 + 1, NZ - 1) * NX + I] - alt[Math.max(K2 - 1, 0) * NX + I]) / 8, q = 32767 / Math.hypot(dx, 1, dz); no[o * 4] = -dx * q; no[o * 4 + 1] = q; no[o * 4 + 2] = -dz * q; } o++;
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(no, 4, true)); g.setIndex(indice(n));
  const c = new THREE.Vector3((tx + .5) * TAM, (mi + ma) / 2, (tz + .5) * TAM); g.boundingSphere = new THREE.Sphere(c, Math.hypot(TAM * .71, (ma - mi) / 2 + 24)); return g;
}
for (let j = 0; j < FONDO / TAM; j++) for (let i = 0; i < ANCHO / TAM; i++) { const m = new THREE.Mesh(geoLosa(i, j, 8), mSuelo); m.receiveShadow = true; m.matrixAutoUpdate = false; m.renderOrder = 1; escena.add(m); losas.push({ i, j, m, st: 8, g: { 8: m.geometry } }); }
// Lo lejano se dibuja junto: cada bloque reúne 4 × 4 losetas y se ve igual, pero le cuesta 16 veces menos órdenes al teléfono.
const bloques = []; {
  const B = 4, gr = new Map(); for (const t of losas) { const k = (t.i / B | 0) + (t.j / B | 0) * 99; (gr.get(k) || gr.set(k, []).get(k)).push(t); }
  for (const l of gr.values()) {
    const g0 = l[0].g[8], nv = g0.attributes.position.count, ix = g0.index.array, p = new Float32Array(nv * 3 * l.length), no = new Int16Array(nv * 4 * l.length), a = new Uint16Array(ix.length * l.length), caja = new THREE.Box3();
    l.forEach((t, n) => { const g = t.g[8]; p.set(g.attributes.position.array, n * nv * 3); no.set(g.attributes.normal.array, n * nv * 4); for (let i = 0; i < ix.length; i++) a[n * ix.length + i] = ix[i] + n * nv; caja.union(new THREE.Box3().setFromBufferAttribute(g.attributes.position)); });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(no, 4, true)); g.setIndex(new THREE.BufferAttribute(a, 1)); g.boundingSphere = caja.getBoundingSphere(new THREE.Sphere());
    const m = new THREE.Mesh(g, mSuelo); m.receiveShadow = true; m.matrixAutoUpdate = false; m.renderOrder = 1; m.visible = false; escena.add(m); bloques.push({ m, l });
  }
}
const cola = [];
export function losasListas(todo) {
  const p = camara.position, k = [.7, 1, 1.35][calidad.n] * (calidad.eco ? .7 : 1); cola.length = 0;
  for (const t of losas) {
    const dx = Math.max(Math.abs((t.i + .5) * TAM - p.x) - TAM / 2, 0), dz = Math.max(Math.abs((t.j + .5) * TAM - p.z) - TAM / 2, 0), d = Math.hypot(dx, dz) / k, st = d < 240 ? 1 : d < 620 ? 2 : d < 1500 ? 4 : 8;
    if (st !== t.st) { if (t.g[st]) { t.m.geometry = t.g[st]; t.st = st; } else cola.push([d, t, st]); }
    if (d > 1400 && t.g[1]) { t.g[1].dispose(); delete t.g[1]; }
  }
  cola.sort((a, b) => a[0] - b[0]); for (const [, t, st] of cola.slice(0, todo ? 999 : 2)) { t.g[st] = geoLosa(t.i, t.j, st); t.m.geometry = t.g[st]; t.st = st; }
  for (const b of bloques) { const junto = b.l.every(t => t.st === 8); if (b.m.visible !== junto) { b.m.visible = junto; for (const t of b.l) t.m.visible = !junto; } }
}
{ // cordillera lejana
  const { W, H: Hh, s } = pl, P = new Float32Array(W * Hh * 3), a = []; let o = 0; const L = 128, h = (i, j) => (s[(j * W + i) * 3] * 256 + s[(j * W + i) * 3 + 1]) / 65535 * 2600 - 100;
  for (let j = 0; j < Hh; j++) for (let i = 0; i < W; i++) { P[o++] = i * L - 10240; P[o++] = h(i, j) - 6; P[o++] = j * L - 11264; if (i < W - 1 && j < Hh - 1) { const x = i * L - 10240, z = j * L - 11264; if (x >= 256 && z >= 256 && x + L <= ANCHO - 256 && z + L <= FONDO - 256) continue; const k = j * W + i; a.push(k, k + W, k + 1, k + 1, k + W, k + W + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setIndex(a); g.computeVertexNormals(); const m = new THREE.Mesh(g, mLejos); m.frustumCulled = false; m.renderOrder = 2; escena.add(m);
}
/* ---------- bosque ---------- */
export let nArboles = 0; const RCS = [85, 150, 210], uRC = { value: 210 }; let RC = 210, calA = -1; const cerca = [], celdas = new Map(); let ult = new THREE.Vector3(1e9, 0, 0);
/** En los Alpes, abetos; al bajar a la Provenza, encinas, olivos, pinos piñoneros y cipreses. */
const especie = (x, r) => { const E = suave(1900, 3700, x + (azar() - .5) * 900); if (azar() > E) return 0; return r < .42 ? 1 : r < .64 ? 2 : r < .86 ? 3 : 4; };
export async function bosque() {
  const im = tMasc.image, c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x2 = c.getContext('2d', { willReadFrequently: true }); x2.drawImage(im, 0, 0); const d = x2.getImageData(0, 0, c.width, c.height).data;
  const mod = await modelo(FR ? 'fr_arboles' : 'pinos'), gA = n => { const o = mod.getObjectByName(n), l = []; o.traverse(k => k.isMesh && l.push(k)); return l; };
  const paso = TACTIL ? 9.5 : 8, T = FR ? 400 : 256, porLosa = new Map();
  for (let z = 8; z < FONDO - 8; z += paso) for (let x = 8; x < ANCHO - 8; x += paso) {
    const a = x + (azar() - .5) * paso * .95, b = z + (azar() - .5) * paso * .95, r = azar(), k = (Math.round(b / 4) * im.width + Math.round(a / 4)) * 4; if (d[k + 1] / 255 < .25 + r * .7) continue;
    const e = (.62 + azar() * .62) * (d[k + 1] > 200 ? 1 : .75), t = { x: a, y: H(a, b) - .3, z: b, e, g: azar() * 6.28, v: FR ? especie(a, azar()) : azar() * 3 | 0, c: .8 + azar() * .35 }; nArboles++;
    const q = (a / T | 0) + (b / T | 0) * 64 + (FR ? t.v * 4096 : 0); (porLosa.get(q) || porLosa.set(q, []).get(q)).push(t); const w = (a / 64 | 0) + (b / 64 | 0) * 256; (celdas.get(w) || celdas.set(w, []).get(w)).push(t);
  }
  // Francia: en cada zona se quedan los árboles que más hay; así el teléfono dibuja menos grupos.
  if (FR) { const z = new Map(); for (const [q, l] of porLosa) { const k = q % 4096; (z.get(k) || z.set(k, []).get(k)).push(l); } porLosa.clear(); for (const [k, g] of z) { g.sort((a, b) => b.length - a.length); g.forEach((l, i) => { const m = i < 2 && l.length > 7 || !i ? l : g[0]; if (m !== l) for (const t of l) { t.v = g[0][0].v; m.push(t); } }); g.forEach((l, i) => { if (!i || i < 2 && l.length > 7) porLosa.set(k + l[0].v * 4096, l); }); } }
  // Lejos se dibuja un pino simple y cerca uno detallado; el sombreador oculta el que no toca.
  const oculta = (base, lejos) => { const m = base.clone(); conSol(m, lejos ? s => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n if (distance(instanceMatrix[3].xz, uOjo.xz) < uRC) transformed *= 0.;'); s.uniforms.uRC = uRC; s.vertexShader = 'uniform float uRC;\n' + s.vertexShader; } : s => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n { float D = distance(instanceMatrix[3].xz, uOjo.xz); if (D >= uRC) transformed *= 0.; float b = position.y * position.y * .0009; transformed.x += sin(uTiempo * 1.3 + instanceMatrix[3].x * .1) * b; transformed.z += cos(uTiempo * 1.1 + instanceMatrix[3].z * .1) * b; }'); s.uniforms.uRC = uRC; s.vertexShader = 'uniform float uRC;\n' + s.vertexShader; }); return m; };
  const mp = { pino: oculta(mat('pino'), true), hoja: oculta(mat('hoja'), true) }, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), P = new THREE.Vector3(), col = new THREE.Color();
  const pon = (t, k) => M.compose(P.set(t.x, t.y, t.z), Q.setFromAxisAngle(Y, t.g), E.set(t.e * k, t.e * k, t.e * k));
  const ESP = FR ? ['abeto', 'encina', 'olivo', 'paraguas', 'cipres'] : ['pinoA', 'pinoB', 'pinoC'], ESC = FR ? [1, 1, 1, 1, 1] : [1, 1.27, .8], GL = (FR ? ESP.map(n => n + 'L') : ['pinoL']).map(n => { const m = gA(n).find(k => k.material === mat('pino') || k.material === mat('hoja')); return { g: m.geometry, m: m.material === mat('pino') ? mp.pino : mp.hoja, c: m.material === mat('pino') }; });
  // Pino mini para el fondo del valle: 10 triángulos con los mismos colores promedio.
  const mini = GL.map(({ g: gl, c: cono }) => { gl.computeBoundingBox(); const B = gl.boundingBox, R = Math.max(B.max.x, B.max.z) * .92, h = B.max.y, A = Object.keys(gl.attributes), c = gl.attributes.color, pr = [0, 0, 0]; for (let i = 0; i < c.count; i++) { pr[0] += c.getX(i) / c.count; pr[1] += c.getY(i) / c.count; pr[2] += c.getZ(i) / c.count; }
    const l = !cono ? [new THREE.CylinderGeometry(R * .55, R, h * .5, 5, 1, true).translate(0, h * .5, 0).toNonIndexed(), new THREE.ConeGeometry(R * .56, h * .26, 5, 1, true).translate(0, h * .88, 0).toNonIndexed()] : [[R, h * .62, h * .1], [R * .66, h * .55, h * .45]].map(([r, a, y]) => new THREE.ConeGeometry(r, a, 5, 1, true).translate(0, y + a / 2, 0).toNonIndexed()), n = l.map(g => g.attributes.position.count), N = n[0] + n[1], G2 = new THREE.BufferGeometry(); for (const k of A) { if (k === 'color') { const w = new Float32Array(N * c.itemSize).fill(1); for (let i = 0; i < N; i++) w.set(pr, i * c.itemSize); G2.setAttribute(k, new THREE.BufferAttribute(w, c.itemSize)); } else { const s = l[0].attributes[k]; if (!s) continue; const w = new Float32Array(N * s.itemSize); w.set(l[0].attributes[k].array); w.set(l[1].attributes[k].array, n[0] * s.itemSize); G2.setAttribute(k, new THREE.BufferAttribute(w, s.itemSize)); } } return G2; }); const ele = l => GL[FR ? l[0].v : 0], cual = l => mini[FR ? l[0].v : 0];
  const lejosL = [];
  for (const l of porLosa.values()) { const e0 = ele(l), im2 = new THREE.InstancedMesh(e0.g, e0.m, l.length); im2.userData = { g: e0.g, mi: cual(l) }; l.forEach((t, i) => { im2.setMatrixAt(i, pon(t, ESC[t.v])); im2.setColorAt(i, col.setScalar(t.c)); }); im2.computeBoundingSphere(); im2.matrixAutoUpdate = false; escena.add(im2); lejosL.push(im2); }
  // El fondo del bosque también va junto: cuando una zona grande queda lejos completa, se dibuja de una sola vez.
  const zonas = []; { const Z = FR ? 1200 : 1024, m = new Map(); for (const im2 of lejosL) { const c = im2.boundingSphere.center, k = (c.x / Z | 0) + (c.z / Z | 0) * 99 + '/' + im2.userData.mi.uuid; (m.get(k) || m.set(k, []).get(k)).push(im2); }
    for (const l of m.values()) { if (l.length < 2) continue; const n = l.reduce((a, q) => a + q.count, 0), q = new THREE.InstancedMesh(l[0].userData.mi, l[0].material, n); q.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3); let o = 0; for (const e of l) { q.instanceMatrix.array.set(e.instanceMatrix.array, o * 16); q.instanceColor.array.set(e.instanceColor.array, o * 3); o += e.count; } q.computeBoundingSphere(); q.matrixAutoUpdate = false; q.visible = false; escena.add(q); zonas.push({ q, l }); } }
  const md = {}; ESP.forEach((n, v) => cerca.push(gA(n).map(m => { const q = new THREE.InstancedMesh(m.geometry, md[m.material.uuid] ??= oculta(m.material, false), 1100); q.castShadow = q.receiveShadow = true; q.frustumCulled = false; q.count = 0; q.setColorAt(0, col.setScalar(1)); escena.add(q); return q; })));
  bosqueCerca = () => {
    const p = camara.position; if (calA !== calidad.n + calidad.eco * 10) { calA = calidad.n; uRC.value = RC = RCS[calA] * (calidad.eco ? .7 : 1); ult.x = 1e9; } if (Math.hypot(p.x - ult.x, p.z - ult.z) < 22) return; ult.copy(p); calA = calidad.n + calidad.eco * 10; const dm = [450, 700, 1100][calidad.n] * (calidad.eco ? .7 : 1) * (FR ? .7 : 1); for (const m of lejosL) { const c = m.boundingSphere.center; m.geometry = Math.hypot(c.x - p.x, c.z - p.z) > dm ? m.userData.mi : m.userData.g; } for (const z of zonas) { const j = z.l.every(m => m.geometry === m.userData.mi); if (z.q.visible !== j) { z.q.visible = j; for (const m of z.l) m.visible = !j; } } const n = ESP.map(() => 0), R = RC + 26, a = (p.x / 64 | 0), b = (p.z / 64 | 0);
    for (let j = b - 4; j <= b + 4; j++) for (let i = a - 4; i <= a + 4; i++) for (const t of celdas.get(i + j * 256) || []) { if (Math.hypot(t.x - p.x, t.z - p.z) > R || n[t.v] >= 1100) continue; pon(t, !FR && t.v === 2 ? 1.35 : 1); col.setScalar(t.c); for (const q of cerca[t.v]) { q.setMatrixAt(n[t.v], M); q.setColorAt(n[t.v], col); } n[t.v]++; }
    cerca.forEach((l, v) => l.forEach(q => { q.count = n[v]; q.instanceMatrix.needsUpdate = true; q.instanceColor.needsUpdate = true; }));
  };
}
export let bosqueCerca = () => { };
export function arbolesCerca(x, z, r) { const l = []; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) for (const t of celdas.get((x / 64 | 0) + i + ((z / 64 | 0) + j) * 256) || []) if (Math.hypot(t.x - x, t.z - z) < r) l.push(t); return l; }
/* ---------- nevada alrededor de la cámara ---------- */
const NC = TACTIL ? 2600 : 5000, pc = new Float32Array(NC * 3); for (let i = 0; i < NC * 3; i++) pc[i] = Math.random();
const copos = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(pc, 3)), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: G.tiempo, n: FR ? G.polvo : G.nevada, o: { value: new THREE.Vector3() }, v: { value: new THREE.Vector3() }, c: G.colSol, px: { value: 1 }, mn: { value: 0 } },
  vertexShader: `uniform float t, n, px, mn; uniform vec3 o, v; varying float a; void main(){ vec3 B = vec3(46., 30., 46.); vec3 p = position * B + v + vec3(sin(t * .8 + position.y * 40.) * .7, 0., cos(t * .7 + position.x * 40.) * .7); p = mod(p - o, B) - B * .5 + o; vec4 q = viewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * q; gl_PointSize = min(px * (26. + 22. * fract(position.x * 77.)) / max(.6, -q.z), px * 9.); a = step(position.z, n * .98) * smoothstep(23., 12., length(q.xyz)) * smoothstep(.5 + mn, 1.6 + mn, length(q.xyz)); }`,
  fragmentShader: `uniform vec3 c; varying float a; void main(){ float d = length(gl_PointCoord - .5); gl_FragColor = vec4(${FR ? 'mix(vec3(.72, .60, .42), vec3(.62, .48, .85), step(.5, fract(gl_FragCoord.x * .013)))' : 'mix(vec3(.8, .87, 1.), c, .35) * 1.05'}, a * smoothstep(.5, .12, d) * ${FR ? '.6' : '.85'}); }` }));
copos.frustumCulled = false; copos.renderOrder = 5; escena.add(copos);
// lluvia: rayitas que caen alrededor de la cámara
const NL = TACTIL ? 1500 : 3000, plu = new Float32Array(NL * 6), qlu = new Float32Array(NL * 2); for (let i = 0; i < NL; i++) { for (let k = 0; k < 3; k++) plu[i * 6 + k] = plu[i * 6 + 3 + k] = Math.random(); qlu[i * 2 + 1] = 1; }
const gotas = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(plu, 3)).setAttribute('q', new THREE.BufferAttribute(qlu, 1)), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: G.tiempo, n: G.lluvia, o: { value: new THREE.Vector3() }, mn: copos.material.uniforms.mn, c: { value: escena.fog.color } },
  vertexShader: `attribute float q; uniform float t, n, mn; uniform vec3 o; varying float a; void main(){ vec3 B = vec3(34., 22., 34.), w = vec3(.12, -1., .05); vec3 p = mod(position * B + w * t * (19. + 5. * fract(position.x * 91.)) - o, B) - B * .5 + o; float d = length(p - cameraPosition); p -= w * q * .75; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); a = step(position.z, n) * smoothstep(17., 8., d) * smoothstep(1. + mn, 2.2 + mn, d) * (1. - q * .8); }`,
  fragmentShader: 'uniform vec3 c; varying float a; void main(){ gl_FragColor = vec4(c * .6 + .3, a * .5); }' })); gotas.frustumCulled = false; gotas.renderOrder = 5; escena.add(gotas);
export const viento = new THREE.Vector3(1.2, 0, .5); 
export function nieva(dt, lejos = 0) { const u = copos.material.uniforms; u.mn.value = lejos; gotas.visible = G.lluvia.value > .01 && G.cueva.value < .5; gotas.material.uniforms.o.value.copy(camara.position); copos.visible = (FR ? G.polvo : G.nevada).value > .01 && G.cueva.value < .5; u.o.value.copy(camara.position); u.v.value.x += viento.x * dt; u.v.value.y -= ((FR ? .25 : 1.5) + viento.length() * .12) * dt; u.v.value.z += viento.z * dt; u.px.value = innerHeight / 700 * Math.min(devicePixelRatio, 2); }
