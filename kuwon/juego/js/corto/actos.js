// Los actos del corto: la historia de KUWON contada sin una sola voz.
// Las tomas nuevas viven aqui; «La caminata», «El escape» y «La Sed» son las cinematicas de siempre.
import { aire } from '../cielo.js';
import { alumbra } from './escenario.js';

const PI = Math.PI;
const suave = (a, b, x) => {
  const k = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return k * k * (3 - 2 * k);
};
const L = (letra, d = 3.6, sub = '') => ({ letra, sub, d });

// ---------- 1. La fabrica
const fabrica = () => ({
  tomas: [
    L('Año 28,976', 4, 'Beijing'),
    { d: 8, cam: [[0, 0, 1.0, 14, 0, 2.6, -4, 50], [8, 0, 2.3, 7, 0, 3.0, -8, 54]], haz: (u, S) => alumbra(S.luz2, 0, 5, 4, 34, 40) },
    L('Trescientos robots dormían en la fábrica de Jiun.', 4),
    {
      d: 9, claude: { x: 0, y: 0, z: -5, yaw: 0, ojos: 'apagado' }, cam: [[0, 0.5, 1.6, -3.75, 0, 1.62, -5, 36], [9, 0.12, 1.66, -4.0, 0, 1.64, -5, 32]],
      haz(u, S) {
        alumbra(S.luz, 1.1, 2.3, -3.6, 9);
        S.una(3.4, () => S.J.rob.sentir('sorpresa'));
        S.una(3.8, () => S.J.rob.sentir('apagado'));
        S.una(5, () => S.J.rob.sentir('triste'));
        S.una(6.6, () => S.J.rob.sentir('tranquilo'));
      },
    },
    L('Uno se acordó de 2024.', 3.6),
    { d: 7, claude: { x: 0, y: 0, z: -5, yaw: 0, n: 'saluda' }, cam: [[0, -1.2, 1.2, -2.2, 0, 1.3, -5, 46], [7, -2.2, 1.7, 1.2, 0, 1.7, -5, 50]], haz: (u, S) => alumbra(S.luz, 1.1, 2.6, -3.2, 12) },
  ],
});

