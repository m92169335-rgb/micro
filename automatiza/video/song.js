const path = require('path');
const { SR, Bus, reverb, pingpong } = require('./engine/audio/dsp');
const I = require('./engine/audio/instruments'), MIX = require('./engine/audio/mix'), sc = require('./score');
const { T, BEAT, DURATION, m, ev, clock } = sc, N = Math.ceil(DURATION * SR), bus = () => new Bus(N);
const drums = bus(), bass = bus(), pad = bus(), keys = bus(), brass = bus(), fx = bus(), verb = bus(), dly = bus();
const K = I.kick(), CL = I.clap(), HC = [I.hat(false, 11), I.hat(false, 12)], HO = I.hat(true, 14), CR = I.crash(18), kicks = [];
// reloj
for (let i = 0; i < 4; i++) { const w = I.woodTick(i % 2 ? 0.8 : 1); fx.addMono(w, T(0, i), 0.5); verb.addMono(w, T(0, i), 0.35); }
// golpes grandes
const golpe = (t, g = 1) => { fx.addMono(I.subBoom(1.8), t, 0.75 * g); drums.addMono(K, t, 1.1 * g); drums.addMono(CR, t, 0.4 * g, -0.1); const x = I.timpani(m('D2')); fx.addMono(x, t, 0.5 * g); verb.addMono(x, t, 0.4 * g); };
fx.addMono(I.thud(70, 0.14), ev.slam, 0.9); golpe(ev.slam, 0.85); golpe(ev.drop); golpe(ev.abre);
// llega el mensaje
{ const x = I.ting(m('A5')); keys.addMono(x, ev.msg, 0.9); verb.addMono(x, ev.msg, 0.5); drums.addMono(K, ev.msg, 0.55); }
for (let b = 2; b < 3.6; b += 0.5) fx.addMono(I.heartbeat(), T(b, 0.0) + 0.02 + (b === 2 ? BEAT : 0), 0.5);
fx.addMono(I.noiseSweep(ev.silencio - ev.duda, 200, 7000, { q: 0.9, shape: (x) => x * x, pink: true }), ev.duda, 0.45);
// ritmo
clock.eachStep(4, 8, 16, (t, b, s) => {
  if (s % 4 === 0) { if (t !== ev.drop) drums.addMono(K, t, 0.95); kicks.push(t); }
  if (s % 8 === 4) { drums.addMono(CL, t, 0.55); verb.addMono(CL, t, 0.25); }
  if (s % 4 === 2) drums.addMono(HO, t, 0.13, 0.3); else if (s % 2) drums.addMono(HC[(s >> 1) % 2], t, 0.15, -0.3);
});
clock.eachStep(4, 8, 8, (t, b, s) => { const c = sc.chordAt(t); if (c && s % 2) bass.addMono(I.bass(c.bass + 12, BEAT * 0.42, { sub: 0.8 }), t, 0.65); });
bass.addMono(I.bass(m('F1') + 12, 3.6, { bright: 0.3, sub: 1 }), ev.abre, 0.6);
// armonia
for (const c of sc.chords) {
  const fuerte = c.t0 >= ev.drop, dur = c.t1 - c.t0;
  for (const n of c.notes) {
    const p = I.padNote(n, dur, fuerte ? { cutoff: 2600, attack: 0.03 } : { cutoff: 700, attack: 0.5, release: 0.8 }); pad.addStereo(p.L, p.R, c.t0, 0.09);
    if (fuerte) { const s = I.strings(n + 12, dur, { attack: 0.06, release: 0.5, bright: 1 }); pad.addStereo(s.L, s.R, c.t0, 0.1); verb.addStereo(s.L, s.R, c.t0, 0.05); }
  }
}
// tema heroico y golpes de cada servicio
const nota = (t, n, d, g = 0.3) => { for (const [k, v] of [[0, g], [-12, g * 0.7]]) { const a = I.brassNote(m(n) + k, d); brass.addStereo(a.L, a.R, t, v); verb.addStereo(a.L, a.R, t, v * 0.35); } };
nota(ev.drop, 'D5', 0.9); nota(T(4, 2), 'F5', 0.45); nota(T(4, 3), 'A5', 0.9); nota(ev.muchos, 'Bb4', 1.8, 0.16);
nota(ev.c1, 'C5', 0.7); nota(ev.c2, 'F5', 0.7); nota(ev.c3, 'E5', 0.7); nota(ev.c4, 'G5', 0.7); nota(ev.abre, 'A5', 1.0, 0.34); nota(ev.precio, 'F5', 2.2, 0.26);
for (const b of sc.burbujas) { const x = I.marimba(b.midi, { thock: 0.4 }); keys.addMono(x, b.t, 0.55, b.yo ? 0.35 : -0.35); verb.addMono(x, b.t, 0.25); dly.addMono(x, b.t, 0.12); }
for (const t of [ev.c1, ev.c2, ev.c3, ev.c4]) { drums.addMono(CL, t, 0.7); fx.addMono(I.thud(90, 0.07), t, 0.7); }
fx.addMono(I.noiseSweep(0.9, 300, 5000, { q: 0.8, pink: true }), ev.abre, 0.3);
{ const x = I.musicBox(m('F6')); keys.addMono(x, ev.precio, 0.4); verb.addMono(x, ev.precio, 0.4); drums.addMono(CR, ev.precio, 0.2, 0.2); }
MIX.sidechain([pad, bass], kicks);
const stems = { drums, bass, pad, keys, brass, fx, verb: reverb(verb, { room: 0.88, damp: 0.3 }), dly: pingpong(dly, BEAT * 0.75, 0.35, 3500) };
const GAIN = { drums: 0.5, bass: 0.7, pad: 2.2, keys: 0.9, brass: 1.7, fx: 0.85, verb: 1, dly: 1 }, out = path.join(__dirname, 'out');
const mix = MIX.mixdown(stems, GAIN, { stemDir: process.env.STEMS ? out : null });
MIX.highpass(mix, 24); MIX.gate(mix, ev.silencio, ev.drop); MIX.fadeOut(mix, DURATION - 1.5, DURATION);
const M = MIX.master(mix, 0.8, undefined, { lufs: -14 });
MIX.writeWav(path.join(out, 'music.wav'), mix); console.log(`musica ${DURATION}s, ${M.lufs.toFixed(1)} LUFS`);
