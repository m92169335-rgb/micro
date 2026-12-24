// Edificios, arboles y objetos: se dibujan juntos, y de lejos en version ligera.
import * as THREE from 'three';

export function armaPiezas(zona, datos, cab, bin, ini, claves, eco) {
  const largoEco = eco ? new DataView(eco).getUint32(0, true) : 0;
  const cabezaEco = eco ? JSON.parse(new TextDecoder().decode(new Uint8Array(eco, 4, largoEco))) : {};
  zona.ecoV = new THREE.Group();
  zona.ecoS = new THREE.Group();
  zona.ecoS.visible = false;
  zona.grupo.add(zona.ecoV, zona.ecoS);
  zona.eco = [];
  const geo = (c, vid) => {
    const P = c.p.filter(q => q[0].startsWith('vidrio') === vid);
    if (!P.length) {
      return null;
    }
    const nv = P.reduce((a, q) => a + q[2], 0);
    const ni = P.reduce((a, q) => a + q[4], 0);
    const p = new Float32Array(nv * 3);
    const n = new Int8Array(nv * 4);
    const mo = new Float32Array(nv * 2);
    const I = nv < 65536 ? new Uint16Array(ni) : new Uint32Array(ni);
    let v0 = 0;
    let i0 = 0;
    for (const [k, off, cv, oi, ci, sz] of P) {
      const u = new Uint16Array(bin, ini + off, cv * 6);
      const mallasB = new Int8Array(bin, ini + off, cv * 12);
      const id = claves.indexOf(k);
      const ix = sz === 2 ? new Uint16Array(bin, ini + oi, ci) : new Uint32Array(bin, ini + oi, ci);
      for (let i = 0; i < cv; i++) {
        for (let e = 0; e < 3; e++) {
          p[(v0 + i) * 3 + e] = c.min[e] + (u[i * 6 + e] / 65535) * c.ex[e];
          n[(v0 + i) * 4 + e] = mallasB[i * 12 + 8 + e];
        }
        mo[(v0 + i) * 2] = id;
        mo[(v0 + i) * 2 + 1] = u[i * 6 + 3] / 65535;
      }
      for (let i = 0; i < ci; i++) {
        I[i0 + i] = ix[i] + v0;
      }
      v0 += cv;
      i0 += ci;
    }
    const geometria = new THREE.BufferGeometry();
    geometria.setAttribute('position', new THREE.BufferAttribute(p, 3));
    geometria.setAttribute('normal', new THREE.BufferAttribute(n, 4, true));
    geometria.setAttribute('mo', new THREE.BufferAttribute(mo, 2));
    geometria.setIndex(new THREE.BufferAttribute(I, 1));
    geometria.computeBoundingSphere();
    return geometria;
  };
  const matriz = new THREE.Matrix4();
  const posiciones = new THREE.Vector3();
  const giro = new THREE.Quaternion();
  const e = new THREE.Vector3();
  const trozo = datos.trozo || 72;
  for (const [n, L] of Object.entries(datos.inst)) {
    const detalle = [geo(cab[n], false), geo(cab[n], true)];
    const sencilla = cab[n + '~'] ? [geo(cab[n + '~'], false), geo(cab[n + '~'], true)] : null;
    const lej = sencilla?.[0]
      ? [aligeraHojas(zona, sencilla[0], 3, claves), aligeraHojas(zona, sencilla[0], 9, claves)].filter(
          Boolean,
        )
      : [];
    const rad = Math.hypot(...cab[n].ex) / 2;
    const trozos = new Map();
    for (let i = 0; i < L.length; i += 10) {
      const k = rad > trozo ? i : Math.floor(L[i] / trozo) * 1000 + Math.floor(L[i + 2] / trozo);
      if (!trozos.has(k)) {
        trozos.set(k, []);
      }
      trozos.get(k).push(i);
    }
    const ecos = armaLejanos(zona, n, L, sencilla || detalle, lej, cabezaEco[n], eco, 4 + largoEco, rad);
    for (const I of trozos.values()) {
      let mat = null;
      let mx = null;
      const crear = G =>
        G.map((x, vi) => {
          if (!x) {
            return null;
          }
          const malla = new THREE.InstancedMesh(x, vi ? zona.vid : zona.mat, I.length);
          let es = 0;
          I.forEach((i, j) => {
            posiciones.fromArray(L, i);
            giro.fromArray(L, i + 3);
            e.fromArray(L, i + 7);
            es = Math.max(es, e.x, e.y);
            if (!mat) {
              malla.setMatrixAt(j, matriz.compose(posiciones, giro, e));
            }
          });
          if (mat) {
            malla.instanceMatrix = mat;
          } else {
            mat = malla.instanceMatrix;
            mx = es;
          }
          malla.computeBoundingSphere();
          malla.userData.es = es;
          malla.matrixAutoUpdate = false;
          if (vi) {
            malla.renderOrder = 4;
            zona.sueltos.push(malla);
          }
          zona.grupo.add(malla);
          return malla;
        }).filter(Boolean);
      const mallasA = crear(detalle);
      const mallasB = sencilla ? crear(sencilla) : null;
      const escala = mallasA[0].userData.es;
      const niv = [mallasA, ...(mallasB ? [mallasB] : []), ...lej.map(G => crear([G]))];
      mallasA[0].computeBoundingBox();
      const corte = Math.min(320, Math.max(24, rad * escala * 11));
      zona.lotes.push({
        a: mallasA,
        b: mallasB,
        niv,
        tam: rad * escala,
        caja: mallasA[0].boundingBox,
        tri: mallasA.reduce((s, o) => s + (o.geometry.index.count / 3) * I.length, 0),
        v: -1,
        oc: false,
        d: 0,
        s: mallasA[0].boundingSphere,
        lim: [corte, Math.max(corte + 20, 115), 240],
        dc: Math.max(80, rad * escala * (datos.verLejos || 130)),
        E: ecos,
        I,
        lE: Math.max(corte + 40, 270, ecos.er * 620),
      });
    }
  }
}

