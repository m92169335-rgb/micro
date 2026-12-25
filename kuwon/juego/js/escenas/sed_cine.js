// "La Sed": todos los pueblos llegan por el agua. La musica manda; cada quien entra con un instrumento.
import * as THREE from 'three';
import { aire } from '../cielo.js';
import { Chispas, Marco } from '../cine.js';
import { dice, garganta } from '../companero.js';
import { prestaFoco, regresaFoco } from '../focos.js';
import { ALBA, ANTES, CENTRO, CLAUDE, GOLPES, M, TOMAS } from './sed_tomas.js';
import { Luces, Tropa, mar, ojos, piso } from './sed_tropa.js';

const lim = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const suave = (a, b, x) => {
  const k = lim((x - a) / (b - a));
  return k * k * (3 - 2 * k);
};
const mez = (a, b, k) => a + (b - a) * k;
const NOCHE = 2.2;
const AMANECE = 6.35;
const ESPERA = 14; // si nadie baja el puno, Kiwi baja la cabeza primero
/** Todo lo que sale en la escena: se carga con el mundo, no a media funcion. */
export const ELENCO = 'humano_cara kiwi cachorro madre barco isla_a isla_b velero asoma kerenn mbolu coloso odre espira tronco titan raices_a raices_b preso helice cuenco'.split(' ');

