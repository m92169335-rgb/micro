// "Paseo": la musica original de la caminata. Funk de 108 pulsos por minuto, escrito en pulsos para que cada paso caiga con la bateria.
import { Arriba } from './arriba.js';
export const PULSO = 60 / 108;
const nota = s => 36.71 * 2 ** (s / 12), CASA = [0, 5, -2, 7], ALTO = [3, 5, 7, 0], MENOR = { 0: 1, 7: 1 };
const LINEA = [[0, 0, .7], [.75, 0, .2], [1.5, 12, .3], [2, 7, .4], [2.75, 10, .2], [3.25, 12, .2], [3.5, 7, .45]], LINEA2 = [[0, 0, .4], [.5, 12, .25], [1, 0, .4], [1.5, 12, .25], [2, 7, .4], [2.5, 12, .25], [3, 9, .4], [3.5, 11, .3]];
export class Paseo extends Arriba {
  constructor(...a) { super(...a); this.l = this.#partitura().map(q => [q[0] * PULSO, ...q.slice(1)]).sort((x, y) => x[0] - y[0]); this.i = 0; this.pre.gain.value = .5; }
  dedo(t, s, d, a) { const f = nota(s) * (s < 3 ? 2 : 1), b = this.c.createBiquadFilter(), g = this.env(t, a, .005, d * PULSO * .85, .06); b.type = 'lowpass'; b.Q.value = 5; b.frequency.setValueAtTime(1500, t); b.frequency.exponentialRampToValueAtTime(260, t + .16); b.connect(g); this.osc('sawtooth', f, t, t + d + .2, b); this.osc('sine', f, t, t + d + .2, g); }
  chaca(t, s, a) { const g = this.env(t, a, .003, .03, .05, this.g, .15), b = this.c.createBiquadFilter(); b.type = 'bandpass'; b.Q.value = 2.4; b.frequency.setValueAtTime(900, t); b.frequency.exponentialRampToValueAtTime(2600, t + .07); b.connect(g); for (const q of [36, MENOR[s] ? 39 : 40, 43, 46]) this.osc('sawtooth', nota(s + q), t, t + .14, b, this.azar() * 8); }
  metal(t, s, d, a) { const g = this.env(t, a, .018, d * PULSO * .8, .10, this.g, .3), b = this.c.createBiquadFilter(); b.type = 'lowpass'; b.Q.value = 1.2; b.frequency.setValueAtTime(700, t); b.frequency.linearRampToValueAtTime(4200, t + .06); b.frequency.exponentialRampToValueAtTime(1500, t + d * PULSO); b.connect(g); for (const q of [24, 31, 36, MENOR[s] ? 39 : 40]) for (const x of [-7, 7]) this.osc('sawtooth', nota(s + q), t, t + d + .3, b, x); }
  cuerdas(t, s, d, a) { const g = this.env(t, a, .16, d * PULSO * .9, .3, this.g, .6), b = this.c.createBiquadFilter(); b.type = 'lowpass'; b.frequency.value = 3600; b.connect(g); for (const q of [48, MENOR[s] ? 51 : 52, 55]) for (const x of [-9, 8]) this.osc('sawtooth', nota(s + q), t, t + d * PULSO + .5, b, x); }
  silba(t, s, d, a) { const g = this.env(t, a, .03, d * PULSO * .8, .12, this.g, .5), o = this.osc('triangle', nota(s), t, t + d + .3, g), v = this.c.createOscillator(), k = this.c.createGain(); v.frequency.value = 5.6; k.gain.value = 9; v.connect(k); k.connect(o.detune); v.start(t); v.stop(t + d + .3); }
  palma(t, a) { for (const x of [0, .011, .024]) this.rui(t + x, x > .02 ? .13 : .012, 'bandpass', 1500, 1200, a, .001, .5); }
  chis(t, a, larga) { this.rui(t, larga ? .16 : .035, 'highpass', 8200, 7600, a, .001, .05); }
  #partitura() {
    const l = [[0, 'nivel', .5, .02], [32, 'nivel', .78, .02], [64, 'nivel', .9, .02]];
    for (let b = 0; b < 88; b += 4) {
      const n = b / 4, fuerte = b >= 32, coro = b >= 64, s = (coro ? ALTO : CASA)[n % 4]; for (const [i, q, d] of coro ? LINEA2 : LINEA) l.push([b + i, 'dedo', s + q, d, .42]);
      for (let i = 0; i < 4; i++) { if (b >= 8) l.push([b + i, 'bombo', fuerte ? .62 : .42]); if (i % 2 && b >= 16) l.push([b + i, 'palma', fuerte ? .34 : .2]); if (i % 2 && fuerte) l.push([b + i, 'caja', .3]); if (b >= 4) l.push([b + i + .5, 'chis', fuerte ? .10 : .055, fuerte]); if (fuerte) for (const q of [0, .25, .75]) l.push([b + i + q, 'chis', .035]); }
      if (b >= 16) for (const i of [.5, 1.25, 1.75, 2.5, 3.25, 3.75]) l.push([b + i, 'chaca', s, .11]);
      if (fuerte) { l.push([b, 'cuerdas', s, 4, coro ? .055 : .035]); for (const [i, d] of n % 2 ? [[.5, .3], [1.5, .3], [3, .7]] : [[2.5, .3], [3, .3]]) l.push([b + i, 'metal', s, d, .15]); }
    }
    // el silbido de Claude: tres notas que sube y una que se le escapa
    for (const b of [16, 24]) for (const [i, q, d] of [[0, 60, .5], [.5, 62, .5], [1, 65, 1.4], [3, 64, .5], [3.5, 62, .5], [4, 60, 1], [5.5, 57, .5], [6, 60, 1.6]]) l.push([b + i, 'silba', q, d, .05]);
    for (const b of [64, 72, 80]) for (const [i, q, d] of [[0, 63, 1], [1, 65, .5], [1.5, 67, 1.3], [3, 65, .9], [4, 67, .5], [4.5, 70, 1.4], [6, 67, .5], [6.5, 65, 1.2]]) l.push([b + i, 'silba', q, d, .07]);
    l.push([29, 'sube', 3 * PULSO, .22], [61, 'sube', 3 * PULSO, .26]); for (const b of [30, 30.5, 31, 31.25, 31.5, 31.75, 62.5, 63, 63.25, 63.5, 63.75]) l.push([b, 'caja', .3]); for (const b of [32, 64]) l.push([b, 'rui', 1.3, 'highpass', 6500, 3000, .22, .002, .6]);
    return l;
  }
}
