// Lo que comparten los archivos de las peleas.
import * as THREE from 'three';

export const ang = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));

export const lim = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));

export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

export const az = (a, b) => a + Math.random() * (b - a);
