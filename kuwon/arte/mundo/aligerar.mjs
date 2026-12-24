// Version de lejos de cada edificio: la misma silueta y los mismos materiales con muy pocos triangulos.
// Las ventanas las pinta el juego segun la posicion, asi que a lo lejos se ve igual. Solo guarda indices: reusa los puntos del modelo.
// uso: MESHOPT=carpeta/node_modules node aligerar.mjs carpeta_mundo [mundo...]
import fs from 'node:fs'; import { pathToFileURL } from 'node:url';
const { MeshoptSimplifier: S } = await import(pathToFileURL(process.env.MESHOPT + '/meshoptimizer/index.js')); await S.ready;
const [, , D, ...L] = process.argv, todos = L.length ? L : fs.readdirSync(D).filter(f => f.endsWith('.bin')).map(f => f.slice(0, -4));
for (const z of todos) {
  const bin = fs.readFileSync(`${D}/${z}.bin`), B = bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.length), n = new DataView(B).getUint32(0, true), cab = JSON.parse(new TextDecoder().decode(new Uint8Array(B, 4, n))), ini = 4 + n, inst = JSON.parse(fs.readFileSync(`${D}/${z}.json`)).inst;
  const out = {}, T = [];
  // cada pieza suelta se vuelve una caja, usando sus propios puntos mas cercanos a las esquinas
  const cajas = (J, P, e) => { const p = new Map(), f = a => { while (p.get(a) !== a) a = p.get(a); return a; }; for (const i of J) p.set(i, i); for (let i = 0; i < J.length; i += 3) { p.set(f(J[i + 1]), f(J[i])); p.set(f(J[i + 2]), f(J[i])); } const G = new Map(); for (const i of p.keys()) { const r = f(i); if (!G.has(r)) G.set(r, []); G.get(r).push(i); } const o = [];
    for (const V of G.values()) { const a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9]; for (const i of V) for (let k = 0; k < 3; k++) { a[k] = Math.min(a[k], P[i * 3 + k]); b[k] = Math.max(b[k], P[i * 3 + k]); } if (Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) * e < 1) continue; const c = [...Array(8).keys()].map(m => { let mi = V[0], d = 1e18; for (const i of V) { let q = 0; for (let k = 0; k < 3; k++) q += (P[i * 3 + k] - (m >> k & 1 ? b : a)[k]) ** 2; if (q < d) { d = q; mi = i; } } return mi; }); for (const [x, y, z, w] of [[0, 1, 3, 2], [4, 6, 7, 5], [0, 4, 5, 1], [2, 3, 7, 6], [0, 2, 6, 4], [1, 5, 7, 3]]) for (const t of [[x, y, z], [x, z, w]]) { const q = t.map(i => c[i]); if (q[0] !== q[1] && q[1] !== q[2] && q[0] !== q[2]) o.push(...q); } } return Uint32Array.from(o); }; let of = 0, a0 = 0, a1 = 0;
  for (const k of Object.keys(inst)) {
    const c = cab[k + '~'] || cab[k]; if (c.p.some(q => q[0].startsWith('hoja'))) continue; const e = inst[k].reduce((m, v, i) => i % 10 > 6 ? Math.max(m, v) : m, .01), I = [[], []], base = [0, 0]; let peor = .35;
    for (const [m, off, cv, oi, ci, sz] of c.p) {
      const v = +m.startsWith('vidrio'), u = new Uint16Array(B, ini + off, cv * 6), P = new Float32Array(cv * 3), M = new Map(), w = new Uint32Array(cv), ix = sz === 2 ? new Uint16Array(B, ini + oi, ci) : new Uint32Array(B, ini + oi, ci);
      for (let i = 0; i < cv; i++) { for (let a = 0; a < 3; a++) P[i * 3 + a] = c.min[a] + u[i * 6 + a] / 65535 * c.ex[a]; const q = `${u[i * 6]},${u[i * 6 + 1]},${u[i * 6 + 2]}`; if (!M.has(q)) M.set(q, i); w[i] = M.get(q); }
      let J = Uint32Array.from(ix, i => w[i]); const J0 = J.length; let r = J;
      let ue = .35; for (const er of [.35, .8, 1.4]) { ue = er; [r] = S.simplify(J, P, 3, 0, er / e, ['ErrorAbsolute', 'Prune']); if (r.length <= Math.max(120, J0 * .12)) break; }
      if (r.length > 600) { const [s] = S.simplifySloppy(J, P, 3, null, 360, 1); const mide = s.length; if (mide) { r = s; ue = 1.4; } } if (J0 / 3 > 20) peor = Math.max(peor, ue);
      // un letrero o una ventana encendida no se pierde: a lo lejos es lo que da vida
      if (!r.length && J0 && Math.hypot(...c.ex) * e > 12 && /^luz/.test(m)) r = J.length <= 240 ? J : r;
      // lo delgado (rayas de la calle, letreros) no desaparece si ya era barato
      if (!r.length && J0 && J0 <= 1500 && Math.hypot(...c.ex) * e > 2) r = cajas(J, P, e);
      for (const i of r) I[v].push(i + base[v]); base[v] += cv; a0 += ci / 3 * inst[k].length / 10; a1 += r.length / 3 * inst[k].length / 10;
    }
    out[k] = I.map(x => { const t = Uint32Array.from(x), q = [of, t.length]; T.push(Buffer.from(t.buffer)); of += t.byteLength; return q; }); out[k].push(peor);
  }
  let h = JSON.stringify(out); while ((4 + h.length) % 4) h += ' '; const c = Buffer.alloc(4); c.writeUInt32LE(h.length); fs.writeFileSync(`${D}/${z}.eco`, Buffer.concat([c, Buffer.from(h), ...T]));
  console.log(z, Math.round(a0), '->', Math.round(a1), 'triangulos en total;', Object.keys(out).length, 'tipos;', (of / 1024 | 0) + ' KB');
}
