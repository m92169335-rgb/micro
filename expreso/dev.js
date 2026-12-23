// Modo desarrollador: se abre con contraseña desde la portada o la pausa y sirve en los ocho lugares.
// Aquí solo está la huella de la contraseña, no la contraseña.
const HUELLA = 'de48d2480534b6748c1e8609bcc3d8245b34585a8ca688e584424575c55079f9', EP = !!document.querySelector('#ui'), $ = s => document.querySelector(s), lee = k => { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch { return {}; } }, pon = (k, o) => { try { localStorage.setItem(k, JSON.stringify(o)); } catch { } };
const LUG = [['Suiza', ['El pueblo', 'En el tren', 'La cima']], ['Francia', ['Valfroid', 'En el tren', 'La lavanda']], ['España', ['Llegada', 'La carta', 'La avalancha', 'Famoso']], ['París', ['Al aeropuerto', 'Abordar', 'Pilotar']], ['Tokio', ['Deportivo rojo', 'Tren a 1000 km/h', 'Millonario']], ['Ibiza', ['El yate', 'La carrera', 'El rescate', 'La fiesta']], ['Bajo el mar', ['Salida', 'El volcán', 'La ballena', 'Última recta']], ['Los Ángeles', ['La estrella', 'El salto', 'La persecución', 'Gran final']]];
let abierto = lee('expresoDev').ok === 1, J, E, X, V, era = false, orig = null; const P = { vel: 1, ritmo: 1, hora: 0, inv: false, sinUI: false }, mios = {};

const css = document.createElement('style'); css.textContent = `
#dev{position:fixed;inset:0;z-index:95;display:none;place-items:center;background:#08131cd9;padding:12px;overflow:auto;touch-action:pan-y;font-family:"Josefin Sans",sans-serif}#dev.on{display:grid}
#dev>div{width:min(860px,100%);max-height:100%;overflow:auto;background:#f4f8fb;color:#12293b;border-radius:8px;padding:20px;touch-action:pan-y}#dev>div.clave{width:min(330px,100%);display:grid;gap:12px;text-align:center;padding:18px 22px}
#dev h2{font-size:28px;line-height:1.1;margin:0}#dev h3{font-size:18px;line-height:1.2;margin:20px 0 8px}#dev header{display:flex;justify-content:space-between;align-items:center;gap:12px}
#dev button{font:600 16px/1.15 "Josefin Sans",sans-serif;min-height:46px;padding:11px 12px 7px;border:0;border-radius:5px;background:#12293b;color:#fff;cursor:pointer}#dev button:disabled{opacity:.35;cursor:default}#dev button.si{background:#e8b04a;color:#12293b}#dev button.rojo{background:#c8282f}#dev button.li{background:#dbe5ec;color:#12293b}#dev button:focus-visible{outline:3px solid #1c62d6;outline-offset:2px}
#dev .g{display:grid;grid-template-columns:repeat(auto-fill,minmax(142px,1fr));gap:8px}#dev .pais{display:grid;grid-template-columns:104px 1fr;gap:8px 12px;align-items:center;padding:8px 0;border-top:1px solid #12293b22}#dev .pais b{font-size:17px}#dev .pais div{display:flex;flex-wrap:wrap;gap:6px}#dev .pais button{font-size:15px;padding-inline:11px;min-height:44px}
#dev .seg{display:grid;grid-template-columns:104px 1fr;gap:12px;align-items:center;margin-bottom:8px}#dev .seg div{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;gap:6px}#dev .seg button{padding-inline:4px}
#dev p{font-size:15px;line-height:1.4;margin:6px 0 0;color:#41566a}#dev .pun{display:flex;justify-content:center;gap:11px;height:18px}#dev .pun i{width:15px;height:15px;border-radius:50%;border:2px solid #12293b}#dev .pun i.on{background:#12293b}#dev .mal .pun i{border-color:#c8282f}#dev .tecl{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}#dev .tecl button{font-size:22px;min-height:50px}#dev .clave p{min-height:1.4em;margin:0}#dev .mal p{color:#c8282f;font-weight:700}
#devB{position:fixed;z-index:24;left:calc(172px + env(safe-area-inset-left));top:calc(14px + env(safe-area-inset-top));height:44px;min-width:50px;border:0;border-radius:4px;background:#e8b04a;color:#12293b;font:700 15px/1 "Josefin Sans",sans-serif;padding:4px 9px 0;cursor:pointer;display:none}#devB.on{display:block}.tactil #devB{left:calc(138px + env(safe-area-inset-left))}#devB#devB.vieja{left:calc(14px + env(safe-area-inset-left));top:calc(64px + env(safe-area-inset-top))}
#devT{position:fixed;z-index:46;right:calc(16px + env(safe-area-inset-right));top:calc(16px + env(safe-area-inset-top));border:0;border-radius:4px;background:#0c1c29b8;color:#fff;font:600 15px/1 "Josefin Sans",sans-serif;min-height:44px;padding:4px 14px 0;cursor:pointer;display:none}#devT.on{display:block}
.sinUI #ui>:not(.capa),.sinUI .hud,.sinUI #pausaB,.sinUI #cuenta,.sinUI #meta,.sinUI #marca,.sinUI #bol,.sinUI #premio,.sinUI #aviso,.sinUI #accion,.sinUI #palanca,.sinUI #encab{opacity:0!important}.sinUI #devB{opacity:0}
@media(max-width:560px){#dev>div{padding:16px 14px}#dev .pais,#dev .seg{grid-template-columns:1fr;gap:5px}}@media(max-height:430px){#dev>div.clave{grid-template-columns:1fr 1.2fr;width:min(560px,100%);align-items:center}#dev .clave .tecl{grid-column:2;grid-row:1/6}}`; document.head.append(css);
const el = (t, x = '', c = '') => { const e = document.createElement(t); if (x) e.textContent = x; if (c) e.className = c; return e; }, bo = (x, f, c = '') => { const b = el('button', x, c); b.type = 'button'; b.addEventListener('click', e => { e.stopPropagation(); f(b); }); return b; };
const raiz = el('div'); raiz.id = 'dev'; raiz.setAttribute('role', 'dialog'); raiz.setAttribute('aria-label', 'Modo desarrollador'); const bDev = bo('DEV', () => P.sinUI ? (P.sinUI = false, pinta()) : abre()); bDev.id = 'devB'; bDev.setAttribute('aria-label', 'Abrir el panel de desarrollador'); const bTit = bo('', () => abre()); bTit.id = 'devT';
for (const e of ['pointerdown', 'pointerup', 'touchstart', 'wheel']) for (const q of [raiz, bDev, bTit]) q.addEventListener(e, v => v.stopPropagation(), { passive: true });

