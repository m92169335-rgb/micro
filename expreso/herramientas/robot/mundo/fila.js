// fila de personas de cerca, caminando y posando. P0=[x,z] PRE=prefijo
module.exports=async p=>{
 await p.evaluate(async P0=>{
  const {M,J,cuadro}=__ep,G=await import(new URL('epico/gente.js',location.href).href);__J.manual=true;
  const N=['heroe','tanaka','yuki','marina','abuelo','margot','bruno','dj','reportera','piloto','nina','senor'],[x,z]=P0,y=M.suelo(x,z);
  const L=N.map((n,i)=>{const q=new G.Persona(n,x+(i%6-2.5)*.95,y,z-(i>5?1.7:0),-1.57+.25);q.fijo=1;return q});
  L[1].pose='reverencia';L[8].pose='saluda';
  window.T2=(k,cy,cx,cz,my,f,w)=>{J.negro=0;J.cine=()=>({p:M.V3(x+cx,y+cy,z+cz),m:M.V3(x+cx*.8,y+my,z),f});for(let i=0;i<k;i++){for(const q of L)q.anima(.03,w);cuadro(.001)}};
 },JSON.parse(process.env.P0));
 const e=process.env.PRE,f=async(n,...a)=>{await p.evaluate(a=>{T2(...a)},a);await p.screenshot({path:n+'.png'})};
 await f(e+'0',14,1.35,0,5.2,1,40,0);await f(e+'1',14,1.4,0,6,.95,44,1.6);await f(e+'2',3,1.6,-1.9,1.9,1.52,32,0);
};
