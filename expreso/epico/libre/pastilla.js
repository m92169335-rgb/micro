// "Cénit": la pastilla que te vuelve superpoderoso un rato y te va dañando para siempre.
import { J, G, M, S, guarda, aviso, espera, funde, ponHeroe, bajar } from '../juego.js';
import { clamp, hacia } from '../motor.js';
import { P } from './combate.js'; import { limpia } from './sangre.js';
const F = M.foto; export const C = { t: 0, baja: 0, ebrio: 0 }; let mal = 0, vis = 0;
export const tope = () => 100 - Math.min(70, G.dano || 0);
const FR = ['El mundo se detuvo. Tú no.', 'Todo está claro. Nadie te alcanza.', 'Más. Siempre un poco más.', 'Te tiemblan las manos, pero ves el futuro.', 'Ya no te acuerdas de ayer.'];
export function toma() {
  if (J.quieto || J.cine || P.muerto || J.titulo) return; if (!(G.pil > 0)) return aviso(G.dosis ? 'No te quedan. Vico vende más en el casino' : 'Busca a Vico en el casino de Los Ángeles', 3);
  if (C.t > 0) { G.pil--; G.dano = Math.min(80, (G.dano || 0) + 20); guarda(); C.t = 0; aviso('¡Sobredosis!'); return J.dentro ? apagon() : J.alCaerYo('Dos pastillas al mismo tiempo: tu corazón no aguantó'); }
  G.pil--; G.dosis = (G.dosis || 0) + 1; G.dano = Math.min(80, (G.dano || 0) + 14); C.t = 45; C.baja = 0; P.vida = tope(); S.fx.logro(); S.fx.golpe?.(.3); aviso(FR[Math.min(FR.length, G.dosis) - 1], 3.2); guarda(); }
export function sana(n) { G.dano = Math.max(0, (G.dano || 0) - n); C.baja = 0; P.vida = tope(); guarda(); }
/** Te despiertas en tu casa sin recordar nada. */
async function apagon() { if (J.quieto) return; J.quieto = true; C.t = C.baja = 0; aviso('Se te apagan las luces…', 2); await funde(1, 1.6); const n = Math.min(G.din, Math.round(G.din * .08 / 10) * 10); G.din -= n; if (J.dentro) await J.sal(true); if (J.veh) bajar(true); limpia(); ponHeroe(J.casa.x, J.casa.z, 0); P.vida = Math.max(20, tope() * .5); await espera(1.4); await funde(0, 1.4); J.quieto = false; aviso(`Despertaste en tu casa. No recuerdas nada${n ? ` y te faltan ${n.toLocaleString('es')} €` : ''}`, 5); guarda(); }
let tT = 0; export function cuadro(dt) {
  const real = dt / (J.ritmo || 1), on = C.t > 0 && !P.muerto, d = G.dano || 0; if (on) { if (!J.cine && !J.quieto) C.t -= real; J.ritmo = J.cine || J.quieto || J.dentro && J.dentro === J.casinoD ? 1 : .48; J.vel = J.veh ? 1 : 2.5 / (J.ritmo === 1 ? 1.7 : 1); P.fuerza = 2.2; P.rap = 2; J.brinco = 1.55; if (C.t <= 0) { C.t = 0; C.baja = 16 + d * .35; J.ritmo = 1; aviso(d > 55 ? 'Tu cuerpo ya no aguanta más' : 'El bajón…', 2.6); S.fx.golpe?.(.4); if (d >= 60 && !J.enMision && Math.random() < .5) apagon(); } }
  else if (P.rap) { P.rap = 0; P.fuerza = 0; J.brinco = 0; J.vel = J.velDev || 1; if (!P.muerto) J.ritmo = 1; }
  if (C.baja > 0) { C.baja -= real; J.vel = .62; if (C.baja <= 0) J.vel = J.velDev || 1; } if (C.ebrio > 0) C.ebrio -= real; if (P.vida > tope()) P.vida = tope();
  vis = hacia(vis, on ? 1 : 0, 5, real); const crisis = d > 30 && !on ? Math.max(0, Math.sin(J.t * .21) - .82) * d * .05 : 0; mal = hacia(mal, on ? 0 : clamp((C.baja > 0 ? .75 : 0) + (C.ebrio > 0 ? .5 : 0) + crisis), 2.5, real); F.uPil.value = vis; F.uMal.value = mal;
  if (d > 35 || C.baja > 0) { tT += dt; const k = (d * .00016 + (C.baja > 0 ? .004 : 0)) * (J.apunta ? 1 : .35); J.cy += Math.sin(tT * 13) * Math.cos(tT * 5.3) * k * .5; J.cp += Math.cos(tT * 11) * k * .3; }
}
