/* =====================================================================
   WORLD: 60 x 60 km condado, generado por código y cargado por trozos
   ===================================================================== */
const WMAX=30000,CH=100,HW_SP=6000;
const ORG={x:0,z:0};                       // origen flotante (precisión en el móvil)
const sstep=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
function ih(x,z,s=0){let h=(x|0)*374761393+(z|0)*668265263+s*1442695041;h=(h^(h>>>13))*1274126177;h^=h>>>16;return(h>>>0)/4294967296}
function vn(x,z,s=0){const xi=Math.floor(x),zi=Math.floor(z),xf=x-xi,zf=z-zi,u=xf*xf*(3-2*xf),v=zf*zf*(3-2*zf);
 const a=ih(xi,zi,s),b=ih(xi+1,zi,s),c=ih(xi,zi+1,s),d=ih(xi+1,zi+1,s);return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v}
function fbm(x,z,o,s=0){let t=0,a=.5,f=1,n=0;for(let i=0;i<o;i++){t+=vn(x*f,z*f,s+i)*a;n+=a;a*=.5;f*=2.03}return t/n}
function ridge(x,z){let t=0,a=.5,f=1;for(let i=0;i<4;i++){t+=(1-Math.abs(vn(x*f,z*f,9+i)*2-1))*a;a*=.5;f*=2.1}return t}

/* ---------- lugares ---------- */
const PLACES=[
 {id:'lumen',name:'CIUDAD TECOLOTE',x:0,z:0,r:2500,type:'city'},
 {id:'puerto',name:'PUERTO CENIZA',x:24600,z:0,r:1200,type:'port'},
 {id:'pino',name:'PUEBLO PINO',x:-12000,z:-12000,r:600,type:'town'},
 {id:'sal',name:'VILLA SAL',x:-18000,z:18000,r:600,type:'town',desert:1},
 {id:'costa',name:'COSTA NEÓN',x:24800,z:18000,r:800,type:'town',beach:1},
 {id:'aero',name:'AERÓDROMO SAL',x:-24000,z:24000,r:800,type:'air'},
 {id:'aicm',name:'AEROPUERTO INTERNACIONAL TECOLOTE',x:3000,z:-500,r:500,type:'airport',short:'AEROPUERTO',below:1},
 {id:'sierra',name:'ANTENA DE SIERRA MORADA',x:-6000,z:-27000,r:300,type:'peak'},
 {id:'soles',name:'ZONA ARQUEOLÓGICA LOS SOLES',x:6400,z:6400,r:260,type:'peak'},
 {id:'c1',name:'CRUCE DEL PINO',x:12000,z:-12000,r:100,type:'stop'},
 {id:'c2',name:'PARADOR LUNA',x:-6000,z:12000,r:100,type:'stop'},
 {id:'c3',name:'CRUCE NORTE',x:6000,z:-18000,r:100,type:'stop'},
 {id:'c4',name:'PARADOR OESTE',x:-24000,z:0,r:100,type:'stop'},
 {id:'c5',name:'CRUCE SUR',x:6000,z:24000,r:100,type:'stop'},
 {id:'c6',name:'PARADOR DEL MAR',x:18000,z:-18000,r:100,type:'stop'}];
const coastX=z=>25700+600*Math.sin(z*.0011)+350*Math.sin(z*.0031+1);
const desertW=(x,z)=>sstep(-3000,-9000,x)*sstep(5000,10000,z);
function hN(x,z){
 let h=fbm(x*.00042,z*.00042,3)*80-22+fbm(x*.0016+7,z*.0016,2,5)*14;
 const m=sstep(-9000,-17500,z);if(m>0)h+=m*(140+ridge(x*.00028,z*.00028)*430);
 const d=desertW(x,z);if(d>0)h=lerp(h,6+fbm(x*.0022,z*.0022,2,3)*12,d*.75);
 h=Math.max(h,.6);
 const cx=coastX(z);if(x>cx-1600){h=lerp(h,1.2,sstep(cx-1600,cx-250,x));if(x>cx-120)h=lerp(1.2,-9,sstep(cx-120,cx+60,x))}
 return h}
