/* Checks for engine.js. Run: node test.js */
const E = require('./engine.js'); let bad = 0;
const ok = (n, c, note) => { if (!c) bad++; console.log((c ? 'pass ' : 'FAIL ') + n + (note ? '  (' + note + ')' : '')); };
const near = (a, b, t) => Math.abs(a - b) <= t * Math.abs(b);
(async () => {
  const go = async (p, n) => E.local(E.jobs(p, n || 10)), avg = E.average, base = await go({}), b = avg(base), sum = a => a.reduce((x, y) => x + y, 0);
  ok('arrivals match the setting', near(b.perDay, 232, .02), b.perDay.toFixed(1));
  ok('stages add up to the whole stay (admitted)', near(sum(b.stageAdm), b.stayAdmitted, .001), sum(b.stageAdm).toFixed(1) + ' v ' + b.stayAdmitted.toFixed(1));
  // Little's law: average patients in the ED = arrivals per minute x average stay.
  const all = E.TYPES.reduce((a, k) => a + b.by[k].n * b.by[k].stay, 0) / 1440, held = sum(b.full) / 24 + sum(b.queue) / 24;
  ok("Little's law holds for the ED", near(held, all, .04), held.toFixed(1) + ' v ' + all.toFixed(1));
  const big = w => ({ wards: Object.fromEntries(E.WARDS.map(k => [k, { beds: w }])) });
  const free = avg(await go(E.merge(E.DEFAULTS, { spaces: 9999, chairs: 9999, day: 999, evening: 999, night: 999, ctScanners: 99, xrayRooms: 99, ...big(9999) })));
  ok('with unlimited capacity nobody queues', free.wait < .01 && sum(free.stageAdm.filter((_, i) => E.STAGES[i] === 'bed')) < .01);
  ok('occupancy never exceeds beds', base.every(r => E.WARDS.every(k => r.wards[k].full <= 100.01)));
  ok('patients stuck on wards are a minority of beds', b.wards.gen.stuck > 5 && b.wards.gen.stuck < 40, b.wards.gen.stuck.toFixed(1) + ' in Gen Med');
  const D = E.DEFAULTS, moves = async (n, p, k, sign) => { const d = E.difference(base, await go(E.merge(D, p)), k); ok(n, sign > 0 ? d.lo > 0 : d.hi < 0, d.lo.toFixed(1) + ' to ' + d.hi.toFixed(1)); };
  await moves('fewer Gen Med beds lengthen admitted stays', { wards: { gen: { beds: 122 } } }, 'stayAdmitted', 1);
  await moves('longer social delays on wards lengthen admitted stays', { wards: { gen: { stuckDays: 13 } } }, 'stayAdmitted', 1);
  await moves('no weekend discharge lengthens admitted stays', { weekend: 10 }, 'stayAdmitted', 1);
  await moves('slower bloods lengthen stays at home discharge', { bloodMins: 120 }, 'stayHome', 1);
  await moves('one CT scanner lengthens stays', { ctScanners: 1 }, 'stayHome', 1);
  await moves('slower specialists lengthen stays', { specMins: 150 }, 'stayHome', 1);
  await moves('all-hours social support shortens stays', { socialOpen: 0, socialClose: 24, socialWeekend: 1 }, 'stayHome', -1);
  await moves('fewer spaces lengthen waits', { spaces: 44 }, 'wait', 1);
  await moves('fewer doctors lengthen waits', { day: 12, evening: 12, night: 6 }, 'wait', 1);
  ok('social support waits for opening hours', E.socialDone(E.settings({}), 5 * 1440 + 600, 60) === 7 * 1440 + 540, 'Saturday 10 am finishes Monday 9 am');
  ok('same settings give the same answer', JSON.stringify(await go({}, 1)) === JSON.stringify(await go({}, 1)));
  const t = await E.tune({}, { home: 257, admitted: 442 }, E.local);
  ok('matching reaches the published stays', t.ok, t.home.toFixed(0) + ' and ' + t.admitted.toFixed(0) + ' min; treatment ' + t.p.treatMins.toFixed(0) + ', transfer ' + t.p.transferMins.toFixed(0));
  process.exitCode = bad ? 1 : 0; console.log(bad ? bad + ' failed' : 'all passed');
})();
