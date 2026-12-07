/* =====================================================================
   AVIONES, JETS, HELICÓPTEROS Y CARRITOS DEL AEROPUERTO (modelos)
   ===================================================================== */
function airGeo(type){const B=MB(),C=CARS[type],w=C.w,l=C.l,hl=l/2,S=C.s;const P=[1,0],N0=[0,0],E1=[0,1],E2=[0,2],E5=[0,5];
 const WHT=[1,1,1],GRY=hex(0x8a8a92),LG=hex(0xd0d2d8),BLK=hex(0x0a0a0c),DRK=hex(0x1a1b22),WIN=hex(0x1a2240),RED=hex(0xff2020),GRN=hex(0x20ff40),GOLD=hex(0xd8b040);
 const strut=(x,z,h,r=.18)=>{mbox(B,x,h/2,z,.12,h,.12,GRY,N0);mbox(B,x,r,z,.3,r*2,r*2,BLK,N0)};
 const wingS=(y,z,span,chord,th,sweep,col,x0=w/2,n=3,x=N0)=>{for(const s of[-1,1])for(let k=0;k<n;k++){const sw=(span/2-x0)/n,cx=s*(x0+sw*(k+.5));mbox(B,cx,y+k*th*.15,z+sweep*(k+.5)/n,sw*1.02,th,chord*(1-k*.22),col,x)}};
 if(S==='airliner'||S==='wide'||S==='bizjet'||S==='prop'){
  const biz=S==='bizjet',prop=S==='prop',g=prop?.9:biz?.9:w*.42,fy=g+w/2,span=C.span;
  /* fuselaje con nariz y cola afiladas */
  mbox(B,0,fy,-l*.03,w,w,l*.7,WHT,N0);
  mbox(B,0,fy-w*.04,-l*.43,w*.98,w*.92,l*.16,WHT,N0,{tw:.62,td:.45,oz:-l*.02});
  mbox(B,0,fy+w*.06,l*.41,w*.9,w*.8,l*.18,WHT,N0,{tw:.55,td:.5,oz:l*.03});
  mbox(B,0,fy-w*.5+.06,-l*.03,w*.96,.12,l*.66,LG,N0);
  /* cabina y ventanillas (se encienden con las luces) */
  for(const s of[-1,1])mbox(B,s*w*.22,fy+w*.26,-l*.46,w*.26,w*.18,.05,WIN,N0,{uvF:GL});
  for(const s of[-1,1]){mbox(B,s*(w/2+.01),fy+w*.14,-l*.04,.02,w*.13,l*(biz?.3:.62),hex(0xffe0a0),E5);mbox(B,s*(w/2+.015),fy-w*.12,-l*.03,.02,w*.12,l*.7,WHT,P)}
  if(prop){/* avioneta: ala arriba, hélice, tren fijo */
   wingS(fy+w*.55,-l*.08,span,l*.16,.14,0,WHT,w/2,2,P);for(const s of[-1,1])mbox(B,s*w*.55,fy+w*.1,-l*.07,.08,w*.9,.08,GRY,N0);
   mbox(B,0,fy,-hl-.05,.3,.3,.2,DRK,N0);mbox(B,0,fy,-hl-.18,.12,2.1,.04,BLK,N0);mbox(B,0,fy,-hl-.18,2.1,.12,.04,BLK,N0);
   mbox(B,0,fy+w*.85,hl-l*.07,.12,w*1.3,l*.14,WHT,P,{td:.5,oz:l*.03});wingS(fy+w*.15,hl-l*.06,span*.36,l*.1,.1,0,WHT,.2,1);
   strut(0,-l*.36,g);for(const s of[-1,1])strut(s*w*.7,-l*.02,g)}
  else{const ey=biz?fy+w*.1:fy-w*.55,eng=biz?w*.42:w*.4,er=biz?[[-1],[1]]:span>40?[[-1,.17],[1,.17],[-1,.34],[1,.34]]:[[-1,.18],[1,.18]];
   wingS(fy-w*.32,l*(biz?.06:.02),span,l*(biz?.15:.17),w*.1,l*(biz?.08:.1),LG);
   for(const[s,f]of er){const ex=biz?s*(w/2+eng*.5):s*span*f,ez=biz?l*.3:l*(.0+(f>.3?.06:0));mbox(B,ex,ey,ez,eng,eng,l*(biz?.12:.11),GRY,N0);mbox(B,ex,ey,ez-l*(biz?.06:.055)-.02,eng*.82,eng*.82,.04,BLK,N0);if(!biz)mbox(B,ex,ey+eng*.45,ez+l*.02,.15,eng*.3,l*.08,LG,N0)}
   const fin=w*(biz?1.3:1.55),fz=l*.43;mbox(B,0,fy+w*.4+fin/2,fz,.3,fin,l*.15,WHT,P,{td:.55,oz:l*.05});
   if(biz)wingS(fy+w*.4+fin,fz+l*.06,span*.38,l*.08,.1,l*.03,WHT,.15,1);else wingS(fy+w*.2,fz+l*.02,span*.36,l*.09,.12,l*.04,LG,w*.3,2);
   strut(0,-l*.36,g,.22);for(const s of[-1,1]){strut(s*w*(biz?.6:.9),l*.06,g,.3);if(S==='wide')strut(s*w*.9,l*.11,g,.3)}
   if(C.gold){mbox(B,0,fy+w*.5+.02,-l*.03,w*.3,.04,l*.6,GOLD,N0)}}
  /* luces: aterrizaje (blanca), puntas de ala roja y verde, cola */
  mbox(B,0,fy-w*.35,-hl+.2,.3,.2,.1,hex(0xfff0c0),E1);mbox(B,-span/2,fy-w*.2,l*.05,.2,.2,.3,RED,E5);mbox(B,span/2,fy-w*.2,l*.05,.2,.2,.3,GRN,E5);mbox(B,0,fy+w*.3,hl+.05,.2,.2,.1,hex(0xffffff),E2)}
 else if(S==='heli'||S==='heli2'){const big=S==='heli2',g=.55,cy=g+w*.55;
  mbox(B,0,cy,-l*.18,w,w*1.05,l*.38,WHT,P,{tw:.82,td:.7});mbox(B,0,cy+w*.05,-l*.36,w*.9,w*.8,l*.08,WIN,N0,{uvF:GL,uvS:GL,tw:.7,td:.4,oz:-.1});
  for(const s of[-1,1])mbox(B,s*(w/2+.01),cy+w*.15,-l*.16,.02,w*.35,l*.24,WIN,N0,{uvS:GL});
  mbox(B,0,cy+w*.1,l*.2,w*.32,w*.3,l*.5,WHT,P,{tw:.8});mbox(B,0,cy+w*.5,l*.46,.14,w*.9,l*.08,WHT,P,{td:.6,oz:.2});mbox(B,.12,cy+w*.55,l*.48,.04,w*.8,w*.15,DRK,N0);mbox(B,.12,cy+w*.55,l*.48,.04,w*.15,w*.8,DRK,N0);
  mbox(B,0,cy+w*.6,-l*.12,w*.5,w*.3,l*.2,GRY,N0);mbox(B,0,cy+w*.82,-l*.12,.2,.3,.2,DRK,N0);
  for(const s of[-1,1]){mbox(B,s*w*.48,.06,-l*.15,.1,.1,l*.5,GRY,N0);for(const z of[-l*.3,0])mbox(B,s*w*.45,g*.5,z,.06,g,.06,GRY,N0)}
  /* aspas quietas (las del jugador giran aparte) */
  const R=big?7:5;mbox(B,0,cy+w*.98,-l*.12,R*2,.04,.3,DRK,N0);mbox(B,0,cy+w*.98,-l*.12,.3,.04,R*2,DRK,N0);
  mbox(B,0,cy+w*.6,l*.4,.2,.2,.2,RED,E5);mbox(B,0,g,-l*.36,.3,.15,.1,hex(0xfff0c0),E1)}
 else if(S==='tug'){mbox(B,0,.55,0,w,.6,l,WHT,P);mbox(B,0,.95,l*.15,w*.8,.2,l*.4,DRK,N0);mbox(B,0,1.2,l*.3,w*.7,.5,.12,DRK,N0);mbox(B,0,1.7,0,w*.9,.06,l*.8,WHT,P);for(const s of[-1,1])for(const z of[-l*.35,l*.35])mbox(B,s*w*.45,1.15,z,.06,1.1,.06,GRY,N0);
  mbox(B,0,.55,-hl-.02,w*.6,.2,.05,hex(0xfff0c0),E1);mbox(B,0,.75,hl+.1,.4,.1,.3,GRY,N0);mbox(B,0,1.78,0,.3,.1,.3,hex(0xff8020),E5)}
 else if(S==='stairs'){mbox(B,0,.8,-l*.32,w,1.2,l*.36,WHT,P);mbox(B,0,1.75,-l*.38,w*.9,.7,l*.2,WIN,N0,{uvF:GL,uvS:GL});mbox(B,0,.45,0,w*.9,.3,l*.98,DRK,N0);
  for(let k=0;k<10;k++)mbox(B,0,.9+k*.28,-l*.05+k*.32,w*.6,.08,.32,LG,N0);for(const s of[-1,1])mbox(B,s*w*.32,2.3,l*.2,.05,.05,l*.6,GRY,N0);mbox(B,0,3.6,hl-.3,w*.7,.1,1,LG,N0);
  mbox(B,0,.8,-hl-.02,w*.6,.2,.05,hex(0xfff0c0),E1)}
 const wr=.35,body=toGeo(B,'car');const W=MB();mcylX(W,0,0,0,wr,.2,BLK,N0,6);const wheel=toGeo(W,'car');
 return{body,wheel,wheels:[],all:toGeo(B,'car'),wr}}

