// Las partidas viejas, vacias o dañadas deben abrir sin perder el avance.
import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../juego/js/partida.js', import.meta.url), 'utf8').replace(/import .*trama.*;/, "const CAPITULOS = ['fabrica','huida','camion','granja','captura','prision'].map(id => ({ id }));");
const { alDia, Partida } = await import('data:text/javascript,' + encodeURIComponent(src));
const almacen = (t) => { let v = t; return { getItem: () => v, setItem: (_, x) => { v = x; }, get v() { return v; } }; };
assert.deepEqual(new Partida('k', almacen(null)).leer(), {});
assert.deepEqual(new Partida('k', almacen('{roto')).leer(), {});
const vieja = alDia({ hechos: ['kiwi'], pos: [1, 2], zona: 'kirguistan', vistos: ['a.b'], calidad: 'alta' });
assert.equal(vieja.cap, 'fabrica'); assert.deepEqual(vieja.hechos, ['kiwi']); assert.deepEqual(vieja.vistos, ['a.b']); assert.equal(vieja.calidad, 'alta'); assert.equal(vieja.zona, undefined);
const acabada = alDia({ hechos: [], pos: null, terminado: true, zona: 'africa' });
assert.equal(acabada.cap, undefined); assert.equal(acabada.terminado, undefined);
assert.equal(alDia({ cap: 'inventado' }).cap, 'fabrica');
const a = almacen(null), p = new Partida('k', a); p.guardar({ cap: 'granja' }); p.guardar({ trama: { dia: 2 } });
assert.equal(p.leer().cap, 'granja'); assert.equal(p.leer().trama.dia, 2);
const roto = { getItem() { throw Error(); }, setItem() { throw Error(); } }; const q = new Partida('k', roto); q.guardar({ a: 1 }); assert.deepEqual(q.leer(), {});
console.log('OK   partidas guardadas');
