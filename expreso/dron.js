// Faro del tren, noche de tormenta y la animación del dron: una sola toma que persigue al tren.
import { THREE, $, escena, camara, clamp, lerp, suave, hacia, V3, G, clima, foto, mov, medidas } from './nucleo.js';
import { punto, rumbo, K } from './via.js'; import { H, viento } from './mundo.js'; import { tren, loco, tender, c1, c2 } from './tren.js'; import * as S from './sonido.js';
/* ---------- faro ---------- */
const lienzo = (n, f) => { const c = document.createElement('canvas'); c.width = c.height = n; f(c.getContext('2d'), n); return new THREE.CanvasTexture(c); };
const brillo = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, uniforms: { k: { value: 0 } }, vertexShader: 'varying vec2 u; void main(){ u = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: `uniform float k; varying vec2 u; void main(){ float r = length(u), a = atan(u.y, u.x); float c = exp(-r * 26.) * 9. + exp(-r * 7.) * .55; float ry = pow(abs(cos(a * 3. + .4)), 90.) * exp(-r * 5.) * .5 + exp(-abs(u.y) * 130.) * exp(-abs(u.x) * 3.4) * .9; gl_FragColor = vec4((vec3(1., .87, .64) * c + vec3(.62, .78, 1.) * ry) * k * smoothstep(1., .55, r), 1.); }` }));
brillo.renderOrder = 9; brillo.frustumCulled = false; escena.add(brillo);
const gH = new THREE.CylinderGeometry(.16, 5.2, 34, 28, 1, true).rotateZ(Math.PI / 2).translate(17, 0, 0), haz = new THREE.Mesh(gH, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { k: { value: 0 }, t: G.tiempo }, vertexShader: 'varying float x; varying vec3 n, v; void main(){ x = position.x / 34.; vec4 q = modelViewMatrix * vec4(position, 1.); v = -q.xyz; n = normalMatrix * normal; gl_Position = projectionMatrix * q; }',
  fragmentShader: 'uniform float k; varying float x; varying vec3 n, v; void main(){ float f = abs(dot(normalize(n), normalize(v))); gl_FragColor = vec4(vec3(1., .85, .6) * pow(f, 2.2) * pow(1. - x, 2.) * smoothstep(0., .02, x) * smoothstep(1., 4., length(v)) * k, 1.); }' })); haz.position.set(3.8, 3.16, 0); haz.rotation.z = -.035; haz.renderOrder = 6; loco.add(haz);
