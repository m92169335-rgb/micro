/* =====================================================================
   TRABAJOS fuera de la historia (carreras, viajes, encargos) y RUTA GPS
   ===================================================================== */
const JM=beamM(0xff8a30),JM2=beamM(0xffb070);
/* carril de calle más cercano dentro de Ciudad Tecolote */
function nearStreet(x,z){let best=null,bd=1e18;for(let i=-4;i<=4;i++)for(let j=-4;j<=4;j++){const X=Math.round(x/100)*100+i*100+50,Z=Math.round(z/100)*100+j*100;const pl=placeAt(X,Z);if(!lineZ(Z,X)||!pl||pl.id!=='lumen')continue;const d=dist2(X,Z-3,x,z);if(d<bd){bd=d;best=[X,Z-3]}}return best||[x,z]}
const JOBS=[
 {id:'race',ch:'C',n:'CARRERAS CALLEJERAS',at:nearStreet(-650,-500),car:true},
 {id:'taxi',ch:'V',n:'VIAJES TECOLOTE',at:nearStreet(150,620),car:true},
 {id:'boost',ch:'E',n:'ENCARGOS DE MARTA',at:nearStreet(850,500),car:false},
 {id:'air',ch:'A',n:'CARRERAS AÉREAS',at:[2600,-150],car:true,air:true,r:16},
 {id:'agua',ch:'R',n:'REPARTO DE AGUA',at:nearStreet(150,-60),car:true,day:true}];
const jobsOpen=()=>true;
let JOB=null,jobHintT=0,jobObjOn=false;const jSet=h=>{jobObjOn=true;setObj(h)};
/* encargos: Marta pide coches que sí se ven en la calle; paga según la familia */
const BOOST={};{const PAY={eco:300,mid:380,lux:650,sport:950,muscle:800,suv:520,pick:450,van:450,truck:900,bus:700};for(const k in CARS){const C=CARS[k];if(PAY[C.cat]&&(C.wt>=.6||k==='zorro'||k==='pesero'||k==='bus'))BOOST[k]=PAY[C.cat]+Math.round((C.vmax-40)*4/10)*10}}
const RIDERS=['Pasajero: Voy tarde a un turno que empieza a las 3:12. Siempre voy tarde. Siempre empieza a las 3:12.','Pasajera: ¿Me sube la radio? Esa canción la ponen cada noche y cada noche me gusta más.','Pasajero: Dicen que en la Feria del Tecolote la rueda gira sola. Yo la vi.','Pasajera: No me cobre de más, que ya me sé el camino de memoria.','Pasajero: Mi jefe dice que el amanecer es un rumor. Yo le creo a medias.','Pasajera: Lléveme por donde no haya patrullas, por favor. Nada grave, solo traigo prisa.','Pasajero: Este taxi huele a gasolina y a pan dulce. Me gusta.','Pasajera: ¿Usted también sueña con un camión que nunca llega?'];

/* ---------------- arrancar trabajos ---------------- */
function jobLeg(a,b){return Math.hypot(a[0]-b[0],a[1]-b[1])/(15+Math.min(6,S.jobs.race))+4}
/* siguiente punto de carrera: calle de la ciudad a 170-400 m, sin regresar al punto anterior */
function raceNext(p,prev){const c=[];const i0=Math.round(p[0]/100),j0=Math.round(p[1]/100);for(let i=i0-4;i<=i0+4;i++)for(let j=j0-4;j<=j0+4;j++){const x=i*100+50,Z=j*100;const d=Math.hypot(x-p[0],Z-3-p[1]);if(d<170||d>400)continue;const pl=placeAt(x,Z);if(!pl||pl.id!=='lumen'||!lineZ(Z,x))continue;if(prev&&Math.hypot(x-prev[0],Z-3-prev[1])<200)continue;c.push([x,Z-3])}return c.length?c[Math.random()*c.length|0]:streetPoint(p[0],p[1],170,400).car}
function startRace(){const lv=S.jobs.race,cps=[];let p=JOBS[0].at,pr=null;for(let k=0;k<6+Math.min(4,lv);k++){const q=raceNext(p,pr);cps.push(q);pr=p;p=q}
 JOB={id:'race',cps,i:0,tm:jobLeg(JOBS[0].at,cps[0])+3,el:0,cnt:3.4,out:0,lastC:4};big(`CARRERA<small>Nivel ${lv+1} · pasa por los haces naranjas</small>`,false,2.4);sfx('chime')}
