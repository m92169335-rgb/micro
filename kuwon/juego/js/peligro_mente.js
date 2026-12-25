// La mente de los enemigos: ven, sospechan, rondan, persiguen y atacan.
import * as THREE from 'three';
import { ang, lim, V, az } from './peligro_comun.js';
import { dibujaRayo, lanzaOnda, lanzaBala, ponEnMundo } from './peligro_efectos.js';

/** Un cuadro en la vida de un enemigo: siente el cuerpo, mira, sospecha y actua. */
export function piensa(peligro, enemigo, cuadro) {
  const { e: ser, T: ficha } = enemigo;
  const { dt, posJug } = cuadro;
  const dx = posJug.x - ser.x;
  const dz = posJug.z - ser.z;
  const distancia = Math.hypot(dx, dz);
  enemigo.hacia = {
    dx,
    dz,
    distancia,
    angulo: Math.atan2(dx, dz),
    dy: Math.abs(posJug.y - ser.y + (ficha.vuela || 0)),
    loVe: false,
  };
  enemigo.t += enemigo.est === 'aturdido' ? -dt : dt;
  enemigo.pa -= dt;
  ser.v ||= 0;
  if (sienteCuerpo(peligro, enemigo, dt)) {
    return;
  }
  enemigo.hacia.loVe = buscaJugador(peligro, enemigo, cuadro);
  sospecha(peligro, enemigo, cuadro);
  if (enemigo.est === 'ronda') {
    haceRonda(peligro, enemigo, dt);
  } else if (enemigo.est === 'guardia') {
    haceGuardia(peligro, enemigo, dt);
  } else if (enemigo.est === 'duda') {
    revisa(peligro, enemigo, dt);
  } else if (enemigo.est === 'persigue') {
    persigue(peligro, enemigo, cuadro);
  } else if (enemigo.est === 'ataca' && ataca(peligro, enemigo, cuadro)) {
    return;
  }
  acerca(peligro, enemigo, cuadro);
}

/** Golpes, caida y aturdimiento. Devuelve true si no puede hacer nada mas. */
export function sienteCuerpo(peligro, enemigo, dt) {
  const { e: ser, T: ficha } = enemigo;
  if (enemigo.cae) {
    // la fisica lleva el cuerpo: aqui solo se cuenta el tiempo
    if (enemigo.t > 16) {
      peligro.quita(enemigo);
    }
    return true;
  }
  if (enemigo.gol > 0) {
    enemigo.gol -= dt;
    ser.x += enemigo.gx * enemigo.gf * dt * enemigo.gol * 4;
    ser.z += enemigo.gz * enemigo.gf * dt * enemigo.gol * 4;
    ser.lado = Math.sin(enemigo.gol * 22) * 0.16;
    pisaSuelo(peligro, enemigo, dt);
  } else if (enemigo.est !== 'fuera') {
    ser.lado = (ser.lado || 0) * Math.exp(-dt * 8);
  }
  if (enemigo.est === 'fuera') {
    ser.incl = lim(enemigo.t * 3, 0, 1.45);
    if (ficha.vuela) {
      ser.y = Math.max(peligro.mundo.altura(ser.x, ser.z, ser.y) + 0.1, ser.y - 5 * dt);
    }
    if (enemigo.t > 9) {
      peligro.quita(enemigo);
    }
    return true;
  }
  if (enemigo.deJefe?.est === 'fuera') {
    enemigo.hp = 0;
    enemigo.est = 'fuera';
    enemigo.t = 0;
    ser.luz = 0;
    ser.r = 0;
    return true;
  }
  if (enemigo.est === 'aturdido') {
    ser.incl = 0.3 + 0.04 * Math.sin(peligro.vida.t * 20);
    peligro.vida.clip(ser, 'quieto', 0.2);
    if (enemigo.t <= 0) {
      enemigo.est = 'persigue';
      ser.luz = 1;
      enemigo.t = 0;
    }
    return true;
  }
  if (!ficha.bestia || enemigo.est !== 'ataca') {
    ser.incl = (ser.incl || 0) * Math.exp(-dt * 8);
  }
  return false;
}