for(const p of PLACES){p.e=Math.max(1.5,hN(p.x,p.z));if(p.type==='peak')p.e=hN(p.x,p.z)}
/* el aeropuerto está pegado a la ciudad: misma altura, sin escalón en la orilla */
PLACES.find(p=>p.id==='aicm').e=PLACES[0].e;
function placeAt(x,z,m=0){for(const p of PLACES)if(Math.abs(x-p.x)<=p.r+m&&Math.abs(z-p.z)<=p.r+m)return p;return null}
const isOcean=(x,z)=>x>coastX(z)-60;
function hwLine(v){return v%HW_SP===0&&Math.abs(v)<=WMAX-HW_SP}
/* calle a lo largo de x = X cerca de z (tramo de 100 m) */
function lineX(X,zm){if(hwLine(X)){const q=placeAt(X,zm);if(q&&q.type==='airport'&&zm<q.z+q.r-420)return 0}if(hwLine(X)&&Math.abs(zm)<WMAX-400&&!isOcean(X,zm))return hwLine(X)&&!placeAt(X,zm)?2:1;if(X%100)return 0;const p=placeAt(X,zm);if(p&&p.type==='airport')return 0;return p&&p.type!=='peak'&&!isOcean(X+40,zm)?1:0}
function lineZ(Z,xm){if(hwLine(Z)&&Math.abs(xm)<WMAX-400&&!isOcean(xm+60,Z))return hwLine(Z)&&!placeAt(xm,Z)?2:1;if(Z%100)return 0;const p=placeAt(xm,Z);if(p&&p.type==='airport')return 0;return p&&p.type!=='peak'&&!isOcean(xm+40,Z)?1:0}
const HWOF=v=>hwLine(v)?8:6;
function H(x,z){
 let h=hN(x,z);
 const X=Math.round(x/HW_SP)*HW_SP,Z=Math.round(z/HW_SP)*HW_SP,dx=Math.abs(x-X),dz=Math.abs(z-Z);
 if(dx<70||dz<70){let hr,d;if(dx<dz){hr=hN(X,z);d=dx}else{hr=hN(x,Z);d=dz}h=lerp(h,hr,1-sstep(10,70,d))}
 for(const p of PLACES){const ox=Math.max(0,Math.abs(x-p.x)-p.r),oz=Math.max(0,Math.abs(z-p.z)-p.r);if(ox<450&&oz<450){const od=Math.hypot(ox,oz);if(od<450)h=lerp(h,p.e,1-sstep(0,450,od))}}
 return h}
function biome(x,z){if(x>coastX(z)-320)return'beach';if(desertW(x,z)>.45)return'desert';if(z<-14500)return'mount';return fbm(x*.0009,z*.0009,2,21)>.5?'forest':'field'}
function zoneName(x,z){const p=placeAt(x,z,150);if(p)return p.name;if(x>coastX(z)-400)return'COSTA ESTE';const b=biome(x,z);return{desert:'DESIERTO DE SAL',mount:'SIERRA MORADA',forest:'BOSQUE DEL PINO',field:'LLANOS DEL TECOLOTE',beach:'COSTA ESTE'}[b]}

