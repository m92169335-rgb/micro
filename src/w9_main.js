/* =====================================================================
   BUCLE PRINCIPAL: mundo vivo, luces, dibujo y arranque
   ===================================================================== */
/* coches estacionados y patrullas cuando un trozo se vuelve detallado */
window.onChunk=(C,old)=>{if(C.lod!==0||(old&&old.lod===0))return;const pl=placeAt(C.i*CH+50,C.j*CH+50);
 for(const[x,z,yaw,t]of C.park){if(!t&&Math.random()<.45)continue;const rr=t&&CARS[t].air?CARS[t].l*.6:4;if(VEH.some(V=>dist2(V.x,V.z,x,z)<rr*rr))continue;newVeh(t||pickParked(pl),x,z,yaw,{parked:true})}
 if(C.copPark)for(const[x,z,yaw]of C.copPark)if(!VEH.some(V=>dist2(V.x,V.z,x,z)<16))newVeh('patrulla',x,z,yaw,{parked:true})};
function litAt(x,z){const C=CHUNKS.get(ck(Math.floor(x/CH),Math.floor(z/CH)));if(!C||!C.allL)return .05;let L=0;for(const l of C.allL){const dx=l[0]-x,dz=l[2]-z,d=Math.sqrt(dx*dx+dz*dz),r=l[4]*1.1;if(d<r){const a=1-d/r;L+=a*a}}return Math.min(.9,L*.8)}

/* ---------- luces dinámicas (6 huecos): faros, sirenas, disparos, fuego ---------- */
const _cand=[];
function updateLights(dt){_cand.length=0;const cx=camera.position.x+ORG.x,cz=camera.position.z+ORG.z;
 if(P.car&&P.car.lights&&!P.car.burnt){const V=P.car,f=fwdOf(V.yaw),dawn=S.dawnK>1?.3:1;_cand.push([V.x+f[0]*7,V.y+1.6,V.z+f[1]*7,1.6*dawn,1.45*dawn,1.1*dawn,22,0])}
 let sc=null,sd=90*90;for(const V of VEH)if(V.siren&&!V.burnt){const d=dist2(V.x,V.z,cx,cz);if(d<sd){sd=d;sc=V}}if(sc){const r=Math.floor(clk*6)%2;_cand.push([sc.x,sc.y+3,sc.z,r?2.2:.2,.25,r?.2:2.4,16,1])}
 for(let i=DYNL.length-1;i>=0;i--){const l=DYNL[i];l.t+=dt;if(l.t>=l.life){DYNL.splice(i,1);continue}const k=1-l.t/l.life;_cand.push([l.x,l.y,l.z,l.c[0]*k,l.c[1]*k,l.c[2]*k,l.r,2])}
 for(const V of VEH)if(V.fire>0||(V.burnt&&V.burnT<8)){const fl=.8+Math.random()*.4;_cand.push([V.x,V.y+1.5,V.z,1.8*fl,.8*fl,.3*fl,13,3])}
 for(const c of _cand)c.d=dist2(c[0],c[2],cx,cz)/(c[7]===0?4:1);_cand.sort((a,b)=>a.d-b.d);
 for(let i=0;i<NL;i++){const c=_cand[i];if(c&&c.d<160*160){G.uLP.value[i].set(c[0]-ORG.x,c[1],c[2]-ORG.z);G.uLC.value[i].set(c[3],c[4],c[5]);G.uLR.value[i]=c[6]}else{G.uLC.value[i].set(0,0,0);G.uLR.value[i]=1}}}

/* ---------- vida del mundo: aparecer y desaparecer ---------- */
let spawnT=0,pedT=0,bustT=0;
function populate(dt){const t=P.car||P,px=t.x,pz=t.z;const pl=placeAt(px,pz,200);
 spawnT-=dt;if(spawnT<0){spawnT=.35;let n=0;for(const V of VEH)if(V.ai&&V.driver==='ai')n++;const want=pl&&pl.type!=='peak'?(isDay()?(OPT.perf?12:21):(OPT.perf?9:16)):hwLine(Math.round(px/HW_SP)*HW_SP)||hwLine(Math.round(pz/HW_SP)*HW_SP)?(OPT.perf?5:8):3;if(n<want&&S.dawnK<2.5)spawnTraffic(px,pz)}
 pedT-=dt;if(pedT<0){pedT=.3;spawnPeds(px,pz)}
 for(let i=VEH.length-1;i>=0;i--){const V=VEH[i];if(V===P.car||V.mission)continue;const d=dist2(V.x,V.z,px,pz);if(d>(V.parked?330:290)**2||(V.burnt&&V.burnT>40&&d>60*60))VEH.splice(i,1)}
 for(let i=PEDS.length-1;i>=0;i--){const p=PEDS[i];if(p.mission)continue;const d=dist2(p.x,p.z,px,pz);if(d>150*150||(p.dead&&p.deadT>25))PEDS.splice(i,1)}}
