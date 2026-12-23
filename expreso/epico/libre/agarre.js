// Las dos manos en el arma: hombro, codo y puño se acomodan solos para que el cañón apunte de verdad a donde se mira.
import { THREE, V3, clamp, hacia } from '../motor.js';
/** der e izq: dónde va cada mano en el arma (metros desde la empuñadura). copa: la izquierda sostiene por abajo. */
export const MANOS = {
  pistola: { der: [-.02, -.035], izq: [-.008, -.05] }, revolver: { der: [-.028, -.03], izq: [-.014, -.045] }, sub: { der: [-.012, -.012], izq: [.21, .03], copa: 1, d: .33 }, escopeta: { der: [-.088, .03], izq: [.325, .012], copa: 1, d: .34 },
  fusil: { der: [-.016, -.014], izq: [.2, .012], d: .33 }, preciso: { der: [-.026, -.01], izq: [.27, .02], copa: 1, d: .34 }, lanza: { der: [-.012, -.01], izq: [.226, .0], d: .24, y: -.03, x: .17 },
};
const F = V3(), U = V3(), D = V3(), X = V3(), Y = V3(), Z = V3(), T = V3(), S = V3(), E = V3(), A = V3(), B = V3(), PO = V3(), GP = V3(), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), QG = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), QP = new THREE.Quaternion(), ES = V3();
const base = (o, x, y, z) => o.setFromRotationMatrix(M4.makeBasis(x, y, z));
/** Lleva un brazo hasta T. s: 1 derecho, -1 izquierdo. pa: hacia dónde mira el pulgar o, si es copa, la palma. */
function brazo(p, s, e, copa, pa, t) {
  const b = s > 0 ? p.brazoD : p.brazoI, a = s > 0 ? p.anteD : p.anteI, l1 = a.position.length() * e; A.set(.02, -.314, -s * .016); const l2 = A.length() * e; b.getWorldPosition(S);
  D.copy(T).sub(S); let d = D.length(); D.divideScalar(d); d = clamp(d, Math.abs(l1 - l2) + .02, l1 + l2 - .004); const c = clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1); PO.copy(U).multiplyScalar(-1).addScaledVector(F, s * .55).addScaledVector(D, 0); PO.addScaledVector(D, -PO.dot(D)).normalize(); E.copy(S).addScaledVector(D, c * l1).addScaledVector(PO, Math.sqrt(1 - c * c) * l1);
  Y.copy(S).sub(E).normalize(); X.copy(D).addScaledVector(Y, -D.dot(Y)).normalize(); Z.crossVectors(X, Y); base(Q, X, Y, Z); B.copy(a.position).normalize().applyQuaternion(Q); Q.premultiply(Q2.setFromUnitVectors(B, Y.multiplyScalar(-1))); b.parent.getWorldQuaternion(QP); b.quaternion.slerp(Q2.copy(QP).invert().multiply(Q), t); b.updateWorldMatrix(false, true);
  a.getWorldPosition(E); D.copy(T).sub(E).normalize(); Y.copy(D).multiplyScalar(-1); if (copa) { Z.copy(pa).multiplyScalar(-s).addScaledVector(Y, s * pa.dot(Y)).normalize(); X.crossVectors(Y, Z); } else { X.copy(pa).addScaledVector(Y, -pa.dot(Y)).normalize(); Z.crossVectors(X, Y); } base(Q, X, Y, Z); B.copy(A).normalize().applyQuaternion(Q); Q.premultiply(Q2.setFromUnitVectors(B, D)); b.getWorldQuaternion(QP); a.quaternion.slerp(Q2.copy(QP).invert().multiply(Q), t); a.updateWorldMatrix(false, true);
}
/** Se llama al final de cada animación de quien trae un arma. q: persona, o: arma, n: cuál. */
export function agarra(q, o, n, dt) {
  const m = MANOS[n], rec = q.pose === 'recarga', on = m && (q.pose === 'apunta' || rec) && !q.rag; if (!on) { if (q.ag) { q.ag = 0; o.position.set(.02, -.314, .012); o.rotation.set(0, 0, -Math.PI / 2); o.scale.setScalar(1.06); for (const k of ['brazoD', 'brazoI', 'anteD', 'anteI']) q.p[k].rotation.set(0, 0, .5); } return; }
  q.ag = Math.min(1, (q.ag || 0) + dt * 5); const t = 1 - Math.exp(-(10 + q.ag * 40) * dt), e = q.g.scale.x, u = rec ? q.uRec || 0 : 0, s = rec ? Math.min(1, Math.sin(clamp(u, 0, 1) * Math.PI) * 2.6) : 0, re = q.retro || 0, larga = !!m.d; q.sR = hacia(q.sR || 0, s, 16, dt); const w = q.sR, pi = (q.alza || 0) + re * (larga ? .5 : 1.1) + w * .42, y = q.yaw + w * .18;
  q.g.updateWorldMatrix(false, true); X.set(Math.cos(y) * Math.cos(pi), Math.sin(pi), -Math.sin(y) * Math.cos(pi)); F.set(Math.sin(y), 0, Math.cos(y)); U.crossVectors(F, X); const dir = GP.copy(X); base(QG, X, U, F); const ho = q.g.position;
  const k = larga ? m.d : .47, alt = (larga ? 1.425 + (m.y || 0) : 1.47) + (q.m.position.y - .84), lat = larga ? m.x || .115 : .035; ES.copy(dir).multiplyScalar((k - re * .35 - w * (larga ? .02 : .14)) * e).addScaledVector(F, lat * e); ES.x += ho.x; ES.z += ho.z; ES.y += ho.y + (alt - w * .13) * e; const g = ES.clone(), es = 1.06 * e;
  T.set(m.der[0] * es, m.der[1] * es, 0).applyQuaternion(QG).add(g); brazo(q.p, 1, e, 0, U, t);
  const ci = !rec ? 0 : n === 'escopeta' ? .5 + .5 * Math.cos(u * 34) : u < .12 ? 0 : u < .4 ? 1 : clamp((.56 - u) / .16), car = rec && u > .1 && u < .84; T.set((car ? (n === 'escopeta' || n === 'lanza' ? .06 : larga || n === 'sub' ? .11 : -.02) : m.izq[0] + (q.bomba || 0)) * es, (car ? (larga ? -.09 : -.12) : m.izq[1]) * es, larga ? 0 : -.012 * e).applyQuaternion(QG).add(g); if (ci) { q.p.torso.getWorldPosition(B); B.y += .12 * e; B.addScaledVector(F, -.2 * e); B.x += Math.cos(q.yaw) * .16 * e; B.z -= Math.sin(q.yaw) * .16 * e; T.lerp(B, ci); } brazo(q.p, -1, e, !!m.copa || car, m.copa || car ? U : U, t);
  o.parent.updateWorldMatrix(true, false); M4.copy(o.parent.matrixWorld).invert().multiply(new THREE.Matrix4().compose(g, QG, B.setScalar(es))); M4.decompose(o.position, o.quaternion, o.scale); q.q.puno.set(1, m.copa || car ? .38 : 1);
}
