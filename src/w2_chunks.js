/* =====================================================================
   CONSTRUCCIÓN DE TROZOS (100 x 100 m)
   ===================================================================== */
const SPECIAL={'8,3':'taller','-3,1':'estacion','4,-5':'pinta','-5,-3':'armeria','2,-8':'rewind','-9,6':'hospital','10,8':'policia','1,2':'burger','-2,-2':'nite','5,6':'laund','0,0':'zocalo','-1,-1':'jardin','0,-1':'catedral','0,-12':'glorieta','-2,1':'mercado','3,5':'mercado','-14,9':'mercado','6,-2':'gas','-7,-6':'motel','-12,4':'gas','6,1':'agencia','-4,4':'ropa','-6,2':'casa','-15,-12':'estadio',
 /* puerto */'246,3':'polillas','242,-4':'gas',
 /* pueblos (relativos se resuelven abajo) */};
function townSpecial(p,i,j){const ci=Math.floor(p.x/CH),cj=Math.floor(p.z/CH),a=i-ci,b=j-cj;const k=a+','+b;
 return{'0,0':'zocalo','0,-1':'chapel','2,0':'gas','1,0':'burger','-1,0':'nite','0,1':'motel','-1,1':'rewind','1,1':'laund','-2,0':'jardin','1,-1':'mercado'}[k]||null}
const SHOPS=[['nite','wStore'],['burger','wMcd'],['rewind','wVid'],['laund','wLaund'],['gasm','wQuik']];
const BMATS=()=>[M.brick,M.brickD,M.brickT,M.plaster,M.stone,M.plasterBlue,M.siding,M.plasterG,M.plasterW];
const HCOLS=()=>[M.siding,M.sidingG,M.plasterW,M.plasterBlue,M.plasterG,M.woodP,M.lunaWall,M.laundWall];

function windows(n,c,a0,a1,y0,floors,lit=.25){if(LO&&floors<4)return;for(let f=0;f<floors;f++)for(let a=a0+1.5;a<=a1-1.5+.01;a+=3){const r=sr();const m=r>.95?(sr()<.5?M.winTV1:M.winTV2):r<lit*.75?M.winW:r<lit?M.winC:M.winD;if(LO&&m===M.winD)continue;deco(n,c,a,y0+f*3.2,1.1,1.6,m,.04);
 if(!LO&&sr()<.12&&f>0){const o=n==='pz'?[a,c+.3]:n==='nz'?[a,c-.3]:n==='px'?[c+.3,a]:[c-.3,a];boxR(M.silver,o[0],y0+f*3.2-1.05,o[1],n[1]==='z'?.7:.5,.45,n[1]==='z'?.5:.7)}}}
/* edificio: caja + cornisa + techo + ventanas + mugre */
function building(x0,x1,z0,z1,y,h,m,o={}){bbox(m,x0,x1,z0,z1,y,y+h,.5,true,M.roof);solidW(x0,x1,z0,z1,y+h);
 if(!LO){bbox(M.cornice,x0-.2,x1+.2,z0-.2,z1+.2,y+h,y+h+.4,0,false,M.dark);
  if(h>12&&sr()<.4){const cx=lerp(x0,x1,.3+sr()*.4),cz=lerp(z0,z1,.3+sr()*.4);cylY(M.woodD,cx,y+h+.4,cz,1.4,1.4,2.6,8);cylY(M.woodD,cx,y+h+3,cz,1.6,0,1,8);for(const[dx,dz]of[[-1,-1],[1,-1],[1,1],[-1,1]])boxR(M.dark,cx+dx,y+h-.2+.6,cz+dz,.12,1.2,.12)}
  for(let k=0;k<(h/12|0)+1;k++)boxR(M.silver,lerp(x0+2,x1-2,sr()),y+h+.75,lerp(z0+2,z1-2,sr()),1.6,.7,1.2)}
 const fl=Math.max(1,Math.floor((h-1)/3.2)),y0=y+(o.shop?5.4:2);const nf=o.shop?Math.max(0,fl-1):fl;
 for(const[n,c,a0,a1]of[['pz',z1,x0,x1],['nz',z0,x0,x1],['px',x1,z0,z1],['nx',x0,z0,z1]]){if(o.skip&&o.skip.includes(n))continue;windows(n,c,a0,a1,y0,nf,o.lit??.25);
  if(!LO){const w=a1-a0,a=(a0+a1)/2;deco(n,c,a,y+.9,w,1.8,M.grime,.015);deco(n,c,a,y+h-1.3,w,2.6,M.streak,.015)}}}
/* fachada de tienda en planta baja */
function shopFront(n,c,a,y,w,sign,win,awn){if(LO){if(win)deco(n,c,a,y+1.6,w*.8,2.4,M[win],.05);return}
 if(win)deco(n,c,a,y+1.6,w*.8,2.4,M[win],.05);if(sign)deco(n,c,a,y+4.4,Math.min(w*.9,12),2,M[sign],.08);
 if(awn){const o=n==='pz'?[0,1]:n==='nz'?[0,-1]:n==='px'?[1,0]:[-1,0];const px=n[1]==='z'?a:c+o[0]*1.1,pz=n[1]==='z'?c+o[1]*1.1:a;boxR(awn,px,y+3.3,pz,n[1]==='z'?w*.85:2.2,.25,n[1]==='z'?2.2:w*.85)}
 const lx=n[1]==='z'?a:c+(n==='px'?3:-3),lz=n[1]==='z'?c+(n==='pz'?3:-3):a;CUR.lights.push([lx,y+2.5,lz,[.9,.8,.55],9])}
function house(x,z,y,ry,seed){const w=9+sr()*3,d=8+sr()*2,two=sr()<.45,h=two?6.2:3.3,m=HCOLS()[sr()*8|0];const c=Math.cos(ry),s=Math.sin(ry);
 /* cuerpo alineado: usamos ry en múltiplos de 90° */
 const sw=Math.abs(s)>.5;const W=sw?d:w,D=sw?w:d;const x0=x-W/2,x1=x+W/2,z0=z-D/2,z1=z+D/2;
 bbox(m,x0,x1,z0,z1,y,y+h,.5,true,null);solidW(x0,x1,z0,z1,y+h);
 /* tejado a dos aguas */
 const rh=2.2;if(!sw){Q4(M.roof,x0-.4,y+h,z1+.4,x1+.4,y+h,z1+.4,x1+.4,y+h+rh,z,x0-.4,y+h+rh,z,0,.8,.6,0,0,W*.5,D*.3);Q4(M.roof,x1+.4,y+h,z0-.4,x0-.4,y+h,z0-.4,x0-.4,y+h+rh,z,x1+.4,y+h+rh,z,0,.8,-.6,0,0,W*.5,D*.3);
  Q4(m,x1,y+h,z1,x1,y+h,z0,x1,y+h+rh,z,x1,y+h+rh,z,1,0,0,0,0,D*.5,rh*.5);Q4(m,x0,y+h,z0,x0,y+h,z1,x0,y+h+rh,z,x0,y+h+rh,z,-1,0,0,0,0,D*.5,rh*.5)}
 else{Q4(M.roof,x1+.4,y+h,z1+.4,x1+.4,y+h,z0-.4,x,y+h+rh,z0-.4,x,y+h+rh,z1+.4,.6,.8,0,0,0,D*.5,W*.3);Q4(M.roof,x0-.4,y+h,z0-.4,x0-.4,y+h,z1+.4,x,y+h+rh,z1+.4,x,y+h+rh,z0-.4,-.6,.8,0,0,0,D*.5,W*.3);
  Q4(m,x0,y+h,z1,x1,y+h,z1,x,y+h+rh,z1,x,y+h+rh,z1,0,0,1,0,0,W*.5,rh*.5);Q4(m,x1,y+h,z0,x0,y+h,z0,x,y+h+rh,z0,x,y+h+rh,z0,0,0,-1,0,0,W*.5,rh*.5)}
 if(LO)return;
 /* frente: la cara que mira a ry */
 const n=Math.abs(c)>.5?(c>0?'pz':'nz'):(s>0?'px':'nx');const fc={pz:z1,nz:z0,px:x1,nx:x0}[n];const along=n[1]==='z'?x:z;
 deco(n,fc,along,y+1.05,1,2.1,M.woodD,.03);boxR(M.lampE,n[1]==='z'?along+.9:fc+(n==='px'?.1:-.1),y+2.4,n[1]==='z'?fc+(n==='pz'?.1:-.1):along+.9,.18,.25,.18);
 CUR.lights.push([n[1]==='z'?along:fc+(n==='px'?1.5:-1.5),y+2.6,n[1]==='z'?fc+(n==='pz'?1.5:-1.5):along,[1.1,.8,.45],6]);
 for(const k of[-1,1]){const r=sr();deco(n,fc,along+k*2.8,y+1.6,1.1,1.3,r<.45?M.winW:r<.6?M.winC:M.winD,.03);if(two)deco(n,fc,along+k*2.4,y+4.6,1.1,1.3,sr()<.35?M.winW:M.winD,.03)}
 for(const[nn,cc,a0,a1]of[['px',x1,z0,z1],['nx',x0,z0,z1],['pz',z1,x0,x1],['nz',z0,x0,x1]])if(nn!==n&&sr()<.6)deco(nn,cc,(a0+a1)/2,y+1.6,1.1,1.3,sr()<.3?M.winW:M.winD,.03)}
