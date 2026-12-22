// La vía: riel, balasto, viaducto, túnel, galería, andenes y postes.
import { FR, THREE, escena, via, mat, pinta, uvCaja, conSol, clamp, lerp, suave, azar, V3, G } from './nucleo.js';
import { mergeGeometries } from './lib/extras.js';
import { H, bocas, bocasY } from './mundo.js';
const P = via.p, S = [0]; for (let i = 1; i < P.length; i++) S.push(S[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][2] - P[i - 1][2]));
export const LARGO = S[S.length - 1], K = via.k;
function idx(s) { let a = clamp(s / LARGO * (P.length - 1) | 0, 0, P.length - 2); while (a > 0 && S[a] > s) a--; while (a < P.length - 2 && S[a + 1] < s) a++; return a; }
/** Punto de la vía a la distancia s; lat = metros a la derecha (sur al ir a España). */
export function punto(s, out = V3(), lat = 0, y = 0) { const i = idx(s), t = (s - S[i]) / (S[i + 1] - S[i]), a = P[i], b = P[i + 1]; out.set(lerp(a[0], b[0], t), lerp(a[1], b[1], t) + y, lerp(a[2], b[2], t)); if (lat) { const r = rumbo(s); out.x -= Math.sin(r) * lat; out.z += Math.cos(r) * lat; } return out; }
export function rumbo(s) { const f = k => { k = clamp(k, 0, P.length - 2); return Math.atan2(P[k + 1][2] - P[k][2], P[k + 1][0] - P[k][0]); }; const x = clamp(s, 0, LARGO), i = idx(x), t = (x - S[i]) / (S[i + 1] - S[i]); return t < .5 ? lerp(f(i - 1), f(i), t + .5) : lerp(f(i), f(i + 1), t - .5); }
export const pend = s => { const i = idx(clamp(s, 0, LARGO)); return (P[i + 1][1] - P[i][1]) / (S[i + 1] - S[i]); };
export function cercana(x, z, s0) { let b = s0, m = 1e9; for (let s = s0 - 60; s <= s0 + 60; s += 4) { const p = punto(clamp(s, 0, LARGO)), d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < m) { m = d; b = s; } } return b; }
/** Barre un perfil [(lateral, alto)] por la vía. */
function barre(s0, s1, paso, perfil, { cerrado = false, uv = 1000, dentro = false } = {}) {
  const n = Math.max(1, Math.round((s1 - s0) / paso)), w = perfil.length + (cerrado ? 1 : 0), p = [], u = [], ix = [], v = V3(); let L = [0]; for (let i = 1; i < w; i++) { const a = perfil[i - 1], b = perfil[i % perfil.length]; L.push(L[i - 1] + Math.hypot(a[0] - b[0], a[1] - b[1])); }
  for (let j = 0; j <= n; j++) { const s = s0 + (s1 - s0) * j / n; for (let i = 0; i < w; i++) { const q = perfil[i % perfil.length]; punto(s, v, q[0], q[1]); p.push(v.x, v.y, v.z); u.push(s * uv, L[i] * uv); } }
  for (let j = 0; j < n; j++) for (let i = 0; i < w - 1; i++) { const a = j * w + i, b = a + w; dentro ? ix.push(a, b, a + 1, a + 1, b, b + 1) : ix.push(a, a + 1, b, a + 1, b + 1, b); }
  let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(ix); g = g.toNonIndexed(); g.computeVertexNormals(); return g;
}
const trozos = []; const mete = (g, m, s0, s1, vis = 1e9, som = false) => { const o = new THREE.Mesh(g, typeof m === 'string' ? mat(m) : m); o.receiveShadow = true; o.castShadow = som; o.matrixAutoUpdate = false; escena.add(o); if (vis < 1e9) trozos.push([o, s0, s1, vis]); return o; };
// riel, durmientes y balasto por tramos
const T = 160, dur = pinta(uvCaja(new THREE.BoxGeometry(.24, .16, 2.1)), '#5b4231'), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = V3(0, 1, 0), E1 = V3(1, 1, 1);
for (let a = 0; a < LARGO - 1; a += T) {
  const b = Math.min(LARGO, a + T), r = [];
  for (const l of [-.56, .56]) { r.push(pinta(barre(a, b, 4, [[l - .07, -.16], [l - .035, -.12], [l - .035, 0], [l + .035, 0], [l + .035, -.12], [l + .07, -.16]]), '#7d7f84')); }
  mete(mergeGeometries(r), 'metal', a, b, 700); mete(pinta(barre(a, b, 4, [[-2.5, -.75], [-1.45, -.23], [1.45, -.23], [2.5, -.75]]), FR ? '#c9bda6' : '#aeb0b4'), 'balasto', a, b, 900);
  if (!FR) mete(pinta(barre(a, b, 4, [[-2.6, -.72], [-2.1, -.42], [-1.35, -.2], [-1.2, -.22]]), '#eef4fa'), 'nieve', a, b, 700); if (!FR) mete(pinta(barre(a, b, 4, [[1.2, -.22], [1.35, -.2], [2.1, -.42], [2.6, -.72]]), '#eef4fa'), 'nieve', a, b, 700);
  const n = Math.floor((b - a) / .72), im = new THREE.InstancedMesh(dur, mat('madera'), n); for (let i = 0; i < n; i++) { const s = a + i * .72; im.setMatrixAt(i, M.compose(punto(s, V3(), 0, -.23), Q.setFromAxisAngle(Y, -rumbo(s)), E1)); } im.receiveShadow = true; im.computeBoundingSphere(); escena.add(im); trozos.push([im, a, b, 230]);
}
export function trozosVisibles(s) { for (const [o, a, b, v] of trozos) o.visible = s > a - v && s < b + v; }
/* ---------- viaducto ---------- */
{
  const VANO = 21, a = K.via0 - 8, n = Math.round((K.via1 - a) / VANO), L = (K.via1 - a) / n, R = L / 2 - 1.7, g = [], nv = []; const AN = 2.35;
  const pilas = [];
  for (let i = 0; i < n; i++) {
    const s = a + i * L, p = punto(s), q = punto(s + L), yaw = Math.atan2(q.z - p.z, q.x - p.x), l = Math.hypot(q.x - p.x, q.z - p.z) + .06, dy = q.y - p.y, sh = new THREE.Shape(), t = -.72, b = -2.1 - R;
    sh.moveTo(0, t); sh.lineTo(l, t + dy); sh.lineTo(l, b + dy); sh.lineTo(l / 2 + R, b + dy); sh.absarc(l / 2, b + dy / 2, R, 0, Math.PI, false); sh.lineTo(0, b); sh.closePath();
    const m = new THREE.Matrix4().compose(p, Q.setFromAxisAngle(Y, -yaw), E1); let e = new THREE.ExtrudeGeometry(sh, { depth: AN * 2, bevelEnabled: false, curveSegments: 18 }); e.translate(0, 0, -AN); e = uvCaja(e); g.push(pinta(e, '#a79b8a', (x, y) => .75 + .25 * suave(b, t, y)).applyMatrix4(m));
    // dovelas del arco
    for (let k = 0; k < 19; k++) for (const z of [-AN - .06, AN + .06]) { const w = Math.PI * (k + .5) / 19, d = new THREE.BoxGeometry(.72, (R + .4) * Math.PI / 19 - .05, .16); d.rotateZ(w); d.translate(l / 2 + Math.cos(w) * (R + .36), b + dy / 2 + Math.sin(w) * (R + .36), z); g.push(pinta(uvCaja(d), k % 2 ? '#bdb1a0' : '#cabfae').applyMatrix4(m)); }
    pilas.push([s, b]);
  }
  pilas.push([a + n * L, -2.1 - R]);
  for (const [s, b] of pilas) {
    const p = punto(s), y1 = p.y + b, y0 = Math.min(H(p.x, p.z), H(p.x + 3, p.z), H(p.x - 3, p.z), H(p.x, p.z + 3), H(p.x, p.z - 3)) - 2, h = y1 - y0; if (h < .5) continue;
    const c = new THREE.BoxGeometry(3.4, h, AN * 2, 1, Math.max(1, h / 4 | 0), 1), q = c.attributes.position; for (let i = 0; i < q.count; i++) { const k = 1 + .028 * (h / 2 - q.getY(i)) / 3.4 * 1.6; q.setX(i, q.getX(i) * k); q.setZ(i, q.getZ(i) * k); } c.computeVertexNormals();
    M.compose(V3(p.x, y0 + h / 2, p.z), Q.setFromAxisAngle(Y, -rumbo(s)), E1); g.push(pinta(uvCaja(c), '#9d9181', (x, y) => .62 + .38 * suave(-h / 2, -h / 2 + 22, y)).applyMatrix4(M));
    const im = new THREE.BoxGeometry(4.1, .5, AN * 2 + .5); im.translate(0, h / 2, 0); g.push(pinta(uvCaja(im), '#c2b6a4').applyMatrix4(M));
  }
  mete(mergeGeometries(g), 'piedra', 0, 0, 1e9, true);
  const l = []; for (const z of [-1, 1]) l.push(pinta(barre(a, K.via1 + 6, 4, [[z * 2.72 - .22, -.95], [z * 2.72 - .22, .32], [z * 2.72 + .22, .32], [z * 2.72 + .22, -.95]]), '#b3a796')); mete(mergeGeometries(l), 'piedra', 0, 0, 1e9, true);
  if (!FR) { for (const z of [-1, 1]) nv.push(pinta(barre(a, K.via1 + 6, 4, [[z * 2.72 - .27, .3], [z * 2.72 - .2, .46], [z * 2.72, .52], [z * 2.72 + .2, .46], [z * 2.72 + .27, .3]]), '#f1f6fb')); mete(mergeGeometries(nv), 'nieve', 0, 0); }
}
/* ---------- túnel ---------- */
const HERR = []; for (let i = 0; i <= 14; i++) { const w = Math.PI * i / 14; HERR.push([-Math.cos(w) * 3, 3.1 + Math.sin(w) * 3]); } HERR.unshift([-3, -.7]); HERR.push([3, -.7]);
export const uTren = { value: 0 };
{
  const g = barre(K.tun0 - .4, K.tun1 + .4, 4, [...HERR, [2.4, -.78], [-2.4, -.78], [-3, -.7]], { dentro: true }); const sA = g.attributes.uv, m = mat('piedra').clone(); g.computeVertexNormals(); pinta(g, '#8d8478'); m.side = THREE.DoubleSide;
  conSol(m, s => { s.uniforms.uTren = uTren; s.vertexShader = 'varying vec2 vST;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvST = uv / 1000.;');
    s.fragmentShader = 'varying vec2 vST; uniform float uTren;\n' + s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb *= 2.75;').replace('#include <aomap_fragment>', `
      { float a = ${K.tun0.toFixed(1)}, b = ${K.tun1.toFixed(1)}, s = vST.x; float dia = exp(-(s - a) / 9.) + exp(-(b - s) / 9.); float L = 36., f = abs(mod(s - a, L) - L * .5), lam = exp(-f * f / 34.) * smoothstep(1., 6., vST.y); float ad = s - uTren - 4., fa = smoothstep(0., 5., ad) * exp(-ad / 38.);
        reflectedLight.directDiffuse *= 0.; reflectedLight.directSpecular *= 0.; reflectedLight.indirectSpecular *= .06; reflectedLight.indirectDiffuse = diffuseColor.rgb * (vec3(.8, .9, 1.) * min(dia, 1.) * .8 + vec3(1., .5, .15) * lam * 1.5 + vec3(1., .86, .6) * fa * (.1 + .95 * uFaro) + vec3(.075, .06, .05)); }`); });
  mete(g, m, 0, 0);
  const lam = []; for (let s = K.tun0 + 18; s < K.tun1; s += 36) for (const z of [-1]) { const b = new THREE.BoxGeometry(.5, .18, .16); b.applyMatrix4(M.compose(punto(s, V3(), z * 2.86, 3.7), Q.setFromAxisAngle(Y, -rumbo(s)), E1)); lam.push(b); } mete(mergeGeometries(lam), 'foco', 0, 0);
  [[K.tun0, 1], [K.tun1, -1]].forEach(([s, d], i) => {
    const p = punto(s), r = rumbo(s); bocas[i].set(p.x, p.z, Math.cos(r) * d, Math.sin(r) * d); bocasY.setComponent(i, p.y);
    const sh = new THREE.Shape(); sh.moveTo(-11, -3); sh.lineTo(-11, 5); sh.lineTo(-7.2, 9.4); sh.lineTo(7.2, 9.4); sh.lineTo(11, 5); sh.lineTo(11, -3); sh.closePath(); const o = new THREE.Path(); HERR.forEach(([x, y], k) => k ? o.lineTo(x, y) : o.moveTo(x, y)); o.closePath(); sh.holes.push(o);
    const g = []; let e = new THREE.ExtrudeGeometry(sh, { depth: 1.5, bevelEnabled: false }); e.translate(0, 0, -.75); g.push(pinta(uvCaja(e), '#a3988a', (x, y) => .7 + .3 * suave(-1, 5, y)));
    for (let k = 0; k < 15; k++) { const w = Math.PI * (k + .5) / 15, c = k === 7, b = new THREE.BoxGeometry(c ? 1.25 : .85, .66, c ? 2.1 : 1.85); b.rotateZ(w); b.translate(Math.cos(w) * (3.42 + (c ? .1 : 0)), 3.1 + Math.sin(w) * (3.42 + (c ? .1 : 0)), 0); g.push(pinta(uvCaja(b), k % 2 ? '#b9ae9e' : '#c9beae')); }
    for (const x of [-4.3, 4.3]) { const b = new THREE.BoxGeometry(1.3, 11.4, 2.1); b.translate(x, 3.3, 0); g.push(pinta(uvCaja(b), '#b1a696')); } { const b = new THREE.BoxGeometry(15, .55, 2.2); b.translate(0, 9.5, 0); g.push(pinta(uvCaja(b), '#c2b7a6')); }
    M.compose(p, Q.setFromAxisAngle(Y, -r + Math.PI / 2), E1); mete(mergeGeometries(g).applyMatrix4(M), 'piedra', 0, 0, 1e9, true);
    const n = new THREE.CapsuleGeometry(.75, 13.6, 6, 14).rotateZ(Math.PI / 2).scale(1, .75, 1.5).translate(0, 10, 0); if (!FR) mete(pinta(uvCaja(n), '#f1f6fb').applyMatrix4(M), 'nieve', 0, 0);
  });
}
/* ---------- galería contra avalanchas ---------- */
if (!FR) {
  const a = K.gal0, b = K.gal1, g = [pinta(barre(a, b, 4, [[-3.4, -1.5], [-3.4, 5.4], [-4.4, 5.4]], {}), '#9d9384'), pinta(barre(a, b, 4, [[-3.4, -1.5], [-3.4, 5.4]], { dentro: true }), '#8f8678'), pinta(barre(a, b, 4, [[-14, 7.6], [-3.6, 6.1], [3.9, 5.3], [3.9, 4.7], [-3.5, 5.3]], {}), '#8d8375'), pinta(barre(a, b, 4, [[-14, 7.6], [-3.6, 6.1], [3.9, 5.3], [3.9, 4.7], [-3.5, 5.3]], { dentro: true }), '#8d8375')];
  for (let s = a + .6; s <= b; s += 6.95) for (const [x, w] of [[3.2, .75]]) { const c = new THREE.BoxGeometry(w, 7, w); c.applyMatrix4(M.compose(punto(s, V3(), x, 1.4), Q.setFromAxisAngle(Y, -rumbo(s)), E1)); g.push(pinta(uvCaja(c), '#b1a696')); }
  mete(mergeGeometries(g), 'piedra', 0, 0, 1e9, true); mete(pinta(barre(a - .3, b + .3, 4, [[-26, 12.5], [-15, 9.2], [-3.6, 7.0], [3.6, 6.1], [4.15, 5.7], [4.0, 5.2]]), '#f1f6fb'), 'nieve', 0, 0, 1e9, true);
}
/* ---------- andenes ---------- */
/** Paradas chiquitas del camino: dónde se detiene la locomotora. */ export const PARADAS = FR ? [1640, 4560] : [2080, 6580];
export const ANDENES = [{ s0: 268, s1: 372, a: 1.62, b: 7.4, y: .42 }, { s0: K.fin - 62, s1: K.fin + 34, a: 1.62, b: 7.4, y: .42 }];
for (const A of ANDENES) {
  const c = (A.s0 + A.s1) / 2, l = A.s1 - A.s0, w = A.b - A.a, g = []; M.compose(punto(c, V3(), -(A.a + A.b) / 2, 0), Q.setFromAxisAngle(Y, -rumbo(c)), E1);
  let b = new THREE.BoxGeometry(l, 2.4, w); b.translate(0, A.y - 1.26, 0); g.push(pinta(uvCaja(b), '#8f877b')); b = new THREE.BoxGeometry(l, .12, .5); b.translate(0, A.y - .06, w / 2 - .2); g.push(pinta(uvCaja(b), '#d8d0c0')); mete(mergeGeometries(g).applyMatrix4(M), 'piedra', 0, 0);
  b = new THREE.BoxGeometry(l - .2, .1, w - .75); b.translate(0, A.y - .035, -.36); mete(pinta(uvCaja(b), FR ? '#d6c7aa' : '#e9f0f7').applyMatrix4(M), FR ? 'piedra' : 'nieve', 0, 0);
}
/* ---------- postes de telégrafo ---------- */
{
  const l = [], ca = []; let ant = null;
  for (let s = 40; s < LARGO - 20; s += 46) {
    if (FR && s > K.via0 - 12 && s < K.via1 + 12 || FR && s > K.tun0 - 10 && s < K.tun1 + 10 || !FR && s > K.via0 - 12 && s < K.tun1 + 10 || s > K.gal0 - 20 && s < K.gal1 + 20 || PARADAS.some(P => s > P - 24 && s < P + 10) || ANDENES.some(A => s > A.s0 - 8 && s < A.s1 + 8)) { ant = null; continue; }
    const p = punto(s, V3(), 4.6), y = H(p.x, p.z), r = -rumbo(s), g = [new THREE.CylinderGeometry(.09, .13, 7.4, 7).translate(0, 3.2, 0), new THREE.BoxGeometry(.1, .12, 1.7).translate(0, 6.3, 0), new THREE.BoxGeometry(.1, .12, 1.3).translate(0, 5.8, 0)].map(q => pinta(uvCaja(q), '#4d3a2b')); const G2 = mergeGeometries(g); G2.applyMatrix4(M.compose(V3(p.x, y, p.z), Q.setFromAxisAngle(Y, r), E1)); l.push(G2);
    const pts = [[-.75, 6.42], [.75, 6.42], [-.55, 5.92], [.55, 5.92]].map(([z, h]) => V3(0, h, z).applyMatrix4(M)); if (ant) pts.forEach((b, k) => { const a = ant[k]; let c = a; for (let i = 1; i <= 8; i++) { const t = i / 8, d = a.clone().lerp(b, t); d.y -= Math.sin(t * Math.PI) * .55; ca.push(c.x, c.y, c.z, d.x, d.y, d.z); c = d; } }); ant = pts;
  }
  mete(mergeGeometries(l), 'madera', 0, 0, 1e9, true); const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(ca, 3)); escena.add(new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0x15181c, transparent: true, opacity: .55 })));
}
/* ---------- río de Francia ---------- */
if (FR) { const R = via.rio, p = [], ix = []; R.forEach(([x, y, z], i) => { const a = R[Math.max(0, i - 1)], b = R[Math.min(R.length - 1, i + 1)], r = Math.atan2(b[2] - a[2], b[0] - a[0]); for (const l of [-21, 21]) p.push(x - Math.sin(r) * l, y - .9, z + Math.cos(r) * l); if (i) { const k = i * 2; ix.push(k - 2, k - 1, k, k - 1, k + 1, k); } }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); if (g.attributes.normal.getY(0) < 0) g.setIndex(ix.reverse()), g.computeVertexNormals(); mete(g, 'agua', 0, 0); }
