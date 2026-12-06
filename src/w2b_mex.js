/* =====================================================================
   SABOR MEXICANO: CDMX + Aguascalientes (todo original)
   ===================================================================== */
const PAINT=[0xd8407a,0x2aa8a8,0xe8b830,0xc0603a,0x7ac8a0,0x3a5ab8,0xe8803a,0xa080c8,0xe8e4dc,0x6ab84a,0xd86a5a];
const PM=PAINT.map(c=>mat({map:T.plaster,color:c}));
T.cantera=tex(64,64,g=>{g.fillStyle='#b88a7a';g.fillRect(0,0,64,64);for(let y=0;y<64;y+=8)for(let x=-(y%16?8:0);x<64;x+=16){const v=R(-18,18);g.fillStyle=`rgb(${190+v},${140+v},${126+v})`;g.fillRect(x+1,y+1,14,6)}speck(g,64,64,300,['#8a6a5a','#d8b0a0'],.4)});
M.cantera=mat({map:T.cantera});M.canteraD=mat({map:T.cantera,color:0xb8a0a0});
T.archW=tex(16,32,(g,w,h)=>{g.fillStyle='#2a2028';g.fillRect(0,0,w,h);g.fillStyle='#d8c0b0';g.fillRect(0,0,w,3);const lit=sr()<.5;g.fillStyle=lit?'#ffd88a':'#141020';g.beginPath();g.moveTo(3,30);g.lineTo(3,12);g.arc(8,12,5,PI,0);g.lineTo(13,30);g.fill();g.fillStyle='rgba(0,0,0,.6)';g.fillRect(7,8,2,22);g.fillRect(3,19,10,1)},false);
T.archL=tex(16,32,(g,w,h)=>{g.fillStyle='#2a2028';g.fillRect(0,0,w,h);g.fillStyle='#ffd88a';g.beginPath();g.moveTo(3,30);g.lineTo(3,12);g.arc(8,12,5,PI,0);g.lineTo(13,30);g.fill();g.fillStyle='rgba(120,60,20,.6)';g.fillRect(7,8,2,22);g.fillRect(3,19,10,1)},false);
M.archD=mat({map:T.archW,emit:.1});M.archL=mat({map:T.archL,emit:.9});
T.bars=tex(16,16,g=>{g.clearRect(0,0,16,16);g.fillStyle='#101010';for(let x=1;x<16;x+=4)g.fillRect(x,0,1,16);g.fillRect(0,1,16,1);g.fillRect(0,14,16,1);g.strokeStyle='#101010';g.beginPath();g.arc(8,8,3,0,TAU);g.stroke()});M.bars=mat({map:T.bars,alpha:.5});
T.curt=tex(32,32,g=>{g.fillStyle='#8a8e96';g.fillRect(0,0,32,32);for(let y=0;y<32;y+=2){g.fillStyle=y%4?'#6e727a':'#a2a6ae';g.fillRect(0,y,32,1)}speck(g,32,32,40,['#4a3a30','#c8c8cc'],.4);g.fillStyle='rgba(200,30,60,.7)';g.fillRect(4,10,10,4);g.fillStyle='rgba(40,120,255,.7)';g.fillRect(16,16,12,3)});M.curt=mat({map:T.curt});
const MXS=[['ABARROTES','LA ESPERANZA','#f2c22c','#b8121a'],['TORTILLERÍA','DOÑA LUPE','#2a8a3a','#ffffff'],['FARMACIA','SAN JUDAS','#1a5ab8','#ffffff'],['TACOS','EL GÜERO','#b8121a','#ffd54a'],['TLAPALERÍA','EL TORNILLO','#e8803a','#1a1a1a'],['PAPELERÍA','LA ESTRELLA','#ffffff','#1a5ab8'],['ESTÉTICA','GLAMOUR','#d8407a','#ffffff'],['REFACCIONARIA','EL PISTÓN','#1a1a1a','#f2c22c'],['LAVANDERÍA','BURBUJAS','#2aa8a8','#ffffff'],['POLLOS','ASADOS EL REY','#e8b830','#b8121a'],['CERRAJERÍA','24 HORAS','#3a3a3a','#e8e8e8'],['FONDA','MAMÁ CHELO','#7a3a8a','#ffd54a'],['MISCELÁNEA','LA GÜERA','#6ab84a','#ffffff'],['BIRRIA','LOS COMPADRES','#c0603a','#ffffff']];
const MXSM=MXS.map(([a,b,bg,fg])=>mat({map:tex(96,32,(g,w,h)=>{g.fillStyle=bg;g.fillRect(0,0,w,h);g.fillStyle='rgba(0,0,0,.15)';g.fillRect(0,h-4,w,4);txt(g,a,w/2,12,w-6,`bold 14px ${SANS}`,fg);txt(g,b,w/2,25,w-10,`italic bold 9px ${SANS}`,fg);speck(g,w,h,60,['#000','#fff'],.08)},false),emit:.55}));
T.alto=tex(32,32,g=>{g.clearRect(0,0,32,32);g.fillStyle='#e8e8e8';g.beginPath();for(let k=0;k<8;k++){const a=k/8*TAU+PI/8;g.lineTo(16+Math.cos(a)*15,16+Math.sin(a)*15)}g.fill();g.fillStyle='#c01818';g.beginPath();for(let k=0;k<8;k++){const a=k/8*TAU+PI/8;g.lineTo(16+Math.cos(a)*13.5,16+Math.sin(a)*13.5)}g.fill();txt(g,'ALTO',16,16,26,`bold 9px ${SANS}`,'#fff')},false);M.alto=mat({map:T.alto,alpha:.5,emit:.25});
T.topes=tex(32,32,g=>{g.clearRect(0,0,32,32);g.fillStyle='#f2c22c';g.beginPath();g.moveTo(16,1);g.lineTo(31,16);g.lineTo(16,31);g.lineTo(1,16);g.fill();txt(g,'TOPES',16,16,20,`bold 6px ${SANS}`,'#111')},false);M.topes=mat({map:T.topes,alpha:.5,emit:.2});
const LONAS=[0xff4aa0,0x2a7aff,0xffd030,0x30c870,0xff6a20].map(c=>mat({color:c,emit:.35}));
M.jaca=mat({map:T.needle,color:0xc89aff});M.mezq=mat({map:T.needle,color:0x8aa070});M.nopal=mat({map:T.needle,color:0x9ad890});M.maguey=mat({color:0x5a8a7a});M.palm=mat({map:T.needle,color:0x9ad070});
M.gold=mat({color:0xffc84a,emit:.55});M.copper=mat({color:0x3a8a72});M.kiosk=mat({color:0xe8e4dc});
T.feriaS=tex(160,40,(g,w,h)=>{g.fillStyle='#2a0a3a';g.fillRect(0,0,w,h);for(let x=4;x<w;x+=8){g.fillStyle=['#ffd54a','#ff4aa0','#40e0ff'][(x/8|0)%3];g.fillRect(x,2,3,3);g.fillRect(x,h-5,3,3)}txt(g,'FERIA DEL TECOLOTE',w/2,h/2,w-16,`bold 15px ${SANS}`,'#ffd54a')},false);M.feriaS=mat({map:T.feriaS,emit:1});
T.metroS=tex(32,32,(g,w,h)=>{g.fillStyle='#e8803a';g.fillRect(0,0,w,h);g.fillStyle='#fff';g.fillRect(3,3,26,26);txt(g,'M',16,17,24,`bold 22px ${SANS}`,'#e8803a')},false);M.metroS=mat({map:T.metroS,emit:.8});
T.pesero=signTex(64,16,'#111','#40ff80','RUTA 12',null,null);

