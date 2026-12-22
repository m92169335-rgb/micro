// El tren: física sencilla, ruedas y bielas que giran, vapor.
import { THREE, escena, modelo, mat, clamp, lerp, V3, G, SOL, camara, hacia, azar } from './nucleo.js';
import { mergeGeometries } from './lib/extras.js';
import { punto, rumbo, pend, K, uTren } from './via.js';
const [loco, tender, c1, c2] = await Promise.all(['loco', 'tender', 'coche1', 'coche2'].map(n => modelo(n)));
// lista: [objeto, desfase al centro, media distancia entre ejes, radio de rueda]
const CARROS = [[loco, 0, 1.45, .66], [tender, -6.55, 1.55, .46], [c1, -15.6, 4.3, .44], [c2, -28.9, 4.3, .44]];
for (const [o] of CARROS) { o.rotation.order = 'YZX'; escena.add(o); }
export { loco, tender, c1, c2 };
/** Vagones extra que se compran en el taller: se enganchan al final. */
export const extras = {}; const PASO = 13.3, enganchados = [];
/** Metros del centro de la locomotora al final del último vagón. */
export const cola = () => 36 + enganchados.length * PASO;
export async function engancha(lista) {
  await Promise.all(lista.map(async n => { if (extras[n]) return; const o = await modelo(n); if (extras[n]) return; o.rotation.order = 'YZX'; o.ejes = Array.from({ length: 4 }, (_, i) => o.getObjectByName('eje' + i)); extras[n] = o; }));
  for (const n of enganchados) escena.remove(extras[n]); enganchados.length = 0; CARROS.length = 4; ejes.length = 3; lista.forEach((n, i) => { const o = extras[n]; escena.add(o); enganchados.push(n); CARROS.push([o, -42.2 - i * PASO, 4.3, .44]); ejes.push([o.ejes, .44]); });
}
export const lleva = n => enganchados.includes(n), carros = () => CARROS;
/** Pinta la laca del tren. Conserva la sombra que ya trae cada punto y sólo cambia el color de fondo. */
const LACA = [[loco, '#1f4a38'], [tender, '#1f4a38'], [c1, '#a3231d'], [c2, '#1f3a5a']], orig = new Map(), col = new THREE.Color();
export function pinta(hex, mas = []) {
  for (const [o, de] of [...LACA, ...mas]) {
    const b = new THREE.Color(de), M = [b.r, b.g, b.b], mx = M.indexOf(Math.max(...M)), otro = (M[0] + M[1] + M[2] - M[mx]) / 2 / M[mx]; col.set(hex || de);
    const pasa = k => { if (k.userData.fijo) return; k.children.forEach(pasa); if (!k.userData.laca) return; const at = k.geometry.attributes.color; if (!orig.has(at)) orig.set(at, at.clone()); const q = orig.get(at); for (let i = 0; i < at.count; i++) { const c = [q.getX(i) ** 2, q.getY(i) ** 2, q.getZ(i) ** 2], m = c[mx], r = (c[0] + c[1] + c[2] - m) / 2 / (m || 1); if (!hex || m < Math.max(...c) - 1e-6 || Math.abs(r - otro) > .16) { at.setXYZ(i, q.getX(i), q.getY(i), q.getZ(i)); continue; } const s = m / M[mx]; at.setXYZ(i, Math.sqrt(Math.min(1, col.r * s)), Math.sqrt(Math.min(1, col.g * s)), Math.sqrt(Math.min(1, col.b * s))); } at.needsUpdate = true; }; pasa(o);
  }
}
export const tren = { s: 330, v: 0, acel: 0, freno: 0, freF: 0, a: 0, girado: 0, silbando: 0, mece: 0, tiembla: 0, marcha: 1, fuerza: 1, patina: 0, arena: 0, resbala: 0, emerg: 0, hielo: 0, frenos: 1, motor: 1, ahorro: 1 };
const N = (o, n) => o.getObjectByName(n), motr = [0, 1, 2].map(i => N(loco, 'motriz' + i)), men = [0, 1].map(i => N(loco, 'menor' + i)), bie = ['I', 'D'].map((l, i) => ({ ac: N(loco, 'acople' + l), mo: N(loco, 'motriz' + l), cr: N(loco, 'cruceta' + l), f: i ? -Math.PI / 2 : 0 }));
const ejes = [[tender, 3, .46], [c1, 4, .44], [c2, 4, .44]].map(([o, n, r]) => [Array.from({ length: n }, (_, i) => N(o, 'eje' + i)), r]);
const a = V3(), b = V3();
export function coloca(t) {
  CARROS.forEach(([o, d, h], i) => {
    const s = tren.s + d; punto(s + h, a); punto(s - h, b); o.position.addVectors(a, b).multiplyScalar(.5); const dx = a.x - b.x, dz = a.z - b.z, m = clamp(Math.abs(tren.v) / 22);
    o.rotation.y = Math.atan2(-dz, dx); o.rotation.z = Math.atan2(a.y - b.y, Math.hypot(dx, dz)) + Math.sin(t * 7.3 + i) * .0006 * m; o.rotation.x = (Math.sin(t * 2.1 + i * 1.3) * .006 * m + Math.sin(t * 5.7 + i * 2) * .0025 * m) * (1 + tren.mece * 5); o.position.y += Math.abs(Math.sin(t * 9.1 + i * 1.7)) * .008 * m;
  });
  const w = tren.girado; motr.forEach(o => o.rotation.z = -w / .66); men.forEach(o => o.rotation.z = -w / .42); ejes.forEach(([l, r]) => l.forEach(o => o.rotation.z = -w / r));
  for (const B of bie) { const an = B.f - w / .66, x = Math.cos(an) * .27, y = Math.sin(an) * .27, L = 1.95; B.ac.position.set(x, .66 + y, 0); B.mo.position.set(x, .66 + y, 0); const cx = x + Math.sqrt(L * L - (y - .08) ** 2); B.mo.rotation.z = Math.atan2(.08 - y, cx - x); B.cr.position.x = cx; }
  uTren.value = tren.s; for (const [o] of CARROS) o.updateMatrixWorld();
}
/** Avanza la física. La marcha dice hacia dónde empuja el vapor; el freno siempre va en contra de la rueda. */
export function fisica(dt) {
  tren.freF = hacia(tren.freF, Math.max(tren.freno, tren.emerg), 5, dt); const v = tren.v, m = tren.marcha, tope = m < 0 ? 9 : 26, pide = tren.acel * tren.fuerza * (m ? 1 : 0), agarre = tren.arena ? 1.4 : .84 - tren.hielo * .2;
  const pat = tren.resbala && pide > agarre && Math.abs(v) < 6 && tren.freF < .3; tren.patina = hacia(tren.patina, pat ? 1 : 0, pat ? 5 : 3, dt);
  let F = pide * .78 * tren.motor * m * (1 - .45 * tren.patina); if (v * m > 0) F *= Math.max(0, 1 - (v / tope) ** 2); const g = pend(tren.s) * 3.2, fr = tren.freF * 1.35 * tren.frenos + tren.emerg * 1.1;
  if (Math.abs(v) < .05 && (tren.freF > .1 || Math.abs(F - g) < .02 || !m || (F - g) * m <= 0)) { tren.v = 0; tren.a = 0; if (tren.patina > .1) tren.girado += 5 * tren.patina * dt * (m || 1); return; }
  const roza = .012 + v * v * .00035 + fr, sg = Math.abs(v) > .02 ? Math.sign(v) : Math.sign(F - g); let n = v + (F - g - sg * roza) * dt; if (v * n < 0) n = 0; if (Math.sign(n) !== m && Math.abs(v) < .05) n = 0;
  if (tren.s < 215 && n < 0) n = 0; tren.a = (n - v) / dt * (sg || 1); tren.v = n; const d = n * dt; tren.s += d; tren.girado += d + 7 * tren.patina * dt * (m || 1);
}
/* ---------- humo ---------- */
const lz = document.createElement('canvas'); lz.width = lz.height = 128; { const c = lz.getContext('2d'); for (let i = 0; i < 46; i++) { const w = azar() * 6.28, r = Math.sqrt(azar()) * 34, x = 64 + Math.cos(w) * r, y = 64 + Math.sin(w) * r, q = 10 + azar() * 18, g = c.createRadialGradient(x, y, 0, x, y, q); g.addColorStop(0, 'rgba(255,255,255,.3)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); } }
const NH = 620, hu = [], bp = new THREE.InstancedBufferAttribute(new Float32Array(NH * 4), 4), bq = new THREE.InstancedBufferAttribute(new Float32Array(NH * 4), 4), gh = new THREE.InstancedBufferGeometry(); gh.index = new THREE.PlaneGeometry(2, 2).index; gh.setAttribute('position', new THREE.PlaneGeometry(2, 2).attributes.position); gh.setAttribute('p', bp); gh.setAttribute('q', bq); gh.instanceCount = 0;
const mh = new THREE.Mesh(gh, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { m: { value: new THREE.CanvasTexture(lz) }, sun: G.colSol, cu: G.cueva, am: { value: new THREE.Color() } },
  vertexShader: `attribute vec4 p, q; varying vec2 u; varying vec4 k; varying vec3 S; varying float ro, z; void main(){ u = position.xy; ro = q.y; k = q; vec4 c = viewMatrix * vec4(p.xyz, 1.); z = -c.z; float a = cos(q.y), b = sin(q.y); c.xy += mat2(a, b, -b, a) * position.xy * p.w; S = (viewMatrix * vec4(${SOL.toArray().map(v => v.toFixed(4)).join(',')}, 0.)).xyz; gl_Position = projectionMatrix * c; }`,
  fragmentShader: `uniform sampler2D m; uniform vec3 sun, am; uniform float cu; varying vec2 u; varying vec4 k; varying vec3 S; varying float ro, z; void main(){ float a = texture2D(m, u * .5 + .5).a; float r = dot(u, u); a *= smoothstep(1., .5, r) * k.x * smoothstep(1.2, 5., z); if (a < .004) discard; float c = cos(ro), s = sin(ro); vec3 n = normalize(vec3(mat2(c, s, -s, c) * u, sqrt(max(.05, 1. - r)))); float l = .5 + .5 * dot(n, S), tr = pow(max(0., -S.z), 3.) * .8; vec3 col = mix(am, sun * 1.5 + am * .35, l * l) + sun * tr * (1. - a); col = mix(col, dot(col, vec3(.33)) * vec3(.95, 1., 1.08), smoothstep(1.08, 1.18, k.z)); col *= k.z; col = mix(col, vec3(.25, .16, .09), cu); gl_FragColor = vec4(col, a); }` }));
mh.frustumCulled = false; mh.renderOrder = 4; escena.add(mh);
export function humo(p, v, tam, crece, vida, alfa, tono = 1, flota = .4) { if (hu.length >= NH) hu.shift(); hu.push({ x: p.x, y: p.y, z: p.z, vx: v.x, vy: v.y, vz: v.z, r: tam, c: crece, t: 0, d: vida, a: alfa, g: Math.random() * 6.28, w: (Math.random() - .5) * .5, k: tono, f: flota }); }
export function mueveHumo(dt, viento) {
  mh.material.uniforms.am.value.copy(escena.fog.color).multiplyScalar(.95); let n = 0; for (const h of hu) { h.t += dt; if (h.t >= h.d) continue; const q = Math.exp(-dt * 1.1); h.vx = viento.x + (h.vx - viento.x) * q; h.vz = viento.z + (h.vz - viento.z) * q; h.vy = h.f + (h.vy - h.f) * q; h.x += h.vx * dt; h.y += h.vy * dt; h.z += h.vz * dt; h.r += h.c * dt; h.c *= Math.exp(-dt * .35); h.g += h.w * dt; hu[n++] = h; } hu.length = n;
  const c = camara.position; for (const h of hu) h.o = (h.x - c.x) ** 2 + (h.y - c.y) ** 2 + (h.z - c.z) ** 2; hu.sort((a, b) => b.o - a.o);
  hu.forEach((h, i) => { const t = h.t / h.d; bp.setXYZW(i, h.x, h.y, h.z, h.r); bq.setXYZW(i, h.a * Math.min(1, t * 12) * (1 - t) ** 1.3, h.g, h.k, 0); }); gh.instanceCount = n; bp.needsUpdate = bq.needsUpdate = true;
}
const bocaH = V3(), vh = V3(); let gol = 0, oc = 0; export const golpe = { n: 0 };
export function vapor(dt, denso = 1) {
  bocaH.set(3.1, 3.95, 0).applyMatrix4(loco.matrixWorld); const d = Math.cos(rumbo(tren.s)), e = Math.sin(rumbo(tren.s)); let v = tren.v;
  v = Math.abs(v); const f = Math.floor(tren.girado / (.66 * Math.PI / 2)); if (f !== gol) { gol = f; golpe.n++; const k = tren.acel * .85 + .15, m = v > 9 ? (golpe.n % 2 ? 0 : 1) : 1; if (m) for (let i = 0; i < (v < 4 ? 3 : 2); i++) humo(bocaH, vh.set(d * v * .55 + (Math.random() - .5), 5.5 + 4 * k + Math.random() * 2, e * v * .55 + (Math.random() - .5)), .34, 1.5 + k * 1.1, 2.6 + k * 2.4, (.35 + .5 * k) * denso, .95 - tren.acel * .25 * Math.random(), 1); }
  oc += dt; if (oc > .16 && v < 1) { oc = 0; humo(bocaH, vh.set((Math.random() - .5) * .4, 1.8, (Math.random() - .5) * .4), .25, .7, 3.2, .3 * denso, 1, 1); if (Math.random() < .5) humo(a.set(2.6, .35, Math.random() < .5 ? 1.3 : -1.3).applyMatrix4(loco.matrixWorld), vh.set((Math.random() - .5) * 2, .3, (Math.random() - .5) * 2), .25, .9, 2, .32, 1, .3); }
  if (v > .1 && v < 5 && tren.acel > .1 && Math.random() < dt * 22) { const l = Math.random() < .5 ? 1 : -1; b.set(-Math.sin(rumbo(tren.s)) * l * 3.4, .5, Math.cos(rumbo(tren.s)) * l * 3.4); humo(a.set(3.2, .5, l * 1.35).applyMatrix4(loco.matrixWorld), b, .22, 1.5, 1.7, .42, 1, .3); }
  if (tren.silbando > 0) for (let i = 0; i < 2; i++) humo(a.set(-.75, 3.45, .12).applyMatrix4(loco.matrixWorld), vh.set(d * v + (Math.random() - .5), 5 + Math.random() * 3, e * v + (Math.random() - .5)), .1, 1.6, .9, .55, 1.05, 1);
  if (v > 7 && Math.random() < dt * v * .9 && G.cueva.value < .3) { const l = Math.random() < .5 ? 1 : -1; humo(a.set(-Math.random() * (cola() - 2), .1, l * 1.5).applyMatrix4(loco.matrixWorld), vh.set(d * v * .5 - e * l, .7, e * v * .5 + d * l), .3, 1.2, 1.5, .2, 1.05, .1); }
}