/* ---------- texturas nuevas ---------- */
T.sand=flat('#8a7656',900,['#6e5c42','#a89070','#7a6a4c'],.55);
T.rock=flat('#5a5258',900,['#3e383e','#7a7078','#4a4448'],.6,g=>{g.strokeStyle='#2e2a30';for(let i=0;i<5;i++){g.beginPath();g.moveTo(sr()*64,sr()*64);g.lineTo(sr()*64,sr()*64);g.stroke()}});
T.water=tex(64,64,g=>{g.fillStyle='#0a1240';g.fillRect(0,0,64,64);for(let i=0;i<70;i++){g.fillStyle=sr()<.5?'#18245e':'#2a3a8a';g.fillRect(sr()*64|0,sr()*64|0,4+sr()*8|0,1)}});
T.concrete=flat('#7a7a80',600,['#5e5e66','#9a9aa2'],.4,g=>{g.fillStyle='#55555c';g.fillRect(0,0,64,1);g.fillRect(0,0,1,64)});
T.roll=tex(32,32,g=>{g.fillStyle='#8a8e96';g.fillRect(0,0,32,32);for(let y=0;y<32;y+=3){g.fillStyle='#5e626a';g.fillRect(0,y,32,1)}speck(g,32,32,60,['#6a5040','#4a4a52'],.5)});
T.cont=tex(32,32,g=>{g.fillStyle='#b8b8b8';g.fillRect(0,0,32,32);for(let x=0;x<32;x+=4){g.fillStyle='#7a7a7a';g.fillRect(x,0,1,32)}speck(g,32,32,80,['#6a4030','#5a5a5a'],.45)});
function signTex(w,h,bg,fg,t1,t2,acc){return tex(w,h,(g)=>{g.fillStyle=bg;g.fillRect(0,0,w,h);if(acc){g.fillStyle=acc;g.fillRect(0,0,w,2);g.fillRect(0,h-2,w,2)}txt(g,t1,w/2,t2?h*.38:h/2,w-8,`bold ${Math.round(h*(t2?.36:.55))}px ${SANS}`,fg);if(t2)txt(g,t2,w/2,h*.76,w-8,`bold ${Math.round(h*.22)}px ${SANS}`,fg)},false)}
T.sTaller=signTex(192,40,'#1a1a1a','#ffc72c','TALLER LA GRÚA','DESGUACE · 24 H','#ffc72c');
T.sPinta=signTex(160,40,'#e8e8e8','#1e4fd8','PINTA Y LISTO','PINTURA EXPRÉS $100','#d0202a');
T.sArm=signTex(192,40,'#1a0a0a','#e8e8e8','ARMERÍA EL PLOMO','DEFENSA PERSONAL','#b8121a');
T.sHosp=signTex(160,32,'#f4f4f4','#c01818','HOSPITAL GENERAL',null,'#c01818');
T.sPol=signTex(160,32,'#14205a','#f4f4f4','COMISARÍA',null,'#f2c94c');
T.sMotel=signTex(128,40,'#3a0a3a','#ff6ad8','MOTEL','ESTRELLA · HAY CUARTOS','#40e0ff');
T.sBus=signTex(160,32,'#1e4fd8','#ffffff','ESTACIÓN CENTRAL',null,'#f2c94c');
T.sRadio=signTex(96,24,'#2a0a3a','#c8a8ff','88.8',null,null);
T.hwSign=tex(128,48,(g,w,h)=>{g.fillStyle='#14603a';g.fillRect(0,0,w,h);g.strokeStyle='#e8f0e8';g.lineWidth=2;g.strokeRect(3,3,w-6,h-6);txt(g,'TECOLOTE',w/2,16,w-16,`bold 15px ${SANS}`,'#f4f4f4');txt(g,'PUERTO · SIERRA',w/2,34,w-16,`bold 11px ${SANS}`,'#d8e8d8')},false);
T.runway=tex(64,64,g=>{g.fillStyle='#2e2e34';g.fillRect(0,0,64,64);speck(g,64,64,500,['#1e1e24','#44444c'],.5);g.fillStyle='#e8e8e0';g.fillRect(29,0,6,40)});
T.lattice=tex(32,32,g=>{g.clearRect(0,0,32,32);g.strokeStyle='#c8ccd4';g.lineWidth=2;g.strokeRect(1,1,30,30);g.beginPath();g.moveTo(0,0);g.lineTo(32,32);g.moveTo(32,0);g.lineTo(0,32);g.stroke()});
add('sand',{map:T.sand});add('rock',{map:T.rock});add('concrete',{map:T.concrete});add('roll',{map:T.roll});
M.water=mat({map:T.water,emit:.35});M.lattice=mat({map:T.lattice,alpha:.5,side:THREE.DoubleSide});
for(const c of[0xb8401a,0x1a5ab8,0x2a8a3a,0xc8a020,0x8a2a6a,0xd8d8d0])M['cont'+c]=mat({map:T.cont,color:c});
const CONTS=[0xb8401a,0x1a5ab8,0x2a8a3a,0xc8a020,0x8a2a6a,0xd8d8d0].map(c=>M['cont'+c]);
T.sAgencia=signTex(192,40,'#0a0a10','#ff3030','AUTOS DEL SOL','NUEVOS · SEMINUEVOS','#f2c22c');
T.sRopa=signTex(160,40,'#f4e8f0','#c8186a','LA PASARELA','ROPA · ESTILO','#c8186a');
T.sCasa=signTex(160,40,'#1a2a3a','#e8e8e8','DEPA DE DANI','DESCANSA Y GUARDA','#40e0ff');
T.sEstadio=signTex(256,40,'#0a2a14','#f2f2f2','ESTADIO TECOLOTE','CASA DE LOS DESVELADOS','#f2c22c');
T.sRuinas=signTex(192,40,'#3a2a1a','#f2d8a0','ZONA ARQUEOLÓGICA','LOS SOLES','#f2d8a0');
['sTaller','sPinta','sArm','sHosp','sPol','sMotel','sBus','sRadio','hwSign','sAgencia','sRopa','sCasa','sEstadio','sRuinas'].forEach(k=>M[k]=mat({map:T[k],emit:.85}));
M.runway=mat({map:T.runway});M.redBlink=mat({color:0xff2020,emit:1});M.cactus=mat({color:0x3a6a3a});M.fence=mat({map:T.wood,color:0x6a5a4a});
M.yLine=mat({color:0xd8b020,emit:.25});M.wLine=mat({color:0xd8d8d0,emit:.15});
/* semáforos globales: grupo A (calles norte-sur) y grupo B (este-oeste) */
const TLM={A:[mat({color:0xff2a1a,emit:.15}),mat({color:0xffb020,emit:.15}),mat({color:0x2aff8a,emit:1})],B:[mat({color:0xff2a1a,emit:1}),mat({color:0xffb020,emit:.15}),mat({color:0x2aff8a,emit:.15})]};
let tlClock=0;
function tlState(axis){const t=tlClock%22;return axis==='A'?(t<9?2:t<11?1:0):(t<11?0:t<20?2:1)}
function updateTLights(dt){tlClock+=dt;for(const k of['A','B']){const s=tlState(k);TLM[k].forEach((m,i)=>m.uniforms.uEmit.value=i===s?1:.12)}}

