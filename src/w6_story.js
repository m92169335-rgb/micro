/* =====================================================================
   HISTORIA: misiones, cintas, tiendas, mapa, minimapa y HUD
   ===================================================================== */
const LOC={taller:[850,392.5],tallerR:[850,397],estacion:[-250,192.5],pinta:[450,-403.5],armeria:[-450,-207.5],rewind:[250,-707.5],hospital:[-850,692.5],policia:[1050,892.5],motel:[-650,-507.5],mercado:[350,592.5]};
const near=(x,z,r)=>{const t=P.car||P;return dist2(t.x,t.z,x,z)<r*r};
const dP=(x,z)=>{const t=P.car||P;return Math.sqrt(dist2(t.x,t.z,x,z))};

/* ---------- marcadores 3D: haces de luz y flechas ---------- */
T.mk=tex(8,32,g=>{const gr=g.createLinearGradient(0,0,0,32);gr.addColorStop(0,'rgba(255,255,255,0)');gr.addColorStop(1,'rgba(255,255,255,1)');g.fillStyle=gr;g.fillRect(0,0,8,32)},false);
const BEAMG=new THREE.CylinderGeometry(1,1,7,14,1,true);BEAMG.translate(0,3.5,0);const ARRG=new THREE.ConeGeometry(.45,.9,4);ARRG.rotateX(PI);
const BEAMS=[],ARROWS=[];
function beamM(c){const m=mat({map:T.mk,color:c,add:1,opacity:.75,side:THREE.DoubleSide});m.depthWrite=false;return m}
const BM={y:beamM(0xffd54a),b:beamM(0x40e0ff),p:beamM(0xff6ad8),g:beamM(0x8aff8a)},ARM=mat({color:0xffd54a,emit:1});
for(let k=0;k<8;k++){const b=new THREE.Mesh(BEAMG,BM.y);b.visible=false;b.frustumCulled=false;scene.add(b);BEAMS.push(b)}
for(let k=0;k<12;k++){const a=new THREE.Mesh(ARRG,ARM);a.visible=false;scene.add(a);ARROWS.push(a)}

/* ---------- objetivos destruibles (repetidoras, transmisor) ---------- */
function relayMesh(big){const g=new THREE.Group();const h=big?14:9;const mast=new THREE.Mesh(new THREE.BoxGeometry(.5,h,.5),M.lattice);mast.position.y=h/2;g.add(mast);
 const box=new THREE.Mesh(new THREE.BoxGeometry(1.6,1.4,1.2),mat({color:0x4a2a6a,emit:.15}));box.position.y=.7;g.add(box);
 const dish=new THREE.Mesh(new THREE.CylinderGeometry(1.2,.3,.4,10),mat({color:0xc8ccd4}));dish.rotation.x=PI/2;dish.position.set(0,h*.75,.5);g.add(dish);
 const l=new THREE.Mesh(new THREE.BoxGeometry(.5,.5,.5),M.redBlink);l.position.y=h+.25;g.add(l);
 const pl=new THREE.Mesh(new THREE.BoxGeometry(.9,.25,.9),mat({color:0xb070ff,emit:1}));pl.position.y=h*.5;g.add(pl);g.userData.blink=[l,pl];scene.add(g);return g}
function addTarget(x,z,o={}){const y=groundY(x,z)+(o.dy||0);const t={x,z,y:y+(o.big?7:4.5),r:o.big?4:2.6,hp:o.hp||140,dead:false,mesh:relayMesh(o.big),gy:y,onDead:null};TARGETS.push(t);return t}
function killTargetFx(t){fx('boom',t.x,t.y,t.z,10,1);fx('boom',t.x,t.gy+2,t.z,7,.8);for(let k=0;k<6;k++)fx('smoke',t.x+(Math.random()-.5)*3,t.gy+3,t.z+(Math.random()-.5)*3,4,4);flashLight(t.x,t.y,t.z,[3,1.6,.6],35,.6);sfx('boom');shake(.7);t.mesh.rotation.z=.5;t.mesh.userData.blink.forEach(m=>m.visible=false)}
function updateTargets(){for(const t of TARGETS){t.mesh.position.set(t.x-ORG.x,t.gy,t.z-ORG.z);if(!t.dead)t.mesh.userData.blink[0].visible=Math.floor(clk*2)%2===0}}
function clearTargets(){for(const t of TARGETS)scene.remove(t.mesh);TARGETS.length=0}

/* ---------- utilidades de misión ---------- */
function streetPoint(fx,fz,minD,maxD){for(let t=0;t<60;t++){const i=Math.round((Math.random()-.5)*36),j=Math.round((Math.random()-.5)*36);const x=i*100+50,Z=(j+1)*100;const d=Math.hypot(x-fx,Z-fz);if(d<minD||d>maxD)continue;if(!lineZ(Z,x)||!placeAt(x,Z)||placeAt(x,Z).id!=='lumen')continue;return{car:[x,Z-3],walk:[x,Z-7.5]}}return{car:[350,197],walk:[350,192.5]}}
function mPed(T2,x,z,o){const p=newPed(T2,x,z,{kind:o.kind||'gang',state:o.state||'idle',wep:o.wep||'pistol',hp:o.hp||110});p.mission={};p.h=o.h??Math.random()*TAU;if(MS)MS.peds.push(p);return p}
function mVeh(type,x,z,yaw,o={}){const V=newVeh(type,x,z,yaw,{parked:!o.ai,col:o.col,hp:o.hp,lights:!!o.ai});V.mission={};if(MS)MS.vehs.push(V);return V}
function mTraffic(type,minD,maxD,o={}){const px=P.car?P.car.x:P.x,pz=P.car?P.car.z:P.z;for(let t=0;t<80;t++){const a=Math.random()*TAU,d=minD+Math.random()*(maxD-minD);const x=px+Math.cos(a)*d,z=pz+Math.sin(a)*d;const axis=Math.random()<.5?'z':'x';const C=axis==='z'?Math.round(x/100)*100:Math.round(z/100)*100;const s=axis==='z'?z:x;
  if(!lineExists(axis,C,s))continue;const cx=axis==='z'?C:s,cz=axis==='z'?s:C;if(!CHUNKS.get(ck(Math.floor(cx/CH),Math.floor(cz/CH))))continue;const dir=Math.random()<.5?1:-1,off=2.8;const[x2,z2]=axis2xz(axis,C,s,dir,off);
  const V=mVeh(type,x2,z2,axisYaw(axis,dir),{ai:1,hp:o.hp});V.driver='gang';V.ai={axis,C,s,dir,off,v:0,tv:o.tv||16,turn:null};V.angry=1;return V}return null}
