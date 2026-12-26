import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { Input } from './input.js'; import * as snd from './sound.js'; import { material, sky, rain, Film, shared } from './look.js';
const $ = id => document.getElementById(id), V = (x, y, z) => new THREE.Vector3(x, y, z), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const pref = { get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, set(k, v) { localStorage.setItem(k, JSON.stringify(v)); } };
const input = new Input(); input.cfg = pref.get('cfg', input.cfg); let quality = pref.get('calidad', 2);

const renderer = new THREE.WebGLRenderer({ canvas: $('lienzo'), powerPreference: 'high-performance', antialias: false }); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.AgXToneMapping; renderer.toneMappingExposure = 1.35;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(56, 1, .02, 400); scene.fog = new THREE.FogExp2(0x9aa19c, .021); scene.add(cam); const dome = sky(renderer, scene);
const sun = new THREE.DirectionalLight(0xc9d6da, 1.5); sun.position.set(-9, 13, -22); sun.target.position.set(0, 0, -5); sun.castShadow = true; Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 5, far: 50 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .03; sun.shadow.radius = 5; scene.add(sun, sun.target);
const lampL = new THREE.PointLight(0xff9a48, 0, 9, 1.8); lampL.castShadow = true; lampL.shadow.mapSize.set(512, 512); lampL.shadow.bias = -.004; lampL.shadow.camera.near = .06; scene.add(lampL);
const flash = new THREE.PointLight(0xffc27a, 0, 16, 1.6); cam.add(flash); flash.position.set(.07, -.05, -.95);
let composer, bloom, film, wet;

const KINDS = [[/^Suelo/, 'lodo'], [/^(Pasto|Tipo|Palma)/, 'hoja'], [/^(Caja|Palo|Estaca|Viga|Torre)/, 'madera'], [/^Blanco/, 'papel'], [/^Poncho/, 'lona'], [/^Costal/, 'yute'], [/^Cuerda/, 'yute'], [/^Carta/, 'papel'], [/^Bota/, 'tela'], [/^mano/, 'piel'], [/^manga/, 'tela'], [/^madera/, 'culata'], [/^acero/, 'arma'], [/^anillo/, 'oro']];
const kindOf = n => (KINDS.find(k => k[0].test(n)) || [0, 'fierro'])[1], mats = {}, matFor = (k, w) => mats[k + !!w] ||= material(k, w);
const cans = [], solids = [], targets = [], names = {}; let ground, gun, glass, hands;
const height = (x, z) => { const [X0, Y0, NX, NY, D] = ground.info, a = clamp((x - X0) / D, 0, NX - 1.01), b = clamp((-z - Y0) / D, 0, NY - 1.01), i = a | 0, j = b | 0, u = a - i, v = b - j, g = (p, q) => ground.h[q * NX + p]; return (g(i, j) * (1 - u) + g(i + 1, j) * u) * (1 - v) + (g(i, j + 1) * (1 - u) + g(i + 1, j + 1) * u) * v; };