/* carrera aérea: haces en el cielo alrededor del aeropuerto y la ciudad */
function startAir(){const lv=S.jobs.air||0,n=5+Math.min(4,lv),cps=[];let p=[3000,-450];
 for(let k=0;k<n;k++){let q;for(let t=0;t<40;t++){const a=Math.random()*TAU,d=380+Math.random()*420;q=[clamp(p[0]+Math.cos(a)*d,-2300,4200),clamp(p[1]+Math.sin(a)*d,-2300,2300)];if(Math.hypot(q[0]-p[0],q[1]-p[1])>300)break}cps.push(q);p=q}
 const sp=CARS[P.car.type].air==='heli'?32:42;JOB={id:'air',cps,i:0,sp,tm:Math.hypot(cps[0][0]-P.car.x,cps[0][1]-P.car.z)/sp+30,el:0,cnt:3.4,out:0,lastC:4};
 big(`CARRERA AÉREA<small>Nivel ${lv+1} · vuela por los haces naranjas</small>`,false,2.4);sfx('chime')}
/* reparto de garrafones (solo de día) */
function startAgua(){JOB={id:'agua',n:0,earn:0,out:0,tot:5};big('REPARTO DE AGUA<small>Lleva 5 garrafones antes de que se acabe el tiempo</small>',false,2.4);sfx('chime');aguaNext()}
function aguaNext(){const t=P.car||P;JOB.dst=streetPoint(t.x,t.z,200,500);JOB.tm=Math.hypot(JOB.dst.car[0]-t.x,JOB.dst.car[1]-t.z)/11+22}
function startTaxi(){JOB={id:'taxi',n:0,earn:0,out:0};big('VIAJES TECOLOTE<small>Recoge pasajeros y llévalos a tiempo</small>',false,2.4);sfx('chime');taxiNext()}
function taxiNext(){const t=P.car||P;JOB.ph='pick';JOB.pt=streetPoint(t.x,t.z,150,480);JOB.pp=null}
function jobEnd(msg,good){if(!JOB)return;if(JOB.pp){JOB.pp.mission=null;const k=PEDS.indexOf(JOB.pp);if(k>=0)PEDS.splice(k,1)}const d=JOBS.find(j=>j.id===JOB.id);if(d)d.cool=true;JOB=null;if(!MS)setObj(null);if(msg)big(msg,!good,3.2);sfx(good?'win':'fail');saveGame()}