/* ---------- escritor rápido de geometría ---------- */
let BX=0,BZ0=0,BINS=null,LO=0,CUR=null;
function bin(m){let b=BINS.get(m);if(!b){b={p:[],n:[],u:[]};BINS.set(m,b)}return b}
function V(B,x,y,z,nx,ny,nz,u,v){B.p.push(x-BX,y,z-BZ0);B.n.push(nx,ny,nz);B.u.push(u,v)}
function Q4(m,ax,ay,az,bx,by,bz,cx,cy,cz,dx,dy,dz,nx,ny,nz,u0,v0,u1,v1){const B=bin(m);
 V(B,ax,ay,az,nx,ny,nz,u0,v0);V(B,bx,by,bz,nx,ny,nz,u1,v0);V(B,cx,cy,cz,nx,ny,nz,u1,v1);V(B,ax,ay,az,nx,ny,nz,u0,v0);V(B,cx,cy,cz,nx,ny,nz,u1,v1);V(B,dx,dy,dz,nx,ny,nz,u0,v1)}
const YL=[2,4,6.5,10,15];
/* pared vertical desde (x0,z0) a (x1,z1), normal = (-dz,0,dx) */
function wall(m,x0,z0,x1,z1,ya,yb,ts=.5,sh=4,sub=true){const L=Math.hypot(x1-x0,z1-z0);if(L<1e-4)return;const dx=(x1-x0)/L,dz=(z1-z0)/L,nx=-dz,nz=dx;
 const ns=sub&&!LO?Math.max(1,Math.ceil(L/sh)):Math.max(1,Math.ceil(L/40));const ys=[ya];if(sub&&!LO)for(const y of YL)if(y>ya+.3&&y<yb-.3)ys.push(y);ys.push(yb);
 for(let i=0;i<ns;i++){const a=i/ns*L,b=(i+1)/ns*L;for(let j=0;j<ys.length-1;j++){const y0=ys[j],y1=ys[j+1];
  Q4(m,x0+dx*a,y0,z0+dz*a,x0+dx*b,y0,z0+dz*b,x0+dx*b,y1,z0+dz*b,x0+dx*a,y1,z0+dz*a,nx,0,nz,a*ts,y0*ts,b*ts,y1*ts)}}}