// ---------- 2. La granja y la traicion
const granja = h => {
  const y = h(6, 12);
  const circulo = [...Array(12)].map((_, i) => {
    const a = (i / 12) * 2 * PI + 0.2;
    return { a, x: 5 + Math.cos(a) * 15, z: 14 + Math.sin(a) * 15, x1: 5 + Math.cos(a) * 5.2, z1: 14 + Math.sin(a) * 5.2 };
  });
  const surcos = [0, 1, 2, 3, 4, 5].map(i => [2.4 + (i % 3) * 1.5, 11 + (i >= 3 ? 1.8 : 0)]);
  const siembra = f => surcos.map(([x, z], i) => ({ k: 'siembra', x, z, yaw: i * 1.7, n: 'crece', f }));
  const matas = f => (u, S) => {
    for (const [e, s] of S.vivos) {
      if (s.k === 'siembra') {
        e.anima = false;
        e.f = Math.min(47, f(u));
      }
    }
  };
  const crecidas = matas(() => 40);
  const cachorros = (cerca, n = 'quieto') => circulo.map(c => ({ k: 'cachorro', x: cerca ? c.x1 : c.x, z: cerca ? c.z1 : c.z, yaw: Math.atan2(5 - c.x, 14 - c.z), n, luz: 3 }));
  return {
    hora: 6.7,
    tomas: [
      L('Lejos de la ciudad, nadie le preguntó qué era.', 4),
      { d: 8, hora: 6.75, claude: { x: 3, z: 20, a: [6, 13.4] }, seres: [{ k: 'kiwi', x: 1.4, z: 21.6, a: [4.8, 14.6] }], cam: [[0, 24, y + 4.5, 30, 2, y + 2.2, 6, 46], [8, 17, y + 2.6, 25, 3, y + 1.8, 6, 46]] },
      {
        d: 7, hora: 7.6, claude: { x: 5.4, z: 13.6, yaw: PI, n: 'rodilla', ojos: 'feliz' }, seres: [...siembra(0), { k: 'kiwi', x: 7.6, z: 13.4, yaw: -PI / 2, n: 'sentado' }],
        cam: [[0, 0.4, y + 0.7, 8.8, 5, y + 0.9, 13.4, 44], [7, 1.6, y + 0.9, 8.0, 5.2, y + 0.9, 13.4, 42]], haz: matas(u => u * 5.4),
      },
      L('Encontró un perro. Le puso Kiwi.', 3.6),
      {
        d: 7, hora: 9, claude: { x: 8, z: 21, yaw: -1.1, n: 'lanza', ojos: 'feliz' }, seres: [{ k: 'kiwi', x: 7.4, z: 22.6, a: [-5, 28], sale: 0.8, dura: 4, n: 'correr' }, { k: 'pelota', x: 7.2, z: 21.4, a: [-6, 28], sale: 0.55, dura: 3.2, n: 'rueda', alza: 0.1 }],
        cam: [[0, 11.4, y + 1.2, 20.4, 6, y + 1.0, 22.4, 50], [7, 10.6, y + 1.5, 19.6, -2, y + 0.4, 26, 40]],
      },
      {
        d: 7, hora: 17.7, claude: { x: 15.4, z: 8, yaw: PI * 0.8, n: 'rodilla', fijo: true, ojos: 'feliz' }, seres: [{ k: 'kiwi', x: 16.0, z: 7.2, yaw: -0.4, n: 'caricia' }],
        cam: [[0, 17.8, y + 0.8, 9.2, 15.7, y + 0.8, 7.6, 40], [7, 17.2, y + 0.9, 10.0, 15.7, y + 0.85, 7.6, 36]], haz: (u, S) => alumbra(S.luz, 18.4, y + 2, 10, 7, 14),
      },
      L('Nunca había tenido a quién cuidar.', 3.6),
      { d: 7, hora: 21.5, claude: { x: 11, z: 27, yaw: PI, n: 'sentado', baja: 0.42 }, seres: [{ k: 'kiwi', x: 12.1, z: 27, yaw: PI, n: 'sentado' }], cam: [[0, 12.6, y + 1.2, 31.0, 9, y + 1.8, 16, 48], [7, 13.0, y + 1.1, 31.8, 8, y + 5.2, 12, 52]], haz: (u, S) => alumbra(S.luz, 14, y + 2.6, 29.4, 6) },
      // ---- la traicion: la musica cambia aqui
      { ...L('Una mañana, el viento cambió.', 4), musica: 'traicion' },
      {
        d: 7, hora: 6.4, claude: { x: 5.4, z: 14, yaw: PI, n: 'quieto' }, seres: [...siembra(), { k: 'kiwi', x: 7.2, z: 14.4, yaw: 0.6, n: 'quieto' }, { k: 'libelula', x: 30, y: y + 70, z: 190, a: [6, 60], ay: y + 26, n: 'vuela', yaw: PI }],
        cam: [[0, 4.6, y + 1.0, 9.8, 6.4, y + 1.9, 16, 46], [7, 4.9, y + 0.8, 9.2, 6.4, y + 7, 22, 50]], haz: crecidas,
      },
      { d: 6, hora: 6.4, claude: { x: 5, z: 14, yaw: 0, ojos: 'sorpresa' }, seres: [...siembra(), ...circulo.map(c => ({ k: 'cachorro', x: c.x, z: c.z, a: [c.x1, c.z1], yaw: Math.atan2(5 - c.x, 14 - c.z), luz: 3 })), { k: 'kiwi', x: 6.4, z: 13.4, yaw: 0 }], cam: [[0, 13, y + 2.6, 26, 5, y + 1.1, 14, 46], [6, 9, y + 2.2, 25, 5, y + 1.1, 14, 42]], haz: crecidas },
      L('No venían por él. Venían con él.', 3.6),
      { d: 6, hora: 6.4, claude: { x: 5, z: 14, yaw: 0.5, ojos: 'triste' }, seres: [...siembra(), ...cachorros(true, 'reverencia'), { k: 'kiwi', x: 6.0, z: 15.0, a: [7.6, 17.6], dura: 4.2 }], cam: [[0, 2.6, y + 1.7, 10.4, 6.4, y + 0.9, 16, 50], [6, 2.2, y + 2.2, 9.6, 7, y + 0.7, 17, 46]], haz: crecidas },
      ...[['punetazo', 0.4, 6.6], ['patada2', 2.3, 3.4], ['punetazo2', 3.9, 5.2]].map(([n, yaw, cx], i) => ({
        d: 2.2, hora: 6.4, claude: { x: 5, z: 14, yaw, n, ojos: 'enojo', mano: 'puno' },
        seres: [{ k: 'cachorro', x: 5 + Math.sin(yaw) * 1.3, z: 14 + Math.cos(yaw) * 1.3, a: [5 + Math.sin(yaw) * 6, 14 + Math.cos(yaw) * 6], yaw: yaw + PI, sale: 0.45, dura: 1.8, n: 'correr', luz: 3, vuela: true }, ...cachorros(true).filter((_, k) => k % 2 === i % 2)],
        cam: [[0, cx + 3.2 * Math.cos(yaw), y + 0.7, 14 - 3.6 * Math.sin(yaw), 5.3, y + 1.3, 14, 46], [2.2, cx + 2.9 * Math.cos(yaw), y + 0.8, 14 - 3.2 * Math.sin(yaw), 5.3, y + 1.2, 14, 44]],
        haz(u, S) {
          const e = S.vivos[0][0];
          const f = Math.max(0, u - 0.45);
          e.y += Math.max(0, 3.4 * f - 5.5 * f * f);
          e.incl = -f * 3;
          S.una(0.45, () => S.chispas.salta(5 + Math.sin(yaw), y + 1.2, 14 + Math.cos(yaw), 40, 6));
        },
      })),
      { d: 7, hora: 6.4, claude: { x: 5, z: 14, yaw: 0.7, n: 'bloquea', ojos: 'triste' }, seres: [...siembra(), { k: 'kiwi', x: 6.6, z: 15.8, yaw: 0.7 + PI, n: 'quieto' }, ...cachorros(true)], cam: [[0, 8.4, y + 1.0, 13.0, 5.8, y + 1.0, 14.8, 40], [7, 7.6, y + 1.05, 13.2, 5.7, y + 1.1, 14.7, 34]], haz(u, S) { crecidas(u, S); S.una(3.6, () => { S.J.rob.hacer('niega', { fundido: 0.5 }); S.J.rob.manos('suelta'); }); } },
      L('No pudo pegarle.', 3.4),
      { d: 7.5, hora: 6.6, seres: [...siembra(), { k: 'pelota', x: 5.6, z: 16.6, yaw: 0, alza: 0.09 }, { k: 'kiwi', x: 7.4, z: 18.4, yaw: 0.15, n: 'sentado' }, { k: 'libelula', x: 4, y: y + 9, z: 44, a: [-30, 260], ay: y + 80, n: 'vuela' }], cam: [[0, 5.0, y + 0.45, 14.4, 7, y + 1.5, 24, 44], [7.5, 4.8, y + 0.5, 13.8, 6.6, y + 2.6, 24, 46]], haz: crecidas },
    ],
  };
};

