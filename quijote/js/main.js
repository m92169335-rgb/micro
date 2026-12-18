// Interfaz, guardado y el "director" que corre cada aventura.
import * as THREE from './three.module.min.js';
import { loadImages, buildMaterials, audioInit, setSound, setMood, SFX, voice, windSet, AU, R, rnd, clamp, reseed, M, cloth, paint } from './lib.js';
import * as W from './world.js';
import { E, init, start, step, clearWorld, setEnv, place, actor, mount, dismount, walkTo, wait, sec, untilTick, setCam, fadeTo, clickable, unclick, dust, stars, draw } from './engine.js';
import { STORY, ACTS, ENDINGS } from './story.js';

const $ = id => document.getElementById(id);
const Q = new URLSearchParams(location.search);
const AUTO = Q.has('auto'), PICK = Q.get('pick'), TOUCH = matchMedia('(pointer:coarse)').matches, FAST = Q.has('rapido') || AUTO;
const show = (el, on = true) => (typeof el === 'string' ? $(el) : el).classList.toggle('hidden', !on);

/* ---------- guardado ---------- */
const KEY = 'quijote-gigantes-v1';
let SAVE = load();
// el número de la siguiente aventura se calcula por nombre, así las partidas guardadas siguen bien aunque se agreguen aventuras
if (SAVE) { let n = 0; STORY.forEach((st, i) => { if (SAVE.done?.[st.id]) n = i + 1; }); SAVE.next = n; SAVE.pages = SAVE.pages || {}; SAVE.jars = SAVE.jars || {}; }
function load() { try { return JSON.parse(localStorage.getItem(KEY)) || null; } catch { return null; } }
function blank() { return { done: {}, pages: {}, jars: {}, next: 0, started: true }; }
function persist() { try { localStorage.setItem(KEY, JSON.stringify(SAVE)); } catch {} }
const totals = () => { let v = 0, s = 0; for (const k in SAVE?.jars || {}) { v += SAVE.jars[k].v; s += SAVE.jars[k].s; } return { v, s }; };
const pagesN = () => Object.keys(SAVE?.pages || {}).length;

/* ---------- HUD ---------- */
let runJar = { v: 0, s: 0 };
function hud() {
  const t = totals(), id = CUR?.id, base = { v: t.v - (SAVE.jars[id]?.v || 0), s: t.s - (SAVE.jars[id]?.s || 0) };
  const v = base.v + runJar.v, s = base.s + runJar.s, max = 30;
  $('jarVf').setAttribute('y', 58 - 44 * clamp(v / max, 0, 1)); $('jarVf').setAttribute('height', 44 * clamp(v / max, 0, 1));
  $('jarSf').setAttribute('y', 58 - 44 * clamp(s / max, 0, 1)); $('jarSf').setAttribute('height', 44 * clamp(s / max, 0, 1));
  $('jarVn').textContent = v; $('jarSn').textContent = s;
  $('pagesN').textContent = `${pagesN()}/${STORY.length}`;
}
function toast(html, ms = 2200) {
  const t = $('toast'); t.innerHTML = html; show(t); t.style.opacity = 1;
  clearTimeout(toast.h); toast.h = setTimeout(() => { t.style.opacity = 0; setTimeout(() => show(t, false), 400); }, ms);
}
const PAGE_SVG = '<svg viewBox="0 0 18 22"><path d="M1 1h11l5 5v15H1z" fill="#efe2c4" stroke="#8a6a3a"/><path d="M4 8h9M4 11h9M4 14h7" stroke="#8a6a3a"/></svg>';

/* ---------- entrada ---------- */
const input = { dir: 0, eye: false, adv: null };
function setEye(on) {
  if (!E.eyes.enabled) on = false;
  input.eye = on; E.eyes.target = on ? 1 : 0; $('eyeB').classList.toggle('on', on);
}
$('eyeB').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); audioInit(); try { $('eyeB').setPointerCapture(e.pointerId); } catch {} setEye(true); });
for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) $('eyeB').addEventListener(ev, e => { e.stopPropagation(); setEye(false); });
$('eyeB').addEventListener('contextmenu', e => e.preventDefault());
const pad = (id, d) => {
  const b = $(id);
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); audioInit(); try { b.setPointerCapture(e.pointerId); } catch {} input.dir = d; b.classList.add('on'); });
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(ev, () => { if (input.dir === d) input.dir = 0; b.classList.remove('on'); });
};
pad('wL', -1); pad('wR', 1);
addEventListener('keydown', e => {
  if (e.repeat && e.code !== 'ArrowLeft' && e.code !== 'ArrowRight') return;
  if (e.code === 'Space') { e.preventDefault(); if (E.eyes.enabled) setEye(true); else advance(); }
  if (e.code === 'ArrowRight' || e.code === 'KeyD') input.dir = 1;
  if (e.code === 'ArrowLeft' || e.code === 'KeyA') input.dir = -1;
  if (e.code === 'Enter' || e.code === 'NumpadEnter') { e.preventDefault(); advance(); }
  if (e.code === 'Escape') togglePause();
  if (/^Digit[1-4]$/.test(e.code)) keyChoice(+e.code.slice(5) - 1);
});
addEventListener('keyup', e => {
  if (e.code === 'Space') setEye(false);
  if ((e.code === 'ArrowRight' || e.code === 'KeyD') && input.dir === 1) input.dir = 0;
  if ((e.code === 'ArrowLeft' || e.code === 'KeyA') && input.dir === -1) input.dir = 0;
});
$('gl').addEventListener('pointerdown', () => { audioInit(); advance(); });
$('dlg').addEventListener('pointerdown', e => { e.stopPropagation(); audioInit(); advance(); });
$('narr').addEventListener('pointerdown', () => advance());
function advance() { const f = input.adv; if (f) f(); }
let keyChoice = () => {};

