// Las zonas del juego. Cada una arma su mundo, sus reglas de suelo y su guion.
import { THREE, toon, basic, glow, groundTex, textTex, Particles, rand, clamp, lerp, damp, fbm, hash, outline, shadows, sfx, IS_MOBILE } from './engine.js';
import { makeBeast, animateBeast, makeBrazier, lightBrazier, animateBrazier, treeGeos, rockGeo, makeThorns, makeSwarm, animateSwarm, makeSoul, makeBoat, makeVirgil, makeMinos, makeLovers } from './actors.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const d2 = (ax, az, bx, bz) => Math.hypot(ax - bx, az - bz);
const WALL = 99, ABYSS = -1e9;

// ---------- Ayudas de construcción ----------
function segDist(px, pz, ax, az, bx, bz) {
  const vx = bx - ax, vz = bz - az, wx = px - ax, wz = pz - az;
  const t = clamp((wx * vx + wz * vz) / (vx * vx + vz * vz || 1), 0, 1);
  return Math.hypot(px - (ax + vx * t), pz - (az + vz * t));
}
function polyDist(px, pz, pts) { let b = 1e9; for (let i = 0; i < pts.length - 1; i++) b = Math.min(b, segDist(px, pz, pts[i].x, pts[i].z, pts[i + 1].x, pts[i + 1].z)); return b; }
// Rejilla para saber rápido qué tan lejos está un punto del camino
function distGrid(x0, z0, x1, z1, cell, fn) {
  const nx = Math.ceil((x1 - x0) / cell), nz = Math.ceil((z1 - z0) / cell), a = new Float32Array(nx * nz);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) a[j * nx + i] = fn(x0 + i * cell, z0 + j * cell);
  return (x, z) => {
    const i = Math.floor((x - x0) / cell), j = Math.floor((z - z0) / cell);
    if (i < 0 || j < 0 || i >= nx || j >= nz) return 1e9; return a[j * nx + i];
  };
}
function ribbon(samples, width, y, mat) {
  const pos = [], uv = [], idx = [];
  let acc = 0;
  for (let i = 0; i < samples.length; i++) {
    const p = samples[i], q = samples[Math.min(i + 1, samples.length - 1)], o = samples[Math.max(i - 1, 0)];
    const dx = q.x - o.x, dz = q.z - o.z, l = Math.hypot(dx, dz) || 1, nx = -dz / l, nz = dx / l;
    const w = width * (0.85 + fbm(i * 0.15, 3) * 0.3);
    if (i) acc += Math.hypot(p.x - samples[i - 1].x, p.z - samples[i - 1].z);
    pos.push(p.x + nx * w, y, p.z + nz * w, p.x - nx * w, y, p.z - nz * w);
    uv.push(0, acc / 4, 1, acc / 4);
    if (i) { const a = (i - 1) * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat); m.receiveShadow = true; return m;
}
function groundPlane(root, w, d, color, rep, cx = 0, cz = 0, seed = 1) {
  const tex = groundTex(seed, rep);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), toon(color, { map: tex, unique: true }));
  m.rotation.x = -Math.PI / 2; m.position.set(cx, 0, cz); m.receiveShadow = true; root.add(m); return m;
}
function instanced(root, geo, mat, list, { shadow = true, colors } = {}) {
  const im = new THREE.InstancedMesh(geo, mat, list.length);
  const o = new THREE.Object3D();
  list.forEach((t, i) => {
    o.position.set(t.x, t.y ?? 0, t.z); o.rotation.set(t.rx ?? 0, t.ry ?? 0, t.rz ?? 0);
    const s = t.s ?? 1; o.scale.set(t.sx ?? s, t.sy ?? s, t.sz ?? s); o.updateMatrix(); im.setMatrixAt(i, o.matrix);
    if (colors) im.setColorAt(i, new THREE.Color(colors(i, t)));
  });
  im.castShadow = shadow; im.receiveShadow = true; root.add(im); return im;
}
function vGradTex(top, bottom) {
  const c = document.createElement('canvas'); c.width = 4; c.height = 128; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, top); gr.addColorStop(1, bottom); g.fillStyle = gr; g.fillRect(0, 0, 4, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function beam(color, h = 40, r = 0.7) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.4, h, 12, 1, true),
    new THREE.MeshBasicMaterial({ map: vGradTex('rgba(255,255,255,0)', 'rgba(255,255,255,1)'), color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, opacity: 0.55 }));
  m.position.y = h / 2; return m;
}
function marker(color) {
  const m = new THREE.Mesh(new THREE.RingGeometry(0.75, 1, 40), new THREE.MeshBasicMaterial({ color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  m.rotation.x = -Math.PI / 2; return m;
}
function addRock(root, colliders, x, z, r, color = 0x4a4048, collide = true, y = 0) {
  const m = new THREE.Mesh(rockGeo(r, 0, 1), toon(color)); m.position.set(x, y + r * 0.3, z); m.rotation.y = rand(0, 6);
  m.castShadow = true; m.receiveShadow = true; root.add(m);
  if (collide) colliders.push({ x, z, r: r * 0.85 });
  return m;
}
// Golpear varias cosas con la luz
const inBlast = (p, R, x, z, extra = 0) => d2(p.x, p.z, x, z) < R + extra;

// =====================================================================
// 0. LA SELVA OSCURA
// =====================================================================
function selva(G, opts = {}) {
  const root = G.root, P = G.player, colliders = [];
  const ctrl = [V3(0, 0, 16), V3(0, 0, -8), V3(-7, 0, -28), V3(-3, 0, -48), V3(7, 0, -68), V3(4, 0, -92), V3(2, 0, -114), V3(0, 0, -133), V3(0, 0, -141.5)];
  const curve = new THREE.CatmullRomCurve3(ctrl); const samples = curve.getSpacedPoints(220);
  const CLEAR = { x: 4, z: -92, r: 12 }, COURT = { x: 0, z: -133, r: 10 }, GATE_Z = -142;
  const pd = distGrid(-50, -165, 50, 30, 0.5, (x, z) => polyDist(x, z, samples));
  const S = { phase: opts.preview ? 'preview' : 'walk', gateOpen: false, thornsBurned: false, lit: 0, firstBlast: false, cp: 0 };

  const walk = (x, z) => pd(x, z) < 6 || d2(x, z, CLEAR.x, CLEAR.z) < CLEAR.r || (d2(x, z, COURT.x, COURT.z) < COURT.r && z > GATE_Z + 0.6);
  const ground = (x, z) => {
    if (z < GATE_Z + 0.6 && z > GATE_Z - 14) return (S.gateOpen && Math.abs(x) < 2.3) ? 0 : WALL;
    return walk(x, z) ? 0 : WALL;
  };

  // Suelo, camino y musgo
  groundPlane(root, 140, 230, 0x2f4a3c, 30, 0, -70, 2);
  const path = ribbon(samples, 2.6, 0.02, toon(0x7a6248, { map: groundTex(7, 1), unique: true })); path.material.map.repeat.set(1, 1); root.add(path);
  // Árboles retorcidos (instanciados para que corra rápido)
  const trees = [], leaves = [];
  for (let x = -48; x < 48; x += 2.6) for (let z = 28; z > -162; z -= 2.6) {
    const tx = x + rand(-1.1, 1.1), tz = z + rand(-1.1, 1.1); const dist = pd(tx, tz);
    if (dist < 6.8 || dist > 26) continue;
    if (d2(tx, tz, CLEAR.x, CLEAR.z) < CLEAR.r + 2.5 || d2(tx, tz, COURT.x, COURT.z) < COURT.r + 1.5) continue;
    if (tz < GATE_Z - 1) continue;
    if (dist > 14 && Math.random() < 0.35) continue;
    const s = rand(0.8, 1.3); trees.push({ x: tx, z: tz, s, ry: rand(0, 6), sy: s * rand(0.55, 0.8) });
    const n = 2 + Math.floor(Math.random() * 2);
    for (let k = 0; k < n; k++) leaves.push({ x: tx + rand(-1.2, 1.2) * s, y: 2.8 * s + rand(-0.3, 0.9), z: tz + rand(-1.2, 1.2) * s, s: s * rand(0.9, 1.4), ry: rand(0, 6) });
    if (dist < 9.5) colliders.push({ x: tx, z: tz, r: 0.45 * s });
  }
  const tg = treeGeos();
  instanced(root, tg.trunk, toon(0x2a1f22), trees);
  instanced(root, tg.leaves, toon(0xffffff), leaves, { colors: () => [0x2a5a50, 0x22484a, 0x346a52, 0x284a5e][Math.floor(Math.random() * 4)] });
  // Helechos y piedritas en las orillas del camino
  const ferns = [];
  for (let i = 0; i < 520; i++) {
    const s = samples[Math.floor(Math.random() * samples.length)], a = rand(0, 6.28), r = rand(3.5, 9);
    const x = s.x + Math.cos(a) * r, z = s.z + Math.sin(a) * r; if (pd(x, z) < 3) continue;
    ferns.push({ x, z, s: rand(0.5, 1.2), ry: rand(0, 6), rx: rand(-0.2, 0.2) });
  }
  instanced(root, new THREE.ConeGeometry(0.35, 1.2, 4), toon(0xffffff), ferns, { shadow: false, colors: () => [0x2f5a3a, 0x3a6a3f, 0x24483a][Math.floor(Math.random() * 3)] });
  // Hongos que brillan (dan un toque mágico y guían)
  for (let i = 0; i < 46; i++) {
    const s = samples[Math.floor(rand(0, samples.length))]; const a = rand(0, 6.28), r = rand(4.5, 7);
    const x = s.x + Math.cos(a) * r, z = s.z + Math.sin(a) * r;
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6, 0, 6.3, 0, 1.6), basic(0x7ff0e0)); m.position.set(x, 0.18, z); root.add(m);
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.18, 5), basic(0x9ab0b0)); st.position.set(x, 0.09, z); root.add(st);
    const gl = glow(0x5fe8d8, 0.9, 0.55); gl.position.set(x, 0.25, z); root.add(gl);
  }
  // Rocas grandes
  for (let i = 0; i < 26; i++) {
    const s = samples[Math.floor(rand(0, samples.length))]; const a = rand(0, 6.28), r = rand(6, 9);
    const rx = s.x + Math.cos(a) * r, rz = s.z + Math.sin(a) * r; if (pd(rx, rz) < 5.5) continue;
    addRock(root, colliders, rx, rz, rand(0.7, 1.6), 0x5a5560);
  }
  // Rayos de luna en el claro
  for (let i = 0; i < 5; i++) {
    const b = beam(0x8fb0ff, 22, rand(0.8, 1.6)); b.material.opacity = 0.05; b.rotation.z = 0.35; b.rotation.x = -0.2;
    b.position.set(CLEAR.x + rand(-7, 7), 9, CLEAR.z + rand(-6, 6)); root.add(b);
  }

  // Espinas que bloquean el camino
  const tp = curve.getPointAt(0.84);
  const thorns = makeThorns(13, 1.8); thorns.position.set(tp.x, 0, tp.z); root.add(thorns);
  const thornCol = { x0: tp.x - 7, x1: tp.x + 7, z0: tp.z - 1, z1: tp.z + 1 }; colliders.push(thornCol);
  let burnT = -1;

  // La gran puerta del Infierno
  const gate = new THREE.Group(); gate.position.set(0, 0, GATE_Z); root.add(gate);
  const stone = toon(0x4a3f46), stone2 = toon(0x362e35);
  const box = (w, h, d, x, y, z, m = stone) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; gate.add(b); return b; };
  box(2.2, 9, 2.4, -3.6, 4.5, 0); box(2.2, 9, 2.4, 3.6, 4.5, 0); box(10, 2.2, 2.8, 0, 9.6, 0, stone2);
  box(3, 1.2, 3.2, -3.6, 0.6, 0, stone2); box(3, 1.2, 3.2, 3.6, 0.6, 0, stone2);
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(9, 2), new THREE.MeshBasicMaterial({ map: textTex(['PER ME SI VA NE LA CITTÀ DOLENTE', 'LASCIATE OGNE SPERANZA, VOI CH’INTRATE'], { w: 1400, h: 300, color: '#ffb36a' }), transparent: true }));
  plate.position.set(0, 9.6, 1.42); gate.add(plate);
  const plateGlow = glow(0xff7a2a, 9, 0.18); plateGlow.position.set(0, 9.6, 1.6); gate.add(plateGlow);
  for (const s of [-1, 1]) for (let k = 0; k < 6; k++) {
    const r = addRock(gate, [], s * (6.5 + k * 3.2), rand(-1, 1), rand(2.6, 4), 0x2e2830, false);
    r.scale.y = rand(1.8, 3);
  }
  const doorMat = toon(0x2a1a14), studMat = toon(0x6a5030);
  const doors = [-1, 1].map((s) => {
    const hinge = new THREE.Group(); hinge.position.set(s * 2.5, 0, 0); gate.add(hinge);
    const d = new THREE.Mesh(new THREE.BoxGeometry(2.5, 8.4, 0.4), doorMat); d.position.set(-s * 1.25, 4.2, 0); d.castShadow = true; hinge.add(d);
    for (let k = 0; k < 4; k++) { const st = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.18, 0.5), studMat); st.position.set(-s * 1.25, 1.2 + k * 2, 0); hinge.add(st); }
    return hinge;
  });
  outline(gate);
  // oscuridad roja detrás de la puerta
  const hellGlow = glow(0xff3a10, 16, 0.0); hellGlow.position.set(0, 3, GATE_Z - 6); root.add(hellGlow);
  const braziers = [-5.8, 5.8].map((x) => { const b = makeBrazier(1); b.position.set(x, 0, GATE_Z + 4); root.add(b); colliders.push({ x, z: GATE_Z + 4, r: 0.6 }); return b; });

  // Fieras
  const beasts = {};
  if (!opts.preview) for (const k of ['leopardo', 'leon', 'loba']) { const b = makeBeast(k); b.visible = false; root.add(b); beasts[k] = { obj: b, pos: V3(0, 0, 0), state: 'off', t: 0, dir: V3(), speed: 0, crouch: 0, fade: 1 }; }
  const tele = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 10), new THREE.MeshBasicMaterial({ map: vGradTex('rgba(255,60,40,0)', 'rgba(255,60,40,0.9)'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  tele.rotation.x = -Math.PI / 2; tele.visible = false; root.add(tele);

  // Partículas: luciérnagas
  const flies = new Particles(root, { max: 160, size: 0.18, color: 0xc8ff7a, drag: 0.2 });

  // ---------- Guion ----------
  async function intro() {
    sfx.loop('wind', 'wind', 0.16); sfx.loop('drone', 'drone', 0.22);
    G.say('Dante', 'A mitad del camino de mi vida, me perdí en una selva oscura.', 4.2);
    G.goal('Camina');
    await G.until(() => P.pos.z < -10);
    startChase();
  }
  function startChase() {
    const L = beasts.leopardo; L.obj.visible = true; L.state = 'stalk'; L.t = 1.6;
    const behind = curve.getPointAt(0.0); L.pos.set(behind.x + 2, 0, behind.z - 2);
    S.phase = 'chase'; sfx.growl(1); G.shake(0.25); G.cam.lookOff = 1.2;
    G.goal('¡Corre! · Rueda para esquivar');
    G.say('', '¡Un leopardo!', 1.8);
  }
  async function clearing() {
    S.phase = 'clearing'; P.lock = true; tele.visible = false; G.goal(''); G.cam.lookOff = null;
    G.cam.override = { pos: V3(CLEAR.x, 19, CLEAR.z + 12), look: V3(CLEAR.x, 0, CLEAR.z - 1), k: 2.5 };
    const L = beasts.leopardo, Li = beasts.leon, W = beasts.loba;
    Li.obj.visible = W.obj.visible = true;
    Li.pos.set(CLEAR.x, 0, CLEAR.z - 13); W.pos.set(CLEAR.x - 13, 0, CLEAR.z + 1);
    for (const [b, a] of [[L, 0.6], [Li, -Math.PI / 2], [W, Math.PI]]) { b.state = 'circle'; b.ang = a; b.rad = 9; }
    sfx.growl(1.4);
    await G.wait(1.4); sfx.growl(1.2);
    await G.say('Dante', '¡No hay salida!', 1.8);
    // Llega Virgilio
    const v = G.virgil; v.obj.visible = true; v.follow = false; v.pos.set(P.pos.x - 3, 0, P.pos.z + 2);
    v.obj.position.set(v.pos.x, 10, v.pos.z);
    sfx.chime(); G.flash('#cfe0ff', 0.5);
    for (let t = 0; t < 1; t += 1 / 40) { v.obj.position.y = lerp(10, 0.6, 1 - (1 - t) ** 3); await G.wait(1 / 40); }
    await G.say('Virgilio', '¡Dante! ¡Atrápala!', 1.8);
    // la lámpara vuela hacia Dante
    const lampFly = glow(0xffd27a, 2.2, 1); root.add(lampFly);
    const a = v.obj.position.clone().add(V3(0, 1.4, 0)), b = P.pos.clone().add(V3(0, 1.2, 0));
    for (let t = 0; t <= 1; t += 1 / 30) { lampFly.position.lerpVectors(a, b, t); lampFly.position.y += Math.sin(t * Math.PI) * 3; await G.wait(1 / 40); }
    root.remove(lampFly); G.giveLamp(); sfx.ignite(); G.flash('#ffd890', 0.6);
    G.sparks.burst(P.pos.x, 1.4, P.pos.z, 50, 6, 0.8, 0xffe0a0, 1);
    G.cam.override = null; P.lock = false;
    for (const bb of [L, Li, W]) bb.rad = 6.5;
    S.phase = 'useLight';
    G.goal(IS_MOBILE ? '¡Toca el botón de luz!' : '¡Usa la luz!  ·  J o clic');
    document.getElementById('btnLight').classList.add('pulse');
    await G.until(() => S.firstBlast);
    document.getElementById('btnLight').classList.remove('pulse');
    for (const bb of [L, Li, W]) { bb.state = 'flee'; bb.t = 0; }
    sfx.yelp(); setTimeout(() => sfx.yelp(), 200);
    G.goal('');
    await G.wait(1.3);
    for (const bb of [L, Li, W]) bb.obj.visible = false;
    S.cp = 1; v.follow = true;
    await G.say('Virgilio', 'No tengas miedo. Yo seré tu guía.', 3);
    G.goal('Sigue el camino');
    await G.until(() => d2(P.pos.x, P.pos.z, tp.x, tp.z) < 7);
    if (!S.thornsBurned) { G.say('Virgilio', 'Esas espinas arden. Usa la luz.', 3); G.goal('Quema las espinas'); }
    await G.until(() => S.thornsBurned);
    G.goal('Sigue el camino'); S.cp = 2;
    await G.until(() => P.pos.z < COURT.z + 7);
    G.say('', '«Abandonen toda esperanza, ustedes que entran.»', 3.6);
    await G.wait(3.4);
    G.goal('Prende los dos braseros  ·  0/2');
    await G.until(() => S.lit >= 2);
    G.goal(''); S.gateOpen = true; sfx.rumble(3); G.shake(0.4);
    G.cam.override = { pos: V3(0, 9, GATE_Z + 14), look: V3(0, 4, GATE_Z), k: 2 }; P.lock = true;
    for (let t = 0; t <= 1; t += 1 / 60) { doors[0].rotation.y = -t * 1.7; doors[1].rotation.y = t * 1.7; hellGlow.material.opacity = t * 0.9; await G.wait(2.5 / 60); }
    G.cam.override = null; P.lock = false;
    await G.say('Virgilio', 'Entra. Aquí empieza el viaje.', 2.6);
    G.goal('Cruza la puerta');
    await G.until(() => P.pos.z < GATE_Z - 3.5);
    // se cae el piso
    P.lock = true; P.scripted = true; G.goal(''); sfx.rumble(2); sfx.slam(); G.shake(0.9); G.flash('#ff5020', 0.5);
    G.smoke.burst(P.pos.x, 0.5, P.pos.z, 30, 4, 1.2, 0x30201a);
    G.cam.override = { pos: G.cam.pos.clone(), look: G.cam.look.clone(), k: 3 };
    for (let t = 0; t < 1; t += 1 / 40) { P.y -= t * 0.9; await G.wait(1 / 40); }
    G.next();
  }

  function onBlast(p, R) {
    if (S.phase === 'useLight') {
      S.firstBlast = true;
    }
    if (!S.thornsBurned && segDist(p.x, p.z, thornCol.x0 + 0.5, tp.z, thornCol.x1 - 0.5, tp.z) < R) {
      S.thornsBurned = true; burnT = 0; sfx.fire(); thornCol.off = true;
    }
    braziers.forEach((b) => {
      if (!b.userData.lit && inBlast(p, R, b.position.x, b.position.z, 0.8)) {
        lightBrazier(b); S.lit++; sfx.ignite(); G.sparks.burst(b.position.x, 2, b.position.z, 40, 5, 0.8, 0xffa040, 2);
        if (S.lit < 2) G.goal(`Prende los dos braseros  ·  ${S.lit}/2`);
      }
    });
    // la luz espanta al leopardo durante la persecución (si ya hay lámpara)
  }

  function updateBeast(b, dt) {
    const o = b.obj; if (!o.visible) return;
    b.t -= dt;
    const toP = V3(P.pos.x - b.pos.x, 0, P.pos.z - b.pos.z); const dist = toP.length(); toP.normalize();
    let speed = 0, face = Math.atan2(toP.x, toP.z);
    if (b.state === 'stalk') {
      speed = dist > 6 ? 9.5 : dist < 3.2 ? 3 : 6.6; b.crouch = damp(b.crouch, 0, 8, dt);
      if (b.t <= 0 && dist < 11) { b.state = 'crouch'; b.t = 0.75; sfx.growl(0.8); tele.visible = true; }
    } else if (b.state === 'crouch') {
      b.crouch = damp(b.crouch, 1, 10, dt);
      const pred = V3(P.pos.x + P.vel.x * 0.35, 0, P.pos.z + P.vel.z * 0.35);
      b.dir.set(pred.x - b.pos.x, 0, pred.z - b.pos.z).normalize(); face = Math.atan2(b.dir.x, b.dir.z);
      tele.position.set(b.pos.x + b.dir.x * 5, 0.05, b.pos.z + b.dir.z * 5); tele.rotation.z = -face + Math.PI;
      tele.material.opacity = 0.5 + Math.sin(G.time * 30) * 0.3;
      b.obj.userData.eyes.forEach((e) => e.scale.setScalar(0.9 + Math.sin(G.time * 30) * 0.4));
      if (b.t <= 0) { b.state = 'leap'; b.t = 0.48; tele.visible = false; sfx.growl(0.6); }
    } else if (b.state === 'leap') {
      speed = 21; face = Math.atan2(b.dir.x, b.dir.z); b.crouch = damp(b.crouch, -0.4, 10, dt);
      b.pos.addScaledVector(b.dir, speed * dt); speed = 0;
      o.position.y = Math.sin((1 - b.t / 0.48) * Math.PI) * 1.2;
      if (dist < 1.35 && G.hurt(b.pos.x, b.pos.z, 1, 12)) { b.state = 'recover'; b.t = 1.1; }
      if (b.t <= 0) { b.state = 'recover'; b.t = 0.9; o.position.y = 0; }
    } else if (b.state === 'recover') {
      speed = 2.2; b.crouch = damp(b.crouch, 0, 8, dt); o.position.y = damp(o.position.y, 0, 10, dt);
      if (b.t <= 0) { b.state = 'stalk'; b.t = rand(2, 3); }
    } else if (b.state === 'circle') {
      b.ang += dt * 0.55; const tx = P.pos.x + Math.cos(b.ang) * b.rad, tz = P.pos.z + Math.sin(b.ang) * b.rad;
      const dv = V3(tx - b.pos.x, 0, tz - b.pos.z); const l = dv.length();
      if (l > 0.2) { b.pos.addScaledVector(dv.normalize(), Math.min(l, 5.5 * dt)); }
      speed = Math.min(l * 3, 5); b.crouch = 0.5;
    } else if (b.state === 'flee') {
      b.pos.addScaledVector(toP, -13 * dt); face = Math.atan2(-toP.x, -toP.z); speed = 13;
      b.fade = Math.max(0, b.fade - dt * 0.9); o.scale.setScalar(b.fade);
      if (Math.random() < 0.5) G.smoke.emit(b.pos.x, 0.6, b.pos.z, rand(-1, 1), 1, rand(-1, 1), 0.8, 0x201820);
    }
    if (speed && b.state !== 'circle') b.pos.addScaledVector(toP, speed * dt);
    o.position.x = b.pos.x; o.position.z = b.pos.z;
    o.rotation.y = damp(o.rotation.y, o.rotation.y + (((face - o.rotation.y + Math.PI * 3) % (Math.PI * 2)) - Math.PI), 10, dt);
    animateBeast(o, dt, b.state === 'leap' ? 14 : Math.max(speed, b.state === 'circle' ? 3 : 0), b.crouch);
  }

  return {
    bg: 0x0c1428, fog: 0x101a34, fogNear: 24, fogFar: 58,
    sun: { color: 0x9db4ff, i: 2.6, dir: [-0.4, 1, 0.6] }, hemi: { sky: 0x4a64a0, ground: 0x141820, i: 1.3 },
    S, beasts, spawn: { x: 0, z: 10, face: Math.PI }, colliders, ground,
    checkpoint() {
      if (S.cp === 0) { const L = beasts.leopardo; if (L) { L.state = 'off'; L.obj.visible = false; } S.phase = 'walk'; tele.visible = false; G.timers = []; intro(); return { x: 0, z: 10 }; }
      if (S.cp === 1) return { x: CLEAR.x, z: CLEAR.z };
      return { x: COURT.x, z: COURT.z + 8 };
    },
    start() { intro(); },
    onBlast,
    update(dt) {
      for (const k in beasts) updateBeast(beasts[k], dt);
      if (S.phase === 'chase' && d2(P.pos.x, P.pos.z, CLEAR.x, CLEAR.z) < 8) clearing();
      braziers.forEach((b) => animateBrazier(b, dt, G.embers));
      if (burnT >= 0) {
        burnT += dt;
        const k = Math.max(0, 1 - burnT / 1.4); thorns.scale.set(1, k, 1);
        if (burnT < 1.6) for (let i = 0; i < 6; i++) G.embers.emit(tp.x + rand(-6.5, 6.5), rand(0, 1.5) * k, tp.z + rand(-0.8, 0.8), rand(-0.5, 0.5), rand(2, 5), rand(-0.5, 0.5), rand(0.5, 1.2), Math.random() < 0.5 ? 0xff9030 : 0xffd060);
        if (burnT > 1.5) { thorns.visible = false; burnT = -1; }
      }
      // luciérnagas
      const c = opts.preview ? V3(0, 0, -4) : P.pos;
      if (Math.random() < dt * 14) flies.emit(c.x + rand(-14, 14), rand(0.4, 3), c.z + rand(-14, 8), rand(-0.3, 0.3), rand(-0.1, 0.2), rand(-0.3, 0.3), rand(3, 6));
      flies.update(dt);
    },
  };
}

// =====================================================================
// 1. VISTA DEL EMBUDO (escena corta)
// =====================================================================
function embudo(G) {
  const root = G.root, P = G.player;
  const rings = 9;
  for (let i = 0; i < rings; i++) {
    const r = 70 - i * 7.2, y = -i * 6;
    const col = new THREE.Color().lerpColors(new THREE.Color(0x4a3a40), new THREE.Color(0x5a1810), i / rings);
    const top = new THREE.Mesh(new THREE.RingGeometry(r - 7.2, r, 64, 1), toon(col.getHex(), { params: { side: THREE.DoubleSide } }));
    top.rotation.x = -Math.PI / 2; top.position.y = y; top.receiveShadow = true; root.add(top);
    const wall = new THREE.Mesh(new THREE.CylinderGeometry(r - 7.2, r - 7.2, 6, 64, 1, true), toon(col.clone().multiplyScalar(0.6).getHex(), { params: { side: THREE.DoubleSide } }));
    wall.position.y = y - 3; root.add(wall);
    for (let k = 0; k < 14 + i * 2; k++) {
      const a = rand(0, 6.28), rr = r - rand(1, 6);
      const f = glow(i > 5 ? 0xff5020 : 0xff8a3a, rand(1.2, 3), 0.7); f.position.set(Math.cos(a) * rr, y + 0.6, Math.sin(a) * rr); root.add(f);
    }
    for (let k = 0; k < 10; k++) { const a = rand(0, 6.28), rr = r - rand(1, 6); addRock(root, [], Math.cos(a) * rr, Math.sin(a) * rr, rand(0.8, 2.2), 0x3a2a2e, false, y); }
  }
  const rim = new THREE.Mesh(new THREE.RingGeometry(70, 160, 64, 1), toon(0x3a2e34, { params: { side: THREE.DoubleSide } })); rim.rotation.x = -Math.PI / 2; rim.receiveShadow = true; root.add(rim);
  const pit = glow(0xff3010, 60, 0.85); pit.position.y = -rings * 6; root.add(pit);
  const pl = new THREE.PointLight(0xff4a1a, 3000, 120, 1.6); pl.position.y = -rings * 6 + 6; root.add(pl);
  const embers = new Particles(root, { max: 800, size: 0.5, color: 0xff6a20 });
  return {
    bg: 0x1a0a0a, fog: 0x2a0e0a, fogNear: 50, fogFar: 190,
    sun: { color: 0xffa070, i: 1.6, dir: [0.3, 1, 0.2] }, hemi: { sky: 0x9a5040, ground: 0x301010, i: 1.1 },
    spawn: { x: 0, z: 72, face: Math.PI, y: 0.2 }, colliders: [], ground: () => 0,
    async start() {
      P.lock = true; G.virgil.obj.visible = true; G.virgil.follow = false;
      G.virgil.pos.set(1.6, 0, 72.5); G.virgil.obj.position.set(1.6, 0.6, 72.5); G.virgil.obj.rotation.y = Math.PI;
      sfx.loop('dread', 'dread', 0.3); sfx.loop('wind', 'wind', 0.2);
      G.cam.override = { pos: V3(4, 4, 80), look: V3(0, 1, 70), k: 1.5 };
      G.cam.pos.copy(G.cam.override.pos); G.cam.look.copy(G.cam.override.look);
      await G.wait(1.2);
      G.cam.override = { pos: V3(0, 34, 96), look: V3(0, -30, 0), k: 0.6 };
      sfx.whoosh();
      G.card('Dante Alighieri', 'INFIERNO');
      await G.wait(5.5);
      G.next();
    },
    update(dt) {
      for (let i = 0; i < 6; i++) { const a = rand(0, 6.28), r = rand(0, 60); embers.emit(Math.cos(a) * r, -50 + rand(0, 20), Math.sin(a) * r, rand(-0.5, 0.5), rand(4, 9), rand(-0.5, 0.5), rand(3, 6)); }
      embers.update(dt);
    },
  };
}

// =====================================================================
// 2. ANTESALA: EL RÍO AQUERONTE
// =====================================================================
function aqueronte(G) {
  const root = G.root, P = G.player, colliders = [];
  const RIVER_Z = -54;
  const S = { lit: 0, done: false, boat: false, cp: 0 };
  const ground = (x, z) => {
    if (z < RIVER_Z) return (Math.abs(x) < 1.4 && z > RIVER_Z - 8) ? 0 : WALL;
    if (Math.abs(x) > 38 || z > 16) return WALL;
    return 0;
  };
  groundPlane(root, 120, 110, 0x7a6660, 26, 0, -20, 4);
  const shore = new THREE.Mesh(new THREE.PlaneGeometry(90, 0.5), new THREE.MeshBasicMaterial({ color: 0xff8a4a, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false })); shore.rotation.x = -Math.PI / 2; shore.position.set(0, -0.2, RIVER_Z - 0.6); root.add(shore);
  // Río
  const waterTex = groundTex(9, 8);
  const water = new THREE.Mesh(new THREE.PlaneGeometry(240, 120), new THREE.MeshBasicMaterial({ color: 0x2a0c14, map: waterTex, fog: true }));
  const glint = new Particles(root, { max: 300, size: 0.35, color: 0xff5a2a });
  water.rotation.x = -Math.PI / 2; water.position.set(0, -0.35, RIVER_Z - 60); root.add(water);
  for (let x = -40; x <= 40; x += 2.2) addRock(root, [], x + rand(-0.6, 0.6), RIVER_Z + rand(-0.4, 0.6), rand(0.5, 1.1), 0x2e2428, false);
  // Muelle
  const pier = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.3, 9), toon(0x3a2a1c)); pier.position.set(0, 0.05, RIVER_Z - 3.6); pier.receiveShadow = pier.castShadow = true; root.add(pier);
  for (const s of [-1, 1]) for (let k = 0; k < 4; k++) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 1.6, 6), toon(0x2a1c12)); p.position.set(s * 1.4, 0.2, RIVER_Z - 0.5 - k * 2.4); root.add(p); }
  // Colinas y rocas de ceniza
  for (let i = 0; i < 60; i++) {
    const x = rand(-37, 37), z = rand(-50, 14);
    if (d2(x, z, 0, 8) < 7 || Math.abs(x) < 3 && z < -40) continue;
    addRock(root, colliders, x, z, rand(0.6, 1.7), [0x4a3a3e, 0x3a2e34, 0x5a4a48][i % 3]);
  }
  for (let i = 0; i < 18; i++) { const s = rand(-1, 1) > 0 ? 1 : -1; addRock(root, [], s * rand(40, 55), rand(-50, 20), rand(3, 7), 0x2e2428, false); }
  for (let i = 0; i < 12; i++) addRock(root, [], rand(-55, 55), rand(20, 30), rand(3, 7), 0x2e2428, false);
  // Árboles muertos
  const tg = treeGeos(); const dead = [];
  for (let i = 0; i < 26; i++) { const x = rand(-36, 36), z = rand(-48, 12); if (d2(x, z, 0, 8) < 6) continue; dead.push({ x, z, s: rand(0.6, 1.1), ry: rand(0, 6) }); colliders.push({ x, z, r: 0.4 }); }
  instanced(root, tg.trunk, toon(0x1e1416), dead);

  // Faros: uno en la colina con avispas, uno dentro de espinas y uno escondido en niebla
  const beacons = [
    { x: -30, z: -26, kind: 'swarm' },
    { x: 29, z: -32, kind: 'thorns' },
    { x: 22, z: 4, kind: 'mist' },
  ].map((d) => {
    const b = makeBrazier(2.2); b.position.set(d.x, 0, d.z); root.add(b); colliders.push({ x: d.x, z: d.z, r: 0.7 });
    const bm = beam(0xffa040, 50, 0.9); bm.visible = false; b.add(bm);
    return { ...d, obj: b, beam: bm, lit: false };
  });
  // anillo de espinas alrededor del faro del este
  const B2 = beacons[1]; const thornSegs = [];
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * Math.PI * 2 + Math.PI / 4; const r = 4.2;
    const t = makeThorns(6.4, 1.4); t.position.set(B2.x + Math.cos(a) * r, 0, B2.z + Math.sin(a) * r); t.rotation.y = -a + Math.PI / 2; root.add(t);
    const cols = []; for (let j = -2; j <= 2; j++) { const ca = a + j * 0.19; const c = { x: B2.x + Math.cos(ca) * r, z: B2.z + Math.sin(ca) * r, r: 0.9 }; colliders.push(c); cols.push(c); }
    thornSegs.push({ obj: t, cols, burn: -1, done: false, x: t.position.x, z: t.position.z });
  }
  // niebla negra alrededor del tercer faro
  const B3 = beacons[2]; const mist = new THREE.Group(); mist.position.set(B3.x, 0, B3.z); root.add(mist);
  for (let i = 0; i < 26; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: G.sparks.mat.map, color: 0x08040a, transparent: true, opacity: 0.9, depthWrite: false }));
    const a = rand(0, 6.28), r = rand(0, 3.4); s.position.set(Math.cos(a) * r, rand(0.5, 3.5), Math.sin(a) * r); s.scale.setScalar(rand(3.5, 6)); s.userData.v = V3(Math.cos(a), 0.2, Math.sin(a)); mist.add(s);
  }
  const mistState = { gone: false, t: 0 }; const mistCol = { x: B3.x, z: B3.z, r: 3.2 }; colliders.push(mistCol);
  // Enjambres de avispas
  const swarms = [[-26, -21], [-33, -31], [-25, -31], [24, -24], [8, -30], [-12, -8]].map(([x, z]) => {
    const s = makeSwarm(); s.position.set(x, 0, z); root.add(s);
    return { obj: s, pos: V3(x, 0, z), home: V3(x, 0, z), alive: true, buzz: rand(0, 1) };
  });
  // Los indecisos corren detrás de una bandera
  const banner = new THREE.Group(); root.add(banner);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 4.5, 6), toon(0x2a1c12)); pole.position.y = 2.25; banner.add(pole);
  const cloth = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.3, 10, 4), toon(0xe8e0d0, { params: { side: THREE.DoubleSide }, unique: true })); cloth.position.set(-1.1, 3.6, 0); banner.add(cloth);
  const clothBase = cloth.geometry.attributes.position.array.slice();
  const runners = []; for (let i = 0; i < 10; i++) { const s = makeSoul(); root.add(s); runners.push(s); }
  // almas esperando en la orilla
  const crowd = [];
  for (let i = 0; i < 22; i++) { const s = makeSoul(); const x = rand(-16, 16); if (Math.abs(x) < 2.5) continue; s.position.set(x, 0, RIVER_Z + rand(1.5, 6)); s.rotation.y = Math.PI + rand(-0.4, 0.4); root.add(s); crowd.push(s); }
  // Barca de Caronte
  const boat = makeBoat(); boat.position.set(0, -0.35, -110); boat.rotation.y = 0; root.add(boat); boat.visible = false;
  const ash = new Particles(root, { max: 500, size: 0.16, color: 0xb8a8a0, additive: false, opacity: 0.8, drag: 0.5 });

  async function script() {
    sfx.loop('wind', 'wind', 0.14); sfx.loop('drone', 'dread', 0.22); sfx.loop('river', 'river', 0.12);
    P.lock = true; P.pose = { rz: Math.PI / 2, y: 0.35 };
    const v = G.virgil; v.obj.visible = true; v.follow = true; v.pos.set(P.pos.x + 2, 0, P.pos.z + 1);
    sfx.thunder(); G.flash('#ffd0b0', 0.4);
    await G.wait(1.2);
    for (let t = 0; t <= 1; t += 1 / 30) { P.pose = { rz: Math.PI / 2 * (1 - t), y: lerp(0.35, 0.8, t) }; await G.wait(1 / 40); }
    P.pose = null; P.lock = false;
    G.card('Antesala del Infierno', 'El río Aqueronte');
    await G.wait(3);
    await G.say('Virgilio', 'Caronte no cruza a nadie si no lo llamas. Prende los tres faros.', 4);
    goal();
  }
  const goal = () => G.goal(`Prende los 3 faros  ·  ${S.lit}/3`);
  async function boatArrives() {
    S.done = true; G.goal(''); boat.visible = true; sfx.whoosh(); sfx.rumble(2);
    G.cam.override = { pos: V3(0, 10, RIVER_Z + 10), look: V3(0, 0, RIVER_Z - 10), k: 1.5 }; P.lock = true;
    for (let t = 0; t <= 1; t += 1 / 80) { boat.position.z = lerp(-110, RIVER_Z - 12.5, 1 - (1 - t) ** 2); await G.wait(4 / 80); }
    await G.say('Caronte', '¡Tú, alma viva! ¡Apártate de los muertos!', 3.2);
    await G.say('Virgilio', 'Caronte, así lo quieren allá arriba. No preguntes más.', 3.6);
    G.cam.override = null; P.lock = false; S.boat = true;
    G.goal('Sube a la barca');
    await G.until(() => P.pos.z < RIVER_Z - 6.5);
    // Cruce del río
    P.lock = true; P.scripted = true; G.goal('');
    const v = G.virgil; v.follow = false;
    G.cam.override = { pos: V3(10, 9, RIVER_Z - 4), look: V3(0, 1, RIVER_Z - 14), k: 1 };
    for (let t = 0; t <= 1; t += 1 / 40) { P.pos.z = lerp(P.pos.z, RIVER_Z - 11, 0.15); P.y = lerp(P.y, 0.45, 0.2); await G.wait(1 / 40); }
    sfx.whoosh();
    for (let t = 0; t <= 1; t += 1 / 120) {
      boat.position.z -= 0.18; P.pos.z -= 0.18; P.y = 0.45; v.obj.position.set(boat.position.x + 0.8, 1.1, boat.position.z + 1.2);
      boat.userData.pole.rotation.x = Math.sin(t * 20) * 0.3;
      G.cam.override.pos.z -= 0.15; G.cam.override.look.z -= 0.18;
      if (t > 0.6 && !S.fading) { S.fading = true; G.next(); }
      await G.wait(1 / 60);
    }
  }
  function lightBeacon(b) {
    b.lit = true; lightBrazier(b.obj); b.beam.visible = true; S.lit++; sfx.ignite(); sfx.chime(); G.shake(0.2);
    G.sparks.burst(b.x, 4, b.z, 60, 7, 1, 0xffb050, 2); G.heal(1);
    if (S.lit >= 3) boatArrives(); else goal();
    if (S.lit === 1) G.say('Virgilio', 'Bien. Faltan dos. Mira las columnas de luz desde lejos.', 3.4);
  }
  function onBlast(p, R) {
    swarms.forEach((s) => {
      if (s.alive && inBlast(p, R, s.pos.x, s.pos.z, 0.8)) { s.alive = false; s.obj.visible = false; sfx.pop(); G.sparks.burst(s.pos.x, 1.2, s.pos.z, 40, 6, 0.6, 0xffd23a); }
    });
    thornSegs.forEach((t) => { if (!t.done && inBlast(p, R, t.x, t.z, 1.5)) { t.done = true; t.burn = 0; sfx.fire(); t.cols.forEach((c) => (c.off = true)); } });
    if (!mistState.gone && inBlast(p, R, B3.x, B3.z, 3)) { mistState.gone = true; mistCol.off = true; sfx.whoosh(); sfx.chime(); G.say('Virgilio', 'La luz deshace la niebla.', 2.2); return; }
    beacons.forEach((b) => {
      if (b.lit || !inBlast(p, R, b.x, b.z, 0.8)) return;
      if (b.kind === 'mist' && !mistState.gone) return;
      lightBeacon(b);
    });
  }
  return {
    bg: 0x241517, fog: 0x34201f, fogNear: 28, fogFar: 85,
    sun: { color: 0xffa070, i: 2.2, dir: [-0.6, 0.7, 0.4] }, hemi: { sky: 0x9a7a80, ground: 0x2a1818, i: 1.0 },
    S, beacons, swarms, spawn: { x: 0, z: 8, face: Math.PI }, colliders, ground,
    checkpoint: () => ({ x: 0, z: 6 }),
    start: () => script(),
    onBlast,
    update(dt) {
      beacons.forEach((b) => animateBrazier(b.obj, dt, G.embers));
      waterTex.offset.x += dt * 0.02; waterTex.offset.y += dt * 0.01;
      for (let i = 0; i < 2; i++) glint.emit(P.pos.x + rand(-30, 30), -0.25, RIVER_Z - rand(1, 30), rand(-0.3, 0.3), rand(0, 0.15), 0, rand(1, 2.5));
      glint.update(dt);
      // enjambres
      swarms.forEach((s) => {
        if (!s.alive) return;
        const dP = d2(P.pos.x, P.pos.z, s.pos.x, s.pos.z), dH = d2(s.home.x, s.home.z, s.pos.x, s.pos.z);
        const chase = dP < 9 && dH < 16 && !P.lock;
        const tx = chase ? P.pos.x : s.home.x + Math.cos(G.time * 0.7 + s.buzz * 6) * 2, tz = chase ? P.pos.z : s.home.z + Math.sin(G.time * 0.7 + s.buzz * 6) * 2;
        const dv = V3(tx - s.pos.x, 0, tz - s.pos.z); const l = dv.length();
        if (l > 0.1) s.pos.addScaledVector(dv.normalize(), Math.min(l, (chase ? 4.3 : 2) * dt));
        s.obj.position.copy(s.pos); animateSwarm(s.obj, dt, chase);
        if (chase) { s.buzz -= dt; if (s.buzz <= 0) { s.buzz = 0.25; sfx.buzz(); } }
        if (dP < 1.2) G.hurt(s.pos.x, s.pos.z, 1, 8);
      });
      // espinas quemándose
      thornSegs.forEach((t) => {
        if (t.burn < 0) return; t.burn += dt; const k = Math.max(0, 1 - t.burn / 1.3); t.obj.scale.set(1, k, 1);
        for (let i = 0; i < 4; i++) G.embers.emit(t.x + rand(-3, 3), rand(0, 1.4) * k, t.z + rand(-1, 1), rand(-0.4, 0.4), rand(2, 5), rand(-0.4, 0.4), rand(0.5, 1.1), 0xff9030);
        if (t.burn > 1.4) { t.obj.visible = false; t.burn = -1; }
      });
      if (mistState.gone && mist.visible) {
        mistState.t += dt; mist.children.forEach((s) => { s.position.addScaledVector(s.userData.v, dt * 4); s.material.opacity = Math.max(0, 0.9 - mistState.t); });
        if (mistState.t > 1) mist.visible = false;
      } else if (!mistState.gone) mist.children.forEach((s, i) => { s.position.y += Math.sin(G.time + i) * dt * 0.2; s.material.rotation += dt * 0.1 * (i % 2 ? 1 : -1); });
      // bandera y corredores
      const a = G.time * 0.55; const bx = Math.cos(a) * 13, bz = -20 + Math.sin(a) * 9;
      banner.position.set(bx, 0, bz); banner.rotation.y = -a;
      const cp = cloth.geometry.attributes.position;
      for (let i = 0; i < cp.count; i++) { const x = clothBase[i * 3]; cp.setZ(i, Math.sin(x * 2.5 + G.time * 8) * 0.18 * (1.1 - x / 2.2)); }
      cp.needsUpdate = true;
      runners.forEach((r, i) => {
        const ra = a - 0.12 - i * 0.07; r.position.set(Math.cos(ra) * (13 + Math.sin(i * 3) * 0.6), Math.abs(Math.sin(G.time * 9 + i)) * 0.25, -20 + Math.sin(ra) * (9 + Math.cos(i * 2) * 0.6));
        r.rotation.y = -ra + Math.PI;
      });
      crowd.forEach((s, i) => { s.position.y = Math.sin(G.time * 1.3 + i) * 0.08; });
      if (Math.random() < dt * 0.15) sfx.sigh();
      // ceniza que cae
      for (let i = 0; i < 3; i++) ash.emit(P.pos.x + rand(-18, 18), 10, P.pos.z + rand(-16, 12), rand(-0.3, 0.3), rand(-1.4, -0.8), rand(-0.3, 0.3), 8);
      ash.update(dt);
      if (boat.visible) { boat.position.y = -0.35 + Math.sin(G.time * 1.5) * 0.06; boat.rotation.z = Math.sin(G.time * 1.1) * 0.02; }
    },
  };
}

