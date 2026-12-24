/* Reproduces the known fault: the match to published average stays does not hold.
   Run: node checks/stability.js      (under a minute on two cores) */
const { Worker, isMainThread, parentPort } = require('worker_threads'), path = require('path'), fs = require('fs'), os = require('os');
const root = path.join(__dirname, '..'), E = require(path.join(root, 'engine.js'));
if (!isMainThread) parentPort.on('message', m => { const r = E.run(E.settings(m.j.p), m.j); parentPort.postMessage([m.i, { home: r.stayHome, admitted: r.stayAdmitted, over8: r.over8 }]); });
else (async () => {
  const box = {}; new Function('window', fs.readFileSync(path.join(root, 'start.js'), 'utf8'))(box); const p = box.START.p;
  const n = Math.max(2, Math.min(8, os.cpus().length)), ws = Array.from({ length: n }, () => new Worker(__filename)), wait = {}; let id = 0;
  ws.forEach(w => w.on('message', ([i, r]) => { wait[i](r); delete wait[i]; }));
  const pool = a => Promise.all(a.map(j => new Promise(ok => { wait[++id] = ok; ws[id % n].postMessage({ i: id, j }); })));
  const show = r => ['home', 'admitted'].map(k => { const q = E.interval(r.map(x => x[k])); return `${k} ${q.mean.toFixed(0)} min (95% interval ${q.lo.toFixed(0)} to ${q.hi.toFixed(0)})`; }).join(', ');
  console.log('Targets: home 257 min, admitted 442 min\n\n1. Fresh random numbers, same settings');
  const a = await pool(Array.from({ length: 240 }, (_, i) => ({ p, seed: 20000 + i }))); console.log('   240 runs:', show(a));
  let ok = 0; for (let b = 0; b < 20; b++) { const m = a.slice(b * 12, b * 12 + 12).reduce((s, x) => s + x.admitted, 0) / 12; if (Math.abs(m / 442 - 1) < .06) ok++; }
  console.log(`   Sets of 12 runs with admitted stay within 6% of the target: ${ok} of 20\n\n2. Longer warm-up before measuring`);
  for (const warm of [14, 28, 56, 112]) console.log(`   ${String(warm).padStart(3)} days, 60 runs:`, show(await pool(Array.from({ length: 60 }, (_, k) => ({ p, seed: 5000 + k, warm })))));
  process.exit();
})();
