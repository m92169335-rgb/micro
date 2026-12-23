// Núcleo: motor, materiales, cielo, niebla y revelado final de la imagen.
import * as THREE from 'three';
import { GLTFLoader } from './lib/extras.js';
export { THREE };
export const $ = s => document.querySelector(s);
export const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
export const lerp = (a, b, t) => a + (b - a) * t;
export const suave = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const hacia = (a, b, k, dt) => b + (a - b) * Math.exp(-k * dt);
export const azar = (s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; })(12345);
export const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const TACTIL = matchMedia('(pointer:coarse)').matches || new URLSearchParams(location.search).has('tactil');
if (TACTIL) document.body.classList.add('tactil');

/** Qué país se carga: se guarda en el avance (y en el # del link, por si el navegador no deja guardar). */
const elige = () => { if (location.hash === '#francia') return true; if (location.hash === '#suiza') return false; try { return JSON.parse(localStorage.getItem('expreso1')).mundo === 'fr'; } catch { return false; } };
export const FR = elige(); document.body.classList.toggle('francia', FR);
export const MUNDO = FR ? { pais: 'Francia', ini: 'Valfroid', fin: 'Montlavande', viaje: 'segundo' } : { pais: 'Suiza', ini: 'Edelmatt', fin: 'Hohgrat', viaje: 'primer' };
export const via = await (await fetch(FR ? './via_fr.json' : './via.json')).json();
export const SOL = V3(...via.sun).normalize();
export const G = { hora: { value: 0 }, tiempo: { value: 0 }, cueva: { value: 0 }, nevada: { value: 0 }, lluvia: { value: 0 }, polvo: { value: 0 }, luz: { value: null }, colSol: { value: new THREE.Color() }, ojo: { value: V3() }, faro: { value: 0 }, faroP: { value: V3() }, faroD: { value: V3(1, 0, 0) } };
/** Luz del faro del tren, para meterla en cualquier material. */
export const FARO = `\nuniform float uFaro; uniform vec3 uFaroP, uFaroD;\n#define FARO(W, N) if (uFaro > 0.) { vec3 fl = uFaroP - (W); float fd = length(fl); fl /= fd; float fa = smoothstep(.80, .975, dot(-fl, uFaroD)) * smoothstep(420., 60., fd) * smoothstep(2., 22., fd) / (1. + fd * fd * .0011); reflectedLight.directDiffuse += diffuseColor.rgb * vec3(1., .87, .64) * fa * uFaro * (.22 + .78 * max(dot(N, fl), 0.)) * 1.9; }\n`; export const ponFaro = s => { s.uniforms.uFaro = G.faro; s.uniforms.uFaroP = G.faroP; s.uniforms.uFaroD = G.faroD; };

/* ---------- motor ---------- */
export const renderer = new THREE.WebGLRenderer({ canvas: $('#lienzo'), antialias: false, powerPreference: 'high-performance' });
renderer.toneMapping = THREE.NoToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.info.autoReset = false;
export const escena = new THREE.Scene();
export const camara = new THREE.PerspectiveCamera(55, 1, .08, 16000);
escena.fog = new THREE.FogExp2(0xffffff, .00012);

/* ---------- niebla con perspectiva aérea ---------- */
const glSol = `vec3(${SOL.x.toFixed(4)},${SOL.y.toFixed(4)},${SOL.z.toFixed(4)})`;
const C = THREE.ShaderChunk;
C.fog_pars_vertex = `#ifdef USE_FOG\nvarying float vFogDepth; varying vec3 vMira;\n#endif`;
C.fog_vertex = `#ifdef USE_FOG\nvFogDepth = -mvPosition.z; vMira = transpose(mat3(viewMatrix)) * mvPosition.xyz;\n#endif`;
C.fog_pars_fragment = `#ifdef USE_FOG\nuniform vec3 fogColor; varying float vFogDepth; varying vec3 vMira; uniform float fogDensity;\n#endif`;
C.fog_fragment = `#ifdef USE_FOG
{ float d = length(vMira); vec3 m = vMira / max(d, .001); float a = max(dot(m, ${glSol}), 0.);
  float f = 1. - exp(-d * fogDensity * mix(1., .55, smoothstep(0., .3, m.y)));
  vec3 fc = fogColor * (1. + vec3(.75, .45, .15) * pow(a, 8.) + vec3(.12, .06, 0.) * a);
  gl_FragColor.rgb = mix(gl_FragColor.rgb, fc, clamp(f, 0., 1.)); }
#endif`;
// Colores de vértice guardados como raíz cuadrada (más finos en lo oscuro).
C.color_vertex = C.color_vertex.replace('vColor *= color;', 'vColor *= vec4(color.rgb * color.rgb, color.a);').replace('vColor.rgb *= color;', 'vColor.rgb *= color * color;');
const LUCES = C.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight ); directLight.color *= solAqui;');
if (LUCES === C.lights_fragment_begin) console.error('no se pudo aplicar la sombra de las montañas');
const UV_LUZ = 'vec2(p.x / 4. + .5, p.z / 4. + .5) / vec2(2049., 1025.)';

