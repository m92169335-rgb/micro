// Teclado, raton y control de Xbox o PlayStation. Traduce botones a acciones del jugador; las teclas se pueden cambiar.
export const TECLAS = { saltar: 'Space', rodar: 'KeyQ', patada: 'KeyF', agachar: 'KeyC', usar: 'KeyE', bloquear: 'KeyR', lanzar: 'KeyG', reparar: 'KeyT', gesto: 'KeyV', manos: 'Digit1', cuchilla: 'Digit2', pistola: 'Digit3', diario: 'KeyJ', foto: 'KeyB', hilo: 'KeyX' };
export const NOMBRE_ACCION = { saltar: 'Saltar o trepar', rodar: 'Rodar', patada: 'Patada', agachar: 'Agacharte o deslizarte', usar: 'Tocar y hablar', bloquear: 'Cubrirte', lanzar: 'Lanzar o soltar', reparar: 'Reparar tu cuerpo', gesto: 'Saludar', manos: 'Usar las manos', cuchilla: 'Usar la cuchilla', pistola: 'Usar la pistola', diario: 'Diario', foto: 'Tomar una foto', hilo: 'Seguir el agua' };
export const nombreTecla = c => c === 'Space' ? 'Espacio' : c.replace(/^Key|^Digit/, '').replace('Arrow', 'Flecha ').replace('ShiftLeft', 'Shift');
// boton del control -> accion
const PAD = { 0: 'saltar', 1: 'rodar', 2: 'golpe', 3: 'usar', 4: 'bloquear', 5: 'patada', 9: 'pausa', 8: 'mapa', 10: 'correr', 11: 'agachar', 12: 'hilo', 13: 'reparar', 14: 'armaAnt', 15: 'armaSig' }, ZM = .16;
export class Entrada {
  /** al: { orden(nombre), menu() -> trama con menu o null } */
  constructor(jug, lienzo, al, propias = {}) {
    this.j = jug; this.al = al; this.map = { ...TECLAS, ...propias }; this.pad = {}; const j = jug;
    addEventListener('keydown', e => { if (e.repeat || this.cambia) return; j.tecla[e.code] = true; if (!j.libre) return; if (['Space', 'Tab'].includes(e.code)) e.preventDefault(); const a = this.de(e.code); if (a) this.haz(a, true); });
    addEventListener('keyup', e => { j.tecla[e.code] = false; const a = this.de(e.code); if (a) this.haz(a, false); }); addEventListener('blur', () => { j.tecla = {}; j.bloquea = false; });
    lienzo.addEventListener('mousedown', e => { if (!j.libre) return; if (e.button === 0) j.golpe('punetazo'); if (e.button === 2) j.apunta = true; }); addEventListener('mouseup', e => { if (e.button === 2) j.apunta = false; }); lienzo.addEventListener('contextmenu', e => e.preventDefault());
    addEventListener('mousemove', e => { if (!j.libre || !(document.pointerLockElement || j.arrastra || (e.buttons & 1))) return; j.mover(e.movementX, e.movementY); });
    addEventListener('wheel', e => { if (j.libre) j.dist = Math.min(5.5, Math.max(1.7, j.dist + e.deltaY * .0025)); }, { passive: true });
  }
  de(c) { for (const a in this.map) if (this.map[a] === c) return a; return null; }
  /** Pone una tecla nueva; si otra accion la usaba, se intercambian. */
  asigna(a, c) { const o = this.de(c); if (o) this.map[o] = this.map[a]; this.map[a] = c; return this.map; }
  haz(a, v) {
    const j = this.j; if (a === 'bloquear') { j.cubrirse(v); return; } if (v && j.al.cine && (a === 'golpe' || a === 'patada')) { j.golpe(a); return; } if (!v || !j.libre) return;
    if (a === 'saltar') j.saltar(); else if (a === 'rodar') j.rodar(); else if (a === 'golpe') j.golpe('punetazo'); else if (a === 'patada') j.golpe('patada'); else if (a === 'agachar') j.agachar(); else if (a === 'usar') j.al.usar?.(); else if (a === 'lanzar') j.lanzar(); else if (a === 'reparar') j.reparar(); else if (a === 'gesto') j.gesto(); else if (['manos', 'cuchilla', 'pistola'].includes(a)) j.empunar(a); else if (a === 'armaSig' || a === 'armaAnt') j.siguienteArma(a === 'armaSig' ? 1 : -1); else this.al.orden(a);
  }
  /** El control se lee cada cuadro. */
  leer(dt) {
    const g = [...(navigator.getGamepads?.() || [])].find(q => q?.connected && q.mapping === 'standard'), j = this.j; if (!g) { if (this.hay) { this.hay = false; j.palo = null; } return; }
    const z = v => Math.abs(v) < ZM ? 0 : (v - Math.sign(v) * ZM) / (1 - ZM), x = z(g.axes[0]), y = z(g.axes[1]), cx = z(g.axes[2]), cy = z(g.axes[3]); if (x || y || cx || cy || g.buttons.some(b => b.pressed)) this.hay = true; if (!this.hay) return;
    const n = Math.max(1, Math.hypot(x, y)); if (x || y) { j.palo = { x: x / n, z: -y / n }; this.mio = true; } else if (this.mio) { j.palo = null; this.mio = false; } j.paloMenu = x || (g.buttons[15]?.pressed ? 1 : 0) - (g.buttons[14]?.pressed ? 1 : 0); if (j.libre && (cx || cy)) j.mover(cx * Math.abs(cx) * 1500 * dt, cy * Math.abs(cy) * 1000 * dt);
    const ap = g.buttons[6]?.value > .35; if (ap !== this.ap) { this.ap = ap; j.apunta = ap && j.libre; } const ti = g.buttons[7]?.value > .5; if (ti && !this.ti && j.libre) j.golpe('punetazo'); this.ti = ti; j.correPad = !!g.buttons[10]?.pressed;
    for (const b in PAD) { const v = !!g.buttons[b]?.pressed; if (v === !!this.pad[b]) continue; this.pad[b] = v; const a = PAD[b]; if (v && this.al.pantalla?.(a)) continue; if (['pausa', 'mapa'].includes(a)) { if (v) this.al.orden(a); } else this.haz(a, v); }
  }
  vibra(ms, f = .6) { if (this.hay) for (const g of navigator.getGamepads()) g?.vibrationActuator?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: f, weakMagnitude: f * .6 }).catch(() => {}); }
}