/** Decide si ve al jugador y cuanto sube su alerta. */
export function buscaJugador(peligro, enemigo, cuadro) {
  const { e: ser, T: ficha } = enemigo;
  const { dt, jugador, posJug, pecho, activo } = cuadro;
  const { distancia, angulo, dy } = enemigo.hacia;
  if (enemigo.piso && activo) {
    enemigo.sin = 0;
    enemigo.vio = [posJug.x, posJug.z];
    if (['guardia', 'duda'].includes(enemigo.est)) {
      enemigo.est = 'persigue';
      enemigo.t = 0;
    }
  } // vuela pegado a un piso que se mueve: nunca pierde el rastro
  let loVe = false;
  if (
    activo &&
    distancia < ficha.ve * (jugador.agachado ? 0.62 : 1) * (enemigo.est === 'persigue' ? 1.7 : 1) &&
    dy < 5 &&
    (Math.abs(ang(ser.yaw, angulo)) < ficha.arco ||
      (distancia < 1.5 && !jugador.agachado) ||
      enemigo.est === 'persigue')
  ) {
    loVe = peligro.libre(V(ser.x, ser.y + (ficha.vuela ? 0 : ficha.alto * 0.85), ser.z), pecho);
  }
  if (enemigo.piso && distancia < 6) {
    loVe = true;
  }
  if (enemigo.ciego) {
    loVe = false;
  }
  if (loVe) {
    enemigo.vio = [posJug.x, posJug.z];
    enemigo.sin = 0;
    enemigo.al = Math.min(
      1,
      enemigo.al +
        dt *
          (distancia < 3 ? 4 : 1.7 - distancia / ficha.ve) *
          (jugador.agachado ? 0.55 : 1) *
          (0.7 + 0.3 * peligro.nivel),
    );
  } else {
    enemigo.sin = (enemigo.sin || 0) + dt;
    if (!['persigue', 'ataca'].includes(enemigo.est)) {
      enemigo.al = Math.max(0, enemigo.al - dt * 0.22);
    }
  }
  return loVe;
}

/** Con suficiente alerta descubre al jugador y avisa a los suyos. */
export function sospecha(peligro, enemigo, cuadro) {
  const { e: ser, T: ficha } = enemigo;
  const { posJug } = cuadro;
  cuadro.alerta = Math.max(cuadro.alerta, enemigo.al);
  if (enemigo.al >= 1 && ['ronda', 'guardia', 'duda'].includes(enemigo.est)) {
    descubre(peligro, enemigo);
    if (!ficha.bestia) {
      for (const o of peligro.l) {
        if (
          o !== enemigo &&
          Math.hypot(o.e.x - ser.x, o.e.z - ser.z) < 14 &&
          ['ronda', 'guardia'].includes(o.est)
        ) {
          o.est = 'duda';
          o.t = 0;
          o.vio = [posJug.x, posJug.z];
          o.al = 0.6;
        }
      }
    }
  } else if (enemigo.al > 0.4 && ['ronda', 'guardia'].includes(enemigo.est)) {
    enemigo.est = 'duda';
    enemigo.t = 0;
    peligro.son.tono?.(0, 0.16, 520, 0.03, 'square', 0.4, 0.003);
  }
}

export function descubre(peligro, enemigo) {
  if (!peligro.persiguen.length) {
    peligro.son.tono?.(0, 0.5, 392, 0.05, 'square', 0.8, 0.003, 784);
    peligro.son.habla('robot');
    peligro.alVer?.(enemigo);
  }
  enemigo.est = 'persigue';
  enemigo.t = 0;
  enemigo.visto = 0;
  const posJug = peligro.jug.pos;
  enemigo.vio = [posJug.x, posJug.z];
}

/** Un jefe herido pide ayuda. */
export function llamaCrias(peligro, enemigo, n) {
  peligro.son.habla('robot');
  peligro.son.tono?.(0, 1.1, 190, 0.12, 'sawtooth', 0.6, 0.02, 520);
  peligro.jug.sacude = 0.08;
  enemigo.est = 'persigue';
  enemigo.t = 0;
  enemigo.pa = 1.4;
  for (let i = 0; i < n; i++) {
    const a = enemigo.e.yaw + 2 + i * 1.6;
    const punto = V(enemigo.e.x + Math.sin(a) * 4, peligro.jug.pos.y, enemigo.e.z + Math.cos(a) * 4);
    peligro.mundo.resolver(punto, 0.6);
    const piso = peligro.mundo.altura(punto.x, punto.z, peligro.jug.pos.y + 1.5);
    if (Math.abs(piso - peligro.jug.pos.y) > 3) {
      continue;
    }
    const cria = peligro.pon(enemigo.T.cria, punto.x, piso, punto.z, 0, { deJefe: enemigo });
    cria.al = 1;
    cria.est = 'persigue';
    cria.vio = [peligro.jug.pos.x, peligro.jug.pos.z];
  }
}

