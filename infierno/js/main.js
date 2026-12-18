// Núcleo del juego: jugador, cámara, golpe de luz, vida, pantallas y paso entre zonas.
import { THREE, renderer, camera, toon, glow, ringTex, Particles, input, readInput, consumePresses, setupTouch, sfx, clamp, damp, angLerp, rand, IS_MOBILE } from './engine.js';
import { makeDante, makeVirgil } from './actors.js';
import { ZONES } from './zones.js';

const $ = (id) => document.getElementById(id);
const store = { get(k) { try { return store.get(k); } catch (e) { return null; } }, set(k, v) { try { store.set(k, v); } catch (e) {} } };
const params = new URLSearchParams(location.search);
const SPEED = params.has('rapido') ? 3 : 1;

const scene = new THREE.Scene();
document.getElementById('game').appendChild(renderer.domElement);

// Luz principal con sombras (cada zona cambia su color y fuerza)
const sun = new THREE.DirectionalLight(0xffffff, 1);
sun.castShadow = true;
sun.shadow.mapSize.set(IS_MOBILE ? 1024 : 2048, IS_MOBILE ? 1024 : 2048);
Object.assign(sun.shadow.camera, { left: -22, right: 22, top: 22, bottom: -22, near: 1, far: 90 });
sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.03;
scene.add(sun, sun.target);
const hemi = new THREE.HemisphereLight(0xffffff, 0x222222, 0.5); scene.add(hemi);

// ---------- Estado global ----------
const G = {
  THREE, scene, camera, sun, hemi, sfx, input,
  time: 0, zoneIndex: 0, zone: null, root: null, paused: true, started: false,
  timers: [], cam: { dist: 11, height: 12.5, override: null, shake: 0, look: new THREE.Vector3(), pos: new THREE.Vector3() },
  stats: { start: 0, hurts: 0 },
};
window.__g = G;

// Partículas compartidas
G.sparks = new Particles(scene, { max: 700, size: 0.32, color: 0xffcf70, drag: 1.5 });
G.embers = new Particles(scene, { max: 900, size: 0.22, color: 0xff7a2a, drag: 0.3 });
G.smoke = new Particles(scene, { max: 300, size: 1.6, color: 0x40303a, additive: false, drag: 1, opacity: 0.55 });

// ---------- Jugador ----------
const P = {
  obj: new THREE.Group(), pivot: new THREE.Group(), model: makeDante(),
  pos: new THREE.Vector3(), vel: new THREE.Vector3(), y: 0, vy: 0, facing: Math.PI, grounded: true,
  hearts: 5, max: 5, inv: 0, rollT: 0, rollCd: 0, rollDir: new THREE.Vector3(), blastCd: 0, hasLamp: false,
  lock: false, safe: new THREE.Vector3(), stepT: 0, walk: 0, knock: new THREE.Vector3(), dead: false, gliding: false,
};
P.pivot.position.y = 0.8; P.model.position.y = -0.8; P.pivot.add(P.model); P.obj.add(P.pivot);
const lampLight = new THREE.PointLight(0xffb05a, 0, 16, 1.3); lampLight.position.set(0.5, 2.6, 1.6); lampLight.castShadow = false; P.obj.add(lampLight);
const blobShadow = new THREE.Mesh(new THREE.CircleGeometry(0.55, 16), new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0.35, depthWrite: false }));
blobShadow.rotation.x = -Math.PI / 2; scene.add(blobShadow);
scene.add(P.obj);
G.player = P;

// Virgilio acompaña flotando
const virgil = makeVirgil(); virgil.visible = false; scene.add(virgil);
G.virgil = { obj: virgil, follow: false, pos: new THREE.Vector3(), t: 0 };

// Anillo del golpe de luz
const ring = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: ringTex, color: 0xffd27a, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
ring.rotation.x = -Math.PI / 2; ring.visible = false; scene.add(ring);
let ringT = 9;
const BLAST_R = 5.5;

