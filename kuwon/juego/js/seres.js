// Multitudes: cada especie se dibuja en una sola llamada y la tarjeta grafica mueve sus huesos.
import * as THREE from 'three';
import { iluminar } from './luz.js';
import { aire, GLSL_EXT } from './cielo.js';
import { capa } from './zona.js';
const CAPAS = ['tela', 'porcelana', 'ocre_ind', 'acero_v', 'concha', 'corteza', 'marfil', 'goma_v', 'laca', 'bronce', 'madera', 'piedra'], uv = v => ({ value: v });
const PIEL = /* glsl */`uniform highp sampler2D tHuesos; attribute vec4 iA,iB,iC,iD,serB,serW;
vec4 fila(float f, float h, int r){ return texelFetch(tHuesos, ivec2(int(h+.5)*3+r, int(f+.5)), 0); }
void pose(float fr, out vec4 a, out vec4 b, out vec4 c){ float f=floor(fr), k=fr-f; a=b=c=vec4(0.); for(int i=0;i<3;i++){ float w=serW[i], h=serB[i]; if(w<=0.) continue; a+=w*mix(fila(f,h,0),fila(f+1.,h,0),k); b+=w*mix(fila(f,h,1),fila(f+1.,h,1),k); c+=w*mix(fila(f,h,2),fila(f+1.,h,2),k); } }
vec3 sPos, sNor; void mover(vec3 p, vec3 n){ if(serW.w>.02&&iD.w>0.){ float pa=floor(iD.w)/15., bo=fract(iD.w); if(serW.w<.45){ vec3 q=vec3(sign(p.x)*.0315,1.6985,.0765), r=p-q; float g=pa*.86, s=sin(g), k=cos(g); p=q+vec3(r.x,r.y*k-r.z*s,r.y*s+r.z*k); } else { float w=(serW.w-.5)*2.; p.y-=w*bo*.015; p.z-=w*bo*.005; } } vec4 a,b,c; pose(iB.x,a,b,c); if(iB.z>.002){ vec4 d,e,f; pose(iB.y,d,e,f); a=mix(a,d,iB.z); b=mix(b,e,iB.z); c=mix(c,f,iB.z); } vec4 q=vec4(p,1.); vec3 o=vec3(dot(a,q),dot(b,q),dot(c,q))*iB.w, m=vec3(dot(a.xyz,n),dot(b.xyz,n),dot(c.xyz,n)); o.y+=o.z*iD.x+o.x*iD.y; float s=sin(iA.w), k=cos(iA.w); sPos=vec3(o.x*k+o.z*s,o.y,-o.x*s+o.z*k)+iA.xyz; sNor=normalize(vec3(m.x*k+m.z*s,m.y,-m.x*s+m.z*k)+vec3(1e-5)); }
`;
// La luz entra en la piel y sale rojiza: en el borde de la sombra y a traves de lo delgado (orejas, dedos, telas).
const TRAVES = /* glsl */`int tq=int(vK.y+.5); bool piel=tq==1, tela=tq==0&&vK.x<.5&&vPar.y<.001; if(piel||tela){ float nl=dot(nMundo,-dSol);
  if(uAbierto>.5&&nl<.55){ float al=asoma(vMundo,.6); vec3 vq=normalize(cameraPosition-vMundo); float orilla=pow(1.-clamp(dot(nMundo,vq),0.,1.),3.)*pow(clamp(dot(vq,dSol),0.,1.),2.), franja=smoothstep(-.42,.06,nl)*(1.-smoothstep(.06,.55,nl));
    reflectedLight.directDiffuse+=cSol*RECIPROCAL_PI*diffuseColor.rgb*al*(piel?vec3(1.,.34,.20)*(franja*.17+orilla*.40):vec3(franja*.05+orilla*.30)); }
  if(piel) reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(1.,.42,.28)*sonda(vMundo,-nMundo)*.10*uOcl; }`;
