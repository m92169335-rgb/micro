// Mide la fluidez real. Recorre los dos países en cada nivel de gráficos y manda los números al servidor local.
(async () => {
  const q = new URLSearchParams(location.search), F = location.hash.includes('francia'), manda = o => fetch('/resultado', { method: 'POST', body: JSON.stringify(o) }), duerme = ms => new Promise(r => setTimeout(r, ms));
  const hasta = async (f, ms) => { const t = performance.now(); while (!f()) { if (performance.now() - t > ms) return false; await duerme(50); } return true; };
  addEventListener('error', e => manda({ error: e.message }));
  try {
    const t0 = performance.now(); if (!await hasta(() => window.__listo, 60000)) throw Error('no cargó'); const E = __E, J = E.J, R = E.renderer, gl = R.getContext(), N = await import('./nucleo.js');
    const d = gl.getExtension('WEBGL_debug_renderer_info'); await manda({ pais: F ? 'Francia' : 'Suiza', carga: Math.round(performance.now()), gpu: gl.getParameter(d ? d.UNMASKED_RENDERER_WEBGL : gl.RENDERER), ventana: innerWidth + 'x' + innerHeight, dpr: devicePixelRatio });
    localStorage.setItem('expreso1', JSON.stringify({ ...(F ? { mundo: 'fr', etF: 1 } : { etapa: 1 }), son: false, [F ? 'viajeF' : 'viajeS']: { cp: F ? 3 : 1, cs: F ? 3950 : 1720, ca: 90, clima: 'sol' } }));
    document.querySelector('#continuar').onclick(); if (!await hasta(() => J.modo === 'tren' && !J.cine, 25000)) throw Error('no llegó al tren: ' + J.modo); await duerme(1500);
    const b = new Uint8Array(4), fin = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, b), med = l => l.sort((x, y) => x - y)[l.length >> 1];
    for (const n of (q.get('n') || '0,1,2').split(',').map(Number)) for (const s of (F ? [915, 4300] : [840, 2430])) {
      N.calidad.n = n; N.calidad.px = 1; N.calidad.eco = 0; N.medidas(); E.tren.s = s; E.tren.v = 0; J.salto = true; await duerme(1200);
      // cuadros reales en pantalla
      const D = []; await new Promise(r => { let a = 0; const f = t => { if (a) D.push(t - a); a = t; D.length < (q.get("m") || 100) ? requestAnimationFrame(f) : r(); }; requestAnimationFrame(f); }); const o = [...D].sort((x, y) => x - y);
      // costo completo de un cuadro, sin el tope de la pantalla
      const T = [], C = []; for (let i = 0; i < (q.get("c") || 24); i++) { const a = performance.now(); E.ver(.001); C.push(performance.now() - a); fin(); T.push(performance.now() - a); } J.manual = false;
      await manda({ graficos: ['bajos', 'medios', 'altos'][n], s, fps: Math.round(1000 / o[o.length >> 1]), peor: Math.round(o[Math.floor(o.length * .96)]), ms: +med(T).toFixed(1), js: +med(C).toFixed(1), px: +N.calidad.px.toFixed(2), imagen: R.domElement.width + 'x' + R.domElement.height, piezas: R.info.render.calls });
    }
    if (!F && q.get('solo') !== '1') { localStorage.setItem('expreso1', JSON.stringify({ mundo: 'fr' })); location.hash = '#francia'; location.reload(); } else await manda({ fin: 1 });
  } catch (e) { await manda({ error: String(e), fin: 1 }); }
})();
