// La PC escucha al teléfono. Los dos tienen abierta la misma página; solo obedece a otra pantalla de la misma cuenta.
import { $, G, input, snd, jug, clamp } from './motor.js';
const LIBRE = 2600; let sala = null, tel = null, base = null, visto = 0, meta = [0, 0], giro = [0, 0], ult = '', eco = 0, ecoT = 0, lat = 0, sub = [0, '', ''], pid = 0, vistaF = () => ({}), ultT = 0, cuadroMs = 16, antes = 0;
export const T = { get on() { return !!tel; }, get lat() { return lat; } };
const n2 = v => typeof v === 'number' && isFinite(v) ? v : 0, par = v => Array.isArray(v) ? [n2(v[0]), n2(v[1])] : [0, 0];
G.pcTel = () => !!tel; G.pon = p => { G.pantalla = p ? { ...p, id: ++pid } : null; G.resp = null; return pid; };
G.radioVoz = (q, t) => { sub = [sub[0] + 1, q, t]; };
function lee(p) { // todo llega como estado completo: si un mensaje se pierde, el siguiente lo trae
  const d = p.presence, b = d.b && typeof d.b === 'object' ? d.b : {}; visto = performance.now(); if (n2(d.t)) eco = d.t; if (d.l) lat = clamp(Math.round(n2(d.l)), 0, 9999);
  const g = par(d.g), m = par(d.m), l = Math.hypot(...m); meta = l > 1 ? [m[0] / l, m[1] / l] : m;
  if (!base) { base = { b: { ...b }, g, r: n2(d.r?.[2]) }; return; }
  giro[0] += clamp(g[0] - base.g[0], -4, 4); giro[1] += clamp(g[1] - base.g[1], -4, 4); base.g = g; if (m[0] || m[1] || giro[0] || giro[1]) input.source = 'phone';
  for (const k of ['fire', 'context', 'pause', 'recarga', 'granada', 'agacha', 'apunta']) { const c = n2(b[k]), dif = clamp(c - n2(base.b[k]), 0, 12); if (dif) { input.source = 'phone'; for (let i = 0; i < dif; i++) input.press(k); } base.b[k] = c; }
  input.held.tel = d.h & 1; G.gas = typeof d.a === 'number' ? clamp(d.a, -1, 1) : 0; if (d.cfg && typeof d.cfg === 'object') { input.telSens = clamp(n2(d.cfg.s) || 1, .3, 3); input.telInv = !!d.cfg.i; }
  if (Array.isArray(d.r) && n2(d.r[2]) !== base.r) { base.r = n2(d.r[2]); const q = G.pantalla; if (q && d.r[0] === q.id) G.resp = d.r[1]; else if (d.r[0] === 'menu') G.menuTel?.(String(d.r[1])); }
  G.dial = G.pantalla?.k === 'radio' && Array.isArray(d.d) && d.d[0] === G.pantalla.id ? clamp(n2(d.d[1]), 0, 100) : null;
}
function busca(ps) {
  const c = ps.filter(p => p.isMe && !p.sameTab && p.presence.rol === 'control' && !p.presence.fuera).sort((a, b) => n2(b.presence.n) - n2(a.presence.n))[0]; if (!c) return pierde();
  if (!tel || tel.peer !== c.peer) { base = null; const nuevo = !tel; tel = c; lee(c); if (nuevo) { snd.enTelefono(true); G.alTelefono?.(true); document.body.classList.add('contel'); } return; } if (tel !== c) { tel = c; lee(c); }
}
function pierde() { if (!tel) return; tel = null; base = null; meta = [0, 0]; giro = [0, 0]; G.dial = null; G.gas = 0; input.release(); input.phone.move = [0, 0]; snd.enTelefono(false); document.body.classList.remove('contel'); G.alTelefono?.(false); }
// Contesta en cuanto oye, sin esperar al siguiente cuadro: una laptop lenta no debe parecer desconectada.
function manda() {
  if (!sala) return; const v = { rol: 'juego', c: tel?.peer || null, v: vistaF(), p: G.pantalla || null, s: sub }, j = JSON.stringify(v), t = performance.now(); if (j === ult && !(tel && eco !== ecoT && t - ultT > 300)) return;
  ult = j; ecoT = eco; ultT = t; sala.presence({ ...v, e: eco, f: Math.round(cuadroMs) }).catch(e => { if (e?.code === 'invalid_argument') sala.presence({ rol: 'juego', p: null }).catch(() => {}); });
}
export function cuadroTel(dt, vista) { // una vez por cuadro, antes de leer los controles
  vistaF = vista; if (!sala) return; const ya = performance.now(), hueco = ya - antes; antes = ya; if (hueco > 700) visto = Math.max(visto, ya - 600); else cuadroMs += (hueco - cuadroMs) * .1; if (tel && performance.now() - visto > LIBRE) pierde();
  if (tel) { const k = 1 - Math.exp(-dt * 34), m = input.phone.move; m[0] += (meta[0] - m[0]) * k; m[1] += (meta[1] - m[1]) * k; if (Math.hypot(...m) < .02) input.phone.move = [0, 0]; const q = 1 - Math.exp(-dt * 38), s = (input.telSens || 1) / (input.cfg.sens || 1); input.dedo.look[0] += giro[0] * q * s; input.dedo.look[1] += giro[1] * q * s * (input.telInv !== input.cfg.inv ? -1 : 1); giro[0] *= 1 - q; giro[1] *= 1 - q; }
  manda();
}
export async function conecta() { try { sala = await window.claude?.use?.('room') || null; } catch { sala = null; } G.sala = !!sala; G.alTelefono?.(false); if (sala) sala.onPeers(c => { busca(c.peers); manda(); }, () => { pierde(); sala = null; G.sala = false; G.alTelefono?.(false); }); }