/** Lo muy lejano: una sola orden de dibujo por tipo de pieza, no una por lote. */
export function armaLejanos(zona, n, lugares, geometrias, lej, eco, bin, ini, rad) {
  const total = lugares.length / 10;
  const matrices = new Float32Array(total * 16);
  const matriz = new THREE.Matrix4();
  const p = new THREE.Vector3();
  const giro = new THREE.Quaternion();
  const e = new THREE.Vector3();
  let escala = 0;
  for (let i = 0; i < total; i++) {
    p.fromArray(lugares, i * 10);
    giro.fromArray(lugares, i * 10 + 3);
    e.fromArray(lugares, i * 10 + 7);
    escala = Math.max(escala, e.x, e.y);
    matriz.compose(p, giro, e).toArray(matrices, i * 16);
  }
  const E = { M: matrices, T: total, v: [], er: eco ? eco[2] : 0.35, sucio: false, n: 0 };
  [0, 1].forEach(k => {
    let g = null;
    let mat = k ? zona.vid : zona.matL;
    if (eco) {
      if (!eco[k][1] || !geometrias[k]) {
        return;
      }
      g = new THREE.BufferGeometry();
      for (const a of ['position', 'normal', 'mo']) {
        g.setAttribute(a, geometrias[k].attributes[a]);
      }
      g.setIndex(new THREE.BufferAttribute(new Uint32Array(bin, ini + eco[k][0], eco[k][1]), 1));
    } else {
      g = k ? geometrias[1] : lej.at(-1) || geometrias[0];
      if (!k) {
        mat = zona.mat;
      }
    }
    if (!g) {
      return;
    }
    const pone = (grupo, a) => {
      const malla = new THREE.InstancedMesh(g, mat, 1);
      malla.instanceMatrix = a;
      malla.count = total;
      malla.frustumCulled = false;
      malla.matrixAutoUpdate = false;
      malla.renderOrder = k ? 4 : 1;
      grupo.add(malla);
      return malla;
    };
    const o = pone(
      zona.ecoV,
      new THREE.InstancedBufferAttribute(new Float32Array(total * 16), 16).setUsage(THREE.DynamicDrawUsage),
    );
    o.count = 0;
    o.visible = false;
    if (k) {
      zona.sueltos.push(o);
    }
    E.v.push(o);
    if (!k && rad * escala >= 1.6) {
      pone(zona.ecoS, new THREE.InstancedBufferAttribute(matrices, 16));
    }
  });
  zona.eco.push(E);
  return E;
}

/** Lo lejano que queda fuera de los lados de la pantalla no entra a la lista. Sirve igual para el reflejo. */
export function miraLejos(zona, cam) {
  const campo = (zona.frL ||= new THREE.Frustum());
  const planos = campo.setFromProjectionMatrix(
    (zona.mtL ||= new THREE.Matrix4()).multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse),
  ).planes;
  for (const l of zona.lotes) {
    if (l.v === -2) {
      const margen = -l.s.radius - 14;
      const centro = l.s.center;
      const visible =
        planos[0].distanceToPoint(centro) > margen && planos[1].distanceToPoint(centro) > margen;
      if (visible !== l.en) {
        l.en = visible;
        l.E.sucio = true;
      }
    }
  }
  juntaLejos(zona);
}

/** Rehace las listas de lo lejano; solo sube a la tarjeta lo que cambio. */
export function juntaLejos(zona) {
  if (!zona.eco.some(E => E.sucio)) {
    return;
  }
  for (const E of zona.eco) {
    if (E.sucio) {
      E.n = 0;
    }
  }
  for (const l of zona.lotes) {
    if (l.v === -2 && l.en && l.E.sucio) {
      for (const i of l.I) {
        const E = l.E;
        const a = (i / 10) * 16;
        for (const o of E.v) {
          o.instanceMatrix.array.set(E.M.subarray(a, a + 16), E.n * 16);
        }
        E.n++;
      }
    }
  }
  for (const E of zona.eco) {
    if (E.sucio) {
      E.sucio = false;
      for (const o of E.v) {
        const a = o.instanceMatrix;
        a.clearUpdateRanges();
        a.addUpdateRange(0, Math.max(16, E.n * 16));
        a.needsUpdate = true;
        o.count = E.n;
        o.visible = E.n > 0;
      }
    }
  }
}