/* ---------- diálogo ---------- */
const VOICE = { 'Don Quijote': 150, Sancho: 210, Narrador: 170 };
let typing = null;
function say(who, text, o = {}) {
  const A = who && who.P ? who : null, name = A ? A.name : who;
  show('dlg'); $('dlgN').textContent = name || ''; $('dlgN').style.display = name ? '' : 'none';
  const words = text.split(' '); let i = 0;
  $('dlgT').innerHTML = ''; show('dlgMore', false);
  const pitch = A?.pitch ?? VOICE[name] ?? 180;
  return new Promise(ok => {
    const finish = () => { $('dlgT').innerHTML = fmt(text); i = words.length; show('dlgMore'); if (A) A.P.speak = 0; };
    let done = false;
    const end = () => { if (done) return; done = true; input.adv = null; E.tickFns = E.tickFns.filter(f => f !== typer); show('dlg', o.keep); if (A) A.P.speak = 0; ok(); };
    const typer = () => {
      if (i < words.length) {
        $('dlgT').innerHTML = fmt(words.slice(0, ++i).join(' '));
        if (A) A.P.speak = 3;
        if (i % 1 === 0) voice(pitch, 0, words[i - 1]);
        if (i >= words.length) finish();
        return false;
      }
      if (AUTO && E.tick - tStart > 6) { end(); return true; }
      return false;
    };
    const tStart = E.tick + words.length;
    E.tickFns.push(typer);
    input.adv = () => { if (i < words.length) finish(); else end(); };
  });
}
const fmt = t => t.replace(/\*(.+?)\*/g, '<i>$1</i>');
function narr(text, secs = 3.5) {
  const n = $('narr'); n.innerHTML = fmt(text); n.style.opacity = 1;
  return new Promise(ok => {
    let done = false;
    const end = () => { if (done) return; done = true; input.adv = null; n.style.opacity = 0; ok(); };
    input.adv = end;
    wait(sec(AUTO ? .5 : secs)).then(end);
  });
}
function choose(opts) {
  const c = $('choices'); c.innerHTML = '';
  return new Promise(ok => {
    goal('Decide <b>qué hacer</b>');
    const pickI = i => { keyChoice = () => {}; show(c, false); goal(null); SFX.click(); ok(i); };
    opts.forEach((o, i) => {
      const b = document.createElement('button'); b.className = 'paper';
      const ic = o.k === 'v' ? '⚔' : o.k === 's' ? '☂' : '•';
      b.innerHTML = `<span class="ic ${o.k || 'n'}">${o.icon || ic}</span><span>${o.t}${o.sub ? `<small>${o.sub}</small>` : ''}</span>`;
      b.addEventListener('pointerdown', e => e.stopPropagation());
      b.addEventListener('click', e => { e.stopPropagation(); pickI(i); });
      c.appendChild(b);
    });
    const d = $('dlg'); const dr = d && !d.classList.contains('hidden') ? d.getBoundingClientRect() : null;
    c.style.bottom = dr && dr.height ? (innerHeight - dr.top + 10) + 'px' : '';
    show(c);
    keyChoice = i => { if (i < opts.length) pickI(i); };
    if (AUTO) setTimeout(() => pickI(PICK != null ? +PICK % opts.length : Math.floor(Math.random() * opts.length)), 60);
  });
}
function jar(k, n = 1) {
  runJar[k] += n; hud(); for (let i = 0; i < n; i++) setTimeout(() => SFX.coin(i), i * 120);
  const el = $(k === 'v' ? 'jarV' : 'jarS'); el.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.25)' }, { transform: 'scale(1)' }], { duration: 500 });
}