/* ---------- materiales ---------- */
const tl = new THREE.TextureLoader();
const pend = [];
export function textura(n, srgb = true, rep = true) {
  let ok; pend.push(new Promise(r => ok = r));
  const t = tl.load(`./tex/${FR && ['luz', 'mascara'].includes(n) ? 'fr_' : ''}${n}.jpg`, ok, undefined, () => { console.error('falta textura ' + n); ok(); });
  if (srgb) t.colorSpace = THREE.SRGBColorSpace; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = TACTIL ? 4 : 8; return t;
}
export const texListas = () => Promise.all(pend);
export const mapaLuz = textura('luz', false, false); mapaLuz.flipY = false; G.luz.value = mapaLuz;
/** Sombra de montaña y oscuridad de túnel para cualquier material estándar. */
export function conSol(m, extra) {
  m.onBeforeCompile = s => {
    s.uniforms.tLuz = G.luz; s.uniforms.uCueva = G.cueva; s.uniforms.uTiempo = G.tiempo; s.uniforms.uOjo = G.ojo; ponFaro(s);
    s.vertexShader = 'uniform sampler2D tLuz; uniform float uCueva, uTiempo; uniform vec3 uOjo; varying float vSol; varying vec3 vMun;\n' + s.vertexShader.replace('#include <project_vertex>', `
      vec4 pw = vec4(transformed, 1.);
      #ifdef USE_INSTANCING
      pw = instanceMatrix * pw;
      #endif
      vec3 p = (modelMatrix * pw).xyz; vMun = p; vSol = textureLod(tLuz, ${UV_LUZ}, 0.).b * (1. - uCueva);
      #include <project_vertex>`);
    s.fragmentShader = 'uniform float uCueva, uTiempo; varying float vSol; varying vec3 vMun;\n' + FARO + s.fragmentShader.replace('#include <lights_fragment_begin>', 'float solAqui = vSol;\n' + LUCES)
      .replace('#include <aomap_fragment>', '#include <aomap_fragment>\nreflectedLight.indirectDiffuse *= 1. - uCueva * .9; reflectedLight.indirectSpecular *= 1. - uCueva * .8; reflectedLight.indirectDiffuse += diffuseColor.rgb * uCueva * vec3(.17, .11, .065); { vec3 nFa = inverseTransformDirection(normal, viewMatrix); FARO(vMun, nFa) }');
    extra?.(s);
  };
  m.customProgramCacheKey = () => 'sol' + (extra ? extra.toString().length + extra.toString().slice(0, 90) : ''); return m;
}
const TEX = { madera: [.55, .7], piedra: [.5, 1], teja: [.4, .8], nieve: [.35, .12], balasto: [.6, 1], roca: [.25, 1], corteza: [.8, .6], muro: [.36, .9], tejaF: [.42, .9] };
const PROP = {
  mate: { roughness: .72 }, laca: { roughness: .32, metalness: .05 }, metal: { roughness: .3, metalness: .85 }, madera: { roughness: .75 }, piedra: { roughness: .92 }, yeso: { roughness: .9 },
  teja: { roughness: .85 }, nieve: { roughness: .8 }, balasto: { roughness: .95 }, roca: { roughness: .95 }, tela: { roughness: .95 }, cuero: { roughness: .55 }, piel: { roughness: .6 }, pelo: { roughness: .85 },
  ojo: { roughness: .12 }, carbon: { roughness: .5 }, corteza: { roughness: .95 }, pino: { roughness: .9 }, agua: { roughness: .07 }, hielo: { roughness: .1, transparent: true, opacity: .75 }, muro: { roughness: .92 }, tejaF: { roughness: .85 }, hoja: { roughness: .85, side: THREE.DoubleSide }, planta: { roughness: .9, side: THREE.DoubleSide }, vidrioV: { roughness: .1, transparent: true, opacity: .45, side: THREE.DoubleSide },
};
const mats = {};
export function mat(n) {
  if (mats[n]) return mats[n];
  let m;
  if (n === 'vidrio') m = new THREE.MeshStandardMaterial({ color: 0x9fb8c4, roughness: .04, metalness: .1, transparent: true, opacity: .16, depthWrite: false, side: THREE.DoubleSide });
  else if (n === 'ventana') m = new THREE.MeshStandardMaterial({ color: 0x2b2018, roughness: .12, emissive: 0xffa644, emissiveIntensity: .7 });
  else if (n === 'foco') m = new THREE.MeshStandardMaterial({ color: 0xfff2d0, roughness: .3, emissive: 0xffd58a, emissiveIntensity: 2.2 });
  else if (n === 'fuego') m = new THREE.MeshStandardMaterial({ color: 0x220800, emissive: 0xff6a18, emissiveIntensity: 3 });
  else {
    m = new THREE.MeshStandardMaterial({ vertexColors: true, ...(PROP[n] || PROP.mate) });
    const t = TEX[n]; let ex;
    if (t) {
      const f = { corteza: 'madera', muro: 'fr_muro', tejaF: 'fr_teja' }[n] || n; m.map = textura(f); m.normalMap = textura(f + '_n', false); m.normalScale.set(t[1], t[1]);
      m.map.repeat.setScalar(t[0] / 1000); m.normalMap.repeat.setScalar(t[0] / 1000);
      ex = s => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb *= 2.75;'); };
    }
    // Las plantas reciben la luz como si fueran un tapete: así no parpadean.
    if (n === 'planta') ex = s => { s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nobjectNormal = normalize(vec3(objectNormal.x * .35, 1., objectNormal.z * .35));'); s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('normal *= faceDirection;', '').replaceAll('* faceDirection', '')); };
    if (n === 'agua') { m.vertexColors = false; m.color.set('#2c6a68'); ex = s => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_maps>', `{ vec2 q = vMun.xz; float t = uTiempo; vec2 g = vec2(sin(q.x * 1.7 + q.y * .6 + t * 1.6) + sin(q.x * 3.9 - q.y * 2.3 + t * 2.7) * .6 + sin(q.y * 7.1 + q.x * 5.3 - t * 3.9) * .4, sin(q.y * 1.9 - q.x * .8 + t * 1.3) + sin(q.y * 4.3 + q.x * 1.7 - t * 2.2) * .6); normal = normalize((viewMatrix * vec4(normalize(vec3(g.x, 0., g.y) * .045 * smoothstep(260., 30., length(vMun - cameraPosition)) + vec3(0., 1., 0.)), 0.)).xyz); }`); }; }
    if (n === 'nieve') ex = s => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb * 2.75, vColor.rgb, .92);'); };
    return mats[n] = conSol(m, ex);
  }
  return mats[n] = conSol(m);
}
/** Geometría hecha en JS: color hex y uv en metros → mismo formato que los modelos. */
export function pinta(g, hex, ao) {
  const c = new THREE.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3), p = g.attributes.position;
  for (let i = 0; i < n; i++) { const k = ao ? ao(p.getX(i), p.getY(i), p.getZ(i)) : 1; a[i * 3] = Math.sqrt(c.r * k); a[i * 3 + 1] = Math.sqrt(c.g * k); a[i * 3 + 2] = Math.sqrt(c.b * k); }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g;
}
export function uvCaja(g) {
  if (g.index) g = g.toNonIndexed(); if (!g.attributes.normal) g.computeVertexNormals();
  const p = g.attributes.position, n = g.attributes.normal, u = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const x = Math.abs(n.getX(i)), y = Math.abs(n.getY(i)), z = Math.abs(n.getZ(i)), P = [p.getX(i), p.getY(i), p.getZ(i)], [a, b] = y > x && y > z ? [0, 2] : x > z ? [2, 1] : [0, 1];
    u[i * 2] = P[a] * 1000; u[i * 2 + 1] = P[b] * 1000;
  }
  g.setAttribute('uv', new THREE.BufferAttribute(u, 2)); return g;
}
const gl = new GLTFLoader();
// En un link público los .glb no se sirven: ahí se usa la misma pieza guardada como texto (la hace herramientas/respaldo.py al publicar).
const respaldo = async n => { const s = atob(await (await fetch(`./modelos/${n}.json`)).json()), b = new Uint8Array(s.length); for (let i = 0; i < b.length; i++) b[i] = s.charCodeAt(i); return gl.parseAsync(b.buffer, ''); };
export async function modelo(n) {
  const q = await gl.loadAsync(`./modelos/${n}.glb`).catch(() => respaldo(n)), r = q.scene;
  r.traverse(o => { const a = q.parser.associations.get(o); o.name = a?.nodes !== undefined ? q.parser.json.nodes[a.nodes].name : ''; });
  r.traverse(o => { if (o.isMesh) { const k = o.material.name; o.material = mat(k); o.userData.laca = k === 'laca'; o.castShadow = !['vidrio', 'ventana', 'foco', 'hielo'].includes(k); o.receiveShadow = k !== 'vidrio'; if (k === 'vidrio') o.renderOrder = 3; } });
  return r;
}