/* =====================================================================
   AEROPUERTO INTERNACIONAL TECOLOTE (5 x 5 km)
   ===================================================================== */
M.rwyW=mat({color:0xeef4ff,emit:1});M.rwyB=mat({color:0x3a6aff,emit:1});M.rwyR=mat({color:0xff3030,emit:1});M.rwyG=mat({color:0x30ff60,emit:1});
T.aeroS=tex(256,32,(g,w,h)=>{g.fillStyle='#4a1a8a';g.fillRect(0,0,w,h);g.fillStyle='#e8803a';g.fillRect(0,h-4,w,4);txt(g,'AEROPUERTO INTERNACIONAL TECOLOTE',w/2,14,w-12,`bold 15px ${SANS}`,'#ffffff')},false);M.aeroS=mat({map:T.aeroS,emit:.9});
T.aeroL=tex(128,32,(g,w,h)=>{g.fillStyle='#ffffff';g.fillRect(0,0,w,h);g.fillStyle='#6a2ab8';g.beginPath();g.arc(16,16,11,0,TAU);g.fill();g.fillStyle='#e8803a';g.beginPath();g.arc(13,14,3,0,TAU);g.arc(20,14,3,0,TAU);g.fill();txt(g,'AERO TECOLOTE',76,17,94,`bold 14px ${SANS}`,'#6a2ab8')},false);M.aeroL=mat({map:T.aeroL,emit:.8});
T.fbo=tex(128,32,(g,w,h)=>{g.fillStyle='#111';g.fillRect(0,0,w,h);g.strokeStyle='#d8b040';g.strokeRect(2,2,w-4,h-4);txt(g,'HANGARES DE LUJO',w/2,13,w-14,`bold 13px ${SANS}`,'#d8b040');txt(g,'JETS PRIVADOS · HALCÓN',w/2,25,w-20,`9px ${SANS}`,'#fff')},false);M.fbo=mat({map:T.fbo,emit:.85});
T.heliH=tex(32,32,g=>{g.clearRect(0,0,32,32);g.strokeStyle='#f2c22c';g.lineWidth=2;g.beginPath();g.arc(16,16,14,0,TAU);g.stroke();txt(g,'H',16,17,20,`bold 20px ${SANS}`,'#f2f2f2')},false);M.heliH=mat({map:T.heliH,alpha:.5,emit:.3});
T.glassA=tex(32,32,g=>{g.fillStyle='#6204a';g.fillRect(0,0,32,32);for(let x=0;x<32;x+=8){g.fillStyle='#3a5a9a';g.fillRect(x,0,1,32)}g.fillStyle='#2a3a6a';g.fillRect(0,15,32,2);for(let k=0;k<10;k++){g.fillStyle=sr()<.6?'#ffe0a0':'#a8c8ff';g.fillRect(sr()*30|0,sr()*30|0,3,3)}});M.glassA=mat({map:T.glassA,emit:.55});
/* halos de luz de pista (se ven de noche desde lejos) */
M.rwyGlow=mat({map:T.glow,color:0xfff0c0,add:1,opacity:.55});M.rwyGlowG=mat({map:T.glow,color:0x40ff70,add:1,opacity:.6});M.rwyGlowR=mat({map:T.glow,color:0xff3030,add:1,opacity:.6});M.twGlow=mat({map:T.glow,color:0x4070ff,add:1,opacity:.55});
const AIR={x:3000,z:-500,r:500};
/* zonas (coordenadas del mundo) · 1 km x 1 km, pegado al lado este de la ciudad */
const AZ={landS:-10,termF:-110,termB:-180,apron:[-330,-180],twA:[-360,-340],rw1:[-430,-390],twB:[-485,-465],rw2:[-560,-520],fbo:[-930,-600],x0:2530,x1:3470,tx0:2760,tx1:3340,gates:[2820,2940,3060,3180,3300]};
function airportChunk(p,i,j,E){const x0=i*CH,z0=j*CH,x1=x0+CH,z1=z0+CH,y=p.e;
 const clip=(a0,a1,b0,b1)=>{const A0=Math.max(a0,x0),A1=Math.min(a1,x1),B0=Math.max(b0,z0),B1=Math.min(b1,z1);return A1-A0>.01&&B1-B0>.01?[A0,A1,B0,B1]:null};
 const R=(m,a0,a1,b0,b1,yo,ts=.25,seg=25)=>{const c=clip(a0,a1,b0,b1);if(c)hplane(m,c[0],c[2],c[1],c[3],y+yo,ts,LO?100:seg);return c};
 const inX=x=>x>=x0&&x<x1,inZ=z=>z>=z0&&z<z1,inC=(x,z)=>inX(x)&&inZ(z);
 /* suelo: pasto en todo el trozo (sin las calles) */
 const gx0=x0+(E.w||0),gx1=x1-(E.e||0),gz0=z0+(E.n||0),gz1=z1-(E.s||0);hplane(M.grass,gx0,gz0,gx1,gz1,y,.25,LO?100:50);
 /* lado tierra: estacionamiento, banqueta de la terminal y la zona VIP (jets y helicóptero junto a la entrada) */
 {const c=R(M.lot,2705,3380,AZ.termF+10,AZ.landS,.05,.25,25);if(c&&!LO)for(let x=c[0]+3;x<c[1]-3;x+=3.2)for(const zz of[-30,-80])if(inZ(zz)&&sr()<.35)parked(x+1.6,zz,zz<-55?PI:0)}
 R(M.walk,AZ.tx0-60,AZ.tx1+40,AZ.termF,AZ.termF+10,.15,.5,10);
 {const c=R(M.concrete,2512,2700,-175,AZ.landS,.05,.25,25);if(c&&!LO&&inX(2600)&&inZ(-14)){boxR(M.pole,2592,y+2.5,-12,.4,5,.4);boxR(M.pole,2608,y+2.5,-12,.4,5,.4);boxR(M.fbo,2600,y+5.5,-12,18,4.5,.3);CUR.lights.push([2600,y+5,-20,[1.2,1,.7],24])}}
 /* terminal */
 {const c=clip(AZ.tx0,AZ.tx1,AZ.termB,AZ.termF);if(c){const h=16,yy=y+.15;
   wall(M.glassA,c[0],AZ.termF,c[1],AZ.termF,yy,yy+h*.75,.25,4,true);wall(M.concrete,c[0],AZ.termF,c[1],AZ.termF,yy+h*.75,yy+h,.25,4,false);
   wall(M.glassA,c[1],AZ.termB,c[0],AZ.termB,yy,yy+h*.6,.25,4,true);wall(M.concrete,c[1],AZ.termB,c[0],AZ.termB,yy+h*.6,yy+h,.25,4,false);
   if(c[0]===AZ.tx0)wall(M.concrete,AZ.tx0,AZ.termB,AZ.tx0,AZ.termF,yy,yy+h,.25,4,false);if(c[1]===AZ.tx1)wall(M.concrete,AZ.tx1,AZ.termF,AZ.tx1,AZ.termB,yy,yy+h,.25,4,false);
   hquad(M.roof,c[0],AZ.termB,c[1],AZ.termF,yy+h,.1);solidW(c[0],c[1],AZ.termB,AZ.termF,yy+h);
   if(!LO){for(let x=Math.ceil(c[0]/40)*40;x<c[1];x+=40)boxR(M.white,x,yy+h+1.2,(AZ.termB+AZ.termF)/2,18,2.4,AZ.termF-AZ.termB-6);
    boxR(M.concrete,(c[0]+c[1])/2,yy+5.5,AZ.termF+5,c[1]-c[0],.4,10);for(let x=Math.ceil(c[0]/25)*25;x<c[1];x+=25){boxR(M.pole,x,yy+2.75,AZ.termF+9,.4,5.5,.4);CUR.lights.push([x,yy+5,AZ.termF+6,[1.1,1,.85],16])}
    if(inX(3050))deco('pz',AZ.termF,3050,yy+h+4.5,80,10,M.aeroS,.1);
    for(const gx of AZ.gates){if(!inX(gx))continue;boxR(M.concrete,gx,yy+4.5,AZ.termB-22,3.2,3.2,44);boxR(M.dark,gx,yy+1.5,AZ.termB-40,.6,3,.6);boxR(M.lampE,gx,yy+6.4,AZ.termB-44,.4,.3,.4);deco('nz',AZ.termB,gx,yy+h*.75,8,2.2,M.aeroL,.08)}}}}
 /* torre de control */
 {const tx=3430,tz=-140;if(inC(tx,tz)){const yy=y+.1;cylY(M.concrete,tx,yy,tz,6,4.5,40,8);cylY(M.glassA,tx,yy+40,tz,9,10,6,8);cylY(M.roof,tx,yy+46,tz,10,6,2,8);boxR(M.redBlink,tx,yy+50,tz,.8,.8,.8);boxR(M.pole,tx,yy+49,tz,.2,4,.2);solidW(tx-6,tx+6,tz-6,tz+6,yy+48);CUR.lights.push([tx,yy+42,tz,[.6,1,.8],22])}}
 /* plataforma (apron), calles de rodaje y pistas */
 R(M.concrete,2512,3488,AZ.apron[0],AZ.apron[1],.05,.25,25);
 for(const[za,zb]of[AZ.twA,AZ.twB]){R(M.asph,AZ.x0,AZ.x1,za,zb,.05,.25,25);if(!LO){R(M.yLine,AZ.x0,AZ.x1,(za+zb)/2-.25,(za+zb)/2+.25,.1,1,100);for(let x=Math.ceil(x0/40)*40;x<x1;x+=40)if(x>AZ.x0&&x<AZ.x1)for(const zz of[za-.6,zb+.6])if(inZ(zz)){boxR(M.rwyB,x,y+.25,zz,.3,.3,.3);glowQ(M.twGlow,x,y+.15,zz,1.8)}}}
 for(const cx of[2600,3000,3400]){R(M.asph,cx-15,cx+15,AZ.twA[1],AZ.apron[0],.05,.25,25);R(M.asph,cx-15,cx+15,AZ.twB[1],AZ.rw1[0],.05,.25,25);R(M.asph,cx-15,cx+15,AZ.rw1[1],AZ.twA[0],.05,.25,25);R(M.asph,cx-15,cx+15,AZ.fbo[1],AZ.rw2[0],.05,.25,25);R(M.asph,cx-15,cx+15,AZ.rw2[1],AZ.twB[0],.05,.25,25)}
 for(const[za,zb,len0,len1]of[[...AZ.rw1,AZ.x0,AZ.x1],[...AZ.rw2,AZ.x0+70,AZ.x1]]){R(M.asph,len0,len1,za,zb,.05,.25,25);
  if(LO)continue;const zc=(za+zb)/2;for(let x=Math.ceil(x0/60)*60;x<x1;x+=60)if(x>len0+60&&x<len1-60&&inX(x))R(M.wLine,x,x+30,zc-.5,zc+.5,.1,1,100);
  R(M.wLine,len0,len1,za+2,za+2.6,.1,1,100);R(M.wLine,len0,len1,zb-2.6,zb-2,.1,1,100);
  for(const e of[len0,len1]){const s=e===len0?1:-1;for(let k=0;k<5;k++){const zz=za+6+k*6.4;R(M.wLine,Math.min(e+s*8,e+s*40),Math.max(e+s*8,e+s*40),zz,zz+3,.1,1,100)}
   if(inX(e))for(let zz=za;zz<=zb;zz+=5){boxR(e===len0?M.rwyG:M.rwyR,e,y+.3,zz,.5,.4,.5);glowQ(e===len0?M.rwyGlowG:M.rwyGlowR,e,y+.16,zz,2.6)}}
  if(inZ(za))for(let x=Math.ceil(x0/50)*50;x<x1;x+=50)if(x>=len0&&x<=len1){boxR(M.rwyW,x,y+.3,za-1,.4,.4,.4);boxR(M.rwyW,x,y+.3,zb+1,.4,.4,.4);glowQ(M.rwyGlow,x,y+.16,za-1,3.2);glowQ(M.rwyGlow,x,y+.16,zb+1,3.2)}}
 /* zona privada: avionetas, helipuertos, jets de millonario y hangares */
 R(M.concrete,2512,3488,AZ.fbo[0],AZ.fbo[1],.05,.25,25);
 for(let k=0;k<2;k++){const hx=3060+k*270,hz=-880;const c=clip(hx-110,hx+110,hz-40,hz+40);if(!c)continue;const h0=y+.1;
  bbox(M.metal,c[0],c[1],c[2],c[3],h0,h0+20,.25,true,M.roof);solidW(c[0],c[1],c[2],c[3],h0+20);if(!LO&&inX(hx)&&inZ(hz+40))deco('pz',hz+40,hx,h0+15,40,10,M.fbo,.08);if(!LO&&inX(hx))CUR.lights.push([hx,h0+12,hz+50,[1.2,1,.7],30])}
 {const hx=2700,hz=-880;const c=clip(hx-130,hx+130,hz-40,hz+40);if(c){const h0=y+.1;bbox(M.roll,c[0],c[1],c[2],c[3],h0,h0+16,.25,true,M.roof);solidW(c[0],c[1],c[2],c[3],h0+16)}}
 if(!LO)for(let k=0;k<5;k++){const hx=2560+k*60,hz=-650;if(inC(hx,hz)){glowQ(M.heliH,hx,y+.12,hz,9);CUR.lights.push([hx,y+4,hz,[1,1,.7],14])}}
 /* tanques de combustible */
 for(let k=0;k<3;k++){const fx=2900+k*30,fz=-960;if(inC(fx,fz)){cylY(M.white,fx,y,fz,12,12,10,10);solidW(fx-11,fx+11,fz-11,fz+11,y+10)}}
 /* barda perimetral (con hueco junto a la terminal para entrar caminando) */
 if(!LO){if(inX(2510))fenceLine(2510,Math.max(z0,-990),2510,Math.min(z1,-190),y);if(inX(3490))fenceLine(3490,Math.max(z0,-990),3490,Math.min(z1,-190),y);if(inZ(-990))fenceLine(Math.max(x0,2510),-990,Math.min(x1,3490),-990,y)}
 /* vehículos estacionados (aviones, helis, carritos) */
 AZ.gates.forEach((gx,g)=>{const big=g===2,gz=AZ.termB-(big?84:72);if(inC(gx,gz))CUR.park.push([gx,gz,PI,big?'tec777':'tec320']);if(inC(gx+26,AZ.termB-20))CUR.park.push([gx+26,AZ.termB-20,PI/2,['tug','escalera','turbosina','sigueme','tug'][g]])});
 for(const[vx,vz,t]of[[2560,-60,'halcon'],[2620,-60,'dorado'],[2660,-130,'colibri'],[2560,-140,'gavilan']])if(inC(vx,vz))CUR.park.push([vx,vz,PI,t]);
 for(let k=0;k<8;k++){const jx=3020+k*58,jz=-720;if(inC(jx,jz))CUR.park.push([jx,jz,PI,k%3===1?'dorado':'halcon'])}
 for(let k=0;k<5;k++){const hx=2560+k*60,hz=-650;if(inC(hx,hz))CUR.park.push([hx,hz,PI,k%3===2?'condorh':'colibri'])}
 for(let k=0;k<8;k++){const ax=2560+k*40,az=-760;if(inC(ax,az))CUR.park.push([ax,az,PI,'gavilan'])}
 for(let k=0;k<4;k++){const tx=2580+k*30,tz=-210;if(inC(tx,tz))CUR.park.push([tx,tz,k%2?0:PI,k%3?'tug':'sigueme'])}
 /* letrero de entrada */
 if(!LO&&inC(3050,-14)){boxR(M.pole,3035,y+5,-14,.6,10,.6);boxR(M.pole,3065,y+5,-14,.6,10,.6);boxR(M.aeroS,3050,y+9,-14,34,4.2,.4);CUR.lights.push([3050,y+8,-20,[1,.8,1],18])}
 /* postes de luz en la plataforma */
 if(!LO)for(const lz of[-186,-325,-605])for(let lx=Math.ceil(x0/120)*120;lx<x1;lx+=120)if(inZ(lz)&&lx>2520&&lx<3480){boxR(M.pole,lx,y+9,lz,.5,18,.5);boxR(M.lampE,lx,y+18,lz,2.4,.5,1.2);CUR.lights.push([lx,y+15,lz,[1.15,1,.8],40]);solidW(lx-.3,lx+.3,lz-.3,lz+.3,y+18)}}

