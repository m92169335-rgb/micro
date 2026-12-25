// KUWON · Capitulo 1: El despertar.
import * as THREE from 'three';
import { cargarRobot } from './robot.js';
import { comun, iluminar } from './luz.js';
import { cargarNave } from './nave.js';
import { creaPantalla } from './pantalla.js';
import { Efectos, CALIDAD } from './efectos.js';
import { Jugador } from './jugador.js';
import { Sonido } from './sonido.js';
import { Historia, RECUERDOS } from './historia.js';
import { Zona } from './zona.js';
import { aire, GLSL_EXT } from './cielo.js';
import { Lugares, NOMBRES } from './lugares.js';
import { Vida } from './vida.js';
import { Trama, CAPITULOS, POZO_GRANJA } from './trama.js';
import { Partida } from './partida.js';
import { Mando } from './mando.js';
import { Ritmo, tarjeta } from './ritmo.js';
import { MiMusica, panel } from './mimusica.js';
import { ponFocos } from './focos.js';
import { versiones } from './piezas.js';
import { Entrada } from './entrada.js';
import { Peligro } from './peligro.js';
import { Nidos } from './nidos.js';
import { Recuerdos } from './recuerdos.js';
import { Guia } from './guia.js';
import { Misiones } from './misiones.js';
import { Encargos } from './encargos.js';
import { Locales } from './locales.js';
import { Vehiculos } from './vehiculos.js';
import { cargarObjetos } from './objetos.js';
import { Interfaz, retrato } from './interfaz.js';
import { fisica } from './fisica.js';
import { fuegos } from './fuegos.js';

const $ = s => document.querySelector(s);
const opciones = new URLSearchParams(location.search);
const BASE = 'modelos/';
const CLAVE = 'kuwon-cap1';
const partida = new Partida(CLAVE, {
  getItem: k => localStorage.getItem(k),
  setItem: (k, v) => localStorage.setItem(k, v),
});
const guardado = () => partida.leer();
const guardar = d => partida.guardar(d);
const lienzo = $('canvas');
const render = new THREE.WebGLRenderer({
  canvas: lienzo,
  antialias: false,
  powerPreference: 'high-performance',
  stencil: false,
});
render.toneMapping = THREE.NoToneMapping;
render.info.autoReset = false;
render.shadowMap.enabled = true;
render.shadowMap.type = THREE.PCFShadowMap;
// de cerca a lejos: lo tapado casi no cuesta
render.setOpaqueSort(
  (a, b) =>
    a.groupOrder - b.groupOrder ||
    a.renderOrder - b.renderOrder ||
    (a.object.userData.d ?? a.z) - (b.object.userData.d ?? b.z) ||
    a.id - b.id,
);
let esc = new THREE.Scene();
const cam = new THREE.PerspectiveCamera(52, 1, 0.08, 90);
/** Fisica (Jolt) y efectos (Effekseer). Si uno no carga, el juego sigue sin el. */
const motores = Promise.all([fisica.abrir(), fuegos.abrir(BASE, render, cam)]);
const son = new Sonido();
const mia = new MiMusica(son);
const mia2 = new MiMusica(son, 'caminata');
const miSed = new MiMusica(son, 'sed');
const miAlba = new MiMusica(son, 'alba');
const miCamada = new MiMusica(son, 'camada');
const ui = creaPantalla(() => {
  pausa = true;
  document.exitPointerLock?.();
  document.body.classList.add('fin');
  guardar({ terminado: true });
});
const avance = v => {
  $('#barra i').style.width = Math.round(v * 100) + '%';
};
let peligro = null;
let enMano = {};
let entrada = null;
let efe;
let mundo;
let jug;
let his;
let sombra;
let rob;
let esconder = [];
let pausa = true;
let corriendo = false;

