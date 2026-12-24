// La musica de KUWON: se compone sola, compas por compas. Cada mundo tiene su escala, su pulso y sus instrumentos; el tema de Claude aparece en todos.
const ESC = { menor: [0, 2, 3, 5, 7, 8, 10], dorico: [0, 2, 3, 5, 7, 9, 10], penta: [0, 2, 4, 7, 9], pentam: [0, 3, 5, 7, 10], lidio: [0, 2, 4, 6, 7, 9, 11], frigio: [0, 1, 3, 5, 7, 8, 10], mixo: [0, 2, 4, 5, 7, 9, 10], hirajo: [0, 2, 3, 7, 8] };
// tema de Claude: grados de la escala y cuantos octavos dura cada uno (-9 = silencio)
const TEMA = [[0, 3], [2, 1], [4, 4], [3, 2], [2, 2], [1, 4], [-9, 2], [0, 2], [2, 2], [4, 2], [5, 2], [4, 6], [-9, 2], [2, 2], [1, 2], [0, 8]];
const KIWI = [[4, 1], [5, 1], [4, 2], [2, 2], [0, 2], [2, 4], [-9, 4], [4, 1], [5, 1], [7, 2], [5, 2], [4, 2], [2, 6], [-9, 2]];
// raiz (Hz), escala, pulso, acordes (grados), instrumentos con su volumen, ritmo de 16 pasos: B bombo, c clic, s sonaja, t tambor
export const MUNDOS = {
  menu: { f: 110, e: 'dorico', bpm: 66, ac: [0, 5, 3, 4], pad: .9, voz: 'campana', arp: .35, tema: TEMA, cada: 2 },
  fabrica: { f: 98, e: 'menor', bpm: 72, ac: [0, 0, 5, 3], pad: .8, voz: 'campana', arp: .25, ritmo: 'c...B.......c...', rv: .5, tema: TEMA, cada: 4 },
  kirguistan: { f: 146.8, e: 'mixo', bpm: 84, ac: [0, 3, 0, 4], pad: .55, voz: 'cuerda', arp: .8, ritmo: 't..t..t.t..t..t.', rv: .28, tema: KIWI, cada: 2 },
  prision: { f: 73.4, e: 'frigio', bpm: 54, ac: [0, 1, 0, 5], pad: 1, voz: 'vidrio', arp: 0, ritmo: 'B...............', rv: .7, tema: TEMA, cada: 4 },
  nieve: { f: 164.8, e: 'lidio', bpm: 58, ac: [0, 1, 4, 0], pad: .8, voz: 'flauta', arp: .3, tema: TEMA, cada: 2 },
  canones: { f: 110, e: 'pentam', bpm: 70, ac: [0, 2, 0, 3], pad: .6, voz: 'flauta', arp: .3, ritmo: 't.....t...t.....', rv: .5, tema: TEMA, cada: 3 },
  raices: { f: 82.4, e: 'dorico', bpm: 88, ac: [0, 3, 0, 4], pad: .5, voz: 'marimba', arp: .7, ritmo: 'B..c..c.B..c.sc.', rv: .5, tema: TEMA, cada: 3 },
  superficie: { f: 98, e: 'hirajo', bpm: 92, ac: [0, 3, 1, 2], pad: .5, voz: 'cuerda', arp: .7, ritmo: 'B.s.c.s.B.sBc.s.', rv: .5, tema: TEMA, cada: 3 },
  celestial: { f: 196, e: 'lidio', bpm: 63, ac: [0, 4, 1, 5], pad: .8, voz: 'vidrio', arp: .5, tema: TEMA, cada: 2 },
  oceano: { f: 65.4, e: 'menor', bpm: 60, ac: [0, 5, 6, 4], pad: 1, voz: 'campana', arp: .3, ritmo: 'B.......B.......', rv: .7, tema: TEMA, cada: 3 },
  africa: { f: 130.8, e: 'pentam', bpm: 100, ac: [0, 0, 3, 2], pad: .35, voz: 'kalimba', arp: .9, ritmo: 't.st.st.t.stt.s.', rv: .42, tema: TEMA, cada: 3 },
  archipielago: { f: 146.8, e: 'penta', bpm: 80, ac: [0, 3, 2, 4], pad: .45, voz: 'cuerda', arp: .8, ritmo: 's..s..s.s..s..s.', rv: .35, tema: KIWI, cada: 3 } };
