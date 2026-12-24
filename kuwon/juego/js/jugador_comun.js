// Cuentas que comparten los archivos del jugador.
import * as THREE from 'three';

export const V3 = THREE.Vector3;

export const lim = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
