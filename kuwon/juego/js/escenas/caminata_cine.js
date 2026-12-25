// "La caminata": Claude cree que ya es libre. Todo va contado en pulsos de la musica, sea la mia o la cancion del jugador.
import * as THREE from 'three';
import { Toma, Marco } from '../cine.js';
import { prestaFoco, regresaFoco } from '../focos.js';
import { Paseo, PULSO } from '../paseo.js';
const lim = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), su = x => { x = lim(x); return x * x * (3 - 2 * x); };
const INI = 4.6, CORTE = 88, FINAL = 9.6, S = 1.274, BZ = 31;   // segundo en que entra la musica, pulso en que se corta, largo del final, metros por ciclo de paso, donde baila
/** Donde va caminando: [pulso, z, pulsos por ciclo]. Cada corte de camara lo puede adelantar. */
const PASOS = [[0, -2.2, 4], [16, 3.4, 4], [32, 9.6, 2], [48, 21.4, 2]], LLEGA = 60;
const vuelta = [0, 1, 2, 3, 4].map(i => { const a = .30 + (Math.PI - .30) * i / 4, R = 4.9 - .35 * i; return [56 + i * 2, Math.sin(a) * R, 1.25 + .1 * i, 30.6 + Math.cos(a) * R, 0, 1.75 + .12 * i, 30.6 - .5 * i * .3, 50 + i]; });
/** Tomas: desde que pulso, si acompana a Claude, y sus claves [pulso, camara, mira, apertura]. */
const TOMAS = [
  [-99, 0, [[-9, 0, .42, -5.15, 0, 1.75, 4, 50], [0, .06, .50, -4.6, 0, 1.95, 4, 52]]],
  [0, 1, [[0, .62, .17, 2.5, 0, .42, 0, 36], [16, -.55, .24, 2.1, 0, .62, 0, 38]]],
  [16, 1, [[16, -1.0, 1.25, 3.9, 0, 1.30, 0, 44], [32, .55, 1.45, 2.9, 0, 1.36, 0, 40]]],
  [32, 0, [[32, 0, .75, 25.0, 0, 1.75, 10, 25], [40, 0, 1.05, 23.6, 0, 1.55, 14, 29]]],
  [40, 1, [[40, 2.7, .75, 1.5, 0, 1.15, .3, 48], [48, 2.4, 1.0, 2.7, 0, 1.2, 0, 44]]],
  [48, 1, [[48, .5, .75, -3.6, 0, 2.1, 6, 50], [56, -.3, 1.1, -2.9, 0, 2.2, 6, 54]]],
  [56, 0, vuelta],
  [64, 0, [[64, 0, 1.45, 26.7, 0, 1.55, BZ, 46], [72, .25, 1.35, 27.3, 0, 1.45, BZ, 46]]],
  [72, 0, [[72, 1.5, 1.75, 34.6, 0, 2.3, 26, 52], [76, 1.0, 1.95, 34.3, 0, 2.3, 26, 50]]],
  [76, 0, [[76, -1.9, .95, 27.9, 0, 1.6, BZ, 54], [84, 1.9, .85, 27.9, 0, 1.65, BZ, 54]]],
  [84, 0, [[84, .1, 1.75, 27.6, 0, 1.75, BZ, 40], [88, .05, 1.85, 28.3, -.02, 1.88, BZ, 38], [1e3, .05, 1.85, 28.3, -.02, 1.88, BZ, 38]]],
].map(([b, r, l]) => ({ b, r, t: new Toma(l) }));

