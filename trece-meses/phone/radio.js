'use strict';
const $ = id => document.getElementById(id), root = document.documentElement;
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('tm.' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('tm.' + k, JSON.stringify(v)); } catch {} } };
let code = location.hash.slice(1); if (code) history.replaceState(null, '', location.pathname);
let token = store.get('token', null), cfg = store.get('cfg', { sens: 1, inv: false, zurdo: false });

/* ---------- sonido: todo sale de la bocina del teléfono ---------- */
let ac, noise, hiss;
function audioOn() {
  if (navigator.audioSession) try { navigator.audioSession.type = 'playback'; } catch {}
  ac ||= new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' }); ac.resume();
  if (noise) return;
  noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noise.getChannelData(0); let l = 0;
  for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; l += (w - l) * .35; d[i] = l * (1 + (Math.random() < .0006 ? 3 : 0)); }
  const src = ac.createBufferSource(), bp = ac.createBiquadFilter(); hiss = ac.createGain(); src.buffer = noise; src.loop = true;
  bp.type = 'bandpass'; bp.frequency.value = 1900; bp.Q.value = .6; hiss.gain.value = 0; src.connect(bp).connect(hiss).connect(ac.destination); src.start();
}
const setHiss = (v, t = .08) => hiss && hiss.gain.setTargetAtTime(v, ac.currentTime, t);
function click(f, v, len) {
  if (!ac) return; if (ac.state !== 'running') ac.resume();
  const t = ac.currentTime, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = 1.2;
  g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + len); s.connect(b).connect(g).connect(ac.destination); s.start(t, Math.random()); s.stop(t + len);
  const o = ac.createOscillator(), h = ac.createGain(); o.frequency.setValueAtTime(f * .16, t); o.frequency.exponentialRampToValueAtTime(f * .06, t + len); h.gain.setValueAtTime(v * .8, t); h.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(h).connect(ac.destination); o.start(t); o.stop(t + len);
}
const down = () => click(1500, 1.6, .05), up = () => click(2400, .7, .03);

/* ---------- conexión ---------- */
let ws, online = false, on = false, dead = false, heard = 0, retry, offset = 0, samples = [], pending = [], seq = store.get('seq', 0);
const now = () => performance.now(), pcTime = t => Math.round((t + offset) * 10) / 10;
const tx = m => { if (ws && ws.readyState === 1) ws.send(JSON.stringify(m)); };
function connect() {
  clearTimeout(retry); if (dead || document.hidden) return;
  if (ws) { ws.onclose = null; ws.close(); }
  heard = now(); const w = ws = new WebSocket(`ws://${location.host}/ws`);
  w.onopen = () => tx(token ? { t: 'hola', token, code } : { t: 'hola', code });
  w.onclose = () => { if (w === ws) { offline(); retry = setTimeout(connect, 350); } };
  w.onmessage = e => { heard = now(); receive(JSON.parse(e.data)); };
}
function receive(m) {
  if (m.t === 'q') {
    const t = now(), rtt = t - m.a; samples.push({ rtt, off: m.b - (m.a + rtt / 2), t }); samples = samples.filter(s => t - s.t < 15000);
    offset = samples.reduce((a, b) => b.rtt < a.rtt ? b : a).off;   // el viaje más rápido da el reloj más exacto
    if (samples.length % 10 === 0) { const r = samples.slice(-30).map(s => s.rtt).sort((a, b) => a - b); tx({ t: 'r', rtt: r[r.length >> 1] }); }
  } else if (m.t === 'ok') {
    token = m.token; store.set('token', token); online = true; samples = []; seq = Math.max(seq, m.last);
    for (let i = 0; i < 6; i++) setTimeout(ping, i * 25);
    pending = pending.filter(b => b.id > m.last); pending.forEach(tx); sendCfg(); $('perdido').hidden = true; setHiss(on ? .012 : 0); $('estado').textContent = 'conectado'; dirty = true;
  } else if (m.t === 'a') pending = pending.filter(b => b.id !== m.id);
  else if (m.t === 'ui') ui(m);
  else if (m.t === 'no') {
    if (m.why !== 'busy' && token && code) { token = null; store.set('token', null); return; }       // sesión vieja: probar con el código nuevo
    if (m.why === 'busy' && token) { token = null; store.set('token', null); }
    dead = true; offline(); $('porque').textContent = m.why === 'busy' ? 'Otro teléfono ya tiene este radio. En la PC elige "Código nuevo" y escanéalo.' : 'Este código ya no sirve. Escanea el que sale ahora en la PC.'; $('perdido').hidden = false;
  }
}
function offline() { online = false; releaseAll(); if (on) { $('perdido').hidden = false; setHiss(.16, .02); } $('estado').textContent = 'sin señal'; $('avisoInicio').textContent = 'Buscando a la PC…'; }
const ping = () => tx({ t: 'p', a: now() });
function button(b, d, e) { const m = { t: 'b', id: ++seq, b, d, at: pcTime(stamp(e)) }; store.set('seq', seq); if (!online) return; pending.push(m); tx(m); }
const sendCfg = () => tx({ t: 'c', sens: cfg.sens, inv: cfg.inv });
function ui(m) {
  if ('quien' in m) $('quien').textContent = m.quien;
  if ('contexto' in m) { $('contexto').hidden = !m.contexto; if (m.contexto) $('contexto').firstElementChild.textContent = m.contexto; else if (held.contexto) letGo('contexto'); }
  if ('pausa' in m) $('pausa').textContent = m.pausa ? 'SEGUIR' : 'PAUSA';
  if ('lat' in m && online) $('estado').textContent = m.lat ? `señal ${m.lat <= 50 ? 'clara' : m.lat <= 90 ? 'regular' : 'débil'} · ${m.lat} ms` : 'conectado';
}

