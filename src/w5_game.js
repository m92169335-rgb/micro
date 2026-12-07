/* =====================================================================
   JUEGO: estado, opciones, audio, interfaz, controles, jugador, cámara
   ===================================================================== */
const S={mode:'menu',jobs:{race:0,taxi:0,boost:0,best:0},order:null,garage:null,paused:false,ui:null,m:0,mi:null,step:-1,dawnK:0,dawn:false,station:0,tapes:new Set(),stats:{kills:0,stolen:0,km:0,t:0,shots:0},wp:null,zone:'',shake:0,camMode:0,carCam:0,lookT:0,carLook:0,ccYaw:0,ended:false,taxiOK:true,deadT:0};
const OPT={sens:1,invY:false,vol:.9,mus:.6,perf:isTouch,crt:false,fps:false,dj:true,lp:true,v:2};
try{const o=JSON.parse(localStorage.getItem('lumenOA_opt')||'{}');if(!o.v){o.v=2;o.lp=true;o.crt=false}Object.assign(OPT,o)}catch(_){}
function saveOpts(){try{localStorage.setItem('lumenOA_opt',JSON.stringify(OPT))}catch(_){}}
function shake(a){S.shake=Math.max(S.shake,a);if(isTouch&&a>.15&&navigator.vibrate)try{navigator.vibrate(Math.round(Math.min(120,a*220)))}catch(_){}}

/* ---------------- AUDIO (sintetizado, sin archivos) ---------------- */
const A={};
function initAudio(){if(A.ctx)return;try{const C=new(window.AudioContext||window.webkitAudioContext)();A.ctx=C;const comp=C.createDynamicsCompressor();comp.connect(C.destination);A.out=C.createGain();A.out.gain.value=OPT.vol;A.out.connect(comp);
 const nb=C.createBuffer(1,C.sampleRate*2,C.sampleRate),d=nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;A.nb=nb;
 const loop=(type,fr,q)=>{const s=C.createBufferSource();s.buffer=nb;s.loop=true;const fl=C.createBiquadFilter();fl.type=type;fl.frequency.value=fr;fl.Q.value=q;const g=C.createGain();g.gain.value=0;s.connect(fl);fl.connect(g);g.connect(A.out);s.start();return{g,fl}};
 A.wind=loop('bandpass',380,.6);A.rain=loop('lowpass',2200,.5);A.skid=loop('bandpass',1100,3);A.city=loop('lowpass',260,.4);A.stat=loop('bandpass',2600,.7);A.road=loop('lowpass',500,.5);
 const mkEng=(t='sawtooth',f=260)=>{const o=C.createOscillator();o.type=t;o.frequency.value=40;const l=C.createBiquadFilter();l.type='lowpass';l.frequency.value=f;const g=C.createGain();g.gain.value=0;o.connect(l);l.connect(g);g.connect(A.out);o.start();return[o,g,l]};
 [A.eng,A.engG,A.engF]=mkEng();[A.tro,A.trG]=mkEng();[A.sir,A.sirG]=mkEng('square',1800);[A.heli,A.heliG]=mkEng('sawtooth',160);
 A.mus=C.createGain();A.mus.gain.value=0;const ml=C.createBiquadFilter();ml.type='lowpass';ml.frequency.value=2400;A.musIn=ml;const dl=C.createDelay();dl.delayTime.value=.33;const fb=C.createGain();fb.gain.value=.22;ml.connect(A.mus);ml.connect(dl);dl.connect(fb);fb.connect(dl);dl.connect(A.mus);A.mus.connect(A.out);
 A.bus=C.createGain();A.bus.connect(A.musIn);
 A.wob=C.createOscillator();A.wob.frequency.value=.45;const wg=C.createGain();wg.gain.value=7;A.wob.connect(wg);A.wobG=wg;A.wob.start();
 A.next=C.currentTime+.2;A.ci=0;A.st=-1;A.crickT=0;A.dogT=8}catch(e){A.ctx=null}}
function applyAudio(){if(A.ctx)A.out.gain.setTargetAtTime(OPT.vol,A.ctx.currentTime,.05)}
const mf=n=>440*Math.pow(2,(n-69)/12);
function tone(f,t,dur,vol,type,dest,att=.01,det=true){const C=A.ctx,o=C.createOscillator(),g=C.createGain();o.type=type;o.frequency.value=f;if(det)A.wobG.connect(o.detune);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+att);g.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(g);g.connect(dest);o.start(t);o.stop(t+dur+.05)}
function nzAt(dest,t,dur,fr,vol,type='lowpass',q=1){const C=A.ctx,s=C.createBufferSource();s.buffer=A.nb;const fl=C.createBiquadFilter();fl.type=type;fl.frequency.value=fr;fl.Q.value=q;const g=C.createGain();g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0001,t+dur);s.connect(fl);fl.connect(g);g.connect(dest);s.start(t,Math.random());s.stop(t+dur+.05)}
function kick(t,v=.32){const C=A.ctx,o=C.createOscillator(),g=C.createGain();o.frequency.setValueAtTime(130,t);o.frequency.exponentialRampToValueAtTime(42,t+.14);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0001,t+.22);o.connect(g);g.connect(A.bus);o.start(t);o.stop(t+.25)}
/* ---------------- RADIO: 7 estaciones de música + números + apagado ----------------
   Cada canción se genera con su propio tono, tempo, acordes y melodía (siempre suena igual
   la misma canción). Cambia de canción cada minuto aprox. con la cortinilla de la estación. */
/* motor por familia: tono base, subida por velocidad, filtro, volumen, cambio de marcha cada N m/s */
const ENGS={air:[16,1.4,300,1.7,5],eco:[40,2.9,240,.85,11],mid:[34,2.6,220,1,14],lux:[30,2.2,200,.8,16],sport:[40,2.7,380,1.2,18],muscle:[27,2.3,300,1.45,17],super:[46,2.5,520,1.35,22],suv:[30,2.3,200,1.05,14],pick:[29,2.3,190,1.1,13],van:[32,2.4,180,1,12],truck:[22,1.9,140,1.4,8],bus:[24,2,150,1.3,8],svc:[34,2.6,220,1,14]};
const RADIO=[
 {n:'RADIO TECOLOTE 91.2',d:'la de las 3:12',g:'amb',songs:[['Las 3:12','Ojo de Tecolote'],['Neblina en Insurgentes','Ojo de Tecolote'],['Luz de Farol','Marisol Desvelo'],['Nadie Duerme Aquí','Los Insomnes'],['Azotea','Marisol Desvelo']]},
 {n:'SONIDO POLILLA 99.9',d:'cumbia rebajada',g:'cum',songs:[['Cumbia del Desvelo','Los Tecolotes del Ritmo'],['La Polilla Bailadora','Sonido Polilla'],['Rebajada del Mercado','Grupo Foco Fundido'],['Cumbia de la Luna Quieta','Los Tecolotes del Ritmo'],['El Farolito','Sonido Polilla'],['Tianguis de Noche','Grupo Foco Fundido']]},
 {n:'LA NORTEÑITA 88.5',d:'norteño y polka',g:'nor',songs:[['El Corrido del Furgón','Los Primos del Llano'],['Polka de la Feria','Acordeón de Oro'],['La Troca Azul','Los Primos del Llano'],['Ojitos de Aguascalientes','Los Hermanos Tecolote'],['Brincando el Bordo','Acordeón de Oro']]},
 {n:'BOHEMIA 95.3',d:'boleros de trasnoche',g:'bol',songs:[['Sin Amanecer','Trío Medianoche'],['Bésame en la Glorieta','Lupita Sereno'],['Reloj Detenido','Trío Medianoche'],['Farolito de Mi Calle','Los Bohemios del Centro'],['Te Esperé a las Tres','Lupita Sereno']]},
 {n:'ROLA 101.7',d:'rock pesado',g:'rok',songs:[['Periférico en Llamas','Cráter'],['No Hay Mañana','Los Desvelados'],['Motor Viejo','Asfalto Rojo'],['Sirenas','Cráter'],['Fundido a Negro','Asfalto Rojo']]},
 {n:'NEÓN FM 104.1',d:'sintes de madrugada',g:'syn',songs:[['Autopista 3:12','Neón Tropical'],['Ciudad de Cristal','Vector Moreno'],['Persecución','Neón Tropical'],['Pantalla Rota','Vector Moreno'],['Horizonte Rosa','Señal Fantasma']]},
 {n:'DESVELO FM 106.9',d:'lo-fi para no dormir',g:'lof',songs:[['Café Frío','beto beats'],['Lluvia en la Ventana','Insomnia Club'],['Tarea Pendiente','beto beats'],['Cuarto 12','Insomnia Club'],['Microbús Vacío','Lunita.wav']]},
 {n:'EL SOL 97.1',d:'pop romántico de los ochenta',g:'bal',songs:[['Ahora Que Te Vas','Leonel del Mar','pop'],['Amor de Madrugada','Rodrigo Celeste','bal'],['Bajo el Cielo de Marbella','Julián Bermejo','med'],['Tu Piel, Mi Luna','Leonel del Mar','pop'],['Me Olvidé de Olvidarte','Rodrigo Celeste','bal'],['Hotel Luna, Cuarto 3','Julián Bermejo','med'],['La Incondicional del Barrio','Leonel del Mar','pop'],['Cuando Amanezca Contigo','Rodrigo Celeste','bal'],['Volver a Querer','Julián Bermejo','med'],['Labios de Neón','Leonel del Mar','pop']]},
 {n:'MI MÚSICA',d:'tus canciones',g:'my',songs:[]},
 {n:'XEN 1270 AM',d:'estación de números',g:'num',songs:[]},
 {n:'RADIO APAGADO',d:'',g:'off',songs:[]}];
