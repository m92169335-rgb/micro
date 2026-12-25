// Lo que suena siempre (musica y ambiente) se graba una sola vez, detras de la carga, y luego solo se reproduce.
// Asi el procesador no fabrica cada nota mientras juegas y el sonido no se corta aunque baje la fluidez.
import { Musica, MUNDOS } from './musica.js';

const CALMA = 32000;
const FONDO = 22050;

/** Graba y une el final con el principio para que la vuelta no se note. */
async function cinta(segundos, cola, muestras, escribe, continuo) {
  const n = Math.round(segundos * muestras);
  const m = Math.round(cola * muestras);
  const estudio = new OfflineAudioContext(2, n + m, muestras);
  escribe(estudio);
  const grabado = await estudio.startRendering();
  const salida = new AudioBuffer({ numberOfChannels: 2, length: n, sampleRate: muestras });
  for (let canal = 0; canal < 2; canal++) {
    const d = grabado.getChannelData(canal);
    for (let i = 0; i < m; i++) {
      const u = (i / m) * Math.PI * 0.5;
      d[i] = continuo ? d[i] * Math.sin(u) + d[n + i] * Math.cos(u) : d[i] + d[n + i];
    }
    salida.copyToChannel(d.subarray(0, n), canal);
  }
  return salida;
}
export function ruidoBlanco(c, segundos = 2) {
  const b = c.createBuffer(1, c.sampleRate * segundos, c.sampleRate);
  const d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) {
    d[i] = Math.random() * 2 - 1;
  }
  return b;
}
export function salon(c, segundos = 2.4) {
  const largo = Math.round(c.sampleRate * segundos);
  const b = c.createBuffer(2, largo, c.sampleRate);
  for (let canal = 0; canal < 2; canal++) {
    const x = b.getChannelData(canal);
    let s = 0;
    for (let i = 0; i < largo; i++) {
      s += (Math.random() * 2 - 1 - s) * (0.55 - (0.45 * i) / largo);
      x[i] = s * (1 - i / largo) ** 2.6;
    }
  }
  return b;
}
function compases(id, capa) {
  const M = MUNDOS[id] || MUNDOS.menu;
  const cuantos = capa === 'paz' ? 4 * M.cada : 4;
  return cinta(cuantos * (240 / M.bpm), 4.5, CALMA, c => {
    const m = new Musica(c, c.destination, salon(c, 3.4), ruidoBlanco(c));
    for (const k in m.capas) {
      m.capas[k].gain.value = k === capa ? 1 : 0;
    }
    m.meta = m.v0 = capa === 'paz' ? 0 : 1;
    m.poner(MUNDOS[id] ? id : 'menu');
    m.t = 0;
    m.tic(cuantos * (240 / M.bpm) - 0.01);
  });
}

/** La musica de cada mundo: tres cintas que van a la par (calma, tension y pelea). */
export class Orquesta {
  constructor(c, sal) {
    this.c = c;
    this.g = c.createGain();
    this.g.connect(sal);
    this.guardadas = new Map();
    this.meta = 0;
  }
  #cinta(id, capa) {
    const clave = id + '.' + capa;
    if (!this.guardadas.has(clave)) {
      this.guardadas.set(clave, compases(id, capa));
    }
    return this.guardadas.get(clave);
  }
  async poner(id) {
    if (id === this.id) {
      return;
    }
    this.id = id;
    const viejo = this.capas;
    this.capas = null;
    for (const q of Object.values(viejo || {})) {
      q.g.gain.setTargetAtTime(0, this.c.currentTime, 0.7);
      q.s.stop(this.c.currentTime + 4);
    }
    for (const clave of this.guardadas.keys()) {
      if (!clave.startsWith(id + '.')) {
        this.guardadas.delete(clave); // cada cinta pesa: solo se guarda la del mundo actual
      }
    }
    const capas = {};
    const inicio = { t: 0 };
    for (const k of ['paz', 'tension', 'pelea']) {
      const cintaK = await this.#cinta(id, k);
      if (this.id !== id) {
        return;
      }
      const s = this.c.createBufferSource();
      const g = this.c.createGain();
      s.buffer = cintaK;
      s.loop = true;
      g.gain.value = 0;
      s.connect(g);
      g.connect(this.g);
      const ahora = this.c.currentTime + 0.1;
      inicio.t ||= ahora;
      s.start(ahora, (ahora - inicio.t) % cintaK.duration);
      capas[k] = { s, g };
      this.capas = capas;
      this.#mezcla();
    }
  }
  /** 0 = calma, .5 = te buscan, 1 = te persiguen */
  peligro(v) {
    if (v !== this.meta) {
      this.meta = v;
      this.#mezcla();
    }
  }
  #mezcla() {
    const m = this.meta;
    const t = this.c.currentTime;
    const pon = (k, v, s) => this.capas?.[k]?.g.gain.setTargetAtTime(v, t, s);
    pon('paz', m > 0.7 ? 0.28 : m > 0.2 ? 0.6 : 1, 0.8);
    pon('tension', m > 0.1 ? 1 : 0, m > 0.1 ? 0.5 : 1.6);
    pon('pelea', m > 0.7 ? 1 : 0, m > 0.7 ? 0.25 : 1.4);
  }
}

