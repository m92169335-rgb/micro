// La lap y el celular se hablan por la sala del enlace (room). Tiene la misma forma que un WebSocket, para que el control y el juego sirvan igual en KUWON.exe.
// Todo viaja como estado absoluto: si se pierde un envio, el siguiente lo repone y ningun boton se pierde.
export class Canal {
  constructor(room, rol) {
    this.room = room; this.rol = rol; this.readyState = 0; this.yo = { rol, t0: Date.now(), n: 0, q: [], cx: 0, cy: 0 }; this.par = null; this.tic = 0; const falla = () => this.#fin();
    this.b = room.onConnection(c => { if (c && !this.readyState) { this.readyState = 1; this.#pon({}); this.onopen?.(); this.#ve(); if (rol === 'cel' && !this.par) this.espera = setTimeout(() => { if (!this.par) this.#di({ t: 'sinjuego' }); }, 2500); } }, falla);
    this.a = room.onPeers(() => this.#ve(), falla);
  }
  #pon(o) { this.room.presence(Object.assign(this.yo, o)).catch(() => {}); }
  #di(o) { this.onmessage?.({ data: JSON.stringify(o) }); }
  #fin() { if (this.readyState === 3) return; this.readyState = 3; clearTimeout(this.espera); this.onclose?.(); }
  send(s) {
    const d = JSON.parse(s), y = this.yo; if (d.t === 'j') this.#pon({ j: [d.x, d.y, ++this.tic] }); else if (d.t === 'v') this.#pon({ v: [d.x, d.y, ++this.tic] }); else if (d.t === 'c') this.#pon({ cx: y.cx + d.x, cy: y.cy + d.y }); else if (d.t === 'e') this.#pon({ e: d }); else this.#pon({ n: y.n + 1, q: [...y.q, [y.n + 1, d]].slice(-8) });
  }
  // solo cuentan mis propios aparatos: la misma cuenta abierta en otra pantalla
  #ve() {
    if (this.readyState !== 1) return; const busca = this.rol === 'cel' ? 'juego' : 'cel'; let p = null; for (const q of this.room.peers()) if (q.isMe && !q.sameTab && q.presence.rol === busca && (!p || (+q.presence.t0 || 0) > (+p.presence.t0 || 0))) p = q;
    if (!p) { if (this.par && !this.adios) this.adios = setTimeout(() => { this.adios = null; this.par = null; this.#di(this.rol === 'cel' ? { t: 'sinjuego' } : { t: 'cel', v: false }); }, 2500); return; }
    clearTimeout(this.adios); this.adios = null; const a = this.v, b = p.presence, nuevo = this.par !== p.peer; if (b === a && !nuevo) return; this.v = b; if (nuevo) { this.par = p.peer; this.n = +b.n || 0; if (this.rol === 'juego') this.#di({ t: 'cel', v: true }); if (b.e) this.#di(b.e); return; }
    if (b.e && b.e !== a.e && JSON.stringify(b.e) !== JSON.stringify(a.e)) this.#di(b.e); if (Array.isArray(b.j) && b.j[2] !== a.j?.[2]) this.#di({ t: 'j', x: b.j[0], y: b.j[1] }); if (Array.isArray(b.v) && b.v[2] !== a.v?.[2]) this.#di({ t: 'v', x: b.v[0], y: b.v[1] }); const x = b.cx - a.cx, y = b.cy - a.cy; if (x || y) this.#di({ t: 'c', x, y });
    if (Array.isArray(b.q)) for (const [n, d] of b.q) if (n > this.n) { this.n = n; this.#di(d); }
  }
}
/** La sala del enlace, o null si esta pagina no la tiene. */
export const sala = async () => { try { return await globalThis.claude?.use('room') || null; } catch { return null; } };
