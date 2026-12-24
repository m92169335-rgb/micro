// Alguien que camina contigo: sigue tu rastro, espera, se esconde cuando te agachas y no se queda atras.
import { Vector3 } from 'three';
const ang = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
export class Companero {
  constructor(t, e) { this.t = t; this.e = e; e.r = .3; this.rastro = []; this.modo = 'sigue'; this.lado = 1; this.cerca = 2.2; }
  sigue() { this.modo = 'sigue'; this.rastro = []; }
  espera(clip = 'quieto') { this.modo = 'espera'; this.clip = clip; }
  /** Va a un punto; promesa al llegar. */
  va(x, z, anim = 'caminar', max = 14) { this.modo = 'va'; this.meta = [x, z, anim, max]; return new Promise(f => { this.fin = f; }); }
  mira(x, z) { this.vista = [x, z]; }
  aqui(dist = 3) { const J = this.t.jug, m = this.t.mundo, P = new Vector3(J.pos.x - Math.sin(J.yaw) * dist, J.pos.y, J.pos.z - Math.cos(J.yaw) * dist); m.resolver(P, .32); let h = m.altura(P.x, P.z, J.pos.y + .3); if (Math.abs(h - J.pos.y) > 1) { P.x = J.pos.x; P.z = J.pos.z; h = J.pos.y; } this.e.x = P.x; this.e.z = P.z; this.e.y = h; this.rastro = []; }
  actualizar(dt) {
    if (this.montado) return;
    const { t, e } = this, J = t.jug, p = J.pos, D = Math.hypot(p.x - e.x, p.z - e.z), R = this.rastro; if (this.modo === 'va') { const [x, z, a] = this.meta; if (t.lleva(e, x, z, dt, a) || (this.meta[3] -= dt) < 0) { this.modo = 'espera'; this.clip = 'quieto'; const f = this.fin; this.fin = null; f?.(); } return; }
    if (this.modo === 'espera') { e.v = 0; t.clip(e, this.clip, .5); const m = this.vista || [p.x, p.z]; if (this.clip !== 'piso' && this.clip !== 'sentado') e.yaw += ang(e.yaw, Math.atan2(m[0] - e.x, m[1] - e.z)) * (1 - Math.exp(-dt * 3)); return; }
    const f = t.foco; if (f && f !== e && (t.dicho || t.menu) && J.v < .4 && D < 9) { // se hace a un lado para dejar ver la platica
      const a = Math.atan2(f.x - p.x, f.z - p.z), q = t.pl?.q, s = q ? Math.sign((q.x - p.x) * Math.cos(a) - (q.z - p.z) * Math.sin(a)) || 1 : 1, m = new Vector3(p.x - Math.sin(a) * .9 - Math.cos(a) * s * 1.25, p.y, p.z - Math.cos(a) * .9 + Math.sin(a) * s * 1.25); t.mundo.resolver(m, .35); if (t.lleva(e, m.x, m.z, dt, 'caminar')) { e.yaw += ang(e.yaw, Math.atan2(f.x - e.x, f.z - e.z)) * (1 - Math.exp(-dt * 4)); t.clip(e, 'escucha', .5); } e.y += (t.mundo.altura(e.x, e.z, p.y + .5) - e.y) * (1 - Math.exp(-dt * 10)); return; }
    const u = R.at(-1); if (!u || Math.hypot(u[0] - p.x, u[2] - p.z) > .7) { if (J.enTierra) R.push([p.x, p.y, p.z]); if (R.length > 160) R.shift(); }
    if (J.enTierra && (D > 34 || Math.abs(p.y - e.y) > 7 || this.atora > 4)) { this.aqui(6); this.atora = 0; return; }
    if (D < this.cerca + (e.v > .3 ? 0 : .9) && Math.abs(p.y - e.y) < 1.2) { R.splice(0, Math.max(0, R.length - 2)); e.v = 0; t.clip(e, J.agachado ? 'sigilo' : this.t.vida.t % 17 < 5 ? 'mira' : 'quieto', .4); e.yaw += ang(e.yaw, Math.atan2(p.x - e.x, p.z - e.z)) * (1 - Math.exp(-dt * 2)); this.atora = 0; return; }
    while (R.length > 1 && Math.hypot(R[0][0] - e.x, R[0][2] - e.z) < .9) R.shift(); const m = R[0] || [p.x, p.y, p.z], a = J.agachado && D < 7 ? 'sigilo' : D > 7 ? 'correr' : D > 4 || J.v > 2.5 ? 'trota' : 'caminar', x = e.x, z = e.z; t.lleva(e, m[0], m[2], dt, a, D > 12 ? 7.2 : D > 7 ? 5.4 : undefined); e.y += (t.mundo.altura(e.x, e.z, Math.max(e.y, m[1]) + .3) - e.y) * (1 - Math.exp(-dt * 10)); if (Math.hypot(e.x - x, e.z - z) < .004) this.atora = (this.atora || 0) + dt; else this.atora = 0;
  }
}
/** Una garganta que lleva 200 anos sin usarse; con el tiempo se aclara (n de 0 a 1). l = [[hz, hz, segundos]...] */
export function garganta(son, l, n = 0) { let x = .02; for (const [a, b, d] of l) { son.ruido(x, d, 640, 1.6, .075 * (1 - n * .7), 'bandpass', .5, 420); for (let q = 0; q < d; q += .045) { const f = a + (b - a) * q / d; if (Math.random() < .86 + n * .14) { son.tono(x + q, .075, f * (1 + (Math.random() - .5) * .1 * (1 - n)), .08, 'sawtooth', .35, .006); son.tono(x + q, .07, f * 5.6, .016, 'triangle', .4, .008); } } x += d + .06; } }
export const dice = (son, texto, n) => garganta(son, texto.split(/[\s…]+/).filter(Boolean).slice(0, 9).map(w => { const a = 88 + Math.random() * 26; return [a, a * (.8 + Math.random() * .3), Math.min(.5, .1 + w.length * .035)]; }), n);
