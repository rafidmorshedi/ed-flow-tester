/* Computes the results the page opens with, using worker threads. */
const {Worker,isMainThread,parentPort}=require('worker_threads'),E=require('./engine.js'),fs=require('fs');
if(!isMainThread){parentPort.on('message',m=>parentPort.postMessage([m.i,E.run(E.settings(m.j.p),m.j)]))}else(async()=>{
const ws=[new Worker(__filename),new Worker(__filename)],cb={};let i=0;ws.forEach(w=>w.on('message',([k,r])=>{cb[k](r);delete cb[k]}));
const pool=a=>Promise.all(a.map(j=>new Promise(r=>{cb[++i]=r;ws[i%2].postMessage({i,j})})));
const fit={home:257,admitted:442},t=await E.tune({},fit,pool,10);t.p.treatMins=Math.round(t.p.treatMins);t.p.transferMins=Math.round(t.p.transferMins);console.log(t.ok,t.p.treatMins,t.p.transferMins);
let n=i,T=Date.now();const c=await E.compare(t.p,pool,12);console.log('compare s',(Date.now()-T)/1000,'runs',i-n);
for(const k of['over8','wait','stayHome']){const q=E.rank(c,k);console.log(k,c.base[k].toFixed(1),q.helps,q.clear,q.order.map(o=>o.id+' '+o.d[k].mean.toFixed(1)+'['+o.d[k].lo.toFixed(1)+','+o.d[k].hi.toFixed(1)+']').join(' | '))}
console.log('cancel',c.base.cancelled.toFixed(1),c.options.map(o=>o.id+' '+o.d.cancelled.mean.toFixed(1)).join(' '));
n=i;T=Date.now();const ids=[...new Set(['over8','wait','stayHome'].flatMap(k=>E.rank(c,k).order.slice(0,6).map(o=>o.id)))];console.log(ids.join());const s=await E.stress(t.p,fit,pool,8,ids);console.log('stress s',(Date.now()-T)/1000,'runs',i-n);s.forEach(x=>console.log(JSON.stringify(x)));
const rd=x=>JSON.stringify(x,(k,v)=>typeof v=='number'?+v.toFixed(2):v);fs.writeFileSync('start.js','window.START='+rd({p:t.p,compare:c,stress:s})+';\n');console.log(fs.statSync('start.js').size);process.exit()})()
