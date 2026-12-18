// Motor: render, materiales caricatura, contorno, brillos, partículas, controles y sonido.
import * as THREE from './three.module.min.js';
export { THREE };

// ---------- Utilidades ----------
export const rand = (a = 0, b = 1) => a + Math.random() * (b - a);
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
export function angLerp(a, b, t) {
  let d = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (d < -Math.PI) d += Math.PI * 2;
  return a + d * t;
}
// Ruido determinista sencillo
export function hash(x, y) { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); }
export function noise2(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return lerp(lerp(a, b, u), lerp(c, d, u), v);
}
export function fbm(x, y) { return noise2(x, y) * 0.55 + noise2(x * 2.1, y * 2.1) * 0.3 + noise2(x * 4.3, y * 4.3) * 0.15; }

// ---------- Render ----------
export const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
const isMobile = matchMedia('(pointer: coarse)').matches;
export const IS_MOBILE = isMobile;
renderer.setPixelRatio(Math.min(devicePixelRatio, isMobile ? 1.5 : 2));
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

export const camera = new THREE.PerspectiveCamera(42, innerWidth / innerHeight, 0.1, 400);
addEventListener('resize', () => {
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
});

// ---------- Materiales caricatura ----------
function makeGradient(steps) {
  const data = new Uint8Array(steps.length * 4);
  steps.forEach((v, i) => { data[i * 4] = data[i * 4 + 1] = data[i * 4 + 2] = v; data[i * 4 + 3] = 255; });
  const t = new THREE.DataTexture(data, steps.length, 1, THREE.RGBAFormat);
  t.minFilter = t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true;
  return t;
}
const GRAD = makeGradient([70, 150, 220, 255]);
const matCache = new Map();
export function toon(color, opts = {}) {
  const key = color + JSON.stringify(opts);
  if (!opts.unique && matCache.has(key)) return matCache.get(key);
  const m = new THREE.MeshToonMaterial({ color, gradientMap: GRAD, ...opts.params });
  if (opts.emissive) { m.emissive = new THREE.Color(opts.emissive); m.emissiveIntensity = opts.ei ?? 1; }
  if (opts.map) m.map = opts.map;
  if (opts.vc) m.vertexColors = true;
  if (!opts.unique) matCache.set(key, m);
  return m;
}
export function basic(color, opts = {}) { return new THREE.MeshBasicMaterial({ color, ...opts }); }

// Contorno negro (casco invertido empujado por la normal)
const outlineMat = new THREE.MeshBasicMaterial({ color: 0x07040a, side: THREE.BackSide });
outlineMat.onBeforeCompile = (s) => {
  s.uniforms.thick = { value: 0.045 };
  s.vertexShader = 'uniform float thick;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed += normal * thick;');
};
export function outline(group) {
  const add = [];
  group.traverse((o) => { if (o.isMesh && !o.userData.noOutline && !o.material.transparent && o.material !== outlineMat) add.push(o); });
  for (const o of add) { const m = new THREE.Mesh(o.geometry, outlineMat); m.userData.noOutline = true; m.castShadow = false; o.add(m); }
  return group;
}
export function shadows(group, cast = true, recv = false) {
  group.traverse((o) => { if (o.isMesh && !o.userData.noOutline) { o.castShadow = cast; o.receiveShadow = recv; } });
  return group;
}