const ESC=s=>s;
/* ---------- MISIONES ---------- */
const TK=t=>({talk:t});
const GO=(x,z,r,obj,o={})=>({obj,at:[x,z,r],tick:()=>near(x,z,r)&&(!o.car||P.car)&&(!o.slow||!P.car||vSpeed(P.car)<6)});
const MIS=[
{t:'AFUERA',giver:LOC.estacion,pay:250,steps:[
 {on(v){if(!VEH.some(V=>dist2(V.x,V.z,-238,197.2)<400))newVeh('brisa',-238,197.2,-PI/2,{parked:true,col:0x2a5ab8})},tick:()=>true},
 TK(['Marta: ¿Dani? Soy Marta, la de la grúa. Qué bueno que te bajaste de ese camión.','Marta: Otra vez las 3:12, güey. Ahorita te explico.','Marta: Consigue ruedas y vente al taller. Está al oriente del Zócalo.']),
 {obj:()=>`Sube a un coche: acércate y pulsa <b>${isTouch?'COCHE':'F'}</b>`,tick:()=>!!P.car},
 GO(...LOC.tallerR,7,'Ve al <b>Taller de Marta</b>',{slow:1}),
 TK(['Marta: Mírate, igualito. ¿Viste el reloj de la estación?','Dani: Todos los relojes dicen 3:12.','Marta: Desde hace tres años, cada noche a las 3:12 se paran todos los relojes y la ciudad se congela. De día nadie se acuerda.','Marta: Nadie se da cuenta. Bueno, casi nadie. Los Polillas sí. Mientras no amanezca, la ciudad es suya.','Marta: Necesito manos y tú necesitas lana. Cuando quieras trabajo, aquí estoy.'])]},
{t:'PEDIDO ESPECIAL',giver:LOC.taller,pay:500,steps:[
 TK(['Marta: Un cliente quiere un Zorro GT. Rojo, como los de las revistas.','Marta: Hay uno en el estacionamiento del Motel Luna, al poniente.','Marta: Tráemelo sin rayones. Bueno… con pocos.']),
 {obj:'Ve al <b>Motel Luna</b>',on(v){v.z=mVeh('zorro',-640,-497.2,-PI/2,{col:0xd83010});v.z.locked=false},tick:v=>dP(v.z.x,v.z.z)<45,arrow:v=>v.z},
 {obj:'Roba el <b>Zorro GT</b>',tick:v=>P.car===v.z,done(v){setWanted(2);say(['Marta: ¡Tenía alarma conectada a la policía!','Marta: Piérdelos, o mételo a Pinta y Listo para que le cambien el color.'])},arrow:v=>P.car!==v.z&&v.z},
 {obj:'Pierde a la policía o pasa por <b>Pinta y Listo</b>',tick:()=>P.wanted===0,wp:LOC.pinta},
 {obj:'Lleva el Zorro al <b>taller</b>',at:[...LOC.tallerR,7],tick:v=>P.car===v.z&&near(...LOC.tallerR,7)&&vSpeed(P.car)<8,arrow:v=>P.car!==v.z&&v.z},
 {on(v){giveWeapon('pistol',48);toast('<b>PISTOLA</b> recibida','Arma')},tick:()=>true},
 TK(['Marta: Precioso. El cliente va a llorar.','Marta: Toma, era de mi papá. De noche aquí no se anda desarmado. Con clic disparas.','Marta: Ah, y Vero, la de la radio, anda preguntando por ti. Búscala en el videoclub Rewind.'])],
 fail:v=>v.z&&v.z.burnt?'El Zorro quedó hecho chatarra.':null,end(v){if(v.z&&P.car!==v.z)removeVeh(v.z)}},
{t:'TIANGUIS',giver:LOC.rewind,pay:400,steps:[
 TK(['Vero: ¡Dani! Pensé que ya nunca regresabas.','Vero: Escucha esto…','Radio: …son las tres y doce… son las tres y doce… son las tres y doce…','Vero: Es la señal de los Polillas. Llevo tres años grabando cada 3:12 para probarlo.','Vero: Anoche se robaron mis cintas. Las tienen en el mercado. Recupéralas, porfa.']),
 {obj:'Ve al <b>mercado</b>',at:[350,597,14],on(v){sfx('static')},tick(v){if(!v.g&&dP(350,594)<160){v.g=[];for(let k=0;k<5;k++){v.g.push(mPed(k%2?GANGT2:GANGT,320+k*15,592.5+(k%2)*4.5,{wep:k===2?'smg':'pistol',h:PI}))}}return v.g&&(dP(350,594)<30||v.g.some(p=>p.state==='fight'||p.dead))}},
 {obj:v=>`Recupera las cintas: elimina a los Polillas (<b>${v.g.filter(p=>p.dead).length}/5</b>)`,on(v){v.g.forEach(p=>p.state='fight');say(['Polilla: ¡Es el de la grúa! ¡Quémenlo!'])},tick:v=>v.g.every(p=>p.dead),arrowPeds:v=>v.g},
 {obj:'Recoge las <b>cintas</b>',on(v){const q=v.g[v.g.length-1];v.k=dropPickup(q.x,q.z,'tape');v.k.onPick=()=>{v.got=1;toast('Cintas de Vero recuperadas')}},tick:v=>v.got,arrow:v=>v.k&&!v.got&&{x:v.k.x,y:v.k.y-.6,z:v.k.z}},
 GO(...LOC.rewind,4,'Llévale las cintas a <b>Vero</b> (videoclub Rewind)'),
 {on(){giveWeapon('smg',90);toast('<b>SUBFUSIL</b> recibido','Arma')},tick:()=>true},
 TK(['Vero: Están todas. Tres años de 3:12.','Vero: Ya sé de dónde sale la señal. Lo que no sé es quién la está pagando.','Vero: Ah, llévate esto. Lo dejó mi ex en el mostrador junto con su corazón roto. Cambias de arma con Q o la rueda.','Vero: Marta tiene una idea para averiguarlo. Habla con ella.'])]},
{t:'RUTA 3:12',giver:LOC.taller,pay:600,steps:[
 TK(['Marta: Vero quiere saber qué dice la gente. Y la gente todo se lo cuenta al taxista.','Marta: Toma mi taxi. Lleva a tres pasajeros, rápido, que pagan por minuto.']),
 {obj:'Sube al <b>taxi</b>',on(v){v.tx=mVeh('taxi',838,397.2,-PI/2);v.n=0},tick:v=>P.car===v.tx,arrow:v=>P.car!==v.tx&&v.tx},
 ...[0,1,2].flatMap(n=>[
  {obj:`Recoge al <b>pasajero ${n+1}</b>`,on(v){v.pt=streetPoint(P.car?P.car.x:P.x,P.car?P.car.z:P.z,250,700);v.pp=null},at:v=>[...v.pt.car,6],
   tick(v){if(!v.pp&&dP(...v.pt.walk)<150){v.pp=mPed(CIV[(n*5+3)%CIV.length],...v.pt.walk,{kind:'civ',wep:null,state:'idle'});v.pp.talk=1}
    if(v.pp&&P.car===v.tx&&near(...v.pt.car,8)&&vSpeed(v.tx)<4){const k=PEDS.indexOf(v.pp);if(k>=0)PEDS.splice(k,1);sfx('door');return true}return false},arrow:v=>v.pp&&!v.pp.dead&&v.pp},
  {obj:v=>`Lleva al pasajero · <b>${Math.max(0,Math.ceil(v.tm))} s</b>`,on(v){v.pt=streetPoint(v.tx.x,v.tx.z,350,900);v.tm=Math.hypot(v.pt.car[0]-v.tx.x,v.pt.car[1]-v.tx.z)/10+22},at:v=>[...v.pt.car,7],
   tick(v,dt){v.tm-=dt;if(v.tm<0){missionFail('Se te acabó el tiempo. El pasajero se bajó enojado.');return false}if(P.car===v.tx&&near(...v.pt.car,8)&&vSpeed(v.tx)<5){P.money+=80;sfx('cash');say([['Pasajero: ¿Usted también siente que ya vivió esta noche? Yo ya me sé de memoria las canciones de la radio.','Pasajera: Mi abuelo dice que los Polillas pusieron una antena en la Sierra Morada. Que desde entonces no amanece.','Pasajero: Trabajo en la comisaría. El comisario Ibarra cobra su parte cada 3:12. No le diga a nadie que se lo dije.'][n]]);return true}return false}}]),
 TK(['Vero (radio): Lo oí todo por el radio del taxi. La antena en la Sierra, el comisario…','Vero (radio): Ya tenemos mapa. Ven al videoclub cuando puedas.'])],
 fail:v=>v.tx&&v.tx.burnt?'Destrozaste el taxi de Marta.':null,end(v){if(v.tx&&P.car!==v.tx)v.tx.mission=null}},
{t:'INTERFERENCIA',giver:LOC.rewind,pay:1000,steps:[
 TK(['Vero: La señal no sale sola. Rebota en tres repetidoras: una en la Feria, otra en Pueblo Pino y otra en el Parador Luna.','Vero: Tíralas a balazos. Si te queda lejos, abre el MAPA, marca el destino y pide un taxi.']),
 {obj:v=>`Destruye las repetidoras (<b>${v.r.filter(t=>t.dead).length}/3</b>)`,on(v){v.r=[[1408,-792,'FERIA'],[-11992,-11992,'PUEBLO PINO'],[-5985,12014,'PARADOR LUNA']].map(([x,z,n])=>{const t=addTarget(x,z,{hp:150});t.n=n;t.onDead=()=>{killTargetFx(t);toast(`Repetidora de <b>${n}</b> destruida`)};MS.tg.push(t);return t})},
  tick(v){for(const t of v.r)if(!t.g&&!t.dead&&dP(t.x,t.z)<170){t.g=[mPed(GANGT,t.x+5,t.z+4,{wep:'pistol'}),mPed(GANGT2,t.x-4,t.z+6,{wep:'smg'})];t.g.forEach(p=>p.state='fight')}
   const left=v.r.filter(t=>!t.dead);if(left.length){let b=left[0];for(const t of left)if(dP(t.x,t.z)<dP(b.x,b.z))b=t;S.mwp=[b.x,b.z]}return!left.length},arrow:v=>{let b=null;for(const t of v.r)if(!t.dead&&dP(t.x,t.z)<120)b={x:t.x,y:t.y+2,z:t.z};return b}},
 TK(['Vero (radio): ¡La señal bajó! Por un segundo el reloj de la cabina marcó 3:13.','Vero (radio): Los Polillas van a mover algo grande esta noche. Marta se enteró primero.'])]},
{t:'EL FURGÓN',giver:LOC.taller,pay:1200,steps:[
 TK(['Marta: Me llamó un primo. Un furgón blindado de los Polillas anda dando vueltas por el centro.','Marta: Adentro va la llave de la caseta del transmisor. Sin llave no hay antena que apagar.','Marta: Ese furgón aguanta mucho. Dale con todo.']),
 {obj:'Destruye el <b>furgón de los Polillas</b>',on(v){v.van=mTraffic('polilla',140,260,{hp:2600,tv:17});v.sh=2},tick(v,dt){const V=v.van;if(!V){v.van=mTraffic('polilla',140,260,{hp:2600,tv:17});return false}
   if(!V.burnt&&V.hp<2600&&V.ai)V.ai.tv=23;v.sh-=dt;if(!V.burnt&&V.hp>0&&v.sh<0&&dP(V.x,V.z)<45){v.sh=1.4+Math.random();npcShoot({x:V.x,y:V.y+.6,z:V.z,h:Math.atan2(P.x-V.x,P.z-V.z),wep:'smg'},P.car||P)}
   if(dP(V.x,V.z)>700){missionFail('El furgón se escapó.');return false}return V.burnt||V.hp<=0},arrow:v=>v.van&&!v.van.burnt&&{x:v.van.x,y:v.van.y+1.4,z:v.van.z}},
 {obj:'Toma la <b>llave</b>',on(v){const V=v.van;v.k=dropPickup(V.x+Math.cos(V.yaw)*3,V.z-Math.sin(V.yaw)*3,'key');v.k.onPick=()=>{v.got=1;toast('Llave del transmisor')}},tick:v=>v.got,arrow:v=>!v.got&&{x:v.k.x,y:v.k.y-.6,z:v.k.z}},
 GO(...LOC.tallerR,7,'Lleva la llave al <b>taller</b>',{slow:1}),
 {on(){giveWeapon('rifle',60);toast('<b>RIFLE</b> recibido','Arma')},tick:()=>true},
 TK(['Marta: Esta es. Llave de la caseta del transmisor de Sierra Morada.','Marta: Pero arriba los cuida la policía. Mientras Ibarra mande, no llegas ni a la primera curva.','Marta: Llévate el rifle de mi tío. Y habla con Vero, ella sabe dónde duerme Ibarra.'])],
 end(v){if(v.van)v.van.mission=null}},
{t:'COMISARIO',giver:LOC.rewind,pay:1500,steps:[
 TK(['Vero: Ibarra cobra su parte cada 3:12 y tiene a la policía cuidando la antena.','Vero: Está en la comisaría del oriente. Va a ser feo, Dani. Compra un chaleco en la armería si puedes.']),
 {obj:'Ve a la <b>comisaría</b>',at:[1050,897,30],tick(v){if(!v.i&&dP(1050,860)<180){v.i=mPed(COPT,1050,858,{kind:'cop',wep:'smg',hp:450,h:0});v.c=[0,1,2,3].map(k=>mPed(k%2?COPT2:COPT,1035+k*10,866+(k%2)*5,{kind:'cop',wep:k===3?'shotgun':'pistol',hp:100,h:0}))}return v.i&&dP(1050,870)<45}},
 {obj:'Elimina al <b>comisario Ibarra</b>',on(v){setWanted(3);v.i.state='fight';v.c.forEach(p=>p.state='fight');say(['Ibarra: ¿Tú eres el amigo de la de la grúa? ¡Aquí nadie quiere que amanezca!'])},tick:v=>v.i.dead,arrowPeds:v=>[v.i]},
 {obj:'Pierde a la policía',on(){toast('Ibarra cayó')},tick:()=>P.wanted===0},
 {on(){P.ar=100;toast('<b>Chaleco</b> nuevo, cortesía de Marta')},tick:()=>true},
 TK(['Marta (radio): Se acabó Ibarra. La frecuencia de la policía está muda.','Marta (radio): Ahora sí: Sierra Morada. Ven al taller cuando estés listo.'])]},
{t:'AMANECER',giver:LOC.taller,pay:5000,steps:[
 TK(['Marta: La antena está en la Sierra Morada, al norte. Veintiocho kilómetros de curvas.','Vero (radio): Cuando caiga el transmisor se acaban las 3:12 congeladas. Para siempre.','Marta: Llévate algo rápido. O pide un taxi en el mapa. Y no mires el reloj.']),
 {obj:'Sube a la <b>Antena de Sierra Morada</b>',at:[-6000,-26990,45],tick(v){if(!v.t&&dP(-5960,-27040)<260){const tx=-5960,tz=-27040;v.t=addTarget(tx,tz,{hp:600,big:1,dy:1.2});v.t.onDead=()=>{killTargetFx(v.t);fx('boom',tx,v.t.y+6,tz,14,1.2)};MS.tg.push(v.t);
   v.g=[];for(let k=0;k<8;k++){const a=k/8*TAU;v.g.push(mPed(k%2?GANGT2:GANGT,tx+Math.cos(a)*21,tz+Math.sin(a)*21,{wep:k%3?'smg':'rifle',hp:120}))}v.b=mPed(BOSST,tx,tz+19,{wep:'rifle',hp:600})}return v.t&&dP(-5960,-27040)<90}},
 {obj:'Destruye el <b>transmisor</b>',on(v){v.g.forEach(p=>p.state='fight');v.b.state='fight';say(['La Polilla: ¿Y para qué quieres que amanezca, Dani?','La Polilla: De día todos se van a acordar de lo que hicieron de noche.'])},tick:v=>v.t.dead,arrow:v=>!v.t.dead&&{x:v.t.x,y:v.t.y+4,z:v.t.z}},
 {obj:'',on(v){startDawn();v.w=0;cineStart()},tick:(v,dt)=>(v.w+=dt)>7},
 TK(['Vero (radio): Son las… 3:13. 3:14. ¡Dani, son las 3:15!','Marta (radio): Mira al oriente. Ya se ve el sol.','Vero (radio): Buenos días, Ciudad Tecolote. Aquí Radio Tecolote 91.2. Ya no somos la de las 3:12.'])],
 end(){}}];

