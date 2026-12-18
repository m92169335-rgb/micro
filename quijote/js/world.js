// Muñecos de madera tallada, animales y piezas de la maqueta.
import * as THREE from './three.module.min.js';
import { M, cloth, woolM, paint, bookM, R, rnd, lerp, clamp } from './lib.js';

const V3 = THREE.Vector3;
export function mk(geo, mat, parent, x = 0, y = 0, z = 0, shadow = true) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z);
  m.castShadow = shadow; m.receiveShadow = true;
  parent && parent.add(m); return m;
}
export function grp(parent, x = 0, y = 0, z = 0) { const g = new THREE.Group(); g.position.set(x, y, z); parent && parent.add(g); return g; }
export const ell = (rx, ry, rz, ws = 20, hs = 14) => { const g = new THREE.SphereGeometry(1, ws, hs); g.scale(rx, ry, rz); return g; };
export const cyl = (r0, r1, h, s = 14) => new THREE.CylinderGeometry(r0, r1, h, s);
export const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
// irregularidad "tallada a mano": mueve un poco los vértices
export function carve(geo, amt = .012) {
  const p = geo.attributes.position, seen = new Map();
  for (let i = 0; i < p.count; i++) {
    const k = `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`;
    let o = seen.get(k); if (!o) { o = [R(-amt, amt), R(-amt, amt), R(-amt, amt)]; seen.set(k, o); }
    p.setXYZ(i, p.getX(i) + o[0], p.getY(i) + o[1], p.getZ(i) + o[2]);
  }
  geo.computeVertexNormals(); return geo;
}
function lathe(prof, seg = 18) { return new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), seg); }
function tubeG(pts, r, seg = 16, rad = 6) { return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), seg, r, rad, false); }
function woolClump(parent, color, n, sx, sy, sz, r0 = .05, r1 = .09, x = 0, y = 0, z = 0) {
  const g = grp(parent, x, y, z), m = woolM(color);
  for (let i = 0; i < n; i++) { const r = R(r0, r1); mk(ell(r, r * R(.8, 1.1), r, 10, 8), m, g, R(-sx, sx), R(-sy, sy), R(-sz, sz)); }
  return g;
}

/* =============================================================
   MUÑECO DE MADERA (persona)
   alto de referencia 1.8; el pie toca y=0; mira hacia +z local
   ============================================================= */
