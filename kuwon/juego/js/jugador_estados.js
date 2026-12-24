// Lo que hace el cuerpo de Claude en cada estado: suelo, aire, agua, trepar y escalar.
import { V3, lim } from './jugador_comun.js';

const lerpA = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;

const G = 15;

const ARRIBA = new V3();

const ALCANCE = { patada: 1.25, patada2: 1.25, corta: 1.35, silencioso: 1.4 };

const FUERZA = { punetazo: 0.2, punetazo2: 0.22, patada: 0.34, patada2: 0.4, corta: 0.42, silencioso: 1.5 };

const l_ = j => j.libre && j.inmune <= 0;

export function enSuelo(jugador, dt, x, z, palo) {
  const teclas = jugador.tecla;
  const robot = jugador.rob;
  const mundo = jugador.m;
  const hay = x || z;
  const enAgua = mundo.enAgua(jugador.pos.x, jugador.pos.z, jugador.pos.y);
  if (jugador.accion || (jugador.apunta && jugador.arma !== 'pistola')) {
    x = z = 0;
  }
  const corre =
    hay &&
    (teclas.ShiftLeft ||
      teclas.ShiftRight ||
      jugador.correPad ||
      (palo && Math.hypot(palo.x, palo.z) > 0.93 && !jugador.sinPrisa)) &&
    !jugador.agachado &&
    !jugador.bloquea &&
    !jugador.apunta &&
    jugador.agua > 0.04 &&
    jugador.calor < 0.97;
  let meta =
    x || z
      ? jugador.agachado
        ? 0.85
        : jugador.bloquea || jugador.apunta
          ? 1.2
          : corre
            ? jugador.vmax * (jugador.rapidez || 1) * (jugador.carga ? 0.62 : 1)
            : 1.55
      : 0;
  if (enAgua) {
    meta *= 0.6;
  }
  if (palo && !corre && meta) {
    meta *= lim(Math.hypot(palo.x, palo.z) * 1.4, 0.45, 1);
  }
  jugador.v += (meta - jugador.v) * (1 - Math.exp(-dt * (meta > jugador.v ? 5.5 : 9)));
  if (Math.abs(jugador.v) < 0.02) {
    jugador.v = 0;
  }
  const lado = jugador.apunta || jugador.bloquea;
  if (x || z) {
    jugador.meta = jugador.yaw + Math.atan2(-x, z);
  }
  if (lado) {
    jugador.meta = jugador.yaw;
  }
  const giroAntes = jugador.giro;
  if (jugador.meta !== undefined && !jugador.accion) {
    jugador.giro = lerpA(jugador.giro, jugador.meta, 1 - Math.exp(-dt * (corre ? 6.5 : 9)));
  }
  jugador.ladeo =
    (jugador.ladeo || 0) +
    (lim(
      (Math.atan2(Math.sin(jugador.giro - giroAntes), Math.cos(jugador.giro - giroAntes)) /
        Math.max(dt, 0.004)) *
        jugador.v *
        0.012,
      -0.2,
      0.2,
    ) -
      (jugador.ladeo || 0)) *
      (1 - Math.exp(-dt * 7));
  const dir = lado && (x || z) ? jugador.yaw + Math.atan2(-x, z) : jugador.giro;
  const seno = Math.sin(dir);
  const coseno = Math.cos(dir);
  const antesX = jugador.pos.x;
  const antesZ = jugador.pos.z;
  jugador.pos.x += seno * jugador.v * dt;
  jugador.pos.z += coseno * jugador.v * dt;
  if (jugador.empuja) {
    const empuje = jugador.empuja;
    const freno = Math.exp(-dt * 7);
    jugador.pos.x += empuje.x * dt;
    jugador.pos.z += empuje.z * dt;
    empuje.x *= freno;
    empuje.z *= freno;
    if (Math.hypot(empuje.x, empuje.z) < 0.1) {
      jugador.empuja = null;
    }
  }
  mundo.resolver(jugador.pos, 0.3);
  const real = Math.hypot(jugador.pos.x - antesX, jugador.pos.z - antesZ) / Math.max(dt, 1e-4);
  const piso = mundo.altura(jugador.pos.x, jugador.pos.z, jugador.pos.y);
  if (mundo.z && jugador.pos.y - piso > 0.8 && !jugador.estrecho) {
    jugador.estado = 'aire';
    jugador.vy = 0;
    jugador.te = 0;
    jugador.yCae = jugador.pos.y;
    robot.hacer('aire', { fundido: 0.25 });
    return;
  }
  jugador.pos.y += (piso - jugador.pos.y) * (1 - Math.exp(-dt * 13));
  if (mundo.z?.nado && piso < mundo.z.agua - 1.15) {
    entraAlAgua(jugador);
    return;
  }
  if (l_(jugador) && !enAgua && Math.abs(piso - jugador.pos.y) < 0.1) {
    jugador.seguro.copy(jugador.pos);
  }
  if (!jugador.accion && (jugador.libre || jugador.auto)) {
    const seMueve = Math.abs(jugador.v) > 0.12;
    let clipNuevo = 'quieto';
    if (jugador.bloquea) {
      clipNuevo = 'bloquea';
    } else if (jugador.agachado) {
      clipNuevo = seMueve ? 'sigilo' : 'agacharse';
    } else if (jugador.apunta && jugador.arma !== 'pistola') {
      clipNuevo = 'apuntar';
    } else if (seMueve) {
      clipNuevo = jugador.v > 2.7 ? 'correr' : 'caminar';
    }
    if (clipNuevo !== robot.actual) {
      robot.hacer(clipNuevo, {
        fundido:
          clipNuevo === 'bloquea' ? 0.08 : clipNuevo === 'correr' || robot.actual === 'correr' ? 0.22 : 0.26,
      });
      const armado = jugador.arma !== 'manos' ? 'arma' : null;
      robot.manos(
        clipNuevo === 'apuntar'
          ? 'arma'
          : armado || (clipNuevo === 'correr' || clipNuevo === 'bloquea' ? 'puno' : 'suelta'),
        clipNuevo === 'correr' || clipNuevo === 'bloquea' ? 'puno' : 'suelta',
      );
      robot.sentir(
        clipNuevo === 'apuntar' || clipNuevo === 'bloquea'
          ? 'enojo'
          : jugador.humor || (jugador.calor > 0.8 ? 'triste' : 'tranquilo'),
      );
    }
    if (!jugador.carga) {
      robot.capa(
        jugador.apunta && jugador.arma === 'pistola' ? 'pistola' : jugador.empujando ? 'empujar' : null,
      );
    }
  }
  const clip = robot.clips[robot.actual];
  robot.actualizar(
    dt,
    clip.ciclo && clip.vel
      ? lim(Math.max(real, Math.abs(jugador.v) * 0.3) / clip.vel, 0.35, 1.6) * (lado && z < 0 ? -1 : 1)
      : 1,
  );
  if (clip.ciclo && clip.vel && jugador.v > 0.1) {
    const f = Math.floor(((((robot.tc / clip.dur) % 1) + 1) % 1) * 2);
    if (f !== jugador.paso) {
      jugador.paso = f;
      jugador.al.paso?.(robot.actual, enAgua, piso > 0.2 && piso < 0.4);
    }
  }
  if (jugador.accion) {
    haceAccion(jugador, dt, Math.sin(jugador.giro), Math.cos(jugador.giro));
  }
  if (jugador.v > 0.5) {
    mundo.empujar(jugador.pos.x, jugador.pos.z, seno * dt * 2, coseno * dt * 2, jugador.v * 0.5, 0.55);
  }
  robot.apoya(
    mundo.z && !jugador.estrecho && jugador.enTierra ? (X, Z) => mundo.altura(X, Z, jugador.pos.y) : null,
    jugador.pos.y,
    dt,
  );
}

