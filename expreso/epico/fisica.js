// Llantas y suspensión: cada eje agarra según el peso que lleva encima y según cuánto resbala.
// Marco del coche: x adelante, izquierda positiva. Velocidades en m/s, ángulos en radianes.
import { clamp, lerp, hacia } from './motor.js';
const G = 9.8, PASO = 1 / 120, CORTES = [.2, .36, .55, .77, 1.02];
/** Curva de una llanta: sube rápido, llega a su máximo cerca de 0.12 rad y luego suelta un poco. */
const llanta = a => Math.sin(1.55 * Math.atan(9.5 * a));
/** Qué tan bien se agarra y qué tan pesado es cada coche. mu: agarre, h: altura del peso, gir: qué tanto cuesta girarlo. */
const TIPO = { base: { mu: 1.36, h: .52, gir: 1.15 }, compacto: { mu: 1.3, h: .5, gir: 1 }, deportivo: { mu: 1.72, h: .4, gir: 1.05 }, patrulla: { mu: 1.55, h: .5, gir: 1.1 }, suv: { mu: 1.3, h: .72, gir: 1.3 }, bus: { mu: 1.05, h: 1.1, gir: 1.6 }, blindado: { mu: 1.12, h: .95, gir: 1.5 }, motoc: { mu: 1.7, h: .5, gir: .8 } };

