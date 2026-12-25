// La funcion: pasa los actos en orden, con un letrero mientras carga cada mundo, y pone la musica.
import { ACTOS } from './actos.js';
import { Acto, Letrero } from './escenario.js';

const espera = s => new Promise(f => setTimeout(f, s * 1000));

/** La musica del corto. Si la copia no trae las canciones, se queda la musica de KUWON. */
class Musica {
  constructor(son) {
    this.son = son;
    this.lista = fetch('canciones/lista.json').then(r => (r.ok ? r.json() : {})).then(q => q.corto || {}).catch(() => ({}));
    this.cintas = new Map();
  }
  async carga(ids) {
    const lista = await this.lista;
    for (const k of [...this.cintas.keys()]) {
      if (!ids.includes(k) && k !== this.suena) {
        this.cintas.delete(k);
      }
    }
    await Promise.all(ids.map(async k => {
      if (!k || !lista[k] || this.cintas.has(k) || !this.son.c) {
        return;
      }
      try {
        this.cintas.set(k, await this.son.c.decodeAudioData(await (await fetch(lista[k])).arrayBuffer()));
      } catch (e) {
        console.warn('musica del corto', k, e);
      }
    }));
  }
  calla(s = 1.2) {
    if (this.src) {
      const t = this.son.c.currentTime;
      this.g.gain.setTargetAtTime(0, t, s / 3);
      this.src.stop(t + s * 2);
      this.src = null;
      this.suena = null;
    }
  }
  toca(k) {
    if (k && k === this.suena) {
      return;
    }
    this.calla();
    const cinta = k && this.cintas.get(k);
    if (!cinta) {
      return;
    }
    const { c, bM } = this.son;
    this.g = c.createGain();
    this.src = c.createBufferSource();
    this.src.buffer = cinta;
    this.src.loop = k === 'viaje';
    this.src.connect(this.g);
    this.g.connect(bM);
    this.src.start(c.currentTime + 0.05);
    this.suena = k;
    this.fondo(0);
  }
  /** La musica normal del juego se calla durante la funcion. */
  fondo(v) {
    const { son } = this;
    if (son.c && son.mus && (v || this.cintas.size)) {
      son.mus.g.gain.cancelScheduledValues(son.c.currentTime);
      son.mus.g.gain.setTargetAtTime(v, son.c.currentTime, 0.3);
    }
  }
}

export class Funcion {
  /** juego: { trama, son, mundo(zona, elenco, monta), cine(capitulo) } */
  constructor(juego) {
    this.juego = juego;
    this.viva = true;
    this.letrero = new Letrero();
    this.musica = new Musica(juego.son);
    juego.trama.cortoMusica = k => this.musica.toca(k);
  }
  async todo() {
    for (const a of ACTOS) {
      if (!this.viva) {
        return;
      }
      await this.acto(a);
    }
  }
  async acto(a) {
    const { juego, letrero, musica } = this;
    const t0 = performance.now();
    if (a.cine) {
      letrero.pon(a.letra);
      if (a.id !== 'caminata') {
        musica.calla(2.5);
      }
      const fin = juego.cine(a.cine, async () => {
        musica.fondo(0);
        await espera(Math.max(0, 3.6 - (performance.now() - t0) / 1000));
        musica.calla(1);
        letrero.quita();
      });
      // si nadie presiona F, el golpe sale solo: la funcion no se detiene
      let pide = 0;
      const reloj = setInterval(() => {
        pide = juego.trama.escena?.cine?.pide ? pide + 1 : 0;
        if (pide > 8) {
          juego.trama.jug.golpe('patada');
        }
      }, 200);
      await fin;
      clearInterval(reloj);
      musica.fondo(0);
      return;
    }
    let escena = null;
    letrero.pon(this.primera(a), a.sub);
    await juego.mundo(a.zona, a.elenco?.split(' ') || [], async (t, h) => {
      const def = a.hace(h);
      letrero.pon(def.tomas[0].letra, def.tomas[0].sub);
      await musica.carga([a.musica, ...def.tomas.map(q => q.musica)].filter(Boolean));
      musica.fondo(0);
      escena = new Acto(t, def, letrero);
      return escena;
    });
    if (!this.viva) {
      return;
    }
    if (a.musica) {
      musica.toca(a.musica);
    }
    escena.empieza();
    await escena.lista;
  }
  /** El primer letrero se ve desde que empieza a cargar. */
  primera(a) {
    return a.hace(() => 0).tomas[0].letra;
  }
  corta() {
    if (!this.viva) {
      return;
    }
    this.viva = false;
    this.juego.trama.cortoMusica = null;
    this.musica.calla(0.5);
    this.musica.fondo(1);
    this.letrero.fin();
  }
}
export { ACTOS };
