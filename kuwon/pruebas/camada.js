// "La Camada". uso: node camada.js "3,12,25" [ancho] = fotos | node camada.js prueba [entera|salta|yo]
const { chromium } = require('playwright');
const [, , l = 'prueba', w = 'entera'] = process.argv;
const pru = l === 'prueba';
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const W = pru ? 320 : +w || 560;
  const p = await b.newPage({ viewport: { width: W, height: Math.round((W * 9) / 16) } });
  const er = new Set();
  p.on('pageerror', e => er.add(e.stack.slice(0, 400)));
  p.on('console', m => (m.type() === 'error' || (m.type() === 'warning' && !/GPU stall|GL Driver/.test(m.text()))) && er.add(m.text().slice(0, 300)));
  await p.goto('http://localhost:8123/?manual&juego&q=' + (pru ? 'baja' : 'media'));
  await p.waitForFunction(() => globalThis.kuwon?.trama, null, { timeout: 80000 });
  await p.evaluate(async () => {
    const K = kuwon;
    K._r = K.r.render;
    K._d = K.efe.dibujar;
    K.r.render = K.efe.dibujar = () => {};
    await K.capitulo('captura');
  });
  if (pru) {
    const r = await p.evaluate(async modo => {
      const K = kuwon, T = K.trama, E = T.escena, C = E.cine, J = K.jug, V = [];
      let s = 0, bajo = 9;
      while (E.cine === C && !C.fuera && s < 140) {
        K.paso(1 / 30);
        s += 1 / 30;
        if (modo === 'salta' && s > 5) C.saltar();
        if (modo === 'yo' && C.pide) J.golpe('punetazo');
        bajo = Math.min(bajo, K.cam.position.y - K.mundo.terreno(K.cam.position.x, K.cam.position.z));
        if (T.dicho && V.at(-1) !== T.dicho.t) V.push(T.dicho.t);
        if (!(Math.round(s * 30) % 30)) await new Promise(f => setTimeout(f));
      }
      const dura = +s.toFixed(1);
      for (let i = 0; i < 400 && E.f !== 'vuelo'; i++) { K.paso(1 / 30); await new Promise(f => setTimeout(f, 4)); }
      for (let i = 0; i < 150; i++) { K.paso(1 / 30); if (!(i % 10)) await new Promise(f => setTimeout(f)); }
      return { dura, bajo: +bajo.toFixed(2), V, f: E.f, puno: T.datos.punoKiwi, cine: !!J.al.cine, clase: document.body.className, libre: J.libre, fijo: J.rob.fijo, negro: K.efe.mF.uniforms.negro.value, actores: T.vida.l.filter(e => e.rol === 'actor').length };
    }, w);
    const ok = !er.size && r.f === 'vuelo' && !r.cine && !/cine/.test(r.clase) && r.libre && r.negro < 0.05 && r.fijo === null && r.bajo > 0.25 && (w === 'salta' || r.puno === (w === 'yo' ? 'yo' : 'solo'));
    console.log(ok ? 'OK   ' : 'FALLA', 'camada', w, JSON.stringify(r), [...er].join('|'));
    await b.close();
    process.exit(ok ? 0 : 1);
  }
  for (const u of l.split(',').map(Number)) {
    await p.evaluate(u => {
      const K = kuwon, C = K.trama.escena.cine;
      let i = 0;
      while (C.u < u - 1e-3 && i++ < 9000) K.paso(Math.min(1 / 30, Math.max(0.002, u - C.u)));
      K.efe.dibujar = K._d;
      K.r.render = K._r;
      K.paso(1e-4);
      K.paso(1e-4);
      K.efe.dibujar = K.r.render = () => {};
    }, u);
    await p.screenshot({ path: `salida/cm_${u}.jpg`, type: 'jpeg', quality: 82, timeout: 80000 });
  }
  if (er.size) console.log([...er]);
  await b.close();
})().catch(e => { console.log('FALLA', e.message.slice(0, 400)); process.exit(1); });
