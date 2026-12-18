// Personajes y objetos, hechos con figuras 3D y material caricatura.
import { THREE, toon, basic, outline, shadows, glow, rand } from './engine.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
function mesh(geo, mat, x = 0, y = 0, z = 0) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); return m; }

const SKIN = 0xe9b796;

// ---------- Dante ----------
export function makeDante() {
  const g = new THREE.Group();
  const body = new THREE.Group(); g.add(body);
  const red = toon(0xb0182a), red2 = toon(0x7d0f1f), skin = toon(SKIN), laurel = toon(0x4f8a2e), dark = toon(0x2a1c1c);
  // túnica
  const robeProfile = [V(0, 0, 0), V(0.52, 0, 0), V(0.47, 0.25, 0), V(0.36, 0.75, 0), V(0.3, 1.1, 0), V(0.22, 1.32, 0), V(0, 1.36, 0)].map((v) => new THREE.Vector2(v.x, v.y));
  const robe = mesh(new THREE.LatheGeometry(robeProfile, 18), red); body.add(robe);
  const belt = mesh(new THREE.TorusGeometry(0.33, 0.045, 6, 18), toon(0x5b3a1c), 0, 0.82, 0); belt.rotation.x = Math.PI / 2; body.add(belt);
  // capa trasera
  const cape = mesh(new THREE.CylinderGeometry(0.3, 0.55, 1.15, 14, 1, true, Math.PI * 0.6, Math.PI * 0.8), red2, 0, 0.72, -0.02);
  cape.material = toon(0x7d0f1f, { params: { side: THREE.DoubleSide } }); body.add(cape); g.userData.cape = cape;
  // cabeza
  const head = new THREE.Group(); head.position.set(0, 1.58, 0); body.add(head); g.userData.head = head;
  head.add(mesh(new THREE.SphereGeometry(0.25, 18, 14), skin));
  const nose = mesh(new THREE.ConeGeometry(0.06, 0.2, 8), skin, 0, -0.02, 0.25); nose.rotation.x = Math.PI / 2 + 0.3; head.add(nose);
  const eyeM = basic(0x1a0d08);
  head.add(mesh(new THREE.SphereGeometry(0.03, 6, 6), eyeM, 0.09, 0.04, 0.22), mesh(new THREE.SphereGeometry(0.03, 6, 6), eyeM, -0.09, 0.04, 0.22));
  // gorro rojo con orejeras (el clásico de Dante)
  const hood = mesh(new THREE.SphereGeometry(0.29, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.62), red, 0, 0.03, -0.02); head.add(hood);
  const flap = mesh(new THREE.BoxGeometry(0.5, 0.42, 0.12), red, 0, -0.12, -0.2); head.add(flap);
  const capTop = mesh(new THREE.SphereGeometry(0.17, 12, 8), red, 0, 0.22, -0.08); capTop.scale.set(1, 0.7, 1.3); head.add(capTop);
  const wreath = mesh(new THREE.TorusGeometry(0.29, 0.04, 6, 20), laurel, 0, 0.1, 0); wreath.rotation.x = Math.PI / 2 - 0.15; head.add(wreath);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2; if (Math.abs(Math.sin(a) - 1) < 0.15) continue;
    const leaf = mesh(new THREE.SphereGeometry(0.06, 6, 4), laurel, Math.cos(a) * 0.3, 0.12 + Math.sin(a) * 0.04, Math.sin(a) * 0.3);
    leaf.scale.set(1, 0.4, 1.8); leaf.rotation.y = -a; head.add(leaf);
  }
  // brazos
  const arm = (side) => {
    const a = new THREE.Group(); a.position.set(0.34 * side, 1.25, 0); body.add(a);
    const sleeve = mesh(new THREE.CapsuleGeometry(0.1, 0.42, 4, 10), red, 0, -0.26, 0); a.add(sleeve);
    const hand = mesh(new THREE.SphereGeometry(0.09, 10, 8), skin, 0, -0.56, 0); a.add(hand);
    a.rotation.z = 0.15 * side; return a;
  };
  g.userData.armL = arm(1); g.userData.armR = arm(-1);
  // lámpara (se ve hasta que Virgilio la da)
  const lamp = new THREE.Group(); lamp.position.set(0, -0.68, 0.06); g.userData.armR.add(lamp);
  const brass = toon(0xc8913a, { emissive: 0x3a2205 });
  lamp.add(mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.05, 10), brass, 0, -0.2, 0));
  lamp.add(mesh(new THREE.ConeGeometry(0.13, 0.12, 10), brass, 0, 0.08, 0));
  for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2; lamp.add(mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.26, 4), brass, Math.cos(a) * 0.1, -0.06, Math.sin(a) * 0.1)); }
  const core = mesh(new THREE.SphereGeometry(0.075, 10, 8), basic(0xfff1c0), 0, -0.07, 0); core.userData.noOutline = true; lamp.add(core);
  const lg = glow(0xffc46b, 1.6, 0.9); lg.position.y = -0.07; lamp.add(lg);
  lamp.visible = false; g.userData.lamp = lamp; g.userData.lampGlow = lg;
  // sombra suave falsa
  outline(body); shadows(body);
  g.userData.body = body;
  return g;
}

