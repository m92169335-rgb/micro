// Materiales de los mundos: el universal, el vidrio y la luz guardada en sondas.
import * as THREE from 'three';
import { iluminar } from './luz.js';
import { aire, GLSL_EXT } from './cielo.js';
import { CABEZA } from './zona_comun.js';

// ---------- piezas
// El ruido viene dibujado en una textura: dos lecturas en vez de calcularlo siete veces por punto.
let mancha = null;
export function texturaManchas() {
  if (mancha) return mancha;
  const N = 512, datos = new Uint8Array(N * N * 4);
  let s = 28976;
  const azar = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
  const ruido = celdas => {
    const v = Float32Array.from({ length: celdas * celdas }, azar), sale = new Float32Array(N * N);
    const suave = t => t * t * (3 - 2 * t);
    for (let y = 0; y < N; y++) {
      const fy = (y * celdas) / N, j = Math.floor(fy), b = suave(fy - j), j0 = j * celdas, j1 = ((j + 1) % celdas) * celdas;
      for (let x = 0; x < N; x++) {
        const fx = (x * celdas) / N, i = Math.floor(fx), a = suave(fx - i), i1 = (i + 1) % celdas;
        sale[y * N + x] = (v[j0 + i] * (1 - a) + v[j0 + i1] * a) * (1 - b) + (v[j1 + i] * (1 - a) + v[j1 + i1] * a) * b;
      }
    }
    return sale;
  };
  const [grande, fino, tono, raya, raya2, brillo] = [64, 200, 37, 64, 170, 240].map(ruido);
  for (let i = 0; i < N * N; i++)
    datos.set([(grande[i] * 0.62 + fino[i] * 0.38) * 255, tono[i] * 255, (raya[i] * 0.7 + raya2[i] * 0.3) * 255, brillo[i] * 255], i * 4);
  mancha = new THREE.DataTexture(datos, N, N);
  mancha.wrapS = mancha.wrapT = THREE.RepeatWrapping;
  mancha.magFilter = THREE.LinearFilter;
  mancha.minFilter = THREE.LinearMipmapLinearFilter;
  mancha.generateMipmaps = true;
  mancha.needsUpdate = true;
  return mancha;
}
// Manchas grandes, escurridos de agua vieja, mugre en los rincones y brillo disparejo: nada queda parejo.
const DESGASTE = lejos => /* glsl */ `void desgasta(vec3 p, vec3 n, float so, inout vec3 c){ vec2 m=vec2(p.x+p.z*.7,p.y*1.1+(p.z-p.x)*.45); vec4 q=texture(uMan,m*.0052); float u=abs(n.x)>abs(n.z)?p.z:p.x, e=smoothstep(.50,.78,texture(uMan,vec2(u*.0297,p.y*.0020)).b)*(1.-smoothstep(.35,.6,abs(n.y)));
        vec3 k=mix(vec3(.64,.60,.55),vec3(1.24,1.23,1.20),smoothstep(.22,.74,q.r))*mix(vec3(1.10,1.,.86),vec3(.90,1.,1.07),q.g)*mix(vec3(1.),vec3(.50,.44,.38),e)*mix(vec3(.76,.69,.60),vec3(1.),smoothstep(.12,.62,so)); c*=mix(vec3(1.),k,uDes);
        ${lejos ? '' : 'float g=q.a, cerca=1.-smoothstep(25.,60.,distance(p,cameraPosition)); gR=clamp(gR*mix(1.,mix(.66,1.22,smoothstep(.25,.75,g))+.12*e,uDes*cerca),.08,1.);'} }
      // lampara de papel: el foco se adivina al centro y la orilla se pone roja
      void papel(vec3 p, vec3 n, float so, vec3 col, float f, inout vec3 c){ float k=pow(clamp(dot(n,normalize(cameraPosition-p)),0.,1.),1.5); float arruga=.86+.28*vn(vec2(p.x+p.z,p.y)*vec2(9.,31.)); c=col*col*.22; gR=.9; vec3 orilla=col*col*vec3(.95,.55,.42); gE=mix(orilla*.55,mix(col*col,col,.6)*2.1,k*k)*(.55+f*.17)*arruga*mix(.45,1.,so)*mix(.35,1.,uNoche); }`;
