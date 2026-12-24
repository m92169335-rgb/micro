// Azar y medidas que comparten los archivos de los habitantes.
import * as THREE from 'three';

export const TAU = Math.PI * 2;

export const az = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));

export const uno = l => l[Math.floor(Math.random() * l.length)];

export const ang = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));

export const RADIO = {
  titan: 1.9,
  vela: 0.9,
  zancudo: 1.3,
  carguero: 0.7,
  tronco: 0.65,
  odre: 0.7,
  espira: 0.6,
  limpiador: 0.4,
};

export const ANDA = {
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

export const v1 = new THREE.Vector3();

export const esf = new THREE.Sphere();
