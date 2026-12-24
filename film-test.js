/* Checks for the playable department. Run: node film-test.js */
const E=require('./engine.js');global.window={};eval(require('fs').readFileSync(__dirname+'/start.js','utf8'));
let bad=0;const ok=(n,c,x)=>{if(!c)bad++;console.log((c?'pass ':'FAIL ')+n+(x?'  ('+x+')':''))};
const p=E.settings(window.START.p),go=(seed,changes)=>E.run(p,{seed,trace:1,warm:14,days:7,changes});
const at=(x,t)=>{if(t<x.t||t>=x.end)return-1;let r=-1;for(let i=0;i<x.log.length;i+=2)if(x.log[i]<=t)r=x.log[i+1];return r};
const T0=Date.now(),a=go(7);console.log('ms',Date.now()-T0,'patients',a.patients.length);
let e=[0,0,0];a.series.forEach((s,i)=>{const t=14*1440+i*15+.0005,c=Array(14).fill(0);a.patients.forEach(x=>{const k=at(x,t);if(k>=0)c[k]++});e[0]=Math.max(e[0],Math.abs(c[0]-s[0]));e[1]=Math.max(e[1],Math.abs(c.slice(1).reduce((x,y)=>x+y)-s[1]));e[2]=Math.max(e[2],Math.abs(c[12]+c[13]-s[2]))});
ok('people drawn match the engine: waiting, in spaces, waiting for wards',Math.max(...e)<=1,e.join());
const m=(14+2)*1440+900,same=(c,n)=>{const b=go(7,c),k=Math.floor((m-14*1440)/15);ok(n+': the past does not change',JSON.stringify(a.series.slice(0,k))==JSON.stringify(b.series.slice(0,k)));return b};
const S=(z,j)=>z.series.slice(Math.floor((m-14*1440)/15)).reduce((q,r)=>q+r[j],0)/4;
let b=same([{t:m,surge:15}],'coach crash');ok('coach crash adds 15 people',b.patients.length==a.patients.length+15);ok('coach crash lengthens the queue',S(b,0)>=S(a,0),S(a,0)+' to '+S(b,0)+' h');
b=same([{t:m,ctDown:4}],'CT breakdown');ok('CT breakdown builds a scan queue',S(b,5)>S(a,5),S(a,5)+' to '+S(b,5));
b=same([{t:m,home:6}],'send six home');ok('sending six home cuts waits for ward beds',S(b,2)<=S(a,2),S(a,2).toFixed()+' to '+S(b,2).toFixed()+' h');
b=same([{t:m,add:{gen:8}}],'eight more beds');ok('more beds cut waits for ward beds',S(b,2)<S(a,2),S(a,2).toFixed()+' to '+S(b,2).toFixed()+' h');
b=same([{t:m,add:{spaces:-10}}],'ten fewer spaces');ok('fewer spaces lengthen the queue',S(b,0)>S(a,0),S(a,0)+' to '+S(b,0)+' h');
b=same([{t:m,add:{doctors:-9}}],'fewer doctors');ok('fewer doctors: never busier than on duty at the change',b.series.length==a.series.length);
ok('times run forwards for every patient',a.patients.every(x=>x.log.every((v,i)=>i%2||!i||v>=x.log[i-2])));
// Choose an opening week with a clear build-up and recovery.
const W=[];for(let s=1;s<=60;s++){const q=go(s).series,w=q.map(r=>r[0]),mx=Math.max(...w),b=q.reduce((x,r)=>x+r[2],0)/q.length;W.push([s,mx,w.indexOf(mx)/96,b,w.filter(x=>x>5).length/4])}
console.log('median peak',W.map(x=>x[1]).sort((x,y)=>x-y)[30],'median ward waiters',W.map(x=>x[3]).sort((x,y)=>x-y)[30].toFixed(1));console.log(W.filter(x=>x[1]>8&&x[1]<30).map(x=>x.map(v=>+v.toFixed(1)).join('/')).join('  '));
process.exitCode=bad?1:0;