let ext = false;
let zona = null;
let vida = null;
let idZona = 'portada';
let lugares = null;
const crudos = new Map();
/** Los materiales del robot cambian de receta de luz segun el mundo. */
function vestir(escena) {
  rob.raiz.traverse(o => {
    if (!o.isMesh || !o.material.isMeshStandardMaterial) {
      return;
    }
    const m = o.material;
    if (!crudos.has(m)) {
      crudos.set(m, m.onBeforeCompile);
    }
    m.onBeforeCompile = crudos.get(m);
    iluminar(m, escena ? { clave: 'robE' + m.name, glsl: GLSL_EXT, base: aire } : { clave: 'rob' + m.name });
    m.needsUpdate = true;
    o.receiveShadow = true;
  });
}
async function armar() {
  avance(0.04);
  rob = await cargarRobot({ glb: BASE + 'robot.glb', mov: BASE + 'movimientos.json' });
  efe = new Efectos(render, esc, cam);
  efe.calidad(opciones.get('q') || guardado().calidad || 'media');
  jug = new Jugador(
    rob,
    { altura: () => 0, resolver: p => p, libre: () => true, enAgua: () => false, empujar: () => 0 },
    cam,
  );
  entrada = new Entrada(
    jug,
    lienzo,
    { orden: n => orden(n), pantalla: a => botonMenu(a) },
    guardado().teclas,
  );
  jug.al.paso = (...a) => son.paso(...a);
  jug.al.aire = n => son.aire(n);
  jug.al.pega = n => {
    son.pega(n);
    mando?.golpe(n === 'patada' ? 70 : 40);
  };
  for (const [a, n] of Object.entries({
    salta: 'salta',
    rueda: 'rueda',
    trepa: 'trepa',
    chapuzon: 'agua',
    brazada: 'brazada',
    peldano: 'peldano',
    repara: 'repara',
    bloqueo: 'bloqueo',
    justo: 'justo',
    vacia: 'vacia',
    quema: 'quema',
    pasa: 'arma',
  })) {
    jug.al[a] = () => son.cuerpo(n);
  }
  jug.al.arma = (a, callado) => {
    for (const k in enMano) {
      enMano[k].visible = k === a;
    }
    if (!callado) {
      son.cuerpo('arma');
      ui.logro({ manos: 'Manos', cuchilla: 'Cuchilla', pistola: 'Pistola' }[a]);
    }
  };
  jug.al.singrapas = () => ui.voz('No tengo grapas para repararme.');
  jug.al.aterriza = h => son.cuerpo('cae', h);
  jug.al.herida = () => {
    son.cuerpo('herida');
    mando?.golpe(120);
    entrada.vibra(180, 0.9);
  };
  jug.sens = guardado().sens ?? 1;
  son.vol = guardado().volumen ?? 0.8;
  vida = new Vida({ base: BASE, ui, son });
  vida.trama = () => trama;
  lugares = new Lugares(
    ui,
    guardado,
    guardar,
    id => ir(id),
    id => modo === 'libre' || (guardado().abiertos || ['fabrica']).includes(id),
  );
  peligro = new Peligro({
    jug,
    vida,
    son,
    efe,
    ui,
    cam,
    get mundo() {
      return mundo;
    },
    get esc() {
      return esc;
    },
  });
  peligro.toma = n => bolsa(n);
  fisica.alPatear = (c, w) => {
    if (c.k === 'barril' && Math.random() < 0.5) {
      fuegos.lanza('agua', w.GetX(), w.GetY() + 0.3, w.GetZ());
    }
  };
  jug.grapas = guardado().grapas ?? 1;
  for (const k of guardado().armas || []) {
    jug.armas[k] = true;
  }
  jug.balas = guardado().balas ?? 0;
  cargarObjetos(BASE, rob)
    .then(o => {
      enMano = o;
      o.recuerdo.removeFromParent();
      recs = new Recuerdos({
        jug,
        son,
        ui,
        peligro,
        leer: guardado,
        guardar,
        trama: () => trama,
        modelo: o.recuerdo,
        sitio: (w, x, z) => nidos.sitio(w, x, z),
      });
      if (ext && zona) {
        recs.entrar(idZona, zona, esc);
      }
      jug.al.arma?.(jug.arma, true);
    })
    .catch(e => console.error(e));
  locales = new Locales({
    jug,
    vida,
    son,
    ui,
    rob,
    efe,
    leer: guardado,
    guardar,
    trama: () => trama,
    hora: h => {
      if (zona) {
        zona.cielo.hora = h;
      }
    },
  });
  nidos = new Nidos({
    jug,
    vida,
    peligro,
    leer: guardado,
    guardar,
    trama: () => trama,
    locales: () => locales,
  });
  encargos = new Encargos({
    jug,
    vida,
    son,
    ui,
    cam,
    peligro,
    leer: guardado,
    guardar,
    trama: () => trama,
    vehic: () => vehic,
    locales: () => locales,
  });
  vehic = new Vehiculos({ jug, vida, son, ui, trama: () => trama });
  trama = new Trama({
    alista,
    peligro,
    bolsa,
    jug,
    efe,
    son,
    ui,
    vida,
    cam,
    leer: guardado,
    guardar,
    irCapitulo: id => capitulo(id),
    get mundo() {
      return mundo;
    },
    get zona() {
      return zona;
    },
    get esc() {
      return esc;
    },
    get vehic() {
      return vehic;
    },
    get nidos() {
      return nidos;
    },
    get encargos() {
      return encargos;
    },
    mia,
    mia2,
    miSed,
    miAlba,
    miCamada,
    locales: () => locales,
  });
  ui.misiones = new Misiones({ trama: () => trama, peligro, encargo: () => encargos?.act });
  inter = new Interfaz({ jug, vida, trama: () => trama, cerca: loCerca });
  vida.tapa = () =>
    !!vehic?.act ||
    !!trama.cerca ||
    !!locales?.cerca ||
    !!locales?.ocupado ||
    !!encargos?.cerca ||
    !!encargos?.ocupado ||
    (!!trama.escena && !!(trama.dicho || trama.menu));
  const g = guardado();
  if (opciones.get('zona')) {
    await mudar(opciones.get('zona'));
  } else {
    await mudar('fabrica');
  }
  if (g.cap) {
    $('#continuar').hidden = false;
    $('#nuevo').classList.add('b');
  }
  paso(1 / 60);
  avance(1);
  document.body.classList.add('listo');
}
async function fabrica() {
  nave ||= await cargarNave(render, BASE, rob, avance);
  return nave;
}
const NADO = new Set(['kirguistan', 'canones', 'africa', 'archipielago']);
let vehic = null;
let locales = null;
let encargos = null;
let nidos = null;
let recs = null;
let nave = null;
let mando = null;
let trama = null;
let modo = 'historia';
const usar = () =>
  (vehic?.act && vehic.usar()) ||
  trama.usar() ||
  recs?.usar() ||
  locales?.usar() ||
  encargos?.usar() ||
  (his?.cerca() >= 0 ? his.usar() : vehic?.usar() || vida.usar() || his?.usar());
