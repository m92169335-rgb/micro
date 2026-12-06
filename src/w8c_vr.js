/* ---------- MODO CASCO (VR casero): se juega con la cabeza, sin control ----------
   Volteas la cabeza = miras · Miras un poco abajo = caminas · Ladeas la cabeza = volante
   Mirar algo 2 s = usarlo · Mirar al cielo 2 s = centrar · Tocar la pantalla = pausa */
const VR={on:false,split:false,q:new THREE.Quaternion(),has:false,ref:0,B:0,setYaw:null,dwell:0,tgt:null,cool:0,count:0,fire:0,wasCar:null,prevCam:0,hp:0,hr:0,uiT:0,noSensT:0,stereo:new THREE.StereoCamera()};
VR.stereo.eyeSep=.064;
const _vE=new THREE.Euler(),_vQ=new THREE.Quaternion(),_vQ1=new THREE.Quaternion(-Math.sqrt(.5),0,0,Math.sqrt(.5)),_vZ=new THREE.Vector3(0,0,1),_vY=new THREE.Vector3(0,1,0),_vR=new THREE.Quaternion(),_vE2=new THREE.Euler(0,0,0,'YXZ');
const vrAngle=()=>(screen.orientation&&screen.orientation.angle)||window.orientation||0;
window.addEventListener('deviceorientation',e=>{if(e.alpha==null&&e.beta==null)return;const D=PI/180;
 _vE.set((e.beta||0)*D,(e.alpha||0)*D,-(e.gamma||0)*D,'YXZ');VR.q.setFromEuler(_vE).multiply(_vQ1).multiply(_vQ.setFromAxisAngle(_vZ,-vrAngle()*D));VR.has=true});
/* cabeza relativa a "al frente" */
function vrRel(){_vR.setFromAxisAngle(_vY,-VR.ref).multiply(VR.q);_vE2.setFromQuaternion(_vR,'YXZ');return _vR}
function vrCal(){_vE2.setFromQuaternion(VR.q,'YXZ');VR.ref=_vE2.y}
/* pantalla: dos ojos (lupas) o uno (caja larga) */
const vrHud=document.createElement('div');vrHud.id='vrHud';vrHud.hidden=true;
vrHud.innerHTML='<div class="ve"><div class="vtop"></div><div class="vret"><svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="15"/><circle class="vp" cx="20" cy="20" r="15"/></svg><i></i></div><div class="vlab"></div><div class="vnav"></div></div><div class="ve"></div><b class="vdiv"></b>';
document.body.appendChild(vrHud);const VE=vrHud.querySelectorAll('.ve');VE[1].innerHTML=VE[0].innerHTML;
function vrSet(mode){/* 0 apagado · 1 pantalla completa · 2 dos lupas */
 const was=VR.on;VR.on=mode>0;VR.split=mode===2;document.body.classList.toggle('vr',VR.on);document.body.classList.toggle('vr2',VR.split);vrHud.hidden=!VR.on;
 if(VR.on&&!was){VR.prevCam=S.camMode;VR.count=5;VR.noSensT=0;VR.wasCar=null;VR.B=P.camYaw;VR.setYaw=null;try{navigator.wakeLock&&navigator.wakeLock.request('screen').then(l=>VR.lock=l).catch(()=>{})}catch(_){}}
 if(!VR.on&&was){S.camMode=VR.prevCam;J.x=J.y=0;touchHB=false;touchFire=false;try{VR.lock&&VR.lock.release()}catch(_){}VR.lock=null}
 resize()}
