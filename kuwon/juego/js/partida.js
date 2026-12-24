// La partida guardada: un solo lugar para leerla, escribirla y ponerla al dia cuando el juego cambia.
import { CAPITULOS } from './trama.js';
const VERSION = 2;

/** Convierte una partida de cualquier version anterior (o dañada) en una que el juego de hoy entiende. */
export function alDia(p) {
  if (!p || typeof p !== 'object' || Array.isArray(p)) return {};
  const g = { ...p };
  if (g.v === VERSION) return g;
  // v1: antes de la historia no habia capitulos; solo contaba el avance dentro de la fabrica
  if (!g.cap && (g.hechos?.length || g.pos) && !g.terminado) g.cap = 'fabrica';
  if (!g.cap) delete g.terminado;
  if (g.cap && !CAPITULOS.some(c => c.id === g.cap)) g.cap = 'fabrica';
  if (!Array.isArray(g.abiertos)) g.abiertos = ['fabrica'];
  delete g.zona;
  g.v = VERSION;
  return g;
}

export class Partida {
  constructor(clave, almacen) { this.clave = clave; this.almacen = almacen; }

  /** Mientras se mira una cinematica suelta, nada de lo que pase toca tu avance. */
  presta(d) { this.copia = { ...this.leer(), ...d }; }
  devuelve() { this.copia = null; }

  leer() {
    if (this.copia) return { ...this.copia };
    try { return alDia(JSON.parse(this.almacen.getItem(this.clave))); }
    catch { return {}; } // sin permiso o texto dañado: se juega desde cero
  }

  guardar(cambios) {
    if (this.copia) { Object.assign(this.copia, cambios); return; }
    try { this.almacen.setItem(this.clave, JSON.stringify({ ...this.leer(), ...cambios, v: VERSION })); }
    catch { /* sin permiso para guardar */ }
  }
}
