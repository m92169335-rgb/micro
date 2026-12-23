// Pilotos: qué haría un jugador
const comun=`window.haciaP=(E,p,o={})=>{const J=E.J,e=J.__e,v=J.veh;if(J.modo==='pie'){const a=Math.atan2(-(p.z-J.pos.z),p.x-J.pos.x);J.cy=a+Math.PI;const d=Math.hypot(p.x-J.pos.x,p.z-J.pos.z);e.x=0;e.y=d>(o.r||1.2)?1:0;e.corre=1;return d}const a=Math.atan2(-(p.z-v.z),p.x-v.x);let g=Math.atan2(Math.sin(a-v.yaw),Math.cos(a-v.yaw));e.x=Math.max(-1,Math.min(1,-g*2.4));const vt=o.v||16,q=Math.abs(g)>.6?Math.min(vt,7):vt;e.gas=v.v<q?1:0;e.fre=v.v>q+3?1:0;return Math.hypot(p.x-v.x,p.z-v.z)};
window.usa=E=>{const q=E.J.marca&&E.J.marca.p;if(E.J.cerca&&/^(Subir|Pilotar)/.test(E.J.cerca.t)&&q&&Math.hypot(q.x-E.J.pos.x,q.z-E.J.pos.z)>6)return;if(E.J.cerca&&!/^(Foto|Otra|Entrar al and)/.test(E.J.cerca.t)&&!(/cabina/.test(E.J.cerca.t)&&/coche/.test(document.querySelector('#metaE span').textContent))&&(!/^(Subir|Pilotar)/.test(E.J.cerca.t)||/Sube al|Corre|Súbete|Pilota/i.test(document.querySelector('#metaE span').textContent)&&!/andén/.test(document.querySelector('#metaE span').textContent))&&!E.J.quieto&&!E.J.cine&&!E.dg()&&!(E.J.t<window.__u)){window.__u=E.J.t+.7;E.accion()}};
window.sigue=(E,P,v)=>{const J=E.J,q=J.veh;let m=1e9,k=0;P.forEach((p,i)=>{const d=(p.x-q.x)**2+(p.z-q.z)**2;if(d<m){m=d;k=i}});return k};`;
const f=s=>new Function(comun+s);
exports.es=f(`const E=__ep;E.J.piloto=e=>{const J=E.J;J.__e=e;if(J.quieto||J.cine)return;const z=E.zona(),tr=z.prueba.tren(),K=z.prueba.K,P=E.G.paso;
if(J.modo==='tren'){e.gas=e.fre=0;const m=document.querySelector('#metaE span').textContent;if(/Detén/.test(m)){const d=K.est+5-tr.s,v=Math.sqrt(Math.max(0,d)*3.2);e.gas=tr.v<Math.min(18,v)-1?1:0;e.fre=tr.v>v?1:0}else if(/Alcanza/.test(m)){const d=K.varado-tr.s-12.4,v=Math.min(26,Math.sqrt(Math.max(0,d)*3)+3);e.gas=tr.v<v?1:0;e.fre=tr.v>v+1?1:0}else{const b=(z.prueba.bo?.()||[]).find(b=>b.t<3.8&&b.s>tr.s+20&&b.s<tr.s+75);e.gas=b?0:1;e.fre=b?1:0}return}
if(J.marca){const d=haciaP(E,J.modo==='veh'&&P===3?z.prueba.guia(J.veh):J.marca.p,{r:1,v:15});}if(J.modo==='pie')usa(E)};`);
// conduce por rejilla de calles C hacia un punto de una calle
const calles=`window.ruta=(E,W)=>{const J=E.J,q=J.veh||J.pos;while(W.length>1&&Math.hypot(W[0][0]-q.x,W[0][1]-q.z)<(J.veh?13:2))W.shift();return {x:W[0][0],z:W[0][1]}};`;
exports.pa=new Function(comun+calles+`const E=__ep;const W=[[-700,-560],[0,-560],[600,-560],[603,-300],[603,0],[603,300],[603,453],[700,453],[860,458],[1040,480],[1180,500],[1296,500]].map(w=>w.slice());
E.J.piloto=e=>{const J=E.J;J.__e=e;if(J.quieto||J.cine)return;const m=document.querySelector('#metaE span').textContent;e.x=e.y=e.gas=e.fre=0;
if(J.modo==='veh'&&J.veh.cl==='avion'){const v=J.veh;e.gas=1;if(!v.aire){e.y=v.v>58?1:0;return}const p=J.marca?.p;if(!p)return;const a=Math.atan2(-(p.z-v.z),p.x-v.x),g=Math.atan2(Math.sin(a-v.yaw),Math.cos(a-v.yaw)),d=Math.hypot(p.x-v.x,p.z-v.z);e.x=Math.max(-1,Math.min(1,-g*2.5));const t=Math.atan2(p.y-v.y,d);e.y=Math.max(-1,Math.min(1,(t-(v.pi||0))*5));return}
if(/Baja del coche/.test(m)){e.fre=J.veh&&J.veh.v>.5?1:0;if(J.veh&&J.veh.v<1)E.bajar();return}
if(J.modo==='veh'){haciaP(E,ruta(E,W),{v:20});return}
if(J.marca)haciaP(E,J.marca.p,{r:1});usa(E)};`);
exports.to=new Function(comun+calles+`const E=__ep;const W=[[-405,450],[-405,694],[-200,700],[0,702],[0,780],[0,838]];
E.J.piloto=e=>{const J=E.J;J.__e=e;if(J.quieto||J.cine){return}const z=E.zona(),B=z.prueba.bala(),K=z.prueba.K,m=document.querySelector('#metaE span').textContent;e.x=e.y=e.gas=e.fre=e.ex=0;
const cv=document.querySelector('#juegoM.on #bCV');
if(J.modo==='tren'){let lim=999;for(let k=0;k<60;k++){const l=z.prueba.limite(B.s+k*40);lim=Math.min(lim,Math.sqrt(l*l+2*11*k*40))}const g=K.est+z.prueba.via().L+46-B.s;lim=Math.min(lim,Math.sqrt(Math.max(0,2*12*(g-1.2)))+(g>0?.8:0));e.gas=B.v<lim-3?1:0;e.fre=B.v>lim+.5?1:0;e.ex=lim>285&&B.v>200?1:0;return}
if(/Baja del coche/.test(m)){e.fre=J.veh&&J.veh.v>.5?1:0;if(J.veh&&J.veh.v<1)E.bajar();return}
if(J.modo==='veh'){const d=haciaP(E,ruta(E,W),{v:18});if(W.length===1&&d<16){e.gas=0;e.fre=J.veh.v>.3?1:0}return}
if(J.marca){let p=J.marca.p;if(/andén|directora/.test(m)&&J.pos.z<925)p={x:0,z:930};haciaP(E,p,{r:1.6})}usa(E)};`);
exports.ib=new Function(comun+calles+`const E=__ep;E.J.piloto=e=>{const J=E.J;J.__e=e;const K=E.zona().prueba.K;if(document.querySelector('#juegoM.on')&&K.rit){const B=K.rit.B();for(const o of K.rit.N)if(!o.e&&Math.abs(o.b-B)<.1)K.rit.toca(o.c);return}if(J.quieto||J.cine)return;e.x=e.y=e.gas=e.fre=0;const p=J.marca?.p;if(!p)return;
if(J.modo==='veh'){const v=J.veh,d=Math.hypot(p.x-v.x,p.z-v.z);haciaP(E,p,{v:/náufragos/.test(document.querySelector('#metaE span').textContent)&&d<45?9:99});if(v.d.w>3)e.gas=1;return}haciaP(E,p,{r:2.2});usa(E)};`);
exports.ma=new Function(comun+`const E=__ep;E.J.piloto=e=>{const J=E.J,Z=E.zona().prueba,K=Z.K,t=Z.tren();J.__e=e;if(J.quieto||J.cine)return;e.x=e.y=e.gas=e.fre=e.ex=0;
if(J.modo==='tren'){e.gas=1;let q=K.it.find(i=>!i.ya&&i.t==='aro'&&i.s>t.s+10),tx=q?q.x:0,ty=q?q.y-2:0;const r=K.rocas.find(r=>!r.ya&&r.s>t.s&&r.t>.1);if(r){tx=r.x>0?r.x-10:r.x+10;ty=K.oy}e.x=Math.max(-1,Math.min(1,(tx-K.ox)*.5));e.y=Math.max(-1,Math.min(1,(ty-K.oy)*.5));e.ex=K.en>.6?1:0;return}
const v=J.veh,p=J.marca&&J.marca.p;if(!v||!p)return;const d=Math.hypot(p.x-v.x,p.z-v.z);haciaP(E,p,{v:d<25?9:30});e.y=Math.max(-1,Math.min(1,(p.y-v.y)*.12))};`);
exports.la=new Function(comun+calles+`const E=__ep;const A=[[-858,100],[-856,290],[-780,300],[-700,300],[-300,300],[0,300],[0,200],[0,100]],B=[[0,0],[0,-100],[700,-100],[800,-100],[938,-110],[935,-420],[1050,-420],[1045,-345]],W3=[[940,-420],[940,0],[940,300],[800,300],[500,300],[200,300],[200,0],[200,-300],[-100,-300],[-400,-300],[-400,0],[-400,300],[-600,300],[-850,300],[-858,0],[-850,-400]];
E.J.piloto=e=>{const J=E.J;J.__e=e;if(J.quieto||J.cine)return;const m=document.querySelector('#metaE span').textContent;e.x=e.y=e.gas=e.fre=0;const p=J.marca&&J.marca.p;
if(J.modo==='veh'){if(/Baja del coche|Habla con/.test(m)){e.fre=J.veh.v>.5?1:0;if(J.veh.v<1)E.bajar();return}if(/Acelera/.test(m)){haciaP(E,{x:1400,z:-330},{v:99});return}if(/Escapa/.test(m)){if(p)haciaP(E,p,{v:Math.hypot(p.x-J.veh.x,p.z-J.veh.z)<70?17:27});return}const W=/Plaza/.test(m)?A:B;const d=haciaP(E,ruta(E,W),{v:17});if(W.length===1&&d<16){e.gas=0;e.fre=J.veh.v>.3?1:0}return}
if(p)haciaP(E,p,{r:/estrella/.test(m)?1:2});usa(E)};`);
