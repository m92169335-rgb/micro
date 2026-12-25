// Las cosas sueltas del mundo y los pedazos de robot: forma, peso y donde aparecen.
const lin = (r, h) => ({ t: 'cilindro', r, h });
/** alto: del piso al centro. salta: que tanto vuela al patearlo. grave y brilla: a que suena. */
export const SUELTOS = {
  barril: { t: 'caja', c: [0.25, 0.46, 0.25], alto: 0.46, kg: 45, salta: 0.62, grave: 95, brilla: 500 },
  caja: { t: 'caja', c: [0.31, 0.29, 0.31], alto: 0.3, kg: 28, salta: 0.75, grave: 140, brilla: 700 },
  cajab: { t: 'caja', c: [0.31, 0.29, 0.31], alto: 0.3, kg: 28, salta: 0.75, grave: 150, brilla: 760 },
  tanque: { t: 'bola', r: 0.225, alto: 0.225, kg: 10, salta: 1.15, grave: 420, brilla: 2100 },
  cajita: { t: 'caja', c: [0.19, 0.13, 0.15], alto: 0.13, kg: 6, salta: 1.05, grave: 260, brilla: 1200 },
  lata: { t: 'cilindro', r: 0.07, h: 0.11, alto: 0.11, kg: 1.2, salta: 1.35, grave: 900, brilla: 3600 },
};
SUELTOS.barril = { ...SUELTOS.barril, ...lin(0.3, 0.46) };
/** En el mismo orden que los huesos de trozos.bin. */
export const PEDAZOS = [
  { t: 'caja', c: [0.1, 0.1, 0.06], kg: 2 },
  { t: 'caja', c: [0.08, 0.13, 0.05], kg: 2 },
  { t: 'caja', c: [0.06, 0.07, 0.04], kg: 1.2 },
  { t: 'caja', c: [0.075, 0.022, 0.075], kg: 1.5 },
  { t: 'caja', c: [0.14, 0.025, 0.04], kg: 0.8 },
  { t: 'caja', c: [0.16, 0.03, 0.03], kg: 1.8 },
  { t: 'caja', c: [0.024, 0.035, 0.024], kg: 0.6 },
  { t: 'caja', c: [0.024, 0.035, 0.024], kg: 0.6 },
];
/** Mundos con cosas para patear. Donde hay cinematicas grandes o puro lujo no estorban. */
const CON_COSAS = ['superficie', 'raices', 'kirguistan', 'africa', 'archipielago', 'canones'];
const MONTONES = [
  ['caja', 'cajita', 'lata'],
  ['barril', 'caja', 'tanque'],
  ['cajab', 'barril', 'lata'],
  ['tanque', 'cajita', 'cajab'],
];
const MAXIMO = 24;
/** [tipo, x, y, z, giro] de cada cosa: montones de tres junto a los lugares conocidos. */
export function lugaresDeSueltos(id, w) {
  if (!CON_COSAS.includes(id) || !w.z) {
    return [];
  }
  const sale = [];
  const sitios = [{ p: w.z.nacer.slice(0, 2), r: 5 }, ...w.z.lugares.map(l => ({ p: l.p, r: Math.min(7, (l.r || 5) * 0.8) }))];
  sitios.forEach(({ p, r }, i) => {
    const y0 = p.length > 2 ? p[1] : undefined;
    const z0 = p.length > 2 ? p[2] : p[1];
    for (let a = 0; a < 12; a++) {
      const g = i * 2.4 + a * 0.524;
      const x = p[0] + Math.cos(g) * r;
      const z = z0 + Math.sin(g) * r;
      const ref = (y0 ?? w.terreno(x, z)) + 1.5;
      const monton = MONTONES[i % 4].map((k, j) => {
        const X = x + Math.cos(g + j * 2.1) * 0.62;
        const Z = z + Math.sin(g + j * 2.1) * 0.62;
        return [k, X, w.altura(X, Z, ref), Z, g + j];
      });
      const h = monton[0][2];
      const bien = monton.every(
        ([, X, Y, Z]) =>
          Math.abs(Y - h) < 0.12 &&
          Math.abs(Y - ref + 1.5) < 3 &&
          !(w.z.agua !== undefined && Y < w.z.agua + 0.15) &&
          [-0.4, 0, 0.4].every(q => w.libre({ x: X + q, y: Y + 0.5, z: Z - q }) && !w.choca.resolver({ x: X, y: Y, z: Z }, 0.4)),
      );
      if (bien) {
        sale.push(...monton);
        break;
      }
    }
  });
  return sale.slice(0, MAXIMO);
}