/** Camina su ruta y descansa en cada punto. */
export function haceRonda(peligro, enemigo, dt) {
  const { e: ser, T: ficha } = enemigo;
  const punto = enemigo.ruta[enemigo.i];
  if (enemigo.esp > 0) {
    enemigo.esp -= dt;
    ser.v = 0;
    peligro.vida.clip(ser, 'quieto', 0.4);
    ser.yaw += Math.sin(enemigo.esp * 1.4) * dt * 0.5;
  } else if (camina(peligro, enemigo, punto[0], punto[1], dt, ficha.anda, 0.8)) {
    enemigo.i = (enemigo.i + 1) % enemigo.ruta.length;
    enemigo.esp = punto[2] ?? 0.8;
  }
}

/** Cuida un lugar y mira alrededor. */
export function haceGuardia(peligro, enemigo, dt) {
  const { e: ser, T: ficha } = enemigo;
  const lejos = Math.hypot(ser.x - enemigo.casa[0], ser.z - enemigo.casa[1]);
  if (lejos > 0.5) {
    camina(peligro, enemigo, enemigo.casa[0], enemigo.casa[1], dt, ficha.anda, 0.8);
  } else {
    ser.yaw +=
      ang(ser.yaw, enemigo.casa[2] + Math.sin(peligro.vida.t * 0.5 + enemigo.casa[0]) * 0.6) *
      (1 - Math.exp(-dt * 1.5));
    peligro.vida.clip(ser, 'quieto', 0.4);
  }
}

/** Va a revisar donde creyo ver algo. */
export function revisa(peligro, enemigo, dt) {
  const { e: ser, T: ficha } = enemigo;
  if (enemigo.t < 0.9) {
    ser.yaw +=
      ang(ser.yaw, Math.atan2(enemigo.vio[0] - ser.x, enemigo.vio[1] - ser.z)) * (1 - Math.exp(-dt * 4));
    peligro.vida.clip(ser, 'quieto', 0.3);
    ser.v = 0;
  } else if (
    enemigo.t > 11 ||
    (camina(peligro, enemigo, enemigo.vio[0], enemigo.vio[1], dt, ficha.anda, 1) &&
      (enemigo.t = Math.max(enemigo.t, 7)))
  ) {
    if (enemigo.t > 10) {
      enemigo.est = enemigo.ruta ? 'ronda' : 'guardia';
      enemigo.t = 0;
    } else {
      ser.yaw += Math.sin(enemigo.t * 2) * dt * 1.6;
    }
  }
}

/** Sigue al jugador hasta tenerlo a distancia de ataque. */
export function persigue(peligro, enemigo, cuadro) {
  const { e: ser, T: ficha } = enemigo;
  const { dt, activo, atacan } = cuadro;
  const { distancia, angulo, dy, loVe } = enemigo.hacia;
  ser.luz = 1.7;
  if (enemigo.sin > 6 || !activo) {
    enemigo.est = activo ? 'duda' : 'guardia';
    enemigo.t = 0;
    enemigo.al = 0.6;
    ser.luz = 1;
  } else if (distancia < ficha.da && loVe && dy < 2.2 && enemigo.pa <= 0 && atacan < 2) {
    enemigo.est = 'ataca';
    enemigo.t = 0;
    enemigo.dio = false;
    ser.v = 0;
    peligro.son.tono?.(0, ficha.aviso, 300, 0.035, 'sawtooth', 0.3, 0.05, 700);
  } else if (
    ficha.tiro ? distancia > ficha.da * (ficha.vuela ? 0.32 : 0.6) || !loVe : distancia > ficha.da * 0.72
  ) {
    camina(
      peligro,
      enemigo,
      enemigo.vio[0] + (ficha.tiro ? Math.sin(enemigo.casa[0] * 9) * (ficha.vuela ? 0.8 : 3) : 0),
      enemigo.vio[1] + (ficha.tiro ? Math.cos(enemigo.casa[0] * 9) * (ficha.vuela ? 0.8 : 3) : 0),
      dt,
      ficha.corre,
      1,
      ficha.vel * (0.85 + 0.15 * peligro.nivel),
    );
  } else {
    ser.yaw += ang(ser.yaw, angulo) * (1 - Math.exp(-dt * 6));
    peligro.vida.clip(ser, 'quieto', 0.3);
  }
}

