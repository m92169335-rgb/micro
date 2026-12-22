// botón directo: CASO=portada|pausa|guardado (se detiene el dibujo para que los toques lleguen)
module.exports=async(p,f)=>{ const c=process.env.CASO,alto=async()=>{await p.evaluate(()=>{__E.J.manual=true;});await require('./bot.js')(p);};
 const car=async sel=>{const n=p.waitForNavigation({timeout:30000,waitUntil:'commit'}).then(()=>1,()=>0);await p.tap(sel);if(!await n)throw Error('no cambió de país con '+sel);await p.waitForFunction(()=>window.__listo,null,{timeout:45000});await alto();};
 const ve=()=>p.evaluate(()=>location.hash+' '+[...document.querySelectorAll('#portada button')].filter(b=>b.offsetParent).map(b=>b.textContent).join(' / ')+' '+localStorage.expreso1);
 if(c==='guardado') await p.evaluate(()=>localStorage.setItem('expreso1',JSON.stringify({etapa:2,etF:1}))); await alto();
 if(c==='pausa'){ await p.tap('#jugar'); await p.evaluate(()=>corre(900,()=>__E.J.modo==='pie'&&!__E.J.cine)); await p.tap('#pausaB'); await f('dir1'); await car('#viajaP'); } else { await p.evaluate(()=>__E.ver()); await f('dir0'); await car('#viaje2'); }
 console.log(c,await ve()); await p.evaluate(()=>__E.ver()); await f('dir_'+c); if(c==='pausa') return;
 if(c==='portada'){ await p.tap('#viaje2'); await p.evaluate(()=>corre(300,()=>__E.J.modo!=='titulo')); console.log('empieza',await p.evaluate(()=>__E.J.modo)); } else { await car('#jugar'); console.log('regresa',await ve()); } };