const STATIONS=RADIO.map(r=>r.n+(r.d?' · '+r.d.toUpperCase():''));
const R_OFF=RADIO.length-1,R_NUM=R_OFF-1,R_MY=R_NUM-1;
const NUM=[3,1,2,0,1,2,0,4];
const SC_MA=[0,2,4,5,7,9,11],SC_MI=[0,2,3,5,7,8,10];
const PR_BAL=[[0,5,3,4],[0,4,5,3],[0,2,3,4],[0,5,1,4],[3,4,2,5]];
const PR_MA=[[0,4,5,3],[0,3,4,3],[0,5,3,4],[1,4,0,0],[0,3,0,4]],PR_MI=[[0,5,2,6],[0,3,4,0],[0,6,5,4],[0,3,6,2]];
/* nota de la escala (grado d, puede pasar de 7) y acorde diatónico */
const dg=(S2,d)=>S2.r+S2.sc[((d%7)+7)%7]+12*Math.floor(d/7);
const chd=(S2,d,n=3)=>[0,2,4,6].slice(0,n).map(k=>dg(S2,d+k));
/* forma de cada género: tono base, prob. de menor, duración de un tiempo [mín,máx] */
const GEN_P={amb:[57,.5,1,1],cum:[57,.7,.66,.8],nor:[60,.1,.27,.32],bol:[57,.6,.58,.7],rok:[52,.7,.36,.44],syn:[57,.6,.11,.135],lof:[57,.4,.62,.74],bal:[60,.25,.8,.9]};
function newSong(si){const R=RADIO[si];let k;do{k=Math.random()*R.songs.length|0}while(R.songs.length>1&&k===A.songK);A.songK=k;
 let s=(si*131+k*17+7)*9301%2147483647;const rnd=()=>(s=s*16807%2147483647)/2147483647;const G=GEN_P[R.g];
 const mi=rnd()<G[1];const S2={sty:R.songs[k][2],t:R.songs[k][0],a:R.songs[k][1],sc:mi?SC_MI:SC_MA,r:G[0]+(rnd()*7|0)-3,q:lerp(G[2],G[3],rnd()),len:52+rnd()*22};
 const PR=R.g==='bal'&&!mi?PR_BAL:mi?PR_MI:PR_MA;S2.pr=PR[rnd()*PR.length|0];S2.mel=[];for(let i=0;i<16;i++)S2.mel.push(rnd()<.18?-99:Math.round(rnd()*7));S2.hook=rnd();if(S2.sty==='pop'){S2.q=.47+rnd()*.05;S2.sc=SC_MA}else if(S2.sty==='med')S2.q=.6+rnd()*.06;return S2}
/* instrumentos */
const NT=(n,t,d,v,ty='triangle',a=.01,det=false,dst)=>tone(mf(n),t,d,v,ty,dst||A.bus,a,det);
const HAT=(t,v=.04,d=.04)=>nzAt(A.bus,t,d,7000,v,'highpass');
const SNR=(t,v=.11)=>{nzAt(A.bus,t,.15,1900,v,'bandpass',.7);tone(190,t,.08,v*.7,'triangle',A.bus,.002,false)};
const TOM=(t,f,v=.12)=>{const C=A.ctx,o=C.createOscillator(),g=C.createGain();o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f*.55,t+.18);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0001,t+.22);o.connect(g);g.connect(A.bus);o.start(t);o.stop(t+.25)};
function distBus(){if(A.dsB!==A.bus){const C=A.ctx;if(!A.curve){A.curve=new Float32Array(256);for(let i=0;i<256;i++){const x=i/128-1;A.curve[i]=Math.tanh(x*5)}}A.ds=C.createWaveShaper();A.ds.curve=A.curve;const g=C.createGain();g.gain.value=.5;A.ds.connect(g);g.connect(A.bus);A.dsB=A.bus}return A.ds}
/* cada generador toca un compás que empieza en T y devuelve cuánto dura */
const GEN={
 amb(S2,T,b){const c=chd(S2,S2.pr[b%4]-7,4);c.forEach((n,i)=>NT(n,T+i*.03,4.2,.15,'triangle',.9,true));
  for(let i=0;i<8;i++){const m=S2.mel[(b%2)*8+i];if(m>-9&&(i%2===0||Math.random()<.4))NT(dg(S2,m+7),T+i*.5,1.3,.1,'sine',.01,true)}
  if(b%8>=4)NT(c[0]+24,T+.2,3.6,.035,'sine',1.2,true);return 4},
 cum(S2,T,b){const q=S2.q,d=S2.pr[(b>>1)%4],c=chd(S2,d);NT(c[0]-24,T,q*.9,.36);NT(c[2]-24,T+q*2,q*.9,.32);
  for(let e=0;e<8;e++)nzAt(A.bus,T+e*q/2,e%2?.06:.13,5200,e%2?.05:.08,'highpass');
  for(let k=0;k<4;k++)c.forEach(n=>NT(n,T+k*q+q/2,.16,.055,'square',.005));kick(T,.28);kick(T+q*2,.24);
  const B=b%8>=4?2:0;for(let k=0;k<4;k++){const m=S2.mel[(b%2)*8+k*2];if(m>-9&&Math.random()<.85)NT(dg(S2,m+7+B),T+k*q,q*.95,.08,'sawtooth',.03,true)}
  if(b%8===7){TOM(T+q*3,260);TOM(T+q*3.5,200)}return q*4},
 nor(S2,T,b){const q=S2.q,d=S2.pr[(b>>1)%4],c=chd(S2,d);
  for(let k=0;k<4;k++){NT((k%2?dg(S2,d+4):c[0])-24,T+k*q,q*.8,.28,'triangle');c.forEach(n=>NT(n-12,T+k*q+q/2,.09,.04,'square',.003));kick(T+k*q,k%2?.12:.2);SNR(T+k*q+q/2,.045)}
  const B=b%8>=4?2:0;for(let i=0;i<8;i++){const m=S2.mel[(b%2)*8+i];if(m<-9)continue;const n=dg(S2,m+7+B),n2=dg(S2,m+5+B);NT(n,T+i*q/2,q*.48,.045,'sawtooth',.01,true);NT(n2,T+i*q/2,q*.48,.03,'square',.01,true)}
  if(b%8===7){TOM(T+q*3,300,.1);TOM(T+q*3.5,240,.1)}return q*4},
 bol(S2,T,b){const q=S2.q,d=S2.pr[b%4],c=chd(S2,d,4);NT(c[0]-24,T,q*1.8,.24,'sine');NT(dg(S2,d+4)-24,T+q*2,q*1.8,.2,'sine');
  const ar=[0,1,2,3,2,1,2,1];for(let i=0;i<8;i++)NT(c[ar[i]]-(i%4?0:12),T+i*q/2,.4,.06,'triangle',.004);
  const BG=[1,0,1,1,0,1,1,0];for(let i=0;i<8;i++){if(BG[i])TOM(T+i*q/2,i%3?420:320,.07);HAT(T+i*q/2,.018,.05)}
  for(let k=0;k<2;k++){const m=S2.mel[(b%4)*4+k*2];if(m>-9)NT(dg(S2,m+7+(b%8>=4?2:0)),T+k*q*2,q*1.9,.07,'sine',.15,true)}return q*4},
 rok(S2,T,b){const q=S2.q,d=S2.pr[(b>>1)%4],r=dg(S2,d)-12,D=distBus();
  kick(T,.3);kick(T+q*1.5,.24);kick(T+q*2,.3);SNR(T+q,.14);SNR(T+q*3,.14);for(let i=0;i<8;i++)HAT(T+i*q/2,.035,.03);
  if(b%4===3){[r,r+7,r+12].forEach(n=>{NT(n,T,q*3.8,.06,'sawtooth',.005,false,D);NT(n+.1,T,q*3.8,.04,'square',.005,false,D)})}
  else for(let i=0;i<8;i++){const n=i===6?r+3:r;NT(n,T+i*q/2,q*.42,.06,'sawtooth',.003,false,D);NT(n+7,T+i*q/2,q*.42,.04,'sawtooth',.003,false,D)}
  for(let i=0;i<8;i++)NT(r-12,T+i*q/2,q*.45,.12,'sawtooth',.003);
  if(b%8>=4)for(let k=0;k<4;k++){const m=S2.mel[(b%2)*8+k*2];if(m>-9)NT(dg(S2,m+14),T+k*q,q*.95,.035,'square',.01,true,D)}
  if(b%8===7)for(let i=0;i<4;i++)SNR(T+q*3+i*q/4,.08+i*.02);return q*4},
 syn(S2,T,b){const q=S2.q,c=chd(S2,S2.pr[b%4]);for(let s=0;s<16;s++)NT(c[s%3]+(s%8<4?12:24),T+s*q,q*.9,.05,'square',.004);
  for(let s=0;s<16;s+=2)NT(c[0]-24+(s%4?12:0),T+s*q,q*1.8,.11,'sawtooth',.004);c.forEach(n=>NT(n-12,T,q*16,.06,'sawtooth',.05,true));
  for(let k=0;k<4;k++)kick(T+k*q*4);SNR(T+q*4,.08);SNR(T+q*12,.08);for(let k=0;k<4;k++)HAT(T+k*q*4+q*2,.04);
  if(b%8>=4)for(let k=0;k<4;k++){const m=S2.mel[(b%2)*8+k*2];if(m>-9)NT(dg(S2,m+14),T+k*q*4,q*3.8,.045,'square',.02,true)}return q*16},
 /* balada romántica de los ochenta: piano eléctrico, cuerdas, bajo redondo, tarola con eco, sax de melodía
    y el clásico cambio de tono (sube un tono a media canción) */
 bal(S2,T,b){if(S2.sty==='pop')return GEN.solpop(S2,T,b);if(S2.sty==='med')return GEN.solmed(S2,T,b);const q=S2.q,up=b>=12?2:0,d=S2.pr[b%4],c=chd(S2,d,4).map(n=>n+up),ch=b%8>=4;
  NT(c[0]-24,T,q*1.7,.24,'sine',.02);NT(c[0]-24,T+q*2.5,q*.45,.16,'sine',.02);NT(dg(S2,d+4)+up-24,T+q*3,q*.95,.18,'sine',.02);
  for(let i=0;i<8;i++){const n=c[[0,1,2,3,2,1,2,1][i]];NT(n,T+i*q/2,q*1.2,.05,'sine',.004);NT(n+12,T+i*q/2,.28,.016,'triangle',.002)}
  c.slice(0,3).forEach(n=>NT(n+12,T,q*4.3,ch?.022:.014,'sawtooth',q*1.2,true));
  kick(T,.2);kick(T+q*2.5,.14);for(const k of[1,3]){SNR(T+k*q,.1);nzAt(A.bus,T+k*q+.02,.5,1400,.035,'bandpass',.6)}for(let i=0;i<8;i++)HAT(T+i*q/2,i%2?.012:.02,.05);
  if(b>=2)for(let k=0;k<(ch?4:2);k++){const m=S2.mel[(b%4)*4+k*(ch?1:2)];if(m>-9)NT(dg(S2,m+7+(ch?2:0))+up,T+k*q*(ch?1:2)+.03,q*(ch?.95:1.9),.065,'sawtooth',.09,true)}
  if(b%8===7){TOM(T+q*3,300,.1);TOM(T+q*3.25,240,.1);TOM(T+q*3.5,190,.1);TOM(T+q*3.75,150,.1)}
  if(b===11)for(let k=0;k<4;k++)NT(c[k]+24,T+q*3+k*q/4,.6,.03,'sine',.003);return q*4},
 /* pop latino ochentero: bajo de sinte en corcheas, tarola grande, palmas, metales y sinte brillante */
 solpop(S2,T,b){const q=S2.q,up=b>=16?1:0,d=S2.pr[b%4],c=chd(S2,d,3).map(n=>n+up),ch=b%8>=4,D=distBus();
  for(let i=0;i<8;i++){NT(c[0]-24+(i%4===3?12:0),T+i*q/2,q*.42,.17,'sawtooth',.004);HAT(T+i*q/2,i%2?.03:.018,.03)}
  for(let k=0;k<4;k++)kick(T+k*q,k%2?.18:.24);for(const k of[1,3]){SNR(T+k*q,.13);nzAt(A.bus,T+k*q,.08,2400,.05,'bandpass',1.2);nzAt(A.bus,T+k*q+.03,.35,1300,.03,'bandpass',.6)}
  if(b%2)for(const k of[1.5,3.5])c.forEach(n=>NT(n,T+k*q,q*.3,.035,'sawtooth',.003,false,D));
  c.forEach(n=>NT(n+12,T,q*3.9,ch?.02:.013,'square',q*.6,true));
  if(b>=2){const n=ch?8:4;for(let k=0;k<n;k++){const m=S2.mel[(b%2)*8+k*(ch?1:2)];if(m>-9)NT(dg(S2,m+7+(ch?2:0))+up,T+k*q*(8/n)/2,q*(ch?.45:.9),.055,'square',.01,true)}}
  if(b%8===7){for(let i=0;i<4;i++)TOM(T+q*3+i*q/4,330-i*45,.11)}return q*4},
 /* pop mediterráneo: guitarra de nylon arpegiada, bongós, cuerdas cálidas y flauta */
 solmed(S2,T,b){const q=S2.q,d=S2.pr[b%4],c=chd(S2,d,4),ch=b%8>=4;
  const ar=[0,2,1,2,3,2,1,2];for(let i=0;i<8;i++){const n=c[ar[i]]-(ar[i]===0?12:0);NT(n,T+i*q/2,q*.9,.06,'triangle',.002);NT(n+12,T+i*q/2,.12,.012,'square',.001)}
  NT(c[0]-24,T,q*1.8,.2,'sine',.02);NT(dg(S2,d+4)-24,T+q*2,q*1.8,.16,'sine',.02);
  for(let i=0;i<8;i++){const f=[520,380,520,520,380,520,380,450][i];TOM(T+i*q/2,f,i%2?.035:.05);nzAt(A.bus,T+i*q/2+q/4,.05,6000,.015,'highpass')}
  c.slice(0,3).forEach(n=>NT(n,T,q*4.2,ch?.02:.012,'sawtooth',q*1.4,true));
  if(b>=2)for(let k=0;k<(ch?4:2);k++){const m=S2.mel[(b%4)*4+k*(ch?1:2)];if(m>-9)NT(dg(S2,m+14),T+k*q*(ch?1:2)+.02,q*(ch?.95:1.9),.05,'sine',.06,true)}
  if(b%8===7)nzAt(A.bus,T+q*3,.6,5000,.03,'highpass');return q*4},
 lof(S2,T,b){const q=S2.q,sw=q*.6,c=chd(S2,S2.pr[b%4],4);kick(T,.2);kick(T+q*2+sw,.15);SNR(T+q,.06);SNR(T+q*3,.06);
  for(let k=0;k<4;k++){HAT(T+k*q,.025);HAT(T+k*q+sw,.018)}
  c.forEach((n,i)=>{NT(n,T+i*.02,q*1.8,.05,'sine',.02,true);NT(n,T+q*2+sw+i*.02,q*1.4,.04,'triangle',.02,true)});
  NT(c[0]-24,T,q*1.6,.26,'sine');NT(dg(S2,S2.pr[b%4]+4)-24,T+q*2,q*1.6,.2,'sine');
  for(let k=0;k<4;k++){const m=S2.mel[(b%4)*4+k];if(m>-9&&Math.random()<.55)NT(dg(S2,m+14),T+k*q+(k%2?sw-q/2:0),q*.9,.04,'sine',.01,true)}
  for(let k=0;k<5;k++)nzAt(A.bus,T+Math.random()*q*4,.02,3000,.03,'bandpass',3);return q*4}};