/** Avisa, pega y se recupera. Devuelve true si el jugador lo bloqueo justo a tiempo. */
export function ataca(peligro, enemigo, cuadro) {
  const { e: ser, T: ficha } = enemigo;
  const { dt, pecho } = cuadro;
  const { angulo } = enemigo.hacia;
  ser.luz = 1 + 4 * lim(enemigo.t / ficha.aviso) * (0.6 + 0.4 * Math.sin(enemigo.t * 30));
  if (enemigo.t < ficha.aviso * 0.85) {
    ser.yaw += ang(ser.yaw, angulo) * (1 - Math.exp(-dt * 7));
  }
  peligro.vida.clip(ser, 'quieto', 0.15);
  if (!ficha.vuela) {
    ser.incl =
      enemigo.t < ficha.aviso
        ? -0.12 * lim(enemigo.t / ficha.aviso)
        : 0.34 * Math.sin(lim((enemigo.t - ficha.aviso) / 0.4) * Math.PI);
  }
  if (ficha.mira && enemigo.t < ficha.aviso) {
    const o = V(ser.x, ser.y + 1.45, ser.z);
    const f = enemigo.t < ficha.aviso - 0.35 ? (enemigo.fijo_ = pecho.clone()) : enemigo.fijo_ || pecho;
    if ((enemigo.tr = (enemigo.tr || 0) - dt) <= 0) {
      enemigo.tr = 0.05;
      dibujaRayo(peligro, o, f, 0xff3010, 0.07);
    }
  }
  if (enemigo.t > ficha.aviso && !enemigo.dio) {
    enemigo.dio = true;
    ser.luz = 1;
    if (daGolpe(peligro, enemigo, cuadro)) {
      return true;
    }
  }
  if (enemigo.t > ficha.aviso + 0.55 && enemigo.est === 'ataca') {
    enemigo.est = 'persigue';
    enemigo.t = 0;
    enemigo.pa = (ficha.pausa * az(0.8, 1.3)) / peligro.nivel;
    ser.luz = 1.7;
  }
  return false;
}

/** El momento del golpe, segun el tipo de enemigo. */
export function daGolpe(peligro, enemigo, cuadro) {
  const { e: ser, T: ficha } = enemigo;
  const { jugador, pecho } = cuadro;
  const { distancia, dy } = enemigo.hacia;
  if (ficha.onda) {
    jugador.sacude = 0.12 / (1 + distancia * 0.08);
    peligro.son.pega('patada2');
    peligro.son.tono?.(0, 0.5, 62, 0.3, 'sine', 0.3, 0.003, 34);
    lanzaOnda(peligro, ser, ficha.onda);
    if (distancia < ficha.onda && dy < 0.5 && jugador.enTierra) {
      jugador.herir(ficha.dano * (0.7 + 0.3 * peligro.nivel), ser.x, ser.z, { rompe: true });
    }
  } else if (ficha.abanico) {
    const o = V(ser.x, ser.y - 0.1, ser.z);
    const b0 = pecho.clone().sub(o).normalize();
    const n = ficha.abanico + (enemigo.fase || 0) * 2;
    for (let i = 0; i < n; i++) {
      lanzaBala(peligro, enemigo, o, b0.clone().applyAxisAngle(V(0, 1, 0), (i - (n - 1) / 2) * 0.17), 11);
    }
    peligro.son.ruido?.(0, 0.3, 900, 0.9, 0.25, 'bandpass', 0.6, 300);
  } else {
    if (ficha.mira) {
      const o = V(ser.x, ser.y + 1.45, ser.z);
      lanzaBala(peligro, enemigo, o, (enemigo.fijo_ || pecho).clone().sub(o).normalize(), ficha.bala);
      peligro.son.ruido?.(0, 0.25, 2600, 0.9, 0.3 / (1 + distancia * 0.03), 'bandpass', 0.6, 300);
    } else if (ficha.tiro) {
      dispara(peligro, enemigo, cuadro);
    } else {
      return muerde(peligro, enemigo, cuadro);
    }
  }
  return false;
}

/** Un tiro que se adelanta a donde va el jugador. */
export function dispara(peligro, enemigo, cuadro) {
  const { e: ser, T: ficha } = enemigo;
  const { jugador, posJug } = cuadro;
  const { distancia } = enemigo.hacia;
  const o = V(ser.x, ser.y + (ficha.vuela ? -0.05 : 1.45), ser.z);
  const d = V(
    posJug.x + ((Math.sin(jugador.giro) * jugador.v * distancia) / 17) * 0.5,
    posJug.y + 1.1,
    posJug.z + ((Math.cos(jugador.giro) * jugador.v * distancia) / 17) * 0.5,
  )
    .sub(o)
    .normalize();
  const malla = new THREE.Mesh(
    peligro.geo,
    new THREE.MeshBasicMaterial({ color: new THREE.Color(ficha.tiro).multiplyScalar(7) }),
  );
  malla.position.copy(o);
  malla.scale.set(0.8, 0.8, 2.6);
  malla.lookAt(o.clone().add(d));
  ponEnMundo(peligro, malla);
  peligro.balas.push({ m: malla, t: 3, d, q: enemigo });
  peligro.son.ruido?.(0, 0.14, 1700, 0.9, 0.2 / (1 + distancia * 0.1), 'bandpass', 0.6, 400);
}

