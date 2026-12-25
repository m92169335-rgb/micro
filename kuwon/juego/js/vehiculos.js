// Coches, helicopteros y aviones: subirse, manejar, bajarse, y el trafico de las ciudades.
import { Vector3 } from 'three';
const lim = (v, a, b) => Math.min(b, Math.max(a, v)), ang = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a)), sua = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-dt * k)), PI = Math.PI;
/** asiento: [lado, alto, frente] donde se sienta Claude.  r: radio de choque.  eje: distancia del centro a cada extremo. */
export const TIPOS_V = {
  coche: { nom: 'coche', r: .95, eje: 1.35, asiento: [.27, .13, -.30], cam: [1.5, 5.4], motor: [46, 210], pista: 'W acelera, S frena, A y D dan vuelta. E para bajarte.' },
  helice: { nom: 'helicóptero', r: 1.9, eje: 1.2, asiento: [.33, .48, -.06], cam: [2.6, 9], motor: [34, 260], vuela: 1, pista: 'Espacio sube, C baja, W A S D te mueven. Aterriza y presiona E para bajarte.' },
  avion: { nom: 'avión', r: 2.6, eje: 2.2, cam: [2.8, 12.5], motor: [70, 420], vuela: 1, pista: 'Espacio despega, W acelera, S frena, A y D dan vuelta, C baja. Aterriza para bajarte.' },
  barco: { nom: 'barco', r: 1.15, eje: 1.9, asiento: [.36, .10, -.30], cam: [2.1, 8.2], motor: [38, 190], flota: 1, pista: 'W acelera, S frena, A y D dan vuelta. Acércate a la orilla y presiona E para bajarte.' } };
/** Donde esperan. [tipo, x, z, giro, y opcional] */
const ESTACIONADOS = {
  superficie: [['coche', 10.6, 318, PI], ['coche', -10.6, 296, PI], ['helice', 0, 268, PI], ['avion', 0, 226, PI], ['coche', 10.6, 60, PI], ['coche', -150.5, -64, 0], ['helice', -20, -44, PI]],
  celestial: [['avion', -20, 74, 2.4, 3], ['helice', 22, 72, -2.6, 3], ['coche', 9, 80, PI, 3], ['avion', -172, 140, -1.2, 3], ['helice', -200, 82, 1.2, 3], ['coche', 40, -30, 2, 3]],
  raices: [['coche', 5.5, 118, PI, 3], ['coche', -5.5, 104, PI, 3]],
  kirguistan: [['coche', 22, 26, .4], ['helice', -34, 34, 1]],
  canones: [['coche', 14, 604, PI]], oceano: [['helice', 12, 178, PI], ['avion', -16, 182, PI], ['coche', 6, 160, PI], ['barco', 0, 240, 0]],
  africa: [['coche', -226, 262, 0], ['helice', -40, 470, 0], ['coche', 286, -10, -1.1]], archipielago: [['helice', 0, 204, PI], ['avion', -22, 236, PI], ['barco', 0, 290, 0], ['barco', -262, 96, -PI / 2]] };
const BAJA = 'Bajarte';
/** Carriles: eje, sitio fijo, desde, hasta, altura sobre el piso, tipo, cuantos, velocidad. */
const CARRILES = {
  superficie: [...[-576, -288, -72, 72, 288, 432].flatMap(z => [['x', z + 2.3, -690, 690, 0, 'coche', 3, 11], ['x', z - 2.3, 690, -690, 0, 'coche', 3, 12]]), ...[-144, 144, 432].flatMap(x => [['z', x - 2.3, -690, 690, 0, 'coche', 3, 11], ['z', x + 2.3, 690, -690, 0, 'coche', 3, 12]]), ['x', 288, -640, 640, 34, 'helice', 2, 15], ['z', 144, 640, -640, 44, 'helice', 2, 15], ['x', -72, 640, -640, 52, 'helice', 1, 14]],
  oceano: [['x', 300, -600, 600, 60, 'avion', 2, 30]] };
