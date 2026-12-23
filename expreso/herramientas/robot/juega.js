// node juega.js [movil|pc] pasos.js  → corre un guion con la página abierta
const {chromium,devices}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path');const R=process.env.RAIZ||'/home/user/micro/expreso';
const T={'.html':'text/html','.js':'text/javascript','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.mp3':'audio/mpeg','.css':'text/css'};
(async()=>{const s=http.createServer((q,w)=>{const u=decodeURIComponent(q.url.split('?')[0]),f=path.join(R,u==='/'?'index.html':u);if(!fs.existsSync(f)){console.log('404',u);w.writeHead(404);return w.end()}w.writeHead(200,{'content-type':T[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(w)}).listen(0);await new Promise(r=>s.on('listening',r));
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required']});const m=process.argv[2];
const c=await b.newContext(m==='movil'?{...devices['iPhone 13 landscape'],deviceScaleFactor:1.5}:m==='vertical'?{...devices['iPhone 13'],deviceScaleFactor:1.5}:{viewport:{width:1100,height:620}});const p=await c.newPage();const errs=[];
p.on('console',m=>/error/.test(m.type())&&!/GPU stall|GL Driver|ERR_|fonts/.test(m.text())&&(errs.push(m.text()),console.log('CONSOLA',m.text().slice(0,700))));p.on('pageerror',e=>{errs.push(e.message);console.log('ERR',String(e.stack||e).slice(0,700))});await p.route(/fonts\./,r=>r.fulfill({body:'',contentType:'text/css'}));
await p.goto(`http://127.0.0.1:${s.address().port}/tren.html#suiza`);await p.waitForFunction(()=>window.__listo,null,{timeout:25000});
try{await require(path.resolve(process.argv[3]))(p,async n=>p.screenshot({path:`${__dirname}/${n}.png`}))}catch(e){console.log('FALLA',e.message.slice(0,600));process.exitCode=1}
console.log('errores:',errs.length);await b.close();s.close()})().catch(e=>{console.log(e.message.slice(0,500));process.exit(1)});