/* ---------- controles: solo se manda la posición más nueva ---------- */
const R = 56, DEAD = .09, NAMES = { gatillo: 'fire', contexto: 'context', pausa: 'pause' };
const sticks = { m: { el: $('aroL'), v: [0, 0], id: null }, l: { el: $('aroR'), v: [0, 0], id: null } }, held = {}, touches = new Map();
let dirty = false, stampAt = 0, real = false, lastSent = 0;
const stamp = e => { const t = now(), s = e && e.timeStamp; return s > t - 500 && s <= t + 1 ? s : t; };
function flush() {
  const t = now(); if (!online || !(dirty || t - lastSent > 90) || ws.bufferedAmount > 0) return;    // si la red va atrasada no se forma cola
  tx({ t: 's', m: sticks.m.v, l: sticks.l.v, at: pcTime(real ? stampAt : t), c: real ? 1 : 0 }); dirty = real = false; lastSent = t;
}
function rest() {
  const w = innerWidth, h = innerHeight, side = cfg.zurdo ? 1 : 0, put = (s, x) => { if (s.id === null) { s.el.style.transform = `translate(${x}px,${h - 104}px)`; s.el.classList.remove('on'); s.el.firstElementChild.style.transform = ''; } };
  put(sticks.m, side ? w - w * .17 : w * .17); put(sticks.l, side ? w - w * .68 : w * .68);
}
function moveStick(s, x, y) {
  let dx = (x - s.x) / R, dy = (y - s.y) / R, d = Math.hypot(dx, dy);
  if (d > 1.35) { const k = (d - 1.35) * R / d; s.x += dx * k; s.y += dy * k; if (!s.hidden) s.el.style.transform = `translate(${s.x}px,${s.y}px)`; }   // la base sigue al pulgar
  const q = d < DEAD ? 0 : Math.min(1, (d - DEAD) / (1 - DEAD)) / d; s.v = [+(dx * q).toFixed(3), +(dy * q).toFixed(3)];
  const c = Math.min(1, 1 / (d || 1)) * R * .62; if (!s.hidden) s.el.firstElementChild.style.transform = `translate(${dx * c}px,${dy * c}px)`; dirty = true;
}
function grab(s, id, x, y, hidden) { Object.assign(s, { id, x, y, hidden }); if (!hidden) { s.el.style.transform = `translate(${x}px,${y}px)`; s.el.classList.add('on'); } }
function drop(s) { s.id = null; s.v = [0, 0]; dirty = true; rest(); }
function letGo(n, e) { if (!held[n]) return; held[n] = false; $(n).classList.remove('on'); up(); button(NAMES[n], 0, e); }
function releaseAll() { for (const s of Object.values(sticks)) drop(s); for (const n in held) { held[n] = false; $(n).classList.remove('on'); } touches.clear(); }
const pad = $('radio');
pad.addEventListener('touchstart', e => {
  e.preventDefault(); if (!on || !online) return; stampAt = stamp(e); real = true;
  for (const t of e.changedTouches) {
    const b = t.target.closest('button');
    if (b && b.id === 'ajustar') { down(); $('ajustes').hidden = false; releaseAll(); continue; }
    if (b) {
      held[b.id] = true; b.classList.add('on'); down(); button(NAMES[b.id], 1, e); const s = sticks.l;
      if (b.id === 'gatillo' && s.id === null) { grab(s, t.identifier, t.clientX, t.clientY, true); touches.set(t.identifier, { b: b.id, s }); }   // disparar y apuntar con el mismo pulgar
      else touches.set(t.identifier, { b: b.id }); continue;
    }
    const left = t.clientX < innerWidth / 2, s = left !== cfg.zurdo ? sticks.m : sticks.l;
    if (s.id !== null) { if (!s.hidden) continue; for (const q of touches.values()) if (q.s === s) q.s = null; drop(s); }
    grab(s, t.identifier, t.clientX, t.clientY, false); touches.set(t.identifier, { s });
  }
  flush();
}, { passive: false });
pad.addEventListener('touchmove', e => {
  e.preventDefault(); stampAt = stamp(e); for (const t of e.changedTouches) { const q = touches.get(t.identifier); if (q && q.s) { real = true; moveStick(q.s, t.clientX, t.clientY); } } flush();
}, { passive: false });
const end = e => {
  e.preventDefault(); stampAt = stamp(e); for (const t of e.changedTouches) { const q = touches.get(t.identifier); if (!q) continue; touches.delete(t.identifier); if (q.b) letGo(q.b, e); if (q.s) { real = true; drop(q.s); } } flush();
};
pad.addEventListener('touchend', end, { passive: false }); pad.addEventListener('touchcancel', end, { passive: false });
for (const n of ['gesturestart', 'dblclick', 'contextmenu', 'selectstart']) document.addEventListener(n, e => e.preventDefault(), { passive: false });
document.addEventListener('touchmove', e => { if (e.target.type !== 'range') e.preventDefault(); }, { passive: false });