// ---------- Texturas hechas con código ----------
function canvasTex(w, h, draw, repeat) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat, repeat); }
  t.anisotropy = 4;
  return t;
}
export const glowTex = canvasTex(128, 128, (g, w) => {
  const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.18, 'rgba(255,255,255,0.75)');
  gr.addColorStop(0.45, 'rgba(255,255,255,0.18)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, w, w);
});
export const dotTex = canvasTex(32, 32, (g, w) => {
  const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.4, 'rgba(255,255,255,0.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, w, w);
});
export const ringTex = canvasTex(256, 256, (g, w) => {
  const gr = g.createRadialGradient(w / 2, w / 2, w * 0.3, w / 2, w / 2, w / 2);
  gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.7, 'rgba(255,255,255,0.9)'); gr.addColorStop(0.85, 'rgba(255,255,255,0.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, w, w);
});
// Suelo con manchas (se tiñe con el color del material)
export function groundTex(seed = 1, rep = 12) {
  return canvasTex(256, 256, (g, w, h) => {
    const img = g.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const n = fbm((x / w) * 8 + seed, (y / h) * 8 + seed * 3);
      const tile = (a, b) => fbm(((x + a) % w) / w * 8 + seed, ((y + b) % h) / h * 8 + seed * 3);
      // mezcla para que se repita sin costura
      const fx = x / w, fy = y / h;
      const v = n * (1 - fx) * (1 - fy) + tile(-w, 0) * fx * (1 - fy) + tile(0, -h) * (1 - fx) * fy + tile(-w, -h) * fx * fy;
      const c = 150 + v * 105 + (hash(x, y) - 0.5) * 18;
      const i = (y * w + x) * 4; img.data[i] = img.data[i + 1] = img.data[i + 2] = clamp(c, 0, 255); img.data[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
  }, rep);
}
export function textTex(lines, opts = {}) {
  const w = opts.w || 1024, h = opts.h || 256;
  return canvasTex(w, h, (g) => {
    g.fillStyle = opts.bg || 'rgba(0,0,0,0)'; g.fillRect(0, 0, w, h);
    g.font = opts.font || `700 ${h / (lines.length + 1)}px Cinzel, Georgia, serif`;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    lines.forEach((l, i) => {
      const y = (h / (lines.length + 1)) * (i + 1);
      g.fillStyle = 'rgba(0,0,0,0.55)'; g.fillText(l, w / 2 + 3, y + 4);
      g.fillStyle = opts.color || '#e8c9a0'; g.fillText(l, w / 2, y);
    });
  });
}

// ---------- Brillos ----------
export function glow(color, size, opacity = 1) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false }));
  s.scale.setScalar(size); s.userData.noOutline = true;
  return s;
}

// ---------- Partículas ----------
// Sistema genérico: cada partícula tiene pos, vel, vida. Se dibuja como Points aditivos.
export class Particles {
  constructor(scene, { max = 400, size = 0.25, color = 0xffaa55, additive = true, gravity = 0, drag = 0, tex = dotTex, opacity = 1 } = {}) {
    this.max = max; this.gravity = gravity; this.drag = drag;
    this.pos = new Float32Array(max * 3); this.vel = new Float32Array(max * 3);
    this.life = new Float32Array(max); this.maxLife = new Float32Array(max); this.col = new Float32Array(max * 3);
    this.geo = new THREE.BufferGeometry();
    this.geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    this.geo.setAttribute('color', new THREE.BufferAttribute(this.col, 3));
    this.mat = new THREE.PointsMaterial({ size, map: tex, vertexColors: true, transparent: true, opacity, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, sizeAttenuation: true });
    this.points = new THREE.Points(this.geo, this.mat); this.points.frustumCulled = false;
    this.base = new THREE.Color(color); this.i = 0;
    for (let k = 0; k < max; k++) this.pos[k * 3 + 1] = -999;
    scene.add(this.points);
  }
  emit(x, y, z, vx, vy, vz, life, color) {
    const i = this.i; this.i = (this.i + 1) % this.max;
    this.pos.set([x, y, z], i * 3); this.vel.set([vx, vy, vz], i * 3);
    this.life[i] = this.maxLife[i] = life;
    const c = color ? (color.isColor ? color : new THREE.Color(color)) : this.base;
    this.col.set([c.r, c.g, c.b], i * 3);
  }
  burst(x, y, z, n, speed, life, color, up = 0) {
    for (let k = 0; k < n; k++) {
      const a = Math.random() * Math.PI * 2, e = Math.random() * 2 - 1, s = speed * (0.4 + Math.random() * 0.6);
      const r = Math.sqrt(1 - e * e);
      this.emit(x, y, z, Math.cos(a) * r * s, e * s * 0.6 + up, Math.sin(a) * r * s, life * (0.6 + Math.random() * 0.6), color);
    }
  }
  update(dt) {
    const p = this.pos, v = this.vel, d = Math.exp(-this.drag * dt);
    for (let i = 0; i < this.max; i++) {
      if (this.life[i] <= 0) continue;
      this.life[i] -= dt;
      if (this.life[i] <= 0) { p[i * 3 + 1] = -999; continue; }
      v[i * 3 + 1] -= this.gravity * dt;
      v[i * 3] *= d; v[i * 3 + 1] *= d; v[i * 3 + 2] *= d;
      p[i * 3] += v[i * 3] * dt; p[i * 3 + 1] += v[i * 3 + 1] * dt; p[i * 3 + 2] += v[i * 3 + 2] * dt;
      // apagar al final de la vida
      const f = Math.min(1, this.life[i] / this.maxLife[i] * 3);
      if (f < 1) { this.col[i * 3] *= 0.97; this.col[i * 3 + 1] *= 0.97; this.col[i * 3 + 2] *= 0.97; }
    }
    this.geo.attributes.position.needsUpdate = true; this.geo.attributes.color.needsUpdate = true;
  }
  dispose(scene) { scene.remove(this.points); this.geo.dispose(); this.mat.dispose(); }
}

