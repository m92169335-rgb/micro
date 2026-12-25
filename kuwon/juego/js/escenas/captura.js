// La Camada: la ultima manana en la granja. Kiwi, el helicoptero y el viaje viendo la casa hacerse chiquita.
import * as THREE from 'three';
import { Vehiculo, suave, POZO_GRANJA } from '../trama.js';
import { aire } from '../cielo.js';
import { SURCOS } from './granja.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z), PISTA = [2, 30];
const ang = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
export default class {
  constructor(t) { this.t = t; this.f = 'manana'; this.r = 0; this.camada = []; this.tierra = []; this.golpes = 0; }
  async entrar() {
    const { t } = this, J = t.jug; await t.traer('libelula', 'cachorro', 'siembra'); const U = t.efe.mF.uniforms, corte = U.negro.value > .5;
    J.libre = true; if (corte) { t.zona.cielo.poner(8.2); J.mudar(t.mundo, 4.6, 8.2, Math.PI); t.fundir('blanco', 0, 0); t.fundir('negro', 0, 2); }
    // el huerto queda recien cosechado: solo la tierra, lista para volver a sembrar
    this.kiwi = t.vida.k; J.agua = Math.max(J.agua, .5); for (const [x, z] of SURCOS) { const e = t.actor('siembra', x, undefined, z, 0, { anima: false, r: 0, sinMancha: true }); e.clip = e.s.clips.crece; e.f = 1; this.tierra.push(e); }
    this.motor = null; t.objetivo('Disfruta la mañana'); t.pozo(POZO_GRANJA); this.guion();
  }
  /** Espera a que se cumpla algo, revisando cada cuadro de juego. */
  hasta(f, max = 1e9) { return new Promise(fin => { this.esp = { f, max, fin }; }); }

