/* =====================================================================
   SIMULACIÓN: jugador, coches, tráfico, peatones, policía, combate
   ===================================================================== */
let clk=0;
const P={x:0,y:0,z:0,vy:0,yaw:0,camYaw:0,camPitch:-.12,hp:100,ar:0,money:0,wanted:0,heat:0,hideT:0,car:null,run:false,ph:0,amp:0,aim:0,wep:0,ammo:{fist:1},dead:false,ground:true,flash:0,shootT:0,camMode:0,punchT:0,lastCrime:0};
const IN={mx:0,my:0,lx:0,ly:0,fire:false,aim:false,jump:false,run:false,enter:false,wep:0,horn:false,radio:false,map:false,cam:false,brake:false};
const VEH=[];const PEDS=[];
const fwdOf=yaw=>[-Math.sin(yaw),-Math.cos(yaw)];
const angDiff=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
const dist2=(ax,az,bx,bz)=>{const dx=ax-bx,dz=az-bz;return dx*dx+dz*dz};

/* ---------------- VEHÍCULOS ---------------- */
function newVeh(type,x,z,yaw,o={}){const C=CARS[type];const V={type,x,z,y:groundY(x,z),yaw,vx:0,vz:0,vy:0,steer:0,col:o.col??C.cols[Math.random()*C.cols.length|0],hp:o.hp??1000,lights:!!o.lights,brake:false,siren:false,burnt:false,fire:0,driver:o.driver||null,ai:o.ai||null,parked:!!o.parked,pitch:0,roll:0,wrot:0,id:Math.random(),chunk:o.chunk||null,stuck:0,mission:o.mission||null,horn:0,ground:true};VEH.push(V);return V}
function vSpeed(V){return Math.hypot(V.vx,V.vz)}
function vFwdSpeed(V){const f=fwdOf(V.yaw);return V.vx*f[0]+V.vz*f[1]}
function removeVeh(V){const k=VEH.indexOf(V);if(k>=0)VEH.splice(k,1)}
/* física arcade común (jugador, policía en persecución, misión) */
function drivePhys(V,th,st,hb,dt){const C=V===P.car?upC(V.type):CARS[V.type];const f=fwdOf(V.yaw),r=[f[1]*-1,f[0]];/* r = derecha */const rr=[Math.cos(V.yaw),-Math.sin(V.yaw)];
 let vf=V.vx*f[0]+V.vz*f[1],vr=V.vx*rr[0]+V.vz*rr[1];const air=!V.ground;
 if(V.burnt||V.hp<=0)th=0;
 if(!air){if(th>0){vf+=(vf<-.5?C.acc*2.2:C.acc)*th*dt*(1-Math.max(0,vf)/C.vmax)}else if(th<0){vf+=(vf>.5?-C.acc*2.4:-C.acc*.7)*-th*dt;if(vf<-C.vmax*.35)vf=-C.vmax*.35}
  else vf*=Math.exp(-dt*.35);
  if(hb){vf*=Math.exp(-dt*1.4)}const asst=V===P.car&&!hb?(1+Math.min(.45,Math.abs(vf)/55))*(Math.abs(st)<.12?1.6:1):1;vr*=Math.exp(-dt*(hb?C.grip*.18:C.grip*asst)*(1-.22*WX.k));vf*=Math.exp(-dt*.04)}
 /* dirección: a más velocidad gira menos (no tan nerviosa); el volante del jugador se mueve suave y vuelve rápido al centro */
 const sm=1/(1+Math.pow(Math.abs(vf)/16,1.4))*(C.tn||1);const sr=V!==P.car?8:Math.abs(st)>Math.abs(V.steer)?3.4:7;V.steer=lerp(V.steer,st,1-Math.exp(-dt*sr));
 const yr=air?0:-V.steer*sm*.62*vf/2.7*(hb?1.35:1);V.yaw+=yr*dt;
 if(V===P.car){const ax=(vf-(V.pvf??vf))/Math.max(dt,1e-3);V.pvf=vf;V.lean=lerp(V.lean||0,air?0:clamp(yr*vf*.0045,-.085,.085),1-Math.exp(-dt*6));V.dive=lerp(V.dive||0,air?0:clamp(ax*.0055,-.06,.035),1-Math.exp(-dt*5))}
 const f2=fwdOf(V.yaw),rr2=[Math.cos(V.yaw),-Math.sin(V.yaw)];V.vx=f2[0]*vf+rr2[0]*vr;V.vz=f2[1]*vf+rr2[1]*vr;
 V.x+=V.vx*dt;V.z+=V.vz*dt;V.wrot+=vf*dt/((CARG[V.type].wr)||.34);V.brake=th<0&&vf>1||hb;
 /* suelo + inclinación + saltos */
 const g=groundY(V.x,V.z);if(V.y>g+.05&&!V.ground){V.vy-=22*dt;V.y+=V.vy*dt;if(V.y<=g){if(V.vy<-9)damageVeh(V,(-V.vy-9)*25,'land');V.y=g;V.vy=0;V.ground=true}}
 else{const prev=V.y;V.y=g;const climb=(g-prev)/Math.max(dt,1e-3);V.vy=climb;
  const ahead=groundY(V.x+f2[0]*2.4,V.z+f2[1]*2.4),back=groundY(V.x-f2[0]*2.4,V.z-f2[1]*2.4);V.pitch=lerp(V.pitch,Math.atan2(ahead-back,4.8),.3);
  const lft=groundY(V.x-rr2[0],V.z-rr2[1]),rgt=groundY(V.x+rr2[0],V.z+rr2[1]);V.roll=lerp(V.roll,Math.atan2(rgt-lft,2)*-1,.3);
  /* cresta: si el suelo cae más rápido que la gravedad, despega */
  const nextG=groundY(V.x+V.vx*.12,V.z+V.vz*.12);if(Math.abs(vf)>18&&prev-nextG>Math.abs(vf)*.12*.32){V.ground=false;V.vy=Math.max(0,climb*.6);V.y=prev}}
 if(V.y<-.6&&isOcean(V.x,V.z)){V.vx*=.9;V.vz*=.9;V.hp=Math.min(V.hp,0);V.sunk=true}}
