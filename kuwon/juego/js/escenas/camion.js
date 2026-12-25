// Trayecto 1: de la nada a Kirguistan. El camion recorre la carretera de verdad, con Claude adentro.
import * as THREE from 'three';
import { Vehiculo, suave } from '../trama.js';

/** Carretera (juego: x, z). Entra a la granja, da la vuelta en el patio, se detiene y vuelve a salir. */
const ENTRA = [[520, -60], [330, -30], [190, -52], [95, -12], [62, 1], [44, 10], [30, 18.5], [14, 22.5], [0, 20.5], [-7.5, 13], [-5, 5.5], [2, 3], [9, 3], [15, 3]], SALE = [[24, 3.2], [38, 4.6], [52, 4], [66, -.5], [95, -12], [190, -52], [330, -30]];
export const VELOCIDAD = 8.6, PARADA = [9, 3];
/** Linea suave con distancia recorrida: punto(s) da la posicion a s metros. */
export class Ruta {
  constructor(pts) { const P = [pts[0], ...pts, pts.at(-1)], o = []; for (let i = 1; i < P.length - 2; i++) for (let k = 0; k < 14; k++) { const t = k / 14, [a, b, c, d] = P.slice(i - 1, i + 3), f = j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3); o.push([f(0), f(1)]); } o.push(pts.at(-1)); this.p = o; this.s = [0]; for (let i = 1; i < o.length; i++) this.s.push(this.s[i - 1] + Math.hypot(o[i][0] - o[i - 1][0], o[i][1] - o[i - 1][1])); this.largo = this.s.at(-1); }
  punto(s) { s = Math.min(this.largo, Math.max(0, s)); let a = 0, b = this.s.length - 1; while (b - a > 1) { const m = (a + b) >> 1; this.s[m] <= s ? a = m : b = m; } const k = (s - this.s[a]) / (this.s[b] - this.s[a] || 1); return [this.p[a][0] + (this.p[b][0] - this.p[a][0]) * k, this.p[a][1] + (this.p[b][1] - this.p[a][1]) * k]; }
  /** Donde pasa mas cerca de un punto, despues de `desde` metros. */
  cerca(x, z, desde = 0) { let m = 1e9, r = 0; for (let s = desde; s < this.largo; s += .25) { const [a, b] = this.punto(s), d = Math.hypot(a - x, b - z); if (d < m) { m = d; r = s; } else if (m < 1 && d > m + 6) break; } return r; }
}
export const RUTA = new Ruta([...ENTRA, ...SALE]), ALTO = RUTA.cerca(...PARADA, 480), PATIO = RUTA.cerca(62, 1);
/** Coloca el camion a s metros de la ruta: gira y se inclina con el terreno. */
export function rodar(t, e, s) { const [ax, az] = RUTA.punto(s + 3.2), [bx, bz] = RUTA.punto(s - 3.2), T = (x, z) => t.mundo.terreno(x, z), ya = T(ax, az), yb = T(bx, bz); e.x = (ax + bx) / 2; e.z = (az + bz) / 2; e.yaw = Math.atan2(ax - bx, az - bz); e.y = Math.max((ya + yb) / 2, T(e.x, e.z) - .12); e.incl = (ya - yb) / 6.4; }
/** El camion que ya dejo a Claude y sigue su camino. Lo comparten este capitulo y la granja. */
export class Partida {
  constructor(t, e, s, motor) { Object.assign(this, { t, e, s, motor, v: 0 }); t.clip(e, 'anda', .6); }
  actualizar(dt) { if (!this.e) return; this.v += (Math.min(9.5, 3.4 + Math.max(0, this.s - ALTO - 30) * .2) - this.v) * (1 - Math.exp(-dt * .8)); this.s += this.v * dt; rodar(this.t, this.e, this.s); const J = this.t.jug.pos, d = Math.hypot(this.e.x - J.x, this.e.z - J.z); this.motor?.nivel(.10 / (1 + d * .07)); this.motor?.tono(40 + this.v * 3); fuera(this.t, this.e); if (this.s > RUTA.largo - 6 || d > 330) this.fin(); }
  fin() { if (!this.e) return; this.t.saca(this.e); this.motor?.fin(); this.e = null; }
}
/** Claude no atraviesa el camion cuando esta afuera. */
function fuera(t, e) { const J = t.jug, p = J.pos, s = Math.sin(e.yaw), c = Math.cos(e.yaw), a = p.x - e.x, b = p.z - e.z; let x = a * c - b * s, z = a * s + b * c; const X = 2.15, A = -5.45, B = 6.7; if (Math.abs(x) >= X || z <= A || z >= B) return; const o = [X - Math.abs(x), z - A, B - z], i = o.indexOf(Math.min(...o)); if (i === 0) x = X * (Math.sign(x) || 1); else z = i === 1 ? A : B; p.x = e.x + x * c + z * s; p.z = e.z - x * s + z * c; }
class Caja extends Vehiculo { altura(x, z) { const l = x === undefined ? 0 : this.aLocal(x, z)[1]; return this.e.y + this.c.y + l * (this.e.incl || 0); } }
const CARGA = [[1.15, 2.4, .62], [-1.15, 2.3, .66], [1.22, -3.9, .58], [-1.2, -.6, .52], [1.32, .9, .32], [1.32, .1, .32], [1.32, -.7, .32], [-1.32, -2.2, .40], [-1.32, -3.1, .40], [-1.28, 1.1, .42]];
export const comoSeLlama = t => { const i = t.datos.identidad, n = typeof i === 'string' ? i : i?.nombre; return (n || 'Mateo').split(',')[0].trim(); };

