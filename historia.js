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
  let cloud = null, cloudReady = false, cloudBusy = false, cloudDirty = false, savedT = 0;
  const save = Object.assign({ done: -1, money: 0, debt: 480000, endA: false, endB: false, endS: false }, (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } })());
  const store = () => { save.t = Date.now(); try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { } cloudPush(); savedFlash(); };
  const pesos = n => '$' + Math.round(n).toLocaleString('es-MX');

  /* ============================ PERSONAJES ============================ */
  const WHO = {
    N: ['NICANOR', '#f2c48d'], CUCA: ['DOÑA CUCA', '#ecaa9d'], ITZEL: ['ITZEL', '#9fd6cc'], POETA: ['DON EVARISTO, «EL POETA»', '#efe5c8'],
    GUERO: ['GÜERO CHIQUITO', '#f5e27a'], CUERVO: ['EL CUERVO', '#b9bed0'], PEON: ['CARGADOR', '#c9b48a'],
    GARZA: ['COMANDANTE GARZA', '#d8c7a6'], WHITLOCK: ['MR. WHITLOCK', '#b9d0e6'],
  };
  const F = {
    N: G.makeFigure({ shirt: '#e2dccd', pants: '#34465e', cap: '#7a2e22', skin: '#a8775a', stubble: 1, boots: '#4a3322' }),
    ITZEL: G.makeFigure({ shirt: '#4a6680', pants: '#4a6680', hair: '#140f0c', ponytail: 1, bandana: '#9a2f25', belt: false, skin: '#b58566', boots: '#2e2620', scale: .94 }),
    CUCA: G.makeFigure({ shirt: '#5e3b52', dress: 1, rebozo: '#3b2c33', hair: '#8f8a86', braid: 1, age: 1, skin: '#9b6e54', boots: '#2a221c', scale: .9 }),
    POETA: G.makeFigure({ shirt: '#f4f0e6', jacket: '#ebe4d2', pants: '#ebe4d2', hat: '#e6dcc4', brim: .23, band: '#2a2420', shades: 1, skin: '#c49a7c', hair: '#6d6862', mustache: 1, age: 1, boots: '#d9ccb4' }),
    GUERO: G.makeFigure({ shirt: '#c9452f', short: 1, pants: '#4a5a7a', hair: '#d9b56e', skin: '#c49a7c', belt: false, boots: '#5a4a3a', scale: .62 }),
    PEON1: G.makeFigure({ shirt: '#6f6a4c', pants: '#4a4238', hat: '#cdb889', brim: .33, mustache: 1, skin: '#8f6448' }),
    PEON2: G.makeFigure({ shirt: '#5c6b55', pants: '#3a3a3a', hat: '#bfa978', brim: .31, short: 1, skin: '#9a6c4e', scale: .96 }),
    GARZA: G.makeFigure({ shirt: '#5f6644', pants: '#4b5236', cap: '#3c4230', hair: '#120e0b', bun: 1, skin: '#a77a5c', boots: '#1c1a17', scale: .95 }),
    WHITLOCK: G.makeFigure({ shirt: '#bcd3e6', jacket: '#b7a27c', pants: '#b7a27c', tie: '#2b2f3a', hair: '#b7a079', skin: '#dcb39a', eyes: '#4d6272', boots: '#4a3626' }),
    CUERVO: G.makeFigure({ shirt: '#26272b', jacket: '#141518', leather: 1, pants: '#1c1d22', hair: '#0e0c0b', stubble: 1, skin: '#9a6b4e', boots: '#121212' }),
    GUEST1: G.makeFigure({ shirt: '#8e2430', dress: 1, hair: '#1a1410', ponytail: 1, skin: '#b88a6a', boots: '#2a1e1a', scale: .92 }),
    GUEST2: G.makeFigure({ shirt: '#efe9dc', pants: '#3a3a40', hat: '#d9cfb4', brim: .2, mustache: 1, skin: '#a8775a', boots: '#3a2a1e' }),
  };
  for (const f of Object.values(F)) { f.visible = false; G.scene.add(f); }
  // Caminar o correr hasta un punto (speed m/s). Devuelve una promesa que se cumple al llegar.
  function walkTo(f, x, z, speed = 1.4) {
    const u = f.userData, tok = u.tok; u.walk = speed > 2.5 ? 2 : 1;
    return every(dt => {
      if (u.tok !== tok) return true; // alguien la volvió a colocar: se cancela
      const ex = x - f.position.x, ez = z - f.position.z, e = Math.hypot(ex, ez);
      if (e < .15) { u.walk = 0; return true; }
      const st = Math.min(e, speed * dt); f.position.x += ex / e * st; f.position.z += ez / e * st; f.position.y = G.groundH(f.position.x, f.position.z);
      f.rotation.y = G.lerp(f.rotation.y, Math.atan2(ex, ez), Math.min(1, dt * 8));
    });
  }
  // Ir y venir cargando cajas (en segundo plano hasta que termine la escena).
  function shuttle(f, A, B, speed = 1.3) {
    let leg = 0; const tok = f.userData.tok; const loop = async () => { while (f.userData.tok === tok) { f.userData.carry = leg % 2 === 0; const [x, z] = leg % 2 === 0 ? B : A; await walkTo(f, x, z, speed); await sleep(.5); leg++; } };
    loop().catch(() => { }); 
  }
  const bg = p => p.catch(() => { }); // tarea de fondo: se cancela sola al terminar el capítulo
  function put(f, x, z, faceX, faceZ) { f.position.set(x, G.groundH(x, z), z); if (faceX !== undefined) f.rotation.y = Math.atan2(faceX - x, faceZ - z); f.visible = true; f.userData.tok = (f.userData.tok || 0) + 1; Object.assign(f.userData, { carry: 0, hug: 0, wave: 0, walk: 0, talk: 0, look: null }); return f; }
  // Quién de los muñecos dice cada línea.
  const FIG = { N: 'N', ITZEL: 'ITZEL', CUCA: 'CUCA', POETA: 'POETA', GUERO: 'GUERO', PEON: 'PEON1', GARZA: 'GARZA', WHITLOCK: 'WHITLOCK', CUERVO: 'CUERVO' };
  let speaker = null, spRadio = false; // quién habla ahora (para boca, mirada y retrato)
  const at = (S0, u, v) => G.stripAt(S0, u, v);
  const hideAll = () => { for (const f of Object.values(F)) { f.visible = false; f.userData.tok = (f.userData.tok || 0) + 1; } };
  const flare = { light: new THREE.PointLight('#ff3a1e', 0, 220, 1.25), ball: new THREE.Mesh(new THREE.SphereGeometry(.35, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff4a2a').multiplyScalar(9) })), on: false };
  flare.ball.visible = false; G.scene.add(flare.light, flare.ball);
  function flareAt(p) { flare.on = !!p; flare.ball.visible = !!p; flare.light.intensity = p ? 60 : 0; if (p) { flare.ball.position.copy(p).add(V3(0, 1.2, 0)); flare.light.position.copy(p).add(V3(0, 6, 0)); } }
  const RED = new THREE.Color('#d03a22');
  function flareTick() { if (!flare.on) return; flare.light.intensity = 55 + Math.random() * 25; const p = flare.ball.position; if (Math.random() < .6) G.puff(p.x, p.y + .3, p.z, (Math.random() - .5), 3 + Math.random() * 2, (Math.random() - .5), 2.4, RED); }

  /* ============================ CAPÍTULOS ============================ */
  const ACTS = [
    { name: 'ACTO 1 · LA GOLONDRINA', ch: [
      { id: 0, t: 'Prólogo · 1986', run: prologo, auto: true },
      { id: 1, t: 'Polvo de plata', run: polvoDePlata, pay: 12000, payT: 'Fumigación de cuatro parcelas' },
      { id: 2, t: 'La carta del banco', run: cartaDelBanco },
      { id: 3, t: 'La carretera', run: laCarretera, tense: true },
      { id: 4, t: 'Las cajas', run: lasCajas, pay: 500000, payT: 'Flete de «café» a la Selva Muda', debt: true },
      { id: 5, t: 'La Garganta del Diablo', run: laGarganta, tense: true, pay: 150000, payT: 'Ruta segura por la Garganta', actEnd: 1 },
    ] },
    { name: 'ACTO 2 · REY DEL CIELO', ch: [
      { id: 6, t: 'Luces apagadas', run: lucesApagadas, tense: true, pay: 30000, payT: 'Vuelo nocturno sobre el mar' },
      { id: 7, t: 'Atrapado', run: atrapado },
      { id: 8, t: 'Fotos desde arriba', run: fotosDesdeArriba, pay: 50000, payT: 'Fotos para Whitlock' },
      { id: 9, t: 'El Cuervo cae', run: elCuervoCae },
      { id: 10, t: 'La fiesta', run: laFiesta },
      { id: 11, t: 'La verdad de mamá', run: laVerdad, actEnd: 2 },
    ] },
    { name: 'ACTO 3 · CAÍDA LIBRE', ch: [
      { id: 12, t: 'Whitlock te vende', run: whitlockTeVende, tense: true },
      { id: 13, t: 'Fuego en Tepalcate', run: fuegoEnTepalcate, tense: true },
      { id: 14, t: 'La comandante', run: laComandante },
      { id: 15, t: 'Güero Chiquito', run: gueroChiquito, tense: true },
      { id: 16, t: 'El último vuelo', run: elUltimoVuelo, choice: true },
    ] },
    { name: 'FINALES', fin: true, ch: [
      { id: 17, vp: 'finA', fin: 'A', t: 'Regresar', run: finRegresar },
      { id: 18, vp: 'finB', fin: 'B', t: 'Huir', run: finHuir },
      { id: 19, vp: 'finS', fin: 'S', t: 'El duelo', run: finDuelo, secret: true, tense: true },
    ] },
  ];
  const CHAPTERS = ACTS.flatMap(a => a.ch);
  const LAST = 16; // el último capítulo antes de los finales
  const chOpen = c => c.fin ? save.done >= LAST && (!c.secret || (save.endA && save.endB)) : c.id <= save.done + 1;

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
    flareTick();
    if (camFn) { camT += dt; const [p, l, fov] = camFn(camT); SHOT.pos.copy(p); SHOT.look.copy(l); SHOT.fov = fov || 42; }
    if (G.free && !run && G.started && !G.paused) freeTick(dt);
    if (G.free && G.started && !G.paused) { vidaTick(dt * (window.__dtS || 1)); goldTick(dt); }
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
  function cine(on) { if (!on && G.lock) G.tiltCenter(); body.classList.toggle('cine', on); G.lock = on; if (on) { $('#obj').classList.remove('on'); $('#mk').style.opacity = 0; } }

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
  const pref = () => !current ? '' : current.vp || (current.id === 0 ? 'pro' : 'c' + current.id);
  const voiceId = text => VO.byKey.get(pref() + ':' + norm(text));
  const narrId = which => { if (which.includes('_')) return which; const ids = Object.keys(VO.lines).filter(i => i.startsWith(pref() + '_') && i.endsWith('_narrador')); return which === 'last' ? ids[ids.length - 1] : ids[0]; };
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
      const tall = Math.max(0, L.y - H.y - .2); // si el que habla es más bajito (el Güero), la toma se abre y baja para que no lo tape el hombro
      pos = L.clone().addScaledVector(dir, -1.0).addScaledVector(side, (.5 + tall * 1.6) * sgn).add(V3(0, .1 - tall * .6, 0)); fov = 30 + tall * 6;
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
      const [name, col] = WHO[w] || ['', '#fff'], isRadio = flag === 'r' || /^\(radio\)/.test(raw), text = L.t(raw.replace(/^\(radio\)\s*/, ''));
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
  function radio(w, text, secs, cab) { // cab: lo dice alguien que va dentro de la avioneta
    const [name, col] = WHO[w] || ['', '#fff']; if (!cab) G.radioBlip(); voice(voiceId(text), !cab);
    $('#radW').textContent = (cab ? '' : 'RADIO · ') + name; $('#radW').style.color = col; $('#radio').style.borderColor = col; $('#radT').textContent = text; $('#radio').style.opacity = 1;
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
  const EK = () => G.AJ.dif === 'facil' ? 1.8 : 1; // modo fácil: más tiempo, radar y balas más lentos
  let coachTok = 0;
  function coach(step, text, hide = 0) { // tutorial: un paso grande en pantalla
    const c = $('#coach'), tok = ++coachTok; if (!text) { c.classList.remove('on'); return; }
    c.innerHTML = `<small>${step}</small>${text}`; c.classList.remove('on'); void c.offsetWidth; c.classList.add('on');
    if (hide) setTimeout(() => { if (tok === coachTok) c.classList.remove('on'); }, hide * 1000);
  }
  function obj(text, prog = '') { $('#objT').textContent = text; $('#objP').textContent = prog; $('#obj').classList.toggle('on', !!text); }
  const prog = t => { $('#objP').textContent = t; };
  function target(pos, label = '') { mk.pos = pos; mk.label = label; G.mapTarget = pos; G.landTarget = pos && pos.strip || null; }
  const v = new THREE.Vector3();
  function marker() {
    const el = $('#mk');
    if (!mk.pos || body.classList.contains('cine')) { el.style.opacity = 0; return; }
    let d = Math.hypot(mk.pos.x - S.pos.x, mk.pos.z - S.pos.z), lbl = mk.label;
    const P0 = mk.pos.strip;
    if (P0) { // pista: el punto va en la cabecera por donde llegas y la distancia es hasta la pista, no hasta el centro
      const [u, w] = G.stripLocal(S.pos.x, S.pos.z, P0), du = Math.max(0, Math.abs(u) - P0.L / 2), dw = Math.max(0, Math.abs(w) - P0.W / 2);
      d = Math.hypot(du, dw); const ue = (u < 0 ? -1 : 1) * (P0.L / 2 - 40), [x, z] = G.stripAt(P0, Math.abs(u) < P0.L / 2 ? 0 : ue, 0);
      v.set(x, P0.h + 2, z); if (d < 1) lbl = 'ESTÁS SOBRE ' + mk.label;
    } else v.copy(mk.pos);
    v.project(G.camera);
    let x = v.x, y = v.y; const behind = v.z > 1;
    if (behind) { x = -x; y = -y; }
    const off = behind || Math.abs(x) > .92 || Math.abs(y) > .85;
    if (off) { const k = Math.max(Math.abs(x) / .92, Math.abs(y) / .85); x /= k; y /= k; }
    el.style.left = ((x * .5 + .5) * innerWidth) + 'px'; el.style.top = ((-y * .5 + .5) * innerHeight) + 'px'; el.style.opacity = 1;
    $('#mkT').textContent = P0 && d < 1 ? lbl : (lbl ? lbl + ' · ' : '') + (d > 1000 ? (d / 1000).toFixed(1) + ' KM' : Math.round(d / 10) * 10 + ' M');
  }
  let radarV = 0;
  function radarSet(on) { $('#radar').style.opacity = on ? 1 : 0; radarV = 0; }
  const agl = () => S.pos.y - G.groundH(S.pos.x, S.pos.z);

  // Colocar la avioneta.
  function reset() { Object.assign(S, { pitch: 0, roll: 0, V: 0, vs: 0, thr: 0, crashed: 0, eFail: 0, load: 0, turb: 0, spray: 0, sput: 1, autoLand: null, landRoll: null }); }
  function onStrip(S0, u, dir = 1) { reset(); const [x, z] = at(S0, u, 0); S.pos.set(x, S0.h, z); S.yaw = Math.atan2(-dir * S0.dx, -dir * S0.dz); S.ground = true; G.syncPlane(0); G.snapCam(); }
  function inAir(x, z, alt, yaw, V) { reset(); S.pos.set(x, G.groundH(x, z) + alt, z); S.yaw = yaw; S.V = V; S.thr = .62; S.ground = false; G.syncPlane(0); G.snapCam(); }
  const yawAlongX = (x, dir) => { const dz = (G.canyonZ(x + 1) - G.canyonZ(x - 1)) / 2, fx = dir, fz = dir * dz; return Math.atan2(-fx, -fz); };
  const landedOn = (S0, maxV = 2) => { if (!S.ground || S.V > maxV) return false; const [u, w] = G.stripLocal(S.pos.x, S.pos.z, S0); return Math.abs(u) < S0.L / 2 + 160 && Math.abs(w) < S0.W / 2 + 30; };
  const stripCenter = S0 => { const v = V3(S0.x, S0.h + 3, S0.z); v.strip = S0; return v; };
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
  let trucks = [], car = null, rings = [], jobObjs = [], jobPreset = null;
  const DROP = { on: false, req: 0 };
  function cleanup() { credOff(); coach(); G.AMB.party = null; faceLight.intensity = 0; $('#jobBtn').classList.remove('on'); jobAt = null;
    G.drive = null; G.HOOK.crash = null; camOff(); cine(false); obj(''); target(null); radarSet(false);
    $('#dlg').classList.remove('on'); $('#radio').style.opacity = 0; $('#letter').classList.remove('on'); body.classList.remove('reading');
    hideAll(); for (const t of trucks) t.g.visible = false; trucks = []; if (car) car.visible = false; G.carLight.intensity = 0;
    for (const r of rings) G.scene.remove(r); rings = []; if (G.rival) { G.rival.visible = false; G.rival.userData.still = false; }
    if (G.poetaPlane) G.poetaPlane.visible = false;
    for (const p of POL) p.visible = false; for (const h of HP) h.visible = false; if (boat) { boat.visible = false; boat.userData.pool.visible = false; }
    flareAt(null); G.setFire([]); G.planeLights(true); setRadar(false);
    S.eFail = 0; S.load = 0; S.turb = 0; S.spray = 0; G.muteEngine = false;
    for (const o of jobObjs) G.scene.remove(o); jobObjs = []; DROP.on = false; $('#dropBtn').classList.remove('on'); if (jobPreset) { G.applyPreset(jobPreset); jobPreset = null; }
  }
  function begin(ch) {
    kill(); vidaOff(); current = ch; G.free = false; G.setPlaneModel('golondrina'); G.WIND.k = .5; G.paused = false; if (document.activeElement) document.activeElement.blur();
    body.classList.add('playing', 'story'); $('#title').classList.add('hidden'); $('#panel').classList.remove('on');
    G.startAudio(); if (G.ac) G.ac.resume(); G.started = true; full(); $('#msg').style.opacity = 0;
    run = { dead: false, ticks: new Set() };
    G.HOOK.crash = k => fail(k === 'sea' ? 'Caíste al mar.' : 'Te estrellaste.');
    preload();
    const r = run;
    ch.run().then(() => ch.fin && run === r ? credits() : 0).then(() => { if (run === r) complete(ch); }).catch(e => { if (!(e instanceof Abort)) { console.error(e); fail('Algo salió mal en este capítulo.'); } });
  }
  function full() { if (G.isTouch && document.documentElement.requestFullscreen && !document.fullscreenElement) document.documentElement.requestFullscreen().catch(() => { }); }
  const TIPS = {
    0: 'Es una escena: si se cae, vuelve a intentarlo.',
    1: 'Despega pasando 90 km/h. Sobre las parcelas vuela derechito y bajito (menos de 20 m): con una sola pasada quedan las cuatro.',
    3: 'Alinéate con la carretera desde lejos, baja el motor a 30 % y deja que la avioneta baje sola. Toca el suelo suave, sin picar.',
    4: 'Con carga la Golondrina pesa más: usa toda la pista para despegar y sube despacio.',
    5: 'En la Garganta ve con el motor a 70 %: giras más fácil. El radar solo te ve si subes arriba de 60 m.',
    6: 'Sobre el mar vuela bajito y rodea la lancha por fuera del haz de luz. Para bajar en la playa, alinéate con las antorchas.',
    7: 'Alinéate con la pista desde lejos y baja el motor a 30 %.',
    8: 'Pasa bajito y despacio sobre el patio de la hacienda. Para la segunda foto, aléjate y regresa.',
    9: 'La bengala está junto a la pista de la Selva Muda: aterriza en esa pista.',
    10: 'La pista de la hacienda está en una meseta alta: llega con altura y baja el motor ya alineado.',
    12: 'Pégate al fondo del cañón, abajo de 40 m: entre los cerros los helicópteros no te pueden apuntar.',
    13: 'No des vueltas: sigue el cañón derecho hasta Tepalcate con el motor a fondo.',
    15: 'Para despegar de la hacienda usa toda la pista. De regreso, vuela bajito hasta que llegue el Cuervo.',
    16: 'Con el motor fallando, no subas: sigue el cañón con calma, rumbo al poniente.',
    19: 'Quédate detrás del Poeta, sin pasarlo. Si se aleja, motor a fondo; si te acercas mucho, afloja.',
  };
  function tipFor(ch, why) {
    if (/radar/i.test(why)) return 'Vuela pegado al suelo del cañón: la barra de RADAR se llena cuando subes arriba de 60 m.';
    if (/Marina/.test(why)) return TIPS[6];
    if (/derribaron/.test(why)) return TIPS[12];
    if (/al mar/.test(why)) return 'El agua no perdona: sobre el mar vuela un poco más alto, arriba de 15 m.';
    if (/Cuervo llegó/.test(why)) return 'Corta las curvas por dentro y no subas: cada aro que tomas bajito te ahorra segundos.';
    if (/tráiler/.test(why)) return 'Baja cuando el tráiler ya pasó: la carretera queda libre unos segundos.';
    return TIPS[ch.id] || 'Vuela un poco más lento y con calma: la Golondrina perdona casi todo menos picar contra el suelo.';
  }
  function fail(why) {
    if (!run) return; const ch = current; kill(); G.paused = true; G.muteEngine = true; $('#msg').style.opacity = 0;
    const fails = save.fails = save.fails || {}, n = fails[ch.id] = (fails[ch.id] || 0) + 1; store();
    const skip = n >= 2 && !ch.auto;
    panel(`<h3>MISIÓN FALLIDA</h3><div class="sub">${ch.t.toUpperCase()}</div><p class="quote">${why}</p><div class="tip"><b>CONSEJO</b>${tipFor(ch, why)}</div>
      ${skip ? `<div class="tip skip"><b>¿SE TE COMPLICÓ?</b>Ya van ${n} intentos. Puedes saltarte esta misión y seguir con la historia.</div>` : ''}
      <div class="row">${skip ? '<button class="main" data-a="skip">SALTAR MISIÓN</button><button data-a="retry">REINTENTAR</button>' : '<button class="main" data-a="retry">REINTENTAR</button>'}<button data-a="menu">CAPÍTULOS</button></div>
      ${G.AJ.dif !== 'facil' ? '<div class="row"><button data-a="easy">REINTENTAR EN MODO FÁCIL</button></div>' : ''}`, 'menu');
  }
  // Medallas: oro sin fallar, plata con 1 fallo, bronce con más. Saltar la misión no da medalla.
  const MED = ['', 'BRONCE', 'PLATA', 'ORO'], MEDC = ['', '#c98a55', '#d9dde2', '#f2c14a'];
  const medalHTML = (m, big) => m ? `<i class="medal${big ? ' big' : ''}" style="--mc:${MEDC[m]}" title="${MED[m]}"></i>` : '';
  let earned = 0;
  function complete(ch, skipped) {
    const nf = (save.fails && save.fails[ch.id]) || 0; earned = 0;
    if (!skipped && !ch.fin && !ch.choice && ch.id) { earned = nf === 0 ? 3 : nf === 1 ? 2 : 1; save.medals = save.medals || {}; if (earned > (save.medals[ch.id] || 0)) save.medals[ch.id] = earned; }
    if (nf) delete save.fails[ch.id]; store();
    const first = !ch.fin && ch.id > save.done;
    if (first) { save.done = ch.id; if (ch.pay) save.money += ch.pay; if (ch.debt) { save.money -= save.debt; save.debt = 0; } store(); }
    if (ch.fin) { save['end' + ch.fin] = true; store(); }
    const next = CHAPTERS.find(c => c.id === ch.id + 1 && !c.fin);
    if (ch.auto && next) return begin(next);
    kill(); G.paused = true; G.muteEngine = true;
    if (ch.choice) return panel(`<h3>¿REGRESAS… O HUYES?</h3><div class="sub">EL ÚLTIMO VUELO</div><p class="quote">La Golondrina tose sobre la sierra. Itzel y el Güero van atrás.<br>Regresar es entregarse a la comandante Garza. Huir es no volver nunca.</p>
      <div class="row"><button class="main" data-a="ch" data-id="17">REGRESAR</button><button class="main" data-a="ch" data-id="18">HUIR</button></div>`, 'menu');
    if (ch.fin) {
      const unlocked = ch.fin !== 'S' && save.endA && save.endB && !save.endS;
      return panel(`<h3>FIN</h3><div class="sub">FINAL · ${ch.t.toUpperCase()}</div><p class="quote">${ch.fin === 'A' ? 'Nicanor regresó. Pagó, y volvió a volar.' : ch.fin === 'B' ? 'Nicanor huyó. Tuvo todo el cielo… y nadie con quién compartirlo.' : 'El Poeta cayó. Y los zopilotes, como siempre, regresaron a casa.'}</p>
        ${unlocked ? '<div class="tip"><b>DESBLOQUEASTE</b>El final secreto: «El duelo».</div>' : ''}${ch.fin !== 'S' && !(save.endA && save.endB) ? `<p class="quote">Juega el otro final para descubrir un secreto.</p>` : ''}
        <p class="cred2">ZOPILOTE · Una historia de la Sierra de Abajo<br>Música: Kevin MacLeod (incompetech.com) · CC BY 4.0<br>Voces: ElevenLabs (elevenlabs.io)<br>Cielo y texturas: Poly Haven (polyhaven.com) · CC0</p>
        <div class="row">${unlocked ? '<button class="main" data-a="ch" data-id="19">FINAL SECRETO</button>' : ''}<button data-a="menu">CAPÍTULOS</button><button data-a="title">TÍTULO</button></div>`, 'menu');
    }
    const lines = (ch.pay ? `<div class="line"><span>${ch.payT}</span><b>${pesos(ch.pay)}</b></div>` : '') + (ch.debt ? `<div class="line"><span>Pago al banco</span><b>−${pesos(480000)}</b></div>` : '') +
      `<div class="line"><span>Dinero</span><b>${pesos(save.money)}</b></div><div class="line"><span>Deuda con el banco</span><b>${save.debt ? pesos(save.debt) : 'PAGADA'}</b></div>`;
    const medLine = earned ? `<div class="medrow">${medalHTML(earned, 1)}<div><b>MEDALLA DE ${MED[earned]}</b><small>${earned === 3 ? 'Sin fallar ni una vez.' : earned === 2 ? 'Fallaste una vez. Repítelo sin fallar para el oro.' : 'Repítelo fallando menos para una mejor medalla.'}</small></div></div>` : '';
    if (ch.actEnd) { const A = ch.actEnd === 1 ? ['FIN DEL ACTO 1', 'LA GOLONDRINA', 'Nicanor ya pagó el banco, ya conoce al Poeta y ya tiene un rival en el cielo.<br>Lo que sigue es subir… y subir cuesta.', 'Sigue el Acto 2 · <b>Rey del cielo</b>.']
        : ['FIN DEL ACTO 2', 'REY DEL CIELO', 'Nicanor lo tuvo todo: dinero, fiestas y la confianza del Poeta.<br>Ahora sabe la verdad sobre su papá.', 'Sigue el Acto 3 · <b>Caída libre</b>.'];
      return panel(`<h3>${A[0]}</h3><div class="sub">${A[1]}</div>${medLine}${lines}<p class="quote" style="margin-top:16px">${A[2]}</p><p class="quote">${A[3]}</p>
      <div class="row"><button class="main" data-a="next">SIGUIENTE CAPÍTULO</button><button data-a="free">VOLAR LIBRE</button><button data-a="menu">CAPÍTULOS</button></div>`, 'menu'); }
    panel(`<h3>CAPÍTULO ${ch.id}</h3><div class="sub">${ch.t.toUpperCase()} · COMPLETADO</div>${medLine}${lines}
      <div class="row">${next ? `<button class="main" data-a="next">SIGUIENTE CAPÍTULO</button>` : ''}<button data-a="free">VOLAR LIBRE</button><button data-a="menu">CAPÍTULOS</button></div>`, 'menu');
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
    if (window.__intro) return null; // mientras corre la intro del estudio, silencio
    if (FM.playing && G.started) return null; // suena tu radio: la música del juego se calla
    if (!G.started || ($('#panel').classList.contains('on') && $('#panel').dataset.k === 'menu')) return 'rio'; // título y menús de capítulos: Del Rio Bravo
    if (body.classList.contains('credits')) return 'rio'; // créditos finales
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
    else if (a === 'next') begin(CHAPTERS.find(c => c.id === current.id + 1 && !c.fin));
    else if (a === 'menu') chapters();
    else if (a === 'free') startFree();
    else if (a === 'resume') { $('#panel').classList.remove('on'); G.paused = false; G.tiltCenter(); G.muteEngine = false; if (G.ac) G.ac.resume(); }
    else if (a === 'title') toTitle();
    else if (a === 'reset') { kill(); job = null; $('#panel').classList.remove('on'); G.paused = false; G.muteEngine = false; G.resetPlane(); }
    else if (a === 'skip') { if (current) complete(current, true); }
    else if (a === 'jobs') jobsPanel();
    else if (a === 'job') beginJob(JOBS.find(j => j.id === b.dataset.id));
    else if (a === 'hangar') hangar();
    else if (a === 'buy') buy(b.dataset.k);
    else if (a === 'paint') paint(b.dataset.k);
    else if (a === 'plane') pickPlane(b.dataset.k);
    else if (a === 'jobRetry') { const j = job; kill(); toStrip(j.from); beginJob(j); }
    else if (a === 'jobQuit') { const j = job; kill(); job = null; if (j && S.crashed) toStrip(j.from); $('#panel').classList.remove('on'); G.paused = false; G.muteEngine = false; if (G.ac) G.ac.resume(); }
    else if (a === 'ch') begin(CHAPTERS.find(c => c.id === +b.dataset.id));
    else if (a === 'lang') { if (b.dataset.v !== L.lang) { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { } L.set(b.dataset.v); } }
    else if (a === 'aj') { const k = b.dataset.k, v = b.dataset.v;
      if (k === 'tilt' && v === 'true') G.enableTilt().then(ok => { setTimeout(() => { if (!ok || !G.tiltOk) { G.AJ.tilt = false; G.saveAJ(); G.say(ok ? 'ESTE APARATO NO TIENE SENSOR DE MOVIMIENTO' : 'EL CELULAR NO DIO PERMISO AL SENSOR', 3.5); } }, 1200); }); G.AJ[k] = v === 'true' ? true : v === 'false' ? false : v === 'auto' || isNaN(+v) ? v : +v; G.saveAJ(); ajustes(b.closest('#panel').querySelector('.row button').dataset.a); }
    else if (a === 'close') $('#panel').classList.remove('on');
    else if (a === 'ajP') ajustes('pause');
    else if (a === 'photo') photoOn();
    else if (a === 'tiltC') { G.tiltCenter(); G.say('CELULAR CENTRADO', 1.8); }
    else if (a === 'easy') { G.AJ.dif = 'facil'; G.saveAJ(); G.say('MODO FÁCIL ACTIVADO', 2.5); b.closest('#panel').querySelector('[data-a=retry]').click(); }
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
    const M = Object.values(save.medals || {}), oro = M.filter(m => m === 3).length;
    let h = `<h3>HISTORIA</h3><div class="sub">DINERO ${pesos(save.money)} · DEUDA ${save.debt ? pesos(save.debt) : 'PAGADA'} · MEDALLAS DE ORO ${oro} DE ${CHAPTERS.filter(c => c.id && !c.fin && !c.choice).length}</div>`;
    for (const a of ACTS) {
      h += `<div class="act">${a.name}</div>`;
      for (const c of a.ch) {
        const open = chOpen(c), seen = c.fin ? save['end' + c.fin] : c.id <= save.done, isNext = open && !seen && (c.fin || c.id === save.done + 1);
        const name = c.fin ? (c.secret && !open ? 'Final secreto · ???' : (c.secret ? 'Final secreto · ' : 'Final · ') + c.t) : (c.id ? c.id + ' · ' : '') + c.t;
        h += `<button class="ch${isNext ? ' next' : ''}" data-a="ch" data-id="${c.id}" ${open ? '' : 'disabled'}><img src="fotos/c${c.id}.jpg" alt="" onerror="this.remove()"><em>${name}${medalHTML((save.medals || {})[c.id])}</em><span>${seen ? 'REPETIR' : open ? 'JUGAR' : 'BLOQUEADO'}</span></button>`;
      }
    }
    h += `<div class="row"><button data-a="title">VOLVER</button></div>`;
    panel(h, 'menu');
  }
  function toTitle() { if (FM.playing) { FM.el.pause(); FM.playing = false; fmShow(); } titleButtons(); kill(); $('#panel').classList.remove('on'); body.classList.remove('playing', 'story'); $('#title').classList.remove('hidden'); G.started = false; G.paused = false; titleView(); }
  function startFree() {
    kill(); current = null; G.S.fuel = 1; G.free = true; G.WIND.k = 1; G.paused = false; G.muteEngine = false; $('#panel').classList.remove('on');
    if (G.preset.night && G.preset.storm) G.applyPreset(G.PRESETS[0]);
    body.classList.add('playing'); body.classList.remove('story'); $('#title').classList.add('hidden');
    G.startAudio(); G.started = true; full(); G.resetPlane(); if (save.lastStrip && save.lastStrip !== 'STRIP' && G[save.lastStrip]) toStrip(save.lastStrip); applyUpgrades(); hintT = 0;
    G.say('MUNDO ABIERTO', 3);
  }
  $('#bPause').onclick = () => {
    if (!G.started) return; G.paused = true; G.muteEngine = true; if (G.ac && VO.src) G.ac.suspend();
    panel(`<h3>PAUSA</h3><div class="sub">${current ? current.t.toUpperCase() : job ? job.t.toUpperCase() : 'MUNDO ABIERTO'}</div><div class="row" style="flex-direction:column;align-items:stretch">
      <button class="main" data-a="resume">CONTINUAR</button>${current ? '<button data-a="retry">REINICIAR CAPÍTULO</button><button data-a="menu">CAPÍTULOS</button>' : (job ? '<button data-a="jobQuit">ABANDONAR TRABAJO</button>' : '') + '<button data-a="reset">VOLVER A LA PISTA</button><button data-a="menu">HISTORIA</button>'}<button data-a="photo">MODO FOTO</button><button data-a="fmP">RADIO</button><button data-a="ajP">AJUSTES</button><button data-a="title">SALIR</button></div>`, 'pause');
  };
  // Modo foto: oculta todo, gira la cámara alrededor de la avioneta y guarda la imagen.
  function photoOn() {
    $('#panel').classList.remove('on'); body.classList.add('photo'); G.PHOTO.on = true; G.PHOTO.yaw = 2.4; G.PHOTO.pitch = .18; G.PHOTO.dist = 15; $('#photoOut').classList.remove('on');
  }
  function photoOff() { body.classList.remove('photo'); G.PHOTO.on = false; $('#photoOut').classList.remove('on'); $('#bPause').onclick(); }
  function photoSnap() {
    $('#photoFlash').classList.remove('on'); void $('#photoFlash').offsetWidth; $('#photoFlash').classList.add('on'); G.radioBlip();
    G.PHOTO.snap = url => {
      const im = new Image(); im.onload = () => {
        const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0);
        const k = c.height / 720; g.font = `600 ${Math.round(22 * k)}px Helvetica,Arial`; g.textAlign = 'right'; g.fillStyle = 'rgba(255,240,215,.75)'; g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 8 * k;
        if ('letterSpacing' in g) g.letterSpacing = `${Math.round(8 * k)}px`; g.fillText('ZOPILOTE', c.width - 26 * k, c.height - 24 * k);
        c.toBlob(b => { PHOTO_B = b; $('#photoImg').src = URL.createObjectURL(b); $('#photoOut').classList.add('on'); $('#photoShare').style.display = navigator.canShare && navigator.canShare({ files: [new File([b], 'zopilote.jpg', { type: 'image/jpeg' })] }) ? '' : 'none'; }, 'image/jpeg', .92);
      }; im.src = url;
    };
  }
  let PHOTO_B = null;
  $('#photoSnap').onclick = photoSnap; $('#photoExit').onclick = photoOff;
  $('#photoZin').onclick = () => G.PHOTO.dist = Math.max(6, G.PHOTO.dist * .8); $('#photoZout').onclick = () => G.PHOTO.dist = Math.min(60, G.PHOTO.dist * 1.25);
  $('#photoAgain').onclick = () => $('#photoOut').classList.remove('on');
  $('#photoShare').onclick = () => { if (PHOTO_B) navigator.share({ files: [new File([PHOTO_B], 'zopilote.jpg', { type: 'image/jpeg' })], title: 'Zopilote' }).catch(() => { }); };
  $('#photoSave').onclick = () => { if (!PHOTO_B) return; const a = document.createElement('a'); a.href = $('#photoImg').src; a.download = 'zopilote.jpg'; document.body.appendChild(a); a.click(); a.remove(); };

  // Pantalla de título: la cámara baja junto a la pista.
  function titleView() { G.resetPlane(); cam(t => { const [x, z] = at(G.STRIP, -372 + Math.min(t, 60) * .35, -15); return [V3(x, G.STRIP.h + 2.4, z), V3(S.pos.x, S.pos.y + 1.2, S.pos.z), 44]; }); }
  $('#bStory').onclick = () => { G.startAudio(); if (save.done < 0) begin(CHAPTERS[0]); else chapters(); };
  const nextCh = () => CHAPTERS.find(c => c.id === save.done + 1 && !c.fin);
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
      <div class="opt">Idioma / Language<div class="seg"><button data-a="lang" data-v="es" class="${L.lang === 'es' ? 'on' : ''}">ESPAÑOL</button><button data-a="lang" data-v="en" class="${L.lang === 'en' ? 'on' : ''}">ENGLISH</button></div></div>
      <div class="opt">Motor y sonidos${seg('sfx', [[0, 'NO'], [.5, 'BAJO'], [1, 'ALTO']])}</div>
      <div class="opt">Voces${seg('voz', [[0, 'NO'], [.6, 'BAJO'], [1, 'ALTO']])}</div>
      <div class="opt">Música${seg('mus', [[0, 'NO'], [.4, 'BAJO'], [.7, 'ALTO']])}</div>
      ${G.isTouch ? `<div class="opt">Control${seg('tilt', [[false, 'DEDO'], [true, 'INCLINAR CELULAR']])}</div>${A.tilt ? '<div class="opt">Si la avioneta se va sola de lado<div class="seg"><button data-a="tiltC">CENTRAR AQUÍ</button></div></div>' : ''}` : ''}
      ${G.isTouch && 'vibrate' in navigator ? `<div class="opt">Vibración${seg('vib', [[true, 'SÍ'], [false, 'NO']])}</div>` : ''}
      <div class="opt">Dificultad${seg('dif', [['normal', 'NORMAL'], ['facil', 'FÁCIL']])}</div>
      <div class="opt">Gráficos${seg('gfx', [['auto', 'AUTO'], [0, 'ALTO'], [1, 'MEDIO'], [2, 'BAJO']])}</div>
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
    obj('Despega desde la pista de Tepalcate.');
    target(V3(...xyz(ST, 200, 0, 20)), 'PISTA');
    const tq = G.isTouch, tl = tq && G.AJ.tilt, up = G.AJ.inv ? 'ABAJO' : 'ARRIBA';
    coach('APRENDE A VOLAR · 1 DE 3', tq ? 'Sube el <b>MOTOR</b>: arrastra la barra de la derecha hasta arriba.' : 'Sube el <b>MOTOR</b>: mantén <b>↑</b> o <b>Shift</b>.');
    await until(() => S.thr > .85 || !S.ground);
    coach('APRENDE A VOLAR · 2 DE 3', 'Agarra vuelo por la pista… espera a <b>90 km/h</b>.');
    await until(() => S.V * 3.6 > 85 || !S.ground);
    coach('APRENDE A VOLAR · 3 DE 3', tl ? `¡Ahora! Inclina el celular <b>${G.AJ.inv ? 'hacia el frente' : 'hacia ti'}</b> para despegar.` : tq ? `¡Ahora! Desliza el dedo izquierdo hacia <b>${up}</b>… o deja el motor a fondo: <b>despega sola</b>.` : '¡Ahora! Mantén <b>W</b> para despegar.');
    await until(() => !S.ground && agl() > 12);
    coach('¡ESTÁS VOLANDO!', tl ? 'Para girar, gira el celular como <b>volante</b>.' : tq ? 'Para girar, mueve el dedo a los <b>lados</b>.' : 'Para girar usa <b>A</b> y <b>D</b>.', 6);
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
    let lc = 0;
    await until(() => {
      if (!lc && Math.hypot(S.pos.x - ST.x, S.pos.z - ST.z) < 1900) { lc = 1; coach('CÓMO ATERRIZAR', 'Alinéate con la pista y pasa <b>bajito</b> encima (menos de 40 m): la Golondrina <b>aterriza y frena sola</b>.', 9); }
      return landedOn(ST, 1.5);
    });
    S.eFail = 0; S.thr = 0; coach(); cine(true); target(null);
    put(F.N, S.pos.x + Math.cos(S.yaw) * 2.6, S.pos.z - Math.sin(S.yaw) * 2.6, S.pos.x + Math.cos(S.yaw) * 8, S.pos.z - Math.sin(S.yaw) * 8);
    put(F.GUERO, S.pos.x + Math.cos(S.yaw) * 16, S.pos.z - Math.sin(S.yaw) * 14, F.N.position.x, F.N.position.z);
    bg(walkTo(F.GUERO, S.pos.x + Math.cos(S.yaw) * 6, S.pos.z - Math.sin(S.yaw) * 6.5, 3.8).then(() => { F.GUERO.rotation.y = Math.atan2(F.N.position.x - F.GUERO.position.x, F.N.position.z - F.GUERO.position.z); F.GUERO.userData.wave = 1; })); // el Güero llega corriendo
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
    put(F.PEON1, ...at(ST, -320, -14), S.pos.x, S.pos.z); put(F.PEON2, ...at(ST, -336, -4), S.pos.x, S.pos.z);
    shuttle(F.PEON1, at(ST, -320, -14), at(ST, -334, -3.2), 1.5); bg((async () => { await sleep(1.8); shuttle(F.PEON2, at(ST, -319, -15.5), at(ST, -336, -2.6), 1.3); })());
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
      const a = agl(); radarV = G.clamp(radarV + (a > 60 ? dt / 3 / EK() : -dt / 5), 0, 1); $('#radar b i').style.width = radarV * 100 + '%'; $('#radar').classList.toggle('hot', a > 60);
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

  /* ============================ ACTOS 2 Y 3 · AYUDANTES ============================ */
  const P2 = ([x, z], y) => V3(x, y, z);
  const rel = (f, s) => [S.pos.x - Math.sin(S.yaw) * f + Math.cos(S.yaw) * s, S.pos.z - Math.cos(S.yaw) * f - Math.sin(S.yaw) * s];
  // Plano de dos: la cámara de lado, a media distancia.
  function twoShot(a, b, dist = 8, side = 1, h = 1.6, fov = 38) {
    const m = a.position.clone().add(b.position).multiplyScalar(.5), d = b.position.clone().sub(a.position).setY(0).normalize(), n = V3(-d.z, 0, d.x).multiplyScalar(side);
    const p = m.clone().addScaledVector(n, dist); p.y = Math.max(m.y, G.groundH(p.x, p.z)) + h; cam(p, m.clone().add(V3(0, 1.25, 0)), fov);
  }
  async function takeOff(text) { obj(text || 'Despega: sube el motor y, pasando 90 km/h, jala hacia ti.'); await until(() => !S.ground && agl() > 10); }
  async function landOn(S0, label, text, maxV = 2.5) { obj(text || `Aterriza en ${label}.`); target(stripCenter(S0), label.toUpperCase()); await until(() => landedOn(S0, maxV)); S.thr = 0; target(null); }
  async function flyTo(p, label, r = 90, text) { if (text) obj(text); target(p, label); await until(() => Math.hypot(S.pos.x - p.x, S.pos.z - p.z) < r); }
  // Toma de la avioneta en el aire, de lado.
  const sideCam = (d = 22, up = 3, ahead = 6, fov = 44) => () => { const fx = -Math.sin(S.yaw), fz = -Math.cos(S.yaw), rx = Math.cos(S.yaw), rz = -Math.sin(S.yaw); return [V3(S.pos.x + rx * d + fx * ahead, S.pos.y + up, S.pos.z + rz * d + fz * ahead), V3(S.pos.x, S.pos.y + 1, S.pos.z), fov]; };
  const ST = () => G.STRIP;
  const shed = () => P2(at(G.STRIP, -290, -38), G.groundH(...at(G.STRIP, -290, -38)));

  // Patrullas, helicópteros, lancha y bengala (se crean una vez y se reusan).
  const POL = [], HP = []; let boat = null;
  const police = i => { while (POL.length <= i) { const p = G.makePolice(); POL.push(p); G.POLICE.push(p); } return POL[i]; };
  const heli = i => { while (HP.length <= i) HP.push(G.makeHeli()); return HP[i]; };
  function setRadar(on, label = 'RADAR') { $('#radar small').textContent = label; radarSet(on); body.classList.toggle('meter', on); $('#radar b i').style.width = '0%'; }
  const meter = (v, hot) => { $('#radar b i').style.width = Math.round(v * 100) + '%'; $('#radar').classList.toggle('hot', !!hot); };

  // Helicópteros que persiguen: si vuelas alto y a la vista, disparan.
  const los = (a, b) => { for (let k = 1; k < 8; k++) { const p = a.clone().lerp(b, k / 8); if (G.groundH(p.x, p.z) > p.y - 3) return false; } return true; };
  const TRACER = new THREE.Color('#ffd590');
  function hunters(n, from) {
    const hs = [];
    for (let i = 0; i < n; i++) { const g = heli(i); g.visible = true; g.userData.spin = 1; const side = i ? 1 : -1; g.position.copy(from).add(V3(side * 45, 25 + i * 12, side * 20)); hs.push({ g, v: V3(), side }); }
    let dmg = 0, tr = 0;
    return {
      hs, get dmg() { return dmg; },
      tick(dt, o = {}) {
        const low = agl() < 40; let shoot = false, minD = 1e9;
        for (const h of hs) {
          const goal = (o.goal ? o.goal.clone() : S.pos.clone()).add(V3(h.side * 40, 24, 0)), to = goal.sub(h.g.position), d = to.length();
          const sp = o.speed !== undefined ? o.speed : low ? 33 : 57;
          h.v.lerp(to.normalize().multiplyScalar(sp), Math.min(1, dt * 1.1)); h.g.position.addScaledVector(h.v, dt);
          const gy = G.groundH(h.g.position.x, h.g.position.z) + 28; if (h.g.position.y < gy) h.g.position.y += (gy - h.g.position.y) * Math.min(1, dt * 3);
          h.g.rotation.set(-Math.min(.32, h.v.length() / 170), Math.atan2(-h.v.x, -h.v.z), h.side * .05, 'YXZ');
          const dd = h.g.position.distanceTo(S.pos); minD = Math.min(minD, dd);
          if (!o.noShoot && dd < 280 && agl() > 38 && los(h.g.position, S.pos)) shoot = true;
        }
        if (shoot) { dmg = Math.min(1, dmg + dt / 7.5 / EK()); tr -= dt; if (tr < 0) { tr = .07; if (Math.random() < .12) G.buzz(30); const p = S.pos; G.puff(p.x + (Math.random() - .5) * 16, p.y + (Math.random() - .3) * 7, p.z + (Math.random() - .5) * 16, 0, 0, 0, .5, TRACER); } G.say('¡Te están disparando! Baja al fondo del cañón', .4); }
        return minD;
      },
      hide() { for (const h of hs) h.g.visible = false; },
    };
  }
  // Una avioneta (el Cuervo o el Poeta) que sigue una ruta de puntos.
  function follower(R, path) {
    const seg = []; let total = 0; for (let k = 1; k < path.length; k++) { const l = path[k].distanceTo(path[k - 1]); seg.push(l); total += l; }
    let s = 0, prevYaw = null;
    const atS = v => { let k = 0; while (k < seg.length - 1 && v > seg[k]) { v -= seg[k]; k++; } const a = path[k], b = path[k + 1], t = Math.min(1, v / seg[k]); return [a.clone().lerp(b, t), b.clone().sub(a).normalize()]; };
    return {
      get s() { return s; }, total,
      move(dt, sp) {
        s = Math.min(total, s + sp * dt); const [p, d] = atS(s); R.position.copy(p); const yaw = Math.atan2(-d.x, -d.z);
        const dy = prevYaw === null ? 0 : Math.atan2(Math.sin(yaw - prevYaw), Math.cos(yaw - prevYaw)); prevYaw = yaw;
        R.userData.roll = G.lerp(R.userData.roll || 0, G.clamp(dy / Math.max(dt, 1e-3) * 1.2, -.7, .7), .05); R.rotation.set(Math.asin(G.clamp(d.y, -1, 1)), yaw, -R.userData.roll, 'YXZ');
        return s >= total;
      },
      // qué tan lejos va la avioneta del jugador sobre la ruta (positivo: va adelante)
      lead() { const [p] = atS(s); return p.distanceTo(S.pos) * (p.clone().sub(S.pos).dot(V3(-Math.sin(S.yaw), 0, -Math.cos(S.yaw))) > 0 ? 1 : -1); },
    };
  }
  const canyonPath = (x0, x1, step, up) => { const pts = []; for (let x = x0; step > 0 ? x <= x1 : x >= x1; x += step) { const z = G.canyonZ(x); pts.push(V3(x, G.groundH(x, z) + up, z)); } return pts; };

  /* ============================ 6 · LUCES APAGADAS ============================ */
  async function lucesApagadas() {
    await cardOn('ACTO 2 · CAPÍTULO 6', 'LUCES APAGADAS', '', 'first'); await preset('NOCHE');
    const S2 = G.STRIP2, PL = G.PLAYA; onStrip(S2, -120);
    car = car || G.makeCar(); car.visible = true; { const [cx, cz] = rel(14, -7); car.position.set(cx, G.groundH(cx, cz), cz); car.rotation.y = S.yaw + 2.4; }
    G.carLight.color.set('#fff3d6'); G.carLight.position.copy(car.position).add(V3(0, .9, 0)); G.carLight.target.position.copy(S.pos); G.carLight.intensity = 160;
    put(F.POETA, ...rel(8, -4), S.pos.x, S.pos.z); put(F.N, ...rel(5.5, -1.6), ...rel(8, -4));
    cine(true); twoShot(F.N, F.POETA, 7, -1); await cardOff();
    await talk([['POETA', 'Esta noche vuela sobre el mar, Nicanor. Sin luces. Si lo ven desde la costa… yo no lo conozco.'], ['N', '¿Y si me ve la Marina?'], ['POETA', 'Entonces vuele más bajo que las olas.']]);
    hideAll(); car.visible = false; G.carLight.intensity = 0; cine(false); camOff(); G.planeLights(false); S.load = 1;
    await takeOff('Despega sin luces. Esta noche nadie te debe ver.');
    const sea = V3(G.coastX(PL.z - 700) - 650, G.SEA_Y + 25, PL.z - 700);
    obj('Sal al mar por la boca del cañón. Vuela bajito.'); target(sea, 'MAR');
    let said = 0;
    await every(dt => { said += dt; if (said > 8 && said < 99) { said = 99; radio('ITZEL', 'Nicanor, ¿dónde andas? Ya es la tercera noche que no llegas.', 5); setTimeout(() => { if (run) radio('N', 'Trabajando, Itzel. Duérmete.', 3); }, 5200); } return Math.hypot(S.pos.x - sea.x, S.pos.z - sea.z) < 160; });
    // La lancha de la Marina barre el agua con su reflector.
    boat = boat || G.makeBoat(); boat.visible = true; const B0 = V3(G.coastX(PL.z - 200) - 420, G.SEA_Y - .7, PL.z - 200); boat.position.copy(B0); boat.rotation.y = Math.PI;
    const U = boat.userData; U.pool.visible = true;
    radio('POETA', 'Entonces vuele más bajo que las olas.', 3);
    obj('Ve a la Playa del Faro pegado al agua. Que no te alcance el reflector de la Marina.'); target(stripCenter(PL), 'PLAYA');
    setRadar(true, 'REFLECTOR'); let seen = 0, t0 = 0;
    await every(dt => {
      t0 += dt; boat.position.z = B0.z + Math.sin(t0 * .12) * 220; boat.rotation.y = Math.PI + Math.cos(t0 * .12) * .25;
      U.head.rotation.y = Math.PI / 2 + Math.sin(t0 * .55) * 1.25 - boat.rotation.y; // barre hacia mar abierto
      U.head.updateWorldMatrix(true, false); const hp = U.head.getWorldPosition(V3()), dir = V3(0, 0, -1).transformDirection(U.head.matrixWorld).setY(0).normalize();
      U.pool.position.set(hp.x + dir.x * 120, G.SEA_Y + .12, hp.z + dir.z * 120);
      const to = S.pos.clone().sub(hp), dist = to.length(); to.setY(0).normalize();
      const lit = dist < 340 && to.dot(dir) > Math.cos(.15) && agl() < 160;
      seen = G.clamp(seen + (lit ? dt / 1.1 / EK() : -dt / 2), 0, 1); meter(seen, lit);
      if (lit) G.say('¡El reflector! Sal de la luz', .5);
      if (seen >= 1) { fail('La Marina te vio. Esquiva el reflector y vuela pegado al agua.'); return false; }
      if (agl() > 70 && !S.ground) G.say('Muy alto: desde la costa te ven. Baja', .5);
      return landedOn(PL, 2.5);
    });
    setRadar(false); target(null); S.thr = 0;
    obj('Rueda hasta la palapa y frena para que descarguen.'); const camp = PL.camp; target(V3(camp.x, camp.y + 2, camp.z), 'PALAPA');
    put(F.PEON1, camp.x + 3, camp.z + 2, S.pos.x, S.pos.z); put(F.PEON2, camp.x - 2, camp.z + 4, S.pos.x, S.pos.z);
    await until(() => Math.hypot(S.pos.x - camp.x, S.pos.z - camp.z) < 60 && S.V < 1.5 && S.ground);
    S.thr = 0; cine(true); target(null); G.muteEngine = true;
    put(F.N, ...rel(-1, 2.8), F.PEON1.position.x, F.PEON1.position.z); F.PEON1.lookAt(F.N.position.x, F.PEON1.position.y, F.N.position.z); F.PEON2.userData.walk = 1;
    twoShot(F.N, F.PEON1, 7, 1);
    await talk([['PEON', 'Apague el motor, piloto. Aquí el ruido se oye hasta el faro.']]);
    cam(P2(rel(-3.5, 6), S.pos.y + 1.7), F.N.position.clone().add(V3(0, 1.4, 0)), 34);
    await talk([['N', 'Treinta mil pesos por una noche. Mi papá nunca vio tanto dinero junto.']]);
    await sleep(.6);
  }

  /* ============================ 7 · ATRAPADO ============================ */
  async function atrapado() {
    await cardOn('CAPÍTULO 7', 'ATRAPADO', '', 'first'); await preset('NOCHE');
    const ST = G.STRIP; inAir(-2600, G.canyonZ(-2600), 70, yawAlongX(-2600, 1), 44); G.planeLights(false);
    cine(true); cam(sideCam(24, 2, 10)); autopilot(44, 0); await cardOff(); await sleep(2.5);
    G.drive = null; cine(false); camOff();
    await landOn(ST, 'Tepalcate', 'Regresa a Tepalcate y aterriza. Ya casi amanece.');
    // Al bajar, las patrullas prenden las torretas.
    cine(true);
    const [ax, az] = rel(22, -3), [bx, bz] = rel(20, 5);
    const p1 = police(0), p2 = police(1); p1.visible = p2.visible = true;
    p1.position.set(ax, G.groundH(ax, az), az); p1.rotation.y = S.yaw + .5; p2.position.set(bx, G.groundH(bx, bz), bz); p2.rotation.y = S.yaw - .6;
    G.carLight.color.set('#fff3d6'); G.carLight.position.copy(p1.position).add(V3(0, 1, 0)); G.carLight.target.position.copy(S.pos); G.carLight.intensity = 220;
    put(F.GARZA, ...rel(10, -1.5), S.pos.x, S.pos.z); put(F.WHITLOCK, ...rel(12, 2.5), S.pos.x, S.pos.z); put(F.N, ...rel(3, 2.6), F.GARZA.position.x, F.GARZA.position.z);
    cam(P2(rel(-6, 9), S.pos.y + 2.2), P2(rel(9, 0), S.pos.y + 1.2), 40); G.radioBlip();
    await sleep(1.2);
    await talk([['GARZA', 'Manos donde las vea, Ledesma. Bájese despacito.'], ['N', 'Comandante, nomás vengo de fumigar.'], ['GARZA', '¿De noche? ¿Sobre el mar? Qué plagas tan raras hay en el agua.']]);
    put(F.WHITLOCK, ...rel(6.5, 3.4), F.N.position.x, F.N.position.z);
    await talk([['WHITLOCK', 'Tranquila, comandante. Déjeme hablar con el muchacho.'], ['WHITLOCK', 'Nicanor, ¿verdad? Yo trabajo para gente que quiere lo mismo que usted: que el Poeta caiga.'],
      ['N', 'Yo no quiero que caiga nadie. Yo quiero pagar mis deudas.'], ['WHITLOCK', 'Perfecto. Yo también le pago. Usted lleva unas cajas a la sierra… y me trae fotos de la hacienda del Poeta.'],
      ['GARZA', 'O se va a la cárcel hoy mismo. Usted escoge, piloto.'], ['N', '…¿Dónde firmo?'], ['WHITLOCK', 'Aquí no se firma nada, amigo. Eso es lo bonito.']]);
    await cardOn('', '', 'Desde esa noche, Nicanor trabajó para los dos bandos.', 'c7_12_narrador'); await sleep(1.6);
  }

  /* ============================ 8 · FOTOS DESDE ARRIBA ============================ */
  async function fotosDesdeArriba() {
    await cardOn('CAPÍTULO 8', 'FOTOS DESDE ARRIBA', '', 'first'); await preset('MAÑANA');
    const ST = G.STRIP, HAC = G.HAC; onStrip(ST, -300);
    put(F.WHITLOCK, ...rel(7, -4), S.pos.x, S.pos.z); put(F.N, ...rel(4.5, -1.8), ...rel(7, -4));
    cine(true); twoShot(F.N, F.WHITLOCK, 7, -1); await cardOff();
    await talk([['WHITLOCK', 'Pase dos veces sobre la Hacienda El Silencio. Una para la cámara… y otra para que parezca que se perdió.'], ['N', 'Si el Poeta me ve tomando fotos, ya no voy a necesitar avioneta.'], ['WHITLOCK', 'Por eso no lo va a ver. Usted es el mejor, ¿no?']]);
    hideAll(); cine(false); camOff();
    await takeOff();
    const H = HAC.court.clone().setY(G.STRIP3.h + 4);
    for (let k = 1; k <= 2; k++) {
      obj(k === 1 ? 'Pasa sobre la Hacienda El Silencio, a menos de 150 m de altura: la cámara dispara sola.' : 'Aléjate y vuelve a pasar: la segunda foto.', `FOTO ${k} DE 2`);
      if (k === 2) { target(null); await until(() => Math.hypot(S.pos.x - H.x, S.pos.z - H.z) > 420); }
      target(H, 'HACIENDA');
      await until(() => Math.hypot(S.pos.x - H.x, S.pos.z - H.z) < 110 && agl() < 150);
      $('#flash').classList.add('on'); setTimeout(() => $('#flash').classList.remove('on'), 140); G.radioBlip(); G.say(`📷  FOTO ${k} DE 2`, 2);
      if (k === 1) { await sleep(1.5); radio('WHITLOCK', 'Por eso no lo va a ver. Usted es el mejor, ¿no?', 3.5); }
    }
    target(null); await sleep(1.2);
    radio('POETA', 'Nicanor… qué sorpresa verlo por aquí. ¿Se le perdió algo?', 5); await sleep(5.2);
    radio('N', 'Nomás probando el motor, don Evaristo. Itzel le cambió unas piezas.', 5); await sleep(5.2);
    radio('POETA', 'Qué bueno. Una máquina que falla… es una máquina que hay que tirar.', 5.5); await sleep(3);
    await landOn(ST, 'Tepalcate', 'Regresa a Tepalcate.');
    cine(true); put(F.N, ...rel(1, 2.6), ...rel(30, 6));
    cam(P2(rel(3, 5.5), S.pos.y + 1.7), F.N.position.clone().add(V3(0, 1.5, 0)), 32);
    await talk([['N', 'Ya lo sabe… o nomás está jugando conmigo.']]);
    await sleep(.5);
  }

  /* ============================ 9 · EL CUERVO CAE ============================ */
  async function elCuervoCae() {
    await cardOn('CAPÍTULO 9', 'EL CUERVO CAE', '', 'first'); await preset('NOCHE');
    const S2 = G.STRIP2; inAir(-900, G.canyonZ(-900), 80, yawAlongX(-900, -1), 44);
    // la avioneta del Cuervo, caída a un lado de la pista de la Selva Muda
    const R = G.rival, [rx, rz] = at(S2, 120, -(S2.W / 2 + 22)); R.visible = true; R.userData.still = true; R.position.set(rx, G.groundH(rx, rz) + .4, rz); R.rotation.set(.12, -S2.a + 1.1, .38, 'YXZ');
    const fp = P2(at(S2, 95, -(S2.W / 2 + 10)), 0); fp.y = G.groundH(fp.x, fp.z); flareAt(fp);
    put(F.CUERVO, fp.x + 2, fp.z + 1.5, S2.x, S2.z);
    cine(true); cam(sideCam(20, 3, 8)); autopilot(44, 0); await cardOff(); G.radioBlip();
    await talk([['CUERVO', 'Zopilote… me dieron. Se me está apagando el motor.', 'r'], ['CUERVO', 'Voy a caer en la Selva Muda. Si me oyes… no vengas. No vale la pena.', 'r'], ['N', 'Cállate y prende una bengala, Cuervo.', 'r']]);
    G.drive = null; cine(false); camOff();
    obj('Busca la luz roja de la bengala en la Selva Muda.'); target(V3(fp.x, fp.y + 3, fp.z), 'BENGALA');
    await every(() => { if (Math.random() < .2) G.puff(R.position.x, R.position.y + 1.5, R.position.z, 0, 2.5, 0, 3, SMOKE_C); return landedOn(S2, 2.5); });
    S.thr = 0; target(null); cine(true); G.muteEngine = true;
    put(F.N, ...rel(1, 2.6), F.CUERVO.position.x, F.CUERVO.position.z);
    F.N.position.copy(F.CUERVO.position.clone().add(F.N.position.clone().sub(F.CUERVO.position).setY(0).normalize().multiplyScalar(2.3))); F.N.position.y = G.groundH(F.N.position.x, F.N.position.z);
    F.CUERVO.lookAt(F.N.position.x, F.CUERVO.position.y, F.N.position.z); F.N.lookAt(F.CUERVO.position.x, F.N.position.y, F.CUERVO.position.z);
    twoShot(F.N, F.CUERVO, 6, 1);
    await talk([['CUERVO', '¿Por qué viniste?'], ['N', 'Porque el cielo es chico. Tú lo dijiste.'], ['CUERVO', 'Te debo una, Zopilote. Y yo siempre pago.']]);
    await sleep(.6);
  }
  const SMOKE_C = new THREE.Color('#2a2622');

  /* ============================ 10 · LA FIESTA ============================ */
  async function laFiesta() {
    await cardOn('CAPÍTULO 10', 'LA FIESTA', '', 'first'); await preset('NOCHE');
    const S3 = G.STRIP3, HAC = G.HAC; G.planeLights(true); G.AMB.party = HAC.W(0, 4).setY(S3.h + 2); // se oye la fiesta desde el aire
    const [sx, sz] = at(S3, -1400, 0); inAir(sx, sz, 120, Math.atan2(-S3.dx, -S3.dz) + Math.PI, 44);
    cine(true); cam(sideCam(26, 4, 14)); autopilot(42, -.4); await cardOff(); await sleep(2.2); G.drive = null; cine(false); camOff();
    radio('POETA', 'Lo esperamos, Nicanor. Esta noche la fiesta es para usted.', 4);
    await landOn(S3, 'Hacienda El Silencio', 'Aterriza en la pista de la Hacienda El Silencio. Ya empezó la fiesta.');
    cine(true); G.muteEngine = true;
    const W = HAC.W, c = HAC.court, fc = (f, x, z, lx, lz) => { const p = W(x, z), q = W(lx, lz); put(f, p.x, p.z, q.x, q.z); return f; };
    fc(F.POETA, 0, 6.2, 0, 0); fc(F.GUEST1, -3.5, 2.2, 0, 6); fc(F.GUEST2, 3.4, 2, 0, 6); fc(F.PEON1, -4.2, 17, 0, 6); fc(F.PEON2, 4.4, 17, 0, 6);
    fc(F.CUERVO, 1.6, -.6, 0, 6); fc(F.N, -.8, .4, 0, 6);
    for (const f of [F.POETA, F.GUEST1, F.GUEST2, F.CUERVO, F.N, F.PEON1, F.PEON2]) f.position.y = G.STRIP3.h + .2;
    cam(W(0, -5).setY(G.STRIP3.h + 2.2), W(0, 6).setY(G.STRIP3.h + 1.6), 44);
    await sleep(1);
    await talk([['POETA', 'Señores… un brindis por el mejor piloto de la sierra. Por Nicanor.'], ['POETA', 'El que nace para volar, no se arrastra. ¡Salud!']]);
    // el Cuervo se acerca y le habla de lado
    fc(F.N, -4.5, -4, -2.5, -5.5); fc(F.CUERVO, -2.6, -5.6, -4.5, -4); F.N.position.y = F.CUERVO.position.y = G.STRIP3.h + .2;
    twoShot(F.N, F.CUERVO, 5.5, 1, 1.6, 34);
    await talk([['CUERVO', 'Dicen que eres igualito a tu papá, Zopilote.'], ['N', '¿Tú conociste a mi papá?'], ['CUERVO', 'Todos aquí lo conocieron. Volaba para el Poeta. De vigía.'], ['N', 'Eso es mentira.'], ['CUERVO', 'Pregúntale a tu mamá por qué nunca quiso que volaras.']]);
    await sleep(.6);
  }

  /* ============================ 11 · LA VERDAD DE MAMÁ ============================ */
  async function laVerdad() {
    await cardOn('CAPÍTULO 11', 'LA VERDAD DE MAMÁ', '', 'first'); await preset('NOCHE');
    const fo = G.STRIP.fonda; onStrip(G.STRIP, -335); G.muteEngine = true;
    const back = G.STRIP.fondaN.clone().setY(0).normalize(), side = V3(-back.z, 0, back.x);
    put(F.CUCA, fo.x + side.x * .75, fo.z + side.z * .75, fo.x - side.x, fo.z - side.z); put(F.N, fo.x - side.x * .75, fo.z - side.z * .75, fo.x + side.x, fo.z + side.z);
    G.carLight.position.set(fo.x + back.x * 2.6, fo.y + 3.2, fo.z + back.z * 2.6); G.carLight.target.position.set(fo.x, fo.y + .9, fo.z); G.carLight.color.set('#ffc98a'); G.carLight.intensity = 70;
    cine(true); cam(t => { const k = 5.6 - Math.min(t, 14) * .08; return [V3(fo.x + back.x * k - side.x * .5, fo.y + 1.55, fo.z + back.z * k - side.z * .5), V3(fo.x - back.x * .4, fo.y + 1.25, fo.z - back.z * .4), 40]; });
    await cardOff();
    await talk([['N', 'Amá… ¿mi papá trabajaba para el Poeta?'], ['CUCA', '¿Quién te dijo eso?'], ['N', 'No importa quién. Dígame la verdad.'], ['CUCA', 'Sí, mijo. Volaba para él. Por la deuda… igual que tú.'],
      ['CUCA', 'Un día quiso salirse. Fue a ver a la policía.'], ['CUCA', 'Y esa misma semana, el Poeta le pidió un último vuelo.'], ['N', '…Y no regresó.'],
      ['CUCA', 'La Golondrina regresó sola, en un camión, toda quemada. Tu papá no.']]);
    cam(V3(fo.x + back.x * 1.7 + side.x * 1.5, fo.y + 1.6, fo.z + back.z * 1.7 + side.z * 1.5), V3(F.N.position.x, fo.y + 1.5, F.N.position.z), 30);
    await talk([['N', 'El hombre que me trata como hijo… mató a mi papá.'], ['CUCA', 'Por eso lloré con la carta, Nicanor. Porque ya sabía cómo iba a terminar.']]);
    await sleep(.8);
    await cardOn('', 'FIN DEL ACTO DOS', '', 'c11_12_narrador'); await sleep(1);
  }

  /* ============================ 12 · WHITLOCK TE VENDE ============================ */
  async function whitlockTeVende() {
    await cardOn('ACTO 3 · CAPÍTULO 12', 'WHITLOCK TE VENDE', '', 'first'); await preset('ATARDECER');
    inAir(-3500, G.canyonZ(-3500), 70, yawAlongX(-3500, 1), 44);
    cine(true); cam(sideCam(22, 2.5, 8)); autopilot(44, 0); await cardOff(); G.radioBlip();
    await talk([['WHITLOCK', 'Nicanor, escúcheme bien. Los planes cambiaron.', 'r'], ['WHITLOCK', 'Mis jefes hicieron un trato con el Poeta. Armas… a cambio de silencio.', 'r'], ['N', '¿Y mis fotos?', 'r'], ['WHITLOCK', 'Ya las tiene él. Lo siento, amigo. No es personal… son negocios.', 'r']]);
    G.radioBlip();
    await talk([['POETA', 'Nicanor. Le di casa, dinero y familia. Y usted me tomó fotos.', 'r'], ['POETA', 'Al pájaro que muerde la mano… se le cortan las alas.', 'r'], ['N', 'Usted me quitó a mi papá primero.', 'r'], ['POETA', 'Entonces ya sabe cómo termina esto.', 'r']]);
    // llegan dos helicópteros por detrás
    const back = V3(S.pos.x + Math.sin(S.yaw) * 420, S.pos.y + 50, S.pos.z + Math.cos(S.yaw) * 420), H = hunters(2, back);
    cam(t => { const a = H.hs[0].g.position; return [V3(a.x + 18, a.y + 4, a.z + 14), V3(S.pos.x, S.pos.y, S.pos.z), 40]; });
    { let e = 0; await every(dt => { H.tick(dt, { noShoot: true }); return (e += dt) > 3.2; }); }
    G.drive = null; cine(false); camOff();
    obj('¡Helicópteros! Piérdelos: vuela pegado al fondo del cañón, rumbo a Tepalcate.'); setRadar(true, 'DAÑO');
    let t = 0, far = 0;
    await every(dt => {
      t += dt; const d = H.tick(dt); meter(H.dmg, H.dmg > .5); prog(`HELICÓPTEROS A ${Math.round(d)} M`);
      if (H.dmg >= 1) { fail('Los helicópteros te derribaron. Vuela abajo de 40 m: entre los cerros no te pueden apuntar.'); return false; }
      far = d > 700 ? far + dt : 0;
      return (far > 2.5 && t > 15) || (S.pos.x > -500 && t > 15);
    });
    setRadar(false); prog(''); obj(''); H.hide();
    await cardOn('', '', 'Los helicópteros se regresaron. Pero el Poeta ya sabía dónde vivía Nicanor.'); await sleep(2.4);
  }

  /* ============================ 13 · FUEGO EN TEPALCATE ============================ */
  async function fuegoEnTepalcate() {
    await cardOn('CAPÍTULO 13', 'FUEGO EN TEPALCATE', '', 'first'); await preset('NOCHE');
    const ST = G.STRIP, sh = shed();
    G.setFire([[sh.clone(), 7], [sh.clone().add(V3(0, 3, 0)), 6], [sh.clone().add(V3(3, 0, 2)), 4]]);
    inAir(-2300, G.canyonZ(-2300), 80, yawAlongX(-2300, 1), 46);
    cine(true); cam(sideCam(22, 3, 8)); autopilot(46, 0); await cardOff(); G.radioBlip();
    await talk([['GUERO', '¡Zopilote! ¡Están quemando el hangar! ¡Itzel está adentro!', 'r'], ['N', '¡Aguanta, Güero! ¡Ya voy!', 'r']]);
    G.drive = null; cine(false); camOff();
    let left = 110 * (EK() > 1 ? 1.4 : 1); obj('¡Aterriza en Tepalcate antes de que se caiga el hangar!'); target(stripCenter(ST), 'TEPALCATE');
    await every(dt => { left -= dt; prog(`QUEDAN ${Math.max(0, Math.ceil(left))} SEGUNDOS`); if (left <= 0) { fail('Llegaste tarde: el hangar se vino abajo.'); return false; } return landedOn(ST, 3); });
    S.thr = 0; target(null); prog(''); cine(true); G.muteEngine = true;
    const toShed = V3(sh.x - S.pos.x, 0, sh.z - S.pos.z).normalize(), sd = V3(-toShed.z, 0, toShed.x);
    const p = sh.clone().addScaledVector(toShed, -9);
    put(F.ITZEL, p.x + sd.x * .6, p.z + sd.z * .6, sh.x, sh.z); put(F.N, p.x - sd.x * .9 - toShed.x * 1.2, p.z - sd.z * .9 - toShed.z * 1.2, p.x, p.z);
    put(F.GUERO, p.x - toShed.x * 7 + sd.x * 4, p.z - toShed.z * 7 + sd.z * 4, p.x, p.z);
    cam(p.clone().addScaledVector(toShed, -6).addScaledVector(sd, 4).setY(p.y + 1.5), p.clone().setY(p.y + 1.2), 40);
    await sleep(1.4);
    await talk([['ITZEL', 'Nicanor… no veo nada… el humo…'], ['N', '¡Itzel! ¡Dame la mano!'], ['ITZEL', 'Te lo dije… un día no ibas a llegar.'], ['N', 'Pero llegué.'], ['ITZEL', 'Sí. Llegaste.']]);
    await sleep(.8);
  }

  /* ============================ 14 · LA COMANDANTE ============================ */
  async function laComandante() {
    await cardOn('CAPÍTULO 14', 'LA COMANDANTE', '', 'first'); await preset('NUBLADO');
    const ST = G.STRIP, sh = shed(); onStrip(ST, -250); G.muteEngine = true;
    G.setFire([[sh.clone().add(V3(0, .2, 0)), 5]]); // brasas: casi puro humo
    const toShed = V3(sh.x - S.pos.x, 0, sh.z - S.pos.z).normalize(), sd = V3(-toShed.z, 0, toShed.x), p = sh.clone().addScaledVector(toShed, -14);
    const pc = police(0); pc.visible = true; const cp = p.clone().addScaledVector(sd, 9).addScaledVector(toShed, -6); pc.position.set(cp.x, G.groundH(cp.x, cp.z), cp.z); pc.rotation.y = Math.atan2(sd.x, sd.z);
    put(F.N, p.x, p.z, sh.x, sh.z); put(F.GARZA, p.x + sd.x * 6, p.z + sd.z * 6, p.x, p.z); F.GARZA.userData.walk = 1;
    cine(true); cam(p.clone().addScaledVector(toShed, -7).addScaledVector(sd, -3).setY(p.y + 1.7), p.clone().addScaledVector(sd, 3).setY(p.y + 1.3), 40); await cardOff();
    await every(dt => { const g = F.GARZA, to = V3(p.x - g.position.x, 0, p.z - g.position.z); if (to.length() < 2.4) return true; to.normalize(); g.position.x += to.x * 1.3 * dt; g.position.z += to.z * 1.3 * dt; g.position.y = G.groundH(g.position.x, g.position.z); g.rotation.y = Math.atan2(to.x, to.z); return false; });
    F.GARZA.userData.walk = 0; F.N.lookAt(F.GARZA.position.x, F.N.position.y, F.GARZA.position.z);
    await talk([['GARZA', 'Tranquilo, Ledesma. Si quisiera arrestarlo, ya estaría esposado.'], ['N', '¿Entonces qué quiere?'], ['GARZA', 'Que testifique. Usted declara contra el Poeta… y yo protejo a su familia.'],
      ['N', '¿Y por qué le voy a creer?'], ['GARZA', 'Porque su papá también vino a verme, Ledesma.'], ['GARZA', 'Llegó tarde. No deje que a usted le pase lo mismo.']]);
    await sleep(.8);
  }

  /* ============================ 15 · GÜERO CHIQUITO ============================ */
  async function gueroChiquito() {
    await cardOn('CAPÍTULO 15', 'GÜERO CHIQUITO', '', 'first'); await preset('ATARDECER');
    const ST = G.STRIP, S3 = G.STRIP3, HAC = G.HAC; onStrip(ST, -300);
    put(F.N, ...rel(3.5, -2.4), ...rel(30, -6)); put(F.ITZEL, ...rel(6, -4.4), F.N.position.x, F.N.position.z);
    cine(true); twoShot(F.N, F.ITZEL, 6, -1); await cardOff(); G.radioBlip();
    await talk([['POETA', 'Nicanor… tengo aquí a un niño que dice que usted es el mejor piloto del mundo.', 'r'], ['GUERO', '¡Zopilote! ¡No vengas! ¡Es una trampa!', 'r'],
      ['POETA', 'Venga solo a la Hacienda El Silencio. Si no viene… el niño aprende a volar sin avioneta.', 'r'], ['N', 'Si le toca un pelo, Poeta, no va a haber cielo donde esconderse.', 'r']]);
    hideAll(); cine(false); camOff();
    await takeOff();
    await landOn(S3, 'Hacienda El Silencio', 'Ve solo a la Hacienda El Silencio y aterriza en su pista.');
    cine(true);
    // el Güero se suelta y corre a la avioneta
    const gate = HAC.gate, g0 = V3(gate.x, 0, gate.z);
    put(F.GUERO, g0.x, g0.z, S.pos.x, S.pos.z); F.GUERO.userData.walk = 1; put(F.POETA, ...(() => { const p = HAC.W(0, 14); return [p.x, p.z]; })(), S.pos.x, S.pos.z);
    put(F.N, ...rel(1, 2.6), g0.x, g0.z);
    cam(P2(rel(-4, 8), S.pos.y + 2), V3(g0.x, S.pos.y + 1, g0.z), 42);
    await every(dt => { const g = F.GUERO, to = V3(F.N.position.x - g.position.x, 0, F.N.position.z - g.position.z); if (to.length() < 1.6) return true; to.normalize(); g.position.x += to.x * 4.2 * dt; g.position.z += to.z * 4.2 * dt; g.position.y = G.groundH(g.position.x, g.position.z); g.rotation.y = Math.atan2(to.x, to.z); return false; });
    F.GUERO.userData.walk = 0; F.N.lookAt(F.GUERO.position.x, F.N.position.y, F.GUERO.position.z);
    { const n = F.N.position, g = F.GUERO.position, d = V3(n.x - g.x, 0, n.z - g.z).normalize(), sd = V3(-d.z, 0, d.x);
      const m = V3((n.x + g.x) / 2, n.y + 1.15, (n.z + g.z) / 2), pp = F.POETA.position;
      // de lado, del lado donde el Poeta no tapa la toma
      const clear = p => { const ab = m.clone().sub(p).setY(0), t = G.clamp(pp.clone().sub(p).setY(0).dot(ab) / ab.lengthSq(), 0, 1); return pp.clone().sub(p.clone().addScaledVector(ab, t)).setY(0).length(); };
      const c1 = m.clone().addScaledVector(sd, 4.2).addScaledVector(d, -.6), c2 = m.clone().addScaledVector(sd, -4.2).addScaledVector(d, -.6);
      const p = clear(c1) >= clear(c2) ? c1 : c2; p.y = G.groundH(p.x, p.z) + 1.3; cam(p, m, 36); }
    await talk([['GUERO', '¡Sabía que ibas a venir! ¡Sabía!'], ['N', 'Agárrate fuerte, Güero. Hoy sí te llevo.']]);
    hideAll(); cine(false); camOff(); G.muteEngine = false;
    await takeOff('¡Despega ya, con el Güero a bordo!');
    const H = hunters(2, HAC.pad.clone().setY(S3.h + 10)); setRadar(true, 'DAÑO'); obj('¡Te persiguen! Vuela bajito y regresa a Tepalcate.'); target(stripCenter(ST), 'TEPALCATE');
    let t = 0, cuervo = null, side = 0;
    await every(dt => {
      t += dt; const R = G.rival;
      if (t > 9 && !cuervo) { cuervo = 1; radio('CUERVO', '¡Zopilote! ¡Traes dos helicópteros atrás! ¡Yo me encargo!', 5); R.visible = true; R.userData.still = false; side = 1; R.position.copy(S.pos).add(V3(Math.cos(S.yaw) * 120, 30, -Math.sin(S.yaw) * 120)); R.rotation.set(0, S.yaw + .9, 0, 'YXZ'); }
      if (cuervo) { const fw = V3(-Math.sin(R.rotation.y), .08, -Math.cos(R.rotation.y)); R.position.addScaledVector(fw, 56 * dt); }
      if (t > 15 && cuervo === 1) { cuervo = 2; radio('CUERVO', 'Te dije que yo siempre pago.', 4); }
      const d = H.tick(dt, cuervo ? { goal: R.position, noShoot: true, speed: 60 } : {}); meter(H.dmg, H.dmg > .5);
      if (H.dmg >= 1) { fail('Los helicópteros te derribaron. Vuela abajo de 40 m para que no te apunten.'); return false; }
      if (t > 26 && H.hs[0].g.visible) { H.hide(); R.visible = false; setRadar(false); }
      return landedOn(ST, 2.5);
    });
    H.hide(); setRadar(false); S.thr = 0; target(null); cine(true); G.muteEngine = true;
    put(F.GUERO, ...rel(1, 2.4), ...rel(-2, 8)); put(F.ITZEL, ...rel(-2, 8), F.GUERO.position.x, F.GUERO.position.z); F.GUERO.userData.wave = 1;
    twoShot(F.GUERO, F.ITZEL, 7, 1); await sleep(2.2);
  }

  /* ============================ 16 · EL ÚLTIMO VUELO ============================ */
  async function elUltimoVuelo() {
    await cardOn('CAPÍTULO 16', 'EL ÚLTIMO VUELO', '', 'first'); await preset('ATARDECER');
    const ST = G.STRIP, sh = shed(); onStrip(ST, -300); G.muteEngine = true; G.setFire([[sh.clone().add(V3(0, .2, 0)), 4]]);
    put(F.N, ...rel(3.2, -2.6), ...rel(6.5, -5)); put(F.ITZEL, ...rel(5.8, -2.2), ...rel(3.2, -2.6)); put(F.CUCA, ...rel(7, -5), ...rel(3.2, -2.6)); put(F.GUERO, ...rel(1.8, -5.4), ...rel(3.2, -2.6));
    cine(true); cam(P2(rel(10, 4), S.pos.y + 1.8), P2(rel(5, -3.4), S.pos.y + 1.2), 40); await cardOff();
    await talk([['ITZEL', 'La Golondrina es la única que nadie anda buscando. Está vieja… pero yo la arreglé.'], ['CUCA', 'Yo me quedo, mijo. Esta es mi casa. Llévatelos a ellos.'], ['N', 'Amá, no la voy a dejar aquí.'], ['CUCA', 'Tú vuela. Yo te espero con la radio prendida… como esperaba a tu papá.']]);
    { // la despedida: Cuca abraza a su hijo mientras Itzel y el Güero corren a la avioneta
      const nP = F.N.position.clone(), cP = F.CUCA.position, d = V3(cP.x - nP.x, 0, cP.z - nP.z).normalize(), side = V3(-d.z, 0, d.x);
      put(F.CUCA, nP.x + d.x * .3, nP.z + d.z * .3, nP.x, nP.z); F.N.rotation.y = Math.atan2(d.x, d.z);
      F.N.userData.hug = F.CUCA.userData.hug = 1;
      const mid = nP.clone().addScaledVector(d, .15);
      cam(t => [V3(mid.x + side.x * (3.1 - t * .1) - d.x * .6, nP.y + 1.62, mid.z + side.z * (3.1 - t * .1) - d.z * .6), V3(mid.x, nP.y + 1.42, mid.z), 34]);
      bg(walkTo(F.ITZEL, ...rel(1.3, -1.1), 3.3).then(() => { F.ITZEL.visible = false; }));
      bg(walkTo(F.GUERO, ...rel(.9, -1.2), 3.8).then(() => { F.GUERO.visible = false; }));
      await sleep(3.4);
    }
    await cardOn('', 'ESA NOCHE', ''); hideAll(); G.setFire([]); await preset('NOCHE');
    inAir(-2200, G.canyonZ(-2200), 75, yawAlongX(-2200, -1), 44); S.load = 1; G.muteEngine = false; G.planeLights(false);
    cine(false); camOff(); await cardOff();
    obj('Llévalos al mar: sigue el cañón hacia el poniente.'); const goal = V3(G.coastX(G.canyonZ(-4800)) + 300, 0, G.canyonZ(-4800)); goal.y = G.groundH(goal.x, goal.z) + 20; target(goal, 'EL MAR');
    let t = 0, step = 0;
    await every(dt => {
      t += dt;
      if (step === 0 && t > 6) { step = 1; S.eFail = 1; radio('ITZEL', 'Nicanor… el motor está tosiendo otra vez.', 4, true); }
      if (step === 1 && t > 11) { step = 2; radio('N', 'Ya sé. Aguanta, Golondrina… una más.', 3.5, true); }
      if (step === 2 && t > 18) { step = 3; radio('GUERO', '¿Vamos a llegar?', 2.5, true); }
      if (step === 3 && t > 21.5) { step = 4; radio('N', 'Siempre llegamos, Güero.', 3, true); }
      return Math.hypot(S.pos.x - goal.x, S.pos.z - goal.z) < 260 || S.pos.x < goal.x;
    });
    target(null); obj(''); cine(true); autopilot(42, .5); cam(sideCam(24, 3, 12, 46));
    await sleep(2.5);
    await cardOn('', '', '¿Regresas… o huyes?', 'c16_10_narrador'); await sleep(.8);
  }

  /* ============================ CRÉDITOS FINALES ============================ */
  // La Golondrina vuela al atardecer sobre la sierra mientras suben los créditos. Toca SALTAR para terminar.
  const CREDITS = [
    ['big', 'ZOPILOTE'], ['sub', 'Una historia de la Sierra de Abajo · 1983'], ['gap'],
    ['h', 'Un juego de'], ['name', 'BOLA'], ['sub', 'Estudio de videojuegos'], ['gap'],
    ['h', 'Reparto'], ['pair', 'Nicanor Ledesma', 'el Zopilote'], ['pair', 'Itzel', 'la mecánica'], ['pair', 'Doña Cuca', 'la mamá'],
    ['pair', 'El Poeta', 'el patrón'], ['pair', 'Güero Chiquito', 'el hermanito'], ['pair', 'El Cuervo', 'el rival'],
    ['pair', 'Comandante Garza', 'la ley'], ['pair', 'Mr. Whitlock', 'el gringo'], ['gap'],
    ['h', 'Voces'], ['line', 'Generadas con ElevenLabs'], ['gap'],
    ['h', 'Música'], ['line', '«Del Rio Bravo»'], ['line', '«Sancho Panza gets a Latte»'], ['line', '«Smoking Gun»'], ['small', 'Kevin MacLeod · incompetech.com'], ['small', 'Licencia Creative Commons: By Attribution 4.0'], ['gap'],
    ['h', 'Cielo y texturas'], ['line', 'Poly Haven · polyhaven.com (CC0)'], ['gap'],
    ['h', 'Motor 3D'], ['line', 'three.js (MIT)'], ['gap'],
    ['h', 'Hecho con la ayuda de'], ['line', 'Claude · Anthropic'], ['gap'], ['gap'],
    ['quote', 'Para los pilotos de la sierra<br>que salieron al amanecer<br>y no regresaron.'], ['gap'], ['gap'],
    ['big', 'GRACIAS POR JUGAR'], ['sub', 'Los zopilotes siempre regresan.'],
  ];
  let credSkip = false;
  function credOff() { body.classList.remove('credits'); const c = $('#credits'); if (c) c.remove(); }
  async function credits() {
    await cardOn(); await preset('ATARDECER');
    G.drive = null; G.muteEngine = false;
    // vuela hacia el sol de la tarde; la cámara va atrás y a un lado, con la avioneta a la izquierda del cuadro
    const S0 = G.STRIP, sy = Math.atan2(-Math.sin(78 * Math.PI / 180), -Math.cos(78 * Math.PI / 180));
    inAir(S0.x - 600, S0.z + 300, 150, sy, 44);
    cine(true); autopilot(44, .25);
    const t0 = T;
    cam(() => { const ct = T - t0, fx = -Math.sin(S.yaw), fz = -Math.cos(S.yaw), rx = Math.cos(S.yaw), rz = -Math.sin(S.yaw);
      const back = 24 + ct * .25, side = 9 + Math.sin(ct * .07) * 4, up = 3.5 + ct * .05;
      return [V3(S.pos.x - fx * back - rx * side, S.pos.y + up, S.pos.z - fz * back - rz * side),
        V3(S.pos.x + fx * 26 + rx * 13, S.pos.y + 2.5, S.pos.z + fz * 26 + rz * 13), 42]; });
    const html = CREDITS.map(([k, a, b]) => k === 'gap' ? '<div class="gap"></div>' : k === 'pair' ? `<div class="pair"><span>${a}</span><i>${b}</i></div>` : `<div class="${k}">${a}</div>`).join('');
    const box = document.createElement('div'); box.id = 'credits';
    box.innerHTML = `<div class="roll">${html}</div><button class="skip">SALTAR ›</button>`;
    document.body.appendChild(box); body.classList.add('credits'); credSkip = false;
    box.querySelector('.skip').onclick = e => { e.stopPropagation(); credSkip = true; };
    try {
      await cardOff();
      const roll = box.querySelector('.roll'), H = innerHeight, len = H + roll.offsetHeight + 40, sp = Math.max(38, H / 9);
      let y = 0;
      await every(dt => { y += dt * sp; roll.style.transform = `translateY(${-y}px)`; return credSkip || y >= len; });
      if (!credSkip) await sleep(.8);
      await cardOn();
    } finally { credOff(); }
  }

  /* ============================ FINAL · REGRESAR ============================ */
  async function finRegresar() {
    await cardOn('FINAL', 'REGRESAR', '', 'first'); await preset('NUBLADO');
    const ch = G.STRIP.church; onStrip(G.STRIP, 330, -1); G.muteEngine = true;
    const [nx, nz] = at(G.STRIP, -323, -146), [gx, gz] = at(G.STRIP, -319.5, -148); put(F.N, nx, nz, gx, gz); put(F.GARZA, gx, gz, nx, nz);
    cine(true); twoShot(F.N, F.GARZA, 7, 1); await cardOff();
    await talk([['GARZA', 'Nicanor Ledesma, ¿jura decir la verdad?'], ['N', 'Sí. Toda.']]);
    await cardOn('', '', 'El Poeta cayó en marzo. Nicanor, en abril.', 'finA_04_narrador'); await sleep(1);
    await cardOn('', 'SEIS AÑOS DESPUÉS', '', 'finA_05_narrador'); hideAll(); await preset('ATARDECER');
    onStrip(G.STRIP, -320); put(F.N, ...rel(2.5, 3), ...rel(5, 5.5)); put(F.ITZEL, ...rel(5, 5.5), ...rel(2.5, 3));
    twoShot(F.N, F.ITZEL, 6.5, 1); await cardOff();
    await talk([['ITZEL', 'Te traje algo. Es la foto de mi escuela de pilotos.'], ['ITZEL', '¿Ves al de la primera fila, el del uniforme? Ya no deja que le digan Güero.'], ['ITZEL', 'Ahora se llama Nicanor. Él solito se cambió el nombre.']]);
    cam(P2(rel(-6, 11), S.pos.y + 2.4), P2(rel(3, 3), S.pos.y + 1.2), 44);
    await talk([['N', '…Los zopilotes siempre regresan.']]); await sleep(1.4);
  }

  /* ============================ FINAL · HUIR ============================ */
  async function finHuir() {
    await cardOn('FINAL', 'HUIR', '', 'first'); await preset('ATARDECER');
    inAir(-5500, G.canyonZ(-5000) + 300, 60, Math.PI / 2, 44); cine(true); autopilot(44, 0);
    cam(t => { const fx = -Math.sin(S.yaw), fz = -Math.cos(S.yaw); return [V3(S.pos.x - fx * 30 + 8, S.pos.y + 6, S.pos.z - fz * 30), V3(S.pos.x + fx * 200, S.pos.y + 10, S.pos.z + fz * 200), 50]; });
    await cardOff(); await sleep(4);
    await cardOn('', '', 'Isla Ultramar. Nadie lo buscó nunca.', 'finB_02_narrador'); await preset('NOCHE');
    G.drive = null; const PL = G.PLAYA, pier = PL.pier; onStrip(PL, 0); G.muteEngine = true;
    put(F.N, pier.x, pier.z, pier.x - 40, pier.z); F.N.position.y = pier.y;
    cam(V3(pier.x + 7, pier.y + 2, pier.z + 5), V3(pier.x - 2, pier.y + 1.3, pier.z), 36); await cardOff();
    await talk([['N', 'Amá… ¿me escucha? Aquí estoy bien. Hace calor… y hay mucho cielo.'], ['N', '¿Amá?']]);
    await sleep(1.5);
    await cardOn('', '', 'Cada noche, Nicanor prendía la radio. Y nadie contestaba.', 'finB_05_narrador'); await sleep(1.4);
  }

  /* ============================ FINAL SECRETO · EL DUELO ============================ */
  async function finDuelo() {
    await cardOn('FINAL SECRETO', 'EL DUELO', '', 'first'); await preset('ATARDECER');
    const P = G.poetaPlane, path = canyonPath(-700, -4100, -150, 28), F1 = follower(P, path); P.visible = true;
    inAir(-450, G.canyonZ(-450), 30, yawAlongX(-450, -1), 46); F1.move(0, 0);
    cine(true); cam(sideCam(18, 3, 30, 46)); autopilot(46, 0); await cardOff(); G.radioBlip();
    let hold = 0;
    const d0 = G.drive; G.drive = dt => { d0(dt); F1.move(dt, F1.lead() > 160 ? 40 : 47); };
    await talk([['POETA', 'Usted y yo, Nicanor. Como debió ser desde el principio.', 'r'], ['POETA', 'Lo que el viento se lleva…', 'r'], ['N', '…el viento lo regresa. Y hoy el viento soy yo.', 'r']]);
    G.drive = null; cine(false); camOff();
    obj('Acorrala al Poeta: quédate detrás de él, a menos de 150 m.'); setRadar(true, 'ACORRALADO');
    let lost = 0, cuervo = false;
    await every(dt => {
      const lead = F1.lead(), dist = Math.abs(lead), behind = lead > 0 && dist < 150;
      F1.move(dt, lead > 220 ? 38 : lead > 90 ? 46 : 54);
      hold = behind ? hold + dt : Math.max(0, hold - dt * .3); meter(hold / 20, false); target(P.position.clone(), 'EL POETA');
      prog(behind ? 'LO TIENES' : dist > 300 ? 'SE TE ESCAPA' : 'ACÉRCATE POR DETRÁS');
      if (hold > 8 && !cuervo) { cuervo = true; radio('CUERVO', 'Zopilote, yo te cubro. ¡Acábalo!', 4); }
      lost = dist > 500 ? lost + dt : 0; if (lost > 6) { fail('El Poeta se escapó por la Garganta.'); return false; }
      if (F1.s >= F1.total) { fail('El Poeta salió de la Garganta y se escapó.'); return false; }
      if (P.position.distanceTo(S.pos) < 9) { fail('Chocaste con el Poeta.'); return false; }
      return hold >= 20;
    });
    setRadar(false); target(null); prog(''); obj('');
    // el Poeta pierde el control y se estrella contra la pared del cañón
    cine(true); autopilot(42, 3);
    const fall = { v: P.position.clone(), d: V3(-Math.sin(P.rotation.y), -.35, -Math.cos(P.rotation.y)) };
    const cp = V3(P.position.x + 40, P.position.y + 14, P.position.z + 30); cam(() => [cp, P.position.clone(), 40]);
    let boom = false;
    await every(dt => {
      if (!boom) { P.position.addScaledVector(fall.d, 44 * dt); P.rotation.z += dt * 2.2; P.rotation.x -= dt * .25;
        if (P.position.y < G.groundH(P.position.x, P.position.z) + 1) { boom = true; P.visible = false; const p = P.position; for (let k = 0; k < 90; k++) G.puff(p.x, p.y + 1, p.z, (Math.random() - .5) * 20, 4 + Math.random() * 14, (Math.random() - .5) * 20, 4, k % 3 ? SMOKE_C : TRACER); G.setFire([[p.clone(), 6]]); camT = 0; } }
      return boom && camT > 3.5;
    });
    await cardOn('', '', 'Esa tarde, sobre la Garganta del Diablo, el Poeta voló por última vez.', 'finS_06_narrador'); G.setFire([]);
    cine(true); autopilot(44, 1.5); cam(sideCam(20, 2, 6, 44)); await cardOff(); G.radioBlip();
    await talk([['CUCA', '¿Mijo? ¿Me escuchas?', 'r'], ['N', 'Ya voy, amá. Ya voy para la casa.', 'r']]);
    await sleep(1); await cardOn('', 'ZOPILOTE', '', 'finS_09_narrador'); await sleep(1.6);
  }

  /* ============================ AUTOGUARDADO ============================ */
  // Todo se guarda solo en el celular y, si Claude lo permite, también en tu cuenta (así no se pierde al cerrar la app o cambiar de teléfono).
  function savedFlash() { const e = document.getElementById('saved'); if (!e) return; e.classList.add('on'); clearTimeout(savedT); savedT = setTimeout(() => e.classList.remove('on'), 1600); }
  function cloudPush() {
    if (!cloud || !cloudReady) return; if (cloudBusy) { cloudDirty = true; return; }
    cloudBusy = true; cloud.set({ save: JSON.parse(JSON.stringify(save)), t: save.t || Date.now() }).catch(() => { }).finally(() => { cloudBusy = false; if (cloudDirty) { cloudDirty = false; cloudPush(); } });
  }
  async function cloudInit() {
    try {
      for (let i = 0; i < 40 && !(window.claude && window.claude.use); i++) await new Promise(r => setTimeout(r, 250));
      if (!(window.claude && window.claude.use)) return;
      const [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]); if (!db || !user) return;
      const id = await user.id(); if (!id) return;
      const ref = db.collection('data/users/' + id).doc('partida');
      const snap = await Promise.race([ref.get(), new Promise((_, no) => setTimeout(() => no(new Error('tiempo')), 10000))]);
      if (snap.metadata && snap.metadata.fromCache) return; // sin respuesta fresca no se toca nada
      cloud = ref; cloudReady = true;
      const r = snap.exists ? snap.data().save : null;
      if (r && (r.t || 0) > (save.t || 0)) { // la partida de la nube es más nueva: se usa esa
        const up = Object.assign({}, r.up || {}); Object.assign(save, JSON.parse(JSON.stringify(r))); save.up = Object.assign(UPS, up);
        try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { }
        applyUpgrades(); if (!G.started) titleButtons();
      } else if (save.t) cloudPush();
    } catch (e) { }
  }

  /* ============================ MUNDO ABIERTO ============================ */
  // Entre capítulos vuelas libre: en cada pista hay trabajos que pagan, y en Tepalcate el hangar vende mejoras.
  const UPS = save.up = Object.assign({ motor: 0, tren: 0, paint: 'roja', own: ['roja'], plane: 'golondrina', planes: ['golondrina'] }, save.up || {});
  const CONDOR_P = 250000;
  const flyPlane = () => G.free ? UPS.plane || 'golondrina' : 'golondrina'; // en la historia siempre vuelas la Golondrina
  const PAINTS = [['roja', 'ROJA CLÁSICA', '#9c2a22', '#c8a15a', 0], ['azul', 'AZUL CIELO', '#2d5f8f', '#e4dccb', 15000], ['verde', 'VERDE SIERRA', '#3f5a35', '#c8a15a', 20000],
    ['negra', 'NEGRA DE NOCHE', '#17191c', '#b8963e', 35000], ['dorada', 'DORADA', '#b08a34', '#5a1f1a', 90000]];
  const MEJ = [['motor', 'MOTOR REFORZADO', 'Más empuje: despegas en menos pista y vuelas más rápido.', 60000], ['tren', 'TREN REFORZADO', 'Aguanta aterrizajes duros sin romperse.', 25000]];
  function applyUpgrades() { G.setPlaneModel(flyPlane()); G.UP.motor = UPS.motor; G.UP.tren = UPS.tren; const p = PAINTS.find(x => x[0] === UPS.paint) || PAINTS[0]; G.paintPlane(p[2], p[3]); }
  const STRIPK = { STRIP: 'Tepalcate', STRIP2: 'Selva Muda', PLAYA: 'Playa del Faro', STRIP3: 'El Silencio' };
  const JOBS = [
    { id: 'fum', from: 'STRIP', need: -1, t: 'Fumigar las parcelas de don Chema', d: 'Una pasada bajita sobre las cuatro parcelas, y regresas.', pay: 9000, run: jobFumigar },
    { id: 'cor', cargo: 1, from: 'STRIP', need: 3, t: 'Correo a la Selva Muda', d: 'Entrega antes de que se acabe el tiempo.', pay: 7000, run: () => jobDeliver(G.STRIP2, 'Selva Muda') },
    { id: 'tur', from: 'STRIP', need: 5, t: 'Turistas a la Garganta del Diablo', d: 'Pasa por los 8 aros del cañón: quieren fotos.', pay: 14000, run: jobTour },
    { id: 'cor2', cargo: 1, from: 'STRIP', need: 6, t: 'Correo a la Playa del Faro', d: 'Cartas para los pescadores. Hay prisa.', pay: 9000, run: () => jobDeliver(G.PLAYA, 'Playa del Faro') },
    { id: 'med', cargo: 1, from: 'STRIP2', need: 4, t: 'Medicinas a Tepalcate', d: 'Doña Cuca las espera para el pueblo.', pay: 8000, run: () => jobDeliver(G.STRIP, 'Tepalcate') },
    { id: 'fle', cargo: 1, from: 'STRIP2', need: 6, t: 'Flete: cajas a la Playa del Faro', d: 'Abajo de 60 m todo el camino: arriba te ve el radar.', pay: 45000, run: () => jobFlete(G.PLAYA, 'Playa del Faro') },
    { id: 'pes', cargo: 1, from: 'PLAYA', need: 6, t: 'Pescado fresco a Tepalcate', d: 'Llega antes de que se eche a perder.', pay: 10000, run: () => jobDeliver(G.STRIP, 'Tepalcate', .85) },
    { id: 'fle2', cargo: 1, from: 'PLAYA', need: 6, t: 'Flete: cajas a la Selva Muda', d: 'Pegado al cañón, abajo de 60 m.', pay: 45000, run: () => jobFlete(G.STRIP2, 'Selva Muda') },
    { id: 'mot', from: 'STRIP', need: 2, t: 'Vuelo de prueba del mecánico', d: 'Sube a 150 m para probar el motor arreglado… y regresa como puedas.', pay: 8000, run: jobMotor },
    { id: 'par', from: 'STRIP2', need: 4, t: 'Víveres en paracaídas', d: 'Suelta 3 cajas sobre el humo del rancho. Paga según qué tan cerca caigan.', pay: 18000, run: jobParacaidas },
    { id: 'hui', cargo: 1, from: 'STRIP', need: 7, t: 'Carga caliente a la Playa del Faro', d: 'Te va a seguir un helicóptero federal: piérdelo antes de aterrizar.', pay: 40000, run: () => jobHuida(G.PLAYA, 'Playa del Faro') },
    { id: 'noc', cargo: 1, from: 'PLAYA', need: 8, t: 'Medicinas de noche a El Silencio', d: 'Ya oscureció. Solo hay fogatas para marcar la pista.', pay: 30000, run: () => jobNoche(G.STRIP3, 'El Silencio') },
    { id: 'poe', cargo: 1, from: 'STRIP3', need: 10, max: 11, t: 'Encargo del Poeta', d: 'Cajas a la Playa del Faro. Bajo el radar y sin preguntar.', pay: 60000, run: () => jobFlete(G.PLAYA, 'Playa del Faro') },
  ];
  let job = null, jobAt = null, hintT = 0;
  const stripHere = () => { if (!S.ground || S.V > 2) return null; for (const k in STRIPK) if (landedOn(G[k], 2)) return k; return null; };
  function freeTick(dt) {
    const k = stripHere();
    if (k !== jobAt) { jobAt = k; if (k && save.lastStrip !== k) { save.lastStrip = k; store(); } $('#jobBtn').textContent = k ? 'TRABAJOS · ' + STRIPK[k].toUpperCase() : ''; $('#jobBtn').classList.toggle('on', !!k); }
    hintT -= dt; if (hintT < 0 && VIDA.ev) { hintT = .5; obj(VIDA.ev.obj, 'DINERO ' + pesos(save.money)); } else if (hintT < 0) { hintT = .5; obj(k ? 'Toca TRABAJOS para ver qué hay en esta pista.' : 'Pasa bajito sobre cualquier pista con el motor a la mitad: aterriza sola. Ahí verás los trabajos.', 'DINERO ' + pesos(save.money) + '   ·   ZOPILOTES DORADOS ' + (save.gold || []).length + ' DE 20'); }
    marker();
  }
  const jobsFor = k => JOBS.filter(j => j.from === k && save.done >= j.need && (j.max == null || save.done <= j.max));
  function jobsPanel() {
    const k = jobAt; if (!k) return; G.paused = true; G.muteEngine = true; const list = jobsFor(k);
    let h = `<h3>${STRIPK[k].toUpperCase()}</h3><div class="sub">TRABAJOS · DINERO ${pesos(save.money)}</div>`;
    h += list.length ? list.map(j => `<button class="ch job" data-a="job" data-id="${j.id}"><em>${j.t}<small>${j.d}</small></em><span>${pesos(payOf(j))}</span></button>`).join('')
      : `<p class="quote">Aquí todavía nadie te conoce. Sigue la historia y te van a dar trabajo.</p>`;
    h += `<div class="row">${k === 'STRIP' ? '<button data-a="hangar">HANGAR</button>' : ''}<button class="main" data-a="resume">SEGUIR VOLANDO</button></div>`;
    panel(h, 'menu');
  }
  function hangar() {
    const con = UPS.planes.includes('condor');
    let h = `<h3>HANGAR</h3><div class="sub">${UPS.plane === 'condor' ? 'EL CÓNDOR' : 'LA GOLONDRINA'} · DINERO ${pesos(save.money)}</div><div class="act">AVIONETAS</div>`;
    h += `<button class="ch job${UPS.plane === 'golondrina' ? ' own' : ''}" data-a="plane" data-k="golondrina" ${UPS.plane === 'golondrina' ? 'disabled' : ''}><em>LA GOLONDRINA<small>La de tu papá. Ligera y fácil de girar.</small></em><span>${UPS.plane === 'golondrina' ? 'VOLANDO' : 'USAR'}</span></button>`;
    h += `<button class="ch job${UPS.plane === 'condor' ? ' own' : ''}" data-a="plane" data-k="condor" ${UPS.plane === 'condor' || (!con && save.money < CONDOR_P) ? 'disabled' : ''}><em>EL CÓNDOR<small>Grande y rápido: carga más y paga 50% más en entregas y fletes. Pesa más y gira más lento.</small></em><span>${UPS.plane === 'condor' ? 'VOLANDO' : con ? 'USAR' : pesos(CONDOR_P)}</span></button>`;
    h += `<div class="act">MEJORAS</div>`;
    for (const [k, t, d, p] of MEJ) { const has = UPS[k]; h += `<button class="ch job${has ? ' own' : ''}" data-a="buy" data-k="${k}" ${has || save.money < p ? 'disabled' : ''}><em>${t}<small>${d}</small></em><span>${has ? 'INSTALADO' : pesos(p)}</span></button>`; }
    h += `<div class="act">PINTURA</div>`;
    for (const [k, t, c1, c2, p] of PAINTS) {
      const own = UPS.own.includes(k), cur = UPS.paint === k;
      h += `<button class="ch job${cur ? ' own' : ''}" data-a="paint" data-k="${k}" ${cur || (!own && save.money < p) ? 'disabled' : ''}><i class="sw" style="background:linear-gradient(90deg,#f1eee6 0 38%,${c1} 38% 82%,${c2} 82%)"></i><em>${t}</em><span>${cur ? 'PUESTA' : own ? 'USAR' : pesos(p)}</span></button>`;
    }
    h += `<div class="row"><button class="main" data-a="jobs">VOLVER</button></div>`;
    panel(h, 'menu');
  }
  function buy(k) { const m = MEJ.find(x => x[0] === k); if (!m || UPS[k] || save.money < m[3]) return; save.money -= m[3]; UPS[k] = 1; store(); applyUpgrades(); G.radioBlip(); hangar(); }
  function pickPlane(k) {
    if (k === 'condor' && !UPS.planes.includes('condor')) { if (save.money < CONDOR_P) return; save.money -= CONDOR_P; UPS.planes.push('condor'); G.say('¡EL CÓNDOR ES TUYO!', 3); }
    UPS.plane = k; store(); applyUpgrades(); G.radioBlip(); hangar();
  }
  const payOf = j => Math.round(j.pay * (UPS.plane === 'condor' && j.cargo ? 1.5 : 1) / 100) * 100;
  function paint(k) {
    const p = PAINTS.find(x => x[0] === k); if (!p) return;
    if (!UPS.own.includes(k)) { if (save.money < p[4]) return; save.money -= p[4]; UPS.own.push(k); }
    UPS.paint = k; store(); applyUpgrades(); G.radioBlip(); hangar();
  }
  function beginJob(j) {
    kill(); evEnd(); job = j; $('#panel').classList.remove('on'); G.paused = false; G.muteEngine = false; if (G.ac) G.ac.resume();
    run = { dead: false, ticks: new Set() }; const r = run;
    G.HOOK.crash = k => jobFail(k === 'sea' ? 'Caíste al mar.' : 'Te estrellaste.');
    G.say(j.t.toUpperCase() + '  ·  ' + pesos(payOf(j)), 3);
    j.run().then(() => { if (run === r) jobDone(j); }).catch(e => { if (!(e instanceof Abort)) { console.error(e); jobFail('Algo salió mal.'); } });
  }
  function jobDone(j) { kill(); job = null; const pay = Math.round(payOf(j) * (j.got == null ? 1 : j.got) / 100) * 100; j.got = null; save.money += pay; save.jobs = (save.jobs || 0) + 1; store(); G.radioBlip(); G.say(`¡TRABAJO TERMINADO!   +${pesos(pay)}`, 4); hintT = 4; passTime(); }
  function jobFail(why) {
    if (!run) return; const j = job; kill(); G.paused = true; G.muteEngine = true; $('#msg').style.opacity = 0;
    panel(`<h3>TRABAJO FALLIDO</h3><div class="sub">${j.t.toUpperCase()}</div><p class="quote">${why}</p>
      <div class="row"><button class="main" data-a="jobRetry">REINTENTAR</button><button data-a="jobQuit">SEGUIR VOLANDO</button></div>`, 'menu');
  }
  function toStrip(k) { const S0 = G[k]; onStrip(S0, -(S0.L / 2 - 30)); }
  const jobTime = dest => Math.round(Math.hypot(S.pos.x - dest.x, S.pos.z - dest.z) / 42 * 1.4 + 50);
  async function jobDeliver(dest, label, k = 1) {
    let left = jobTime(dest) * k * (EK() > 1 ? 1.4 : 1);
    obj(`Lleva la entrega a ${label} y aterriza ahí.`); target(stripCenter(dest), label.toUpperCase());
    await every(dt => { left -= dt; prog('QUEDAN ' + Math.max(0, Math.ceil(left)) + ' SEGUNDOS'); if (left <= 0) { jobFail('Se acabó el tiempo. Vuela directo, con el motor arriba de 80 %.'); return false; } return landedOn(dest, 2.5); });
  }
  async function jobFlete(dest, label) {
    S.load = 1; let seen = 0, t = 0;
    obj(`Lleva las cajas a ${label}. Abajo de 60 m: arriba te ve el radar.`); target(stripCenter(dest), label.toUpperCase()); setRadar(true, 'RADAR');
    await every(dt => {
      t += dt; const hot = t > 14 && !S.ground && agl() > 60; // unos segundos para despegar y bajar
      seen = G.clamp(seen + (hot ? dt / 5 / EK() : -dt / 8), 0, 1); meter(seen, hot);
      if (hot) G.say('¡Te ve el radar! Baja de 60 m', .5);
      if (seen >= 1) { jobFail('El radar te vio. Vuela pegado al suelo, abajo de 60 m.'); return false; }
      return landedOn(dest, 2.5);
    });
    setRadar(false);
  }
  async function jobFumigar() {
    G.resetFields(); const ST = G.STRIP, listo = [0, 0, 0, 0]; S.spray = 1;
    obj('Fumiga las 4 parcelas: una pasada bajita (menos de 20 m) a lo largo de las cuatro.');
    await every(() => {
      const done = G.FIELDS.map(G.fieldDone), n = done.filter(d => d >= .6).length, cur = done.findIndex(d => d < .6);
      done.forEach((d, i) => { if (d >= .6 && !listo[i]) { listo[i] = 1; G.radioBlip(); G.say(`¡PARCELA ${i + 1} LISTA!`, 1.6); } });
      if (cur < 0) return true;
      const f = G.FIELDS[cur]; target(P2(at(ST, (f.u0 + f.u1) / 2, (f.v0 + f.v1) / 2), ST.h + 8), 'PARCELA ' + (cur + 1));
      prog(`PARCELAS LISTAS ${n} DE 4`);
    });
    S.spray = 0; await landOn(ST, 'Tepalcate', 'Listo. Regresa y aterriza en Tepalcate.');
  }
  async function jobTour() {
    const xs = [-600, -800, -1000, -1200, -1400, -1600, -1800, -2000];
    const pts = xs.map(x => { const z = G.canyonZ(x); return V3(x, G.groundH(x, z) + 22, z); });
    for (let i = 0; i < pts.length; i++) {
      const r = new THREE.Mesh(new THREE.TorusGeometry(11, .38, 8, 40), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffb062').multiplyScalar(2.2), transparent: true, opacity: .9, depthWrite: false }));
      r.position.copy(pts[i]); const n = (pts[i + 1] || pts[i]).clone().sub(pts[i - 1] || pts[i]); r.lookAt(r.position.clone().add(n)); G.scene.add(r); rings.push(r);
    }
    let i = 0; obj('Paseo de turistas: pasa por los 8 aros de la Garganta, en orden.');
    await every(() => {
      if (S.pos.distanceTo(pts[i]) < 15) { rings[i].material.opacity = .15; G.radioBlip(); i++; if (i >= pts.length) return true; }
      target(pts[i], 'ARO ' + (i + 1)); prog(`ARO ${i + 1} DE ${pts.length}`);
      rings.forEach((r, k) => { r.visible = k >= i - 1 && k < i + 3; r.material.color.setHex(k === i ? 0xffffff : 0xffb062).multiplyScalar(k === i ? 2.4 : 2.2); });
    });
    prog(''); await landOn(G.STRIP, 'Tepalcate', '¡Les encantó! Regresa a Tepalcate y aterriza suavecito.');
  }

  // Motor recién arreglado que falla en el aire: regresa planeando a cualquier pista.
  async function jobMotor() {
    obj('Despega y sube a 150 m sobre el suelo para probar el motor.'); target(null);
    await every(() => { prog('ALTURA ' + Math.max(0, Math.round(agl())) + ' DE 150 M'); return !S.ground && agl() > 150; });
    S.eFail = 1; G.radioBlip(); G.say('¡EL MOTOR TOSE!', 3); prog('');
    obj('¡Falla el motor! Baja la nariz para no perder velocidad y aterriza en la pista más cercana.');
    const ks = Object.keys(STRIPK); let near = null, nd = 1e9;
    for (const k of ks) { const S0 = G[k], d = Math.hypot(S.pos.x - S0.x, S.pos.z - S0.z); if (d < nd) { nd = d; near = k; } }
    target(stripCenter(G[near]), STRIPK[near].toUpperCase());
    await every(() => ks.some(k => landedOn(G[k], 2.5)));
    S.eFail = 0;
  }
  // Claro del rancho: el lugar más plano en un anillo de 1.2–2.2 km alrededor de la Selva Muda (siempre el mismo).
  let dropSpot = null;
  function findDropSpot() {
    if (dropSpot) return dropSpot;
    const S0 = G.STRIP2; let best = null, bs = 1e9, sd = 11; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 300; i++) {
      const a = rnd() * 6.283, r = 1200 + rnd() * 1000, x = S0.x + Math.cos(a) * r, z = S0.z + Math.sin(a) * r;
      if ([[0, 0], [300, 0], [-300, 0], [0, 300], [0, -300]].some(([dx, dz]) => G.seaAt(x + dx, z + dz)) || Math.abs(z - G.riverZ(x)) < 70 || G.STRIPS.some(T0 => Math.hypot(T0.x - x, T0.z - z) < 500)) continue;
      const h = G.groundH(x, z); let sl = 0; for (const [dx, dz] of [[30, 0], [-30, 0], [0, 30], [0, -30], [60, 0], [-60, 0], [0, 60], [0, -60]]) sl += Math.abs(G.groundH(x + dx, z + dz) - h);
      if (sl < bs) { bs = sl; best = V3(x, h, z); }
    }
    return dropSpot = best;
  }
  function crateMesh() {
    const g = new THREE.Group();
    const box = new THREE.Mesh(new THREE.BoxGeometry(1.1, .8, .8), new THREE.MeshStandardMaterial({ color: '#8a6a44', roughness: .95 })); box.castShadow = true; g.add(box);
    const band = new THREE.Mesh(new THREE.BoxGeometry(1.12, .1, .82), new THREE.MeshStandardMaterial({ color: '#3b2f25', roughness: .9 })); g.add(band);
    const ch = new THREE.Group(); ch.position.y = .4; g.add(ch);
    const cv = document.createElement('canvas'); cv.width = 128; cv.height = 8; const cx = cv.getContext('2d');
    for (let i = 0; i < 8; i++) { cx.fillStyle = i % 2 ? '#e9e2d2' : '#d0612b'; cx.fillRect(i * 16, 0, 16, 8); }
    const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace;
    const canopy = new THREE.Mesh(new THREE.SphereGeometry(3, 16, 6, 0, 6.283, 0, 1.15), new THREE.MeshStandardMaterial({ map: tx, roughness: .85, side: THREE.DoubleSide }));
    canopy.position.y = 4.4; canopy.scale.y = .7; canopy.castShadow = true; ch.add(canopy);
    const lp = []; for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; lp.push(Math.cos(a) * .3, 0, Math.sin(a) * .3, Math.cos(a) * 2.75, 4.4 + Math.cos(1.15) * 3 * .7, Math.sin(a) * 2.75); }
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3));
    ch.add(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: '#cfc8b8', transparent: true, opacity: .7 })));
    ch.scale.setScalar(.05); g.userData.ch = ch; return g;
  }
  async function jobParacaidas() {
    const P = findDropSpot(), crates = []; let left = 3, landed = 0, score = 0, cool = 0, last = '';
    // marca en el suelo (una X de tela) y humo rojo que enseña el viento
    const X = new THREE.Group(); const cm = new THREE.MeshBasicMaterial({ color: new THREE.Color('#e0602c'), polygonOffset: true, polygonOffsetFactor: -2 });
    for (const r of [.785, -.785]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(18, 2.2), cm); p.rotation.set(-Math.PI / 2, 0, r); X.add(p); }
    const ring = new THREE.Mesh(new THREE.RingGeometry(11.4, 12.6, 48), new THREE.MeshBasicMaterial({ color: '#efe6d2', polygonOffset: true, polygonOffsetFactor: -2 })); ring.rotation.x = -Math.PI / 2; X.add(ring);
    X.position.copy(P).setY(P.y + .25); G.scene.add(X); jobObjs.push(X); flareAt(P.clone().add(V3(16, 0, 0)).setY(G.groundH(P.x + 16, P.z)));
    obj('Vuela al humo del rancho y suelta las 3 cajas: botón SOLTAR CAJA (o la barra espaciadora). Bajito y despacio caen más cerca. El humo te dice para dónde las lleva el viento.');
    target(P.clone().setY(P.y + 6), 'RANCHO'); DROP.on = true; DROP.req = 0;
    await every(dt => {
      cool -= dt; const btn = $('#dropBtn'), canDrop = left > 0 && !S.ground && Math.hypot(S.pos.x - P.x, S.pos.z - P.z) < 900;
      btn.classList.toggle('on', canDrop); btn.textContent = 'SOLTAR CAJA · ' + left;
      if (DROP.req && canDrop && cool < 0) {
        cool = .45; left--; DROP.req = 0; const c = crateMesh(), cp = Math.cos(S.pitch);
        c.position.copy(S.pos).add(V3(0, -.6, 0)); G.scene.add(c); jobObjs.push(c);
        crates.push({ g: c, t: 0, v: V3(-Math.sin(S.yaw) * cp * S.V + G.WIND.x, Math.sin(S.pitch) * S.V, -Math.cos(S.yaw) * cp * S.V + G.WIND.z), done: false, ph: Math.random() * 6 });
        G.radioBlip();
      }
      if (!canDrop) DROP.req = 0; // un toque durante la espera se guarda y suelta la siguiente
      for (const c of crates) {
        if (c.done) continue; c.t += dt; const open = c.t > .9, k = open ? Math.min(1, (c.t - .9) * 1.8) : 0, g = c.g;
        g.userData.ch.scale.setScalar(.05 + .95 * k);
        const kh = 1 - Math.exp(-dt * (open ? 1.3 : .12)); c.v.x += (G.WIND.x - c.v.x) * kh; c.v.z += (G.WIND.z - c.v.z) * kh;
        if (open) c.v.y += (-5.5 - c.v.y) * (1 - Math.exp(-dt * 2.2)); else c.v.y -= 9.8 * dt;
        g.position.addScaledVector(c.v, dt); g.rotation.set(Math.sin(T * 1.3 + c.ph) * .12 * k, c.ph + T * .2 * k, Math.cos(T * 1.1 + c.ph) * .1 * k);
        const wet = G.seaAt(g.position.x, g.position.z), gy = wet ? G.SEA_Y + .2 : G.groundH(g.position.x, g.position.z) + .4;
        if (g.position.y <= gy) {
          g.position.y = gy; g.rotation.set(0, c.ph, 0); g.userData.ch.visible = false; c.done = true; landed++;
          const d = wet ? 1e9 : Math.hypot(g.position.x - P.x, g.position.z - P.z), pts = d < 12 ? 1 : d < 30 ? .7 : d < 60 ? .4 : 0; score += pts;
          last = wet ? 'EN EL MAR' : Math.round(d) + ' M'; G.say(`CAJA ${landed}:  ${wet ? 'AL MAR' : Math.round(d) + ' m'}  ·  ${pts === 1 ? '¡EN EL BLANCO!' : pts >= .7 ? '¡CERCA!' : pts > 0 ? 'SE ALCANZA' : 'SE PERDIÓ'}`, 2.6);
          for (let i = 0; i < 14; i++) G.puff(g.position.x, gy - .2, g.position.z, (Math.random() - .5) * 4, .5 + Math.random(), (Math.random() - .5) * 4, 1.2);
        }
      }
      prog(`CAJAS POR SOLTAR ${left}  ·  EN EL SUELO ${landed} DE 3${last ? '  ·  ÚLTIMA A ' + last : ''}`);
      if (landed >= 3) {
        if (score <= 0) { jobFail('Ninguna caja cayó cerca. Suéltala un poquito ANTES de pasar sobre la X: la caja sigue avanzando al caer.'); return false; }
        job.got = score / 3; return true;
      }
    });
    flareAt(null);
  }
  // Un helicóptero federal te sigue: piérdelo (bajito o lejos) antes de aterrizar.
  async function jobHuida(dest, label) {
    S.load = 1; let t = 0, lost = 0, H = null, gone = false;
    obj(`Lleva la carga a ${label}. Si te sigue la patrulla, piérdela antes de aterrizar.`); target(stripCenter(dest), label.toUpperCase());
    await every(dt => {
      t += dt;
      if (!H && !S.ground && t > 10) {
        const back = V3(Math.sin(S.yaw), 0, Math.cos(S.yaw)).multiplyScalar(420); H = hunters(1, S.pos.clone().add(back).setY(S.pos.y + 70));
        setRadar(true, 'PERDIENDO AL HELICÓPTERO'); G.radioBlip(); G.say('¡UN HELICÓPTERO FEDERAL TE SIGUE!', 3);
        obj('¡Te sigue un helicóptero! Vuela bajito (menos de 40 m) o aléjate para perderlo. No aterrices con él encima.');
      }
      if (H && !gone) {
        const d = H.tick(dt, { noShoot: true }), low = agl() < 40;
        lost = low || d > 700 ? lost + dt / EK() * (EK() > 1 ? 1.6 : 1) : Math.max(0, lost - dt * .6); meter(Math.min(1, lost / 10), !low && d < 700);
        if (lost >= 10) { gone = true; setRadar(false); H.hide(); G.radioBlip(); G.say('¡LO PERDISTE!', 3); obj(`Ya no te ven. Aterriza en ${label}.`); }
        else if (landedOn(dest, 2.5)) { jobFail('Aterrizaste con el helicóptero encima. Piérdelo primero: vuela bajito o métete al cañón.'); return false; }
        return false;
      }
      return gone && landedOn(dest, 2.5);
    });
  }
  // Aterrizaje de noche: la pista solo se ve por las fogatas.
  async function jobNoche(dest, label) {
    S.load = 1; jobPreset = G.preset; G.applyPreset(G.PRESET_BY_NAME.NOCHE); G.planeLights(true);
    const spots = []; for (const u of [-.5, -.25, 0, .25, .5]) for (const sd of [-1, 1]) { const [x, z] = at(dest, u * dest.L, sd * (dest.W / 2 + 4)); spots.push([V3(x, G.groundH(x, z), z), 1.1]); }
    G.setFire(spots);
    obj(`Ya es de noche. Lleva las medicinas a ${label}: busca las fogatas y aterriza entre ellas.`); target(stripCenter(dest), label.toUpperCase());
    await every(() => landedOn(dest, 2.5));
    G.setFire([]);
  }

  /* ============================ MUNDO VIVO (solo en mundo abierto) ============================ */
  // Otras avionetas que van de pista en pista, gente en las pistas, el día que avanza y sorpresas.
  const VIDA = { on: false, planes: [], locals: [], ev: null, evT: 150 + Math.random() * 120, dayI: 0 };
  const DAY = ['MAÑANA', 'NUBLADO', 'ATARDECER', 'NOCHE'];
  function vidaBuild() {
    if (VIDA.planes.length) return;
    const route = ['STRIP', 'STRIP2', 'PLAYA', 'STRIP3'];
    [['#d8c79a', '#2f4d6b', 0], ['#e9e4d8', '#3a6b3a', 2]].forEach(([b, t, w0]) => {
      const g = G.makeRivalPlane(b, t, .5), S0 = G[route[w0]];
      VIDA.planes.push({ g, w: (w0 + 1) % 4, route, pos: V3(S0.x, S0.h + 260, S0.z), yaw: Math.random() * 6.28, roll: 0, v: 46 + Math.random() * 6 });
    });
    const fig = o => G.makeFigure(o);
    const L = (k, u, w, o, act) => VIDA.locals.push({ f: fig(o), k, u, w, act });
    L('STRIP', 30, -16, { shirt: '#3a5f86', pants: '#2c3440', hat: '#b33a2a', skin: '#a77a58' }, 'wave');                   // mecánico de gorra
    L('STRIP', 34, -18.5, { shirt: '#c9a13b', pants: '#3b4f6b', hair: '#e2c48a', skin: '#c9a080', scale: .62 }, 'run');      // niño que corre
    L('STRIP2', 28, 15, { shirt: '#6f6a4c', pants: '#4a4238', hat: '#cdb889', brim: .33, mustache: 1, skin: '#8f6448' }, 'wave');
    L('STRIP2', 32, 17.5, { shirt: '#7c4b36', pants: '#3a3430', hat: '#cdb889', brim: .3, skin: '#7f5840' }, 'idle');
    L('PLAYA', 26, -15, { shirt: '#e6ddc8', pants: '#5a6a72', hat: '#e1cf9c', brim: .36, mustache: 1, skin: '#8a5e42' }, 'wave'); // pescadores
    L('PLAYA', 30, -17, { shirt: '#4f7f8a', pants: '#3a3a3a', hat: '#e1cf9c', brim: .34, skin: '#946a4c' }, 'idle');
    for (const l of VIDA.locals) { l.f.visible = false; G.scene.add(l.f); Object.assign(l.f.userData, { wave: 0, walk: 0, talk: 0, look: null }); }
  }
  function vidaOn() {
    vidaBuild(); VIDA.on = true;
    for (const p of VIDA.planes) p.g.visible = true;
    for (const l of VIDA.locals) { const S0 = G[l.k], [x, z] = at(S0, -(S0.L / 2) + l.u, l.w); put(l.f, x, z, ...at(S0, -(S0.L / 2) + l.u + 30, 0)); l.f.userData.home = V3(x, 0, z); }
    const i = DAY.indexOf(G.preset.name); VIDA.dayI = i < 0 ? 0 : i;
  }
  function vidaOff() {
    VIDA.on = false; goldOff(); evEnd(); for (const p of VIDA.planes) p.g.visible = false; for (const l of VIDA.locals) l.f.visible = false;
  }
  function vidaTick(dt) {
    if (!VIDA.on) vidaOn();
    // avionetas: van a la siguiente pista, a 220 m sobre el cerro
    for (const p of VIDA.planes) {
      const S0 = G[p.route[p.w]], dx = S0.x - p.pos.x, dz = S0.z - p.pos.z, d = Math.hypot(dx, dz);
      if (d < 350) p.w = (p.w + 1) % p.route.length;
      const want = Math.atan2(-dx, -dz), dy = Math.atan2(Math.sin(want - p.yaw), Math.cos(want - p.yaw)), turn = G.clamp(dy, -.22, .22);
      p.yaw += turn * dt; p.roll = G.lerp(p.roll, turn * 2.4, 1 - Math.exp(-dt * 1.5));
      const fx = -Math.sin(p.yaw), fz = -Math.cos(p.yaw); p.pos.x += fx * p.v * dt; p.pos.z += fz * p.v * dt;
      const gy = Math.max(G.groundH(p.pos.x, p.pos.z), G.groundH(p.pos.x + fx * 500, p.pos.z + fz * 500), G.groundH(p.pos.x + fx * 1100, p.pos.z + fz * 1100), 0) + 220;
      const vy = G.clamp((gy - p.pos.y) * .4, -5, 9); p.pos.y += vy * dt;
      p.g.position.copy(p.pos); p.g.rotation.set(Math.atan2(vy, p.v), p.yaw, -p.roll, 'YXZ'); if (p.g.userData.prop) p.g.userData.prop.rotation.z += 50 * dt;
    }
    // gente: saluda cuando llegas, el niño corre hacia la avioneta
    for (const l of VIDA.locals) {
      const f = l.f, u = f.userData, d = Math.hypot(S.pos.x - f.position.x, S.pos.z - f.position.z), close = d < 140 && S.ground;
      f.visible = d < 1600;
      if (!f.visible) continue;
      u.wave = close && l.act !== 'idle' && l.act !== 'run' ? 1 : 0;
      if (l.act === 'run') {
        const to = close && d > 9 ? V3(S.pos.x, 0, S.pos.z) : u.home, ex = to.x - f.position.x, ez = to.z - f.position.z, e = Math.hypot(ex, ez);
        u.walk = e > 1.5 ? 1.8 : 0; u.wave = close && e <= 1.5 ? 1 : 0;
        if (e > 1.5) { const sp = Math.min(e, 3.4 * dt); f.position.x += ex / e * sp; f.position.z += ez / e * sp; f.position.y = G.groundH(f.position.x, f.position.z); f.rotation.y = Math.atan2(ex, ez); }
        else if (close) f.rotation.y = Math.atan2(S.pos.x - f.position.x, S.pos.z - f.position.z);
      } else if (close) f.rotation.y = G.lerp(f.rotation.y, Math.atan2(S.pos.x - f.position.x, S.pos.z - f.position.z), 1 - Math.exp(-dt * 3));
      u.look = close ? S.pos.clone().setY(S.pos.y + 1) : null;
      G.animFigure(f, T, dt);
    }
    // sorpresas (solo volando libre, sin trabajo)
    if (VIDA.ev) VIDA.ev.tick(dt);
    else if (!run && !S.ground && save.done >= 3) { VIDA.evT -= dt; if (VIDA.evT < 0) { VIDA.evT = 200 + Math.random() * 160; startEvent(save.done >= 6 && Math.random() < .6 ? 'patrulla' : 'tormenta'); } }
  }
  function startEvent(kind) {
    evEnd();
    if (kind === 'patrulla') {
      const back = V3(Math.sin(S.yaw), 0, Math.cos(S.yaw)).multiplyScalar(500), H = hunters(1, S.pos.clone().add(back).setY(S.pos.y + 60));
      let lost = 0, t = 0; setRadar(true, 'PERDIENDO A LA PATRULLA'); G.radioBlip();
      VIDA.ev = {
        obj: '¡Te sigue una patrulla federal! Vuela bajito (menos de 60 m) para perderla.',
        tick(dt) {
          t += dt; H.tick(dt, { noShoot: true }); lost = agl() < 60 ? lost + dt : Math.max(0, lost - dt * .5); meter(lost / 12, agl() >= 60);
          if (lost >= 12) { save.money += 4000; store(); G.say('¡LA PERDISTE!   +$4,000', 3.5); evEnd(); }
          else if (t > 90) { G.say('LA PATRULLA SE CANSÓ DE SEGUIRTE', 3); evEnd(); }
        },
        end() { setRadar(false); for (const h of H.hs) h.g.visible = false; },
      };
      G.say('¡PATRULLA!', 2.5);
    } else {
      const prev = G.preset; G.applyPreset(G.PRESET_BY_NAME.TORMENTA); S.turb = .5; let t = 0; G.radioBlip();
      VIDA.ev = {
        obj: 'Se soltó una tormenta: aguanta el viento o aterriza en una pista.',
        tick(dt) { t += dt; if (t > 110) { G.say('YA PASÓ LA TORMENTA', 3); evEnd(); } },
        end() { S.turb = 0; G.applyPreset(prev.storm ? G.PRESETS[1] : prev); },
      };
      G.say('¡SE VIENE UNA TORMENTA!', 3);
    }
    obj(VIDA.ev.obj, 'DINERO ' + pesos(save.money)); hintT = 3;
  }
  function evEnd() { if (!VIDA.ev) return; const e = VIDA.ev; VIDA.ev = null; e.end(); hintT = 0; }
  function passTime() { // al terminar un trabajo, avanza la hora del día
    VIDA.dayI = (VIDA.dayI + 1) % DAY.length; const n = DAY[VIDA.dayI];
    G.applyPreset(G.PRESET_BY_NAME[n]);
    setTimeout(() => G.say('PASA EL TIEMPO  ·  ' + n, 3), 4200);
  }

  // 20 zopilotes dorados escondidos: solo en el mundo abierto. Pasa volando a través de ellos.
  const GOLD = { list: null, grp: null, n: 0 };
  function goldBuild() {
    if (GOLD.list) return;
    let sd = 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    const gh = (x, z) => G.groundH(x, z), P = [];
    const add = (x, z, y, where) => P.push({ x, z, y: Math.max(y, gh(x, z) + 14), where });
    for (const x of [-1500, -2100, -2650, -3200, -3750]) { const z = G.canyonZ(x); add(x, z, gh(x, z) + 22, 'cañón'); }          // Garganta del Diablo, bien abajo
    for (const x of [600, -900, -3500]) { const z = G.riverZ(x); add(x, z, gh(x, z) + 12, 'río'); }                             // pegados al río
    const peaks = []; for (let i = 0; i < 400; i++) { const x = (rnd() - .5) * 9000, z = (rnd() - .5) * 9000; if (G.seaAt(x, z)) continue; peaks.push([x, z, gh(x, z)]); }
    peaks.sort((a, b) => b[2] - a[2]); let np = 0;
    for (const [x, z, h] of peaks) { if (np >= 5) break; if (P.some(p => Math.hypot(p.x - x, p.z - z) < 1500)) continue; add(x, z, h + 35, 'cumbre'); np++; } // cumbres
    for (const z of [-1800, 300, 2300]) { const x = G.coastX(z) - 160; add(x, z, G.SEA_Y + 18, 'mar'); }                       // sobre el mar
    if (G.FARO.pos) add(G.FARO.pos.x, G.FARO.pos.z, G.FARO.pos.y + 30, 'faro');
    for (const S0 of [G.STRIP3, G.STRIP2]) { const [x, z] = G.stripAt(S0, S0.L / 2 + 260, 0); add(x, z, gh(x, z) + 30, 'pista'); }
    while (P.length < 20) { const x = (rnd() - .5) * 8000, z = (rnd() - .5) * 8000; if (!G.seaAt(x, z)) add(x, z, gh(x, z) + 60, 'sierra'); }
    P.length = 20;
    const gold = new THREE.MeshStandardMaterial({ color: '#e0a92c', metalness: 1, roughness: .22, emissive: '#7a5210', emissiveIntensity: .7 });
    const glowC = document.createElement('canvas'); glowC.width = glowC.height = 64; const gx = glowC.getContext('2d'), gr = gx.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,214,110,.9)'); gr.addColorStop(.35, 'rgba(255,190,60,.35)'); gr.addColorStop(1, 'rgba(255,170,40,0)'); gx.fillStyle = gr; gx.fillRect(0, 0, 64, 64);
    const glowM = new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(glowC), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true });
    const body = new THREE.CapsuleGeometry(.3, 1.2, 4, 8).rotateX(Math.PI / 2), head = new THREE.SphereGeometry(.24, 8, 6);
    const ws = new THREE.Shape(); ws.moveTo(0, -.45); ws.lineTo(1.4, -.6); ws.lineTo(2.9, -.35); ws.lineTo(3.5, .05); ws.lineTo(3.1, .2); ws.lineTo(2.8, .1); ws.lineTo(2.6, .32); ws.lineTo(2.3, .2); ws.lineTo(2.0, .4); ws.lineTo(1.2, .5); ws.lineTo(0, .45); ws.closePath();
    const wingG = new THREE.ExtrudeGeometry(ws, { depth: .06, bevelEnabled: false }).rotateX(Math.PI / 2);
    const ts = new THREE.Shape(); ts.moveTo(-.15, 0); ts.lineTo(-.55, 1.05); ts.lineTo(.55, 1.05); ts.lineTo(.15, 0); ts.closePath(); const tailG = new THREE.ExtrudeGeometry(ts, { depth: .05, bevelEnabled: false }).rotateX(Math.PI / 2);
    GOLD.grp = new THREE.Group(); GOLD.grp.visible = false; G.scene.add(GOLD.grp);
    GOLD.list = P.map((p, i) => {
      const g = new THREE.Group(); g.position.set(p.x, p.y, p.z);
      const b = new THREE.Group(); b.scale.setScalar(2.6); g.add(b);
      b.add(new THREE.Mesh(body, gold)); const hd = new THREE.Mesh(head, gold); hd.position.set(0, .12, -.95); b.add(hd);
      const wl = new THREE.Group(), wr = new THREE.Group(); for (const [w, s] of [[wl, -1], [wr, 1]]) { const m = new THREE.Mesh(wingG, gold); m.scale.x = s; w.add(m); w.position.set(s * .2, .1, -.1); b.add(w); }
      const tl = new THREE.Mesh(tailG, gold); tl.position.set(0, .05, .55); b.add(tl);
      const sp = new THREE.Sprite(glowM); sp.scale.setScalar(18); g.add(sp);
      GOLD.grp.add(g); return { i, p, g, b, wl, wr, sp, got: false };
    });
  }
  function goldSync() { const got = save.gold || []; for (const o of GOLD.list) { o.got = got.includes(o.i); o.g.visible = !o.got; } GOLD.n = got.length; }
  function goldTick(dt) {
    goldBuild(); if (!GOLD.grp.visible) { GOLD.grp.visible = true; goldSync(); }
    const t = performance.now() / 1000, S = G.S, near = [];
    for (const o of GOLD.list) {
      if (o.got) continue;
      const d = S.pos.distanceTo(o.g.position);
      if (d < 1500) near.push(o.g.position);
      if (d > 4000) { o.b.visible = false; continue; } o.b.visible = true;
      o.b.rotation.y = t * .8 + o.i; o.g.position.y = o.p.y + Math.sin(t * 1.3 + o.i) * 1.5; const fl = Math.sin(t * 5 + o.i) * .45; o.wl.rotation.z = -fl; o.wr.rotation.z = fl;
      o.sp.scale.setScalar(16 + Math.min(d, 2500) * .02);
      if (d < 30 && !S.crashed) goldGet(o);
    }
    G.mapGold = near;
  }
  function goldGet(o) {
    o.got = true; o.g.visible = false; save.gold = save.gold || []; if (!save.gold.includes(o.i)) save.gold.push(o.i); GOLD.n = save.gold.length;
    for (let k = 0; k < 40; k++) G.puff(o.g.position.x, o.g.position.y, o.g.position.z, (Math.random() - .5) * 18, (Math.random() - .5) * 18, (Math.random() - .5) * 18, 1.6, new THREE.Color('#ffd36a'));
    G.radioBlip();
    if (GOLD.n >= 20) {
      save.money += 50000; if (!UPS.own.includes('dorada')) UPS.own.push('dorada'); store();
      G.say('¡LOS 20 ZOPILOTES DORADOS!   +$50,000  ·  PINTURA DORADA GRATIS EN EL HANGAR', 6);
    } else { save.money += 1000; store(); G.say(`ZOPILOTE DORADO ${GOLD.n} DE 20   +$1,000`, 3.5); } G.buzz([15, 30, 15, 30, 40]);
  }
  function goldOff() { if (GOLD.grp) GOLD.grp.visible = false; G.mapGold = null; }

  // Estrellas al aterrizar: en mundo abierto pagan bono
  G.HOOK.land = n => {
    if (!G.free || n < 2) return;
    const bono = n === 3 ? 2000 : 800; save.money += bono; store();
    G.say(`BONO DE ATERRIZAJE   +${pesos(bono)}`, 3);
  };
  // Para pruebas automáticas.
  // Premio por vuelo rasante (main.js lo mide). Solo da dinero volando libre; el récord se guarda siempre.
  G.HOOK.skim = (t, pay, can) => {
    const rec = t > (save.bestSkim || 0) + .05 && t >= 5; if (rec) save.bestSkim = Math.round(t * 10) / 10;
    if (G.free) save.money += pay; if (G.free || rec) store();
    return rec;
  };
  $('#dropBtn').onclick = e => { e.stopPropagation(); if (DROP.on) DROP.req = 1; };
  addEventListener('keydown', e => { if (DROP.on && (e.code === 'Space' || e.code === 'KeyB')) DROP.req = 1; });
  $('#jobBtn').onclick = () => { if (G.free && !run && jobAt) jobsPanel(); };
  applyUpgrades(); cloudInit();
  window.__H = { DROP, get jobObjs() { return jobObjs; }, complete: (c, sk) => complete(c, sk), GOLD, goldTick, VIDA, startEvent, evEnd, fail, get current() { return current; }, MUS, setClose: v => closeOn = v, begin: id => begin(CHAPTERS.find(c => c.id === id)), save, chapters, JOBS, beginJob, hangar, get job() { return job; }, get run() { return run; }, get rings() { return rings; }, VO, cam, F };
}