export class CineCaminata {
  constructor(t, Haz) {
    Object.assign(this, { t, u: 0, c: 0, r: 0 }); const J = this.J = t.jug, m = this.m = t.mundo, son = this.son = t.son; this.lista = new Promise(f => { this.listo = f; }); this.hechos = new Set(); this.fov0 = t.cam.fov; this.marco = new Marco(); this.marco.nota('Espacio: saltar');
    J.accion = null; J.agachado = J.apunta = J.bloquea = false; J.v = 0; J.rob.manos('suelta'); J.rob.sentir('tranquilo'); J.rob.hacer('quieto', { fundido: .01 }); m.cierra(); J.mudar(m, 0, PASOS[0][1], 0); this.yaw = 0; this.vis = m.colgados.map(() => 0);
    if (son.c) { const mia = t.mia2; son.mus?.g.gain.setTargetAtTime(0, son.c.currentTime, .25); this.espera = (mia ? mia.prepara() : Promise.resolve(false)).then(v => { if (v && mia.golpes?.length > 8) this.mi = mia; else this.mus = new Paseo(son.c, son.bM, son.eco.buffer, son.r); this.espera = null; }); }
    this.relleno = prestaFoco(0xffd2a0, 13, 1.5); this.rojo = prestaFoco(0xff1c0a, 16, 1.4); this.haz = new Haz(t.esc);
    this.dron = [-1, 0, 1].map(i => { const e = t.actor('rastreador', i * 2.15, -50, 34.9 + Math.abs(i) * .5, Math.PI, { r: 0, vuela: true, sinMancha: true }); e.i_ = i; e.esc *= 1.5; return e; }); this.barren = t.vida.l.filter(e => ['limpiador', 'obrero'].includes(e.k)); J.al.cine = () => {}; t.camara = c => this.camara(c);
  }
  una(k, si, f) { if (si && !this.hechos.has(k)) { this.hechos.add(k); f(); } }
  /** Segundo de la cancion -> pulso. */
  pulso(s) { const L = this.mi?.golpes; if (!L) return s / PULSO; const n = L.length, p = (L[8] - L[0]) / 8; if (s < L[0]) return (s - L[0]) / p; let a = 0, b = n - 1; if (s >= L[b]) return b + (s - L[b]) / p; while (b - a > 1) { const k = (a + b) >> 1; L[k] <= s ? a = k : b = k; } return a + (s - L[a]) / (L[b] - L[a]); }
  saltar() { if (this.fuera || this.r < 1) return; this.fuera = true; this.t.calla(); this.#silencio(.25); this.t.fundir('negro', 1, .7).then(() => this.listo()); }
  #silencio(s) { this.mus?.calla(s); this.mi?.fin(s); }
  actualizar(dt) {
    if (this.fuera || this.espera) return; const { t, J, m, son } = this, R = J.rob; this.r += dt; this.u += dt;
    if (this.mi?.src && !this.c) { const d = this.mi.seg - (this.u - INI); if (d > .06) this.u += Math.min(d, d > .4 ? d : dt); } // la cancion manda; la imagen la alcanza
    this.una('cancion', this.mi && this.u >= INI, () => this.mi.toca(this.u - INI, .95, .02)); let b = this.pulso(this.u - INI); if (b >= CORTE) { this.c += dt; b = CORTE; } else if (!this.mi) this.mus?.hasta(this.u - INI); this.b = b; const c = this.c;
    for (const e of this.barren) e.y = -50;
    // ---------- la puerta
    this.una('abre', this.u > .9, () => { m.abrir(); son.puerta(); }); this.una('nota', this.u > 9, () => this.marco.nota('')); this.una('v0', this.u > 1.6, () => t.decir('Está abierta.', 2.4));
    // ---------- los pasos caen con la bateria
    let z = PASOS[0][1], anda = false; if (b >= 0 && b < LLEGA) { let k = PASOS.length - 1; while (PASOS[k][0] > b) k--; const [b0, z0, n] = PASOS[k]; z = z0 + (b - b0) / n * S; anda = true; R.fijo = ((b - b0) / n % 1) * R.clips.actitud.dur; const p = Math.floor((b - b0) / n * 2); if (p !== this.pp) { this.pp = p; son.ruido?.(0, .07, z > 26 ? 900 : 420, 1.2, b < 16 ? .5 : .16, 'lowpass', .5); if (b < 16) son.tono?.(0, .12, 92, .16, 'sine', .4, .002, 55); } } else if (b >= LLEGA) z = PASOS[3][1] + (LLEGA - 48) / 2 * S + (BZ - PASOS[3][1] - (LLEGA - 48) / 2 * S) * su((b - LLEGA) / 1.5);
    if (b < 0) R.fijo = null; else if (anda) R.hacer('actitud', { fundido: .35 });
    else if (b < 64) { const g = lim((b - 61.5) / 2.5); if (b < 61.5) { R.hacer('quieto', { fundido: .4 }); R.fijo = null; } else { if (R.actual !== 'giro') R.hacer('giro', { fundido: .12 }); R.fijo = g * 32 / 30; } this.yaw = 3 * Math.PI * (g < .2 ? -.12 * Math.sin(g / .2 * Math.PI) * .3 : su((g - .15) / .75)); }
    else if (b < 86) { this.yaw = Math.PI; R.hacer('baile', { fundido: .14 }); R.fijo = ((b - 64) / 8 % 1) * R.clips.baile.dur; }
    else if (!c) { if (R.actual !== 'remate') R.hacer('remate', { fundido: .12 }); R.fijo = Math.min(16, (b - 86) * 16) / 30; }
    else { if (R.actual !== 'pillado') R.hacer('pillado', { fundido: .01 }); R.fijo = Math.min(200, c * 30) / 30; }
    J.pos.set(0, m.altura(0, z), z); J.giro = J.meta = this.yaw; J.v = 0; J.vy = 0; J.estado = 'suelo'; this.z = z; R.vista = null;
    this.una('feliz', b > 14, () => R.sentir('feliz')); this.una('dedo', b > 68, () => R.manos('arma', 'suelta')); this.una('puno', b > 61.5, () => R.manos('puno')); this.una('susto', c > .02, () => { R.sentir('sorpresa'); R.manos('arma', 'suelta'); });
    // ---------- los dormidos: se les prenden los ojos cuando pasa y se mecen con el
    const f = (b - Math.floor(b)); m.ojos((q, i) => { const quiere = c > .1 ? 0 : b >= 32 ? 1 : b >= 16 && q.z < z + 1.6 ? 1 : 0; this.vis[i] += (quiere - this.vis[i]) * (1 - Math.exp(-dt * (quiere ? 9 : 22))); return this.vis[i] * (.72 + .5 * Math.exp(-f * 5)); });
    if (b >= 16 && !c) m.colgados.forEach((q, i) => { const a = (b < 32 ? .022 : .06) * this.vis[i]; q.ax = a * Math.sin(Math.PI * b + (q.x > 0 ? Math.PI : 0)); q.az = a * .5 * Math.sin(Math.PI * b * .5); q.vx = q.vz = 0; });
    // ---------- luces
    this.relleno.position.set(b < 56 ? .8 : -1.6, 2.5, b < 32 ? z + 2.8 : b < 56 ? z + 1 : 27.4); this.relleno.intensity = c ? 3 : b < 0 ? 0 : b < 48 ? 7 : b < 56 ? 1 : 12 * su((b - 58) / 5);
    // ---------- me cacharon
    this.una('corte', c > 0, () => { this.#silencio(.004); t.calla(); son.ruido?.(0, .28, 2400, 3, .5, 'bandpass', .1, 300); for (let i = 0; i < 5; i++) { son.tono?.(.55 + i * 1.5, .7, 392, .10, 'triangle', .9, .05, 294); son.tono?.(1.25 + i * 1.5, .6, 294, .09, 'triangle', .9, .05, 262); } });
    for (const e of this.dron) { const k = su((c - .55 - .22 * Math.abs(e.i_)) / 1.3); e.y = c ? -3.4 + (3.55 - .75 * Math.abs(e.i_) + 3.4) * k + .06 * Math.sin(this.r * 2.3 + e.i_ * 2) : -50; e.luz = 1.4; e.yaw = Math.PI; t.clip(e, 'quieto', .2); }
    this.rojo.intensity = c > .55 ? 46 * Math.max(0, Math.sin((c - .55) * 4.2)) ** 2 : 0; this.rojo.position.set(Math.sin(c * 4.2) * 2.6, 2.5, 28.6); if (c > 1.3) this.haz.pon(new THREE.Vector3(this.dron[1].x, this.dron[1].y - .07, this.dron[1].z - .2), 0, BZ, 1.35, 1.5 * su((c - 1.3) / .3)); this.haz.u.B.value.y = .575; if (c <= 1.3) for (const o of this.haz.o) o.visible = false;
    this.una('ciber', c > 1.7, () => t.decir('Unidad. Su baile no está registrado.', 2.9, 'Ciberpolicía', () => son.habla('robot', 2, 34))); this.una('ah', c > 5.6, () => t.decir('…Ah.', 2.2)); this.una('negro', c > 7.9, () => t.fundir('negro', 1, 1.2)); if (c > FINAL) { this.fuera = true; this.listo(); }
  }
  camara(cam) {
    let k = TOMAS.length - 1; while (TOMAS[k].b > this.b) k--; const { r, t } = TOMAS[k], q = t.en(this.b), z = r ? this.z : 0, y = r && this.z > 20 ? .56 * su((this.z - 24.5) / 2.5) : 0, a = this.r, n = (f, o) => Math.sin(a * f + o) * .6 + Math.sin(a * f * 2.3 + o * 3) * .4, h = .008, acerca = su(this.c / 6);
    cam.position.set(q[1] + n(.9, 1) * h, q[2] + y + n(1.1, 2) * h, q[3] + z + n(.8, 3) * h); cam.up.set(0, 1, 0); cam.lookAt(q[4], q[5] + y + .12 * acerca, q[6] + z); const f = (q[7] + 5 * acerca) * (innerWidth < innerHeight ? 1.3 : 1); if (Math.abs(cam.fov - f) > .01) { cam.fov = f; cam.updateProjectionMatrix(); }
  }
  fin() {
    if (this.cerrado) return; this.cerrado = this.fuera = true; const { t, J, m } = this; t.camara = null; delete J.al.cine; J.rob.fijo = null; m.ojos(null); m.colgados.forEach(q => { q.ax = q.az = q.vx = q.vz = 0; }); m.cierra(); t.cam.fov = this.fov0; t.cam.updateProjectionMatrix(); for (const e of this.dron) t.saca(e); for (const e of this.barren) e.y = 0; this.haz.soltar(); this.mi?.olvida(); regresaFoco(this.relleno); regresaFoco(this.rojo); this.marco.fin(); J.rob.manos('suelta'); J.rob.sentir('tranquilo'); J.rob.hacer('quieto', { fundido: .01 });
    this.#silencio(.05); const g = this.son.mus?.g.gain; if (this.son.c) g?.setTargetAtTime(1, this.son.c.currentTime + 1.2, 1.2);
  }
}