/** Cambia de mundo: suelta el anterior para cuidar la memoria de la tarjeta. */
async function mudar(id) {
  await motores; // antes de subir nada a la tarjeta: comparten el mismo lienzo
  recs?.soltar();
  nidos.soltar();
  encargos.soltar();
  locales.soltar();
  vehic.soltar();
  trama.soltar();
  peligro.limpia();
  vida.muda = false;
  fisica.soltar();
  fuegos.apaga();
  vida.soltar();
  if (zona) {
    zona.soltar();
    zona = null;
  }
  rob.raiz.removeFromParent();
  jug.linterna.removeFromParent();
  jug.linterna.target.removeFromParent();
  ext = id !== 'fabrica';
  vestir(ext);
  idZona = id;
  his = null;
  if (!ext) {
    const n = await fabrica();
    esc = n.esc;
    mundo = n.mundo;
    esconder = n.esconder.slice();
    sombra = n.sombra;
    cam.far = 90;
    cam.near = 0.08;
    efe.haz.value.w = 430;
  } else {
    esc = new THREE.Scene();
    esc.background = null;
    const n = new Zona(render, esc);
    await n.cargar(BASE, id, avance);
    zona = n;
    n.z.nado = NADO.has(id);
    mundo = zona;
    esconder = [];
    zona.densidad(efe.q);
    cam.near = 0.15;
    cam.far = zona.z.verFin || 9000;
  }
  ponFocos(esc);
  esc.matrixWorldAutoUpdate = false; // las posiciones se calculan una vez por cuadro, no una por cada pasada
  efe.zona = zona;
  efe.nave = ext ? null : mundo.piezas;
  ritmo.reinicia();
  efe.din = 1;
  esc.add(rob.raiz, jug.linterna, jug.linterna.target);
  efe.modo(ext, esc);
  medida();
  render.setRenderTarget(null);
  if (!ext) {
    const n = nave;
    jug.mudar(mundo, 0, -5, 0);
    if (n.nuevo) {
      n.nuevo = false;
      esc.updateMatrixWorld();
      mundo.piezas.completas();
      if (mundo.niveles.robot) {
        cuerpos = versiones(rob.cuerpo.geometry, mundo.niveles.robot);
        efe.ligero = robotLigero;
      }
      sombra.hornear(esc, [rob.raiz, ...esconder.filter(o => o.isPoints)]);
    }
    his = n.his ||= new Historia({ esc, jug, mundo, son, efe, ui });
    his.vuelve();
    esconder.push(...his.brillos);
    his.alCompletar = () => {
      const g = guardado();
      if (trama.cap === 'fabrica' || (!g.terminado && (!g.cap || g.cap === 'fabrica'))) {
        capitulo('huida');
      } else {
        his.abre();
      }
    };
    his.alSalir = () => {
      jug.pos.z = 24;
      jug.libre = true;
      efe.mF.uniforms.blanco.value = 0;
      his.fin = false;
      const g = guardado();
      if (!g.terminado && g.cap && g.cap !== 'fabrica') {
        capitulo(g.cap);
      } else {
        mapa();
      }
    };
    his.al = () => guardar({ hechos: [...his.hechos], pos: [jug.pos.x, jug.pos.z] });
  } else {
    const [x, y, g, alt] = zona.z.nacer;
    jug.mudar(zona, x, -y, (g * Math.PI) / 180, alt ?? zona.terreno(x, -y) + 1.5);
    jug.al.usar = usar;
    jug.al.sed = () => ui.voz('Me falta agua.');
    zona.cielo.entorno(new THREE.Vector3(jug.pos.x, jug.pos.y + 3, jug.pos.z));
    efe.nivel = zona.z.agua ?? zona.z.espejo ?? 0;
    efe.refleja = zona.z.agua !== undefined;
  }
  vida.densidad = { baja: 0.5, media: 0.85, alta: 1.15 }[efe.q];
  vida.cercaHi = { baja: 7, media: 13, alta: 20 }[efe.q];
  await vida.entrar(id, esc, mundo, jug, ext);
  fisica.entrar(id, vida, mundo, son);
  fuegos.entrar(esc);
  if (!ext) {
    await vida.traer(['rastreador', 'oficial']); // los de la huida, listos desde el principio
  }
  await vehic.entrar(id, mundo, ext);
  await locales.entrar(id, zona, esc);
  await encargos.entrar(id, zona, esc);
  await nidos.entrar(id, zona);
  recs?.entrar(id, zona, esc);
  if (id === 'kirguistan') {
    trama.pozo(POZO_GRANJA); // tambien sirve al pasear; cada capitulo pone el suyo
  }
  if (!ext) {
    esconder.push(vida.g);
    jug.al.usar = usar;
  }
  lugares.entrar(id, zona, modo === 'historia' && yendo);
  son.ambiente?.(id, zona?.z);
  inter?.hilo.corta();
  if (inter) {
    esc.add(inter.hilo.m);
    inter.hilo.m.visible = true;
    esc.add(inter.faro.g);
    inter.faro.g.visible = true;
  }
  await calienta();
  if (zona) {
    jug.camara?.(1 / 60, true);
    zona.tl = 0;
  }
}
/** Todo se prepara detras de la pantalla de carga: asi no hay tirones la primera vez que ves algo. */
async function calienta() {
  const miniatura = new THREE.WebGLRenderTarget(16, 16, { type: THREE.HalfFloatType });
  const ocultos = [];
  const mira = o => {
    if (o === zona?.tapados.g) {
      return;
    }
    if (o.isMesh || o.isPoints || o.isLine) {
      ocultos.push([o, o.visible, o.frustumCulled]);
      o.visible = true;
      o.frustumCulled = false;
    }
    o.children.forEach(mira);
  };
  try {
    esc.updateMatrixWorld();
    cam.updateMatrixWorld();
    render.setRenderTarget(miniatura);
    const listo = render.extensions.has('KHR_parallel_shader_compile')
      ? render.compileAsync(esc, cam)
      : render.compile(esc, cam);
    render.setRenderTarget(null);
    await Promise.race([listo, new Promise(f => setTimeout(f, 180000))]);
    mira(esc);
    fuegos.ensaya();
    render.setRenderTarget(miniatura);
    render.render(esc, cam);
  } catch (e) {
    console.warn('calentar', e);
  } finally {
    for (const [o, a, b] of ocultos) {
      o.visible = a;
      o.frustumCulled = b;
    }
    render.setRenderTarget(null);
    miniatura.dispose();
    fuegos.apaga();
  }
}
/** Prepara lo que la escena acaba de poner, sin detenerla si el navegador lo permite. */
function alista() {
  const antes = render.getRenderTarget();
  esc.updateMatrixWorld();
  render.setRenderTarget(efe.A); // el material se prepara para donde se va a pintar
  if (render.extensions.has('KHR_parallel_shader_compile')) {
    render.compileAsync(esc, cam).catch(() => {});
  } else {
    render.compile(esc, cam);
  }
  render.setRenderTarget(antes);
}
let viajando = false;
let yendo = null;
/** Lleva a un capitulo de la historia. Si el mundo ya esta cargado no hay pantalla de viaje: la escena sigue de corrido. */
async function capitulo(id) {
  if (viajando) {
    return;
  }
  viajando = true;
  const cap = CAPITULOS.find(q => q.id === id);
  const mezcla = efe.mF.uniforms;
  const mismo = idZona === cap.zona && trama.cap && cap.zona !== 'fabrica';
  modo = 'historia';
  yendo = id;
  jug.libre = false;
  jug.auto = false;
  const clases = document.body.classList;
  clases.remove('mapa', 'pausa', 'fin');
  clases.add('jugando');
  try {
    if (!mismo && !(cap.zona === 'fabrica' && idZona === 'fabrica' && his)) {
      mezcla.negro.value = 1;
      const amigo = trama.datos.humano?.nombre || 'Mi amigo';
      $('#aNombre').textContent = cap.titulo;
      $('#aTexto').textContent = (cap.puente || '').replaceAll('{N}', amigo);
      $('#aCap').textContent = `Capítulo ${CAPITULOS.indexOf(cap) + 1} de ${CAPITULOS.length}`;
      clases.add('viaje');
      const lee =
        opciones.has('manual') || funcion || !cap.puente
          ? null
          : new Promise(f => setTimeout(f, 1800 + cap.puente.length * 45));
      await mudar(cap.zona);
      await lee;
      mezcla.blanco.value = mezcla.recuerdo.value = 0;
    }
    if (id === 'fabrica') {
      trama.soltar();
      trama.cap = id;
    } else {
      if (his) {
        his.fase = 'cedida';
      }
      await trama.entrar(id);
      if (mismo || cap.zona === 'fabrica') {
        alista();
      } else {
        await calienta();
      }
    }
  } catch (e) {
    console.error(e);
    viajando = false;
    yendo = null;
    pausa = true;
    clases.remove('viaje');
    modo = 'historia';
    mapa();
    return;
  }
  const abiertos = new Set(guardado().abiertos || ['fabrica']);
  abiertos.add(cap.zona);
  guardar({ cap: id, abiertos: [...abiertos] });
  paso(1 / 60);
  viajando = false;
  yendo = null;
  clases.remove('viaje');
  if (!mismo) {
    entrar();
  }
}
async function ir(id) {
  if (viajando) {
    return;
  }
  viajando = true;
  document.body.classList.remove('mapa', 'pausa', 'fin');
  document.body.classList.add('viaje', 'jugando');
  $('#aCap').textContent = '';
  $('#aNombre').textContent = NOMBRES[id].nombre;
  $('#aTexto').textContent = NOMBRES[id].texto;
  await new Promise(f => setTimeout(f, 700));
  jug.libre = false;
  try {
    await mudar(id);
    trama.cap = null;
  } catch (e) {
    console.error(e);
    $('#aTexto').textContent = 'No se pudo cargar este lugar. Abre el mapa y prueba otra vez.';
    viajando = false;
    pausa = true;
    mapa();
    document.body.classList.remove('viaje');
    return;
  }
  if (ext) {
    jug.libre = true;
    efe.mF.uniforms.negro.value = 0;
    efe.mF.uniforms.blanco.value = 0;
    efe.mF.uniforms.recuerdo.value = 0;
    rob.sentir('tranquilo');
  } else {
    his.despertar(true);
  }
  paso(1 / 60);
  viajando = false;
  document.body.classList.remove('viaje');
  lugares.titulo(id);
  entrar();
}
function medida() {
  efe?.medida(innerWidth, innerHeight, devicePixelRatio);
  if (cam) {
    cam.fov = innerWidth < innerHeight ? 66 : 50;
    cam.updateProjectionMatrix();
  }
}
addEventListener('resize', medida);
addEventListener('pointerdown', () => {
  if (!pausa) {
    son.c?.resume();
  }
});
/** Lo que recoges. */
const COSAS = {
  grapas: ['Grapas de cobre', () => (jug.grapas = (jug.grapas || 0) + 1)],
  agua: ['Agua', () => (jug.agua = Math.min(1, jug.agua + 0.3))],
  chatarra: ['Chatarra', () => guardar({ chatarra: (guardado().chatarra || 0) + 1 })],
  cuchilla: ['Cuchilla de corte', () => (jug.armas.cuchilla = true)],
  pistola: [
    'Pistola de pulso',
    () => {
      jug.armas.pistola = true;
      jug.balas += 12;
    },
  ],
  pulsos: ['Pulsos', () => (jug.balas += 8)],
};
function bolsa(nombre) {
  const cosa = COSAS[nombre];
  if (!cosa) {
    return;
  }
  cosa[1]();
  son.cuerpo('justo');
  ui.logro(cosa[0]);
  guardar({
    grapas: jug.grapas,
    balas: jug.balas,
    armas: Object.keys(jug.armas).filter(k => k !== 'manos' && jug.armas[k]),
  });
}
/** Lo que se puede tocar ahora, con su lugar en el mundo: ahi flota la placa. */
function loCerca() {
  const deTrama = trama?.cerca;
  const deVida = vida?.cerca;
  const deEncargo = encargos?.cerca;
  const deLocal = locales?.cerca;
  const deVehiculo = vehic?.cerca;
  const deRecuerdo = recs?.cerca;
  const deHistoria = his?.cerca?.() ?? -1;
  const altura = jug.pos.y;
  if (deTrama) {
    return { x: deTrama.x, y: deTrama.y ?? altura, z: deTrama.z, alto: 1.25 };
  }
  if (deVida) {
    return {
      x: deVida.x,
      y: deVida.y,
      z: deVida.z,
      alto: Math.min(2.3, (deVida.s?.alto || 1.7) * (deVida.esc || 1) * 0.82),
    };
  }
  if (deEncargo) {
    return { x: deEncargo.x, y: deEncargo.y, z: deEncargo.z, alto: 1.45 };
  }
  if (deVehiculo) {
    return { x: deVehiculo.e.x, y: deVehiculo.e.y, z: deVehiculo.e.z, alto: 1.5 };
  }
  const punto = deRecuerdo?.m?.position;
  if (punto) {
    return { x: punto.x, y: punto.y, z: punto.z, alto: 0.3 };
  }
  if (deLocal && isFinite(deLocal.x) && isFinite(deLocal.z)) {
    return { x: deLocal.x, y: deLocal.y ?? altura, z: deLocal.z, alto: 1.2 };
  }
  if (deHistoria >= 0) {
    return { ...punto3(RECUERDOS[deHistoria].pos), alto: 0.35 };
  }
  return null;
}
const punto3 = p => ({ x: p[0], y: p[1], z: p[2] });
const clic = q => {
  const e = $(q);
  if (e && !e.hidden) {
    e.click();
  }
};
/** Boton del control en los menus. true = ya se uso. */
function botonMenu(boton) {
  const clases = document.body.classList;
  if (viajando) {
    return true;
  }
  if (trama?.menu && !pausa) {
    if (boton === 'saltar' || boton === 'usar') {
      trama.menu.ok(trama.menu.i);
    } else if (boton === 'armaAnt' || boton === 'hilo') {
      trama.menu.mueve(-1);
    } else if (boton === 'armaSig' || boton === 'reparar') {
      trama.menu.mueve(1);
    }
    return true;
  }
  const zonaM = clases.contains('mapa')
    ? '#mapa'
    : clases.contains('pausa')
      ? '#pausa'
      : clases.contains('fin')
        ? '#final'
        : clases.contains('jugando')
          ? null
          : '#inicio';
  if (!zonaM) {
    if (!jug.libre && boton === 'saltar') {
      ordenes.saltar();
      return true;
    }
    return false;
  }
  const botones = [...document.querySelectorAll(`${zonaM} button, ${zonaM} select, ${zonaM} input`)].filter(
    e => e.offsetParent !== null && !e.disabled,
  );
  const actual = botones.indexOf(document.activeElement);
  const elegido = botones[actual];
  if (boton === 'saltar') {
    if (elegido) {
      elegido.click();
    } else {
      botones[0]?.focus();
    }
  } else if (['hilo', 'reparar'].includes(boton)) {
    botones[(actual + (boton === 'reparar' ? 1 : -1) + botones.length) % botones.length]?.focus();
  } else if (['armaAnt', 'armaSig'].includes(boton)) {
    if (elegido?.type === 'range') {
      boton === 'armaSig' ? elegido.stepUp() : elegido.stepDown();
      elegido.dispatchEvent(new Event('input'));
    } else {
      botones[(actual + (boton === 'armaSig' ? 1 : -1) + botones.length) % botones.length]?.focus();
    }
  } else if (boton === 'pausa' || boton === 'rodar') {
    if (clases.contains('mapa')) {
      clic('#cerrarMapa');
    } else if (clases.contains('pausa')) {
      entrar();
    }
  }
  return true;
}
const guia = new Guia($('#guia'));
let reloj = 0;
let meta = null;
let inter = null;
const dirC = new THREE.Vector3();
function paso(dt) {
  reloj += dt;
  render.info.reset();
  entrada?.leer(dt);
  mando?.leer(dt);
  const dtLento = dt * (trama?.lento ?? 1);
  jug.actualizar(dtLento);
  his?.actualizar(dt);
  trama?.actualizar(dt);
  peligro?.actualizar(dtLento);
  mundo.jugY = jug.pos.y;
  mundo.actualizar(dt, reloj, cam);
  if (trama?.camara) {
    jug.camara(dt, true);
    trama.camara(cam, dt);
  } else if (his?.fase !== 'despertar' && trama?.foco && (jug.camara(dt, true), trama.plano(cam, dt))) {
  } else if (his?.fase !== 'despertar') {
    jug.camara(dt);
  }
  cam.updateMatrixWorld();
  fisica.actualizar(dtLento, jug, !!trama?.escena?.cine);
  fuegos.actualizar(dtLento);
  vida.actualizar(dtLento, cam, zona?.cielo.hora);
  locales?.actualizar(dt);
  encargos?.actualizar(dt);
  nidos?.actualizar();
  recs?.actualizar(dt);
  meta =
    ext || his ? (his && his.fase !== 'cedida' ? his.destino() : trama?.cap ? trama.destino() : null) : null;
  if (ext || his) {
    guia.actualizar(meta, jug, mundo, cam);
  }
  vehic?.actualizar(dt);
  if (!trama?.escena?.cine) {
    const maneja = !!vehic?.act;
    if (maneja && !enRadio) {
      enRadio = mia.hay ? mia : mia2.hay ? mia2 : null;
    }
    enRadio?.radio(maneja);
    if (!maneja) {
      enRadio = null;
    }
  }
  if (his?.fase === 'espera') {
    portada();
  }
  ui.misiones.actualizar(jug, meta);
  inter.actualizar(dt, {
    cam,
    mundo,
    esc,
    exp: ext ? zona.cielo.exp : 0.8,
    destino: meta,
    suelo: guia.y,
    encargo: !!encargos?.act,
    encima: !!trama?.camara || !!trama?.pl,
  });
  dibuja(dt);
}
/** En sombras y reflejos el robot usa una version con menos triangulos: el contorno es el mismo. */
let cuerpos = null;
function robotLigero(k) {
  if (cuerpos) {
    rob.cuerpo.geometry = cuerpos[Math.min(k, cuerpos.length - 1)];
  }
}
/** Pinta el cuadro como esta el mundo ahora (la pausa lo usa con el tiempo quieto). */
function dibuja(dt) {
  if (!ext) {
    esc.updateMatrixWorld();
    robotLigero(1);
    sombra.seguir(
      esc,
      rob.raiz,
      [mundo.grupo, vida.g, ...esconder.filter(o => o.isPoints), inter.hilo.m, inter.faro.g].filter(Boolean),
    );
    robotLigero(0);
    // la sombra del foco del techo solo cambia cuando alguien pasa por ahi
    nave.foco.shadow.needsUpdate = nave.cuenta++ < 4 || Math.hypot(jug.pos.x, jug.pos.z + 5) < 4;
    efe.dibujar(dt, [...esconder, inter.hilo.m, inter.faro.g]);
    return;
  }
  const cielo = zona.cielo;
  cielo.actualizar(dt);
  cielo.entorno(jug.pos);
  esc.updateMatrixWorld();
  cam.updateMatrixWorld();
  cam.getWorldDirection(dirC);
  const nada = [
    cielo.domo,
    zona.agua,
    zona.past,
    zona.gotas,
    zona.telon,
    vida.g,
    inter.hilo.m,
    inter.faro.g,
    ...zona.sueltos,
  ].filter(Boolean);
  cielo.vivo = vida.grandes || !!trama?.escena || !!vehic?.act;
  robotLigero(1);
  cielo.sombras(jug.pos, dirC, nada);
  robotLigero(0);
  efe.mF.uniforms.toneMappingExposure.value = cielo.exp * 1.18;
  efe.bloom.threshold = 5 / cielo.exp;
  if (!vida.hablando && !trama?.escena) {
    lugares.actualizar(dt, jug, cielo.hora);
  }
  efe.refleja = zona.aguaVista(cam);
  efe.dibujar(dt, [zona.agua, zona.past, zona.gotas, vida.g, inter.hilo.m, inter.faro.g].filter(Boolean));
}
/** Mira la cinematica del escape sin jugar hasta ahi. No toca tu avance. */
let enRadio = null;
/** Una partida de mentira para ver cinematicas sin tocar la tuya. */
function prestaPartida() {
  const humano = guardado().trama?.humano || {};
  partida.presta({
    trama: {
      ...guardado().trama,
      huida: 0,
      caminata: false,
      humano: {
        ruta: 'silencio',
        palabras: ['agua'],
        confianza: 0.5,
        ...humano,
        nombre: humano.nombre || 'Eco',
      },
    },
  });
}
async function verCine(cual = 'escape') {
  if (viajando) {
    return;
  }
  son.iniciar();
  prestaPartida();
  const fin = new Promise(f => {
    trama.soloCine = f;
  });
  trama.soltar();
  trama.cap = null;
  await capitulo(cual === 'sed' ? 'oceano' : cual);
  if (!trama.escena?.cine) {
    trama.soloCine = null;
    partida.devuelve();
    return;
  }
  await fin;
  trama.soloCine = null;
  await alInicio(() => partida.devuelve());
}
/** El corto: toda la historia, muda. Usa una partida prestada, asi que no toca tu avance. */
let funcion = null;
function escenario() {
  return {
    trama,
    son,
    /** Lleva a un mundo y monta ahi un acto. */
    mundo: async (id, elenco, monta) => {
      viajando = true;
      const mezcla = efe.mF.uniforms;
      mezcla.negro.value = 1;
      document.body.classList.add('jugando');
      trama.soltar();
      if (idZona !== id) {
        await mudar(id);
      }
      if (his) {
        his.fase = 'cedida';
      }
      mezcla.blanco.value = mezcla.recuerdo.value = 0;
      await trama.traer(...elenco);
      trama.escena = await monta(trama, (x, z) => mundo.altura(x, z, 1e4));
      await calienta();
      ritmo.reinicia();
      viajando = false;
    },
    /** Pasa una de las cinematicas que ya existen. */
    cine: async (id, lista) => {
      const fin = new Promise(f => {
        trama.soloCine = f;
      });
      trama.soltar();
      await capitulo(id);
      await lista();
      if (trama.escena?.cine) {
        await fin;
      }
      trama.soloCine = null;
    },
  };
}
async function verCorto() {
  if (viajando || funcion) {
    return;
  }
  son.iniciar();
  prestaPartida();
  const { Funcion } = await import('./corto/funcion.js');
  funcion = new Funcion(escenario());
  try {
    await funcion.todo();
  } catch (e) {
    console.error(e);
  }
  if (funcion) {
    await alInicio(() => partida.devuelve());
  }
}
/** Vuelve a la portada. El avance ya esta guardado. */
async function alInicio(al) {
  if (funcion) {
    funcion.corta();
    funcion = null;
    trama.soloCine = null;
    partida.devuelve();
  }
  viajando = true;
  document.body.classList.remove('pausa', 'mapa', 'ajusta', 'mision');
  document.body.classList.add('viaje');
  $('#aNombre').textContent = 'KUWON';
  $('#aTexto').textContent = $('#aCap').textContent = '';
  trama.soltar();
  trama.cap = null;
  inter.hilo.corta();
  await mudar('fabrica');
  al?.();
  $('#continuar').hidden = !guardado().cap;
  $('#nuevo').classList.toggle('b', !!guardado().cap);
  for (const k of ['negro', 'blanco', 'recuerdo']) {
    efe.mF.uniforms[k].value = 0;
  }
  document.exitPointerLock?.();
  corriendo = false;
  pausa = false;
  jug.libre = false;
  viajando = false;
  document.body.classList.remove('viaje', 'jugando', 'pausa');
}
function portada() {
  const vuelta = reloj * 0.05;
  cam.position.set(-1.1 + Math.sin(vuelta) * 0.5, 1.5, 9.2 + Math.cos(vuelta) * 0.5);
  cam.lookAt(0.2, 1.9, -5);
  efe.mF.uniforms.negro.value = 0.25;
}
async function empezar(seguir) {
  son.iniciar();
  const g = guardado();
  if (seguir && g.cap && g.cap !== 'fabrica') {
    return capitulo(g.cap);
  }
  if (idZona !== 'fabrica') {
    modo = 'historia';
    await capitulo('fabrica');
  }
  modo = 'historia';
  trama.cap = 'fabrica';
  document.body.classList.add('jugando');
  if (seguir && g.hechos) {
    his.cargar(g.hechos);
    if (g.pos) {
      jug.pos.x = g.pos[0];
      jug.pos.z = g.pos[1];
    }
  } else {
    guardar({ hechos: [], pos: null, cap: 'fabrica', trama: {} });
  }
  his.despertar(seguir || opciones.has('rapido'));
  entrar();
}
function entrar() {
  pausa = false;
  document.body.classList.remove('pausa');
  son.c?.resume();
  try {
    const x = lienzo.requestPointerLock?.();
    x?.catch?.(() => {
      jug.arrastra = true;
    });
  } catch {
    jug.arrastra = true;
  }
}
function pausar() {
  if (pausa || !corriendo || document.body.classList.contains('fin')) {
    return;
  }
  pausa = true;
  jug.tecla = {};
  document.body.classList.remove('ajusta', 'mision');
  document.body.classList.add('pausa');
  document.exitPointerLock?.();
  son.c?.suspend();
  posa();
}
/** En pausa la camara busca la cara de Claude y sus recuerdos flotan alrededor. */
function posa() {
  const g = guardado();
  const puede =
    !jug.vehiculo &&
    !trama.camara &&
    !trama.escena?.cine &&
    !trama.menu &&
    !jug.bajoTecho &&
    ['suelo', 'nada'].includes(jug.estado) &&
    retrato(jug, cam, mundo);
  $('#pausa').classList.toggle('sin', !puede);
  inter.mente(
    trama.datos,
    modo === 'historia' ? trama.cap : null,
    CAPITULOS.map(c => c.id),
    [...new Set([...lugares.vistos].map(k => k.split('.')[0]))],
  );
  if (puede) {
    zona && (zona.tl = 0);
    for (let i = 0; i < 2; i++) {
      dibuja(1e-4);
    }
  }
}
document.addEventListener('pointerlockchange', () => {
  if (document.pointerLockElement) {
    corriendo = true;
    jug.arrastra = false;
  } else if (corriendo && !pausa) {
    pausar();
  }
});
addEventListener('keydown', e => {
  if (viajando) {
    return;
  }
  if (!pausa && trama?.tecla(e.code)) {
    e.preventDefault();
    return;
  }
  if (e.code === 'KeyM' && document.body.classList.contains('jugando') && his?.fase !== 'despertar') {
    if (document.body.classList.contains('mapa')) {
      $('#cerrarMapa').click();
    } else {
      mapa();
    }
    return;
  }
  if (document.body.classList.contains('mapa')) {
    return;
  }
  if (e.code === 'KeyP' || (e.code === 'Escape' && jug?.arrastra)) {
    corriendo = true;
    pausa ? entrar() : pausar();
  } else if (
    document.body.classList.contains('jugando') &&
    (e.code === 'Enter' || (e.code === 'Space' && !jug.libre))
  ) {
    his?.saltar();
    trama?.escena?.saltar?.();
  }
});
lienzo.addEventListener('click', () => {
  if (
    !pausa &&
    !document.pointerLockElement &&
    !jug.arrastra &&
    document.body.classList.contains('jugando')
  ) {
    entrar();
  }
});
$('#verCorto').onclick = () => verCorto();
for (const e of document.querySelectorAll('.verCine')) {
  e.onclick = () => verCine(e.dataset.cine);
}
$('#verCines').onclick = e => {
  const nodo = $('#cines').hidden;
  $('#cines').hidden = !nodo;
  e.currentTarget.setAttribute('aria-expanded', nodo);
};
$('#nuevo').onclick = () => empezar(false);
$('#continuar').onclick = () => empezar(true);
$('#seguir').onclick = entrar;
$('#salir').onclick = () => {
  if (!viajando) {
    son.c?.resume();
    alInicio();
  }
};
$('#verMisiones').onclick = e => {
  const v = document.body.classList.toggle('mision');
  document.body.classList.remove('ajusta');
  $('#verAjustes').setAttribute('aria-expanded', false);
  e.currentTarget.setAttribute('aria-expanded', v);
  if (v) {
    ui.misiones.lista(guardado().cap && trama.cap);
  }
};
$('#verAjustes').onclick = e => {
  document.body.classList.remove('mision');
  $('#verMisiones').setAttribute('aria-expanded', false);
  const v = document.body.classList.toggle('ajusta');
  e.currentTarget.setAttribute('aria-expanded', v);
};
$('#otra').onclick = () => {
  guardar({ abiertos: Object.keys(NOMBRES) });
  ir('superficie');
};
$('#verMapa').onclick = () => {
  son.iniciar();
  modo = 'libre';
  mapa();
};
$('#verMapa2').onclick = () => mapa();
$('#cerrarMapa').onclick = () => {
  document.body.classList.remove('mapa');
  if (document.body.classList.contains('jugando')) {
    entrar();
  }
};
$('#volver').onclick = () => {
  document.body.classList.remove('mapa');
  capitulo(guardado().cap);
};
function mapa() {
  $('#volver').hidden = !(
    guardado().cap &&
    !guardado().terminado &&
    document.body.classList.contains('jugando') &&
    !trama.cap
  );
  pausa = true;
  jug.tecla = {};
  lugares.pintar(idZona);
  document.body.classList.remove('pausa');
  document.body.classList.add('mapa');
  document.exitPointerLock?.();
}
panel(mia, $);
panel(mia2, $, 'C', 'la caminata y cuando manejas');
$('#calidad').onchange = e => {
  ritmo.reinicia();
  efe.din = 1;
  aplicaCalidad(e.target.value);
  guardar({ calidad: e.target.value });
};
$('#cuadros').onchange = e => {
  ritmo.fija(e.target.value);
  guardar({ cuadros: e.target.value });
};
$('#volumen').oninput = e => {
  son.volumen(+e.target.value);
  guardar({ volumen: +e.target.value });
};
$('#dificultad').onchange = e => {
  peligro.nivel = +e.target.value;
  guardar({ dificultad: +e.target.value });
};
for (const k of ['musica', 'efectos', 'voces']) {
  $('#v' + k).oninput = e => {
    son.mezcla(k, +e.target.value);
    guardar({ mezcla: { ...son.vs } });
  };
}
$('#sens').oninput = e => {
  jug.sens = +e.target.value;
  guardar({ sens: +e.target.value });
};
// la fluidez manda: primero ajusta la resolucion, luego lo lejano y al final la calidad
const aplicaCalidad = q => {
  efe.calidad(q);
  $('#calidad').value = q;
  if (vida) {
    vida.densidad = { baja: 0.5, media: 0.85, alta: 1.15 }[q];
    vida.cercaHi = { baja: 7, media: 13, alta: 20 }[q];
  }
  zona?.densidad(q);
  medida();
};
const ritmo = new Ritmo({
  escala: k => {
    efe.din = k;
    medida();
  },
  detalle: d => zona?.densidad(efe.q, d),
  bajar: () => {
    if (guardado().calidad || efe.q === 'baja') {
      return false;
    }
    aplicaCalidad(efe.q === 'alta' ? 'media' : 'baja');
    return true;
  },
});
const gpu = tarjeta(render);
$('#gpu').textContent =
  /intel|uhd|iris|basic|swift/i.test(gpu) && !/arc/i.test(gpu)
    ? `El juego está usando la tarjeta ${gpu}. Si tu computadora tiene otra más potente, elige Alto rendimiento para tu navegador en Windows: Configuración, Pantalla, Gráficos.`
    : `Tarjeta en uso: ${gpu}`;