const RONDAS = { celestial: [[0, 0, 150, 34, 'avion', 3, 20], [0, 0, 118, 16, 'helice', 2, 11], [0, 0, 300, 70, 'avion', 4, 30], [0, 0, 420, 30, 'avion', 3, 34]], superficie: [[0, -470, 170, 210, 'avion', 3, 32]] };
const m1 = new Vector3();
export class Vehiculos {
  constructor(c) { Object.assign(this, c); this.l = []; this.tr = []; this.act = null; }
  soltar() { if (this.act) this.#fuera(); this.l = []; this.tr = []; this.act = null; this.cerca = null; this.son_?.fin(); this.son_ = null; }
  async entrar(id, mundo, ext) {
    this.soltar(); this.w = ext ? mundo : null; const turno = this.turno = (this.turno || 0) + 1; if (!ext) return; const E = ESTACIONADOS[id] || [], C = CARRILES[id] || [], R = RONDAS[id] || [], V = this.vida; const ks = [...new Set([...E.map(e => e[0]), ...C.map(c => c[5]), ...R.map(r => r[4])])]; if (!ks.length) return;
    await V.traer(ks); if (turno !== this.turno) return; this.w = mundo;
    for (const [k, x, z, g, y] of E) { const T = TIPOS_V[k]; if (T.flota) { const [a, b, h] = this.#mar(x, z); this.l.push(this.#nuevo(k, a, h, b, g)); continue; } const p = { x, y: mundo.altura(x, z, y ?? 1e4), z }; mundo.choca.resolver(p, T.r); this.l.push(this.#nuevo(k, p.x, mundo.altura(p.x, p.z, y ?? 1e4), p.z, g)); }
    for (const [eje, fijo, a, b, alto, k, n, v] of C) for (let i = 0; i < n; i++) { const u = a + (b - a) * ((i + Math.random() * .7) / n), x = eje === 'x' ? u : fijo, z = eje === 'x' ? fijo : u, s = Math.sign(b - a), q = this.#nuevo(k, x, mundo.altura(x, z, 3) + alto, z, eje === 'x' ? s * PI / 2 : s > 0 ? 0 : PI); Object.assign(q, { eje, a, b, s, alto, vm: v * (.85 + Math.random() * .3), v }); this.tr.push(q); }
    for (const [cx, cz, r, h, k, n, v] of R) for (let i = 0; i < n; i++) { const q = this.#nuevo(k, cx, h, cz, 0); Object.assign(q, { ronda: [cx, cz, r, h], g: i / n * 2 * PI + Math.random(), vm: v }); this.tr.push(q); }
  }
  #nuevo(k, x, y, z, yaw) { const T = TIPOS_V[k], e = this.vida.actor(k, x, y, z, yaw, { esc: 1, r: 0, anima: true, mudo: true, sinMancha: T.vuela }); return { k, T, e, v: 0, vx: 0, vz: 0, vy: 0, giro: 0 }; }
  /** Agua honda mas cercana a (x, z). */
  #mar(x, z) { const w = this.w, A = w.z.agua ?? 0, hondo = (a, b) => [[0, 0], [2.6, 0], [-2.6, 0], [0, 2.6], [0, -2.6]].every(([u, v]) => w.altura(a + u, b + v, 1e4) < A - .7); for (let R = 0; R < 160; R += 3) for (let i = 0; i < (R ? 20 : 1); i++) { const a = x + Math.cos(i * .314) * R, b = z + Math.sin(i * .314) * R; if (hondo(a, b)) return [a, b, A]; } return [x, z, A]; }
  /** Un claro plano donde cabe. */
  #claro(x, z, T, y0) { const w = this.w, R0 = T.eje + T.r; for (let R = 0; R < 60; R += 2.5) for (let i = 0; i < (R ? 16 : 1); i++) { const a = x + Math.cos(i * .3927) * R, b = z + Math.sin(i * .3927) * R, y = w.altura(a, b, y0); if (Math.abs(y - this.jug.pos.y) > 14 || w.z.agua !== undefined && y < w.z.agua + .1) continue; m1.set(a, y + .3, b); w.choca.resolver(m1, R0); if (Math.hypot(m1.x - a, m1.z - b) > .05) continue; if ([[R0, 0], [-R0, 0], [0, R0], [0, -R0]].every(([u, v]) => Math.abs(w.altura(a + u, b + v, y + 2) - y) < .9)) return [a, b, y]; } return [x, z, w.altura(x, z, y0)]; }
  /** Pone un vehiculo para la historia. vuelo: altura sobre el piso si llega volando. */
  async trae(k, x, z, giro = 0, vuelo = 0) { const turno = this.turno, T = TIPOS_V[k]; await this.vida.traer([k]); if (turno !== this.turno) return null; const y0 = this.jug.pos.y + 8, [a, b, y] = T.flota ? this.#mar(x, z) : vuelo ? [x, z, Math.max(this.w.altura(x, z, 1e4), this.w.z.agua ?? -1e9) + vuelo] : this.#claro(x, z, T, y0), q = this.#nuevo(k, a, y, b, giro); if (vuelo) q.v = 32; this.l.push(q); return q; }
  /** Sienta a Claude (y a quien lo acompana) sin pedir la tecla. */
  monta(q) { const J = this.jug, h = this.trama()?.escena?.h, l = J.libre; J.pos.set(q.e.x, q.e.y, q.e.z); if (h?.e) Object.assign(h.e, { x: q.e.x, y: q.e.y, z: q.e.z }); J.libre = true; J.accion = null; this.cerca = q; this.usar(); J.libre = l; }
  /** Donde se puede pisar desde el barco. */
  #orilla(e) { const w = this.w, A = w.z.agua ?? 0; for (let R = 2.2; R < 15; R += 1) for (let i = 0; i < 20; i++) { const a = e.x + Math.cos(i * .314) * R, b = e.z + Math.sin(i * .314) * R, y = w.altura(a, b, e.y + 10); if (y < A + .1 || y > e.y + 9) continue; m1.set(a, y + .2, b); w.choca.resolver(m1, .4); if (Math.hypot(m1.x - a, m1.z - b) < .05) return { x: a, y, z: b }; } return null; }
  /** Que hay a un paso para subirse. */
  #busca() { const p = this.jug.pos; let m = null, d0 = 1e9; for (const q of this.l) { const d = Math.hypot(q.e.x - p.x, q.e.z - p.z) - q.T.r - q.T.eje * .6; if (d < (q.T.flota ? 9 : 1.7) && d < d0 && Math.abs(q.e.y - p.y) < (q.T.flota ? 9 : 2)) { m = q; d0 = d; } } return m; }
  usar() {
    if (this.act?.T.flota) { const q = this.act, s = this.#orilla(q.e), v = Math.abs(q.v) > 5; if (!s || v) { this.ui.voz(v ? 'Primero frena.' : 'Acércate más a la orilla.'); this.tv = 2.6; return true; } this.#fuera(s); return true; }
    if (this.act) { const q = this.act, h = q.e.y - this.w.altura(q.e.x, q.e.z, q.e.y + .5); if (this.w.z.agua !== undefined && this.w.altura(q.e.x, q.e.z, q.e.y + .5) < this.w.z.agua - .4 && q.e.y < this.w.z.agua + 2) { this.ui.voz('Aquí no hay dónde pisar. Busca tierra firme.'); this.tv = 2.6; return true; } if (h > 1.2 || Math.hypot(q.vx, q.vz) > 5) { this.ui.voz(q.T.vuela && h > 1.2 ? 'Primero aterriza: baja con C, o con Bajar en tu celular.' : 'Primero frena.'); this.tv = 2.4; return true; } this.#fuera(); return true; }
    if (!this.cerca) return false; const q = this.cerca, J = this.jug; if ((J.ocupado && !(q.T.flota && J.estado === 'nada')) || !J.libre) return false; J.estado = 'suelo'; this.act = q; this.cerca = null; J.agachado = J.apunta = J.bloquea = false; J.v = 0; J.vehiculo = this; this.camAlto = q.T.cam[0]; this.camDist = q.T.cam[1]; J.rob.raiz.rotation.order = 'YXZ'; J.rob.hacer('sentado', { fundido: .25 }); J.rob.raiz.visible = !!q.T.asiento; J.yaw = q.e.yaw; this.ya = J.yaw; this.tq = 9; J.pit = -.16; q.vy = 0; this.son_ = this.son.motor(q.T.motor[0], q.k === 'avion' ? 'triangle' : 'sawtooth', q.T.motor[1]); this.ui.aviso(''); this.son.toque?.(); if (!(this.vistos ??= new Set()).has(q.k)) { this.vistos.add(q.k); this.ui.voz(q.T.pista); this.tv = 7; }
    const h = this.trama()?.escena?.h; if (h?.e && q.k !== 'avion' && Math.hypot(h.e.x - J.pos.x, h.e.z - J.pos.z) < 14) { h.montado = q; } else if (h?.e && q.k === 'avion') { h.montado = q; h.e.esc0 = h.e.esc; h.e.esc = .001; } if (this.w.z?.id === 'celestial' && q.T.vuela) this.w.z.limite = 2300;
    return true;
  }
  #fuera(sitio) {
    const q = this.act, J = this.jug, e = q.e, s = Math.sin(e.yaw), c = Math.cos(e.yaw); this.act = null; this.son_?.fin(); this.son_ = null; q.v = q.vx = q.vz = q.vy = 0; J.vehiculo = null; J.rob.raiz.visible = true; J.rob.raiz.rotation.set(0, e.yaw, 0); J.rob.hacer('quieto', { fundido: .25 }); J.accion = null; J.estado = 'suelo';
    const p = sitio || { x: e.x, y: e.y, z: e.z }; if (!sitio) for (const k of [1, -1]) { const r = q.T.r + .55; m1.set(e.x + c * r * k, e.y + .1, e.z - s * r * k); this.w.choca?.resolver(m1, .3); if (Math.abs(this.w.altura(m1.x, m1.z, e.y + .6) - e.y) < 1.2) { p.x = m1.x; p.z = m1.z; break; } } J.pos.set(p.x, sitio ? sitio.y : this.w.altura(p.x, p.z, e.y + .8), p.z); if (this.w.pa) this.w.pa.copy(J.pos); J.seguro.copy(J.pos); J.giro = J.meta = e.yaw; J.v = J.vy = 0; J.dl = J.dr = undefined;
    const h = this.trama()?.escena?.h; if (h?.montado) { h.montado = null; if (h.e.esc0) { h.e.esc = h.e.esc0; h.e.esc0 = 0; } h.e.incl = h.e.lado = 0; h.e.x = p.x - s * 1.4; h.e.z = p.z - c * 1.4; h.e.y = J.pos.y; h.sigue?.(); } this.trama()?.vida?.clip && (e.v = 0);
  }
  boton(b) { this.pul = b; this.tp = .45; }
  /** Lo llama Claude en lugar de caminar. x: vuelta, z: avance (-1..1). */
  maneja(dt, x, z, J) {
    const q = this.act, e = q.e, T = q.T, w = this.w, K = J.tecla; this.tp = Math.max(0, (this.tp || 0) - dt); const sube = J.libre && (K.Space || (this.tp > 0 && this.pul === 'sube')) ? 1 : 0, baja = J.libre && (K.KeyC || (this.tp > 0 && this.pul === 'baja')) ? 1 : 0, piso = w.altura(e.x, e.z, e.y + .7), alto = e.y - Math.max(piso, w.z.agua ?? -1e9), rap = K.ShiftLeft || K.ShiftRight || J.corre;
    let incl = 0, lado = 0;
    if (q.k === 'coche') {
      const vm = rap ? 30 : 20, fr = z < 0 && q.v > .5 ? 26 : 9; q.v += lim((z > 0 ? vm * z : z < 0 ? 7 * z : 0) - q.v, -(z ? fr : 5) * dt, (z < 0 ? 5 : 10) * dt); q.giro = sua(q.giro, x * 1.0, 5, dt); const a = q.giro * lim(q.v / 6, -1, 1) * (1.55 - Math.abs(q.v) * .026); e.yaw -= a * dt; q.vx = Math.sin(e.yaw) * q.v; q.vz = Math.cos(e.yaw) * q.v; lado = lim(-a * q.v * .006, -.09, .09);
      const s = Math.sin(e.yaw), c = Math.cos(e.yaw), nx = e.x + q.vx * dt, nz = e.z + q.vz * dt, L = T.eje + .55, sg = Math.sign(q.v) || 1, ad = w.altura(nx + s * L * sg, nz + c * L * sg, e.y + .7);
      if (e.y - ad > 2.4 || ad - e.y > 1.3 || (w.z.agua !== undefined && ad < w.z.agua - .5)) { if (Math.abs(q.v) > 6) this.#topa(q.v); q.v *= -.15; } else { e.x = nx; e.z = nz; }
      const h = w.altura(e.x, e.z, e.y + .7); if (e.y > h + .06) { q.vy -= 14 * dt; e.y = Math.max(h, e.y + q.vy * dt); } else { e.y = sua(e.y, h, 16, dt); q.vy = 0; } const A = w.altura(e.x + s * 1.4, e.z + c * 1.4, e.y + .7), B = w.altura(e.x - s * 1.4, e.z - c * 1.4, e.y + .7); incl = lim(Math.atan2(A - B, 2.8), -.5, .5) + lim(((q.v0 ?? q.v) - q.v) / dt * -.0016, -.04, .04); q.v0 = q.v;
    } else if (T.flota) {
      const vm = rap ? 24 : 16; q.v += lim((z > 0 ? vm * z : z < 0 ? 5 * z : 0) - q.v, -(z < 0 ? 12 : 3.5) * dt, 6 * dt); q.giro = sua(q.giro, x, 2.6, dt); const a = q.giro * lim(q.v / 5, -1, 1) * .85; e.yaw -= a * dt; q.vx = sua(q.vx, Math.sin(e.yaw) * q.v, 2.2, dt); q.vz = sua(q.vz, Math.cos(e.yaw) * q.v, 2.2, dt); const s = Math.sin(e.yaw), c = Math.cos(e.yaw), sg = Math.sign(q.v) || 1, nx = e.x + q.vx * dt, nz = e.z + q.vz * dt, A = w.z.agua ?? 0, tm = performance.now() * .001;
      if (w.altura(nx + s * 2.8 * sg, nz + c * 2.8 * sg, e.y + 1.2) > A - .35) { if (Math.abs(q.v) > 5) this.#topa(q.v); q.v *= -.2; q.vx *= -.2; q.vz *= -.2; } else { e.x = nx; e.z = nz; } e.y = A + Math.sin(tm * 1.3) * .06 + Math.sin(tm * 2.1 + 1) * .03; incl = Math.abs(q.v) * .006 + Math.sin(tm * 1.1) * .016; lado = lim(-a * q.v * .012, -.16, .16) + Math.sin(tm * .9) * .02;
    } else if (q.k === 'helice') {
      const vuelo = alto > .25 || sube; q.giro = sua(q.giro, vuelo ? x : 0, 4, dt); e.yaw -= q.giro * 1.25 * dt; const s = Math.sin(e.yaw), c = Math.cos(e.yaw), V = vuelo ? (rap ? 34 : 22) * z : 0, k = vuelo ? 1.1 : 6; q.vx = sua(q.vx, s * V, k, dt); q.vz = sua(q.vz, c * V, k, dt); q.vy = sua(q.vy, sube * 11 - baja * (alto < 6 ? 3.2 : 10) + (vuelo && !sube && !baja ? Math.sin(performance.now() * .0013) * .12 : 0), 2.2, dt); q.v = q.vx * s + q.vz * c; incl = -lim(V * .011, -.2, .28); lado = -q.giro * .16; e.x += q.vx * dt; e.z += q.vz * dt; e.y += q.vy * dt;
    } else {
      const vuelo = alto > .6; const meta = vuelo ? (z > 0 ? (rap ? 78 : 56) : z < 0 ? (alto < 25 ? 0 : 9) : 32) : z > 0 ? 40 : 0; q.v += lim(meta - q.v, -(z < 0 ? 20 : 12) * dt, 17 * dt); q.giro = sua(q.giro, x, 2.4, dt); e.yaw -= q.giro * (vuelo ? .72 : .5 * lim(q.v / 6, 0, 1)) * dt; q.vx = Math.sin(e.yaw) * q.v; q.vz = Math.cos(e.yaw) * q.v; q.vy = sua(q.vy, sube * (12 + q.v * .22) - baja * (alto < 8 ? 3.4 : 9 + q.v * .2), 1.9, dt); incl = lim(q.vy * .016, -.32, .4); lado = -q.giro * (vuelo ? .62 : 0); e.x += q.vx * dt; e.z += q.vz * dt; e.y += q.vy * dt;
    }
    // choques: dos circulos, uno en cada extremo
    const s = Math.sin(e.yaw), c = Math.cos(e.yaw); for (const k of [1, -1]) { m1.set(e.x + s * T.eje * k, e.y + .15, e.z + c * T.eje * k); const x0 = m1.x, z0 = m1.z; w.choca.resolver(m1, T.r); const dx = m1.x - x0, dz = m1.z - z0, d = Math.hypot(dx, dz); if (d > .004) { e.x += dx; e.z += dz; const n = (q.vx * dx + q.vz * dz) / d; if (n < 0) { if (n < -6) this.#topa(-n); q.vx -= dx / d * n * 1.25; q.vz -= dz / d * n * 1.25; q.v *= Math.exp(-Math.min(1.2, -n * .09)); } } }
    for (const o of [...this.l, ...this.tr]) { if (o === q || Math.abs(o.e.y - e.y) > 2.6) continue; const dx = e.x - o.e.x, dz = e.z - o.e.z, d = Math.hypot(dx, dz), R = T.r + o.T.r + .7; if (d < R && d > .01) { e.x += dx / d * (R - d); e.z += dz / d * (R - d); if (Math.abs(q.v) > 6) this.#topa(q.v); q.v *= .6; q.vx *= .6; q.vz *= .6; } }
    const M = w.z.limite || w.z.lado * .47, D = Math.max(Math.abs(e.x), Math.abs(e.z)); if (D > M - 3) { e.x = lim(e.x, -M + 3, M - 3); e.z = lim(e.z, -M + 3, M - 3); if (T.vuela && alto > 3) { e.yaw += ang(e.yaw, Math.atan2(-e.x, -e.z)) * (1 - Math.exp(-dt * 1.6)); if (!(this.tv > 0)) { this.ui.voz('El mapa termina aquí. Damos la vuelta.'); this.tv = 3; } } else q.v *= .5; }
    if (T.vuela) { const h = Math.max(w.altura(e.x, e.z, e.y + 1.6), (w.z.agua ?? -1e9) + .3), tope = (w.z.techo ?? 330); if (e.y <= h) { if (q.vy < -5) this.#topa(-q.vy); e.y = h; q.vy = Math.max(0, q.vy); incl *= .2; lado *= .2; } if (e.y > tope) { e.y = tope; q.vy = Math.min(0, q.vy); } if (h < -100 && e.y < -40) { e.y = -40; q.vy = Math.max(0, q.vy); } }
    q.incl = sua(q.incl || 0, incl, 5, dt); q.lado = sua(q.lado || 0, lado, 5, dt); e.incl = q.incl; e.lado = q.lado; e.v = Math.abs(q.v); if (T.vuela) { const gira = 1; e.v = gira; this.vida.clip(e, 'caminar', .8); } else this.vida.clip(e, Math.abs(q.v) > .3 ? 'caminar' : 'quieto', .2);
    // Claude en su asiento
    const R = J.rob, A = T.asiento || [0, 1.2, .5]; this.#asiento(e, A, J.pos); J.giro = J.meta = e.yaw; R.raiz.rotation.set(-e.incl, e.yaw, e.lado); J.v = 0; if (R.actual !== 'sentado') R.hacer('sentado', { fundido: .2 }); R.vista = null; R.actualizar(dt);
    const h = this.trama()?.escena?.h; if (h?.montado === q && T.asiento) { this.#asiento(e, [-A[0], A[1], A[2]], m1); Object.assign(h.e, { x: m1.x, y: m1.y, z: m1.z, yaw: e.yaw, incl: e.incl, lado: e.lado, v: 0 }); this.vida.clip(h.e, h.e.s.clips.sentado ? 'sentado' : 'quieto', .2); }
    // la vista vuelve sola detras del vehiculo
    if (Math.abs(J.yaw - this.ya) > .0008) this.tq = 0; else this.tq += dt; if (this.tq > 1.1 && Math.hypot(q.vx, q.vz) > 1) { J.yaw += ang(J.yaw, e.yaw) * (1 - Math.exp(-dt * 2.6)); J.pit = sua(J.pit, -.16, 1.2, dt); } this.ya = J.yaw; this.camDist = T.cam[1] + Math.min(3, Math.hypot(q.vx, q.vz) * .05);
    const n = lim(Math.hypot(q.vx, q.vz) / 40, 0, 1); this.son_?.nivel((T.vuela ? .075 : .04) + n * .06); this.son_?.tono(T.motor[0] * (1 + n * 1.3 + (sube ? .16 : 0))); this.#aparta(e, q, dt);
  }
  #asiento(e, [l, a, f], o) { const s = Math.sin(e.yaw), c = Math.cos(e.yaw), si = Math.sin(e.incl || 0), sl = Math.sin(e.lado || 0); o.set(e.x + c * l + s * f, e.y + a + f * si - l * sl, e.z - s * l + c * f); }
  #topa(v) { if ((this.tt || 0) > 0) return; this.tt = .5; this.son.pega?.('patada'); this.jug.sacude = Math.min(.22, Math.abs(v) * .012); }
  #puedeBajar() {
    const q = this.act; if (!q) return false; const { x, y, z } = q.e; if (q.T.flota) return Math.abs(q.v) < 1.5 && !!this.#orilla(q.e);
    const piso = this.w.altura(x, z, y + .5), agua = this.w.z.agua; return y - piso <= 1.2 && Math.hypot(q.vx, q.vz) < 1.5 && !(agua !== undefined && piso < agua - .4);
  }
  /** La gente se quita del camino. */
  #aparta(e, q, dt) { const s = Math.sin(e.yaw), c = Math.cos(e.yaw), V = Math.abs(q.v ?? 0); if (V < 1 && !q.T.vuela) return; for (const o of this.vida.l) { if (['actor', 'ave', 'farol'].includes(o.rol) || o.sentado || o.vende || Math.abs(o.y - e.y) > 2.5) continue; const dx = o.x - e.x, dz = o.z - e.z; if (Math.abs(dx) > 16 || Math.abs(dz) > 16) continue; const f = (dx * s + dz * c) * (q.v < 0 ? -1 : 1), l = dx * c - dz * s, an = q.T.r + (o.r || .3) + .7; if (f < -2.6 || f > 3 + V * .75 || Math.abs(l) > an) continue; const k = (l < 0 ? -1 : 1) * Math.min(6 * dt, an - Math.abs(l) + .05); m1.set(o.x + c * k, o.y, o.z - s * k); this.w.choca.resolver(m1, o.r || .3); o.x = m1.x; o.z = m1.z; } }
  actualizar(dt) {
    this.tt = Math.max(0, (this.tt || 0) - dt); if (this.tv > 0 && (this.tv -= dt) <= 0) this.ui.voz(''); if (!this.w) return; const J = this.jug, p = J.pos, t = this.trama(); if (J.vehiculo !== this && this.act) { this.act = null; this.son_?.fin(); this.son_ = null; J.rob.raiz.visible = true; J.rob.raiz.rotation.x = J.rob.raiz.rotation.z = 0; }
    this.cerca = !this.act && J.libre && !J.vehiculo && J.m === this.w && !t?.cerca && !t?.dicho && !t?.menu && !this.vida.hablando && !J.bajoTecho ? this.#busca() : null; if (this.cerca) this.ui.aviso(`Subir al ${this.cerca.T.nom}`); else if (this.teni) this.ui.aviso(''); this.teni = !!this.cerca;
    // ya quieto y en tierra firme, el letrero dice como bajarse
    if ((this.tb = (this.tb || 0) - dt) <= 0) { this.tb = .25; this.baja = this.#puedeBajar(); }
    const di = !!this.act && this.baja && J.libre && !t?.cerca && !t?.dicho && !t?.menu; if (di) this.ui.aviso(BAJA); else if (this.ui.a === BAJA) this.ui.aviso('');
    // los vehiculos quietos no se atraviesan
    if (!J.vehiculo) for (const q of [...this.l, ...this.tr]) { const e = q.e; if (Math.abs(e.y - p.y) > 1.6 || Math.abs(e.x - p.x) > 6 || Math.abs(e.z - p.z) > 6) continue; const s = Math.sin(e.yaw), c = Math.cos(e.yaw), dx = p.x - e.x, dz = p.z - e.z; let a = dx * c - dz * s, b = dx * s + dz * c; const A = (q.k === 'coche' ? 1.0 : .95) + .3, B = (q.k === 'coche' ? 2.35 : 2.4) + .3; if (Math.abs(a) < A && Math.abs(b) < B) { if (A - Math.abs(a) < B - Math.abs(b)) a = Math.sign(a || 1) * A; else b = Math.sign(b || 1) * B; p.x = e.x + a * c + b * s; p.z = e.z - a * s + b * c; } }
    for (const q of this.l) if (q !== this.act) this.vida.clip(q.e, 'quieto', 1.2);
    for (const q of this.tr) {
      const e = q.e; if (q.ronda) { const [cx, cz, r, h] = q.ronda; q.g += q.vm / r * dt; e.x = cx + Math.sin(q.g) * r; e.z = cz + Math.cos(q.g) * r; e.y = h + Math.sin(q.g * 2 + r) * h * .12; e.yaw = q.g + PI / 2; e.lado = .28; e.v = 1; this.vida.clip(e, 'caminar', .5); continue; }
      const X = q.eje === 'x', u = X ? e.x : e.z; let libre = 60; const ve = (x, z, y, an, L) => { if (Math.abs(y - e.y) > 4) return; const f = ((X ? x : z) - u) * q.s, l = Math.abs((X ? z : x) - (X ? e.z : e.x)); if (f > 0 && l < an) libre = Math.min(libre, f - L); };
      const cerca = Math.abs(e.x - p.x) < 170 && Math.abs(e.z - p.z) < 170; if (!q.alto && cerca) { ve(p.x, p.z, p.y, 1.9, 3.4); for (const o of this.l) ve(o.e.x, o.e.z, o.e.y, 2, 5.4); for (const o of this.tr) if (o !== q && !o.alto && !o.ronda && (o.eje === q.eje || (q.te = q.te || 0) < 3)) { if (o.eje === q.eje || this.tr.indexOf(o) < this.tr.indexOf(q)) ve(o.e.x, o.e.z, o.e.y, o.eje === q.eje ? 1.4 : 3, 5.6); } }
      const vm = Math.min(q.vm, Math.max(0, libre) * 1.3); q.v += lim(vm - q.v, -16 * dt, 5 * dt); q.te = q.v < .4 ? (q.te || 0) + dt : q.v > 3 ? 0 : q.te; let n = u + q.s * q.v * dt; if ((q.b - n) * q.s < 0) n = q.a; if (X) e.x = n; else e.z = n; if (!q.alto && cerca) e.y = sua(e.y, this.w.altura(e.x, e.z, 2), 10, dt); e.v = q.alto ? 1 : q.v; this.vida.clip(e, q.v > .3 || q.alto ? 'caminar' : 'quieto', .3); if (!q.alto && cerca) this.#aparta(e, q, dt);
    }
  }
}