function fenceLine(xa,za,xb,zb,y){const L=Math.hypot(xb-xa,zb-za),n=Math.max(1,Math.round(L/2.4));for(let k=0;k<=n;k++){const t=k/n;boxR(M.fence,lerp(xa,xb,t),y+.55,lerp(za,zb,t),.12,1.1,.12)}
 const ry=Math.atan2(xb-xa,zb-za);boxR(M.fence,(xa+xb)/2,y+.85,(za+zb)/2,.06,.12,L,ry);boxR(M.fence,(xa+xb)/2,y+.4,(za+zb)/2,.06,.12,L,ry)}
function parked(x,z,yaw){CUR.park.push([x,z,yaw])}
function bench(x,z,y,ry){boxR(M.woodP,x,y+.45,z,1.6,.08,.45,ry);boxR(M.woodP,x,y+.75,z+(Math.abs(Math.cos(ry))>.5?-.2*Math.sign(Math.cos(ry)):0),1.6,.4,.06,ry);boxR(M.dark,x,y+.22,z,1.5,.44,.08,ry)}

/* ---------------- LOTES ---------------- */
function lotCity(p,i,j,L){const[lx0,lx1,lz0,lz1]=L,y=p.e+.15,cx=i*CH+50,cz=j*CH+50;const d=Math.max(Math.abs(cx-p.x),Math.abs(cz-p.z));
 const sp=SPECIAL[i+','+j]||(p.type==='town'?townSpecial(p,i,j):null);if(sp)return special(sp,p,L,y);
 const r=ih(i,j,77);
 if(p.type==='port')return lotPort(p,i,j,L,y);
 if(p.type==='air')return lotAir(p,i,j,L,y);
 if(r<.05){return special(r<.025?'jardin':'park',p,L,y)}
 if(r<.1){hplane(M.lot,lx0,lz0,lx1,lz1,y,.25,8);for(let x=lx0+4;x<lx1-3;x+=3.2){if(!LO){Q4(M.wLine,x,y+.02,lz0+11,x+.12,y+.02,lz0+11,x+.12,y+.02,lz0+5,x,y+.02,lz0+5,0,1,0,0,0,1,1)}if(sr()<.4)parked(x+1.6,lz0+8,0)}return}
 if(lotMx(p,i,j,L,y))return;
 if(p.type==='city'&&d<800){hplane(M.walk,lx0,lz0,lx1,lz1,y,.5,8);/* centro: torres */
  const mx=lerp(lx0,lx1,.35+sr()*.3),mz=lerp(lz0,lz1,.35+sr()*.3);const parts=sr()<.35?[[lx0,lx1,lz0,lz1]]:[[lx0,mx-1,lz0,mz-1],[mx+1,lx1,lz0,mz-1],[lx0,mx-1,mz+1,lz1],[mx+1,lx1,mz+1,lz1]];
  for(const[a,b,c2,e]of parts){const h=(sr()<.3?36:18)+sr()*(d<450?44:24);const m=BMATS()[sr()*9|0];building(a+1,b-1,c2+1,e-1,y,h,m,{shop:1,lit:.32});
   if(!LO){const sh=SHOPS[sr()*5|0];if(e>lz1-2)shopFront('pz',e-1,(a+b)/2,y,Math.min(b-a-2,14),null,sh[1],null);if(c2<lz0+2)shopFront('nz',c2+1,(a+b)/2,y,Math.min(b-a-2,14),null,SHOPS[sr()*5|0][1],null)}}return}
 if(p.type==='city'&&d<1600||p.type==='town'&&d<200){hplane(M.lot,lx0,lz0,lx1,lz1,y,.25,8);/* barrio de ladrillo */
  const rows=[[lx0,lx1,lz0,lz0+18,'nz'],[lx0,lx1,lz1-18,lz1,'pz']];for(const[a,b,c2,e,n]of rows){let x=a;while(x<b-6){const w=Math.min(b-x,12+sr()*16);const h=8+sr()*(p.type==='town'?6:16);const m=BMATS()[sr()*9|0];building(x+.5,x+w-.5,c2,e,y,h,m,{shop:sr()<.6,lit:.28});
   if(!LO&&sr()<.6){const sh=SHOPS[sr()*5|0];shopFront(n,n==='pz'?e:c2,x+w/2,y,w-2,null,sh[1],sr()<.5?(sr()<.5?M.lunaE:M.rwE):null)}x+=w}}
  if(!LO){for(let k=0;k<3;k++)treeAt(lerp(lx0+8,lx1-8,sr()),lerp(lz0+24,lz1-24,sr()),y,.6+sr()*.3,k);if(sr()<.5){boxR(M.dump,lx0+10,y+.7,lz0+30,2,1.4,1.2);solidW(lx0+9,lx0+11,lz0+29.4,lz0+30.6,2)}parked(lerp(lx0+10,lx1-10,sr()),(lz0+lz1)/2,PI/2)}return}
 /* casas */
 hplane(M.grass,lx0,lz0,lx1,lz1,y,.25,8);
 const cols=2,rows2=2,W=(lx1-lx0)/cols,D=(lz1-lz0)/rows2;
 for(let a=0;a<cols;a++)for(let b=0;b<rows2;b++){const x=lx0+W*(a+.5),z=lz0+D*(b+.5);const ry=b===0?PI:0;if(sr()<.12){if(!LO)treeAt(x,z,y,.8+sr()*.3,a+b*3);continue}
  house(x,z+(b===0?-6:6),y,ry,a+b);if(!LO){treeAt(x+(sr()<.5?-1:1)*(W/2-5),z+(b===0?6:-6),y,.65+sr()*.3,a*7+b);
   const fz=b===0?lz0+1.2:lz1-1.2;fenceLine(x-W/2+2,fz,x-3,fz,y);fenceLine(x+3,fz,x+W/2-2,fz,y);boxR(M.mailbox,x+3.6,y+.6,fz+(b===0?.6:-.6),.3,.3,.45);boxR(M.pole,x+3.6,y+.3,fz+(b===0?.6:-.6),.06,.6,.06);
   if(sr()<.4)parked(x+(W/2-7),z+(b===0?-1:1)*2,ry===PI?PI:0)}}}