function damageVeh(V,d,src){if(V.burnt)return;if(V===P.car&&S.x.up.blindaje)d*=.5;V.hp-=d;if(V.hp<=0&&!V.fire){V.fire=4.5;V.hp=0}}
function explodeVeh(V){V.burnt=true;V.fire=0;V.lights=false;V.siren=false;const x=V.x,z=V.z,y=V.y+1;fx('boom',x,y,z,9,.9);fx('boom',x+1,y+1,z,6,.7);for(let k=0;k<8;k++)fx('spark',x,y,z,.25,1.2,(Math.random()-.5)*14,6+Math.random()*8,(Math.random()-.5)*14);for(let k=0;k<5;k++)fx('smoke',x+(Math.random()-.5)*2,y+1,z+(Math.random()-.5)*2,3,3+Math.random()*2);
 flashLight(x,y+2,z,[3,1.6,.6],30,.5);sfx('boom');shake(.8);
 for(const p of PEDS)if(!p.dead&&dist2(p.x,p.z,x,z)<64)killPed(p,'boom',x,z);
 for(const W of VEH)if(W!==V&&!W.burnt&&dist2(W.x,W.z,x,z)<49)damageVeh(W,700,'boom');
 if(!P.car&&dist2(P.x,P.z,x,z)<64)hurtPlayer(70*(1-Math.sqrt(dist2(P.x,P.z,x,z))/8));if(P.car===V)hurtPlayer(200);
 if(V.driver==='ai'||V.driver==='cop'||V.driver==='gang')V.driver=null;crime(V.type==='patrulla'?3:1,x,z,V.type!=='patrulla')}
/* colisión estática: dos círculos por coche contra cajas */
function vehCollide(V,dt){const C=CARS[V.type],f=fwdOf(V.yaw),rad=C.w*.55,off=Math.max(0,C.l/2-rad);let hit=0;
 const S=solidsNear(V.x,V.z);for(const o of[off,-off]){let cx=V.x+f[0]*o,cz=V.z+f[1]*o;
  for(const s of S){if(s[4]<V.y+.3)continue;const qx=clamp(cx,s[0],s[1]),qz=clamp(cz,s[2],s[3]);let dx=cx-qx,dz=cz-qz;const d2=dx*dx+dz*dz;if(d2>=rad*rad)continue;
   let d=Math.sqrt(d2),nx,nz;if(d<1e-4){/* dentro: empuja por el lado más cercano */const L=[cx-s[0],s[1]-cx,cz-s[2],s[3]-cz];const m=Math.min(...L),k=L.indexOf(m);nx=[-1,1,0,0][k];nz=[0,0,-1,1][k];d=-m}else{nx=dx/d;nz=dz/d}
   const pen=rad-d;V.x+=nx*pen;V.z+=nz*pen;cx+=nx*pen;cz+=nz*pen;const vn=V.vx*nx+V.vz*nz;if(vn<0){V.vx-=vn*nx*1.35;V.vz-=vn*nz*1.35;hit=Math.max(hit,-vn)}}}
 if(hit>5){damageVeh(V,(hit-5)*18,'wall');if(V===P.car){sfx('crash',Math.min(1,hit/20));shake(Math.min(.6,hit/40))}else if(V.driver)V.horn=1}
 return hit}
function vehVsVeh(dt){for(let a=0;a<VEH.length;a++){const A=VEH[a];for(let b=a+1;b<VEH.length;b++){const B=VEH[b];const dx=B.x-A.x,dz=B.z-A.z;const rA=CARS[A.type].l*.42,rB=CARS[B.type].l*.42,rr=rA+rB;if(dx*dx+dz*dz>rr*rr)continue;
  /* prueba fina con 2 círculos por coche */const ca=circles(A),cb=circles(B);for(const p of ca)for(const q of cb){const ex=q[0]-p[0],ez=q[1]-p[1],d=Math.hypot(ex,ez),R2=p[2]+q[2];if(d>=R2||d<1e-4)continue;const nx=ex/d,nz=ez/d,pen=R2-d;const ma=CARS[A.type].mass,mb=CARS[B.type].mass,t=ma+mb;
   A.x-=nx*pen*mb/t;A.z-=nz*pen*mb/t;B.x+=nx*pen*ma/t;B.z+=nz*pen*ma/t;const rv=(B.vx-A.vx)*nx+(B.vz-A.vz)*nz;if(rv<0){const j=-(1.4)*rv/(1/ma+1/mb);A.vx-=j*nx/ma;A.vz-=j*nz/ma;B.vx+=j*nx/mb;B.vz+=j*nz/mb;const imp=-rv;
    if(imp>4){damageVeh(A,(imp-4)*14);damageVeh(B,(imp-4)*14);if(A===P.car||B===P.car){sfx('crash',Math.min(1,imp/18));shake(Math.min(.5,imp/30));const O=A===P.car?B:A;if(O.type==='patrulla'&&O.driver)crime(1,O.x,O.z);if(O.ai&&O.driver==='ai'){O.angry=(O.angry||0)+1;O.horn=1}}}
    if(A.parked)A.parked=false;if(B.parked)B.parked=false}}}}}
function circles(V){const C=CARS[V.type],f=fwdOf(V.yaw),r=C.w*.55,o=Math.max(0,C.l/2-r);if(C.l>11){const n=Math.ceil(C.l/(r*2.2)),out=[];for(let k=0;k<n;k++){const t=-o+2*o*k/(n-1);out.push([V.x+f[0]*t,V.z+f[1]*t,r])}return out}return[[V.x+f[0]*o,V.z+f[1]*o,r],[V.x-f[0]*o,V.z-f[1]*o,r]]}

/* ---------------- TRÁFICO (IA por la cuadrícula) ---------------- */
const laneOff=(C)=>hwLine(C)?(Math.random()<.5?2.1:5.9):2.8;
function lineExists(axis,C,s){return axis==='z'?lineX(C,s):lineZ(C,s)}
function aiPos(A){const off=A.off;return axis2xz(A.axis,A.C,A.s,A.dir,off)}
function axis2xz(axis,C,s,dir,off){return axis==='z'?[C-off*dir,s]:[s,C+off*dir]}
function axisYaw(axis,dir){return axis==='z'?(dir>0?PI:0):(dir>0?-PI/2:PI/2)}
function nodeLit(axis,C,N){const x=axis==='z'?C:N,z=axis==='z'?N:C;const p=placeAt(x,z);return p&&(p.type==='city'||p.type==='town')}
function spawnTraffic(px,pz){/* elige una calle cercana fuera de la vista */
 for(let t=0;t<6;t++){const ang=Math.random()*TAU,d=90+Math.random()*130;const x=px+Math.cos(ang)*d,z=pz+Math.sin(ang)*d;const axis=Math.random()<.5?'z':'x';
  const C=axis==='z'?Math.round(x/100)*100:Math.round(z/100)*100;const s=axis==='z'?z:x;if(!lineExists(axis,C,s))continue;const cx=axis==='z'?C:s,cz=axis==='z'?s:C;
  if(!CHUNKS.get(ck(Math.floor(cx/CH),Math.floor(cz/CH))))continue;
  const vd=[Math.sin(P.camYaw)*-1,-Math.cos(P.camYaw)];const tx=cx-px,tz=cz-pz;if((tx*vd[0]+tz*vd[1])/Math.hypot(tx,tz)>.45&&d<170)continue;
  const dir=Math.random()<.5?1:-1;const off=laneOff(C);const p=placeAt(cx,cz);
  let type=pickTraffic(p);const[x2,z2]=axis2xz(axis,C,s,dir,off);if(VEH.some(V=>dist2(V.x,V.z,x2,z2)<100))continue;
  const V=newVeh(type,x2,z2,axisYaw(axis,dir),{driver:'ai',lights:true});V.ai={axis,C,s,dir,off,v:0,tv:hwLine(C)&&!p?22+Math.random()*6:11+Math.random()*4,turn:null};V.ped=CIV[Math.random()*CIV.length|0];return V}}
