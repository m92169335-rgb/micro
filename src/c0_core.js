THREE.ColorManagement.enabled=false;
const $=s=>document.querySelector(s);
const PI=Math.PI,TAU=PI*2,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t;
let _s=1234;const sr=()=>(_s=(_s*16807)%2147483647)/2147483647;const R=(a,b)=>a+sr()*(b-a);
const isTouch=matchMedia('(pointer:coarse)').matches;

/* ================= RENDERER ================= */
const canvas=$('#c');
const renderer=new THREE.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance'});
renderer.outputColorSpace=THREE.LinearSRGBColorSpace;renderer.autoClear=false;
/* profundidad de 24 bits: con 16 bits las ventanas y rayas pegadas a paredes y calle parpadeaban a distancia */
const rt=new THREE.WebGLRenderTarget(320,240,{minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter,generateMipmaps:false,depthTexture:new THREE.DepthTexture(320,240,THREE.UnsignedIntType)});
const scene=new THREE.Scene(),handScene=new THREE.Scene();
const camera=new THREE.PerspectiveCamera(70,4/3,.2,1600);camera.rotation.order='YXZ';
const handCam=new THREE.PerspectiveCamera(70,4/3,.01,5);

/* ================= SHADERS (PS1) ================= */
const NL=6;
function mkU(){return{uLP:{value:Array.from({length:NL},()=>new THREE.Vector3())},uLC:{value:Array.from({length:NL},()=>new THREE.Vector3())},uLR:{value:new Array(NL).fill(1)},uSkyC:{value:new THREE.Color()},uGndC:{value:new THREE.Color()},uMoonD:{value:new THREE.Vector3(-.3,.75,.6).normalize()},uMoonC:{value:new THREE.Color()},uFogC:{value:new THREE.Color()},uFogN:{value:20},uFogF:{value:100},uSnap:{value:new THREE.Vector2(160,120)},uAff:{value:.3},uWet:{value:0},uLit:{value:1}}}
const G=mkU(),HG=mkU();
const VS=(D='')=>`#define NL ${NL}
${D}
uniform vec3 uLP[NL];uniform vec3 uLC[NL];uniform float uLR[NL];
uniform vec3 uSkyC,uGndC,uMoonD,uMoonC,uFogC;uniform float uFogN,uFogF,uWet,uLit;uniform vec2 uSnap,uUvOff;
attribute vec3 aL;
#ifdef VCOL
attribute vec3 aCol;
#endif
#ifdef CAR
attribute float aPaint;attribute float aEm;uniform vec4 uL;uniform vec3 uPaint;
#ifdef USE_INSTANCING
attribute vec4 iL;
#endif
#endif
#ifdef PED
attribute vec4 aPart;attribute vec4 iA;attribute vec4 iB;
mat3 rx(float a){float c=cos(a),s=sin(a);return mat3(1.,0.,0.,0.,c,s,0.,-s,c);}
#endif
varying vec3 vUv;varying vec2 vUvP;varying vec3 vLight;varying float vFog;varying vec3 vCol;varying float vEm;
void main(){
 vec3 pos=position;vec3 nr=normal;vCol=vec3(1.);vEm=0.;
#ifdef VCOL
 vCol=aCol;
#endif
#ifdef CAR
#ifdef USE_INSTANCING
 vec4 lf=iL;vec3 pc=vec3(1.);
#ifdef USE_INSTANCING_COLOR
 pc=instanceColor;
#endif
#else
 vec4 lf=uL;vec3 pc=uPaint;
#endif
 vCol=mix(vCol,vCol*pc,aPaint);
 float em=0.;if(aEm>.5&&aEm<1.5)em=.15+lf.x*.85;else if(aEm>1.5&&aEm<2.5)em=.25+lf.x*.35+lf.y*.6;else if(aEm>2.5&&aEm<3.5)em=(lf.z>.5&&lf.z<1.5)?1.:.12;else if(aEm>3.5&&aEm<4.5)em=lf.z>1.5?1.:.12;else if(aEm>4.5)em=lf.x*.9;
 float burnt=step(.95,lf.w),dmg=burnt>.5?0.:lf.w;
 /* abolladuras: cada vértice se hunde un poco según el daño (mismo valor en vértices compartidos: sin grietas) */
 if(dmg>.01){float hh=fract(sin(dot(floor(position*2.7),vec3(12.9898,78.233,37.719)))*43758.5453);pos.xz*=1.-dmg*.07*hh;pos.y-=dmg*.16*hh*step(.7,position.y);vCol*=1.-dmg*.35*hh;if(aPaint<.5&&aEm<.5&&vCol.b>.5)vCol*=1.-dmg*.5;}
 vEm=em*(1.-burnt)*(1.-dmg*.4*step(.5,aEm)*step(aEm,1.5));vCol*=1.-burnt*.8;
#endif
#ifdef PED
 float pid=aPart.x;vec3 pv=aPart.yzw;float ph=iA.x,amp=iA.y,aim=iA.z;float ang=0.;
 if(pid>.5&&pid<1.5)ang=sin(ph)*amp;else if(pid>1.5&&pid<2.5)ang=-sin(ph)*amp;
 else if(pid>2.5&&pid<3.5)ang=-sin(ph)*amp*.8;else if(pid>3.5&&pid<4.5)ang=mix(sin(ph)*amp*.8,-1.5,aim);
 else if(pid>4.5&&pid<5.5)ang=iB.z;
 if(ang!=0.){mat3 r=rx(ang);pos=pv+r*(pos-pv);nr=r*nr;}
 vCol=mix(vCol,vec3(2.2,.35,.3),iB.y);
#endif
 vec4 lp=vec4(pos,1.);
#ifdef USE_INSTANCING
 lp=instanceMatrix*lp;nr=mat3(instanceMatrix)*nr;
#endif
 vec4 wp=modelMatrix*lp;
 vec3 n=normalize(mat3(modelMatrix)*nr);
 /* con lluvia, lo horizontal se oscurece y brilla más con las luces (charcos) */
 float wt=uWet*smoothstep(.75,.95,n.y);
 vec3 L=(mix(uGndC,uSkyC,n.y*.5+.5)+uMoonC*max(dot(n,uMoonD),0.))*(1.-.45*wt)+aL*uLit*(1.+wt*1.3)+uFogC*.55*wt;
#ifdef PED
 L+=vec3(1.25,.85,.45)*iA.w;
#endif
 for(int i=0;i<NL;i++){vec3 d=uLP[i]-wp.xyz;float dl=length(d)+1e-4;float a=clamp(1.-dl/uLR[i],0.,1.);a*=a;L+=uLC[i]*a*(max(dot(n,d/dl),0.)*.75+.25)*(1.+wt*2.2)*(.35+.65*uLit);}
 vLight=L;
 vec4 mv=viewMatrix*wp;
 vFog=smoothstep(uFogN,uFogF,length(mv.xyz));
 vec4 p=projectionMatrix*mv;
 /* sin temblor de vértices: hacía que paredes, calles y ventanas parpadearan al moverse */
 vUv=vec3((uv+uUvOff)*p.w,p.w);vUvP=uv+uUvOff;gl_Position=p;}`;
const FS=`uniform sampler2D map;uniform vec3 uColor,uFogC;uniform float uEmit,uAlphaTest,uOpacity,uAff,uAdd;
varying vec3 vUv;varying vec2 vUvP;varying vec3 vLight;varying float vFog;varying vec3 vCol;varying float vEm;
void main(){vec4 t=texture2D(map,vUvP);if(t.a<uAlphaTest)discard;
 if(uAdd>.5){gl_FragColor=vec4(t.rgb*uColor*(1.-vFog),t.a*uOpacity);return;}
 float e=min(uEmit+vEm,1.);vec3 c=t.rgb*uColor*vCol*(min(vLight,vec3(1.6))*(1.-e)+uEmit+vEm);
 gl_FragColor=vec4(mix(c,uFogC,vFog*(1.-.6*e)),t.a*uOpacity);}`;

