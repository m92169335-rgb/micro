// Cuánto tarda la computadora en preparar cada versión de un sombreador (sin arrancar el juego).
(async () => {
  const manda = o => fetch('/resultado', { method: 'POST', body: JSON.stringify(o) }); try {
    const l = await (await fetch('./herramientas/medir/variantes.json')).json(), pide = new URLSearchParams(location.search).get('v');
    for (const { n, v, f } of l) { if (pide && !pide.split(',').includes(n)) continue; const gl = document.createElement('canvas').getContext('webgl2'), K = gl.getExtension('KHR_parallel_shader_compile'), t = performance.now(), p = gl.createProgram();
      for (const [k, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const q = gl.createShader(k); gl.shaderSource(q, s); gl.compileShader(q); gl.attachShader(p, q); } gl.linkProgram(p);
      let ok = false; while (K && !(ok = gl.getProgramParameter(p, K.COMPLETION_STATUS_KHR)) && performance.now() - t < 20000) await new Promise(r => setTimeout(r, 20)); await manda({ n, ms: Math.round(performance.now() - t), listo: ok, bien: ok && gl.getProgramParameter(p, gl.LINK_STATUS), nota: ok ? (gl.getProgramInfoLog(p) || '').slice(0, 200) : 'sigue' }); }
  } catch (e) { await manda({ error: String(e) }); } await manda({ fin: 1 });
})();
