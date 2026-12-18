// Utilidades, texturas pintadas a mano en canvas, materiales y sonido.
import * as THREE from './three.module.min.js';

/* ---------- números ---------- */
let seed = 7;
export const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
export const reseed = s => { seed = s; };
export const R = (a, b) => a + (b - a) * rnd();
export const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const pick = a => a[Math.floor(rnd() * a.length)];

/* ---------- canvas ---------- */
export function cv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
export function blotch(x, w, h, cells, alpha, mode, lo = 0, hi = 255) {
  const s = cv(cells, cells), sx = s.getContext('2d'), id = sx.createImageData(cells, cells);
  for (let i = 0; i < cells * cells; i++) { const v = lo + (hi - lo) * rnd(); id.data[i * 4] = id.data[i * 4 + 1] = id.data[i * 4 + 2] = v; id.data[i * 4 + 3] = 255; }
  sx.putImageData(id, 0, 0);
  x.save(); x.globalAlpha = alpha; x.globalCompositeOperation = mode; x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
  x.drawImage(s, 0, 0, w, h); x.restore();
}
export function grain(x, w, h, amt) {
  const d = x.getImageData(0, 0, w, h), a = d.data;
  for (let i = 0; i < a.length; i += 4) { const n = (rnd() - .5) * amt; a[i] += n; a[i + 1] += n; a[i + 2] += n; }
  x.putImageData(d, 0, 0);
}
export function texOf(c, rx = 1, ry = 1, srgb = true) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 4;
  return t;
}

/* ---------- imágenes escaneadas (Poly Haven, CC0) ---------- */
export const IMG = {};
export function loadImages(list) {
  return Promise.all(Object.entries(list).map(([k, src]) => new Promise(ok => {
    const im = new Image(); im.onload = () => { IMG[k] = im; ok(); }; im.onerror = () => ok(); im.src = src;
  })));
}
function fromImg(key, w, h, tint, fallback) {
  const c = cv(w, h), x = c.getContext('2d');
  if (IMG[key]) x.drawImage(IMG[key], 0, 0, w, h); else { x.fillStyle = fallback || '#999'; x.fillRect(0, 0, w, h); blotch(x, w, h, 40, .4, 'overlay', 60, 200); }
  if (tint) { x.globalCompositeOperation = 'multiply'; x.fillStyle = tint; x.fillRect(0, 0, w, h); x.globalCompositeOperation = 'source-over'; }
  return c;
}

