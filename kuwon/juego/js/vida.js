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
const q = new THREE.Quaternion();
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
    const M = MUNDOS[id];
    this.id = id;
    this.w = mundo;
    this.jug = jug;
    this.ext = ext;
    this.M = M;
    this.esc = esc;
    if (!M) {
      return;
    }
    this.z = ext ? mundo.z : null;
    const pedidos = new Set();
    this.plan = [];
    this.k = null;
    M.escenas?.(this.#director(pedidos));
    for (const [k] of [...(M.gente || []), ...(M.barrio || []).flatMap(b => b.gente)]) {
      pedidos.add(k);
    }
    if (M.aves) {
      pedidos.add('ave');
    }
    if (M.faroles) {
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
      const o = s.vestir(ext);
      if (ext) {
        o.forEach((q, i) => {
          q.userData.d = i ? 40 : 6;
        });
      }
      this.g.add(...o);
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
    this.meta = Math.round((M.n || 0) * this.densidad);
    for (let i = 0; i < this.meta * 14 && this.#pasean() < this.meta; i++) {
      this.#nace(true);
    }
    if (M.aves) {
      this.#parvada(M.aves);
    }
    for (let i = 0; i < (M.faroles || 0); i++) {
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
            q.fromArray(L, i + 3);
            o.push({ p: [L[i], L[i + 1], L[i + 2]], yaw: 2 * Math.atan2(q.y, q.w), e: L[i + 7] });
          }
        }
      }
      return o;
    };
    const loc = o => (lx, ly) => {
      const c = Math.cos(o.yaw);
      const s = Math.sin(o.yaw);
      const a = lx * o.e;
      const b = -ly * o.e;
      return Object.assign([o.p[0] + a * c + b * s, o.p[2] - a * s + b * c], { o });
    };
    const v = {
      pon(k, x, z_, yaw, ex = {}) {
        ped.add(k);
        haz(() => {
          const y = yo.#alt(x, z_, ex.y ?? 1e4);
          if (yo.#mojado(y)) {
            return;
          }
          yo.#alta(k, x, y, z_, yaw, { rol: 'fijo', ...ex });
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
            const a = az(TAU);
            const d = Math.sqrt(az(1)) * r;
            const x = cx + Math.cos(a) * d;
            const z_ = cz + Math.sin(a) * d;
            const y = yo.#alt(x, z_, 1e4 > 0 ? yo.#nivel(cx, cz) : 0);
            if (!yo.#sirve(x, y, z_, 1.3)) {
              continue;
            }
            const m = Math.random() < 0.3 ? 3 : 2;
            const g0 = az(TAU);
            const G = [];
            const R = ks.some(k => RADIO[k]) ? 1.25 : m === 2 ? 0.62 : 0.78;
            for (let j = 0; j < m; j++) {
              const g = g0 + (j / m) * TAU;
              const e = yo.#alta(uno(ks), x + Math.sin(g) * R, y, z_ + Math.cos(g) * R, g + Math.PI, {
                rol: 'platica',
                G,
                j,
              });
              e.y = yo.#alt(e.x, e.z, y + 0.5);
              G.push(e);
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
              const a = az(TAU);
              const x = cx + Math.cos(a) * r * az(0.4, 1);
              const z_ = cz + Math.sin(a) * r * az(0.4, 1);
              const y = yo.#alt(x, z_, yo.#nivel(cx, cz));
              if (!yo.#sirve(x, y, z_, 0.6)) {
                continue;
              }
              yo.#alta(uno(ks), x, y, z_, Math.atan2(cx - x, cz - z_) + az(-0.5, 0.5), {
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
            const a = az(TAU);
            const d = Math.sqrt(az(1)) * r;
            const X = x + Math.cos(a) * d;
            const Z = z_ + Math.sin(a) * d;
            const y = yo.#alt(X, Z, 1e4);
            if (!yo.#sirve(X, y, Z, RADIO[k] || 0.5) || yo.#pend(X, Z, y) > 0.42) {
              continue;
            }
            yo.#alta(k, X, y, Z, az(TAU), { rol: 'pasea', fauna: 1, casa: [x, z_, r * 1.4], fijoSiempre: 1 });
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
  #alta(k, x, y, z, yaw, ex = {}) {
    const s = this.esp.get(k);
    const e = {
      s,
      k,
      x,
      y,
      z,
      yaw,
      esc: s.esc * (s.h.robot || k === 'kiwi' ? 1 : az(0.94, 1.06)),
      tin: s.tinte(Math.random),
      f: 0,
      fb: 0,
      m: 0,
      b: null,
      rit: az(0.92, 1.08),
      te: az(2, 9),
      r: RADIO[k] || 0.32,
      v: 0,
      ...ex,
    };
    if (s.h.robot && k !== 'limpiador') {
      e.voz = 'robot';
    }
    const c = e.fijo ? uno(e.fijo) : 'quieto';
    e.clip = s.clips[c] || s.clips.quieto || Object.values(s.clips)[0];
    e.f = az(e.clip.c - 1);
    this.l.push(e);
    return e;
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
    const e = this.#alta(k, x, y ?? this.#alt(x, z, 1e4), z, yaw, { rol: 'actor', ...ex });
    e.esc = ex.esc ?? e.s.esc;
    return e;
  }
  saca(e) {
    const i = this.l.indexOf(e);
    if (i >= 0) {
      this.l.splice(i, 1);
    }
    if (this.hablando?.e === e) {
      this.#calla();
    }
    if (this.k === e) {
      this.k = null;
    }
  }
  clip(e, n, fund = 0.35, desde) {
    this.#pon(e, n, fund, desde);
  }
  lleva(e, x, z, dt, anim = 'caminar', vel, alto = 'quieto') {
    const dx = x - e.x;
    const dz = z - e.z;
    const d = Math.hypot(dx, dz);
    const c = e.s.clips[anim];
    if (d < 0.15) {
      e.v = 0;
      this.#pon(e, alto, 0.4);
      return true;
    }
    const V = Math.min(vel ?? (c?.vel || 1), Math.max(0.5, d * 2.4));
    e.v += (V - e.v) * (1 - Math.exp(-dt * 5));
    this.#gira(e, Math.atan2(dx, dz), dt, 5);
    const m = Math.min(d, e.v * dt);
    e.x += (dx / d) * m;
    e.z += (dz / d) * m;
    this.#pon(e, anim, 0.3);
    if (!e.vuela) {
      this.#pisa(e, dt);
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
  #fuera(p, r) {
    const x = p.x;
    const z = p.z;
    (this.w.choca || this.w).resolver(p, r);
    return Math.hypot(p.x - x, p.z - z) > 0.004;
  }
  #sirve(x, y, z, r) {
    if (this.z) {
      const m = (this.z.limite || this.z.lado * 0.47) - 1;
      if (Math.abs(x) > (this.z.limiteX || m) || Math.abs(z) > (this.z.limiteZ || m)) {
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
    const s = Math.sin(a);
    const c = Math.cos(a);
    const P = Math.max(0.7, r * 0.8);
    let d = 0;
    while (d < L) {
      const n = d + P;
      const X = x + s * n;
      const Z = z + c * n;
      const h = this.#alt(X, Z, y);
      if (Math.abs(h - y) > P * 0.55 || !this.#sirve(X, h, Z, r)) {
        break;
      }
      y = h;
      d = n;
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
    const M = this.M;
    for (const b of M.barrio || []) {
      if (Math.hypot(x - b.c[0], z - b.c[1]) < b.r) {
        return b.gente;
      }
    }
    return M.gente?.length ? M.gente : null;
  }
  #nace(inicio) {
    const M = this.M;
    const p = this.jug.pos;
    const [r0, r1] = M.r;
    let x;
    let z;
    const f =
      M.focos && Math.random() < 0.55
        ? uno(M.focos.filter(f => Math.hypot(f[0] - p.x, f[1] - p.z) < r1 + f[2]).concat([null]))
        : null;
    if (f) {
      const a = az(TAU);
      const d = Math.sqrt(az(1)) * f[2];
      x = f[0] + Math.sin(a) * d;
      z = f[1] + Math.cos(a) * d;
    } else {
      const a = az(TAU);
      const d = az(inicio ? 5 : r0, r1);
      x = p.x + Math.sin(a) * d;
      z = p.z + Math.cos(a) * d;
    }
    const D = Math.hypot(x - p.x, z - p.z);
    if (D < 4 || D > r1 * 1.2) {
      return;
    }
    if (!inicio && D < 60) {
      esf.set(v1.set(x, p.y + 1, z), 2.5);
      if (this.fr.intersectsSphere(esf)) {
        return;
      }
    }
    const G = this.#gente(x, z);
    if (!G) {
      return;
    }
    const k = peso(G);
    const r = RADIO[k] || 0.32;
    const y = this.#alt(
      x,
      z,
      this.z?.cielo === 'interior' || this.z?.nacer[3] !== undefined ? p.y + 1.5 : 1e4,
    );
    if (Math.abs(y - p.y) > 26 || !this.#sirve(x, y, z, r + 0.25)) {
      return;
    }
    let mejor = 0;
    let ma = 0;
    for (let i = 0, a = az(TAU); i < 5; i++, a += TAU / 5) {
      const d = this.#camino(x, y, z, a, 22, r + 0.15);
      if (d > mejor) {
        mejor = d;
        ma = a;
      }
    }
    if (mejor < 5) {
      return;
    }
    for (const o of this.l) {
      if (Math.hypot(o.x - x, o.z - z) < o.r + r + 0.4) {
        return;
      }
    }
    const e = this.#alta(k, x, y, z, ma, { rol: 'pasea' });
    e.meta = [ma, mejor - 0.5];
    e.anda = uno(ANDA[k] || ['caminar']);
    e.clip = e.s.clips[e.anda] || e.s.clips.caminar;
    e.f = az(e.clip.c - 1);
  }
  #parvada(n) {
    for (let j = 0; j < Math.ceil(n / 8); j++) {
      const c = { a: az(TAU), r: az(26, 70), h: az(22, 48), v: az(0.09, 0.15) * uno([-1, 1]) };
      const t = this.esp.get('ave').tinte(Math.random);
      for (let i = 0; i < 8 && j * 8 + i < n; i++) {
        const e = this.#alta('ave', 0, 0, 0, 0, {
          rol: 'ave',
          c,
          i,
          dx: az(-7, 7),
          dy: az(-3, 3),
          da: -Math.abs(i - 3.5) * 0.035 - az(0.03),
        });
        e.tin = t;
        e.esc = az(0.9, 1.3);
      }
    }
  }
  #farol() {
    const p = this.jug.pos;
    this.#alta('farolero', p.x + az(-30, 30), p.y + 3, p.z + az(-30, 30), 0, {
      rol: 'farol',
      te: 0,
      alt: az(2.7, 3.6),
    });
  }
  // ---------- animacion
  #pon(e, n, fund = 0.35, desde) {
    const c = e.s.clips[n];
    if (!c || c === e.clip) {
      return;
    }
    e.b = e.clip;
    e.fb = e.f;
    e.m = 1;
    e.vm = 1 / fund;
    e.clip = c;
    e.f = desde ?? (c.ciclo ? (c.vel && e.b.vel ? (e.f / e.b.c) * c.c : az(c.c - 1)) : 0);
    e.fin = false;
  }
  #anima(e, dt) {
    const c = e.clip;
    const r = c.vel && !e.c ? e.v / c.vel : e.rit;
    e.f += dt * c.fps * (c.vel ? Math.min(1.7, Math.max(0.25, r)) : e.rit);
    if (e.f >= c.c) {
      if (c.ciclo) {
        e.f %= c.c;
      } else {
        e.f = c.c - 0.01;
        e.fin = true;
      }
    }
    if (e.b) {
      e.m -= dt * e.vm;
      if (e.m <= 0) {
        e.b = null;
      }
    }
  }
  #gira(e, a, dt, k = 5) {
    e.yaw += ang(e.yaw, a) * (1 - Math.exp(-dt * k));
  }
  #pisa(e, dt) {
    const h = this.#alt(e.x, e.z, e.y + 0.1);
    e.y += (h - e.y) * (1 - Math.exp(-dt * 12));
    if (e.r > 0.5 || e.k === 'kiwi') {
      const L = e.r * 0.8 + 0.2;
      const s = Math.sin(e.yaw);
      const c = Math.cos(e.yaw);
      const a =
        (this.#alt(e.x + s * L, e.z + c * L, e.y + 0.6) - this.#alt(e.x - s * L, e.z - c * L, e.y + 0.6)) /
        (2 * L);
      e.incl = (e.incl || 0) + (Math.max(-0.5, Math.min(0.5, a)) - (e.incl || 0)) * (1 - Math.exp(-dt * 5));
    }
  }
  // ---------- oficios
  #fijo(e, dt, D) {
    const vuelve = (e.yaw0 ??= e.yaw);
    if ((e.te -= dt) < 0 || (e.fin && !e.clip.ciclo)) {
      e.te = az(6, 15);
      const n = uno(e.fijo);
      this.#pon(e, n, 0.5);
    }
    if (!e.sentado && !e.fijoGiro && D < 3 && !e.s.h.bestia) {
      const p = this.jug.pos;
      const a = Math.atan2(p.x - e.x, p.z - e.z);
      if (Math.abs(ang(vuelve, a)) < 1.2) {
        this.#gira(e, a, dt, 2.5);
      }
      if (!e.saludo && D < 2.8 && Math.random() < dt * 0.6 && e.s.clips.saluda && !e.vende) {
        e.saludo = 1;
        this.#pon(e, 'saluda', 0.25);
        e.te = 1.7;
      }
    } else if (!e.sentado) {
      this.#gira(e, vuelve, dt, 1.6);
    }
  }
  #platica(e, dt) {
    const G = e.G;
    if (e.j === 0 && (G.t -= dt) < 0) {
      G.t = az(3.5, 8);
      G.turno = (G.turno + 1 + (Math.random() < 0.2 ? 1 : 0)) % G.length;
    }
    const hab = G.turno === e.j;
    if (hab !== e.hab || (e.te -= dt) < 0) {
      e.hab = hab;
      e.te = az(3.5, 7);
      const c = e.s.clips;
      this.#pon(
        e,
        hab
          ? uno(['platica', 'platica2', 'platica3', 'platica4', 'platica5'].filter(n => c[n]))
          : uno(['escucha', 'escucha', 'espera', 'quieto'].filter(n => c[n])),
        0.45,
      );
    }
  }
  #paseo(e, dt, D) {
    const p = this.jug.pos;
    if (e.pausa > 0) {
      e.pausa -= dt;
      e.v *= Math.exp(-dt * 8);
      if (D < 3.2 && !e.fauna && !e.s.h.kirk) {
        this.#gira(e, Math.atan2(p.x - e.x, p.z - e.z), dt, 3);
        if (!e.saludo && D < 2.8 && e.s.clips.saluda && Math.random() < dt * 0.8) {
          e.saludo = 1;
          this.#pon(e, 'saluda', 0.25);
          e.pausa = 2;
        }
      }
      if (e.pausa <= 0) {
        e.meta = null;
      }
      return this.#pisa(e, dt);
    }
    if (!e.meta) {
      let mj = 0;
      let ma = 0;
      const L = e.fauna ? 30 : 24;
      for (let i = 0; i < 7; i++) {
        let a = e.yaw + az(-1, 1) * (0.35 + i * 0.5);
        if (e.casa && Math.hypot(e.x - e.casa[0], e.z - e.casa[1]) > e.casa[2] * 0.8) {
          a = Math.atan2(e.casa[0] - e.x, e.casa[1] - e.z) + az(-1, 1) * (0.3 + i * 0.4);
        }
        let d = this.#camino(e.x, e.y, e.z, a, az(L * 0.4, L), e.r + 0.12);
        if (
          e.fauna &&
          Math.random() < 0.5 &&
          this.#pend(e.x + Math.sin(a) * d * 0.8, e.z + Math.cos(a) * d * 0.8, e.y + 3) > 0.5
        ) {
          d *= 0.3;
        }
        if (d > mj) {
          mj = d;
          ma = a;
          if (d > 9) {
            break;
          }
        }
      }
      if (mj < 1.6) {
        e.pausa = az(2, 5);
        this.#pon(e, 'quieto');
        return;
      }
      e.meta = [ma, mj - 0.4];
      e.anda ??= uno(ANDA[e.k] || ['caminar']);
    }
    // territorio: los grandes se detienen y te miran
    if (e.k === 'titan' && D < 17) {
      e.v *= Math.exp(-dt * 5);
      this.#pon(e, 'quieto', 0.6);
      this.#gira(e, Math.atan2(p.x - e.x, p.z - e.z), dt, 1.1);
      if ((e.gr = (e.gr || 0) - dt) < 0) {
        e.gr = az(4, 7);
        this.son.habla('titan', D);
      }
      return this.#pisa(e, dt);
    }
    if ((e.k === 'zancudo' || e.k === 'vela') && D < 7 && !e.huye) {
      e.huye = 5;
      const a = Math.atan2(e.x - p.x, e.z - p.z);
      let mj = 0;
      let ma = a;
      for (const o of [0, 0.6, -0.6, 1.2, -1.2]) {
        const d = this.#camino(e.x, e.y, e.z, a + o, 20, e.r);
        if (d > mj) {
          mj = d;
          ma = a + o;
        }
      }
      if (mj > 2) {
        e.meta = [ma, mj - 0.4];
      }
    }
    if (e.huye) {
      e.huye = Math.max(0, e.huye - dt);
    }
    // cede el paso: a Claude y a los demas
    let freno = 1;
    let des = 0;
    const s = Math.sin(e.yaw);
    const c = Math.cos(e.yaw);
    const mira = (x, z, r) => {
      const dx = x - e.x;
      const dz = z - e.z;
      const ad = dx * s + dz * c;
      const la = dx * c - dz * s;
      if (ad > -0.1 && ad < 1.7 + r && Math.abs(la) < r + e.r + 0.18) {
        des += (la > 0 ? -1 : 1) * (1 - ad / (1.8 + r)) * 1.1;
        if (ad < r + e.r + 0.3) {
          freno = Math.min(freno, 0.12);
        }
      }
    };
    mira(p.x, p.z, 0.4);
    for (const o of this.veci) {
      if (o !== e && Math.abs(o.x - e.x) < 3.5 && Math.abs(o.z - e.z) < 3.5 && Math.abs(o.y - e.y) < 2) {
        mira(o.x, o.z, o.r);
      }
    }
    if (freno < 1) {
      e.atora = (e.atora || 0) + dt;
      if (e.atora > 1.6) {
        e.atora = 0;
        e.pausa = az(1, 2.5);
        e.meta = null;
        e.yaw += az(-1, 1);
        this.#pon(e, 'quieto', 0.4);
        return;
      }
    } else {
      e.atora = 0;
    }
    const n = e.huye && e.s.clips.correr ? 'correr' : e.anda;
    const cl = e.s.clips[n] || e.s.clips.caminar;
    this.#pon(e, cl.n, 0.4);
    const V = cl.vel * (e.esc / e.s.esc) * e.rit * freno;
    e.v += (V - e.v) * (1 - Math.exp(-dt * 4));
    const [a, L] = e.meta;
    this.#gira(e, a + des, dt, e.r > 1 ? 1.5 : 4);
    const d = e.v * dt;
    const P = { x: e.x + Math.sin(e.yaw) * d, y: e.y, z: e.z + Math.cos(e.yaw) * d };
    if (des || Math.abs(ang(e.yaw, a)) > 0.15) {
      this.#fuera(P, e.r);
      const h = this.#alt(P.x, P.z, e.y + 0.1);
      if (Math.abs(h - e.y) > 0.35 || Math.hypot(P.x - e.x, P.z - e.z) > d + 0.12 || this.#mojado(h)) {
        e.meta = null;
        e.pausa = 0.6;
        this.#pon(e, 'quieto');
        return;
      }
      if (Math.abs(ang(e.yaw, a)) < 0.5 && des) {
        const k = L - d;
        e.meta = k > 0 ? [a, k] : null;
      }
    }
    e.x = P.x;
    e.z = P.z;
    if (e.meta) {
      e.meta[1] = L - d;
    }
    if (!e.meta || e.meta[1] <= 0) {
      e.meta = null;
      if (des) {
        return;
      }
      if (Math.random() < (e.fauna ? 0.6 : e.k === 'limpiador' ? 0.1 : 0.28)) {
        e.pausa = az(3, e.fauna ? 14 : 8);
        this.#pon(e, uno(['quieto', 'mira', 'espera', 'quieto'].filter(k => e.s.clips[k])), 0.5);
      }
    }
    this.#pisa(e, dt);
  }
  #perro(e, dt, D, hora) {
    if (e.orden) {
      return e.orden(e, dt);
    }
    const p = this.jug.pos;
    const noche = hora > 21 || hora < 5.5;
    const casa = [8.6, -7.6];
    const j = this.jug;
    let meta = null;
    let vm = 0;
    e.te -= dt;
    if (e.est === 'caricia') {
      if (e.te < 0) {
        e.est = 'sentado';
        e.te = az(3, 6);
      }
    } else if (noche && D > 16) {
      const d = Math.hypot(casa[0] - e.x, casa[1] - e.z);
      if (d > 1.2) {
        meta = casa;
        vm = 2.2;
      } else {
        e.est = 'duerme';
      }
    } else if (e.est === 'duerme') {
      if (D < 5 || !noche) {
        e.est = 'quieto';
        e.te = 2;
      }
    } else if (D > (e.sigue ? 2.6 : 6.5)) {
      e.sigue = true;
      const l = 1.35 * Math.sign(Math.cos(j.giro) * (e.x - p.x) - Math.sin(j.giro) * (e.z - p.z) || 1);
      meta = [
        p.x + Math.cos(j.giro) * l - Math.sin(j.giro) * 0.8,
        p.z - Math.sin(j.giro) * l - Math.cos(j.giro) * 0.8,
      ];
      vm = D > 9 || j.v > 3 ? 7.6 : D > 4.5 ? 3 : 1.7;
    } else {
      e.sigue = false;
      if (e.te < 0) {
        e.est = uno(
          j.v > 0.5 ? ['quieto', 'olfatea'] : ['sentado', 'sentado', 'olfatea', 'juega', 'echado', 'quieto'],
        );
        e.te = e.est === 'juega' ? az(2, 3.5) : az(5, 11);
        if (e.est === 'juega') {
          this.son.habla('perro');
        }
      }
    }
    if (meta) {
      if (!['caminar', 'trota', 'correr'].includes(e.clip.n)) {
        e.v = 0;
      }
      const a = Math.atan2(meta[0] - e.x, meta[1] - e.z);
      this.#gira(e, a, dt, 6);
      e.v += (vm - e.v) * (1 - Math.exp(-dt * 3.5));
      const P = { x: e.x + Math.sin(e.yaw) * e.v * dt, y: e.y, z: e.z + Math.cos(e.yaw) * e.v * dt };
      this.#fuera(P, 0.28);
      if (!this.#mojado(this.#alt(P.x, P.z, e.y + 1) + 0.5)) {
        e.x = P.x;
        e.z = P.z;
      }
      if (D > 70 && !noche) {
        e.x = p.x - Math.sin(j.yaw) * 14;
        e.z = p.z - Math.cos(j.yaw) * 14;
        e.y = this.#alt(e.x, e.z, p.y + 4);
      }
      this.#pon(e, e.v > 4.3 ? 'correr' : e.v > 1.9 ? 'trota' : 'caminar', 0.25);
      e.est = 'quieto';
      e.te = Math.max(e.te, 1.2);
    } else {
      e.v *= Math.exp(-dt * 9);
      if (e.est !== 'duerme' && e.est !== 'olfatea' && D < 6) {
        this.#gira(e, Math.atan2(p.x - e.x, p.z - e.z), dt, 2.2);
      }
      this.#pon(e, e.est, 0.4);
    }
    this.#pisa(e, dt);
  }
  #ave(e, dt) {
    const c = e.c;
    const p = this.jug.pos;
    if (e.i === 0) {
      c.a += c.v * dt;
    }
    const a = c.a + e.da * 4 * Math.sign(c.v);
    const s = Math.sin(this.t * 0.3 + e.i);
    const x = Math.cos(a) * (c.r + e.dx);
    const z = Math.sin(a) * (c.r + e.dx);
    e.x = x + (c.x ??= p.x);
    e.z = z + (c.z ??= p.z);
    if (Math.hypot(c.x - p.x, c.z - p.z) > 60) {
      c.x += (p.x - c.x) * dt * 0.12;
      c.z += (p.z - c.z) * dt * 0.12;
    }
    const h = Math.max(p.y, this.z?.agua ?? -1e3) + c.h + e.dy + s;
    e.y = e.y ? e.y + (h - e.y) * dt : h;
    e.yaw = Math.atan2(-Math.sin(a) * Math.sign(c.v), Math.cos(a) * Math.sign(c.v));
    e.lado = -0.35 * Math.sign(c.v);
    e.te -= dt;
    if (e.te < 0) {
      e.te = az(1.5, 5);
      this.#pon(e, e.clip.n === 'quieto' ? 'caminar' : uno(['quieto', 'caminar']), 0.5);
    }
  }
  #farolero(e, dt, D, hora) {
    const p = this.jug.pos;
    if ((e.te -= dt) < 0) {
      e.te = az(5, 12);
      const a = az(TAU);
      const r = az(5, 28);
      e.ir = [p.x + Math.sin(a) * r, p.z + Math.cos(a) * r];
    }
    const dx = e.ir[0] - e.x;
    const dz = e.ir[1] - e.z;
    const d = Math.hypot(dx, dz);
    const V = d > 1 ? Math.min(2.2, d * 0.5) : 0;
    e.v += (V - e.v) * dt * 1.5;
    if (d > 0.5) {
      this.#gira(e, Math.atan2(dx, dz), dt, 2);
    }
    const P = { x: e.x + Math.sin(e.yaw) * e.v * dt, y: e.y - 1, z: e.z + Math.cos(e.yaw) * e.v * dt };
    if (this.#fuera(P, 0.4)) {
      e.te = Math.min(e.te, 0.5);
    }
    e.x = P.x;
    e.z = P.z;
    e.y += (this.#alt(e.x, e.z, p.y + 2) + e.alt - e.y) * (1 - Math.exp(-dt * 2));
    e.luz = this.z?.cielo === 'interior' ? 1 : hora > 17.5 || hora < 6.5 ? 1.2 : 0.35;
    this.#pon(e, e.v > 0.5 ? 'caminar' : 'quieto', 0.8);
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
    const e = this.cerca;
    if (!e) {
      return false;
    }
    const p = this.jug.pos;
    this.jug.meta = Math.atan2(e.x - p.x, e.z - p.z);
    if (e.k === 'kiwi') {
      e.est = 'caricia';
      e.te = 5.2;
      this.jug.rob.sentir('feliz');
      this.jug.humor = 'feliz';
      this.nK = (this.nK ?? -1) + 1;
      this.ui.voz(KIWI[this.nK % KIWI.length]);
      this.tv = 4.6;
      this.son.habla('jadeo');
      return true;
    }
    const L = VOCES[e.k];
    if (!L?.length) {
      return false;
    }
    this.vis ??= {};
    const i = (this.vis[e.k] = (this.vis[e.k] ?? Math.floor(az(L.length)) - 1) + 1);
    e.dice ??= i % L.length;
    this.hablando = { e, l: L[e.dice], i: -1, nom: (e.nom ??= GENTE[e.k] ? uno(NOMBRE[GENTE[e.k]]) : '') };
    e.dice = (e.dice + 1) % L.length;
    this.#sigue();
    return true;
  }
  #sigue() {
    const h = this.hablando;
    if (++h.i >= h.l.length) {
      return this.#calla();
    }
    const t = h.l[h.i];
    this.ui.voz(h.nom ? `${h.nom}: «${t}»` : t);
    h.t = 2.6 + t.length * 0.062;
    const c = h.e.s.clips;
    if (!h.e.sentado) {
      this.#pon(
        h.e,
        uno(
          ['platica', 'platica2', 'platica3', 'platica4', 'platica5'].filter(n => c[n] && c[n] !== h.e.clip),
        ) || h.e.clip.n,
        0.35,
      );
    }
    this.son.habla(h.e.s.h.kirk ? h.e.k : h.e.voz || 'persona', 0, t.length, h.e.x + h.e.tin[0]);
  }
  /** Gesto de la cara: parpadeo (entero 0 a 15) y boca (fraccion). */
  #cara(e) {
    const t = this.t * (0.9 + (e.fz ??= Math.random()) * 0.2) + e.fz * 40;
    const q = t % (3.1 + e.fz * 1.7);
    const pa = q < 0.16 ? Math.sin((q / 0.16) * Math.PI) : 0;
    const tr = this.trama?.();
    const h =
      this.hablando?.e === e ||
      (tr?.dicho && tr.foco === e && / «/.test(tr.dicho.t || tr.dicho)) ||
      (e.G && e.G.turno === e.j && /platica/.test(e.clip.n));
    e.bo =
      (e.bo || 0) +
      ((h ? Math.max(0, Math.sin(this.t * 17 + e.fz * 9) * 0.5 + Math.sin(this.t * 11.3) * 0.5) : 0) -
        (e.bo || 0)) *
        0.45;
    e.cara = Math.round(pa * 15) + Math.min(0.98, e.bo * 0.85);
  }
  #calla() {
    const e = this.hablando?.e;
    this.hablando = null;
    this.ui.voz('');
    if (e) {
      e.te = 0.3;
      if (e.rol === 'pasea') {
        e.pausa = 1;
        this.#pon(e, 'quieto', 0.4);
      }
    }
  }
  // ---------- cada cuadro
  actualizar(dt, cam, hora = 12) {
    if (!this.activa) {
      return;
    }
    this.t += dt;
    const J = this.jug;
    const p = J.pos;
    const M = this.M;
    this.fr.setFromProjectionMatrix(this.mt.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    const cp = cam.position;
    this.veci = this.l.filter(
      e => e.rol !== 'ave' && e.rol !== 'farol' && Math.abs(e.x - p.x) < 60 && Math.abs(e.z - p.z) < 60,
    );
    if (M.n) {
      const noche = this.z?.cielo !== 'interior' && (hora > 22 || hora < 5);
      const n = Math.round(this.meta * (noche ? 0.4 : 1));
      for (let i = 0; i < 3 && this.#pasean() < n; i++) {
        this.#nace(false);
      }
    }
    this.nf = (this.nf || 0) + 1;
    this.grandes = false;
    let mej = null;
    let md = 1e9;
    const ap = this.hablando?.e;
    const fx = Math.sin(J.giro);
    const fz = Math.cos(J.giro);
    for (let i = this.l.length - 1; i >= 0; i--) {
      const e = this.l[i];
      const dx = e.x - p.x;
      const dz = e.z - p.z;
      const D = Math.hypot(dx, dz, (e.y - p.y) * 0.7);
      if (e.rol === 'pasea' && !e.fijoSiempre && D > M.r[1] * 1.45) {
        this.l.splice(i, 1);
        continue;
      } // lejos se piensa y se anima un cuadro si y otro no (o uno de tres), con el tiempo junto: la velocidad es la misma
      const dT = dt;
      let dt_ = dT + (e.deb || 0);
      if (
        D > 36 &&
        e.rol !== 'actor' &&
        e.rol !== 'kiwi' &&
        e !== ap &&
        (this.nf + (e.tn ??= this.tn = (this.tn || 0) + 1)) % (D > 75 ? 3 : 2)
      ) {
        e.deb = dt_;
        continue;
      }
      e.deb = 0;
      if (e.rol === 'actor') {
        if (e.anima !== false) {
          this.#anima(e, dt);
        }
      } else if (D < 110 || e.rol === 'ave') {
        const dt = dt_;
        if (e === ap) {
          if (!e.sentado) {
            this.#gira(e, Math.atan2(-dx, -dz), dt, 5);
            e.v = 0;
          }
          if ((this.hablando.t -= dt) < 0) {
            this.#sigue();
          }
          if (D > 5.5) {
            this.#calla();
          }
        } else if (e.rol === 'fijo') {
          this.#fijo(e, dt, D);
        } else if (e.rol === 'platica') {
          this.#platica(e, dt);
        } else if (e.rol === 'pasea') {
          this.#paseo(e, dt, D);
        } else if (e.rol === 'kiwi') {
          this.#perro(e, dt, D, hora);
        } else if (e.rol === 'ave') {
          this.#ave(e, dt);
        } else if (e.rol === 'farol') {
          this.#farolero(e, dt, D, hora);
        }
        this.#anima(e, dt);
      }
      const al = e.r + 1.95;
      if (
        D < al + 0.6 &&
        e.rol !== 'actor' &&
        !e.mudo &&
        (VOCES[e.k]?.length || e.k === 'kiwi') &&
        Math.abs(e.y - p.y) < 1.6
      ) {
        const d = Math.hypot(dx, dz);
        if (d < al && d < md && (dx * fx + dz * fz) / d > 0.05) {
          mej = e;
          md = d;
        }
      }
    }
    this.cerca = J.libre && !J.accion && !this.muda && !this.tapa?.() ? mej : null;
    if (this.tv > 0 && (this.tv -= dt) <= 0) {
      this.ui.voz('');
      J.humor = undefined;
    }
    if (this.ext || this.cerca || this.tuvo) {
      const e = this.cerca;
      this.tuvo = !!e;
      this.ui.aviso(
        this.hablando
          ? 'Seguir'
          : e
            ? e.k === 'kiwi'
              ? 'Acariciar a Kiwi'
              : ['carguero', 'limpiador'].includes(e.k)
                ? `Mirar ${SALUDO[e.k]}`
                : `Hablar con ${SALUDO[e.k] || e.nom || 'esta persona'}`
            : '',
      );
    }
    // no se atraviesa a nadie
    for (const e of this.veci) {
      const dx = p.x - e.x;
      const dz = p.z - e.z;
      const d = Math.hypot(dx, dz);
      const m = (e.sentado ? 0.42 : e.r) + 0.24;
      if (e.r > 0 && d < m && d > 1e-3 && Math.abs(p.y - e.y) < 1.8) {
        p.x = e.x + (dx / d) * m;
        p.z = e.z + (dz / d) * m;
        this.w.resolver(p, 0.3);
      }
    }
    // a dibujar: cerca con detalle, lejos ligero, y las sombras aparte
    for (const s of this.esp.values()) {
      for (const t of s.t) {
        t.n = 0;
      }
    }
    for (const e of this.l) {
      const dx = e.x - cp.x;
      const dy = e.y - cp.y;
      const dz = e.z - cp.z;
      const D = Math.hypot(dx, dy, dz);
      const al = e.s.alto;
      if (D > 150 + al * 60) {
        continue;
      }
      const T = e.s.t;
      if (D < 46 + al * 9 && e.rol !== 'ave') {
        T[2].mete(e);
        if (D > 40 && al > 3.5) {
          this.grandes = true;
        }
      }
      if (e.rol !== 'ave' && e.rol !== 'farol' && !e.sinMancha && D < 45) {
        this.manchas.mete(e.x, e.y, e.z, e.r * (e.sentado ? 1.6 : 1.5) + 0.1);
      }
      if (D < 26) {
        this.#cara(e);
      }
      esf.set(v1.set(e.x, e.y + al * 0.5, e.z), al * 0.9 + 0.4);
      if (!this.fr.intersectsSphere(esf)) {
        continue;
      }
      if (
        !e.vuela &&
        e.r &&
        e.r < 0.8 &&
        Math.hypot(e.x - cp.x, e.z - cp.z) < 0.62 &&
        cp.y > e.y - 0.2 &&
        cp.y < e.y + al + 0.3
      ) {
        continue;
      }
      T[D < (this.cercaHi || 15) + al * 3 ? 0 : 1].mete(e);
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
