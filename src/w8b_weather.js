/* =====================================================================
   CLIMA: de vez en cuando llueve sobre Ciudad Tecolote (con truenos)
   Gotas: un solo dibujo de líneas que caen alrededor de la cámara.
   ===================================================================== */
const WX={k:0,goal:0,t:200+Math.random()*160,flash:0,thunder:-1};
const RAIN=(()=>{const N=OPT.perf?360:720,pos=new Float32Array(N*6),seed=new Float32Array(N*8),end=new Float32Array(N*2);
 for(let i=0;i<N;i++){const s=[Math.random(),Math.random(),Math.random(),Math.random()];for(let v=0;v<2;v++){seed.set(s,(i*2+v)*4);end[i*2+v]=v}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('aS',new THREE.BufferAttribute(seed,4));g.setAttribute('aE',new THREE.BufferAttribute(end,1));
 const m=new THREE.ShaderMaterial({uniforms:{uC:{value:new THREE.Vector3()},uT:{value:0},uK:{value:0},uCol:{value:new THREE.Color(0x8aa0e0)}},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
  vertexShader:`uniform vec3 uC;uniform float uT,uK;attribute vec4 aS;attribute float aE;varying float vA;
  void main(){const float B=34.,BH=22.;if(aS.w>uK){gl_Position=vec4(2.,2.,2.,1.);vA=0.;return;}
   vec3 p;p.x=uC.x+(fract((aS.x*B-uC.x)/B+.5)-.5)*B;p.z=uC.z+(fract((aS.z*B-uC.z)/B+.5)-.5)*B;p.y=uC.y+(fract(aS.y-uT*.9)-.5)*BH;
   p+=vec3(.25,1.,.12)*aE*-1.1;vA=.55*(1.-aE*.6);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
  fragmentShader:`uniform vec3 uCol;varying float vA;void main(){gl_FragColor=vec4(uCol*vA,1.);}`});
 const L=new THREE.LineSegments(g,m);L.frustumCulled=false;L.visible=false;scene.add(L);return{L,m}})();
function weatherTick(dt){const play=S.mode==='play'&&!S.paused&&!S.ui;
 if(play&&!S.dawn){WX.t-=dt;if(WX.t<=0){if(WX.goal>0){WX.goal=0;WX.t=240+Math.random()*240}else{WX.goal=.55+Math.random()*.45;WX.t=90+Math.random()*90;toast('Empieza a llover','Clima')}}}
 if(S.dawn)WX.goal=0;
 WX.k+=(WX.goal-WX.k)*Math.min(1,dt*.12);/* el piso tarda en mojarse y en secarse */WX.wet=lerp(WX.wet||0,WX.k>.05?Math.min(1,WX.k*1.2):0,Math.min(1,dt*(WX.k>.05?.08:.02)));if(WX.k<.003&&WX.goal===0)WX.k=0;
 /* truenos: destello y, un poco después, el retumbo */
 WX.flash=Math.max(0,WX.flash-dt*3.5);if(play&&WX.k>.6&&Math.random()<dt*.025){WX.flash=1;WX.thunder=.6+Math.random()*1.8}
 if(WX.thunder>0){WX.thunder-=dt;if(WX.thunder<=0&&A.ctx){const t=A.ctx.currentTime;nzAt(A.out,t,3.2,140,.35);nzAt(A.out,t+.1,1.4,420,.12);tone(48,t,2.6,.12,'sine',A.out,.2,false)}}
 RAIN.L.visible=WX.k>.01;if(RAIN.L.visible){RAIN.m.uniforms.uC.value.copy(camera.position);RAIN.m.uniforms.uT.value=clk;RAIN.m.uniforms.uK.value=WX.k}
 if(A.ctx&&A.rain){const t=A.ctx.currentTime;A.rain.g.gain.setTargetAtTime(play?WX.k*(P.car?.05:.1):0,t,.4);A.rain.fl.frequency.setTargetAtTime(P.car?900:2200,t,.3);
  if(play&&P.car&&WX.k>.2&&Math.random()<dt*WX.k*14)tone(1800+Math.random()*1600,t,.03,.012,'sine',A.out,.002,false)}}
/* después de applyEnv: niebla de lluvia y destello del rayo */
function weatherEnv(){G.uWet.value=WX.wet;if(WX.k>0){const k=WX.k*.45;G.uFogN.value=lerp(G.uFogN.value,14,k);G.uFogF.value=lerp(G.uFogF.value,95,k);G.uFogC.value.multiplyScalar(1-.3*k);starM.uniforms.uVis.value*=1-WX.k}
 if(WX.flash>0){const f=WX.flash*WX.flash*.5;G.uSkyC.value.r+=f;G.uSkyC.value.g+=f;G.uSkyC.value.b+=f*1.1;G.uFogC.value.r+=f*.3;G.uFogC.value.g+=f*.3;G.uFogC.value.b+=f*.4}}
