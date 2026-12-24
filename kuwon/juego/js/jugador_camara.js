// La camara que sigue a Claude.
import { V3, lim } from './jugador_comun.js';

export function mueveCamara(jugador, dt, fijo) {
  const mirada = jugador.dir(new V3());
  const derecha = new V3(-Math.cos(jugador.yaw), 0, Math.sin(jugador.yaw));
  const apuntando = jugador.apunta && jugador.libre;
  const estado = jugador.estado;
  const alto =
    jugador.vehiculo?.camAlto ??
    (jugador.agachado || estado === 'desliza' || estado === 'rueda'
      ? 1.12
      : estado === 'nada'
        ? 1.05
        : estado === 'sentado'
          ? 1.15
          : estado === 'caido'
            ? 0.7
            : 1.5);
  jugador.alto =
    jugador.alto === undefined ? alto : jugador.alto + (alto - jugador.alto) * (1 - Math.exp(-dt * 7));
  const lejos =
    jugador.vehiculo?.camDist ?? (apuntando ? 1.75 : jugador.dist + lim((jugador.v - 3) * 0.12, 0, 0.5));
  jugador.dr = jugador.dr === undefined ? lejos : jugador.dr + (lejos - jugador.dr) * (1 - Math.exp(-dt * 6));
  // la altura sigue al cuerpo con suavidad: los escalones no sacuden la vista
  jugador.cy =
    jugador.cy === undefined || Math.abs(jugador.cy - jugador.pos.y) > 2.5 || jugador.estrecho
      ? jugador.pos.y
      : jugador.cy + (jugador.pos.y - jugador.cy) * (1 - Math.exp(-dt * 16));
  const centro = new V3(jugador.pos.x, jugador.cy + jugador.alto, jugador.pos.z);
  const lado = jugador.vehiculo ? 0 : apuntando ? 0.48 : 0.32;
  const origen = centro.clone();
  const punto = new V3();
  const pared = q =>
    !jugador.m.libre(q) ||
    (!jugador.m.z && jugador.pos.z > -5.6 && q.z < -5.5 && Math.abs(q.x) < 1.9 && q.y < 3.6);
  for (let s = 0.08; s <= lado; s += 0.08) {
    punto.copy(centro).addScaledVector(derecha, s + 0.1);
    if (pared(punto)) {
      break;
    }
    origen.copy(centro).addScaledVector(derecha, s);
  }
  let golpeLuz = jugador.dr;
  if (!jugador.vehiculo?.camLibre) {
    for (let s = 0.2; s <= jugador.dr; s += 0.09) {
      punto.copy(origen).addScaledVector(mirada, -s);
      if (
        pared(punto) ||
        pared(punto.addScaledVector(derecha, 0.1)) ||
        pared(punto.addScaledVector(derecha, -0.2))
      ) {
        golpeLuz = Math.max(0.42, s - 0.2);
        break;
      }
    }
  }
  jugador.dl =
    jugador.dl === undefined || golpeLuz < jugador.dl
      ? golpeLuz
      : jugador.dl + (golpeLuz - jugador.dl) * (1 - Math.exp(-dt * 4));
  jugador.camP.copy(origen).addScaledVector(mirada, -jugador.dl);
  jugador.mira.copy(origen).addScaledVector(mirada, 4);
  if (jugador.sacude > 0.001) {
    const q = jugador.sinSacudir ? 0 : jugador.sacude;
    jugador.camP.x += (Math.random() - 0.5) * q;
    jugador.camP.y += (Math.random() - 0.5) * q;
    jugador.sacude *= Math.exp(-dt * 9);
  }
  if (!fijo) {
    jugador.cam.position.copy(jugador.camP);
    jugador.cam.lookAt(jugador.mira);
  }
}
