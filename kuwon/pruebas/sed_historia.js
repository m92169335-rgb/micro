// La Sed dentro del capitulo: llega quien te debe algo, y al terminar se regresa al Anillo. uso: node sed_historia.js [solo]
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 320, height: 180 } });
  const er = new Set();
  p.on('pageerror', e => er.add(e.stack.slice(0, 500)));
  p.on('console', m => m.type() === 'error' && er.add(m.text().slice(0, 300)));
  await p.goto('http://localhost:8123/?manual&juego&q=baja');
  await p.waitForFunction(() => globalThis.kuwon?.trama, null, { timeout: 80000 });
  const r = await p.evaluate(async solo => {
    const K = kuwon, T = K.trama, J = K.jug;
    K.r.render = K.efe.dibujar = () => {};
    T.apunta({ humano: { nombre: 'Eco', palabras: ['agua'] }, lazos: solo ? {} : { africa: 'turnos', kirks: true, titan: true } });
    await K.capitulo('oceano');
    const E = T.escena, [x, , z] = E.L.cerebro;
    E.guion = async () => {};
    J.mudar(T.mundo, x, z + 30, 0, 8);
    const antes = [J.pos.x, J.pos.z];
    let fin = false, s = 0, visto = null;
    E.laSed().then(() => { fin = true; });
    while (!fin && s < 260) {
      K.paso(1 / 20);
      s += 1 / 20;
      if (E.cine && !visto) visto = { gente: E.cine.tropa.gente.length, velas: E.cine.tropa.velas.length, gigantes: E.cine.tropa.colosos.length, perro: !!E.cine.tropa.titan };
      if (E.cine?.pide) J.golpe('patada');
      if (E.cine && s > 30 && E.cine.u < 90) { E.cine.u = 140; }
      await null;
      if (!(Math.round(s * 20) % 20)) await new Promise(f => setTimeout(f));
    }
    for (let i = 0; i < 60; i++) { K.paso(1 / 30); await null; }
    return { fin, s: Math.round(s), visto, movio: +Math.hypot(J.pos.x - antes[0], J.pos.z - antes[1]).toFixed(1), amigo: +Math.hypot(E.h.e.x - J.pos.x, E.h.e.z - J.pos.z).toFixed(1), negro: K.efe.mF.uniforms.negro.value, dado: T.datos.sed, actores: K.vida.l.filter(e => e.rol === 'actor').length, clase: document.body.className };
  }, process.argv[2] === 'solo');
  r.errores = [...er];
  const ok = r.fin && !er.size && r.movio < 2 && r.amigo < 5 && r.negro < 0.05 && r.dado === 'yo' && !/cine/.test(r.clase);
  console.log(ok ? 'OK   ' : 'FALLA', 'sed en la historia', JSON.stringify(r));
  await b.close();
  process.exit(ok ? 0 : 1);
})().catch(e => { console.log('FALLA', e.message.slice(0, 400)); process.exit(1); });
