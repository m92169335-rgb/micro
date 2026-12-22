// El taller: compra colores, silbatos, vagones y mejoras, y míralos en el tren antes de pagar.
import { THREE, V3, G, clima, $, hacia, lerp, clamp } from './nucleo.js';
import { J, guarda, heroe } from './juego.js'; import { bolsa, gasta } from './boletos.js';
import * as T from './tren.js'; import * as C from './cabina.js'; import * as S from './sonido.js'; import { punto, rumbo } from './via.js';
const { tren } = T;
// v: cámara [avance sobre el tren, distancia al lado, altura, avance de la mira, altura de la mira]
export const CAT = [
  { id: 'color', t: 'Colores', l: [
    { id: 'verde', n: 'Verde', d: 'El color de tu abuelo', p: 0, c: null, m: '#1f4a38' }, { id: 'azul', n: 'Azul noche', d: 'Elegante, como el cielo', p: 30, c: '#152d5c', m: '#1d3f7a' }, { id: 'vino', n: 'Rojo vino', d: 'Se ve desde lejos en la nieve', p: 30, c: '#8c1f2b', m: '#8c1f2b' }, { id: 'lavanda', n: 'Lavanda', d: 'Como los campos de Francia', p: 40, c: '#7b62b5', m: '#7b62b5' }, { id: 'oro', n: 'Dorado', d: 'Para un maquinista de lujo', p: 70, c: '#94660f', m: '#c08a24' }], v: [13, 13, 4.4, -4, 2] },
  { id: 'silbato', t: 'Silbatos', l: [
    { id: 'clasico', n: 'Clásico', d: 'El de siempre', p: 0, r: [1] }, { id: 'barco', n: 'Barco', d: 'Grave y fuerte, como un barco', p: 15, r: [.6, .75] }, { id: 'pajaro', n: 'Pajarito', d: 'Agudo y juguetón', p: 15, r: [1.5, 1.9] }, { id: 'coro', n: 'Coro', d: 'Tres notas a la vez', p: 30, r: [.8, 1, 1.26] }], v: [4.5, 6.2, 4.6, -.8, 3.2] },
  { id: 'vagon', t: 'Vagones', varios: true, l: [
    { id: 'cocina', n: 'Vagón cocina', d: 'Los pasajeros se contentan al doble de rápido', p: 60, v: [-35, 17, 4.4, -42.2, 2.1] }, { id: 'mirador', n: 'Mirador de cristal', d: 'Cada premio trae 3 boletos más, y adentro se ve todo el paisaje', p: 80, v: [-48, 17, 5.2, -55, 2.2] }] },
  { id: 'mejora', t: 'Mejoras', varios: true, l: [
    { id: 'frenos', n: 'Frenos finos', d: 'Frena en menos espacio y sin asustar', p: 40, v: [4.6, 5.2, 1.5, 0, .9] }, { id: 'caldera', n: 'Caldera grande', d: 'Más fuerza y el carbón dura el doble', p: 50, v: [6, 6, 3.4, .8, 2.2] }, { id: 'faro', n: 'Faro potente', d: 'Alumbra mucho más en niebla y túneles', p: 30, v: [13, 6, 3, 2, 2.6], noche: true }] }];
