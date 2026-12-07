/* ================= POST (CRT) + RESOLUCIÓN DINÁMICA ================= */
const post=new THREE.ShaderMaterial({uniforms:{tD:{value:rt.texture},uRes:{value:new THREE.Vector2(320,240)},uT:{value:0},uCRT:{value:1},uBloom:{value:1}},vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`,
fragmentShader:`uniform sampler2D tD;uniform vec2 uRes;uniform float uT,uCRT,uBloom;varying vec2 vUv;
float bay(vec2 p){int x=int(mod(p.x,4.)),y=int(mod(p.y,4.));float m[16]=float[16](0.,8.,2.,10.,12.,4.,14.,6.,3.,11.,1.,9.,15.,7.,13.,5.);return m[x+y*4]/16.;}
float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
void main(){vec2 uv=vUv;vec2 cc=uv-.5;float r2=dot(cc,cc);
 if(uCRT>.5){uv=.5+cc*(1.+.045*r2);if(uv.x<0.||uv.x>1.||uv.y<0.||uv.y>1.){gl_FragColor=vec4(0.,0.,0.,1.);return;}}
 vec2 px=floor(uv*uRes);vec3 c;
 if(uCRT>.5){float o=.45/uRes.x;c=vec3(texture2D(tD,uv+vec2(o,0.)).r,texture2D(tD,uv).g,texture2D(tD,uv-vec2(o,0.)).b);}else c=texture2D(tD,uv).rgb;
 if(uBloom>.5){vec3 b=vec3(0.);for(int i=0;i<8;i++){float a=float(i)*.785;vec2 d=vec2(cos(a),sin(a))*2.2/vec2(320.*uRes.x/uRes.y,320.);b+=max(texture2D(tD,uv+d).rgb-.62,0.);}c+=b*.11;}
 c=floor(c*63.+bay(px))/63.;
 if(uCRT>.5){float sl=fract(uv.y*uRes.y);c*=.8+.2*sin(sl*3.14159);c*=1.-.55*r2;c*=1.04;}
 gl_FragColor=vec4(c,1.);}`});
const postScene=new THREE.Scene(),postCam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);postScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2,2),post));
let RES=1,baseFov=70;const FT={avg:16,t:0};
function resize(){const w=innerWidth,h=innerHeight;renderer.setPixelRatio(OPT.perf?1:Math.min(devicePixelRatio||1,2));renderer.setSize(w,h,false);
 const pr=Math.min(devicePixelRatio||1,OPT.perf?1.5:2);const lines=OPT.lp?Math.min(Math.min(w,h)*pr,OPT.perf?720:1080)*RES:(OPT.perf?250:320)*RES;const s=Math.min(w,h)/lines;const lw=Math.max(120,Math.round(w/s)),lh=Math.max(90,Math.round(h/s));
 const F=OPT.lp?THREE.LinearFilter:THREE.NearestFilter,ms=OPT.lp&&renderer.capabilities.isWebGL2?(OPT.perf?2:4):0;if(rt.samples!==ms||rt.texture.magFilter!==F){rt.dispose();rt.samples=ms;rt.texture.minFilter=rt.texture.magFilter=F}rt.setSize(lw,lh);
 if(TEXS.lp!==OPT.lp){TEXS.lp=OPT.lp;for(const t of TEXS){t.magFilter=OPT.lp?THREE.LinearFilter:THREE.NearestFilter;t.needsUpdate=true}}post.uniforms.uRes.value.set(lw,lh);post.uniforms.uBloom.value=OPT.perf?0:1;G.uSnap.value.set(lw*.5,lh*.5);
 const a=w/h;camera.aspect=a;baseFov=a<1?78:70;camera.fov=baseFov;camera.updateProjectionMatrix()}
/* resolución dinámica: si el móvil va lento bajamos la resolución interna poco a poco */
function dynRes(dt){FT.avg=lerp(FT.avg,dt*1000,.05);FT.t+=dt;if(FT.t<4)return;FT.t=0;
 if(FT.avg>26&&RES>.6){RES=Math.max(.6,RES-.08);resize()}else if(FT.avg<13&&RES<1){RES=Math.min(1,RES+.04);resize()}}
function render(){renderer.setRenderTarget(rt);renderer.setClearColor(0x03051a,1);renderer.clear();if(VR.on&&VR.split&&S.mode==='play')vrStereo();else renderer.render(scene,camera);renderer.setRenderTarget(null);renderer.render(postScene,postCam)}