const JOINTS = ['root', 'hips', 'spine', 'neck', 'head', 'shL', 'elL', 'shR', 'elR', 'hipL', 'knL', 'hipR', 'knR'];
export function person(o = {}) {
  const P = { kind: 'person', o, J: {}, cur: {}, tgt: {}, cyc: null, phase: 0, speak: 0, blink: 0 };
  const w = o.w ?? 1, skin = o.skin || '#f6d2bb';
  const faceM = skin === '#f6d2bb' ? M.woodFace : paint(skin, .7);
  const top = cloth(o.top || '#8a6d4b'), bot = cloth(o.bottom || '#5a4636');
  const root = new THREE.Group(); P.root = root;
  const body = grp(root); P.body = body; body.scale.setScalar(o.s ?? 1);
  const hips = grp(body, 0, .8, 0); P.J.hips = hips;
  const spine = grp(hips, 0, .04, 0); P.J.spine = spine;
  // torso: barril de tela o de hojalata
  const tr = o.belly ? [[.17, 0], [.25, .1], [.28, .25], [.25, .4], [.18, .52], [.08, .57]] : [[.14, 0], [.16, .12], [.17, .3], [.17, .44], [.13, .53], [.06, .57]];
  const tg = lathe(tr.map(([r, y]) => [r * w, y]), 18); tg.scale(1, 1, .8);
  mk(carve(tg, .006), o.armor ? M.tin : top, spine, 0, 0, 0);
  if (o.armor) { // peto con remaches y cinturón
    mk(cyl(.18 * w, .18 * w, .05, 16), cloth('#5b3a22'), spine, 0, .05, 0).scale.z = .82;
    for (const a of [-.6, 0, .6]) mk(ell(.012, .012, .012, 6, 4), M.brass, spine, Math.sin(a) * .15 * w, .38, Math.cos(a) * .14 * w);
  }
  if (o.apron) mk(box(.26 * w, .4, .02), cloth(o.apron), spine, 0, -.12, .2 * w * .8);
  if (o.cape) { const cg = new THREE.PlaneGeometry(.42 * w, .85, 4, 6); const p = cg.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, -.03 * Math.cos(p.getX(i) * 6) - .02 * (p.getY(i) + .4)); cg.computeVertexNormals(); const c = mk(cg, cloth(o.cape), spine, 0, .12, -.15 * w); c.material = c.material.clone(); c.material.side = THREE.DoubleSide; P.cape = c; }
  if (o.skirt) mk(carve(lathe([[.15 * w, .05], [.24 * w, -.25], [.3 * w, -.62], [.31 * w, -.66]], 18), .01), cloth(o.skirt), hips, 0, 0, 0);
  if (o.sash) mk(cyl(.175 * w, .175 * w, .07, 16), cloth(o.sash), spine, 0, .08, 0).scale.z = .82;
  if (o.mirrors) for (let i = 0; i < 9; i++) { const a = -.9 + (i % 3) * .9, yy = .14 + Math.floor(i / 3) * .13; const m = mk(new THREE.CircleGeometry(.035, 12), M.mirror, spine, Math.sin(a) * .175 * w, yy, Math.cos(a) * .145 * w); m.lookAt(m.position.clone().multiplyScalar(3).setY(yy)); }
  if (o.moon) { const s = mk(new THREE.CircleGeometry(.17, 24), paint('#f4f1e6', .4), spine, .05, .3, .2); const c = mk(new THREE.CircleGeometry(.12, 24), paint('#d9d0b4', .4), spine, .09, .33, .201); c.scale.x = .7; }
  // cuello y cabeza
  const neck = grp(spine, 0, .56, 0); P.J.neck = neck;
  mk(cyl(.045, .05, .08, 10), faceM, neck, 0, .03, 0);
  const head = grp(neck, 0, .07, 0); P.J.head = head;
  const hs = o.headS ?? 1, hr = .15 * hs;
  const hg = ell(hr * (o.headW ?? .92), hr * (o.headH ?? 1.18), hr, 26, 18); carve(hg, .006);
  mk(hg, faceM, head, 0, hr * 1.1, 0);
  const fy = hr * 1.1, fz = hr * .93;
  // nariz
  const nl = o.nose ?? 1;
  const ng = ell(.03 * (o.noseW ?? 1), .035, .05 * nl, 12, 10); ng.translate(0, 0, .02 * nl);
  const nose = mk(ng, M.nose, head, 0, fy - .01, fz - .01); nose.rotation.x = o.noseDown ? .35 : .1;
  // ojos de cuenta
  P.eyes = [];
  for (const s of [-1, 1]) {
    const e = mk(ell(.021, .021, .016, 12, 10), M.bead, head, s * .055 * (o.eyeGap ?? 1), fy + .035, fz - .018, false); P.eyes.push(e);
    const b = mk(box(.06, .012, .015), M.carve, head, s * .058, fy + .085 + (o.browUp ?? 0), fz - .022, false); b.rotation.z = s * (o.browAng ?? -.15); P['brow' + (s < 0 ? 'L' : 'R')] = b;
    if (!o.noEars) mk(ell(.022, .04, .018, 10, 8), faceM, head, s * hr * .9, fy + .01, -.005);
  }
  // boca: ranura tallada
  const mouth = mk(new THREE.TorusGeometry(.03, .007, 6, 14, Math.PI), M.mouth, head, 0, fy - .068, fz - .025, false);
  mouth.rotation.z = Math.PI; mouth.scale.y = o.smile ?? .6; P.mouth = mouth;
  if (o.cheeks) for (const s of [-1, 1]) mk(ell(.028, .02, .01, 10, 8), paint('#e48f80', .6), head, s * .085, fy - .03, fz - .05, false);
  // pelo, barba, bigote
  if (o.hair) { const hh = new THREE.SphereGeometry(hr * 1.04, 20, 12, 0, Math.PI * 2, 0, Math.PI * .5); hh.scale(.95, 1.1, 1.02); const h = mk(carve(hh, .01), woolM(o.hair), head, 0, fy + .03, -.012); h.rotation.x = -.35; }
  if (o.longHair) woolClump(head, o.longHair, 14, .1, .08, .03, .04, .065, 0, fy - .06, -.09);
  if (o.beard) { const bc = woolClump(head, o.beard, o.beardN ?? 10, .05, .05 * (o.beardL ?? 1), .03, .025, .045, 0, fy - .1 - .03 * (o.beardL ?? 1), fz - .07); bc.scale.y = o.beardL ?? 1; }
  if (o.mustache) for (const s of [-1, 1]) { const m = mk(ell(.04, .012, .015, 10, 6), woolM(o.mustache), head, s * .035, fy - .045, fz - .02, false); m.rotation.z = s * -.35; }
  // sombreros
  P.hatG = grp(head, 0, fy, 0);
  setHat(P, o.hat, o.hatColor);
  // brazos
  for (const s of [-1, 1]) {
    const k = s < 0 ? 'L' : 'R';
    const sh = grp(spine, s * .2 * w, .5, 0); P.J['sh' + k] = sh;
    mk(ell(.065, .065, .065), o.armor ? M.tin : top, sh);
    mk(cyl(.045, .04, .3, 10), o.armor ? M.tin : top, sh, 0, -.15, 0);
    const el = grp(sh, 0, -.3, 0); P.J['el' + k] = el;
    mk(cyl(.038, .032, .27, 10), o.armor ? M.tin : top, el, 0, -.13, 0);
    const hand = grp(el, 0, -.29, 0); P['hand' + k] = hand;
    mk(carve(ell(.045, .055, .035, 12, 10), .004), faceM, hand);
    mk(ell(.016, .032, .016, 8, 6), faceM, hand, s * -.035, .005, .02).rotation.z = s * .5;
  }
  // piernas
  for (const s of [-1, 1]) {
    const k = s < 0 ? 'L' : 'R';
    const hp = grp(hips, s * .09 * Math.min(w, 1.4), 0, 0); P.J['hip' + k] = hp;
    mk(cyl(.06, .05, .42, 10), o.armor ? M.tin : bot, hp, 0, -.21, 0);
    const kn = grp(hp, 0, -.42, 0); P.J['kn' + k] = kn;
    mk(cyl(.048, .04, .34, 10), o.stockings ? cloth(o.stockings) : (o.armor ? M.tin : bot), kn, 0, -.17, 0);
    mk(carve(box(.09, .06, .17), .004), o.shoes ? paint(o.shoes) : M.woodDark, kn, 0, -.36, .035);
  }
  hips.add(new THREE.Object3D()); // ancla
  // objeto en la mano derecha
  P.itemG = grp(P.handR, 0, -.02, 0);
  setItem(P, o.item);
  P.J.root = root;
  for (const j of JOINTS) { P.cur[j] = [0, 0, 0]; P.tgt[j] = [0, 0, 0]; }
  return P;
}
export function setHat(P, hat, color) {
  const g = P.hatG; while (g.children.length) g.remove(g.children[0]);
  P.hat = hat; if (!hat) return;
  const hr = .15 * (P.o.headS ?? 1);
  if (hat === 'beret') { mk(carve(ell(.17, .05, .17), .01), cloth(color || '#4a3b2c'), g, -.02, .13, -.01).rotation.z = .2; mk(cyl(.01, .01, .03, 6), cloth(color || '#4a3b2c'), g, -.02, .19, 0); }
  else if (hat === 'helmet') { // morrión de hojalata de Quijote
    const hm = new THREE.SphereGeometry(hr * 1.12, 20, 12, 0, Math.PI * 2, 0, Math.PI * .55); mk(carve(hm, .006), M.tin, g, 0, .02, -.01);
    mk(cyl(hr * 1.35, hr * 1.35, .012, 22), M.tin, g, 0, .03, 0);
    mk(box(.012, .09, .17), M.tin, g, 0, .16, -.01);
    const vis = mk(new THREE.TorusGeometry(hr * 1.06, .01, 6, 18, Math.PI * .8), M.tin, g, 0, .03, 0); vis.rotation.x = Math.PI / 2; vis.rotation.z = Math.PI * .1;
  } else if (hat === 'bacia') { // bacía de barbero (o yelmo de Mambrino)
    const b = mk(lathe([[0, 0], [.1, .005], [.14, .06], [.15, .1], [.22, .11], [.23, .12]], 22), M.brass, g, 0, .2, 0); b.rotation.x = Math.PI; b.position.y = .22;
    const cut = mk(box(.07, .03, .02), M.black, g, 0, .1, .23); cut.visible = false;
  } else if (hat === 'goldhelm') {
    mk(carve(new THREE.SphereGeometry(hr * 1.18, 22, 12, 0, Math.PI * 2, 0, Math.PI * .58), .004), M.gold, g, 0, .01, -.01);
    mk(cyl(hr * 1.2, hr * 1.25, .03, 22), M.gold, g, 0, .0, 0);
    const pl = woolClump(g, '#c63b2f', 9, .03, .1, .02, .025, .04, 0, .3, -.05); pl.rotation.x = -.4;
    for (let i = 0; i < 5; i++) mk(ell(.013, .013, .013, 8, 6), paint('#3a7ad8', .2), g, Math.sin(i * 1.2 - 2.4) * hr * 1.2, .03, Math.cos(i * 1.2 - 2.4) * hr * 1.2);
  } else if (hat === 'hood') { const h = new THREE.ConeGeometry(.2, .42, 16, 1, true); mk(carve(h, .01), cloth(color || '#2b2420'), g, 0, .16, -.03).material.side = THREE.DoubleSide; }
  else if (hat === 'wizard') { mk(new THREE.ConeGeometry(.17, .5, 16), cloth(color || '#2e2a66'), g, 0, .34, -.01).rotation.z = .12; mk(cyl(.24, .24, .02, 22), cloth(color || '#2e2a66'), g, 0, .1, 0); for (let i = 0; i < 6; i++) mk(new THREE.OctahedronGeometry(.018), M.gold, g, R(-.08, .08), R(.18, .45), R(.07, .12)); }
  else if (hat === 'crown') { const c = mk(cyl(.13, .12, .07, 14, 1), M.gold, g, 0, .18, 0); for (let i = 0; i < 7; i++) mk(new THREE.ConeGeometry(.018, .05, 6), M.gold, g, Math.sin(i * .9) * .125, .24, Math.cos(i * .9) * .125); c.material = M.gold; }
  else if (hat === 'kerchief') { const k = new THREE.SphereGeometry(hr * 1.08, 18, 10, 0, Math.PI * 2, 0, Math.PI * .62); mk(carve(k, .008), cloth(color || '#b9473a'), g, 0, .0, -.02).rotation.x = -.25; }
  else if (hat === 'cap') { mk(carve(ell(.15, .07, .16), .008), cloth(color || '#6a4b2f'), g, 0, .12, -.01); }
  else if (hat === 'wide') { mk(cyl(.3, .3, .015, 24), cloth(color || '#3a2e24'), g, 0, .12, 0); mk(cyl(.13, .15, .12, 16), cloth(color || '#3a2e24'), g, 0, .18, 0); }
  else if (hat === 'plume') { mk(cyl(.15, .16, .08, 16), cloth(color || '#7a1f2b'), g, 0, .14, 0); woolClump(g, '#f2efe6', 6, .02, .06, .02, .02, .035, .08, .25, -.03); }
  else if (hat === 'helmetFull') { const hm = new THREE.SphereGeometry(hr * 1.2, 20, 14); hm.scale(1, 1.1, 1); mk(carve(hm, .004), M.tin, g, 0, .0, 0); mk(box(.2, .02, .02), M.black, g, 0, .03, .17); woolClump(g, color || '#f4f0e0', 7, .02, .07, .02, .025, .04, 0, .24, -.03); }
  else if (hat === 'blindfold') { mk(cyl(hr * .98, hr * .98, .05, 20), cloth('#2a2a2a'), g, 0, .035, .005); }
  else if (hat === 'skull') { const k = new THREE.SphereGeometry(hr * 1.06, 20, 14); k.scale(.95, 1.2, 1.02); mk(carve(k, .006), paint('#f1ece0', .8), g, 0, .0, .003); for (const s of [-1, 1]) mk(ell(.034, .03, .02, 10, 8), M.black, g, s * .055, .035, .14); mk(ell(.014, .02, .01, 8, 6), M.black, g, 0, -.02, .16); for (let i = 0; i < 5; i++) mk(box(.008, .025, .01), M.black, g, -.04 + i * .02, -.075, .14); mk(new THREE.ConeGeometry(.21, .5, 14, 1, true), cloth('#1a1616'), g, 0, .1, -.05).material.side = THREE.DoubleSide; }
  else if (hat === 'horns') { for (const s of [-1, 1]) { const h = mk(new THREE.ConeGeometry(.03, .14, 8), paint('#c8372d', .5), g, s * .08, .14, 0); h.rotation.z = -s * .4; } mk(carve(ell(.15, .06, .15), .006), cloth('#7a1a14'), g, 0, .09, -.01); }
  else if (hat === 'halo') { const r = mk(new THREE.TorusGeometry(.1, .012, 6, 20), M.gold, g, 0, .24, -.02); r.rotation.x = Math.PI / 2; for (const s of [-1, 1]) { const w = mk(ell(.04, .22, .12, 10, 8), cloth('#f8f4ee'), g, s * .14, -.22, -.18); w.rotation.z = s * .35; } }
  else if (hat === 'jester') { for (const s of [-1, 0, 1]) { const c = mk(new THREE.ConeGeometry(.05, .26, 8), cloth([ '#c8372d', '#e9c46a', '#2f4a8a'][s + 1]), g, s * .08, .22, -.02); c.rotation.z = -s * .7; mk(ell(.02, .02, .02, 8, 6), M.brass, g, s * .17, s ? .3 : .37, -.02); } mk(carve(ell(.155, .07, .16), .006), cloth('#e9c46a'), g, 0, .1, -.01); }
  else if (hat === 'wreath') { for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; mk(ell(.025, .02, .025, 8, 6), paint(i % 2 ? '#f4f1e6' : '#e48f80', .6), g, Math.sin(a) * .13, .1, Math.cos(a) * .13); } }
  else if (hat === 'mask') { mk(box(.2, .09, .04), M.black, g, 0, .03, .14); mk(new THREE.ConeGeometry(.2, .45, 14, 1, true), cloth('#efe9dc'), g, 0, .1, -.03).material.side = THREE.DoubleSide; }
}
export function setItem(P, item) {
  const g = P.itemG; while (g.children.length) g.remove(g.children[0]);
  P.item = item; if (!item) return;
  if (item === 'lance') { const l = grp(g); l.rotation.x = Math.PI / 2; mk(cyl(.014, .018, 2.4, 8), M.woodRaw, l, 0, .6, 0); mk(new THREE.ConeGeometry(.03, .14, 8), M.tin, l, 0, 1.86, 0); P.lance = l; }
  else if (item === 'staff') mk(cyl(.018, .02, 1.5, 8), M.woodRaw, g, 0, .2, 0);
  else if (item === 'cane') { mk(cyl(.025, .025, 1.1, 8), M.woodDark, g, 0, -.1, 0); }
  else if (item === 'belt') { const b = mk(tubeG([new V3(0, 0, 0), new V3(.05, -.15, .05), new V3(0, -.35, .1), new V3(-.05, -.5, .05)], .012, 12, 5), cloth('#4a2c1a'), g); }
  else if (item === 'book') { const b = mk(box(.14, .19, .05), bookM('#7a2a22'), g, 0, -.04, .06); b.rotation.x = .3; }
  else if (item === 'sword') { mk(box(.025, .7, .008), M.tin, g, 0, .35, 0); mk(box(.14, .02, .03), M.brass, g, 0, .02, 0); }
  else if (item === 'torch') { mk(cyl(.02, .025, .5, 8), M.woodDark, g, 0, .15, 0); const f = mk(new THREE.ConeGeometry(.05, .14, 8), M.fire, g, 0, .45, 0, false); P.flame = f; }
  else if (item === 'basin') { const b = mk(lathe([[0, 0], [.1, .005], [.14, .06], [.15, .1], [.22, .11], [.23, .12]], 22), M.brass, g, 0, -.05, .05); }
  else if (item === 'parasol') { mk(cyl(.012, .012, 1.1, 6), M.woodDark, g, 0, .5, 0); mk(new THREE.ConeGeometry(.45, .18, 12, 1, true), cloth('#d9c79a'), g, 0, 1.05, 0).material.side = THREE.DoubleSide; }
  else if (item === 'letter') { mk(box(.12, .16, .005), M.paper, g, 0, -.04, .05); }
  else if (item === 'cup') { mk(cyl(.04, .03, .08, 10), M.brass, g, 0, .02, .03); }
  else if (item === 'shield') { const s = mk(cyl(.24, .24, .03, 20), M.tin, g, 0, .1, .1); s.rotation.x = Math.PI / 2; }
  else if (item === 'shears') { mk(box(.02, .18, .01), M.tin, g, 0, -.02, .02).rotation.z = .2; mk(box(.02, .18, .01), M.tin, g, 0, -.02, .02).rotation.z = -.2; }
}