export class CineSed {
  /** humano: el actor que te acompana. si(clave): que pueblos vienen. */
  constructor(t, { humano, nombre, si }) {
    Object.assign(this, { t, h: humano, N: nombre, r: 0, u: -ANTES, dado: null });
    const J = (this.J = t.jug);
    this.son = t.son;
    this.lista = new Promise(f => {
      this.listo = f;
    });
    this.hechos = new Set();
    this.fov0 = t.cam.fov;
    this.d0 = aire.uDens.value;
    this.marco = new Marco();
    this.marco.nota('Espacio: saltar');
    this.#prepara(J);
    this.tropa = new Tropa(t, si);
    this.barcas = si('islas') ? new Luces(t.esc, mar(), { color: [2.6, 1.35, 0.5], tam: 620, vel: 4.2 }) : null;
    this.ojos = new Luces(t.esc, ojos(), { color: [0.55, 2.6, 0.35], tam: 230 });
    this.chispas = new Chispas(t.esc, 420, '3.6,1.5,.42', 5);
    this.agua = new Chispas(t.esc, 700, '.55,1.5,1.9', 7);
    this.rivales = GOLPES.map((g, i) => Object.assign(this.#actor('cachorro'), { g, i_: i, luz: 2.8 }));
    this.madre = this.#actor('madre', { luz: 3 });
    this.kiwi = this.#actor('kiwi');
    this.cuenco = this.#actor('cuenco');
    this.bebe = this.#actor('cachorro', { luz: 1.6 });
    this.odre = si('kirks') ? this.#actor('odre') : null;
    t.locales()?.presta();
    this.luz = prestaFoco(0xffd2a2, 15, 1.5);
    this.luz2 = prestaFoco(0x8fe0ff, 60, 1.3);
    this.gota = this.#gota();
    this.vacio = new Set();
    this.#musica();
    J.al.cine = () => this.#boton();
    t.camara = c => this.camara(c);
  }
  #prepara(J) {
    const { t } = this;
    t.calla();
    J.accion = null;
    J.agachado = J.apunta = J.bloquea = false;
    J.libre = false;
    J.v = 0;
    J.rob.manos('suelta');
    J.rob.sentir('tranquilo');
    J.rob.hacer('quieto', { fundido: 0.01 });
    J.mudar(t.mundo, CENTRO - 57, 0, -Math.PI / 2, 7.3);
    t.zona.cielo.hora = NOCHE;
    this.meta0 = t.vida.meta;
    t.vida.meta = 0;
    t.vida.muda = true;
    for (const e of t.vida.l.filter(o => ['pasea', 'platica', 'fijo'].includes(o.rol))) {
      t.saca(e);
    }
  }
  #actor(k, ex = {}) {
    return Object.assign(this.t.actor(k, CENTRO, -80, 0, 0, { r: 0, vuela: true, sinMancha: true }), ex);
  }
  #gota() {
    const g = new THREE.Group();
    const agua = new THREE.MeshBasicMaterial({ color: 0xbfe9ff });
    const bola = new THREE.Mesh(new THREE.SphereGeometry(0.03, 16, 12), agua);
    bola.scale.y = 1.5;
    const aro = new THREE.Mesh(
      new THREE.RingGeometry(0.94, 1, 72).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0x9fd8f0, transparent: true, depthWrite: false, side: THREE.DoubleSide }),
    );
    g.add(bola, aro);
    Object.assign(this, { bola, aro });
    this.t.esc.add(g);
    return g;
  }
  #musica() {
    const { son, t } = this;
    if (!son.c) {
      return;
    }
    son.mus?.g.gain.setTargetAtTime(0, son.c.currentTime, 0.25);
    this.espera = Promise.all([t.miSed.prepara(), t.miAlba.prepara()]).then(([a, b]) => {
      this.mi = a ? t.miSed : null;
      this.mi2 = b ? t.miAlba : null;
      this.espera = null;
    });
  }
  una(k, s, f) {
    if (this.u >= s && !this.hechos.has(k)) {
      this.hechos.add(k);
      f();
    }
  }
  di(k, s, texto, dura, quien) {
    this.una(k, s, () => {
      this.t.decir(texto, dura, quien);
      if (quien) {
        dice(this.son, texto, 0.9);
      }
    });
  }
  #boton() {
    if (this.pide) {
      this.#baja('yo');
    }
  }
  saltar() {
    if (this.fuera || this.r < 1) {
      return;
    }
    this.fuera = true;
    this.t.calla();
    this.mi?.fin(0.25);
    this.mi2?.fin(0.25);
    this.t.fundir('negro', 1, 0.8).then(() => this.listo());
  }

  // ---------- el reloj
  actualizar(dt) {
    if (this.fuera || this.espera) {
      return;
    }
    this.r += dt;
    if (this.alba !== undefined) {
      this.#amanecer(dt);
      return;
    }
    this.u += dt;
    if (this.mi?.src && this.u < M.fin) {
      const d = this.mi.seg - this.u; // la cancion manda; la imagen la alcanza
      if (d > 0.06) {
        this.u += Math.min(d, d > 0.4 ? d : dt);
      }
    }
    this.una('cancion', 0, () => this.mi?.toca(this.u, 0.95, 0.02));
    const { u } = this;
    this.#cielo(u);
    this.#principio(u);
    this.#pelea(u);
    this.tropa.actualizar(u, this.vacio);
    this.#claude(u, dt);
    this.#humano(u);
    this.#salpica(u);
    this.#palabras(u);
    this.#final(u, dt);
    this.chispas.paso(dt);
    this.agua.paso(dt);
  }
  #cielo(u) {
    const { t } = this;
    const negro = t.efe.mF.uniforms.negro;
    if (u < -2) {
      negro.value = 1 - suave(-ANTES, -ANTES + 3, u);
    }
    this.una('claro', -2, () => {
      negro.value = 0;
    });
    const niebla = suave(M.africa - 5, M.africa + 1, u) * (1 - suave(M.africa + 8, M.africa + 20, u));
    aire.uDens.value = this.d0 * (0.8 + 3.4 * niebla);
    if (this.barcas) {
      this.barcas.u.u.value = u;
      this.barcas.u.fuerza.value = 0.75 - 0.55 * niebla;
    }
    this.ojos.u.u.value = u;
    this.ojos.u.fuerza.value = 1 - 0.75 * suave(M.guerra + 4, M.guerra + 12, u) + 0.5 * suave(M.apaga - 1, M.apaga, u);
  }
  #principio(u) {
    const cae = -4.4;
    const toca = -3.6;
    const k = (u - cae) / (toca - cae);
    this.bola.visible = u > cae && u < toca;
    this.gota.position.set(CENTRO - 97.6, 0, 1.9);
    this.bola.position.y = 1.7 - 1.62 * k * k;
    this.aro.visible = u > toca && u < toca + 3.4;
    this.aro.position.y = 0.1;
    this.aro.scale.setScalar(0.05 + Math.max(0, u - toca) * 0.7);
    this.aro.material.opacity = 0.8 * (1 - lim((u - toca) / 3.4));
    this.una('gota', toca, () => {
      this.son.tono?.(0, 0.5, 1250, 0.16, 'sine', 1.6, 0.002, 640);
      this.agua.salta(CENTRO - 97.6, 0.12, 1.9, 14, 0.7);
    });
    this.una('nota', 4, () => this.marco.nota(''));
  }

  // ---------- Claude
  #claude(u, dt) {
    const { J } = this;
    const R = J.rob;
    const [, x_, z] = CLAUDE.en(u);
    const x = u < 0 ? -76 : x_; // al principio espera junto al agua
    const [, x2, z2] = CLAUDE.en(u + 0.08);
    const v = Math.hypot(x2 - x_, z2 - z) / 0.08;
    let yaw = -Math.PI / 2;
    if (u > M.calla - 1.6) {
      yaw = mez(-Math.PI / 2, Math.PI / 2, suave(M.calla - 1.6, M.calla - 0.3, u));
    }
    if (u > M.guerra && v > 0.4) {
      yaw = Math.atan2(x2 - x_, z2 - z);
    }
    const g = GOLPES.find(q => u > q[0] - q[2] && u < q[0] + 0.62);
    if (g) {
      if (this.golpe !== g) {
        this.golpe = g;
        R.hacer(g[1], { fundido: 0.08 });
        R.manos('puno');
        this.son.aire(/patada/.test(g[1]) ? 'patada' : 'punetazo');
      }
      yaw = Math.atan2(g[3][0], g[3][2]);
    } else if (u < M.apaga - 2.2) {
      this.golpe = null;
      const n = u > M.guerra && v > 1.1 ? 'correr' : u > M.guerra + 3 ? 'bloquea' : 'quieto';
      if (R.actual !== n) {
        R.hacer(n, { fundido: 0.22 });
      }
      J.v = n === 'correr' ? v : 0;
    } else {
      J.v = 0;
      yaw = Math.PI / 2;
      this.una('guardia', M.apaga - 2.2, () => {
        R.hacer('bloquea', { fundido: 0.3 });
        R.manos('puno');
      });
    }
    const antes = this.yaw ?? yaw;
    this.yaw = antes + Math.atan2(Math.sin(yaw - antes), Math.cos(yaw - antes)) * (1 - Math.exp(-dt * 14));
    J.pos.set(x + CENTRO, piso(x), z);
    J.giro = J.meta = this.yaw;
    J.vy = 0;
    J.estado = 'suelo';
    J.accion = null;
    J.libre = false;
    R.vista = null;
    this.una('sorpresa', 9, () => R.sentir('sorpresa'));
    this.una('feliz', 33, () => R.sentir('feliz'));
    this.una('serio', M.calla, () => R.sentir('enojo'));
    // luz de cara, y un resplandor que viene del mar
    const cara = u < 0 ? 26 : u < M.calla ? 7 * suave(-2, 2, u) : u < M.guerra ? 5 : 11;
    this.luz.position.set(x + CENTRO + (u < M.calla ? -2.2 : 1.6), piso(x) + 2.6, z + (u < M.calla ? 1.3 : 2.4));
    this.luz.intensity = cara;
    const perro = this.tropa.titan ? suave(82.5, 83, u) * (1 - suave(88.2, 88.8, u)) : 0;
    const k = suave(M.kirks, M.kirks + 4, u) * (1 - suave(M.todos, M.todos + 4, u));
    const e = suave(M.calla, M.guerra, u);
    const w = suave(M.guerra, M.guerra + 2.5, u); // en la batalla, luz de luna que sigue a Claude
    this.luz2.color.set(w > 0 ? 0xc4d8ff : e > 0 ? 0x9dff70 : 0x8fe0ff);
    this.luz2.distance = w > 0 ? 130 : 60;
    this.luz.distance = w > 0 ? 26 : 15;
    this.luz2.position.set(CENTRO + (e > 0 ? 6 : -96), e > 0 ? 13 : 12, e > 0 ? 0 : 27);
    this.luz2.intensity = e > 0 ? 110 * e : 90 * k;
    if (perro > 0) { // luz calida para el perro gigante
      const p = this.tropa.titan;
      this.luz2.color.set(0xffd9a8);
      this.luz2.position.set(p.x + 7, p.y + 9, p.z - 10);
      this.luz2.intensity = 150 * perro;
    }
    if (w > 0) {
      const [, , , , mx, , mz] = this.#toma(u);
      this.luz2.position.set(mx + CENTRO - 14, 32, mz - 10);
      this.luz2.intensity = 150 * w * (1 - 0.6 * suave(M.apaga - 1, M.fin, u));
    }
  }
  /** Los que le toca pelear a Claude: corren hacia el, reciben y vuelan. */
  #pelea(u) {
    const { t } = this;
    for (const e of this.rivales) {
      const [s, golpe, , [vx, vy, vz]] = e.g;
      const [, x, z] = CLAUDE.en(s);
      const largo = Math.hypot(vx, vz);
      const dx = vx / largo;
      const dz = vz / largo;
      const f = u - s;
      if (f < -2.2 || f > 2.4) {
        e.y = -80;
        continue;
      }
      if (f < 0) {
        const d = 1.25 + -f * 9;
        e.x = x + dx * d + CENTRO;
        e.z = z + dz * d;
        e.y = 7 + (f > -0.4 ? Math.sin(((f + 0.4) / 0.4) * Math.PI) * 0.7 + 0.35 * ((f + 0.4) / 0.4) : 0);
        e.yaw = Math.atan2(-dx, -dz);
        e.v = 9;
        e.incl = f > -0.4 ? -0.3 : 0;
        e.lado = 0;
        t.clip(e, 'correr', 0.1);
        continue;
      }
      this.una(`pega${e.i_}`, s, () => {
        this.son.pega(/patada/.test(golpe) ? 'patada' : 'punetazo');
        this.J.sacude = 0.12;
        this.chispas.salta(x + dx + CENTRO, 8.3, z + dz, 42, 7);
      });
      e.x = x + dx * 1.25 + vx * f + CENTRO;
      e.z = z + dz * 1.25 + vz * f;
      e.y = Math.max(7.1, 7.35 + vy * f - 7.5 * f * f);
      const gira = Math.min(f, (vy + 0.5) / 7.5);
      e.incl = -gira * 6;
      e.lado = gira * 3;
      e.luz = Math.max(0.2, 2.8 - f * 3);
    }
  }
  #humano(u) {
    const { h, t } = this;
    let x = u < 0 ? -75.4 : -57.6;
    let z = 1.55;
    let yaw = -Math.PI / 2;
    let n = u > 26 && u < 34 ? 'cielo' : 'quieto';
    h.v = 0;
    if (u > M.calla - 1) {
      yaw = Math.PI / 2;
      n = 'miedo';
    }
    if (u > M.guerra) {
      const k = lim((u - M.guerra - 0.4) / 20);
      x = mez(-57.6, -13.8, k);
      z = mez(1.55, -5.6, k) + Math.sin(k * Math.PI) * 5;
      n = k < 1 ? 'correr' : 'bloquea';
      h.v = k < 1 && k > 0 ? 3.4 : 0;
      if (u > 122) {
        yaw = -2.4;
        const c = Math.floor((u - 122) / 1.92);
        const suyo = ['bloquea', 'punetazo', 'patada', 'bloquea', 'derribo', 'levanta', 'punetazo', 'patada2'];
        n = suyo[c % 8];
      }
      if (u > 135) {
        const q = suave(135, 140, u);
        x = mez(-13.8, -2.4, q);
        z = mez(-5.6, -2.6, q);
        yaw = Math.PI / 2 - 0.2;
        n = q < 1 ? 'correr' : 'bloquea';
        h.v = q < 1 ? 3 : 0;
      }
      if (u > M.apaga - 1) {
        n = 'miedo';
      }
    }
    h.x = x + CENTRO;
    h.z = z;
    h.y = piso(x);
    h.yaw = yaw;
    t.clip(h, n, 0.25);
  }
  /** Agua que escurre, pisadas de gigante y chispas de la batalla. */
  #salpica(u) {
    const { tropa, agua, J } = this;
    if (this.r - (this.rs || 0) < 0.09) {
      return;
    }
    this.rs = this.r;
    tropa.colosos.forEach((e, i) => {
      const s = u - e.sale;
      if (s > 0 && s < 9) {
        const a = u * 7.7 + i;
        agua.salta(e.x + Math.sin(a) * 6, e.y + 24 + 6 * Math.sin(a * 1.7), e.z + Math.cos(a) * 6, 16, 5);
        agua.salta(e.x + Math.sin(a) * 9, 0.4, e.z + Math.cos(a) * 9, 10, 8);
      }
      this.una(`brama${i}`, e.sale + 2.4, () => {
        this.son.habla('titan', i ? 5 : 0);
        J.sacude = i ? 0.05 : 0.1;
      });
      [117.4, 125, 132.2, 139.8].forEach((s, j) => {
        if (j % 2 === i % 2 && i < 2 && (i ? s > 130 : s < 130)) {
          this.una(`aplasta${s}`, s + 1.1, () => {
            this.son.cuerpo('justo');
            this.son.ruido?.(0, 0.9, 90, 0.8, 0.6, 'lowpass', 0.8, 40);
            J.sacude = 0.16;
            const fx = e.x + Math.sin(e.yaw) * 17;
            const fz = e.z + Math.cos(e.yaw) * 17;
            agua.salta(fx, 8, fz, 180, 13);
            this.chispas.salta(fx, 8, fz, 90, 10);
          });
        }
      });
    });
    if (tropa.titan && u > 83 && u < 88) {
      agua.salta(tropa.titan.x, Math.max(0.3, tropa.titan.y), tropa.titan.z, 26, 6);
    }
    this.una('ladra', 87.6, () => tropa.titan && this.son.habla('titan', 0));
    if (u > M.guerra + 4 && u < M.apaga - 0.5) {
      const e = tropa.lobos[Math.floor(u * 11.3) % tropa.lobos.length];
      this.chispas.salta(e.x, e.y + 1, e.z, 14, 5);
      if (Math.floor(u * 2.1) !== this.go) {
        this.go = Math.floor(u * 2.1);
        this.son.ruido?.(0, 0.06, 1500, 0.8, 0.06, 'bandpass', 0.6);
      }
    }
  }
  #palabras(u) {
    const { tropa, N } = this;
    if (u > M.calla) {
      return;
    }
    this.di('h1', -1.4, 'Claude… el mar está prendido.', 3, N);
    if (this.barcas) {
      this.di('c1', 14, 'Son los de las islas. Trajeron a todos.', 3.2);
      this.di('h2', 27, '¿Vienen por nosotros?', 2.4, N);
      this.di('c2', 30.4, 'Vienen por agua. Como todos.', 3);
    }
    if (tropa.velas.length) {
      this.di('a1', 49, 'Tres velas de tres colores. Nunca habían navegado juntas.', 4);
    }
    if (tropa.colosos.length) {
      this.di('k1', 72.5, 'Los Kirks no salían del fondo desde hace mil años.', 3.8);
    }
    if (tropa.titan) {
      this.di('t1', 86, 'Se acordó de mí.', 2.2);
    }
    this.di('c3', 93.4, tropa.gente.length > 60 ? 'Mira cuántos somos.' : 'No somos muchos. Somos.', 3);
  }

  // ---------- la decision
  #final(u, dt) {
    const { t, kiwi, madre } = this;
    this.una('viento', M.calla + 0.1, () => this.son.ruido?.(0, 3, 240, 0.7, 0.05, 'lowpass', 0.4, 140));
    this.una('grita', M.guerra - 0.75, () => garganta(this.son, [[150, 210, 0.7]], 0.9));
    if (u < 143.4) {
      return;
    }
    // la madre se lanza; Kiwi llega antes
    const km = suave(143.4, M.apaga - 0.5, u);
    madre.x = CENTRO + mez(24, 6.6, km);
    madre.z = mez(5, 1.2, km);
    madre.y = 7;
    madre.yaw = -Math.PI / 2;
    madre.v = 6;
    t.clip(madre, km < 1 ? 'correr' : 'quieto', 0.2);
    const kk = suave(144.6, M.apaga, u);
    kiwi.x = CENTRO + mez(13, 2.35, kk);
    kiwi.z = mez(-9, -1, kk);
    kiwi.y = 7;
    kiwi.yaw = kk < 0.9 ? Math.atan2(-10.65, 8) : -Math.PI / 2;
    kiwi.v = 6;
    if (!this.dado) {
      t.clip(kiwi, kk < 1 ? 'correr' : 'quieto', 0.2);
    }
    this.una('alto', M.apaga - 0.2, () => {
      this.son.habla('perro');
      this.J.sacude = 0.06;
    });
    this.una('triste', M.apaga + 1, () => this.J.rob.sentir('triste'));
    this.di('kw', M.fin - 0.6, 'Unidad cero siete. Nosotros también tenemos sed.', 4, 'General Kiwi');
    if (u > M.fin + 3.6 && !this.dado) {
      if (!this.pide) {
        this.pide = true;
        this.te = 0;
        this.marco.pide(true, 'Bajar el puño');
      }
      if ((this.te += dt) > ESPERA) {
        this.#baja('kiwi');
      }
    }
    if (this.dado) {
      this.tb += dt;
      const { tb } = this;
      this.luego('todos', tb > 1.4, () => {
        this.tropa.lobos.forEach((e, i) => i % 4 && t.clip(e, 'reverencia', 0.9));
        t.clip(madre, 'reverencia', 0.9);
        t.clip(kiwi, 'sentado', 0.5);
      });
      this.luego('dicho', tb > 1.7, () => t.decir(this.dado === 'yo' ? 'Entonces siéntense.' : '…Ven. Hay para todos.', 3));
      this.luego('funde', tb > 4.6, () => t.fundir('negro', 1, 1.5).then(() => !this.fuera && this.#abreAlba()));
    }
  }
  luego(k, si, f) {
    if (si && !this.hechos.has(k)) {
      this.hechos.add(k);
      f();
    }
  }
  #baja(quien) {
    const { J, t } = this;
    this.pide = false;
    this.marco.pide(false);
    this.dado = quien;
    this.tb = 0;
    J.rob.hacer('quieto', { fundido: 0.9 });
    J.rob.manos('abierta');
    J.rob.sentir('tranquilo');
    if (quien === 'kiwi') {
      t.clip(this.kiwi, 'echado', 0.6);
    }
    t.apunta({ sed: quien });
  }

  // ---------- nadie celebra
  #abreAlba() {
    const { t, J, tropa, kiwi, madre, cuenco, bebe, odre, h } = this;
    this.alba = 0;
    t.zona.cielo.hora = AMANECE;
    aire.uDens.value = this.d0;
    this.ojos.o.visible = false;
    if (this.barcas) {
      this.barcas.u.fuerza.value = 0.35;
    }
    tropa.amanece();
    const pon = (e, x, z, clip, mx = 0, mz = 0) => {
      if (!e) {
        return;
      }
      Object.assign(e, { x: x + CENTRO, y: 7, z, yaw: Math.atan2(mx - x, mz - z), v: 0, incl: 0, lado: 0 });
      t.clip(e, clip, 0.01);
    };
    for (const e of [...tropa.gente, ...tropa.lobos]) { // que nadie tape el cuenco
      const x = e.x - CENTRO;
      if (Math.hypot(x, e.z) < 6.5 || (x < 2 && x > -16 && Math.abs(e.z - 3) < 5)) {
        e.z += e.z < 1 ? -9 : 9;
      }
    }
    pon(cuenco, 0, 0, 'quieto', 0, 1);
    pon(h, -1.25, -0.35, 'sentado2');
    pon(bebe, 0.35, -1.75, 'reverencia');
    pon(odre, 1.75, 0.3, 'quieto');
    pon(kiwi, -0.9, -2.1, 'echado');
    pon(madre, 4.4, -3.2, 'quieto');
    for (const e of this.rivales) {
      e.y = -80;
    }
    J.mudar(t.mundo, CENTRO - 0.55, 1.35, 0, 7.3);
    J.giro = J.meta = Math.atan2(0.55, -1.35);
    J.v = 0;
    J.rob.hacer('rodilla', { fundido: 0.01 });
    J.rob.manos('abierta');
    this.luz.position.set(CENTRO + 0.4, 8.6, 2.6);
    this.luz.intensity = 3.2;
    this.luz2.intensity = 0;
    this.mi?.fin(0.1);
    this.mi2?.toca(0, 0.9, 0.6);
    t.fundir('negro', 0, 2.2);
  }
  #amanecer(dt) {
    this.alba += dt;
    const { alba: a, t, tropa } = this;
    if (this.barcas) {
      this.barcas.u.u.value = 90;
    }
    tropa.colosos.forEach((e, i) => {
      e.y = -8.5 + 0.35 * Math.sin(a * 0.6 + i * 2);
      t.clip(e, 'quieto', 1);
    });
    this.luego('al1', a > 3.4, () => t.decir('Nadie ganó.', 2.6));
    this.luego('al2', a > 7, () => t.decir('Un litro. Alcanzó para cuatro.', 3));
    this.luego('al3', a > 12, () => {
      t.decir('Está fría.', 2.2, this.N);
      dice(this.son, 'Está fría', 0.95);
    });
    this.luego('al4', a > 19, () => t.decir('Falta ir por la que se bebe el mar.', 3.4));
    this.luego('ne', a > 28.6, () => t.fundir('negro', 1, 2.4));
    if (a > 31.4) {
      this.fuera = true;
      this.listo();
    }
  }

  #toma(reloj, l = TOMAS) {
    let i = l.length - 1;
    while (l[i].a > reloj) {
      i--;
    }
    return l[i].t.en(reloj);
  }
  camara(cam) {
    const reloj = this.alba ?? this.u;
    const l = this.alba === undefined ? TOMAS : ALBA;
    const q = this.#toma(reloj, l);
    const { r, J } = this;
    const s = J.sacude || 0;
    J.sacude = s * 0.9;
    const pulso = reloj > M.guerra && reloj < M.apaga ? 0.035 : 0.01;
    const n = (f, o) => Math.sin(r * f + o) * 0.6 + Math.sin(r * f * 2.3 + o * 3) * 0.4;
    cam.position.set(
      q[1] + CENTRO + n(0.9, 1) * pulso + n(31, 0) * s * 0.5,
      q[2] + n(1.1, 2) * pulso + n(37, 1) * s * 0.5,
      q[3] + n(0.8, 3) * pulso,
    );
    cam.up.set(0, 1, 0);
    cam.lookAt(q[4] + CENTRO, q[5], q[6]);
    const f = q[7] * (innerWidth < innerHeight ? 1.3 : 1);
    if (Math.abs(cam.fov - f) > 0.01) {
      cam.fov = f;
      cam.updateProjectionMatrix();
    }
  }
  fin() {
    if (this.cerrado) {
      return;
    }
    this.cerrado = this.fuera = true;
    const { t, J, son } = this;
    t.camara = null;
    delete J.al.cine;
    aire.uDens.value = this.d0;
    t.vida.meta = this.meta0;
    t.vida.muda = false;
    t.cam.fov = this.fov0;
    t.cam.updateProjectionMatrix();
    regresaFoco(this.luz);
    regresaFoco(this.luz2);
    t.locales()?.recupera();
    this.barcas?.fin();
    this.ojos.fin();
    this.chispas.fin();
    this.agua.fin();
    this.marco.fin();
    this.gota.removeFromParent();
    for (const m of [this.bola, this.aro]) {
      m.geometry.dispose();
      m.material.dispose();
    }
    for (const e of t.vida.l.filter(o => o.rol === 'actor' && o !== this.h)) {
      t.saca(e);
    }
    J.rob.manos('suelta');
    J.rob.sentir('tranquilo');
    J.rob.hacer('quieto', { fundido: 0.01 });
    for (const m of [t.miSed, t.miAlba]) {
      m.fin();
      m.olvida();
    }
    if (son.c) {
      son.mus?.g.gain.setTargetAtTime(1, son.c.currentTime + 1.5, 1.2);
    }
  }
}
