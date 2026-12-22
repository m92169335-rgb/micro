// Detalle del suelo: arbustos, pasto seco, rocas nevadas y pinitos alrededor de la cámara.
import { THREE, escena, camara, G, conSol, mat, modelo, pinta, uvCaja, calidad } from './nucleo.js';
import { mergeGeometries } from './lib/extras.js';
import { H } from './mundo.js';
import { cercana, punto, K, LARGO } from './via.js';
const dado = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const ramas = (r, n, alto, ancho, col, nieve) => { const l = []; for (let i = 0; i < n; i++) { const a = r() * 6.28, k = .55 + r() * .45, h = alto * k, g = new THREE.CylinderGeometry(ancho * .35, ancho, h, 3, 2); g.translate(0, h / 2, 0); const p = g.attributes.position; for (let j = 0; j < p.count; j++) p.setX(j, p.getX(j) + Math.max(0, p.getY(j) / alto) ** 1.6 * alto * .5); g.rotateZ(-(.1 + r() * .75)); g.rotateY(a); g.translate(Math.cos(a) * .07, -.05, -Math.sin(a) * .07); g.computeVertexNormals(); l.push(pinta(uvCaja(g), col)); if (nieve && i % 2 === 0) { const b = new THREE.IcosahedronGeometry(.03 + r() * .035, 1); b.scale(1.7, .8, 1.3); const t = .1 + r() * .7; b.translate(Math.cos(a) * h * t * .75, h * (.45 + r() * .3), -Math.sin(a) * h * t * .75); l.push(pinta(uvCaja(b), '#dfe7f0')); } } return mergeGeometries(l); };
const roca = (r) => { const g = new THREE.IcosahedronGeometry(1, 2), p = g.attributes.position, v = new THREE.Vector3(), k = r() * 9; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const f = .78 + .2 * Math.sin(v.x * 3.1 + k) * Math.cos(v.z * 2.7 - k) + .12 * Math.sin(v.y * 5 + k * 2 + v.x * 4); v.multiplyScalar(f); p.setXYZ(i, v.x * 1.15, v.y * .8, v.z * .9); } g.computeVertexNormals(); const q = uvCaja(g); q.computeVertexNormals(); pinta(q, '#8b8680'); const c = q.attributes.color, n = q.attributes.normal; for (let i = 0; i < c.count; i++) if (n.getY(i) > .52) c.setXYZ(i, .93, .96, 1); return q; };
const RAD = [55, 85, 120], TOPE = 900; let tipos, ult = new THREE.Vector3(1e9, 0, 0), cal = -1; const uR = { value: 100 }; export const fuera = [];   // rectángulos donde no crece nada
export async function siembra() {
  const pinos = await modelo('pinos'), jun = o => { const l = []; o.traverse(k => k.isMesh && l.push(k)); return l; };
  const enc = (m, k) => { const n = m.clone(); conSol(n, new Function('u', `return s => { s.uniforms.uRad = u; s.vertexShader = 'uniform float uRad; /*${k}*/\\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\\n transformed *= 1. - smoothstep(uRad * .72, uRad, distance(instanceMatrix[3].xz, uOjo.xz));'); ${m === mat('roca') || m === mat('mate') || m === mat('madera') ? "" : ''} const f = s.fragmentShader; if (${m === mat('roca')}) s.fragmentShader = f.replace('#include <map_fragment>', '#include <map_fragment>\\ndiffuseColor.rgb *= 2.75;'); }`)(uR)); const kk = 'detalle' + k; n.customProgramCacheKey = () => kk; return n; };
  const IM = (g, m, som) => { const q = new THREE.InstancedMesh(g, m, TOPE); q.count = 0; q.frustumCulled = false; q.castShadow = som; q.receiveShadow = true; escena.add(q); return q; };
  const mM = enc(mat('mate'), 'm'), mR = enc(mat('roca'), 'r'), mp = {}; const R = dado(77);
  tipos = [
    { q: [IM(ramas(R, 15, 1.15, .016, '#5a4032', true), mM, true)], e: [.6, 1.5], p: .30, h: 0 }, { q: [IM(ramas(R, 13, .8, .013, '#6d4a35', true), mM, true)], e: [.7, 1.5], p: .24, h: 0 },
    { q: [IM(ramas(R, 18, .62, .009, '#b59a62', false), mM, false)], e: [.6, 1.25], p: .5, h: 0 },
    { q: [IM(roca(R), mR, true)], e: [.18, .95], p: .13, h: -.25 }, { q: [IM(roca(R), mR, true)], e: [.15, .6], p: .13, h: -.25 },
    { q: jun(pinos.getObjectByName('pinoC')).map((k, i) => IM(k.geometry, mp[k.material.uuid] ??= enc(k.material, 'p' + i), true)), e: [.12, .42], p: .16, h: -.05 }];
}
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), E = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), celdas = new Map(), L = 32;
/** Punto de la vía más cercano, buscando en toda la línea: así nada crece sobre los rieles. */
let pv = null;
function viaCerca(x, z) { if (!pv) { pv = []; for (let s = 0; s <= LARGO; s += 12) { const p = punto(s); pv.push(p.x, p.z); } } let m = 1e12, b = 0; for (let i = 0; i < pv.length; i += 2) { const d = (pv[i] - x) ** 2 + (pv[i + 1] - z) ** 2; if (d < m) { m = d; b = i; } } return cercana(x, z, b * 6); }
/** Cada celda guarda sus matas; se calculan una sola vez. */
function celda(i, j) {
  const k = i + j * 1000; let c = celdas.get(k); if (c) return c; c = []; celdas.set(k, c); const r = dado(i * 7349 + j * 9151 + 5), n = 9 + r() * 5 | 0;
  for (let b = 0; b < n; b++) { const cx = (i + r()) * L, cz = (j + r()) * L, junto = 1 + r() * 5 | 0, t0 = r(); for (let a = 0; a < junto; a++) { const x = cx + (r() - .5) * 5, z = cz + (r() - .5) * 5, w = (t0 + r() * .35) % 1, y = H(x, z), pe = Math.hypot(H(x + 1.5, z) - y, H(x, z + 1.5) - y) / 1.5, g = r() * 6.28, e = r(); if (pe > .75 || fuera.some(f => x > f[0] && z > f[1] && x < f[2] && z < f[3])) continue; let s = 0, ac = w * 1.46; while (s < 5 && ac > tipos[s].p) ac -= tipos[s++].p; const via = viaCerca(x, z), p = punto(via), d = Math.hypot(p.x - x, p.z - z); if (d < (s > 2 ? 7.5 : 4.8) || (via > K.tun0 && via < K.tun1 && d < 14) || via > K.gal0 - 8 && via < K.gal1 + 8 && d < 30) continue; c.push([s, x, y, z, g, e, a < junto * .5]); } } return c;
}
export function detalla() {
  const p = camara.position; if (cal !== calidad.n) { cal = calidad.n; uR.value = RAD[cal]; ult.x = 1e9; } if (!tipos || Math.hypot(p.x - ult.x, p.z - ult.z) < 6) return; ult.copy(p); const n = tipos.map(() => 0), R = RAD[cal] + 7, a = Math.floor(p.x / L), b = Math.floor(p.z / L), w = Math.ceil(R / L);
  for (let j = b - w; j <= b + w; j++) for (let i = a - w; i <= a + w; i++) { if (i < 0 || j < 0 || i > 255 || j > 127) continue; for (const [s, x, y, z, g, e, f] of celda(i, j)) { if (Math.hypot(x - p.x, z - p.z) > R || n[s] >= TOPE || cal === 0 && !f) continue; const t = tipos[s], k = t.e[0] + (t.e[1] - t.e[0]) * e * e; M.compose(P.set(x, y + t.h * k, z), Q.setFromAxisAngle(Y, g), E.set(k, k * (.85 + e * .3), k)); for (const q of t.q) q.setMatrixAt(n[s], M); n[s]++; } }
  tipos.forEach((t, s) => t.q.forEach(q => { q.count = n[s]; q.instanceMatrix.needsUpdate = true; })); if (celdas.size > 900) celdas.clear();
}