/* ---------- sol y cielo ---------- */
export const sol = new THREE.DirectionalLight(0xffffff, 3); sol.castShadow = true; escena.add(sol, sol.target);
sol.shadow.bias = -.0004; sol.shadow.normalBias = .05;
const PAL = FR ? [ // amanecer, día, atardecer
  { sol: [1, .80, .58], I: 4.8, cenit: [.15, .29, .56], hor: [.80, .73, .76], amb: .6, neb: .00013 },
  { sol: [1, .92, .78], I: 5.3, cenit: [.10, .27, .62], hor: [.62, .76, .90], amb: .64, neb: .00008 },
  { sol: [1, .53, .27], I: 4.1, cenit: [.13, .17, .44], hor: [.96, .56, .44], amb: .55, neb: .00012 }] : [ // mañana, mediodía dorado, atardecer
  { sol: [1, .86, .66], I: 5.2, cenit: [.13, .27, .54], hor: [.62, .74, .88], amb: .62, neb: .00011 },
  { sol: [1, .88, .70], I: 5.2, cenit: [.12, .26, .56], hor: [.64, .75, .88], amb: .62, neb: .00010 },
  { sol: [1, .54, .27], I: 4.3, cenit: [.11, .16, .42], hor: [.92, .55, .42], amb: .5, neb: .00013 }];