function jingle(T,si){nzAt(A.bus,T,1.1,2600,.06,'bandpass',2);const r=57+si;[0,4,7,12].forEach((k,i)=>{NT(r+12+k,T+.3+i*.12,.9-i*.12,.06,'square',.005);NT(r+24+k,T+.3+i*.12,.7,.03,'sine',.005)});return 2.4}
/* ---------------- MI MÚSICA: canciones del propio jugador ----------------
   Se eligen desde Opciones, se guardan SOLO en este aparato (IndexedDB) y nunca se suben a ningún lado. */
const MY={list:[],el:null,g:null,cur:null,db:null};
function myDB(cb){if(MY.db)return cb(MY.db);try{const r=indexedDB.open('desvelados_musica',1);r.onupgradeneeded=()=>r.result.createObjectStore('s',{autoIncrement:true});r.onsuccess=()=>{MY.db=r.result;cb(MY.db)};r.onerror=()=>cb(null)}catch(_){cb(null)}}
function myLoad(){myDB(db=>{if(!db)return;try{const out=[];db.transaction('s').objectStore('s').openCursor().onsuccess=e=>{const c=e.target.result;if(c){out.push(c.value);c.continue()}else{MY.list=out;syncOpts()}}}catch(_){}})}
function myAdd(files){const add=[...files].filter(f=>/^audio\//.test(f.type)||/\.(mp3|m4a|aac|ogg|wav|flac)$/i.test(f.name)).map(f=>({name:f.name.replace(/\.[^.]+$/,'').replace(/[<>&]/g,''),blob:f}));if(!add.length){toast('Esos archivos no son música','MI MÚSICA');return}
 MY.list.push(...add);syncOpts();toast(`${add.length} ${add.length>1?'canciones añadidas':'canción añadida'}. Ponla en el coche con la radio`,'MI MÚSICA');myDB(db=>{if(!db)return;try{const os=db.transaction('s','readwrite').objectStore('s');for(const s of add)os.add(s)}catch(_){}})}
function myClear(){if(MY.el){MY.el.pause();MY.el.removeAttribute('src')}MY.list=[];MY.cur=null;syncOpts();myDB(db=>{if(db)try{db.transaction('s','readwrite').objectStore('s').clear()}catch(_){}});toast('Se borró tu música','MI MÚSICA')}
function myNext(){if(!MY.list.length){MY.cur=null;return}let k;do{k=Math.random()*MY.list.length|0}while(MY.list.length>1&&MY.list[k]===MY.cur);MY.cur=MY.list[k];
 if(MY.el.src)URL.revokeObjectURL(MY.el.src);MY.el.src=URL.createObjectURL(MY.cur.blob);MY.el.play().catch(()=>{})}
function myTick(on){if(!on||!MY.list.length){if(MY.el&&!MY.el.paused)MY.el.pause();return}
 if(!MY.el){MY.el=new Audio();MY.el.onended=myNext;MY.el.onerror=()=>{if(MY.cur)setTimeout(myNext,300)};if(A.ctx)try{const s=A.ctx.createMediaElementSource(MY.el);MY.g=A.ctx.createGain();s.connect(MY.g);MY.g.connect(A.out)}catch(_){MY.g=null}}
 if(MY.g)MY.g.gain.value=OPT.mus*1.1;else MY.el.volume=clamp(OPT.vol*OPT.mus,0,1);
 if(!MY.cur)myNext();else if(MY.el.paused&&!MY.el.ended)MY.el.play().catch(()=>{})}
/* ---------------- LOCUTORES Y COMERCIALES (voz en español del propio aparato) ---------------- */
const DJ={
 0:['Radio Tecolote, noventa y uno punto dos. Son las tres doce. Como siempre.','Para los que no duermen: Radio Tecolote. Aquí nadie apaga la luz.','Sigue la neblina en Insurgentes. Maneje despacio, que la noche es larga.'],
 1:['¡Sonido Polilla, noventa y nueve punto nueve! La cumbia más rebajada de Ciudad Tecolote.','Saludos a todos los del mercado, a los del taller y a los que andan desvelados.','Bájale tantito, compadre… pero nomás tantito. ¡Sonido Polilla!'],
 2:['La Norteñita, ochenta y ocho punto cinco. Puro acordeón para la carretera.','Saludos hasta el Cruce del Pino y Villa Sal, raza. Aquí sigue La Norteñita.','Si va manejando, no se le olvide el cinturón. Y súbale a La Norteñita.'],
 3:['Bohemia, noventa y cinco punto tres. Boleros para los corazones que no duermen.','Una canción para alguien que espera a las tres de la mañana. Bohemia.','Cierre los ojos… bueno, si va manejando, mejor no. Bohemia, noventa y cinco tres.'],
 4:['¡Rola, ciento uno punto siete! Rock pesado para el Periférico.','Aquí no hay amanecer, pero hay guitarras. ¡Rola!','Súbanle al volumen. Si la policía pregunta, ustedes no nos oyeron.'],
 5:['Neón FM, ciento cuatro punto uno. Sintes de madrugada.','La ciudad brilla en neón y tú vas a toda velocidad. Neón FM.','Transmitiendo desde el piso cuarenta de una torre que no existe. Neón FM.'],
 7:['El Sol, noventa y siete punto uno. El pop romántico que no se apaga ni de madrugada.','Esta va dedicada a la incondicional que está escuchando. Usted sabe quién es. El Sol.','Hombreras, laca y corazones rotos. Bienvenidos a los ochenta, en El Sol, noventa y siete uno.','Si va con alguien especial, súbale. Si va solo, súbale más. El Sol.','Aquí en El Sol siempre es de día, aunque el reloj diga tres doce.'],
 6:['Desvelo FM, ciento seis punto nueve. Música para no dormir… o para intentarlo.','Prepárate un café. Desvelo FM sigue contigo.','Si estás estudiando a esta hora, ánimo. Si no, también. Desvelo FM.']};
const ADS=['¿Hambre a las tres doce? Tacos El Desvelado, en el Zócalo. Abiertos de día y de noche.','Pinta y Listo: ¿problemas con la ley? Pintura nueva en un minuto. Sin preguntas.','Taller de Marta: grúas, llantas y consejos que nadie le pidió.','Videoclub Rewind: rente dos películas y la tercera le sale igual de cara.','Pan dulce La Polilla: el mismo sabor de ayer. Exactamente el mismo.','Hospital General de Ciudad Tecolote: le cobramos con cariño.'];
const NUMW=['cero','uno','dos','tres','cuatro','cinco','seis','siete','ocho','nueve'];
let djVoice=null;function djPick(){try{if(!window.speechSynthesis)return null;const vs=speechSynthesis.getVoices().filter(v=>/^es/i.test(v.lang));djVoice=vs.find(v=>/MX/i.test(v.lang))||vs.find(v=>/US|419/i.test(v.lang))||vs[0]||null}catch(_){djVoice=null}return djVoice}
try{if(window.speechSynthesis)speechSynthesis.onvoiceschanged=djPick}catch(_){}
function djSay(txt,pitch=1,rate=1.05){if(!OPT.dj||!(djVoice||djPick()))return false;try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(txt);u.voice=djVoice;u.lang=djVoice.lang;u.pitch=pitch;u.rate=rate;u.volume=clamp(OPT.vol*1.1,0,1);A.duck=1;A.duckUntil=performance.now()+txt.length*95/rate+1500;u.onend=u.onerror=()=>{A.duck=0};speechSynthesis.speak(u);return true}catch(_){A.duck=0;return false}}
const CALLS=['Se compran colchones, tambores, refrigeradores, estufas, lavadoras, microondas, o algo de fierro viejo que vendan.','Ricos tamales oaxaqueños. Tamales calientitos.','Lleve sus elotes, sus esquites. Calientitos.','El gas. El gaaas.'];
function streetCall(){if(!OPT.dj||!(djVoice||djPick()))return;try{if(speechSynthesis.speaking)return;const u=new SpeechSynthesisUtterance(CALLS[Math.random()*CALLS.length|0]);u.voice=djVoice;u.lang=djVoice.lang;u.pitch=.85;u.rate=.92;u.volume=clamp(OPT.vol*.35,0,1);speechSynthesis.speak(u)}catch(_){}}
function djStop(){A.duck=0;try{if(window.speechSynthesis&&speechSynthesis.speaking)speechSynthesis.cancel()}catch(_){}}
/* entre canciones: a veces habla el locutor, a veces un comercial */
/* noticias de lo que hace el jugador (se cuentan una vez, en la siguiente pausa de la radio) */
const NEWS=[];function news(t){NEWS.push(t);if(NEWS.length>3)NEWS.shift()}
function djBreak(st){if(S.mode!=='play'||!P.car)return;if(NEWS.length&&Math.random()<.8){const n=NEWS.shift();setTimeout(()=>{if(A.st===st&&P.car)djSay('Noticias de Ciudad Tecolote. '+n,1,1.02)},2600);return}if(Math.random()>.55)return;const ad=Math.random()<.35;const L=ad?ADS:DJ[st];if(!L)return;const p=[1,1.05,.95,1.1,.9,1,1.08][st]||1;setTimeout(()=>{if(A.st===st&&P.car)djSay(L[Math.random()*L.length|0],ad?1.15:p,ad?1.12:1.02)},2600)}
function announce(st){if(st===R_MY){if(MY.cur)toast(`♪ <b>${MY.cur.name}</b>`,'MI MÚSICA');else toast('Añade tus canciones en <b>Opciones › MI MÚSICA</b>','MI MÚSICA')}
 else if(st<R_MY&&A.song)toast(`♪ <b>${A.song.t}</b> — ${A.song.a}`,RADIO[st].n);else toast(STATIONS[st],'Radio')}