/* ---------- abrir y cerrar ---------- */
const titulo = () => EP ? J.titulo : J.modo === 'titulo', audio = v => EP ? E.S.pausa(v) : E.S.pausaAudio(v);
function abre() { era = J.pausa; if (!titulo() && !era) { J.pausa = true; audio(true); } raiz.classList.add('on'); abierto ? panel() : clave(); }
function cierra() { raiz.classList.remove('on'); if (!titulo() && !era) { J.pausa = false; audio(false); } pinta(); }
/** Cierra el panel y también el menú de pausa: para usar un poder ya mismo. */
const alJuego = () => { $(EP ? '#pau' : '#pausa').classList.remove('on'); era = false; cierra(); };
let tecla = null; addEventListener('keydown', e => { if (!raiz.classList.contains('on')) return; e.stopImmediatePropagation(); if (e.key === 'Escape') return cierra(); if (tecla && (/^\d$/.test(e.key) || e.key === 'Backspace')) { e.preventDefault(); tecla(e.key); } }, true);
function clave() {
  let n = ''; const c = el('div', '', 'clave'), h = el('h2', 'Modo desarrollador'), pu = el('div', '', 'pun'), p = el('p', 'Escribe la contraseña'), t = el('div', '', 'tecl'); p.setAttribute('role', 'status'); for (let i = 0; i < 6; i++) pu.append(el('i'));
  const ve = () => [...pu.children].forEach((q, i) => q.classList.toggle('on', i < n.length)); tecla = async k => { if (n.length >= 6) return; c.classList.remove('mal'); p.textContent = 'Escribe la contraseña'; n = k === 'Backspace' ? n.slice(0, -1) : n + k; ve(); if (n.length < 6) return; const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('expreso·' + n)), x = [...new Uint8Array(d)].map(b => b.toString(16).padStart(2, '0')).join(''); if (x === HUELLA) { tecla = null; abierto = true; pon('expresoDev', { ok: 1 }); E.S.fx.logro?.(); pinta(); panel(); } else { c.classList.add('mal'); p.textContent = 'Contraseña incorrecta'; n = ''; ve(); } };
  for (const k of '123456789') t.append(bo(k, () => tecla?.(k), 'li')); const z = bo('Borrar', () => tecla?.('Backspace'), 'li'); z.style.fontSize = '16px'; t.append(z, bo('0', () => tecla?.('0'), 'li')); c.append(h, pu, p, t, bo('Cancelar', cierra)); raiz.replaceChildren(c);
}

