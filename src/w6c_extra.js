/* =====================================================================
   EXTRAS: dinero útil (agencia, ropa, mejoras, depa), celular,
   gente con más vida y 10 encargos de personajes.
   ===================================================================== */
const XDEF=()=>({tod:192,side:[],told:[],up:{},outfit:0,outfits:[0],owned:[],house:false,ofrenda:false,msgs:[]});S.x=XDEF();
function msg(from,t,quiet){const L=S.x.msgs;L.unshift([from,t]);if(L.length>12)L.pop();if(!quiet){toast(`<b>${from}</b>: ${t}`,'Mensaje');sfx('chime',.5)}}
Object.assign(LOC,{agencia:[650,192.5],ropa:[-350,492.5],casa:[-550,292.5],estadio:[-1450,-1107.5],ruinas:[6400,6458],mejoras:[835,392.5]});

/* ---------------- ROPA ---------------- */
const OUTF=[
 {n:'Chamarra café (la de siempre)',p:0,T:PLAYT},
 {n:'Traje blanco de cantante',p:900,T:mkPedT({skin:'#c99a74',hair:'#1a1008',shirtCss:'#f2f2ee',pants:0xe8e8e4,long:1,vest:'#f8f8f4',cap0:2})},
 {n:'Sudadera negra',p:300,T:mkPedT({skin:'#c99a74',hair:'#1a1008',shirtCss:'#16161a',pants:0x1a1a1e,hood:1,long:1,cap0:2})},
 {n:'Camisa hawaiana',p:400,T:mkPedT({skin:'#c99a74',hair:'#1a1008',shirtCss:'#e85a2a',pants:0xd8c8a0,polo:1,cap0:2,logo:g=>{g.fillStyle='#f2d020';for(let k=0;k<6;k++)g.fillRect((k*5)%14,(k*7)%14,2,2)}})},
 {n:'Overol de mecánico',p:350,T:mkPedT({skin:'#c99a74',hair:'#1a1008',shirtCss:'#2a4a8a',pants:0x2a4a8a,long:1,cap:0x1a1a1a,cap0:2,tag:1})},
 {n:'Chaqueta roja ochentera',p:650,T:mkPedT({skin:'#c99a74',hair:'#1a1008',shirtCss:'#c81a2a',pants:0x101014,long:1,glasses:1,cap0:2})}];
const playerT=()=>(OUTF[S.x.outfit]||OUTF[0]).T;
function openRopa(){openList('LA PASARELA',`Dinero: $${P.money} · elige tu ropa`,OUTF.map((o,k)=>{const own=S.x.outfits.includes(k);return{l:o.n+(S.x.outfit===k?' (puesta)':own?' (tuya)':''),p:own?null:o.p,
 fn(){if(!S.x.outfits.includes(k))S.x.outfits.push(k);S.x.outfit=k;sfx('door');toast(`Te pusiste: <b>${o.n}</b>`,'Ropa');if(P.wanted===1)setWanted(0);saveGame()},close:false}}))}

/* ---------------- AGENCIA DE COCHES ---------------- */
const SHOP_CARS=['chapulin','brisa','gorrion','kaze','condor','k3','tsubame','lince','puma','toro','bisonte','bravo','furia','k7','kc','zorro','kitsune','ks8','relampago','tempesta','saetta','fulmine','meteoro','nachtfalke'];
const PRICE={eco:2000,mid:3500,lux:9000,sport:14000,muscle:8000,super:22000,suv:5000,pick:4500,van:4000,truck:7000};
const carPrice=k=>{const C=CARS[k];return Math.round((PRICE[C.cat]||4000)*(C.vmax/55)/100)*100};
function openAgencia(){openList('AUTOS DEL SOL',`Dinero: $${P.money} · el coche te espera afuera y queda guardado en el taller de Marta`,SHOP_CARS.map(k=>{const C=CARS[k];return{l:`${C.n} · ${Math.round(C.vmax*3.6)} km/h${S.x.owned.includes(k)?' (ya es tuyo)':''}`,p:carPrice(k),fn(){buyCar(k)}}}))}
function buyCar(k){const C=CARS[k];const[x,z]=nearStreet(650,215);for(const W of VEH.slice())if(W!==P.car&&!W.mission&&dist2(W.x,W.z,x,z)<36)removeVeh(W);
 const V=newVeh(k,x,z,-PI/2,{parked:true,col:C.cols[0]});V.mine=true;V.everMine=true;if(GAR.V&&GAR.V!==P.car)removeVeh(GAR.V);GAR.V=V;S.garage={type:k,col:V.col};if(!S.x.owned.includes(k))S.x.owned.push(k);
 sfx('win');big(`¡ES TUYO!<small>${C.n}</small>`,false,3);setTimeout(()=>toast('Te espera afuera. Desde el <b>CELULAR</b> Marta te lo lleva a donde estés.','Agencia'),1500);saveGame()}

/* ---------------- MEJORAS DEL TALLER ---------------- */
const UPG=[{k:'turbo',n:'Motor turbo: +15% velocidad y arranque',p:3000},{k:'llantas',n:'Llantas de carreras: +25% agarre',p:2000},{k:'blindaje',n:'Blindaje: tus coches aguantan el doble',p:4000},{k:'nitro',n:`Nitro: ${isTouch?'botón NITRO':'tecla Shift'} en el coche`,p:5000}];
function openMejoras(){openList('MEJORAS DE MARTA',`Dinero: $${P.money} · sirven para todos los coches que manejes`,UPG.map(u=>({l:u.n+(S.x.up[u.k]?' (instalada)':''),p:S.x.up[u.k]?null:u.p,off:!!S.x.up[u.k],fn(){S.x.up[u.k]=1;sfx('win');toast(`Instalado: <b>${u.n.split(':')[0]}</b>`,'Taller');saveGame()},close:false})))}
const _upc={};function upC(t){const u=S.x.up,key=t+(u.turbo?'T':'')+(u.llantas?'L':'');let c=_upc[key];if(!c){const C=CARS[t];c=_upc[key]=Object.assign({},C,{vmax:C.vmax*(u.turbo?1.15:1),acc:C.acc*(u.turbo?1.15:1),grip:C.grip*(u.llantas?1.25:1)})}return c}
const NITRO={t:0,cd:0,btn:false};
function nitroTick(dt){NITRO.cd-=dt;const V=P.car;if(!V||isAir(V)||!S.x.up.nitro||P.dead){NITRO.t=0;return}
 if((K.ShiftLeft||K.ShiftRight||NITRO.btn)&&NITRO.cd<=0&&NITRO.t<=0){NITRO.t=2.6;NITRO.cd=11;sfx('boom',.35);shake(.25)}
 if(NITRO.t>0){NITRO.t-=dt;const f=fwdOf(V.yaw);V.vx+=f[0]*17*dt;V.vz+=f[1]*17*dt;if(Math.random()<dt*30)fx('fire',V.x-f[0]*CARS[V.type].l*.55,V.y+.5,V.z-f[1]*CARS[V.type].l*.55,.5,.25,-f[0]*4,0,-f[1]*4)}}

/* ---------------- DEPA, OFRENDA ---------------- */
BUY.push(
 {at:LOC.agencia,lab:'Entrar a Autos del Sol',fn:openAgencia},
 {at:LOC.ropa,lab:'Entrar a La Pasarela (ropa)',fn:openRopa},
 {at:LOC.mejoras,lab:'Mejoras del coche',fn:openMejoras},
 {at:LOC.casa,lab:'Comprar el depa ($2500)',ok:()=>!S.x.house,fn(){if(P.money<2500){toast('No te alcanza: cuesta $2500','Depa');return}P.money-=2500;S.x.house=true;sfx('win');big('DEPA PROPIO<small>aquí duermes, te curas y guardas</small>',false,3);saveGame()}},
 {at:LOC.casa,lab:'Dormir un rato (curarte y guardar)',ok:()=>S.x.house&&!MS,fn(){if(P.wanted>0){toast('Con la policía atrás no se puede dormir','Depa');return}fadeTo(()=>{P.hp=100;P.ar=Math.max(P.ar,50);S.x.tod=480});sfx('chime');setTimeout(()=>toast('Dormiste y ya son las 8:00 AM. Salud al máximo, partida guardada.','Depa'),700);saveGame()}});
let ofrendaP=null;
function ofrendaTick(){if(S.x.ofrenda||ofrendaP)return;if(dist2(P.x,P.z,6400,6445)>140*140)return;ofrendaP=dropPickup(6400,6445,'tape');ofrendaP.tapeId=99;
 ofrendaP.onPick=()=>{S.x.ofrenda=true;ofrendaP=null;P.money+=1500;say(['Una ofrenda vieja con monedas de oro. Alguien la dejó para el sol.']);toast('Ofrenda de Los Soles · <b>+$1500</b>');saveGame()}}

/* ---------------- CELULAR ---------------- */
function openPhone(){if(S.mode!=='play'||S.paused||S.ui||P.dead)return;sfx('click');const it=[];
 it.push({l:MOFF()?'Misiones: <b>APAGADAS</b> (mundo libre)':'Misiones',fn:()=>setTimeout(openMisiones,30)});
 it.push({l:`Mensajes (${S.x.msgs.length})`,fn:()=>setTimeout(showMsgs,30)});
 it.push({l:'Marta: tráeme uno de mis coches',p:null,fn:()=>setTimeout(callMarta,30)});
 if(P.wanted>0&&!MS)it.push({l:`Comandancia: "arreglar" el asunto (${P.wanted} ★)`,p:400*P.wanted,fn(){setWanted(0);P.heat=0;toast('Un "donativo" y ya nadie te busca.','Celular')}});
 it.push({l:'Vero: ¿qué hago ahora?',fn:()=>setTimeout(callVero,30)});
 if(P.car)it.push({l:'El Sol 97.1: pedir una canción',fn(){const k=RADIO.findIndex(r=>r.g==='bal');if(k>=0){S.station=k;A.annFast=1;toast('El Sol 97.1: "¡Con mucho gusto! Va dedicada."','Radio')}}});
 it.push({l:'Cajero: recargar a $999,999',fn(){P.money=Math.max(P.money,999999);sfx('cash');toast('Saldo: <b>$999,999</b>','Banco')}});
 it.push({l:'Mapa y taxi',fn:()=>setTimeout(openMap,30)});
 if(!MS)it.push({l:isDay()?'Esperar a que anochezca (9:00 PM)':'Esperar a que amanezca (7:00 AM)',fn(){const d=isDay();fadeTo(()=>{S.x.tod=d?1260:420});setTimeout(()=>toast(d?'Ya es de noche':'Ya es de día','Hora'),700)}});
 openList('CELULAR',`${clockStr()} · $${P.money}`,it)}
