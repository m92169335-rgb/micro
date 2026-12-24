// Texturas comprimidas al cargar, en el formato que la tarjeta lee directo (S3TC): ocupan de 4 a 8 veces menos.
// Color: BC1. Relieve: BC3, con la inclinacion X en el canal alfa para que el relieve no se haga cuadritos.
const cS = new Float32Array(48);
function bloqueColor(o, q, x0) {      // cS trae 16 pixeles rgb
  let a = 255, b = 255, c = 255, A = 0, B = 0, C = 0, mr = 0, mg = 0, mb = 0; for (let i = 0; i < 48; i += 3) { const r = cS[i], g = cS[i + 1], z = cS[i + 2]; if (r < a) a = r; if (r > A) A = r; if (g < b) b = g; if (g > B) B = g; if (z < c) c = z; if (z > C) C = z; mr += r; mg += g; mb += z; } mr /= 16; mg /= 16; mb /= 16;
  let rg = 0, gb = 0; for (let i = 0; i < 48; i += 3) { const g = cS[i + 1] - mg; rg += (cS[i] - mr) * g; gb += (cS[i + 2] - mb) * g; } if (rg < 0) { const t = a; a = A; A = t; } if (gb < 0) { const t = c; c = C; C = t; }
  const k = 1 / 16, da = (A - a) * k, db = (B - b) * k, dc = (C - c) * k; A -= da; a += da; B -= db; b += db; C -= dc; c += dc; const e = (r, g, z) => Math.round(r * 31 / 255) << 11 | Math.round(g * 63 / 255) << 5 | Math.round(z * 31 / 255); let u = e(A, B, C), v = e(a, b, c), bits = 0;
  if (u !== v) { if (u < v) { const t = u; u = v; v = t; } const r0 = (u >> 11) * 255 / 31, g0 = (u >> 5 & 63) * 255 / 63, b0 = (u & 31) * 255 / 31, dr = (v >> 11) * 255 / 31 - r0, dg = (v >> 5 & 63) * 255 / 63 - g0, dz = (v & 31) * 255 / 31 - b0, l = 3 / (dr * dr + dg * dg + dz * dz); for (let i = 0; i < 16; i++) { let t = ((cS[i * 3] - r0) * dr + (cS[i * 3 + 1] - g0) * dg + (cS[i * 3 + 2] - b0) * dz) * l + .5 | 0; if (t < 0) t = 0; else if (t > 3) t = 3; bits |= (t === 0 ? 0 : t === 3 ? 1 : t + 1) << i * 2; } }
  o[q] = u; o[q + 1] = u >> 8; o[q + 2] = v; o[q + 3] = v >> 8; o[q + 4] = bits; o[q + 5] = bits >> 8; o[q + 6] = bits >> 16; o[q + 7] = bits >>> 24;
}
const aS = new Uint8Array(16);
function bloqueAlfa(o, q) {
  let a = 0, b = 255; for (let i = 0; i < 16; i++) { const v = aS[i]; if (v > a) a = v; if (v < b) b = v; } o[q] = a; o[q + 1] = b; let lo = 0, hi = 0; if (a > b) { const l = 7 / (a - b); for (let i = 0; i < 16; i++) { const t = (a - aS[i]) * l + .5 | 0, x = t === 0 ? 0 : t === 7 ? 1 : t + 1; if (i < 8) lo |= x << i * 3; else hi |= x << (i - 8) * 3; } } o[q + 2] = lo; o[q + 3] = lo >> 8; o[q + 4] = lo >> 16; o[q + 5] = hi; o[q + 6] = hi >> 8; o[q + 7] = hi >> 16;
}
/** Un nivel de la textura. relieve: RGBA -> BC3 con X en alfa; si no, BC1. */
function nivel(d, n, relieve) {
  const m = Math.max(1, n >> 2), t = relieve ? 16 : 8, o = new Uint8Array(m * m * t); let q = 0; for (let y = 0; y < m; y++) for (let x = 0; x < m; x++, q += t) { for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const p = (Math.min(n - 1, y * 4 + j) * n + Math.min(n - 1, x * 4 + i)) * 4, k = j * 4 + i; if (relieve) { aS[k] = d[p]; cS[k * 3] = 0; } else cS[k * 3] = d[p]; cS[k * 3 + 1] = d[p + 1]; cS[k * 3 + 2] = d[p + 2]; } if (relieve) bloqueAlfa(o, q); bloqueColor(o, relieve ? q + 8 : q); } return o;
}
/** Todos los niveles de una capa cuadrada: 512, 256 ... 1. */
export function comprime(d, n, relieve) {
  const L = [nivel(d, n, relieve)]; while (n > 1) { const h = n >> 1, e = new Uint8ClampedArray(h * h * 4); for (let y = 0; y < h; y++) for (let x = 0; x < h; x++) for (let c = 0; c < 3; c++) { const a = (y * 2 * n + x * 2) * 4 + c, p = d[a], q = d[a + 4], r = d[a + n * 4], s = d[a + n * 4 + 4]; e[(y * h + x) * 4 + c] = relieve ? (p + q + r + s + 2) >> 2 : Math.sqrt((p * p + q * q + r * r + s * s) / 4); } d = e; n = h; L.push(nivel(d, n, relieve)); } return L;
}