/* ---------- viajar ---------- */
/** l: lugar 0-7; k: misión, o -1 para explorar sin misiones. */
function ir(l, k) {
  const v = lee('expreso1'); let h = '#mundo'; if (l > 1) { const g = lee('expresoMundo'), n = LUG[l][1].length; v.mundo = 'ep'; g.cap = l - 2; g.libre = k < 0 ? 1 : 0; g.paso = k < 0 ? n - 1 : k; pon('expresoMundo', g); } else if (l) { v.mundo = 'fr'; v.etF = k; v.llega = k ? 0 : 2; h = '#francia'; if (k === 1 && v.viajeF) v.viajeF.cp = 0; } else { v.mundo = 'ch'; v.etapa = k; v.llega = 0; h = '#suiza'; if (k === 1 && v.viajeS) v.viajeS.cp = 0; }
  pon('expreso1', v); try { history.replaceState(null, '', h); } catch { } location.reload();
}
const aqui = () => EP ? E.G.cap + 2 : /^#fr/.test(location.hash) || lee('expreso1').mundo === 'fr' && !/^#su/.test(location.hash) ? 1 : 0;
const mision = () => EP ? E.G.libre ? -1 : E.G.paso : (lee('expreso1')[aqui() ? 'etF' : 'etapa'] || 0);
function salta() { const l = aqui(), k = mision(), n = LUG[l][1].length; if (k >= 0 && k < n - 1) return ir(l, k + 1); if (EP && k >= 0) { const g = lee('expresoMundo'); (g.fin ||= []).includes(g.cap) || g.fin.push(g.cap); pon('expresoMundo', g); } l < 7 ? ir(l + 1, 0) : ir(k < 0 ? 0 : 7, k < 0 ? 0 : -1); }

/* ---------- poderes ---------- */
const libre = () => !titulo() && !J.quieto && !J.cine && !(EP && E.dg()), av = (t, s = 3) => X.aviso(t, s);
/** Sale de donde esté y queda a pie. */
const aPie = () => { if (EP) { if (J.modo !== 'pie') { const v = J.veh || J.tren; v.v = v.vx = v.vz = 0; E.bajar(true); } } else if (J.modo !== 'pie') { const q = E.Vi.punto(E.tren.s, E.V3(), 5); E.aPie(q.x, q.z, 0); } if (!EP) P.suelta = true; };
function vuelo() { if (J.vuela) { J.vuela = false; return alJuego(); } aPie(); J.vuela = true; if (EP) J.pos.y += 2; else E.pos.y += 2; alJuego(); av(EP ? 'Vuela hacia donde mires. Salta para subir' : 'Vuela hacia donde mires'); }
async function trae(t) {
  const M = E.M, T = V.T, p = (J.veh || J.tren || J.pos), x = p.x, z = p.z, w = J.veh?.yaw ?? J.tren?.yaw ?? J.yaw; let a = x, b = z; await M.biblioteca('ep_avion', 'ep_barcos', 'ep_mar', 'ep_balas'); if (t === 'moto' || t === 'yate') { const h = t === 'yate' ? 5 : 3; let ok = false; for (let r = 0; r < 2600 && !ok; r += 20) for (let i = 0; i < 24 && !ok; i++) { const s = i / 24 * 6.283; a = x + Math.cos(s) * r; b = z + Math.sin(s) * r; ok = [[0, 0], [18, 0], [-18, 0], [0, 18], [0, -18]].every(([c, d]) => V.alto(a + c, b + d) < T.agua - h && M.pisoEn(a + c, b + d, 5) < -1e8); } if (!ok) { alJuego(); return av('Aquí no hay agua para navegar'); } }
  aPie(); J.vuela = false; const cl = { avion: 'avion', moto: 'barco', yate: 'barco', sub: 'sub' }[t] || 'coche'; const v = mios[t] ||= cl === 'coche' ? X.coche(t, a, b, w, null, true) : X.suelto(cl, t, a, b, w, t === 'moto' ? '#ff9f43' : '#ffffff'); Object.assign(v, { x: a, z: b, yaw: w, v: 0, vx: 0, vz: 0, vy: 0, pi: 0, ro: 0, aire: false }); v.y = cl === 'barco' ? T.agua : V.suelo(a, b);
  if (t === 'avion') { v.y = V.alto(a, b) + 160; v.v = 75; v.aire = true; v.pista = (c, d) => Math.abs(V.alto(c + 25, d) - V.alto(c - 25, d)) + Math.abs(V.alto(c, d + 25) - V.alto(c, d - 25)) < 5; } if (t === 'sub') { v.y = Math.max(V.alto(a, b) + 14, p.y || -999); v.lim = 3700; v.o.scale.setScalar(.6); }
  J.noBajar = null; E.subir(v); alJuego(); av({ avion: 'Para aterrizar, baja despacio en un lugar plano', sub: 'Explora el fondo del mar' }[t] || 'Listo, es tuyo');
}
const LUZ = [null, { sol: [.5, .62, .42], col: [1, .95, .85], I: 4.7, cenit: [.11, .33, .72], hor: [.72, .82, .92], amb: .85, nubes: .35 }, { sol: [-.6, .24, .6], col: [1, .6, .36], I: 4, cenit: [.17, .15, .42], hor: [1, .5, .36], amb: 1.05, nubes: .5, noche: .7, expo: 1.1 }, { sol: [-.5, .6, .4], col: [.6, .7, 1], I: 1.7, cenit: [.02, .03, .09], hor: [.12, .12, .24], amb: 1.1, noche: 1, nubes: .3, estrellas: 1, disco: .7, expo: 1.2 }];
function hora(n) { if (EP) { if (!P.hora) orig = { ...V.AMB }; P.hora = n; V.ambiente(n ? { ...LUZ[n], niebla: orig.niebla } : orig); } else { const h = E.G.hora; if (!P.hora) orig = { h: h.value, n: E.clima.noche || 0 }; P.hora = n; h.value = n ? [0, .3, 1.15, 1.72][n] : orig.h; E.clima.noche = n ? +(n === 3) : orig.n; } }
/** Lo que hay que sostener en cada cuadro. */
function sosten() {
  if (EP) { const v = J.veh || J.tren, K = E.zona().prueba?.K; if (v) { if (v.ruta) { v.vm0 ??= v.vm; v.ac0 ??= v.ac; v.vm = v.vm0 * P.vel; v.ac = v.ac0 * P.vel; } else { v.d0 ??= v.d; if (v.dk !== P.vel) { v.dk = P.vel; v.d = P.vel === 1 ? v.d0 : { ...v.d0, vm: v.d0.vm * P.vel, ac: v.d0.ac * P.vel }; } } } if (P.inv && K && 'casco' in K) K.casco = 100; }
  else { if (P.inv) { J.animo = 100; J.sinLimite = true; } if (P.suelta) J.zona = null; if (P.hora) { E.G.hora.value = [0, .3, 1.15, 1.72][P.hora]; E.clima.noche = +(P.hora === 3); } }
}