function showMsgs(){const L=S.x.msgs;openList('MENSAJES',L.length?'':'Sin mensajes todavía',L.map(([f,t])=>({l:`<b>${f}:</b> ${t}`,fn(){},close:false})))}
function callMarta(){const own=S.x.owned.slice();if(S.garage&&!own.includes(S.garage.type))own.push(S.garage.type);
 if(!own.length){toast('Marta: No tienes coches, mijo. Cómprate uno en Autos del Sol o guárdame uno aquí en el taller.','Celular');return}
 openList('MARTA · GRÚA',`$100 por viaje · te lo dejo en la calle más cercana`,own.map(k=>({l:CARS[k].n,p:100,fn(){
  const pl=placeAt(P.x,P.z);let x,z;if(pl&&pl.id==='lumen'){[x,z]=nearStreet(P.x,P.z)}else{x=P.x+Math.cos(P.yaw)*6;z=P.z-Math.sin(P.yaw)*6}
  const col=S.garage&&S.garage.type===k?S.garage.col:CARS[k].cols[0];const V=newVeh(k,x,z,-PI/2,{parked:true,col});V.mine=true;V.everMine=true;sfx('horn',.6);
  toast(`Marta: Ahí te dejé tu <b>${CARS[k].n}</b>, en la calle. Ya me debes otra.`,'Celular');S.wp=[x,z]}})))}
function callVero(){const L=[];if(S.m<MIS.length)L.push(`Historia: "${MIS[S.m].t}" (haz amarillo).`);const av=SIDE.filter(sideAvail);if(av.length)L.push(`Te buscan: ${av.slice(0,3).map(d=>d.who).join(', ')} (haces morados).`);
 if(!S.x.house)L.push('Hay un depa en renta cerca del Centro: ahí puedes dormir y guardar.');if(!S.x.ofrenda)L.push('Dicen que en las pirámides de Los Soles dejaron una ofrenda.');if(S.tapes.size<12)L.push(`Te faltan ${12-S.tapes.size} cintas por la ciudad.`);
 say(['Vero: '+(L[0]||'Ya hiciste todo. Ahora sí, a dormir… si se puede.')].concat(L.slice(1,3).map(t=>'Vero: '+t)))}

/* ---------------- GENTE CON MÁS VIDA ---------------- */
const PLINES=['¿Usted también lleva tres años sin dormir?','Ya ni me acuerdo cómo se ve el sol.','¡Joven, cómprele un chicle a la señora!','En El Sol 97.1 pasan puras de las buenas.','Ese coche está bien chido, ¿eh?','No me vea así, yo nomás voy pasando.','¿Tiene cambio de quinientos?','Mi compadre dice que los Polillas compraron hasta la luna.','Dicen que a las 3:12 se paran los relojes. Yo a esa hora estoy dormida.','Cuidado con la tira, andan bien bravos.','¡Qué onda!','¿Ya fue a las pirámides? De noche dan miedito.','En el estadio nunca acaban el partido. Siempre empatados.','Aquí todo igual que ayer. Hasta mi suegra.','Ando buscando un taxi y nada…','¿Me regala para el camión?','Dicen que Leonel del Mar anda por el estadio.','Los tamales de Doña Lupe son los mejores.'];
const bub=document.createElement('div');bub.style.cssText='position:absolute;transform:translate(-50%,-100%);background:#f4f0e4;color:#14182a;padding:4px 9px;border:2px solid #14182a;font:15px/1.25 "VT323",monospace;max-width:220px;text-align:center;pointer-events:none;display:none;z-index:5;box-shadow:3px 3px 0 #03051a';document.body.appendChild(bub);
const BUB={p:null,t:0,cd:3};const _bv=new THREE.Vector3();
function say1(p,t,dur=3.6){BUB.p=p;BUB.t=dur;bub.textContent=t;bub.style.display='block'}
function bubTick(dt){BUB.cd-=dt;
 if(BUB.p&&(BUB.t-=dt)>0&&!BUB.p.dead&&PEDS.includes(BUB.p)&&S.mode==='play'&&!S.paused&&!S.ui){_bv.set(BUB.p.x-ORG.x,BUB.p.y+2.15,BUB.p.z-ORG.z).project(camera);if(_bv.z<1&&Math.abs(_bv.x)<1.1&&Math.abs(_bv.y)<1.1){bub.style.left=((_bv.x+1)/2*innerWidth)+'px';bub.style.top=((1-_bv.y)/2*innerHeight)+'px';bub.style.display='block'}else bub.style.display='none'}
 else if(BUB.p){BUB.p=null;bub.style.display='none'}
 if(BUB.cd>0||BUB.p||P.car||P.dead||MS&&!UI.sub.hidden)return;BUB.cd=2+Math.random()*3;
 let b=null,bd=5*5;for(const p of PEDS){if(p.dead||p.kind!=='civ'||p.mission||p.state!=='walk'||p.said>clk)continue;const d=dist2(p.x,p.z,P.x,P.z);if(d<bd){bd=d;b=p}}
 if(b&&Math.random()<.6){b.said=clk+60;say1(b,PLINES[Math.random()*PLINES.length|0]);b.h=Math.atan2(P.x-b.x,P.z-b.z)}}
/* nuevos estados de peatón: pleito, llamar a la policía, ir por su coche */
const _updatePed=updatePed;
updatePed=function(p,dt){if(p.dead||!(p.state==='brawl'||p.state==='phone'||p.state==='toCar'))return _updatePed(p,dt);
 p.flash=Math.max(0,p.flash-dt*4);p.t-=dt;p.punch=Math.max(0,(p.punch||0)-dt);let tx=null,tz=null,spd=0;
 if(p.state==='brawl'){const f=p.foe;if(!f||f.dead||f.state!=='brawl'||p.t<0){p.state='walk';p.goal=null}else{const d=Math.sqrt(dist2(p.x,p.z,f.x,f.z));p.h=Math.atan2(f.x-p.x,f.z-p.z);if(d>1.1){tx=f.x;tz=f.z;spd=3}else{p.shootT-=dt;if(p.shootT<=0){p.shootT=.7+Math.random()*.6;p.punch=.25;f.flash=1;f.hp-=3;if(dist2(p.x,p.z,P.x,P.z)<900)sfx('punch',.35)}}}}
 else if(p.state==='phone'){p.h=Math.atan2(p.fx-p.x,p.fz-p.z);p.punch=.1;if(p.t<0){p.state='flee';p.t=6}}
 else if(p.state==='toCar'){const V=p.tc;if(!V||VEH.indexOf(V)<0||V.driver||V.burnt||P.car===V||!V.parked){p.state='walk';p.goal=null}else{const r=[Math.cos(V.yaw),-Math.sin(V.yaw)],sx=V.x-r[0]*(CARS[V.type].w/2+.5),sz=V.z-r[1]*(CARS[V.type].w/2+.5);
  if(p.t<0){p.state='walk';p.goal=null}else if(dist2(p.x,p.z,sx,sz)>.6&&dist2(p.x,p.z,V.x,V.z)>(CARS[V.type].w/2+1.3)**2){tx=sx;tz=sz;spd=1.9}else{boardCar(p,V);return}}}
 if(tx!==null){const want=Math.atan2(tx-p.x,tz-p.z);p.h+=angDiff(want,p.h)*Math.min(1,dt*8);const d=Math.sqrt(dist2(p.x,p.z,tx,tz)),st=Math.min(d,spd*dt);p.x+=Math.sin(p.h)*st;p.z+=Math.cos(p.h)*st}
 p.y=lerp(p.y,groundY(p.x,p.z),.3);const amp=spd>0?Math.min(.85,spd*.28):0;p.amp=lerp(p.amp||0,amp,.2);p.ph+=dt*6.2*(spd>0?1:0)};
function boardCar(p,V){const k=PEDS.indexOf(p);if(k>=0)PEDS.splice(k,1);if(dist2(V.x,V.z,P.x,P.z)<1600)sfx('door',.6);
 const dx=Math.abs(V.x-Math.round(V.x/100)*100),dz=Math.abs(V.z-Math.round(V.z/100)*100);const axis=dx<dz?'z':'x',C=axis==='z'?Math.round(V.x/100)*100:Math.round(V.z/100)*100,s=axis==='z'?V.z:V.x;
 if(!lineExists(axis,C,s)){V.lights=true;return}const side=Math.sign(axis==='z'?V.x-C:-(V.z-C))||1,dir=-side,off=hwLine(C)?5.9:2.8;const[x1,z1]=axis2xz(axis,C,s,dir,off);
 V.driver='ai';V.ped=p.T;V.lights=true;V.pull={t:-.8,x0:V.x,z0:V.z,y0:V.yaw,x1,z1,y1:axisYaw(axis,dir),ai:{axis,C,s,dir,off,v:0,tv:10+Math.random()*4,turn:null}}}
function pullTick(dt){for(const V of VEH){const U=V.pull;if(!U)continue;if(V.burnt||P.car===V){V.pull=null;continue}U.t+=dt/1.6;if(U.t<0)continue;const t=Math.min(1,U.t),e=t*t*(3-2*t);V.x=lerp(U.x0,U.x1,e);V.z=lerp(U.z0,U.z1,e);V.yaw=U.y0+angDiff(U.y1,U.y0)*e;
  if(t>=1){V.pull=null;V.parked=false;V.ai=U.ai}}}
