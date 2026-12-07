/* texturas de cara y camisa (idénticas al juego original) */
function faceTex(skin,hair,o={}){return tex(32,16,g=>{for(let k=0;k<2;k++){const x0=k*16;g.fillStyle=skin;g.fillRect(x0,0,16,16);if(o.hood){g.fillStyle='#07070b';g.fillRect(x0,0,16,16);if(!k){g.fillStyle='#c8ccff';g.fillRect(x0+4,7,1,1);g.fillRect(x0+11,7,1,1)}continue}
 g.fillStyle='rgba(0,0,0,.12)';g.fillRect(x0,13,16,3);g.fillRect(x0,0,1,16);g.fillRect(x0+15,0,1,16);
 if(!o.bald){g.fillStyle=hair;g.fillRect(x0,0,16,3);g.fillRect(x0,3,2,4);g.fillRect(x0+14,3,2,4);if(o.bangs)g.fillRect(x0+2,3,7,2)}
 g.fillStyle=o.bald?'rgba(0,0,0,.35)':hair;g.fillRect(x0+3,5,3,1);g.fillRect(x0+10,5,3,1);
 if(!k){g.fillStyle='#f0ece4';g.fillRect(x0+3,6,3,2);g.fillRect(x0+10,6,3,2);g.fillStyle=o.eye||'#2a1a10';g.fillRect(x0+4,6,2,2);g.fillRect(x0+11,6,2,2);g.fillStyle='#fff';g.fillRect(x0+4,6,1,1);g.fillRect(x0+11,6,1,1)}else{g.fillStyle='rgba(0,0,0,.5)';g.fillRect(x0+3,7,3,1);g.fillRect(x0+10,7,3,1)}
 g.fillStyle='rgba(0,0,0,.2)';g.fillRect(x0+7,7,2,4);g.fillStyle='rgba(255,255,255,.18)';g.fillRect(x0+7,7,1,3);g.fillStyle='rgba(0,0,0,.25)';g.fillRect(x0+6,10,4,1);
 g.fillStyle='#6a2e28';g.fillRect(x0+6,12,4,1);g.fillStyle='rgba(255,120,120,.15)';g.fillRect(x0+2,9,3,2);g.fillRect(x0+11,9,3,2);
 if(o.beard){g.fillStyle=hair;g.fillRect(x0+2,10,12,6);g.fillStyle='#6a2e28';g.fillRect(x0+6,12,4,1)}
 if(o.glasses){g.fillStyle='#111';g.fillRect(x0+2,5,5,1);g.fillRect(x0+9,5,5,1);g.fillRect(x0+2,8,5,1);g.fillRect(x0+9,8,5,1);g.fillRect(x0+7,6,2,1)}}},false)}
function shirtTex(col,o={}){return tex(16,16,g=>{g.fillStyle=col;g.fillRect(0,0,16,16);g.fillStyle='rgba(0,0,0,.25)';g.fillRect(0,0,16,1);
 if(o.polo){g.fillStyle='rgba(255,255,255,.3)';g.fillRect(5,0,6,2);g.fillStyle='rgba(0,0,0,.3)';g.fillRect(7,2,2,4);g.fillStyle='#fff';g.fillRect(7,3,1,1);g.fillRect(7,5,1,1)}else if(!o.hood){g.fillStyle='rgba(0,0,0,.3)';g.beginPath();g.moveTo(5,0);g.lineTo(8,4);g.lineTo(11,0);g.fill()}
 if(o.vest){g.fillStyle=o.vest;g.fillRect(0,0,5,16);g.fillRect(11,0,5,16);g.fillStyle='rgba(255,255,255,.25)';g.fillRect(4,0,1,16);g.fillRect(11,0,1,16)}
 if(o.tag){g.fillStyle='#f4f4f0';g.fillRect(10,5,4,2);g.fillStyle='#333';g.fillRect(11,6,2,1)}
 if(o.logo)o.logo(g);
 if(o.hood){g.fillStyle='rgba(0,0,0,.35)';g.fillRect(3,10,10,4);g.fillStyle='rgba(255,255,255,.4)';g.fillRect(6,1,1,4);g.fillRect(9,1,1,4)}
 g.fillStyle='rgba(0,0,0,.25)';g.fillRect(0,14,16,2)},false)}
/* =====================================================================
   MODELOS: gente (instanciada, animada en el shader) y coches
   ===================================================================== */
