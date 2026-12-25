// Quien te busca y quien te ataca: vista en cono, sospecha, persecucion, golpes, disparos y el camino de regreso si caes.
import { TIPOS } from './enemigos.js';
import * as THREE from 'three';
import { ang, lim, V, az } from './peligro_comun.js';
import { ponEnMundo, sacaChispas, revienta, sueltaPremio, dibujaRayo, mueveProyectiles } from './peligro_efectos.js';
import { descubre, llamaCrias, piensa } from './peligro_mente.js';
const $ = s => document.querySelector(s);

export class Peligro {
  constructor(d) {
    Object.defineProperties(this, Object.getOwnPropertyDescriptors(d));
    this.l = [];
    this.balas = [];
    this.g = new THREE.Group();
    this.geo = new THREE.SphereGeometry(0.07, 10, 8);
    this.cg = new THREE.CylinderGeometry(0.012, 0.012, 1, 5).translate(0, 0.5, 0).rotateX(Math.PI / 2);
    this.bot = [];
    this.nivel = 1;
    const jugador = this.jug;
    jugador.al.impacto = (n, al, f) => this.#golpe(n, al, f);
    jugador.al.enemigo = r => this.cerca(r);
    jugador.al.sorprende = () => this.#descuido();
    jugador.al.dispara = () => this.#tiro();
    jugador.al.piedra = () => {
      const f = V(Math.sin(jugador.giro), 0, Math.cos(jugador.giro));
      const malla = new THREE.Mesh(
        this.geo,
        (this.mPiedra ||= new THREE.MeshStandardMaterial({ color: 0x8a7f70, roughness: 1 })),
      );
      malla.position.copy(jugador.pos).addScaledVector(f, 0.5);
      malla.position.y += 1.6;
      ponEnMundo(this, malla);
      this.balas.push({ m: malla, t: 3, piedra: f.multiplyScalar(11).setY(4.6 + jugador.pit * 8) });
    };
    jugador.al.justo = () => {
      this.son.cuerpo('justo');
      const e = this.cerca(3.2);
      if (e) {
        this.aturde(e, 1.9);
      }
      this.lento = 0.35;
    };
    jugador.al.cae = () => {
      this.son.cuerpo('apaga');
      this.caida = 0;
    };
  }
  /** Pone un enemigo. o: { ruta: [[x,z]...], y, quieto, sordo, vida, alMorir, grapas } */
  pon(tipo, x, y, z, yaw = 0, extra = {}) {
    const ficha = TIPOS[tipo];
    const ser = this.vida.actor(tipo, x, ficha.vuela ? y + ficha.vuela : y, z, yaw, {
      r: tipo === 'rastreador' ? 0 : tipo === 'titan' ? 1.6 : ficha.r || 0.5,
      vuela: !!ficha.vuela,
      ...(ficha.esc ? { esc: ficha.esc } : {}),
      ...(extra.ex || {}),
    });
    const enemigo = {
      k: tipo,
      T: ficha,
      e: ser,
      hp: ficha.vida * (extra.vida || 1),
      al: 0,
      est: extra.ruta ? 'ronda' : 'guardia',
      i: 0,
      t: 0,
      pa: az(0, 1),
      y0: y,
      casa: [x, z, yaw],
      ...extra,
    };
    enemigo.hp *= 0.8 + 0.2 * this.nivel;
    enemigo.hp0 = enemigo.hp;
    this.l.push(enemigo);
    return enemigo;
  }
  quita(q) {
    this.vida.saca(q.e);
    const i = this.l.indexOf(q);
    if (i >= 0) {
      this.l.splice(i, 1);
    }
  }
  limpia() {
    for (const q of this.l) {
      this.vida.saca(q.e);
    }
    this.l = [];
    for (const b of this.balas) {
      b.m.removeFromParent();
    }
    this.balas = [];
    for (const b of this.bot) {
      b.m.removeFromParent();
    }
    this.bot = [];
    this.g.removeFromParent();
    this.caida = undefined;
    this.jug.peligro = 0;
    this.alCaer = null;
    this.#hud(0);
  }
  get vivos() {
    return this.l.filter(q => q.est !== 'fuera');
  }
  get persiguen() {
    return this.l.filter(q => ['persigue', 'ataca'].includes(q.est));
  }
  cerca(r) {
    const posJug = this.jug.pos;
    const jugador = this.jug;
    let mejor = null;
    let mejorDistancia = r;
    for (const q of this.l) {
      if (q.est === 'fuera') {
        continue;
      }
      const dx = q.e.x - posJug.x;
      const dz = q.e.z - posJug.z;
      const distancia = Math.hypot(dx, dz);
      if (
        distancia > mejorDistancia ||
        Math.abs(q.e.y - posJug.y) > 3 ||
        Math.abs(ang(jugador.giro, Math.atan2(dx, dz))) > 1.7
      ) {
        continue;
      }
      mejorDistancia = distancia;
      mejor = q.e;
    }
    return mejor;
  }
  /** Linea libre entre dos puntos. */
  libre(a, b) {
    const mundo = this.mundo;
    const distancia = a.distanceTo(b);
    const punto = V();
    for (let s = 0.5; s < distancia - 0.4; s += 0.45) {
      if (!mundo.libre(punto.copy(a).lerp(b, s / distancia))) {
        return false;
      }
    }
    return true;
  }
  alarma(x, z, r = 30) {
    for (const q of this.l) {
      if (
        !['fuera', 'aturdido'].includes(q.est) &&
        Math.hypot(q.e.x - x, q.e.z - z) < r &&
        Math.abs(q.e.y - this.jug.pos.y) < 5
      ) {
        q.al = 1;
        descubre(this, q);
      }
    }
  }
  ruido(x, z, r) {
    for (const q of this.l) {
      if (
        ['ronda', 'guardia', 'duda'].includes(q.est) &&
        !q.sordo &&
        Math.hypot(q.e.x - x, q.e.z - z) < r &&
        Math.abs(q.e.y - this.jug.pos.y) < 4
      ) {
        q.est = 'duda';
        q.t = 0;
        q.vio = [x, z];
        q.al = Math.max(q.al, 0.35);
      }
    }
  }
  aturde(q0, s) {
    const enemigo = this.l.find(o => o === q0 || o.e === q0);
    if (!enemigo || enemigo.est === 'fuera') {
      return;
    }
    enemigo.est = 'aturdido';
    enemigo.t = s;
    enemigo.e.luz = 0.15;
  }