/* la vida de la calle: pleitos y gente que se va en su coche */
const LIFE={fight:30,car:18};
function lifeTick(dt){if(S.mode!=='play')return;const t=P.car||P;const pl=placeAt(t.x,t.z);if(!pl||pl.type==='peak')return;
 LIFE.fight-=dt;if(LIFE.fight<0){LIFE.fight=35+Math.random()*40;const C=PEDS.filter(p=>!p.dead&&p.kind==='civ'&&!p.mission&&p.state==='walk'&&dist2(p.x,p.z,t.x,t.z)>12*12&&dist2(p.x,p.z,t.x,t.z)<70*70);
  for(const a of C){const b=C.find(q=>q!==a&&dist2(q.x,q.z,a.x,a.z)<10*10);if(b){a.state=b.state='brawl';a.foe=b;b.foe=a;a.t=b.t=7+Math.random()*4;a.shootT=.3;b.shootT=.8;if(!P.car&&dist2(a.x,a.z,P.x,P.z)<40*40)say1(a,['¿Qué me ves, eh?','¡Ahora sí, ya te cargó!','¡Me debes cien pesos desde hace tres años!','¡Ese era mi lugar!'][Math.random()*4|0],2.6);break}}}
 LIFE.car-=dt;if(LIFE.car<0){LIFE.car=14+Math.random()*16;const parked=VEH.filter(V=>V.parked&&!V.driver&&!V.mission&&!V.mine&&V!==GAR.V&&!V.burnt&&CARS[V.type].l<6.5&&dist2(V.x,V.z,t.x,t.z)>25*25&&dist2(V.x,V.z,t.x,t.z)<110*110);
  for(const V of parked){const p=PEDS.find(q=>!q.dead&&q.kind==='civ'&&!q.mission&&q.state==='walk'&&dist2(q.x,q.z,V.x,V.z)<18*18);if(p){p.state='toCar';p.tc=V;p.t=20;break}}}}
/* testigos que llaman a la policía */
const _crime=crime;
/* tipo GTA: lo que hacen los civiles solo importa si un policía lo ve; si no, se acumula muy poquito (unas 8-10 muertes para 1 estrella) */
function copSees(x,z){for(const p of PEDS)if(p.kind==='cop'&&!p.dead&&dist2(p.x,p.z,x,z)<45*45)return true;for(const V of VEH)if(V.type==='patrulla'&&V.driver&&!V.burnt&&dist2(V.x,V.z,x,z)<70*70)return true;return false}
crime=function(level,x,z,needWitness){const w0=P.wanted;if(needWitness){if(!copSees(x,z)){if(P.wanted>0){P.lastCrime=clk;return}level*=.11}needWitness=false}_crime(level,x,z,needWitness);if(P.wanted>w0&&w0===0){let b=null,bd=35*35;for(const p of PEDS){if(p.dead||p.kind!=='civ'||p.mission)continue;const d=dist2(p.x,p.z,x,z);if(d<bd&&d>9){bd=d;b=p}}
 if(b){b.state='phone';b.t=4;b.fx=x;b.fz=z;if(dist2(b.x,b.z,P.x,P.z)<50*50)say1(b,['¿Bueno? ¿Policía? ¡Aquí hay un loco!','¡Ya le hablé a la patrulla, eh!','¡Bueno, 911! ¡Rápido!'][Math.random()*3|0],3)}}};

/* =====================================================================
   ENCARGOS DE PERSONAJES (misiones secundarias)
   ===================================================================== */
