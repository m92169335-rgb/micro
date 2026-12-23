// Armas con mecanismo: corredera, cargador, casquillos, retroceso, recarga por pasos y mira telescópica.
import { J, M, S } from '../juego.js'; import { THREE, V3, clamp, hacia, escena, suelo } from '../motor.js'; import { echa } from '../humo.js';
/** co: recorrido de la corredera. bom: se carga a mano después de cada tiro. sal: por dónde sale el casquillo. pat: patada en radianes. */
export const MEC = {
  pistola: { co: -.04, sal: [.036, .066], pat: .013 }, revolver: { gira: 1, pat: .034 }, sub: { co: -.05, sal: [0, .066], pat: .0065 },
  escopeta: { co: -.085, bom: [.16, .5], sal: [.055, .062], cart: 1, pat: .036, snd: 'r_bomba' }, fusil: { co: -.045, sal: [.045, .078], pat: .0095 },
  preciso: { co: -.075, bom: [.3, .85], sal: [.035, .084], pat: .05, snd: 'r_cierra', perno: 1 }, lanza: { pat: .04 },
};
const R = { t: 9, a: null, o: null, c: null, m: null, giro: 0, bala: null }, K = V3(), QG = new THREE.Quaternion();
const cas = [], MAX = [6, 14, 22][M.calidad.n] || 12;
/** Prepara las piezas que se mueven del arma en la mano. */
export function toma(o, n) { R.a = MEC[n] || null; R.n = n; R.o = o; R.t = 9; R.c = o?.getObjectByName('w_' + n + '_c') || null; R.m = o?.getObjectByName('w_' + n + '_m') || null; if (R.c) R.c0 = R.c.position.clone(); if (R.m) R.m0 = R.m.position.clone(); R.giro = 0; }
function sueltaPieza(n, x, y, z, v, esc = 1, vida = 5, son = 'r_cae') { if (cas.length >= MAX) escena.remove(cas.shift().o); const o = M.nuevo(n); o.scale.setScalar(esc); o.position.set(x, y, z); o.rotation.set(Math.random() * 6, Math.random() * 6, 0); o.visible = true; escena.add(o); cas.push({ o, v, w: 9 + Math.random() * 16, t: 0, vida, son, r: 0 }); }
function casquillo() { const a = R.a; if (!a?.sal || !R.o || J.dentro) return; K.set(a.sal[0], a.sal[1], -.02).applyMatrix4(R.o.matrixWorld); const y = J.yaw, l = 1.5 + Math.random(), at = -.3 - Math.random() * .4; sueltaPieza(a.cart ? 'w_cartucho' : 'w_casquillo', K.x, K.y, K.z, V3(Math.sin(y) * l + Math.cos(y) * at, 1.7 + Math.random(), Math.cos(y) * l - Math.sin(y) * at), 1.25); }
/** Un tiro: mueve el mecanismo, patea la vista y saca fuego. b es la boca y d la dirección. */
export function tiroMec(b, d) { const a = R.a; if (!a) return; R.t = 0; R.saco = false; if (!a.bom && a.sal) { casquillo(); R.saco = true; } if (a.gira) R.giro += Math.PI / 3; J.cp -= a.pat; J.sube = Math.min(.16, (J.sube || 0) + a.pat); J.cy += (Math.random() - .5) * a.pat * .7;
  const g = R.n === 'escopeta' || R.n === 'preciso' || R.n === 'lanza' ? 1.5 : R.n === 'revolver' ? 1.25 : 1; for (let i = 0; i < 3; i++) echa(b.x + d.x * i * .1 * g, b.y + d.y * i * .1 * g, b.z + d.z * i * .1 * g, d.x * 2, d.y * 2, d.z * 2, (.2 - i * .045) * g, 1.5, .05, 1, i ? [1, .55, .2] : [1, .9, .6], 0, true); echa(b.x, b.y, b.z, d.x * 1.6, .4, d.z * 1.6, .1 * g, 1.6, .7, .2, [.72, .72, .74], -.4); }