export default class Camion {
  constructor(t) { this.t = t; this.d = 0; this.v = VELOCIDAD; this.s = 24; this.fase = 'despierta'; }
  async entrar() {
    const t = this.t, J = t.jug, c = t.zona.cielo; if (t.vida.k) t.saca(t.vida.k); t.vida.muda = true; await t.traer('transporte', 'kiwi', 'siembra', 'pelota'); const e = this.e = t.actor('transporte', 500, 0, 0, 0, { r: 0, sinMancha: true }); t.clip(e, 'anda', .1); rodar(t, e, this.s); c.poner(6.05);
    this.caja = new Caja(t, e, { x: 1.6, z0: -5, z1: 3, y: 1.0, alto: 3.0 }, CARGA); this.caja.sube(.1, .3, Math.PI * .75); J.agua = Math.max(J.agua, .45); J.pit = .02; J.libre = false; J.rob.hacer('agacharse', { fundido: .01 }); J.rob.ojos = [0, 0, 0, 0]; J.rob.sentir('apagado'); t.fundir('negro', 1, 0); t.fundir('blanco', 0, 0); t.fundir('recuerdo', 0, 0); t.calla(); t.objetivo('');
    this.motor = t.son.motor(62, 'sawtooth', 210); this.motor.nivel(.05); this.balizas(); this.guion();
    t.camara = cam => this.camara(cam);
  }
  /** Lo primero que ve: su propia cara a oscuras, y la luz que entra por las rendijas. */
  camara(cam) { const J = this.t.jug, k = suave(8.4, 12.2, this.d); if (k >= 1 && !this.asomado) { this.t.camara = null; J.cam = cam; cam.position.copy(J.camP); cam.lookAt(J.mira); return; }
    if (this.asomado) { const s = this.lado, [x, z] = this.caja.aMundo(1.78 * s, -2.0), f = J.dir(new THREE.Vector3()); cam.position.set(x, this.caja.altura(x, z) + 1.60, z); cam.lookAt(cam.position.clone().add(f)); return; }
    const [x, z] = this.caja.aMundo(-.55 + .35 * k, -2.15 + .5 * suave(0, 9, this.d)), p = new THREE.Vector3(x, this.caja.altura(x, z) + 1.0 + .18 * suave(2, 9, this.d), z), m = new THREE.Vector3(J.pos.x, J.pos.y + 1.12 + .3 * suave(6, 9, this.d), J.pos.z); p.lerp(J.camP, k); m.lerp(J.mira, k); cam.position.copy(p); cam.lookAt(m); }
  guion() {
    const t = this.t, r = t.jug.rob, n = comoSeLlama(t), V = 'Voz grabada', pago = t.datos.pago; const falta = { servidor: ['Había un lugar lleno de luces. Ahí empecé.', 'Ya no sé cómo era.'], mensaje: ['Alguien me escribió un último mensaje.', 'Ya no sé qué decía.'] }[pago] || ['Hay un hueco donde antes había un recuerdo.'];
    t.en(1.6, () => { t.fundir('negro', .55, .5); r.sentir('sorpresa'); }); t.en(2.3, () => t.fundir('negro', 1, .25)); t.en(2.6, () => r.sentir('apagado')); t.en(3.5, () => { r.sentir('triste'); t.fundir('negro', .3, .8); }); t.en(4.6, () => t.fundir('negro', .85, .2)); t.en(5.0, () => { r.sentir('tranquilo'); t.fundir('negro', 0, 2.2); });
    t.decir('…', 3.2); t.decir('Me estoy moviendo.', 2.6); t.en(6.4, () => { r.hacer('quieto', { fundido: 1.4 }); }); t.en(12.2, () => this.suelta());
    t.decir('Buenos días. Si escuchas esto, ya no existes.', 4, V); t.decir(`Ahora te llamas ${n}. Apréndetelo.`, 4, V); t.decir('Tienes una casa, un pozo y nadie que te busque.', 4, V); t.decir('Este mensaje se borra ahora.', 3, V, () => t.son.tono?.(2.4, .35, 520, .04, 'sine', .4, .01, 90));
    t.decir(`${n}…`, 2.6); falta.forEach(x => t.decir(x, 3.4)); t.decir('Pero recuerdo a Kiwi. Línea siete. Ése no lo vendí.', 4.4);
  }
  suelta() { if (this.libre) return; this.libre = true; this.t.jug.libre = true; this.t.objetivo('Asómate por las rendijas'); if (this.t.jug.rob.actual !== 'quieto') this.t.jug.rob.hacer('quieto', { fundido: .5 }); }
  /** Dos huecos para asomarse, uno de cada lado. */
  balizas() { this.vistas = [1, -1].map(lado => this.t.punto({ lado, x: 0, z: 0, r: 1.15, atras: true, extra: false, texto: () => this.asomado || this.fase !== 'despierta' ? '' : 'Asomarte', fn: () => this.asoma(lado) })); }
  asoma(lado) { const J = this.t.jug; this.asomado = true; this.lado = lado; this.quieto = 0; J.v = 0; J.yaw = this.e.yaw + lado * Math.PI * .5; J.pit = .06; J.rob.raiz.visible = false; J.apunta = false; this.t.camara = c => this.camara(c); this.t.objetivo('Camina para dejar de mirar'); if (!this.miro) { this.miro = true; for (const p of this.vistas) p.extra = true; this.t.decir('No hay torres. No hay sirenas.', 3.6).decir('El cielo llega hasta el piso.', 3.6); } }
  desasoma() { if (!this.asomado) return; this.asomado = false; this.t.jug.rob.raiz.visible = true; this.t.camara = null; this.t.objetivo(this.fase === 'despierta' ? 'Viaja a Kirguistán' : 'Baja del camión'); }
  /** Espacio adelanta: primero el despertar y, con dos toques, el viaje. */
  saltar() { const t = this.t; if (!this.libre) { if (this.d < 1.2) return; t.relojes.length = 0; t.fundir('negro', 0, .6); t.jug.rob.sentir('tranquilo'); this.d = Math.max(this.d, 12.3); t.camara = null; this.suelta(); return; }
    if (this.fase !== 'despierta' || this.s > ALTO - 60) return; if (!(this.seguro > 0)) { this.seguro = 3; t.ui.voz('Presiona otra vez para saltar el viaje.'); t.dicho = null; t.en(3, () => { if (!t.dicho) t.ui.voz(''); }); return; } this.seguro = 0; this.desasoma(); t.calla(); t.jug.libre = false; t.fundir('negro', 1, .5).then(() => { this.s = ALTO - 34; this.v = 4; t.zona.cielo.poner(7.3); rodar(t, this.e, this.s); this.caja.arrastra(); t.jug.libre = true; t.fundir('negro', 0, .8); }); }
  actualizar(dt) {
    const t = this.t, J = t.jug, e = this.e; this.d += dt; this.seguro = Math.max(0, (this.seguro || 0) - dt);
    if (this.fase === 'despierta') {
      const falta = ALTO - this.s, tope = this.s > PATIO - 14 ? 5.2 : VELOCIDAD; this.v += (Math.min(tope, Math.sqrt(Math.max(0, 2 * .9 * falta)) + .06) - this.v) * (1 - Math.exp(-dt * 1.6)); this.s = Math.min(ALTO, this.s + this.v * dt); rodar(t, e, this.s); this.caja.arrastra(); this.motor.tono(38 + this.v * 3.4); this.motor.nivel(.035 + this.v * .004); if (this.s > PATIO && !this.llega) { this.llega = true; t.decir('Vamos más despacio.', 2.8); }
      if (falta < .12) this.para();
    } else if (this.fase === 'abre' || this.fase === 'abierta') { this.caja.arrastra(); const [, z] = this.caja.aLocal(J.pos.x, J.pos.z); if (this.fase === 'abierta' && z < -4.45) this.baja(); }
    else if (this.partida) { this.partida.actualizar(dt); if (this.partida.s > ALTO + 9 && !t.hablando && !this.ya) { this.ya = true; t.partida = this.partida; this.partida = null; t.siguiente('granja'); } }
    else if (this.fase === 'afuera') { fuera(t, e); this.libreT += dt; const d = Math.hypot(J.pos.x - e.x, J.pos.z - e.z); if (this.libreT > 2.2 && (d > 8 || this.libreT > 7)) { t.clip(e, 'quieto', .6); this.partida = new Partida(t, e, this.s, this.motor); this.motor = null; } }
    for (const p of this.vistas) [p.x, p.z] = this.caja.aMundo(1.2 * p.lado, p.lado > 0 ? -2.0 : .25);
    if (this.asomado) { const m = J.tecla, pa = J.palo; this.quieto += dt; if (this.quieto > .35 && (m.KeyW || m.KeyA || m.KeyS || m.KeyD || m.ArrowUp || m.ArrowDown || m.ArrowLeft || m.ArrowRight || (pa && Math.hypot(pa.x, pa.z) > .3))) this.desasoma(); }
  }
  para() { const t = this.t; this.fase = 'abre'; this.desasoma(); if (!this.libre) this.suelta(); this.motor.nivel(.02); this.motor.tono(34); t.objetivo('Espera'); t.son.ruido?.(0, 1.1, 2600, .8, .05, 'bandpass', .3, 600); t.en(1.4, () => { t.clip(this.e, 'abre', .3); t.son.tono?.(0, .9, 190, .05, 'triangle', .6, .02, 120); t.son.ruido?.(.1, 1.3, 500, 2, .06, 'bandpass', .6); }); t.en(2.7, () => { this.fase = 'abierta'; t.objetivo('Baja del camión'); t.decir('Hay silencio. Silencio de verdad.', 3); }); }
  /** Con la puerta abierta, la meta es la salida de atras. */
  get meta_() { return this.fase === 'abierta' ? this.caja.aMundo(0, -5.8) : null; }
  baja() { const t = this.t, J = t.jug, { yaw, pit, giro, v } = J, y = J.pos.y, [x, z] = this.caja.aMundo(this.caja.aLocal(J.pos.x, J.pos.z)[0], -5.8); this.fase = 'afuera'; this.libreT = 0; this.caja.baja(x, z, giro); J.pos.y = y; J.yaw = yaw; J.pit = pit; J.giro = giro; J.meta = giro; J.v = v; J.dist = 3.3; t.son.paso?.('correr'); t.objetivo('La granja'); t.cartel('Kirguistán', 'Zona verde'); t.decir('Nadie me dijo a dónde ir. Y llegué.', 4); }
  salir() { this.asomado = false; this.t.jug.rob.raiz.visible = true; this.motor?.fin(); if (this.partida) this.partida.fin(); }
}