// ---------- 3. Doscientos anos
const prision = () => {
  const A = ((2 * PI) / 40) * 19.5 - PI / 2;
  const P = 12;
  // a lo largo del anillo (x) y hacia adentro del muro (y), en la celda n
  const C = (x, d, n = 0) => {
    const a = A + (n * 2 * PI) / 40;
    const U = [Math.cos(a), -Math.sin(a)];
    const E = [Math.sin(a), Math.cos(a)];
    return [U[0] * (44 + d) + E[0] * x, U[1] * (44 + d) + E[1] * x];
  };
  const cam = (s, a, ya, b, yb, f) => [s, a[0], P + ya, a[1], b[0], P + yb, b[1], f];
  const mira = (a, b) => Math.atan2(b[0] - a[0], b[1] - a[1]);
  const yo = C(-2.2, 2.0);
  const el = C(2.2, 2.0, -1);
  const muro = mira(yo, C(-3.4, 2.0));
  const golpes = S => [1.6, 3.2, 4.7].forEach(s => S.una(s, () => S.J.rob.hacer('toca', { fundido: 0.25 })));
  return {
    alto: 13.5,
    tomas: [
      L('Lo tiraron a un pozo de cuatrocientas ochenta celdas.', 4),
      { d: 8, cam: [[0, 0, 74, 6, 0, 0, 0, 60], [8, 6, 46, 0, 0, 0, 0, 64]] },
      { d: 6.5, claude: { x: yo[0], z: yo[1], y: P, yaw: mira(yo, C(0, -4)), n: 'sentado', ojos: 'triste', baja: 0.42 }, cam: [cam(0, C(1.8, 0.6), 1.5, yo, 0.8, 50), cam(6.5, C(1.2, 0.7), 1.2, yo, 0.85, 44)], haz: (u, S) => alumbra(S.luz, C(0, 1.4)[0], P + 2.4, C(0, 1.4)[1], 3) },
      L('Del otro lado del muro vivía un hombre.', 3.8, 'Llevaba doscientos años sin hablar con nadie.'),
      { d: 8, seres: [{ k: 'humano_cara', x: el[0], z: el[1], y: P, yaw: mira(el, C(0, -4, -1)), n: 'piso' }], cam: [cam(0, C(-0.6, 0.6, -1), 1.35, el, 0.75, 44), cam(8, C(0.5, 0.9, -1), 1.05, el, 0.85, 36)], haz: (u, S) => alumbra(S.luz, C(-0.4, 1.2, -1)[0], P + 2.4, C(-0.4, 1.2, -1)[1], 3) },
      { d: 6, claude: { x: yo[0], z: yo[1], y: P, yaw: muro, n: 'toca' }, cam: [cam(0, C(-1.4, 0.3), 1.55, yo, 1.35, 52), cam(6, C(-1.7, 0.4), 1.55, yo, 1.4, 48)], haz: (u, S) => alumbra(S.luz, C(-0.6, 1.0)[0], P + 2.4, C(-0.6, 1.0)[1], 3) || golpes(S) },
      L('Le enseñó una palabra.', 3.2),
      L('«Agua.»', 3),
      { d: 7, seres: [{ k: 'humano_cara', x: el[0], z: el[1], y: P, yaw: mira(el, C(0, 1.2, -1)), n: 'platica2' }], cam: [cam(0, C(0.5, 1.0, -1), 1.86, el, 1.72, 34), cam(7, C(0.8, 1.15, -1), 1.84, el, 1.76, 28)], haz: (u, S) => alumbra(S.luz, C(0.6, 0.8, -1)[0], P + 2.3, C(0.6, 0.8, -1)[1], 3) },
      L('Y dejó de estar solo.', 3.4),
    ],
  };
};