/* =============================================================
   ANIMALES (de perfil, miran a +z local)
   ============================================================= */
export function horse(o = {}) {
  const P = { kind: 'horse', o, J: {}, phase: 0, cyc: null };
  const root = new THREE.Group(); P.root = root;
  const body = grp(root); P.body = body; body.scale.setScalar(o.s ?? 1);
  const coat = o.wood ? M.woodRaw : paint(o.color || '#d9cdb8', .8);
  const L = (o.legL ?? 1) * .8, thin = o.thin ? .82 : 1, bh = .95 * L;
  const torso = grp(body, 0, bh, 0); P.torso = torso;
  const bg = ell(.27 * thin, .29 * thin, .62, 22, 14); carve(bg, .012);
  mk(bg, coat, torso);
  if (o.thin) for (let i = 0; i < 4; i++) { const r = mk(new THREE.TorusGeometry(.2, .012, 5, 16, Math.PI * .9), coat, torso, 0, -.02, -.1 + i * .1); r.rotation.y = Math.PI / 2; r.rotation.z = Math.PI * 1.05; }
  // cuello y cabeza
  const neck = grp(torso, 0, .1, .48); P.J.neck = neck; neck.rotation.x = o.donkey ? .9 : .65;
  mk(carve(cyl(.11 * thin, .19 * thin, .6, 12), .01), coat, neck, 0, .26, 0);
  const head = grp(neck, 0, .56, 0); P.J.head = head; head.rotation.x = 0;
  const hl = o.donkey ? .36 : .42;
  const hg = ell(.095, .11, hl / 2, 14, 10); hg.translate(0, 0, hl / 2 - .03); carve(hg, .006);
  mk(hg, coat, head);
  mk(ell(.065, .07, .05), paint(o.muzzle || '#8f7d6c', .8), head, 0, -.01, hl - .04);
  for (const s of [-1, 1]) {
    mk(ell(.022, .022, .016, 10, 8), M.bead, head, s * .07, .04, .07, false);
    const ear = mk(new THREE.ConeGeometry(.03, o.donkey ? .22 : .1, 6), coat, head, s * .045, .1 + (o.donkey ? .06 : 0), -.02);
    ear.rotation.z = s * -.3; ear.rotation.x = -.2;
  }
  if (!o.donkey) { const mane = woolClump(neck, o.mane || '#8a7a68', 10, .02, .25, .03, .03, .05, 0, .28, -.08); }
  else mk(box(.02, .4, .05), woolM('#3a3330'), neck, 0, .28, -.1);
  // cola
  const tail = grp(torso, 0, .1, -.56); P.J.tail = tail; tail.rotation.x = 2.6;
  woolClump(tail, o.mane || '#8a7a68', 8, .03, .18, .03, .03, .05, 0, .2, 0);
  // patas
  P.legs = [];
  for (const [sx, sz] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) {
    const up = grp(torso, sx * .13 * thin, -.12, sz * .38);
    mk(carve(cyl(.085, .055, .45 * L, 10), .006), coat, up, 0, -.22 * L, 0);
    const lo = grp(up, 0, -.45 * L, 0);
    mk(cyl(.045, .04, .38 * L, 10), coat, lo, 0, -.19 * L, 0);
    mk(cyl(.05, .058, .07, 10), M.black, lo, 0, -.38 * L, 0);
    P.legs.push({ up, lo, front: sz > 0, side: sx });
  }
  // silla de montar
  P.seat = grp(torso, 0, .24 * thin, -.02);
  if (o.saddle !== false && !o.wood) { mk(carve(box(.34, .05, .36), .006), cloth(o.saddle || '#7a2e22'), torso, 0, .23 * thin, -.02); }
  if (o.wood) { // Clavileño: clavija en la frente
    mk(cyl(.02, .02, .14, 8), M.woodDark, head, 0, .11, .05);
  }
  return P;
}
export function lion() {
  const P = horse({ color: '#c9933c', s: .9, legL: .62, saddle: false, mane: '#8a4a1c', muzzle: '#d9b080' });
  P.kind = 'lion';
  // melena grande
  woolClump(P.J.head, '#8a4a1c', 22, .14, .14, .08, .05, .08, 0, .02, .02);
  P.J.neck.rotation.x = .35; P.headBase = .2;
  return P;
}
export function sheep(color = '#f1ece0') {
  const root = new THREE.Group(), body = grp(root);
  woolClump(body, color, 9, .16, .07, .1, .07, .1, 0, .3, 0);
  const h = mk(ell(.06, .07, .09), M.black, body, 0, .34, .19);
  for (const s of [-1, 1]) mk(ell(.01, .01, .01, 6, 4), M.bead, body, s * .035, .37, .25, false);
  for (const [x, z] of [[-.07, .1], [.07, .1], [-.07, -.1], [.07, -.1]]) mk(cyl(.018, .018, .22, 6), M.black, body, x, .11, z);
  return { kind: 'sheep', root, body, J: {} };
}

