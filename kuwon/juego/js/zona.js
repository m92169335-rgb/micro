// Carga y dibuja un mundo hecho en Blender: terreno, piezas por copias con dos niveles de detalle, agua, pasto y clima.
import * as THREE from 'three';
import { aire, Cielo } from './cielo.js';
import { Choques } from './choques.js';
import { Tapados } from './tapados.js';
import { comprime } from './comprime.js';
import { hex, uv } from './zona_comun.js';
import { armaSondas, materialUniversal, materialVidrio, texturaManchas } from './zona_materiales.js';
import { armaTerreno } from './zona_suelo.js';
import { armaPiezas, miraLejos } from './zona_piezas.js';
import { armaAgua, armaClima, armaVapor, armaNubes } from './zona_aire.js';
import { armaPasto } from './zona_pasto.js';
import { fisica } from './fisica.js';

const METAL = { bronce: 1, acero_v: 1, tubo: 0.7, viga: 0.5 };

// cuanto se nota el tiempo en paredes y pisos de cada mundo
const DESGASTADO = { celestial: 0.35, oceano: 0.6, nieve: 0.5, prision: 0.7, superficie: 0.85, raices: 1 };
const TIPO = { luz: 1, papel: 1, luzn: 2, vent: 3, hoja: 4, vidrio: 5, agua: 6 };

let texturas = {};
// capas ya cargadas, compartidas entre mundos
export async function capa(base, n) {
  const una = async s => {
    const im = await createImageBitmap(await (await fetch(`${base}tex/${n}_${s}.webp`)).blob());
    const c = new OffscreenCanvas(512, 512);
    const x = c.getContext('2d', { willReadFrequently: true });
    x.imageSmoothingQuality = 'high';
    x.drawImage(im, 0, 0, 512, 512);
    im.close();
    return x.getImageData(0, 0, 512, 512).data;
  };
  return Promise.all([una('c'), una('d')]);
}
/** La capa lista para la tarjeta: comprimida si se puede. Se guarda ligera para el siguiente mundo. */
async function lista(base, n, bc) {
  return (texturas[n] ||= await capa(base, n).then(([c, d]) => {
    if (bc) {
      return [comprime(c, 512, false), comprime(d, 512, true)];
    }
    for (let i = 0; i < d.length; i += 4) {
      d[i + 3] = d[i];
    }
    return [c, d];
  }));
}