function updateTraffic(V,dt){const A=V.ai;const C=CARS[V.type];
 if(A.turn){const T2=A.turn;T2.t+=Math.max(A.v,3)*dt/T2.len;const t=Math.min(1,T2.t);const a=1-t;const x=a*a*T2.p0[0]+2*a*t*T2.p1[0]+t*t*T2.p2[0],z=a*a*T2.p0[1]+2*a*t*T2.p1[1]+t*t*T2.p2[1];
  const dx=2*a*(T2.p1[0]-T2.p0[0])+2*t*(T2.p2[0]-T2.p1[0]),dz=2*a*(T2.p1[1]-T2.p0[1])+2*t*(T2.p2[1]-T2.p1[1]);V.yaw=Math.atan2(-dx,-dz);V.x=x;V.z=z;
  if(t>=1){A.axis=T2.axis;A.C=T2.C;A.dir=T2.dir;A.s=T2.s;A.off=T2.off;A.turn=null}}
 else{/* avanzar por el carril */
  let tv=A.tv;if(V.angry)tv*=1.25;const N=A.dir>0?Math.floor(A.s/100+1e-6)*100+100:Math.ceil(A.s/100-1e-6)*100-100;const toN=(N-A.s)*A.dir;
  /* ¿hay cruce en N? */const crossR=A.axis==='z'?lineZ(N,A.C+50):lineX(N,A.C+50),crossL=A.axis==='z'?lineZ(N,A.C-50):lineX(N,A.C-50),ahead=lineExists(A.axis,A.C,N+A.dir*50);
  const hwc=(crossR||crossL)?HWOF(N):0;
  if(!A.plan||A.plan.N!==N){const opts=[];if(ahead)opts.push('s','s','s');if(crossR)opts.push('r');if(crossL)opts.push('l');if(!opts.length)opts.push('u');A.plan={N,o:opts[Math.random()*opts.length|0]}}
  /* semáforo */
  if((crossR||crossL)&&nodeLit(A.axis,A.C,N)&&!A.plan.go&&!V.flee){const st=tlState(A.axis==='z'?'A':'B');const stopAt=toN-(hwc+3.5);if(st!==2&&stopAt>0&&stopAt<25){tv=Math.min(tv,Math.max(0,stopAt-1)*.9);if(stopAt<1.5)tv=0}else if(stopAt<0)A.plan.go=true}
  /* distancia al de enfrente */
  for(const W of VEH){if(W===V||W.burnt&&false)continue;const dx=W.x-V.x,dz=W.z-V.z;const f=fwdOf(V.yaw);const along=dx*f[0]+dz*f[1];if(along<=0||along>22)continue;const lat=Math.abs(dx*f[1]-dz*f[0]);if(lat>1.8)continue;tv=Math.min(tv,Math.max(0,(along-7)*.9))}
  /* jugador o peatón delante */
  {const f=fwdOf(V.yaw);const tx=P.car?P.car.x:P.x,tz=P.car?P.car.z:P.z;const dx=tx-V.x,dz=tz-V.z,along=dx*f[0]+dz*f[1],lat=Math.abs(dx*f[1]-dz*f[0]);if(along>0&&along<14&&lat<2){tv=Math.min(tv,Math.max(0,(along-5)*.8));if(along<9&&V.horn<=0){V.horn=-3;if(dist2(V.x,V.z,P.x,P.z)<900)sfx('horn',.5)}}}
  for(const p of PEDS){if(p.dead||!p.crossing)continue;const f=fwdOf(V.yaw);const dx=p.x-V.x,dz=p.z-V.z,along=dx*f[0]+dz*f[1];if(along>0&&along<12&&Math.abs(dx*f[1]-dz*f[0])<2.2)tv=Math.min(tv,Math.max(0,(along-4)*.8))}
  A.v=lerp(A.v,tv,1-Math.exp(-dt*(tv<A.v?3:1.2)));A.s+=A.v*A.dir*dt;V.brake=tv<A.v-1;
  const[x,z]=aiPos(A);V.x=x;V.z=z;V.yaw=axisYaw(A.axis,A.dir);
  /* comenzar giro */
  const toN2=(N-A.s)*A.dir;if(toN2<hwc+3.4&&toN2>0){const o=A.plan.o;if(o==='r'||o==='l'||o==='u'||!ahead){const turnR=o==='r'||(!ahead&&crossR&&o!=='l');
    /* derecha según dirección: eje z dir+1 (sur) → derecha = -x */
    let naxis=A.axis==='z'?'x':'z',ndir;if(o==='u'){naxis=A.axis;ndir=-A.dir}else if(A.axis==='z')ndir=(turnR?-1:1)*A.dir;else ndir=(turnR?1:-1)*A.dir;
    const nC=o==='u'?A.C:N,noff=laneOff(nC);const ns=o==='u'?N:(A.axis==='z'?(A.C+(A.C-aiPos(A)[0]>0?0:0)):A.C);
    let p2;if(o==='u'){p2=axis2xz(naxis,nC,N-A.dir*(hwc+2),ndir,noff)}else{const sOut=(A.axis==='z'?A.C:A.C)+ndir*(HWOF(A.C)+2);p2=axis2xz(naxis,nC,sOut,ndir,noff)}
    const p0=[V.x,V.z];const p1=o==='u'?[(p0[0]+p2[0])/2+fwdOf(V.yaw)[0]*6,(p0[1]+p2[1])/2+fwdOf(V.yaw)[1]*6]:(A.axis==='z'?[p0[0],p2[1]]:[p2[0],p0[1]]);
    const len=Math.hypot(p1[0]-p0[0],p1[1]-p0[1])+Math.hypot(p2[0]-p1[0],p2[1]-p1[1]);const sNew=naxis==='z'?p2[1]:p2[0];
    A.turn={p0,p1,p2,t:0,len:Math.max(4,len),axis:naxis,C:nC,dir:ndir,s:sNew,off:noff};A.plan=null}}}
 V.y=groundY(V.x,V.z);V.pitch=0;V.roll=0;V.horn-=dt;V.wrot+=A.v*dt/.34;
 if(!lineExists(A.axis,A.C,A.s)&&!A.turn){V.ai=null;V.parked=true;V.vx=V.vz=0}}