/* ---------------- cada frame ---------------- */
function jobTick(dt){if(S.mode!=='play')return;garageTick();const t=P.car||P;jobHintT-=dt;
 if(JOB&&P.dead){jobEnd(JOB.id==='taxi'&&JOB.n?`TURNO TERMINADO<small>${JOB.n} viajes · $${JOB.earn}</small>`:'TRABAJO PERDIDO',!!(JOB.n));return}
 for(const j of JOBS)if(j.cool&&dist2(t.x,t.z,j.at[0],j.at[1])>18*18)j.cool=false;
 /* entrar a un punto de trabajo */
 if(!JOB&&!MS&&jobsOpen()&&!P.dead)for(const j of JOBS){if(j.cool||!near(j.at[0],j.at[1],j.r||7))continue;if(P.car&&vSpeed(P.car)>6)continue;if(P.car&&j.car&&!!j.air!==isAir(P.car)){if(jobHintT<0){jobHintT=4;toast(j.air?`<b>${j.n}</b>: ven en un avión o helicóptero`:`<b>${j.n}</b>: aquí no se aceptan aviones`,'Trabajo')}break}
  if(j.id==='boost'){boostAt(j);break}
  if(j.day&&!isDay()){if(jobHintT<0){jobHintT=4;toast(`<b>${j.n}</b>: solo de día (7 AM a 6 PM)`,'Trabajo')}break}
  if(P.wanted>0){if(jobHintT<0){jobHintT=4;toast('Primero pierde a la policía','Trabajo')}break}
  if(j.car&&!P.car){if(jobHintT<0){jobHintT=4;toast(`<b>${j.n}</b>: ven en un coche`,'Trabajo')}break}
  j.cool=true;if(j.id==='race')startRace();else if(j.id==='air')startAir();else if(j.id==='agua')startAgua();else startTaxi();break}
 /* encargo pendiente (no bloquea la historia) */
 if(!JOB&&S.order&&!MS)jSet(P.car&&P.car.type===S.order.type?'Lleva el coche a <b>Marta</b> (haz naranja E)':`Encargo: consigue un <b>${CARS[S.order.type].n}</b> para Marta`);
 else if(!JOB&&jobObjOn){jobObjOn=false;if(!MS)setObj(null)}
 if(!JOB)return;
 const out=!P.car;JOB.out=out?JOB.out+dt:0;
 if(JOB.id==='race'){const R=JOB;if(R.cnt>0){R.cnt-=dt;if(P.car){P.car.vx=0;P.car.vz=0}const c=Math.ceil(R.cnt);if(c!==R.lastC&&c<=3){R.lastC=c;big(c>0?String(c):'¡YA!',false,.8);sfx(c>0?'blip':'chime')}jSet('Prepárate…');return}
  if(R.out>5){jobEnd('CARRERA PERDIDA<small>te bajaste del coche</small>');return}
  R.tm-=dt;R.el+=dt;const cp=R.cps[R.i];
  if(near(cp[0],cp[1],10)){R.i++;sfx('blip');if(R.i>=R.cps.length){const lv=S.jobs.race;const pay=200+lv*100+Math.min(300,Math.round(R.tm*8));P.money+=pay;S.jobs.race++;const best=S.jobs.best||0;const rec=!best||R.el<best;if(rec)S.jobs.best=R.el;news('Vecinos reportan carreras clandestinas cerca del Motel Luna. Dicen que el ganador ni se despeinó.');jobEnd(`¡GANASTE!<small>${R.el.toFixed(1)} s${rec?' · RÉCORD':''} · +$${pay}</small>`,true);sfx('cash');return}R.tm+=jobLeg(cp,R.cps[R.i])}
  if(R.tm<=0){jobEnd('SE ACABÓ EL TIEMPO');return}
  jSet(`CARRERA · punto <b>${R.i+1}/${R.cps.length}</b> · <b>${Math.ceil(R.tm)} s</b>`);return}
 if(JOB.id==='agua'){const W=JOB,res=`<small>${W.n} garrafones · $${W.earn}</small>`;
  if(W.out>8){jobEnd('REPARTO TERMINADO'+res,W.n>0);return}if(!isDay()){jobEnd('SE HIZO DE NOCHE'+res,W.n>0);return}
  W.tm-=dt;if(W.tm<=0){jobEnd('EL CLIENTE YA NO QUISO ESPERAR'+res,W.n>0);return}
  if(P.car&&near(...W.dst.car,8)&&vSpeed(P.car)<4){const pay=60+Math.round(W.tm*2);P.money+=pay;W.earn+=pay;W.n++;sfx('cash');toast(`Garrafón entregado <b>+$${pay}</b>`,'Reparto');
   if(W.n>=W.tot){S.jobs.agua=(S.jobs.agua||0)+1;P.money+=150;jobEnd(`¡REPARTO COMPLETO!<small>${W.tot} garrafones · $${W.earn+150} con bono</small>`,true);return}aguaNext();return}
  jSet(`REPARTO DE AGUA · garrafón <b>${W.n+1}/${W.tot}</b> · <b>${Math.ceil(W.tm)} s</b>`);return}
 if(JOB.id==='air'){const R=JOB,V=P.car;if(R.cnt>0){R.cnt-=dt;if(V){V.vx=V.vz=0;V.spd=0}const c=Math.ceil(R.cnt);if(c!==R.lastC&&c<=3){R.lastC=c;big(c>0?String(c):'¡YA!',false,.8);sfx(c>0?'blip':'chime')}jSet('Prepárate…');return}
  if(R.out>5||(V&&V.burnt)){jobEnd('CARRERA AÉREA PERDIDA');return}
  R.tm-=dt;R.el+=dt;const cp=R.cps[R.i],alt=V?V.y-groundY(V.x,V.z):0;
  if(V&&V.fly&&alt>15&&near(cp[0],cp[1],45)){R.i++;sfx('blip');if(R.i>=R.cps.length){const lv=S.jobs.air||0,pay=500+lv*200+Math.min(500,Math.round(R.tm*10));P.money+=pay;S.jobs.air=lv+1;const rec=!S.jobs.abest||R.el<S.jobs.abest;if(rec)S.jobs.abest=R.el;news('Un avión hizo piruetas sobre Ciudad Tecolote a las 3 de la mañana. La torre de control dice que "no vio nada".');jobEnd(`¡CARRERA AÉREA GANADA!<small>+$${pay} · ${R.el.toFixed(1)} s${rec?' · ¡récord!':''}</small>`,true);return}R.tm+=Math.hypot(R.cps[R.i][0]-cp[0],R.cps[R.i][1]-cp[1])/R.sp+8}
  if(R.tm<=0){jobEnd('SE ACABÓ EL TIEMPO');return}
  jSet(`CARRERA AÉREA · haz <b>${R.i+1}/${R.cps.length}</b> · <b>${Math.ceil(R.tm)} s</b>${V&&V.fly&&alt<=15?' · ¡sube más!':''}`);return}
 if(JOB.id==='taxi'){const T2=JOB;
  if(T2.out>5){jobEnd(T2.n?`TURNO TERMINADO<small>${T2.n} viajes · $${T2.earn}</small>`:'TURNO TERMINADO',T2.n>0);return}
  if(P.wanted>=2){jobEnd('NADIE SE SUBE CON LA POLICÍA DETRÁS');return}
  if(T2.ph==='pick'){if(!T2.pp&&dP(...T2.pt.walk)<150){T2.pp=newPed(CIV[(T2.n*5+3)%CIV.length],...T2.pt.walk,{kind:'civ',state:'idle'});T2.pp.mission={};T2.pp.talk=1}
   if(T2.pp&&T2.pp.dead){T2.pp=null;taxiNext();toast('Se espantó el pasajero. Busca otro.','Viajes')}
   if(T2.pp&&P.car&&near(...T2.pt.car,8)&&vSpeed(P.car)<4){const k=PEDS.indexOf(T2.pp);if(k>=0)PEDS.splice(k,1);T2.pp=null;sfx('door');T2.ph='drop';T2.dst=streetPoint(P.car.x,P.car.z,400,900+Math.min(600,T2.n*60));T2.dd=dP(...T2.dst.car);T2.tm=T2.dd/(10+Math.min(4,T2.n*.4))+18}
   jSet(`VIAJES · recoge al <b>pasajero ${T2.n+1}</b> · ganado $${T2.earn}`);return}
  T2.tm-=dt;if(T2.tm<=0){jobEnd(`EL PASAJERO SE BAJÓ ENOJADO<small>${T2.n} viajes · $${T2.earn}</small>`,T2.n>0);return}
  if(P.car&&near(...T2.dst.car,8)&&vSpeed(P.car)<5){const pay=50+Math.round(T2.dd/12),tip=Math.min(Math.round(pay*.6),Math.round(T2.tm*3));P.money+=pay+tip;T2.earn+=pay+tip;T2.n++;S.jobs.taxi++;sfx('cash');toast(`+$${pay}${tip?` · propina $${tip}`:''}`,'Viajes');say([RIDERS[(T2.n*3+S.jobs.taxi)%RIDERS.length]]);taxiNext();return}
  jSet(`VIAJES · lleva al pasajero · <b>${Math.ceil(T2.tm)} s</b>`)}}