function audioTick(dt){if(!A.ctx)return;const C=A.ctx,t=C.currentTime;const sm=(p,v,k=.3)=>p.setTargetAtTime(v,t,k);const play=S.mode==='play'&&!S.paused;
 const st=S.mode==='menu'?0:P.car&&play?S.station:-1;if(st!==A.st){A.st=st;const ob=A.bus;ob.gain.setTargetAtTime(0,t,.04);setTimeout(()=>{try{ob.disconnect()}catch(_){}},500);A.bus=C.createGain();A.bus.connect(A.musIn);A.next=t+.08;A.ci=0;A.song=null;A.annW=0;djStop();A.annD=A.annFast?0:1.8;A.annFast=0}
 sm(A.mus.gain,st>=0&&st<R_OFF&&st!==R_MY?.13*OPT.mus*(S.mode==='menu'?.7:1.4)*(A.duck?.35:1):0);if(A.duck&&(!(play&&P.car)||performance.now()>A.duckUntil))djStop();
 myTick(st===R_MY&&play);
 if(st>=0&&st<R_OFF&&st!==R_MY)while(A.next<t+.5){let d;
  if(st===R_NUM){const dg2=NUM[A.ci%NUM.length],cnt=dg2||1;for(let k=0;k<cnt;k++)tone(dg2?880:440,A.next+k*.28,dg2?.16:.8,.08,'sine',A.bus,.005,false);if(A.ci%NUM.length===NUM.length-1&&play&&P.car&&Math.random()<.5){const q=[0,0,0,0,0].map(()=>NUMW[Math.random()*10|0]).join('… ');setTimeout(()=>{if(A.st===R_NUM)djSay(q,.55,.7)},1200)}d=Math.max(1.4,cnt*.28+.9)+(A.ci%NUM.length===NUM.length-1?1.5:0)}
  else if(!A.song||A.sgT>=A.song.len){d=A.song?jingle(A.next,st):0;if(d)djBreak(st);A.song=newSong(st);A.sgT=0;A.ci=-1;if(d)A.annD=Math.max(A.annD-A.annW,.4),A.annW=0}
  else{d=GEN[RADIO[st].g](A.song,A.next,A.ci);A.sgT+=d}
  A.next+=d;A.ci++}
 /* anunciar estación y canción (una vez por canción) */
 if(play&&P.car&&st>=0){const w=st<R_MY?A.song:st===R_MY?(MY.cur||st):st;if(w!==A.annO){A.annW+=dt;if(A.annW>=A.annD){announce(st);A.annO=w;A.annW=0}}}
 const pl=placeAt(P.x,P.z,100),city=play&&pl&&pl.type!=='peak',rural=play&&!city;
 sm(A.city.g.gain,city?(P.car?.02:.045):0);sm(A.wind.g.gain,rural?(P.car?.03:.06):0);sm(A.stat.g.gain,play&&P.car&&st===R_NUM?.025:0);
 const V=P.car,sp=V?Math.abs(vFwdSpeed(V)):0;const E=ENGS[V?CARS[V.type].cat:'mid']||ENGS.mid,gs=E[4];sm(A.engG.gain,play&&V&&!V.burnt?(.05+Math.min(.06,sp*.0015)+(P.thr>0?.02:0))*E[3]:0,.08);A.eng.frequency.setTargetAtTime(E[0]+sp*E[1]+(P.thr>0?10:0)-(Math.floor(sp/gs)*gs*E[1]*.55),t,.08);A.engF.frequency.setTargetAtTime(E[2]+sp*8,t,.1);
 sm(A.road.g.gain,play&&V?Math.min(.08,sp*.002):0);
 let td=99,tv=0;if(play)for(const W of VEH){if(W===V||!W.driver)continue;const d=Math.sqrt(dist2(W.x,W.z,P.x,P.z));if(d<td){td=d;tv=W.ai?W.ai.v:vSpeed(W)}}sm(A.trG.gain,.04*clamp(1-td/35,0,1));A.tro.frequency.setTargetAtTime(32+tv*3,t,.2);
 let sd=999;if(play)for(const W of VEH)if(W.siren&&W!==V){sd=Math.min(sd,Math.sqrt(dist2(W.x,W.z,P.x,P.z)))}if(V&&V.siren)sd=6;sm(A.sirG.gain,play?.035*clamp(1-sd/160,0,1):0,.1);A.sir.frequency.setTargetAtTime(Math.floor(clk*1.6)%2?960:720,t,.05);
 sm(A.heliG.gain,play&&HELI.on?.05*clamp(1-Math.sqrt(dist2(HELI.x,HELI.z,P.x,P.z))/200,0,1):0);A.heli.frequency.setTargetAtTime(22+Math.sin(clk*40)*3,t,.02);
 A.birdT=(A.birdT||0)-dt;if(S.dawnK>1.3&&A.birdT<0&&!(P.car&&vSpeed(P.car)>8)){A.birdT=.8+Math.random()*2.6;const f=2400+Math.random()*1800,n=2+Math.random()*3|0;for(let k=0;k<n;k++)tone(f*(1-k*.07),t+k*.11,.07,.009,'sine',A.out,.004,false)}
 A.crickT-=dt;if(rural&&A.crickT<0&&S.dawnK<1){A.crickT=.25+Math.random()*.6;const fq=4200+Math.random()*700;for(let k=0;k<3;k++)tone(fq,t+k*.06,.05,.014,'sine',A.out,.005,false)}
 A.dogT-=dt;if(city&&A.dogT<0){A.dogT=10+Math.random()*25;if(!P.car)for(let k=0;k<2+Math.random()*2;k++)nzAt(A.out,t+k*.32,.12,700,.04,'bandpass',3)}
 /* sonidos de la calle: silbato del camotero y pregones a lo lejos (solo a pie, en la ciudad) */
 A.streetT=(A.streetT??70)-dt;if(city&&!P.car&&!P.dead&&!SAY.q.length&&A.streetT<0){A.streetT=80+Math.random()*90;
  if(Math.random()<.45){const o=C.createOscillator(),g=C.createGain(),lf=C.createOscillator(),lg=C.createGain();o.type='sine';o.frequency.value=1480;lf.frequency.value=6;lg.gain.value=22;lf.connect(lg);lg.connect(o.frequency);
   g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.022,t+.4);g.gain.setValueAtTime(.022,t+2.6);g.gain.linearRampToValueAtTime(0,t+3.2);o.connect(g);g.connect(A.out);o.start(t);lf.start(t);o.stop(t+3.3);lf.stop(t+3.3);nzAt(A.out,t,3.2,1500,.012,'bandpass',4)}
  else streetCall()}}