/* ---------- escritor local de modelos ---------- */
function MB(){return{p:[],n:[],u:[],c:[],x:[]}}  // x = atributo extra por vértice (parte / pintura / emisión)
function mq(B,a,b,c,d,n,col,uv,x){const U=uv||[.875,.75,.875,.75,.875,.75,.875,.75];const P=[a,b,c,a,c,d],UV=[0,1,2,0,2,3];for(let k=0;k<6;k++){B.p.push(...P[k]);B.n.push(...n);B.u.push(U[UV[k]*2],U[UV[k]*2+1]);B.c.push(...col);B.x.push(...x)}}
/* caja con techo estrechado (t = escala de la cara superior en x, tz en z, oz = desplazamiento del techo en z) */
function mbox(B,cx,cy,cz,w,h,d,col,x,o={}){const tw=(o.tw??1)*w/2,td=(o.td??1)*d/2,oz=o.oz||0,hw=w/2,hd=d/2,y0=cy-h/2,y1=cy+h/2;
 const b=[[cx-hw,y0,cz+hd],[cx+hw,y0,cz+hd],[cx+hw,y0,cz-hd],[cx-hw,y0,cz-hd]],t=[[cx-tw,y1,cz+td+oz],[cx+tw,y1,cz+td+oz],[cx+tw,y1,cz-td+oz],[cx-tw,y1,cz-td+oz]];
 const N=(a,b2,c)=>{const ux=b2[0]-a[0],uy=b2[1]-a[1],uz=b2[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;const l=Math.hypot(nx,ny,nz)||1;return[nx/l,ny/l,nz/l]};
 const F=(a,b2,c,d,uv)=>mq(B,a,b2,c,d,N(a,b2,c),col,o.uvf?o.uvf(uv):uv,x);
 F(b[0],b[1],t[1],t[0],o.uvF);F(b[1],b[2],t[2],t[1],o.uvS);F(b[2],b[3],t[3],t[2],o.uvB);F(b[3],b[0],t[0],t[3],o.uvS);F(t[0],t[1],t[2],t[3],o.uvT);if(!o.noBottom)F(b[3],b[2],b[1],b[0])}
function mcylX(B,cx,cy,cz,r,w,col,x,n=8){/* rueda: cilindro a lo largo de x */for(let i=0;i<n;i++){const a0=i/n*TAU,a1=(i+1)/n*TAU,am=(a0+a1)/2;const p=(a,s)=>[cx+s*w/2,cy+Math.sin(a)*r,cz+Math.cos(a)*r];
  mq(B,p(a1,-1),p(a0,-1),p(a0,1),p(a1,1),[0,Math.sin(am),Math.cos(am)],col,null,x);
  for(const s of[-1,1]){const c0=[cx+s*w/2,cy,cz];const A=s>0?p(a0,s):p(a1,s),Bp=s>0?p(a1,s):p(a0,s);mq(B,c0,A,Bp,Bp,[s,0,0],[.62,.62,.66].map((v,k)=>k<3?v:0),null,x)}}}
const hex=c=>{const C=new THREE.Color(c);return[C.r,C.g,C.b]};
function toGeo(B,xname,xsize){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(B.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(B.n,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(B.u,2));g.setAttribute('aCol',new THREE.Float32BufferAttribute(B.c,3));
 if(xname==='car'){const pa=[],em=[];for(let k=0;k<B.x.length;k+=2){pa.push(B.x[k]);em.push(B.x[k+1])}g.setAttribute('aPaint',new THREE.Float32BufferAttribute(pa,1));g.setAttribute('aEm',new THREE.Float32BufferAttribute(em,1))}
 else g.setAttribute(xname,new THREE.Float32BufferAttribute(B.x,xsize));g.computeBoundingSphere();return g}

/* =================== GENTE =================== */
const SKINS=['#c99a74','#a87050','#8a5a3c','#b07a54','#9a6644','#e8b896'],HAIRS=['#1a1008','#2a1a10','#4a2a14','#8a6a3a','#c8b080','#6a6a6a','#101010'];
const SHIRTS=['#2a3a9a','#9a2a3a','#2a7a5a','#d8c8a0','#5a1f9a','#e8e4dc','#1a1a1a','#c86a1a','#3a6aa8','#8a8a8a','#b8a020','#6a2a5a'];
const PANTS=[0x22242c,0x2a3a5a,0x3a3a3a,0x4a3a2a,0x1a2a4a,0x5a5a62];
/* superficie redonda (como torno): anillos [y, radio x, radio z, desplazamiento z]; normales suaves; uvf(x,y,z,frente) -> [u,v] o null */
function mlathe(B,cx,cz,R,col,x,seg,uvf){const P=(i,j)=>{const r=R[i],a=j/seg*TAU;return[cx+Math.cos(a)*r[1],r[0],cz+(r[3]||0)+Math.sin(a)*r[2]]};
 const Nn=(i,j)=>{const i0=Math.max(0,i-1),i1=Math.min(R.length-1,i+1);const a=P(i0,j),b=P(i1,j),c=P(i,j-1),d=P(i,j+1);let ty=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],ta=[d[0]-c[0],d[1]-c[1],d[2]-c[2]];
  let n=[ta[1]*ty[2]-ta[2]*ty[1],ta[2]*ty[0]-ta[0]*ty[2],ta[0]*ty[1]-ta[1]*ty[0]];const q=P(i,j),cz2=cx,rad=[q[0]-cx,0,q[2]-cz-(R[i][3]||0)];
  if(Math.hypot(n[0],n[1],n[2])<1e-6)n=[0,i===0?-1:1,0];if(n[0]*rad[0]+n[2]*rad[2]<0&&Math.hypot(rad[0],rad[2])>1e-5)n=n.map(v=>-v);const l=Math.hypot(...n)||1;return n.map(v=>v/l)};
 for(let i=0;i<R.length-1;i++)for(let j=0;j<seg;j++){const front=Math.sin((j+.5)/seg*TAU)>0;if(uvf&&uvf(0,0,0,front)===false)continue;const V=[[i,j],[i,j+1],[i+1,j+1],[i,j],[i+1,j+1],[i+1,j]];
  for(const [a,b] of V){const q=P(a,b),n=Nn(a,b);B.p.push(...q);B.n.push(...n);const uv=uvf?uvf(q[0]-cx,q[1],q[2]-cz-(R[a][3]||0),front):null;B.u.push(...(uv||[.875,.75]));B.c.push(...(uv?[1,1,1]:col));B.x.push(...x)}}}
/* esfera achatada = torno de anillos con forma de elipse */
function mell(B,cx,cy,cz,rx,ry,rz,col,x,seg=8,rings=5,uvf,y0=-1,y1=1){const R=[];for(let i=0;i<=rings;i++){const t=y0+(y1-y0)*i/rings,a=Math.asin(clamp(t,-1,1)),c=Math.cos(a);R.push([cy+Math.sin(a)*ry,rx*c,rz*c])}mlathe(B,cx,cz,R,col,x,seg,uvf)}
function pedTemplate(o){const atl=tex(64,32,(g)=>{g.clearRect(0,0,64,32);g.drawImage(faceTex(o.skin,o.hair,o).image,0,0);g.drawImage(shirtTex(o.shirtCss,o).image,32,0);g.fillStyle='#fff';g.fillRect(48,0,16,16)},false);
 const B=MB(),S=o.scale||.96;const SK=hex(o.skin),SH=hex(o.shirtCss),PA=hex(o.pants??0x22242c),HA=hex(o.hair),BL=hex(0x0a0a0c),DK=hex(0x17181e),SI=hex(0xb8bcc4);
 const X=(part,pv)=>[part,pv[0]*S,pv[1]*S,pv[2]*S];const sc=R=>R.map(r=>[r[0]*S,r[1]*S,r[2]*S,(r[3]||0)*S]);
 const lathe=(cx,cz,R,col,part,pv,seg,uvf)=>mlathe(B,cx*S,cz*S,sc(R),col,X(part,pv),seg,uvf);
 const ell=(cx,cy,cz,rx,ry,rz,col,part,pv,seg,rings,uvf,y0,y1)=>mell(B,cx*S,cy*S,cz*S,rx*S,ry*S,rz*S,col,X(part,pv),seg,rings,uvf,y0,y1);
 /* piernas (tubo que se afina hacia el tobillo) y zapatos redondos */
 for(const s of[-1,1]){const pid=s<0?1:2,pv=[s*.1,.88,0];
  lathe(s*.1,0,[[.1,.058,.064],[.16,.064,.07],[.5,.075,.083],[.7,.09,.098],[.9,.1,.104],[.93,.06,.06]],PA,pid,pv,8);
  ell(s*.1,.06,.035,.075,.062,.14,BL,pid,pv,10,5)}
 /* cadera y cinturón */
 lathe(0,0,[[.86,.17,.1],[.9,.2,.115],[.97,.2,.12],[1,.19,.115]],DK,0,[0,0,0],10);ell(0,.935,.12,.03,.025,.012,SI,0,[0,0,0],6,2);
 /* torso: cintura más estrecha, pecho y hombros anchos; la camisa (con su logo) se pinta al frente */
 const shirtUV=(x,y,z,front)=>front?[.5+clamp(.5+x/(.46*S),0,1)*.25,.5+clamp((y-.95*S)/(.58*S),0,1)*.5]:null;
 lathe(0,0,[[.95,.19,.125],[1.08,.195,.13],[1.22,.205,.14],[1.36,.225,.148],[1.46,.235,.142],[1.52,.215,.125],[1.56,.15,.09],[1.58,.07,.06]],SH,0,[0,0,0],14,shirtUV);
 /* brazos: hombro redondo, manga, antebrazo y mano */
 for(const s of[-1,1]){const pid=s<0?3:4,pv=[s*.29,1.48,0];
  ell(s*.262,1.45,0,.092,.082,.09,SH,pid,pv,12,6);
  lathe(s*.29,0,[[1.17,.06,.062],[1.2,.066,.068],[1.35,.07,.072],[1.47,.075,.076]],SH,pid,pv,8);
  lathe(s*.29,.005,[[.9,.048,.05],[.95,.052,.054],[1.1,.058,.06],[1.2,.06,.062]],o.long?SH:SK,pid,pv,8);
  ell(s*.29,.86,.01,.05,.055,.045,SK,pid,pv,7,4)}
 /* cuello y cabeza redonda; la cara (ojos, boca, pelo) se proyecta al frente y la nuca atrás */
 const hp=[0,1.59,0];lathe(0,0,[[1.54,.06,.06],[1.62,.055,.055],[1.66,.06,.06]],SK,5,hp,8);
 const faceUV=(x,y,z,front)=>{const u=clamp(.5+x/(.236*S),0,1),v=.5+clamp((y-1.602*S)/(.276*S),0,1)*.5;return front?[u*.25,v]:[.25+(1-u)*.25,v]};
 ell(0,1.745,0,.125,.15,.13,SK,5,hp,12,7,faceUV);
 for(const s of[-1,1])ell(s*.127,1.74,-.005,.022,.04,.03,SK,5,hp,6,3);
 if(o.hood){ell(0,1.77,-.03,.16,.19,.17,SH,5,hp,10,5,null,-.55,1);}
 else if(!o.bald){ell(0,1.79,-.01,.134,.115,.14,HA,5,hp,12,4,null,.2,1);ell(0,1.75,-.035,.132,.14,.115,HA,5,hp,10,4,(x,y,z,f)=>f?false:null,-.35,.6);
  if(o.long2)ell(0,1.62,-.09,.12,.17,.06,HA,5,hp,8,4)}
 if(o.cap){const cc=hex(o.cap);ell(0,1.83,0,.14,.1,.145,cc,5,hp,12,4,null,0,1);ell(0,1.835,.14,.11,.012,.09,cc,5,hp,8,2)}
 if(o.vestCol){const vc=hex(o.vestCol);lathe(0,0,[[1.0,.205,.13],[1.22,.215,.14],[1.4,.235,.145],[1.5,.24,.138],[1.54,.2,.11]],vc,0,[0,0,0],12)}
 const geo=toGeo(B,'aPart',4);const m=mat({map:atl,def:'#define PED\n#define VCOL'});return{geo,m,o}}
const PEDT=[];
function mkPedT(o){const t=pedTemplate(o);const cap=o.cap0||16;const me=new THREE.InstancedMesh(t.geo,t.m,cap);me.frustumCulled=false;me.count=0;
 me.geometry.setAttribute('iA',new THREE.InstancedBufferAttribute(new Float32Array(cap*4),4));me.geometry.setAttribute('iB',new THREE.InstancedBufferAttribute(new Float32Array(cap*4),4));
 scene.add(me);const T2={me,cap,o,id:PEDT.length};PEDT.push(T2);return T2}
_s=4242;const CIV=[];for(let k=0;k<14;k++){const f=sr()<.5;CIV.push(mkPedT({skin:SKINS[sr()*6|0],hair:HAIRS[sr()*7|0],shirtCss:SHIRTS[sr()*12|0],pants:PANTS[sr()*6|0],long2:f&&sr()<.7,bangs:f&&sr()<.5,beard:!f&&sr()<.3,glasses:sr()<.2,cap:sr()<.18?[0xb8121a,0x1c3db8,0x1a1a1a][sr()*3|0]:null,long:sr()<.4,hood:sr()<.1,polo:sr()<.25,bald:!f&&sr()<.1,scale:.92+sr()*.1}))}
const COPT=mkPedT({skin:'#c99a74',hair:'#1a1008',shirtCss:'#1c2a6a',pants:0x141a3a,cap:0x141a3a,polo:1,tag:1,long:0,cap0:12});
const COPT2=mkPedT({skin:'#8a5a3c',hair:'#101010',shirtCss:'#1c2a6a',pants:0x141a3a,cap:0x141a3a,polo:1,tag:1,long:1,cap0:12});
const GANGT=mkPedT({skin:'#a87050',hair:'#101010',shirtCss:'#4a1a6a',pants:0x1a1a1a,hood:1,cap0:14,logo:g=>{g.fillStyle='#d8b8ff';g.fillRect(5,6,6,1);g.fillRect(4,5,2,3);g.fillRect(10,5,2,3);g.fillRect(7,7,2,3)}});
const GANGT2=mkPedT({skin:'#e8b896',hair:'#2a1a10',shirtCss:'#3a1050',pants:0x22242c,long:1,beard:1,cap:0x4a1a6a,cap0:14,logo:g=>{g.fillStyle='#d8b8ff';g.fillRect(5,6,6,1);g.fillRect(4,5,2,3);g.fillRect(10,5,2,3)}});
const PLAYT=mkPedT({skin:'#c99a74',hair:'#1a1008',shirtCss:'#5a3a24',pants:0x1a2a4a,long:1,cap0:2,logo:g=>{g.fillStyle='rgba(0,0,0,.4)';g.fillRect(7,0,2,16)}});
const MARTAT=mkPedT({skin:'#a87050',hair:'#6a6a6a',shirtCss:'#c86a1a',pants:0x2a3a5a,long2:1,glasses:1,vest:'#1a1a1a',cap0:2});
const VEROT=mkPedT({skin:'#f0c8a8',hair:'#8a2a2a',shirtCss:'#5a1f9a',pants:0x1a1a1a,long2:1,bangs:1,tag:1,cap0:2});
const BOSST=mkPedT({skin:'#e8b896',hair:'#c8b080',shirtCss:'#1a1a1a',pants:0x1a1a1a,glasses:1,long:1,vest:'#7a3aaa',cap0:2});
const _m4=new THREE.Matrix4(),_q=new THREE.Quaternion(),_e=new THREE.Euler(),_v=new THREE.Vector3(),_sc=new THREE.Vector3(1,1,1);
/* escribe una persona en su malla instanciada (llamado cada frame) */
function pedDraw(T2,k,x,y,z,yaw,ph,amp,aim,lit,dead,flash,nod){const me=T2.me;if(dead){_e.set(-PI/2,yaw,0,'YXZ');_v.set(x-ORG.x,y+.15,z-ORG.z)}else{_e.set(0,yaw,0);_v.set(x-ORG.x,y,z-ORG.z)}_q.setFromEuler(_e);_m4.compose(_v,_q,_sc);me.setMatrixAt(k,_m4);
 const a=me.geometry.attributes.iA.array,b=me.geometry.attributes.iB.array;a[k*4]=ph;a[k*4+1]=amp;a[k*4+2]=aim;a[k*4+3]=lit;b[k*4]=0;b[k*4+1]=flash;b[k*4+2]=nod||0}
function pedFlush(){for(const T2 of PEDT){const me=T2.me;me.instanceMatrix.needsUpdate=true;me.geometry.attributes.iA.needsUpdate=true;me.geometry.attributes.iB.needsUpdate=true}}

/* =================== COCHES =================== */
const CARATL=tex(32,16,g=>{g.drawImage(T.glassD.image,0,0);g.fillStyle='#fff';g.fillRect(16,0,16,16);g.fillStyle='#f4f4ee';g.fillRect(16,0,8,4);g.fillStyle='#1a1a6a';g.fillRect(17,1,6,2)},false);
const GL=[0,.5,.5,.5,.5,1,0,1],PLATE=[.5,.75,.75,.75,.75,1,.5,1];
/* tipos: marca inventada, modelo, estilo de carrocería, medidas y manejo.
   Las claves viejas (brisa, condor, taxi, pesero, patrulla, toro, mula, zorro, bus, polilla) se conservan: las usan misiones y partidas guardadas.
   cat = familia (tráfico y pago de encargos) · wt = qué tan seguido sale en la calle (0 = nunca solo) · tn = qué tan rápido gira */
const CARS={};
function car(k,b,m,s,cat,w,l,h,vmax,acc,grip,mass,wt,cols,x={}){CARS[k]=Object.assign({b,m,n:b+' '+m,s,cat,w,l,h,vmax,acc,grip,mass,wt,cols},x)}
/* --- económicos --- */
car('brisa','TECOLUX','BRISA','compact','eco',1.7,3.8,1.45,42,11,7.5,1,2.2,[0xb8121a,0x2a5ab8,0xd8d8d0,0x3a7a3a,0xc8a020,0x8a8e96]);
car('chapulin','TECOLUX','CHAPULÍN','bug','eco',1.62,4.0,1.5,36,9,7,.9,1.6,[0x3a8ad8,0xd8c040,0x3a7a3a,0xe8e8e0,0xc83a2a,0x8a6a4a]);
car('mochi','HIKARI','MOCHI','hatch','eco',1.66,3.6,1.5,40,11,7.8,.9,1.2,[0xe8e8e8,0xd84a8a,0x4ac8c8,0x2a2a30,0xe8a020]);
car('gorrion','ÁGUILA','GORRIÓN','sedan','eco',1.68,4.2,1.42,44,11,7.2,1,2,[0xd8d8d0,0x8a1a1a,0x2a4a8a,0x8a8e96,0x1a3a2a]);
car('nube','TECOLUX','NUBE','hatch','eco',1.72,3.9,1.48,44,12,7.6,1,1.3,[0x8a8e96,0xb8121a,0xe8e8e8,0x1a2a5a,0x6a8a3a]);
car('kaze','HIKARI','KAZE','sedan','eco',1.76,4.4,1.44,48,12,7.4,1.1,1.5,[0xd8d8d0,0x2a2a30,0x5a6a8a,0x8a1a1a,0xb8b0a0]);
car('tanuki','HIKARI','TANUKI','wagon','eco',1.76,4.6,1.5,44,10,7,1.15,.8,[0x6a5a3a,0xd8d8d0,0x2a4a3a,0x8a8e96]);
/* --- familiares --- */
car('condor','ÁGUILA','CÓNDOR','sedan','mid',1.84,4.5,1.5,50,12,7,1.2,2.4,[0x1c2440,0x8a8e96,0x5a1a1a,0xd8d8d0,0x1a3a2a,0x3a3a40]);
car('halcon','ÁGUILA','HALCÓN','sedan','mid',1.86,4.7,1.46,54,13,7.4,1.25,1.4,[0x2a2a30,0xb8bcc4,0x1a3a6a,0x6a1a1a]);
car('k3','KALTBERG','K3','sedan','mid',1.82,4.6,1.44,56,14,7.8,1.2,1,[0x101014,0xe8e8e8,0x3a4a5a,0x8a8e96,0x1a2a4a]);
car('colibri','TECOLUX','COLIBRÍ','hatch','mid',1.78,4.1,1.48,50,13,7.8,1.05,1.1,[0x2ab8a0,0xe8e8e8,0xd8402a,0x2a2a30]);
car('tsubame','HIKARI','TSUBAME','coupe','mid',1.8,4.4,1.34,58,15,8.2,1.1,.8,[0xe8e8e8,0x1a4ad8,0xc81a1a,0x2a2a30,0xe8c020]);
car('familiar','ÁGUILA','FAMILIAR','minivan','mid',1.92,4.9,1.8,44,10,6.6,1.45,1,[0xd8d8d0,0x5a6a7a,0x6a1a2a,0x2a3a2a,0xb8a080]);
/* --- lujo --- */
car('k7','KALTBERG','K7','sedan','lux',1.9,5.0,1.48,62,15,8,1.4,.6,[0x08080a,0x2a2a32,0xd8d8d0,0x4a4a52],{tn:.95});
car('regente','DINASTÍA','REGENTE','sedan','lux',1.92,5.2,1.5,58,13,7.6,1.5,.5,[0x08080a,0x3a1a1a,0xc8c0a8,0x1a2a3a],{tn:.9});
car('imperial','DINASTÍA','IMPERIAL','limo','lux',1.96,6.4,1.5,52,11,7,1.9,.2,[0x08080a,0xf0f0f0],{tn:.75,cap:4});
car('kc','KALTBERG','KC COUPÉ','coupe','lux',1.88,4.7,1.32,66,17,8.6,1.25,.4,[0xb8bcc4,0x08080a,0x2a3a6a,0x8a1a1a]);
car('monarca','DINASTÍA','MONARCA','suv','lux',2.0,5.1,1.85,56,13,7,1.8,.5,[0x08080a,0xe8e8e8,0x3a3a40,0x4a3a2a],{tn:.85});
/* --- deportivos --- */
car('zorro','RAYO','ZORRO GT','sport','sport',1.9,4.4,1.2,72,20,9.5,1.1,.35,[0xd83010,0xf2c22c,0x101010,0x1a6ad8,0xe8e8e8],{spoil:1,cap:6});
car('centella','RAYO','CENTELLA','sport','sport',1.88,4.3,1.22,70,19,9.2,1.1,.3,[0x1a6ad8,0xe8e8e8,0xd8d020,0x101010],{cap:6});
car('kitsune','HIKARI','KITSUNE','sport','sport',1.8,4.3,1.26,66,18,9.4,1,.4,[0xe8e8e8,0xd8a020,0x2a2a30,0x3ac83a,0xd84a8a],{spoil:2,cap:6});
car('ks8','KALTBERG','KS-8','coupe','sport',1.9,4.6,1.28,74,20,9.4,1.2,.25,[0xb8bcc4,0x1a2a6a,0xd8d8d0,0x08080a],{cap:6});
car('relampago','RAYO','RELÁMPAGO','sport','sport',1.92,4.5,1.18,76,21,9.6,1.1,.2,[0xe8d020,0x101010,0xe86a10],{spoil:1,str:1,cap:6});
/* --- clásicos americanos (músculo) --- */
car('bravo','COYOTE','BRAVO','muscle','muscle',1.94,4.9,1.32,66,19,7.6,1.35,.45,[0x101010,0xc81a1a,0x1a3ad8,0xe8a020,0x2a6a2a],{str:1,cap:8});
car('furia','COYOTE','FURIA','muscle','muscle',1.96,5.0,1.3,70,21,7.4,1.4,.3,[0xe86a10,0x101010,0x8a1a6a,0xe8e8e8],{str:1,cap:8});
car('ciclon','COYOTE','CICLÓN','muscle','muscle',1.92,4.8,1.34,64,18,7.8,1.3,.3,[0x2a5a3a,0x5a1a1a,0x1a1a1a,0xd8c8a0],{cap:8});
/* --- superdeportivos --- */
car('fulmine','VELLUCCI','FULMINE','super','super',2.0,4.5,1.12,86,26,10.5,1.15,.1,[0xd80c0c,0xf2d020,0x101010,0xe8e8e8],{wing:1,cap:4,tn:1.1});
car('tempesta','VELLUCCI','TEMPESTA','super','super',2.0,4.6,1.1,84,25,10.4,1.15,.1,[0xd80c0c,0x101010,0x2a5ad8,0xe8e8e8],{cap:4,tn:1.1});
car('saetta','VELLUCCI','SAETTA','super','super',1.98,4.4,1.1,82,25,10.6,1.1,.1,[0xf2d020,0xd80c0c,0x2ac83a,0x101010],{wing:2,cap:4,tn:1.1});
car('meteoro','RAYO','METEORO','super','super',2.02,4.7,1.1,88,27,10.2,1.2,.08,[0xe86a10,0x5a2ad8,0x101010,0xe8e8e8],{wing:1,cap:4,tn:1.05});
car('nachtfalke','KALTBERG','NACHTFALKE','super','super',2.0,4.6,1.12,84,26,10.8,1.2,.08,[0x101014,0xb8bcc4,0x1a2a6a],{cap:4,tn:1.1});
/* --- camionetas --- */
car('lince','MONTARAZ','LINCE','suv','suv',1.84,4.3,1.68,48,12,7,1.35,1.1,[0xe8e8e8,0x8a1a1a,0x3a5a7a,0x2a2a30,0xc8a060]);
car('puma','MONTARAZ','PUMA','suv','suv',1.94,4.8,1.78,52,12,7,1.6,1.1,[0x2a2a30,0xd8d8d0,0x5a6a4a,0x1a3a6a,0x8a8e96]);
car('oso','MONTARAZ','OSO','suv','suv',2.06,5.4,1.92,50,11,6.6,1.9,.6,[0x08080a,0xe8e8e8,0x3a2a1a,0x6a6a6a],{tn:.85,rack:1});
car('kuma','HIKARI','KUMA','suv','suv',1.9,4.6,1.76,50,12,7.2,1.5,.8,[0x6a8a3a,0xd8d8d0,0x2a2a30,0xd84a1a],{rack:1});
car('nevado','ÁGUILA','NEVADO','suv','suv',1.98,5.0,1.8,52,12,6.8,1.7,.7,[0xd8d8d0,0x1a2a4a,0x5a1a1a,0x8a8e96]);
/* --- pickups --- */
car('toro','MONTARAZ','TORO','pickup','pick',1.9,4.9,1.8,44,11,6.5,1.5,1.4,[0xb81a1a,0x8a8e96,0x2a3a5a,0x3a3a2a,0xe8e8e8]);
car('bisonte','MONTARAZ','BISONTE','pickup','pick',2.04,5.6,1.95,48,12,6.4,1.9,.7,[0x08080a,0xe8e8e8,0x3a5a2a,0x8a1a1a],{tn:.85,big:1});
car('burrito','TECOLUX','BURRITO','pickup','pick',1.7,4.3,1.6,38,9,6.8,1.1,1,[0xe8e8e8,0x3a6ab8,0xc8a020,0x6a4a2a]);
car('tora','HIKARI','TORA','pickup','pick',1.86,5.1,1.8,46,11,6.8,1.5,.8,[0xd8d8d0,0xd84a1a,0x2a2a30,0x3a4a5a]);
/* --- furgonetas --- */
car('mula','TRANSTEC','MULA','van','van',2,5,2.4,38,9,6,1.8,1,[0xe8e8e8,0x2a4a8a,0x6a6a6a,0xb8a080],{tn:.9});
car('tlacuache','TRANSTEC','TLACUACHE','van','van',2.0,5.4,2.5,40,9,6,1.9,.7,[0xd8c040,0xe8e8e8,0x8a3a1a,0x3a6a3a],{tn:.9});
car('polilla','TRANSTEC','FURGÓN POLILLA','van','svc',2.1,5.6,2.6,46,11,6,2.6,0,[0x2a1a3a],{cap:6});
/* --- camiones --- */
car('carguero','MASTODONTE','CARGUERO','truck','truck',2.4,8.0,3.4,34,6.5,5.6,3.4,.4,[0xe8e8e8,0x2a4a8a,0xc81a1a,0x3a6a3a],{tn:.7,cap:4});
car('volteo','MASTODONTE','VOLTEO','dump','truck',2.4,7.4,3.0,32,6.5,5.6,3.6,.3,[0xe8a020,0xc81a1a,0x3a5a8a],{tn:.7,cap:4});
car('pipa','MASTODONTE','PIPA DE AGUA','tanker','truck',2.4,7.8,3.1,32,6,5.4,3.6,.25,[0x2a5ad8,0xe8e8e8],{tn:.7,cap:4});
/* --- transporte y servicio --- */
car('bus','TRANSTEC','BUS TECOLOTE','bus','bus',2.5,10,3.1,32,6,5.5,3.5,0,[0x1e4fd8],{tn:.65,cap:6});
car('pesero','TRANSTEC','PESERO','pesero','bus',2.3,7,2.8,34,7,5.5,2.8,0,[0x2a9a4a],{tn:.75,cap:6});
car('taxi','ÁGUILA','TAXI','sedan','svc',1.84,4.5,1.5,50,12,7,1.2,.9,[0xe8e8ec],{taxi:1});
car('patrulla','ÁGUILA','PATRULLA','sedan','svc',1.86,4.6,1.55,58,15,8,1.3,0,[0xe8e8ec],{cop:1,cap:12});
/* aeropuerto: aviones (cat air), helicópteros y vehículos de pista */
car('tec320','AERO TECOLOTE','TECOLOTE 320','airliner','air',4,38,6,85,7,6,40,0,[0x6a2ab8,0xe8803a],{air:'plane',span:34,vr:44,cap:30});
car('tec777','AERO TECOLOTE','GRAN TECOLOTE 777','wide','air',6,60,8,92,6,6,80,0,[0x6a2ab8],{air:'plane',span:58,vr:50,cap:8});
car('halcon','HALCÓN','EJECUTIVO 7','bizjet','air',2.4,19,3.4,110,12,7,12,0,[0xffffff,0x1a1a1a,0x1a2a5a],{air:'plane',span:18,vr:38,cap:10});
car('dorado','HALCÓN','DORADO X','bizjet','air',2.6,23,3.6,125,13,7,14,0,[0xd8b040,0x1a1a1a],{air:'plane',span:21,vr:40,cap:6,gold:1});
car('gavilan','GAVILÁN','172','prop','air',1.3,8,2.8,58,9,7,3,0,[0xc01818,0x2a5ab8,0x2a8a3a],{air:'plane',span:11,vr:24,cap:10});
car('colibri','COLIBRÍ','H5','heli','air',1.8,9,2.9,52,10,7,3,0,[0xd01818,0x1a1a1a,0xf2c22c,0xffffff],{air:'heli',cap:10});
car('condorh','CÓNDOR','H9 EJECUTIVO','heli2','air',2.4,14,3.6,62,10,7,6,0,[0x1a2a5a,0x1a1a1a],{air:'heli',cap:6});
car('tug','AEROPUERTO','TRACTOR DE MALETAS','tug','svc',1.5,2.8,1.8,14,8,9,1.5,0,[0xf2c22c,0xe8803a],{gnd:1,cap:16});
car('escalera','AEROPUERTO','ESCALERA DE AVIÓN','stairs','svc',2.2,7.5,3.8,18,6,7,3,0,[0xe8e8e8],{gnd:1,cap:10});
car('sigueme','AEROPUERTO','SÍGAME','hatch','svc',1.7,3.9,1.5,42,11,7,1.1,0,[0xf2c22c],{cap:8});
car('turbosina','TRANSTEC','TURBOSINA','tanker','truck',2.5,9,3.2,30,6,5,4,0,[0xe8e8e8],{tn:.8,cap:6});
/* formas: alto y altura de la carrocería, inicio y fin de la cabina (fracción del medio largo), alto de cabina, angostura arriba, radio de rueda */
const STY={sedan:[.6,.62,-.24,.51,.55,.86,.7,.34],compact:[.6,.6,-.3,.6,.6,.84,.62,.33],bug:[.56,.6,-.32,.5,.66,.78,.5,.33],hatch:[.6,.62,-.27,.88,.58,.88,.8,.33],
 wagon:[.6,.62,-.24,.93,.56,.9,.88,.34],coupe:[.56,.6,-.14,.46,.48,.8,.58,.34],limo:[.6,.62,-.14,.62,.55,.88,.84,.36],sport:[.5,.55,-.09,.5,.42,.8,.55,.32],
 super:[.42,.5,-.08,.42,.4,.74,.48,.34],muscle:[.62,.6,.02,.56,.46,.84,.62,.36],suv:[.85,.88,-.24,.92,.68,.92,.86,.42],minivan:[.72,.72,-.55,.93,.88,.94,.9,.36],
 pickup:[.62,.7,-.37,.2,.72,.92,.75,.4]};
const TALL=s=>s==='bus'||s==='pesero'||s==='van'||s==='truck'||s==='dump'||s==='tanker',HEAVY=s=>s==='truck'||s==='dump'||s==='tanker';
function carGeo(type){if(CARS[type].air||CARS[type].gnd)return airGeo(type);const B=MB(),C=CARS[type],w=C.w,l=C.l,hl=l/2,S=C.s,st=STY[S]||STY.sedan;const P=[1,0],N0=[0,0],E1=[0,1],E2=[0,2],E3=[0,3],E4=[0,4],E5=[0,5];
 const bodyH=st[0],by=st[1];const WHT=[1,1,1],GRY=hex(0x6a6a72),BLK=hex(0x0a0a0c),DRK=hex(0x17181e),SIL=hex(0xb8bcc4),RED=hex(0xd01818),HL=hex(0xfff0c0),TL=hex(0xff2020);
 const cabin=(z0,z1,y0,hh,tw=.86,td=.7,cw=.88)=>{mbox(B,0,y0+hh/2,(z0+z1)/2,w*cw,hh,z1-z0,WHT,N0,{tw,td,uvF:GL,uvS:GL,uvB:GL,uvT:[.875,.75,.875,.75,.875,.75,.875,.75]});mbox(B,0,y0+hh+.04,(z0+z1)/2,w*cw*tw,.08,(z1-z0)*td,WHT,P,{noBottom:1})};
 const top=by+bodyH/2;
 if(S==='bus'||S==='pesero'){mbox(B,0,1.7,0,w,2.6,l,WHT,P);if(S==='pesero'){mbox(B,0,2.95,0,w*.98,.1,l*.98,hex(0xe8e8e8),N0);mbox(B,0,1.0,0,w*1.005,.25,l*.9,hex(0xe8e8e8),N0)}for(const s of[-1,1])mq(B,[s*w/2*1.002,1.5,s>0?hl-1:-hl+2.2],[s*w/2*1.002,1.5,s>0?-hl+2.2:hl-1],[s*w/2*1.002,2.6,s>0?-hl+2.2:hl-1],[s*w/2*1.002,2.6,s>0?hl-1:-hl+2.2],[s,0,0],[.9,.85,.6],GL,E5);
  mbox(B,0,2.1,-hl-.01,w*.86,1,.04,WHT,N0,{uvF:GL,uvB:GL,uvS:GL,uvT:GL});mbox(B,0,2.98,-hl+.1,1.6,.3,.08,hex(0x101010),E5);mbox(B,0,.4,0,w*.98,.3,l*.98,DRK,N0)}
 else if(S==='van'){const bh=C.h-.3;mbox(B,0,.3+bh/2,.5,w,bh,l-1.1,WHT,P);mbox(B,0,.85,-hl+.6,w,1.1,1.2,WHT,P,{td:.8,oz:.1});mbox(B,0,1.85,-hl+1.15,w*.92,.9,.5,WHT,N0,{tw:.95,td:.6,oz:.1,uvF:GL,uvS:GL,uvB:GL});
  for(const s of[-1,1])mq(B,[s*w/2*1.004,1.5,-hl+1.6],[s*w/2*1.004,1.5,-hl+1.6],[s*w/2*1.004,2.1,-hl+1.6],[s*w/2*1.004,2.1,-hl+1.6],[s,0,0],WHT,GL,N0);
  if(type==='polilla'){for(const s of[-1,1])mbox(B,s*(w/2+.02),1.4,.6,.04,1.2,l-2,hex(0x4a4a52),N0);mbox(B,0,1.6,hl-.45,w*.9,1.4,.06,hex(0x3a3a42),N0);mbox(B,0,.3+bh+.04,.6,.9,.08,.9,hex(0xd8b8ff),E5)}
  else if(type==='tlacuache'){for(const s of[-1,1])mbox(B,s*(w/2+.006),1.55,.9,.01,.5,l-2.4,hex(0x2a2a30),N0)}}
 else if(HEAVY(S)){/* camión: cabina adelante, carga atrás, chasis negro */const cz0=-hl+.15,cz1=-hl+2.15;mbox(B,0,.62,0,w*.9,.36,l*.98,DRK,N0);
  mbox(B,0,1.2,(cz0+cz1)/2,w,1.3,cz1-cz0,WHT,P);cabin(cz0+.12,cz1-.05,1.85,.82,.96,.86,.96);mbox(B,0,1.45,-hl-.01,w*.6,.5,.04,DRK,N0);
  const lz0=cz1+.25,lz1=hl-.1,lc=(lz0+lz1)/2,ll=lz1-lz0;
  if(S==='truck'){mbox(B,0,.85+(C.h-.85)/2,lc,w,C.h-.85,ll,WHT,N0);for(const s of[-1,1])mbox(B,s*(w/2+.006),1.9,lc,.01,.5,ll*.8,hex(C.cols[0]===0xe8e8e8?0x1a3a8a:0xe8e8e8),N0);mbox(B,0,.85+(C.h-.85)/2,lz1+.01,w*.96,C.h-1,.03,hex(0x9a9aa2),N0)}
  else if(S==='dump'){mbox(B,0,1.05,lc,w,.3,ll,DRK,N0);for(const s of[-1,1])mbox(B,s*(w/2-.06),1.75,lc,.12,1.1,ll,WHT,P);mbox(B,0,1.75,lz0+.06,w,1.1,.12,WHT,P);mbox(B,0,1.75,lz1-.06,w,1.1,.12,WHT,P);mbox(B,0,1.5,lc,w*.84,.5,ll*.92,hex(0x6a5a44),N0)}
  else{mbox(B,0,1.05,lc,w*.8,.3,ll,DRK,N0);mbox(B,0,1.85,lc,w*.94,1.3,ll,WHT,P,{tw:.82});mbox(B,0,2.58,lc,w*.62,.18,ll*.98,WHT,P,{noBottom:1});for(const s of[-1,1])mbox(B,s*(w*.47+.01),1.85,lc,.01,.24,ll*.9,hex(0xe8e8e8),N0);mbox(B,0,2.72,lc,.6,.1,.6,GRY,N0)}}
 else if(S==='pickup'){const zf=st[2]*hl,zb=st[3]*hl+(C.big?.2:0);mbox(B,0,by,0,w,bodyH,l,WHT,P);cabin(zf,zb,top,st[4],st[5],st[6]);
  const bz0=zb+.1,bz1=hl-.05;mbox(B,0,top+.2,(bz0+bz1)/2,w,.4,bz1-bz0,WHT,P,{noBottom:1});mbox(B,0,top+.05,(bz0+bz1)/2,w*.86,.1,bz1-bz0-.1,DRK,N0);
  if(C.big){mbox(B,0,top+.06,zf-.9,w*.4,.12,.9,DRK,N0);for(const s of[-1,1])mbox(B,s*(w/2+.02),by-.18,0,.04,.08,l*.5,SIL,N0)}}
 else{const zf=st[2]*hl,zb=st[3]*hl;mbox(B,0,by,0,w,bodyH,l,WHT,P,{tw:1,td:.99});cabin(zf,zb,top,st[4],st[5],st[6]);
  if(S==='bug'){for(const z of[-hl+.75,hl-.8])for(const s of[-1,1])mbox(B,s*(w/2-.02),by+.05,z,.1,.4,.95,WHT,P);mbox(B,0,top-.04,-hl+.5,w*.8,.1,.9,WHT,P,{tw:.8})}
  if(S==='suv'){mbox(B,0,by-bodyH/2+.12,0,w*1.01,.24,l*.96,DRK,N0);if(C.rack)for(const s of[-1,1])mbox(B,s*w*.34,top+st[4]+.13,(zf+zb)/2,.05,.06,(zb-zf)*.8,DRK,N0);mbox(B,0,by+.1,hl+.08,.7,.7,.14,BLK,N0)}
  if(S==='muscle'){mbox(B,0,top+.06,(zf-hl)/2+.1,.7,.1,.9,WHT,P,{tw:.8,td:.7});mbox(B,0,top+.1,(zf-hl)/2-.1,.5,.05,.06,DRK,N0)}
  if(S==='super'){mbox(B,0,by-.18,-hl+.1,w*.96,.06,.4,DRK,N0);for(const s of[-1,1]){mbox(B,s*(w/2+.005),by+.02,zb*.6,.01,.26,.8,DRK,N0);mbox(B,s*(w*.36),top+.01,-hl*.55,.3,.02,.5,DRK,N0)}
   mbox(B,0,top+.01,(zb+hl)/2,w*.6,.02,(hl-zb)*.7,DRK,N0);mbox(B,0,by-.1,hl+.02,w*.7,.12,.06,DRK,N0)}
  if(C.wing){const wy=top+(C.wing===2?.32:.42);mbox(B,0,wy,hl-.3,w*.94,.06,.4,DRK,N0);for(const s of[-1,1])mbox(B,s*w*.32,(top+wy)/2,hl-.3,.06,wy-top,.12,DRK,N0)}
  if(C.spoil){mbox(B,0,by+(C.spoil===2?.6:.48),hl-.25,w*.9,.06,.35,WHT,P);for(const s of[-1,1])mbox(B,s*w*.4,by+(C.spoil===2?.44:.38),hl-.25,.06,C.spoil===2?.3:.22,.1,DRK,N0)}
  if(C.str){for(const s of[-1,1]){const sx=s*.16;mbox(B,sx,top+.005,(zf-hl)/2,.16,.01,hl+zf,WHT,N0);mbox(B,sx,top+st[4]+.085,(zf+zb)/2,.16,.01,(zb-zf)*st[6],WHT,N0);mbox(B,sx,top+.005,(zb+hl)/2,.16,.01,hl-zb,WHT,N0)}}
  if(S==='limo'){for(const s of[-1,1])mbox(B,s*(w/2+.005),by+.12,0,.01,.04,l*.9,SIL,N0)}
  if(C.taxi){mbox(B,0,top+.66,.4,.7,.22,.3,hex(0xf4f4ee),E5);for(const s of[-1,1])mbox(B,s*(w/2+.006),by-.02,-.1,.01,.4,l*.55,hex(0xe0508a),N0);mbox(B,0,top+.02,-1.55,w*.9,.02,1.1,hex(0xe0508a),N0);mbox(B,0,top+.02,1.8,w*.9,.02,.7,hex(0xe0508a),N0)}
  if(C.cop){mbox(B,0,top+.64,.35,1.3,.14,.32,DRK,N0);mbox(B,-.35,top+.75,.35,.5,.12,.26,hex(0xff2020),E3);mbox(B,.35,top+.75,.35,.5,.12,.26,hex(0x2050ff),E4);
   for(const s of[-1,1]){mbox(B,s*(w/2+.006),by+.05,.2,.01,.2,l*.9,hex(0x1a3ab8),N0);mbox(B,s*(w/2+.006),by+.2,.4,.01,.06,l*.9,hex(0x101010),N0)}mbox(B,0,top+.03,-1.5,w*.85,.02,1.2,hex(0x1a3ab8),N0)}}
 /* detalles comunes */
 const tall=TALL(S),fy=tall?.55:by-.12,fz=-hl-.02,bz=hl+.02,bw=Math.min(w*1.02,w+.04);
 mbox(B,0,fy,-hl-.05,bw,.22,.18,GRY,N0);mbox(B,0,fy,hl+.05,bw,.22,.18,GRY,N0);
 const hy=tall?.95:by+.06;
 for(const s of[-1,1]){mbox(B,s*w*.32,hy,fz,.38,.16,.05,HL,E1);mbox(B,s*w*.35,hy+.04,bz,.3,.14,.05,TL,E2)}
 mbox(B,0,hy,fz-.005,w*.4,.16,.05,DRK,N0);mbox(B,0,fy+.02,bz+.12,.44,.12,.02,WHT,N0,{uvB:PLATE,uvF:PLATE});
 if(HEAVY(S)){for(const s of[-1,1]){mbox(B,s*(w/2+.12),2.1,-hl+.5,.05,.5,.05,BLK,N0);mbox(B,s*(w/2+.18),2.1,-hl+.5,.1,.36,.05,SIL,N0)}}
 else if(S!=='bus'&&S!=='pesero')for(const s of[-1,1]){mbox(B,s*(w/2+.04),by+.38,-.75,.04,.3,.04,BLK,N0);mbox(B,s*(w/2+.09),by+.46,-.75,.12,.1,.04,SIL,N0)}
 const wr=S==='bus'||S==='pesero'?.46:HEAVY(S)?.5:S==='van'?.4:(C.big?.46:st[7]),wx=w/2-.06;let wheels;
 if(HEAVY(S))wheels=[[-wx,wr,-hl+1.2],[wx,wr,-hl+1.2],[-wx,wr,hl-1.25],[wx,wr,hl-1.25],[-wx,wr,hl-2.35],[wx,wr,hl-2.35]];
 else{const wz=S==='bus'||S==='pesero'?hl-1.5:S==='limo'?hl-1.05:hl-(S==='sport'||S==='super'?.85:.95);wheels=[[-wx,wr,-wz],[wx,wr,-wz],[-wx,wr,wz],[wx,wr,wz]];if(S==='bus')wheels.push([-wx,wr,wz-1.4],[wx,wr,wz-1.4])}
 const body=toGeo(B,'car');
 const W=MB();mcylX(W,0,0,0,wr,.24,BLK,N0,8);mbox(W,0,0,0,.26,wr*.9,wr*.9,SIL,N0);const wheel=toGeo(W,'car');
 /* geometría combinada (coches de IA, una llamada de dibujo por modelo) */
 const A=MB();for(let k=0;k<B.p.length;k++){A.p.push(B.p[k]);A.n.push(B.n[k])}A.u=B.u.slice();A.c=B.c.slice();A.x=B.x.slice();
 for(const[x,y,z]of wheels){const W2=MB();mcylX(W2,x,y,z,wr,.24,BLK,N0,8);mbox(W2,x+(x>0?.01:-.01),y,z,.26,wr*.9,wr*.9,SIL,N0);A.p.push(...W2.p);A.n.push(...W2.n);A.u.push(...W2.u);A.c.push(...W2.c);A.x.push(...W2.x)}
 return{body,wheel,wheels,all:toGeo(A,'car'),wr}}
const CARG={};const CARI={};const CARMAT=mat({map:CARATL,def:'#define CAR\n#define VCOL'});
for(const k in CARS){CARG[k]=carGeo(k);const C=CARS[k],cap=C.cap||(C.wt>=1?20:10);
 const me=new THREE.InstancedMesh(CARG[k].all,CARMAT,cap);me.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(cap*3),3);me.geometry.setAttribute('iL',new THREE.InstancedBufferAttribute(new Float32Array(cap*4),4));me.frustumCulled=false;me.count=0;me.visible=false;scene.add(me);CARI[k]={me,cap,n:0}}