/* encargos de Marta: pedir un coche, entregarlo aquí */
function boostAt(j){const V=P.car;
 if(!S.order){const ks=Object.keys(BOOST).filter(k=>!V||k!==V.type);const k=ks[(Math.random()*ks.length)|0];S.order={type:k,pay:BOOST[k]};j.cool=true;sfx('chime');
  say([`Marta: Me pidieron un ${CARS[k].n}. Tráemelo aquí y te pago $${BOOST[k]}. Entre menos golpes, mejor.`]);saveGame();return}
 if(!V){if(jobHintT<0){jobHintT=5;toast(`Marta espera un <b>${CARS[S.order.type].n}</b>`,'Encargo')}return}
 if(V.type!==S.order.type){if(jobHintT<0){jobHintT=5;toast(`Este no. Marta quiere un <b>${CARS[S.order.type].n}</b>`,'Encargo')}return}
 if(P.wanted>0){if(jobHintT<0){jobHintT=5;toast('Marta: Con la policía detrás, no. Piérdelos.','Encargo')}return}
 const pay=Math.round(S.order.pay*clamp(V.hp/1000,.4,1));j.cool=true;S.order=null;S.jobs.boost++;P.money+=pay;if(Math.random()<.5)news(`Se busca un ${CARS[V.type].n} robado esta noche. Si lo ve, avise a las autoridades. O no.`);sfx('cash');
 exitCar(true);V.mission=null;if(V===GAR.V){GAR.V=null;S.garage=null}fadeTo(()=>{removeVeh(V)});big(`ENCARGO ENTREGADO<small>+$${pay}</small>`,false,3);saveGame()}