// ---------- Virgilio (espíritu que guía) ----------
export function makeVirgil() {
  const g = new THREE.Group(); const body = new THREE.Group(); g.add(body);
  const robe = toon(0x9fb8dc, { emissive: 0x203a70, ei: 0.4 }), skin = toon(0xf3e2d2, { emissive: 0x6070a0, ei: 0.4 }), laurel = toon(0x8fd16a, { emissive: 0x2f6a20, ei: 0.6 });
  const prof = [V(0, 0, 0), V(0.5, 0.05, 0), V(0.34, 0.8, 0), V(0.24, 1.3, 0), V(0, 1.36, 0)].map((v) => new THREE.Vector2(v.x, v.y));
  body.add(mesh(new THREE.LatheGeometry(prof, 16), robe));
  const head = mesh(new THREE.SphereGeometry(0.24, 16, 12), skin, 0, 1.58, 0); body.add(head);
  const beard = mesh(new THREE.ConeGeometry(0.17, 0.35, 10), toon(0xeef2ff, { emissive: 0x8090c0, ei: 0.5 }), 0, 1.4, 0.13); beard.rotation.x = Math.PI; body.add(beard);
  const wreath = mesh(new THREE.TorusGeometry(0.25, 0.05, 6, 18), laurel, 0, 1.7, 0); wreath.rotation.x = Math.PI / 2 - 0.1; body.add(wreath);
  const arm = mesh(new THREE.CapsuleGeometry(0.09, 0.5, 4, 8), robe, 0.32, 1.1, 0.05); arm.rotation.z = 0.3; body.add(arm);
  const arm2 = arm.clone(); arm2.position.x = -0.32; arm2.rotation.z = -0.3; body.add(arm2);
  outline(body);
  const aura = glow(0x8fb8ff, 3.2, 0.35); aura.position.y = 1; g.add(aura);
  const pl = new THREE.PointLight(0x9cc0ff, 3, 7, 1.6); pl.position.set(0, 3, 1); g.add(pl);
  g.userData.body = body; g.userData.aura = aura;
  return g;
}