/* tráfico: sorteo según familia y zona */
const TRAF=Object.keys(CARS).filter(k=>CARS[k].wt>0);
function trafW(k,port){const c=CARS[k].cat,w=CARS[k].wt;return port?w*(c==='truck'?9:c==='van'?4:c==='pick'?3:c==='super'||c==='lux'?.2:1):w}
const TRAF_C=[false,true].map(port=>{let s=0;return TRAF.map(k=>s+=trafW(k,port))});
function pickTraffic(p){const r=Math.random();const port=!!(p&&p.type==='port');if(!port&&p&&p.id==='lumen'){if(r<.16)return'taxi';if(r<.24)return'pesero';if(r<.27)return'bus'}
 const cu=TRAF_C[port?1:0],x=Math.random()*cu[cu.length-1];for(let i=0;i<cu.length;i++)if(x<=cu[i])return TRAF[i];return'condor'}
/* estacionados: a veces una joya (deportivo o súper) */
function pickParked(p){const r=Math.random();if(r<.035){const S=TRAF.filter(k=>CARS[k].cat==='super');return S[Math.random()*S.length|0]}if(r<.09){const S=TRAF.filter(k=>CARS[k].cat==='sport'||CARS[k].cat==='muscle');return S[Math.random()*S.length|0]}
 let t=pickTraffic(p);if(CARS[t].l>6.5)t='condor';return t}
