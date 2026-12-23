// Una sola linea de tiempo para la musica y la imagen.
(function () {
  const node = typeof require !== 'undefined';
  const U = node ? require('./engine/util') : globalThis.U, MU = node ? require('./engine/music') : globalThis.MUSIC;
  const { m, makeClock, makeChords } = MU;
  const FPS = 30, FORMAT = U.pickFormat('9:16'), [W, H] = U.formatSize(FORMAT), SAFE = U.safeArea(W, H);
  const clock = makeClock({ bpm: 120, offset: 0 }), { T, BEAT } = clock, DURATION = T(10) + 1;
  const ev = { slam: T(1), msg: T(2), duda: T(3), silencio: T(3, 2.5), drop: T(4), muchos: T(5), c1: T(6), c2: T(6, 2), c3: T(7), c4: T(7, 2), abre: T(8), marca: T(8, 2), precio: T(9) };
  const S = { reloj: [0, ev.slam], cierre: [ev.slam, ev.msg], mensaje: [ev.msg, ev.silencio], silencio: [ev.silencio, ev.drop], contesta: [ev.drop, ev.c1], servicios: [ev.c1, ev.abre], final: [ev.abre, DURATION] };
  const { chords, chordAt } = makeChords(clock, {
    Dm: { notes: ['A3', 'D4', 'F4'], bass: 'D2' }, Bb: { notes: ['Bb3', 'D4', 'F4'], bass: 'Bb1' },
    F: { notes: ['A3', 'C4', 'F4'], bass: 'F2' }, C: { notes: ['G3', 'C4', 'E4'], bass: 'C2' }, Fin: { notes: ['A3', 'C4', 'F4', 'C5'], bass: 'F1' },
  }, [[0, 0, 4, 'Dm'], [1, 0, 4, 'Dm'], [2, 0, 4, 'Bb'], [3, 0, 2.5, 'C'], [4, 0, 4, 'Dm'], [5, 0, 4, 'Bb'], [6, 0, 4, 'F'], [7, 0, 4, 'C'], [8, 0, 4, 'Fin'], [9, 0, 6, 'Fin']]);
  // cada mensaje es una nota
  const notas = ['D5', 'F5', 'A5', 'F5', 'Bb5', 'A5', 'F5', 'D6'];
  const burbujas = [['¿Cuánto cuesta el corte?', 0], ['$180, con lavado incluido.', 1], ['¿A qué hora abren?', 0], ['Abrimos a las 10:00.', 1], ['¿Hacen eventos?', 0], ['Sí. ¿Para qué fecha?', 1], ['¿Dónde están?', 0], ['En el centro. Te mando la ubicación.', 1]]
    .map(([text, yo], i) => ({ text, yo, i, t: T(5, i * 0.4), midi: m(notas[i]) }));
  const av = (t) => ({ t, sync: 'av' });
  const markers = { reloj: 0.5, slam: av(ev.slam), msg: av(ev.msg), duda: ev.duda, drop: av(ev.drop), muchos: ev.muchos, redes: av(ev.c1), publicaciones: av(ev.c2), flyers: av(ev.c3), logo: av(ev.c4), abre: av(ev.abre), precio: ev.precio };
  const SCORE = { FPS, FORMAT, W, H, SAFE, DURATION, clock, T, BEAT, S, m, chords, chordAt, ev, markers, burbujas };
  if (node) module.exports = SCORE; else globalThis.SCORE = SCORE;
})();
