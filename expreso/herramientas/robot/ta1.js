// taller: fotos por pestaña. SOLO=lista de id
module.exports=async(p,f)=>{ await p.evaluate(()=>{__E.J.manual=true; localStorage.removeItem('x'); __Ta.mio; }); const E=(c,a)=>p.evaluate(c,a);
 await E(()=>{const g=JSON.parse(localStorage.expreso1||'{}'); }); await E(()=>document.querySelector('#tallerT').onclick());
 for(const id of (process.env.SOLO||'azul,barco,cocina,mirador,frenos,faro').split(',')){ await E(async id=>{ const g=__Ta.CAT.findIndex(g=>g.l.some(o=>o.id===id)); document.querySelectorAll('#tTabs button')[g].onclick(); const i=__Ta.CAT[g].l.findIndex(o=>o.id===id); document.querySelectorAll('#tLista button')[i].onclick(); await new Promise(r=>setTimeout(r,2500)); for(let k=0;k<40;k++){__E.J.taller(.05);} __E.J.salto=true; for(let k=0;k<4;k++){ __E.ver(1);} },id); await f((process.env.PRE||'ta_')+id); }
};
