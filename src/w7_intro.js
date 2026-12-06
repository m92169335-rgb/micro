/* =====================================================================
   INTRO DEL ESTUDIO "BOLA": negro, bajo, pelota que rebota, golpe y logo
   Se dibuja a baja resolución (como el juego) y se puede saltar.
   ===================================================================== */
function playIntro(done){
 const ov=document.createElement('div');ov.style.cssText='position:fixed;inset:0;z-index:70;background:#000;cursor:pointer;touch-action:none';
 const cv=document.createElement('canvas');cv.style.cssText='position:absolute;inset:0;width:100%;height:100%;image-rendering:pixelated';ov.appendChild(cv);
 const hint=document.createElement('div');hint.style.cssText='position:absolute;left:0;right:0;bottom:9%;text-align:center;font:24px "VT323",monospace;color:#8f9cd6;letter-spacing:2px';hint.textContent='TOCA PARA EMPEZAR';ov.appendChild(hint);
 document.body.appendChild(ov);const g=cv.getContext('2d');const H=180;let W=320;
 const fit=()=>{W=Math.max(240,Math.round(H*innerWidth/innerHeight));cv.width=W;cv.height=H};fit();addEventListener('resize',fit);
 const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
 let st='wait',t0=0,fired={},ended=false,blink=0;
 /* ---- sonido (usa el mismo sintetizador del juego) ---- */
 const au=()=>A.ctx&&A.out;
 const thump=v=>{if(!au())return;const C=A.ctx,t=C.currentTime,o=C.createOscillator(),q=C.createGain();o.frequency.setValueAtTime(95,t);o.frequency.exponentialRampToValueAtTime(38,t+.22);q.gain.setValueAtTime(.45*v,t);q.gain.exponentialRampToValueAtTime(.0001,t+.3);o.connect(q);q.connect(A.out);o.start(t);o.stop(t+.35);nzAt(A.out,t,.12,260,.25*v)};
 let hum=null;const humOn=()=>{if(!au())return;const C=A.ctx,t=C.currentTime;const o=C.createOscillator(),o2=C.createOscillator(),f=C.createBiquadFilter(),q=C.createGain();o.type='sawtooth';o.frequency.value=55;o2.type='sawtooth';o2.frequency.value=55.6;f.type='lowpass';f.frequency.setValueAtTime(120,t);f.frequency.linearRampToValueAtTime(520,t+2.4);q.gain.setValueAtTime(0,t);q.gain.linearRampToValueAtTime(.07,t+2.2);o.connect(f);o2.connect(f);f.connect(q);q.connect(A.out);o.start(t);o2.start(t);hum={o,o2,q}};
 const humOff=()=>{if(!hum||!au())return;const t=A.ctx.currentTime;hum.q.gain.cancelScheduledValues(t);hum.q.gain.setValueAtTime(hum.q.gain.value,t);hum.q.gain.linearRampToValueAtTime(0,t+.05);hum.o.stop(t+.1);hum.o2.stop(t+.1);hum=null};
 const hit=()=>{if(!au())return;const C=A.ctx,t=C.currentTime;const o=C.createOscillator(),q=C.createGain();o.frequency.setValueAtTime(140,t);o.frequency.exponentialRampToValueAtTime(28,t+.7);q.gain.setValueAtTime(.7,t);q.gain.exponentialRampToValueAtTime(.0001,t+1.1);o.connect(q);q.connect(A.out);o.start(t);o.stop(t+1.2);
  nzAt(A.out,t,1.4,380,.45);nzAt(A.out,t,.25,3000,.12,'highpass');
  const f=C.createBiquadFilter();f.type='lowpass';f.frequency.setValueAtTime(1600,t);f.frequency.exponentialRampToValueAtTime(260,t+3.5);f.connect(A.out);[36,43,48,51,55].forEach((m,i)=>tone(mf(m),t+i*.012,3.8,.05,'sawtooth',f,.01,false));tone(mf(84),t+.05,2.6,.025,'sine',A.out,.02,false)};
 const click=k=>{if(au())tone(900+k*120,A.ctx.currentTime,.06,.04,'square',A.out,.002,false)};
 const soft=()=>{if(au()){const t=A.ctx.currentTime;tone(mf(67),t,1.6,.035,'triangle',A.out,.05,false);tone(mf(74),t+.18,1.8,.03,'triangle',A.out,.05,false)}};
 /* ---- dibujo ---- */
 const NAVY='#03051a',YEL='#ffd54a',DK='#b8860e';
 const ball=(x,y,r,sx,sy,logo)=>{g.save();g.translate(x,y);g.scale(sx,sy);
  g.fillStyle=NAVY;g.beginPath();g.arc(0,0,r+1.5,0,TAU);g.fill();
  g.fillStyle=DK;g.beginPath();g.arc(0,0,r,0,TAU);g.fill();g.fillStyle=YEL;g.beginPath();g.arc(-r*.12,-r*.12,r*.86,0,TAU);g.fill();
  g.fillStyle='#fff6c8';g.beginPath();g.arc(-r*.42,-r*.42,r*.2,0,TAU);g.fill();
  if(logo>0){g.globalAlpha=logo;g.fillStyle=NAVY;g.font=`${Math.round(r*1.15)}px "Press Start 2P",monospace`;g.textAlign='center';g.textBaseline='middle';g.fillText('B',r*.06,r*.1);g.globalAlpha=1}
  g.restore()};
 const grain=(a)=>{const n=Math.round(W*H*.03);for(let i=0;i<n;i++){const v=Math.random()*255|0;g.fillStyle=`rgba(${v},${v},${v},${a})`;g.fillRect(Math.random()*W|0,Math.random()*H|0,1,1)}
  if(Math.random()<.18){g.fillStyle=`rgba(255,255,255,${a*.6})`;g.fillRect(Math.random()*W|0,0,1,H)}
  for(let y=0;y<H;y+=2){g.fillStyle='rgba(0,0,0,.22)';g.fillRect(0,y,W,1)}
  const v=g.createRadialGradient(W/2,H/2,H*.25,W/2,H/2,W*.62);v.addColorStop(0,'rgba(0,0,0,0)');v.addColorStop(1,'rgba(0,0,0,.75)');g.fillStyle=v;g.fillRect(0,0,W,H)};
 const once=(k,fn)=>{if(!fired[k]){fired[k]=1;fn()}};
 /* rebotes: momentos en que toca el suelo y altura del salto siguiente */
 const B=[[.5,0],[1.0,46],[1.42,26],[1.72,13],[1.92,6],[2.05,0]];
 const ballY=(t,floor)=>{if(t<B[0][0])return-30;if(t<B[1][0]){const k=(t-B[0][0])/(B[1][0]-B[0][0]);return lerp(-30,floor,k*k)}
  for(let i=1;i<B.length-1;i++){const a=B[i][0],b=B[i+1][0];if(t<b){const k=(t-a)/(b-a);return floor-B[i][1]*4*k*(1-k)}}return floor};
 function draw(t){g.setTransform(1,0,0,1,0,0);g.fillStyle='#000';g.fillRect(0,0,W,H);const cx=W/2,floor=H*.62;
  let shake=0;
  if(st==='wait'){blink+=.016;hint.style.opacity=Math.floor(blink*2)%2?.35:1;grain(.12);return}
  if(t<2.5){/* fase pelota */const y=ballY(t,floor);let sx=1,sy=1;for(let i=1;i<B.length;i++){const d=t-B[i][0];if(d>=0&&d<.09){const s=(1-d/.09)*Math.min(1,B[i-1][1]/30+.25);sx=1+.35*s;sy=1-.3*s;once('b'+i,()=>thump(Math.max(.3,1-i*.18)))}}
   const sh=clamp(1-(floor-y)/80,.2,1);g.fillStyle=`rgba(255,213,74,${.12*sh})`;g.beginPath();g.ellipse(cx,floor+9,12*sh,2.5*sh,0,0,TAU);g.fill();
   const grow=t>2.1?sstep(2.1,2.5,t):0;ball(cx,lerp(y,H*.42,grow),lerp(9,30,grow*grow),sx,sy*(1+.0*grow),0)}
  else{/* golpe + logo */once('hit',()=>{humOff();hit()});const k=t-2.5;shake=calm?0:Math.max(0,.35-k)*10;g.translate((Math.random()-.5)*shake,(Math.random()-.5)*shake);
   const pulse=1+Math.max(0,.12-k*.4);ball(cx,H*.4,30*pulse,1,1,Math.min(1,k*6));
   /* rayos de luz detrás, solo un instante */if(k<.6){g.globalCompositeOperation='lighter';g.fillStyle=`rgba(255,213,74,${(.6-k)*.5})`;for(let i=0;i<12;i++){const a=i/12*TAU+k;g.beginPath();g.moveTo(cx,H*.4);g.lineTo(cx+Math.cos(a)*W,H*.4+Math.sin(a)*W);g.lineTo(cx+Math.cos(a+.08)*W,H*.4+Math.sin(a+.08)*W);g.fill()}g.globalCompositeOperation='source-over'}
   const word='BOLA';g.font='22px "Press Start 2P",monospace';g.textAlign='center';g.textBaseline='middle';const ww=g.measureText(word).width,x0=cx-ww/2,cw=ww/word.length;
   for(let i=0;i<word.length;i++){const ti=.35+i*.16;if(k<ti)continue;once('l'+i,()=>click(i));const d=Math.min(1,(k-ti)/.12);g.globalAlpha=d;g.fillStyle='#1d3fb5';g.fillText(word[i],x0+cw*(i+.5)+2,H*.74+2-(1-d)*6);g.fillStyle=YEL;g.fillText(word[i],x0+cw*(i+.5),H*.74-(1-d)*6)}g.globalAlpha=1;
   if(k>1.15){const a=Math.min(1,(k-1.15)/.4);g.globalAlpha=a;g.font='8px "Press Start 2P",monospace';g.fillStyle='#c8d2ff';g.fillText('ESTUDIO DE VIDEOJUEGOS',cx,H*.86);g.globalAlpha=1}
   if(k>2.5){once('pr',soft);const a=Math.min(1,(k-2.5)/.5)*(1-sstep(4.1,4.6,k));g.globalAlpha=a;g.font='16px "VT323",monospace';g.fillStyle='#8f9cd6';g.fillText('p r e s e n t a',cx,H*.95);g.globalAlpha=1}
   if(k<.08){g.fillStyle=`rgba(255,250,230,${1-k/.08})`;g.fillRect(-20,-20,W+40,H+40)}
   const fo=sstep(3.9,4.7,k);if(fo>0){g.fillStyle=`rgba(0,0,0,${fo})`;g.fillRect(-20,-20,W+40,H+40)}
   if(k>4.8)finish()}
  g.setTransform(1,0,0,1,0,0);grain(.16)}
 function finish(){if(ended)return;ended=true;humOff();removeEventListener('resize',fit);removeEventListener('keydown',onKey);ov.style.transition='opacity .4s';ov.style.opacity=0;setTimeout(()=>ov.remove(),450);done()}
 function go(){if(st==='play'){finish();return}initAudio();try{if(A.ctx&&A.ctx.state==='suspended')A.ctx.resume()}catch(_){}applyAudio();st='play';hint.textContent='saltar ›';hint.style.cssText+=';left:auto;right:16px;top:12px;bottom:auto;font-size:18px';hint.style.opacity=.4;t0=performance.now();setTimeout(humOn,60)}
 const onKey=e=>{if(e.repeat)return;go()};ov.addEventListener('pointerdown',go);addEventListener('keydown',onKey);
 let padPrev=true;
 (function loop(){if(ended)return;requestAnimationFrame(loop);
  const ps=navigator.getGamepads?navigator.getGamepads():[];let any=false;for(const p of ps)if(p&&p.buttons.some(b=>b.pressed))any=true;if(any&&!padPrev)go();padPrev=any;
  draw(st==='play'?(performance.now()-t0)/1000:0)})()}
