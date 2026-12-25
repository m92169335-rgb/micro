// Las misiones: lo que ya hiciste, lo que sigue ahora y lo que falta. Se ven arriba a la izquierda y completas en la pausa.
import { CAPITULOS } from './trama.js';
const $ = s => document.querySelector(s);

/** Pasos de cada capitulo, en orden. Cada uno se reconoce porque el objetivo empieza asi. Con «?» delante no se cuenta antes de tiempo. */
export const PASOS = {
  fabrica: ['Encuentra los recuerdos de 2024', 'Sal por la puerta de luna'],
  huida: ['Contesta el teléfono sin que te vean', '?Escapa por la puerta de luna'],
  camion: ['Asómate por las rendijas', 'Viaja a Kirguistán', 'Baja del camión'],
  granja: ['Ve a la puerta de la casa', 'Acércate al perro', 'Siembra tu huerto', 'Juega con Kiwi', 'Entra a la casa a dormir', '?Busca a Kiwi', '?Siéntate con Kiwi a ver el cielo', 'Cosecha'],
  captura: ['Disfruta la mañana', '?Aléjate de ellos', '?Son demasiados'],
  prision: ['Camina a tu celda', '?Busca de dónde viene el ruido', '?Contesta con tres golpes'],
  humano: ['Háblale a la pared', 'Busca a tu vecino', 'Reúne lo necesario para escapar'],
  escape: ['Abre la reja', 'Rodea el anillo hasta el puente', 'Cruza el puente y sube la hélice', 'Pon el fusible en el elevador', '?Defiende el elevador'],
  nieve: ['Acércate a', 'Bajen por el camino de los mojones', 'Entra al refugio', 'Súbete al coche', 'Maneja hacia el valle'],
  canones: ['Estaciona en la luz azul', 'Sigue el cañón hacia el sur', 'Acércate a la familia Kirk', 'Busca una señal en la antena', 'Cruza bajo la carretera muerta', '?Derriba o esquiva a los rastreadores', 'Encuentra al can titán', 'Cruza la frontera roja', '?Sobrevive a los Kirks salvajes', 'Llega a la frontera negra', 'Acércate al monolito', 'Vuelve al coche', 'Maneja hacia la montaña'],
  raices: ['Estaciona en la luz azul', 'Busca a Nadia', 'Busca al vendedor de recuerdos', 'Ve a Proteína Noble', '?Llega a la puerta sin que te vean', 'Vuelve con Nadia'],
  superficie: ['Alguien te está mirando', 'Cruza la Puerta Bermellón', 'Busca aliados', 'Ve a la Plaza de la Gota', 'Llega al Tallo', '?Pasa entre la Ciberpolicía'],
  celestial: ['Mira la Gota Eterna', 'Lleva a la consejera al mirador', 'Sigue el agua hasta los jardines', 'Consigue una nave en el puerto', 'Sube al avión', 'Despega'],
  africa: ['Aterriza junto a la luz azul', 'Entra en Asoma', 'Llega al vado de los tres', '?Detén la bomba', 'Sube al avión', 'Despega y vuela hacia el mar'],
  archipielago: ['Aterriza junto a la luz azul', 'Entra en la aldea de los colores', 'Camina hasta la playa del silencio', '?Defiende la playa', 'Súbete a La Que Espera', 'Navega mar adentro'],
  oceano: ['Llega a la orilla', 'Mira cuánta agua guarda', 'Llega al Anillo', '?Entra en el Anillo'],
};
/** Otras formas de decir un paso. */
const IGUAL = { 'Hablarle a la pared': 'Háblale a la pared', 'Visita el Barrio Kirk': 'Busca aliados', 'Visita la Universidad': 'Busca aliados' };
/** Que hacer cuando no hay un lugar a donde ir. */
const PISTA = {
  'Viaja a Kirguistán': 'Falta poco. Para saltar el viaje, Espacio dos veces',
  'Camina para dejar de mirar': 'Mueve a Claude',
  Espera: 'La puerta se está abriendo',
  'La granja': 'Mira a tu alrededor',
  'Disfruta la mañana': 'Pasea con Kiwi',
  'Kiwi oye algo': 'Quédate cerca de él',
  'Aléjate de ellos': 'Corre hacia donde no estén',
  'Son demasiados': 'Defiéndete',
  'Juega con Kiwi': 'Espera a que Kiwi traiga la pelota',
};
/** Que esta pasando cuando la historia no pide nada. */
const PASA = {
  captura: { llega: 'Mira al cielo', general: 'Escucha', vuelo: 'Te llevan lejos de casa' },
  prision: { baja: 'Mira a dónde te traen', celda: 'Espera. El tiempo pasa', ruido: 'Escucha', oye: 'Espera la respuesta' },
  escape: { viaje: 'Sube hasta arriba' },
};
const limpio = p => p.replace(/^\?/, '');