export class Zona {
  constructor(r, esc) {
    this.r = r;
    this.esc = esc;
    this.grupo = new THREE.Group();
    esc.add(this.grupo);
    this.lotes = [];
    this.lejos = [];
    this.piso = [];
    this.sueltos = [];
    this.t = 0;
    this.tl = 0;
    this.kl = 1;
    this.kq = 1;
  }
  async cargar(base, id, avance) {
    const ruta = base + 'mundo/' + id;
    const [datos, bin, med] = await Promise.all([
      fetch(ruta + '.json').then(x => x.json()),
      fetch(ruta + '.bin').then(x => x.arrayBuffer()),
      fetch(base + 'mundo/medias.json').then(x => x.json()),
    ]);
    this.z = datos;
    avance(0.3);
    const [alt, luz, eco] = await Promise.all([
      datos.alt ? fetch(ruta + '.alt').then(x => x.arrayBuffer()) : null,
      datos.sondas ? fetch(ruta + '.luz').then(x => x.arrayBuffer()) : null,
      fetch(ruta + '.eco')
        .then(x => (x.ok ? x.arrayBuffer() : null))
        .catch(() => null),
    ]);
    avance(0.5);
    const largo = new DataView(bin).getUint32(0, true);
    const cab = JSON.parse(new TextDecoder().decode(new Uint8Array(bin, 4, largo)));
    armaSondas(this, datos, luz);
    // tabla de materiales de este mundo
    const claves = [];
    const capas = [];
    const mat = k => {
      let i = claves.indexOf(k);
      if (i < 0) {
        i = claves.push(k) - 1;
      }
      return i;
    };
    const capaDe = n => {
      let i = capas.indexOf(n);
      if (i < 0) {
        i = capas.push(n) - 1;
      }
      return i;
    };
    for (const p of Object.values(cab)) {
      p.p.forEach(q => mat(q[0]));
    }
    this.idc = {};
    if (datos.suelo) {
      for (const k of ['base', 'camino', 'cultivo', 'roca', 'orilla', 'cima', 'manchas']) {
        if (datos.suelo[k]) {
          this.idc[k] = capaDe(datos.suelo[k]);
        }
      }
    }
    const tablaA = [];
    const tablaB = [];
    const tablaC = [];
    claves.forEach(k => {
      const p = k.split('|');
      const t = TIPO[p[0]] || 0;
      const n = t === 0 ? p[0] : 'concreto';
      const l = capaDe(med[n] === undefined ? 'concreto' : n);
      let c = new THREE.Color(1, 1, 1);
      let c2 = new THREE.Color(0, 0, 0);
      let x = 0;
      let iv = 0;
      if (t === 0 && p[1]) {
        c = hex(p[1]);
        iv = 1 / med[n];
      }
      if (t === 1 || t === 2) {
        c = hex(p[1]);
        x = +p[2];
      }
      if (t === 3) {
        c = hex(p[2]);
        c2 = hex(p[3]);
        iv = 1 / med.concreto;
        x = { of: 0, viv: 1, cap: 2, lam: 3 }[p[1]] || 0;
      }
      if (t >= 4) {
        c = hex(p[1] || '88a0a0');
      }
      tablaA.push(new THREE.Vector4(c.r, c.g, c.b, t));
      tablaB.push(new THREE.Vector4(l, METAL[p[0]] || 0, iv, x));
      tablaC.push(new THREE.Vector4(c2.r, c2.g, c2.b, p[0] === 'papel' ? 1 : 0));
    });
    const cuantos = Math.max(1, claves.length);
    const comprimida =
      !Zona.crudo &&
      this.r.extensions.has('WEBGL_compressed_texture_s3tc') &&
      this.r.extensions.has('WEBGL_compressed_texture_s3tc_srgb');
    const T = await Promise.all(capas.map(n => lista(base, n, comprimida)));
    const junta = L => {
      const o = new Uint8Array(L.reduce((a, x) => a + x.length, 0));
      let p = 0;
      for (const x of L) {
        o.set(x, p);
        p += x.length;
      }
      return o;
    };
    const arr = (q, s) => {
      const textura = comprimida
        ? new THREE.CompressedArrayTexture(
            T[0][q].map((_, i) => ({ data: junta(T.map(x => x[q][i])), width: 512 >> i, height: 512 >> i })),
            512,
            512,
            T.length,
            q ? THREE.RGBA_S3TC_DXT5_Format : THREE.RGB_S3TC_DXT1_Format,
          )
        : new THREE.DataArrayTexture(junta(T.map(x => x[q])), 512, 512, T.length);
      if (!comprimida) {
        textura.format = THREE.RGBAFormat;
      }
      textura.generateMipmaps = !comprimida;
      textura.minFilter = THREE.LinearMipmapLinearFilter;
      textura.magFilter = THREE.LinearFilter;
      textura.wrapS = textura.wrapT = THREE.MirroredRepeatWrapping;
      textura.anisotropy = 8;
      if (s) {
        textura.colorSpace = THREE.SRGBColorSpace;
      }
      textura.needsUpdate = true;
      return textura;
    };
    this.uT = { tC: uv(arr(0, 1)), tD: uv(arr(1)), tabA: uv(tablaA), tabB: uv(tablaB), tabC: uv(tablaC), uMan: uv(texturaManchas()), uDes: uv(DESGASTADO[datos.id] ?? 0.85) };
    avance(0.75);
    armaTerreno(this, datos, alt);
    this.mat = materialUniversal(this, cuantos, false, capas.indexOf('tela'));
    this.matL = materialUniversal(this, cuantos, true);
    this.vid = materialVidrio(this, cuantos);
    armaPiezas(this, datos, cab, bin, 4 + largo, claves, eco);
    if (datos.agua !== undefined) {
      armaAgua(this, datos);
    }
    for (const [n, F] of Object.entries(datos.solidos)) {
      if (cab[n]) {
        for (const s of F) {
          if (s[4] === 60 || s[4] === 40) {
            s[4] = Math.max(s[4], cab[n].min[1] + cab[n].ex[1]);
          }
        }
      }
    }
    this.choca = new Choques(datos, (x, y) => this.terreno(x, y));
    if (datos.pasto) {
      armaPasto(this, datos.pasto);
    }
    armaClima(this, datos);
    if (datos.vapor) {
      armaVapor(this, datos.vapor);
    }
    if (datos.nubes !== undefined) {
      armaNubes(this, datos.nubes);
    }
    this.cielo = new Cielo(this.r, this.esc, datos);
    this.cielo.poner(datos.hora ?? 9);
    this.cielo.antes = i => this.paraSombra(i);
    this.cielo.despues = () => this.paraVista();
    this.tapados = new Tapados(this.r, this.grupo, this.lotes);
    avance(0.95);
  }

