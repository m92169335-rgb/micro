// Materiales, cielo, lluvia y acabado de película.
import * as THREE from 'three';
const S = 256; export const cielo = { lo: { value: new THREE.Vector3(.47, .50, .485) }, hi: { value: new THREE.Vector3(.17, .205, .225) }, gl: { value: new THREE.Vector3(.52, .47, .36) }, gd: { value: new THREE.Vector3(-.35, .20, -1) }, nub: { value: 1 } };
function detailTexture() {
  const d = new Uint8Array(S * S * 4), rnd = (x, y, s) => { const h = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return h - Math.floor(h); };
  const vn = (x, y, px, py, s) => { const X = Math.floor(x), Y = Math.floor(y); let u = x - X, v = y - Y; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const r = (a, b) => rnd(((a % px) + px) % px, ((b % py) + py) % py, s); return (r(X, Y) * (1 - u) + r(X + 1, Y) * u) * (1 - v) + (r(X, Y + 1) * (1 - u) + r(X + 1, Y + 1) * u) * v; };
  const fbm = (x, y, px, py, o, s) => { let a = 0, k = .5; for (let i = 0; i < o; i++) { a += k * vn(x * px, y * py, px, py, s + i); px *= 2; py *= 2; k *= .5; } return a / (1 - .5 ** o); };
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const x = i / S, y = j / S, k = (j * S + i) * 4;
    d[k] = 255 * fbm(x, y, 4, 4, 6, 1); d[k + 1] = 255 * fbm(x, y, 32, 32, 3, 9);
    const w = fbm(x, y, 2, 5, 3, 33), g = fbm(x, y, 2, 48, 3, 20); d[k + 2] = 255 * Math.min(1, Math.max(0, g * .65 + (Math.sin((y * 9 + w * 3) * 6.283) * .5 + .5) * .35));
    const t = 40, a = Math.sin(x * t * 6.283) * .5 + .5, b = Math.sin(y * t * 6.283) * .5 + .5, o = (Math.floor(x * t) + Math.floor(y * t)) % 2; d[k + 3] = 255 * Math.min(1, (o ? a : b) * .75 + .25 * vn(x * 64, y * 64, 64, 64, 50)); }
  const t = new THREE.DataTexture(d, S, S); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t;
}
export const shared = { uT: { value: 0 }, uD: { value: null } };
// kind: canal del relieve; scale: repeticiones por metro; bump: metros de relieve; wear: desgaste
const KIND = {
  lodo: { ch: 0, scale: .42, bump: .017, rough: .92, tint: [.92, .86, .78], wear: 0 }, madera: { ch: 2, scale: 2.2, bump: .0035, rough: .86, tint: [1, .95, .88], wear: .5 }, fierro: { ch: 1, scale: 1.8, bump: .0007, rough: .52, tint: [1, 1, .97], wear: 1, metal: .15 },
  lona: { ch: 0, scale: 1.1, bump: .0035, rough: .66, tint: [.95, 1, .86], wear: .3 }, yute: { ch: 3, scale: 4.2, bump: .0022, rough: .95, tint: [.92, .86, .74], wear: .6 }, hoja: { ch: 0, scale: 3, bump: 0, rough: .62, tint: [.9, 1, .8], wear: 0 }, copa: { ch: 0, scale: 3, bump: 0, rough: .97, tint: [.9, 1, .8], wear: 0 },
  piel: { ch: 1, scale: 6, bump: .00018, rough: .58, tint: [.66, .60, .56], wear: 0 }, tela: { ch: 3, scale: 7, bump: .0009, rough: .88, tint: [.80, .86, .72], wear: .4 }, culata: { ch: 2, scale: 5, bump: .0005, rough: .44, tint: [.85, .74, .62], wear: .35 }, arma: { ch: 1, scale: 7, bump: .00025, rough: .36, tint: [.9, .95, 1], wear: 1, metal: .75 }, papel: { ch: 1, scale: 4, bump: .0004, rough: .9, tint: [1, .97, .9], wear: 0 }, paja: { ch: 2, scale: 3.2, bump: .003, rough: .95, tint: [1, .95, .85], wear: .2 }, yeso: { ch: 1, scale: 1.3, bump: .0022, rough: .93, tint: [1, .97, .92], wear: .15 }, piso: { ch: 0, scale: .8, bump: .009, rough: .95, tint: [1, .97, .92], wear: .1 }, barro: { ch: 1, scale: 3, bump: .001, rough: .6, tint: [1, .95, .9], wear: .2 }, barniz: { ch: 2, scale: 2.6, bump: .0004, rough: .38, tint: [1, .95, .9], wear: .2 }, avion: { ch: 1, scale: 2.4, bump: .0004, rough: .62, tint: [1, 1, .97], wear: .7, metal: .1 }, pintura: { ch: 1, scale: 3, bump: .0006, rough: .55, tint: [1, .99, .96], wear: .25 }, vidrio: { ch: 1, scale: 3, bump: 0, rough: .12, tint: [1, 1, 1], wear: 0 }, oro: { ch: 1, scale: 9, bump: 0, rough: .28, tint: [1, 1, 1], wear: 0, metal: 1 } };