function lotPort(p,i,j,L,y){const[lx0,lx1,lz0,lz1]=L;const cx=coastX((lz0+lz1)/2);
 hplane(M.concrete,lx0,lz0,lx1,lz1,y,.25,8);
 if(lx1>cx-260){/* muelle: grúas y contenedores */
  if(!LO){for(let z=lz0+4;z<lz1-4;z+=10)boxR(M.dark,lx1-1,y+.3,z,.5,.6,.5);}
  const gx=(lx0+lx1)/2;for(const gz of[lz0+20,lz1-20]){for(const[dx,dz]of[[-5,-4],[5,-4],[-5,4],[5,4]]){boxR(M.paintY,gx+dx,y+12,gz+dz,.8,24,.8);solidW(gx+dx-.4,gx+dx+.4,gz+dz-.4,gz+dz+.4)}
   boxR(M.paintY,gx,y+24.5,gz,26,2,9.6);boxR(M.dark,gx+8,y+22.5,gz,4,3,4);if(!LO)CUR.lights.push([gx,y+22,gz,[1.2,.4,.3],8]);boxR(M.redBlink,gx+12.5,y+25.8,gz,.4,.4,.4)}
  for(let k=0;k<6;k++){const x=lerp(lx0+6,lx1-30,sr()),z=lerp(lz0+30,lz1-30,sr());const st=1+(sr()*3|0);for(let s2=0;s2<st;s2++)boxR(CONTS[sr()*6|0],x,y+1.3+s2*2.6,z,2.5,2.6,12,0,.25);solidW(x-1.3,x+1.3,z-6,z+6,y+st*2.6)}return}
 /* almacenes */
 const w=lx1-lx0-8,dpt=(lz1-lz0)*.6;const x0=lx0+4,z0=lz0+(lz1-lz0-dpt)/2;const h=9+sr()*5;
 bbox(sr()<.5?M.metal:M.sidingG,x0,x0+w,z0,z0+dpt,y,y+h,.25,true,M.roof);solidW(x0,x0+w,z0,z0+dpt,y+h);
 if(!LO){for(const n of['pz','nz']){const c=n==='pz'?z0+dpt:z0;for(let k=0;k<3;k++){const a=x0+w*(k+.5)/3;deco(n,c,a,y+2.6,5,5.2,M.roll,.05);boxR(M.lampE,a,y+5.8,c+(n==='pz'?.2:-.2),.5,.15,.3);CUR.lights.push([a,y+5.5,c+(n==='pz'?2:-2),[1.2,.75,.4],10])}}
  for(let k=0;k<4;k++){const x=lerp(lx0+6,lx1-6,sr()),z=sr()<.5?lz0+4:lz1-4;boxR(CONTS[sr()*6|0],x,y+1.3,z,12,2.6,2.5,0,.25);solidW(x-6,x+6,z-1.3,z+1.3,y+2.6)}
  if(sr()<.5)parked(lerp(lx0+10,lx1-10,sr()),lz0+10,PI/2)}}
function lotAir(p,i,j,L,y){const[lx0,lx1,lz0,lz1]=L;const dz=(lz0+lz1)/2-p.z;
 if(Math.abs(dz)<100){hplane(M.concrete,lx0,lz0,lx1,lz1,y,.25,8);hplane(M.runway,lx0,p.z-14,lx1,p.z+14,y+.02,1/28*2,14);if(!LO)for(let x=lx0;x<lx1;x+=12){boxR(M.yellowE,x,y+.15,p.z-15,.3,.3,.3);boxR(M.yellowE,x,y+.15,p.z+15,.3,.3,.3)}return}
 hplane(M.grass,lx0,lz0,lx1,lz1,y,.25,10);
 if(ih(i,j,5)<.45){const x0=lx0+12,z0=lz0+18,w=lx1-lx0-24,d2=lz1-lz0-36;bbox(M.metal,x0,x0+w,z0,z0+d2,y,y+11,.25,true,M.roof);solidW(x0,x0+w,z0,z0+d2,y+11);if(!LO){deco(dz<0?'pz':'nz',dz<0?z0+d2:z0,x0+w/2,y+4.5,w*.8,9,M.roll,.05);CUR.lights.push([x0+w/2,y+8,dz<0?z0+d2+3:z0-3,[1.1,.8,.5],14])}}
 else if(!LO&&ih(i,j,6)<.3){/* avioneta */const x=(lx0+lx1)/2,z=(lz0+lz1)/2;boxR(M.white,x,y+1.4,z,1.4,1.4,7);boxR(M.white,x,y+1.9,z-.5,10,.15,1.6);boxR(M.red,x,y+2.2,z+3.2,.15,1.4,1);boxR(M.glassD,x,y+2.2,z-1.6,1.2,.6,1.2);solidW(x-5,x+5,z-3.5,z+3.5,3)}}

