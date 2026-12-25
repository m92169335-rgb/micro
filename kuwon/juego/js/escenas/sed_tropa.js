// "La Sed": quien llega, donde se para y con quien pelea. Todo sale del segundo de la cancion, sin azar que cambie.
import * as THREE from 'three';
import { CENTRO, M } from './sed_tomas.js';

const lim = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mez = (a, b, k) => a + (b - a) * k;
const ESTE = Math.PI / 2;
/** Altura del suelo del Umbral: plaza y escalinata que baja al mar. */
export const piso = x => (x > -62 ? 7 : Math.max(-1.6, 6.75 + (x + 62) / 3));
const dado = semilla => {
  let s = semilla;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
};

/** Lucecitas: las barcas del horizonte y los ojos de la Camada. Cada una nace en su segundo. */
export class Luces {
  constructor(escena, puntos, { color, tam, vel = 0 }) {
    const n = puntos.length;
    const pos = new Float32Array(n * 3);
    const nace = new Float32Array(n);
    puntos.forEach((p, i) => {
      pos.set([p[0] + CENTRO, p[1], p[2]], i * 3);
      nace[i] = p[3];
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('nace', new THREE.BufferAttribute(nace, 1));
    this.u = { u: { value: -99 }, fuerza: { value: 1 }, color: { value: new THREE.Color(...color) } };
    this.o = new THREE.Points(
      g,
      new THREE.ShaderMaterial({
        uniforms: this.u,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        vertexShader: `attribute float nace; uniform float u; varying float a;
          void main(){
            vec3 p=position; float f=fract(nace*37.7+position.z*.13);
            p.x+=${vel.toFixed(2)}*max(0.,u-nace); p.y+=${vel ? '.35*sin(u*1.3+f*40.)' : '0.'};
            vec4 q=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*q;
            a=smoothstep(0.,.35,u-nace)*(.72+.28*sin(u*(2.+f*3.)+f*50.));
            float s=${tam.toFixed(1)}/-q.z; a*=min(1.,.35+s*.25); gl_PointSize=clamp(s,2.2,22.)*step(nace,u);
          }`,
        fragmentShader: `uniform vec3 color; uniform float fuerza; varying float a;
          void main(){ float d=length(gl_PointCoord-.5); gl_FragColor=vec4(color*(smoothstep(.5,.05,d)+smoothstep(.2,.0,d)),a*fuerza); }`,
      }),
    );
    this.o.frustumCulled = false;
    this.o.renderOrder = 5;
    escena.add(this.o);
  }
  fin() {
    this.o.removeFromParent();
    this.o.geometry.dispose();
    this.o.material.dispose();
  }
}
export function mar() {
  const r = dado(77);
  const l = [[-330, 2.4, -14, M.islas + 0.1]];
  for (let i = 0; i < 11; i++) {
    l.push([-300 - r() * 140, 2.4, (r() - 0.5) * 300, 7.8 + i * 0.27]);
  }
  for (let i = 0; i < 2600; i++) {
    const lejos = r() ** 0.7;
    const x = -270 - lejos * 1500;
    l.push([x, 1.6 + r() * 1.6, (r() - 0.5) * (420 + lejos * 2700), 12.6 + (1 - r() ** 1.6) * 5 + lejos * 1.5]);
  }
  return l;
}
export function ojos() {
  const r = dado(1234);
  const l = [];
  const par = (x, y, z, s) => l.push([x, y, z - 0.17, s], [x, y, z + 0.17, s]);
  for (let i = 0; i < 1500; i++) {
    par(64 + r() * 60, 7.6 + r() * 2.2, (r() - 0.5) * 150, 98.5 + r() * 1.5);
  }
  for (let i = 0; i < 3500; i++) {
    const x = 66 + r() ** 1.5 * 330;
    par(x, 9 + r() ** 1.8 * 105, (r() - 0.5) * (170 + x * 1.5), 99.1 + r() * 1.9);
  }
  return l;
}

/** Hace la lista de quienes vienen. `si(clave)` dice si ese pueblo te debe algo. */
export class Tropa {
  constructor(t, si) {
    this.t = t;
    this.gente = [];
    this.lobos = [];
    this.barcos = [];
    this.velas = [];
    this.colosos = [];
    const r = (this.r = dado(4021));
    if (si('islas')) {
      this.#pueblo(['isla_a', 'isla_b'], 34, [-14, 14], 22, 9);
      for (let i = 0; i < 26; i++) {
        const fila = Math.floor(i / 9);
        if (fila && Math.abs((i % 9) - 4) > 1) {
          continue; // ahi se levantan los gigantes
        }
        const e = this.#pon('barco', -900, 0, 0, ESTE);
        Object.assign(e, { fx: -93 - fila * 17 - r() * 5, fz: ((i % 9) - 4) * 10.5 + (r() - 0.5) * 5, llega: 24 + fila * 3.4 + r() * 2, luz: 2.2 });
        this.barcos.push(e);
        if (fila) {
          const p = this.#pon(i % 2 ? 'isla_a' : 'isla_b', -900, 0, 0, ESTE);
          p.barco = e;
          t.clip(p, 'mira', 0.01);
          this.barcos.push(p);
        }
      }
    }
    if (si('africa')) {
      this.#pueblo(['asoma', 'kerenn', 'mbolu'], 39, [-45, -17], 55, 8, true);
      for (let i = 0; i < 12; i++) {
        const lado = i % 2 ? 1 : -1;
        const e = this.#pon('velero', -900, 0, 0, ESTE, { esc: 1.5 + r() * 0.35 });
        e.tin = e.s.tinte(() => ((i % 3) + 0.5) / 3); // cada nacion, su color
        Object.assign(e, { fx: -152 - Math.floor(i / 4) * 34 - r() * 8, fz: lado * (20 + (Math.floor(i / 2) % 2) * 34 + r() * 8), llega: 53 + Math.floor(i / 4) * 5, luz: 2 });
        this.velas.push(e);
      }
    }
    if (si('kirks')) {
      this.#pueblo(['odre', 'espira', 'tronco'], 18, [17, 32], 74, 6.5);
      for (const [x, z, s, esc] of [[-103, 34, 67.9, 10.5], [-108, -36, 77.2, 9.6], [-160, 2, 79.4, 11.5]]) {
        const e = this.#pon('coloso', x, -60, z, ESTE, { esc });
        Object.assign(e, { fx: x, fz: z, sale: s, luz: 2.4 });
        this.colosos.push(e);
      }
    }
    if (si('titan')) {
      this.titan = this.#pon('titan', -900, 0, 42, ESTE);
    }
    if (si('raices')) {
      this.#pueblo(['raices_a', 'raices_b'], 18, [33, 45], 82, 7);
    }
    if (si('presos')) {
      this.#pueblo(['preso'], 16, [-30, 30], 84, 7);
    }
    // la Camada: uno por persona, y los que sobran llenan la plaza
    const n = Math.max(64, this.gente.length + 22);
    for (let i = 0; i < n; i++) {
      const e = this.#pon('cachorro', 900, 0, 0, -ESTE);
      const q = this.gente[i];
      Object.assign(e, { x0: 14 + r() * 46, z0: q ? lim(q.cz + (r() - 0.5) * 12, -56, 56) : (r() - 0.5) * 108, i_: i, luz: 2.6, q });
      this.lobos.push(e);
    }
    this.aire = [0, 1, 2, 3].map(i => Object.assign(this.#pon('helice', 900, 40, 0, -ESTE), { i_: i, luz: 2 }));
  }
  #pon(k, x, y, z, yaw, ex = {}) {
    return this.t.actor(k, x + CENTRO, y, z, yaw, { r: 0, vuela: true, sinMancha: true, ...ex });
  }
  /** Un pueblo desembarca, sube la escalinata y toma su lugar en los escalones. */
  #pueblo(especies, n, [z0, z1], sale, dura, naciones) {
    const { r } = this;
    for (let i = 0; i < n; i++) {
      const ancho = z1 - z0;
      const tercio = naciones ? Math.floor((i / n) * 3) : 0;
      const k = especies[naciones ? tercio : i % especies.length];
      const z = naciones ? z0 + (ancho * (tercio + r())) / 3 : z0 + ancho * ((i * 0.618 + r() * 0.12) % 1);
      const e = this.#pon(k, -900, 0, 0, ESTE);
      const x = -60.5 - (i % 7) * 2.6 - r() * 1.2;
      Object.assign(e, { x0: x, z0: z < 0 ? Math.min(z, -7) : Math.max(z, 5), sale: sale + r() * dura, paso: k === 'tronco' ? 1.5 : 1.35 + r() * 0.25, i_: this.gente.length, mio: r() });
      e.cx = -38 + r() * 40;
      e.cz = lim(z * 0.8 + (r() - 0.5) * 10, -54, 54);
      const libre = e.cx > -30 ? 9.5 : 7;
      if (Math.abs(e.cz) < libre) {
        e.cz = (e.cz < 0 ? -1 : 1) * (libre + r() * 8); // el camino de Claude queda libre
      }
      e.choca = M.guerra + 2.2 + (e.cx + 40) / 9 + r() * 1.6;
      e.ritmo = 2.1 + r() * 1.5;
      this.gente.push(e);
    }
  }
  #en(e, x, y, z) {
    e.x = x + CENTRO;
    e.y = y;
    e.z = z;
  }
  #una(e, k, n, fundido = 0.25, desde) {
    if (e.hizo !== k) {
      e.hizo = k;
      this.t.clip(e, 'quieto', 0.01);
      this.t.clip(e, n, fundido, desde);
    }
  }

