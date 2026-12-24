// El pasto que rodea al jugador.
import * as THREE from 'three';
import { iluminar } from './luz.js';
import { aire, GLSL_EXT } from './cielo.js';
import { hex, uv } from './zona_comun.js';

// ---------- pasto vivo alrededor del jugador
export function armaPasto(zona, pasto) {
  const lado = 76;
  const cuantos = (zona.nPasto = pasto.n || 42000);
  const geometria = new THREE.InstancedBufferGeometry();
  const vertices = [];
  const hoj = 5;
  for (let k = 0; k < hoj; k++) {
    const a = (k / hoj) * 6.283 + 0.4;
    const r = 0.04 + (0.13 * ((k * 7) % 5)) / 5;
    const coseno = Math.cos(a * 1.7) * r;
    const seno = Math.sin(a * 1.7) * r;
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
      coseno + dx * s + Math.sin(a) * h * h * 0.22,
      h * L,
      seno + dz * s - Math.cos(a) * h * h * 0.22,
    ]);
    for (const i of [0, 1, 2, 2, 1, 3, 2, 3, 4]) {
      vertices.push(...q[i]);
    }
  }
  geometria.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geometria.setAttribute(
    'normal',
    new THREE.Float32BufferAttribute(
      vertices.map((_, i) => (i % 3 === 1 ? 1 : 0)),
      3,
    ),
  );
  {
    const M = new Map();
    const P = [];
    const N = [];
    const I = [];
    for (let i = 0; i < vertices.length; i += 3) {
      const k = vertices.slice(i, i + 3).join();
      let j = M.get(k);
      if (j === undefined) {
        j = P.length / 3;
        M.set(k, j);
        P.push(vertices[i], vertices[i + 1], vertices[i + 2]);
        N.push(0, 1, 0);
      }
      I.push(j);
    }
    geometria.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    geometria.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    geometria.setIndex(I);
  }
  const semillas = new Float32Array(cuantos * 4);
  let x = 7;
  const azar = () => (x = (x * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < cuantos; i++) {
    semillas.set([(azar() - 0.5) * lado, (azar() - 0.5) * lado, azar(), azar()], i * 4);
  }
  const CE = 6;
  const ladoCelda = lado / CE;
  const celdas = Array.from({ length: CE * CE }, () => []);
  for (let i = 0; i < cuantos; i++) {
    celdas[
      Math.min(CE - 1, Math.floor((semillas[i * 4] + lado / 2) / ladoCelda)) * CE +
        Math.min(CE - 1, Math.floor((semillas[i * 4 + 1] + lado / 2) / ladoCelda))
    ].push(semillas[i * 4], semillas[i * 4 + 1], semillas[i * 4 + 2], semillas[i * 4 + 3]);
  }
  const color = k => {
    const q = hex(pasto[k]);
    return `vec3(${q.r.toFixed(3)},${q.g.toFixed(3)},${q.b.toFixed(3)})`;
  };
  const m = iluminar(
    Object.assign(new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.75 }), {
      name: 'pasto',
    }),
    {
      glsl: GLSL_EXT,
      base: aire,
      clave: 'pasto' + zona.z.id,
      uniforms: { tMas: uv(zona.tMas) },
      vert: `attribute vec4 ip; uniform sampler2D tMas; varying vec3 vC; varying float vH; uniform float uViento; float hv(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);} float vv(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hv(i),hv(i+vec2(1,0)),f.x),mix(hv(i+vec2(0,1)),hv(i+vec2(1,1)),f.x),f.y);}\n`,
      vertSuelo: true,
      vertAntes: `{ vec2 c=ip.xy+floor((cameraPosition.xz-ip.xy)/${lado.toFixed(1)}+.5)*${lado.toFixed(1)}; float h=suelo(c), hx=suelo(c+vec2(1.,0.))-h, hz=suelo(c+vec2(0.,1.))-h; vec2 mu=c/uLado+.5; vec4 k=texture2D(tMas,mu); float ng=vv(c*.05)*.7+vv(c*.24)*.5; float d=distance(c,cameraPosition.xz), al=${pasto.alto.toFixed(2)}*(.35+.9*ng)*(.55+.75*ip.z)*(1.-smoothstep(.2,.45,max(k.r,k.g)))*smoothstep(uAgua+.7,uAgua+1.8,h)*(1.-smoothstep(.45,.75,length(vec2(hx,hz))))*smoothstep(${(lado / 2).toFixed(1)},${(lado / 2 - 12).toFixed(1)},d)*step(${(1 - pasto.lleno).toFixed(2)},vv(c*.09+31.)+.0001); ${pasto.max ? `al*=smoothstep(${(pasto.max + 15).toFixed(1)},${(pasto.max - 10).toFixed(1)},h);` : ''}
        float a=ip.w*6.283, y=position.y; vec2 l=mat2(cos(a),sin(a),-sin(a),cos(a))*position.xz*(1.+d*.035); float w=(vv(c*.06+vec2(reloj*.9,0.))-.35+.25*sin(reloj*2.3+c.x*.7+c.y*.4))*uViento; vH=y; vC=mix(${color('color')}*.42,mix(${color('color')},${color('punta')},smoothstep(.3,1.05,ng+ip.w*.35-.2)),.25+.75*y)*(.8+.4*ip.z); transformed=vec3(c.x+l.x*(.5+al)+w*y*y*al*.7,h+y*al-(al<.03?9.:0.),c.y+l.y*(.5+al)+w*y*y*al*.35); }`,
      frag: 'varying vec3 vC; varying float vH;',
      color: 'diffuseColor.rgb=vC; uOcl=mix(.35,1.,vH);',
      brillo:
        'totalEmissiveRadiance+=vC*cSol*pow(max(dot(normalize(vMundo-cameraPosition),-dSol),0.),4.)*.05*vH*sombraSol(vMundo,vec3(0.,1.,0.));',
      normal: 'normal=normalize((viewMatrix*vec4(normalize(vec3(0.,1.,0.)),0.)).xyz);',
    },
  );
  const grupo = new THREE.Group();
  const campo = new THREE.Frustum();
  const matriz = new THREE.Matrix4();
  const caja = new THREE.Box3();
  celdas.forEach((L, i) => {
    const q = new THREE.InstancedBufferGeometry();
    q.setAttribute('position', geometria.attributes.position);
    q.setAttribute('normal', geometria.attributes.normal);
    q.setIndex(geometria.index);
    q.setAttribute('ip', new THREE.InstancedBufferAttribute(new Float32Array(L), 4));
    q.instanceCount = L.length / 4;
    const malla = new THREE.Mesh(q, m);
    malla.frustumCulled = false;
    malla.userData = {
      n: L.length / 4,
      x: (((i / CE) | 0) + 0.5) * ladoCelda - lado / 2,
      z: ((i % CE) + 0.5) * ladoCelda - lado / 2,
      d: 12,
    };
    grupo.add(malla);
  });
  // solo la parcela que se ve: atras de la camara no se procesa pasto
  grupo.userData.mira = cam => {
    const posCam = cam.position;
    cam.updateMatrixWorld();
    campo.setFromProjectionMatrix(matriz.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    for (const h of grupo.children) {
      const u = h.userData;
      const e = v => {
        const l = [v];
        if (Math.abs(v) > lado / 2 - ladoCelda / 2) {
          l.push(v - Math.sign(v) * lado);
        }
        return l;
      };
      const dx = e(u.x + Math.floor((posCam.x - u.x) / lado + 0.5) * lado - posCam.x);
      const dz = e(u.z + Math.floor((posCam.z - u.z) / lado + 0.5) * lado - posCam.z);
      let v = false;
      let md = 99;
      for (const a of dx) {
        for (const b of dz) {
          const distancia = Math.hypot(
            Math.max(0, Math.abs(a) - ladoCelda / 2),
            Math.max(0, Math.abs(b) - ladoCelda / 2),
          );
          if (distancia > lado / 2) {
            continue;
          }
          caja.min.set(posCam.x + a - ladoCelda / 2 - 0.6, posCam.y - 45, posCam.z + b - ladoCelda / 2 - 0.6);
          caja.max.set(posCam.x + a + ladoCelda / 2 + 0.6, posCam.y + 45, posCam.z + b + ladoCelda / 2 + 0.6);
          if (campo.intersectsBox(caja)) {
            v = true;
            md = Math.min(md, distancia);
          }
        }
      }
      h.visible = v;
      u.d = md;
    }
  };
  zona.grupo.add(grupo);
  zona.past = grupo;
  zona.lejos.push(grupo);
}
