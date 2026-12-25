// Cuerpos que caen de verdad con Jolt Physics (MIT): robots vencidos, los pedazos que sueltan y las cosas que pateas.
import * as THREE from 'three';
import { esqueleto } from './fisica_cuerpos.js';
import { SUELTOS, PEDAZOS, lugaresDeSueltos } from './fisica_cosas.js';

const QUIETO = 0; // capa del suelo
const MUEVE = 1; // capa de lo que se mueve
const LADO = 8; // metros de cada loseta de suelo
const N = 32; // puntos por lado de la loseta
const CERCA = 16; // las cosas sueltas solo pesan cuando andas por ahi
const az = (a, b) => a + Math.random() * (b - a);
const m1 = new THREE.Matrix4();
const m2 = new THREE.Matrix4();
const v1 = new THREE.Vector3();
const v2 = new THREE.Vector3();
const q1 = new THREE.Quaternion();
const q2 = new THREE.Quaternion();
const Y = new THREE.Vector3(0, 1, 0);

class Fisica {
  listo = false;
  l = [];
  losetas = new Map();

  async abrir() {
    try {
      const [{ default: init }, wasmBinary] = await Promise.all([
        import(new URL('../libs/jolt.js', import.meta.url).href),
        fetch('libs/jolt.bin').then(r => {
          if (!r.ok) {
            throw new Error('falta jolt.bin');
          }
          return r.arrayBuffer();
        }),
      ]);
      const J = (this.J = await init({
        instantiateWasm: (piezas, listo) => {
          WebAssembly.instantiate(wasmBinary, piezas).then(r => listo(r.instance, r.module));
          return {};
        },
      }));
      const a = new J.JoltSettings();
      a.mMaxBodies = 512;
      a.mMaxBodyPairs = 2048;
      a.mMaxContactConstraints = 1024;
      a.mMaxWorkerThreads = 0;
      const pares = new J.ObjectLayerPairFilterTable(2);
      pares.EnableCollision(QUIETO, MUEVE);
      pares.EnableCollision(MUEVE, MUEVE);
      const capas = new J.BroadPhaseLayerInterfaceTable(2, 2);
      const b0 = new J.BroadPhaseLayer(0);
      const b1 = new J.BroadPhaseLayer(1);
      capas.MapObjectToBroadPhaseLayer(QUIETO, b0);
      capas.MapObjectToBroadPhaseLayer(MUEVE, b1);
      J.destroy(b0);
      J.destroy(b1);
      a.mObjectLayerPairFilter = pares;
      a.mBroadPhaseLayerInterface = capas;
      a.mObjectVsBroadPhaseLayerFilter = new J.ObjectVsBroadPhaseLayerFilterTable(capas, 2, pares, 2);
      this.jolt = new J.JoltInterface(a);
      J.destroy(a);
      this.sis = this.jolt.GetPhysicsSystem();
      this.bi = this.sis.GetBodyInterface();
      // reciclados: crear objetos de Jolt en cada cuadro gastaria memoria
      this.jv = new J.Vec3(0, 0, 0);
      this.jr = new J.RVec3(0, 0, 0);
      this.jq = new J.Quat(0, 0, 0, 1);
      this.pie = this.cuerpo({ t: 'capsula', r: 0.34, h: 0.5 }, v1.set(0, -500, 0), q1.identity(), 60, {
        lleva: true,
      });
      this.listo = true;
    } catch (e) {
      console.warn('sin Jolt:', e);
    }
  }