/* ---------- el botón de ojos ---------- */
const ICONS = {
  sancho: '<path d="M6 26c0-9 9-16 20-16s20 7 20 16" fill="#5a4636"/><ellipse cx="26" cy="27" rx="24" ry="5" fill="#4a3b2c"/><circle cx="26" cy="9" r="3" fill="#4a3b2c"/><circle cx="18" cy="34" r="2.4" fill="#2a1a10"/><circle cx="34" cy="34" r="2.4" fill="#2a1a10"/>',
  detras: '<path d="M2 4h48v4H2z" fill="#8e2b20"/><path d="M4 8c6 10 6 22 2 30h14C14 28 12 16 18 8z" fill="#c8372d"/><path d="M48 8c-6 10-6 22-2 30H32c6-10 8-22 2-30z" fill="#c8372d"/><circle cx="26" cy="24" r="7" fill="#fff" stroke="#2a1a10" stroke-width="2"/><circle cx="26" cy="24" r="3" fill="#2a1a10"/>',
};
function eyes(on, mode = 'sancho') {
  E.eyes.enabled = on; show('eyeB', on); $('dlg').classList.toggle('withEye', on);
  $('eyeIc').innerHTML = ICONS[mode]; $('eyeL').textContent = mode === 'sancho' ? 'Ojos de Sancho' : 'Mirar detrás';
  $('eyeB').setAttribute('aria-label', mode === 'sancho' ? 'Mantén presionado para ver como Sancho' : 'Mantén presionado para mirar detrás del truco');
  if (!on) setEye(false);
}
// espera a que el jugador mire con los ojos de Sancho un ratito
async function look(prompt = 'Mantén presionado el sombrero de Sancho', need = 10) {
  eyes(true, E.eyesMode || 'sancho'); $('eyeB').classList.add('nudge'); goal(E.eyesMode === 'detras' ? 'Descubre <b>el truco</b>' : 'Descubre <b>qué es de verdad</b>');
  const n = $('narr'); n.innerHTML = prompt; n.style.opacity = 1;
  let held = 0, t0 = E.tick;
  await untilTick(() => {
    if (AUTO) { E.eyes.target = (E.tick - t0) < 14 ? 1 : 0; }
    if (E.eyes.v === 1) held++;
    return held >= need && E.eyes.v < 1 || (AUTO && E.tick - t0 > 20);
  });
  $('eyeB').classList.remove('nudge'); n.style.opacity = 0; goal(null);
  if (AUTO) E.eyes.target = 0;
}

/* ---------- minijuegos ---------- */
// barra de tiempo: tocar cuando la marca pasa por lo dorado
function timing({ title = '¡A la carga! Toca cuando la marca esté en lo dorado', tries = 3, speed = 1, zone = .18 } = {}) {
  const m = $('mini'); show(m);
  m.innerHTML = `<div id="miniT">${title}</div><div id="bar"><div class="zone"></div><div class="mark"></div></div><div id="miniTries"></div><div id="miniHint">Toca la pantalla o presiona Enter</div>`;
  const z = m.querySelector('.zone'), mk = m.querySelector('.mark');
  const zx = R(.35, .75 - zone); z.style.left = zx * 100 + '%'; z.style.width = zone * 100 + '%';
  let p = 0, d = 1, best = 0, n = 0;
  const tr = () => { m.querySelector('#miniTries').innerHTML = Array.from({ length: tries }, (_, i) => i < n ? (i < hits.length && hits[i] ? '★' : '·') : '○').join(' '); };
  const hits = []; tr();
  return new Promise(ok => {
    let raf, last = performance.now();
    const loop = t => { const dt = (t - last) / 1000; last = t; p += d * dt * .9 * speed; if (p > 1) { p = 1; d = -1; } if (p < 0) { p = 0; d = 1; } mk.style.left = p * 100 + '%'; raf = requestAnimationFrame(loop); };
    raf = requestAnimationFrame(loop);
    const hit = () => {
      const c = zx + zone / 2, dist = Math.abs(p - c) / (zone / 2), sc = clamp(1.25 - dist, 0, 1);
      hits.push(sc > .25); best = Math.max(best, sc); n++; tr();
      sc > .25 ? SFX.clang() : SFX.thud();
      if (sc > .6 || n >= tries) { cancelAnimationFrame(raf); input.adv = null; setTimeout(() => { show(m, false); ok(best); }, 500); }
    };
    input.adv = hit;
    if (AUTO) { const a = () => { if (n < tries && input.adv === hit) { hit(); setTimeout(a, 120); } }; setTimeout(a, 200); }
  });
}
// mantener presionado sin soltar
function holdGame({ title, secs = 4, label = 'Mantén presionado' } = {}) {
  const m = $('mini'); show(m);
  m.innerHTML = `<div id="miniT">${title}</div><div id="bar"><div class="zone" style="left:0;width:0"></div></div><div id="miniHint">${label} (la pantalla o la barra espaciadora)</div>`;
  const z = m.querySelector('.zone');
  let held = false, prog = 0, slips = 0;
  const down = e => { if (e && e.target.closest && e.target.closest('button')) return; held = true; };
  const up = () => { if (held && prog < 1) slips++; held = false; };
  const kd = e => { if (e.code === 'Space') { e.preventDefault(); e.stopImmediatePropagation(); held = true; } };
  const ku = e => { if (e.code === 'Space') { e.stopImmediatePropagation(); up(); } };
  addEventListener('pointerdown', down, true); addEventListener('pointerup', up, true); addEventListener('keydown', kd, true); addEventListener('keyup', ku, true);
  return new Promise(ok => {
    const fn = () => {
      if (AUTO) held = true;
      prog = clamp(prog + (held ? 1 / (secs * 12) : -.02), 0, 1); z.style.width = prog * 100 + '%';
      if (prog >= 1) {
        removeEventListener('pointerdown', down, true); removeEventListener('pointerup', up, true); removeEventListener('keydown', kd, true); removeEventListener('keyup', ku, true);
        setTimeout(() => { show(m, false); ok(slips); }, 300); return true;
      }
    };
    E.tickFns.push(fn);
  });
}
// varias opciones con respuesta buena
function quiz(title, opts, good = -1) {
  const m = $('mini'); show(m);
  m.innerHTML = `<div id="miniT">${title}</div><div class="opts"></div>`;
  const box = m.querySelector('.opts');
  return new Promise(ok => {
    const btns = opts.map((t, i) => {
      const b = document.createElement('button'); b.innerHTML = `${i + 1}. ${t}`;
      b.addEventListener('pointerdown', e => e.stopPropagation());
      b.addEventListener('click', e => { e.stopPropagation(); pickI(i); }); box.appendChild(b); return b;
    });
    let done = false;
    const pickI = i => {
      if (done) return; done = true; keyChoice = () => {};
      if (good >= 0) { btns[good].classList.add('good'); if (i !== good) btns[i].classList.add('bad'); i === good ? SFX.win() : SFX.thud(); } else SFX.click();
      setTimeout(() => { show(m, false); ok(i); }, good >= 0 ? 1100 : 300);
    };
    keyChoice = i => { if (i < opts.length) pickI(i); };
    if (AUTO) setTimeout(() => pickI(Math.floor(rnd() * opts.length)), 80);
  });
}
// mantener la aguja al centro con ← → (Clavileño)
function balance({ title, secs = 10 } = {}) {
  const m = $('mini'); show(m);
  m.innerHTML = `<div id="miniT">${title}</div><div id="bar"><div class="zone" style="left:38%;width:24%"></div><div class="mark" style="left:50%"></div></div><div id="miniHint">Usa ◂ ▸ (o las flechas ← →) para no caerte</div>`;
  const mk = m.querySelector('.mark'); show('walkPad');
  let p = .5, v = 0, t = 0, good = 0;
  return new Promise(ok => {
    const fn = () => {
      t++; v += R(-.012, .012) + (p - .5) * .02; if (AUTO) input.dir = p > .5 ? -1 : 1;
      v -= input.dir * .012; v *= .92; p = clamp(p + v, 0, 1); mk.style.left = p * 100 + '%';
      if (Math.abs(p - .5) < .12) good++;
      E.balanceP = p;
      if (t >= secs * 12) { show(m, false); show('walkPad', false); input.dir = 0; ok(good / t); return true; }
    };
    E.tickFns.push(fn);
  });
}
// tocar cosas que aparecen en la maqueta
function tapGame({ title, items, secs = 8 }) {
  const m = $('mini'); show(m);
  m.innerHTML = `<div id="miniT">${title}</div><div id="miniHint"><span id="tapN">0</span> de ${items.length}</div>`;
  let got = 0;
  return new Promise(ok => {
    items.forEach(it => clickable(it.obj, () => { if (it.got) return; it.got = true; got++; $('tapN').textContent = got; it.onGet && it.onGet(); unclick(it.obj); SFX.pop(); }, it.r || .45));
    const t0 = E.tick;
    const fn = () => {
      if (AUTO && (E.tick - t0) % 6 === 0) { const it = items.find(i => !i.got); if (it) { it.got = true; got++; it.onGet && it.onGet(); unclick(it.obj); } }
      if (got >= items.length || E.tick - t0 > secs * 12) { items.forEach(i => unclick(i.obj)); show(m, false); ok(got); return true; }
    };
    E.tickFns.push(fn);
  });
}

