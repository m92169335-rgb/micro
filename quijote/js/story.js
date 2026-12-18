// Las aventuras, en el orden del libro de Cervantes (1605 y 1615).
// Cada aventura es una escena de maqueta: llegar, mirar dos veces, decidir.

export const ACTS = [
  { k: 'Primer acto', t: 'Quijote solo', s: 'Un hidalgo lee tantos libros de caballerías que decide hacerse caballero andante. Todavía no tiene escudero: tendrás que adivinar qué es de verdad cada cosa.' },
  { k: 'Segundo acto', t: 'Llega Sancho', s: 'Ahora tiene escudero. Mantén presionado su sombrero para ver el mundo como lo ve Sancho.' },
  { k: 'Tercer acto', t: 'El mundo le hace bromas', s: 'Todos han leído ya el libro de Don Quijote. Ahora son otros los que inventan gigantes. Mantén presionado el ojo para mirar detrás del truco.' },
];
export const ENDINGS = {
  v: { t: 'El caballero que soñaba', s: 'Don Quijote se despidió del camino mirando el horizonte. Y Sancho, por primera vez en su vida, vio un gigante en una nube. Ganó la Valentía.' },
  s: { t: 'El mejor amigo', s: 'Se sentaron juntos a la sombra del olivo. «La mejor aventura, Sancho, fue tener un amigo». Ganó la Sensatez.' },
  tie: { t: 'Cada uno con el sombrero del otro', s: 'Quedaron empatados, como dos buenos amigos: Sancho aprendió a soñar y Quijote aprendió a mirar. Y cada uno se puso el sombrero del otro.' },
};

/* ---------- escenarios y ayudantes ---------- */
function field(G, o = {}) {
  const { W, R, prop } = G;
  const x0 = o.x0 ?? -8, x1 = o.x1 ?? 24;
  prop(W.mountain(16, o.mh ?? 2.6, o.mc ?? '#a3865e'), x0 + 6, -9, { boil: false });
  prop(W.mountain(14, (o.mh ?? 2.6) * .7, '#8f7450'), x0 + 18, -8, { boil: false });
  prop(W.mountain(18, (o.mh ?? 2.6) * .85, '#9c7f58'), x0 + 30, -9.5, { boil: false });
  if (o.clouds !== false) for (let x = x0; x < x1; x += R(3.5, 5.5)) prop(W.cloud(R(.7, 1.2)), x, R(-7, -5), { y: R(4.2, 5.8) });
  for (let x = x0; x < x1; x += R(1.6, 3.2)) {
    const k = G.rnd();
    const z = G.rnd() < .5 ? R(-3.5, -1.6) : R(1.6, 2.6);
    if (k < .35) prop(W.olive(R(.7, 1.1)), x, z); else if (k < .65) prop(W.bush(R(.7, 1.3)), x, z); else if (k < .8) prop(W.rock(R(.5, 1)), x, z);
  }
}
// paredes de yeso para los interiores
function room(G, w = 16) {
  const { W, THREE } = G;
  W.mk(new THREE.BoxGeometry(w, 3.4, .2), G.M.plaster, G.E.world, 0, 1.7, -2.3);
  W.mk(new THREE.BoxGeometry(w, .2, .25), G.M.woodDark, G.E.world, 0, 3.3, -2.2);
  for (let x = -w / 2 + 1; x < w / 2; x += 2.2) if (G.rnd() < .5) W.mk(new THREE.BoxGeometry(.18, 3.2, .1), G.M.woodDark, G.E.world, x, 1.6, -2.15);
}
function QR(G, x, z = .4, f = 1) { const q = G.quijote(x, z, f), r = G.rocinante(x, z, f); G.mount(q, r); G.pose(q, 'lance'); return { q, r }; }
function SR(G, x, z = 1.1, f = 1) { const s = G.sancho(x, z, f), d = G.rucio(x, z, f); G.mount(s, d); G._companion = d; return { s, d }; }
async function ride(G, pair, x, sp) { const h = pair.r || pair.d; await G.walk(h, x, sp); }
// Acto 1: no hay Sancho; al final se ve un momento cómo era de verdad
async function reveal(G, txt) { await G.eyesTo(1); await G.narr(txt, 3.2); await G.wait(.3); await G.eyesTo(0); }
const guessOK = (G, i, good) => { if (i === good) { G.jar('s'); return true; } return false; };
const knight = { s: .95, w: .9, armor: true, hat: 'helmetFull', item: 'lance' };