/* ---------- vegetación ---------- */
function jacaranda(x,z,y,s=1){const h=(5.5+ih(x,z,2)*2.5)*s;cylY(M.bark,x,y,z,.25,.16,h*.6,5);for(let k=0;k<(LO?1:3);k++){const a=ih(x,z,k)*TAU,ox=Math.cos(a)*1.2*s,oz=Math.sin(a)*1.2*s,r=(2.2+ih(z,x,k))*s,cy=y+h*.6+k*.5;cylY(M.jaca,x+ox,cy-r*.3,z+oz,r*.4,r,r*.55,7);cylY(M.jaca,x+ox,cy+r*.25,z+oz,r,0,r*.7,7)}if(!LO){glowQ(M.poolB,x,y+.04,z,3.4);solidW(x-.3,x+.3,z-.3,z+.3)}}
function palm(x,z,y,s=1){const h=(7+ih(x,z,3)*4)*s;cylY(M.bark,x,y,z,.28,.2,h,5);if(LO)return;for(let k=0;k<7;k++){const a=k/7*TAU,dx=Math.sin(a),dz=Math.cos(a);boxR(M.palm,x+dx*1.4,y+h-.4,z+dz*1.4,.5,.08,3,a);boxR(M.palm,x+dx*2.8,y+h-1.1,z+dz*2.8,.4,.08,1.6,a)}solidW(x-.3,x+.3,z-.3,z+.3)}
function mezquite(x,z,y){cylY(M.bark,x,y,z,.22,.14,1.8,5);cylY(M.mezq,x,y+1.6,z,1.2,3.2,1,7);cylY(M.mezq,x,y+2.6,z,3.2,1.4,.9,7)}
function nopal(x,z,y){boxR(M.nopal,x,y+.55,z,.9,1.1,.15,ih(x,z)*3);if(LO)return;boxR(M.nopal,x+.5,y+1.3,z,.7,.8,.14,.6);boxR(M.nopal,x-.4,y+1.25,z+.1,.6,.75,.14,-.5);solidW(x-.4,x+.4,z-.4,z+.4)}
function maguey(x,z,y){for(let k=0;k<(LO?3:9);k++){const a=k/9*TAU;const c=Math.cos(a),s2=Math.sin(a);boxR(M.maguey,x+c*.5,y+.6,z+s2*.5,.2,1.4,.08,a)}}

