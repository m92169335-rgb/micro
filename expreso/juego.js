// El juego: ciclo principal, controles, cámaras y tablero. La historia vive en historia.js.
import { THREE, $, renderer, escena, camara, G, SOL, clamp, lerp, suave, hacia, V3, TACTIL, cielo, clima, sombra, medidas, dibuja, foto, calidad, texListas } from './nucleo.js';
const paso = (n, t) => { $('#barra').style.width = n * 100 + '%'; $('#cargaTxt').textContent = t; };
paso(.15, 'Levantando las montañas…'); const M = await import('./mundo.js');
paso(.4, 'Tendiendo la vía…'); const Vi = await import('./via.js');
paso(.55, 'Calentando la caldera…'); const T = await import('./tren.js');
paso(.7, 'Despertando al pueblo…'); const Gn = await import('./gente.js'); const S = await import('./sonido.js');
paso(.8, 'Plantando el bosque…'); await texListas(); await M.bosque(); const De = await import('./detalle.js'); await De.siembra(); De.fuera.push([735, 2300, 1000, 2436], [6965, 2470, 7255, 2592]);
const { tren } = T, { punto, rumbo, K, LARGO } = Vi, { H } = M;

let ul = {};
export const J = { modo: 'titulo', t: 0, pausa: false, cine: null, cam: 0, foco: null, animo: 100, quieto: false, postales: 0, blanco: 0, negro: 0, tiembla: 0, solidos: [], cosas: [], lim: 80, zona: null };
const guarda = { lee() { try { return JSON.parse(localStorage.getItem('expreso1')) || {}; } catch { return {}; } }, pon(o) { try { localStorage.setItem('expreso1', JSON.stringify({ ...this.lee(), ...o })); } catch { } } };
export { guarda };
/* ---------- espera de la historia ---------- */
const colaE = []; export const hasta = f => new Promise(r => colaE.push([f, r])); export const espera = s => { const t = J.t + s; return hasta(() => J.t >= t); };
/** Botón confiable: tras arrastrar la vista, el navegador puede tragarse el 'click', así que se responde al levantar el dedo. El click queda para el teclado. */
function toca(el, fn) { let t = -1e9; el.addEventListener('pointerup', e => { const r = el.getBoundingClientRect(); if (e.clientX < r.left - 12 || e.clientX > r.right + 12 || e.clientY < r.top - 12 || e.clientY > r.bottom + 12) return; t = performance.now(); fn(e); }); el.addEventListener('click', e => { if (performance.now() - t > 700) fn(e); }); }
/* ---------- controles ---------- */
export const ctl = { x: 0, y: 0, corre: false, yaw: 0, pitch: .22, dYaw: 0 }; const tec = {};
const tecla = { KeyW: 'w', ArrowUp: 'w', KeyS: 's', ArrowDown: 's', KeyA: 'a', ArrowLeft: 'a', KeyD: 'd', ArrowRight: 'd', ShiftLeft: 'sh', ShiftRight: 'sh', Space: 'sp' };
addEventListener('keydown', e => {
  if (e.target.closest?.('button') && (e.code === 'Space' || e.code === 'Enter')) return; if (tecla[e.code]) { tec[tecla[e.code]] = 1; e.preventDefault(); } if (e.repeat) return;
  if (e.code === 'KeyE' || e.code === 'Enter' || e.code === 'Space' && J.modo === 'pie') pulsaAccion(); if (e.code === 'KeyC') cambiaCam(); if (e.code === 'KeyH') silba(); if (e.code === 'Escape' || e.code === 'KeyP') pausar();
}); addEventListener('keyup', e => { if (tecla[e.code]) tec[tecla[e.code]] = 0; }); addEventListener('blur', () => { for (const k in tec) tec[k] = 0; frena = false; });
const lz = $('#lienzo'), dedos = new Map(); let palo = null; addEventListener('contextmenu', e => e.preventDefault());
lz.addEventListener('pointerdown', e => { S.enciende(); lz.setPointerCapture(e.pointerId); if (e.pointerType !== 'mouse' && J.modo === 'pie' && e.clientX < innerWidth * .45 && !palo) { palo = { id: e.pointerId, x: e.clientX, y: e.clientY }; const p = $('#palanca'); p.style.cssText = `display:block;left:${e.clientX}px;top:${e.clientY}px`; p.firstChild.style.transform = ''; } else dedos.set(e.pointerId, [e.clientX, e.clientY]); });
lz.addEventListener('pointermove', e => {
  if (palo?.id === e.pointerId) { let dx = e.clientX - palo.x, dy = e.clientY - palo.y; const l = Math.hypot(dx, dy), R = 50, k = l > R ? R / l : 1; dx *= k; dy *= k; ctl.x = dx / R; ctl.y = -dy / R; ctl.corre = l > R * .85; $('#palanca i').style.transform = `translate(${dx}px,${dy}px)`; return; }
  const d = dedos.get(e.pointerId); if (!d) return; const s = e.pointerType === 'mouse' ? .0042 : .0066; ctl.yaw -= (e.clientX - d[0]) * s; ctl.pitch = clamp(ctl.pitch + (e.clientY - d[1]) * s * .8, -.55, 1.15); d[0] = e.clientX; d[1] = e.clientY; ctl.toco = J.t;
});
const suelta = e => { if (palo?.id === e.pointerId) { palo = null; ctl.x = ctl.y = 0; ctl.corre = false; $('#palanca').style.display = 'none'; } dedos.delete(e.pointerId); }; lz.addEventListener('pointerup', suelta); lz.addEventListener('pointercancel', suelta);
let frena = false; const vb = $('#vaporB'); const pv = e => { const r = vb.getBoundingClientRect(); tren.acel = clamp((r.bottom - 31 - e.clientY) / (r.height - 62)); if (tren.acel < .06) tren.acel = 0; };
vb.addEventListener('pointerdown', e => { vb.setPointerCapture(e.pointerId); S.enciende(); pv(e); }); vb.addEventListener('pointermove', e => { if (vb.hasPointerCapture(e.pointerId)) pv(e); });
const fb = $('#frenoB'); fb.addEventListener('pointerdown', e => { fb.setPointerCapture(e.pointerId); frena = true; }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) fb.addEventListener(n, () => frena = false);
$('#silba').addEventListener('pointerdown', () => silba()); toca($('#cam'), () => cambiaCam()); toca($('#accion'), () => pulsaAccion());
export function silba() { if (J.modo !== 'tren' || J.quieto || tren.silbando > .3) return; tren.silbando = 1.1; S.fx.silbato(); J.alSilbar?.(); }
export function cambiaCam(n) { if (J.modo !== 'tren') return; J.cam = n ?? (J.cam + 1) % 4; ctl.yaw = 0; ctl.pitch = J.cam ? 0 : .22; J.salto = true; if (n === undefined) aviso(['Vista exterior', 'Cabina', 'Vagón de pasajeros', 'Cámara de película'][J.cam], 1.3); }
/* ---------- avisos y diálogo ---------- */
let tAv = 0; export function aviso(t, s = 3) { const a = $('#aviso'); a.textContent = t; a.classList.add('on'); tAv = J.t + s; }
export function meta(t) { const m = $('#meta'); m.classList.toggle('on', !!t); if (t) { m.querySelector('span').textContent = t; m.classList.remove('nuevo'); void m.offsetWidth; m.classList.add('nuevo'); } J.meta = t; }
let dg = null; const dD = $('#dialogo');
/** Muestra una línea. A pie espera al jugador; en el tren pasa sola. Con opciones devuelve la elegida. */
export function di(quien, texto, op) {
  return new Promise(r => { const p = dD.querySelector('p'); dD.querySelector('b').textContent = Gn.NOM[quien] || quien; p.textContent = ''; dD.classList.add('on'); const o = $('#opciones'); o.replaceChildren(...(op || []).map((x, i) => { const b = document.createElement('button'); b.textContent = x; toca(b, () => cierra(i)); return b; })); dg = { texto, n: 0, r, op, auto: J.modo === 'tren' || J.cine ? J.t + 1.6 + texto.length * .058 : 0 }; J.habla = quien; });
}
function cierra(v) { const d = dg; if (!d) return; dg = null; J.habla = null; dD.classList.remove('on'); S.fx.clic(); d.r(v); }
export function avanza() { if (!dg) return false; if (dg.n < dg.texto.length) { dg.n = dg.texto.length; dD.querySelector('p').textContent = dg.texto; } else if (!dg.op) cierra(0); return true; }
toca(dD, e => { if (!e.target.closest('button')) avanza(); });
export async function franja(t, s) { const f = $('#franja'); f.querySelector('p').textContent = t; f.classList.add('on'); await espera(s); f.classList.remove('on'); await espera(.7); }
export function carta(tit, tx) { return new Promise(r => { const c = $('#carta'); c.querySelector('h2').textContent = tit; c.querySelector('p').textContent = tx; c.classList.add('on'); J.quieto = true; const b = c.querySelector('button'); b.onclick = () => { c.classList.remove('on'); J.quieto = false; S.fx.clic(); r(); }; }); }
export async function funde(a, s = .8) { const de = J.negro, t0 = J.t; await hasta(() => { J.negro = lerp(de, a, clamp((J.t - t0) / s)); return J.t - t0 >= s; }); }
function pulsaAccion() { if (J.pausa || $('#carta').classList.contains('on')) return; if (avanza()) return; if (J.cerca && !J.quieto && !J.cine) { const c = J.cerca; S.fx.clic(); c.fn(c); } }
/* ---------- a pie ---------- */
export const heroe = new Gn.Persona('heroe'); heroe.g.visible = false; const pos = V3(); let vel = 0, vy = 0, pasoN = 0; J.pos = pos;
export function suelo(x, z) { let y = H(x, z); for (const A of Vi.ANDENES) { const s = Vi.cercana(x, z, (A.s0 + A.s1) / 2 + (x - punto((A.s0 + A.s1) / 2).x)), p = punto(s), r = rumbo(s), l = (x - p.x) * Math.sin(r) - (z - p.z) * Math.cos(r); if (s > A.s0 && s < A.s1 && l > A.a - .1 && l < A.b + .1) y = Math.max(y, p.y + A.y + .02); else if (s > A.s0 && s < A.s1 && l >= A.b && l < A.b + 2.2) y = Math.max(y, lerp(p.y + A.y, y, (l - A.b) / 2.2)); } return y; }
export function aPie(x, z, yaw) { J.modo = 'pie'; document.body.className = document.body.className.replace(/\b(tren|titulo)\b/g, '') + ' pie'; if (heroe.g.parent !== escena) escena.add(heroe.g); heroe.pose = null; pos.set(x, suelo(x, z), z); heroe.pon(pos.x, pos.y, pos.z, yaw); heroe.g.visible = true; ctl.yaw = yaw + Math.PI; ctl.pitch = .2; vel = 0; J.salto = true; tren.acel = 0; tren.freno = 1; }
export function aTren() { J.modo = 'tren'; document.body.classList.remove('pie'); document.body.classList.add('tren'); T.loco.add(heroe.g); heroe.pon(-2.75, 1.47, .6, 0); heroe.pose = null; J.cerca = null; tren.freno = 0; cambiaCam(0); ul = {}; J.salto = true; }
export function choque(p, r) {
  for (const s of J.solidos) { if (s.r) { const dx = p.x - s.x, dz = p.z - s.z, d = Math.hypot(dx, dz), m = s.r + r; if (d < m && d > .001) { p.x = s.x + dx / d * m; p.z = s.z + dz / d * m; } continue; } const c = Math.cos(s.f), e = Math.sin(s.f), dx = p.x - s.x, dz = p.z - s.z; let u = dx * c - dz * e, v = dx * e + dz * c; const a = s.a + r, b = s.b + r; if (Math.abs(u) < a && Math.abs(v) < b) { if (a - Math.abs(u) < b - Math.abs(v)) u = Math.sign(u) * a; else v = Math.sign(v) * b; p.x = s.x + u * c + v * e; p.z = s.z - u * e + v * c; } }
  for (const t of M.arbolesCerca(p.x, p.z, 1)) { const dx = p.x - t.x, dz = p.z - t.z, d = Math.hypot(dx, dz), m = .3 + r; if (d < m && d > .001) { p.x = t.x + dx / d * m; p.z = t.z + dz / d * m; } }
  const s = Vi.cercana(p.x, p.z, tren.s - 12), q = punto(s), g = rumbo(s), l = -(p.x - q.x) * Math.sin(g) + (p.z - q.z) * Math.cos(g); if (s > tren.s - 36 && s < tren.s + 5.2 && Math.abs(l) < 1.55 + r) { const n = (l < 0 ? -1 : 1) * (1.55 + r) - l; p.x -= Math.sin(g) * n; p.z += Math.cos(g) * n; }
}
function camina(dt) {
  let x = (tec.d || 0) - (tec.a || 0) + ctl.x, y = (tec.w || 0) - (tec.s || 0) + ctl.y; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } const quieto = J.quieto || J.cine || dg || heroe.pose; const m = quieto ? 0 : Math.min(l, 1);
  const vm = m * (tec.sh || ctl.corre ? 5.6 : 2.7); vel = hacia(vel, vm, 9, dt);
  if (m > .05) { const an = Math.atan2(y, x) + ctl.yaw - Math.PI / 2 + Math.PI, dy = an - heroe.yaw; heroe.yaw += Math.atan2(Math.sin(dy), Math.cos(dy)) * (1 - Math.exp(-11 * dt)); }
  if (vel > .02) { pos.x += Math.cos(heroe.yaw) * vel * dt; pos.z -= Math.sin(heroe.yaw) * vel * dt; choque(pos, .32); const L = J.zona; if (L) { const cx = clamp(pos.x, L[0], L[2]), cz = clamp(pos.z, L[1], L[3]); if (cx !== pos.x || cz !== pos.z) { pos.x = cx; pos.z = cz; if (!(J.t < J.frio)) { J.frio = J.t + 6; aviso('Hace mucho frío por allá. Mejor quédate en el pueblo.', 2.4); } } } const p = Math.floor(heroe.f / Math.PI); if (p !== pasoN) { pasoN = p; S.fx.paso(); if (vel > 2) T.humo(V3(pos.x, pos.y + .05, pos.z), V3(0, .4, 0), .1, .5, .7, .25, 1.05, 0); } }
  const s = suelo(pos.x, pos.z); pos.y = hacia(pos.y, s, 14, dt); heroe.g.position.copy(pos); heroe.anima(dt, vel);
  let b = null, bd = 1e9; if (!quieto) for (const c of J.cosas) { if (!c.on) continue; const d = Math.hypot(c.p.x - pos.x, c.p.z - pos.z); if (d < (c.r || 2.3) && d < bd) { b = c; bd = d; } } if (b !== J.cerca) { J.cerca = b; const a = $('#accion'); a.style.display = b ? 'flex' : 'none'; if (b) a.querySelector('span').textContent = b.txt; } else if (quieto && $('#accion').style.display !== 'none') $('#accion').style.display = 'none';
  heroe.mira = b ? V3(b.p.x, b.p.y + .8, b.p.z) : null;
}
/** Agrega algo con lo que se puede interactuar. */
export function cosa(p, txt, fn, r) { const c = { p, txt, fn, r, on: true }; J.cosas.push(c); return c; }
/* ---------- cámaras ---------- */
const cp = V3(), cm = V3(), v1 = V3(), v2 = V3(); let sac = 0, cineS = null, fov = 55;
export const enFoco = () => J.modo === 'pie' ? pos : T.c1.position;
function camaras(dt) {
  let f = 55, dur = J.salto; J.salto = false; const retrato = innerHeight > innerWidth ? 14 : 0;
  if (J.cine) { const r = J.cine(J.t, dt); cp.copy(r.p); cm.copy(r.m); f = r.f || 45; dur = true; }
  else if (J.modo === 'pie') {
    const d = 4.6, h = 1.55; v1.set(pos.x, pos.y + h, pos.z); const cy = Math.cos(ctl.pitch), sx = Math.sin(ctl.yaw), cx = Math.cos(ctl.yaw); v2.set(v1.x + cx * cy * d, v1.y + Math.sin(ctl.pitch) * d, v1.z - sx * cy * d);
    let k = 1; for (let i = 1; i <= 8; i++) { const q = i / 8; v2.set(v1.x + cx * cy * d * q, v1.y + Math.sin(ctl.pitch) * d * q, v1.z - sx * cy * d * q); if (v2.y < suelo(v2.x, v2.z) + .25 || J.solidos.some(s => !s.r && v2.y < s.y + s.h && dentro(s, v2, .25))) { k = Math.max(.22, (i - 1) / 8); break; } } J.kc = dur ? k : k < (J.kc ?? 1) ? k : hacia(J.kc, k, 4, dt); k = J.kc; v2.set(v1.x + cx * cy * d * k, v1.y + Math.sin(ctl.pitch) * d * k, v1.z - sx * cy * d * k); v2.y = Math.max(v2.y, suelo(v2.x, v2.z) + .3);
    v1.x += sx * -.35; v1.z += cx * -.35; cp.lerpVectors(cp, v2, dur ? 1 : 1 - Math.exp(-14 * dt)); cm.lerpVectors(cm, v1, dur ? 1 : 1 - Math.exp(-18 * dt)); f = 58;
  } else if (J.modo === 'tren') {
    const s = tren.s, tn = s + 6 > K.tun0 && s - 62 < K.tun1, ga = s + 4 > K.gal0 && s - 50 < K.gal1; let c = J.cam; if ((c === 0 || c === 3) && (tn || ga && c === 3)) c = 1; if (c !== J.camV) { J.camV = c; dur = true; if (c !== 3) { ctl.yaw = 0; ctl.pitch = c ? 0 : .22; } cineS = null; }
    const r = rumbo(s), loc = (o, x, y, z, yw, pt) => { cp.set(x, y, z).applyMatrix4(o.matrixWorld); v1.set(Math.cos(pt) * Math.cos(yw), Math.sin(pt), -Math.cos(pt) * Math.sin(yw)).transformDirection(o.matrixWorld); cm.copy(cp).addScaledVector(v1, 20); dur = true; };
    if (c === 0) { const fr = J.aluCam, ry = -r + (fr ? -.42 : Math.PI + .72) + ctl.yaw, d = (TACTIL ? 31 : 29) + retrato + (fr ? 3 : 0), pt = clamp(ctl.pitch, -.08, 1.1), md = clamp(tren.v / 24) * 3; punto(s - 5 + md, v1, fr ? -5 : 0, fr ? 5 : 3.4); v2.set(v1.x + Math.cos(ry) * Math.cos(pt) * d, v1.y + Math.sin(pt) * d, v1.z - Math.sin(ry) * Math.cos(pt) * d); if (ga) v2.y = Math.max(v2.y, v1.y + 10); v2.y = Math.max(v2.y, H(v2.x, v2.z) + 1.4); if (dur) sac = 0; cp.copy(v2); J.dy = dur ? 0 : hacia(J.dy || 0, v2.y - (J.uy ?? v2.y), 1, 1); cm.copy(v1); f = 52 + tren.v * .35; dur = true; }
    if (c === 1) { loc(T.loco, -2.62, 2.98, .84, ctl.yaw * .8 + .05, -ctl.pitch - .03); f = 66; }
    if (c === 2) { loc(T.c1, -5.55 + 4.5 * 1.3875 + .12, 2.5, .6, ctl.yaw - .55, -ctl.pitch - .02); f = 62; }
    if (c === 3) { if (!cineS || s - cineS.s > 40 || J.t > cineS.t) { cineS = null; for (let i = 0; i < 14 && !cineS; i++) { const a = s + 46 + Math.random() * 50, l = (Math.random() < .6 ? 1 : -1) * (7 + Math.random() * 20), p = punto(Math.min(a, LARGO - 5), V3(), l), y = Math.max(H(p.x, p.z) + 1.2 + Math.random() * 3, p.y + (Math.random() < .5 ? 1.2 : 5)); if (y - p.y > 14 || M.arbolesCerca(p.x, p.z, 5).length || a > K.via0 - 30 && a < K.via1 + 5 && Math.abs(l) < 9) continue; cineS = { p: p.setY(y), s: a, t: J.t + 11, z: 34 + Math.random() * 16 }; } cineS ??= { p: punto(s + 60, V3(), 9, 4), s: s + 60, t: J.t + 5, z: 45 }; } cp.copy(cineS.p); punto(s - 5, cm, 0, 2); f = cineS.z; dur = true; }
  }
  sac = hacia(sac, J.tiembla + tren.tiembla, 6, dt); const a = sac * .16; camara.position.set(cp.x + Math.sin(J.t * 41) * a, cp.y + Math.sin(J.t * 53) * a, cp.z + Math.sin(J.t * 47) * a); camara.lookAt(cm); fov = J.cine || J.camV !== J.cv0 ? f : hacia(fov, f, 3, dt); J.cv0 = J.camV; const ff = Math.min(fov + (innerHeight > innerWidth && !J.cine ? 12 : innerHeight > innerWidth ? 18 : 0), 80); if (Math.abs(camara.fov - ff) > .02) { camara.fov = ff; camara.updateProjectionMatrix(); } camara.updateMatrixWorld();
}
const dentro = (s, p, r) => { const c = Math.cos(s.f), e = Math.sin(s.f), dx = p.x - s.x, dz = p.z - s.z; return Math.abs(dx * c - dz * e) < s.a + r && Math.abs(dx * e + dz * c) < s.b + r; };
/* ---------- tablero ---------- */
const pol = (v, r) => { const a = (-220 + v / 100 * 260) * Math.PI / 180; return [100 + Math.cos(a) * r, 100 + Math.sin(a) * r]; };
$('#rayas').innerHTML = Array.from({ length: 11 }, (_, i) => { const [a, b] = pol(i * 10, 86), [c, d] = pol(i * 10, i % 2 ? 78 : 73), [e, f] = pol(i * 10, 59); return `<line x1="${a}" y1="${b}" x2="${c}" y2="${d}"/>` + (i % 2 ? '' : `<text x="${e}" y="${f + 5}">${i * 10}</text>`); }).join('');
$('#caras').innerHTML = Array(5).fill('<svg viewBox="0 0 24 24"><path d="M12 21 4 12.6A5.2 5.2 0 0 1 12 6a5.2 5.2 0 0 1 8 6.6z"/></svg>').join('');
$('#linea').insertAdjacentHTML('beforeend', [0, K.fin].map(s => `<em style="left:${(s - 330 * (s === 0 ? 0 : 1)) / (K.fin - 330) * 100}%"></em>`).join(''));
const LIM = [[0, 640, 40], [K.via0 - 70, K.via1 + 20, 50], [K.via1 + 20, K.tun1, 60], [K.gal1 + 60, 6900, 60], [6900, 9999, 40]]; export const limite = s => LIM.find(l => s >= l[0] && s < l[1])?.[2] || 80; export const LIMITES = LIM;
const cambia = (k, v, f) => { if (ul[k] !== v) { ul[k] = v; f(v); } };
function tablero() {
  const kh = Math.round(tren.v * 3.6); cambia('v', kh, v => { $('#vel').textContent = v; $('#aguja').style.transform = `rotate(${-130 + Math.min(v, 100) * 2.6}deg)`; }); const l = J.sinLimite ? 0 : limite(tren.s + 6);
  cambia('l', l, v => { const e = $('#lim'); e.classList.toggle('on', v > 0 && v < 80); e.textContent = v || ''; const [a, b] = pol(v || 100, 86), [c, d] = pol(100, 86); $('#arcoL').setAttribute('d', v ? `M${a} ${b}A86 86 0 ${100 - v > 69 ? 1 : 0} 1 ${c} ${d}` : ''); }); cambia('m', l > 0 && kh > l + 4, v => $('#lim').classList.toggle('mal', v));
  cambia('c', Math.ceil(J.animo / 20), (v) => { document.querySelectorAll('#caras svg').forEach((e, i) => e.classList.toggle('on', i < v)); if (v < (ul.c0 ?? 5)) { const a = $('#animo'); a.classList.remove('mal'); void a.offsetWidth; a.classList.add('mal'); } ul.c0 = v; });
  cambia('a', Math.round(tren.acel * 50), v => { const h = vb.clientHeight - 62; $('#vaporB i').style.height = h * v / 50 + 'px'; $('#vaporB u').style.transform = `translateY(${-h * v / 50}px)`; vb.setAttribute('aria-valuenow', v * 2); }); cambia('f', tren.freno > 0, v => fb.classList.toggle('on', v));
  const q = clamp((tren.s - 330) / (K.fin - 330)); cambia('q', Math.round(q * 400), v => { $('#tramo').style.width = $('#yo').style.left = v / 4 + '%'; }); const m = Math.max(0, K.fin - tren.s); cambia('r', m > 1000 ? (m / 1000).toFixed(1) + ' km' : m > 30 ? Math.round(m / 10) * 10 + ' m' : Math.round(m) + ' m', v => $('#rutaTxt').textContent = `Hohgrat · ${v}`);
}
export function ponMarca(p, t) { J.marca = p ? { p, t } : null; $('#marca span').textContent = t || ''; }
function marca() { const e = $('#marca'); if (!J.marca || J.modo !== 'pie' || dg) { e.style.display = 'none'; return; } const m = J.marca.p; v1.set(m.x, m.y + 2.35, m.z); v2.copy(v1).project(camara); const at = v2.z > 1; let x = (at ? -v2.x : v2.x), y = at ? -1 : v2.y; x = clamp(x, -.9, .9); y = clamp(y, -.62, .74); e.style.display = 'block'; e.style.transform = `translate(${(x * .5 + .5) * innerWidth}px,${(.5 - y * .5) * innerHeight}px)`; const d = Math.round(Math.hypot(m.x - pos.x, m.z - pos.z)); cambia('mk', J.marca.t + d, () => $('#marca span').textContent = `${J.marca.t} · ${d} m`); }
/* ---------- conducir ---------- */
let ultGolpe = 0, junta = 0;
function conduce(dt) {
  if (!J.quieto) { const d = (tec.w || 0) - (tec.s || 0); if (d) tren.acel = clamp(tren.acel + d * dt * .7); tren.freno = J.autoFreno ? 1 : tec.sp || frena ? 1 : 0; } if (tren.freno) tren.acel = J.autoFreno ? 0 : Math.min(tren.acel, hacia(tren.acel, 0, 3, dt));
  T.fisica(dt); const v = tren.v * 3.6, l = J.sinLimite ? 200 : limite(tren.s + 6), ex = Math.max(0, v - l - 4); let baja = 0; if (ex > 0) baja += .8 + ex * .17; if (tren.a < -1.42 && !J.autoFreno) baja += 1.2; J.animo = clamp(J.animo + (baja ? -baja : 1.1) * dt, 5, 100); tren.mece = hacia(tren.mece, clamp(ex / 20), 3, dt); tren.tiembla = clamp(ex / 40) * .5;
  if (ex > 0 && !(J.t < J.quejas)) { J.quejas = J.t + 9; aviso('¡Muy rápido! Los pasajeros se asustan', 2.2); S.fx.susto(); }
  if (tren.s > K.fin + 70) { tren.v = Math.min(tren.v, 1); J.autoFreno = true; }
}
/* ---------- audio continuo ---------- */
function oye() { const v = tren.v, d = J.modo === 'tren' ? 1 : clamp(1.2 - camara.position.distanceTo(T.loco.position) / 70), int = J.modo === 'tren' && (J.camV === 1 || J.camV === 2) ? 1.25 : 1, cu = G.cueva.value; S.nivel('viento', (.03 + G.nevada.value * .1) * (1 - cu) + v * .0016, 380 + G.nevada.value * 260 + v * 12); S.nivel('rueda', clamp(v / 22) * .34 * d * int * (1 + cu * .8), 140 + v * 9); S.nivel('fuego', J.modo === 'tren' && J.camV === 1 ? .025 : .008 * d); S.nivel('chirrido', tren.freF > .3 && v > .6 && v < 9 ? .035 * tren.freF * d : 0); S.nivel('alud', J.alud ? J.alud * .9 : 0);
  if (T.golpe.n !== ultGolpe) { ultGolpe = T.golpe.n; if (d > 0) S.fx.chuf((.25 + tren.acel * .75) * d * clamp(1.25 - v / 40, .4, 1), ultGolpe); } const j = Math.floor(tren.s / 14); if (j !== junta) { junta = j; if (v > 1 && d > 0) S.fx.clac(d * int * clamp(v / 10, .4, 1)); } }