function special(sp,p,L,y){const[lx0,lx1,lz0,lz1]=L,cx=(lx0+lx1)/2,cz=(lz0+lz1)/2;
 if(sp==='zocalo'){hplane(M.cantera,lx0,lz0,lx1,lz1,y,.25,8);kiosco(cx,cz,y);if(!LO){for(let k=0;k<12;k++){const a=k/12*TAU;jacaranda(cx+Math.cos(a)*24,cz+Math.sin(a)*24,y,.85)}for(const[dx,dz]of[[-11,0],[11,0],[0,-11],[0,11]])bench(cx+dx,cz+dz,y,dx?PI/2:0);boxR(M.pole,lx0+6,y+12,lz0+6,.25,24,.25);boxR(M.red,lx0+8.2,y+21,lz0+6,4,2.6,.05);boxR(M.white,lx0+8.2,y+21,lz0+6.01,1.4,2.6,.05);boxR(M.paintY,lx0+8.2,y+21,lz0+6,1.3,2.6,.06);boxR(M.pole,lx0+8.2,y+21,lz0+6,4,2.6,.02)}for(let k=0;k<3;k++)puesto(lerp(lx0+10,lx1-10,k/2),lz1-4,y,0);
  TIANG.length=0;if(!LO&&isDay()){for(let k=0;k<7;k++){const x=lerp(lx0+14,lx1-14,k/6);puesto(x,lz0+8,y,PI);TIANG.push([x,lz0+6.2,0])}for(let k=0;k<6;k++){const x=lerp(lx0+15,lx1-15,k/5);if(Math.abs(x-cx)<6)continue;puesto(x,lz1-4,y,0);TIANG.push([x,lz1-2.2,PI])}for(let k=0;k<3;k++){const z=lerp(lz0+22,lz1-22,k/2);puesto(lx0+6,z,y,PI/2);puesto(lx1-6,z,y,-PI/2)}}return}
 if(sp==='jardin'){hplane(M.grass,lx0,lz0,lx1,lz1,y,.25,8);hplane(M.cantera,cx-3,lz0,cx+3,lz1,y+.01,.5,6);hplane(M.cantera,lx0,cz-3,lx1,cz+3,y+.012,.5,6);if(!LO){cylY(M.cantera,cx,y,cz,4,4,.7,8);hquad(M.water,cx-2.8,cz-2.8,cx+2.8,cz+2.8,y+.6,.25);solidW(cx-4,cx+4,cz-4,cz+4,.7);for(let k=0;k<8;k++){const x=lerp(lx0+6,lx1-6,sr()),z=lerp(lz0+6,lz1-6,sr());if(Math.abs(x-cx)>5&&Math.abs(z-cz)>5)palm(x,z,y,.9)}for(const[dx,dz]of[[-9,-9],[9,9]])bench(cx+dx,cz+dz,y,0)}CUR.lights.push([cx,y+3,cz,[1.1,.9,.6],12]);return}
 if(sp==='catedral'){hplane(M.cantera,lx0,lz0,lx1,lz1,y,.25,8);catedral(lx0,lx1,lz0,lz1,y);return}
 if(sp==='glorieta'){glorieta(lx0,lx1,lz0,lz1,y);return}
 if(sp==='mercado'){hplane(M.concrete,lx0,lz0,lx1,lz1,y,.25,8);mercado(lx0,lx1,lz0,lz1,y);return}
 if(sp==='park'||sp==='plaza'){hplane(M.grass,lx0,lz0,lx1,lz1,y,.25,8);hplane(M.walk,cx-2.5,lz0,cx+2.5,lz1,y+.01,.5,6);hplane(M.walk,lx0,cz-2.5,lx1,cz+2.5,y+.012,.5,6);
  if(!LO){cylY(M.stone,cx,y,cz,5,5,.7,10);cylY(M.water,cx,y+.55,cz,4.6,4.6,.05,10);hquad(M.water,cx-3.3,cz-3.3,cx+3.3,cz+3.3,y+.6,.25);cylY(M.stone,cx,y+.7,cz,.6,.4,2.2,6);solidW(cx-5,cx+5,cz-5,cz+5,.7);
   for(const[dx,dz]of[[-8,-14],[8,14],[-14,8],[14,-8]])bench(cx+dx,cz+dz,y,Math.abs(dx)>10?PI/2:0);
   for(let k=0;k<10;k++){const x=lerp(lx0+4,lx1-4,sr()),z=lerp(lz0+4,lz1-4,sr());if(Math.abs(x-cx)>6&&Math.abs(z-cz)>6)treeAt(x,z,y,.7+sr()*.3,k)}
   CUR.lights.push([cx,y+3,cz,[.5,.6,1],10])}return}
 hplane(M.lot,lx0,lz0,lx1,lz1,y,.25,8);
 const FR=(m,sign,win,awn,h=7,o={})=>{const x0=lx0+6,x1=lx1-6,z1=lz1-2,z0=z1-(o.d||26);building(x0,x1,z0,z1,y,h,m,{skip:['pz'],lit:.2});if(sign)deco('pz',z1,(x0+x1)/2,y+h-1.6,Math.min(x1-x0-4,16),2.6,M[sign],.08);shopFront('pz',z1,(x0+x1)/2,y,Math.min(x1-x0-4,22),null,win,awn);return[x0,x1,z0,z1]};
 if(sp==='taller'){const b=FR(M.brickD,'sTaller',null,null,9);if(!LO){deco('pz',b[3],cx-8,y+3,8,6,M.roll,.06);deco('pz',b[3],cx+8,y+3,8,6,M.roll,.06);deco('pz',b[3],cx,y+1.4,2,2.6,M.woodD,.06)}CUR.lights.push([cx,y+6,b[3]+4,[1.2,.9,.4],14]);for(let k=0;k<4;k++)parked(lx0+12+k*7,lz0+12,0);return}
 if(sp==='pinta'){const b=FR(M.plaster,'sPinta',null,null,8);if(!LO){deco('pz',b[3],cx,y+3,10,6,M.dark,.06);boxR(M.dark,cx,y+.01,b[3]-6,10,.02,12)}CUR.lights.push([cx,y+5,b[3]+3,[.6,.7,1.2],14]);return}
 if(sp==='armeria'){FR(M.brick,'sArm','wStore',M.red,7);return}
 if(sp==='hospital'){const x0=lx0+4,x1=lx1-4,z0=lz0+10,z1=lz1-14;building(x0,x1,z0,z1,y,22,M.white,{lit:.45});deco('pz',z1,cx,y+19,20,4,M.sHosp,.08);if(!LO){boxR(M.redE,cx,y+23,z1-2,6,1.4,1.4);boxR(M.redE,cx,y+23,z1-2,1.4,6,1.4)}CUR.lights.push([cx,y+4,z1+4,[1,1,1.1],16]);return}
 if(sp==='policia'){const b=FR(M.plasterBlue,'sPol','wStore',M.luna,10);CUR.lights.push([cx,y+5,b[3]+4,[.6,.7,1.3],14]);CUR.copPark=[[lx0+14,lz0+12,0],[lx0+22,lz0+12,0],[lx0+30,lz0+12,0]];return}
 if(sp==='estacion'){hplane(M.walk,lx0,lz0,lx1,lz1,y+.01,.5,8);building(lx0+6,lx1-6,lz0+6,lz0+26,y,9,M.stone,{lit:.4});deco('pz',lz0+26,cx,y+7,18,3.4,M.sBus,.08);
  if(!LO){for(let x=lx0+10;x<lx1-8;x+=8){boxR(M.pole,x,y+2,lz0+40,.15,4,.15);}boxR(M.metal,cx,y+4.1,lz0+40,lx1-lx0-14,.2,8);boxR(M.fluor,cx,y+3.95,lz0+40,lx1-lx0-16,.05,.4);for(let x=lx0+12;x<lx1-10;x+=16)bench(x,lz0+38,y,0)}CUR.lights.push([cx,y+3.6,lz0+40,[.9,1,1.1],14]);return}
 if(sp==='gas'){hplane(M.lot,lx0,lz0,lx1,lz1,y+.005,.25,8);const gx=cx,gz=cz+6;
  boxR(M.white,gx,y+5.6,gz,22,.5,12);if(!LO){boxR(M.fluor,gx,y+5.32,gz,20,.05,10);for(const k of[-1,1])deco(k>0?'pz':'nz',gz+k*6,gx,y+5.6,20,.5,M.pole,.02)}
  for(const x of[gx-7,gx+7]){boxR(M.pole,x,y+2.7,gz,.4,5.4,.4);for(const z of[gz-2.5,gz+2.5]){boxR(M.silver,x,y+.9,z,.6,1.7,.5);if(!LO)boxR(M.pumpE,x,y+1.3,z+.26,.4,.25,.02)}solidW(x-.4,x+.4,gz-2.8,gz+2.8,2)}
  CUR.lights.push([gx,y+5,gz,[1.1,1.15,1.05],18]);CUR.pump=(CUR.pump||[]).concat([[gx,gz]]);
  const x0=lx0+8,x1=lx1-8,z0=lz0+4,z1=lz0+20;building(x0,x1,z0,z1,y,6,M.plasterG,{skip:['pz'],lit:.1});deco('pz',z1,cx,y+5,16,2.5,M.quik,.08);shopFront('pz',z1,cx,y,18,null,'wQuik',null);
  if(!LO){boxR(M.pole,lx1-6,y+6,lz1-6,.4,12,.4);boxR(M.quik,lx1-6,y+12,lz1-6,6,2,.4)}return}
 if(sp==='burger'){FR(M.lunaWall,'mcd','wMcd',M.lunaE,7);if(!LO){boxR(M.pole,lx1-6,y+5,lz1-4,.3,10,.3);boxR(M.mcdSmall,lx1-6,y+10,lz1-4,3,2.2,.3)}return}
 if(sp==='nite'){FR(M.plaster,'nite','wStore',null,7);return}
 if(sp==='rewind'){FR(M.plaster,'rewind','wVid',M.rwE,7);if(!LO)deco('pz',lz1-2,cx,y+3.6,8,1.6,M.estrenos,.1);return}
 if(sp==='laund'){FR(M.laundWall,'laund','wLaund',M.teal,7);return}
 if(sp==='motel'){const x0=lx0+5,x1=lx1-5,z0=lz0+8,z1=lz0+22;building(x0,x1,z0,z1,y,6.4,M.plasterW,{skip:['pz'],lit:.1});
  if(!LO){for(let x=x0+4;x<x1-3;x+=6){deco('pz',z1,x,y+1.05,1,2.1,M.woodD,.03);deco('pz',z1,x+2,y+1.5,1.4,1.2,sr()<.5?M.winW:M.winD,.03);deco('pz',z1,x,y+4.25,1,2.1,M.woodD,.03);boxR(M.lampE,x+1,y+2.6,z1+.1,.2,.2,.1)}boxR(M.woodP,(x0+x1)/2,y+3.2,z1+1,x1-x0,.2,2)}
  for(let x=x0+6;x<x1;x+=18)CUR.lights.push([x,y+2.6,z1+2,[1.1,.6,.9],10]);boxR(M.pole,lx1-8,y+5,lz1-8,.3,10,.3);boxR(M.sMotel,lx1-8,y+10,lz1-8,5,1.6,.3);for(let k=0;k<3;k++)parked(x0+8+k*10,z1+8,PI);return}
 if(sp==='chapel'){hplane(M.grass,lx0,lz0,lx1,lz1,y+.004,.25,8);building(cx-7,cx+7,cz-10,cz+10,y,9,M.white,{lit:.4});if(!LO){boxR(M.white,cx,y+12,cz-8,3,6,3);boxR(M.white,cx,y+16,cz-8,.3,2,.3);boxR(M.white,cx,y+16.5,cz-8,1.2,.3,.3)}return}
 if(sp==='polillas'){hplane(M.lot,lx0,lz0,lx1,lz1,y+.005,.25,8);building(lx0+6,lx1-6,lz0+6,lz0+30,y,8,M.sidingG,{lit:.1});if(!LO){deco('pz',lz0+30,cx,y+2.6,12,4.5,M.graff,.06);deco('pz',lz0+30,cx-14,y+3,5,5.2,M.roll,.06);
   for(const[bx,bz]of[[cx-8,cz+10],[cx+10,cz+16]]){cylY(M.dump,bx,y,bz,.45,.45,1,8);glowQ(M.poolR,bx,y+.05,bz,3)}}
  CUR.lights.push([cx-8,y+1.6,cz+10,[1.3,.55,.2],9]);CUR.lights.push([cx+10,y+1.6,cz+16,[1.3,.55,.2],9]);return}
 /* agencia de coches: vitrina iluminada y coches en exhibición */
 if(sp==='agencia'){const b=FR(M.white,'sAgencia','wStore',M.red,8,{d:22});if(!LO){deco('pz',b[3],cx-10,y+2.6,12,4.4,M.glassT,.07);deco('pz',b[3],cx+10,y+2.6,12,4.4,M.glassT,.07);for(let k=0;k<5;k++){boxR(M.pole,lx0+8+k*15,y+3,lz1-3,.15,6,.15);boxR(LONAS[k%5],lx0+8+k*15,y+6,lz1-3,.1,1.2,.8)}}
  CUR.lights.push([cx,y+5,b[3]+5,[1.3,1.2,1.1],18]);CUR.lights.push([cx-18,y+5,lz0+14,[1.2,1,.8],14]);return}
 if(sp==='ropa'){FR(M.plaster,'sRopa','wStore',M.lunaE,7);CUR.lights.push([cx,y+4,lz1+2,[1.3,.7,1],12]);return}
 if(sp==='casa'){const x0=lx0+10,x1=lx1-10,z0=lz0+10,z1=lz1-8;building(x0,x1,z0,z1,y,18,M.plasterBlue||M.plaster,{lit:.5});deco('pz',z1,cx,y+3.4,10,1.8,M.sCasa,.08);if(!LO)deco('pz',z1,cx,y+1.3,2.2,2.6,M.woodD,.06);CUR.lights.push([cx,y+3,z1+3,[.6,.9,1.3],12]);return}
 if(sp==='estadio'){hplane(M.lot,lx0,lz0,lx1,lz1,y+.004,.25,8);const rx=Math.min(38,(lx1-lx0)/2-2),rz=Math.min(34,(lz1-lz0)/2-2),N=LO?12:22;
  hquad(M.grass,cx-rx*.62,cz-rz*.55,cx+rx*.62,cz+rz*.55,y+.06,.25);if(!LO){boxR(M.wLine,cx,y+.08,cz,.25,.02,rz*1.1);for(const s of[-1,1])boxR(M.wLine,cx+s*rx*.58,y+.08,cz,.25,.02,rz*.5);cylY(M.wLine,cx,y+.07,cz,5,5,.02,12)}
  for(let k=0;k<N;k++){const a0=k/N*TAU,a1=(k+1)/N*TAU,am=(a0+a1)/2;for(let t=0;t<(LO?1:4);t++){const f=LO?1:.7+t*.1,h=LO?14:3+t*3.6,ax=cx+Math.cos(a0)*rx*f,az=cz+Math.sin(a0)*rz*f,bx=cx+Math.cos(a1)*rx*f,bz=cz+Math.sin(a1)*rz*f;
    const L=Math.hypot(bx-ax,bz-az)+.6;boxR(t===3||LO?M.concrete:(k+t)%2?M.red:M.white,(ax+bx)/2,y+h/2,(az+bz)/2,LO?1.2:rx*.1,h,L,Math.atan2(bx-ax,bz-az))}
   const ox=cx+Math.cos(am)*rx,oz=cz+Math.sin(am)*rz;solidW(ox-3,ox+3,oz-3,oz+3,y+15)}
  deco('pz',cz+rz+.6,cx,y+12,22,3.4,M.sEstadio,.2);
  for(const[sx,sz]of[[-1,-1],[1,-1],[-1,1],[1,1]]){const tx=cx+sx*(rx-1),tz=cz+sz*(rz-1);boxR(M.pole,tx,y+14,tz,.6,28,.6);boxR(M.lampE,tx,y+28,tz,4,2,.6);solidW(tx-.4,tx+.4,tz-.4,tz+.4,y+28);CUR.lights.push([cx+sx*rx*.4,y+16,cz+sz*rz*.4,[1.2,1.25,1.3],34])}return}
 if(sp==='tower'){/* antena */}
}

