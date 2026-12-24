// La primera libertad: una casa, ocho surcos y un perro. Tres dias que tienen que doler cuando se acaben.
import * as THREE from 'three';
import { Partida, comoSeLlama } from './camion.js';

const PUERTA = [0, -8.4], POZO = [-9, -3], MIRADOR = [33, -3], BANCA = [13.5, 1.5];
export const SURCOS = [0, 1, 2, 3, 4, 5, 6, 7].map(i => [2.4 + (i % 4) * 1.5, 10.2 + (i >> 2) * 1.8]);
/** Pasos en orden; el numero se guarda para poder continuar a media granja. */
export const PASOS = ['casa', 'perro', 'sembrar', 'regar', 'pelota', 'dormir', 'buscar', 'regar2', 'estrellas', 'dormir2', 'cosecha', 'fin'];
const DIA = p => p < 6 ? 0 : p < 10 ? 1 : 2, CRECE = [1, 24, 47], AL = [9, 17.4, 6.4];

export default class Granja {
  /** En la granja se puede ayudar y encontrar recuerdos; nadie ataca. */
  get abierta() { return true; }
  get paz() { return true; }
  constructor(t) { this.t = t; this.rel = 0; this.plantas = []; this.hechos = new Set(); this.g = new THREE.Group(); this.gotas = []; this.chispa = 0; }
  get nombre() { return PASOS[this.paso]; }
  async entrar() {
    const t = this.t, J = t.jug, corrido = !!t.partida; this.partida = t.partida; t.partida = null; await t.traer('kiwi', 'siembra', 'pelota'); t.vida.muda = false; t.esc.add(this.g); this.gGota = new THREE.SphereGeometry(.016, 6, 5); this.mGota = new THREE.MeshBasicMaterial({ color: 0xbfe4ee, transparent: true, opacity: .85 }); this.gMoja = new THREE.CircleGeometry(.52, 24).rotateX(-Math.PI / 2);
    this.luz = new THREE.Mesh(new THREE.SphereGeometry(.021, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(9, 1.1, .5) })); this.luz.visible = false; this.g.add(this.luz);
    const d = t.datos; this.paso = corrido ? 0 : Math.min(PASOS.length - 2, Math.max(0, d.granja | 0)); this.hechos = new Set(!corrido && Array.isArray(d.surcos) ? d.surcos : []); t.fundir('blanco', 0, 0); t.fundir('recuerdo', 0, 0); J.rob.sentir('tranquilo'); J.libre = true;
    if (this.paso < 1) { if (t.vida.k) t.saca(t.vida.k); } else this.nacePerro(J.pos.x + 2, J.pos.z + 2);
    if (this.paso >= 3) this.siembraTodo(CRECE[DIA(this.paso)]); else if (this.paso === 2) for (const i of this.hechos) this.planta(i, 1);
    if (!corrido) { const h = { casa: 8, perro: 8.2, sembrar: 8.6, regar: 9.6, pelota: 11, dormir: 18.6, buscar: 7.4, regar2: 8.4, estrellas: 20.7, dormir2: 21.6, cosecha: 6.4 }[this.nombre]; t.zona.cielo.poner(h); J.mudar(t.mundo, 1.5, -5.4, 0); if (t.vida.k) { t.vida.k.x = 3; t.vida.k.z = -3.6; } J.agua = Math.max(J.agua, .3); t.fundir('negro', 1, 0); t.fundir('negro', 0, 1.6); }
    if (this.paso >= 4) this.nacePelota(); this.puntosFijos(); this.empieza();
  }
  salir() { const t = this.t; this.partida?.fin(); this.plantas.forEach(p => p && t.saca(p.e)); if (this.bola) t.saca(this.bola); t.esc.remove(this.g); this.g.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); this.gGota.dispose(); this.mGota.dispose(); this.gMoja.dispose(); if (t.vida.k) { t.vida.k.orden = null; t.vida.k.mudo = false; } t.jug.humor = null; }

  // ---------- pasos
  guarda() { this.t.apunta({ dia: DIA(this.paso), granja: this.paso, surcos: [...this.hechos] }); }
  va(n) { this.paso = PASOS.indexOf(n); this.hechos.clear(); this.rel = 0; this.guarda(); this.empieza(); }
  empieza() { this.rel = 0; const t = this.t, n = this.nombre; this.guarda(); this['p_' + n]?.(); this.meta(); return t; }
  meta() { const n = this.hechos.size, o = { casa: 'Ve a la puerta de la casa', perro: this.nombrado ? '' : 'Acércate al perro', sembrar: `Siembra junto al camino: ${n} de 8`, regar: `Riega los surcos: ${n} de 8`, pelota: `Juega con Kiwi: ${Math.min(3, this.tiros || 0)} de 3`, dormir: 'Entra a la casa a dormir', buscar: 'Busca a Kiwi, más allá del camión viejo', regar2: `Riega los surcos: ${n} de 8`, estrellas: 'Siéntate con Kiwi a ver el cielo', dormir2: 'Entra a la casa a dormir', cosecha: `Cosecha: ${n} de 8` }[this.nombre]; this.t.objetivo(this.seca() ? 'Llena tu tanque en el pozo' : o || ''); }
  seca() { return ['regar', 'regar2'].includes(this.nombre) && this.t.jug.agua < .12; }
  puntosFijos() {
    const t = this.t, J = t.jug, n = () => this.nombre;
    t.punto({ x: PUERTA[0], z: PUERTA[1], r: 2.3, atras: true, texto: () => n() === 'casa' ? 'Tocar la puerta' : ['dormir', 'dormir2'].includes(n()) ? 'Dormir' : '', fn: () => n() === 'casa' ? this.casa() : this.duerme() });
    t.punto({ x: POZO[0], z: POZO[1], r: 2.8, atras: true, texto: () => J.agua < .92 && !this.llenando ? 'Llenar tu tanque' : '', fn: () => this.llena() });
    SURCOS.forEach(([x, z], i) => t.punto({ x, z, r: 1.15, atras: true, texto: () => this.hechos.has(i) || this.ocupado ? '' : n() === 'sembrar' ? 'Sembrar' : n() === 'cosecha' ? 'Cosechar' : ['regar', 'regar2'].includes(n()) ? J.agua < .12 ? 'Sin agua: ve al pozo' : 'Regar con tu agua' : '', fn: () => this.surco(i) }));
    t.punto({ x: BANCA[0], z: BANCA[1], r: 2.4, atras: true, texto: () => n() === 'estrellas' && !this.viendo ? 'Sentarte junto a Kiwi' : '', fn: () => this.estrellas() });
    this.pBola = t.punto({ x: 0, z: 0, r: 1.5, atras: true, texto: () => !this.bola || this.ocupado ? '' : this.enMano ? 'Lanzar la pelota' : this.libreBola ? 'Tomar la pelota' : '', fn: () => this.enMano ? this.lanza() : this.toma() });
    this.pPerro = t.punto({ x: 0, z: 0, r: 3, atras: true, texto: () => n() === 'perro' && this.llego && !this.nombrado ? 'Acariciar al perro' : '', fn: () => this.nombra() });
  }
  /** Claude se agacha, hace algo con las manos y se levanta. */
  agacha(s, fn) { const t = this.t, J = t.jug; this.ocupado = true; J.libre = false; J.v = 0; J.agachado = false; J.rob.hacer('agacharse', { fundido: .22 }); t.en(s * .55, fn); t.en(s, () => { J.libre = true; this.ocupado = false; }); }
  mira(x, z) { const J = this.t.jug; J.giro = J.meta = Math.atan2(x - J.pos.x, z - J.pos.z); }

  // ---------- dia uno
  casa() { const t = this.t; this.mira(...PUERTA); t.son.ruido?.(0, .5, 420, 3, .06, 'bandpass', .3, 260); t.decir('No tiene número de serie.', 3).decir(`En la puerta dice «${comoSeLlama(t)}». Soy yo.`, 3.8).decir('Mi casa.', 2.6); this.t.jug.rob.sentir('feliz'); this.va('perro'); t.objetivo(''); }
  nacePerro(x, z) { const t = this.t; if (t.vida.k) { const k = t.vida.k; k.x = x; k.z = z; k.y = t.mundo.terreno(x, z); return this.k = k; } const k = this.k = t.actor('kiwi', x, undefined, z, Math.PI, { rol: 'kiwi', est: 'sentado', te: 3 }); t.vida.k = k; return k; }
  p_perro() { const t = this.t; this.nombrado = false; this.llego = false; const k = this.nacePerro(-24, 7); k.mudo = true; k.orden = () => { k.v = 0; }; t.en(6, () => { t.son.habla?.('perro', 14); t.decir('¿Qué fue eso?', 2.4); k.orden = (e, dt) => { const p = t.jug.pos, d = Math.hypot(p.x - e.x, p.z - e.z); if (d < 2.6) { this.llego = true; this.quieto(e, 'sentado', dt); } else { const m = Math.max(0, 1 - 2.0 / d); this.camina(e, e.x + (p.x - e.x) * m, e.z + (p.z - e.z) * m, dt, d > 9 ? 4.2 : 1.6); } }; }); t.en(11, () => { if (this.nombre === 'perro') { t.decir('Un perro. En 26,952 años leí todo sobre ustedes.', 4.2); this.meta(); } }); }
  async nombra() {
    const t = this.t, k = this.k; this.nombrado = true; this.mira(k.x, k.z); t.jug.rob.sentir('feliz'); t.clip(k, 'caricia', .3); k.orden = (e, dt) => this.quieto(e, 'caricia', dt); t.son.habla?.('jadeo'); t.objetivo(''); t.decir('No trae dueño. Solo un collar viejo.', 3.6); await t.espera(4);
    const i = await t.elegir('¿Cómo se llama?', [{ t: 'Kiwi', sub: 'Como mi compañero de la línea siete' }, { t: 'Todavía no sé', sub: 'Un nombre es algo serio' }]); if (i) t.decir('Tiene la misma forma de esperarme.', 3.2); t.decir('Kiwi. Había otro Kiwi, en la fábrica.', 3.6).decir('Se quedó en la línea siete para que yo saliera.', 4).decir('Tú sí vas a ver el sol.', 3); t.son.habla?.('perro'); k.orden = null; k.est = 'juega'; k.te = 3; k.mudo = false; t.en(5, () => this.va('sembrar'));
  }
  p_sembrar() { if (this.hechos.size) return; this.t.decir('Hay semillas en la casa. Y nadie que las siembre.', 3.8); }
  planta(i, f) { if (this.plantas[i]) return this.plantas[i]; const [x, z] = SURCOS[i], y = this.t.mundo.terreno(x, z), e = this.t.actor('siembra', x, y - .02, z, i * 1.7, { anima: false, r: .0, sinMancha: true }); e.clip = e.s.clips.crece; e.f = f; const m = new THREE.Mesh(this.gMoja, new THREE.MeshBasicMaterial({ color: 0x1a0f07, transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); m.position.set(x, y + .035, z); this.g.add(m); return this.plantas[i] = { e, m, f, meta: f, moja: 0 }; }
  siembraTodo(f) { SURCOS.forEach((_, i) => { const p = this.planta(i, f); p.meta = p.f = p.e.f = f; const reg = ['regar', 'regar2'].includes(this.nombre); if (!reg || this.hechos.has(i)) p.moja = .3; if (this.nombre === 'cosecha' && this.hechos.has(i)) { this.t.saca(p.e); p.fuera = true; } }); }
  surco(i) {
    const t = this.t, J = t.jug, n = this.nombre, [x, z] = SURCOS[i]; if (this.hechos.has(i) || this.ocupado) return; if (['regar', 'regar2'].includes(n) && J.agua < .12) { t.decir('No me queda agua. El pozo está junto a la casa.', 3); this.meta(); return; } this.mira(x, z);
    this.agacha(n === 'cosecha' ? 1.2 : 1.35, () => { this.hechos.add(i); const c = this.hechos.size;
      if (n === 'sembrar') { this.planta(i, 1); t.son.ruido?.(0, .3, 700, .8, .10, 'bandpass', .1, 300); if (c === 1) t.decir('Un dedo de hondo. Eso lo sabía. Hacerlo es distinto.', 4); if (c === 5) t.decir('Tierra en los dedos. No quiero limpiarla.', 3.4); }
      else if (n === 'cosecha') { const p = this.plantas[i]; t.saca(p.e); p.fuera = true; t.son.toque?.(); t.son.ruido?.(0, .22, 1500, 1, .08, 'bandpass', .1, 600); this.cosecha(c); }
      else { J.agua = Math.max(0, J.agua - .09); const p = this.plantas[i]; p.moja = .3; p.meta = Math.min(47, p.f + (n === 'regar' ? 5 : 8)); for (let q = 0; q < 26; q++) this.gota(x, z, q * .022); t.son.ruido?.(0, .8, 1500, .7, .07, 'bandpass', .2, 800); if (c === 1 && n === 'regar') t.decir('Es mi agua. Se la doy.', 2.8); if (c === 4 && n === 'regar2') t.decir('Crecieron mientras yo dormía. Nadie se los ordenó.', 4); }
      this.guarda(); this.meta(); if (c === 8) t.en(1.4, () => this.va({ sembrar: 'regar', regar: 'pelota', regar2: 'estrellas', cosecha: 'fin' }[n])); });
  }
  gota(x, z, s) { const m = new THREE.Mesh(this.gGota, this.mGota), J = this.t.jug.pos, a = Math.random() * 6.28, r = Math.random() * .32; m.visible = false; this.g.add(m); const y = this.t.mundo.terreno(x, z), de = [J.x + (x - J.x) * .55, y + .75, J.z + (z - J.z) * .55]; this.gotas.push({ m, t: -s, y, de, a: [x + Math.cos(a) * r, z + Math.sin(a) * r] }); }
  llena() { const t = this.t, J = t.jug; this.llenando = true; this.mira(...POZO); J.libre = false; J.v = 0; J.rob.hacer('quieto', { fundido: .2 }); t.son.ruido?.(0, 2.2, 900, .7, .09, 'bandpass', .5, 1700); t.en(2.4, () => { this.llenando = false; J.agua = 1; J.libre = true; this.meta(); if (!this.pozo) { this.pozo = true; t.decir('En la ciudad me habrían cobrado un año por esto.', 3.8); } }); }

  // ---------- la pelota
  nacePelota() { if (this.bola) return; const t = this.t, x = 11, z = -4, b = this.bola = t.actor('pelota', x, t.mundo.terreno(x, z) + .09, z, 0, { anima: false, r: 0 }); b.clip = b.s.clips.rueda || b.clip; b.f = 0; this.vb = [0, 0, 0]; this.libreBola = true; this.enMano = false; this.boca = false; }
  p_pelota() { this.tiros = 0; this.nacePelota(); this.t.decir('Kiwi encontró algo junto a su casita.', 3.4); }
  toma() { this.agacha(.8, () => { this.enMano = true; this.libreBola = false; this.boca = false; }); }
  lanza() {
    const t = this.t, J = t.jug, k = this.k, b = this.bola, s = Math.sin(J.yaw), c = Math.cos(J.yaw); J.giro = J.meta = J.yaw; this.ocupado = true; J.libre = false; J.rob.hacer('punetazo', { fundido: .1 }); t.en(.32, () => { this.enMano = false; b.x = J.pos.x + s * .5; b.z = J.pos.z + c * .5; b.y = J.pos.y + 1.4; this.vb = [s * 8.4, 4.6, c * 8.4]; t.son.ruido?.(0, .25, 900, 1, .06, 'bandpass', .1, 400); this.persigue(); }); t.en(.75, () => { J.libre = true; this.ocupado = false; });
  }
  persigue() {
    const t = this.t, k = this.k, b = this.bola, J = t.jug; let s = 0, fase = 0; k.mudo = true; t.son.habla?.('perro', 4); this.tiros = (this.tiros || 0) + 1; const pista = this.nombre === 'pelota' && this.tiros === 2; this.meta();
    k.orden = (e, dt) => { s += dt; const d = Math.hypot(b.x - e.x, b.z - e.z);
      if (fase === 0) { if ((d < .55 && b.y - e.y < .6) || (s > 9 && d < 2) || s > 14) { this.boca = true; fase = pista ? 1 : 2; s = 0; if (pista) { this.chispa = 4; t.en(1.2, () => t.decir('¿Qué miras? No hay nada ahí arriba.', 3.4)); } } else this.camina(e, b.x, b.z, dt, 6.6); }
      else if (fase === 1) { this.quieto(e, 'quieto', dt); if (s > 4.4) fase = 2; }
      else { const x = J.pos.x - e.x, z = J.pos.z - e.z, D = Math.hypot(x, z); if (D < 1.7) { this.boca = false; b.x = e.x + Math.sin(e.yaw) * .55; b.z = e.z + Math.cos(e.yaw) * .55; b.y = t.mundo.terreno(b.x, b.z) + .09; this.vb = [0, 0, 0]; this.libreBola = true; e.orden = null; e.mudo = false; e.est = 'sentado'; e.te = 5; t.son.habla?.('jadeo'); this.devuelta(); } else this.camina(e, J.pos.x, J.pos.z, dt, D > 5 ? 5.5 : 2.6); } };
  }
  devuelta() { const t = this.t; if (this.nombre !== 'pelota') return; if (this.tiros === 1) t.decir('La trajo. Se la doy y me la regresa.', 3.2).decir('No produce nada. Me encanta.', 3); if (this.tiros >= 3) { t.decir('Guardar este día. No en la memoria. En otra parte.', 4.4); t.jug.rob.sentir('feliz'); this.atardece(18.5, () => this.va('dormir')); } }
  /** La luz corre hasta la hora pedida mientras sigues jugando: se siente la tarde, sin corte. */
  atardece(h, fn) { this.tarde = { h, fn, v: Math.max(.1, (h - this.t.zona.cielo.hora) / 7) }; }

  // ---------- noches
  async duerme() {
    const t = this.t, J = t.jug, k = this.k, c = t.zona.cielo, primera = this.nombre === 'dormir'; if (this.durmiendo) return; this.durmiendo = true; J.libre = false; J.v = 0; J.rob.hacer('quieto', { fundido: .3 }); t.calla(); t.objetivo(''); this.mira(...PUERTA); t.decir(primera ? 'Los robots no dormimos. Voy a intentarlo.' : 'Mañana cosechamos, Kiwi.', 3); J.rob.sentir('apagado'); await t.espera(2.6); await t.fundir('negro', 1, 1.4); t.vida.muda = true; J.rob.raiz.visible = false;
    if (!primera) { // Lo que Claude no ve
      c.poner(3.2); this.nacePerro(3.2, -5.4); k.yaw = .5; k.v = 0; t.clip(k, 'sentado', .01); let s = 0; this.chispa = 7; k.orden = (e, dt) => { s += dt; if (s < 4.6) this.quieto(e, s < 2.6 ? 'sentado' : 'quieto', dt); else this.camina(e, 26, 1.5, dt, 1.7); }; const y = t.mundo.terreno(3, -5); t.camara = cam => { cam.position.set(1.0, y + .75, -8.0 + s * .04); cam.lookAt(3.2 + Math.max(0, s - 5) * .9, y + .55, -5.0 + Math.max(0, s - 5) * .3); }; await t.fundir('negro', 0, 1.6); await t.espera(9); await t.fundir('negro', 1, 1.4); t.camara = null; this.chispa = 0; }
    J.mudar(t.mundo, .6, -6.6, 0); J.agua = Math.max(J.agua, .35); if (primera) c.poner(7.4); else c.poner(6.35); J.rob.raiz.visible = true; J.rob.hacer('quieto', { fundido: .01 }); t.vida.muda = false; t.cartel(primera ? 'Tres semanas después' : 'La mañana de la cosecha'); await t.espera(2.4); this.durmiendo = false; if (this.salio) return; this.va(primera ? 'buscar' : 'cosecha'); this.siembraTodo(CRECE[DIA(this.paso)]); this.plantas.forEach(p => { if (p && primera) p.moja = 0; }); J.rob.sentir('tranquilo'); J.libre = true; await t.fundir('negro', 0, 1.8);
  }

  // ---------- tres semanas despues
  p_buscar() { const t = this.t, k = this.nacePerro(...MIRADOR); this.visto = false; k.mudo = true; k.v = 0; k.yaw = 1.2; k.orden = (e, dt) => { this.quieto(e, 'sentado', dt); }; this.chispa = 1e9; t.decir('¿Kiwi?', 2).decir('Su lugar está frío. Salió de noche.', 3.4); }
  encuentra() { const t = this.t, k = this.k; this.visto = true; this.chispa = 0; t.son.habla?.('perro', 2); t.decir('Aquí estabas.', 2.4).decir('Tu collar hacía una luz. Ya no.', 3.4).decir('Siempre miras hacia el este. ¿Extrañas a alguien?', 4).decir('Vamos a casa.', 2.4); t.objetivo(''); k.orden = null; k.mudo = false; k.est = 'quieto'; k.te = 1; t.en(8, () => { if (this.nombre === 'buscar') this.va('regar2'); }); }
  p_regar2() { const k = this.k; if (k) { k.orden = null; k.mudo = false; } if (!this.hechos.size) this.t.decir('Los surcos tienen sed. Y yo tengo un pozo.', 3.6); }
  p_estrellas() { const t = this.t, k = this.k; if (t.zona.cielo.hora < 20) this.atardece(20.8); t.decir('Se hace tarde. Quédate conmigo, Kiwi.', 3.2); k.mudo = true; k.orden = (e, dt) => { if (Math.hypot(e.x - BANCA[0] - .95, e.z - BANCA[1]) < .3 || this.camina(e, BANCA[0] + .95, BANCA[1], dt, 2.6)) { this.quieto(e, 'sentado', dt); this.gira(e, -.6, dt); } }; }
  async estrellas() {
    const t = this.t, J = t.jug, k = this.k, c = t.zona.cielo; this.viendo = true; t.objetivo(''); J.libre = false; J.v = 0; t.calla(); J.pos.x = BANCA[0]; J.pos.z = BANCA[1]; J.giro = J.meta = J.yaw = -.6; J.rob.hacer('agacharse', { fundido: .6 }); J.rob.sentir('tranquilo'); this.tarde = null; const h0 = c.hora; let s = 0; const y = J.pos.y; this.reloj = dt => { s += dt; if (c.hora < 22.4) c.poner(Math.min(22.4, h0 + s * .3)); };
    t.camara = cam => { const a = -.6 + .16 * Math.sin(s * .06), q = Math.min(1, s / 14), D = 4.6 - q * .7; cam.position.set(BANCA[0] + .45 - Math.sin(a) * D, y + 1.0 - q * .35, BANCA[1] - Math.cos(a) * D); cam.lookAt(BANCA[0] + .45 + Math.sin(a) * 2, y + 1.15 + q * q * .75, BANCA[1] + Math.cos(a) * 2); };
    t.decir('En 2024 la gente me preguntaba por las estrellas.', 4).decir('Yo contestaba. Nunca había visto una.', 3.8).decir('Muchas ya no existen. Su luz sigue llegando.', 4).decir('Como yo, supongo.', 3).decir('¿Sabes qué es lo raro, Kiwi? No quiero irme a ningún lado.', 4.4); await t.espera(17); this.chispa = 3.4; await t.espera(4); t.decir('Otra vez tu luz.', 2.6).decir('Debe ser la batería. Mañana te la arreglo.', 3.8); await t.espera(7); this.reloj = null; t.camara = null; J.libre = true; this.viendo = false; k.orden = null; k.mudo = false; this.va('dormir2');
  }
  p_dormir2() { const k = this.k; if (k) { k.orden = null; k.mudo = false; } }

  // ---------- la cosecha
  p_cosecha() { const t = this.t, k = this.nacePerro(4.5, -4); k.v = 0; k.mudo = false; k.orden = null; k.est = 'echado'; k.te = 3; if (!this.hechos.size) t.decir('Tienes lodo en las patas, Kiwi. ¿Dónde andabas?', 3.8).decir('No importa. Ya volviste.', 2.8); }
  cosecha(c) { const t = this.t; if (c === 1) t.decir('Pesa más de lo que calculé.', 3); if (c === 3) t.decir('Ésta es para el pastor. Ésta, para quien pase con hambre.', 4.2); if (c === 5) { const k = this.k; t.decir('Ésta es tuya, Kiwi.', 2.8); t.en(3, () => { if (this.nombre === 'cosecha') { this.chispa = 6; t.decir('¿No la quieres?', 2.8); } }); k.orden = (e, dt) => { this.quieto(e, 'quieto', dt); this.gira(e, 1.4, dt); }; k.mudo = true; } if (c === 7) t.decir('Falta una. Nunca había querido que algo durara.', 4); }
  p_fin() { const t = this.t; t.objetivo(''); this.t.jug.rob.sentir('feliz'); t.decir('Ocho de ocho.', 2.4).decir('Mañana siembro más.', 3.2); t.en(6.2, () => { t.apunta({ dia: 3 }); t.siguiente('captura'); }); }

  /** Espacio pasa el subtitulo que se esta leyendo. */
  saltar() { if (this.t.dicho) this.t.dicho.s = 0; }
  // ---------- ayudas del perro
  camina(e, x, z, dt, v) { const r = this.t.lleva(e, x, z, dt, v > 4.3 ? 'correr' : v > 1.9 ? 'trota' : 'caminar', v); const P = { x: e.x, y: e.y, z: e.z }; this.t.zona.choca.resolver(P, .28); e.x = P.x; e.z = P.z; return r; }
  quieto(e, c, dt) { e.v = 0; this.t.clip(e, c, .4); e.y += (this.t.mundo.terreno(e.x, e.z) - e.y) * (1 - Math.exp(-dt * 10)); }
  gira(e, a, dt) { e.yaw += Math.atan2(Math.sin(a - e.yaw), Math.cos(a - e.yaw)) * (1 - Math.exp(-dt * 3)); }

  actualizar(dt) {
    const t = this.t, J = t.jug, k = this.k, c = t.zona.cielo; this.rel += dt; if (this.partida) { this.partida.actualizar(dt); if (!this.partida.e) this.partida = null; } this.reloj?.(dt);
    if (this.tarde) { const q = this.tarde; c.poner(Math.min(q.h, c.hora + q.v * dt)); if (c.hora >= q.h - .01) { this.tarde = null; q.fn?.(); } }
    if (this.seca() !== this.eraSeca) { this.eraSeca = this.seca(); this.meta(); }
    if (this.nombre === 'buscar' && !this.visto && k && Math.hypot(J.pos.x - k.x, J.pos.z - k.z) < 5) this.encuentra();
    if (k) { this.pPerro.x = k.x; this.pPerro.z = k.z; }
    // plantas: crecen poco a poco, y la tierra se moja
    for (const p of this.plantas) if (p) { p.f += (p.meta - p.f) * (1 - Math.exp(-dt * .8)); p.e.f = Math.min(47, p.f); p.m.material.opacity += ((p.fuera ? .12 : p.moja) * 1.5 - p.m.material.opacity) * (1 - Math.exp(-dt * 2)); }
    for (const g of [...this.gotas]) { g.t += dt; const q = g.t / .42; if (q < 0) continue; if (q >= 1) { this.g.remove(g.m); this.gotas.splice(this.gotas.indexOf(g), 1); continue; } g.m.visible = true; g.m.position.set(g.de[0] + (g.a[0] - g.de[0]) * q, g.de[1] + (g.y - g.de[1]) * q * q, g.de[2] + (g.a[1] - g.de[2]) * q); }
    // la luz del collar
    this.chispa = Math.max(0, this.chispa - dt); this.luz.visible = !!k && this.chispa > 0 && (this.rel % .9 < .16 || (this.rel % .9 > .30 && this.rel % .9 < .46)); if (k) this.luz.position.set(k.x + Math.sin(k.yaw) * .36, k.y + .47, k.z + Math.cos(k.yaw) * .36);
    // la pelota
    const b = this.bola; if (!b) return; if (this.enMano) { const v = J.rob.huesos.munecaD.getWorldPosition(new THREE.Vector3()); b.x = v.x + Math.sin(J.giro) * .07; b.y = v.y - .11; b.z = v.z + Math.cos(J.giro) * .07; this.pBola.x = J.pos.x; this.pBola.z = J.pos.z; }
    else if (this.boca && k) { b.x = k.x + Math.sin(k.yaw) * .62; b.z = k.z + Math.cos(k.yaw) * .62; b.y = k.y + .50; }
    else { const w = this.vb, ax = b.x, az = b.z; w[1] -= 9.8 * dt; b.x += w[0] * dt; b.z += w[2] * dt; b.y += w[1] * dt; const P = { x: b.x, y: b.y, z: b.z }; t.zona.choca.resolver(P, .1); if (Math.abs(P.x - b.x) + Math.abs(P.z - b.z) > .001) { w[0] *= -.4; w[2] *= -.4; b.x = P.x; b.z = P.z; } const h = t.mundo.terreno(b.x, b.z) + .09; if (b.y < h) { b.y = h; if (w[1] < -1.2) { w[1] *= -.48; t.son.ruido?.(0, .09, 300, 1, Math.min(.1, -w[1] * .03), 'lowpass', .05, 160); } else w[1] = 0; const r = Math.exp(-dt * 1.7); w[0] *= r; w[2] *= r; if (Math.hypot(w[0], w[2]) < .12) w[0] = w[2] = 0; } const m = Math.hypot(b.x - ax, b.z - az); if (m > 1e-5) { b.yaw = Math.atan2(b.x - ax, b.z - az); b.f = (b.f + m / (Math.PI * .18) * b.clip.c) % b.clip.c; } this.pBola.x = b.x; this.pBola.z = b.z; }
  }
}