/* ---------- motor de misiones ---------- */
let MS=null;
function startMission(k){const side=typeof k==='object',d=side?k:MIS[k];MS={d,k:side?-1:k,i:-1,v:{},peds:[],vehs:[],tg:[],st:null};S.mwp=null;big(side?`<small>ENCARGO DE ${d.who.toUpperCase()}</small>${d.t}`:`<small>MISIÓN ${k+1} DE ${MIS.length}</small>${d.t}`,false,3);sfx('chime');nextStep()}
function nextStep(){if(!MS)return;const prev=MS.st;if(prev&&prev.done)prev.done(MS.v);if(!MS)return;MS.i++;const st=MS.d.steps[MS.i];if(!st){missionPass();return}MS.st=st;S.mwp=null;
 if(st.on)st.on(MS.v);if(!MS||MS.st!==st)return;if(st.talk){setObj(null);const me=st;say(st.talk,()=>{if(MS&&MS.st===me)nextStep()})}else setObj(typeof st.obj==='function'?st.obj(MS.v):st.obj)}
function missionTick(dt){if(!MS){if(MOFF())return;const g=S.m<MIS.length&&!P.dead?MIS[S.m].giver:null;if(g&&S.mode==='play'&&near(g[0],g[1]+(P.car?4:0),P.car?7:2.6)&&(!P.car||vSpeed(P.car)<5)&&P.wanted===0&&!JOB)startMission(S.m);else sideGive();return}
 const st=MS.st;if(!st)return;const f=MS.d.fail&&MS.d.fail(MS.v);if(f){missionFail(f);return}
 if(st.obj&&typeof st.obj==='function')setObj(st.obj(MS.v));
 if(st.tick&&!st.talk){if(st.tick(MS.v,dt)&&MS&&MS.st===st)nextStep()}}