/* ---------------- PEATONES ---------------- */
function newPed(T2,x,z,o={}){const p={T:T2,x,z,y:groundY(x,z),h:Math.random()*TAU,hp:o.hp||100,state:o.state||'walk',kind:o.kind||'civ',ph:Math.random()*6,spd:1.2+Math.random()*.5,flash:0,t:0,dead:false,deadT:0,wep:o.wep||null,shootT:1+Math.random(),target:null,crossing:false,id:Math.random(),car:null,mission:o.mission||null,vy:0,talk:o.talk||null};PEDS.push(p);return p}
function walkRectOf(x,z){const C=CHUNKS.get(ck(Math.floor(x/CH),Math.floor(z/CH)));return C&&!C.lod?C.walk:null}
function spawnPeds(px,pz){const pl=placeAt(px,pz,100);if(!pl||pl.type==='peak')return;const want=Math.round(((pl.type==='city'?(OPT.perf?18:30):pl.type==='port'?10:14)+(pl.type==='air'?-10:0))*(isDay()?1.35:1));
 let civ=0;for(const p of PEDS)if(p.kind==='civ'&&!p.dead)civ++;if(civ>=want)return;
 for(let t=0;t<4;t++){const a=Math.random()*TAU,d=35+Math.random()*85;const x=px+Math.cos(a)*d,z=pz+Math.sin(a)*d;const W=walkRectOf(x,z);if(!W)continue;
  const side=Math.random()*4|0,u=Math.random();const sx=side<2?lerp(W[0],W[1],u):side===2?W[0]:W[1],sz=side>=2?lerp(W[2],W[3],u):side===0?W[2]:W[3];
  const gang=placeAt(sx,sz)?.type==='port'&&Math.random()<.45;const p=newPed(gang?(Math.random()<.5?GANGT:GANGT2):CIV[Math.random()*CIV.length|0],sx,sz,{kind:gang?'gang':'civ',wep:gang?(Math.random()<.6?'pistol':'smg'):null,hp:gang?120:100});p.rect=W;p.dir=Math.random()<.5?1:-1;p.y=W[4];return}}
function pedNextCorner(p){const W=p.rect;const cs=[[W[0],W[2]],[W[1],W[2]],[W[1],W[3]],[W[0],W[3]]];let k=0,bd=1e9;for(let i=0;i<4;i++){const d=dist2(p.x,p.z,cs[i][0],cs[i][1]);if(d<bd){bd=d;k=i}}
 if(bd<1){/* en la esquina: sigue o cruza */if(Math.random()<.22){const c=cs[k];const ox=c[0]===W[0]?-1:1,oz=c[1]===W[2]?-1:1;const across=Math.random()<.5?[c[0]+ox*(c[0]===W[0]?(c[0]-Math.floor(c[0]/CH)*CH)*2+0:((Math.floor(c[0]/CH)+1)*CH-c[0])*2),c[1]]:[c[0],c[1]+oz*(c[1]===W[2]?(c[1]-Math.floor(c[1]/CH)*CH)*2:((Math.floor(c[1]/CH)+1)*CH-c[1])*2)];
   const NW=walkRectOf(across[0],across[1]);if(NW){p.cross=across;p.crossing=true;p.rect=NW;return across}}
  k=(k+p.dir+4)%4}else{/* ve a la esquina siguiente en el sentido de marcha */const onX=Math.abs(p.z-W[2])<.6||Math.abs(p.z-W[3])<.6;if(onX){const zz=Math.abs(p.z-W[2])<.6?W[2]:W[3];return[p.dir>0?(zz===W[2]?W[1]:W[0]):(zz===W[2]?W[0]:W[1]),zz]}const xx=Math.abs(p.x-W[0])<.6?W[0]:W[1];return[xx,p.dir>0?(xx===W[0]?W[2]:W[3]):(xx===W[0]?W[3]:W[2])]}
 return cs[k]}
function updatePed(p,dt){p.flash=Math.max(0,p.flash-dt*4);if(p.dead){p.deadT+=dt;return}
 p.t-=dt;let tx=null,tz=null,spd=0;const dP=Math.sqrt(dist2(p.x,p.z,P.x,P.z));
 if(p.state==='walk'){if(!p.goal||dist2(p.x,p.z,p.goal[0],p.goal[1])<.25){if(p.crossing&&p.goal){p.crossing=false}p.goal=p.rect?pedNextCorner(p):null}if(p.goal){tx=p.goal[0];tz=p.goal[1];spd=p.spd*(1+.5*WX.k)/* con lluvia caminan más rápido */}
  if(p.talk&&dP<4){tx=null;spd=0;p.h=lerp(p.h,Math.atan2(P.x-p.x,P.z-p.z),.1)}}
 else if(p.state==='idle'){spd=0}
 else if(p.state==='flee'){const a=Math.atan2(p.x-p.fx,p.z-p.fz)+Math.sin(clk+p.id*9)*.4;tx=p.x+Math.sin(a)*5;tz=p.z+Math.cos(a)*5;spd=5.4;if(p.t<0){p.state='walk';p.goal=null}}
 else if(p.state==='fight'){/* policía o pandilla contra el jugador */const tgt=P.car||P;const d=Math.sqrt(dist2(p.x,p.z,tgt.x,tgt.z));p.h=Math.atan2(tgt.x-p.x,tgt.z-p.z);
  if(p.kind==='cop'&&P.wanted===0){p.state='walk';p.goal=null}
  else if(d>(p.wep&&!(p.kind==='cop'&&P.wanted<=1)?16:1.4)){tx=tgt.x;tz=tgt.z;spd=d>30?5.2:3.6}
  /* con 1 estrella la policía solo intenta arrestarte, no dispara */
  if(p.kind==='cop'&&P.wanted<=1){}
  else if(p.wep&&d<38){p.shootT-=dt;if(p.shootT<=0){p.shootT=(WEAPONS.find(w=>w.id===p.wep).rate)*(p.wep==='smg'?3:1.8)*(p.kind==='cop'?1.6:1)+Math.random()*.8;npcShoot(p,tgt)}}
  else if(!p.wep&&d<1.5){p.shootT-=dt;if(p.shootT<=0){p.shootT=1;if(!P.car){hurtPlayer(6);sfx('punch')}}}
  if(p.kind==='cop'&&P.wanted===1&&!P.car&&d<1.6&&WEAPONS[P.wep].melee&&!P.dead){busted();}}
 if(tx!==null&&spd>0){const want=Math.atan2(tx-p.x,tz-p.z);p.h+=angDiff(want,p.h)*Math.min(1,dt*8);const d=Math.sqrt(dist2(p.x,p.z,tx,tz));const st=Math.min(d,spd*dt);p.x+=Math.sin(p.h)*st;p.z+=Math.cos(p.h)*st}
 /* empuje contra paredes */
 if(spd>2){for(const s of solidsNear(p.x,p.z)){if(s[4]<p.y+.5)continue;const qx=clamp(p.x,s[0],s[1]),qz=clamp(p.z,s[2],s[3]);const dx=p.x-qx,dz=p.z-qz,d2=dx*dx+dz*dz;if(d2<.09&&d2>1e-6){const d=Math.sqrt(d2);p.x=qx+dx/d*.3;p.z=qz+dz/d*.3}}}
 p.y=lerp(p.y,groundY(p.x,p.z),.3);
 const amp=spd>0?Math.min(.85,spd*.28):0;p.amp=lerp(p.amp||0,amp,.2);p.ph+=dt*(spd>3?11:6.2)*(spd>0?1:0)}
