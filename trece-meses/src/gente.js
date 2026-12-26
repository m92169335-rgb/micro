// Personas articuladas: un esqueleto propio, movido por metas de manos y pies.
import * as THREE from 'three';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion();
// hueso: [padre, inicio, fin, radio]
const H = { cadera: [null, 'cadera', 'lomo', .11], lomo: ['cadera', 'lomo', 'pecho', .11], pecho: ['lomo', 'pecho', 'cuello', .13], cuello: ['pecho', 'cuello', 'cabeza', .05], cabeza: ['cuello', 'cabeza', 'alto', .08],
  brI: ['pecho', 'homI', 'codI', .045], anI: ['brI', 'codI', 'munI', .04], maI: ['anI', 'munI', null, .03], brD: ['pecho', 'homD', 'codD', .045], anD: ['brD', 'codD', 'munD', .04], maD: ['anD', 'munD', null, .03],
  muI: ['cadera', 'musI', 'rodI', .07], piI: ['muI', 'rodI', 'tobI', .05], peI: ['piI', 'tobI', 'pieI', .04], muD: ['cadera', 'musD', 'rodD', .07], piD: ['muD', 'rodD', 'tobD', .05], peD: ['piD', 'tobD', 'pieD', .04] };
const KEYS = Object.keys(H), cache = {};
function puntos(raw) { const P = {}; for (const k in raw) if (Array.isArray(raw[k])) P[k] = V(...raw[k]); P.alto = V(0, raw.alto + .2, P.cabeza.z); for (const s of ['I', 'D']) P['fin' + s] = P['mun' + s].clone().multiplyScalar(2).sub(P['cod' + s]).lerp(P['mun' + s], .3); return P; }
function pesos(geo, P, cabeza) {
  const p = geo.attributes.position, n = p.count, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), v = V(), seg = KEYS.map((k, i) => { const h = H[k], a = P[h[1]], b = h[2] ? P[h[2]] : P['fin' + k.at(-1)]; return { i, a, d: b.clone().sub(a), L: b.distanceToSquared(a), r: h[3], s: k.endsWith('I') && k !== 'cadera' ? -1 : k.endsWith('D') ? 1 : 0 }; }), t = V();
  for (let i = 0; i < n; i++) { v.fromBufferAttribute(p, i); if (cabeza && Math.abs(v.x) < .13) { const fr = Math.max(0, Math.min(1, (P.cabeza.z + .02 - v.z) / .09)), y0 = P.cuello.y + .035 - .035 * fr, q = Math.max(0, Math.min(1, (v.y - y0) / .05)); if (q > 0) { const k = q * q * (3 - 2 * q); si[i * 4] = 4; sw[i * 4] = k; si[i * 4 + 1] = 3; sw[i * 4 + 1] = 1 - k; continue; } }
    const w = seg.map(s => { if (s.s && v.x * s.s < -.015) return [s.i, 0]; const u = Math.max(0, Math.min(1, t.copy(v).sub(s.a).dot(s.d) / s.L)), d = Math.max(.008, t.copy(s.d).multiplyScalar(u).add(s.a).distanceTo(v) - s.r); return [s.i, 1 / d ** 4]; }).sort((a, b) => b[1] - a[1]).slice(0, 4), sum = w.reduce((a, b) => a + b[1], 0); w.forEach((x, k) => { si[i * 4 + k] = x[0]; sw[i * 4 + k] = x[1] / sum; }); }
  geo.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); geo.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
}
const X = V(), Y = V(), Z = V(), M = new THREE.Matrix4(), q0 = Q(), q1 = Q();
function base(dir, polo, out) { Y.copy(dir).normalize(); Z.copy(polo).addScaledVector(Y, -polo.dot(Y)); if (Z.lengthSq() < 1e-6) Z.set(0, 0, 1).addScaledVector(Y, -Y.z); Z.normalize(); X.crossVectors(Y, Z); return out.setFromRotationMatrix(M.makeBasis(X, Y, Z)); }
const A = { // posturas: c = cadera, pel/tor/cab = giros, mI/mD = manos, pI/pD = pies, polos de codo, arma = [x,y,z,rx,ry,rz]
  quieto: () => ({ c: [0, 0, 0], pel: [0, 0, 0], tor: [0, 0, 0], cab: [0, 0, 0], mI: [-.27, .86, -.05], mD: [.27, .86, -.05], pI: [-.12, 0, .02], pD: [.13, 0, -.02], arma: [.2, .9, -.1, 0, 0, 0], tI: 0, tD: 0 }),
};
A.arma_baja = () => ({ ...A.quieto(), arma: [.16, 1.02, -.24, -.55, .75, 0], tor: [-.06, -.1, 0], usa: 1 });
A.apunta = () => ({ ...A.quieto(), arma: [.115, 1.395, -.27, 0, 0, 0], tor: [-.10, -.18, 0], cab: [.0, .16, -.10], pI: [-.14, 0, -.22], pD: [.16, 0, .20], c: [0, -.05, 0], usa: 1 });
A.rodilla = () => ({ ...A.quieto(), c: [0, -.46, .02], pI: [-.14, 0, -.30], pD: [.13, .07, .40], tD: 1, tor: [-.22, -.1, 0], arma: [.13, .72, -.30, -.25, .5, 0], usa: 1 });
A.rodilla_apunta = () => ({ ...A.rodilla(), arma: [.115, .935, -.29, 0, 0, 0], tor: [-.10, -.18, 0], cab: [0, .16, -.1] });
A.agachado = () => ({ ...A.quieto(), c: [0, -.56, .10], pI: [-.16, 0, -.10], pD: [.16, 0, -.08], tor: [-.45, 0, 0], cab: [.35, 0, 0], mI: [-.12, .52, -.42], mD: [.12, .52, -.42] });
A.cubre = () => ({ ...A.agachado(), tor: [-.75, 0, 0], cab: [-.4, 0, 0], mI: [-.10, 1.02, -.32], mD: [.10, 1.02, -.32] });
A.sentado = () => ({ ...A.quieto(), c: [0, -.47, .06], pI: [-.12, 0, -.38], pD: [.13, 0, -.36], tor: [-.08, 0, 0], mI: [-.13, .60, -.32], mD: [.13, .60, -.32] });
A.tirado = () => ({ ...A.quieto(), c: [0, -.80, .1], pel: [1.50, 0, .12], tor: [-.05, .1, .1], cab: [.1, .5, 0], mI: [-.62, .10, .55], mD: [.45, .08, 1.05], pI: [-.24, .08, -.78], pD: [.30, .08, -.72], arma: [.7, .05, .3, 0, 1.3, 1.5], tI: .5, tD: .5 });
A.pecho_tierra = () => ({ ...A.quieto(), c: [0, -.78, .2], pel: [-1.42, 0, 0], tor: [.18, 0, 0], cab: [.9, 0, 0], arma: [.10, .26, -.72, 0, 0, 0], pI: [-.22, .05, 1.0], pD: [.24, .05, 1.0], tI: 1, tD: 1, usa: 1 });
A.manos_arriba = () => ({ ...A.quieto(), mI: [-.32, 1.55, -.22], mD: [.32, 1.55, -.22] });
A.brazos = () => ({ ...A.quieto(), mI: [.10, 1.16, -.23], mD: [-.10, 1.12, -.24], tor: [-.03, 0, 0] });
A.senala = () => ({ ...A.quieto(), mD: [.24, 1.38, -.56], tor: [0, .2, 0] });
A.habla = () => ({ ...A.quieto(), mI: [-.20, 1.08, -.30], mD: [.24, 1.16, -.33] });
A.saluda = () => ({ ...A.quieto(), mD: [.13, 1.62, -.14] });
A.anteojos = () => ({ ...A.quieto(), mI: [-.07, 1.55, -.2], mD: [.07, 1.55, -.2] });
A.pesca = () => ({ ...A.quieto(), tor: [-.35, 0, 0], mI: [-.12, .92, -.42], mD: [.14, .98, -.40], c: [0, -.05, .05] });
export const posturas = A;
export function preparaGente(gltf, datos, matFor) {
  const o = {}; gltf.scene.traverse(m => { if (m.isMesh) { const g = m.geometry; if (!m.matrixWorld.equals(new THREE.Matrix4())) { m.updateWorldMatrix(true, false); } o[m.name] = { g: desmpaca(m), n: m.name }; } });
  for (const t in datos) { const P = puntos(datos[t]); cache[t] = { P, k: datos[t].alto / 1.74, partes: [], lista() { this.lista = () => {}; for (const [s, mat] of [['_tela', 'tela'], ['_piel', 'piel'], ['_equipo', 'lona']]) { const x = o[t + s]; if (!x) continue; pesos(x.g, P, s === '_piel'); x.g.boundingSphere = new THREE.Sphere(V(0, .9, 0), 1.6); this.partes.push([x.g, matFor(mat)]); } } }; }
  for (const k in o) if (/^(gorro|fusil)/.test(k)) cache[k] = { g: o[k].g, m: matFor(k === 'gorro_nonla' ? 'paja' : k.startsWith('fusil') ? 'culata' : 'fierro') };
}
export function desmpaca(m) { // deja posiciones y normales en metros, sin la compresión
  m.updateWorldMatrix(true, false); const s = m.geometry, g = new THREE.BufferGeometry(), n = s.attributes.position.count, P = new Float32Array(n * 3), N = new Float32Array(n * 3), v = V(), nm = new THREE.Matrix3().getNormalMatrix(m.matrixWorld); for (let i = 0; i < n; i++) { v.fromBufferAttribute(s.attributes.position, i).applyMatrix4(m.matrixWorld).toArray(P, i * 3); v.fromBufferAttribute(s.attributes.normal, i).applyMatrix3(nm).normalize().toArray(N, i * 3); }
  g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); if (s.attributes.color) g.setAttribute('color', s.attributes.color); g.setIndex(s.index); return g;
}
const mezcla = (a, b, k) => { for (const c in b) if (Array.isArray(b[c])) for (let i = 0; i < b[c].length; i++) a[c][i] += (b[c][i] - a[c][i]) * k; else a[c] = (a[c] || 0) + ((b[c] || 0) - (a[c] || 0)) * k; if (!b.usa) a.usa = (a.usa || 0) * (1 - k); };
export class Persona {
  constructor(tipo, { gorro, arma, escala = 1, postura = 'quieto' } = {}) {
    const c = cache[tipo]; c.lista(); this.tipo = tipo; this.P = c.P; this.k = c.k; this.o = new THREE.Group(); this.o.scale.setScalar(escala); this.h = {}; this.fase = Math.random() * 6; this.vel = 0; this.postura = postura; this.mira = null; this.t = Math.random() * 9; this.rapidez = 7; this.retro = 0;
    const bones = KEYS.map(k => { const b = this.h[k] = new THREE.Bone(), d = H[k]; b.position.copy(this.P[d[1]]); if (d[0]) { b.position.sub(this.P[H[d[0]][1]]); this.h[d[0]].add(b); } else this.o.add(b); return b; });
    this.o.updateMatrixWorld(true); const inv = KEYS.map(k => { const p = this.P[H[k][1]]; return new THREE.Matrix4().makeTranslation(-p.x, -p.y, -p.z); }), sk = new THREE.Skeleton(bones, inv);
    for (const [g, m] of c.partes) { const s = new THREE.SkinnedMesh(g, m); s.boundingSphere = g.boundingSphere; s.castShadow = s.receiveShadow = true; this.o.add(s); s.bind(sk, new THREE.Matrix4()); }
    if (gorro) { const g = cache['gorro_' + gorro], m = new THREE.Mesh(g.g, g.m); m.castShadow = true; m.position.copy(this.P.gorro).sub(this.P.cabeza); if (gorro === 'nonla') m.position.y += .035; if (gorro === 'casco') m.position.y -= .022; m.rotation.x = gorro === 'nonla' ? -.12 : -.03; this.h.cabeza.add(m); this.gorro = m; }
    if (arma) { const g = cache['fusil_' + arma]; this.arma = new THREE.Mesh(g.g, g.m); this.arma.castShadow = true; this.o.add(this.arma); }
    this.a = JSON.parse(JSON.stringify(A[postura]())); this.pinta(0);
  }
  get x() { return this.o.position.x; } get z() { return this.o.position.z; }
  pon(p, seco) { this.postura = p; if (seco) { this.a = JSON.parse(JSON.stringify(A[p]())); } return this; }
  paso(dt, vel = 0) { // vel en m/s: camina sola con esa rapidez
    this.t += dt; this.vel += (vel - this.vel) * Math.min(1, dt * 8); const b = A[this.postura](); if (this.vel > .15) { const v = Math.min(1, this.vel / 1.4), run = Math.max(0, this.vel - 1.9) / 2; this.fase += dt * (3.4 + this.vel * 1.75); const s = Math.sin(this.fase), c = Math.cos(this.fase), L = Math.min(.42, .16 + this.vel * .11); b.pI = [-.10, Math.max(0, c) * (.09 + run * .16) * v, -s * L]; b.pD = [.10, Math.max(0, -c) * (.09 + run * .16) * v, s * L]; b.c = [b.c[0], Math.max(-.12, b.c[1] * .5) - .03 - run * .06 + Math.abs(c) * .035, b.c[2]]; b.tI = Math.max(0, s) * .5; b.tD = Math.max(0, -s) * .5; b.tor = [b.tor[0] - .08 - run * .18, b.tor[1] + s * .10, 0]; if (!b.usa) { b.mI = [-.25, .90 + run * .15, s * .24 - .06 - run * .15]; b.mD = [.25, .90 + run * .15, -s * .24 - .06 - run * .15]; } mezcla(this.a, b, Math.min(1, dt * 16)); } else mezcla(this.a, b, Math.min(1, dt * this.rapidez));
    this.retro *= Math.exp(-dt * 14); this.pinta(dt);
  }
  pinta() {
    const a = this.a, P = this.P, k = this.k, W = {}, h = this.h, br = this.postura === 'tirado' ? 0 : Math.sin(this.t * 1.7) * .012, pos = {}; const e = (r, o) => o.setFromEuler(new THREE.Euler(r[0], r[1], r[2], 'YXZ'));
    pos.cadera = V(a.c[0] * k, a.c[1] * k, a.c[2] * k).add(P.cadera); W.cadera = e(a.pel, Q()); h.cadera.position.copy(pos.cadera); h.cadera.quaternion.copy(W.cadera);
    const hijo = (n, pa, loc) => { h[n].quaternion.copy(loc); W[n] = W[pa].clone().multiply(loc); pos[n] = P[H[n][1]].clone().sub(P[H[pa][1]]).applyQuaternion(W[pa]).add(pos[pa]); };
    const mt = [a.tor[0] / 2 + br, a.tor[1] / 2, a.tor[2] / 2]; hijo('lomo', 'cadera', e(mt, Q())); hijo('pecho', 'lomo', e([a.tor[0] / 2, a.tor[1] / 2, a.tor[2] / 2], Q())); hijo('cuello', 'pecho', e([-a.tor[0] * .35 + a.cab[0] * .4, a.cab[1] * .4 - a.tor[1] * .4, 0], Q())); hijo('cabeza', 'cuello', e([-a.tor[0] * .35 + a.cab[0] * .6, a.cab[1] * .6 - a.tor[1] * .4, a.cab[2]], Q()));
    if (this.mira) { // voltea la cabeza hacia un punto del mundo
      const l = this.o.worldToLocal(this.mira.clone()).sub(pos.cabeza), y = THREE.MathUtils.clamp(Math.atan2(-l.x, -l.z), -1.1, 1.1), x = THREE.MathUtils.clamp(Math.atan2(l.y - .05, Math.hypot(l.x, l.z)), -.5, .5); this.my = (this.my || 0) + (y - (this.my || 0)) * .06; this.mx = (this.mx || 0) + (x - (this.mx || 0)) * .06; const g = Q().setFromEuler(new THREE.Euler(this.mx, this.my, 0, 'YXZ')), c = Q().setFromEuler(new THREE.Euler(this.mx * .3, this.my * .45, 0, 'YXZ')); h.cuello.quaternion.copy(W.pecho).invert().multiply(c); W.cuello.copy(c); W.cabeza.copy(g); h.cabeza.quaternion.copy(W.cuello).invert().multiply(g); }
    const manos = { I: V(...a.mI).multiplyScalar(k), D: V(...a.mD).multiplyScalar(k) }, u = a.usa || 0; if (this.arma) { const g = this.arma; g.position.set(a.arma[0] * k, a.arma[1] * k, a.arma[2] * k + this.retro * .05); g.rotation.set(a.arma[3] + this.retro * .05, a.arma[4], a.arma[5], 'YXZ'); if (u > .02) { const at = (x, y, z) => V(x, y, z).applyEuler(g.rotation).add(g.position); manos.D.lerp(at(.01, -.05, .115), u); manos.I.lerp(at(-.02, -.055, -.235), u); } }
    for (const s of ['I', 'D']) { const sg = s === 'I' ? -1 : 1; this.cadena('br' + s, 'an' + s, 'pecho', 'hom' + s, 'cod' + s, 'mun' + s, manos[s], V(sg * .55, -.55 - .2 * u, .65), V(0, 0, 1), W, pos); h['ma' + s].quaternion.identity();
      const pie = V(...a['p' + s]); pie.set(pie.x * k, pie.y * k + P['tob' + s].y, pie.z * k + P['tob' + s].z); const pel = V(sg * .18, 0, -1).applyQuaternion(W.cadera); if (this.postura === 'tirado') pel.set(sg * .3, 1, 0); if (this.postura === 'pecho_tierra') pel.set(sg * .4, -1, 0); this.cadena('mu' + s, 'pi' + s, 'cadera', 'mus' + s, 'rod' + s, 'tob' + s, pie, pel, V(0, 0, -1), W, pos);
      const f = Q().setFromEuler(new THREE.Euler(-(a['t' + s] || 0) * 1.1 + (this.postura === 'tirado' ? 1.2 : 0), 0, 0)); h['pe' + s].quaternion.copy(W['pi' + s]).invert().multiply(f); }
  }
  cadena(n1, n2, pa, j0, j1, j2, meta, polo, pr, W, pos) {
    const P = this.P, S = P[j0].clone().sub(P[H[pa][1]]).applyQuaternion(W[pa]).add(pos[pa]), L1 = P[j0].distanceTo(P[j1]), L2 = P[j1].distanceTo(P[j2]), d = meta.clone().sub(S), D = Math.min(d.length(), (L1 + L2) * .998); d.normalize(); const ca = THREE.MathUtils.clamp((L1 * L1 + D * D - L2 * L2) / (2 * L1 * D), -1, 1), al = Math.acos(ca), po = polo.clone().addScaledVector(d, -polo.dot(d)).normalize(), E = S.clone().addScaledVector(d, Math.cos(al) * L1).addScaledVector(po, Math.sin(al) * L1), T = S.clone().addScaledVector(d, D);
    const gira = (a, b, r0, r1) => base(b.clone().sub(a), polo, Q()).multiply(base(P[r1].clone().sub(P[r0]), pr, Q()).invert()); W[n1] = gira(S, E, j0, j1); W[n2] = gira(E, T, j1, j2); this.h[n1].quaternion.copy(W[pa]).invert().multiply(W[n1]); this.h[n2].quaternion.copy(W[n1]).invert().multiply(W[n2]);
  }
}