// =====================================================================
// 3. CÍRCULO I: EL LIMBO (y Minos, el juez)
// =====================================================================
function limbo(G) {
  const root = G.root, P = G.player, colliders = [];
  const CZ = -40, RADII = [7, 9.2, 11.4, 13.6, 15.8, 18, 20.2], STREAM = 23, GATEW = 1.6;
  const ARENA = { x: 0, z: -100, r: 12 };
  const S = { greeted: false, boss: 'none', exitOpen: false, cp: 0 };
  const doors = []; // puertas de cada muro (sur y norte)
  const ground = (x, z) => {
    const r = d2(x, z, 0, CZ);
    // muros del castillo
    for (let i = 0; i < RADII.length; i++) {
      if (Math.abs(r - RADII[i]) < 0.5) {
        if (Math.abs(x) > GATEW) return WALL;
        const north = z < CZ; const d = doors[i * 2 + (north ? 1 : 0)];
        if (d && !d.open) return WALL;
      }
    }
    if (z > 18 || Math.abs(x) > 34) return WALL;
    if (z < CZ - 22) {
      // pasillo y arena de Minos
      if (z > ARENA.z + ARENA.r - 1) return Math.abs(x) < 3 ? 0 : WALL;
      if (d2(x, z, ARENA.x, ARENA.z) < ARENA.r) return 0;
      return WALL;
    }
    return 0;
  };
  groundPlane(root, 90, 80, 0x5d7a58, 22, 0, -20, 5);
  // Río pequeño alrededor del castillo
  const stream = new THREE.Mesh(new THREE.RingGeometry(STREAM - 1.3, STREAM + 1.3, 80), new THREE.MeshBasicMaterial({ color: 0x8fb8c8, transparent: true, opacity: 0.55 }));
  stream.rotation.x = -Math.PI / 2; stream.position.set(0, 0.03, CZ); root.add(stream);
  // Muros del castillo
  const wallMat = toon(0xc8c0b0), roofMat = toon(0x6a5a8a), stoneDark = toon(0x8a8478);
  const merlons = [], towers = [], roofs = [];
  RADII.forEach((R, i) => {
    const gap = Math.asin(GATEW / R) + 0.02, h = 2.4 + i * 0.35;
    for (const [s, len] of [[gap, Math.PI - 2 * gap], [Math.PI + gap, Math.PI - 2 * gap]]) {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(R, R, h, Math.round(R * 6), 1, true, s, len), toon(0xc8c0b0, { params: { side: THREE.DoubleSide } }));
      w.position.set(0, h / 2, CZ); w.castShadow = true; w.receiveShadow = true; root.add(w);
      const n = Math.round((R * len) / 1.3);
      for (let k = 0; k <= n; k += 2) { const a = s + (k / n) * len; merlons.push({ x: Math.sin(a) * R, y: h + 0.25, z: CZ + Math.cos(a) * R, ry: a }); }
    }
    for (const north of [0, 1]) {
      const zz = CZ + (north ? -R : R);
      for (const sx of [-1, 1]) { towers.push({ x: sx * (GATEW + 0.5), y: 0, z: zz, sy: (h + 1.4) / 2 }); roofs.push({ x: sx * (GATEW + 0.5), y: h + 1.4 + 0.6, z: zz }); }
      const door = new THREE.Mesh(new THREE.BoxGeometry(GATEW * 2, h, 0.5), toon(0x5a4030)); door.position.set(0, h / 2, zz); door.castShadow = true; root.add(door);
      doors.push({ mesh: door, open: false, h, z: zz, north: !!north, t: 0 });
    }
  });
  instanced(root, new THREE.BoxGeometry(0.7, 0.5, 0.45), stoneDark, merlons, { shadow: false });
  instanced(root, new THREE.CylinderGeometry(0.75, 0.85, 2, 10), wallMat, towers.map((t) => ({ ...t, y: t.sy })));
  instanced(root, new THREE.ConeGeometry(1, 1.4, 10), roofMat, roofs);
  // Pasto alto y flores
  const tufts = [];
  for (let i = 0; i < 900; i++) { const x = rand(-34, 34), z = rand(-62, 18); if (ground(x, z) !== 0) continue; tufts.push({ x, z, s: rand(0.4, 1), ry: rand(0, 6) }); }
  instanced(root, new THREE.ConeGeometry(0.12, 0.7, 3), toon(0xffffff), tufts, { shadow: false, colors: () => [0x6f9a5a, 0x84ad66, 0x5a8a50][Math.floor(Math.random() * 3)] });
  for (let i = 0; i < 60; i++) { const x = rand(-30, 30), z = rand(-60, 15); if (ground(x, z) !== 0) continue; const f = glow(0xfff4c0, 0.5, 0.7); f.position.set(x, 0.25, z); root.add(f); }
  // Árboles redondos y suaves
  const tg = treeGeos(); const tr = [], lv = [];
  for (let i = 0; i < 40; i++) { const x = rand(-33, 33), z = rand(-60, 16); if (d2(x, z, 0, CZ) < STREAM + 3 || d2(x, z, 0, 12) < 6 || ground(x, z) !== 0) continue; const s = rand(0.7, 1.1); tr.push({ x, z, s, sy: s * 0.7 }); lv.push({ x, y: 3.2 * s, z, s: s * 1.5 }); colliders.push({ x, z, r: 0.45 }); }
  instanced(root, tg.trunk, toon(0x6a5a4a), tr); instanced(root, new THREE.IcosahedronGeometry(1.4, 1), toon(0x7ea870), lv);
  // Muelle de llegada y barca
  const boat = makeBoat(); boat.position.set(0, -0.35, 22); boat.rotation.y = Math.PI; root.add(boat);
  const water = new THREE.Mesh(new THREE.PlaneGeometry(200, 40), toon(0x2a3a40, { emissive: 0x05080a })); water.rotation.x = -Math.PI / 2; water.position.set(0, -0.35, 38); root.add(water);
  // Los cuatro poetas
  const poets = [[-3.2, CZ - 3.5, 0xe8d090], [-1.1, CZ - 4.8, 0xc0e0a0], [1.1, CZ - 4.8, 0xa0c8f0], [3.2, CZ - 3.5, 0xf0b0a0]].map(([x, z, c]) => {
    const p = makeVirgil(); p.position.set(x, 0, z); p.rotation.y = 0; root.add(p);
    p.userData.aura.material.color.setHex(c); p.traverse((o) => { if (o.isPointLight) o.intensity = 2; });
    return p;
  });
  // Arena de Minos (más oscura y roja)
  const arenaFloor = new THREE.Mesh(new THREE.CircleGeometry(ARENA.r + 0.5, 48), toon(0x4a2e30, { map: groundTex(11, 6), unique: true }));
  arenaFloor.rotation.x = -Math.PI / 2; arenaFloor.position.set(ARENA.x, 0.02, ARENA.z); arenaFloor.receiveShadow = true; root.add(arenaFloor);
  const corridor = new THREE.Mesh(new THREE.PlaneGeometry(6, 26), toon(0x4a3a38)); corridor.rotation.x = -Math.PI / 2; corridor.position.set(0, 0.015, -74); corridor.receiveShadow = true; root.add(corridor);
  const under = new THREE.Mesh(new THREE.PlaneGeometry(120, 90), toon(0x2a1a1e)); under.rotation.x = -Math.PI / 2; under.position.set(0, -0.02, -105); under.receiveShadow = true; root.add(under);
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * Math.PI * 2; if (Math.abs(Math.sin(a) * ARENA.r) < 3.5 && Math.cos(a) > 0) continue;
    const south = Math.cos(a) > 0.2, back = Math.cos(a) < -0.6; // del lado de la cámara: rocas bajitas para no tapar
    addRock(root, [], ARENA.x + Math.sin(a) * (ARENA.r + 1.4), ARENA.z + Math.cos(a) * (ARENA.r + 1.4), south ? rand(0.8, 1.3) : rand(1.5, 3), 0x3a2228, false).scale.y = south ? 0.6 : back ? 0.9 : rand(1.5, 3);
  }
  for (let z = -64; z > -86; z -= 2) for (const s of [-1, 1]) addRock(root, [], s * rand(4, 5), z, rand(1, 1.8), 0x4a3438, false).scale.y = rand(0.8, 1.5);
  const arenaBraz = [[-9, -94], [9, -94], [-9.5, -105], [9.5, -105]].map(([x, z]) => { const b = makeBrazier(1.4); b.position.set(x, 0, z); lightBrazier(b); root.add(b); colliders.push({ x, z, r: 0.6 }); return b; });
  const minos = makeMinos(); minos.scale.setScalar(0.7); minos.position.set(0, 0, ARENA.z - ARENA.r + 0.5); root.add(minos);
  const minosLight = new THREE.PointLight(0xff7a50, 90, 30, 1.4); minosLight.position.set(0, 11, ARENA.z - ARENA.r + 6); root.add(minosLight);
  const M = minos.userData; M.tail.forEach((t) => root.add(t)); root.add(M.tip); const BASE = V3(3.2, 2.2, ARENA.z - ARENA.r + 1.2);
  const tipPos = V3(0, 9, ARENA.z - 4);
  const aimMark = marker(0xff3020); aimMark.visible = false; root.add(aimMark);
  const wave = marker(0xff8a30); wave.visible = false; root.add(wave);
  const blockCol = { x0: -3, x1: 3, z0: ARENA.z + ARENA.r - 1.2, z1: ARENA.z + ARENA.r + 0.2, off: true }; colliders.push(blockCol);
  const pit = new THREE.Group(); pit.position.set(ARENA.x, 0.05, ARENA.z); pit.visible = false; root.add(pit);
  const pitDisk = new THREE.Mesh(new THREE.CircleGeometry(2.6, 32), basic(0x0a0414)); pitDisk.rotation.x = -Math.PI / 2; pit.add(pitDisk);
  const pitGlow = glow(0x9a5aff, 9, 0.7); pitGlow.position.y = 0.3; pit.add(pitGlow);
  const B = { hp: 3, state: 'idle', t: 2, count: 0, target: V3(), wave: -1, coil: 0 };

  function placeTail() {
    const ctrl = BASE.clone().lerp(tipPos, 0.5); ctrl.x += 4; ctrl.y += 6 + (B.state === 'stuck' ? -2 : 0);
    const n = M.tail.length;
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1), a = (1 - t) * (1 - t), b = 2 * (1 - t) * t, c = t * t;
      M.tail[i].position.set(BASE.x * a + ctrl.x * b + tipPos.x * c, BASE.y * a + ctrl.y * b + tipPos.y * c, BASE.z * a + ctrl.z * b + tipPos.z * c);
    }
    M.tip.position.copy(tipPos);
  }
  async function bossIntro() {
    S.boss = 'intro'; blockCol.off = false; P.lock = true; G.goal('');
    sfx.stopLoop('choir'); sfx.loop('dread', 'dread', 0.35);
    G.cam.override = { pos: V3(0, 8, ARENA.z + 8), look: V3(0, 8, ARENA.z - ARENA.r), k: 1.5 };
    sfx.growl(2.2); G.shake(0.4);
    await G.wait(1);
    await G.say('Minos', '¡Tú, que llegas al hospicio del dolor! ¡Mira bien cómo entras!', 3.6);
    await G.say('Virgilio', 'No lo dejes atraparte. ¡Esquiva su cola!', 2.6);
    G.cam.override = null; P.lock = false; S.boss = 'fight'; S.cp = 2;
    G.cam.lookOff = null;
    G.goal('Esquiva la cola de Minos');
    B.state = 'idle'; B.t = 1;
  }
  function bossUpdate(dt) {
    B.t -= dt;
    const aimTime = [0.7, 0.85, 1.1][B.hp - 1] ?? 1.1, need = B.hp === 3 ? 2 : 3;
    if (B.state === 'idle') {
      tipPos.lerp(V3(Math.sin(G.time) * 4, 8, ARENA.z - 3), 1 - Math.exp(-3 * dt));
      if (B.t <= 0) { B.state = 'aim'; B.t = aimTime; aimMark.visible = true; }
    } else if (B.state === 'aim') {
      if (B.t > 0.5) B.target.set(P.pos.x, 0, P.pos.z);
      aimMark.position.set(B.target.x, 0.08, B.target.z); const s = 2.4 * (1.4 - (B.t / aimTime) * 0.6); aimMark.scale.set(s, s, 1);
      aimMark.material.opacity = 0.6 + Math.sin(G.time * 25) * 0.4;
      tipPos.lerp(V3(B.target.x, 9, B.target.z), 1 - Math.exp(-8 * dt));
      if (B.t <= 0) { B.state = 'slam'; B.t = 0.14; }
    } else if (B.state === 'slam') {
      tipPos.lerp(V3(B.target.x, 0.7, B.target.z), 1 - Math.exp(-40 * dt));
      if (B.t <= 0) {
        tipPos.set(B.target.x, 0.7, B.target.z); aimMark.visible = false;
        sfx.slam(); G.shake(0.7); G.smoke.burst(B.target.x, 0.4, B.target.z, 22, 5, 0.9, 0x3a2a2a); G.embers.burst(B.target.x, 0.5, B.target.z, 30, 6, 0.6, 0xff7030, 2);
        if (d2(P.pos.x, P.pos.z, B.target.x, B.target.z) < 2.2 && P.y < 1) G.hurt(B.target.x, B.target.z, 1, 13);
        if (B.hp < 3) { B.wave = 0; wave.visible = true; wave.position.set(B.target.x, 0.1, B.target.z); B.waveC = B.target.clone(); }
        B.count++;
        if (B.count >= need) { B.state = 'stuck'; B.t = 3.4; B.count = 0; G.goal('¡Ahora! Golpea la cola con luz'); M.tipGlow.material.opacity = 0.9; sfx.growl(1.6); }
        else { B.state = 'lift'; B.t = 0.45; }
      }
    } else if (B.state === 'lift') {
      tipPos.lerp(V3(B.target.x, 9, B.target.z), 1 - Math.exp(-6 * dt));
      if (B.t <= 0) { B.state = 'aim'; B.t = aimTime; aimMark.visible = true; }
    } else if (B.state === 'stuck') {
      tipPos.y = 0.7 + Math.abs(Math.sin(G.time * 18)) * 0.15;
      M.tipGlow.material.opacity = 0.6 + Math.sin(G.time * 12) * 0.35;
      if (B.t <= 0) { B.state = 'lift'; B.t = 0.6; M.tipGlow.material.opacity = 0; G.goal('Esquiva la cola de Minos'); }
    } else if (B.state === 'hurt') {
      tipPos.lerp(V3(0, 12, ARENA.z - 8), 1 - Math.exp(-4 * dt));
      M.head.rotation.z = Math.sin(G.time * 30) * 0.08 * B.t;
      if (B.t <= 0) { M.head.rotation.z = 0; if (B.hp <= 0) bossDefeated(); else { B.state = 'idle'; B.t = 0.8; G.goal('Esquiva la cola de Minos'); } }
    } else if (B.state === 'coil') {
      B.coil += dt * 1.6; const a = B.coil * Math.PI * 2;
      tipPos.set(Math.cos(a) * 3.2, 4 + B.coil * 1.6, minos.position.z - 1.5 + Math.sin(a) * 2.4);
    }
    // onda expansiva
    if (B.wave >= 0) {
      B.wave += dt * 8; const r = B.wave; wave.scale.set(r, r, 1); wave.material.opacity = Math.max(0, 1 - r / 9);
      const dP = d2(P.pos.x, P.pos.z, B.waveC.x, B.waveC.z);
      if (Math.abs(dP - r) < 0.55 && P.y < 0.6 && r > 2.4) G.hurt(B.waveC.x, B.waveC.z, 1, 8);
      if (r > 9) { B.wave = -1; wave.visible = false; }
    }
    if (!P.lock && B.state !== 'coil') G.cam.override = { pos: V3(P.pos.x * 0.6, 11, P.pos.z + 18), look: V3(P.pos.x * 0.5, 2.5, P.pos.z - 9), k: 4 };
    placeTail();
    M.head.rotation.y = Math.atan2(P.pos.x - minos.position.x, P.pos.z - minos.position.z) * 0.5;
    M.eyes.forEach((e) => e.scale.setScalar(1.8 + Math.sin(G.time * 6) * 0.3));
  }
  async function bossDefeated() {
    B.state = 'coil'; B.coil = 0; G.goal(''); sfx.growl(2.5); G.shake(0.6);
    await G.wait(1.3);
    M.eyes.forEach((e) => e.material.opacity = 0.3);
    await G.say('Virgilio', 'Dos vueltas de cola: te manda al segundo círculo.', 3.2);
    G.cam.override = null; S.exitOpen = true; pit.visible = true; sfx.rumble(2); sfx.loop('storm', 'storm', 0.25);
    G.goal('Salta al hoyo del viento'); S.cp = 3;
  }
  function onBlast(p, R) {
    if (S.boss === 'fight' && B.state === 'stuck' && inBlast(p, R, tipPos.x, tipPos.z, 1.2)) {
      B.hp--; B.state = 'hurt'; B.t = 1.1; M.tipGlow.material.opacity = 0; G.flash('#ffffff', 0.5); sfx.growl(2); G.shake(0.6);
      G.sparks.burst(tipPos.x, 1, tipPos.z, 60, 8, 0.8, 0xffe0a0, 2);
      G.goal(B.hp > 0 ? `¡Le diste!  ·  quedan ${B.hp}` : '');
      if (B.hp === 2) G.say('Virgilio', '¡Cuidado con la onda! Rueda para pasarla.', 3);
    }
  }
  async function script() {
    sfx.loop('choir', 'choir', 0.2); sfx.loop('wind', 'wind', 0.06);
    const v = G.virgil; v.obj.visible = true; v.follow = true; v.pos.set(P.pos.x + 2, 0, P.pos.z + 1);
    G.card('Círculo I', 'Limbo');
    await G.wait(3);
    await G.say('Virgilio', 'Aquí viven los que no pecaron, pero nunca conocieron la fe. Ese es mi lugar.', 4.4);
    G.goal('Entra al castillo');
    await G.until(() => d2(P.pos.x, P.pos.z, 0, CZ) < 8);
    G.goal('');
    await G.until(() => d2(P.pos.x, P.pos.z, 0, CZ - 4) < 4.5);
    S.greeted = true; sfx.chime(); G.heal();
    poets.forEach((p) => p.userData.aura.scale.setScalar(5));
    await G.say('Virgilio', 'Homero, Horacio, Ovidio y Lucano. Los grandes poetas te saludan.', 3.8);
    S.cp = 1;
    G.goal('Sal por el norte y baja');
    await G.until(() => P.pos.z < ARENA.z + ARENA.r - 2.5);
    bossIntro();
  }
  return {
    bg: 0x2e3d38, fog: 0x3d4c46, fogNear: 28, fogFar: 85,
    sun: { color: 0xe8f0d8, i: 1.5, dir: [0.4, 1, 0.5] }, hemi: { sky: 0xa8c0b0, ground: 0x2a3028, i: 0.85 },
    S, B, tipPos, spawn: { x: 0, z: 12, face: Math.PI }, colliders, ground,
    checkpoint() {
      if (S.cp >= 2) {
        if (S.cp === 2) { B.hp = 3; B.state = 'idle'; B.t = 1.5; B.count = 0; aimMark.visible = false; M.tipGlow.material.opacity = 0; G.goal('Esquiva la cola de Minos'); }
        return { x: 0, z: ARENA.z + 9 };
      }
      return S.cp === 1 ? { x: 0, z: CZ - 2 } : { x: 0, z: 10 };
    },
    start: () => script(),
    onBlast,
    update(dt) {
      doors.forEach((d) => {
        const near = d2(P.pos.x, P.pos.z, 0, d.z) < 6.5 && (!d.north || S.greeted);
        if (near && !d.open) { d.open = true; sfx.rumble(0.8); }
        if (d.open && d.t < 1) { d.t = Math.min(1, d.t + dt * 1.6); d.mesh.position.y = d.h / 2 - d.t * (d.h + 0.1); }
      });
      // niebla más roja al bajar hacia Minos
      const k = clamp((-P.pos.z - 60) / 30, 0, 1);
      G.scene.fog.color.setRGB(lerp(0x3d / 255, 0x1e / 255, k), lerp(0x4c / 255, 0x0c / 255, k), lerp(0x46 / 255, 0x10 / 255, k), THREE.SRGBColorSpace);
      G.scene.background.copy(G.scene.fog.color);
      G.hemi.intensity = lerp(0.85, 0.5, k); G.sun.intensity = lerp(1.5, 0.6, k);
      arenaBraz.forEach((b) => animateBrazier(b, dt, G.embers));
      poets.forEach((p, i) => { p.userData.body.position.y = 0.4 + Math.sin(G.time * 1.5 + i) * 0.12; p.rotation.y = Math.atan2(P.pos.x - p.position.x, P.pos.z - p.position.z) * (S.greeted ? 1 : 0.3); });
      boat.position.y = -0.35 + Math.sin(G.time * 1.5) * 0.06;
      if (S.boss === 'fight') bossUpdate(dt); else placeTail();
      if (S.exitOpen) {
        pitGlow.scale.setScalar(9 + Math.sin(G.time * 4) * 1);
        for (let i = 0; i < 3; i++) { const a = rand(0, 6.28); G.sparks.emit(ARENA.x + Math.cos(a) * 2.4, 0.2, ARENA.z + Math.sin(a) * 2.4, -Math.sin(a) * 3, rand(2, 4), Math.cos(a) * 3, 0.8, 0xb08aff); }
        if (d2(P.pos.x, P.pos.z, ARENA.x, ARENA.z) < 2.2 && !S.leaving) { S.leaving = true; P.lock = true; sfx.whoosh(); G.next(); }
      }
    },
  };
}