/* ---------- caminar: el jugador lleva a Quijote ---------- */
function walkSection(A, toX, hint = TOUCH ? 'Mantén presionado ▸ para avanzar' : 'Avanza con la flecha →') {
  show('dlg', false); goal('Sigue el camino: <b>busca la aventura</b>'); show('walkPad', TOUCH); const n = $('narr'); n.innerHTML = hint; n.style.opacity = 1;
  const who = A.mount || A;
  return untilTick(() => {
    const d = AUTO ? 1 : input.dir;
    if (d) { const nx = clamp(who.x + d * .14, who.minX ?? -999, toX); if (nx !== who.x) { who.target = nx; who.facing = d; } n.style.opacity = 0; }
    else { who.target = null; who.P.walking = false; }
    const cp = G._companion; if (cp && cp !== who) { const want = who.x - 1.5; if (Math.abs(cp.x - want) > .25) { cp.target = want; cp.speed = .16; } }
    setCam(who.x + 1.4, E.cam.ty, E.cam.tw, E.cam.th);
    if (who.x >= toX - .01) { goal(null); who.target = null; who.P.walking = false; show('walkPad', false); input.dir = 0; n.style.opacity = 0; return true; }
  });
}

/* ---------- objetivo en pantalla ---------- */
const GOAL_SVG = '<svg viewBox="0 0 20 20"><circle cx="10" cy="10" r="8" fill="none" stroke="#ffd27a" stroke-width="2"/><circle cx="10" cy="10" r="4" fill="none" stroke="#ffd27a" stroke-width="2"/><circle cx="10" cy="10" r="1.4" fill="#ffd27a"/></svg>';
function goal(html) {
  const g = $('goal'); if (!html) return show(g, false);
  const was = !g.classList.contains('hidden') && g.innerHTML;
  g.innerHTML = GOAL_SVG + `<span>${html}</span>`; show(g);
  if (was !== g.innerHTML) g.animate([{ transform: 'translateX(-50%) scale(1.15)' }, { transform: 'translateX(-50%) scale(1)' }], { duration: 350 });
}
// caminar libre por la maqueta y recoger cosas marcadas con una flecha dorada
function explore(A, items, { hint, minX = -999, maxX = 999, camK = .6 } = {}) {
  show('dlg', false); show('walkPad', TOUCH); const n = $('narr'); const sp0 = A.speed; A.speed = .16;
  n.innerHTML = hint || (TOUCH ? 'Camina con ◂ ▸ hasta las flechas doradas' : 'Camina con las flechas ← → hasta las flechas doradas'); n.style.opacity = 1;
  const marks = items.map(it => { const m = W.marker(); place(m, it.x, it.z ?? A.z, { y: it.my ?? 2.2, boil: false }); return m; });
  let left = items.length;
  return untilTick(() => {
    let d = input.dir;
    if (AUTO) { const nx = items.find(i => !i.got); d = nx ? (Math.sign(nx.x - A.x) || 1) : 0; }
    if (d) { const nx = clamp(A.x + d * .14, minX, maxX); if (nx !== A.x) { A.target = nx; A.facing = d; } }
    else { A.target = null; A.P.walking = false; }
    marks.forEach((m, i) => { m.position.y = (items[i].my ?? 2.2) + Math.abs(Math.sin(E.tick * .5)) * .12; m.rotation.y = E.tick * .3; });
    for (const [i, it] of items.entries()) if (!it.got && Math.abs(A.x - it.x) < .45) { it.got = true; left--; marks[i].visible = false; SFX.coin(items.length - left); n.style.opacity = 0; it.onGet && it.onGet(); }
    setCam(A.x * camK, E.cam.ty, E.cam.tw, E.cam.th);
    if (!left) { A.speed = sp0; A.target = null; A.P.walking = false; show('walkPad', false); input.dir = 0; n.style.opacity = 0; marks.forEach(m => m.removeFromParent()); return true; }
  });
}

