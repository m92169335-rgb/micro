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
      this.#en(malla);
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
    const enemigo = this.l.find(o => o === q0 || o.e === q0);
    if (!enemigo || enemigo.est === 'fuera') {
      return;
    }
    enemigo.est = 'aturdido';
    enemigo.t = s;
    enemigo.e.luz = 0.15;
  }
  #ve(enemigo) {
    if (!this.persiguen.length) {
      this.son.tono?.(0, 0.5, 392, 0.05, 'square', 0.8, 0.003, 784);
      this.son.habla('robot');
      this.alVer?.(enemigo);
    }
    enemigo.est = 'persigue';
    enemigo.t = 0;
    enemigo.visto = 0;
    const posJug = this.jug.pos;
    enemigo.vio = [posJug.x, posJug.z];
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
      if (!['persigue', 'ataca'].includes(enemigo.est)) {
        this.#ve(enemigo);
      }
      if ((enemigo.rompe = (enemigo.rompe || 0) + fuerza) > 1.15) {
        enemigo.rompe = 0;
        this.aturde(enemigo, 2.8);
        this.#chispas(enemigo);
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
        this.#llama(enemigo, grietas + 1);
      }
    }
    enemigo.al = 1;
    enemigo.gol = 0.28;
    enemigo.gx = x;
    enemigo.gz = z;
    enemigo.gf = Math.min(5, 2 + fuerza * 7) / (enemigo.T.vida > 1.5 ? 2 : 1);
    this.#chispas(enemigo);
    if (enemigo.hp <= 0) {
      enemigo.est = 'fuera';
      enemigo.t = 0;
      enemigo.e.luz = 0;
      enemigo.e.r = 0;
      this.son.cuerpo('apaga');
      this.#suelta(enemigo);
      enemigo.alMorir?.(enemigo);
      return;
    }
    if (enemigo.est !== 'aturdido') {
      if (!['persigue', 'ataca'].includes(enemigo.est)) {
        this.#ve(enemigo);
      }
      if (enemigo.est === 'ataca' && fuerza > 0.3 && !enemigo.T.jefe && !enemigo.T.onda) {
        enemigo.est = 'persigue';
        enemigo.t = 0;
        enemigo.pa = 0.5;
      }
    }
  }
  /** Un jefe herido pide ayuda. */
  #llama(enemigo, n) {
    this.son.habla('robot');
    this.son.tono?.(0, 1.1, 190, 0.12, 'sawtooth', 0.6, 0.02, 520);
    this.jug.sacude = 0.08;
    enemigo.est = 'persigue';
    enemigo.t = 0;
    enemigo.pa = 1.4;
    for (let i = 0; i < n; i++) {
      const a = enemigo.e.yaw + 2 + i * 1.6;
      const punto = V(enemigo.e.x + Math.sin(a) * 4, this.jug.pos.y, enemigo.e.z + Math.cos(a) * 4);
      this.mundo.resolver(punto, 0.6);
      const piso = this.mundo.altura(punto.x, punto.z, this.jug.pos.y + 1.5);
      if (Math.abs(piso - this.jug.pos.y) > 3) {
        continue;
      }
      const cria = this.pon(enemigo.T.cria, punto.x, piso, punto.z, 0, { deJefe: enemigo });
      cria.al = 1;
      cria.est = 'persigue';
      cria.vio = [this.jug.pos.x, this.jug.pos.z];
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
    this.#rayo(mano, fin, 0x8cc4ff);
    this.son.cuerpo('disparo');
    if (mejor) {
      this.dana(mejor, 0.42, direccion.x, direccion.z);
    }
    this.ruido(jugador.pos.x, jugador.pos.z, 26);
  }
  #bala(q, o, d, vel) {
    const malla = new THREE.Mesh(
      this.geo,
      new THREE.MeshBasicMaterial({ color: new THREE.Color(q.T.tiro).multiplyScalar(7) }),
    );
    malla.position.copy(o);
    malla.scale.set(0.9, 0.9, vel > 30 ? 9 : 2.4);
    malla.lookAt(o.clone().add(d));
    this.#en(malla);
    this.balas.push({ m: malla, t: 3.4, d, q, vel });
  }
  #onda(extra, R) {
    const malla = new THREE.Mesh(
      (this.gOnda ||= new THREE.RingGeometry(0.86, 1, 56).rotateX(-Math.PI / 2)),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(4, 2, 0.5),
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    );
    malla.position.set(extra.x, extra.y + 0.08, extra.z);
    this.#en(malla);
    this.balas.push({ m: malla, t: 0.45, onda: R });
  }
  #rayo(a, b, c, vida = 0.12) {
    const malla = new THREE.Mesh(
      this.cg,
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(c).multiplyScalar(6),
        transparent: true,
        depthWrite: false,
      }),
    );
    malla.position.copy(a);
    malla.lookAt(b);
    malla.scale.z = a.distanceTo(b);
    this.#en(malla);
    this.balas.push({ m: malla, t: vida, rayo: 1 });
  }
  #en(m) {
    if (this.g.parent !== this.esc) {
      this.esc.add(this.g);
    }
    this.g.add(m);
  }
  #chispas(donde) {
    const cuantas = 9;
    const posiciones = new Float32Array(cuantas * 3);
    const rapidez = [];
    for (let i = 0; i < cuantas; i++) {
      posiciones.set([donde.e.x, donde.e.y + (donde.T.alto || 0.2) * 0.6, donde.e.z], i * 3);
      rapidez.push([az(-2.5, 2.5), az(0.5, 3.5), az(-2.5, 2.5)]);
    }
    const geometria = new THREE.BufferGeometry();
    geometria.setAttribute('position', new THREE.BufferAttribute(posiciones, 3));
    const puntos = new THREE.Points(
      geometria,
      new THREE.PointsMaterial({
        color: new THREE.Color(5, 2.4, 0.7),
        size: 0.045,
        transparent: true,
        depthWrite: false,
      }),
    );
    puntos.frustumCulled = false;
    this.#en(puntos);
    this.balas.push({ m: puntos, t: 0.5, v: rapidez });
  }
  #suelta(enemigo) {
    if (enemigo.T.bestia) {
      return;
    }
    const premio =
      enemigo.suelta || (Math.random() < 0.55 ? 'grapas' : Math.random() < 0.5 ? 'agua' : 'chatarra');
    const colores = { grapas: 0xd97a34, agua: 0x58c8e8, chatarra: 0xc9d0d4, pistola: 0x5aa0ff }[premio];
    const malla = new THREE.Mesh(
      this.geo,
      new THREE.MeshBasicMaterial({ color: new THREE.Color(colores).multiplyScalar(2.2) }),
    );
    malla.position.set(enemigo.e.x, enemigo.y0 + 0.35, enemigo.e.z);
    malla.position.y = this.mundo.altura(enemigo.e.x, enemigo.e.z, this.jug.pos.y + 1) + 0.3;
    malla.scale.setScalar(1.5);
    this.#en(malla);
    this.bot.push({ m: malla, n: premio, y: malla.position.y });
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
    let max = 0;
    const pecho = V(
      posJug.x,
      posJug.y + (jugador.agachado || jugador.estado === 'desliza' ? 0.8 : 1.35),
      posJug.z,
    );
    const activo = jugador.libre && jugador.estado !== 'caido';
    const ataca = this.persiguen.filter(q => q.est === 'ataca').length;
    for (const q of [...this.l]) {
      const { e, T } = q;
      const dx = posJug.x - e.x;
      const dz = posJug.z - e.z;
      const distancia = Math.hypot(dx, dz);
      const angulo = Math.atan2(dx, dz);
      const dy = Math.abs(posJug.y - e.y + (T.vuela || 0));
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
        q.vio = [posJug.x, posJug.z];
        if (['guardia', 'duda'].includes(q.est)) {
          q.est = 'persigue';
          q.t = 0;
        }
      } // vuela pegado a un piso que se mueve: nunca pierde el rastro
      let loVe = false;
      if (
        activo &&
        distancia < T.ve * (jugador.agachado ? 0.62 : 1) * (q.est === 'persigue' ? 1.7 : 1) &&
        dy < 5 &&
        (Math.abs(ang(e.yaw, angulo)) < T.arco ||
          (distancia < 1.5 && !jugador.agachado) ||
          q.est === 'persigue')
      ) {
        loVe = this.libre(V(e.x, e.y + (T.vuela ? 0 : T.alto * 0.85), e.z), pecho);
      }
      if (q.piso && distancia < 6) {
        loVe = true;
      }
      if (q.ciego) {
        loVe = false;
      }
      if (loVe) {
        q.vio = [posJug.x, posJug.z];
        q.sin = 0;
        q.al = Math.min(
          1,
          q.al +
            dt *
              (distancia < 3 ? 4 : 1.7 - distancia / T.ve) *
              (jugador.agachado ? 0.55 : 1) *
              (0.7 + 0.3 * this.nivel),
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
              o.vio = [posJug.x, posJug.z];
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
        } else if (distancia < T.da && loVe && dy < 2.2 && q.pa <= 0 && ataca < 2) {
          q.est = 'ataca';
          q.t = 0;
          q.dio = false;
          e.v = 0;
          this.son.tono?.(0, T.aviso, 300, 0.035, 'sawtooth', 0.3, 0.05, 700);
        } else if (T.tiro ? distancia > T.da * (T.vuela ? 0.32 : 0.6) || !loVe : distancia > T.da * 0.72) {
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
          e.yaw += ang(e.yaw, angulo) * (1 - Math.exp(-dt * 6));
          this.vida.clip(e, 'quieto', 0.3);
        }
      } else if (q.est === 'ataca') {
        e.luz = 1 + 4 * lim(q.t / T.aviso) * (0.6 + 0.4 * Math.sin(q.t * 30));
        if (q.t < T.aviso * 0.85) {
          e.yaw += ang(e.yaw, angulo) * (1 - Math.exp(-dt * 7));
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
          const f = q.t < T.aviso - 0.35 ? (q.fijo_ = pecho.clone()) : q.fijo_ || pecho;
          if ((q.tr = (q.tr || 0) - dt) <= 0) {
            q.tr = 0.05;
            this.#rayo(o, f, 0xff3010, 0.07);
          }
        }
        if (T.onda && q.t > T.aviso && !q.dio) {
          q.dio = true;
          e.luz = 1;
          jugador.sacude = 0.12 / (1 + distancia * 0.08);
          this.son.pega('patada2');
          this.son.tono?.(0, 0.5, 62, 0.3, 'sine', 0.3, 0.003, 34);
          this.#onda(e, T.onda);
          if (distancia < T.onda && dy < 0.5 && jugador.enTierra) {
            jugador.herir(T.dano * (0.7 + 0.3 * this.nivel), e.x, e.z, { rompe: true });
          }
        } else if (T.abanico && q.t > T.aviso && !q.dio) {
          q.dio = true;
          e.luz = 1;
          const o = V(e.x, e.y - 0.1, e.z);
          const b0 = pecho.clone().sub(o).normalize();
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
            this.#bala(q, o, (q.fijo_ || pecho).clone().sub(o).normalize(), T.bala);
            this.son.ruido?.(0, 0.25, 2600, 0.9, 0.3 / (1 + distancia * 0.03), 'bandpass', 0.6, 300);
          } else if (T.tiro) {
            const o = V(e.x, e.y + (T.vuela ? -0.05 : 1.45), e.z);
            const d = V(
              posJug.x + ((Math.sin(jugador.giro) * jugador.v * distancia) / 17) * 0.5,
              posJug.y + 1.1,
              posJug.z + ((Math.cos(jugador.giro) * jugador.v * distancia) / 17) * 0.5,
            )
              .sub(o)
              .normalize();
            const malla = new THREE.Mesh(
              this.geo,
              new THREE.MeshBasicMaterial({ color: new THREE.Color(T.tiro).multiplyScalar(7) }),
            );
            malla.position.copy(o);
            malla.scale.set(0.8, 0.8, 2.6);
            malla.lookAt(o.clone().add(d));
            this.#en(malla);
            this.balas.push({ m: malla, t: 3, d, q });
            this.son.ruido?.(0, 0.14, 1700, 0.9, 0.2 / (1 + distancia * 0.1), 'bandpass', 0.6, 400);
          } else {
            if (T.salta) {
              e.x += (dx / distancia) * Math.min(1, distancia - 0.9);
              e.z += (dz / distancia) * Math.min(1, distancia - 0.9);
            }
            this.son.pega('punetazo');
            if (distancia < T.da + 0.35 && dy < 1.5 && Math.abs(ang(e.yaw, angulo)) < 0.8) {
              const r = jugador.herir(T.dano * (0.7 + 0.3 * this.nivel), e.x, e.z);
              if (r === 'justo') {
                continue;
              }
              if (T.roba && r === 'golpe') {
                jugador.agua = Math.max(0, jugador.agua - T.roba);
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
      if (q.piso && distancia > 2.6 && q.est !== 'aturdido') {
        const k = Math.min(distancia - 2.6, dt * 3.5);
        e.x += (dx / distancia) * k;
        e.z += (dz / distancia) * k;
      }
      if (T.vuela) {
        const y =
          (q.piso ? q.piso() : this.mundo.altura(e.x, e.z, posJug.y + 1)) +
          T.vuela +
          Math.sin(this.vida.t * 2 + q.casa[0]) * 0.12;
        e.y += (y - e.y) * (1 - Math.exp(-dt * 2.5));
      }
    }
    for (const b of [...this.balas]) {
      b.t -= dt;
      const m = b.m;
      if (b.v) {
        const atributo = m.geometry.attributes.position;
        const puntos = atributo.array;
        b.v.forEach((v, i) => {
          v[1] -= 9 * dt;
          for (let k = 0; k < 3; k++) {
            puntos[i * 3 + k] += v[k] * dt;
          }
        });
        atributo.needsUpdate = true;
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
          if (activo && !b.mio && m.position.distanceTo(pecho) < 0.62) {
            const r = jugador.herir(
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
    const cuantos = this.persiguen.length;
    jugador.peligro = cuantos ? 3 : Math.max(0, (jugador.peligro || 0) - dt);
    this.son.peligro?.(cuantos ? 1 : max > 0.3 ? 0.35 : 0);
    this.#hud(cuantos ? 1 : max * 0.99);
    if (this.caida !== undefined) {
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
  #suelo(enemigo, dt) {
    const { e: ser, T: ficha } = enemigo;
    const punto = V(ser.x, ser.y - (ficha.vuela ? 0.6 : 0), ser.z);
    this.mundo.resolver(punto, Math.min(0.5, ser.r || 0.3));
    ser.x = punto.x;
    ser.z = punto.z;
    if (!ficha.vuela) {
      const piso = this.mundo.altura(ser.x, ser.z, ser.y + 0.1);
      ser.y += (piso - ser.y) * (1 - Math.exp(-dt * 12));
    }
  }
  #ir(enemigo, x, z, dt, anim, k, vel) {
    const ser = enemigo.e;
    if (enemigo.des > 0) {
      enemigo.des -= dt;
      const angulo = Math.atan2(x - ser.x, z - ser.z) + enemigo.dl;
      x = ser.x + Math.sin(angulo) * 3;
      z = ser.z + Math.cos(angulo) * 3;
    }
    const antesX = ser.x;
    const az_ = ser.z;
    const resta = this.vida.lleva(
      ser,
      x,
      z,
      dt,
      ser.s.clips[anim] ? anim : 'quieto',
      vel ?? (enemigo.T.vuela ? 1.6 : undefined),
    );
    this.#suelo(enemigo, 0);
    for (const o of this.l) {
      if (o !== enemigo && o.est !== 'fuera') {
        const a = ser.x - o.e.x;
        const b = ser.z - o.e.z;
        const distancia = Math.hypot(a, b);
        const minimo = (ser.r || 0.3) + (o.e.r || 0.3) + 0.25;
        if (distancia < minimo && distancia > 0.01) {
          ser.x += (a / distancia) * (minimo - distancia) * 0.5;
          ser.z += (b / distancia) * (minimo - distancia) * 0.5;
        }
      }
    }
    if (!resta && Math.hypot(ser.x - antesX, ser.z - az_) < ser.v * dt * 0.35) {
      enemigo.at = (enemigo.at || 0) + dt;
      if (enemigo.at > 0.4) {
        enemigo.at = 0;
        enemigo.des = 1;
        enemigo.dl = (enemigo.dl > 0 ? -1 : 1) * 1.1;
      }
    } else {
      enemigo.at = 0;
    }
    return resta;
  }
}
