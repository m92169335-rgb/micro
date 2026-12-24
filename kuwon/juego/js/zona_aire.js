// Agua, polvo, nieve, vapor y nubes.
import * as THREE from 'three';
import { iluminar } from './luz.js';
import { aire, GLSL_EXT } from './cielo.js';
import { reflejo } from './mundo.js';
import { hex, uv } from './zona_comun.js';

// ---------- agua
export function armaAgua(zona, datos) {
  aire.uAgua.value = datos.agua;
  const geometria = new THREE.PlaneGeometry(
    datos.mar || (datos.lejos?.lado ?? datos.lado),
    datos.mar || (datos.lejos?.lado ?? datos.lado),
  );
  geometria.rotateX(-Math.PI / 2);
  const colores = datos.aguaColor || ['0b3a40', '2f8f8a'];
  const color = i => {
    const k = hex(colores[i]);
    return `vec3(${k.r.toFixed(4)},${k.g.toFixed(4)},${k.b.toFixed(4)})`;
  };
  const olas = (datos.olas ?? 1).toFixed(2);
  const material = iluminar(
    Object.assign(new THREE.MeshStandardMaterial({ roughness: 0.06, transparent: true }), { name: 'agua' }),
    {
      glsl: GLSL_EXT,
      base: aire,
      clave: 'mar' + datos.id,
      uniforms: reflejo,
      frag: 'uniform sampler2D tRef;uniform mat4 mRef;uniform float uHay,reloj; float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);} float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);} float on(vec2 p){float t=reloj; return vn(p*.23+vec2(t*.22,t*.1))*1.6+vn(p*.71-vec2(t*.35,-t*.2))*.62+vn(p*1.9+vec2(t*.6,t*.4))*.20+vn(p*5.1-t*.9)*.06;} vec3 wN; float gA;',
      color: `float hs=suelo(vMundo.xz); float fu=step(max(abs(vMundo.x),abs(vMundo.z)),uLado*.5); float pr=mix(30.,max(uAgua-hs,0.),fu); float dd=distance(vMundo,cameraPosition); vec2 q=vMundo.xz; float e=.06+dd*.004; float h=on(q); float at=${olas}/(1.+dd*.012); wN=normalize(vec3((h-on(q+vec2(e,0.)))/e*.42*at,1.,(h-on(q+vec2(0.,e)))/e*.42*at)); diffuseColor.rgb=mix(${color(1)},${color(0)},1.-exp(-pr*.55)); float es=smoothstep(.55,.0,pr+.22*sin(reloj*.9+vn(q*.4)*7.)-.12)*smoothstep(.25,.75,vn(q*3.+reloj*.3)+.25)*fu; ${datos.olas > 1.5 ? 'es=max(es,smoothstep(1.62,2.0,h)*.55*smoothstep(700.,40.,dd));' : ''} diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.85),es); diffuseColor.a=mix(clamp(1.-exp(-pr*1.5),.0,.97),1.,max(es,smoothstep(20.,200.,dd)*step(.05,pr)));`,
      normal: 'normal=normalize((viewMatrix*vec4(wN,0.)).xyz);',
      reflejo:
        '{ vec4 qR=mRef*vec4(vMundo,1.); iblRadiance=mix(iblRadiance,textureLod(tRef,qR.xy/qR.w+wN.xz*.16,.4).rgb,uHay); kEsp=1.; }',
    },
  );
  const malla = new THREE.Mesh(geometria, material);
  malla.position.y = datos.agua;
  malla.frustumCulled = false;
  malla.renderOrder = 2;
  zona.grupo.add(malla);
  zona.agua = malla;
  zona.piso.push(malla);
}