const ANISO=Math.min(8,renderer.capabilities.getMaxAnisotropy()||1);
/* texturas al doble de resolución: mismo dibujo, letras, círculos y degradados más nítidos y grano más fino */
const TEXK=2;
function tex(w,h,draw,rep=true,k=TEXK){const c=document.createElement('canvas');c.width=w*k;c.height=h*k;c.__lw=w;c.__lh=h;const g=c.getContext('2d');g.scale(k,k);g.imageSmoothingEnabled=false;
 const di=g.drawImage.bind(g);g.drawImage=(im,...a)=>a.length===2&&im.__lw?di(im,a[0],a[1],im.__lw,im.__lh):di(im,...a);draw(g,w,h);const t=new THREE.CanvasTexture(c);t.magFilter=THREE.NearestFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.anisotropy=ANISO;t.generateMipmaps=true;t.colorSpace=THREE.NoColorSpace;if(rep)t.wrapS=t.wrapT=THREE.RepeatWrapping;t.g=g;t.w=w;t.h=h;return t}
const WHITE=tex(2,2,g=>{g.fillStyle='#fff';g.fillRect(0,0,2,2)});
function mat(o={},U=G){const m=new THREE.ShaderMaterial({uniforms:{...U,map:{value:o.map||WHITE},uColor:{value:new THREE.Color(o.color??0xffffff)},uEmit:{value:o.emit||0},uAlphaTest:{value:o.alpha||0},uOpacity:{value:o.opacity??1},uAdd:{value:o.add?1:0},uUvOff:{value:new THREE.Vector2()},uL:{value:new THREE.Vector4(0,0,0,0)},uPaint:{value:new THREE.Color(1,1,1)}},vertexShader:VS(o.def||''),fragmentShader:FS,transparent:!!(o.transparent||o.add),side:o.side??THREE.FrontSide,depthWrite:!(o.transparent||o.add)});if(o.add)m.blending=THREE.AdditiveBlending;return m}

