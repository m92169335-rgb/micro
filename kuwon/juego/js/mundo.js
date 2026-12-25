// La nave 07: materiales, piezas repetidas, robots colgados que se mecen, puerta de luna y choques.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { comun, iluminar } from './luz.js';
import { Pieza, Piezas, cargarNiveles } from './piezas.js';

const METAL = { muro: 0, viga: .5, laca: 0, porcelana: 0, ocre_ind: 0, bronce: 1, acero_v: 1, tubo: .7, goma_v: 0, concreto: 0, piedra: 0, piso: .2 };
const BRILLA = { ambar: [1, .40, .09, 9], ambar_t: [1, .36, .06, 2.4], cielo: [1, .56, .24, 5], teal: [.03, .62, .70, .9], pantalla: [1, .52, .16, 1.6], led: [.1, 1, .45, 9] };
export const reflejo = { tRef: { value: null }, mRef: { value: new THREE.Matrix4() }, uHay: { value: 0 } };
const TRI = /* glsl */`uniform sampler2D tC,tD; uniform float uLocal; varying vec3 vLoc; varying vec3 vNW; vec4 gD; vec3 gTx,gTy,gTz;`;
const TRI_COLOR = /* glsl */`vec3 pT=uLocal>.5?vLoc:vMundo, nT=normalize(vNW), wT=pow(abs(nT),vec3(6.)); wT/=wT.x+wT.y+wT.z; vec2 uX=pT.zy*.25,uY=pT.xz*.25,uZ=pT.xy*.25;
  gTx=texture2D(tD,uX).rgb; gTy=texture2D(tD,uY).rgb; gTz=texture2D(tD,uZ).rgb; vec3 colT=texture2D(tC,uX).rgb*wT.x+texture2D(tC,uY).rgb*wT.y+texture2D(tC,uZ).rgb*wT.z; float rugT=gTx.b*wT.x+gTy.b*wT.y+gTz.b*wT.z;
  float gran=texture2D(tD,pT.xz*.031+pT.y*.047).b; colT*=mix(.78,1.22,gran); float so=sqrt(clamp(vOcl,0.,1.)); diffuseColor.rgb=colT*mix(.62,1.,so); uOcl=mix(.25,1.,so);`;
const TRI_NORMAL = /* glsl */`{ vec3 nW=nT; nW+=vec3(0.,gTx.g-.5,gTx.r-.5)*2.*wT.x+vec3(gTy.r-.5,0.,gTy.g-.5)*2.*wT.y+vec3(gTz.r-.5,gTz.g-.5,0.)*2.*wT.z; normal=normalize((viewMatrix*vec4(normalize(nW),0.)).xyz); }`;

export class Mundo {
  constructor(esc) { this.esc = esc; this.grupo = new THREE.Group(); esc.add(this.grupo); this.piso = []; this.colgados = []; this.hojas = []; this.abierta = 0; this.lejos = []; this.circ = []; this.cajas = []; this.piezas = new Piezas(); this.geos = []; }