function sfx(n,v=1){if(!A.ctx)return;const C=A.ctx,t=C.currentTime,o=A.out;const nz=(dur,fr,vol,type='lowpass')=>nzAt(o,t,dur,fr,vol*v,type);
 const sw=(type,f0,f1,dur,vol,tt=t)=>{const os=C.createOscillator(),g=C.createGain();os.type=type;os.frequency.setValueAtTime(f0,tt);os.frequency.exponentialRampToValueAtTime(f1,tt+dur);g.gain.setValueAtTime(vol*v,tt);g.gain.exponentialRampToValueAtTime(.0001,tt+dur);os.connect(g);g.connect(o);os.start(tt);os.stop(tt+dur+.05)};
 switch(n){
 case'pistol':nz(.14,1900,.55);sw('square',220,50,.09,.18);break;
 case'smg':nz(.07,2600,.38);sw('square',260,90,.05,.1);break;
 case'shotgun':nz(.38,1000,.8);sw('sine',120,40,.25,.4);break;
 case'rifle':nz(.18,2200,.6);sw('sawtooth',300,60,.12,.15);break;
 case'boom':nz(1.4,320,1.1);sw('sine',90,28,1,.7);break;
 case'crash':nz(.32,700,.55);sw('square',140,50,.15,.12);break;
 case'punch':nz(.08,500,.45);break;case'swing':nz(.12,1400,.12,'bandpass');break;
 case'hit':nz(.05,3200,.18,'highpass');break;
 case'scream':sw('sawtooth',900+Math.random()*300,420,.55,.05);break;
 case'cash':tone(mf(88),t,.15,.07*v,'square',o,.002,false);tone(mf(95),t+.07,.25,.07*v,'square',o,.002,false);break;
 case'siren1':sw('square',600,980,.25,.05);sw('square',600,980,.25,.05,t+.3);break;
 case'click':nz(.05,3000,.1,'highpass');break;
 case'pick':tone(500,t,.08,.06*v,'triangle',o,.005,false);tone(900,t+.06,.1,.05*v,'triangle',o,.005,false);break;
 case'chime':tone(mf(84),t,1,.07*v,'sine',o,.005,false);tone(mf(80),t+.25,1.2,.07*v,'sine',o,.005,false);break;
 case'win':[72,76,79,84].forEach((m,i)=>tone(mf(m),t+i*.12,.6,.07*v,'square',o,.005,false));break;
 case'fail':[60,56,52].forEach((m,i)=>tone(mf(m),t+i*.22,.5,.07*v,'square',o,.005,false));break;
 case'door':nz(.25,300,.25);tone(90,t,.2,.1*v,'sine',o,.005,false);break;
 case'start':{const os=C.createOscillator(),g=C.createGain();os.type='sawtooth';os.frequency.setValueAtTime(25,t);os.frequency.linearRampToValueAtTime(70,t+.6);os.frequency.linearRampToValueAtTime(42,t+1);g.gain.setValueAtTime(.08*v,t);g.gain.linearRampToValueAtTime(.0001,t+1.1);const fl=C.createBiquadFilter();fl.frequency.value=300;os.connect(fl);fl.connect(g);g.connect(o);os.start(t);os.stop(t+1.2)}break;
 case'horn':[392,494].forEach(f=>{const os=C.createOscillator(),g=C.createGain(),fl=C.createBiquadFilter();os.type='sawtooth';os.frequency.value=f;fl.frequency.value=1400;g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(.07*v,t+.02);g.gain.setValueAtTime(.07*v,t+.38);g.gain.linearRampToValueAtTime(.0001,t+.45);os.connect(fl);fl.connect(g);g.connect(o);os.start(t);os.stop(t+.5)});break;
 case'step':nz(.06,600,.06);break;
 case'spray':nz(1.2,4000,.12,'highpass');break;
 case'tape':[72,76,79,84].forEach((m,i)=>tone(mf(m),t+i*.07,.35,.05*v,'triangle',o,.005,false));break;
 case'static':nz(1.4,2600,.12,'bandpass');break;
 case'ring':for(let k=0;k<2;k++){const t0=t+k*.5;[440,480].forEach(f=>tone(f,t0,.4,.025*v,'square',o,.02,false))}break;
 case'blip':tone(880,t,.06,.03*v,'square',o,.002,false);break}}

/* ---------------- INTERFAZ ---------------- */
const UI={toast:$('#toast'),obj:$('#obj'),zone:$('#zone'),big:$('#big'),sub:$('#sub'),subW:$('#subW'),subT:$('#subT'),money:$('#money'),stars:$('#stars'),wepN:$('#wepN'),wepA:$('#wepA'),hp:$('#hp i'),ar:$('#ar i'),arB:$('#ar'),spd:$('#spd'),spdV:$('#spdV'),vehN:$('#vehN'),cross:$('#cross'),prompt:$('#prompt'),flash:$('#flash'),fade:$('#fade')};
const clockEl=document.createElement('div');clockEl.id='clock';clockEl.style.cssText='font-family:"Press Start 2P",monospace;font-size:11px;color:#c8d2ff;text-shadow:2px 2px 0 #03051a';$('#tr').insertBefore(clockEl,$('#stars'));
let toastT=0;function toast(h,lab){UI.toast.innerHTML=(lab?`<b>${lab}:</b> `:'')+h;UI.toast.style.opacity=1;clearTimeout(toastT);toastT=setTimeout(()=>UI.toast.style.opacity=0,3200)}
let bigT=0;function big(h,red,dur=2.6){UI.big.innerHTML=h;UI.big.classList.toggle('red',!!red);UI.big.style.opacity=1;clearTimeout(bigT);bigT=setTimeout(()=>UI.big.style.opacity=0,dur*1000)}
function setObj(h){if(h){UI.obj.innerHTML=h;UI.obj.hidden=false}else UI.obj.hidden=true}
let zoneT=0;function showCar(C){UI.zone.innerHTML=`<small style="display:block;font-size:.7em;color:#fff;margin-bottom:.35em">${C.b}</small>${C.m}`;UI.zone.style.opacity=1;clearTimeout(zoneT);zoneT=setTimeout(()=>{UI.zone.style.opacity=0},3200)}
function showZone(n){UI.zone.textContent=n;UI.zone.style.opacity=1;clearTimeout(zoneT);zoneT=setTimeout(()=>UI.zone.style.opacity=0,2600)}
/* subtítulos: no pausan el juego (como una llamada) */
const SAY={q:[],t:0,done:null};
function say(lines,done){SAY.q=lines.slice();SAY.done=done||null;nextLine()}
function nextLine(){const l=SAY.q.shift();if(!l){UI.sub.hidden=true;const d=SAY.done;SAY.done=null;if(d)d();return}const k=l.indexOf(': ');const w=k>0&&k<24?l.slice(0,k):'';UI.subW.textContent=w;UI.subT.textContent=w?l.slice(k+2):l;UI.sub.hidden=false;SAY.t=Math.max(2.4,l.length*.06);sfx('blip',.6)}
function sayTick(dt){if(UI.sub.hidden)return;SAY.t-=dt;if(SAY.t<=0)nextLine()}
UI.sub.addEventListener('pointerdown',e=>{e.stopPropagation();nextLine()});
let fadeBusy=false;function fadeTo(fn){if(fadeBusy)return;fadeBusy=true;UI.fade.style.opacity=1;setTimeout(()=>{fn();setTimeout(()=>{UI.fade.style.opacity=0;fadeBusy=false},250)},480)}

/* ---------------- ENTRADA ---------------- */
const K={},J={x:0,y:0},GP={x:0,y:0,lx:0,ly:0,acc:0,brk:0,fire:false,aim:false,run:false,hb:false,on:false,t:-99,prev:[]};
let locked=false,mouseFire=false,mouseAim=false,touchFire=false,touchHB=false,runToggle=false,hornHold=false;
const padOn=()=>performance.now()-GP.t<8000;
function look(dx,dy){const k=.0024*OPT.sens;if(P.car){S.carLook=clamp(S.carLook-dx*k,-PI,PI);S.carPitch=clamp((S.carPitch||0)-dy*k*(OPT.invY?-1:1),-.5,.4);S.lookT=1.6}else{P.camYaw-=dx*k;P.camPitch=clamp(P.camPitch-dy*k*(OPT.invY?-1:1),-1.25,.75)}}
function lockPointer(){if(isTouch||S.mode!=='play'||S.ui||S.paused)return;try{const r=canvas.requestPointerLock();if(r&&r.catch)r.catch(()=>{})}catch(_){}}
document.addEventListener('pointerlockchange',()=>{const was=locked;locked=document.pointerLockElement===canvas;if(was&&!locked&&S.mode==='play'&&!S.ui&&!S.paused&&!isTouch)setPause(true)});
canvas.addEventListener('mousedown',e=>{if(S.mode!=='play'||isTouch||S.ui||S.paused)return;if(!locked){lockPointer();return}if(e.button===0)mouseFire=true;if(e.button===2)mouseAim=true});
addEventListener('mouseup',e=>{if(e.button===0)mouseFire=false;if(e.button===2)mouseAim=false});
addEventListener('contextmenu',e=>e.preventDefault());
addEventListener('mousemove',e=>{if(S.mode!=='play'||isTouch||S.paused||S.ui||!locked)return;look(e.movementX,e.movementY)});
addEventListener('wheel',e=>{if(S.mode==='play'&&!S.ui&&!S.paused&&!P.car)cycleWeapon(e.deltaY>0?1:-1)},{passive:true});
addEventListener('keydown',e=>{if(['Space','ArrowUp','ArrowDown','Tab'].includes(e.code))e.preventDefault();if(e.repeat)return;K[e.code]=true;onKey(e.code)});
addEventListener('keyup',e=>{K[e.code]=false;if(e.code==='KeyH')hornHold=false});
addEventListener('blur',()=>{for(const k in K)K[k]=false;mouseFire=mouseAim=false});
function onKey(c){
 if(S.ui==='map'){if(c==='KeyM'||c==='Escape')closeMap();return}
 if(S.ui==='list'){if(c==='Escape'||c==='KeyE')closeList();return}
 if(S.ui==='opts'){if(c==='Escape')closeOpts();return}
 if(c==='Escape'||c==='KeyP'){if(S.mode==='play')setPause(!S.paused);return}
 if(S.mode!=='play'||S.paused)return;
 if(c==='KeyF')enterExit();else if(c==='KeyE'){if(!interact())enterExit()}
 else if(c==='KeyQ')cycleWeapon(1);else if(c==='Digit1')selWeapon(0);else if(c>='Digit2'&&c<='Digit5')selWeapon(+c[5]-1);
 else if(c==='KeyT')openPhone();else if(c==='KeyR')radio();else if(c==='KeyH'){hornHold=true;horn()}else if(c==='KeyM')openMap();else if(c==='KeyC')camToggle();
 else if(c==='Enter'&&!UI.sub.hidden)nextLine()}