function updateVehicles(dt){for(const V of VEH){if(V===P.car)continue;
  if((V.copChase||V.chaseV)&&!V.burnt&&V.driver)updateChaser(V,dt);
  else if(V.ai&&V.driver&&!V.burnt)updateTraffic(V,dt);
  else if(!V.parked||vSpeed(V)>.2||!V.ground){drivePhys(V,0,0,true,dt);vehCollide(V,dt);if(vSpeed(V)<.15&&V.ground!==false&&!V.driver){V.vx=V.vz=0;V.parked=true}}
  if(V.fire>0){V.fire-=dt;if(Math.random()<dt*14)fx('fire',V.x+(Math.random()-.5),V.y+1.2,V.z+(Math.random()-.5),1.6,.5,0,2,0);if(Math.random()<dt*5)fx('smoke',V.x,V.y+1.8,V.z,2,2.5);if(V.fire<=0)explodeVeh(V)}
  if(V.burnt){V.burnT=(V.burnT||0)+dt;if(V.burnT<10&&Math.random()<dt*3)fx('smoke',V.x,V.y+1.6,V.z,2.2,3)}}
 if(P.car){const V=P.car;if(V.fire>0){V.fire-=dt;if(Math.random()<dt*14)fx('fire',V.x,V.y+1.2,V.z,1.6,.5,0,2,0);if(V.fire<=0)explodeVeh(V)}else if(V.hp<300&&Math.random()<dt*4)fx('smoke',V.x+fwdOf(V.yaw)[0]*CARS[V.type].l*.4,V.y+1.2,V.z+fwdOf(V.yaw)[1]*CARS[V.type].l*.4,1.2,1.5)}
 vehVsVeh(dt);vehVsPeds()}
function checkBust(dt){if(P.wanted<=0||P.dead){bustT=0;return}let close=false;const t=P.car||P;
 for(const p of PEDS)if(p.kind==='cop'&&!p.dead&&dist2(p.x,p.z,t.x,t.z)<(P.car?16:2.6))close=true;if(P.car)for(const V of VEH)if(V.copChase&&V!==P.car&&dist2(V.x,V.z,t.x,t.z)<36)close=true;
 const slow=P.car?vSpeed(P.car)<1.5:(P.amp<.3&&P.wanted<=2);if(close&&slow)bustT+=dt;else bustT=Math.max(0,bustT-dt*2);if(bustT>(P.car?3:1.6)){bustT=0;busted()}}