const va = V3(), vb = V3(); let ocu = 0;
/** Se llama en cada cuadro, después de poner la cámara. */
export function faro() {
  G.faroP.value.set(3.85, 3.16, 0).applyMatrix4(loco.matrixWorld); G.faroD.value.set(1, -.05, 0).transformDirection(loco.matrixWorld); const k = G.faro.value, os = Math.max(clima.noche, G.cueva.value, G.nevada.value * .5); haz.visible = brillo.visible = k > 0; if (!k) return;
  haz.material.uniforms.k.value = k * (.012 + .10 * os); va.copy(camara.position).sub(G.faroP.value); const d = va.length(), c = va.dot(G.faroD.value) / d; let v = suave(-.1, .95, c);
  // si un cerro lo tapa, no brilla
  if (v > .01 && d > 30 && G.cueva.value < .5) for (let i = 1; i < 8; i++) { vb.lerpVectors(G.faroP.value, camara.position, i / 8); if (vb.y < H(vb.x, vb.z)) { v = 0; break; } } ocu = Math.abs(ocu - v) > .6 ? v : hacia(ocu, v, 9, .016); brillo.position.copy(G.faroP.value); brillo.quaternion.copy(camara.quaternion); brillo.scale.setScalar(2.6 + d * .34); brillo.material.uniforms.k.value = k * ocu * (.25 + .75 * os); brillo.visible = ocu > .01;
}
/* ---------- rayos ---------- */
const NR = 420, pr = new Float32Array(NR * 6 * 3), gR = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(pr, 3)), rayo = new THREE.Mesh(gR, new THREE.MeshBasicMaterial({ color: new THREE.Color(9, 10, 15), side: THREE.DoubleSide, fog: false, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); rayo.frustumCulled = false; rayo.visible = false; escena.add(rayo); let nR = 0, tR = -9;
function tira(a, b, w, prof, lado) {
  let l = [a, b]; for (let k = 0, m = a.distanceTo(b) * .16; k < 5; k++, m *= .52) { const q = [l[0]]; for (let i = 1; i < l.length; i++) { const c = l[i - 1].clone().lerp(l[i], .35 + Math.random() * .3); c.addScaledVector(lado, (Math.random() - .5) * 2 * m); c.y += (Math.random() - .5) * m * .7; q.push(c, l[i]); } l = q; }
  for (let i = 1; i < l.length && nR < NR; i++) { const p = l[i - 1], q = l[i], g = w * (1 - .55 * i / l.length), o = nR++ * 18, P = (j, v, s) => { pr[o + j * 3] = v.x + lado.x * s; pr[o + j * 3 + 1] = v.y; pr[o + j * 3 + 2] = v.z + lado.z * s; }; P(0, p, -g); P(1, p, g); P(2, q, -g); P(3, q, -g); P(4, p, g); P(5, q, g); if (prof && Math.random() < .13) tira(p, p.clone().addScaledVector(lado, (Math.random() - .5) * 520).add(V3(0, -90 - Math.random() * 260, 0)), w * .45, prof - 1, lado); }
}
/** Cae un rayo hacia donde mira la cámara. ang: qué tanto a un lado. */
export function relampago(ang = (Math.random() - .5) * .7, fza = 1) {
  camara.getWorldDirection(va); const y = Math.atan2(va.z, va.x) + ang, D = 1900; vb.set(-Math.sin(y), 0, Math.cos(y)); const a = V3(camara.position.x + Math.cos(y) * D, camara.position.y + 1050, camara.position.z + Math.sin(y) * D), b = a.clone().addScaledVector(vb, (Math.random() - .5) * 420); b.y = H(b.x, b.z) - 20; if (!isFinite(b.y)) b.y = camara.position.y - 200;
  nR = 0; tira(a, b, 4.2, 2, vb.clone()); gR.setDrawRange(0, nR * 6); gR.attributes.position.needsUpdate = true; tR = G.tiempo.value; rayo.userData.f = fza; setTimeout(() => S.fx.trueno(.55 * fza), 350 + Math.random() * 500);
}
function brillaRayo() { const t = G.tiempo.value - tR, k = t < 0 || t > .75 ? 0 : Math.max(Math.exp(-t * 9), t > .13 ? Math.exp(-(t - .13) * 7) * .9 : 0, t > .3 ? Math.exp(-(t - .3) * 9) * .5 : 0); rayo.visible = k > .06; rayo.material.opacity = Math.min(1, k * 1.4); clima.rayo = k * (rayo.userData.f || 1); }
/* ---------- la toma ---------- */
// Cada llave: t (seg), a (adelante del faro), l (a la derecha), y (alto), y hacia dónde mira (ma, ml, my), f = lente
const TOMAS = [
  { s: () => 700, d: 4.6, k: [[0, 24, .55, .55, -20, 0, 3.2, 44], [2.4, 15, -.5, .7, -20, .5, 3.4, 52], [4.6, 11, -1.1, 1.1, -24, .3, 3.2, 60]] },
  { s: () => K.tun0 - 62, d: 7.4, tun: 1, k: [[0, 11, -1.1, 1.1, -24, .3, 3.2, 60], [2.6, 9, -1.75, 2.1, -26, .4, 2.6, 66], [4.4, -7, -2.35, 2.5, -40, -.2, 2.2, 72], [6.0, -22, -2.4, 2.5, 18, -.6, 2.4, 74], [7.4, -26, -2.3, 2.6, 30, -.8, 2.8, 70]] },
  { s: () => K.via0 + 2, d: 12.4, k: [[0, -26, -2.6, 2.7, 26, -2, 2.8, 70], [1.5, -20, -13, 5, 4, 0, 2, 58], [4.2, -10, -36, 3, -12, 0, .5, 46], [7.0, 16, -27, 12, -10, 0, .5, 44], [9.4, 40, -5, 17, -8, 0, 1, 40], [12.4, 27, .5, 1.6, -18, 0, 3, 42]] } ];
const TOTAL = TOMAS.reduce((a, b) => a + b.d, 0), VEL = 23, cr = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
function llave(k, t) { let i = 0; while (i < k.length - 2 && t > k[i + 1][0]) i++; const A = k[Math.max(0, i - 1)], B = k[i], C = k[i + 1], D = k[Math.min(k.length - 1, i + 2)], u = clamp((t - B[0]) / (C[0] - B[0])); return B.map((_, j) => cr(A[j], B[j], C[j], D[j], u)); }
export const anima = { on: false, t: 0 };
/** El cruce de noche: pone la tormenta y corre la animación una vez. Tocar la pantalla la salta. */
export async function pelicula(J, M, funde, espera, franja, textos = []) {
  if (anima.on) return; anima.on = true; document.body.classList.add('anima'); const antes = { hora: G.hora.value, nub: clima.nub, nev: G.nevada.value, faro: M.faro, luz: M.luz, v: viento.clone(), exp: J.expo, niebla: clima.niebla };
  G.hora.value = 1.72; clima.nub = .95; clima.noche = 1; clima.niebla = 0; G.nevada.value = .5; viento.set(-4, 0, 2); M.faro = M.luz = 1; M.ventana = 0; foto.uSp.value = 1; J.expo = 1.25; mov.k = .75; medidas(); mov.tren = (m, a) => [[loco, 4.7], [tender, 2.7], [c1, 6.9], [c2, 6.9]].forEach(([o, l], i) => { m[i].copy(o.matrixWorld).invert(); a[i].set(l, 2.14, 1.65); });
  S.musica('viaje', .3); let fin = false; const sal = e => { e.preventDefault?.(); fin = true; }; $('#sal').onclick = sal; const tk = e => { if (e.code === 'Escape' || e.code === 'Enter' || e.code === 'Space') sal(e); }; addEventListener('keydown', tk);
  let n = -1, t0 = 0, tg = 0, r1 = 0; anima.t = 0;
  J.cine = (t, dt) => {
    const ult = n === TOMAS.length - 1; if (ult && t - t0 >= TOMAS[n].d - .5) fin = true;
    if (n < 0 || !ult && t - t0 >= TOMAS[n].d) { n++; if (textos[n]) espera(n ? .5 : 1.1).then(() => !fin && franja(textos[n], Math.max(2.6, TOMAS[n].d - 2.6))); t0 = t; tren.s = TOMAS[n].s(); r1 = t + .5 + Math.random() * .5; J.salto = true; tg = t; mov.corte = true; T0(); }
    anima.t += dt || 0; tren.v = VEL; tren.acel = .7; const T = TOMAS[n], u = t - t0, k = llave(T.k, u), s = tren.s;
    const p = punto(s + 4 + k[1], V3(), k[2], k[3]), m = punto(s + 4 + k[4], V3(), k[5], k[6]); if (!T.tun && Math.abs(k[2]) > 4) p.y = Math.max(p.y, H(p.x, p.z) + 1.5); p.y += Math.sin(t * 7.3) * .012 + Math.sin(t * 11.7) * .008;
    J.sCine = s; J.focoCine = c1.position; J.radioCine = 60; J.blanco = Math.exp(-(t - tg) * 9) * (n === 1 ? .75 : .95) * (anima.t > .3 ? 1 : 0); if (!ult && T.d - u < .1 && T.d - u > 0) J.blanco = Math.max(J.blanco, 1 - (T.d - u) / .1);
    if (t > r1 && G.cueva.value < .3) { relampago(); r1 = t + 1.6 + Math.random() * 2.2; } brillaRayo(); return { p, m, f: k[7], rol: clamp(-k[2] * .0016, -.05, .05) + Math.sin(t * .7) * .012 }; };
  function T0() { }
  await new Promise(r => { const q = () => fin ? r() : requestAnimationFrame(q); q(); }); removeEventListener('keydown', tk); await funde(1, .5);
  G.hora.value = antes.hora; clima.nub = antes.nub; clima.noche = clima.rayo = 0; clima.niebla = antes.niebla; G.nevada.value = antes.nev; viento.copy(antes.v); M.faro = antes.faro; M.luz = antes.luz; foto.uSp.value = 0; J.expo = antes.exp; J.blanco = 0; mov.k = 0; rayo.visible = false; medidas(); document.body.classList.remove('anima'); anima.on = false;
}
/* ---------- dron en vivo ---------- */
const D = { a: 2.4, i: false }; export function dron(dt, zoom, yaw, cp, cm, nuevo) { if (nuevo) D.a = 2.4; D.a += dt * .13; const a = D.a + yaw, s = tren.s, z = zoom; const l = Math.sin(a) * 25 * z, y = 6 + 5 * Math.sin(D.a * .73) + 7 * (1 - Math.abs(Math.sin(a))); punto(s - 12 + Math.cos(a) * 44 * z, cp, l, y); cp.y = Math.max(cp.y, H(cp.x, cp.z) + 3); D.y = nuevo ? cp.y : hacia(D.y, cp.y, 1.6, dt); cp.y = Math.max(D.y, H(cp.x, cp.z) + 1.5); punto(s - 10, cm, 0, 2.2); return 48; }