const busca = id => { for (const g of CAT) for (const o of g.l) if (o.id === id) return [g, o]; };
export const mio = { tengo: ['verde', 'clasico'], color: 'verde', silbato: 'clasico', vagon: [], mejora: [], ...guarda.lee().taller };
const guardaMio = () => guarda.pon({ taller: mio });
const TONO = { cocina: '#c2761f', mirador: '#33608a' };
const vagones = () => ['cocina', 'mirador'].filter(n => mio.vagon.includes(n));
let ultC = 'x';
const ponColor = id => { const k = id + Object.keys(T.extras).join(); if (ultC === k) return; ultC = k; T.pinta(busca(id)[1].c, Object.keys(T.extras).map(n => [T.extras[n], TONO[n]])); };
function efectos() {
  const m = n => mio.mejora.includes(n), v = n => mio.vagon.includes(n); S.tonos(busca(mio.silbato)[1].r); tren.frenos = m('frenos') ? 1.4 : 1; tren.motor = m('caldera') ? 1.22 : 1; tren.ahorro = m('caldera') ? .5 : 1; J.brusco = m('frenos') ? 2.0 : 1.42; J.faroK = m('faro') ? 1.8 : 1; J.mimo = v('cocina') ? 2 : 1;
}
export async function aplica() { await T.engancha(vagones()); ponColor(mio.color); efectos(); T.coloca(J.t); }
/* ---------- la pantalla ---------- */
let sel = null, gr = CAT[0], antes = null, t = 0, giro = 0, cp = null, cm = null, prueba = null, alCerrar = null, ocupado = 0;
const puesto = (g, o) => g.varios ? mio[g.id].includes(o.id) : mio[g.id] === o.id, tengo = o => mio.tengo.includes(o.id);
const el = $('#taller'), boton = $('#tComprar');
function dibuja() {
  $('#tTabs').replaceChildren(...CAT.map(g => { const b = document.createElement('button'); b.textContent = g.t; b.className = g === gr ? 'on' : ''; b.setAttribute('aria-pressed', g === gr); b.onclick = () => { S.fx.clic(); gr = g; elige(g.l.find(o => puesto(g, o)) || g.l[0], true); }; return b; }));
  $('#tLista').replaceChildren(...gr.l.map(o => { const b = document.createElement('button'); b.className = 'cosa' + (o === sel ? ' on' : ''); b.setAttribute('aria-pressed', o === sel); b.innerHTML = `${o.m ? `<i style="background:${o.m}"></i>` : ''}<span><b>${o.n}</b><small>${o.d}</small></span><em>${puesto(gr, o) ? 'Puesto' : tengo(o) ? 'Tuyo' : o.p + ' <svg viewBox="0 0 24 24"><use href="#iBol"/></svg>'}</em>`; b.onclick = () => elige(o); return b; }));
  $('#tLista .on')?.scrollIntoView({ block: 'nearest' });
  const f = sel.p - bolsa.n, ya = tengo(sel), pu = puesto(gr, sel); boton.disabled = pu && !gr.varios || !ya && f > 0; boton.textContent = !ya ? f > 0 ? `Te faltan ${f} boletos` : `Comprar por ${sel.p} boletos` : pu ? gr.varios ? 'Quitar' : 'Puesto' : 'Poner'; document.querySelectorAll('.bolN').forEach(e => e.textContent = bolsa.n);
}
/** Enseña en el tren lo que se está viendo, aunque todavía no sea tuyo. */
async function muestra() {
  const n = ++ocupado, l = vagones(); if (gr.id === 'vagon' && !l.includes(sel.id)) l.push(sel.id); l.sort(); if (l.join() !== muestra.l) { await T.engancha(l); if (n !== ocupado || !antes) return; muestra.l = l.join(); }
  ponColor(gr.id === 'color' ? sel.id : mio.color); tren.v = 0; T.coloca(0); if (gr.id === 'vagon') prueba = l.indexOf(sel.id); C.M.faro = sel.noche ? 1 : 0; G.hora.value = sel.noche ? 2 : .35; clima.niebla = sel.noche ? .25 : 0; clima.bruma = 0; J.faroK = sel.noche ? 1.8 : 1;
}
let tS = 0; function elige(o, calla) { sel = o; if (gr.id === 'silbato' && !calla) { S.jala(false); S.tonos(o.r); S.jala(true); tren.silbando = 1; clearTimeout(tS); tS = setTimeout(() => { S.jala(false); tren.silbando = 0; }, 1300); } else S.fx.clic(); dibuja(); muestra(); }
boton.onclick = () => { const o = sel; if (!tengo(o)) { if (!gasta(o.p)) return; mio.tengo.push(o.id); S.fx.logro(); if (gr.varios) mio[gr.id].push(o.id); else mio[gr.id] = o.id; } else if (gr.varios) { S.fx.uno('palanca'); const l = mio[gr.id], i = l.indexOf(o.id); i < 0 ? l.push(o.id) : l.splice(i, 1); } else { S.fx.uno('palanca'); mio[gr.id] = o.id; } guardaMio(); efectos(); dibuja(); muestra(); };
const lz = el.querySelector('#tMira'); let ag = null; lz.addEventListener('pointerdown', e => { ag = e.clientX; lz.setPointerCapture(e.pointerId); }); lz.addEventListener('pointermove', e => { if (ag === null) return; giro = clamp(giro - (e.clientX - ag) * .006, -.75, .75); ag = e.clientX; }); lz.addEventListener('pointerup', () => ag = null); lz.addEventListener('pointercancel', () => ag = null);
export function abre(fin) {
  if (antes) return; alCerrar = fin; S.pausaAudio(false); S.calla(); const H = heroe.g; antes = { s: tren.s, v: tren.v, sil: tren.silbando, hora: G.hora.value, cueva: G.cueva.value, nev: G.nevada.value, llu: G.lluvia.value, pol: G.polvo.value, nie: clima.niebla, bru: clima.bruma, noc: clima.noche, nub: clima.nub, faro: C.M.faro, cine: J.cine, sCine: J.sCine, foco: J.focoCine, radio: J.radioCine, negro: J.negro, blanco: J.blanco, expo: J.expo, tie: J.tiembla, tt: tren.tiembla, rol: J.rol, hv: H.visible };
  tren.s = 330; tren.v = 0; tren.tiembla = J.tiembla = J.negro = J.blanco = 0; J.expo = 1; G.cueva.value = G.nevada.value = G.lluvia.value = G.polvo.value = clima.noche = 0; clima.nub = .4; J.sCine = 330; J.radioCine = 34; J.salto = true; t = 0; giro = 0; cp = null; muestra.l = null; document.body.classList.add('entaller'); el.classList.add('on');
  J.taller = dt => { t += dt; G.tiempo.value += dt; if (tren.silbando) T.vapor(dt, 0); T.mueveHumo(dt, V3(1, 0, .4)); }; J.cine = (_, dt) => camara(dt); gr = CAT[0]; elige(gr.l.find(o => puesto(gr, o)), true);
}
function camara(dt) {
  const q = [...(sel.v || gr.v)]; if (gr.id === 'vagon') { const b = -42.2 - 13.3 * Math.max(0, prueba ?? 0), d = q[0] - q[3]; q[3] = b; q[0] = b + d; } const alto = innerHeight > innerWidth, tapa = alto ? 0 : $('#tPanel').offsetWidth / innerWidth, m = punto(330 + q[3], V3(), 0, q[4]), r = rumbo(330), a = Math.atan2(q[1], q[0] - q[3]) + giro + Math.sin(t * .25) * .07, D = Math.hypot(q[1], q[0] - q[3]) * (alto ? 1.45 : 1 + Math.max(0, tapa - .3) * 1.5), x = Math.cos(a) * D, z = Math.sin(a) * D, p = V3(m.x + Math.cos(r) * x - Math.sin(r) * z, m.y + q[2] - q[4] + (alto ? 1 : 0), m.z + Math.sin(r) * x + Math.cos(r) * z);
  // el panel tapa una parte: se corre la mira para que el tren quede en lo que se ve
  const f = V3().subVectors(m, p), l = f.length(); if (alto) m.y -= l * .27; else { const s = V3(-f.z, 0, f.x).normalize(); m.addScaledVector(s, l * .404 * innerWidth / innerHeight * tapa); }
  if (!cp) { cp = p; cm = m; } else { const k = 1 - Math.exp(-5 * (dt || .02)); cp.lerp(p, k); cm.lerp(m, k); } J.focoCine = punto(330 + q[3]); return { p: cp, m: cm, f: 44 };
}
async function cierra() {
  if (!antes) return; clearTimeout(tS); S.jala(false); S.fx.clic(); const a = antes; antes = null; ocupado++; J.taller = null; el.classList.remove('on'); document.body.classList.remove('entaller');
  Object.assign(tren, { s: a.s, v: a.v, silbando: 0, tiembla: a.tt }); G.hora.value = a.hora; G.cueva.value = a.cueva; G.nevada.value = a.nev; G.lluvia.value = a.llu; G.polvo.value = a.pol; Object.assign(clima, { niebla: a.nie, bruma: a.bru, noche: a.noc, nub: a.nub }); C.M.faro = a.faro; Object.assign(J, { cine: a.cine, sCine: a.sCine, focoCine: a.foco, radioCine: a.radio, negro: a.negro, blanco: a.blanco, expo: a.expo, tiembla: a.tie, rol: a.rol, salto: true }); heroe.g.visible = a.hv; await aplica(); alCerrar?.();
}
$('#tCerrar').onclick = cierra; addEventListener('keydown', e => { if (antes && e.code === 'Escape') { e.stopImmediatePropagation(); cierra(); } }, true);
export const abierto = () => !!antes;