let verFps = guardado().fps ?? true;
let cuadros = 0;
let tiempoCuadros = 0;
const ponFps = v => {
  verFps = v;
  $('#fps').hidden = !v;
  $('#verFps').checked = v;
};
ponFps(verFps);
$('#verFps').onchange = e => {
  ponFps(e.target.checked);
  guardar({ fps: verFps });
};
function contar(ms) {
  cuadros++;
  tiempoCuadros += ms;
  if (tiempoCuadros < 500) {
    return;
  }
  if (verFps) {
    $('#fps').textContent =
      `${Math.round((cuadros * 1000) / tiempoCuadros)} FPS · imagen ${Math.round(efe.din * 100)} %`;
  }
  cuadros = tiempoCuadros = 0;
}
// lo que el celular puede pedir: lo mismo que los botones de la pantalla
const ordenes = {
  continuar: () => $('#continuar').click(),
  nuevo: () => $('#nuevo').click(),
  seguir: () => entrar(),
  cerrar: () => $('#cerrarMapa').click(),
  volver: () => {
    if (!$('#volver').hidden) {
      $('#volver').click();
    }
  },
  saltar: () => {
    his?.saltar();
    trama?.escena?.saltar?.();
  },
  pausa: () => {
    corriendo = true;
    pausar();
  },
  hilo: () => {
    if (!jug.libre) {
      return;
    }
    if (inter.hilo.lanza(meta)) {
      son.cuerpo('brazada');
    } else if (!$('#voz').classList.contains('ver')) {
      ui.logro('Aquí mandas tú: explora');
    }
  },
  mapa: () => {
    son.iniciar();
    if (!document.body.classList.contains('jugando')) {
      modo = 'libre';
    }
    mapa();
  },
};
const cuando = { continuar: 'inicio', nuevo: 'inicio', seguir: 'pausa', cerrar: 'mapa' };
const orden = n => {
  const clases = document.body.classList;
  if (
    viajando ||
    !clases.contains('listo') ||
    clases.contains('fin') ||
    (cuando[n] === 'inicio' && clases.contains('jugando')) ||
    (cuando[n] === 'inicio' && clases.contains('mapa')) ||
    (['pausa', 'mapa'].includes(cuando[n]) && !clases.contains(cuando[n])) ||
    (n === 'mapa' && (clases.contains('mapa') || his?.fase === 'despertar'))
  ) {
    return;
  }
  ordenes[n]?.();
};
armar()
  .then(() => {
    mando = new Mando({
      jug,
      orden,
      ir: id => {
        if (lugares.abierto(id)) {
          ir(id);
        }
      },
      abierto: id => lugares.abierto(id),
      trama: () => trama,
      haySeguir: () => !$('#continuar').hidden,
      aviso: v => {
        const nodo = $('#celAviso');
        nodo.textContent = v ? 'Celular conectado' : 'El celular se desconectó';
        nodo.hidden = false;
        clearTimeout(mando.ta);
        mando.ta = setTimeout(() => {
          nodo.hidden = true;
        }, 3500);
      },
    });
    $('#calidad').value = efe.q;
    if (guardado().cuadros) {
      ritmo.fija(guardado().cuadros);
    }
    $('#cuadros').value = ritmo.modo;
    $('#volumen').value = son.vol;
    for (const [k, v] of Object.entries({ ...son.vs, ...(guardado().mezcla || {}) })) {
      son.mezcla(k, v);
      $('#v' + k).value = v;
    }
    peligro.nivel = guardado().dificultad || 1;
    $('#dificultad').value = String(peligro.nivel);
    $('#sens').value = jug.sens;
    globalThis.kuwon = {
      fisica,
      fuegos,
      mia,
      mia2,
      inter,
      pausar: () => {
        corriendo = true;
        pausa = false;
        pausar();
      },
      alInicio,
      verCorto,
      /** Un solo acto del corto, para las pruebas. */
      acto: async id => {
        const { Funcion, ACTOS } = await import('./corto/funcion.js');
        funcion ||= new Funcion(escenario());
        funcion.acto(ACTOS.find(q => q.id === id));
        while (trama.escena?.i !== 0) {
          await new Promise(f => setTimeout(f, 20));
        }
      },
      get funcion() {
        return funcion;
      },
      get vehic() {
        return vehic;
      },
      get locales() {
        return locales;
      },
      get encargos() {
        return encargos;
      },
      get recs() {
        return recs;
      },
      get nidos() {
        return nidos;
      },
      get peligro() {
        return peligro;
      },
      get enMano() {
        return enMano;
      },
      entrada,
      r: render,
      cam,
      rob,
      jug,
      efe,
      paso,
      empezar,
      ir,
      comun,
      aire,
      son,
      lugares,
      vida,
      ritmo,
      gpu,
      mando,
      trama,
      capitulo,
      get modo() {
        return modo;
      },
      get esc() {
        return esc;
      },
      get mundo() {
        return mundo;
      },
      get his() {
        return his;
      },
      get zona() {
        return zona;
      },
    };
    if (!opciones.has('manual')) {
      let a = performance.now();
      render.setAnimationLoop(t => {
        const ms = t - a;
        if (ms < ritmo.tope) {
          return;
        }
        a = t;
        if (
          document.body.classList.contains('pausa') ||
          document.body.classList.contains('mapa') ||
          viajando
        ) {
          ritmo.salta = 30;
          return;
        }
        contar(ms);
        if (!document.hidden) {
          ritmo.mide(ms);
        }
        paso(Math.min(0.05, Math.max(0, ms / 1000)));
      });
    }
  })
  .catch(e => {
    console.error(e);
    $('#carga').textContent = 'No se pudo cargar. Recarga la página.';
  });