// ---------- Controles ----------
export const input = { x: 0, z: 0, light: false, roll: false, lightPressed: false, rollPressed: false, any: false, kb: {} };
const keyMap = { KeyW: 'u', ArrowUp: 'u', KeyS: 'd', ArrowDown: 'd', KeyA: 'l', ArrowLeft: 'l', KeyD: 'r', ArrowRight: 'r' };
addEventListener('keydown', (e) => {
  if (e.repeat) return;
  if (keyMap[e.code]) input.kb[keyMap[e.code]] = true;
  if (e.code === 'KeyJ' || e.code === 'KeyE' || e.code === 'Enter') { input.lightPressed = true; input.light = true; }
  if (e.code === 'Space' || e.code === 'ShiftLeft' || e.code === 'KeyK' || e.code === 'ShiftRight') { input.rollPressed = true; input.roll = true; e.preventDefault(); }
  input.any = true;
});
addEventListener('keyup', (e) => {
  if (keyMap[e.code]) input.kb[keyMap[e.code]] = false;
  if (e.code === 'KeyJ' || e.code === 'KeyE' || e.code === 'Enter') input.light = false;
  if (e.code === 'Space' || e.code === 'ShiftLeft' || e.code === 'KeyK' || e.code === 'ShiftRight') input.roll = false;
});
addEventListener('mousedown', (e) => { if (e.target.tagName === 'CANVAS' && e.button === 0) { input.lightPressed = true; } if (e.target.tagName === 'CANVAS' && e.button === 2) input.rollPressed = true; });
addEventListener('contextmenu', (e) => { if (e.target.tagName === 'CANVAS') e.preventDefault(); });
const stick = { id: null, ox: 0, oy: 0, x: 0, y: 0 };
export function setupTouch(zoneEl, knobEl, baseEl, btnLight, btnRoll) {
  const R = 52;
  zoneEl.addEventListener('pointerdown', (e) => {
    if (stick.id !== null) return;
    stick.id = e.pointerId; stick.ox = e.clientX; stick.oy = e.clientY; stick.x = stick.y = 0;
    baseEl.style.left = e.clientX + 'px'; baseEl.style.top = e.clientY + 'px'; baseEl.classList.add('on');
    knobEl.style.transform = 'translate(-50%,-50%)';
    zoneEl.setPointerCapture(e.pointerId);
  });
  zoneEl.addEventListener('pointermove', (e) => {
    if (e.pointerId !== stick.id) return;
    let dx = e.clientX - stick.ox, dy = e.clientY - stick.oy; const l = Math.hypot(dx, dy);
    if (l > R) { dx *= R / l; dy *= R / l; }
    stick.x = dx / R; stick.y = dy / R;
    knobEl.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
  });
  const end = (e) => { if (e.pointerId !== stick.id) return; stick.id = null; stick.x = stick.y = 0; baseEl.classList.remove('on'); };
  zoneEl.addEventListener('pointerup', end); zoneEl.addEventListener('pointercancel', end);
  const hold = (el, k) => {
    el.addEventListener('pointerdown', (e) => { e.preventDefault(); input[k] = true; input[k + 'Pressed'] = true; el.classList.add('down'); });
    const up = () => { input[k] = false; el.classList.remove('down'); };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('pointerleave', up);
  };
  hold(btnLight, 'light'); hold(btnRoll, 'roll');
}
export function readInput() {
  let x = (input.kb.r ? 1 : 0) - (input.kb.l ? 1 : 0), z = (input.kb.d ? 1 : 0) - (input.kb.u ? 1 : 0);
  if (stick.id !== null) { x = stick.x; z = stick.y; }
  if (input.bot) { x = input.bot.x; z = input.bot.z; }
  const l = Math.hypot(x, z); if (l > 1) { x /= l; z /= l; }
  input.x = x; input.z = z;
}
export function consumePresses() { input.lightPressed = false; input.rollPressed = false; }

