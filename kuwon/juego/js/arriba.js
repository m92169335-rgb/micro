// "Arriba": la musica de la cinematica del escape. 80 pulsos por minuto, compas de 3 segundos. Se escribe nota por nota segun avanza la escena, asi nunca se separa de la imagen.
const P = .75, S16 = P / 4, RE = 36.71; // re grave
const nota = s => RE * 2 ** (s / 12);
// bajo por compas: [dieciseisavo, semitono, cuanto dura]
const RIFF = [[[0, 0, 7], [8, 0, 2], [11, 3, 2], [14, 1, 2]], [[0, 0, 7], [8, -4, 5], [14, -2, 2]]], ACORDES = [0, 1, -4, -2];
export class Arriba {
  constructor(c, sal, ir, r) {
    this.c = c; this.r = r; this.g = c.createGain(); const k = c.createDynamicsCompressor(); k.threshold.value = -9; k.ratio.value = 6; k.attack.value = .004; k.release.value = .18; this.pre = c.createGain(); this.pre.gain.value = .3; this.sal = c.createGain(); this.sal.gain.value = .46; this.g.connect(this.pre); this.pre.connect(k); k.connect(this.sal); this.sal.connect(sal); this.g.gain.value = .9;
    this.eco = c.createConvolver(); this.eco.buffer = ir; const e = c.createGain(); e.gain.value = .55; this.eco.connect(e); e.connect(this.g);
    this.muro = c.createWaveShaper(); const w = new Float32Array(1024); for (let i = 0; i < 1024; i++) { const x = i / 512 - 1; w[i] = Math.tanh(x * 5) * .8; } this.muro.curve = w; this.muro.oversample = '2x'; const lp = c.createBiquadFilter(), hp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3400; hp.type = 'highpass'; hp.frequency.value = 90; this.gg = c.createGain(); this.gg.gain.value = .34; this.muro.connect(lp); lp.connect(hp); hp.connect(this.gg); this.gg.connect(this.g); this.gg.connect(this.eco);
    this.l = this.#escribe().sort((a, b) => a[0] - b[0]); this.i = 0; this.az = 7;
  }
  /** Cuanto crece todo: la explosion solo se siente si antes hubo calma. */
  nivel(t, v, s = .02) { this.pre.gain.setTargetAtTime(v, t, s); }
  azar() { this.az = this.az * 16807 % 2147483647; return this.az / 2147483647; }
  env(t, a, ata, dur, cola, des = this.g, eco = 0) { const g = this.c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a, t + ata); g.gain.setValueAtTime(a, t + Math.max(ata, dur)); g.gain.exponentialRampToValueAtTime(.0002, t + Math.max(ata, dur) + cola); g.connect(des); if (eco) { const e = this.c.createGain(); e.gain.value = eco; g.connect(e); e.connect(this.eco); } return g; }
  osc(tipo, f, t, fin, des, det = 0) { const o = this.c.createOscillator(); o.type = tipo; o.frequency.setValueAtTime(f, t); o.detune.value = det; o.connect(des); o.start(t); o.stop(fin); return o; }
  rui(t, dur, tipo, f, f2, a, ata = .002, eco = .2) { const s = this.c.createBufferSource(), b = this.c.createBiquadFilter(), g = this.env(t, a, ata, ata, dur, this.g, eco); s.buffer = this.r; s.loop = true; b.type = tipo; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(f2, t + ata + dur); b.Q.value = .8; s.connect(b); b.connect(g); s.start(t, this.azar()); s.stop(t + ata + dur + .05); }
  bajo(t, s, d, a) { const f = nota(s), b = this.c.createBiquadFilter(), g = this.env(t, a, .012, d * .9, .14); b.type = 'lowpass'; b.Q.value = 3; b.frequency.setValueAtTime(420, t); b.frequency.exponentialRampToValueAtTime(130, t + .5); b.connect(g); const o = this.osc('sawtooth', f, t, t + d + .3, b); this.osc('sawtooth', f * 2, t, t + d + .3, b, 6); this.osc('sine', f * 2, t, t + d + .3, g); o.frequency.setValueAtTime(f * .94, t); o.frequency.exponentialRampToValueAtTime(f, t + .06); }
  gota(t, a = .1) { const g = this.env(t, a, .002, .004, .22, this.g, 1.4), o = this.osc('sine', 700, t, t + .3, g); o.frequency.exponentialRampToValueAtTime(1750, t + .05); }
  bombo(t, a) { const g = this.env(t, a, .002, .02, .42, this.g, .12), o = this.osc('sine', 130, t, t + .6, g); o.frequency.exponentialRampToValueAtTime(38, t + .12); this.rui(t, .02, 'lowpass', 2600, 900, a * .4); }
  caja(t, a) { this.rui(t, .19, 'bandpass', 2100, 1300, a, .001, .5); const g = this.env(t, a * .6, .001, .01, .13), o = this.osc('triangle', 215, t, t + .2, g); o.frequency.exponentialRampToValueAtTime(150, t + .08); }
  plato(t, a) { this.rui(t, .045, 'highpass', 7800, 7000, a, .001, .05); }
  apaga(t, n) { const g = this.env(t, .5, .002, .05, 1.0, this.g, .5), o = this.osc('sine', 96 - n * 3, t, t + 1.3, g); o.frequency.exponentialRampToValueAtTime(30, t + .5); this.rui(t, .16, 'bandpass', 900 - n * 40, 220, .5, .001, .9); }
  guitarra(t, s, d, a) { const g = this.env(t, a, .008, d * .92, .25, this.muro); for (const [q, v] of [[0, 1], [7, .8], [12, .7], [19, .3]]) { const h = this.c.createGain(); h.gain.value = v * .34; h.connect(g); this.osc('sawtooth', nota(s + 12 + q), t, t + d + .4, h, -8); this.osc('sawtooth', nota(s + 12 + q), t, t + d + .4, h, 9); } }
  coro(t, s, d, a) { for (const [f, v] of [[640, 1], [1080, .55], [2500, .16]]) { const b = this.c.createBiquadFilter(), g = this.env(t, a * v, d * .3, d * .8, d * .35, this.g, .9); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = 5; b.connect(g); for (const q of [24, 31, 36, 39]) this.osc('sawtooth', nota(s + q), t, t + d * 1.2, b, this.azar() * 18 - 9); } }
  golpe(t, a = 1) { const g = this.env(t, .85 * a, .003, .12, 2.6, this.g, .3), o = this.osc('sine', 78, t, t + 3, g); o.frequency.exponentialRampToValueAtTime(24, t + 1.4); this.rui(t, 1.8, 'lowpass', 5200, 160, .75 * a, .002, .9); }
  sube(t, d, a = .3) { this.rui(t, .05, 'bandpass', 180, 5200, a, d - .05, .5); }
  latido(t, a) { for (const [x, v] of [[0, 1], [.2, .6]]) { const g = this.env(t + x, a * v, .006, .02, .2), o = this.osc('sine', 72, t + x, t + x + .4, g); o.frequency.exponentialRampToValueAtTime(40, t + x + .12); } }
  zumba(t, s, d, a) { const b = this.c.createBiquadFilter(), g = this.env(t, a, d * .3, d * .8, d * .25, this.g, .6); b.type = 'lowpass'; b.frequency.setValueAtTime(160, t); b.frequency.linearRampToValueAtTime(700, t + d); b.connect(g); for (const [q, x] of [[12, -7], [12, 8], [13, 0]]) this.osc('sawtooth', nota(s + q), t, t + d * 1.1, b, x); }
  // ---------- la partitura completa: [segundo, instrumento, ...valores]
  #escribe() {
    const l = [[6, 'nivel', .28, 2], [12, 'nivel', .36, .02], [18, 'nivel', .42, 2], [27, 'nivel', .5, 1], [35.9, 'nivel', 1, .01], [66.4, 'nivel', .55, .1], [75, 'nivel', .5, .5], [81.4, 'nivel', 1.05, .01]], K = n => n * 3, riff = (b, a) => { for (const [i, s, d] of RIFF[b % 2]) l.push([K(b) + i * S16, 'bajo', s, d * S16, a]); };
    for (const t of [1.5, 3, 4.5, 5.25]) l.push([t, 'gota', .11]);
    for (let b = 0; b < 10; b++) riff(b, b < 2 ? .34 : .42);
    for (let b = 2; b < 10; b++) if (b % 2 === 0) l.push([K(b), 'zumba', 0, 6, .03 + b * .008]);
    for (let b = 4; b < 10; b++) { for (const i of [0, 10]) l.push([K(b) + i * S16, 'bombo', .62]); for (const i of [4, 12]) l.push([K(b) + i * S16, 'caja', .26 + b * .012]); for (let i = 0; i < 16; i += b < 6 ? 4 : 2) l.push([K(b) + i * S16, 'plato', i % 4 ? .035 : .06]); }
    for (let n = 0; n < 12; n++) l.push([18 + n * P, 'apaga', n]); l.push([24, 'sube', 6, .22]); for (let i = 0; i < 16; i++) l.push([27 + i * S16, 'caja', .05 + i * .013]);
    l.push([31.5, 'gota', .09], [34.5, 'gota', .07], [33.6, 'sube', 2.4, .42]);
    const duro = (b0, b1, fondo) => { for (let b = b0; b < b1; b++) { const s = ACORDES[Math.floor((b - b0) / 2) % 4]; l.push([K(b), 'guitarra', s, 2.1, .8], [K(b) + 12 * S16, 'guitarra', s, .5, .8], [K(b) + 14 * S16, 'guitarra', s + (b % 2 ? 2 : 0), .3, .8]); for (const i of [0, 3, 6, 8, 11, 14]) l.push([K(b) + i * S16, 'bajo', s, 2 * S16, .36]); for (const i of [0, 6, 8, 11]) l.push([K(b) + i * S16, 'bombo', .72]); for (const i of [4, 12]) l.push([K(b) + i * S16, 'caja', .5]); for (let i = 0; i < 16; i += 2) l.push([K(b) + i * S16, 'plato', .08]); if (fondo && b % 2 === 0) l.push([K(b), 'coro', s, 6, .20]); } };
    l.push([36, 'golpe', 1]); duro(12, 22, true); l.push([48, 'golpe', .5], [66, 'golpe', .7]);
    for (let t = 66.75; t < 75; t += 1.5) l.push([t, 'latido', .7]); l.push([66.5, 'zumba', 0, 9, .07], [69, 'coro', 0, 6, .10], [68.25, 'caja', .3]);
    for (let i = 0; i < 20; i++) l.push([75 + i * .3, 'bombo', .22 + i * .02]); l.push([75, 'zumba', 0, 6, .14], [75, 'sube', 6, .36], [75, 'coro', 1, 6, .13]);
    l.push([81.47, 'golpe', 1.1], [81.47, 'guitarra', 0, .55, .9], [81.47, 'coro', 0, 4, .24]); // el resto entra despues de la patada
    for (const q of (() => { const n = l.length; duro(27.5, 30.5, false); return l.splice(n); })()) if (q[0] < 92.2) l.push(q); l.push([84, 'coro', 0, 4, .22], [88, 'coro', -4, 4.2, .24]); return l;
  }
  /** u: segundo de la escena. Escribe lo que toca en los siguientes .12 s. */
  hasta(u, t = this.c.currentTime, ade = .12) { while (this.i < this.l.length && this.l[this.i][0] <= u + ade) { const [s, n, ...v] = this.l[this.i++], x = s - u; if (x > -.25) this[n](t + Math.max(0, x) + .01, ...v); } }
  /** Mientras la escena espera tu patada: el corazon sigue. */
  espera(dt) { if ((this.te = (this.te ?? 0) - dt) < 0) { this.te = P; const t = this.c.currentTime + .02; this.latido(t, .75); this.zumba(t, 0, P * 1.6, .06); } }
  calla(s = .05) { this.g.gain.setTargetAtTime(0, this.c.currentTime, s); }
}
