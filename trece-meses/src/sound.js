// Sonido de la PC, hecho en código: lluvia, insectos, pasos en lodo, disparo y latas.
let ac, nz, out, verb, capas = {}, pend = {}, insectos = 1, calla = 0;
export function start() {
  if (ac) { ac.resume(); return; } ac = new AudioContext({ latencyHint: 'interactive' }); const n = ac.sampleRate * 3; nz = ac.createBuffer(1, n, ac.sampleRate); const d = nz.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  out = ac.createDynamicsCompressor(); out.threshold.value = -12; out.connect(ac.destination);
  const ir = ac.createBuffer(2, ac.sampleRate * 2.4, ac.sampleRate); for (let c = 0; c < 2; c++) { const q = ir.getChannelData(c); let l = 0; for (let i = 0; i < q.length; i++) { const t = i / ac.sampleRate; l += ((Math.random() * 2 - 1) - l) * Math.max(.04, .5 - t * .4); q[i] = l * Math.exp(-t * 2.6) * (t < .05 ? t * 6 : 1) + (Math.abs(t - .42) < .02 ? l * .5 : 0); } } verb = ac.createConvolver(); verb.buffer = ir; const vg = ac.createGain(); vg.gain.value = .9; verb.connect(vg).connect(out);
  capas.lluvia = [loop(700, .5, .055, 'highpass'), loop(420, .4, .06, 'lowpass'), loop(3800, 1.2, .012, 'bandpass')]; capas.viento = [loop(240, .7, .16, 'bandpass'), loop(900, .5, .012, 'bandpass')]; capas.motor = [motor(38, .16), motor(76.5, .07), loop(190, 1.2, .10, 'bandpass'), loop(1300, .6, .02, 'bandpass')]; capas.cuarto = [motor(60, .010), loop(300, .5, .018, 'lowpass')]; capas.estatica = [loop(2100, .6, .10, 'bandpass'), loop(4800, 2, .04, 'bandpass')]; capas.guerra = [loop(70, .8, .22, 'lowpass')]; capas.agua = [loop(520, .9, .025, 'bandpass')];
  ambiente(pend); setInterval(() => { if (ac.state === 'running' && Math.random() < .5 * insectos) insect(); if (ac.state === 'running' && (pend.guerra || 0) > .1 && Math.random() < .35) lejos(Math.random() * 1.6 - .8, pend.guerra); }, 1700);
}
function loop(f, q, g, type) { if (!ac) return; const s = ac.createBufferSource(), b = ac.createBiquadFilter(), v = ac.createGain(); s.buffer = nz; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; v.gain.value = g; s.connect(b).connect(v).connect(out); s.start(0, Math.random() * 2); return [v.gain, g]; }
function motor(f, g) { const o = ac.createOscillator(), v = ac.createGain(), b = ac.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.value = f; b.type = 'lowpass'; b.frequency.value = f * 5; v.gain.value = g; o.connect(b).connect(v).connect(out); o.start(); return [v.gain, g, o.frequency, f]; }
function burst(f, q, g, len, type = 'bandpass', to = f, wet = 0, pan = 0, when = 0) {
  if (!ac) return; const t = ac.currentTime + when, s = ac.createBufferSource(), b = ac.createBiquadFilter(), v = ac.createGain(), p = ac.createStereoPanner(); s.buffer = nz; b.type = type; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(to, t + len); b.Q.value = q;
  v.gain.setValueAtTime(g, t); v.gain.exponentialRampToValueAtTime(.0001, t + len); p.pan.value = pan; s.connect(b).connect(v).connect(p); p.connect(out); if (wet) { const w = ac.createGain(); w.gain.value = wet; p.connect(w).connect(verb); } s.start(t, Math.random() * 2); s.stop(t + len);
}
function tone(f, to, g, len, type = 'sine', pan = 0) { if (!ac) return; const t = ac.currentTime, o = ac.createOscillator(), v = ac.createGain(), p = ac.createStereoPanner(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + len); v.gain.setValueAtTime(g, t); v.gain.exponentialRampToValueAtTime(.0001, t + len); p.pan.value = pan; o.connect(v).connect(p).connect(out); o.start(t); o.stop(t + len); }
function insect() { const f = 4300 + Math.random() * 900, p = Math.random() * 1.6 - .8; for (let i = 0; i < 5; i++) burst(f, 40, .05, .05, 'bandpass', f, 0, p, i * .075); }
export const shot = () => { burst(5200, .3, 1.1, .09, 'lowpass', 900, .5); burst(1100, .6, 1.3, .22, 'lowpass', 160, .8); tone(150, 38, 1.1, .16); burst(3200, 3, .12, .04, 'bandpass', 2600, 0, .2, .07); };
export const step = (k, pan) => { burst(260 + Math.random() * 90, .8, .20 * k, .13, 'lowpass', 110, 0, pan); burst(1500, 1.5, .035 * k, .10, 'bandpass', 700, 0, pan, .05); };
export const can = pan => { tone(1900 + Math.random() * 500, 1500, .10, .22, 'triangle', pan); tone(3300, 2900, .05, .12, 'square', pan); burst(4200, 3, .16, .06, 'bandpass', 3000, .1, pan); };
export const thud = pan => burst(620, 1, .22, .10, 'lowpass', 200, .1, pan);
export const tick = () => { burst(2100, 2, .22, .04); tone(320, 180, .10, .05); };
export const pause = v => ac && (v ? ac.suspend() : ac.resume());