async function vrPerm(){try{if(window.DeviceOrientationEvent&&typeof DeviceOrientationEvent.requestPermission==='function')return(await DeviceOrientationEvent.requestPermission())==='granted';return true}catch(_){return false}}
/* tocar la pantalla con el casco puesto = pausa */
window.addEventListener('pointerdown',()=>{if(VR.on&&S.mode==='play'&&!S.paused&&!S.ui)setPause(true)},true);
/* antes de mover al jugador: la cabeza manda */
function vrPre(dt0){if(!VR.on)return;const now=performance.now(),dt=Math.min(.25,(now-(VR.lt||now))/1000);VR.lt=now;
 if(!VR.has){VR.noSensT+=dt}
 if(VR.count>0){VR.count-=dt;J.x=J.y=0;touchHB=false;if(VR.count<=0){vrCal();VR.B=P.car?S.ccYaw:P.camYaw;sfx('chime')}return}
 vrRel();const hp=_vE2.x,hr=_vE2.z,hy=_vE2.y;VR.hp=hp;VR.hr=hr;
 if(!!P.car!==VR.wasCar){if(VR.wasCar!==null)VR.cool=Math.max(VR.cool,P.car?1.5:4);VR.wasCar=!!P.car;if(!P.car){VR.B=P.camYaw-hy;VR.setYaw=null}}
 VR.cool-=dt;
 if(!P.car){S.camMode=1;
  if(VR.setYaw!=null)VR.B+=angDiff(P.camYaw,VR.setYaw);/* el control o el mouse también giran */
  const yaw=VR.B+hy;P.camYaw=yaw;P.camPitch=clamp(hp,-1.45,1.45);VR.setYaw=yaw;
  const d=-hp,walk=d>.2&&d<.85?clamp((d-.2)/.15,0,1)*.85:0;J.x=0;J.y=-walk;touchHB=false;VR.walk=walk;
  /* disparar: mirar fijo a alguien que te ataca */
  const W=WEAPONS[P.wep];VR.fire-=dt;
  if(!W.melee&&!P.dead){const cp=Math.cos(hp),f=[-Math.sin(yaw)*cp,Math.sin(hp),-Math.cos(yaw)*cp],ey=P.y+1.62;
   for(const p of PEDS){if(p.dead||p.state!=='fight')continue;const dx=p.x-P.x,dy=p.y+1.2-ey,dz=p.z-P.z,L=Math.hypot(dx,dy,dz);if(L>45||L<.5)continue;if((dx*f[0]+dy*f[1]+dz*f[2])/L>.994){VR.fire=.3;break}}}
  touchFire=VR.fire>0}
 else{const st=Math.abs(hr)<.06?0:clamp(-(hr-Math.sign(hr)*.06)/.3,-1,1);let th=0,hb=false;if(hp>-.14)th=.8;else if(hp<-.32)hb=true;J.x=st;J.y=-th;touchHB=hb;touchFire=false;VR.walk=0}
 /* mirar algo 2 segundos = usarlo */
 let tgt=null,lab='';
 if(hp>1.05){tgt='cal';lab='Centrar la vista'}
 else if(P.dead||VR.cool>0){}
 else if(P.car){if(vSpeed(P.car)<1.5&&hp<-.55){tgt='exit';lab='Bajarte'}}
 else if(!UI.prompt.hidden&&VR.walk===0&&hp>-.2){tgt='use';lab=UI.prompt.textContent.replace(/^\S+\s/,'')}
 if(tgt!==VR.tgt){VR.tgt=tgt;VR.dwell=0;VR.lab=lab}if(tgt)VR.lab=lab;
 if(tgt){VR.dwell+=dt;if(VR.dwell>=2){VR.dwell=0;VR.tgt=null;VR.cool=1.2;sfx('click');
  if(tgt==='cal'){vrCal();VR.B=P.car?S.ccYaw:P.camYaw;toast('Vista centrada','Casco')}else if(tgt==='exit')exitCar();else if(!interact())enterExit()}}}
/* después de la cámara normal: la cabeza decide hacia dónde se ve */
function vrPost(){if(!VR.on||S.mode!=='play')return;const R=vrRel();
 camera.quaternion.copy(_vQ.setFromAxisAngle(_vY,P.car?S.ccYaw:VR.B)).multiply(R);if(!VR.split)camera.fov=lerp(camera.fov,80,.1);camera.updateProjectionMatrix()}
/* dos imágenes, una para cada ojo */
function vrStereo(){camera.updateMatrixWorld();VR.stereo.aspect=.5;VR.stereo.update(camera);const w=rt.width,h=rt.height,hw=w>>1;rt.scissorTest=true;
 for(const[c,x0,x1]of[[VR.stereo.cameraL,0,hw],[VR.stereo.cameraR,hw,w]]){rt.viewport.set(x0,0,x1-x0,h);rt.scissor.set(x0,0,x1-x0,h);renderer.setRenderTarget(rt);renderer.render(scene,c)}
 rt.viewport.set(0,0,w,h);rt.scissor.set(0,0,w,h);rt.scissorTest=false;renderer.setRenderTarget(rt)}
