// Quien te busca y quien te ataca: vista en cono, sospecha, persecucion, golpes, disparos y el camino de regreso si caes.
import * as THREE from 'three';
const ang = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
const lim = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const $ = s => document.querySelector(s);
const az = (a, b) => a + Math.random() * (b - a);
/** vida, dano, alcance del golpe, velocidad, vista (m, medio angulo), aviso antes de pegar, pausa entre golpes */
export const TIPOS = {
  celador: {
    vida: 1.7,
    dano: 0.24,
    da: 1.75,
    vel: 2.7,
    ve: 12,
    arco: 0.62,
    aviso: 0.75,
    pausa: 1.5,
    alto: 1.9,
    anda: 'lento',
    corre: 'caminar',
    nombre: 'Celador',
  },
  oficial: {
    vida: 1.0,
    dano: 0.11,
    da: 13,
    vel: 2.6,
    ve: 17,
    arco: 0.62,
    aviso: 0.8,
    pausa: 1.5,
    alto: 1.7,
    tiro: 0x5aa0ff,
    anda: 'caminar',
    corre: 'trota',
    nombre: 'Ciberpolicía',
  },
  cachorro: {
    vida: 0.75,
    dano: 0.16,
    da: 1.7,
    vel: 6.2,
    ve: 18,
    arco: 0.9,
    aviso: 0.42,
    pausa: 1.2,
    alto: 1.0,
    anda: 'caminar',
    corre: 'correr',
    salta: 1,
    nombre: 'La Camada',
  },
  rastreador: {
    vida: 0.3,
    dano: 0.08,
    da: 9,
    vel: 4.2,
    ve: 16,
    arco: 0.8,
    aviso: 0.7,
    pausa: 1.9,
    alto: 0,
    vuela: 1.75,
    tiro: 0xff5030,
    nombre: 'Rastreador',
  },
  titan: {
    vida: 5,
    dano: 0.4,
    da: 4.6,
    vel: 7,
    ve: 16,
    arco: 1.2,
    aviso: 0.9,
    pausa: 2.4,
    alto: 2.4,
    anda: 'caminar',
    corre: 'correr',
    nombre: 'Can titán',
    bestia: 1,
  },
  espira: {
    vida: 0.9,
    dano: 0.2,
    da: 2.3,
    vel: 3,
    ve: 9,
    arco: 3,
    aviso: 0.6,
    pausa: 1.5,
    alto: 1,
    anda: 'caminar',
    corre: 'caminar',
    nombre: 'Kirk salvaje',
    bestia: 1,
  },
  // escudo: de frente nada le hace dano. onda: golpea el piso, se esquiva saltando. mira: apunta con un rayo antes de tirar. roba: se lleva tu agua.
  muro: {
    vida: 1.5,
    dano: 0.18,
    da: 1.95,
    vel: 2.5,
    ve: 13,
    arco: 0.7,
    aviso: 0.7,
    pausa: 1.5,
    alto: 1.8,
    anda: 'lento',
    corre: 'caminar',
    escudo: 1,
    nombre: 'Muro',
  },
  garza: {
    vida: 0.6,
    dano: 0.3,
    da: 34,
    vel: 2.6,
    ve: 38,
    arco: 0.5,
    aviso: 1.7,
    pausa: 2.6,
    alto: 1.75,
    tiro: 0xff5a30,
    bala: 48,
    mira: 1,
    anda: 'caminar',
    corre: 'trota',
    nombre: 'Garza',
  },
  yunque: {
    vida: 2.6,
    dano: 0.34,
    da: 3.1,
    vel: 2.3,
    ve: 12,
    arco: 0.7,
    aviso: 1.05,
    pausa: 2.1,
    alto: 1.8,
    onda: 4.2,
    anda: 'lento',
    corre: 'caminar',
    nombre: 'Yunque',
  },
  garrapata: {
    vida: 0.16,
    dano: 0.05,
    da: 1.6,
    vel: 5.4,
    ve: 13,
    arco: 1.6,
    aviso: 0.45,
    pausa: 1.3,
    alto: 0.5,
    salta: 1,
    roba: 0.09,
    anda: 'caminar',
    corre: 'correr',
    nombre: 'Garrapata',
  },
  madre: {
    vida: 5,
    dano: 0.34,
    da: 4.4,
    vel: 7,
    ve: 34,
    arco: 2.4,
    aviso: 0.85,
    pausa: 1.7,
    alto: 2.9,
    salta: 1,
    r: 1.5,
    esc: 2.1,
    anda: 'caminar',
    corre: 'correr',
    jefe: 'La Madre de la Camada',
    cria: 'cachorro',
    nombre: 'La Madre',
  },
  regulador: {
    vida: 6,
    dano: 0.15,
    da: 26,
    vel: 4.2,
    ve: 42,
    arco: 3.2,
    aviso: 1.0,
    pausa: 1.6,
    alto: 0,
    vuela: 3.4,
    r: 1.2,
    esc: 1.35,
    tiro: 0xff5030,
    abanico: 5,
    jefe: 'El Regulador',
    cria: 'garrapata',
    nombre: 'El Regulador',
  },
};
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
    const J = this.jug;
    J.al.impacto = (n, al, f) => this.#golpe(n, al, f);
    J.al.enemigo = r => this.cerca(r);
    J.al.sorprende = () => this.#descuido();
    J.al.dispara = () => this.#tiro();
    J.al.piedra = () => {
      const f = V(Math.sin(J.giro), 0, Math.cos(J.giro));
      const m = new THREE.Mesh(
        this.geo,
        (this.mPiedra ||= new THREE.MeshStandardMaterial({ color: 0x8a7f70, roughness: 1 })),
      );
      m.position.copy(J.pos).addScaledVector(f, 0.5);
      m.position.y += 1.6;
      this.#en(m);
      this.balas.push({ m, t: 3, piedra: f.multiplyScalar(11).setY(4.6 + J.pit * 8) });
    };
    J.al.justo = () => {
      this.son.cuerpo('justo');
      const e = this.cerca(3.2);
      if (e) {
        this.aturde(e, 1.9);
      }
      this.lento = 0.35;
    };
    J.al.cae = () => {
      this.son.cuerpo('apaga');
      this.caida = 0;
    };
  }
  /** Pone un enemigo. o: { ruta: [[x,z]...], y, quieto, sordo, vida, alMorir, grapas } */
  pon(k, x, y, z, yaw = 0, o = {}) {
    const T = TIPOS[k];
    const e = this.vida.actor(k, x, T.vuela ? y + T.vuela : y, z, yaw, {
      r: k === 'rastreador' ? 0 : k === 'titan' ? 1.6 : T.r || 0.5,
      vuela: !!T.vuela,
      ...(T.esc ? { esc: T.esc } : {}),
      ...(o.ex || {}),
    });
    const q = {
      k,
      T,
      e,
      hp: T.vida * (o.vida || 1),
      al: 0,
      est: o.ruta ? 'ronda' : 'guardia',
      i: 0,
      t: 0,
      pa: az(0, 1),
      y0: y,
      casa: [x, z, yaw],
      ...o,
    };
    q.hp *= 0.8 + 0.2 * this.nivel;
    q.hp0 = q.hp;
    this.l.push(q);
    return q;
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
    const p = this.jug.pos;
    const J = this.jug;
    let m = null;
    let md = r;
    for (const q of this.l) {
      if (q.est === 'fuera') {
        continue;
      }
      const x = q.e.x - p.x;
      const z = q.e.z - p.z;
      const d = Math.hypot(x, z);
      if (d > md || Math.abs(q.e.y - p.y) > 3 || Math.abs(ang(J.giro, Math.atan2(x, z))) > 1.7) {
        continue;
      }
      md = d;
      m = q.e;
    }
    return m;
  }
  /** Linea libre entre dos puntos. */
  libre(a, b) {
    const w = this.mundo;
    const d = a.distanceTo(b);
    const p = V();
    for (let s = 0.5; s < d - 0.4; s += 0.45) {
      if (!w.libre(p.copy(a).lerp(b, s / d))) {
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
        this.#ve(q);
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
    const q = this.l.find(o => o === q0 || o.e === q0);
    if (!q || q.est === 'fuera') {
      return;
    }
    q.est = 'aturdido';
    q.t = s;
    q.e.luz = 0.15;
  }
  #ve(q) {
    if (!this.persiguen.length) {
      this.son.tono?.(0, 0.5, 392, 0.05, 'square', 0.8, 0.003, 784);
      this.son.habla('robot');
      this.alVer?.(q);
    }
    q.est = 'persigue';
    q.t = 0;
    q.visto = 0;
    const p = this.jug.pos;
    q.vio = [p.x, p.z];
  }
  dana(q, f, x, z) {
    if (q.est === 'fuera') {
      return;
    }
    if (
      q.T.escudo &&
      q.est !== 'aturdido' &&
      !(q.est === 'ataca' && q.t > q.T.aviso) &&
      Math.abs(ang(q.e.yaw, Math.atan2(-x, -z))) < 1.05
    ) {
      this.son.tono?.(0, 0.5, 1240, 0.07, 'triangle', 0.6, 0.002, 900);
      this.son.ruido?.(0, 0.08, 3000, 0.8, 0.2, 'bandpass', 0.3, 900);
      q.al = 1;
      if (!['persigue', 'ataca'].includes(q.est)) {
        this.#ve(q);
      }
      if ((q.rompe = (q.rompe || 0) + f) > 1.15) {
        q.rompe = 0;
        this.aturde(q, 2.8);
        this.#chispas(q);
      } else if (!this.avisoMuro) {
        this.avisoMuro = true;
        this.ui.voz('De frente no le hago nada. Tengo que rodearlo o cansarle el escudo.');
        this.tv = 4;
      }
      return;
    }
    q.hp -= f;
    if (q.T.jefe && q.hp > 0) {
      const c = q.hp / q.hp0;
      const n = c < 0.33 ? 2 : c < 0.66 ? 1 : 0;
      if (n > (q.fase || 0)) {
        q.fase = n;
        this.#llama(q, n + 1);
      }
    }
    q.al = 1;
    q.gol = 0.28;
    q.gx = x;
    q.gz = z;
    q.gf = Math.min(5, 2 + f * 7) / (q.T.vida > 1.5 ? 2 : 1);
    this.#chispas(q);
    if (q.hp <= 0) {
      q.est = 'fuera';
      q.t = 0;
      q.e.luz = 0;
      q.e.r = 0;
      this.son.cuerpo('apaga');
      this.#suelta(q);
      q.alMorir?.(q);
      return;
    }
    if (q.est !== 'aturdido') {
      if (!['persigue', 'ataca'].includes(q.est)) {
        this.#ve(q);
      }
      if (q.est === 'ataca' && f > 0.3 && !q.T.jefe && !q.T.onda) {
        q.est = 'persigue';
        q.t = 0;
        q.pa = 0.5;
      }
    }
  }
  /** Un jefe herido pide ayuda. */
  #llama(q, n) {
    this.son.habla('robot');
    this.son.tono?.(0, 1.1, 190, 0.12, 'sawtooth', 0.6, 0.02, 520);
    this.jug.sacude = 0.08;
    q.est = 'persigue';
    q.t = 0;
    q.pa = 1.4;
    for (let i = 0; i < n; i++) {
      const a = q.e.yaw + 2 + i * 1.6;
      const p = V(q.e.x + Math.sin(a) * 4, this.jug.pos.y, q.e.z + Math.cos(a) * 4);
      this.mundo.resolver(p, 0.6);
      const y = this.mundo.altura(p.x, p.z, this.jug.pos.y + 1.5);
      if (Math.abs(y - this.jug.pos.y) > 3) {
        continue;
      }
      const c = this.pon(q.T.cria, p.x, y, p.z, 0, { deJefe: q });
      c.al = 1;
      c.est = 'persigue';
      c.vio = [this.jug.pos.x, this.jug.pos.z];
    }
  }
  #golpe(n, al, f) {
    const p = this.jug.pos;
    const J = this.jug;
    let r = 0;
    for (const q of [...this.l]) {
      if (q.est === 'fuera') {
        continue;
      }
      const x = q.e.x - p.x;
      const z = q.e.z - p.z;
      const d = Math.hypot(x, z);
      const R = al + (q.k === 'titan' ? 1.6 : (q.T.r || 0) + 0.45);
      if (
        d > R ||
        Math.abs(q.e.y - (q.T.vuela || 0) - p.y) > 1.6 ||
        Math.abs(ang(J.giro, Math.atan2(x, z))) > 1.0
      ) {
        continue;
      }
      this.dana(q, f * (J.fuerza || 1) * (q.est === 'aturdido' ? 1.8 : 1), x / (d || 1), z / (d || 1));
      r++;
      if (n !== 'patada2') {
        break;
      }
    }
    if (n !== 'silencioso') {
      this.ruido(p.x, p.z, r ? 11 : 5);
    }
    return r;
  }
  #descuido() {
    const p = this.jug.pos;
    for (const q of this.l) {
      if (!['fuera', 'persigue', 'ataca'].includes(q.est) && !q.T.bestia && !q.T.jefe) {
        const x = q.e.x - p.x;
        const z = q.e.z - p.z;
        const d = Math.hypot(x, z);
        if (d < 1.9 && Math.abs(q.e.y - p.y) < 1.4 && Math.abs(ang(q.e.yaw, Math.atan2(-x, -z))) > 1.15) {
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
    const J = this.jug;
    const c = this.cam;
    const d = V(0, 0, -1).applyQuaternion(c.quaternion);
    const o = J.rob.huesos.munecaD.getWorldPosition(V());
    let L = 45;
    let m = null;
    const a = c.position.clone().addScaledVector(d, Math.max(0, J.dl || 0));
    for (let s = 0.5; s < 45; s += 0.5) {
      if (!this.mundo.libre(V().copy(a).addScaledVector(d, s))) {
        L = s;
        break;
      }
    }
    for (const q of this.l) {
      if (q.est === 'fuera') {
        continue;
      }
      const t = V(q.e.x, q.e.y + (q.T.vuela ? 0 : q.T.alto * 0.62), q.e.z).sub(a);
      const s = t.dot(d);
      if (s < 0 || s > L) {
        continue;
      }
      if (t.addScaledVector(d, -s).length() < (q.k === 'titan' ? 1.7 : q.T.r || 0.5)) {
        L = s;
        m = q;
      }
    }
    const f = a.addScaledVector(d, L);
    this.#rayo(o, f, 0x8cc4ff);
    this.son.cuerpo('disparo');
    if (m) {
      this.dana(m, 0.42, d.x, d.z);
    }
    this.ruido(J.pos.x, J.pos.z, 26);
  }
  #bala(q, o, d, vel) {
    const m = new THREE.Mesh(
      this.geo,
      new THREE.MeshBasicMaterial({ color: new THREE.Color(q.T.tiro).multiplyScalar(7) }),
    );
    m.position.copy(o);
    m.scale.set(0.9, 0.9, vel > 30 ? 9 : 2.4);
    m.lookAt(o.clone().add(d));
    this.#en(m);
    this.balas.push({ m, t: 3.4, d, q, vel });
  }
  #onda(e, R) {
    const m = new THREE.Mesh(
      (this.gOnda ||= new THREE.RingGeometry(0.86, 1, 56).rotateX(-Math.PI / 2)),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(4, 2, 0.5),
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    );
    m.position.set(e.x, e.y + 0.08, e.z);
    this.#en(m);
    this.balas.push({ m, t: 0.45, onda: R });
  }
  #rayo(a, b, c, vida = 0.12) {
    const m = new THREE.Mesh(
      this.cg,
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(c).multiplyScalar(6),
        transparent: true,
        depthWrite: false,
      }),
    );
    m.position.copy(a);
    m.lookAt(b);
    m.scale.z = a.distanceTo(b);
    this.#en(m);
    this.balas.push({ m, t: vida, rayo: 1 });
  }
  #en(m) {
    if (this.g.parent !== this.esc) {
      this.esc.add(this.g);
    }
    this.g.add(m);
  }
  #chispas(q) {
    const n = 9;
    const p = new Float32Array(n * 3);
    const v = [];
    for (let i = 0; i < n; i++) {
      p.set([q.e.x, q.e.y + (q.T.alto || 0.2) * 0.6, q.e.z], i * 3);
      v.push([az(-2.5, 2.5), az(0.5, 3.5), az(-2.5, 2.5)]);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    const m = new THREE.Points(
      g,
      new THREE.PointsMaterial({
        color: new THREE.Color(5, 2.4, 0.7),
        size: 0.045,
        transparent: true,
        depthWrite: false,
      }),
    );
    m.frustumCulled = false;
    this.#en(m);
    this.balas.push({ m, t: 0.5, v });
  }
  #suelta(q) {
    if (q.T.bestia) {
      return;
    }
    const n = q.suelta || (Math.random() < 0.55 ? 'grapas' : Math.random() < 0.5 ? 'agua' : 'chatarra');
    const c = { grapas: 0xd97a34, agua: 0x58c8e8, chatarra: 0xc9d0d4, pistola: 0x5aa0ff }[n];
    const m = new THREE.Mesh(
      this.geo,
      new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(2.2) }),
    );
    m.position.set(q.e.x, q.y0 + 0.35, q.e.z);
    m.position.y = this.mundo.altura(q.e.x, q.e.z, this.jug.pos.y + 1) + 0.3;
    m.scale.setScalar(1.5);
    this.#en(m);
    this.bot.push({ m, n, y: m.position.y });
  }
  #jefe() {
    const e = $('#jefe');
    if (!e) {
      return;
    }
    const q = this.l.find(
      o => o.T.jefe && o.est !== 'fuera' && ['persigue', 'ataca', 'aturdido'].includes(o.est),
    );
    if (q) {
      e.firstElementChild.textContent = q.T.jefe;
      e.lastElementChild.style.setProperty('--v', lim(q.hp / q.hp0).toFixed(3));
    }
    e.classList.toggle('ver', !!q);
  }
  #hud(v) {
    this.#jefe();
    const e = $('#alerta');
    if (!e) {
      return;
    }
    e.style.setProperty('--v', v.toFixed(2));
    e.classList.toggle('ver', v > 0.04);
    e.classList.toggle('rojo', v >= 1);
  }
  actualizar(dt) {
    const J = this.jug;
    const p = J.pos;
    if (!this.l.length && !this.balas.length && !this.bot.length && this.caida === undefined) {
      return;
    }
    let max = 0;
    const yo = V(p.x, p.y + (J.agachado || J.estado === 'desliza' ? 0.8 : 1.35), p.z);
    const activo = J.libre && J.estado !== 'caido';
    const ataca = this.persiguen.filter(q => q.est === 'ataca').length;
    for (const q of [...this.l]) {
      const { e, T } = q;
      const dx = p.x - e.x;
      const dz = p.z - e.z;
      const D = Math.hypot(dx, dz);
      const a = Math.atan2(dx, dz);
      const dy = Math.abs(p.y - e.y + (T.vuela || 0));
      q.t += q.est === 'aturdido' ? -dt : dt;
      q.pa -= dt;
      e.v ||= 0;
      if (q.gol > 0) {
        q.gol -= dt;
        e.x += q.gx * q.gf * dt * q.gol * 4;
        e.z += q.gz * q.gf * dt * q.gol * 4;
        e.lado = Math.sin(q.gol * 22) * 0.16;
        this.#suelo(q, dt);
      } else if (q.est !== 'fuera') {
        e.lado = (e.lado || 0) * Math.exp(-dt * 8);
      }
      if (q.est === 'fuera') {
        e.incl = lim(q.t * 3, 0, 1.45);
        if (T.vuela) {
          e.y = Math.max(this.mundo.altura(e.x, e.z, e.y) + 0.1, e.y - 5 * dt);
        }
        if (q.t > 9) {
          this.quita(q);
        }
        continue;
      }
      if (q.deJefe?.est === 'fuera') {
        q.hp = 0;
        q.est = 'fuera';
        q.t = 0;
        e.luz = 0;
        e.r = 0;
        continue;
      }
      if (q.est === 'aturdido') {
        e.incl = 0.3 + 0.04 * Math.sin(this.vida.t * 20);
        this.vida.clip(e, 'quieto', 0.2);
        if (q.t <= 0) {
          q.est = 'persigue';
          e.luz = 1;
          q.t = 0;
        }
        continue;
      }
      if (!T.bestia || q.est !== 'ataca') {
        e.incl = (e.incl || 0) * Math.exp(-dt * 8);
      }
      // vista
      if (q.piso && activo) {
        q.sin = 0;
        q.vio = [p.x, p.z];
        if (['guardia', 'duda'].includes(q.est)) {
          q.est = 'persigue';
          q.t = 0;
        }
      } // vuela pegado a un piso que se mueve: nunca pierde el rastro
      let v = false;
      if (
        activo &&
        D < T.ve * (J.agachado ? 0.62 : 1) * (q.est === 'persigue' ? 1.7 : 1) &&
        dy < 5 &&
        (Math.abs(ang(e.yaw, a)) < T.arco || (D < 1.5 && !J.agachado) || q.est === 'persigue')
      ) {
        v = this.libre(V(e.x, e.y + (T.vuela ? 0 : T.alto * 0.85), e.z), yo);
      }
      if (q.piso && D < 6) {
        v = true;
      }
      if (q.ciego) {
        v = false;
      }
      if (v) {
        q.vio = [p.x, p.z];
        q.sin = 0;
        q.al = Math.min(
          1,
          q.al + dt * (D < 3 ? 4 : 1.7 - D / T.ve) * (J.agachado ? 0.55 : 1) * (0.7 + 0.3 * this.nivel),
        );
      } else {
        q.sin = (q.sin || 0) + dt;
        if (!['persigue', 'ataca'].includes(q.est)) {
          q.al = Math.max(0, q.al - dt * 0.22);
        }
      }
      max = Math.max(max, q.al);
      if (q.al >= 1 && ['ronda', 'guardia', 'duda'].includes(q.est)) {
        this.#ve(q);
        if (!T.bestia) {
          for (const o of this.l) {
            if (
              o !== q &&
              Math.hypot(o.e.x - e.x, o.e.z - e.z) < 14 &&
              ['ronda', 'guardia'].includes(o.est)
            ) {
              o.est = 'duda';
              o.t = 0;
              o.vio = [p.x, p.z];
              o.al = 0.6;
            }
          }
        }
      } else if (q.al > 0.4 && ['ronda', 'guardia'].includes(q.est)) {
        q.est = 'duda';
        q.t = 0;
        this.son.tono?.(0, 0.16, 520, 0.03, 'square', 0.4, 0.003);
      }
      if (q.est === 'ronda') {
        const m = q.ruta[q.i];
        if (q.esp > 0) {
          q.esp -= dt;
          e.v = 0;
          this.vida.clip(e, 'quieto', 0.4);
          e.yaw += Math.sin(q.esp * 1.4) * dt * 0.5;
        } else if (this.#ir(q, m[0], m[1], dt, T.anda, 0.8)) {
          q.i = (q.i + 1) % q.ruta.length;
          q.esp = m[2] ?? 0.8;
        }
      } else if (q.est === 'guardia') {
        const d = Math.hypot(e.x - q.casa[0], e.z - q.casa[1]);
        if (d > 0.5) {
          this.#ir(q, q.casa[0], q.casa[1], dt, T.anda, 0.8);
        } else {
          e.yaw +=
            ang(e.yaw, q.casa[2] + Math.sin(this.vida.t * 0.5 + q.casa[0]) * 0.6) * (1 - Math.exp(-dt * 1.5));
          this.vida.clip(e, 'quieto', 0.4);
        }
      } else if (q.est === 'duda') {
        if (q.t < 0.9) {
          e.yaw += ang(e.yaw, Math.atan2(q.vio[0] - e.x, q.vio[1] - e.z)) * (1 - Math.exp(-dt * 4));
          this.vida.clip(e, 'quieto', 0.3);
          e.v = 0;
        } else if (q.t > 11 || (this.#ir(q, q.vio[0], q.vio[1], dt, T.anda, 1) && (q.t = Math.max(q.t, 7)))) {
          if (q.t > 10) {
            q.est = q.ruta ? 'ronda' : 'guardia';
            q.t = 0;
          } else {
            e.yaw += Math.sin(q.t * 2) * dt * 1.6;
          }
        }
      } else if (q.est === 'persigue') {
        e.luz = 1.7;
        if (q.sin > 6 || !activo) {
          q.est = activo ? 'duda' : 'guardia';
          q.t = 0;
          q.al = 0.6;
          e.luz = 1;
        } else if (D < T.da && v && dy < 2.2 && q.pa <= 0 && ataca < 2) {
          q.est = 'ataca';
          q.t = 0;
          q.dio = false;
          e.v = 0;
          this.son.tono?.(0, T.aviso, 300, 0.035, 'sawtooth', 0.3, 0.05, 700);
        } else if (T.tiro ? D > T.da * (T.vuela ? 0.32 : 0.6) || !v : D > T.da * 0.72) {
          this.#ir(
            q,
            q.vio[0] + (T.tiro ? Math.sin(q.casa[0] * 9) * (T.vuela ? 0.8 : 3) : 0),
            q.vio[1] + (T.tiro ? Math.cos(q.casa[0] * 9) * (T.vuela ? 0.8 : 3) : 0),
            dt,
            T.corre,
            1,
            T.vel * (0.85 + 0.15 * this.nivel),
          );
        } else {
          e.yaw += ang(e.yaw, a) * (1 - Math.exp(-dt * 6));
          this.vida.clip(e, 'quieto', 0.3);
        }
      } else if (q.est === 'ataca') {
        e.luz = 1 + 4 * lim(q.t / T.aviso) * (0.6 + 0.4 * Math.sin(q.t * 30));
        if (q.t < T.aviso * 0.85) {
          e.yaw += ang(e.yaw, a) * (1 - Math.exp(-dt * 7));
        }
        this.vida.clip(e, 'quieto', 0.15);
        if (!T.vuela) {
          e.incl =
            q.t < T.aviso
              ? -0.12 * lim(q.t / T.aviso)
              : 0.34 * Math.sin(lim((q.t - T.aviso) / 0.4) * Math.PI);
        }
        if (T.mira && q.t < T.aviso) {
          const o = V(e.x, e.y + 1.45, e.z);
          const f = q.t < T.aviso - 0.35 ? (q.fijo_ = yo.clone()) : q.fijo_ || yo;
          if ((q.tr = (q.tr || 0) - dt) <= 0) {
            q.tr = 0.05;
            this.#rayo(o, f, 0xff3010, 0.07);
          }
        }
        if (T.onda && q.t > T.aviso && !q.dio) {
          q.dio = true;
          e.luz = 1;
          J.sacude = 0.12 / (1 + D * 0.08);
          this.son.pega('patada2');
          this.son.tono?.(0, 0.5, 62, 0.3, 'sine', 0.3, 0.003, 34);
          this.#onda(e, T.onda);
          if (D < T.onda && dy < 0.5 && J.enTierra) {
            J.herir(T.dano * (0.7 + 0.3 * this.nivel), e.x, e.z, { rompe: true });
          }
        } else if (T.abanico && q.t > T.aviso && !q.dio) {
          q.dio = true;
          e.luz = 1;
          const o = V(e.x, e.y - 0.1, e.z);
          const b0 = yo.clone().sub(o).normalize();
          const n = T.abanico + (q.fase || 0) * 2;
          for (let i = 0; i < n; i++) {
            this.#bala(q, o, b0.clone().applyAxisAngle(V(0, 1, 0), (i - (n - 1) / 2) * 0.17), 11);
          }
          this.son.ruido?.(0, 0.3, 900, 0.9, 0.25, 'bandpass', 0.6, 300);
        } else if (q.t > T.aviso && !q.dio) {
          q.dio = true;
          e.luz = 1;
          if (T.mira) {
            const o = V(e.x, e.y + 1.45, e.z);
            this.#bala(q, o, (q.fijo_ || yo).clone().sub(o).normalize(), T.bala);
            this.son.ruido?.(0, 0.25, 2600, 0.9, 0.3 / (1 + D * 0.03), 'bandpass', 0.6, 300);
          } else if (T.tiro) {
            const o = V(e.x, e.y + (T.vuela ? -0.05 : 1.45), e.z);
            const d = V(
              p.x + ((Math.sin(J.giro) * J.v * D) / 17) * 0.5,
              p.y + 1.1,
              p.z + ((Math.cos(J.giro) * J.v * D) / 17) * 0.5,
            )
              .sub(o)
              .normalize();
            const m = new THREE.Mesh(
              this.geo,
              new THREE.MeshBasicMaterial({ color: new THREE.Color(T.tiro).multiplyScalar(7) }),
            );
            m.position.copy(o);
            m.scale.set(0.8, 0.8, 2.6);
            m.lookAt(o.clone().add(d));
            this.#en(m);
            this.balas.push({ m, t: 3, d, q });
            this.son.ruido?.(0, 0.14, 1700, 0.9, 0.2 / (1 + D * 0.1), 'bandpass', 0.6, 400);
          } else {
            if (T.salta) {
              e.x += (dx / D) * Math.min(1, D - 0.9);
              e.z += (dz / D) * Math.min(1, D - 0.9);
            }
            this.son.pega('punetazo');
            if (D < T.da + 0.35 && dy < 1.5 && Math.abs(ang(e.yaw, a)) < 0.8) {
              const r = J.herir(T.dano * (0.7 + 0.3 * this.nivel), e.x, e.z);
              if (r === 'justo') {
                continue;
              }
              if (T.roba && r === 'golpe') {
                J.agua = Math.max(0, J.agua - T.roba);
                this.son.cuerpo('agua');
              }
            }
          }
        }
        if (q.t > T.aviso + 0.55 && q.est === 'ataca') {
          q.est = 'persigue';
          q.t = 0;
          q.pa = (T.pausa * az(0.8, 1.3)) / this.nivel;
          e.luz = 1.7;
        }
      }
      if (q.piso && D > 2.6 && q.est !== 'aturdido') {
        const k = Math.min(D - 2.6, dt * 3.5);
        e.x += (dx / D) * k;
        e.z += (dz / D) * k;
      }
      if (T.vuela) {
        const y =
          (q.piso ? q.piso() : this.mundo.altura(e.x, e.z, p.y + 1)) +
          T.vuela +
          Math.sin(this.vida.t * 2 + q.casa[0]) * 0.12;
        e.y += (y - e.y) * (1 - Math.exp(-dt * 2.5));
      }
    }
    for (const b of [...this.balas]) {
      b.t -= dt;
      const m = b.m;
      if (b.v) {
        const P = m.geometry.attributes.position;
        const A = P.array;
        b.v.forEach((v, i) => {
          v[1] -= 9 * dt;
          for (let k = 0; k < 3; k++) {
            A[i * 3 + k] += v[k] * dt;
          }
        });
        P.needsUpdate = true;
        m.material.opacity = b.t * 2;
      } else if (b.piedra) {
        b.piedra.y -= 12 * dt;
        m.position.addScaledVector(b.piedra, dt);
        if (
          m.position.y < this.mundo.altura(m.position.x, m.position.z, m.position.y + 0.6) + 0.05 ||
          !this.mundo.libre(m.position)
        ) {
          b.t = 0;
          this.ruido(m.position.x, m.position.z, 15);
          this.son.tono?.(0, 0.12, 1500, 0.08, 'triangle', 0.5, 0.001, 700);
        }
      } else if (b.rayo) {
        m.material.opacity = b.t / 0.12;
      } else if (b.onda) {
        m.scale.setScalar(b.onda * (1 - b.t / 0.45) + 0.3);
        m.material.opacity = b.t / 0.45;
      } else {
        for (let n = Math.ceil(((b.vel || 17) * dt) / 0.6), i = 0; i < n && b.t > 0; i++) {
          m.position.addScaledVector(b.d, ((b.vel || 17) * dt) / n);
          if (activo && !b.mio && m.position.distanceTo(yo) < 0.62) {
            const r = J.herir(
              b.q.T.dano * (0.7 + 0.3 * this.nivel),
              m.position.x - b.d.x,
              m.position.z - b.d.z,
            );
            if (r === 'justo') {
              b.d.negate();
              b.mio = true;
              b.t = 2;
            } else if (r !== 'nada') {
              b.t = 0;
            }
          }
          if (b.mio) {
            for (const q of this.l) {
              if (q.est !== 'fuera' && m.position.distanceTo(V(q.e.x, q.e.y + q.T.alto * 0.6, q.e.z)) < 0.8) {
                this.dana(q, 0.6, b.d.x, b.d.z);
                b.t = 0;
              }
            }
          }
          if (!this.mundo.libre(m.position)) {
            b.t = 0;
          }
        }
      }
      if (b.t <= 0) {
        m.removeFromParent();
        if (!b.piedra) {
          m.material.dispose();
        }
        if (b.v) {
          m.geometry.dispose();
        }
        this.balas.splice(this.balas.indexOf(b), 1);
      }
    }
    for (const b of [...this.bot]) {
      b.m.position.y = b.y + Math.sin(this.vida.t * 3) * 0.05;
      if (Math.hypot(b.m.position.x - p.x, b.m.position.z - p.z) < 1.1 && Math.abs(b.y - p.y) < 1.5) {
        b.m.removeFromParent();
        b.m.material.dispose();
        this.bot.splice(this.bot.indexOf(b), 1);
        this.toma?.(b.n);
      }
    }
    const n = this.persiguen.length;
    J.peligro = n ? 3 : Math.max(0, (J.peligro || 0) - dt);
    this.son.peligro?.(n ? 1 : max > 0.3 ? 0.35 : 0);
    this.#hud(n ? 1 : max * 0.99);
    if (this.caida !== undefined) {
      this.caida += dt;
      const U = this.efe.mF.uniforms.negro;
      U.value = lim((this.caida - 0.9) / 1);
      if (this.caida > 2.6) {
        this.caida = undefined;
        U.value = 0;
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
          J.levantar(...(this.punto || []));
        }
      }
    }
  }
  #suelo(q, dt) {
    const { e, T } = q;
    const P = V(e.x, e.y - (T.vuela ? 0.6 : 0), e.z);
    this.mundo.resolver(P, Math.min(0.5, e.r || 0.3));
    e.x = P.x;
    e.z = P.z;
    if (!T.vuela) {
      const h = this.mundo.altura(e.x, e.z, e.y + 0.1);
      e.y += (h - e.y) * (1 - Math.exp(-dt * 12));
    }
  }
  #ir(q, x, z, dt, anim, k, vel) {
    const e = q.e;
    if (q.des > 0) {
      q.des -= dt;
      const a = Math.atan2(x - e.x, z - e.z) + q.dl;
      x = e.x + Math.sin(a) * 3;
      z = e.z + Math.cos(a) * 3;
    }
    const ax = e.x;
    const az_ = e.z;
    const r = this.vida.lleva(
      e,
      x,
      z,
      dt,
      e.s.clips[anim] ? anim : 'quieto',
      vel ?? (q.T.vuela ? 1.6 : undefined),
    );
    this.#suelo(q, 0);
    for (const o of this.l) {
      if (o !== q && o.est !== 'fuera') {
        const a = e.x - o.e.x;
        const b = e.z - o.e.z;
        const d = Math.hypot(a, b);
        const m = (e.r || 0.3) + (o.e.r || 0.3) + 0.25;
        if (d < m && d > 0.01) {
          e.x += (a / d) * (m - d) * 0.5;
          e.z += (b / d) * (m - d) * 0.5;
        }
      }
    }
    if (!r && Math.hypot(e.x - ax, e.z - az_) < e.v * dt * 0.35) {
      q.at = (q.at || 0) + dt;
      if (q.at > 0.4) {
        q.at = 0;
        q.des = 1;
        q.dl = (q.dl > 0 ? -1 : 1) * 1.1;
      }
    } else {
      q.at = 0;
    }
    return r;
  }
}
