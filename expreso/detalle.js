// Detalle del suelo: arbustos, pasto seco, rocas nevadas y pinitos alrededor de la cámara.
import { FR, THREE, escena, camara, G, conSol, mat, modelo, pinta, uvCaja, calidad } from './nucleo.js';
import { mergeGeometries } from './lib/extras.js';
import { H, cultivo, enVereda } from './mundo.js';
import { cercana, punto, K, LARGO } from './via.js';
const dado = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const ramas = (r, n, alto, ancho, col, nieve) => { const l = []; for (let i = 0; i < n; i++) { const a = r() * 6.28, k = .55 + r() * .45, h = alto * k, g = new THREE.CylinderGeometry(ancho * .35, ancho, h, 3, 2); g.translate(0, h / 2, 0); const p = g.attributes.position; for (let j = 0; j < p.count; j++) p.setX(j, p.getX(j) + Math.max(0, p.getY(j) / alto) ** 1.6 * alto * .5); g.rotateZ(-(.1 + r() * .75)); g.rotateY(a); g.translate(Math.cos(a) * .07, -.05, -Math.sin(a) * .07); g.computeVertexNormals(); l.push(pinta(uvCaja(g), col)); if (nieve && i % 2 === 0) { const b = new THREE.IcosahedronGeometry(.03 + r() * .035, 1); b.scale(1.7, .8, 1.3); const t = .1 + r() * .7; b.translate(Math.cos(a) * h * t * .75, h * (.45 + r() * .3), -Math.sin(a) * h * t * .75); l.push(pinta(uvCaja(b), typeof nieve === 'string' ? nieve : '#dfe7f0')); } } return mergeGeometries(l); };
const roca = (r) => { const g = new THREE.IcosahedronGeometry(1, 2), p = g.attributes.position, v = new THREE.Vector3(), k = r() * 9; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const f = .78 + .2 * Math.sin(v.x * 3.1 + k) * Math.cos(v.z * 2.7 - k) + .12 * Math.sin(v.y * 5 + k * 2 + v.x * 4); v.multiplyScalar(f); p.setXYZ(i, v.x * 1.15, v.y * .8, v.z * .9); } g.computeVertexNormals(); const q = uvCaja(g); q.computeVertexNormals(); pinta(q, FR ? '#b8ab93' : '#8b8680'); if (FR) return q; const c = q.attributes.color, n = q.attributes.normal; for (let i = 0; i < c.count; i++) if (n.getY(i) > .52) c.setXYZ(i, .93, .96, 1); return q; };
const RAD = [55, 85, 120], TOPE = 900; let tipos, ult = new THREE.Vector3(1e9, 0, 0), cal = -1; const uR = { value: 100 }; export const fuera = [];   // rectángulos donde no crece nada
export async function siembra() {
  const pinos = await modelo(FR ? 'fr_arboles' : 'pinos'), jun = o => { const l = []; o.traverse(k => k.isMesh && l.push(k)); return l; };
  const enc = (m, k, uni = uR) => { const n = m.clone(); conSol(n, new Function('u', `return s => { s.uniforms.uRad = u; s.vertexShader = 'uniform float uRad; /*${k}*/\\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\\n transformed *= 1. - smoothstep(uRad * .72, uRad, distance(instanceMatrix[3].xz, uOjo.xz));'); ${m === mat('roca') || m === mat('mate') || m === mat('madera') ? "" : ''} const f = s.fragmentShader; if (${m === mat('roca')}) s.fragmentShader = f.replace('#include <map_fragment>', '#include <map_fragment>\\ndiffuseColor.rgb *= 2.75;'); }`)(uni)); const kk = 'detalle' + k; n.customProgramCacheKey = () => kk; return n; };
  const IM = (g, m, som) => { const q = new THREE.InstancedMesh(g, m, TOPE); q.count = 0; q.frustumCulled = false; q.castShadow = som; q.receiveShadow = true; escena.add(q); return q; };
  const mM = enc(mat('mate'), 'm'), mR = enc(mat('roca'), 'r'), mp = {}; const R = dado(77);
  if (FR) {
    const enL = pinos.getObjectByName('encina'); tipos = [
      { q: [IM(ramas(R, 16, .55, .008, '#8d9a4c', false), mM, false)], e: [.6, 1.3], p: .5, h: 0 }, { q: [IM(ramas(R, 14, .7, .009, '#c4ab66', false), mM, false)], e: [.6, 1.3], p: .3, h: 0 },
      { q: [IM(ramas(R, 13, .5, .009, '#6f8a45', '#d9432c'), mM, false)], e: [.7, 1.2], p: .1, h: 0 }, { q: [IM(ramas(R, 13, .5, .009, '#6f8a45', '#f0c23a'), mM, false)], e: [.7, 1.2], p: .12, h: 0 }, { q: [IM(ramas(R, 18, .8, .013, '#5f7550', '#8f78c8'), mM, true)], e: [.7, 1.4], p: .16, h: 0 },
      { q: [IM(roca(R), mR, true)], e: [.18, .8], p: .10, h: -.25 }, { q: [IM(roca(R), mR, true)], e: [.12, .45], p: .10, h: -.25 },
      { q: jun(enL).map((k, i) => IM(k.geometry, mp[k.material.uuid] ??= enc(k.material, 'p' + i), true)), e: [.14, .36], p: .08, h: -.35 }];
    // surcos de los campos
    const mP = enc(mat('planta'), 'c', uC); surcos = ['lavanda', 'trigo', 'girasol'].map(n => { const q = new THREE.InstancedMesh(porHojas(jun(pinos.getObjectByName(n))[0].geometry, n === 'girasol' ? .3 : 0), mP, NS); q.count = 0; q.frustumCulled = false; q.receiveShadow = true; escena.add(q); return q; }); return;
  }
  tipos = [
    { q: [IM(ramas(R, 15, 1.15, .016, '#5a4032', true), mM, true)], e: [.6, 1.5], p: .30, h: 0 }, { q: [IM(ramas(R, 13, .8, .013, '#6d4a35', true), mM, true)], e: [.7, 1.5], p: .24, h: 0 },
    { q: [IM(ramas(R, 18, .62, .009, '#b59a62', false), mM, false)], e: [.6, 1.25], p: .5, h: 0 },
    { q: [IM(roca(R), mR, true)], e: [.18, .95], p: .13, h: -.25 }, { q: [IM(roca(R), mR, true)], e: [.15, .6], p: .13, h: -.25 },
    { q: jun(pinos.getObjectByName('pinoC')).map((k, i) => IM(k.geometry, mp[k.material.uuid] ??= enc(k.material, 'p' + i), true)), e: [.12, .42], p: .16, h: -.05 }];
}
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), E = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), celdas = new Map(), L = 32;
/** Punto de la vía más cercano, buscando en toda la línea: así nada crece sobre los rieles. */
let pv = null;
export function viaCerca(x, z) { if (!pv) { pv = []; for (let s = 0; s <= LARGO; s += 12) { const p = punto(s); pv.push(p.x, p.z); } } let m = 1e12, b = 0; for (let i = 0; i < pv.length; i += 2) { const d = (pv[i] - x) ** 2 + (pv[i + 1] - z) ** 2; if (d < m) { m = d; b = i; } } return cercana(x, z, b * 6); }
/** Cada celda guarda sus matas; se calculan una sola vez. */
function celda(i, j) {
  const k = i + j * 1000; let c = celdas.get(k); if (c) return c; c = []; celdas.set(k, c); const r = dado(i * 7349 + j * 9151 + 5), n = 9 + r() * 5 | 0;
  for (let b = 0; b < n; b++) { const cx = (i + r()) * L, cz = (j + r()) * L, junto = 1 + r() * 5 | 0, t0 = r(); for (let a = 0; a < junto; a++) { const x = cx + (r() - .5) * 5, z = cz + (r() - .5) * 5, w = (t0 + r() * .35) % 1, y = H(x, z), pe = Math.hypot(H(x + 1.5, z) - y, H(x, z + 1.5) - y) / 1.5, g = r() * 6.28, e = r(); if (pe > .75 || FR && cultivo(x, z) >= 0 || !FR && fuera.some(f => x > f[0] && z > f[1] && x < f[2] && z < f[3])) continue; let s = 0, ac = w * 1.46; while (s < tipos.length - 1 && ac > tipos[s].p) ac -= tipos[s++].p; if (FR && fuera.some(f => x > f[0] && z > f[1] && x < f[2] && z < f[3])) { if (s > 3 || enVereda(x, z)) continue; } const via = viaCerca(x, z), p = punto(via), d = Math.hypot(p.x - x, p.z - z); if (FR && p.z > z && d < 15 && (Math.abs(via - 320) < 34 || Math.abs(via - K.fin + 16) < 34)) continue; if (d < (s > (FR ? 4 : 2) ? 7.5 : 4.8) || (via > K.tun0 && via < K.tun1 && d < 14) || via > K.gal0 - 8 && via < K.gal1 + 8 && d < 30) continue; c.push([s, x, y, z, g, e, a < junto * .5]); } } return c;
}
/** Surcos de verdad cerca de la cámara; más lejos los dibuja el suelo con los mismos colores. */
/** Ordena las hojas al azar para poder dibujar solo una parte en gráficos bajos sin que queden huecos. */
function porHojas(g0, planta) {
  const g = g0.clone(), I = g.index.array, n = g.attributes.position.count, P = g.attributes.position, pa = Array.from({ length: n }, (_, i) => i), raiz = i => { while (pa[i] !== i) i = pa[i] = pa[pa[i]]; return i; }, ig = new Map();
  for (let i = 0; i < n; i++) { const k = [P.getX(i), P.getY(i), P.getZ(i)].map(v => v.toFixed(4)).join(); ig.has(k) ? pa[raiz(i)] = raiz(ig.get(k)) : ig.set(k, i); }
  for (let t = 0; t < I.length; t += 3) { pa[raiz(I[t])] = raiz(I[t + 1]); pa[raiz(I[t + 1])] = raiz(I[t + 2]); }
  const h = new Map(), r = dado(31); for (let t = 0; t < I.length; t += 3) { const k = raiz(I[t]); (h.get(k) || h.set(k, []).get(k)).push(I[t], I[t + 1], I[t + 2]); }
  let gr = [...h.values()]; if (planta) { const pl = []; for (const v of gr) { let x = 0, z = 0; for (const i of v) { x += P.getX(i) / v.length; z += P.getZ(i) / v.length; } const p = pl.find(p => Math.hypot(p.x - x, p.z - z) < planta); p ? p.v.push(...v) : pl.push({ x, z, v: [...v] }); } gr = pl.map(p => p.v); }
  const or = gr.map(v => [r(), v]).sort((a, b) => a[0] - b[0]), l = or.flatMap(v => v[1]); g.userData.mitad = or.slice(0, Math.ceil(or.length / 2)).reduce((a, v) => a + v[1].length, 0); g.setIndex(l); g.userData.hojas = gr.length; g.userData.n = l.length; return g;
}
const NS = 5200, RS = [34, 50, 76], uC = { value: 50 }, SU = .970296, CU = .241922, PV = 1.7, PU = 2.4; let surcos, ulS = new THREE.Vector3(1e9, 0, 0), calS = -1;
function siembraSurcos() {
  const p = camara.position; if (calS !== calidad.n) { calS = calidad.n; uC.value = RS[calS]; ulS.x = 1e9; for (const q of surcos) q.geometry.setDrawRange(0, calS ? Infinity : q.geometry.userData.mitad); } if (Math.hypot(p.x - ulS.x, p.z - ulS.z) < 5) return; ulS.copy(p); const n = [0, 0, 0], R = RS[calS] + 5, U = p.x * CU + p.z * SU, V = -p.x * SU + p.z * CU; Q.setFromAxisAngle(Y, -Math.atan2(SU, CU));
  if (p.x > 3800 && p.y - H(p.x, p.z) < 70) for (let j = Math.ceil((V - R) / PV); j * PV < V + R; j++) for (let i = Math.ceil((U - R) / PU); i * PU < U + R; i++) { const u = i * PU, v = j * PV; if ((u - U) ** 2 + (v - V) ** 2 > R * R) continue; const x = u * CU - v * SU, z = u * SU + v * CU, k = cultivo(x, z); if (k < 0 || n[k] >= NS || cultivo(x + CU, z + SU) !== k || cultivo(x - CU, z - SU) !== k) continue; const e = .88 + .26 * Math.abs(Math.sin(i * 12.99 + j * 78.2)); M.compose(P.set(x, H(x, z) - .05, z), Q, E.set(1.04, e, 1)); surcos[k].setMatrixAt(n[k]++, M); }
  surcos.forEach((q, k) => { q.count = n[k]; q.instanceMatrix.needsUpdate = true; });
}
export function detalla() {
  if (surcos) siembraSurcos(); const p = camara.position; if (cal !== calidad.n) { cal = calidad.n; uR.value = RAD[cal]; ult.x = 1e9; } if (!tipos || Math.hypot(p.x - ult.x, p.z - ult.z) < 6) return; ult.copy(p); const n = tipos.map(() => 0), R = RAD[cal] + 7, a = Math.floor(p.x / L), b = Math.floor(p.z / L), w = Math.ceil(R / L);
  for (let j = b - w; j <= b + w; j++) for (let i = a - w; i <= a + w; i++) { if (i < 0 || j < 0 || i > 255 || j > 127) continue; for (const [s, x, y, z, g, e, f] of celda(i, j)) { if (Math.hypot(x - p.x, z - p.z) > R || n[s] >= TOPE || cal === 0 && !f) continue; const t = tipos[s], k = t.e[0] + (t.e[1] - t.e[0]) * e * e; M.compose(P.set(x, y + t.h * k, z), Q.setFromAxisAngle(Y, g), E.set(k, k * (.85 + e * .3), k)); for (const q of t.q) q.setMatrixAt(n[s], M); n[s]++; } }
  tipos.forEach((t, s) => t.q.forEach(q => { q.count = n[s]; q.instanceMatrix.needsUpdate = true; })); if (celdas.size > 900) celdas.clear();
}