export function haceAccion(jugador, dt, dx, dz) {
  const accion = jugador.accion;
  const robot = jugador.rob;
  const clip = robot.clips[accion.n];
  accion.t += dt;
  if (accion.dura && accion.t > accion.dura) {
    jugador.accion = null;
    accion.al?.();
    return;
  }
  if (!accion.dado && accion.t > (clip.impacto ?? 10) / 30) {
    accion.dado = true;
    if (accion.al) {
      accion.al();
      return;
    }
    const pat = accion.n.startsWith('patada');
    const alcance = pat ? 1.05 : 0.85;
    const golpeado = jugador.m.empujar(
      jugador.pos.x + dx * alcance,
      jugador.pos.z + dz * alcance,
      dx,
      dz,
      pat ? 1.5 : 0.9,
      1.35,
    );
    const rival = jugador.al.impacto?.(
      accion.n,
      ALCANCE[accion.n] || 1.1,
      FUERZA[accion.n] * (jugador.fuerza || 1),
    );
    if (golpeado || rival) {
      jugador.sacude = pat || rival ? 0.06 : 0.03;
      jugador.al.pega?.(accion.n, golpeado || rival);
    }
  }
  if (accion.sigue && accion.t > (clip.impacto + 6) / 30 && jugador.agua > 0.03) {
    jugador.pega(accion.sigue);
  }
}