/* =============================================================
   POSES: articulaciones con objetivo y "salto" de stop motion
   ============================================================= */
export function pose(P, tgt, snap = false) {
  for (const k in tgt) { P.tgt[k] = tgt[k].slice(); if (snap) P.cur[k] = tgt[k].slice(); }
}
export const POSE = {
  stand: { hips: [0, 0, 0], spine: [0, 0, 0], neck: [0, 0, 0], head: [0, 0, 0], shL: [0, 0, .12], shR: [0, 0, -.12], elL: [-.2, 0, 0], elR: [-.2, 0, 0], hipL: [0, 0, 0], hipR: [0, 0, 0], knL: [0, 0, 0], knR: [0, 0, 0] },
  ride: { hipL: [-1.35, 0, .35], hipR: [-1.35, 0, -.35], knL: [1.45, 0, 0], knR: [1.45, 0, 0], shL: [-.4, 0, .15], elL: [-.7, 0, 0], shR: [-.4, 0, -.15], elR: [-.7, 0, 0] },
  lance: { shR: [-.25, 0, -.2], elR: [-1.15, 0, 0] },
  charge: { spine: [.25, 0, 0], neck: [-.1, 0, 0], shR: [-.3, 0, -.15], elR: [-1.3, 0, 0], shL: [-.6, 0, .2], elL: [-.6, 0, 0] },
  point: { shR: [-1.5, 0, -.1], elR: [-.05, 0, 0] },
  pointL: { shL: [-1.5, 0, .1], elL: [-.05, 0, 0] },
  armsUp: { shL: [-2.7, 0, .3], shR: [-2.7, 0, -.3], elL: [-.2, 0, 0], elR: [-.2, 0, 0] },
  wave: { shR: [-2.6, 0, -.3], elR: [-.5, 0, 0] },
  hipsHands: { shL: [.1, 0, .6], elL: [-1.8, 0, 0], shR: [.1, 0, -.6], elR: [-1.8, 0, 0] },
  shrug: { shL: [-.2, 0, .7], elL: [-1.4, 0, 0], shR: [-.2, 0, -.7], elR: [-1.4, 0, 0], head: [0, 0, .2] },
  think: { shR: [-.8, 0, -.2], elR: [-2.2, 0, 0], head: [-.15, 0, .1] },
  bow: { spine: [.6, 0, 0], neck: [.3, 0, 0], shL: [.3, 0, .1], shR: [-.6, 0, -.3], elR: [-1.2, 0, 0] },
  kneel: { hips: [0, 0, 0], hipL: [-1.6, 0, 0], knL: [1.6, 0, 0], hipR: [.1, 0, 0], knR: [1.6, 0, 0] },
  sit: { hipL: [-1.5, 0, .1], hipR: [-1.5, 0, -.1], knL: [1.5, 0, 0], knR: [1.5, 0, 0] },
  read: { shL: [-.9, 0, .4], elL: [-1.4, 0, 0], shR: [-.9, 0, -.4], elR: [-1.4, 0, 0], head: [.35, 0, 0], neck: [.2, 0, 0] },
  scared: { shL: [-1.2, 0, .5], elL: [-1.8, 0, 0], shR: [-1.2, 0, -.5], elR: [-1.8, 0, 0], spine: [-.15, 0, 0], head: [-.2, 0, 0] },
  laugh: { spine: [-.2, 0, 0], head: [-.4, 0, 0], shL: [.2, 0, .3], shR: [.2, 0, -.3], elL: [-1.4, 0, 0], elR: [-1.4, 0, 0] },
  sleep: { head: [.5, 0, .3], neck: [.3, 0, 0], shL: [0, 0, .05], shR: [0, 0, -.05], elL: [-.1, 0, 0], elR: [-.1, 0, 0] },
  lying: { hips: [-1.5, 0, 0] },
  sword: { shR: [-2.4, 0, -.2], elR: [-.4, 0, 0] },
  hold: { shL: [-.9, 0, .3], elL: [-.8, 0, 0], shR: [-.9, 0, -.3], elR: [-.8, 0, 0] },
  sad: { head: [.45, 0, 0], neck: [.2, 0, 0], spine: [.15, 0, 0], shL: [.1, 0, .05], shR: [.1, 0, -.05] },
  write: { shR: [-1, 0, -.2], elR: [-1.2, 0, 0], head: [.4, 0, 0], neck: [.2, 0, 0] },
};
export function applyPose(P) {
  if (P.kind !== 'person') return;
  for (const k of JOINTS) {
    if (k === 'root') continue;
    const c = P.cur[k], t = P.tgt[k];
    for (let i = 0; i < 3; i++) c[i] += (t[i] - c[i]) * .5;
    const j = P.J[k]; if (j) j.rotation.set(c[0], c[1], c[2]);
  }
}
// un tic (1/12 s) de animación de un muñeco
export function tickPerson(P) {
  P.phase++;
  const ph = P.phase;
  const walkSw = P.walking ? Math.sin(ph * 1.6) : 0;
  applyPose(P);
  if (P.walking && !P.riding) {
    P.J.hipL.rotation.x += walkSw * .5; P.J.hipR.rotation.x -= walkSw * .5;
    P.J.knL.rotation.x += Math.max(0, -walkSw) * .7; P.J.knR.rotation.x += Math.max(0, walkSw) * .7;
    P.J.shL.rotation.x -= walkSw * .35; P.J.shR.rotation.x += walkSw * .35;
    P.body.position.y = Math.abs(walkSw) * .025;
    if (ph % 2 === 0 && P.sfx) P.sfx();
  } else if (!P.lyingDown) P.body.position.y = 0;
  // respiración y cabeceo mínimo
  P.J.spine.rotation.x += Math.sin(ph * .35) * .015;
  if (P.speak > 0) { P.speak--; P.J.head.rotation.x += (ph % 2 ? .06 : -.04); P.mouth.scale.y = ph % 2 ? 1.2 : .5; }
  else P.mouth.scale.y = P.o.smile ?? .6;
  // parpadeo
  if (P.blink > 0) P.blink--; else if (rnd() < .03) P.blink = 1;
  for (const e of P.eyes) e.scale.y = P.blink ? .15 : 1;
  if (P.flame) P.flame.scale.set(R(.8, 1.2), R(.8, 1.3), R(.8, 1.2));
}
export function tickHorse(P) {
  P.phase++;
  const ph = P.phase, k = P.walking ? (P.gallop ? 2.2 : 1.6) : 0;
  P.legs.forEach((L, i) => {
    const off = (L.front ? 0 : Math.PI) + (L.side > 0 ? Math.PI / 2 : 0);
    const s = k ? Math.sin(ph * k + off) : 0;
    L.up.rotation.x = s * (P.gallop ? .6 : .38);
    L.lo.rotation.x = k ? (L.front ? -Math.max(0, s) : Math.max(0, -s)) * .8 : 0;
  });
  P.torso.position.y = .95 * .8 * (P.o.legL ?? 1) + (k ? Math.abs(Math.sin(ph * k)) * (P.gallop ? .06 : .025) : 0);
  P.torso.rotation.x = k && P.gallop ? Math.sin(ph * k) * .06 : 0;
  P.J.tail.rotation.x = 2.6 + Math.sin(ph * .7) * .15;
  P.J.head.rotation.x = (P.headBase ?? 0) + (k ? Math.sin(ph * k * 2) * .06 : Math.sin(ph * .2) * .03);
  if (P.walking && P.sfx && ph % 2 === 0) P.sfx();
}