// ---------- Ayudas para guiones ----------
G.wait = (s) => new Promise((res) => G.timers.push({ t: G.time + s, res }));
G.until = (fn) => new Promise((res) => G.timers.push({ fn, res }));
let sayTimer = 0;
G.say = (who, text, dur = 3.2) => {
  const el = $('say'); const col = { Virgilio: '#9cc4ff', Dante: '#ff8a8a', Caronte: '#ff9a50', Minos: '#ff6a6a', Francesca: '#ffa6d6', '': '#e8dcc8' }[who] ?? '#e8dcc8';
  el.innerHTML = (who ? `<b style="color:${col}">${who}</b>` : '') + `<span>${text}</span>`;
  el.classList.add('on'); sayTimer = dur;
  return G.wait(dur * 0.85);
};
G.goal = (text) => { const el = $('goal'); if (!text) { el.classList.remove('on'); return; } el.textContent = text; el.classList.remove('on'); void el.offsetWidth; el.classList.add('on'); };
G.card = async (small, big) => {
  const el = $('card'); el.querySelector('small').textContent = small; el.querySelector('h2').textContent = big;
  el.classList.add('on'); await G.wait(2.8); el.classList.remove('on');
};
G.fade = (to, dur = 0.7) => { const el = $('fade'); el.style.transition = `opacity ${dur}s`; el.style.opacity = to; return new Promise((r) => setTimeout(r, dur * 1000 / SPEED + 30)); };
G.shake = (a) => { G.cam.shake = Math.max(G.cam.shake, a); };
G.flash = (color = '#fff', a = 0.6) => { const el = $('flash'); el.style.background = color; el.style.transition = 'none'; el.style.opacity = a; void el.offsetWidth; el.style.transition = 'opacity .6s'; el.style.opacity = 0; };
G.giveLamp = () => { P.hasLamp = true; P.model.userData.lamp.visible = true; lampLight.intensity = 22; $('btnLight').classList.add('show'); updateHearts(); };
G.setPlayer = (x, z, face = Math.PI, y = 0) => { P.pos.set(x, 0, z); P.y = y; P.vy = 0; P.facing = face; P.safe.set(x, y, z); P.vel.set(0, 0, 0); P.obj.position.set(x, y, z); };
G.heal = (n = 99) => { P.hearts = Math.min(P.max, P.hearts + n); updateHearts(); };

function updateHearts() {
  const el = $('hearts'); let h = '';
  for (let i = 0; i < P.max; i++) h += `<i class="${i < P.hearts ? 'full' : ''}"></i>`;
  el.innerHTML = h;
}

// ---------- Daño ----------
G.hurt = (fx, fz, dmg = 1, force = 9) => {
  if (P.inv > 0 || P.rollT > 0 || P.dead || P.lock) return false;
  P.hearts -= dmg; P.inv = 1.3; G.stats.hurts++;
  const d = new THREE.Vector3(P.pos.x - fx, 0, P.pos.z - fz); if (d.lengthSq() < 0.001) d.set(0, 0, 1); d.normalize();
  P.knock.copy(d).multiplyScalar(force);
  sfx.hurt(); G.shake(0.5); G.flash('#b0102a', 0.45); updateHearts();
  G.sparks.burst(P.pos.x, P.y + 1, P.pos.z, 18, 5, 0.5, 0xff4040);
  if (P.hearts <= 0) die();
  return true;
};
async function die() {
  P.dead = true; P.lock = true;
  G.goal('');
  await G.fade(1, 0.9);
  G.heal(); P.dead = false; P.inv = 2;
  const cp = G.zone.checkpoint ? G.zone.checkpoint(G) : null;
  if (cp) G.setPlayer(cp.x, cp.z, cp.face ?? Math.PI, cp.y ?? 0);
  G.zone.onRespawn?.(G);
  P.lock = false;
  await G.fade(0, 0.9);
}
G.fallOut = async () => {
  if (P.dead) return; P.dead = true; P.lock = true;
  await G.fade(1, 0.4);
  P.hearts -= 1; G.stats.hurts++; sfx.hurt(); updateHearts();
  if (P.hearts <= 0) { G.heal(); const cp = G.zone.checkpoint?.(G); if (cp) P.safe.set(cp.x, cp.y ?? 0, cp.z); }
  G.setPlayer(P.safe.x, P.safe.z, P.facing, P.safe.y); P.inv = 1.5;
  P.dead = false; P.lock = false;
  await G.fade(0, 0.5);
};