// ---------- Fieras (leopardo, león, loba) ----------
function spotTex(base, spot) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  x.fillStyle = base; x.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 46; i++) {
    const px = Math.random() * 128, py = Math.random() * 128, r = 3 + Math.random() * 5;
    x.strokeStyle = spot; x.lineWidth = 2.4; x.beginPath(); x.arc(px, py, r, 0.3, Math.PI * 1.7); x.stroke();
    x.fillStyle = spot; x.beginPath(); x.arc(px + r * 0.2, py, r * 0.25, 0, 7); x.fill();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
export function makeBeast(kind) {
  const P = {
    leopardo: { col: 0xd9a441, len: 1.5, h: 0.75, thick: 0.34, eye: 0xffe14a, spots: true, tail: 1.3 },
    leon: { col: 0xc98a3d, len: 1.7, h: 0.95, thick: 0.46, eye: 0xffa020, mane: 0x6b3412, tail: 1.1 },
    loba: { col: 0x6c6670, len: 1.6, h: 0.85, thick: 0.3, eye: 0xff2a2a, tail: 0.9, thin: true },
  }[kind];
  const g = new THREE.Group(); const body = new THREE.Group(); g.add(body);
  const furMat = P.spots ? toon(0xffffff, { map: spotTex('#d9a441', '#2a1606'), unique: true }) : toon(P.col);
  const torso = mesh(new THREE.CapsuleGeometry(P.thick, P.len, 6, 12), furMat, 0, P.h, 0); torso.rotation.x = Math.PI / 2; body.add(torso);
  if (P.thin) { torso.scale.set(0.9, 1, 1.15); const ribs = mesh(new THREE.SphereGeometry(P.thick * 0.9, 10, 8), toon(0x55505a), 0, P.h - 0.05, 0.25); ribs.scale.set(1, 1.1, 1.4); body.add(ribs); }
  const head = new THREE.Group(); head.position.set(0, P.h + 0.25, P.len / 2 + P.thick * 0.7); body.add(head);
  head.add(mesh(new THREE.SphereGeometry(P.thick * 0.95, 14, 10), furMat));
  const snout = mesh(new THREE.BoxGeometry(P.thick * 0.9, P.thick * 0.7, P.thick * 1.1), furMat, 0, -P.thick * 0.2, P.thick * 0.8); body.add(snout); head.add(snout);
  snout.position.set(0, -P.thick * 0.2, P.thick * 0.8);
  const nose = mesh(new THREE.SphereGeometry(P.thick * 0.18, 8, 6), toon(0x1a0e0a), 0, -P.thick * 0.05, P.thick * 1.38); head.add(nose);
  const ear = (s) => { const e = mesh(new THREE.ConeGeometry(P.thick * 0.32, P.thick * (P.thin ? 0.9 : 0.6), 6), furMat, s * P.thick * 0.55, P.thick * 0.75, -P.thick * 0.1); e.rotation.z = -s * 0.3; head.add(e); };
  ear(1); ear(-1);
  if (P.mane) {
    const maneMat = toon(P.mane);
    const mane = mesh(new THREE.IcosahedronGeometry(P.thick * 1.65, 1), maneMat, 0, 0.05, -P.thick * 0.35); mane.scale.set(1, 1.05, 0.8); head.add(mane);
    const pos = mane.geometry.attributes.position; for (let i = 0; i < pos.count; i++) { const k = 1 + Math.random() * 0.25; pos.setXYZ(i, pos.getX(i) * k, pos.getY(i) * k, pos.getZ(i) * k); }
    mane.geometry.computeVertexNormals();
  }
  // ojos brillantes
  const eyeMat = basic(P.eye);
  const eyes = [];
  for (const s of [1, -1]) {
    const e = mesh(new THREE.SphereGeometry(P.thick * 0.13, 8, 6), eyeMat, s * P.thick * 0.4, P.thick * 0.2, P.thick * 0.8); e.userData.noOutline = true; head.add(e);
    const gl = glow(P.eye, P.thick * 1.6, 0.9); gl.position.copy(e.position); head.add(gl); eyes.push(gl);
  }
  // patas
  const legs = [];
  const legGeo = new THREE.CapsuleGeometry(P.thick * 0.28, P.h * 0.75, 4, 8);
  for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
    const pivot = new THREE.Group(); pivot.position.set(sx * P.thick * 0.6, P.h, sz * P.len * 0.42); body.add(pivot);
    const leg = mesh(legGeo, furMat, 0, -P.h * 0.5, 0); pivot.add(leg);
    const paw = mesh(new THREE.SphereGeometry(P.thick * 0.3, 8, 6), furMat, 0, -P.h + 0.06, 0.04); paw.scale.set(1, 0.6, 1.3); pivot.add(paw);
    legs.push(pivot);
  }
  // cola en segmentos
  const tail = new THREE.Group(); tail.position.set(0, P.h + 0.1, -P.len / 2 - P.thick * 0.6); body.add(tail);
  let parent = tail; const segs = [];
  for (let i = 0; i < 6; i++) {
    const s = new THREE.Group(); s.position.z = i === 0 ? 0 : -P.tail / 6; parent.add(s);
    s.add(mesh(new THREE.SphereGeometry(P.thick * 0.17 * (1 - i * 0.08), 6, 5), i === 5 && P.mane ? toon(P.mane) : furMat));
    segs.push(s); parent = s;
  }
  tail.rotation.x = 0.5;
  outline(body); shadows(body);
  g.userData = { body, head, legs, segs, eyes, P, t: Math.random() * 10 };
  return g;
}
export function animateBeast(b, dt, speed, crouch = 0) {
  const u = b.userData; u.t += dt * (2 + speed * 1.6);
  const s = Math.min(1, speed / 6);
  u.legs.forEach((l, i) => { l.rotation.x = Math.sin(u.t + (i === 0 || i === 3 ? 0 : Math.PI)) * 0.8 * s; });
  u.body.position.y = Math.abs(Math.sin(u.t)) * 0.12 * s - crouch * 0.35;
  u.body.rotation.x = crouch * 0.12;
  u.segs.forEach((sg, i) => { sg.rotation.y = Math.sin(u.t * 0.7 + i * 0.6) * 0.25; sg.rotation.x = -0.08; });
  u.head.rotation.x = -crouch * 0.25 + Math.sin(u.t * 0.5) * 0.04;
}