  // ---------- llegan
  #barca(e, u) {
    if (e.barco) {
      const b = e.barco;
      e.x = b.x + 1.2;
      e.y = b.y + 0.62;
      e.z = b.z;
      e.v = 0;
      return;
    }
    const falta = Math.max(0, e.llega - u);
    const x = e.fx - (falta * falta) / (falta + 3) * 9.5;
    this.#en(e, u < M.islas ? -900 : x, 0.12 * Math.sin(u * 1.1 + e.fz) - (u < M.islas ? 60 : 0), e.fz);
    e.incl = 0.025 * Math.sin(u * 0.9 + e.fx);
    e.lado = 0.03 * Math.sin(u * 1.2 + e.fz * 2);
    e.v = falta > 0.5 ? 5 : 0.4;
    this.t.clip(e, falta > 0.5 ? 'caminar' : 'quieto', 1.2);
  }
  #vela(e, u) {
    const falta = Math.max(0, e.llega + 5 - u);
    this.#en(e, e.fx - falta * 6.2, u < M.africa - 3 ? -80 : 0.25 * Math.sin(u * 0.7 + e.fz), e.fz);
    e.lado = 0.045 * Math.sin(u * 0.6 + e.fx);
    e.v = 4;
    this.t.clip(e, falta > 1 ? 'caminar' : 'quieto', 2);
  }
  #coloso(e, u, i) {
    const k = lim((u - e.sale) / 5.2);
    const sube = 1 - (1 - k) ** 2.6;
    const y = mez(-46, -8.5, sube) + 0.35 * Math.sin(u * 0.6 + i * 2);
    let x = e.fx;
    let z = e.fz;
    let n = k > 0.5 && u < e.sale + 7.5 ? 'brama' : 'quieto';
    let yaw = ESTE;
    if (u > M.guerra) { // caminan por el agua a los lados de la plaza
      const lado = i === 2 ? 0 : lim((u - M.guerra) / 15);
      x += lim(lado * 2 - 0.9) * 62;
      z += (i ? -1 : 1) * lim(lado * 2) * 38;
      n = lado > 0 && lado < 1 ? 'caminar' : 'quieto';
      e.v = 4.2;
      if (i < 2 && lado === 1) {
        yaw = i ? 0.55 : Math.PI - 0.55;
        const c = Math.floor((u - [117.4, 132.2][i]) / 7.6);
        const f = u - [117.4, 132.2][i] - c * 7.6;
        if (c >= 0 && f < 3.4 && u < M.apaga - 1) {
          this.#una(e, `g${c}`, 'golpe', 0.3);
          n = null;
        }
      }
    }
    e.yaw += Math.atan2(Math.sin(yaw - e.yaw), Math.cos(yaw - e.yaw)) * 0.04;
    this.#en(e, x, y, z);
    if (n) {
      e.hizo = 0;
      this.t.clip(e, n, 0.8);
    }
  }
  #perro(u) {
    const e = this.titan;
    const k = u - 83;
    let x = -118 + 13.5 * k;
    let z = 42;
    let n = 'correr';
    let v = 13.5;
    let salto = x > -98 && x < -80 ? Math.sin(((x + 98) / 18) * Math.PI) * 5 : 0;
    if (x > -66) {
      x = -66;
      n = 'quieto';
      v = 0;
      salto = 0;
    }
    if (u > M.guerra) {
      const s = Math.min(u - M.guerra, 40) * 11; // corre en ocho por la plaza, por fuera de Claude
      const a = s / 27;
      if (s < 60) {
        x = -66 + s;
        z = 42 - Math.sin((s / 60) * Math.PI) * 6;
        e.yaw = ESTE;
      } else {
        const b = a - 60 / 27;
        x = -6 + Math.sin(b) * 27;
        z = 42 - (1 - Math.cos(b)) * 9;
        e.yaw = Math.atan2(Math.cos(b) * 27, -Math.sin(b) * 9);
      }
      v = u - M.guerra < 40 ? 11 : 0;
      n = v ? 'correr' : 'quieto';
      salto = v ? Math.abs(Math.sin(u * 2.2)) * 0.7 : 0;
    }
    this.#en(e, x, u < 82.5 ? -80 : piso(x) + salto, z);
    e.v = v;
    this.t.clip(e, n, 0.4);
  }

  // ---------- pelean
  #persona(e, u) {
    const camina = (u - e.sale) * e.paso;
    let x = -86.5 + camina;
    let z = mez(e.z0 * 0.9, e.z0, lim(camina / 12));
    if (camina < 0) {
      this.#en(e, -86.5, -60, z);
      return;
    }
    if (u < M.guerra) {
      const ya = x >= e.x0;
      x = Math.min(x, e.x0);
      this.#en(e, x, piso(x), z);
      e.yaw = ESTE + (ya ? (e.mio - 0.5) * 0.3 : 0);
      e.v = ya ? 0 : e.paso;
      const saluda = ya && u < e.sale + 18 && u > e.sale + 14 && e.mio > 0.7;
      this.t.clip(e, ya ? (saluda && e.s.clips.saluda ? 'saluda' : 'quieto') : 'caminar', 0.4);
      return;
    }
    if (u < e.choca) {
      const k = lim((u - M.guerra - e.mio * 0.5) / (e.choca - M.guerra - e.mio * 0.5));
      x = mez(e.x0, e.cx, k);
      z = mez(e.z0, e.cz, k);
      this.#en(e, x, piso(x), z);
      e.yaw = Math.atan2(e.cx - e.x0, e.cz - e.z0);
      e.v = Math.min(8, Math.hypot(e.cx - e.x0, e.cz - e.z0) / (e.choca - M.guerra));
      this.t.clip(e, e.s.clips.correr ? 'correr' : 'caminar', 0.2);
      return;
    }
    const kirk = !e.s.clips.punetazo;
    const s = u - e.choca;
    const c = Math.floor(s / e.ritmo);
    this.#en(e, e.cx + Math.sin(s * 0.33 + e.i_) * 1.6, 7, e.cz + Math.cos(s * 0.27 + e.i_) * 1.4);
    e.v = 0;
    if (u > M.apaga - 0.4) {
      e.v = 0;
      if (e.hizo !== 'paz') {
        e.hizo = 'paz';
        this.t.clip(e, 'quieto', 0.5);
      }
      return;
    }
    const lobo = this.lobos[e.i_];
    e.yaw = Math.atan2(lobo.x - e.x, lobo.z - e.z);
    if (kirk) {
      this.t.clip(e, 'platica', 0.3);
      e.incl = 0.35 * Math.max(0, Math.sin((s / e.ritmo) * Math.PI * 2)) ** 3;
      return;
    }
    const j = (c * 7 + e.i_ * 3) % 9;
    this.#una(e, c, ['punetazo', 'patada', 'bloquea', 'punetazo2', 'derribo', 'patada2', 'bloquea', 'punetazo', 'patada'][j], 0.16, 0);
  }
  /** Los lobos: aparecen con sus ojos, corren, muerden, salen volando y vuelven. */
  #lobo(e, u, suyos) {
    const { q } = e;
    if (u < 98.2 + (e.i_ % 9) * 0.12) {
      this.#en(e, 40, -60, 0);
      return;
    }
    e.incl = e.lado = 0;
    if (suyos) {
      return;
    }
    if (!q && this.colosos.length > 1) {
      this.#aplastado(e, u);
      return;
    }
    const meta = q ? [q.cx + 2.1, q.cz + ((e.i_ % 3) - 1) * 0.8] : [-20 + (e.i_ % 9) * 5, e.z0];
    const choca = q ? q.choca : M.guerra + 6 + (e.i_ % 5);
    if (u < choca) {
      const k = lim((u - M.guerra + 0.4) / (choca - M.guerra + 0.4)) ** 1.15;
      this.#en(e, mez(e.x0, meta[0], k), 7, mez(e.z0, meta[1], k));
      e.yaw = Math.atan2(meta[0] - e.x0, meta[1] - e.z0);
      e.v = k > 0 ? 9 : 0;
      this.t.clip(e, k > 0 ? 'correr' : 'quieto', 0.2);
      return;
    }
    const ritmo = q ? q.ritmo : 3.1;
    const f = ((u - choca) / ritmo) % 1;
    const c = Math.floor((u - choca) / ritmo);
    const bx = q ? q.x - CENTRO : meta[0];
    const bz = q ? q.z : meta[1];
    const a = e.i_ * 2.4 + c * 1.9;
    // muerde (cerca), recibe (sale) y vuelve
    const lejos = f < 0.22 ? mez(3.4, 1.5, f / 0.22) : f < 0.5 ? mez(1.5, 5.2, 1 - (1 - (f - 0.22) / 0.28) ** 2) : mez(5.2, 3.4, (f - 0.5) / 0.5);
    const vuela = f > 0.22 && f < 0.5 ? Math.sin(((f - 0.22) / 0.28) * Math.PI) * (c % 3 ? 0.7 : 2.2) : 0;
    const paz = u > M.apaga - 0.4;
    if (paz) {
      if (e.hizo !== 'paz') {
        e.hizo = 'paz';
        this.t.clip(e, 'quieto', 0.4);
        e.y = 7;
        e.v = 0;
      }
      return;
    }
    this.#en(e, bx + Math.sin(a) * lejos, 7 + vuela, bz + Math.cos(a) * lejos);
    e.incl = vuela ? -vuela * 0.35 : 0;
    e.lado = vuela ? vuela * 0.5 * (c % 2 ? 1 : -1) : 0;
    e.yaw = Math.atan2(-Math.sin(a), -Math.cos(a));
    e.v = 6;
    this.t.clip(e, 'correr', 0.2);
  }
  /** Los que rodean a un gigante y salen volando cuando baja los brazos. */
  #aplastado(e, u) {
    const lado = e.i_ % 2 ? 1 : -1;
    const golpe = lado > 0 ? 118.5 : 133.3;
    const a = e.i_ * 2.4;
    const R = 3 + (e.i_ % 5) * 1.5;
    const cx = -32 + Math.sin(a) * R;
    const cz = lado * (51 + Math.cos(a) * R * 0.8);
    const k = lim((u - M.guerra) / 9);
    const f = u - golpe - R * 0.03;
    this.#en(e, mez(e.x0, cx, k), 7, mez(e.z0, cz, k));
    e.yaw = k < 1 ? Math.atan2(cx - e.x0, cz - e.z0) : lado > 0 ? 0 : Math.PI;
    e.v = 8;
    this.t.clip(e, k > 0 && k < 1 ? 'correr' : 'quieto', 0.2);
    if (f > 0) {
      const alto = 9 + (e.i_ % 4) * 2;
      const vuela = Math.min(f, alto / 8);
      e.x += Math.sin(a) * 7 * vuela;
      e.z += Math.cos(a) * 7 * vuela;
      e.y = 7.1 + alto * vuela - 8 * vuela * vuela;
      e.incl = -vuela * 5;
      e.lado = vuela * 2.5;
      e.luz = Math.max(0.2, 2.6 - f);
    }
  }
  #helice(e, u) {
    const s = u - M.guerra - 1 - e.i_ * 1.4;
    if (s < 0 || u > M.apaga + 6) {
      this.#en(e, 900, -80, 0);
      return;
    }
    const a = s * 0.21 + e.i_ * 1.7;
    const R = 46 + e.i_ * 7;
    const baja = mez(70, 25 + e.i_ * 3, lim(s / 6));
    const x = -8 + Math.cos(a) * R;
    const z = Math.sin(a) * R * 1.25;
    this.#en(e, x, baja + Math.sin(u + e.i_) * 1.2, z);
    e.yaw = Math.atan2(-Math.sin(a) * R, Math.cos(a) * R * 1.25);
    e.lado = -0.22;
    e.incl = 0.1;
    e.v = 9;
    this.t.clip(e, 'caminar', 0.3);
  }
  /** `suyos`: lobos que ahora mueve la pelea de Claude. */
  actualizar(u, suyos) {
    for (const e of this.barcos) {
      this.#barca(e, u);
    }
    for (const e of this.velas) {
      this.#vela(e, u);
    }
    this.colosos.forEach((e, i) => this.#coloso(e, u, i));
    if (this.titan) {
      this.#perro(u);
    }
    for (const e of this.gente) {
      this.#persona(e, u);
    }
    for (const e of this.lobos) {
      this.#lobo(e, u, suyos.has(e));
    }
    for (const e of this.aire) {
      this.#helice(e, u);
    }
  }
  /** Al amanecer todos se quedan donde estaban, mezclados. */
  amanece() {
    const { t } = this;
    for (const e of this.aire) {
      e.y = -80;
    }
    this.lobos.forEach((e, i) => {
      e.hizo = 'alba';
      e.incl = e.lado = 0;
      e.y = 7;
      if (i % 3) {
        t.clip(e, 'reverencia', 0.01);
      }
    });
    this.gente.forEach((e, i) => {
      e.hizo = 'alba';
      e.incl = 0;
      e.y = 7;
      const c = e.s.clips;
      t.clip(e, i % 3 === 0 && c.sentado2 ? 'sentado2' : i % 3 === 1 && c.piso ? 'piso' : 'quieto', 0.01);
    });
  }
}
