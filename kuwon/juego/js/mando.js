// El celular como control: por la sala del enlace, o por el Wi-Fi de casa si es KUWON.exe.
import { NOMBRES } from './lugares.js';
import { Canal, sala } from './canal.js';
import { QR } from './qr.js';
const PC = location.host === '127.0.0.1:28976';
const $ = s => document.querySelector(s);
export class Mando {
  /** al: { jug, orden(nombre), ir(id), haySeguir(), son } */
  constructor(al) {
    this.al = al; this.t = 0; this.con = false; this.ult = ''; if (PC) this.#listo(); else sala().then(s => { if (s) { this.sala = s; this.#listo(); } });
  }
  #listo() {
    for (const b of document.querySelectorAll('.celular')) { b.hidden = false; b.onclick = () => this.mostrar(); } $('#cerrarCel').onclick = () => document.body.classList.remove('cel'); this.#une(); setInterval(() => this.#dice(), 120);
  }
  #une() { const w = this.ws = this.sala ? new Canal(this.sala, 'juego') : new WebSocket(`ws://${location.host}/juego`); w.onopen = () => { this.ult = ''; }; w.onmessage = m => this.#oye(JSON.parse(m.data)); w.onclose = () => { this.#para(); if (this.con) { this.con = false; this.al.aviso(false); } if (!this.sala) setTimeout(() => this.#une(), 1200); }; }
  #manda(o) { if (this.ws?.readyState === 1) this.ws.send(JSON.stringify(o)); }
  #para() { const j = this.al.jug; j.palo = null; this.ojo = null; if (this.apunta) { j.apunta = false; this.apunta = false; } }
  async mostrar() {
    document.body.classList.add('cel'); $('#qrTexto').textContent = 'Preparando el código…'; $('#qr').replaceChildren(); $('#qrUrl').textContent = ''; try { const d = this.sala ? { qr: QR } : await (await fetch('/api/celular', { method: 'POST' })).json(); if (d.error) { $('#qrTexto').textContent = d.error; return; }
      const n = d.qr.length, c = document.createElement('canvas'); c.width = c.height = n * 8; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, n * 8, n * 8); x.fillStyle = '#000'; d.qr.forEach((f, i) => f.forEach((v, j) => { if (v) x.fillRect(j * 8, i * 8, 8, 8); })); $('#qr').append(c); $('#qrTexto').textContent = this.sala ? 'Escanéalo con la cámara de tu celular, o abre ahí el mismo enlace.' : 'Escanéalo con la cámara de tu celular. Los dos deben estar en el mismo Wi-Fi.'; $('#qrUrl').textContent = this.sala ? 'Entra con tu misma cuenta de Claude.' : 'Si Windows pregunta, elige Permitir.'; } catch { $('#qrTexto').textContent = 'No se pudo preparar el código. Cierra KUWON y ábrelo otra vez.'; }
  }
  #pantalla() { const c = document.body.classList; return c.contains('fin') ? 'fin' : c.contains('viaje') ? 'viaje' : c.contains('mapa') ? 'mapa' : c.contains('pausa') ? 'pausa' : c.contains('jugando') ? 'juego' : c.contains('listo') ? 'inicio' : 'carga'; }
  #dice() {
    const j = this.al.jug; if (j.palo && performance.now() - this.visto > (this.sala ? 1300 : 700)) this.#para(); if (!this.con) return; const p = this.#pantalla(), e = { t: 'e', p, agua: Math.round(j.agua * 50) / 50, aviso: this.al.trama()?.menu ? 'Elegir' : $('#aviso').classList.contains('ver') ? $('#aviso span').textContent : j.vehiculo?.act ? 'Bajarte' : '', agachado: j.agachado, mal: j.agua < .15 || j.vida < .35 ? 1 : 0, v: j.vehiculo?.act ? (j.vehiculo.act.T.vuela ? 2 : 1) : 0, seguir: this.al.haySeguir() }; if (p === 'mapa') e.historia = !$('#volver').hidden; if (p === 'mapa') e.mundos = Object.entries(NOMBRES).filter(([id]) => this.al.abierto(id)).map(([id, n]) => [id, n.nombre]); if (p === 'carga') e.titulo = 'Cargando…'; const s = JSON.stringify(e); if (s !== this.ult) { this.ult = s; this.#manda(e); }
  }
  /** La palanca derecha mueve la vista: suave cerca del centro, rapida hasta el fondo. Se lee cada cuadro para que no brinque aunque el Wi-Fi se retrase. */
  leer(dt) {
    const j = this.al.jug, k = 1 - Math.exp(-dt * 20);
    if (this.ojo && performance.now() - this.ojo.t > 650) this.ojo = null;
    const x = this.ojo?.x || 0, y = this.ojo?.y || 0, fuerza = Math.hypot(x, y) ** .7;
    this.vx = (this.vx || 0) + (x * fuerza - (this.vx || 0)) * k;
    this.vy = (this.vy || 0) + (y * fuerza - (this.vy || 0)) * k;
    if (Math.abs(this.vx) + Math.abs(this.vy) < .002) { this.vx = this.vy = 0; return; }
    if (j.libre && this.#pantalla() === 'juego') j.mover(this.vx * 1250 * dt, this.vy * 800 * dt);
  }
  /** El golpe se siente en la mano. */
  golpe(ms) { if (this.con) this.#manda({ t: 'golpe', v: ms }); }
  #oye(d) {
    const j = this.al.jug, juega = this.#pantalla() === 'juego'; this.visto = performance.now();
    if (d.t === 'otro') { this.ws.onclose = null; this.con = false; this.#para(); }
    else if (d.t === 'cel') { this.con = d.v; this.ult = ''; if (d.v) document.body.classList.remove('cel'); else { this.#para(); if (juega) this.al.orden('pausa'); } this.al.aviso(d.v); }
    else if (d.t === 'j') { j.paloMenu = juega ? +d.x || 0 : 0; j.palo = juega && (d.x || d.y) ? { x: Math.max(-1, Math.min(1, +d.x || 0)), z: Math.max(-1, Math.min(1, +d.y || 0)) } : null; }
    else if (d.t === 'v') { this.ojo = juega && (d.x || d.y) ? { x: Math.max(-1, Math.min(1, +d.x || 0)), y: Math.max(-1, Math.min(1, +d.y || 0)), t: performance.now() } : null; }
    else if (d.t === 'c') { if (juega && j.libre) j.mover((+d.x || 0) * 2.6, (+d.y || 0) * 2.6); }
    else if (d.t === 'a') { this.apunta = j.apunta = juega && j.libre && !!d.v; }
    else if (d.t === 'b') { if (!juega) return; if (this.al.trama()?.menu) { if (d.v === 'usar' || d.v === 'punetazo') this.al.trama().usar(); return; } if (j.al.cine) { if (d.v === 'saltar') this.al.orden('saltar'); else j.golpe(d.v); return; } if (!j.libre) { this.al.orden('saltar'); return; } if (d.v === 'usar') j.al.usar?.(); else if (d.v === 'hilo') this.al.orden('hilo'); else if (d.v === 'agachar') j.agachar(); else if (d.v === 'saltar') j.saltar(); else if (d.v === 'rodar') j.rodar(); else if (d.v === 'punetazo' || d.v === 'patada') j.golpe(d.v); }
    else if (d.t === 'm') this.al.orden(d.v); else if (d.t === 'ir' && NOMBRES[d.v] && ['mapa', 'fin'].includes(this.#pantalla())) this.al.ir(d.v);
  }
}