function alarmPeds(x,z,r=30){for(const p of PEDS){if(p.dead||p.kind!=='civ'||p.mission)continue;if(dist2(p.x,p.z,x,z)<r*r){p.state='flee';p.fx=x;p.fz=z;p.t=6+Math.random()*5;p.goal=null;if(Math.random()<.15)sfx('scream',.5)}}
 for(const V of VEH)if(V.ai&&V.driver==='ai'&&dist2(V.x,V.z,x,z)<r*r)V.angry=1}
function killPed(p,how,fx0,fz0){if(p.dead)return;p.dead=true;p.hp=0;p.deadT=0;p.state='dead';p.amp=0;fx('blood',p.x,p.y+.03,p.z,1.6+Math.random(),40);
 if(how==='car'||how==='boom'){const a=Math.atan2(p.x-fx0,p.z-fz0);p.x+=Math.sin(a)*2;p.z+=Math.cos(a)*2}
 if(p.kind==='cop')crime(2,p.x,p.z);else if(p.kind==='civ')crime(1,p.x,p.z,true);
 if(p.wep&&Math.random()<.85)dropPickup(p.x,p.z,'gun',p.wep);if(Math.random()<.4)dropPickup(p.x+.5,p.z,'cash',null,10+Math.random()*40|0);
 if(p.mission&&p.mission.onDeath)p.mission.onDeath(p);alarmPeds(p.x,p.z,25)}
function hitPed(p,dmg,fromX,fromZ){if(p.dead)return;p.hp-=dmg;p.flash=1;if(p.hp<=0)killPed(p,'shot',fromX,fromZ);else if(p.kind==='civ'&&!p.mission){p.state='flee';p.fx=fromX;p.fz=fromZ;p.t=8}else if(p.kind==='gang'||p.kind==='cop'){p.state='fight'}}

/* ---------------- RECOGIBLES ---------------- */
const PICKS=[];const pickGeo=new THREE.BoxGeometry(.5,.25,.5);
function dropPickup(x,z,kind,wep,amount){const g=new THREE.Group();const story=kind==='tape'||kind==='key';const m=kind==='gun'?PICKM.gun:kind==='cash'?PICKM.cash:kind==='hp'?PICKM.hp:story?PICKM.tapeL:PICKM.gun;g.add(new THREE.Mesh(kind==='gun'&&GUN[wep]?GUN[wep]:pickGeo,kind==='gun'?GUNM:m));
 const gl=new THREE.Mesh(new THREE.PlaneGeometry(1.6,1.6),kind==='cash'||kind==='key'?PICKM.glowY:story?PICKM.glowT:PICKM.glowG);if(story)g.scale.setScalar(1.6);gl.rotation.x=-PI/2;gl.position.y=-.65;g.add(gl);if(kind==='gun')g.scale.setScalar(2.2);
 scene.add(g);const p={g,x,z,y:groundY(x,z)+.7,kind,wep,amount:amount||0,t:0,life:kind==='cash'?40:60,perm:story};PICKS.push(p);return p}
function updatePicks(dt){for(let i=PICKS.length-1;i>=0;i--){const k=PICKS[i];k.t+=dt;k.g.position.set(k.x-ORG.x,k.y+Math.sin(clk*2+k.x)*.1,k.z-ORG.z);k.g.rotation.y=clk*1.6;
  if(!P.car&&!P.dead&&dist2(P.x,P.z,k.x,k.z)<2.6&&Math.abs(P.y-k.y)<2.5){if(k.kind==='gun'){giveWeapon(k.wep,(WEAPONS.find(w=>w.id===k.wep).clip||10)*2);toast(`<b>${WEAPONS.find(w=>w.id===k.wep).n}</b> recogida`)}else if(k.kind==='cash'){P.money+=k.amount;toast(`<b>+$${k.amount}</b>`);sfx('cash')}else if(k.kind==='hp'){P.hp=100;toast('<b>Salud</b> al máximo')}else if(k.kind==='armor'){P.ar=100;toast('<b>Chaleco</b> puesto')}else if(k.onPick){k.onPick(k)}sfx('pick');k.t=k.life+1;k.perm=false}
  if(k.t>k.life&&!k.perm){scene.remove(k.g);PICKS.splice(i,1)}}}
function giveWeapon(id,ammo){const k=WEAPONS.findIndex(w=>w.id===id);P.ammo[id]=(P.ammo[id]||0)+ammo;if(WEAPONS[P.wep].melee)P.wep=k}