/* ---------- ciclo ---------- */
export const porCuadro = []; J.aluMira = null;
export function logica(dt) {
  J.t += dt; G.tiempo.value = J.t; if (J.modo === 'tren') conduce(dt); else if (J.modo === 'pie') { tren.freF = 1; tren.v = 0; camina(dt); } else T.fisica(dt);
  T.coloca(J.t); const s = tren.s; G.cueva.value = J.modo === 'pie' ? 0 : clamp(Math.min((s + 2 - K.tun0) / 10, (K.tun1 + 24 - s) / 14)); if (heroe.g.parent === T.loco) { heroe.g.visible = J.camV !== 1; heroe.anima(dt); }
  T.vapor(dt, 1); T.mueveHumo(dt, M.viento); for (const f of porCuadro) f(dt);
  if (dg) { if (dg.n < dg.texto.length) { dg.n = Math.min(dg.texto.length, dg.n + dt * 52); dD.querySelector('p').textContent = dg.texto.slice(0, dg.n | 0); } else if (dg.auto && J.t > dg.auto && !dg.op) { cierra(0); } } if (tAv && J.t > tAv) { tAv = 0; $('#aviso').classList.remove('on'); }
  for (let i = colaE.length; i--;) if (colaE[i][0]()) { const [, r] = colaE[i]; colaE.splice(i, 1); r(); }
}
export function vista(dt) {
  document.body.classList.toggle('cine', !!J.cine); camaras(dt); cielo(); const en = J.modo === 'pie' || J.camV === 1 || J.camV === 2; const F = J.cine ? J.focoCine || cm : J.modo === 'pie' ? pos : T.c1.position; sombra(F, J.modo === 'pie' ? 34 : J.cine ? J.radioCine || 40 : 52); M.losasListas(J.salto); Vi.trozosVisibles(J.modo === 'pie' ? Vi.cercana(pos.x, pos.z, tren.s) : J.cine && J.sCine ? J.sCine : tren.s); M.bosqueCerca(); De.detalla(); M.nieva(dt); J.modo === 'tren' && !J.cine && tablero(); marca();
  foto.uNegro.value = J.negro; foto.uBlanco.value = J.blanco; foto.uExp.value = lerp(1, 1.5, G.cueva.value) * (J.expo || 1); foto.uBarra.value = J.cine && innerWidth > innerHeight && J.modo !== 'titulo' ? .07 : 0; dibuja();
}
let ant = 0, tq = [], techo = 2; function ciclo(ms) {
  requestAnimationFrame(ciclo); if (J.manual) return; const real = (ms - ant) / 1000, dt = Math.min(.05, real); ant = ms; if (J.pausa || document.hidden) return; logica(dt); vista(dt); oye();
  // Ajusta la nitidez a lo que aguanta el aparato: baja si va lento, y vuelve a subir. Nunca menos de un punto por píxel.
  // Los tirones sueltos (cargar, compilar) no cuentan: se usa el cuadro de en medio de cada tanda.
  tq.push(real); if (tq.length >= 90) { const m = tq.sort((x, y) => x - y)[45]; tq = []; if (J.t > 6) { if (m > 1 / 27 && calidad.px > .6) { calidad.px = Math.max(.6, calidad.px - .13); techo = calidad.px + .13; medidas(); } else if (m < 1 / 50 && calidad.px < Math.min(1, techo - .13)) { calidad.px = Math.min(1, calidad.px + .13); medidas(); } } }
}
/* ---------- menús ---------- */
const CAL = ['bajos', 'medios', 'altos'], op = guarda.lee(); calidad.n = op.cal ?? (TACTIL ? 0 : 1); let sonido = op.son ?? true; S.mudo(!sonido);
const pinta = () => { $('#opSon').textContent = 'Sonido: ' + (sonido ? 'sí' : 'no'); $('#opCal').textContent = 'Gráficos: ' + CAL[calidad.n]; }; pinta();
export function pausar(v = !J.pausa) { if (J.modo === 'titulo' || $('#final').classList.contains('on')) return; J.pausa = v; $('#pausa').classList.toggle('on', v); S.pausaAudio(v); if (v) $('#seguir').focus(); }
toca($('#pausaB'), () => pausar(true)); $('#seguir').onclick = () => pausar(false); $('#opSon').onclick = () => { sonido = !sonido; S.mudo(!sonido); guarda.pon({ son: sonido }); pinta(); }; $('#opCal').onclick = () => { calidad.n = (calidad.n + 1) % 3; calidad.px = 1; medidas(); guarda.pon({ cal: calidad.n }); pinta(); vista(0); };
$('#reinicia').onclick = $('#otra').onclick = () => { guarda.pon({ etapa: 0, postales: [] }); location.reload(); }; document.addEventListener('visibilitychange', () => { if (document.hidden && J.modo !== 'titulo') pausar(true); }); addEventListener('resize', () => { medidas(); ul = {}; });
medidas(); paso(.92, 'Poniendo la nieve…');
// Sin esperar aquí: historia.js importa este archivo y se bloquearían entre sí.
(async () => {
const Hi = await import('./historia.js'); await Hi.prepara();
window.__E = { J, T, tren, K, Vi, M, S, G, ctl, tec, pos, heroe, Hi, V3, camara, renderer, avanza, pulsaAccion, silba, cambiaCam, escena, clima, foto, aTren, aPie, async paso(n, dt = 1 / 30, hab) { J.manual = true; for (let i = 0; i < n; i++) { hab?.(); logica(dt); await 0; await 0; await 0; } }, ver(dt = .05) { J.manual = true; J.salto = true; vista(dt); }, frena(v) { frena = v; } };
paso(1, '¡Todos a bordo!'); J.salto = true; logica(.016); vista(.016); requestAnimationFrame(t => { ant = t; ciclo(t); const c = $('#cargando'); c.style.opacity = 0; setTimeout(() => c.remove(), 900); window.__listo = true; }); Hi.portada();
})();
