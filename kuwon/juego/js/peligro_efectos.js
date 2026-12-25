// Lo que vuela en una pelea: balas, ondas, rayos, chispas y premios.
import * as THREE from 'three';
import { V, az } from './peligro_comun.js';
import { fuegos } from './fuegos.js';
import { fisica } from './fisica.js';

export function lanzaBala(peligro, q, o, d, vel) {
  const malla = new THREE.Mesh(
    peligro.geo,
    new THREE.MeshBasicMaterial({ color: new THREE.Color(q.T.tiro).multiplyScalar(7) }),
  );
  malla.position.copy(o);
  malla.scale.set(0.9, 0.9, vel > 30 ? 9 : 2.4);
  malla.lookAt(o.clone().add(d));
  ponEnMundo(peligro, malla);
  peligro.balas.push({ m: malla, t: 3.4, d, q, vel });
  fuegos.lanza('disparo', o.x, o.y, o.z, 1.1);
}

export function lanzaOnda(peligro, extra, R) {
  const malla = new THREE.Mesh(
    (peligro.gOnda ||= new THREE.RingGeometry(0.86, 1, 56).rotateX(-Math.PI / 2)),
    new THREE.MeshBasicMaterial({
      color: new THREE.Color(4, 2, 0.5),
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  malla.position.set(extra.x, extra.y + 0.08, extra.z);
  ponEnMundo(peligro, malla);
  peligro.balas.push({ m: malla, t: 0.45, onda: R });
  fuegos.lanza('pisoton', extra.x, extra.y, extra.z, R / 4.5);
  fisica.empuja(extra.x, extra.y + 0.5, extra.z, 0, 0, 5, R);
}

export function dibujaRayo(peligro, a, b, c, vida = 0.12) {
  const malla = new THREE.Mesh(
    peligro.cg,
    new THREE.MeshBasicMaterial({
      color: new THREE.Color(c).multiplyScalar(6),
      transparent: true,
      depthWrite: false,
    }),
  );
  malla.position.copy(a);
  malla.lookAt(b);
  malla.scale.z = a.distanceTo(b);
  ponEnMundo(peligro, malla);
  peligro.balas.push({ m: malla, t: vida, rayo: 1 });
  if (vida >= 0.12) {
    fuegos.lanza('disparo', a.x, a.y, a.z, 0.7);
    fuegos.lanza('impacto', b.x, b.y, b.z);
  }
}

export function ponEnMundo(peligro, m) {
  if (peligro.g.parent !== peligro.esc) {
    peligro.esc.add(peligro.g);
  }
  peligro.g.add(m);
}

/** Un robot vencido: explota, suelta pedazos y se desploma con su propio peso. */
export function revienta(peligro, enemigo, dx, dz, fuerza) {
  const { e: ser, T: ficha } = enemigo;
  if (ficha.bestia || !ser.s.h.robot) {
    return;
  }
  const alto = ser.s.alto;
  const y = ser.y + (ficha.vuela ? 0 : alto * 0.55);
  const tam = Math.min(1.6, 0.35 + alto * 0.32);
  const empuje = Math.min(6.5, 2.2 + fuerza * 5);
  fuegos.lanza('explota', ser.x, y, ser.z, tam);
  fisica.pedazos(ser.x, y, ser.z, dx, dz, empuje * 0.7, ser.tin);
  enemigo.cae = fisica.desploma(ser, dx, dz, empuje);
  fuegos.lanza('corto', ser.x, y, ser.z, tam, () => ({ x: ser.x, y: ser.y + (enemigo.cae ? alto * 0.4 : 0.3), z: ser.z }));
}

export function sacaChispas(peligro, donde, cual = 'golpe', tam = 1) {
  const lado = Math.atan2(peligro.jug.pos.x - donde.e.x, peligro.jug.pos.z - donde.e.z);
  const fuera = Math.min(0.35, donde.T.r || 0.3);
  if (
    fuegos.lanza(
      cual,
      donde.e.x + Math.sin(lado) * fuera,
      donde.e.y + (donde.T.alto || 0.2) * 0.65,
      donde.e.z + Math.cos(lado) * fuera,
      tam,
    )
  ) {
    return;
  }
  const cuantas = 9;
  const posiciones = new Float32Array(cuantas * 3);
  const rapidez = [];
  for (let i = 0; i < cuantas; i++) {
    posiciones.set([donde.e.x, donde.e.y + (donde.T.alto || 0.2) * 0.6, donde.e.z], i * 3);
    rapidez.push([az(-2.5, 2.5), az(0.5, 3.5), az(-2.5, 2.5)]);
  }
  const geometria = new THREE.BufferGeometry();
  geometria.setAttribute('position', new THREE.BufferAttribute(posiciones, 3));
  const puntos = new THREE.Points(
    geometria,
    new THREE.PointsMaterial({
      color: new THREE.Color(5, 2.4, 0.7),
      size: 0.045,
      transparent: true,
      depthWrite: false,
    }),
  );
  puntos.frustumCulled = false;
  ponEnMundo(peligro, puntos);
  peligro.balas.push({ m: puntos, t: 0.5, v: rapidez });
}

export function sueltaPremio(peligro, enemigo) {
  if (enemigo.T.bestia) {
    return;
  }
  const premio =
    enemigo.suelta || (Math.random() < 0.55 ? 'grapas' : Math.random() < 0.5 ? 'agua' : 'chatarra');
  const colores = { grapas: 0xd97a34, agua: 0x58c8e8, chatarra: 0xc9d0d4, pistola: 0x5aa0ff }[premio];
  const malla = new THREE.Mesh(
    peligro.geo,
    new THREE.MeshBasicMaterial({ color: new THREE.Color(colores).multiplyScalar(2.2) }),
  );
  malla.position.set(enemigo.e.x, enemigo.y0 + 0.35, enemigo.e.z);
  malla.position.y = peligro.mundo.altura(enemigo.e.x, enemigo.e.z, peligro.jug.pos.y + 1) + 0.3;
  malla.scale.setScalar(1.5);
  ponEnMundo(peligro, malla);
  peligro.bot.push({ m: malla, n: premio, y: malla.position.y });
}

/** Balas, piedras, rayos, ondas y chispas. */
export function mueveProyectiles(peligro, cuadro) {
  const { dt, jugador, pecho, activo } = cuadro;
  for (const b of [...peligro.balas]) {
    b.t -= dt;
    const m = b.m;
    if (b.v) {
      const atributo = m.geometry.attributes.position;
      const puntos = atributo.array;
      b.v.forEach((v, i) => {
        v[1] -= 9 * dt;
        for (let k = 0; k < 3; k++) {
          puntos[i * 3 + k] += v[k] * dt;
        }
      });
      atributo.needsUpdate = true;
      m.material.opacity = b.t * 2;
    } else if (b.piedra) {
      b.piedra.y -= 12 * dt;
      m.position.addScaledVector(b.piedra, dt);
      if (
        m.position.y < peligro.mundo.altura(m.position.x, m.position.z, m.position.y + 0.6) + 0.05 ||
        !peligro.mundo.libre(m.position)
      ) {
        b.t = 0;
        peligro.ruido(m.position.x, m.position.z, 15);
        peligro.son.tono?.(0, 0.12, 1500, 0.08, 'triangle', 0.5, 0.001, 700);
      }
    } else if (b.rayo) {
      m.material.opacity = b.t / 0.12;
    } else if (b.onda) {
      m.scale.setScalar(b.onda * (1 - b.t / 0.45) + 0.3);
      m.material.opacity = b.t / 0.45;
    } else {
      for (let n = Math.ceil(((b.vel || 17) * dt) / 0.6), i = 0; i < n && b.t > 0; i++) {
        m.position.addScaledVector(b.d, ((b.vel || 17) * dt) / n);
        if (activo && !b.mio && m.position.distanceTo(pecho) < 0.62) {
          const r = jugador.herir(
            b.q.T.dano * (0.7 + 0.3 * peligro.nivel),
            m.position.x - b.d.x,
            m.position.z - b.d.z,
          );
          if (r === 'justo') {
            b.d.negate();
            b.mio = true;
            b.t = 2;
          } else if (r !== 'nada') {
            b.t = 0;
          }
        }
        if (b.mio) {
          for (const q of peligro.l) {
            if (q.est !== 'fuera' && m.position.distanceTo(V(q.e.x, q.e.y + q.T.alto * 0.6, q.e.z)) < 0.8) {
              peligro.dana(q, 0.6, b.d.x, b.d.z);
              b.t = 0;
            }
          }
        }
        if (!peligro.mundo.libre(m.position)) {
          b.t = 0;
        }
      }
    }
    if (b.t <= 0) {
      m.removeFromParent();
      if (!b.v && !b.rayo && !b.onda) {
        fuegos.lanza('impacto', m.position.x, m.position.y, m.position.z, b.piedra ? 0.4 : 1);
      }
      if (!b.piedra) {
        m.material.dispose();
      }
      if (b.v) {
        m.geometry.dispose();
      }
      peligro.balas.splice(peligro.balas.indexOf(b), 1);
    }
  }
}
