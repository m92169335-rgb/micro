// Control de Claude: caminar, saltar, trepar, nadar, rodar, pelear, cubrirse, cargar cosas, agua, calor y camara.
import * as THREE from 'three';
import { V3, lim } from './jugador_comun.js';
import { buscaBorde, enSuelo, enAire, nadando, conImpulso, trepando, escalando } from './jugador_estados.js';
import { mueveCamara } from './jugador_camara.js';

const COMBO = { punetazo: 'punetazo2', punetazo2: 'patada2', corta: 'punetazo2' };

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
    this.pega(nombre);
  }
  pega(nombre) {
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
      if (!this.carga && buscaBorde(this)) {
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
      enSuelo(this, dt, x, z, palo);
    } else if (estado === 'aire') {
      enAire(this, dt, x, z);
    } else if (estado === 'nada') {
      nadando(this, dt, x, z);
    } else if (estado === 'rueda' || estado === 'desliza') {
      conImpulso(this, dt, estado);
    } else if (estado === 'trepa') {
      trepando(this, dt);
    } else if (estado === 'escala') {
      escalando(this, dt, z);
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
    return mueveCamara(this, dt, fijo);
  }
}