const _c=new THREE.Color();
function carDrawI(V){const I=CARI[V.type];if(I.n>=I.cap)return false;const k=I.n++;_e.set(V.pitch||0,V.yaw,V.roll||0,'YXZ');_q.setFromEuler(_e);_v.set(V.x-ORG.x,V.y,V.z-ORG.z);_m4.compose(_v,_q,_sc);I.me.setMatrixAt(k,_m4);_c.setHex(V.col);I.me.setColorAt(k,_c);
 const a=I.me.geometry.attributes.iL.array;a[k*4]=V.lights?1:0;a[k*4+1]=V.brake?1:0;a[k*4+2]=V.siren?(Math.floor(clk*6)%2?1:2):0;a[k*4+3]=V.burnt?1:dmgOf(V);return true}
/* daño visible 0..0.85 (1 = quemado) */
const dmgOf=V=>clamp((Math.min(V.hp0||1000,1000)-Math.max(V.hp,0))/1000,0,1)*.85;
function carsBegin(){for(const k in CARI)CARI[k].n=0}
function carsFlush(){for(const k in CARI){const I=CARI[k];I.me.count=I.n;I.me.visible=I.n>0;if(!I.n)continue;I.me.instanceMatrix.needsUpdate=true;if(I.me.instanceColor)I.me.instanceColor.needsUpdate=true;I.me.geometry.attributes.iL.needsUpdate=true}}
/* coche del jugador: malla propia con ruedas que giran */
const PCAR={g:new THREE.Group(),body:null,wh:[],type:null,m:null};scene.add(PCAR.g);PCAR.g.visible=false;
function setPlayerCarModel(type,col){if(PCAR.type!==type){PCAR.g.clear();PCAR.m=mat({map:CARATL,def:'#define CAR\n#define VCOL'});PCAR.body=new THREE.Mesh(CARG[type].body,PCAR.m);PCAR.g.add(PCAR.body);PCAR.wh=CARG[type].wheels.map(([x,y,z])=>{const piv=new THREE.Group();piv.position.set(x,y,z);const w=new THREE.Mesh(CARG[type].wheel,PCAR.m);piv.add(w);PCAR.g.add(piv);return piv});PCAR.type=type}
 PCAR.m.uniforms.uPaint.value.setHex(col)}

