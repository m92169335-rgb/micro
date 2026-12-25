// Bot curioso: pica cualquier boton que se vea, pausa, abre el mapa, viaja, cambia ajustes y el tamano de la ventana. uso: node bot_menus.js semilla
const { chromium } = require('playwright');
(async () => {
  let a = +(process.argv[2] || 1) * 7919; const az = () => { a = (a * 1103515245 + 12345) & 0x7fffffff; return a / 0x7fffffff; };
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 900, height: 520 } });
  const er = new Map(), hizo = [], mas = t => { if (!er.has(t)) er.set(t, hizo.slice(-5).join(' > ')); };
  p.on('pageerror', e => mas(e.stack.split('\n').slice(0, 4).join(' | ').slice(0, 420)));
  p.on('console', m => m.type() === 'error' && mas(m.text().slice(0, 240)));
  p.on('dialog', d => d.accept());
  await p.goto('http://localhost:8123/?q=baja');
  await p.waitForFunction(() => document.body.classList.contains('listo'), null, { timeout: 80000 });
  await p.evaluate(() => { kuwon.r.render = kuwon.efe.dibujar = () => {}; });
  const t0 = Date.now(); let negro = 0, peor = 0;
  while (Date.now() - t0 < 60000) {
    const v = await p.evaluate(() => { const L = [...document.querySelectorAll('button,select,input[type=range],.mundo')].filter(e => { const r = e.getBoundingClientRect(); if (r.width < 4 || r.bottom < 0 || r.top > innerHeight || e.disabled) return false; const q = document.elementFromPoint(Math.min(innerWidth - 2, r.x + r.width / 2), Math.min(innerHeight - 2, Math.max(1, r.y + r.height / 2))); return q && (e === q || e.contains(q)) && getComputedStyle(e).visibility !== 'hidden'; }); globalThis.__l = L; return { n: L.map(e => e.id || e.dataset.id || e.textContent.slice(0, 18)), clase: document.body.className, libre: kuwon.jug.libre }; });
    const viaje = /viaje/.test(v.clase); negro = viaje ? negro + 1 : 0; peor = Math.max(peor, negro);
    if (viaje) { await p.waitForTimeout(250); if (negro > 160) { mas('carga de mas de 40 s'); break; } continue; }
    if (v.n.length && az() < .75) { const i = Math.floor(az() * v.n.length); if (/miElige|miElige2|pantalla|completa/i.test(v.n[i])) continue; hizo.push(v.n[i]); await p.evaluate(([i, z]) => { const e = __l[i]; if (e.tagName === 'SELECT') { e.selectedIndex = Math.floor(z * e.options.length); e.dispatchEvent(new Event('change', { bubbles: true })); } else if (e.tagName === 'INPUT') { e.value = +e.min + z * (e.max - e.min); e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); } else e.click(); }, [i, az()]); }
    else { const k = ['KeyP', 'KeyM', 'Escape', 'KeyE', 'KeyX', 'Space', 'KeyF', 'KeyW', 'Enter'][Math.floor(az() * 9)]; hizo.push(k); await p.keyboard.press(k); }
    if (az() < .04) { await p.setViewportSize({ width: 380 + Math.floor(az() * 900), height: 360 + Math.floor(az() * 400) }); hizo.push('tamano'); }
    await p.waitForTimeout(90 + az() * 260);
  }
  const f = await p.evaluate(() => ({ clase: document.body.className, letrero: !!document.querySelector('#letrero'), cine: document.querySelectorAll('#cine').length, fov: Math.round(kuwon.cam.fov), finito: kuwon.cam.position.toArray().every(Number.isFinite), json: Object.values(localStorage).every(v => { try { JSON.parse(v); return true; } catch { return false; } }), geo: kuwon.r.info.memory.geometries }));
  console.log(er.size || !f.finito ? 'FALLA' : 'OK   ', 'menus', process.argv[2], JSON.stringify({ pasos: hizo.length, distintos: [...new Set(hizo)].length, cargaPeor: peor / 4, ...f, errores: [...er] }).slice(0, 2500));
  process.exit(0);
})().catch(e => { console.log('FALLA menus', e.message.slice(0, 300)); process.exit(1); });