/* ---------------- marcadores, minimapa y mapa ---------------- */
function jobMarker(){if(!JOB)return null;if(JOB.id==='agua')return JOB.dst.car;if(JOB.id==='race'||JOB.id==='air')return JOB.cps[JOB.i];if(JOB.id==='taxi')return JOB.ph==='pick'?JOB.pt.car:JOB.dst.car;return null}
function jobBeams(put){if(JOB){const m=jobMarker();if(m)put(m[0],m[1],8,JM);if((JOB.id==='race'||JOB.id==='air')&&JOB.cps[JOB.i+1]){const n=JOB.cps[JOB.i+1];put(n[0],n[1],4,JM2)}return}
 if(P.car&&!MS)put(GARAGE[0],GARAGE[1],3,BM.g);if(MS||!jobsOpen())return;for(const j of JOBS)put(j.at[0],j.at[1],5,JM)}
function jobArrows(arr){if(JOB&&JOB.id==='taxi'&&JOB.pp&&!JOB.pp.dead)arr(JOB.pp.x,JOB.pp.y,JOB.pp.z);
 if(!JOB&&S.order&&!(P.car&&P.car.type===S.order.type)){let b=null,bd=140*140;for(const V of VEH)if(V.type===S.order.type&&!V.burnt){const d=dist2(V.x,V.z,P.x,P.z);if(d<bd){bd=d;b=V}}if(b)arr(b.x,b.y+CARS[b.type].h-1,b.z)}}
function jobBlips(blip){blip(GARAGE[0],GARAGE[1],'#8aff8a','G');if(JOB){const m=jobMarker();if(m)blip(m[0],m[1],'#ff8a30',6,true);return}if(!jobsOpen())return;for(const j of JOBS)blip(j.at[0],j.at[1],'#ff8a30',j.ch,j.id==='boost'&&!!S.order&&!!P.car&&P.car.type===S.order.type)}
function jobDots(dot){dot(GARAGE[0],GARAGE[1],'#8aff8a',6,'G');if(!jobsOpen())return;for(const j of JOBS)dot(j.at[0],j.at[1],'#ff8a30',6,j.ch);const m=jobMarker();if(m)dot(m[0],m[1],'#ff8a30',7)}