// ---------- clima
export function armaClima(zona, datos) {
  zona.cl = {
    tipo:
      datos.clima === 'lluvia' ? 'nada' : datos.clima || 'nada' /* sin lluvia: asi lo pidio el director */,
    f: 0,
    meta: 0,
    t: 20,
  };
  const niebla = datos.niebla || [0.00042, 0.012];
  aire.uDens.value = zona.d0 = niebla[0];
  aire.uCaida.value = niebla[1];
  aire.uNube.value = zona.n0 = datos.nube ?? 0.42;
  aire.uMoja.value = datos.mojado || 0;
  if (datos.agua === undefined) {
    aire.uAgua.value = -1e4;
  }
  if (zona.cl.tipo === 'nada') {
    return;
  }
  const raya = zona.cl.tipo === 'lluvia';
  const cuantos = raya ? 5200 : 3600;
  const semillas = new Float32Array(cuantos * 2 * 4);
  for (let i = 0; i < cuantos; i++) {
    const p = [Math.random(), Math.random(), Math.random()];
    semillas.set([...p, 0, ...p, 1], i * 8);
  }
  const geometria = new THREE.BufferGeometry();
  geometria.setAttribute('position', new THREE.BufferAttribute(semillas, 4));
  const estilos = {
    lluvia: ['vec3(1.2,-13.,.6)', 'vec3(.62,.70,.78)', 0.24],
    nieve: ['vec3(.5,-1.1,.3)', 'vec3(.95)', 0.8],
    polvo: ['vec3(6.,-.25,1.5)', 'vec3(.80,.55,.34)', 0.35],
    esporas: ['vec3(.25,.12,.1)', 'vec3(.95,.85,.45)', 0.7],
    ceniza: ['vec3(.6,-.4,.3)', 'vec3(.55,.53,.5)', 0.6],
    bruma: ['vec3(4.,-.2,1.)', 'vec3(.85,.9,.95)', 0.15],
  }[zona.cl.tipo] || ['vec3(0.,-1.,0.)', 'vec3(1.)', 0.5];
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { ...aire, f: uv(0) },
    vertexShader: `attribute vec4 position4; uniform float reloj,f; varying float a; void main(){ vec3 v=${estilos[0]}, B=vec3(26.,16.,26.); vec4 P=position4; vec3 p=P.xyz*B+v*reloj*(.8+.4*P.x)+vec3(sin(reloj*.7+P.z*40.),0.,cos(reloj*.6+P.x*40.))*${raya ? '0.' : '.4'}; p=mod(p-cameraPosition,B)-B*.5+cameraPosition; p+=v*P.w*.032*${raya ? '1.' : '0.'}; vec4 q=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*q; a=step(P.y*.97+.03*P.x,f)*smoothstep(13.,6.,-q.z)*smoothstep(.4,1.2,-q.z); gl_PointSize=clamp(26./-q.z,1.5,7.); }`,
    fragmentShader: `varying float a; ${GLSL_EXT} void main(){ float k=a*${estilos[2].toFixed(2)}; ${raya ? '' : 'k*=smoothstep(.5,.15,length(gl_PointCoord-.5));'} gl_FragColor=vec4(${estilos[1]}*(cAlto*.6+cHor*.6+cSol*.03+uLamp*.05),k); }`,
  });
  geometria.setAttribute('position4', geometria.attributes.position);
  const malla = raya ? new THREE.LineSegments(geometria, material) : new THREE.Points(geometria, material);
  malla.frustumCulled = false;
  malla.renderOrder = 6;
  malla.visible = false;
  zona.grupo.add(malla);
  zona.gotas = malla;
  zona.lejos.push(malla);
  if (datos.climaYa) {
    zona.cl.f = zona.cl.meta = datos.climaYa;
  }
}

// ---------- columnas de vapor: [x, y, z, ancho, alto]
export function armaVapor(zona, lugares) {
  const porLugar = 16;
  const geometria = new THREE.InstancedBufferGeometry();
  const semillas = new Float32Array(lugares.length * porLugar * 4);
  const centros = new Float32Array(lugares.length * porLugar * 3);
  lugares.forEach((v, i) => {
    for (let k = 0; k < porLugar; k++) {
      semillas.set([v[0], v[1], v[2], v[3]], (i * porLugar + k) * 4);
      centros.set([v[4], k / porLugar, (i * 7.31 + k * 3.77) % 1], (i * porLugar + k) * 3);
    }
  });
  geometria.setAttribute(
    'position',
    new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3),
  );
  geometria.setIndex([0, 1, 2, 0, 2, 3]);
  geometria.setAttribute('va', new THREE.InstancedBufferAttribute(semillas, 4));
  geometria.setAttribute('vb', new THREE.InstancedBufferAttribute(centros, 3));
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: aire,
    vertexShader:
      'attribute vec4 va;attribute vec3 vb;uniform float reloj,uViento;varying vec2 u;varying float f,s,al;varying vec3 w;void main(){float t=fract(vb.y+reloj*(7./(vb.x+20.))*(.8+.4*vb.z));f=t;s=vb.z;u=position.xy;vec3 p=va.xyz+vec3(t*t*vb.x*.35*uViento+sin(vb.z*40.)*va.w*.3*t,t*vb.x,cos(vb.z*50.)*va.w*.3*t+t*t*vb.x*.12);float r=va.w*(.55+t*1.7);float a=vb.z*6.3+t*.7;mat2 R=mat2(cos(a),sin(a),-sin(a),cos(a));vec4 q=viewMatrix*vec4(p,1.);al=smoothstep(r*.4,r*1.6,-q.z);q.xy+=R*position.xy*r;w=p+vec3(0.,position.y*r,0.);gl_Position=projectionMatrix*q;}',
    fragmentShader: `varying vec2 u;varying float f,s,al;varying vec3 w; ${GLSL_EXT} float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);} float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);} void main(){float d=length(u);float n=vn(u*2.2+s*30.)*.6+vn(u*5.+s*70.)*.4;float a=smoothstep(1.,.15,d+n*.55-.2)*smoothstep(0.,.08,f)*(1.-f)*(1.-f)*.55*al;if(a<.004)discard;vec3 c=uAbierto*(cAlto*.45+cHor*.4+cSol*.055*(.5+.5*u.y*sign(-dSol.y)))+(uAbierto<.5?sondaMedia(w)*1.4:vec3(0.));float dd=distance(w,cameraPosition);c=mix(c,cBruma,uAbierto*niebla(dd,cameraPosition.y,(w.y-cameraPosition.y)/dd));gl_FragColor=vec4(c,a);}`,
  });
  const malla = new THREE.Mesh(geometria, material);
  malla.frustumCulled = false;
  malla.renderOrder = 5;
  zona.grupo.add(malla);
  zona.vap = malla;
  zona.sueltos.push(malla);
}

