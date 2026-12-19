/* =====================================================================
   INTRO DEL ESTUDIO "BOLA" (versión de cine)
   Atardecer en la sierra → una avioneta pasa rugiendo pegada a la cámara →
   a lo lejos, otra pasada: su estela de humo escribe B O L A →
   el sol pega en el humo, estruendo → "ESTUDIO DE VIDEOJUEGOS · PRESENTA".
   Corre mientras el juego termina de cargar. Toca para saltarla.
   ===================================================================== */
(function () {
  if (navigator.webdriver && !/intro=1/.test(location.search)) return; // las pruebas automáticas la saltan
  window.__intro = true;
  const ov = document.createElement('div');
  ov.id = 'introBola';
  ov.style.cssText = 'position:fixed;inset:0;z-index:200;background:#000;cursor:pointer;touch-action:none;-webkit-user-select:none;user-select:none';
  const cv = document.createElement('canvas'); cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%';
  const hint = document.createElement('div');
  hint.style.cssText = 'position:absolute;left:0;right:0;bottom:12%;text-align:center;font:600 11px/1 "Helvetica Neue",Helvetica,Arial,sans-serif;letter-spacing:.55em;padding-left:.55em;color:#f3dcc0;opacity:0;transition:opacity .6s;text-shadow:0 1px 6px #000';
  hint.textContent = 'TOCA PARA EMPEZAR';
  ov.append(cv, hint);
  const mount = () => document.body.appendChild(ov);
  if (document.body) mount(); else document.addEventListener('DOMContentLoaded', mount);

  const g = cv.getContext('2d');
  let W = 0, H = 0, DPR = 1, S = 1;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k;
  const sstep = (a, b, x) => { const k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
  const easeOut = k => 1 - Math.pow(1 - k, 3);
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  /* ------------------------------ SONIDO (sintetizado) ------------------------------ */
  let ac = null, out = null, verb = null;
  function audioInit() {
    try {
      const AC = window.AudioContext || window.webkitAudioContext; ac = new AC();
      const comp = ac.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4; comp.connect(ac.destination);
      out = ac.createGain(); out.gain.value = .9; out.connect(comp);
      // reverberación de sala grande (ruido que se apaga en 3.5 s)
      const n = ac.sampleRate * 3.5 | 0, ir = ac.createBuffer(2, n, ac.sampleRate);
      for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.6); }
      const cvb = ac.createConvolver(); cvb.buffer = ir; verb = ac.createGain(); verb.gain.value = .45; verb.connect(cvb); cvb.connect(comp);
    } catch (e) { ac = null; }
  }
  let noise = null;
  const noiseBuf = () => { if (noise) return noise; const n = ac.sampleRate * 2 | 0; noise = ac.createBuffer(1, n, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; return noise; };
  const env = (gain, t, a, peak, d) => { gain.gain.setValueAtTime(0.0001, t); gain.gain.exponentialRampToValueAtTime(peak, t + a); gain.gain.exponentialRampToValueAtTime(0.0001, t + a + d); };
  const send = (node, wet = 1) => { node.connect(out); if (wet) { const s = ac.createGain(); s.gain.value = wet; node.connect(s); s.connect(verb); } };
  function nz(t, dur, type, f0, f1, peak, a = .01, q = .8, wet = 1) {
    const s = ac.createBufferSource(); s.buffer = noiseBuf(); s.loop = true;
    const f = ac.createBiquadFilter(); f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const gn = ac.createGain(); env(gn, t, a, peak, dur); s.connect(f); f.connect(gn); send(gn, wet); s.start(t); s.stop(t + a + dur + .1);
  }
  function sine(t, f0, f1, dur, peak, type = 'sine', wet = .6, a = .005) {
    const o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const gn = ac.createGain(); env(gn, t, a, peak, dur); o.connect(gn); send(gn, wet); o.start(t); o.stop(t + a + dur + .1);
  }
  // riser: ruido que sube de tono y un grave que crece
  function riser(t, dur) {
    const s = ac.createBufferSource(); s.buffer = noiseBuf(); s.loop = true;
    const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.6; f.frequency.setValueAtTime(160, t); f.frequency.exponentialRampToValueAtTime(5200, t + dur);
    const gn = ac.createGain(); gn.gain.setValueAtTime(0.0001, t); gn.gain.exponentialRampToValueAtTime(.22, t + dur); gn.gain.exponentialRampToValueAtTime(0.0001, t + dur + .04);
    s.connect(f); f.connect(gn); send(gn, .5); s.start(t); s.stop(t + dur + .1);
    const o = ac.createOscillator(); o.frequency.value = 36; const og = ac.createGain(); og.gain.setValueAtTime(0.0001, t); og.gain.exponentialRampToValueAtTime(.32, t + dur); og.gain.exponentialRampToValueAtTime(0.0001, t + dur + .05);
    o.connect(og); og.connect(out); o.start(t); o.stop(t + dur + .1);
  }
  // "braam" de tráiler: cuerdas graves desafinadas que se cierran con un filtro
  function braam(t, k, root = 55) {
    const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 3; f.frequency.setValueAtTime(2600 * k, t); f.frequency.exponentialRampToValueAtTime(220, t + 3.6);
    const gn = ac.createGain(); gn.gain.setValueAtTime(0.0001, t); gn.gain.exponentialRampToValueAtTime(.2 * k, t + .03); gn.gain.exponentialRampToValueAtTime(.07 * k, t + 1.2); gn.gain.exponentialRampToValueAtTime(0.0001, t + 4.4);
    f.connect(gn); send(gn, .8);
    for (const m of [1, 1.5, 2, 3, 4]) for (const d of [-7, 7]) { const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = root * m; o.detune.value = d; o.connect(f); o.start(t); o.stop(t + 4.5); }
  }
  function boom(t, k) {
    sine(t, 95, 26, 1.6, .95 * k, 'sine', .3, .004);              // golpe grave
    nz(t, 1.6, 'lowpass', 1400, 90, .55 * k, .004, .7, .9);        // tierra que revienta
    nz(t, .35, 'highpass', 3000, 1800, .18 * k, .002, .7, .6);     // chasquido
  }
  const taiko = (t, k) => { sine(t, 120, 48, .5, .7 * k, 'sine', .7, .003); nz(t, .18, 'bandpass', 900, 300, .12 * k, .002, 1.2, .5); };
  function shimmer(t) {
    nz(t, 2.8, 'highpass', 7000, 9000, .07, .25, .7, 1.4);
    [1318.5, 1975.5, 2637].forEach((f, i) => sine(t + i * .06, f, f, 2.4, .03, 'sine', 1.6, .01));
  }
  function whoosh(t0, t1) { // ruido al revés que crece hasta el golpe
    const s = ac.createBufferSource(); s.buffer = noiseBuf(); s.loop = true;
    const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = .9; f.frequency.setValueAtTime(300, t0); f.frequency.exponentialRampToValueAtTime(3000, t1);
    const gn = ac.createGain(); gn.gain.setValueAtTime(0.0001, t0); gn.gain.exponentialRampToValueAtTime(.28, t1); gn.gain.exponentialRampToValueAtTime(0.0001, t1 + .03);
    s.connect(f); f.connect(gn); send(gn, .4); s.start(t0); s.stop(t1 + .1);
  }
  function pad(t, dur) {
    for (const f of [220, 277.2, 329.6, 440]) { const o = ac.createOscillator(); o.type = 'triangle'; o.frequency.value = f; const gn = ac.createGain();
      gn.gain.setValueAtTime(0.0001, t); gn.gain.exponentialRampToValueAtTime(.025, t + .8); gn.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(gn); send(gn, 1); o.start(t); o.stop(t + dur + .1); }
  }
  const pan = (node, p0, p1, t0, t1) => {
    if (!ac.createStereoPanner) return node; const p = ac.createStereoPanner();
    p.pan.setValueAtTime(p0, t0); p.pan.linearRampToValueAtTime(p1, t1); node.connect(p); return p;
  };
  // Motor de pistón: diente de sierra grave + armónicos, filtrado, con golpeteo de cilindros.
  // f = [[tiempo, Hz]...] para el efecto Doppler; gk = [[tiempo, volumen]...]
  function engine(f, gk, p0, p1, cut = 1100) {
    const t0 = f[0][0], t1 = gk[gk.length - 1][0];
    const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 1.2; lp.frequency.value = cut;
    const am = ac.createGain(); am.gain.value = .6;                // golpeteo
    const lfo = ac.createOscillator(); lfo.type = 'square'; const lfoG = ac.createGain(); lfoG.gain.value = .4; lfo.connect(lfoG); lfoG.connect(am.gain);
    const gn = ac.createGain(); gn.gain.setValueAtTime(0.0001, t0);
    for (const [t, v] of gk) gn.gain.exponentialRampToValueAtTime(Math.max(v, .0001), t);
    lp.connect(am); am.connect(gn); send(pan(gn, p0, p1, t0, t1), .35);
    const oscs = [['sawtooth', 1, 0], ['sawtooth', 1, 9], ['square', 2, -5], ['triangle', .5, 0]].map(([ty, m, d]) => {
      const o = ac.createOscillator(); o.type = ty; o.detune.value = d; o.frequency.setValueAtTime(f[0][1] * m, t0);
      for (const [t, hz] of f.slice(1)) o.frequency.exponentialRampToValueAtTime(hz * m, t);
      o.connect(lp); o.start(t0); o.stop(t1 + .1); return o;
    });
    lfo.frequency.setValueAtTime(f[0][1] / 2, t0); for (const [t, hz] of f.slice(1)) lfo.frequency.exponentialRampToValueAtTime(hz / 2, t);
    lfo.start(t0); lfo.stop(t1 + .1);
    // viento de la hélice
    const s = ac.createBufferSource(); s.buffer = noiseBuf(); s.loop = true;
    const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = .7; bp.frequency.value = 700;
    const ng = ac.createGain(); ng.gain.setValueAtTime(0.0001, t0); for (const [t, v] of gk) ng.gain.exponentialRampToValueAtTime(Math.max(v * .5, .0001), t);
    s.connect(bp); bp.connect(ng); send(pan(ng, p0, p1, t0, t1), .3); s.start(t0); s.stop(t1 + .1);
    return oscs;
  }

  // Línea de tiempo (segundos desde que tocas)
  const T_FLY0 = 1.0, T_FLY1 = 1.85, T_W0 = 2.05, T_W1 = 5.05, T_REV = 4.55, T_SUB = 5.1, T_PRE = 5.8, T_OUT = 7.1, T_END = 8.0;
  const T_PASS = (T_FLY0 + T_FLY1) / 2;
  function scheduleSound() {
    if (!ac) return; const t = ac.currentTime + .05;
    pad(t + .1, 2.2);
    // pasada pegada a la cámara: se acerca agudo, pasa, se aleja grave (Doppler)
    engine([[t, 86], [t + T_PASS - .08, 92], [t + T_PASS + .2, 58], [t + 3.2, 52]],
      [[t + .6, .05], [t + T_PASS - .05, .55], [t + T_PASS + .45, .14], [t + 3.2, .001]], .9, -.9, 1400);
    nz(t + T_PASS - .35, .9, 'bandpass', 500, 2600, .32, .3, .8, .4);       // ráfaga de aire
    sine(t + T_PASS, 70, 30, .9, .5, 'sine', .2, .01);                     // empujón grave
    // la avioneta lejana escribiendo
    engine([[t + T_W0, 70], [t + 3.6, 73], [t + T_W1 + .4, 68]],
      [[t + T_W0 + .4, .05], [t + 3.6, .07], [t + T_W1 + .4, .001]], -.8, .8, 700);
    riser(t + T_W0 + .3, T_REV - T_W0 - .3);
    boom(t + T_REV, .85); braam(t + T_REV, 1, 41.2); shimmer(t + T_REV + .05);
    sine(t + T_SUB, 2637, 2637, 1.6, .02, 'sine', 1.5, .01);
    taiko(t + T_PRE, .6);
    pad(t + T_PRE - .2, 2.6);
  }

  /* ------------------------------ ESCENARIO ------------------------------ */
  let ridges = [], clouds = [], LET = null, sprites = null;
  function sprite(r, stops) {
    const c = document.createElement('canvas'); c.width = c.height = r * 2; const x = c.getContext('2d');
    const gr = x.createRadialGradient(r, r, 0, r, r, r); for (const [o, col] of stops) gr.addColorStop(o, col);
    x.fillStyle = gr; x.fillRect(0, 0, r * 2, r * 2); return c;
  }
  function build() {
    seed = 7;
    // tres cordilleras (de lejos a cerca)
    ridges = [[.60, .07, '#7d4a68', .55], [.68, .09, '#4a2c48', .8], [.78, .12, '#1c1220', 1]].map(([base, amp, col, k]) => {
      const n = 90, pts = [], ph = [rnd() * 9, rnd() * 9, rnd() * 9];
      for (let i = 0; i <= n; i++) { const u = i / n; const v = Math.sin(u * 5.1 + ph[0]) * .45 + Math.sin(u * 13.3 + ph[1]) * .25 + Math.sin(u * 31 + ph[2]) * .1 + (rnd() - .5) * .08; pts.push([u, base - amp * (.55 + v * .6)]); }
      return { pts, col, k };
    });
    clouds = Array.from({ length: 7 }, () => ({ x: rnd() * 1.3 - .15, y: .14 + rnd() * .3, w: .18 + rnd() * .3, h: .012 + rnd() * .02, v: .004 + rnd() * .01 }));
    // letras "BOLA" muestreadas en puntos: cada punto es una bocanada de humo
    const fs = Math.min(W * .25, H * .37), track = fs * .1;
    const c = document.createElement('canvas'), x = c.getContext('2d');
    const font = `900 ${fs}px "Arial Black","Helvetica Neue",Helvetica,Arial,sans-serif`; x.font = font;
    const ws = [...'BOLA'].map(ch => x.measureText(ch).width), tw = ws.reduce((a, b) => a + b, 0) + track * 3;
    c.width = Math.ceil(tw + fs * .2); c.height = Math.ceil(fs * 1.2);
    x.font = font; x.fillStyle = '#fff'; x.textBaseline = 'middle';
    let cx = fs * .1; [...'BOLA'].forEach((ch, i) => { x.fillText(ch, cx, c.height / 2); cx += ws[i] + track; });
    const d = x.getImageData(0, 0, c.width, c.height).data;
    let step = Math.max(3, fs / 19), pts = [];
    for (let tries = 0; tries < 4; tries++) {
      pts = [];
      for (let yy = step / 2; yy < c.height; yy += step) for (let xx = step / 2; xx < c.width; xx += step) {
        const jx = xx + (rnd() - .5) * step * .7, jy = yy + (rnd() - .5) * step * .7;
        if (d[((jy | 0) * c.width + (jx | 0)) * 4 + 3] > 120) pts.push([jx, jy]);
      }
      if (pts.length <= 1300) break; step *= 1.15;
    }
    const ox = W / 2 - c.width / 2, oy = H * .4 - c.height / 2;
    LET = { fs, step, top: oy + c.height * .5 - fs * .42, bot: oy + c.height * .5 + fs * .42, x0: ox + fs * .1, x1: ox + fs * .1 + tw, yc: oy + c.height / 2,
      puffs: pts.map(([px, py]) => ({ tx: ox + px, ty: oy + py, born: -1, sx: 0, sy: 0, cx: 0, cy: 0, r: step * (1.05 + rnd() * .5), ph: rnd() * TAU })).sort((a, b) => a.tx - b.tx) };
    const R = 64;
    sprites = {
      lit: sprite(R, [[0, 'rgba(255,244,232,.5)'], [.45, 'rgba(250,228,214,.28)'], [1, 'rgba(255,230,215,0)']]),
      shade: sprite(R, [[0, 'rgba(92,56,96,.6)'], [.5, 'rgba(92,56,96,.3)'], [1, 'rgba(96,62,98,0)']]),
      warm: sprite(R, [[0, 'rgba(255,150,70,.6)'], [.5, 'rgba(255,120,60,.22)'], [1, 'rgba(255,110,50,0)']]),
      glow: sprite(R, [[0, 'rgba(255,214,140,.9)'], [.4, 'rgba(255,170,90,.35)'], [1, 'rgba(255,150,80,0)']]),
    };
  }
  function fit() { DPR = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight; cv.width = W * DPR | 0; cv.height = H * DPR | 0; S = Math.min(W, H * 1.6) / 420; build(); }
  fit(); addEventListener('resize', fit);

  const SUN = () => [W * .7, H * .555];
  function drawSky(t, fadeIn) {
    const hz = H * .62;
    const sk = g.createLinearGradient(0, 0, 0, hz);
    sk.addColorStop(0, '#141a33'); sk.addColorStop(.35, '#3b2a4f'); sk.addColorStop(.62, '#a24a52'); sk.addColorStop(.85, '#ee8a4e'); sk.addColorStop(1, '#ffc982');
    g.fillStyle = sk; g.fillRect(-W * .1, -H * .1, W * 1.2, hz + H * .1);
    g.fillStyle = '#ffc982'; g.fillRect(-W * .1, hz - 1, W * 1.2, H * .5);
    const [sx, sy] = SUN();
    // halo del sol
    let gr = g.createRadialGradient(sx, sy, 0, sx, sy, Math.max(W, H) * .65);
    gr.addColorStop(0, 'rgba(255,236,180,.95)'); gr.addColorStop(.06, 'rgba(255,200,120,.75)'); gr.addColorStop(.25, 'rgba(255,140,80,.25)'); gr.addColorStop(1, 'rgba(255,120,80,0)');
    g.fillStyle = gr; g.fillRect(-W * .1, -H * .1, W * 1.2, H * 1.2);
    g.fillStyle = '#fff5d8'; g.beginPath(); g.arc(sx, sy, H * .045, 0, TAU); g.fill();
    // nubes delgadas encendidas por abajo
    for (const c of clouds) {
      const cx = ((c.x + t * c.v) % 1.4 - .1) * W, cy = c.y * H, w = c.w * W, h = c.h * H;
      const k = 1 - c.y / .5;
      g.fillStyle = `rgba(${lerp(255, 120, k) | 0},${lerp(150, 70, k) | 0},${lerp(110, 110, k) | 0},.55)`;
      g.beginPath(); g.ellipse(cx, cy, w / 2, h, 0, 0, TAU); g.fill();
      g.fillStyle = 'rgba(255,190,130,.35)'; g.beginPath(); g.ellipse(cx + w * .05, cy + h * .45, w * .42, h * .45, 0, 0, TAU); g.fill();
    }
  }
  function drawRidges(t) {
    for (const r of ridges) {
      const par = (r.k - .5) * 10 * S * t; // paralaje leve
      g.fillStyle = r.col; g.beginPath(); g.moveTo(-W * .1, H * 1.1);
      for (const [u, v] of r.pts) g.lineTo(u * W * 1.2 - W * .1 - par, v * H);
      g.lineTo(W * 1.1, H * 1.1); g.closePath(); g.fill();
      // bruma entre capas
      const hz = g.createLinearGradient(0, H * .55, 0, H); hz.addColorStop(0, `rgba(255,150,110,${.12 * (1 - r.k) + .02})`); hz.addColorStop(1, 'rgba(255,150,110,0)');
      g.fillStyle = hz; g.fillRect(-W * .1, H * .55, W * 1.2, H * .5);
    }
  }
  // zopilotes planeando en círculos sobre la sierra
  function drawBirds(t) {
    g.strokeStyle = 'rgba(20,12,22,.85)'; g.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const a = t * (.5 + i * .13) + i * 2.1, cx = W * (.18 + i * .05) + Math.cos(a) * W * .05, cy = H * (.5 + i * .03) + Math.sin(a) * H * .025;
      const s = S * (2.4 + i * .5), f = Math.sin(t * 2 + i) * .25;
      g.lineWidth = 1.1 * S; g.beginPath(); g.moveTo(cx - s * 2, cy - s * (.4 + f)); g.quadraticCurveTo(cx - s, cy - s * .7, cx, cy); g.quadraticCurveTo(cx + s, cy - s * .7, cx + s * 2, cy - s * (.4 + f)); g.stroke();
    }
  }

  /* ------------------------------ AVIONETA ------------------------------ */
  // vista lateral, mirando a la derecha; mide 100 unidades de cola a nariz
  function plane(x, y, sc, dir, bank, prop) {
    g.save(); g.translate(x, y); g.scale(sc * dir, sc); g.rotate(bank);
    // ala alta (se ve de canto)
    g.fillStyle = '#1d1420';
    g.beginPath(); g.moveTo(-6, -17); g.lineTo(27, -17); g.quadraticCurveTo(30, -15.5, 27, -14); g.lineTo(-6, -14); g.closePath(); g.fill();
    // montante del ala y tren
    g.strokeStyle = '#1d1420'; g.lineWidth = 1.6; g.lineCap = 'round';
    g.beginPath(); g.moveTo(17, -14); g.lineTo(8, 4); g.moveTo(10, 5); g.lineTo(15, 14); g.moveTo(41, 4); g.lineTo(41, 12); g.stroke();
    g.fillStyle = '#120c14'; g.beginPath(); g.arc(15.5, 15, 3.2, 0, TAU); g.arc(41, 13, 2.6, 0, TAU); g.fill();
    // fuselaje
    const fus = new Path2D('M50 0 Q50 -6 44 -7 L31 -8.5 L21 -14 L-2 -14 L-40 -5.5 L-51 -4.5 L-51 0 L-40 1.2 L0 6.5 L30 6.5 L45 4.5 Q50 3.5 50 0 Z');
    const fg = g.createLinearGradient(0, -14, 0, 7); fg.addColorStop(0, '#2a1d2c'); fg.addColorStop(.7, '#1a1118'); fg.addColorStop(1, '#3a1f14');
    g.fillStyle = fg; g.fill(fus);
    // timón y estabilizador
    g.fillStyle = '#1d1420'; g.beginPath(); g.moveTo(-36, -5.5); g.lineTo(-47, -22); g.lineTo(-53, -22); g.lineTo(-51, -4.5); g.closePath(); g.fill();
    g.beginPath(); g.ellipse(-45, -2, 10, 1.6, 0, 0, TAU); g.fill();
    // ventanillas que reflejan el cielo
    const wg = g.createLinearGradient(0, -13, 0, -7); wg.addColorStop(0, '#d98a6a'); wg.addColorStop(1, '#6b3550');
    g.fillStyle = wg; g.beginPath(); g.moveTo(21, -13); g.lineTo(29.5, -8.6); g.lineTo(5, -8.6); g.lineTo(5, -13); g.closePath(); g.fill();
    g.strokeStyle = '#1a1118'; g.lineWidth = 1; g.beginPath(); g.moveTo(14, -13); g.lineTo(14, -8.6); g.stroke();
    // borde encendido por el sol (abajo)
    g.strokeStyle = 'rgba(255,170,95,.85)'; g.lineWidth = 1.1; g.beginPath(); g.moveTo(-40, 1.6); g.lineTo(0, 6.9); g.lineTo(30, 6.9); g.lineTo(45, 4.9); g.stroke();
    // franja de matrícula
    g.fillStyle = 'rgba(190,60,40,.7)'; g.fillRect(-30, -2.5, 40, 1.6);
    // hélice: disco borroso + destello
    g.fillStyle = 'rgba(40,28,36,.28)'; g.beginPath(); g.ellipse(51.5, 0, 2.2, 17, 0, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(255,220,170,.35)'; g.lineWidth = 1; g.beginPath(); g.moveTo(51.5, -16 * Math.cos(prop)); g.lineTo(51.5, 16 * Math.cos(prop)); g.stroke();
    g.fillStyle = '#2a1d2c'; g.beginPath(); g.ellipse(51, 0, 2.6, 3, 0, 0, TAU); g.fill();
    g.restore();
  }

  /* ------------------------------ HUMO ------------------------------ */
  const trail = []; // estela recta detrás de la avioneta
  function writerAt(t) {
    const k = clamp((t - T_W0) / (T_W1 - T_W0), 0, 1);
    const x = lerp(-W * .12, W * 1.12, k), wob = Math.sin(k * 15.5) * LET.fs * .16;
    const y = LET.yc - LET.fs * .05 + wob - (k > .86 ? (k - .86) * H * .9 : 0);
    const dy = Math.cos(k * 15.5) * LET.fs * .16 * 15.5 / (W * 1.24) - (k > .86 ? H * .9 / (W * 1.24) : 0);
    return { x, y, bank: Math.atan(dy) * .9, k };
  }
  function puffPos(p, t) {
    const a = clamp((t - p.born) / .55, 0, 1), e = easeOut(a);
    // del escape de la avioneta, en curva, hasta su lugar en la letra
    const ix = lerp(lerp(p.sx, p.cx, e), lerp(p.cx, p.tx, e), e), iy = lerp(lerp(p.sy, p.cy, e), lerp(p.cy, p.ty, e), e);
    const age = Math.max(0, t - p.born);
    return [ix + age * 2.2 * S + Math.sin(age * 1.3 + p.ph) * p.r * .12, iy - age * .9 * S + Math.cos(age * 1.1 + p.ph) * p.r * .1, p.r * (.35 + .65 * e) * (1 + age * .045), a];
  }

  /* ------------------------------ CUADRO A CUADRO ------------------------------ */
  let st = 'wait', t0 = 0, last = 0, ended = false, flash = 0, flashed = false;
  function spaced(txt, x, y, size, track, fill, weight) {
    g.font = `${weight} ${size}px "Helvetica Neue",Helvetica,Arial,sans-serif`; g.textBaseline = 'middle';
    const ws = [...txt].map(c => g.measureText(c).width), tw = ws.reduce((a, b) => a + b, 0) + track * (txt.length - 1);
    let cx = x - tw / 2; g.fillStyle = fill; [...txt].forEach((c, i) => { g.fillText(c, cx, y); cx += ws[i] + track; });
  }
  function draw(now) {
    const dt = Math.min(.05, (now - (last || now)) / 1000); last = now;
    const t = st === 'play' ? (now - t0) / 1000 : 0;
    if (st === 'play' && t >= T_END) { finish(); return; }
    const pass = st === 'play' ? Math.exp(-Math.pow((t - T_PASS) / .22, 2)) : 0;
    const shake = calm ? 0 : pass * 9 * S + (st === 'play' ? Math.exp(-Math.pow((t - T_REV) / .12, 2)) * 5 * S : 0);
    const push = 1 + .055 * clamp(t / T_END, 0, 1);
    g.setTransform(DPR, 0, 0, DPR, 0, 0);
    g.save();
    g.translate(W / 2 + (Math.random() - .5) * shake, H / 2 + (Math.random() - .5) * shake); g.scale(push, push); g.translate(-W / 2, -H / 2);
    drawSky(t); drawRidges(t); drawBirds(t + 3);

    // --- la avioneta lejana escribe BOLA ---
    const sc = W * .085 / 100;
    if (st === 'play' && t >= T_W0) {
      const w = writerAt(t);
      const ex = w.x - 51 * sc * Math.cos(w.bank) + 2 * sc * Math.sin(w.bank), ey = w.y - 51 * sc * Math.sin(w.bank) - 2 * sc * Math.cos(w.bank);
      if (t < T_W1) trail.push({ x: ex, y: ey, t });
      for (const p of LET.puffs) {
        if (p.born >= 0) continue;
        if (p.tx > ex && t < T_REV) break; // los puntos van ordenados por x
        p.born = t; p.sx = ex; p.sy = ey;
        p.cx = lerp(ex, p.tx, .5) - LET.step * 2; p.cy = lerp(ey, p.ty, .5) + (Math.random() - .5) * LET.fs * .35;
      }
    }
    // estela recta que se deshace
    while (trail.length && t - trail[0].t > 1.1) trail.shift();
    g.lineCap = 'round';
    for (let i = 1; i < trail.length; i++) {
      const a = trail[i - 1], b = trail[i], age = t - b.t;
      g.strokeStyle = `rgba(255,238,224,${.55 * (1 - age / 1.1)})`; g.lineWidth = (1.5 + age * 9) * S;
      g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke();
    }
    // bocanadas de humo: sombra, luz y el sol de abajo
    const P = [];
    for (const p of LET.puffs) if (p.born >= 0) P.push(puffPos(p, t));
    const rv = t - T_REV;
    const sweep = rv > 0 ? lerp(LET.x0 - LET.fs, LET.x1 + LET.fs, clamp(rv / 1.1, 0, 1)) : -1e9;
    for (const [x, y, r] of P) g.drawImage(sprites.shade, x - r * 1.25, y - r * 1.2, r * 2.4, r * 2.4);
    for (const [x, y, r] of P) g.drawImage(sprites.lit, x - r, y - r, r * 2, r * 2);
    g.globalCompositeOperation = 'lighter';
    const warmK = .45 + (rv > 0 ? .25 * sstep(0, .5, rv) : 0);
    g.globalAlpha = warmK;
    for (const [x, y, r] of P) g.drawImage(sprites.warm, x - r * .8, y - r * .5, r * 1.9, r * 1.9);
    if (rv > 0) {
      for (const [x, y, r] of P) {
        const k = Math.exp(-Math.pow((x - sweep) / (LET.fs * .45), 2)) * .55 + .06 * sstep(0, 1, rv);
        if (k < .02) continue; g.globalAlpha = k; g.drawImage(sprites.glow, x - r * 1.4, y - r * 1.4, r * 2.8, r * 2.8);
      }
    }
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    if (st === 'play' && t >= T_W0 && t < T_W1 + .3) { const w = writerAt(t); plane(w.x, w.y, sc, 1, w.bank, now / 9); }

    // --- destello del sol al revelar ---
    if (rv > 0 && !flashed) { flashed = true; flash = .5; }
    if (rv > -.2) {
      const k = sstep(-.2, .25, rv) * (1 - .5 * sstep(.6, 2.5, rv)), [sx, sy] = SUN();
      g.globalCompositeOperation = 'lighter';
      let gr = g.createLinearGradient(0, sy, W, sy); gr.addColorStop(0, 'rgba(255,170,90,0)'); gr.addColorStop(sx / W, `rgba(255,220,170,${.55 * k})`); gr.addColorStop(1, 'rgba(255,170,90,0)');
      g.fillStyle = gr; g.fillRect(0, sy - 1.5 * S, W, 3 * S);
      for (const [f, rr, a] of [[.35, .05, .18], [.62, .025, .22], [1.25, .08, .1], [1.6, .03, .16]]) {
        const gx = lerp(sx, W / 2, f * 2), gy = lerp(sy, H / 2, f * 2), R = rr * H * 2;
        const gg = g.createRadialGradient(gx, gy, 0, gx, gy, R); gg.addColorStop(0, `rgba(255,190,120,${a * k})`); gg.addColorStop(1, 'rgba(255,150,90,0)');
        g.fillStyle = gg; g.beginPath(); g.arc(gx, gy, R, 0, TAU); g.fill();
      }
      g.globalCompositeOperation = 'source-over';
    }
    // --- letreros ---
    if (st === 'play') {
      const a1 = sstep(T_SUB, T_SUB + .7, t), a2 = sstep(T_PRE, T_PRE + .6, t);
      g.shadowColor = 'rgba(40,10,20,.7)'; g.shadowBlur = 10 * S;
      if (a1 > 0) spaced(L.t('ESTUDIO DE VIDEOJUEGOS'), W / 2, LET.bot + LET.fs * .26 + (1 - a1) * 6 * S, LET.fs * .105, LET.fs * .045, `rgba(255,236,210,${a1})`, 700);
      if (a2 > 0) spaced(L.t('PRESENTA'), W / 2, LET.bot + LET.fs * .5, LET.fs * .07, LET.fs * .09, `rgba(255,214,160,${a2 * .85})`, 500);
      g.shadowBlur = 0;
    }

    // --- la pasada pegada a la cámara (lo más cerca, encima de todo) ---
    if (st === 'play' && t > T_FLY0 - .05 && t < T_FLY1 + .05) {
      const k = (t - T_FLY0) / (T_FLY1 - T_FLY0), big = W * .95 / 100;
      const x = lerp(W * 1.6, -W * .65, k), y = H * .56 + Math.sin(k * 3) * H * .03;
      for (let i = 4; i >= 0; i--) { g.globalAlpha = i ? .16 : 1; plane(x + i * W * .035, y - i * H * .003, big, -1, -.05 + k * .08, now / 7); }
      g.globalAlpha = 1;
    }
    g.restore();

    // destello, entrada/salida a negro, viñeta, grano, barras de cine
    g.setTransform(DPR, 0, 0, DPR, 0, 0);
    if (flash > 0) { g.fillStyle = `rgba(255,236,206,${flash})`; g.fillRect(0, 0, W, H); flash = Math.max(0, flash - dt * 2.2); }
    const black = st === 'wait' ? .5 : Math.max(1 - sstep(0, .9, t), sstep(T_OUT, T_END - .05, t));
    if (black > 0) { g.fillStyle = `rgba(0,0,0,${black})`; g.fillRect(0, 0, W, H); }
    const vg = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .4, W / 2, H / 2, Math.max(W, H) * .75); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(10,0,8,.6)'); g.fillStyle = vg; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 160; i++) { const v = Math.random() * 255 | 0; g.fillStyle = `rgba(${v},${v},${v},.045)`; g.fillRect(Math.random() * W, Math.random() * H, 1.4, 1.4); }
    const bar = H * .085; g.fillStyle = '#000'; g.fillRect(0, 0, W, bar); g.fillRect(0, H - bar, W, bar);
  }

  function finish() {
    if (ended) return; ended = true; window.__intro = false;
    removeEventListener('resize', fit); removeEventListener('keydown', onKey);
    ov.style.transition = 'opacity .6s'; ov.style.opacity = 0; setTimeout(() => ov.remove(), 650);
    if (ac) setTimeout(() => { try { ac.close(); } catch (e) { } }, 4500);
    // ya hubo un toque: el juego puede prender su sonido (música del título)
    try { if (window.G && G.startAudio) { G.startAudio(); if (G.ac && G.ac.state === 'suspended') G.ac.resume(); } } catch (e) { }
  }
  function go(e) {
    if (e) e.stopPropagation();
    if (st === 'play') { finish(); return; }
    audioInit(); if (ac && ac.state === 'suspended') ac.resume();
    st = 'play'; t0 = performance.now(); scheduleSound();
    hint.style.transition = 'none'; hint.textContent = 'SALTAR \u203A';
    hint.style.cssText += ';left:auto;right:calc(18px + env(safe-area-inset-right));top:calc(14px + env(safe-area-inset-top));bottom:auto;font-size:10px;letter-spacing:.3em;opacity:.4';
  }
  const onKey = e => { if (!e.repeat) go(); };
  ov.addEventListener('pointerdown', go); addEventListener('keydown', onKey);
  setTimeout(() => { if (st === 'wait') hint.style.opacity = 1; }, 400);
  (function loop(now) { if (ended) return; requestAnimationFrame(loop); if (st === 'wait') hint.style.opacity = .45 + .55 * Math.abs(Math.sin(now / 900)); if (!window.__manual) draw(now || performance.now()); })();
  window.__introBola = { go, finish, drawAt: sec => draw(t0 + sec * 1000), get t() { return st === 'play' ? (performance.now() - t0) / 1000 : -1; } };
})();