// tela delgada: del lado de la sombra se ve encendida por el sol
const TELAS = (capa, n) =>
  capa < 0
    ? ''
    : `if(uAbierto>.5&&tabA[vMa].w<.5&&abs(tabB[vMa].x-${capa.toFixed(1)})<.5){ float nl=dot(nMundo,-dSol); if(nl<.1) reflectedLight.directDiffuse+=cSol*RECIPROCAL_PI*diffuseColor.rgb*asoma(vMundo,.10)*.42*smoothstep(.1,-.45,nl); }`;

export function materialUniversal(zona, lejano, lejos = false, tela = -1) {
  const material = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide });
  material.name = 'universal';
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
  return iluminar(material, {
    glsl: GLSL_EXT,
    base: aire,
    clave: (lejos ? 'uniL' : 'uni') + lejano + '_' + tela,
    uniforms: zona.uT,
    traves: lejos ? '' : TELAS(tela, lejano),
    vert: `attribute vec2 mo; varying vec3 vNW; flat varying int vMa; uniform vec4 tabA[${lejano}]; uniform float uViento;\n`,
    vertAntes: `vMa=int(mo.x+.5); vec3 wind=vec3(0.); if(tabA[vMa].w>3.5&&tabA[vMa].w<4.5){ vec4 q=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nq=instanceMatrix*q;\n#endif\n float t=reloj*1.6; wind=vec3(sin(t+q.x*.35+q.z*.2)+.4*sin(t*2.7+q.y*1.9+q.x*2.),.25*sin(t*3.1+q.x*3.+q.z*2.),cos(t*.83+q.z*.4)*.6)*.045*uViento*min(1.,position.y*.3); }`,
    vertFin:
      'vOcl=mo.y; { vec3 q=objectNormal;\n#ifdef USE_INSTANCING\nmat3 im=mat3(instanceMatrix); q/=vec3(dot(im[0],im[0]),dot(im[1],im[1]),dot(im[2],im[2])); q=im*q;\n#endif\nvNW=normalize(q); } vMundo+=wind; gl_Position=projectionMatrix*viewMatrix*vec4(vMundo,1.);',
    frag:
      CABEZA +
      `uniform float reloj; flat varying int vMa; varying vec3 vNW; uniform vec4 tabA[${lejano}],tabB[${lejano}],tabC[${lejano}]; uniform float uDes; uniform sampler2D uMan; vec3 gN,gE; float gR,gM;
      ${DESGASTE(lejos)}
      // fachadas: ventanas con cuarto adentro, encendidas segun la hora
      void fachada(vec3 p, vec3 n, float tipo, vec3 lu, inout vec3 c, inout vec3 N){ if(abs(n.y)>.6) return; bool ex=abs(n.x)>abs(n.z); vec2 q=vec2(ex?p.z:p.x,p.y); vec2 t=tipo<.5?vec2(1.5,3.6):tipo<1.5?vec2(2.6,3.2):tipo<2.5?vec2(2.1,2.1):vec2(.8,7.2); vec2 id=floor(q/t), f=fract(q/t); id+=ex?vec2(n.x>0.?31.:67.,0.):vec2(n.z>0.?113.:151.,0.); float h=h1(id), h3=h1(id*1.7+3.); vec2 a=tipo<.5?vec2(.05,.16):tipo<1.5?vec2(.14+.12*h,.22):tipo<2.5?vec2(.13):vec2(.16,.05), b=1.-a; if(tipo>.5&&tipo<1.5&&h3>.8) b.x=.62; vec2 fw=fwidth(q/t)*.8+.004; float w; if(tipo>1.5&&tipo<2.5){ vec2 k=abs(f-.5)-.22; w=1.-smoothstep(.16,.16+fw.x,length(max(k,0.))); } else { vec2 s=smoothstep(a-fw,a+fw,f)*(1.-smoothstep(b-fw,b+fw,f)); w=s.x*s.y; }
        float lj=smoothstep(.22,.6,max(fw.x,fw.y)); w=mix(w,(b.x-a.x)*(b.y-a.y),lj); vec3 vd=normalize(p-cameraPosition); vec2 vt=vec2(ex?vd.z:vd.x,vd.y)/max(abs(ex?vd.x:vd.z),.2); vec2 r=(f-.5)+vt*vec2(.55,.32)*(.5+.5*h3); float fondo=smoothstep(.75,.2,max(abs(r.x),abs(r.y))); float piso=h1(vec2(id.y,3.)); float um=mix(.93,.42,uNoche); float on=mix(step(um-.18*step(.8,piso),h),1.-um,lj); fondo=mix(fondo,.6,lj); vec3 li=mix(lu,lu*vec3(.7,.9,1.25),step(.8,h3))*(.35+.9*fondo)*mix(.5+.8*fract(h*37.),.9,lj); 
        if(tipo>.5&&tipo<1.5){ c*=mix(.82+.36*h3,1.,lj); if(f.y<a.y&&h3>.35) c*=mix(.55,1.,lj); } vec3 vidrio=vec3(.012,.016,.02)+lu*.02*fondo; c=mix(c,vidrio,w*(1.-lj*.35)); gR=mix(gR,.09,w*(1.-lj*.5)); gE+=li*on*w*mix(.30,1.05,uNoche); if(w<.5) N=normalize(N+(ex?vec3(0.,0.,1.):vec3(1.,0.,0.))*(smoothstep(a.x,a.x-.05,f.x)-smoothstep(b.x,b.x+.05,f.x))*.0); }`,
    color:
      L(`vec3 nT=normalize(vNW+vec3(1e-4,2e-4,0.)); if(!gl_FrontFacing) nT=-nT; vec4 A=tabA[vMa],Bt=tabB[vMa]; gE=vec3(0.); gN=nT; gR=.6; gM=Bt.y; float so=sqrt(clamp(vOcl,0.,1.)); uOcl=mix(.22,1.,so); vec3 c;
        if(A.w<.5||(A.w>2.5&&A.w<3.5)){ vec3 wT=pow(abs(nT),vec3(6.)); wT/=wT.x+wT.y+wT.z; vec3 p=vMundo*.25; vec3 a=texture(tD,vec3(p.zy,Bt.x)).agb,b=texture(tD,vec3(p.xz,Bt.x)).agb,d=texture(tD,vec3(p.xy,Bt.x)).agb; c=texture(tC,vec3(p.zy,Bt.x)).rgb*wT.x+texture(tC,vec3(p.xz,Bt.x)).rgb*wT.y+texture(tC,vec3(p.xy,Bt.x)).rgb*wT.z; if(Bt.z>0.){ float l=dot(c,vec3(.2126,.7152,.0722))*Bt.z; c=A.rgb*mix(l,1.,.25); } gR=a.b*wT.x+b.b*wT.y+d.b*wT.z; gN=aplT(nT,wT,a,b,d); c*=mix(.8,1.18,texture(tD,vec3(vMundo.xz*.031+vMundo.y*.047,Bt.x)).b); desgasta(vMundo,nT,so,c);
          c*=1.-.35*smoothstep(1.6,0.,vMundo.y-suelo(vMundo.xz))*step(0.,vMundo.y-suelo(vMundo.xz)+.6)*uAbierto; if(A.w>2.5) fachada(vMundo,nT,Bt.w,tabC[vMa].rgb,c,gN); }
        else if(A.w<1.5){ c=vec3(0.); gE=A.rgb*Bt.w*mix(.55,1.,uNoche); if(tabC[vMa].w>.5) papel(vMundo,nT,so,A.rgb,Bt.w,c); } else if(A.w>5.5){ float u=(abs(nT.x)>abs(nT.z)?vMundo.z:vMundo.x); float s=vn(vec2(u*3.1,vMundo.y*.35+reloj*2.6))*.6+vn(vec2(u*9.,vMundo.y*.9+reloj*5.))*.4; if(nT.y>.6){ s=vn(vMundo.xz*1.1+reloj*.5)*.6+vn(vMundo.xz*2.9-reloj*.7)*.4; c=A.rgb*(.8+.4*s); } else c=mix(A.rgb,vec3(.86,.93,.95),smoothstep(.42,.8,s)); gR=.18; gN=normalize(nT+vec3(s-.5,0.,s-.5)*.6); }
        else if(A.w<2.5){ c=A.rgb*.35; gE=A.rgb*Bt.w*mix(.03,1.,uNoche); }
        else { c=A.rgb*(.72+.5*h1(floor(vMundo.xz*1.3)+floor(vMundo.y*1.7))); gR=.62; if(dot(gN,cameraPosition-vMundo)<0.) c*=.9; float tr=pow(max(dot(normalize(vMundo-cameraPosition),-dSol),0.),3.); gE=A.rgb*cSol*tr*.045*uAbierto; }
        c*=mix(.6,1.,so); float mo=uMoja*smoothstep(.55,.9,nT.y); c*=1.-mo*.3; gR=mix(gR,.12,mo*.8); diffuseColor.rgb=c; if(vMundo.y<uAbre&&gE.r>gE.b*3.) gE=vec3(1.,.72,.42)*gE.r*.9; if(vMundo.y<uAbre&&length(vMundo.xz)>44.15) gE+=c*vec3(1.,.60,.28)*.55; gE*=hayLuz(vMundo); gE+=vec3(1.,.62,.30)*7.*smoothstep(1.6,0.,abs(vMundo.y-uAbre));`),
    normal: 'normal=normalize((viewMatrix*vec4(gN,0.)).xyz);',
    rug: 'float roughnessFactor=clamp(gR,.13,1.);',
    met: 'float metalnessFactor=gM;',
    brillo: `totalEmissiveRadiance+=gE*uPrende+diffuseColor.rgb*cHor*uAbierto*${(zona.z.suelo?.bandas ? 0.3 : 0.03).toFixed(3)};`,
  });
}

