// "La Camada": la traicion de Kiwi. La musica manda: cada ojo es una nota y cada golpe cae con la orquesta.
import * as THREE from 'three';
import { aire } from '../cielo.js';
import { Chispas, Marco, Toma } from '../cine.js';
import { dice, garganta } from '../companero.js';
import { prestaFoco, regresaFoco } from '../focos.js';

const lim = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const suave = (a, b, x) => {
  const k = lim((x - a) / (b - a));
  return k * k * (3 - 2 * k);
};
const mez = (a, b, k) => a + (b - a) * k;
const hacia = (de, a) => Math.atan2(a[0] - de[0], a[1] - de[1]);

/** Los momentos de la musica, en segundos. */
const M = { ojos: 19.37, cierra: 30, camina: 38.2, venia: 44.4, cara: 50, guerra: 52.3, calla: 66.8, habla: 75.6, apaga: 86.8, solo: 95.6, fin: 105 };
const SIEMBRA = [5.4, 13.5];
const CENTRO = [5, 16.5];
const TRONO = [5.2, 20.6];
const FRENTE = [5.9, 18.05]; // donde Kiwi se para delante del puno
const PISTA = [2, 34];
const LUGAR = [1.2, 14.5]; // aqui se queda: es donde se le ve desde el helicoptero
/** Doce ojos, doce notas. */
const NOTAS = [19.37, 20.21, 21.07, 21.9, 22.72, 23.64, 24.5, 25.34, 26.18, 27.02, 27.88, 28.3];
/** [segundo del golpe, movimiento, segundos de vuelo del puno, direccion, quien lo recibe] */
const GOLPES = [
  [53.4, 'punetazo', 0.4, 0.5, 6],
  [55.26, 'patada2', 0.47, -1.2, 3],
  [57.16, 'punetazo2', 0.4, 1.9, 9],
  [59.01, 'patada', 0.47, -2.3, 1],
  [60.87, 'punetazo', 0.4, 2.7, 11],
  [62.74, 'punetazo2', 0.4, -0.5, 5],
  [64.54, 'patada', 0.47, 1.1, 8],
];
const VUELTA = 66.35; // gira hacia el ultimo... y es Kiwi
/** Tiempo del golpe: se estira en el choque y luego corre. */
const lento = f => (f < 0 ? f : f < 0.8 ? f * 0.3 : 0.24 + (f - 0.8) * 1.15);