function hquad(m,x0,z0,x1,z1,y,ts=.5,up=1){const u0=(x0-BX)*ts,u1=(x1-BX)*ts,v0=(z0-BZ0)*ts,v1=(z1-BZ0)*ts;
 if(up)Q4(m,x0,y,z1,x1,y,z1,x1,y,z0,x0,y,z0,0,1,0,u0,v1,u1,v0);else Q4(m,x0,y,z0,x1,y,z0,x1,y,z1,x0,y,z1,0,-1,0,u0,v0,u1,v1)}
function hplane(m,x0,z0,x1,z1,y,ts=.5,seg=4){const nx=Math.max(1,Math.ceil((x1-x0)/seg)),nz=Math.max(1,Math.ceil((z1-z0)/seg));
 for(let i=0;i<nx;i++)for(let j=0;j<nz;j++)hquad(m,x0+(x1-x0)*i/nx,z0+(z1-z0)*j/nz,x0+(x1-x0)*(i+1)/nx,z0+(z1-z0)*(j+1)/nz,y,ts)}
/* caja alineada (edificios) */
function bbox(m,x0,x1,z0,z1,y0,y1,ts=.5,sub=true,top=m){wall(m,x0,z1,x1,z1,y0,y1,ts,4,sub);wall(m,x1,z1,x1,z0,y0,y1,ts,4,sub);wall(m,x1,z0,x0,z0,y0,y1,ts,4,sub);wall(m,x0,z0,x0,z1,y0,y1,ts,4,sub);if(top)hquad(top,x0,z0,x1,z1,y1,ts)}
/* caja con giro (props) */
function boxR(m,cx,cy,cz,w,h,d,ry=0,ts=.5){const c=Math.cos(ry),s=Math.sin(ry),hw=w/2,hd=d/2,y0=cy-h/2,y1=cy+h/2;
 const P=(lx,lz)=>[cx+lx*c+lz*s,cz-lx*s+lz*c];const a=P(-hw,hd),b=P(hw,hd),e=P(hw,-hd),f=P(-hw,-hd);
 const W=(p,q,L)=>{const dx=(q[0]-p[0])/L,dz=(q[1]-p[1])/L;Q4(m,p[0],y0,p[1],q[0],y0,q[1],q[0],y1,q[1],p[0],y1,p[1],-dz,0,dx,0,0,L*ts,h*ts)};
 W(a,b,w);W(b,e,d);W(e,f,w);W(f,a,d);
 Q4(m,a[0],y1,a[1],b[0],y1,b[1],e[0],y1,e[1],f[0],y1,f[1],0,1,0,0,0,w*ts,d*ts)}
/* cilindro / cono vertical */
function cylY(m,x,y,z,rb,rt,h,n=6,ts=.5,rot=0){for(let i=0;i<n;i++){const a1=rot+i/n*TAU,a0=rot+(i+1)/n*TAU,am=(a0+a1)/2;const c0=Math.cos(a0),s0=Math.sin(a0),c1=Math.cos(a1),s1=Math.sin(a1);
 Q4(m,x+c0*rb,y,z+s0*rb,x+c1*rb,y,z+s1*rb,x+c1*rt,y+h,z+s1*rt,x+c0*rt,y+h,z+s0*rt,Math.cos(am),(rb-rt)/h*.6,Math.sin(am),i/n*rb*TAU*ts,0,(i+1)/n*rb*TAU*ts,h*ts)}}