/* ---------- casa mexicana (techo plano, tinaco, varillas, herrería) ---------- */
function casaMx(x0,x1,z0,z1,y,front,o={}){const fl=o.fl||1+(sr()<.5)+(sr()<.25),h=fl*3+.4,m=PM[sr()*PM.length|0];bbox(m,x0,x1,z0,z1,y,y+h,.5,true,M.concrete);solidW(x0,x1,z0,z1,y+h);
 if(!LO){bbox(m,x0-.1,x1+.1,z0-.1,z1+.1,y+h,y+h+.35,.5,false,null);/* pretil */
  if(sr()<.85){const tx=lerp(x0+1.2,x1-1.2,sr()),tz=lerp(z0+1.2,z1-1.2,sr());cylY(M.black,tx,y+h+.35,tz,.6,.6,1.3,8);cylY(M.black,tx,y+h+1.65,tz,.6,.2,.25,8);boxR(M.grey,tx,y+h+.5,tz,1.4,.3,1.4)}
  if(sr()<.6)for(let k=0;k<4+(sr()*4|0);k++)boxR(M.dark,lerp(x0+.3,x1-.3,sr()),y+h+.9,lerp(z0+.3,z1-.3,sr()),.03,1.2,.03);
  if(sr()<.3){boxR(M.wire,lerp(x0+1,x1-1,.5),y+h+1.2,lerp(z0+1,z1-1,.5),.02,1.6,.02);boxR(M.wire,lerp(x0+1,x1-1,.5),y+h+2,lerp(z0+1,z1-1,.5),.6,.04,.04)}}
 const n=front,c={pz:z1,nz:z0,px:x1,nx:x0}[n],a0=n[1]==='z'?x0:z0,a1=n[1]==='z'?x1:z1,am=(a0+a1)/2,w=a1-a0;
 if(o.shop&&w>4){const si=sr()*MXSM.length|0;deco(n,c,am,y+1.3,w*.8,2.6,sr()<.55?M.wStore:M.curt,.04);if(!LO){deco(n,c,am,y+3.1,Math.min(w*.9,7),1.3,MXSM[si],.06)}
  const lx=n[1]==='z'?am:c+(n==='px'?2.5:-2.5),lz=n[1]==='z'?c+(n==='pz'?2.5:-2.5):am;CUR.lights.push([lx,y+2.4,lz,[1,.85,.55],8])}
 else{deco(n,c,am-w*.22,y+1.1,1.1,2.2,M.curt,.04);deco(n,c,am+w*.18,y+1.5,1.4,1.3,sr()<.4?M.winW:M.winD,.04);if(!LO)deco(n,c,am+w*.18,y+1.5,1.5,1.4,M.bars,.06)}
 if(!LO)for(let f=1;f<fl;f++){const r=sr();deco(n,c,am-w*.2,y+f*3+1.5,1.2,1.3,r<.4?M.winW:r<.5?M.winC:M.winD,.04);deco(n,c,am+w*.2,y+f*3+1.5,1.2,1.3,sr()<.35?M.winW:M.winD,.04);if(sr()<.5)deco(n,c,am-w*.2,y+f*3+1.5,1.3,1.4,M.bars,.06)}
 if(!LO&&sr()<.35){const lx=n[1]==='z'?am:c+(n==='px'?.1:-.1),lz=n[1]==='z'?c+(n==='pz'?.1:-.1):am;boxR(M.lampE,lx,y+2.7,lz,.2,.2,.2);CUR.lights.push([n[1]==='z'?am:c+(n==='px'?1.2:-1.2),y+2.7,n[1]==='z'?c+(n==='pz'?1.2:-1.2):am,[1.15,.95,.6],5])}}