const uC = { cen: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sun: G.colSol, t: G.tiempo, luna: { value: 1 }, nub: { value: .5 } };
const domo = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), new THREE.ShaderMaterial({
  uniforms: uC, side: THREE.BackSide, depthWrite: false, fog: false,
  vertexShader: 'varying vec3 d; void main(){ d = position; vec4 p = projectionMatrix * vec4(mat3(modelViewMatrix) * position, 1.); gl_Position = p.xyww; }',
  fragmentShader: `varying vec3 d; uniform vec3 cen, hor, sun; uniform float t, nub, luna;
  float h(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float n(vec2 p){ vec2 i = floor(p), f = fract(p); f *= f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.), f.x), f.y); }
  float fb(vec2 p){ float s = 0., a = .5; for (int i = 0; i < 5; i++) { s += a * n(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 3.1; a *= .5; } return s; }
  void main(){ vec3 v = normalize(d); float y = max(v.y, 0.), a = max(dot(v, ${glSol}), 0.);
    vec3 c = mix(hor, cen, 1. - exp(-y * 3.6)); c += sun * luna * (.55 * pow(a, 9.) * (1. - y * .5) + 1.4 * pow(a, 260.)); c += sun * 26. * luna * smoothstep(.99962, .99982, a);
    vec2 q = v.xz / (v.y + .22) * 1.35 + vec2(t * .0035, 0.); float w = fb(q + fb(q * 1.7) * .8), m = smoothstep(.62 - nub * .28, .95 - nub * .12, w) * smoothstep(.015, .2, v.y);
    float lu = smoothstep(.75, .4, fb(q + ${glSol}.xz * .14)); vec3 cn = mix(cen * .55 + hor * .55, sun * 1.25 + hor * .25, .25 + .75 * lu); cn += sun * luna * pow(a, 14.) * 1.2; cn *= .25 + .75 * luna;
    c = mix(c, cn, m * .82); gl_FragColor = vec4(c, 1.); }` }));
