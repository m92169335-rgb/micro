// La vida de los mundos: caminar, trabajar, platicar, esquivar a Claude, dormir. Todo sucede aunque nadie mire.
import * as THREE from 'three';
import { Especie, Manchas } from './seres.js';
import { MUNDOS } from './poblacion.js';
import { VOCES, NOMBRE, SALUDO, GENTE, KIWI } from './voces.js';
const TAU = Math.PI * 2;
const az = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));
const uno = l => l[Math.floor(Math.random() * l.length)];
const ang = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
const peso = l => {
  let s = az(l.reduce((a, q) => a + q[1], 0));
  for (const q of l) {
    if ((s -= q[1]) <= 0) {
      return q[0];
    }
  }
  return l[0][0];
};
const RADIO = {
  titan: 1.9,
  vela: 0.9,
  zancudo: 1.3,
  carguero: 0.7,
  tronco: 0.65,
  odre: 0.7,
  espira: 0.6,
  limpiador: 0.4,
};
const ANDA = {
  raices_a: ['caminar', 'lento', 'carga'],
  raices_b: ['caminar', 'lento', 'carga'],
  cel_a: ['lento', 'caminar'],
  mayordomo: ['lento', 'caminar'],
  celador: ['lento'],
  asoma: ['caminar', 'lento', 'carga'],
  kerenn: ['caminar', 'carga'],
  mbolu: ['caminar', 'carga'],
  isla_a: ['caminar', 'lento', 'carga'],
  isla_b: ['caminar', 'lento', 'carga'],
  tec: ['caminar', 'carga'],
  obrero: ['caminar', 'carga', 'lento'],
  sup_a: ['caminar', 'caminar', 'trota', 'carga'],
  sup_b: ['caminar', 'lento'],
};
const cache = new Map();
const giro = new THREE.Quaternion();
const v1 = new THREE.Vector3();
const esf = new THREE.Sphere();
export class Vida {
  constructor({ base, ui, son }) {
    Object.assign(this, { base, ui, son });
    this.l = [];
    this.esp = new Map();
    this.manchas = new Manchas();
    this.fr = new THREE.Frustum();
    this.mt = new THREE.Matrix4();
    this.densidad = 1;
    this.t = 0;
    this.turno = 0;
  }
  // ---------- armar un mundo
  async entrar(id, esc, mundo, jug, ext) {
    this.soltar();
    const turno = ++this.turno;
    const ficha = MUNDOS[id];
    this.id = id;
    this.w = mundo;
    this.jug = jug;
    this.ext = ext;
    this.M = ficha;
    this.esc = esc;
    if (!ficha) {
      return;
    }
    this.z = ext ? mundo.z : null;
    const pedidos = new Set();
    this.plan = [];
    this.k = null;
    ficha.escenas?.(this.#director(pedidos));
    for (const [k] of [...(ficha.gente || []), ...(ficha.barrio || []).flatMap(b => b.gente)]) {
      pedidos.add(k);
    }
    if (ficha.aves) {
      pedidos.add('ave');
    }
    if (ficha.faroles) {
      pedidos.add('farolero');
    }
    await Promise.all(
      [...pedidos].map(async k => {
        if (!cache.has(k)) {
          cache.set(
            k,
            Especie.cargar(this.base, k).catch(e => {
              cache.delete(k);
              throw e;
            }),
          );
        }
        const s = await cache.get(k);
        this.esp.set(k, s);
      }),
    );
    if (turno !== this.turno) {
      return;
    }
    this.g = new THREE.Group();
    for (const s of this.esp.values()) {
      const cuerpo = s.vestir(ext);
      if (ext) {
        cuerpo.forEach((q, i) => {
          q.userData.d = i ? 40 : 6;
        });
      }
      this.g.add(...cuerpo);
    }
    this.g.add(this.manchas.o);
    esc.add(this.g);
    this.se = new THREE.Scene();
    for (const s of this.esp.values()) {
      this.se.add(s.sm);
    }
    for (const p of this.plan) {
      p();
    }
    this.plan = [];
    this.meta = Math.round((ficha.n || 0) * this.densidad);
    for (let i = 0; i < this.meta * 14 && this.#pasean() < this.meta; i++) {
      this.#nace(true);
    }
    if (ficha.aves) {
      this.#parvada(ficha.aves);
    }
    for (let i = 0; i < (ficha.faroles || 0); i++) {
      this.#farol();
    }
    this.activa = true;
    if (ext) {
      mundo.cielo.extra = c => {
        const r = mundo.r;
        const a = r.autoClear;
        r.autoClear = false;
        r.render(this.se, c);
        r.autoClear = a;
      };
    }
  }
  soltar() {
    this.activa = false;
    this.l = [];
    this.hablando = null;
    this.cerca = null;
    this.k = null;
    this.g?.removeFromParent();
    this.g = null;
    for (const s of this.esp.values()) {
      s.t.forEach(t => {
        t.n = 0;
        t.listo();
      });
    }
    this.esp = new Map();
  }
  /** Palabras con las que cada mundo describe a sus habitantes. */
  #director(ped) {
    const yo = this;
    const z = this.z;
    const haz = f => this.plan.push(f);
    const inst = n => {
      const o = [];
      for (const [k, L] of Object.entries(z?.inst || {})) {
        if (k === n || (n.endsWith('*') && k.startsWith(n.slice(0, -1)))) {
          for (let i = 0; i < L.length; i += 10) {
            giro.fromArray(L, i + 3);
            o.push({ p: [L[i], L[i + 1], L[i + 2]], yaw: 2 * Math.atan2(giro.y, giro.w), e: L[i + 7] });
          }
        }
      }
      return o;
    };
    const loc = o => (lx, ly) => {
      const coseno = Math.cos(o.yaw);
      const seno = Math.sin(o.yaw);
      const a = lx * o.e;
      const b = -ly * o.e;
      return Object.assign([o.p[0] + a * coseno + b * seno, o.p[2] - a * seno + b * coseno], { o });
    };
    const v = {
      pon(k, x, z_, yaw, ex = {}) {
        ped.add(k);
        haz(() => {
          const suelo = yo.#alt(x, z_, ex.y ?? 1e4);
          if (yo.#mojado(suelo)) {
            return;
          }
          yo.#alta(k, x, suelo, z_, yaw, { rol: 'fijo', ...ex });
        });
      },
      junto(k, l, lx, ly, g, ex) {
        const L = l(lx, ly);
        const [x, z_] = L;
        const o = L.o;
        ped.add(k);
        haz(() => {
          const p = { x, y: yo.#alt(x, z_, o.p[1] + 1), z: z_ };
          if (yo.#mojado(p.y) || Math.abs(p.y - o.p[1]) > 2.5) {
            return;
          }
          if (!ex.giraA) {
            yo.#fuera(p, 0.3);
          }
          let yaw = o.yaw + g;
          if (ex.par) {
            yaw = o.yaw + (ex.par * Math.PI) / 2;
          }
          if (ex.giraA) {
            yaw = Math.atan2(o.p[0] - p.x, o.p[2] - p.z);
          }
          yo.#alta(k, p.x, p.y, p.z, yaw, { rol: 'fijo', ...ex });
        });
      },
      de(n, cada, f, lejos) {
        inst(n).forEach((o, i) => {
          if (i % cada || (lejos && Math.hypot(o.p[0] - z.nacer[0], o.p[2] + z.nacer[1]) > lejos)) {
            return;
          }
          f(loc(o), i);
        });
      },
      bancas(ks, prob) {
        ks.forEach(k => ped.add(k));
        inst('banca').forEach(o => {
          for (const s of [-1, 1]) {
            if (Math.random() < prob) {
              const [x, z_] = loc(o)(s * 0.52, -0.03);
              haz(() =>
                yo.#alta(uno(ks), x, o.p[1], z_, o.yaw, {
                  rol: 'fijo',
                  sentado: 1,
                  fijo: uno([['sentado', 'sentado2'], ['sentado2'], ['sentado']]),
                }),
              );
            }
          }
        });
      },
      puestos(ks) {
        ks.forEach(k => ped.add(k));
        inst('puesto*').forEach(o => {
          const l = loc(o);
          const [x, z_] = l(az(-0.5, 0.5), -0.02);
          const k = uno(ks);
          haz(() =>
            yo.#alta(k, x, o.p[1], z_, o.yaw, {
              rol: 'fijo',
              vende: 1,
              fijo: ['ofrece', 'trabaja', 'espera', 'platica2'].filter(c => c !== 'ofrece' || 1),
            }),
          );
          if (Math.random() < 0.72) {
            const [a, b] = l(az(-0.9, 0.9), -1.95);
            haz(() => {
              const p = { x: a, y: o.p[1], z: b };
              p.y = yo.#alt(a, b, o.p[1] + 0.6);
              yo.#alta(uno(ks), a, p.y, b, o.yaw + Math.PI + az(-0.25, 0.25), {
                rol: 'fijo',
                fijo: ['escucha', 'platica3', 'espera'],
              });
            });
          }
        });
      },
      platicas(ks, focos, n) {
        ks.forEach(k => ped.add(k));
        haz(() => {
          for (let i = 0, t = 0; i < n && t < n * 30; t++) {
            const [cx, cz, r] = focos[i % focos.length];
            const angulo = az(TAU);
            const lejos = Math.sqrt(az(1)) * r;
            const x = cx + Math.cos(angulo) * lejos;
            const z_ = cz + Math.sin(angulo) * lejos;
            const suelo = yo.#alt(x, z_, 1e4 > 0 ? yo.#nivel(cx, cz) : 0);
            if (!yo.#sirve(x, suelo, z_, 1.3)) {
              continue;
            }
            const m = Math.random() < 0.3 ? 3 : 2;
            const g0 = az(TAU);
            const G = [];
            const R = ks.some(k => RADIO[k]) ? 1.25 : m === 2 ? 0.62 : 0.78;
            for (let j = 0; j < m; j++) {
              const g = g0 + (j / m) * TAU;
              const ser = yo.#alta(uno(ks), x + Math.sin(g) * R, suelo, z_ + Math.cos(g) * R, g + Math.PI, {
                rol: 'platica',
                G,
                j,
              });
              ser.y = yo.#alt(ser.x, ser.z, suelo + 0.5);
              G.push(ser);
            }
            G.turno = 0;
            G.t = az(3, 7);
            i++;
          }
        });
      },
      piso(ks, focos, n) {
        ks.forEach(k => ped.add(k));
        haz(() => {
          for (const [cx, cz, r] of focos) {
            for (let i = 0, t = 0; i < n && t < 80; t++) {
              const angulo = az(TAU);
              const x = cx + Math.cos(angulo) * r * az(0.4, 1);
              const z_ = cz + Math.sin(angulo) * r * az(0.4, 1);
              const suelo = yo.#alt(x, z_, yo.#nivel(cx, cz));
              if (!yo.#sirve(x, suelo, z_, 0.6)) {
                continue;
              }
              yo.#alta(uno(ks), x, suelo, z_, Math.atan2(cx - x, cz - z_) + az(-0.5, 0.5), {
                rol: 'fijo',
                fijo: ['piso'],
                sentado: 1,
              });
              i++;
            }
          }
        });
      },
      presos() {
        ped.add('preso');
        for (const n of ['celda_norma', 'celda_norma2', 'celda_roja']) {
          inst(n).forEach(o => {
            if (o.p[1] > 26 || Math.random() < 0.5) {
              return;
            }
            const l = loc(o);
            const piso = Math.random() < 0.3;
            const [x, z_] = l(az(0.1, 1.3), piso ? az(1.3, 2.4) : az(0.95, 1.5));
            haz(() =>
              yo.#alta('preso', x, o.p[1] + 0.1, z_, o.yaw + az(-0.4, 0.4), {
                rol: 'fijo',
                sentado: piso ? 1 : 0,
                fijo: piso
                  ? ['piso']
                  : uno([
                      ['mira', 'espera'],
                      ['quieto', 'mira'],
                    ]),
              }),
            );
          });
        }
      },
      fauna(k, x, z_, n, r) {
        ped.add(k);
        haz(() => {
          for (let i = 0, t = 0; i < n && t < 160; t++) {
            const angulo = az(TAU);
            const lejos = Math.sqrt(az(1)) * r;
            const X = x + Math.cos(angulo) * lejos;
            const Z = z_ + Math.sin(angulo) * lejos;
            const suelo = yo.#alt(X, Z, 1e4);
            if (!yo.#sirve(X, suelo, Z, RADIO[k] || 0.5) || yo.#pend(X, Z, suelo) > 0.42) {
              continue;
            }
            yo.#alta(k, X, suelo, Z, az(TAU), {
              rol: 'pasea',
              fauna: 1,
              casa: [x, z_, r * 1.4],
              fijoSiempre: 1,
            });
            i++;
          }
        });
      },
      ronda(k, x, z_, r) {
        ped.add(k);
        haz(() =>
          yo.#alta(k, x, yo.#alt(x, z_, 3), z_, 0, { rol: 'pasea', casa: [x, z_, r], fijoSiempre: 1 }),
        );
      },
      kiwi(x, z_) {
        ped.add('kiwi');
        haz(() => {
          yo.k = yo.#alta('kiwi', x, yo.#alt(x, z_, 1e4), z_, Math.PI, {
            rol: 'kiwi',
            est: 'sentado',
            te: 3,
          });
        });
      },
    };
    return v;
  }
  #alta(tipo, x, y, z, yaw, ex = {}) {
    const especie = this.esp.get(tipo);
    const ser = {
      s: especie,
      k: tipo,
      x,
      y,
      z,
      yaw,
      esc: especie.esc * (especie.h.robot || tipo === 'kiwi' ? 1 : az(0.94, 1.06)),
      tin: especie.tinte(Math.random),
      f: 0,
      fb: 0,
      m: 0,
      b: null,
      rit: az(0.92, 1.08),
      te: az(2, 9),
      r: RADIO[tipo] || 0.32,
      v: 0,
      ...ex,
    };
    if (especie.h.robot && tipo !== 'limpiador') {
      ser.voz = 'robot';
    }
    const clip = ser.fijo ? uno(ser.fijo) : 'quieto';
    ser.clip = especie.clips[clip] || especie.clips.quieto || Object.values(especie.clips)[0];
    ser.f = az(ser.clip.c - 1);
    this.l.push(ser);
    return ser;
  }
  // ---------- actores de la historia
  /** Agrega especies al mundo ya cargado. */
  async traer(ks) {
    const turno = this.turno;
    await Promise.all(
      ks
        .filter(k => !this.esp.has(k))
        .map(async k => {
          if (!cache.has(k)) {
            cache.set(
              k,
              Especie.cargar(this.base, k).catch(e => {
                cache.delete(k);
                throw e;
              }),
            );
          }
          const s = await cache.get(k);
          if (turno !== this.turno || this.esp.has(k)) {
            return;
          }
          this.esp.set(k, s);
          const o = s.vestir(this.ext);
          if (this.ext) {
            o.forEach((q, i) => {
              q.userData.d = i ? 40 : 6;
            });
          }
          this.g.add(...o);
          this.se.add(s.sm);
        }),
    );
  }
  /** Un actor no decide nada: la escena lo mueve. ex: { anima: false = cuadro fijo en e.f, r: radio de choque, sinMancha, tin } */
  actor(k, x, y, z, yaw = 0, ex = {}) {
    const ser = this.#alta(k, x, y ?? this.#alt(x, z, 1e4), z, yaw, { rol: 'actor', ...ex });
    ser.esc = ex.esc ?? ser.s.esc;
    return ser;
  }
  saca(ser) {
    const i = this.l.indexOf(ser);
    if (i >= 0) {
      this.l.splice(i, 1);
    }
    if (this.hablando?.e === ser) {
      this.#calla();
    }
    if (this.k === ser) {
      this.k = null;
    }
  }
  clip(e, n, fund = 0.35, desde) {
    this.#pon(e, n, fund, desde);
  }
  lleva(ser, x, z, dt, anim = 'caminar', vel, alto = 'quieto') {
    const dx = x - ser.x;
    const dz = z - ser.z;
    const distancia = Math.hypot(dx, dz);
    const clip = ser.s.clips[anim];
    if (distancia < 0.15) {
      ser.v = 0;
      this.#pon(ser, alto, 0.4);
      return true;
    }
    const rapidez = Math.min(vel ?? (clip?.vel || 1), Math.max(0.5, distancia * 2.4));
    ser.v += (rapidez - ser.v) * (1 - Math.exp(-dt * 5));
    this.#gira(ser, Math.atan2(dx, dz), dt, 5);
    const paso = Math.min(distancia, ser.v * dt);
    ser.x += (dx / distancia) * paso;
    ser.z += (dz / distancia) * paso;
    this.#pon(ser, anim, 0.3);
    if (!ser.vuela) {
      this.#pisa(ser, dt);
    }
    return false;
  }
  // ---------- terreno
  #alt(x, z, y) {
    return this.w.altura(x, z, y);
  }
  #nivel(x, z) {
    return this.z?.cielo === 'interior' ? 4 : 1e4;
  }
  #mojado(y) {
    return this.z?.agua !== undefined && y < this.z.agua + 0.02;
  }
  #pend(x, z, y) {
    return (
      Math.max(
        Math.abs(this.#alt(x + 1, z, y) - this.#alt(x - 1, z, y)),
        Math.abs(this.#alt(x, z + 1, y) - this.#alt(x, z - 1, y)),
      ) / 2
    );
  }
  #fuera(punto, r) {
    const x = punto.x;
    const z = punto.z;
    (this.w.choca || this.w).resolver(punto, r);
    return Math.hypot(punto.x - x, punto.z - z) > 0.004;
  }
  #sirve(x, y, z, r) {
    if (this.z) {
      const mitad = (this.z.limite || this.z.lado * 0.47) - 1;
      if (Math.abs(x) > (this.z.limiteX || mitad) || Math.abs(z) > (this.z.limiteZ || mitad)) {
        return false;
      }
    }
    if (this.#mojado(y) || y < -200) {
      return false;
    }
    return !this.#fuera({ x, y, z }, r + 0.1);
  }
  /** Cuanto se puede avanzar en linea recta sin chocar, mojarse ni caerse. */
  #camino(x, y, z, a, L, r) {
    const seno = Math.sin(a);
    const coseno = Math.cos(a);
    const tramo = Math.max(0.7, r * 0.8);
    let d = 0;
    while (d < L) {
      const siguiente = d + tramo;
      const X = x + seno * siguiente;
      const Z = z + coseno * siguiente;
      const suelo = this.#alt(X, Z, y);
      if (Math.abs(suelo - y) > tramo * 0.55 || !this.#sirve(X, suelo, Z, r)) {
        break;
      }
      y = suelo;
      d = siguiente;
    }
    return d;
  }
  // ---------- poblacion que va y viene
  #pasean() {
    let n = 0;
    for (const e of this.l) {
      if (e.rol === 'pasea' && !e.fijoSiempre) {
        n++;
      }
    }
    return n;
  }
  #gente(x, z) {
    const ficha = this.M;
    for (const b of ficha.barrio || []) {
      if (Math.hypot(x - b.c[0], z - b.c[1]) < b.r) {
        return b.gente;
      }
    }
    return ficha.gente?.length ? ficha.gente : null;
  }
  #nace(inicio) {
    const ficha = this.M;
    const posJug = this.jug.pos;
    const [cerca, lejos] = ficha.r;
    let x;
    let z;
    const foco =
      ficha.focos && Math.random() < 0.55
        ? uno(
            ficha.focos
              .filter(f => Math.hypot(f[0] - posJug.x, f[1] - posJug.z) < lejos + f[2])
              .concat([null]),
          )
        : null;
    if (foco) {
      const angulo = az(TAU);
      const d = Math.sqrt(az(1)) * foco[2];
      x = foco[0] + Math.sin(angulo) * d;
      z = foco[1] + Math.cos(angulo) * d;
    } else {
      const angulo = az(TAU);
      const d = az(inicio ? 5 : cerca, lejos);
      x = posJug.x + Math.sin(angulo) * d;
      z = posJug.z + Math.cos(angulo) * d;
    }
    const distancia = Math.hypot(x - posJug.x, z - posJug.z);
    if (distancia < 4 || distancia > lejos * 1.2) {
      return;
    }
    if (!inicio && distancia < 60) {
      esf.set(v1.set(x, posJug.y + 1, z), 2.5);
      if (this.fr.intersectsSphere(esf)) {
        return;
      }
    }
    const gente = this.#gente(x, z);
    if (!gente) {
      return;
    }
    const tipo = peso(gente);
    const radio = RADIO[tipo] || 0.32;
    const suelo = this.#alt(
      x,
      z,
      this.z?.cielo === 'interior' || this.z?.nacer[3] !== undefined ? posJug.y + 1.5 : 1e4,
    );
    if (Math.abs(suelo - posJug.y) > 26 || !this.#sirve(x, suelo, z, radio + 0.25)) {
      return;
    }
    let mejor = 0;
    let mejorAngulo = 0;
    for (let i = 0, angulo = az(TAU); i < 5; i++, angulo += TAU / 5) {
      const libre = this.#camino(x, suelo, z, angulo, 22, radio + 0.15);
      if (libre > mejor) {
        mejor = libre;
        mejorAngulo = angulo;
      }
    }
    if (mejor < 5) {
      return;
    }
    for (const o of this.l) {
      if (Math.hypot(o.x - x, o.z - z) < o.r + radio + 0.4) {
        return;
      }
    }
    const ser = this.#alta(tipo, x, suelo, z, mejorAngulo, { rol: 'pasea' });
    ser.meta = [mejorAngulo, mejor - 0.5];
    ser.anda = uno(ANDA[tipo] || ['caminar']);
    ser.clip = ser.s.clips[ser.anda] || ser.s.clips.caminar;
    ser.f = az(ser.clip.c - 1);
  }
  #parvada(n) {
    for (let j = 0; j < Math.ceil(n / 8); j++) {
      const centro = { a: az(TAU), r: az(26, 70), h: az(22, 48), v: az(0.09, 0.15) * uno([-1, 1]) };
      const especie = this.esp.get('ave').tinte(Math.random);
      for (let i = 0; i < 8 && j * 8 + i < n; i++) {
        const ser = this.#alta('ave', 0, 0, 0, 0, {
          rol: 'ave',
          c: centro,
          i,
          dx: az(-7, 7),
          dy: az(-3, 3),
          da: -Math.abs(i - 3.5) * 0.035 - az(0.03),
        });
        ser.tin = especie;
        ser.esc = az(0.9, 1.3);
      }
    }
  }
  #farol() {
    const posJug = this.jug.pos;
    this.#alta('farolero', posJug.x + az(-30, 30), posJug.y + 3, posJug.z + az(-30, 30), 0, {
      rol: 'farol',
      te: 0,
      alt: az(2.7, 3.6),
    });
  }
  // ---------- animacion
  #pon(ser, nombre, fund = 0.35, desde) {
    const clip = ser.s.clips[nombre];
    if (!clip || clip === ser.clip) {
      return;
    }
    ser.b = ser.clip;
    ser.fb = ser.f;
    ser.m = 1;
    ser.vm = 1 / fund;
    ser.clip = clip;
    ser.f = desde ?? (clip.ciclo ? (clip.vel && ser.b.vel ? (ser.f / ser.b.c) * clip.c : az(clip.c - 1)) : 0);
    ser.fin = false;
  }
  #anima(ser, dt) {
    const clip = ser.clip;
    const ritmo = clip.vel && !ser.c ? ser.v / clip.vel : ser.rit;
    ser.f += dt * clip.fps * (clip.vel ? Math.min(1.7, Math.max(0.25, ritmo)) : ser.rit);
    if (ser.f >= clip.c) {
      if (clip.ciclo) {
        ser.f %= clip.c;
      } else {
        ser.f = clip.c - 0.01;
        ser.fin = true;
      }
    }
    if (ser.b) {
      ser.m -= dt * ser.vm;
      if (ser.m <= 0) {
        ser.b = null;
      }
    }
  }
  #gira(e, a, dt, k = 5) {
    e.yaw += ang(e.yaw, a) * (1 - Math.exp(-dt * k));
  }
  #pisa(ser, dt) {
    const suelo = this.#alt(ser.x, ser.z, ser.y + 0.1);
    ser.y += (suelo - ser.y) * (1 - Math.exp(-dt * 12));
    if (ser.r > 0.5 || ser.k === 'kiwi') {
      const largo = ser.r * 0.8 + 0.2;
      const seno = Math.sin(ser.yaw);
      const coseno = Math.cos(ser.yaw);
      const inclina =
        (this.#alt(ser.x + seno * largo, ser.z + coseno * largo, ser.y + 0.6) -
          this.#alt(ser.x - seno * largo, ser.z - coseno * largo, ser.y + 0.6)) /
        (2 * largo);
      ser.incl =
        (ser.incl || 0) +
        (Math.max(-0.5, Math.min(0.5, inclina)) - (ser.incl || 0)) * (1 - Math.exp(-dt * 5));
    }
  }
  // ---------- oficios
  #fijo(ser, dt, D) {
    const vuelve = (ser.yaw0 ??= ser.yaw);
    if ((ser.te -= dt) < 0 || (ser.fin && !ser.clip.ciclo)) {
      ser.te = az(6, 15);
      const nombre = uno(ser.fijo);
      this.#pon(ser, nombre, 0.5);
    }
    if (!ser.sentado && !ser.fijoGiro && D < 3 && !ser.s.h.bestia) {
      const posJug = this.jug.pos;
      const angulo = Math.atan2(posJug.x - ser.x, posJug.z - ser.z);
      if (Math.abs(ang(vuelve, angulo)) < 1.2) {
        this.#gira(ser, angulo, dt, 2.5);
      }
      if (!ser.saludo && D < 2.8 && Math.random() < dt * 0.6 && ser.s.clips.saluda && !ser.vende) {
        ser.saludo = 1;
        this.#pon(ser, 'saluda', 0.25);
        ser.te = 1.7;
      }
    } else if (!ser.sentado) {
      this.#gira(ser, vuelve, dt, 1.6);
    }
  }
  #platica(ser, dt) {
    const grupo = ser.G;
    if (ser.j === 0 && (grupo.t -= dt) < 0) {
      grupo.t = az(3.5, 8);
      grupo.turno = (grupo.turno + 1 + (Math.random() < 0.2 ? 1 : 0)) % grupo.length;
    }
    const hab = grupo.turno === ser.j;
    if (hab !== ser.hab || (ser.te -= dt) < 0) {
      ser.hab = hab;
      ser.te = az(3.5, 7);
      const clips = ser.s.clips;
      this.#pon(
        ser,
        hab
          ? uno(['platica', 'platica2', 'platica3', 'platica4', 'platica5'].filter(n => clips[n]))
          : uno(['escucha', 'escucha', 'espera', 'quieto'].filter(n => clips[n])),
        0.45,
      );
    }
  }
  #paseo(ser, dt, distancia) {
    const posJug = this.jug.pos;
    if (ser.pausa > 0) {
      ser.pausa -= dt;
      ser.v *= Math.exp(-dt * 8);
      if (distancia < 3.2 && !ser.fauna && !ser.s.h.kirk) {
        this.#gira(ser, Math.atan2(posJug.x - ser.x, posJug.z - ser.z), dt, 3);
        if (!ser.saludo && distancia < 2.8 && ser.s.clips.saluda && Math.random() < dt * 0.8) {
          ser.saludo = 1;
          this.#pon(ser, 'saluda', 0.25);
          ser.pausa = 2;
        }
      }
      if (ser.pausa <= 0) {
        ser.meta = null;
      }
      return this.#pisa(ser, dt);
    }
    if (!ser.meta) {
      let mejor = 0;
      let mejorAngulo = 0;
      const L = ser.fauna ? 30 : 24;
      for (let i = 0; i < 7; i++) {
        let a = ser.yaw + az(-1, 1) * (0.35 + i * 0.5);
        if (ser.casa && Math.hypot(ser.x - ser.casa[0], ser.z - ser.casa[1]) > ser.casa[2] * 0.8) {
          a = Math.atan2(ser.casa[0] - ser.x, ser.casa[1] - ser.z) + az(-1, 1) * (0.3 + i * 0.4);
        }
        let libre = this.#camino(ser.x, ser.y, ser.z, a, az(L * 0.4, L), ser.r + 0.12);
        if (
          ser.fauna &&
          Math.random() < 0.5 &&
          this.#pend(ser.x + Math.sin(a) * libre * 0.8, ser.z + Math.cos(a) * libre * 0.8, ser.y + 3) > 0.5
        ) {
          libre *= 0.3;
        }
        if (libre > mejor) {
          mejor = libre;
          mejorAngulo = a;
          if (libre > 9) {
            break;
          }
        }
      }
      if (mejor < 1.6) {
        ser.pausa = az(2, 5);
        this.#pon(ser, 'quieto');
        return;
      }
      ser.meta = [mejorAngulo, mejor - 0.4];
      ser.anda ??= uno(ANDA[ser.k] || ['caminar']);
    }
    // territorio: los grandes se detienen y te miran
    if (ser.k === 'titan' && distancia < 17) {
      ser.v *= Math.exp(-dt * 5);
      this.#pon(ser, 'quieto', 0.6);
      this.#gira(ser, Math.atan2(posJug.x - ser.x, posJug.z - ser.z), dt, 1.1);
      if ((ser.gr = (ser.gr || 0) - dt) < 0) {
        ser.gr = az(4, 7);
        this.son.habla('titan', distancia);
      }
      return this.#pisa(ser, dt);
    }
    if ((ser.k === 'zancudo' || ser.k === 'vela') && distancia < 7 && !ser.huye) {
      ser.huye = 5;
      const angulo = Math.atan2(ser.x - posJug.x, ser.z - posJug.z);
      let mejor = 0;
      let mejorAngulo = angulo;
      for (const o of [0, 0.6, -0.6, 1.2, -1.2]) {
        const libre = this.#camino(ser.x, ser.y, ser.z, angulo + o, 20, ser.r);
        if (libre > mejor) {
          mejor = libre;
          mejorAngulo = angulo + o;
        }
      }
      if (mejor > 2) {
        ser.meta = [mejorAngulo, mejor - 0.4];
      }
    }
    if (ser.huye) {
      ser.huye = Math.max(0, ser.huye - dt);
    }
    // cede el paso: a Claude y a los demas
    let freno = 1;
    let des = 0;
    const seno = Math.sin(ser.yaw);
    const coseno = Math.cos(ser.yaw);
    const mira = (x, z, r) => {
      const dx = x - ser.x;
      const dz = z - ser.z;
      const ad = dx * seno + dz * coseno;
      const la = dx * coseno - dz * seno;
      if (ad > -0.1 && ad < 1.7 + r && Math.abs(la) < r + ser.r + 0.18) {
        des += (la > 0 ? -1 : 1) * (1 - ad / (1.8 + r)) * 1.1;
        if (ad < r + ser.r + 0.3) {
          freno = Math.min(freno, 0.12);
        }
      }
    };
    mira(posJug.x, posJug.z, 0.4);
    for (const o of this.veci) {
      if (
        o !== ser &&
        Math.abs(o.x - ser.x) < 3.5 &&
        Math.abs(o.z - ser.z) < 3.5 &&
        Math.abs(o.y - ser.y) < 2
      ) {
        mira(o.x, o.z, o.r);
      }
    }
    if (freno < 1) {
      ser.atora = (ser.atora || 0) + dt;
      if (ser.atora > 1.6) {
        ser.atora = 0;
        ser.pausa = az(1, 2.5);
        ser.meta = null;
        ser.yaw += az(-1, 1);
        this.#pon(ser, 'quieto', 0.4);
        return;
      }
    } else {
      ser.atora = 0;
    }
    const nombre = ser.huye && ser.s.clips.correr ? 'correr' : ser.anda;
    const clip = ser.s.clips[nombre] || ser.s.clips.caminar;
    this.#pon(ser, clip.n, 0.4);
    const rapidez = clip.vel * (ser.esc / ser.s.esc) * ser.rit * freno;
    ser.v += (rapidez - ser.v) * (1 - Math.exp(-dt * 4));
    const [a, alcance] = ser.meta;
    this.#gira(ser, a + des, dt, ser.r > 1 ? 1.5 : 4);
    const d = ser.v * dt;
    const destino = { x: ser.x + Math.sin(ser.yaw) * d, y: ser.y, z: ser.z + Math.cos(ser.yaw) * d };
    if (des || Math.abs(ang(ser.yaw, a)) > 0.15) {
      this.#fuera(destino, ser.r);
      const suelo = this.#alt(destino.x, destino.z, ser.y + 0.1);
      if (
        Math.abs(suelo - ser.y) > 0.35 ||
        Math.hypot(destino.x - ser.x, destino.z - ser.z) > d + 0.12 ||
        this.#mojado(suelo)
      ) {
        ser.meta = null;
        ser.pausa = 0.6;
        this.#pon(ser, 'quieto');
        return;
      }
      if (Math.abs(ang(ser.yaw, a)) < 0.5 && des) {
        const estorbo = alcance - d;
        ser.meta = estorbo > 0 ? [a, estorbo] : null;
      }
    }
    ser.x = destino.x;
    ser.z = destino.z;
    if (ser.meta) {
      ser.meta[1] = alcance - d;
    }
    if (!ser.meta || ser.meta[1] <= 0) {
      ser.meta = null;
      if (des) {
        return;
      }
      if (Math.random() < (ser.fauna ? 0.6 : ser.k === 'limpiador' ? 0.1 : 0.28)) {
        ser.pausa = az(3, ser.fauna ? 14 : 8);
        this.#pon(ser, uno(['quieto', 'mira', 'espera', 'quieto'].filter(k => ser.s.clips[k])), 0.5);
      }
    }
    this.#pisa(ser, dt);
  }
  #perro(perro, dt, distancia, hora) {
    if (perro.orden) {
      return perro.orden(perro, dt);
    }
    const posJug = this.jug.pos;
    const noche = hora > 21 || hora < 5.5;
    const casa = [8.6, -7.6];
    const jugador = this.jug;
    let meta = null;
    let rapidez = 0;
    perro.te -= dt;
    if (perro.est === 'caricia') {
      if (perro.te < 0) {
        perro.est = 'sentado';
        perro.te = az(3, 6);
      }
    } else if (noche && distancia > 16) {
      const d = Math.hypot(casa[0] - perro.x, casa[1] - perro.z);
      if (d > 1.2) {
        meta = casa;
        rapidez = 2.2;
      } else {
        perro.est = 'duerme';
      }
    } else if (perro.est === 'duerme') {
      if (distancia < 5 || !noche) {
        perro.est = 'quieto';
        perro.te = 2;
      }
    } else if (distancia > (perro.sigue ? 2.6 : 6.5)) {
      perro.sigue = true;
      const lado =
        1.35 *
        Math.sign(
          Math.cos(jugador.giro) * (perro.x - posJug.x) - Math.sin(jugador.giro) * (perro.z - posJug.z) || 1,
        );
      meta = [
        posJug.x + Math.cos(jugador.giro) * lado - Math.sin(jugador.giro) * 0.8,
        posJug.z - Math.sin(jugador.giro) * lado - Math.cos(jugador.giro) * 0.8,
      ];
      rapidez = distancia > 9 || jugador.v > 3 ? 7.6 : distancia > 4.5 ? 3 : 1.7;
    } else {
      perro.sigue = false;
      if (perro.te < 0) {
        perro.est = uno(
          jugador.v > 0.5
            ? ['quieto', 'olfatea']
            : ['sentado', 'sentado', 'olfatea', 'juega', 'echado', 'quieto'],
        );
        perro.te = perro.est === 'juega' ? az(2, 3.5) : az(5, 11);
        if (perro.est === 'juega') {
          this.son.habla('perro');
        }
      }
    }
    if (meta) {
      if (!['caminar', 'trota', 'correr'].includes(perro.clip.n)) {
        perro.v = 0;
      }
      const angulo = Math.atan2(meta[0] - perro.x, meta[1] - perro.z);
      this.#gira(perro, angulo, dt, 6);
      perro.v += (rapidez - perro.v) * (1 - Math.exp(-dt * 3.5));
      const destino = {
        x: perro.x + Math.sin(perro.yaw) * perro.v * dt,
        y: perro.y,
        z: perro.z + Math.cos(perro.yaw) * perro.v * dt,
      };
      this.#fuera(destino, 0.28);
      if (!this.#mojado(this.#alt(destino.x, destino.z, perro.y + 1) + 0.5)) {
        perro.x = destino.x;
        perro.z = destino.z;
      }
      if (distancia > 70 && !noche) {
        perro.x = posJug.x - Math.sin(jugador.yaw) * 14;
        perro.z = posJug.z - Math.cos(jugador.yaw) * 14;
        perro.y = this.#alt(perro.x, perro.z, posJug.y + 4);
      }
      this.#pon(perro, perro.v > 4.3 ? 'correr' : perro.v > 1.9 ? 'trota' : 'caminar', 0.25);
      perro.est = 'quieto';
      perro.te = Math.max(perro.te, 1.2);
    } else {
      perro.v *= Math.exp(-dt * 9);
      if (perro.est !== 'duerme' && perro.est !== 'olfatea' && distancia < 6) {
        this.#gira(perro, Math.atan2(posJug.x - perro.x, posJug.z - perro.z), dt, 2.2);
      }
      this.#pon(perro, perro.est, 0.4);
    }
    this.#pisa(perro, dt);
  }
  #ave(ave, dt) {
    const centro = ave.c;
    const posJug = this.jug.pos;
    if (ave.i === 0) {
      centro.a += centro.v * dt;
    }
    const angulo = centro.a + ave.da * 4 * Math.sign(centro.v);
    const vaiven = Math.sin(this.t * 0.3 + ave.i);
    const coseno = Math.cos(angulo) * (centro.r + ave.dx);
    const seno = Math.sin(angulo) * (centro.r + ave.dx);
    ave.x = coseno + (centro.x ??= posJug.x);
    ave.z = seno + (centro.z ??= posJug.z);
    if (Math.hypot(centro.x - posJug.x, centro.z - posJug.z) > 60) {
      centro.x += (posJug.x - centro.x) * dt * 0.12;
      centro.z += (posJug.z - centro.z) * dt * 0.12;
    }
    const altura = Math.max(posJug.y, this.z?.agua ?? -1e3) + centro.h + ave.dy + vaiven;
    ave.y = ave.y ? ave.y + (altura - ave.y) * dt : altura;
    ave.yaw = Math.atan2(-Math.sin(angulo) * Math.sign(centro.v), Math.cos(angulo) * Math.sign(centro.v));
    ave.lado = -0.35 * Math.sign(centro.v);
    ave.te -= dt;
    if (ave.te < 0) {
      ave.te = az(1.5, 5);
      this.#pon(ave, ave.clip.n === 'quieto' ? 'caminar' : uno(['quieto', 'caminar']), 0.5);
    }
  }
  #farolero(ser, dt, D, hora) {
    const posJug = this.jug.pos;
    if ((ser.te -= dt) < 0) {
      ser.te = az(5, 12);
      const angulo = az(TAU);
      const radio = az(5, 28);
      ser.ir = [posJug.x + Math.sin(angulo) * radio, posJug.z + Math.cos(angulo) * radio];
    }
    const dx = ser.ir[0] - ser.x;
    const dz = ser.ir[1] - ser.z;
    const distancia = Math.hypot(dx, dz);
    const rapidez = distancia > 1 ? Math.min(2.2, distancia * 0.5) : 0;
    ser.v += (rapidez - ser.v) * dt * 1.5;
    if (distancia > 0.5) {
      this.#gira(ser, Math.atan2(dx, dz), dt, 2);
    }
    const destino = {
      x: ser.x + Math.sin(ser.yaw) * ser.v * dt,
      y: ser.y - 1,
      z: ser.z + Math.cos(ser.yaw) * ser.v * dt,
    };
    if (this.#fuera(destino, 0.4)) {
      ser.te = Math.min(ser.te, 0.5);
    }
    ser.x = destino.x;
    ser.z = destino.z;
    ser.y += (this.#alt(ser.x, ser.z, posJug.y + 2) + ser.alt - ser.y) * (1 - Math.exp(-dt * 2));
    ser.luz = this.z?.cielo === 'interior' ? 1 : hora > 17.5 || hora < 6.5 ? 1.2 : 0.35;
    this.#pon(ser, ser.v > 0.5 ? 'caminar' : 'quieto', 0.8);
  }
  // ---------- platicar
  usar() {
    if (this.muda) {
      return false;
    }
    if (this.hablando) {
      this.#sigue();
      return true;
    }
    const ser = this.cerca;
    if (!ser) {
      return false;
    }
    const posJug = this.jug.pos;
    this.jug.meta = Math.atan2(ser.x - posJug.x, ser.z - posJug.z);
    if (ser.k === 'kiwi') {
      ser.est = 'caricia';
      ser.te = 5.2;
      this.jug.rob.sentir('feliz');
      this.jug.humor = 'feliz';
      this.nK = (this.nK ?? -1) + 1;
      this.ui.voz(KIWI[this.nK % KIWI.length]);
      this.tv = 4.6;
      this.son.habla('jadeo');
      return true;
    }
    const frases = VOCES[ser.k];
    if (!frases?.length) {
      return false;
    }
    this.vis ??= {};
    const vez = (this.vis[ser.k] = (this.vis[ser.k] ?? Math.floor(az(frases.length)) - 1) + 1);
    ser.dice ??= vez % frases.length;
    this.hablando = {
      e: ser,
      l: frases[ser.dice],
      i: -1,
      nom: (ser.nom ??= GENTE[ser.k] ? uno(NOMBRE[GENTE[ser.k]]) : ''),
    };
    ser.dice = (ser.dice + 1) % frases.length;
    this.#sigue();
    return true;
  }
  #sigue() {
    const platica = this.hablando;
    if (++platica.i >= platica.l.length) {
      return this.#calla();
    }
    const texto = platica.l[platica.i];
    this.ui.voz(platica.nom ? `${platica.nom}: «${texto}»` : texto);
    platica.t = 2.6 + texto.length * 0.062;
    const clips = platica.e.s.clips;
    if (!platica.e.sentado) {
      this.#pon(
        platica.e,
        uno(
          ['platica', 'platica2', 'platica3', 'platica4', 'platica5'].filter(
            n => clips[n] && clips[n] !== platica.e.clip,
          ),
        ) || platica.e.clip.n,
        0.35,
      );
    }
    this.son.habla(
      platica.e.s.h.kirk ? platica.e.k : platica.e.voz || 'persona',
      0,
      texto.length,
      platica.e.x + platica.e.tin[0],
    );
  }
  /** Gesto de la cara: parpadeo (entero 0 a 15) y boca (fraccion). */
  #cara(ser) {
    const reloj = this.t * (0.9 + (ser.fz ??= Math.random()) * 0.2) + ser.fz * 40;
    const ciclo = reloj % (3.1 + ser.fz * 1.7);
    const parpado = ciclo < 0.16 ? Math.sin((ciclo / 0.16) * Math.PI) : 0;
    const trama = this.trama?.();
    const habla =
      this.hablando?.e === ser ||
      (trama?.dicho && trama.foco === ser && / «/.test(trama.dicho.t || trama.dicho)) ||
      (ser.G && ser.G.turno === ser.j && /platica/.test(ser.clip.n));
    ser.bo =
      (ser.bo || 0) +
      ((habla ? Math.max(0, Math.sin(this.t * 17 + ser.fz * 9) * 0.5 + Math.sin(this.t * 11.3) * 0.5) : 0) -
        (ser.bo || 0)) *
        0.45;
    ser.cara = Math.round(parpado * 15) + Math.min(0.98, ser.bo * 0.85);
  }
  #calla() {
    const ser = this.hablando?.e;
    this.hablando = null;
    this.ui.voz('');
    if (ser) {
      ser.te = 0.3;
      if (ser.rol === 'pasea') {
        ser.pausa = 1;
        this.#pon(ser, 'quieto', 0.4);
      }
    }
  }
  // ---------- cada cuadro
  actualizar(dt, cam, hora = 12) {
    if (!this.activa) {
      return;
    }
    this.t += dt;
    const jugador = this.jug;
    const posJug = jugador.pos;
    const ficha = this.M;
    this.fr.setFromProjectionMatrix(this.mt.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    const posCam = cam.position;
    this.veci = this.l.filter(
      e =>
        e.rol !== 'ave' &&
        e.rol !== 'farol' &&
        Math.abs(e.x - posJug.x) < 60 &&
        Math.abs(e.z - posJug.z) < 60,
    );
    if (ficha.n) {
      const noche = this.z?.cielo !== 'interior' && (hora > 22 || hora < 5);
      const n = Math.round(this.meta * (noche ? 0.4 : 1));
      for (let i = 0; i < 3 && this.#pasean() < n; i++) {
        this.#nace(false);
      }
    }
    this.nf = (this.nf || 0) + 1;
    this.grandes = false;
    let mej = null;
    let mejorDistancia = 1e9;
    const conQuien = this.hablando?.e;
    const frenteX = Math.sin(jugador.giro);
    const frenteZ = Math.cos(jugador.giro);
    for (let i = this.l.length - 1; i >= 0; i--) {
      const ser = this.l[i];
      const dx = ser.x - posJug.x;
      const dz = ser.z - posJug.z;
      const distancia = Math.hypot(dx, dz, (ser.y - posJug.y) * 0.7);
      if (ser.rol === 'pasea' && !ser.fijoSiempre && distancia > ficha.r[1] * 1.45) {
        this.l.splice(i, 1);
        continue;
      } // lejos se piensa y se anima un cuadro si y otro no (o uno de tres), con el tiempo junto: la velocidad es la misma
      const dtSer = dt;
      let dt_ = dtSer + (ser.deb || 0);
      if (
        distancia > 36 &&
        ser.rol !== 'actor' &&
        ser.rol !== 'kiwi' &&
        ser !== conQuien &&
        (this.nf + (ser.tn ??= this.tn = (this.tn || 0) + 1)) % (distancia > 75 ? 3 : 2)
      ) {
        ser.deb = dt_;
        continue;
      }
      ser.deb = 0;
      if (ser.rol === 'actor') {
        if (ser.anima !== false) {
          this.#anima(ser, dt);
        }
      } else if (distancia < 110 || ser.rol === 'ave') {
        const dt = dt_;
        if (ser === conQuien) {
          if (!ser.sentado) {
            this.#gira(ser, Math.atan2(-dx, -dz), dt, 5);
            ser.v = 0;
          }
          if ((this.hablando.t -= dt) < 0) {
            this.#sigue();
          }
          if (distancia > 5.5) {
            this.#calla();
          }
        } else if (ser.rol === 'fijo') {
          this.#fijo(ser, dt, distancia);
        } else if (ser.rol === 'platica') {
          this.#platica(ser, dt);
        } else if (ser.rol === 'pasea') {
          this.#paseo(ser, dt, distancia);
        } else if (ser.rol === 'kiwi') {
          this.#perro(ser, dt, distancia, hora);
        } else if (ser.rol === 'ave') {
          this.#ave(ser, dt);
        } else if (ser.rol === 'farol') {
          this.#farolero(ser, dt, distancia, hora);
        }
        this.#anima(ser, dt);
      }
      const alcance = ser.r + 1.95;
      if (
        distancia < alcance + 0.6 &&
        ser.rol !== 'actor' &&
        !ser.mudo &&
        (VOCES[ser.k]?.length || ser.k === 'kiwi') &&
        Math.abs(ser.y - posJug.y) < 1.6
      ) {
        const d = Math.hypot(dx, dz);
        if (d < alcance && d < mejorDistancia && (dx * frenteX + dz * frenteZ) / d > 0.05) {
          mej = ser;
          mejorDistancia = d;
        }
      }
    }
    this.cerca = jugador.libre && !jugador.accion && !this.muda && !this.tapa?.() ? mej : null;
    if (this.tv > 0 && (this.tv -= dt) <= 0) {
      this.ui.voz('');
      jugador.humor = undefined;
    }
    if (this.ext || this.cerca || this.tuvo) {
      const cerca = this.cerca;
      this.tuvo = !!cerca;
      this.ui.aviso(
        this.hablando
          ? 'Seguir'
          : cerca
            ? cerca.k === 'kiwi'
              ? 'Acariciar a Kiwi'
              : ['carguero', 'limpiador'].includes(cerca.k)
                ? `Mirar ${SALUDO[cerca.k]}`
                : `Hablar con ${SALUDO[cerca.k] || cerca.nom || 'esta persona'}`
            : '',
      );
    }
    // no se atraviesa a nadie
    for (const e of this.veci) {
      const dx = posJug.x - e.x;
      const dz = posJug.z - e.z;
      const distancia = Math.hypot(dx, dz);
      const m = (e.sentado ? 0.42 : e.r) + 0.24;
      if (e.r > 0 && distancia < m && distancia > 1e-3 && Math.abs(posJug.y - e.y) < 1.8) {
        posJug.x = e.x + (dx / distancia) * m;
        posJug.z = e.z + (dz / distancia) * m;
        this.w.resolver(posJug, 0.3);
      }
    }
    // a dibujar: cerca con detalle, lejos ligero, y las sombras aparte
    for (const s of this.esp.values()) {
      for (const t of s.t) {
        t.n = 0;
      }
    }
    for (const e of this.l) {
      const dx = e.x - posCam.x;
      const dy = e.y - posCam.y;
      const dz = e.z - posCam.z;
      const distancia = Math.hypot(dx, dy, dz);
      const alcance = e.s.alto;
      if (distancia > 150 + alcance * 60) {
        continue;
      }
      const T = e.s.t;
      if (distancia < 46 + alcance * 9 && e.rol !== 'ave') {
        T[2].mete(e);
        if (distancia > 40 && alcance > 3.5) {
          this.grandes = true;
        }
      }
      if (e.rol !== 'ave' && e.rol !== 'farol' && !e.sinMancha && distancia < 45) {
        this.manchas.mete(e.x, e.y, e.z, e.r * (e.sentado ? 1.6 : 1.5) + 0.1);
      }
      if (distancia < 26) {
        this.#cara(e);
      }
      esf.set(v1.set(e.x, e.y + alcance * 0.5, e.z), alcance * 0.9 + 0.4);
      if (!this.fr.intersectsSphere(esf)) {
        continue;
      }
      if (
        !e.vuela &&
        e.r &&
        e.r < 0.8 &&
        Math.hypot(e.x - posCam.x, e.z - posCam.z) < 0.62 &&
        posCam.y > e.y - 0.2 &&
        posCam.y < e.y + alcance + 0.3
      ) {
        continue;
      }
      T[distancia < (this.cercaHi || 15) + alcance * 3 ? 0 : 1].mete(e);
    }
    for (const s of this.esp.values()) {
      s.t.forEach((t, i) => {
        t.listo();
        if (i < 2) {
          s.m[i].visible = t.n > 0;
        } else {
          s.sm.visible = t.n > 0;
        }
      });
    }
    this.manchas.listo();
  }
}