/** Golpe de cerca. Devuelve true si lo bloquearon. */
export function muerde(peligro, enemigo, cuadro) {
  const { e: ser, T: ficha } = enemigo;
  const { jugador } = cuadro;
  const { dx, dz, distancia, angulo, dy } = enemigo.hacia;
  if (ficha.salta) {
    ser.x += (dx / distancia) * Math.min(1, distancia - 0.9);
    ser.z += (dz / distancia) * Math.min(1, distancia - 0.9);
  }
  peligro.son.pega('punetazo');
  if (distancia < ficha.da + 0.35 && dy < 1.5 && Math.abs(ang(ser.yaw, angulo)) < 0.8) {
    const respuesta = jugador.herir(ficha.dano * (0.7 + 0.3 * peligro.nivel), ser.x, ser.z);
    if (respuesta === 'justo') {
      return true;
    }
    if (ficha.roba && respuesta === 'golpe') {
      jugador.agua = Math.max(0, jugador.agua - ficha.roba);
      peligro.son.cuerpo('agua');
    }
  }
  return false;
}

/** Los que siguen un piso que se mueve se acercan; los que vuelan guardan su altura. */
export function acerca(peligro, enemigo, cuadro) {
  const { e: ser, T: ficha } = enemigo;
  const { dt, posJug } = cuadro;
  const { dx, dz, distancia } = enemigo.hacia;
  if (enemigo.piso && distancia > 2.6 && enemigo.est !== 'aturdido') {
    const k = Math.min(distancia - 2.6, dt * 3.5);
    ser.x += (dx / distancia) * k;
    ser.z += (dz / distancia) * k;
  }
  if (ficha.vuela) {
    const y =
      (enemigo.piso ? enemigo.piso() : peligro.mundo.altura(ser.x, ser.z, posJug.y + 1)) +
      ficha.vuela +
      Math.sin(peligro.vida.t * 2 + enemigo.casa[0]) * 0.12;
    ser.y += (y - ser.y) * (1 - Math.exp(-dt * 2.5));
  }
}

export function camina(peligro, enemigo, x, z, dt, anim, k, vel) {
  const ser = enemigo.e;
  if (enemigo.des > 0) {
    enemigo.des -= dt;
    const angulo = Math.atan2(x - ser.x, z - ser.z) + enemigo.dl;
    x = ser.x + Math.sin(angulo) * 3;
    z = ser.z + Math.cos(angulo) * 3;
  }
  const antesX = ser.x;
  const az_ = ser.z;
  const resta = peligro.vida.lleva(
    ser,
    x,
    z,
    dt,
    ser.s.clips[anim] ? anim : 'quieto',
    vel ?? (enemigo.T.vuela ? 1.6 : undefined),
  );
  pisaSuelo(peligro, enemigo, 0);
  for (const o of peligro.l) {
    if (o !== enemigo && o.est !== 'fuera') {
      const a = ser.x - o.e.x;
      const b = ser.z - o.e.z;
      const distancia = Math.hypot(a, b);
      const minimo = (ser.r || 0.3) + (o.e.r || 0.3) + 0.25;
      if (distancia < minimo && distancia > 0.01) {
        ser.x += (a / distancia) * (minimo - distancia) * 0.5;
        ser.z += (b / distancia) * (minimo - distancia) * 0.5;
      }
    }
  }
  if (!resta && Math.hypot(ser.x - antesX, ser.z - az_) < ser.v * dt * 0.35) {
    enemigo.at = (enemigo.at || 0) + dt;
    if (enemigo.at > 0.4) {
      enemigo.at = 0;
      enemigo.des = 1;
      enemigo.dl = (enemigo.dl > 0 ? -1 : 1) * 1.1;
    }
  } else {
    enemigo.at = 0;
  }
  return resta;
}

export function pisaSuelo(peligro, enemigo, dt) {
  const { e: ser, T: ficha } = enemigo;
  const punto = V(ser.x, ser.y - (ficha.vuela ? 0.6 : 0), ser.z);
  peligro.mundo.resolver(punto, Math.min(0.5, ser.r || 0.3));
  ser.x = punto.x;
  ser.z = punto.z;
  if (!ficha.vuela) {
    const piso = peligro.mundo.altura(ser.x, ser.z, ser.y + 0.1);
    ser.y += (piso - ser.y) * (1 - Math.exp(-dt * 12));
  }
}