/* táctil: joystick a la izquierda, arrastrar a la derecha para mirar */
const joyEl=$('#joy'),knob=$('#knob');let joyId=null,joyO=[0,0],lookId=null,lookP=[0,0];
function joyHome(){joyEl.style.left='';joyEl.style.top='';joyEl.style.bottom=''}
$('#touch').addEventListener('touchstart',e=>{if(S.mode!=='play'||S.paused||S.ui)return;for(const t of e.changedTouches){if(t.target.classList.contains('tb'))continue;
 if(t.clientX<innerWidth*.42&&joyId===null){joyId=t.identifier;joyO=[t.clientX,t.clientY];joyEl.style.left=(t.clientX-70)+'px';joyEl.style.top=(t.clientY-70)+'px';joyEl.style.bottom='auto';J.x=J.y=0;knob.style.transform=''}
 else if(lookId===null){lookId=t.identifier;lookP=[t.clientX,t.clientY]}}e.preventDefault()},{passive:false});
$('#touch').addEventListener('touchmove',e=>{for(const t of e.changedTouches){if(t.identifier===joyId){let dx=t.clientX-joyO[0],dy=t.clientY-joyO[1];const l=Math.hypot(dx,dy),m=52;if(l>m){dx*=m/l;dy*=m/l}J.x=dx/m;J.y=dy/m;knob.style.transform=`translate(${dx}px,${dy}px)`}
 else if(t.identifier===lookId){look((t.clientX-lookP[0])*2.1,(t.clientY-lookP[1])*2.1);lookP=[t.clientX,t.clientY]}}e.preventDefault()},{passive:false});
const tEnd=e=>{for(const t of e.changedTouches){if(t.identifier===joyId){joyId=null;J.x=J.y=0;knob.style.transform='';joyHome()}if(t.identifier===lookId)lookId=null}};
$('#touch').addEventListener('touchend',tEnd);$('#touch').addEventListener('touchcancel',tEnd);
function tbtn(id,down,up){const b=$(id);b.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();b.classList.add('on');down&&down()});const u=e=>{b.classList.remove('on');up&&up()};b.addEventListener('pointerup',u);b.addEventListener('pointercancel',u);b.addEventListener('pointerleave',u)}
tbtn('#tFire',()=>touchFire=true,()=>touchFire=false);
tbtn('#tJump',()=>{if(P.car)touchHB=true;else P.wantJump=true},()=>touchHB=false);
tbtn('#tCar',()=>{if(!interact())enterExit()});tbtn('#tRun',()=>{runToggle=!runToggle;$('#tRun').style.background=runToggle?'#ffd54a':''});
tbtn('#tWep',()=>cycleWeapon(1));tbtn('#tHorn',()=>{hornHold=true;horn()},()=>hornHold=false);tbtn('#tRadio',()=>radio());tbtn('#tDown',()=>{AIRB.dn=true},()=>{AIRB.dn=false});tbtn('#tNitro',()=>{NITRO.btn=true},()=>{NITRO.btn=false});tbtn('#tLook',()=>camToggle());
function touchBtns(){if(!isTouch)return;$('#tRun').hidden=$('#tWep').hidden=!!P.car;$('#tHorn').hidden=$('#tRadio').hidden=!P.car;$('#tJump').textContent=P.car?(isAir(P.car)?'SUBIR':'FRENO'):'SALTA';$('#tCar').textContent=P.car?'BAJAR':'COCHE';$('#tFire').hidden=!!P.car}
/* mando */
function pollPad(){const ps=navigator.getGamepads?navigator.getGamepads():[];let g=null;for(const p of ps)if(p&&p.connected){g=p;break}if(!g){GP.x=GP.y=GP.lx=GP.ly=GP.acc=GP.brk=0;GP.fire=GP.aim=GP.run=GP.hb=false;return}
 const dz=v=>Math.abs(v)<.18?0:(v-Math.sign(v)*.18)/.82;const b=i=>g.buttons[i]&&(g.buttons[i].pressed||g.buttons[i].value>.4);const bv=i=>g.buttons[i]?g.buttons[i].value:0;
 GP.x=dz(g.axes[0]||0);GP.y=dz(g.axes[1]||0);GP.lx=dz(g.axes[2]||0);GP.ly=dz(g.axes[3]||0);GP.acc=bv(7);GP.brk=bv(6);GP.fire=b(7);GP.aim=b(6);GP.run=b(2);GP.hb=b(0);
 const any=Math.abs(GP.x)+Math.abs(GP.y)+Math.abs(GP.lx)+Math.abs(GP.ly)>0||g.buttons.some(x=>x.pressed);if(any)GP.t=performance.now();
 const now=g.buttons.map(x=>x.pressed),pr=i=>now[i]&&!GP.prev[i];
 if(S.ui==='list'){if(pr(1))closeList();else if(pr(12)||pr(13))listNav(pr(12)?-1:1);else if(pr(0))listPick()}
 else if(S.ui==='map'){if(pr(1)||pr(8))closeMap()}
 else if(S.ui==='opts'){if(pr(1))closeOpts()}
 else if(S.mode==='play'){if(pr(9))setPause(!S.paused);else if(!S.paused){if(pr(3)){if(!interact())enterExit()}if(pr(0)&&!P.car)P.wantJump=true;if(pr(5))cycleWeapon(1);if(pr(4))cycleWeapon(-1);if(pr(15))radio();if(pr(10)){hornHold=true;horn()}if(!now[10])hornHold=false;if(pr(11))camToggle();if(pr(8))openMap();if(pr(14)&&!UI.sub.hidden)nextLine()}else{if(pr(1)||pr(0))setPause(false)}}
 else if(S.mode==='menu'&&pr(0)&&!$('#menu').hidden){($('#cont').hidden?$('#play'):$('#cont')).click()}
 else if(S.mode==='end'&&pr(0))$('#endGo').click();
 GP.prev=now;if(S.mode==='play'&&!S.paused&&!S.ui&&(GP.lx||GP.ly))look(GP.lx*14,GP.ly*10)}

/* ---------------- JUGADOR ---------------- */
function cycleWeapon(d){if(P.car)return;let k=P.wep;for(let n=0;n<WEAPONS.length;n++){k=(k+d+WEAPONS.length)%WEAPONS.length;const w=WEAPONS[k];if(w.melee||(P.ammo[w.id]||0)>0)break}if(k!==P.wep){P.wep=k;sfx('click')}}
function selWeapon(k){const w=WEAPONS[k];if(w&&(w.melee||(P.ammo[w.id]||0)>0)){P.wep=k;sfx('click')}}
function radio(){if(!P.car)return;S.station=(S.station+1)%STATIONS.length;if(S.station===R_MY&&!MY.list.length)S.station++;sfx('static',.5);A.annFast=1;if(S.station===R_MY)myTick(true);if(!A.ctx)toast(STATIONS[S.station],'Radio')}
let hornT=0;function horn(){if(!P.car||hornT>0)return;hornT=.5;sfx('horn');if(P.car.type==='patrulla'){P.car.siren=!P.car.siren;toast(P.car.siren?'Sirena encendida':'Sirena apagada')}for(const p of PEDS)if(!p.dead&&p.kind==='civ'&&!p.mission&&dist2(p.x,p.z,P.car.x,P.car.z)<100&&Math.random()<.5){p.state='flee';p.fx=P.car.x;p.fz=P.car.z;p.t=3}}
function camToggle(){if(P.car){S.carCam=(S.carCam+1)%2}else{S.camMode=(S.camMode+1)%2}sfx('click')}
function enterExit(){if(P.dead||S.mode!=='play')return;if(P.car){exitCar();return}
 let best=null,bd=4.2*4.2;for(const V of VEH){if(V.burnt||V.locked)continue;const cs=circles(V);for(const c of cs){const d=dist2(c[0],c[1],P.x,P.z);if(d<bd){bd=d;best=V}}
  /* aviones y helicópteros: basta estar cerca de cualquier parte */const CA=CARS[V.type];if(CA.air&&!best){const R=Math.min(CA.l*.5,14)+2.5;if(dist2(V.x,V.z,P.x,P.z)<R*R)best=V}}
 if(!best)return;const V=best;const C=CARS[V.type];
 if(V.driver&&V.driver!=='player'){const cop=V.type==='patrulla'||V.driver==='cop';const rx=Math.cos(V.yaw),rz=-Math.sin(V.yaw);const ex=V.x-rx*(C.w/2+.8),ez=V.z-rz*(C.w/2+.8);
  const p=newPed(cop?COPT:(V.ped||CIV[Math.random()*CIV.length|0]),ex,ez,{kind:cop?'cop':V.driver==='gang'?'gang':'civ',state:cop||V.driver==='gang'?'fight':'flee',wep:cop?'pistol':V.driver==='gang'?'pistol':null});p.fx=P.x;p.fz=P.z;p.t=8;if(!cop&&Math.random()<.5)sfx('scream',.6);
  crime(cop?2:1,V.x,V.z,true);toast('¡Coche robado!')}else if(V.type==='patrulla')crime(1,V.x,V.z,true);else if(V.parked&&!V.mine&&Math.random()<.15){crime(.6,V.x,V.z,true)}
 V.ai=null;V.driver='player';V.parked=false;V.copChase=false;V.lights=true;V.horn=0;if(V.type!=='patrulla')V.siren=false;if(!V.everMine){V.everMine=true;S.stats.stolen++}
 P.car=V;S.ccYaw=V.yaw;S.carLook=0;setPlayerCarModel(V.type,V.col);sfx('door');setTimeout(()=>sfx('start',.8),260);touchBtns();
 if(!S.tipCar){S.tipCar=1;toast(isTouch?'Joystick: arriba acelera, abajo frena · FRENO derrapa':'W/S acelerar y frenar · A/D girar · Espacio freno de mano · R radio · C cámara','Coche')}showCar(CARS[V.type]);if(isAir(V)){V.fly=V.y-groundY(V.x,V.z)>1;V.spd=0;toast(AIRHELP(),CARS[V.type].air==='heli'?'Helicóptero':'Avión')}
 missionEvent('enter',V)}