/* ---------- panel ---------- */
function panel() {
  const c = el('div'), hd = el('header'), l0 = aqui(), k0 = mision(), y = raiz.firstChild?.scrollTop || 0; hd.append(el('h2', 'Modo desarrollador'), bo('Cerrar', cierra, 'rojo')); c.append(hd);
  const sec = t => { c.append(el('h3', t)); const g = el('div', '', 'g'); c.append(g); return g; }, seg = (t, op, v, f) => { const s = el('div', '', 'seg'), d = el('div'); op.forEach(([x, q]) => { const b = bo(x, () => { f(q); panel(); }, q === v ? 'si' : 'li'); b.setAttribute('aria-pressed', q === v); d.append(b); }); s.append(el('b', t), d); c.append(s); }, ok = libre();
  if (!titulo()) {
    let g = sec('Estás en ' + LUG[l0][0]); g.append(bo(k0 < 0 ? 'Ir al siguiente lugar' : 'Saltar esta misión', salta, 'rojo')); if (EP && !E.G.libre) g.append(bo('Explorar sin misiones', () => ir(l0, -1)));
    const pone = (x, f, si = true, on) => { const b = bo(x, f, on ? 'si' : ''); b.disabled = !si; g.append(b); };
    pone(J.vuela ? 'Dejar de volar' : 'Volar', vuelo, ok || J.vuela, J.vuela);
    if (EP) { pone('Más dinero: 100.000 €', () => { E.G.din += 1e5; X.guarda(); E.S.fx.moneda(); panel(); }); const mar = V.T.techo !== undefined; if (!mar) for (const q of E.zona().lugares || []) pone(q.n, () => { aPie(); J.vuela = false; J.noBajar = null; X.ponHeroe(q.x, q.z, q.yaw || 0); alJuego(); }, ok); g = sec('Traer un vehículo'); const h = !mar && V.T.agua != null; for (const [t, x, si] of [['deportivo', 'Deportivo', !mar], ['bus', 'Autobús', !mar], ['avion', 'Avión', !mar], ['moto', 'Moto de agua', h], ['yate', 'Yate', h], ['sub', 'Submarino', mar]]) if (si) pone(x, () => trae(t), ok); }
    else { pone('Más boletos: 500', async () => { const B = await import('./boletos.js'); B.bolsa.n += 500; B.gasta(0); E.S.fx.logro(); }); const K = E.K; for (const [x, s] of [[LUG[l0][1][0], 320], ['El viaducto', K.via0 - 30], ['El túnel', K.tun0 - 40], [LUG[l0][1][2], K.fin - 16]]) pone(x, () => { const q = E.Vi.punto(s, E.V3(), s === 320 || s > K.fin - 20 ? -8 : 6); P.suelta = true; J.vuela = false; E.aPie(q.x, q.z, E.Vi.rumbo(s)); alJuego(); }, ok); if (J.modo === 'pie' && P.suelta && k0 === 1) pone('Volver al tren', () => { J.vuela = false; E.aTren(1); alJuego(); }, ok); }
    if (!ok && !J.vuela) c.append(el('p', 'Lo gris se activa cuando termine la escena o el diálogo.'));
    c.append(el('h3', 'Poderes')); if (EP) seg('Velocidad', [['Normal', 1], ['×2', 2], ['×5', 5]], P.vel, v => { P.vel = J.vel = v; }); else seg('A pie', [['Normal', 1], ['×2', 2], ['×5', 5]], P.vel, v => { P.vel = J.vel = v; }); seg('Tiempo', [['Lento', .25], ['Normal', 1], ['Rápido', 2]], P.ritmo, v => { P.ritmo = J.ritmo = v; }); if (!EP || V.T.techo === undefined) seg('Hora', [['Original', 0], ['Día', 1], ['Tarde', 2], ['Noche', 3]], P.hora, hora);
    if (!EP || l0 === 6) seg('Invencible', [['No', false], ['Sí', true]], P.inv, v => { P.inv = v; if (!v && !EP) J.sinLimite = false; }); g = sec('Para grabar'); pone('Esconder la interfaz', () => { alJuego(); av('Para que regrese, toca donde estaba el botón DEV', 2.6); setTimeout(() => { P.sinUI = true; pinta(); }, 2800); });
  }
  c.append(el('h3', 'Viajar a cualquier misión')); LUG.forEach(([n, m], l) => { const r = el('div', '', 'pais'), d = el('div'); if (l > 1) { const f = l === l0 && k0 < 0; d.append(bo('Explorar', () => ir(l, -1), f ? 'si' : '')); } m.forEach((x, k) => d.append(bo(x, () => ir(l, k), l === l0 && k === k0 ? 'si' : 'li'))); r.append(el('b', n), d); c.append(r); });
  c.append(el('p', 'Viajar cambia tu punto guardado. Tu dinero, estrellas y boletos se quedan.')); const s = bo('Salir del modo desarrollador', () => { abierto = false; pon('expresoDev', {}); Object.assign(P, { vel: 1, ritmo: 1, inv: false }); J.vel = J.ritmo = 1; J.vuela = false; if (!EP) J.sinLimite = false; if (P.hora) hora(0); cierra(); }, 'li'); s.style.cssText = 'margin-top:14px;width:100%'; c.append(s); raiz.replaceChildren(c); c.scrollTop = y;
}
function pinta() { document.body.classList.toggle('sinUI', P.sinUI); bTit.textContent = abierto ? 'Desarrollador' : 'Modo desarrollador'; }
const vela = () => { const t = titulo(); bTit.classList.toggle('on', t && !document.body.classList.contains('entaller') && !$('.capa.on')); bDev.classList.toggle('on', abierto && !t && (!J.cine || P.sinUI) && !J.pausa); };

/* ---------- arranque ---------- */
const espera = setInterval(async () => {
  if (!window.__listo) return; clearInterval(espera); if (EP) { E = window.__ep; X = await import('./epico/juego.js'); V = await import('./epico/motor.js'); } else { E = window.__E; X = await import('./juego.js'); bDev.classList.add('vieja'); } J = E.J;
  document.body.append(raiz, bDev, bTit); const b = bo('Modo desarrollador', () => abre(), 'btn'); b.id = 'devP'; $(EP ? '#pSalir' : '#reinicia').after(b); (EP ? J.porCuadro : X.porCuadro).push(sosten); pinta(); setInterval(vela, 150); window.__dev = { P, abre, cierra, panel, ir, trae, hora, vuelo, salta, LUG };
}, 120);
