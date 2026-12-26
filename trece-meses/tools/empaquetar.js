const es = require('esbuild'), fs = require('fs'), path = require('path'), { execFileSync } = require('child_process'); const R = path.join(__dirname, '..'), O = path.join(R, 'out', 'app');
require('./build.js'); fs.rmSync(O, { recursive: true, force: true }); fs.mkdirSync(O, { recursive: true });
es.buildSync({ entryPoints: [R + '/main.js'], outfile: O + '/main.js', bundle: true, minify: true, platform: 'node', external: ['electron', 'bufferutil', 'utf-8-validate'] }); fs.copyFileSync(R + '/preload.js', O + '/preload.js');
fs.writeFileSync(O + '/package.json', JSON.stringify({ name: 'trece-meses', productName: 'Trece Meses', version: require(R + '/package.json').version, main: 'main.js' })); for (const d of ['game', 'assets', 'phone']) fs.cpSync(path.join(R, d), path.join(O, d), { recursive: true });
es.buildSync({ entryPoints: [R + '/tools/exe.js'], outfile: R + '/instalar/exe.js', bundle: true, minify: true, platform: 'node', format: 'cjs' });
fs.rmSync(R + '/instalar/app.zip', { force: true }); execFileSync('zip', ['-qr9', R + '/instalar/app.zip', 'app'], { cwd: R + '/out' }); console.log(fs.statSync(R + '/instalar/app.zip').size >> 10, 'KB');
