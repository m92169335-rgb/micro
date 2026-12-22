// Boletos: se ganan manejando bien y se gastan en el taller. Aquí también viven las paradas y el clima de cada viaje.
import { FR, THREE, escena, modelo, V3, clamp, hacia, G, clima, $ } from './nucleo.js';
import { J, guarda, aviso, meta, di, pide, hasta, espera, porCuadro, enCabina } from './juego.js';
import { punto, rumbo, K, PARADAS } from './via.js'; import { tren, c2, extras, lleva } from './tren.js'; import { Persona, NOM } from './gente.js'; import * as S from './sonido.js'; import { letrero } from './comun.js'; import * as C from './cabina.js';
/* ---------- boletos ---------- */
/** Lo de cada viaje se guarda aparte para Suiza y para Francia. */ const Z = 'viaje' + (FR ? 'F' : 'S'), deViaje = () => guarda.lee()[Z] || {}, ponViaje = o => guarda.pon({ [Z]: { ...deViaje(), ...o } });
export const bolsa = { n: 0, viaje: 0 };
{ const g = guarda.lee(); bolsa.viaje = deViaje().bol || 0; if (g.boletos === undefined) { bolsa.n = 20 + (g.etapa >= 2 || g.mundo === 'fr' ? 60 : 0) + (g.etF >= 2 ? 60 : 0); guarda.pon({ boletos: bolsa.n }); } else bolsa.n = g.boletos; }
const pinta = () => document.querySelectorAll('.bolN').forEach(e => e.textContent = bolsa.n); pinta();
let tG = 0; const cola = [];
/** Da un premio y lo enseña junto al contador. */
export function gana(n, por) { if (lleva('mirador')) n += 3; bolsa.n += n; bolsa.viaje += n; guarda.pon({ boletos: bolsa.n }); ponViaje({ bol: bolsa.viaje }); cola.push(`<b>+${n}</b> ${por}`); }
export function gasta(n) { if (n > bolsa.n) return false; bolsa.n -= n; guarda.pon({ boletos: bolsa.n }); pinta(); return true; }
export const empieza = () => { bolsa.viaje = 0; ponViaje({ bol: 0, cp: 0 }); };
export const termina = () => ponViaje({ cp: 0 });
porCuadro.push(() => { const e = $('#premio'); if (J.cine) { e.classList.remove('on'); return; } if (tG && J.t > tG) { tG = 0; e.classList.remove('on'); } if (!tG && cola.length && !(J.t < gana.libre)) { e.innerHTML = cola.shift(); e.classList.add('on'); tG = J.t + 2.6; gana.libre = tG + .35; S.fx.toma(); pinta(); } });
/** Premio por llegar: parada y pasajeros. */
export const premiaLlegada = () => { gana(J.estAni * 5, 'Pasajeros contentos'); gana(J.estPar * 5, 'Parada en la estación'); };
/* ---------- seguir a medio camino ---------- */
export const marcaPunto = n => ponViaje({ cp: n, cs: Math.round(tren.s), ca: Math.round(J.animo) });
export const puntoGuardado = () => { const g = deViaje(); return g.cp ? { n: g.cp, s: g.cs, a: g.ca } : null; };
/* ---------- clima ---------- */
const TIPOS = FR ? { sol: null, lluvia: 'Hoy llueve: la vía resbala. Frena antes', niebla: 'Hay niebla: prende el faro y ve atento' } : { sol: null, nieve: 'Hoy nieva: la vía resbala. Frena antes', niebla: 'Hay niebla: prende el faro y ve atento' };
let tipo = 'sol', activo = false;
/** Cada viaje trae un clima distinto al anterior. */
export function ponClima(nuevo) {
  const g = deViaje(); if (nuevo) { const l = Object.keys(TIPOS).filter(k => k !== g.clima); tipo = l[Math.random() * l.length | 0]; ponViaje({ clima: tipo }); } else tipo = TIPOS[g.clima] !== undefined ? g.clima : 'sol'; activo = true; J.clima = tipo;
  if (tipo === 'niebla') { clima.niebla = .5; clima.bruma = 1; } if (tipo === 'nieve') G.nevada.value = .66; if (tipo === 'lluvia') G.lluvia.value = 1; if (tipo !== 'sol') clima.nub = .75;
}
export const avisaClima = async () => { if (!TIPOS[tipo]) return; aviso(TIPOS[tipo], 3.4); await espera(3); };
export const premiaClima = () => { if (tipo !== 'sol') gana(10, { lluvia: 'Buen viaje con lluvia', nieve: 'Buen viaje con nieve', niebla: 'Buen viaje con niebla' }[tipo]); };
porCuadro.push(dt => {
  if (!activo) return; if (J.modo !== 'tren') { if (J.modo === 'pie') quitaClima(); return; } if (J.taller) return; if (tipo === 'niebla' && tren.s < K.tun0) clima.bruma = hacia(clima.bruma, C.M.faro ? J.faroK > 1 ? .3 : .6 : 1, 1.4, dt); /* con el faro se ve más lejos */ if (tren.s < K.tun0) return;
  const k = hacia; clima.bruma = k(clima.bruma, 0, 1.2, dt); clima.niebla = k(clima.niebla, 0, 1.2, dt); G.lluvia.value = k(G.lluvia.value, 0, 1.2, dt); if (tipo === 'nieve') G.nevada.value = k(G.nevada.value, 0, 1, dt); clima.nub = k(clima.nub, .45, 1, dt); if (tren.s > K.tun0 + 260) { quitaClima(); }
});
export function quitaClima() { if (!activo) return; activo = false; J.clima = null; G.lluvia.value = clima.bruma = 0; clima.niebla = 0; clima.nub = .45; if (tipo === 'nieve') G.nevada.value = 0; }
/* ---------- paradas ---------- */
const DATOS = FR ? [
  { n: 'Les Mélèzes', q: ['rosa', 'hugo'], d: ['¡Qué suerte que pasaste! Llevamos quesos para la feria.', 'Yo cargo los quesos. Rosa se los come.'] },
  { n: 'La Ruche', q: ['ines', 'otto'], d: ['¡Un tren de vapor de verdad! ¡Voy a mandarle una foto a todos!', 'Yo viajé en este tren de joven. Huele igualito.'] }] : [
  { n: 'Alpweg', q: ['rosa', 'hugo'], d: ['¡Gracias por parar! Vamos a ver a nuestra hija a la montaña.', 'Y traemos chocolate. Mucho chocolate.'] },
  { n: 'Seeblick', q: ['ines', 'otto'], d: ['¡Uf! Creí que la nieve había tapado la vía.', 'Oímos la avalancha desde aquí. ¡Qué manejada!'] }];
