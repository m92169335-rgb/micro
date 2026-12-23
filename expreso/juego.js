// El juego: ciclo principal, controles, cámaras y tablero. La historia vive en historia.js.
import { FR, MUNDO, THREE, $, renderer, escena, camara, G, SOL, clamp, lerp, suave, hacia, V3, TACTIL, cielo, clima, sombra, medidas, dibuja, foto, calidad, calienta, texListas } from './nucleo.js';
const paso = (n, t) => { $('#barra').style.width = n * 100 + '%'; $('#cargaTxt').textContent = t; };
paso(.15, 'Levantando las montañas…'); const M = await import('./mundo.js');
paso(.4, 'Tendiendo la vía…'); const Vi = await import('./via.js');
paso(.55, 'Calentando la caldera…'); const T = await import('./tren.js');
paso(.7, 'Despertando al pueblo…'); const Gn = await import('./gente.js'); const S = await import('./sonido.js');
paso(.8, 'Plantando el bosque…'); await texListas(); await M.bosque(); const De = await import('./detalle.js'); await De.siembra(); De.fuera.push(...Vi.PARADAS.flatMap(s => { const p = Vi.punto(s - 7); return [[p.x - 16, p.z - 16, p.x + 16, p.z + 16]]; }), ...(FR ? [[735, 1930, 1000, 2066], [6990, 2375, 7255, 2512], [6990, 2230, 7030, 2275]] : [[735, 2300, 1000, 2436], [6965, 2470, 7255, 2592]]));
const C = await import('./cabina.js'), Dr = await import('./dron.js'), Mq = C.M;
const { tren } = T, { punto, rumbo, K, LARGO } = Vi, { H } = M;

