// Hacia arriba: abrir la reja, cruzar el anillo sin que El Ojo los vea, subir la helice y montar el elevador del pozo.
import * as THREE from 'three';
import { aire } from '../cielo.js';
import { Vehiculo, suave } from '../trama.js';
import { Companero, dice } from '../companero.js';
import { CineEscape as Arriba_ } from './escape_cine.js';
const A = 2 * Math.PI * 19.5 / 40 - Math.PI / 2, U = [Math.cos(A), -Math.sin(A)], E = [Math.sin(A), Math.cos(A)], C = 44, mundo = (x, y) => [U[0] * (C + y) + E[0] * x, U[1] * (C + y) + E[1] * x], FUERA = Math.atan2(U[0], U[1]);
const EL = [0, 21, -12.75], ang = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
export default class {
  constructor(t) { this.t = t; this.f = 'celda'; this.r = 0; this.d = t.datos.humano || {}; this.N = this.d.nombre || 'Eco'; this.caos = this.d.ruta === 'caos'; }
  async di(x, s = 3) { dice(this.t.son, x, .75); this.t.decir(x, s, this.N); await this.t.espera(s + .4); }
  async yo(x, s = 1.4 + x.length * .055) { this.t.decir(x, s); await this.t.espera(s + .3); }
  hasta(f) { return new Promise(fin => { this.esp = { f, fin }; }); }
  punto(x, z, y, texto, r = 2) { return new Promise(f => this.t.punto({ x, z, y, r, atras: true, una: true, texto, fn: f })); }
  async entrar() {
    const { t } = this, J = t.jug; await t.traer('reja', 'celador', 'humano', 'preso', 'elevador', 'rastreador'); t.vida.muda = true; t.efe.mF.uniforms.negro.value = 1; J.sinSalto = false; const [rx, rz] = mundo(0, .28); this.reja = t.actor('reja', rx, 12, rz, FUERA + Math.PI, { r: 0, sinMancha: true, fijo: ['cierra'] }); t.clip(this.reja, 'cierra', .01, 38);
    const [hx, hz] = mundo(-5.2, 2.2); this.h = new Companero(t, t.actor('humano', hx, 12.1, hz, FUERA + Math.PI, { r: .3 })); this.h.espera('quieto'); this.elev = t.actor('elevador', ...EL, 0, { r: 0, sinMancha: true }); this.elev.luz = .15; this.haz = this.#haz();
    const [x, z] = mundo(.6, 2.6); J.mudar(t.mundo, x, z, FUERA + Math.PI, 12.4); J.dist = 2.6; J.agua = Math.max(J.agua, .6); J.grapas = Math.max(J.grapas || 0, 2); J.vida = 1; J.libre = false; t.peligro.punto = [x, z, 12.4]; if (t.soloCine) this.ensaya(); else this.guion().catch(e => console.error(e));
  }
  #haz() { const g = new THREE.ConeGeometry(4.2, 38, 28, 1, true).translate(0, -19, 0).rotateX(-Math.PI / 2), m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { f: { value: 1 } }, vertexShader: 'varying float z;varying vec3 n,v;void main(){z=position.z/38.;vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;v=-p.xyz;gl_Position=projectionMatrix*p;}', fragmentShader: 'varying float z;varying vec3 n,v;uniform float f;void main(){float e=abs(dot(normalize(n),normalize(v)));gl_FragColor=vec4(vec3(2.2,.28,.12)*f,.26*pow(e,1.6)*(1.-z*.55));}' })); m.position.set(0, 15.2, 0); m.renderOrder = 5; m.frustumCulled = false; this.t.esc.add(m); return m; }
  async guion() {
    const { t } = this, J = t.jug, son = t.son; t.cartel('Día 90, noche'); await t.espera(3); await t.fundir('negro', 0, 2); J.libre = true; await this.yo('La pinza. Por abajo. Siempre por abajo.', 3); t.objetivo('Abre la reja'); const [gx, gz] = mundo(0, 1.0); await this.punto(gx, gz, 12, 'Cortar los haces con la pinza'); t.objetivo(''); J.libre = false; J.actua('rodilla'); son.cuerpo('repara'); await t.espera(2.4); J.accion = null; this.f = 'fuera'; t.clip(this.reja, 'abre', .05, 0); son.tono(0, 1.1, 260, .06, 'sawtooth', .8, .01, 60); J.libre = true; await t.espera(1); this.h.sigue(); await this.di('Abrió. Abrió de verdad.', 2.6);
    // rondas
    const w = Math.max(1, this.caos ? 2 : 4), R = 42.0; for (let i = 0; i < w; i++) { const a0 = A + (i % 2 ? 1 : -1) * (.62 + .62 * Math.floor(i / 2)), s = .24, P = [a0 - s, a0 + s].map(a => [Math.cos(a) * R, -Math.sin(a) * R, 2.2]); t.peligro.pon('celador', P[0][0], 12, P[0][1], 0, { ruta: P }); }
    if (this.caos) { aire.uAbre.value = 200; son.tono(0, 3, 330, .06, 'square', 1.2, .02, 520); t.decir('Cuatrocientas ochenta puertas. Todas a la vez.', 3.4); for (let i = 0; i < 26; i++) { const a = A + (i / 26 - .5) * 4.4, e = t.actor('preso', Math.cos(a) * 43.4, 12 + (i % 3 ? 0 : 6), -Math.sin(a) * 43.4, 0, { r: .3 }); e.va = a; e.s_ = i % 2 ? 1 : -1; (this.libres ||= []).push(e); } }
    t.objetivo('Rodea el anillo hasta el puente'); t.decir('Cuando pase la luz roja, pégate al muro.', 3.4); this.ojo = true; await this.hasta(() => J.pos.z > 38 && Math.abs(J.pos.x) < 7); t.peligro.punto = [J.pos.x, J.pos.z, 12.5]; await this.di('El puente. Se ve… hondo.', 2.8);
    this.enPuente = true; t.objetivo('Cruza el puente y sube la hélice'); await this.hasta(() => Math.hypot(J.pos.x, J.pos.z) < 11.5); t.peligro.punto = [J.pos.x, J.pos.z, J.pos.y + .5]; this.f = 'helice'; for (const [k, a] of [[.35, 14.5], [.8, 16.5]]) { const g = -Math.PI / 2 + 2 * Math.PI * k; t.peligro.pon('rastreador', Math.cos(g) * 9.5, a, -Math.sin(g) * 9.5, 0, {}); }
    await this.hasta(() => J.pos.y > 20.4 && J.pos.z < -6); t.objetivo('Pon el fusible en el elevador'); await this.yo('El elevador de carga.', 2); await this.punto(0, -10.0, 21, 'Poner el fusible', 2.6); t.objetivo(''); J.meta = Math.PI; await J.actua('toca'); son.cuerpo('justo'); this.elev.luz = 1; this.motor = son.motor(52, 'sawtooth', 260); this.motor.nivel(.05); await t.espera(.8);
    // montar
    this.f = 'sube'; this.v = new Vehiculo(t, this.elev, { x: 1.95, z0: -1.95, z1: 1.95, y: .01, alto: 6 }, [[1.35, -1.35, .4]]); J.libre = false; await t.fundir('negro', 1, .5); this.v.sube(0, .5, Math.PI); this.h.espera('miedo'); this.hl = [-.9, -.9]; this.#lleva(); J.dist = 2.8; for (const q of [...t.peligro.l]) t.peligro.quita(q); await t.fundir('negro', 0, .5); J.libre = true;
    const i = await t.elegir('El tablero del elevador también manda sobre El Ojo.', [{ t: 'Apagarlo', sub: 'Que nadie los vea subir' }, { t: 'Voltearlo hacia adentro', sub: 'Que se mire a sí mismo' }]); this.ojo = false; son.cuerpo('apaga'); this.haz.material.uniforms.f.value = i ? .5 : 0; this.voltea = i; await this.yo(i ? 'Que cuente sus propias miradas.' : 'Cuatrocientas ochenta celdas a oscuras.', 3); this.r = 0; this.f = 'viaje'; J.sacude = .05; this.motor.tono(70); this.motor.nivel(.1); await this.di('No mires abajo. Tú tampoco.', 2.8);
    await this.hasta(() => this.elev.y > 25); this.#ataque(this.caos ? 3 : 2); t.objetivo('Defiende el elevador'); await this.hasta(() => this.elev.y > 32.9 && !t.peligro.vivos.length); t.objetivo(''); for (const q of [...t.peligro.l]) t.peligro.quita(q); await t.espera(.6); await this.cinematica();
  }
  /** A donde ir en cada parte; en la helice, siempre un poco mas arriba. */
  get meta_() {
    const p = this.t.jug.pos;
    if (this.f === 'fuera') return this.enPuente ? [0, 10.5] : [0, 40.5];
    if (this.f !== 'helice') return null;
    const k = Math.min(1.5, Math.max(0, (p.y - 12) / 6) + .1), g = -Math.PI / 2 + 2 * Math.PI * k;
    return k >= 1.5 ? [0, -10] : [Math.cos(g) * 9.5, -Math.sin(g) * 9.5];
  }
  async cinematica() {
    const { t } = this; t.jug.libre = false; this.haz.material.uniforms.f.value = 0; this.f = 'cine'; this.cine = new Arriba_(this); await this.cine.lista; t.apunta({ humano: { ...t.datos.humano, libre: true } }); this.motor.nivel(0); if (t.soloCine) t.soloCine(); else t.siguiente('nieve');
  }
  saltar() { this.cine?.saltar(); }
  /** Para pruebas: directo a la cinematica. */
  ensaya() { const { t } = this; this.f = 'cine'; for (const q of [...t.peligro.l]) t.peligro.quita(q); t.calla(); t.efe.mF.uniforms.negro.value = 0; this.elev.y = 33; this.elev.luz = 1; this.motor ||= t.son.motor(52, 'sawtooth', 260); this.v = new Vehiculo(t, this.elev, { x: 1.95, z0: -1.95, z1: 1.95, y: .01, alto: 6 }, []); this.v.sube(0, .5, Math.PI); this.cinematica().catch(e => console.error(e)); }
  #ataque(n) { for (let i = 0; i < n; i++) { const a = i * 2.2 + Math.random(), q = this.t.peligro.pon('rastreador', Math.sin(a) * 9 + EL[0], this.elev.y + 1, Math.cos(a) * 9 + EL[2], 0, { suelta: i ? 'grapas' : 'agua', piso: () => this.elev.y }); q.al = 1; q.est = 'persigue'; q.vio = [this.t.jug.pos.x, this.t.jug.pos.z]; } }
  #lleva() { const e = this.h.e, [x, z] = this.v.aMundo(...this.hl); e.x = x; e.z = z; e.y = this.elev.y + .01; }
  actualizar(dt) {
    const { t } = this, J = t.jug, p = J.pos; this.r += dt; if (this.esp?.f()) { const e = this.esp; this.esp = null; e.fin(); }
    if (this.f === 'celda') { const X = p.x * E[0] + p.z * E[1], Y = p.x * U[0] + p.z * U[1] - C, y = Math.max(.82, Math.min(4.2, Y)), x = Math.max(-2.6, Math.min(2.6, X)); [p.x, p.z] = mundo(x, y); }
    if (this.f !== 'celda' && this.f !== 'viaje' && this.f !== 'sube' && this.f !== 'cine') this.h.actualizar(dt);
    if (this.f === 'viaje') { const u = Math.min(1, this.r / 66), y = EL[1] + 54 * suave(0, .12, u) * u; this.elev.y = Math.min(33, Math.max(this.elev.y, y)); this.v.arrastra(); this.#lleva(); t.peligro.punto = [EL[0], EL[2], this.elev.y + .1]; this.h.e.v = 0; t.clip(this.h.e, this.h.clip, .5); J.sacude = Math.max(J.sacude, .004); }
    this.cine?.actualizar(dt);
    // la luz del Ojo recorre los anillos; el hueco de las celdas da sombra
    const g = this.gi = (this.gi || A + 1.5) + dt * (this.ojo ? .34 : this.voltea ? 2.6 : 0); const s = Math.sin(this.r * .4) * .02; this.haz.rotation.set(0, Math.atan2(Math.cos(g), -Math.sin(g)) + 0, 0); this.haz.rotation.order = 'YXZ'; this.haz.rotation.x = s + .07; this.haz.visible = this.f !== 'celda' && this.haz.material.uniforms.f.value > 0;
    if (this.ojo && this.f === 'fuera' && J.libre && J.estado !== 'caido') { const a = Math.atan2(-p.z, p.x), r = Math.hypot(p.x, p.z); if (Math.abs(ang(a, g)) < .10 && r > 12 && r < 42.9 && Math.abs(p.y - 12) < 2.5) { this.visto = (this.visto || 0) + dt; if (this.visto > .28 && !(this.cal > 0)) { this.cal = 9; t.son.tono(0, .9, 220, .10, 'square', 1.2, .01, 440); t.decir('El Ojo nos vio.', 1.8); t.peligro.alarma(p.x, p.z, 26); } } else this.visto = 0; this.cal = Math.max(0, (this.cal || 0) - dt); }
    for (const e of this.libres || []) { e.va += e.s_ * dt * .085; if (t.lleva(e, Math.cos(e.va) * 43.0, -Math.sin(e.va) * 43.0, dt, 'trota', 3.4)) e.v = 3; e.y = e.y > 15 ? 18 : 12; }
  }
  salir() { const { t } = this; this.cine?.fin(); this.motor?.fin(); this.haz.removeFromParent(); this.haz.geometry.dispose(); this.haz.material.dispose(); t.vida.muda = false; aire.uAbre.value = -1e4; t.peligro.limpia(); t.jug.dist = 3.3; t.camara = null; for (const e of [...t.vida.l]) if (e.rol === 'actor') t.saca(e); }
}