  terreno(x, datos) {
    const celdas = this.z.n || 2;
    const alturas = this.H;
    if (!alturas) {
      return this.z.piso ?? 0;
    }
    const u = Math.min(celdas - 1e-3, Math.max(0, (x / this.z.lado + 0.5) * celdas));
    const v = Math.min(celdas - 1e-3, Math.max(0, (datos / this.z.lado + 0.5) * celdas));
    const i = u | 0;
    const j = v | 0;
    const a = u - i;
    const b = v - j;
    const puntos = celdas + 1;
    return (
      (alturas[j * puntos + i] * (1 - a) + alturas[j * puntos + i + 1] * a) * (1 - b) +
      (alturas[(j + 1) * puntos + i] * (1 - a) + alturas[(j + 1) * puntos + i + 1] * a) * b
    );
  }

  /** Lo lejano que queda fuera de los lados de la pantalla no entra a la lista. Sirve igual para el reflejo. */
  miraLejos(cam) {
    return miraLejos(this, cam);
  }

  densidad(q, det = 1) {
    this.kq = { baja: 0.6, media: 0.85, alta: 1.1 }[q];
    this.kl = det;
    this.tl = 0;
    const k = { baja: 0.3, media: 0.75, alta: 1 }[q] * (0.4 + 0.6 * det);
    if (this.past) {
      for (const h of this.past.children) {
        h.geometry.instanceCount = Math.round(h.userData.n * k);
      }
    }
  }