function exitCar(force){const V=P.car;if(!V)return;if(!force&&isAir(V)&&V.fly&&V.y-groundY(V.x,V.z)>3){toast('Aterriza primero','Avión');return}const sp=vSpeed(V);const C=CARS[V.type];const rx=Math.cos(V.yaw),rz=-Math.sin(V.yaw);
 const tries=[[-1,0],[1,0],[0,1],[0,-1]];let pos=null;for(const[s,f]of tries){const x=V.x+rx*s*(C.w/2+.7)+(-Math.sin(V.yaw))*f*(C.l/2+.8),z=V.z+rz*s*(C.w/2+.7)+(-Math.cos(V.yaw))*f*(C.l/2+.8);let ok=true;for(const q of solidsNear(x,z))if(q[4]>groundY(x,z)+.5&&x>q[0]-.3&&x<q[1]+.3&&z>q[2]-.3&&z<q[3]+.3){ok=false;break}if(ok){pos=[x,z];break}}
 if(!pos)pos=[V.x,V.z];P.x=pos[0];P.z=pos[1];P.y=groundY(P.x,P.z);P.vy=0;P.yaw=Math.atan2(-Math.sin(V.yaw),-Math.cos(V.yaw));P.camYaw=V.yaw;P.camPitch=-.12;
 V.driver=null;V.brake=false;V.lights=false;if(sp>8&&!force){hurtPlayer(Math.min(40,sp*.8));P.vy=2;toast('¡Te tiraste del coche!')}
 P.car=null;PCAR.g.visible=false;sfx('door');touchBtns();missionEvent('exit',V)}
/* interacción con tiendas y puntos */
let curInt=null;
function interact(){if(!curInt||P.dead)return false;curInt.fn();return true}
function updateFoot(dt){let mx=(K.KeyD||K.ArrowRight?1:0)-(K.KeyA||K.ArrowLeft?1:0)+J.x+GP.x,mz=(K.KeyW||K.ArrowUp?1:0)-(K.KeyS||K.ArrowDown?1:0)-J.y-GP.y;const ml0=Math.hypot(mx,mz);if(ml0>1){mx/=ml0;mz/=ml0}const ml=Math.min(1,ml0);
 if(P.dead){mx=mz=0}
 const W=WEAPONS[P.wep];const aiming=!W.melee&&(mouseAim||GP.aim||touchFire||mouseFire||GP.fire||P.shootT>0);
 const run=((K.ShiftLeft||K.ShiftRight||GP.run||runToggle)||(isTouch&&ml>.95))&&!aiming;const sp=(aiming?2.6:run?6.4:3.3)*ml;
 const fx=-Math.sin(P.camYaw),fz=-Math.cos(P.camYaw),rx=Math.cos(P.camYaw),rz=-Math.sin(P.camYaw);let vx=0,vz=0;if(ml>.05){const nx=(fx*mz+rx*mx)/ml,nz=(fz*mz+rz*mx)/ml;vx=nx*sp;vz=nz*sp}
 if(aiming||S.camMode===1)P.yaw+=angDiff(Math.atan2(fx,fz),P.yaw)*Math.min(1,dt*18);else if(ml>.05)P.yaw+=angDiff(Math.atan2(vx,vz),P.yaw)*Math.min(1,dt*10);
 P.x+=vx*dt;P.z+=vz*dt;
 /* colisión con edificios; escalones bajos se suben */let gnd=groundY(P.x,P.z);
 for(const s of solidsNear(P.x,P.z)){if(s[4]<=P.y+.55){if(P.x>s[0]&&P.x<s[1]&&P.z>s[2]&&P.z<s[3])gnd=Math.max(gnd,s[4]);continue}const qx=clamp(P.x,s[0],s[1]),qz=clamp(P.z,s[2],s[3]);let dx=P.x-qx,dz=P.z-qz;const d2=dx*dx+dz*dz;if(d2>=.1225)continue;if(d2<1e-6){const L=[P.x-s[0],s[1]-P.x,P.z-s[2],s[3]-P.z],m=Math.min(...L),k=L.indexOf(m);P.x+=[-1,1,0,0][k]*(m+.36);P.z+=[0,0,-1,1][k]*(m+.36);continue}const d=Math.sqrt(d2);P.x=qx+dx/d*.35;P.z=qz+dz/d*.35}
 for(const V of VEH){for(const c of circles(V)){const dx=P.x-c[0],dz=P.z-c[1],d=Math.hypot(dx,dz),r=c[2]+.3;if(d<r&&d>1e-4){if(P.y>V.y+CARS[V.type].h-.3){gnd=Math.max(gnd,V.y+CARS[V.type].h);continue}P.x=c[0]+dx/d*r;P.z=c[1]+dz/d*r}}}
 if(P.wantJump&&P.ground&&!P.dead){P.vy=6.2;P.ground=false;sfx('step')}P.wantJump=false;if((K.Space||GP.hb)&&P.ground&&!P.dead&&!P.jHeld){P.vy=6.2;P.ground=false}P.jHeld=!!(K.Space||GP.hb);
 P.vy-=20*dt;P.y+=P.vy*dt;if(P.y<=gnd){if(P.vy<-13)hurtPlayer((-P.vy-13)*6);P.y=gnd;P.vy=0;P.ground=true}else if(P.y>gnd+.3)P.ground=false;
 if(isOcean(P.x,P.z)&&P.y<.2){P.y=Math.max(P.y,-1.2);hurtPlayer(14*dt);if(Math.random()<dt*2)toast('¡El agua está helada! Sal de ahí')}
 const moving=sp>.3;P.amp=lerp(P.amp,moving?Math.min(.95,sp*.17):0,.2);P.ph+=dt*(run?11:6.6)*(moving?1:0);P.stepT=(P.stepT||0)-dt*sp;if(moving&&P.ground&&P.stepT<0){P.stepT=2.4;sfx('step',.7)}
 P.aim=lerp(P.aim,aiming?1:0,.3);P.run=run;
 const fire=(mouseFire||touchFire||GP.fire)&&!P.dead;if(fire)playerShoot();P.shootT=Math.max(0,P.shootT-dt);P.punchT=Math.max(0,(P.punchT||0)-dt)}
/* curva suave del joystick: los toques pequeños giran poco */
const crv=x=>Math.abs(x)<.06?0:Math.sign(x)*Math.pow(Math.abs(x),1.6);
function updateDrive(dt){const V=P.car;if(isAir(V)){flyDrive(V,dt);return}let th=(K.KeyW||K.ArrowUp?1:0)-(K.KeyS||K.ArrowDown?1:0)-J.y+GP.acc-GP.brk,st=(K.KeyD||K.ArrowRight?1:0)-(K.KeyA||K.ArrowLeft?1:0)+crv(J.x)+crv(GP.x);
 if(isTouch&&Math.abs(J.y)<.25&&Math.abs(J.x)>.2)th=Math.max(th,.55);/* en móvil girar sin empujar acelera suave */
 th=clamp(th,-1,1);st=clamp(st,-1,1);if(P.dead){th=0;st=0}const hb=!!K.Space||touchHB||GP.hb;P.thr=th;
 drivePhys(V,th,st,hb,dt);const hit=vehCollide(V,dt);
 /* volcado o atascado en el agua */
 if(V.sunk){toast('El coche se hunde');exitCar(true);P.y=-.6}
 S.stats.km+=vSpeed(V)*dt/1000;
 if(V.fire>0&&V.fire<4&&Math.random()<dt)toast('¡El coche está ardiendo! Bájate','Cuidado');
}
/* atropellos y empujones para todos los coches en movimiento */
function vehVsPeds(){for(const V of VEH){const s=V===P.car?vSpeed(V):V.ai?V.ai.v:vSpeed(V);if(s<3)continue;const cs=circles(V);for(const p of PEDS){if(p.dead)continue;for(const c of cs){const dx=p.x-c[0],dz=p.z-c[1];if(dx*dx+dz*dz<(c[2]+.35)*(c[2]+.35)){if(s>6){if(V===P.car){killPed(p,'car',V.x,V.z);S.stats.kills++;shake(.15);sfx('punch')}else if(V.driver!=='ai'||Math.random()<.02)killPed(p,'car',V.x,V.z);else{p.state='flee';p.fx=V.x;p.fz=V.z;p.t=4;const d=Math.hypot(dx,dz)||1;p.x+=dx/d*.6;p.z+=dz/d*.6}}else{const d=Math.hypot(dx,dz)||1;p.x=c[0]+dx/d*(c[2]+.36);p.z=c[1]+dz/d*(c[2]+.36)}break}}}
  if(!P.car&&!P.dead&&V!==P.car){for(const c of cs){const dx=P.x-c[0],dz=P.z-c[1];if(dx*dx+dz*dz<(c[2]+.35)*(c[2]+.35)&&P.y<V.y+1){hurtPlayer(s*2.2);const d=Math.hypot(dx,dz)||1;P.x+=dx/d*1.4;P.z+=dz/d*1.4;P.vy=3;shake(.3);sfx('punch');if(V.ai)V.ai.v*=.3;break}}}}}
function wasted(){if(P.dead)return;P.dead=true;S.deadT=0;S.deadKind='wasted';big('FUERA DE COMBATE',true,3.5);sfx('fail');if(P.car)exitCar(true);missionFail('Te dejaron fuera de combate.')}
function busted(){if(P.dead)return;P.dead=true;S.deadT=0;S.deadKind='busted';big('DETENIDO',true,3.5);sfx('fail');if(P.car)exitCar(true);missionFail('Te detuvieron.')}
function respawn(){const busted=S.deadKind==='busted';const sp=busted?[1050,892.5]:[-850,692.5];
 fadeTo(()=>{const lost=Math.min(P.money,busted?250:100);P.money-=lost;if(busted){P.ammo={fist:1};P.wep=0}P.hp=100;P.ar=busted?0:P.ar;P.dead=false;setWanted(0);teleport(sp[0],sp[1],0);
  toast(busted?`Fianza: <b>-$${lost}</b> y te quitaron las armas`:`Cuenta del hospital: <b>-$${lost}</b>`)})}
function teleport(x,z,yaw){if(P.car){P.car.x=x;P.car.z=z;P.car.vx=P.car.vz=0}P.x=x;P.z=z;P.y=groundY(x,z);P.vy=0;if(yaw!==undefined){P.camYaw=yaw;P.yaw=yaw+PI}
 for(let k=VEH.length-1;k>=0;k--){const V=VEH[k];if(V!==P.car&&!V.mission)VEH.splice(k,1)}for(let k=PEDS.length-1;k>=0;k--)if(!PEDS[k].mission)PEDS.splice(k,1);
 rebaseIfNeeded(x,z);streamWorld(x,z,0,true)}

