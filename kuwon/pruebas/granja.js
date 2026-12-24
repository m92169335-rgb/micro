// Camion y granja con las teclas de verdad: node granja.js todo | numero de paso
const U=process.env.KUWON_URL||'http://localhost:8123/';
// recorre camion y granja de punta a punta con las teclas de verdad
const {chromium}=require('playwright');(async()=>{const modo=process.argv[2]||'todo';const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage({viewport:{width:320,height:180}});p.on('pageerror',e=>console.log('PAGEERR',e.stack.slice(0,500)));p.on('console',m=>{if(m.type()==='error')console.log('ERR',m.text().slice(0,200));else if(m.text().startsWith('>'))console.log(m.text())});
await p.goto(U+'?manual&q=baja&juego');await p.waitForFunction(()=>globalThis.kuwon,null,{timeout:80000});
await p.evaluate(()=>{kuwon.r.render=kuwon.efe.dibujar=()=>{};const O=document.querySelector('#objetivo');
 globalThis.T0=0;globalThis.paso=async(n=1)=>{for(let i=0;i<n;i++){kuwon.paso(1/60);T0+=1/60;if(i%30===29)await new Promise(r=>setTimeout(r,0))}};
 globalThis.E=()=>{dispatchEvent(new KeyboardEvent('keydown',{code:'KeyE'}));dispatchEvent(new KeyboardEvent('keyup',{code:'KeyE'}))};
 globalThis.log=(...a)=>console.log('> '+T0.toFixed(0)+'s '+a.join(' '));
 // camina con palanca hasta un punto rodeando obstaculos simples
 globalThis.irA=async(x,z,r=.6,max=40)=>{const j=kuwon.jug;let t=0,at=0,px=j.pos.x,pz=j.pos.z,des=0;while(Math.hypot(x-j.pos.x,z-j.pos.z)>r&&t<max){j.yaw=Math.atan2(x-j.pos.x,z-j.pos.z)+des;j.palo={x:0,z:Math.hypot(x-j.pos.x,z-j.pos.z)>3?1:.5};await paso(6);t+=.1;at+=.1;if(at>.6){if(Math.hypot(j.pos.x-px,j.pos.z-pz)<.25)des=des?0:1.2;else if(des)des=0;px=j.pos.x;pz=j.pos.z;at=0}}j.palo=null;await paso(20);return t<max}});
if(modo==='todo'){await p.evaluate(async()=>{kuwon.trama.apunta({identidad:{nombre:'Mateo Rivas'},pago:'servidor'});await kuwon.capitulo('camion')});
await p.evaluate(async()=>{const k=kuwon,t=k.trama,Z=k.zona;let e=t.escena,peor=9,fuera=0,ymin=9,ymax=-9,ultima='',cerca=9,h;const V={};for(let i=0;i<60*170&&t.cap==='camion';i++){e=t.escena;
 if(e?.caja?.dentro){const[x,z]=e.caja.aLocal(k.jug.pos.x,k.jug.pos.z);if(Math.abs(x)>1.32||z>2.72||z<-5.2)fuera++;const dy=k.jug.pos.y-e.e.y-1;ymin=Math.min(ymin,dy);ymax=Math.max(ymax,dy);
  if(e.libre&&e.fase==='despierta'){k.jug.palo={x:Math.sin(i/70),z:Math.cos(i/45)};if(i%900===700){k.jug.palo=null}}
  if(e.fase==='abierta'){k.jug.yaw=e.e.yaw+Math.PI;k.jug.palo={x:0,z:.8}}else if(e.fase==='abre')k.jug.palo=null}
 if(e?.fase==='afuera'){k.jug.yaw=Math.atan2(0-k.jug.pos.x,-8-k.jug.pos.z);k.jug.palo={x:0,z:.8}}
 if(e?.e&&t.vida.l.includes(e.e)&&i%6===0){const E=e.e,s=Math.sin(E.yaw),c=Math.cos(E.yaw);for(const[a,b]of[[1.8,5.8],[-1.8,5.8],[1.8,0],[-1.8,0],[1.8,-5.1],[-1.8,-5.1]]){const P={x:E.x+a*c+b*s,y:E.y+.6,z:E.z-a*s+b*c},q={...P};Z.choca.resolver(P,.1);if(Math.hypot(P.x-q.x,P.z-q.z)>.001){const kk=Math.round(q.x)+','+Math.round(q.z);V[kk]=1}}}
 if(e?.fase&&e.fase!==ultima){ultima=e.fase;log('camion fase',ultima,'s',e.s?.toFixed(0),'pos',k.jug.pos.toArray().map(v=>v.toFixed(1)))}await paso(1)}
 k.jug.palo=null;log('fin camion cap',t.cap,'fuera',fuera,'piso',ymin.toFixed(3),ymax.toFixed(3),'choques',Object.keys(V).join(' ')||'ninguno')});}
else await p.evaluate(async n=>{kuwon.trama.apunta({identidad:'Mateo',granja:+n,dia:+n<6?0:+n<10?1:2,surcos:[4,10,2].includes(+n)||+n===3||+n===7?[0,1]:[]});await kuwon.capitulo('granja');log('reanuda en',kuwon.trama.escena.nombre,'hora',kuwon.zona.cielo.hora.toFixed(1),'plantas',kuwon.trama.escena.plantas.filter(q=>q&&!q.fuera).length)},modo);
await p.evaluate(async()=>{const k=kuwon,t=k.trama,j=k.jug;let u='',g=0;const SUR=[0,1,2,3,4,5,6,7].map(i=>[2.4+(i%4)*1.5,10.2+(i>>2)*1.8]);const fin=()=>t.cap!=='granja';while(!t.escena)await paso(5);
 while(!fin()&&g++<400){const e=t.escena,n=e.nombre;if(n!==u){u=n;log(n,'| hora',k.zona.cielo.hora.toFixed(1),'agua',j.agua.toFixed(2),'obj:',document.querySelector('#objetivo')?.textContent,'guardado',t.datos.dia+'/'+t.datos.granja)}
  if(j.pos.y<k.zona.terreno(j.pos.x,j.pos.z)-.3)log('BAJO TIERRA');
  if(t.menu){await paso(30);E();await paso(30);continue}
  if(!j.libre){await paso(30);continue}
  if(e.seca()||(j.agua<.15&&n!=='dormir')){await irA(-7.2,-3,.5,8);E();await paso(170);continue}
  if(n==='casa'||n==='dormir'||n==='dormir2'){await irA(0,-6.8,.7);E();await paso(60)}
  else if(n==='perro'){if(e.llego&&!e.nombrado)E();await paso(40)}
  else if(['sembrar','regar','regar2','cosecha'].includes(n)){const i=SUR.findIndex((_,q)=>!e.hechos.has(q));if(i<0){await paso(30);continue}await irA(SUR[i][0],SUR[i][1]+(i<4?-.7:.7),.35);if(t.cerca)E();await paso(90)}
  else if(n==='pelota'){if(e.libreBola){await irA(e.bola.x,e.bola.z,.9);E();await paso(60)}else if(e.enMano){j.yaw=Math.PI*.5+e.tiros*.6;E();await paso(60)}else await paso(30)}
  else if(n==='buscar'){if(!e.visto){await irA(29.5,-2.5,1)}else await paso(30)}
  else if(n==='estrellas'){await irA(13.5,1.5,1);E();await paso(60)}
  else await paso(30)}
 await paso(5);log('TERMINO en',t.cap,'g',g,'k',!!k.vida.k,'actores siembra/pelota',k.vida.l.filter(q=>['siembra','pelota','transporte'].includes(q.k)).length)});
await b.close()})().catch(e=>{console.log(e.message.slice(0,700));process.exit(1)})