/* ---------------- COMBATE ---------------- */
const DYNL=[];function flashLight(x,y,z,c,r,life){DYNL.push({x,y,z,c,r,life,t:0})}
function rayAABB(ox,oy,oz,dx,dy,dz,s,maxT){let t0=0,t1=maxT;const b=[[s[0],s[1],ox,dx],[0,s[4],oy,dy],[s[2],s[3],oz,dz]];for(const[a,c,o,d]of b){if(Math.abs(d)<1e-8){if(o<a||o>c)return-1;continue}let ta=(a-o)/d,tb=(c-o)/d;if(ta>tb)[ta,tb]=[tb,ta];t0=Math.max(t0,ta);t1=Math.min(t1,tb);if(t0>t1)return-1}return t0}
function raycast(ox,oy,oz,dx,dy,dz,maxT,ignore){let best={t:maxT,kind:null};
 for(const s of solidsNear(ox+dx*maxT*.5,oz+dz*maxT*.5).concat(maxT>60?solidsNear(ox,oz):[])){const t=rayAABB(ox,oy,oz,dx,dy,dz,s,best.t);if(t>=0&&t<best.t)best={t,kind:'wall'}}
 /* suelo */for(let t=1;t<best.t;t+=2){const gy=groundY(ox+dx*t,oz+dz*t);if(oy+dy*t<gy){best={t,kind:'ground'};break}}
 for(const p of PEDS){if(p===ignore||p.dead)continue;const cx=p.x-ox,cz=p.z-oz;const t=cx*dx+cz*dz;if(t<0||t>best.t)continue;const hx=ox+dx*t-p.x,hz=oz+dz*t-p.z,hy=oy+dy*t;if(hx*hx+hz*hz<.16&&hy>p.y&&hy<p.y+1.9)best={t,kind:'ped',p,head:hy>p.y+1.55}}
 for(const V of VEH){if(V===ignore||V===P.car&&ignore==='player')continue;const cs=circles(V);for(const c of cs){const cx=c[0]-ox,cz=c[1]-oz;const t=cx*dx+cz*dz;if(t<0||t>best.t)continue;const hx=ox+dx*t-c[0],hz=oz+dz*t-c[1],hy=oy+dy*t;if(hx*hx+hz*hz<c[2]*c[2]&&hy>V.y&&hy<V.y+CARS[V.type].h)best={t,kind:'veh',V}}}
 return best}
function playerShoot(){const W=WEAPONS[P.wep];if(P.shootT>0)return;
 if(W.melee){P.shootT=W.rate;P.punchT=.25;sfx('swing');for(const p of PEDS){if(p.dead)continue;const d=Math.sqrt(dist2(p.x,p.z,P.x,P.z));if(d>1.9)continue;const a=Math.abs(angDiff(Math.atan2(p.x-P.x,p.z-P.z),P.yaw));if(a<.9){hitPed(p,W.dmg,P.x,P.z);sfx('punch');if(p.kind==='civ'&&!p.mission&&Math.random()<.3){p.state='fight';p.wep=null}if(p.kind==='cop')crime(1,P.x,P.z);else if(Math.random()<.3)crime(.3,P.x,P.z,true);break}}return}
 if((P.ammo[W.id]||0)<=0){sfx('click');P.shootT=.3;return}P.ammo[W.id]--;P.shootT=W.rate;
 const cp=camera.position;const dir=new THREE.Vector3();camera.getWorldDirection(dir);let ox=cp.x+ORG.x,oy=cp.y,oz=cp.z+ORG.z;
 /* auto-apuntado suave (táctil y mando) */const tgt=autoTarget(isTouch||padOn()?14:4);if(tgt){const ty=tgt.y+1.25;dir.set(tgt.x-ox,ty-oy,tgt.z-oz).normalize();P.lockT=.3}
 {const sk=S.camDist||0;ox+=dir.x*sk;oy+=dir.y*sk;oz+=dir.z*sk}S.stats.shots++;
 const mz=[P.x+Math.sin(P.yaw)*.6+Math.cos(P.yaw)*.25,P.y+1.4,P.z+Math.cos(P.yaw)*.6-Math.sin(P.yaw)*.25];fx('flash',mz[0],mz[1],mz[2],.8,.06);flashLight(mz[0],mz[1],mz[2],[2.2,1.6,.8],9,.07);sfx(W.snd);
 for(let k=0;k<(W.pellets||1);k++){const s=W.spread;const dx=dir.x+(Math.random()-.5)*s*2,dy=dir.y+(Math.random()-.5)*s*2,dz=dir.z+(Math.random()-.5)*s*2;const l=Math.hypot(dx,dy,dz);
  const h=raycast(ox,oy,oz,dx/l,dy/l,dz/l,W.range+8,'player');const ex=ox+dx/l*h.t,ey=oy+dy/l*h.t,ez=oz+dz/l*h.t;if(k===0)tracer(mz,[ex,ey,ez]);
  if(h.kind==='ped'){hitPed(h.p,W.dmg*(h.head?2.2:1),P.x,P.z);if(h.p.kind==='cop')crime(1,P.x,P.z);else if(h.p.kind==='civ')crime(.5,P.x,P.z,true);sfx('hit')}
  else if(h.kind==='veh'){damageVeh(h.V,W.dmg*3.5);fx('spark',ex,ey,ez,.18,.5,(Math.random()-.5)*4,3,(Math.random()-.5)*4);if(h.V.type==='patrulla'&&h.V.driver)crime(1,P.x,P.z);if(h.V.mission&&h.V.mission.onHit)h.V.mission.onHit(h.V)}
  else if(h.kind){fx('spark',ex,ey,ez,.15,.35,(Math.random()-.5)*3,2,(Math.random()-.5)*3)}
  if(h.kind!=='ped')for(const t of TARGETS)if(!t.dead&&dist2(ex,ez,t.x,t.z)<t.r*t.r&&Math.abs(ey-t.y)<t.r+1){t.hp-=W.dmg;fx('spark',ex,ey,ez,.3,.5,0,3,0);if(t.hp<=0){t.dead=true;t.onDead&&t.onDead(t)}}}
 alarmPeds(P.x,P.z,40);heardShot(P.x,P.z)}
function autoTarget(deg){const cp=camera.position;const dir=new THREE.Vector3();camera.getWorldDirection(dir);let best=null,bs=deg*PI/180;const ox=cp.x+ORG.x,oz=cp.z+ORG.z;
 for(const p of PEDS){if(p.dead||p.kind==='civ'&&!p.mission&&p.state!=='fight'&&deg>6)continue;const dx=p.x-ox,dy=p.y+1.2-cp.y,dz=p.z-oz;const d=Math.hypot(dx,dy,dz);if(d>50||d<1)continue;const a=Math.acos(clamp((dx*dir.x+dy*dir.y+dz*dir.z)/d,-1,1));if(a<bs){bs=a;best=p}}
 for(const t of TARGETS){if(t.dead)continue;const dx=t.x-ox,dy=t.y-cp.y,dz=t.z-oz;const d=Math.hypot(dx,dy,dz);if(d>60)continue;const a=Math.acos(clamp((dx*dir.x+dy*dir.y+dz*dir.z)/d,-1,1));if(a<bs){bs=a;best={x:t.x,y:t.y-1.25,z:t.z}}}return best}