let texturas = null;
async function tejidos(base) {
  if (texturas) return texturas; const N = 256, n = N * N * 4, C = new Uint8Array(n * CAPAS.length), D = new Uint8Array(C.length), med = await (await fetch(base + 'mundo/medias.json')).json();
  await Promise.all(CAPAS.map(async (k, i) => { (await capa(base, k)).forEach((s, q) => { const o = q ? D : C; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) for (let c = 0; c < 4; c++) { const a = (y * 2 * 512 + x * 2) * 4 + c; o[i * n + (y * N + x) * 4 + c] = (s[a] + s[a + 4] + s[a + 2048] + s[a + 2052]) >> 2; } }); }));
  const arr = (d, s) => { const t = new THREE.DataArrayTexture(d, N, N, CAPAS.length); t.format = THREE.RGBAFormat; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping; t.anisotropy = 4; if (s) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; };
  return texturas = { tC: uv(arr(C, 1)), tD: uv(arr(D)), med: uv(CAPAS.map(k => 1 / med[k])) };
}
/** Una tanda de copias con sus datos por persona. */
class Tanda {
  constructor(g) { this.g = g; this.cap = 0; this.n = 0; this.crecer(24); }
  crecer(c) { const v = this.d; this.d = [0, 1, 2, 3].map(() => new Float32Array(c * 4)); if (v) v.forEach((x, i) => this.d[i].set(x)); this.cap = c; if (v) this.g.dispose(); this.a = this.d.map((x, i) => { const a = new THREE.InstancedBufferAttribute(x, 4); a.setUsage(THREE.DynamicDrawUsage); this.g.setAttribute('i' + 'ABCD'[i], a); return a; }); }
  mete(e) { if (this.n === this.cap) this.crecer(this.cap * 2); const i = this.n++ * 4, [A, B, C, D] = this.d; A[i] = e.x; A[i + 1] = e.y; A[i + 2] = e.z; A[i + 3] = e.yaw; B[i] = e.clip.fila + e.f; B[i + 1] = e.b ? e.b.fila + e.fb : 0; B[i + 2] = e.b ? e.m : 0; B[i + 3] = e.esc; C.set(e.tin, i); D[i] = e.incl || 0; D[i + 1] = e.lado || 0; D[i + 2] = e.luz ?? 1; D[i + 3] = e.cara || 0; }
  listo() { this.g.instanceCount = this.n; for (const a of this.a) { a.clearUpdateRanges(); a.addUpdateRange(0, Math.max(4, this.n * 4)); a.needsUpdate = true; } }
}
export class Especie {
  static async cargar(base, n) {
    const [b, tex] = await Promise.all([fetch(`${base}seres/${n}.bin`).then(r => { if (!r.ok) throw new Error('falta ' + n); return r.arrayBuffer(); }), tejidos(base)]), L = new DataView(b).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, L))), o = 4 + L, s = new Especie(); Object.assign(s, { n, h, tex, alto: h.alto * (h.esc || 1), esc: h.esc || 1, ropa: h.ropa || {}, clips: {} });
    const J = h.huesos.length, W = J * 3; let H = 0; for (const c of h.clips) { c.fila = H; H += c.c + 1; } const LIBRES = { bultos: 24, trozos: 6 }[n] ?? (h.robot ? 6 : 0); s.libres = Array.from({ length: LIBRES }, (_, i) => H + i * 2); s.W = W; H += LIBRES * 2; const d = new Uint16Array(W * H * 4); for (const c of h.clips) { const src = new Uint16Array(b, o + c.o, c.c * J * 12); d.set(src, c.fila * W * 4); const f = c.ciclo ? 0 : c.c - 1; d.set(src.subarray(f * J * 12, (f + 1) * J * 12), (c.fila + c.c) * W * 4); c.dur = c.c / c.fps; c.vel *= s.esc; s.clips[c.n] = c; }
    const t = new THREE.DataTexture(d, W, H, THREE.RGBAFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; s.tH = uv(t); s.d = d;
    const geo = q => { const [v0, n] = q.v, dv = new DataView(b, o + v0, n * 28), u8 = new Uint8Array(b, o + v0, n * 28), P = new Float32Array(n * 3), N = new Int8Array(n * 3), O = new Uint8Array(n * 4), C = new Uint8Array(n * 4), K = new Uint8Array(n * 4), B = new Uint8Array(n * 4), P_ = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { const a = i * 28; for (let c = 0; c < 3; c++) { P[i * 3 + c] = q.min[c] + dv.getUint16(a + c * 2, true) / 65535 * q.ex[c]; N[i * 3 + c] = dv.getInt8(a + 8 + c); C[i * 4 + c] = u8[a + 12 + c]; } O[i * 4] = u8[a + 7]; O[i * 4 + 1] = u8[a + 11]; O[i * 4 + 2] = u8[a + 15]; for (let c = 0; c < 4; c++) { K[i * 4 + c] = u8[a + 16 + c]; B[i * 4 + c] = u8[a + 20 + c]; P_[i * 4 + c] = u8[a + 24 + c]; } }
      return { position: new THREE.BufferAttribute(P, 3), normal: new THREE.BufferAttribute(N, 3, true), serO: new THREE.BufferAttribute(O, 4, true), serC: new THREE.BufferAttribute(C, 4, true), serK: new THREE.BufferAttribute(K, 4), serB: new THREE.BufferAttribute(B, 4), serW: new THREE.BufferAttribute(P_, 4, true), i: new THREE.BufferAttribute(new Uint16Array(b.slice(o + q.i[0], o + q.i[0] + q.i[1] * 2)), 1) }; };
    const at = h.niveles.map(geo), nueva = a => { const g = new THREE.InstancedBufferGeometry(); for (const [k, v] of Object.entries(a)) k === 'i' ? g.setIndex(v) : g.setAttribute(k, v); g.instanceCount = 0; return new Tanda(g); };
    s.t = [nueva(at[0]), nueva(at[1]), nueva(at[1])]; s.sm = new THREE.Mesh(s.t[2].g, s.#sombra()); s.sm.frustumCulled = false; s.mats = {}; return s;
  }
  // ---------- renglones libres: poses que escribe la fisica en vez de una animacion
  /** Aparta un renglon de la textura de huesos (-1 si ya no hay). */
  pide() { return this.libres.pop() ?? -1; }
  regresa(f) { this.libres.push(f); }
  fila(f) { const n = this.W * 4; return this.d.subarray(f * n, (f + 1) * n); }
  sube(f) { const t = this.tH.value, n = this.W * 4; t.addUpdateRange(f * n, n); t.needsUpdate = true; }
  /** Las matrices de cada hueso en un cuadro de la textura. */
  lee(f) { const d = this.fila(f), x = i => THREE.DataUtils.fromHalfFloat(d[i]); return this.h.huesos.map((_, j) => { const o = j * 12, v = Array.from({ length: 12 }, (_, i) => x(o + i)); return new THREE.Matrix4().set(...v, 0, 0, 0, 1); }); }
  #sombra() { const m = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide }); m.onBeforeCompile = s => { s.uniforms.tHuesos = this.tH; s.vertexShader = PIEL + s.vertexShader.replace('#include <begin_vertex>', 'mover(position,vec3(0.,1.,0.)); vec3 transformed=sPos;'); }; m.customProgramCacheKey = () => 'serSombra'; return m; }
  material(ext) {
    if (this.mats[ext]) return this.mats[ext]; const m = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide }); m.name = 'ser';
    m.onBeforeCompile = s => { s.vertexShader = PIEL + s.vertexShader.replace('#include <beginnormal_vertex>', 'mover(position,normal); vec3 objectNormal=sNor;').replace('#include <begin_vertex>', 'vec3 transformed=sPos;'); };
    iluminar(m, { ...(ext ? { glsl: GLSL_EXT, base: aire } : {}), clave: 'ser' + ext, uniforms: { tHuesos: this.tH, tC: this.tex.tC, tD: this.tex.tD, med: this.tex.med },
      vert: `attribute vec4 serO,serC,serK; varying vec3 vRep,vRn,vNW,vCol; varying vec4 vPar; flat varying vec4 vK; vec3 abre(float c){ return pow(vec3(floor(c/65536.),floor(mod(c,65536.)/256.),mod(c,256.))/255.,vec3(2.2)); }\n`,
      vertFin: `vOcl=serO.x; vRep=position; vRn=normal; vNW=sNor; vCol=pow(serC.rgb,vec3(2.2)); int ti=int(serK.y+.5); if(ti>0) vCol=abre(iC[ti-1]); if(serK.w>.5) vCol*=serK.w<1.5?vec3(.86,.56,.55):vec3(.86,.78,.76); vPar=vec4(serO.y,serO.z*10.2*iD.z,0.,0.); vK=vec4(serK.x,serK.z,sin(iA.w),cos(iA.w));`,
      frag: `uniform highp sampler2DArray tC,tD; uniform float med[12]; ${ext ? 'uniform float reloj;' : ''} varying vec3 vRep,vRn,vNW,vCol; varying vec4 vPar; flat varying vec4 vK; vec3 gN,gE; float gR,gM; vec3 gir(vec3 v){ return vec3(v.x*vK.w+v.z*vK.z,v.y,-v.x*vK.z+v.z*vK.w); }`,
      color: `vec3 nT=normalize(vNW); int tp=int(vK.y+.5); if(!gl_FrontFacing&&tp!=2) nT=-nT; gM=vPar.x; vec3 nR=normalize(vRn+vec3(1e-4)), wT=pow(abs(nR),vec3(5.)); wT/=wT.x+wT.y+wT.z; float l0=vK.x, es=tp==2?3.4:tp==1?2.6:l0<.5?2.1:1.15; vec3 p=vRep*es; vec3 a=texture(tD,vec3(p.zy,l0)).rgb,b=texture(tD,vec3(p.xz,l0)).rgb,d=texture(tD,vec3(p.xy,l0)).rgb; vec3 tx=texture(tC,vec3(p.zy,l0)).rgb*wT.x+texture(tC,vec3(p.xz,l0)).rgb*wT.y+texture(tC,vec3(p.xy,l0)).rgb*wT.z;
        float lu=clamp(dot(tx,vec3(.2126,.7152,.0722))*med[int(l0+.5)],.25,1.9); vec3 c=vCol*mix(1.,lu,tp==1?.22:l0<.5?.55:.62); gR=a.b*wT.x+b.b*wT.y+d.b*wT.z; vec3 dl=vec3(0.,a.g-.5,a.r-.5)*wT.x+vec3(b.r-.5,0.,b.g-.5)*wT.y+vec3(d.r-.5,d.g-.5,0.)*wT.z; gN=normalize(nT+gir(dl)*(tp==1?.35:1.3)); float so=clamp(vOcl,0.,1.); uOcl=mix(.30,1.,so); c*=tp==1?mix(vec3(.80,.55,.48),vec3(1.),so):vec3(mix(.62,1.,so)); gE=vec3(0.);
        vec3 vd=normalize(cameraPosition-vMundo); float bo=pow(1.-max(dot(gN,vd),0.),3.);
        if(tp==1){ gR=.50+.12*lu; c=mix(c,c*vec3(1.18,.94,.86),.5); c+=c*vec3(.5,.18,.10)*bo*.5; } else if(tp==2){ gR=.86; c*=.82+.36*fract(sin(dot(floor(vRep.xy*vec2(170.,60.)),vec2(12.9,78.2)))*437.5); c+=c*bo*.6; } else if(tp==3){ gR=.24; float t=pow(max(dot(-vd,-dSol),0.),2.); gE=vCol*(cSol*.035*t+vec3(.05))*(.6+.4*so); c*=.8+.3*bo; }
        else if(l0<.5){ gR=max(gR,.72); c+=c*bo*.45; }
        if(vPar.y>.001){ gE=vCol*vPar.y*${ext ? 'mix(.55,1.,uNoche)' : '.9'}; c=vCol*.05; gN=nT; } ${ext ? 'float mo=uMoja*smoothstep(.2,.9,gN.y); c*=1.-mo*.25; gR=mix(gR,.25,mo*.6);' : ''} diffuseColor.rgb=c;`,
      normal: 'normal=normalize((viewMatrix*vec4(gN,0.)).xyz);', rug: 'float roughnessFactor=clamp(gR,.16,1.);', met: 'float metalnessFactor=gM;', traves: ext ? TRAVES : '', brillo: `totalEmissiveRadiance+=gE${ext ? '+diffuseColor.rgb*cHor*uAbierto*.05' : ''};` });
    if (!ext) { const f = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { f(s, r); s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=gE;'); }; }
    return this.mats[ext] = m;
  }
  vestir(ext) { const m = this.material(ext); return this.m = [0, 1].map(i => { const o = new THREE.Mesh(this.t[i].g, m); o.frustumCulled = false; return o; }); }
  /** Colores propios: cada quien se viste distinto. */
  tinte(az) { return ['c1', 'c2', 'piel', 'pelo'].map(k => { const l = this.ropa[k]; return l ? parseInt(l[Math.floor(az() * l.length)], 16) : 0x888888; }); }
}
/** Mancha suave bajo los pies: los asienta en el piso aunque no haya sol. */
export class Manchas {
  constructor() { const g = new THREE.InstancedBufferGeometry(), p = new THREE.PlaneGeometry(2, 2); p.rotateX(-Math.PI / 2); g.setIndex(p.index); g.setAttribute('position', p.attributes.position); this.d = new Float32Array(400 * 4); this.a = new THREE.InstancedBufferAttribute(this.d, 4); this.a.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iA', this.a); g.instanceCount = 0; this.g = g;
    this.o = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, vertexShader: 'attribute vec4 iA; varying vec2 u; void main(){ u=position.xz; gl_Position=projectionMatrix*viewMatrix*vec4(position*iA.w+iA.xyz,1.); }', fragmentShader: 'varying vec2 u; void main(){ float r=1.-min(length(u),1.); gl_FragColor=vec4(0.,0.,0.,r*r*.62); }' })); this.o.frustumCulled = false; this.o.renderOrder = 2; this.n = 0; }
  mete(x, y, z, r) { if (this.n < 400) this.d.set([x, y + .025, z, r], this.n++ * 4); }
  listo() { this.g.instanceCount = this.n; this.a.needsUpdate = true; this.n = 0; }
}