/* ---------- encendido, pantalla despierta y ajustes ---------- */
let lock;
async function stayAwake() {
  if (navigator.wakeLock) try { lock = await navigator.wakeLock.request('screen'); return; } catch {}
  $('despierto').play().catch(() => {});          // sin https Safari no da el permiso oficial: un video mudo lo suple
}
$('encender').addEventListener('click', () => {
  audioOn(); down(); stayAwake(); on = true; $('inicio').hidden = true;
  setHiss(.22, .01); setTimeout(() => { if (online) setHiss(.012, .25); }, 450); if (!online && !dead) $('perdido').hidden = false;
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { tx({ t: 'adios' }); releaseAll(); setHiss(0, .01); }
  else { samples = []; if (on) { audioOn(); stayAwake(); } connect(); }
});
addEventListener('pagehide', () => tx({ t: 'adios' }));
function applyCfg() { root.classList.toggle('zurdo', cfg.zurdo); $('sens').value = cfg.sens; $('sensV').textContent = Number(cfg.sens).toFixed(1); $('inv').checked = cfg.inv; $('zurdo').checked = cfg.zurdo; rest(); }
$('sens').oninput = e => { cfg.sens = +e.target.value; saveCfg(); }; $('inv').onchange = e => { cfg.inv = e.target.checked; down(); saveCfg(); }; $('zurdo').onchange = e => { cfg.zurdo = e.target.checked; down(); saveCfg(); };
function saveCfg() { store.set('cfg', cfg); applyCfg(); sendCfg(); }
$('listo').addEventListener('click', () => { down(); $('ajustes').hidden = true; });
addEventListener('resize', () => { releaseAll(); rest(); });
setInterval(flush, 8); setInterval(() => { if (online) ping(); }, 120);
setInterval(() => { if (!dead && !document.hidden && ws && now() - heard > 1500) { offline(); connect(); } }, 250);
applyCfg(); connect();
