// El pozo: la llegada a la Megaprision, la celda y la voz del otro lado del muro.
import * as THREE from 'three';
import { Vehiculo, suave } from '../trama.js';
const A = 2 * Math.PI * 19.5 / 40 - Math.PI / 2, U = [Math.cos(A), -Math.sin(A)], E = [Math.sin(A), Math.cos(A)], PISO = 12, C = 44, R = 34.85, HUECO = 30.4, ATR = PISO - .88;
const ang = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
/** Ejes de la celda: x a lo largo del anillo, y hacia adentro del muro. El humano vive del lado -x. */
const mundo = (x, y) => [U[0] * (C + y) + E[0] * x, U[1] * (C + y) + E[1] * x], local = (X, Z) => [X * E[0] + Z * E[1], X * U[0] + Z * U[1] - C], FUERA = Math.atan2(U[0], U[1]), MURO = Math.atan2(-E[0], -E[1]);
export default class {
  constructor(t) { this.t = t; this.f = 'baja'; this.r = 0; this.toques = 0; }
  async entrar() {
    const { t } = this, J = t.jug, u = t.efe.mF.uniforms; await t.traer('libelula', 'cachorro', 'reja', 'celador'); t.vida.muda = true; t.objetivo('');
    const h = this.heli = t.actor('libelula', U[0] * HUECO, 57, U[1] * HUECO, Math.atan2(-U[0], -U[1]), { r: 0, sinMancha: true, fijo: ['vuela'] }); t.clip(h, 'abierta_vuelo', .01); this.perros = [-1, 1].map(s => { const e = t.actor('cachorro', 0, 0, 0, 0, { r: 0, vuela: true, sinMancha: true }); e.l = [s * 1.02, 2.0]; t.clip(e, 'quieto', .01); return e; });
    this.v = new Vehiculo(t, h, { x: 1.35, z0: -3.45, z1: 3.3, y: 1.0, alto: 2.75 }, this.obs = this.perros.map(e => [...e.l, .62])); this.v.sube(0, -1.4, Math.PI); J.dist = 2.2; J.pit = -.16; J.agua = .22; J.libre = true; J.humor = 'triste'; this.#carga();
    this.guardias = [-1, 1].map(s => { const [x, z] = mundo(s * 3.75, -1.5); return t.actor('celador', x, PISO, z, Math.atan2(-E[0] * s, -E[1] * s), { r: .5 }); }); const [rx, rz] = mundo(0, .28); this.reja = t.actor('reja', rx, PISO, rz, FUERA + Math.PI, { r: 0, sinMancha: true, fijo: ['cierra'] }); t.clip(this.reja, 'abre', .01, 39);
    this.motor = t.son.motor(41, 'sawtooth', 240); this.motor.nivel(.11); u.negro.value = 0; u.blanco.value = 1; this.guion();
  }
  hasta(f, max = 1e9) { return new Promise(fin => { this.esp = { f, max, fin }; }); }
  /** Mientras camina, la meta es el fondo de su celda. */
  get meta_() { return this.f === 'camina' || this.f === 'anillo' ? mundo(0, 2.4) : null; }
  async guion() {
    const { t } = this, J = t.jug, son = t.son; t.fundir('blanco', 0, 3.4); const di = (s, x, d) => t.en(s, () => this.f === 'baja' && t.decir(x, d)); di(3.5, 'No hay cielo.', 2.4); di(8, 'Cuatrocientas ochenta celdas. Las conté dos veces.', 4); di(15, 'Nadie grita. Eso es lo peor.', 3.4);
    await this.hasta(() => this.r >= 25); this.f = 'camina'; this.r = 0; J.sacude = .06; son.tono(0, .9, 62, .35, 'sine', 1.2, .003, 36); son.ruido(0, .3, 600, 1, .16, 'bandpass', 1.4); this.motor.tono(30); this.motor.nivel(.05); this.v.c.z0 = -6.6; t.calla(); t.decir('Unidad cero siete, dos mil veinticuatro. Nivel dos. Camine.', 4, 'El Ojo'); son.habla('robot'); t.objetivo('Camina a tu celda');
    await this.hasta(() => this.f === 'anillo'); t.decir('Doce metros cuadrados. Una cama para alguien que no duerme.', 4.4); await this.hasta(() => { const [, y] = local(J.pos.x, J.pos.z); return y > 1.7; });
    // se cierra
    this.f = 'celda'; this.r = 0; t.clip(this.reja, 'cierra', .01, 0); son.ruido(0, .9, 260, 1.5, .22, 'lowpass', 1.4, 700); son.tono(.95, 1.6, 74, .5, 'sine', 1.6, .002, 38); son.ruido(.95, .2, 1300, 1.4, .3, 'bandpass', 1.8); t.objetivo(''); t.en(.95, () => { J.sacude = .05; }); await t.espera(2.6); this.sube = 0; this.motor.tono(43); t.decir('Aquí se termina lo que sé hacer.', 3.4); await t.espera(8); this.guardias.forEach(e => { e.fuera = true; }); await t.espera(5);
    await t.fundir('negro', 1, 2.2); this.motor.nivel(0); for (const e of [this.heli, ...this.perros, ...this.guardias]) t.saca(e); this.vacio = true; t.cartel('Día 31'); const [x, z] = mundo(1.3, 2.9); J.pos.x = x; J.pos.z = z; J.giro = J.meta = FUERA + Math.PI; J.yaw = FUERA + Math.PI; J.pit = -.05; J.agua = .10; await t.espera(4.8);
    await t.fundir('negro', 0, 3); t.decir('Me dan un vaso de agua al día. Me alcanza para pensar hasta la tarde.', 4.8); await t.espera(6.6); t.decir('Kiwi siempre dormía contra la puerta.', 3.4); await t.espera(5.4);
    // alguien raspa
    this.f = 'ruido'; const raspa = () => { for (let i = 0; i < 3; i++) son.ruido(i * .42 + Math.random() * .08, .30, 1500 + Math.random() * 500, 3, .10, 'bandpass', 1.3, 800); }; raspa(); await t.espera(3); raspa(); J.rob.sentir('sorpresa'); J.humor = 'sorpresa'; t.decir('¿Qué fue eso?', 2.2); await t.espera(2.2); t.objetivo('Busca de dónde viene el ruido'); this.raspa = { t: 3, fn: raspa }; const [mx, mz] = mundo(-2.45, 2.0);
    await new Promise(f => t.punto({ x: mx, z: mz, y: PISO, r: 2.0, atras: true, una: true, texto: 'Escuchar la pared', fn: f })); this.raspa = null; this.#voltea(); t.objetivo(''); await t.espera(2.6);
    await this.#ellos([0, .62, 1.24]); await t.espera(1); t.decir('Tres golpes. Eso no lo hace una tubería.', 3.4); await t.espera(2.6);
    this.f = 'toca'; this.toques = 0; t.objetivo('Contesta con tres golpes'); this.pt = t.punto({ x: mx, z: mz, y: PISO, r: 2.2, atras: true, texto: () => this.toques < 3 ? `Golpear la pared (${this.toques} de 3)` : '', fn: () => this.#toco() }); await this.hasta(() => this.toques >= 3); t.quita(this.pt); t.objetivo(''); this.f = 'oye';
    await t.espera(3.4); t.decir('…', 1.4); await t.espera(2.4); await this.#ellos([0, .34, .68]); J.humor = 'feliz'; J.rob.sentir('feliz'); await t.espera(1.2); t.decir('Me contestó.', 2.4); await t.espera(4);
    // la voz
    this.f = 'voz'; J.libre = false; J.agachado = false; this.#voltea(); this.t0 = 0; J.humor = 'sorpresa'; J.rob.sentir('sorpresa'); this.#aliento(0, .9); await t.espera(2.4); this.#voz([[98, 84, .55]]); t.decir('Ho…', 2.2, 'Del otro lado'); await t.espera(3.6); this.#aliento(0, .5); await t.espera(1.1); this.#voz([[92, 104, .20], [104, 76, .62]]); t.decir('Ho… la.', 3.6, 'Del otro lado'); await t.espera(4.6); J.rob.sentir('feliz'); J.humor = 'feliz'; await t.espera(2.2);
    t.apunta({ parte1: true }); await t.fundir('negro', 1, 2.8); this.f = 'fin'; await t.espera(.6); t.calla(); t.siguiente('humano');
  }
  /** Golpes del otro lado: apagados, con el muro en medio. */
  async #ellos(l) { const { t } = this; for (const s of l) { t.son.tono(s, .22, 118, .34, 'sine', 1.3, .002, 70); t.son.ruido(s, .06, 420, 1.2, .16, 'lowpass', 1.4); t.en(s, () => { t.jug.sacude = Math.max(t.jug.sacude, .012); }); } await t.espera(l.at(-1) + .3); }
  #toco() { if (this.toques >= 3) return; const { t } = this; this.toques++; t.jug.meta = MURO; t.son.tono(.02, .2, 168, .42, 'sine', .9, .002, 92); t.son.ruido(.02, .05, 1500, 1, .18, 'bandpass', 1); t.jug.sacude = .02; }
  #voltea() { this.t.jug.meta = MURO; this.t.jug.giro += ang(this.t.jug.giro, MURO) * .3; }
  #aliento(s, d) { this.t.son.ruido(s, d, 900, .8, .05, 'bandpass', .5, 500); }
  /** Una garganta que lleva 200 anos sin usarse: tono grave, quebrado y con mucho aire. */
  #voz(l) { const { son } = this.t; let x = .02; for (const [a, b, d] of l) { son.ruido(x, d, 640, 1.6, .075, 'bandpass', .6, 420); for (let q = 0; q < d; q += .045) { const f = a + (b - a) * q / d; if (Math.random() < .86) { son.tono(x + q, .075, f * (.96 + Math.random() * .08), .085, 'sawtooth', .5, .006); son.tono(x + q, .07, f * 5.6, .016, 'triangle', .5, .008); } } x += d + .06; } }
  saltar() { if (this.f === 'baja' && this.r > 3 && this.r < 20) { this.t.calla(); this.t.relojes = this.t.relojes.filter(q => q.s < .1); this.r = 20; } }

  /** Distancia del helicoptero al centro del pozo: baja separado de los pasillos y solo se arrima para atracar. */
  #lejos(d) { this.heli.x = U[0] * d; this.heli.z = U[1] * d; }
  #carga() { for (const e of this.perros) { [e.x, e.z] = this.v.aMundo(...e.l); e.y = this.heli.y + 1.02; e.yaw = this.heli.yaw + Math.PI; } }
  actualizar(dt) {
    const { t } = this, J = t.jug, p = J.pos, h = this.heli; this.r += dt; if (this.esp) { const e = this.esp; e.max -= dt; if (e.max <= 0 || e.f()) { this.esp = null; e.fin(); } }
    if (this.f === 'baja') { const q = Math.min(1, this.r / 25), s = 1 - (1 - q) ** 1.7; h.y = 57 + (ATR - 57) * s; this.#lejos(HUECO + (R - HUECO) * suave(.84, 1, q)); h.lado = Math.sin(this.r * .8) * .012 * (1 - q); this.v.arrastra(); this.#carga(); J.sacude = Math.max(J.sacude, .005); }
    if (this.f === 'camina') { // los dos guardias empujan con calma hacia la salida
      const [, z] = this.v.aLocal(p.x, p.z); if (this.r > 5) this.perros.forEach((e, i) => { const m = Math.max(-1.6, z + 2.1), d = m - e.l[1]; if (d < -.05) { e.l[1] -= Math.min(.9 * dt, -d); t.clip(e, 'caminar', .3); } else t.clip(e, 'quieto', .4); this.obs[i][1] = e.l[1]; }); this.#carga(); if (z < -6.22) { const y = J.yaw, g = J.giro, pi = J.pit; this.v.dentro = false; J.mudar(t.mundo, p.x, p.z, g, PISO + .5); J.yaw = y; J.pit = pi; J.dist = 2.6; this.f = 'anillo'; this.r = 0; } }
    if (!['baja', 'camina'].includes(this.f)) { // el pasillo esta cerrado por los celadores; despues, la reja
      let [x, y] = local(p.x, p.z); const dentro = this.f !== 'anillo'; if (dentro) y = Math.max(.82, Math.min(4.2, y)); else y = Math.max(-2.78, y); x = Math.max(-2.62, Math.min(2.62, x)); [p.x, p.z] = mundo(x, y); }
    if (this.sube !== undefined && !this.vacio) { this.sube += dt; this.#lejos(R - (R - HUECO) * suave(0, 2.6, this.sube)); h.y = ATR + .75 * Math.max(0, this.sube - 2) ** 1.9; this.#carga(); this.motor.nivel(.09 / (1 + this.sube * .22)); }
    if (this.guardias[0].fuera && !this.vacio) this.guardias.forEach((e, i) => { const a = Math.atan2(e.z, e.x), s = i ? 1 : -1, q = a + s * .06, r = 42.4; const s_ = t.lleva(e, Math.cos(q) * r, Math.sin(q) * r, dt, 'lento'); e.y = PISO; void s_; });
    if (this.raspa && (this.raspa.t -= dt) < 0) { this.raspa.t = 4.4; this.raspa.fn(); } if (this.f === 'toca' && J.accion?.dado && J.accion !== this.gu) { this.gu = J.accion; const [x] = local(p.x, p.z); if (x < -1.1 && Math.abs(ang(J.giro, MURO)) < 1.1) this.#toco(); }
    if (this.f === 'voz') { this.t0 += dt; const k = suave(0, 12, this.t0), c = mundo(.55 - .5 * k, 3.35 - .35 * k), [x, y] = local(p.x, p.z), mx = mundo(x - .25, y); t.camara = cam => { cam.position.set(c[0], PISO + 1.72, c[1]); cam.lookAt(mx[0], PISO + 1.6, mx[1]); }; }
  }
  salir() { this.esp = null; this.motor?.fin(); const { t } = this; t.camara = null; t.vida.muda = false; t.jug.humor = undefined; t.jug.dist = 3.3; }
}