  // ---------- lo que usa el jugador
  altura(x, z, y) {
    return this.choca.altura(x, z, y);
  }
  enAgua(x, z, y) {
    return this.z.agua !== undefined && this.altura(x, z, y) < this.z.agua - 0.22;
  }
  resolver(punto, r) {
    const antes = this.pa || (this.pa = punto.clone());
    this.choca.resolver(punto, r);
    const mitad = this.z.limite || this.z.lado * 0.47;
    const mitadX = this.z.limiteX || mitad;
    const mitadZ = this.z.limiteZ || mitad;
    punto.x = Math.min(mitadX, Math.max(-mitadX, punto.x));
    punto.z = Math.min(mitadZ, Math.max(-mitadZ, punto.z));
    const malo = (x, z) => {
      const h = this.altura(x, z, punto.y);
      return (
        h < punto.y - 3.2 ||
        (this.z.agua !== undefined && !this.z.nado && h < this.z.agua - 1.05) ||
        h > punto.y + 1.1
      );
    };
    if (antes.distanceTo(punto) < 3 && malo(punto.x, punto.z)) {
      if (!malo(punto.x, antes.z)) {
        punto.z = antes.z;
      } else if (!malo(antes.x, punto.z)) {
        punto.x = antes.x;
      } else {
        punto.x = antes.x;
        punto.z = antes.z;
      }
    }
    antes.copy(punto);
    return punto;
  }
  libre(p) {
    return this.choca.libre(p);
  }
  /** Patadas y golpes mueven lo que este suelto. (Al caminar empuja tu propio cuerpo.) */
  empujar(x, z, dx, dz, fuerza, radio) {
    return this.jugY === undefined || fuerza < 0.9 || radio < 1
      ? 0
      : fisica.empuja(x, this.jugY + 0.5, z, dx, dz, fuerza * 4.2, radio * 0.85);
  }
  /** Solo se calcula el reflejo si hay agua a la vista. */
  aguaVista(cam) {
    if (!this.agua) {
      return false;
    }
    if (!this.tiles) {
      return true;
    }
    if (!this.moj) {
      this.moj = this.tiles.filter(q => {
        q.G[0].computeBoundingBox();
        return q.G[0].boundingBox.min.y + 6 < this.z.agua - 0.1;
      });
    }
    const campo = new THREE.Frustum().setFromProjectionMatrix(
      new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse),
    );
    return this.moj.some(
      q => q.s.center.distanceTo(cam.position) < (this.z.mar ? 1e5 : 700) && campo.intersectsSphere(q.s),
    );
  }
  actualizar(dt, t, cam) {
    this.t = t;
    aire.reloj.value = t;
    const posCam = cam.position;
    this.cielo.domo.position.set(0, 0, 0);
    if (this.pv && this.pv.distanceToSquared(posCam) > 400) {
      this.tl = 0;
    }
    (this.pv ||= posCam.clone()).copy(posCam);
    if ((this.tl -= dt) <= 0) {
      this.tl = 0.18;
      const detalle = this.kl * this.kq;
      const detalleCerca = 0.5 + 0.5 * detalle;
      for (const l of this.lotes) {
        const d = (l.d = Math.max(0, l.s.center.distanceTo(posCam) - l.s.radius));
        const ultimo = l.niv.length - 1;
        let nivel = -1;
        if (d < l.dc * detalleCerca) {
          nivel = 0;
          while (nivel < ultimo && d > l.lim[nivel] * detalle) {
            nivel++;
          }
          if (d > l.lE * detalle) {
            nivel = -2;
          }
        }
        if (nivel !== l.v && (nivel === -2 || l.v === -2)) {
          l.E.sucio = true;
        }
        if (nivel === -2) {
          l.oc = false;
        }
        l.v = nivel;
        for (const N of l.niv) {
          for (const o of N) {
            o.userData.d = d;
          }
        }
      }
      this.paraVista();
      if (this.tiles) {
        for (const q of this.tiles) {
          const d = Math.max(0, q.s.center.distanceTo(posCam) - q.s.radius);
          q.m.geometry = q.G[d < 90 * detalle ? 0 : d < 260 * detalle ? 1 : 2];
          q.m.userData.d = d + 25;
        }
      }
    }
    this.past?.userData.mira(cam);
    const clima = this.cl;
    if (clima.tipo !== 'nada') {
      if ((clima.t -= dt) < 0) {
        clima.t = 50 + Math.random() * 90;
        clima.meta = Math.random() < 0.42 ? 0.4 + Math.random() * 0.6 : 0;
      }
      clima.f += (clima.meta - clima.f) * (1 - Math.exp(-dt * 0.12));
      const fuerza = clima.f < 0.02 ? 0 : clima.f;
      this.gotas.visible = fuerza > 0;
      this.gotas.material.uniforms.f.value = fuerza;
      const llu = clima.tipo === 'lluvia';
      aire.uNube.value =
        this.n0 + (llu || clima.tipo === 'nieve' ? (0.98 - this.n0) * Math.min(1, fuerza * 1.5) : 0);
      aire.uDens.value = this.d0 * (1 + fuerza * (clima.tipo === 'polvo' ? 9 : 3));
      if (llu) {
        const mojado = aire.uMoja;
        mojado.value +=
          ((fuerza > 0.1 ? 1 : this.z.mojado || 0) - mojado.value) *
          (1 - Math.exp(-dt * (fuerza > 0.1 ? 0.12 : 0.02)));
      }
      aire.uViento.value = 1 + fuerza * 1.2;
    }
  }
  /** Que se dibuja en cada pasada: la vista usa el detalle completo; sombras y reflejo, versiones ligeras. */
  #ver(f) {
    for (const l of this.lotes) {
      const nivel = f(l);
      const niveles = l.niv;
      for (let i = 0; i < niveles.length; i++) {
        for (const o of niveles[i]) {
          o.visible = i === nivel;
        }
      }
    }
  }
  paraVista() {
    this.ecoV.visible = true;
    this.ecoS.visible = false;
    this.#ver(l => (l.oc ? -1 : l.v));
  }
  paraSombra(i) {
    this.ecoV.visible = false;
    this.ecoS.visible = i === 2;
    this.#ver(l =>
      i === 2 || l.v < 0 || l.tam < [0, 0.4][i]
        ? -1
        : Math.min(l.niv.length - 1, Math.max(l.v, i ? 2 : l.d > 9 && l.tam > 0.6 ? 1 : 0)),
    );
  }
  paraReflejo() {
    this.#ver(l => (l.v < 0 || l.tam < 0.5 ? -1 : Math.min(l.niv.length - 1, Math.max(l.v, 2))));
  }
  soltar() {
    this.tapados.soltar();
    this.cielo.soltar();
    (this.tiles || []).forEach(t => t.G.forEach(g => g.dispose()));
    this.grupo.traverse(o => {
      if (o.geometry) {
        o.geometry.dispose();
      }
      if (o.isInstancedMesh) {
        o.dispose();
      }
      if (o.material?.dispose) {
        o.material.dispose();
      }
    });
    this.uT.tC.value.dispose();
    this.uT.tD.value.dispose();
    this.tS.dispose();
    this.tAlt.dispose();
    this.tMas?.dispose();
    this.esc.remove(this.grupo);
  }
}