/* hilera de casas pegadas a lo largo de una calle */
function casasRow(xa,xb,za,zb,y,front,shopP=.35){const along=front[1]==='z';let a=along?xa:za;const end=along?xb:zb;while(a<end-3){const w=Math.min(end-a,5+sr()*5);if(end-a-w<3.5){}const W=end-a-w<3.5?end-a:w;
  if(along)casaMx(a,a+W,za,zb,y,front,{shop:sr()<shopP});else casaMx(xa,xb,a,a+W,y,front,{shop:sr()<shopP});a+=W}}
/* edificio colonial de cantera con arcos */
function colonial(x0,x1,z0,z1,y,front,fl=2){const h=fl*4.2+.6,m=sr()<.5?M.cantera:PM[[0,2,3,6,8,10][sr()*6|0]];bbox(m,x0,x1,z0,z1,y,y+h,.5,true,M.roof);solidW(x0,x1,z0,z1,y+h);
 if(!LO){bbox(M.canteraD,x0-.25,x1+.25,z0-.25,z1+.25,y+h,y+h+.5,.5,false,M.concrete);bbox(M.canteraD,x0-.12,x1+.12,z0-.12,z1+.12,y,y+.6,.5,false,null)}
 for(const n of['pz','nz','px','nx']){const c={pz:z1,nz:z0,px:x1,nx:x0}[n],a0=n[1]==='z'?x0:z0,a1=n[1]==='z'?x1:z1;if(LO&&n!==front)continue;
  for(let f=0;f<fl;f++)for(let a=a0+2;a<=a1-2+.01;a+=3.4){const lit=sr()<(f?.3:.45);deco(n,c,a,y+f*4.2+2.1,1.5,3,lit?M.archL:M.archD,.04);
   if(!LO&&f>0&&n===front&&sr()<.6){const o=n==='pz'?[a,c+.45]:n==='nz'?[a,c-.45]:n==='px'?[c+.45,a]:[c-.45,a];boxR(M.canteraD,o[0],y+f*4.2+.55,o[1],n[1]==='z'?2:.9,.15,n[1]==='z'?.9:2);boxR(M.black,o[0],y+f*4.2+1.05,o[1],n[1]==='z'?2:.9,.06,n[1]==='z'?.9:2)}}
  if(!LO&&n===front){const am=(a0+a1)/2;CUR.lights.push([n[1]==='z'?am:c+(n==='px'?2:-2),y+1,n[1]==='z'?c+(n==='pz'?2:-2):am,[1.2,.8,.5],10])}}}
