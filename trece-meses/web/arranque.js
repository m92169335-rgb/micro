// El mismo link sirve para la computadora y para el teléfono, que elige entre ser control o jugar aquí.
(() => {
  const $ = i => document.getElementById(i), h = location.hash, carga = s => { const e = document.createElement('script'); e.src = s; document.body.append(e); }, tel = matchMedia('(pointer:coarse)').matches && !matchMedia('(any-pointer:fine)').matches;
  if (!tel || /prueba-logica/.test(h)) return carga('juego.js');
  $('cargando').hidden = true; $('elegir').hidden = false;
  $('esJuego').onclick = () => { $('elegir').hidden = true; $('cargando').hidden = false; carga('juego.js'); };
  $('esControl').onclick = () => { try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; window.radioAC = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' }); window.radioAC.resume(); } catch {} document.body.innerHTML = ''; document.body.className = ''; const l = document.querySelector('link[rel=stylesheet]'), n = document.createElement('link'); n.rel = 'stylesheet'; n.href = 'control/radio.css'; n.onload = () => { l.remove(); carga('control/radio.js'); }; document.head.append(n); };
})();