/* =====================================================================
   VOLAR: avión (arcade) y helicóptero
   W / palanca arriba = acelerar y subir · S / palanca abajo = frenar y bajar · A/D = girar
   Espacio / botón SUBIR = sube · X / botón BAJAR = baja
   ===================================================================== */
const AIRB={dn:false};
const isAir=V=>!!(V&&CARS[V.type].air);
function airCrash(V,why){if(V.burnt)return;damageVeh(V,5000,'crash');V.fire=.2;if(V===P.car){shake(1);toast(why||'¡Te estrellaste!','Avión')}}
function airSolid(V,top){for(const s of solidsNear(V.x,V.z))if(s[4]>V.y+.5&&V.x>s[0]&&V.x<s[1]&&V.z>s[2]&&V.z<s[3])return s;return null}
function flyDrive(V,dt){const C=CARS[V.type],heli=C.air==='heli';let th=(K.KeyW||K.ArrowUp?1:0)-(K.KeyS||K.ArrowDown?1:0)-J.y+GP.acc-GP.brk,st=(K.KeyD||K.ArrowRight?1:0)-(K.KeyA||K.ArrowLeft?1:0)+crv(J.x)+crv(GP.x);
 th=clamp(th,-1,1);st=clamp(st,-1,1);const up=!!K.Space||touchHB||GP.hb?1:0,dn=K.KeyX||K.ControlLeft||AIRB.dn?1:0;if(P.dead||V.burnt||V.hp<=0){th=0;st=0}P.thr=th;
 const g=groundY(V.x,V.z);V.lights=true;V.ground=!V.fly;
 if(heli){const climb=up-dn;const f=fwdOf(V.yaw);const air=V.y>g+.4;
  const tv=climb*9-(air&&!climb?0:0);V.vy=lerp(V.vy||0,V.hp>0?tv:-14,1-Math.exp(-dt*2.2));
  if(air||climb>0){const sp=C.vmax*th;V.vx=lerp(V.vx,f[0]*sp,1-Math.exp(-dt*.9));V.vz=lerp(V.vz,f[1]*sp,1-Math.exp(-dt*.9));V.yaw-=st*1.3*dt;V.pitch=lerp(V.pitch,-th*.22,1-Math.exp(-dt*3));V.roll=lerp(V.roll,-st*.18,1-Math.exp(-dt*3))}
  else{V.vx*=Math.exp(-dt*4);V.vz*=Math.exp(-dt*4);V.yaw-=st*.6*dt;V.pitch=lerp(V.pitch,0,.2);V.roll=lerp(V.roll,0,.2)}
  V.x+=V.vx*dt;V.z+=V.vz*dt;V.y+=V.vy*dt;if(V.y>900)V.y=900;
  if(V.y<=g){if(V.vy<-12)airCrash(V,'Aterrizaste muy fuerte');V.y=g;V.vy=Math.max(0,V.vy);V.fly=false}else V.fly=V.y>g+.4;
  const s=airSolid(V);if(s){const sp=Math.hypot(V.vx,V.vz);if(sp>14)airCrash(V,'¡Chocaste con un edificio!');else{const L=[V.x-s[0],s[1]-V.x,V.z-s[2],s[3]-V.z],m=Math.min(...L),k=L.indexOf(m);if(m<4||V.y<s[4]-3){V.x+=[-1,1,0,0][k]*(m+.2);V.z+=[0,0,-1,1][k]*(m+.2);V.vx*=-.3;V.vz*=-.3}else{V.y=s[4];V.vy=Math.max(0,V.vy);V.fly=false}}}
  V.brake=false;V.rotor=(V.rotor||0)+dt*(V.hp>0?(V.fly||up?28:12):0)}
 else{let spd=V.spd||0;const f=fwdOf(V.yaw);
  if(!V.fly){/* en tierra: rodar como coche grande */
   if(th>0)spd+=C.acc*th*dt*(1-spd/C.vmax);else if(th<0)spd-=(spd>.5?C.acc*1.6:C.acc*.3)*-th*dt;else spd*=Math.exp(-dt*.12);spd=clamp(spd,-3,C.vmax);
   V.yaw-=st*.55*Math.min(1,Math.abs(spd)/4)/(1+Math.abs(spd)/30)*Math.sign(spd||1)*dt;V.pitch=lerp(V.pitch,0,.2);V.roll=lerp(V.roll,0,.2);
   const f2=fwdOf(V.yaw);V.vx=f2[0]*spd;V.vz=f2[1]*spd;V.x+=V.vx*dt;V.z+=V.vz*dt;V.y=g;V.vy=0;V.brake=th<0;
   if(spd>C.vr&&(th>.3||up)){V.fly=true;V.pitch=.1;V.y=g+.4;sfx('start',.5);if(V===P.car)toast('¡Despegaste!','Avión')}
   if(V===P.car&&spd>C.vr*.7&&spd<C.vr&&!V.vrHint){V.vrHint=1;toast('Sigue acelerando y sube para despegar','Avión')}
   const hit=vehCollide(V,dt);if(hit>4){spd*=.4}}
  else{const climb=clamp(th+up-dn,-1,1);let tp=climb*.38;if(spd<C.vr*.72)tp=Math.min(tp,-.25);if(V.y>880)tp=Math.min(tp,0);const alt=V.y-g;if(alt<35&&spd>=C.vr*.72)tp=Math.max(tp,-.07-alt*.009);
   /* ayuda para aterrizar: cerca del suelo nivela las alas y redondea la bajada */
   const low=alt<22&&V.vy<0;if(low)tp=Math.max(tp,-.04-alt*.006);const rTgt=low?-st*.75*clamp(alt/22,.25,1):-st*.75;
   V.pitch=lerp(V.pitch,tp,1-Math.exp(-dt*2.1));V.roll=lerp(V.roll,rTgt,1-Math.exp(-dt*(Math.abs(st)<.1?3.2:2.4)));V.yaw-=(st*.42+(-V.roll)*.12)*dt;
   const tgt=th<-.2||dn?C.vr*.9:C.vmax*(th>.2?1:.8);spd+=(tgt-spd)*.3*dt-Math.sin(V.pitch)*8*dt;spd=clamp(spd,0,C.vmax*1.15);
   const f2=fwdOf(V.yaw),cp=Math.cos(V.pitch);V.vx=f2[0]*spd*cp;V.vz=f2[1]*spd*cp;V.vy=Math.sin(V.pitch)*spd-(spd<C.vr*.72?(C.vr*.72-spd)*.6:0);
   V.x+=V.vx*dt;V.z+=V.vz*dt;V.y+=V.vy*dt;
   if(V.y<=g){if(V.pitch>-.3&&V.pitch<.35&&Math.abs(V.roll)<.55&&V.vy>-17){V.fly=false;V.y=g;V.vy=0;V.pitch=0;V.roll=0;sfx('crash',.25);shake(.2);if(V===P.car)toast('¡Aterrizaste!','Avión')}else{V.y=g;airCrash(V)}}
   if(airSolid(V))airCrash(V,'¡Chocaste con un edificio!');
   /* estelas en las puntas de las alas cuando vas rápido */
   if(spd>C.vr*1.25&&V===P.car){V.trT=(V.trT||0)-dt;if(V.trT<=0){V.trT=.045;const rr=[Math.cos(V.yaw),-Math.sin(V.yaw)],hw=(C.span||C.w*3)*.47;for(const sd of[-1,1])fx('smoke',V.x+rr[0]*hw*sd-f2[0]*2,V.y+.6+Math.sin(V.roll)*hw*sd*-1,V.z+rr[1]*hw*sd-f2[1]*2,.35,1.1)}}
   if(V.y<1&&isOcean(V.x,V.z)){V.sunk=true;airCrash(V,'Al agua…')}}
  V.spd=spd;V.wrot+=spd*dt/.35}
 V.x=clamp(V.x,-29500,29500);V.z=clamp(V.z,-29500,29500);V.ground=!V.fly;
 if(V.sunk&&V===P.car){exitCar(true);P.y=-.6}S.stats.km+=vSpeed(V)*dt/1000}
