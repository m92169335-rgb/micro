// Bot torpe: aprieta todo al azar en un mundo y revisa que nada se rompa. uso: node bot.js mundo|capitulo semilla [segundosDeJuego]
const { chromium } = require('playwright');
const [, , id, semilla = 1, dura = 240] = process.argv;
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 320, height: 180 } });
  const er = new Map(), mas = t => er.set(t, (er.get(t) || 0) + 1);
  p.on('pageerror', e => mas(e.stack.split('\n').slice(0, 4).join(' | ').slice(0, 420)));
  p.on('console', m => ['error', 'warning'].includes(m.type()) && !/GPU|GL Driver|swiftshader|AudioContext/i.test(m.text()) && mas(m.text().slice(0, 240)));
  await p.goto('http://localhost:8123/?manual&juego&q=baja' + (id.startsWith('cap:') ? '' : '&zona=' + id));
  await p.waitForFunction(() => globalThis.kuwon?.trama && kuwon.jug, null, { timeout: 80000 });
  if (id.startsWith('cap:')) await p.evaluate(async c => { kuwon.r.render = kuwon.efe.dibujar = () => {}; await kuwon.capitulo(c); }, id.slice(4));
  const r = await p.evaluate(async ([semilla, dura]) => {
    const K = kuwon, J = K.jug, T = K.trama; K.r.render = K.efe.dibujar = () => {};
    let a = +semilla * 7919; const az = () => { a = (a * 1103515245 + 12345) & 0x7fffffff; return a / 0x7fffffff; };
    const fue = {}; const mal = {}, nota = (k, d) => { (mal[k] ||= { n: 0, d }).n++; };
    const TE = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ShiftLeft'], PU = ['Space', 'KeyQ', 'KeyF', 'KeyC', 'KeyE', 'KeyE', 'KeyE', 'KeyR', 'KeyG', 'KeyT', 'KeyV', 'KeyX', 'Digit1', 'Digit2', 'Digit3', 'Enter'];
    const tecla = (c, v) => dispatchEvent(new KeyboardEvent(v ? 'keydown' : 'keyup', { code: c, bubbles: true }));
    if (!T.cap) { J.libre = true; document.body.classList.add('jugando'); }
    let s = 0, preso = 0, quieto = 0, lento = 0, ult = [J.pos.x, J.pos.z], camino = 0, acc = {}, t0 = performance.now(), k = 0, rumbo = 0, hondo = 0;
    const cap0 = T.cap;
    while (s < dura && performance.now() - t0 < 62000 && T.cap === cap0) {
      if (k % 20 === 0) { for (const c of TE) tecla(c, c === 'KeyW' ? az() < .85 : c === 'ShiftLeft' ? az() < .5 : az() < .15); if (az() < .5) J.yaw += (az() - .5) * 2.4; J.pit = (az() - .5) * .8; }
      if (!T.cap && k % 750 === 10) { // brinca junto a algo interesante
        const w = K.zona || K.trama.mundo, L = [];
        for (const o of [K.nidos, K.encargos, K.recs, K.locales, K.vehic]) try { for (const m of o?.metas?.() || []) L.push([m.x, m.y ?? 0, m.z, o === K.nidos ? 18 : 1.6, m.n]); } catch { /* sin metas */ }
        for (let i = 0; i < 6; i++) { const e = K.vida.l[Math.floor(az() * K.vida.l.length)]; if (e) L.push([e.x, e.y, e.z, 1.6, e.k]); }
        const q = L[Math.floor(az() * L.length)];
        if (q && !J.vehiculo && !T.menu && J.estado === 'suelo') { const g = az() * 6.28, v = J.pos.clone().set(q[0] + Math.sin(g) * q[3], q[1] + .3, q[2] + Math.cos(g) * q[3]); v.y = T.mundo.altura(v.x, v.z, q[1] + 1.5); if (v.y > q[1] - 4) { J.mudar(T.mundo, v.x, v.z, g + 3.14, v.y + .5); J.yaw = g + 3.14; fue[q[4]] = 1; } }
      }
      if (k % 9 === 0 && az() < .5) { const c = PU[Math.floor(az() * PU.length)]; tecla(c, true); tecla(c, false); acc[c] = (acc[c] || 0) + 1; }
      if (k % 30 === 7 && az() < .3) dispatchEvent(new MouseEvent('mousedown', { button: az() < .6 ? 0 : 2 })), dispatchEvent(new MouseEvent('mouseup', { button: 0 }));
      const q = performance.now();
      try { K.paso(az() < .03 ? .1 : 1 / 30); } catch (e) { nota('EXCEPCION ' + e.stack.split('\n').slice(0, 3).join(' | ').slice(0, 330), { s: +s.toFixed(1) }); if (Object.keys(mal).length > 8) break; }
      lento = Math.max(lento, k > 60 ? performance.now() - q : 0);
      s += 1 / 30; k++;
      const P = J.pos, lugar = { s: +s.toFixed(1), p: [P.x, P.y, P.z].map(v => +v.toFixed(1)), e: J.estado, a: J.accion?.n, v: J.vehiculo?.k || !!J.vehiculo };
      if (![P.x, P.y, P.z, J.giro, J.yaw, J.v, J.vida, J.agua, J.calor].every(Number.isFinite)) { nota('NaN en Claude', lugar); break; }
      if (!K.cam.position.toArray().every(Number.isFinite)) { nota('NaN en camara', lugar); break; }
      if (K.vida.l.some(e => !Number.isFinite(e.x + e.y + e.z + e.yaw))) nota('NaN en alguien', { ...lugar, k: K.vida.l.find(e => !Number.isFinite(e.x + e.y + e.z + e.yaw)).k });
      if (P.y < -60) hondo++; if (hondo === 30) nota('cayo al vacio', lugar);
      preso = !J.libre && !T.menu && !T.escena?.cine ? preso + 1 : 0; if (preso === 900) nota('30 s sin poder moverse', { ...lugar, cap: T.cap, f: T.escena?.f, his: K.his?.fase, vida: J.vida });
      if (k % 240 === 0) { const d = Math.hypot(P.x - ult[0], P.z - ult[1]); camino += d; quieto = d < .25 && J.libre && !J.vehiculo && J.estado !== 'sentado' && !T.menu ? quieto + 1 : 0; if (quieto >= 4) nota('atorado 32 s', lugar); ult = [P.x, P.z]; await new Promise(f => setTimeout(f)); } else await null;
      if (document.body.classList.contains('mapa') || document.body.classList.contains('pausa')) document.body.classList.remove('mapa', 'pausa');
    }
    return { s: Math.round(s), camino: Math.round(camino), lentoMs: Math.round(lento), cap: T.cap, seres: K.vida.l.length, enemigos: K.peligro.l.length, fue: Object.keys(fue).join(' '), vida: +J.vida.toFixed(2), geo: K.r.info.memory.geometries, mal };
  }, [semilla, +dura]);
  r.errores = [...er];
  console.log(!er.size && !Object.keys(r.mal).length ? 'OK   ' : 'FALLA', id, semilla, JSON.stringify(r).slice(0, 1800));
  process.exit(0);
})().catch(e => { console.log('FALLA', id, 'no arranco:', e.message.slice(0, 250)); process.exit(1); });
