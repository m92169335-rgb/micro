// El sonido: que la musica y el ambiente queden grabados, que las canciones carguen y que no se amontonen sonidos.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 240, height: 136 } }); const er = new Set();
  p.on('pageerror', e => er.add(e.message)); p.on('console', m => m.type() === 'warning' && /musica|ambiente|cancion/.test(m.text()) && er.add(m.text()));
  await p.goto('http://localhost:8123/?manual&juego&q=baja'); await p.waitForFunction(() => globalThis.kuwon?.trama, null, { timeout: 80000 });
  const r = await p.evaluate(async () => {
    const K = kuwon, S = K.son, o = {}, esp = s => new Promise(f => setTimeout(f, s * 1000)); K.r.render = K.efe.dibujar = () => {}; S.iniciar();
    const A = S.c.createAnalyser(); A.fftSize = 8192; S.sal.connect(A); const x = new Float32Array(8192), oye = async s => { let e = 0, n = 0; for (let i = 0; i < s * 5; i++) { A.getFloatTimeDomainData(x); for (const v of x) e += v * v, n++; await esp(.2); } return +Math.sqrt(e / n).toFixed(4); };
    let t = performance.now(); while (!(S.mus.capas?.pelea && S.cama) && performance.now() - t < 25000) await esp(.1); o.grabada = +((performance.now() - t) / 1000).toFixed(1); await esp(1.5); o.fabrica = await oye(1.5);
    S.peligro(1); await esp(1); o.pelea = await oye(1.5); S.peligro(0);
    S.vivos = 0; for (let i = 0; i < 40; i++) S.habla('persona', 0, 60, i), S.pega('patada'); o.tope = S.vivos;
    for (const [k, m] of [['uno', K.mia], ['caminata', K.mia2]]) { t = performance.now(); const v = await m.prepara(); o[k] = { v, nombre: m.titulo, boom: m.boom, golpes: m.golpes?.length, dura: m.buf && +m.buf.duration.toFixed(0), ms: Math.round(performance.now() - t) }; if (v) { S.mus.g.gain.value = 0; m.toca(k === 'uno' ? m.boom - 1 : 5); await esp(1); o[k].suena = await oye(1); m.fin(); } }
    K.mia2.radio(true); await esp(1.5); o.radio = !K.mia2.cinta?.paused; K.mia2.radio(false); o.retraso = S.c.baseLatency; return o;
  });
  const ok = !er.size && r.fabrica > .001 && r.pelea > r.fabrica * .8 && r.tope <= 110; console.log(ok ? 'OK   ' : 'FALLA', 'sonido', JSON.stringify(r), [...er].join('|').slice(0, 400)); await b.close(); process.exit(ok ? 0 : 1);
})().catch(e => { console.log('FALLA', e.message.slice(0, 400)); process.exit(1); });
