// El suelo de cada mundo: terreno cercano, montanas lejanas y su material.
import * as THREE from 'three';
import { iluminar } from './luz.js';
import { aire, GLSL_EXT } from './cielo.js';
import { hex, uv, CABEZA } from './zona_comun.js';

// ---------- terreno
export function armaTerreno(zona, datos, alt) {
  const celdas = datos.n || 2;
  const lado = datos.lado;
  aire.uLado.value = lado;
  aire.uN.value = celdas;
  const puntos = celdas + 1;
  if (!alt) {
    zona.H = null;
    const t = new THREE.DataTexture(
      new Float32Array(puntos * puntos).fill(datos.piso ?? 0),
      puntos,
      puntos,
      THREE.RedFormat,
      THREE.FloatType,
    );
    t.needsUpdate = true;
    aire.tAlt.value = zona.tAlt = t;
    zona.tMas = null;
    return;
  }
  const u = new Uint16Array(alt, 0, puntos * puntos);
  const alturas = (zona.H = new Float32Array(puntos * puntos));
  const [a, b] = datos.alt;
  for (let i = 0; i < alturas.length; i++) {
    alturas[i] = a + (u[i] / 65535) * (b - a);
  }
  const textura = (zona.tAlt = new THREE.DataTexture(
    alturas,
    puntos,
    puntos,
    THREE.RedFormat,
    THREE.FloatType,
  ));
  textura.needsUpdate = true;
  aire.tAlt.value = textura;
  const mascara = new Uint8Array(alt.slice(puntos * puntos * 2, puntos * puntos * 6));
  const texMascara = (zona.tMas = new THREE.DataTexture(mascara, puntos, puntos, THREE.RGBAFormat));
  texMascara.minFilter = texMascara.magFilter = THREE.LinearFilter;
  texMascara.generateMipmaps = true;
  texMascara.minFilter = THREE.LinearMipmapLinearFilter;
  texMascara.needsUpdate = true;
  zona.matS = materialSuelo(zona, datos);
  const parches = 16;
  const porParche = celdas / parches;
  const paso = lado / celdas;
  const indices = [1, 2, 4].map(s => {
    const I = [];
    const k = porParche + 1;
    for (let j = 0; j < porParche; j += s) {
      for (let i = 0; i < porParche; i += s) {
        const v = j * k + i;
        I.push(v, v + s * k, v + s, v + s, v + s * k, v + s * k + s);
      }
    }
    const falda = (a, b, o) => {
      I.push(a, o + a, b, b, o + a, o + b);
    };
    const o = k * k;
    for (let i = 0; i < porParche; i += s) {
      falda(i + s, i, o);
      falda(porParche * k + i, porParche * k + i + s, o);
      falda(i * k, (i + s) * k, o);
      falda((i + s) * k + porParche, i * k + porParche, o);
    }
    return new THREE.BufferAttribute(new Uint16Array(I), 1);
  });
  zona.tiles = [];
  const h = (i, j) => alturas[Math.min(celdas, Math.max(0, j)) * puntos + Math.min(celdas, Math.max(0, i))];
  for (let y = 0; y < parches; y++) {
    for (let x = 0; x < parches; x++) {
      const k = porParche + 1;
      const posiciones = new Float32Array(k * k * 6);
      const normales = new Int8Array(k * k * 8);
      for (let j = 0; j < k; j++) {
        for (let i = 0; i < k; i++) {
          const I = x * porParche + i;
          const J = y * porParche + j;
          const v = j * k + i;
          for (const o of [0, k * k]) {
            posiciones.set([I * paso - lado / 2, h(I, J) - (o ? 6 : 0), J * paso - lado / 2], (v + o) * 3);
            const nx = h(I - 1, J) - h(I + 1, J);
            const nz = h(I, J - 1) - h(I, J + 1);
            const l = 127 / Math.hypot(nx, 2 * paso, nz);
            normales.set([nx * l, 2 * paso * l, nz * l, 0], (v + o) * 4);
          }
        }
      }
      const pa = new THREE.BufferAttribute(posiciones, 3);
      const na = new THREE.BufferAttribute(normales, 4, true);
      const G = indices.map(ix => {
        const geometria = new THREE.BufferGeometry();
        geometria.setAttribute('position', pa);
        geometria.setAttribute('normal', na);
        geometria.setIndex(ix);
        geometria.computeBoundingSphere();
        return geometria;
      });
      const malla = new THREE.Mesh(G[0], zona.matS);
      malla.matrixAutoUpdate = false;
      zona.grupo.add(malla);
      zona.tiles.push({ m: malla, G, s: G[0].boundingSphere });
    }
  }
  if (datos.lejos) {
    const {
      lado: LL,
      n: m,
      alt: [a2, b2],
    } = datos.lejos;
    const k = m + 1;
    const u2 = new Uint16Array(alt.slice(puntos * puntos * 6));
    const posiciones = new Float32Array(k * k * 3);
    const I = [];
    const pasoLejos = LL / m;
    for (let j = 0; j < k; j++) {
      for (let i = 0; i < k; i++) {
        const X = i * pasoLejos - LL / 2;
        const Z = j * pasoLejos - LL / 2;
        const e = Math.max(Math.abs(X), Math.abs(Z));
        posiciones.set(
          [
            X,
            a2 +
              (u2[j * k + i] / 65535) * (b2 - a2) -
              (e < lado / 2 - 1 ? 60 : e < lado / 2 + pasoLejos ? 1.5 : 0),
            Z,
          ],
          (j * k + i) * 3,
        );
      }
    }
    const med = lado / 2 - pasoLejos;
    const trozos = 10;
    const porTrozo = Array.from({ length: trozos * trozos }, () => []);
    for (let j = 0; j < m; j++) {
      for (let i = 0; i < m; i++) {
        const I = porTrozo[(((j * trozos) / m) | 0) * trozos + (((i * trozos) / m) | 0)];
        const X = (i + 0.5) * pasoLejos - LL / 2;
        const Z = (j + 0.5) * pasoLejos - LL / 2;
        if (Math.max(Math.abs(X), Math.abs(Z)) < med - pasoLejos) {
          continue;
        }
        const v = j * k + i;
        I.push(v, v + k, v + 1, v + 1, v + k, v + k + 1);
      }
    }
    const geometria = new THREE.BufferGeometry();
    geometria.setAttribute('position', new THREE.BufferAttribute(posiciones, 3));
    geometria.setIndex(porTrozo.flat());
    geometria.computeVertexNormals();
    const grupo = (zona.telon = new THREE.Group());
    zona.grupo.add(grupo);
    zona.lejos.push(grupo);
    /* por parcelas: lo que queda a tus espaldas no se dibuja */ for (const ix of porTrozo) {
      if (ix.length) {
        const h = new THREE.BufferGeometry();
        h.setAttribute('position', geometria.attributes.position);
        h.setAttribute('normal', geometria.attributes.normal);
        h.setIndex(ix);
        const caja = new THREE.Box3();
        const v = new THREE.Vector3();
        for (const i of ix) {
          caja.expandByPoint(v.fromArray(posiciones, i * 3));
        }
        h.boundingSphere = caja.getBoundingSphere(new THREE.Sphere());
        const malla = new THREE.Mesh(h, zona.matS);
        malla.userData.d = 3000;
        malla.matrixAutoUpdate = false;
        grupo.add(malla);
      }
    }
  }
}