/* ================= TEXTURES ================= */
function speck(g,w,h,n,cols,a){const k=g.getTransform?Math.round(g.getTransform().a)||1:1;n*=k*k*.7;for(let i=0;i<n;i++){g.globalAlpha=a*(.3+sr()*.7);g.fillStyle=cols[sr()*cols.length|0];g.fillRect((sr()*w*k|0)/k,(sr()*h*k|0)/k,(1+(sr()<.2))/k,1/k)}g.globalAlpha=1}
function txt(g,s,x,y,maxW,font,col,al='center'){g.font=font;g.fillStyle=col;g.textAlign=al;g.textBaseline='middle';const m=g.measureText(s).width;g.save();g.translate(x,y);if(m>maxW)g.scale(maxW/m,1);g.fillText(s,0,0);g.restore()}
const SANS='"Arial Black","Arial Narrow",Arial,Helvetica,sans-serif';
const T={};
const brick=(b,mo)=>tex(64,64,g=>{g.fillStyle=mo;g.fillRect(0,0,64,64);for(let r=0;r<8;r++)for(let c=-1;c<5;c++){const x=c*16+(r%2?8:0),v=R(-20,20);g.fillStyle=`rgb(${b[0]+v|0},${b[1]+v*.6|0},${b[2]+v*.5|0})`;g.fillRect(x+1,r*8+1,15,7)}speck(g,64,64,420,['#000','#fff','#6a2a1a'],.16)});
T.brick=brick([168,80,52],'#5e4c46');T.brickD=brick([128,54,40],'#4a3c38');T.brickT=brick([132,100,72],'#5a4e44');
const flat=(base,n,cols,a,extra)=>tex(64,64,(g,w,h)=>{g.fillStyle=base;g.fillRect(0,0,w,h);if(extra)extra(g,w,h);speck(g,w,h,n,cols,a)});
T.walk=flat('#8e8e96',700,['#5a5a62','#b8b8c0','#6e6e78'],.35,g=>{g.fillStyle='#62626a';g.fillRect(0,0,64,1);g.fillRect(0,0,1,64);g.fillRect(0,32,64,1);g.fillRect(32,0,1,64);g.strokeStyle='rgba(50,50,58,.75)';g.beginPath();g.moveTo(5,40);g.lineTo(12,46);g.lineTo(10,56);g.moveTo(40,8);g.lineTo(47,13);g.lineTo(52,12);g.stroke();for(let i=0;i<14;i++){g.fillStyle='rgba(40,40,46,.55)';g.fillRect(sr()*64|0,sr()*64|0,2,2)}g.fillStyle='rgba(60,48,36,.25)';g.beginPath();g.ellipse(48,48,9,5,0,0,TAU);g.fill()});
T.asph=flat('#33333c',1200,['#1e1e24','#55555f','#44444c'],.6,g=>{g.strokeStyle='#1a1a20';for(let k=0;k<3;k++){g.beginPath();let x=sr()*64,y=0;g.moveTo(x,y);while(y<64){x+=R(-4,4);y+=R(3,7);g.lineTo(x,y)}g.stroke()}g.fillStyle='rgba(8,8,12,.35)';g.beginPath();g.ellipse(20,40,10,6,0,0,TAU);g.fill()});
T.glow=tex(32,32,g=>{const gr=g.createRadialGradient(16,16,0,16,16,16);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.5,'rgba(255,255,255,.45)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,32,32)},false);
T.beam=tex(8,32,g=>{const gr=g.createLinearGradient(0,32,0,0);gr.addColorStop(0,'rgba(255,255,255,0)');gr.addColorStop(1,'rgba(255,255,255,1)');g.fillStyle=gr;g.fillRect(0,0,8,32)},false);
T.grime=tex(8,32,g=>{const gr=g.createLinearGradient(0,32,0,0);gr.addColorStop(0,'rgba(8,6,12,.8)');gr.addColorStop(1,'rgba(8,6,12,0)');g.fillStyle=gr;g.fillRect(0,0,8,32)},false);
T.streak=tex(128,32,g=>{for(let i=0;i<40;i++){const x=sr()*128|0,l=8+sr()*24;const gr=g.createLinearGradient(0,0,0,l);gr.addColorStop(0,'rgba(8,6,12,.55)');gr.addColorStop(1,'rgba(8,6,12,0)');g.fillStyle=gr;g.fillRect(x,0,1+(sr()*2|0),l)}},false);
const puddle=cols=>tex(48,32,(g,w,h)=>{g.fillStyle='#090c1e';for(let i=0;i<6;i++){g.beginPath();g.ellipse(R(15,33),R(11,21),R(6,13),R(4,8),0,0,TAU);g.fill()}g.globalCompositeOperation='source-atop';cols.forEach((c,i)=>{g.fillStyle=c;g.globalAlpha=.6;g.fillRect(8+i*12+R(-2,2),0,R(3,6),h);g.globalAlpha=.22;g.fillRect(5+i*12,0,11,h)});g.globalAlpha=1;g.fillStyle='rgba(255,255,255,.4)';for(let i=0;i<8;i++)g.fillRect(R(0,w)|0,R(0,h)|0,2,1);g.globalCompositeOperation='source-over'},false);
T.pudM=puddle(['#ff3020','#ffc72c','#fff0c8']);T.pudV=puddle(['#2a52ff','#f2c94c','#ffd890']);T.pudS=puddle(['#fff4d0','#f26b1d','#00c070']);T.pudB=puddle(['#6a80ff','#ffb060']);
T.standee=tex(32,64,(g,w,h)=>{g.clearRect(0,0,w,h);g.fillStyle='#b8141a';g.fillRect(2,0,28,64);g.fillStyle='#1a0a0a';g.fillRect(6,8,20,40);g.fillStyle='#f2c94c';g.beginPath();g.arc(16,20,5,0,TAU);g.fill();g.fillRect(11,26,10,18);txt(g,'MEDIANOCHE',16,53,26,`bold 6px ${SANS}`,'#f2c94c');txt(g,'EN TECOLOTE',16,59,26,`bold 6px ${SANS}`,'#f2c94c');txt(g,'YA EN VHS',16,4,26,`bold 5px ${SANS}`,'#fff')},false);
T.busAd=tex(32,48,(g,w,h)=>{const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,'#1a1060');gr.addColorStop(1,'#d8407a');g.fillStyle=gr;g.fillRect(0,0,w,h);txt(g,'TECOLOTE',16,10,28,`bold 9px ${SANS}`,'#fff');txt(g,'93.3 FM',16,19,28,`bold 7px ${SANS}`,'#ffd54a');g.fillStyle='#ffd54a';g.beginPath();g.arc(16,33,7,0,TAU);g.fill();txt(g,'la radio de la madrugada',16,44,30,`5px ${SANS}`,'#fff')},false);
T.busSign=tex(16,16,(g,w,h)=>{g.fillStyle='#1e4fd8';g.fillRect(0,0,16,16);g.fillStyle='#fff';g.fillRect(3,4,10,6);g.fillStyle='#1e4fd8';g.fillRect(4,5,8,2);g.fillStyle='#fff';g.fillRect(4,11,2,2);g.fillRect(10,11,2,2)},false);
T.lot=flat('#3c3c44',900,['#26262c','#5a5a62'],.5);
T.grass=flat('#26341f',1100,['#1a2414','#3a4a2a','#2e2a1e'],.7);
T.forest=flat('#24241c',1200,['#16160f','#3a3a28','#2c3a20'],.7);
T.needle=tex(32,32,g=>{g.fillStyle='#2a4428';g.fillRect(0,0,32,32);for(let i=0;i<160;i++){g.fillStyle=sr()<.5?'#1a2e1a':'#3c5a34';g.fillRect(sr()*32|0,sr()*32|0,1,2+sr()*3|0)}});
T.bark=tex(16,32,g=>{g.fillStyle='#4a3a2c';g.fillRect(0,0,16,32);for(let i=0;i<10;i++){g.fillStyle=sr()<.5?'#2e241c':'#5e4a38';g.fillRect(sr()*16|0,0,1,32)}});
T.plaster=flat('#b4b4ba',300,['#9a9aa0','#c8c8cc'],.4);
T.siding=tex(64,64,g=>{g.fillStyle='#a2a8b2';g.fillRect(0,0,64,64);for(let y=0;y<64;y+=8){g.fillStyle='#6e7480';g.fillRect(0,y+7,64,1);g.fillStyle='#b8bec8';g.fillRect(0,y,64,1)}speck(g,64,64,200,['#80868f'],.4)});
T.stone=tex(64,64,g=>{g.fillStyle='#4e4a46';g.fillRect(0,0,64,64);for(let y=0;y<64;y+=10)for(let x=-(y%20?6:0);x<64;x+=14){const v=R(-22,22);g.fillStyle=`rgb(${128+v|0},${120+v|0},${108+v|0})`;g.fillRect(x+1,y+1,12+(sr()*3|0),8)}speck(g,64,64,300,['#000','#ddd'],.15)});
T.roof=tex(64,64,g=>{g.fillStyle='#2e2a2c';g.fillRect(0,0,64,64);for(let y=0;y<64;y+=8)for(let x=-(y%16?4:0);x<64;x+=8){const v=R(-10,10);g.fillStyle=`rgb(${60+v|0},${54+v|0},${56+v|0})`;g.fillRect(x+1,y+1,7,6)}});
T.wood=tex(64,64,g=>{for(let x=0;x<64;x+=8){const v=R(-16,16);g.fillStyle=`rgb(${132+v|0},${82+v*.7|0},${48+v*.5|0})`;g.fillRect(x,0,8,64);g.fillStyle='rgba(40,20,10,.5)';g.fillRect(x,0,1,64);g.fillRect(x,sr()*64|0,8,1)}speck(g,64,64,300,['#5a3418','#b07a48'],.35)});
T.carpet=tex(32,32,g=>{g.fillStyle='#1d2a6e';g.fillRect(0,0,32,32);for(let i=0;i<40;i++){g.fillStyle=['#d23a5a','#f2c94c','#2fb8b8','#7a4ad8'][i%4];g.fillRect(sr()*32|0,sr()*32|0,2,1)}});
T.tile=tex(16,16,g=>{for(let y=0;y<2;y++)for(let x=0;x<2;x++){g.fillStyle=(x+y)%2?'#c8c8c0':'#e8e8e0';g.fillRect(x*8,y*8,8,8)}});
T.metal=flat('#9a9ca4',300,['#7a7c84','#c0c2c8'],.4);

/* ---- signs and decals ---- */
const moon=(g,x,y,r,c,bg)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,TAU);g.fill();g.fillStyle=bg;g.beginPath();g.arc(x+r*.45,y-r*.25,r*.85,0,TAU);g.fill()};
const pine=(g,x,y,s)=>{g.fillStyle='#4ac86a';for(let i=0;i<3;i++){g.beginPath();g.moveTo(x,y+i*s*.22);g.lineTo(x-s*(.22+i*.1),y+s*(.34+i*.22));g.lineTo(x+s*(.22+i*.1),y+s*(.34+i*.22));g.fill()}g.fillStyle='#8a5a2a';g.fillRect(x-1,y+s*.78,3,s*.18)};
T.bb=tex(256,40,(g,w,h)=>{const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,'#5a1f9a');gr.addColorStop(1,'#2a0c5a');g.fillStyle=gr;g.fillRect(0,0,w,h);g.fillStyle='#ff4fd8';g.fillRect(0,0,w,2);g.fillRect(0,h-2,w,2);g.fillStyle='#4ff0ff';for(const x of[10,24]){g.beginPath();g.moveTo(x,h/2);g.lineTo(x+13,h/2-10);g.lineTo(x+13,h/2+10);g.fill()}txt(g,'REWIND VIDEO',w/2+20,h/2+3,w-64,`bold 27px ${SANS}`,'#ff4fd8');txt(g,'REWIND VIDEO',w/2+18,h/2+1,w-64,`bold 27px ${SANS}`,'#e8fdff')},false);
T.mcd=tex(192,40,(g,w,h)=>{g.fillStyle='#1a1a4a';g.fillRect(0,0,w,h);g.fillStyle='#ff8a1c';g.fillRect(0,0,w,3);g.fillRect(0,h-3,w,3);moon(g,20,20,12,'#ffd54a','#1a1a4a');txt(g,'BURGER LUNA',w/2+14,h/2+1,w-52,`bold 24px ${SANS}`,'#ffb03a')},false);
const crown=(g,x,y,s)=>{g.fillStyle='#ffc72c';g.beginPath();g.moveTo(x,y+s);g.lineTo(x,y+s*.25);g.lineTo(x+s*.25,y+s*.6);g.lineTo(x+s*.5,y);g.lineTo(x+s*.75,y+s*.6);g.lineTo(x+s,y+s*.25);g.lineTo(x+s,y+s);g.fill()};
T.fries=tex(32,32,g=>{g.fillStyle='#ff8a1c';g.fillRect(0,0,32,32);moon(g,15,14,10,'#fff4d8','#ff8a1c');txt(g,'24H',16,28,22,`bold 7px ${SANS}`,'#1a1a4a')},false);
T.friesTop=tex(32,16,g=>{g.fillStyle='#d88a3a';g.fillRect(0,0,32,16);for(let i=0;i<16;i++){g.fillStyle='#fff0c8';g.fillRect(sr()*32|0,sr()*16|0,2,1)}});
T.mcdSmall=tex(32,24,g=>{g.fillStyle='#1a1a4a';g.fillRect(0,0,32,24);moon(g,15,12,8,'#ffd54a','#1a1a4a')},false);
T.s812=tex(64,40,(g,w,h)=>{g.fillStyle='#14123a';g.fillRect(0,0,w,h);g.fillStyle='#1ad8c8';g.fillRect(0,0,w,4);g.fillStyle='#ff4f9a';g.fillRect(0,h-4,w,4);moon(g,18,20,10,'#ffe27a','#14123a');txt(g,'24',46,21,30,`bold 22px ${SANS}`,'#fff')},false);
T.nite=tex(256,32,(g,w,h)=>{g.fillStyle='#14123a';g.fillRect(0,0,w,h);g.fillStyle='#1ad8c8';g.fillRect(0,0,w,3);g.fillStyle='#ff4f9a';g.fillRect(0,h-3,w,3);moon(g,18,16,10,'#ffe27a','#14123a');txt(g,'NITE-MART 24',w/2+12,h/2+1,w-48,`bold 22px ${SANS}`,'#f4f4ff')},false);
T.donut=tex(256,24,(g,w,h)=>{g.fillStyle='#7a1a1a';g.fillRect(0,0,w,h);txt(g,'donas glaseadas',56,13,96,`italic 16px Georgia,serif`,'#f4dcc0');g.fillStyle='#f4ead8';g.fillRect(110,1,36,22);txt(g,'2×$1',128,13,32,`bold 15px ${SANS}`,'#7a1a1a');txt(g,'recién hechas cada noche',200,13,104,`italic 15px Georgia,serif`,'#f4dcc0')},false);
T.quik=tex(192,32,(g,w,h)=>{g.fillStyle='#173a24';g.fillRect(0,0,w,h);g.fillStyle='#e8d8a0';g.fillRect(0,0,w,2);g.fillRect(0,h-2,w,2);pine(g,16,3,24);txt(g,'PINO GAS',84,17,100,`bold 22px Georgia,serif`,'#f2e6c0');txt(g,'& MARKET',164,17,46,`bold 9px ${SANS}`,'#9ad8a0')},false);
T.street=tex(96,20,(g,w,h)=>{g.fillStyle='#1e4fd8';g.fillRect(0,0,w,h);g.strokeStyle='#fff';g.strokeRect(1.5,1.5,w-3,h-3);txt(g,'Av. Tecolote',w/2,11,w-12,`bold 14px ${SANS}`,'#fff')},false);
T.street2=tex(96,20,(g,w,h)=>{g.fillStyle='#1e4fd8';g.fillRect(0,0,w,h);g.strokeStyle='#fff';g.strokeRect(1.5,1.5,w-3,h-3);txt(g,'Calle 33',w/2,11,w-12,`bold 14px ${SANS}`,'#fff')},false);
T.noleft=tex(24,32,(g,w,h)=>{g.fillStyle='#f4f4f4';g.fillRect(0,0,w,h);g.strokeStyle='#d01818';g.lineWidth=2;g.beginPath();g.arc(12,12,9,0,TAU);g.stroke();g.strokeStyle='#111';g.beginPath();g.moveTo(14,18);g.lineTo(14,10);g.lineTo(8,10);g.stroke();g.strokeStyle='#d01818';g.beginPath();g.moveTo(6,6);g.lineTo(18,18);g.stroke();g.fillStyle='#111';g.fillRect(3,24,18,1);g.fillRect(3,27,14,1)},false);
T.walkman=tex(16,16,g=>{g.fillStyle='#111';g.fillRect(0,0,16,16);g.fillStyle='#f4f4f4';g.fillRect(7,2,2,2);g.fillRect(6,5,4,5);g.fillRect(5,10,2,4);g.fillRect(9,10,2,4)},false);
T.payph=tex(32,64,(g,w,h)=>{g.fillStyle='#c8ccd0';g.fillRect(0,0,w,h);g.fillStyle='#1aa0e8';g.fillRect(0,0,w,12);txt(g,'TELÉFONO',16,6,28,`bold 7px ${SANS}`,'#fff');g.fillStyle='#1e2a9a';g.fillRect(18,18,10,34);g.fillStyle='#e8f0ff';g.fillRect(20,22,6,26);g.fillStyle='#333';g.fillRect(4,18,10,14);g.fillStyle='#777';for(let i=0;i<9;i++)g.fillRect(5+(i%3)*3,34+(i/3|0)*4,2,2);speck(g,w,h,60,['#222','#555'],.5)},false);
T.news=tex(32,48,(g,w,h)=>{g.fillStyle='#d8d8d0';g.fillRect(0,0,w,h);g.fillStyle='#202830';g.fillRect(4,6,24,14);for(let i=0;i<14;i++){g.fillStyle=['#e23','#fd3','#3af','#fff','#222'][i%5];g.fillRect(sr()*28|0,sr()*44|0,4,3)}g.strokeStyle='#333';for(let i=0;i<6;i++){g.beginPath();g.moveTo(sr()*32,20+sr()*28);g.lineTo(sr()*32,20+sr()*28);g.stroke()}},false);
T.vend=tex(32,64,(g,w,h)=>{g.fillStyle='#b8121a';g.fillRect(0,0,w,h);g.fillStyle='#fff';g.fillRect(3,4,18,40);g.fillStyle='#b8121a';txt(g,'FIZZ',12,24,16,`bold 9px ${SANS}`,'#b8121a');g.fillStyle='#222';g.fillRect(23,8,6,20);g.fillStyle='#ddd';g.fillRect(24,30,4,4);g.fillStyle='#111';g.fillRect(3,48,26,8)},false);
T.graff=tex(128,48,(g,w,h)=>{g.clearRect(0,0,w,h);g.lineCap='round';for(let k=0;k<3;k++){g.strokeStyle=['#f0f0f0','#c8c8d8','#e0e0ff'][k];g.lineWidth=2+k%2;g.beginPath();let x=8+k*30,y=20+R(-6,6);g.moveTo(x,y);for(let i=0;i<14;i++){x+=R(2,8);y=20+R(-14,14);g.lineTo(x,y)}g.stroke()}},false);
T.barrier=tex(64,16,g=>{for(let x=-16;x<64;x+=16){g.fillStyle='#f26b1d';g.beginPath();g.moveTo(x,16);g.lineTo(x+8,0);g.lineTo(x+16,0);g.lineTo(x+8,16);g.fill();g.fillStyle='#eee';g.beginPath();g.moveTo(x+8,16);g.lineTo(x+16,0);g.lineTo(x+24,0);g.lineTo(x+16,16);g.fill()}});
T.closed=tex(32,24,(g,w,h)=>{g.fillStyle='#f4f0e0';g.fillRect(0,0,w,h);txt(g,'CERRADO',16,8,28,`bold 7px ${SANS}`,'#c01818');txt(g,'vuelvo en 5',16,17,28,`7px ${SANS}`,'#333')},false);
T.plaque=tex(48,16,(g,w,h)=>{g.fillStyle='#b8a060';g.fillRect(0,0,w,h);g.fillStyle='#6a5420';g.fillRect(1,1,w-2,1);txt(g,'OFICINA 2B',24,9,42,`bold 8px ${SANS}`,'#2a2010')},false);
T.p999=tex(24,36,(g,w,h)=>{g.fillStyle='#4a1f8a';g.fillRect(0,0,w,h);txt(g,'TODO',12,7,20,`bold 6px ${SANS}`,'#fff');txt(g,'$9.99',12,22,22,`bold 10px ${SANS}`,'#f2c94c')},false);
T.rent=tex(36,40,(g,w,h)=>{g.fillStyle='#f2c94c';g.fillRect(0,0,w,h);g.fillStyle='#111';g.fillRect(2,2,32,18);txt(g,'RENTA 1',18,7,30,`bold 8px ${SANS}`,'#fff');txt(g,'LLEVA 1',18,15,30,`bold 8px ${SANS}`,'#fff');txt(g,'¡GRATIS!',18,29,30,`bold 8px ${SANS}`,'#c01818')},false);
T.hotdog=tex(24,48,(g,w,h)=>{g.fillStyle='#1d7a2a';g.fillRect(0,0,w,h);g.fillStyle='#e8a848';g.beginPath();g.ellipse(12,30,6,15,0,0,TAU);g.fill();g.fillStyle='#b8402a';g.beginPath();g.ellipse(12,30,3.5,15,0,0,TAU);g.fill();g.strokeStyle='#ffd54a';g.beginPath();for(let y=18;y<44;y+=3)g.lineTo(12+(y%6?2:-2),y);g.stroke();txt(g,'100%',12,6,20,`bold 6px ${SANS}`,'#fff');txt(g,'RES',12,12,20,`bold 6px ${SANS}`,'#fff')},false);
T.estrenos=tex(64,16,(g,w,h)=>{g.fillStyle='#c01818';g.fillRect(0,0,w,h);txt(g,'NUEVOS ESTRENOS',32,9,60,`bold 9px ${SANS}`,'#f2c94c')},false);
T.rewind=tex(64,16,(g,w,h)=>{g.fillStyle='#4a1f8a';g.fillRect(0,0,w,h);txt(g,'SÉ AMABLE: REBOBINA',32,9,60,`bold 8px ${SANS}`,'#fff')},false);
T.devol=tex(32,16,(g,w,h)=>{g.fillStyle='#4a1f8a';g.fillRect(0,0,w,h);txt(g,'DEVOLUCIONES',16,8,30,`bold 6px ${SANS}`,'#f2c94c')},false);

