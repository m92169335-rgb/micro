// Dedos de verdad (tiempo real) en teléfono horizontal
module.exports=async(p,f)=>{ await require('./bot.js')(p); const E=c=>p.evaluate(c); const cdp=await p.context().newCDPSession(p); const t=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]});
 await E(`__E.J.manual=true`); await p.tap('#jugar'); await E(`corre(900,()=>__E.J.modo==='pie'&&!__E.J.cine&&__E.J.negro<.05)`); await E(`__E.ver();0`);
 const a=await E(`[__E.pos.x,__E.pos.z]`); await t('touchStart',150,220); await t('touchMove',150,165); await E(`__E.paso(50,1/20)`); await E(`__E.ver()`); await f('t1'); await t('touchEnd'); const b=await E(`[__E.pos.x,__E.pos.z]`); console.log('camina',Math.hypot(a[0]-b[0],a[1]-b[1]).toFixed(1));
 const y=await E(`__E.ctl.yaw`); await t('touchStart',500,150); await t('touchMove',600,150); await t('touchEnd'); console.log('mira',(await E(`__E.ctl.yaw`)-y).toFixed(2));
 await p.waitForTimeout(400); await p.tap('#pausaB'); await p.waitForTimeout(200); console.log('pausa',await E(`__E.J.pausa`)); await E(`__E.ver()`); await f('t2'); await p.tap('#seguir'); await p.waitForTimeout(200); console.log('sigue',await E(`!__E.J.pausa`));
 console.log('tren',await E(`corre(4000,()=>__E.J.modo==='tren',ve)`)); await E(`__E.paso(40).then(()=>{__E.ver();0})`); await E(`__E.paso(8,1/20)`);
};