/* ---------- páginas perdidas ---------- */
function page(x, z = .8, view = 'both', y = 0) {
  if (!CUR || SAVE.pages[CUR.id]) return null;
  const p = W.page();
  let obj = p;
  if (view !== 'both') { const empty = new THREE.Group(); obj = view === 'q' ? W.dual(p, empty) : W.dual(empty, p); }
  place(obj, x, z, { y, boil: false });
  p.userData.sheet = p.userData.sheet || p.children[0];
  const id = CUR.id;
  clickable(p, () => {
    if (SAVE.pages[id]) return; SAVE.pages[id] = 1; persist(); SFX.page(); unclick(p); p.visible = false; hud();
    toast(`${PAGE_SVG} ¡Encontraste una página perdida! (${pagesN()}/${STORY.length})`);
  }, .55);
  return p;
}

/* ---------- personajes de siempre ---------- */
const STATE = { bacia: false };
function quijote(x = 0, z = 0, f = 1, o = {}) {
  const P = W.person({ s: 1.04, w: .74, headH: 1.32, headW: .8, nose: 1.6, noseW: .8, noseDown: true, beard: '#c9c1b4', beardL: 1.7, beardN: 12, mustache: '#c9c1b4', armor: o.armor !== false, hat: o.hat ?? (STATE.bacia ? 'bacia' : 'helmet'), bottom: '#6b5440', item: o.item ?? 'lance', browAng: .3, browUp: .01, top: o.top || '#8a6d4b', smile: .4 });
  const A = actor(P, x, z, f); A.name = 'Don Quijote'; A.pitch = 150; P.sfx = () => SFX.step();
  return A;
}
function sancho(x = 0, z = 0, f = 1, o = {}) {
  const P = W.person({ s: .8, w: 1.5, belly: true, headW: 1.05, headH: 1.02, headS: 1.08, nose: .7, noseW: 1.5, cheeks: true, beard: '#3a2a20', beardL: .55, beardN: 9, top: '#b98a52', bottom: '#6b4a2f', sash: '#a33a2a', hat: o.hat ?? 'beret', hatColor: '#4a3b2c', smile: .9, eyeGap: 1.1, browAng: -.1, ...o });
  const A = actor(P, x, z, f); A.name = 'Sancho'; A.pitch = 215; P.sfx = () => SFX.step();
  return A;
}
function rocinante(x = 0, z = 0, f = 1) { const P = W.horse({ thin: true, color: '#d8cfc0', mane: '#9a8f80', legL: 1.1, saddle: '#7a2e22' }); const A = actor(P, x, z, f); A.name = 'Rocinante'; A.speed = .1; P.sfx = () => SFX.hoof(.18); return A; }
function rucio(x = 0, z = 0, f = 1) { const P = W.horse({ donkey: true, color: '#8f8a84', s: .78, legL: .85, mane: '#3a3330', saddle: '#6b4a2f', muzzle: '#d8d0c6' }); const A = actor(P, x, z, f); A.name = 'El Rucio'; A.speed = .1; P.sfx = () => SFX.hoof(.12); return A; }
function npc(name, o, x = 0, z = 0, f = -1) { const A = actor(W.person(o), x, z, f); A.name = name; A.pitch = o.pitch ?? R(150, 260); A.P.sfx = () => SFX.step(); return A; }