/* rotor que gira para el helicóptero del jugador */
const HROT=(()=>{const B=MB(),N0=[0,0],D=hex(0x1a1b22);mbox(B,0,0,0,1,.04,.32,D,N0);mbox(B,0,0,0,.32,.04,1,D,N0);const m=new THREE.Mesh(toGeo(B,'aX',2),mat({def:'#define VCOL',emit:.2}));m.visible=false;scene.add(m);return m})();
function airTick(dt){const V=P.car,a=isAir(V);
 const bd=$('#tDown');if(bd)bd.hidden=!(isTouch&&a);
 if(a&&CARS[V.type].air==='heli'&&!V.burnt){const C=CARS[V.type];const R=C.s==='heli2'?7:5;HROT.visible=true;HROT.scale.set(R*2,1,R*2);const f=fwdOf(V.yaw);const cy=.55+C.w*.55+C.w*1.0;
  HROT.position.set(V.x+f[0]*C.l*.12-ORG.x,V.y+cy,V.z+f[1]*C.l*.12-ORG.z);HROT.rotation.set(0,V.rotor||0,0)}else HROT.visible=false}
const AIRHELP=()=>isTouch?'Palanca arriba = acelera y sube · abajo = frena y baja · SUBIR/BAJAR para el helicóptero':'W acelera y sube · S frena y baja · A/D gira · Espacio sube · X baja';
/* aviones de Aero Tecolote que despegan y aterrizan solos (decorado) */
const AIRAMB=(()=>{const m=mat({map:CARATL,def:'#define CAR\n#define VCOL'});m.uniforms.uPaint.value.setHex(0x6a2ab8);m.uniforms.uL.value.set(1,0,0,0);
 const L=[0,1].map(()=>{const me=new THREE.Mesh(CARG.tec320.all,m);me.rotation.order='YXZ';me.visible=false;me.frustumCulled=false;scene.add(me);return{me,t:Math.random()*80,kind:0}});return L})();