export function materialVidrio(zona, N) {
  const material = new THREE.MeshStandardMaterial({
    roughness: 0.05,
    transparent: true,
    opacity: 0.32,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  material.name = 'vidrio';
  return iluminar(material, {
    glsl: GLSL_EXT,
    base: aire,
    clave: 'vid' + N,
    uniforms: zona.uT,
    vert: 'attribute vec2 mo; flat varying int vMa;\n',
    vertFin: 'vMa=int(mo.x+.5);',
    frag: `flat varying int vMa; uniform vec4 tabA[${N}];`,
    color:
      'diffuseColor.rgb=tabA[vMa].rgb*.6; { vec3 vv=normalize(cameraPosition-vMundo); float fr=1.-abs(dot(vv,normalize(cross(dFdx(vMundo),dFdy(vMundo))))); diffuseColor.a=mix(.16,.82,fr*fr)*mix(.25,1.,hayLuz(vMundo))*step(uAbre,vMundo.y); }',
  });
}

export function armaSondas(zona, datos, luz) {
  const sonda = datos.sondas || { n: [2, 2, 2], min: [-1, -1, -1], max: [1, 1, 1] };
  const [nx, ny, nz] = sonda.n;
  let valores;
  if (luz) {
    valores = new Uint16Array(luz);
  } else {
    valores = new Uint16Array(nx * 6 * ny * nz * 4);
    for (let i = 3; i < valores.length; i += 4) {
      valores[i] = THREE.DataUtils.toHalfFloat(0.9);
    }
  }
  const luzMin = { raices: [0.066, 0.05, 0.038] }[datos.id];
  if (luz && luzMin) {
    const util = THREE.DataUtils;
    for (let i = 0; i < valores.length; i++) {
      if (i % 4 < 3) {
        valores[i] = util.toHalfFloat(Math.hypot(util.fromHalfFloat(valores[i]), luzMin[i % 4]));
      }
    }
  }
  if (datos.id === 'superficie') {
    for (let i = 3; i < valores.length; i += 4) {
      valores[i] = THREE.DataUtils.toHalfFloat(Math.max(0.42, THREE.DataUtils.fromHalfFloat(valores[i])));
    }
  }
  /* la sombra de la calle recibe algo de cielo rebotado */ const textura = new THREE.Data3DTexture(
    valores,
    nx * 6,
    ny,
    nz,
  );
  textura.format = THREE.RGBAFormat;
  textura.type = THREE.HalfFloatType;
  textura.minFilter = textura.magFilter = THREE.LinearFilter;
  textura.unpackAlignment = 1;
  textura.needsUpdate = true;
  zona.tS = textura;
  aire.tSondas.value = textura;
  aire.sMin.value.fromArray(sonda.min);
  aire.sTam.value.fromArray(sonda.max).sub(aire.sMin.value);
  aire.sN.value.set(nx, ny, nz);
  aire.uSonS.value = datos.sondaSuelo ? 1 : 0;
}