// =====================================================================
// 4. CÍRCULO II: LA TORMENTA DE LOS AMANTES
// =====================================================================
function tormenta(G) {
  const root = G.root, P = G.player, colliders = [];
  // plataformas: x, z, radio, altura arriba
  const PL = [
    [0, 4, 6, 0, 'cp'], [0, -4.8, 2.4, 0], [0, -12, 4.5, 0], [-2, -29, 5, 1, 'cp'], [1.4, -34.8, 2.1, 1], [4.2, -37.6, 2.1, 1], [6, -41.5, 3.6, 1],
    [6, -57, 4.5, 2, 'cp'], [4, -63.5, 2.6, 2], [0, -73, 9, 2, 'cp'], [0, -99, 8, 3, 'cp'],
  ].map(([x, z, r, top, cp]) => ({ x, z, r, top, cp: !!cp }));
  const UP = [{ x: 0, z: -20.3, r: 2.7, h: 3.2 }, { x: 6, z: -49.2, r: 2.7, h: 4.4 }, { x: 0, z: -86.5, r: 2.8, h: 5.2 }];
  const rocks = [];
  const S = { cp: 0, gust: 0, gustOn: false, warn: false, dirX: -1, end: false, flashT: rand(3, 6) };
  const ground = (x, z) => { let h = ABYSS; for (const p of PL) if (d2(x, z, p.x, p.z) < p.r) h = Math.max(h, p.top); return h; };
  const updraft = (x, z) => { for (const u of UP) if (d2(x, z, u.x, u.z) < u.r) return u.h; return null; };
  const isSafe = (x, z) => PL.some((p) => d2(x, z, p.x, p.z) < p.r - 1.3);
  // Rocas flotantes
  const rockMat = toon(0x4c4060), rockTop = toon(0x5d5070, { map: groundTex(13, 3), unique: true });
  PL.forEach((p) => {
    const g = new THREE.CylinderGeometry(p.r, p.r * 0.55, 3.2, 20, 3); const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) { const y = pos.getY(i); if (y < 1.5) { const k = 1 + (Math.random() - 0.5) * 0.25; pos.setX(i, pos.getX(i) * k); pos.setZ(i, pos.getZ(i) * k); } }
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, rockMat); m.position.set(p.x, p.top - 1.6, p.z); m.castShadow = m.receiveShadow = true; root.add(m);
    const top = new THREE.Mesh(new THREE.CircleGeometry(p.r, 24), rockTop); top.rotation.x = -Math.PI / 2; top.position.set(p.x, p.top + 0.01, p.z); top.receiveShadow = true; root.add(top);
    const st = new THREE.Mesh(new THREE.ConeGeometry(p.r * 0.5, p.r * 1.6, 8), rockMat); st.rotation.x = Math.PI; st.position.set(p.x, p.top - 3.2 - p.r * 0.8, p.z); root.add(st);
  });
  // rocas para cubrirse del viento (viento viene del este, +x)
  [[2.4, -12.5, 1.1], [2.6, -27, 1.2], [8.2, -41, 1.1], [8.4, -57.5, 1.2], [5.5, -71, 1.1], [5.2, -78, 1.1], [3, -96, 1.2]].forEach(([x, z, r]) => {
    const top = ground(x, z); const m = addRock(root, colliders, x, z, r, 0x3a3048, true, top); m.scale.y = 1.8; rocks.push({ x, z, r });
  });
  // Corrientes de aire hacia arriba
  const upMat = new THREE.MeshBasicMaterial({ map: vGradTex('rgba(255,255,255,0)', 'rgba(255,255,255,0.8)'), color: 0xb89aff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, opacity: 0.35 });
  UP.forEach((u) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(u.r, u.r, 20, 20, 1, true), upMat); c.position.set(u.x, u.h - 8, u.z); root.add(c); });
  // Remolino gigante de almas al fondo
  const vortex = new Particles(root, { max: IS_MOBILE ? 1500 : 2600, size: 0.55, color: 0xd8b0ff });
  const vSeeds = []; for (let i = 0; i < vortex.max; i++) vSeeds.push([rand(0, 6.28), rand(30, 75), rand(-40, 10), rand(0.08, 0.2)]);
  const VC = V3(0, 0, -50);
  // Almas arrastradas que cruzan la plataforma grande (peligro)
  const streams = [{ z: -69.5, dir: 1, souls: [] }, { z: -77, dir: -1, souls: [] }];
  streams.forEach((s, si) => { for (let i = 0; i < 4; i++) { const so = makeSoul(0xe0b0ff, 0.6); so.rotation.z = -s.dir * Math.PI / 2.4; root.add(so); s.souls.push({ obj: so, x: -12 + i * 3 + si * 1.5 }); } });
  const lovers = makeLovers(); lovers.scale.setScalar(1.6); lovers.position.set(0, 3.4, -101); root.add(lovers);
  const wind = new Particles(root, { max: 500, size: 0.2, color: 0xe8dcff, drag: 0 });
  const flyers = []; for (let i = 0; i < 6; i++) { const s = makeSoul(0xc8a0ff, 0.45); s.visible = false; root.add(s); flyers.push({ obj: s, x: 0, z: 0, y: 0 }); }

  async function script() {
    sfx.loop('storm', 'storm', 0.32); sfx.loop('drone', 'dread', 0.18);
    const v = G.virgil; v.obj.visible = true; v.follow = true; v.pos.set(P.pos.x + 2, 0, P.pos.z + 1);
    P.y = 6; P.vy = -2; G.cam.dist = 13; G.cam.height = 17;
    G.card('Círculo II', 'La tormenta');
    await G.wait(3);
    await G.say('Virgilio', 'El viento arrastra a los que se dejaron llevar por el amor. Cúbrete tras las rocas.', 4.2);
    G.goal('Cruza la tormenta');
    await G.until(() => P.pos.z < -15.5);
    if (P.pos.z > -17) await G.say('Virgilio', 'Salta a la corriente: te llevará como una pluma.', 3);
  }
  async function finale() {
    S.end = true; P.lock = true; G.goal('');
    G.cam.override = { pos: V3(5, 7, -91), look: V3(0, 3.5, -101), k: 1.2 };
    sfx.chime();
    await G.say('Francesca', 'El amor nos llevó juntos a una misma muerte.', 3.8);
    await G.say('Francesca', 'No hay dolor más grande que recordar los días felices en la desgracia.', 4.4);
    // Dante se desmaya
    sfx.thunder(); G.flash('#ffffff', 0.7);
    for (let t = 0; t <= 1; t += 1 / 30) { P.pose = { rx: -t * Math.PI / 2, y: 0.8 - t * 0.5 }; await G.wait(1 / 40); }
    await G.say('', 'Y caí como cae un cuerpo muerto.', 3.4);
    await G.fade(1, 1.6);
    G.end();
  }
  return {
    bg: 0x140c26, fog: 0x1d1236, fogNear: 28, fogFar: 95,
    sun: { color: 0xa898ff, i: 1.4, dir: [0.8, 1, 0.3] }, hemi: { sky: 0x5a4a9a, ground: 0x0a0612, i: 0.8 },
    cam: { dist: 13, height: 17 },
    S, PL, spawn: { x: 0, z: 3, face: Math.PI }, colliders, ground, updraft, isSafe,
    checkpoint() { const p = PL.filter((q) => q.cp)[S.cp] || PL[0]; return { x: p.x, z: p.z + 1, y: p.top }; },
    start: () => script(),
    force(Pl) {
      if (!S.gustOn) return null;
      // ¿hay una roca entre el viento y Dante?
      const shelter = rocks.some((r) => r.x > Pl.pos.x && r.x - Pl.pos.x < 4 && Math.abs(r.z - Pl.pos.z) < r.r + 0.5);
      if (shelter) return null;
      return { x: S.dirX * (Pl.grounded ? 6 : 4.5), z: 0 };
    },
    update(dt) {
      // ciclo de ráfagas
      S.gust += dt; const T = 7.4;
      if (S.gust > T) S.gust = 0;
      const warn = S.gust > 4.2 && S.gust < 5.2, on = S.gust >= 5.2;
      if (warn && !S.warn) sfx.whoosh();
      S.warn = warn; S.gustOn = on && !S.end && !P.lock;
      document.getElementById('gust').classList.toggle('on', warn || on);
      const rate = on ? 60 : warn ? 15 : 3;
      for (let i = 0; i < rate * dt * 4; i++) wind.emit(P.pos.x + 16, rand(0, 5) + P.y, P.pos.z + rand(-14, 10), -rand(14, 22), 0, rand(-0.5, 0.5), 1.6);
      wind.update(dt);
      flyers.forEach((f, i) => {
        if (on && !f.obj.visible && Math.random() < dt * 2) { f.obj.visible = true; f.x = P.pos.x + 18; f.z = P.pos.z + rand(-10, 6); f.y = P.y + rand(1, 5); }
        if (f.obj.visible) { f.x -= dt * 16; f.obj.position.set(f.x, f.y + Math.sin(G.time * 3 + i), f.z); f.obj.rotation.z = Math.PI / 2.3; if (f.x < P.pos.x - 20) f.obj.visible = false; }
      });
      // checkpoints
      PL.forEach((p) => { if (p.cp && P.grounded && d2(P.pos.x, P.pos.z, p.x, p.z) < p.r - 1) { const idx = PL.filter((q) => q.cp).indexOf(p); if (idx > S.cp) S.cp = idx; } });
      // remolino
      for (let i = 0; i < vortex.max; i++) {
        const s = vSeeds[i]; s[0] += s[3] * dt * (60 / s[1]) * 6;
        const a = s[0], r = s[1] + Math.sin(a * 3 + i) * 3;
        vortex.pos[i * 3] = VC.x + Math.cos(a) * r; vortex.pos[i * 3 + 1] = s[2] + Math.sin(a * 2 + i) * 2; vortex.pos[i * 3 + 2] = VC.z + Math.sin(a) * r * 0.9;
        vortex.col[i * 3] = 0.75; vortex.col[i * 3 + 1] = 0.6; vortex.col[i * 3 + 2] = 1;
      }
      vortex.geo.attributes.position.needsUpdate = true; vortex.geo.attributes.color.needsUpdate = true;
      // corrientes de almas en la plataforma grande
      streams.forEach((s) => s.souls.forEach((so, i) => {
        so.x += s.dir * dt * 7; if (so.x > 12) so.x = -12; if (so.x < -12) so.x = 12;
        so.obj.position.set(so.x, 2 + Math.sin(G.time * 4 + i) * 0.2, s.z + Math.sin(G.time * 2 + i) * 0.6);
        if (Math.abs(so.x - P.pos.x) < 0.9 && Math.abs(so.obj.position.z - P.pos.z) < 0.9 && Math.abs(P.y - 2) < 1.5) G.hurt(so.x - s.dir, so.obj.position.z, 1, 10);
      }));
      // corrientes: chispas que suben
      UP.forEach((u) => { if (Math.random() < dt * 30) { const a = rand(0, 6.28), r = rand(0, u.r); G.sparks.emit(u.x + Math.cos(a) * r, u.h - 6, u.z + Math.sin(a) * r, 0, rand(5, 9), 0, 1.4, 0xc8a8ff); } });
      // relámpagos
      S.flashT -= dt;
      if (S.flashT <= 0) { S.flashT = rand(5, 10); G.flash('#d8d0ff', 0.35); G.hemi.intensity = 2.5; setTimeout(() => sfx.thunder(), 300); }
      G.hemi.intensity = damp(G.hemi.intensity, 0.8, 3, dt);
      // amantes
      lovers.rotation.y += dt * 1.2; lovers.position.y = 3.4 + Math.sin(G.time * 1.6) * 0.3;
      if (!S.end && d2(P.pos.x, P.pos.z, 0, -101) < 5) finale();
    },
  };
}

export const ZONES = [selva, embudo, aqueronte, limbo, tormenta];