let ul = {};
export const J = { modo: 'titulo', t: 0, pausa: false, cine: null, cam: 1, guia: null, foco: null, animo: 100, quieto: false, postales: 0, blanco: 0, negro: 0, tiembla: 0, solidos: [], cosas: [], lim: 80, zona: null };
const guarda = { lee() { try { return JSON.parse(localStorage.getItem('expreso1')) || {}; } catch { return {}; } }, pon(o) { try { localStorage.setItem('expreso1', JSON.stringify({ ...this.lee(), ...o })); } catch { } } };
export { guarda };
/* ---------- espera de la historia ---------- */
const colaE = []; export const hasta = f => new Promise(r => colaE.push([f, r])); export const espera = s => { const t = J.t + s; return hasta(() => J.t >= t); };
/** Botón confiable: tras arrastrar la vista, el navegador puede tragarse el 'click', así que se responde al levantar el dedo. El click queda para el teclado. */
function toca(el, fn) { let t = -1e9; el.addEventListener('pointerup', e => { const r = el.getBoundingClientRect(); if (e.clientX < r.left - 12 || e.clientX > r.right + 12 || e.clientY < r.top - 12 || e.clientY > r.bottom + 12) return; t = performance.now(); fn(e); }); el.addEventListener('click', e => { if (performance.now() - t > 700) fn(e); }); }
/* ---------- controles ---------- */
export const ctl = { x: 0, y: 0, corre: false, yaw: 0, pitch: .22, dYaw: 0, zoom: 1 }; const tec = {};
const tecla = { KeyW: 'w', ArrowUp: 'fw', KeyS: 's', ArrowDown: 'fs', KeyA: 'a', ArrowLeft: 'fa', KeyD: 'd', ArrowRight: 'fd', ShiftLeft: 'sh', ShiftRight: 'sh', Space: 'sp' };
addEventListener('keydown', e => {
  if (e.target.closest?.('button') && (e.code === 'Space' || e.code === 'Enter')) return; if (tecla[e.code]) { tec[tecla[e.code]] = 1; e.preventDefault(); } if (e.repeat) return;
  if (e.code === 'KeyE' || e.code === 'Enter' || e.code === 'Space' && J.modo === 'pie') pulsaAccion(); if (e.code === 'KeyC') cambiaCam(); if (e.code === 'KeyH') silba(true); if (J.modo === 'tren' && !J.quieto) { if (e.code === 'ArrowRight' || e.code === 'ArrowLeft') C.usa('marcha', e.code === 'ArrowRight' ? (tren.marcha < 0 ? .5 : 1) : tren.marcha > 0 ? .5 : 0); if (J.camV === 1) { const v = { Digit1: 'conducir', Digit2: 'caldera', Digit3: 'carbon' }[e.code]; if (v) C.vista(v); } } if (e.code === 'Escape' || e.code === 'KeyP') pausar();
}); addEventListener('keyup', e => { if (tecla[e.code]) tec[tecla[e.code]] = 0; if (e.code === 'KeyH') silba(false); }); addEventListener('blur', () => { for (const k in tec) tec[k] = 0; frena = false; silba(false); C.suelto(); });
export const enCabina = () => J.modo === 'tren' && J.camV === 1 && !J.cine; const manda = () => enCabina() && !J.quieto; let pz = 0;
const lz = $('#lienzo'), dedos = new Map(); let palo = null; addEventListener('contextmenu', e => e.preventDefault());
lz.addEventListener('pointerdown', e => { S.enciende(); lz.setPointerCapture(e.pointerId); if (manda() && C.toma(e.pointerId, e.clientX, e.clientY)) return; if (e.pointerType !== 'mouse' && (J.modo === 'pie' || enCabina()) && e.clientX < innerWidth * .45 && !palo) { palo = { id: e.pointerId, x: e.clientX, y: e.clientY }; const p = $('#palanca'); p.style.cssText = `display:block;left:${e.clientX}px;top:${e.clientY}px`; p.firstChild.style.transform = ''; } else dedos.set(e.pointerId, [e.clientX, e.clientY]); });
lz.addEventListener('pointermove', e => {
  if (palo?.id === e.pointerId) { let dx = e.clientX - palo.x, dy = e.clientY - palo.y; const l = Math.hypot(dx, dy), R = 50, k = l > R ? R / l : 1; dx *= k; dy *= k; ctl.x = dx / R; ctl.y = -dy / R; ctl.corre = l > R * .85; $('#palanca i').style.transform = `translate(${dx}px,${dy}px)`; return; }
  if (C.mueve(e.pointerId, e.clientX, e.clientY)) return; const d = dedos.get(e.pointerId); if (!d) { if (e.pointerType === 'mouse') lz.style.cursor = manda() && C.pasa(e.clientX, e.clientY) ? 'pointer' : ''; return; }
  if (dedos.size === 2 && J.modo === 'tren') { d[0] = e.clientX; d[1] = e.clientY; const [a, b] = [...dedos.values()], l = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pz) ctl.zoom = clamp(ctl.zoom * pz / l, .45, 1.8); pz = l; return; } C.interrumpe(); const s = e.pointerType === 'mouse' ? .0042 : .0066; ctl.yaw -= (e.clientX - d[0]) * s; ctl.pitch = clamp(ctl.pitch + (e.clientY - d[1]) * s * .8, enCabina() ? -1.1 : -.55, 1.15); d[0] = e.clientX; d[1] = e.clientY; ctl.toco = J.t;
});
const suelta = e => { pz = 0; if (C.suelta(e.pointerId)) return; if (palo?.id === e.pointerId) { palo = null; ctl.x = ctl.y = 0; ctl.corre = false; $('#palanca').style.display = 'none'; } dedos.delete(e.pointerId); }; lz.addEventListener('pointerup', suelta); lz.addEventListener('pointercancel', suelta); lz.addEventListener('wheel', e => { e.preventDefault(); ctl.zoom = clamp(ctl.zoom * Math.exp(e.deltaY * .0011), .45, 1.8); }, { passive: false });
let frena = false; const vb = $('#vaporB'); const pv = e => { const r = vb.getBoundingClientRect(); tren.acel = clamp((r.bottom - 31 - e.clientY) / (r.height - 62)); if (tren.acel < .06) tren.acel = 0; listo(); };
/** Fuera de la cabina, dar vapor también suelta el freno y mete la marcha. */ const listo = () => { if (tren.acel > .1 && !enCabina()) { Mq.freno = Mq.emerg = 0; if (!tren.marcha) tren.marcha = 1; } };
vb.addEventListener('pointerdown', e => { vb.setPointerCapture(e.pointerId); S.enciende(); pv(e); }); vb.addEventListener('pointermove', e => { if (vb.hasPointerCapture(e.pointerId)) pv(e); });
const fb = $('#frenoB'); fb.addEventListener('pointerdown', e => { fb.setPointerCapture(e.pointerId); frena = true; }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) fb.addEventListener(n, () => frena = false);
{ const b = $('#silba'); b.addEventListener('pointerdown', e => { b.setPointerCapture(e.pointerId); silba(true); }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, () => silba(false)); } document.querySelectorAll('#puestos button').forEach(b => toca(b, () => C.vista(b.dataset.v))); toca($('#cam'), () => cambiaCam()); toca($('#accion'), () => pulsaAccion());
/** silba(true) mientras lo jalas, silba(false) al soltar; sin nada, un toque corto. */
export function silba(on) { if (on === false) { if (S.silbando() && J.t - J.sil0 < .5 && !J.quieto) { J.silT = J.sil0 + .5; return; } if (S.silbando()) { S.jala(false); tren.silbando = 0; } J.silT = 0; return; } if (J.modo !== 'tren' || J.quieto || S.silbando()) return; if (J.usaCampana && !enCabina()) { if (on) { S.fx.campana(); J.alCampana?.(); } return; } S.jala(true); J.sil0 = J.t; tren.silbando = 1; J.silT = on ? 0 : J.t + .9; J.alSilbar?.(); }
const ORDEN = [1, 0, 4, 2, 3], NCAM = { 0: 'Persecución: acerca o aleja con dos dedos', 1: 'Cabina', 2: 'Vagón de pasajeros', 3: 'Cámara de película', 4: 'Dron' };
export function cambiaCam(n) { if (J.modo !== 'tren') return; J.cam = n ?? ORDEN[(ORDEN.indexOf(J.cam) + 1) % 5]; C.suelto(); silba(false); ctl.zoom = 1; if (J.cam === 1) C.entra(); else { ctl.yaw = 0; ctl.pitch = J.cam ? 0 : .2; } J.salto = true; if (n === undefined) aviso(!TACTIL && J.cam === 0 ? 'Persecución: acerca o aleja con la rueda' : NCAM[J.cam], 1.6); }
/* ---------- avisos y diálogo ---------- */
let tAv = 0; export function aviso(t, s = 3) { const a = $('#aviso'); a.textContent = t; a.classList.add('on'); tAv = J.t + s; }
export function meta(t) { const m = $('#meta'); m.classList.toggle('on', !!t); if (t) { m.querySelector('span').textContent = t; m.classList.remove('nuevo'); void m.offsetWidth; m.classList.add('nuevo'); } J.meta = t; }
const LL = { vapor: '#vaporB', freno: '#frenoB', silbato: '#silba' };
/** Señala qué control usar: flecha en la cabina, brillo en los botones de fuera. */
export function pide(n) { J.guia = n || null; for (const k in LL) $(LL[k]).classList.toggle('llama', k === n); }
let gT = null; const FRA = ['«Señores pasajeros, gracias por viajar con nosotros»', FR ? '«A los lados pueden ver los campos de Francia»' : '«A los lados pueden ver los Alpes suizos»', '«Hoy el paisaje es gratis. ¡Disfruten!»', '«Su maquinista les desea buen viaje»'];
C.conecta({ J, ctl, enCabina, silba, limite: () => J.sinLimite ? 0 : limite(tren.s + 6), aviso: (a, s) => aviso(a, s), guia: (n, s) => gT = { n, t: J.t + s }, uso: n => { if (gT?.n === n) gT = null; J.alUsar?.(n); }, campana: () => J.alCampana?.(), mira: (id, x, y) => dedos.set(id, [x, y]),
  anuncia() { aviso(G.cueva.value > .5 ? '«Vamos por un túnel. No se asomen»' : tren.s > K.via0 - 200 && tren.s < K.via1 ? '«¡Cruzamos el gran viaducto!»' : tren.s > K.fin - 900 ? `«Próxima estación: ${MUNDO.fin}»` : FRA[Math.random() * 4 | 0], 3); if (!(J.t < J.anT)) { J.anT = J.t + 45; J.animo = Math.min(100, J.animo + 10); } } });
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
export function aTren(cam = 1) { J.modo = 'tren'; document.body.classList.remove('pie'); document.body.classList.add('tren'); T.loco.add(heroe.g); heroe.pon(-2.75, 1.47, .6, 0); heroe.pose = null; J.cerca = null; tren.freno = 0; J.camV = cam; cambiaCam(cam); ul = {}; J.salto = true; }
export function choque(p, r) {
  for (const s of J.solidos) { if (s.r) { const dx = p.x - s.x, dz = p.z - s.z, d = Math.hypot(dx, dz), m = s.r + r; if (d < m && d > .001) { p.x = s.x + dx / d * m; p.z = s.z + dz / d * m; } continue; } const c = Math.cos(s.f), e = Math.sin(s.f), dx = p.x - s.x, dz = p.z - s.z; let u = dx * c - dz * e, v = dx * e + dz * c; const a = s.a + r, b = s.b + r; if (Math.abs(u) < a && Math.abs(v) < b) { if (a - Math.abs(u) < b - Math.abs(v)) u = Math.sign(u) * a; else v = Math.sign(v) * b; p.x = s.x + u * c + v * e; p.z = s.z - u * e + v * c; } }
  for (const t of M.arbolesCerca(p.x, p.z, 1)) { const dx = p.x - t.x, dz = p.z - t.z, d = Math.hypot(dx, dz), m = .3 + r; if (d < m && d > .001) { p.x = t.x + dx / d * m; p.z = t.z + dz / d * m; } }
  const s = Vi.cercana(p.x, p.z, tren.s - 12), q = punto(s), g = rumbo(s), l = -(p.x - q.x) * Math.sin(g) + (p.z - q.z) * Math.cos(g); if (s > tren.s - T.cola() && s < tren.s + 5.2 && Math.abs(l) < 1.55 + r) { const n = (l < 0 ? -1 : 1) * (1.55 + r) - l; p.x -= Math.sin(g) * n; p.z += Math.cos(g) * n; }
}
const ejeX = () => (tec.d || 0) - (tec.a || 0) + ctl.x, ejeY = () => (tec.w || 0) - (tec.s || 0) + ctl.y;
function camina(dt) {
  let x = ejeX() + (tec.fd || 0) - (tec.fa || 0), y = ejeY() + (tec.fw || 0) - (tec.fs || 0); const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } const quieto = J.quieto || J.cine || dg || heroe.pose; const m = quieto ? 0 : Math.min(l, 1);
  const vm = m * (tec.sh || ctl.corre ? 5.6 : 2.7) * (J.vel || 1); vel = hacia(vel, vm, 9, dt);
  if (m > .05) { const an = Math.atan2(y, x) + ctl.yaw - Math.PI / 2 + Math.PI, dy = an - heroe.yaw; heroe.yaw += Math.atan2(Math.sin(dy), Math.cos(dy)) * (1 - Math.exp(-11 * dt)); }
  if (vel > .02) { pos.x += Math.cos(heroe.yaw) * vel * dt; pos.z -= Math.sin(heroe.yaw) * vel * dt; choque(pos, .32); const L = J.zona; if (L) { const cx = clamp(pos.x, L[0], L[2]), cz = clamp(pos.z, L[1], L[3]); if (cx !== pos.x || cz !== pos.z) { pos.x = cx; pos.z = cz; if (!(J.t < J.frio)) { J.frio = J.t + 6; aviso(FR ? 'Por allá ya no hay nada. Mejor quédate en el pueblo.' : 'Hace mucho frío por allá. Mejor quédate en el pueblo.', 2.4); } } } const p = Math.floor(heroe.f / Math.PI); if (p !== pasoN) { pasoN = p; S.fx.paso(); if (vel > 2) T.humo(V3(pos.x, pos.y + .05, pos.z), V3(0, .4, 0), .1, .5, .7, .25, 1.05, 0); } }
  const s = suelo(pos.x, pos.z); pos.y = hacia(pos.y, s, 14, dt); heroe.g.position.copy(pos); heroe.anima(dt, vel);
  let b = null, bd = 1e9; if (!quieto) for (const c of J.cosas) { if (!c.on) continue; const d = Math.hypot(c.p.x - pos.x, c.p.z - pos.z); if (d < (c.r || 2.3) && d < bd) { b = c; bd = d; } } if (b !== J.cerca) { J.cerca = b; const a = $('#accion'); a.style.display = b ? 'flex' : 'none'; if (b) a.querySelector('span').textContent = b.txt; } else if (quieto && $('#accion').style.display !== 'none') $('#accion').style.display = 'none';
  heroe.mira = b ? V3(b.p.x, b.p.y + .8, b.p.z) : null;
}
/** Modo desarrollador: vuela hacia donde miras y atraviesa todo. */
function vuela(dt) { const x = clamp(ejeX() + (tec.fd || 0) - (tec.fa || 0), -1, 1), y = clamp(ejeY() + (tec.fw || 0) - (tec.fs || 0), -1, 1), a = ctl.yaw + Math.PI, c = Math.cos(ctl.pitch), s = Math.sin(a), k = Math.cos(a), v = J.quieto || J.cine || dg ? 0 : 22 * (J.vel || 1) * dt; pos.x += (k * y * c + s * x) * v; pos.z += (-s * y * c + k * x) * v; pos.y = Math.max(H(pos.x, pos.z) + .1, pos.y - Math.sin(ctl.pitch) * y * v); if (Math.hypot(x, y) > .1) { const d = a - Math.atan2(x, y) - heroe.yaw; heroe.yaw += Math.atan2(Math.sin(d), Math.cos(d)) * (1 - Math.exp(-9 * dt)); } vel = 0; heroe.g.position.copy(pos); heroe.anima(dt, 0); $('#accion').style.display = 'none'; J.cerca = null; }
/** Agrega algo con lo que se puede interactuar. */
export function cosa(p, txt, fn, r) { const c = { p, txt, fn, r, on: true }; J.cosas.push(c); return c; }
/* ---------- cámaras ---------- */
const cp = V3(), cm = V3(), v1 = V3(), v2 = V3(); let sac = 0, cineS = null, fov = 55;
export const enFoco = () => J.modo === 'pie' ? pos : T.c1.position;
function camaras(dt) {
  let f = 55, dur = J.salto; J.salto = false; const retrato = innerHeight > innerWidth ? 14 : 0;
  if (J.cine) { const r = J.cine(J.t, dt); J.rol = r.rol || 0; cp.copy(r.p); cm.copy(r.m); f = r.f || 45; dur = true; }
  else if (J.modo === 'pie') {
    const d = 4.6, h = 1.55; v1.set(pos.x, pos.y + h, pos.z); const cy = Math.cos(ctl.pitch), sx = Math.sin(ctl.yaw), cx = Math.cos(ctl.yaw); v2.set(v1.x + cx * cy * d, v1.y + Math.sin(ctl.pitch) * d, v1.z - sx * cy * d);
    let k = 1; for (let i = 1; i <= 8; i++) { const q = i / 8; v2.set(v1.x + cx * cy * d * q, v1.y + Math.sin(ctl.pitch) * d * q, v1.z - sx * cy * d * q); if (v2.y < suelo(v2.x, v2.z) + .25 || J.solidos.some(s => !s.r && v2.y < s.y + s.h && dentro(s, v2, .25))) { k = Math.max(.22, (i - 1) / 8); break; } } J.kc = dur ? k : k < (J.kc ?? 1) ? k : hacia(J.kc, k, 4, dt); k = J.kc; v2.set(v1.x + cx * cy * d * k, v1.y + Math.sin(ctl.pitch) * d * k, v1.z - sx * cy * d * k); v2.y = Math.max(v2.y, suelo(v2.x, v2.z) + .3);
    v1.x += sx * -.35; v1.z += cx * -.35; cp.lerpVectors(cp, v2, dur ? 1 : 1 - Math.exp(-14 * dt)); cm.lerpVectors(cm, v1, dur ? 1 : 1 - Math.exp(-18 * dt)); f = 58;
  } else if (J.modo === 'tren') {
    const s = tren.s, tn = s + 6 > K.tun0 && s - 62 < K.tun1, ga = s + 4 > K.gal0 && s - 50 < K.gal1; let c = J.cam; if (c !== 1 && c !== 2 && (tn || ga && c > 2)) c = 5; const nv = c !== J.camV; if (nv) { J.camV = c; dur = true; cineS = null; } if (dur) J.rA = null;
    const r = rumbo(s), loc = (o, x, y, z, yw, pt) => { cp.set(x, y, z).applyMatrix4(o.matrixWorld); v1.set(Math.cos(pt) * Math.cos(yw), Math.sin(pt), -Math.cos(pt) * Math.sin(yw)).transformDirection(o.matrixWorld); cm.copy(cp).addScaledVector(v1, 20); dur = true; };
    if (c === 0) { // persigue desde atrás, con peso: gira un poco después que el tren y se aleja al acelerar
      const fr = J.aluCam, meta = -r + (fr ? -.42 : Math.PI + .46); J.rA ??= meta; const dg = Math.atan2(Math.sin(meta - J.rA), Math.cos(meta - J.rA)); J.rA += dg * (1 - Math.exp(-1.5 * dt)); J.jala = hacia(dur ? 0 : J.jala || 0, clamp(tren.a, -1.2, 1), 1.6, dt); const ry = J.rA + ctl.yaw, d = ((fr ? 32 : 21) + (TACTIL ? 2 : 0) + retrato * .8) * ctl.zoom + tren.v * .22 + J.jala * 2.5, pt = clamp(ctl.pitch, -.08, 1.25);
      punto(s - (fr ? 5 : 1.5), v1, fr ? -5 : 0, fr ? 5 : 3); v2.set(v1.x + Math.cos(ry) * Math.cos(pt) * d, v1.y + Math.sin(pt) * d, v1.z - Math.sin(ry) * Math.cos(pt) * d); if (ga) v2.y = Math.max(v2.y, v1.y + 10); v2.y = Math.max(v2.y, H(v2.x, v2.z) + 1.4); J.cy = dur ? v2.y : Math.max(hacia(J.cy, v2.y, 5, dt), H(v2.x, v2.z) + .9); v2.y = J.cy; cp.copy(v2); cm.copy(v1); f = 52 + Math.abs(tren.v) * .5; dur = true; }
    if (c === 1) { if (J.quieto) C.camina(dt, 0, 0); else C.camina(dt, ejeX(), ejeY()); C.ojos(cp, cm, dt); f = innerHeight > innerWidth ? 70 : 69; dur = true; }
    if (c === 4) { f = Dr.dron(dt, ctl.zoom, ctl.yaw, cp, cm, dur); dur = true; }
    if (c === 5) { const l = Math.sin(J.t * .21); punto(s + 15 + 3 * Math.sin(J.t * .33), cp, l * 1.9, 1.5 + .7 * Math.sin(J.t * .27)); punto(s - 4, cm, -l * .4, 2.4); f = 58; dur = true; }
    if (c === 2 && T.lleva('mirador')) { loc(T.extras.mirador, -.75, 2.62, 0, ctl.yaw, -ctl.pitch + .04); f = 66; } else if (c === 2) { loc(T.c1, -5.55 + 4.5 * 1.3875 + .12, 2.5, .6, ctl.yaw - .55, -ctl.pitch - .02); f = 62; }
    if (c === 3) { if (!cineS || s - cineS.s > 40 || J.t > cineS.t) { cineS = null; for (let i = 0; i < 14 && !cineS; i++) { const a = s + 46 + Math.random() * 50, l = (Math.random() < .6 ? 1 : -1) * (7 + Math.random() * 20), p = punto(Math.min(a, LARGO - 5), V3(), l), y = Math.max(H(p.x, p.z) + 1.2 + Math.random() * 3, p.y + (Math.random() < .5 ? 1.2 : 5)); if (y - p.y > 14 || M.arbolesCerca(p.x, p.z, 5).length || a > K.via0 - 30 && a < K.via1 + 5 && Math.abs(l) < 9) continue; cineS = { p: p.setY(y), s: a, t: J.t + 11, z: 34 + Math.random() * 16 }; } cineS ??= { p: punto(s + 60, V3(), 9, 4), s: s + 60, t: J.t + 5, z: 45 }; } cp.copy(cineS.p); punto(s - 5, cm, 0, 2); f = cineS.z; dur = true; }
  }
  sac = hacia(sac, J.tiembla + tren.tiembla, 6, dt); const a = sac * .16; camara.position.set(cp.x + Math.sin(J.t * 41) * a, cp.y + Math.sin(J.t * 53) * a, cp.z + Math.sin(J.t * 47) * a); camara.lookAt(cm); if (J.cine && J.rol) camara.rotateZ(J.rol); fov = J.cine || J.camV !== J.cv0 ? f : hacia(fov, f, 3, dt); J.cv0 = J.camV; const ff = Math.min(fov + (innerHeight > innerWidth && !J.cine ? 12 : innerHeight > innerWidth ? 18 : 0), 80); if (Math.abs(camara.fov - ff) > .02) { camara.fov = ff; camara.updateProjectionMatrix(); } camara.updateMatrixWorld();
}
const dentro = (s, p, r) => { const c = Math.cos(s.f), e = Math.sin(s.f), dx = p.x - s.x, dz = p.z - s.z; return Math.abs(dx * c - dz * e) < s.a + r && Math.abs(dx * e + dz * c) < s.b + r; };
/* ---------- tablero ---------- */
const pol = (v, r) => { const a = (-220 + v / 100 * 260) * Math.PI / 180; return [100 + Math.cos(a) * r, 100 + Math.sin(a) * r]; };
$('#rayas').innerHTML = Array.from({ length: 11 }, (_, i) => { const [a, b] = pol(i * 10, 86), [c, d] = pol(i * 10, i % 2 ? 78 : 73), [e, f] = pol(i * 10, 59); return `<line x1="${a}" y1="${b}" x2="${c}" y2="${d}"/>` + (i % 2 ? '' : `<text x="${e}" y="${f + 5}">${i * 10}</text>`); }).join('');
$('#caras').innerHTML = Array(5).fill('<svg viewBox="0 0 24 24"><path d="M12 21 4 12.6A5.2 5.2 0 0 1 12 6a5.2 5.2 0 0 1 8 6.6z"/></svg>').join('');
$('#linea').insertAdjacentHTML('beforeend', [0, K.fin].map(s => `<em style="left:${(s - 330 * (s === 0 ? 0 : 1)) / (K.fin - 330) * 100}%"></em>`).join(''));
const LIM = FR ? [[0, 620, 40], [K.tun0 - 60, K.tun1 + 20, 60], [K.via0 - 110, K.via1 + 30, 40], [K.fuga1 + 60, K.fin0, 60], [K.fin0, 9999, 40]] : [[0, 640, 40], [K.via0 - 70, K.via1 + 20, 50], [K.via1 + 20, K.tun1, 60], [K.gal1 + 60, 6900, 60], [6900, 9999, 40]]; export const limite = s => LIM.find(l => s >= l[0] && s < l[1])?.[2] || 80; export const LIMITES = LIM;
const cambia = (k, v, f) => { if (ul[k] !== v) { ul[k] = v; f(v); } };
function tablero() {
  const kh = Math.round(Math.abs(tren.v) * 3.6); cambia('v', kh, v => { $('#vel').textContent = v; $('#aguja').style.transform = `rotate(${-130 + Math.min(v, 100) * 2.6}deg)`; }); const l = J.sinLimite ? 0 : limite(tren.s + 6);
  cambia('l', l, v => { const e = $('#lim'); e.classList.toggle('on', v > 0 && v < 80); e.textContent = v || ''; const [a, b] = pol(v || 100, 86), [c, d] = pol(100, 86); $('#arcoL').setAttribute('d', v ? `M${a} ${b}A86 86 0 ${100 - v > 69 ? 1 : 0} 1 ${c} ${d}` : ''); }); cambia('m', l > 0 && kh > l + 4, v => { $('#lim').classList.toggle('mal', v); $('#mini').classList.toggle('mal', v); }); const fk = K.fin - tren.s, tk = fk > 1000 ? (fk / 1000).toFixed(1) + ' km' : Math.max(0, Math.round(fk / 10) * 10) + ' m'; cambia('mi', kh + '|' + l + tk, () => $('#mini').innerHTML = `<b>${kh}</b> km/h${l && l < 80 ? ` <em>máx. ${l}</em>` : ''}<small>${MUNDO.fin} a ${tk}</small>`);
  cambia('c', Math.ceil(J.animo / 20), (v) => { document.querySelectorAll('#caras svg').forEach((e, i) => e.classList.toggle('on', i < v)); if (v < (ul.c0 ?? 5)) { const a = $('#animo'); a.classList.remove('mal'); void a.offsetWidth; a.classList.add('mal'); } ul.c0 = v; });
  cambia('a', Math.round(tren.acel * 50), v => { const h = vb.clientHeight - 62; $('#vaporB i').style.height = h * v / 50 + 'px'; $('#vaporB u').style.transform = `translateY(${-h * v / 50}px)`; vb.setAttribute('aria-valuenow', v * 2); }); cambia('f', tren.freno > .1, v => fb.classList.toggle('on', v));
  const q = clamp((tren.s - 330) / (K.fin - 330)); cambia('q', Math.round(q * 400), v => { $('#tramo').style.width = $('#yo').style.left = v / 4 + '%'; }); const m = Math.max(0, K.fin - tren.s); cambia('r', m > 1000 ? (m / 1000).toFixed(1) + ' km' : m > 30 ? Math.round(m / 10) * 10 + ' m' : Math.round(m) + ' m', v => $('#rutaTxt').textContent = `${MUNDO.fin} · ${v}`);
}
export function ponMarca(p, t) { J.marca = p ? { p, t } : null; $('#marca span').textContent = t || ''; }
function marca() { const e = $('#marca'); if (!J.marca || J.modo !== 'pie' || dg) { e.style.display = 'none'; return; } const m = J.marca.p; v1.set(m.x, m.y + 2.35, m.z); v2.copy(v1).project(camara); const at = v2.z > 1; let x = (at ? -v2.x : v2.x), y = at ? -1 : v2.y; x = clamp(x, -.9, .9); y = clamp(y, -.62, .74); e.style.display = 'block'; e.style.transform = `translate(${(x * .5 + .5) * innerWidth}px,${(.5 - y * .5) * innerHeight}px)`; const d = Math.round(Math.hypot(m.x - pos.x, m.z - pos.z)); cambia('mk', J.marca.t + d, () => $('#marca span').textContent = `${J.marca.t} · ${d} m`); }
/* ---------- conducir ---------- */
let ultGolpe = 0, junta = 0;
function conduce(dt) {
  if (J.silT && J.t > J.silT) silba(false); if (S.silbando()) tren.silbando = 1; if (J.quieto && S.silbando()) silba(false);
  if (!J.quieto) { const d = (tec.fw || 0) - (tec.fs || 0) + (enCabina() ? 0 : (tec.w || 0) - (tec.s || 0)); if (d) { tren.acel = clamp(tren.acel + d * dt * .7); listo(); } const pisa = tec.sp || frena; if (pisa && !enCabina()) Mq.freno = 0; tren.freno = J.autoFreno || pisa ? 1 : Mq.freno; if (J.autoFreno) tren.acel = 0; else if (pisa) tren.acel = Math.min(tren.acel, hacia(tren.acel, 0, 3, dt)); }
  C.simula(dt); tren.hielo = (G.nevada.value > .6 || G.lluvia.value > .5) && G.cueva.value < .5 ? 1 : 0; const cue = G.cueva.value > .5, osc = (cue || J.clima === 'niebla' && clima.niebla > .3 && tren.s > 420) && !Mq.faro; if (!enCabina()) { if (G.cueva.value > .2 || J.clima === 'niebla') Mq.faro = 1; } else if (osc && !(J.t < J.oT)) { J.oT = J.t + 14; aviso(cue ? '¡Está oscuro! Prende el faro' : 'No se ve con la niebla. Prende el faro', 2.4); gT = { n: 'faro', t: J.t + 6 }; }
  const frio = (G.nevada.value > .5 || J.frioM) && !Mq.calor && enCabina() && !J.sinLimite; if (frio && !(J.t < J.fT)) { J.fT = J.t + 40; aviso('Los pasajeros tienen frío: abre el calor', 2.6); gT = { n: 'calor', t: J.t + 6 }; }
  T.fisica(dt); const v = Math.abs(tren.v) * 3.6, l = J.sinLimite ? 200 : limite(tren.s + 6), ex = Math.max(0, v - l - 4); let baja = 0; if (ex > 0) baja += .8 + ex * .17; if (tren.a < -(J.brusco || 1.42) && !J.autoFreno) baja += Mq.emerg ? 5 : 1.2; if ((osc || frio) && !baja) baja = J.animo > 55 ? .7 : .01; J.animo = clamp(J.animo + (baja ? -baja * (J.mimo > 1 ? .7 : 1) : (Mq.calor ? 1.9 : 1.1) * (J.mimo || 1)) * dt, 5, 100); tren.mece = hacia(tren.mece, clamp(ex / 20), 3, dt); tren.tiembla = clamp(ex / 40) * .5;
  if (ex > 0 && !(J.t < J.quejas)) { J.quejas = J.t + 9; aviso('¡Muy rápido! Los pasajeros se asustan', 2.2); S.fx.susto(); }
  if (tren.s > K.fin + 70) { tren.v = Math.min(tren.v, 1); J.autoFreno = true; }
}
/* ---------- audio continuo ---------- */
function oye() {
  const v = Math.abs(tren.v), en = J.modo === 'tren' && !J.cine, dis = camara.position.distanceTo(T.loco.position), d = en && J.camV < 3 ? 1 : clamp(1.3 - dis / 95, J.cine ? .25 : 0, 1);
  S.mezcla({ v: tren.v, acel: tren.acel, freno: tren.freF, emerg: Mq.emerg, cerca: d, dentro: en && J.camV === 1, vagon: en && J.camV === 2, ventana: C.abierta(), cueva: G.cueva.value, nevada: G.nevada.value, lluvia: G.lluvia.value, horno: Mq.horno, fuego: Mq.fuego, purga: Mq.purga, seguro: Mq.seguro, patina: tren.patina, alud: J.alud || 0 });
  if (T.golpe.n !== ultGolpe) { ultGolpe = T.golpe.n; if (d > 0 && v < 34) S.fx.chuf(clamp(tren.acel * tren.fuerza * .9 + .1), ultGolpe, v); } const j = Math.floor(tren.s / 14); if (j !== junta) { junta = j; if (v > .6 && d > 0) S.fx.clac(clamp(v / 12, .3, 1), j); }
}
/* ---------- ciclo ---------- */
export const porCuadro = []; J.aluMira = null;
export function logica(dt) {
  J.t += dt; G.tiempo.value = J.t; if (J.modo === 'tren') conduce(dt); else if (J.modo === 'pie') { tren.freF = 1; tren.v = 0; J.vuela ? vuela(dt) : camina(dt); } else T.fisica(dt);
  T.coloca(J.t); if (J.modo !== 'tren') { tren.fuerza = tren.marcha = 1; tren.resbala = tren.emerg = 0; } const s = tren.s; G.cueva.value = J.modo === 'pie' ? 0 : clamp(Math.min((s + 2 - K.tun0) / 10, (K.tun1 + 24 - s) / 14)); if (heroe.g.parent === T.loco) { heroe.g.visible = J.camV !== 1; heroe.anima(dt); }
  T.vapor(dt, 1); T.mueveHumo(dt, M.viento); for (const f of porCuadro) f(dt);
  if (dg) { if (dg.n < dg.texto.length) { dg.n = Math.min(dg.texto.length, dg.n + dt * 52); dD.querySelector('p').textContent = dg.texto.slice(0, dg.n | 0); } else if (dg.auto && J.t > dg.auto && !dg.op) { cierra(0); } } if (tAv && J.t > tAv) { tAv = 0; $('#aviso').classList.remove('on'); }
  for (let i = colaE.length; i--;) if (colaE[i][0]()) { const [, r] = colaE[i]; colaE.splice(i, 1); r(); }
}
export function vista(dt) {
  document.body.classList.toggle('cine', !!J.cine); camaras(dt); const cb = enCabina(); document.body.classList.toggle('encab', cb); document.body.classList.toggle('altimon', cb && C.alTimon()); C.pinta(dt, camara.position.distanceTo(T.loco.position)); if (J.modo === 'tren') C.rotula(cb && !J.quieto && !J.negro ? gT && J.t < gT.t ? gT.n : J.guia : null); else C.rotula(null); Dr.faro(); cielo(); const en = J.modo === 'pie' || J.camV === 1 || J.camV === 2; const F = J.cine ? J.focoCine || cm : J.modo === 'pie' ? pos : T.c1.position; sombra(F, J.modo === 'pie' && !J.taller ? 34 : J.cine ? J.radioCine || 40 : 52); M.losasListas(J.salto); Vi.trozosVisibles(J.taller ? 330 : J.modo === 'pie' ? Vi.cercana(pos.x, pos.z, tren.s) : J.cine && J.sCine ? J.sCine : tren.s); M.bosqueCerca(); De.detalla(); M.nieva(dt, J.modo === 'tren' && J.camV === 1 && !J.cine ? 1.6 : 0); J.modo === 'tren' && !J.cine && tablero(); marca();
  foto.uNegro.value = J.negro; foto.uBlanco.value = J.blanco; foto.uExp.value = lerp(1, 1.5, G.cueva.value) * (J.expo || 1); foto.uBarra.value = J.cine && !J.taller && innerWidth > innerHeight && J.modo !== 'titulo' ? .07 : 0; dibuja(); if (J.retrata) { const f = J.retrata; J.retrata = null; f($('#lienzo')); }
}
let ant = 0, tq = [], techo = 2, fps = 0, bien = 0, paciencia = 10;
/** Ajusta la calidad a lo que aguanta el aparato y lo recuerda para la próxima vez. */
export function ajusta(m) {
  fps = Math.round(1 / m); const p = calidad.px, e = calidad.eco, n0 = calidad.n;
  // A 30 exactos no se toca: suele ser el ahorro de batería del teléfono, no falta de fuerza.
  if (m > 1 / 27) { bien = 0; paciencia = Math.min(80, paciencia * 1.5); if (op.cal == null && calidad.n > 0) { calidad.n--; guarda.pon({ auto: calidad.n }); pinta(); } else if (calidad.px > .6) { calidad.px = Math.max(.6, calidad.px * clamp(Math.sqrt(1 / 45 / m), .7, .92)); techo = p; } else calidad.eco = 1; }
  else if (m < 1 / 52 && calidad.px < Math.min(1, techo - .1)) calidad.px = Math.min(1, techo - .1, calidad.px + .1);
  else if (m < 1 / 52 && ++bien > paciencia) { bien = 0; if (calidad.eco) calidad.eco = 0; else techo = Math.min(2, techo + .1); } // si lleva rato sobrado, vuelve a intentar más nitidez
  if (n0 !== calidad.n || p !== calidad.px || e !== calidad.eco) { medidas(); guarda.pon({ px: calidad.px, eco: calidad.eco }); }
}
function ciclo(ms) {
  requestAnimationFrame(ciclo); if (J.manual) return; const real = (ms - ant) / 1000, dt = Math.min(.05, real); ant = ms; if (J.taller) { J.taller(dt); vista(dt); return; } if (J.pausa || document.hidden) return; { const r = J.ritmo || 1; for (let i = 0; i < Math.max(1, r); i++) logica(dt * Math.min(1, r)); } vista(dt); oye();
  // Ajusta la nitidez a lo que aguanta el aparato: baja si va lento, y vuelve a subir. Nunca menos de un punto por píxel.
  // Los tirones sueltos (cargar, compilar) no cuentan: se usa el cuadro de en medio de cada tanda.
  tq.push(real); if (tq.length >= 60) { const m = tq.sort((x, y) => x - y)[30]; tq = []; if (J.t > 4) ajusta(m); }
}
/* ---------- menús ---------- */
const CAL = ['bajos', 'medios', 'altos'], op = guarda.lee(); calidad.n = op.cal ?? op.auto ?? (TACTIL ? 0 : 1); calidad.px = clamp(op.px ?? 1, .6, 1); calidad.eco = op.eco ? 1 : 0; let sonido = op.son ?? true; S.mudo(!sonido);
const pinta = () => { $('#opSon').textContent = 'Sonido: ' + (sonido ? 'sí' : 'no'); $('#opCal').textContent = 'Gráficos: ' + CAL[calidad.n]; $('#fluidez').textContent = fps ? `Fluidez: ${fps > 49 ? 'muy buena' : fps > 27 ? 'buena' : fps > 19 ? 'regular' : 'mala'} (${fps} cuadros por segundo)` : ''; }; pinta();
export function pausar(v = !J.pausa) { if (J.taller || J.modo === 'titulo' || $('#final').classList.contains('on')) return; J.pausa = v; tq = []; pinta(); $('#pausa').classList.toggle('on', v); S.pausaAudio(v); if (v) $('#seguir').focus(); }
toca($('#pausaB'), () => pausar(true)); $('#seguir').onclick = () => pausar(false); $('#opSon').onclick = () => { sonido = !sonido; S.mudo(!sonido); guarda.pon({ son: sonido }); pinta(); }; $('#opCal').onclick = () => { calidad.n = (calidad.n + 1) % 3; calidad.px = 1; calidad.eco = 0; techo = 2; fps = 0; tq = []; medidas(); op.cal = calidad.n; guarda.pon({ cal: calidad.n, px: 1, eco: 0 }); pinta(); vista(0); };
/** Cambia de país sin repetir nada: cada viaje conserva su propio avance. */
export const alLibre = () => { guarda.pon({ mundo: 'li' }); try { history.replaceState(null, '', '#libre'); } catch { } location.reload(); };
export const alMundo = () => { guarda.pon({ mundo: 'ep' }); try { history.replaceState(null, '', '#mundo'); } catch { } location.reload(); };
export function viaja(m) { guarda.pon({ mundo: m, llega: m === 'fr' && !guarda.lee().etF ? 2 : 0 }); try { history.replaceState(null, '', m === 'fr' ? '#francia' : '#suiza'); } catch { } location.reload(); }
for (const b of ['#viaje3', '#viajaM']) $(b).onclick = alMundo; for (const b of ['#otroJ', '#otroP']) $(b).onclick = () => window.cambiaJuego();
if (FR) $('#viajaP').textContent = 'Volver a Suiza'; $('#viajaP').onclick = () => viaja(FR ? 'ch' : 'fr');
$('#reinicia').onclick = $('#otra').onclick = () => { guarda.pon(FR ? { etF: 0, postalesF: [], cuadro: 0, llega: 0 } : { etapa: 0, postales: [] }); location.reload(); }; document.addEventListener('visibilitychange', () => { if (document.hidden && J.modo !== 'titulo') pausar(true); }); addEventListener('resize', () => { medidas(); ul = {}; });
medidas(); paso(.92, FR ? 'Sembrando la lavanda…' : 'Poniendo la nieve…');
// Sin esperar aquí: historia.js importa este archivo y se bloquearían entre sí.
(async () => {
const Hi = await import(FR ? './francia.js' : './historia.js'); await Hi.prepara(); const Ta = await import('./taller.js'); await Ta.aplica(); window.__Ta = Ta; const Bo = await import('./boletos.js'); window.__Pa = await import('./paisaje.js');
for (const [b, f] of [['#tallerT'], ['#tallerP', () => { if (J.pausa) S.pausaAudio(true); }], ['#tallerF']]) $(b).onclick = () => Ta.abre(() => { Bo.resienta(); f?.(); $(b).focus({ preventScroll: true }); });
window.__E = { C, Dr, Mq, J, T, tren, K, Vi, M, S, G, ctl, tec, pos, heroe, Hi, V3, camara, renderer, avanza, pulsaAccion, silba, cambiaCam, escena, clima, foto, aTren, aPie, async paso(n, dt = 1 / 30, hab) { J.manual = true; for (let i = 0; i < n; i++) { hab?.(); logica(dt); await 0; await 0; await 0; } }, ver(dt = .05) { J.manual = true; J.salto = true; vista(dt); }, frena(v) { frena = v; } };
paso(.97, 'Prendiendo la caldera…'); T.loco.traverse(o => { if (o.isMesh && !o.renderOrder) o.renderOrder = -5; }); await calienta(); paso(1, '¡Todos a bordo!'); J.salto = true; logica(.016); vista(.016); requestAnimationFrame(t => { ant = t; ciclo(t); const c = $('#cargando'); c.style.opacity = 0; setTimeout(() => c.remove(), 900); window.__listo = true; }); Hi.portada();
})();