const viaj = {}; export const resienta = () => { for (const n in viaj) if (viaj[n].abordo) sienta(n, viaj[n].k); };
export async function ponParadas(cosasM) {
  const [m, mv] = await Promise.all([modelo('parada'), modelo('viajeros')]); Object.assign(NOM, { rosa: 'Rosa', hugo: 'Hugo', ines: 'Inés', otto: 'Otto' }); Persona.suma(mv);
  if (FR) m.getObjectByName('nieveParada').visible = false;
  DATOS.forEach((D, i) => {
    const s = PARADAS[i], c = s - 7, p = punto(c), r = rumbo(c), o = m.clone(true); o.position.copy(p); o.rotation.y = -r; escena.add(o); o.updateMatrixWorld(true); o.traverse(k => k.matrixAutoUpdate = false); D.s = s; D.o = o;
    const L = punto(c + 5.5, V3(), 4.75); letrero(cosasM, D.n, L.x, L.z, -r, p.y + .42);
    D.q.forEach((n, k) => { const v = viaj[n] = new Persona(n, n === 'ines' ? .94 : 1), q = punto(c + .6 + k * 1.1, V3(), 3.1 + k * .4); v.pon(q.x, p.y + .42, q.z, Math.PI / 2 - r + Math.PI); v.paradaN = i; v.y = p.y + .42; });
  });
  porCuadro.push(dt => { for (const n in viaj) { const v = viaj[n]; if (v.abordo) { v.anima(dt); continue; } const D = DATOS[v.paradaN]; v.g.visible = !v.fuera && (v.enAnden || Math.abs(tren.s - D.s) < 500); if (!v.g.visible) continue; let vel = 0; if (v.va) { const dx = v.va.x - v.g.position.x, dz = v.va.z - v.g.position.z, d = Math.hypot(dx, dz); if (d < .2) v.va = null; else { vel = 1.9; v.gira(v.va.x, v.va.z, dt); v.g.position.x += dx / d * vel * dt; v.g.position.z += dz / d * vel * dt; } } v.anima(dt, vel); } });
}
function sienta(n, k) { const e = extras.mirador && lleva('mirador') ? extras.mirador : c2, v = viaj[n]; e.add(v.g); v.k = k; v.abordo = true; v.fuera = false; v.g.visible = true; v.pose = 'sentado'; v.va = v.mira = null;
  if (e === c2) { const i = k < 2 ? 4 : 5, s = i % 2 ? 1 : -1; v.pon(-5.55 + (i + .5) * 1.3875 - .1 * s, 1.74 - .74 * v.g.scale.y, k % 2 ? -.82 : .82, s > 0 ? Math.PI : 0); } else v.pon(-4.3 + (k < 2 ? 3 : 4) * 1.72, 1.69 - .74 * v.g.scale.y, k % 2 ? -.82 : .82, 0); }