export function enAire(jugador, dt, x, z) {
  const mundo = jugador.m;
  const robot = jugador.rob;
  jugador.vy -= G * dt;
  if (x || z) {
    jugador.meta = jugador.yaw + Math.atan2(-x, z);
    jugador.giro = lerpA(jugador.giro, jugador.meta, 1 - Math.exp(-dt * 3.5));
    jugador.v += (Math.max(jugador.v, 2.2) - jugador.v) * (1 - Math.exp(-dt * 4));
  }
  const antesX = jugador.pos.x;
  const antesZ = jugador.pos.z;
  jugador.pos.x += Math.sin(jugador.giro) * jugador.v * dt;
  jugador.pos.z += Math.cos(jugador.giro) * jugador.v * dt;
  jugador.pos.y += jugador.vy * dt;
  jugador.yCae = Math.max(jugador.yCae, jugador.pos.y);
  jugador.pos.y -= 0.32;
  mundo.resolver(jugador.pos, 0.3);
  jugador.pos.y += 0.32;
  const real = Math.hypot(jugador.pos.x - antesX, jugador.pos.z - antesZ) / Math.max(dt, 1e-4);
  if (real < jugador.v * 0.5) {
    if ((x || z) && jugador.te > 0.1 && !jugador.carga && buscaBorde(jugador, 2.0, 0.3)) {
      return;
    }
    jugador.v *= 0.8;
  }
  const piso = mundo.altura(jugador.pos.x, jugador.pos.z, Math.max(jugador.pos.y - 0.35, -1e3));
  if (mundo.z?.nado && jugador.pos.y < mundo.z.agua - 0.7 && piso < mundo.z.agua - 1.1) {
    jugador.al.chapuzon?.();
    entraAlAgua(jugador);
    return;
  }
  if (jugador.vy <= 0 && jugador.pos.y <= piso) {
    const alto = jugador.yCae - piso;
    jugador.pos.y = piso;
    jugador.estado = 'suelo';
    jugador.vy = 0;
    jugador.al.aterriza?.(alto);
    if (alto > 5.5) {
      jugador.herir((alto - 5) * 0.16, jugador.pos.x, jugador.pos.z, { rompe: true });
    } else if (alto > 1.6 || jugador.v < 1) {
      jugador.accion = { n: 'aterriza', t: 0, dado: true, gesto: true, dura: alto > 2.5 ? 0.5 : 0.26 };
      robot.hacer('aterriza', {
        fundido: 0.06,
        alTerminar: () => {
          if (jugador.accion?.n === 'aterriza') {
            jugador.accion = null;
          }
        },
      });
    }
  } else if (
    jugador.pos.y < jugador.seguro.y - 40 ||
    (mundo.z?.agua !== undefined && !mundo.z.nado && jugador.pos.y < mundo.z.agua - 0.5)
  ) {
    jugador.pos.copy(jugador.seguro);
    mundo.pa = null;
    jugador.vy = 0;
    jugador.v = 0;
    jugador.estado = 'suelo';
    jugador.al.rescate?.();
  }
  robot.actualizar(dt);
  robot.apoya(null, 0, dt);
}