/* calcomanía vertical: n = 'pz','nz','px','nx' */
function deco(n,c,a,y,w,h,m,off=.04){off+=.06;/* separadas de la pared para que no parpadeen a distancia */const hw=w/2,y0=y-h/2,y1=y+h/2;
 if(n==='pz')Q4(m,a-hw,y0,c+off,a+hw,y0,c+off,a+hw,y1,c+off,a-hw,y1,c+off,0,0,1,0,0,1,1);
 else if(n==='nz')Q4(m,a+hw,y0,c-off,a-hw,y0,c-off,a-hw,y1,c-off,a+hw,y1,c-off,0,0,-1,0,0,1,1);
 else if(n==='px')Q4(m,c+off,y0,a+hw,c+off,y0,a-hw,c+off,y1,a-hw,c+off,y1,a+hw,1,0,0,0,0,1,1);
 else Q4(m,c-off,y0,a-hw,c-off,y0,a+hw,c-off,y1,a+hw,c-off,y1,a-hw,-1,0,0,0,0,1,1)}
function glowQ(m,x,y,z,r){Q4(m,x-r,y,z+r,x+r,y,z+r,x+r,y,z-r,x-r,y,z-r,0,1,0,0,0,1,1)}
/* registro de lógica del trozo */
const solidW=(x0,x1,z0,z1,h=99)=>CUR.col.push([x0,x1,z0,z1,h]);
const LAMP_C=[1.25,.85,.45];
function lampAt(x,z,ry,y0){if(LO){cylY(M.pole,x,y0,z,.1,.1,6,4);return}
 boxR(M.pole,x,y0+3,z,.18,6,.18);const dx=Math.sin(ry)*1.4,dz=Math.cos(ry)*1.4;boxR(M.pole,x+dx/2,y0+5.9,z+dz/2,.12,.12,1.6,ry);boxR(M.dark,x+dx,y0+5.85,z+dz,.5,.18,.8,ry);
 boxR(M.lampE,x+dx,y0+5.74,z+dz,.4,.06,.6,ry);glowQ(M.pool,x+dx,y0+.05,z+dz,4.5);
 const n=10,r=2.3,hh=5.5,cx=x+dx,cz=z+dz,top=y0+5.7;for(let i=0;i<n;i++){const a0=(i+1)/n*TAU,a1=i/n*TAU;Q4(M.cone,cx+Math.cos(a0)*r,top-hh,cz+Math.sin(a0)*r,cx+Math.cos(a1)*r,top-hh,cz+Math.sin(a1)*r,cx,top,cz,cx,top,cz,0,1,0,0,0,1,1)}
 solidW(x-.15,x+.15,z-.15,z+.15)}
function treeAt(x,z,y0,s=1,seed=0){const h=(9+ih(x,z,seed)*6)*s;cylY(M.bark,x,y0,z,.3,.18,h*.45,5,.5);const n=LO?2:3+(ih(z,x,seed)*2|0);
 for(let i=0;i<n;i++){const t=i/n,r=lerp(2.6,.9,t)*s,ch=h*.42;cylY(M.needle,x,y0+h*.25+t*h*.62,z,r,0,ch,LO?5:7,.5,ih(x+i,z,4)*6)}
 if(!LO)solidW(x-.4,x+.4,z-.4,z+.4)}

