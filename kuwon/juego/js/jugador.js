// Control de Claude: caminar, saltar, trepar, nadar, rodar, pelear, cubrirse, cargar cosas, agua, calor y camara.
import * as THREE from 'three';
const V3 = THREE.Vector3;
const lerpA = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
const lim = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const G = 15;
const ARRIBA = new V3();
const COMBO = { punetazo: 'punetazo2', punetazo2: 'patada2', corta: 'punetazo2' };
const ALCANCE = { patada: 1.25, patada2: 1.25, corta: 1.35, silencioso: 1.4 };
const FUERZA = { punetazo: 0.2, punetazo2: 0.22, patada: 0.34, patada2: 0.4, corta: 0.42, silencioso: 1.5 };

export class Jugador {
  constructor(robot, mundo, cam) {
    this.rob = robot;
    this.m = mundo;
    this.cam = cam;
    this.pos = robot.raiz.position;
    this.pos.set(0, 0.318, -5);
    this.giro = 0;
    this.v = 0;
    this.agua = 0.55;
    this.tecla = {};
    this.yaw = 0;
    this.pit = -0.08;
    this.dist = 3.3;
    this.vmax = 4.4;
    this.libre = false;
    this.agachado = false;
    this.accion = null;
    this.sens = 1;
    this.al = {};
    this.paso = 0;
    this.camP = new V3();
    this.mira = new V3();
    this.sacude = 0;
    this.vida = 1;
    this.calor = 0;
    this.ambiente = 0;
    this.estado = 'suelo';
    this.vy = 0;
    this.te = 0;
    this.armas = { manos: true, cuchilla: false, pistola: false };
    this.arma = 'manos';
    this.balas = 0;
    this.inmune = 0;
    this.seguro = new V3();
    this.camD = new V3();
    this.linterna = new THREE.SpotLight(0xffc98a, 0, 24, 0.42, 0.7, 2);
    this.linterna.target = new THREE.Object3D();
  }
  mover(dx, dy) {
    const s = this.sens * (this.apunta ? 0.6 : 1);
    this.yaw -= dx * 0.0024 * s;
    this.pit = lim(this.pit - dy * 0.002 * s, -0.95, 0.75);
  }
  get ocupado() {
    return !!this.accion || !['suelo'].includes(this.estado);
  }
  get enTierra() {
    return this.estado === 'suelo';
  }
  /** Dentro de un vehiculo no se salta ni se rueda. */
  get estrecho() {
    return !!this.m.arrastra;
  }