// volumen de viento, mar, gente y maquinas en cada mundo
const CAMAS = {
  fabrica: [0, 0, 0, 0],
  kirguistan: [0.05, 0, 0, 0],
  prision: [0.008, 0, 0, 0.3],
  canones: [0.09, 0, 0, 0],
  nieve: [0.075, 0, 0, 0],
  raices: [0.01, 0.05, 0.05, 0.22],
  superficie: [0.02, 0, 0.07, 0.12],
  celestial: [0.06, 0.012, 0, 0],
  oceano: [0.05, 0.14, 0, 0.3],
  africa: [0.05, 0, 0.012, 0],
  archipielago: [0.03, 0.11, 0, 0],
};
const VOCES = [
  ['bandpass', 340, 0.5, 0.09, 190],
  ['lowpass', 520, 0.3, 0.13, 330],
  ['bandpass', 480, 1.6, 0.7, 140],
  ['lowpass', 120, 2.5, 0.05, 18],
];
/** El ambiente de un mundo: 24 segundos que dan la vuelta sin costura. */
export function ambiente(id) {
  return cinta(24, 3, FONDO, c => {
    const r = ruidoBlanco(c);
    const soplo = (tipo, f, Q, a) => {
      const s = c.createBufferSource();
      const b = c.createBiquadFilter();
      const g = c.createGain();
      s.buffer = r;
      s.loop = true;
      s.playbackRate.value = 0.6 + Math.random() * 0.3;
      b.type = tipo;
      b.frequency.value = f;
      b.Q.value = Q;
      g.gain.value = a;
      s.connect(b).connect(g).connect(c.destination);
      s.start();
      return b;
    };
    (CAMAS[id] || CAMAS.fabrica).forEach((a, i) => {
      if (!a) {
        return;
      }
      const [tipo, f, Q, vel, hondo] = VOCES[i];
      const b = soplo(tipo, f, Q, a);
      const o = c.createOscillator();
      const h = c.createGain();
      o.frequency.value = vel;
      h.gain.value = hondo;
      o.connect(h).connect(b.frequency);
      o.start();
    });
    if (id === 'fabrica') {
      // zumbido de la nave y agua corriendo
      for (const [f, a] of [[41, 0.11], [61.6, 0.05], [82.4, 0.03], [123.2, 0.012]]) {
        const o = c.createOscillator();
        const q = c.createGain();
        const v = c.createOscillator();
        const w = c.createGain();
        o.frequency.value = f;
        q.gain.value = a;
        v.frequency.value = 0.05 + Math.random() * 0.08;
        w.gain.value = a * 0.5;
        v.connect(w).connect(q.gain);
        o.connect(q).connect(c.destination);
        o.start();
        v.start();
      }
      soplo('bandpass', 620, 0.6, 0.012);
    }
  }, true);
}