async function load() {
  const L = new GLTFLoader(), [map, arms, info, bin] = await Promise.all([L.loadAsync('linea_de_tiro.glb'), L.loadAsync('ramiro.glb'), fetch('linea_de_tiro.json').then(r => r.json()), fetch('suelo.bin').then(r => r.arrayBuffer())]);
  ground = { info: info.suelo, h: new Float32Array(bin) }; const types = [];
  map.scene.updateMatrixWorld(true);
  map.scene.traverse(o => {
    if (!o.isMesh) return; const n = o.name; names[n] = o; if (n.startsWith('Tipo_')) { types[+n.split('_').pop()] = o; o.visible = false; return; }
    o.material = matFor(kindOf(n)); o.receiveShadow = true; o.castShadow = !/^(Suelo|Palma|Torre)/.test(n); const b = new THREE.Box3().setFromObject(o);
    if (n.startsWith('Lata')) cans.push({ o, home: o.position.clone(), rot: o.quaternion.clone(), v: V(0, 0, 0), w: V(0, 0, 0), free: false });
    else if (n.startsWith('Blanco')) targets.push(o);
    if (/^(Caja|Palo|Costal|Viga|Blanco)/.test(n)) solids.push({ x0: b.min.x, x1: b.max.x, z0: b.min.z, z1: b.max.z, o });
  });
  scene.add(map.scene); const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), by = [[], [], [], []]; for (const g of info.pasto) by[g[0]].push(g);
  by.forEach((list, i) => { if (!list.length || !types[i]) return; const im = new THREE.InstancedMesh(types[i].geometry, matFor('hoja', true), list.length); list.forEach((g, k) => im.setMatrixAt(k, m4.compose(V(g[1], g[3], -g[2]), q.setFromAxisAngle(V(0, 1, 0), g[4]), V(g[5], g[6], g[5])))); im.receiveShadow = true; im.frustumCulled = false; scene.add(im); });
  const lamp = names.Lampara, lp = V(0, .118, 0).applyMatrix4(lamp.matrixWorld); lamp.castShadow = false; glass = new THREE.Mesh(new THREE.SphereGeometry(.012, 12, 10).scale(1, 2.1, 1), new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 2.3, .7) })); glass.position.copy(lp); scene.add(glass); const halo = new THREE.Mesh(new THREE.SphereGeometry(.049, 20, 14).scale(1, 1.25, 1), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.7, .85, .32), transparent: true, opacity: .55, blending: THREE.AdditiveBlending, depthWrite: false })); glass.add(halo); lampL.position.copy(lp).add(V(-.05, .03, .16));
  gun = new THREE.Group(); hands = arms.scene; hands.rotation.y = Math.PI; hands.traverse(o => { if (o.isMesh) { o.material = matFor(kindOf(o.name)); o.frustumCulled = false; o.castShadow = false; o.receiveShadow = false; } }); gun.add(hands); cam.add(gun);
  wet = rain(5200, [-.75, 1.85, -2.3, -.45]); scene.add(wet); setQuality(quality); place(); shared.uT.value = 3;
}
function setQuality(q) {
  quality = +q; pref.set('calidad', quality); const w = innerWidth, h = innerHeight; renderer.setPixelRatio([.7, 1, 1][quality] * Math.min(devicePixelRatio, quality === 2 ? 1.5 : 1)); renderer.setSize(w, h, false);
  const s = [1024, 2048, 3072][quality]; if (sun.shadow.mapSize.x !== s) { sun.shadow.mapSize.set(s, s); sun.shadow.map?.dispose(); sun.shadow.map = null; } lampL.castShadow = quality > 0; if (wet) wet.geometry.instanceCount = [1800, 3600, 5200][quality];
  if (composer) { composer.renderTarget1.dispose(); composer.renderTarget2.dispose(); } composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: [0, 2, 4][quality] })); composer.setPixelRatio(renderer.getPixelRatio()); composer.setSize(w, h);
  composer.addPass(new RenderPass(scene, cam)); if (quality) { bloom = new UnrealBloomPass(new THREE.Vector2(w / 2, h / 2), .32, .7, 1.0); composer.addPass(bloom); } composer.addPass(new OutputPass()); film = new ShaderPass(Film); film.uniforms.uT = shared.uT; film.uniforms.uA.value = w / h; composer.addPass(film); cam.aspect = w / h; cam.updateProjectionMatrix();
}
addEventListener('resize', () => composer && setQuality(quality));