/* torre moderna de vidrio (avenida) */
T.glassT=tex(32,32,g=>{g.fillStyle='#0c1430';g.fillRect(0,0,32,32);for(let y=0;y<32;y+=8)for(let x=0;x<32;x+=8){const r=sr();g.fillStyle=r<.25?'#ffe0a0':r<.4?'#a8c8ff':'#1a2450';g.fillRect(x+1,y+1,6,6)}g.fillStyle='#2a3a6a';for(let x=0;x<32;x+=8)g.fillRect(x,0,1,32)});
M.glassT=mat({map:T.glassT,emit:.6});
function tower(x0,x1,z0,z1,y,h){bbox(M.glassT,x0,x1,z0,z1,y,y+h,.25,!LO,M.roof);solidW(x0,x1,z0,z1,y+h);if(!LO){bbox(M.concrete,x0-.3,x1+.3,z0-.3,z1+.3,y,y+5,.5,false,null);bbox(M.dark,x0+2,x1-2,z0+2,z1-2,y+h,y+h+3,.5,false,M.dark)}boxR(M.redBlink,(x0+x1)/2,y+h+(LO?0:3.4),(z0+z1)/2,.5,.5,.5)}
/* puesto callejero: lona de color + foquitos */
function puesto(x,z,y,ry){const L=LONAS[sr()*LONAS.length|0];const c=Math.cos(ry),s=Math.sin(ry);boxR(L,x,y+2.3,z,2.6,.08,2,ry);for(const[a,b]of[[-1.2,-.9],[1.2,-.9],[-1.2,.9],[1.2,.9]])boxR(M.pole,x+a*c+b*s,y+1.15,z-a*s+b*c,.06,2.3,.06);
 boxR(M.woodP,x,y+.85,z,2.2,.1,.9,ry);boxR(M.dark,x,y+.4,z,2.1,.8,.85,ry);if(!LO){for(let k=-1;k<=1;k++)boxR(M.yellowE,x+k*.8*c,y+2.15,z-k*.8*s,.1,.1,.1);boxR(M.white,x-.4*c,y+1,z+.4*s,.5,.25,.5,ry);boxR(M.red,x+.5*c,y+.95,z-.5*s,.4,.15,.4,ry)}
 CUR.lights.push([x,y+2,z,[1.15,.85,.5],6]);solidW(x-1.3,x+1.3,z-1.3,z+1.3,2.4)}
/* cables de luz entre postes (muy de barrio) */
function cablesAlong(xa,za,xb,zb,y){const L=Math.hypot(xb-xa,zb-za);if(L<1)return;const dx=(xb-xa)/L,dz=(zb-za)/L;for(const off of[-.3,.3,0])Q4(M.wire,xa+dz*off,y+7.6+Math.abs(off)*.4,za-dx*off,xa+dz*off+.04,y+7.6+Math.abs(off)*.4,za-dx*off,xb+dz*off+.04,y+7.4,zb-dx*off,xb+dz*off,y+7.4,zb-dx*off,0,1,0,0,0,1,1)}
function postePoste(x,z,y){boxR(M.concrete,x,y+4,z,.22,8,.22);boxR(M.concrete,x,y+7.6,z,1.6,.12,.12);boxR(M.dark,x+.5,y+6.8,z,.4,.6,.4);solidW(x-.15,x+.15,z-.15,z+.15)}

/* ---------- lotes especiales mexicanos ---------- */
function kiosco(cx,cz,y){cylY(M.cantera,cx,y,cz,5.2,5.2,1,8);hquad(M.cantera,cx-3.7,cz-3.7,cx+3.7,cz+3.7,y+1,.5);solidW(cx-5,cx+5,cz-5,cz+5,1);
 for(let k=0;k<8;k++){const a=k/8*TAU+PI/8;boxR(M.kiosk,cx+Math.cos(a)*4.4,y+3,cz+Math.sin(a)*4.4,.3,4,.3)}cylY(M.kiosk,cx,y+5,cz,5,5,.4,8,.5,PI/8);cylY(M.copper,cx,y+5.4,cz,5.2,1,2.2,8,.5,PI/8);cylY(M.gold,cx,y+7.6,cz,.3,0,1.2,6);
 if(!LO){hquad(M.lampE,cx-1.5,cz-1.5,cx+1.5,cz+1.5,y+4.98,.5,0);for(let k=0;k<8;k++){const a=k/8*TAU+PI/8;boxR(M.yellowE,cx+Math.cos(a)*4.4,y+5.3,cz+Math.sin(a)*4.4,.15,.15,.15)}}
 CUR.lights.push([cx,y+4.5,cz,[1.3,1,.6],16])}
