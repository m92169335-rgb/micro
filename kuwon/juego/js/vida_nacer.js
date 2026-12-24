// Quien vive en cada mundo y donde aparece.
import * as THREE from 'three';
import { TAU, az, uno, RADIO, ANDA, v1, esf } from './vida_comun.js';

const peso = l => {
  let s = az(l.reduce((a, q) => a + q[1], 0));
  for (const q of l) {
    if ((s -= q[1]) <= 0) {
      return q[0];
    }
  }
  return l[0][0];
};

const giro = new THREE.Quaternion();

/** Palabras con las que cada mundo describe a sus habitantes. */
export function director(vida, ped) {
  const yo = vida;
  const z = vida.z;
  const haz = f => vida.plan.push(f);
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
        const suelo = yo.alt(x, z_, ex.y ?? 1e4);
        if (yo.mojado(suelo)) {
          return;
        }
        yo.alta(k, x, suelo, z_, yaw, { rol: 'fijo', ...ex });
      });
    },
    junto(k, l, lx, ly, g, ex) {
      const L = l(lx, ly);
      const [x, z_] = L;
      const o = L.o;
      ped.add(k);
      haz(() => {
        const p = { x, y: yo.alt(x, z_, o.p[1] + 1), z: z_ };
        if (yo.mojado(p.y) || Math.abs(p.y - o.p[1]) > 2.5) {
          return;
        }
        if (!ex.giraA) {
          yo.fuera(p, 0.3);
        }
        let yaw = o.yaw + g;
        if (ex.par) {
          yaw = o.yaw + (ex.par * Math.PI) / 2;
        }
        if (ex.giraA) {
          yaw = Math.atan2(o.p[0] - p.x, o.p[2] - p.z);
        }
        yo.alta(k, p.x, p.y, p.z, yaw, { rol: 'fijo', ...ex });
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
              yo.alta(uno(ks), x, o.p[1], z_, o.yaw, {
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
          yo.alta(k, x, o.p[1], z_, o.yaw, {
            rol: 'fijo',
            vende: 1,
            fijo: ['ofrece', 'trabaja', 'espera', 'platica2'].filter(c => c !== 'ofrece' || 1),
          }),
        );
        if (Math.random() < 0.72) {
          const [a, b] = l(az(-0.9, 0.9), -1.95);
          haz(() => {
            const p = { x: a, y: o.p[1], z: b };
            p.y = yo.alt(a, b, o.p[1] + 0.6);
            yo.alta(uno(ks), a, p.y, b, o.yaw + Math.PI + az(-0.25, 0.25), {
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
          const suelo = yo.alt(x, z_, 1e4 > 0 ? yo.nivel(cx, cz) : 0);
          if (!yo.sirve(x, suelo, z_, 1.3)) {
            continue;
          }
          const m = Math.random() < 0.3 ? 3 : 2;
          const g0 = az(TAU);
          const G = [];
          const R = ks.some(k => RADIO[k]) ? 1.25 : m === 2 ? 0.62 : 0.78;
          for (let j = 0; j < m; j++) {
            const g = g0 + (j / m) * TAU;
            const ser = yo.alta(uno(ks), x + Math.sin(g) * R, suelo, z_ + Math.cos(g) * R, g + Math.PI, {
              rol: 'platica',
              G,
              j,
            });
            ser.y = yo.alt(ser.x, ser.z, suelo + 0.5);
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
            const suelo = yo.alt(x, z_, yo.nivel(cx, cz));
            if (!yo.sirve(x, suelo, z_, 0.6)) {
              continue;
            }
            yo.alta(uno(ks), x, suelo, z_, Math.atan2(cx - x, cz - z_) + az(-0.5, 0.5), {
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
            yo.alta('preso', x, o.p[1] + 0.1, z_, o.yaw + az(-0.4, 0.4), {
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
          const suelo = yo.alt(X, Z, 1e4);
          if (!yo.sirve(X, suelo, Z, RADIO[k] || 0.5) || yo.pend(X, Z, suelo) > 0.42) {
            continue;
          }
          yo.alta(k, X, suelo, Z, az(TAU), {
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
      haz(() => yo.alta(k, x, yo.alt(x, z_, 3), z_, 0, { rol: 'pasea', casa: [x, z_, r], fijoSiempre: 1 }));
    },
    kiwi(x, z_) {
      ped.add('kiwi');
      haz(() => {
        yo.k = yo.alta('kiwi', x, yo.alt(x, z_, 1e4), z_, Math.PI, {
          rol: 'kiwi',
          est: 'sentado',
          te: 3,
        });
      });
    },
  };
  return v;
}

export function nace(vida, inicio) {
  const ficha = vida.M;
  const posJug = vida.jug.pos;
  const [cerca, lejos] = ficha.r;
  let x;
  let z;
  const foco =
    ficha.focos && Math.random() < 0.55
      ? uno(
          ficha.focos.filter(f => Math.hypot(f[0] - posJug.x, f[1] - posJug.z) < lejos + f[2]).concat([null]),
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
    if (vida.fr.intersectsSphere(esf)) {
      return;
    }
  }
  const gente = eligeGente(vida, x, z);
  if (!gente) {
    return;
  }
  const tipo = peso(gente);
  const radio = RADIO[tipo] || 0.32;
  const suelo = vida.alt(
    x,
    z,
    vida.z?.cielo === 'interior' || vida.z?.nacer[3] !== undefined ? posJug.y + 1.5 : 1e4,
  );
  if (Math.abs(suelo - posJug.y) > 26 || !vida.sirve(x, suelo, z, radio + 0.25)) {
    return;
  }
  let mejor = 0;
  let mejorAngulo = 0;
  for (let i = 0, angulo = az(TAU); i < 5; i++, angulo += TAU / 5) {
    const libre = vida.camino(x, suelo, z, angulo, 22, radio + 0.15);
    if (libre > mejor) {
      mejor = libre;
      mejorAngulo = angulo;
    }
  }
  if (mejor < 5) {
    return;
  }
  for (const o of vida.l) {
    if (Math.hypot(o.x - x, o.z - z) < o.r + radio + 0.4) {
      return;
    }
  }
  const ser = vida.alta(tipo, x, suelo, z, mejorAngulo, { rol: 'pasea' });
  ser.meta = [mejorAngulo, mejor - 0.5];
  ser.anda = uno(ANDA[tipo] || ['caminar']);
  ser.clip = ser.s.clips[ser.anda] || ser.s.clips.caminar;
  ser.f = az(ser.clip.c - 1);
}

export function eligeGente(vida, x, z) {
  const ficha = vida.M;
  for (const b of ficha.barrio || []) {
    if (Math.hypot(x - b.c[0], z - b.c[1]) < b.r) {
      return b.gente;
    }
  }
  return ficha.gente?.length ? ficha.gente : null;
}

export function sueltaParvada(vida, n) {
  for (let j = 0; j < Math.ceil(n / 8); j++) {
    const centro = { a: az(TAU), r: az(26, 70), h: az(22, 48), v: az(0.09, 0.15) * uno([-1, 1]) };
    const especie = vida.esp.get('ave').tinte(Math.random);
    for (let i = 0; i < 8 && j * 8 + i < n; i++) {
      const ser = vida.alta('ave', 0, 0, 0, 0, {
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

export function sueltaFarol(vida) {
  const posJug = vida.jug.pos;
  vida.alta('farolero', posJug.x + az(-30, 30), posJug.y + 3, posJug.z + az(-30, 30), 0, {
    rol: 'farol',
    te: 0,
    alt: az(2.7, 3.6),
  });
}

// ---------- poblacion que va y viene
export function cuantosPasean(vida) {
  let n = 0;
  for (const e of vida.l) {
    if (e.rol === 'pasea' && !e.fijoSiempre) {
      n++;
    }
  }
  return n;
}