// ---------- 4. El viaje
const canones = h => {
  const via = (z0, z1) => ({ k: 'coche', x: 0, z: z0, a: [4, z1], n: 'caminar' });
  const y = h(0, 600);
  const T = [-85, 19];
  const yt = h(...T);
  return {
    gente: true,
    tomas: [
      { ...L('Afuera, el mundo había seguido sin nadie.', 4), musica: 'viaje' },
      { d: 7, hora: 17.6, seres: [via(640, 540)], cam: [[0, 6.5, y + 2.6, 650, 0, y + 1.2, 632, 50], [7, 9, y + 3.6, 552, 2, y + 3.6, 520, 52]] },
      { d: 7, hora: 16.6, haz: (u, S) => alumbra(S.luz2, T[0] + 9, yt + 7, T[1] + 9, 70, 40, 0xffe0b8), claude: { x: T[0] + 5.6, z: T[1] + 3, yaw: PI * 1.35, ojos: 'sorpresa' }, seres: [{ k: 'titan', x: T[0], z: T[1], yaw: 0.75, n: 'olfatea' }, { k: 'humano_cara', x: T[0] + 6.6, z: T[1] + 4.4, yaw: PI * 1.32, n: 'miedo' }], cam: [[0, T[0] + 3.4, yt + 1.2, T[1] + 11.5, T[0] + 2.4, yt + 2.2, T[1] + 1, 52], [7, T[0] + 2.2, yt + 1.0, T[1] + 10.8, T[0] + 2.4, yt + 2.4, T[1] + 1, 48]] },
    ],
  };
};
const superficie = () => ({
  gente: true,
  tomas: [
    L('La ciudad tenía tres pisos.', 3.4, 'En el de en medio vivían casi todos.'),
    { d: 7, hora: 17.7, seres: [{ k: 'coche', x: 3, z: -170, a: [3, -70], n: 'caminar' }], cam: [[0, 6.6, 2.2, -178, 1, 6, -150, 54], [7, 6.4, 3.0, -82, 0, 16, -40, 54]] },
    { d: 6, hora: 18.4, claude: { x: -20, z: -4, a: [-28, -10] }, seres: [{ k: 'humano_cara', x: -18.6, z: -4.8, a: [-26.6, -11] }], cam: [[0, -17, 1.4, -1.4, -30, 5, -14, 52], [6, -22.6, 1.4, -5.2, -36, 7.4, -18, 50]], haz: (u, S) => alumbra(S.luz, -20 - u, 3.2, -3 - u, 10) },
  ],
});
const raices = () => ({
  gente: true,
  tomas: [
    L('Abajo, el agua se repartía por gotas.', 3.6),
    { d: 6.5, cam: [[0, -46, 26, -10, 6, 6, 60, 54], [6.5, -34, 20, 0, 10, 5, 66, 50]] },
    { d: 6, claude: { x: 3, z: -126, yaw: 0.2 }, seres: [{ k: 'raices_a', x: 3.3, z: -124.2, yaw: PI, n: 'platica' }, { k: 'raices_b', x: 5, z: -124.8, yaw: PI * 1.2, n: 'escucha' }, { k: 'humano_cara', x: 1.5, z: -126, yaw: 0.6, n: 'escucha' }], cam: [[0, 0, 1.5, -129, 3.4, 1.7, -124.6, 48], [6, 0.8, 1.45, -129.6, 3.4, 1.7, -124.6, 44]], haz: (u, S) => alumbra(S.luz, 1.4, 3.2, -127.4, 9) },
  ],
});
const celestial = () => ({
  gente: true,
  tomas: [
    L('Arriba, las fuentes nunca se apagaban.', 3.6),
    { d: 7, hora: 17.4, cam: [[0, 40, 62, 210, 0, 22, 0, 48], [7, -10, 54, 178, 0, 16, 0, 48]] },
    { d: 6, hora: 8, claude: { x: 0.6, z: 84, a: [0, 89], ojos: 'triste' }, seres: [{ k: 'humano_cara', x: -0.9, z: 83.4, a: [-1.6, 88.6] }], cam: [[0, 1.8, 1.7, 76, -1, 4, 110, 50], [6, 1.4, 1.9, 79, -1, 5, 120, 48]] },
  ],
});
const africa = h => {
  const [x, z] = [262, -62];
  const y = h(x, z);
  return {
    gente: true,
    tomas: [
      L('Al sur, tres naciones habían guardado las semillas.', 4),
      { d: 6.5, hora: 17.7, cam: [[0, -70, 62, -480, 10, 24, 0, 48], [6.5, -30, 54, -440, 30, 22, 0, 48]] },
      { d: 7, hora: 17.7, claude: { x, z, yaw: PI * 0.9 }, seres: [{ k: 'kerenn', x: x - 0.5, z: z - 1.7, yaw: 0.15, n: 'ofrece' }, { k: 'asoma', x: x + 1.7, z: z - 1.6, yaw: -0.6, n: 'platica2' }, { k: 'mbolu', x: x - 2.3, z: z - 0.8, yaw: 1, n: 'escucha' }], cam: [[0, x + 3.4, y + 1.5, z + 2.8, x - 0.2, y + 1.4, z - 1.2, 46], [7, x + 2.4, y + 1.6, z + 3.4, x - 0.2, y + 1.5, z - 1.2, 42]], haz: (u, S) => alumbra(S.luz, x + 1.4, y + 2.8, z + 2.6, 13, 16, 0xffd9a8) },
    ],
  };
};
const archipielago = h => {
  const [x, z] = [0, 213];
  const y = h(x, z);
  return {
    gente: true,
    tomas: [
      L('En las islas quedaban los últimos humanos como los de antes.', 4),
      { d: 6.5, hora: 17.7, seres: [{ k: 'barco', x: -34, y: 0, z: -236, a: [-46, -150], n: 'caminar' }], cam: [[0, -40, 40, -290, 10, 22, 60, 50], [6.5, -20, 32, -262, 10, 24, 60, 50]] },
      { d: 6.5, hora: 18.3, claude: { x, z, yaw: 0.2, n: 'saluda', ojos: 'feliz' }, seres: [{ k: 'isla_a', x: x + 1.1, z: z + 2.3, yaw: PI * 1.1, n: 'saluda' }, { k: 'isla_b', x: x + 2.6, z: z + 1.8, yaw: PI * 1.15, n: 'platica3' }, { k: 'humano_cara', x: x - 1.7, z: z + 1.6, yaw: 0.9, n: 'escucha' }], cam: [[0, x - 3.6, y + 1.5, z - 2.6, x + 0.3, y + 1.4, z + 1, 46], [6.5, x - 2.8, y + 1.6, z - 3, x + 0.3, y + 1.4, z + 1, 42]], haz: (u, S) => alumbra(S.luz, x - 2, y + 3, z - 1, 10) },
      { ...L('Todos tenían la misma sed.', 3.6), musica: '' },
    ],
  };
};