function cleanupMission(passed){if(!MS)return;if(MS.d.end)MS.d.end(MS.v);for(const p of MS.peds){p.mission=null;if(!p.dead){p.state=p.kind==='cop'&&P.wanted?'fight':'walk';if(p.kind==='civ'){const k=PEDS.indexOf(p);if(k>=0&&!passed)PEDS.splice(k,1)}}}
 for(const V of MS.vehs){if(V===P.car){V.mission=null;continue}if(V.mission){V.mission=null;if(!passed&&dP(V.x,V.z)>30)removeVeh(V)}}for(const t of MS.tg){scene.remove(t.mesh);const k=TARGETS.indexOf(t);if(k>=0)TARGETS.splice(k,1)}
 for(let i=PICKS.length-1;i>=0;i--)if(PICKS[i].kind==='key'||(PICKS[i].kind==='tape'&&!PICKS[i].tapeId)){scene.remove(PICKS[i].g);PICKS.splice(i,1)}MS=null;S.mwp=null;setObj(null)}
function missionFail(why){if(!MS)return;const t=MS.d.t;cleanupMission(false);SAY.q=[];UI.sub.hidden=true;big('MISIÓN FALLIDA',true,3);if(why)setTimeout(()=>toast(why),600);sfx('fail')}
function missionPass(){if(MS.d.side){sidePass();return}const d=MS.d;{const N=['Un camión de pasajeros llegó vacío a la estación. El chofer jura que alguien se bajó.','Roban un Zorro GT rojo del estacionamiento del Motel Luna. La alarma sonó; el coche ya no estaba.','Balacera en el Tianguis. Testigos hablan de una pandilla que se hace llamar La Polilla.','Un taxista misterioso hace viajes a toda velocidad. Nadie se queja: llega a tiempo.','Fallas en las antenas de la ciudad. Por eso se oye raro la radio. Disculpe usted.','Asaltan un furgón de la Polilla. Nadie sabe quién fue. Nosotros tampoco.','El comisario Ibarra no se presentó a trabajar hoy. Ni ayer.',''][MS.k];if(N)news(N)}cleanupMission(true);P.money+=d.pay;S.m++;big(`MISIÓN SUPERADA<small>+$${d.pay}</small>`,false,3.4);sfx('win');saveGame();
 if(S.m>=MIS.length){if(CINE.on)setTimeout(cineCity,1200);else setTimeout(endScreen,3500)}else setTimeout(()=>{if(!MS&&!MOFF())toast(`Siguiente: <b>${MIS[S.m].t}</b> · busca el haz amarillo en el mapa`)},3600);
 if(S.m===1)setTimeout(()=>{if(!MS)toast('Nuevo: <b>trabajos</b> para ganar dinero. Busca <b>C</b> carreras, <b>V</b> viajes y <b>E</b> encargos (haces naranjas)','Trabajos')},8000)}
function missionEvent(kind,V){}
function startDawn(){S.dawn=true;S.dawnT=0;sfx('chime')}
function endScreen(){S.mode='end';if(document.pointerLockElement)document.exitPointerLock();$('#end').hidden=false;const m=Math.floor(S.stats.t/60);
 const it=a=>a.map(t=>`<span style="white-space:nowrap">${t}</span>`).join(' · ');$('#endS').innerHTML=`6:47 AM. Por fin amaneció en Ciudad Tecolote.<br><span style="font-size:.8em;color:#c8d2ff">${it([`Dinero $${P.money}`,`Cintas ${S.tapes.size}/${TAPES.length}`,`Coches robados ${S.stats.stolen}`,`${S.stats.km.toFixed(1)} km`,`${m} min`])}${S.jobs.race+S.jobs.taxi+S.jobs.boost?'<br>'+it([`Carreras ${S.jobs.race}`,`Viajes ${S.jobs.taxi}`,`Encargos ${S.jobs.boost}`]):''}</span>`;
 $('#endC').textContent='Marta abrió el taller a las nueve, como la gente normal. Vero cambió el lema de la radio. Nadie volvió a ver a La Polilla. La ciudad es tuya, ahora de día.';saveGame()}
$('#endGo').onclick=()=>{$('#end').hidden=true;S.mode='play';lockPointer()};

/* ---------- 12 cintas escondidas ---------- */
const TAPES=[[308,-292,'3:12 AM. Hoy el pan dulce sabía igual que ayer. Exactamente igual.'],[-592,208,'El camión de las 3:15 nunca llega. Llevo tres años esperándolo.'],[708,-692,'En la feria la rueda gira, pero la fila nunca avanza.'],[-992,-892,'El señor de los tamales dice que ya vendió la misma olla mil veces.'],[1208,408,'Si apagas el radio a las 3:12, se oye otro radio más lejos.'],[-392,1008,'Los Polillas compraron la antena en un remate de una estación vieja.'],[1508,-1492,'Ibarra firma las multas con fecha de hace tres años.'],[-1792,608,'Mi gato sí se da cuenta. Ve el reloj y maúlla.'],[24508,8,'Puerto Ceniza: los barcos llegan cargados de noche y nunca descargan.'],[-11892,-11892,'Pueblo Pino: los gallos no cantan. Se quedan viendo al norte.'],[-17892,18108,'Villa Sal: en el desierto se ve tantito de luz. Dicen que es el sol, atorado.'],[24708,18008,'Costa Neón: el mar sube y baja, pero siempre a la misma altura.']];
function spawnTapes(){TAPES.forEach(([x,z,txt],k)=>{if(S.tapes.has(k))return;const p=dropPickup(x,z,'tape');p.tapeId=k+1;p.onPick=()=>{S.tapes.add(k);P.money+=100;sfx('tape');say([`Cinta ${k+1}/12: ${txt}`]);toast(`Cinta <b>${S.tapes.size}/12</b> · +$100`);if(S.tapes.size===TAPES.length){P.money+=2000;setTimeout(()=>big('¡12 CINTAS!<small>+$2000</small>'),2500)}saveGame()}})}

/* ---------- tiendas y puntos de interacción ---------- */
const BUY=[
 {at:LOC.armeria,lab:'Entrar a la armería',fn(){openList('ARMERÍA EL CALIBRE','Dinero: $'+P.money,[
  {l:'Pistola + 36 balas',p:150,fn:()=>giveWeapon('pistol',36),close:false},{l:'Subfusil + 90 balas',p:500,fn:()=>giveWeapon('smg',90),close:false},
  {l:'Escopeta + 16 cartuchos',p:700,fn:()=>giveWeapon('shotgun',16),close:false},{l:'Rifle + 60 balas',p:1400,fn:()=>giveWeapon('rifle',60),close:false},{l:'Chaleco antibalas',p:250,fn:()=>{P.ar=100},close:false}])}},
 {at:LOC.taller,lab:'Guardar partida',ok:()=>!MS,fn(){saveGame();sfx('chime');toast('Partida guardada')}},
 {at:LOC.hospital,lab:'Curarte ($50)',ok:()=>P.hp<100,fn(){if(P.money<50){toast('No te alcanza');return}P.money-=50;P.hp=100;sfx('cash');toast('Salud al máximo')}}];
