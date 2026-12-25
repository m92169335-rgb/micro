// Cielo, sol, luna, noche y sombras de los mundos abiertos.
import * as THREE from 'three';
import { comun, GLSL } from './luz.js';
const V3 = THREE.Vector3, C = (r, g, b) => new V3(r, g, b);
const uv = v => ({ value: v });
export const aire = { ...comun, tCas: uv([null, null, null]), mCas: uv([new THREE.Matrix4(), new THREE.Matrix4(), new THREE.Matrix4()]), rCas: uv(new V3(30, 130, 620)), cAlto: uv(C(.2, .4, .9)), cHor: uv(C(.6, .7, .9)), cBruma: uv(C(.6, .7, .9)), uLamp: uv(1), uPrende: uv(1), uNoche: uv(0), uAbierto: uv(1), tAlt: uv(null), uLado: uv(1024), uN: uv(512), uSonS: uv(0), uAgua: uv(-1e4), uMoja: uv(0), uDens: uv(.0006), uCaida: uv(.02), uViento: uv(1), uNube: uv(.5), uLuna: uv(0), uCasa: uv(new THREE.Vector4(0, 0, 1, 0)), uCasaT: uv(new THREE.Vector4(-1, -1, 0, 0)), uCasaL: uv(new V3()), uCorte: uv(1e4), uAbre: uv(-1e4), uPulso: uv(0) };
const pcf = GLSL.slice(GLSL.indexOf('float pcf('), GLSL.indexOf('float sombraSol('));
export const GLSL_EXT = /* glsl */`
precision highp sampler3D;
uniform sampler3D tSondas; uniform vec3 sMin,sTam,sN; uniform float sRef; uniform highp sampler2D tCas[3]; uniform mat4 mCas[3]; uniform vec3 rCas,cSol,dSol,cAlto,cHor,cBruma; uniform float uPrende,uLamp,uNoche,uAbierto,uLado,uN,uSonS,uAgua,uMoja,uDens,uCaida,uNube,uLuna; uniform highp sampler2D tAlt;
float suelo(vec2 p){ vec2 q=clamp((p/uLado+.5)*uN,vec2(0.),vec2(uN-.001)), i=floor(q), f=q-i; ivec2 c=ivec2(i); return mix(mix(texelFetch(tAlt,c,0).r,texelFetch(tAlt,c+ivec2(1,0),0).r,f.x),mix(texelFetch(tAlt,c+ivec2(0,1),0).r,texelFetch(tAlt,c+ivec2(1,1),0).r,f.x),f.y); }
vec4 cara(float f, vec3 u){ return texture(tSondas, vec3((f*sN.x+u.x*(sN.x-1.)+.5)/(6.*sN.x), (u.y*(sN.y-1.)+.5)/sN.y, (u.z*(sN.z-1.)+.5)/sN.z)); }
vec3 celda0(vec3 p){ if(uSonS>.5) p.y-=suelo(p.xz); return (p-sMin)/sTam; }
float dentro(vec3 c){ vec3 a=abs(c-.5)-.5; return uAbierto<.5?1.:1.-smoothstep(0.,.12,max(max(a.x,a.y),a.z)); }
vec3 rebote(){ return cSol*max(-dSol.y,0.)*.55+cAlto*.6; }
// adentro de una casa no hay cielo: la luz es la de sus lamparas
// apagon: por encima de uCorte no hay luz. uAbre: hasta que altura estan abiertas las celdas. uPulso: golpe de luz de toda la prision
uniform float uCorte,uAbre,uPulso; float hayLuz(vec3 p){ return mix(1.,.012,smoothstep(-.6,.6,p.y-uCorte))*(1.+uPulso); }
uniform vec4 uCasa,uCasaT; uniform vec3 uCasaL; float encasa(vec3 p){ vec2 d=p.xz-uCasa.xy, q=abs(vec2(d.x*uCasa.z-d.y*uCasa.w, d.x*uCasa.w+d.y*uCasa.z)); return smoothstep(.0,.25,uCasaT.x-.12-q.x)*smoothstep(.0,.25,uCasaT.y-.12-q.y)*step(uCasaT.z,p.y)*step(p.y,uCasaT.w); }
vec3 sondaA(vec3 p, vec3 n){ vec3 c=celda0(p+n*.45), u=clamp(c,0.,1.), q=n*n; float k=dentro(c); vec4 x=mix(vec4(0.,0.,0.,.92),cara(n.x>0.?0.:1.,u),k), y=mix(n.y>0.?vec4(0.,0.,0.,1.):vec4(0.,0.,0.,.22),cara(n.y>0.?2.:3.,u),k), z=mix(vec4(0.,0.,0.,.92),cara(n.z>0.?4.:5.,u),k);
  vec3 lado=cHor*.42+cAlto*.30+rebote()*.085; float at=x.a*q.x+y.a*q.y+z.a*q.z; return (x.rgb*q.x+y.rgb*q.y+z.rgb*q.z)*uLamp*hayLuz(p) + uAbierto*((cSol*.034+cHor*.13)*(1.-at)+lado*(x.a*q.x+z.a*q.z)+(n.y>0.?cAlto*.78+cHor*.22:rebote())*y.a*q.y); }
vec3 sonda(vec3 p, vec3 n){ float c=encasa(p+n*.05); return c>.999?uCasaL*(.82-.24*n.y):mix(sondaA(p,n),uCasaL*(.82-.24*n.y),c); }
vec3 sondaMediaA(vec3 p){ vec3 c=celda0(p), u=clamp(c,0.,1.); float k=dentro(c); vec4 m=mix(vec4(0.,0.,0.,.8),(cara(0.,u)+cara(1.,u)+cara(2.,u)+cara(4.,u)+cara(5.,u))*.2,k); return m.rgb*uLamp*hayLuz(p)+uAbierto*m.a*(cAlto*.5+cHor*.5); }
vec3 sondaMedia(vec3 p){ return mix(sondaMediaA(p),uCasaL*.7,encasa(p)); }
${pcf}
float solLibre(vec3 p){ vec3 s=(mCas[1]*vec4(p,1.)).xyz; if(any(lessThan(s,vec3(.002)))||any(greaterThan(s,vec3(.998)))) return 1.; return step(s.z-.001, texture(tCas[1],s.xy).r); }
// 1 si a esa distancia hacia el sol ya no hay nada: lo delgado deja pasar la luz
float asoma(vec3 p, float g){ vec3 s=(mCas[0]*vec4(p-dSol*g,1.)).xyz; vec2 a=abs(s.xy-.5); if(max(a.x,a.y)>.485) return solLibre(p-dSol*g); return step(s.z-.0001, texture(tCas[0],s.xy).r); }
float sombraSol(vec3 p, vec3 n){ if(uAbierto<.5) return 0.; if(dot(n,dSol)>.05) return 0.; vec3 s=(mCas[0]*vec4(p+n*.045-dSol*.03,1.)).xyz; vec2 a=abs(s.xy-.5); if(max(a.x,a.y)<.485) return pcf(tCas[0],s.xy,s.z-.0002,2048.,1.);
  s=(mCas[1]*vec4(p+n*.34-dSol*.12,1.)).xyz; a=abs(s.xy-.5); if(max(a.x,a.y)<.49) return pcf(tCas[1],s.xy,s.z-.0003,2048.,1.);
  s=(mCas[2]*vec4(p+n*1.7-dSol*.7,1.)).xyz; a=abs(s.xy-.5); if(max(a.x,a.y)<.495) return pcf(tCas[2],s.xy,s.z-.0004,2048.,1.); return 1.; }
vec3 bruma(vec3 d){ float m=max(dot(d,-dSol),0.); return cBruma+cSol*(pow(m,6.)*.05+pow(m,40.)*.10); }
float niebla(float L, float y0, float dy){ float k=uCaida, a=dy*L*k; return 1.-exp(-uDens*L*exp(-max(y0,-50.)*k)*(abs(a)<.001?1.:(1.-exp(-a))/a)); }`;

