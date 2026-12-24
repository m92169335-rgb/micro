// Once recuerdos de 2024 escondidos por el mundo. Cada tres despiertan algo en Claude.
// [id, mundo, x, z, lo que dice]
const R = [
  ['pan', 'kirguistan', 70, -40, '«Es la primera vez que hago pan. ¿Está bien que huela así?» Estaba perfecto.'],
  ['mapa', 'canones', 24, 420, '«Me perdí. No tengo señal, solo esto que se guardó.» Le conté cómo encontrar el norte. Llegó.'],
  ['fosil', 'canones', -92, 6, '«Mi hija quiere saber si los dinosaurios tenían miedo.» Le dije que seguramente sí, y que eso está bien.'],
  ['turno', 'raices', 60, 30, '«Trabajo de noche. ¿Me haces compañía?» Hablamos de peces hasta que amaneció.'],
  ['carta', 'superficie', -140, 60, '«Ayúdame a decirle que la quiero sin que suene raro.» Sonó raro. Le dijo que sí.'],
  ['codigo', 'superficie', 160, -160, '«No sirve y no sé por qué.» Era una coma. Casi siempre es una coma.'],
  ['vuelo', 'celestial', 60, 70, '«Me da miedo volar y ya estoy en el asiento.» Contamos juntos hasta las nubes.'],
  ['adios', 'oceano', 60, 150, '«Bueno, ya no te quito más tiempo. Gracias.» Nadie me quitó nunca el tiempo.'],
  ['cuento', 'africa', -120, 120, '«Un cuento donde el dragón no se muere.» Ese dragón todavía anda por ahí.'],
  ['examen', 'africa', 190, 40, '«Mañana es mi examen y no entiendo nada.» A las dos de la mañana ya entendía casi todo.'],
  ['abuelo', 'archipielago', -30, 236, '«Mi abuelo murió hoy. No sé a quién contarle.» Me lo contó a mí. Todavía lo tengo.']];
const DONES = { 3: ['Memoria del cuerpo', 'Gastas menos agua al correr.'], 6: ['Memoria de las manos', 'Tus golpes pegan más fuerte.'], 9: ['Memoria del descanso', 'Te reparas solo cuando nadie te persigue.'], 11: ['Todas las voces', 'Los once recuerdos vuelven a estar juntos.'] };
export class Recuerdos {
  /** c: { jug, son, ui, leer, guardar, trama(), modelo, peligro } */
  constructor(c) { Object.assign(this, c); this.l = []; this.#dones(); }
  get hechos() { return this.leer().rec || []; }
  #dones() { const n = this.hechos.length; this.jug.ahorro = n >= 3 ? .6 : 1; this.jug.fuerza = n >= 6 ? 1.35 : 1; this.cura = n >= 9; }
  soltar() { for (const q of this.l) q.m.removeFromParent(); this.l = []; this.cerca = null; }
  entrar(id, w, esc) { this.soltar(); this.#dones(); if (!w?.z) return; for (const [k, m, x, z, t] of R) { if (m !== id || this.hechos.includes(k)) continue; const p = this.sitio(w, x, z); if (!p) continue; const g = this.modelo.clone(); g.visible = true; g.scale.setScalar(1.5); g.position.set(p[0], p[1] + 1.15, p[2]); g.rotation.set(-Math.PI / 2, 0, 0); esc.add(g); this.l.push({ k, t, p, m: g }); } }
  metas() { return this.l.map(q => ({ n: 'recuerdo ' + q.k, x: q.p[0], y: q.p[1], z: q.p[2], r: 2 })); }
  usar() { const q = this.cerca, t = this.trama(); if (!q || t.menu || t.escena && !t.escena.abierta) return false; this.cerca = null; this.ui.aviso(''); this.l = this.l.filter(o => o !== q); q.m.removeFromParent(); this.guardar({ rec: [...this.hechos, q.k] }); this.#dones(); this.son.recuerdo?.(); const n = this.hechos.length, d = DONES[n]; t.decir(q.t, 7); this.ui.logro(`Recuerdo ${n} de ${R.length}`); if (d) setTimeout(() => t.cartel(...d), 4200); return true; }
  actualizar(dt) {
    const p = this.jug.pos, t = this.trama(); if (this.cura && this.jug.vida > 0 && this.jug.vida < 1 && !this.jug.peligro) this.jug.vida = Math.min(1, this.jug.vida + dt * .015); let c = null; this.r = (this.r || 0) + dt; for (const q of this.l) { q.m.rotation.z = this.r * .9; q.m.position.y = q.p[1] + 1.15 + Math.sin(this.r * 1.6) * .08; if ((!t?.escena || t.escena.abierta && !t.dicho && !t.cerca) && !t?.menu && this.jug.libre && Math.hypot(q.p[0] - p.x, q.p[2] - p.z) < 2 && Math.abs(q.p[1] - p.y) < 2) c = q; }
    if (c !== this.cerca) { this.cerca = c; this.ui.aviso(c ? 'Recordar' : ''); }
  }
}