let paintT=0;
function updateInteract(dt){curInt=null;let lab='';
 if(!P.car&&!P.dead){for(const s of BUY)if(near(s.at[0],s.at[1],2.6)&&(!s.ok||s.ok())){curInt=s;lab=s.lab;break}
  if(!curInt){let bd=4.2*4.2,b=null;for(const V of VEH){if(V.burnt)continue;for(const c of circles(V)){const d=dist2(c[0],c[1],P.x,P.z);if(d<bd){bd=d;b=V}}const CA=CARS[V.type];if(CA.air&&!b){const R=Math.min(CA.l*.5,14)+2.5;if(dist2(V.x,V.z,P.x,P.z)<R*R)b=V}}if(b)lab=(b.driver&&b.driver!=='player'?'Robar ':'Subir al ')+CARS[b.type].n.toLowerCase()}}
 /* Pinta y Listo: entra y espera un segundo */
 if(P.car&&near(LOC.pinta[0],LOC.pinta[1],7)&&vSpeed(P.car)<3){paintT+=dt;if(paintT>1&&paintT<9){paintT=10;if(P.money<100&&P.wanted)toast('Pinta y Listo cuesta $100');else{if(P.wanted||!MS)P.money-=100;const C=CARS[P.car.type];P.car.col=C.cols.length>1?C.cols[(C.cols.indexOf(P.car.col)+1)%C.cols.length]:[0x2a5ab8,0x5a1a1a,0x1a3a2a,0xc8a020][Math.random()*4|0];setPlayerCarModel(P.car.type,P.car.col);P.car.hp=Math.max(P.car.hp,1000);P.car.fire=0;
  fadeTo(()=>{});sfx('spray');setWanted(0);toast('Pinta y Listo: pintura nueva y reparado <b>-$100</b>')}}}else if(!P.car||!near(LOC.pinta[0],LOC.pinta[1],9))paintT=0;
 const key=isTouch?'COCHE':padOn()?'Y':(curInt?'E':'F');const h=lab?`<b>${key}</b> ${lab}`:'';if(h!==UI.lastPrompt){UI.lastPrompt=h;UI.prompt.innerHTML=h;UI.prompt.hidden=!h}}

/* ---------- marcadores: dónde dibujar haces y flechas ---------- */
function curMarker(){if(MS&&MS.st){const a=MS.st.at;if(a)return typeof a==='function'?a(MS.v):a;if(S.mwp)return[S.mwp[0],S.mwp[1],4];if(MS.st.wp)return[...MS.st.wp,6]}return null}
function updateMarkers(){let b=0,a=0;const put=(x,z,r,m)=>{if(b>=BEAMS.length)return;if(dist2(x,z,P.x,P.z)>260*260)return;const me=BEAMS[b++];me.material=m;me.position.set(x-ORG.x,groundY(x,z),z-ORG.z);const s=Math.max(1,Math.min(r,8)*.5);me.scale.set(s,1+Math.sin(clk*3)*.05,s);me.visible=true};
 const mk=curMarker();if(mk)put(mk[0],mk[1],mk[2]||4,BM.y);
 if(!MS&&S.m<MIS.length&&!MOFF()){const g=MIS[S.m].giver;put(g[0],g[1],3,BM.y)}
 if(S.wp)put(S.wp[0],S.wp[1],4,BM.p);
 if(!P.car)for(const s of BUY)put(s.at[0],s.at[1],2,BM.b);put(LOC.pinta[0],LOC.pinta[1],6,BM.g);
 jobBeams(put);sideBeams(put);
 for(;b<BEAMS.length;b++)BEAMS[b].visible=false;
 const arr=(x,y,z)=>{if(a>=ARROWS.length)return;const m=ARROWS[a++];m.position.set(x-ORG.x,y+2.3+Math.sin(clk*4)*.15,z-ORG.z);m.rotation.y=clk*2;m.visible=true};
 if(MS&&MS.st){const st=MS.st;if(st.arrow){const t=st.arrow(MS.v);if(t)arr(t.x,(t.y||0)+(t.type?CARS[t.type].h-1:0),t.z)}if(st.arrowPeds)for(const p of st.arrowPeds(MS.v))if(!p.dead)arr(p.x,p.y,p.z)}
 jobArrows(arr);
 for(;a<ARROWS.length;a++)ARROWS[a].visible=false}

/* ---------- HUD ---------- */
let hudMoney=0,lastStars=-1,lastW='',lastHP=-1,lastAR=-1;
function updateHUD(dt){hudMoney=Math.abs(hudMoney-P.money)<2?P.money:lerp(hudMoney,P.money,Math.min(1,dt*6));const ms='$'+Math.round(hudMoney);if(UI.money.textContent!==ms)UI.money.textContent=ms;
 const chasing=P.wanted>0&&P.hideT<1;const sk=P.wanted*10+(chasing?1:0);if(sk!==lastStars){lastStars=sk;let h='';for(let k=0;k<5;k++)h+=k<P.wanted?'<b>★</b>':'★';UI.stars.innerHTML=h;UI.stars.classList.toggle('blink',P.wanted>0&&!chasing)}
 const W=WEAPONS[P.wep];const ws=W.n+'|'+(W.melee?'':P.ammo[W.id]||0);if(ws!==lastW){lastW=ws;UI.wepN.textContent=W.n;UI.wepA.textContent=W.melee?'':(P.ammo[W.id]||0)}
 const hp=Math.round(P.hp);if(hp!==lastHP){lastHP=hp;UI.hp.style.width=hp+'%'}const ar=Math.round(P.ar);if(ar!==lastAR){lastAR=ar;UI.ar.style.width=ar+'%';UI.arB.classList.toggle('none',ar<=0)}
 UI.spd.hidden=!P.car;if(P.car){const v=Math.round(vSpeed(P.car)*3.6);UI.spdV.textContent=v;UI.vehN.textContent=CARS[P.car.type].n+(isAir(P.car)?` · ALTURA ${Math.max(0,Math.round(P.car.y-groundY(P.car.x,P.car.z)))} m`:'')+(S.x.up.nitro?(NITRO.t>0?' · NITRO!':NITRO.cd<=0?' · NITRO LISTO':''):'')}
 UI.cross.hidden=!!P.car||W.melee||P.dead||(S.camMode===0&&P.aim<.5&&!isTouch);UI.cross.classList.toggle('lock',(P.lockT||0)>0);P.lockT=Math.max(0,(P.lockT||0)-dt);
 UI.flash.style.opacity=P.flash*.45;P.flash=Math.max(0,P.flash-dt*1.5);
 const z=zoneName(P.car?P.car.x:P.x,P.car?P.car.z:P.z);if(z!==S.zone){S.zone=z;showZone(z)}
 /* reloj de 24 horas (1 s = 1 min). En las misiones de historia la ciudad se congela a las 3:12 */
 const story=storyFrozen();if(S.x.tod==null)S.x.tod=192;
 if(S.dawn&&S.dawnT<60)S.dawnT+=dt;
 if(story)S.x.tod=192;else S.x.tod=(S.x.tod+dt*(S.dawn&&S.dawnT<18?12:1))%1440;
 const cs=clockStr(story&&Math.floor(clk*1.2)%2);if(clockEl.textContent!==cs)clockEl.textContent=cs;
 S.dawnK=story?0:dayKOf(S.x.tod);dayTick(dt)}