export class Musica {
  /** c: contexto de audio, sal: a donde suena, eco: respuesta del eco, r: ruido */
  constructor(c, sal, ir, r) { this.c = c; this.r = r; this.g = c.createGain(); this.g.connect(sal); this.eco = c.createConvolver(); this.eco.buffer = ir; const h = c.createGain(); h.gain.value = .5; this.eco.connect(h); h.connect(this.g); this.capas = {}; for (const k of ['paz', 'tension', 'pelea']) { const q = this.capas[k] = c.createGain(); q.gain.value = k === 'paz' ? 1 : 0; q.connect(this.g); const e = c.createGain(); e.gain.value = k === 'pelea' ? .12 : .55; q.connect(e); e.connect(this.eco); } this.sem = 7; this.v = 0; this.calla = 0; }
  az() { this.sem = this.sem * 16807 % 2147483647; return this.sem / 2147483647; }
  poner(id) { const M = MUNDOS[id] || MUNDOS.menu; if (this.M === M) return; this.M = M; this.comp = 0; this.t = Math.max(this.c.currentTime + .3, this.t || 0); }
  /** 0 = calma, .5 = te buscan, 1 = te persiguen */
  peligro(v) { this.meta = v; }
  hz(g, oct = 0) { const E = ESC[this.M.e], n = E.length; return this.M.f * 2 ** (Math.floor(g / n) + oct + E[((g % n) + n) % n] / 12); }
  #env(sal, t, a, ata, dur, cola) { const g = this.c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a, t + ata); g.gain.setValueAtTime(a, t + Math.max(ata, dur)); g.gain.exponentialRampToValueAtTime(.0002, t + Math.max(ata, dur) + cola); g.connect(sal); return g; }
  #osc(tipo, f, t, fin, des, det = 0) { const o = this.c.createOscillator(); o.type = tipo; o.frequency.value = f; o.detune.value = det; o.connect(des); o.start(t); o.stop(fin); return o; }
  #rui(t, d, f, Q, a, sal, tipo = 'bandpass') { const s = this.c.createBufferSource(), b = this.c.createBiquadFilter(), g = this.#env(sal, t, a, .002, .004, d); s.buffer = this.r; b.type = tipo; b.frequency.value = f; b.Q.value = Q; s.connect(b); b.connect(g); s.start(t, this.az()); s.stop(t + d + .05); }
  pad(t, f, d, a, sal) { const b = this.c.createBiquadFilter(); b.type = 'lowpass'; b.frequency.setValueAtTime(260, t); b.frequency.linearRampToValueAtTime(820, t + d * .5); b.frequency.linearRampToValueAtTime(300, t + d + 1.4); b.Q.value = .5; const g = this.#env(sal, t, a, d * .38, d * .8, d * .55); b.connect(g); const fin = t + d * 1.4 + .1; this.#osc('sawtooth', f, t, fin, b, -6); this.#osc('sawtooth', f, t, fin, b, 7); this.#osc('triangle', f / 2, t, fin, b); }
  toca(n, t, f, d, a, sal) {
    if (n === 'cuerda') { const b = this.c.createBiquadFilter(); b.type = 'lowpass'; b.frequency.setValueAtTime(f * 9, t); b.frequency.exponentialRampToValueAtTime(f * 1.6, t + .45); const g = this.#env(sal, t, a, .004, .006, 1.5); b.connect(g); this.#osc('sawtooth', f, t, t + 1.6, b, 3); this.#osc('triangle', f * 2, t, t + 1.6, b, -4); this.#rui(t, .02, 3200, 1, a * .5, sal); }
    else if (n === 'kalimba' || n === 'marimba') { const g = this.#env(sal, t, a * 1.35, .003, .005, n === 'kalimba' ? 1.1 : .55); this.#osc('sine', f, t, t + 1.3, g); const h = this.#env(sal, t, a * .3, .001, .002, .16); this.#osc('sine', f * (n === 'kalimba' ? 5.4 : 3.9), t, t + .3, h); }
    else if (n === 'flauta') { const g = this.#env(sal, t, a * 1.1, .09, d * .8, .5), v = this.c.createOscillator(), w = this.c.createGain(); v.frequency.value = 4.8; w.gain.setValueAtTime(0, t); w.gain.linearRampToValueAtTime(f * .008, t + .7); const o = this.#osc('sine', f, t, t + d + .8, g), o2 = this.c.createGain(); o2.gain.value = .18; o2.connect(g); this.#osc('triangle', f * 2, t, t + d + .8, o2); v.connect(w); w.connect(o.frequency); v.start(t); v.stop(t + d + .8); this.#rui(t, .12, f * 3, 1.2, a * .16, sal); }
    else { const vi = n === 'vidrio', g = this.#env(sal, t, a, vi ? .03 : .004, .03, vi ? 3.4 : 2.6); this.#osc('sine', f, t, t + 3.6, g); const h = this.#env(sal, t, a * (vi ? .22 : .34), .002, .004, vi ? 1.8 : 1.1); this.#osc('sine', f * (vi ? 3.01 : 2.76), t, t + 2, h); this.#osc('sine', f * (vi ? 4.2 : 5.4), t, t + 2, h); }
  }
  tambor(k, t, a, sal) { if (k === 'B' || k === 't') { const g = this.#env(sal, t, a, .003, .01, k === 'B' ? .42 : .24), o = this.#osc('sine', k === 'B' ? 92 : 168, t, t + .6, g); o.frequency.exponentialRampToValueAtTime(k === 'B' ? 42 : 96, t + .13); this.#rui(t, .03, k === 'B' ? 900 : 1500, .8, a * .35, sal); } else if (k === 'c') this.#rui(t, .06, 2300, 5, a * .9, sal); else if (k === 's') this.#rui(t, .05, 6800, 1.1, a * .4, sal, 'highpass'); }
  #compas(t0) {
    const M = this.M, paso = 60 / M.bpm / 4, d = paso * 16, n = this.comp++, gr = M.ac[n % M.ac.length], P = this.capas.paz, S = this.capas.tension, F = this.capas.pelea, sube = M.f < 105 ? 1 : 0, vuelta = Math.floor(n / 4);
    if (M.pad) for (const g of [0, 2, 4]) this.pad(t0, this.hz(gr + g, sube - (g ? 0 : 0)), d, .024 * M.pad, P);
    const canta = vuelta % M.cada === M.cada - 1;
    if (M.arp) { const mol = [0, 2, 4, 2, 5, 4, 2, 4]; for (let i = 0; i < 16; i += 2) if (this.az() < M.arp * (canta ? .35 : .72)) this.toca(M.voz === 'flauta' ? 'vidrio' : M.voz, t0 + i * paso + this.az() * .012, this.hz(gr + mol[(i / 2 + vuelta) % 8], sube), paso * 2, (.026 + .012 * (i % 8 === 0)) * (M.f > 180 ? .7 : 1), P); }
    if (canta) { let x = 0; const ini = (n % 4) * 8; for (const [g, l] of M.tema) { const oct = x; x += l; if (oct >= ini && oct < ini + 8 && g > -9) this.toca(M.voz, t0 + (oct - ini) * paso * 2, this.hz(g, sube + (M.f < 180 ? 1 : 0)), l * paso * 2, .052, P); } }
    if (M.ritmo && vuelta % 4 !== 3) for (let i = 0; i < 16; i++) { const k = M.ritmo[i]; if (k !== '.') this.tambor(k, t0 + i * paso, .15 * M.rv * (i % 4 ? .7 : 1), P); }
    if ((this.meta || 0) > .02 || this.v > .02) { const pd = 60 / Math.max(112, M.bpm * 1.3) / 4, N = Math.round(d / pd); const pe = d / N, baj = this.hz(0, M.f > 105 ? -1 : 0); this.pad(t0, baj * 1.0595 ** 1, d, .016, S); this.pad(t0, baj * 2, d, .018, S); for (let i = 0; i < N; i += 2) { const a = i % 8 === 0 ? .085 : .05, g = this.#env(F, t0 + i * pe, a, .004, pe * .8, .08), b = this.c.createBiquadFilter(); b.type = 'lowpass'; b.frequency.value = 520; b.connect(g); this.#osc('sawtooth', baj * [1, 1, 1.189, 1, 1.498, 1, 1.189, 1.0595][(i / 2) % 8], t0 + i * pe, t0 + i * pe + pe + .1, b); } for (let i = 0; i < N; i++) { const j = i % 16; if (j === 0 || j === 6 || j === 10) this.tambor('B', t0 + i * pe, .30, F); else if (j === 4 || j === 12) { this.tambor('t', t0 + i * pe, .24, F); this.#rui(t0 + i * pe, .11, 1900, .7, .10, F); } else if (j % 2 === 0) this.tambor('s', t0 + i * pe, .12, F); } }
    return d;
  }
  /** Se llama seguido: escribe los compases que vienen. */
  tic(hasta) { if (!this.M) return; const t = this.c.currentTime; if (hasta === undefined && this.t < t - .2) this.t = t + .15; while (this.t < (hasta ?? t + 1.1)) this.t += this.#compas(this.t); const m = this.meta || 0; if (m !== this.v0) { this.v0 = m; this.v = m; const pon = (k, v, s) => this.capas[k].gain.setTargetAtTime(v, t, s); pon('paz', m > .7 ? .28 : m > .2 ? .6 : 1, .8); pon('tension', m > .1 ? 1 : 0, m > .1 ? .5 : 1.6); pon('pelea', m > .7 ? 1 : 0, m > .7 ? .25 : 1.4); } }
}
