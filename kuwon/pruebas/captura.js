// Captura, vuelo y prision: node captura.js captura|prision logica|fotos pelea|corre
const U=process.env.KUWON_URL||'http://localhost:8123/';
// e3.js cap modo(logica|fotos) [quien] : juega solo captura -> prision -> fin
const {chromium}=require('playwright');(async()=>{const [,,cap='captura',modo='logica',estilo='pelea']=process.argv;const F=modo==='fotos';
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage({viewport:F?{width:640,height:360}:{width:320,height:180}});p.setDefaultTimeout(0);
p.on('pageerror',e=>console.log('PAGEERR',e.stack.slice(0,600)));p.on('console',m=>{if(m.text().startsWith('>'))console.log(m.text());else if(m.type()==='error')console.log('ERR',m.text().slice(0,400))});
await p.exposeFunction('foto',async n=>{await p.evaluate(()=>document.body.classList.remove('pausa'));await p.screenshot({path:`${__dirname}/salida/${n}.png`})});
await p.goto(U+`?manual&q=${F?'media':'baja'}&juego`);await p.waitForFunction(()=>globalThis.kuwon,null,{timeout:80000});
const R=await p.evaluate(async([cap,F,estilo])=>{const K=kuwon,log=[],mal={};let T=0;const dib=K.efe.dibujar.bind(K.efe),pinta=K.r.render.bind(K.r),nada=()=>{};K.efe.dibujar=nada;K.r.render=nada;const tick=()=>new Promise(r=>setTimeout(r,0));const nota=s=>{log.push(T.toFixed(1)+' '+s);console.log('> '+T.toFixed(1)+' '+s)},falla=(k,s)=>{if(!mal[k]){mal[k]=1;log.push('  !! '+T.toFixed(1)+' '+k+' '+s)}else mal[k]++};
const cam=[];K.capitulo(cap);for(let q=0;!K.trama.escena;q++){await new Promise(r=>setTimeout(r,60));if(q>900)return{log:['no cargo'],mal}}const u=K.trama.ui,v0=u.voz,o0=u.objetivo;u.voz=s=>{if(s)nota('"'+s+'"');v0.call(u,s)};u.objetivo=s=>{nota('> '+s);o0.call(u,s)};const fin0=u.fin;let fin=false;u.fin=()=>{fin=true;nota('FIN');fin0.call(u)};
const hechas={};const shot=async n=>{if(!F||hechas[n])return;hechas[n]=1;K.efe.dibujar=dib;K.r.render=pinta;for(let i=0;i<2;i++)K.paso(1/60);await foto(n);K.efe.dibujar=nada;K.r.render=nada;nota('foto '+n)};
const J=K.jug;let f0='',V3=J.pos.constructor;let real=performance.now();
for(let i=0;i<30*420&&!fin;i++){const t=K.trama,e=t.escena;if(t.saliendo||!e){await new Promise(r=>setTimeout(r,40));if(performance.now()-real>600000)break;continue}
 const cp=t.cap,f=cp+':'+e.f;if(f!==f0){nota('== '+f);f0=f}T+=1/30;
 // piloto
 J.palo=null;J.tecla={};const ir=(x,z,r=.6)=>{const a=x-J.pos.x,b=z-J.pos.z,d=Math.hypot(a,b);if(d<r)return true;J.yaw=Math.atan2(a,b);J.palo={x:0,z:d>4?1:.7};return false};
 if(e.cine&&T>3)e.cine.saltar();
 if(e.f==='cosecha'){const q=t.puntos[0];if(t.cerca)t.usar();else if(q)ir(q.x,q.z)}
 else if(e.f==='rodean'){if(estilo==='corre'){J.yaw=2.6;J.palo={x:0,z:1}}else if(estilo==='pelea'&&e.cerrado&&!J.accion){const c=e.camada.filter(q=>q.sale===null).sort((a,b)=>Math.hypot(a.x-J.pos.x,a.z-J.pos.z)-Math.hypot(b.x-J.pos.x,b.z-J.pos.z))[0];if(c&&!ir(c.x,c.z,1.5));else if(c){J.giro=J.meta=Math.atan2(c.x-J.pos.x,c.z-J.pos.z);J.golpe('punetazo')}}}
 else if(e.f==='vuelo'){const s=Math.sin(T*.7);J.palo={x:s,z:Math.cos(T*.5)};}
 else if(cp==='prision'){const A=2*Math.PI*19.5/40-Math.PI/2,U=[Math.cos(A),-Math.sin(A)];if(e.f==='baja'){J.palo={x:Math.sin(T),z:Math.cos(T*.6)}}else if(e.f==='camina'||e.f==='anillo'){ir(U[0]*46.4,U[1]*46.4,.3)}else if(e.f==='ruido'||e.f==='toca'){if(t.cerca)t.usar();else if(t.puntos[0])ir(t.puntos[0].x,t.puntos[0].z,.5)}else if(e.f==='celda'){J.yaw=T;J.palo={x:0,z:1}}}
 K.paso(1/30);await Promise.resolve();if(i%4===0)await tick();
 // vigilancia
 const h=e.heli,m=t.mundo;if([J.pos.x,J.pos.y,J.pos.z,K.cam?.position.x??0].some(q=>!isFinite(q)))falla('nan','');
 if(h&&t.vida.l.includes(h)&&['llega','rodean','general','vuelo','baja','camina','anillo','celda'].includes(e.f)&&i%3===0){const s=Math.sin(h.yaw),c=Math.cos(h.yaw);const P=[];for(const sx of[-4.5,4.5])for(let a=0;a<8;a++)P.push([sx+2.6*Math.cos(a*.785),3.7,2.6*Math.sin(a*.785)]);for(let z=-9;z<=6.6;z+=1.2)P.push([0,2.4,z],[1.7,1.4,Math.max(-3.5,z)],[-1.7,1.4,Math.max(-3.5,z)]);for(const [x,y,z]of P){const w=new V3(h.x+x*c+z*s,h.y+y,h.z-x*s+z*c);if(m.libre&&!m.libre(w)){falla('choca-heli '+f,[w.x,w.y,w.z].map(q=>q.toFixed(1))+' heli '+[h.x,h.y,h.z].map(q=>q.toFixed(1)));}}}
 if(e.v?.dentro){const [x,z]=e.v.aLocal(J.pos.x,J.pos.z);if(Math.abs(x)>1.36||z>3.31||z<e.v.c.z0-.01||Math.abs(J.pos.y-e.v.altura())>.25)falla('fuera-bodega',[x,z,J.pos.y-e.v.altura()].map(q=>q.toFixed(2)))}
 else{const y=m.altura(J.pos.x,J.pos.z,J.pos.y);if(Math.abs(J.pos.y-y)>.6)falla('altura '+f,J.pos.y.toFixed(2)+' vs '+y.toFixed(2))}
 if(cp==='prision'&&!e.v.dentro&&J.pos.y<11)falla('cayo',J.pos.toArray().map(q=>q.toFixed(1)));
 // fotos
 if(F){const s=e.f;if(s==='cosecha'&&T>5)await shot('1_cosecha');if(s==='llega'&&e.r>11)await shot('2_llegada');if(s==='llega'&&e.r>15.5)await shot('2b_llegada');if(s==='rodean'&&e.cerrado)await shot('3_rodean');if(e.reverencia&&e.f==='general'&&e.plano?.tipo==='hombro'&&e.camada[0].clip.n==='reverencia'&&e.camada[0].f>20)await shot('4_reverencia');if(e.reverencia&&e.plano?.tipo==='general'&&e.plano.t>1.5)await shot('4b_general');if(e.plano?.tipo==='cara'&&e.plano.t>1)await shot('4c_cara');if(s==='vuelo'){for(const q of[6,15,26,38])if(e.r>q){J.pos.x=h.x-Math.sin(h.yaw)*.2;J.pos.z=h.z-Math.cos(h.yaw)*.2;J.yaw=h.yaw+Math.PI;J.pit=-.18;await shot('5_vuelo'+q)}}
  if(s==='baja'){for(const q of[5,13,21])if(e.r>q){J.yaw=h.yaw+Math.PI;await shot('6_pozo'+q)}}if(s==='camina'&&e.r>7)await shot('6d_atraque');if(s==='anillo'&&e.r>1.2)await shot('7_celda');if(s==='celda'&&e.r>4&&!e.vacio){J.yaw=Math.atan2(-Math.cos(2*Math.PI*19.5/40-Math.PI/2),Math.sin(2*Math.PI*19.5/40-Math.PI/2));await shot('7b_reja')}if(s==='toca')await shot('8_muro');if(s==='voz'&&e.t0>8)await shot('9_voz')}
}
nota('datos '+localStorage['kuwon-cap1']);return {log,mal,fin,clase:document.body.className}},[cap,F,estilo]);console.log(R.log.filter(q=>q.includes('!!')).join('\n'));console.log(JSON.stringify(R.mal),R.fin,R.clase);await b.close()})().catch(e=>{console.log(e.message.slice(0,900));process.exit(1)})