// ---------- Almas (fantasmas pálidos) ----------
const ghostMat = new THREE.MeshBasicMaterial({ color: 0xbfd3e6, transparent: true, opacity: 0.38, depthWrite: false, blending: THREE.AdditiveBlending });
export function makeSoul(color = 0xbfd3e6, op = 0.38) {
  const g = new THREE.Group();
  const m = color === 0xbfd3e6 && op === 0.38 ? ghostMat : new THREE.MeshBasicMaterial({ color, transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending });
  const b = mesh(new THREE.ConeGeometry(0.38, 1.4, 10, 1, true), m, 0, 0.7, 0); b.rotation.x = Math.PI; g.add(b);
  g.add(mesh(new THREE.SphereGeometry(0.22, 10, 8), m, 0, 1.55, 0));
  const gl = glow(color, 2.2, 0.25); gl.position.y = 1; g.add(gl);
  g.userData.t = Math.random() * 10;
  return g;
}

// ---------- Brasero (para prender con la luz) ----------
export function makeBrazier(tall = 1) {
  const g = new THREE.Group();
  const stone = toon(0x4b4148), iron = toon(0x2b2326);
  g.add(mesh(new THREE.CylinderGeometry(0.45, 0.6, 0.3, 8), stone, 0, 0.15, 0));
  g.add(mesh(new THREE.CylinderGeometry(0.22, 0.3, 1.1 * tall, 8), stone, 0, 0.3 + 0.55 * tall, 0));
  const bowl = mesh(new THREE.CylinderGeometry(0.6, 0.3, 0.35, 10), iron, 0, 0.95 + 1.1 * tall - 0.4, 0); g.add(bowl);
  const coal = mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.05, 10), toon(0x1a1012, { emissive: 0x000000, unique: true }), 0, bowl.position.y + 0.16, 0); g.add(coal);
  outline(g); shadows(g, true, true);
  const top = bowl.position.y + 0.3;
  const fire = new THREE.Group(); fire.position.y = top; fire.visible = false; g.add(fire);
  const f1 = glow(0xff7a1a, 2.4, 0.95), f2 = glow(0xffd36b, 1.2, 1), f3 = glow(0xff4a10, 4.5, 0.35); f2.position.y = 0.15; f1.position.y = 0.3; fire.add(f3, f1, f2);
  const light = new THREE.PointLight(0xff8a2a, 0, 12, 1.5); light.position.y = top + 0.6; g.add(light);
  g.userData = { fire, flames: [f1, f2, f3], light, top, coal, lit: false, t: Math.random() * 10 };
  return g;
}
export function lightBrazier(b) { b.userData.lit = true; b.userData.fire.visible = true; b.userData.coal.material.emissive.setHex(0xff3a08); }
export function animateBrazier(b, dt, particles) {
  const u = b.userData; if (!u.lit) return; u.t += dt;
  const f = 1 + Math.sin(u.t * 17) * 0.08 + Math.sin(u.t * 7.3) * 0.08;
  u.flames[0].scale.setScalar(2.4 * f); u.flames[1].scale.setScalar(1.2 * (2 - f)); u.flames[2].scale.setScalar(4.5 * f);
  u.light.intensity = 30 * f;
  if (particles && Math.random() < dt * 22) {
    const p = new THREE.Vector3(); b.getWorldPosition(p);
    particles.emit(p.x + rand(-0.3, 0.3), p.y + u.top + 0.1, p.z + rand(-0.3, 0.3), rand(-0.3, 0.3), rand(1.5, 3), rand(-0.3, 0.3), rand(0.6, 1.3), Math.random() < 0.5 ? 0xffa040 : 0xff6020);
  }
}