/* ---------------- TERRENO RURAL ---------------- */
const BIOM=()=>({field:M.grass,forest:M.forest,desert:M.sand,mount:M.rock,beach:M.sand});
function rural(i,j,E){const x0=i*CH,z0=j*CH,st=LO?25:10;const xs=[E.w?x0+E.w:x0],zs=[E.n?z0+E.n:z0];
 for(let x=x0+st;x<x0+CH-.1;x+=st)if(x>xs[0]+.5&&x<x0+CH-E.e-.5)xs.push(x);xs.push(x0+CH-E.e);
 for(let z=z0+st;z<z0+CH-.1;z+=st)if(z>zs[0]+.5&&z<z0+CH-E.s-.5)zs.push(z);zs.push(z0+CH-E.s);
 const hg=xs.map(x=>zs.map(z=>H(x,z)));const BM=BIOM();
 for(let a=0;a<xs.length-1;a++)for(let b=0;b<zs.length-1;b++){const xa=xs[a],xb=xs[a+1],za=zs[b],zb=zs[b+1];const h00=hg[a][b],h10=hg[a+1][b],h11=hg[a+1][b+1],h01=hg[a][b+1];
  const bm=biome((xa+xb)/2,(za+zb)/2);let m=BM[bm];if(bm==='mount'&&(h00+h11)/2<240)m=M.forest;
  const nx=((h00+h01)-(h10+h11))/(2*(xb-xa)),nz=((h00+h10)-(h01+h11))/(2*(zb-za)),nl=Math.hypot(nx,1,nz);
  const ts=.25;Q4(m,xa,h01,zb,xb,h11,zb,xb,h10,za,xa,h00,za,nx/nl,1/nl,nz/nl,(xa-BX)*ts,(zb-BZ0)*ts,(xb-BX)*ts,(za-BZ0)*ts)}
 /* vegetación */
 const bm=biome(x0+50,z0+50);const cnt={field:LO?2:6,forest:LO?8:26,desert:LO?1:4,mount:LO?5:14,beach:1}[bm];
 for(let k=0;k<cnt;k++){const x=x0+E.w+4+sr()*(CH-E.w-E.e-8),z=z0+E.n+4+sr()*(CH-E.n-E.s-8);if(Math.abs(x-x0)<14&&E.w||Math.abs(x-x0-CH)<14&&E.e||Math.abs(z-z0)<14&&E.n||Math.abs(z-z0-CH)<14&&E.s)continue;const y=H(x,z);if(y<.5)continue;
  if(bm==='desert'){const r=sr();if(r<.35)nopal(x,z,y);else if(r<.6)maguey(x,z,y);else if(r<.8)mezquite(x,z,y);else boxR(M.rock,x,y+.4,z,1.6+sr()*2,1+sr(),1.4+sr()*2,sr()*3,.5)}
  else if(bm==='field'&&sr()<.7){sr()<.5?mezquite(x,z,y):sr()<.5?nopal(x,z,y):maguey(x,z,y)}
  else if(bm==='beach'){boxR(M.rock,x,y+.3,z,1.2,.8,1,sr()*3,.5)}
  else{treeAt(x,z,y,.8+sr()*.5,k);if(bm==='mount'&&sr()<.3)boxR(M.rock,x+3,y+.6,z+2,2.4,1.6,2,sr()*3,.5)}}
 /* granja solitaria */
 if(!LO&&bm==='field'&&ih(i,j,31)<.035&&!E.w&&!E.e&&!E.n&&!E.s){const y=H(x0+50,z0+50);house(x0+50,z0+40,y,0,1);bbox(M.woodD,x0+66,x0+82,z0+56,z0+74,y,y+7,.5,true,M.roof);solidW(x0+66,x0+82,z0+56,z0+74,y+7);fenceLine(x0+30,z0+84,x0+90,z0+84,y)}}