/* ---------- texturas pintadas ---------- */
function feltCanvas(base, fib) {
  const w = 512, h = 512, c = fromImg('dirt', w, h, null, base), x = c.getContext('2d');
  // el escaneo de tierra solo aporta la variación; el color es de fieltro
  x.globalCompositeOperation = 'color'; x.fillStyle = base; x.fillRect(0, 0, w, h);
  x.globalCompositeOperation = 'soft-light'; x.fillStyle = base; x.fillRect(0, 0, w, h);
  x.globalCompositeOperation = 'source-over';
  blotch(x, w, h, 6, .3, 'multiply', 150, 255);
  for (let i = 0; i < 5000; i++) {
    const px = R(0, w), py = R(0, h), a = R(0, 6.28), L = R(2, 9);
    x.strokeStyle = `rgba(${fib},${R(.05, .2)})`; x.lineWidth = R(.4, 1);
    x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + R(-3, 3), py + R(-3, 3), px + Math.cos(a) * L, py + Math.sin(a) * L); x.stroke();
  }
  grain(x, w, h, 14);
  return c;
}
function skyCanvas(mode) {
  const w = 1024, h = 512, c = cv(w, h), x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, h);
  if (mode === 'q') { g.addColorStop(0, '#34477e'); g.addColorStop(.32, '#7a76ad'); g.addColorStop(.58, '#d99a86'); g.addColorStop(.8, '#f3bf7c'); g.addColorStop(1, '#f8dca0'); }
  else if (mode === 's') { g.addColorStop(0, '#8fb2cf'); g.addColorStop(.5, '#c9d8df'); g.addColorStop(.85, '#e7e1cf'); g.addColorStop(1, '#efe6d0'); }
  else if (mode === 'night') { g.addColorStop(0, '#0d1024'); g.addColorStop(.6, '#1d2346'); g.addColorStop(1, '#3a3552'); }
  else if (mode === 'sea') { g.addColorStop(0, '#9cc0d8'); g.addColorStop(.6, '#d9e4e4'); g.addColorStop(1, '#f1ead6'); }
  x.fillStyle = g; x.fillRect(0, 0, w, h);
  // pinceladas
  for (let i = 0; i < 900; i++) {
    const px = R(-40, w), py = R(0, h), L = R(30, 140), th = R(3, 10);
    const d = x.getImageData(clamp(px | 0, 0, w - 1), py | 0, 1, 1).data;
    const k = R(-18, 18);
    x.fillStyle = `rgba(${clamp(d[0] + k, 0, 255)},${clamp(d[1] + k, 0, 255)},${clamp(d[2] + k * .8, 0, 255)},${R(.25, .6)})`;
    x.beginPath(); x.ellipse(px + L / 2, py, L / 2, th / 2, R(-.06, .06), 0, 6.28); x.fill();
  }
  if (mode === 'q') {
    const sx = w * .72, sy = h * .8;
    const sg = x.createRadialGradient(sx, sy, 10, sx, sy, 260); sg.addColorStop(0, 'rgba(255,240,190,.95)'); sg.addColorStop(.18, 'rgba(255,210,130,.7)'); sg.addColorStop(1, 'rgba(255,170,90,0)');
    x.fillStyle = sg; x.fillRect(0, 0, w, h);
    x.fillStyle = '#fff1c4'; x.beginPath(); x.arc(sx, sy, 46, 0, 6.28); x.fill();
  } else if (mode === 's') {
    const sx = w * .3, sy = h * .12;
    const sg = x.createRadialGradient(sx, sy, 6, sx, sy, 160); sg.addColorStop(0, 'rgba(255,255,245,.9)'); sg.addColorStop(1, 'rgba(255,255,240,0)');
    x.fillStyle = sg; x.fillRect(0, 0, w, h);
    x.fillStyle = '#fffdf2'; x.beginPath(); x.arc(sx, sy, 22, 0, 6.28); x.fill();
  } else if (mode === 'night') {
    for (let i = 0; i < 260; i++) { x.fillStyle = `rgba(255,248,220,${R(.3, 1)})`; const s = R(.8, 2.6); x.fillRect(R(0, w), R(0, h * .75), s, s); }
    x.fillStyle = '#f5ecd0'; x.beginPath(); x.arc(w * .78, h * .2, 30, 0, 6.28); x.fill();
    x.fillStyle = '#1d2346'; x.beginPath(); x.arc(w * .78 + 12, h * .2 - 6, 26, 0, 6.28); x.fill();
  }
  // papel: fibras y manchas
  blotch(x, w, h, 12, .12, 'multiply', 180, 255);
  grain(x, w, h, 10);
  return c;
}
function woolCanvas() { // rizos de lana sin costuras
  const w = 256, h = 256, c = cv(w, h), x = c.getContext('2d');
  x.fillStyle = '#d9d4cc'; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 1400; i++) {
    const px = R(0, w), py = R(0, h), r = R(2, 6), a0 = R(0, 6.28), l = R(.25, .7);
    for (const [dx, dy] of [[0, 0], [w, 0], [-w, 0], [0, h], [0, -h]]) {
      x.strokeStyle = `rgba(${l > .5 ? '255,255,250' : '90,80,70'},${R(.2, .5)})`; x.lineWidth = R(.8, 1.8);
      x.beginPath(); x.arc(px + dx, py + dy, r, a0, a0 + R(2, 5)); x.stroke();
    }
  }
  return c;
}
function cardboardCanvas(col) {
  const w = 512, h = 256, c = cv(w, h), x = c.getContext('2d');
  x.fillStyle = col; x.fillRect(0, 0, w, h);
  blotch(x, w, h, 8, .35, 'multiply', 140, 255);
  for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(${rnd() < .5 ? '40,30,20' : '255,240,220'},${R(.05, .2)})`; x.beginPath(); x.ellipse(R(0, w), R(0, h), R(4, 22), R(2, 7), R(-.3, .3), 0, 6.28); x.fill(); }
  grain(x, w, h, 12);
  return c;
}
function paperCanvas() {
  const w = 256, h = 256, c = cv(w, h), x = c.getContext('2d');
  x.fillStyle = '#efe2c2'; x.fillRect(0, 0, w, h);
  blotch(x, w, h, 6, .3, 'multiply', 170, 255);
  x.strokeStyle = 'rgba(60,40,20,.55)'; x.lineWidth = 2;
  for (let y = 40; y < h - 30; y += 16) { x.beginPath(); x.moveTo(30, y); for (let px = 30; px < w - 30; px += 8) x.lineTo(px, y + R(-1.5, 1.5)); x.stroke(); }
  grain(x, w, h, 10);
  return c;
}
function bookCanvas(col) {
  const w = 128, h = 256, c = cv(w, h), x = c.getContext('2d');
  x.fillStyle = col; x.fillRect(0, 0, w, h);
  blotch(x, w, h, 6, .4, 'multiply', 120, 255);
  x.fillStyle = 'rgba(220,180,90,.85)';
  for (const y of [30, 50, h - 50, h - 30]) x.fillRect(10, y, w - 20, 5);
  x.fillRect(26, 90, w - 52, 50);
  grain(x, w, h, 18);
  return c;
}

/* ---------- materiales ---------- */
export const M = {};
export const TX = {};
const std = o => new THREE.MeshStandardMaterial(o);
export function buildMaterials() {
  const wood = fromImg('madera', 768, 768, null, '#c79a74');
  TX.wood = texOf(wood, 1, 1);
  const linen = fromImg('rough_linen', 512, 512, null, '#ddd');
  TX.linen = texOf(linen, 3, 3); TX.linenB = texOf(linen, 3, 3, false);
  const wool = woolCanvas();
  TX.wool = texOf(wool, 1, 1); TX.woolB = texOf(wool, 1, 1, false);
  const metal = fromImg('metal_plate', 512, 512, null, '#999');
  TX.metal = texOf(metal, 1, 1); TX.metalB = texOf(metal, 1, 1, false);
  const plaster = fromImg('white_plaster_rough_01', 512, 512, null, '#eee');
  TX.plaster = texOf(plaster, 1, 1); TX.plasterB = texOf(plaster, 1, 1, false);
  TX.felt = texOf(feltCanvas('#b28b58', '255,235,190'), 10, 3);
  TX.sand = texOf(feltCanvas('#e2cc9c', '255,250,235'), 10, 3);
  TX.feltGreen = texOf(feltCanvas('#7f8a4a', '230,240,190'), 4, 4);
  TX.sky = { q: texOf(skyCanvas('q')), s: texOf(skyCanvas('s')), night: texOf(skyCanvas('night')), sea: texOf(skyCanvas('sea')) };
  TX.card = texOf(cardboardCanvas('#b78f5e'), 2, 1);
  TX.paper = texOf(paperCanvas());

  M.wood = std({ map: TX.wood, color: '#f1d6bd', roughness: .72 });
  M.woodFace = std({ map: TX.wood, color: '#f6d2bb', roughness: .7 });
  M.woodDark = std({ map: TX.wood, color: '#8a5e44', roughness: .78 });
  M.woodRaw = std({ map: TX.wood, color: '#c9a27c', roughness: .85 });
  M.bead = new THREE.MeshPhysicalMaterial({ color: '#080605', roughness: .08, clearcoat: 1, clearcoatRoughness: .03 });
  M.nose = std({ map: TX.wood, color: '#e9a896', roughness: .6 });
  M.carve = std({ color: '#3a2418', roughness: .9 });
  M.mouth = std({ color: '#5a2a22', roughness: .8 });
  M.tin = std({ bumpMap: TX.metalB, bumpScale: 1.5, color: '#bdb8ae', metalness: .7, roughness: .38, envMapIntensity: 1.4 });
  M.brass = std({ color: '#d9a548', metalness: .85, roughness: .3, side: THREE.DoubleSide, envMapIntensity: 1.5 });
  M.gold = std({ map: TX.metal, color: '#f2c14e', metalness: 1, roughness: .22, emissive: '#3a2400' });
  M.plaster = std({ map: TX.plaster, bumpMap: TX.plasterB, bumpScale: 2, color: '#f2ebdc', roughness: .95 });
  M.felt = std({ map: TX.felt, roughness: 1 });
  M.feltGreen = std({ map: TX.feltGreen, roughness: 1 });
  M.card = std({ map: TX.card, roughness: .95 });
  M.paper = std({ map: TX.paper, roughness: .9, side: THREE.DoubleSide });
  M.string = std({ color: '#d8cfbf', roughness: 1 });
  M.black = std({ color: '#1b1714', roughness: .9 });
  M.fire = new THREE.MeshBasicMaterial({ color: '#ffb347' });
  M.fireCore = new THREE.MeshBasicMaterial({ color: '#fff1b0' });
  M.glass = new THREE.MeshPhysicalMaterial({ color: '#cfe8ff', metalness: .2, roughness: .05, transmission: .6, transparent: true, opacity: .7 });
  M.mirror = std({ color: '#e8f0f6', metalness: 1, roughness: .08 });
  M.water = std({ color: '#4f7f99', roughness: .25, metalness: .2 });
}
const clothCache = {}, woolCache = {}, paintCache = {}, bookCache = {};
export function cloth(color) { return clothCache[color] ||= std({ map: TX.linen, bumpMap: TX.linenB, bumpScale: 1.5, color, roughness: 1 }); }
export function woolM(color) { return woolCache[color] ||= std({ map: TX.wool, bumpMap: TX.woolB, bumpScale: 3, color, roughness: 1 }); }
export function paint(color, rough = .7) { return paintCache[color + rough] ||= std({ map: TX.wood, color, roughness: rough }); }
export function bookM(color) { return bookCache[color] ||= std({ map: texOf(bookCanvas(color)), roughness: .8 }); }

/* ---------- sonido (todo hecho con Web Audio) ---------- */
export const AU = { c: null, on: true, m: null };
export function audioInit() {
  if (AU.c) { if (AU.c.state === 'suspended') AU.c.resume(); return; }
  const C = new (window.AudioContext || window.webkitAudioContext)();
  AU.c = C;
  AU.m = C.createGain(); AU.m.gain.value = AU.on ? .9 : 0;
  const comp = C.createDynamicsCompressor(); AU.m.connect(comp).connect(C.destination);
  // reverberación de cuarto chico
  const len = C.sampleRate * 1.6, ir = C.createBuffer(2, len, C.sampleRate);
  for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3); }
  AU.rv = C.createConvolver(); AU.rv.buffer = ir; const rg = C.createGain(); rg.gain.value = .35; AU.rv.connect(rg).connect(AU.m);
  AU.noise = C.createBuffer(1, C.sampleRate * 2, C.sampleRate);
  { const d = AU.noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  // bus de música (se filtra según los ojos)
  AU.mus = C.createGain(); AU.mus.gain.value = .55;
  AU.musF = C.createBiquadFilter(); AU.musF.type = 'lowpass'; AU.musF.frequency.value = 9000;
  AU.mus.connect(AU.musF); out(AU.musF, 1, .8);
  // viento
  const ws = C.createBufferSource(); ws.buffer = AU.noise; ws.loop = true;
  const wf = C.createBiquadFilter(); wf.type = 'bandpass'; wf.frequency.value = 420; wf.Q.value = .6;
  AU.wind = C.createGain(); AU.wind.gain.value = 0; ws.connect(wf).connect(AU.wind).connect(AU.m); ws.start();
  AU.windF = wf;
  musicLoop();
}
export function setSound(on) { AU.on = on; if (AU.m) AU.m.gain.setTargetAtTime(on ? .9 : 0, AU.c.currentTime, .05); }
function out(node, dry = 1, wet = .5) {
  const a = AU.c.createGain(); a.gain.value = dry; node.connect(a).connect(AU.m);
  const b = AU.c.createGain(); b.gain.value = wet; node.connect(b).connect(AU.rv);
}
const ksCache = new Map();
function ksBuffer(f) {
  const key = Math.round(f);
  if (ksCache.has(key)) return ksCache.get(key);
  const C = AU.c, sr = C.sampleRate, len = Math.floor(sr * 2.2), b = C.createBuffer(1, len, sr), d = b.getChannelData(0);
  const N = Math.max(2, Math.round(sr / f)), buf = new Float32Array(N);
  for (let i = 0; i < N; i++) buf[i] = Math.random() * 2 - 1;
  let p = 0;
  for (let i = 0; i < len; i++) { const nx = (p + 1) % N; const v = (buf[p] + buf[nx]) * .5 * .996; d[i] = buf[p]; buf[p] = v; p = nx; }
  ksCache.set(key, b); return b;
}
export function pluck(f, when = 0, v = .25, dest) {
  if (!AU.c) return;
  const C = AU.c, s = C.createBufferSource(); s.buffer = ksBuffer(f);
  const g = C.createGain(); g.gain.value = v; s.connect(g).connect(dest || AU.mus);
  s.start(C.currentTime + when);
}
// guitarra: cadencia andaluza que se repite muy suave
const NOTE = n => 220 * Math.pow(2, (n - 9) / 12); // n: semitonos desde C3 (A3 = 9)
const CHORDS = [[9, 16, 21, 24], [7, 14, 19, 23], [5, 12, 17, 21], [4, 11, 16, 20]];
AU.mood = 'q';
function musicLoop() {
  let bar = 0;
  const step = () => {
    if (!AU.c) return;
    if (AU.musicOn !== false) {
      const ch = CHORDS[bar % 4], C0 = 0;
      if (AU.mood === 'q') {
        // rasgueo + arpegio
        ch.forEach((n, i) => pluck(NOTE(n - 12), C0 + i * .025, .14));
        [0, 1, 2, 3, 2, 1].forEach((k, i) => pluck(NOTE(ch[k]), .4 + i * .32, .11));
      } else if (AU.mood === 's') {
        pluck(NOTE(ch[0] - 12), 0, .14);
        [1, 2, 3].forEach((k, i) => pluck(NOTE(ch[k]), .6 + i * .6, .08));
      } else if (AU.mood === 'sad') {
        pluck(NOTE(ch[0] - 12), 0, .1); pluck(NOTE(ch[2]), 1.0, .06);
      }
    }
    bar++;
    setTimeout(step, 2200);
  };
  step();
}
export function setMood(m) { AU.mood = m; }
export function musicEyes(e) { if (AU.c) AU.musF.frequency.setTargetAtTime(lerp(9000, 1400, e), AU.c.currentTime, .08); }
export function windSet(v) { if (AU.c) AU.wind.gain.setTargetAtTime(v, AU.c.currentTime, .3); }
export function noiseHit(when, dur, f0, f1, v, type = 'bandpass', q = 1.2) {
  if (!AU.c) return;
  const C = AU.c, t = C.currentTime + when, s = C.createBufferSource(); s.buffer = AU.noise;
  const f = C.createBiquadFilter(); f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
  const g = C.createGain(); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
  s.connect(f).connect(g); out(g, 1, .4); s.start(t, Math.random()); s.stop(t + dur + .05);
}
function tone(f, when, dur, v, type = 'sine', f1) {
  const C = AU.c, t = C.currentTime + when, o = C.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t);
  if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  const g = C.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .01); g.gain.exponentialRampToValueAtTime(.001, t + dur);
  o.connect(g); out(g, 1, .4); o.start(t); o.stop(t + dur + .05); return o;
}
export const SFX = {
  click() { noiseHit(0, .05, 2600, 1800, .25); noiseHit(.01, .04, 900, 700, .15); },
  wood() { noiseHit(0, .08, 1400, 600, .35); if (AU.c) tone(R(320, 420), 0, .07, .1, 'triangle'); },
  hoof(v = .25) { if (!AU.c) return; noiseHit(0, .06, 1100, 500, v); noiseHit(.09, .05, 1300, 600, v * .7); },
  step() { noiseHit(0, .05, 700, 300, .12); },
  thud() { if (!AU.c) return; tone(110, 0, .25, .4, 'sine', 40); noiseHit(0, .2, 400, 80, .4, 'lowpass'); },
  clang() { if (!AU.c) return; [523, 1187, 1730, 2511].forEach((f, i) => tone(f * R(.98, 1.02), 0, .9 - i * .15, .08, 'sine')); noiseHit(0, .1, 3000, 2000, .3); },
  whoosh() { noiseHit(0, .45, 300, 2400, .25, 'bandpass', .8); },
  pop() { if (!AU.c) return; tone(600, 0, .08, .12, 'sine', 1200); },
  coin(k = 0) { if (!AU.c) return; tone(880 * Math.pow(1.06, k), 0, .25, .1, 'triangle'); tone(1320 * Math.pow(1.06, k), .05, .3, .06, 'sine'); },
  page() { noiseHit(0, .25, 2500, 5000, .18, 'highpass', .7); if (AU.c) { tone(784, .05, .4, .07, 'triangle'); tone(1175, .15, .5, .06, 'triangle'); } },
  baa() { if (!AU.c) return; const o = tone(R(380, 460), 0, .7, .06, 'sawtooth', R(330, 380)); const C = AU.c, l = C.createOscillator(), lg = C.createGain(); l.frequency.value = 22; lg.gain.value = 25; l.connect(lg).connect(o.frequency); l.start(); l.stop(C.currentTime + .8); },
  roar() { if (!AU.c) return; noiseHit(0, 1.6, 300, 90, .6, 'lowpass', 2); tone(70, 0, 1.4, .25, 'sawtooth', 50); },
  yawn() { if (!AU.c) return; tone(180, 0, 1.2, .18, 'sawtooth', 90); noiseHit(0, 1.1, 500, 200, .2, 'lowpass'); },
  crackle() { for (let i = 0; i < 6; i++) noiseHit(R(0, .5), .03, R(2000, 5000), 1000, R(.05, .2)); },
  laugh(n = 4) { for (let i = 0; i < n; i++) voice(R(150, 320), R(0, .6), 'ja'); },
  fanfare() { if (!AU.c) return; [0, 4, 7, 12].forEach((s, i) => tone(392 * Math.pow(2, s / 12), i * .14, .5, .08, 'square')); },
  sad() { if (!AU.c) return; [0, -2, -4, -5].forEach((s, i) => pluck(NOTE(9 + s), i * .45, .18)); },
  win() { if (!AU.c) return; [0, 4, 7, 12, 16].forEach((s, i) => pluck(NOTE(9 + s), i * .09, .2)); },
  splash() { noiseHit(0, .6, 1800, 300, .35, 'lowpass'); },
  chain() { for (let i = 0; i < 5; i++) noiseHit(i * .07, .05, 4500, 3000, .12, 'highpass'); },
  bell() { if (!AU.c) return; [1, 2.76, 5.4].forEach((m, i) => tone(330 * m, 0, 2 - i * .5, .07, 'sine')); },
  jingle() { if (!AU.c) return; for (let i = 0; i < 4; i++) [1, 2.76].forEach(m => tone(1400 * m * R(.97, 1.03), i * .06, .3, .025, 'sine')); },
  meow() { if (!AU.c) return; const f = R(520, 700); tone(f, 0, .18, .06, 'sawtooth', f * 1.4); tone(f * 1.4, .16, .4, .06, 'sawtooth', f * .8); },
  oink() { if (!AU.c) return; tone(R(110, 150), 0, .2, .12, 'sawtooth', R(80, 100)); noiseHit(0, .18, 700, 300, .14, 'lowpass'); },
  water() { noiseHit(0, 1.4, 700, 500, .18, 'lowpass', 1); },
  bonk() { if (!AU.c) return; tone(95, 0, .3, .35, 'sine', 45); noiseHit(0, .12, 900, 200, .35, 'lowpass'); noiseHit(.02, .08, 2200, 1500, .12); },
};
// voces de muñeco: murmullos sin palabras, una sílaba por palabra
export function voice(pitch, when = 0, word = 'la') {
  if (!AU.c || !AU.on) return;
  const C = AU.c, t = C.currentTime + when, dur = clamp(.07 + word.length * .025, .08, .26);
  const o = C.createOscillator(); o.type = 'sawtooth';
  const p = pitch * R(.92, 1.1);
  o.frequency.setValueAtTime(p, t); o.frequency.linearRampToValueAtTime(p * R(.85, 1.15), t + dur);
  const f1 = C.createBiquadFilter(); f1.type = 'bandpass'; f1.frequency.value = R(500, 900); f1.Q.value = 3;
  const f2 = C.createBiquadFilter(); f2.type = 'bandpass'; f2.frequency.value = R(1200, 2200); f2.Q.value = 4;
  const g = C.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.16, t + .02); g.gain.setValueAtTime(.16, t + dur - .03); g.gain.linearRampToValueAtTime(0, t + dur);
  o.connect(f1); o.connect(f2); f1.connect(g); f2.connect(g); out(g, 1, .25);
  o.start(t); o.stop(t + dur + .02);
}
