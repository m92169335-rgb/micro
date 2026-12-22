module.exports=async(p,f)=>{ await require('./bot.js')(p); const E=c=>p.evaluate(c); await E(`localStorage.setItem('expreso1','{"etapa":2}');document.querySelector('#continuar').click()`);
 const m=async n=>{await E(`__E.ver();__E.ver()`);await f(n);console.log(n,await E(`JSON.stringify([+__E.J.t.toFixed(0),__E.J.modo,__E.J.meta,document.querySelector('#dialogo.on p')?.textContent])`))};
 await E(`corre(300,()=>__E.J.modo==='pie')`); await E(`__E.paso(60)`); await m('f0');
 console.log(await E(`corre(2500,()=>/Sigue a/.test(__E.J.meta),ve)`)); await m('f1');
 console.log(await E(`corre(2500,()=>/Cava/.test(__E.J.meta),ve)`)); await E(`__E.paso(90,1/20,()=>{const J=__E.J;if(J.marca&&!J.cerca)ve()})`); await m('f2');
 console.log(await E(`corre(2500,()=>document.querySelector('#carta.on'),ve)`)); await m('f3');
 console.log(await E(`corre(3500,()=>__E.J.cine&&__E.J.habla==='matteo'&&/Tomás/.test(document.querySelector('#dialogo p').textContent),ve)`)); await m('f4');
 console.log(await E(`corre(2500,()=>/tren sí/.test(document.querySelector('#franja p').textContent),ve)`)); await E(`__E.paso(30)`); await m('f5');
 console.log(await E(`corre(900,()=>document.querySelector('#final.on'),ve)`)); await m('f6'); };