  // ---------- pelea
  golpe(nombre) {
    if (this.al.cine) {
      this.al.cine(nombre);
      return;
    }
    if (this.vehiculo) {
      return;
    }
    if (!this.libre) {
      return;
    }
    if (this.carga) {
      if (nombre === 'punetazo') {
        this.lanzar();
      }
      return;
    }
    if (this.apunta && this.arma === 'pistola') {
      if (nombre === 'punetazo') {
        this.disparar();
      }
      return;
    }
    const accion = this.accion;
    if (accion) {
      if (nombre === 'punetazo' && COMBO[accion.n] && accion.dado) {
        accion.sigue = COMBO[accion.n];
      } else if (nombre === 'patada' && accion.dado) {
        accion.sigue = 'patada';
      }
      return;
    }
    if (this.estado !== 'suelo' || this.bloquea) {
      return;
    }
    if (this.agachado) {
      const rival = this.al.sorprende?.();
      if (!rival) {
        return;
      }
      this.agachado = false;
      this.giro = this.meta = Math.atan2(rival.x - this.pos.x, rival.z - this.pos.z);
      nombre = 'silencioso';
    }
    if (this.agua < 0.03) {
      this.al.sed?.();
      return;
    }
    if (nombre === 'punetazo' && this.arma === 'cuchilla') {
      nombre = 'corta';
    }
    this.#pega(nombre);
  }
  #pega(nombre) {
    this.accion = { n: nombre, t: 0, dado: false };
    this.agua = Math.max(0, this.agua - 0.012);
    this.apunta = false;
    const rival = this.al.enemigo?.(3.4);
    if (rival && nombre !== 'silencioso') {
      const dx = rival.x - this.pos.x;
      const dz = rival.z - this.pos.z;
      const distancia = Math.hypot(dx, dz);
      const fuerza = Math.max(0, distancia - 1.05 - (rival.r > 1 ? 1.2 : 0)) * 7.5;
      this.giro = this.meta = Math.atan2(dx, dz);
      if (fuerza > 0.5) {
        this.empuja = { x: (dx / distancia) * fuerza, z: (dz / distancia) * fuerza };
      }
    }
    this.rob.hacer(nombre, {
      fundido: 0.1,
      alTerminar: () => {
        this.accion = null;
      },
    });
    this.rob.sentir('enojo');
    this.rob.manos(nombre === 'corta' ? 'arma' : 'puno', 'puno');
    this.al.aire?.(nombre);
  }
  /** Un movimiento suelto que ocupa el cuerpo: saludar, tocar, abrazar... Devuelve promesa. */
  actua(nombre, { mano = 'suelta', otra = mano, al } = {}) {
    return new Promise(fin => {
      this.accion = { n: nombre, t: 0, dado: !al, gesto: true, al };
      this.apunta = false;
      this.rob.manos(mano, otra);
      this.rob.hacer(nombre, {
        fundido: 0.18,
        alTerminar: () => {
          if (this.accion?.n === nombre) {
            this.accion = null;
          }
          fin();
        },
      });
      if (this.rob.clips[nombre].queda || this.rob.clips[nombre].ciclo) {
        fin();
      }
    });
  }
  gesto() {
    if (!this.ocupado && !this.carga) {
      this.actua('saluda', { mano: 'abierta', otra: 'suelta' });
      this.al.saluda?.();
    }
  }
  cubrirse(cubierta) {
    if (cubierta && (!this.libre || this.accion || !this.enTierra || this.carga)) {
      return;
    }
    if (cubierta && !this.bloquea) {
      this.tb = 0;
      this.agachado = false;
      this.apunta = false;
    }
    this.bloquea = !!cubierta;
  }
  empunar(arma) {
    if (!this.armas[arma] || this.arma === arma || this.carga) {
      return false;
    }
    this.arma = arma;
    this.al.arma?.(arma);
    return true;
  }
  siguienteArma(d) {
    const armas = ['manos', 'cuchilla', 'pistola'].filter(a => this.armas[a]);
    this.empunar(armas[(armas.indexOf(this.arma) + d + armas.length) % armas.length]);
  }
  disparar() {
    if (this.tiro > 0) {
      return;
    }
    if (this.balas <= 0) {
      this.al.vacia?.();
      this.tiro = 0.3;
      return;
    }
    this.tiro = 0.34;
    this.balas--;
    this.sacude = 0.035;
    this.al.dispara?.();
  }
  /** Recibe un golpe desde (x,z). Regresa 'bloqueo', 'justo', 'nada' o 'golpe'. */
  herir(dano, x, z, { rompe = false } = {}) {
    if (this.inmune > 0 || !this.libre || this.estado === 'caido') {
      return 'nada';
    }
    const angulo = Math.atan2(x - this.pos.x, z - this.pos.z);
    const deFrente = Math.cos(angulo - this.giro) > 0.1;
    if (this.bloquea && deFrente && !rompe) {
      if (this.tb < 0.24) {
        this.sacude = 0.04;
        this.al.justo?.();
        return 'justo';
      }
      this.vida = Math.max(0.02, this.vida - dano * 0.15);
      this.sacude = 0.03;
      this.v = -1.4;
      this.al.bloqueo?.();
      return 'bloqueo';
    }
    this.vida = Math.max(0, this.vida - dano * (this.dureza ?? 1));
    this.inmune = 0.55;
    this.th = 7;
    this.sacude = 0.09;
    this.al.herida?.(dano);
    if (this.carga) {
      this.soltarCarga();
    }
    if (this.estado === 'trepa') {
      return 'golpe';
    }
    if (this.vida <= 0) {
      this.caer();
      return 'golpe';
    }
    if (this.enTierra) {
      this.agachado = false;
      this.accion = { n: 'recibe', t: 0, dado: true, gesto: true };
      this.rob.hacer('recibe', {
        fundido: 0.06,
        alTerminar: () => {
          if (this.accion?.n === 'recibe') {
            this.accion = null;
          }
        },
      });
      this.empuja = { x: -Math.sin(angulo) * 2.6, z: -Math.cos(angulo) * 2.6 };
    }
    this.rob.sentir('sorpresa');
    return 'golpe';
  }
  caer() {
    this.vida = 0;
    this.accion = null;
    this.bloquea = this.apunta = this.agachado = false;
    this.estado = 'caido';
    this.te = 0;
    this.v = 0;
    this.rob.hacer('derribo', { fundido: 0.12 });
    this.rob.sentir('apagado');
    this.al.cae?.();
  }
  levantar(x = this.seguro.x, z = this.seguro.z, y = this.seguro.y + 0.5) {
    this.vida = 1;
    this.calor = Math.min(this.calor, 0.3);
    this.agua = Math.max(this.agua, 0.35);
    this.pos.set(x, y, z);
    this.pos.y = this.m.altura(x, z, y);
    this.m.pa = null;
    this.inmune = 3;
    this.estado = 'levanta';
    this.te = 0;
    this.vy = 0;
    this.rob.hacer('levanta', {
      fundido: 0.01,
      alTerminar: () => {
        this.estado = 'suelo';
      },
    });
    this.rob.sentir('tranquilo');
  }
  /** Repara la ceramica con grapas de cobre. */
  reparar() {
    if (this.ocupado || this.vida > 0.985 || !this.libre) {
      return;
    }
    if (!(this.grapas > 0)) {
      this.al.singrapas?.();
      return;
    }
    this.grapas--;
    this.agachado = false;
    this.accion = {
      n: 'repara',
      t: 0,
      dado: true,
      gesto: true,
      dura: 2.2,
      al: () => {
        this.vida = Math.min(1, this.vida + 0.45);
      },
    };
    this.rob.hacer('repara', { fundido: 0.3 });
    this.rob.manos('arma', 'suelta');
    this.al.repara?.();
  }

  // ---------- cuerpo
  agachar() {
    if (this.vehiculo) {
      this.vehiculo.boton?.('baja');
      return;
    }
    if (this.enTierra && this.v > 3.4 && !this.accion && !this.estrecho && !this.carga) {
      this.estado = 'desliza';
      this.te = 0;
      this.vd = Math.min(8, this.v * 1.18);
      this.rob.hacer('desliza', { fundido: 0.14 });
      this.al.aire?.('patada');
      return;
    }
    if (this.enTierra && !this.accion) {
      this.agachado = !this.agachado;
    }
  }
  saltar() {
    if (this.vehiculo) {
      this.vehiculo.boton?.('sube');
      return;
    }
    if (!this.libre || this.accion || this.estrecho || this.sinSalto) {
      return;
    }
    if (this.estado === 'nada' || this.estado === 'suelo') {
      if (!this.carga && this.#borde()) {
        return;
      }
    }
    if (this.estado === 'escala') {
      this.estado = 'aire';
      this.vy = 2;
      this.v = 0;
      return;
    }
    if (this.estado === 'desliza') {
      this.estado = 'suelo';
    }
    if (this.estado !== 'suelo') {
      return;
    }
    this.agachado = false;
    this.bloquea = false;
    this.vy = this.carga ? 4.2 : 5.7;
    this.estado = 'aire';
    this.te = 0;
    this.yCae = this.pos.y;
    this.rob.hacer('aire', { fundido: 0.14 });
    this.al.salta?.();
  }
  rodar() {
    if (this.vehiculo) {
      return;
    }
    if (
      !this.libre ||
      this.accion?.gesto ||
      (this.accion && !this.accion.dado) ||
      !this.enTierra ||
      this.estrecho ||
      this.carga
    ) {
      return;
    }
    if (this.agua < 0.02) {
      this.al.sed?.();
      return;
    }
    this.accion = null;
    this.bloquea = false;
    this.agachado = false;
    this.agua -= 0.008;
    if (this.quiere) {
      this.giro = this.meta;
    }
    this.estado = 'rueda';
    this.te = 0;
    this.inmune = Math.max(this.inmune, 0.5);
    this.rob.hacer('rueda', { fundido: 0.08 });
    this.al.rueda?.();
  }
  /** Busca un borde de donde agarrarse justo enfrente. */
  #borde(max = 2.35, min = 0.62) {
    if (!this.m.z) {
      return false;
    }
    const seno = Math.sin(this.giro);
    const coseno = Math.cos(this.giro);
    const pies = this.pos.y;
    for (const d of [0.45, 0.7]) {
      const x = this.pos.x + seno * d;
      const z = this.pos.z + coseno * d;
      const suelo = this.m.altura(x, z, pies + max - 0.55);
      const altura = suelo - pies;
      if (altura < min || altura > max) {
        continue;
      }
      const h2 = this.m.altura(x + seno * 0.4, z + coseno * 0.4, pies + max - 0.55);
      if (Math.abs(h2 - suelo) > 0.35) {
        continue;
      }
      const arriba = ARRIBA.set(x + seno * 0.25, suelo + 1.3, z + coseno * 0.25);
      if (!this.m.libre(arriba) || (this.m.z.agua !== undefined && suelo < this.m.z.agua - 0.4)) {
        continue;
      }
      this.sube = {
        x0: this.pos.x,
        y0: pies,
        z0: this.pos.z,
        x: x + seno * 0.22,
        y: suelo,
        z: z + coseno * 0.22,
        a: altura,
      };
      this.estado = 'trepa';
      this.te = 0;
      this.v = 0;
      this.vy = 0;
      this.agachado = false;
      this.accion = null;
      this.rob.hacer('trepa', { fundido: 0.12 });
      this.rob.manos('puno');
      if (altura < 1.4) {
        this.rob.tc = 0.22;
      }
      this.al.trepa?.();
      return true;
    }
    return false;
  }
  /** Escalera de mano: e = { x, z, y0, y1, giro } con giro mirando hacia los peldanos. */
  subirEscala(escala, arriba = false) {
    this.esca = escala;
    this.estado = 'escala';
    this.v = 0;
    this.agachado = false;
    this.accion = null;
    this.giro = this.meta = escala.giro;
    this.pos.set(escala.x, arriba ? escala.y1 - 1.7 : escala.y0 + 0.05, escala.z);
    this.rob.hacer('escala', { fundido: 0.2 });
    this.rob.manos('puno');
  }
  sentarse(x, z, y, giro) {
    if (this.ocupado) {
      return;
    }
    this.antesS = [this.pos.x, this.pos.y, this.pos.z];
    this.estado = 'sentado';
    this.te = 0;
    this.pos.set(x, y, z);
    this.giro = this.meta = giro;
    this.v = 0;
    this.agachado = false;
    this.rob.hacer('siente', { fundido: 0.25 });
  }
  /** Carga un objeto: o.objeto (Object3D) sigue a las manos; o.alSoltar(pos, vel) lo recibe de vuelta. */
  tomar(o) {
    if (this.carga || this.ocupado) {
      return false;
    }
    this.carga = o;
    this.agachado = false;
    this.apunta = false;
    this.rob.capa('cargar');
    return true;
  }
  soltarCarga(vel = null) {
    const carga = this.carga;
    if (!carga) {
      return;
    }
    this.carga = null;
    this.rob.capa(null);
    carga.alSoltar?.(carga.objeto.position.clone(), vel);
  }
  lanzar() {
    if (!this.carga && !this.ocupado && this.libre && this.enTierra && !this.vehiculo) {
      this.giro = this.meta = this.yaw;
      this.accion = { n: 'lanza', t: 0, dado: false, al: () => this.al.piedra?.() };
      this.rob.hacer('lanza', {
        fundido: 0.1,
        alTerminar: () => {
          if (this.accion?.n === 'lanza') {
            this.accion = null;
          }
        },
      });
      return;
    }
    if (!this.carga || this.accion || !this.libre) {
      return;
    }
    if (!this.apunta && this.v < 0.2 && this.carga.delicado) {
      this.soltarCarga();
      return;
    }
    this.giro = this.meta = this.yaw;
    this.rob.capa(null);
    this.accion = {
      n: 'lanza',
      t: 0,
      dado: false,
      al: () => {
        const mirada = this.dir(new V3());
        this.soltarCarga(mirada.multiplyScalar(9).add(new V3(0, 3, 0)));
      },
    };
    this.rob.hacer('lanza', {
      fundido: 0.1,
      alTerminar: () => {
        this.accion = null;
      },
    });
    this.al.aire?.('punetazo');
  }

  /** Aparece en otro mundo. */
  mudar(mundo, x, z, giro, y = 1e4) {
    this.m = mundo;
    mundo.pa = null;
    this.pos.set(x, mundo.altura(x, z, y), z);
    this.seguro.copy(this.pos);
    this.giro = this.meta = giro;
    this.yaw = giro;
    this.pit = -0.06;
    this.v = this.vy = 0;
    this.accion = null;
    this.apunta = this.bloquea = false;
    this.agachado = false;
    this.estado = 'suelo';
    this.dl = this.dr = undefined;
    this.vmax = mundo.z ? 6.6 : 4.4;
    if (this.carga) {
      this.carga = null;
      this.rob.capa(null);
    }
    this.vehiculo = null;
  }

  actualizar(dt) {
    const teclas = this.tecla;
    const robot = this.rob;
    const mundo = this.m;
    const libre = this.libre;
    let x = libre
      ? (teclas.KeyD || teclas.ArrowRight ? 1 : 0) - (teclas.KeyA || teclas.ArrowLeft ? 1 : 0)
      : 0;
    let z = libre ? (teclas.KeyW || teclas.ArrowUp ? 1 : 0) - (teclas.KeyS || teclas.ArrowDown ? 1 : 0) : 0;
    const palo = libre && this.palo;
    if (palo) {
      x = palo.x;
      z = palo.z;
    }
    if (this.auto) {
      x = 0;
      z = 1;
    }
    this.quiere = !!(x || z);
    this.te += dt;
    this.inmune = Math.max(0, this.inmune - dt);
    this.tiro = Math.max(0, (this.tiro || 0) - dt);
    this.tb = (this.tb || 0) + dt;
    const estado = this.estado;
    if (this.vehiculo) {
      this.vehiculo.maneja(dt, x, z, this);
      this.#cuerpo(dt, false);
      return;
    }
    if (estado === 'suelo') {
      this.#suelo(dt, x, z, palo);
    } else if (estado === 'aire') {
      this.#aire(dt, x, z);
    } else if (estado === 'nada') {
      this.#nada(dt, x, z);
    } else if (estado === 'rueda' || estado === 'desliza') {
      this.#impulso(dt, estado);
    } else if (estado === 'trepa') {
      this.#trepa(dt);
    } else if (estado === 'escala') {
      this.#escala(dt, z);
    } else if (estado === 'sentado') {
      robot.actualizar(dt);
      if (robot.actual === 'siente' && this.te > 0.7) {
        robot.hacer('sentado', { fundido: 0.4 });
      }
      if ((x || z) && this.te > 0.9 && libre) {
        this.estado = 'suelo';
        this.pos.set(...this.antesS);
        this.accion = { n: 'parase', t: 0, dado: true, gesto: true };
        robot.hacer('parase', {
          fundido: 0.1,
          alTerminar: () => {
            this.accion = null;
          },
        });
      }
    } else {
      robot.actualizar(dt);
    }
    robot.raiz.rotation.y = this.giro;
    const enAgua = mundo.enAgua(this.pos.x, this.pos.z, this.pos.y);
    this.#cuerpo(dt, enAgua);
  }
  #suelo(dt, x, z, palo) {
    const teclas = this.tecla;
    const robot = this.rob;
    const mundo = this.m;
    const hay = x || z;
    const enAgua = mundo.enAgua(this.pos.x, this.pos.z, this.pos.y);
    if (this.accion || (this.apunta && this.arma !== 'pistola')) {
      x = z = 0;
    }
    const corre =
      hay &&
      (teclas.ShiftLeft ||
        teclas.ShiftRight ||
        this.correPad ||
        (palo && Math.hypot(palo.x, palo.z) > 0.93 && !this.sinPrisa)) &&
      !this.agachado &&
      !this.bloquea &&
      !this.apunta &&
      this.agua > 0.04 &&
      this.calor < 0.97;
    let meta =
      x || z
        ? this.agachado
          ? 0.85
          : this.bloquea || this.apunta
            ? 1.2
            : corre
              ? this.vmax * (this.rapidez || 1) * (this.carga ? 0.62 : 1)
              : 1.55
        : 0;
    if (enAgua) {
      meta *= 0.6;
    }
    if (palo && !corre && meta) {
      meta *= lim(Math.hypot(palo.x, palo.z) * 1.4, 0.45, 1);
    }
    this.v += (meta - this.v) * (1 - Math.exp(-dt * (meta > this.v ? 5.5 : 9)));
    if (Math.abs(this.v) < 0.02) {
      this.v = 0;
    }
    const lado = this.apunta || this.bloquea;
    if (x || z) {
      this.meta = this.yaw + Math.atan2(-x, z);
    }
    if (lado) {
      this.meta = this.yaw;
    }
    const giroAntes = this.giro;
    if (this.meta !== undefined && !this.accion) {
      this.giro = lerpA(this.giro, this.meta, 1 - Math.exp(-dt * (corre ? 6.5 : 9)));
    }
    this.ladeo =
      (this.ladeo || 0) +
      (lim(
        (Math.atan2(Math.sin(this.giro - giroAntes), Math.cos(this.giro - giroAntes)) / Math.max(dt, 0.004)) *
          this.v *
          0.012,
        -0.2,
        0.2,
      ) -
        (this.ladeo || 0)) *
        (1 - Math.exp(-dt * 7));
    const dir = lado && (x || z) ? this.yaw + Math.atan2(-x, z) : this.giro;
    const seno = Math.sin(dir);
    const coseno = Math.cos(dir);
    const antesX = this.pos.x;
    const antesZ = this.pos.z;
    this.pos.x += seno * this.v * dt;
    this.pos.z += coseno * this.v * dt;
    if (this.empuja) {
      const empuje = this.empuja;
      const freno = Math.exp(-dt * 7);
      this.pos.x += empuje.x * dt;
      this.pos.z += empuje.z * dt;
      empuje.x *= freno;
      empuje.z *= freno;
      if (Math.hypot(empuje.x, empuje.z) < 0.1) {
        this.empuja = null;
      }
    }
    mundo.resolver(this.pos, 0.3);
    const real = Math.hypot(this.pos.x - antesX, this.pos.z - antesZ) / Math.max(dt, 1e-4);
    const piso = mundo.altura(this.pos.x, this.pos.z, this.pos.y);
    if (mundo.z && this.pos.y - piso > 0.8 && !this.estrecho) {
      this.estado = 'aire';
      this.vy = 0;
      this.te = 0;
      this.yCae = this.pos.y;
      robot.hacer('aire', { fundido: 0.25 });
      return;
    }
    this.pos.y += (piso - this.pos.y) * (1 - Math.exp(-dt * 13));
    if (mundo.z?.nado && piso < mundo.z.agua - 1.15) {
      this.#alAgua();
      return;
    }
    if (l_(this) && !enAgua && Math.abs(piso - this.pos.y) < 0.1) {
      this.seguro.copy(this.pos);
    }
    if (!this.accion && (this.libre || this.auto)) {
      const seMueve = Math.abs(this.v) > 0.12;
      let clipNuevo = 'quieto';
      if (this.bloquea) {
        clipNuevo = 'bloquea';
      } else if (this.agachado) {
        clipNuevo = seMueve ? 'sigilo' : 'agacharse';
      } else if (this.apunta && this.arma !== 'pistola') {
        clipNuevo = 'apuntar';
      } else if (seMueve) {
        clipNuevo = this.v > 2.7 ? 'correr' : 'caminar';
      }
      if (clipNuevo !== robot.actual) {
        robot.hacer(clipNuevo, {
          fundido:
            clipNuevo === 'bloquea'
              ? 0.08
              : clipNuevo === 'correr' || robot.actual === 'correr'
                ? 0.22
                : 0.26,
        });
        const armado = this.arma !== 'manos' ? 'arma' : null;
        robot.manos(
          clipNuevo === 'apuntar'
            ? 'arma'
            : armado || (clipNuevo === 'correr' || clipNuevo === 'bloquea' ? 'puno' : 'suelta'),
          clipNuevo === 'correr' || clipNuevo === 'bloquea' ? 'puno' : 'suelta',
        );
        robot.sentir(
          clipNuevo === 'apuntar' || clipNuevo === 'bloquea'
            ? 'enojo'
            : this.humor || (this.calor > 0.8 ? 'triste' : 'tranquilo'),
        );
      }
      if (!this.carga) {
        robot.capa(this.apunta && this.arma === 'pistola' ? 'pistola' : this.empujando ? 'empujar' : null);
      }
    }
    const clip = robot.clips[robot.actual];
    robot.actualizar(
      dt,
      clip.ciclo && clip.vel
        ? lim(Math.max(real, Math.abs(this.v) * 0.3) / clip.vel, 0.35, 1.6) * (lado && z < 0 ? -1 : 1)
        : 1,
    );
    if (clip.ciclo && clip.vel && this.v > 0.1) {
      const f = Math.floor(((((robot.tc / clip.dur) % 1) + 1) % 1) * 2);
      if (f !== this.paso) {
        this.paso = f;
        this.al.paso?.(robot.actual, enAgua, piso > 0.2 && piso < 0.4);
      }
    }
    if (this.accion) {
      this.#accion(dt, Math.sin(this.giro), Math.cos(this.giro));
    }
    if (this.v > 0.5) {
      mundo.empujar(this.pos.x, this.pos.z, seno * dt * 2, coseno * dt * 2, this.v * 0.5, 0.55);
    }
    robot.apoya(
      mundo.z && !this.estrecho && this.enTierra ? (X, Z) => mundo.altura(X, Z, this.pos.y) : null,
      this.pos.y,
      dt,
    );
  }
  #accion(dt, dx, dz) {
    const accion = this.accion;
    const robot = this.rob;
    const clip = robot.clips[accion.n];
    accion.t += dt;
    if (accion.dura && accion.t > accion.dura) {
      this.accion = null;
      accion.al?.();
      return;
    }
    if (!accion.dado && accion.t > (clip.impacto ?? 10) / 30) {
      accion.dado = true;
      if (accion.al) {
        accion.al();
        return;
      }
      const pat = accion.n.startsWith('patada');
      const alcance = pat ? 1.05 : 0.85;
      const golpeado = this.m.empujar(
        this.pos.x + dx * alcance,
        this.pos.z + dz * alcance,
        dx,
        dz,
        pat ? 1.5 : 0.9,
        1.35,
      );
      const rival = this.al.impacto?.(
        accion.n,
        ALCANCE[accion.n] || 1.1,
        FUERZA[accion.n] * (this.fuerza || 1),
      );
      if (golpeado || rival) {
        this.sacude = pat || rival ? 0.06 : 0.03;
        this.al.pega?.(accion.n, golpeado || rival);
      }
    }
    if (accion.sigue && accion.t > (clip.impacto + 6) / 30 && this.agua > 0.03) {
      this.#pega(accion.sigue);
    }
  }
  #aire(dt, x, z) {
    const mundo = this.m;
    const robot = this.rob;
    this.vy -= G * dt;
    if (x || z) {
      this.meta = this.yaw + Math.atan2(-x, z);
      this.giro = lerpA(this.giro, this.meta, 1 - Math.exp(-dt * 3.5));
      this.v += (Math.max(this.v, 2.2) - this.v) * (1 - Math.exp(-dt * 4));
    }
    const antesX = this.pos.x;
    const antesZ = this.pos.z;
    this.pos.x += Math.sin(this.giro) * this.v * dt;
    this.pos.z += Math.cos(this.giro) * this.v * dt;
    this.pos.y += this.vy * dt;
    this.yCae = Math.max(this.yCae, this.pos.y);
    this.pos.y -= 0.32;
    mundo.resolver(this.pos, 0.3);
    this.pos.y += 0.32;
    const real = Math.hypot(this.pos.x - antesX, this.pos.z - antesZ) / Math.max(dt, 1e-4);
    if (real < this.v * 0.5) {
      if ((x || z) && this.te > 0.1 && !this.carga && this.#borde(2.0, 0.3)) {
        return;
      }
      this.v *= 0.8;
    }
    const piso = mundo.altura(this.pos.x, this.pos.z, Math.max(this.pos.y - 0.35, -1e3));
    if (mundo.z?.nado && this.pos.y < mundo.z.agua - 0.7 && piso < mundo.z.agua - 1.1) {
      this.al.chapuzon?.();
      this.#alAgua();
      return;
    }
    if (this.vy <= 0 && this.pos.y <= piso) {
      const alto = this.yCae - piso;
      this.pos.y = piso;
      this.estado = 'suelo';
      this.vy = 0;
      this.al.aterriza?.(alto);
      if (alto > 5.5) {
        this.herir((alto - 5) * 0.16, this.pos.x, this.pos.z, { rompe: true });
      } else if (alto > 1.6 || this.v < 1) {
        this.accion = { n: 'aterriza', t: 0, dado: true, gesto: true, dura: alto > 2.5 ? 0.5 : 0.26 };
        robot.hacer('aterriza', {
          fundido: 0.06,
          alTerminar: () => {
            if (this.accion?.n === 'aterriza') {
              this.accion = null;
            }
          },
        });
      }
    } else if (
      this.pos.y < this.seguro.y - 40 ||
      (mundo.z?.agua !== undefined && !mundo.z.nado && this.pos.y < mundo.z.agua - 0.5)
    ) {
      this.pos.copy(this.seguro);
      mundo.pa = null;
      this.vy = 0;
      this.v = 0;
      this.estado = 'suelo';
      this.al.rescate?.();
    }
    robot.actualizar(dt);
    robot.apoya(null, 0, dt);
  }
  #alAgua() {
    this.estado = 'nada';
    this.te = 0;
    this.vy = 0;
    this.agachado = this.bloquea = this.apunta = false;
    this.accion = null;
    this.rob.hacer('flota', { fundido: 0.4 });
    this.rob.manos('abierta');
    this.rob.capa(null);
    if (this.carga) {
      this.soltarCarga();
    }
  }
  #nada(dt, x, z) {
    const mundo = this.m;
    const robot = this.rob;
    const nivelAgua = mundo.z.agua;
    const rapido = this.tecla.ShiftLeft || this.correPad;
    this.v += ((x || z ? (rapido ? 2.7 : 1.6) : 0) - this.v) * (1 - Math.exp(-dt * 2.5));
    if (x || z) {
      this.meta = this.yaw + Math.atan2(-x, z);
      this.giro = lerpA(this.giro, this.meta, 1 - Math.exp(-dt * 3));
    }
    this.pos.x += Math.sin(this.giro) * this.v * dt;
    this.pos.z += Math.cos(this.giro) * this.v * dt;
    mundo.resolver(this.pos, 0.34);
    const fondo = mundo.altura(this.pos.x, this.pos.z, this.pos.y + 0.3);
    const clipNuevo = this.v > 0.4 ? 'nada' : 'flota';
    const altura = nivelAgua - (clipNuevo === 'nada' ? 0.42 : 0.8) + Math.sin(this.te * 1.7) * 0.03;
    this.pos.y += (altura - this.pos.y) * (1 - Math.exp(-dt * 4));
    if (robot.actual !== clipNuevo) {
      robot.hacer(clipNuevo, { fundido: 0.5 });
    }
    robot.actualizar(dt, clipNuevo === 'nada' ? lim(this.v / 1.5, 0.5, 1.7) : 1);
    robot.apoya(null, 0, dt);
    if (clipNuevo === 'nada') {
      const brazada = Math.floor(robot.tc / robot.clips.nada.dur);
      if (brazada !== this.braz) {
        this.braz = brazada;
        this.al.brazada?.();
      }
    }
    if (fondo > nivelAgua - 1.02) {
      this.estado = 'suelo';
      this.v = Math.min(this.v, 1);
    }
  }
  #impulso(dt, E) {
    const mundo = this.m;
    const robot = this.rob;
    const rueda = E === 'rueda';
    const dura = rueda ? 0.74 : 1.0;
    const rapidez = rueda ? 5.4 * Math.sqrt(Math.max(0.05, 1 - (this.te / dura) * 0.8)) : this.vd;
    const seno = Math.sin(this.giro);
    const coseno = Math.cos(this.giro);
    this.pos.x += seno * rapidez * dt;
    this.pos.z += coseno * rapidez * dt;
    mundo.resolver(this.pos, 0.3);
    const piso = mundo.altura(this.pos.x, this.pos.z, this.pos.y);
    if (mundo.z && this.pos.y - piso > 0.9) {
      this.estado = 'aire';
      this.vy = 0;
      this.te = 0;
      this.v = rapidez;
      this.yCae = this.pos.y;
      robot.hacer('aire', { fundido: 0.2 });
      return;
    }
    const cae = (this.pos.y - piso) / Math.max(dt, 0.004);
    this.pos.y += (piso - this.pos.y) * (1 - Math.exp(-dt * 14));
    robot.actualizar(dt, rueda ? 1.26 : 1);
    robot.apoya(null, 0, dt);
    if (mundo.z?.nado && piso < mundo.z.agua - 1.15) {
      this.#alAgua();
      return;
    }
    if (!rueda) {
      this.vd += (cae > 0.6 ? cae * 0.9 : -5.5) * dt;
      if (this.te > 0.35 && (this.vd < 2.2 || this.te > 6)) {
        this.estado = 'suelo';
        this.v = Math.max(1, this.vd);
      }
    } else if (this.te > dura) {
      this.estado = 'suelo';
      this.v = this.quiere ? 3 : 0.6;
    }
  }
  #trepa(dt) {
    const subida = this.sube;
    const robot = this.rob;
    const dura = subida.a < 1.4 ? 0.72 : 1.05;
    const avance = lim(this.te / dura);
    const sube = lim(avance / 0.55);
    const entra = lim((avance - 0.45) / 0.5);
    const suave = q => q * q * (3 - 2 * q);
    this.pos.set(
      subida.x0 + (subida.x - subida.x0) * suave(entra),
      subida.y0 + (subida.y - subida.y0) * suave(sube) * (0.86 + 0.14 * suave(entra)),
      subida.z0 + (subida.z - subida.z0) * suave(entra),
    );
    robot.actualizar(dt, 1.08);
    robot.apoya(null, 0, dt);
    if (avance >= 1) {
      this.pos.y = subida.y;
      this.m.pa = null;
      this.estado = 'suelo';
      this.v = 0.4;
    }
  }
  #escala(dt, z) {
    const escala = this.esca;
    const robot = this.rob;
    const rapidez = z * 1.25;
    this.pos.y += rapidez * dt;
    robot.actualizar(dt, (rapidez / 1.2) * 1.3);
    robot.apoya(null, 0, dt);
    const peldano = Math.floor(this.pos.y / 0.32);
    if (peldano !== this.pel) {
      this.pel = peldano;
      if (rapidez) {
        this.al.peldano?.();
      }
    }
    if (this.pos.y > escala.y1 - 1.55 && z > 0) {
      this.sube = {
        x0: this.pos.x,
        y0: this.pos.y,
        z0: this.pos.z,
        x: escala.x + Math.sin(escala.giro) * 0.75,
        y: escala.y1,
        z: escala.z + Math.cos(escala.giro) * 0.75,
        a: 1.6,
      };
      this.estado = 'trepa';
      this.te = 0;
      robot.hacer('trepa', { fundido: 0.15 });
    } else if (this.pos.y <= escala.y0 && z < 0) {
      this.pos.y = escala.y0;
      this.estado = 'suelo';
      this.v = 0;
    }
  }
  /** Agua, calor, danos y luces: pasa siempre, haga lo que haga. */
  #cuerpo(dt, enAgua) {
    const robot = this.rob;
    const nadando = this.estado === 'nada';
    enAgua ||= nadando;
    const corre = this.v > 2.7 && this.enTierra;
    this.agua = enAgua
      ? Math.min(1, this.agua + dt * 0.16)
      : Math.max(
          0,
          this.agua -
            dt * (corre ? 0.011 * (this.ahorro || 1) : 0.0016) * (1 + this.calor * 1.2) * (this.gasto ?? 1),
        );
    robot.nivel = this.agua;
    this.bebe = enAgua && this.agua < 1;
    const amb = this.ambiente + (corre ? 0.1 : 0);
    const frio = (enAgua ? 0.5 : 0) + (this.agua > 0.05 ? 0.16 : 0.03);
    this.calor = lim(this.calor + dt * (amb * 0.16 - frio * (amb > 0.2 ? 0.1 : 0.5)));
    if (this.calor >= 1 && this.libre && this.estado === 'suelo') {
      this.tq = (this.tq || 0) + dt;
      if (this.tq > 1) {
        this.tq = 0;
        this.inmune = 0;
        this.vida -= 0.06;
        this.al.quema?.();
        if (this.vida <= 0) {
          this.caer();
        }
      }
    } else {
      this.tq = 0;
    }
    if ((this.th = Math.max(0, (this.th || 0) - dt)) <= 0 && this.vida > 0 && this.vida < 0.35) {
      this.vida = Math.min(0.35, this.vida + dt * 0.03);
    }
    robot.dano = 1 - this.vida;
    robot.calor = this.calor;
    robot.inclina = this.enTierra ? this.ladeo || 0 : 0;
    const objetivo = this.apunta && robot.actual === 'apuntar' ? 60 : 0;
    this.linterna.intensity += (objetivo - this.linterna.intensity) * (1 - Math.exp(-dt * 8));
    if (this.linterna.intensity > 0.1) {
      const mano = robot.huesos.munecaD.getWorldPosition(new V3());
      this.linterna.position
        .copy(mano)
        .addScaledVector(new V3(Math.sin(this.giro), 0, Math.cos(this.giro)), 0.22);
      this.linterna.target.position.copy(mano).add(this.dir(new V3()).multiplyScalar(6));
      this.linterna.target.updateMatrixWorld();
    }
    robot.vista =
      this.libre && this.enTierra && !this.accion
        ? [
            lim(Math.atan2(Math.sin(this.yaw - this.giro), Math.cos(this.yaw - this.giro)), -0.85, 0.85),
            lim(this.pit, -0.5, 0.45),
          ]
        : null;
    if (
      robot.vista &&
      Math.abs(Math.atan2(Math.sin(this.yaw - this.giro), Math.cos(this.yaw - this.giro))) > 1.9
    ) {
      robot.vista = null;
    }
    if (this.carga) {
      robot.raiz.updateMatrixWorld(true);
      const a = robot.huesos.munecaD.getWorldPosition(new V3());
      const b = robot.huesos.munecaI.getWorldPosition(new V3());
      const objeto = this.carga.objeto;
      objeto.position
        .copy(a)
        .add(b)
        .multiplyScalar(0.5)
        .add(
          new V3(
            Math.sin(this.giro) * (this.carga.lejos ?? 0.14),
            this.carga.sube ?? 0,
            Math.cos(this.giro) * (this.carga.lejos ?? 0.14),
          ),
        );
      objeto.rotation.y = this.giro;
    }
  }
  dir(v) {
    const plano = Math.cos(this.pit);
    return v.set(Math.sin(this.yaw) * plano, Math.sin(this.pit), Math.cos(this.yaw) * plano);
  }
  camara(dt, fijo) {
    const mirada = this.dir(new V3());
    const derecha = new V3(-Math.cos(this.yaw), 0, Math.sin(this.yaw));
    const apuntando = this.apunta && this.libre;
    const estado = this.estado;
    const alto =
      this.vehiculo?.camAlto ??
      (this.agachado || estado === 'desliza' || estado === 'rueda'
        ? 1.12
        : estado === 'nada'
          ? 1.05
          : estado === 'sentado'
            ? 1.15
            : estado === 'caido'
              ? 0.7
              : 1.5);
    this.alto = this.alto === undefined ? alto : this.alto + (alto - this.alto) * (1 - Math.exp(-dt * 7));
    const lejos = this.vehiculo?.camDist ?? (apuntando ? 1.75 : this.dist + lim((this.v - 3) * 0.12, 0, 0.5));
    this.dr = this.dr === undefined ? lejos : this.dr + (lejos - this.dr) * (1 - Math.exp(-dt * 6));
    // la altura sigue al cuerpo con suavidad: los escalones no sacuden la vista
    this.cy =
      this.cy === undefined || Math.abs(this.cy - this.pos.y) > 2.5 || this.estrecho
        ? this.pos.y
        : this.cy + (this.pos.y - this.cy) * (1 - Math.exp(-dt * 16));
    const centro = new V3(this.pos.x, this.cy + this.alto, this.pos.z);
    const lado = this.vehiculo ? 0 : apuntando ? 0.48 : 0.32;
    const origen = centro.clone();
    const punto = new V3();
    const pared = q =>
      !this.m.libre(q) || (!this.m.z && this.pos.z > -5.6 && q.z < -5.5 && Math.abs(q.x) < 1.9 && q.y < 3.6);
    for (let s = 0.08; s <= lado; s += 0.08) {
      punto.copy(centro).addScaledVector(derecha, s + 0.1);
      if (pared(punto)) {
        break;
      }
      origen.copy(centro).addScaledVector(derecha, s);
    }
    let golpeLuz = this.dr;
    if (!this.vehiculo?.camLibre) {
      for (let s = 0.2; s <= this.dr; s += 0.09) {
        punto.copy(origen).addScaledVector(mirada, -s);
        if (
          pared(punto) ||
          pared(punto.addScaledVector(derecha, 0.1)) ||
          pared(punto.addScaledVector(derecha, -0.2))
        ) {
          golpeLuz = Math.max(0.42, s - 0.2);
          break;
        }
      }
    }
    this.dl =
      this.dl === undefined || golpeLuz < this.dl
        ? golpeLuz
        : this.dl + (golpeLuz - this.dl) * (1 - Math.exp(-dt * 4));
    this.camP.copy(origen).addScaledVector(mirada, -this.dl);
    this.mira.copy(origen).addScaledVector(mirada, 4);
    if (this.sacude > 0.001) {
      const q = this.sinSacudir ? 0 : this.sacude;
      this.camP.x += (Math.random() - 0.5) * q;
      this.camP.y += (Math.random() - 0.5) * q;
      this.sacude *= Math.exp(-dt * 9);
    }
    if (!fijo) {
      this.cam.position.copy(this.camP);
      this.cam.lookAt(this.mira);
    }
  }
}
const l_ = j => j.libre && j.inmune <= 0;
