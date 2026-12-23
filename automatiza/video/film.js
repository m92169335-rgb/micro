// Cada cuadro depende solo del tiempo t.
(function () {
  const S = globalThis.SCORE, UI = globalThis.UI, { ev, T, W, H, BEAT } = S, CX = W / 2;
  const cl = (x) => Math.max(0, Math.min(1, x)), mix = (a, b, k) => a + (b - a) * k, k3 = (x) => 1 - Math.pow(1 - cl(x), 3), expo = (x) => (x >= 1 ? 1 : 1 - Math.pow(2, -10 * cl(x))), pop = (x) => { x = cl(x); return x >= 1 ? 1 : 1 + 2.2 * Math.pow(x - 1, 3) + 1.2 * Math.pow(x - 1, 2); };
  const LOGO = ["M87.16 16.54A50 50 0 1 0 87.16 83.46L73.41 71.08A31.5 31.5 0 1 1 73.41 28.92Z", "M128 0H148L182 100H162L138 27L114 100H94Z", "M198 0H218L270 70V0H288V100H268L216 30V100H198Z", "M312 0H332L366 62L400 0H420V100H402V34L373 86H359L330 34V100H312Z", "M466 0H486L520 100H500L476 27L452 100H432Z"];
  const N = '#000', B = '#f5f5f7', T1 = '#1d1d1f', G2 = '#a1a1a6', F = '"Inter Display", Inter, sans-serif';
  const txt = (c, s, x, y, size, color = B, o = {}) => UI.text(c, s, x, y, { size, weight: 600, color, align: 'center', font: F, spacing: -size * 0.035, ...o });
  // palabras que suben una tras otra
  const frase = (c, lineas, y, size, t, t0, color, paso = 0.07) => lineas.forEach((l, i) => { const k = expo((t - t0 - i * paso) / 0.45); if (t < t0 + i * paso) return; c.save(); c.beginPath(); c.rect(0, y + i * size * 1.08 - size * 0.95, W, size * 1.25); c.clip(); txt(c, l, CX, y + i * size * 1.08 + (1 - k) * size * 0.6, size, color); c.restore(); });
  const rr = (c, x, y, w, h, r, f) => { c.beginPath(); c.roundRect(x, y, w, h, r); c.fillStyle = f; c.fill(); };
  const fondo = (c, f) => { c.fillStyle = f; c.fillRect(-200, -200, W + 400, H + 400); };
  const luz = (c, x, y, r, a) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(255,255,255,${a})`); g.addColorStop(0.45, `rgba(255,255,255,${a * 0.3})`); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(-200, -200, W + 400, H + 400); };
  const camara = (c, z, fn, dx = 0, dy = 0) => { c.save(); c.translate(CX + dx, H * 0.46 + dy); c.scale(z, z); c.translate(-CX, -H * 0.46); fn(); c.restore(); };
  const sacude = (t, t0, a) => (t < t0 ? 0 : a * Math.exp(-(t - t0) * 9) * Math.cos((t - t0) * 70));
  // cortina metalica; "pie" es la altura de su borde inferior
  function cortina(c, pie, claro = 1) {
    c.save(); c.beginPath(); c.rect(-200, -200, W + 400, pie + 200); c.clip();
    const h = 74, o = ((pie % h) + h) % h;
    for (let y = o - h * 4; y < pie; y += h) { const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, '#3d3d40'); g.addColorStop(0.35, '#29292b'); g.addColorStop(0.9, '#141415'); g.addColorStop(0.92, '#050505'); g.addColorStop(1, '#0a0a0a'); c.fillStyle = g; c.fillRect(-200, y, W + 400, h + 1); }
    const v = c.createLinearGradient(0, 0, W, 0); v.addColorStop(0, `rgba(0,0,0,${0.8 * claro})`); v.addColorStop(0.5, 'rgba(0,0,0,.08)'); v.addColorStop(1, `rgba(0,0,0,${0.8 * claro})`); c.fillStyle = v; c.fillRect(-200, -200, W + 400, H + 400);
    c.restore(); c.fillStyle = '#6e6e73'; c.fillRect(-200, pie - 26, W + 400, 26); c.fillStyle = '#d2d2d7'; c.fillRect(-200, pie - 26, W + 400, 4);
  }
  function burbuja(c, s, x, y, size, yo, k, inv, maxW = 620) {
    // yo: responde el negocio (derecha)
    c.font = `500 ${size}px ${F}`; const L = []; let l = ''; for (const p of s.split(' ')) { const q = l ? l + ' ' + p : p; if (c.measureText(q).width > maxW && l) { L.push(l); l = p; } else l = q; } L.push(l);
    const w = Math.max(...L.map((q) => c.measureText(q).width)) + size * 1.5, h = L.length * size * 1.28 + size * 0.95, x0 = yo ? x - w : x;
    c.save(); c.translate(yo ? x : x, y + h); c.scale(k, k); c.translate(-x, -y - h); c.globalAlpha *= cl(k * 1.4);
    rr(c, x0, y, w, h, Math.min(h / 2, size * 1.15), inv ? (yo ? B : '#2c2c2e') : (yo ? T1 : '#e5e5ea'));
    L.forEach((q, i) => UI.text(c, q, x0 + size * 0.75, y + size * 1.4 + i * size * 1.28, { size, weight: 500, color: inv ? (yo ? T1 : B) : (yo ? '#fff' : T1), align: 'left', font: F, spacing: -size * 0.02 }));
    c.restore(); return h;
  }
  const puntos = (c, x, y, t, col = '#e5e5ea') => { rr(c, x, y, 150, 82, 41, col); for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(x + 45 + i * 30, y + 41 - 9 * Math.max(0, Math.sin(t * 9 - i * 0.8)), 10, 0, 7); c.fillStyle = '#6e6e73'; c.fill(); } };
  function telefono(c, x, y, w, h, enc, dentro) {
    c.save(); c.shadowColor = `rgba(255,255,255,${0.45 * enc})`; c.shadowBlur = 150; rr(c, x - 22, y - 22, w + 44, h + 44, 110, '#8e8e93'); c.restore();
    rr(c, x - 18, y - 18, w + 36, h + 36, 106, '#050505'); c.save(); c.beginPath(); c.roundRect(x, y, w, h, 88); c.clip(); c.fillStyle = '#fff'; c.fillRect(x, y, w, h);
    c.fillStyle = B; c.fillRect(x, y, w, 170); c.fillStyle = '#d2d2d7'; c.fillRect(x, y + 170, w, 2);
    UI.text(c, 'Tu negocio', x + 44, y + 138, { size: 34, weight: 600, color: T1, align: 'left', font: F }); UI.text(c, '3:07 a. m.', x + w - 44, y + 138, { size: 34, weight: 600, color: T1, align: 'right', font: F });
    dentro(); c.restore(); rr(c, x + w / 2 - 95, y + 26, 190, 52, 26, '#000');
  }
  const PH = { w: 640, h: 960, x: CX - 320, y: 610 };
  function reloj(c, t) { fondo(c, N); luz(c, CX, 840, 900, 0.1); camara(c, 1 + t * 0.035, () => { const y = 900; txt(c, '3', CX - 270, y, 390); c.globalAlpha = t % BEAT < BEAT / 2 ? 1 : 0.25; txt(c, ':', CX - 116, y - 22, 390); c.globalAlpha = 1; txt(c, '07', CX + 148, y, 390); txt(c, 'de la mañana', CX, y + 130, 66, G2, { weight: 500 }); }); }
  function cierre(c, t) { camara(c, 1.02 + (t - ev.slam) * 0.012, () => { cortina(c, H + 40); luz(c, CX, 840, 760, 0.13); frase(c, ['Tu negocio', 'ya cerró.'], 830, 152, t, ev.slam - 0.35, B, 0.02); }, 0, sacude(t, ev.slam, 34)); }
  function mensaje(c, t) {
    const a = t - ev.msg, z = mix(1, 1.09, cl((t - ev.msg) / (ev.drop - ev.msg))), osc = cl((t - ev.silencio) / 0.12);
    camara(c, z, () => { cortina(c, H + 40); luz(c, CX, PH.y + 420, 1050, 0.5 * (1 - osc * 0.8)); telefono(c, PH.x, PH.y + (1 - pop(a / 0.3 + 0.55)) * 260, PH.w, PH.h, 1 - osc, () => { burbuja(c, '¿Tienen cita mañana?', PH.x + 36, PH.y + 225, 46, 0, pop(a / 0.25 + 0.4)); if (t > ev.duda) puntos(c, PH.x + PH.w - 186, PH.y + 375, t, '#d2d2d7'); }); });
    if (osc) { c.fillStyle = `rgba(0,0,0,${osc * 0.55})`; c.fillRect(0, 0, W, H); }
    if (t < ev.duda) frase(c, ['Un cliente', 'te escribe.'], 330, 122, t, ev.msg, B); else frase(c, ['¿Quién', 'contesta?'], 330, 122, t, ev.duda, B);
  }
  function contesta(c, t) {
    const a = t - ev.drop; fondo(c, '#fff'); camara(c, mix(1.09, 1.0, expo(a / 0.6)), () => telefono(c, PH.x, PH.y, PH.w, PH.h, 0, () => { burbuja(c, '¿Tienen cita mañana?', PH.x + 36, PH.y + 225, 46, 0, 1); burbuja(c, 'Sí. Tengo a las 11:00 y a las 4:30. ¿Cuál te aparto?', PH.x + PH.w - 36, PH.y + 350, 46, 1, pop(a / 0.3 + 0.4), 0, 430); if (t > T(4, 2)) burbuja(c, '¡La de las 11:00!', PH.x + 36, PH.y + 610, 46, 0, pop((t - T(4, 2)) / 0.3 + 0.2)); if (t > T(4, 3)) burbuja(c, 'Listo, te espero.', PH.x + PH.w - 36, PH.y + 740, 46, 1, pop((t - T(4, 3)) / 0.3 + 0.2)); }), 0, sacude(t, ev.drop, 22));
    frase(c, ['Tu WhatsApp', 'contesta solo.'], 330, 122, t, ev.drop - 0.3, T1, 0.03);
  }
  function muchos(c, t) {
    fondo(c, N); luz(c, CX, 1000, 1000, 0.13); const q = S.burbujas.filter((b) => t >= b.t), u = k3((t - T(5, 1.2)) / 1.0);
    c.save(); c.beginPath(); c.rect(0, 480, W, H); c.clip(); c.translate(0, -u * 330); let y = 560; for (const b of q) y += burbuja(c, b.text, b.yo ? W - 90 : 90, y, 56, b.yo, pop((t - b.t) / 0.26 + 0.15), 1, 720) + 26; c.restore();
    const g = c.createLinearGradient(0, 440, 0, 600); g.addColorStop(0, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 440, W, 160); fr(c, t);
  }
  const fr = (c, t) => frase(c, ['A cualquier', 'hora.'], 300, 122, t, ev.muchos, B);
  const CY = 960;
  const D = {
    c1(c, t, k) { [-300, 0, 300].forEach((dx, i) => { const p = pop((t - ev.c1 - i * 0.09) / 0.3 + (i ? 0 : 0.4)), x = CX + dx; if (t < ev.c1 + i * 0.09) return; c.save(); c.translate(x, CY); c.scale(p, p); rr(c, -125, -125, 250, 250, 62, T1); c.strokeStyle = '#fff'; c.fillStyle = '#fff'; c.lineWidth = 15; c.lineCap = c.lineJoin = 'round';
      if (i === 0) { c.beginPath(); c.roundRect(-66, -66, 132, 132, 40); c.stroke(); c.beginPath(); c.arc(0, 0, 32, 0, 7); c.stroke(); c.beginPath(); c.arc(40, -40, 9, 0, 7); c.fill(); }
      if (i === 1) { c.beginPath(); c.moveTo(-42, -62); c.lineTo(62, 0); c.lineTo(-42, 62); c.closePath(); c.fill(); }
      if (i === 2) { c.beginPath(); c.arc(0, -18, 48, Math.PI * 0.86, Math.PI * 0.14); c.lineTo(0, 74); c.closePath(); c.stroke(); c.beginPath(); c.arc(0, -18, 14, 0, 7); c.fill(); } c.restore(); }); ['Instagram', 'TikTok', 'Google Maps'].forEach((s, i) => { if (t >= ev.c1 + i * 0.09) txt(c, s, CX + [-300, 0, 300][i], CY + 200, 44, '#6e6e73', { weight: 500, spacing: -1 }); }); },
    c2(c, t) { for (let i = 0; i < 9; i++) { const t0 = ev.c2 + i * 0.045, p = i < 3 ? 1 : pop((t - t0) / 0.28); if (t < t0 && i > 2) continue; const x = CX + (i % 3 - 1) * 268, y = CY - 60 + (Math.floor(i / 3) - 1) * 268; c.save(); c.translate(x, y); c.scale(p, p); rr(c, -124, -124, 248, 248, 30, ['#f5f5f7', '#48484a', '#8e8e93'][(i * 2 + Math.floor(i / 3)) % 3]); const osc = (i * 2 + Math.floor(i / 3)) % 3 === 1; c.fillStyle = osc ? '#d2d2d7' : T1; if (i % 3 === 0) { c.beginPath(); c.arc(0, -16, 48, 0, 7); c.fill(); rr(c, -60, 62, 120, 16, 8, c.fillStyle); } else if (i % 3 === 1) { rr(c, -76, -62, 152, 28, 14, c.fillStyle); rr(c, -76, -14, 110, 28, 14, c.fillStyle); rr(c, -76, 34, 70, 28, 14, c.fillStyle); } else { c.beginPath(); c.moveTo(-86, 66); c.lineTo(-26, -34); c.lineTo(14, 22); c.lineTo(42, -14); c.lineTo(88, 66); c.closePath(); c.fill(); } c.restore(); } },
    c3(c, t) { [-0.16, 0.13, -0.02].forEach((r, i) => { const t0 = ev.c3 + i * 0.1, p = expo((t - t0) / 0.4 + (i ? 0 : 0.25)); if (t < t0) return; c.save(); c.translate(CX + r * 520, mix(H + 500, CY + 20, p)); c.rotate(r * p); c.shadowColor = 'rgba(0,0,0,.35)'; c.shadowBlur = 50; c.shadowOffsetY = 20; rr(c, -260, -350, 520, 700, 18, ['#8e8e93', '#d2d2d7', T1][i]); c.shadowColor = 'transparent'; if (i === 2) { txt(c, 'GRAN', 0, -170, 118, '#fff'); txt(c, 'APERTURA', 0, -60, 84, '#fff', { spacing: -2 }); c.fillStyle = '#fff'; c.fillRect(-190, 0, 380, 5); txt(c, 'Este sábado', 0, 90, 60, '#d2d2d7', { weight: 500 }); rr(c, -170, 180, 340, 90, 45, '#fff'); txt(c, 'Te esperamos', 0, 240, 42, T1, { spacing: -1 }); } c.restore(); }); },
    c4(c, t) { const a = t - ev.c4, k = expo(a / 0.55 + 0.15); c.save(); c.translate(CX, CY); c.strokeStyle = '#48484a'; c.lineWidth = 3; c.globalAlpha = 1; for (const d of [-250, -125, 0, 125, 250]) { c.beginPath(); c.moveTo(-420 * k, d); c.lineTo(420 * k, d); c.moveTo(d, -420 * k); c.lineTo(d, 420 * k); c.stroke(); } c.lineWidth = 58; c.strokeStyle = B; c.lineCap = 'butt'; c.beginPath(); c.arc(0, 0, 221, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * k); c.stroke(); const p = pop((a - 0.08) / 0.3); if (a > 0.08) { c.scale(p, p); c.fillStyle = B; c.beginPath(); c.moveTo(0, -128); c.lineTo(118, 100); c.lineTo(52, 100); c.lineTo(0, -8); c.lineTo(-52, 100); c.lineTo(-118, 100); c.closePath(); c.fill(); } c.restore(); },
  };
  function servicios(c, t) { const n = t < ev.c2 ? 'c1' : t < ev.c3 ? 'c2' : t < ev.c4 ? 'c3' : 'c4', cla = n === 'c1' || n === 'c3', t0 = ev[n]; fondo(c, cla ? '#fff' : N); camara(c, 1 + 0.06 * Math.exp(-(t - t0) * 8) + (t - t0) * 0.03, () => D[n](c, t)); frase(c, [{ c1: 'Tus redes', c2: 'Publicaciones', c3: 'Tus flyers', c4: 'Tu logo' }[n]], 400, 148, t, t0 - 0.25, cla ? T1 : B); }
  function final(c, t) {
    const a = t - ev.abre, u = expo(a / 1.1 + 0.03); fondo(c, '#fff');
    LOGO.forEach((d, i) => { const t0 = ev.abre + 0.3 + i * 0.09, k = expo((t - t0) / 0.5); if (t < t0) return; c.save(); c.translate(CX - 440, 760); c.scale(880 / 520, 880 / 520); c.beginPath(); c.rect(-10, -2, 540, 104); c.clip(); c.translate(0, (1 - k) * 105); c.fillStyle = T1; c.fill(new Path2D(d)); c.restore(); });
    if (t > ev.marca) { c.globalAlpha = k3((t - ev.marca) / 0.4); txt(c, 'Automatizamos tu negocio.', CX, 1050, 74, T1); txt(c, 'Corporación de Automatizaciones Nacionales', CX, 1510, 36, '#6e6e73', { weight: 500, spacing: -0.4 }); txt(c, 'de México, Aguascalientes', CX, 1558, 36, '#6e6e73', { weight: 500, spacing: -0.4 }); c.globalAlpha = 1; }
    if (t > ev.precio) { const p = pop((t - ev.precio) / 0.35), l = 1 + 0.025 * Math.max(0, Math.sin((t - ev.precio) * Math.PI * 2)); c.save(); c.translate(CX, 1240); c.scale(p * l, p * l); rr(c, -300, -78, 600, 156, 78, T1); txt(c, 'Pide tu precio', 0, 23, 66, '#fff'); c.restore(); }
    if (u < 0.999) { const pie = mix(H + 40, -60, u); const g = c.createLinearGradient(0, pie, 0, pie + 260); g.addColorStop(0, 'rgba(0,0,0,.35)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, pie, W, 260); cortina(c, pie, 0.5); }
  }
  globalThis.Studio.film({ fadeOut: 0, post: { paper: 0, vignette: 0, grain: 0 }, draw(c, t) {
    if (t < ev.slam) { reloj(c, t); const k = cl((t - (ev.slam - 0.3)) / 0.3); if (k > 0) cortina(c, k * k * H * 0.62); }
    else if (t < ev.msg) cierre(c, t); else if (t < ev.drop) mensaje(c, t); else if (t < ev.muchos) contesta(c, t); else if (t < ev.c1) muchos(c, t); else if (t < ev.abre) servicios(c, t); else final(c, t);
  } });
})();