function catedral(lx0,lx1,lz0,lz1,y){const cx=(lx0+lx1)/2,x0=cx-14,x1=cx+14,z0=lz0+6,z1=lz1-4;bbox(M.cantera,x0,x1,z0,z1,y,y+16,.5,true,M.roof);solidW(x0,x1,z0,z1,y+16);
 for(const s of[-1,1]){const tx=cx+s*11;bbox(M.cantera,tx-3.4,tx+3.4,z1-7,z1,y,y+30,.5,true,null);bbox(M.canteraD,tx-2.8,tx+2.8,z1-6.4,z1-.6,y+30,y+36,.5,true,null);cylY(M.cantera,tx,y+36,z1-3.5,2.8,.5,4,8);cylY(M.gold,tx,y+40,z1-3.5,.15,.15,1.6,4);boxR(M.gold,tx,y+41,z1-3.5,.9,.15,.15);
  solidW(tx-3.4,tx+3.4,z1-7,z1,y+30);for(const yy of[20,26,32])deco('pz',z1,tx,y+yy,1.8,3,M.archL,.05)}
 cylY(M.copper,cx,y+16,cz0(z0,z1),7,7,4,10);cylY(M.copper,cx,y+20,cz0(z0,z1),7,0,7,10);cylY(M.gold,cx,y+27,cz0(z0,z1),.2,.2,2,4);
 if(!LO){deco('pz',z1,cx,y+4,5,8,M.woodD,.05);deco('pz',z1,cx,y+11,4,4,M.archL,.05);deco('pz',z1,cx,y+15,14,1,M.canteraD,.08);for(const s of[-1,1])deco('pz',z1,cx+s*5.5,y+6,1.6,4,M.archD,.05)}
 for(const s of[-1,0,1])CUR.lights.push([cx+s*10,y+2,z1+8,[1.4,.95,.6],24])}
const cz0=(a,b)=>(a+b)/2-2;
function glorieta(lx0,lx1,lz0,lz1,y){const cx=(lx0+lx1)/2,cz=(lz0+lz1)/2;hplane(M.cantera,lx0,lz0,lx1,lz1,y+.005,.25,8);cylY(M.grass,cx,y,cz,16,16,.4,16);hquad(M.grass,cx-11,cz-11,cx+11,cz+11,y+.4,.25);
 cylY(M.cantera,cx,y+.4,cz,6,6,3,8);cylY(M.cantera,cx,y+3.4,cz,4,4,2,8);cylY(M.canteraD,cx,y+5.4,cz,1.6,1.2,30,8);cylY(M.cantera,cx,y+35.4,cz,2.2,2.2,1.2,8);
 cylY(M.gold,cx,y+36.6,cz,.6,.35,3,6);for(const s of[-1,1])boxR(M.gold,cx+s*1.2,y+39,cz,2.2,.6,.2,s*.4);cylY(M.gold,cx,y+39.6,cz,.3,.3,.6,6);
 solidW(cx-6,cx+6,cz-6,cz+6,40);for(let k=0;k<4;k++){const a=k/4*TAU+PI/4;CUR.lights.push([cx+Math.cos(a)*10,y+1,cz+Math.sin(a)*10,[1.4,1.1,.7],22]);if(!LO)boxR(M.lampE,cx+Math.cos(a)*10,y+.3,cz+Math.sin(a)*10,.5,.4,.5)}
 if(!LO)for(let k=0;k<8;k++){const a=k/8*TAU;jacaranda(cx+Math.cos(a)*22,cz+Math.sin(a)*22,y,.9)}}