// ---------- Golpe de luz ----------
G.blast = () => {
  P.blastCd = 0.65; ringT = 0; ring.visible = true;
  sfx.blast(); G.shake(0.18);
  lampLight.intensity = 70;
  const c = P.pos;
  G.sparks.burst(c.x, P.y + 1.2, c.z, 60, 9, 0.7, 0xffd890, 1);
  for (let i = 0; i < 40; i++) { const a = (i / 40) * Math.PI * 2; G.sparks.emit(c.x + Math.cos(a) * 0.5, P.y + 0.3, c.z + Math.sin(a) * 0.5, Math.cos(a) * 11, 0.5, Math.sin(a) * 11, 0.45, 0xfff0c0); }
  const swing = P.model.userData.armR; swing.rotation.x = -2.2;
  G.zone?.onBlast?.(new THREE.Vector3(c.x, P.y, c.z), BLAST_R, G);
};

// ---------- Movimiento y física ----------
const tmp = new THREE.Vector3();
function collide(nx, nz) {
  const Z = G.zone; const r = 0.42;
  for (const c of Z.colliders) {
    if (c.off) continue;
    if (c.r !== undefined) {
      const dx = nx - c.x, dz = nz - c.z, d = Math.hypot(dx, dz), m = c.r + r;
      if (d < m && d > 0.0001) { nx = c.x + (dx / d) * m; nz = c.z + (dz / d) * m; }
    } else {
      const x0 = c.x0 - r, x1 = c.x1 + r, z0 = c.z0 - r, z1 = c.z1 + r;
      if (nx > x0 && nx < x1 && nz > z0 && nz < z1) {
        const dl = nx - x0, dr = x1 - nx, dt = nz - z0, db = z1 - nz, m = Math.min(dl, dr, dt, db);
        if (m === dl) nx = x0; else if (m === dr) nx = x1; else if (m === dt) nz = z0; else nz = z1;
      }
    }
  }
  return [nx, nz];
}
function updatePlayer(dt) {
  const Z = G.zone;
  if (P.scripted) {
    P.obj.position.set(P.pos.x, P.y, P.pos.z); P.obj.rotation.y = P.facing;
    if (P.pose) applyPose(); blobShadow.visible = false; return;
  }
  P.inv = Math.max(0, P.inv - dt); P.rollCd = Math.max(0, P.rollCd - dt); P.blastCd = Math.max(0, P.blastCd - dt);
  const ctrl = !P.lock && !P.dead;
  let ix = ctrl ? input.x : 0, iz = ctrl ? input.z : 0;
  const mag = Math.hypot(ix, iz);

  // rodar
  if (ctrl && input.rollPressed && P.rollCd <= 0 && P.rollT <= 0) {
    P.rollT = 0.42; P.rollCd = 0.75;
    if (mag > 0.1) P.rollDir.set(ix / mag, 0, iz / mag); else P.rollDir.set(Math.sin(P.facing), 0, Math.cos(P.facing));
    P.facing = Math.atan2(P.rollDir.x, P.rollDir.z); sfx.roll();
    G.smoke.burst(P.pos.x, P.y + 0.2, P.pos.z, 5, 1.5, 0.6, 0x3a3030);
  }
  // luz
  if (ctrl && input.lightPressed && P.hasLamp && P.blastCd <= 0) G.blast();

  let speed = 6.4; const target = tmp.set(0, 0, 0);
  if (P.rollT > 0) { P.rollT -= dt; target.copy(P.rollDir).multiplyScalar(13); }
  else if (mag > 0.05) { target.set(ix, 0, iz).multiplyScalar(speed); P.facing = angLerp(P.facing, Math.atan2(ix, iz), 1 - Math.exp(-14 * dt)); }
  const k = P.rollT > 0 ? 30 : (P.grounded ? 14 : 5);
  P.vel.x = damp(P.vel.x, target.x, k, dt); P.vel.z = damp(P.vel.z, target.z, k, dt);
  // fuerzas externas (viento, empujones)
  const ext = Z.force ? Z.force(P, G) : null;
  let vx = P.vel.x + P.knock.x + (ext ? ext.x : 0), vz = P.vel.z + P.knock.z + (ext ? ext.z : 0);
  P.knock.multiplyScalar(Math.exp(-8 * dt));

  let nx = P.pos.x + vx * dt, nz = P.pos.z + vz * dt;
  // paredes por altura: no se puede subir más de 0.7
  const gh = (x, z) => Z.ground(x, z);
  const hNew = gh(nx, nz);
  if (hNew > P.y + 0.7) {
    if (gh(nx, P.pos.z) <= P.y + 0.7) nz = P.pos.z;
    else if (gh(P.pos.x, nz) <= P.y + 0.7) nx = P.pos.x;
    else { nx = P.pos.x; nz = P.pos.z; }
  }
  [nx, nz] = collide(nx, nz);
  P.pos.x = nx; P.pos.z = nz;

  // vertical
  const g0 = gh(P.pos.x, P.pos.z);
  const up = Z.updraft ? Z.updraft(P.pos.x, P.pos.z) : null;
  if (P.y <= g0 + 0.05 && P.vy <= 0 && g0 > -50) {
    P.y = damp(P.y, g0, 25, dt); P.vy = 0; P.grounded = true; P.gliding = false;
    if (Z.isSafe ? Z.isSafe(P.pos.x, P.pos.z) : true) P.safe.set(P.pos.x, g0, P.pos.z);
  } else {
    P.grounded = false;
    if (up !== null && P.y < up + 0.5) { P.vy = damp(P.vy, P.y < up ? 7 : 0.5, 4, dt); P.gliding = true; }
    else { P.vy -= 22 * dt; if (P.gliding || up !== null) P.vy = Math.max(P.vy, -3.2); else P.vy = Math.max(P.vy, -20); }
    P.y += P.vy * dt;
    if (P.y < g0 && g0 > -50) { P.y = g0; P.vy = 0; }
    if (P.y < -14) G.fallOut();
  }
  P.obj.position.set(P.pos.x, P.y, P.pos.z);
  P.obj.rotation.y = P.facing;

  // animación
  const m = P.model.userData; const sp = Math.hypot(P.vel.x, P.vel.z);
  P.walk += dt * sp * 1.7;
  if (P.pose) applyPose();
  else if (P.rollT > 0) {
    const t = 1 - P.rollT / 0.42; P.pivot.rotation.x = t * Math.PI * 2; P.pivot.position.y = 0.55;
  } else {
    P.pivot.rotation.x = damp(P.pivot.rotation.x % (Math.PI * 2), 0, 20, dt);
    const bob = P.grounded ? Math.abs(Math.sin(P.walk)) * 0.08 * Math.min(1, sp / 4) : 0;
    P.pivot.position.y = 0.8 + bob;
    P.pivot.rotation.z = Math.sin(P.walk) * 0.04 * Math.min(1, sp / 4);
  }
  const sw = Math.sin(P.walk) * 0.7 * Math.min(1, sp / 5);
  m.armL.rotation.x = P.gliding ? -2.6 : sw;
  m.armL.rotation.z = P.gliding ? 0.9 : 0.15;
  const armRTarget = P.gliding ? -2.6 : (P.hasLamp ? -0.5 - sw * 0.3 : -sw);
  m.armR.rotation.x = damp(m.armR.rotation.x, armRTarget, 10, dt);
  m.armR.rotation.z = P.gliding ? -0.9 : -0.15;
  m.cape.rotation.x = -Math.min(0.6, sp * 0.06) - (P.gliding ? 0.8 : 0);
  m.head.rotation.y = Math.sin(G.time * 0.7) * 0.1;
  // parpadeo al recibir daño
  P.model.visible = P.inv > 0 ? Math.floor(G.time * 18) % 2 === 0 : true;
  if (P.grounded && sp > 2 && P.rollT <= 0) { P.stepT -= dt * sp; if (P.stepT <= 0) { P.stepT = 2.6; sfx.step(); } }

  // luz de la lámpara
  if (P.hasLamp) {
    lampLight.intensity = damp(lampLight.intensity, 22 + Math.sin(G.time * 9) * 1.5, 6, dt);
    m.lampGlow.scale.setScalar(1.5 + Math.sin(G.time * 11) * 0.08 + (lampLight.intensity - 22) / 50);
  }
  // sombra redonda
  blobShadow.position.set(P.pos.x, Math.max(g0, -60) + 0.03, P.pos.z);
  blobShadow.visible = g0 > -50; const hgt = P.y - g0; blobShadow.material.opacity = clamp(0.35 - hgt * 0.05, 0.05, 0.35);
}