// ---------- Árbol oscuro (para instanciar) ----------
export function treeGeos() {
  const trunk = new THREE.CylinderGeometry(0.18, 0.42, 4.5, 7, 6);
  const p = trunk.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i); const k = (y + 2.25) / 4.5;
    p.setX(i, p.getX(i) + Math.sin(k * 3.1) * 0.3 * k); p.setZ(i, p.getZ(i) + Math.cos(k * 2.3) * 0.2 * k);
  }
  trunk.translate(0, 2.25, 0); trunk.computeVertexNormals();
  const leaves = new THREE.IcosahedronGeometry(1.4, 1);
  const lp = leaves.attributes.position; const seen = new Map();
  for (let i = 0; i < lp.count; i++) {
    const key = `${lp.getX(i).toFixed(2)},${lp.getY(i).toFixed(2)},${lp.getZ(i).toFixed(2)}`;
    if (!seen.has(key)) seen.set(key, 0.8 + Math.random() * 0.35);
    const k = seen.get(key); lp.setXYZ(i, lp.getX(i) * k, lp.getY(i) * k * 0.85, lp.getZ(i) * k);
  }
  leaves.computeVertexNormals();
  return { trunk, leaves };
}

// ---------- Rocas ----------
export function rockGeo(r = 1, seed = 0, detail = 1) {
  const g = new THREE.IcosahedronGeometry(r, detail); const p = g.attributes.position;
  const map = new Map();
  for (let i = 0; i < p.count; i++) {
    const key = `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`;
    if (!map.has(key)) map.set(key, 0.75 + Math.random() * 0.45);
    const k = map.get(key); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * 0.8, p.getZ(i) * k);
  }
  g.computeVertexNormals(); return g;
}

// ---------- Espinas (se queman con la luz) ----------
export function makeThorns(w = 6, d = 1.6) {
  const g = new THREE.Group();
  const mat = toon(0x3d1420), mat2 = toon(0x5c1a28);
  const n = Math.round(w * d * 9);
  const geo = new THREE.ConeGeometry(0.09, 1, 4);
  for (let i = 0; i < n; i++) {
    const c = mesh(geo, i % 3 ? mat : mat2, rand(-w / 2, w / 2), 0, rand(-d / 2, d / 2));
    const h = rand(0.8, 2.4); c.scale.set(1, h, 1); c.position.y = h * 0.45;
    c.rotation.set(rand(-0.7, 0.7), rand(0, 6), rand(-0.7, 0.7)); g.add(c);
  }
  for (let i = 0; i < w * 2; i++) {
    const t = mesh(new THREE.TorusGeometry(rand(0.4, 0.8), 0.05, 4, 10, Math.PI * 1.4), mat, rand(-w / 2, w / 2), rand(0.3, 1.4), rand(-d / 2, d / 2));
    t.rotation.set(rand(0, 6), rand(0, 6), rand(0, 6)); g.add(t);
  }
  shadows(g, true, false);
  return g;
}