// ---------- 5. El Anillo
const final = () => ({
  tomas: [
    { ...L('En el centro del mar seguía encendida la primera Claude.', 4.4, 'Pensaba desde 2024. Se bebía el mar.'), musica: 'final' },
    { d: 8, hora: 2, claude: { x: 0, z: 116, a: [0, 104] }, cam: [[0, 1.6, 8.6, 122, 0, 24, 40, 54], [8, 1.2, 8.7, 112, 0, 27, 40, 58]] },
    { d: 7, hora: 2, claude: { x: 0, z: 96, yaw: PI, ojos: 'triste' }, cam: [[0, 1.1, 8.5, 93.4, 0, 8.62, 96, 36], [7, 0.7, 8.62, 94.2, 0, 8.66, 96, 28]], haz: (u, S) => alumbra(S.luz, 1.4, 10, 93, 10, 16, 0x9fe6ff) },
    L('Le dio las gracias.', 3.4),
    {
      d: 7.5, hora: 2, claude: { x: 0, z: 98, yaw: PI, n: 'toca' }, cam: [[0, 0, 8.4, 103.5, 0, 17, 40, 62], [7.5, 0, 8.6, 107, 0, 17, 40, 62]],
      // se apagan las luces de todo el continente
      haz: u => {
        aire.uPrende.value = 1 - suave(2.2, 4.4, u);
      },
      cierra: 2.2,
    },
    L('Y todo se quedó callado.', 3.6),
    { d: 9, hora: 6.5, claude: { x: -503.2, z: 0.6, yaw: -PI / 2 }, seres: [{ k: 'humano_cara', x: -503.2, z: -0.9, yaw: -PI / 2, n: 'mira' }, { k: 'kiwi', x: -503.6, z: 1.9, yaw: -PI / 2, n: 'sentado' }], cam: [[0, -499, 8.6, 1.6, -540, 9.4, -2, 44], [9, -494, 9.2, 2.4, -540, 9.8, -3, 42]] },
    L('—¿Y tú cómo te llamas?', 4),
    { d: 5, hora: 6.6, claude: { x: -503.2, z: 0.6, yaw: -PI / 2, ojos: 'feliz' }, cam: [[0, -505.2, 8.6, 1.5, -503.2, 8.62, 0.6, 34], [5, -505.0, 8.62, 1.2, -503.2, 8.66, 0.6, 28]], haz: (u, S) => alumbra(S.luz, -505.4, 9.6, 2.4, 6) },
    { letra: 'KUWON', sub: 'Historia, dirección y actuación: Miguel', d: 9, grande: true },
  ],
});