const CHUYT=mkPedT({skin:'#a87050',hair:'#101010',shirtCss:'#16161a',pants:0x16161a,long:1,vest:'#c8b070',beard:1,cap0:4});
const LUPET=mkPedT({skin:'#8a5a3c',hair:'#8a8a8a',shirtCss:'#3a7a6a',pants:0x5a2a3a,long2:1,cap0:2});
const LEOT=mkPedT({skin:'#e8b896',hair:'#3a2210',shirtCss:'#f2f2ee',pants:0xe8e8e4,long:1,vest:'#f8f8f4',bangs:1,cap0:2});
const COACHT=mkPedT({skin:'#c99a74',hair:'#2a1a10',shirtCss:'#1a7a3a',pants:0x1a7a3a,long:1,cap:0xe8e8e8,cap0:2});
const PROFT=mkPedT({skin:'#f0c8a8',hair:'#6a4a2a',shirtCss:'#c8a878',pants:0x6a5a3a,long2:1,glasses:1,cap0:2});
const BETOT=mkPedT({skin:'#e8b896',hair:'#101010',shirtCss:'#2a2a6a',pants:0x2a2a6a,long:1,beard:1,vest:'#1a1a3a',cap0:2});
const MEMOT=mkPedT({skin:'#a87050',hair:'#4a4a4a',shirtCss:'#8a6a3a',pants:0x3a3a3a,bald:1,beard:1,cap0:2});
const REYEST=mkPedT({skin:'#c99a74',hair:'#1a1008',shirtCss:'#f0f0f4',pants:0x5a8aa8,long:1,long2:1,glasses:1,cap0:2});
const TONOT=mkPedT({skin:'#c99a74',hair:'#1a1008',shirtCss:'#f4f0e4',pants:0xe8e4dc,polo:1,cap:0xf4f0e4,cap0:2});
const cdown=v=>Math.max(0,Math.ceil(v.tm));
const killN=v=>v.g.filter(p=>p.dead).length;
const CHELAT=mkPedT({skin:'#b07a54',hair:'#2a1a10',shirtCss:'#d8406a',pants:0x2a2a4a,long:1});
const PILOTT=mkPedT({skin:'#c99a74',hair:'#1a1008',shirtCss:'#f4f4f8',pants:0x1a1a2a,long:1,cap0:2});
const DINEROT=mkPedT({skin:'#e0b898',hair:'#d8d8d8',shirtCss:'#d8b040',pants:0x1a1a1a,vest:'#1a1a1a',glasses:1,cap0:2});
const PATYT=mkPedT({skin:'#c99a74',hair:'#5a2a1a',shirtCss:'#e0508a',pants:0x2a2a3a,long:1,long2:1,cap0:2});
const CHAVAT=mkPedT({skin:'#a87050',hair:'#101010',shirtCss:'#e8803a',pants:0x2a3a5a,vest:'#f2c22c',beard:1,cap0:4});
const SOLIST=mkPedT({skin:'#a87050',hair:'#101010',shirtCss:'#2a3a5a',pants:0x1a1a2a,cap0:2,glasses:1});
function nearType(L){let b=null,bd=1e18;for(const V of VEH)if(L.includes(V.type)&&!V.burnt){const d=dist2(V.x,V.z,P.x,P.z);if(d<bd){bd=d;b=V}}return b}
const SIDE=[
{id:'serenata',who:'Don Chuy',T:CHUYT,at:[50,92.5],req:1,t:'SERENATA',pay:700,news:'Una serenata despertó a media colonia. Nadie se quejó: el trío cantaba bonito.',steps:[
 TK(['Don Chuy: ¡Joven! Somos el Trío Desvelo y tenemos serenata en la colonia.','Don Chuy: Se nos descompuso la camioneta. Llévenos en lo que sea, pero ya.','Don Chuy: La novia nos espera… bueno, aquí nadie duerme, pero igual.']),
 {obj:'Consigue un <b>coche</b>',tick:()=>!!P.car},
 {obj:'Recoge al <b>trío</b> frente al Zócalo',on(v){v.tr=[0,1,2].map(k=>{const p=mPed(CHUYT,48.5+k*1.6,92.5,{kind:'civ',state:'idle',h:0});p.wep=null;return p})},at:[50,97,6],
  tick(v){if(P.car&&near(50,97,8)&&vSpeed(P.car)<4){for(const p of v.tr){const k=PEDS.indexOf(p);if(k>=0)PEDS.splice(k,1)}sfx('door');return true}return false},arrowPeds:v=>v.tr},
 {obj:v=>`Lleva al trío a la serenata · <b>${cdown(v)} s</b>`,on(v){const t=P.car;v.pt=streetPoint(t.x,t.z,450,850);v.tm=Math.hypot(v.pt.car[0]-t.x,v.pt.car[1]-t.z)/9+25;say(['Don Chuy: ¡Písele, joven! Pero sin espantar las guitarras.'])},at:v=>[...v.pt.car,7],
  tick(v,dt){v.tm-=dt;if(v.tm<0){missionFail('Llegaron tarde. La novia ya se había ido… a la tienda.');return false}return!!P.car&&near(...v.pt.car,8)&&vSpeed(P.car)<5}},
 TK(['Don Chuy: ♪ Despierta, mi bien, despierta, mira que ya amaneció… ♪','Don Chuy: Bueno, no amaneció, pero ella abrió la ventana. ¡Ya la hicimos! Tome, joven.'])]},
{id:'tamales',who:'Doña Lupe',T:LUPET,at:[-1350,992.5],req:1,t:'GUERRA DE TAMALES',pay:550,news:'Unos vivales que cobraban piso en el mercado salieron corriendo. Doña Lupe vendió el doble.',steps:[
 TK(['Doña Lupe: Ay, mijo, unos vivales me quieren cobrar "derecho de piso" por mi puesto de tamales.','Doña Lupe: Son cuatro y andan aquí atrasito. Sácamelos a golpes, sin balazos, que me espantas a la clientela.']),
 {obj:v=>`Saca a los <b>vivales</b> a golpes (${killN(v)}/4)`,on(v){v.g=[0,1,2,3].map(k=>{const p=mPed(k%2?GANGT2:GANGT,-1350+(k-1.5)*5,1010+(k%2)*3,{hp:55,state:'fight',h:PI});p.wep=null;return p});say(['Vivales: ¿Y tú quién eres? ¡Órale, sobres!'])},tick:v=>v.g.every(p=>p.dead),arrowPeds:v=>v.g},
 TK(['Doña Lupe: ¡Así se hace! Llévate unos tamalitos de rajas… y esto, para la gasolina.'])]},
{id:'limo',who:'Leonel del Mar',T:LEOT,at:[-1450,-1107.5],req:2,t:'LA LIMUSINA',pay:1200,news:'Leonel del Mar recuperó su limusina. Dice que su traje blanco está a salvo.',steps:[
 TK(['Leonel del Mar: ¿Tú eres Dani? Soy Leonel del Mar. Sí, el de "Ahora Que Te Vas", en El Sol 97.1.','Leonel: Unos Polillas se llevaron mi limusina con mi vestuario adentro. ¡Mi traje blanco!','Leonel: Ciérrale el paso, saca al chofer y tráemela sin rayones.']),
 {obj:'Encuentra la <b>limusina</b>',on(v){v.L=mTraffic('imperial',150,300,{hp:1300,tv:12})},tick(v){if(!v.L){v.L=mTraffic('imperial',150,300,{hp:1300,tv:12});return false}return dP(v.L.x,v.L.z)<30},arrow:v=>v.L},
 {obj:'Ciérrale el paso y <b>roba la limusina</b>',on(){say(['Polilla: ¡Es el de la grúa! ¡Písale!'])},tick:v=>P.car===v.L,arrow:v=>P.car!==v.L&&v.L},
 {obj:'Lleva la limusina al <b>estadio</b>',at:[-1450,-1103,8],tick:v=>P.car===v.L&&near(-1450,-1103,9)&&vSpeed(P.car)<6,arrow:v=>P.car!==v.L&&v.L},
 {on(){if(!S.x.outfits.includes(1)){S.x.outfits.push(1);toast('<b>Traje blanco de cantante</b>: ya es tuyo. Póntelo en La Pasarela.','Ropa')}},tick:()=>true},
 TK(['Leonel: ¡Mi traje! Te debo una. Quédate con el de repuesto, a ti también se te ve bien.','Leonel: Pronto canto aquí en el estadio. Te voy a necesitar.'])],
 fail:v=>v.L&&v.L.burnt?'La limusina quedó hecha cenizas. Y el traje blanco también.':null,end(v){if(v.L)v.L.mission=null}},
{id:'vuelta',who:'Coach Ramírez',T:COACHT,at:[-1415,-1107.5],req:1,t:'VUELTA AL ESTADIO',pay:650,news:'Alguien le dio dos vueltas al estadio en tiempo récord. El coach ya lo quiere fichar.',steps:[
 TK(['Coach Ramírez: Oye, tú. Mis jugadores dicen que nadie le da dos vueltas al estadio en menos de un minuto y medio.','Coach: Demuéstrales que sí se puede. En coche, eh, no a pie.']),
 {obj:'Consigue un <b>coche</b>',tick:()=>!!P.car},
 {obj:v=>`Vuelta <b>${Math.min(2,1+(v.i>>2))}/2</b> · punto ${v.i%4+1}/4 · <b>${cdown(v)} s</b>`,on(v){v.cp=[[-1400,-1100],[-1400,-1300],[-1600,-1300],[-1600,-1100]];v.i=0;v.tm=90;sfx('chime')},at:v=>[...v.cp[v.i%4],8],
  tick(v,dt){v.tm-=dt;if(v.tm<0){missionFail('Muy lento. El coach se fue a dormir… bueno, a intentarlo.');return false}const c=v.cp[v.i%4];if(P.car&&near(c[0],c[1],10)){v.i++;sfx('chime');if(v.i>=8)return true}return false}},
 TK(['Coach Ramírez: ¡Récord! Ahora sí me creen los muchachos. Toma, de la cooperacha del equipo.'])]},
{id:'tesoro',who:'Profa. Anaya',T:PROFT,at:[6400,6458],req:3,t:'EL DISCO DEL SOL',pay:2000,news:'Recuperan una pieza arqueológica en Los Soles. Los saqueadores no vieron venir a nadie.',steps:[
 TK(['Profa. Anaya: ¡Por fin alguien despierto! Soy arqueóloga. Unos saqueadores se metieron a la zona.','Profa. Anaya: Se quieren llevar el Disco del Sol. Dicen que por eso no amanece… yo no creo en eso. Pero tampoco quiero que lo vendan.','Profa. Anaya: Están junto a la pirámide chica, al oriente. Cuidado: van armados.']),
 {obj:v=>`Elimina a los <b>saqueadores</b> (${killN(v)}/5)`,on(v){const bx=6550,bz=6330;v.g=[0,1,2,3,4].map(k=>mPed(k%2?GANGT2:GANGT,bx+(k-2)*5,bz+(k%2)*4,{wep:k===2?'shotgun':'pistol',hp:110}))},
  tick(v){if(dP(6550,6330)<70||v.g.some(p=>p.dead||p.flash>0))v.g.forEach(p=>{if(p.state==='idle')p.state='fight'});return v.g.every(p=>p.dead)},arrowPeds:v=>v.g},
 {obj:'Toma el <b>Disco del Sol</b>',on(v){const q=v.g[2];v.k=dropPickup(q.x,q.z,'key');v.k.onPick=()=>{v.got=1;toast('Disco del Sol recuperado')}},tick:v=>v.got,arrow:v=>!v.got&&{x:v.k.x,y:v.k.y-.6,z:v.k.z}},
 GO(6400,6458,3.5,'Regrésale el disco a la <b>Profa. Anaya</b>'),
 TK(['Profa. Anaya: Está intacto. Mira los grabados: es un sol saliendo… y marca las 3:15.','Profa. Anaya: Qué raro. Bueno, toma: la universidad paga poco, pero paga.'])]},
{id:'ensueno',who:'Don Beto',T:BETOT,at:[668,192.5],req:2,t:'AUTO DE ENSUEÑO',pay:1500,news:'Entregan un Vellucci Fulmine en el Motel Luna sin un solo rayón. Don Beto no lo puede creer.',steps:[
 TK(['Don Beto: ¡Pásele, pásele! Soy Don Beto, de Autos del Sol.','Don Beto: Un cliente del Motel Luna compró un Vellucci Fulmine. Hay que llevárselo.','Don Beto: Tienes minuto y medio y no le hagas ni un rayón. Si lo chocas feo, se cancela.']),
 {obj:'Sube al <b>Vellucci Fulmine</b>',on(v){v.c=mVeh('fulmine',650,197,-PI/2,{col:0xd80c0c})},tick:v=>P.car===v.c,arrow:v=>P.car!==v.c&&v.c},
 {obj:v=>`Lleva el Fulmine al <b>Motel Luna</b> · <b>${cdown(v)} s</b> · daño ${Math.round(Math.max(0,1000-v.c.hp)/3)}%`,on(v){v.tm=100},at:[-650,-503,8],
  tick(v,dt){v.tm-=dt;if(v.tm<0){missionFail('Se acabó el tiempo. El cliente canceló.');return false}if(v.c.hp<700){missionFail('Le hiciste más que un rayón. El cliente canceló.');return false}return P.car===v.c&&near(-650,-503,9)&&vSpeed(P.car)<6},arrow:v=>P.car!==v.c&&v.c},
 {on(v){fadeTo(()=>{if(P.car===v.c)exitCar(true);removeVeh(v.c)})},tick:()=>true},
 TK(['Cliente: Uf, qué belleza. Tenga, joven, su propina.','Don Beto (cel): ¡Así se hace! Cuando quieras uno, la agencia está a tus órdenes.'])],
 fail:v=>v.c&&v.c.burnt?'El Fulmine quedó hecho chatarra. Don Beto lloró.':null},
{id:'mudanza',who:'Tío Memo',T:MEMOT,at:[-532,292.5],req:1,t:'LA MUDANZA',pay:900,news:'Un camión de mudanza cruzó media ciudad a vuelta de rueda. La vajilla llegó completa.',steps:[
 TK(['Tío Memo: Sobrino, me corrieron del depa de arriba. Ayúdame con la mudanza.','Tío Memo: Ahí está el camión. Llévalo al taller de Marta, que me guarde las cosas.','Tío Memo: Despacito, que va la vajilla de tu abuela.']),
 {obj:'Sube al <b>camión de mudanza</b>',on(v){v.c=mVeh('carguero',-560,297,-PI/2,{col:0xe8e8e8})},tick:v=>P.car===v.c,arrow:v=>P.car!==v.c&&v.c},
 {obj:v=>`Lleva el camión al <b>taller</b> · vajilla <b>${Math.max(0,Math.round((v.c.hp-500)/5))}%</b>`,at:[...LOC.tallerR,9],
  tick(v){if(v.c.hp<500){missionFail('Se rompió toda la vajilla de la abuela.');return false}return P.car===v.c&&near(...LOC.tallerR,10)&&vSpeed(P.car)<5},arrow:v=>P.car!==v.c&&v.c},
 TK(['Marta: ¿Y esto? ¿Tu tío otra vez? Ándale, déjalo ahí.','Tío Memo (cel): ¡Llegó entera! Bueno, casi. Gracias, sobrino.'])],
 fail:v=>v.c&&v.c.burnt?'El camión de la mudanza se quemó con todo.':null,end(v){if(v.c)v.c.mission=null}},
{id:'medicinas',who:'Dra. Reyes',T:REYEST,at:[-825,692.5],req:3,t:'MEDICINAS',pay:1100,news:'Recuperan la camioneta del hospital. Bueno, lo que quedó de ella.',steps:[
 TK(['Dra. Reyes: Los Polillas se robaron la camioneta con las medicinas del hospital.','Dra. Reyes: Las quieren revender en el tianguis. No dejes que lleguen. Detén esa camioneta como sea.']),
 {obj:'Detén la <b>camioneta robada</b>',on(v){v.c=mTraffic('tlacuache',150,280,{hp:1500,tv:16});v.sh=2},tick(v,dt){const V=v.c;if(!V){v.c=mTraffic('tlacuache',150,280,{hp:1500,tv:16});return false}
   if(!V.burnt&&V.hp<1500&&V.ai)V.ai.tv=21;v.sh-=dt;if(!V.burnt&&V.hp>0&&v.sh<0&&dP(V.x,V.z)<40){v.sh=1.6+Math.random();npcShoot({x:V.x,y:V.y+.6,z:V.z,h:Math.atan2(P.x-V.x,P.z-V.z),wep:'pistol'},P.car||P)}
   if(dP(V.x,V.z)>700){missionFail('La camioneta se escapó.');return false}return V.burnt||V.hp<=0},arrow:v=>v.c&&!v.c.burnt&&{x:v.c.x,y:v.c.y+1.6,z:v.c.z}},
 TK(['Dra. Reyes (cel): Se perdieron las medicinas, pero no las van a vender. Gracias, Dani. Si te lastimas, aquí te curamos.'])],
 end(v){if(v.c)v.c.mission=null}},
{id:'pan',who:'Toño el panadero',T:TONOT,at:[150,-207.5],req:1,t:'PAN CALIENTITO',pay:650,news:'Pan caliente a domicilio a las tres de la mañana. Los vecinos piden que se repita.',steps:[
 TK(['Toño: ¡Se me hizo tarde con el pan! Bueno, siempre se me hace tarde.','Toño: Reparte estas cinco bolsas en coche. Rápido, que el pan frío no lo quiere nadie.']),
 {obj:'Consigue un <b>coche</b>',tick:()=>!!P.car},
 {obj:v=>`Entrega el pan (<b>${v.n}/5</b>) · <b>${cdown(v)} s</b>`,on(v){v.n=0;v.tm=160;const t=P.car||P;v.pt=streetPoint(t.x,t.z,150,380)},at:v=>[...v.pt.car,7],
  tick(v,dt){v.tm-=dt;if(v.tm<0){missionFail('El pan se enfrió. Nadie lo quiso.');return false}if(P.car&&near(...v.pt.car,8)&&vSpeed(P.car)<6){v.n++;sfx('cash');if(v.n>=5)return true;v.pt=streetPoint(P.car.x,P.car.z,150,380)}return false}},
 TK(['Toño (cel): ¡Todos contentos! Te guardé una concha. Y tu paga, claro.'])]},
{id:'concierto',who:'Leonel del Mar',T:LEOT,at:[-1450,-1107.5],req:5,after:'limo',t:'EL CONCIERTO',pay:2500,news:'Leonel del Mar dio el concierto más desvelado de la historia. Hubo quien lloró en "Ahora Que Te Vas".',steps:[
 TK(['Leonel del Mar: ¡Dani! Hoy canto en el estadio, pero La Polilla no quiere que nadie se divierta.','Leonel: Mandó a su gente a reventar el concierto. Están rodeando el estadio.','Leonel: Sácalos y te dedico una canción. En serio.']),
 {obj:v=>`Protege el concierto (<b>${killN(v)}/8</b>)`,on(v){v.g=[];for(let k=0;k<8;k++){const a=k/8*TAU;v.g.push(mPed(k%2?GANGT2:GANGT,-1450+Math.cos(a)*48,-1150+Math.sin(a)*44,{wep:k%3?'pistol':'smg',hp:120,state:'fight'}))}say(['Polilla: ¡Que se calle el cantante!'])},tick:v=>v.g.every(p=>p.dead),arrowPeds:v=>v.g},
 TK(['Leonel: ¡Gracias, Ciudad Tecolote! Esta va dedicada a Dani, el de la grúa…','Leonel: ♪ Ahora que te vas, la noche se queda conmigo… ♪','El Sol 97.1: Y así terminó el concierto más desvelado de la historia.'])]},
/* ---------- encargos del aeropuerto ---------- */
{id:'ratero',who:'Doña Chela',T:CHELAT,at:[50,30],req:0,day:true,t:'RATERO EN EL TIANGUIS',pay:600,news:'Atrapan a un ratero en el tianguis del Zócalo. Los marchantes le aplaudieron al que lo agarró.',steps:[
 TK(['Doña Chela: ¡Ay, joven! ¡Un ratero se llevó la caja de todo el tianguis!','Doña Chela: Va corriendo por allá. ¡Alcáncelo, ándele!']),
 {obj:'Alcanza al <b>ratero</b>',on(v){v.r=mPed(GANGT,75,35,{kind:'civ',state:'flee',hp:60});v.r.fx=P.x;v.r.fz=P.z;v.r.t=99},
  tick(v){const r=v.r;if(!r.dead){r.state='flee';r.fx=P.x;r.fz=P.z;r.t=99;if(dP(r.x,r.z)<2.4){r.state='idle';r.spd=0;toast('¡Lo agarraste! Soltó la caja','Tianguis');return true}}return r.dead},arrowPeds:v=>v.r.dead?[]:[v.r]},
 {obj:'Recoge la <b>caja</b>',on(v){const r=v.r;v.k=dropPickup(r.x+1,r.z,'key');v.k.onPick=()=>{v.got=1;toast('Caja del tianguis')}},tick:v=>v.got,arrow:v=>!v.got&&{x:v.k.x,y:v.k.y-.6,z:v.k.z}},
 GO(50,30,4,'Regrésale la caja a <b>Doña Chela</b>'),
 TK(['Doña Chela: ¡Bendito sea! Ya los marchantes le iban a hacer una colecta.','Doña Chela: Tenga, y pásele por un elote cuando quiera.'])]},
{id:'despegue',who:'Capitana Ruiz',T:PILOTT,at:[2960,-105],req:1,t:'PRIMER VUELO',pay:1500,news:'Una avioneta pasó rozando las torres del aeropuerto. La capitana Ruiz dice que fue "a propósito".',steps:[
 TK(['Capitana Ruiz: ¿Tú eres el que maneja todo lo que tiene motor? Soy piloto de Aero Tecolote.','Capitana Ruiz: Te enseño a volar. Ve a los hangares, súbete a una avioneta Gavilán y pasa por los cuatro haces.',isTouch?'Capitana Ruiz: Palanca arriba para acelerar y subir; abajo para bajar. Cerca del suelo la avioneta se endereza sola.':'Capitana Ruiz: W acelera y sube, S frena y baja, A y D giran. Cerca del suelo la avioneta se endereza sola.']),
 {obj:'Súbete a una <b>avioneta Gavilán</b>',tick:()=>P.car&&P.car.type==='gavilan',arrow:()=>nearType(['gavilan'])},
 {obj:v=>`Despega y pasa por los haces (<b>${v.i}/4</b>)`,on(v){v.cp=[[3900,-410],[4300,-1300],[3000,-1700],[2700,-900]];v.i=0},at:v=>[...v.cp[v.i],18],
  tick(v){if(!P.car||P.car.type!=='gavilan')return false;const c=v.cp[v.i];if(P.car.fly&&near(c[0],c[1],45)){v.i++;sfx('chime');if(v.i>=4)return true}return false}},
 {obj:'Aterriza en la <b>pista 2</b> y frena',at:[3000,-540,30],tick:()=>P.car&&!P.car.fly&&Math.abs(P.car.z+540)<35&&P.car.x>2550&&P.car.x<3500&&vSpeed(P.car)<4},
 TK(['Capitana Ruiz (radio): ¡Aterrizaje de libro! Bueno, de libro chueco. Bienvenido al aire.'])]},
{id:'patron',who:'Don Dinero',T:DINEROT,at:[3240,-690],req:2,after:'despegue',t:'EL JET DEL PATRÓN',pay:4000,news:'Un jet dorado sobrevoló el Zócalo y el estadio a las tres de la mañana. Un millonario lo llamó "paseo de rutina".',steps:[
 TK(['Don Dinero: Joven, tengo un jet dorado y nadie que lo maneje. Mi piloto se quedó dormido. El único en toda la ciudad.','Don Dinero: Quiero ver mi ciudad desde arriba: el Zócalo y el estadio. Luego me regresas aquí, al aeropuerto.']),
 {obj:'Súbete al <b>Dorado X</b>',tick:()=>P.car&&P.car.type==='dorado',arrow:()=>nearType(['dorado'])},
 {obj:'Vuela sobre el <b>Zócalo</b>',at:[50,50,25],tick:()=>P.car&&P.car.type==='dorado'&&P.car.fly&&near(50,50,90)},
 {obj:'Vuela sobre el <b>estadio</b>',at:[-1450,-1150,25],tick:()=>P.car&&P.car.type==='dorado'&&P.car.fly&&near(-1450,-1150,110)},
 {obj:'Regresa y <b>aterriza</b> en el aeropuerto',at:[3000,-410,30],tick:()=>P.car&&P.car.type==='dorado'&&!P.car.fly&&placeAt(P.car.x,P.car.z)?.id==='aicm'&&vSpeed(P.car)<4},
 TK(['Don Dinero: ¡Magnífico! Desde arriba la ciudad parece un pastel con velitas.','Don Dinero: Tome, para sus chicles. Bueno, para muchos chicles.'])]},
{id:'noticias',who:'Paty Noticias',T:PATYT,at:[2620,-620],req:1,t:'NOTICIAS DESDE EL AIRE',pay:1800,news:'Paty Noticias transmitió en vivo desde un helicóptero. "Ciudad Tecolote nunca duerme", dijo al aire.',steps:[
 TK(['Paty Noticias: ¡Hola, hola! Paty Noticias, Canal 3. Necesito tomas aéreas y mi piloto renunció.','Paty: Toma un helicóptero, vuela sobre tres lugares y quédate quieto arriba unos segundos para la toma.']),
 {obj:'Súbete a un <b>helicóptero</b>',tick:()=>P.car&&CARS[P.car.type].air==='heli',arrow:()=>nearType(['colibri','condorh'])},
 {obj:v=>`Toma aérea <b>${v.i+1}/3</b>: quédate arriba del haz${v.h>0?` · <b>${Math.ceil(3-v.h)} s</b>`:''}`,on(v){v.cp=[[1050,892.5],[-1450,-1150],[1350,-850]];v.i=0;v.h=0},at:v=>[...v.cp[v.i],12],
  tick(v,dt){const c=v.cp[v.i];if(P.car&&CARS[P.car.type].air==='heli'&&P.car.fly&&near(c[0],c[1],35)){v.h+=dt;if(v.h>=3){v.h=0;v.i++;sfx('chime');if(v.i>=3)return true}}else v.h=0;return false}},
 {obj:'Regresa el helicóptero al <b>helipuerto</b>',at:[2680,-650,10],tick:()=>P.car&&!P.car.fly&&near(2680,-650,45)},
 TK(['Paty Noticias: ¡Quedó precioso! Mañana sales en la tele. Bueno, hoy. Siempre es hoy.'])]},
{id:'maletas',who:'Don Chava',T:CHAVAT,at:[2720,-195],req:1,t:'MALETAS PERDIDAS',pay:700,news:'Por primera vez en la historia, ninguna maleta se perdió en el aeropuerto. Don Chava no lo puede creer.',steps:[
 TK(['Don Chava: ¡Joven! Se me revolvieron las maletas de cinco vuelos. Agarre un tractor de maletas.','Don Chava: Lleve una a cada puerta antes de que despeguen. ¡Ándele, que se van!']),
 {obj:'Súbete a un <b>tractor de maletas</b>',tick:()=>P.car&&P.car.type==='tug',arrow:()=>nearType(['tug'])},
 {obj:v=>`Entrega en la puerta <b>${v.i+1}/5</b> · <b>${cdown(v)} s</b>`,on(v){v.cp=[3,0,4,1,2].map(k=>[AZ.gates[k],AZ.termB-30]);v.i=0;v.tm=100},at:v=>[...v.cp[v.i],5],
  tick(v,dt){v.tm-=dt;if(v.tm<0){missionFail('Los aviones se fueron sin maletas. Otra vez.');return false}const c=v.cp[v.i];if(P.car&&near(c[0],c[1],9)){v.i++;sfx('cash');if(v.i>=5)return true}return false}},
 TK(['Don Chava: ¡Cinco de cinco! Esto no pasa ni en el aeropuerto de la capital. Tome, joven.'])]},
{id:'carga',who:'Comandante Solís',T:SOLIST,at:[3140,-105],req:2,t:'CARGA SOSPECHOSA',pay:2200,news:'Decomisan carga de La Polilla en los hangares del aeropuerto. Nadie sabe quién ayudó.',steps:[
 TK(['Comandante Solís: Soy de seguridad del aeropuerto. La Polilla esconde algo en los hangares de carga.','Solís: Son varios y están armados. Sácalos y tráeme la llave del contenedor.']),
 {obj:v=>`Elimina a los de <b>La Polilla</b> en los hangares (${killN(v)}/5)`,on(v){const bx=2700,bz=-825;v.g=[0,1,2,3,4].map(k=>mPed(k%2?GANGT2:GANGT,bx+(k-2)*7,bz+(k%2)*5,{wep:k===2?'smg':'pistol',hp:110}))},
  tick(v){if(dP(2700,-825)<80||v.g.some(p=>p.dead||p.flash>0))v.g.forEach(p=>{if(p.state==='idle')p.state='fight'});return v.g.every(p=>p.dead)},arrowPeds:v=>v.g},
 {obj:'Toma la <b>llave</b>',on(v){const q=v.g[2];v.k=dropPickup(q.x,q.z,'key');v.k.onPick=()=>{v.got=1;toast('Llave del contenedor')}},tick:v=>v.got,arrow:v=>!v.got&&{x:v.k.x,y:v.k.y-.6,z:v.k.z}},
 GO(3140,-105,4,'Lleva la llave al <b>Comandante Solís</b> (terminal)'),
 TK(['Solís: Ahí venía todo lo que La Polilla se roba en la ciudad. Buen trabajo. Esto no lo vio nadie, ¿eh?'])]},
{id:'taxiaereo',who:'Profa. Anaya',T:PROFT,at:[2700,-620],req:3,after:'tesoro',t:'TAXI AÉREO',pay:2500,news:'Un helicóptero aterrizó junto a la pirámide del Sol. La arqueóloga a bordo dijo que "era urgente".',steps:[
 TK(['Profa. Anaya: ¡Otra vez tú! Necesito llegar a Los Soles ya: dicen que el disco está brillando.','Profa. Anaya: En coche es lejísimos. ¿Sabes manejar helicóptero? Claro que sí.']),
 {obj:'Súbete a un <b>helicóptero</b>',tick:()=>P.car&&CARS[P.car.type].air==='heli',arrow:()=>nearType(['colibri','condorh'])},
 {obj:'Aterriza junto a <b>Los Soles</b>',at:[6400,6470,12],tick:()=>P.car&&!P.car.fly&&near(6400,6470,70)},
 TK(['Profa. Anaya: El disco… ya no brilla. Pero marca las 3:16. ¿Viste? ¡Se movió un minuto!','Profa. Anaya: Toma. Y no le digas a nadie, que me van a decir loca.'])]}
];
SIDE.forEach(d=>d.side=true);
const sideAvail=d=>!S.x.side.includes(d.id)&&S.m>=d.req&&(!d.after||S.x.side.includes(d.after))&&(!d.day||isDay());
const SGIV={};
function sideGive(){if(S.mode!=='play'||P.dead||JOB)return;const t=P.car||P;
 for(const d of SIDE){const av=sideAvail(d);
  if(av&&!S.x.told.includes(d.id)){S.x.told.push(d.id);msg(d.who,`Oye, te ando buscando. Búscame (haz morado en el mapa): "${d.t}".`,!!MS)}
  let g=SGIV[d.id];if(g&&(PEDS.indexOf(g)<0||g.dead&&g.deadT>20)){if(PEDS.indexOf(g)>=0&&g.dead){const k=PEDS.indexOf(g);PEDS.splice(k,1)}g=SGIV[d.id]=null}
  const close=dist2(t.x,t.z,d.at[0],d.at[1])<130*130;
  if(av&&close&&!g&&!MS){g=SGIV[d.id]=newPed(d.T,d.at[0],d.at[1],{kind:'civ',state:'idle',talk:1});g.mission={giver:1};g.h=0}
  if(g&&(!av||!close)&&!(MS&&MS.d===d)){const k=PEDS.indexOf(g);if(k>=0)PEDS.splice(k,1);SGIV[d.id]=null}
  if(av&&!MS&&P.wanted===0&&near(d.at[0],d.at[1]+(P.car?4.5:0),P.car?7:2.6)&&(!P.car||vSpeed(P.car)<5)){startMission(d);return}}}