  dana(enemigo, fuerza, x, z) {
    if (enemigo.est === 'fuera') {
      return;
    }
    if (
      enemigo.T.escudo &&
      enemigo.est !== 'aturdido' &&
      !(enemigo.est === 'ataca' && enemigo.t > enemigo.T.aviso) &&
      Math.abs(ang(enemigo.e.yaw, Math.atan2(-x, -z))) < 1.05
    ) {
      this.son.tono?.(0, 0.5, 1240, 0.07, 'triangle', 0.6, 0.002, 900);
      this.son.ruido?.(0, 0.08, 3000, 0.8, 0.2, 'bandpass', 0.3, 900);
      enemigo.al = 1;
      sacaChispas(this, enemigo, 'chispas', 0.7);
      if (!['persigue', 'ataca'].includes(enemigo.est)) {
        descubre(this, enemigo);
      }
      if ((enemigo.rompe = (enemigo.rompe || 0) + fuerza) > 1.15) {
        enemigo.rompe = 0;
        this.aturde(enemigo, 2.8);
        sacaChispas(this, enemigo, 'chispas');
      } else if (!this.avisoMuro) {
        this.avisoMuro = true;
        this.ui.voz('De frente no le hago nada. Tengo que rodearlo o cansarle el escudo.');
        this.tv = 4;
      }
      return;
    }
    enemigo.hp -= fuerza;
    if (enemigo.T.jefe && enemigo.hp > 0) {
      const resta = enemigo.hp / enemigo.hp0;
      const grietas = resta < 0.33 ? 2 : resta < 0.66 ? 1 : 0;
      if (grietas > (enemigo.fase || 0)) {
        enemigo.fase = grietas;
        llamaCrias(this, enemigo, grietas + 1);
      }
    }
    enemigo.al = 1;
    enemigo.gol = 0.28;
    enemigo.gx = x;
    enemigo.gz = z;
    enemigo.gf = Math.min(5, 2 + fuerza * 7) / (enemigo.T.vida > 1.5 ? 2 : 1);
    sacaChispas(this, enemigo);
    if (enemigo.hp <= 0) {
      enemigo.est = 'fuera';
      enemigo.t = 0;
      enemigo.e.luz = 0;
      enemigo.e.r = 0;
      this.son.cuerpo('apaga');
      revienta(this, enemigo, x, z, fuerza);
      sueltaPremio(this, enemigo);
      enemigo.alMorir?.(enemigo);
      return;
    }
    if (enemigo.est !== 'aturdido') {
      if (!['persigue', 'ataca'].includes(enemigo.est)) {
        descubre(this, enemigo);
      }
      if (enemigo.est === 'ataca' && fuerza > 0.3 && !enemigo.T.jefe && !enemigo.T.onda) {
        enemigo.est = 'persigue';
        enemigo.t = 0;
        enemigo.pa = 0.5;
      }
    }
  }