function applyPose() { P.pivot.rotation.x = P.pose.rx ?? 0; P.pivot.rotation.z = P.pose.rz ?? 0; P.pivot.position.y = P.pose.y ?? 0.8; }
function updateVirgil(dt) {
  const V = G.virgil; if (!V.obj.visible) return; V.t += dt;
  if (V.follow) {
    const behind = tmp.set(P.pos.x - Math.sin(P.facing) * 2.2 + 1.4, 0, P.pos.z - Math.cos(P.facing) * 2.2);
    const d = V.pos.distanceTo(behind);
    if (d > 1.2) V.pos.lerp(behind, 1 - Math.exp(-(d > 8 ? 6 : 2.2) * dt));
    V.obj.position.set(V.pos.x, P.y + 0.6 + Math.sin(V.t * 2) * 0.15, V.pos.z);
    V.obj.rotation.y = angLerp(V.obj.rotation.y, Math.atan2(P.pos.x - V.pos.x, P.pos.z - V.pos.z), 1 - Math.exp(-4 * dt));
  }
  V.obj.userData.aura.material.opacity = 0.45 + Math.sin(V.t * 3) * 0.1;
}

// ---------- Cámara ----------
function updateCamera(dt) {
  const C = G.cam;
  let pos, look;
  if (C.override) { pos = C.override.pos; look = C.override.look; }
  else {
    const lx = P.pos.x + P.vel.x * 0.25, lz = P.pos.z + P.vel.z * 0.25 + (C.lookOff ?? -1.2);
    look = new THREE.Vector3(lx, P.y + 0.8, lz);
    const zm = IS_MOBILE && innerWidth > innerHeight ? 0.85 : 1;
    pos = new THREE.Vector3(lx, P.y + C.height * zm, lz + C.dist * zm);
  }
  const k = C.override?.k ?? 5;
  C.pos.lerp(pos, 1 - Math.exp(-k * dt)); C.look.lerp(look, 1 - Math.exp(-k * dt));
  camera.position.copy(C.pos);
  if (C.shake > 0) { camera.position.x += rand(-1, 1) * C.shake; camera.position.y += rand(-1, 1) * C.shake; C.shake = Math.max(0, C.shake - dt * 1.6); }
  camera.lookAt(C.look);
  // sombras siguen al jugador
  const fp = C.override ? C.look : P.pos;
  sun.position.set(fp.x + G.sunDir.x * 30, (C.override ? 0 : P.y) + G.sunDir.y * 30, fp.z + G.sunDir.z * 30);
  sun.target.position.set(fp.x, C.override ? 0 : P.y, fp.z);
}
G.sunDir = new THREE.Vector3(0.5, 1, 0.35).normalize();
G.snapCamera = () => { G.cam.pos.set(P.pos.x, P.y + G.cam.height, P.pos.z + G.cam.dist - 1.2); G.cam.look.set(P.pos.x, P.y + 0.8, P.pos.z - 1.2); };