function sidePass(){const d=MS.d;if(d.news)news(d.news);cleanupMission(true);P.money+=d.pay;if(!S.x.side.includes(d.id))S.x.side.push(d.id);big(`ENCARGO CUMPLIDO<small>+$${d.pay}</small>`,false,3.4);sfx('win');saveGame();
 const left=SIDE.filter(q=>!S.x.side.includes(q.id)).length;setTimeout(()=>{if(!MS)toast(left?`Encargos de personajes: <b>${SIDE.length-left}/${SIDE.length}</b>`:'¡Hiciste <b>todos</b> los encargos de personajes!','Encargos')},3600);if(!left)P.money+=3000}
const MOFF=()=>!!(S.x&&S.x.misOff);
function sideBeams(put){if(MS||MOFF())return;for(const d of SIDE)if(sideAvail(d))put(d.at[0],d.at[1],3,BM.v)}
function sideBlips(blip){if(MS||MOFF())return;for(const d of SIDE)if(sideAvail(d))blip(d.at[0],d.at[1],'#c080ff',d.who[0])}
function sideDots(dot){if(MOFF())return;for(const d of SIDE)if(sideAvail(d))dot(d.at[0],d.at[1],'#c080ff',6,d.who[0])}
BM.v=beamM(0xb070ff);


