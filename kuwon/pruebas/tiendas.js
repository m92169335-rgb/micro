// Entra a cada tienda de un mundo y usa todo lo que tiene. uso: node tiendas.js superficie [celestial raices]
const U=process.env.KUWON_URL||'http://localhost:8123/';const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage({viewport:{width:320,height:180}});const er=new Set();p.on('pageerror',e=>er.add(e.message.slice(0,200)));p.on('console',m=>m.type()==='error'&&er.add(m.text().slice(0,300)));let mal=0;
await p.goto(U+'?manual&q=baja');await p.waitForFunction(()=>globalThis.kuwon?.locales,null,{timeout:60000});
for(const z of process.argv.slice(2)){const r=await p.evaluate(async z=>{const K=kuwon;K.r.render=K.efe.dibujar=()=>{};await K.ir(z);const L=K.locales,J=K.jug,T=K.trama,o=[],pasa=n=>{for(let i=0;i<n;i++)K.paso(1/30)},cede=()=>new Promise(f=>setTimeout(f));for(let i=0;i<60&&!L.pts.length;i++){await new Promise(f=>setTimeout(f,100));pasa(1)}
if(L.pts.length!==L.l.reduce((a,l)=>a+l.pts.length,0))o.push('faltan puntos');const gente=K.vida.l?.length;
for(const l of L.l){J.pos.set(l.c[0],l.c[1]+.1,l.c[2]);pasa(50);if(L.en!==l)o.push(l.id+': no detecta la entrada');}
for(const q of L.pts){const W=K.mundo,v=J.pos.clone();let ok=0;for(let a=0;a<24&&!ok;a++)for(const d of[.7,1.1,1.5]){v.set(q.p[0]+Math.cos(a*.262)*d,q.p[1]+.1,q.p[2]+Math.sin(a*.262)*d);const x=v.x,w=v.z;W.resolver(v,.33);if(Math.hypot(v.x-x,v.z-w)<.05){J.pos.copy(v);J.v=0;pasa(6);if(L.cerca===q){ok=1;break}}}
if(!ok){o.push(q.l.id+'/'+q.a+': no aparece el aviso');continue}
for(let vez=0;vez<3;vez++){K.guardar?.({gotas:500});if(!vez||L.cerca)L.usar();let s=0;while(L.ocupado&&s<120){pasa(4);s+=4/30;if(T.menu&&T.menu.t>.3){const m=T.menu,n=m.ops.length;let i=(vez+(s*7|0)*(vez>1))%n;while(m.ops[i].no)i=(i+1)%n;m.ok(i)}await cede()}if(L.ocupado){o.push(q.l.id+'/'+q.a+': se atora');break}if(!J.libre){o.push(q.l.id+'/'+q.a+': deja preso');J.libre=true}pasa(12);await cede()}}
return{tiendas:L.l.length,puntos:L.pts.length,gotas:L.gotas,mal:o}},z);if(r.mal.length)mal++;console.log(r.mal.length?'FALLA':'OK   ',z,JSON.stringify(r))}
if(er.size)console.log('ERR',[...er].slice(0,4).join(' | '));await b.close();process.exit(mal||er.size?1:0)})().catch(e=>{console.log('FALLA',e.message.slice(0,400));process.exit(1)})