  // ---------- la historia, en orden
  async guion() {
    const { t } = this, J = t.jug, k = this.kiwi, son = t.son; await t.espera(6);
    // algo cambia
    this.f = 'viento'; this.viento = 1; t.vida.muda = true; t.puntos.length = 0; son.habla('perro'); if (k) k.orden = (e, dt) => { t.clip(e, 'quieto', .3); e.yaw += ang(e.yaw, Math.PI) * (1 - Math.exp(-dt * 4)); e.v = 0; }; t.calla(); t.objetivo('Kiwi oye algo'); t.decir('¿Qué pasa, Kiwi?', 2.4); await t.espera(2.8); t.decir('Los pájaros se callaron.', 2.6);
    this.heli = t.actor('libelula', 30, 190, -560, 0, { r: 0, sinMancha: true, fijo: ['vuela'] }); t.clip(this.heli, 'vuela', .01); this.motor = son.motor(41, 'sawtooth', 240); this.f = 'llega'; this.r = 0;
    this.curva = new THREE.CatmullRomCurve3([V(40, 215, -560), V(26, 120, -300), V(8, 56, -92), V(3, 36, -18), V(PISTA[0], 22, 20), V(PISTA[0], this.suelo + .02, PISTA[1])], false, 'centripetal');
    await t.espera(1.2); this.plano = { t: 0, dur: 18.6, tipo: 'mira' }; t.objetivo(''); await this.hasta(() => this.r >= 18); son.pega?.('punetazo'); J.sacude = .06; t.clip(this.heli, 'abierta', 1.4); t.decir('No esperaba visitas.', 2.2); await t.espera(1.5);
    // bajan seis
    for (let i = 0; i < 6; i++) { const [x, z] = this.#mundo((i % 2 ? .75 : -.75), 1 - i * .1), e = t.actor('cachorro', x, this.heli.y + 1.05, z, Math.PI, { r: 0, vuela: true }); e.i = i; e.sale = -i * .55; e.a = 0; this.camada.push(e); } this.f = 'rodean'; this.r = 0; t.objetivo('Aléjate de ellos'); son.motor && this.motor.tono(30);
    await this.hasta(() => this.cerrado); t.objetivo('Son demasiados'); t.decir('Seis. Todos iguales.', 2.6); await this.hasta(() => this.golpes >= 4, 11);
    // el general
    son.habla('perro'); t.calla(); J.libre = false; J.agachado = false; J.apunta = false; J.palo = null; this.f = 'general'; this.r = 0; J.rob.sentir('sorpresa'); const p = J.pos, h = [this.heli.x, this.heli.z - 6], d = Math.hypot(h[0] - p.x, h[1] - p.z) || 1; let ux = (h[0] - p.x) / d, uz = (h[1] - p.z) / d; if (d < 9) { ux = -Math.sin(J.giro); uz = -Math.cos(J.giro); }
    this.eje = [ux, uz]; this.trono = this.#limpio(p.x + ux * 3.1, p.z + uz * 3.1); this.eje = [this.trono[0] - p.x, this.trono[1] - p.z].map((v, _, a) => v / Math.hypot(...a)); J.meta = Math.atan2(this.eje[0], this.eje[1]); this.plano = { t: 0, dur: 1e9, tipo: 'hombro' }; t.objetivo('');
    if (k) { const de = this.#limpio(p.x - this.eje[0] * 5 + this.eje[1] * 5.2, p.z - this.eje[1] * 5 - this.eje[0] * 5.2); if (Math.hypot(k.x - p.x, k.z - p.z) > 9) { k.x = de[0]; k.z = de[1]; k.y = t.mundo.altura(k.x, k.z, 30); } const lado = [p.x + this.eje[1] * 2 + this.eje[0] * .6, p.z - this.eje[0] * 2 + this.eje[1] * .6]; let paso = 0; k.orden = (e, dt) => { if (!paso) { if (t.lleva(e, ...lado, dt, 'caminar', 1.5) || Math.hypot(e.x - lado[0], e.z - lado[1]) < .4) paso = 1; } else if (paso === 1) { if (t.lleva(e, ...this.trono, dt, 'caminar', 1.3)) paso = 2; } else { t.clip(e, 'sentado', .5); e.yaw += ang(e.yaw, Math.atan2(p.x - e.x, p.z - e.z)) * (1 - Math.exp(-dt * 3)); this.sentado = true; } }; }
    t.decir('¿Kiwi?', 2); await t.espera(2.6); t.decir('Atrás. No te acerques a ellos.', 2.8); await this.hasta(() => this.sentado, 11); await t.espera(1.1);
    this.reverencia = true; son.tono(0, 1.6, 55, .16, 'sine', 1, .1, 41); son.tono(.1, 2.4, 330, .02, 'triangle', 1.4, .5); await t.espera(1.7); this.plano = { t: 0, dur: 1e9, tipo: 'general' }; t.decir('General.', 2.8, 'La Camada'); son.habla('robot'); await t.espera(4.2);
    this.plano = { t: 0, dur: 1e9, tipo: 'cara' }; J.rob.sentir('triste'); t.decir('No. Ven. Vamos a casa.', 3.2); await t.espera(4.4); this.plano = { t: 0, dur: 1e9, tipo: 'general' }; await t.espera(2.6);
    t.decir('Unidad cero siete, dos mil veinticuatro. Apáguese.', 3, 'La Camada'); await t.espera(2.9); this.plano = { t: 0, dur: 1e9, tipo: 'cara' }; son.ruido(0, .25, 2600, 2, .16, 'bandpass', .6, 300); son.tono(0, 1.8, 420, .07, 'sawtooth', .8, .01, 38); J.sacude = .05; J.rob.hacer('agacharse', { fundido: .6 }); J.agachado = true; J.rob.manos('suelta'); await t.espera(.5); J.rob.sentir('apagado'); await t.fundir('negro', 1, 1.7); t.calla(); this.motor.nivel(0); await t.espera(1.4); this.#despega();
  }
  get suelo() { return this.t.mundo.terreno(...PISTA); }
  #mundo(x, z) { const e = this.heli, s = Math.sin(e.yaw), c = Math.cos(e.yaw); return [e.x + x * c + z * s, e.z - x * s + z * c]; }
  #limpio(x, z) { const p = { x, y: this.t.jug.pos.y, z }; this.t.mundo.resolver(p, .5); return [p.x, p.z]; }

  // ---------- el viaje: la casa se hace chiquita
  async #despega() {
    const { t } = this, J = t.jug, h = this.heli, k = this.kiwi; this.camada.splice(2).forEach(e => t.saca(e)); this.plano = null; t.camara = null; this.f = 'vuelo'; this.r = 0; this.viento = 1; h.x = PISTA[0]; h.z = PISTA[1]; h.y = this.suelo + .02; h.yaw = 0; t.clip(h, 'abierta_vuelo', .01);
    this.camada.forEach((e, i) => { e.vuela = true; e.r = 0; t.clip(e, 'quieto', .01); e.l = [i ? 1.02 : -1.02, 2.0]; }); this.v = new Vehiculo(t, h, { x: 1.35, z0: -3.45, z1: 3.3, y: 1.0, alto: 2.75 }, this.camada.map(e => [...e.l, .62])); this.v.sube(0, -1.1, Math.PI); J.agachado = true; J.pit = -.2; J.dist = 2.1; J.libre = true; J.agua = Math.min(J.agua, .35); J.humor = 'triste'; this.#carga();
    if (k) { k.x = 1.2; k.z = 14.5; k.y = t.mundo.terreno(1.2, 14.5); k.yaw = 0; k.orden = e => { t.clip(e, 'sentado', .2); e.v = 0; e.yaw = Math.atan2(h.x - e.x, h.z - e.z); }; }
    this.ruta = new THREE.CatmullRomCurve3([V(2, h.y, 30), V(2, h.y + 5, 30.5), V(2, h.y + 10, 38), V(1, h.y + 18, 66), V(-4, h.y + 30, 130), V(-16, h.y + 42, 235), V(-34, h.y + 56, 370), V(-55, h.y + 76, 540)], false, 'centripetal');
    this.motor.tono(41); this.motor.nivel(.10); t.fundir('negro', 0, 2.6); t.en(1.5, () => { J.rob.sentir('sorpresa'); }); t.en(3, () => { J.agachado = false; J.humor = 'triste'; }); const di = (s, x, d) => t.en(s, () => this.f === 'vuelo' && t.decir(x, d)); di(3.4, 'Mi casa.', 2.4); di(10, 'Kiwi no se movió. Ni siquiera ladró.', 4); di(19, 'Le enseñé a atrapar la pelota.', 3.2); di(27, 'Él me enseñó a dormir.', 3.2); di(37, 'Desde aquí todo cabe en una mano.', 3.6); await this.hasta(() => this.r > 48); await t.fundir('blanco', 1, 4.2); this.f = 'fin'; t.siguiente('prision');
  }
  #carga() { const h = this.heli; for (const e of this.camada) { [e.x, e.z] = this.#mundo(...e.l); e.y = h.y + 1.02; e.yaw = h.yaw + Math.PI; } }
  saltar() { if (this.f === 'vuelo' && this.r > 3 && this.r < 46) { this.t.calla(); this.t.relojes = this.t.relojes.filter(q => q.s < .1); this.r = 46; this.t.jug.agachado = false; } }

  actualizar(dt) {
    const { t } = this, J = t.jug, p = J.pos, h = this.heli; this.r += dt; if (this.esp) { const e = this.esp; e.max -= dt; if (e.max <= 0 || e.f()) { this.esp = null; e.fin(); } }
    if (this.f === 'manana') return; aire.uViento.value += (this.viento - aire.uViento.value) * (1 - Math.exp(-dt * 1.5));
    if (h && this.f !== 'vuelo') { if (this.f === 'llega') { const u = Math.min(1, this.r / 18), s = 1 - (1 - u) ** 2.1, q = this.curva.getPointAt(s), v = this.curva.getTangentAt(s), y = Math.atan2(v.x, v.z); h.x = q.x; h.y = q.y; h.z = q.z; h.yaw = (Math.abs(y) < 1.2 ? y : 0) * suave(1, .8, u); h.incl = -.10 * suave(1, .55, u) + .10 * suave(.55, .8, u) * suave(1, .9, u); h.lado = Math.sin(this.r * .9) * .03 * (1 - u); }
      const D = Math.hypot(h.x - p.x, h.y - p.y, h.z - p.z); this.motor.nivel((.17 / (1 + (D / 26) ** 1.4)) * (this.f === 'general' ? .35 : 1)); this.viento = 1 + 2.6 * suave(120, 20, D) * (this.f === 'llega' ? 1 : .35); }
    if (this.f === 'rodean') this.#rodean(dt); else if (this.f === 'general') this.#formacion(dt);
    if (this.f === 'vuelo' || this.f === 'fin') { const u = Math.min(1, this.r / 56), s = suave(0, 1, u * .5) * 2, a = this.ruta.getPointAt(Math.min(1, u ** 2.05)), v = this.ruta.getTangentAt(Math.min(1, u ** 2.05 + .001)); h.x = a.x; h.y = a.y; h.z = a.z; const Y = Math.atan2(v.x, Math.max(.4, v.z)); h.yaw += ang(h.yaw, Y) * (1 - Math.exp(-dt * .8)); this.v.arrastra(); this.#carga(); this.t.jug.sacude = Math.max(this.t.jug.sacude, .006); void s; }
    if (this.plano) this.#camara(dt);
  }
  /** Bajan por la rampa, corren y cierran un circulo que te sigue. Un golpe los aparta, pero regresan. */
  #rodean(dt) {
    const { t } = this, J = t.jug, p = J.pos, h = this.heli; let listos = 0; this.giro = (this.giro || 0) + dt * .16; const R = 4.7 - 1.0 * suave(6, 16, this.r);
    if (J.accion?.dado && J.accion !== this.gu) { this.gu = J.accion; const fx = Math.sin(J.giro), fz = Math.cos(J.giro); let m = null, md = 2.9; for (const e of this.camada) { if (e.sale !== null) continue; const x = e.x - p.x, z = e.z - p.z, d = Math.hypot(x, z); if (d < md && (x * fx + z * fz) / d > .45) { m = e; md = d; } } if (m) { this.golpes++; m.gol = .9; m.gx = fx; m.gz = fz; J.sacude = .05; t.son.pega(J.accion.n); if (this.golpes === 1) t.decir('Ni siquiera se quejan.', 2.4); } }
    for (const e of this.camada) {
      if (e.sale !== null) { e.sale += dt; if (e.sale < 0) { e.y = h.y + 1.02; continue; } const z = 1 - e.sale * 3.2, [x, Z] = this.#mundo(e.i % 2 ? .75 : -.75, z); e.x = x; e.z = Z; e.yaw = h.yaw + Math.PI; t.clip(e, 'caminar', .2); const S = t.mundo.terreno(x, Z); e.y = Math.max(S, h.y + 1.02 + Math.min(0, (z + 3.6) * .36)); e.incl = z < -3.4 && z > -6.4 ? -.36 : 0; if (z < -6.6) { e.sale = null; e.vuela = false; e.incl = 0; e.r = .55; e.y = S; } continue; }
      if (e.gol > 0) { e.gol -= dt; const v = 5 * Math.max(0, e.gol - .3); e.x += e.gx * v * dt; e.z += e.gz * v * dt; this.#choca(e); e.lado = .28 * Math.sin(Math.min(1, e.gol / .9) * Math.PI); t.clip(e, 'quieto', .15); continue; } e.lado = 0;
      const a = e.i / 6 * Math.PI * 2 + this.giro, x = p.x + Math.sin(a) * R, z = p.z + Math.cos(a) * R, d = Math.hypot(x - e.x, z - e.z); if (e.quieto ? d > 1.3 : d > .35) { e.quieto = false; t.lleva(e, x, z, dt, d > 2.4 || J.v > 2 ? 'correr' : 'caminar', d > 2.4 || J.v > 2 ? 8.6 : 1.5); this.#choca(e); } else { e.quieto = true; e.v = 0; t.clip(e, 'quieto', .35); e.yaw += ang(e.yaw, Math.atan2(p.x - e.x, p.z - e.z)) * (1 - Math.exp(-dt * 5)); } if (d < 2.6) listos++; }
    if (listos >= 5 && this.r > 6) this.cerrado = true; if (this.r > 32) this.cerrado = true;
  }
  #choca(e) { const q = { x: e.x, y: e.y, z: e.z }; this.t.mundo.resolver(q, .45); e.x = q.x; e.z = q.z; }
  /** Dos filas a los lados del camino; al sentarse Kiwi, todos bajan la cabeza. */
  #formacion(dt) { const { t } = this, p = t.jug.pos, [ux, uz] = this.eje; for (const e of this.camada) { e.r = 0; e.lado = 0; if (e.sale !== null) { e.sale = null; e.vuela = false; e.incl = 0; } const f = Math.floor(e.i / 2), s = e.i % 2 ? 1 : -1, L = 3.4 + f * 1.7, l = s * (1.9 + f * .35), [x, z] = this.#limpio(p.x + ux * L + uz * l, p.z + uz * L - ux * l), d = Math.hypot(x - e.x, z - e.z); if (d > .25 && !e.fila) t.lleva(e, x, z, dt, d > 3 ? 'correr' : 'caminar', d > 3 ? 5 : 1.8); else { e.fila = true; e.v = 0; const m = this.trono; e.yaw += ang(e.yaw, Math.atan2(m[0] - e.x, m[1] - e.z)) * (1 - Math.exp(-dt * 4)); t.clip(e, this.reverencia ? 'reverencia' : 'quieto', .9); } } }
  #camara(dt) {
    const P = this.plano, { t } = this, J = t.jug, p = J.pos, h = this.heli; P.t += dt; if (P.t > P.dur) { this.plano = null; t.camara = null; if (this.cc) this.cc = null; return; }
    const c = new THREE.Vector3(), m = new THREE.Vector3(), [ux, uz] = this.eje || [0, -1], L = [uz, -ux]; let fov = 0;
    if (P.tipo === 'mira') { const x = h.x - p.x, z = h.z - p.z, d = Math.hypot(x, z) || 1; J.yaw = Math.atan2(x, z); J.pit = .04; c.set(p.x - x / d * 2.7 - z / d * .9, p.y + 1.35, p.z - z / d * 2.7 + x / d * .9); m.set(h.x, h.y, h.z).sub(p).normalize().multiplyScalar(20).add(p); m.y = p.y + 2 + (h.y - p.y) / d * 20 * .72; }
    else if (P.tipo === 'hombro') { c.set(p.x - ux * 2.5 - L[0] * 1.15, p.y + 1.75, p.z - uz * 2.5 - L[1] * 1.15); m.set(p.x + ux * 4, p.y + .85, p.z + uz * 4); }
    else if (P.tipo === 'general') { const q = this.trono, z = Math.min(.5, P.t * .07); c.set(q[0] - ux * (2.5 - z) + L[0] * .55, p.y + .62, q[1] - uz * (2.5 - z) + L[1] * .55); m.set(q[0] + ux * .6, p.y + .82, q[1] + uz * .6); }
    else { const q = Math.min(.35, P.t * .05); c.set(p.x + ux * (1.75 - q) + L[0] * .5, p.y + (J.agachado ? 1.1 : 1.62), p.z + uz * (1.75 - q) + L[1] * .5); m.set(p.x, p.y + (J.agachado ? 1.05 : 1.55), p.z); }
    c.y = Math.max(c.y, t.mundo.terreno(c.x, c.z) + .35); const corte = P.v !== P.tipo; P.v = P.tipo; t.camara = cam => { cam.position.copy(c); if (J.sacude > .001) cam.position.y += (Math.random() - .5) * J.sacude; cam.lookAt(m); }; void corte; void fov;
  }
  salir() { this.esp = null; this.motor?.fin(); aire.uViento.value = 1; const { t } = this; t.camara = null; t.vida.muda = false; t.jug.humor = undefined; t.jug.agachado = false; t.jug.dist = 3.3; if (this.kiwi) this.kiwi.orden = null; for (const e of [...this.camada, ...this.tierra, this.heli]) if (e) t.saca(e); }
}
