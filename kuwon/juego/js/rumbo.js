// Busca por donde se camina hasta la meta, rodeando paredes y abismos. Piensa un poquito en cada cuadro para no trabar el juego.
import { Vector3 } from 'three';
const TOPE = 24000, P = new Vector3();
const llave = (i, j, y) => ((i + 2000) * 4001 + j + 2000) * 64 + (Math.round(y / 3) & 63);

export class Rumbo {
  /** Empieza a buscar de p hacia d = [x, z]. */
  nueva(w, p, d) {
    this.w = w;
    this.d = d;
    this.o = [p.x, p.z];
    // cerca busca fino, para pasillos angostos; lejos, a pasos mas largos
    this.C = Math.hypot(d[0] - p.x, d[1] - p.z) < 45 ? 1 : 2;
    this.via = null;
    this.llego = false;
    this.pila = [];
    this.visto = new Map();
    this.n = 0;
    const h = this.#lejos(p.x, p.z), q = { i: 0, j: 0, y: p.y, g: 0, h, f: h, de: null };
    this.mejor = q;
    this.#mete(q);
    this.visto.set(llave(0, 0, p.y), 0);
    this.busca = true;
  }
  olvida() { this.busca = false; this.via = this.d = this.w = this.visto = null; this.llego = false; }
  #lejos(x, z) { return Math.hypot(x - this.d[0], z - this.d[1]); }
  /** Altura del piso si un paso cabe ahi; null si no. */
  #cabe(x, z, y) {
    const h = this.w.altura(x, z, y + 1.3);
    if (Math.abs(h - y) > .8 || this.w.enAgua?.(x, z, y + 1)) return null;
    P.set(x, h + .95, z);
    return this.w.libre(P) ? h : null;
  }
  #tramo(x0, z0, x1, z1, y) {
    const n = Math.ceil(Math.hypot(x1 - x0, z1 - z0));
    for (let k = 1; k <= n && y !== null; k++) y = this.#cabe(x0 + (x1 - x0) * k / n, z0 + (z1 - z0) * k / n, y);
    return y;
  }
  #mete(q) {
    const a = this.pila;
    let i = a.length;
    a.push(q);
    while (i) {
      const s = (i - 1) >> 1;
      if (a[s].f <= q.f) break;
      a[i] = a[s];
      i = s;
    }
    a[i] = q;
  }
  #saca() {
    const a = this.pila, r = a[0], q = a.pop();
    if (a.length) {
      let i = 0;
      for (;;) {
        let c = i * 2 + 1;
        if (c >= a.length) break;
        if (c + 1 < a.length && a[c + 1].f < a[c].f) c++;
        if (a[c].f >= q.f) break;
        a[i] = a[c];
        i = c;
      }
      a[i] = q;
    }
    return r;
  }
  /** Avanza la busqueda ms milisegundos. Regresa true en el cuadro en que termina. */
  paso(ms = 1.2) {
    if (!this.busca) return false;
    const fin = performance.now() + ms, [ox, oz] = this.o, { C } = this;
    while (this.pila.length && this.n < TOPE) {
      if (!(++this.n & 7) && performance.now() > fin) return false;
      const q = this.#saca();
      if (q.g > this.visto.get(llave(q.i, q.j, q.y))) continue;
      if (q.h < this.mejor.h) this.mejor = q;
      if (q.h < 1.9 || q.h < 6 && this.#tramo(ox + q.i * C, oz + q.j * C, ...this.d, q.y) !== null) { this.mejor = q; this.llego = true; break; }
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
        if (!a && !b) continue;
        const i = q.i + a, j = q.j + b, x = ox + i * C, z = oz + j * C, g = q.g + C * (a && b ? 1.42 : 1);
        if (Math.abs(i) > 1900 || Math.abs(j) > 1900) continue;
        const y = this.#tramo(ox + q.i * C, oz + q.j * C, x, z, q.y);
        if (y === null) continue;
        const k = llave(i, j, y);
        if (g >= (this.visto.get(k) ?? 1e9)) continue;
        this.visto.set(k, g);
        const h = this.#lejos(x, z);
        this.#mete({ i, j, y, g, h, f: g + h * 1.5, de: q });
      }
    }
    // un pedestal o una puerta cerrada: hasta donde se puede ya es ahi
    if (this.mejor.h < 3.9) this.llego = true;
    this.via = [];
    for (let q = this.mejor; q; q = q.de) this.via.unshift([ox + q.i * C, q.y, oz + q.j * C]);
    this.busca = false;
    this.pila = this.visto = null;
    return true;
  }
  /** Un punto de la ruta unos metros adelante de p. null = no hay ruta que ayude. */
  adelante(p, metros = 20) {
    const v = this.via;
    if (!v || v.length < 2) return null;
    let k = 0, m = 1e9;
    for (let i = 0; i < v.length; i++) {
      const l = Math.hypot(v[i][0] - p.x, v[i][2] - p.z) + Math.abs(v[i][1] - p.y) * 2;
      if (l < m) { m = l; k = i; }
    }
    this.fuera = m;
    if (m > 14) return null;
    let s = 0, i = k;
    while (i < v.length - 1 && s < metros) { s += Math.hypot(v[i + 1][0] - v[i][0], v[i + 1][2] - v[i][2]); i++; }
    if (i === v.length - 1) return this.llego ? this.d : k < i ? [v[i][0], v[i][2]] : null;
    return [v[i][0], v[i][2]];
  }
}