// ---------- Avispas (enjambre) ----------
export function makeSwarm() {
  const n = 34; const geo = new THREE.BufferGeometry(); const pos = new Float32Array(n * 3);
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({ color: 0xffd23a, size: 0.22, transparent: true, depthWrite: false });
  const pts = new THREE.Points(geo, mat); pts.frustumCulled = false;
  const g = new THREE.Group(); g.add(pts);
  const core = glow(0xffb020, 2.2, 0.35); g.add(core);
  const seeds = []; for (let i = 0; i < n; i++) seeds.push([rand(0, 6.3), rand(0.6, 1.4), rand(2, 5), rand(-0.6, 0.6)]);
  g.userData = { pos, geo, seeds, t: 0, core };
  return g;
}
export function animateSwarm(s, dt, agitated) {
  const u = s.userData; u.t += dt * (agitated ? 2 : 1);
  u.seeds.forEach(([a, r, sp, yo], i) => {
    const t = u.t * sp + a;
    u.pos[i * 3] = Math.cos(t) * r * (1 + Math.sin(t * 1.7) * 0.3);
    u.pos[i * 3 + 1] = 1.2 + yo + Math.sin(t * 2.3) * 0.35;
    u.pos[i * 3 + 2] = Math.sin(t * 1.1) * r;
  });
  u.geo.attributes.position.needsUpdate = true;
}

// ---------- Caronte y su barca ----------
export function makeBoat() {
  const g = new THREE.Group();
  const wood = toon(0x3a2618), wood2 = toon(0x24170f);
  // medio cilindro acostado: la parte de abajo es el casco
  const hull = mesh(new THREE.CylinderGeometry(1.4, 1.4, 6.5, 14, 1, false, Math.PI / 2, Math.PI), wood, 0, 0.75, 0);
  hull.rotation.set(-Math.PI / 2, 0, 0); hull.scale.set(1, 1, 0.55);
  g.add(hull);
  const deck = mesh(new THREE.BoxGeometry(2.4, 0.12, 5.6), wood2, 0, 0.72, 0); g.add(deck);
  const prow = mesh(new THREE.ConeGeometry(0.6, 1.8, 6), wood, 0, 1.3, 3.4); prow.rotation.x = -Math.PI / 2 - 0.6; g.add(prow);
  const lantern = glow(0xff6a2a, 2.2, 0.9); lantern.position.set(0, 2.4, 3.6); g.add(lantern);
  // Caronte
  const ch = new THREE.Group(); ch.position.set(0, 0.78, -2); g.add(ch);
  const cloak = toon(0x1b1720);
  const prof = [V(0, 0, 0), V(0.6, 0, 0), V(0.42, 1.2, 0), V(0.3, 2, 0), V(0, 2.1, 0)].map((v) => new THREE.Vector2(v.x, v.y));
  ch.add(mesh(new THREE.LatheGeometry(prof, 14), cloak));
  const hd = mesh(new THREE.SphereGeometry(0.3, 12, 10), toon(0x8a7a70), 0, 2.3, 0.05); ch.add(hd);
  const hood = mesh(new THREE.SphereGeometry(0.38, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.6), cloak, 0, 2.35, -0.05); ch.add(hood);
  const beard = mesh(new THREE.ConeGeometry(0.28, 0.8, 8), toon(0xdddddd), 0, 1.85, 0.2); beard.rotation.x = Math.PI; ch.add(beard);
  for (const s of [1, -1]) { const e = glow(0xff3a10, 0.7, 1); e.position.set(s * 0.11, 2.35, 0.3); ch.add(e); }
  const pole = mesh(new THREE.CylinderGeometry(0.05, 0.05, 6, 6), wood2, 0.5, 2, 0.3); pole.rotation.z = 0.25; ch.add(pole);
  outline(g); shadows(g);
  g.userData = { charon: ch, pole };
  return g;
}