/** Planos: [desde, claves de la toma]. La altura se mide desde el suelo del huerto. */
const PLANOS = [
  [0, [[0, -0.6, 0.9, 7.6, 5.2, 1.0, 14.2, 44], [9.2, 0.6, 0.8, 8.4, 5.6, 0.9, 13.6, 38]]],
  [9.2, [[9.2, 6.0, 0.55, 12.0, 7.2, 0.62, 13.6, 34], [14, 6.15, 0.55, 12.2, 7.2, 0.72, 13.6, 27]]],
  [14, [[14, 4.1, 0.75, 11.5, 5.5, 0.95, 13.5, 38], [18.9, 4.3, 0.8, 11.7, 5.5, 1.0, 13.5, 33]]],
  [18.9, [[18.9, 1.0, 0.85, 8.2, 5.6, 1.35, 15.5, 42], [26, 1.8, 0.95, 9.0, 5.6, 1.5, 15.5, 40], [30, 2.5, 1.5, 9.6, 5.4, 1.5, 16, 42]]],
  [30, [[30, 3.7, 2.15, 13.2, 5.8, 1.0, 21, 50], [34, 3.8, 1.95, 13.6, 5.8, 1.0, 21, 46], [38.2, 3.9, 1.85, 13.9, 5.7, 0.9, 21, 42]]],
  [38.2, [[38.2, 8.4, 0.5, 17.6, 6.1, 0.75, 16.6, 42], [44.2, 8.7, 0.5, 20.2, 5.4, 0.8, 19.6, 40]]],
  [44.2, [[44.2, 4.2, 0.75, 17.3, 5.3, 0.95, 21.6, 46], [50, 4.5, 0.6, 18.2, 5.3, 1.2, 22.4, 42]]],
  [50, [[50, 5.7, 1.62, 18.7, 5.0, 1.6, 16.5, 32], [52.3, 5.5, 1.62, 18.2, 5.0, 1.62, 16.5, 25]]],
  [52.3, [[52.3, 9.4, 1.0, 19.4, 5, 1.1, 16.5, 50], [55.2, 9.6, 0.7, 14.6, 5, 1.2, 16.5, 48], [58, 6.4, 0.9, 11.6, 5, 1.2, 16.5, 50], [61, 1.2, 1.5, 13.2, 5, 1.2, 16.5, 50], [64, 0.6, 0.8, 18.0, 5, 1.2, 16.5, 48], [66.8, 2.4, 1.2, 20.1, 5.3, 1.25, 17.0, 42]]],
  [66.8, [[66.8, 8.5, 0.95, 16.3, 5.5, 1.05, 17.3, 42], [75.6, 7.9, 0.95, 16.5, 5.5, 1.0, 17.3, 35]]],
  [75.6, [[75.6, 4.0, 0.85, 19.2, 5.3, 1.05, 16.9, 40], [80.6, 4.15, 0.75, 19.0, 5.3, 0.85, 17.0, 34]]],
  [80.6, [[80.6, 6.9, 0.85, 19.5, 5.1, 0.95, 16.7, 38], [86.8, 6.7, 0.8, 19.2, 5.1, 0.95, 16.7, 31]]],
  [87.6, [[87.6, 7.9, 0.4, 14.9, 5.4, 0.35, 17.2, 42], [95.6, 7.4, 0.35, 14.6, 5.4, 0.45, 17.4, 36]]],
  [95.6, [[95.6, -0.6, 0.55, 11.4, 1.7, 0.95, 16.5, 44], [105, -1.0, 0.6, 10.8, 1.9, 1.7, 18, 47]]],
].map(([a, l]) => ({ a, t: new Toma(l) }));