/* =================== ARMAS =================== */
const WEAPONS=[
 {id:'fist',n:'PUÑOS',dmg:12,rate:.45,range:1.8,melee:1},
 {id:'pistol',n:'PISTOLA',dmg:26,rate:.32,range:70,spread:.012,clip:12,snd:'pistol'},
 {id:'smg',n:'SUBFUSIL',dmg:16,rate:.085,range:55,spread:.035,clip:30,snd:'smg'},
 {id:'shotgun',n:'ESCOPETA',dmg:14,rate:.9,range:30,spread:.09,pellets:7,clip:8,snd:'shotgun'},
 {id:'rifle',n:'RIFLE',dmg:44,rate:.16,range:110,spread:.008,clip:30,snd:'rifle'}];
function gunGeo(id){const B=MB(),D=hex(0x1a1a1e),G2=hex(0x3a3a40),W2=hex(0x5a3a24);const N0=[0,0];
 if(id==='pistol'){mbox(B,0,.04,-.08,.04,.06,.2,D,N0);mbox(B,0,-.03,-.0,.035,.1,.05,G2,N0)}
 else if(id==='smg'){mbox(B,0,.04,-.12,.05,.08,.32,D,N0);mbox(B,0,-.05,-.08,.035,.14,.05,G2,N0);mbox(B,0,.02,.08,.03,.05,.12,G2,N0)}
 else if(id==='shotgun'){mbox(B,0,.04,-.25,.05,.06,.6,D,N0);mbox(B,0,.0,.12,.05,.1,.22,W2,N0);mbox(B,0,.0,-.2,.06,.05,.18,W2,N0)}
 else if(id==='rifle'){mbox(B,0,.04,-.25,.05,.08,.62,D,N0);mbox(B,0,-.05,-.1,.04,.14,.06,G2,N0);mbox(B,0,.02,.14,.05,.1,.2,D,N0);mbox(B,0,.1,-.15,.03,.04,.16,G2,N0)}
 return toGeo(B,'aX',2)}