domo.frustumCulled = false; domo.renderOrder = 3; /* al final: solo se calcula el cielo que de verdad se ve */ escena.add(domo);
export const clima = { nub: .45, niebla: 0, bruma: 0, noche: 0, rayo: 0 };
const pm = new THREE.PMREMGenerator(renderer), escEnv = new THREE.Scene(); let envHora = -9, envRT;
const cN = new THREE.Color(); const mix3 = (k, h) => { const i = h < 1 ? 0 : 1, f = h - i; const a = PAL[i][k], b = PAL[i + 1][k]; return Array.isArray(a) ? a.map((v, j) => lerp(v, b[j], f)) : lerp(a, b, f); };
export function cielo() {
  const h = G.hora.value, n = clima.niebla; G.colSol.value.setRGB(...mix3('sol', h)); uC.cen.value.setRGB(...mix3('cenit', h)); uC.hor.value.setRGB(...mix3('hor', h)); uC.nub.value = clima.nub + n * .8; uC.luna.value = 1 - clima.noche;
  const N = clima.noche, Ry = clima.rayo; if (N > 0) { const o = (c, r, g, b) => c.lerp(cN.setRGB(r, g, b), N); o(uC.cen.value, .010 + Ry * .16, .014 + Ry * .19, .030 + Ry * .3); o(uC.hor.value, .150 + Ry * .25, .070 + Ry * .3, .062 + Ry * .46); o(G.colSol.value, .30, .40, .72); }
  uC.cen.value.lerp(uC.hor.value.clone().multiplyScalar(.75), n * .8); sol.color.copy(G.colSol.value); sol.intensity = mix3('I', h) * (1 - n * .75) * lerp(1, .2 + Ry * 2.2, N);
  escena.fog.color.copy(uC.hor.value).lerp(uC.cen.value, .3 * (1 - n)).multiplyScalar(.92); escena.fog.density = mix3('neb', h) + n * .0036 + clima.bruma * .009 * (1 - G.cueva.value) + N * .00055;
  escena.environmentIntensity = mix3('amb', h) * 1.35 * lerp(1, .85 + Ry * 1.5, N); mat('ventana').emissiveIntensity = lerp(.05, 2.3, Math.max(suave(.9, 2, h), N)); mat('foco').emissiveIntensity = lerp(1.2, 4, Math.max(suave(.9, 2, h), N * 1.4)); { const q = mat('vidrio'); q.emissive.setRGB(1, .56, .2); q.emissiveIntensity = N * 1.5; q.opacity = lerp(.16, .62, N); }
  if (Math.abs(h - envHora) + Math.abs(n - (cielo.n ?? 0)) + Math.abs(N - (cielo.N ?? 0)) > .12) {
    envHora = h; cielo.n = n; cielo.N = N; escEnv.add(domo); const suelo = cielo.s ??= new THREE.Mesh(new THREE.CircleGeometry(5, 24).rotateX(-Math.PI / 2).translate(0, -.35, 0), new THREE.MeshBasicMaterial());
    suelo.material.color.copy(uC.hor.value).multiplyScalar(.75).add(sol.color.clone().multiplyScalar(.22 * (1 - n))); escEnv.add(suelo); const r = pm.fromScene(escEnv, .02, .1, 20); escena.environment = r.texture; envRT?.dispose(); envRT = r; escena.add(domo);
  }
}
export function sombra(foco, radio) {
  const c = sol.shadow.camera; if (c.right !== radio) { c.left = c.bottom = -radio; c.right = c.top = radio; c.near = 1; c.far = 420; c.updateProjectionMatrix(); }
  const paso = radio * 2 / sol.shadow.mapSize.x * 4; sol.target.position.set(Math.round(foco.x / paso) * paso, Math.round(foco.y / paso) * paso, Math.round(foco.z / paso) * paso); sol.position.copy(sol.target.position).addScaledVector(SOL, 200);
}