/* ---------------- TIENDITAS: entrar a la farmacia, los tacos, la tlapalería… ---------------- */
const SHOPY=-300;const SHOP={on:false,s:null,g:null,clerk:null,t:0};
const SKIND=si=>si===2?'farm':si===0||si===12?'tienda':si===3||si===9||si===11||si===13?'comida':si===1?'tortilla':si===4||si===7||si===10?'ferre':si===5?'papel':si===6?'estetica':'lava';
function heal(n,why){P.hp=Math.min(100,P.hp+n);toast(`${why} <b>+${n} salud</b>`,'Tienda');sfx('pick')}
function nearTape(){let b=null,bd=1e18;TAPES.forEach(([x,z],k)=>{if(S.tapes.has(k))return;const d=dP(x,z);if(d<bd){bd=d;b=[x,z]}});return b}
function shopItems(si){const k=SKIND(si),N=MXS[si];const it=[];
 if(k==='farm')it.push({l:'Curitas y alcohol',p:40,fn:()=>heal(30,'Te curaste los raspones.'),close:false},{l:'Suero y vitaminas (salud al máximo)',p:120,fn:()=>{P.hp=100;toast('Como nuevo. <b>Salud al máximo</b>','Farmacia');sfx('pick')},close:false},{l:'Pastillas para el desvelo',p:15,fn:()=>{heal(5,'"Son de menta, joven." Igual te sientes mejor.')},close:false});
 if(k==='tienda')it.push({l:'Refresco y pastelito',p:25,fn:()=>heal(20,'Azúcar pura.'),close:false},{l:'Café de olla',p:10,fn:()=>heal(8,'Calientito.'),close:false},{l:'Billete de lotería',p:20,fn:()=>{if(Math.random()<.1){P.money+=500;sfx('win');toast('¡Te sacaste la lotería! <b>+$500</b>','Lotería')}else toast('Nada. "Mañana sí, joven."','Lotería')},close:false});
 if(k==='comida'){const o={3:'Orden de tacos al pastor',9:'Medio pollo con tortillas',11:'Comida corrida (sopa, guisado y agua)',13:'Plato de birria con consomé'}[si];it.push({l:o,p:45,fn:()=>heal(45,'¡Qué rico!'),close:false},{l:'Agua de horchata',p:10,fn:()=>heal(8,'Fresquecita.'),close:false})}
 if(k==='tortilla')it.push({l:'Kilo de tortillas calientitas',p:22,fn:()=>heal(15,'Una con sal, en el camino.'),close:false});
 if(k==='ferre'){const V=GAR.V&&!GAR.V.burnt?GAR.V:null;it.push({l:V?`Refacciones: arreglar tu ${CARS[V.type].n}`:'Refacciones (no tienes coche guardado)',p:V?150:null,off:!V,fn:()=>{V.hp=1000;V.fire=0;toast(`Tu <b>${CARS[V.type].n}</b> quedó como nuevo`,'Refacciones');sfx('chime')},close:false},{l:'Chaleco de trabajo reforzado',p:180,fn:()=>{P.ar=Math.max(P.ar,60);toast('Chaleco puesto','Tienda');sfx('pick')},close:false})}
 if(k==='papel'){const t=nearTape();it.push({l:t?'Guía de calles: marca la cinta más cercana':'Guía de calles (ya tienes todas las cintas)',p:t?300:null,off:!t,fn:()=>{S.wp=nearTape();toast('Te marqué en el mapa dónde hay una cinta.','Papelería');sfx('blip')}})}
 if(k==='estetica')it.push({l:'Corte y peinado',p:60,fn:()=>heal(10,'Quedaste guapísimo.'),close:false});
 if(k==='lava')it.push({l:'Lavar tu ropa (huele a limpio)',p:30,fn:()=>heal(6,'Ropa limpia, alma limpia.'),close:false});
 it.push({l:'Salir a la calle',fn(){}});return it}