/* windows */
const winTex=(lit,col)=>tex(16,24,(g,w,h)=>{g.fillStyle='#2a2a30';g.fillRect(0,0,w,h);if(lit){const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,col[0]);gr.addColorStop(1,col[1]);g.fillStyle=gr;g.fillRect(2,2,12,20);g.fillStyle='rgba(0,0,0,.25)';for(let y=3;y<22;y+=3)g.fillRect(2,y,12,1)}else{g.fillStyle='#10142e';g.fillRect(2,2,12,20);g.fillStyle='#2a3470';g.fillRect(3,3,4,8)}g.fillStyle='#2a2a30';g.fillRect(7,2,2,20)},false);
T.winD=winTex(false);T.winW=winTex(true,['#ffd88a','#d89040']);T.winC=winTex(true,['#c8d8ff','#7890d0']);
const shopWin=(bg1,bg2,fn)=>tex(128,64,(g,w,h)=>{const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,bg1);gr.addColorStop(1,bg2);g.fillStyle=gr;g.fillRect(0,0,w,h);fn(g,w,h);g.fillStyle='#22222a';g.fillRect(0,0,w,2);g.fillRect(0,h-2,w,2);g.fillRect(42,0,2,h);g.fillRect(85,0,2,h)},false);
T.wVid=shopWin('#f2d890','#c89848',(g,w,h)=>{for(let r=0;r<3;r++)for(let x=2;x<w;x+=5){g.fillStyle=`hsl(${sr()*360|0},70%,${35+sr()*30|0}%)`;g.fillRect(x,14+r*16,4,12)}g.fillStyle='#c01818';g.fillRect(50,4,30,8)});
T.wMcd=shopWin('#fff4d8','#f0d8a0',(g,w,h)=>{g.fillStyle='#1a1a4a';g.fillRect(0,4,w,9);for(let x=4;x<w;x+=10){g.fillStyle='#ff8a1c';g.fillRect(x,6,6,4)}for(let i=0;i<22;i++){g.fillStyle=['#d8281e','#ffc72c','#2a6ad8','#fff','#3ab848'][i%5];g.fillRect(sr()*w|0,18+sr()*30|0,4+sr()*8|0,4+sr()*10|0)}g.fillStyle='#1a1a4a';g.fillRect(0,48,w,14);g.fillStyle='#ff8a1c';g.fillRect(0,48,w,2)});
T.wStore=shopWin('#fbf6e4','#e8e0c0',(g,w,h)=>{for(let r=0;r<3;r++)for(let x=1;x<w;x+=3){g.fillStyle=`hsl(${sr()*360|0},60%,${45+sr()*25|0}%)`;g.fillRect(x,10+r*14,2,8)}g.fillStyle='#dfe8ff';g.fillRect(96,6,30,50)});
T.wQuik=shopWin('#d8b070','#8a6030',(g,w,h)=>{for(let r=0;r<2;r++)for(let x=2;x<w;x+=4){g.fillStyle=`hsl(${sr()*360|0},40%,${30+sr()*20|0}%)`;g.fillRect(x,20+r*18,3,10)}});
T.glassD=tex(16,16,g=>{g.fillStyle='#0c1024';g.fillRect(0,0,16,16);g.fillStyle='#1c2650';g.fillRect(2,2,5,12)},false);