/* ---------------- RUTA GPS: A* por la cuadrícula de calles y autopistas ---------------- */
const GPS={pts:null,col:'#ffd54a',t:0,tx:1e9,tz:1e9},EC=new Map();
function gEdge(i,j,di,dj){const k=(2*i+di)*131072+(2*j+dj);let v=EC.get(k);if(v===undefined){v=di?lineZ(j*100,i*100+di*50):lineX(i*100,j*100+dj*50);if(EC.size>250000)EC.clear();EC.set(k,v)}return v}
const GD=[[1,0],[-1,0],[0,1],[0,-1]];
function gSnap(x,z){let b=null,bd=1e18;const i0=Math.round(x/100),j0=Math.round(z/100);for(let i=i0-1;i<=i0+1;i++)for(let j=j0-1;j<=j0+1;j++){let ok=false;for(const[di,dj]of GD)if(gEdge(i,j,di,dj)){ok=true;break}if(!ok)continue;const d=dist2(i*100,j*100,x,z);if(d<bd){bd=d;b=[i,j]}}return bd<160*160?b:null}
function gRoute(x0,z0,x1,z1){const s=gSnap(x0,z0),g=gSnap(x1,z1);if(!s||!g)return null;const key=(i,j)=>(i+400)*1000+(j+400);
 const H=[],gs=new Map(),par=new Map();const push=(f,k)=>{H.push([f,k]);let n=H.length-1;while(n){const p=(n-1)>>1;if(H[p][0]<=H[n][0])break;[H[p],H[n]]=[H[n],H[p]];n=p}};
 const pop=()=>{const top=H[0],last=H.pop();if(H.length){H[0]=last;let n=0;for(;;){const l=2*n+1,r=l+1;let m=n;if(l<H.length&&H[l][0]<H[m][0])m=l;if(r<H.length&&H[r][0]<H[m][0])m=r;if(m===n)break;[H[m],H[n]]=[H[n],H[m]];n=m}}return top};
 const hh=(i,j)=>(Math.abs(i-g[0])+Math.abs(j-g[1]))*100*1.1;const ks=key(...s),kg=key(...g);gs.set(ks,0);push(hh(...s),ks);let n=0,found=false;
 while(H.length&&n++<9000){const[,k]=pop();if(k===kg){found=true;break}const i=Math.floor(k/1000)-400,j=k%1000-400,gc=gs.get(k);
  for(const[di,dj]of GD){const e=gEdge(i,j,di,dj);if(!e)continue;const ni=i+di,nj=j+dj,nk=key(ni,nj),c=gc+(e===2?55:100);if(c<(gs.get(nk)??1e18)){gs.set(nk,c);par.set(nk,k);push(c+hh(ni,nj),nk)}}}
 if(!found)return null;const pts=[];let k=kg;while(k!==undefined){pts.push([(Math.floor(k/1000)-400)*100,(k%1000-400)*100]);k=par.get(k)}pts.reverse();
 /* quedarse solo con las esquinas */const out=[pts[0]];for(let q=1;q<pts.length-1;q++){const a=out[out.length-1],b=pts[q],c=pts[q+1];if((b[0]-a[0])*(c[1]-b[1])!==(b[1]-a[1])*(c[0]-b[0]))out.push(b)}if(pts.length>1)out.push(pts[pts.length-1]);out.push([x1,z1]);return out}