/* ---------- dibujo de gente y coches (instanciados) ---------- */
const _pc=new Map();
function drawActors(){carsBegin();const cx=camera.position.x+ORG.x,cz=camera.position.z+ORG.z;
 for(const V of VEH){if(V===P.car)continue;if(dist2(V.x,V.z,cx,cz)>260*260)continue;carDrawI(V)}carsFlush();
 if(P.car){const V=P.car;PCAR.g.visible=true;PCAR.g.rotation.order='YXZ';PCAR.g.position.set(V.x-ORG.x,V.y,V.z-ORG.z);PCAR.g.rotation.set(V.pitch+(V.dive||0),V.yaw,V.roll+(V.lean||0));PCAR.m.uniforms.uL.value.set(V.lights?1:0,V.brake?1:0,V.siren?(Math.floor(clk*6)%2?1:2):0,V.burnt?1:dmgOf(V));PCAR.m.uniforms.uPaint.value.setHex(V.col);
  for(const w of PCAR.wh){w.children[0].rotation.x=-V.wrot;if(w.position.z<0)w.rotation.y=-V.steer*.5}}else PCAR.g.visible=false;
 _pc.clear();const put=(T2,x,y,z,yaw,ph,amp,aim,lit,dead,flash,nod)=>{const k=_pc.get(T2)||0;if(k>=T2.cap)return;pedDraw(T2,k,x,y,z,yaw,ph,amp,aim,lit,dead,flash,nod);_pc.set(T2,k+1)};
 for(const p of PEDS){if(dist2(p.x,p.z,cx,cz)>120*120)continue;if(clk>(p.litT||0)){p.litT=clk+.4+Math.random()*.3;p.lit=litAt(p.x,p.z)}put(p.T,p.x,p.y,p.z,p.h,p.ph,p.amp||0,p.wep&&p.state==='fight'||p.punch>0?1:0,p.lit,p.dead,p.flash,p.talk?Math.sin(clk*5)*.15:0)}
 if(!P.car&&S.camMode===0||P.dead&&!P.car){if(clk>(P.litT||0)){P.litT=clk+.3;P.lit=litAt(P.x,P.z)}put(playerT(),P.x,P.y,P.z,P.yaw,P.ph,P.amp,P.punchT>0?1:P.aim,P.lit,P.dead,P.flash*.5,0)}
 for(const T2 of PEDT){T2.me.count=_pc.get(T2)||0;T2.me.visible=T2.me.count>0}pedFlush();
 const W=WEAPONS[P.wep];heldGun.visible=!P.car&&!P.dead&&!W.melee&&S.camMode===0;if(heldGun.visible){heldGun.geometry=GUN[W.id];const f=[Math.sin(P.yaw),Math.cos(P.yaw)],r=[-Math.cos(P.yaw),Math.sin(P.yaw)];const a=P.aim;
  heldGun.position.set(P.x+f[0]*(.12+.45*a)+r[0]*(.32-.1*a)-ORG.x,P.y+.95+.4*a,P.z+f[1]*(.12+.45*a)+r[1]*(.32-.1*a)-ORG.z);heldGun.rotation.set(-(1-a)*1.2,P.yaw+PI,0,'YXZ')}}

