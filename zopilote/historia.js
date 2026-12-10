// ZOPILOTE — modo historia.
// Capítulos con cinemáticas, diálogos, radio, objetivos y guardado.
// main.js arma el mundo y le pasa a este archivo el puente G.

export function init(G) {
  const { THREE, S, SHOT } = G;
  const $ = s => document.querySelector(s), body = document.body;
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  let T = 0;

  /* ============================ GUARDADO ============================ */
  const KEY = 'zopilote.historia.v1';
  const save = Object.assign({ done: -1, money: 0, debt: 480000 }, (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } })());
  const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { } };
  const pesos = n => '$' + Math.round(n).toLocaleString('es-MX');

  /* ============================ PERSONAJES ============================ */
  const WHO = {
    N: ['NICANOR', '#f2c48d'], CUCA: ['DOÑA CUCA', '#ecaa9d'], ITZEL: ['ITZEL', '#9fd6cc'], POETA: ['DON EVARISTO, «EL POETA»', '#efe5c8'],
    GUERO: ['GÜERO CHIQUITO', '#f5e27a'], CUERVO: ['EL CUERVO', '#b9bed0'], PEON: ['CARGADOR', '#c9b48a'],
  };
  const F = {
    N: G.makeFigure({ shirt: '#e2dccd', pants: '#34465e', cap: '#7a2e22', skin: '#a8775a', stubble: 1, boots: '#4a3322' }),
    ITZEL: G.makeFigure({ shirt: '#4a6680', pants: '#4a6680', hair: '#140f0c', ponytail: 1, bandana: '#9a2f25', belt: false, skin: '#b58566', boots: '#2e2620', scale: .94 }),
    CUCA: G.makeFigure({ shirt: '#5e3b52', dress: 1, rebozo: '#3b2c33', hair: '#8f8a86', braid: 1, skin: '#9b6e54', boots: '#2a221c', scale: .9 }),
    POETA: G.makeFigure({ shirt: '#f4f0e6', jacket: '#ebe4d2', pants: '#ebe4d2', hat: '#e6dcc4', brim: .23, band: '#2a2420', shades: 1, skin: '#c49a7c', hair: '#6d6862', mustache: 1, boots: '#d9ccb4' }),
    GUERO: G.makeFigure({ shirt: '#c9452f', short: 1, pants: '#4a5a7a', hair: '#d9b56e', skin: '#c49a7c', belt: false, boots: '#5a4a3a', scale: .62 }),
    PEON1: G.makeFigure({ shirt: '#6f6a4c', pants: '#4a4238', hat: '#cdb889', brim: .33, mustache: 1, skin: '#8f6448' }),
    PEON2: G.makeFigure({ shirt: '#5c6b55', pants: '#3a3a3a', hat: '#bfa978', brim: .31, short: 1, skin: '#9a6c4e', scale: .96 }),
  };
  for (const f of Object.values(F)) { f.visible = false; G.scene.add(f); }
  function put(f, x, z, faceX, faceZ) { f.position.set(x, G.groundH(x, z), z); if (faceX !== undefined) f.rotation.y = Math.atan2(faceX - x, faceZ - z); f.visible = true; Object.assign(f.userData, { wave: 0, walk: 0, talk: 0, look: null }); return f; }
  // Quién de los muñecos dice cada línea.
  const FIG = { N: 'N', ITZEL: 'ITZEL', CUCA: 'CUCA', POETA: 'POETA', GUERO: 'GUERO', PEON: 'PEON1' };
  let speaker = null, spRadio = false; // quién habla ahora (para boca, mirada y retrato)
  const at = (S0, u, v) => G.stripAt(S0, u, v);
  const hideAll = () => { for (const f of Object.values(F)) f.visible = false; };

  /* ============================ CAPÍTULOS ============================ */
  const ACTS = [
    { name: 'ACTO 1 · LA GOLONDRINA', ch: [
      { id: 0, t: 'Prólogo · 1986', run: prologo, auto: true },
      { id: 1, t: 'Polvo de plata', run: polvoDePlata, pay: 12000, payT: 'Fumigación de cuatro parcelas' },
      { id: 2, t: 'La carta del banco', run: cartaDelBanco },
      { id: 3, t: 'La carretera', run: laCarretera, tense: true },
      { id: 4, t: 'Las cajas', run: lasCajas, pay: 500000, payT: 'Flete de «café» a la Selva Muda', debt: true },
      { id: 5, t: 'La Garganta del Diablo', run: laGarganta, tense: true, pay: 150000, payT: 'Ruta segura por la Garganta', last: true },
    ] },
    { name: 'ACTO 2 · REY DEL CIELO', soon: true, ch: ['Luces apagadas', 'Atrapado', 'Fotos desde arriba', 'El Cuervo cae', 'La fiesta', 'La verdad de mamá'] },
    { name: 'ACTO 3 · CAÍDA LIBRE', soon: true, ch: ['Whitlock te vende', 'Fuego en Tepalcate', 'La comandante', 'Güero Chiquito', 'El último vuelo'] },
  ];
  const CHAPTERS = ACTS[0].ch;

  /* ============================ MOTOR DE ESCENAS ============================ */
  class Abort extends Error { }
  let run = null, current = null;
  function every(fn) { const r = run; if (!r) return Promise.reject(new Abort()); return new Promise((res, rej) => r.ticks.add({ fn, res, rej })); }
  const sleep = sec => { let e = 0; return every(dt => (e += dt) >= sec); };
  const until = cond => every(() => cond());
  let camFn = null, camT = 0;
  G.tick = dt => {
    T += dt;
    voiceLevel(dt);
    const sf = speaker && !spRadio ? F[FIG[speaker]] : null, live = sf && sf.visible ? sf : null;
    for (const f of Object.values(F)) if (f.visible) {
      const u = f.userData; u.talk = f === live ? VO.lvl : 0;
      if (live && f !== live) u.look = live.localToWorld(new THREE.Vector3(0, 1.62, 0));
      else if (f === live) { // el que habla mira al que tiene más cerca
        let best = null, bd = 1e9; for (const o of Object.values(F)) if (o !== f && o.visible) { const d = o.position.distanceToSquared(f.position); if (d < bd) { bd = d; best = o; } }
        if (best && bd < 400) u.look = best.localToWorld(new THREE.Vector3(0, 1.62 * best.scale.y / f.scale.y, 0));
      }
      G.animFigure(f, T, dt);
    }
    if (camFn) { camT += dt; const [p, l, fov] = camFn(camT); SHOT.pos.copy(p); SHOT.look.copy(l); SHOT.fov = fov || 42; }
    const r = run; if (!r) return;
    dt *= window.__dtS || 1; // solo para pruebas automáticas
    for (const t of [...r.ticks]) {
      if (r.dead) break;
      let done; try { done = t.fn(dt); } catch (e) { r.ticks.delete(t); t.rej(e); continue; }
      if (done && !r.dead) { r.ticks.delete(t); t.res(done); }
    }
    if (r.dead) return;
    marker();
  };
  function kill() { stopVoice(); const r = run; run = null; if (r) { r.dead = true; for (const t of r.ticks) t.rej(new Abort()); r.ticks.clear(); } cleanup(); }
  // Cámara de cine: posición y punto de mira fijos, o una función del tiempo.
  function cam(pos, look, fov = 42) { camT = 0; SHOT.on = true; camFn = typeof pos === 'function' ? pos : () => [pos, look, fov]; G.tick(0); }
  function camOff() { camFn = null; SHOT.on = false; G.snapCam(); }
  const chase = (back, up, side, fov = 46) => () => { const fx = -Math.sin(S.yaw), fz = -Math.cos(S.yaw), rx = Math.cos(S.yaw), rz = -Math.sin(S.yaw); return [V3(S.pos.x - fx * back + rx * side, S.pos.y + up, S.pos.z - fz * back + rz * side), V3(S.pos.x + fx * 8, S.pos.y + 1.2, S.pos.z + fz * 8), fov]; };
  function cine(on) { body.classList.toggle('cine', on); G.lock = on; if (on) { $('#obj').classList.remove('on'); $('#mk').style.opacity = 0; } }

  /* ============================ VOCES (ElevenLabs) ============================ */
  // voces/voces.json dice qué dice cada audio y cuáles existen. Cada línea suena sola si su audio está.
  const VO = { lines: {}, have: new Set(), byKey: new Map(), buf: new Map(), src: null, tok: 0, an: null, lvl: 0, data: null };
  // Volumen de la voz que suena ahora (0..1), para mover la boca.
  function voiceLevel(dt) {
    let target = 0;
    if (VO.an) {
      if (!VO.data) VO.data = new Float32Array(VO.an.fftSize); VO.an.getFloatTimeDomainData(VO.data);
      let e = 0; for (let i = 0; i < VO.data.length; i++) e += VO.data[i] * VO.data[i];
      target = Math.max(0, Math.min(1, (Math.sqrt(e / VO.data.length) - .015) / .17));
    }
    VO.lvl += (target - VO.lvl) * Math.min(1, dt * (target > VO.lvl ? 30 : 14));
  }
  const norm = t => t.replace(/\([^)]*\)/g, '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
  fetch('voces/voces.json').then(r => r.json()).then(j => {
    VO.lines = j.lineas; VO.have = new Set(j.hay);
    for (const [id, t] of Object.entries(j.lineas)) VO.byKey.set(id.split('_')[0] + ':' + norm(t), id);
  }).catch(() => { });
  const pref = () => !current ? '' : current.id === 0 ? 'pro' : 'c' + current.id;
  const voiceId = text => VO.byKey.get(pref() + ':' + norm(text));
  const narrId = which => { const ids = Object.keys(VO.lines).filter(i => i.startsWith(pref() + '_') && i.endsWith('_narrador')); return which === 'last' ? ids[ids.length - 1] : ids[0]; };
  function load(id) {
    if (!id || !VO.have.has(id) || !G.ac) return null;
    if (!VO.buf.has(id)) VO.buf.set(id, fetch('voces/' + id + '.mp3').then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(b => G.ac.decodeAudioData(b)).catch(() => null));
    return VO.buf.get(id);
  }
  const preload = () => { for (const id of VO.have) if (id.startsWith(pref() + '_')) load(id); };
  function stopVoice() { VO.tok++; VO.an = null; if (VO.src) { const s0 = VO.src; VO.src = null; try { s0.stop(); } catch (e) { } } G.duck = 0; }
  // Toca un audio; la promesa termina cuando acaba (o de inmediato si no existe).
  function voice(id, isRadio) {
    stopVoice(); const tok = VO.tok, pr = load(id); if (!pr) return Promise.resolve(false);
    return pr.then(buf => new Promise(res => {
      const ac = G.ac; if (!buf || !ac || tok !== VO.tok) return res(false);
      const src = ac.createBufferSource(); src.buffer = buf; let node = src;
      const out = ac.createGain(); out.gain.value = (isRadio ? 1.5 : 1.2) * G.AJ.voz;
      if (isRadio) { // sonido de walkie-talkie: sin graves ni agudos, un poco saturado
        const hp = ac.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 420;
        const pk = ac.createBiquadFilter(); pk.type = 'peaking'; pk.frequency.value = 1600; pk.gain.value = 6;
        const ws = ac.createWaveShaper(), c = new Float32Array(256); for (let i = 0; i < 256; i++) { const x = i / 128 - 1; c[i] = Math.tanh(x * 2.4) / Math.tanh(2.4); } ws.curve = c;
        const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2900;
        src.connect(hp); hp.connect(pk); pk.connect(ws); ws.connect(lp); node = lp;
      }
      node.connect(out); out.connect(ac.destination);
      const an = ac.createAnalyser(); an.fftSize = 512; src.connect(an); VO.an = an;
      VO.src = src; G.duck = 1;
      src.onended = () => { if (VO.src === src) { VO.src = null; VO.an = null; G.duck = 0; } res(true); };
      src.start();
    }));
  }

  // Diálogo: toca para seguir. La primera vez que tocas termina de escribir la línea.
  let tapped = false;
  addEventListener('pointerdown', e => { if ($('#dlg').classList.contains('on') && !e.target.closest('#panel') && !e.target.closest('.btns')) tapped = true; });
  addEventListener('keydown', e => { if (e.code === 'Space' || e.code === 'Enter') { tapped = true; if (document.activeElement && document.activeElement.tagName === 'BUTTON') { e.preventDefault(); document.activeElement.blur(); } } });
  // Toma de cine automática: si quien habla está a la vista, la cámara se acerca.
  // Con alguien enfrente: por encima del hombro del que escucha. Si no: plano medio de frente.
  const headOf = f => { f.updateWorldMatrix(true, false); return f.localToWorld(new THREE.Vector3(0, 1.6, 0)); };
  let closeOn = true;
  const faceLight = new THREE.PointLight('#ffd6ad', 0, 7, 1.6); G.scene.add(faceLight); // siempre en escena (prenderla no recompila)
  function closeShot(w) {
    const sf = F[FIG[w]]; if (!closeOn || !sf || !sf.visible || !body.classList.contains('cine')) return null;
    const H = headOf(sf), camNow = G.camera.position; if (H.distanceTo(camNow) > 70) return null;
    let lf = null, bd = 64; for (const o of Object.values(F)) if (o !== sf && o.visible) { const dd = o.position.distanceToSquared(sf.position); if (dd < bd) { bd = dd; lf = o; } }
    let pos, look = H.clone().add(V3(0, -.08, 0)), fov;
    const D = lf ? H.distanceTo(headOf(lf)) : 99, sgn = w.length % 2 ? 1 : -1;
    if (lf && D < 4.5) { // por encima del hombro del que escucha
      const L = headOf(lf), dir = H.clone().sub(L).setY(0).normalize(), side = V3(dir.z, 0, -dir.x);
      pos = L.clone().addScaledVector(dir, -1.0).addScaledVector(side, .5 * sgn).add(V3(0, .1, 0)); fov = 30;
    } else { // plano medio de 3/4, del lado hacia donde mira
      const to = (lf ? headOf(lf).sub(H) : V3(Math.sin(sf.rotation.y), 0, Math.cos(sf.rotation.y))).setY(0).normalize().applyAxisAngle(V3(0, 1, 0), .45 * sgn);
      pos = H.clone().addScaledVector(to, 2.3).add(V3(0, .04, 0)); fov = 34;
    }
    pos.y = Math.max(pos.y, G.groundH(pos.x, pos.z) + .6);
    // luz de relleno suave sobre la cara (como en el cine), más fuerte de noche
    const kl = H.clone().addScaledVector(pos.clone().sub(H).setY(0).normalize(), .55).add(V3(0, .35, 0));
    const off = look.clone().sub(H);
    return t => { // sigue la cabeza si se mueve (camina, saluda)
      const h = headOf(sf); look.copy(h).add(off); faceLight.position.copy(kl).add(h).sub(H);
      faceLight.intensity = G.preset.night ? 2.4 : .8; return [pos, look, fov];
    };
  }
  async function talk(lines) {
    const d = $('#dlg'); const prev = { fn: camFn, t: camT, on: SHOT.on }; let moved = false;
    for (const [w, raw, flag] of lines) {
      const [name, col] = WHO[w] || ['', '#fff'], isRadio = flag === 'r' || /^\(radio\)/.test(raw), text = raw.replace(/^\(radio\)\s*/, '');
      $('#dlgW').textContent = (isRadio ? 'RADIO · ' : '') + name; $('#dlgW').style.color = col; d.classList.add('on'); d.classList.remove('done');
      speaker = w; spRadio = isRadio;
      const cs = isRadio ? null : closeShot(w); if (cs) { camFn = cs; camT = 0; SHOT.on = true; moved = true; }
      if (isRadio) G.radioBlip();
      // con audio: la línea avanza sola cuando termina la voz; tocar la salta
      let voiced = false, ended = false; voice(voiceId(raw), isRadio).then(ok => { voiced = ok; ended = true; });
      let shown = 0, after = 0; tapped = false; const minT = .35; let el = 0;
      await every(dt => {
        el += dt; shown = Math.min(text.length, shown + dt * 48);
        $('#dlgT').textContent = text.slice(0, Math.floor(shown));
        if (shown >= text.length) d.classList.add('done');
        if (voiced && ended && shown >= text.length && (after += dt) > .7) return true;
        if (tapped && el > minT) { tapped = false; if (shown < text.length) { shown = text.length; return false; } return true; }
        tapped = false;
      });
      stopVoice();
    }
    speaker = null; d.classList.remove('on');
    faceLight.intensity = 0;
    if (moved && run) { camFn = prev.fn; camT = prev.t; SHOT.on = prev.on; }
  }
  // Radio en pleno vuelo: no detiene el juego.
  let radioTimer = 0;
  function radio(w, text, secs) {
    const [name, col] = WHO[w] || ['', '#fff']; G.radioBlip(); voice(voiceId(text), true);
    $('#radW').textContent = 'RADIO · ' + name; $('#radW').style.color = col; $('#radio').style.borderColor = col; $('#radT').textContent = text; $('#radio').style.opacity = 1;
    clearTimeout(radioTimer); radioTimer = setTimeout(() => $('#radio').style.opacity = 0, (secs || Math.max(4, text.length * .075)) * 1000);
  }
  const radioWait = (w, text, secs) => { secs = secs || Math.max(4, text.length * .075); radio(w, text, secs); return sleep(secs); };

  // Tarjetas negras de título y transiciones.
  async function cardOn(small = '', big = '', p = '', nar) {
    $('#cardS').textContent = small; $('#cardT').textContent = big; $('#cardP').textContent = p; $('#card').classList.add('on');
    const v = nar ? voice(narrId(nar), false) : null; await sleep(1);
    if (v) { let done = false; v.then(() => done = true); let e = 0; await every(dt => done || (e += dt) > 9); }
  }
  async function cardOff() { $('#card').classList.remove('on'); await sleep(.6); }
  async function preset(name) { const p = G.PRESET_BY_NAME[name]; if (G.preset !== p) { await sleep(.05); G.applyPreset(p); } }

  // Objetivo, marcador y radar.
  const mk = { pos: null, label: '' };
  function obj(text, prog = '') { $('#objT').textContent = text; $('#objP').textContent = prog; $('#obj').classList.toggle('on', !!text); }
  const prog = t => { $('#objP').textContent = t; };
  function target(pos, label = '') { mk.pos = pos; mk.label = label; G.mapTarget = pos; }
  const v = new THREE.Vector3();
  function marker() {
    const el = $('#mk');
    if (!mk.pos || body.classList.contains('cine')) { el.style.opacity = 0; return; }
    const d = Math.hypot(mk.pos.x - S.pos.x, mk.pos.z - S.pos.z);
    v.copy(mk.pos).project(G.camera);
    let x = v.x, y = v.y; const behind = v.z > 1;
    if (behind) { x = -x; y = -y; }
    const off = behind || Math.abs(x) > .92 || Math.abs(y) > .85;
    if (off) { const k = Math.max(Math.abs(x) / .92, Math.abs(y) / .85); x /= k; y /= k; }
    el.style.left = ((x * .5 + .5) * innerWidth) + 'px'; el.style.top = ((-y * .5 + .5) * innerHeight) + 'px'; el.style.opacity = 1;
    $('#mkT').textContent = (mk.label ? mk.label + ' · ' : '') + (d > 1000 ? (d / 1000).toFixed(1) + ' KM' : Math.round(d / 10) * 10 + ' M');
  }
  let radarV = 0;
  function radarSet(on) { $('#radar').style.opacity = on ? 1 : 0; radarV = 0; }
  const agl = () => S.pos.y - G.groundH(S.pos.x, S.pos.z);

  // Colocar la avioneta.
  function reset() { Object.assign(S, { pitch: 0, roll: 0, V: 0, vs: 0, thr: 0, crashed: 0, eFail: 0, load: 0, turb: 0, spray: 0, sput: 1 }); }
  function onStrip(S0, u, dir = 1) { reset(); const [x, z] = at(S0, u, 0); S.pos.set(x, S0.h, z); S.yaw = Math.atan2(-dir * S0.dx, -dir * S0.dz); S.ground = true; G.syncPlane(0); G.snapCam(); }
  function inAir(x, z, alt, yaw, V) { reset(); S.pos.set(x, G.groundH(x, z) + alt, z); S.yaw = yaw; S.V = V; S.thr = .62; S.ground = false; G.syncPlane(0); G.snapCam(); }
  const yawAlongX = (x, dir) => { const dz = (G.canyonZ(x + 1) - G.canyonZ(x - 1)) / 2, fx = dir, fz = dir * dz; return Math.atan2(-fx, -fz); };
  const landedOn = (S0, maxV = 2) => { if (!S.ground || S.V > maxV) return false; const [u, w] = G.stripLocal(S.pos.x, S.pos.z, S0); return Math.abs(u) < S0.L / 2 + 25 && Math.abs(w) < S0.W / 2 + 10; };
  const stripCenter = S0 => V3(S0.x, S0.h + 3, S0.z);
  // Piloto automático sencillo para las cinemáticas en el aire.
  function autopilot(speed = 45, climb = 0) {
    G.drive = dt => {
      const fx = -Math.sin(S.yaw), fz = -Math.cos(S.yaw); S.V = speed;
      S.pos.x += fx * speed * dt; S.pos.z += fz * speed * dt; S.pos.y += climb * dt;
      const g = G.groundH(S.pos.x, S.pos.z); if (S.pos.y < g + 30) S.pos.y += (g + 30 - S.pos.y) * dt;
      if (S.eFail) { S.sputT -= dt; if (S.sputT < 0) { S.sput = S.sput > .5 ? .08 : 1; S.sputT = S.sput > .5 ? 1 + Math.random() * 2 : .3 + Math.random() * .4; } if (Math.random() < .6) G.puff(S.pos.x + fx * 3.2, S.pos.y + 1.2, S.pos.z + fz * 3.2, (Math.random() - .5) * 2, 1, (Math.random() - .5) * 2, 2, new THREE.Color('#2a2622')); }
      S.roll = Math.sin(T * .7) * .06; S.pitch = climb / speed; G.syncPlane(dt);
    };
  }

  /* ============================ ESTADOS DEL JUEGO ============================ */
  let trucks = [], car = null, rings = [];
  function cleanup() { faceLight.intensity = 0;
    G.drive = null; G.HOOK.crash = null; camOff(); cine(false); obj(''); target(null); radarSet(false);
    $('#dlg').classList.remove('on'); $('#radio').style.opacity = 0; $('#letter').classList.remove('on'); body.classList.remove('reading');
    hideAll(); for (const t of trucks) t.g.visible = false; trucks = []; if (car) car.visible = false; G.carLight.intensity = 0;
    for (const r of rings) G.scene.remove(r); rings = []; if (G.rival) G.rival.visible = false;
    S.eFail = 0; S.load = 0; S.turb = 0; S.spray = 0; G.muteEngine = false;
  }
  function begin(ch) {
    kill(); current = ch; G.free = false; G.paused = false; if (document.activeElement) document.activeElement.blur();
    body.classList.add('playing', 'story'); $('#title').classList.add('hidden'); $('#panel').classList.remove('on');
    G.startAudio(); if (G.ac) G.ac.resume(); G.started = true; full(); $('#msg').style.opacity = 0;
    run = { dead: false, ticks: new Set() };
    G.HOOK.crash = () => fail('Te estrellaste.');
    preload();
    const r = run;
    ch.run().then(() => { if (run === r) complete(ch); }).catch(e => { if (!(e instanceof Abort)) { console.error(e); fail('Algo salió mal en este capítulo.'); } });
  }
  function full() { if (G.isTouch && document.documentElement.requestFullscreen && !document.fullscreenElement) document.documentElement.requestFullscreen().catch(() => { }); }
  const TIPS = {
    0: 'Es una escena: si se cae, vuelve a intentarlo.',
    1: 'Despega pasando 90 km/h. Sobre las parcelas vuela derechito y bajito (menos de 20 m): con una sola pasada quedan las cuatro.',
    3: 'Alinéate con la carretera desde lejos, baja el motor a 30 % y deja que la avioneta baje sola. Toca el suelo suave, sin picar.',
    4: 'Con carga la Golondrina pesa más: usa toda la pista para despegar y sube despacio.',
    5: 'En la Garganta ve con el motor a 70 %: giras más fácil. El radar solo te ve si subes arriba de 60 m.',
  };
  function tipFor(ch, why) {
    if (/radar/i.test(why)) return 'Vuela pegado al suelo del cañón: la barra de RADAR se llena cuando subes arriba de 60 m.';
    if (/Cuervo llegó/.test(why)) return 'Corta las curvas por dentro y no subas: cada aro que tomas bajito te ahorra segundos.';
    if (/tráiler/.test(why)) return 'Baja cuando el tráiler ya pasó: la carretera queda libre unos segundos.';
    return TIPS[ch.id] || 'Vuela un poco más lento y con calma: la Golondrina perdona casi todo menos picar contra el suelo.';
  }
  function fail(why) {
    if (!run) return; const ch = current; kill(); G.paused = true; G.muteEngine = true; $('#msg').style.opacity = 0;
    panel(`<h3>MISIÓN FALLIDA</h3><div class="sub">${ch.t.toUpperCase()}</div><p class="quote">${why}</p><div class="tip"><b>CONSEJO</b>${tipFor(ch, why)}</div>
      <div class="row"><button class="main" data-a="retry">REINTENTAR</button><button data-a="menu">CAPÍTULOS</button></div>`, 'menu');
  }
  function complete(ch) {
    const first = ch.id > save.done;
    if (first) { save.done = ch.id; if (ch.pay) save.money += ch.pay; if (ch.debt) { save.money -= save.debt; save.debt = 0; } store(); }
    const next = CHAPTERS.find(c => c.id === ch.id + 1);
    if (ch.auto && next) return begin(next);
    kill(); G.paused = true; G.muteEngine = true;
    const lines = (ch.pay ? `<div class="line"><span>${ch.payT}</span><b>${pesos(ch.pay)}</b></div>` : '') + (ch.debt ? `<div class="line"><span>Pago al banco</span><b>−${pesos(480000)}</b></div>` : '') +
      `<div class="line"><span>Dinero</span><b>${pesos(save.money)}</b></div><div class="line"><span>Deuda con el banco</span><b>${save.debt ? pesos(save.debt) : 'PAGADA'}</b></div>`;
    if (ch.last) return panel(`<h3>FIN DEL ACTO 1</h3><div class="sub">LA GOLONDRINA</div>${lines}<p class="quote" style="margin-top:16px">Nicanor ya pagó el banco, ya conoce al Poeta y ya tiene un rival en el cielo.<br>Lo que sigue es subir… y subir cuesta.</p><p class="quote">El Acto 2 · <b>Rey del cielo</b> viene en camino.</p>
      <div class="row"><button class="main" data-a="menu">CAPÍTULOS</button><button data-a="free">VUELO LIBRE</button></div>`, 'menu');
    panel(`<h3>CAPÍTULO ${ch.id}</h3><div class="sub">${ch.t.toUpperCase()} · COMPLETADO</div>${lines}
      <div class="row">${next ? `<button class="main" data-a="next">SIGUIENTE CAPÍTULO</button>` : ''}<button data-a="menu">CAPÍTULOS</button></div>`, 'menu');
  }

  /* ============================ MÚSICA ============================ */
  // Del Rio Bravo (Kevin MacLeod, CC BY 4.0) en título y menús; Sancho Panza gets a Latte (Kevin MacLeod, CC BY 4.0) en tarjetas y escenas; tensión en las misiones duras.
  // En vuelo normal se deja solo el motor. Baja sola cuando alguien habla.
  const MUS = { bufs: {}, loading: {}, cur: null, src: null, g: null };
  function musBuf(n) {
    if (MUS.bufs[n] || MUS.loading[n] || !G.ac) return MUS.bufs[n];
    MUS.loading[n] = fetch('musica/' + n + '.mp3').then(r => r.arrayBuffer()).then(b => G.ac.decodeAudioData(b)).then(b => MUS.bufs[n] = b).catch(() => { });
  }
  function musWant() {
    if (FM.playing && G.started) return null; // suena tu radio: la música del juego se calla
    if (!G.started || ($('#panel').classList.contains('on') && $('#panel').dataset.k === 'menu')) return 'rio'; // título y menús de capítulos: Del Rio Bravo
    if ($('#panel').classList.contains('on')) return null; // pausa, ajustes y radio: en silencio
    if ($('#card').classList.contains('on') || body.classList.contains('cine')) return 'sancho';
    if (current && current.tense) return 'tension';
    return null;
  }
  setInterval(() => {
    const ac = G.ac; if (!ac) return; musBuf('rio'); musBuf('sancho'); musBuf('tension'); // se cargan desde el principio
    const want = musWant(), t = ac.currentTime;
    if (want !== MUS.cur) {
      const buf = want && musBuf(want); if (want && !buf) return; // espera a que cargue
      if (MUS.g) { const g = MUS.g, s = MUS.src; g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, .5); setTimeout(() => { try { s.stop(); } catch (e) { } }, 3000); }
      MUS.cur = want; MUS.src = MUS.g = null;
      if (want) { const s = ac.createBufferSource(); s.buffer = buf; s.loop = true; const g = ac.createGain(); g.gain.value = 0; s.connect(g); g.connect(ac.destination); s.start(); MUS.src = s; MUS.g = g; }
    }
    if (MUS.g) { const base = MUS.cur === 'tension' ? .38 : MUS.cur === 'rio' ? .55 : .5, talking = VO.src || VO.lvl > .05; MUS.g.gain.setTargetAtTime(base * G.AJ.mus * (talking ? .35 : 1) * (G.paused && !$('#panel').classList.contains('on') ? 0 : 1), t, .6); }
    fmTick();
  }, 120);

  /* ============================ RADIO (tu música) ============================ */
  // Tus MP3/MP4 se guardan solo en este celular (IndexedDB) y suenan mientras vuelas.
  const FM = { list: [], i: -1, playing: false, shuffle: false, el: new Audio(), g: null, db: null, keep: true, url: null };
  FM.el.preload = 'auto'; FM.el.setAttribute('playsinline', '');
  const fmName = f => f.replace(/\.[a-z0-9]{2,4}$/i, '').replace(/[_]+/g, ' ').trim();
  function fmDB() {
    if (FM.db) return Promise.resolve(FM.db);
    return new Promise((ok, no) => { try { const r = indexedDB.open('zopilote_radio', 1); r.onupgradeneeded = () => r.result.createObjectStore('songs', { keyPath: 'id', autoIncrement: true }); r.onsuccess = () => ok(FM.db = r.result); r.onerror = () => no(r.error); } catch (e) { no(e); } });
  }
  const fmTx = (mode, fn) => fmDB().then(db => new Promise((ok, no) => { const t = db.transaction('songs', mode), st = t.objectStore('songs'), r = fn(st); t.oncomplete = () => ok(r && r.result); t.onerror = () => no(t.error); }));
  fmTx('readonly', st => st.getAll()).then(a => { FM.list = (a || []).map(x => ({ id: x.id, name: x.name, blob: x.blob })); }).catch(() => { FM.keep = false; });
  async function fmAdd(files) {
    for (const f of files) {
      const item = { name: fmName(f.name), blob: f };
      if (FM.keep) { try { item.id = await fmTx('readwrite', st => st.add(item)); } catch (e) { FM.keep = false; } }
      FM.list.push(item);
    }
  }
  function fmRoute() {
    if (FM.g || !G.ac) return;
    try { const src = G.ac.createMediaElementSource(FM.el); FM.g = G.ac.createGain(); FM.g.gain.value = 0; src.connect(FM.g); FM.g.connect(G.ac.destination); } catch (e) { }
  }
  function fmPlay(i) {
    if (!FM.list.length) return; FM.i = ((i % FM.list.length) + FM.list.length) % FM.list.length;
    G.startAudio(); fmRoute(); if (G.ac && G.ac.state === 'suspended') G.ac.resume();
    if (FM.url) URL.revokeObjectURL(FM.url); FM.url = URL.createObjectURL(FM.list[FM.i].blob);
    FM.el.src = FM.url; FM.playing = true; FM.el.play().catch(() => { FM.playing = false; fmShow(); }); fmShow();
  }
  function fmNext(d = 1) { if (!FM.list.length) return; fmPlay(FM.shuffle && FM.list.length > 1 ? (FM.i + 1 + Math.floor(Math.random() * (FM.list.length - 1))) : FM.i + d); }
  function fmToggle() { if (FM.playing) { FM.el.pause(); FM.playing = false; fmShow(); } else if (FM.i >= 0 && FM.el.src) { fmRoute(); FM.el.play().then(() => { FM.playing = true; fmShow(); }).catch(() => { }); FM.playing = true; fmShow(); } else fmPlay(0); }
  FM.el.addEventListener('ended', () => fmNext(1));
  FM.el.addEventListener('error', () => { if (FM.playing) setTimeout(() => fmNext(1), 400); });
  function fmShow() {
    const cur = FM.i >= 0 && FM.list[FM.i];
    $('#fmNow').classList.toggle('on', !!(cur && FM.playing)); $('#fmT').textContent = cur ? cur.name : '';
    G.setRadioText(cur && FM.playing ? cur.name : '');
    if ($('#panel').dataset.k === 'radio' && $('#panel').classList.contains('on')) fmPanel(fmBack);
  }
  function fmTick() {
    if (!FM.g || !G.ac) return;
    const talking = VO.src || VO.lvl > .05, scene = body.classList.contains('cine') || $('#card').classList.contains('on');
    const v = FM.playing && G.started ? G.AJ.radio * (talking ? .25 : scene ? .55 : 1) : 0;
    FM.g.gain.setTargetAtTime(v, G.ac.currentTime, .25);
  }
  let fmBack = 'resume';
  function fmPanel(back) {
    fmBack = back; const cur = FM.i >= 0 && FM.list[FM.i];
    const seg = `<div class="seg">${[[0, 'NO'], [.45, 'BAJO'], [.8, 'MEDIO'], [1.1, 'ALTO']].map(([v, t]) => `<button data-a="fmvol" data-v="${v}" class="${G.AJ.radio === v ? 'on' : ''}">${t}</button>`).join('')}</div>`;
    let h = `<h3>RADIO</h3><div class="sub">TU MÚSICA · SE QUEDA SOLO EN ESTE CELULAR</div>
      <div class="fmnow">${cur ? (FM.playing ? '♪ ' : '❚❚ ') + esc(cur.name) : FM.list.length ? 'Toca una canción para empezar' : 'Todavía no hay canciones'}</div>
      <div class="row fmctl"><button data-a="fmprev">⏮</button><button class="main" data-a="fmplay">${FM.playing ? '❚❚' : '▶'}</button><button data-a="fmnext">⏭</button><button data-a="fmshuf" class="${FM.shuffle ? 'on' : ''}">ALEATORIO</button></div>
      <div class="opt">Volumen de la radio${seg}</div>
      <label class="fmadd">+ AGREGAR CANCIONES (MP3 o MP4)<input id="fmFile" type="file" multiple accept="audio/*,video/mp4,.mp3,.mp4,.m4a,.aac,.wav,.ogg"></label>`;
    if (!FM.keep) h += `<div class="fmnote">En esta pantalla tus canciones se borran al cerrar el juego.</div>`;
    FM.list.forEach((x, i) => h += `<div class="fmsong${i === FM.i ? ' cur' : ''}"><button data-a="fmsong" data-i="${i}">${i === FM.i && FM.playing ? '♪ ' : ''}${esc(x.name)}</button><button class="del" data-a="fmdel" data-i="${i}" aria-label="Quitar">✕</button></div>`);
    h += `<div class="row"><button class="main" data-a="${back}">LISTO</button></div>`;
    panel(h, 'radio');
  }
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function openRadio(back) { if (!G.started) return; G.paused = true; G.muteEngine = true; fmPanel(back); }
  $('#bFm').onclick = () => openRadio('resume');
  $('#fmNow').onclick = () => openRadio('resume');
  $('#panel').addEventListener('change', async e => {
    if (e.target.id !== 'fmFile' || !e.target.files.length) return;
    const n = FM.list.length; $('.fmadd').firstChild.textContent = 'GUARDANDO…';
    await fmAdd([...e.target.files]); if (!FM.playing) fmPlay(n); else fmPanel(fmBack);
  });

  /* ============================ MENÚS ============================ */
  function panel(html, kind) { const p = $('#panel'); p.innerHTML = html; p.dataset.k = kind || ''; p.classList.add('on'); p.scrollTop = 0; }
  $('#panel').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const a = b.dataset.a;
    if (G.ac && G.ac.state === 'suspended') G.ac.resume();
    if (a === 'retry') begin(current);
    else if (a === 'next') begin(CHAPTERS.find(c => c.id === current.id + 1));
    else if (a === 'menu') chapters();
    else if (a === 'free') startFree();
    else if (a === 'resume') { $('#panel').classList.remove('on'); G.paused = false; G.muteEngine = false; if (G.ac) G.ac.resume(); }
    else if (a === 'title') toTitle();
    else if (a === 'reset') { $('#panel').classList.remove('on'); G.paused = false; G.muteEngine = false; G.resetPlane(); }
    else if (a === 'ch') begin(CHAPTERS.find(c => c.id === +b.dataset.id));
    else if (a === 'aj') { const k = b.dataset.k, v = b.dataset.v; G.AJ[k] = v === 'true' ? true : v === 'false' ? false : +v; G.saveAJ(); ajustes(b.closest('#panel').querySelector('.row button').dataset.a); }
    else if (a === 'close') $('#panel').classList.remove('on');
    else if (a === 'ajP') ajustes('pause');
    else if (a === 'pause') $('#bPause').onclick();
    else if (a === 'fmP') openRadio('pause');
    else if (a === 'fmplay') fmToggle();
    else if (a === 'fmnext') fmNext(1);
    else if (a === 'fmprev') fmNext(-1);
    else if (a === 'fmshuf') { FM.shuffle = !FM.shuffle; fmPanel(fmBack); }
    else if (a === 'fmsong') fmPlay(+b.dataset.i);
    else if (a === 'fmvol') { G.AJ.radio = +b.dataset.v; G.saveAJ(); fmPanel(fmBack); }
    else if (a === 'fmdel') {
      const i = +b.dataset.i, x = FM.list[i]; FM.list.splice(i, 1);
      if (x && x.id != null && FM.keep) fmTx('readwrite', st => st.delete(x.id)).catch(() => { });
      if (i === FM.i) { FM.el.pause(); FM.playing = false; FM.i = -1; if (FM.list.length) fmPlay(Math.min(i, FM.list.length - 1)); else fmShow(); }
      else if (i < FM.i) FM.i--;
      fmPanel(fmBack);
    }
  });
  function chapters() {
    kill(); G.paused = true; G.muteEngine = true;
    let h = `<h3>HISTORIA</h3><div class="sub">DINERO ${pesos(save.money)} · DEUDA ${save.debt ? pesos(save.debt) : 'PAGADA'}</div>`;
    for (const a of ACTS) {
      h += `<div class="act">${a.name}${a.soon ? ' · PRÓXIMAMENTE' : ''}</div>`;
      if (a.soon) { a.ch.forEach((t, i) => h += `<button class="ch" disabled>${t}<span>PRONTO</span></button>`); continue; }
      for (const c of a.ch) {
        const open = c.id <= save.done + 1, isNext = c.id === save.done + 1;
        h += `<button class="ch${isNext ? ' next' : ''}" data-a="ch" data-id="${c.id}" ${open ? '' : 'disabled'}><img src="fotos/c${c.id}.jpg" alt=""><em>${c.id ? c.id + ' · ' : ''}${c.t}</em><span>${c.id <= save.done ? 'REPETIR' : isNext ? 'JUGAR' : 'BLOQUEADO'}</span></button>`;
      }
    }
    h += `<div class="row"><button data-a="title">VOLVER</button></div>`;
    panel(h, 'menu');
  }
  function toTitle() { if (FM.playing) { FM.el.pause(); FM.playing = false; fmShow(); } titleButtons(); kill(); $('#panel').classList.remove('on'); body.classList.remove('playing', 'story'); $('#title').classList.remove('hidden'); G.started = false; G.paused = false; titleView(); }
  function startFree() {
    kill(); current = null; G.free = true; G.paused = false; G.muteEngine = false; $('#panel').classList.remove('on');
    if (G.preset.night && G.preset.storm) G.applyPreset(G.PRESETS[0]);
    body.classList.add('playing'); body.classList.remove('story'); $('#title').classList.add('hidden');
    G.startAudio(); G.started = true; full(); G.resetPlane();
  }
  $('#bPause').onclick = () => {
    if (!G.started) return; G.paused = true; G.muteEngine = true; if (G.ac && VO.src) G.ac.suspend();
    panel(`<h3>PAUSA</h3><div class="sub">${current ? current.t.toUpperCase() : 'VUELO LIBRE'}</div><div class="row" style="flex-direction:column;align-items:stretch">
      <button class="main" data-a="resume">CONTINUAR</button>${current ? '<button data-a="retry">REINICIAR CAPÍTULO</button><button data-a="menu">CAPÍTULOS</button>' : '<button data-a="reset">VOLVER A LA PISTA</button><button data-a="menu">HISTORIA</button>'}<button data-a="fmP">RADIO</button><button data-a="ajP">AJUSTES</button><button data-a="title">SALIR</button></div>`, 'pause');
  };
  // Pantalla de título: la cámara baja junto a la pista.
  function titleView() { G.resetPlane(); cam(t => { const [x, z] = at(G.STRIP, -372 + Math.min(t, 60) * .35, -15); return [V3(x, G.STRIP.h + 2.4, z), V3(S.pos.x, S.pos.y + 1.2, S.pos.z), 44]; }); }
  $('#bStory').onclick = () => { G.startAudio(); if (save.done < 0) begin(CHAPTERS[0]); else chapters(); };
  const nextCh = () => CHAPTERS.find(c => c.id === save.done + 1);
  function titleButtons() {
    const n = nextCh(); $('#bCont').style.display = save.done >= 0 && n ? '' : 'none';
    if (n) $('#bCont').textContent = 'CONTINUAR · ' + (n.id ? 'CAP. ' + n.id : 'PRÓLOGO');
    $('#bStory').textContent = save.done < 0 ? 'HISTORIA' : 'CAPÍTULOS';
  }
  // En el título, el primer toque prende el sonido para que suene la música.
  const wake = () => { G.startAudio(); if (G.ac && G.ac.state === 'suspended') G.ac.resume(); };
  addEventListener('pointerdown', wake, { once: true }); addEventListener('keydown', wake, { once: true });
  $('#bCont').onclick = () => { G.startAudio(); const n = nextCh(); if (n) begin(n); };
  function ajustes(back) {
    const A = G.AJ, seg = (k, opts) => `<div class="seg">${opts.map(([v, t]) => `<button data-a="aj" data-k="${k}" data-v="${v}" class="${String(A[k]) === String(v) ? 'on' : ''}">${t}</button>`).join('')}</div>`;
    panel(`<h3>AJUSTES</h3><div class="sub">SE GUARDAN EN TU CELULAR</div>
      <div class="opt">Motor y sonidos${seg('sfx', [[0, 'NO'], [.5, 'BAJO'], [1, 'ALTO']])}</div>
      <div class="opt">Voces${seg('voz', [[0, 'NO'], [.6, 'BAJO'], [1, 'ALTO']])}</div>
      <div class="opt">Música${seg('mus', [[0, 'NO'], [.4, 'BAJO'], [.7, 'ALTO']])}</div>
      <div class="opt">Sensibilidad del dedo${seg('sens', [[.7, 'SUAVE'], [1, 'NORMAL'], [1.4, 'RÁPIDA']])}</div>
      <div class="opt">Arriba / abajo${seg('inv', [[false, 'NORMAL'], [true, 'INVERTIDO']])}</div>
      <div class="row"><button class="main" data-a="${back}">LISTO</button></div>`);
  }
  $('#bAj').onclick = () => ajustes('close');
  $('#bFree').onclick = startFree;
  $('#load').style.display = 'none'; $('#menu').classList.remove('hidden'); titleButtons();
  $('#help').innerHTML = G.isTouch ? 'Dedo izquierdo: arrastra para subir, bajar y girar · Barra derecha: motor' : 'W / S subir y bajar · A / D girar · ↑ / ↓ motor · Espacio frenar · C cámara';
  titleView();

  /* ============================ PRÓLOGO · 1986 ============================ */
  async function prologo() {
    await cardOn(); await preset('NOCHE');
    cine(true); inAir(2300, G.canyonZ(2300), 90, yawAlongX(2300, -1), 44); S.eFail = 1; S.thr = .7; autopilot(44, -.6);
    cam(t => { const fx = -Math.sin(S.yaw), fz = -Math.cos(S.yaw), rx = Math.cos(S.yaw), rz = -Math.sin(S.yaw); return [V3(S.pos.x + rx * 16 + fx * (14 - t * 1.2), S.pos.y + 2.5, S.pos.z + rz * 16 + fz * (14 - t * 1.2)), V3(S.pos.x, S.pos.y + 1, S.pos.z), 40]; });
    await cardOff();
    await sleep(2.2);
    G.radioBlip();
    await talk([['CUCA', 'Nicanor… mijo, si me escuchas… regresa.', 'r']]);
    cam(() => { const fx = -Math.sin(S.yaw), fz = -Math.cos(S.yaw), rx = Math.cos(S.yaw), rz = -Math.sin(S.yaw); return [V3(S.pos.x + fx * 7 + rx * 2.2, S.pos.y + 1.6, S.pos.z + fz * 7 + rz * 2.2), V3(S.pos.x - fx * 1, S.pos.y + 1.1, S.pos.z - fz * 1), 46]; });
    await talk([['N', 'Los zopilotes siempre regresan, amá.']]);
    await sleep(1.6);
    await cardOn('SIERRA DE ABAJO', 'TRES AÑOS ANTES', '', 'first'); await sleep(1.4);
  }

  /* ============================ 1 · POLVO DE PLATA ============================ */
  async function polvoDePlata() {
    await cardOn('CAPÍTULO 1', 'POLVO DE PLATA', '', 'first'); await preset('MAÑANA');
    const ST = G.STRIP; onStrip(ST, -335); G.resetFields();
    const [px, pz] = [S.pos.x, S.pos.z];
    put(F.ITZEL, ...at(ST, -327, -7.5), ...at(ST, -331.5, -6.5)); put(F.N, ...at(ST, -331.5, -6.5), ...at(ST, -327, -7.5)); put(F.GUERO, ...at(ST, -300, -24), px, pz); F.GUERO.userData.wave = 1;
    cine(true); await sleep(.2);
    cam(t => [V3(...xyz(ST, -300 + t * .8, 28, 7)), V3(px, ST.h + 1.5, pz), 44]);
    await cardOff();
    await talk([['GUERO', '¡Zopilote! ¿Hoy sí me llevas?'], ['N', 'Cuando te alcances los pedales, Güero.']]);
    cam(V3(...xyz(ST, -328.6, -13, 1.6)), V3(...xyz(ST, -329.3, -6.8, 1.3)), 40);
    await talk([['ITZEL', 'La Golondrina anda tosiendo, Nicanor. Fumigas las cuatro parcelas de don Chema y te bajas, ¿eh? Mañana le abro el motor.'],
      ['N', 'Tranquila. Esta avioneta era de mi papá: aguanta más que tú y yo juntos.'], ['ITZEL', 'Por eso mismo. Ya está viejita.']]);
    F.N.visible = false; F.GUERO.userData.wave = 0; cine(false); camOff();
    obj('Despega: sube el motor y, pasando 90 km/h, jala hacia ti.');
    target(V3(...xyz(ST, 200, 0, 20)), 'PISTA');
    await until(() => !S.ground && agl() > 12);
    S.spray = 1; let hinted = false, warned = 0; const listo = [0, 0, 0, 0];
    obj('Fumiga las 4 parcelas: una pasada bajita (menos de 20 m) a lo largo de las cuatro.');
    radio('ITZEL', 'Las parcelas están junto a la pista, del lado del río. Haz pasadas largas y bajitas: cada pasada riega las cuatro.', 7);
    await every(dt => {
      const done = G.FIELDS.map(G.fieldDone), k = done.filter(d => d >= .6).length, cur = done.findIndex(d => d < .6);
      done.forEach((d, i) => { if (d >= .6 && !listo[i]) { listo[i] = 1; G.radioBlip(); G.say(`¡PARCELA ${i + 1} LISTA!  +$3,000`, 1.8); } });
      if (cur < 0) return true;
      const f = G.FIELDS[cur]; target(V3(...xyz(ST, (f.u0 + f.u1) / 2, (f.v0 + f.v1) / 2, 8)), 'PARCELA ' + (cur + 1));
      prog(`PARCELAS LISTAS ${k} DE 4   ·   ESTA PARCELA ${Math.min(100, Math.round(done[cur] / .6 * 100))}%`);
      if (S.spraying && !hinted) { hinted = true; radio('ITZEL', 'Así mero. Se ve la nube desde aquí.'); }
      warned -= dt; if (!S.spraying && agl() < 70 && agl() > 24 && nearFields() && warned < 0) { warned = 5; G.say('Más bajito: a menos de 20 metros', 2); }
    });
    S.spray = 0; S.eFail = 1;
    radio('ITZEL', '¡Nicanor! ¡Desde aquí oigo cómo truena ese motor! ¡Regrésate ya!', 5);
    obj('¡El motor está fallando! Aterriza en la pista de Tepalcate.'); target(stripCenter(ST), 'TEPALCATE');
    await sleep(5); radio('N', 'Ya voy, ya voy… aguanta, Golondrina.', 3.5);
    await until(() => landedOn(ST, 1.5));
    S.eFail = 0; S.thr = 0; cine(true); target(null);
    put(F.N, S.pos.x + Math.cos(S.yaw) * 2.6, S.pos.z - Math.sin(S.yaw) * 2.6, S.pos.x + Math.cos(S.yaw) * 8, S.pos.z - Math.sin(S.yaw) * 8);
    put(F.GUERO, S.pos.x + Math.cos(S.yaw) * 6, S.pos.z - Math.sin(S.yaw) * 6.5, F.N.position.x, F.N.position.z); F.GUERO.userData.wave = 1;
    put(F.ITZEL, S.pos.x + Math.cos(S.yaw) * 7.5, S.pos.z - Math.sin(S.yaw) * 3, F.N.position.x, F.N.position.z);
    const c0 = F.N.position.clone();
    cam(t => [V3(c0.x + Math.cos(S.yaw) * 9 - Math.sin(S.yaw) * 6 + t * .2, c0.y + 1.6, c0.z - Math.sin(S.yaw) * 9 - Math.cos(S.yaw) * 6), V3(c0.x + Math.cos(S.yaw) * 2, c0.y + 1.1, c0.z - Math.sin(S.yaw) * 2), 40]);
    await talk([['GUERO', '¡Eres el mejor piloto del mundo!'], ['N', 'Del mundo no, Güero. Nomás de Tepalcate.'], ['ITZEL', 'Un día de estos no vas a llegar, Nicanor.'], ['N', 'Los zopilotes siempre regresan.']]);
    await sleep(.4);
  }
  const xyz = (S0, u, w, up) => { const [x, z] = at(S0, u, w); return [x, G.groundH(x, z) + up, z]; };
  const nearFields = () => G.FIELDS.some(f => { const [u, w] = G.stripLocal(S.pos.x, S.pos.z); return u > f.u0 - 40 && u < f.u1 + 40 && w > f.v0 - 40 && w < f.v1 + 40; });

  /* ============================ 2 · LA CARTA DEL BANCO ============================ */
  async function cartaDelBanco() {
    await cardOn('CAPÍTULO 2', 'LA CARTA DEL BANCO', '', 'first'); await preset('NOCHE');
    const fo = G.STRIP.fonda; onStrip(G.STRIP, -335); G.muteEngine = true;
    const back = G.STRIP.fondaN.clone().setY(0).normalize(); // de la fonda hacia afuera
    const side = V3(-back.z, 0, back.x);
    put(F.CUCA, fo.x + side.x * .75, fo.z + side.z * .75, fo.x - side.x, fo.z - side.z); put(F.N, fo.x - side.x * .75, fo.z - side.z * .75, fo.x + side.x, fo.z + side.z);
    // foco de la fonda: la misma luz del coche, colgada sobre la puerta
    G.carLight.position.set(fo.x + back.x * 2.6, fo.y + 3.2, fo.z + back.z * 2.6); G.carLight.target.position.set(fo.x, fo.y + .9, fo.z); G.carLight.color.set('#ffc98a'); G.carLight.intensity = 70;
    cine(true);
    cam(t => { const k = 5.2 - Math.min(t, 12) * .08; return [V3(fo.x + back.x * k + side.x * .6, fo.y + 1.55, fo.z + back.z * k + side.z * .6), V3(fo.x - back.x * .4, fo.y + 1.25, fo.z - back.z * .4), 40]; });
    await cardOff();
    $('#letter').innerHTML = `<h3>BANCO AGRÍCOLA DE LA SIERRA</h3>Tepalcate, a 14 de marzo de 1983.<br><br>Sr. Nicanor Ledesma:<br><br>Le notificamos que cuenta con <b>treinta (30) días</b> para liquidar su adeudo de <b>$480,000.00</b> pesos.<br><br>De lo contrario, el banco procederá al embargo de la aeronave matrícula <b>XB-ZOP</b>, «La Golondrina».`;
    $('#letter').classList.add('on'); body.classList.add('reading'); tapped = false;
    await talk([['N', 'Banco Agrícola de la Sierra… cuenta con treinta días para pagar cuatrocientos ochenta mil pesos… o el banco embarga la aeronave… La Golondrina.']]);
    $('#letter').classList.remove('on'); body.classList.remove('reading');
    await talk([['N', 'Treinta días, amá. Si nos quitan la Golondrina, no tenemos nada.'], ['CUCA', '…'], ['N', '¿Qué tiene? ¿Por qué llora?'],
      ['CUCA', 'Nada, mijo. Es que tu papá… tu papá recibió una carta igualita.'], ['N', '¿Y qué hizo?']]);
    cam(V3(fo.x + back.x * 1.6 - side.x * 1.5, fo.y + 1.6, fo.z + back.z * 1.6 - side.z * 1.5), V3(F.CUCA.position.x, fo.y + 1.5, F.CUCA.position.z), 30);
    await talk([['CUCA', 'Se fue a volar.'], ['CUCA', 'Y ya no regresó.']]);
    await sleep(.8); G.muteEngine = false;
  }

  /* ============================ 3 · LA CARRETERA ============================ */
  async function laCarretera() {
    await cardOn('CAPÍTULO 3', 'LA CARRETERA', '', 'first'); await preset('TORMENTA');
    inAir(1700, G.canyonZ(1700), 110, yawAlongX(1700, -1), 44); S.turb = .7; autopilot(44, 0);
    spawnTrucks();
    cine(true); cam(chase(16, 4.5, 5, 48)); await cardOff();
    await sleep(1.2);
    G.radioBlip();
    await talk([['ITZEL', '(radio) Nicanor, ¿me oyes? Se fue la luz en todo Tepalcate y la pista está hecha un lodazal. ¡No bajes aquí!'],
      ['N', 'Me queda gasolina para diez minutos, Itzel. ¿Dónde quieres que baje, en el río?', 'r'],
      ['ITZEL', 'La carretera federal. Está derechita junto al pueblo… nomás fíjate en los tráilers.', 'r']]);
    G.drive = null; cine(false); camOff(); S.thr = .55;
    obj('Aterriza en la carretera federal. Cuidado con los tráilers.');
    target(V3(-650, G.groundH(-650, G.roadZ(-650)) + 2, G.roadZ(-650)), 'CARRETERA');
    G.HOOK.crash = () => fail('La tormenta te tumbó. Vuela más despacio y alinéate con la carretera.');
    await every(dt => {
      moveTrucks(dt);
      for (const t of trucks) if (t.g.position.distanceTo(S.pos) < 7) { fail('Te estampaste contra un tráiler.'); return false; }
      if (S.ground && S.V < 3) {
        if (Math.abs(S.pos.z - G.roadZ(S.pos.x)) < 5) return true;
        if (landedOn(G.STRIP, 3)) { fail('La pista estaba hecha lodo y la Golondrina se clavó. Itzel te lo advirtió.'); return false; }
        fail('Te atascaste en el monte. Tenías que bajar en la carretera.'); return false;
      }
    });
    S.thr = 0; S.turb = 0; cine(true); target(null);
    // llega un coche negro
    const fx = -Math.sin(S.yaw), fz = -Math.cos(S.yaw), dirX = Math.sign(fx) || 1;
    car = car || G.makeCar(); car.visible = true;
    const cx = S.pos.x + dirX * 40, cz = G.roadZ(cx), cy = G.groundH(cx, cz);
    car.position.set(cx, cy, cz); car.rotation.y = Math.atan2(S.pos.x - cx, S.pos.z - cz) + Math.PI;
    G.carLight.color.set('#fff3d6'); G.carLight.position.set(cx - dirX * 2.7, cy + .8, cz); G.carLight.target.position.set(S.pos.x, S.pos.y + 1, S.pos.z); G.carLight.intensity = 260;
    put(F.POETA, cx - dirX * 1.5, cz + 2.2, S.pos.x, S.pos.z);
    put(F.N, S.pos.x + dirX * 5, S.pos.z + 2.5, cx, cz);
    const mid = V3((cx + S.pos.x) / 2, cy, (cz + S.pos.z) / 2);
    cam(t => [V3(S.pos.x - dirX * 4, cy + 1.6, cz - 6 + t * .1), V3(cx, cy + 1.4, cz + 1), 38]);
    await sleep(1.5);
    await talk([['POETA', 'Bravo. Bravísimo.']]);
    cam(V3(mid.x, cy + 1.6, mid.z - 7), V3(F.POETA.position.x, cy + 1.5, F.POETA.position.z), 32);
    await talk([['POETA', 'Su papá también aterrizaba así, Nicanor. Sin miedo y sin permiso.'], ['N', '¿Usted conoció a mi papá?'],
      ['POETA', '«Lo que el viento se lleva, el viento lo regresa.» Venga a verme. Tengo trabajo para un piloto como usted.'],
      ['POETA', 'Y no se preocupe por el banco. De eso me encargo yo… si usted quiere.']]);
    await sleep(.5);
  }
  function spawnTrucks() {
    const cols = ['#8a2f25', '#2f4e6a', '#c9a23a', '#3e5b3a', '#7a7a76'];
    trucks = [-1900, -900, 150, 900, 1600].map((x, i) => { const g = G.makeTruck(cols[i]); g.visible = true; return { g, x, dir: i % 2 ? 1 : -1, sp: 13 + i * 1.3 }; });
    moveTrucks(0);
  }
  function moveTrucks(dt) {
    for (const t of trucks) {
      t.x += t.dir * t.sp * dt; if (t.x < -2600) t.x = 2000; if (t.x > 2000) t.x = -2600;
      const z = G.roadZ(t.x) + t.dir * 1.9, z2 = G.roadZ(t.x + t.dir) + t.dir * 1.9;
      t.g.position.set(t.x, G.groundH(t.x, z), z); t.g.rotation.y = Math.atan2(-(t.dir), -(z2 - z));
    }
  }

  /* ============================ 4 · LAS CAJAS ============================ */
  async function lasCajas() {
    await cardOn('CAPÍTULO 4', 'LAS CAJAS', '', 'first'); await preset('ATARDECER');
    const ST = G.STRIP, S2 = G.STRIP2; onStrip(ST, -335); S.load = 1;
    car = car || G.makeCar(); car.visible = true; const [cx, cz] = at(ST, -318, -16); car.position.set(cx, G.groundH(cx, cz), cz); car.rotation.y = -ST.a - Math.PI / 2;
    put(F.POETA, ...at(ST, -326, -10), S.pos.x, S.pos.z); put(F.N, ...at(ST, -331, -6), ...at(ST, -326, -10));
    put(F.PEON1, ...at(ST, -338, -4), S.pos.x, S.pos.z); put(F.PEON2, ...at(ST, -342, -7), S.pos.x, S.pos.z); F.PEON2.userData.walk = 1;
    cine(true);
    cam(t => [V3(...xyz(ST, -312 + t * .3, 3, 2.2)), V3(...xyz(ST, -330, -7, 1.4)), 40]);
    await cardOff();
    await talk([['POETA', 'Café de la sierra, Nicanor. Del mejor.'], ['N', '¿Y por qué no lo mandan en camión?']]);
    cam(V3(...xyz(ST, -322.5, -5, 1.65)), V3(F.POETA.position.x, F.POETA.position.y + 1.35, F.POETA.position.z), 30);
    await talk([['POETA', 'Porque los caminos tienen ojos, y el cielo no. No pregunte, no abra, no se detenga.'],
      ['POETA', 'Lo esperan en la pista de la Selva Muda, cañón abajo. Le pago lo de un año.']]);
    hideAll(); car.visible = false; cine(false); camOff();
    obj('Despega con la carga. Pesa más: vas a necesitar más pista.'); target(V3(...xyz(ST, 200, 0, 20)), 'PISTA');
    await until(() => !S.ground && agl() > 12);
    obj('Lleva la carga a la pista de la Selva Muda, cañón abajo.'); target(stripCenter(S2), 'SELVA MUDA');
    put(F.PEON1, S2.camp.x + 4, S2.camp.z + 3, S2.x, S2.z); put(F.PEON2, S2.camp.x - 3, S2.camp.z + 4, S2.x, S2.z);
    let tip = 0;
    await every(dt => { tip += dt; if (tip > 14 && tip < 99) { tip = 99; radio('POETA', 'Siga el río, Nicanor. La pista está junto al agua.'); } return landedOn(S2, 2.5); });
    obj('Rueda hasta el campamento y frena para que descarguen.'); target(V3(S2.camp.x, S2.camp.y + 2, S2.camp.z), 'CAMPAMENTO');
    let w = 0;
    await every(dt => { const d = Math.hypot(S.pos.x - S2.camp.x, S.pos.z - S2.camp.z); if (d < 70 && S.V < 1.5 && S.ground) w += dt; prog(d < 70 ? `DESCARGANDO… ${Math.min(100, Math.round(w / 5 * 100))}%` : ''); F.PEON1.userData.walk = F.PEON2.userData.walk = d < 70 ? 1 : 0; return w >= 5; });
    S.load = 0; prog(''); radio('PEON', 'Ándele, ya váyase. Aquí no se queda nadie.');
    obj('Regresa a Tepalcate.'); target(stripCenter(ST), 'TEPALCATE');
    await until(() => !S.ground && agl() > 10); hideAll();
    await until(() => landedOn(ST, 2));
    S.thr = 0; cine(true); target(null);
    const [ix, iz] = at(ST, -295, -26); put(F.ITZEL, ix, iz, S.pos.x, S.pos.z);
    const sx = S.pos.x + Math.cos(S.yaw) * 3, sz = S.pos.z - Math.sin(S.yaw) * 3; put(F.N, sx, sz, ix, iz);
    const nn = V3(ix - sx, 0, iz - sz); const L = nn.length(); nn.normalize(); F.N.position.set(ix - nn.x * 2.2, G.groundH(ix, iz), iz - nn.z * 2.2); F.N.rotation.y = Math.atan2(nn.x, nn.z);
    const sd = V3(-nn.z, 0, nn.x);
    const gy = (F.N.position.y + F.ITZEL.position.y) / 2;
    cam(V3(ix - nn.x * 1.1 + sd.x * 5.5, gy + 1.55, iz - nn.z * 1.1 + sd.z * 5.5), V3(ix - nn.x * 1.1, gy + 1.15, iz - nn.z * 1.1), 36);
    await talk([['N', 'Ya pagué el banco, Itzel. La Golondrina es nuestra.'], ['ITZEL', '¿De dónde sacaste tanto dinero?'], ['N', 'Un flete. Café.']]);
    cam(V3(F.N.position.x + sd.x * 1.3 - nn.x * 1.6, gy + 1.62, F.N.position.z + sd.z * 1.3 - nn.z * 1.6), V3(ix, F.ITZEL.position.y + 1.5, iz), 30);
    await talk([['ITZEL', 'Café.'], ['ITZEL', '…Ajá.']]);
    await cardOn('', '', 'Era la primera vez que Nicanor le mentía a Itzel.', 'last'); await sleep(2.2);
  }

  /* ============================ 5 · LA GARGANTA DEL DIABLO ============================ */
  async function laGarganta() {
    await cardOn('CAPÍTULO 5', 'LA GARGANTA DEL DIABLO', '', 'first'); await preset('ATARDECER');
    const ST = G.STRIP, S2 = G.STRIP2; onStrip(ST, 330, -1);
    const xs = [-650, -850, -1050, -1250, -1450, -1650, -1850, -2100, -2350, -2600, -2850, -3100, -3350, -3600, -3850, -4100];
    const pts = xs.map(x => { const z = G.canyonZ(x); return V3(x, G.groundH(x, z) + 20, z); });
    for (let i = 0; i < pts.length; i++) {
      const r = new THREE.Mesh(new THREE.TorusGeometry(11, .38, 8, 40), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffb062').multiplyScalar(2.2), transparent: true, opacity: .9, depthWrite: false }));
      r.position.copy(pts[i]); const n = (pts[i + 1] || pts[i]).clone().sub(pts[i - 1] || pts[i]); r.lookAt(r.position.clone().add(n)); r.visible = false; G.scene.add(r); rings.push(r);
    }
    cine(true); cam(t => [V3(...xyz(ST, 300 - t * .5, 22, 3)), V3(S.pos.x, S.pos.y + 1.5, S.pos.z), 42]);
    await cardOff();
    G.radioBlip();
    await talk([['POETA', '(radio) Regla de oro, muchacho: en la Garganta del Diablo, pegadito al suelo. Ahí el radar no ve ni a Dios.'],
      ['POETA', 'Si subes de sesenta metros, el radar te ve. Sigue los aros.', 'r']]);
    cine(false); camOff();
    obj('Despega y entra a la Garganta, rumbo a los aros.'); target(pts[0], 'ARO 1');
    await until(() => !S.ground && agl() > 8);
    let i = 0; rings.forEach((r, k) => r.visible = k < 3);
    const pass = () => { if (S.pos.distanceTo(pts[i]) < 14) { rings[i].material.opacity = .15; i++; if (rings[i + 2]) rings[i + 2].visible = true; return true; } return false; };
    obj('Pasa por los aros a menos de 60 m del suelo.'); radarSet(true);
    await every(dt => {
      pass(); for (let k = 0; k < rings.length; k++) rings[k].material.color.setHex(k === i ? 0xffffff : 0xffb062).multiplyScalar(k === i ? 2.4 : 2.2);
      const a = agl(); radarV = G.clamp(radarV + (a > 60 ? dt / 3 : -dt / 5), 0, 1); $('#radar b i').style.width = radarV * 100 + '%'; $('#radar').classList.toggle('hot', a > 60);
      if (a > 60 && radarV > .2) G.say('¡Baja! El radar te está viendo', .5);
      if (radarV >= 1) { fail('El radar te detectó. En la Garganta se vuela pegado al suelo.'); return false; }
      if (i < pts.length) { target(pts[i], 'ARO ' + (i + 1)); prog(`ARO ${i + 1} DE 7`); }
      return i >= 7;
    });
    // aparece el Cuervo
    const path = [S.pos.clone().add(V3(Math.cos(S.yaw) * 30 + Math.sin(S.yaw) * 60, 6, -Math.sin(S.yaw) * 30 + Math.cos(S.yaw) * 60)), ...pts.slice(7)];
    const seg = []; let total = 0; for (let k = 1; k < path.length; k++) { const l = path[k].distanceTo(path[k - 1]); seg.push(l); total += l; }
    const R = G.rival; R.visible = true; let sR = 0, prevYaw = null;
    const rivalAt = s => { let k = 0; while (k < seg.length - 1 && s > seg[k]) { s -= seg[k]; k++; } const a = path[k], b = path[k + 1], t = Math.min(1, s / seg[k]); return [a.clone().lerp(b, t), b.clone().sub(a).normalize()]; };
    const placeRival = dt => { const [p, d] = rivalAt(sR); R.position.copy(p); const yaw = Math.atan2(-d.x, -d.z); const dy = prevYaw === null ? 0 : Math.atan2(Math.sin(yaw - prevYaw), Math.cos(yaw - prevYaw)); prevYaw = yaw; const roll = G.clamp(dy / Math.max(dt, 1e-3) * 1.2, -.7, .7); R.rotation.set(Math.asin(G.clamp(d.y, -1, 1)), yaw, -(R.userData.roll = G.lerp(R.userData.roll || 0, roll, .05)), 'YXZ'); };
    placeRival(.016);
    radio('CUERVO', '¿Tú eres el famoso Zopilote? Yo soy el Cuervo. A ver quién llega primero a la Selva Muda.', 5);
    obj('Carrera: gánale al Cuervo pasando por los aros hasta la Selva Muda.'); radarSet(false);
    await sleep(1.2); radio('N', 'Vas.', 2);
    await every(dt => {
      pass(); for (let k = 0; k < rings.length; k++) rings[k].material.color.setHex(k === i ? 0xffffff : 0xffb062).multiplyScalar(2.3);
      // el Cuervo acelera si va atrás y afloja si va muy adelante, para que la carrera sea pareja
      const mine = (() => { let s = 0; for (let k = 0; k < Math.min(i - 7 + 1, seg.length); k++) s += seg[k]; return s - S.pos.distanceTo(path[Math.min(i - 7 + 1, path.length - 1)]); })();
      const gap = sR - mine, sp = gap > 120 ? 38 : gap < -120 ? 54 : 45;
      sR = Math.min(total, sR + sp * dt); placeRival(dt);
      if (i < pts.length) { target(pts[i], 'ARO ' + (i - 6)); prog(`ARO ${i - 6} DE ${pts.length - 7}   ·   ${gap > 0 ? 'EL CUERVO VA ADELANTE' : 'VAS ADELANTE'}`); }
      if (R.position.distanceTo(S.pos) < 9) { fail('Chocaste con el Cuervo.'); return false; }
      if (sR >= total && i < pts.length) { fail('El Cuervo llegó primero a la Selva Muda.'); return false; }
      return i >= pts.length;
    });
    target(null); obj(''); prog('');
    // final en el aire, lado a lado
    cine(true); autopilot(44, 2); const off = V3(Math.cos(S.yaw) * 22, 2, -Math.sin(S.yaw) * 22);
    const follow = dt => { R.position.copy(S.pos).add(off); R.rotation.set(0, S.yaw, -.05, 'YXZ'); };
    const d0 = G.drive; G.drive = dt => { d0(dt); follow(dt); };
    cam(t => { const fx = -Math.sin(S.yaw), fz = -Math.cos(S.yaw); const c = S.pos.clone().add(off.clone().multiplyScalar(.5)); return [V3(c.x + fx * 26 + off.z * .3, c.y + 3, c.z + fz * 26 - off.x * .3), c, 44]; });
    G.radioBlip();
    await talk([['CUERVO', 'Nada mal, Zopilote. Nada mal.', 'r'], ['CUERVO', 'Pero el cielo es chico. Nos vamos a volver a ver.', 'r']]);
    G.radioBlip();
    await talk([['POETA', '(radio) Bienvenido a la familia, Nicanor.']]);
    await cardOn('', '', '«Bienvenido a la familia». Esa noche, Nicanor no pudo dormir.', 'last'); await sleep(2.4);
  }

  // Para pruebas automáticas.
  window.__H = { MUS, setClose: v => closeOn = v, begin: id => begin(CHAPTERS.find(c => c.id === id)), save, chapters, get run() { return run; }, get rings() { return rings; }, VO, cam, F };
}