/* carretera con relieve: tira a lo largo de z (eje x = cte) o de x */
function roadStripZ(X,xa,xb,za,zb,flat,hwy){const st=LO?25:10;for(let z=za;z<zb-.01;z+=st){const z1=Math.min(zb,z+st);const ya=flat!=null?flat:H(X,z)+.06,yb=flat!=null?flat:H(X,z1)+.06;
  Q4(M.asph,xa,yb,z1,xb,yb,z1,xb,ya,z,xa,ya,z,0,1,0,(xa-BX)*.25,(z1-BZ0)*.25,(xb-BX)*.25,(z-BZ0)*.25);
  if(!LO){const lm=(x0,x1,m,dash)=>{if(dash&&(Math.floor(z/10)%2))return;Q4(m,x0,yb+.03,z1,x1,yb+.03,z1,x1,ya+.03,z,x0,ya+.03,z,0,1,0,0,0,1,1)};
   if(Math.abs(xa-X)<.01){lm(X,X+.14,M.yLine);if(hwy)lm(X+3.9,X+4.1,M.wLine,1);lm(xb-.45,xb-.3,M.wLine)}else{lm(X-.14,X,M.yLine);if(hwy)lm(X-4.1,X-3.9,M.wLine,1);lm(xa+.3,xa+.45,M.wLine)}}}}
function roadStripX(Z,za,zb,xa,xb,flat,hwy){const st=LO?25:10;for(let x=xa;x<xb-.01;x+=st){const x1=Math.min(xb,x+st);const ya=flat!=null?flat:H(x,Z)+.06,yb=flat!=null?flat:H(x1,Z)+.06;
  Q4(M.asph,x,ya,zb,x1,yb,zb,x1,yb,za,x,ya,za,0,1,0,(x-BX)*.25,(zb-BZ0)*.25,(x1-BX)*.25,(za-BZ0)*.25);
  if(!LO){const lm=(z0,z1,m,dash)=>{if(dash&&(Math.floor(x/10)%2))return;Q4(m,x,ya+.03,z1,x1,yb+.03,z1,x1,yb+.03,z0,x,ya+.03,z0,0,1,0,0,0,1,1)};
   if(Math.abs(za-Z)<.01){lm(Z,Z+.14,M.yLine);if(hwy)lm(Z+3.9,Z+4.1,M.wLine,1);lm(zb-.45,zb-.3,M.wLine)}else{lm(Z-.14,Z,M.yLine);if(hwy)lm(Z-4.1,Z-3.9,M.wLine,1);lm(za+.3,za+.45,M.wLine)}}}}

/* ---------------- TROZO COMPLETO ---------------- */
function buildChunk(i,j,lod){const x0=i*CH,z0=j*CH;BX=x0;BZ0=z0;LO=lod;BINS=new Map();
 const C={i,j,lod,col:[],park:[],lights:[],shops:[],walk:null,group:new THREE.Group()};CUR=C;_s=((i*73856093)^(j*19349663))>>>0;_s=_s%2147483646+1;
 const p=placeAt(x0+50,z0+50);const town=p&&p.type!=='peak'&&p.type!=='airport'&&!isOcean(x0+95,z0+50);
 const wx=lineX(x0,z0+50),ex=lineX(x0+CH,z0+50),nz=lineZ(z0,x0+50),sz=lineZ(z0+CH,x0+50);
 const E={w:wx?HWOF(x0):0,e:ex?HWOF(x0+CH):0,n:nz?HWOF(z0):0,s:sz?HWOF(z0+CH):0};
 const flat=town?p.e+.0:null;
 /* carreteras */
 if(E.w)roadStripZ(x0,x0,x0+E.w,z0,z0+CH,flat,hwLine(x0));
 if(E.e)roadStripZ(x0+CH,x0+CH-E.e,x0+CH,z0,z0+CH,flat,hwLine(x0+CH));
 if(E.n)roadStripX(z0,z0,z0+E.n,x0+E.w,x0+CH-E.e,flat,hwLine(z0));
 if(E.s)roadStripX(z0+CH,z0+CH-E.s,z0+CH,x0+E.w,x0+CH-E.e,flat,hwLine(z0+CH));
 /* esquinas sin calle pero con cruce vecino */
 if(town){const y=p.e+.15;const ax0=x0+E.w,ax1=x0+CH-E.e,az0=z0+E.n,az1=z0+CH-E.s;
  /* acera elevada (3 m) */
  const sw=(xa,za,xb,zb)=>{if(xb-xa<.1||zb-za<.1)return;hplane(M.walk,xa,za,xb,zb,y,.5,4)};
  sw(ax0,az0,ax1,az0+3);sw(ax0,az1-3,ax1,az1);sw(ax0,az0+3,ax0+3,az1-3);sw(ax1-3,az0+3,ax1,az1-3);
  if(!LO){wall(M.grey,ax0,az0,ax0,az1,p.e,y,.5,6,false);wall(M.grey,ax1,az1,ax1,az0,p.e,y,.5,6,false);wall(M.grey,ax1,az0,ax0,az0,p.e,y,.5,6,false);wall(M.grey,ax0,az1,ax1,az1,p.e,y,.5,6,false)}
  C.walk=[ax0+1.5,ax1-1.5,az0+1.5,az1-1.5,y];
  /* pasos de cebra y semáforo en la esquina NO */
  if(!LO&&p.type!=='port'&&p.type!=='air'){
   if(E.w&&E.n){for(let k=0;k<E.w;k+=1.2)Q4(M.wLine,x0+k,p.e+.035,z0+E.n+3.2,x0+k+.6,p.e+.035,z0+E.n+3.2,x0+k+.6,p.e+.035,z0+E.n+.6,x0+k,p.e+.035,z0+E.n+.6,0,1,0,0,0,1,1);
    for(let k=0;k<E.n;k+=1.2)Q4(M.wLine,x0+E.w+.6,p.e+.035,z0+k+.6,x0+E.w+3.2,p.e+.035,z0+k+.6,x0+E.w+3.2,p.e+.035,z0+k,x0+E.w+.6,p.e+.035,z0+k,0,1,0,0,0,1,1);
    const tx=x0+E.w+.8,tz=z0+E.n+.8;boxR(M.pole,tx,y+2.1,tz,.16,4.2,.16);boxR(M.dark,tx,y+4.6,tz,.4,1.1,.35);boxR(M.dark,tx,y+4.6,tz,.35,1.1,.4);
    TLM.A.forEach((m,k)=>boxR(m,tx,y+4.95-k*.33,tz-.19,.2,.2,.04));TLM.B.forEach((m,k)=>boxR(m,tx-.19,y+4.95-k*.33,tz,.04,.2,.2));solidW(tx-.1,tx+.1,tz-.1,tz+.1)}}
  /* parking junto al bordillo */
  if(p.type!=='air')for(const[ex2,on]of[['w',E.w],['e',E.e],['n',E.n],['s',E.s]]){if(!on||sr()<.4)continue;const t=12+sr()*70;
   if(ex2==='w')parked(x0+E.w-1.4,z0+t,PI);else if(ex2==='e')parked(x0+CH-E.e+1.4,z0+t,0);else if(ex2==='n')parked(x0+t,z0+E.n-1.4,PI/2);else parked(x0+t,z0+CH-E.s+1.4,-PI/2)}
  lotCity(p,i,j,[ax0+3,ax1-3,az0+3,az1-3]);
 }else{
  if(p&&p.type==='airport')airportChunk(p,i,j,E);else if(p&&p.type==='peak'){rural(i,j,E);if(p.id==='soles')ruinsLot(p,i,j);else peakLot(p,i,j)}else rural(i,j,E);
  /* postes de luz y cables junto a la autopista */
  if(!LO&&E.w&&hwLine(x0)){for(let z=z0+25;z<z0+CH;z+=50){const x=x0+E.w+5,y=H(x,z);boxR(M.bark,x,y+4.5,z,.22,9,.22);boxR(M.bark,x,y+8.6,z,2.2,.14,.14);solidW(x-.15,x+.15,z-.15,z+.15)}
   const yA=H(x0+E.w+5,z0+25),yB=H(x0+E.w+5,z0+75);for(const dx of[-.9,.9]){Q4(M.wire,x0+E.w+5+dx,yA+8.7,z0+25,x0+E.w+5+dx+.05,yA+8.7,z0+25,x0+E.w+5+dx+.05,yB+8.7,z0+75,x0+E.w+5+dx,yB+8.7,z0+75,1,0,0,0,0,1,1)}}
  if(!LO&&E.n&&hwLine(z0)&&ih(i,j,8)<.12){const x=x0+50,z=z0+E.n+3,y=H(x,z);boxR(M.pole,x-3,y+3,z,.2,6,.2);boxR(M.pole,x+3,y+3,z,.2,6,.2);boxR(M.hwSign,x,y+6.2,z,7,2.6,.2);solidW(x-3.2,x+3.2,z-.2,z+.2)}}
 /* farolas */
 for(const l of streetLamps(i,j))lampAt(l[0],l[2],l[3],l[1]);
 const lights=lampLights(i,j).concat(C.lights);C.allL=lights;
 finishBins(C.group,lights);BINS=null;CUR=null;
 C.group.position.set(x0-ORG.x,0,z0-ORG.z);scene.add(C.group);return C}

