// radio: sube al coche, recorre las estaciones, reversa en pantalla y baja
module.exports=async(p,foto)=>{const pide=[];p.on('response',r=>/ra_|musica/.test(r.url())&&pide.push(r.status()+' '+r.url().split('/').pop()));
await p.evaluate(()=>{window.__sin=1;return R.empieza()});for(let i=0;i<6;i++)await p.evaluate(()=>R.anda(1));
await p.evaluate(async()=>{const E=__ep,J=__J,li=__li;li.pol.off=true;J.quieto=false;const c=li.seis.enCalle(J.pos.x,J.pos.z,20,150);const v=E.coche('deportivo',c.x,c.z,c.yaw,'#c8282f',true);E.subir(v);for(let i=0;i<20;i++){E.cuadro(.03);await 0}});
const est=()=>p.evaluate(()=>[...document.querySelectorAll('.on')].map(e=>e.id||e.className).join(',')+' | '+(document.body.innerText.match(/(Radio[^\n]*|FM[^\n]*|Reversa)/g)||[]).join(';'));
for(let k=0;k<6;k++){await p.keyboard.press('q');await p.evaluate(async()=>{for(let i=0;i<8;i++){__ep.cuadro(.03);await 0}});await p.waitForTimeout(500);console.log(k,await est())}
await p.keyboard.down('s');await p.evaluate(async()=>{for(let i=0;i<70;i++){__ep.cuadro(.03);await 0}__sin=0;__ep.cuadro(.001);__sin=1});console.log('v',await p.evaluate(()=>__J.veh.v),await est());await foto('rad_rev');await p.keyboard.up('s');console.log('música pedida',[...new Set(pide)].join(' · '))};
