// Sonido: muestras propias del tren (herramientas/sonidos.py), efectos hechos en el momento y música de Kevin MacLeod.
import { clamp, G } from './nucleo.js';
let A, mas, ruido, sil = false; export const son = { vol: 1 }; const pistas = {}, bucle = {}, buf = {}, vueltas = {}; let busT, busC, filT, ecoT, ecoV, sil0 = null;
export function enciende() {
  if (A) { A.resume(); return; } const C = window.AudioContext || window.webkitAudioContext; if (!C) return; A = new C(); mas = A.createGain(); mas.gain.value = sil ? 0 : 1; const cp = A.createDynamicsCompressor(); mas.connect(cp).connect(A.destination);
  ruido = A.createBuffer(1, A.sampleRate * 2, A.sampleRate); const d = ruido.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const L = (n, tipo, f, q) => { const s = A.createBufferSource(); s.buffer = ruido; s.loop = true; const b = A.createBiquadFilter(); b.type = tipo; b.frequency.value = f; b.Q.value = q; const g = A.createGain(); g.gain.value = 0; s.connect(b).connect(g).connect(mas); s.start(0, Math.random()); bucle[n] = { b, g }; };
  L('alud', 'lowpass', 120, .5);
  // el tren pasa por un filtro (adentro se oye apagado) y por el eco del túnel
  busT = A.createGain(); filT = A.createBiquadFilter(); filT.type = 'lowpass'; filT.frequency.value = 18000; filT.Q.value = .3; busT.connect(filT).connect(mas); busC = A.createGain(); busC.connect(mas);
  const con = A.createConvolver(), h = A.createBuffer(2, A.sampleRate * 2.4, A.sampleRate); for (let c = 0; c < 2; c++) { const q = h.getChannelData(c); let l = 0; for (let i = 0; i < q.length; i++) { const u = i / q.length; l += ((Math.random() * 2 - 1) - l) * (.5 - .4 * u); q[i] = l * (1 - u) ** 3.2; } } con.buffer = h; ecoT = A.createGain(); ecoT.gain.value = 0; filT.connect(ecoT); busC.connect(ecoT); ecoT.connect(con).connect(mas);
  const va = A.createDelay(2), vg = A.createGain(); va.delayTime.value = .9; vg.gain.value = .2; ecoV = A.createGain(); ecoV.connect(va).connect(vg).connect(mas); // eco de la montaña
  carga();
  for (const n of ['titulo', 'viaje', 'acordeon', 'carta']) { const e = new Audio(`./musica/${n}.mp3`); e.loop = true; e.preload = 'auto'; e.crossOrigin = 'anonymous'; const g = A.createGain(); g.gain.value = 0; A.createMediaElementSource(e).connect(g).connect(mas); pistas[n] = { e, g }; }
}
export function musica(n, vol = .5) { if (!A) { musica.pend = [n, vol]; return; } for (const k in pistas) { const p = pistas[k], v = k === n ? vol : 0; p.g.gain.cancelScheduledValues(A.currentTime); p.g.gain.setTargetAtTime(v, A.currentTime, v ? .8 : .6); if (v) p.e.play().catch(() => { }); else setTimeout(() => { if (p.g.gain.value < .02) p.e.pause(); }, 3200); } }
export const mudo = m => { sil = m; if (mas) mas.gain.setTargetAtTime(m ? 0 : 1, A.currentTime, .05); };
export const pausaAudio = p => A && (p ? A.suspend() : A.resume());
export function nivel(n, g, f) { const b = bucle[n]; if (!b) return; b.g.gain.setTargetAtTime(g, A.currentTime, .12); if (f) b.b.frequency.setTargetAtTime(f, A.currentTime, .15); }
function soplo(f, q, dur, vol, tipo = 'bandpass', at = .008, f2) { if (!A) return; const t = A.currentTime, s = A.createBufferSource(); s.buffer = ruido; const b = A.createBiquadFilter(); b.type = tipo; b.frequency.setValueAtTime(f, t); if (f2) b.frequency.exponentialRampToValueAtTime(f2, t + dur); b.Q.value = q; const g = A.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + at); g.gain.exponentialRampToValueAtTime(.0008, t + dur); s.connect(b).connect(g).connect(mas); s.start(t, Math.random()); s.stop(t + dur + .05); }
function nota(f, dur, vol, tipo = 'sine', at = .01, f2, ret = 0) { if (!A) return; const t = A.currentTime + ret, o = A.createOscillator(), g = A.createGain(); o.type = tipo; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + at); g.gain.exponentialRampToValueAtTime(.0008, t + dur); o.connect(g).connect(mas); o.start(t); o.stop(t + dur + .05); return o; }
export const fx = {
  /** Una muestra suelta: nombre, volumen, tono y, si se quiere, cuánto dura. */
  uno: (n, v = .6, r = 1, d = 0, bus) => { if (!A || !buf[n]) return; const s = A.createBufferSource(), g = A.createGain(), q = A.currentTime; s.buffer = buf[n]; s.playbackRate.value = r * (1 + (Math.random() - .5) * .04); g.gain.value = v; if (d) { g.gain.setValueAtTime(v, q); g.gain.exponentialRampToValueAtTime(.0008, q + d); } s.connect(g).connect(bus || busC); s.start(q); if (d) s.stop(q + d + .02); },
  chuf: (k, n, v) => { const q = clamp(v / 20); fx.uno('chuf' + (n * 7 + (n >> 2)) % 4, (n % 4 ? .8 : 1) * (.22 + .85 * k), .94 + q * .22 - k * .05, 1.15 - q * .72, busT); },
  clac: (k, n) => { fx.uno('junta' + n % 2, .5 * k, .92 + Math.random() * .1, 0, busT); }, tabla: () => { soplo(260, 1.4, .07, .07); soplo(900, 1, .03, .03); }, paso: () => { soplo(1500 + Math.random() * 700, .8, .11, .055); soplo(420, 1, .08, .05); },
  campana: () => fx.uno('campana', .5, 1, 0, busT), iglesia: () => { for (const [f, v, d] of [[196, .1, 4], [392, .06, 3], [470, .05, 2.2], [588, .03, 2]]) nota(f, d, v); },
  cencerro: () => { nota(820 + Math.random() * 90, .35, .035, 'triangle'); nota(1330, .2, .015, 'triangle'); }, muu: () => { const o = nota(150, 1.3, .1, 'sawtooth', .15, 108); if (o) nota(300, 1.2, .03, 'triangle', .15, 214); },
  ladra: () => { for (const r of [0, .24]) { nota(330, .13, .16, 'sawtooth', .008, 135, r); nota(210, .15, .14, 'square', .008, 95, r); } soplo(800, 1, .12, .12); },
  toma: () => { [784, 988, 1175].forEach((f, i) => nota(f, .4, .07, 'triangle', .01, 0, i * .08)); }, logro: () => { [523, 659, 784, 1046].forEach((f, i) => nota(f, .7, .08, 'triangle', .01, 0, i * .12)); }, clic: () => nota(520, .07, .04, 'triangle'), cava: () => soplo(900 + Math.random() * 500, .7, .16, .12), susto: () => { nota(420, .4, .05, 'triangle', .02, 250); }, trueno: (v = .9) => { if (buf.trueno) fx.uno('trueno', v, 1, 0, mas); else soplo(90, .4, 3.5, .9, 'lowpass', .5); }, carga: () => soplo(3000, .5, .6, .08, 'highpass', .02),
};