/* ---------- DÍA Y NOCHE ---------- */
function storyFrozen(){return!!(MS&&!MS.d.side&&!S.dawn)}
function dayKOf(t){t=((t%1440)+1440)%1440;if(t<300||t>=1230)return 0;if(t<390)return(t-300)/90;if(t<480)return 1+(t-390)/90;if(t<1050)return 2;if(t<1140)return 2-(t-1050)/90;return 1-(t-1140)/90}
function isDay(){if(!S.x||S.x.tod==null)return false;if(storyFrozen())return false;const t=S.x.tod%1440;return t>=420&&t<1110}
function clockStr(blink){const t=(S.x&&S.x.tod!=null?S.x.tod:192)%1440,h=Math.floor(t/60),m=Math.floor(t%60);return`${h%12||12}${blink?' ':':'}${String(m).padStart(2,'0')} ${h<12?'AM':'PM'}`}
const DAYS={last:null,glows:null,wins:null};
function dayTick(dt=0){const dk=clamp(S.dawnK-1,0,1);G.uLit.value=1-.82*dk;skyM.uniforms.uDay.value=dk;
 /* el sol ilumina desde donde está: caras al sol claras, caras a la sombra más azules */
 {const t=(S.x.tod??192)%1440,a=(t-360)/720*PI,w=clamp((S.dawnK-.3)/.7,0,1);if(!DAYS.moon0)DAYS.moon0=G.uMoonD.value.clone();
  const sx=Math.cos(a)*.9,sy=Math.max(Math.sin(a),.14),sz=-.35,l=Math.hypot(sx,sy,sz),m=DAYS.moon0;
  G.uMoonD.value.set(lerp(m.x,sx/l,w),lerp(m.y,sy/l,w),lerp(m.z,sz/l,w)).normalize()}
 if(!DAYS.glows){DAYS.glows=Object.values(M).filter(m=>m&&m.uniforms&&m.uniforms.map&&m.uniforms.map.value===T.glow).map(m=>[m,m.uniforms.uOpacity.value]);DAYS.wins=['winW','winC','winTV1','winTV2','lampE','archL'].map(k=>M[k]).filter(Boolean).map(m=>[m,m.uniforms.uEmit.value,m.uniforms.uColor.value.clone()])}
 for(const[m,o]of DAYS.glows)m.uniforms.uOpacity.value=o*(1-.85*dk);for(const[m,e,c]of DAYS.wins){m.uniforms.uEmit.value=e*(1-.9*dk);m.uniforms.uColor.value.setRGB(lerp(c.r,.62,dk),lerp(c.g,.72,dk),lerp(c.b,.9,dk))}
 /* el tianguis del Zócalo se pone de día y se quita de noche */
 const d=isDay();if(d!==DAYS.last){const first=DAYS.last===null;DAYS.last=d;if(!first)for(const k of DAYCH){const old=CHUNKS.get(k);if(!old)continue;const C=buildChunk(old.i,old.j,old.lod);C.taken=old.taken;disposeChunk(old);CHUNKS.set(k,C);if(window.onChunk)onChunk(C,old)}
  if(!first&&S.mode==='play')toast(d?'Ya es de día: hay <b>tianguis</b> en el Zócalo y más gente en la calle':'Ya es de noche: se prenden las luces de la ciudad',d?'Buenos días':'Buenas noches')}
 vendTick(d);
 if(d&&!P.car&&!MS&&dist2(P.x,P.z,50,50)<75*75){DAYS.callT=(DAYS.callT??4)-dt;if(DAYS.callT<0){DAYS.callT=13+Math.random()*10;tianguisCall()}}}
const TCALLS=['¡Pásele, pásele, güerito! ¿Qué va a llevar?','¡Elotes, esquites, calientitos!','¡A diez, a diez, todo a diez!','¡Aguas frescas, de horchata, de jamaica!','¡Pruébele sin compromiso, marchanta!'];
function tianguisCall(){if(!OPT.dj||!(djVoice||djPick()))return;try{if(speechSynthesis.speaking)return;const u=new SpeechSynthesisUtterance(TCALLS[Math.random()*TCALLS.length|0]);u.voice=djVoice;u.lang=djVoice.lang;u.pitch=1.15;u.rate=1;u.volume=clamp(OPT.vol*.4,0,1);speechSynthesis.speak(u)}catch(_){}}
/* vendedores del tianguis (solo de día) */
const VEND=[];
function vendTick(day){for(let i=VEND.length-1;i>=0;i--){const p=VEND[i];if(!day||p.dead||PEDS.indexOf(p)<0){if(!day&&!p.dead){const k=PEDS.indexOf(p);if(k>=0)PEDS.splice(k,1)}VEND.splice(i,1)}}
 if(!day||VEND.length||!TIANG.length)return;const t=P.car||P;if(dist2(t.x,t.z,50,50)>110*110)return;
 TIANG.forEach((q,k)=>{if(k%2)return;const p=newPed(CIV[(k*5+2)%CIV.length],q[0],q[1],{state:'idle'});p.h=q[2];VEND.push(p)})}

/* ---------- MINIMAPA ---------- */
const mm=$('#mm'),mmc=mm.getContext('2d'),mmN=$('#mmN');mmN.style.transform='translate(-50%,-50%)';let mmT=0;
const BIOC={desert:'#3a2a1c',forest:'#0c2414',field:'#16261a',mount:'#26203a',beach:'#3a3424'};
function drawMinimap(dt){mmT-=dt;if(mmT>0)return;mmT=OPT.perf?.15:.09;const W=150,c=mmc;const t=P.car||P;const px=t.x,pz=t.z;const yaw=P.car?S.ccYaw:P.camYaw;const sp=P.car?vSpeed(P.car):0;const s=75/(P.car?130+sp*3:100);
 const pl=placeAt(px,pz,60);c.setTransform(1,0,0,1,0,0);c.fillStyle=pl&&pl.type!=='peak'?'#141632':BIOC[biome(px,pz)];c.fillRect(0,0,W,W);
 const cy=Math.cos(yaw),sy=Math.sin(yaw);c.setTransform(s*cy,s*sy,-s*sy,s*cy,75,75);const R=75/s*1.45;
 /* océano */c.fillStyle='#0a1650';for(let gx=-R;gx<R;gx+=40)for(let gz=-R;gz<R;gz+=40)if(isOcean(px+gx+20,pz+gz+20))c.fillRect(gx,gz,41,41);
 /* lugares */for(const p of PLACES){if(p.type==='peak')continue;const ox=p.x-px,oz=p.z-pz;if(Math.abs(ox)>p.r+R||Math.abs(oz)>p.r+R)continue;c.fillStyle='#1c1f44';c.fillRect(ox-p.r,oz-p.r,p.r*2,p.r*2)}
 /* calles */c.lineCap='square';const x0=Math.floor((px-R)/100)*100,x1=px+R,z0=Math.floor((pz-R)/100)*100,z1=pz+R;
 for(let X=x0;X<=x1;X+=100)for(let Z=z0;Z<=z1;Z+=100){const a=lineX(X,Z+50);if(a){c.strokeStyle=a===2?'#c8b070':'#5a6290';c.lineWidth=(a===2?12:7);c.beginPath();c.moveTo(X-px,Z-pz);c.lineTo(X-px,Z+100-pz);c.stroke()}const b=lineZ(Z,X+50);if(b){c.strokeStyle=b===2?'#c8b070':'#5a6290';c.lineWidth=(b===2?12:7);c.beginPath();c.moveTo(X-px,Z-pz);c.lineTo(X+100-px,Z-pz);c.stroke()}}
 drawRouteMini(c,px,pz,s);
 c.setTransform(1,0,0,1,0,0);
 const blip=(x,z,col,shape,clampE)=>{const dx=x-px,dz=z-pz;let u=(dx*cy-dz*sy)*s,v=(dx*sy+dz*cy)*s;const d=Math.hypot(u,v);if(d>66){if(!clampE)return;u*=66/d;v*=66/d}c.fillStyle=col;c.strokeStyle='#03051a';c.lineWidth=2;
  if(shape==='sq'){c.strokeRect(75+u-4,75+v-4,8,8);c.fillRect(75+u-4,75+v-4,8,8)}else if(typeof shape==='string'&&shape.length===1){c.font='bold 11px monospace';c.textAlign='center';c.textBaseline='middle';c.strokeText(shape,75+u,75+v);c.fillText(shape,75+u,75+v)}else{c.beginPath();c.arc(75+u,75+v,shape||4,0,TAU);c.fill();c.stroke()}};
 blip(LOC.taller[0],LOC.taller[1],'#8aff8a','$');blip(LOC.hospital[0],LOC.hospital[1],'#ff6ad8','+');blip(LOC.armeria[0],LOC.armeria[1],'#40e0ff','A');blip(LOC.pinta[0],LOC.pinta[1],'#8aff8a','P');
 for(const V of VEH)if(V.copChase||(V.type==='patrulla'&&V.driver))blip(V.x,V.z,Math.floor(clk*4)%2?'#ff3030':'#3a6aff',3);
 if(MS)for(const p of MS.peds)if(!p.dead&&p.kind!=='civ')blip(p.x,p.z,'#ff4040',3);
 if(S.wp)blip(S.wp[0],S.wp[1],'#ff6ad8','sq',true);
 jobBlips(blip);sideBlips(blip);
 const mk=curMarker();if(mk)blip(mk[0],mk[1],'#ffd54a',6,true);else if(MS&&MS.st&&MS.st.arrow){const a=MS.st.arrow(MS.v);if(a)blip(a.x,a.z,'#ffd54a',5,true)}
 if(!MS&&S.m<MIS.length&&!MOFF()){const g=MIS[S.m].giver;blip(g[0],g[1],'#ffd54a','M',true)}
 mmN.style.left=(50+sy*41)+'%';mmN.style.top=(50-cy*41)+'%';
 /* jugador */c.save();c.translate(75,75);const ry=(P.car?P.car.yaw:P.yaw+PI)-yaw;c.rotate(-ry);c.fillStyle='#fff';c.strokeStyle='#03051a';c.lineWidth=2;c.beginPath();c.moveTo(0,-7);c.lineTo(5,6);c.lineTo(0,3);c.lineTo(-5,6);c.closePath();c.stroke();c.fill();c.restore()}