function gpsTarget(){if(JOB){const m=jobMarker();if(m)return[m[0],m[1],'#ff8a30']}const mk=curMarker();if(mk)return[mk[0],mk[1],'#ffd54a'];
 if(MS&&MS.st&&MS.st.arrow){const a=MS.st.arrow(MS.v);if(a)return[a.x,a.z,'#ffd54a']}if(S.wp)return[S.wp[0],S.wp[1],'#ff6ad8'];
 if(S.order&&P.car&&P.car.type===S.order.type)return[JOBS[2].at[0],JOBS[2].at[1],'#ff8a30'];if(!MS&&S.m<MIS.length){const g=MIS[S.m].giver;return[g[0],g[1],'#ffd54a']}return null}
function gpsTick(dt){GPS.t-=dt;const tg=gpsTarget();if(!tg){GPS.pts=null;return}const t=P.car||P;
 if(dist2(t.x,t.z,tg[0],tg[1])<35*35){GPS.pts=null;return}
 if((JOB&&JOB.id==='air')||isAir(P.car)){GPS.pts=[[tg[0],tg[1]]];GPS.col=tg[2];GPS.tx=GPS.tz=1e9;return}
 const moved=dist2(tg[0],tg[1],GPS.tx,GPS.tz)>40*40;if(!moved&&GPS.t>0)return;GPS.t=OPT.perf?2.5:1.5;GPS.tx=tg[0];GPS.tz=tg[1];GPS.col=tg[2];
 GPS.pts=gRoute(t.x,t.z,tg[0],tg[1])||[[tg[0],tg[1]]]}
/* en el minimapa (coordenadas relativas al jugador, ya rotadas) */
function drawRouteMini(c,px,pz,s){if(!GPS.pts)return;c.strokeStyle=GPS.col;c.globalAlpha=.85;c.lineWidth=4/s;c.lineJoin='round';c.beginPath();c.moveTo(0,0);for(const p of GPS.pts)c.lineTo(p[0]-px,p[1]-pz);c.stroke();c.globalAlpha=1}
function drawRouteMap(c,X,Z){if(!GPS.pts)return;const t=P.car||P;c.strokeStyle=GPS.col;c.lineWidth=3;c.lineJoin='round';c.globalAlpha=.9;c.beginPath();c.moveTo(X(t.x),Z(t.z));for(const p of GPS.pts)c.lineTo(X(p[0]),Z(p[1]));c.stroke();c.globalAlpha=1}

/* ---------------- GARAJE: guarda un coche en el taller de Marta ---------------- */
const GARAGE=nearStreet(740,400),GAR={V:null,cool:false};
function garageTick(){if(S.mode!=='play')return;const t=P.car||P;
 if(GAR.V&&VEH.indexOf(GAR.V)<0)GAR.V=null;
 if(GAR.V&&GAR.V.burnt){GAR.V=null;S.garage=null;toast('Tu coche guardado quedó destruido','Garaje');saveGame()}
 if(S.garage&&!GAR.V&&dist2(t.x,t.z,GARAGE[0],GARAGE[1])<220*220&&CHUNKS.get(ck(Math.floor(GARAGE[0]/CH),Math.floor(GARAGE[1]/CH)))){GAR.V=newVeh(S.garage.type,GARAGE[0],GARAGE[1],-PI/2,{parked:true,col:S.garage.col});GAR.V.mine=true}
 if(GAR.cool&&!near(GARAGE[0],GARAGE[1],12))GAR.cool=false;
 const V=P.car;if(!V||P.dead||GAR.cool||!near(GARAGE[0],GARAGE[1],5)||vSpeed(V)>2||V.burnt)return;
 GAR.cool=true;if(V===GAR.V)return;if(V.type==='patrulla'||V.type==='polilla'){toast('Marta: Ese coche no me lo guardas aquí.','Garaje');return}if(P.wanted>0){toast('Pierde a la policía antes de guardar el coche','Garaje');return}
 if(GAR.V&&GAR.V!==V)removeVeh(GAR.V);S.garage={type:V.type,col:V.col};GAR.V=V;exitCar(true);V.parked=true;V.driver=null;V.vx=V.vz=0;sfx('door');toast(`<b>${CARS[V.type].n}</b> guardado en el taller. Aquí te espera.`,'Garaje');saveGame()}