export function materialSuelo(zona, datos) {
  const suelo = datos.suelo;
  const capas = zona.idc;
  const num = v => (v ?? 0).toFixed(3);
  const material = new THREE.MeshStandardMaterial({ roughness: 1 });
  material.name = 'suelo';
  const col = v => {
    const c = hex(v || 'ffffff');
    return `vec3(${num(c.r)},${num(c.g)},${num(c.b)})`;
  };
  return iluminar(material, {
    glsl: GLSL_EXT,
    base: aire,
    clave: 'suelo' + datos.id,
    uniforms: { ...zona.uT, tMas: uv(zona.tMas) },
    vert: 'varying vec3 vNW;',
    vertFin: 'vNW=normal;',
    frag:
      CABEZA +
      'uniform sampler2D tMas,uMan; uniform float uDes; varying vec3 vNW; vec3 gN; float gR; float rel(vec2 p){ float s=0.,a=1.; for(int i=0;i<4;i++){ s+=a*(1.-abs(vn(p)*2.-1.)); p=mat2(1.6,1.2,-1.2,1.6)*p+3.; a*=.52; } return s; }',
    color: `vec3 nT=normalize(vNW), wT=pow(abs(nT),vec3(5.)); wT/=wT.x+wT.y+wT.z; vec2 mu=vMundo.xz/uLado+.5; float fu=step(max(abs(mu.x-.5),abs(mu.y-.5)),.5), dist=distance(vMundo,cameraPosition), lj=smoothstep(60.,420.,dist); vec4 mk=texture2D(tMas,mu); mk=mix(vec4(0.,0.,0.,1.),mk,fu); float g1=vn(vMundo.xz*.045)+vn(vMundo.xz*.21)*.5-.75, g2=vn(vMundo.xz*.9)-.5; vec2 e=vMundo.xz*.25, e2=vMundo.xz*.043+7.;
        #define CC(l) (texture(tC,vec3(e,float(l))).rgb*mix(1.,.0,lj*.65)+texture(tC,vec3(e2,float(l))).rgb*mix(0.,1.,lj*.65))
        #define DD(l) mix(texture(tD,vec3(e,float(l))).agb,texture(tD,vec3(e2,float(l))).agb,lj*.65)
        vec3 c0=CC(${capas.base})*${col(suelo.tinte)}, d0=DD(${capas.base}); ${capas.manchas !== undefined ? `{ float q=smoothstep(-.05,.35,g1+g2*.25); c0=mix(c0,CC(${capas.manchas})*${col(suelo.tinteM)}*${(suelo.claro || 1).toFixed(2)},q); d0=mix(d0,DD(${capas.manchas}),q); }` : ''}
        c0*=1.+g1*.34+g2*.16; vec3 hN=aplT(vec3(0.,1.,0.),vec3(0.,1.,0.),vec3(.5),d0,vec3(.5)); float r0=d0.b;
        ${capas.orilla !== undefined ? `{ float q=smoothstep(uAgua+2.6+g2,uAgua+.7+g2*.6,vMundo.y); vec3 d=DD(${capas.orilla}); c0=mix(c0,CC(${capas.orilla}),q); r0=mix(r0,mix(d.b,.35,smoothstep(uAgua+.9,uAgua+.3,vMundo.y)),q); c0*=mix(1.,.55,smoothstep(uAgua+.7,uAgua+.15,vMundo.y)); }` : ''}
        ${capas.camino !== undefined ? `{ float q=smoothstep(.3,.62,mk.r+g2*.35); vec3 d=DD(${capas.camino}); c0=mix(c0,CC(${capas.camino})*${col(suelo.tinteC)}*${(suelo.claro || 1).toFixed(2)}*(1.+g2*.2),q); hN=mix(hN,aplT(vec3(0.,1.,0.),vec3(0.,1.,0.),vec3(.5),d,vec3(.5)),q); r0=mix(r0,d.b,q); }` : ''}
        ${capas.cultivo !== undefined ? `{ float q=smoothstep(.35,.6,mk.g+g2*.2), su=sin(vMundo.x*3.307+1.6); vec3 d=DD(${capas.cultivo}); c0=mix(c0,CC(${capas.cultivo})*(.72+.25*su),q); hN=mix(hN,normalize(vec3(-cos(vMundo.x*3.307+1.6)*.45,1.,0.)+d.xzy*.4-.2),q); }` : ''}
        gN=normalize(vec3(nT.x+hN.x*nT.y,nT.y*max(hN.y,.2),nT.z+hN.z*nT.y)); { float pe=1.-nT.y, q=smoothstep(${num((suelo.pend ?? 0.24) - 0.07)},${num((suelo.pend ?? 0.24) + 0.07)},pe+g2*.09+g1*.05); vec3 pr=vMundo*${num(0.25 / (suelo.escR ?? 2))}; float R=float(${capas.roca}); { pr=mix(pr,pr*.2,step(.5,lj)); } vec3 px=pr, pz=pr; ${suelo.bandas ? 'px.z=pz.x=(pr.x+pr.z)*.62;' : ''} vec3 cr=texture(tC,vec3(px.zy,R)).rgb*wT.x+texture(tC,vec3(pr.xz,R)).rgb*wT.y+texture(tC,vec3(pz.xy,R)).rgb*wT.z, a=texture(tD,vec3(px.zy,R)).agb, b=texture(tD,vec3(pr.xz,R)).agb, c=texture(tD,vec3(pz.xy,R)).agb; vec3 pq=vMundo*.021; ${suelo.bandas ? 'pq.x=pq.z=(vMundo.x+vMundo.z)*.013;' : ''} cr*=.55+.9*texture(tD,vec3(pq.zy,R)).b*wT.x+.9*texture(tD,vec3(pq.xy,R)).b*wT.z+.6*wT.y; ${suelo.bandas ? `{ float bd=vn(vec2(vMundo.y*.42+g1*1.2,3.))*.6+vn(vec2(vMundo.y*1.9,9.))*.4; cr*=mix(${col(suelo.bandas[0])},${col(suelo.bandas[1])},smoothstep(.3,.7,bd))*1.5; }` : `cr*=${col(suelo.tinteR)};`} c0=mix(c0,cr,q); vec3 nr=aplT(nT,wT,a,b,c); { float am=smoothstep(25.,160.,dist)*(1.-.5*smoothstep(1500.,4000.,dist)); vec2 pp=vMundo.xz*.022+vMundo.y*vec2(.013,.009); float e=.12, r0_=rel(pp), rx=rel(pp+vec2(e,0.))-r0_, rz=rel(pp+vec2(0.,e))-r0_; nr=normalize(nr-vec3(rx,0.,rz)*am*2.4); cr*=mix(1.,.62+.42*r0_*.8,am); } gN=normalize(mix(gN,nr,q)); r0=mix(r0,a.b*wT.x+b.b*wT.y+c.b*wT.z,q); }
        ${capas.cima !== undefined ? `{ float q=smoothstep(-18.,22.,vMundo.y-(${num(suelo.nieve ?? 1e4)})+g1*46.)*smoothstep(${num(suelo.faldas ?? 0.6)},${num((suelo.faldas ?? 0.6) + 0.16)},nT.y+g2*.1); c0=mix(c0,CC(${capas.cima}),q); r0=mix(r0,.55,q); gN=normalize(mix(gN,nT,q*.7)); }` : ''}
        ${suelo.losa ? `{ vec2 lo=vMundo.xz/${num(suelo.losa)}; lo.x+=.5*mod(floor(lo.y),2.); vec2 lf=abs(fract(lo)-.5), lw=fwidth(lo)+.012; float jl=max(smoothstep(.5-lw.x,.5,lf.x),smoothstep(.5-lw.y,.5,lf.y))*(1.-smoothstep(.15,.5,max(lw.x,lw.y))); c0*=(1.-.45*jl)*(.86+.28*h1(floor(lo))); vec4 qm=texture(uMan,vMundo.xz*.0115+.37); float gota=smoothstep(.66,.84,qm.a*.6+qm.r*.5); c0*=mix(vec3(1.),mix(vec3(.74,.70,.65),vec3(1.12,1.11,1.09),smoothstep(.25,.72,qm.r))*mix(vec3(1.05,1.,.92),vec3(.95,1.,1.04),qm.g)*(1.-.26*gota),uDes); r0*=mix(1.,.80+.4*qm.a-.22*gota,uDes); }` : ''}
        float mo=uMoja*smoothstep(.5,.9,nT.y); c0*=1.-mo*.38; gR=mix(r0,r0*.45,mo); diffuseColor.rgb=c0; uOcl=mix(1.,mk.a,.85);`,
    normal: 'normal=normalize((viewMatrix*vec4(gN,0.)).xyz);',
    rug: 'float roughnessFactor=clamp(gR,.13,1.);',
    brillo: `totalEmissiveRadiance+=diffuseColor.rgb*cHor*uAbierto*${(datos.suelo?.bandas ? 0.3 : 0.03).toFixed(3)};`,
  });
}
