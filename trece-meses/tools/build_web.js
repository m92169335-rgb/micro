// Arma la carpeta dist_web/ con el juego completo para el navegador.
const fs = require('fs'), path = require('path'), R = path.join(__dirname, '..'), D = path.join(R, 'dist_web'); fs.rmSync(D, { recursive: true, force: true }); fs.mkdirSync(D + '/modelos', { recursive: true });
require('esbuild').buildSync({ entryPoints: [R + '/src/web.js'], outfile: D + '/juego.js', bundle: true, minify: true, format: 'iife', target: ['chrome110', 'safari16'], legalComments: 'none' });
const c = (a, b) => fs.copyFileSync(path.join(R, a), path.join(D, b)); c('web/index.html', 'index.html'); c('web/juego.css', 'juego.css'); for (const f of ['maquina.woff2', 'estencil.woff2', 'placa.webp', 'perilla.webp']) c('phone/' + f, f); for (const f of fs.readdirSync(R + '/web/modelos')) c('web/modelos/' + f, 'modelos/' + f); for (const f of ['gente.json', 'linea_de_tiro.json', 'suelo.bin']) c('assets/' + f, 'modelos/' + f);
// Los binarios viajan como texto base64 dentro de un .json: el visor solo sirve formatos conocidos.
for (const f of fs.readdirSync(D + '/modelos')) if (!f.endsWith('.json')) { const q = D + '/modelos/' + f; fs.writeFileSync(q + '.json', JSON.stringify(fs.readFileSync(q).toString('base64'))); fs.unlinkSync(q); }
console.log(fs.readdirSync(D, { recursive: true }).join(' '));
