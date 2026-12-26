// Sonido de la PC, hecho en código: lluvia, insectos, pasos en lodo, disparo y latas.
let ac, nz, out, verb;
export function start() {
  if (ac) { ac.resume(); return; } ac = new AudioContext({ latencyHint: 'interactive' }); const n = ac.sampleRate * 3; nz = ac.createBuffer(1, n, ac.sampleRate); const d = nz.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  out = ac.createDynamicsCompressor(); out.threshold.value = -12; out.connect(ac.destination);
  const ir = ac.createBuffer(2, ac.sampleRate * 2.4, ac.sampleRate); for (let c = 0; c < 2; c++) { const q = ir.getChannelData(c); let l = 0; for (let i = 0; i < q.length; i++) { const t = i / ac.sampleRate; l += ((Math.random() * 2 - 1) - l) * Math.max(.04, .5 - t * .4); q[i] = l * Math.exp(-t * 2.6) * (t < .05 ? t * 6 : 1) + (Math.abs(t - .42) < .02 ? l * .5 : 0); } } verb = ac.createConvolver(); verb.buffer = ir; const vg = ac.createGain(); vg.gain.value = .9; verb.connect(vg).connect(out);
  loop(700, .5, .055, 'highpass'); loop(420, .4, .06, 'lowpass'); loop(3800, 1.2, .012, 'bandpass'); setInterval(() => { if (ac.state === 'running' && Math.random() < .5) insect(); }, 1700);
}
function loop(f, q, g, type) { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), v = ac.createGain(); s.buffer = nz; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; v.gain.value = g; s.connect(b).connect(v).connect(out); s.start(0, Math.random() * 2); }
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