export function entraAlAgua(jugador) {
  jugador.estado = 'nada';
  jugador.te = 0;
  jugador.vy = 0;
  jugador.agachado = jugador.bloquea = jugador.apunta = false;
  jugador.accion = null;
  jugador.rob.hacer('flota', { fundido: 0.4 });
  jugador.rob.manos('abierta');
  jugador.rob.capa(null);
  if (jugador.carga) {
    jugador.soltarCarga();
  }
}

export function nadando(jugador, dt, x, z) {
  const mundo = jugador.m;
  const robot = jugador.rob;
  const nivelAgua = mundo.z.agua;
  const rapido = jugador.tecla.ShiftLeft || jugador.correPad;
  jugador.v += ((x || z ? (rapido ? 2.7 : 1.6) : 0) - jugador.v) * (1 - Math.exp(-dt * 2.5));
  if (x || z) {
    jugador.meta = jugador.yaw + Math.atan2(-x, z);
    jugador.giro = lerpA(jugador.giro, jugador.meta, 1 - Math.exp(-dt * 3));
  }
  jugador.pos.x += Math.sin(jugador.giro) * jugador.v * dt;
  jugador.pos.z += Math.cos(jugador.giro) * jugador.v * dt;
  mundo.resolver(jugador.pos, 0.34);
  const fondo = mundo.altura(jugador.pos.x, jugador.pos.z, jugador.pos.y + 0.3);
  const clipNuevo = jugador.v > 0.4 ? 'nada' : 'flota';
  const altura = nivelAgua - (clipNuevo === 'nada' ? 0.42 : 0.8) + Math.sin(jugador.te * 1.7) * 0.03;
  jugador.pos.y += (altura - jugador.pos.y) * (1 - Math.exp(-dt * 4));
  if (robot.actual !== clipNuevo) {
    robot.hacer(clipNuevo, { fundido: 0.5 });
  }
  robot.actualizar(dt, clipNuevo === 'nada' ? lim(jugador.v / 1.5, 0.5, 1.7) : 1);
  robot.apoya(null, 0, dt);
  if (clipNuevo === 'nada') {
    const brazada = Math.floor(robot.tc / robot.clips.nada.dur);
    if (brazada !== jugador.braz) {
      jugador.braz = brazada;
      jugador.al.brazada?.();
    }
  }
  if (fondo > nivelAgua - 1.02) {
    jugador.estado = 'suelo';
    jugador.v = Math.min(jugador.v, 1);
  }
}

export function conImpulso(jugador, dt, E) {
  const mundo = jugador.m;
  const robot = jugador.rob;
  const rueda = E === 'rueda';
  const dura = rueda ? 0.74 : 1.0;
  const rapidez = rueda ? 5.4 * Math.sqrt(Math.max(0.05, 1 - (jugador.te / dura) * 0.8)) : jugador.vd;
  const seno = Math.sin(jugador.giro);
  const coseno = Math.cos(jugador.giro);
  jugador.pos.x += seno * rapidez * dt;
  jugador.pos.z += coseno * rapidez * dt;
  mundo.resolver(jugador.pos, 0.3);
  const piso = mundo.altura(jugador.pos.x, jugador.pos.z, jugador.pos.y);
  if (mundo.z && jugador.pos.y - piso > 0.9) {
    jugador.estado = 'aire';
    jugador.vy = 0;
    jugador.te = 0;
    jugador.v = rapidez;
    jugador.yCae = jugador.pos.y;
    robot.hacer('aire', { fundido: 0.2 });
    return;
  }
  const cae = (jugador.pos.y - piso) / Math.max(dt, 0.004);
  jugador.pos.y += (piso - jugador.pos.y) * (1 - Math.exp(-dt * 14));
  robot.actualizar(dt, rueda ? 1.26 : 1);
  robot.apoya(null, 0, dt);
  if (mundo.z?.nado && piso < mundo.z.agua - 1.15) {
    entraAlAgua(jugador);
    return;
  }
  if (!rueda) {
    jugador.vd += (cae > 0.6 ? cae * 0.9 : -5.5) * dt;
    if (jugador.te > 0.35 && (jugador.vd < 2.2 || jugador.te > 6)) {
      jugador.estado = 'suelo';
      jugador.v = Math.max(1, jugador.vd);
    }
  } else if (jugador.te > dura) {
    jugador.estado = 'suelo';
    jugador.v = jugador.quiere ? 3 : 0.6;
  }
}

