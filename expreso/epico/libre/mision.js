// Motor de misiones: fases con punto de control, enemigos, persecuciones y fallos que no te regresan al principio.
import { J, G, M, S, Gn, vehs, coche, suelto, subir, bajar, ponHeroe, meta, marca, di, funde, espera, hasta, reloj, cine, finCine, aviso, guarda, encarna, fisicos } from '../juego.js';
import { V3, $, clamp, lerp, suelo, alto, choque, escena, T, giro } from '../motor.js';
import { npcs, nace, quita, limpia, P, suelta, quitaCosa, seVe, alerta, ARM, daArma } from './combate.js';
import { pol, enCalle } from './calle.js';
export const ui = {}; export const act = { m: null, por: null };
const FALLA = Symbol('falla');
/** Un lugar libre de paredes cerca de (x, z). */
export function sitio(x, z, r = .6, y) { const q = V3(x, 0, z); for (let i = 0; i < 40; i++) { const a = i * 2.4, d = i * .55; q.set(x + Math.cos(a) * d, 0, z + Math.sin(a) * d); q.y = suelo(q.x, q.z, y ?? 1e6); const h = q.y, p = q.clone(); if (choque(p, r, h) && Math.hypot(p.x - q.x, p.z - q.z) > .02) continue; if (T.agua !== null && T.agua !== undefined && h < T.agua + .05) continue; if (vehs.some(v => !v.off && Math.hypot(v.x - q.x, v.z - q.z) < r + 2)) continue; return q; } return V3(x, suelo(x, z), z); }
export const COR = ['corona0', 'corona1', 'corona2', 'corona3'];
export function bandas() { const t = '#5a2b7a'; Gn.inventa('corona0', 1, { 0: '#d9a583', 1: '#1a1512', 2: '#1c1822', 3: '#17141c', 5: t }, 'La Corona'); Gn.inventa('corona1', 9, { 0: '#8d5a3a', 1: '#100d0b', 2: '#241c2e', 3: '#15131a', 5: t, 11: '#17141c' }, 'La Corona'); Gn.inventa('corona2', 2, { 0: '#e2b190', 1: '#3a1f1a', 2: '#1f1a28', 3: '#17141c', 5: t }, 'La Corona'); Gn.inventa('corona3', 6, { 0: '#c98d66', 1: '#2a1d14', 2: '#2b2036', 3: '#1a171f', 5: t }, 'La Corona'); Gn.inventa('jefeC', 9, { 0: '#c98d66', 1: '#d8d4cc', 2: '#5a2b7a', 3: '#1a171f', 5: '#e8c23c', 11: '#3b1d52' }, 'El Rey'); Gn.inventa('moro', 6, { 0: '#d6a27c', 1: '#2c2622', 2: '#8a6f3c', 3: '#3a3228' }, 'Moro'); Gn.inventa('ren', 7, { 0: '#e6bb95', 1: '#e94f8a', 2: '#16181d', 3: '#23262e', 5: '#2fd6ff' }, 'Ren'); }
class Mision {
  constructor(q) { this.q = q; this.roto = null; this.cosas = []; this.d = {}; this.vig = []; this.t0 = J.t; this.sub_ = 0; }
  _ck() { if (this.roto) throw FALLA; }
  async hasta(f) { await hasta(() => this.roto || f()); this._ck(); }
  async espera(s) { const t = J.t + s; await this.hasta(() => J.t >= t); }
  async di(q, t, op) { const r = await di(q, t, op); this._ck(); return r; }
  /** Frase por radio: no detiene el juego. */
  async radio(q, t, s) { const d = s || 1.6 + t.length * .052; ui.sub(Gn.NOM[q] || q, t, d); await this.espera(d); }
  charla(L) { (async () => { for (const [q, t] of L) await this.radio(q, t); })().catch(e => { if (e !== FALLA) throw e; }); }
  falla(t) { if (!this.roto) this.roto = t; }
  /** Vigila algo mientras dure la fase: si pasa, se pierde. */
  si(f, t) { this.vig.push([f, t]); }
  meta(t) { meta(t); }
  async ir(x, z, r = 6, op = {}) { let p; if (x.isVector3) { p = x; op = typeof r === 'object' ? r : {}; r = z ?? 6; } else p = V3(x, suelo(x, z), z); marca(p, op.t || ''); await this.hasta(() => { const q = J.veh || J.pos; return Math.hypot(q.x - p.x, q.z - p.z) < r && (!op.para || Math.abs(J.veh?.v || 0) < 3) && (!op.pie || J.modo === 'pie') && (!op.veh || J.veh); }); marca(null); }
  /** Pide usar algo con el botón. */
  async usa(p, t, op = {}) { p = p.isVector3 ? p : V3(p[0], suelo(...p), p[1]); if (op.marca !== false) marca(p); let ok = false; const a = { p, t, r: op.r || 3, veh: op.veh, fn: () => { ok = true; } }; J.actos.push(a); try { await this.hasta(() => ok); } finally { const i = J.actos.indexOf(a); if (i >= 0) J.actos.splice(i, 1); } marca(null); }
  veh(v) { this.cosas.push({ v }); return v; }
  coche(tipo, x, z, yaw = 0, c = null, op = {}) { for (const o of vehs) if (!o.off && o !== J.veh && !o.mio && (o.C || o.R) && Math.hypot(o.x - x, o.z - z) < 6) { o.x += 60; } const v = this.veh(coche(tipo, x, z, yaw, c, op.mio)); Object.assign(v, op); encarna(v); return v; }
  suelto(...a) { return this.veh(suelto(...a)); }
  pon(m, x, z, op = {}) { const q = suelta(m, x, z, { vive: 0, r: 2.2, ...op }); this.cosas.push({ c: q }); return q; }
  actor(n, x, z, yaw = 0, op = {}) { const s = op.y === undefined ? sitio(x, z) : V3(x, op.y, z), q = nace(n, s.x, s.z, { aliado: true, quieto: true, inmune: true, yaw, ...op, y: s.y }); this.cosas.push({ n: q }); return q; }
  /** Enemigos: [[x, z, arma, opciones], …] */
  malos(L, op = {}) { return L.map(([x, z, arma = 'pistola', o = {}], i) => { const s = sitio(x, z, .6, op.y), q = nace(o.n || COR[(i + (Math.random() * 4 | 0)) % 4], s.x, s.z, { tipo: 'corona', arma, modo: 'guardia', vida: 100, ...op, ...o, y: s.y }); if (q.modo === 'ataca') q.tt = J.t + .8 + Math.random(); this.cosas.push({ n: q }); return q; }); }
  /** Un grupo que llega de las orillas. */
  oleada(n, armas, x, z, op = {}) { const L = []; const a0 = op.ang ?? Math.random() * 6.28, R = op.R || 30; for (let i = 0; i < n; i++) { const a = a0 + (i - n / 2) * (op.abre || .35); L.push([x + Math.cos(a) * R, z + Math.sin(a) * R, armas[i % armas.length]]); } return this.malos(L, { modo: 'ataca', ...op }); }
  async caen(L, t) { this.blancos = L; const n = L.length; meta(t || 'Acaba con La Corona'); await this.hasta(() => { const k = L.filter(q => !q.muerto && !q.fuera).length; ui.cuenta(t || 'Acaba con La Corona', n - k, n); let c = null, w = 1e9; const y = J.veh || J.pos; for (const q of L) if (!q.muerto && !q.fuera) { const g = q.p.g.position, d = Math.hypot(g.x - y.x, g.z - y.z); if (d < w) { w = d; c = g; } } marca(c && w > 30 ? c : null); return !k; }); marca(null); this.blancos = null; }
  jefe(q, n) { ui.jefe(q, n); }
  async cam(L) { if (J.veh) J.veh.vx = J.veh.vz = J.veh.v = 0; J.quieto = true; try { for (const [a, b, s, x, y] of L) { const p0 = V3(...a), m0 = V3(...b), p1 = x ? V3(...x) : p0, m1 = y ? V3(...y) : m0, o = { p: V3(), m: V3(), f: 46 }; await cine(k => { const u = k * k * (3 - 2 * k); o.p.lerpVectors(p0, p1, u); o.m.lerpVectors(m0, m1, u); return o; }, s); this._ck(); } } finally { finCine(); J.quieto = false; } }
  /** Cuenta regresiva: si llega a cero antes de que acabe la promesa, se pierde. */
  async tiempo(s, t, f) { let fin = J.t + s, vivo = true; this.mas = k => { fin += k; }; const v = [() => { if (!vivo) return false; reloj(Math.max(0, fin - J.t)); return J.t > fin; }, t]; this.vig.push(v); try { return await f(); } finally { vivo = false; reloj(null); } }
  async policia(e) { pol.pon(e); meta('Piérdelos: que no te vean'); marca(null); await this.hasta(() => !pol.est); pol.off = true; }
  olvida(q) { this.cosas = this.cosas.filter(c => c.v !== q && c.n !== q); }
  limpia() { marca(null); meta(''); reloj(null); ui.jefe(null); this.blancos = null; J.noBajar = null; J.sinVeh = false; J.facil = null; for (const { v, n, c } of this.cosas.splice(0)) { if (c) quitaCosa(c); if (n && !n.fuera) quita(n); if (v && !v.queda) { if (v === J.veh) bajar(true); v.off = true; v.chofer = null; const i = vehs.indexOf(v); if (i >= 0) vehs.splice(i, 1); if (v.o) escena.remove(v.o); fisicos.delete(v); } } this.vig = []; }
}
/** Corre una misión completa. Devuelve true si se ganó. */
export async function corre(q, desde = 0) {
  const t0 = J.t; let k = desde, D = {}; J.enMision = q.id; act.por = q; pol.quita(); pol.off = true; let mi = null; const bala0 = P.bajas; P.ayuda = 1;
  const cuida = () => { const m = act.m; if (!m || m.roto) return; for (const [f, t] of m.vig) if (f()) { m.falla(t); break; } }; J.porCuadro.push(cuida);
  try { while (k < q.fases.length) { const m = mi = act.m = new Mision(q); m.d = { ...D }; let hecho = false, i = k; try { if (q.fases[i].pon) { if (i > desde || desde || J.reint) { await funde(1, .4); q.fases[i].pon(m); J.salto = true; await funde(0, .5); } } while (i < q.fases.length) { act.fase = i; await q.fases[i].f(m); m._ck(); m.vig = []; i++; if (i < q.fases.length && q.fases[i].pon) { k = i; D = { ...m.d }; J.punto = J.t; } } hecho = true; } catch (e) { if (e !== FALLA) throw e; }
    if (hecho) { m.limpia(); k = i; break; }
    J.quieto = true; const t = m.roto; ui.banda('MISIÓN FALLIDA', t, true); S.fx.golpe(.3); await espera(2.1); await funde(1, .5); ui.banda(null); m.limpia(); limpia(); pol.quita(); if (J.veh) bajar(true); vuelve(); pol.off = true; if (t === SAL) return false; if (t !== REI) P.ayuda = Math.max(.4, P.ayuda - .15); const r = t === REI ? 0 : await ui.panel('Misión fallida', t, [['Reintentar', 'rojo'], ['Dejar la misión', '']]); J.quieto = false; if (r === 1) { await funde(0, .5); return false; } J.reint = true; await funde(0, .1); } }
  finally { J.reint = false; P.ayuda = 1; pol.off = false; J.porCuadro.splice(J.porCuadro.indexOf(cuida), 1); J.enMision = null; act.m = null; act.por = null; J.quieto = false; }
  pol.quita(); return { t: J.t - t0, bajas: P.bajas - bala0 };
}
export const SAL = 'Dejaste la misión', REI = 'Otra vez';
/** Revive al jugador. */
export function vuelve() { P.muerto = false; P.vida = 100; P.chal = Math.max(P.chal, 0); P.recT = 0; J.ritmo = 1; J.heroe.pose = null; J.heroe.p.torso.rotation.set(0, 0, 0); for (const n in G.armas) { const a = ARM[n], q = G.armas[n]; if (a.carg) { q.c = a.carg; q.r = Math.max(q.r, a.carg * (n === 'lanza' ? 3 : 3)); } } }
