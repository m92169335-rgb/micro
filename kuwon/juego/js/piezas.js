// Piezas repetidas de la fabrica: cada copia usa la version que su distancia merece y lo que no se ve no se dibuja.
import * as THREE from 'three';

const esfera = new THREE.Sphere();
const reflejada = new THREE.Vector3();
const vistaM = new THREE.Matrix4();
export const FUERA = 9;

/** Versiones ligeras calculadas con herramientas/aligera.mjs: { 'nombre#0': { niveles: [[error en metros, indices], ...] } } */
export async function cargarNiveles(url) {
  const datos = await (await fetch(url)).arrayBuffer();
  const largo = new DataView(datos).getUint32(0, true);
  const lista = JSON.parse(new TextDecoder().decode(new Uint8Array(datos, 4, largo)));
  const base = 4 + largo;
  const salida = {};
  for (const [clave, { ancho, n }] of Object.entries(lista)) {
    const Tipo = ancho === 4 ? Uint32Array : Uint16Array;
    salida[clave] = n.map(([error, inicio, cuantos]) => [error, new Tipo(datos, base + inicio, cuantos)]);
  }
  return salida;
}

/** Todas las versiones de una malla comparten sus vertices: solo cambia la lista de triangulos. */
export function versiones(geometria, niveles = []) {
  const todas = [geometria];
  for (const [, indices] of niveles) {
    const g = new THREE.BufferGeometry();
    for (const [nombre, atributo] of Object.entries(geometria.attributes)) {
      g.setAttribute(nombre, atributo);
    }
    g.setIndex(new THREE.BufferAttribute(indices, 1));
    g.boundingSphere = geometria.boundingSphere;
    todas.push(g);
  }
  return todas;
}

/** Un material de la pieza (una pieza puede tener varios). Se usa casi igual que una InstancedMesh. */
class Parte {
  constructor(pieza, geometrias, material) {
    this.pieza = pieza;
    this.geometrias = geometrias;
    this.userData = {};
    this.color = null;
    this.instanceColor = {
      set needsUpdate(v) {
        pieza.sucia ||= v;
      },
    };
    this.mallas = geometrias.map(g => {
      const malla = new THREE.InstancedMesh(g, material, pieza.cuantas);
      malla.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      malla.frustumCulled = false;
      malla.count = 0;
      malla.visible = false;
      return malla;
    });
  }
  get material() {
    return this.mallas[0].material;
  }
  set material(m) {
    this.mallas.forEach(malla => {
      malla.material = m;
    });
  }
  setColorAt(i, c) {
    if (!this.color) {
      this.color = new Float32Array(this.pieza.cuantas * 3).fill(1);
      for (const malla of this.mallas) {
        malla.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(this.color.length), 3);
        malla.instanceColor.setUsage(THREE.DynamicDrawUsage);
      }
    }
    this.color.set([c.r, c.g, c.b], i * 3);
  }
}

