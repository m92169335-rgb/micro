// La vida de los mundos: caminar, trabajar, platicar, esquivar a Claude, dormir. Todo sucede aunque nadie mire.
import * as THREE from 'three';
import { Especie, Manchas } from './seres.js';
import { fisica } from './fisica.js';
import { MUNDOS } from './poblacion.js';
import { VOCES, NOMBRE, SALUDO, GENTE, KIWI } from './voces.js';
import { az, uno, ang, RADIO, v1, esf } from './vida_comun.js';
import { director, cuantosPasean, nace, sueltaParvada, sueltaFarol } from './vida_nacer.js';
import { seQueda, conversa, pasea, vivePerro, vuelaAve, rondaFarolero } from './vida_andar.js';

const cache = new Map();

export class Vida {
  constructor({ base, ui, son }) {
    Object.assign(this, { base, ui, son });
    this.l = [];
    this.esp = new Map();
    this.manchas = new Manchas();
    this.fr = new THREE.Frustum();
    this.mt = new THREE.Matrix4();
    this.densidad = 1;
    this.t = 0;
    this.turno = 0;
  }
  // ---------- armar un mundo
  async entrar(id, esc, mundo, jug, ext) {
    this.soltar();
    const turno = ++this.turno;
    const ficha = MUNDOS[id];
    this.id = id;
    this.w = mundo;
    this.jug = jug;
    this.ext = ext;
    this.M = ficha;
    this.esc = esc;
    if (!ficha) {
      return;
    }
    this.z = ext ? mundo.z : null;
    const pedidos = new Set();
    this.plan = [];
    this.k = null;
    ficha.escenas?.(director(this, pedidos));
    for (const [k] of [...(ficha.gente || []), ...(ficha.barrio || []).flatMap(b => b.gente)]) {
      pedidos.add(k);
    }
    if (fisica.listo) {
      pedidos.add('bultos').add('trozos');
    }
    if (ficha.aves) {
      pedidos.add('ave');
    }
    if (ficha.faroles) {
      pedidos.add('farolero');
    }
    await Promise.all(
      [...pedidos].map(async k => {
        if (!cache.has(k)) {
          cache.set(
            k,
            Especie.cargar(this.base, k).catch(e => {
              cache.delete(k);
              throw e;
            }),
          );
        }
        const s = await cache.get(k);
        this.esp.set(k, s);
      }),
    );
    if (turno !== this.turno) {
      return;
    }
    this.g = new THREE.Group();
    for (const s of this.esp.values()) {
      const cuerpo = s.vestir(ext);
      if (ext) {
        cuerpo.forEach((q, i) => {
          q.userData.d = i ? 40 : 6;
        });
      }
      this.g.add(...cuerpo);
    }
    this.g.add(this.manchas.o);
    esc.add(this.g);
    this.se = new THREE.Scene();
    for (const s of this.esp.values()) {
      this.se.add(s.sm);
    }
    for (const p of this.plan) {
      p();
    }
    this.plan = [];
    this.meta = Math.round((ficha.n || 0) * this.densidad);
    for (let i = 0; i < this.meta * 14 && cuantosPasean(this) < this.meta; i++) {
      nace(this, true);
    }
    if (ficha.aves) {
      sueltaParvada(this, ficha.aves);
    }
    for (let i = 0; i < (ficha.faroles || 0); i++) {
      sueltaFarol(this);
    }
    this.activa = true;
    if (ext) {
      mundo.cielo.extra = c => {
        const r = mundo.r;
        const a = r.autoClear;
        r.autoClear = false;
        r.render(this.se, c);
        r.autoClear = a;
      };
    }
  }
  soltar() {
    this.activa = false;
    this.l = [];
    this.hablando = null;
    this.cerca = null;
    this.k = null;
    this.g?.removeFromParent();
    this.g = null;
    for (const s of this.esp.values()) {
      s.t.forEach(t => {
        t.n = 0;
        t.listo();
      });
    }
    this.esp = new Map();
  }

