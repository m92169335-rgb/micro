// El corto: la historia entera, muda. Cada acto es una lista de tomas y letreros; este archivo solo sabe filmarlas.
import * as THREE from 'three';
import { aire } from '../cielo.js';
import { Chispas, Marco, Toma } from '../cine.js';
import { prestaFoco, regresaFoco } from '../focos.js';

const lim = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mez = (a, b, k) => a + (b - a) * k;
const FUNDE = 0.5;

/** Letrero de cine mudo: tapa todo, tambien la carga del siguiente mundo. */
export class Letrero {
  constructor() {
    this.e = document.createElement('div');
    this.e.id = 'letrero';
    this.e.innerHTML = '<div><hr><p></p><small></small><hr></div>';
    document.body.append(this.e);
  }
  pon(texto, sub = '', grande = false) {
    this.e.classList.toggle('grande', grande);
    this.e.querySelector('p').textContent = texto;
    this.e.querySelector('small').textContent = sub;
    this.e.classList.add('ver');
  }
  quita() {
    this.e.classList.remove('ver');
  }
  fin() {
    this.e.remove();
  }
}

/** Un acto en marcha. Se porta como una cinematica mas: el juego le da el reloj y la camara.
 *  def: { hora, tomas: [toma...] }
 *  toma: { d, cam: [[s, x,y,z, mx,my,mz, fov]...], claude, seres, hora, haz(u, S) }  o  { d, letra, sub }
 *  claude y seres: { x, z, y?, yaw, n: movimiento, a: [x, z] a donde camina, ojos, alza }. Sin y, pisa el suelo. */
