module.exports=async(p,f)=>{ await require('./bot.js')(p); const E=c=>p.evaluate(c);
 await E(`__E.paso(200).then(()=>__E.ver())`); await f('c0'); await E(`document.querySelector('#jugar').click()`);
 console.log('1 pie',await E(`corre(900,()=>__E.J.modo==='pie'&&!__E.J.cine)`)); 
 console.log('2 anselmo',await E(`corre(900,()=>/0\\/3/.test(__E.J.meta),ve)`)); await E(`__E.pos.set(846,100,2395);__E.ctl.yaw=-1.2;__E.paso(5).then(()=>__E.ver())`); await f('c1');
 for(const n of [1,2,3]){ console.log('pasajero',n,await E(`corre(2500,()=>new RegExp('${n}/3|locomotora').test(__E.J.meta)||document.querySelector('#dialogo.on b')?.textContent==='Nico'&&${n}===9,ve)`),await E(`__E.J.meta`)); if(n<3){await E(`__E.ver()`);await f('c'+(n+1));} }
 console.log('subir',await E(`corre(2500,()=>__E.J.modo==='tren',ve)`),await E(`__E.J.meta`)); await E(`__E.paso(40).then(()=>__E.ver())`); await f('c4'); };