/* ---------- bucle ---------- */
let last=performance.now(),fpsAcc=0,fpsN=0,menuT=0;
function frame(now){requestAnimationFrame(frame);let dt=Math.min(.05,(now-last)/1000);last=now;pollPad();clk+=dt;
 const run=S.mode==='play'&&!S.paused&&!S.ui;const _t0=performance.now();
 if(run){S.stats.t+=dt;hornT-=dt;
  vrPre(dt);if(P.car)updateDrive(dt);else updateFoot(dt);
  if(P.dead){S.deadT+=dt;if(S.deadT>3.2&&!fadeBusy&&S.deadT<50){S.deadT=99;respawn()}}
  const t=P.car||P;if(rebaseIfNeeded(t.x,t.z)){}streamWorld(t.x,t.z,OPT.perf?3:5);
  populate(dt);updateVehicles(dt);ambientChase(dt);for(const p of PEDS)updatePed(p,dt);updatePolice(dt);updateHeli(dt);checkBust(dt);
  updateInteract(dt);missionTick(dt);jobTick(dt);extraTick(dt);gpsTick(dt);sayTick(dt);updatePicks(dt);updateTargets();updateTLights(dt);
  updateCamera(dt);vrPost();shadowTick();updateHUD(dt);drawMinimap(dt)}
 else if(S.mode==='menu'){menuT+=dt*.05;const x=Math.cos(menuT)*70,z=Math.sin(menuT)*70-40;streamWorld(0,-40,4);camera.position.set(x-ORG.x,26,z-ORG.z);camera.lookAt(-ORG.x,6,-40-ORG.z)}
 else if(S.mode==='cine'){cineTick(dt);updateHUD(dt)}
 else if(S.mode==='end'||S.paused||S.ui){if(S.mode==='end')updateHUD(dt)}
 if(S.mode!=='menu'||true){updateFX(dt);for(const f of FERIA)if(f.g.parent)f.g.rotation.z+=dt*.12;for(let i=FERIA.length-1;i>=0;i--)if(!FERIA[i].g.parent||!FERIA[i].g.parent.parent)FERIA.splice(i,1)}
 const _t1=performance.now();drawActors();updateMarkers();updateLights(dt);
 const cx=camera.position.x+ORG.x,cz=camera.position.z+ORG.z;applyEnv(dt,cx,cz,S.dawnK,0);weatherTick(dt);weatherEnv();skidTick(dt);
 sky.position.copy(camera.position);stars.position.copy(camera.position);water.position.set(camera.position.x,-.35,camera.position.z);
 moonMesh.position.set(camera.position.x-45,camera.position.y+110,camera.position.z-90);moonMesh.lookAt(camera.position);moonMesh.visible=S.dawnK<1.2;
 {const t=(S.x&&S.x.tod!=null?S.x.tod:192)%1440,a=(t-360)/720*PI,sy=Math.sin(a),on=!storyFrozen()&&sy>-.08;sunMesh.visible=sunGlow.visible=on;if(on){const R=140,qx=camera.position.x+Math.cos(a)*R*.9,qy=camera.position.y+sy*R,qz=camera.position.z-R*.35;sunMesh.position.set(qx,qy,qz);sunGlow.position.set(qx,qy,qz);sunMesh.lookAt(camera.position);sunGlow.lookAt(camera.position);const k=clamp(sy*3+.3,0,1);sunMesh.material.color.setRGB(1,.72+.24*k,.45+.45*k);sunGlow.material.opacity=.35+.3*k}}
 post.uniforms.uT.value=clk;if(S.mode==='play')dynRes(dt);audioTick(dt);vrHudTick(dt);const _t2=performance.now();render();const _t3=performance.now();FT.sim=lerp(FT.sim||0,_t1-_t0,.1);FT.prep=lerp(FT.prep||0,_t2-_t1,.1);FT.gpu=lerp(FT.gpu||0,_t3-_t2,.1);
 if(OPT.fps){fpsAcc+=dt;fpsN++;if(fpsAcc>.5){fpsEl.textContent=`${Math.round(fpsN/fpsAcc)} FPS · ${Math.round(RES*100)}% · ${VEH.length} coches · ${PEDS.length} gente · ${renderer.info.render.calls} dibujos · sim ${FT.sim.toFixed(1)} prep ${FT.prep.toFixed(1)} render ${FT.gpu.toFixed(1)} ms`;fpsAcc=0;fpsN=0}}}

/* ---------- arranque ---------- */
function resetPlayer(){Object.assign(P,{x:0,y:0,z:0,vy:0,yaw:PI,camYaw:0,camPitch:-.12,hp:100,ar:0,money:0,wanted:0,heat:0,hideT:0,car:null,ph:0,amp:0,aim:0,wep:0,ammo:{fist:1},dead:false,ground:true,flash:0,shootT:0});VEH.length=0;PEDS.length=0;clearTargets();for(const k of PICKS)scene.remove(k.g);PICKS.length=0;JOB=null;GPS.pts=null;GPS.tx=1e9;GAR.V=null;SKID.n=0;SKID.i=0;AMB=null;ofrendaP=null;NITRO.t=0;NITRO.cd=0;BUB.p=null;bub.style.display='none';for(const k in SGIV)SGIV[k]=null}
function beginPlay(){initAudio();/* iPhone: la voz solo se activa dentro de un toque */try{if(OPT.dj&&window.speechSynthesis&&!A.djUn){A.djUn=1;const u=new SpeechSynthesisUtterance(' ');u.volume=0;speechSynthesis.speak(u);djPick()}}catch(_){}if(A.ctx&&A.ctx.state==='suspended')A.ctx.resume();applyAudio();['#menu','#end','#opts','#pause'].forEach(q=>$(q).hidden=true);S.mode='play';S.paused=false;S.ui=null;$('#hud').hidden=false;$('#touch').hidden=!isTouch;touchBtns();lockPointer();camera.fov=baseFov}
function newGame(){resetPlayer();S.m=0;S.tapes=new Set();S.stats={kills:0,stolen:0,km:0,t:0,shots:0};S.jobs={race:0,taxi:0,boost:0,best:0};S.order=null;S.garage=null;S.x=XDEF();S.dawn=false;S.dawnT=0;S.dawnK=0;S.wp=null;
 const[x,z]=LOC.estacion;teleport(x,z,0);P.yaw=0;P.camYaw=PI;spawnTapes();beginPlay();setTimeout(()=>{big('CIUDAD TECOLOTE<small>3:12 AM</small>',false,3.2);setTimeout(()=>{if(!MS&&S.m===0&&S.mode==='play')startMission(0)},2600)},400)}