/* ---------- muestras ---------- */
const NOM = ['chuf0', 'chuf1', 'chuf2', 'chuf3', 'silbato', 'rodar', 'fuego', 'vapor', 'chirrido', 'viento', 'junta0', 'junta1', 'campana', 'palanca', 'boton', 'puerta', 'carbon', 'valvula', 'trueno'], LAZO = { rodar: 0, viento: 0, chirrido: 0, vapor: 0, fuego: 1 };
async function carga() { await Promise.all(NOM.map(async n => { try { buf[n] = await A.decodeAudioData(await (await fetch(`./sonidos/${n}.mp3`)).arrayBuffer()); } catch (e) { console.warn('sin sonido ' + n); } }));
  for (const n in LAZO) if (buf[n]) { const s = A.createBufferSource(), g = A.createGain(); s.buffer = cose(buf[n], .08, buf[n].duration - .08, .05); s.loop = true; s.loopStart = .08; s.loopEnd = buf[n].duration - .08; g.gain.value = 0; s.connect(g).connect(LAZO[n] ? busC : n === 'viento' ? mas : busT); s.start(0, .1 + Math.random()); vueltas[n] = { s, g }; } if (buf.silbato) buf.silbato = cose(buf.silbato, 1.1, 4.5, .25); }
/** Funde el final del lazo con lo que hay antes de su inicio: así la vuelta no truena. */
function cose(b, i, f, d) { const o = A.createBuffer(1, b.length, b.sampleRate), x = o.getChannelData(0), y = b.getChannelData(0), n = Math.min(d, i) * b.sampleRate | 0, I = i * b.sampleRate | 0, Q = f * b.sampleRate | 0; x.set(y); for (let k = 0; k < n; k++) { const w = k / n; x[Q - n + k] = y[Q - n + k] * Math.sqrt(1 - w) + y[I - n + k] * Math.sqrt(w); } return o; }
const lazo = (n, g, r) => { const l = vueltas[n]; if (!l) return; l.g.gain.setTargetAtTime(g, A.currentTime, .09); if (r) l.s.playbackRate.setTargetAtTime(r, A.currentTime, .1); };
/** El silbato suena mientras lo jalas. */
export function silbato(on) { if (!A || !buf.silbato) return; const t = A.currentTime; if (on) { if (sil0) return; const s = A.createBufferSource(), g = A.createGain(); s.buffer = buf.silbato; s.loop = true; s.loopStart = 1.1; s.loopEnd = 4.5; g.gain.value = .5; s.connect(g); g.connect(busT); g.connect(ecoV); s.start(); sil0 = { s, g }; } else if (sil0) { const { s, g } = sil0; sil0 = null; s.playbackRate.setTargetAtTime(.93, t, .1); g.gain.setTargetAtTime(0, t, .075); s.stop(t + .6); } }
let sj = false; export const jala = v => { sj = v; silbato(v); }; export const silbando = () => sj;
/** Mezcla continua. o: velocidad, vapor, freno, lejos (0 a 1), dentro, ventana, cueva, fuego, purga… */
export function mezcla(o) {
  if (!A || !busT) return; const v = Math.abs(o.v), q = clamp(v / 22), d = o.cerca, t = A.currentTime; filT.frequency.setTargetAtTime(o.dentro ? 1500 + o.ventana * 9000 : o.vagon ? 900 : 17000 * (.25 + .75 * d), t, .12); busT.gain.setTargetAtTime(d * (o.dentro ? .85 + o.ventana * .25 : o.vagon ? .7 : 1), t, .12); ecoT.gain.setTargetAtTime(o.cueva * .5, t, .3);
  lazo('rodar', Math.min(1, v / 3) * (.1 + .55 * q) * (1 + .5 * o.patina), .72 + q * .55); lazo('vapor', (o.purga || o.seguro ? .5 : 0) + (v < .3 ? .035 : 0) + o.acel * .035, o.purga ? .9 : 1.12); lazo('chirrido', o.freno > .25 && v > .3 && v < 13 ? (o.emerg ? .5 : .2) * o.freno * clamp((13 - v) / 5) * clamp(v / 1.2) : 0, .82 + v * .02);
  lazo('viento', (.05 + o.nevada * .28 + q * q * (o.dentro ? .1 + .5 * o.ventana : .22)) * (1 - o.cueva * .8) * (o.vagon ? .3 : 1), .8 + q * .35 + o.nevada * .2); lazo('fuego', o.dentro ? (.05 + .38 * o.horno) * (.3 + o.fuego) : 0, .9 + .2 * o.fuego); nivel('alud', o.alud * .9);
}
