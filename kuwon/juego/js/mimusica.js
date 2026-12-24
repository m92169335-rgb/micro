// Tu propia cancion dentro de KUWON. El archivo se queda en esta computadora: nunca se sube ni forma parte del juego.
const abre = () => new Promise((f, m) => { const q = indexedDB.open('kuwon-mimusica', 1); q.onupgradeneeded = () => q.result.createObjectStore('c'); q.onsuccess = () => f(q.result); q.onerror = () => m(q.error); });
const pide = async (modo, fn) => { const d = await abre(); return new Promise((f, m) => { const t = d.transaction('c', modo), r = fn(t.objectStore('c')); t.oncomplete = () => { d.close(); f(r.result); }; t.onerror = () => { d.close(); m(t.error); }; }); };
/** El segundo en que la cancion explota: donde los 8 s que siguen suenan mucho mas fuertes y brillantes que los 8 s de antes. (Las canciones muy comprimidas casi no cambian de volumen, pero si de brillo: entran guitarras y platillos.) */
export function explosion(b) {
  const d = b.getChannelData(0), n = Math.floor(b.sampleRate / 10), paso = Math.max(1, Math.round(b.sampleRate / 12000)), E = [], B = []; for (let i = paso * 2; i + n <= d.length; i += n) { let s = 0, h = 0; for (let k = 0; k < n; k += 3) { const x = d[i + k]; s += x * x; h += (x - 2 * d[i + k - paso] + d[i + k - 2 * paso]) ** 2; } E.push(Math.sqrt(s * 3 / n)); B.push(Math.sqrt(h * 3 / n)); }
  const acu = L => { const A = [0], top = [...L].sort((x, y) => x - y)[Math.floor(L.length * .98)] || 1; for (const e of L) A.push(A.at(-1) + Math.min(1, e / top)); return (i, j) => (A[j] - A[i]) / (j - i); }, m = acu(E), h = acu(B); let mejor = 0, v = -1; const ini = Math.min(80, Math.floor(E.length / 4)), salto = (f, i) => f(i, i + 80) - f(i - ini, i) + .35 * (f(i, i + 5) - f(i - 5, i));
  for (let i = Math.max(5, ini); i < E.length - 80; i++) { const q = salto(m, i) + salto(h, i) + (i > 360 && i < E.length - 600 ? .12 : 0); if (q > v) { v = q; mejor = i; } } return mejor / 10;
}
export class MiMusica {
  constructor(son) { this.son = son; this.nombre = ''; this.boom = 0; this.listo = this.#lee(); }
  async #lee() { try { const q = await pide('readonly', s => s.get('uno')); if (q) { this.archivo = q.archivo; this.nombre = q.nombre; this.boom = q.boom; } } catch { /* navegador sin almacen: la cancion dura mientras la pagina siga abierta */ } }
  async #guarda() { try { await pide('readwrite', s => s.put({ archivo: this.archivo, nombre: this.nombre, boom: this.boom }, 'uno')); return true; } catch { return false; } }
  get hay() { return !!this.archivo; }
  async elige(f) { this.son.iniciar(); const ab = await f.arrayBuffer(); let b; try { b = await this.son.c.decodeAudioData(ab.slice(0)); } catch { throw new Error(/\.m4p$/i.test(f.name) ? 'Esa canción está protegida por Apple Music. Necesita ser una comprada.' : 'Este navegador no pudo leer ese archivo. Prueba con MP3 o M4A.'); } this.fin(); this.archivo = new Blob([ab], { type: f.type }); this.nombre = f.name.replace(/\.[^.]+$/, ''); this.buf = b; this.boom = explosion(b); return this.#guarda(); }
  ajusta(s) { this.boom = Math.max(0, Math.min(this.buf ? this.buf.duration - 5 : 1e4, s)); this.#guarda(); }
  async quita() { this.fin(); this.archivo = this.buf = null; this.nombre = ''; try { await pide('readwrite', s => s.delete('uno')); } catch { /* nada guardado */ } }
  async prepara() { if (!this.archivo || !this.son.c) return false; if (!this.buf) try { this.buf = await this.son.c.decodeAudioData(await this.archivo.arrayBuffer()); } catch { return false; } return true; }
  /** Suena desde el segundo s (si es negativo, espera). */
  toca(s, vol = 1, entra = .05) { this.fin(.1); const c = this.son.c, t = c.currentTime, q = this.src = c.createBufferSource(), g = this.g = c.createGain(); q.buffer = this.buf; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.max(0, -s) + entra); q.connect(g); g.connect(this.son.bM); q.start(t + Math.max(0, -s), Math.max(0, s)); this.t0 = t - s; }
  get seg() { return this.src ? this.son.c.currentTime - this.t0 : 0; }
  fin(s = .08) { if (!this.src) return; const q = this.src, t = this.son.c.currentTime; this.src = null; this.g.gain.cancelScheduledValues(t); this.g.gain.setTargetAtTime(0, t, s); q.stop(t + s * 6); }
  /** El radio: suena mientras manejas. */
  async radio(v) { if (v === !!this.rad) return; this.rad = v; const m = this.son.mus?.g.gain, t = this.son.c?.currentTime; if (v) { if (!await this.prepara() || !this.rad) return; m?.setTargetAtTime(0, t, .3); this.toca(this.quedo || 0, .7, .8); this.src.onended = () => { this.quedo = 0; }; } else if (this.src) { this.quedo = this.seg % this.buf.duration; this.fin(.3); m?.setTargetAtTime(1, t + .5, .6); } }
}
const mmss = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
/** Botones de la pausa. */
export function panel(mi, $) {
  const f = $('#miArchivo'), p = $('#miTexto'), a = $('#miAjuste'), r = $('#miSeg'); let corre = 0;
  const pinta = m => { p.textContent = m || (mi.hay ? `«${mi.nombre}» suena en la cinemática del escape y cuando manejas. Se queda en tu computadora.` : 'Pon una canción tuya en el juego. El archivo no se sube: se queda en tu computadora.'); a.hidden = !mi.hay; $('#miTexto2').textContent = m || (mi.hay ? `«${mi.nombre}» lista: suena en la cinemática y cuando manejas.` : ''); $('#miElige2').textContent = mi.hay ? 'Cambiar mi música' : 'Usar mi música'; $('#miElige').textContent = mi.hay ? 'Cambiar canción' : 'Usar mi música'; if (mi.hay) { r.max = Math.floor(mi.buf?.duration || Math.max(420, mi.boom + 60)); r.value = mi.boom; $('#miVe').textContent = mmss(mi.boom); } };
  $('#miElige').onclick = $('#miElige2').onclick = () => f.click(); f.onchange = async () => { const q = f.files[0]; f.value = ''; if (!q) return; pinta('Escuchando tu canción…'); try { const g = await mi.elige(q); pinta(g ? '' : `«${mi.nombre}» está lista, pero este navegador no la va a recordar: elígela otra vez cuando vuelvas.`); } catch (e) { pinta(e.message); } };
  r.oninput = () => { mi.ajusta(+r.value); $('#miVe').textContent = mmss(mi.boom); };
  $('#miOye').onclick = async () => { const c = mi.son.c; if (!c || !await mi.prepara()) return; await c.resume(); mi.son.mus?.g.gain.setTargetAtTime(0, c.currentTime, .05); mi.toca(mi.boom - 4); clearTimeout(corre); corre = setTimeout(() => { mi.fin(.2); mi.son.mus?.g.gain.setTargetAtTime(1, c.currentTime + .5, .4); setTimeout(() => { if (document.body.classList.contains('pausa')) c.suspend(); }, 900); }, 9000); };
  $('#miQuita').onclick = async () => { await mi.quita(); pinta(); }; mi.listo.then(() => pinta()); return pinta;
}