export class Pieza {
  /** matrices: donde va cada copia. errores: cuantos metros se desvia cada version. */
  constructor(nombre, matrices, movil) {
    this.nombre = nombre;
    this.movil = movil;
    this.cuantas = matrices.length;
    this.donde = new Float32Array(this.cuantas * 16);
    this.centros = new Float32Array(this.cuantas * 4);
    this.nivel = new Uint8Array(this.cuantas).fill(255);
    this.partes = [];
    this.errores = [0];
    this.caja = new THREE.Box3();
    this.sucia = true;
    this.origen = matrices;
  }
  parte(geometria, material, niveles = []) {
    geometria.computeBoundingBox();
    geometria.computeBoundingSphere();
    this.caja.union(geometria.boundingBox);
    niveles.forEach(([error], k) => {
      this.errores[k + 1] = Math.max(this.errores[k + 1] || 0, error);
    });
    const parte = new Parte(this, versiones(geometria, niveles), material);
    this.partes.push(parte);
    return parte;
  }
  lista() {
    this.esfera = this.caja.getBoundingSphere(new THREE.Sphere());
    this.origen.forEach((m, i) => this.pon(i, m));
    return this;
  }
  pon(i, matriz) {
    matriz.toArray(this.donde, i * 16);
    esfera.copy(this.esfera).applyMatrix4(matriz);
    this.centros.set([esfera.center.x, esfera.center.y, esfera.center.z, esfera.radius], i * 4);
    this.sucia = true;
  }
  /** Decide la version de cada copia. espejo: altura del piso que refleja. */
  elige(ojo, cono, porPixel, espejo) {
    const { centros, nivel, errores } = this;
    const escala = this.escala ?? 1;
    let cambio = this.sucia;
    for (let i = 0; i < this.cuantas; i++) {
      const c = i * 4;
      esfera.center.set(centros[c], centros[c + 1], centros[c + 2]);
      esfera.radius = centros[c + 3];
      let k = FUERA;
      const distancia = Math.max(0.05, esfera.center.distanceTo(ojo) - esfera.radius);
      if (cono.intersectsSphere(esfera)) {
        k = errores.length - 1;
        while (k > 0 && errores[k] * escala > distancia * porPixel) {
          k--;
        }
      } else {
        reflejada.copy(esfera.center);
        esfera.center.y = 2 * espejo - esfera.center.y;
        if (cono.intersectsSphere(esfera)) {
          k = errores.length - 1; // solo aparece en el reflejo
        }
      }
      if (nivel[i] !== k) {
        nivel[i] = k;
        cambio = true;
      }
    }
    if (cambio) {
      this.reparte();
    }
  }
  /** Todas completas: para calcular sombras fijas. */
  completa() {
    this.nivel.fill(0);
    this.reparte();
    this.nivel.fill(255);
  }
  reparte() {
    this.sucia = false;
    for (const parte of this.partes) {
      const cuenta = parte.mallas.map(() => 0);
      const tope = parte.mallas.length - 1;
      for (let i = 0; i < this.cuantas; i++) {
        if (this.nivel[i] >= FUERA) {
          continue;
        }
        const k = Math.min(tope, this.nivel[i]);
        const malla = parte.mallas[k];
        const j = cuenta[k]++;
        const o = i * 16;
        const destino = malla.instanceMatrix.array;
        for (let q = 0; q < 16; q++) {
          destino[j * 16 + q] = this.donde[o + q];
        }
        if (parte.color) {
          for (let q = 0; q < 3; q++) {
            malla.instanceColor.array[j * 3 + q] = parte.color[i * 3 + q];
          }
        }
      }
      parte.mallas.forEach((malla, k) => {
        malla.count = cuenta[k];
        malla.visible = cuenta[k] > 0;
        if (cuenta[k]) {
          malla.instanceMatrix.clearUpdateRanges();
          malla.instanceMatrix.addUpdateRange(0, cuenta[k] * 16);
          malla.instanceMatrix.needsUpdate = true;
          if (parte.color) {
            malla.instanceColor.needsUpdate = true;
          }
        }
      });
    }
  }
  /** En el reflejo todo va dos versiones mas abajo: se ve borroso y chico. */
  reflejo(si) {
    for (const parte of this.partes) {
      const tope = parte.geometrias.length - 1;
      parte.mallas.forEach((malla, k) => {
        malla.geometry = parte.geometrias[si ? Math.min(tope, k + 2) : k];
      });
    }
  }
}

export class Piezas {
  constructor() {
    this.l = [];
    this.cono = new THREE.Frustum();
  }
  /** Metros que caben en un pixel a un metro de distancia, por el error que se tolera. */
  elige(cam, alto, espejo = 0) {
    vistaM.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    this.cono.setFromProjectionMatrix(vistaM);
    const porPixel = ((2 * Math.tan((cam.fov * Math.PI) / 360)) / Math.max(360, alto)) * 0.9;
    for (const pieza of this.l) {
      pieza.elige(cam.position, this.cono, porPixel, espejo);
    }
  }
  completas() {
    this.l.forEach(pieza => pieza.completa());
  }
  reflejo(si) {
    this.l.forEach(pieza => pieza.reflejo(si));
  }
}