function ambAirTick(dt){const near=dist2(P.x,P.z,AIR.x,AIR.z)<4000*4000;for(const a of AIRAMB){a.t+=dt;const T=80;if(!near){a.me.visible=false;continue}
 const k=a.t%T,dep=AIRAMB.indexOf(a)===0;let x,y,z,yaw,pitch=0;const g=AIRPORT_E();
 if(dep){/* despega hacia el este por la pista 1 */z=(AZ.rw1[0]+AZ.rw1[1])/2;yaw=-PI/2;if(k<18){x=AZ.x0+40+1.2*k*k;y=g}else{const u=k-18;x=AZ.x0+40+388.8+43*u;y=g+u*u*.8+u*2;pitch=Math.min(.28,.03+u*.03)}if(y>1000){a.me.visible=false;continue}}
 else{/* aterriza desde el este en la pista 2 */z=(AZ.rw2[0]+AZ.rw2[1])/2;yaw=PI/2;const tl=50;if(k<tl){x=AZ.x1-100+(tl-k)*50;y=g+(tl-k)*50*.055;pitch=.05}else{const u=Math.min(25,k-tl);x=AZ.x1-100-(50*u-u*u);y=g}}
 a.me.visible=true;a.me.position.set(x-ORG.x,y,z-ORG.z);a.me.rotation.set(pitch,yaw,0)}}
function AIRPORT_E(){const p=PLACES.find(q=>q.id==='aicm');return p.e}