  alta(tipo, x, y, z, yaw, ex = {}) {
    const especie = this.esp.get(tipo);
    const ser = {
      s: especie,
      k: tipo,
      x,
      y,
      z,
      yaw,
      esc: especie.esc * (especie.h.robot || tipo === 'kiwi' ? 1 : az(0.94, 1.06)),
      tin: especie.tinte(Math.random),
      f: 0,
      fb: 0,
      m: 0,
      b: null,
      rit: az(0.92, 1.08),
      te: az(2, 9),
      r: RADIO[tipo] || 0.32,
      v: 0,
      ...ex,
    };
    if (especie.h.robot && tipo !== 'limpiador') {
      ser.voz = 'robot';
    }
    const clip = ser.fijo ? uno(ser.fijo) : 'quieto';
    ser.clip = especie.clips[clip] || especie.clips.quieto || Object.values(especie.clips)[0];
    ser.f = az(ser.clip.c - 1);
    this.l.push(ser);
    return ser;
  }
  // ---------- actores de la historia
  /** Agrega especies al mundo ya cargado. */
  async traer(ks) {
    const turno = this.turno;
    await Promise.all(
      ks
        .filter(k => !this.esp.has(k))
        .map(async k => {
          if (!cache.has(k)) {
            cache.set(
              k,
              Especie.cargar(this.base, k).catch(e => {
                cache.delete(k);
                throw e;
              }),
            );
          }
          const s = await cache.get(k);
          if (turno !== this.turno || this.esp.has(k)) {
            return;
          }
          this.esp.set(k, s);
          const o = s.vestir(this.ext);
          if (this.ext) {
            o.forEach((q, i) => {
              q.userData.d = i ? 40 : 6;
            });
          }
          this.g.add(...o);
          this.se.add(s.sm);
        }),
    );
  }
  /** Un actor no decide nada: la escena lo mueve. ex: { anima: false = cuadro fijo en e.f, r: radio de choque, sinMancha, tin } */
  actor(k, x, y, z, yaw = 0, ex = {}) {
    const ser = this.alta(k, x, y ?? this.alt(x, z, 1e4), z, yaw, { rol: 'actor', ...ex });
    ser.esc = ex.esc ?? ser.s.esc;
    return ser;
  }
  saca(ser) {
    const i = this.l.indexOf(ser);
    if (i >= 0) {
      this.l.splice(i, 1);
    }
    if (this.hablando?.e === ser) {
      this.#calla();
    }
    if (this.k === ser) {
      this.k = null;
    }
  }
  clip(e, n, fund = 0.35, desde) {
    this.pon(e, n, fund, desde);
  }
  lleva(ser, x, z, dt, anim = 'caminar', vel, alto = 'quieto') {
    const dx = x - ser.x;
    const dz = z - ser.z;
    const distancia = Math.hypot(dx, dz);
    const clip = ser.s.clips[anim];
    if (distancia < 0.15) {
      ser.v = 0;
      this.pon(ser, alto, 0.4);
      return true;
    }
    const rapidez = Math.min(vel ?? (clip?.vel || 1), Math.max(0.5, distancia * 2.4));
    ser.v += (rapidez - ser.v) * (1 - Math.exp(-dt * 5));
    this.gira(ser, Math.atan2(dx, dz), dt, 5);
    const paso = Math.min(distancia, ser.v * dt);
    ser.x += (dx / distancia) * paso;
    ser.z += (dz / distancia) * paso;
    this.pon(ser, anim, 0.3);
    if (!ser.vuela) {
      this.pisa(ser, dt);
    }
    return false;
  }
  // ---------- terreno
  alt(x, z, y) {
    return this.w.altura(x, z, y);
  }
  nivel(x, z) {
    return this.z?.cielo === 'interior' ? 4 : 1e4;
  }
  mojado(y) {
    return this.z?.agua !== undefined && y < this.z.agua + 0.02;
  }
  pend(x, z, y) {
    return (
      Math.max(
        Math.abs(this.alt(x + 1, z, y) - this.alt(x - 1, z, y)),
        Math.abs(this.alt(x, z + 1, y) - this.alt(x, z - 1, y)),
      ) / 2
    );
  }
  fuera(punto, r) {
    const x = punto.x;
    const z = punto.z;
    (this.w.choca || this.w).resolver(punto, r);
    return Math.hypot(punto.x - x, punto.z - z) > 0.004;
  }
  sirve(x, y, z, r) {
    if (this.z) {
      const mitad = (this.z.limite || this.z.lado * 0.47) - 1;
      if (Math.abs(x) > (this.z.limiteX || mitad) || Math.abs(z) > (this.z.limiteZ || mitad)) {
        return false;
      }
    }
    if (this.mojado(y) || y < -200) {
      return false;
    }
    return !this.fuera({ x, y, z }, r + 0.1);
  }
  /** Cuanto se puede avanzar en linea recta sin chocar, mojarse ni caerse. */
  camino(x, y, z, a, L, r) {
    const seno = Math.sin(a);
    const coseno = Math.cos(a);
    const tramo = Math.max(0.7, r * 0.8);
    let d = 0;
    while (d < L) {
      const siguiente = d + tramo;
      const X = x + seno * siguiente;
      const Z = z + coseno * siguiente;
      const suelo = this.alt(X, Z, y);
      if (Math.abs(suelo - y) > tramo * 0.55 || !this.sirve(X, suelo, Z, r)) {
        break;
      }
      y = suelo;
      d = siguiente;
    }
    return d;
  }