// ---------- mar de nubes bajo la ciudad celestial
export function armaNubes(zona, y) {
  const lados = 220;
  const posiciones = [];
  const indices = [];
  for (let j = 0; j <= lados; j++) {
    for (let i = 0; i <= lados; i++) {
      const e = v => {
        const s = (v / lados) * 2 - 1;
        return Math.sign(s) * (Math.abs(s) * 500 + Math.abs(s) ** 4 * 8500);
      };
      posiciones.push(e(i), 0, e(j));
    }
  }
  for (let j = 0; j < lados; j++) {
    for (let i = 0; i < lados; i++) {
      const v = j * (lados + 1) + i;
      indices.push(v, v + lados + 1, v + 1, v + 1, v + lados + 1, v + lados + 2);
    }
  }
  const geometria = new THREE.BufferGeometry();
  geometria.setAttribute('position', new THREE.Float32BufferAttribute(posiciones, 3));
  geometria.setIndex(indices);
  const ruido =
    'uniform float reloj; float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);} float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);} float nu(vec2 p){p+=reloj*vec2(1.6,.5);float b=vn(p*.0016)*62.,s=0.,a=34.,k=.0065;for(int i=0;i<OCT;i++){float n=1.-abs(vn(p*k+b*.01)*2.-1.);s+=a*n*n;a*=.47;k*=2.13;}return b+s;}';
  const material = new THREE.ShaderMaterial({
    uniforms: aire,
    vertexShader:
      '#define OCT 4\n' +
      ruido +
      'varying vec3 w;void main(){vec3 p=position;p.xz+=floor(cameraPosition.xz/20.)*20.;p.y+=' +
      y.toFixed(1) +
      '+nu(p.xz)-60.;w=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',
    fragmentShader:
      '#define OCT 7\nvarying vec3 w; ' +
      GLSL_EXT.replace('uniform vec3 rCas', 'uniform vec3 rCas') +
      ruido +
      'void main(){float d=distance(w,cameraPosition),e=2.+d*.012;float h=nu(w.xz);vec3 n=normalize(vec3(h-nu(w.xz+vec2(e,0.)),e*1.15,h-nu(w.xz+vec2(0.,e))));float l=dot(n,-dSol)*.5+.5,hu=smoothstep(25.,105.,h);vec3 v=normalize(w-cameraPosition);float sm=1.;vec3 q=(mCas[2]*vec4(w,1.)).xyz;if(all(greaterThan(q,vec3(0.)))&&all(lessThan(q,vec3(1.))))sm=step(q.z-.002,texture(tCas[2],q.xy).r);vec3 c=(cAlto*.55+cHor*.35)*(.55+.45*hu)+cSol*.17*l*l*(.35+.65*hu)*(.35+.65*sm)+cSol*.05*pow(max(dot(v,-dSol),0.),4.)*hu;c=mix(c,bruma(v),1.-exp(-d*.00016));gl_FragColor=vec4(c,1.);}',
  });
  const malla = new THREE.Mesh(geometria, material);
  malla.frustumCulled = false;
  zona.grupo.add(malla);
  zona.sueltos.push(malla);
}