const SHELLO={farm:['¿Qué le damos, joven?','Para el dolor tenemos de todo.'],tienda:['¿Qué va a llevar, güero?','Ya mero cierro, ¿eh?'],comida:['¿Cuántos le sirvo?','Pásele, pásele.'],tortilla:['Ya se están acabando.','¿Cuántos kilos?'],ferre:['¿Qué se le descompuso?','Tenemos de todo para su nave.'],papel:['¿Busca algo en especial?','Aquí vendemos mapas.'],estetica:['¿Corte o nada más el fleco?','Siéntese, mi amor.'],lava:['¿Es todo lo de hoy?','Se lo dejamos como nuevo.']};
function shopRoom(si){const k=SKIND(si),B=MB(),N0=[0,0],c=h=>hex(h);const g=new THREE.Group();
 const wall={farm:0xe8f0ec,tienda:0xf2d060,comida:0xe0804a,tortilla:0xf0e0a0,ferre:0x5a7aa8,papel:0xf0f0f8,estetica:0xf0a0c8,lava:0x80d8d0}[k],stripe={farm:0x2a9a5a,tienda:0xc01818,comida:0x2a7a3a,tortilla:0x2a8a3a,ferre:0xe8803a,papel:0x1a5ab8,estetica:0x8a2a8a,lava:0x1a5ab8}[k];
 const W=8,D=7,H=3.2;
 for(let x=0;x<8;x++)for(let z=0;z<7;z++)mbox(B,-W/2+.5+x,-.05,-D/2+.5+z,1,.1,1,(x+z)%2?c(0xe8e0d0):c(k==='comida'?0xa83a2a:0x3a4a6a),N0);
 mbox(B,0,H/2,-D/2-.05,W,H,.1,c(wall),N0);mbox(B,-W/2-.05,H/2,0,.1,H,D,c(wall),N0);mbox(B,W/2+.05,H/2,0,.1,H,D,c(wall),N0);mbox(B,0,H/2,D/2+.05,W,H,.1,c(wall),N0);mbox(B,0,H+.05,0,W,.1,D,c(0xf4f4f0),N0);
 for(const s of[-1,1])mbox(B,s*(W/2-.02),.5,0,.06,1,D,c(stripe),N0);mbox(B,0,.5,-D/2+.02,W,1,.06,c(stripe),N0);
 for(const x of[-2,2])mbox(B,x,H-.04,-.5,.25,.06,3,[1.4,1.4,1.3],N0);/* lámparas de tubo */
 const prodC=[0xc01818,0xf2c22c,0x2a7aff,0x30c870,0xffffff,0xe8803a,0xd8407a,0x8a3a1a];
 const shelf=(x,z,w,rot,colsF)=>{for(let lv=0;lv<4;lv++){const y=.4+lv*.6;if(rot)mbox(B,x,y,z,.45,.05,w,c(0x8a8a90),N0);else mbox(B,x,y,z,w,.05,.45,c(0x8a8a90),N0);
   for(let a=-w/2+.15;a<w/2-.1;a+=.22+Math.random()*.1){const hh=.18+Math.random()*.28,col=c(colsF());if(rot)mbox(B,x,y+.03+hh/2,z+a,.3,hh,.16,col,N0);else mbox(B,x+a,y+.03+hh/2,z,.16,hh,.3,col,N0)}}};
 const pick=a=>()=>a[Math.random()*a.length|0];
 const pc={farm:pick([0xffffff,0x2a7aff,0xe8f0ff,0x30c870,0xf2c22c]),tienda:pick(prodC),comida:pick([0xd8d0c0,0xc01818,0x30c870]),tortilla:pick([0xf0e0a0]),ferre:pick([0x8a8a90,0xc01818,0xf2c22c,0x3a3a3a,0xe8803a]),papel:pick([0xffffff,0xff4aa0,0x2a7aff,0xf2c22c,0x30c870]),estetica:pick([0xd8407a,0xffffff,0x8a2a8a,0xf2c22c]),lava:pick([0xffffff,0x2a7aff,0x80d8d0])}[k];
 /* fondo: anaqueles detrás del mostrador */
 if(k!=='lava'&&k!=='estetica'){shelf(-2.3,-D/2+.3,3,0,pc);shelf(2.3,-D/2+.3,3,0,pc)}
 if(k!=='comida'&&k!=='estetica'){shelf(-W/2+.3,.8,3.6,1,pc);shelf(W/2-.3,.8,3.6,1,pc)}
 /* mostrador */
 const cc=k==='farm'?0xb8e0f0:k==='comida'?0xd8d8d8:0x8a5a3a;mbox(B,0,.5,-1.4,5.2,1,.7,c(cc),N0);mbox(B,0,1.03,-1.4,5.4,.06,.8,c(0xe8e8e8),N0);
 if(k==='farm'){mbox(B,0,2.4,-D/2+.08,.3,1,.06,[.2,1.3,.4],N0);mbox(B,0,2.4,-D/2+.08,1,.3,.06,[.2,1.3,.4],N0);mbox(B,-1.8,1.25,-1.4,.5,.4,.4,c(0xffffff),N0);mbox(B,1.6,1.3,-1.4,.3,.5,.3,c(0x2a7aff),N0)}
 if(k==='tienda'){mbox(B,-W/2+.55,1.1,-2.4,.9,2.2,.9,c(0xe8e8f0),N0);mbox(B,-W/2+1.01,1.2,-2.4,.04,1.6,.75,[.5,.8,1.3],N0);for(let a=0;a<6;a++)mbox(B,-1.5+a*.6,1.95-(a%2)*.15,-1.0,.3,.4,.06,c(prodC[a]),N0);mbox(B,1.7,1.25,-1.4,.6,.4,.4,c(0xc01818),N0)}
 if(k==='comida'){for(let y=0;y<8;y++)mbox(B,-1.2,1.15+y*.1,-1.6,.5-Math.abs(y-4)*.03,.1,.5-Math.abs(y-4)*.03,c(y%2?0xc04a1a:0xe0702a),N0);mbox(B,-1.2,1.1,-1.6,.04,1.2,.04,c(0x8a8a8a),N0);mbox(B,1,1.08,-1.5,1.2,.05,.6,c(0x1a1a1a),N0);
  for(const[x,z]of[[-2.2,1.2],[2,1.4]]){mbox(B,x,.74,z,1,.05,1,c(0xc01818),N0);mbox(B,x,.37,z,.08,.72,.08,c(0xc01818),N0);for(const s of[-1,1])mbox(B,x+s*.75,.22,z,.4,.44,.4,c(0xc01818),N0)}
  for(let q=0;q<17;q++)mbox(B,-3.6+q*.45,H-.35,0,.32,.36,.02,c(prodC[q%7]),N0);mbox(B,0,H-.18,0,W,.01,.01,c(0x333333),N0);mbox(B,0,2.1,-D/2+.08,2.2,.8,.04,c(0x1a1a1a),N0)}
 if(k==='tortilla'){mbox(B,-1.6,.9,-2.4,2,1.8,1,c(0x8a8a90),N0);mbox(B,-1.6,1.15,-1.8,2,.08,.5,c(0x3a3a3a),N0);for(let y=0;y<10;y++)mbox(B,1.3,1.07+y*.02,-1.4,.5,.02,.5,c(y%2?0xf0e0a0:0xe8d090),N0)}
 if(k==='ferre'){for(let a=-1.5;a<=1.5;a+=.6)mbox(B,a,2.3,-D/2+.15,.06,.6,.06,c(0x8a8a90),N0);mbox(B,-2.8,1.6,-D/2+.25,.7,.7,.2,c(0xe8803a),N0)}
 if(k==='papel'){for(let a=0;a<5;a++){const col=c(prodC[a+1]);mbox(B,1.8,2.5-a*.05,1,.12,.6,.12,col,N0)}mbox(B,1.8,2.2,1,.5,.5,.5,c(0xff4aa0),N0);mbox(B,1.8,2.85,1,.02,.6,.02,c(0x333333),N0)}
 if(k==='estetica'){for(const s of[-1,1]){for(let z=-1.5;z<=1.5;z+=1.5){mbox(B,s*(W/2-.06),1.6,z,.04,1,.9,[.7,.85,1.2],N0);mbox(B,s*(W/2-.8),.45,z,.6,.9,.6,c(0x1a1a1a),N0)}}}
 if(k==='lava'){for(let a=-3;a<=3;a+=1){mbox(B,a,.5,-D/2+.45,.85,1,.8,c(0xf0f0f4),N0);mbox(B,a,.6,-D/2+.86,.5,.5,.02,c(0x2a3a5a),N0)}}
 /* altarcito con veladoras */
 mbox(B,W/2-.5,1.9,-D/2+.4,.7,.05,.4,c(0x8a5a3a),N0);for(let a=0;a<3;a++)mbox(B,W/2-.75+a*.25,2.02,-D/2+.4,.08,.18,.08,[1.5,1.1,.4],N0);mbox(B,W/2-.5,2.3,-D/2+.16,.4,.55,.04,c(0x2a5aa8),N0);
 /* calendario y dependiente */
 mbox(B,-W/2+.06,1.9,1.6,.02,.7,.5,c(0xffffff),N0);mbox(B,-W/2+.07,2.12,1.6,.02,.22,.5,c(0xc01818),N0);
 const m=new THREE.Mesh(toGeo(B,'aX',2),mat({def:'#define VCOL',emit:.72}));g.add(m);
 const K=MB(),sk=[.78,.56,.42],sh=c([0xffffff,0x2a7aff,0xc01818,0x2a7a3a,0xf2c22c][si%5]);mbox(K,0,1.25,0,.5,.62,.28,sh,N0);mbox(K,0,1.7,0,.26,.28,.26,sk,N0);mbox(K,0,1.86,-.02,.28,.1,.28,c(0x1a1008),N0);for(const s of[-1,1])mbox(K,s*.31,1.25,0,.12,.55,.14,sh,N0);
 if(k==='comida'||k==='tortilla'||k==='farm')mbox(K,0,1.15,.15,.44,.5,.02,c(k==='farm'?0xffffff:0xf4f4f4),N0);
 const cl=new THREE.Mesh(toGeo(K,'aX',2),mat({def:'#define VCOL',emit:.9}));cl.position.set(.3,0,-2.1);g.add(cl);SHOP.clerk=cl;
 /* letrero con el nombre en la pared */
 const sm=MXSM[si],pl=new THREE.Mesh(new THREE.PlaneGeometry(3,1),new THREE.MeshBasicMaterial({map:sm.uniforms.map.value}));pl.position.set(0,2.75,-D/2+.02);g.add(pl);
 return g}
function enterShop(){const s=SHOP.cand;if(!s)return;if(P.wanted>0){toast('Con la policía atrás no te dejan entrar.','Tienda');return}
 fadeTo(()=>{SHOP.on=true;SHOP.s=s;UI.prompt.hidden=true;UI.lastPrompt='';SHOP.t=0;SHOP.g=shopRoom(s.si);scene.add(SHOP.g);$('#list').classList.add('shopL');sfx('chime');
  const N=MXS[s.si],hi=SHELLO[SKIND(s.si)];openList(`${N[0]} ${N[1]}`,`"${hi[Math.random()*hi.length|0]}" · Dinero: $${P.money}`,shopItems(s.si))})}
function exitShop(){if(!SHOP.on)return;fadeTo(()=>{SHOP.on=false;if(SHOP.g){scene.remove(SHOP.g);SHOP.g.traverse(o=>{if(o.geometry)o.geometry.dispose()})}SHOP.g=null;SHOP.clerk=null;$('#list').classList.remove('shopL');
  const s=SHOP.s;P.x=s.x;P.z=s.z;P.y=groundY(s.x,s.z);P.camYaw=s.ry;if('yaw'in P)P.yaw=s.ry+PI;sfx('door')})}