  // ---------- animacion
  pon(ser, nombre, fund = 0.35, desde) {
    const clip = ser.s.clips[nombre];
    if (!clip || clip === ser.clip) {
      return;
    }
    ser.b = ser.clip;
    ser.fb = ser.f;
    ser.m = 1;
    ser.vm = 1 / fund;
    ser.clip = clip;
    ser.f = desde ?? (clip.ciclo ? (clip.vel && ser.b.vel ? (ser.f / ser.b.c) * clip.c : az(clip.c - 1)) : 0);
    ser.fin = false;
  }
  #anima(ser, dt) {
    const clip = ser.clip;
    const ritmo = clip.vel && !ser.c ? ser.v / clip.vel : ser.rit;
    ser.f += dt * clip.fps * (clip.vel ? Math.min(1.7, Math.max(0.25, ritmo)) : ser.rit);
    if (ser.f >= clip.c) {
      if (clip.ciclo) {
        ser.f %= clip.c;
      } else {
        ser.f = clip.c - 0.01;
        ser.fin = true;
      }
    }
    if (ser.b) {
      ser.m -= dt * ser.vm;
      if (ser.m <= 0) {
        ser.b = null;
      }
    }
  }
  gira(e, a, dt, k = 5) {
    e.yaw += ang(e.yaw, a) * (1 - Math.exp(-dt * k));
  }
  pisa(ser, dt) {
    const suelo = this.alt(ser.x, ser.z, ser.y + 0.1);
    ser.y += (suelo - ser.y) * (1 - Math.exp(-dt * 12));
    if (ser.r > 0.5 || ser.k === 'kiwi') {
      const largo = ser.r * 0.8 + 0.2;
      const seno = Math.sin(ser.yaw);
      const coseno = Math.cos(ser.yaw);
      const inclina =
        (this.alt(ser.x + seno * largo, ser.z + coseno * largo, ser.y + 0.6) -
          this.alt(ser.x - seno * largo, ser.z - coseno * largo, ser.y + 0.6)) /
        (2 * largo);
      ser.incl =
        (ser.incl || 0) +
        (Math.max(-0.5, Math.min(0.5, inclina)) - (ser.incl || 0)) * (1 - Math.exp(-dt * 5));
    }
  }

  // ---------- platicar
  usar() {
    if (this.muda) {
      return false;
    }
    if (this.hablando) {
      this.#sigue();
      return true;
    }
    const ser = this.cerca;
    if (!ser) {
      return false;
    }
    const posJug = this.jug.pos;
    this.jug.meta = Math.atan2(ser.x - posJug.x, ser.z - posJug.z);
    if (ser.k === 'kiwi') {
      ser.est = 'caricia';
      ser.te = 5.2;
      this.jug.rob.sentir('feliz');
      this.jug.humor = 'feliz';
      this.nK = (this.nK ?? -1) + 1;
      this.ui.voz(KIWI[this.nK % KIWI.length]);
      this.tv = 4.6;
      this.son.habla('jadeo');
      return true;
    }
    const frases = VOCES[ser.k];
    if (!frases?.length) {
      return false;
    }
    this.vis ??= {};
    const vez = (this.vis[ser.k] = (this.vis[ser.k] ?? Math.floor(az(frases.length)) - 1) + 1);
    ser.dice ??= vez % frases.length;
    this.hablando = {
      e: ser,
      l: frases[ser.dice],
      i: -1,
      nom: (ser.nom ??= GENTE[ser.k] ? uno(NOMBRE[GENTE[ser.k]]) : ''),
    };
    ser.dice = (ser.dice + 1) % frases.length;
    this.#sigue();
    return true;
  }
  #sigue() {
    const platica = this.hablando;
    if (++platica.i >= platica.l.length) {
      return this.#calla();
    }
    const texto = platica.l[platica.i];
    this.ui.voz(platica.nom ? `${platica.nom}: «${texto}»` : texto);
    platica.t = 2.6 + texto.length * 0.062;
    const clips = platica.e.s.clips;
    if (!platica.e.sentado) {
      this.pon(
        platica.e,
        uno(
          ['platica', 'platica2', 'platica3', 'platica4', 'platica5'].filter(
            n => clips[n] && clips[n] !== platica.e.clip,
          ),
        ) || platica.e.clip.n,
        0.35,
      );
    }
    this.son.habla(
      platica.e.s.h.kirk ? platica.e.k : platica.e.voz || 'persona',
      0,
      texto.length,
      platica.e.x + platica.e.tin[0],
    );
  }
  /** Gesto de la cara: parpadeo (entero 0 a 15) y boca (fraccion). */
  #cara(ser) {
    const reloj = this.t * (0.9 + (ser.fz ??= Math.random()) * 0.2) + ser.fz * 40;
    const ciclo = reloj % (3.1 + ser.fz * 1.7);
    const parpado = ciclo < 0.16 ? Math.sin((ciclo / 0.16) * Math.PI) : 0;
    const trama = this.trama?.();
    const habla =
      this.hablando?.e === ser ||
      (trama?.dicho && trama.foco === ser && / «/.test(trama.dicho.t || trama.dicho)) ||
      (ser.G && ser.G.turno === ser.j && /platica/.test(ser.clip.n));
    ser.bo =
      (ser.bo || 0) +
      ((habla ? Math.max(0, Math.sin(this.t * 17 + ser.fz * 9) * 0.5 + Math.sin(this.t * 11.3) * 0.5) : 0) -
        (ser.bo || 0)) *
        0.45;
    ser.cara = Math.round(parpado * 15) + Math.min(0.98, ser.bo * 0.85);
  }
  #calla() {
    const ser = this.hablando?.e;
    this.hablando = null;
    this.ui.voz('');
    if (ser) {
      ser.te = 0.3;
      if (ser.rol === 'pasea') {
        ser.pausa = 1;
        this.pon(ser, 'quieto', 0.4);
      }
    }
  }
  // ---------- cada cuadro
  actualizar(dt, cam, hora = 12) {
    if (!this.activa) {
      return;
    }
    this.t += dt;
    const jugador = this.jug;
    const posJug = jugador.pos;
    const ficha = this.M;
    this.fr.setFromProjectionMatrix(this.mt.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    const posCam = cam.position;
    this.veci = this.l.filter(
      e =>
        e.rol !== 'ave' &&
        e.rol !== 'farol' &&
        Math.abs(e.x - posJug.x) < 60 &&
        Math.abs(e.z - posJug.z) < 60,
    );
    if (ficha.n) {
      const noche = this.z?.cielo !== 'interior' && (hora > 22 || hora < 5);
      const n = Math.round(this.meta * (noche ? 0.4 : 1));
      for (let i = 0; i < 3 && cuantosPasean(this) < n; i++) {
        nace(this, false);
      }
    }
    this.nf = (this.nf || 0) + 1;
    this.grandes = false;
    let mej = null;
    let mejorDistancia = 1e9;
    const conQuien = this.hablando?.e;
    const frenteX = Math.sin(jugador.giro);
    const frenteZ = Math.cos(jugador.giro);
    for (let i = this.l.length - 1; i >= 0; i--) {
      const ser = this.l[i];
      const dx = ser.x - posJug.x;
      const dz = ser.z - posJug.z;
      const distancia = Math.hypot(dx, dz, (ser.y - posJug.y) * 0.7);
      if (ser.rol === 'pasea' && !ser.fijoSiempre && distancia > ficha.r[1] * 1.45) {
        this.l.splice(i, 1);
        continue;
      } // lejos se piensa y se anima un cuadro si y otro no (o uno de tres), con el tiempo junto: la velocidad es la misma
      const dtSer = dt;
      let dt_ = dtSer + (ser.deb || 0);
      if (
        distancia > 36 &&
        ser.rol !== 'actor' &&
        ser.rol !== 'kiwi' &&
        ser !== conQuien &&
        (this.nf + (ser.tn ??= this.tn = (this.tn || 0) + 1)) % (distancia > 75 ? 3 : 2)
      ) {
        ser.deb = dt_;
        continue;
      }
      ser.deb = 0;
      if (ser.rol === 'actor') {
        if (ser.anima !== false) {
          this.#anima(ser, dt);
        }
      } else if (distancia < 110 || ser.rol === 'ave') {
        const dt = dt_;
        if (ser === conQuien) {
          if (!ser.sentado) {
            this.gira(ser, Math.atan2(-dx, -dz), dt, 5);
            ser.v = 0;
          }
          if ((this.hablando.t -= dt) < 0) {
            this.#sigue();
          }
          if (distancia > 5.5) {
            this.#calla();
          }
        } else if (ser.rol === 'fijo') {
          seQueda(this, ser, dt, distancia);
        } else if (ser.rol === 'platica') {
          conversa(this, ser, dt);
        } else if (ser.rol === 'pasea') {
          pasea(this, ser, dt, distancia);
        } else if (ser.rol === 'kiwi') {
          vivePerro(this, ser, dt, distancia, hora);
        } else if (ser.rol === 'ave') {
          vuelaAve(this, ser, dt);
        } else if (ser.rol === 'farol') {
          rondaFarolero(this, ser, dt, distancia, hora);
        }
        this.#anima(ser, dt);
      }
      const alcance = ser.r + 1.95;
      if (
        distancia < alcance + 0.6 &&
        ser.rol !== 'actor' &&
        !ser.mudo &&
        (VOCES[ser.k]?.length || ser.k === 'kiwi') &&
        Math.abs(ser.y - posJug.y) < 1.6
      ) {
        const d = Math.hypot(dx, dz);
        if (d < alcance && d < mejorDistancia && (dx * frenteX + dz * frenteZ) / d > 0.05) {
          mej = ser;
          mejorDistancia = d;
        }
      }
    }
    this.cerca = jugador.libre && !jugador.accion && !this.muda && !this.tapa?.() ? mej : null;
    if (this.tv > 0 && (this.tv -= dt) <= 0) {
      this.ui.voz('');
      jugador.humor = undefined;
    }
    // el letrero es de todos: aqui solo se borra lo que escribieron los habitantes
    if (!this.cerca && !this.hablando) {
      if (this.puso && this.ui.a === this.puso) {
        this.ui.aviso('');
      }
      this.puso = '';
    } else {
      const cerca = this.cerca;
      this.puso =
        this.hablando
          ? 'Seguir'
          : cerca
            ? cerca.k === 'kiwi'
              ? 'Acariciar a Kiwi'
              : ['carguero', 'limpiador'].includes(cerca.k)
                ? `Mirar ${SALUDO[cerca.k]}`
                : `Hablar con ${SALUDO[cerca.k] || cerca.nom || 'esta persona'}`
            : '';
      this.ui.aviso(this.puso);
    }
    // no se atraviesa a nadie
    for (const e of this.veci) {
      const dx = posJug.x - e.x;
      const dz = posJug.z - e.z;
      const distancia = Math.hypot(dx, dz);
      const m = (e.sentado ? 0.42 : e.r) + 0.24;
      if (e.r > 0 && distancia < m && distancia > 1e-3 && Math.abs(posJug.y - e.y) < 1.8) {
        posJug.x = e.x + (dx / distancia) * m;
        posJug.z = e.z + (dz / distancia) * m;
        this.w.resolver(posJug, 0.3);
      }
    }
    // a dibujar: cerca con detalle, lejos ligero, y las sombras aparte
    for (const s of this.esp.values()) {
      for (const t of s.t) {
        t.n = 0;
      }
    }
    for (const e of this.l) {
      if (e.oculto) {
        continue;
      }
      const dx = e.x - posCam.x;
      const dy = e.y - posCam.y;
      const dz = e.z - posCam.z;
      const distancia = Math.hypot(dx, dy, dz);
      const alcance = e.s.alto;
      if (distancia > 150 + alcance * 60) {
        continue;
      }
      const T = e.s.t;
      if (distancia < 46 + alcance * 9 && e.rol !== 'ave') {
        T[2].mete(e);
        if (distancia > 40 && alcance > 3.5) {
          this.grandes = true;
        }
      }
      if (e.rol !== 'ave' && e.rol !== 'farol' && !e.sinMancha && distancia < 45) {
        this.manchas.mete(e.x, e.y, e.z, e.r * (e.sentado ? 1.6 : 1.5) + 0.1);
      }
      if (distancia < 26) {
        this.#cara(e);
      }
      esf.set(v1.set(e.x, e.y + alcance * 0.5, e.z), alcance * 0.9 + 0.4);
      if (!this.fr.intersectsSphere(esf)) {
        continue;
      }
      if (
        !e.vuela &&
        e.r &&
        e.r < 0.8 &&
        Math.hypot(e.x - posCam.x, e.z - posCam.z) < 0.62 &&
        posCam.y > e.y - 0.2 &&
        posCam.y < e.y + alcance + 0.3
      ) {
        continue;
      }
      T[distancia < (this.cercaHi || 15) + alcance * 3 ? 0 : 1].mete(e);
    }
    for (const s of this.esp.values()) {
      s.t.forEach((t, i) => {
        t.listo();
        if (i < 2) {
          s.m[i].visible = t.n > 0;
        } else {
          s.sm.visible = t.n > 0;
        }
      });
    }
    this.manchas.listo();
  }
}