/* letreros dentro del casco (repetidos en cada ojo) */
function vrHudTick(dt){if(!VR.on)return;const show=S.mode==='play'&&!S.paused&&!S.ui;vrHud.style.visibility=show?'':'hidden';if(!show)return;
 const k=VR.tgt?Math.min(1,VR.dwell/2):0;
 VR.uiT-=dt;let nav='';const m=curMarker()||jobMarker();if(m){const t=P.car||P,dx=m[0]-t.x,dz=m[1]-t.z,d=Math.hypot(dx,dz);const vy=P.car?S.ccYaw:VR.B+_vE2.y;const a=angDiff(Math.atan2(-dx,-dz),vy);nav=d>8?`<span style="display:inline-block;transform:rotate(${(-a).toFixed(2)}rad)">▲</span> ${d<1000?Math.round(d)+' m':(d/1000).toFixed(1)+' km'}`:''}
 for(const e of VE){e.querySelector('.vp').style.strokeDashoffset=(94.2*(1-k)).toFixed(1);e.querySelector('.vret').classList.toggle('on',k>0);if(VR.uiT<0)e.querySelector('.vlab').textContent=VR.tgt?VR.lab:'';e.querySelector('.vnav').innerHTML=nav}
 if(VR.uiT>0)return;VR.uiT=.2;
 const L=[];if(innerHeight>innerWidth)L.push('<b>Gira el celular (acostado)</b>');
 if(VR.count>0)L.push(`<b>Pon el celular en el casco</b><br>Mira al frente… ${Math.ceil(VR.count)}`);
 else if(VR.noSensT>2.5&&!VR.has)L.push('<b>Tu celular no está mandando el movimiento.</b><br>Abre el juego en Safari (mira la guía).');
 if(+UI.big.style.opacity>0)L.push(`<span class="vbig">${UI.big.innerHTML}</span>`);
 if(!UI.sub.hidden)L.push(`<b>${UI.subW.textContent}</b> ${UI.subT.textContent}`);
 else if(+UI.toast.style.opacity>0)L.push(UI.toast.innerHTML);
 if(!UI.obj.hidden)L.push(`<span class="vobj">${UI.obj.innerHTML}</span>`);
 if(P.hp<35&&!P.dead)L.push('<span style="color:#ff5a5a">♥ '+Math.ceil(P.hp)+'</span>');
 const h=L.join('<br>');for(const e of VE){const t=e.querySelector('.vtop');if(t.innerHTML!==h)t.innerHTML=h}}
/* botón en Opciones: NO → PANTALLA COMPLETA → 2 LUPAS */
const oVR=$('#oVR');const VRN=['NO','PANTALLA COMPLETA (CAJA LARGA)','PANTALLA PARTIDA (2 LUPAS)'];
function vrSync(){oVR.textContent='MODO CASCO: '+VRN[VR.on?(VR.split?2:1):0]}
oVR.onclick=async()=>{const n=((VR.on?(VR.split?2:1):0)+1)%3;if(n===1&&!VR.has){const ok=await vrPerm();if(!ok)toast('El celular no dio permiso de movimiento. Ábrelo en Safari.','Casco')}vrSet(n);vrSync();
 if(n===1)toast('Cierra el menú, ponte el casco y mira al frente 5 segundos','Casco')};vrSync();

/* ---------- SOMBRAS: una mancha suave bajo cada coche y cada persona ---------- */
const SHT=tex(32,32,(g,w,h)=>{const gr=g.createRadialGradient(16,16,2,16,16,16);gr.addColorStop(0,'rgba(0,0,0,.85)');gr.addColorStop(.6,'rgba(0,0,0,.5)');gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(0,0,32,32)},false,1);
const SHN=160,shGeo=new THREE.PlaneGeometry(1,1);shGeo.rotateX(-PI/2);
const shMat=new THREE.MeshBasicMaterial({map:SHT,color:0x000000,transparent:true,depthWrite:false,opacity:.5,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
const SHM=new THREE.InstancedMesh(shGeo,shMat,SHN);SHM.frustumCulled=false;SHM.count=0;SHM.renderOrder=1;scene.add(SHM);
const _sd=new THREE.Object3D();
function shadowTick(){let n=0;const cx=camera.position.x+ORG.x,cz=camera.position.z+ORG.z,R2=90*90;
 const put=(x,y,z,yaw,sw,sl)=>{if(n>=SHN)return;_sd.position.set(x-ORG.x,y+.04,z-ORG.z);_sd.rotation.set(0,yaw,0);_sd.scale.set(sw,1,sl);_sd.updateMatrix();SHM.setMatrixAt(n++,_sd.matrix)};
 for(const V of VEH){if(dist2(V.x,V.z,cx,cz)>R2||V.sunk)continue;const C=CARS[V.type];let y=V.y,k=1;if(C.air){const g=groundY(V.x,V.z);k=clamp(1-(V.y-g)/60,.25,1);y=g}put(V.x,y,V.z,V.yaw,C.w*1.35*k,C.l*1.12*k)}
 for(const p of PEDS){if(p.dead||dist2(p.x,p.z,cx,cz)>50*50)continue;put(p.x,p.y,p.z,0,.95,.95)}
 if(!P.car&&!P.dead)put(P.x,groundY(P.x,P.z),P.z,0,1,1);
 SHM.count=n;SHM.instanceMatrix.needsUpdate=true;shMat.opacity=.28+.3*clamp(S.dawnK-1,0,1)}