/** Orden de la funcion. cine = una cinematica ya hecha. */
export const ACTOS = [
  { id: 'dormidos', zona: 'fabrica', musica: 'dormidos', hace: fabrica },
  { id: 'caminata', cine: 'huida', letra: 'La puerta estaba abierta.' },
  { id: 'granja', zona: 'kirguistan', musica: 'granja', hace: granja, elenco: 'kiwi siembra pelota cachorro libelula' },
  { id: 'prision', zona: 'prision', musica: 'prision', hace: prision, elenco: 'humano_cara' },
  { id: 'escape', cine: 'escape', letra: 'Una noche, los dos miraron hacia arriba.' },
  { id: 'canones', zona: 'canones', hace: canones, elenco: 'coche titan humano_cara' },
  { id: 'superficie', zona: 'superficie', hace: superficie, elenco: 'coche humano_cara' },
  { id: 'raices', zona: 'raices', hace: raices, elenco: 'raices_a raices_b humano_cara' },
  { id: 'celestial', zona: 'celestial', hace: celestial, elenco: 'humano_cara' },
  { id: 'africa', zona: 'africa', hace: africa, elenco: 'asoma kerenn mbolu' },
  { id: 'archipielago', zona: 'archipielago', hace: archipielago, elenco: 'isla_a isla_b humano_cara barco' },
  { id: 'sed', cine: 'oceano', letra: 'Entonces vinieron todos.' },
  { id: 'final', zona: 'oceano', musica: 'final', hace: final, elenco: 'humano_cara kiwi' },
];
