// Sangre: chorros, manchas en piso y paredes, charcos que crecen y llantas que la arrastran. Las manchas son modelos de Blender.
import { J, M, vehs } from '../juego.js';
import { THREE, V3, escena, suelo, choque } from '../motor.js';
import { echa } from '../humo.js';
const mSan = new THREE.MeshStandardMaterial({ color: '#7a060a', roughness: .16, metalness: .05, envMapIntensity: .8, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
const N = [70, 130, 220][M.calidad.n], CUPO = { san_charco: 26, san_salpica0: N, san_salpica1: N, san_salpica2: N, san_pared: N, san_llanta: N }, I = {}, charcos = [];
const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), q5 = new THREE.Quaternion(), E = V3(), P0 = V3(), ARR = V3(0, 1, 0), Z = V3(0, 0, 1), col = new THREE.Color();
function capa(n) { if (I[n]) return I[n]; const g = M.piezas(n)[0].g, o = new THREE.InstancedMesh(g, mSan, CUPO[n]); o.count = 0; o.k = 0; o.frustumCulled = false; o.receiveShadow = true; o.layers.enable(1); o.renderOrder = 1; escena.add(o); return I[n] = o; }
function pon(n, p, q, e, tono = 1) { const o = capa(n), i = o.k++ % CUPO[n]; o.count = Math.min(CUPO[n], o.k); o.setMatrixAt(i, m4.compose(p, q, E.setScalar(e))); o.setColorAt(i, col.setScalar(tono)); o.instanceMatrix.needsUpdate = true; if (o.instanceColor) o.instanceColor.needsUpdate = true; return i; }
/** Acuesta la mancha sobre el piso, siguiendo la bajada. */
function piso(x, z, y, yaw) { const h = suelo(x, z, y + .5), k = .25, nx = suelo(x - k, z, h + .4) - suelo(x + k, z, h + .4), nz = suelo(x, z - k, h + .4) - suelo(x, z + k, h + .4); P0.set(Math.abs(nx) < .4 ? nx : 0, 2 * k, Math.abs(nz) < .4 ? nz : 0).normalize(); q4.setFromUnitVectors(ARR, P0).multiply(q5.setFromAxisAngle(ARR, yaw)); return P0.set(x, h + .012 + Math.random() * .004, z); }
const mancha = (x, z, y, dx, dz, e) => { const p = piso(x, z, y, Math.atan2(-dz, dx)); if (y - p.y < 3.5) pon('san_salpica' + (Math.random() * 3 | 0), p, q4, e, .7 + Math.random() * .5); };
/** Balazo: chorro que sale por atrás, gotas en el piso y pared manchada si está cerca. */
export function salpica(p, dx, dz, f = 1) {
  const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l; const y0 = suelo(p.x, p.z, p.y);
  for (let i = 0; i < 16 + 16 * f; i++) { const v = 1.2 + Math.random() * 5.5 * f; echa(p.x, p.y, p.z, dx * v + (Math.random() - .5) * 2.2, .4 + Math.random() * 2.6, dz * v + (Math.random() - .5) * 2.2, .05 + Math.random() * .1, .1, .55 + Math.random() * .35, 1, [.42, .012, .016], 9.8); }
  for (let i = 0; i < 4; i++) echa(p.x, p.y, p.z, dx * (1 + Math.random() * 2), .3, dz * (1 + Math.random() * 2), .16, 1.5, .28, .55, [.5, .03, .03], 1);
  for (let i = 0; i < 2 + 2 * f; i++) { const d = .4 + Math.random() * 1.7 * f; mancha(p.x + dx * d, p.z + dz * d, y0, dx, dz, 1.2 + Math.random() * 1.1 * f); }
  for (let d = .3; d < 3.2; d += .2) { P0.set(p.x + dx * d, p.y, p.z + dz * d); const x = P0.x, z = P0.z; if (!choque(P0, .02, p.y - .4) || P0.x === x && P0.z === z) continue; const nx = P0.x - x, nz = P0.z - z, n = Math.hypot(nx, nz); if (n > .6) break; const a = Math.abs(nx) > Math.abs(nz) ? [Math.sign(nx), 0] : [0, Math.sign(nz)]; P0.x += a[0] * .015; P0.z += a[1] * .015; q4.setFromUnitVectors(Z, V3(a[0], 0, a[1])); q4.setFromRotationMatrix(m4.makeBasis(V3(a[1], 0, -a[0]), ARR, V3(a[0], 0, a[1]))); pon('san_pared', P0.clone(), q4, 1.1 + Math.random() * .8, .8 + Math.random() * .3); break; }
}
/** Charco que va creciendo debajo del cuerpo. */
export function charco(g, f = 1) { const c = { g, t: J.t, f, i: -1, x: 0, z: 0 }; charcos.push(c); if (charcos.length > 24) charcos.shift(); return c; }
export function mueveSangre(dt) {
  for (const c of charcos) { const k = J.t - c.t; if (k < .9 || c.fin) continue; if (c.i < 0) { c.x = c.g.x; c.z = c.g.z; c.y = c.g.y; c.yaw = Math.random() * 6; c.i = capa('san_charco').k; } const e = (1 - Math.exp(-(k - .9) / 5)) * 2.5 * c.f; const o = capa('san_charco'), p = piso(c.x, c.z, c.y, c.yaw); if (o.k <= c.i) pon('san_charco', p, q4, e); else if (o.k - c.i <= CUPO.san_charco) { o.setMatrixAt(c.i % CUPO.san_charco, m4.compose(p, q4, E.set(e, 1, e))); o.instanceMatrix.needsUpdate = true; } c.r = e * .5; if (k > 22) c.fin = true; }
  for (const v of vehs) { if (v.off || v.cl !== 'coche' || !v.v || Math.abs(v.v) < 1) continue; if (!v.san) { for (const c of charcos) if (c.r && Math.abs(c.x - v.x) + Math.abs(c.z - v.z) < 3) { v.san = 11; v.sd = 0; break; } } else { v.sd += Math.abs(v.v) * dt; if (v.sd > 1.25) { v.sd = 0; v.san--; const C = Math.cos(v.yaw), S_ = -Math.sin(v.yaw); for (const l of [-.72, .72]) { const p = piso(v.x - C * v.d.l * .6 - S_ * l, v.z - S_ * v.d.l * .6 + C * l, v.y, v.yaw); pon('san_llanta', p, q4, 1, .5 + v.san * .05); } } } }
}
export const limpia = () => { for (const n in I) { I[n].count = I[n].k = 0; } charcos.length = 0; };