/* interior textures */
T.vhs=tex(128,64,(g,w,h)=>{g.fillStyle='#1a1410';g.fillRect(0,0,w,h);for(let r=0;r<2;r++){for(let x=1;x<w;x+=8){const hue=sr()*360|0;g.fillStyle=`hsl(${hue},${55+sr()*35|0}%,${30+sr()*30|0}%)`;g.fillRect(x,3+r*32,7,27);g.fillStyle='rgba(255,255,255,.7)';g.fillRect(x+1,5+r*32+(sr()*8|0),5,2);g.fillStyle=`hsl(${(hue+180)%360},70%,60%)`;g.fillRect(x+1,20+r*32,5,6)}g.fillStyle='#6a5040';g.fillRect(0,30+r*32,w,2)}},true);
T.prod=tex(128,64,(g,w,h)=>{g.fillStyle='#e8e8e4';g.fillRect(0,0,w,h);for(let r=0;r<3;r++){for(let x=1;x<w;){const bw=3+(sr()*5|0);g.fillStyle=`hsl(${sr()*360|0},${50+sr()*40|0}%,${35+sr()*30|0}%)`;g.fillRect(x,3+r*21,bw,15);x+=bw+1}g.fillStyle='#9a9aa0';g.fillRect(0,18+r*21,w,3);g.fillStyle='#ffe27a';for(let x=4;x<w;x+=16)g.fillRect(x,19+r*21,5,2)}},true);
T.fridge=tex(64,64,(g,w,h)=>{g.fillStyle='#d8ecff';g.fillRect(0,0,w,h);for(let r=0;r<4;r++)for(let x=2;x<w;x+=4){g.fillStyle=`hsl(${[0,200,120,30,280][sr()*5|0]},70%,${40+sr()*20|0}%)`;g.fillRect(x,4+r*15,3,10)}g.fillStyle='#888c94';for(let x=0;x<w;x+=21)g.fillRect(x,0,2,h);g.fillRect(0,0,w,2)});
T.desk=tex(128,96,(g,w,h)=>drawDesktop(g,w,h,false),false);
T.lava=tex(16,40,(g,w,h)=>{},false);
T.tv=tex(32,24,()=>{},false,1);
T.blinds=tex(64,96,(g,w,h)=>{const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,'#0a1240');gr.addColorStop(1,'#2a3a9a');g.fillStyle=gr;g.fillRect(0,0,w,h);for(let i=0;i<9;i++){const x=sr()*w|0,bw=6+sr()*12|0,top=30+sr()*40|0;g.fillStyle='#0a0e2a';g.fillRect(x,top,bw,h);for(let y=top+3;y<h;y+=4)for(let xx=x+1;xx<x+bw-1;xx+=3)if(sr()<.45){g.fillStyle=sr()<.7?'#ffe0a0':'#c8e0ff';g.fillRect(xx,y,1,1)}}for(let i=0;i<30;i++){g.fillStyle='#fff';g.fillRect(sr()*w|0,sr()*30|0,1,1)}for(let y=0;y<h;y+=6){g.fillStyle='#6e78c0';g.fillRect(0,y,w,3);g.fillStyle='#98a4e8';g.fillRect(0,y,w,1)}},false);
T.poster=tex(64,48,(g,w,h)=>{g.fillStyle='#111';g.fillRect(0,0,w,h);const gr=g.createLinearGradient(0,4,0,32);gr.addColorStop(0,'#2a5ab8');gr.addColorStop(.6,'#f2a040');gr.addColorStop(1,'#c0401a');g.fillStyle=gr;g.fillRect(4,4,56,30);g.fillStyle='#1a2a1a';for(let x=4;x<60;x+=2)g.fillRect(x,24+Math.sin(x*.3)*3|0,2,12);g.fillStyle='#3a6ad8';g.fillRect(4,30,56,4);txt(g,'PERSEVERANCIA',32,41,52,'bold 9px Georgia,serif','#c8a860')},false);
T.band=tex(32,48,(g,w,h)=>{g.fillStyle='#1a1a1a';g.fillRect(0,0,w,h);g.fillStyle='#c01818';g.fillRect(3,3,26,26);g.fillStyle='#111';g.beginPath();g.arc(16,16,8,0,TAU);g.fill();txt(g,'NOCTURNA',16,36,28,`bold 7px ${SANS}`,'#eee');txt(g,'GIRA 2003',16,43,28,`6px ${SANS}`,'#aaa')},false);
T.cds=tex(16,64,g=>{for(let y=0;y<64;y+=2){g.fillStyle=`hsl(${sr()*360|0},60%,${30+sr()*40|0}%)`;g.fillRect(0,y,16,2)}g.fillStyle='#222';g.fillRect(0,0,2,64);g.fillRect(14,0,2,64)},false);
T.kbd=tex(64,24,(g,w,h)=>{g.fillStyle='#1a1c24';g.fillRect(0,0,w,h);for(let r=0;r<5;r++)for(let x=2+(r%2);x<52;x+=3){g.fillStyle='#8a8e9a';g.fillRect(x,3+r*4,2,3)}for(let r=0;r<5;r++)for(let x=54;x<62;x+=3){g.fillStyle='#8a8e9a';g.fillRect(x,3+r*4,2,3)}},false);
T.sticky=tex(24,24,(g,w,h)=>{g.fillStyle='#f2f0c8';g.fillRect(0,0,w,h);txt(g,'¡NO',12,8,22,`bold 8px ${SANS}`,'#222');txt(g,'APAGAR!',12,17,22,`bold 7px ${SANS}`,'#222')},false);
T.note=tex(24,32,(g,w,h)=>{g.fillStyle='#fff6a8';g.fillRect(0,0,w,h);g.fillStyle='#5a6ad8';for(let y=6;y<30;y+=4)g.fillRect(3,y,14+(sr()*6|0),1)},false);
T.vhsCase=tex(32,24,(g,w,h)=>{g.fillStyle='#b8141a';g.fillRect(0,0,w,h);g.fillStyle='#1a0a0a';g.fillRect(3,3,26,9);txt(g,'MEDIANOCHE',16,6,24,`bold 5px ${SANS}`,'#f2c94c');txt(g,'EN TECOLOTE',16,10,24,`bold 5px ${SANS}`,'#f2c94c');g.fillStyle='#f2c94c';g.fillRect(3,15,10,6)},false);
T.bag=tex(24,32,(g,w,h)=>{g.fillStyle='#c8a070';g.fillRect(0,0,w,h);speck(g,w,h,60,['#a88050','#d8b080'],.6);g.fillStyle='#1ad8c8';g.fillRect(6,10,12,3);g.fillStyle='#ff4f9a';g.fillRect(6,14,12,3);g.fillStyle='#14123a';g.fillRect(6,18,12,3)},false);
T.cork=tex(128,96,(g,w,h)=>{g.fillStyle='#9c6b3e';g.fillRect(0,0,w,h);speck(g,w,h,900,['#7a4e28','#b88458','#5a3818'],.6);g.fillStyle='#3a2a1a';g.fillRect(0,0,w,3);g.fillRect(0,h-3,w,3);g.fillRect(0,0,3,h);g.fillRect(w-3,0,3,h);for(let r=0;r<2;r++)for(let c=0;c<4;c++){const x=7+c*17,y=8+r*28;g.fillStyle='#e8e8e0';g.fillRect(x,y,15,22);g.fillStyle='#6a6a70';g.fillRect(x+1,y+1,13,16);g.fillStyle='#b8b0a8';g.beginPath();g.ellipse(x+7.5,y+8,3.5,4.5,0,0,TAU);g.fill();g.fillStyle=['#222','#5a4030','#888','#2a2a2a'][(r*4+c)%4];g.fillRect(x+4,y+3,7,2);g.fillStyle='#3a3a40';g.fillRect(x+2,y+13,11,4);g.fillStyle='#111';g.fillRect(x+3,y+18,9,3);g.fillStyle='#d8d8d8';g.fillRect(x+4,y+19,(r*4+c)%3+4,1);g.fillStyle='#d82020';g.fillRect(x+7,y,2,2)}g.fillStyle='#f4f4f0';g.fillRect(78,8,40,26);g.strokeStyle='#9ab';for(let x=78;x<118;x+=4){g.beginPath();g.moveTo(x+.5,8);g.lineTo(x+.5,34);g.stroke()}g.strokeStyle='#222';g.beginPath();g.moveTo(80,30);g.lineTo(88,24);g.lineTo(96,27);g.lineTo(104,14);g.lineTo(116,12);g.stroke();g.fillStyle='#f4f0c0';g.fillRect(80,46,16,14);g.fillRect(100,52,14,12);g.fillStyle='#f0e0e0';g.fillRect(78,68,18,12)},false);
T.polaroid=tex(20,24,(g,w,h)=>{g.fillStyle='#f4f4ee';g.fillRect(0,0,w,h);g.fillStyle='#1a2470';g.fillRect(2,2,16,15);g.fillStyle='#6e78c0';for(let y=3;y<17;y+=3)g.fillRect(2,y,16,1);g.fillStyle='#ff5fb8';g.fillRect(12,8,3,7);g.fillStyle='#9ac8ff';g.fillRect(5,10,5,4);g.fillStyle='#222';g.fillRect(3,19,12,1);g.fillRect(3,21,8,1)},false);
T.term=tex(128,96,(g,w,h)=>drawTerm(g,w,h,[]),false);
T.dash=tex(256,96,()=>{},false);
T.drops=tex(128,64,(g,w,h)=>{g.clearRect(0,0,w,h);for(let i=0;i<90;i++){const x=sr()*w,y=sr()*h,r=.6+sr()*1.6;g.fillStyle=`rgba(150,170,255,${.25+sr()*.35})`;g.beginPath();g.ellipse(x,y,r,r*1.3,0,0,TAU);g.fill();g.fillStyle='rgba(230,240,255,.6)';g.fillRect(x|0,(y-r*.5)|0,1,1);if(sr()<.15){g.fillStyle='rgba(150,170,255,.2)';g.fillRect(x|0,y|0,1,6+sr()*10)}}},false);
T.terrain=null;