const FERIA=[];
function feria(lx0,lx1,lz0,lz1,y,part){hplane(M.lot,lx0,lz0,lx1,lz1,y+.005,.25,8);const cx=(lx0+lx1)/2,cz=(lz0+lz1)/2;
 if(part==='rueda'){for(const s of[-1,1]){Q4(M.paintY,cx-9,y,cz+s*2,cx-8.2,y,cz+s*2,cx+.4,y+16,cz+s*2,cx-.4,y+16,cz+s*2,0,0,s,0,0,1,1);Q4(M.paintY,cx+8.2,y,cz+s*2,cx+9,y,cz+s*2,cx+.4,y+16,cz+s*2,cx-.4,y+16,cz+s*2,0,0,s,0,0,1,1)}
  solidW(cx-9,cx+9,cz-2.5,cz+2.5,18);if(!LO){const W=new THREE.Group();const B=MB();const N0=[0,0];
   for(let k=0;k<16;k++){const a=k/16*TAU,ca=Math.cos(a),sa=Math.sin(a);const col=[[1,.84,.3],[1,.3,.65],[.3,.9,1]][k%3];mbox(B,ca*7,sa*7,0,.6,.6,.6,col,N0);mbox(B,ca*3.5,sa*3.5,0,.12,7,.12,[.9,.9,.95],N0);mbox(B,ca*6.6,sa*6.6,1.7,1.3,1.2,1.1,[.85,.2,.3],N0)}
   const g=toGeo(B,'aX',2);const wm=new THREE.Mesh(g,mat({def:'#define VCOL',emit:.85}));W.add(wm);W.position.set(cx-BX,y+16,cz-BZ0);CUR.group.add(W);FERIA.push({g:W,chunk:CUR});}
  CUR.lights.push([cx,y+10,cz+6,[1.2,.7,1],22]);CUR.lights.push([cx,y+4,cz-6,[.7,.9,1.3],16])}
 else{for(let k=0;k<6;k++)puesto(lerp(lx0+6,lx1-6,(k%3)/2),k<3?lz0+12:lz1-12,y,k<3?0:PI);if(!LO){boxR(M.pole,cx-8,y+3,lz0+3,.3,6,.3);boxR(M.pole,cx+8,y+3,lz0+3,.3,6,.3);boxR(M.feriaS,cx,y+6,lz0+3,16,3,.3)}
  for(let k=0;k<6;k++)if(!LO)boxR(LONAS[k%5],lerp(lx0+5,lx1-5,k/5),y+6.5,cz,.15,.15,.15)}}
function mercado(lx0,lx1,lz0,lz1,y){const x0=lx0+4,x1=lx1-4,z0=lz0+8,z1=lz1-8;bbox(PM[4],x0,x1,z0,z1,y,y+5,.5,true,null);solidW(x0,x1,z0,z1,y+5);
 Q4(M.metal,x0-1,y+5,z1+1,x1+1,y+5,z1+1,x1+1,y+8,(z0+z1)/2,x0-1,y+8,(z0+z1)/2,0,.7,.7,0,0,(x1-x0)*.25,6);Q4(M.metal,x1+1,y+5,z0-1,x0-1,y+5,z0-1,x0-1,y+8,(z0+z1)/2,x1+1,y+8,(z0+z1)/2,0,.7,-.7,0,0,(x1-x0)*.25,6);
 if(!LO){deco('pz',z1,(x0+x1)/2,y+4.2,16,1.6,MXSM[0],.06);for(let k=0;k<5;k++)deco('pz',z1,lerp(x0+6,x1-6,k/4),y+1.8,3.2,3,k%2?M.wStore:M.curt,.04)}
 for(let k=0;k<4;k++)puesto(lerp(lx0+8,lx1-8,k/3),lz1-3.2,y,0)}

/* ---------- distribución de la ciudad ---------- */
function lumenDistrict(i,j){const cx=i*CH+50,cz=j*CH+50;const ax=Math.abs(cx),az=Math.abs(cz);if(i>=12&&i<=14&&j>=-10&&j<=-8)return'feria';
 if(ax<500&&az<500)return'centro';if((i===0||i===-1)&&az<2400)return'paseo';if((j===0||j===-1)&&ax<2400)return'paseo';const d=Math.max(ax,az);if(d<1300)return'medio';return'colonia'}