const PASOS = { n: [[.08, 'r_saca'], [.55, 'r_mete'], [.84, 'r_cierra']], escopeta: [[.1, 'r_cartucho'], [.28, 'r_cartucho'], [.46, 'r_cartucho'], [.64, 'r_cartucho'], [.82, 'r_bomba']], revolver: [[.06, 'r_saca'], [.3, 'r_cartucho'], [.5, 'r_cartucho'], [.85, 'r_cierra']], lanza: [[.5, 'r_mete'], [.85, 'r_cierra']] };
let rk = 0;
/** Cada cuadro. u: avance de la recarga (0 a 1) o -1. vacia: sin balas, la corredera queda atrás. */
export function mueveMec(dt, u, vacia, lleno) {
  R.t += dt; const a = R.a; if (J.sube > 0) { const k = J.sube * (1 - Math.exp(-7 * dt)); J.sube -= k; J.cp += k * .75; }
  if (a) { let k = 0; if (a.bom) { const [t0, t1] = a.bom; if (R.t > t0 && R.t < t1) { k = Math.sin((R.t - t0) / (t1 - t0) * Math.PI); if (!R.son) { R.son = 1; S.tiro(a.snd, null, .8); } if (k > .85 && !R.saco) { casquillo(); R.saco = true; } } else if (R.t <= t0) R.son = 0; } else k = clamp(1 - R.t / .075); if (vacia && !a.bom && u < .84) k = 1; if (u > .8 && u < .95) k = Math.max(k, Math.sin((u - .8) / .15 * Math.PI)); R.k = k; J.heroe.bomba = R.n === 'escopeta' ? a.co * k : 0;
    if (R.c) { if (a.gira) { R.c.rotation.x = hacia(R.c.rotation.x, R.giro, 22, dt); R.c.position.y = R.c0.y; R.c.position.z = R.c0.z + (u >= 0 ? -.03 * Math.min(1, Math.sin(clamp(u, 0, 1) * Math.PI) * 3) : 0); } else { R.c.position.x = R.c0.x + a.co * k; if (a.perno) R.c.rotation.x = 0; } }
    if (R.m) { if (R.n === 'lanza') R.m.visible = u >= 0 ? u > .5 : lleno; else { const baja = u < 0 ? 0 : u < .1 ? u / .1 : u < .42 ? 2 : clamp((.56 - u) / .14); R.m.visible = baja < 1.5; R.m.position.copy(R.m0); R.m.position.y -= Math.min(1, baja) * .13; } } }
  if (u >= 0) { const L = PASOS[R.n] || PASOS.n; while (rk < L.length && u >= L[rk][0]) { S.tiro(L[rk][1], null, .75); if (!rk && R.m && R.n !== 'lanza' && R.o && !J.dentro) { K.set(.02, -.06, 0).applyMatrix4(R.o.matrixWorld); sueltaCargador(K); } rk++; } } else rk = 0;
  for (let i = cas.length - 1; i >= 0; i--) { const c = cas[i], p = c.o.position; c.t += dt; if (c.t > c.vida) { escena.remove(c.o); cas.splice(i, 1); continue; } if (c.fin) continue; c.v.y -= 9.8 * dt; p.addScaledVector(c.v, dt); c.o.rotation.x += c.w * dt; c.o.rotation.z += c.w * .7 * dt; const y = suelo(p.x, p.z, p.y + .5) + .012; if (p.y < y) { p.y = y; if (!c.r && c.son) S.tiro(c.son, p, .5, .9 + Math.random() * .25); c.r++; if (c.r > 2 || c.v.y > -.6) { c.fin = 1; c.o.rotation.set(0, Math.random() * 6, 0); } else { c.v.y *= -.36; c.v.x *= .5; c.v.z *= .5; c.w *= .6; } } }
}
function sueltaCargador(p) { const m = R.m.clone(true); m.visible = true; if (cas.length >= MAX) escena.remove(cas.shift().o); m.position.copy(p); escena.add(m); cas.push({ o: m, v: V3(0, -.4, 0), w: 3, t: 0, vida: 7, son: 'r_mete', r: 0 }); }
