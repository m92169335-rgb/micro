// Como se mueve cada habitante: pasear, conversar, volar, seguirte.
import { TAU, az, uno, ang, ANDA } from './vida_comun.js';

export function pasea(vida, ser, dt, distancia) {
  const posJug = vida.jug.pos;
  if (ser.pausa > 0) {
    ser.pausa -= dt;
    ser.v *= Math.exp(-dt * 8);
    if (distancia < 3.2 && !ser.fauna && !ser.s.h.kirk) {
      vida.gira(ser, Math.atan2(posJug.x - ser.x, posJug.z - ser.z), dt, 3);
      if (!ser.saludo && distancia < 2.8 && ser.s.clips.saluda && Math.random() < dt * 0.8) {
        ser.saludo = 1;
        vida.pon(ser, 'saluda', 0.25);
        ser.pausa = 2;
      }
    }
    if (ser.pausa <= 0) {
      ser.meta = null;
    }
    return vida.pisa(ser, dt);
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
      let libre = vida.camino(ser.x, ser.y, ser.z, a, az(L * 0.4, L), ser.r + 0.12);
      if (
        ser.fauna &&
        Math.random() < 0.5 &&
        vida.pend(ser.x + Math.sin(a) * libre * 0.8, ser.z + Math.cos(a) * libre * 0.8, ser.y + 3) > 0.5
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
      vida.pon(ser, 'quieto');
      return;
    }
    ser.meta = [mejorAngulo, mejor - 0.4];
    ser.anda ??= uno(ANDA[ser.k] || ['caminar']);
  }
  // territorio: los grandes se detienen y te miran
  if (ser.k === 'titan' && distancia < 17) {
    ser.v *= Math.exp(-dt * 5);
    vida.pon(ser, 'quieto', 0.6);
    vida.gira(ser, Math.atan2(posJug.x - ser.x, posJug.z - ser.z), dt, 1.1);
    if ((ser.gr = (ser.gr || 0) - dt) < 0) {
      ser.gr = az(4, 7);
      vida.son.habla('titan', distancia);
    }
    return vida.pisa(ser, dt);
  }
  if ((ser.k === 'zancudo' || ser.k === 'vela') && distancia < 7 && !ser.huye) {
    ser.huye = 5;
    const angulo = Math.atan2(ser.x - posJug.x, ser.z - posJug.z);
    let mejor = 0;
    let mejorAngulo = angulo;
    for (const o of [0, 0.6, -0.6, 1.2, -1.2]) {
      const libre = vida.camino(ser.x, ser.y, ser.z, angulo + o, 20, ser.r);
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
  for (const o of vida.veci) {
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
      vida.pon(ser, 'quieto', 0.4);
      return;
    }
  } else {
    ser.atora = 0;
  }
  const nombre = ser.huye && ser.s.clips.correr ? 'correr' : ser.anda;
  const clip = ser.s.clips[nombre] || ser.s.clips.caminar;
  vida.pon(ser, clip.n, 0.4);
  const rapidez = clip.vel * (ser.esc / ser.s.esc) * ser.rit * freno;
  ser.v += (rapidez - ser.v) * (1 - Math.exp(-dt * 4));
  const [a, alcance] = ser.meta;
  vida.gira(ser, a + des, dt, ser.r > 1 ? 1.5 : 4);
  const d = ser.v * dt;
  const destino = { x: ser.x + Math.sin(ser.yaw) * d, y: ser.y, z: ser.z + Math.cos(ser.yaw) * d };
  if (des || Math.abs(ang(ser.yaw, a)) > 0.15) {
    vida.fuera(destino, ser.r);
    const suelo = vida.alt(destino.x, destino.z, ser.y + 0.1);
    if (
      Math.abs(suelo - ser.y) > 0.35 ||
      Math.hypot(destino.x - ser.x, destino.z - ser.z) > d + 0.12 ||
      vida.mojado(suelo)
    ) {
      ser.meta = null;
      ser.pausa = 0.6;
      vida.pon(ser, 'quieto');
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
      vida.pon(ser, uno(['quieto', 'mira', 'espera', 'quieto'].filter(k => ser.s.clips[k])), 0.5);
    }
  }
  vida.pisa(ser, dt);
}

export function vivePerro(vida, perro, dt, distancia, hora) {
  if (perro.orden) {
    return perro.orden(perro, dt);
  }
  const posJug = vida.jug.pos;
  const noche = hora > 21 || hora < 5.5;
  const casa = [8.6, -7.6];
  const jugador = vida.jug;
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
        vida.son.habla('perro');
      }
    }
  }
  if (meta) {
    if (!['caminar', 'trota', 'correr'].includes(perro.clip.n)) {
      perro.v = 0;
    }
    const angulo = Math.atan2(meta[0] - perro.x, meta[1] - perro.z);
    vida.gira(perro, angulo, dt, 6);
    perro.v += (rapidez - perro.v) * (1 - Math.exp(-dt * 3.5));
    const destino = {
      x: perro.x + Math.sin(perro.yaw) * perro.v * dt,
      y: perro.y,
      z: perro.z + Math.cos(perro.yaw) * perro.v * dt,
    };
    vida.fuera(destino, 0.28);
    if (!vida.mojado(vida.alt(destino.x, destino.z, perro.y + 1) + 0.5)) {
      perro.x = destino.x;
      perro.z = destino.z;
    }
    if (distancia > 70 && !noche) {
      perro.x = posJug.x - Math.sin(jugador.yaw) * 14;
      perro.z = posJug.z - Math.cos(jugador.yaw) * 14;
      perro.y = vida.alt(perro.x, perro.z, posJug.y + 4);
    }
    vida.pon(perro, perro.v > 4.3 ? 'correr' : perro.v > 1.9 ? 'trota' : 'caminar', 0.25);
    perro.est = 'quieto';
    perro.te = Math.max(perro.te, 1.2);
  } else {
    perro.v *= Math.exp(-dt * 9);
    if (perro.est !== 'duerme' && perro.est !== 'olfatea' && distancia < 6) {
      vida.gira(perro, Math.atan2(posJug.x - perro.x, posJug.z - perro.z), dt, 2.2);
    }
    vida.pon(perro, perro.est, 0.4);
  }
  vida.pisa(perro, dt);
}