export const STORY = [
/* ======================= PRIMER ACTO ======================= */
{
  id: 'biblioteca', act: 1, title: 'Un lugar de La Mancha', sub: 'Alonso Quijano lee tantos libros de caballerías que decide hacerse caballero.', map: [0.07, 0.8], mood: 's', wind: 0,
  async run(G) {
    const { W, prop, dual, THREE } = G;
    G.scene('interior', [0, 1.3, 7]);
    // empieza viendo la casa tal como es; con cada cosa que se pone, la ve más como en sus libros
    G.E.eyes.v = 1; G.E.eyes.target = 1;
    room(G);
    prop(W.bookshelf(2.6), -1.6, -1.6); prop(W.bookshelf(1.8), 1.4, -1.6);
    prop(W.table(1.3), .2, -.3); const ch = W.chair(); prop(ch, -.65, -.3, { ry: Math.PI / 2 });
    W.mk(W.cyl(.035, .035, .22, 10), G.paint('#f1e6c8', .6), G.E.world, .65, .92, -.4); W.mk(W.cyl(.07, .08, .03, 12), G.M.brass, G.E.world, .65, .82, -.4);
    W.mk(new THREE.ConeGeometry(.025, .08, 8), G.M.fire, G.E.world, .65, 1.08, -.4, false);
    const candle = new THREE.PointLight('#ffb35a', 2.5, 5, 1.5); candle.position.set(.6, 1.3, -.2); G.E.world.add(candle);
    // la puerta de la calle
    W.mk(W.box(1, 2, .08), G.M.woodDark, G.E.world, 4.4, 1, -2.15); W.mk(W.ell(.04, .04, .03), G.M.brass, G.E.world, 4.05, 1, -2.08);
    // 1) armadura: oxidada / dorada
    const armorS = new THREE.Group(), armorQ = new THREE.Group(), rusty = G.paint('#7a5a3e', .9);
    for (const [g, m] of [[armorS, rusty], [armorQ, G.M.gold]]) { W.mk(W.carve(W.ell(.22, .3, .16), .03), m, g, 0, 1.2, 0); W.mk(W.carve(W.ell(.13, .14, .13), .02), m, g, 0, 1.65, 0); W.mk(W.cyl(.03, .03, 1.1, 6), G.M.woodDark, g, 0, .55, 0); W.mk(W.cyl(.2, .22, .05, 12), G.M.woodDark, g, 0, .03, 0); }
    const armor = dual(armorQ, armorS, -3.2, -.9);
    // 2) yelmo: de cartón / de acero
    const helmS = new THREE.Group(), helmQ = new THREE.Group();
    W.mk(W.carve(W.box(.26, .22, .26), .02), G.paint('#b9a27a', .95), helmS, 0, .11, 0); W.mk(W.box(.2, .04, .02), G.M.black, helmS, 0, .12, .135);
    W.mk(W.carve(new THREE.SphereGeometry(.16, 16, 10, 0, Math.PI * 2, 0, Math.PI * .6), .004), G.M.tin, helmQ, 0, .02, 0); W.mk(W.cyl(.2, .2, .015, 18), G.M.tin, helmQ, 0, .04, 0);
    const helm = dual(helmQ, helmS, .2, -.3, { y: .82 });
    // 3) lanza: escoba / lanza con banderín
    const broom = new THREE.Group(); W.mk(W.cyl(.02, .02, 1.5, 6), G.M.woodRaw, broom, 0, .75, 0); W.mk(new THREE.ConeGeometry(.16, .35, 10), G.paint('#c9a65a', .95), broom, 0, .15, 0); broom.rotation.z = .12;
    const lanceQ = new THREE.Group(); W.mk(W.cyl(.02, .025, 1.9, 8), G.M.woodRaw, lanceQ, 0, .95, 0); W.mk(new THREE.ConeGeometry(.04, .18, 8), G.M.tin, lanceQ, 0, 1.98, 0); W.mk(new THREE.BoxGeometry(.3, .2, .01), G.cloth('#c8372d'), lanceQ, .16, 1.7, 0); lanceQ.rotation.z = .12;
    const lance = dual(lanceQ, broom, 3.1, -.8);
    // el gato que, en la imaginación, es un dragón
    const cat = W.cat('#3a3330'); cat.root.scale.setScalar(1.6);
    const dragon = new THREE.Group(); const dg = G.paint('#4a8a4a', .5);
    W.mk(W.carve(W.ell(.18, .15, .32), .02), dg, dragon, 0, .28, 0); W.mk(W.ell(.1, .09, .14), dg, dragon, 0, .42, .3);
    for (const k of [-1, 1]) { W.mk(W.ell(.018, .018, .015), G.M.bead, dragon, k * .05, .47, .4, false); const wg = W.mk(new THREE.ConeGeometry(.14, .3, 4), G.paint('#c8372d', .6), dragon, k * .2, .45, -.05); wg.rotation.z = k * -1.1; }
    W.mk(new THREE.ConeGeometry(.05, .4, 6), dg, dragon, 0, .25, -.42).rotation.x = -1.8;
    for (const [x, z] of [[-.1, .15], [.1, .15], [-.1, -.15], [.1, -.15]]) W.mk(W.cyl(.03, .03, .16, 6), dg, dragon, x, .08, z);
    dual(dragon, cat.root, 1.6, .9, { ry: -.6 });
    G.page(-1.6, -1.3, 'both', 2.25);
    const al = G.npc('Alonso Quijano', { s: 1.04, w: .74, headH: 1.32, headW: .8, nose: 1.6, noseW: .8, noseDown: true, beard: '#c9c1b4', beardL: 1.7, beardN: 12, mustache: '#c9c1b4', top: '#5a4a3a', bottom: '#4a3b2c', item: 'book', browAng: .3, smile: .4 }, -.55, -.1, 1);
    al.pitch = 150; G.pose(al, 'read'); al.y = .02;
    await G.narr('En un lugar de La Mancha vivía Alonso Quijano, que leía libros de caballeros de día y de noche.', 3);
    await G.say(al, '«…y el caballero venció al gigante de un solo golpe». ¡Basta de leer! ¡Yo también seré caballero andante!');
    G.W.setItem(al.P, false); G.pose(al, 'stand'); al.y = 0; al.z = .3; await G.hop(al, .3);
    // misión 1: armarse
    let got = 0;
    const up = msg => { got++; G.goal(`Arma a tu caballero: <b>${got} de 3</b>`); G.E.eyes.target = [1, .75, .25, 0][got]; G.toast(msg, 2200); G.dust(al.x, .8, al.z, 4, '#ffd27a'); };
    G.goal('Arma a tu caballero: <b>0 de 3</b>');
    await G.explore(al, [
      { x: -3.2, z: -.9, my: 2.15, onGet: () => { armor.visible = false; G.SFX.clang(); up('La armadura vieja de su bisabuelo… ¡reluciente!'); } },
      { x: .2, z: -.3, my: 1.4, onGet: () => { helm.visible = false; G.W.setHat(al.P, 'helmet'); up('Un yelmo de acero… (hecho de cartón)'); } },
      { x: 3.1, z: -.8, my: 2.45, onGet: () => { lance.visible = false; G.W.setItem(al.P, 'lance'); up('Una lanza… (¿o una escoba?)'); } },
    ], { minX: -3.6, maxX: 3.7, hint: G.TOUCH ? 'Mantén presionado ◂ o ▸ para caminar hasta las flechas doradas' : 'Camina con las flechas ← → hasta las flechas doradas' });
    G.E.eyes.target = 0; G.SFX.win();
    const q = G.quijote(al.x, al.z, al.facing); al.hidden = true; q.name = 'Alonso Quijano'; G.dust(q.x, .8, q.z, 10, '#ffd27a');
    G.goal(null);
    q.facing = -1; G.cam(q.x - 1, 1.4, 7.4);
    await G.say(q, '¡Mírenme! Armadura brillante, yelmo de acero… ¡Un caballero de verdad!');
    await G.narr('En la cabeza de Alonso, su casa ya parecía un castillo, y su gato, un dragón. Así empieza su locura.', 3.4);
    // misión 2: probar el yelmo
    G.goal('Prueba si el yelmo es fuerte');
    G.W.setItem(q.P, 'sword'); G.pose(q, 'sword');
    await G.timing({ title: '¡Golpe de prueba! Toca cuando la marca esté en lo dorado', tries: 2 });
    G.SFX.clang(); G.SFX.wood(); G.stars(q.x, 2.1, q.z); G.W.setHat(q.P, false); G.goal(null);
    await G.say(q, '¡Ay! Se partió en dos… Lo arreglaré con unas tiras de hierro. Y esta vez no lo pruebo.');
    G.W.setHat(q.P, 'helmet'); G.W.setItem(q.P, 'lance'); G.pose(q, 'lance');
    // misión 3: el nombre
    G.goal('Ponle nombre a tu caballero');
    const i = await G.quiz('¿Cómo se va a llamar el nuevo caballero?', ['Don Alonso el Lector', 'Don Quijote de la Mancha', 'El Caballero del Queso'], 1);
    if (i === 1) G.jar('s');
    G.goal(null); q.name = 'Don Quijote';
    await G.say(q, i === 1 ? '¡Don Quijote de la Mancha! Suena a caballero de verdad.' : 'Mmm… Mejor: ¡Don Quijote de la Mancha!');
    await G.say(q, 'Mi caballo flaco será Rocinante. Y mi dama, la sin par Dulcinea del Toboso.');
    // misión 4: salir a la aventura
    G.goal('Sal por la puerta a buscar aventuras');
    await G.explore(q, [{ x: 4, z: -1.2, my: 2.3 }], { minX: -3.6, maxX: 4.1, hint: G.TOUCH ? 'Camina con ▸ hasta la puerta' : 'Camina con → hasta la puerta' });
    G.goal(null);
    const ama = G.npc('El ama', { s: .82, w: 1.3, top: '#6a5a8a', skirt: '#3a3a5a', hat: 'kerchief', hatColor: '#efe9dc', apron: '#efe9dc', cheeks: true, pitch: 240, longHair: '#6a6a6a' }, 5.4, .4, -1);
    await G.walk(ama, 4.8, .14);
    await G.say(ama, '¡Señor Alonso! ¿Adónde va con esos fierros a medianoche? ¡Váyase a dormir!');
    const c = await G.choose([{ t: '¡Salir ahora mismo, de noche!', sub: 'Un caballero no espera', k: 'v' }, { t: 'Dormir y salir al amanecer', sub: 'Descansado', k: 's' }]);
    G.jar(c ? 's' : 'v');
    await G.say(q, c ? 'Tienes razón. Mañana al amanecer, Rocinante y yo saldremos a buscar aventuras.' : '¡Esta misma noche! Que nadie se entere. ¡Rocinante, en marcha!');
    G.pose(q, 'point');
    await G.wait(.8);
  },
},
{
  id: 'venta', act: 1, title: 'La venta que parecía castillo', sub: 'Quijote quiere que lo nombren caballero. ¿Quién mejor que el señor de un castillo?', map: [0.15, 0.66], mood: 'q', wind: .06,
  async run(G) {
    const { W, prop, dual } = G;
    G.scene('campo', [0, 1.4, 9]); field(G);
    const QA = QR(G, -2);
    dual(W.castle(), W.inn(), 10, -2.2);
    G.page(13, 1.6);
    await G.narr('Quijote cabalgó todo el día bajo el sol. Al atardecer vio algo a lo lejos.', 3.5);
    await G.walkSection(QA.q, 7);
    G.cam(9.5, 1.6, 10);
    await G.say(QA.q, '¡Un castillo con cuatro torres y puente levadizo! Ahí me nombrarán caballero.');
    const g = await G.quiz('¿Qué crees que es en realidad?', ['Un castillo de verdad', 'Una venta de camino, una posada', 'Una iglesia vieja'], 1);
    guessOK(G, g, 1);
    const vent = G.npc('El ventero', { s: .92, w: 1.6, belly: true, top: '#a07a4a', bottom: '#4a3b2c', apron: '#e9dfc8', hat: 'cap', mustache: '#2a1a10', cheeks: true, smile: 1, pitch: 130 }, 11, .8, -1);
    const m1 = G.npc('Una doncella', { s: .8, top: '#b9473a', skirt: '#6a4a3a', hat: 'kerchief', hatColor: '#e9c46a', longHair: '#3a2418', cheeks: true, pitch: 260 }, 12.2, .5, -1);
    const m2 = G.npc('Otra doncella', { s: .78, top: '#4a7a5a', skirt: '#5a3a2a', longHair: '#6a3a1a', cheeks: true, pitch: 280 }, 12.8, .9, -1);
    G.SFX.fanfare();
    await G.say(QA.q, '¡Una trompeta anuncia mi llegada! Y salen a recibirme dos hermosas doncellas.');
    await G.narr('(Era el porquero tocando su cuerno para juntar a los cerdos.)', 2.8);
    G.SFX.laugh(4); G.pose(m1, 'laugh'); G.pose(m2, 'laugh');
    await G.ticks(10); G.pose(m1, 'stand'); G.pose(m2, 'stand');
    await G.say(QA.q, '¡Oh, señor castellano! No me levantaré de aquí hasta que me arméis caballero.');
    G.pose(vent, 'shrug');
    await G.say(vent, '(Este hombre está loco… Le seguiré el juego.) ¡Claro que sí, señor caballero! Pero primero debe velar sus armas toda la noche.');
    // noche: velar las armas junto al pozo
    await G.fade(0); G.env('noche'); G.setMood('sad');
    G.dismount(QA.q, 1); QA.r.x = 7; G.pose(QA.q, 'lance');
    QA.q.x = 9.8; QA.q.z = 1; QA.q.facing = 1; vent.x = 12.6; m1.x = 14; m2.x = 14.6; G.cam(11, 1.4, 8);
    await G.fade(1);
    await G.narr('Quijote puso su armadura sobre el pozo del patio y se quedó cuidándola, de pie, toda la noche.', 3.5);
    const slips = await G.holdGame({ title: 'Vela tus armas toda la noche', secs: 4, label: 'Mantén presionado para no dormirte' });
    if (slips === 0) G.jar('v');
    const arr = G.npc('Un arriero', { s: .9, w: 1.1, top: '#6a7a4a', bottom: '#3a2e24', hat: 'wide', beard: '#2a1a10', pitch: 140 }, 15, .6, -1);
    await G.walk(arr, 11.2);
    await G.say(arr, 'Quita esos fierros del pozo, que mis mulas tienen sed.');
    const c = await G.choose([{ t: '¡Defender las armas!', sub: 'Nadie toca la armadura de un caballero', k: 'v' }, { t: 'Dejarlo pasar', sub: 'Solo quiere dar agua a sus mulas', k: 's' }]);
    if (c === 0) {
      G.jar('v'); G.pose(QA.q, 'charge');
      const sc = await G.timing({ title: 'Toca cuando la marca esté en lo dorado', tries: 3 });
      G.SFX.thud(); G.stars(arr.x, 1.9, arr.z); G.laydown(arr);
      await G.say(QA.q, sc > .5 ? '¡Nadie toca las armas de Don Quijote!' : 'Uf… ¡Pero nadie toca mis armas!');
      G.laydown(arr, false);
      await G.walk(arr, 16);
    } else {
      G.jar('s'); G.pose(QA.q, 'shrug');
      await G.say(QA.q, 'Está bien, buen hombre. Que beban tus mulas, y luego devuelve todo a su lugar.');
      await G.walk(arr, 16);
    }
    // amanecer: la ceremonia
    await G.fade(0); G.env('campo'); G.setMood('q');
    vent.x = 11.9; vent.z = .5; vent.facing = -1; G.pose(QA.q, 'kneel'); QA.q.x = 10.5; QA.q.z = .6; QA.q.facing = 1; m1.x = 13.2; m2.x = 13.8; G.cam(11.3, 1.4, 7);
    await G.fade(1);
    G.W.setItem(vent.P, 'book');
    await G.say(vent, '(Leyendo el libro de cuentas de la paja y la cebada…) Bla, bla, bla, bla… ¡Ya está!');
    G.W.setItem(vent.P, 'sword'); G.pose(vent, 'sword'); await G.ticks(6); G.pose(vent, 'stand'); G.SFX.clang();
    await G.say(vent, 'Yo os nombro caballero. ¡Y que Dios le dé mucha ventura en lides!');
    G.pose(QA.q, 'stand'); await G.hop(QA.q, .3);
    await G.say(QA.q, '¡Soy caballero andante! Gracias, señor castellano. ¡Al camino!');
    await reveal(G, 'Así lo vería cualquier otro: una venta, un ventero bromista y un señor muy contento.');
  },
},
{
  id: 'andres', act: 1, title: 'El niño del árbol', sub: 'Un labrador castiga a su criado atado a una encina. Esta vez no es imaginación.', map: [0.21, 0.52], mood: 'sad', wind: .08,
  async run(G) {
    const { W, prop } = G;
    G.scene('campo', [0, 1.4, 9]); field(G);
    const QA = QR(G, -2);
    prop(W.tree(1.5, '#5f6d34'), 9, -.5);
    const andres = G.npc('Andrés', { s: .62, top: '#c9b79a', bottom: '#6a5a4a', hair: '#3a2418', cheeks: true, pitch: 300, headS: 1.1 }, 9, -.1, -1);
    G.pose(andres, 'armsUp');
    const jh = G.npc('Juan Haldudo', { s: 1, w: 1.25, top: '#7a5a3a', bottom: '#3a2e24', hat: 'wide', beard: '#2a1a10', mustache: '#2a1a10', item: 'belt', pitch: 120, browAng: .35 }, 10.4, .5, -1);
    G.page(4, -1.8);
    await G.narr('Saliendo de la venta, Quijote oyó gritos que venían de un bosque.', 3);
    await G.walkSection(QA.q, 6.5);
    G.cam(8.5, 1.5, 8.5);
    G.pose(jh, 'sword'); await G.ticks(5); G.pose(jh, 'stand'); G.SFX.thud(); await G.shake(andres);
    await G.say(andres, '¡No lo haré más, mi amo! ¡Le prometo que cuidaré mejor las ovejas!');
    await G.say(QA.q, '¡Descortés caballero! Suelta a ese muchacho o te las verás conmigo.');
    G.pose(jh, 'scared');
    await G.say(jh, 'S-señor… es mi criado. Me pierde una oveja cada día.');
    await G.say(andres, '¡Y él no me paga mi sueldo desde hace nueve meses!');
    await G.narr('Esta vez no hay nada que adivinar: lo que pasa es de verdad.', 2.6);
    const c = await G.choose([{ t: 'Que jure que le pagará', sub: 'Un caballero confía en la palabra dada', k: 'v' }, { t: 'Que le pague ahora mismo', sub: 'Delante de ti, moneda por moneda', k: 's' }]);
    if (c === 0) {
      G.jar('v');
      await G.say(jh, 'Lo juro por todas las órdenes de caballería. Le pagaré hasta el último real.');
      await G.say(QA.q, 'Así lo espero. ¡Que lo jura un caballero! Adiós, Andrés.');
      G.pose(andres, 'stand');
      await ride(G, QA, 16, .14);
      G.cam(9.6, 1.5, 7);
      G.pose(jh, 'laugh'); G.SFX.laugh(2);
      await G.say(jh, '(Riendo) Ven acá, Andrés…');
      await G.narr('Juan Haldudo no cumplió. A veces la palabra de un tramposo no vale nada.', 3.4);
    } else {
      G.jar('s');
      G.pose(jh, 'hold');
      await G.say(jh, 'Ay, está bien… Uno, dos, tres… sesenta y tres reales.');
      G.SFX.coin(0); G.SFX.coin(3); G.pose(andres, 'wave');
      await G.say(andres, '¡Gracias, señor caballero! Ya me voy con mi familia.');
      await G.walk(andres, 3, .1);
      await G.say(QA.q, 'Así se deshace un agravio. ¡Al camino, Rocinante!');
    }
  },
},
{
  id: 'mercaderes', act: 1, title: 'Los mercaderes de Toledo', sub: 'Quijote exige que todos digan que Dulcinea es la más hermosa del mundo.', map: [0.29, 0.4], mood: 'q', wind: .06,
  async run(G) {
    const { W, prop } = G;
    G.scene('campo', [0, 1.4, 9]); field(G);
    const QA = QR(G, -2);
    G.page(9.5, 2.3);
    await G.walkSection(QA.q, 4);
    G.cam(6.5, 1.5, 10);
    const ms = [];
    for (let i = 0; i < 3; i++) {
      const m = G.npc(i === 0 ? 'Un mercader' : 'Otro mercader', { s: .92, w: 1.1, top: ['#6a3a5a', '#3a5a6a', '#6a5a2a'][i], bottom: '#2a2420', hat: 'wide', hatColor: '#2a2420', item: 'parasol', mustache: '#2a1a10', pitch: 140 + i * 25 }, 12 + i * 1.3, .5 + i * .25, -1);
      const mu = G.rucio(12 + i * 1.3, .5 + i * .25, -1); mu.P.body.scale.setScalar(.85); G.mount(m, mu); ms.push({ m, mu });
    }
    for (const p of ms) G.walk(p.mu, p.mu.x - 3.4, .06);
    await G.wait(2.6);
    await G.say(QA.q, '¡Alto! Nadie pasa hasta confesar que no hay doncella más hermosa que la sin par Dulcinea del Toboso.');
    const g = await G.quiz('¿Quiénes son en realidad?', ['Caballeros enemigos disfrazados', 'Comerciantes que van a Murcia a comprar seda', 'Gigantes con sombrilla'], 1);
    guessOK(G, g, 1);
    await G.say(ms[0].m, 'Señor caballero, no conocemos a esa señora. Muéstrenos un retrato, aunque sea chiquito como un grano de trigo.');
    const c = await G.choose([{ t: '¡A la carga!', sub: 'Han ofendido a Dulcinea', k: 'v' }, { t: 'Describirles a Dulcinea', sub: 'Con las palabras más bonitas', k: 's' }]);
    if (c === 0) {
      G.jar('v'); G.pose(QA.q, 'charge'); QA.r.P.gallop = true;
      await G.timing({ title: '¡A la carga! Toca en lo dorado', tries: 3, speed: 1.2 });
      await ride(G, QA, 7.2, .25); QA.r.P.gallop = false;
      await G.narr('Pero Rocinante tropezó…', 1.6);
      G.SFX.thud(); G.dismount(QA.q, 1.2); G.laydown(QA.q); G.dust(QA.q.x, .2, QA.q.z, 10);
      const mozo = G.npc('El mozo de mulas', { s: .85, top: '#8a6a4a', bottom: '#3a2e24', hat: 'cap', pitch: 200 }, 10, 1.4, -1);
      await G.walk(mozo, 9.1);
      G.W.setItem(mozo.P, 'staff'); for (let i = 0; i < 3; i++) { G.pose(mozo, 'sword'); await G.ticks(3); G.pose(mozo, 'stand'); G.SFX.wood(); await G.ticks(3); }
      G.stars(QA.q.x, .8, QA.q.z);
      await G.say(QA.q, '(Desde el suelo) ¡No huyáis, cobardes! Que si no fuera por mi caballo…');
      for (const p of ms) G.walk(p.mu, -6, .08); G.walk(mozo, -6, .1);
      await G.wait(1.5);
      const ped = G.npc('Pedro Alonso', { s: .95, w: 1.2, top: '#8a7a5a', bottom: '#4a3b2c', hat: 'beret', hatColor: '#3a3a3a', beard: '#5a4a3a', pitch: 160 }, 14, 1, -1);
      await G.walk(ped, 9.4);
      await G.say(ped, '¡Señor Quijano! ¿Qué hace tirado aquí? Vamos, lo llevo a su casa en mi burro.');
      G.laydown(QA.q, false);
      await G.narr('Así terminó su primera salida: molido, pero contento.', 3);
    } else {
      G.jar('s'); G.pose(QA.q, 'armsUp');
      await G.say(QA.q, 'Sus cabellos son oro, su frente campos elíseos, sus cejas arcos del cielo, sus ojos soles…');
      G.SFX.laugh(5); for (const p of ms) G.pose(p.m, 'laugh');
      await G.say(ms[1].m, '¡Ja, ja! Pues le creemos, señor caballero, le creemos. ¡Adiós!');
      for (const p of ms) G.walk(p.mu, -6, .07);
      await G.wait(1.2);
      G.pose(QA.q, 'think');
      await G.say(QA.q, 'El ventero tenía razón: un caballero necesita dinero, camisas limpias… y un escudero. Volveré a mi aldea por ellos.');
    }
    await reveal(G, 'Y eran solo eso: unos comerciantes de seda con sombrillas.');
  },
},
{
  id: 'quema', act: 1, title: 'El escrutinio de los libros', sub: 'El cura y el barbero queman los libros que volvieron loco a Quijote. ¿Cuántos puedes salvar?', map: [0.13, 0.76], mood: 's', wind: 0,
  async run(G) {
    const { W, prop, THREE } = G;
    G.scene('interior', [0, 1.3, 8]); room(G);
    prop(W.bookshelf(2.6), -1.8, -1.8); prop(W.bookshelf(2.2), 1.8, -1.8);
    const fire = W.fireplace(); prop(fire, 3.6, .6, { boil: false });
    const cura = G.npc('El cura', { s: .95, w: 1.1, top: '#1e1a1a', bottom: '#1e1a1a', skirt: '#1e1a1a', hat: 'wide', hatColor: '#1a1616', pitch: 150, browAng: .1 }, -.4, .4, 1);
    const barb = G.npc('Maese Nicolás, el barbero', { s: .9, w: 1.05, top: '#e6dccb', bottom: '#5a4a3a', apron: '#f1ece0', mustache: '#3a2418', hair: '#3a2418', item: 'shears', pitch: 190 }, .9, .6, 1);
    G.page(-1.8, -1.5, 'both', 1.3);
    await G.narr('Mientras Quijote dormía, el cura y el barbero entraron a su biblioteca.', 3.2);
    await G.say(cura, 'Estos libros tienen la culpa. ¡Al fuego con ellos!');
    await G.say(barb, '¿Todos, señor cura? Este de Amadís es muy bueno…');
    // salvar libros que vuelan hacia el fuego
    const books = [], cols = ['#7a2a22', '#2f4a6b', '#5b6b2f', '#6b4a2a', '#4b2f5b', '#8a6a2a'];
    for (let i = 0; i < 6; i++) { const b = W.book(cols[i]); prop(b, -2 + i * .8, .6, { y: 1.2 + (i % 3) * .35, boil: false }); b.rotation.z = G.R(-.5, .5); books.push(b); }
    G.cam(.8, 1.4, 9);
    let k = 0; const fly = () => books.forEach((b, i) => { if (!b.visible || b.userData.saved) return; b.position.x += .045; b.position.y += Math.sin(G.E.tick * .5 + i) * .02; b.rotation.z += .08; if (b.position.x > 3.4) { b.visible = false; G.SFX.crackle(); } });
    G.E.tickFns.push(() => { fly(); return k === 1; });
    const n = await G.tapGame({ title: 'Toca los libros para salvarlos del fuego', items: books.map(b => ({ obj: b, onGet: () => { b.userData.saved = true; b.position.set(-2.6 + books.filter(x => x.userData.saved).length * .25, .2, 1.4); b.rotation.set(0, 0, 0); } })), secs: 9 });
    k = 1;
    if (n >= 3) G.jar('v');
    await G.narr(n ? `Salvaste ${n} libro${n === 1 ? '' : 's'}. Los escondiste debajo de un banco.` : 'Se quemaron todos…', 2.8);
    await G.say(cura, 'Y ahora tapiemos la puerta. Le diremos que un encantador se llevó su biblioteca.');
    // Quijote despierta
    await G.fade(0); G.light(.9);
    books.forEach(b => b.visible = false);
    G.E.world.children.forEach(o => { if (o.position.z < -1.5 && o.position.z > -2) o.visible = false; });
    W.mk(new THREE.BoxGeometry(6.4, 2.6, .25), G.M.plaster, G.E.world, 0, 1.3, -1.7);
    W.mk(new THREE.BoxGeometry(1.1, 2, .05), G.paint('#efe6d4', .95), G.E.world, -.3, 1, -1.56);
    const q = G.quijote(-3, .5, 1, { armor: false, hat: false, item: false, top: '#e9dfc8' });
    const ama = G.npc('El ama', { s: .82, w: 1.3, top: '#6a5a8a', skirt: '#3a3a5a', hat: 'kerchief', hatColor: '#efe9dc', apron: '#efe9dc', cheeks: true, pitch: 240 }, 1.6, .7, -1);
    cura.x = 2.6; barb.x = 3.4; G.cam(0, 1.4, 8);
    await G.fade(1);
    await G.walk(q, -1.2);
    await G.say(q, '¿Dónde está mi aposento de los libros? Aquí había una puerta…');
    const c = await G.choose([{ t: '«Se lo llevó un encantador»', sub: 'Seguirle el cuento', k: 'v' }, { t: '«Lo tapiaron el cura y el barbero»', sub: 'Decirle la verdad', k: 's' }]);
    G.jar(c ? 's' : 'v');
    await G.say(ama, c ? '(Bajito) Fueron el cura y el barbero, señor… para que descanse.' : 'Vino un encantador montado en una serpiente, entre nubes, ¡y se llevó todo!');
    await G.say(q, c ? 'No, no… ¡seguro fue el sabio Frestón, que les nubló la vista! Es mi peor enemigo.' : '¡El sabio Frestón! Mi peor enemigo. Me tiene envidia.');
    G.walk(ama, 6, .12); G.walk(cura, 7, .12); G.walk(barb, 7.6, .12);
    await G.narr('Quince días después, Quijote fue a ver a un vecino suyo, un labrador bueno y de poca sal en la mollera.', 3.6);
    const s = G.sancho(4.5, .8, -1);
    await G.walk(s, 1.2);
    await G.say(q, 'Sancho Panza, sé mi escudero. Si me acompañas, ganaré una ínsula y te haré gobernador.');
    await G.say(s, '¿Gobernador? ¿De una ínsula? Mmm… ¿y habrá comida en esa ínsula?');
    await G.say(q, 'Toda la que quieras.');
    G.pose(s, 'armsUp'); await G.hop(s, .2);
    await G.say(s, '¡Pues trato hecho! Pero voy en mi burro, el Rucio, que no estoy acostumbrado a caminar mucho.');
  },
},
/* ======================= SEGUNDO ACTO ======================= */
{
  id: 'escudero', act: 2, title: 'Un escudero para el caballero', sub: 'Todo caballero necesita escudero. Quijote va a buscar a su vecino Sancho Panza, un labrador bonachón.', map: [0.05, 0.62], mood: 'q', wind: .06,
  async run(G) {
    const { W, prop } = G;
    G.scene('campo', [0, 1.4, 9]); field(G);
    for (let i = 0; i < 3; i++) prop(W.house({ w: G.R(1.6, 2.2), h: G.R(1, 1.3) }), 6.6 + i * 2.8, -3.8);
    prop(W.fence(6), 7.2, -1.6);
    const QA = QR(G, -2);
    const s = G.sancho(9.2, .8, -1); G.W.setItem(s.P, 'staff');
    const rucio = G.twin('El Rucio', { color: '#efe9dc', mane: '#c9a24a', saddle: '#c8372d', legL: 1.05 }, { donkey: true, color: '#8f8a84', s: .78, legL: .85, mane: '#3a3330', saddle: '#6b4a2f', muzzle: '#d8d0c6' }, 10.6, .1, -1, G.W.horse);
    G.page(12.6, 1.8, 's');
    await G.narr('Quijote volvió a casa a curarse los golpes. Pero no se quedó quieto mucho tiempo: le faltaba un escudero.', 3.6);
    await G.walkSection(QA.q, 6.4);
    G.cam(8.4, 1.5, 8);
    await G.say(QA.q, 'Sancho Panza, buen vecino: ven conmigo como escudero. En alguna aventura ganaré una ínsula, y te haré gobernador de ella.');
    await G.say(s, '¿Gobernador? ¿Yo? ¿Y qué cosa es una ínsula, señor?');
    const g = await G.quiz('¿Qué es una ínsula?', ['Una isla', 'Un queso muy grande', 'Una silla de montar'], 0);
    if (g === 0) G.jar('s');
    await G.say(QA.q, 'Una isla, Sancho, como en los libros de caballerías. ¡Y qué corcel tan noble tienes ahí!');
    await G.narr('Ahora Quijote tiene escudero. Y tú puedes ver el mundo con los ojos de Sancho.', 3);
    await G.look('Mantén presionado el sombrero de Sancho para ver lo que ve él');
    await G.say(s, '¿Corcel? Es mi burro, el Rucio. Y no lo cambio por ningún caballo del mundo.');
    await G.say(QA.q, 'Hmm… No recuerdo ningún escudero de los libros que anduviera en burro. Lo permitiré, hasta que te consiga un caballo.');
    const c = await G.choose([{ t: '¡Ir por la ínsula!', sub: 'Sancho sueña con gobernar', k: 'v' }, { t: 'Ir para cuidar a su vecino', sub: 'Alguien tiene que hacerlo', k: 's' }]);
    G.jar(c ? 's' : 'v');
    await G.say(s, c ? 'Voy, señor. Pero no por la ínsula… bueno, también por la ínsula. ¡Alguien tiene que cuidarlo!' : '¡Voy! Gobernador Sancho Panza… ¡Qué bien suena!');
    await G.narr('Una noche, sin despedirse de nadie, salieron del pueblo. Sancho llevaba sus alforjas y su bota de vino.', 3.6);
    rucio.hidden = true; s.hidden = true;
    const SA = SR(G, 9.4, 1.1, 1);
    G.cam(11.4, 1.5, 9);
    G.walk(QA.r, 16, .1); await G.walk(SA.d, 14.4, .1);
  },
},
{
  id: 'molinos', act: 2, title: 'Los molinos de viento', sub: '«¡Mira, Sancho! Treinta o pocos más desaforados gigantes».', map: [0.27, 0.6], mood: 'q', wind: .25,
  async run(G) {
    const { W, prop, dual } = G;
    G.scene('campo', [0, 1.4, 9]); field(G, { clouds: true });
    const QA = QR(G, -2), SA = SR(G, -3.6);
    const mills = [];
    for (const [x, z, s] of [[8.5, -2.2, 1], [12.4, -3.4, .9], [5.8, -4.6, .8]]) {
      const q = W.giant(), s2 = W.windmill(); const d = dual(q, s2, x, z, { s });
      G.spin(q.userData.spin, .03); G.spin(s2.userData.spin, .03); mills.push(d);
    }
    G.page(8.9, -1.4, 's');
    await G.narr('Una mañana, en el Campo de Montiel, apareció algo en el horizonte.', 3);
    G.walk(SA.d, 2.3, .14);
    await G.walkSection(QA.q, 3.8);
    G.cam(7, 2.2, 12, 3);
    await G.say(QA.q, '¡Mira, Sancho! Allí hay treinta o pocos más desaforados gigantes. Pienso pelear con todos.');
    await G.say(SA.s, '¿Qué gigantes?');
    await G.look('Mantén presionado el sombrero de Sancho para ver lo que ve él');
    await G.say(SA.s, 'Mire, señor, que esos no son gigantes: son molinos de viento. Y lo que parecen brazos son las aspas.');
    await G.say(QA.q, 'Bien se ve que no sabes de aventuras. ¡Son gigantes! Y si tienes miedo, quítate de ahí.');
    const c = await G.choose([{ t: '¡A la carga!', sub: 'Le crees a Quijote', k: 'v' }, { t: 'Hacerle caso a Sancho', sub: 'Son molinos', k: 's' }]);
    if (c === 0) {
      G.jar('v'); G.eyes(false); G.pose(QA.q, 'charge'); QA.r.P.gallop = true;
      await G.say(QA.q, '¡Non fuyades, cobardes y viles criaturas, que un solo caballero es el que os acomete!');
      const sc = await G.timing({ title: '¡A la carga! Toca cuando la marca esté en lo dorado', tries: 3, speed: 1.1 });
      G.cam(6.4, 1.8, 10, 3);
      await ride(G, QA, 7.6, .26); QA.r.P.gallop = false;
      G.SFX.clang(); G.SFX.whoosh();
      // el aspa lo levanta por los aires y lo avienta hacia atrás
      G.dismount(QA.q, 0); QA.q.z = .2; QA.q.facing = 1;
      QA.r.facing = -1; G.walk(QA.r, 9.6, .2);
      await G.tumble(QA.q, sc > .5 ? -3.2 : -2.4, sc > .5 ? 3.6 : 2.8, 18);
      G.stars(QA.q.x, .6, QA.q.z);
      await G.walk(SA.d, QA.q.x - 1.4, .2);
      await G.wait(1.2);
      await G.say(SA.s, '¡Válgame Dios! ¿No le dije que eran molinos de viento?');
      await G.say(QA.q, '(Desde el suelo) Calla, Sancho. El sabio Frestón convirtió los gigantes en molinos para quitarme la gloria de vencerlos.');
      G.laydown(QA.q, false);
      await G.say(QA.q, 'Pero poco podrán sus malas artes contra la bondad de mi espada.');
    } else {
      G.jar('s'); G.pose(QA.q, 'think');
      await G.say(QA.q, 'Mmm… Hoy los perdono. Un caballero no pelea con el estómago vacío.');
      G.dismount(QA.q, .8); G.dismount(SA.s, .8);
      G.pose(QA.q, 'sit'); G.pose(SA.s, 'sit'); QA.q.y = 0; SA.s.y = 0;
      G.W.setItem(SA.s.P, 'cup');
      await G.say(SA.s, '¡Por fin! Pan, queso y una bota de vino. Las mejores batallas son las del almuerzo.');
      G.SFX.whoosh(); G.dust(8, 2, -1.6, 6);
      await G.say(QA.q, '(Mirando de reojo) Pero ese gigante me sigue haciendo muecas…');
    }
  },
},
{
  id: 'vizcaino', act: 2, title: 'El vizcaíno y la princesa', sub: 'Dos frailes, un coche y una señora. Para Quijote: encantadores que raptan a una princesa.', map: [0.35, 0.5], mood: 'q', wind: .08,
  async run(G) {
    const { W, prop, dual } = G;
    G.scene('campo', [0, 1.4, 9]); field(G);
    const QA = QR(G, -2), SA = SR(G, -3.6);
    G.page(14, -2.4, 'q');
    G.walk(SA.d, 1.8, .14);
    await G.walkSection(QA.q, 3.4);
    G.cam(7.4, 1.6, 11);
    const f1 = G.twin('Un fraile', { s: .95, top: '#2a2440', bottom: '#2a2440', skirt: '#2a2440', hat: 'wizard', hatColor: '#3b2f8a', beard: '#efe9dc', beardL: 2, pitch: 140 }, { s: .95, top: '#1c1a1a', bottom: '#1c1a1a', skirt: '#1c1a1a', hat: 'hood', item: 'parasol', pitch: 140 }, 9, .3, -1);
    const f2 = G.twin('Otro fraile', { s: .92, top: '#3a1f40', bottom: '#3a1f40', skirt: '#3a1f40', hat: 'wizard', hatColor: '#6a2a7a', beard: '#efe9dc', beardL: 2, pitch: 170 }, { s: .92, top: '#1c1a1a', bottom: '#1c1a1a', skirt: '#1c1a1a', hat: 'hood', item: 'parasol', pitch: 170 }, 10.2, .7, -1);
    const coach = W.cart(); prop(coach, 12.4, -.6);
    const lady = G.twin('La señora', { s: .85, top: '#e9c46a', skirt: '#c8372d', hat: 'crown', longHair: '#c9a24a', cheeks: true, pitch: 280 }, { s: .85, top: '#6a7a8a', skirt: '#3a4a5a', hat: 'kerchief', hatColor: '#efe9dc', longHair: '#4a3020', cheeks: true, pitch: 280 }, 12.4, -.4, -1);
    lady.y = .9;
    const viz = G.npc('El vizcaíno', { s: .95, w: 1.2, top: '#4a6a3a', bottom: '#2a2420', hat: 'beret', hatColor: '#2a3a6a', mustache: '#1a1410', item: 'sword', browAng: .4, pitch: 120 }, 13.6, .6, -1);
    await G.say(QA.q, 'Aquellos bultos negros son encantadores que llevan raptada a una princesa en ese coche. ¡Debo deshacer este tuerto!');
    await G.look('Mantén presionado el sombrero de Sancho');
    await G.say(SA.s, 'Señor, esos son frailes de San Benito con sombrillas para el sol. Y la del coche es una señora que va de viaje.');
    const c = await G.choose([{ t: '¡Liberar a la princesa!', sub: 'Pelear con el vizcaíno', k: 'v' }, { t: 'Dejarlos pasar', sub: 'Solo van de viaje', k: 's' }]);
    if (c === 0) {
      G.jar('v'); G.eyes(false);
      G.walk(f1, 18, .14); G.walk(f2, 18, .14);
      await G.say(viz, '¡Anda, caballero que mal andes! ¡Si no dejas coche, así te matas como estás ahí vizcaíno!');
      G.dismount(QA.q, 1); G.W.setItem(QA.q.P, 'sword'); G.pose(QA.q, 'sword'); G.pose(viz, 'sword');
      await G.walk(QA.q, 11.8, .14); G.cam(12.6, 1.5, 6);
      await G.ticks(4);
      // el manuscrito se interrumpe… como en el libro
      await G.fade(.35);
      await G.narr('Y aquí, con las espadas en alto, se acaba el manuscrito. El autor no encontró más escrito de esta historia…', 4);
      await G.narr('…hasta que un día, en el mercado de Toledo, un muchacho vendía unos papeles viejos en árabe. Eran de Cide Hamete Benengeli. ¡La historia seguía!', 4.6);
      await G.fade(1);
      const sc = await G.timing({ title: '¡Golpe de espada! Toca en lo dorado', tries: 3, speed: 1.2 });
      G.SFX.clang(); G.stars(viz.x, 1.8, viz.z); G.laydown(viz);
      await G.say(QA.q, sc > .5 ? 'Ríndete, y ve al Toboso a presentarte ante la sin par Dulcinea.' : 'Uf… ¡Pero ríndete! Y ve al Toboso a presentarte ante Dulcinea.');
      await G.say(lady, '¡Lo hará, lo hará, señor caballero! Pero no le haga más daño.');
      G.W.setItem(QA.q.P, 'lance');
    } else {
      G.jar('s');
      await G.say(QA.q, '…Bueno. Pero si veo que la princesa llora, vuelvo.');
      G.walk(f1, -6, .08); G.walk(f2, -6, .08);
      await G.say(lady, '(Desde el coche) ¡Qué señor tan amable! Buen viaje, caballero.');
      G.pose(QA.q, 'bow'); await G.wait(1.2); G.pose(QA.q, 'lance');
    }
    await G.say(SA.s, 'Señor, ¿y la ínsula para cuándo?');
    await G.say(QA.q, 'Paciencia, Sancho. Las ínsulas no crecen en los árboles.');
  },
},
{
  id: 'balsamo', act: 2, title: 'El bálsamo de Fierabrás', sub: 'Molidos a palos, llegan a una venta. Quijote prepara una medicina mágica… y Sancho acaba volando por los aires.', map: [0.36, 0.7], mood: 'q', wind: .04,
  async run(G) {
    const { W, prop, dual, THREE } = G;
    G.scene('interior', [-.2, 1.3, 6.4]); G.light(.5); room(G);
    const lamp = new THREE.PointLight('#ffb35a', 3, 7, 1.4); lamp.position.set(1.6, 1.6, .4); G.E.world.add(lamp);
    prop(W.fireplace(), 2, -1.3);
    prop(W.pot(.45), 2, -1.25, { boil: false });
    G.page(-3.6, -1.2, 'q');
    const q = G.quijote(-1, .3, 1, { armor: false, hat: false, item: false, top: '#efe9dc' });
    const s = G.sancho(-2.2, .8, 1);
    G.pose(q, 'sad'); G.pose(s, 'sad');
    await G.narr('Después de una paliza de unos arrieros, Quijote y Sancho llegaron molidos a una venta. Para Quijote, otro castillo.', 4);
    await G.say(s, 'Ay, señor… tengo más moretones que pelos en la barba.');
    await G.say(q, 'No te apures, Sancho. Prepararé el bálsamo de Fierabrás: con un solo trago se curan todas las heridas.');
    const g = await G.quiz('¿Qué echa Quijote en la olla?', ['Aceite, vino, sal y romero', 'Leche, miel y pan', 'Polvo de estrellas'], 0);
    if (g === 0) G.jar('s');
    G.SFX.crackle(); G.pose(q, 'hold'); await G.walk(q, 1.1, .1);
    await G.say(q, '(Rezando sobre la olla) Ochenta padrenuestros, ochenta avemarías… ¡Listo!');
    const c = await G.choose([{ t: 'Que Quijote lo pruebe', sub: 'Confía en su bálsamo', k: 'v' }, { t: 'Que Sancho no lo pruebe', sub: 'Huele rarísimo', k: 's' }]);
    G.jar(c ? 's' : 'v');
    G.W.setItem(q.P, 'cup'); G.pose(q, 'hold');
    await G.ticks(6); G.SFX.yawn(); G.pose(q, 'sad'); await G.shake(q, 8);
    await G.narr('El bálsamo le revolvió el estómago. Quijote sudó, durmió tres horas… ¡y despertó como nuevo!', 3.6);
    G.W.setItem(q.P, false); G.pose(q, 'armsUp'); await G.hop(q, .3); G.pose(q, 'stand');
    if (c === 0) {
      await G.say(s, '¡Funciona! Deme a mí también, señor.');
      G.W.setItem(s.P, 'cup'); G.pose(s, 'hold'); await G.ticks(6); G.pose(s, 'sad'); await G.shake(s, 10); G.W.setItem(s.P, false);
      await G.say(s, '¡Ay, ay, ay! ¡Que me muero! ¿Por qué a usted lo curó y a mí no?');
      await G.say(q, 'Creo, Sancho, que este bálsamo solo funciona con los caballeros armados.');
    } else {
      await G.say(s, 'Mejor no, señor. Yo me curo con pan y una buena siesta.');
    }
    // a la mañana: la cuenta… y el manteo
    await G.fade(0);
    G.scene('campo', [6.4, 1.5, 10]); field(G);
    dual(W.castle(), W.inn(), 8.4, -3.4);
    const QA = QR(G, 3.4);
    const s2 = G.sancho(5.2, 1, 1);
    const vent = G.npc('El ventero', { s: .92, w: 1.6, belly: true, top: '#a07a4a', bottom: '#4a3b2c', apron: '#e9dfc8', hat: 'cap', mustache: '#2a1a10', cheeks: true, pitch: 130 }, 7, .7, -1);
    const guests = [];
    for (let i = 0; i < 4; i++) guests.push(G.npc('Un huésped', { s: .85, top: ['#6a7a4a', '#8a5a3a', '#4a5a7a', '#7a4a5a'][i], bottom: '#3a2e24', hat: ['cap', 'wide', 'beret', 'cap'][i], smile: 1.3, pitch: 170 + i * 20 }, 9.6 + i * .7, -.6 + (i % 2) * .5, -1));
    await G.fade(1);
    await G.say(vent, 'Señor caballero: son tantos reales por la cena, la cama y la paja de los animales.');
    await G.say(QA.q, '¿Pagar? ¿En un castillo? Los caballeros andantes nunca pagan. Así lo dicen todos los libros.');
    await G.look('Mantén presionado el sombrero de Sancho');
    await G.say(s2, '(Bajito) Señor, es una venta. Y en las ventas se paga.');
    const p = await G.choose([{ t: 'Irse sin pagar', sub: 'Como en los libros', k: 'v' }, { t: 'Pagarle al ventero', sub: 'Es lo justo', k: 's' }]);
    G.jar(p ? 's' : 'v');
    if (p === 0) {
      G.eyes(false);
      await G.walk(QA.r, -1.6, .2);
      await G.say(vent, '¡Ah, sí! ¡Pues que pague el escudero!');
      const blanket = W.mk(new THREE.BoxGeometry(1.8, .04, 1.1), G.cloth('#d9cdb4'), G.E.world, 7.6, .85, .6);
      guests.forEach((A, i) => { A.x = 6.6 + (i % 2) * 2; A.z = i < 2 ? .05 : 1.15; A.facing = i % 2 ? -1 : 1; G.pose(A, 'hold'); });
      s2.x = 7.6; s2.z = .6;
      G.cam(7.6, 2.4, 9);
      for (let i = 0; i < 4; i++) {
        G.SFX.whoosh(); G.SFX.laugh(2);
        for (let k = 0; k <= 8; k++) { s2.y = .85 + Math.sin(k / 8 * Math.PI) * 2.1; s2.P.body.rotation.x = k / 8 * Math.PI * 2 * (i % 2 ? 1 : -1); await G.ticks(1); }
        s2.P.body.rotation.x = 0;
      }
      blanket.visible = false; s2.y = 0; s2.x = 5.6; s2.z = 1;
      guests.forEach(A => G.pose(A, 'laugh'));
      G.cam(4.6, 1.5, 9);
      await G.walk(QA.r, 3.4, .12);
      await G.say(s2, '(Mareado) Señor… ¿por qué no vino a salvarme?');
      await G.say(QA.q, '¡No pude saltar la muralla del castillo, Sancho! Seguro que eran fantasmas encantados.');
      await G.say(s2, 'Fantasmas no, señor. Eran huéspedes de carne y hueso. ¡Y bien que se reían!');
    } else {
      G.SFX.coin(0); G.SFX.coin(2); G.SFX.coin(4);
      G.pose(vent, 'bow');
      await G.say(vent, '¡Muchas gracias, señor caballero! Vuelva cuando quiera.');
      await G.say(s2, 'Bien pagado, señor. Algo me dice que nos salvamos de una buena.');
    }
  },
},
{
  id: 'ovejas', act: 2, title: 'Los dos ejércitos', sub: 'Dos nubes de polvo se acercan por el camino. ¡Una gran batalla!', map: [0.41, 0.62], mood: 'q', wind: .2,
  async run(G) {
    const { W, prop, dual, THREE } = G;
    G.scene('campo', [0, 1.4, 9]); field(G);
    const QA = QR(G, -2), SA = SR(G, -3.6);
    // rebaños que son ejércitos
    const flocks = [];
    for (const [x0, dir] of [[14, -1], [3, 1]]) {
      const qg = new THREE.Group(), sg = new THREE.Group();
      for (let i = 0; i < 9; i++) {
        const px = (i % 3) * .55 + G.R(-.1, .1), pz = Math.floor(i / 3) * .5 + G.R(-.1, .1);
        const sh = W.sheep(); sh.root.position.set(px, 0, pz); sh.root.rotation.y = dir > 0 ? 1.4 : -1.4; sg.add(sh.root);
        const so = W.person({ s: .55, top: dir > 0 ? '#c8372d' : '#2f4a8a', armor: i % 3 !== 1, hat: i % 3 === 0 ? 'helmetFull' : 'helmet', item: i % 2 ? 'lance' : 'sword', cape: dir > 0 ? '#c8372d' : '#2f4a8a' });
        so.root.position.set(px, 0, pz); so.root.rotation.y = dir > 0 ? 1.1 : -1.1; W.pose(so, W.POSE.stand, true); W.applyPose(so); qg.add(so.root);
      }
      W.mk(W.cyl(.012, .012, 1.6, 6), G.M.woodRaw, qg, .55, .8, .5); W.mk(W.box(.5, .32, .01), G.cloth(dir > 0 ? '#c8372d' : '#2f4a8a'), qg, .81, 1.42, .5);
      const d = dual(qg, sg, x0, -1.8 + (dir > 0 ? 0 : -.6)); d.userData.dir = dir; flocks.push(d);
    }
    G.page(14.6, -1.2, 's');
    G.walk(SA.d, 1.6, .14);
    await G.walkSection(QA.q, 3);
    G.cam(8.5, 1.7, 13);
    const move = () => { for (const f of flocks) { if (Math.abs(f.position.x - 8.6) > 1.2) f.position.x += f.userData.dir * .035; } if (G.E.tick % 9 === 0) G.SFX.baa(); if (G.E.tick % 4 === 0) G.dust(flocks[G.E.tick % 2].position.x + .6, .2, flocks[0].position.z, 2, '#e0cfa8'); };
    G.E.tickFns.push(() => { move(); return G.E.envName !== 'campo'; });
    await G.say(QA.q, '¡Sancho! Esta es la batalla que estaba esperando. Ese ejército lo manda el gran emperador Alifanfarón.');
    await G.say(QA.q, 'Y aquel caballero de armas amarillas es Laurcalco, señor de la Puente de Plata…');
    await G.look('Mantén presionado el sombrero de Sancho');
    await G.say(SA.s, 'Señor, yo no veo caballeros. ¿No oye los balidos? ¡Son dos rebaños de ovejas!');
    await G.say(QA.q, 'El miedo que tienes, Sancho, te hace no ver ni oír bien.');
    const c = await G.choose([{ t: '¡A la batalla!', sub: 'Ayudar al ejército del buen rey', k: 'v' }, { t: 'Esperar a que pasen', sub: 'Son ovejas', k: 's' }]);
    if (c === 0) {
      G.jar('v'); G.eyes(false); G.pose(QA.q, 'charge'); QA.r.P.gallop = true;
      ride(G, QA, 8.2, .25);
      await G.timing({ title: '¡Lanzadas a diestra y siniestra! Toca en lo dorado', tries: 3, speed: 1.3 });
      QA.r.P.gallop = false; G.SFX.baa(); G.SFX.baa();
      const p1 = G.npc('Un pastor', { s: .85, top: '#8a7a5a', bottom: '#4a3b2c', hat: 'wide', item: 'staff', beard: '#3a2a20', pitch: 180 }, 11.5, 1.3, -1);
      const p2 = G.npc('Otro pastor', { s: .8, top: '#6a5a3a', bottom: '#3a2e24', hat: 'cap', pitch: 210 }, 12.3, 1.6, -1);
      await G.say(p1, '¡Eh! ¡Deje en paz a nuestras ovejas, loco!');
      for (let i = 0; i < 3; i++) { G.pose(p1, 'sword'); G.pose(p2, 'sword'); await G.ticks(3); G.pose(p1, 'stand'); G.pose(p2, 'stand'); G.SFX.thud(); G.dust(QA.q.x, 1.4, QA.q.z, 2, '#9a8a70'); await G.ticks(3); }
      G.dismount(QA.q, .4); G.laydown(QA.q); G.stars(QA.q.x, .7, QA.q.z);
      await G.say(SA.s, '¿No le dije, señor, que eran carneros?');
      await G.say(QA.q, '(Sin algunas muelas) Ese encantador los transformó en ovejas para quitarme la victoria. Síguelos y verás cómo vuelven a ser caballeros.');
      G.laydown(QA.q, false);
      await G.say(SA.s, 'Desde hoy, señor, le voy a llamar «el Caballero de la Triste Figura».');
    } else {
      G.jar('s'); G.pose(QA.q, 'think');
      await G.wait(2);
      await G.say(QA.q, 'Hmm. Qué ejército tan… lanudo. Y qué trompetas tan raras: «beee».');
      await G.say(SA.s, '¡Ja! Por fin lo oye. Vamos a buscar sombra, que aquí hay más polvo que batallas.');
    }
  },
},
{
  id: 'encamisados', act: 2, title: 'Las luces en la noche', sub: 'De noche, por el camino, se acercan muchas lucecitas. ¿Fantasmas? ¿Almas en pena?', map: [0.42, 0.4], mood: 's', wind: .1,
  async run(G) {
    const { W, prop, THREE } = G;
    G.scene('noche', [0, 1.4, 9]); field(G, { clouds: false });
    const QA = QR(G, -2), SA = SR(G, -3.6);
    G.page(13.8, 1.9, 'q');
    const proc = [];
    for (let i = 0; i < 6; i++) {
      const A = G.twin('Una sombra', { s: .95, top: '#f4f1e6', skirt: '#f4f1e6', bottom: '#f4f1e6', hat: 'hood', hatColor: '#f4f1e6', item: 'torch', pitch: 120 }, { s: .92, top: '#efe9dc', bottom: '#3a2e24', hat: 'wide', item: 'torch', beard: i % 2 ? '#3a2a20' : false, pitch: 150 + i * 10 }, 17 + (i % 3) * .9, i < 3 ? .1 : 1.1, -1);
      A.P.parts[0].root.position.y = .25; proc.push(A);
    }
    const lit = new THREE.Group();
    W.mk(new THREE.BoxGeometry(1.1, .3, .5), G.cloth('#1c1a1a'), lit, 0, 1.15, 0);
    for (const z of [-.2, .2]) W.mk(W.cyl(.02, .02, 2, 6), G.M.woodRaw, lit, 0, 1, z).rotation.z = Math.PI / 2;
    prop(lit, 18, .6, { boil: false });
    const glow = new THREE.PointLight('#ffb35a', 4, 9, 1.2); glow.position.set(18, 1.8, 1.6); G.E.world.add(glow);
    let live = true;
    G.E.tickFns.push(() => { lit.position.x = proc[1].x; glow.position.x = proc[1].x; return !live; });
    G.walk(SA.d, 1.6, .14);
    await G.walkSection(QA.q, 3.4);
    G.cam(6.6, 1.5, 11);
    G.SFX.bell();
    proc.forEach((A, i) => G.walk(A, 9.4 + (i % 3) * .9, .12));
    await G.wait(2.2);
    await G.say(SA.s, '(Temblando) S-señor… ¿qué son esas lucecitas que se acercan? ¡Parecen estrellas que caminan!');
    await G.say(QA.q, 'Son almas en pena, Sancho. Llevan en esas andas a un caballero malherido. Debo vengarlo.');
    await G.look('Mantén presionado el sombrero de Sancho (si se atreve a mirar)');
    await G.say(SA.s, 'Son hombres con camisas blancas y antorchas, señor. Llevan a un difunto a enterrar a su pueblo.');
    const c = await G.choose([{ t: '¡Detenerlos!', sub: '«¿Quién va en esas andas?»', k: 'v' }, { t: 'Quitarse el sombrero', sub: 'Dejarlos pasar con respeto', k: 's' }]);
    if (c === 0) {
      G.jar('v'); G.eyes(false); G.pose(QA.q, 'charge'); QA.r.P.gallop = true;
      await G.say(QA.q, '¡Deteneos, caballeros, quienquiera que seáis, y decidme quién va en esas andas!');
      await G.timing({ title: '¡A la carga! Toca en lo dorado', tries: 3, speed: 1.2 });
      ride(G, QA, 7.6, .25); G.SFX.whoosh();
      proc.forEach((A, i) => G.walk(A, 24 + i, .3));
      await G.wait(.8); QA.r.P.gallop = false;
      const lo = G.npc('Un bachiller', { s: .92, top: '#efe9dc', bottom: '#3a2e24', hat: 'wide', pitch: 170 }, 9.4, .9, -1); G.laydown(lo);
      await G.say(lo, '¡Ay, señor! Soy un bachiller de Alcobendas. Llevamos a un caballero que murió de fiebre. ¡No somos fantasmas!');
      await G.say(QA.q, 'Perdonad, buen hombre. Creí deshacer un agravio.');
      G.laydown(lo, false);
      await G.say(SA.s, 'Ay, señor, qué triste figura tiene usted esta noche.');
    } else {
      G.jar('s'); G.dismount(QA.q, .6); G.dismount(SA.s, .6); G.pose(QA.q, 'bow'); G.pose(SA.s, 'bow');
      proc.forEach((A, i) => G.walk(A, -9 - i, .06));
      await G.wait(2.6);
      G.pose(QA.q, 'stand'); G.pose(SA.s, 'stand');
      await G.say(QA.q, 'Descanse en paz el caballero, quienquiera que sea.');
      await G.say(SA.s, 'Amén. Y ahora, señor, ¿podemos buscar dónde cenar?');
    }
    live = false;
  },
},
{
  id: 'batanes', act: 2, title: 'El ruido en la oscuridad', sub: 'Noche cerrada. Se oye un golpe terrible, una y otra vez: ¡PAM! ¡PAM! ¡PAM!', map: [0.5, 0.36], mood: 's', wind: .15,
  async run(G) {
    const { W, prop, dual, THREE } = G;
    G.scene('noche', [0, 1.4, 9]); field(G, { clouds: false });
    for (let x = 4; x < 17; x += 2.3) prop(W.tree(G.R(1.1, 1.5), '#3f4a2a'), x, G.R(-4.2, -3));
    const river = W.mk(new THREE.PlaneGeometry(60, 1.3), G.M.water, G.E.world, 10, .02, -1.3, false); river.rotation.x = -Math.PI / 2;
    const shadow = () => { const g = W.giant(); g.traverse(m => { if (m.isMesh) m.material = G.paint('#120e12', .95); }); g.scale.setScalar(.75); return g; };
    const night = dual(shadow(), shadow(), 11, -2.4, { boil: false });
    const bat = W.batan(); const big = W.giant(); big.scale.setScalar(.75);
    let beat = true;
    const mal = bat.userData.mallets;
    G.E.tickFns.push(() => { if (beat && G.E.tick % 8 === 0) { G.SFX.bonk(); G.SFX.chain(); } mal.forEach((m, i) => m.rotation.x = -Math.max(0, Math.sin(G.E.tick * .8 + i * Math.PI)) * .7); return !beat; });
    G.spin(bat.userData.spin, .05);
    const QA = QR(G, -2), SA = SR(G, -3.6);
    G.page(13.4, 1.8, 's');
    G.walk(SA.d, 1.6, .14);
    await G.walkSection(QA.q, 3.2);
    G.cam(6.4, 1.5, 11);
    await G.say(SA.s, '¡Ay, señor! ¿Oye eso? ¡PAM! ¡PAM! ¡Y ruido de cadenas! ¡Es algo enorme!');
    await G.say(QA.q, 'Sancho, yo nací para resucitar la edad de oro. Iré a ver qué monstruo hace ese ruido.');
    await G.look('Mantén presionado el sombrero de Sancho');
    await G.say(SA.s, '¡No veo nada! Está oscuro como boca de lobo. ¡En la oscuridad, Sancho tampoco ve!');
    const c = await G.choose([{ t: '¡Ir ahora mismo!', sub: 'Un caballero no espera', k: 'v' }, { t: 'Esperar a que amanezca', sub: 'Sancho tiene mucho miedo', k: 's' }]);
    if (c === 0) {
      G.jar('v'); G.pose(QA.q, 'charge'); QA.r.P.gallop = true;
      await G.say(QA.q, '¡Arre, Rocinante! …¿Rocinante? ¿Por qué no te mueves?');
      QA.r.P.gallop = false;
      await G.narr('(Sancho, sin que lo viera, le había atado las patas a Rocinante con el cabestro del Rucio.)', 3.4);
      await G.say(SA.s, 'Ya ve, señor: hasta el cielo quiere que esperemos a que salga el sol.');
    } else {
      G.jar('s');
      await G.say(SA.s, 'Gracias, señor. Para que se nos pase el miedo le cuento un cuento: había una vez un pastor con trescientas cabras…');
    }
    G.dismount(QA.q, .8); G.dismount(SA.s, -.6); G.pose(QA.q, 'lance'); G.pose(SA.s, 'scared');
    await G.holdGame({ title: 'Esperen juntos a que amanezca', secs: 5, label: 'Mantén presionado sin soltar' });
    // amanece
    await G.fade(0); G.env('campo'); G.setMood('q');
    night.visible = false;
    dual(big, bat, 11, -2.4, { boil: false });
    G.pose(SA.s, 'stand');
    await G.fade(1);
    await G.narr('Amaneció. Caminaron despacito hacia el ruido, detrás de unos castaños…', 2.8);
    G.walk(SA.s, 6.2, .08); await G.walk(QA.q, 7.4, .08);
    G.cam(8.6, 1.6, 9);
    await G.look('Mantén presionado el sombrero de Sancho');
    await G.say(SA.s, '¡Son batanes, señor! Mazos de madera que golpean la tela junto al río. ¡Toda la noche temblando por unos martillos!');
    G.pose(SA.s, 'laugh'); G.SFX.laugh(5);
    await G.say(SA.s, '¡Jajaja! «Sancho, yo nací para resucitar la edad de oro…»');
    G.pose(QA.q, 'hipsHands');
    await G.say(QA.q, '¿Te burlas de mí? ¿Acaso un caballero tiene obligación de conocer todos los ruidos del mundo?');
    G.pose(SA.s, 'stand');
    await G.say(SA.s, 'No, señor. Perdón. Pero confiese que fue para reírse… un poquito.');
    G.pose(QA.q, 'laugh');
    await G.say(QA.q, '…Un poquito, Sancho. Un poquito.');
    beat = false;
  },
},
{
  id: 'yelmo', act: 2, title: 'El yelmo de Mambrino', sub: 'Un caballero trae en la cabeza un yelmo de oro que brilla al sol. ¿O no?', map: [0.47, 0.5], mood: 'q', wind: .1,
  async run(G) {
    const { W, prop } = G;
    G.scene('campo', [0, 1.4, 9]); field(G);
    const QA = QR(G, -2), SA = SR(G, -3.6);
    G.page(13.4, 1.8, 's');
    G.walk(SA.d, 1.6, .14);
    await G.walkSection(QA.q, 3.4);
    G.cam(7.5, 1.6, 10);
    const barb = G.twin('El barbero', { s: .95, top: '#c9a24a', bottom: '#4a3b2c', cape: '#7a1f2b', hat: 'goldhelm', mustache: '#3a2418', pitch: 180 }, { s: .95, top: '#e6dccb', bottom: '#5a4a3a', apron: '#f1ece0', hat: 'bacia', mustache: '#3a2418', pitch: 180 }, 12, .4, -1);
    const burro = G.twin('', { donkey: false, color: '#c8c2b8', mane: '#efe9dc', saddle: '#c8372d', legL: 1.05 }, { donkey: true, color: '#8f8a84', s: .78, legL: .85, mane: '#3a3330', saddle: '#6b4a2f' }, 12, .4, -1, G.W.horse);
    barb.P.parts.forEach(p => { p.riding = true; G.W.pose(p, { ...G.W.POSE.stand, ...G.W.POSE.ride }, true); });
    const sync = () => { barb.x = burro.x; barb.y = burro.y + .52; barb.facing = burro.facing; };
    G.E.tickFns.push(() => { sync(); return G.E.envName !== 'campo'; });
    G.walk(burro, 9.6, .05);
    await G.wait(2.4);
    G.cam(9.6, 1.9, 5.5);
    await G.say(QA.q, '¡Sancho! Por ahí viene un caballero sobre un caballo rucio rodado, ¡y trae puesto el yelmo de Mambrino, de oro puro!');
    await G.look('Mantén presionado el sombrero de Sancho');
    await G.say(SA.s, 'Lo que yo veo es un hombre en un burro pardo como el mío, con una cosa que brilla en la cabeza.');
    await G.narr('(Era un barbero que se puso su bacía de latón en la cabeza para que la lluvia no le mojara el sombrero.)', 3.6);
    G.cam(7.5, 1.6, 10);
    const c = await G.choose([{ t: '¡A la carga por el yelmo!', sub: 'Un caballero lo gana en batalla', k: 'v' }, { t: 'Pedírselo amablemente', sub: 'Sancho dice que es una bacía', k: 's' }]);
    if (c === 0) {
      G.jar('v'); G.eyes(false); G.pose(QA.q, 'charge'); QA.r.P.gallop = true;
      await G.timing({ title: '¡A la carga! Toca en lo dorado', tries: 3 });
      ride(G, QA, 8.4, .25);
      await G.wait(.4);
      G.SFX.whoosh(); G.walk(burro, 20, .25); barb.P.parts.forEach(p => G.W.setHat(p, null));
      QA.r.P.gallop = false;
      await G.say(QA.q, '¡Huyó, y dejó el yelmo en el suelo! Ganado en buena lid.');
    } else {
      G.jar('s');
      await G.say(QA.q, 'Señor caballero, ¿me haríais la merced de darme ese yelmo?');
      await G.say(barb, '¡Ay, Dios mío! ¡Tome, tome, pero no me haga nada!');
      barb.P.parts.forEach(p => G.W.setHat(p, null)); G.walk(burro, 20, .2);
      await G.wait(1);
    }
    G.STATE.bacia = true; G.W.setHat(QA.q.P, 'bacia'); G.SFX.clang(); G.pose(QA.q, 'lance');
    G.cam(QA.r.x, 1.9, 5);
    await G.say(QA.q, 'Le falta la mitad, porque algún tonto lo fundió para hacer monedas. Pero sigue siendo el famoso yelmo de Mambrino.');
    await G.say(SA.s, '(Aguantándose la risa) Parece una bacía de barbero, señor.');
    await G.say(QA.q, 'Es un yelmo, Sancho. Y desde hoy no me lo quito.');
  },
},
{
  id: 'galeotes', act: 2, title: 'Los presos encadenados', sub: 'Doce hombres van encadenados a remar en las galeras del rey. Quijote cree que van obligados.', map: [0.52, 0.62], mood: 'sad', wind: .1,
  async run(G) {
    const { W, prop } = G;
    G.scene('campo', [0, 1.4, 9]); field(G);
    const QA = QR(G, -2), SA = SR(G, -3.6);
    G.page(12, -2.2, 's');
    G.walk(SA.d, 1.6, .14);
    await G.walkSection(QA.q, 3.2);
    G.cam(7.8, 1.5, 11);
    const pres = [];
    for (let i = 0; i < 5; i++) {
      const name = i === 0 ? 'Ginés de Pasamonte' : 'Un preso';
      const A = G.twin(name, { s: .9, top: ['#c8372d', '#2f4a8a', '#5b6b2f', '#8a6a2a', '#6a3a5a'][i], bottom: '#3a2e24', cape: '#e9c46a', hair: '#3a2418', pitch: 150 + i * 15 }, { s: .9, top: '#9a8f80', bottom: '#4a3b2c', hair: '#3a2418', beard: i % 2 ? '#2a1a10' : null, browAng: .3, pitch: 150 + i * 15 }, 9 + i * .7, .6, -1);
      G.pose(A, 'hold'); pres.push(A);
    }
    G.E.tickFns.push(() => { pres.forEach(A => { if (!A.chain) { A.chain = W.mk(W.cyl(.012, .012, .7, 6), G.M.tin, G.E.world, 0, .95, 0, false); A.chain.rotation.z = Math.PI / 2; } A.chain.position.set(A.x + .35, .95, A.z + .12); A.chain.visible = !A.free; }); return G.E.envName !== 'campo'; });
    const guard = G.npc('Un guardia', { s: 1, top: '#5a5a3a', bottom: '#2a2420', hat: 'wide', item: 'lance', mustache: '#1a1410', pitch: 120 }, 13, .9, -1);
    for (const A of pres) G.walk(A, A.x - 1.2, .05); G.walk(guard, 11.8, .05);
    await G.wait(2); G.SFX.chain();
    await G.say(SA.s, 'Señor, esa es cadena de galeotes: gente que el rey manda a remar a las galeras por sus delitos.');
    await G.say(QA.q, '¿Forzados? ¿Van por la fuerza y no por su voluntad? ¡Aquí hay agravio que deshacer!');
    await G.look('Mantén presionado el sombrero de Sancho');
    await G.say(pres[0], 'Yo soy Ginés de Pasamonte, y estoy escribiendo el libro de mi vida. ¡Y todavía no la he terminado!');
    const c = await G.choose([{ t: '¡Liberarlos!', sub: 'Nadie debe ir por la fuerza', k: 'v' }, { t: 'Dejar que la justicia siga', sub: 'Algo habrán hecho', k: 's' }]);
    if (c === 0) {
      G.jar('v'); G.eyes(false); G.pose(QA.q, 'charge');
      await G.timing({ title: '¡Rompe la cadena! Toca en lo dorado', tries: 3, speed: 1.2 });
      G.SFX.chain(); G.SFX.clang(); G.walk(guard, 22, .25);
      for (const A of pres) { G.pose(A, 'armsUp'); A.free = true; }
      await G.say(QA.q, 'Sois libres. En pago, id al Toboso y contadle a Dulcinea esta hazaña.');
      await G.say(pres[0], '¿Al Toboso? ¡Ni loco! Muchachos… ¡a ellos!');
      for (let i = 0; i < 3; i++) { for (const A of pres) G.pose(A, 'sword'); await G.ticks(3); for (const A of pres) G.pose(A, 'stand'); G.SFX.thud(); G.dust(QA.q.x, 1.2, QA.q.z, 2, '#9a8a70'); await G.ticks(3); }
      G.dismount(QA.q, .5); G.laydown(QA.q); G.stars(QA.q.x, .7, QA.q.z);
      for (const A of pres) G.walk(A, 20, .18);
      G.W.setHat(SA.s.P, null);
      await G.say(SA.s, '¡Y se llevaron mi gorro! Por hacer el bien, nos dieron pedradas.');
      await G.say(QA.q, 'Siempre, Sancho, hacer bien a villanos es echar agua en el mar.');
      G.laydown(QA.q, false);
    } else {
      G.jar('s');
      await G.say(QA.q, 'Hmm… Que Dios os juzgue. Pero tratadlos bien, señor guardia.');
      await G.say(pres[0], '(Riéndose) ¡Adiós, Caballero de la Triste Figura! Ya saldrá usted en mi libro.');
      for (const A of pres) G.walk(A, -6, .06); G.walk(guard, -6, .06);
      await G.wait(1.5);
    }
  },
},
{
  id: 'sierra', act: 2, title: 'Penitencia en Sierra Morena', sub: 'Como los caballeros de sus libros, Quijote hace locuras por amor. Y le escribe una carta a Dulcinea.', map: [0.54, 0.78], mood: 'sad', wind: .15,
  async run(G) {
    const { W, prop, dual, THREE } = G;
    G.scene('campo', [0, 1.6, 9]); field(G, { mh: 4.2, mc: '#8a7656' });
    for (let x = -4; x < 14; x += 2.6) prop(W.rock(G.R(1, 1.8)), x, G.R(-2.4, -1.4));
    const QA = QR(G, -1), SA = SR(G, -2.6);
    // cabras que son unicornios
    for (let i = 0; i < 3; i++) {
      const sg = W.sheep('#d9cfc0'); const q = W.sheep('#ffffff'); W.mk(new THREE.ConeGeometry(.03, .28, 8), G.M.gold, q.body, 0, .5, .25).rotation.x = .7;
      dual(q.root, sg.root, 8 + i * 1.2, -1 + i * .3, { ry: -1.3 });
    }
    G.page(4.5, -1.6, 'q', .1);
    G.walk(SA.d, 1.4, .12);
    await G.walkSection(QA.q, 2.8);
    G.cam(5.5, 1.6, 10);
    await G.say(QA.q, 'Aquí, en estas montañas, haré penitencia como Amadís: locuras por amor a Dulcinea.');
    G.dismount(QA.q, .6); G.W.setHat(QA.q.P, null); G.W.setItem(QA.q.P, null);
    for (let i = 0; i < 2; i++) { await G.tumble(QA.q, .4, .8, 8); G.laydown(QA.q, false); }
    await G.say(SA.s, '¡Ay, señor! ¡Volteretas en camisa! No necesito ver más locuras para jurar que está loco.');
    await G.look('Mantén presionado el sombrero de Sancho: ¿qué hay entre las piedras?');
    await G.say(QA.q, '¿Ves esos unicornios, Sancho? Hasta los animales de la sierra vienen a ver mi penitencia.');
    await G.say(SA.s, 'Son cabras, señor. Y tienen hambre.');
    // la carta
    G.pose(QA.q, 'write'); G.W.setItem(QA.q.P, 'letter');
    await G.say(QA.q, 'Escribiré una carta a Dulcinea. Ayúdame a escogerla.');
    const a = await G.quiz('¿Cómo empieza la carta?', ['«Soberana y alta señora…»', '«Querida Dulcinea, ¿cómo está su mamá?»', '«Hola, soy yo»']);
    const b = await G.quiz('¿Qué le cuenta?', ['Que hace locuras en la sierra por ella', 'Que Sancho ronca mucho', 'Que el queso de la venta estaba duro']);
    const d = await G.quiz('¿Cómo la firma?', ['«Tuyo hasta la muerte, el Caballero de la Triste Figura»', '«Don Quijote, con prisa»', '«Atte.: el del caballo flaco»']);
    G.jar(a === 0 && b === 0 && d === 0 ? 'v' : 's');
    await G.say(QA.q, 'Toma, Sancho. Llévala al Toboso.');
    G.W.setItem(QA.q.P, null);
    await G.narr('Sancho se fue… y a medio camino se dio cuenta de que la carta se había quedado en el bolsillo de Quijote.', 3.6);
    await G.say(SA.s, '(Rascándose la cabeza) ¿Y ahora qué le digo a mi amo?');
    const c = await G.choose([{ t: 'Decir que Dulcinea le manda saludos', sub: 'Inventar para que esté feliz', k: 'v' }, { t: 'Contarle la verdad', sub: '«Perdí la carta, señor»', k: 's' }]);
    G.jar(c ? 's' : 'v');
    await G.say(SA.s, c ? 'Señor… la carta nunca salió de su bolsillo. Lo siento.' : 'La vi, señor: estaba cerniendo trigo en el patio, y me dijo que lo quiere mucho.');
    await G.say(QA.q, c ? 'Entonces la llevaré yo mismo en mi corazón, que es el mejor mensajero.' : '¿Cerniendo trigo? ¡Serían perlas, que sus manos convierten en perlas todo lo que tocan!');
  },
},
{
  id: 'micomicona', act: 2, title: 'La princesa Micomicona', sub: 'Una princesa de un reino lejano le pide ayuda a Quijote contra un gigante. ¿Será de verdad?', map: [0.63, 0.72], mood: 'q', wind: .1,
  async run(G) {
    const { W, prop, THREE } = G;
    G.scene('campo', [0, 1.4, 9]); field(G, { mh: 3.4, mc: '#8a7050' });
    for (let x = 1; x < 17; x += 2.6) prop(W.rock(G.R(1, 1.8)), x, G.R(-3.6, -2.2));
    const QA = QR(G, -2), SA = SR(G, -3.6);
    G.page(14, 1.8, 'both');
    G.walk(SA.d, 1.6, .14);
    await G.walkSection(QA.q, 3.6);
    G.cam(6.8, 1.5, 10.5);
    const dor = G.npc('La princesa Micomicona', { s: .88, top: '#e9c46a', skirt: '#7a2a5a', cape: '#c8372d', hat: 'crown', longHair: '#c9a24a', cheeks: true, pitch: 280 }, 9.4, .6, -1);
    const cura = G.npc('El licenciado', { s: .95, top: '#1c1a1a', bottom: '#1c1a1a', skirt: '#1c1a1a', hat: 'wide', hatColor: '#1c1a1a', pitch: 150 }, 11.4, .2, -1);
    const bo = { s: .9, top: '#6a5a3a', bottom: '#3a2e24', hat: 'cap', pitch: 190 };
    const barbA = G.npc('Su escudero', { ...bo, beard: '#a0522d', beardL: 3.4, beardN: 14 }, 10.6, 1.2, -1);
    const barbB = G.npc('Su escudero', { ...bo, mustache: '#3a2418' }, 10.6, 1.2, -1); barbB.hidden = true;
    const fallen = W.mk(W.ell(.13, .05, .09), G.paint('#a0522d', .95), G.E.world, 10.2, .05, 1.5); fallen.visible = false;
    G.pose(dor, 'kneel');
    await G.say(dor, '(De rodillas) ¡Oh, valeroso caballero! Soy la princesa Micomicona. Un gigante, Pandafilando de la Fosca Vista, me robó mi reino.');
    await G.say(QA.q, 'Levantaos, hermosa señora. No descansaré hasta vencer a ese gigante.');
    G.pose(dor, 'stand');
    await G.look('Mantén presionado el sombrero de Sancho');
    await G.narr('¡Sorpresa! Esta vez Sancho también ve una princesa. Y ya se imagina gobernando un pedazo de su reino.', 3.6);
    await G.say(SA.s, '¡Señor, cásese con ella! Será rey, y a mí me dará un condado. ¡Por fin!');
    await G.narr('(La «princesa» era Dorotea, una joven que ayudaba al cura y al barbero a llevar a Quijote de vuelta a casa.)', 4);
    G.SFX.whoosh(); barbA.hidden = true; barbB.hidden = false; fallen.visible = true;
    await G.say(barbB, '¡Ay! ¡Mis barbas!');
    await G.say(QA.q, '¡Válgame Dios! ¡Al escudero de la princesa se le cayeron las barbas de golpe!');
    const c = await G.choose([{ t: 'Creer en el ensalmo del licenciado', sub: 'Le pega la barba con una oración', k: 'v' }, { t: 'Sospechar del escudero', sub: '«Se parece al barbero…»', k: 's' }]);
    G.jar(c ? 's' : 'v');
    if (c === 1) {
      await G.say(SA.s, 'Oiga… ese escudero se parece muchísimo a maese Nicolás, el barbero de nuestro pueblo.');
      await G.say(barbB, '(Tapándose la cara) ¿Barbero? ¿Yo? Nunca he visto una navaja en mi vida.');
    }
    await G.walk(cura, 10.9, .1);
    await G.say(cura, '(Pegándole la barba) Con este ensalmo secreto… ¡listo! Como nueva.');
    barbA.hidden = false; barbB.hidden = true; fallen.visible = false; G.SFX.pop();
    await G.say(QA.q, c ? 'Hmm… Sancho, los encantadores pueden poner cualquier cara. Pero esa barba es muy rara.' : '¡Qué maravilla! Señor licenciado, algún día me tiene que enseñar ese ensalmo.');
    await G.say(dor, '¿Nos vamos, señor caballero? Mi reino queda… justo por el camino de su pueblo.');
    await G.say(QA.q, '¡Andando! ¡Al reino de Micomicón!');
  },
},
{
  id: 'cueros', act: 2, title: 'La batalla de los cueros de vino', sub: 'De noche, en la venta, Quijote pelea dormido contra un gigante.', map: [0.44, 0.8], mood: 'q', wind: 0,
  async run(G) {
    const { W, prop, dual, THREE } = G;
    G.scene('interior', [-.6, 1.4, 8]); G.light(.4);
    const lamp = new THREE.PointLight('#ffb35a', 3, 6, 1.4); lamp.position.set(-1, 2, 1); G.E.world.add(lamp);
    room(G);
    const skins = dual(W.giantHeads(4), W.wineskins(4), -1, -1.2);
    G.page(2.6, -1.1, 'q', 1.2);
    const s = G.sancho(-2.9, .8, 1, { hat: false });
    const vent = G.npc('El ventero', { s: .92, w: 1.6, belly: true, top: '#a07a4a', bottom: '#4a3b2c', apron: '#e9dfc8', hat: 'cap', mustache: '#2a1a10', cheeks: true, smile: 1, pitch: 130 }, 4.2, .8, -1);
    const q = G.quijote(-2, .5, 1, { armor: false, hat: 'bacia', item: 'sword', top: '#efe9dc' });
    G.pose(q, 'sword');
    await G.narr('Medianoche en la venta. Todos dormían… menos uno.', 3);
    await G.say(q, '(Dormido) ¡Tente, ladrón, malandrín! ¡Ya te tengo, gigante enemigo de la princesa Micomicona!');
    await G.say(s, '¡Corran, señores! ¡Mi amo está peleando con el gigante más grande del mundo!');
    await G.look('Mantén presionado el sombrero de Sancho');
    await G.say(s, '…Ah, no. Son los cueros de vino del ventero.');
    const c = await G.choose([{ t: '¡Ayudarlo contra el gigante!', sub: 'Corta las cabezas', k: 'v' }, { t: 'Despertarlo', sub: 'Antes de que rompa todo', k: 's' }]);
    if (c === 0) {
      G.jar('v'); G.eyes(false);
      const heads = skins.userData.dual.q.children.concat(skins.userData.dual.s.children);
      const items = skins.userData.dual.q.children.map((h, i) => ({ obj: h, r: .4, onGet: () => { h.visible = false; skins.userData.dual.s.children[i].visible = false; G.SFX.splash(); const p = W.mk(new THREE.CircleGeometry(G.R(.4, .7), 18), new THREE.MeshStandardMaterial({ color: '#5a1020', roughness: .15 }), G.E.world, -1 + i * .7, .012, -.6 + G.R(0, .6), false); p.rotation.x = -Math.PI / 2; } }));
      skins.userData.dual.pieces.forEach(p => p.th = 9);
      await G.tapGame({ title: '¡Toca las cabezas del gigante!', items, secs: 8 });
      await G.walk(vent, 2.4, .2);
      G.pose(vent, 'scared');
      await G.say(vent, '¡Mis cueros! ¡Mi vino tinto! ¡Este loco me arruinó!');
      await G.say(s, 'Pero, señor ventero… ¿no ve la sangre del gigante?');
      await G.say(vent, '¡Es vino, borrico, es vino!');
    } else {
      G.jar('s');
      await G.walk(s, -2.6, .15);
      for (let i = 0; i < 3; i++) { await G.shake(q, 2); }
      await G.say(q, '¿Eh? ¿Dónde está el gigante? ¿Y por qué estoy en camisa?');
      await G.say(vent, 'Mis cueros están enteros, ¡gracias a Dios y a este buen escudero!');
      G.pose(q, 'shrug');
    }
  },
},
{
  id: 'jaula', act: 2, title: 'El caballero encantado', sub: 'Dos figuras con máscara meten a Quijote en una jaula. Él cree que está encantado.', map: [0.23, 0.84], mood: 'sad', wind: .05,
  async run(G) {
    const { W, prop } = G;
    G.scene('campo', [0, 1.4, 9]); field(G);
    const cart = W.cageCart(); prop(cart, 2, .2);
    const q = G.quijote(2, .2, 1, { hat: 'bacia', item: false }); q.y = .6; G.pose(q, 'sit'); q.y = .62;
    const SA = SR(G, -1.2);
    const cura = G.twin('El encantador', { s: .95, top: '#2a2a5a', bottom: '#2a2a5a', skirt: '#2a2a5a', hat: 'wizard', hatColor: '#1a1a4a', beard: '#efe9dc', beardL: 2, pitch: 150 }, { s: .95, top: '#1e1a1a', bottom: '#1e1a1a', skirt: '#1e1a1a', hat: 'mask', pitch: 150 }, 4.2, .9, -1);
    const barb = G.twin('Otro encantador', { s: .9, top: '#3a1f40', bottom: '#3a1f40', hat: 'wizard', hatColor: '#5a1f6a', beard: '#efe9dc', beardL: 2, pitch: 190 }, { s: .9, top: '#e6dccb', bottom: '#5a4a3a', hat: 'mask', mustache: '#3a2418', pitch: 190 }, 5, .6, -1);
    G.page(7, 1.8, 's');
    G.cam(2.5, 1.6, 9);
    await G.narr('El cura y el barbero salieron a buscar a Quijote para llevarlo a casa. Se pusieron máscaras para que no los reconociera.', 4);
    await G.say(cura, '(Con voz de ultratumba) ¡Oh, Caballero de la Triste Figura! No te aflijas por esta prisión. Así lo quieren los encantadores.');
    await G.say(q, 'Acepto mi encantamiento con paciencia, como hacen los grandes caballeros.');
    await G.look('Mantén presionado el sombrero de Sancho');
    await G.say(SA.s, '(Bajito) Señor… esos «encantadores» son el cura y el barbero de nuestro pueblo. ¡Les conozco hasta los zapatos!');
    await G.say(q, 'Parecen ellos, Sancho, pero los encantadores toman la figura que quieren.');
    const c = await G.choose([{ t: 'Esperar como caballero encantado', sub: 'Con paciencia y canciones', k: 'v' }, { t: 'Pedir que lo dejen bajar', sub: 'A estirar las piernas', k: 's' }]);
    if (c === 0) {
      G.jar('v');
      await G.say(q, 'Cantaré para pasar el rato: «Nunca fuera caballero de damas tan bien servido…»');
      G.SFX.win();
    } else {
      G.jar('s');
      await G.say(SA.s, 'Señores encantadores, ¿lo dejan bajar un ratito? Hasta los encantados tienen que estirar las piernas.');
      await G.say(barb, '(Con voz normal) Bueno… pero solo un ratito.');
      q.y = 0; q.x = 3; q.z = 1.2; G.pose(q, 'stand'); await G.hop(q, .2);
      await G.say(q, '¡Ah, qué bien se está fuera del encantamiento!');
    }
    G.walk(SA.d, 9, .05);
    await G.wait(1.5);
  },
},
/* ======================= TERCER ACTO ======================= */
{
  id: 'disciplinantes', act: 2, title: 'La procesión', sub: 'De camino a casa, Quijote ve a unos encapuchados que llevan a una señora vestida de luto.', map: [0.32, 0.9], mood: 'sad', wind: .08,
  async run(G) {
    const { W, prop, dual } = G;
    G.scene('campo', [0, 1.4, 9]); field(G);
    prop(W.cageCart(), -4.6, -1.2);
    const QA = QR(G, -1.6), SA = SR(G, -3.2);
    G.page(14.4, 1.8, 'q');
    const lit = dual(W.andas('#1c1a1a', true), W.andas('#1c1a1a', false), 17, .6, { boil: false });
    const men = [];
    for (let i = 0; i < 4; i++) men.push(G.twin('Un encapuchado', { s: .92, top: '#1e1a1a', bottom: '#1e1a1a', skirt: '#1e1a1a', hat: 'hood', hatColor: '#141012', browAng: .5, pitch: 120 }, { s: .92, top: '#efe9dc', bottom: '#efe9dc', skirt: '#efe9dc', hat: 'hood', hatColor: '#efe9dc', pitch: 160 }, 16.4 + (i % 2) * 1.2, i < 2 ? .1 : 1.1, -1));
    let live = true;
    G.E.tickFns.push(() => { lit.position.x = (men[0].x + men[1].x) / 2; return !live; });
    await G.narr('De camino a casa, dejaron que Quijote saliera de la jaula a estirar las piernas. Entonces se oyó una trompeta triste a lo lejos.', 4);
    G.SFX.sad();
    for (const A of men) G.walk(A, A.x - 7, .05);
    await G.walkSection(QA.q, 3.4);
    G.cam(6.6, 1.6, 11);
    await G.wait(1);
    await G.say(QA.q, '¡Esos malandrines encapuchados llevan a una señora contra su voluntad! ¡Mira cómo pide ayuda!');
    await G.look('Mantén presionado el sombrero de Sancho');
    await G.say(SA.s, 'Señor, es una procesión: piden a Dios que llueva, porque hace meses que no cae una gota. Y la señora es una imagen de madera.');
    const c = await G.choose([{ t: '¡Liberar a la señora!', sub: 'Un caballero no pregunta dos veces', k: 'v' }, { t: 'Escuchar a Sancho', sub: 'Dejar pasar la procesión', k: 's' }]);
    if (c === 0) {
      G.jar('v'); G.eyes(false); G.pose(QA.q, 'charge'); QA.r.P.gallop = true;
      await G.say(QA.q, '¡Soltad a esa hermosa señora, cuyas lágrimas muestran que la lleváis contra su voluntad!');
      await G.timing({ title: '¡A la carga! Toca en lo dorado', tries: 3, speed: 1.2 });
      await ride(G, QA, 7.4, .25); QA.r.P.gallop = false;
      G.SFX.bonk(); G.dismount(QA.q, .6); G.laydown(QA.q); G.stars(QA.q.x, .7, QA.q.z);
      await G.narr('Uno de los hombres le dio un garrotazo con la horquilla de las andas. Quijote cayó redondo.', 3.4);
      await G.walk(SA.d, QA.q.x - 1.4, .2);
      await G.say(SA.s, '(Llorando) ¡Ay, flor de la caballería, que con un solo garrotazo acabaste tus días!');
      G.laydown(QA.q, false);
      await G.say(QA.q, '…No estoy muerto, Sancho. Ayúdame a subir a la carreta encantada. Volvamos a casa a descansar.');
    } else {
      G.jar('s'); G.dismount(QA.q, .6); G.pose(QA.q, 'kneel');
      for (const A of men) G.walk(A, -9, .05);
      await G.wait(2.4);
      await G.say(QA.q, 'Ojalá llueva pronto en estos campos, Sancho.');
      G.pose(QA.q, 'stand');
      await G.say(SA.s, '¡Mire, señor, una nube! Y no tiene cara de gigante: tiene cara de lluvia.');
    }
    await G.narr('Así volvió Quijote a su aldea, al final de su segunda salida. Pero no por mucho tiempo…', 3.6);
    live = false;
  },
},
{
  id: 'toboso', act: 3, title: 'Buscando a Dulcinea', sub: 'Sancho nunca ha visto a Dulcinea. Pero tiene una idea…', map: [0.5, 0.17], mood: 'q', wind: .08,
  async run(G) {
    const { W, prop } = G;
    G.scene('campo', [0, 1.4, 9]); field(G);
    for (let i = 0; i < 4; i++) prop(W.house({ w: G.R(1.4, 2), h: G.R(1, 1.4) }), -6 + i * 2.6, -4.5);
    const QA = QR(G, -2), SA = SR(G, -3.4);
    G.page(13, 1.6, 's');
    await G.narr('Un mes después, Quijote salió por tercera vez. Ahora todo el mundo había leído su historia en un libro.', 3.8);
    await G.walkSection(QA.q, 4.6);
    G.cam(7.5, 1.6, 10);
    await G.say(QA.q, 'Sancho, llévame a ver a mi señora Dulcinea. Tú ya la viste cuando le llevaste mi carta.');
    await G.say(SA.s, '(¿Y ahora? ¡Si nunca la vi!) …Espere aquí, señor, que yo la busco.');
    const girls = [];
    for (let i = 0; i < 3; i++) {
      const A = G.twin(i === 0 ? 'Dulcinea (según Sancho)' : 'Una doncella', { s: .85, top: ['#f1ece0', '#e9c46a', '#c8b0e0'][i], skirt: ['#c8372d', '#2f4a8a', '#5b6b2f'][i], hat: i === 0 ? 'crown' : null, longHair: '#d9b65a', cheeks: true, pitch: 280 + i * 10 }, { s: .85, top: '#8a7a5a', skirt: '#5a4636', hat: 'kerchief', hatColor: '#b9473a', longHair: '#3a2418', cheeks: true, nose: 1.2, pitch: 260 + i * 10 }, 12 + i * 1.1, .6 + i * .3, -1);
      girls.push(A);
    }
    G.eyes(false);
    for (const A of girls) G.walk(A, A.x - 2.6, .06);
    await G.wait(2.2);
    G.SFX.fanfare();
    await G.say(SA.s, '¡Señor! ¡Ahí viene la señora Dulcinea con dos doncellas, vestidas de oro y piedras preciosas!');
    await G.look('Mantén presionado el ojo para mirar detrás del cuento de Sancho');
    await G.say(QA.q, 'Yo no veo más que tres labradoras del pueblo, con olor a ajo…');
    await G.say(girls[0], '¡Apártense del camino, que tenemos prisa! ¡Uf, qué olor a ajo!');
    const c = await G.choose([{ t: 'Seguirle el juego a Sancho', sub: 'Que Quijote siga soñando', k: 'v' }, { t: 'Decirle la verdad a Quijote', sub: 'Son labradoras del pueblo', k: 's' }]);
    if (c === 0) {
      G.jar('v');
      await G.say(SA.s, '¡Oh princesa! Aquí está su caballero, de rodillas.');
      G.dismount(QA.q, 1); G.pose(QA.q, 'kneel');
      await G.say(QA.q, '¡Los malvados encantadores convirtieron a mi señora en labradora para que yo no la viera!');
    } else {
      G.jar('s');
      await G.say(SA.s, 'Señor… le dije una mentira. Nunca vi a Dulcinea. Esas son tres muchachas del pueblo.');
      G.pose(QA.q, 'sad');
      await G.say(QA.q, 'Gracias por decirme la verdad, Sancho. Mi Dulcinea vive en mi corazón; ahí nadie la puede encantar.');
    }
    for (const A of girls) G.walk(A, -6, .12);
    await G.wait(1);
  },
},
{
  id: 'cortes', act: 3, title: 'La carreta de la Muerte', sub: 'Por el camino viene una carreta con la Muerte, un ángel, un emperador… y el mismísimo diablo.', map: [0.58, 0.11], mood: 'q', wind: .1,
  async run(G) {
    const { W, prop } = G;
    G.scene('campo', [0, 1.4, 9]); field(G);
    const QA = QR(G, -2), SA = SR(G, -3.6);
    G.page(14, 1.8, 's');
    prop(W.cart(), 11, -.5, { s: 1.3 });
    const actor = (name, q, s, x, z, y = 0) => { const A = G.twin(name, q, s, x, z, -1); A.y = y; return A; };
    const death = actor('La Muerte', { s: .95, top: '#1a1616', bottom: '#1a1616', skirt: '#1a1616', hat: 'skull', item: 'staff', pitch: 90 }, { s: .95, top: '#1a1616', bottom: '#1a1616', skirt: '#1a1616', hair: '#3a2a20', item: 'cup', smile: 1.4, pitch: 160 }, 10.6, -.5, 1.24);
    const angel = actor('Un ángel', { s: .85, top: '#f8f4ee', skirt: '#f8f4ee', hat: 'halo', longHair: '#e9c46a', cheeks: true, pitch: 300 }, { s: .85, top: '#f8f4ee', skirt: '#f8f4ee', longHair: '#6a4a2a', item: 'cup', cheeks: true, smile: 1.4, pitch: 240 }, 11.5, -.5, 1.24);
    const emp = actor('Un emperador', { s: .9, top: '#7a2a5a', bottom: '#3a2a4a', cape: '#c8372d', hat: 'crown', beard: '#c9c1b4', beardL: 2, pitch: 130 }, { s: .9, top: '#7a2a5a', bottom: '#3a2a4a', cape: '#c8372d', hat: 'cap', beard: '#c9c1b4', beardL: 2, smile: 1.4, pitch: 150 }, 12.2, -.3, 1.24);
    const devil = actor('El Diablo', { s: .95, top: '#7a1a14', bottom: '#7a1a14', cape: '#2a0a08', hat: 'horns', item: 'staff', browAng: .5, pitch: 100 }, { s: .95, top: '#7a1a14', bottom: '#7a1a14', hair: '#2a1a10', smile: 1.4, pitch: 170 }, 9.4, .7);
    const jester = G.npc('El bojiganga', { s: .85, top: '#e9c46a', bottom: '#c8372d', hat: 'jester', smile: 1.5, pitch: 260 }, 12.8, 1.1, -1);
    G.walk(SA.d, 1.6, .14);
    await G.walkSection(QA.q, 3.6);
    G.cam(8.2, 1.7, 10);
    await G.say(QA.q, '¡Carretero, cochero, diablo o lo que seas! Dime quién eres y adónde llevas a gente tan extraña.');
    await G.say(devil, '(Con voz de trueno) ¡Somos las Cortes de la Muerte!');
    await G.look('Mantén presionado el ojo para mirar detrás de los disfraces');
    await G.say(devil, '(Con voz normal) …Bueno, somos la compañía de comedias de Angulo el Malo. Venimos de actuar y vamos al siguiente pueblo. Ni nos cambiamos de ropa.');
    await G.say(QA.q, 'Ah… Ya decía yo que algún engaño había aquí. Id con Dios, buena gente.');
    G.SFX.jingle(); await G.walk(jester, 6.4, .22); G.SFX.jingle(); G.SFX.jingle();
    G.pose(jester, 'armsUp');
    QA.r.P.gallop = true; G.SFX.whoosh();
    await G.walk(QA.r, 1.6, .3); QA.r.P.gallop = false;
    G.dismount(QA.q, .4); await G.tumble(QA.q, -1, 1.1, 10); G.stars(QA.q.x, .7, QA.q.z);
    await G.say(SA.s, '¡Señor! ¡El de los cascabeles asustó a Rocinante! ¿Está bien?');
    G.laydown(QA.q, false); G.pose(jester, 'laugh'); G.walk(jester, 13.6, .15);
    await G.say(QA.q, '¡Esto no se queda así! Les enseñaré a respetar a un caballero andante.');
    for (const A of [death, angel, emp]) A.y = 0;
    death.x = 9.4; angel.x = 10.2; emp.x = 11; devil.x = 8.6; [death, angel, emp, devil].forEach(A => { A.z = 1.2; G.pose(A, 'sword'); });
    G.cam(5.4, 1.6, 11);
    await G.narr('Los cómicos bajaron de la carreta y se pusieron en fila, cada uno con piedras en la mano.', 3.2);
    await G.say(SA.s, 'Señor, piénselo: entre todos ellos no hay ni un solo caballero andante. Y usted no puede pelear con quien no es caballero.');
    const c = await G.choose([{ t: '¡Atacar a la compañía!', sub: 'La Muerte, el Diablo y todos', k: 'v' }, { t: 'Hacerle caso a Sancho', sub: '«No son caballeros»', k: 's' }]);
    G.jar(c ? 's' : 'v');
    if (c === 0) {
      await G.say(QA.q, '¡Entonces que pelee mi escudero!');
      await G.say(SA.s, '¿Yo? ¡Ni loco! Contra la Muerte no hay escudero que valga.');
    }
    await G.say(QA.q, 'Bien dicho, Sancho. Dejemos a esos fantasmas y volvamos a buscar aventuras de verdad.');
    [death, angel, emp, devil].forEach(A => { G.pose(A, 'stand'); G.walk(A, 18, .12); });
    await G.wait(1.2);
  },
},
{
  id: 'espejos', act: 3, title: 'El Caballero de los Espejos', sub: 'De noche, en el bosque, un caballero cubierto de espejos reta a Quijote.', map: [0.59, 0.25], mood: 'q', wind: .08,
  async run(G) {
    const { W, prop } = G;
    G.scene('noche', [0, 1.4, 9]); field(G, { clouds: false });
    for (let x = -3; x < 16; x += 2.4) prop(W.tree(G.R(1.1, 1.5), '#3f4a2a'), x, G.R(-3.5, -2.2));
    const QA = QR(G, 1.6), SA = SR(G, .1);
    G.page(9.6, 2, 'q');
    G.cam(5, 1.5, 9.5);
    const ke = G.twin('El Caballero de los Espejos', { ...knight, mirrors: true, cape: '#2f4a8a', pitch: 140 }, { s: .95, w: .9, top: '#5a4a3a', bottom: '#3a2e24', mirrors: true, hair: '#6a4a2a', cheeks: true, pitch: 140 }, 8.2, .4, -1);
    const sq = G.twin('Su escudero', { s: .82, w: 1.3, top: '#6a5a3a', bottom: '#3a2e24', nose: 3.2, noseW: 1.8, hat: 'beret', pitch: 200 }, { s: .82, w: 1.3, top: '#6a5a3a', bottom: '#3a2e24', nose: .8, hat: 'beret', cheeks: true, pitch: 200 }, 9.4, 1.1, -1);
    G.eyes(false);
    await G.say(ke, '¡Yo he vencido al famoso Don Quijote de la Mancha! Y lo he hecho confesar que mi dama es más hermosa que Dulcinea.');
    await G.say(QA.q, '¡Mentira! Don Quijote soy yo. Y lo voy a probar con mi lanza.');
    await G.say(SA.s, '(Al escudero) Válgame Dios, ¡qué nariz tan grande tiene usted! ¡Le llega a la boca!');
    await G.look('Mantén presionado el ojo para mirar detrás de la armadura');
    await G.narr('Era el bachiller Sansón Carrasco, vecino de Quijote. Quería vencerlo para obligarlo a volver a casa y curarse.', 3.8);
    await G.say(QA.q, '¡En guardia!');
    G.pose(QA.q, 'charge'); QA.r.P.gallop = true;
    const sc = await G.timing({ title: '¡Justa! Toca en lo dorado', tries: 3, speed: 1.1 });
    await ride(G, QA, 7, .25); QA.r.P.gallop = false;
    G.SFX.clang(); G.stars(ke.x, 1.8, ke.z); G.laydown(ke);
    await G.say(QA.q, sc > .3 ? '¡Vencido! ¡Ahora veamos tu cara!' : '¡Uf! Su caballo no quiso correr… ¡pero vencido!');
    G.E.eyes.target = 1; await G.wait(.6);
    await G.say(QA.q, '¡Sancho! ¡Es la cara del bachiller Sansón Carrasco! ¡Mira lo que pueden los encantadores!');
    G.E.eyes.target = 0;
    const c = await G.choose([{ t: 'Que confiese que Dulcinea es la más bella', sub: 'Como manda la caballería', k: 'v' }, { t: 'Ayudarlo a levantarse', sub: 'Y preguntarle quién es', k: 's' }]);
    if (c === 0) { G.jar('v'); await G.say(ke, 'Lo confieso: Dulcinea es la más hermosa. Ay, mis costillas…'); }
    else { G.jar('s'); await G.say(ke, '(Bajito) Soy Sansón, de su pueblo… y la próxima vez ganaré yo.'); }
    G.laydown(ke, false);
    await G.say(QA.q, 'Sea quien sea, Sancho, hoy fue un buen día para la caballería.');
  },
},
{
  id: 'leon', act: 3, title: 'El caballero de los leones', sub: 'Un carro lleva un león enorme para el rey. Esta vez no hay ningún truco.', map: [0.68, 0.3], mood: 'q', wind: .08,
  async run(G) {
    const { W, prop } = G;
    G.scene('campo', [0, 1.4, 9]); field(G);
    const QA = QR(G, -2), SA = SR(G, -3.6);
    const cage = W.cageCart(); prop(cage, 10, -.2);
    const lion = G.W.lion();
    const keeper = G.npc('El leonero', { s: .95, top: '#7a3a2a', bottom: '#3a2e24', hat: 'cap', mustache: '#2a1a10', pitch: 160 }, 11.4, 1.1, -1);
    const lionAc = G.actor(lion, 10, -.2, -1); lionAc.y = .6; lionAc.name = 'El león';
    G.page(6, 2, 'both');
    G.walk(SA.d, 1.6, .14);
    await G.walkSection(QA.q, 3.6);
    G.cam(8, 1.6, 10);
    await G.say(keeper, 'Llevo dos leones bravos que el gobernador de Orán manda al rey. ¡Y tienen mucha hambre!');
    await G.say(QA.q, '¿Leoncitos a mí? ¡Abrid la jaula, que les mostraré quién es Don Quijote de la Mancha!');
    await G.look('Mantén presionado el ojo para mirar detrás');
    await G.narr('Esta vez no hay truco ni encantamiento. El león es de verdad. Y Quijote lo sabe.', 3.4);
    await G.say(SA.s, '¡Señor! ¡Que no son molinos ni ovejas! ¡Es un león de verdad, con dientes de verdad!');
    const c = await G.choose([{ t: 'Pararse frente a la jaula', sub: 'Con la espada en alto', k: 'v' }, { t: 'Que Sancho y el leonero se escondan primero', sub: 'Lejos del peligro', k: 's' }]);
    G.jar(c ? 's' : 'v');
    if (c === 1) { G.walk(SA.d, -3, .2); G.walk(keeper, 15, .2); await G.say(QA.q, 'Escondeos lejos. Esta aventura es solo mía.'); }
    G.dismount(QA.q, 1); G.W.setItem(QA.q.P, 'sword'); G.pose(QA.q, 'sword'); await G.walk(QA.q, 8.6, .08);
    G.cam(9.2, 1.4, 6);
    G.SFX.chain(); await G.narr('El leonero abrió la puerta de la jaula…', 2.2);
    lion.headBase = 1.6; G.SFX.roar();
    await G.holdGame({ title: 'No te muevas. El león te está mirando.', secs: 4.5, label: 'Mantén presionado sin soltar' });
    lion.headBase = .9; G.SFX.yawn();
    await G.narr('El león se estiró, abrió una boca enorme… bostezó, le dio la espalda a Quijote ¡y se volvió a echar!', 3.6);
    lionAc.facing = 1;
    await G.say(QA.q, '¡Ja! ¡Tiene miedo! Desde hoy me llamaréis el Caballero de los Leones.');
    await G.say(SA.s, '(Saliendo de su escondite) Señor, usted es el hombre más valiente… o el más loco del mundo.');
  },
},
{
  id: 'camacho', act: 3, title: 'Las bodas de Camacho', sub: 'Una boda enorme, con ollas del tamaño de tinajas. Pero la novia quiere a otro…', map: [0.74, 0.18], mood: 'q', wind: .05,
  async run(G) {
    const { W, prop, THREE } = G;
    G.scene('campo', [0, 1.6, 10]); field(G);
    prop(W.house({ w: 2.4, h: 1.3 }), 12.4, -4);
    const pots = [];
    for (let i = 0; i < 3; i++) { const p = W.pot(.85); prop(p, 4.6 + i * 1.9, -1.8, { boil: false }); pots.push(p); }
    prop(W.table(2.4), 11.4, -.6);
    for (let i = 0; i < 6; i++) { const f = W.mk(W.box(.22, .3, .01), G.cloth(['#c8372d', '#e9c46a', '#2f4a8a'][i % 3]), G.E.world, 9.4 + i * .8, 2.1, -2.2); f.rotation.z = Math.PI / 4; }
    W.mk(W.cyl(.006, .006, 5, 4), G.M.string, G.E.world, 11.4, 2.15, -2.2, false).rotation.z = Math.PI / 2;
    const q = G.quijote(1.4, .5, 1, { item: false }); const s = G.sancho(2.6, .9, 1);
    G.page(14, 1.8, 's');
    await G.narr('En una aldea celebraban la boda del rico Camacho con la hermosa Quiteria. Había comida para un ejército.', 3.8);
    G.cam(5, 1.7, 9.5);
    await G.say(s, '¡Señor! ¡Ollas como tinajas! ¡Y un novillo entero asándose! ¡Esta sí es una aventura!');
    const cook = G.npc('Un cocinero', { s: .9, w: 1.4, belly: true, top: '#efe9dc', bottom: '#3a2e24', apron: '#f8f4ee', hat: 'cap', hatColor: '#f8f4ee', mustache: '#2a1a10', smile: 1.2, pitch: 130 }, 8.6, .4, -1);
    await G.say(cook, 'Tome el cucharón, buen hombre, y saque lo que quiera. ¡Hoy en esta boda come todo el mundo!');
    await G.walk(s, 6.4, .12);
    const hens = [];
    for (let i = 0; i < 5; i++) {
      const h = new THREE.Group(); const goose = i % 3 === 2;
      W.mk(W.ell(.12, .09, .14), G.paint(goose ? '#e8e2d4' : '#f4ead8', .8), h);
      W.mk(new THREE.ConeGeometry(.025, .06, 6), G.paint('#e9a030', .5), h, 0, .02, .15).rotation.x = Math.PI / 2;
      if (!goose) W.mk(W.ell(.03, .03, .03), G.paint('#c8372d', .6), h, 0, .09, .09);
      const p = pots[i % 3]; prop(h, p.position.x + (i < 3 ? -.15 : .2), p.position.z + .1, { y: .85, boil: false });
      h.userData.ph = i * 1.7; hens.push(h);
    }
    let bob = true;
    G.E.tickFns.push(() => { hens.forEach(h => { if (h.visible) h.position.y = .78 + Math.max(0, Math.sin(G.E.tick * .35 + h.userData.ph)) * .35; }); pots.forEach(p => p.userData.flame && (p.userData.flame.scale.y = .8 + G.rnd() * .5)); return !bob; });
    const got = await G.tapGame({ title: '¡Ayuda a Sancho a sacar gallinas y gansos de la olla!', items: hens.map(h => ({ obj: h, r: .35, onGet: () => { h.visible = false; G.SFX.splash(); } })), secs: 9 });
    bob = false;
    if (got >= 4) G.jar('s');
    await G.say(s, got >= 3 ? '¡Tres gallinas y dos gansos! Esto es la gloria.' : '¡Algo es algo! Más vale una gallina en la mano que cien en la olla.');
    // la boda
    const cama = G.npc('Camacho el rico', { s: 1, top: '#2f4a8a', bottom: '#1e2a4a', cape: '#e9c46a', hat: 'plume', mustache: '#3a2418', pitch: 140 }, 10.2, .6, -1);
    const qui = G.npc('Quiteria', { s: .88, top: '#f8f4ee', skirt: '#f8f4ee', hat: 'wreath', longHair: '#6a3a1a', cheeks: true, pitch: 290 }, 11.1, .7, -1);
    const bo = { s: .9, top: '#5a4a3a', bottom: '#3a2e24', cape: '#3a2e24', hair: '#2a1a10', pitch: 170 };
    const bas = G.twin('Basilio', { ...bo, browAng: -.45, smile: .1 }, { ...bo, smile: 1.8, browAng: .2 }, 13.6, .6, -1);
    G.walk(cook, 18, .2);
    q.x = 7.4; q.z = .3; s.x = 6.4; s.z = .7; q.facing = 1; s.facing = 1;
    G.cam(9.6, 1.6, 9);
    G.SFX.fanfare();
    await G.walk(bas, 11.9, .1);
    await G.say(bas, '¡Quiteria! Tú y yo nos queremos desde niños. Si no puedo casarme contigo, me muero de tristeza aquí mismo.');
    G.laydown(bas); G.SFX.thud();
    await G.say(bas, '(Desde el suelo, con voz débil) Quiteria… cásate conmigo antes de que me muera. Así moriré feliz.');
    await G.look('Mantén presionado el ojo para mirar detrás del desmayo');
    await G.narr('Basilio no se estaba muriendo: lo tenía todo preparado para que Quiteria pudiera elegirlo a él.', 3.6);
    const c = await G.choose([{ t: '«¡Que se casen!»', sub: 'Quijote defiende el amor verdadero', k: 'v' }, { t: '«¿Y la comida de Camacho?»', sub: 'Sancho piensa con la barriga', k: 's' }]);
    G.jar(c ? 's' : 'v');
    if (c === 0) await G.say(q, 'Los que se quieren de verdad merecen estar juntos. ¡Que nadie se interponga!');
    else await G.say(s, 'Yo estoy con Camacho: el que tiene ollas así de grandes, tiene razón. …Pero bueno, que se casen.');
    await G.say(qui, 'Sí, Basilio. Me caso contigo.');
    G.laydown(bas, false); G.pose(bas, 'armsUp'); await G.hop(bas, .3);
    await G.say(bas, '¡Milagro no, ingenio! ¡Ingenio!');
    G.pose(cama, 'hipsHands');
    await G.say(cama, '¡Me engañaron! …Bah. Que se quede la comida para todos. ¡Siga la fiesta!');
    G.pose(cama, 'stand'); G.SFX.win();
    await G.say(s, '(Con la boca llena) Señor, esta es la mejor aventura de toda la historia.');
  },
},
{
  id: 'montesinos', act: 3, title: 'La cueva de Montesinos', sub: 'Quijote baja con una cuerda a una cueva profunda. Lo que ve allá abajo… ¿es verdad o un sueño?', map: [0.63, 0.43], mood: 's', wind: .1,
  async run(G) {
    const { W, prop, dual, THREE } = G;
    G.scene('campo', [0, 1.4, 9]); field(G);
    prop(W.caveMouth(), 4, -1.5, { boil: false });
    const q = G.quijote(2.4, .4, 1, { item: false }); const s = G.sancho(1, .8, 1);
    G.cam(3, 1.6, 9);
    await G.say(q, 'Bajaré a la cueva de Montesinos a ver sus maravillas. Átame bien la cuerda, Sancho.');
    await G.say(s, '¡Dios lo acompañe, señor! Y vuelva, que si no, ¿quién me da mi ínsula?');
    await G.walk(q, 4); q.hidden = true; G.SFX.whoosh();
    await G.fade(0);
    // el sueño
    G.scene('cueva', [0, 1.6, 10]);
    const cave = new THREE.Group(); for (let i = 0; i < 9; i++) W.mk(W.carve(new THREE.DodecahedronGeometry(G.R(.6, 1.2), 1), .1), G.paint('#3a3040', .95), cave, -6 + i * 1.5, G.R(.2, 2.6), G.R(-2.5, -1));
    const palace = new THREE.Group(); const pm = new THREE.MeshStandardMaterial({ color: '#9fc8f0', emissive: '#4a6aa8', emissiveIntensity: .6, metalness: .3, roughness: .1, transparent: true, opacity: .8 });
    for (let i = 0; i < 5; i++) { W.mk(W.cyl(.25, .3, 3.2, 12), pm, palace, -3 + i * 1.5, 1.6, -1.5); }
    W.mk(W.box(7.5, .3, 1.4), pm, palace, 0, 3.3, -1.5);
    dual(palace, cave, 0, 0);
    const mont = G.twin('Montesinos', { s: 1.05, top: '#e9e0f0', bottom: '#4a2a6a', cape: '#6a2a8a', beard: '#f8f4ee', beardL: 3, hat: 'crown', pitch: 120 }, { s: .3, top: '#2a2420', bottom: '#2a2420', pitch: 400 }, 2, .2, -1);
    const qd = G.quijote(-2, .5, 1, { item: false });
    const hang = W.mk(W.cyl(.01, .01, 6, 4), G.M.string, G.E.world, -2, 4, .5, false);
    G.page(3.4, 1, 'q');
    await G.fade(1);
    await G.narr('Quijote se quedó dormido en la cuerda… o eso dice Sancho. Quijote dice que despertó en un palacio de cristal.', 4);
    await G.say(mont, '¡Bienvenido, valeroso Don Quijote! Hace siglos que te esperamos en este palacio encantado.');
    await G.look('Mantén presionado el ojo: ¿dónde está Quijote de verdad?');
    await G.narr('Detrás del sueño: una cueva oscura, un murciélago y un caballero dormido colgando de una cuerda.', 3.4);
    await G.say(qd, '¡Y vi a Dulcinea, encantada, dando saltos como una cabra!');
    await G.fade(0);
    G.scene('campo', [3, 1.6, 9]); field(G);
    prop(W.caveMouth(), 4, -1.5, { boil: false });
    const q2 = G.quijote(4, .4, -1, { item: false }); const s2 = G.sancho(2.2, .8, 1);
    G.laydown(q2);
    await G.fade(1);
    await G.say(s2, '¡Ya salió! Estuvo allá abajo una hora, señor.');
    G.laydown(q2, false);
    await G.say(q2, '¿Una hora? ¡Estuve tres días con sus noches!');
    const c = await G.choose([{ t: 'Creerle a Quijote', sub: 'Tres días en un palacio', k: 'v' }, { t: 'Decirle que fue un sueño', sub: 'Una hora dormido', k: 's' }]);
    G.jar(c ? 's' : 'v');
    await G.say(s2, c ? 'Fue un sueño, señor. Los sueños sueños son.' : 'Bueno… si usted lo dice, serían tres días. ¡Pues qué hambre tendrá!');
    await G.say(q2, c ? 'Quizá, Sancho. Pero fue el sueño más hermoso de mi vida.' : '¡Ninguna, Sancho! En los palacios encantados no da hambre.');
  },
},
{
  id: 'retablo', act: 3, title: 'El retablo de Maese Pedro', sub: 'Un titiritero cuenta una historia de caballeros con muñecos. Quijote se emociona… demasiado.', map: [0.72, 0.5], mood: 'q', wind: 0,
  async run(G) {
    const { W, prop, THREE } = G;
    G.scene('interior', [-.4, 1.5, 8.5]); G.light(.7); room(G);
    const th = W.puppetTheater(); prop(th, 1, -1.2, { boil: false });
    const pups = [];
    const mk = (name, col, hat, x) => { const p = W.miniPuppet(col, hat); p.body.scale.setScalar(.42); G.E.world.add(p.root); p.root.position.set(x, 1.15, -.75); p.root.rotation.y = .9; W.pose(p, W.POSE.stand, true); W.applyPose(p); pups.push(p); return p; };
    const gai = mk('Gaiferos', '#2f4a8a', 'helmetFull', .2);
    const mel = mk('Melisendra', '#e9c46a', 'crown', 1.4);
    const moros = [mk('', '#6a2a2a', 'wizard', 2.2), mk('', '#5a2a5a', 'wizard', 2.6), mk('', '#6a4a2a', 'wizard', -.4)];
    const pedro = G.twin('Maese Pedro', { s: .9, top: '#4a6a3a', bottom: '#3a2e24', hat: 'wide', pitch: 150 }, { s: .9, top: '#4a6a3a', bottom: '#3a2e24', hat: 'wide', beard: '#2a1a10', browAng: .4, pitch: 150 }, 1, -1.9, 1);
    pedro.hidden = true;
    G.page(-2.6, .4, 'both', 1.1);
    const q = G.quijote(-2.6, 1, 1, { item: false }); const s = G.sancho(-3.4, 1.3, 1);
    const boy = G.npc('El muchacho', { s: .6, top: '#c8372d', bottom: '#3a2e24', hat: 'cap', cheeks: true, pitch: 300 }, 3, .6, -1);
    let dance = true; G.E.tickFns.push(() => { pups.forEach((p, i) => { if (p.root.visible) p.root.position.y = 1.15 + Math.abs(Math.sin(G.E.tick * .5 + i)) * .12; }); return !dance; });
    await G.narr('En una venta, Maese Pedro presentó su famoso retablo: la historia de Melisendra, rescatada por Gaiferos de los moros.', 4);
    await G.say(boy, '¡Miren, señores! Gaiferos rescata a Melisendra de la torre… ¡y los moros los persiguen!');
    await G.look('Mantén presionado el ojo para mirar detrás del retablo');
    await G.narr('Detrás del telón, Maese Pedro movía los hilos. Tenía un parche en el ojo… ¿no era Ginés de Pasamonte, el preso que Quijote liberó?', 4.2);
    pedro.hidden = false; G.E.tickFns.push(() => { pedro.hidden = G.E.eyes.v < .5; return !dance; });
    await G.say(q, '¡No consentiré que persigan a tan famoso caballero! ¡Deteneos, canalla malnacida!');
    const c = await G.choose([{ t: '¡Ayudar a Gaiferos!', sub: 'Atacar a los moros', k: 'v' }, { t: 'Recordarle que son títeres', sub: '«¡Son de cartón, señor!»', k: 's' }]);
    if (c === 0) {
      G.jar('v'); G.eyes(false); G.W.setItem(q.P, 'sword'); G.pose(q, 'sword'); await G.walk(q, -.6, .14);
      await G.tapGame({ title: '¡Toca a los moros del retablo!', items: moros.map(p => ({ obj: p.root, r: .3, onGet: () => { p.root.visible = false; G.SFX.wood(); G.dust(p.root.position.x, 1.2, -.8, 3, '#c9a27c'); } })), secs: 7 });
      await G.say(pedro, '¡Mis títeres! ¡Mi retablo! ¡Me arruinó!');
      await G.say(q, 'Perdonad, buen hombre… los encantadores me hicieron ver moros de verdad. Os pagaré todo.');
      G.SFX.coin(0); G.SFX.coin(2); G.SFX.coin(4);
    } else {
      G.jar('s');
      await G.say(s, '¡Señor, son de cartón y madera! ¡Como nosotros, si lo piensa bien!');
      G.pose(q, 'think');
      await G.say(q, 'Hmm… Tienes razón, Sancho. Pero qué bien los mueve. ¡Bravo, Maese Pedro!');
      G.SFX.win();
    }
    dance = false;
  },
},
{
  id: 'barco', act: 3, title: 'El barco encantado', sub: 'A orillas del río Ebro, un barquito sin remos. Para Quijote, un barco encantado que lo llama a una aventura.', map: [0.66, 0.6], mood: 'q', wind: .15,
  async run(G) {
    const { W, prop, dual, THREE } = G;
    G.scene('campo', [0, 1.4, 10]); field(G);
    const river = W.mk(new THREE.PlaneGeometry(200, 2.6, 40, 3), G.M.water, G.E.world, 0, .025, -1.6, false); river.rotation.x = -Math.PI / 2;
    G.E.tickFns.push(() => { river.position.y = .025 + Math.sin(G.E.tick * .4) * .01; return G.E.envName !== 'campo'; });
    prop(W.tree(1.3), 1, -.2);
    const boat = W.boat(); prop(boat, 2.6, -1, { boil: false });
    const ac = W.acena(); G.spin(ac.userData.spin, .05);
    dual(W.castle(), ac, 15, -2.4);
    const QA = QR(G, -3), SA = SR(G, -4.4);
    G.page(13.4, 1.9, 's');
    G.walk(SA.d, -.6, .14);
    await G.walkSection(QA.q, .6);
    G.cam(2.4, 1.5, 9);
    await G.say(QA.q, 'Sancho, este barco sin remos ni marinero está aquí por encantamiento. Me llama para socorrer a algún caballero en apuros.');
    await G.look('Mantén presionado el ojo para mirar detrás del encantamiento');
    await G.say(SA.s, 'Es la barca de un pescador, señor. Mire: está amarrada a ese árbol.');
    const c0 = await G.choose([{ t: 'Subir al barco encantado', sub: '¡A la aventura!', k: 'v' }, { t: 'Buscar al dueño primero', sub: 'Mejor no llevarse lo ajeno', k: 's' }]);
    G.jar(c0 ? 's' : 'v');
    if (c0 === 1) await G.say(SA.s, '¡Señor pescador! ¿Hay alguien? …Nadie. Bueno, subimos un ratito y se la devolvemos.');
    G.dismount(QA.q, 1); G.dismount(SA.s, 1);
    const q = QA.q, s = SA.s;
    const sit = () => { q.x = boat.position.x - .35; s.x = boat.position.x + .35; };
    q.z = -1; s.z = -1; q.y = .12; s.y = .12; G.pose(q, 'sit'); G.pose(s, 'sit'); sit();
    await G.narr('Desataron la barca y el río se la llevó despacito, río abajo. Rocinante y el Rucio se quedaron mirando.', 3.4);
    let moving = true, sp = .03;
    G.E.tickFns.push(() => { if (moving) { boat.position.x += sp; boat.rotation.z = Math.sin(G.E.tick * .5) * .04; sit(); G.cam(boat.position.x + 1.6, 1.5, 9); } return !moving; });
    await G.say(q, 'Ya debemos de haber navegado setecientas u ochocientas leguas. ¡Pronto pasaremos la línea del Ecuador!');
    await G.say(s, '(Mirando atrás) Señor, todavía veo a Rocinante y al Rucio. No hemos avanzado ni un tiro de piedra.');
    while (boat.position.x < 8.6) await G.ticks(2);
    const mil = [];
    for (let i = 0; i < 3; i++) mil.push(G.twin('Un malandrín', { s: .9, top: '#2a1f2a', bottom: '#1a1414', cape: '#1a1414', hat: 'hood', hatColor: '#1a1414', browAng: .5, item: 'staff', pitch: 110 }, { s: .9, top: '#f4f1e6', bottom: '#e9e2d2', hat: 'cap', hatColor: '#f4f1e6', skin: '#f4ece0', item: 'staff', pitch: 170 + i * 20 }, 13.2 + i * .8, .6 + (i % 2) * .5, -1));
    await G.say(q, '¡Allí! Un castillo donde tienen preso a algún caballero, o a alguna reina, o a una princesa.');
    await G.say(mil[0], '¡Eh, locos! ¿Adónde van? ¡Que la rueda del molino los va a hacer pedazos!');
    await G.look('Mantén presionado el ojo para mirar detrás');
    await G.narr('No eran malandrines: eran molineros, blancos de harina de pies a cabeza, que salían con palos para detener la barca.', 3.6);
    const c = await G.choose([{ t: '¡Desafiar a los malandrines!', sub: 'Espada en mano', k: 'v' }, { t: 'Agarrarse fuerte a la barca', sub: 'La corriente es muy fuerte', k: 's' }]);
    G.jar(c ? 's' : 'v');
    if (c === 0) { G.W.setItem(q.P, 'sword'); G.pose(q, 'sword'); await G.say(q, '¡Canalla malvada! ¡Dejad libre a la persona que tenéis presa en esa fortaleza!'); }
    else { G.pose(s, 'hold'); G.pose(q, 'hold'); await G.say(s, '¡Agárrese, señor, que esto se mueve más que el Rucio cuando ve una burra!'); }
    sp = .07;
    G.E.tickFns.push(() => { if (moving) boat.rotation.z = ((G.E.balanceP ?? .5) - .5) * .6; return !moving; });
    await G.balance({ title: '¡La corriente los arrastra hacia la rueda! Que no se caigan', secs: 6 });
    moving = false; G.SFX.wood(); G.SFX.splash(); G.SFX.water();
    boat.rotation.z = 1.2; boat.position.y = -.15;
    G.laydown(q); G.laydown(s); q.y = -.1; s.y = -.1;
    G.cam(boat.position.x + .6, 1.4, 8);
    await G.narr('¡CRAC! La barca chocó contra la rueda y se hizo pedazos. Los molineros sacaron a los dos del agua, empapados.', 3.6);
    q.y = 0; s.y = 0; q.z = .7; s.z = 1.1; G.laydown(q, false); G.laydown(s, false); G.pose(q, 'stand'); G.pose(s, 'stand'); G.W.setItem(q.P, false);
    const fisher = G.npc('El pescador', { s: .9, top: '#5a6a7a', bottom: '#3a2e24', hat: 'wide', beard: '#3a2a20', pitch: 150 }, boat.position.x - 3, 1, 1);
    await G.walk(fisher, q.x - 1, .14);
    await G.say(fisher, '¡Mi barca! ¡Mi barquita! ¡Me la tienen que pagar!');
    G.SFX.coin(0); G.SFX.coin(2); G.SFX.coin(4);
    await G.say(q, 'Pagaré la barca, buen hombre. Y basta: este castillo debe de estar guardado para otro caballero. Yo ya no puedo más.');
    await G.say(s, '(Escurriéndose la barba) Señor… la próxima aventura, por favor, que sea en tierra firme.');
  },
},
{
  id: 'duques', act: 3, title: 'El palacio de los duques', sub: 'Unos duques que leyeron el libro reciben a Quijote como a un gran caballero… para reírse de él.', map: [0.79, 0.4], mood: 'q', wind: .05,
  async run(G) {
    const { W, prop } = G;
    G.scene('campo', [0, 1.6, 10]); field(G);
    prop(W.palace(), 9, -3, { boil: false });
    const QA = QR(G, -2), SA = SR(G, -3.6);
    G.page(13, 1.8, 's');
    G.walk(SA.d, 1.6, .14);
    await G.walkSection(QA.q, 4);
    G.cam(8.5, 1.6, 10);
    const du = G.twin('El duque', { s: 1, top: '#2f4a8a', bottom: '#1e2a4a', cape: '#8a2a2a', hat: 'plume', mustache: '#3a2418', pitch: 140, smile: .5 }, { s: 1, top: '#2f4a8a', bottom: '#1e2a4a', cape: '#8a2a2a', hat: 'plume', mustache: '#3a2418', smile: 1.4, pitch: 140 }, 9, .4, -1);
    const dq = G.twin('La duquesa', { s: .9, top: '#e9c46a', skirt: '#7a2a5a', hat: 'crown', longHair: '#c9a24a', cheeks: true, pitch: 260 }, { s: .9, top: '#e9c46a', skirt: '#7a2a5a', hat: 'crown', longHair: '#c9a24a', cheeks: true, smile: 1.4, pitch: 260 }, 10, .8, -1);
    const serv = [];
    for (let i = 0; i < 3; i++) { const A = G.twin('Un criado', { s: .85, top: '#efe9dc', bottom: '#3a2e24', hat: 'cap', pitch: 200 }, { s: .85, top: '#efe9dc', bottom: '#3a2e24', hat: 'cap', smile: 1.5, pitch: 200 }, 11 + i * .7, .2 + i * .3, -1); serv.push(A); }
    for (const A of serv) G.pose(A, 'bow');
    G.SFX.fanfare();
    await G.say(du, '¡Bienvenido, flor y nata de los caballeros andantes! ¡Hemos leído todas sus hazañas!');
    await G.say(QA.q, '¡Por fin un castillo donde me tratan como a un caballero de los libros!');
    await G.look('Mantén presionado el ojo para mirar detrás de las reverencias');
    for (const A of serv) G.pose(A, 'laugh');
    await G.narr('Detrás de las reverencias, todos se tapaban la boca para no reírse. Los duques preparaban bromas para divertirse con él.', 4);
    for (const A of serv) G.pose(A, 'bow');
    await G.say(dq, 'Y usted debe ser el gracioso Sancho Panza. ¿Es verdad que su amo le prometió una ínsula?');
    await G.say(SA.s, '¡Verdad verdadera, señora! Y aquí donde me ve, yo gobernaría mejor que muchos, porque tengo buen apetito… digo, buen juicio.');
    const c = await G.choose([{ t: 'Aceptar los honores', sub: 'Disfrutar ser famoso', k: 'v' }, { t: 'Sospechar de tanta amabilidad', sub: 'Algo traman', k: 's' }]);
    G.jar(c ? 's' : 'v');
    await G.say(QA.q, c ? 'Sancho… tanta reverencia me da mala espina. Estemos atentos.' : '¡Acepto vuestra hospitalidad, señores duques! Contaré mis aventuras en la cena.');
    await G.say(du, '(Guiñando un ojo a sus criados) Prepárenlo todo para mañana…');
  },
},
{
  id: 'clavileno', act: 3, title: 'Clavileño, el caballo volador', sub: 'Un caballo de madera que vuela por los aires, si se cierra bien los ojos.', map: [0.85, 0.27], mood: 'q', wind: .35,
  async run(G) {
    const { W, prop, THREE } = G;
    G.scene('campo', [0, 2, 9]); field(G, { clouds: false });
    const garden = new THREE.Group(); prop(garden, 0, 0);
    prop(W.palace(), 0, -5, { boil: false, s: .8 });
    const clouds = [];
    const flyG = new THREE.Group();
    for (let i = 0; i < 12; i++) { const c = W.cloud(G.R(.8, 1.4)); c.position.set(G.R(-8, 8), G.R(1.5, 5), G.R(-4, 1)); c.children.filter(m => m.geometry?.type === 'CylinderGeometry').forEach(m => m.visible = false); flyG.add(c); clouds.push(c); }
    const bel = new THREE.Group();
    const servs = [];
    const d = G.dual(flyG, bel, 0, 0, { boil: false });
    const horse = W.horse({ wood: true, legL: .9, saddle: false });
    const hA = G.actor(horse, 0, .4, 1); hA.name = 'Clavileño';
    const q = G.quijote(0, .4, 1, { item: false }); const s = G.sancho(0, .4, 1, { hat: 'blindfold' });
    G.mount(q, hA); G.W.setHat(q.P, 'blindfold'); s.P.root.removeFromParent(); hA.P.seat.add(s.P.root); s.mount = hA; s.P.root.position.set(0, -.58, -.38); s.P.riding = true; G.W.pose(s.P, { ...G.W.POSE.stand, ...G.W.POSE.ride, shL: [-1.2, 0, .6], shR: [-1.2, 0, -.6] }, true);
    const servA = [];
    for (let i = 0; i < 2; i++) { const A = G.npc('Un criado', { s: .85, top: '#efe9dc', bottom: '#3a2e24', hat: 'cap', item: i ? 'torch' : null, smile: 1.4, pitch: 200 }, -1.6 + i * 3.2, 1.2, i ? -1 : 1); A.hidden = true; servA.push(A); G.pose(A, 'hold'); }
    G.E.tickFns.push(() => { const vis = G.E.eyes.v >= .5; servA.forEach(A => A.hidden = !vis); flyG.children.forEach(c => { c.position.x -= .18; if (c.position.x < -9) c.position.x = 9; }); hA.y = vis ? 0 : .8 + Math.sin(G.E.tick * .3) * .15; return G.E.envName !== 'campo'; });
    G.page(1.8, -.4, 'q', 3.2);
    G.cam(0, 2, 9);
    await G.narr('Los duques les dijeron que Clavileño, un caballo de madera, los llevaría volando hasta un reino lejano. Debían ir con los ojos vendados.', 4.2);
    await G.say(s, '¡Señor, que me mareo! ¿De verdad vamos volando?');
    await G.say(q, 'Ya vamos por la región del aire, Sancho. ¡Siente el viento!');
    await G.look('Mantén presionado el ojo para mirar detrás de las vendas');
    await G.narr('No se habían movido del jardín. Los criados les echaban viento con fuelles y calor con antorchas.', 3.6);
    const bal = await G.balance({ title: '¡Que no se caigan de Clavileño!', secs: 9 });
    const tilt = G.E.tickFns.push(() => { hA.extra.rz = ((G.E.balanceP ?? .5) - .5) * .8; return true; });
    if (bal > .6) G.jar('v');
    G.SFX.crackle(); G.SFX.thud();
    await G.narr('Al final, le prendieron fuego a la cola llena de cohetes. ¡PUM!', 2.6);
    G.dismount(q, .8); G.dismount(s, -.8);
    G.laydown(q); G.laydown(s); G.dust(0, .4, .8, 12); G.stars(q.x, .7, q.z);
    await G.wait(1);
    G.laydown(q, false); G.laydown(s, false); G.W.setHat(q.P, 'bacia'); G.W.setHat(s.P, 'beret');
    await G.say(s, '¡Señor! Yo me levanté un poquito la venda y vi la tierra como un granito de mostaza… ¡y jugué con siete cabritas de colores en el cielo!');
    const c = await G.choose([{ t: 'Creerle a Sancho', sub: 'Las cabritas del cielo', k: 'v' }, { t: '«Nunca nos movimos»', sub: 'Fue una broma de los duques', k: 's' }]);
    G.jar(c ? 's' : 'v');
    await G.say(q, c ? 'Sancho, sospecho que nunca nos movimos del jardín.' : 'Sancho, si tú quieres que te crean lo que viste en el cielo, créeme tú lo que vi en la cueva de Montesinos. Y no te digo más.');
  },
},
{
  id: 'insula', act: 3, title: 'Sancho, gobernador', sub: 'Por fin Sancho gobierna una «ínsula». Ahora tendrá que juzgar casos difíciles.', map: [0.89, 0.42], mood: 'q', wind: .05,
  async run(G) {
    const { W, prop } = G;
    G.scene('interior', [0, 1.4, 8]); room(G);
    prop(W.table(2), 0, -1);
    const s = G.sancho(0, -.6, 1, { hat: 'crown' }); G.pose(s, 'sit'); s.y = .05;
    const ch = W.chair(); prop(ch, 0, -.85, { s: 1.2 });
    G.page(3.4, -1.4, 'both', .1);
    await G.narr('Los duques le dieron a Sancho el gobierno de la «ínsula Barataria» (un pueblo, en realidad). Antes de irse, Quijote le dio consejos.', 4);
    await G.say(s, 'Mi amo me dijo: «Sé humilde, no comas ajos, y cuando dudes, inclínate por la misericordia». ¡Que pase el primero!');
    let good = 0;
    const v1 = G.npc('Un viejo', { s: .9, top: '#8a7a5a', bottom: '#3a2e24', beard: '#efe9dc', beardL: 1.5, item: 'cane', pitch: 140 }, 2, .6, -1);
    const v2 = G.npc('Su vecino', { s: .9, top: '#5a6a4a', bottom: '#3a2e24', hat: 'cap', pitch: 180 }, 3, .8, -1);
    await G.say(v2, 'Le presté diez escudos de oro y dice que ya me los devolvió. ¡Y no es verdad!');
    await G.say(v1, 'Juro que se los devolví. Tenga, sosténgame el bastón mientras juro.');
    let i = await G.quiz('¿Qué hace Sancho?', ['Que paguen a medias', 'Romper el bastón del viejo', 'Que juren otra vez'], 1);
    if (i === 1) good++;
    await G.say(s, '¡Rompan ese bastón! (¡Crac!) …¡Miren: los diez escudos estaban escondidos adentro!');
    G.SFX.coin(0); G.SFX.coin(2);
    v1.hidden = v2.hidden = true;
    const t1 = G.npc('Un labrador', { s: .9, top: '#8a6a3a', bottom: '#3a2e24', hat: 'wide', pitch: 150 }, 2, .6, -1);
    const t2 = G.npc('Un sastre', { s: .85, top: '#4a3a6a', bottom: '#2a2420', item: 'shears', mustache: '#2a1a10', pitch: 210 }, 3, .8, -1);
    await G.say(t1, 'Le di tela al sastre para una caperuza. Luego le pregunté si alcanzaba para dos… para tres… ¡para cinco!');
    await G.say(t2, '¡Y le hice cinco caperuzas! Mire. (Las tiene puestas en los dedos: ¡son chiquititas!)');
    i = await G.quiz('¿Qué decide Sancho?', ['El sastre le paga la tela', 'El labrador le paga al sastre', 'Ninguno gana: las caperuzas van para los presos'], 2);
    if (i === 2) good++;
    await G.say(s, 'Que el sastre pierda su trabajo, el labrador su tela… ¡y las caperuzas para los presos de la cárcel!');
    t1.hidden = t2.hidden = true;
    const p1 = G.npc('Un forastero', { s: .9, top: '#6a3a2a', bottom: '#3a2e24', hat: 'beret', pitch: 170 }, 2, .6, -1);
    await G.say(p1, 'Hay un puente con una ley: el que cruce debe decir a qué va. Si dice verdad, pasa; si miente, lo ahorcan.');
    await G.say(p1, 'Un hombre dijo: «Voy a morir en esa horca». Si lo ahorcan, dijo verdad. Si lo dejan pasar, mintió. ¿Qué hacemos?');
    i = await G.quiz('¿Qué decide Sancho?', ['Ahorcarlo, porque mintió', 'Dejarlo pasar: ante la duda, misericordia', 'Que crucen solo los martes'], 1);
    if (i === 1) good++;
    await G.say(s, 'Mi amo me dijo: cuando la justicia esté en duda, que gane la misericordia. ¡Que lo dejen pasar!');
    p1.hidden = true;
    if (good >= 2) G.jar('s', 2);
    await G.narr(`${good} de 3 casos bien juzgados. ¡Todos se quedaron con la boca abierta!`, 3);
    // el falso ataque
    await G.fade(0); G.light(.4); G.SFX.bell();
    s.y = 0; G.pose(s, 'stand'); s.x = 0; s.z = .6;
    const at = [];
    for (let k = 0; k < 3; k++) { const A = G.twin('Un soldado', { s: .9, armor: true, hat: 'helmetFull', item: 'torch', pitch: 180 }, { s: .9, top: '#efe9dc', bottom: '#3a2e24', hat: 'cap', item: 'torch', smile: 1.5, pitch: 180 }, -3 + k * 3, 1, k ? -1 : 1); at.push(A); }
    await G.fade(1);
    await G.say(at[0], '¡A las armas, señor gobernador! ¡Enemigos han entrado en la ínsula!');
    await G.look('Mantén presionado el ojo para mirar detrás del ataque');
    await G.narr('No había enemigos. Eran los criados de los duques, muertos de risa.', 3);
    const c = await G.choose([{ t: '¡Defender la ínsula!', sub: 'Con dos escudos, uno delante y otro detrás', k: 'v' }, { t: 'Renunciar al gobierno', sub: 'E irse con el Rucio', k: 's' }]);
    G.jar(c ? 's' : 'v');
    if (c === 0) {
      G.pose(s, 'hold'); await G.timing({ title: '¡Aguanta! Toca en lo dorado', tries: 3 });
      G.laydown(s); await G.say(s, '(Atrapado entre dos escudos, como tortuga) ¡No puedo moverme! ¡Ayuda!'); G.laydown(s, false);
    }
    G.W.setHat(s.P, 'beret');
    await G.say(s, 'Abran paso, señores, que me vuelvo a mi antigua libertad. Desnudo nací, desnudo me hallo: ni pierdo ni gano.');
    await G.say(s, 'Mejor se me da a mí labrar la tierra que hacer leyes. ¡Rucio, amigo mío, vámonos con mi amo!');
  },
},
{
  id: 'gatos', act: 3, title: 'Los gatos encantados', sub: 'De noche, en el palacio, Quijote canta en su ventana. De pronto caen del cielo cosas que suenan a cascabel…', map: [0.93, 0.25], mood: 's', wind: 0,
  async run(G) {
    const { W, prop, dual, THREE } = G;
    G.scene('interior', [0, 1.5, 6.6]); G.light(.35); room(G);
    const moon = new THREE.PointLight('#9fb8e0', 3, 9, 1.2); moon.position.set(0, 2.6, -.6); G.E.world.add(moon);
    W.mk(new THREE.BoxGeometry(1.8, 1.5, .05), G.paint('#1a2238', .9), G.E.world, 0, 1.9, -2.17, false);
    for (const x of [-.9, 0, .9]) W.mk(W.box(.07, 1.6, .08), G.M.woodDark, G.E.world, x, 1.9, -2.12);
    W.mk(W.box(1.9, .08, .1), G.M.woodDark, G.E.world, 0, 1.12, -2.1);
    W.mk(W.ell(.18, .18, .02), G.paint('#f4f1e6', .4), G.E.world, .45, 2.3, -2.14, false);
    const q = G.quijote(-.6, -.6, 1, { armor: false, hat: false, item: false, top: '#efe9dc' });
    G.page(3.6, -1.3, 'both');
    await G.narr('Altisidora, una doncella del palacio, decía de broma que estaba enamorada de Quijote. Esa noche, él le cantó desde su ventana que su corazón era de Dulcinea.', 4.6);
    G.pose(q, 'hold'); G.SFX.win();
    await G.say(q, '(Cantando) «Suelen las fuerzas de amor sacar de quicio a las almas…» ¡Mi corazón es solo de Dulcinea!');
    const things = [];
    const cols = ['#4a4038', '#c98a4a', '#2a2626', '#8a8580'];
    for (let i = 0; i < 4; i++) {
      const dv = W.person({ s: .46, top: '#7a1a14', bottom: '#7a1a14', hat: 'horns', smile: .2, browAng: .5 }); W.pose(dv, W.POSE.armsUp, true); W.applyPose(dv);
      const ct = W.cat(cols[i]); ct.root.scale.setScalar(1.9);
      const d = dual(dv.root, ct.root, -2.2 + i * 1.4, -1.2 + (i % 2) * .7, { boil: false });
      d.position.y = 3.8 + i * .4; d.userData.floor = 0;
      W.mk(W.cyl(.005, .005, 3, 4), G.M.string, d, 0, 1.6, 0, false);
      things.push(d);
    }
    let live = true;
    G.E.tickFns.push(() => {
      for (const d of things) {
        if (d.userData.run) { d.position.x += .3; if (d.position.x > 8) d.visible = false; continue; }
        if (d.position.y > d.userData.floor) d.position.y = Math.max(d.userData.floor, d.position.y - .12);
        else d.position.x += Math.sin(G.E.tick * .7 + d.id) * .05;
      }
      if (G.E.tick % 10 === 0) G.SFX.jingle();
      return !live;
    });
    G.SFX.meow();
    await G.wait(1.4);
    G.pose(q, 'scared');
    await G.say(q, '¡Fuera de aquí, malignos encantadores! ¡Fuera, canalla hechiceresca!');
    await G.look('Mantén presionado el ojo para mirar detrás del encantamiento');
    await G.narr('No eran demonios: eran gatos con cascabeles. Los criados de los duques los bajaron por la ventana con una cuerda.', 3.6);
    await G.tapGame({ title: '¡Espanta a los «encantadores»!', items: things.map(d => ({ obj: d, r: .4, onGet: () => { G.SFX.meow(); d.userData.run = true; } })), secs: 8 });
    things.forEach(d => d.userData.run = true);
    G.SFX.meow(); G.shake(q, 10);
    await G.say(q, '¡Ay! ¡Uno se me prendió de la cara! ¡Me está arañando la nariz!');
    const c = await G.choose([{ t: '«¡Que nadie me ayude!»', sub: 'Pelear solo contra el demonio', k: 'v' }, { t: 'Dejar que lo ayuden', sub: 'Que el duque le quite el gato', k: 's' }]);
    G.jar(c ? 's' : 'v');
    if (c === 0) await G.say(q, '¡Que nadie me lo quite! ¡Déjenme mano a mano con este demonio, este hechicero, este encantador!');
    const duq = G.npc('El duque', { s: 1, top: '#2f4a8a', bottom: '#1e2a4a', cape: '#8a2a2a', hat: 'plume', mustache: '#3a2418', pitch: 140 }, 4, .6, -1);
    await G.walk(duq, .6, .16);
    await G.say(duq, c ? '(Aguantando la risa) Permítame, señor caballero. ¡Suelta, michi! …Ya está.' : '¡Suelta, gato malo! …Ya está, señor caballero. Qué susto.');
    G.SFX.meow(); G.pose(q, 'sad');
    await G.narr('Quijote pasó cinco días en cama con la cara vendada. Y los duques se dieron cuenta de que su broma había ido demasiado lejos.', 4.2);
    live = false;
  },
},
{
  id: 'cabeza', act: 3, title: 'La cabeza encantada', sub: 'En Barcelona, un caballero les muestra una cabeza de bronce que responde a cualquier pregunta.', map: [0.82, 0.52], mood: 'q', wind: 0,
  async run(G) {
    const { W, prop, dual, THREE } = G;
    G.scene('interior', [0, 1.5, 7.5]); G.light(.7); room(G);
    const head = W.bronzeHead(); prop(head, .4, -.8, { boil: false });
    head.userData.tube.visible = false;
    const under = new THREE.Group();
    const stu = W.person({ s: .55, top: '#2f4a8a', bottom: '#3a2e24', hat: 'cap', cheeks: true, smile: 1.4 }); W.pose(stu, { ...W.POSE.stand, ...W.POSE.sit, shR: [-2.6, 0, -.2], elR: [-.4, 0, 0] }, true); W.applyPose(stu);
    stu.root.position.set(.1, -.18, -.1); stu.root.rotation.y = .5; under.add(stu.root);
    W.mk(W.cyl(.025, .025, .9, 8), G.M.tin, under, .05, .45, -.05);
    dual(new THREE.Group(), under, .4, -.8, { boil: false });
    const ant = G.npc('Don Antonio', { s: .95, top: '#2a2420', bottom: '#2a2420', cape: '#2a2420', hat: 'plume', hatColor: '#2a2420', mustache: '#3a2418', smile: .9, pitch: 140 }, 2, .4, -1);
    const q = G.quijote(-1.4, .3, 1, { item: false, armor: false, hat: false, top: '#5a4a3a' }); const s = G.sancho(-2.4, .7, 1);
    G.page(-3.4, -1.3, 'both');
    await G.narr('En Barcelona los recibió Don Antonio Moreno, un caballero rico y muy bromista. Los llevó a una sala donde había una cabeza de bronce.', 4.2);
    await G.say(ant, 'Esta cabeza la hizo un gran encantador. Responde a todo lo que se le pregunte al oído.');
    await G.say(q, 'Cabeza: dime, ¿fue verdad o fue sueño lo que vi en la cueva de Montesinos?');
    G.SFX.bell();
    await G.narr('La cabeza respondió, con voz de lata: «Hay mucho que decir. Tiene de todo».', 3.2);
    await G.say(s, '¡Me toca! Cabeza: ¿volveré a ser gobernador? ¿Volveré a ver a mi mujer y a mis hijos?');
    G.SFX.bell();
    await G.narr('«Gobernarás en tu casa. Y si vuelves a ella, verás a tu mujer y a tus hijos».', 3);
    await G.say(s, '¡Pues vaya! Eso también lo digo yo.');
    await G.look('Mantén presionado el ojo para mirar debajo de la mesa');
    await G.narr('Debajo de la mesa, un sobrino de Don Antonio hablaba por un tubo que subía hasta la boca de la cabeza.', 3.6);
    const c = await G.choose([{ t: 'Hacerle otra pregunta', sub: '«¿Se desencantará Dulcinea?»', k: 'v' }, { t: 'Mirar debajo de la mesa', sub: 'Algo huele a truco', k: 's' }]);
    G.jar(c ? 's' : 'v');
    if (c === 0) {
      await G.say(q, 'Cabeza: ¿se desencantará algún día mi señora Dulcinea?');
      G.SFX.bell();
      await G.narr('«Lo del desencanto de Dulcinea llegará a buen fin».', 2.8);
      G.pose(q, 'armsUp');
      await G.say(q, '¡No quiero saber más! ¡Qué alegría, Sancho!');
    } else {
      G.pose(s, 'bow');
      await G.say(s, '(Agachándose) Oiga, señor Antonio… aquí abajo hay un muchacho con un tubo.');
      G.pose(ant, 'laugh');
      await G.say(ant, '¡Me descubrieron! No se lo digan a nadie, que es mi mejor broma.');
      G.pose(s, 'stand');
      await G.say(q, 'Ya me lo imaginaba, Sancho. Una cabeza de bronce no puede saber nada de mi Dulcinea.');
    }
  },
},
{
  id: 'blancaluna', act: 3, title: 'El Caballero de la Blanca Luna', sub: 'En la playa de Barcelona, un caballero con una luna en el escudo reta a Quijote.', map: [0.88, 0.58], mood: 'sad', wind: .2,
  async run(G) {
    const { W, prop, THREE } = G;
    G.scene('mar', [0, 1.4, 10]);
    const sea = W.mk(new THREE.PlaneGeometry(200, 14, 40, 4), new THREE.MeshStandardMaterial({ color: '#3f7f9e', roughness: .25, metalness: .1 }), G.E.world, 0, .03, -9.5, false); sea.rotation.x = -Math.PI / 2;
    for (let i = 0; i < 4; i++) { const w = W.mk(new THREE.BoxGeometry(200, .03, .06), G.paint('#e8f0f0', .6), G.E.world, 0, .06, -2.8 - i * 1.4, false); G.E.tickFns.push(() => { w.position.z = -2.8 - i * 1.4 + Math.sin(G.E.tick * .3 + i) * .15; return G.E.envName !== 'mar'; }); }
    G.E.tickFns.push(() => { sea.position.y = .03 + Math.sin(G.E.tick * .4) * .02; return G.E.envName !== 'mar'; });
    prop(W.boat(), 4, -6); prop(W.boat(), 11, -7.5, { s: .8 });
    const QA = QR(G, -1);
    const s = G.sancho(-3, 1.2, 1);
    G.page(14, 1.6, 's');
    await G.narr('En Barcelona, Quijote vio el mar por primera vez. Una mañana, paseando por la playa…', 3.4);
    await G.walkSection(QA.q, 3);
    G.cam(7, 1.6, 11);
    const bl = G.twin('El Caballero de la Blanca Luna', { ...knight, moon: true, cape: '#f1ece0', pitch: 140 }, { s: .95, w: .9, top: '#5a4a3a', bottom: '#3a2e24', moon: true, hair: '#6a4a2a', cheeks: true, item: 'lance', pitch: 140 }, 12, .4, -1);
    const bh = W.horse({ color: '#4a4a55', mane: '#1e1e24', saddle: '#2f4a8a' }); const bhA = G.actor(bh, 12, .4, -1);
    bl.y = .62; G.E.tickFns.push(() => { bl.x = bhA.x; bl.facing = bhA.facing; return G.E.envName !== 'mar'; });
    bl.P.parts.forEach(p => { p.riding = true; G.W.pose(p, { ...G.W.POSE.stand, ...G.W.POSE.ride, ...G.W.POSE.lance }, true); });
    await G.say(bl, '¡Insigne Don Quijote! Si te venzo, volverás a tu aldea y no tomarás las armas en un año entero.');
    await G.say(QA.q, 'Acepto el reto. Y si yo gano, confesarás que Dulcinea es la más hermosa.');
    await G.look('Mantén presionado el ojo para mirar detrás de la luna');
    await G.narr('Era otra vez Sansón Carrasco. Esta vez venía decidido a ganar, para llevar a su vecino a casa.', 3.4);
    G.pose(QA.q, 'charge'); QA.r.P.gallop = true; bh.gallop = true;
    await G.timing({ title: '¡La última justa! Toca en lo dorado', tries: 3, speed: 1.4 });
    G.walk(bhA, 7.8, .28); await ride(G, QA, 5.6, .2); QA.r.P.gallop = false; bh.gallop = false;
    G.SFX.clang(); G.SFX.thud();
    G.dismount(QA.q, .8); G.laydown(QA.q); G.dust(QA.q.x, .2, QA.q.z, 12);
    G.setMood('sad');
    await G.narr('El caballo de la Blanca Luna era más fuerte. Quijote y Rocinante rodaron por la arena.', 3.2);
    await G.say(bl, 'Vencido sois, caballero. Confesad lo pactado.');
    const c = await G.choose([{ t: '«Dulcinea es la más hermosa…»', sub: '«…aunque yo sea el más desdichado»', k: 'v' }, { t: 'Aceptar volver a casa', sub: 'Un caballero cumple su palabra', k: 's' }]);
    G.jar(c ? 's' : 'v');
    await G.say(QA.q, c ? 'Cumpliré mi palabra. Volveré a mi aldea un año entero.' : 'Dulcinea del Toboso es la más hermosa mujer del mundo, y yo el más desdichado caballero. Aprieta, caballero, la lanza.');
    await G.say(bl, 'Viva, viva la fama de Dulcinea. Me basta con que vuelva usted a su casa.');
    await G.walk(s, QA.q.x - .8, .15);
    await G.say(s, 'Ánimo, señor. Al fin y al cabo, hoy por ti, mañana por mí.');
  },
},
{
  id: 'azotes', act: 3, title: 'Los cerdos y los azotes', sub: 'De camino a casa, ya vencido, a Quijote le pasa por encima una manada de cerdos. Y Sancho tiene una tarea pendiente…', map: [0.76, 0.7], mood: 'sad', wind: .1,
  async run(G) {
    const { W, prop, dual, THREE } = G;
    G.scene('campo', [0, 1.4, 9]); field(G);
    const QA = QR(G, -2), SA = SR(G, -3.6);
    G.W.setItem(QA.q.P, false);
    G.page(14, 1.8, 'q');
    await G.narr('Vencido, Quijote volvía a su aldea muy despacio y muy triste. Ya no llevaba la lanza.', 3.4);
    G.walk(SA.d, 1.6, .14);
    await G.walkSection(QA.q, 3.4);
    G.cam(7, 1.5, 11);
    G.dismount(QA.q, .8); G.dismount(SA.s, .8); G.pose(QA.q, 'sad');
    await G.say(QA.q, 'Descansemos aquí, Sancho. Me pesan los pies, y me pesa más el corazón.');
    await G.narr('De pronto, se oyó un ruido como de trueno que se acercaba…', 2.4);
    const herd = new THREE.Group();
    for (let i = 0; i < 18; i++) { const p = W.pig(); p.root.position.set((i % 6) * .5 + G.R(-.15, .15), 0, Math.floor(i / 6) * .45 + G.R(-.1, .1)); p.root.rotation.y = -Math.PI / 2; herd.add(p.root); }
    prop(herd, 16, .2, { boil: false });
    let run = true;
    G.E.tickFns.push(() => {
      if (!run) return true;
      herd.position.x -= .22; herd.children.forEach((p, i) => p.position.y = Math.abs(Math.sin(G.E.tick * .9 + i)) * .08);
      if (G.E.tick % 3 === 0) G.SFX.oink(); if (G.E.tick % 4 === 0) G.dust(herd.position.x + 1.2, .2, .6, 3);
      if (herd.position.x < -14) { herd.visible = false; run = false; }
    });
    while (herd.position.x > QA.q.x + .4) await G.ticks(1);
    G.laydown(QA.q); G.laydown(SA.s); G.SFX.thud(); G.stars(QA.q.x, .6, QA.q.z);
    await G.wait(2.2);
    await G.say(SA.s, '(Desde el suelo) ¡Más de seiscientos cerdos, señor! ¡Nos pasaron por encima como si fuéramos alfombra!');
    G.laydown(QA.q, false); G.laydown(SA.s, false);
    const c = await G.choose([{ t: 'Que Sancho saque la espada', sub: 'Para escarmentar a esos cochinos', k: 'v' }, { t: 'Dejarlos ir', sub: 'Ya bastante tienen los dos', k: 's' }]);
    G.jar(c ? 's' : 'v');
    await G.say(QA.q, c ? 'Déjalos, amigo. Un caballero vencido debe aguantar hasta que lo pisen los cerdos.' : 'Hazlo, Sancho… No, espera: un caballero vencido no puede tomar las armas en un año. Ni su escudero. Déjalos ir.');
    // la noche de los azotes
    await G.fade(0); G.env('noche'); G.setMood('sad');
    for (let x = 6; x < 14; x += 1.8) prop(W.tree(G.R(1.1, 1.4), '#3f4a2a'), x, G.R(-2.6, -1.8));
    const hg = new THREE.Group(); for (let i = 0; i < 7; i++) { const b = W.bush(G.R(2.4, 3)); b.position.set(-1 + (i % 4) * .65, Math.floor(i / 4) * .55, 0); hg.add(b); }
    dual(hg, new THREE.Group(), 10.4, -.5, { boil: false });
    QA.q.x = 6; QA.q.z = .8; G.pose(QA.q, 'sit'); QA.q.facing = 1;
    SA.s.x = 7.4; SA.s.z = 1; SA.s.facing = -1;
    G.cam(7.6, 1.5, 8.5);
    await G.fade(1);
    await G.narr('El mago Merlín había dicho que Dulcinea se desencantaría si Sancho se daba tres mil trescientos azotes. Esa noche, Quijote no podía dormir.', 4.4);
    await G.say(QA.q, 'Sancho, amigo: ¿por qué no te das unos azotes esta noche? Te pagaré un real por cada uno.');
    await G.say(SA.s, '¿Me paga? ¡Eso cambia todo! Duérmase, señor, que yo me azoto detrás de esos árboles.');
    G.W.setItem(SA.s.P, 'belt');
    await G.walk(SA.s, 10.6, .12); SA.s.z = -1.3; SA.s.facing = 1;
    let whip = true, n = 0;
    G.E.tickFns.push(() => { if (!whip) return true; if (G.E.tick % 6 === 0) { n++; G.pose(SA.s, n % 2 ? 'sword' : 'stand'); if (n % 2) G.SFX.thud(); } });
    await G.say(SA.s, '(Detrás de los árboles) ¡Uno! ¡Ay! ¡Dos! ¡Ay, ay, ay! ¡Tres!');
    await G.look('Mantén presionado el ojo para mirar detrás de los árboles');
    await G.narr('Sancho no se pegaba a sí mismo: ¡le pegaba a los troncos de los árboles! Y a cada golpe suspiraba tan fuerte que parecía que se le iba el alma.', 4.2);
    const c2 = await G.choose([{ t: 'Guardar el secreto de Sancho', sub: 'Quijote está feliz', k: 'v' }, { t: 'Que pare', sub: '«Basta por hoy, amigo»', k: 's' }]);
    G.jar(c2 ? 's' : 'v');
    await G.say(QA.q, c2 ? '¡Basta, Sancho! No quiero que te hagas daño. Dulcinea puede esperar una noche más.' : '(Feliz) ¡Ánimo, Sancho! ¡Cada azote es un paso más para desencantar a mi señora!');
    whip = c2 ? false : whip;
    await G.say(SA.s, c2 ? '(Soltando el cinturón) Como mande, señor. Los árboles se lo van a agradecer.' : '¡Ay! ¡Mil! ¡Ay! (…Pobres árboles.)');
    whip = false; G.pose(SA.s, 'stand');
  },
},
{
  id: 'regreso', act: 3, title: 'El regreso a casa', sub: 'Quijote vuelve a su aldea. Es hora de despertar del sueño de caballero.', map: [0.06, 0.9], mood: 'sad', wind: .05, ending: true,
  async run(G) { },
  async final(G, k) {
    const { W, prop, THREE } = G;
    G.setMood('sad');
    G.scene('campo', [2, 1.5, 9]); field(G);
    for (let i = 0; i < 4; i++) prop(W.house({ w: G.R(1.4, 2.2), h: G.R(1, 1.4) }), -4 + i * 3, -4);
    prop(W.olive(1.6), 6, -1);
    const QA = QR(G, -3), SA = SR(G, -4.6);
    G.page(9, 1.8, 'both');
    G.E.fadeTarget = 1;
    await G.narr('Después de tantos caminos, Don Quijote y Sancho llegaron a su aldea.', 3.4);
    G.walk(SA.d, .6, .1);
    await G.walkSection(QA.q, 2);
    G.cam(3.5, 1.5, 9);
    G.dismount(QA.q, .8); G.dismount(SA.s, -.6); SA.s.x = QA.q.x - 1.3;
    G.walk(QA.r, -4, .08); G.walk(SA.d, -5, .08);
    G.W.setHat(QA.q.P, null); G.W.setItem(QA.q.P, null);
    await G.say(QA.q, 'Sancho… ya no soy Don Quijote de la Mancha. Soy Alonso Quijano, a quien llamaban «el Bueno».');
    await G.say(SA.s, '¡No diga eso, señor! Salgamos al campo vestidos de pastores. Quizá detrás de una mata encontremos a la señora Dulcinea.');
    await G.say(QA.q, 'En los nidos de antaño no hay pájaros hogaño, amigo mío.');
    if (k === 'v') {
      G.setMood('q');
      const gi = new THREE.Group(); const gh = W.giant(); gh.scale.setScalar(.5); gi.add(gh);
      const cl = W.cloud(2);
      G.prop(W.dual(cl, gi), 6, -6, { y: 3.6 });
      await G.say(QA.q, 'Pero cuando mires el horizonte, Sancho… recuerda que el mundo es más grande de lo que parece.');
      G.pose(QA.q, 'point');
      G.E.eyes.v = 0; G.E.eyes.target = 0; await G.wait(.4);
      G.E.eyes.target = 1; await G.wait(1);
      await G.say(SA.s, '¡Señor! ¡Esa nube… tiene cara de gigante! ¡Y me está guiñando un ojo!');
      G.jar('v');
    } else if (k === 's') {
      G.pose(QA.q, 'sit'); G.pose(SA.s, 'sit'); QA.q.x = 5.4; SA.s.x = 6.4;
      await G.say(QA.q, 'Siéntate conmigo a la sombra del olivo, Sancho.');
      await G.say(QA.q, 'Peleé con gigantes que eran molinos y con ejércitos que eran ovejas. Pero la mejor aventura, Sancho, fue tener un amigo.');
      await G.say(SA.s, '(Con los ojos llorosos) Y la mía, señor. Aunque nunca me dio la ínsula.');
      G.jar('s');
    } else {
      G.W.setHat(QA.q.P, 'beret', '#4a3b2c'); G.W.setHat(SA.s.P, 'bacia');
      await G.say(SA.s, 'Tenga, señor: mi gorro, para que no le dé el sol. Y yo me quedo con el yelmo de Mambrino.');
      await G.say(QA.q, 'Te queda muy bien, Sancho. Tú aprendiste a soñar, y yo a mirar.');
      G.pose(SA.s, 'armsUp'); await G.hop(SA.s, .25);
    }
    await G.wait(1);
    await G.narr('Así termina la historia del ingenioso hidalgo Don Quijote de la Mancha, contada cuadro por cuadro.', 4);
  },
},
];