const _closeList=closeList;closeList=function(){_closeList();if(SHOP.on)exitShop()};$('#listX').onclick=()=>closeList();
const _render=render;render=function(){if(!SHOP.on||!SHOP.g)return _render();const s=SHOP.s;SHOP.t+=.016;
 SHOP.g.position.set(s.x-ORG.x,SHOPY,s.z-ORG.z);if(SHOP.clerk){SHOP.clerk.position.y=Math.sin(SHOP.t*2)*.01;SHOP.clerk.rotation.y=Math.sin(SHOP.t*.7)*.25}
 camera.position.set(s.x-ORG.x+Math.sin(SHOP.t*.3)*.15,SHOPY+1.7,s.z+3-ORG.z);camera.fov=68;camera.updateProjectionMatrix();const wide=innerWidth>innerHeight*1.15;camera.lookAt(s.x-ORG.x+(wide?1.7:0),SHOPY+(wide?1.1:.75),s.z-2-ORG.z);
 const rv=RAIN.L.visible;RAIN.L.visible=false;_render();RAIN.L.visible=rv};
const SHOPB={at:[1e9,1e9],lab:'',ok:()=>!!SHOP.cand&&!MS,fn:enterShop};BUY.push(SHOPB);
function shopTick(){if(P.car){SHOP.cand=null;return}const ci=Math.floor(P.x/CH),cj=Math.floor(P.z/CH);let b=null,bd=3.2*3.2;
 for(let di=-1;di<=1;di++)for(let dj=-1;dj<=1;dj++){const C=CHUNKS.get(ck(ci+di,cj+dj));if(!C||!C.shops)continue;for(const s of C.shops){const d=dist2(s.x,s.z,P.x,P.z);if(d<bd){bd=d;b=s}}}
 SHOP.cand=b;if(b){SHOPB.at=[b.x,b.z];const N=MXS[b.si];SHOPB.lab=`Entrar a ${N[0].charAt(0)+N[0].slice(1).toLowerCase()} ${N[1].split(' ').map(w=>w.length>2?w.charAt(0)+w.slice(1).toLowerCase():w.toLowerCase()).join(' ')}`}else SHOPB.at=[1e9,1e9]}


/* ---------------- LUGARES: lista en el mapa, tocas uno y el GPS te lleva ---------------- */
const LUG=[
 ['Compras',[['Autos del Sol (comprar coches)',()=>LOC.agencia],['La Pasarela (ropa)',()=>LOC.ropa],['Armería El Calibre',()=>LOC.armeria],['Mejoras del coche (Marta)',()=>LOC.mejoras],['Pinta y Listo (pintar y arreglar)',()=>LOC.pinta],['Tu depa',()=>LOC.casa]]],
 ['Comida y tienditas',null],
 ['Servicios',[['Taller de Marta (guardar partida)',()=>LOC.taller],['Hospital',()=>LOC.hospital],['Comisaría',()=>LOC.policia],['Estación de camiones',()=>LOC.estacion],['Motel Luna',()=>LOC.motel],['Mercado',()=>LOC.mercado]]],
 ['Trabajos',[['Carreras callejeras',()=>JOBS[0].at],['Viajes Tecolote (taxi)',()=>JOBS[1].at],['Encargos de Marta',()=>JOBS[2].at],['Carreras aéreas (aeropuerto)',()=>JOBS[3].at],['Reparto de agua (de día)',()=>JOBS[4].at],['Tianguis del Zócalo (de día)',()=>[50,30]]]],
 ['Aeropuerto',[['Aeropuerto Internacional Tecolote (terminal)',()=>[3050,-105]],['Jet y helicóptero junto a la entrada',()=>[2600,-100]],['Aviones de Aero Tecolote',()=>[2880,-260]],['Jets de millonario (Hangares de lujo)',()=>[3200,-700]],['Helicópteros',()=>[2620,-630]],['Avionetas',()=>[2700,-740]]]],
 ['Paseos',[['Estadio',()=>LOC.estadio],['Pirámides Los Soles',()=>LOC.ruinas],['Puerto Ceniza',()=>[24600,0]],['Costa Neón (playa)',()=>[24800,18000]],['Pueblo Pino',()=>[-12000,-12000]],['Villa Sal (desierto)',()=>[-18000,18000]],['Aeródromo Sal',()=>[-24000,24000]],['Antena de Sierra Morada',()=>[-6000,-27000]]]]];
const fmtD=d=>d<1000?Math.round(d/10)*10+' m':(d/1000).toFixed(1)+' km';
function shopsNear(){const best={};for(const C of CHUNKS.values())for(const s of C.shops||[]){const d=dP(s.x,s.z);if(!best[s.si]||d<best[s.si].d)best[s.si]={s,d}}
 return Object.values(best).sort((a,b)=>a.d-b.d).map(({s})=>{const N=MXS[s.si];return[`${N[0]} ${N[1]}`,()=>[s.x,s.z]]})}
function goTo(n,p){S.wp=[p[0],p[1]];mapZoom=Math.hypot(p[0],p[1])<3000?1:0;sfx('blip');toast(`Ruta marcada: <b>${n}</b> · ${fmtD(dP(p[0],p[1]))}`,'GPS');setTimeout(openMap,30)}
function openLugares(){if(S.mode!=='play')return;$('#map').hidden=true;S.ui=null;
 openList('LUGARES','Elige qué buscas; el GPS te marca la ruta',LUG.map(([c,L])=>({l:c,fn:()=>setTimeout(()=>openCat(c,L||shopsNear()),30)})))}
function openCat(c,L){const it=L.map(([n,f])=>{const p=f();return{n,p,d:dP(p[0],p[1])}}).sort((a,b)=>a.d-b.d);
 openList(c.toUpperCase(),it.length?(L===null?'Las más cercanas a ti':'Del más cerca al más lejos'):'No hay ninguna cerca. Acércate a una colonia.',[...it.map(o=>({l:`${o.n} <span style="color:#9fb0ff">· ${fmtD(o.d)}</span>`,fn:()=>goTo(o.n,o.p)})),{l:'← Volver',fn:()=>setTimeout(openLugares,30)}])}
{const b=document.createElement('button');b.className='btn';b.textContent='LUGARES';b.style.marginTop='8px';b.onclick=openLugares;mapRow.insertBefore(b,mapRow.firstChild)}

/* ---------------- MISIONES: prender, apagar y escoger ---------------- */
function openMisiones(){if(S.mode!=='play')return;$('#map').hidden=true;const off=MOFF(),it=[];
 it.push({l:off?'▶ <b>Prender misiones</b>':'⏸ <b>Apagar misiones</b> (solo mundo libre)',fn(){S.x.misOff=!off;if(!off&&MS)cleanupMission(false);sfx('click');toast(off?'Misiones prendidas: busca los haces amarillos y morados.':'Misiones apagadas. Ciudad libre: nadie te va a pedir nada.','Misiones');saveGame();setTimeout(openMisiones,30)}});
 const left=SIDE.filter(d=>!S.x.side.includes(d.id)),av=left.filter(sideAvail);
 if(!off){if(S.m<MIS.length)it.push({l:`★ Historia ${S.m+1}/${MIS.length}: <b>${MIS[S.m].t}</b>`,fn(){const g=MIS[S.m].giver;S.wp=[g[0],g[1]];mapZoom=1;toast('Te marqué la misión en el mapa','Misiones');setTimeout(openMap,30)}});
  for(const d of av)it.push({l:`Encargo: <b>${d.t}</b> <span style="color:#c080ff">· ${d.who}</span>`,fn(){S.wp=[d.at[0],d.at[1]];mapZoom=Math.hypot(d.at[0],d.at[1])<3000?1:0;toast(`Ve con <b>${d.who}</b>: te lo marqué en el mapa`,'Misiones');setTimeout(openMap,30)}})}
 const lock=left.length-av.length;
 openList('MISIONES',off?'Apagadas: juegas libre, sin misiones ni avisos.':`Historia ${Math.min(S.m,MIS.length)}/${MIS.length} · encargos ${S.x.side.length}/${SIDE.length}${lock?` · ${lock} se abren avanzando la historia`:''}`,it)}
{const b=document.createElement('button');b.className='btn alt';b.textContent='MISIONES';b.style.marginTop='8px';b.onclick=openMisiones;mapRow.insertBefore(b,mapRow.children[1])}

/* ---------------- todo junto, cada cuadro ---------------- */
function extraTick(dt){if(S.mode!=='play')return;nitroTick(dt);bubTick(dt);pullTick(dt);lifeTick(dt);ofrendaTick();shopTick();airTick(dt);ambAirTick(dt);if(P.wanted===0&&P.heat>0)P.heat=Math.max(0,P.heat-dt*.004);if(S.x&&!S.x.rico){S.x.rico=1;P.money+=999999;toast('Regalo: <b>$999,999</b> para comprarte todos los coches','Banco');saveGame()}
 const nb=$('#tNitro');if(nb)nb.hidden=!(isTouch&&P.car&&S.x.up.nitro);}
$('#celBtn').onclick=e=>{e.stopPropagation();openPhone()};
if(typeof TIPS!=='undefined'&&TIPS.push)TIPS.push('T abre el CELULAR: mensajes, pedirle a Marta tus coches y "arreglar" a la policía.','En Autos del Sol compras coches; en La Pasarela, ropa; con Marta, mejoras como el nitro.','Los haces morados son encargos de personajes de la ciudad.');
window.__X={openMisiones,get MOFF(){return MOFF()},openLugares,LUG,SHOP,enterShop,closeList:()=>closeList(),killPed,damageVeh,nextLine,SIDE,LOC,BUY,openPhone,buyCar,LIFE,NITRO,BUB,OUTF,carPrice,callMarta,interact:()=>interact(),get MS(){return MS},nextStep,streetPoint,PEDS,VEH};

/* ---------- TIANGUIS: comprarles a los vendedores (solo de día) ---------- */
const TFOOD=[['un elote con todo',25,20],['un esquite grande',30,25],['agua de horchata',15,10],['tacos de canasta',40,40],['fruta con chile',30,25]];
TFOOD.forEach((f,k)=>BUY.push({get at(){const q=TIANG[k*2];return q?[q[0],q[1]+(q[2]===0?3.6:-3.6)]:[1e9,1e9]},lab:`Comprar ${f[0]} ($${f[1]})`,ok:()=>isDay()&&!!TIANG[k*2],
 fn(){if(P.money<f[1]){toast('No te alcanza','Tianguis');return}P.money-=f[1];heal(f[2],'¡Qué rico!')}}));