function lotMx(p,i,j,L,y){const[lx0,lx1,lz0,lz1]=L;const dist=p.id==='lumen'?lumenDistrict(i,j):(Math.max(Math.abs(i*CH+50-p.x),Math.abs(j*CH+50-p.z))<250?'centro':'colonia');
 if(dist==='feria'){feria(lx0,lx1,lz0,lz1,y,i===13&&j===-9?'rueda':'puestos');return true}
 if(dist==='centro'){hplane(M.lot,lx0,lz0,lx1,lz1,y,.25,8);/* manzana colonial */
  const rows=[[lx0,lx1,lz0,lz0+14,'nz'],[lx0,lx1,lz1-14,lz1,'pz']];for(const[a,b,c2,e,n]of rows){let x=a;while(x<b-6){const w=Math.min(b-x,12+sr()*12);colonial(x+.3,x+w-.3,c2,e,y,n,2+(sr()<.3));x+=w}}
  for(const[n,x]of[['nx',lx0],['px',lx1]])colonial(n==='nx'?x:x-14,n==='nx'?x+14:x,lz0+15,lz1-15,y,n,2);
  if(!LO){for(let k=0;k<2;k++)if(sr()<.6)puesto(lerp(lx0+8,lx1-8,sr()),lz1+1.6,y,0);jacaranda((lx0+lx1)/2,(lz0+lz1)/2,y,.9)}return true}
 if(dist==='paseo'){hplane(M.walk,lx0,lz0,lx1,lz1,y,.5,8);const h=40+sr()*55;const sh=sr()<.5;tower(lx0+8,lx1-8-(sh?20:0),lz0+10,lz1-10,y,h);if(sh)building(lx1-26,lx1-4,lz0+20,lz1-20,y,12+sr()*10,PM[sr()*PM.length|0],{lit:.3});
  if(!LO){for(let z=lz0+6;z<lz1;z+=22){jacaranda(lx0+2,z,y,.85);jacaranda(lx1-2,z+11,y,.85)}if(sr()<.25){boxR(M.metroS,lx0+4,y+2.5,lz1-4,1.2,1.2,.1);boxR(M.pole,lx0+4,y+1,lz1-4,.1,2,.1)}}return true}
 if(dist==='colonia'||dist==='medio'){hplane(M.concrete,lx0,lz0,lx1,lz1,y,.25,8);/* manzana de casas pegadas, con calle interior de cochera */
  const shopP=dist==='medio'?.5:.3;casasRow(lx0,lx1,lz0,lz0+12,y,'nz',shopP);casasRow(lx0,lx1,lz1-12,lz1,y,'pz',shopP);casasRow(lx0,lx0+12,lz0+12,lz1-12,y,'nx',shopP*.6);casasRow(lx1-12,lx1,lz0+12,lz1-12,y,'px',shopP*.6);
  if(dist==='medio'&&sr()<.5){building(lx0+16,lx1-16,lz0+16,lz1-16,y,10+sr()*12,PM[sr()*PM.length|0],{lit:.3})}
  else if(!LO){for(let k=0;k<3;k++){const x=lerp(lx0+16,lx1-16,sr()),z=lerp(lz0+16,lz1-16,sr());sr()<.5?jacaranda(x,z,y,.8):treeAt(x,z,y,.6,k)}}
  if(!LO){for(const z of[lz0-1.6])if(sr()<.35)puesto(lerp(lx0+6,lx1-6,sr()),lz1+1.7,y,0);postePoste(lx0+1,lz1+1.2,y);postePoste(lx1-1,lz1+1.2,y);cablesAlong(lx0+1,lz1+1.2,lx1-1,lz1+1.2,y);
   if(sr()<.4){boxR(M.pole,lx1+1.2,y+1.2,lz1+1.2,.08,2.4,.08);boxR(M.alto,lx1+1.2,y+2.5,lz1+1.25,.8,.8,.02)}else if(sr()<.25){boxR(M.pole,lx0+1.2,y+1.2,lz1+1.2,.08,2.4,.08);boxR(M.topes,lx0+1.2,y+2.5,lz1+1.25,.8,.8,.02)}}
  return true}
 return false}