// ---------- Zonas ----------
function clearZone() {
  if (G.zone) G.zone.dispose?.(G);
  if (G.root) {
    scene.remove(G.root);
    G.root.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
  }
  G.timers = []; G.cam.override = null; G.cam.shake = 0; G.cam.lookOff = null;
  sfx.stopAll();
}
G.goZone = async (i, { fade = true } = {}) => {
  if (fade) await G.fade(1, 0.8);
  clearZone();
  G.zoneIndex = i; store.set('infierno_zona', String(i));
  G.root = new THREE.Group(); scene.add(G.root);
  const Z = ZONES[i](G); G.zone = Z;
  scene.background = new THREE.Color(Z.bg); scene.fog = new THREE.Fog(Z.fog ?? Z.bg, Z.fogNear ?? 18, Z.fogFar ?? 60);
  sun.color.set(Z.sun?.color ?? 0xffffff); sun.intensity = Z.sun?.i ?? 1; G.sunDir.set(...(Z.sun?.dir ?? [0.5, 1, 0.35])).normalize();
  hemi.color.set(Z.hemi?.sky ?? 0x8090b0); hemi.groundColor.set(Z.hemi?.ground ?? 0x201818); hemi.intensity = Z.hemi?.i ?? 0.6;
  G.cam.dist = Z.cam?.dist ?? 11; G.cam.height = Z.cam?.height ?? 12.5;
  P.lock = false; P.dead = false; P.inv = 0; P.knock.set(0, 0, 0); P.rollT = 0; P.scripted = false; P.pose = null; P.gliding = false;
  if (Z.spawn) G.setPlayer(Z.spawn.x, Z.spawn.z, Z.spawn.face ?? Math.PI, Z.spawn.y ?? 0);
  P.obj.visible = Z.noPlayer ? false : true; blobShadow.visible = !Z.noPlayer;
  G.snapCamera();
  if (Z.start) Z.start(G);
  if (fade) G.fade(0, 1);
};
G.next = () => G.goZone(G.zoneIndex + 1);