export function material(kind, wind = false) {
  const k = KIND[kind], m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: k.rough, metalness: k.metal || 0, side: kind === 'hoja' || kind === 'avion' || kind === 'lona' || kind === 'tela' ? THREE.DoubleSide : THREE.FrontSide });
  m.onBeforeCompile = s => {
    s.uniforms.uT = shared.uT; s.uniforms.uD = shared.uD; const ch = 'rgba'[k.ch], f = n => n.toFixed(5), mud = kind === 'lodo';
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO; varying vec3 vON; uniform float uT;').replace('#include <begin_vertex>', `#include <begin_vertex>
      vO = position; vON = normal; ${wind ? `
      #ifdef USE_INSTANCING
        vec3 wp = instanceMatrix[3].xyz;
      #else
        vec3 wp = vec3(0.);
      #endif
      float ww = min(position.y*position.y, .30); transformed.x += ww*(sin(uT*1.7+wp.x*.8+wp.z*.5)*.22+sin(uT*4.3+wp.z*2.)*.07); transformed.z += ww*cos(uT*1.3+wp.x)*.12;` : ''}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vO; varying vec3 vON; uniform float uT; uniform sampler2D uD; float gRough; float gWear;
      vec4 tri(vec3 p, vec3 w){ return texture2D(uD,p.zy)*w.x + texture2D(uD,p.xz)*w.y + texture2D(uD,p.xy)*w.z; }
      float ring1(vec2 p, float t){ vec2 c=floor(p), f=fract(p)-.5; float h=fract(sin(dot(c,vec2(12.9,78.2)))*43758.5); float a=fract(t+h); float r=length(f+.3*(vec2(fract(h*7.),fract(h*13.))-.5)); return sin((r-a*.42)*34.)*smoothstep(.10,.0,abs(r-a*.42))*(1.-a)*smoothstep(0.,.1,a); }
      float ring(vec2 p){ return ring1(p*2.6,uT*1.1)+ring1(p*4.1+3.,uT*1.4)*.7; }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      vec3 bw = pow(abs(normalize(vON)), vec3(4.)); bw /= bw.x+bw.y+bw.z; vec3 q = vO*${f(k.scale)};
      vec4 d1 = tri(q,bw), d2 = tri(q*3.7+.37,bw), d0 = tri(q*.31+.71,bw); float hh = d1.${ch}*.7 + d2.g*.3;
      diffuseColor.rgb *= vec3(${k.tint.map(f)}) * (.52 + .55*d0.r + .42*(d1.${ch}-.42) + .28*(d2.r-.5) + .20);
      float up = clamp(normalize(vON).y,0.,1.); gWear = ${f(k.wear)}*smoothstep(.60,.74,d2.r*.55+d1.r*.55); 
      diffuseColor.rgb = mix(diffuseColor.rgb, ${kind === 'arma' || kind === 'fierro' ? 'vec3(.13,.115,.10)' : 'diffuseColor.rgb*1.5+.012'}, gWear*.6);
      diffuseColor.rgb *= 1. - .38*smoothstep(.45,.75,d0.r)*(1.-up);      // escurridos y mugre
      gRough = ${f(k.rough)} + .35*(d2.r-.5) - .16*up*smoothstep(.4,.7,d1.r);
      ${mud ? `float pud = smoothstep(.50,.40,d0.r*.55+.45*clamp(vO.y*6.+.55,0.,1.)) * smoothstep(.35,.12,diffuseColor.g/max(diffuseColor.r,.001)-.72); diffuseColor.rgb *= mix(1.,.36,pud); gRough = mix(gRough-.06,.11,pud);` : ''}`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(gRough,.04,1.);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      ${k.bump ? `{ vec3 sx = dFdx(vViewPosition), sy = dFdy(vViewPosition); vec3 px = dFdx(q), py = dFdy(q); float s0 = hh, far = 1.;
        float hx = tri(q+px,bw).${ch}*.7+tri((q+px)*3.7+.37,bw).g*.3 - s0, hy = tri(q+py,bw).${ch}*.7+tri((q+py)*3.7+.37,bw).g*.3 - s0; float amp = ${f(k.bump * 4)}${mud ? '*(1.-pud)' : ''};
        
        vec3 R1 = cross(sy,normal), R2 = cross(normal,sx); float det = dot(sx,R1)*faceDirection; normal = normalize(abs(det)*normal - sign(det)*(hx*amp*R1 + hy*amp*R2)); ${mud ? 'float rd = pud*smoothstep(11.,3.,length(vViewPosition)); if (rd > .01) { float r0 = ring(vO.xz); vec2 gr = vec2(ring(vO.xz+vec2(.006,0.))-r0, ring(vO.xz+vec2(0.,.006))-r0)*rd; normal = normalize(normal + mat3(viewMatrix)*vec3(-gr.x,0.,-gr.y)*.55); }' : ''} }` : ''}`);
  };
  m.customProgramCacheKey = () => kind + wind; return m;
}
const SKY = `uniform vec3 lo,hi,gl,gd; uniform float nub; float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*45758.5);} float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);} float fb(vec2 p){float a=0.,k=.5;for(int i=0;i<5;i++){a+=k*n(p);p=p*2.03+7.;k*=.5;}return a;}
 vec3 sky(vec3 d,float t){float y=max(d.y,0.);vec2 u=d.xz/(y+.16);float c=fb(u*.9+t*.012),e=fb(u*2.6-t*.02+c*1.5);vec3 s=mix(lo,hi,smoothstep(0.,.55,y));s*=mix(1.,.62+.75*smoothstep(.25,.75,c*.65+e*.35),nub);float g=max(0.,dot(normalize(d),normalize(gd)));s+=gl*pow(g,5.)*(.5+.7*e);return mix(lo*.95,s,smoothstep(-.01,.12,d.y));}`;
