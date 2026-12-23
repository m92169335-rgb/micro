// Encuentra qué frena el juego: apaga una cosa a la vez y mide cuánto tarda cada cuadro.
(async () => {
  const manda = o => fetch('/resultado', { method: 'POST', body: JSON.stringify(o) }), duerme = ms => new Promise(r => setTimeout(r, ms)), hasta = async (f, ms) => { const t = performance.now(); while (!f()) { if (performance.now() - t > ms) return false; await duerme(50); } return true; };
  try {
    if (!await hasta(() => window.__listo, 90000)) throw Error('no cargó'); const E = __E, J = E.J, R = E.renderer, gl = R.getContext(), N = await import('./nucleo.js'), q = new URLSearchParams(location.search), F = location.hash.includes('francia');
    await manda({ carga: Math.round(performance.now()), programas: R.info.programs.length, red: Math.round(Math.max(...performance.getEntriesByType('resource').map(r => r.responseEnd))) });
    localStorage.setItem('expreso1', JSON.stringify({ ...(F ? { mundo: 'fr', etF: 1 } : { etapa: 1 }), son: false, [F ? 'viajeF' : 'viajeS']: { cp: F ? 3 : 1, cs: F ? 3950 : 1720, ca: 90, clima: 'sol' } }));
    document.querySelector('#continuar').onclick(); if (!await hasta(() => J.modo === 'tren' && !J.cine, 40000)) throw Error('no llegó al tren'); J.manual = true; await duerme(300);
    N.calidad.n = 0; N.calidad.px = 1; N.calidad.eco = 0; N.medidas(); E.tren.s = F ? 4300 : 2430; E.tren.v = 0; E.C.entra?.();
    const b = new Uint8Array(4), fin = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, b); for (let i = 0; i < 4; i++) E.ver(.001); fin();
    const mide = async nom => { E.ver(.001); fin(); const T = []; for (let i = 0; i < 5; i++) { const a = performance.now(); E.ver(.001); const c = performance.now(); fin(); T.push([performance.now() - a, c - a]); } T.sort((x, y) => x[0] - y[0]); await manda({ [nom]: +T[2][0].toFixed(1), js: +T[2][1].toFixed(1), tri: R.info.render.triangles, p: R.info.render.calls }); await duerme(10); };
    // apaga objetos que cumplan f mientras se mide (con capas: el juego cambia «visible» por su cuenta)
    const sin = async (nom, f) => { const l = []; E.escena.traverse(o => { if ((o.isMesh || o.isPoints || o.isLine) && f(o)) { l.push([o, o.layers.mask]); o.layers.mask = 0; } }); await mide(nom); for (const [o, m] of l) o.layers.mask = m; };
    const dentro = (o, r) => { for (; o; o = o.parent) if (o === r) return true; return false; }, tren = o => ['loco', 'tender', 'c1', 'c2'].some(k => dentro(o, E.T[k])), pais = o => __Pa.zonas.some(z => dentro(o, z.g));
    await mide('todo');
    await sin('sin nada', () => true); await sin('sin terreno', o => o.renderOrder === 1 || o.renderOrder === 2); await sin('sin cielo', o => o.renderOrder === 3 && o.material.isShaderMaterial);
    await sin('sin bosque lejano', o => o.isInstancedMesh && !o.castShadow && o.count > 0 && o.instanceColor); await sin('sin bosque cercano', o => o.isInstancedMesh && o.castShadow && o.instanceColor); await sin('sin instancias', o => o.isInstancedMesh);
    await sin('sin tren', tren); await sin('sin paisaje', pais); await sin('sin transparentes', o => o.material.transparent); await sin('solo terreno', o => !(o.renderOrder === 1 || o.renderOrder === 2)); await sin('solo tren', o => !tren(o)); await sin('solo cielo', o => !(o.renderOrder === 3 && o.material.isShaderMaterial));
    R.shadowMap.enabled = false; R.shadowMap.autoUpdate = false; await mide('sombras quietas'); R.shadowMap.enabled = true; R.shadowMap.autoUpdate = true;
    N.calidad.eco = 1; N.medidas(); E.ver(.001); await mide('eco'); N.calidad.eco = 0;
    const ps = R.setPixelRatio; R.setPixelRatio = () => ps.call(R, .5); N.medidas(); E.ver(.001); await mide('mitad de resolución'); R.setPixelRatio = ps; N.medidas();
    await mide('todo otra vez'); await manda({ fin: 1 });
  } catch (e) { await manda({ error: String(e.stack || e), fin: 1 }); }
})();