  async cargar(base, cuerpoRobot, avance) {
    const tl = new THREE.TextureLoader(), tex = {}; const una = async (n, srgb) => { const t = await tl.loadAsync(base + 'tex/' + n + '.webp'); t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping; t.anisotropy = 4; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
    const nombres = Object.keys(METAL); await Promise.all([...nombres.flatMap(n => [una(n + '_c', true).then(t => { tex[n + '_c'] = t; }), una(n + '_d').then(t => { tex[n + '_d'] = t; })]), una('charcos').then(t => { tex.charcos = t; })]); avance(.35);
    const [g, inst] = await Promise.all([new GLTFLoader().loadAsync(base + 'fabrica.glb'), fetch(base + 'fabrica.json').then(r => r.json())]); avance(.8);
    this.niveles = await cargarNiveles(base + 'fabrica_niveles.bin').catch(() => ({})); this.mats = this.#materiales(tex, cuerpoRobot);
    for (const o of [...g.scene.children]) { const n = o.name, L = inst[n]; if (!L) { console.warn('sin lugar', n); continue; } const prim = o.isMesh ? [o] : o.children.filter(c => c.isMesh); this.#pieza(n, prim, L); }
    this.#choques(inst); this.#amanecer();
  }

  #materiales(tex, cuerpo) {
    const M = {}, vert = 'varying vec3 vLoc; varying vec3 vNW;\n', vertFin = 'vLoc=position; { vec3 q=objectNormal;\n#ifdef USE_INSTANCING\nq=mat3(instanceMatrix)*q;\n#endif\nvNW=normalize(mat3(modelMatrix)*q); }';
    for (const n of Object.keys(METAL)) for (const loc of [0, 1]) {
      const m = new THREE.MeshStandardMaterial({ metalness: METAL[n] }); m.name = n; m.defines = { ...m.defines, CON_OC: 1 }; const pisoM = n === 'piso', U = { tC: { value: tex[n + '_c'] }, tD: { value: tex[n + '_d'] }, uLocal: { value: loc } }; if (pisoM) Object.assign(U, reflejo, { tCh: { value: tex.charcos } });
      iluminar(m, { clave: pisoM ? 'piso' : 'tri', uniforms: U, vert, vertFin, frag: TRI + (pisoM ? 'uniform sampler2D tCh,tRef;uniform mat4 mRef;uniform float uHay;float gCh;' : ''),
        color: TRI_COLOR + (pisoM ? 'gCh=smoothstep(.35,.65,texture2D(tCh,vec2((vMundo.x+14.)/28.,(26.-vMundo.z)/44.)).r)*smoothstep(.9,.99,nT.y); diffuseColor.rgb=mix(diffuseColor.rgb*1.35,vec3(.010,.009,.008),gCh);' : ''),
        normal: pisoM ? TRI_NORMAL.replace('normal=normalize(', 'nW=mix(nW,nT,gCh*.985); normal=normalize(') : TRI_NORMAL,
        reflejo: pisoM ? `{ vec4 qR=mRef*vec4(vMundo.x,0.,vMundo.z,1.); vec2 uvR=qR.xy/qR.w; vec3 dN=nMundo-vec3(0.,1.,0.); float lod=mix(clamp(material.roughness*9.,2.2,6.),.0,gCh); vec3 rr=textureLod(tRef,uvR+dN.xz*vec2(.9,.6)*mix(.6,1.,gCh),lod).rgb; iblRadiance=mix(iblRadiance,rr,uHay*smoothstep(.8,.97,nMundo.y)); }` : '' });
      const p = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { p.call(m, s, r); s.fragmentShader = s.fragmentShader.replace('#include <roughnessmap_fragment>', pisoM ? 'float roughnessFactor=mix(max(rugT,.22),.035,gCh);' : 'float roughnessFactor=clamp(rugT,.05,1.);'); };
      M[n + (loc ? '_l' : '')] = m;
    }
    for (const [n, [r, g, b, k]] of Object.entries(BRILLA)) { M[n] = new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, b).multiplyScalar(k) }); M[n].name = n; }
    { const m = new THREE.MeshStandardMaterial({ color: 0x04100f, roughness: .04 }); m.name = 'agua_canal';
      iluminar(m, { clave: 'agua', uniforms: reflejo, frag: 'uniform sampler2D tRef;uniform mat4 mRef;uniform float uHay;uniform float reloj;float on(vec2 p){return sin(p.x*7.+reloj*1.7+sin(p.y*5.-reloj)*1.3)*.5+sin(p.y*9.-reloj*2.1+p.x*3.)*.35+sin(dot(p,vec2(17.,13.))+reloj*3.)*.15;}',
        normal: 'vec3 wN; { vec2 p=vMundo.xz; float e=.02,h=on(p); wN=normalize(vec3((h-on(p+vec2(e,0.)))*.10/e*.12,1.,(h-on(p+vec2(0.,e)))*.10/e*.12)); normal=normalize((viewMatrix*vec4(wN,0.)).xyz); }',
        reflejo: 'vec4 qR=mRef*vec4(vMundo.x,0.,vMundo.z,1.); iblRadiance=mix(iblRadiance,textureLod(tRef,qR.xy/qR.w+wN.xz*.22,.6).rgb,uHay); totalEmissiveRadiance+=vec3(0.,.055,.065)*(.6+.4*on(vMundo.xz*.6))*(1.-abs(abs(vMundo.x)-4.3)*.6);' }); M.agua_canal = m; }
    for (const [n, c] of [['linea', 0x9c5608], ['blanco', 0x8a8274]]) { const m = new THREE.MeshStandardMaterial({ color: c, roughness: .6, transparent: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8 }); m.name = n; iluminar(m, { clave: 'calca', uniforms: { tD: { value: tex.concreto_d } }, frag: 'uniform sampler2D tD;', color: 'float gs=texture2D(tD,vMundo.xz*.45).b*.6+texture2D(tD,vMundo.zx*1.7).b*.4; diffuseColor.a=smoothstep(.70,.58,gs)*.85;' }); M[n] = m; }
    M.cristal = iluminar(Object.assign(new THREE.MeshStandardMaterial({ color: 0x9fb4ae, roughness: .04, transparent: true, opacity: .10, depthWrite: false }), { name: 'cristal' }));
    const cu = new THREE.MeshStandardMaterial(); for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap']) cu[k] = cuerpo[k]; cu.metalness = 1; cu.roughness = 1; cu.normalScale.copy(cuerpo.normalScale); cu.color.setScalar(.72); cu.name = 'cuerpo'; M.cuerpo = iluminar(cu, { clave: 'dorm' });
    for (const [n, c, r] of [['visor', 0x050505, .1], ['ojo', 0x0c0a08, .3], ['halo', 0x0a0806, .3], ['tinta', 0x14110f, .7], ['agua', 0x0c100f, .25], ['burbuja', 0x0c100f, .4], ['vidrio', 0x20302e, .08]]) M[n] = iluminar(Object.assign(new THREE.MeshStandardMaterial({ color: c, roughness: r }), { name: n }), { clave: 'd' });
    return M;
  }

  #pieza(n, prim, L) {
    const mover = n === 'dormido' || n === 'percha', local = n.startsWith('hoja'); const tr = L.map(a => { const m = new THREE.Matrix4().compose(new THREE.Vector3(a[0], a[1], a[2]), new THREE.Quaternion(a[3], a[4], a[5], a[6]), new THREE.Vector3(a[7], a[8], a[9])); return m; });
    // lo que se abre, brilla solo o hace sombra propia va completo; lo demas elige su version segun la distancia
    const fijo = local || n.startsWith('puerta') || n.startsWith('manip') || n === 'aro_cuna', pieza = fijo ? null : new Pieza(n, tr, mover); let k = 0;
    for (const p of prim) {
      const nm = (p.material.name || '').split('.')[0], mat = this.mats[nm + (local ? '_l' : '')] || this.mats[nm]; if (!mat) { console.warn('material', nm, n); continue; }
      const g = p.geometry; if (g.attributes.color) { g.setAttribute('oc', g.attributes.color); g.deleteAttribute('color'); } else if (mat.defines?.CON_OC) { g.setAttribute('oc', new THREE.BufferAttribute(new Uint8Array(g.attributes.position.count * 4).fill(255), 4, true)); }
      p.updateMatrix(); if (p.parent && p.parent.name === n) g.applyMatrix4(p.matrix); const clave = `${n}#${k++}`; this.geos.push([clave, g]); let L_;
      if (pieza) { const q = pieza.parte(g, mat, this.niveles[clave]); L_ = q.mallas; if (mover) (this[n] ||= []).push(q); }
      else { const im = new THREE.InstancedMesh(g, mat, tr.length); tr.forEach((m, i) => im.setMatrixAt(i, m)); im.computeBoundingSphere(); L_ = [im]; if (local) this.hojas.push({ im, base: tr.map(m => m.clone()) }); if (n === 'puerta_ojo') this.ojo = im; if (n === 'puerta_luz') this.luzP = im; if (n === 'aro_cuna' || n.startsWith('manip')) im.castShadow = true; }
      for (const im of L_) { im.name = n; this.grupo.add(im); if (nm === 'piso' || nm === 'agua_canal') this.piso.push(im); if (n === 'nicho' || n === 'estante' || n === 'losa' || n === 'fosa' || nm === 'linea' || nm === 'blanco') this.lejos.push(im); }
    }
    if (pieza?.partes.length) { this.piezas.l.push(pieza.lista()); if (mover) { this[n + 'P'] = pieza; this[n + '0'] = tr; } }
    if (n === 'dormido') this.colgados = L.map(a => ({ x: a[0], z: a[2], ax: 0, az: 0, vx: 0, vz: 0, f: Math.random() * 6 }));
  }

  /** Lo que hay del otro lado: el amanecer sobre La Superficie, retratada del mundo que se modelo en Blender (pruebas/panorama.js). */
  #amanecer() {
    const tx = new THREE.TextureLoader().load('fotos/ciudad.webp'); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8;
    const m = new THREE.ShaderMaterial({ uniforms: { k: comun.uPuerta, reloj: comun.reloj, foto: { value: tx } }, vertexShader: 'varying vec2 u;void main(){u=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `
      varying vec2 u; uniform float k,reloj; uniform sampler2D foto;
      void main(){ vec2 q=clamp(vec2(u.x/46.+.5,(u.y+7.)/30.7),.002,.998); vec3 c=texture2D(foto,q).rgb; float alto=smoothstep(2.,20.,u.y), ds=length((u-vec2(-5.2,9.5))*vec2(1.,1.15));
        c*=mix(vec3(3.1,2.15,1.45),vec3(2.5,2.2,2.1),alto); c+=vec3(1.,.58,.26)*(.8/(1.+ds*ds*.12)); c+=vec3(.95,.52,.26)*smoothstep(4.,-7.,u.y)*.25; gl_FragColor=vec4(c*k*.62,1.); }` });
    const o = new THREE.Mesh(new THREE.PlaneGeometry(90, 60), m); o.position.set(0, 4, 60); o.rotation.y = Math.PI; o.frustumCulled = false; o.visible = false; this.grupo.add(o); this.cielo = o;
  }

  #choques(inst) {
    const c = (x, z, r, alto = 9) => this.circ.push({ x, z, r, alto }), b = (x0, x1, z0, z1) => this.cajas.push([x0, x1, z0, z1]);
    inst.columna.forEach(a => c(a[0], a[2], .92, 9)); inst.caja.forEach(a => a[1] < .1 && c(a[0], a[2], .56, .9)); inst.barril.forEach(a => c(a[0], a[2], .34, .9)); [...inst.manip0, ...inst.manip1, ...inst.manip2].forEach(a => c(a[0], a[2], .66, 1.6)); inst.reliquia.forEach(a => c(a[0], a[2], 1.02, 2.8));
    inst.mesa.forEach(a => { const q = new THREE.Quaternion(a[3], a[4], a[5], a[6]); for (const s of [-.8, 0, .8]) { const v = new THREE.Vector3(s, 0, 0).applyQuaternion(q); c(a[0] + v.x, a[2] + v.z, .52, 1.0); } });
    b(-1.75, 1.75, -6.35, -5.6); b(-11.4, -9.95, -18, 25); b(12.4, 14, -18, 25); this.techoPuerta = 0;
  }
  /** Altura del piso (tarima, canales, puentes, escalones). */
  altura(x, z) {
    const r = Math.hypot(x, z + 5); if (r < 2.42) return .318; if (r < 2.75) return .14;
    const k = Math.abs(Math.abs(x) - 4.3); if (k < 1.02 && z > -18 && z < 26) { const by = ((-z - 11.5) % 7 + 7) % 7; if (by < .45 || by > 6.55) return .225; return k < .74 ? -.46 : .14; }
    for (let i = 2; i >= 0; i--) if (z < 25.8 ? (x / (5.6 - .45 * i)) ** 2 + ((z - 25.7) / (3.1 - .45 * i)) ** 2 < 1 : false) return .15 * (i + 1); return z >= 25.5 && Math.abs(x) < 4 ? .56 : 0;
  }
  enAgua(x, z) { return this.altura(x, z) < -.3; }
  /** Empuja el punto fuera de los obstaculos. */
  topa(p, r) { for (const c of this.circ) if (Math.hypot(p.x - c.x, p.z - c.z) < c.r + r - .02) return true; for (const [a, b, c, d] of this.cajas) if (p.x > a - r + .02 && p.x < b + r - .02 && p.z > c - r + .02 && p.z < d + r - .02) return true; return false; }
  resolver(p, r) {
    this.#empuja(p, r); if (!this.topa(p, r)) return p;
    // atrapado entre dos cosas: el hueco libre mas cercano
    const x = p.x, z = p.z; for (let R = .2; R < 2.4; R += .2) for (let i = 0; i < 16; i++) { p.x = x + Math.cos(i * .3927) * R; p.z = z + Math.sin(i * .3927) * R; this.#empuja(p, r); if (!this.topa(p, r) && Math.hypot(p.x - x, p.z - z) < R + .6) return p; } p.x = x; p.z = z; return p;
  }
  #empuja(p, r) {
    for (let v = 0; v < 8; v++) {
      for (const c of this.circ) { const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz), m = c.r + r; if (d < m && d > 1e-4) { p.x = c.x + dx / d * m; p.z = c.z + dz / d * m; } }
      for (const [a, b, c, d] of this.cajas) if (p.x > a - r && p.x < b + r && p.z > c - r && p.z < d + r) { const o = [p.x - a + r, b + r - p.x, p.z - c + r, d + r - p.z], i = o.indexOf(Math.min(...o)); if (i === 0) p.x = a - r; else if (i === 1) p.x = b + r; else if (i === 2) p.z = c - r; else p.z = d + r; }
      p.x = Math.min(12.4 - r, Math.max(-12.6 + r, p.x)); const paso = this.abierta > .8 && Math.abs(p.x) < 2.6; p.z = Math.min(paso ? 40 : 25.45 - r, Math.max(-16.7 + r, p.z)); if (p.z > 25.2) p.x = Math.min(2.5, Math.max(-2.5, p.x));
    } return p;
  }
  libre(p) { if (p.y > 9 || p.y < .12 || Math.abs(p.x) > 12.9 || p.z < -16.7 || p.z > 25.2) return false; for (const c of this.circ) if (p.y < c.alto + .1 && Math.hypot(p.x - c.x, p.z - c.z) < c.r * (c.alto > 5 ? .85 : 1) + .12) return false; if (p.x < -9.9 && p.y < 1.2) return false; return !(p.x > 12.1 && p.y < 3.4); }

  /** Golpe sobre los robots colgados: los hace oscilar como pendulos. */
  empujar(x, z, dx, dz, f, radio) { let n = 0; for (const c of this.colgados) { const d = Math.hypot(c.x - x, c.z - z); if (d < radio) { c.vx += dx * f * (1 - d / radio * .6); c.vz += dz * f * (1 - d / radio * .6); n++; } } return n; }
  /** Afuera: la terraza de Blender y la ciudad en 144 grados. Se carga la primera vez que alguien sale. */
  async mirador(base = 'modelos/') {
    if (this.afuera) return; this.afuera = new THREE.Group(); const [g, tx] = await Promise.all([new GLTFLoader().loadAsync(base + 'mirador.glb'), new THREE.TextureLoader().loadAsync('fotos/ciudad_360.webp')]);
    g.scene.traverse(o => { if (!o.isMesh) return; const q = o.geometry; if (q.attributes.color) { q.setAttribute('oc', q.attributes.color); q.deleteAttribute('color'); } const m = new THREE.Mesh(q, this.mats[o.material.name.split('.')[0]]); m.receiveShadow = true; this.afuera.add(m); });
    tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; tx.wrapS = THREE.MirroredRepeatWrapping;
    const c = new THREE.Mesh(new THREE.CylinderGeometry(46, 46, 96, 72, 1, true, -2, 4), new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { k: comun.uPuerta, foto: { value: tx } }, vertexShader: 'varying vec3 q;void main(){q=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 q; uniform float k; uniform sampler2D foto;
      void main(){ float a=atan(-q.x,q.z), y=q.y/46.; vec2 u=vec2(a/2.51327+.5, clamp(y/1.2017+.5,.004,.996)); vec3 c=texture2D(foto,u).rgb; c=pow(c,vec3(1.22))*1.12; float alto=smoothstep(.0,.5,y), ds=length(vec2(a+.30,(y-.16)*1.2));
        c*=mix(vec3(1.55,1.16,.88),vec3(1.30,1.20,1.18),alto); c+=vec3(1.,.55,.24)*(.34/(1.+ds*ds*26.)); c+=vec3(.9,.52,.28)*.07*smoothstep(.25,-.2,y); gl_FragColor=vec4(c*k,1.); }` })); c.position.set(0, 2.2, 29); c.frustumCulled = false; this.afuera.add(c); this.afuera.visible = false; this.grupo.add(this.afuera);
  }
  /** Los ojos de los robots dormidos: fn(robot, i) = brillo de 0 a 1. null los apaga. */
  ojos(fn) {
    const L = this.dormido.filter(m => /^(ojo|halo)$/.test(m.userData.nm || m.material.name)); for (const m of L) { m.userData.nm ||= m.material.name; if (!fn) { if (m.userData.viejo) { m.material.dispose(); m.material = m.userData.viejo; m.userData.viejo = null; } continue; } if (!m.userData.viejo) { m.userData.viejo = m.material; m.material = new THREE.MeshBasicMaterial({ color: 0xffffff }); }
      const g = m.userData.nm === 'ojo' ? 1.5 : .8, c = new THREE.Color(); this.colgados.forEach((q, i) => { const v = fn(q, i) * g; m.setColorAt(i, c.setRGB(.006 + 3.4 * v, .005 + 1.25 * v, .004 + .09 * v)); }); m.instanceColor.needsUpdate = true; }
  }
  /** La puerta como al principio. */
  cierra() {
    this.abriendo = false; this.abierta = 0; comun.uPuerta.value = 0; this.cielo.visible = false; if (this.afuera) this.afuera.visible = false; if (this.luzP) this.luzP.visible = true;
    for (const h of this.hojas) { h.base.forEach((b, i) => h.im.setMatrixAt(i, b)); h.im.instanceMatrix.needsUpdate = true; } for (const o of this.grupo.children) if (o.name === 'puerta_ojo') { o.position.y = 0; o.position.z = 0; }
  }
  abrir() { this.abriendo = true; if (this.afuera?.children.length) this.afuera.visible = true; else this.cielo.visible = true; if (this.luzP) this.luzP.visible = false; }

  #m = new THREE.Matrix4(); #r = new THREE.Matrix4(); #t = new THREE.Matrix4(); #e = new THREE.Euler();
  actualizar(dt, t) {
    comun.reloj.value = t; const Y = 7.02;
    if (this.dormido) { this.colgados.forEach((c, i) => { const k = 9.81 / 4.4; const vz = .0016 * Math.sin(t * .5 + c.f); c.vx += (-k * c.ax - c.vx * .22 + vz) * dt; c.vz += (-k * c.az - c.vz * .22) * dt; c.ax += c.vx * dt; c.az += c.vz * dt;
        this.#r.makeRotationFromEuler(this.#e.set(-c.az, 0, c.ax)); this.#m.makeTranslation(c.x, Y, c.z).multiply(this.#r).multiply(this.#t.makeTranslation(-c.x, -Y, -c.z)); const q = this.#m; this.dormidoP.pon(i, this.#t.multiplyMatrices(q, this.dormido0[i])); const j = this.#percha(c); if (j >= 0) this.perchaP.pon(j, this.#t.multiplyMatrices(q, this.percha0[j])); }); }
    if (this.abriendo && this.abierta < 1.2) { this.abierta += dt / 6.5; const s = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); }, atras = s(this.abierta / .28) * .95, fuera = s((this.abierta - .24) / .72) * 4.9; comun.uPuerta.value = s((this.abierta - .15) / .8);
      for (const h of this.hojas) h.base.forEach((b, i) => { const v = new THREE.Vector3(0, 1, 0).applyAxisAngle(new THREE.Vector3(0, 0, 1), 0); const q = new THREE.Quaternion().setFromRotationMatrix(b); if (!h.c) { h.im.geometry.computeBoundingBox(); h.c = h.im.geometry.boundingBox.getCenter(new THREE.Vector3()); h.c.z = 0; h.c.normalize(); } v.copy(h.c).applyQuaternion(q); h.im.setMatrixAt(i, this.#m.makeTranslation(v.x * fuera, v.y * fuera, atras).multiply(b)); h.im.instanceMatrix.needsUpdate = true; h.im.frustumCulled = false; });
      if (this.ojo) for (const o of this.grupo.children) if (o.name === 'puerta_ojo') { o.position.z = atras; o.scale.setScalar(1); o.position.y = -s((this.abierta - .3) / .6) * 7.5; } }
  }
  #percha(c) { if (c.p === undefined) { c.p = -1; this.percha0.forEach((m, i) => { if (Math.abs(m.elements[12] - c.x) < .05 && Math.abs(m.elements[14] - c.z) < .05) c.p = i; }); } return c.p; }
}