function drawDesktop(g,w,h,alert,blink){
 _s=4242;
 const sky=g.createLinearGradient(0,0,0,h*.6);sky.addColorStop(0,'#2a6fd6');sky.addColorStop(1,'#a8d8f8');g.fillStyle=sky;g.fillRect(0,0,w,h);
 g.fillStyle='rgba(255,255,255,.9)';for(let i=0;i<16;i++){g.beginPath();g.ellipse(R(0,w),R(4,h*.45),R(5,14),R(2,5),0,0,TAU);g.fill()}
 const sea=g.createLinearGradient(0,h*.58,0,h);sea.addColorStop(0,'#28c8d8');sea.addColorStop(1,'#0a7aa8');g.fillStyle=sea;g.fillRect(0,h*.58,w,h*.42);
 g.fillStyle='#f0e0a0';g.beginPath();g.ellipse(w*.62,h*.66,10,2.5,0,0,TAU);g.fill();g.fillStyle='#5a3a1a';g.fillRect(w*.62,h*.5,1,h*.15);g.fillStyle='#2a8a3a';g.fillRect(w*.62-5,h*.5,11,2);g.fillRect(w*.62-3,h*.5-2,7,1);
 for(let c=0;c<7;c++)for(let r=0;r<7;r++){if(sr()<.18)continue;const x=3+c*10,y=3+r*11;g.fillStyle=`hsl(${sr()*360|0},70%,55%)`;g.fillRect(x+1,y,6,6);g.fillStyle='#fff';g.fillRect(x+2,y+1,2,2);g.fillStyle='#2050d0';g.fillRect(x,y+7,8,2)}
 const cx=w*.71,cy=h*.1,cw=w*.21,ch=h*.66;g.fillStyle='#0a3ab8';g.fillRect(cx,cy,cw,ch);g.fillStyle='#2a6af0';g.fillRect(cx,cy,cw,5);g.fillStyle='#ece9d8';g.fillRect(cx+1,cy+6,cw-2,ch-7);
 g.fillStyle='#1a3aa8';g.fillRect(cx+3,cy+8,cw-6,16);g.fillStyle='#ffd400';g.fillRect(cx+cw/2-1,cy+10,3,3);g.fillRect(cx+cw/2-2,cy+14,5,4);g.fillRect(cx+cw/2-3,cy+18,2,4);g.fillRect(cx+cw/2+2,cy+18,2,4);
 g.fillStyle='#888';for(let i=0;i<6;i++)g.fillRect(cx+3,cy+28+i*5,cw-8-(i%3)*3,2);
 if(alert){g.fillStyle='#fff';g.fillRect(cx-30,cy+30,28,20);g.fillStyle=blink?'#f08020':'#2a6af0';g.fillRect(cx-30,cy+30,28,4);g.fillStyle='#c01818';g.fillRect(cx-28,cy+36,22,2);g.fillStyle='#333';g.fillRect(cx-28,cy+40,18,2);g.fillRect(cx-28,cy+44,20,2)}
 g.fillStyle='#245edb';g.fillRect(0,h-7,w,7);g.fillStyle='#3c9a3c';g.fillRect(0,h-7,18,7);g.fillStyle='#fff';g.fillRect(3,h-5,10,2);g.fillStyle='#0f8bef';g.fillRect(w-22,h-7,22,7);
 g.fillStyle=alert&&blink?'#f08020':'#3a78f0';g.fillRect(22,h-6,22,5);g.fillRect(46,h-6,22,5);
}
function drawTerm(g,w,h,lines){g.fillStyle='#031a0a';g.fillRect(0,0,w,h);g.font='8px monospace';g.textBaseline='top';g.textAlign='left';lines.forEach((l,i)=>{g.fillStyle='#33ff66';g.fillText(l,4,4+i*10)});g.fillStyle='rgba(0,0,0,.25)';for(let y=0;y<h;y+=2)g.fillRect(0,y,w,1)}
function drawLava(t){const g=T.lava.g,w=16,h=40;const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,'#5a2ad0');gr.addColorStop(1,'#2a38c8');g.fillStyle=gr;g.fillRect(0,0,w,h);for(let i=0;i<5;i++){const y=(Math.sin(t*(.13+i*.05)+i*1.7)*.5+.5)*(h-8)+4,x=((i*5.3+t*.4)%16),r=3+((i*7)%3);g.fillStyle='#ff4aa8';g.beginPath();g.ellipse(x,y,r,r*1.35,0,0,TAU);g.fill();g.fillStyle='#ffa8d8';g.fillRect(x-1|0,y-1|0,2,2)}g.fillStyle='#ff4aa8';g.fillRect(0,h-5,w,5);T.lava.needsUpdate=true}
function drawTV(){const g=T.tv.g;const d=g.getImageData(0,0,32,24);for(let i=0;i<d.data.length;i+=4){const v=Math.random()*200+30|0;d.data[i]=v;d.data[i+1]=v;d.data[i+2]=v+20;d.data[i+3]=255}g.putImageData(d,0,0);T.tv.needsUpdate=true}
function drawDash(spd,rpm,fuel){const g=T.dash.g,w=256,h=96;g.fillStyle='#04050a';g.fillRect(0,0,w,h);
 const gauge=(cx,cy,r,v,n,lab)=>{g.strokeStyle='#1e4fff';g.lineWidth=2;g.beginPath();g.arc(cx,cy,r,PI*.75,PI*2.25);g.stroke();g.lineWidth=1;g.strokeStyle='#5a8aff';for(let i=0;i<=n;i++){const a=PI*.75+i/n*PI*1.5;g.beginPath();g.moveTo(cx+Math.cos(a)*r*.82,cy+Math.sin(a)*r*.82);g.lineTo(cx+Math.cos(a)*r,cy+Math.sin(a)*r);g.stroke();if(lab&&i%2===0){g.fillStyle='#6a9aff';g.font='bold 9px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(lab(i),cx+Math.cos(a)*r*.62,cy+Math.sin(a)*r*.62)}}const a=PI*.75+clamp(v,0,1)*PI*1.5;g.strokeStyle='#ff4a2a';g.lineWidth=2;g.beginPath();g.moveTo(cx,cy);g.lineTo(cx+Math.cos(a)*r*.9,cy+Math.sin(a)*r*.9);g.stroke();g.fillStyle='#222';g.beginPath();g.arc(cx,cy,3,0,TAU);g.fill()};
 gauge(128,50,40,spd/120,12,i=>i*10);gauge(50,56,26,rpm,8,i=>i);gauge(206,46,18,fuel,4,null);
 g.fillStyle='#6a9aff';g.font='bold 8px sans-serif';g.textAlign='center';g.fillText('E',192,62);g.fillText('F',220,62);g.fillText('RPM',50,74);g.fillText('KM/H',128,74);
 g.fillStyle='#4a7aff';g.font='bold 10px monospace';g.fillText(String(Math.round(spd)).padStart(3,' '),128,86);
 if(fuel<.2){g.fillStyle='#ff6a1a';g.beginPath();g.arc(206,80,4,0,TAU);g.fill()}
 g.fillStyle='#d02010';g.beginPath();g.arc(30,86,3,0,TAU);g.fill();T.dash.needsUpdate=true}

T.laund=tex(256,40,(g,w,h)=>{g.fillStyle='#0c3a40';g.fillRect(0,0,w,h);g.strokeStyle='rgba(170,255,240,.5)';for(let i=0;i<26;i++){g.beginPath();g.arc(sr()*w,sr()*h,1+sr()*4,0,TAU);g.stroke()}g.fillStyle='#aaffef';g.fillRect(0,0,w,2);g.fillRect(0,h-2,w,2);txt(g,'LAVA-MÁTICA 24H',w/2,h/2+2,w-24,`bold 26px ${SANS}`,'#e8fffb')},false);
T.wLaund=shopWin('#e0f4f2','#a8ccd0',(g,w,h)=>{for(let x=4;x<w-10;x+=20){g.fillStyle='#f4f4f0';g.fillRect(x,22,16,26);g.fillStyle='#3a4a5a';g.beginPath();g.arc(x+8,37,6,0,TAU);g.fill();g.fillStyle='#6ab0d8';g.beginPath();g.arc(x+8,37,4,0,TAU);g.fill();g.fillStyle='#888';g.fillRect(x+2,24,12,3)}g.fillStyle='#0c3a40';g.fillRect(0,4,w,8)});
T.washerF=tex(32,32,(g,w,h)=>{g.fillStyle='#e8ecec';g.fillRect(0,0,w,h);g.fillStyle='#c8d0d0';g.fillRect(0,0,w,7);g.fillStyle='#555';g.fillRect(3,2,6,3);g.fillStyle='#ff6a3a';g.fillRect(24,2,3,3);g.fillStyle='#8a9494';g.beginPath();g.arc(16,19,11.5,0,TAU);g.fill();g.fillStyle='#2a3038';g.beginPath();g.arc(16,19,9.5,0,TAU);g.fill()},false);
T.drum=tex(32,32,(g,w,h)=>{g.fillStyle='#1a2a4a';g.fillRect(0,0,w,h);for(let i=0;i<10;i++){g.fillStyle=['#d8406a','#f2c94c','#e8e8f0','#4a8ad8','#3ab878'][i%5];g.fillRect(sr()*28|0,sr()*28|0,4+sr()*8|0,3+sr()*5|0)}g.fillStyle='rgba(180,220,255,.3)';g.fillRect(5,5,9,3)},false);
T.menuB=tex(128,48,(g,w,h)=>{g.fillStyle='#14143a';g.fillRect(0,0,w,h);g.fillStyle='#ff8a1c';g.fillRect(0,0,w,2);g.fillRect(0,h-2,w,2);moon(g,12,11,7,'#ffd54a','#14143a');txt(g,'BURGER LUNA',64,11,90,`bold 11px ${SANS}`,'#ffb03a');[['LUNA BURGER','$1.99'],['PAPAS CRECIENTES','$0.99'],['MALTEADA ECLIPSE','$1.49'],['CAFÉ (SIEMPRE)','$0.00']].forEach(([a,b],i)=>{txt(g,a,6,22+i*7,80,`6px ${SANS}`,'#e8e8ff','left');txt(g,b,122,22+i*7,30,`bold 6px ${SANS}`,'#ffd54a','right')})},false);
T.missing=tex(32,40,(g,w,h)=>{g.fillStyle='#ecead8';g.fillRect(0,0,w,h);txt(g,'SE BUSCA',16,5,28,`bold 6px ${SANS}`,'#c01818');g.fillStyle='#8a8a90';g.fillRect(8,10,16,17);g.fillStyle='#c8c0b8';g.beginPath();g.ellipse(16,17,4,5,0,0,TAU);g.fill();g.fillStyle='#333';g.fillRect(5,30,22,1);g.fillRect(5,33,18,1);g.fillRect(5,36,20,1)},false);
T.momSign=tex(32,16,(g,w,h)=>{g.fillStyle='#f4c8d8';g.fillRect(0,0,w,h);txt(g,'MAMÁ',16,8,28,`bold 9px ${SANS}`,'#6a2a4a')},false);
T.clockT=tex(16,16,g=>{g.clearRect(0,0,16,16);g.fillStyle='#f4f4ee';g.beginPath();g.arc(8,8,7.5,0,TAU);g.fill();g.strokeStyle='#222';g.lineWidth=1;g.beginPath();g.arc(8,8,7,0,TAU);g.stroke();g.beginPath();g.moveTo(8,8);g.lineTo(11.5,8.4);g.moveTo(8,8);g.lineTo(12.7,6.5);g.stroke()},false);
T.tapeL=tex(32,16,(g,w,h)=>{g.fillStyle='#f4f4ee';g.fillRect(0,0,w,h);g.fillStyle='#c01818';g.fillRect(2,3,18,1);g.fillRect(2,7,24,1);g.fillRect(2,11,14,1);g.fillStyle='#1ad8c8';g.fillRect(26,2,4,12)},false);
T.keyp=tex(16,24,g=>{g.fillStyle='#3a3c44';g.fillRect(0,0,16,24);g.fillStyle='#33ff66';g.fillRect(2,2,12,4);g.fillStyle='#b8bcc4';for(let r=0;r<4;r++)for(let c=0;c<3;c++)g.fillRect(2+c*4,8+r*4,3,3)},false);

/* ================= MATERIALS ================= */
const M={};
const add=(k,o)=>M[k]=mat(o);
add('brick',{map:T.brick});add('brickD',{map:T.brickD});add('brickT',{map:T.brickT});add('walk',{map:T.walk});add('asph',{map:T.asph});add('lot',{map:T.lot});add('grass',{map:T.grass});add('forest',{map:T.forest});add('needle',{map:T.needle});add('bark',{map:T.bark});add('plaster',{map:T.plaster});add('plasterBlue',{map:T.plaster,color:0x8a90c8});add('plasterG',{map:T.plaster,color:0x8aa8a0});add('siding',{map:T.siding});add('sidingG',{map:T.siding,color:0x9a9a9a});add('stone',{map:T.stone});add('roof',{map:T.roof});add('wood',{map:T.wood});add('woodD',{map:T.wood,color:0x8a6a58});add('carpet',{map:T.carpet});add('tile',{map:T.tile});add('metal',{map:T.metal});
add('cornice',{color:0x3a3438});add('dark',{color:0x17181e});add('black',{color:0x0a0a0c});add('white',{color:0xe8e8e8});add('paint',{color:0xd8d8d0});add('paintY',{color:0xe8b020});add('red',{color:0xb8121a});add('redE',{color:0xc4161c,emit:.75});add('blueE',{color:0x1c3db8,emit:.6});add('pole',{color:0x2f5a46});add('grey',{color:0x6a6a72});add('silver',{color:0xb8bcc4});add('yellowE',{color:0xffc72c,emit:.8});add('woodSoffit',{map:T.wood,color:0xc8a070});add('teal',{color:0x2a5a5a});add('cream',{color:0xe8e0c8});add('skin',{color:0xd9a37a});add('blanket',{color:0x2a3a9a});add('mattress',{color:0xd8d8e8});
const E=(k,map,emit=1,o={})=>M[k]=mat({map,emit,...o});
E('bb',T.bb,.85);E('mcd',T.mcd,.9);E('fries',T.fries,.8);E('friesTop',T.friesTop,.8);E('mcdSmall',T.mcdSmall,.7);E('s812',T.s812,.9);E('donut',T.donut,.7);E('quik',T.quik,.35);E('street',T.street,.25);E('street2',T.street2,.25);
E('winD',T.winD,.12);E('winW',T.winW,.95);E('winC',T.winC,.9);E('wVid',T.wVid,1);E('wMcd',T.wMcd,1);E('wStore',T.wStore,1);E('wQuik',T.wQuik,.8);E('glassD',T.glassD,.15);
E('vhs',T.vhs,.15);E('prod',T.prod,.2);E('fridge',T.fridge,1);E('desk',T.desk,1);E('lava',T.lava,1);E('tv',T.tv,.9);E('blinds',T.blinds,.8);E('term',T.term,1);E('dash',T.dash,1);
['noleft','payph','news','vend','closed','plaque','p999','rent','hotdog','estrenos','rewind','devol','poster','band','cds','kbd','sticky','note','vhsCase','bag','cork','polaroid','walkman'].forEach(k=>M[k]=mat({map:T[k]}));
M.graff=mat({map:T.graff,alpha:.5});M.barrier=mat({map:T.barrier});M.drops=mat({map:T.drops,emit:.3,transparent:true,opacity:.85,side:THREE.DoubleSide});
M.lampE=mat({color:0xffe6a8,emit:1});M.tailMid=mat({color:0xd01818,emit:.6});M.pool=mat({map:T.glow,color:0xffa850,add:1,opacity:.5});M.poolW=mat({map:T.glow,color:0xfff0c8,add:1,opacity:.38});M.poolR=mat({map:T.glow,color:0xff6040,add:1,opacity:.35});M.poolB=mat({map:T.glow,color:0x5070ff,add:1,opacity:.35});M.cone=mat({map:T.beam,color:0xffc070,add:1,opacity:.1,side:THREE.DoubleSide});M.beam=mat({map:T.beam,color:0xfff0c0,add:1,opacity:.08,side:THREE.DoubleSide});M.grime=mat({map:T.grime,transparent:true});M.streak=mat({map:T.streak,transparent:true});M.winTV1=mat({map:T.winC,emit:.8,color:0x90a8ff});M.winTV2=mat({map:T.winC,emit:.8,color:0xa0c0ff});M.standee=mat({map:T.standee,alpha:.5});M.busAd=mat({map:T.busAd,emit:1});M.busSign=mat({map:T.busSign});M.hydrant=mat({color:0xc01818});M.dump=mat({color:0x1f4a32});M.bagM=mat({color:0x15161a});M.mailbox=mat({color:0x1c3a9a});M.wire=mat({color:0x101014});['pudM','pudV','pudS','pudB'].forEach(k=>M[k]=mat({map:T[k],emit:.6,alpha:.5}));M.fluor=mat({color:0xf4f8ff,emit:1});M.tlR=mat({color:0xff2a1a,emit:.15});M.tlY=mat({color:0xffb020,emit:.15});M.tlG=mat({color:0x2aff8a,emit:1});M.ped=mat({map:T.walkman,emit:.9});M.headE=mat({color:0xfff0c0,emit:1});M.tailE=mat({color:0xff2020,emit:.8});M.pumpE=mat({color:0x8aff8a,emit:.9});M.screenG=mat({color:0x33ff66,emit:1});
add('plasterW',{map:T.plaster,color:0xc8b494});add('tileR',{map:T.tile,color:0xf0b8a8});add('lunaWall',{map:T.plaster,color:0xe0b080});add('laundWall',{map:T.plaster,color:0x9ad0c8});add('woodP',{map:T.wood,color:0xa88a70});add('sofa',{color:0x6a3a4a});add('sofaC',{color:0x8a4a5a});
M.luna=mat({color:0x1a1a4a});M.lunaE=mat({color:0xff8a1c,emit:.75});M.rwE=mat({color:0x5a1f9a,emit:.6});
E('nite',T.nite,.9);E('laund',T.laund,.9);E('wLaund',T.wLaund,1);E('menuB',T.menuB,.95);
['washerF','missing','momSign','keyp'].forEach(k=>M[k]=mat({map:T[k]}));M.clockT=mat({map:T.clockT,alpha:.5});
M.drum=mat({map:T.drum,emit:.25});M.drumD=mat({color:0x5a5c66,map:T.drum});
M.tapeBody=mat({color:0x16161a,emit:.25});M.tapeL=mat({map:T.tapeL,emit:.7});M.tapeGlow=mat({map:T.glow,color:0x40e0ff,add:1,opacity:.6});M.poolT=mat({map:T.glow,color:0x80fff0,add:1,opacity:.32});M.blink=mat({color:0x8aff8a,emit:1});