function npcShoot(p,tgt){const W=WEAPONS.find(w=>w.id===p.wep);const d=Math.sqrt(dist2(p.x,p.z,tgt.x,tgt.z));const mz=[p.x+Math.sin(p.h)*.6,p.y+1.4,p.z+Math.cos(p.h)*.6];
 const acc=clamp(.75-d/50,.12,.75)*.6*(P.car?.6:1)*(P.run&&!P.car?.7:1);const hit=Math.random()<acc;const ty=(P.car?P.car.y+1:P.y+1.2)+(hit?0:(Math.random()-.5)*2);const tx=tgt.x+(hit?0:(Math.random()-.5)*3),tz=tgt.z+(hit?0:(Math.random()-.5)*3);
 /* línea de visión contra edificios */const dx=tx-mz[0],dy=ty-mz[1],dz=tz-mz[2],L=Math.hypot(dx,dy,dz);for(const s of solidsNear((mz[0]+tx)/2,(mz[2]+tz)/2)){const t=rayAABB(mz[0],mz[1],mz[2],dx/L,dy/L,dz/L,s,L);if(t>=0&&t<L-1){tracer(mz,[mz[0]+dx/L*t,mz[1]+dy/L*t,mz[2]+dz/L*t]);fx('flash',mz[0],mz[1],mz[2],.6,.05);sfx(W.snd,.4);return}}
 tracer(mz,[tx,ty,tz]);fx('flash',mz[0],mz[1],mz[2],.6,.05);flashLight(mz[0],mz[1],mz[2],[2,1.4,.7],7,.06);sfx(W.snd,clamp(1-d/60,.15,.8));
 if(hit){if(P.car){damageVeh(P.car,W.dmg*1.6)}else hurtPlayer(W.dmg*.38)}}
function hurtPlayer(d){if(P.dead||P.god)return;if(P.ar>0){const a=Math.min(P.ar,d*.7);P.ar-=a;d-=a}P.hp-=d;P.flash=Math.min(1,P.flash+.4+d/60);if(P.hp<=0){P.hp=0;wasted()}}
/* objetivos destructibles (antenas, cajas de la misión) */
const TARGETS=[];

/* ---------------- BÚSQUEDA POLICIAL ---------------- */
function crime(level,x,z,needWitness){if(S.mode!=='play')return;let seen=!needWitness;if(needWitness){for(const p of PEDS)if(!p.dead&&dist2(p.x,p.z,x,z)<900){seen=true;break}for(const V of VEH)if(V.type==='patrulla'&&V.driver&&dist2(V.x,V.z,x,z)<3600)seen=true}
 if(!seen)return;P.heat+=level;const lv=P.heat<1?0:P.heat<5?1:P.heat<12?2:P.heat<22?3:P.heat<35?4:5;const nl=Math.max(P.wanted,lv);if(nl>P.wanted){P.wanted=Math.min(5,nl);sfx('siren1')}P.hideT=0;P.lastCrime=clk}
function heardShot(x,z){for(const p of PEDS)if((p.kind==='cop'||p.kind==='gang')&&!p.dead&&dist2(p.x,p.z,x,z)<1600){if(p.kind==='cop'&&P.wanted===0)crime(1,x,z);p.state='fight'}}
function setWanted(n){P.wanted=n;P.heat=[0,1,5,12,22,35][n];P.hideT=0}
let copSpawnT=0;
function updatePolice(dt){if(P.wanted<=0){for(const V of VEH)if(V.copChase){V.copChase=false;V.siren=false}return}
 const px=P.car?P.car.x:P.x,pz=P.car?P.car.z:P.z;let near=false,chasers=0;
 for(const V of VEH)if(V.copChase&&!V.burnt){chasers++;if(dist2(V.x,V.z,px,pz)<100*100)near=true}
 for(const p of PEDS)if(p.kind==='cop'&&!p.dead&&dist2(p.x,p.z,px,pz)<60*60)near=true;
 if(near){P.hideT=0}else{P.hideT+=dt;if(P.hideT>4+P.wanted*2.5){if(P.wanted>=3)news(['La policía perdió el rastro de un conductor después de una persecución por la ciudad. Siguen buscando.','Otra persecución sin detenidos esta madrugada. El comisario dice que todo está bajo control.'][Math.random()*2|0]);P.wanted=0;P.heat=0;toast('Perdiste a la <b>policía</b>');sfx('chime')}}
 copSpawnT-=dt;const want=[0,1,2,2,3,4][P.wanted];
 if(copSpawnT<=0&&chasers<want){copSpawnT=6;for(let t=0;t<8;t++){const a=Math.random()*TAU,d=110+Math.random()*60;const x=px+Math.cos(a)*d,z=pz+Math.sin(a)*d;const axis=Math.random()<.5?'z':'x';const C=axis==='z'?Math.round(x/100)*100:Math.round(z/100)*100;const s=axis==='z'?z:x;
   if(!lineExists(axis,C,s))continue;const cx=axis==='z'?C:s,cz=axis==='z'?s:C;if(!CHUNKS.get(ck(Math.floor(cx/CH),Math.floor(cz/CH))))continue;
   const V=newVeh('patrulla',cx,cz,Math.atan2(-(px-cx),-(pz-cz)),{driver:'cop',lights:true});V.copChase=true;V.siren=true;V.crew=2;break}}}