const GUNM=mat({def:'#define VCOL'});const GUN={};for(const w of WEAPONS)if(!w.melee)GUN[w.id]=gunGeo(w.id);
const heldGun=new THREE.Mesh(GUN.pistol,GUNM);heldGun.visible=false;scene.add(heldGun);
/* objetos recogibles: armas, cintas, salud */
const PICKM={cash:mat({color:0x40c860,emit:.6}),gun:mat({color:0x40ff80,emit:.6}),hp:mat({color:0xff4060,emit:.8}),tape:mat({color:0x16161a,emit:.25}),tapeL:mat({map:T.tapeL,emit:.7}),glowG:mat({map:T.glow,color:0x60ff90,add:1,opacity:.55}),glowT:mat({map:T.glow,color:0x40e0ff,add:1,opacity:.6}),glowY:mat({map:T.glow,color:0xffd54a,add:1,opacity:.7})};

/* =================== EFECTOS =================== */
const FX=[];const fxGeo=new THREE.PlaneGeometry(1,1);
const FXM={flash:mat({map:T.glow,color:0xffd890,add:1,opacity:1}),boom:mat({map:T.glow,color:0xff8a30,add:1,opacity:1}),smoke:mat({map:T.glow,color:0x2a2a34,transparent:true,opacity:.6}),spark:mat({color:0xffe080,emit:1}),blood:mat({map:T.glow,color:0x5a0808,transparent:true,opacity:.85}),fire:mat({map:T.glow,color:0xff6a20,add:1,opacity:.9})};
for(const k in FXM){FXM[k].depthWrite=false}
function fx(kind,x,y,z,size,life,vx=0,vy=0,vz=0){let f=FX.find(f=>!f.on);if(!f){if(FX.length>90)return;const me=new THREE.Mesh(fxGeo,FXM.flash);me.frustumCulled=false;scene.add(me);f={me};FX.push(f)}
 f.on=true;f.kind=kind;f.x=x;f.y=y;f.z=z;f.s=size;f.t=0;f.life=life;f.vx=vx;f.vy=vy;f.vz=vz;f.me.material=FXM[kind];f.me.visible=true;return f}