/* ---------- Ramiro ---------- */
const me = { p: V(-.8, 0, 3.6), v: V(0, 0, 0), yaw: 0, pitch: 0, bob: 0, side: 1, eye: 1.66, kick: 0, kv: 0, swayX: 0, swayY: 0, cool: 0, shots: 0, hits: 0 };
let mode = 'portada', lamp = true, prompt = '', puffs = [];
function place() { me.p.y = height(me.p.x, me.p.z); }
const ray = new THREE.Raycaster(), box3 = new THREE.Box3();
function puff(at, color, n = 9, up = 1.1) { const g = new THREE.BufferGeometry(), a = new Float32Array(n * 3), v = []; for (let i = 0; i < n; i++) { at.toArray(a, i * 3); v.push(V((Math.random() - .5) * 1.5, Math.random() * 2 * up, (Math.random() - .5) * 1.5)); } g.setAttribute('position', new THREE.BufferAttribute(a, 3)); const o = new THREE.Points(g, new THREE.PointsMaterial({ color, size: .035, transparent: true })); scene.add(o); puffs.push({ o, v, t: 0 }); }
const holeG = new THREE.CircleGeometry(.024, 10), holeM = new THREE.MeshBasicMaterial({ color: 0x0b0a08, polygonOffset: true, polygonOffsetFactor: -4 });
function fire() {
  me.cool = .13; me.kv += 9; me.shots++; flash.intensity = 26; snd.shot(); cam.updateMatrixWorld(); ray.setFromCamera({ x: 0, y: 0 }, cam); const o = ray.ray.origin, d = ray.ray.direction; let best = 120, hit = null, c = V(0, 0, 0);
  for (const k of cans) { box3.setFromObject(k.o).expandByScalar(.022); if (ray.ray.intersectBox(box3, c)) { const L = c.distanceTo(o); if (L < best) { best = L; hit = k; } } }
  for (let t = .5; t < best; t += .15) { const q = c.copy(d).multiplyScalar(t).add(o); if (q.y < height(q.x, q.z)) { best = t; hit = 'suelo'; break; } }
  const s = ray.intersectObjects([...targets, ...solids.map(x => x.o)], false).find(x => x.distance < best); if (s) { best = s.distance; hit = s; }
  const at = d.clone().multiplyScalar(best).add(o), pan = 0; const far = best / 340 * 1000;
  if (hit && hit.o && hit.home) { me.hits++; hit.free = true; hit.v.copy(d).multiplyScalar(4 + Math.random() * 2).add(V((Math.random() - .5) * 2, 2.4 + Math.random() * 1.6, 0)); hit.w.set(Math.random() * 16 - 8, Math.random() * 8 - 4, Math.random() * 16 - 8); setTimeout(() => snd.can(pan), far); }
  else if (hit === 'suelo') { puff(at, 0x3a2a1c, 12, 1.4); setTimeout(() => snd.thud(pan), far); }
  else if (hit) { puff(at, 0x6b5c42, 7, .6); if (hit.face) { const h = new THREE.Mesh(holeG, holeM), n = hit.face.normal.clone().transformDirection(hit.object.matrixWorld); h.position.copy(at).addScaledVector(n, .004); h.lookAt(h.position.clone().add(n)); scene.add(h); } setTimeout(() => snd.thud(pan), far); }
}
const near = (x, z, r) => Math.hypot(me.p.x - x, me.p.z - z) < r;
const facing = (x, z) => { const a = Math.atan2(-(x - me.p.x), -(z - me.p.z)), d = Math.atan2(Math.sin(a - me.yaw), Math.cos(a - me.yaw)); return Math.abs(d) < .8; };
function context() { if (near(lampL.position.x, lampL.position.z, 1.7) && facing(lampL.position.x, lampL.position.z)) return lamp ? 'Apagar la lámpara' : 'Encender la lámpara'; if (cans.some(c => c.free) && near(-1.1, -8.6, 2.9)) return 'Poner las latas'; return ''; }
function act() { if (/lámpara/.test(prompt)) { lamp = !lamp; snd.tick(); } else if (prompt) { for (const c of cans) { c.free = false; c.o.position.copy(c.home); c.o.quaternion.copy(c.rot); } snd.can(0); } }
function walk(dt, f) {
  me.yaw -= f.look[0]; me.pitch = clamp(me.pitch - f.look[1], -1.3, 1.3); const s = Math.sin(me.yaw), c = Math.cos(me.yaw), sp = 2.7, tx = (f.move[0] * c + f.move[1] * s) * sp, tz = (-f.move[0] * s + f.move[1] * c) * sp, k = 1 - Math.exp(-dt * 14); me.v.x += (tx - me.v.x) * k; me.v.z += (tz - me.v.z) * k;
  me.p.x = clamp(me.p.x + me.v.x * dt, -14, 14); me.p.z = clamp(me.p.z + me.v.z * dt, -21.5, 8.5); const r = .27;
  for (const b of solids) { const x = clamp(me.p.x, b.x0, b.x1), z = clamp(me.p.z, b.z0, b.z1), dx = me.p.x - x, dz = me.p.z - z, d = Math.hypot(dx, dz); if (d >= r) continue; if (d > 1e-5) { me.p.x = x + dx / d * r; me.p.z = z + dz / d * r; } else { const o = [me.p.x - b.x0, b.x1 - me.p.x, me.p.z - b.z0, b.z1 - me.p.z], m = o.indexOf(Math.min(...o)); if (m === 0) me.p.x = b.x0 - r; else if (m === 1) me.p.x = b.x1 + r; else if (m === 2) me.p.z = b.z0 - r; else me.p.z = b.z1 + r; } }
  me.p.y += (height(me.p.x, me.p.z) - me.p.y) * Math.min(1, dt * 12); const v = Math.hypot(me.v.x, me.v.z), was = Math.sin(me.bob); me.bob += v * dt * 2.35; if (was * Math.sin(me.bob) < 0 && v > .5) { me.side *= -1; snd.step(v / sp, me.side * .25); }
  me.cool -= dt; if (me.cool <= 0 && input.take('fire')) fire(); prompt = context(); if (input.take('context')) act();
  me.kv += (-me.kick * 260 - me.kv * 22) * dt; me.kick += me.kv * dt; me.swayX += (clamp(f.look[0] * 1.2, -.05, .05) - me.swayX) * Math.min(1, dt * 9); me.swayY += (clamp(f.look[1] * 1.2, -.05, .05) - me.swayY) * Math.min(1, dt * 9);
}
function view(t) {
  const v = Math.min(1, Math.hypot(me.v.x, me.v.z) / 2.7), b = me.bob, br = Math.sin(t * 1.5) * .003; cam.position.set(me.p.x, me.p.y + me.eye - Math.abs(Math.sin(b)) * .030 * v + br, me.p.z); cam.rotation.set(me.pitch + me.kick * .045, me.yaw, Math.sin(b) * .004 * v, 'YXZ');
  gun.position.set(.112 + Math.sin(b) * .010 * v - me.swayX * .5, -.178 - Math.abs(Math.cos(b)) * .010 * v + br * .8 + me.swayY * .4, -.36 + me.kick * .11); gun.rotation.set(.035 + me.kick * .10 + me.swayY, .055 + me.swayX * 1.2, -.05 + Math.sin(b) * .012 * v);
}
function things(dt, t) {
  for (const c of cans) if (c.free) { c.v.y -= 9.8 * dt; c.o.position.addScaledVector(c.v, dt); c.o.rotateX(c.w.x * dt); c.o.rotateZ(c.w.z * dt); const g = height(c.o.position.x, c.o.position.z) + .034; if (c.o.position.y < g) { c.o.position.y = g; if (c.v.y < -1) snd.thud(0); c.v.y *= -.28; c.v.x *= .55; c.v.z *= .55; c.w.multiplyScalar(.45); } }
  puffs = puffs.filter(p => { p.t += dt; const a = p.o.geometry.attributes.position; p.v.forEach((v, i) => { v.y -= 6 * dt; a.setXYZ(i, a.getX(i) + v.x * dt, a.getY(i) + v.y * dt, a.getZ(i) + v.z * dt); }); a.needsUpdate = true; p.o.material.opacity = 1 - p.t / .6; if (p.t > .6) { scene.remove(p.o); p.o.geometry.dispose(); p.o.material.dispose(); return false; } return true; });
  lampL.intensity = lamp ? 1.35 * (1 + .07 * Math.sin(t * 11) + .05 * Math.sin(t * 23.7)) : 0; glass.visible = lamp; flash.intensity *= Math.exp(-dt * 42);
}

