// Inunda el mundo caminando desde la llegada y dice a que lugares, tiendas y vehiculos NO se llega a pie.
// uso: node llegar.js superficie [mas mundos]
const U=process.env.KUWON_URL||'http://localhost:8123/';const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage({viewport:{width:320,height:180}});let mal=0;p.on('pageerror',e=>{mal++;console.log('ERR',e.message.slice(0,200))});
await p.goto(U+'?q=baja');await p.waitForFunction(()=>globalThis.kuwon,null,{timeout:60000});await p.evaluate(()=>{kuwon.efe.dibujar=()=>{};kuwon.r.render=()=>{}});
for(const z of process.argv.slice(2)){await p.evaluate(z=>kuwon.ir(z),z);await p.waitForFunction(z=>kuwon.zona?.z?.id===z&&!document.body.classList.contains('viaje'),z,{timeout:40000});await p.waitForTimeout(1500);
const r=await p.evaluate(()=>{const K=kuwon,W=K.mundo,Z=K.zona.z,P=.6,s=K.jug.pos,vis=new Map(),k=(i,j,y)=>(i+4000)*8000000+(j+4000)*800+Math.round(y/1.5)+100,Q=[[Math.round(s.x/P),Math.round(s.z/P),s.y]];vis.set(k(...Q[0]),1);const t=performance.now(),q={x:0,y:0,z:0};const metas=[...Z.lugares.map(l=>({n:'lugar '+l.id,x:l.p[0],y:l.p[1],z:l.p[2],r:Math.max(l.r||3,3)})),...(Z.locales||[]).flatMap(l=>l.pts.map((o,i)=>({n:l.id+'/'+o.a+i,x:o.p[0],y:o.p[1],z:o.p[2],r:1.5}))),...(K.nidos?.metas()||[]),...(K.recs?.metas()||[]),...(K.encargos?.metas?.()||[]),...(K.vehic?.l||[]).map((v,i)=>{const e=v.e||v;return{n:'vehiculo '+i+' '+(v.k||''),x:e.x,y:e.y,z:e.z,r:4}})];let n=0;
while(n<Q.length&&performance.now()-t<38000){const[i,j,y]=Q[n++];const x=i*P,z=j*P;for(const m of metas)if(!m.ok&&Math.abs(m.x-x)<m.r&&Math.abs(m.z-z)<m.r&&Math.hypot(m.x-x,m.z-z)<m.r&&Math.abs(m.y-y)<4)m.ok=1;
for(const[a,c]of[[1,0],[-1,0],[0,1],[0,-1]]){const X=(i+a)*P,Zz=(j+c)*P;if(Math.abs(X)>900||Math.abs(Zz)>900)continue;const h=W.altura(X,Zz,y);if(h-y>.56||y-h>1.6)continue;const kk=k(i+a,j+c,h);if(vis.has(kk))continue;q.x=X;q.y=h;q.z=Zz;W.resolver(q,.34);if(Math.hypot(q.x-X,q.z-Zz)>.3)continue;vis.set(kk,1);Q.push([i+a,j+c,h])}
if(metas.every(m=>m.ok))break}
return{pasos:n,fin:n>=Q.length,total:metas.length,no:metas.filter(m=>!m.ok).map(m=>m.n+' ('+[m.x,m.y,m.z].map(v=>+(+v).toFixed(0))+')')}});
if(r.no.length)mal++;console.log(r.no.length?'FALLA':'OK   ',z,r.total,'metas',r.pasos,'pasos',r.fin?'(todo inundado)':'',r.no.join(' | '))}
await b.close();process.exit(mal?1:0)})().catch(e=>{console.log('FALLA',e.message.slice(0,400));process.exit(1)})