/* conducción de persecución: hacia el jugador, siguiendo calles en ciudad */
function updateChaser(V,dt){const tgt=V.chaseV||P.car||P;const tx=tgt.x,tz=tgt.z;let wx=tx,wz=tz;const d=Math.sqrt(dist2(V.x,V.z,tx,tz));const pl=placeAt(V.x,V.z);
 if(pl&&pl.type!=='peak'&&d>40){/* Manhattan: sigue la calle más cercana */const gx=Math.round(V.x/100)*100,gz=Math.round(V.z/100)*100;const onX=Math.abs(V.z-gz)<9,onZ=Math.abs(V.x-gx)<9;
  if(onX&&onZ){if(Math.abs(tx-V.x)>Math.abs(tz-V.z))wz=gz;else wx=gx}else if(onX){wz=gz;if(Math.abs(tx-V.x)<50)wx=Math.round(tx/100)*100}else if(onZ){wx=gx;if(Math.abs(tz-V.z)<50)wz=Math.round(tz/100)*100}}
 const want=Math.atan2(-(wx-V.x),-(wz-V.z));const da=angDiff(want,V.yaw);const vf=vFwdSpeed(V);let th=d<(V.chaseV||P.car?6:14)?(vf>1?-1:0):1,st=clamp(-da*2.2,-1,1);
 /* no atropellar a quien va a pie y no volar por la ciudad */const cap=(V.chaseV||P.car)?26+P.wanted*2:Math.max(3,(d-10)*.75);if(vf>cap)th=vf>cap+4?-1:0;
 if(V.stuck>1.2){th=-1;st=-st;V.stuck-=dt*.5;if(V.stuck>2.6)V.stuck=0}else if(th>0&&Math.abs(vf)<1.5)V.stuck+=dt;else V.stuck=Math.max(0,V.stuck-dt);
 if(Math.abs(da)>2.2&&d>14){th=-.8;st=-st}
 drivePhys(V,th,st,false,dt);vehCollide(V,dt);
 /* bajan a pie si el jugador está cerca y a pie */
 if(!V.chaseV&&!P.car&&d<16&&Math.abs(vf)<2&&V.crew>0&&!V.burnt){while(V.crew>0){V.crew--;const s=V.crew?1:-1;const cop=newPed(Math.random()<.5?COPT:COPT2,V.x+Math.cos(V.yaw)*s*1.6,V.z-Math.sin(V.yaw)*s*1.6,{kind:'cop',state:'fight',wep:P.wanted>=3?'smg':'pistol',hp:100})}V.copChase=false;V.driver=null;V.parked=true}}

/* ---------------- HELICÓPTERO (5 estrellas) ---------------- */
const HELI={g:new THREE.Group(),on:false,x:0,z:0,y:60,rot:null};{const B=MB(),N0=[0,0],DK=hex(0x1a1c24),WH=hex(0xe8e8ec),BL=hex(0x1a3ab8);mbox(B,0,0,0,1.8,1.7,4.2,WH,N0,{td:.8,tw:.9});mbox(B,0,-.2,-1.9,1.5,1.1,.6,hex(0x0c1024),N0);mbox(B,0,.25,3.6,.4,.4,3.6,WH,N0);mbox(B,0,.8,5.3,.1,1.2,.6,BL,N0);mbox(B,0,-.2,0,1.82,.3,4,BL,N0);for(const s of[-1,1])mbox(B,s*.9,-1.25,0,.1,.1,3.6,DK,N0);
 HELI.g.add(new THREE.Mesh(toGeo(B,'aX',2),mat({def:'#define VCOL'})));const R=MB();mbox(R,0,0,0,11,.06,.35,DK,N0);mbox(R,0,0,0,.35,.06,11,DK,N0);HELI.rot=new THREE.Mesh(toGeo(R,'aX',2),mat({def:'#define VCOL'}));HELI.rot.position.y=1.1;HELI.g.add(HELI.rot);
 const cone=new THREE.Mesh(new THREE.ConeGeometry(9,60,12,1,true),M.beam.clone());cone.material.uniforms.uOpacity.value=.16;cone.position.y=-31;HELI.g.add(cone);HELI.cone=cone;HELI.g.visible=false;scene.add(HELI.g)}
function updateHeli(dt){const want=P.wanted>=5&&S.mode==='play';const px=P.car?P.car.x:P.x,pz=P.car?P.car.z:P.z;
 if(want&&!HELI.on){HELI.on=true;HELI.x=px+120;HELI.z=pz+120;HELI.y=groundY(px,pz)+70}if(!want&&HELI.on){HELI.x+=dt*30;if(dist2(HELI.x,HELI.z,px,pz)>250*250)HELI.on=false}
 HELI.g.visible=HELI.on;if(!HELI.on)return;const tx=px+Math.sin(clk*.3)*14,tz=pz+Math.cos(clk*.3)*14;if(want){HELI.x=lerp(HELI.x,tx,1-Math.exp(-dt*.6));HELI.z=lerp(HELI.z,tz,1-Math.exp(-dt*.6))}HELI.y=lerp(HELI.y,groundY(px,pz)+38,1-Math.exp(-dt*.5));
 HELI.g.position.set(HELI.x-ORG.x,HELI.y,HELI.z-ORG.z);HELI.g.rotation.y=Math.atan2(px-HELI.x,pz-HELI.z)+PI;HELI.rot.rotation.y+=dt*30;const tilt=Math.atan2(HELI.y-groundY(px,pz),Math.max(1,Math.sqrt(dist2(HELI.x,HELI.z,px,pz))));HELI.cone.rotation.x=0;
 if(want&&P.wanted>=5&&Math.random()<dt*.4)npcShoot({x:HELI.x,y:HELI.y-2,z:HELI.z,h:0,wep:'rifle'},P.car||P);
 flashLight(px,groundY(px,pz)+6,pz,[.9,.95,1.1],16,.05)}

/* ---------------- LA CIUDAD VIVE SOLA: a veces la policía persigue a otro coche ---------------- */
let chaseT=120+Math.random()*90,AMB=null;
function ambientChase(dt){if(AMB){AMB.t-=dt;const{F,C}=AMB;const gone=VEH.indexOf(F)<0||VEH.indexOf(C)<0;
  /* si el coche quedó atorado, la patrulla lo detuvo */AMB.st=(F.ai&&F.ai.v<1.5)?(AMB.st||0)+dt:0;
  if(gone||AMB.t<=0||AMB.st>4||F.burnt||C.burnt||P.wanted>0){if(VEH.indexOf(C)>=0){C.chaseV=null;C.siren=false}if(VEH.indexOf(F)>=0){F.flee=false;if(F.ai)F.ai.tv=F.ai.tv0||12}AMB=null}return}
 chaseT-=dt;if(chaseT>0)return;chaseT=150+Math.random()*120;
 if(P.wanted>0||MS||JOB)return;const t=P.car||P;const pl=placeAt(t.x,t.z);if(!pl||pl.type!=='city')return;
 let F=null;for(const V of VEH){if(!V.ai||V.ai.turn||V.driver!=='ai'||V.type==='bus'||V.type==='patrulla')continue;const d=dist2(V.x,V.z,t.x,t.z);if(d>60*60&&d<160*160){F=V;break}}if(!F)return;
 const f=fwdOf(F.yaw);const cx=F.x-f[0]*24,cz=F.z-f[1]*24;
 const C=newVeh('patrulla',cx,cz,F.yaw,{driver:'cop',lights:true});C.siren=true;C.chaseV=F;C.crew=2;
 F.flee=true;F.ai.tv0=F.ai.tv;F.ai.tv=22;AMB={F,C,t:55}}