/* ---------- revelado: brillo, tono y viñeta ---------- */
const tri = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
const cam2 = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), malla2 = new THREE.Mesh(tri); malla2.frustumCulled = false; const esc2 = new THREE.Scene(); esc2.add(malla2);
const pase = (u, f) => new THREE.ShaderMaterial({ uniforms: u, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 u; void main(){ u = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: 'varying vec2 u; ' + f });
const uB = { t: { value: null }, d: { value: new THREE.Vector2() }, k: { value: 0 } };
const mBaja = pase(uB, `uniform sampler2D t; uniform vec2 d; uniform float k; void main(){ vec3 c = vec3(0.); for (int i = -1; i < 2; i += 2) for (int j = -1; j < 2; j += 2) c += min(texture2D(t, u + d * vec2(i, j)).rgb, vec3(24.)); c *= .25; if (k > 0.) { float l = max(c.r, max(c.g, c.b)); c *= smoothstep(k, k * 2.2, l); } gl_FragColor = vec4(c, 1.); }`);
// Sombra de contacto: oscurece rincones, bajo aleros, ruedas y pies. Se calcula a media resolución desde la profundidad.
const uO = { z: { value: null }, pi: { value: new THREE.Matrix4() }, py: { value: new THREE.Matrix4() }, px: { value: new THREE.Vector2() } };
const mOcl = pase(uO, `uniform sampler2D z; uniform mat4 pi, py; uniform vec2 px;
  vec3 P(vec2 c){ c = (floor(c / px + .01) + .5) * px; vec4 q = pi * vec4(vec3(c, texture2D(z, c).r) * 2. - 1., 1.); return q.xyz / q.w; }
  void main(){ vec3 p = P(u); float D = -p.z; if (D > 150.) { gl_FragColor = vec4(1.); return; }
    vec3 a = P(u + vec2(px.x, 0.)) - p, b = p - P(u - vec2(px.x, 0.)), c = P(u + vec2(0., px.y)) - p, d = p - P(u - vec2(0., px.y));
    vec3 n = normalize(cross(abs(a.z) < abs(b.z) ? a : b, abs(c.z) < abs(d.z) ? c : d)); float w = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) * 6.283, s = 0.;
    float R = clamp(D * .06, .45, 2.4), k = R * py[1][1] * .5 / D; vec2 as = vec2(px.x / px.y, 1.);
    for (int i = 0; i < 12; i++) { float r = (float(i) + .5) / 12., t = w + float(i) * 2.39996; vec3 v = P(u + vec2(cos(t), sin(t)) * as * min(k, .22) * r) - p; float l = dot(v, v); s += max(0., dot(v, n) - .02 * D * .1) / (l + .02 * R) * smoothstep(R * R * 1.6, 0., l) * R; }
    gl_FragColor = vec4(vec3(mix(clamp(1. - s * .17), 1., smoothstep(60., 150., D))), 1.); }`.replace('clamp(1. - s * .17)', 'clamp(1. - s * .17, 0., 1.)'));
const uS = { t: { value: null }, z: { value: null }, px: { value: new THREE.Vector2() } };
const mSuav = pase(uS, `uniform sampler2D t, z; uniform vec2 px; float L(vec2 c){ return .16 / max(1.00001 - texture2D(z, c).r, 1e-6); } void main(){ float s = 0., w = 0., d = L(u); for (int i = -1; i < 3; i++) for (int j = -1; j < 3; j++) { vec2 c = u + px * (vec2(i, j) - .5); float k = 1. / (.04 + abs(L(c) - d) / d); s += texture2D(t, c).r * k; w += k; } gl_FragColor = vec4(vec3(s / w), 1.); }`);
// Rayos de sol: luz del cielo que se derrama desde el sol cuando está a la vista.
const uR = { t: { value: null }, z: { value: null }, s: { value: new THREE.Vector3() } };
const mRayo = pase(uR, `uniform sampler2D t, z; uniform vec3 s; void main(){ vec2 d = (s.xy - u) / 22. * .9, c = u + d * fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(.0671, .00584)))); vec3 l = vec3(0.); float w = 1.; for (int i = 0; i < 22; i++) { if (c.x > 0. && c.x < 1. && c.y > 0. && c.y < 1. && texture2D(z, c).r > .99999) l += min(texture2D(t, c).rgb, vec3(5.)) * w; w *= .94; c += d; } gl_FragColor = vec4(l / 22. * s.z, 1.); }`);
const uF = { o: { value: null }, ra: { value: null }, uSp: { value: 0 }, uO: { value: 0 }, uR: { value: 0 }, sd: { value: new THREE.Vector2() }, a: { value: null }, b1: { value: null }, b2: { value: null }, b3: { value: null }, uExp: { value: 1 }, uNegro: { value: 0 }, uBlanco: { value: 0 }, uT: G.tiempo, uAsp: { value: 1 }, uBarra: { value: 0 } };
export const foto = uF;
const mFin = pase(uF, `uniform sampler2D a, b1, b2, b3, o, ra; uniform vec2 sd; uniform float uSp, uO, uR, uExp, uNegro, uBlanco, uT, uAsp, uBarra;
  vec3 aces(vec3 x){ const mat3 A = mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777), B = mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602); x = A * x; x = (x * (x + .0245786) - .000090537) / (x * (.983729 * x + .432951) + .238081); return clamp(B * x, 0., 1.); }
  void main(){ vec3 c = texture2D(a, u).rgb; { vec3 e = texture2D(a, u + sd * vec2(1., 0.)).rgb + texture2D(a, u - sd * vec2(1., 0.)).rgb + texture2D(a, u + sd * vec2(0., 1.)).rgb + texture2D(a, u - sd * vec2(0., 1.)).rgb; vec3 m = c - e * .25; c += clamp(m * .35, -c * .25, c * .25); }
    if (uO > 0.) { float w = texture2D(o, u).r; c *= mix(vec3(1.), mix(vec3(.14, .17, .26), vec3(1.), w), uO); }
    c += texture2D(b1, u).rgb * .09 + texture2D(b2, u).rgb * .09 + texture2D(b3, u).rgb * .10; if (uSp > 0.) { c += (texture2D(b1, u).rgb * .25 + texture2D(b2, u).rgb * .3 + texture2D(b3, u).rgb * .5) * uSp; vec3 az = vec3(0.); for (int i = -4; i < 5; i++) if (i != 0) az += texture2D(b2, u + vec2(float(i) * .035, 0.)).rgb / (1. + abs(float(i))); c += az * vec3(.35, .55, 1.) * .12 * uSp; } if (uR > 0.) c += texture2D(ra, u).rgb * uR;
    vec2 q = u - .5; c *= uExp * (1. - .26 * dot(q, q)); c = aces(c * 1.62); c = mix(c, c * c * (3. - 2. * c), .28); c = mix(vec3(dot(c, vec3(.2126, .7152, .0722))), c, 1.06); c = mix(c, c * vec3(1.01, 1., .985), smoothstep(.4, 1., c.g)); c = pow(c, vec3(1. / 2.2));
    c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 255.; c = mix(c, vec3(.96, .98, 1.), uBlanco); c *= 1. - uNegro; c *= step(uBarra, u.y) * step(u.y, 1. - uBarra); gl_FragColor = vec4(c, 1.); }`);
// Desenfoque de movimiento: el paisaje se barre con la velocidad de la cámara y el tren (que va con ella) queda nítido.
const uM = { t: { value: null }, z: { value: null }, pi: { value: new THREE.Matrix4() }, pv: { value: new THREE.Matrix4() }, tr: { value: [0, 1, 2, 3, 4, 5].map(() => new THREE.Matrix4()) }, ta: { value: [0, 1, 2, 3, 4, 5].map(() => V3(1, 1, 1)) }, k: { value: 0 } };
const mMov = pase(uM, `uniform sampler2D t, z; uniform mat4 pi, pv, tr[6]; uniform vec3 ta[6]; uniform float k; void main(){ float d = texture2D(z, u).r; vec4 w = pi * vec4(vec3(u, d) * 2. - 1., 1.); w /= w.w; bool en = false; for (int i = 0; i < 6; i++) { vec3 q = abs((tr[i] * w).xyz - vec3(0., 2.1, 0.)); if (all(lessThan(q, ta[i]))) en = true; }
  vec4 b = texture2D(t, u); if (en) { gl_FragColor = b; return; } vec4 p = pv * w; vec2 m = (u - (p.xy / p.w * .5 + .5)) * k; float l = length(m); if (p.w < 0. || l < .0006) { gl_FragColor = b; return; } m *= min(1., .085 / l); float o = fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(.0671, .00584)))) - .5; vec3 c = vec3(0.); for (int i = 0; i < 9; i++) c += min(texture2D(t, u + m * ((float(i) + o) / 8. - .5)).rgb, vec3(30.)); gl_FragColor = vec4(c / 9., 1.); }`);
export const mov = { k: 0, tren: null, corte: false }; let rtM; const PVa = new THREE.Matrix4(); let hayPV = false;
let rtA, rtB = [], rtO, rtO2, rtR; const vS = V3();
export const calidad = { n: 1, px: 1, eco: 0 };
let mini = 0, enEscena = false;
// Lo que en pantalla mediría menos de unos 3 puntos no se dibuja: no se nota y libera al teléfono.
{ const F = THREE.Frustum.prototype, dentro = F.intersectsSphere; F.intersectsSphere = function (e) { return dentro.call(this, e) && (!enEscena || e.radius > e.center.distanceTo(camara.position) * mini); }; }
// En computadora la imagen intermedia ocupa la mitad de memoria; en teléfonos se queda el formato que todos aceptan.
const LIGERO = !TACTIL && !!renderer.getContext().getExtension('EXT_color_buffer_float');
export function medidas() {
  const w = innerWidth, h = innerHeight, q = calidad.n; renderer.setPixelRatio(Math.max(Math.min(devicePixelRatio, .7), Math.min(devicePixelRatio, [1.7, 1.7, 2.2][q]) * calidad.px)); renderer.setSize(w, h, false);
  const W = Math.max(2, renderer.domElement.width), H = Math.max(2, renderer.domElement.height), op = LIGERO ? { type: THREE.UnsignedInt101111Type, format: THREE.RGBFormat } : { type: THREE.HalfFloatType };
  rtA?.dispose(); rtB.forEach(r => r.dispose()); rtA = new THREE.WebGLRenderTarget(W, H, { ...op, samples: calidad.eco || LIGERO && !q ? 2 : 4 }); rtO?.dispose(); rtO2?.dispose(); rtR?.dispose(); rtA.depthTexture?.dispose(); rtO = rtO2 = rtR = null; rtM?.dispose(); rtM = null; if (q || mov.k) { rtA.depthTexture = new THREE.DepthTexture(W, H, THREE.UnsignedIntType); const w2 = W >> 1, h2 = H >> 1, o2 = { depthBuffer: false }; rtO = new THREE.WebGLRenderTarget(w2, h2, o2); rtO2 = new THREE.WebGLRenderTarget(w2, h2, o2); rtR = new THREE.WebGLRenderTarget(W >> 2, H >> 2, { ...op, depthBuffer: false }); } rtB = [4, 8, 16, 32].map(k => new THREE.WebGLRenderTarget(Math.max(1, W / k | 0), Math.max(1, H / k | 0), { ...op, depthBuffer: false }));
  camara.aspect = w / h; camara.updateProjectionMatrix(); uF.uAsp.value = w / h; mini = Math.tan(camara.fov * Math.PI / 360) * 3 / Math.max(360, h); const s = calidad.eco ? 1024 : [1536, 2048, 3072][q]; if (sol.shadow.mapSize.x !== s) { sol.shadow.mapSize.set(s, s); sol.shadow.map?.dispose(); sol.shadow.map = null; }
}
/** Prepara de una vez todos los materiales, para que nada se trabe la primera vez que aparece. */
export async function calienta() { renderer.setRenderTarget(rtA); const p = renderer.compileAsync(escena, camara); renderer.setRenderTarget(null); await Promise.race([p, new Promise(r => setTimeout(r, 6000))]); }
const corre = (m, rt) => { malla2.material = m; renderer.setRenderTarget(rt); renderer.render(esc2, cam2); };
export function dibuja() {
  renderer.info.reset(); G.ojo.value.copy(camara.position); renderer.setRenderTarget(rtA); enEscena = true; renderer.render(escena, camara); enEscena = false; renderer.shadowMap.needsUpdate = false;
  let im = rtA; if (mov.k && rtA.depthTexture) { rtM ??= new THREE.WebGLRenderTarget(rtA.width, rtA.height, { type: THREE.HalfFloatType, depthBuffer: false }); uM.pv.value.copy(PVa); PVa.multiplyMatrices(camara.projectionMatrix, camara.matrixWorldInverse); if (hayPV && !mov.corte) { uM.t.value = rtA.texture; uM.z.value = rtA.depthTexture; uM.pi.value.copy(PVa).invert(); uM.k.value = mov.k; mov.tren?.(uM.tr.value, uM.ta.value); corre(mMov, rtM); im = rtM; } hayPV = true; mov.corte = false; } else hayPV = false;
  let src = im; rtB.forEach((r, i) => { uB.t.value = src.texture; uB.d.value.set(1 / src.width, 1 / src.height); uB.k.value = i ? 0 : .95; corre(mBaja, r); src = r; });
  uF.uO.value = uF.uR.value = 0; uF.sd.value.set(1 / rtA.width, 1 / rtA.height);
  if (rtO && calidad.n) {
    const z = rtA.depthTexture; uO.z.value = z; uO.pi.value.copy(camara.projectionMatrixInverse); uO.py.value.copy(camara.projectionMatrix); uO.px.value.set(1 / rtA.width, 1 / rtA.height); corre(mOcl, rtO);
    uS.t.value = rtO.texture; uS.z.value = z; uS.px.value.set(1 / rtO.width, 1 / rtO.height); corre(mSuav, rtO2); uF.o.value = rtO2.texture; uF.uO.value = 1 - clima.niebla * .5;
    vS.copy(SOL).multiplyScalar(5000).add(camara.position).project(camara); const f = vS.z < 1 ? clamp(1.7 - Math.max(Math.abs(vS.x), Math.abs(vS.y))) * (1 - G.cueva.value) * (1 - clima.niebla) : 0;
    if (f > .01) { uR.t.value = rtA.texture; uR.z.value = z; uR.s.value.set(vS.x * .5 + .5, vS.y * .5 + .5, f); corre(mRayo, rtR); uF.ra.value = rtR.texture; uF.uR.value = .5; }
  }
  uF.a.value = im.texture; uF.b1.value = rtB[1].texture; uF.b2.value = rtB[2].texture; uF.b3.value = rtB[3].texture; corre(mFin, null);
}