/* ---------- animaciones comunes ---------- */
const P = (A, name, extra) => { for (const p of (A.P.kind === 'twin' ? A.P.parts : [A.P])) if (p.kind === 'person') { W.pose(p, { ...W.POSE.stand, ...(p.riding ? W.POSE.ride : {}), ...(W.POSE[name] || {}), ...(extra || {}) }); if (p.lance) p.lance.rotation.x = name === 'charge' ? Math.PI / 2 + 1.5 : Math.PI / 2; } };
// muñeco doble: uno para los ojos de Quijote y otro para los de Sancho
function twin(name, oq, os, x = 0, z = 0, f = -1, mk = W.person) {
  const a = mk(oq), b = mk(os), g = W.dual(a.root, b.root);
  const A = actor({ kind: 'twin', root: g, parts: [a, b], speak: 0 }, x, z, f); A.name = name; A.pitch = oq.pitch ?? R(150, 260);
  E.duals.push(g); a.sfx = () => SFX.step(); return A;
}
async function hop(A, h = .4, n = 6) { for (let i = 0; i <= n; i++) { A.extra.y = Math.sin(i / n * Math.PI) * h; A.y = A.extra.y; await wait(1); } A.y = 0; A.extra.y = 0; }
// por los aires y al suelo (los molinos, los pastores…)
async function tumble(A, dx = 2, h = 2.2, n = 14) {
  const x0 = A.x;
  for (let i = 0; i <= n; i++) { const t = i / n; A.x = x0 + dx * t; A.y = Math.sin(t * Math.PI) * h; A.P.root.rotation.z = 0; A.P.body.rotation.x = t * Math.PI * 2 * Math.sign(dx); await wait(1); }
  A.P.body.rotation.x = 0; A.y = 0; laydown(A); dust(A.x, .1, A.z, 8); SFX.thud();
}
function laydown(A, on = true) { const ps = A.P.kind === 'twin' ? A.P.parts : [A.P]; for (const p of ps) { p.lyingDown = on; p.body.rotation.x = on ? -Math.PI / 2 : 0; p.body.position.y = on ? .16 : 0; } }
async function shake(A, n = 6) { for (let i = 0; i < n; i++) { A.extra.rz = (i % 2 ? .1 : -.1); await wait(1); } A.extra.rz = 0; }
const spin = (obj, v, axis = 'z') => { const s = { obj, v, axis }; E.spinners.push(s); return s; };

/* ---------- director ---------- */
let CUR = null, RUN = 0;
const G = {
  E, W, THREE, STATE, R, rnd, SFX, setMood, windSet, M, cloth, paint, actor, M, cloth, paint, actor,
  scene(env = 'campo', cam = [0, 1.4, 9]) { G._companion = null; clearWorld(); setEnv(env); setCam(cam[0], cam[1], cam[2], cam[3] ?? 2.6, true); E.eyesMode = CUR?.act === 3 ? 'detras' : 'sancho'; eyes(false); },
  prop: (o, x, z, opt) => place(o, x, z, opt), dual: (q, s, x, z, opt) => place(W.dual(q, s), x, z, opt),
  quijote, sancho, rocinante, rucio, npc, twin, mount, dismount,
  walk: walkTo, wait: s => wait(sec(s)), ticks: wait, cam: (x, y, w, h) => setCam(x, y ?? E.cam.ty, w ?? E.cam.tw, h ?? E.cam.th), camSnap: (x, y, w, h) => setCam(x, y ?? E.cam.ty, w ?? E.cam.tw, h ?? E.cam.th, true),
  say, narr, choose, jar, look, eyes, timing, holdGame, quiz, balance, tapGame, walkSection, page, goal, explore, TOUCH,
  pose: P, hop, tumble, laydown, shake, spin, dust, stars, clickable, unclick,
  env: setEnv, fade: fadeTo, light: k => { E.lightK = k; E.lightDirty = true; },
  eyesTo: v => { E.eyes.target = v; return untilTick(() => E.eyes.v === v); },
  toast,
};

async function play(i) {
  const run = ++RUN; CUR = STORY[i]; runJar = { v: 0, s: 0 };
  ['title', 'map', 'pause', 'end'].forEach(s => show(s, false));
  hideAll(); show('hud'); hud();
  // tarjeta de acto al entrar a su primera aventura
  const first = STORY.findIndex(s => s.act === CUR.act) === i;
  E.fade = 0; E.fadeTarget = 0;
  // una sola tarjeta: al empezar un acto, el acto y el capítulo juntos
  if (first) await card(`${ACTS[CUR.act - 1].k} · Capítulo ${i + 1}`, CUR.title, ACTS[CUR.act - 1].s, 3.6);
  else await card(`Capítulo ${i + 1}`, CUR.title, CUR.sub, 2.4);
  reseed(1000 + i * 31);
  setMood(CUR.mood || 'q'); windSet(CUR.wind ?? .05);
  try {
    G.scene();
    const p = CUR.run(G);
    fadeTo(1);
    await p;
  } catch (err) { if (run !== RUN) return; console.error(err); throw err; }
  if (run !== RUN) return;
  hideAll(); await fadeTo(0);
  SAVE.jars[CUR.id] = { ...runJar }; SAVE.done[CUR.id] = 1; SAVE.next = Math.max(SAVE.next, i + 1); persist();
  if (CUR.ending) return ending();
  openMap(i + 1);
}
function hideAll() { ['dlg', 'choices', 'mini', 'walkPad', 'goal'].forEach(s => show(s, false)); eyes(false); $('narr').style.opacity = 0; input.adv = null; keyChoice = () => {}; }
function card(k, t, s, secs = 3.2) {
  $('cardK').textContent = k; $('cardT').textContent = t; $('cardS').textContent = s || '';
  const c = $('card'); show(c); c.style.opacity = 1; SFX.page();
  return new Promise(ok => {
    let done = false;
    const end = () => { if (done) return; done = true; c.removeEventListener('pointerdown', end); input.adv = null; c.style.opacity = 0; setTimeout(() => { show(c, false); ok(); }, 450); };
    c.addEventListener('pointerdown', end); input.adv = end;
    setTimeout(end, AUTO ? 100 : secs * 1000);
  });
}
function ending() {
  const t = totals(); let k = Math.abs(t.v - t.s) <= 2 ? 'tie' : t.v > t.s ? 'v' : 's';
  const en = ENDINGS[k];
  return G.scene('campo'), Promise.resolve(STORY.find(s => s.ending).final(G, k)).then(async () => {
    hideAll(); await fadeTo(0);
    $('endH').textContent = en.t; $('endT').textContent = en.s;
    $('endStats').textContent = `Valentía ${t.v} · Sensatez ${t.s} · Páginas ${pagesN()} de ${STORY.length}`;
    show('hud', false); show('end');
  });
}