/* ---------- MAPA COMPLETO ---------- */
const mapC=$('#mapC'),mpc=mapC.getContext('2d');let mapBase=null,mapZoom=0;
const zoomBtn=document.createElement('button');zoomBtn.className='btn alt';zoomBtn.textContent='ZOOM';zoomBtn.style.marginTop='8px';
const taxiBtn=document.createElement('button');taxiBtn.className='btn';taxiBtn.style.marginTop='8px';
const mapRow=document.createElement('div');mapRow.appendChild(zoomBtn);mapRow.appendChild(taxiBtn);$('#map').insertBefore(mapRow,$('#mapX'));$('#mapX').style.marginTop='8px';mapRow.appendChild($('#mapX'));
function buildMapBase(){const c=document.createElement('canvas');c.width=c.height=150;const g=c.getContext('2d');for(let i=0;i<150;i++)for(let j=0;j<150;j++){const x=(i+.5)*400-30000,z=(j+.5)*400-30000;g.fillStyle=isOcean(x,z)?'#0a1650':BIOC[biome(x,z)];g.fillRect(i,j,1,1)}mapBase=c}
function mapView(){if(mapZoom===0)return{cx:0,cz:0,span:60000};const t=P.car||P;return{cx:clamp(t.x,-27000,27000),cz:clamp(t.z,-27000,27000),span:6000}}
function drawMap(){if(!mapBase)buildMapBase();const c=mpc,W=600,v=mapView(),s=W/v.span,ox=v.cx-v.span/2,oz=v.cz-v.span/2;const X=x=>(x-ox)*s,Z=z=>(z-oz)*s;
 c.imageSmoothingEnabled=false;c.fillStyle='#03051a';c.fillRect(0,0,W,W);c.drawImage(mapBase,(ox+30000)/400,(oz+30000)/400,v.span/400,v.span/400,0,0,W,W);
 for(const p of PLACES){if(p.type==='peak')continue;c.fillStyle=p.type==='stop'?'#2a2a50':'#1c1f44';c.fillRect(X(p.x-p.r),Z(p.z-p.r),p.r*2*s,p.r*2*s)}
 c.lineCap='round';
 if(mapZoom===1){for(let x=Math.floor(ox/100)*100;x<=ox+v.span;x+=100)for(let z=Math.floor(oz/100)*100;z<=oz+v.span;z+=100){const a=lineX(x,z+50),b=lineZ(z,x+50);if(a){c.strokeStyle=a===2?'#c8b070':'#4a5280';c.lineWidth=a===2?3:1.5;c.beginPath();c.moveTo(X(x),Z(z));c.lineTo(X(x),Z(z+100));c.stroke()}if(b){c.strokeStyle=b===2?'#c8b070':'#4a5280';c.lineWidth=b===2?3:1.5;c.beginPath();c.moveTo(X(x),Z(z));c.lineTo(X(x+100),Z(z));c.stroke()}}}
 else{c.strokeStyle='#c8b070';c.lineWidth=2;for(let h=-24000;h<=24000;h+=6000){for(let z=-29600;z<29600;z+=400){if(lineX(h,z+200)===2||lineX(h,z+200)===1&&placeAt(h,z+200)){c.beginPath();c.moveTo(X(h),Z(z));c.lineTo(X(h),Z(z+400));c.stroke()}if(lineZ(h,z+200)){c.beginPath();c.moveTo(X(z),Z(h));c.lineTo(X(z+400),Z(h));c.stroke()}}}
  c.font='14px "VT323",monospace';c.textAlign='center';c.fillStyle='#e8ecff';for(const p of PLACES){if(p.type==='stop')continue;c.strokeStyle='#03051a';c.lineWidth=3;const nm=p.short||p.name,ly=p.below?Z(p.z)+p.r*s+14:Z(p.z)-p.r*s-4;c.strokeText(nm,X(p.x),ly);c.fillText(nm,X(p.x),ly)}}
 const dot=(x,z,col,r=5,ch)=>{const u=X(x),w=Z(z);if(u<-10||w<-10||u>W+10||w>W+10)return;c.fillStyle=col;c.strokeStyle='#03051a';c.lineWidth=2;if(ch){c.font='bold 16px monospace';c.textAlign='center';c.textBaseline='middle';c.strokeText(ch,u,w);c.fillText(ch,u,w)}else{c.beginPath();c.arc(u,w,r,0,TAU);c.fill();c.stroke()}};
 if(mapZoom===1){for(const[x,z,ch,col]of[[...LOC.taller,'$','#8aff8a'],[...LOC.hospital,'+','#ff6ad8'],[...LOC.armeria,'A','#40e0ff'],[...LOC.pinta,'P','#8aff8a'],[...LOC.policia,'★','#6a8aff']])dot(x,z,col,5,ch)}
 drawRouteMap(c,X,Z);jobDots(dot);sideDots(dot);
 TAPES.forEach(([x,z],k)=>{if(!S.tapes.has(k))dot(x,z,'#40e0ff',3)});
 const mk=curMarker();if(mk)dot(mk[0],mk[1],'#ffd54a',7);if(!MS&&S.m<MIS.length&&!MOFF()){const g=MIS[S.m].giver;dot(g[0],g[1],'#ffd54a',7);dot(g[0],g[1],'#03051a',4,'M')}
 if(MS&&MS.st&&MS.st.arrow){const a=MS.st.arrow(MS.v);if(a)dot(a.x,a.z,'#ffd54a',6)}
 if(MS&&MS.v.r)for(const t of MS.v.r)if(!t.dead)dot(t.x,t.z,'#ff4040',6);
 if(S.wp){dot(S.wp[0],S.wp[1],'#ff6ad8',7)}
 const t=P.car||P;const u=X(t.x),w=Z(t.z);c.save();c.translate(u,w);c.rotate(-(P.car?P.car.yaw:P.yaw+PI));c.fillStyle='#ffd54a';c.strokeStyle='#03051a';c.lineWidth=2;c.beginPath();c.moveTo(0,-9);c.lineTo(6,7);c.lineTo(0,3);c.lineTo(-6,7);c.closePath();c.stroke();c.fill();c.restore();
 zoomBtn.textContent=mapZoom?'VER CONDADO':'VER CIUDAD';const cost=taxiCost();taxiBtn.hidden=!(S.wp&&!P.car&&S.mode==='play');taxiBtn.disabled=!cost.ok;taxiBtn.textContent=cost.ok?`TAXI AL DESTINO · $${cost.p}`:cost.why}