export class Acto {
  constructor(t, def, letrero) {
    Object.assign(this, { t, def, letrero, i: -1, u: 0, r: 0, actores: new Map(), sueltos: [] });
    this.cine = this; // para el juego, esta escena es una cinematica
    this.lista = new Promise(f => {
      this.listo = f;
    });
    const J = (this.J = t.jug);
    J.libre = false;
    J.auto = false;
    J.palo = null;
    J.accion = null;
    J.vida = 1;
    J.agua = 0.9;
    t.vida.muda = true;
    this.meta0 = t.vida.meta;
    for (const e of def.gente ? [] : t.vida.l.filter(o => o.rol !== 'actor')) {
      t.saca(e);
    }
    this.marco = new Marco();
    t.locales()?.presta();
    this.luz = prestaFoco(0xffe2c0, 16, 1.5);
    this.luz2 = prestaFoco(0xbfd8ff, 60, 1.3);
    this.chispas = new Chispas(t.esc, 420, '3.6,1.5,.42', 5);
    // todos los que salen existen desde el principio: nada se prepara a media toma
    for (const q of def.tomas) {
      const cuenta = {};
      for (const s of q.seres || []) {
        cuenta[s.k] = (cuenta[s.k] || 0) + 1;
        const l = this.actores.get(s.k) || this.actores.set(s.k, []).get(s.k);
        if (l.length < cuenta[s.k]) {
          l.push(t.actor(s.k, 0, -90, 0, 0, { r: 0, vuela: true, sinMancha: false }));
        }
      }
    }
    def.arma?.(this);
    t.camara = c => this.camara(c);
  }
  piso(x, z, alto = 1e4) {
    return this.t.mundo.altura?.(x, z, this.def.alto ?? alto) ?? 0;
  }
  empieza() {
    this.#toma(0);
  }
  /** Brinca a una toma (para las pruebas). */
  ve(i) {
    this.#toma(i);
  }
  #toma(i) {
    this.i = i;
    this.u = 0;
    const q = (this.q = this.def.tomas[i]);
    if (!q) {
      this.#acaba();
      return;
    }
    this.sueltos.length = 0;
    if (q.musica !== undefined) {
      this.t.cortoMusica?.(q.musica);
    }
    for (const l of this.actores.values()) {
      for (const e of l) {
        e.y = -90;
      }
    }
    if (q.letra) {
      this.letrero.pon(q.letra, q.sub, q.grande);
      return;
    }
    this.letrero.quita();
    const cuenta = {};
    this.vivos = (q.seres || []).map(s => {
      const n = (cuenta[s.k] = (cuenta[s.k] ?? -1) + 1);
      const e = this.actores.get(s.k)[n];
      Object.assign(e, { incl: 0, lado: 0, v: 0, luz: s.luz ?? e.luz, esc: s.esc ?? e.s.esc });
      this.t.clip(e, s.n || (s.a ? 'caminar' : 'quieto'), 0.01, s.desde);
      this.#pon(e, s, 0);
      return [e, s];
    });
    const c = q.claude;
    const R = this.J.rob;
    R.raiz.visible = !!c;
    if (c) {
      R.sentir(c.ojos || 'tranquilo');
      R.manos(c.mano || 'suelta');
      R.hacer(c.n || (c.a ? 'caminar' : 'quieto'), { fundido: 0.01 });
      this.#claude(c, 0);
    }
    this.toma = new Toma(q.cam);
    if (q.hora !== undefined && this.t.zona) {
      this.t.zona.cielo.poner(q.hora);
    }
    this.luz.intensity = this.luz2.intensity = 0;
    aire.uPrende.value = 1;
    q.entra?.(this);
  }
  /** Donde va alguien en el segundo u de la toma. */
  #sitio(s, u) {
    const k = s.a ? lim((u - (s.sale || 0)) / ((s.dura || this.q.d) - (s.sale || 0))) : 0;
    const x = s.a ? mez(s.x, s.a[0], k) : s.x;
    const z = s.a ? mez(s.z, s.a[1], k) : s.z;
    const y = s.y !== undefined ? (s.ay !== undefined ? mez(s.y, s.ay, k) : s.y) - (s.baja || 0) : this.piso(x, z) + (s.alza || 0) - (s.baja || 0);
    const yaw = s.yaw ?? (s.a ? Math.atan2(s.a[0] - s.x, s.a[1] - s.z) : 0);
    const v = s.a && k > 0 && k < 1 ? Math.hypot(s.a[0] - s.x, s.a[1] - s.z) / ((s.dura || this.q.d) - (s.sale || 0)) : 0;
    return [x, y, z, yaw, v, k];
  }
  #pon(e, s, u) {
    const [x, y, z, yaw, v, k] = this.#sitio(s, u);
    Object.assign(e, { x, y, z, yaw, v });
    if (s.a && k >= 1 && !e.llego) {
      e.llego = true;
      this.t.clip(e, s.fin || 'quieto', 0.3);
    }
    if (k < 1) {
      e.llego = false;
    }
  }
  #claude(c, u) {
    const { J } = this;
    const [x, y, z, yaw, v, k] = this.#sitio(c, u);
    J.pos.set(x, y, z);
    J.giro = J.meta = yaw;
    J.v = v;
    J.vy = 0;
    J.estado = 'cine';
    J.accion = null;
    J.libre = false;
    J.rob.vista = null;
    if (c.a && k >= 1 && !this.llego) {
      this.llego = true;
      J.rob.hacer(c.fin || 'quieto', { fundido: 0.3 });
    }
    if (k < 1) {
      this.llego = false;
    }
  }
  /** Llama fn cuando la toma pasa por el segundo s. */
  una(s, fn) {
    if (this.u >= s && !this.sueltos.includes(s)) {
      this.sueltos.push(s);
      fn();
    }
  }
  actualizar(dt) {
    if (this.fuera || !this.q) {
      return;
    }
    this.r += dt;
    this.u += dt;
    const { q, u } = this;
    if (!q.letra) {
      for (const [e, s] of this.vivos) {
        this.#pon(e, s, u);
      }
      if (q.claude) {
        this.#claude(q.claude, u);
      }
      q.haz?.(u, this);
      this.chispas.paso(dt);
      const antes = this.def.tomas[this.i - 1];
      const luego = this.def.tomas[this.i + 1];
      const abre = q.abre ?? (!antes || antes.letra ? FUNDE : 0);
      const cierra = q.cierra ?? (!luego || luego.letra ? FUNDE : 0);
      this.t.efe.mF.uniforms.negro.value = Math.max(abre ? 1 - lim(u / abre) : 0, cierra ? lim((u - q.d + cierra) / cierra) : 0);
    } else {
      this.t.efe.mF.uniforms.negro.value = 1;
    }
    if (u >= q.d) {
      this.#toma(this.i + 1);
    }
  }
  camara(cam) {
    if (!this.q?.cam) {
      return;
    }
    const [, x, y, z, mx, my, mz, fov] = this.toma.en(this.u);
    cam.position.set(x, y, z);
    if (Math.abs(cam.fov - fov) > 1e-3) {
      cam.fov = fov;
      cam.updateProjectionMatrix();
    }
    cam.lookAt(mx, my, mz);
  }
  saltar() {
    if (!this.fuera && this.r > 0.6) {
      this.#acaba();
    }
  }
  #acaba() {
    if (this.fuera) {
      return;
    }
    this.fuera = true;
    this.t.efe.mF.uniforms.negro.value = 1;
    this.listo();
  }
  salir() {
    this.fuera = true;
    aire.uPrende.value = 1;
    regresaFoco(this.luz);
    regresaFoco(this.luz2);
    this.t.locales()?.recupera();
    this.chispas.fin();
    this.marco.fin();
    this.t.camara = null;
    this.t.vida.meta = this.meta0;
    this.def.desarma?.(this);
    Object.assign(this.J, { estado: 'suelo', v: 0 });
    this.J.rob.raiz.visible = true;
    this.J.rob.hacer('quieto', { fundido: 0.01 });
    this.J.rob.sentir('tranquilo');
  }
}
/** Dibuja una luz de la escena en su lugar. */
export const alumbra = (f, x, y, z, fuerza, alcance = 16, color) => {
  f.position.set(x, y, z);
  f.intensity = fuerza;
  f.distance = alcance;
  if (color !== undefined) {
    f.color.set(color);
  }
};