// hora -> [altura del sol, cenit, horizonte, bruma, sol, exposicion]
const K = [ // elevacion en grados: cenit, horizonte, bruma, sol
  [-18, C(.004, .007, .018), C(.008, .013, .030), C(.006, .010, .022), C(0, 0, 0)], [-5, C(.030, .045, .110), C(.20, .12, .13), C(.11, .085, .11), C(0, 0, 0)], [1, C(.10, .16, .36), C(.75, .40, .22), C(.48, .30, .22), C(2.6, .95, .28)], [9, C(.16, .28, .62), C(.72, .60, .48), C(.52, .47, .44), C(8, 4.5, 2.1)], [30, C(.15, .33, .80), C(.60, .74, .92), C(.46, .56, .70), C(12.5, 10.2, 7.6)], [90, C(.13, .32, .86), C(.56, .74, .98), C(.44, .56, .74), C(14, 12.4, 10.2)]];
const TONO = { claro: [1, 1, 1], polvo: [1.12, .96, .78], tormenta: [.72, .80, .92], humedo: [.94, 1.02, .98], acido: [1.02, 1.0, .74], alto: [.86, 1, 1.18] };

export class Cielo {
  constructor(r, esc, z) {
    this.r = r; this.z = z; this.hora = z.hora ?? 9; this.esc = esc; this.cerrado = z.cielo === 'interior'; this.tono = TONO[z.cielo] || TONO.claro; this.nube = z.nube ?? .5; aire.uAbierto.value = this.cerrado ? 0 : 1;
    this.mat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { ...aire, uDisco: uv(1) }, vertexShader: 'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}', fragmentShader: `
      varying vec3 d; uniform float reloj,uDisco; ${GLSL_EXT}
      float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);} float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
      float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<6;i++){s+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.;a*=.5;}return s;}
      void main(){ vec3 e=normalize(d); float y=max(e.y,0.); vec3 s=-dSol; float m=max(dot(e,s),0.); vec3 c=mix(cHor,cAlto,1.-exp(-y*4.2)); c+=cSol*(pow(m,5.)*.030+pow(m,48.)*.16)*(1.-uLuna*.6);
        if(uNoche>.02){ vec3 q=e*190.; vec3 i=floor(q); float n=h2(i.xy+i.z*7.3); vec3 f=fract(q)-.5; c+=vec3(.9,.95,1.1)*step(.988,n)*smoothstep(.34,.0,length(f))*fract(n*911.)*uNoche*.9*smoothstep(0.,.2,y);
          float via=fb(e.xz/(e.y+.6)*3.+4.)*smoothstep(.42,.0,abs(dot(e,normalize(vec3(.5,.35,-.8))))); c+=vec3(.10,.11,.17)*via*via*uNoche*smoothstep(0.,.3,y); }
        // el Anillo: restos de satelites de 26 mil anos alrededor de la Tierra
        { vec3 ax=normalize(vec3(.22,.62,.75)); float t=dot(e,ax)-.18, u=atan(dot(e,normalize(cross(ax,vec3(1,0,0)))),dot(e,normalize(vec3(1,0,0)-ax*ax.x))); float b=smoothstep(.030,.0,abs(t))*(.5+.5*vn(vec2(t*900.,2.)))+smoothstep(.006,.0,abs(t+.045)); b*=.55+.45*vn(vec2(u*160.,t*300.)); c+=(cHor*.10+vec3(.35,.40,.50)*(.05+uNoche*.22)+cSol*.006)*b*smoothstep(.02,.25,y); float g=h2(floor(vec2(u*420.,t*420.))); c+=vec3(1.,.9,.7)*step(.985,g)*b*(.10+uNoche)*smoothstep(.05,.2,y); }
        if(uDisco>.5){ float ds=mix(.99988,.99984,uLuna); c+=(uLuna>.5?vec3(.75,.82,1.)*(.7+.5*vn(e.xy*160.)):cSol*7.)*smoothstep(ds,ds+.00006,dot(e,s)); }
        vec2 q=e.xz/(y+.11)*.9+vec2(reloj*.0035,0.); float n=fb(q)*.75+fb(q*3.1+3.)*.25, k=mix(.74,.30,uNube), a=smoothstep(k,k+.26,n)*smoothstep(.0,.11,y); float o=fb(q+s.xz*.16); vec3 cl=mix(cHor*.75+cAlto*.45,cAlto*.55+cHor*.12,smoothstep(.35,.95,n)*.8)+cSol*(.022+.09*pow(m,7.))*smoothstep(.75,.25,o)*(1.-.5*uNube); c=mix(c,cl,a*.93);
        c=mix(c,bruma(e),exp(-y*(13.-5.*uNube))*.85); if(e.y<0.) c=mix(c,bruma(e)*.8,smoothstep(0.,-.15,e.y)); gl_FragColor=vec4(c,1.); }` });
    this.domo = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), this.mat); this.domo.frustumCulled = false; this.domo.renderOrder = 3; this.escE = new THREE.Scene(); this.pm = new THREE.PMREMGenerator(r); this.ue = -99; this.sc = new V3(); if (!this.cerrado) esc.add(this.domo);
    const mk = () => new THREE.WebGLRenderTarget(2048, 2048, { depthTexture: new THREE.DepthTexture(2048, 2048, THREE.UnsignedIntType) }); this.cas = this.cerrado ? [] : [30, 130, 620].map(R => ({ R, t: mk(), c: new THREE.OrthographicCamera(-R, R, R, -R, 1, R * 2 + 900), p: new V3(1e9, 0, 0), s: new V3() })); aire.tCas.value = this.cerrado ? [this.nada = mk().depthTexture, this.nada, this.nada] : this.cas.map(c => c.t.depthTexture); this.mat0 = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide }); this.n = 0; this.b = new THREE.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1); this.exp = 1;
  }
  poner(h) { this.hora = ((h % 24) + 24) % 24; this.#calcular(); }
  #calcular() {
    if (this.cerrado) { aire.uNoche.value = 1; aire.uLamp.value = this.z.lamp ?? 1; for (const k of ['cAlto', 'cHor']) aire[k].value.set(0, 0, 0); aire.cBruma.value.set(...(this.z.bruma || [.02, .02, .025])); aire.cSol.value.setRGB(0, 0, 0); aire.sRef.value = this.z.ref ?? .3; this.exp = this.z.expo ?? 2.2; return; }
    const a = (this.hora - 6) / 12 * Math.PI, el = Math.asin(Math.sin(a) * .88) * 57.3, noche = THREE.MathUtils.smoothstep(-el, -4, 7), T = this.tono; let i = 0; while (i < K.length - 2 && el > K[i + 1][0]) i++; const k = Math.min(1, Math.max(0, (el - K[i][0]) / (K[i + 1][0] - K[i][0]))), m = (j, o, f = 1) => o.set(...['x', 'y', 'z'].map((q, n) => (K[i][j][q] + (K[i + 1][j][q] - K[i][j][q]) * k) * (1 + (T[n] - 1) * f)));
    m(1, aire.cAlto.value); m(2, aire.cHor.value); m(3, aire.cBruma.value); const s = m(4, new V3()), nb = 1 - .72 * THREE.MathUtils.smoothstep(aire.uNube.value, .55, 1); const luna = el < -3; aire.uLuna.value = luna ? 1 : 0; if (luna) { const q = THREE.MathUtils.smoothstep(-el, 3, 12); s.set(.15, .20, .32).multiplyScalar(q); } aire.cSol.value.setRGB(s.x * nb, s.y * nb, s.z * nb);
    if (nb < 1) { const g = (1 - nb) * .8, L = aire.cAlto.value.dot(C(.25, .5, .25)); for (const q of ['cAlto', 'cHor', 'cBruma']) aire[q].value.lerp(C(L, L * 1.05, L * 1.12).multiplyScalar(1.15), g); }
    const b = luna ? a + Math.PI : a, inc = this.z.rumbo ?? .5; aire.dSol.value.set(Math.cos(b) * Math.cos(inc), 0, -Math.cos(b) * Math.sin(inc)); const sy = Math.max(.06, Math.abs(Math.sin(a)) * .88); const h = new V3(Math.cos(b), 0, .48).normalize().applyAxisAngle(new V3(0, 1, 0), inc).multiplyScalar(Math.sqrt(1 - sy * sy)); aire.dSol.value.set(-h.x, -sy, -h.z).normalize();
    aire.uNoche.value = noche; aire.uLamp.value = .12 + .88 * noche; const A = aire.cAlto.value, H = aire.cHor.value; aire.sRef.value = Math.max(.002, (A.x + A.y + A.z + H.x + H.y + H.z) / 6 * .82); this.exp = THREE.MathUtils.lerp(.92, 3.4, noche) * (this.z.brillo ?? 1);
  }
  /** Reflejos del cielo: se rehacen cuando cambia la hora. */
  entorno(centro) {
    if (this.cerrado) { if (this.ue === 0) return; this.ue = 0; const e = this.esc.environment; this.esc.environment = null; const t = this.pm.fromScene(this.esc, 0, .2, 300, { position: centro, size: 256 }); this.esc.environment = t.texture; return; }
    if (Math.abs(this.hora - this.ue) < .12 && this.un === aire.uNube.value) return; this.ue = this.hora; this.un = aire.uNube.value; this.mat.uniforms.uDisco.value = 0; this.esc.remove(this.domo); this.escE.add(this.domo); const v = this.mat.vertexShader; const t = this.pm.fromScene(this.escE, 0, .1, 10, { size: 128 }); this.escE.remove(this.domo); this.esc.add(this.domo); this.mat.uniforms.uDisco.value = 1; this.rt?.dispose(); this.rt = t; this.esc.environment = t.texture;
  }
  sombras(p, dir, ocultar) {
    if (this.cerrado) return; const D = aire.dSol.value; this.n++; const esc = this.esc; let v;
    this.cas.forEach((c, i) => { const giro = 1 - c.s.dot(D), q = this.sc.copy(p).addScaledVector(dir, c.R * .55); const mov = c.p.distanceTo(q); /* lo lejano no se mueve: su sombra solo se rehace si avanza el sol, si caminas lejos o si hay algo grande andando */ if (i === 1 && giro < 1e-4 && mov < 14 && (!this.vivo || this.n % 3)) return; if (i === 2 && giro < 1e-3 && mov < 200 && (this.n % 3 !== 1 || (giro < 1.2e-4 && mov < 70))) return;
      if (!v) { v = ocultar.map(o => o.visible); ocultar.forEach(o => { o.visible = false; }); } this.antes?.(i); c.s.copy(D); c.p.copy(q); const k = c.R * 2 / 2048; c.c.up.set(0, 1, 0); c.c.position.set(0, 0, 0); c.c.lookAt(D); c.c.updateMatrixWorld(); const inv = c.c.matrixWorldInverse, w = q.clone().applyMatrix4(inv); w.x = Math.round(w.x / k) * k; w.y = Math.round(w.y / k) * k; w.applyMatrix4(c.c.matrixWorld); c.c.position.copy(w).addScaledVector(D, -(c.R + 420)); c.c.updateMatrixWorld();
      aire.mCas.value[i].multiplyMatrices(this.b, c.c.projectionMatrix).multiply(c.c.matrixWorldInverse); const o = esc.overrideMaterial; esc.overrideMaterial = this.mat0; this.r.setRenderTarget(c.t); this.r.clear(); this.r.render(esc, c.c); esc.overrideMaterial = o; if ((i === 0 || i === 1 && this.vivo) && this.extra) this.extra(c.c); });
    if (v) { ocultar.forEach((o, i) => { o.visible = v[i]; }); this.despues?.(); } this.r.setRenderTarget(null);
  }
  actualizar(dt, ritmo = 1) { if (!this.cerrado) { this.hora = (this.hora + dt / 60 * ritmo) % 24; } this.#calcular(); }
  soltar() { this.cas.forEach(c => { c.t.depthTexture.dispose(); c.t.dispose(); }); this.rt?.dispose(); this.pm.dispose(); }
}
