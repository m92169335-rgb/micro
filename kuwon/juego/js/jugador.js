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
  golpe(n) {
    if (this.al.cine) {
      this.al.cine(n);
      return;
    }
    if (this.vehiculo) {
      return;
    }
    if (!this.libre) {
      return;
    }
    if (this.carga) {
      if (n === 'punetazo') {
        this.lanzar();
      }
      return;
    }
    if (this.apunta && this.arma === 'pistola') {
      if (n === 'punetazo') {
        this.disparar();
      }
      return;
    }
    const a = this.accion;
    if (a) {
      if (n === 'punetazo' && COMBO[a.n] && a.dado) {
        a.sigue = COMBO[a.n];
      } else if (n === 'patada' && a.dado) {
        a.sigue = 'patada';
      }
      return;
    }
    if (this.estado !== 'suelo' || this.bloquea) {
      return;
    }
    if (this.agachado) {
      const e = this.al.sorprende?.();
      if (!e) {
        return;
      }
      this.agachado = false;
      this.giro = this.meta = Math.atan2(e.x - this.pos.x, e.z - this.pos.z);
      n = 'silencioso';
    }
    if (this.agua < 0.03) {
      this.al.sed?.();
      return;
    }
    if (n === 'punetazo' && this.arma === 'cuchilla') {
      n = 'corta';
    }
    this.#pega(n);
  }
  #pega(n) {
    this.accion = { n, t: 0, dado: false };
    this.agua = Math.max(0, this.agua - 0.012);
    this.apunta = false;
    const e = this.al.enemigo?.(3.4);
    if (e && n !== 'silencioso') {
      const x = e.x - this.pos.x;
      const z = e.z - this.pos.z;
      const d = Math.hypot(x, z);
      const f = Math.max(0, d - 1.05 - (e.r > 1 ? 1.2 : 0)) * 7.5;
      this.giro = this.meta = Math.atan2(x, z);
      if (f > 0.5) {
        this.empuja = { x: (x / d) * f, z: (z / d) * f };
      }
    }
    this.rob.hacer(n, {
      fundido: 0.1,
      alTerminar: () => {
        this.accion = null;
      },
    });
    this.rob.sentir('enojo');
    this.rob.manos(n === 'corta' ? 'arma' : 'puno', 'puno');
    this.al.aire?.(n);
  }
  /** Un movimiento suelto que ocupa el cuerpo: saludar, tocar, abrazar... Devuelve promesa. */
  actua(n, { mano = 'suelta', otra = mano, al } = {}) {
    return new Promise(fin => {
      this.accion = { n, t: 0, dado: !al, gesto: true, al };
      this.apunta = false;
      this.rob.manos(mano, otra);
      this.rob.hacer(n, {
        fundido: 0.18,
        alTerminar: () => {
          if (this.accion?.n === n) {
            this.accion = null;
          }
          fin();
        },
      });
      if (this.rob.clips[n].queda || this.rob.clips[n].ciclo) {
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
  cubrirse(v) {
    if (v && (!this.libre || this.accion || !this.enTierra || this.carga)) {
      return;
    }
    if (v && !this.bloquea) {
      this.tb = 0;
      this.agachado = false;
      this.apunta = false;
    }
    this.bloquea = !!v;
  }
  empunar(a) {
    if (!this.armas[a] || this.arma === a || this.carga) {
      return false;
    }
    this.arma = a;
    this.al.arma?.(a);
    return true;
  }
  siguienteArma(d) {
    const l = ['manos', 'cuchilla', 'pistola'].filter(a => this.armas[a]);
    this.empunar(l[(l.indexOf(this.arma) + d + l.length) % l.length]);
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
  herir(d, x, z, { rompe = false } = {}) {
    if (this.inmune > 0 || !this.libre || this.estado === 'caido') {
      return 'nada';
    }
    const a = Math.atan2(x - this.pos.x, z - this.pos.z);
    const fr = Math.cos(a - this.giro) > 0.1;
    if (this.bloquea && fr && !rompe) {
      if (this.tb < 0.24) {
        this.sacude = 0.04;
        this.al.justo?.();
        return 'justo';
      }
      this.vida = Math.max(0.02, this.vida - d * 0.15);
      this.sacude = 0.03;
      this.v = -1.4;
      this.al.bloqueo?.();
      return 'bloqueo';
    }
    this.vida = Math.max(0, this.vida - d * (this.dureza ?? 1));
    this.inmune = 0.55;
    this.th = 7;
    this.sacude = 0.09;
    this.al.herida?.(d);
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
      this.empuja = { x: -Math.sin(a) * 2.6, z: -Math.cos(a) * 2.6 };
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
    const s = Math.sin(this.giro);
    const c = Math.cos(this.giro);
    const y0 = this.pos.y;
    for (const d of [0.45, 0.7]) {
      const x = this.pos.x + s * d;
      const z = this.pos.z + c * d;
      const h = this.m.altura(x, z, y0 + max - 0.55);
      const a = h - y0;
      if (a < min || a > max) {
        continue;
      }
      const h2 = this.m.altura(x + s * 0.4, z + c * 0.4, y0 + max - 0.55);
      if (Math.abs(h2 - h) > 0.35) {
        continue;
      }
      const q = ARRIBA.set(x + s * 0.25, h + 1.3, z + c * 0.25);
      if (!this.m.libre(q) || (this.m.z.agua !== undefined && h < this.m.z.agua - 0.4)) {
        continue;
      }
      this.sube = { x0: this.pos.x, y0, z0: this.pos.z, x: x + s * 0.22, y: h, z: z + c * 0.22, a };
      this.estado = 'trepa';
      this.te = 0;
      this.v = 0;
      this.vy = 0;
      this.agachado = false;
      this.accion = null;
      this.rob.hacer('trepa', { fundido: 0.12 });
      this.rob.manos('puno');
      if (a < 1.4) {
        this.rob.tc = 0.22;
      }
      this.al.trepa?.();
      return true;
    }
    return false;
  }
  /** Escalera de mano: e = { x, z, y0, y1, giro } con giro mirando hacia los peldanos. */
  subirEscala(e, arriba = false) {
    this.esca = e;
    this.estado = 'escala';
    this.v = 0;
    this.agachado = false;
    this.accion = null;
    this.giro = this.meta = e.giro;
    this.pos.set(e.x, arriba ? e.y1 - 1.7 : e.y0 + 0.05, e.z);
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
    const o = this.carga;
    if (!o) {
      return;
    }
    this.carga = null;
    this.rob.capa(null);
    o.alSoltar?.(o.objeto.position.clone(), vel);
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
        const f = this.dir(new V3());
        this.soltarCarga(f.multiplyScalar(9).add(new V3(0, 3, 0)));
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
    const k = this.tecla;
    const r = this.rob;
    const m = this.m;
    const l = this.libre;
    let x = l ? (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0) : 0;
    let z = l ? (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0) : 0;
    const pa = l && this.palo;
    if (pa) {
      x = pa.x;
      z = pa.z;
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
    const E = this.estado;
    if (this.vehiculo) {
      this.vehiculo.maneja(dt, x, z, this);
      this.#cuerpo(dt, false);
      return;
    }
    if (E === 'suelo') {
      this.#suelo(dt, x, z, pa);
    } else if (E === 'aire') {
      this.#aire(dt, x, z);
    } else if (E === 'nada') {
      this.#nada(dt, x, z);
    } else if (E === 'rueda' || E === 'desliza') {
      this.#impulso(dt, E);
    } else if (E === 'trepa') {
      this.#trepa(dt);
    } else if (E === 'escala') {
      this.#escala(dt, z);
    } else if (E === 'sentado') {
      r.actualizar(dt);
      if (r.actual === 'siente' && this.te > 0.7) {
        r.hacer('sentado', { fundido: 0.4 });
      }
      if ((x || z) && this.te > 0.9 && l) {
        this.estado = 'suelo';
        this.pos.set(...this.antesS);
        this.accion = { n: 'parase', t: 0, dado: true, gesto: true };
        r.hacer('parase', {
          fundido: 0.1,
          alTerminar: () => {
            this.accion = null;
          },
        });
      }
    } else {
      r.actualizar(dt);
    }
    r.raiz.rotation.y = this.giro;
    const enAgua = m.enAgua(this.pos.x, this.pos.z, this.pos.y);
    this.#cuerpo(dt, enAgua);
  }
  #suelo(dt, x, z, pa) {
    const k = this.tecla;
    const r = this.rob;
    const m = this.m;
    const hay = x || z;
    const enAgua = m.enAgua(this.pos.x, this.pos.z, this.pos.y);
    if (this.accion || (this.apunta && this.arma !== 'pistola')) {
      x = z = 0;
    }
    const corre =
      hay &&
      (k.ShiftLeft ||
        k.ShiftRight ||
        this.correPad ||
        (pa && Math.hypot(pa.x, pa.z) > 0.93 && !this.sinPrisa)) &&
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
    if (pa && !corre && meta) {
      meta *= lim(Math.hypot(pa.x, pa.z) * 1.4, 0.45, 1);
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
    const g0 = this.giro;
    if (this.meta !== undefined && !this.accion) {
      this.giro = lerpA(this.giro, this.meta, 1 - Math.exp(-dt * (corre ? 6.5 : 9)));
    }
    this.ladeo =
      (this.ladeo || 0) +
      (lim(
        (Math.atan2(Math.sin(this.giro - g0), Math.cos(this.giro - g0)) / Math.max(dt, 0.004)) *
          this.v *
          0.012,
        -0.2,
        0.2,
      ) -
        (this.ladeo || 0)) *
        (1 - Math.exp(-dt * 7));
    const dir = lado && (x || z) ? this.yaw + Math.atan2(-x, z) : this.giro;
    const dx = Math.sin(dir);
    const dz = Math.cos(dir);
    const ax = this.pos.x;
    const az = this.pos.z;
    this.pos.x += dx * this.v * dt;
    this.pos.z += dz * this.v * dt;
    if (this.empuja) {
      const e = this.empuja;
      const f = Math.exp(-dt * 7);
      this.pos.x += e.x * dt;
      this.pos.z += e.z * dt;
      e.x *= f;
      e.z *= f;
      if (Math.hypot(e.x, e.z) < 0.1) {
        this.empuja = null;
      }
    }
    m.resolver(this.pos, 0.3);
    const real = Math.hypot(this.pos.x - ax, this.pos.z - az) / Math.max(dt, 1e-4);
    const h = m.altura(this.pos.x, this.pos.z, this.pos.y);
    if (m.z && this.pos.y - h > 0.8 && !this.estrecho) {
      this.estado = 'aire';
      this.vy = 0;
      this.te = 0;
      this.yCae = this.pos.y;
      r.hacer('aire', { fundido: 0.25 });
      return;
    }
    this.pos.y += (h - this.pos.y) * (1 - Math.exp(-dt * 13));
    if (m.z?.nado && h < m.z.agua - 1.15) {
      this.#alAgua();
      return;
    }
    if (l_(this) && !enAgua && Math.abs(h - this.pos.y) < 0.1) {
      this.seguro.copy(this.pos);
    }
    if (!this.accion && (this.libre || this.auto)) {
      const mv = Math.abs(this.v) > 0.12;
      let n = 'quieto';
      if (this.bloquea) {
        n = 'bloquea';
      } else if (this.agachado) {
        n = mv ? 'sigilo' : 'agacharse';
      } else if (this.apunta && this.arma !== 'pistola') {
        n = 'apuntar';
      } else if (mv) {
        n = this.v > 2.7 ? 'correr' : 'caminar';
      }
      if (n !== r.actual) {
        r.hacer(n, {
          fundido: n === 'bloquea' ? 0.08 : n === 'correr' || r.actual === 'correr' ? 0.22 : 0.26,
        });
        const ar = this.arma !== 'manos' ? 'arma' : null;
        r.manos(
          n === 'apuntar' ? 'arma' : ar || (n === 'correr' || n === 'bloquea' ? 'puno' : 'suelta'),
          n === 'correr' || n === 'bloquea' ? 'puno' : 'suelta',
        );
        r.sentir(
          n === 'apuntar' || n === 'bloquea'
            ? 'enojo'
            : this.humor || (this.calor > 0.8 ? 'triste' : 'tranquilo'),
        );
      }
      if (!this.carga) {
        r.capa(this.apunta && this.arma === 'pistola' ? 'pistola' : this.empujando ? 'empujar' : null);
      }
    }
    const c = r.clips[r.actual];
    r.actualizar(
      dt,
      c.ciclo && c.vel
        ? lim(Math.max(real, Math.abs(this.v) * 0.3) / c.vel, 0.35, 1.6) * (lado && z < 0 ? -1 : 1)
        : 1,
    );
    if (c.ciclo && c.vel && this.v > 0.1) {
      const f = Math.floor(((((r.tc / c.dur) % 1) + 1) % 1) * 2);
      if (f !== this.paso) {
        this.paso = f;
        this.al.paso?.(r.actual, enAgua, h > 0.2 && h < 0.4);
      }
    }
    if (this.accion) {
      this.#accion(dt, Math.sin(this.giro), Math.cos(this.giro));
    }
    if (this.v > 0.5) {
      m.empujar(this.pos.x, this.pos.z, dx * dt * 2, dz * dt * 2, this.v * 0.5, 0.55);
    }
    r.apoya(
      m.z && !this.estrecho && this.enTierra ? (X, Z) => m.altura(X, Z, this.pos.y) : null,
      this.pos.y,
      dt,
    );
  }
  #accion(dt, dx, dz) {
    const a = this.accion;
    const r = this.rob;
    const c = r.clips[a.n];
    a.t += dt;
    if (a.dura && a.t > a.dura) {
      this.accion = null;
      a.al?.();
      return;
    }
    if (!a.dado && a.t > (c.impacto ?? 10) / 30) {
      a.dado = true;
      if (a.al) {
        a.al();
        return;
      }
      const pat = a.n.startsWith('patada');
      const d = pat ? 1.05 : 0.85;
      const g = this.m.empujar(this.pos.x + dx * d, this.pos.z + dz * d, dx, dz, pat ? 1.5 : 0.9, 1.35);
      const e = this.al.impacto?.(a.n, ALCANCE[a.n] || 1.1, FUERZA[a.n] * (this.fuerza || 1));
      if (g || e) {
        this.sacude = pat || e ? 0.06 : 0.03;
        this.al.pega?.(a.n, g || e);
      }
    }
    if (a.sigue && a.t > (c.impacto + 6) / 30 && this.agua > 0.03) {
      this.#pega(a.sigue);
    }
  }
  #aire(dt, x, z) {
    const m = this.m;
    const r = this.rob;
    this.vy -= G * dt;
    if (x || z) {
      this.meta = this.yaw + Math.atan2(-x, z);
      this.giro = lerpA(this.giro, this.meta, 1 - Math.exp(-dt * 3.5));
      this.v += (Math.max(this.v, 2.2) - this.v) * (1 - Math.exp(-dt * 4));
    }
    const ax = this.pos.x;
    const az = this.pos.z;
    this.pos.x += Math.sin(this.giro) * this.v * dt;
    this.pos.z += Math.cos(this.giro) * this.v * dt;
    this.pos.y += this.vy * dt;
    this.yCae = Math.max(this.yCae, this.pos.y);
    this.pos.y -= 0.32;
    m.resolver(this.pos, 0.3);
    this.pos.y += 0.32;
    const real = Math.hypot(this.pos.x - ax, this.pos.z - az) / Math.max(dt, 1e-4);
    if (real < this.v * 0.5) {
      if ((x || z) && this.te > 0.1 && !this.carga && this.#borde(2.0, 0.3)) {
        return;
      }
      this.v *= 0.8;
    }
    const h = m.altura(this.pos.x, this.pos.z, Math.max(this.pos.y - 0.35, -1e3));
    if (m.z?.nado && this.pos.y < m.z.agua - 0.7 && h < m.z.agua - 1.1) {
      this.al.chapuzon?.();
      this.#alAgua();
      return;
    }
    if (this.vy <= 0 && this.pos.y <= h) {
      const alto = this.yCae - h;
      this.pos.y = h;
      this.estado = 'suelo';
      this.vy = 0;
      this.al.aterriza?.(alto);
      if (alto > 5.5) {
        this.herir((alto - 5) * 0.16, this.pos.x, this.pos.z, { rompe: true });
      } else if (alto > 1.6 || this.v < 1) {
        this.accion = { n: 'aterriza', t: 0, dado: true, gesto: true, dura: alto > 2.5 ? 0.5 : 0.26 };
        r.hacer('aterriza', {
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
      (m.z?.agua !== undefined && !m.z.nado && this.pos.y < m.z.agua - 0.5)
    ) {
      this.pos.copy(this.seguro);
      m.pa = null;
      this.vy = 0;
      this.v = 0;
      this.estado = 'suelo';
      this.al.rescate?.();
    }
    r.actualizar(dt);
    r.apoya(null, 0, dt);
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
    const m = this.m;
    const r = this.rob;
    const W = m.z.agua;
    const rapido = this.tecla.ShiftLeft || this.correPad;
    this.v += ((x || z ? (rapido ? 2.7 : 1.6) : 0) - this.v) * (1 - Math.exp(-dt * 2.5));
    if (x || z) {
      this.meta = this.yaw + Math.atan2(-x, z);
      this.giro = lerpA(this.giro, this.meta, 1 - Math.exp(-dt * 3));
    }
    this.pos.x += Math.sin(this.giro) * this.v * dt;
    this.pos.z += Math.cos(this.giro) * this.v * dt;
    m.resolver(this.pos, 0.34);
    const h = m.altura(this.pos.x, this.pos.z, this.pos.y + 0.3);
    const n = this.v > 0.4 ? 'nada' : 'flota';
    const y = W - (n === 'nada' ? 0.42 : 0.8) + Math.sin(this.te * 1.7) * 0.03;
    this.pos.y += (y - this.pos.y) * (1 - Math.exp(-dt * 4));
    if (r.actual !== n) {
      r.hacer(n, { fundido: 0.5 });
    }
    r.actualizar(dt, n === 'nada' ? lim(this.v / 1.5, 0.5, 1.7) : 1);
    r.apoya(null, 0, dt);
    if (n === 'nada') {
      const f = Math.floor(r.tc / r.clips.nada.dur);
      if (f !== this.braz) {
        this.braz = f;
        this.al.brazada?.();
      }
    }
    if (h > W - 1.02) {
      this.estado = 'suelo';
      this.v = Math.min(this.v, 1);
    }
  }
  #impulso(dt, E) {
    const m = this.m;
    const r = this.rob;
    const rueda = E === 'rueda';
    const T = rueda ? 0.74 : 1.0;
    const v = rueda ? 5.4 * Math.sqrt(Math.max(0.05, 1 - (this.te / T) * 0.8)) : this.vd;
    const s = Math.sin(this.giro);
    const c = Math.cos(this.giro);
    this.pos.x += s * v * dt;
    this.pos.z += c * v * dt;
    m.resolver(this.pos, 0.3);
    const h = m.altura(this.pos.x, this.pos.z, this.pos.y);
    if (m.z && this.pos.y - h > 0.9) {
      this.estado = 'aire';
      this.vy = 0;
      this.te = 0;
      this.v = v;
      this.yCae = this.pos.y;
      r.hacer('aire', { fundido: 0.2 });
      return;
    }
    const cae = (this.pos.y - h) / Math.max(dt, 0.004);
    this.pos.y += (h - this.pos.y) * (1 - Math.exp(-dt * 14));
    r.actualizar(dt, rueda ? 1.26 : 1);
    r.apoya(null, 0, dt);
    if (m.z?.nado && h < m.z.agua - 1.15) {
      this.#alAgua();
      return;
    }
    if (!rueda) {
      this.vd += (cae > 0.6 ? cae * 0.9 : -5.5) * dt;
      if (this.te > 0.35 && (this.vd < 2.2 || this.te > 6)) {
        this.estado = 'suelo';
        this.v = Math.max(1, this.vd);
      }
    } else if (this.te > T) {
      this.estado = 'suelo';
      this.v = this.quiere ? 3 : 0.6;
    }
  }
  #trepa(dt) {
    const s = this.sube;
    const r = this.rob;
    const T = s.a < 1.4 ? 0.72 : 1.05;
    const u = lim(this.te / T);
    const a = lim(u / 0.55);
    const b = lim((u - 0.45) / 0.5);
    const k = q => q * q * (3 - 2 * q);
    this.pos.set(
      s.x0 + (s.x - s.x0) * k(b),
      s.y0 + (s.y - s.y0) * k(a) * (0.86 + 0.14 * k(b)),
      s.z0 + (s.z - s.z0) * k(b),
    );
    r.actualizar(dt, 1.08);
    r.apoya(null, 0, dt);
    if (u >= 1) {
      this.pos.y = s.y;
      this.m.pa = null;
      this.estado = 'suelo';
      this.v = 0.4;
    }
  }
  #escala(dt, z) {
    const e = this.esca;
    const r = this.rob;
    const v = z * 1.25;
    this.pos.y += v * dt;
    r.actualizar(dt, (v / 1.2) * 1.3);
    r.apoya(null, 0, dt);
    const f = Math.floor(this.pos.y / 0.32);
    if (f !== this.pel) {
      this.pel = f;
      if (v) {
        this.al.peldano?.();
      }
    }
    if (this.pos.y > e.y1 - 1.55 && z > 0) {
      this.sube = {
        x0: this.pos.x,
        y0: this.pos.y,
        z0: this.pos.z,
        x: e.x + Math.sin(e.giro) * 0.75,
        y: e.y1,
        z: e.z + Math.cos(e.giro) * 0.75,
        a: 1.6,
      };
      this.estado = 'trepa';
      this.te = 0;
      r.hacer('trepa', { fundido: 0.15 });
    } else if (this.pos.y <= e.y0 && z < 0) {
      this.pos.y = e.y0;
      this.estado = 'suelo';
      this.v = 0;
    }
  }
  /** Agua, calor, danos y luces: pasa siempre, haga lo que haga. */
  #cuerpo(dt, enAgua) {
    const r = this.rob;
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
    r.nivel = this.agua;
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
    r.dano = 1 - this.vida;
    r.calor = this.calor;
    r.inclina = this.enTierra ? this.ladeo || 0 : 0;
    const o = this.apunta && r.actual === 'apuntar' ? 60 : 0;
    this.linterna.intensity += (o - this.linterna.intensity) * (1 - Math.exp(-dt * 8));
    if (this.linterna.intensity > 0.1) {
      const w = r.huesos.munecaD.getWorldPosition(new V3());
      this.linterna.position
        .copy(w)
        .addScaledVector(new V3(Math.sin(this.giro), 0, Math.cos(this.giro)), 0.22);
      this.linterna.target.position.copy(w).add(this.dir(new V3()).multiplyScalar(6));
      this.linterna.target.updateMatrixWorld();
    }
    r.vista =
      this.libre && this.enTierra && !this.accion
        ? [
            lim(Math.atan2(Math.sin(this.yaw - this.giro), Math.cos(this.yaw - this.giro)), -0.85, 0.85),
            lim(this.pit, -0.5, 0.45),
          ]
        : null;
    if (
      r.vista &&
      Math.abs(Math.atan2(Math.sin(this.yaw - this.giro), Math.cos(this.yaw - this.giro))) > 1.9
    ) {
      r.vista = null;
    }
    if (this.carga) {
      r.raiz.updateMatrixWorld(true);
      const a = r.huesos.munecaD.getWorldPosition(new V3());
      const b = r.huesos.munecaI.getWorldPosition(new V3());
      const ob = this.carga.objeto;
      ob.position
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
      ob.rotation.y = this.giro;
    }
  }
  dir(v) {
    const c = Math.cos(this.pit);
    return v.set(Math.sin(this.yaw) * c, Math.sin(this.pit), Math.cos(this.yaw) * c);
  }
  camara(dt, fijo) {
    const f = this.dir(new V3());
    const d = new V3(-Math.cos(this.yaw), 0, Math.sin(this.yaw));
    const ap = this.apunta && this.libre;
    const E = this.estado;
    const alto =
      this.vehiculo?.camAlto ??
      (this.agachado || E === 'desliza' || E === 'rueda'
        ? 1.12
        : E === 'nada'
          ? 1.05
          : E === 'sentado'
            ? 1.15
            : E === 'caido'
              ? 0.7
              : 1.5);
    this.alto = this.alto === undefined ? alto : this.alto + (alto - this.alto) * (1 - Math.exp(-dt * 7));
    const D = this.vehiculo?.camDist ?? (ap ? 1.75 : this.dist + lim((this.v - 3) * 0.12, 0, 0.5));
    this.dr = this.dr === undefined ? D : this.dr + (D - this.dr) * (1 - Math.exp(-dt * 6));
    // la altura sigue al cuerpo con suavidad: los escalones no sacuden la vista
    this.cy =
      this.cy === undefined || Math.abs(this.cy - this.pos.y) > 2.5 || this.estrecho
        ? this.pos.y
        : this.cy + (this.pos.y - this.cy) * (1 - Math.exp(-dt * 16));
    const c0 = new V3(this.pos.x, this.cy + this.alto, this.pos.z);
    const lado = this.vehiculo ? 0 : ap ? 0.48 : 0.32;
    const o = c0.clone();
    const p = new V3();
    const pared = q =>
      !this.m.libre(q) || (!this.m.z && this.pos.z > -5.6 && q.z < -5.5 && Math.abs(q.x) < 1.9 && q.y < 3.6);
    for (let s = 0.08; s <= lado; s += 0.08) {
      p.copy(c0).addScaledVector(d, s + 0.1);
      if (pared(p)) {
        break;
      }
      o.copy(c0).addScaledVector(d, s);
    }
    let L = this.dr;
    if (!this.vehiculo?.camLibre) {
      for (let s = 0.2; s <= this.dr; s += 0.09) {
        p.copy(o).addScaledVector(f, -s);
        if (pared(p) || pared(p.addScaledVector(d, 0.1)) || pared(p.addScaledVector(d, -0.2))) {
          L = Math.max(0.42, s - 0.2);
          break;
        }
      }
    }
    this.dl = this.dl === undefined || L < this.dl ? L : this.dl + (L - this.dl) * (1 - Math.exp(-dt * 4));
    this.camP.copy(o).addScaledVector(f, -this.dl);
    this.mira.copy(o).addScaledVector(f, 4);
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