export function sky(renderer, scene) {
  shared.uD.value = detailTexture();
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { uT: shared.uT, ...cielo }, vertexShader: 'varying vec3 d; void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 d; uniform float uT; ${SKY} void main(){gl_FragColor=vec4(sky(normalize(d),uT),1.);}` });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(180, 32, 20), m); dome.renderOrder = -1; const es = new THREE.Scene(); es.add(dome.clone()); const pm = new THREE.PMREMGenerator(renderer); let rt; dome.renueva = () => { const n = pm.fromScene(es, 0, .1, 400); scene.environment = n.texture; rt?.dispose(); rt = n; }; dome.renueva(); scene.environmentIntensity = .75; scene.add(dome); return dome;
}
export function rain(count, roof) {
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 0, 0, 1, 1, 0, -1, 1, 0]), 3)); const s = new Float32Array(count * 4); for (let i = 0; i < s.length; i++) s[i] = Math.random(); g.setAttribute('seed', new THREE.InstancedBufferAttribute(s, 4)); g.instanceCount = count;
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: shared.uT, cam: { value: new THREE.Vector3() }, roof: { value: new THREE.Vector4(...roof) } }, vertexShader: `attribute vec4 seed; uniform float uT; uniform vec3 cam; uniform vec4 roof; varying float a; void main(){ vec3 B=vec3(18.,9.,18.); vec3 v=vec3(1.1,-(9.+3.*seed.w),.5); vec3 p=seed.xyz*B+v*uT; p=mod(p-cam+B*.5,B)-B*.5+cam; float inR=step(roof.x,p.x)*step(p.x,roof.y)*step(roof.z,p.z)*step(p.z,roof.w)*step(p.y,1.9); vec3 d=normalize(v), e=normalize(cam-p), s=normalize(cross(d,e)); float L=.16+.14*seed.w; vec3 q=p+d*L*position.y+s*position.x*.0016*(1.+.25*length(cam-p)); a=(1.-inR)*smoothstep(.35,1.2,length(cam-p))*smoothstep(9.,5.,length(cam-p))*(.10+.10*seed.w); gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);}`, fragmentShader: 'varying float a; void main(){gl_FragColor=vec4(.62,.68,.70,a);}' });
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; return o;
}
export const Film = { uniforms: { tDiffuse: { value: null }, uT: shared.uT, uA: { value: 1 }, uMenu: { value: 1 } }, vertexShader: 'varying vec2 v; void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `varying vec2 v; uniform sampler2D tDiffuse; uniform float uT,uA,uMenu; float r(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
 void main(){ vec2 c=v-.5; float e=dot(c,c); vec2 o=c*e*.006; vec3 q=vec3(texture2D(tDiffuse,v+o).r,texture2D(tDiffuse,v).g,texture2D(tDiffuse,v-o).b); float l=dot(q,vec3(.3,.59,.11));
  q=mix(vec3(l),q,.86); q=mix(q*vec3(.93,1.01,.99),q*vec3(1.05,1.,.92),smoothstep(.15,.7,l)); q=mix(q,q*q*(3.-2.*q),.35)+vec3(.006,.009,.007); q*=1.-1.05*e*(1.+.4*uMenu);
  float g=r(floor(v*vec2(960.*uA,960.))+fract(floor(uT*24.)*.137)*91.)-.5; q+=g*.060*(1.-.6*l); q+=(r(v*917.+uT)-.5)/255.; gl_FragColor=vec4(q,1.);}` };

/* ---------- agua, humo y trazadoras (juego completo) ---------- */
export function agua(color = 0x1b2420) {
  const m = new THREE.MeshStandardMaterial({ color, roughness: .09, metalness: .0, transparent: true, opacity: .94 });
  m.onBeforeCompile = s => { s.uniforms.uT = shared.uT; s.uniforms.uD = shared.uD; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; uniform float uT; uniform sampler2D uD; float ola(vec2 p){return texture2D(uD,p*.05+uT*.006).r+.5*texture2D(uD,p*.17-uT*.011).r+.22*texture2D(uD,p*.6+uT*.02).g;}').replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n{float e=.12,o=ola(vW.xz);vec2 g=vec2(ola(vW.xz+vec2(e,0.))-o,ola(vW.xz+vec2(0.,e))-o)/e;float k=smoothstep(140.,4.,length(vViewPosition));normal=normalize(normal+mat3(viewMatrix)*vec3(-g.x,0.,-g.y)*(.10+.38*k));}'); };
  return m;
}
export class Humo {
  constructor(scene, max = 420) {
    this.n = max; this.i = 0; this.p = Array.from({ length: max }, () => ({ a: 9, L: 1, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, s: 1, g: 1, o: 0, c: [1, 1, 1] })); const g = this.g = new THREE.BufferGeometry(); for (const [k, n] of [['position', 3], ['q', 3], ['tono', 3]]) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(max * n), n).setUsage(THREE.DynamicDrawUsage));
    this.m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uD: shared.uD, alto: { value: 700 }, nieblaC: { value: new THREE.Color() }, nieblaD: { value: .01 } }, vertexShader: 'attribute vec3 q,tono; uniform float alto; varying vec3 vq,vt; varying float d; void main(){vq=q;vt=tono;vec4 m=modelViewMatrix*vec4(position,1.);d=-m.z;gl_Position=projectionMatrix*m;gl_PointSize=min(900.,q.x*alto/max(.3,d));}', fragmentShader: 'uniform sampler2D uD; uniform vec3 nieblaC; uniform float nieblaD; varying vec3 vq,vt; varying float d; void main(){vec2 p=gl_PointCoord-.5;float c=cos(vq.z),s=sin(vq.z);vec2 r=mat2(c,-s,s,c)*p;float n=texture2D(uD,r*.45+vq.z).r*.7+texture2D(uD,r*1.3+vq.z*2.).r*.5;float a=smoothstep(.5,.08,length(p)+(n-.55)*.42)*vq.y*smoothstep(.3,2.2,d);if(a<.004)discard;float l=.72+.5*(n-.5)-p.y*.5;float f=1.-exp(-nieblaD*nieblaD*d*d);gl_FragColor=vec4(mix(vt*l,nieblaC,f*.9),a);}' });
    this.o = new THREE.Points(g, this.m); this.o.frustumCulled = false; this.o.renderOrder = 5; scene.add(this.o);
  }
  echa(x, y, z, { v = [0, 1, 0], s = 1, g = 1, L = 4, o = .5, c = [.6, .6, .58], d = .3 } = {}) { const p = this.p[this.i++ % this.n], r = () => Math.random() - .5; Object.assign(p, { a: 0, L: L * (.7 + Math.random() * .6), x: x + r() * d * 2, y: y + r() * d, z: z + r() * d * 2, vx: v[0] + r() * d, vy: v[1] * (.7 + Math.random() * .6), vz: v[2] + r() * d, s, g, o, c, k: Math.random() * 6 }); }
  paso(dt) { const a = this.g.attributes.position.array, q = this.g.attributes.q.array, t = this.g.attributes.tono.array; this.p.forEach((p, i) => { p.a += dt; const u = p.a / p.L, j = i * 3; if (u >= 1) { q[j] = q[j + 1] = 0; return; } p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vy *= 1 - .25 * dt; a[j] = p.x; a[j + 1] = p.y; a[j + 2] = p.z; q[j] = p.s + p.g * p.a; q[j + 1] = p.o * Math.min(1, u * 8) * (1 - u) ** 1.3; q[j + 2] = p.k + p.a * .1; t[j] = p.c[0]; t[j + 1] = p.c[1]; t[j + 2] = p.c[2]; }); for (const k of ['position', 'q', 'tono']) this.g.attributes[k].needsUpdate = true; }
  limpia() { for (const p of this.p) p.a = 99; }
}
