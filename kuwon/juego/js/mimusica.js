// Tu propia cancion dentro de KUWON. El archivo se queda en esta computadora: nunca se sube ni forma parte del juego.
const abre = () => new Promise((f, m) => { const q = indexedDB.open('kuwon-mimusica', 1); q.onupgradeneeded = () => q.result.createObjectStore('c'); q.onsuccess = () => f(q.result); q.onerror = () => m(q.error); });
const pide = async (modo, fn) => { const d = await abre(); return new Promise((f, m) => { const t = d.transaction('c', modo), r = fn(t.objectStore('c')); t.oncomplete = () => { d.close(); f(r.result); }; t.onerror = () => { d.close(); m(t.error); }; }); };
/** El segundo en que la cancion explota: donde los 8 s que siguen suenan mucho mas fuertes y brillantes que los 8 s de antes. (Las canciones muy comprimidas casi no cambian de volumen, pero si de brillo: entran guitarras y platillos.) */
export function explosion(b) {
  const d = b.getChannelData(0), n = Math.floor(b.sampleRate / 10), paso = Math.max(1, Math.round(b.sampleRate / 12000)), E = [], B = []; for (let i = paso * 2; i + n <= d.length; i += n) { let s = 0, h = 0; for (let k = 0; k < n; k += 3) { const x = d[i + k]; s += x * x; h += (x - 2 * d[i + k - paso] + d[i + k - 2 * paso]) ** 2; } E.push(Math.sqrt(s * 3 / n)); B.push(Math.sqrt(h * 3 / n)); }
  const acu = L => { const A = [0], top = [...L].sort((x, y) => x - y)[Math.floor(L.length * .98)] || 1; for (const e of L) A.push(A.at(-1) + Math.min(1, e / top)); return (i, j) => (A[j] - A[i]) / (j - i); }, m = acu(E), h = acu(B); let mejor = 0, v = -1; const ini = Math.min(80, Math.floor(E.length / 4)), salto = (f, i) => f(i, i + 80) - f(i - ini, i) + .35 * (f(i, i + 5) - f(i - 5, i));
  for (let i = Math.max(5, ini); i < E.length - 80; i++) { const q = salto(m, i) + salto(h, i) + (i > 360 && i < E.length - 600 ? .12 : 0); if (q > v) { v = q; mejor = i; } } return mejor / 10;
}
/** Los pulsos de la cancion (segundos). Mide golpes en graves y agudos, saca el compas y lo sigue aunque el baterista se mueva un poco. */
export function pulsos(b) {
  const d = b.getChannelData(0), r = b.sampleRate, H = Math.round(r / 100), n = Math.floor(d.length / H), fr = r / H, E = [new Float32Array(n), new Float32Array(n), new Float32Array(n)], a1 = 1 - Math.exp(-2 * Math.PI * 160 / r), a2 = 1 - Math.exp(-2 * Math.PI * 2500 / r); let g = 0, m = 0;
  for (let i = 0; i < n; i++) { let x = 0, y = 0, z = 0; for (let k = i * H, f = k + H; k < f; k++) { const s = d[k]; g += (s - g) * a1; m += (s - m) * a2; x += g * g; y += (m - g) * (m - g); z += (s - m) * (s - m); } E[0][i] = Math.log(1e-4 + Math.sqrt(x / H)); E[1][i] = Math.log(1e-4 + Math.sqrt(y / H)); E[2][i] = Math.log(1e-4 + Math.sqrt(z / H)); }
  const o = new Float32Array(n); for (let i = 2; i < n; i++) for (const [q, p] of [[E[0], 1], [E[1], .8], [E[2], 1]]) o[i] += p * Math.max(0, q[i] - Math.max(q[i - 1], q[i - 2]) * .5 - Math.min(q[i - 1], q[i - 2]) * .5);
  let me = 0, va = 0; for (const v of o) me += v / n; for (const v of o) va += (v - me) ** 2 / n; va = Math.sqrt(va) || 1; for (let i = 0; i < n; i++) o[i] = (o[i] - me) / va;
  const auto = l => { let s = 0; const e = Math.floor(l), u = l - e; for (let i = 0; i + e + 1 < n; i++) s += o[i] * (o[i + e] * (1 - u) + o[i + e + 1] * u); return s; }; let mejor = -1e9, P = 55; for (let l = fr * 60 / 160; l < fr * 60 / 78; l += .25) { const v = (auto(l) + .5 * auto(l * 2)) * Math.exp(-.5 * (Math.log2(60 * fr / l / 112) / .55) ** 2); if (v > mejor) { mejor = v; P = l; } }
  const C = new Float32Array(n), B = new Int32Array(n).fill(-1); for (let i = 0; i < n; i++) { let v = 0, j = -1; for (let k = Math.max(0, Math.floor(i - 1.5 * P)); k < i - .65 * P; k++) { const w = Math.log((i - k) / P), s = C[k] - 220 * w * w; if (s > v) { v = s; j = k; } } C[i] = o[i] + v; B[i] = j; }
  let i = n - 1, t = -1e9; for (let k = Math.max(0, Math.floor(n * .9 - 3 * P)); k < n * .9; k++) if (C[k] > t) { t = C[k]; i = k; } const L = []; while (i >= 0) { L.unshift((i + .5) * H / r); i = B[i]; } const p = P * H / r; while (L[0] > p * .9) L.unshift(L[0] - p); return L;
}
/** Las canciones que ya vienen en la copia privada de Miguel. Si la carpeta no existe, suena la musica de KUWON. */
const FIJAS = fetch('canciones/lista.json').then(r => r.ok ? r.json() : {}).catch(() => ({}));
export class MiMusica {
  constructor(son, clave = 'uno') { this.clave = clave; this.fija = FIJAS.then(f => { this.de = f[clave]; return this.de; }); this.son = son; this.nombre = ''; this.boom = 0; this.listo = this.#lee(); }
  async #lee() { try { const q = await pide('readonly', s => s.get(this.clave)); if (q) { this.archivo = q.archivo; this.nombre = q.nombre; this.boom = q.boom; this.golpes = q.golpes; } } catch { /* navegador sin almacen: la cancion dura mientras la pagina siga abierta */ } }
  async #guarda() { try { await pide('readwrite', s => s.put({ archivo: this.archivo, nombre: this.nombre, boom: this.boom, golpes: this.golpes }, this.clave)); return true; } catch { return false; } }
  get hay() { return !!(this.archivo || this.de); }
  async elige(f) { this.son.iniciar(); const ab = await f.arrayBuffer(); let b; try { b = await this.son.c.decodeAudioData(ab.slice(0)); } catch { throw new Error(/\.m4p$/i.test(f.name) ? 'Esa canción está protegida por Apple Music. Necesita ser una comprada.' : 'Este navegador no pudo leer ese archivo. Prueba con MP3 o M4A.'); } this.fin(); this.archivo = new Blob([ab], { type: f.type }); this.nombre = f.name.replace(/\.[^.]+$/, ''); this.buf = b; if (this.clave === 'uno') this.boom = explosion(b); else this.golpes = pulsos(b); return this.#guarda(); }
  /** Si la elegiste tu, manda la tuya. */
  get propia() { return !!this.archivo; }
  get titulo() { return this.archivo ? this.nombre : this.de?.nombre || ''; }
  ajusta(s) { this.boom = Math.max(0, Math.min(this.buf ? this.buf.duration - 5 : 1e4, s)); this.#guarda(); }
  async quita() { this.fin(); this.archivo = this.buf = null; this.nombre = ''; try { await pide('readwrite', s => s.delete(this.clave)); } catch { /* nada guardado */ } }
  async prepara() { await this.fija; await this.listo; if (!this.hay || !this.son.c) return false; if (!this.archivo) { if (this.usa !== this.de) try { this.buf = await this.son.c.decodeAudioData(await (await fetch(this.de.archivo)).arrayBuffer()); this.boom = this.de.boom; this.golpes = this.de.golpes; this.usa = this.de; } catch (e) { console.warn('cancion', e); return false; } return true; } if (this.usa) { this.usa = null; this.buf = null; } if (!this.buf) try { this.buf = await this.son.c.decodeAudioData(await this.archivo.arrayBuffer()); } catch { return false; } return true; }
  /** Suena desde el segundo s (si es negativo, espera). */
  toca(s, vol = 1, entra = .05) { this.fin(.1); this.nv = null; const c = this.son.c, t = c.currentTime, q = this.src = c.createBufferSource(), g = this.g = c.createGain(); q.buffer = this.buf; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.max(0, -s) + entra); q.connect(g); g.connect(this.son.bM); q.start(t + Math.max(0, -s), Math.max(0, s)); this.t0 = t - s; }
  /** Volumen al que va llegando, para que lo fuerte se sienta fuerte. */
  nivel(v, s) { if (this.src && this.nv !== v) { this.nv = v; this.g.gain.cancelScheduledValues(0); this.g.gain.setTargetAtTime(v, this.son.c.currentTime, s); } }
  get seg() { return this.src ? this.son.c.currentTime - this.t0 : 0; }
  /** Libera la memoria de una cancion que ya no se necesita. */
  olvida() { if (!this.src) { this.buf = null; this.usa = null; } }
  fin(s = .08) { if (!this.src) return; const q = this.src, t = this.son.c.currentTime; this.src = null; this.g.gain.cancelScheduledValues(t); this.g.gain.setTargetAtTime(0, t, s); q.stop(t + s * 6); }
  /** El radio: suena mientras manejas. */
  async radio(v) { if (v === !!this.rad) return; this.rad = v; const m = this.son.mus?.g.gain, t = this.son.c?.currentTime; if (!this.archivo && this.de?.radio) { if (!this.son.c) return; if (!this.cinta) { const a = this.cinta = new Audio(this.de.radio), g = this.gR = this.son.c.createGain(); a.loop = true; g.gain.value = 0; this.son.c.createMediaElementSource(a).connect(g); g.connect(this.son.bM); } this.gR.gain.setTargetAtTime(v ? .7 : 0, t, .3); m?.setTargetAtTime(v ? 0 : 1, v ? t : t + .5, .5); if (v) this.cinta.play().catch(() => {}); else setTimeout(() => { if (!this.rad) this.cinta.pause(); }, 1500); return; } if (v) { if (!await this.prepara() || !this.rad) return; m?.setTargetAtTime(0, t, .3); this.toca(this.quedo || 0, .7, .8); this.src.onended = () => { this.quedo = 0; }; } else if (this.src) { this.quedo = this.seg % this.buf.duration; this.fin(.3); m?.setTargetAtTime(1, t + .5, .6); } }
}
const mmss = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
/** Botones de la pausa. */
export function panel(mi, $0, x = '', donde = 'la cinemática del escape y cuando manejas') {
  const $ = q => $0(q + x), nada = {}, f = $('#miArchivo'), p = $('#miTexto'), a = $('#miAjuste'), r = $('#miSeg') || nada; let corre = 0;
  const pinta = m => { p.textContent = m || (mi.hay ? `«${mi.titulo}» suena en ${donde}.` : 'Pon una canción tuya en el juego. El archivo no se sube: se queda en tu computadora.'); a.hidden = !mi.propia; $('#miTexto2').textContent = m || (mi.hay ? `Con «${mi.titulo}»` : 'Con la música de KUWON'); $('#miElige2').textContent = mi.hay ? 'Cambiar canción' : 'Usar mi canción'; $('#miElige').textContent = (mi.hay ? 'Cambiar canción de ' : 'Mi canción para ') + (x ? '«La caminata»' : '«El escape»'); if (mi.propia && r !== nada) { r.max = Math.floor(mi.buf?.duration || Math.max(420, mi.boom + 60)); r.value = mi.boom; $('#miVe').textContent = mmss(mi.boom); } };
  $('#miElige').onclick = $('#miElige2').onclick = () => f.click(); f.onchange = async () => { const q = f.files[0]; f.value = ''; if (!q) return; pinta('Escuchando tu canción…'); try { const g = await mi.elige(q); pinta(g ? '' : `«${mi.nombre}» está lista, pero este navegador no la va a recordar: elígela otra vez cuando vuelvas.`); } catch (e) { pinta(e.message); } };
  r.oninput = () => { mi.ajusta(+r.value); $('#miVe').textContent = mmss(mi.boom); };
  $('#miOye').onclick = async () => { const c = mi.son.c; if (!c || !await mi.prepara()) return; await c.resume(); mi.son.mus?.g.gain.setTargetAtTime(0, c.currentTime, .05); mi.toca(x ? 0 : mi.boom - 4); clearTimeout(corre); corre = setTimeout(() => { mi.fin(.2); mi.son.mus?.g.gain.setTargetAtTime(1, c.currentTime + .5, .4); setTimeout(() => { if (document.body.classList.contains('pausa')) c.suspend(); }, 900); }, 9000); };
  $('#miQuita').onclick = async () => { await mi.quita(); pinta(); }; Promise.all([mi.listo, mi.fija]).then(() => pinta()); return pinta;
}