/* ---------------- CÁMARA ---------------- */
const _dir=new THREE.Vector3();
function camRay(tx,ty,tz,cx,cy,cz){const dx=cx-tx,dy=cy-ty,dz=cz-tz,L=Math.hypot(dx,dy,dz);if(L<1e-3)return 1;let best=L;for(const s of solidsNear(tx,tz)){const t=rayAABB(tx,ty,tz,dx/L,dy/L,dz/L,s,best);if(t>=0&&t<best)best=t}return Math.max(.25,best-.3)/L}
function updateCamera(dt){let cx,cy,cz,yaw,pitch;const sk=S.shake;S.shake=Math.max(0,S.shake-dt*1.8);
 if(P.car){const V=P.car,C=CARS[V.type];S.lookT-=dt;if(S.lookT<0){S.carLook*=Math.exp(-dt*3);S.carPitch=(S.carPitch||0)*Math.exp(-dt*3)}
  const vf=vFwdSpeed(V);let base=V.yaw;if(vf<-4)base+=PI;S.ccYaw+=angDiff(base,S.ccYaw)*(1-Math.exp(-dt*(S.lookT>0?12:3.2)));yaw=S.ccYaw+S.carLook;
  const far=S.carCam===1;const dist=(C.l*.75+(far?6.5:3.6))+Math.min(2,vSpeed(V)*.04),hh=C.h+(far?2.6:1.2);pitch=-.16+(S.carPitch||0)-(far?.1:0);
  const tx=V.x,ty=V.y+C.h*.8,tz=V.z;const bx=Math.sin(yaw)*dist,bz=Math.cos(yaw)*dist;cx=tx+bx;cz=tz+bz;cy=V.y+hh+(-pitch-.16)*dist*.6;
  const k=camRay(tx,ty,tz,cx,cy,cz);cx=tx+(cx-tx)*k;cy=ty+(cy-ty)*k;cz=tz+(cz-tz)*k;S.camDist=0;
  camera.fov=lerp(camera.fov,baseFov+Math.min(14,vSpeed(V)*.22),.08)}
 else{yaw=P.camYaw;pitch=P.camPitch;const fp=S.camMode===1;const W=WEAPONS[P.wep];const aim=P.aim>.5&&!W.melee;
  const tx=P.x,ty=P.y+(fp?1.62:1.55),tz=P.z;const cp=Math.cos(pitch),f=[-Math.sin(yaw)*cp,Math.sin(pitch),-Math.cos(yaw)*cp],r=[Math.cos(yaw),0,-Math.sin(yaw)];
  if(fp){cx=tx+f[0]*.25;cy=ty;cz=tz+f[2]*.25;S.camDist=.3}
  else{const dist=aim?2.1:3.5,sh=aim?.6:.38;cx=tx-f[0]*dist+r[0]*sh;cy=ty-f[1]*dist+.25;cz=tz-f[2]*dist+r[2]*sh;const k=camRay(tx,ty,tz,cx,cy,cz);cx=tx+(cx-tx)*k;cy=ty+(cy-ty)*k;cz=tz+(cz-tz)*k;S.camDist=dist*k}
  const g=groundY(cx,cz)+.25;if(cy<g)cy=g;camera.fov=lerp(camera.fov,baseFov-(aim?8:0),.15)}
 if(sk>0){yaw+=(Math.random()-.5)*sk*.04;pitch+=(Math.random()-.5)*sk*.04}
 camera.position.set(cx-ORG.x,cy,cz-ORG.z);camera.rotation.set(pitch,yaw,0);camera.updateProjectionMatrix();
 if(P.car&&S.lookT<=0&&false)camera.lookAt(P.car.x-ORG.x,P.car.y+1,P.car.z-ORG.z)}

/* ---------------- MENÚS ---------------- */
function setPause(on){if(S.mode!=='play')return;S.paused=on;$('#pause').hidden=!on;if(on){if(document.pointerLockElement)document.exitPointerLock();mouseFire=mouseAim=false;
  const m=Math.floor(S.stats.t/60);$('#pStats').innerHTML=`Misión: <b style="color:#ffd54a">${S.m<MIS.length?MIS[S.m].t:'Libre'}</b> · Dinero $${P.money}<br>Cintas ${S.tapes.size}/${TAPES.length} · Coches robados ${S.stats.stolen} · ${S.stats.km.toFixed(1)} km · ${m} min${S.jobs.race+S.jobs.taxi+S.jobs.boost?`<br>Carreras ganadas ${S.jobs.race} · Viajes ${S.jobs.taxi} · Encargos ${S.jobs.boost}`:''}`;$('#pStats').innerHTML+=`<br><span style="color:#8f9cd6">Consejo: ${TIPS[Math.random()*TIPS.length|0]}</span>`;$('#pQuit').hidden=!JOB}else lockPointer()}
$('#resume').onclick=()=>setPause(false);$('#pMap').onclick=()=>{openMap()};$('#pOpt').onclick=()=>openOpts();$('#pMenu').onclick=()=>{saveGame();location.reload()};$('#pQuit').onclick=()=>{setPause(false);jobEnd('TRABAJO ABANDONADO')};
const TIPS=['Guarda tu coche favorito en el taller: estaciónate en el haz verde <b>G</b>.','Pon tus propias canciones en Opciones › <b>MI MÚSICA</b>.','Los haces naranjas son <b>trabajos</b>: carreras, viajes y encargos.','Toca el mapa para poner un destino: la <b>ruta</b> aparece en el minimapa.','Con lluvia el piso resbala: frena antes de las curvas.','Pinta y Listo (<b>P</b>) te quita a la policía por $100.','Si te persiguen, escóndete: las estrellas parpadean cuando ya no te ven.','Las <b>cintas</b> azules cuentan la historia de la ciudad.'];
function syncOpts(){$('#oMy').textContent=MY.list.length?`MI MÚSICA: ${MY.list.length} · AÑADIR MÁS`:'MI MÚSICA: AÑADIR CANCIONES';$('#oMyClr').hidden=!MY.list.length;$('#oSens').value=OPT.sens;$('#oVol').value=OPT.vol;$('#oMus').value=OPT.mus;$('#oInv').textContent='INVERTIR Y: '+(OPT.invY?'SÍ':'NO');$('#oQ').textContent='CALIDAD: '+(OPT.perf?'MÓVIL (RÁPIDA)':'ALTA');$('#oCrt').textContent='EFECTO CRT: '+(OPT.crt?'SÍ':'NO');$('#oLp').textContent='ESTILO: '+(OPT.lp?'LOW POLY (NÍTIDO)':'RETRO (PIXELADO)');$('#oFps').textContent='VER FPS: '+(OPT.fps?'SÍ':'NO');$('#oDj').textContent='VOCES (RADIO Y CALLE): '+(OPT.dj?'SÍ':'NO')}
$('#oMy').onclick=()=>$('#oMyF').click();$('#oMyF').onchange=e=>{myAdd(e.target.files);e.target.value=''};$('#oMyClr').onclick=myClear;myLoad();
let optFrom=null;function openOpts(){optFrom=S.ui;S.ui='opts';syncOpts();$('#opts').hidden=false}
function closeOpts(){$('#opts').hidden=true;S.ui=null;saveOpts()}
$('#oSens').oninput=e=>{OPT.sens=+e.target.value};$('#oVol').oninput=e=>{OPT.vol=+e.target.value;applyAudio()};$('#oMus').oninput=e=>{OPT.mus=+e.target.value};
$('#oDj').onclick=()=>{OPT.dj=!OPT.dj;if(!OPT.dj)djStop();else djSay('Locutores encendidos.');syncOpts()};$('#oInv').onclick=()=>{OPT.invY=!OPT.invY;syncOpts()};$('#oQ').onclick=()=>{OPT.perf=!OPT.perf;syncOpts();resize()};$('#oCrt').onclick=()=>{OPT.crt=!OPT.crt;post.uniforms.uCRT.value=OPT.crt?1:0;syncOpts()};$('#oLp').onclick=()=>{OPT.lp=!OPT.lp;OPT.crt=!OPT.lp;post.uniforms.uCRT.value=OPT.crt?1:0;syncOpts();resize()};$('#oFps').onclick=()=>{OPT.fps=!OPT.fps;fpsEl.hidden=!OPT.fps;syncOpts()};$('#oBack').onclick=closeOpts;$('#optBtn').onclick=openOpts;
const fpsEl=document.createElement('div');fpsEl.style.cssText='position:fixed;left:50%;bottom:4px;transform:translateX(-50%);font:14px monospace;color:#8aff8a;z-index:60;pointer-events:none;text-shadow:1px 1px 0 #000';fpsEl.hidden=!OPT.fps;document.body.appendChild(fpsEl);
/* lista (tiendas) con navegación por mando */
let LIST=[],listK=0;
function openList(title,sub,items){S.ui='list';if(document.pointerLockElement)document.exitPointerLock();$('#listT').textContent=title;$('#listS').innerHTML=sub||'';const box=$('#listI');box.innerHTML='';LIST=items;listK=0;
 items.forEach((it,k)=>{const b=document.createElement('button');b.className='li';b.innerHTML=`<span>${it.l}</span><span>${it.p!=null?'$'+it.p:''}</span>`;b.disabled=!!it.off||(it.p!=null&&P.money<it.p);b.onclick=()=>{if(it.p!=null){if(P.money<it.p)return;P.money-=it.p;sfx('cash')}it.fn();if(it.close!==false)closeList();else openList(title,sub,items)};box.appendChild(b)});$('#list').hidden=false;listNav(0)}
function listNav(d){const bs=[...$('#listI').children];if(!bs.length)return;listK=(listK+d+bs.length)%bs.length;bs.forEach((b,i)=>b.classList.toggle('gpf',i===listK&&padOn()))}
function listPick(){const b=$('#listI').children[listK];if(b&&!b.disabled)b.click()}
function closeList(){$('#list').hidden=true;S.ui=null;lockPointer()}
$('#listX').onclick=closeList;

/* ---------------- GUARDAR ---------------- */
function saveGame(){if(S.mode!=='play'&&S.mode!=='end')return;try{localStorage.setItem('lumenOA_save',JSON.stringify({m:S.m,money:P.money,ammo:P.ammo,wep:P.wep,ar:P.ar,tapes:[...S.tapes],stats:S.stats,dawn:S.dawn,station:S.station,rv:2,x:S.x,jobs:S.jobs,order:S.order,garage:S.garage}))}catch(_){}}
/* guardado automático: cada 45 s y al salir o cambiar de app */
setInterval(()=>{if(S.mode==='play'&&!P.dead&&!MS)saveGame()},45000);
document.addEventListener('visibilitychange',()=>{if(document.hidden&&S.mode==='play'&&!P.dead&&!MS)saveGame()});
addEventListener('pagehide',()=>{if(S.mode==='play'&&!P.dead&&!MS)saveGame()});
function loadGame(){try{return JSON.parse(localStorage.getItem('lumenOA_save')||'null')}catch(_){return null}}