function continueGame(sv){resetPlayer();S.m=sv.m||0;P.money=sv.money||0;P.ammo=sv.ammo||{fist:1};P.wep=sv.wep||0;P.ar=sv.ar||0;S.tapes=new Set(sv.tapes||[]);S.stats=Object.assign({kills:0,stolen:0,km:0,t:0,shots:0},sv.stats||{});S.station=((sv.station|0)+(!sv.rv&&(sv.station|0)>=7?1:0))%STATIONS.length;S.jobs=Object.assign({race:0,taxi:0,boost:0,best:0},sv.jobs||{});S.order=sv.order&&CARS[sv.order.type]?sv.order:null;S.garage=sv.garage&&CARS[sv.garage.type]?sv.garage:null;S.x=Object.assign(XDEF(),sv.x||{});S.dawn=!!sv.dawn;S.dawnT=S.dawn?99:0;
 const[x,z]=S.m===0?LOC.estacion:LOC.taller;teleport(x,z,PI);spawnTapes();beginPlay();toast(S.m<MIS.length?`Siguiente misión: <b>${MIS[S.m].t}</b>`:'La ciudad es tuya. Juego libre.');if(S.m===0)setTimeout(()=>startMission(0),800)}
let playArm=0;$('#play').onclick=()=>{const sv=loadGame();if(sv&&sv.m>0&&Date.now()-playArm>4000){playArm=Date.now();$('#play').textContent='¿BORRAR PARTIDA? TOCA OTRA VEZ';setTimeout(()=>$('#play').textContent='NUEVA PARTIDA',4000);return}try{localStorage.removeItem('lumenOA_save')}catch(_){}newGame()};
$('#cont').onclick=()=>{const sv=loadGame();if(sv)continueGame(sv)};
if(isTouch)$('#helpTxt').textContent='Joystick a la izquierda · Desliza a la derecha para mirar · COCHE para robar o bajar · DISPARA apunta solo · MAPA arriba a la derecha';
canvas.addEventListener('click',()=>{if(S.mode==='play'&&!S.paused&&!S.ui&&!isTouch&&!locked)lockPointer()});

resize();addEventListener('resize',resize);post.uniforms.uCRT.value=OPT.crt?1:0;
/* carga: construye el centro poco a poco con barra */
(function boot(){const bar=$('#loadBar i');let steps=0;camera.position.set(70,26,-40);
 const tick=()=>{const left=streamWorld(0,-40,30);steps++;bar.style.width=Math.min(100,steps*9)+'%';
  if(left>0&&steps<40){setTimeout(tick,0);return}bar.style.width='100%';
  setTimeout(()=>{$('#load').hidden=true;requestAnimationFrame(t=>{last=t;frame(t)});playIntro(()=>{$('#menu').hidden=false;if(loadGame())$('#cont').hidden=false})},120)};tick()})();
window.__bc=(i,j,l)=>buildChunk(i,j,l);window.__dc=C=>disposeChunk(C);
window.__view=(x,z,yaw,h=1.7,pitch=0)=>{S.mode='debug';rebaseIfNeeded(x,z);streamWorld(x,z,0,true);const y=groundY(x,z)+h;camera.position.set(x-ORG.x,y,z-ORG.z);camera.rotation.set(pitch,yaw,0);return true};
if(/netlify\.app$/.test(location.hostname))document.body.classList.add('lift');
window.__G={CINE,cineStart,cineCity,epicTheme,VR,vrSet,sunMesh,sunGlow,TIANG,VEND,CARS,CARG,BOOST,get A(){return A},get AMB(){return AMB},setChaseT:v=>{chaseT=v},radio,WX,SKID,endScreen,GARAGE,GAR,JOBS,get JOB(){return JOB},GPS,gRoute,missionFail,dropPickup,P,S,VEH,PEDS,MIS,CHUNKS,ORG,teleport,startMission,setWanted,spawnTraffic,newVeh,OPT,camera,renderer,get MS(){return MS},missionPass,nextStep,TARGETS,PICKS,enterExit,exitCar,K,FT};