export function vuelaAve(vida, ave, dt) {
  const centro = ave.c;
  const posJug = vida.jug.pos;
  if (ave.i === 0) {
    centro.a += centro.v * dt;
  }
  const angulo = centro.a + ave.da * 4 * Math.sign(centro.v);
  const vaiven = Math.sin(vida.t * 0.3 + ave.i);
  const coseno = Math.cos(angulo) * (centro.r + ave.dx);
  const seno = Math.sin(angulo) * (centro.r + ave.dx);
  ave.x = coseno + (centro.x ??= posJug.x);
  ave.z = seno + (centro.z ??= posJug.z);
  if (Math.hypot(centro.x - posJug.x, centro.z - posJug.z) > 60) {
    centro.x += (posJug.x - centro.x) * dt * 0.12;
    centro.z += (posJug.z - centro.z) * dt * 0.12;
  }
  const altura = Math.max(posJug.y, vida.z?.agua ?? -1e3) + centro.h + ave.dy + vaiven;
  ave.y = ave.y ? ave.y + (altura - ave.y) * dt : altura;
  ave.yaw = Math.atan2(-Math.sin(angulo) * Math.sign(centro.v), Math.cos(angulo) * Math.sign(centro.v));
  ave.lado = -0.35 * Math.sign(centro.v);
  ave.te -= dt;
  if (ave.te < 0) {
    ave.te = az(1.5, 5);
    vida.pon(ave, ave.clip.n === 'quieto' ? 'caminar' : uno(['quieto', 'caminar']), 0.5);
  }
}

export function rondaFarolero(vida, ser, dt, D, hora) {
  const posJug = vida.jug.pos;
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
    vida.gira(ser, Math.atan2(dx, dz), dt, 2);
  }
  const destino = {
    x: ser.x + Math.sin(ser.yaw) * ser.v * dt,
    y: ser.y - 1,
    z: ser.z + Math.cos(ser.yaw) * ser.v * dt,
  };
  if (vida.fuera(destino, 0.4)) {
    ser.te = Math.min(ser.te, 0.5);
  }
  ser.x = destino.x;
  ser.z = destino.z;
  ser.y += (vida.alt(ser.x, ser.z, posJug.y + 2) + ser.alt - ser.y) * (1 - Math.exp(-dt * 2));
  ser.luz = vida.z?.cielo === 'interior' ? 1 : hora > 17.5 || hora < 6.5 ? 1.2 : 0.35;
  vida.pon(ser, ser.v > 0.5 ? 'caminar' : 'quieto', 0.8);
}

// ---------- oficios
export function seQueda(vida, ser, dt, D) {
  const vuelve = (ser.yaw0 ??= ser.yaw);
  if ((ser.te -= dt) < 0 || (ser.fin && !ser.clip.ciclo)) {
    ser.te = az(6, 15);
    const nombre = uno(ser.fijo);
    vida.pon(ser, nombre, 0.5);
  }
  if (!ser.sentado && !ser.fijoGiro && D < 3 && !ser.s.h.bestia) {
    const posJug = vida.jug.pos;
    const angulo = Math.atan2(posJug.x - ser.x, posJug.z - ser.z);
    if (Math.abs(ang(vuelve, angulo)) < 1.2) {
      vida.gira(ser, angulo, dt, 2.5);
    }
    if (!ser.saludo && D < 2.8 && Math.random() < dt * 0.6 && ser.s.clips.saluda && !ser.vende) {
      ser.saludo = 1;
      vida.pon(ser, 'saluda', 0.25);
      ser.te = 1.7;
    }
  } else if (!ser.sentado) {
    vida.gira(ser, vuelve, dt, 1.6);
  }
}

export function conversa(vida, ser, dt) {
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
    vida.pon(
      ser,
      hab
        ? uno(['platica', 'platica2', 'platica3', 'platica4', 'platica5'].filter(n => clips[n]))
        : uno(['escucha', 'escucha', 'espera', 'quieto'].filter(n => clips[n])),
      0.45,
    );
  }
}