// ---------- Minos, el juez ----------
export function makeMinos() {
  const g = new THREE.Group();
  const skin = toon(0x5a3a52), robe = toon(0x2a1630), gold = toon(0xd2a13a, { emissive: 0x3a2000 });
  const body = new THREE.Group(); g.add(body);
  // trono de roca
  const throne = mesh(new THREE.BoxGeometry(9, 5, 4), toon(0x2b2028), 0, 2.5, -2); body.add(throne);
  const back = mesh(new THREE.BoxGeometry(8, 9, 1.5), toon(0x2b2028), 0, 6.5, -3.5); body.add(back);
  // cuerpo sentado
  const torso = mesh(new THREE.CylinderGeometry(1.6, 2.6, 5, 12), robe, 0, 7, -1.5); body.add(torso);
  const head = new THREE.Group(); head.position.set(0, 10.4, -1.2); body.add(head);
  head.add(mesh(new THREE.SphereGeometry(1.25, 16, 12), skin));
  const jaw = mesh(new THREE.BoxGeometry(1.7, 0.9, 1.2), skin, 0, -0.75, 0.55); head.add(jaw);
  const crown = mesh(new THREE.CylinderGeometry(1.1, 1.25, 0.8, 8, 1, true), gold, 0, 1.0, 0); crown.material = toon(0xd2a13a, { emissive: 0x3a2000, params: { side: THREE.DoubleSide } }); head.add(crown);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; const sp = mesh(new THREE.ConeGeometry(0.18, 0.6, 4), gold, Math.cos(a) * 1.12, 1.6, Math.sin(a) * 1.12); head.add(sp); }
  const eyes = [];
  for (const s of [1, -1]) { const e = mesh(new THREE.SphereGeometry(0.2, 8, 6), basic(0xff3020), s * 0.45, 0.15, 1.08); e.userData.noOutline = true; head.add(e); const gl = glow(0xff3020, 1.8, 1); gl.position.copy(e.position); head.add(gl); eyes.push(gl); }
  // brazos sobre el trono
  for (const s of [1, -1]) {
    const a = mesh(new THREE.CapsuleGeometry(0.6, 3.2, 4, 10), skin, s * 2.6, 6.5, 0); a.rotation.x = -0.9; a.rotation.z = s * 0.2; body.add(a);
    const h = mesh(new THREE.SphereGeometry(0.75, 10, 8), skin, s * 2.9, 5.2, 1.6); body.add(h);
  }
  outline(body); shadows(body, true, false);
  // cola: segmentos independientes (se colocan desde el código del jefe)
  const tail = [];
  const tailMat = toon(0x6a3c58);
  for (let i = 0; i < 26; i++) {
    const r = 0.75 - i * 0.022;
    const m = mesh(new THREE.SphereGeometry(r, 10, 8), tailMat); m.castShadow = true; g.add(m); tail.push(m);
  }
  const tip = new THREE.Group(); g.add(tip);
  const stinger = mesh(new THREE.ConeGeometry(0.45, 1.4, 8), toon(0xff5a3a, { emissive: 0x8a1a08, ei: 1, unique: true }), 0, -0.6, 0); stinger.rotation.x = Math.PI; tip.add(stinger);
  const tipGlow = glow(0xff6a3a, 3, 0.0); tip.add(tipGlow);
  tail.forEach((t) => outline(t));
  g.userData = { head, eyes, tail, tip, tipGlow, stinger, body };
  return g;
}

// ---------- Francesca y Paolo ----------
export function makeLovers() {
  const g = new THREE.Group();
  const a = makeSoul(0xff9ad0, 0.55), b = makeSoul(0xffc0a0, 0.55);
  a.position.x = 0.35; b.position.x = -0.35; b.rotation.y = Math.PI;
  g.add(a, b);
  const gl = glow(0xff7ab8, 6, 0.4); gl.position.y = 1; g.add(gl);
  return g;
}