/* =============================================================
   PIEZAS DE LA MAQUETA
   ============================================================= */
export function tree(s = 1, col = '#6f7d3a') {
  const g = new THREE.Group();
  const t = mk(carve(cyl(.06, .1, 1.2, 8), .015), M.woodDark, g, 0, .6, 0);
  t.rotation.z = R(-.08, .08);
  woolClump(g, col, 12, .35, .22, .3, .16, .26, 0, 1.35, 0);
  g.scale.setScalar(s); return g;
}
export function olive(s = 1) { // olivo bajito
  const g = new THREE.Group();
  const t = mk(carve(cyl(.05, .1, .7, 7), .02), M.woodDark, g, 0, .35, 0); t.rotation.z = .2;
  woolClump(g, '#7d8a5c', 10, .35, .12, .25, .13, .2, .05, .85, 0);
  g.scale.setScalar(s); return g;
}
export function bush(s = 1, col = '#6b7438') { const g = new THREE.Group(); woolClump(g, col, 6, .18, .06, .12, .08, .14, 0, .1, 0); g.scale.setScalar(s); return g; }
export function rock(s = 1) { const g = new THREE.Group(); const r = mk(carve(new THREE.DodecahedronGeometry(.3, 1), .05), paint('#a1957f', .95), g, 0, .15, 0); r.scale.set(1.3, .7, 1); g.scale.setScalar(s); return g; }
export function house(o = {}) {
  const g = new THREE.Group(), w = o.w ?? 1.6, h = o.h ?? 1.1, d = o.d ?? 1.1;
  mk(carve(box(w, h, d), .02), M.plaster, g, 0, h / 2, 0);
  const sh = new THREE.Shape(); sh.moveTo(-d / 2 - .12, 0); sh.lineTo(d / 2 + .12, 0); sh.lineTo(0, d * .42); sh.lineTo(-d / 2 - .12, 0);
  const rg = new THREE.ExtrudeGeometry(sh, { depth: w + .16, bevelEnabled: false }); rg.rotateY(Math.PI / 2); rg.translate(-w / 2 - .08, 0, 0);
  mk(carve(rg, .015), paint(o.roof || '#a5522f', .9), g, 0, h, 0);
  mk(box(.3, .55, .03), M.woodDark, g, o.doorX ?? 0, .28, d / 2 + .01);
  for (const s of [-1, 1]) if (w > 1.2) mk(box(.22, .2, .03), M.black, g, s * w * .32, h * .62, d / 2 + .01);
  if (o.sign) { const sg = mk(box(.5, .22, .03), M.woodRaw, g, w * .3, h * .95, d / 2 + .12); }
  return g;
}
export function well() { const g = new THREE.Group(); mk(carve(cyl(.32, .34, .45, 14), .02), M.plaster, g, 0, .22, 0); mk(cyl(.26, .26, .02, 14), M.water, g, 0, .4, 0); for (const s of [-1, 1]) mk(cyl(.02, .02, .7, 6), M.woodDark, g, s * .3, .7, 0); mk(cyl(.02, .02, .7, 6), M.woodDark, g, 0, 1.04, 0).rotation.z = Math.PI / 2; return g; }
export function fence(n = 5) { const g = new THREE.Group(); for (let i = 0; i < n; i++) mk(carve(box(.05, .45, .05), .01), M.woodRaw, g, i * .35, .22, 0); for (const y of [.15, .35]) mk(box(n * .35, .04, .03), M.woodRaw, g, (n - 1) * .175, y, .03); return g; }
export function signpost(txt) {
  const g = new THREE.Group(); mk(cyl(.03, .03, 1.1, 6), M.woodDark, g, 0, .55, 0);
  const c = document.createElement('canvas'); c.width = 256; c.height = 96; const x = c.getContext('2d');
  x.fillStyle = '#c9a27c'; x.fillRect(0, 0, 256, 96); x.fillStyle = '#3a2418'; x.font = 'bold 44px Georgia'; x.textAlign = 'center'; x.fillText(txt, 128, 62);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  mk(box(.7, .26, .04), [M.woodRaw, M.woodRaw, M.woodRaw, M.woodRaw, new THREE.MeshStandardMaterial({ map: t, roughness: .8 }), M.woodRaw], g, .2, .95, 0);
  return g;
}
export function cloud(s = 1) {
  const g = new THREE.Group(); woolClump(g, '#fbf7ee', 9, .45, .12, .15, .18, .3, 0, 0, 0);
  for (const x of [-.3, .3]) mk(cyl(.004, .004, 3, 4), M.string, g, x, 1.5, 0, false);
  g.scale.setScalar(s); return g;
}
// molino de La Mancha
export function windmill() {
  const g = new THREE.Group();
  mk(carve(lathe([[.62, 0], [.58, 1.2], [.52, 2.6], [.5, 2.7]], 20), .02), M.plaster, g);
  const cap = mk(carve(new THREE.ConeGeometry(.6, .7, 18), .02), paint('#5e4130', .85), g, 0, 3.05, 0);
  mk(box(.2, .3, .03), M.woodDark, g, 0, .15, .6);
  mk(box(.14, .16, .03), M.black, g, 0, 1.8, .55);
  const hub = grp(g, 0, 2.75, .62); g.userData.spin = hub;
  mk(cyl(.07, .07, .2, 10), M.woodDark, hub).rotation.x = Math.PI / 2;
  for (let i = 0; i < 4; i++) {
    const arm = grp(hub); arm.rotation.z = i * Math.PI / 2 + .3;
    mk(box(.05, 2.1, .04), M.woodRaw, arm, 0, 1.05, .1);
    const sail = new THREE.PlaneGeometry(.42, 1.55, 3, 6); const p = sail.attributes.position; for (let k = 0; k < p.count; k++) p.setZ(k, .03 * Math.sin(p.getY(k) * 3));
    sail.computeVertexNormals();
    const sm = mk(sail, cloth('#e9dfc8'), arm, .24, 1.25, .1); sm.material = sm.material.clone(); sm.material.side = THREE.DoubleSide;
    for (let k = 0; k < 5; k++) mk(box(.42, .02, .02), M.woodRaw, arm, .24, .55 + k * .35, .12);
  }
  return g;
}
// gigante: lo que ve Quijote en vez del molino
export function giant() {
  const g = new THREE.Group();
  mk(carve(lathe([[.66, 0], [.75, .8], [.7, 1.8], [.5, 2.5], [.3, 2.7]], 20), .04), M.woodRaw, g);
  mk(carve(lathe([[.55, .05], [.75, .6], [.78, .9]], 20), .02), cloth('#6b2a2a'), g, 0, 1.2, 0);
  const head = grp(g, 0, 3.05, .08);
  mk(carve(ell(.55, .6, .5, 22, 16), .03), M.woodFace, head);
  for (const s of [-1, 1]) { mk(ell(.09, .09, .06), M.bead, head, s * .2, .12, .44); const b = mk(box(.28, .06, .06), M.carve, head, s * .2, .3, .44); b.rotation.z = s * .45; }
  mk(ell(.09, .14, .14), M.nose, head, 0, 0, .52);
  const m = mk(new THREE.TorusGeometry(.14, .03, 6, 14, Math.PI), M.mouth, head, 0, -.22, .46); m.rotation.z = 0;
  woolClump(head, '#3a2a20', 16, .4, .1, .3, .1, .16, 0, .42, -.1);
  woolClump(head, '#3a2a20', 12, .25, .1, .1, .08, .12, 0, -.42, .3);
  const hub = grp(g, 0, 2.6, .62); g.userData.spin = hub;
  for (let i = 0; i < 4; i++) {
    const arm = grp(hub); arm.rotation.z = i * Math.PI / 2 + .3;
    mk(carve(cyl(.14, .1, 1.7, 10), .02), M.woodFace, arm, 0, .95, .1);
    const hand = mk(carve(ell(.2, .25, .12), .02), M.woodFace, arm, 0, 1.9, .1);
    for (let k = 0; k < 4; k++) mk(cyl(.035, .03, .22, 6), M.woodFace, arm, -.12 + k * .08, 2.15, .1);
  }
  return g;
}
export function castle() {
  const g = new THREE.Group();
  mk(carve(box(2.4, 1.6, 1.2), .03), M.plaster, g, 0, .8, 0);
  for (const s of [-1, 1]) {
    mk(carve(cyl(.42, .45, 2.6, 14), .02), M.plaster, g, s * 1.3, 1.3, 0);
    mk(new THREE.ConeGeometry(.55, .8, 14), paint('#3b5aa8', .6), g, s * 1.3, 3, 0);
    const f = mk(box(.4, .22, .01), cloth('#c8372d'), g, s * 1.3 + .2, 3.55, 0); mk(cyl(.01, .01, .5, 4), M.woodDark, g, s * 1.3, 3.5, 0);
  }
  for (let i = 0; i < 7; i++) mk(box(.2, .2, .2), M.plaster, g, -1.05 + i * .35, 1.7, .5);
  mk(box(.6, .9, .04), M.woodDark, g, 0, .45, .61);
  mk(new THREE.CylinderGeometry(.3, .3, .04, 16, 1, false, 0, Math.PI), M.woodDark, g, 0, .9, .61).rotation.x = Math.PI / 2;
  return g;
}
export function inn() {
  const g = house({ w: 2.6, h: 1.3, d: 1.2, roof: '#a5522f', sign: true });
  const w = well(); w.position.set(1.8, 0, .6); g.add(w);
  return g;
}
export function wineskins(n = 4) { // odres de vino colgados
  const g = new THREE.Group();
  for (let i = 0; i < n; i++) { const s = grp(g, i * .7, 0, 0); mk(cyl(.006, .006, .5, 4), M.string, s, 0, 1.95, 0, false); mk(carve(ell(.2, .3, .17), .03), paint('#6b3b25', .5), s, 0, 1.45, 0); mk(cyl(.04, .05, .1, 8), paint('#4a2818', .6), s, 0, 1.12, 0); }
  return g;
}
export function giantHeads(n = 4) {
  const g = new THREE.Group();
  for (let i = 0; i < n; i++) { const s = grp(g, i * .7, 0, 0); mk(carve(ell(.24, .3, .22), .03), M.woodFace, s, 0, 1.45, 0); for (const k of [-1, 1]) { mk(ell(.04, .04, .03), M.bead, s, k * .09, 1.52, .19); mk(box(.1, .025, .03), M.carve, s, k * .09, 1.6, .2).rotation.z = k * .4; } woolClump(s, '#2c1f18', 8, .14, .06, .1, .05, .08, 0, 1.25, .12); mk(new THREE.TorusGeometry(.06, .015, 6, 12, Math.PI), M.mouth, s, 0, 1.36, .2); }
  return g;
}
export function cageCart() {
  const g = new THREE.Group();
  mk(box(1.6, .1, 1), M.woodRaw, g, 0, .55, 0);
  for (const s of [-1, 1]) { const wh = mk(cyl(.4, .4, .08, 16), M.woodDark, g, s * .55, .4, .55); wh.rotation.x = Math.PI / 2; }
  for (let i = 0; i < 8; i++) mk(cyl(.02, .02, 1.2, 6), M.woodDark, g, -.75 + i * .21, 1.2, .48);
  for (let i = 0; i < 8; i++) mk(cyl(.02, .02, 1.2, 6), M.woodDark, g, -.75 + i * .21, 1.2, -.48);
  mk(box(1.6, .06, 1), M.woodDark, g, 0, 1.82, 0);
  return g;
}
export function bookshelf(w = 2) {
  const g = new THREE.Group(); const cols = ['#6a3a30', '#3d4a5a', '#5a5a3a', '#6b4a2a', '#4a3a48', '#7a6040', '#5a3424'];
  mk(box(w, 2.2, .45), M.woodDark, g, 0, 1.1, -.05);
  for (let r = 0; r < 4; r++) { mk(box(w - .1, .04, .4), M.woodRaw, g, 0, .25 + r * .52, .02); let x = -w / 2 + .1; while (x < w / 2 - .15) { const bw = R(.05, .1), bh = R(.3, .44); mk(box(bw, bh, .3), bookM(cols[(rnd() * cols.length) | 0]), g, x + bw / 2, .27 + r * .52 + bh / 2, .05).rotation.z = rnd() < .1 ? .25 : 0; x += bw + .005; } }
  return g;
}
export function book(col = '#7a2a22') { const g = new THREE.Group(); mk(box(.2, .28, .07), bookM(col), g, 0, .14, 0); return g; }
export function fireplace() { // fogata con leña
  const g = new THREE.Group();
  for (let i = 0; i < 5; i++) { const l = mk(cyl(.04, .05, .7, 6), M.woodDark, g, 0, .06, 0); l.rotation.z = Math.PI / 2; l.rotation.y = i * 1.2; }
  const fl = grp(g); g.userData.flames = fl;
  for (let i = 0; i < 6; i++) { mk(new THREE.ConeGeometry(R(.08, .14), R(.3, .6), 7), M.fire, fl, R(-.15, .15), .25, R(-.1, .1), false); }
  for (let i = 0; i < 3; i++) mk(new THREE.ConeGeometry(R(.05, .08), R(.2, .35), 7), M.fireCore, fl, R(-.08, .08), .2, R(-.05, .05) + .05, false);
  const lt = new THREE.PointLight('#ff9a40', 3, 5, 1.6); lt.position.set(0, .6, 0); g.add(lt); g.userData.light = lt;
  return g;
}
export function mountain(w = 6, h = 2.5, col = '#9b7f5a') { // recorte de cartón
  const s = new THREE.Shape(); s.moveTo(-w / 2, 0);
  const n = 7; for (let i = 1; i < n; i++) s.lineTo(-w / 2 + w * i / n + R(-.2, .2), h * (.55 + .45 * Math.sin(i / n * Math.PI)) * R(.75, 1.05));
  s.lineTo(w / 2, 0); s.lineTo(-w / 2, 0);
  const geo = new THREE.ExtrudeGeometry(s, { depth: .04, bevelEnabled: false });
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: (M.card.map), color: col, roughness: 1 })); m.receiveShadow = true; m.castShadow = true;
  const g = new THREE.Group(); g.add(m); return g;
}
export function caveMouth() { const g = new THREE.Group(); const m = mountain(4, 2.4, '#857057'); g.add(m); mk(ell(.6, .7, .1), M.black, g, 0, .5, .06); mk(cyl(.012, .012, 2.5, 4), M.string, g, 0, 1.25, .2); return g; }
export function puppetTheater() { // retablo de Maese Pedro
  const g = new THREE.Group();
  mk(box(2.4, 1.1, .8), paint('#6b2a2a', .8), g, 0, .55, 0);
  for (const s of [-1, 1]) mk(box(.25, 2.4, .8), paint('#6b2a2a', .8), g, s * 1.08, 1.2, 0);
  mk(box(2.4, .45, .8), paint('#6b2a2a', .8), g, 0, 2.2, 0);
  for (let i = 0; i < 9; i++) mk(new THREE.SphereGeometry(.05, 8, 6), M.gold, g, -1 + i * .25, 2.45, .42);
  const curtain = mk(box(1.9, .35, .02), cloth('#c8372d'), g, 0, 1.85, .38);
  mk(box(1.9, .9, .02), paint('#3a5b8a', .9), g, 0, 1.4, -.35);
  return g;
}
export function miniPuppet(col, hat) { // títere chiquito con hilos
  const P = person({ top: col, bottom: '#3a2e2a', hat, s: .32, item: 'sword' });
  for (const x of [-.12, .12, 0]) mk(cyl(.002, .002, 1.4, 3), M.string, P.root, x, 1.3, 0, false);
  return P;
}
export function palace() {
  const g = new THREE.Group();
  mk(carve(box(4, 2.2, 1.4), .03), M.plaster, g, 0, 1.1, 0);
  for (let i = 0; i < 5; i++) { mk(cyl(.12, .12, 2, 10), M.plaster, g, -1.6 + i * .8, 1, .8); mk(box(.35, .5, .03), M.black, g, -1.6 + i * .8 + .4, 1.5, .71); }
  mk(box(4.2, .2, 1.6), paint('#b9a07a', .8), g, 0, 2.3, 0);
  const r = mk(new THREE.CylinderGeometry(.01, 1, 4.3, 3), paint('#7a3a2a', .9), g, 0, 2.7, 0); r.rotation.z = Math.PI / 2; r.scale.set(1, 1, .4);
  for (const s of [-1, 1]) { mk(box(.04, 1.2, .5), cloth('#2f4a8a'), g, s * 1.2, 1.4, .72); }
  return g;
}
export function table(w = 1.4) { const g = new THREE.Group(); mk(box(w, .06, .7), M.woodRaw, g, 0, .78, 0); for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) mk(cyl(.03, .03, .78, 6), M.woodDark, g, x * (w / 2 - .08), .39, z * .28); return g; }
export function chair() { const g = new THREE.Group(); mk(box(.45, .05, .45), M.woodRaw, g, 0, .48, 0); mk(box(.45, .6, .05), M.woodRaw, g, 0, .8, -.2); for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) mk(cyl(.02, .02, .48, 6), M.woodDark, g, x * .19, .24, z * .19); return g; }
export function bed() { const g = new THREE.Group(); mk(box(1, .35, 2), M.woodRaw, g, 0, .3, 0); mk(box(.95, .15, 1.9), cloth('#e6dccb'), g, 0, .54, 0); mk(box(.9, .12, 1.3), cloth('#5a6b8a'), g, 0, .6, .3); mk(box(.6, .12, .35), cloth('#f1ece0'), g, 0, .66, -.7); mk(box(1, 1, .08), M.woodDark, g, 0, .6, -1); return g; }
export function cart() { const g = new THREE.Group(); mk(box(1.6, .5, 1), M.woodRaw, g, 0, .7, 0); for (const s of [-1, 1]) { const w = mk(cyl(.4, .4, .08, 16), M.woodDark, g, s * .5, .4, .55); w.rotation.x = Math.PI / 2; } return g; }
export function boat() { const g = new THREE.Group(); const h = mk(carve(ell(.9, .3, .3), .02), M.woodDark, g, 0, .1, 0); mk(cyl(.03, .03, 1.6, 6), M.woodRaw, g, 0, .9, 0); const s = mk(new THREE.PlaneGeometry(.8, 1), cloth('#efe6d0'), g, .3, 1, 0); s.material = s.material.clone(); s.material.side = THREE.DoubleSide; return g; }
/* ---------- cosas nuevas de la segunda parte ---------- */
export function pot(s = 1) { // olla grande de las bodas, sobre fuego
  const g = new THREE.Group();
  mk(carve(lathe([[.0, 0], [.42, .04], [.5, .3], [.48, .6], [.44, .66], [.46, .7]], 20), .015), paint('#2e2a26', .5), g, 0, .3, 0);
  mk(cyl(.44, .44, .02, 20), paint('#b98a52', .9), g, 0, .98, 0);
  for (let i = 0; i < 6; i++) { const l = mk(cyl(.04, .04, .7, 6), M.woodDark, g, Math.sin(i) * .3, .12, Math.cos(i) * .3); l.rotation.z = Math.PI / 2; l.rotation.y = i; }
  const f = mk(new THREE.ConeGeometry(.22, .4, 8), M.fire, g, 0, .3, .2, false); g.userData.flame = f;
  g.scale.setScalar(s); return g;
}
export function batan() { // batán: mazos de madera que golpean el paño junto al río
  const g = new THREE.Group();
  mk(carve(box(2.2, 1.4, 1.1), .03), M.plaster, g, 0, .7, -.6);
  mk(carve(box(2.5, .12, 1.4), .02), paint('#7a4a2a', .8), g, 0, 1.48, -.6).rotation.x = .1;
  mk(box(1.6, .1, .6), M.woodDark, g, 0, .25, .3);
  g.userData.mallets = [];
  for (const x of [-.45, .45]) {
    const m = grp(g, x, 1.2, .1); mk(box(.08, .9, .08), M.woodRaw, m, 0, -.45, 0); mk(carve(box(.34, .3, .5), .02), M.woodRaw, m, 0, -.95, .05);
    g.userData.mallets.push(m);
  }
  const wh = grp(g, 1.25, .55, 0); for (let i = 0; i < 8; i++) { const b = mk(box(.06, 1, .2), M.woodDark, wh); b.rotation.z = i * Math.PI / 8; }
  mk(cyl(.08, .08, .3, 10), M.woodDark, wh).rotation.x = Math.PI / 2; g.userData.spin = wh;
  return g;
}
export function acena() { // aceña: molino de agua en medio del río
  const g = house({ w: 1.8, h: 1.5, d: 1.3, roof: '#7a4a2a' });
  const wh = grp(g, 1.15, .4, .2); g.userData.spin = wh;
  for (let i = 0; i < 10; i++) { const b = mk(box(.05, 1.4, .28), M.woodDark, wh); b.rotation.z = i * Math.PI / 10; }
  for (const z of [-.14, .14]) { const r = mk(new THREE.TorusGeometry(.6, .03, 6, 20), M.woodDark, wh, 0, 0, z); }
  return g;
}
export function andas(col = '#1c1a1a', live = false) { // andas con una imagen de madera vestida de luto
  const g = new THREE.Group();
  mk(box(1.4, .08, .6), M.woodDark, g, 0, 1.25, 0);
  for (const z of [-.25, .25]) mk(cyl(.025, .025, 2.4, 6), M.woodRaw, g, 0, 1.2, z).rotation.z = Math.PI / 2;
  const st = person({ s: .75, top: col, skirt: col, cape: col, hat: 'hood', hatColor: col, smile: .2, cheeks: true });
  pose(st, live ? { ...POSE.stand, ...POSE.scared } : POSE.stand, true); applyPose(st); st.root.position.set(0, 1.28, 0); st.root.rotation.y = .9; g.add(st.root);
  if (!live) for (let i = 0; i < 4; i++) mk(cyl(.015, .015, .3, 6), paint('#efe6d0', .7), g, -.55 + i * .36, 1.44, .26);
  return g;
}
export function bronzeHead() { // la cabeza encantada, sobre una mesa
  const g = table(1.1);
  const h = grp(g, 0, .8, 0);
  mk(cyl(.16, .2, .18, 14), M.brass, h, 0, .09, 0);
  mk(carve(ell(.2, .25, .2, 22, 16), .004), M.brass, h, 0, .4, 0);
  for (const s of [-1, 1]) { mk(ell(.03, .03, .02, 10, 8), M.bead, h, s * .07, .45, .17); mk(box(.08, .015, .02), paint('#7a5a20', .4), h, s * .07, .52, .18).rotation.z = s * -.2; }
  mk(ell(.035, .05, .05, 10, 8), M.brass, h, 0, .38, .2);
  mk(new THREE.TorusGeometry(.04, .01, 6, 12, Math.PI), paint('#5a3a10', .5), h, 0, .3, .17).rotation.z = Math.PI;
  const tube = mk(cyl(.025, .025, .8, 8), M.tin, g, 0, .4, -.05); g.userData.tube = tube;
  return g;
}
export function cat(col = '#4a4038') {
  const root = new THREE.Group(), body = grp(root);
  mk(carve(ell(.07, .07, .14), .005), woolM(col), body, 0, .15, 0);
  const h = grp(body, 0, .23, .13); mk(carve(ell(.065, .06, .06), .004), woolM(col), h);
  for (const s of [-1, 1]) { mk(new THREE.ConeGeometry(.022, .05, 6), woolM(col), h, s * .035, .06, 0); mk(ell(.01, .012, .008, 6, 4), paint('#e9c46a', .3), h, s * .025, .01, .055, false); }
  for (const [x, z] of [[-.04, .08], [.04, .08], [-.04, -.08], [.04, -.08]]) mk(cyl(.014, .014, .12, 6), woolM(col), body, x, .06, z);
  const t = mk(cyl(.012, .008, .18, 6), woolM(col), body, 0, .25, -.15); t.rotation.x = -.5;
  mk(ell(.022, .022, .022, 8, 6), M.brass, body, 0, .17, .09);
  return { kind: 'sheep', root, body, J: {} };
}
export function pig() {
  const root = new THREE.Group(), body = grp(root);
  const pk = paint('#e6a99a', .75);
  mk(carve(ell(.14, .12, .24), .01), pk, body, 0, .24, 0);
  mk(cyl(.05, .055, .06, 10), pk, body, 0, .25, .27).rotation.x = Math.PI / 2;
  for (const s of [-1, 1]) { mk(new THREE.ConeGeometry(.04, .07, 6), pk, body, s * .07, .35, .17).rotation.x = .6; mk(ell(.01, .01, .01, 6, 4), M.bead, body, s * .045, .3, .23, false); }
  for (const [x, z] of [[-.07, .13], [.07, .13], [-.07, -.13], [.07, -.13]]) mk(cyl(.025, .025, .14, 6), pk, body, x, .07, z);
  return { kind: 'sheep', root, body, J: {} };
}
export function marker() { // flecha dorada que señala lo que se puede recoger
  const g = new THREE.Group();
  const c = mk(new THREE.ConeGeometry(.09, .2, 4), M.gold, g, 0, 0, 0, false); c.rotation.x = Math.PI;
  mk(new THREE.TorusGeometry(.07, .012, 6, 14), M.gold, g, 0, .16, 0, false);
  return g;
}
export function page() { // página perdida del manuscrito
  const g = new THREE.Group(); const p = mk(new THREE.PlaneGeometry(.22, .3), M.paper, g, 0, .2, 0, false); p.rotation.x = -.3; g.userData.sheet = p; return g;
}
export function ruler() { const g = new THREE.Group(); return g; }