/** Marcha automática: devuelve cuánta fuerza llega a las ruedas y guarda marcha y vueltas del motor. */
function caja(v, f, vm, dt, gas) {
  const u = Math.abs(f) / vm; v.mar ||= 1; v.cam_ = Math.max(0, (v.cam_ || 0) - dt);
  if (!v.cam_ && u > CORTES[v.mar - 1] * .97 && v.mar < 5) { v.mar++; v.cam_ = .16; } else if (!v.cam_ && v.mar > 1 && u < CORTES[v.mar - 2] * (gas > .8 ? .82 : .66)) { v.mar--; v.cam_ = .08; }
  const a = v.mar > 1 ? CORTES[v.mar - 2] * .55 : 0, r = clamp((u - a) / (CORTES[v.mar - 1] - a)); v.rpm = hacia(v.rpm || 0, .16 + r * .84, 14, dt);
  return v.cam_ > .02 ? .25 : .84 + .3 * Math.sin(Math.PI * clamp(.12 + r * .8));
}
/** Control de estabilidad: si el coche gira más de lo que aguantan las llantas, lo frena antes de hacer trompo. */
const estable = (r, af, mu, l, moto) => { const m = mu * (moto ? .86 : 1.02) / Math.max(5, af), b = Math.abs(Math.atan2(l, Math.max(4, af))), k = moto ? 34 : 9 * clamp((b - .1) * 5 + .25); return Math.abs(r) > m ? (r - Math.sign(r) * m) * k : 0; };
/** Avanza la velocidad y el giro de un coche. s: suelo (1 calle, menos en tierra). Deja en v.ax y v.ay las fuerzas que mueven la carrocería. */
export function rueda(v, dt, e, s, turbo) {
  const d = v.d, K = TIPO[v.tipo] || TIPO.base, moto = v.tipo === 'motoc', eje = d.l * 1.22, m = eje / 2, mu = K.mu * G * s * (d.gr ? .5 + d.gr / 2 : 1) * (v.agarre || 1), vm = d.vm * turbo, n = Math.max(1, Math.ceil(dt / PASO)), h = dt / n;
  const c = Math.cos(v.yaw), q = -Math.sin(v.yaw); let f = v.vx * c + v.vz * q, l = v.vx * q - v.vz * c, r = v.wg || 0; const f0 = f, l0 = l, mano = !!e.ex, par = caja(v, f, vm, dt, e.gas);
  // volante: manos humanas (no salta de lado a lado) y ruedas que ayudan solas a corregir el derrape
  const af0 = Math.abs(f), x = -Math.sign(e.x) * Math.abs(e.x) ** 1.4, vol = Math.abs(x) < Math.abs(v.st || 0) || x * (v.st || 0) < 0 ? 10 : lerp(7.5, 4.2, clamp(af0 / 40)); v.st = hacia(v.st || 0, x, vol, dt);
  const der = af0 > 5 ? Math.atan2(l, af0) : 0, tope = Math.min(.58, Math.atan(eje * mu * .96 / Math.max(9, af0 * af0)) + .085); let vu = v.st * tope + clamp(der, -.5, .5) * (mano ? .35 : .62) * (Math.abs(der) > .05 ? 1 : 0); vu = clamp(vu, -.62, .62); v.vu = hacia(v.vu || 0, vu, 26, dt);
  let ax = 0, ay = 0, pat = 0, frena = 0;
  for (let i = 0; i < n; i++) {
    const af = Math.abs(f), sg = f < -.3 ? -1 : 1, tr = clamp((v.ax || 0) * K.h / (G * eje), -.24, .24), Nd = .5 - tr, Nt = .5 + tr; let mot = 0, fr = 0;
    if (e.gas && !(e.fre && !mano)) mot = e.gas * d.ac * turbo * par * Math.min(1, vm * .42 / Math.max(.1, af)) * Math.max(0, 1 - (Math.max(0, f) / vm) ** 3) * (f < -.5 ? 1.8 : 1);
    if (e.fre) { if (f > .4) { fr = e.fre; v.esR = 0; } else if (e.para) { f = hacia(f, 0, 14, h); } else if ((v.esR = (v.esR || 0) + h) > .16) mot = -d.ac * .75 * Math.max(0, 1 + f / 13) * e.fre; } else v.esR = 0;
    const cap = mu * Nt * 2 * .5, pide = Math.abs(mot) / (moto ? 1.6 : 1); let kt = clamp(pide / Math.max(1, cap * (d.ac > 13 ? 1.12 : 1.5))); if (mot > cap * 1.25 && f < 11) { mot = cap * 1.25; pat = Math.max(pat, .75); }
    const fA = fr ? mu * .94 * fr : 0, fM = mano && af > .5 ? mu * .4 : 0; if (fr) frena = 1; kt = Math.max(kt * .72, fr * .62, fM ? .86 : 0); const kd = fr * .55;
    const res = .35 + .0007 * f * f + (e.gas || e.fre ? 0 : .9) + (s < 1 ? 1.6 * (1 - s) * Math.min(4, af / 5) : 0); ax = mot - Math.sign(f) * Math.min(af / h, fA + fM + (af > .05 ? res : Math.abs(mot) > res ? 0 : af / h)) - Math.sin(v.pi || 0) * 7;
    // lento: gira como un coche estacionándose; rápido: mandan las llantas
    const kk = f < -.3 ? 0 : clamp((af - 3) / 5), rK = f * Math.tan(v.vu) / eje; let Fd = 0, Ft = 0;
    if (kk > 0) { const a1 = v.vu - Math.atan2(l + m * r, Math.max(3, af)), a2 = -Math.atan2(l - m * r, Math.max(3, af)); Fd = mu * Nd * llanta(a1) * Math.sqrt(1 - kd * kd); Ft = mu * Nt * llanta(a2) * Math.sqrt(1 - kt * kt) * (fM ? .62 : 1.16); pat = Math.max(pat, clamp((Math.abs(a2) - .16) * 3.2), clamp((Math.abs(a1) - .22) * 2.4)); }
    const I = m * m * K.gir, dr = (m * Fd * Math.cos(v.vu) - m * Ft) / I - r * (1.1 + (moto ? 1.6 : 0)) - (fM ? 0 : estable(r, af, mu, l, moto)), aL = (Fd * Math.cos(v.vu) + Ft) * kk; ay = aL;
    const l1 = l + (aL - r * f) * h, r1 = r + dr * h, lK = l * Math.exp(-14 * h); l = lerp(lK, l1, kk); r = lerp(hacia(r, rK, 16, h), r1, kk); f += (ax + r * l * kk) * h;
    if (kk < 1) ay = lerp(rK * f, ay, kk);
  }
  if (!e.gas && (!e.fre || e.para) && Math.abs(f) < .22 && Math.abs(l) < .4) { f = 0; l *= .8; r *= .8; }
  v.wg = clamp(r, -2.9, 2.9); v.yaw += v.wg * dt; const C = Math.cos(v.yaw), Z = -Math.sin(v.yaw); v.vx = f * C + l * Z; v.vz = f * Z - l * C; v.v = f; v.des = Math.abs(l); v.pat = hacia(v.pat || 0, pat, pat > (v.pat || 0) ? 16 : 6, dt);
  v.ax = hacia(v.ax || 0, clamp((f - f0) / Math.max(dt, .001), -20, 16), 18, dt); v.ay = hacia(v.ay || 0, clamp(ay, -22, 22), 18, dt); v.bloq = frena && f0 > 6 || mano && f0 > 4;
  return f;
}
/** Carrocería sobre resortes: se hunde al frenar, se recarga en las curvas y brinca con los baches. Las ruedas no se despegan del piso. */
export function suspension(v, dt, s) {
  const K = TIPO[v.tipo] || TIPO.base, af = Math.abs(v.v), blando = K.h / .5, h = Math.min(dt, 1 / 30), aire = v.aire; v.fb = (v.fb || 0) + af * dt; const b = aire ? 0 : Math.min(1, af / 18) * (s < 1 ? 5.5 : 1), b1 = (Math.sin(v.fb * 1.9) + Math.sin(v.fb * 4.7 + 1)) * .16 * b, b2 = Math.sin(v.fb * 3.1 + 2) * .012 * b, b3 = Math.sin(v.fb * 2.6) * .010 * b;
  const tp = aire ? -.02 : clamp((v.ax || 0) * .0058 * blando, -.085, .06), tr = aire ? 0 : clamp((v.ay || 0) * .0062 * blando, -.125, .125);
  v.bv = (v.bv || 0) + ((tp + b2 - (v.bp || 0)) * 105 - (v.bv || 0) * 9.5) * h; v.bp = clamp((v.bp || 0) + v.bv * h, -.13, .12); v.rv = (v.rv || 0) + ((tr + b3 - (v.br || 0)) * 88 - (v.rv || 0) * 9) * h; v.br = clamp((v.br || 0) + v.rv * h, -.16, .16);
  const ay = clamp(((v.vy || 0) - (v.vy0 || 0)) / Math.max(dt, .004), -30, 60); v.vy0 = v.vy || 0; v.hvv = (v.hvv || 0) + ((aire ? .09 : 0) - (v.hv || 0)) * 150 * h - (v.hvv || 0) * 11 * h - ay * .28 * h + b1 * 6 * h; v.hv = clamp((v.hv || 0) + v.hvv * h, -.12, .11);
}
/** Cada rueda baja o sube para seguir tocando el piso aunque la carrocería se mueva. */
export function apoya(v) { v.r?.forEach(r => { if (!r) return; r.y0 ??= r.position.y; r.position.y = r.y0 + clamp(-(v.hv || 0) - r.position.x * (v.bp || 0) + r.position.z * (v.br || 0), -.13, .13); }); }