  #golpe(n, al, f) {
    const posJug = this.jug.pos;
    const jugador = this.jug;
    let dados = 0;
    for (const q of [...this.l]) {
      if (q.est === 'fuera') {
        continue;
      }
      const dx = q.e.x - posJug.x;
      const dz = q.e.z - posJug.z;
      const distancia = Math.hypot(dx, dz);
      const alcance = al + (q.k === 'titan' ? 1.6 : (q.T.r || 0) + 0.45);
      if (
        distancia > alcance ||
        Math.abs(q.e.y - (q.T.vuela || 0) - posJug.y) > 1.6 ||
        Math.abs(ang(jugador.giro, Math.atan2(dx, dz))) > 1.0
      ) {
        continue;
      }
      this.dana(
        q,
        f * (jugador.fuerza || 1) * (q.est === 'aturdido' ? 1.8 : 1),
        dx / (distancia || 1),
        dz / (distancia || 1),
      );
      dados++;
      if (n !== 'patada2') {
        break;
      }
    }
    if (n !== 'silencioso') {
      this.ruido(posJug.x, posJug.z, dados ? 11 : 5);
    }
    return dados;
  }
  #descuido() {
    const posJug = this.jug.pos;
    for (const q of this.l) {
      if (!['fuera', 'persigue', 'ataca'].includes(q.est) && !q.T.bestia && !q.T.jefe) {
        const dx = q.e.x - posJug.x;
        const dz = q.e.z - posJug.z;
        const distancia = Math.hypot(dx, dz);
        if (
          distancia < 1.9 &&
          Math.abs(q.e.y - posJug.y) < 1.4 &&
          Math.abs(ang(q.e.yaw, Math.atan2(-dx, -dz))) > 1.15
        ) {
          return q.e;
        }
      }
    }
    return null;
  }
  get sigilo() {
    return this.jug.agachado && !!this.#descuido();
  }
  #tiro() {
    const jugador = this.jug;
    const camara = this.cam;
    const direccion = V(0, 0, -1).applyQuaternion(camara.quaternion);
    const mano = jugador.rob.huesos.munecaD.getWorldPosition(V());
    let alcance = 45;
    let mejor = null;
    const origen = camara.position.clone().addScaledVector(direccion, Math.max(0, jugador.dl || 0));
    for (let avance = 0.5; avance < 45; avance += 0.5) {
      if (!this.mundo.libre(V().copy(origen).addScaledVector(direccion, avance))) {
        alcance = avance;
        break;
      }
    }
    for (const q of this.l) {
      if (q.est === 'fuera') {
        continue;
      }
      const hacia = V(q.e.x, q.e.y + (q.T.vuela ? 0 : q.T.alto * 0.62), q.e.z).sub(origen);
      const avance = hacia.dot(direccion);
      if (avance < 0 || avance > alcance) {
        continue;
      }
      if (hacia.addScaledVector(direccion, -avance).length() < (q.k === 'titan' ? 1.7 : q.T.r || 0.5)) {
        alcance = avance;
        mejor = q;
      }
    }
    const fin = origen.addScaledVector(direccion, alcance);
    dibujaRayo(this, mano, fin, 0x8cc4ff);
    this.son.cuerpo('disparo');
    if (mejor) {
      this.dana(mejor, 0.42, direccion.x, direccion.z);
    }
    this.ruido(jugador.pos.x, jugador.pos.z, 26);
  }

  #jefe() {
    const nodo = $('#jefe');
    if (!nodo) {
      return;
    }
    const jefe = this.l.find(
      o => o.T.jefe && o.est !== 'fuera' && ['persigue', 'ataca', 'aturdido'].includes(o.est),
    );
    if (jefe) {
      nodo.firstElementChild.textContent = jefe.T.jefe;
      nodo.lastElementChild.style.setProperty('--v', lim(jefe.hp / jefe.hp0).toFixed(3));
    }
    nodo.classList.toggle('ver', !!jefe);
  }
  #hud(v) {
    this.#jefe();
    const nodo = $('#alerta');
    if (!nodo) {
      return;
    }
    nodo.style.setProperty('--v', v.toFixed(2));
    nodo.classList.toggle('ver', v > 0.04);
    nodo.classList.toggle('rojo', v >= 1);
  }
  actualizar(dt) {
    const jugador = this.jug;
    const posJug = jugador.pos;
    if (!this.l.length && !this.balas.length && !this.bot.length && this.caida === undefined) {
      return;
    }
    const pecho = V(
      posJug.x,
      posJug.y + (jugador.agachado || jugador.estado === 'desliza' ? 0.8 : 1.35),
      posJug.z,
    );
    const activo = jugador.libre && jugador.estado !== 'caido';
    const atacan = this.persiguen.filter(q => q.est === 'ataca').length;
    const cuadro = { dt, jugador, posJug, pecho, activo, atacan, alerta: 0 };
    for (const q of [...this.l]) {
      piensa(this, q, cuadro);
    }
    mueveProyectiles(this, cuadro);
    this.#premios(posJug);
    const cuantos = this.persiguen.length;
    jugador.peligro = cuantos ? 3 : Math.max(0, (jugador.peligro || 0) - dt);
    this.son.peligro?.(cuantos ? 1 : cuadro.alerta > 0.3 ? 0.35 : 0);
    this.#hud(cuantos ? 1 : cuadro.alerta * 0.99);
    if (this.caida !== undefined) {
      this.#revive(dt);
    }
  }

  /** Lo que sueltan los enemigos se recoge al pasar. */
  #premios(posJug) {
    for (const b of [...this.bot]) {
      b.m.position.y = b.y + Math.sin(this.vida.t * 3) * 0.05;
      if (
        Math.hypot(b.m.position.x - posJug.x, b.m.position.z - posJug.z) < 1.1 &&
        Math.abs(b.y - posJug.y) < 1.5
      ) {
        b.m.removeFromParent();
        b.m.material.dispose();
        this.bot.splice(this.bot.indexOf(b), 1);
        this.toma?.(b.n);
      }
    }
  }
  /** El jugador cayo: se oscurece, todos vuelven a su lugar y despierta. */
  #revive(dt) {
    const jugador = this.jug;
    this.caida += dt;
    const negro = this.efe.mF.uniforms.negro;
    negro.value = lim((this.caida - 0.9) / 1);
    if (this.caida > 2.6) {
      this.caida = undefined;
      negro.value = 0;
      for (const b of this.balas) {
        b.m.removeFromParent();
      }
      this.balas = [];
      for (const q of this.l) {
        if (q.est !== 'fuera') {
          q.est = q.ruta ? 'ronda' : 'guardia';
          q.al = 0;
          q.t = 0;
          q.e.luz = 1;
          q.hp = Math.max(q.hp, q.T.vida * 0.5);
          [q.e.x, q.e.z] = q.casa;
          q.e.y = q.y0 + (q.T.vuela || 0);
        }
      }
      if (this.alCaer) {
        this.alCaer();
      } else {
        jugador.levantar(...(this.punto || []));
      }
    }
  }
}
