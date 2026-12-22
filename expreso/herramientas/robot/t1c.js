// Dedos de verdad (tiempo real) en teléfono horizontal
module.exports=async(p,f)=>{ await require('./bot.js')(p); const E=c=>p.evaluate(c); const cdp=await p.context().newCDPSession(p); const t=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]});
 await E(`localStorage.setItem('expreso1','{"etapa":1}');__E.J.manual=true;document.querySelector('#continuar').click()`); await E(`corre(300,()=>__E.J.modo==='tren')`); await E(`__E.paso(40)`);
 await E(`__E.cambiaCam(0);__E.tren.acel=0;__E.ver();0`);
 const r=await p.locator('#vaporB').boundingBox(); await t('touchStart',r.x+30,r.y+r.height-30); await t('touchMove',r.x+30,r.y+32); await t('touchEnd'); console.log('vapor',await E(`__E.tren.acel`)); await E(`__E.paso(70,1/20)`); console.log('v',await E(`__E.tren.v`)); await p.tap('#silba'); console.log('silba',await E(`__E.tren.silbando`)); await p.tap('#cam'); console.log('cam',await E(`__E.J.cam`));
 const q=await p.locator('#frenoB').boundingBox(); await t('touchStart',q.x+30,q.y+30); await E(`__E.paso(30,1/20)`); console.log('freno',await E(`[__E.tren.freno,__E.tren.acel,__E.tren.v]+''`)); await t('touchEnd'); await E(`__E.paso(12,1/20)`); console.log('suelta',await E(`__E.tren.freno`)); await E(`__E.ver()`); await f('t3'); console.log(await E(`JSON.stringify([__E.renderer.info.render,__E.renderer.getPixelRatio()])`));
};