export function trepando(jugador, dt) {
  const subida = jugador.sube;
  const robot = jugador.rob;
  const dura = subida.a < 1.4 ? 0.72 : 1.05;
  const avance = lim(jugador.te / dura);
  const sube = lim(avance / 0.55);
  const entra = lim((avance - 0.45) / 0.5);
  const suave = q => q * q * (3 - 2 * q);
  jugador.pos.set(
    subida.x0 + (subida.x - subida.x0) * suave(entra),
    subida.y0 + (subida.y - subida.y0) * suave(sube) * (0.86 + 0.14 * suave(entra)),
    subida.z0 + (subida.z - subida.z0) * suave(entra),
  );
  robot.actualizar(dt, 1.08);
  robot.apoya(null, 0, dt);
  if (avance >= 1) {
    jugador.pos.y = subida.y;
    jugador.m.pa = null;
    jugador.estado = 'suelo';
    jugador.v = 0.4;
  }
}

export function escalando(jugador, dt, z) {
  const escala = jugador.esca;
  const robot = jugador.rob;
  const rapidez = z * 1.25;
  jugador.pos.y += rapidez * dt;
  robot.actualizar(dt, (rapidez / 1.2) * 1.3);
  robot.apoya(null, 0, dt);
  const peldano = Math.floor(jugador.pos.y / 0.32);
  if (peldano !== jugador.pel) {
    jugador.pel = peldano;
    if (rapidez) {
      jugador.al.peldano?.();
    }
  }
  if (jugador.pos.y > escala.y1 - 1.55 && z > 0) {
    jugador.sube = {
      x0: jugador.pos.x,
      y0: jugador.pos.y,
      z0: jugador.pos.z,
      x: escala.x + Math.sin(escala.giro) * 0.75,
      y: escala.y1,
      z: escala.z + Math.cos(escala.giro) * 0.75,
      a: 1.6,
    };
    jugador.estado = 'trepa';
    jugador.te = 0;
    robot.hacer('trepa', { fundido: 0.15 });
  } else if (jugador.pos.y <= escala.y0 && z < 0) {
    jugador.pos.y = escala.y0;
    jugador.estado = 'suelo';
    jugador.v = 0;
  }
}

/** Busca un borde de donde agarrarse justo enfrente. */
export function buscaBorde(jugador, max = 2.35, min = 0.62) {
  if (!jugador.m.z) {
    return false;
  }
  const seno = Math.sin(jugador.giro);
  const coseno = Math.cos(jugador.giro);
  const pies = jugador.pos.y;
  for (const d of [0.45, 0.7]) {
    const x = jugador.pos.x + seno * d;
    const z = jugador.pos.z + coseno * d;
    const suelo = jugador.m.altura(x, z, pies + max - 0.55);
    const altura = suelo - pies;
    if (altura < min || altura > max) {
      continue;
    }
    const h2 = jugador.m.altura(x + seno * 0.4, z + coseno * 0.4, pies + max - 0.55);
    if (Math.abs(h2 - suelo) > 0.35) {
      continue;
    }
    const arriba = ARRIBA.set(x + seno * 0.25, suelo + 1.3, z + coseno * 0.25);
    if (!jugador.m.libre(arriba) || (jugador.m.z.agua !== undefined && suelo < jugador.m.z.agua - 0.4)) {
      continue;
    }
    jugador.sube = {
      x0: jugador.pos.x,
      y0: pies,
      z0: jugador.pos.z,
      x: x + seno * 0.22,
      y: suelo,
      z: z + coseno * 0.22,
      a: altura,
    };
    jugador.estado = 'trepa';
    jugador.te = 0;
    jugador.v = 0;
    jugador.vy = 0;
    jugador.agachado = false;
    jugador.accion = null;
    jugador.rob.hacer('trepa', { fundido: 0.12 });
    jugador.rob.manos('puno');
    if (altura < 1.4) {
      jugador.rob.tc = 0.22;
    }
    jugador.al.trepa?.();
    return true;
  }
  return false;
}