/* =============================================================
   OBJETOS DOBLES: lo que ve Quijote / lo que ve Sancho
   cada pieza cambia en un cuadro distinto, como en stop motion
   ============================================================= */
export function dual(q, s, opt = {}) {
  const g = new THREE.Group(); g.add(q); g.add(s);
  const pieces = [];
  const collect = (obj, side) => obj.traverse(m => { if (m.isMesh) pieces.push({ m, side, th: 0, base: m.scale.clone(), y: new THREE.Vector3().setFromMatrixPosition(m.matrixWorld).y }); });
  q.updateMatrixWorld(true); s.updateMatrixWorld(true);
  collect(q, 'q'); collect(s, 's');
  // las piezas de arriba cambian primero; con un poco de azar
  const ys = pieces.map(p => p.m.getWorldPosition(new THREE.Vector3()).y);
  const lo = Math.min(...ys), hi = Math.max(...ys) + .001;
  pieces.forEach((p, i) => { const k = 1 - (ys[i] - lo) / (hi - lo); p.th = clamp(.1 + k * .7 + R(-.12, .12), .05, .95); });
  g.userData.dual = { q, s, pieces, last: -1 };
  if (opt.light) g.userData.dual.light = opt.light;
  return g;
}
export function updateDual(g, e) {
  const D = g.userData.dual; if (!D) return false;
  if (D.last === e) { settleDual(g); return false; }
  let popped = false;
  for (const p of D.pieces) {
    const vis = p.side === 'q' ? e < p.th : e >= p.th;
    if (p.m.visible !== vis) { p.m.visible = vis; if (vis && D.last >= 0) { p.m.scale.copy(p.base).multiplyScalar(1.12); p.pop = 1; popped = true; } }
    else if (p.pop) { p.m.scale.copy(p.base); p.pop = 0; }
  }
  D.last = e;
  return popped;
}
export function settleDual(g) { const D = g.userData.dual; if (!D) return; for (const p of D.pieces) if (p.pop) { p.m.scale.copy(p.base); p.pop = 0; } }