/* ---------- luces de calle (función pura, para hornear entre vecinos) ---------- */
function streetLamps(i,j){const x0=i*CH,z0=j*CH,out=[];const p=placeAt(x0+50,z0+50);
 const wx=lineX(x0,z0+50),nz=lineZ(z0,x0+50);
 const lit=(px,pz)=>{const q=placeAt(px,pz,60);return q&&q.type!=='peak'};
 if(wx&&lit(x0,z0+50)){const hw=HWOF(x0);for(const zz of[25,75])out.push([x0+hw+1.2,H(x0,z0+zz),z0+zz,-PI/2])}
 if(nz&&lit(x0+50,z0)){const hw=HWOF(z0);for(const xx of[25,75])out.push([x0+xx,H(x0+xx,z0),z0+hw+1.2,PI])}
 if(hwLine(x0)&&hwLine(z0)&&!lit(x0,z0))out.push([x0+10,H(x0+10,z0+10),z0+10,PI*.75]);
 if(p&&p.type==='port')out.push([x0+60,p.e,z0+60,0]);
 if(p&&(p.type==='stop'))out.push([x0+70,p.e,z0+30,0]);
 return out}
function lampLights(i,j){const L=[];for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(const l of streetLamps(i+a,j+b)){const dx=Math.sin(l[3])*1.4,dz=Math.cos(l[3])*1.4;L.push([l[0]+dx,l[1]+5.4,l[2]+dz,LAMP_C,15])}return L}

/* ---------- horneado de luz por vértice (misma fórmula que el shader) ---------- */
/* luces del trozo en una cuadrícula de 10 m: cada vértice solo revisa las luces que le pueden llegar (mismo resultado, mucho más rápido) */
const LG={c:10,o:-60,n:22,cells:null,src:null};
function lightGrid(lights){if(LG.src===lights&&LG.len===lights.length&&LG.bx===BX&&LG.bz===BZ0)return LG.cells;const N=LG.n,cells=Array.from({length:N*N},()=>[]);
 for(const l of lights){const r=l[4],i0=Math.max(0,Math.floor((l[0]-BX-r-LG.o)/LG.c)),i1=Math.min(N-1,Math.floor((l[0]-BX+r-LG.o)/LG.c)),j0=Math.max(0,Math.floor((l[2]-BZ0-r-LG.o)/LG.c)),j1=Math.min(N-1,Math.floor((l[2]-BZ0+r-LG.o)/LG.c));
  for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++)cells[i*N+j].push(l)}
 LG.src=lights;LG.len=lights.length;LG.bx=BX;LG.bz=BZ0;LG.cells=cells;return cells}
function bakeBin(b,lights){const n=b.p.length/3,aL=new Float32Array(n*3);if(!lights.length)return aL;const cells=lightGrid(lights),N=LG.n;
 for(let k=0;k<n;k++){const px=b.p[k*3]+BX,py=b.p[k*3+1],pz=b.p[k*3+2]+BZ0,nx=b.n[k*3],ny=b.n[k*3+1],nz=b.n[k*3+2];let r=0,g=0,bl=0;
  const ci=Math.floor((b.p[k*3]-LG.o)/LG.c),cj=Math.floor((b.p[k*3+2]-LG.o)/LG.c);const L=ci>=0&&cj>=0&&ci<N&&cj<N?cells[ci*N+cj]:lights;
  for(const l of L){const dx=l[0]-px,dy=l[1]-py,dz=l[2]-pz;const d2=dx*dx+dy*dy+dz*dz;if(d2>=l[4]*l[4])continue;const dl=Math.sqrt(d2)+1e-4;let a=1-dl/l[4];a*=a;const f=a*(Math.max((nx*dx+ny*dy+nz*dz)/dl,0)*.75+.25);r+=l[3][0]*f;g+=l[3][1]*f;bl+=l[3][2]*f}
  aL[k*3]=r;aL[k*3+1]=g;aL[k*3+2]=bl}return aL}
function finishBins(group,lights){for(const[m,b]of BINS){if(!m)continue;if(!b.p.length)continue;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(b.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(b.n,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(b.u,2));
 const skip=m.uniforms.uAdd.value>.5||m.uniforms.uEmit.value>=1;if(!skip)g.setAttribute('aL',new THREE.BufferAttribute(bakeBin(b,lights),3));g.computeBoundingSphere();const me=new THREE.Mesh(g,m);me.matrixAutoUpdate=false;group.add(me)}}