/* ---------- mapa de La Mancha ---------- */
let mapSel = 0;
function openMap(sel = SAVE.next) {
  RUN++; hideAll(); show('hud', false); show('map');
  mapSel = clamp(sel, 0, STORY.length - 1);
  drawMap(); nodes();
}
function nodes() {
  const box = $('mapNodes'); box.innerHTML = '';
  STORY.forEach((s, i) => {
    const b = document.createElement('button');
    const st = SAVE.done[s.id] ? 'done' : i <= SAVE.next ? 'next' : 'locked';
    b.className = `node ${st}${i === mapSel ? ' sel' : ''}`; b.textContent = i + 1;
    b.style.left = s.map[0] * 100 + '%'; b.style.top = s.map[1] * 100 + '%';
    b.setAttribute('aria-label', `${i + 1}. ${s.title}`);
    if (SAVE.pages[s.id]) b.insertAdjacentHTML('beforeend', `<span class="pgk">${PAGE_SVG}</span>`);
    if (st !== 'locked') b.onclick = () => { mapSel = i; nodes(); };
    box.appendChild(b);
  });
  const s = STORY[mapSel]; show('mapInfo');
  $('mapInfo').classList.toggle('left', s.map[0] > .5);
  $('miT').textContent = `${mapSel + 1}. ${s.title}`; $('miS').textContent = s.sub;
  $('miGo').textContent = SAVE.done[s.id] ? 'Jugar otra vez' : 'Jugar';
}
$('miGo').onclick = () => { audioInit(); play(mapSel); };
$('mapBack').onclick = () => { show('map', false); openTitle(); };
function drawMap() {
  const c = $('mapC'), r = c.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1);
  c.width = r.width * d; c.height = r.height * d; const x = c.getContext('2d'), w = c.width, h = c.height;
  x.clearRect(0, 0, w, h); x.save(); x.scale(1, 1);
  reseed(42);
  // sierras
  x.strokeStyle = 'rgba(90,60,30,.55)'; x.lineWidth = 1.5 * d;
  const sierra = (cx, cy, n, s) => { for (let i = 0; i < n; i++) { const px = cx + i * s * 1.1, py = cy + Math.sin(i) * s * .3; x.beginPath(); x.moveTo(px - s, py); x.lineTo(px, py - s * 1.2); x.lineTo(px + s, py); x.stroke(); x.beginPath(); x.moveTo(px, py - s * 1.2); x.lineTo(px + s * .3, py - s * .2); x.stroke(); } };
  sierra(w * .48, h * .62, 6, 16 * d); sierra(w * .08, h * .3, 4, 12 * d); sierra(w * .74, h * .18, 5, 12 * d);
  // río
  x.strokeStyle = 'rgba(61,108,158,.5)'; x.lineWidth = 3 * d; x.beginPath(); x.moveTo(w * .02, h * .82); x.bezierCurveTo(w * .3, h * .7, w * .5, h * .95, w * .98, h * .78); x.stroke();
  // mar
  x.fillStyle = 'rgba(61,108,158,.18)'; x.beginPath(); x.moveTo(w, h * .2); x.bezierCurveTo(w * .93, h * .35, w * .97, h * .5, w * .92, h * .62); x.lineTo(w, h * .66); x.fill();
  x.fillStyle = 'rgba(61,108,158,.7)'; x.font = `italic ${15 * d}px 'IM Fell English',Georgia`; x.fillText('Mar', w * .94, h * .45);
  // camino
  x.strokeStyle = 'rgba(142,43,32,.6)'; x.setLineDash([6 * d, 6 * d]); x.lineWidth = 2.2 * d; x.beginPath();
  STORY.forEach((s, i) => { const px = s.map[0] * w, py = s.map[1] * h; i ? x.lineTo(px, py) : x.moveTo(px, py); }); x.stroke(); x.setLineDash([]);
  // nombres
  x.fillStyle = 'rgba(42,26,16,.75)'; x.font = `italic ${14 * d}px 'IM Fell English',Georgia`;
  [['Un lugar de La Mancha', .07, .9], ['Campo de Montiel', .3, .45], ['Sierra Morena', .47, .72], ['El Toboso', .44, .12], ['Barcelona', .9, .66]].forEach(([t, a, b]) => x.fillText(t, a * w, b * h));
  // rosa de los vientos
  const cx = w * .9, cy = h * .86, rr = 26 * d; x.strokeStyle = 'rgba(90,60,30,.6)'; x.lineWidth = 1.2 * d;
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, l = i % 2 ? rr * .55 : rr; x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + Math.sin(a) * l, cy - Math.cos(a) * l); x.stroke(); }
  x.font = `${13 * d}px 'IM Fell English SC',Georgia`; x.fillText('N', cx - 4 * d, cy - rr - 4 * d);
  x.restore();
}
addEventListener('resize', () => { if (!$('map').classList.contains('hidden')) drawMap(); });