// Mezcla del lugar: { lluvia, insectos, viento, motor, cuarto, estatica, guerra, agua } de 0 a 1.
export function ambiente(a = {}, seg = 1.2) { pend = a; insectos = a.insectos ?? 0; if (!ac) return; for (const k in capas) for (const [g, n] of capas[k]) g.setTargetAtTime(n * (a[k] || 0), ac.currentTime, seg / 3); }
let tel = false; export const enTelefono = v => { tel = v; if (v) capa('estatica', 0); };
export function capa(k, v, seg = .15) { if (tel && k === 'estatica') v = 0; pend[k] = v; if (ac) for (const [g, n] of capas[k]) g.setTargetAtTime(n * v, ac.currentTime, seg); }
export function gas(v) { if (ac) for (const c of capas.motor) if (c[2]) c[2].setTargetAtTime(c[3] * v, ac.currentTime, .2); }
export const lejos = (pan = 0, k = 1) => { burst(160, .6, .5 * k, 1.4, 'lowpass', 40, .7, pan); };
export const tiro = (d, pan = 0) => { const k = Math.min(1, 14 / (d + 8)); burst(3600 * k + 500, .4, .75 * k, .10, 'lowpass', 500, .6 * k + .2, pan); burst(700, .7, .7 * k, .24, 'lowpass', 130, .8, pan, .01); };
export const zumba = pan => { burst(5200, 6, .35, .10, 'bandpass', 2400, .1, pan); };
export const golpe = () => { tone(95, 34, 1.0, .22); burst(420, .8, .7, .16, 'lowpass', 90); };
export const boom = (k = 1, pan = 0) => { tone(62, 22, .9 * k, 1.4, 'sine', pan); burst(500, .4, 1.1 * k, 2.2, 'lowpass', 45, 1, pan); };
export const cohete = () => { burst(900, .7, .55, 1.1, 'bandpass', 2600, .3); burst(260, .6, .5, .5, 'lowpass', 120); };
export const jet = () => { burst(500, .5, .75, 3.4, 'bandpass', 2400, .5, -.5); burst(1600, .5, .6, 2.6, 'lowpass', 240, .6, .6, 1.5); };
export const recarga = () => { burst(1700, 3, .30, .05, 'bandpass', 1200); burst(2300, 3, .34, .06, 'bandpass', 1500, 0, 0, .62); burst(1300, 2, .42, .08, 'bandpass', 800, 0, 0, 1.15); };
export const seco = () => burst(2600, 5, .22, .03);
export const tecla = () => { burst(2500 + Math.random() * 900, 3, .10, .025); burst(420, 2, .10, .03, 'lowpass', 200); };
export const papel = () => { burst(3200, .8, .10, .22, 'bandpass', 5200); burst(2400, .8, .07, .16, 'bandpass', 4000, 0, 0, .12); };
export const chasquido = () => { if (tel) return; burst(2100, 1.2, .16, .09); burst(3800, 1, .10, .14, 'bandpass', 1800); };
export const silbato = () => { tone(1750, 2250, .10, .18); setTimeout(() => tone(2250, 1900, .10, .22), 170); };
export const latido = () => { tone(58, 40, .55, .12); setTimeout(() => tone(52, 36, .40, .12), 190); };
export const timbre = (f = 1) => { for (let i = 0; i < 14; i++) setTimeout(() => { tone(1180 * f, 1170 * f, .055, .06, 'triangle'); tone(1490 * f, 1480 * f, .04, .06, 'triangle'); }, i * 62); };
export const campana = () => { tone(660, 655, .16, 2.4, 'sine'); tone(1320, 1310, .06, 1.6, 'sine'); };
export const toca = () => { for (const t of [0, 260, 520]) setTimeout(() => { burst(360, 2.2, .75, .09, 'bandpass', 220, .2); tone(150, 90, .35, .08); }, t); };
export const puerta = () => { burst(700, 6, .16, .9, 'bandpass', 420, .2); setTimeout(() => burst(260, 1, .3, .12, 'lowpass', 120, .1), 850); };
// Cuerda pulsada: la única música del juego, y casi nunca suena.
function cuerda(f, cuando, g = .22, pan = 0) { const n = Math.round(ac.sampleRate / f), L = ac.sampleRate * 3.2 | 0, b = ac.createBuffer(1, L, ac.sampleRate), d = b.getChannelData(0); let l = 0; for (let i = 0; i < n; i++) { l += ((Math.random() * 2 - 1) - l) * .45; d[i] = l; } for (let i = n; i < L; i++) d[i] = (d[i - n] * .5 + d[i - n + 1 < i ? i - n + 1 : i - n] * .5) * .9965; const s = ac.createBufferSource(), v = ac.createGain(), p = ac.createStereoPanner(), w = ac.createGain(); s.buffer = b; v.gain.value = g; p.pan.value = pan; w.gain.value = .5; s.connect(v).connect(p).connect(out); p.connect(w).connect(verb); s.start(cuando); }
export function musica(que) { if (!ac) return; const t = ac.currentTime + .2, S = { // notas propias: [semitonos desde la2, tiempo]
  ausencia: [[0, 0], [7, .8], [12, 1.6], [15, 2.4], [14, 4], [7, 4.8], [-4, 6.4], [8, 7.2], [12, 8], [10, 9.6], [7, 11.2], [0, 12.8], [12, 13]], casa: [[3, 0], [10, .7], [15, 1.4], [19, 2.1], [17, 3.5], [15, 4.2], [-2, 5.6], [10, 6.3], [14, 7], [17, 7.7], [15, 9.1], [0, 11.2], [7, 11.9], [12, 12.6], [15, 13.3], [19, 14], [3, 16.8], [10, 17.1], [15, 17.4], [22, 17.7]] }[que] || []; for (const [n, d] of S) cuerda(110 * 2 ** (n / 12), t + d, .20, Math.sin(n) * .25); }

export const mudo = () => !!ac && ac.state !== 'running';
