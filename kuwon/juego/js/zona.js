// Carga y dibuja un mundo hecho en Blender: terreno, piezas por copias con dos niveles de detalle, agua, pasto y clima.
import * as THREE from 'three';
import { iluminar } from './luz.js';
import { aire, GLSL_EXT, Cielo } from './cielo.js';
import { Choques } from './choques.js';
import { reflejo } from './mundo.js';
import { Tapados } from './tapados.js';
import { comprime } from './comprime.js';
const METAL = { bronce: 1, acero_v: 1, tubo: 0.7, viga: 0.5 };
const RUGE = { luz: 0.5, vent: 0.3 };
const hex = h => new THREE.Color('#' + h);
const uv = v => ({ value: v });
const TIPO = { luz: 1, luzn: 2, vent: 3, hoja: 4, vidrio: 5, agua: 6 };
let texturas = {}; // capas ya cargadas, compartidas entre mundos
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
const CABEZA = /* glsl */ `uniform highp sampler2DArray tC,tD; vec3 aplT(vec3 nT, vec3 wT, vec3 a, vec3 b, vec3 c){ return normalize(nT+vec3(0.,a.g-.5,a.r-.5)*2.*wT.x+vec3(b.r-.5,0.,b.g-.5)*2.*wT.y+vec3(c.r-.5,c.g-.5,0.)*2.*wT.z); }
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);} float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}`;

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
    const B = base + 'mundo/' + id;
    const [z, bin, med] = await Promise.all([
      fetch(B + '.json').then(x => x.json()),
      fetch(B + '.bin').then(x => x.arrayBuffer()),
      fetch(base + 'mundo/medias.json').then(x => x.json()),
    ]);
    this.z = z;
    avance(0.3);
    const [alt, luz, eco] = await Promise.all([
      z.alt ? fetch(B + '.alt').then(x => x.arrayBuffer()) : null,
      z.sondas ? fetch(B + '.luz').then(x => x.arrayBuffer()) : null,
      fetch(B + '.eco')
        .then(x => (x.ok ? x.arrayBuffer() : null))
        .catch(() => null),
    ]);
    avance(0.5);
    const L = new DataView(bin).getUint32(0, true);
    const cab = JSON.parse(new TextDecoder().decode(new Uint8Array(bin, 4, L)));
    this.#sondas(z, luz);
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
    const cp = n => {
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
    if (z.suelo) {
      for (const k of ['base', 'camino', 'cultivo', 'roca', 'orilla', 'cima', 'manchas']) {
        if (z.suelo[k]) {
          this.idc[k] = cp(z.suelo[k]);
        }
      }
    }
    const A = [];
    const Bt = [];
    const Ct = [];
    claves.forEach(k => {
      const p = k.split('|');
      const t = TIPO[p[0]] || 0;
      const n = t === 0 ? p[0] : 'concreto';
      const l = cp(med[n] === undefined ? 'concreto' : n);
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
      A.push(new THREE.Vector4(c.r, c.g, c.b, t));
      Bt.push(new THREE.Vector4(l, METAL[p[0]] || 0, iv, x));
      Ct.push(new THREE.Vector4(c2.r, c2.g, c2.b, 0));
    });
    const N = Math.max(1, claves.length);
    const bc =
      !Zona.crudo &&
      this.r.extensions.has('WEBGL_compressed_texture_s3tc') &&
      this.r.extensions.has('WEBGL_compressed_texture_s3tc_srgb');
    const T = await Promise.all(capas.map(n => lista(base, n, bc)));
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
      const t = bc
        ? new THREE.CompressedArrayTexture(
            T[0][q].map((_, i) => ({ data: junta(T.map(x => x[q][i])), width: 512 >> i, height: 512 >> i })),
            512,
            512,
            T.length,
            q ? THREE.RGBA_S3TC_DXT5_Format : THREE.RGB_S3TC_DXT1_Format,
          )
        : new THREE.DataArrayTexture(junta(T.map(x => x[q])), 512, 512, T.length);
      if (!bc) {
        t.format = THREE.RGBAFormat;
      }
      t.generateMipmaps = !bc;
      t.minFilter = THREE.LinearMipmapLinearFilter;
      t.magFilter = THREE.LinearFilter;
      t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping;
      t.anisotropy = 8;
      if (s) {
        t.colorSpace = THREE.SRGBColorSpace;
      }
      t.needsUpdate = true;
      return t;
    };
    this.uT = { tC: uv(arr(0, 1)), tD: uv(arr(1)), tabA: uv(A), tabB: uv(Bt), tabC: uv(Ct) };
    avance(0.75);
    this.#terreno(z, alt);
    this.mat = this.#universal(N);
    this.matL = this.#universal(N, true);
    this.vid = this.#vidrio(N);
    this.#piezas(z, cab, bin, 4 + L, claves, eco);
    if (z.agua !== undefined) {
      this.#agua(z);
    }
    for (const [n, F] of Object.entries(z.solidos)) {
      if (cab[n]) {
        for (const s of F) {
          if (s[4] === 60 || s[4] === 40) {
            s[4] = Math.max(s[4], cab[n].min[1] + cab[n].ex[1]);
          }
        }
      }
    }
    this.choca = new Choques(z, (x, y) => this.terreno(x, y));
    if (z.pasto) {
      this.#pasto(z.pasto);
    }
    this.#clima(z);
    if (z.vapor) {
      this.#vapor(z.vapor);
    }
    if (z.nubes !== undefined) {
      this.#nubes(z.nubes);
    }
    this.cielo = new Cielo(this.r, this.esc, z);
    this.cielo.poner(z.hora ?? 9);
    this.cielo.antes = i => this.paraSombra(i);
    this.cielo.despues = () => this.paraVista();
    this.tapados = new Tapados(this.r, this.grupo, this.lotes);
    avance(0.95);
  }
  #sondas(z, luz) {
    const s = z.sondas || { n: [2, 2, 2], min: [-1, -1, -1], max: [1, 1, 1] };
    const [nx, ny, nz] = s.n;
    let d;
    if (luz) {
      d = new Uint16Array(luz);
    } else {
      d = new Uint16Array(nx * 6 * ny * nz * 4);
      for (let i = 3; i < d.length; i += 4) {
        d[i] = THREE.DataUtils.toHalfFloat(0.9);
      }
    }
    const luzMin = { raices: [0.066, 0.05, 0.038] }[z.id];
    if (luz && luzMin) {
      const F = THREE.DataUtils;
      for (let i = 0; i < d.length; i++) {
        if (i % 4 < 3) {
          d[i] = F.toHalfFloat(Math.hypot(F.fromHalfFloat(d[i]), luzMin[i % 4]));
        }
      }
    }
    if (z.id === 'superficie') {
      for (let i = 3; i < d.length; i += 4) {
        d[i] = THREE.DataUtils.toHalfFloat(Math.max(0.42, THREE.DataUtils.fromHalfFloat(d[i])));
      }
    }
    /* la sombra de la calle recibe algo de cielo rebotado */ const t = new THREE.Data3DTexture(
      d,
      nx * 6,
      ny,
      nz,
    );
    t.format = THREE.RGBAFormat;
    t.type = THREE.HalfFloatType;
    t.minFilter = t.magFilter = THREE.LinearFilter;
    t.unpackAlignment = 1;
    t.needsUpdate = true;
    this.tS = t;
    aire.tSondas.value = t;
    aire.sMin.value.fromArray(s.min);
    aire.sTam.value.fromArray(s.max).sub(aire.sMin.value);
    aire.sN.value.set(nx, ny, nz);
    aire.uSonS.value = z.sondaSuelo ? 1 : 0;
  }
  // ---------- terreno
  #terreno(z, alt) {
    const n = z.n || 2;
    const lado = z.lado;
    aire.uLado.value = lado;
    aire.uN.value = n;
    const w = n + 1;
    if (!alt) {
      this.H = null;
      const t = new THREE.DataTexture(
        new Float32Array(w * w).fill(z.piso ?? 0),
        w,
        w,
        THREE.RedFormat,
        THREE.FloatType,
      );
      t.needsUpdate = true;
      aire.tAlt.value = this.tAlt = t;
      this.tMas = null;
      return;
    }
    const u = new Uint16Array(alt, 0, w * w);
    const H = (this.H = new Float32Array(w * w));
    const [a, b] = z.alt;
    for (let i = 0; i < H.length; i++) {
      H[i] = a + (u[i] / 65535) * (b - a);
    }
    const t = (this.tAlt = new THREE.DataTexture(H, w, w, THREE.RedFormat, THREE.FloatType));
    t.needsUpdate = true;
    aire.tAlt.value = t;
    const M = new Uint8Array(alt.slice(w * w * 2, w * w * 6));
    const tm = (this.tMas = new THREE.DataTexture(M, w, w, THREE.RGBAFormat));
    tm.minFilter = tm.magFilter = THREE.LinearFilter;
    tm.generateMipmaps = true;
    tm.minFilter = THREE.LinearMipmapLinearFilter;
    tm.needsUpdate = true;
    this.matS = this.#matSuelo(z);
    const P = 16;
    const q = n / P;
    const c = lado / n;
    const indices = [1, 2, 4].map(s => {
      const I = [];
      const k = q + 1;
      for (let j = 0; j < q; j += s) {
        for (let i = 0; i < q; i += s) {
          const v = j * k + i;
          I.push(v, v + s * k, v + s, v + s, v + s * k, v + s * k + s);
        }
      }
      const falda = (a, b, o) => {
        I.push(a, o + a, b, b, o + a, o + b);
      };
      const o = k * k;
      for (let i = 0; i < q; i += s) {
        falda(i + s, i, o);
        falda(q * k + i, q * k + i + s, o);
        falda(i * k, (i + s) * k, o);
        falda((i + s) * k + q, i * k + q, o);
      }
      return new THREE.BufferAttribute(new Uint16Array(I), 1);
    });
    this.tiles = [];
    const h = (i, j) => H[Math.min(n, Math.max(0, j)) * w + Math.min(n, Math.max(0, i))];
    for (let y = 0; y < P; y++) {
      for (let x = 0; x < P; x++) {
        const k = q + 1;
        const p = new Float32Array(k * k * 6);
        const no = new Int8Array(k * k * 8);
        for (let j = 0; j < k; j++) {
          for (let i = 0; i < k; i++) {
            const I = x * q + i;
            const J = y * q + j;
            const v = j * k + i;
            for (const o of [0, k * k]) {
              p.set([I * c - lado / 2, h(I, J) - (o ? 6 : 0), J * c - lado / 2], (v + o) * 3);
              const nx = h(I - 1, J) - h(I + 1, J);
              const nz = h(I, J - 1) - h(I, J + 1);
              const l = 127 / Math.hypot(nx, 2 * c, nz);
              no.set([nx * l, 2 * c * l, nz * l, 0], (v + o) * 4);
            }
          }
        }
        const pa = new THREE.BufferAttribute(p, 3);
        const na = new THREE.BufferAttribute(no, 4, true);
        const G = indices.map(ix => {
          const g = new THREE.BufferGeometry();
          g.setAttribute('position', pa);
          g.setAttribute('normal', na);
          g.setIndex(ix);
          g.computeBoundingSphere();
          return g;
        });
        const m = new THREE.Mesh(G[0], this.matS);
        m.matrixAutoUpdate = false;
        this.grupo.add(m);
        this.tiles.push({ m, G, s: G[0].boundingSphere });
      }
    }
    if (z.lejos) {
      const {
        lado: LL,
        n: m,
        alt: [a2, b2],
      } = z.lejos;
      const k = m + 1;
      const u2 = new Uint16Array(alt.slice(w * w * 6));
      const p = new Float32Array(k * k * 3);
      const I = [];
      const cc = LL / m;
      for (let j = 0; j < k; j++) {
        for (let i = 0; i < k; i++) {
          const X = i * cc - LL / 2;
          const Z = j * cc - LL / 2;
          const e = Math.max(Math.abs(X), Math.abs(Z));
          p.set(
            [
              X,
              a2 +
                (u2[j * k + i] / 65535) * (b2 - a2) -
                (e < lado / 2 - 1 ? 60 : e < lado / 2 + cc ? 1.5 : 0),
              Z,
            ],
            (j * k + i) * 3,
          );
        }
      }
      const med = lado / 2 - cc;
      const TR = 10;
      const tz = Array.from({ length: TR * TR }, () => []);
      for (let j = 0; j < m; j++) {
        for (let i = 0; i < m; i++) {
          const I = tz[(((j * TR) / m) | 0) * TR + (((i * TR) / m) | 0)];
          const X = (i + 0.5) * cc - LL / 2;
          const Z = (j + 0.5) * cc - LL / 2;
          if (Math.max(Math.abs(X), Math.abs(Z)) < med - cc) {
            continue;
          }
          const v = j * k + i;
          I.push(v, v + k, v + 1, v + 1, v + k, v + k + 1);
        }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(p, 3));
      g.setIndex(tz.flat());
      g.computeVertexNormals();
      const o = (this.telon = new THREE.Group());
      this.grupo.add(o);
      this.lejos.push(o);
      /* por parcelas: lo que queda a tus espaldas no se dibuja */ for (const ix of tz) {
        if (ix.length) {
          const h = new THREE.BufferGeometry();
          h.setAttribute('position', g.attributes.position);
          h.setAttribute('normal', g.attributes.normal);
          h.setIndex(ix);
          const c = new THREE.Box3();
          const v = new THREE.Vector3();
          for (const i of ix) {
            c.expandByPoint(v.fromArray(p, i * 3));
          }
          h.boundingSphere = c.getBoundingSphere(new THREE.Sphere());
          const t = new THREE.Mesh(h, this.matS);
          t.userData.d = 3000;
          t.matrixAutoUpdate = false;
          o.add(t);
        }
      }
    }
  }
  terreno(x, z) {
    const n = this.z.n || 2;
    const H = this.H;
    if (!H) {
      return this.z.piso ?? 0;
    }
    const u = Math.min(n - 1e-3, Math.max(0, (x / this.z.lado + 0.5) * n));
    const v = Math.min(n - 1e-3, Math.max(0, (z / this.z.lado + 0.5) * n));
    const i = u | 0;
    const j = v | 0;
    const a = u - i;
    const b = v - j;
    const w = n + 1;
    return (
      (H[j * w + i] * (1 - a) + H[j * w + i + 1] * a) * (1 - b) +
      (H[(j + 1) * w + i] * (1 - a) + H[(j + 1) * w + i + 1] * a) * b
    );
  }
  #matSuelo(z) {
    const s = z.suelo;
    const i = this.idc;
    const f = v => (v ?? 0).toFixed(3);
    const m = new THREE.MeshStandardMaterial({ roughness: 1 });
    m.name = 'suelo';
    const col = v => {
      const c = hex(v || 'ffffff');
      return `vec3(${f(c.r)},${f(c.g)},${f(c.b)})`;
    };
    return iluminar(m, {
      glsl: GLSL_EXT,
      base: aire,
      clave: 'suelo' + z.id,
      uniforms: { ...this.uT, tMas: uv(this.tMas) },
      vert: 'varying vec3 vNW;',
      vertFin: 'vNW=normal;',
      frag:
        CABEZA +
        'uniform sampler2D tMas; varying vec3 vNW; vec3 gN; float gR; float rel(vec2 p){ float s=0.,a=1.; for(int i=0;i<4;i++){ s+=a*(1.-abs(vn(p)*2.-1.)); p=mat2(1.6,1.2,-1.2,1.6)*p+3.; a*=.52; } return s; }',
      color: `vec3 nT=normalize(vNW), wT=pow(abs(nT),vec3(5.)); wT/=wT.x+wT.y+wT.z; vec2 mu=vMundo.xz/uLado+.5; float fu=step(max(abs(mu.x-.5),abs(mu.y-.5)),.5), dist=distance(vMundo,cameraPosition), lj=smoothstep(60.,420.,dist); vec4 mk=texture2D(tMas,mu); mk=mix(vec4(0.,0.,0.,1.),mk,fu); float g1=vn(vMundo.xz*.045)+vn(vMundo.xz*.21)*.5-.75, g2=vn(vMundo.xz*.9)-.5; vec2 e=vMundo.xz*.25, e2=vMundo.xz*.043+7.;
        #define CC(l) (texture(tC,vec3(e,float(l))).rgb*mix(1.,.0,lj*.65)+texture(tC,vec3(e2,float(l))).rgb*mix(0.,1.,lj*.65))
        #define DD(l) mix(texture(tD,vec3(e,float(l))).agb,texture(tD,vec3(e2,float(l))).agb,lj*.65)
        vec3 c0=CC(${i.base})*${col(s.tinte)}, d0=DD(${i.base}); ${i.manchas !== undefined ? `{ float q=smoothstep(-.05,.35,g1+g2*.25); c0=mix(c0,CC(${i.manchas})*${col(s.tinteM)}*${(s.claro || 1).toFixed(2)},q); d0=mix(d0,DD(${i.manchas}),q); }` : ''}
        c0*=1.+g1*.34+g2*.16; vec3 hN=aplT(vec3(0.,1.,0.),vec3(0.,1.,0.),vec3(.5),d0,vec3(.5)); float r0=d0.b;
        ${i.orilla !== undefined ? `{ float q=smoothstep(uAgua+2.6+g2,uAgua+.7+g2*.6,vMundo.y); vec3 d=DD(${i.orilla}); c0=mix(c0,CC(${i.orilla}),q); r0=mix(r0,mix(d.b,.35,smoothstep(uAgua+.9,uAgua+.3,vMundo.y)),q); c0*=mix(1.,.55,smoothstep(uAgua+.7,uAgua+.15,vMundo.y)); }` : ''}
        ${i.camino !== undefined ? `{ float q=smoothstep(.3,.62,mk.r+g2*.35); vec3 d=DD(${i.camino}); c0=mix(c0,CC(${i.camino})*${col(s.tinteC)}*${(s.claro || 1).toFixed(2)}*(1.+g2*.2),q); hN=mix(hN,aplT(vec3(0.,1.,0.),vec3(0.,1.,0.),vec3(.5),d,vec3(.5)),q); r0=mix(r0,d.b,q); }` : ''}
        ${i.cultivo !== undefined ? `{ float q=smoothstep(.35,.6,mk.g+g2*.2), su=sin(vMundo.x*3.307+1.6); vec3 d=DD(${i.cultivo}); c0=mix(c0,CC(${i.cultivo})*(.72+.25*su),q); hN=mix(hN,normalize(vec3(-cos(vMundo.x*3.307+1.6)*.45,1.,0.)+d.xzy*.4-.2),q); }` : ''}
        gN=normalize(vec3(nT.x+hN.x*nT.y,nT.y*max(hN.y,.2),nT.z+hN.z*nT.y)); { float pe=1.-nT.y, q=smoothstep(${f((s.pend ?? 0.24) - 0.07)},${f((s.pend ?? 0.24) + 0.07)},pe+g2*.09+g1*.05); vec3 pr=vMundo*${f(0.25 / (s.escR ?? 2))}; float R=float(${i.roca}); { pr=mix(pr,pr*.2,step(.5,lj)); } vec3 px=pr, pz=pr; ${s.bandas ? 'px.z=pz.x=(pr.x+pr.z)*.62;' : ''} vec3 cr=texture(tC,vec3(px.zy,R)).rgb*wT.x+texture(tC,vec3(pr.xz,R)).rgb*wT.y+texture(tC,vec3(pz.xy,R)).rgb*wT.z, a=texture(tD,vec3(px.zy,R)).agb, b=texture(tD,vec3(pr.xz,R)).agb, c=texture(tD,vec3(pz.xy,R)).agb; vec3 pq=vMundo*.021; ${s.bandas ? 'pq.x=pq.z=(vMundo.x+vMundo.z)*.013;' : ''} cr*=.55+.9*texture(tD,vec3(pq.zy,R)).b*wT.x+.9*texture(tD,vec3(pq.xy,R)).b*wT.z+.6*wT.y; ${s.bandas ? `{ float bd=vn(vec2(vMundo.y*.42+g1*1.2,3.))*.6+vn(vec2(vMundo.y*1.9,9.))*.4; cr*=mix(${col(s.bandas[0])},${col(s.bandas[1])},smoothstep(.3,.7,bd))*1.5; }` : `cr*=${col(s.tinteR)};`} c0=mix(c0,cr,q); vec3 nr=aplT(nT,wT,a,b,c); { float am=smoothstep(25.,160.,dist)*(1.-.5*smoothstep(1500.,4000.,dist)); vec2 pp=vMundo.xz*.022+vMundo.y*vec2(.013,.009); float e=.12, r0_=rel(pp), rx=rel(pp+vec2(e,0.))-r0_, rz=rel(pp+vec2(0.,e))-r0_; nr=normalize(nr-vec3(rx,0.,rz)*am*2.4); cr*=mix(1.,.62+.42*r0_*.8,am); } gN=normalize(mix(gN,nr,q)); r0=mix(r0,a.b*wT.x+b.b*wT.y+c.b*wT.z,q); }
        ${i.cima !== undefined ? `{ float q=smoothstep(-18.,22.,vMundo.y-(${f(s.nieve ?? 1e4)})+g1*46.)*smoothstep(${f(s.faldas ?? 0.6)},${f((s.faldas ?? 0.6) + 0.16)},nT.y+g2*.1); c0=mix(c0,CC(${i.cima}),q); r0=mix(r0,.55,q); gN=normalize(mix(gN,nT,q*.7)); }` : ''}
        ${s.losa ? `{ vec2 lo=vMundo.xz/${f(s.losa)}; lo.x+=.5*mod(floor(lo.y),2.); vec2 lf=abs(fract(lo)-.5), lw=fwidth(lo)+.012; float jl=max(smoothstep(.5-lw.x,.5,lf.x),smoothstep(.5-lw.y,.5,lf.y))*(1.-smoothstep(.15,.5,max(lw.x,lw.y))); c0*=(1.-.45*jl)*(.86+.28*h1(floor(lo))); }` : ''}
        float mo=uMoja*smoothstep(.5,.9,nT.y); c0*=1.-mo*.38; gR=mix(r0,r0*.45,mo); diffuseColor.rgb=c0; uOcl=mix(1.,mk.a,.85);`,
      normal: 'normal=normalize((viewMatrix*vec4(gN,0.)).xyz);',
      rug: 'float roughnessFactor=clamp(gR,.13,1.);',
      brillo: `totalEmissiveRadiance+=diffuseColor.rgb*cHor*uAbierto*${(z.suelo?.bandas ? 0.3 : 0.03).toFixed(3)};`,
    });
  }
  // ---------- piezas
  #universal(N, lejos = false) {
    const m = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide });
    m.name = 'universal';
    // de lejos: cara plana y una sola muestra de textura en vez de siete
    const L = s =>
      !lejos
        ? s
        : s
            .replace(
              'vec3 nT=normalize(vNW+vec3(1e-4,2e-4,0.)); if(!gl_FrontFacing) nT=-nT;',
              'vec3 nT=normalize(cross(dFdx(vMundo),dFdy(vMundo))+vec3(1e-9)); if(dot(nT,cameraPosition-vMundo)<0.) nT=-nT;',
            )
            .replace(
              /vec3 a=texture\(tD,vec3\(p\.zy[^;]*; c=texture[^;]*;/,
              'vec3 aN=abs(nT); vec2 pu=aN.y>max(aN.x,aN.z)?p.xz:aN.x>aN.z?p.zy:p.xy; vec3 a=texture(tD,vec3(pu,Bt.x)).agb,b=a,d=a; c=texture(tC,vec3(pu,Bt.x)).rgb;',
            )
            .replace('gN=aplT(nT,wT,a,b,d);', '');
    return iluminar(m, {
      glsl: GLSL_EXT,
      base: aire,
      clave: (lejos ? 'uniL' : 'uni') + N,
      uniforms: this.uT,
      vert: `attribute vec2 mo; varying vec3 vNW; flat varying int vMa; uniform vec4 tabA[${N}]; uniform float uViento;\n`,
      vertAntes: `vMa=int(mo.x+.5); vec3 wind=vec3(0.); if(tabA[vMa].w>3.5&&tabA[vMa].w<4.5){ vec4 q=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nq=instanceMatrix*q;\n#endif\n float t=reloj*1.6; wind=vec3(sin(t+q.x*.35+q.z*.2)+.4*sin(t*2.7+q.y*1.9+q.x*2.),.25*sin(t*3.1+q.x*3.+q.z*2.),cos(t*.83+q.z*.4)*.6)*.045*uViento*min(1.,position.y*.3); }`,
      vertFin:
        'vOcl=mo.y; { vec3 q=objectNormal;\n#ifdef USE_INSTANCING\nmat3 im=mat3(instanceMatrix); q/=vec3(dot(im[0],im[0]),dot(im[1],im[1]),dot(im[2],im[2])); q=im*q;\n#endif\nvNW=normalize(q); } vMundo+=wind; gl_Position=projectionMatrix*viewMatrix*vec4(vMundo,1.);',
      frag:
        CABEZA +
        `uniform float reloj; flat varying int vMa; varying vec3 vNW; uniform vec4 tabA[${N}],tabB[${N}],tabC[${N}]; vec3 gN,gE; float gR,gM;
      // fachadas: ventanas con cuarto adentro, encendidas segun la hora
      void fachada(vec3 p, vec3 n, float tipo, vec3 lu, inout vec3 c, inout vec3 N){ if(abs(n.y)>.6) return; bool ex=abs(n.x)>abs(n.z); vec2 q=vec2(ex?p.z:p.x,p.y); vec2 t=tipo<.5?vec2(1.5,3.6):tipo<1.5?vec2(2.6,3.2):tipo<2.5?vec2(2.1,2.1):vec2(.8,7.2); vec2 id=floor(q/t), f=fract(q/t); id+=ex?vec2(n.x>0.?31.:67.,0.):vec2(n.z>0.?113.:151.,0.); float h=h1(id), h3=h1(id*1.7+3.); vec2 a=tipo<.5?vec2(.05,.16):tipo<1.5?vec2(.14+.12*h,.22):tipo<2.5?vec2(.13):vec2(.16,.05), b=1.-a; if(tipo>.5&&tipo<1.5&&h3>.8) b.x=.62; vec2 fw=fwidth(q/t)*.8+.004; float w; if(tipo>1.5&&tipo<2.5){ vec2 k=abs(f-.5)-.22; w=1.-smoothstep(.16,.16+fw.x,length(max(k,0.))); } else { vec2 s=smoothstep(a-fw,a+fw,f)*(1.-smoothstep(b-fw,b+fw,f)); w=s.x*s.y; }
        float lj=smoothstep(.22,.6,max(fw.x,fw.y)); w=mix(w,(b.x-a.x)*(b.y-a.y),lj); vec3 vd=normalize(p-cameraPosition); vec2 vt=vec2(ex?vd.z:vd.x,vd.y)/max(abs(ex?vd.x:vd.z),.2); vec2 r=(f-.5)+vt*vec2(.55,.32)*(.5+.5*h3); float fondo=smoothstep(.75,.2,max(abs(r.x),abs(r.y))); float piso=h1(vec2(id.y,3.)); float um=mix(.93,.42,uNoche); float on=mix(step(um-.18*step(.8,piso),h),1.-um,lj); fondo=mix(fondo,.6,lj); vec3 li=mix(lu,lu*vec3(.7,.9,1.25),step(.8,h3))*(.35+.9*fondo)*mix(.5+.8*fract(h*37.),.9,lj); 
        if(tipo>.5&&tipo<1.5){ c*=mix(.82+.36*h3,1.,lj); if(f.y<a.y&&h3>.35) c*=mix(.55,1.,lj); } vec3 vidrio=vec3(.012,.016,.02)+lu*.02*fondo; c=mix(c,vidrio,w*(1.-lj*.35)); gR=mix(gR,.09,w*(1.-lj*.5)); gE+=li*on*w*mix(.30,1.05,uNoche); if(w<.5) N=normalize(N+(ex?vec3(0.,0.,1.):vec3(1.,0.,0.))*(smoothstep(a.x,a.x-.05,f.x)-smoothstep(b.x,b.x+.05,f.x))*.0); }`,
      color:
        L(`vec3 nT=normalize(vNW+vec3(1e-4,2e-4,0.)); if(!gl_FrontFacing) nT=-nT; vec4 A=tabA[vMa],Bt=tabB[vMa]; gE=vec3(0.); gN=nT; gR=.6; gM=Bt.y; float so=sqrt(clamp(vOcl,0.,1.)); uOcl=mix(.22,1.,so); vec3 c;
        if(A.w<.5||(A.w>2.5&&A.w<3.5)){ vec3 wT=pow(abs(nT),vec3(6.)); wT/=wT.x+wT.y+wT.z; vec3 p=vMundo*.25; vec3 a=texture(tD,vec3(p.zy,Bt.x)).agb,b=texture(tD,vec3(p.xz,Bt.x)).agb,d=texture(tD,vec3(p.xy,Bt.x)).agb; c=texture(tC,vec3(p.zy,Bt.x)).rgb*wT.x+texture(tC,vec3(p.xz,Bt.x)).rgb*wT.y+texture(tC,vec3(p.xy,Bt.x)).rgb*wT.z; if(Bt.z>0.){ float l=dot(c,vec3(.2126,.7152,.0722))*Bt.z; c=A.rgb*mix(l,1.,.25); } gR=a.b*wT.x+b.b*wT.y+d.b*wT.z; gN=aplT(nT,wT,a,b,d); c*=mix(.8,1.18,texture(tD,vec3(vMundo.xz*.031+vMundo.y*.047,Bt.x)).b);
          c*=1.-.35*smoothstep(1.6,0.,vMundo.y-suelo(vMundo.xz))*step(0.,vMundo.y-suelo(vMundo.xz)+.6)*uAbierto; if(A.w>2.5) fachada(vMundo,nT,Bt.w,tabC[vMa].rgb,c,gN); }
        else if(A.w<1.5){ c=vec3(0.); gE=A.rgb*Bt.w*mix(.55,1.,uNoche); } else if(A.w>5.5){ float u=(abs(nT.x)>abs(nT.z)?vMundo.z:vMundo.x); float s=vn(vec2(u*3.1,vMundo.y*.35+reloj*2.6))*.6+vn(vec2(u*9.,vMundo.y*.9+reloj*5.))*.4; if(nT.y>.6){ s=vn(vMundo.xz*1.1+reloj*.5)*.6+vn(vMundo.xz*2.9-reloj*.7)*.4; c=A.rgb*(.8+.4*s); } else c=mix(A.rgb,vec3(.86,.93,.95),smoothstep(.42,.8,s)); gR=.18; gN=normalize(nT+vec3(s-.5,0.,s-.5)*.6); }
        else if(A.w<2.5){ c=A.rgb*.35; gE=A.rgb*Bt.w*mix(.03,1.,uNoche); }
        else { c=A.rgb*(.72+.5*h1(floor(vMundo.xz*1.3)+floor(vMundo.y*1.7))); gR=.62; if(dot(gN,cameraPosition-vMundo)<0.) c*=.9; float tr=pow(max(dot(normalize(vMundo-cameraPosition),-dSol),0.),3.); gE=A.rgb*cSol*tr*.045*uAbierto; }
        c*=mix(.6,1.,so); float mo=uMoja*smoothstep(.55,.9,nT.y); c*=1.-mo*.3; gR=mix(gR,.12,mo*.8); diffuseColor.rgb=c; if(vMundo.y<uAbre&&gE.r>gE.b*3.) gE=vec3(1.,.72,.42)*gE.r*.9; if(vMundo.y<uAbre&&length(vMundo.xz)>44.15) gE+=c*vec3(1.,.60,.28)*.55; gE*=hayLuz(vMundo); gE+=vec3(1.,.62,.30)*7.*smoothstep(1.6,0.,abs(vMundo.y-uAbre));`),
      normal: 'normal=normalize((viewMatrix*vec4(gN,0.)).xyz);',
      rug: 'float roughnessFactor=clamp(gR,.13,1.);',
      met: 'float metalnessFactor=gM;',
      brillo: `totalEmissiveRadiance+=gE+diffuseColor.rgb*cHor*uAbierto*${(this.z.suelo?.bandas ? 0.3 : 0.03).toFixed(3)};`,
    });
  }
  #vidrio(N) {
    const m = new THREE.MeshStandardMaterial({
      roughness: 0.05,
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    m.name = 'vidrio';
    return iluminar(m, {
      glsl: GLSL_EXT,
      base: aire,
      clave: 'vid' + N,
      uniforms: this.uT,
      vert: 'attribute vec2 mo; flat varying int vMa;\n',
      vertFin: 'vMa=int(mo.x+.5);',
      frag: `flat varying int vMa; uniform vec4 tabA[${N}];`,
      color:
        'diffuseColor.rgb=tabA[vMa].rgb*.6; { vec3 vv=normalize(cameraPosition-vMundo); float fr=1.-abs(dot(vv,normalize(cross(dFdx(vMundo),dFdy(vMundo))))); diffuseColor.a=mix(.16,.82,fr*fr)*mix(.25,1.,hayLuz(vMundo))*step(uAbre,vMundo.y); }',
    });
  }
  #piezas(z, cab, bin, ini, claves, eco) {
    const nE = eco ? new DataView(eco).getUint32(0, true) : 0;
    const cE = eco ? JSON.parse(new TextDecoder().decode(new Uint8Array(eco, 4, nE))) : {};
    this.ecoV = new THREE.Group();
    this.ecoS = new THREE.Group();
    this.ecoS.visible = false;
    this.grupo.add(this.ecoV, this.ecoS);
    this.eco = [];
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
        const b = new Int8Array(bin, ini + off, cv * 12);
        const id = claves.indexOf(k);
        const ix = sz === 2 ? new Uint16Array(bin, ini + oi, ci) : new Uint32Array(bin, ini + oi, ci);
        for (let i = 0; i < cv; i++) {
          for (let e = 0; e < 3; e++) {
            p[(v0 + i) * 3 + e] = c.min[e] + (u[i * 6 + e] / 65535) * c.ex[e];
            n[(v0 + i) * 4 + e] = b[i * 12 + 8 + e];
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
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(p, 3));
      g.setAttribute('normal', new THREE.BufferAttribute(n, 4, true));
      g.setAttribute('mo', new THREE.BufferAttribute(mo, 2));
      g.setIndex(new THREE.BufferAttribute(I, 1));
      g.computeBoundingSphere();
      return g;
    };
    const m = new THREE.Matrix4();
    const p = new THREE.Vector3();
    const q = new THREE.Quaternion();
    const e = new THREE.Vector3();
    const CH = z.trozo || 72;
    for (const [n, L] of Object.entries(z.inst)) {
      const hi = [geo(cab[n], false), geo(cab[n], true)];
      const lo = cab[n + '~'] ? [geo(cab[n + '~'], false), geo(cab[n + '~'], true)] : null;
      const lej = lo?.[0] ? [this.#poda(lo[0], 3, claves), this.#poda(lo[0], 9, claves)].filter(Boolean) : [];
      const rad = Math.hypot(...cab[n].ex) / 2;
      const g = new Map();
      for (let i = 0; i < L.length; i += 10) {
        const k = rad > CH ? i : Math.floor(L[i] / CH) * 1000 + Math.floor(L[i + 2] / CH);
        if (!g.has(k)) {
          g.set(k, []);
        }
        g.get(k).push(i);
      }
      const E = this.#ligero(n, L, lo || hi, lej, cE[n], eco, 4 + nE, rad);
      for (const I of g.values()) {
        let mat = null;
        let mx = null;
        const crear = G =>
          G.map((x, vi) => {
            if (!x) {
              return null;
            }
            const im = new THREE.InstancedMesh(x, vi ? this.vid : this.mat, I.length);
            let es = 0;
            I.forEach((i, j) => {
              p.fromArray(L, i);
              q.fromArray(L, i + 3);
              e.fromArray(L, i + 7);
              es = Math.max(es, e.x, e.y);
              if (!mat) {
                im.setMatrixAt(j, m.compose(p, q, e));
              }
            });
            if (mat) {
              im.instanceMatrix = mat;
            } else {
              mat = im.instanceMatrix;
              mx = es;
            }
            im.computeBoundingSphere();
            im.userData.es = es;
            im.matrixAutoUpdate = false;
            if (vi) {
              im.renderOrder = 4;
              this.sueltos.push(im);
            }
            this.grupo.add(im);
            return im;
          }).filter(Boolean);
        const a = crear(hi);
        const b = lo ? crear(lo) : null;
        const es = a[0].userData.es;
        const niv = [a, ...(b ? [b] : []), ...lej.map(G => crear([G]))];
        a[0].computeBoundingBox();
        const dh = Math.min(320, Math.max(24, rad * es * 11));
        this.lotes.push({
          a,
          b,
          niv,
          tam: rad * es,
          caja: a[0].boundingBox,
          tri: a.reduce((s, o) => s + (o.geometry.index.count / 3) * I.length, 0),
          v: -1,
          oc: false,
          d: 0,
          s: a[0].boundingSphere,
          lim: [dh, Math.max(dh + 20, 115), 240],
          dc: Math.max(80, rad * es * (z.verLejos || 130)),
          E,
          I,
          lE: Math.max(dh + 40, 270, E.er * 620),
        });
      }
    }
  }
  /** Lo muy lejano: una sola orden de dibujo por tipo de pieza, no una por lote. */
  #ligero(n, L, G, lej, c, bin, ini, rad) {
    const T = L.length / 10;
    const M = new Float32Array(T * 16);
    const m = new THREE.Matrix4();
    const p = new THREE.Vector3();
    const q = new THREE.Quaternion();
    const e = new THREE.Vector3();
    let es = 0;
    for (let i = 0; i < T; i++) {
      p.fromArray(L, i * 10);
      q.fromArray(L, i * 10 + 3);
      e.fromArray(L, i * 10 + 7);
      es = Math.max(es, e.x, e.y);
      m.compose(p, q, e).toArray(M, i * 16);
    }
    const E = { M, T, v: [], er: c ? c[2] : 0.35, sucio: false, n: 0 };
    [0, 1].forEach(k => {
      let g = null;
      let mat = k ? this.vid : this.matL;
      if (c) {
        if (!c[k][1] || !G[k]) {
          return;
        }
        g = new THREE.BufferGeometry();
        for (const a of ['position', 'normal', 'mo']) {
          g.setAttribute(a, G[k].attributes[a]);
        }
        g.setIndex(new THREE.BufferAttribute(new Uint32Array(bin, ini + c[k][0], c[k][1]), 1));
      } else {
        g = k ? G[1] : lej.at(-1) || G[0];
        if (!k) {
          mat = this.mat;
        }
      }
      if (!g) {
        return;
      }
      const pone = (grupo, a) => {
        const o = new THREE.InstancedMesh(g, mat, 1);
        o.instanceMatrix = a;
        o.count = T;
        o.frustumCulled = false;
        o.matrixAutoUpdate = false;
        o.renderOrder = k ? 4 : 1;
        grupo.add(o);
        return o;
      };
      const o = pone(
        this.ecoV,
        new THREE.InstancedBufferAttribute(new Float32Array(T * 16), 16).setUsage(THREE.DynamicDrawUsage),
      );
      o.count = 0;
      o.visible = false;
      if (k) {
        this.sueltos.push(o);
      }
      E.v.push(o);
      if (!k && rad * es >= 1.6) {
        pone(this.ecoS, new THREE.InstancedBufferAttribute(M, 16));
      }
    });
    this.eco.push(E);
    return E;
  }
  /** Lo lejano que queda fuera de los lados de la pantalla no entra a la lista. Sirve igual para el reflejo. */
  miraLejos(cam) {
    const F = (this.frL ||= new THREE.Frustum());
    const P = F.setFromProjectionMatrix(
      (this.mtL ||= new THREE.Matrix4()).multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse),
    ).planes;
    for (const l of this.lotes) {
      if (l.v === -2) {
        const r = -l.s.radius - 14;
        const c = l.s.center;
        const y = P[0].distanceToPoint(c) > r && P[1].distanceToPoint(c) > r;
        if (y !== l.en) {
          l.en = y;
          l.E.sucio = true;
        }
      }
    }
    this.#juntaLejos();
  }
  /** Rehace las listas de lo lejano; solo sube a la tarjeta lo que cambio. */
  #juntaLejos() {
    if (!this.eco.some(E => E.sucio)) {
      return;
    }
    for (const E of this.eco) {
      if (E.sucio) {
        E.n = 0;
      }
    }
    for (const l of this.lotes) {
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
    for (const E of this.eco) {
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
  // ---------- agua
  #agua(z) {
    aire.uAgua.value = z.agua;
    const g = new THREE.PlaneGeometry(z.mar || (z.lejos?.lado ?? z.lado), z.mar || (z.lejos?.lado ?? z.lado));
    g.rotateX(-Math.PI / 2);
    const w = z.aguaColor || ['0b3a40', '2f8f8a'];
    const c = i => {
      const k = hex(w[i]);
      return `vec3(${k.r.toFixed(4)},${k.g.toFixed(4)},${k.b.toFixed(4)})`;
    };
    const ol = (z.olas ?? 1).toFixed(2);
    const m = iluminar(
      Object.assign(new THREE.MeshStandardMaterial({ roughness: 0.06, transparent: true }), { name: 'agua' }),
      {
        glsl: GLSL_EXT,
        base: aire,
        clave: 'mar' + z.id,
        uniforms: reflejo,
        frag: 'uniform sampler2D tRef;uniform mat4 mRef;uniform float uHay,reloj; float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);} float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);} float on(vec2 p){float t=reloj; return vn(p*.23+vec2(t*.22,t*.1))*1.6+vn(p*.71-vec2(t*.35,-t*.2))*.62+vn(p*1.9+vec2(t*.6,t*.4))*.20+vn(p*5.1-t*.9)*.06;} vec3 wN; float gA;',
        color: `float hs=suelo(vMundo.xz); float fu=step(max(abs(vMundo.x),abs(vMundo.z)),uLado*.5); float pr=mix(30.,max(uAgua-hs,0.),fu); float dd=distance(vMundo,cameraPosition); vec2 q=vMundo.xz; float e=.06+dd*.004; float h=on(q); float at=${ol}/(1.+dd*.012); wN=normalize(vec3((h-on(q+vec2(e,0.)))/e*.42*at,1.,(h-on(q+vec2(0.,e)))/e*.42*at)); diffuseColor.rgb=mix(${c(1)},${c(0)},1.-exp(-pr*.55)); float es=smoothstep(.55,.0,pr+.22*sin(reloj*.9+vn(q*.4)*7.)-.12)*smoothstep(.25,.75,vn(q*3.+reloj*.3)+.25)*fu; ${z.olas > 1.5 ? 'es=max(es,smoothstep(1.62,2.0,h)*.55*smoothstep(700.,40.,dd));' : ''} diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.85),es); diffuseColor.a=mix(clamp(1.-exp(-pr*1.5),.0,.97),1.,max(es,smoothstep(20.,200.,dd)*step(.05,pr)));`,
        normal: 'normal=normalize((viewMatrix*vec4(wN,0.)).xyz);',
        reflejo:
          '{ vec4 qR=mRef*vec4(vMundo,1.); iblRadiance=mix(iblRadiance,textureLod(tRef,qR.xy/qR.w+wN.xz*.16,.4).rgb,uHay); kEsp=1.; }',
      },
    );
    const o = new THREE.Mesh(g, m);
    o.position.y = z.agua;
    o.frustumCulled = false;
    o.renderOrder = 2;
    this.grupo.add(o);
    this.agua = o;
    this.piso.push(o);
  }
  // ---------- pasto vivo alrededor del jugador
  #pasto(p) {
    const T = 76;
    const n = (this.nPasto = p.n || 42000);
    const g = new THREE.InstancedBufferGeometry();
    const V = [];
    const hoj = 5;
    for (let k = 0; k < hoj; k++) {
      const a = (k / hoj) * 6.283 + 0.4;
      const r = 0.04 + (0.13 * ((k * 7) % 5)) / 5;
      const cx = Math.cos(a * 1.7) * r;
      const cz = Math.sin(a * 1.7) * r;
      const w = 0.013;
      const dx = Math.cos(a) * w;
      const dz = Math.sin(a) * w;
      const L = 0.7 + (0.3 * ((k * 3) % 5)) / 5;
      const q = [
        [-1, 0],
        [1, 0],
        [-0.8, 0.5],
        [0.8, 0.5],
        [0, 1],
      ].map(([s, h]) => [
        cx + dx * s + Math.sin(a) * h * h * 0.22,
        h * L,
        cz + dz * s - Math.cos(a) * h * h * 0.22,
      ]);
      for (const i of [0, 1, 2, 2, 1, 3, 2, 3, 4]) {
        V.push(...q[i]);
      }
    }
    g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3));
    g.setAttribute(
      'normal',
      new THREE.Float32BufferAttribute(
        V.map((_, i) => (i % 3 === 1 ? 1 : 0)),
        3,
      ),
    );
    {
      const M = new Map();
      const P = [];
      const N = [];
      const I = [];
      for (let i = 0; i < V.length; i += 3) {
        const k = V.slice(i, i + 3).join();
        let j = M.get(k);
        if (j === undefined) {
          j = P.length / 3;
          M.set(k, j);
          P.push(V[i], V[i + 1], V[i + 2]);
          N.push(0, 1, 0);
        }
        I.push(j);
      }
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
      g.setIndex(I);
    }
    const s = new Float32Array(n * 4);
    let x = 7;
    const rn = () => (x = (x * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < n; i++) {
      s.set([(rn() - 0.5) * T, (rn() - 0.5) * T, rn(), rn()], i * 4);
    }
    const CE = 6;
    const lc = T / CE;
    const celdas = Array.from({ length: CE * CE }, () => []);
    for (let i = 0; i < n; i++) {
      celdas[
        Math.min(CE - 1, Math.floor((s[i * 4] + T / 2) / lc)) * CE +
          Math.min(CE - 1, Math.floor((s[i * 4 + 1] + T / 2) / lc))
      ].push(s[i * 4], s[i * 4 + 1], s[i * 4 + 2], s[i * 4 + 3]);
    }
    const c = k => {
      const q = hex(p[k]);
      return `vec3(${q.r.toFixed(3)},${q.g.toFixed(3)},${q.b.toFixed(3)})`;
    };
    const m = iluminar(
      Object.assign(new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.75 }), {
        name: 'pasto',
      }),
      {
        glsl: GLSL_EXT,
        base: aire,
        clave: 'pasto' + this.z.id,
        uniforms: { tMas: uv(this.tMas) },
        vert: `attribute vec4 ip; uniform sampler2D tMas; varying vec3 vC; varying float vH; uniform float uViento; float hv(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);} float vv(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hv(i),hv(i+vec2(1,0)),f.x),mix(hv(i+vec2(0,1)),hv(i+vec2(1,1)),f.x),f.y);}\n`,
        vertSuelo: true,
        vertAntes: `{ vec2 c=ip.xy+floor((cameraPosition.xz-ip.xy)/${T.toFixed(1)}+.5)*${T.toFixed(1)}; float h=suelo(c), hx=suelo(c+vec2(1.,0.))-h, hz=suelo(c+vec2(0.,1.))-h; vec2 mu=c/uLado+.5; vec4 k=texture2D(tMas,mu); float ng=vv(c*.05)*.7+vv(c*.24)*.5; float d=distance(c,cameraPosition.xz), al=${p.alto.toFixed(2)}*(.35+.9*ng)*(.55+.75*ip.z)*(1.-smoothstep(.2,.45,max(k.r,k.g)))*smoothstep(uAgua+.7,uAgua+1.8,h)*(1.-smoothstep(.45,.75,length(vec2(hx,hz))))*smoothstep(${(T / 2).toFixed(1)},${(T / 2 - 12).toFixed(1)},d)*step(${(1 - p.lleno).toFixed(2)},vv(c*.09+31.)+.0001); ${p.max ? `al*=smoothstep(${(p.max + 15).toFixed(1)},${(p.max - 10).toFixed(1)},h);` : ''}
        float a=ip.w*6.283, y=position.y; vec2 l=mat2(cos(a),sin(a),-sin(a),cos(a))*position.xz*(1.+d*.035); float w=(vv(c*.06+vec2(reloj*.9,0.))-.35+.25*sin(reloj*2.3+c.x*.7+c.y*.4))*uViento; vH=y; vC=mix(${c('color')}*.42,mix(${c('color')},${c('punta')},smoothstep(.3,1.05,ng+ip.w*.35-.2)),.25+.75*y)*(.8+.4*ip.z); transformed=vec3(c.x+l.x*(.5+al)+w*y*y*al*.7,h+y*al-(al<.03?9.:0.),c.y+l.y*(.5+al)+w*y*y*al*.35); }`,
        frag: 'varying vec3 vC; varying float vH;',
        color: 'diffuseColor.rgb=vC; uOcl=mix(.35,1.,vH);',
        brillo:
          'totalEmissiveRadiance+=vC*cSol*pow(max(dot(normalize(vMundo-cameraPosition),-dSol),0.),4.)*.05*vH*sombraSol(vMundo,vec3(0.,1.,0.));',
        normal: 'normal=normalize((viewMatrix*vec4(normalize(vec3(0.,1.,0.)),0.)).xyz);',
      },
    );
    const o = new THREE.Group();
    const fr = new THREE.Frustum();
    const mt = new THREE.Matrix4();
    const bo = new THREE.Box3();
    celdas.forEach((L, i) => {
      const q = new THREE.InstancedBufferGeometry();
      q.setAttribute('position', g.attributes.position);
      q.setAttribute('normal', g.attributes.normal);
      q.setIndex(g.index);
      q.setAttribute('ip', new THREE.InstancedBufferAttribute(new Float32Array(L), 4));
      q.instanceCount = L.length / 4;
      const h = new THREE.Mesh(q, m);
      h.frustumCulled = false;
      h.userData = {
        n: L.length / 4,
        x: (((i / CE) | 0) + 0.5) * lc - T / 2,
        z: ((i % CE) + 0.5) * lc - T / 2,
        d: 12,
      };
      o.add(h);
    });
    // solo la parcela que se ve: atras de la camara no se procesa pasto
    o.userData.mira = cam => {
      const c = cam.position;
      cam.updateMatrixWorld();
      fr.setFromProjectionMatrix(mt.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
      for (const h of o.children) {
        const u = h.userData;
        const e = v => {
          const l = [v];
          if (Math.abs(v) > T / 2 - lc / 2) {
            l.push(v - Math.sign(v) * T);
          }
          return l;
        };
        const dx = e(u.x + Math.floor((c.x - u.x) / T + 0.5) * T - c.x);
        const dz = e(u.z + Math.floor((c.z - u.z) / T + 0.5) * T - c.z);
        let v = false;
        let md = 99;
        for (const a of dx) {
          for (const b of dz) {
            const d = Math.hypot(Math.max(0, Math.abs(a) - lc / 2), Math.max(0, Math.abs(b) - lc / 2));
            if (d > T / 2) {
              continue;
            }
            bo.min.set(c.x + a - lc / 2 - 0.6, c.y - 45, c.z + b - lc / 2 - 0.6);
            bo.max.set(c.x + a + lc / 2 + 0.6, c.y + 45, c.z + b + lc / 2 + 0.6);
            if (fr.intersectsBox(bo)) {
              v = true;
              md = Math.min(md, d);
            }
          }
        }
        h.visible = v;
        u.d = md;
      }
    };
    this.grupo.add(o);
    this.past = o;
    this.lejos.push(o);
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
  /** Arbol lejano: menos hojas, pero mas grandes. A distancia la copa se ve igual y cuesta una fraccion. */
  #poda(g, cada, claves) {
    const P = g.attributes.position.array;
    const M = g.attributes.mo.array;
    const N = g.attributes.normal.array;
    const I = g.index.array;
    const A = this.uT.tabA.value;
    const hoja = v => {
      const t = A[M[v * 2]].w;
      return t > 3.5 && t < 4.5;
    };
    let nh = 0;
    for (let i = 0; i < I.length; i += 3) {
      if (hoja(I[i])) {
        nh++;
      }
    }
    if (nh < 300) {
      return null;
    }
    const pa = new Map();
    const id = new Uint32Array(P.length / 3);
    for (let v = 0; v < id.length; v++) {
      const k = `${P[v * 3].toFixed(3)},${P[v * 3 + 1].toFixed(3)},${P[v * 3 + 2].toFixed(3)}`;
      if (!pa.has(k)) {
        pa.set(k, v);
      }
      id[v] = pa.get(k);
    }
    const pad = Uint32Array.from(id, (_, i) => i);
    const raiz = a => {
      while (pad[a] !== a) {
        a = pad[a] = pad[pad[a]];
      }
      return a;
    };
    const arbol = claves.map(k => k.startsWith('corteza') || k.startsWith('hoja'));
    const puro = I.every(v => arbol[M[v * 2]]);
    for (let i = 0; i < I.length; i += 3) {
      if (puro || hoja(I[i])) {
        const a = raiz(id[I[i]]);
        for (const b of [I[i + 1], I[i + 2]]) {
          pad[raiz(id[b])] = a;
        }
      }
    }
    const C = new Map();
    for (let i = 0; i < I.length; i += 3) {
      if (hoja(I[i])) {
        const r = raiz(id[I[i]]);
        if (!C.has(r)) {
          C.set(r, []);
        }
        C.get(r).push(i);
      }
    }
    if (C.size < 24) {
      return null;
    }
    const p = [];
    const no = [];
    const mo = [];
    const ix = [];
    const mete = (v, c, e) => {
      ix.push(p.length / 3);
      for (let a = 0; a < 3; a++) {
        p.push(c ? c[a] + (P[v * 3 + a] - c[a]) * e : P[v * 3 + a]);
      }
      no.push(N[v * 4], N[v * 4 + 1], N[v * 4 + 2], 0);
      mo.push(M[v * 2], M[v * 2 + 1]);
    };
    if (puro) {
      const R = new Map();
      for (let i = 0; i < I.length; i += 3) {
        if (!hoja(I[i])) {
          const r = raiz(id[I[i]]);
          let q = R.get(r);
          if (!q) {
            R.set(r, (q = { t: [], a: 1e9, b: -1e9 }));
          }
          q.t.push(i);
          for (let a = 0; a < 3; a++) {
            const y = P[I[i + a] * 3 + 1];
            q.a = Math.min(q.a, y);
            q.b = Math.max(q.b, y);
          }
        }
      }
      [...R.values()]
        .sort((a, b) => b.b - b.a - (a.b - a.a))
        .forEach((q, i) => {
          if (i === 0 || (cada < 9 && i % 3 === 0)) {
            for (const t of q.t) {
              for (let a = 0; a < 3; a++) {
                mete(I[t + a]);
              }
            }
          }
        });
    } else {
      for (let i = 0; i < I.length; i += 3) {
        if (!hoja(I[i])) {
          for (let a = 0; a < 3; a++) {
            mete(I[i + a]);
          }
        }
      }
    }
    let j = 0;
    const e = Math.sqrt(cada) * 0.94;
    for (const T of C.values()) {
      if ((j++ * 7 + 3) % cada) {
        continue;
      }
      const c = [0, 0, 0];
      for (const i of T) {
        for (let a = 0; a < 3; a++) {
          for (let b = 0; b < 3; b++) {
            c[b] += P[I[i + a] * 3 + b] / (T.length * 3);
          }
        }
      }
      for (const i of T) {
        for (let a = 0; a < 3; a++) {
          mete(I[i + a], c, e);
        }
      }
    }
    const o = new THREE.BufferGeometry();
    o.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    o.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(no), 4, true));
    o.setAttribute('mo', new THREE.Float32BufferAttribute(mo, 2));
    o.setIndex(ix);
    o.computeBoundingSphere();
    return o;
  }
  // ---------- clima
  #clima(z) {
    this.cl = {
      tipo: z.clima === 'lluvia' ? 'nada' : z.clima || 'nada' /* sin lluvia: asi lo pidio el director */,
      f: 0,
      meta: 0,
      t: 20,
    };
    const D = z.niebla || [0.00042, 0.012];
    aire.uDens.value = this.d0 = D[0];
    aire.uCaida.value = D[1];
    aire.uNube.value = this.n0 = z.nube ?? 0.42;
    aire.uMoja.value = z.mojado || 0;
    if (z.agua === undefined) {
      aire.uAgua.value = -1e4;
    }
    if (this.cl.tipo === 'nada') {
      return;
    }
    const raya = this.cl.tipo === 'lluvia';
    const n = raya ? 5200 : 3600;
    const a = new Float32Array(n * 2 * 4);
    for (let i = 0; i < n; i++) {
      const p = [Math.random(), Math.random(), Math.random()];
      a.set([...p, 0, ...p, 1], i * 8);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(a, 4));
    const E = {
      lluvia: ['vec3(1.2,-13.,.6)', 'vec3(.62,.70,.78)', 0.24],
      nieve: ['vec3(.5,-1.1,.3)', 'vec3(.95)', 0.8],
      polvo: ['vec3(6.,-.25,1.5)', 'vec3(.80,.55,.34)', 0.35],
      esporas: ['vec3(.25,.12,.1)', 'vec3(.95,.85,.45)', 0.7],
      ceniza: ['vec3(.6,-.4,.3)', 'vec3(.55,.53,.5)', 0.6],
      bruma: ['vec3(4.,-.2,1.)', 'vec3(.85,.9,.95)', 0.15],
    }[this.cl.tipo] || ['vec3(0.,-1.,0.)', 'vec3(1.)', 0.5];
    const m = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { ...aire, f: uv(0) },
      vertexShader: `attribute vec4 position4; uniform float reloj,f; varying float a; void main(){ vec3 v=${E[0]}, B=vec3(26.,16.,26.); vec4 P=position4; vec3 p=P.xyz*B+v*reloj*(.8+.4*P.x)+vec3(sin(reloj*.7+P.z*40.),0.,cos(reloj*.6+P.x*40.))*${raya ? '0.' : '.4'}; p=mod(p-cameraPosition,B)-B*.5+cameraPosition; p+=v*P.w*.032*${raya ? '1.' : '0.'}; vec4 q=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*q; a=step(P.y*.97+.03*P.x,f)*smoothstep(13.,6.,-q.z)*smoothstep(.4,1.2,-q.z); gl_PointSize=clamp(26./-q.z,1.5,7.); }`,
      fragmentShader: `varying float a; ${GLSL_EXT} void main(){ float k=a*${E[2].toFixed(2)}; ${raya ? '' : 'k*=smoothstep(.5,.15,length(gl_PointCoord-.5));'} gl_FragColor=vec4(${E[1]}*(cAlto*.6+cHor*.6+cSol*.03+uLamp*.05),k); }`,
    });
    g.setAttribute('position4', g.attributes.position);
    const o = raya ? new THREE.LineSegments(g, m) : new THREE.Points(g, m);
    o.frustumCulled = false;
    o.renderOrder = 6;
    o.visible = false;
    this.grupo.add(o);
    this.gotas = o;
    this.lejos.push(o);
    if (z.climaYa) {
      this.cl.f = this.cl.meta = z.climaYa;
    }
  }
  // ---------- columnas de vapor: [x, y, z, ancho, alto]
  #vapor(L) {
    const n = 16;
    const g = new THREE.InstancedBufferGeometry();
    const a = new Float32Array(L.length * n * 4);
    const b = new Float32Array(L.length * n * 3);
    L.forEach((v, i) => {
      for (let k = 0; k < n; k++) {
        a.set([v[0], v[1], v[2], v[3]], (i * n + k) * 4);
        b.set([v[4], k / n, (i * 7.31 + k * 3.77) % 1], (i * n + k) * 3);
      }
    });
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    g.setAttribute('va', new THREE.InstancedBufferAttribute(a, 4));
    g.setAttribute('vb', new THREE.InstancedBufferAttribute(b, 3));
    const m = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: aire,
      vertexShader:
        'attribute vec4 va;attribute vec3 vb;uniform float reloj,uViento;varying vec2 u;varying float f,s,al;varying vec3 w;void main(){float t=fract(vb.y+reloj*(7./(vb.x+20.))*(.8+.4*vb.z));f=t;s=vb.z;u=position.xy;vec3 p=va.xyz+vec3(t*t*vb.x*.35*uViento+sin(vb.z*40.)*va.w*.3*t,t*vb.x,cos(vb.z*50.)*va.w*.3*t+t*t*vb.x*.12);float r=va.w*(.55+t*1.7);float a=vb.z*6.3+t*.7;mat2 R=mat2(cos(a),sin(a),-sin(a),cos(a));vec4 q=viewMatrix*vec4(p,1.);al=smoothstep(r*.4,r*1.6,-q.z);q.xy+=R*position.xy*r;w=p+vec3(0.,position.y*r,0.);gl_Position=projectionMatrix*q;}',
      fragmentShader: `varying vec2 u;varying float f,s,al;varying vec3 w; ${GLSL_EXT} float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);} float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);} void main(){float d=length(u);float n=vn(u*2.2+s*30.)*.6+vn(u*5.+s*70.)*.4;float a=smoothstep(1.,.15,d+n*.55-.2)*smoothstep(0.,.08,f)*(1.-f)*(1.-f)*.55*al;if(a<.004)discard;vec3 c=uAbierto*(cAlto*.45+cHor*.4+cSol*.055*(.5+.5*u.y*sign(-dSol.y)))+(uAbierto<.5?sondaMedia(w)*1.4:vec3(0.));float dd=distance(w,cameraPosition);c=mix(c,cBruma,uAbierto*niebla(dd,cameraPosition.y,(w.y-cameraPosition.y)/dd));gl_FragColor=vec4(c,a);}`,
    });
    const o = new THREE.Mesh(g, m);
    o.frustumCulled = false;
    o.renderOrder = 5;
    this.grupo.add(o);
    this.vap = o;
    this.sueltos.push(o);
  }
  // ---------- mar de nubes bajo la ciudad celestial
  #nubes(y) {
    const N = 220;
    const p = [];
    const I = [];
    for (let j = 0; j <= N; j++) {
      for (let i = 0; i <= N; i++) {
        const e = v => {
          const s = (v / N) * 2 - 1;
          return Math.sign(s) * (Math.abs(s) * 500 + Math.abs(s) ** 4 * 8500);
        };
        p.push(e(i), 0, e(j));
      }
    }
    for (let j = 0; j < N; j++) {
      for (let i = 0; i < N; i++) {
        const v = j * (N + 1) + i;
        I.push(v, v + N + 1, v + 1, v + 1, v + N + 1, v + N + 2);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setIndex(I);
    const R =
      'uniform float reloj; float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);} float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);} float nu(vec2 p){p+=reloj*vec2(1.6,.5);float b=vn(p*.0016)*62.,s=0.,a=34.,k=.0065;for(int i=0;i<OCT;i++){float n=1.-abs(vn(p*k+b*.01)*2.-1.);s+=a*n*n;a*=.47;k*=2.13;}return b+s;}';
    const m = new THREE.ShaderMaterial({
      uniforms: aire,
      vertexShader:
        '#define OCT 4\n' +
        R +
        'varying vec3 w;void main(){vec3 p=position;p.xz+=floor(cameraPosition.xz/20.)*20.;p.y+=' +
        y.toFixed(1) +
        '+nu(p.xz)-60.;w=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',
      fragmentShader:
        '#define OCT 7\nvarying vec3 w; ' +
        GLSL_EXT.replace('uniform vec3 rCas', 'uniform vec3 rCas') +
        R +
        'void main(){float d=distance(w,cameraPosition),e=2.+d*.012;float h=nu(w.xz);vec3 n=normalize(vec3(h-nu(w.xz+vec2(e,0.)),e*1.15,h-nu(w.xz+vec2(0.,e))));float l=dot(n,-dSol)*.5+.5,hu=smoothstep(25.,105.,h);vec3 v=normalize(w-cameraPosition);float sm=1.;vec3 q=(mCas[2]*vec4(w,1.)).xyz;if(all(greaterThan(q,vec3(0.)))&&all(lessThan(q,vec3(1.))))sm=step(q.z-.002,texture(tCas[2],q.xy).r);vec3 c=(cAlto*.55+cHor*.35)*(.55+.45*hu)+cSol*.17*l*l*(.35+.65*hu)*(.35+.65*sm)+cSol*.05*pow(max(dot(v,-dSol),0.),4.)*hu;c=mix(c,bruma(v),1.-exp(-d*.00016));gl_FragColor=vec4(c,1.);}',
    });
    const o = new THREE.Mesh(g, m);
    o.frustumCulled = false;
    this.grupo.add(o);
    this.sueltos.push(o);
  }
  // ---------- lo que usa el jugador
  altura(x, z, y) {
    return this.choca.altura(x, z, y);
  }
  enAgua(x, z, y) {
    return this.z.agua !== undefined && this.altura(x, z, y) < this.z.agua - 0.22;
  }
  resolver(p, r) {
    const a = this.pa || (this.pa = p.clone());
    this.choca.resolver(p, r);
    const m = this.z.limite || this.z.lado * 0.47;
    const mx = this.z.limiteX || m;
    const mz = this.z.limiteZ || m;
    p.x = Math.min(mx, Math.max(-mx, p.x));
    p.z = Math.min(mz, Math.max(-mz, p.z));
    const malo = (x, z) => {
      const h = this.altura(x, z, p.y);
      return (
        h < p.y - 3.2 ||
        (this.z.agua !== undefined && !this.z.nado && h < this.z.agua - 1.05) ||
        h > p.y + 1.1
      );
    };
    if (a.distanceTo(p) < 3 && malo(p.x, p.z)) {
      if (!malo(p.x, a.z)) {
        p.z = a.z;
      } else if (!malo(a.x, p.z)) {
        p.x = a.x;
      } else {
        p.x = a.x;
        p.z = a.z;
      }
    }
    a.copy(p);
    return p;
  }
  libre(p) {
    return this.choca.libre(p);
  }
  empujar() {
    return 0;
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
    const f = new THREE.Frustum().setFromProjectionMatrix(
      new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse),
    );
    return this.moj.some(
      q => q.s.center.distanceTo(cam.position) < (this.z.mar ? 1e5 : 700) && f.intersectsSphere(q.s),
    );
  }
  actualizar(dt, t, cam) {
    this.t = t;
    aire.reloj.value = t;
    const p = cam.position;
    this.cielo.domo.position.set(0, 0, 0);
    if (this.pv && this.pv.distanceToSquared(p) > 400) {
      this.tl = 0;
    }
    (this.pv ||= p.clone()).copy(p);
    if ((this.tl -= dt) <= 0) {
      this.tl = 0.18;
      const K = this.kl * this.kq;
      const Kc = 0.5 + 0.5 * K;
      for (const l of this.lotes) {
        const d = (l.d = Math.max(0, l.s.center.distanceTo(p) - l.s.radius));
        const n = l.niv.length - 1;
        let v = -1;
        if (d < l.dc * Kc) {
          v = 0;
          while (v < n && d > l.lim[v] * K) {
            v++;
          }
          if (d > l.lE * K) {
            v = -2;
          }
        }
        if (v !== l.v && (v === -2 || l.v === -2)) {
          l.E.sucio = true;
        }
        if (v === -2) {
          l.oc = false;
        }
        l.v = v;
        for (const N of l.niv) {
          for (const o of N) {
            o.userData.d = d;
          }
        }
      }
      this.paraVista();
      if (this.tiles) {
        for (const q of this.tiles) {
          const d = Math.max(0, q.s.center.distanceTo(p) - q.s.radius);
          q.m.geometry = q.G[d < 90 * K ? 0 : d < 260 * K ? 1 : 2];
          q.m.userData.d = d + 25;
        }
      }
    }
    this.past?.userData.mira(cam);
    const c = this.cl;
    if (c.tipo !== 'nada') {
      if ((c.t -= dt) < 0) {
        c.t = 50 + Math.random() * 90;
        c.meta = Math.random() < 0.42 ? 0.4 + Math.random() * 0.6 : 0;
      }
      c.f += (c.meta - c.f) * (1 - Math.exp(-dt * 0.12));
      const f = c.f < 0.02 ? 0 : c.f;
      this.gotas.visible = f > 0;
      this.gotas.material.uniforms.f.value = f;
      const llu = c.tipo === 'lluvia';
      aire.uNube.value = this.n0 + (llu || c.tipo === 'nieve' ? (0.98 - this.n0) * Math.min(1, f * 1.5) : 0);
      aire.uDens.value = this.d0 * (1 + f * (c.tipo === 'polvo' ? 9 : 3));
      if (llu) {
        const m = aire.uMoja;
        m.value +=
          ((f > 0.1 ? 1 : this.z.mojado || 0) - m.value) * (1 - Math.exp(-dt * (f > 0.1 ? 0.12 : 0.02)));
      }
      aire.uViento.value = 1 + f * 1.2;
    }
  }
  /** Que se dibuja en cada pasada: la vista usa el detalle completo; sombras y reflejo, versiones ligeras. */
  #ver(f) {
    for (const l of this.lotes) {
      const v = f(l);
      const n = l.niv;
      for (let i = 0; i < n.length; i++) {
        for (const o of n[i]) {
          o.visible = i === v;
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