  // ---------- piezas de Jolt
  /** Crea un cuerpo. forma: { t: 'capsula'|'caja'|'bola'|'cilindro', r, h, c } en metros. */
  cuerpo(forma, p, q, masa, o = {}) {
    const { J, bi } = this;
    let s;
    if (forma.t === 'caja') {
      const c = new J.Vec3(...forma.c);
      s = new J.BoxShape(c, 0.01);
      J.destroy(c);
    } else if (forma.t === 'bola') {
      s = new J.SphereShape(forma.r);
    } else if (forma.t === 'cilindro') {
      s = new J.CylinderShape(forma.h, forma.r, 0.01);
    } else {
      s = new J.CapsuleShape(Math.max(0.01, forma.h), forma.r);
    }
    const tipo = o.lleva ? J.EMotionType_Kinematic : J.EMotionType_Dynamic;
    const a = new J.BodyCreationSettings(s, this.#r(p), this.#q(q), tipo, MUEVE);
    a.mOverrideMassProperties = J.EOverrideMassProperties_CalculateInertia;
    a.mMassPropertiesOverride.mMass = masa;
    a.mFriction = o.friccion ?? 0.7;
    a.mRestitution = o.bota ?? 0.15;
    a.mLinearDamping = 0.08;
    a.mAngularDamping = o.freno ?? 0.25;
    a.mMaxLinearVelocity = 25;
    if (o.grupo) {
      a.mCollisionGroup.SetGroupFilter(o.grupo.filtro);
      a.mCollisionGroup.SetGroupID(o.grupo.id);
      a.mCollisionGroup.SetSubGroupID(o.grupo.i);
    }
    const b = bi.CreateBody(a);
    J.destroy(a);
    bi.AddBody(b.GetID(), o.dormido ? J.EActivation_DontActivate : J.EActivation_Activate);
    return b;
  }
  #r(p) {
    this.jr.Set(p.x, p.y, p.z);
    return this.jr;
  }
  #v(x, y, z) {
    this.jv.Set(x, y, z);
    return this.jv;
  }
  #q(q) {
    this.jq.Set(q.x, q.y, q.z, q.w);
    return this.jq;
  }
  quitaCuerpo(b) {
    this.bi.RemoveBody(b.GetID());
    this.bi.DestroyBody(b.GetID());
  }

  // ---------- el suelo: losetas que se copian del mundo solo donde hace falta
  #suelo(x, y, z) {
    const M = 1.2;
    for (const X of [x - M, x + M]) {
      for (const Z of [z - M, z + M]) {
        const i = Math.floor(X / LADO);
        const k = Math.floor(Z / LADO);
        const piso = this.w.altura(X, Z, y + 0.6);
        const clave = `${i},${k},${Math.round(Math.max(-60, piso) / 4)}`;
        const ya = this.losetas.get(clave);
        if (ya) {
          ya.t = 3;
        } else {
          this.losetas.set(clave, { b: this.#loseta(i * LADO, k * LADO, y + 0.6), t: 3 });
        }
      }
    }
  }
  #loseta(x0, z0, y) {
    const { J, bi, w } = this;
    const paso = LADO / (N - 2); // un poco mas ancha que su cuadro: no deja rendijas
    const a = new J.HeightFieldShapeSettings();
    a.mSampleCount = N;
    a.mBlockSize = 4;
    a.mScale = this.#v(paso, 1, paso);
    a.mHeightSamples.resize(N * N);
    const alturas = new Float32Array(J.HEAPF32.buffer, J.getPointer(a.mHeightSamples.data()), N * N);
    for (let k = 0; k < N; k++) {
      for (let i = 0; i < N; i++) {
        const x = x0 + (i - 0.5) * paso;
        const z = z0 + (k - 0.5) * paso;
        const h = Math.max(-200, w.altura(x, z, y));
        alturas[k * N + i] = h + (h > y - 3 && !w.libre(v2.set(x, h + 0.7, z)) ? 2.5 : 0);
      }
    }
    const r = a.Create();
    const forma = r.Get();
    const c = new J.BodyCreationSettings(
      forma,
      this.#r({ x: x0 - 0.5 * paso, y: 0, z: z0 - 0.5 * paso }),
      this.#q(q2.identity()),
      J.EMotionType_Static,
      QUIETO,
    );
    c.mFriction = 0.8;
    const b = bi.CreateBody(c);
    J.destroy(c);
    J.destroy(a);
    bi.AddBody(b.GetID(), J.EActivation_DontActivate);
    return b;
  }

  // ---------- entrar y salir de un mundo
  entrar(id, vida, mundo, son) {
    this.soltar();
    Object.assign(this, { vida, w: mundo, son, id });
    if (!this.listo) {
      return;
    }
    for (const [k, x, y, z, yaw] of lugaresDeSueltos(id, mundo)) {
      this.#ponSuelto(k, x, y, z, yaw);
    }
  }
  soltar() {
    for (const c of [...this.l]) {
      this.#olvida(c);
    }
    for (const q of this.losetas.values()) {
      this.quitaCuerpo(q.b);
    }
    this.losetas.clear();
  }
  #olvida(c) {
    for (const u of c.uniones || []) {
      this.sis.RemoveConstraint(u);
    }
    for (const p of c.partes) {
      if (p.b) {
        this.quitaCuerpo(p.b);
        p.b = null;
      }
    }
    c.e.s.regresa(c.fila);
    this.l.splice(this.l.indexOf(c), 1);
  }

  /** Un robot vencido se desploma con sus propios huesos. Devuelve false si no se puede. */
  desploma(ser, dx, dz, fuerza) {
    const plan = this.listo && esqueleto(ser.s.h);
    const fila = plan ? ser.s.pide() : -1;
    if (fila < 0) {
      return false;
    }
    const { J } = this;
    const mundo = new THREE.Matrix4().compose(
      v1.set(ser.x, ser.y, ser.z),
      q1.setFromAxisAngle(Y, ser.yaw),
      v2.setScalar(ser.esc),
    );
    const pose = ser.s.lee(ser.clip.fila + Math.min(ser.clip.c - 1, Math.floor(ser.f)));
    const filtro = new J.GroupFilterTable(plan.length);
    for (let i = 0; i < plan.length; i++) {
      for (let k = 0; k < i; k++) {
        if (plan[i].de === k || !plan[i].choca || !plan[k].choca) {
          filtro.DisableCollision(k, i);
        }
      }
    }
    const id = (this.ng = (this.ng || 0) + 1);
    const partes = plan.map((p, i) => {
      const g = m1.multiplyMatrices(mundo, pose[p.guia]).clone();
      const q0 = new THREE.Quaternion().setFromUnitVectors(Y, v1.subVectors(p.b, p.a).normalize());
      const centro = p.a.clone().lerp(p.b, 0.5);
      const q = new THREE.Quaternion().setFromRotationMatrix(m2.extractRotation(g)).multiply(q0);
      const k = ser.esc;
      const forma = { t: 'capsula', r: p.r * k, h: (p.a.distanceTo(p.b) / 2) * k };
      const b = this.cuerpo(forma, centro.clone().applyMatrix4(g), q, p.masa * k ** 3, {
        grupo: { filtro, id, i },
        freno: plan.length > 1 ? 0.5 : 2.2,
      });
      const f = fuerza * (p.golpe ?? 1);
      b.SetLinearVelocity(this.#v(dx * f + az(-0.4, 0.4), f * 0.42 + az(0, 0.5), dz * f + az(-0.4, 0.4)));
      b.SetAngularVelocity(this.#v(dz * f * 0.7 + az(-1, 1), az(-2, 2), -dx * f * 0.7 + az(-1, 1)));
      return { b, huesos: p.huesos, g, inv: new THREE.Matrix4().compose(centro, q0, v2.set(1, 1, 1)).invert() };
    });
    const uniones = [];
    plan.forEach((p, i) => {
      if (p.de === undefined) {
        return;
      }
      const c = new J.SwingTwistConstraintSettings();
      const en = this.#r(v1.copy(p.a).applyMatrix4(partes[i].g));
      c.mPosition1 = en;
      c.mPosition2 = en;
      v1.subVectors(p.b, p.a).transformDirection(partes[i].g);
      const eje = this.#v(v1.x, v1.y, v1.z);
      c.mTwistAxis1 = eje;
      c.mTwistAxis2 = eje;
      v2.set(Math.abs(v1.y) > 0.8 ? 1 : 0, Math.abs(v1.y) > 0.8 ? 0 : 1, 0).cross(v1).normalize();
      const plano = this.#v(v2.x, v2.y, v2.z);
      c.mPlaneAxis1 = plano;
      c.mPlaneAxis2 = plano;
      c.mNormalHalfConeAngle = c.mPlaneHalfConeAngle = p.abre ?? 0.9;
      c.mTwistMinAngle = -0.5;
      c.mTwistMaxAngle = 0.5;
      c.mMaxFrictionTorque = p.masa * 0.35;
      const u = c.Create(partes[p.de].b, partes[i].b);
      J.destroy(c);
      this.sis.AddConstraint(u);
      uniones.push(u);
    });
    this.l.push({ e: ser, partes, uniones, fila, t: 0, esc: ser.esc, tipo: 'robot' });
    ser.incl = ser.lado = 0;
    this.#copia(this.l.at(-1));
    return true;
  }

  /** Placas, engranes y cables que saltan. tin: el color del robot que se rompio. */
  pedazos(x, y, z, dx, dz, fuerza, tin) {
    const s = this.listo && this.vida.esp.get('trozos');
    const fila = s ? s.pide() : -1;
    if (fila < 0) {
      return;
    }
    const e = this.vida.actor('trozos', x, y, z, 0, { r: 0, sinMancha: true, anima: false, ...(tin ? { tin } : {}) });
    const partes = PEDAZOS.map((forma, i) => {
      const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(az(0, 6), az(0, 6), az(0, 6)));
      const b = this.cuerpo(forma, v1.set(x + az(-0.15, 0.15), y + az(-0.2, 0.25), z + az(-0.15, 0.15)), q, forma.kg, {
        bota: 0.35,
        friccion: 0.55,
      });
      const f = fuerza * az(0.5, 1.2);
      b.SetLinearVelocity(this.#v(dx * f + az(-2, 2), az(1.6, 4.2), dz * f + az(-2, 2)));
      b.SetAngularVelocity(this.#v(az(-14, 14), az(-14, 14), az(-14, 14)));
      return this.#suelta(s, i, b);
    });
    this.l.push({ e, partes, fila, t: 0, esc: 1, tipo: 'pedazos' });
    this.#copia(this.l.at(-1));
  }
  /** Un hueso que es un objeto completo: su reposo es el centro del objeto. */
  #suelta(s, i, b) {
    const [x, y, z] = s.h.reposo[i];
    return { b, huesos: [i], inv: new THREE.Matrix4().makeTranslation(-x, -y, -z) };
  }

  #ponSuelto(k, x, y, z, yaw) {
    const s = this.vida.esp.get('bultos');
    const fila = s ? s.pide() : -1;
    if (fila < 0) {
      return;
    }
    const F = SUELTOS[k];
    const e = this.vida.actor('bultos', x, y, z, 0, { r: 0, sinMancha: true, anima: false });
    const p = this.#suelta(s, s.h.huesos.indexOf(k), null);
    const c = {
      e,
      partes: [p],
      fila,
      t: 0,
      esc: 1,
      tipo: 'suelto',
      k,
      F,
      p: new THREE.Vector3(x, y + F.alto, z),
      q: new THREE.Quaternion().setFromAxisAngle(Y, yaw),
      casa: [x, y + F.alto, z],
      vy: 0,
    };
    this.l.push(c);
    this.#copia(c);
  }

  /** Empuja lo suelto que este cerca (patadas, golpes, pisotones). Devuelve cuantos movio. */
  empuja(x, y, z, dx, dz, fuerza, radio) {
    let n = 0;
    for (const c of this.listo ? this.l : []) {
      for (const p of c.partes) {
        if (!p.b) {
          continue;
        }
        const w = p.b.GetPosition();
        const X = w.GetX() - x;
        const Z = w.GetZ() - z;
        const d = Math.hypot(X, Z);
        if (d > radio || Math.abs(w.GetY() - y) > 1.3) {
          continue;
        }
        const f = fuerza * (c.F?.salta ?? 1) * (1 - (d / radio) * 0.4);
        const [ex, ez] = dx || dz ? [dx, dz] : [X / (d || 1), Z / (d || 1)];
        this.bi.ActivateBody(p.b.GetID());
        p.b.SetLinearVelocity(this.#v(ex * f + az(-0.3, 0.3), f * 0.42, ez * f + az(-0.3, 0.3)));
        p.b.SetAngularVelocity(this.#v(ez * f * 1.4, az(-2, 2), -ex * f * 1.4));
        if (c.tipo === 'suelto') {
          n++;
          this.alPatear?.(c, w);
        }
      }
    }
    return n;
  }

  // ---------- cada cuadro
  actualizar(dt, jug, cine = false) {
    if (!this.listo || !this.l.length || dt <= 0) {
      return;
    }
    const pos = jug.pos;
    let hay = false;
    for (const c of [...this.l]) {
      c.t += dt;
      if (!this.vida.l.includes(c.e)) {
        this.#olvida(c);
        continue;
      }
      if (c.tipo === 'pedazos' && c.t > 14) {
        this.vida.saca(c.e);
        continue;
      }
      if (c.tipo === 'suelto') {
        c.e.oculto = cine;
        this.#despierta(c, pos);
      }
      for (const p of c.partes) {
        if (p.b?.IsActive()) {
          hay = true;
          const w = p.b.GetPosition();
          this.#suelo(w.GetX(), w.GetY(), w.GetZ());
        }
      }
    }
    if (!hay && !this.l.some(c => c.partes[0].b && c.tipo === 'suelto')) {
      return;
    }
    // tu cuerpo empuja lo que tocas; en coche, mas ancho
    const alto = pos.y + 0.86;
    if (this.pie.GetPosition().GetY() < -400 || Math.abs(this.pie.GetPosition().GetX() - pos.x) > 4) {
      this.bi.SetPosition(this.pie.GetID(), this.#r({ x: pos.x, y: alto, z: pos.z }), this.J.EActivation_Activate);
    } else {
      this.pie.MoveKinematic(this.#r({ x: pos.x, y: alto, z: pos.z }), this.#q(q2.identity()), dt);
    }
    if (jug.vehiculo && jug.v > 3) {
      this.empuja(pos.x, pos.y + 0.5, pos.z, 0, 0, Math.min(9, jug.v * 0.6), 2.1);
    }
    const t = Math.min(dt, 0.05);
    this.jolt.Step(t, t > 1 / 50 ? 2 : 1);
    for (const c of this.l) {
      if (c.partes.some(p => p.b?.IsActive())) {
        this.#copia(c);
        this.#suena(c);
      }
    }
    for (const [k, q] of this.losetas) {
      if ((q.t -= dt) < 0 && !hay) {
        this.quitaCuerpo(q.b);
        this.losetas.delete(k);
      }
    }
  }
  /** Lo suelto pesa cuando te acercas y descansa cuando te vas. */
  #despierta(c, pos) {
    const p = c.partes[0];
    const d = Math.hypot(c.p.x - pos.x, c.p.z - pos.z);
    if (!p.b && d < CERCA && Math.abs(c.p.y - pos.y) < 6) {
      this.#suelo(c.p.x, c.p.y, c.p.z);
      p.b = this.cuerpo(c.F, c.p, c.q, c.F.kg, { bota: 0.25, friccion: 0.6, dormido: true });
    } else if (p.b && (d > CERCA + 5 || c.p.y < pos.y - 30)) {
      if (c.p.y < pos.y - 30) {
        c.p.set(...c.casa);
        c.q.identity();
      }
      this.quitaCuerpo(p.b);
      p.b = null;
      this.#copia(c);
    } else if (p.b) {
      const w = c.p;
      if (d < 3) {
        this.#suelo(w.x, w.y, w.z);
      }
    }
  }
  #suena(c) {
    if (c.tipo === 'pedazos') {
      return;
    }
    const vy = c.partes[0].b.GetLinearVelocity().GetY();
    if (c.vy < -1.6 && vy > c.vy * 0.4 && (c.son || 0) < c.t) {
      c.son = c.t + 0.18;
      const f = Math.min(1, -c.vy / 6);
      const { grave = 150, brilla = 900 } = c.F || {};
      this.son?.tono?.(0, 0.16, grave, 0.16 * f, 'triangle', 0.5, 0.002, grave * 0.6);
      this.son?.ruido?.(0, 0.09, brilla, 0.7, 0.22 * f, 'bandpass', 0.3, brilla * 0.5);
    }
    c.vy = vy;
  }

  /** De Jolt a los huesos del dibujo. El origen viaja con el cuerpo para no perder precision. */
  #copia(c) {
    const { e } = c;
    const lugar = p => {
      if (p.b) {
        const w = p.b.GetPosition();
        const r = p.b.GetRotation();
        v1.set(w.GetX(), w.GetY(), w.GetZ());
        q1.set(r.GetX(), r.GetY(), r.GetZ(), r.GetW());
        if (c.tipo === 'suelto') {
          c.p.copy(v1);
          c.q.copy(q1);
        }
      } else {
        v1.copy(c.p);
        q1.copy(c.q);
      }
    };
    lugar(c.partes[0]);
    const alto = c.tipo === 'suelto' ? 0.4 : e.s.alto * 0.4;
    e.x = v1.x;
    e.y = v1.y - alto;
    e.z = v1.z;
    e.yaw = 0;
    const datos = e.s.fila(c.fila);
    datos.fill(0);
    for (const p of c.partes) {
      lugar(p);
      v1.set((v1.x - e.x) / c.esc, (v1.y - e.y) / c.esc, (v1.z - e.z) / c.esc);
      m1.compose(v1, q1, v2.set(1, 1, 1)).multiply(p.inv);
      const M = m1.elements;
      for (const h of p.huesos) {
        for (let f = 0; f < 3; f++) {
          for (let k = 0; k < 4; k++) {
            datos[h * 12 + f * 4 + k] = THREE.DataUtils.toHalfFloat(M[k * 4 + f]);
          }
        }
      }
    }
    e.s.sube(c.fila);
    e.clip = { fila: c.fila, c: 1, fps: 1, dur: 1, vel: 0 };
    e.f = e.m = 0;
    e.b = null;
    e.anima = false;
  }
}
export const fisica = new Fisica();