// ---------- Sonido (todo hecho con código) ----------
class Audio {
  constructor() { this.ctx = null; this.master = null; this.loops = {}; }
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain(); this.master.gain.value = 0.8;
    const comp = this.ctx.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 4;
    this.master.connect(comp); comp.connect(this.ctx.destination);
    // eco/reverberación sencilla
    this.verb = this.ctx.createConvolver(); this.verb.buffer = this.impulse(2.8, 2.5);
    this.verbGain = this.ctx.createGain(); this.verbGain.gain.value = 0.35;
    this.verb.connect(this.verbGain); this.verbGain.connect(this.master);
    const len = this.ctx.sampleRate * 2; const b = this.ctx.createBuffer(1, len, this.ctx.sampleRate); const d = b.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this.noiseBuf = b;
  }
  impulse(sec, decay) {
    const r = this.ctx.sampleRate, len = r * sec, b = this.ctx.createBuffer(2, len, r);
    for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay); }
    return b;
  }
  out(g, wet = 0.3) { g.connect(this.master); if (wet > 0) { const w = this.ctx.createGain(); w.gain.value = wet; g.connect(w); w.connect(this.verb); } }
  noise(dur, { type = 'lowpass', f = 800, f2, q = 1, vol = 0.4, attack = 0.005, wet = 0.3, delay = 0 } = {}) {
    if (!this.ctx) return; const t = this.ctx.currentTime + delay;
    const s = this.ctx.createBufferSource(); s.buffer = this.noiseBuf; s.loop = true;
    const fl = this.ctx.createBiquadFilter(); fl.type = type; fl.frequency.setValueAtTime(f, t); fl.Q.value = q;
    if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + dur);
    const g = this.ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(fl); fl.connect(g); this.out(g, wet); s.start(t, Math.random()); s.stop(t + dur + 0.05);
  }
  tone(freq, dur, { type = 'sine', vol = 0.2, f2, attack = 0.01, wet = 0.3, delay = 0, detune = 0 } = {}) {
    if (!this.ctx) return; const t = this.ctx.currentTime + delay;
    const o = this.ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(freq, t); o.detune.value = detune;
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    const g = this.ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); this.out(g, wet); o.start(t); o.stop(t + dur + 0.05);
  }
  // ---- efectos ----
  step() { this.noise(0.08, { type: 'bandpass', f: rand(300, 500), q: 2, vol: 0.05, wet: 0.05 }); }
  roll() { this.noise(0.35, { type: 'bandpass', f: 600, f2: 200, q: 1, vol: 0.18, wet: 0.1 }); }
  blast() {
    this.noise(0.7, { type: 'bandpass', f: 400, f2: 4000, q: 0.8, vol: 0.35, wet: 0.5 });
    [523, 784, 1046].forEach((f, i) => this.tone(f, 1.4, { type: 'triangle', vol: 0.07, delay: i * 0.03, wet: 0.7 }));
    this.tone(90, 0.5, { type: 'sine', vol: 0.4, f2: 40 });
  }
  hurt() { this.tone(220, 0.3, { type: 'square', vol: 0.12, f2: 80, wet: 0.2 }); this.noise(0.2, { f: 1200, vol: 0.25 }); }
  growl(big = 1) {
    this.noise(0.9 * big, { type: 'lowpass', f: 300, f2: 120, q: 6, vol: 0.5, attack: 0.08, wet: 0.4 });
    this.tone(70 / big, 0.9 * big, { type: 'sawtooth', vol: 0.15, f2: 45, attack: 0.1 });
  }
  yelp() { this.tone(700, 0.25, { type: 'sawtooth', vol: 0.08, f2: 300 }); this.noise(0.3, { type: 'highpass', f: 2000, vol: 0.1 }); }
  fire() { this.noise(1.2, { type: 'bandpass', f: 900, f2: 300, q: 0.7, vol: 0.4, attack: 0.02, wet: 0.3 }); this.tone(120, 0.8, { vol: 0.2, f2: 60 }); }
  ignite() { this.noise(0.6, { type: 'highpass', f: 800, f2: 3000, vol: 0.25, attack: 0.05 }); this.tone(330, 1.5, { type: 'triangle', vol: 0.08, wet: 0.8 }); this.tone(495, 1.5, { type: 'triangle', vol: 0.06, delay: 0.1, wet: 0.8 }); }
  rumble(d = 2.5) { this.noise(d, { type: 'lowpass', f: 140, q: 2, vol: 0.8, attack: 0.3, wet: 0.5 }); this.tone(40, d, { vol: 0.35, attack: 0.3 }); }
  slam() { this.noise(0.8, { type: 'lowpass', f: 400, f2: 60, vol: 0.9, wet: 0.5 }); this.tone(55, 0.7, { vol: 0.6, f2: 30 }); }
  buzz() { this.tone(rand(180, 230), 0.3, { type: 'sawtooth', vol: 0.03, wet: 0 }); }
  pop() { this.tone(900, 0.15, { type: 'square', vol: 0.05, f2: 200 }); this.noise(0.15, { type: 'highpass', f: 1500, vol: 0.1 }); }
  chime() { [659, 880, 1318].forEach((f, i) => this.tone(f, 1.6, { type: 'sine', vol: 0.1, delay: i * 0.09, wet: 0.8 })); }
  heal() { [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.6, { type: 'sine', vol: 0.06, delay: i * 0.06, wet: 0.6 })); }
  whoosh() { this.noise(1.5, { type: 'bandpass', f: 300, f2: 1500, q: 0.6, vol: 0.4, attack: 0.5, wet: 0.4 }); }
  thunder() { this.noise(2.5, { type: 'lowpass', f: 900, f2: 80, q: 1, vol: 0.9, attack: 0.02, wet: 0.7 }); }
  sigh() { this.noise(1.6, { type: 'bandpass', f: 500, f2: 350, q: 4, vol: 0.06, attack: 0.5, wet: 0.9 }); }
  // ---- fondos que se repiten ----
  loop(name, kind, vol) {
    if (!this.ctx) return; if (this.loops[name]) { this.loops[name].g.gain.setTargetAtTime(vol, this.ctx.currentTime, 0.8); return; }
    const g = this.ctx.createGain(); g.gain.value = 0.0001; g.gain.setTargetAtTime(vol, this.ctx.currentTime, 1.2);
    const nodes = [];
    if (kind === 'wind' || kind === 'storm') {
      const s = this.ctx.createBufferSource(); s.buffer = this.noiseBuf; s.loop = true;
      const f = this.ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = kind === 'storm' ? 500 : 350; f.Q.value = 0.8;
      const lfo = this.ctx.createOscillator(); lfo.frequency.value = kind === 'storm' ? 0.23 : 0.11; const lg = this.ctx.createGain(); lg.gain.value = kind === 'storm' ? 350 : 180;
      lfo.connect(lg); lg.connect(f.frequency); s.connect(f); f.connect(g); s.start(); lfo.start(); nodes.push(s, lfo);
    }
    if (kind === 'drone' || kind === 'choir' || kind === 'dread') {
      const base = kind === 'choir' ? [146.8, 220, 293.7, 349.2] : kind === 'dread' ? [55, 58.3, 82.4, 110] : [73.4, 110, 146.8, 174.6];
      base.forEach((fq, i) => {
        const o = this.ctx.createOscillator(); o.type = kind === 'choir' ? 'triangle' : 'sawtooth'; o.frequency.value = fq; o.detune.value = (i - 1.5) * 7;
        const f = this.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = kind === 'choir' ? 900 : 380;
        const og = this.ctx.createGain(); og.gain.value = 0.05;
        const lfo = this.ctx.createOscillator(); lfo.frequency.value = 0.05 + i * 0.031; const lg = this.ctx.createGain(); lg.gain.value = 0.035;
        lfo.connect(lg); lg.connect(og.gain); o.connect(f); f.connect(og); og.connect(g); o.start(); lfo.start(); nodes.push(o, lfo);
      });
    }
    if (kind === 'river') {
      const s = this.ctx.createBufferSource(); s.buffer = this.noiseBuf; s.loop = true;
      const f = this.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 500;
      s.connect(f); f.connect(g); s.start(); nodes.push(s);
    }
    this.out(g, 0.4);
    this.loops[name] = { g, nodes };
  }
  stopLoop(name, t = 1.5) {
    const l = this.loops[name]; if (!l || !this.ctx) return; delete this.loops[name];
    l.g.gain.setTargetAtTime(0.0001, this.ctx.currentTime, t / 3);
    setTimeout(() => l.nodes.forEach((n) => { try { n.stop(); } catch (e) {} }), t * 1000 + 300);
  }
  stopAll() { Object.keys(this.loops).forEach((k) => this.stopLoop(k)); }
}
export const sfx = new Audio();