/** Al seguir un viaje guardado: los que ya habían subido van sentados. */
export function reacomoda(desdeS) { for (const n in viaj) { const v = viaj[n]; const D = DATOS[v.paradaN]; if (desdeS > D.s) { if ((deViaje().subio || []).includes(v.paradaN)) sienta(n, v.paradaN * 2 + D.q.indexOf(n)); else v.fuera = true; } } }
/** Una parada en el camino. Es opcional: si te pasas, no hay castigo. */
export async function parada(i) {
  const D = DATOS[i]; if (tren.s > D.s - 150) return; const m0 = J.meta; await hasta(() => tren.s > D.s - 450); D.q.forEach(n => viaj[n].pose = 'saluda'); aviso('Hay gente en la parada. Detente junto al círculo rojo', 3.4); meta(`Detente en ${D.n}`); pide('freno'); J.paradaS = D.s;
  hasta(() => tren.freF > .3 || tren.s > D.s - 60).then(() => { if (J.guia === 'freno') pide(null); });
  await hasta(() => Math.abs(tren.v) < .06 && Math.abs(tren.s - D.s) < 16 || tren.s > D.s + 45); J.paradaS = null; pide(null);
  if (Math.abs(tren.s - D.s) >= 16) { D.q.forEach(n => viaj[n].pose = null); aviso('Nos pasamos. ¡Será en otro viaje!', 2.4); meta(m0); return; }
  const e = Math.abs(tren.s - D.s), pr = e < 3 ? 2 : e < 8 ? 1 : 0; J.autoFreno = true; S.fx.campana(); aviso(['¡Alcanzaron a subir!', '¡Buena parada!', '¡Parada perfecta!'][pr], 2); const y = viaj[D.q[0]].y, pu = punto(tren.s - 9.4, V3(), 2.0);
  await Promise.all(D.q.map(async (n, k) => { const v = viaj[n]; v.pose = null; await espera(k * .7); v.va = V3(pu.x, y, pu.z); await hasta(() => !v.va); v.fuera = true; await espera(.3); sienta(n, i * 2 + k); S.fx.tabla(); }));
  ponViaje({ subio: [...(deViaje().subio || []), i] }); S.fx.uno('puerta', .6); gana([8, 12, 16][pr], 'Pasajeros nuevos'); J.animo = Math.min(100, J.animo + 8); J.autoFreno = false; meta(m0); if (enCabina()) { pide(C.M.freno > .1 ? 'freno' : 'vapor'); hasta(() => C.M.freno < .1).then(() => { if (J.guia === 'freno') pide('vapor'); }); } hasta(() => tren.v > 1.5).then(() => { if (J.guia === 'vapor' || J.guia === 'freno') pide(null); });
  await di(D.q[0], D.d[0]); await di(D.q[1], D.d[1]);
}
/** Al llegar, los pasajeros nuevos bajan y se despiden. */
export function bajan(P) { let k = 0; for (const n in viaj) { const v = viaj[n]; if (!v.abordo) { v.fuera = true; continue; } escena.add(v.g); v.abordo = false; v.enAnden = true; v.fuera = false; v.pose = 'saluda'; v.pon(P.x - 14 - k++ * 1.3, P.y + .44, P.z - 4.2 - k % 2, 0); } }
export const reparte = () => { ponViaje({ subio: [] }); DATOS.forEach((D, i) => D.q.forEach((n, k) => { const v = viaj[n]; escena.add(v.g); v.abordo = v.fuera = v.enAnden = false; v.pose = v.va = null; const c = D.s - 7, q = punto(c + .6 + k * 1.1, V3(), 3.1 + k * .4); v.pon(q.x, v.y, q.z, Math.PI * 1.5 - rumbo(c)); })); };