function peakLot(p,i,j){const cx=p.x+40,cz=p.z-40;if(i!==Math.floor(cx/CH)||j!==Math.floor(cz/CH))return;const y=H(cx,cz);
 /* plataforma + antena */
 boxR(M.concrete,cx,y-1,cz,30,2.4,30);solidW(cx-15,cx+15,cz-15,cz+15,y+1.2);
 const hh=70;for(let k=0;k<4;k++){const a=k*PI/2+PI/4;cylY(M.lattice,cx,y+1.2+k*hh/4,cz,lerp(5,1,k/4),lerp(5,1,(k+1)/4),hh/4,4,.25,a)}
 for(let k=1;k<=4;k++)boxR(M.redBlink,cx,y+1.2+k*hh/4,cz,.6,.6,.6);boxR(M.white,cx+2,y+40,cz,1.2,2.4,.4);boxR(M.white,cx-2,y+50,cz,1.2,2.4,.4);
 bbox(M.concrete,cx-12,cx-4,cz+5,cz+12,y+1.2,y+5,.5,true,M.roof);solidW(cx-12,cx-4,cz+5,cz+12,y+5);deco('pz',cz+12,cx-8,y+4,4,1,M.sRadio,.05);
 CUR.lights.push([cx,y+6,cz+8,[1.2,.3,.3],18]);CUR.lights.push([cx,y+3,cz,[.6,.4,1],14])}

/* pirámides de Los Soles: escalonadas, con escalinata y templo arriba; antorchas al pie */
function ruinsLot(p,i,j){for(const[px,pz,B,n,th]of[[p.x,p.z,64,6,5],[p.x+150,p.z-110,36,4,4.5],[p.x-120,p.z+130,30,3,4.5]]){if(i!==Math.floor(px/CH)||j!==Math.floor(pz/CH))continue;
  const y=H(px,pz)-2;for(let t=0;t<n;t++){const s=B*(1-t/(n+1.2)),yy=y+t*th;boxR(M.cantera,px,yy+th/2,pz,s,th,s);if(!LO)boxR(M.canteraD,px,yy+th-.2,pz,s+.4,.4,s+.4)}
  const top=y+n*th,ts=B*(1-n/(n+1.2));boxR(M.canteraD,px,top+3,pz,ts*.55,6,ts*.55);if(!LO)boxR(M.dark,px,top+1.6,pz+ts*.28,2.4,3.2,.2);
  if(!LO)for(let t=0;t<n;t++){const s=B*(1-t/(n+1.2));boxR(M.canteraD,px,y+t*th+th/2,pz+s/2+1.2,B*.14,th,2.4)}
  solidW(px-B/2,px+B/2,pz-B/2,pz+B/2,top);
  for(const[dx,dz]of[[-1,1],[1,1]]){const fx=px+dx*(B*.16),fz=pz+B/2+4;boxR(M.dark,fx,y+3.6,fz,.4,3,.4);boxR(M.lampE,fx,y+5.3,fz,.6,.5,.6);CUR.lights.push([fx,y+6,fz,[1.4,.7,.3],14])}
  if(B>50){const sx=px,sz=pz+B/2+18;boxR(M.pole,sx-4,y+4,sz,.25,4,.25);boxR(M.pole,sx+4,y+4,sz,.25,4,.25);boxR(M.sRuinas,sx,y+5,sz,9,2,.2)}}}

/* ---------------- STREAMING ---------------- */
const CHUNKS=new Map();const ck=(i,j)=>i+','+j;
/* trozos que cambian entre el día y la noche (el Zócalo con su tianguis) */
const DAYCH=['0,0'],TIANG=[];
function disposeChunk(C){scene.remove(C.group);C.group.traverse(o=>{if(o.geometry)o.geometry.dispose()});if(C.onUnload)C.onUnload(C)}
function streamWorld(px,pz,budgetMs=5,force=false){const ci=Math.floor(px/CH),cj=Math.floor(pz/CH);const R0=OPT.perf?1:2,R1=R0+1;
 for(const[k,C]of CHUNKS){if(Math.max(Math.abs(C.i-ci),Math.abs(C.j-cj))>R1+1){disposeChunk(C);CHUNKS.delete(k)}}
 const need=[];for(let a=-R1;a<=R1;a++)for(let b=-R1;b<=R1;b++){const lod=Math.max(Math.abs(a),Math.abs(b))<=R0?0:1;const C=CHUNKS.get(ck(ci+a,cj+b));if(!C||C.lod>lod)need.push([a*a+b*b+(lod?50:0),ci+a,cj+b,lod])}
 need.sort((x,y)=>x[0]-y[0]);const t0=performance.now();let built=0;
 for(const[,i,j,lod]of need){if(Math.abs(i*CH)>WMAX+200||Math.abs(j*CH)>WMAX+200)continue;const old=CHUNKS.get(ck(i,j));const C=buildChunk(i,j,lod);if(old){C.taken=old.taken;disposeChunk(old)}CHUNKS.set(ck(i,j),C);if(window.onChunk)onChunk(C,old);built++;
  if(!force&&performance.now()-t0>budgetMs)break}
 return need.length-built}
/* origen flotante: re-centra el mundo cuando el jugador se aleja */
function rebaseIfNeeded(px,pz){if(Math.abs(px-ORG.x)<800&&Math.abs(pz-ORG.z)<800)return false;ORG.x=Math.round(px/CH)*CH;ORG.z=Math.round(pz/CH)*CH;for(const C of CHUNKS.values())C.group.position.set(C.i*CH-ORG.x,0,C.j*CH-ORG.z);return true}
/* colisión estática */
function solidsNear(x,z){const ci=Math.floor(x/CH),cj=Math.floor(z/CH),out=[];for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){const C=CHUNKS.get(ck(ci+a,cj+b));if(C&&!C.lod)for(const s of C.col)out.push(s)}return out}
function onSidewalkLevel(x,z){const p=placeAt(x,z);if(!p||p.type==='peak'||p.type==='airport')return false;const i=Math.floor(x/CH),j=Math.floor(z/CH),lx=x-i*CH,lz=z-j*CH;
 const w=lineX(i*CH,j*CH+50)?HWOF(i*CH):0,e=lineX(i*CH+CH,j*CH+50)?HWOF(i*CH+CH):0,n=lineZ(j*CH,i*CH+50)?HWOF(j*CH):0,s=lineZ(j*CH+CH,i*CH+50)?HWOF(j*CH+CH):0;return lx>w&&lx<CH-e&&lz>n&&lz<CH-s}
function groundY(x,z){const p=placeAt(x,z);if(p&&p.type!=='peak')return p.e+(onSidewalkLevel(x,z)?.15:0);return H(x,z)}

