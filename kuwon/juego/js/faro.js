// El faro: una luz de agua parada justo en el lugar a donde hay que ir.
import { AdditiveBlending, CylinderGeometry, DoubleSide, Group, Mesh, PlaneGeometry, ShaderMaterial } from 'three';
const VERT = 'varying vec2 u;varying float b;void main(){u=uv;vec4 v=modelViewMatrix*vec4(position,1.);vec3 n=normalize(normalMatrix*vec3(position.x,0.,position.z));b=abs(dot(n,normalize(vec3(v.x,0.,v.z))));gl_Position=projectionMatrix*v;}';
const hace = (geo, frag, U) => new Mesh(geo, new ShaderMaterial({ transparent: true, depthWrite: false, side: DoubleSide, blending: AdditiveBlending, uniforms: U, vertexShader: VERT, fragmentShader: 'varying vec2 u;varying float b;uniform float t,e,a,c;' + frag }));

export class Faro {
  constructor() {
    this.U = { t: { value: 0 }, e: { value: 1 }, a: { value: 0 }, c: { value: 1 } };
    this.g = new Group();
    this.luz = hace(new CylinderGeometry(.42, .42, 1, 24, 1, true).translate(0, .5, 0), 'void main(){float r=.55+.45*sin(u.x*37.7+t*1.3+u.y*5.);float s=.5+.5*sin(u.y*34.-t*3.2);gl_FragColor=vec4(vec3(.10,.62,1.)*(.34+.20*r+.16*s)*pow(1.-u.y,1.7)*b*b*c*a*e,1.);}', this.U);
    this.aro = hace(new PlaneGeometry(1, 1).rotateX(-Math.PI / 2), 'void main(){float r=length(u-.5)*2.,o=fract(t*.45),b=smoothstep(.05,.0,abs(r-.60)),c=smoothstep(.09,.0,abs(r-o))*(1.-o);gl_FragColor=vec4(vec3(.14,.75,1.1)*(b*.9+c*.7+.10*smoothstep(.62,.0,r))*step(r,1.)*a*e,1.);}', this.U);
    this.g.add(this.luz, this.aro);
    for (const m of [this.luz, this.aro]) { m.frustumCulled = false; m.renderOrder = 6; }
  }
  /** d = [x, z] o null; y = piso. */
  actualizar(dt, d, y, cam, exp, enCarro) {
    const U = this.U, k = d ? 1 : 0;
    U.t.value += dt;
    U.a.value += (k - U.a.value) * (1 - Math.exp(-dt * 6));
    this.g.visible = U.a.value > .01;
    if (!d) return;
    U.e.value = 1 / Math.max(.05, exp);
    this.g.position.set(d[0], y + .06, d[1]);
    const L = Math.hypot(cam.position.x - d[0], cam.position.z - d[1]);
    // de lejos se hace mas alta y ancha para que siempre se encuentre
    this.U.c.value = Math.min(1, .28 + Math.max(0, L - 4) / 22);
    const ancho = Math.max(1, L / 38) * (enCarro ? 2.2 : 1);
    this.luz.scale.set(ancho, Math.min(60, 4.5 + L * .35), ancho);
    this.aro.scale.setScalar(enCarro ? 9 : 3);
  }
}