export class CineCamada {
  constructor(t) {
    const J = t.jug;
    Object.assign(this, { t, J, son: t.son, u: -1.6, r: 0, hechos: new Set() });
    this.lista = new Promise(f => {
      this.listo = f;
    });
    this.fov0 = t.cam.fov;
    this.d0 = aire.uDens.value;
    this.G = t.mundo.terreno(...CENTRO);
    this.marco = new Marco();
    this.marco.nota('Espacio: saltar');
    t.calla();
    J.libre = J.agachado = J.apunta = J.bloquea = false;
    J.accion = J.palo = null;
    J.v = 0;
    J.mudar(t.mundo, ...SIEMBRA, Math.PI);
    J.rob.manos('abierta');
    J.rob.sentir('feliz');
    J.rob.hacer('rodilla', { fundido: 0.01 });
    t.zona.cielo.poner(5.75);
    this.meta0 = t.vida.meta;
    t.vida.meta = 0;
    t.vida.muda = true;
    for (const e of t.vida.l.filter(o => ['pasea', 'platica', 'fijo'].includes(o.rol))) {
      t.saca(e); // solo ellos dos
    }
    this.kiwi = t.vida.k;
    if (this.kiwi) {
      Object.assign(this.kiwi, { mudo: true, v: 0, orden: () => {} });
      this.#pon(this.kiwi, 7.25, 13.55, -2.2);
      t.clip(this.kiwi, 'sentado', 0.01);
    }
    const lobos = NOTAS.map((nota, i) => {
      const a = ((i + 0.5) / 12) * 5.2 - 2.6; // abierto hacia la casa
      return { nota, a, lejos: 21 - 6 * suave(1.2, 2.6, Math.abs(a)), cerca: 5.4 + (i % 2) * 0.7 };
    });
    this.camada = lobos.map((q, i) => Object.assign(t.actor('cachorro', 0, -60, 0, 0, { r: 0, vuela: true, luz: 0 }), { q, i }));
    this.heli = t.actor('libelula', 0, -200, 0, Math.PI, { r: 0, sinMancha: true, vuela: true });
    t.clip(this.heli, 'vuela', 0.01);
    this.pelota = t.actor('pelota', 8.1, this.#y(8.1, 14.1) + 0.09, 14.1, 0, { anima: false, r: 0 });
    this.chispas = new Chispas(t.esc, 420, '3.6,1.5,.42', 6);
    this.luz = prestaFoco(0xffd2a2, 14, 1.6);
    this.luz2 = prestaFoco(0xc8ff9a, 60, 1.3);
    this.collar = new THREE.Mesh(new THREE.SphereGeometry(0.021, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(9, 1.1, 0.5) }));
    t.esc.add(this.collar);
    this.motor = this.son.motor?.(41, 'sawtooth', 240);
    this.motor?.nivel(0);
    this.#musica();
    J.al.cine = () => this.pide && this.#baja('yo');
    t.camara = c => this.camara(c);
  }
  #y(x, z) {
    return this.t.mundo.terreno(x, z);
  }
  #pon(e, x, z, yaw) {
    e.x = x;
    e.z = z;
    e.y = this.#y(x, z);
    e.yaw = yaw;
  }
  #musica() {
    const { son, t } = this;
    if (!son.c) {
      return;
    }
    son.mus?.g.gain.setTargetAtTime(0, son.c.currentTime, 0.25);
    this.espera = t.miCamada.prepara().then(a => {
      this.mi = a ? t.miCamada : null;
      this.espera = null;
    });
  }
  una(k, s, f) {
    if (this.u >= s && !this.hechos.has(k)) {
      this.hechos.add(k);
      f();
    }
  }
  di(s, texto, dura, quien) {
    this.una(texto, s, () => {
      this.t.decir(texto, dura, quien);
      if (quien) {
        this.son.habla('robot');
        dice(this.son, texto, 0.55);
      }
    });
  }
  saltar() {
    if (this.fuera || this.r < 1) {
      return;
    }
    this.fuera = true;
    this.t.calla();
    this.mi?.fin(0.25);
    this.motor?.nivel(0);
    this.t.fundir('negro', 1, 0.8).then(() => this.listo());
  }

  // ---------- el reloj
  actualizar(dt) {
    if (this.fuera || this.espera) {
      return;
    }
    this.r += dt;
    this.u += dt;
    if (this.mi?.src) {
      const d = this.mi.seg - this.u; // la cancion manda; la imagen la alcanza
      if (d > 0.06) {
        this.u += Math.min(d, d > 0.4 ? d : dt);
      }
    }
    this.una('cancion', 0, () => this.mi?.toca(this.u, 0.95, 0.02));
    const { u } = this;
    this.#cielo(u);
    this.#claude(u);
    this.#lobos(u);
    this.#kiwi(u);
    this.#heli(u);
    this.#palabras(u);
    this.chispas.paso(dt);
    if (u >= M.fin) {
      this.fuera = true;
      this.listo();
    }
  }
  #cielo(u) {
    const { t } = this;
    // amanece mientras todo se acaba
    t.zona.cielo.poner(5.75 + 0.35 * suave(0, 30, u) + 0.5 * suave(40, 95, u));
    aire.uDens.value = this.d0 * (1.5 + 0.9 * suave(16, 30, u) * (1 - suave(50, 60, u)));
    this.una('abre', -1.4, () => t.fundir('negro', 0, 2.6));
    this.una('nota', 6, () => this.marco.nota(''));
    this.una('cierra', M.fin - 2.3, () => t.fundir('negro', 1, 2.1));
    const [, cx, , cz] = this.#toma(u);
    const p = this.J.pos;
    // luz suave de cara, siempre del lado de la camara
    const d = Math.hypot(cx - p.x, cz - p.z) || 1;
    const lx = (cx - p.x) / d;
    const lz = (cz - p.z) / d;
    this.luz.position.set(p.x + lx * 2 - lz * 1.4, this.G + 2.3, p.z + lz * 2 + lx * 1.4);
    this.luz.color.set(u < M.venia ? 0xffd2a2 : 0xffe6cc);
    this.luz.intensity = u > M.apaga ? mez(5, 1.4, suave(M.apaga, M.apaga + 2, u)) : 5;
    if (u > M.solo) {
      this.luz.position.set(LUGAR[0] - 1.6, this.G + 1.7, LUGAR[1] - 2.2);
      this.luz.intensity = 4;
    }
  }

  // ---------- Claude
  #claude(u) {
    const { J, t } = this;
    const R = J.rob;
    let [x, z] = CENTRO;
    let yaw = 0;
    R.fijo = null;
    J.v = 0;
    this.una('mira', 14.3, () => R.sentir('tranquilo'));
    this.una('para', 25.6, () => {
      R.hacer('parase', { fundido: 0.3, alTerminar: () => R.hacer('quieto', { fundido: 0.3 }) });
      R.sentir('sorpresa');
      R.manos('suelta');
    });
    const k = suave(27.4, 30, u);
    if (u < 30) {
      x = mez(SIEMBRA[0], CENTRO[0], k);
      z = mez(SIEMBRA[1], CENTRO[1], k);
      yaw = Math.PI * (1 - suave(26.8, 28, u));
      if (k > 0.02 && k < 0.97) {
        this.una('anda', 27.4, () => R.hacer('caminar', { fundido: 0.25 }));
        J.v = 1.25;
      }
    }
    this.una('escudo', 30, () => {
      R.hacer('bloquea', { fundido: 0.5 });
      R.sentir('enojo');
      R.manos('puno');
    });
    this.una('baja', M.camina + 0.6, () => {
      R.hacer('quieto', { fundido: 1.2 });
      R.manos('suelta');
      R.sentir('sorpresa');
    });
    this.una('duele', M.cara, () => R.sentir('triste'));
    this.una('furia', M.cara + 1.5, () => {
      R.sentir('enojo');
      R.manos('puno');
      garganta(this.son, [[150, 210, 0.7]], 0.8);
    });
    if (u > M.guerra && u < M.calla + 9) {
      yaw = this.#golpes(u);
    }
    if (u >= VUELTA && !this.dado) { // el puno arriba, y no baja
      yaw = hacia(CENTRO, FRENTE);
      R.fijo = 0.2 * suave(VUELTA, VUELTA + 0.35, u);
    }
    if (this.dado) {
      yaw = hacia(CENTRO, FRENTE);
      this.tb ??= u;
      if (u > Math.max(this.tb + 1.2, M.habla + 1.2)) {
        this.una('hinca', 0, () => {
          R.hacer('rodilla', { fundido: 0.5 });
          R.manos('abierta');
        });
      }
    }
    this.una('apaga', M.apaga, () => {
      this.son.ruido?.(0, 0.25, 2600, 2, 0.16, 'bandpass', 0.6, 300);
      this.son.tono?.(0, 1.8, 420, 0.07, 'sawtooth', 0.8, 0.01, 38);
      R.sentir('apagado');
      R.manos('suelta');
    });
    this.una('cae', M.apaga + 0.35, () => {
      R.hacer('derribo', { fundido: 0.35 });
      this.son.ruido?.(0.7, 0.3, 120, 0.8, 0.3, 'lowpass', 0.4, 60);
    });
    if (u > M.solo) {
      z = 200; // ya se lo llevaron
    }
    J.pos.set(x, t.mundo.terreno(x, z), z);
    J.giro = J.meta = yaw;
    J.vy = 0;
    J.estado = 'suelo';
    J.accion = null;
    J.libre = false;
    R.vista = null;
  }
  #golpes(u) {
    const R = this.J.rob;
    const i = GOLPES.findLastIndex(g => u > g[0] - g[2] - 0.35);
    const g = GOLPES[Math.max(0, i)];
    if (u >= VUELTA) {
      this.una('casi', VUELTA, () => R.hacer('punetazo', { fundido: 0.16 }));
      return 0;
    }
    if (i >= 0) {
      const f = u - g[0];
      this.una(`lanza${i}`, g[0] - g[2] - 0.08, () => {
        R.hacer(g[1], { fundido: 0.12 });
        this.son.aire(/patada/.test(g[1]) ? 'patada' : 'punetazo');
      });
      if (R.actual === g[1]) {
        R.fijo = Math.max(0, g[2] + lento(f));
      }
      this.una(`pega${i}`, g[0], () => {
        this.son.pega(/patada/.test(g[1]) ? 'patada' : 'punetazo');
        this.J.sacude = 0.13;
        this.chispas.salta(CENTRO[0] + Math.sin(g[3]) * 1.05, this.G + 1.25, CENTRO[1] + Math.cos(g[3]) * 1.05, 46, 6);
      });
    }
    // gira al siguiente antes de lanzarlo
    const antes = GOLPES[Math.max(0, i - 1)][3];
    const d = Math.atan2(Math.sin(g[3] - antes), Math.cos(g[3] - antes));
    return antes + d * suave(g[0] - g[2] - 0.35, g[0] - 0.12, u);
  }
  #baja(quien) {
    const R = this.J.rob;
    this.pide = false;
    this.marco.pide(false);
    this.dado = quien;
    R.fijo = null;
    R.hacer('quieto', { fundido: 1 });
    R.manos('abierta');
    R.sentir('triste');
    this.t.apunta({ punoKiwi: quien });
  }

  // ---------- la Camada
  #lobos(u) {
    const { t } = this;
    for (const e of this.camada) {
      const { q } = e;
      const [cx, cz] = CENTRO;
      this.una(`ojo${e.i}`, q.nota, () => this.son.tono?.(0, 0.5, 700 + e.i * 24, 0.018, 'sine', 0.9, 0.004, 500));
      e.luz = u < q.nota ? 0 : 3.4;
      const k = suave(M.cierra - 0.5, M.camina + 0.5, u - e.i * 0.09);
      const R = mez(q.lejos, q.cerca, k);
      let x = cx + Math.sin(q.a) * R;
      let z = cz + Math.cos(q.a) * R;
      let clip = k > 0.01 && k < 0.99 ? (R > 9 ? 'trotar' : 'caminar') : 'quieto';
      clip = clip === 'trotar' ? 'correr' : clip;
      e.v = clip === 'correr' ? 4.5 : clip === 'caminar' ? 1.6 : 0;
      e.yaw = q.a + Math.PI;
      e.incl = e.lado = 0;
      let alto = 0;
      if (u > M.venia - 0.6 && u < M.cara + 1) {
        clip = 'reverencia';
        e.yaw = hacia([x, z], TRONO);
      }
      const g = GOLPES.find(o => o[4] === e.i);
      if (g && u > g[0] - 1.05 && u < M.solo) {
        const f = u - g[0];
        const sx = Math.sin(g[3]);
        const cz_ = Math.cos(g[3]);
        if (f < 0) { // salta hacia el puno
          const s = suave(-1.05, 0, f);
          x = mez(x, cx + sx * 1.35, s);
          z = mez(z, cz + cz_ * 1.35, s);
          alto = Math.sin(s * Math.PI) * 0.5 + 0.35 * s;
          e.yaw = Math.atan2(cx - x, cz - z);
          e.incl = -0.3 * s;
          clip = 'correr';
          e.v = 7;
        } else {
          const s = lento(f);
          const cae = 0.92;
          const va = Math.min(s, cae) + 0.25 * suave(cae, cae + 0.6, s);
          x = cx + sx * (1.35 + 5.6 * va);
          z = cz + cz_ * (1.35 + 5.6 * va);
          alto = Math.max(0, 0.35 + 4.2 * s - 4.95 * s * s);
          e.yaw = g[3] + Math.PI;
          e.incl = -0.7 * suave(0, 0.35, s) * (1 - suave(0.4, 0.95, s)); // cae de costado
          e.lado = 1.5 * suave(0.1, 0.9, s);
          e.luz = 3.4 * (1 - suave(0, 0.9, s));
          clip = 'quieto';
          e.v = 0;
          this.una(`suelo${e.i}`, g[0] + 1.45, () => this.son.ruido?.(0, 0.3, 160, 0.8, 0.14, 'lowpass', 0.3, 70));
        }
      } else if (u > M.solo) { // los demas suben al helicoptero
        x = PISTA[0] + (e.i % 2 ? 1 : -1) * 1.1;
        z = PISTA[1] - 5;
        alto = -60;
      } else if (u > M.apaga + 1.6) {
        const s = suave(M.apaga + 1.6, M.solo + 2, u - e.i * 0.12);
        x = mez(x, PISTA[0] + (e.i % 2 ? 1.4 : -1.4), s);
        z = mez(z, PISTA[1] - 6, s);
        e.yaw = hacia([cx + Math.sin(q.a) * R, cz + Math.cos(q.a) * R], [PISTA[0], PISTA[1] - 6]);
        clip = s > 0.01 ? 'caminar' : 'quieto';
        e.v = 1.6;
      }
      e.x = x;
      e.z = z;
      e.y = this.#y(x, z) + alto;
      t.clip(e, clip, clip === 'reverencia' ? 0.9 : 0.25);
    }
    this.una('venia', M.venia, () => {
      this.son.tono?.(0, 1.6, 55, 0.16, 'sine', 1, 0.1, 41);
    });
  }

  // ---------- Kiwi
  #kiwi(u) {
    const { kiwi: k, t, pelota: b } = this;
    if (!k) {
      return;
    }
    const va = (de, a, s0, s1, clip = 'caminar') => {
      const s = lim((u - s0) / (s1 - s0));
      this.#pon(k, mez(de[0], a[0], s), mez(de[1], a[1], s), hacia(de, a));
      k.v = Math.hypot(a[0] - de[0], a[1] - de[1]) / (s1 - s0);
      t.clip(k, clip, 0.25);
    };
    const queda = (p, clip, mira) => {
      this.#pon(k, ...p, hacia(p, mira));
      k.v = 0;
      t.clip(k, clip, 0.45);
    };
    const nido = [7.25, 13.55];
    const detras = [6.3, 15.0];
    if (u < 10) {
      queda(nido, 'sentado', SIEMBRA);
    } else if (u < 27.5) {
      this.una('oye', 10, () => this.son.habla('perro'));
      queda(nido, 'quieto', [6.4, 30]);
      k.yaw = mez(-2.2, -0.05, suave(10, 11.4, u));
    } else if (u < 30) {
      va(nido, detras, 27.5, 30);
    } else if (u < M.camina) {
      queda(detras, 'quieto', TRONO);
    } else if (u < 43.6) {
      const paso = [6.7, 16.9];
      if (u < 40.2) {
        va(detras, paso, M.camina, 40.2);
      } else {
        va(paso, TRONO, 40.2, 43.6);
      }
    } else if (u < 64.4) {
      queda(TRONO, 'sentado', CENTRO);
    } else if (u < VUELTA) {
      va(TRONO, FRENTE, 64.4, VUELTA, 'trota');
    } else if (u < M.apaga + 2) {
      queda(FRENTE, u > M.habla + 3.4 ? 'sentado' : 'quieto', CENTRO);
    } else if (u < M.solo) { // cuando nadie lo ve, regresa
      const junto = [5.75, 17.75];
      if (u < M.apaga + 3.4) {
        va(FRENTE, junto, M.apaga + 2, M.apaga + 3.4);
      } else {
        queda(junto, u < M.apaga + 6 ? 'olfatea' : 'echado', [5.1, 16.9]);
      }
    } else {
      queda(LUGAR, 'sentado', PISTA);
    }
    if (u > M.solo) {
      b.x = LUGAR[0] - 0.75;
      b.z = LUGAR[1] + 0.1;
      b.y = this.#y(b.x, b.z) + 0.09;
    }
    // la luz del collar: parpadea cuando llama, y se queda prendida cuando responde
    const llama = u > 11 && u < 30 && (u % 0.85 < 0.16 || (u % 0.85 > 0.3 && u % 0.85 < 0.46));
    this.collar.visible = llama || u > M.camina;
    this.collar.position.set(k.x + Math.sin(k.yaw) * 0.36, k.y + 0.47, k.z + Math.cos(k.yaw) * 0.36);
  }

  // ---------- el helicoptero sale de atras de la loma
  #heli(u) {
    const h = this.heli;
    const suelo = this.#y(...PISTA) + 0.02;
    const k = suave(40, 60, u);
    h.x = mez(24, PISTA[0], k);
    h.z = mez(210, PISTA[1], 1 - (1 - k) ** 1.6);
    h.y = u < 40 ? -200 : suelo + 46 * (1 - suave(40, 61, u));
    h.incl = 0.1 * suave(48, 55, u) * (1 - suave(56, 60, u));
    this.una('posa', 60.4, () => this.t.clip(h, 'abierta', 1.4));
    if (u > M.solo + 1.2) {
      const s = suave(M.solo + 1.2, M.fin + 5, u);
      h.y = suelo + 17 * s;
      h.z = PISTA[1] + 24 * s * s;
      this.una('sube', M.solo + 1.2, () => this.t.clip(h, 'abierta_vuelo', 0.8));
    }
    const D = Math.hypot(h.z - CENTRO[1], h.y - this.G);
    this.motor?.nivel(u < 40 ? 0 : (0.1 / (1 + (D / 26) ** 1.4)) * (u > M.calla && u < M.solo ? 0.3 : 1));
    aire.uViento.value = 1 + 2.4 * suave(44, 56, u) * (1 - 0.65 * suave(M.calla - 0.5, M.calla + 1.5, u));
    this.luz2.position.set(h.x, h.y + 3, h.z - 9);
    this.luz2.intensity = u > 40 ? 26 * suave(42, 52, u) : 0;
  }

  #palabras(u) {
    this.una('titulo', 0.6, () => this.t.cartel('Al día siguiente'));
    this.di(4.6, 'Te dije que hoy sembrábamos más.', 3);
    this.di(14.6, '¿Qué oyes, Kiwi?', 2);
    this.di(17.0, 'Los pájaros se callaron.', 2.4);
    this.di(31, 'Atrás, Kiwi. Quédate conmigo.', 3);
    this.di(40.4, '¿Kiwi?', 1.8);
    this.di(46.4, 'General.', 2.8, 'La Camada');
    if (u > M.calla + 1.8 && !this.dado) {
      if (!this.pide) {
        this.pide = true;
        this.marco.pide(true, 'Bajar el puño');
        this.J.rob.sentir('triste');
      }
      if (u > M.habla - 0.4) {
        this.#baja('solo');
      }
    }
    if (this.dado) {
      this.di(Math.max(M.habla - 0.2, this.tb || 0), 'No puedo.', 2);
      this.di(78.4, 'Ven. Vamos a casa.', 2.6);
    }
    this.di(81.6, 'Unidad cero siete, dos mil veinticuatro. Apáguese.', 4.4, 'La Camada');
    this.di(M.solo + 1.6, 'Kiwi no se movió. Ni siquiera ladró.', 3.6);
  }

  // ---------- la camara
  #toma(u) {
    let i = PLANOS.length - 1;
    while (i && PLANOS[i].a > u) {
      i--;
    }
    return PLANOS[i].t.en(Math.max(0, u));
  }
  camara(cam) {
    const { r, J, u, G } = this;
    const q = this.#toma(u);
    const s = J.sacude || 0;
    J.sacude = s * 0.9;
    const pulso = u > M.guerra && u < M.calla ? 0.03 : 0.007;
    const n = (f, o) => Math.sin(r * f + o) * 0.6 + Math.sin(r * f * 2.3 + o * 3) * 0.4;
    const x = q[1] + n(0.9, 1) * pulso + n(31, 0) * s * 0.5;
    const z = q[3] + n(0.8, 3) * pulso;
    cam.position.set(x, Math.max(G + q[2], this.#y(x, z) + 0.3) + n(1.1, 2) * pulso + n(37, 1) * s * 0.5, z);
    cam.up.set(0, 1, 0);
    cam.lookAt(q[4], G + q[5], q[6]);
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
    const R = J.rob;
    t.camara = null;
    delete J.al.cine;
    aire.uDens.value = this.d0;
    aire.uViento.value = 1;
    t.vida.meta = this.meta0;
    t.cam.fov = this.fov0;
    t.cam.updateProjectionMatrix();
    regresaFoco(this.luz);
    regresaFoco(this.luz2);
    this.motor?.fin();
    this.chispas.fin();
    this.marco.fin();
    this.collar.removeFromParent();
    this.collar.geometry.dispose();
    this.collar.material.dispose();
    for (const e of [...this.camada, this.heli, this.pelota]) {
      t.saca(e);
    }
    R.fijo = null;
    R.manos('suelta');
    R.sentir('triste');
    R.hacer('quieto', { fundido: 0.01 });
    t.miCamada.fin();
    t.miCamada.olvida();
    if (son.c) {
      son.mus?.g.gain.setTargetAtTime(1, son.c.currentTime + 1.5, 1.2);
    }
  }
}