/* ---------------- CIELO, ESTRELLAS, AGUA ---------------- */
const skyM=new THREE.ShaderMaterial({uniforms:{uTop:{value:new THREE.Color()},uHor:{value:new THREE.Color()},uT:{value:0},uCl:{value:1},uDay:{value:0}},vertexShader:`varying vec3 vP;void main(){vP=position;vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position=p.xyww;}`,fragmentShader:`uniform vec3 uTop,uHor;uniform float uT,uCl,uDay;varying vec3 vP;float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);float a=fract(sin(dot(i,vec2(127.1,311.7)))*43758.5),b=fract(sin(dot(i+vec2(1,0),vec2(127.1,311.7)))*43758.5),c=fract(sin(dot(i+vec2(0,1),vec2(127.1,311.7)))*43758.5),d=fract(sin(dot(i+vec2(1,1),vec2(127.1,311.7)))*43758.5);return mix(mix(a,b,f.x),mix(c,d,f.x),f.y);}void main(){vec3 d=normalize(vP);float h=d.y;vec3 c=mix(uHor,uTop,smoothstep(-.02,.55,h));c+=vec3(.16,.04,.2)*exp(-abs(h-.06)*9.)*uCl*(1.-uDay);vec2 q=d.xz/(h+.25)*2.+vec2(uT*.01,0.);float cl=n2(q)*.6+n2(q*2.3)*.4;cl=smoothstep(.55,.85,cl)*smoothstep(.0,.25,h)*(1.-smoothstep(.45,.8,h));c=mix(c,mix(c*.55+vec3(.12,.06,.2)*uCl,vec3(.93,.94,.97)*(.6+.4*uCl),uDay),cl*.7);gl_FragColor=vec4(c,1.);}`,side:THREE.BackSide,depthWrite:false});
const sky=new THREE.Mesh(new THREE.SphereGeometry(200,16,10),skyM);sky.renderOrder=-2;sky.frustumCulled=false;scene.add(sky);
const sN=700,sp=new Float32Array(sN*3),sS=new Float32Array(sN),sPh=new Float32Array(sN);_s=5;for(let i=0;i<sN;i++){const a=sr()*TAU,y=.06+sr()*.94,r=Math.sqrt(1-y*y);sp.set([Math.cos(a)*r*180,y*180,Math.sin(a)*r*180],i*3);sS[i]=sr()<.12?2:1;sPh[i]=sr()*6}
const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.BufferAttribute(sp,3));sg.setAttribute('aS',new THREE.BufferAttribute(sS,1));sg.setAttribute('aPh',new THREE.BufferAttribute(sPh,1));
const starM=new THREE.ShaderMaterial({uniforms:{uT:{value:0},uVis:{value:1}},vertexShader:`attribute float aS,aPh;uniform float uT,uVis;varying float vA;void main(){vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position=p.xyww;gl_PointSize=aS;vA=(.55+.45*sin(uT*(.6+aPh*.3)+aPh*6.))*uVis;}`,fragmentShader:`varying float vA;void main(){gl_FragColor=vec4(vec3(.85,.9,1.)*vA,1.);}`,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false});
const stars=new THREE.Points(sg,starM);stars.renderOrder=-1;stars.frustumCulled=false;scene.add(stars);
const water=new THREE.Mesh(new THREE.PlaneGeometry(3000,3000,30,30),M.water);water.rotation.x=-PI/2;water.position.y=-.35;{const uv=water.geometry.attributes.uv;for(let k=0;k<uv.count;k++)uv.setXY(k,uv.getX(k)*300,uv.getY(k)*300)}scene.add(water);
const moonMesh=new THREE.Mesh(new THREE.CircleGeometry(9,16),new THREE.MeshBasicMaterial({color:0xf0ecd8,fog:false,depthWrite:false}));moonMesh.renderOrder=-1;scene.add(moonMesh);
/* el sol: sale por el oriente, pasa por arriba al mediodía y se mete por el poniente */
const sunMesh=new THREE.Mesh(new THREE.CircleGeometry(7,20),new THREE.MeshBasicMaterial({color:0xfff6d8,fog:false,depthWrite:false}));sunMesh.renderOrder=-1;scene.add(sunMesh);
const sunGlow=new THREE.Mesh(new THREE.PlaneGeometry(70,70),new THREE.MeshBasicMaterial({map:T.glow,color:0xffd890,transparent:true,blending:THREE.AdditiveBlending,fog:false,depthWrite:false,opacity:.6}));sunGlow.renderOrder=-1;scene.add(sunGlow);

/* ---------------- AMBIENTE POR REGIÓN ---------------- */
const ENVS={city:{sky:[.2,.22,.52],gnd:[.09,.08,.22],moon:[.16,.17,.34],fog:[.08,.08,.3],fn:34,ff:175,top:[.015,.025,.17],hor:[.22,.14,.5],stars:1},
 field:{sky:[.17,.19,.42],gnd:[.07,.07,.18],moon:[.18,.19,.36],fog:[.07,.07,.26],fn:45,ff:250,top:[.012,.02,.15],hor:[.2,.13,.46],stars:1},
 forest:{sky:[.15,.18,.24],gnd:[.06,.07,.09],moon:[.1,.11,.16],fog:[.11,.13,.18],fn:22,ff:150,top:[.01,.014,.05],hor:[.12,.12,.2],stars:.8},
 desert:{sky:[.24,.2,.4],gnd:[.12,.09,.16],moon:[.24,.22,.34],fog:[.15,.09,.22],fn:60,ff:320,top:[.02,.015,.12],hor:[.36,.17,.42],stars:1},
 mount:{sky:[.17,.17,.3],gnd:[.07,.07,.14],moon:[.2,.2,.32],fog:[.13,.13,.24],fn:30,ff:230,top:[.008,.01,.09],hor:[.17,.13,.32],stars:1},
 beach:{sky:[.19,.21,.5],gnd:[.08,.08,.2],moon:[.22,.22,.4],fog:[.08,.09,.32],fn:55,ff:320,top:[.015,.03,.2],hor:[.24,.16,.56],stars:1},
 dawn:{sky:[.6,.5,.52],gnd:[.22,.17,.18],moon:[.55,.38,.26],fog:[.78,.5,.42],fn:60,ff:330,top:[.22,.3,.62],hor:[1,.58,.34],stars:0},
 day:{sky:[.8,.8,.85],gnd:[.35,.32,.3],moon:[.6,.55,.45],fog:[.62,.66,.78],fn:80,ff:420,top:[.25,.42,.8],hor:[.72,.78,.9],stars:0}};
const ENVC={};for(const k of['sky','gnd','moon','fog','top','hor'])ENVC[k]=ENVS.city[k].slice();ENVC.fn=34;ENVC.ff=175;ENVC.stars=1;
function envTarget(x,z){const p=placeAt(x,z,250);let e=p&&p.type!=='peak'?ENVS.city:ENVS[biome(x,z)];return e}
function applyEnv(dt,x,z,dawnK,weather){let e=envTarget(x,z);if(dawnK>0){const d=dawnK<1?ENVS.dawn:ENVS.day;const k=dawnK<1?dawnK:Math.min(1,dawnK-1);const b=dawnK<1?e:ENVS.dawn;const o={};for(const q of['sky','gnd','moon','fog','top','hor'])o[q]=b[q].map((v,i)=>lerp(v,d[q][i],k));o.fn=lerp(b.fn,d.fn,k);o.ff=lerp(b.ff,d.ff,k);o.stars=lerp(b.stars,0,Math.min(1,k*2));e=o}
 const a=1-Math.exp(-dt*1.2);for(const q of['sky','gnd','moon','fog','top','hor'])for(let i=0;i<3;i++)ENVC[q][i]=lerp(ENVC[q][i],e[q][i],a);ENVC.fn=lerp(ENVC.fn,e.fn,a);ENVC.ff=lerp(ENVC.ff,e.ff,a);ENVC.stars=lerp(ENVC.stars,e.stars,a);
 let fn=ENVC.fn,ff=ENVC.ff,fog=ENVC.fog,hor=ENVC.hor,top=ENVC.top,st=ENVC.stars;if(weather>0){fn=lerp(fn,12,weather);ff=lerp(ff,90,weather);fog=fog.map(v=>v*(1-.35*weather));st*=1-weather}
 if(OPT.perf){fn*=.9;ff*=.88}
 /* de día se ve más lejos, pero la niebla tapa la orilla del mundo cargado */ff=Math.min(ff,OPT.perf?215:320);fn=Math.min(fn,ff*.45);
 G.uSkyC.value.setRGB(...ENVC.sky);G.uGndC.value.setRGB(...ENVC.gnd);G.uMoonC.value.setRGB(...ENVC.moon);G.uFogC.value.setRGB(...fog);G.uFogN.value=fn;G.uFogF.value=ff;
 skyM.uniforms.uTop.value.setRGB(...top);skyM.uniforms.uHor.value.setRGB(...hor);skyM.uniforms.uCl.value=weather>.5?0:1;starM.uniforms.uVis.value=st;
 camera.far=Math.min(1600,ff*1.15+60);camera.updateProjectionMatrix()}