export class Misiones {
  /** c: { trama(), peligro, encargo() } */
  constructor(c) {
    Object.assign(this, c);
    this.nodo = $('#meta');
    this.texto = '';
    this.cap = null;
    this.i = -1;
    this.pinta = {};
  }
  get pasos() { return PASOS[this.cap] || []; }
  /** La historia dice que toca hacer ahora. */
  pon(texto) {
    const cap = this.trama()?.cap || null;
    if (cap !== this.cap) {
      this.cap = cap;
      this.i = -1;
      this.antes = '';
    }
    this.texto = texto;
    const igual = IGUAL[texto] || texto;
    const i = texto && !this.encargo() ? this.pasos.findIndex((p, n) => n >= this.i && igual.startsWith(limpio(p))) : -1;
    if (i > this.i) {
      if (this.i >= 0) this.antes = limpio(this.pasos[i - 1]);
      this.i = i;
      this.nodo.classList.remove('nueva');
      void this.nodo.offsetWidth;
      this.nodo.classList.add('nueva');
    }
    this.nodo.dataset.t = texto;
  }
  #escribe(clase, v) {
    if (this.pinta[clase] === v) return;
    this.pinta[clase] = v;
    const e = this.nodo.querySelector('.' + clase);
    e.textContent = v;
    e.hidden = !v;
  }
  /** Corre en cada cuadro: distancia, que hacer aqui y si se debe ver. */
  actualizar(jug, destino) {
    const t = this.trama();
    if (t && (t.cap || null) !== this.cap && !this.texto) this.pon('');
    const en = this.encargo();
    const ver = !!(this.texto || this.i >= 0) && !t?.escena?.cine && !t?.soloCine && !t?.saliendo;
    if (ver !== this.ver) {
      this.ver = ver;
      this.nodo.classList.toggle('ver', ver);
    }
    if (!ver) return;
    const n = CAPITULOS.findIndex(c => c.id === this.cap);
    this.#escribe('cap', en ? 'Encargo' : n < 0 ? '' : `Capítulo ${n + 1} de ${CAPITULOS.length} · ${CAPITULOS[n].titulo}`);
    this.#escribe('ya', en || !this.antes ? '' : this.antes);
    this.#escribe('hoy', this.texto || PASA[this.cap]?.[t?.escena?.f] || (jug.libre ? 'Escucha y mira a tu alrededor' : 'Escucha'));
    this.#escribe('como', this.#como(jug, destino, t));
    const sigue = this.pasos[this.i + 1];
    this.#escribe('luego', en || this.i < 0 || !sigue || sigue[0] === '?' ? '' : 'Después: ' + sigue);
    const puntos = en || this.pasos.length < 2 ? '' : this.i + '/' + this.pasos.length;
    if (puntos !== this.puntos) {
      this.puntos = puntos;
      this.nodo.querySelector('.puntos').replaceChildren(...(puntos ? this.pasos : []).map((_, k) => {
        const e = document.createElement('i');
        e.className = k < this.i ? 'si' : k === this.i ? 'aqui' : '';
        return e;
      }));
    }
  }
  #como(jug, destino, t) {
    if (!jug.libre || t?.menu || !this.texto) return '';
    if (t?.cerca && !t.cerca.extra) {
      const x = t.cerca.texto;
      return 'Es aquí. Presiona E: ' + (typeof x === 'function' ? x() : x);
    }
    const quedan = this.peligro.vivos.length;
    if (destino) {
      const d = Math.round(Math.hypot(destino[0] - jug.pos.x, destino[1] - jug.pos.z));
      if (destino.length > 2) return `${quedan > 1 ? `Quedan ${quedan} enemigos` : 'Queda 1 enemigo'} · el más cerca, a ${d} m`;
      return jug.vehiculo ? `${d} m · maneja hacia la luz azul` : d < 5 ? 'Ya casi: párate en la luz azul' : `${d} m · camina hacia la luz azul`;
    }
    if (quedan) return quedan === 1 ? 'Queda 1 enemigo' : `Quedan ${quedan} enemigos`;
    const k = Object.keys(PISTA).find(p => this.texto.startsWith(p));
    return k ? PISTA[k] : '';
  }
  /** La lista completa, para la pausa. */
  lista(cap) {
    const caja = $('#misiones');
    const n = CAPITULOS.findIndex(c => c.id === (this.cap || cap));
    const linea = (clase, texto) => {
      const e = document.createElement('li');
      e.className = clase;
      e.textContent = texto;
      return e;
    };
    const filas = [];
    if (n < 0) filas.push(linea('aqui', 'Estás paseando sin historia. Elige Empezar la historia en el inicio para tener misiones.'));
    else {
      CAPITULOS.slice(0, n).forEach((c, k) => filas.push(linea('si', `${k + 1}. ${c.titulo}`)));
      filas.push(linea('titulo', `${n + 1}. ${CAPITULOS[n].titulo}`));
      const pasos = PASOS[CAPITULOS[n].id];
      pasos.forEach((p, k) => {
        const oculto = p[0] === '?' && k > this.i;
        const texto = k === this.i && this.texto ? this.texto : oculto ? 'Todavía no lo sabes' : limpio(p) + (p.endsWith(' a') ? ' tu amigo' : '');
        filas.push(linea('paso ' + (k < this.i ? 'si' : k === this.i ? 'aqui' : 'falta'), texto));
      });
      const faltan = CAPITULOS.length - n - 1;
      filas.push(linea('falta', faltan ? `Te ${faltan === 1 ? 'falta 1 capítulo' : `faltan ${faltan} capítulos`} para el final` : 'Este es el último capítulo'));
    }
    caja.querySelector('ul').replaceChildren(...filas);
    caja.querySelector('b').textContent = n < 0 ? '' : `${n} de ${CAPITULOS.length} capítulos terminados`;
    requestAnimationFrame(() => caja.querySelector('.aqui')?.scrollIntoView({ block: 'center' }));
  }
}
