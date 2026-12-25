// Explosiones, chispas y pisotones con Effekseer (MIT). Los efectos se hacen en arte/efectos/efectos.py.
import * as THREE from 'three';

const NOMBRES = ['golpe', 'chispas', 'explota', 'pisoton', 'disparo', 'impacto', 'corto', 'agua'];
const DURA = { golpe: 1, chispas: 0.7, explota: 3, pisoton: 1.7, disparo: 0.3, impacto: 0.9, corto: 3.2, agua: 0.8 };
const LEJOS = 70;

class Fuegos {
  listo = false;
  vivos = [];
  #ojo = new THREE.Vector3();

  /** Carga el motor y los efectos. Si algo falla, el juego sigue con sus chispas de siempre. */
  async abrir(base, render, cam) {
    try {
      await new Promise((bien, mal) => {
        const s = document.createElement('script');
        s.src = 'libs/effekseer.js';
        s.onload = bien;
        s.onerror = () => mal(new Error('no cargo effekseer.js'));
        document.head.append(s);
      });
      const motor = window.effekseer;
      await new Promise((bien, mal) => motor.initRuntime('libs/effekseer.bin', bien, mal));
      this.gl = render.getContext();
      this.render = render;
      this.cam = cam;
      this.ctx = motor.createContext();
      this.ctx.init(this.gl, { instanceMaxCount: 1500, squareMaxCount: 3000 });
      this.ctx.setRestorationOfStatesFlag(false);
      this.ef = {};
      await Promise.all(
        NOMBRES.map(
          n =>
            new Promise((bien, mal) => {
              this.ef[n] = this.ctx.loadEffect(`${base}efectos/${n}.bin`, 1, bien, (m, p) =>
                mal(new Error(`efecto ${n}: ${m} ${p}`)),
              );
            }),
        ),
      );
      this.#limpiaEstado();
      render.resetState();
      // se dibuja al final de la escena, dentro de la misma imagen: respeta paredes, brillo y niebla
      const punto = new THREE.BufferGeometry();
      punto.setAttribute('position', new THREE.Float32BufferAttribute([0, -900, 0], 3));
      this.m = new THREE.Points(
        punto,
        new THREE.PointsMaterial({ size: 0.045, transparent: true, depthWrite: false }),
      );
      this.m.frustumCulled = false;
      this.m.renderOrder = 1e5;
      this.m.onAfterRender = (r, e, c) => c === this.cam && this.#dibuja();
      this.listo = true;
    } catch (e) {
      console.warn('sin Effekseer:', e);
    }
  }

  /** Lanza un efecto. sigue: funcion que da {x,y,z} para que vaya pegado a algo. */
  lanza(nombre, x, y, z, tam = 1, sigue = null) {
    if (!this.listo || this.#ojo.setFromMatrixPosition(this.cam.matrixWorld).distanceTo({ x, y, z }) > LEJOS) {
      return this.listo;
    }
    const h = this.ctx.play(this.ef[nombre], x, y, z);
    if (h) {
      h.setScale(tam, tam, tam);
      this.vivos.push({ h, t: DURA[nombre], sigue });
    }
    return true;
  }

  entrar(escena) {
    this.apaga();
    if (this.listo) {
      escena.add(this.m);
    }
  }

  apaga() {
    if (this.listo) {
      this.ctx.stopAll();
      this.vivos = [];
    }
  }

  /** Uno de cada uno frente a la camara, tras la pantalla de carga: la tarjeta ya los conoce. */
  ensaya() {
    const p = new THREE.Vector3(0, 0, -6).applyMatrix4(this.cam?.matrixWorld ?? new THREE.Matrix4());
    for (const n of this.listo ? NOMBRES : []) {
      this.lanza(n, p.x, p.y, p.z);
    }
    this.actualizar(0.1);
  }

  actualizar(dt) {
    if (!this.vivos.length) {
      return;
    }
    for (const v of this.vivos) {
      v.t -= dt;
      const p = v.sigue?.();
      if (p) {
        v.h.setLocation(p.x, p.y, p.z);
      }
    }
    this.vivos = this.vivos.filter(v => v.t > 0);
    this.ctx.update(Math.min(dt, 0.1) * 60);
  }

  #dibuja() {
    if (!this.vivos.length) {
      return;
    }
    this.gl.bindVertexArray(null);
    this.ctx.setProjectionMatrix(this.cam.projectionMatrix.elements);
    this.ctx.setCameraMatrix(this.cam.matrixWorldInverse.elements);
    this.ctx.draw();
    this.#limpiaEstado();
    this.render.state.reset();
  }

  /** Deja la tarjeta como la espera three.js. */
  #limpiaEstado() {
    const { gl } = this;
    gl.bindVertexArray(null);
    for (let i = 0; i < 8; i++) {
      gl.bindSampler(i, null);
    }
  }
}
export const fuegos = new Fuegos();