// ---------- Ciclo principal ----------
let last = performance.now();
function tick(dt) {
  readInput();
  if (!G.paused && G.zone) {
    G.time += dt;
    // temporizadores de guiones
    for (let i = G.timers.length - 1; i >= 0; i--) {
      const t = G.timers[i];
      if ((t.t !== undefined && G.time >= t.t) || (t.fn && t.fn())) { G.timers.splice(i, 1); t.res(); }
    }
    if (!G.zone.noPlayer) updatePlayer(dt);
    updateVirgil(dt);
    G.zone.update?.(dt, G);
    G.sparks.update(dt); G.embers.update(dt); G.smoke.update(dt);
    // anillo de luz
    if (ring.visible) {
      ringT += dt; const t = ringT / 0.38;
      const s = BLAST_R * 2 * (0.2 + t * 0.9); ring.scale.set(s, s, 1); ring.position.set(P.pos.x, P.y + 0.15, P.pos.z);
      ring.material.opacity = Math.max(0, 1 - t); if (t >= 1) ring.visible = false;
    }
    if (sayTimer > 0) { sayTimer -= dt; if (sayTimer <= 0) $('say').classList.remove('on'); }
  }
  consumePresses();
  if (G.zone) updateCamera(dt);
}
G.tick = tick;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000) * SPEED; last = now;
  if (G.manual) return;
  tick(dt);
  if (G.zone) renderer.render(scene, camera);
}
G.render = () => renderer.render(scene, camera);
// Para pruebas: avanzar el juego a mano sin dibujar cada cuadro
G.step = async (secs, fn) => { G.manual = true; const n = Math.round(secs * 30); for (let i = 0; i < n; i++) { fn?.(i); tick(1 / 30); await null; await null; if (i % 30 === 29) await new Promise((r) => setTimeout(r, 0)); } G.render(); };
requestAnimationFrame(frame);

