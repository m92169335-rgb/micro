// Filma cuadro por cuadro, a paso fijo y con el mismo azar siempre: se puede partir en tramos y seguir donde se quedo.
// uso: node filma_corto.js escena carpeta cuadroInicial cuadroFinal [saltos]     escena: caminata | escape | sed | cualquier id de js/corto
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const [, , cual, dir, a, z, salto = 1] = process.argv, FPS = 24, W = +(process.env.ANCHO || 960);
(async () => {
  fs.mkdirSync(dir, { recursive: true });
  const nom = f => path.join(dir, String(f).padStart(5, '0') + '.jpg');
  const falta = []; for (let f = +a; f < +z; f += +salto) if (!fs.existsSync(nom(f))) falta.push(f);
  if (!falta.length) return console.log('tramo', a, z, 'listo');
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: W, height: Math.round(W * 9 / 16) } });
  p.on('pageerror', e => console.log('ERR', e.stack.slice(0, 400)));
  await p.addInitScript(() => { let s = 7; Math.random = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; });
  await p.goto(`http://localhost:8123/?manual&juego&q=media${process.env.CORTO ? '&corto' : ''}`);
  await p.waitForFunction(() => globalThis.kuwon?.trama, null, { timeout: 80000 });
  await p.evaluate(async ([cual, golpes]) => {
    const K = kuwon, T = K.trama, E = K.efe; K._r = K.r.render; K._d = E.dibujar; K.r.render = E.dibujar = () => {};
    const cine = { caminata: 'huida', escape: 'escape', sed: 'oceano' }[cual];
    if (cine) {
      T.apunta({ humano: { nombre: 'Eco', palabras: ['agua'], confianza: .5, ruta: 'silencio' } }); T.soloCine = () => {}; await K.capitulo(cine);
      if (golpes) T.escena.cine.mi = { golpes, src: null, toca() {}, fin() {} };
    } else await K.corto(cual);
    for (let i = 0; i < 4; i++) await new Promise(f => setTimeout(f));
    document.body.style.display = 'none'; K._f = 0;
  }, [cual, process.env.GOLPES ? JSON.parse(fs.readFileSync(process.env.GOLPES)) : null]);
  const voz = {}; const t0 = Date.now(); let n = 0;
  for (const f of falta) {
    const [img, v] = await p.evaluate(async ([f, FPS]) => {
      const K = kuwon, T = K.trama, u = K.efe; let k = 0;
      while (K._f < f) { if (T.escena?.cine?.pide && ++K._esp > 40) K.jug.golpe('patada'); K._esp ||= 0; K.paso(1 / FPS); K._f++; await null; await null; await null; if (++k % 40 === 0) await new Promise(q => setTimeout(q)); }
      u.dibujar = K._d; K.r.render = K._r; K.paso(1e-5); const s = K.r.domElement.toDataURL('image/jpeg', .93); u.dibujar = K.r.render = () => {};
      return [s, T.dicho?.t || ''];
    }, [f, FPS]);
    fs.writeFileSync(nom(f) + '.t', Buffer.from(img.split(',')[1], 'base64')); fs.renameSync(nom(f) + '.t', nom(f)); voz[f] = v; n++;
    fs.writeFileSync(path.join(dir, `voz_${falta[0]}.json`), JSON.stringify(voz));
  }
  console.log('tramo', a, z, 'listo', n, 'cuadros', ((Date.now() - t0) / n / 1000).toFixed(2), 's cada uno');
  await b.close();
})().catch(e => { console.log('FALLA', e.message.slice(0, 300)); process.exit(1); });
