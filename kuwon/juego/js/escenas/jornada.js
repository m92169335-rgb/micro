// Base de los capitulos de viaje: dos amigos que recorren un mundo. Aqui viven las herramientas; cada capitulo solo cuenta lo suyo.
import { Companero, dice } from '../companero.js';
export default class Jornada {
  constructor(t) { this.t = t; this.d = t.datos.humano || {}; this.N = this.d.nombre || 'Eco'; this.pal = this.d.palabras || []; this.amigos = []; this.L = Object.fromEntries(t.zona.z.lugares.map(l => [l.id, l.p])); }
  get lazos() { return this.t.datos.lazos || {}; }
  /** Lo que haces por otros se recuerda hasta el final. */
  lazo(k, v = true) { this.t.apunta({ lazos: { ...this.lazos, [k]: v } }); }
  mas(k) { this.d.confianza = Math.min(1, Math.max(0, (this.d.confianza ?? .3) + k)); this.t.apunta({ humano: { ...this.d } }); }
  async di(x, q = this.N, s = 1.6 + x.length * .056) { dice(this.t.son, x, q === this.N ? .95 : .8); this.t.decir(x, s, q); await this.t.espera(s + .3); }
  async yo(x, s = 1.4 + x.length * .055) { this.t.decir(x, s); await this.t.espera(s + .3); }
  /** Conversacion corrida: [quien|0|1, texto]. 0 = Claude, 1 = el companero. */
  async charla(...l) { for (const [q, x] of l) await (q === 0 ? this.yo(x) : this.di(x, q === 1 ? this.N : q)); }
  hasta(f, meta) { this.meta_ = meta; return new Promise(fin => { this.esp = { f, fin }; }); }
  llega(x, z, r = 12) { const p = this.t.jug.pos; return this.hasta(() => Math.hypot(p.x - x, p.z - z) < r, [x, z]); }
  toca(x, z, texto, r = 2.4) { const J = this.t.jug; return new Promise(f => this.t.punto({ x, z, r, atras: true, una: true, texto, fn: () => { this.t.foco = this.t.vida.l.find(e => e.rol === 'actor' && e !== this.h?.e && Math.hypot(e.x - x, e.z - z) < .8) || null; J.meta = Math.atan2(x - J.pos.x, z - J.pos.z); f(); } })); }
  /** Un lugar libre cerca de (x,z), sin quedar dentro de una pared. */
  hueco(x, z, r = .45) { const J = this.t.jug, p = J.pos.clone(); p.set(x, this.t.mundo.altura(x, z, J.pos.y + 6) + .1, z); this.t.mundo.resolver(p, r); return [p.x, p.z, this.t.mundo.altura(p.x, p.z, p.y + 1)]; }
  pon(k, x, z, mira, clip = 'quieto', ex = {}) { const [a, b, y] = this.hueco(x, z), V_ = this.t.vida, _l = V_.l.filter(o => ['pasea', 'platica', 'fijo'].includes(o.rol) && Math.hypot(o.x - a, o.z - b) < 3.2).forEach(o => V_.saca(o)), e = this.t.actor(k, a, y, b, mira ? Math.atan2(mira[0] - a, mira[1] - b) : 0, { r: .4, ...ex }); this.clip(e, clip); return e; }
  clip(e, n) { this.t.clip(e, e.s?.clips?.[n] ? n : 'quieto', .4); }
  enemigo(k, x, z, o = {}) { const [a, b, y] = this.hueco(x, z); return this.t.peligro.pon(k, a, y, b, o.yaw || 0, o); }
  /** Pelea hasta vencerlos a todos; dice cuantos faltan. */
  async vence(es, texto) { const { t } = this, vivos = () => es.filter(q => q.est !== 'fuera' && t.peligro.l.includes(q)); let n = -1; await this.hasta(() => { const v = vivos(); if (v.length !== n) { n = v.length; if (n) t.objetivo(n === 1 ? `${texto}: falta 1` : `${texto}: faltan ${n}`); } this.meta_ = n ? [v[0].e.x, v[0].e.z, .5] : null; return !n; }); }
  seguro() { const p = this.t.jug.pos; this.t.peligro.punto = [p.x, p.z, p.y + .4]; }
  /** Abre el capitulo: pone a los dos y levanta el telon. */
  async abre(x, z, giro, titulo, sub, hora, ...ks) { const { t } = this, J = t.jug; await t.traer('humano_cara', ...ks); if (hora !== undefined) t.zona.cielo.hora = hora; t.efe.mF.uniforms.negro.value = 1; const [a, b, y] = this.hueco(x, z); J.mudar(t.mundo, a, b, giro, y + .6); J.dist = 3.3; J.agua = Math.max(J.agua, .5); J.vida = 1; J.calor = 0; J.libre = false; const [c, d, f] = this.hueco(a - Math.cos(giro) * 1.4, b + Math.sin(giro) * 1.4); this.h = new Companero(t, t.actor('humano_cara', c, f, d, giro, { r: .3 })); this.seguro(); this.titulo = [titulo, sub]; this.guion().catch(e => console.error(e)); }
  async telon() { const { t } = this; t.cartel(...this.titulo); await t.espera(2.6); await t.fundir('negro', 0, 2.4); t.jug.libre = true; this.h.sigue(); }
  async cierra(id, color = 'negro') { const { t } = this; t.objetivo(''); t.jug.libre = false; await t.fundir(color, 1, 2.2); t.siguiente(id); }
  cada() {}
  actualizar(dt) { if (this.esp?.f()) { const e = this.esp; this.esp = null; e.fin(); } this.h?.actualizar(dt); for (const a of this.amigos) a.actualizar(dt); this.cada(dt); }
  salir() { const { t } = this; t.camara = null; t.peligro.limpia(); t.jug.humor = undefined; for (const e of [...t.vida.l]) if (e.rol === 'actor') t.saca(e); }
}