/** Arbol lejano: menos hojas, pero mas grandes. A distancia la copa se ve igual y cuesta una fraccion. */
export function aligeraHojas(zona, geometria, cada, claves) {
  const pos = geometria.attributes.position.array;
  const mat = geometria.attributes.mo.array;
  const nor = geometria.attributes.normal.array;
  const ind = geometria.index.array;
  const tabla = zona.uT.tabA.value;
  const hoja = v => {
    const t = tabla[mat[v * 2]].w;
    return t > 3.5 && t < 4.5;
  };
  let hojas = 0;
  for (let i = 0; i < ind.length; i += 3) {
    if (hoja(ind[i])) {
      hojas++;
    }
  }
  if (hojas < 300) {
    return null;
  }
  const padres = new Map();
  const id = new Uint32Array(pos.length / 3);
  for (let v = 0; v < id.length; v++) {
    const k = `${pos[v * 3].toFixed(3)},${pos[v * 3 + 1].toFixed(3)},${pos[v * 3 + 2].toFixed(3)}`;
    if (!padres.has(k)) {
      padres.set(k, v);
    }
    id[v] = padres.get(k);
  }
  const pad = Uint32Array.from(id, (_, i) => i);
  const raiz = a => {
    while (pad[a] !== a) {
      a = pad[a] = pad[pad[a]];
    }
    return a;
  };
  const arbol = claves.map(k => k.startsWith('corteza') || k.startsWith('hoja'));
  const puro = ind.every(v => arbol[mat[v * 2]]);
  for (let i = 0; i < ind.length; i += 3) {
    if (puro || hoja(ind[i])) {
      const a = raiz(id[ind[i]]);
      for (const b of [ind[i + 1], ind[i + 2]]) {
        pad[raiz(id[b])] = a;
      }
    }
  }
  const cuentas = new Map();
  for (let i = 0; i < ind.length; i += 3) {
    if (hoja(ind[i])) {
      const r = raiz(id[ind[i]]);
      if (!cuentas.has(r)) {
        cuentas.set(r, []);
      }
      cuentas.get(r).push(i);
    }
  }
  if (cuentas.size < 24) {
    return null;
  }
  const p = [];
  const normales = [];
  const materiales = [];
  const indices = [];
  const mete = (v, c, e) => {
    indices.push(p.length / 3);
    for (let a = 0; a < 3; a++) {
      p.push(c ? c[a] + (pos[v * 3 + a] - c[a]) * e : pos[v * 3 + a]);
    }
    normales.push(nor[v * 4], nor[v * 4 + 1], nor[v * 4 + 2], 0);
    materiales.push(mat[v * 2], mat[v * 2 + 1]);
  };
  if (puro) {
    const racimos = new Map();
    for (let i = 0; i < ind.length; i += 3) {
      if (!hoja(ind[i])) {
        const r = raiz(id[ind[i]]);
        let q = racimos.get(r);
        if (!q) {
          racimos.set(r, (q = { t: [], a: 1e9, b: -1e9 }));
        }
        q.t.push(i);
        for (let a = 0; a < 3; a++) {
          const y = pos[ind[i + a] * 3 + 1];
          q.a = Math.min(q.a, y);
          q.b = Math.max(q.b, y);
        }
      }
    }
    [...racimos.values()]
      .sort((a, b) => b.b - b.a - (a.b - a.a))
      .forEach((q, i) => {
        if (i === 0 || (cada < 9 && i % 3 === 0)) {
          for (const t of q.t) {
            for (let a = 0; a < 3; a++) {
              mete(ind[t + a]);
            }
          }
        }
      });
  } else {
    for (let i = 0; i < ind.length; i += 3) {
      if (!hoja(ind[i])) {
        for (let a = 0; a < 3; a++) {
          mete(ind[i + a]);
        }
      }
    }
  }
  let j = 0;
  const e = Math.sqrt(cada) * 0.94;
  for (const T of cuentas.values()) {
    if ((j++ * 7 + 3) % cada) {
      continue;
    }
    const c = [0, 0, 0];
    for (const i of T) {
      for (let a = 0; a < 3; a++) {
        for (let b = 0; b < 3; b++) {
          c[b] += pos[ind[i + a] * 3 + b] / (T.length * 3);
        }
      }
    }
    for (const i of T) {
      for (let a = 0; a < 3; a++) {
        mete(ind[i + a], c, e);
      }
    }
  }
  const o = new THREE.BufferGeometry();
  o.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  o.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(normales), 4, true));
  o.setAttribute('mo', new THREE.Float32BufferAttribute(materiales, 2));
  o.setIndex(indices);
  o.computeBoundingSphere();
  return o;
}
