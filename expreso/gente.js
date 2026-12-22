// Personas y animales: piezas articuladas que se animan por código.
import { FR, THREE, escena, modelo, mat, clamp, lerp, hacia, V3 } from './nucleo.js';
import { mergeGeometries } from './lib/extras.js';
const [mg, mp, mv, mf] = await Promise.all([modelo('gente'), modelo('perro'), modelo(FR ? 'fr_oveja' : 'vaca'), FR ? modelo('fr_gente') : null]);
// Una sola malla por articulación: menos trabajo para el celular.
const otros = []; const junta = m => { const L = []; m.traverse(o => { if (o.isGroup && o.children.some(c => c.isMesh)) L.push(o); }); for (const o of L) { const h = o.children.filter(c => c.isMesh && !c.name); if (h.length < 2) continue; const g = mergeGeometries(h.map(c => c.geometry)); if (!g) continue; h.forEach(c => o.remove(c)); const q = new THREE.Mesh(g, mat(m === mg || m === mf || otros.includes(m) ? 'tela' : 'pelo')); q.castShadow = q.receiveShadow = true; o.add(q); } }; [mg, mp, mv, mf].filter(Boolean).forEach(junta);
export const NOM = { anselmo: 'Anselmo', elsa: 'Elsa', bruno: 'Bruno', nico: 'Nico', matteo: 'Matteo', vecina: 'Heidi', heroe: 'Tú', carta: 'Abuelo Tomás', colette: 'Colette', camille: 'Camille', emile: 'Émile', lucie: 'Lucie', margot: 'Margot', jacques: 'Jacques' };
export class Persona {
  static suma(m) { otros.push(m); junta(m); }
  constructor(n, esc = 1) { this.n = n; this.g = new THREE.Group(); this.m = (mg.getObjectByName(n) || mf?.getObjectByName(n) || otros.map(o => o.getObjectByName(n)).find(Boolean)).clone(true); this.g.add(this.m); this.g.scale.setScalar(esc); escena.add(this.g); const f = k => this.m.getObjectByName(n + '_' + k); this.p = Object.fromEntries(['torso', 'cabeza', 'brazoD', 'brazoI', 'anteD', 'anteI', 'piernaD', 'piernaI', 'pantD', 'pantI'].map(k => [k, f(k)])); this.f = Math.random() * 6; this.k = 0; this.yaw = 0; this.pose = null; this.mira = null; this.w = 0; this.falda = ['elsa', 'vecina', 'colette', 'lucie', 'margot', 'rosa'].includes(n); }
  pon(x, y, z, yaw) { this.g.position.set(x, y, z); if (yaw !== undefined) { this.yaw = yaw; this.g.rotation.y = yaw; } return this; }
  anima(dt, v = 0) {
    const p = this.p, c = clamp(v / 1.5), r = clamp((v - 2.2) / 2.6); this.k = hacia(this.k, c, 10, dt); this.f += dt * (v > .05 ? 3.2 + v * 1.75 : 0); this.w += dt; const w = this.w, a = Math.sin(this.f), b = Math.cos(this.f), k = this.k, A = (.52 + r * .4) * k * (this.falda ? .5 : 1), res = Math.sin(w * 1.7 + this.g.id);
    const pose = this.pose, L = (o, x, y, z, q = 12) => { o.rotation.x = hacia(o.rotation.x, x, q, dt); o.rotation.y = hacia(o.rotation.y, y, q, dt); o.rotation.z = hacia(o.rotation.z, z, q, dt); }, q = k > .3 ? 40 : 10;
    if (pose === 'sentado') { this.m.position.y = .84; for (const l of 'DI') { L(p['pierna' + l], 0, 0, 1.45); L(p['pant' + l], 0, 0, -1.4); } L(p.brazoD, -.1, 0, .5); L(p.brazoI, .1, 0, .5); L(p.anteD, 0, 0, .9); L(p.anteI, 0, 0, .9); L(p.torso, res * .01, 0, -.03); }
    else {
      this.m.position.y = .84 + (Math.abs(b) * .05 - .02) * k * (1 + r) + res * .003; L(p.piernaD, 0, 0, a * A, q); L(p.piernaI, 0, 0, -a * A, q); L(p.pantD, 0, 0, -Math.max(0, -b) * (.9 + r * .8) * k, q); L(p.pantI, 0, 0, -Math.max(0, b) * (.9 + r * .8) * k, q);
      L(p.torso, 0, a * .1 * k, -.04 * k - .16 * r + res * .008, q);
      if (pose === 'cava') { const c2 = Math.sin(w * 11); L(p.torso, 0, 0, -.75); L(p.brazoD, 0, 0, 1.1 + c2 * .5, 30); L(p.brazoI, 0, 0, 1.1 - c2 * .5, 30); L(p.anteD, 0, 0, .4); L(p.anteI, 0, 0, .4); }
      else if (pose === 'saluda') { L(p.brazoD, -2.6 + Math.sin(w * 9) * .25, 0, .2); L(p.anteD, -.2, 0, .3); L(p.brazoI, .08, 0, 0); L(p.anteI, 0, 0, .15); }
      else if (pose === 'toca') { L(p.brazoD, -.25, .3 + Math.sin(w * 3.2) * .16, .75); L(p.brazoI, .25, -.3 - Math.sin(w * 3.2) * .16, .75); L(p.anteD, 0, .5, 1.1); L(p.anteI, 0, -.5, 1.1); }
      else if (pose === 'abraza') { L(p.brazoD, 0, .5, 1.35); L(p.brazoI, 0, -.5, 1.35); L(p.anteD, 0, .9, .4); L(p.anteI, 0, -.9, .4); }
      else { L(p.brazoD, -.07, 0, -a * A * .9, q); L(p.brazoI, .07, 0, a * A * .9, q); L(p.anteD, 0, 0, .18 + r * 1.1 * k + .1 * k, q); L(p.anteI, 0, 0, .18 + r * 1.1 * k + .1 * k, q); }
    }
    let my = Math.sin(w * .5 + this.g.id) * .18, mz = 0; if (this.mira) { const d = V3().copy(this.mira).sub(this.g.position); let y = Math.atan2(-d.z, d.x) - this.yaw; y = Math.atan2(Math.sin(y), Math.cos(y)); my = clamp(y, -1, 1); mz = clamp(Math.atan2(d.y, Math.hypot(d.x, d.z)), -.4, .4); }
    L(p.cabeza, 0, my, mz + res * .01, 5); this.g.rotation.y = this.yaw;
  }
  gira(x, z, dt, k = 8) { const y = Math.atan2(-(z - this.g.position.z), x - this.g.position.x); this.yaw += Math.atan2(Math.sin(y - this.yaw), Math.cos(y - this.yaw)) * (1 - Math.exp(-k * dt)); }
}
export class Bicho {
  constructor(tipo) { this.t = tipo; const m = tipo === 'perro' ? mp : mv; this.g = new THREE.Group(); this.m = m.clone(true); this.g.add(this.m); escena.add(this.g); const f = k => this.m.getObjectByName(tipo + '_' + k); this.cab = f('cabeza'); this.cola = f('cola'); this.pat = ['DI', 'DD', 'TI', 'TD'].map(f); this.f = 0; this.w = Math.random() * 9; this.yaw = 0; this.feliz = 0; this.pose = null; this.cuerpo = this.m.getObjectByName(tipo); this.y0 = this.cuerpo.position.y; }
  anima(dt, v = 0) {
    this.w += dt; this.f += dt * (v > .05 ? 4 + v * 2.2 : 0); const a = Math.sin(this.f), k = clamp(v / 1.2), g = clamp((v - 3) / 3); this.g.rotation.y = this.yaw;
    if (this.t === 'perro') { const fs = [0, Math.PI, Math.PI, 0]; this.pat.forEach((p, i) => p.rotation.z = Math.sin(this.f + (g > .5 ? (i > 1 ? 2.4 : 0) + i * .3 : fs[i])) * (.5 + g * .35) * k); this.cola.rotation.y = Math.sin(this.w * (6 + this.feliz * 9)) * (.25 + .5 * this.feliz); this.cola.rotation.z = -.5 - .3 * this.feliz; this.cuerpo.position.y = this.y0 + Math.abs(a) * .05 * k * (1 + g); this.cuerpo.rotation.z = Math.sin(this.f * 1) * .05 * g; const h = this.pose === 'huele' ? -.7 + Math.sin(this.w * 9) * .08 : this.pose === 'ladra' ? .25 + Math.max(0, Math.sin(this.w * 7)) * .3 : Math.sin(this.w * .9) * .07; this.cab.rotation.z = hacia(this.cab.rotation.z, h, 10, dt); this.cab.rotation.y = Math.sin(this.w * .6) * .2; }
    else { this.cuerpo.position.y = this.y0 + Math.abs(a) * .03 * k; this.cuerpo.rotation.x = a * .025 * k; this.cab.rotation.z = Math.sin(this.w * .7) * .1 - .1 + a * .05 * k; this.cab.rotation.y = Math.sin(this.w * .4) * .3; }
  }
  gira(x, z, dt, k = 6) { const y = Math.atan2(-(z - this.g.position.z), x - this.g.position.x); this.yaw += Math.atan2(Math.sin(y - this.yaw), Math.cos(y - this.yaw)) * (1 - Math.exp(-k * dt)); }
}