const tracerGeo=new THREE.BufferGeometry();tracerGeo.setAttribute('position',new THREE.Float32BufferAttribute(new Float32Array(6*24),3));
const tracers=new THREE.LineSegments(tracerGeo,new THREE.LineBasicMaterial({color:0xffe8a0,transparent:true,opacity:.8,blending:THREE.AdditiveBlending,depthWrite:false}));tracers.frustumCulled=false;scene.add(tracers);const TR=[];
function tracer(a,b){TR.push({a:a.slice(),b:b.slice(),t:.06});if(TR.length>24)TR.shift()}
function updateFX(dt){for(const f of FX){if(!f.on)continue;f.t+=dt;if(f.t>=f.life){f.on=false;f.me.visible=false;continue}const k=f.t/f.life;
  f.x+=f.vx*dt;f.y+=f.vy*dt;f.z+=f.vz*dt;if(f.kind==='spark')f.vy-=9.8*dt;if(f.kind==='smoke')f.vy=Math.max(f.vy,1.2);
  let s=f.s;if(f.kind==='boom')s=f.s*(.4+k*1.2);if(f.kind==='smoke')s=f.s*(1+k*1.6);if(f.kind==='fire')s=f.s*(1-k*.5)*(.85+Math.random()*.3);
  f.me.position.set(f.x-ORG.x,f.y,f.z-ORG.z);if(f.kind==='blood'){f.me.rotation.set(-PI/2,0,0)}else f.me.quaternion.copy(camera.quaternion);f.me.scale.set(s,s,s);
  const op=f.kind==='blood'?Math.min(1,(1-k)*4)*.85:f.kind==='smoke'?.55*(1-k):1-k;f.me.material=FXM[f.kind];}
 /* opacidad por tipo (material compartido: usamos el promedio) */
 const P2=tracerGeo.attributes.position.array;P2.fill(0);let n=0;for(let i=TR.length-1;i>=0;i--){const t=TR[i];t.t-=dt;if(t.t<=0){TR.splice(i,1);continue}P2.set([t.a[0]-ORG.x,t.a[1],t.a[2]-ORG.z,t.b[0]-ORG.x,t.b[1],t.b[2]-ORG.z],n*6);n++}tracerGeo.attributes.position.needsUpdate=true;tracerGeo.setDrawRange(0,n*2)}