/* ---------- pantallas y conexión ---------- */
let state = 'waiting', lostPause = false, rtt = 0, meter = true, lastUi = {}, visited = false, startT;
const ui = v => { const d = {}; for (const k in v) if (lastUi[k] !== v[k]) d[k] = lastUi[k] = v[k]; if (Object.keys(d).length) pc.ui(d); };
function show(m, title = 'Pausa', text = '') { mode = m; document.body.classList.toggle('jugando', m === 'juego'); $('portada').hidden = m !== 'portada'; $('ayuda').hidden = m !== 'ayuda'; $('menu').hidden = m !== 'pausa'; $('menuT').textContent = title; $('menuP').textContent = text; gun.visible = m === 'juego' || m === 'pausa'; film.uniforms.uMenu.value = m === 'juego' ? 0 : 1; if (m !== 'juego') { if (document.pointerLockElement) document.exitPointerLock(); sel = -1; mark(); } else $('lienzo').requestPointerLock()?.catch?.(() => {}); input.clear(); input.release(); ui({ pausa: m === 'pausa' }); }
const play = () => { clearTimeout(startT); snd.start(); snd.ambiente({ lluvia: 1, insectos: 1 }); lostPause = false; show('juego'); };
document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement && mode === 'juego' && input.source === 'keyboard' && document.hasFocus()) show('pausa'); }); $('lienzo').addEventListener('click', () => { if (mode === 'juego') $('lienzo').requestPointerLock()?.catch?.(() => {}); });
function drawQr(a) { if (a.failed || !a.url) { $('paso').textContent = a.failed ? 'No se pudo encender el radio de la PC: ' + a.failed : 'La PC no está en ninguna red. Conéctala a tu Wi-Fi y vuelve a abrir el juego.'; $('qr').innerHTML = ''; return; } const n = a.rows.length; $('qr').setAttribute('viewBox', `0 0 ${n} ${n}`); $('qr').innerHTML = `<path fill="#17130c" d="${a.rows.map((r, y) => [...r].map((c, x) => c === '1' ? `M${x} ${y}h1v1h-1z` : '').join('')).join('')}"/>`; $('dir').textContent = `Dirección actual: ${a.ip}, por ${a.name}${a.hotspot ? ' (zona con cobertura)' : ''}`; $('otraIp').hidden = a.count < 2; lastUrl = a.url; }
let lastUrl = '';
async function refresh() { const a = await pc.info(); if (a.url !== lastUrl) drawQr(a); }
setInterval(() => { if (mode === 'portada' || mode === 'ayuda') refresh(); }, 2500);
async function checkNet() { const n = await pc.network(); $('red').hidden = !n.public || visited || state === 'connected'; $('red').textContent = 'Windows tiene tu Wi-Fi como red pública y puede bloquear al teléfono. Abre "¿No conecta?" y sigue el paso 2.'; }
setInterval(() => { if (mode === 'portada' && !visited) checkNet(); }, 9000);
function connected() {
  input.source = 'phone';
  $('portada').classList.add('on'); $('red').hidden = true; $('paso').textContent = 'Toca "Encender la radio" en el teléfono y ponlo acostado.'; $('jugar').textContent = 'Jugar'; ui({ quien: 'RAMIRO LOZANO' });
  if (mode === 'portada' || mode === 'ayuda') { if (mode === 'ayuda') show('portada'); clearTimeout(startT); startT = setTimeout(play, 1700); } else if (lostPause) { $('menuT').textContent = 'Señal recuperada'; clearTimeout(startT); startT = setTimeout(play, 900); }
}
pc.onRadio((k, v) => {
  if (k === 'sticks') input.sticks(v); else if (k === 'button') input.button(v); else if (k === 'release') input.release(); else if (k === 'rtt') rtt = v; else if (k === 'visit') { visited = true; $('red').hidden = true; } else if (k === 'config') { input.cfg = v; saveCfg(); }
  else if (k === 'state') { state = v; if (v === 'connected') connected(); else { clearTimeout(startT); input.release(); if (v === 'waiting') $('portada').classList.remove('on'); if (v === 'lost') { $('portada').classList.remove('on'); $('paso').textContent = 'Se cortó la señal. El teléfono se vuelve a conectar solo.'; if (mode === 'juego' && input.source === 'phone' || lostPause) { lostPause = true; show('pausa', 'Se perdió la señal', 'Buscando el radio. Si vuelve, el juego sigue solo. También puedes continuar con teclado o control de Xbox.'); } } } }
});
function saveCfg() { pref.set('cfg', input.cfg); $('sens').value = input.cfg.sens; $('sensV').textContent = (+input.cfg.sens).toFixed(1); $('inv').checked = input.cfg.inv; }
$('sens').oninput = e => { input.cfg.sens = +e.target.value; saveCfg(); }; $('inv').onchange = e => { input.cfg.inv = e.target.checked; saveCfg(); }; $('calidad').onchange = e => { setQuality(e.target.value); film.uniforms.uMenu.value = 1; };
$('jugar').onclick = () => play(); $('seguir').onclick = play; $('ayudaBtn').onclick = () => { clearTimeout(startT); show('ayuda'); }; $('cerrarAyuda').onclick = () => show('portada'); $('verQr').onclick = async () => { if (state !== 'connected') { lostPause = false; if (state === 'lost') drawQr(await pc.newCode()); } show('portada'); }; $('salir').onclick = () => pc.quit();
$('nuevo').onclick = async () => { drawQr(await pc.newCode()); show('portada'); $('paso').textContent = 'Código nuevo. Escanéalo con la cámara del iPhone.'; }; $('otraIp').onclick = async () => drawQr(await pc.nextAddress()); for (const b of document.querySelectorAll('[data-open]')) b.onclick = () => pc.open(b.dataset.open);
for (const b of document.querySelectorAll('button')) b.addEventListener('click', () => { snd.start(); snd.tick(); });
addEventListener('keydown', e => { if (e.code === 'KeyL') { meter = !meter; $('medidor').hidden = !meter; } });
// menús con control de Xbox
let sel = -1; const items = () => [...document.querySelectorAll(`#${{ portada: 'portada', ayuda: 'ayuda', pausa: 'menu' }[mode]} button:not([hidden])`)], mark = () => document.querySelectorAll('.sel').forEach(x => x.classList.remove('sel'));
function menuPad() { const e = input.pad.edge || {}, l = items(); if (e.up || e.down) { sel = (sel + (e.down ? 1 : -1) + l.length + (sel < 0 && e.up ? 1 : 0)) % l.length; mark(); l[sel].classList.add('sel'); } if (e.ok) { const b = l[Math.max(0, sel)]; input.clear(); b && b.click(); } }