function taxiCost(){if(!S.wp)return{ok:false,why:''};const d=dP(S.wp[0],S.wp[1]);const p=Math.round(clamp(20+d/100*2,25,400));if(P.wanted>0)return{ok:false,why:'TAXI: NO CON POLICÍA',p};if(MS&&MS.st&&MS.v.tm!==undefined)return{ok:false,why:'TAXI: AHORA NO',p};if(P.money<p)return{ok:false,why:`TAXI: FALTAN $${p-P.money}`,p};if(d<150)return{ok:false,why:'YA ESTÁS CERCA',p};return{ok:true,p}}
taxiBtn.onclick=()=>{const c=taxiCost();if(!c.ok)return;P.money-=c.p;const[x,z]=S.wp;let tx=x,tz=z;const pl=placeAt(x,z);if(pl&&pl.type!=='peak'){const X0=Math.round(x/100)*100;if(lineX(X0,z))tx=X0+(x>=X0?7.5:-7.5)}closeMap();sfx('door');fadeTo(()=>{teleport(tx,tz);S.wp=null;toast(`Taxi: <b>-$${c.p}</b>`)})};
zoomBtn.onclick=()=>{mapZoom^=1;drawMap()};
mapC.addEventListener('pointerdown',e=>{const r=mapC.getBoundingClientRect(),u=(e.clientX-r.left)/r.width*600,w=(e.clientY-r.top)/r.height*600;const v=mapView(),s=600/v.span;const x=v.cx-v.span/2+u/s,z=v.cz-v.span/2+w/s;
 if(S.wp&&Math.hypot((S.wp[0]-x)*s,(S.wp[1]-z)*s)<14)S.wp=null;else S.wp=[clamp(x,-29500,29500),clamp(z,-29500,29500)];sfx('blip');drawMap()});
function openMap(){if(S.mode!=='play')return;S.ui='map';if(document.pointerLockElement)document.exitPointerLock();$('#pause').hidden=true;$('#map').hidden=false;drawMap()}
function closeMap(){$('#map').hidden=true;S.ui=null;if(S.paused){$('#pause').hidden=false}else lockPointer()}
$('#mapX').onclick=closeMap;$('#mapBtn').onclick=e=>{e.stopPropagation();openMap()};$('#mmWrap').onclick=e=>{e.stopPropagation();openMap()};$('#pauseBtn').onclick=e=>{e.stopPropagation();setPause(true)};

/* ---------- FINAL ÉPICO: amanecer en cámara de cine, vuelo sobre la ciudad y créditos ---------- */
const CINE={on:false,t:0,ph:0,a0:0,ax:-5960,az:-27040};
function epicTheme(){if(!A.ctx)return;const C=A.ctx,t0=C.currentTime+.15,o=A.out;
 /* acordes grandes que suben (La menor, Fa, Do, Sol... hasta Do mayor) con timbales */
 const prog=[[45,57,60,64],[41,53,57,60],[36,48,55,60,64],[43,55,59,62],[45,57,60,64,69],[41,53,57,65],[43,55,62,67],[48,60,64,67,72]];
 prog.forEach((ch,i)=>{const t=t0+i*2.4;ch.forEach((m,j)=>{tone(mf(m),t,3.1,j?.028:.05,j?'sawtooth':'triangle',o,.7,false);if(j)tone(mf(m)*1.004,t,3.1,.018,'sawtooth',o,.9,false)});
  nzAt(o,t,1.4,120,.5,'lowpass');if(i%2)nzAt(o,t+1.2,.8,160,.25,'lowpass')});
 /* melodía heroica encima */
 const mel=[[76,0,1],[79,1,1],[81,2,2],[79,4,1],[76,5,1],[74,6,2],[72,8.5,1],[74,9.5,1],[76,10.5,2],[79,12.5,1],[81,13.5,1],[84,14.5,4.5]];
 for(const [m,b,d] of mel){const t=t0+4.8+b*.6;tone(mf(m),t,d*.6+.4,.06,'square',o,.03,false);tone(mf(m-12),t,d*.6+.4,.035,'triangle',o,.03,false)}
 nzAt(o,t0+19.2,3,90,.7,'lowpass');nzAt(o,t0+19.2,2.2,3000,.08,'bandpass',.6)}
function cineTitle(h){const T=$('#cineT');T.innerHTML=h;T.classList.toggle('on',!!h)}
function cineStart(){if(CINE.on)return;CINE.on=true;CINE.t=0;CINE.ph=1;CINE.a0=P.camYaw+PI;S.mode='cine';document.body.classList.add('cine');$('#cine').hidden=false;
 requestAnimationFrame(()=>$('#cine').classList.add('on'));S.shake=1.2;epicTheme();setObj(null);
 setTimeout(()=>{if(CINE.ph===1)cineTitle('AMANECER<small>3:12 AM nunca más</small>')},3500);setTimeout(()=>{if(CINE.ph===1)cineTitle('')},9500)}
/* vuelo final sobre la ciudad mientras suben los créditos */
function cineCity(){fadeTo(()=>{CINE.ph=2;CINE.t=0;cineTitle('');rebaseIfNeeded(50,60);streamWorld(50,60,5,true);
 const m=Math.floor(S.stats.t/60),R=$('#cineR');
 R.innerHTML=`<b>TECOLOTE 24</b>Una historia de una noche muy larga<b>EN CIUDAD TECOLOTE</b>Dani · el que no se rindió<br>Marta · la del taller<br>Vero · Radio Tecolote 91.2<br>La Polilla · ya nadie la ha visto<b>TU NOCHE</b>Dinero $${P.money}<br>Cintas ${S.tapes.size} de ${TAPES.length}<br>Coches robados ${S.stats.stolen}<br>${S.stats.km.toFixed(1)} km recorridos<br>${m} minutos sin dormir<b>HECHO CON</b>Mucho café de olla<br>y ganas de ver el sol<b>GRACIAS POR JUGAR</b>Buenos días, Ciudad Tecolote.`;
 R.style.transition='none';R.style.transform='translateY(0)';requestAnimationFrame(()=>requestAnimationFrame(()=>{R.style.transition='transform 22s linear';R.style.transform=`translateY(calc(-100vh - ${R.offsetHeight}px))`}))})}
function cineEnd(){CINE.on=false;CINE.ph=0;$('#cine').classList.remove('on');cineTitle('');const R=$('#cineR');R.style.transition='none';R.style.transform='';
 setTimeout(()=>{$('#cine').hidden=true},1300);document.body.classList.remove('cine');rebaseIfNeeded(P.x,P.z);streamWorld(P.x,P.z,4,true);endScreen()}
function cineTick(dt){CINE.t+=dt;const t=CINE.t;
 if(CINE.ph===1){/* la cámara se aleja del transmisor y sube mientras sale el sol */
  missionTick(dt);sayTick(dt);if(S.x.tod<340)S.x.tod=Math.min(340,S.x.tod+dt*14);const k=1-Math.exp(-t*.16),a=CINE.a0+t*.11,r=26+k*240,h=9+k*120,gy=groundY(CINE.ax,CINE.az);
  const cx=CINE.ax+Math.sin(a)*r,cz=CINE.az+Math.cos(a)*r,cy=gy+h,ty=gy+14-k*10;
  camera.position.set(cx-ORG.x,cy,cz-ORG.z);camera.lookAt(CINE.ax-ORG.x+k*60,ty,CINE.az-ORG.z);
  if(S.shake>0){S.shake=Math.max(0,S.shake-dt);camera.rotation.z+=(Math.random()-.5)*S.shake*.03}}
 else if(CINE.ph===2){/* vuelo suave sobre el zócalo y las calles */
  const u=Math.min(1,t/24);S.x.tod=340+u*70;const a=-.9+u*1.5,r=260-u*90,cx=50+Math.sin(a)*r,cz=60+Math.cos(a)*r,cy=95-u*45;
  rebaseIfNeeded(cx,cz);streamWorld(cx,cz,4);camera.position.set(cx-ORG.x,cy,cz-ORG.z);camera.lookAt(50-ORG.x,8,60-ORG.z);
  if(t>23.5)cineEnd()}
 camera.fov=lerp(camera.fov,baseFov,.05);camera.updateProjectionMatrix()}