/* ---------- portada y pausa ---------- */
function openTitle() {
  RUN++; hideAll(); show('hud', false); ['map', 'pause', 'end'].forEach(s => show(s, false));
  show('title'); show('bCont', !!SAVE && SAVE.next > 0 && SAVE.next < STORY.length);
  titleScene();
}
function fieldBg() { place(W.mountain(16, 2.6, '#a3865e'), -4, -9, { boil: false }); place(W.mountain(14, 1.8, '#8f7450'), 8, -8, { boil: false }); }
function titleScene() {
  CUR = null; G.scene('campo', [0, 1.6, 10]); fieldBg();
  const m = W.windmill(); place(m, 2.6, -2.4); spin(m.userData.spin, .05);
  const m2 = W.windmill(); place(m2, -3.2, -4.5, { s: .8 }); spin(m2.userData.spin, .04);
  const q = quijote(-.6, .6, 1); const r = rocinante(-.6, .6, 1); mount(q, r); P(q, 'lance');
  const s = sancho(-2.1, .9, 1); const d = rucio(-2.1, .9, 1); mount(s, d);
  for (let i = 0; i < 4; i++) place(W.cloud(R(.8, 1.3)), -6 + i * 4, -6, { y: R(4, 5.5) });
  place(W.olive(), 5, -1.5); place(W.bush(), -4, .5); place(W.rock(), 3.6, 1);
  E.fadeTarget = 1;
}
$('bNew').onclick = () => { audioInit(); SAVE = blank(); STATE.bacia = false; persist(); play(0); };
$('bCont').onclick = () => { audioInit(); openMap(SAVE.next); };
$('bMap').onclick = () => { audioInit(); if (!SAVE) { SAVE = blank(); persist(); } openMap(SAVE.next); };
function togglePause() {
  if (!CUR || !$('title').classList.contains('hidden') || !$('map').classList.contains('hidden')) return;
  const p = $('pause'), on = p.classList.contains('hidden'); show(p, on); E.paused = on;
}
$('pauseB').onclick = e => { e.stopPropagation(); togglePause(); };
$('pauseB').addEventListener('pointerdown', e => e.stopPropagation());
$('pRes').onclick = () => togglePause();
$('pRestart').onclick = () => { show('pause', false); E.paused = false; play(STORY.indexOf(CUR)); };
$('pMap').onclick = () => { show('pause', false); E.paused = false; openMap(STORY.indexOf(CUR)); };
$('pSnd').onclick = () => { setSound(!AU.on); $('pSnd').textContent = `Sonido: ${AU.on ? 'sí' : 'no'}`; };
$('eMap').onclick = () => openMap(STORY.length - 1);
$('eTitle').onclick = () => openTitle();
document.addEventListener('visibilitychange', () => { if (document.hidden && CUR && $('pause').classList.contains('hidden') && $('title').classList.contains('hidden')) togglePause(); });

/* ---------- arranque ---------- */
function rotHint() { const p = innerHeight > innerWidth * 1.1; show('rot', p); }
addEventListener('resize', rotHint);
(async () => {
  await loadImages({ madera: 'tex/madera.jpg', rough_linen: 'tex/rough_linen.jpg', white_plaster_rough_01: 'tex/white_plaster_rough_01.jpg', metal_plate: 'tex/metal_plate.jpg', dirt: 'tex/dirt.jpg' });
  buildMaterials();
  init($('gl'), { shots: Q.has('shot') });
  if (STATE && SAVE?.done?.yelmo) STATE.bacia = true;
  if (FAST) E.speed = 4;
  if (Q.has('manual')) E.manual = true;
  start();
  $('load').style.opacity = 0; setTimeout(() => show('load', false), 600);
  rotHint(); setTimeout(() => show('rot', false), 6000);
  if (!SAVE) SAVE = null;
  const a = Q.get('a');
  if (a != null) { SAVE = SAVE || blank(); const i = isNaN(+a) ? STORY.findIndex(s => s.id === a) : +a; SAVE.next = Math.max(SAVE.next, i); if (i >= STORY.findIndex(s => s.id === 'yelmo') + 1) STATE.bacia = true; play(i); }
  else openTitle();
})();
// para pruebas automáticas
window.__q = { E, step, G, STORY, get SAVE() { return SAVE; }, play, openMap, openTitle, draw, input, CUR: () => CUR };
