// La Camada: la traicion de Kiwi (captura_cine.js) y el viaje viendo la casa hacerse chiquita.
import * as THREE from 'three';
import { Vehiculo } from '../trama.js';
import { aire } from '../cielo.js';
import { SURCOS } from './granja.js';
import { CineCamada } from './captura_cine.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const PISTA = [2, 30];
const ang = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));

export default class {
  constructor(t) {
    Object.assign(this, { t, f: 'cine', r: 0, camada: [], tierra: [] });
  }
  async entrar() {
    const { t } = this;
    await t.traer('libelula', 'cachorro', 'siembra', 'pelota');
    t.jug.agua = Math.max(t.jug.agua, 0.5);
    // el huerto queda recien cosechado: solo la tierra, lista para volver a sembrar
    for (const [x, z] of SURCOS) {
      const e = t.actor('siembra', x, undefined, z, 0, { anima: false, r: 0, sinMancha: true });
      e.clip = e.s.clips.crece;
      e.f = 1;
      this.tierra.push(e);
    }
    this.kiwi = t.vida.k;
    t.objetivo('');
    t.efe.mF.uniforms.negro.value = 1;
    t.fundir('blanco', 0, 0);
    this.cine = new CineCamada(t);
    this.guion();
  }
  async guion() {
    const { t } = this;
    await this.cine.lista;
    if (this.adios) {
      return;
    }
    if (t.soloCine) {
      t.soloCine();
      return;
    }
    t.efe.mF.uniforms.negro.value = 1;
    this.cine.fin();
    this.cine = null;
    t.calla();
    t.jug.mudar(t.mundo, ...PISTA, Math.PI);
    t.zona.cielo.poner(7.2);
    this.heli = t.actor('libelula', 2, this.suelo, 30, 0, { r: 0, sinMancha: true, vuela: true });
    this.motor = t.son.motor(41, 'sawtooth', 240);
    for (let i = 0; i < 2; i++) {
      this.camada.push(t.actor('cachorro', 2, this.suelo, 30, 0, { r: 0, vuela: true }));
    }
    this.#despega();
  }
  /** Espera a que se cumpla algo, revisando cada cuadro de juego. */
  hasta(f) {
    return new Promise(fin => {
      this.esp = { f, fin };
    });
  }
  get suelo() {
    return this.t.mundo.terreno(...PISTA);
  }
  #mundo(x, z) {
    const e = this.heli;
    const s = Math.sin(e.yaw);
    const c = Math.cos(e.yaw);
    return [e.x + x * c + z * s, e.z - x * s + z * c];
  }

  // ---------- el viaje: la casa se hace chiquita
  async #despega() {
    const { t } = this, J = t.jug, h = this.heli, k = this.kiwi; this.f = 'vuelo'; this.r = 0; this.viento = 1; h.x = PISTA[0]; h.z = PISTA[1]; h.y = this.suelo + .02; h.yaw = 0; t.clip(h, 'abierta_vuelo', .01);
    this.camada.forEach((e, i) => { e.vuela = true; e.r = 0; t.clip(e, 'quieto', .01); e.l = [i ? 1.02 : -1.02, 2.0]; }); this.v = new Vehiculo(t, h, { x: 1.35, z0: -3.45, z1: 3.3, y: 1.0, alto: 2.75 }, this.camada.map(e => [...e.l, .62])); this.v.sube(0, -1.1, Math.PI); J.agachado = true; J.pit = -.2; J.dist = 2.1; J.libre = true; J.agua = Math.min(J.agua, .35); J.humor = 'triste'; this.#carga();
    if (k) { k.x = 1.2; k.z = 14.5; k.y = t.mundo.terreno(1.2, 14.5); k.yaw = 0; k.orden = e => { t.clip(e, 'sentado', .2); e.v = 0; e.yaw = Math.atan2(h.x - e.x, h.z - e.z); }; }
    this.ruta = new THREE.CatmullRomCurve3([V(2, h.y, 30), V(2, h.y + 5, 30.5), V(2, h.y + 10, 38), V(1, h.y + 18, 66), V(-4, h.y + 30, 130), V(-16, h.y + 42, 235), V(-34, h.y + 56, 370), V(-55, h.y + 76, 540)], false, 'centripetal');
    this.motor.tono(41); this.motor.nivel(.10); t.fundir('negro', 0, 2.6); t.en(1.5, () => { J.rob.sentir('sorpresa'); }); t.en(3, () => { J.agachado = false; J.humor = 'triste'; }); const di = (s, x, d) => t.en(s, () => this.f === 'vuelo' && t.decir(x, d)); di(3.4, 'Mi casa.', 2.4); di(10, 'Ahí sigue. Sentado. Mirándome.', 4); di(19, 'Le enseñé a atrapar la pelota.', 3.2); di(27, 'Él me enseñó a dormir.', 3.2); di(37, 'Desde aquí todo cabe en una mano.', 3.6); await this.hasta(() => this.r > 48); await t.fundir('blanco', 1, 4.2); this.f = 'fin'; t.siguiente('prision');
  }
  #carga() { const h = this.heli; for (const e of this.camada) { [e.x, e.z] = this.#mundo(...e.l); e.y = h.y + 1.02; e.yaw = h.yaw + Math.PI; } }
  saltar() {
    const { t, r } = this;
    if (this.cine) {
      this.cine.saltar();
    } else if (this.f === 'vuelo' && r > 3 && r < 46) {
      t.calla();
      t.relojes = t.relojes.filter(q => q.s < 0.1);
      this.r = 46;
      t.jug.agachado = false;
    }
  }
  actualizar(dt) {
    if (this.cine) {
      this.cine.actualizar(dt);
      return;
    }
    this.r += dt;
    if (this.esp?.f()) {
      const e = this.esp;
      this.esp = null;
      e.fin();
    }
    if (this.f !== 'vuelo' && this.f !== 'fin') {
      return;
    }
    const h = this.heli;
    const u = Math.min(1, this.r / 56);
    const a = this.ruta.getPointAt(Math.min(1, u ** 2.05));
    const v = this.ruta.getTangentAt(Math.min(1, u ** 2.05 + 0.001));
    h.x = a.x;
    h.y = a.y;
    h.z = a.z;
    h.yaw += ang(h.yaw, Math.atan2(v.x, Math.max(0.4, v.z))) * (1 - Math.exp(-dt * 0.8));
    this.v.arrastra();
    this.#carga();
    this.t.jug.sacude = Math.max(this.t.jug.sacude, 0.006);
  }
  salir() {
    const { t } = this;
    this.adios = true;
    this.esp = null;
    this.cine?.fin();
    this.cine = null;
    this.motor?.fin();
    aire.uViento.value = 1;
    t.camara = null;
    t.vida.muda = false;
    Object.assign(t.jug, { humor: undefined, agachado: false, dist: 3.3 });
    if (this.kiwi) {
      this.kiwi.orden = null;
      this.kiwi.mudo = false;
    }
    for (const e of [...this.camada, ...this.tierra, this.heli]) {
      if (e) {
        t.saca(e);
      }
    }
  }
}