// ---------- Menú ----------
function setupMenu() {
  const saved = parseInt(store.get('infierno_zona') || '0', 10);
  const cont = $('btnCont');
  if (saved > 0 && saved < ZONES.length - 0) { cont.style.display = ''; cont.textContent = 'Continuar'; }
  const start = async (zi) => {
    sfx.init();
    $('menu').classList.add('off');
    G.started = true; G.paused = false; G.stats.start = performance.now();
    $('hud').classList.add('on');
    if (IS_MOBILE) $('touch').classList.add('on');
    P.hearts = P.max; updateHearts();
    if (zi > 0) G.giveLamp();
    await G.goZone(zi, { fade: true });
  };
  $('btnPlay').onclick = () => { store.set('infierno_zona', '0'); start(0); };
  cont.onclick = () => start(saved);
  $('btnResume').onclick = () => togglePause(false);
  $('btnRestart').onclick = () => { store.set('infierno_zona', '0'); location.href = location.pathname + location.search.replace(/[?&]zona=\d+/, ''); };
  $('btnPause').onclick = () => togglePause(true);
  addEventListener('keydown', (e) => { if ((e.code === 'Escape' || e.code === 'KeyP') && G.started) togglePause(!G.paused); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && G.started && !G.paused) togglePause(true); });
  setupTouch($('stickZone'), $('knob'), $('stickBase'), $('btnLight'), $('btnRoll'));
  if (IS_MOBILE) $('keys').style.display = 'none';
  // pruebas: ?zona=N empieza directo
  if (params.has('zona')) { const z = parseInt(params.get('zona'), 10); setTimeout(() => start(z), 50); }
}
function togglePause(p) {
  if (!G.started || G.ended) return;
  G.paused = p; $('pause').classList.toggle('on', p);
  if (sfx.ctx) p ? sfx.ctx.suspend() : sfx.ctx.resume();
}
G.end = async () => {
  G.ended = true; G.paused = true;
  const secs = Math.round((performance.now() - G.stats.start) / 1000);
  $('endTime').textContent = `${Math.floor(secs / 60)} min ${secs % 60} s · golpes recibidos: ${G.stats.hurts}`;
  $('end').classList.add('on'); $('hud').classList.remove('on'); $('touch').classList.remove('on');
  store.set('infierno_zona', '0');
};
$('btnAgain').onclick = () => location.reload();

// Fondo del menú: se carga la selva detrás, sin jugador
(async () => {
  G.root = new THREE.Group(); scene.add(G.root);
  G.zone = ZONES[0](G, { preview: true });
  scene.background = new THREE.Color(G.zone.bg); scene.fog = new THREE.Fog(G.zone.bg, 14, 50);
  sun.color.set(G.zone.sun.color); sun.intensity = G.zone.sun.i; G.sunDir.set(...G.zone.sun.dir).normalize();
  hemi.color.set(G.zone.hemi.sky); hemi.groundColor.set(G.zone.hemi.ground); hemi.intensity = G.zone.hemi.i;
  G.setPlayer(0, 6, Math.PI); P.obj.visible = false; blobShadow.visible = false;
  G.cam.override = { pos: new THREE.Vector3(6, 4, 14), look: new THREE.Vector3(0, 3, -6) };
  G.cam.pos.copy(G.cam.override.pos); G.cam.look.copy(G.cam.override.look);
  // la cámara del menú se mueve despacio
  const tick = () => { if (G.started) return; G.time += 1 / 60; G.cam.override.pos.x = 6 * Math.cos(G.time * 0.05); G.zone.update?.(1 / 60, G); requestAnimationFrame(tick); };
  tick();
  setupMenu();
  $('loading').classList.add('off');
})();
