// Imagen final: reflejo del piso mojado, niebla con haces de luz, sombra de contacto, resplandor y color de cine.
import * as THREE from 'three';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { comun, GLSL } from './luz.js';
import { aire, GLSL_EXT } from './cielo.js';
import { reflejo } from './mundo.js';

const V = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }';
export const CALIDAD = { baja: { esc: .8, pasos: 8, ref: .25, ao: 4, ms: 2 }, media: { esc: 1, pasos: 12, ref: .4, ao: 6, ms: 4 }, alta: { esc: 1.25, pasos: 20, ref: .5, ao: 10, ms: 4 } };

export class Efectos {
  constructor(r, esc, cam) {
    this.r = r; this.esc = esc; this.cam = cam; this.q = 'media'; this.din = 1; this.nr = 0; const hf = { type: THREE.HalfFloatType, depthBuffer: false };
    this.A = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4, depthTexture: new THREE.DepthTexture(4, 4, THREE.UnsignedIntType) }); this.B = new THREE.WebGLRenderTarget(4, 4, hf); this.N = new THREE.WebGLRenderTarget(4, 4, hf);
    this.R = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); this.camR = new THREE.PerspectiveCamera(); this.bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), .20, .6, 1.2);
    this.haz = { value: new THREE.Vector4(.8, 14.6, -1.6, 0) }; this.hazD = { value: new THREE.Vector3(-.8, -13.2, -3.4).normalize() };
    const uP = { tZ: { value: this.A.depthTexture }, pInv: { value: new THREE.Matrix4() }, vInv: { value: new THREE.Matrix4() }, ojo: { value: new THREE.Vector3() }, cuadro: { value: 0 } };
    const niebla = ext => new THREE.ShaderMaterial({ uniforms: { ...(ext ? aire : comun), ...uP, haz: this.haz, hazD: this.hazD, px: { value: new THREE.Vector2() }, uPasos: { value: 12 }, uNao: { value: 6 }, pr: { value: new THREE.Matrix4() } }, defines: ext ? { EXT: 1 } : {}, vertexShader: V, depthTest: false, depthWrite: false, fragmentShader: `
      varying vec2 vUv; uniform int uPasos,uNao; uniform highp sampler2D tZ; uniform mat4 pInv,vInv; uniform vec3 ojo; uniform float cuadro,reloj; uniform vec4 haz; uniform vec3 hazD; uniform vec2 px; ${ext ? GLSL_EXT : GLSL}
      vec3 vista(vec2 u){ vec4 p=pInv*vec4(vec3(u,texture2D(tZ,u).r)*2.-1.,1.); return p.xyz/p.w; }
      float hg(float c){ return .0796*(1.-.2025)/pow(1.2025-.9*c,1.5); }
      // trama ordenada de 4x4: el suavizado de 4x4 la cancela por completo (cero granulado)
      float gr(vec2 p){ ivec2 q=ivec2(p)&3; int x=q.x^q.y; return (float(((x&1)<<3)|((q.y&1)<<2)|((x&2))|((q.y&2)>>1))+.5)/16.; }
      void main(){ vec3 pv=vista(vUv); vec3 pw=(vInv*vec4(pv,1.)).xyz, d=pw-ojo; float L=min(length(d),60.);
#ifdef EXT
L=min(length(d),uAbierto>.5?110.:80.);
#endif
 vec3 rd=d/max(length(d),1e-4); float j=gr(gl_FragCoord.xy), dt=L/float(uPasos); vec3 S=vec3(0.);
#ifdef EXT
for(int i=0;i<uPasos;i++){ vec3 p=ojo+rd*(float(i)+j)*dt; float den=uDens*exp(-max(p.y,-50.)*uCaida)*(.7+.6*sin(p.x*.13+reloj*.11+sin(p.z*.1)*2.)*sin(p.y*.21+p.z*.09)); S+=(min(sondaMedia(p),vec3(2.))+cSol*1.3*hg(dot(rd,dSol))*(uAbierto>.5?solLibre(p):0.))*den*dt; }
#else
float fs=hg(dot(rd,dSol)), fh=hg(dot(rd,hazD));
        for(int i=0;i<uPasos;i++){ vec3 p=ojo+rd*(float(i)+j)*dt; if(p.z>26.) continue; float den=.0024*(1.+.9*smoothstep(3.,0.,p.y)); den*=.75+.5*sin(p.x*.5+reloj*.13+sin(p.z*.35-reloj*.1)*1.6)*sin(p.y*.8-reloj*.09+p.z*.3);
          vec3 l=min(sondaMedia(p),vec3(1.6))*.9+cSol*3.2*fs*solLibre(p); vec3 h=p-haz.xyz; float r2=dot(h,h), co=dot(h,hazD)/sqrt(r2); l+=vec3(1.,.90,.76)*haz.w*2.*fh*smoothstep(.9925,.9965,co)/r2; S+=l*den*dt*exp(-.0045*distance(p,ojo)); }
#endif
        vec3 dx=vista(vUv+vec2(px.x,0.)), dy=vista(vUv+vec2(0.,px.y)), mx=vista(vUv-vec2(px.x,0.)), my=vista(vUv-vec2(0.,px.y)); vec3 ex=abs(dx.z-pv.z)<abs(mx.z-pv.z)?dx-pv:pv-mx, ey=abs(dy.z-pv.z)<abs(my.z-pv.z)?dy-pv:pv-my; vec3 n=normalize(cross(ex,ey)); float oc=0., R=.42/max(-pv.z,.3)*.9; float a=j*6.283;
        for(int i=0;i<uNao;i++){ float k=(float(i)+.5)/float(uNao); vec2 o=vec2(cos(a),sin(a))*R*k*vec2(px.x/px.y,1.); a+=2.4; vec3 q=vista(vUv+o)-pv; float l2=dot(q,q); oc+=max(0.,dot(q,n)-.02)/(l2+.02)*smoothstep(.7,.15,sqrt(l2)); }
        gl_FragColor=vec4(S,clamp(1.-oc*.62/float(uNao),.15,1.)); }` });
    this.Ns = [niebla(false), niebla(true)]; this.mN = this.Ns[0];
    const junta = ext => new THREE.ShaderMaterial({ defines: ext ? { EXT: 1 } : {}, uniforms: { ...(ext ? aire : {}), ...uP, tA: { value: this.A.texture }, tN: { value: this.N.texture }, tZ: uP.tZ, pn: { value: new THREE.Vector2() }, cl: { value: new THREE.Vector2(.08, 90) } }, vertexShader: V, depthTest: false, depthWrite: false, fragmentShader: `
      varying vec2 vUv; uniform sampler2D tA,tN; uniform highp sampler2D tZ; uniform vec2 pn,cl; ${ext ? 'uniform mat4 pInv,vInv; uniform vec3 ojo;' + GLSL_EXT : ''} float lz(vec2 u){ float z=texture2D(tZ,u).r*2.-1.; return 2.*cl.x*cl.y/(cl.y+cl.x-z*(cl.y-cl.x)); }
      void main(){ float z=lz(vUv); vec4 s=vec4(0.); float w=0.; for(int i=-2;i<2;i++) for(int j=-2;j<2;j++){ vec2 u=vUv+(vec2(float(i),float(j))+.5)*pn; float k=1./(.02+abs(lz(u)-z)/z*14.); s+=texture2D(tN,u)*k; w+=k; } s/=w; vec3 c=min(texture2D(tA,vUv).rgb,vec3(40.)); if(!(c.r+c.g+c.b<1e4)) c=vec3(.02);
#ifdef EXT
 vec4 q=pInv*vec4(vUv*2.-1.,1.,1.); vec3 rd=normalize(mat3(vInv)*(q.xyz/q.w)); float d=z/max(dot(rd,-vInv[2].xyz),.05); if(z<cl.y*.9){ float lim=uAbierto>.5?110.:80.; c*=s.a; if(uAbierto>.5){ float f=niebla(max(d-lim*.0,0.),ojo.y,rd.y); c=mix(c,bruma(rd),f); c+=s.rgb*exp(-d*.0); } else c=c*exp(-uDens*min(d,lim))+s.rgb; } gl_FragColor=vec4(c,1.);
#else
gl_FragColor=vec4(c*s.a*exp(-.0030*min(z,60.))+s.rgb,1.);
#endif
}` }); this.Cs = [junta(false), junta(true)]; this.mC = this.Cs[0]; this.nivel = 0; this.refleja = true;
    this.mF = new THREE.ShaderMaterial({ uniforms: { tB: { value: this.B.texture }, toneMappingExposure: { value: 2.35 }, reloj: comun.reloj, recuerdo: { value: 0 }, blanco: { value: 0 }, negro: { value: 1 }, asp: { value: 1 }, pB: { value: new THREE.Vector2() }, filo: { value: 0 } }, vertexShader: V, depthTest: false, depthWrite: false, fragmentShader: `
      varying vec2 vUv; uniform sampler2D tB; uniform float reloj,recuerdo,blanco,negro,asp,filo; uniform vec2 pB;\n${THREE.ShaderChunk.tonemapping_pars_fragment}
      void main(){ vec2 c=vUv-.5; float r=dot(c,c); vec2 u=vUv+c*r*recuerdo*.25; float ab=.010*recuerdo; vec3 x=vec3(texture2D(tB,u+c*r*ab*8.).r,texture2D(tB,u).g,texture2D(tB,u-c*r*ab*8.).b);
        { vec3 n=texture2D(tB,u+vec2(0.,pB.y)).rgb, s=texture2D(tB,u-vec2(0.,pB.y)).rgb, e=texture2D(tB,u+vec2(pB.x,0.)).rgb, o=texture2D(tB,u-vec2(pB.x,0.)).rgb; vec3 a=min(x,min(min(n,s),min(e,o))), b=max(x,max(max(n,s),max(e,o))); x=clamp(x+(x-(n+s+e+o)*.25)*filo, a, b); } // nitidez que no inventa bordes
        x=mix(x,vec3(dot(x,vec3(.3,.6,.1)))*vec3(1.5,.95,.5),recuerdo*.65); x*=1.-r*.55; x=AgXToneMapping(x); x=pow(x,vec3(1.36)); float l=dot(x,vec3(.2126,.7152,.0722)); x=mix(vec3(l),x,1.18); x=mix(x,vec3(1.,.93,.84),blanco); x*=1.-negro;
        x=mix(x*12.92,1.055*pow(max(x,vec3(1e-5)),vec3(.41666))-.055,step(.0031308,x)); float g=fract(sin(dot(gl_FragCoord.xy+fract(reloj)*91.,vec2(12.9898,78.233)))*43758.5453)-.5; gl_FragColor=vec4(x+g*.0035,1.); }` });
    this.uP = uP; this.cuad = new FullScreenQuad(); this.t = 0;
  }
  /** Cambia entre la fabrica (luz cerrada) y los mundos abiertos. */
  modo(ext, esc) { this.esc = esc; this.mN = this.Ns[+ext]; this.mC = this.Cs[+ext]; this.nivel = 0; this.refleja = true; this.mF.uniforms.toneMappingExposure.value = 2.35; this.umb ??= this.bloom.threshold; this.bloom.threshold = this.umb; this.bloom.strength = ext ? .13 : .20; }
  medida(w, h, dpr) { const c = CALIDAD[this.q], kF = Math.min(dpr, 1.5) * c.esc, k = kF * this.din, W = Math.max(8, Math.round(w * k)), H = Math.max(8, Math.round(h * k)), n = (a) => [Math.max(4, W >> a), Math.max(4, H >> a)]; if (this.A.samples !== c.ms) { this.A.dispose(); this.A.samples = c.ms; } this.r.setPixelRatio(1); { const L = [Math.max(8, Math.round(w * Math.max(1, kF))), Math.max(8, Math.round(h * Math.max(1, kF)))].join(); if (this.lienzo !== L) { this.lienzo = L; this.r.setSize(...L.split(',').map(Number), false); } } this.mF.uniforms.pB.value.set(1 / W, 1 / H); this.mF.uniforms.filo.value = .16 + .5 * Math.max(0, 1 - this.din); this.A.setSize(W, H); this.B.setSize(W, H); this.N.setSize(...n(1)); this.R.setSize(Math.max(4, Math.round(W * c.ref)), Math.max(4, Math.round(H * c.ref))); this.bloom.setSize(W, H); for (const m of this.Ns) { m.uniforms.px.value.set(2 / W, 2 / H); m.uniforms.uPasos.value = c.pasos; m.uniforms.uNao.value = c.ao; } for (const m of this.Cs) m.uniforms.pn.value.set(2 / W, 2 / H); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); }
  calidad(q) { this.q = q; }
  #pase(m, t) { this.cuad.material = m; this.r.setRenderTarget(t); this.cuad.render(this.r); }
  #reflejar(ocultar) {
    const c = this.cam, k = this.camR; k.copy(c, false); k.position.set(c.position.x, 2 * this.nivel - c.position.y, c.position.z); const d = c.getWorldDirection(new THREE.Vector3()), u = new THREE.Vector3(0, 1, 0).applyQuaternion(c.quaternion); d.y *= -1; k.up.copy(u); k.up.y *= -1; k.lookAt(k.position.clone().add(d)); k.updateMatrixWorld(); k.projectionMatrix.copy(c.projectionMatrix);
    reflejo.mRef.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(k.projectionMatrix).multiply(k.matrixWorldInverse);
    const pl = new THREE.Plane(new THREE.Vector3(0, 1, 0), -this.nivel - .02).applyMatrix4(k.matrixWorldInverse), cp = new THREE.Vector4(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant), e = k.projectionMatrix.elements, q = new THREE.Vector4((Math.sign(cp.x) + e[8]) / e[0], (Math.sign(cp.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); cp.multiplyScalar(2 / cp.dot(q)); e[2] = cp.x; e[6] = cp.y; e[10] = cp.z + 1; e[14] = cp.w; k.projectionMatrixInverse.copy(k.projectionMatrix).invert();
    const v = ocultar.map(o => o.visible); ocultar.forEach(o => { o.visible = false; }); reflejo.uHay.value = 0; reflejo.tRef.value = null; this.r.setRenderTarget(this.R); this.r.render(this.esc, k); ocultar.forEach((o, i) => { o.visible = v[i]; }); reflejo.tRef.value = this.R.texture; reflejo.uHay.value = 1;
  }
  dibujar(dt, ocultar) {
    const r = this.r, c = this.cam; c.updateMatrixWorld(); this.zona?.miraLejos(c); this.nave?.elige(c, this.A.height); if (this.refleja && ((!this.zona && this.q === 'alta') || !(this.nr++ % 2) || !reflejo.tRef.value)) { this.zona?.paraReflejo(); this.nave?.reflejo(true); this.ligero?.(1); this.#reflejar(ocultar); this.ligero?.(0); this.nave?.reflejo(false); this.zona?.paraVista(); } this.zona?.tapados.prepara(c); r.setRenderTarget(this.A); r.render(this.esc, c); this.zona?.tapados.cierra(); const u = this.uP; u.pInv.value.copy(c.projectionMatrixInverse); u.vInv.value.copy(c.matrixWorld); u.ojo.value.setFromMatrixPosition(c.matrixWorld); u.cuadro.value = (u.cuadro.value + 1) % 64; this.mC.uniforms.cl.value.set(c.near, c.far);
    this.#pase(this.mN, this.N); this.#pase(this.mC, this.B); this.bloom.render(r, null, this.B, dt, false); this.#pase(this.mF, null);
  }
}
