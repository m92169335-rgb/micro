// Teclado, control de Xbox y teléfono producen las mismas acciones: mover, mirar, disparar, contexto y pausa.
const dz = (x, y, d = .16) => { const l = Math.hypot(x, y); if (l < d) return [0, 0]; const k = Math.min(1, (l - d) / (1 - d)) / l; return [x * k, y * k]; };
const curve = ([x, y]) => { const l = Math.hypot(x, y), k = l ? l ** .7 : 0; return [x * k, y * k]; };      // fino al centro, rápido al borde
export class Input {
  constructor() {
    this.keys = new Set(); this.mouse = [0, 0]; this.queue = { fire: 0, context: 0, pause: 0 }; this.held = {}; this.dedo = { move: [0, 0], look: [0, 0] }; this.arr = 0; this.source = 'keyboard';
    this.phone = { move: [0, 0], look: [0, 0] }; this.pad = {}; this.waiting = []; this.samples = []; this.cfg = { sens: 1, inv: false };
    addEventListener('keydown', e => { if (e.repeat) return; this.keys.add(e.code); this.source = 'keyboard'; if (e.code === 'KeyE' || e.code === 'Enter') this.press('context'); if (e.code === 'KeyR') this.press('recarga'); if (e.code === 'Space') { this.press('fire'); this.held.k = 1; } if (e.code === 'ArrowUp') this.press('arriba'); if (e.code === 'ArrowDown') this.press('abajo'); const n = +e.key; if (n > 0 && n < 6) this.press('n' + n); if (e.code === 'Escape' || e.code === 'KeyP') this.press('pause'); });
    addEventListener('keyup', e => { this.keys.delete(e.code); if (e.code === 'Space') this.held.k = 0; }); addEventListener('mouseup', () => { this.held.m = 0; }); addEventListener('blur', () => { this.keys.clear(); this.held = {}; });
    let locked = 0; document.addEventListener('pointerlockchange', () => { locked = performance.now(); });
    addEventListener('mousemove', e => { if ((document.pointerLockElement || this.arrastra) && performance.now() - locked > 150) { this.mouse[0] += e.movementX; this.mouse[1] += e.movementY; if (Math.abs(e.movementX) + Math.abs(e.movementY) > 3) this.source = 'keyboard'; } });
    addEventListener('mousedown', e => { if (e.button === 0 && (document.pointerLockElement || this.sinCandado?.(e))) { this.press('fire'); this.held.m = 1; } });
  }
  press(b) { this.queue[b] = (this.queue[b] || 0) + 1; }                       // se cuentan: un toque más corto que un cuadro no se pierde
  take(b) { if (!this.queue[b]) return false; this.queue[b]--; return true; }
  clear() { this.queue = { fire: 0, context: 0, pause: 0 }; this.mouse = [0, 0]; }
  sticks(m) { this.phone.move = m.move; this.phone.look = m.look; this.source = 'phone'; if (m.moved && m.at) this.waiting.push(m.at); }
  button(m) { this.source = 'phone'; this.held['t' + m.button] = m.down; if (m.down) this.press(m.button); if (m.at) this.waiting.push(m.at); }
  release() { this.phone.move = [0, 0]; this.phone.look = [0, 0]; this.dedo.move = [0, 0]; this.dedo.look = [0, 0]; this.held = {}; }
  get apretado() { const h = this.held; return !!(h.k || h.m || h.tfire || h.d || h.tel || this.pad.b?.fire); }
  gamepad() {
    const g = [...navigator.getGamepads()].find(p => p && p.connected && p.mapping === 'standard'); if (!g) { this.pad = {}; return; }
    const was = this.pad.b || {}, b = { fire: g.buttons[7].value > .4, context: g.buttons[2].pressed || g.buttons[0].pressed, pause: g.buttons[9].pressed, up: g.buttons[12].pressed || g.axes[1] < -.6, down: g.buttons[13].pressed || g.axes[1] > .6, ok: g.buttons[0].pressed, recarga: g.buttons[3].pressed, arriba: g.buttons[12].pressed || g.axes[1] < -.6, abajo: g.buttons[13].pressed || g.axes[1] > .6 };
    this.pad = { b, move: dz(g.axes[0], g.axes[1]), look: dz(g.axes[2], g.axes[3]), edge: {} };
    for (const k in b) if (b[k] && !was[k]) { this.pad.edge[k] = true; this.source = 'xbox'; if (['fire', 'context', 'pause', 'recarga', 'arriba', 'abajo'].includes(k)) this.press(k); }
    if (this.pad.move[0] || this.pad.move[1] || this.pad.look[0] || this.pad.look[1]) this.source = 'xbox';
  }
  // Se llama una vez por cuadro, justo antes de mover al personaje.
  frame(dt) {
    this.gamepad(); const k = c => this.keys.has(c) ? 1 : 0;
    let m = [k('KeyD') + k('ArrowRight') - k('KeyA') - k('ArrowLeft'), k('KeyS') + k('ArrowDown') - k('KeyW') - k('ArrowUp')];
    const p = this.pad.move || [0, 0], c = this.pad.look || [0, 0], f = this.phone; m = [m[0] + p[0] + f.move[0] + this.dedo.move[0], m[1] + p[1] + f.move[1] + this.dedo.move[1]]; if (m[1] < -.6 && this.arr > -1) { this.arr = -1; if (f.move[1]) this.press('arriba'); } else if (m[1] > .6 && this.arr < 1) { this.arr = 1; if (f.move[1]) this.press('abajo'); } else if (Math.abs(m[1]) < .3) this.arr = 0; const l = Math.hypot(...m); if (l > 1) m = [m[0] / l, m[1] / l];
    const a = curve(c), b = curve(f.look), s = this.cfg.sens, inv = this.cfg.inv ? -1 : 1;
    const look = [((a[0] + b[0]) * 2.7 * dt + this.mouse[0] * .0021 + this.dedo.look[0]) * s, ((a[1] + b[1]) * 1.75 * dt + this.mouse[1] * .0021 + this.dedo.look[1]) * s * inv]; this.mouse = [0, 0]; this.dedo.look = [0, 0];
    if (this.waiting.length) { const t = Date.now(); for (const at of this.waiting) { const d = t - at; if (d > -5 && d < 2000) this.samples.push(Math.max(0, d)); } this.waiting = []; if (this.samples.length > 600) this.samples.splice(0, this.samples.length - 600); }
    return { move: m, look };
  }
  latency() { const s = [...this.samples].sort((a, b) => a - b); return s.length < 20 ? null : { mediana: Math.round(s[s.length >> 1]), p95: Math.round(s[Math.floor(s.length * .95)]), peor: Math.round(s.at(-1)), muestras: s.length }; }
}