/* ---------- ciclo ---------- */
let last = 0, ft = 16.7, tick = 0, report = 0; const stage = new THREE.Vector3(.22, .90, -1.2);
function loop(now) {
  requestAnimationFrame(loop); const raw = (now - last) / 1000; last = now; const dt = Math.min(.05, raw), t = shared.uT.value += dt; if (raw < 2) ft += (raw * 1000 - ft) * .04; const f = input.frame(dt);
  if (mode === 'juego') { if (input.take('pause')) show('pausa'); else { me.cool -= raw - dt; walk(dt, f); } if (mode === 'juego' || mode === 'pausa') view(t); }
  else if (mode === 'pausa') { if (input.take('pause')) play(); menuPad(); input.queue.fire = input.queue.context = 0; view(t); }
  else { menuPad(); input.clear(); cam.position.set(-1.02 + Math.sin(t * .13) * .10, 1.2 + Math.sin(t * .21) * .02, 2.95); cam.lookAt(stage.x - .55, stage.y + .05, stage.z); }
  things(dt, t); dome.position.copy(cam.position); wet.material.uniforms.cam.value.copy(cam.position); composer.render(dt);
  if (now - tick > 400) { tick = now; const L = input.latency(), ph = state === 'connected'; $('aviso').textContent = mode === 'juego' && prompt ? prompt + (input.source === 'keyboard' ? '  [E]' : input.source === 'xbox' ? '  [X]' : '') : ''; ui({ contexto: mode === 'juego' ? prompt : '', lat: L ? L.mediana : 0 });
    $('medidor').textContent = mode === 'portada' || mode === 'ayuda' ? '' : `${ph ? 'Teléfono conectado' : state === 'lost' ? 'Teléfono sin señal' : 'Sin teléfono'} · ${Math.round(1000 / ft)} cuadros por segundo` + (L ? `\nDel toque al juego: ${L.mediana} ms (95 de cada 100: ${L.p95} ms o menos)\nWi-Fi, ida y vuelta: ${Math.round(rtt)} ms` : ph ? '\nMueve las palancas para medir el retraso' : '');
    if (L && now - report > 2000) { report = now; pc.latency({ ...L, wifiIdaVuelta: Math.round(rtt * 10) / 10, cuadros: Math.round(1000 / ft), fecha: new Date().toISOString() }); } }
}
load().then(async () => { saveCfg(); $('calidad').value = quality; show('portada'); const a = await pc.info(); drawQr(a); if (a.state === 'connected') { state = a.state; connected(); } checkNet(); await renderer.compileAsync(scene, cam); requestAnimationFrame(t => { last = t; loop(t); $('cargando').classList.add('ya'); }); })
  .catch(e => { console.error(e); $('cargando').textContent = 'No se pudo cargar el juego: ' + e.message; });
window.prueba = { me, input, cans, info: () => ({ mode, state, lamp, prompt, rtt, lat: input.latency(), fps: 1000 / ft }) };
