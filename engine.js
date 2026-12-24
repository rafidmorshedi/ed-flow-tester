/* ED flow engine, version 2. A discrete-event simulation of an emergency department and the wards it feeds.
   No dependencies. Runs in a browser, a web worker or Node. Times are in minutes unless a name says otherwise.

   Path of one patient:
   arrive > wait for a space > first doctor > bloods and imaging > treatment > specialist > doctor decides
   > home (some first need social support) or a ward (wait for a bed, then handover and transfer).
   Wards fill from the ED and from planned admissions, and empty by discharge. Some ward patients are
   well enough to leave but wait for a care place, housing or other support. */
(function (root) {
  'use strict';
  const DAY = 1440;
  // Share of a day's arrivals by hour. 70% come between 8 am and 8 pm (AIHW 2017-18); the finer shape is assumed.
  const HOURLY = [2.6, 2.1, 1.8, 1.6, 1.5, 1.7, 2.2, 3.3, 5.0, 6.3, 6.8, 6.8, 6.4, 6.1, 5.9, 5.8, 5.7, 5.6, 5.3, 5.0, 4.4, 3.8, 3.3, 2.7];
  const TARGET = [2, 10, 30, 60, 120];                          // minutes to first doctor by triage category
  const MIX = [0.0096, 0.1769, 0.4167, 0.3355, 0.0613];         // national triage mix; source table to be confirmed
  const STAGES = ['space', 'doctor', 'care', 'bloods', 'imaging', 'treat', 'specialist', 'social', 'bed', 'transfer'];
  const SPACE = 0, DOCTOR = 1, CARE = 2, BLOODS = 3, IMAGING = 4, TREAT = 5, SPECIALIST = 6, SOCIAL = 7, BED = 8, TRANSFER = 9;  // positions in STAGES
  const WARDS = ['gen', 'spec', 'surg', 'mh', 'child', 'icu', 'ssu'];
  const TYPES = ['chest', 'infection', 'abdo', 'injury', 'neuro', 'frail', 'mental', 'child', 'minor'];

  // Fixed features of each presentation type: triage mix, where admitted patients go, relative treatment time.
  const FIXED = {
    chest: { tri: [.02, .60, .33, .05, 0], to: { spec: .65, gen: .10, ssu: .25 }, treat: 1.1 },
    infection: { tri: [.02, .30, .50, .16, .02], to: { gen: .55, spec: .25, ssu: .15, icu: .05 }, treat: 1.3 },
    abdo: { tri: [0, .12, .65, .22, .01], to: { surg: .60, gen: .15, ssu: .25 }, treat: 1.2 },
    injury: { tri: [.007, .10, .30, .50, .093], to: { surg: .65, ssu: .27, gen: .05, icu: .03 }, treat: .9 },
    neuro: { tri: [.02, .35, .50, .13, 0], to: { spec: .40, gen: .30, ssu: .25, icu: .05 }, treat: 1.1 },
    frail: { tri: [.005, .15, .60, .24, .005], to: { gen: .70, surg: .20, spec: .10 }, treat: 1.2 },
    mental: { tri: [.01, .25, .50, .22, .02], to: { mh: .75, ssu: .25 }, treat: 1.0 },
    child: { tri: [.005, .13, .40, .40, .065], to: { child: 1 }, treat: 1.0 },
    minor: { tri: [0, .01, .10, .65, .24], to: { ssu: 1 }, treat: .4 }
  };
  const T = (share, admit, bloods, xray, ct, us, spec, social, doctor) => ({ share, admit, bloods, xray, ct, us, spec, social, doctor });
  const W = (beds, stay, planned, stuck, stuckDays) => ({ beds, stay, planned, stuck, stuckDays });
  const DEFAULTS = {
    arrivals: 232, divert: 0,                                    // patients a day; % of minor patients seen elsewhere
    spaces: 50, chairs: 12,                                      // treatment spaces; fast-track chairs
    day: 19, evening: 19, night: 10, dayStart: 8, eveningStart: 15, nightStart: 22.5, shiftHours: 9.5,
    bloodMins: 65, triageBloods: 10,                             // time to results; % whose bloods start at triage
    ctScanners: 2, ctMins: 20, ctOther: 40, ctReport: 40,        // scanners, minutes per scan, % of time used by others, report wait
    xrayRooms: 2, xrayMins: 12, xrayReport: 15, usMins: 30, usReport: 15, usOpen: 8, usClose: 22,
    treatMins: 60,                                               // treatment and observation (set by matching)
    specMins: 75, psychMins: 120, specNight: 1.5,                // wait for specialist, for mental health team, multiplier 6 pm to 8 am
    socialMins: 180, socialOpen: 8, socialClose: 17, socialWeekend: 0, // ED social support: work time, hours, weekend service (0/1)
    transferMins: 60,                                            // cleaning, handover, transfer (set by matching)
    dischargeHour: 14, weekend: 60,                              // average ward discharge time; weekend discharge chance, % of weekday
    outlierHours: 10,                                            // hours before a medical or surgical patient may use another ward
    wards: {                                                     // beds, days until well enough to leave, planned admissions a day, % stuck, extra days stuck
      gen: W(130, 4.4, 1, 8, 9), spec: W(82, 3.4, 4, 3, 7), surg: W(82, 2.9, 8, 4, 7), mh: W(32, 11.5, .2, 6, 14),
      child: W(14, 1.6, .5, 1, 4), icu: W(13, 3.2, 1, 0, 0), ssu: W(14, .55, 0, 3, .6)
    },
    types: {                                                     // % of arrivals, then % admitted, needing bloods, X-ray, CT, ultrasound, specialist, social support; doctor minutes
      chest: T(8.5, 40, 95, 75, 8, 0, 25, 1, 80), infection: T(15, 48, 80, 65, 8, 1, 15, 2, 80), abdo: T(12, 32, 88, 10, 35, 18, 35, 1, 75),
      injury: T(20, 18, 20, 60, 15, 1, 18, 1, 55), neuro: T(9, 42, 85, 15, 55, 1, 25, 2.5, 80), frail: T(7, 60, 85, 55, 45, 1, 15, 10, 85),
      mental: T(3.5, 35, 45, 1, 5, 0, 90, 10, 75), child: T(12, 14, 22, 15, 1, 4, 12, .5, 55), minor: T(13, 2, 10, 10, 1, 0, 4, .5, 30)
    }
  };
  // Merge a partial setting over a full one, one level into wards and types.
  function merge(a, b) {
    const o = Object.assign({}, a, b);
    for (const g of ['wards', 'types']) { o[g] = {}; for (const k in a[g]) o[g][k] = Object.assign({}, a[g][k], b && b[g] && b[g][k]); }
    return o;
  }
  const settings = p => merge(DEFAULTS, p || {});

  function rng(a) {
    a >>>= 0;
    return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  const normal = r => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
  const spread = (r, s) => Math.exp(s * normal(r) - s * s / 2);  // lognormal, mean 1
  function pickFrom(obj, u) { let k; for (k in obj) { u -= obj[k]; if (u < 0) return k; } return k; }

  function Heap() {
    const h = [], less = (a, b) => a[0] < b[0] || (a[0] === b[0] && a[1] < b[1]);
    return {
      size: () => h.length, peek: () => h[0],
      push(x) { let i = h.push(x) - 1; while (i) { const p = (i - 1) >> 1; if (!less(h[i], h[p])) break; const q = h[i]; h[i] = h[p]; h[p] = q; i = p; } },
      pop() {
        const top = h[0], last = h.pop();
        if (h.length) { h[0] = last; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= h.length) break; if (c + 1 < h.length && less(h[c + 1], h[c])) c++; if (!less(h[c], h[i])) break; const q = h[i]; h[i] = h[c]; h[c] = q; i = c; } }
        return top;
      }
    };
  }
  const hourOf = t => (t / 60) % 24, weekendAt = t => Math.floor(t / DAY) % 7 > 4;  // day 0 is a Monday
  function onDuty(p, t) {
    const h = hourOf(t), on = s => ((h - s + 24) % 24) < p.shiftHours;
    return (on(p.dayStart) ? p.day : 0) + (on(p.eveningStart) ? p.evening : 0) + (on(p.nightStart) ? p.night : 0);
  }
  // Finish `work` minutes of social support, which only progresses while the service is open.
  function socialDone(p, t, work) {
    if (p.socialClose - p.socialOpen >= 24 && p.socialWeekend) return t + work;
    for (let i = 0; i < 60; i++) {
      const d = Math.floor(t / DAY) * DAY, open = d + p.socialOpen * 60, close = d + p.socialClose * 60;
      if ((weekendAt(t) && !p.socialWeekend) || t >= close) { t = d + DAY; continue; }
      t = Math.max(t, open);
      if (t + work <= close) return t + work;
      work -= close - t; t = d + DAY;
    }
    return t;
  }
  // When a ward patient actually leaves, once ready at time t.
  function leaves(p, ward, t, a, b, c) {
    if (ward === 'ssu' || ward === 'icu') return t;
    // The day is set by whether they are ready by mid-afternoon; the discharge hour then moves everyone earlier or later that day.
    const jitter = (a - 0.5) * 300, at = p.dischargeHour * 60 + jitter; let d = Math.floor(t / DAY);
    if (d * DAY + 840 + jitter < t) d++;
    if (d % 7 === 5 && b > p.weekend / 100) d++;
    if (d % 7 === 6 && c > p.weekend / 100) d++;
    return Math.max(t, d * DAY + at);
  }

  /* Each patient has a private random stream set by the seed and their number. Two settings run with the same seed
     see the same patients, so differences come from the settings and not from luck. */
  function person(p, t, type, q, v) {
    const y = p.types[type], f = FIXED[type], need = k => q() * 100 < y[k];
    if (type === 'minor' && v * 100 < p.divert) return null;
    const x = { t, type, c: +pickFrom(f.tri, q()), admitted: need('admit'), planned: false, at: t, start: -1, end: 0, asked: 0, chair: false, s: new Float64Array(10) };
    x.ward = pickFrom(f.to, q());
    x.bloods = need('bloods'); x.xray = need('xray'); x.ct = need('ct'); x.us = need('us'); x.spec = need('spec'); x.social = need('social') && !x.admitted;
    x.early = q() * 100 < p.triageBloods;
    x.doc = y.doctor * spread(q, .45); x.fb = spread(q, .4); x.fi = spread(q, .5); x.ft = spread(q, .8) * f.treat; x.fs = spread(q, .7); x.fw = spread(q, .8); x.fx = spread(q, .6);
    x.w = [spread(q, .75), q(), spread(q, .9), q(), q(), q()];
    x.quick = x.c > 2 && !x.admitted && (type === 'minor' || type === 'injury');
    return x;
  }
  function arrivals(p, days, seed) {
    const r = rng(seed), total = HOURLY.reduce((a, b) => a + b), peak = Math.max(...HOURLY), out = [];
    const shares = {}, sum = TYPES.reduce((s, k) => s + p.types[k].share, 0); TYPES.forEach(k => shares[k] = p.types[k].share / sum);
    const max = p.arrivals * peak / total / 60;
    for (let t = 0, n = 0; ; n++) {
      t += -Math.log(1 - r()) / max; if (t > days * DAY) return out;
      if (r() > HOURLY[Math.floor(hourOf(t))] / peak) continue;
      const q = rng(seed * 7919 + n * 104729), u = q(), v = q(), x = person(p, t, pickFrom(shares, u), q, v);
      if (x) out.push(x);
    }
  }

  /* opt.trace: also return where every patient was at every moment, for the playable department.
     opt.changes: things that happen part way through, as [{ t, add: { doctors, spaces, ct, gen } }], { t, surge: patients },
     { t, ctDown: hours } or { t, home: Gen Med patients who leave a day or more early }. The past is untouched, because every patient has private luck. */
  const PLACES = ['waiting', 'forDoctor', 'withDoctor', 'forScan', 'ct', 'xray', 'us', 'results', 'treatment', 'specialist', 'decision', 'social', 'bed', 'handover'];
  function run(p, opt) {
    const trace = opt.trace ? { warm: opt.warm || 14, days: opt.days || 28, step: 15, series: [], wards: {} } : null;
    const log = (x, place) => { if (trace && !x.planned) (x.log || (x.log = [])).push(now, place); };
    const warm = opt.warm || 14, stop = warm + (opt.days || 28), days = stop + 4, list = arrivals(p, days, opt.seed);
    const ev = Heap(), space = Heap(), chair = Heap(), docs = Heap();
    const scan = { ct: { n: p.ctScanners, busy: 0, q: Heap() }, xray: { n: p.xrayRooms, busy: 0, q: Heap() }, us: { n: 1, busy: 0, q: Heap() } };
    const ward = {}; WARDS.forEach(k => ward[k] = { used: 0, stuck: 0, q: [], sumUsed: 0, sumStuck: 0, waits: [], n: 0 });
    const inWard = [];                                            // Gen Med patients, kept only so a player can send some home
    let id = 0, used = 0, chairs = 0, busy = 0, now = 0, samples = 0, cancelled = 0;
    const seen = [], queue = Array(24).fill(0), full = Array(24).fill(0), board = Array(24).fill(0);
    let boarding = 0;
    const add = (t, f, a) => ev.push([t, ++id, f, a]);
    const mark = (x, stage) => { x.s[stage] += now - x.at; x.at = now; };

    // Ward bed: stay until ready, perhaps stuck, then leave at a normal discharge time.
    function occupy(k, w, part) {
      const y = p.wards[k], b = ward[k]; b.used++;
      const ready = now + y.stay * w[0] * DAY * (part || 1), st = w[1] * 100 < y.stuck;
      const free = ready + (st ? y.stuckDays * w[2] * DAY : 0);
      const out = leaves(p, k, free, w[3], w[4], w[5]), v = { out, gone: false, stuck: false };
      if (trace && k === 'gen') inWard.push(v);
      if (st) add(ready, () => { if (!v.gone) { b.stuck++; v.stuck = true; } });
      add(out, () => { if (!v.gone) { v.gone = true; if (v.stuck) b.stuck--; b.used--; fill(k); } });
    }
    function give(k, x) {
      if (x.planned) { occupy(k, x.w); return; }
      x.to = k; log(x, 13); occupy(k, x.w); mark(x, BED); if (x.t >= warm * DAY && x.t < stop * DAY) ward[x.ward].waits.push(x.s[BED]);
      add(now + p.transferMins * x.fx, () => { mark(x, TRANSFER); boarding--; leave(x); });
    }
    function fill(k) { const b = ward[k]; while (b.q.length && b.used < p.wards[k].beds) give(k, b.q.shift()); }
    function overflow() {                                         // long waiters may use a free bed on another ward
      const pool = ['gen', 'spec', 'surg'];
      for (const k of pool) for (let i = 0; i < ward[k].q.length; i++) {
        const x = ward[k].q[i]; if (x.planned || now - x.asked < p.outlierHours * 60) continue;
        const o = pool.find(j => j !== k && ward[j].used < p.wards[j].beds && !ward[j].q.length);
        if (!o) return; ward[k].q.splice(i--, 1); give(o, x);
      }
    }
    function leave(x) { if (x.chair) chairs--; else used--; x.end = now; if (x.t >= warm * DAY && x.t < stop * DAY) seen.push(x); assign(); }

    function assign() {
      while (chair.size() && chairs < p.chairs) { const x = chair.pop()[2]; chairs++; x.chair = true; mark(x, SPACE); log(x, 1); docs.push([x.c, ++id, x]); }
      while (space.size() && used < p.spaces) { const x = space.pop()[2]; used++; mark(x, SPACE); log(x, 1); docs.push([x.c, ++id, x]); }
      while (docs.size() && busy < onDuty(p, now)) {
        const x = docs.pop()[2]; busy++; mark(x, DOCTOR); log(x, 2);
        if (x.start < 0) { x.start = now; add(now + x.doc * .6, () => { busy--; mark(x, CARE); tests(x); }); }
        else add(now + x.doc * .4, () => { busy--; mark(x, CARE); decide(x); });
      }
    }
    const where = x => log(x, x.on.length ? { ct: 4, xray: 5, us: 6 }[x.on[0]] : x.queued ? 3 : 7);
    function scanNext(k) {
      const m = scan[k]; while (m.q.size() && m.busy < m.n) {
        const [, , x, done] = m.q.pop(); m.busy++; if (trace) { x.on.push(k); x.queued--; where(x); }
        const mins = (k === 'ct' ? p.ctMins / (1 - p.ctOther / 100) : k === 'xray' ? p.xrayMins : p.usMins) * x.fi ** .5;
        add(now + mins, () => { m.busy--; if (trace) { x.on.splice(x.on.indexOf(k), 1); where(x); } scanNext(k); add(now + { ct: p.ctReport, xray: p.xrayReport, us: p.usReport }[k] * x.fi, done); });
      }
    }
    function tests(x) {
      let left = 1, last = TREAT; const from = now; if (trace) { x.on = []; x.queued = 0; if (x.bloods) log(x, 7); }
      const done = k => { left--; if (k !== undefined) last = k; if (!left) { if (now > from) mark(x, last); treat(x); } };
      if (x.bloods) { left++; const start = x.early ? x.t + 15 : now; add(Math.max(now, start + p.bloodMins * x.fb), () => done(BLOODS)); }
      const h = hourOf(now), us = x.us && h >= p.usOpen && h < p.usClose, ct = x.ct || (x.us && !us);   // ultrasound out of hours becomes CT
      for (const k of ['ct', 'xray', 'us']) if (k === 'ct' ? ct : k === 'us' ? us : x.xray) { left++; scan[k].q.push([x.c, ++id, x, () => done(IMAGING)]); if (trace) { x.queued++; where(x); } scanNext(k); }
      done();
    }
    function treat(x) {
      log(x, 8);
      add(now + p.treatMins * x.ft * (x.admitted ? .7 : 1), () => {
        mark(x, TREAT); log(x, x.spec ? 9 : 10); if (!x.spec) { docs.push([x.c + .5, ++id, x]); return assign(); }
        const h = hourOf(now), night = h < 8 || h >= 18;
        add(now + (x.type === 'mental' ? p.psychMins : p.specMins) * (night ? p.specNight : 1) * x.fs, () => { mark(x, SPECIALIST); log(x, 10); docs.push([x.c + .5, ++id, x]); assign(); });
      });
    }
    function decide(x) {
      if (x.admitted) { boarding++; x.asked = now; log(x, 12); ward[x.ward].q.push(x); fill(x.ward); assign(); }
      else if (x.social) log(x, 11), add(socialDone(p, now, p.socialMins * x.fw), () => { mark(x, SOCIAL); leave(x); });
      else leave(x);
    }

    // Events known in advance sit in a sorted list, which keeps the live queue of events short and quick.
    const known = [], plan = (t, f) => known.push([t, ++id, f]);
    // Start with wards nearly full, part way through each stay.
    // Every ward patient has a private random stream too, so adding beds to one ward does not change luck elsewhere.
    WARDS.forEach((k, j) => { const n = Math.round(p.wards[k].beds * .93); for (let i = 0; i < n; i++) { const r = rng(opt.seed * 6151 + j * 100003 + i * 7), w = [spread(r, .75), r(), spread(r, .9), r(), r(), r()]; occupy(k, w, r()); } });
    const arrive = x => plan(x.t, () => { if (x.c === 0) { used++; mark(x, SPACE); log(x, 1); docs.push([0, ++id, x]); } else log(x, 0), (x.quick && p.chairs ? chair : space).push([x.c, ++id, x]); assign(); });
    list.forEach(arrive);
    // Planned admissions: surgical on weekdays from 7 am, others any day. Cancelled if no bed by that evening.
    for (const k of WARDS) for (let d = 0; d < days; d++) {
      const r = rng(opt.seed * 3571 + WARDS.indexOf(k) * 50021 + d * 31), week = k === 'surg' ? (d % 7 > 4 ? 0 : 1.4) : 1; let m = p.wards[k].planned * week, n = 0; const L = Math.exp(-m); for (let u = r(); u > L; u *= r()) n++;
      for (let i = 0; i < n; i++) {
        const x = { planned: true, w: [spread(r, .75), r(), spread(r, .9), r(), r(), r()] };
        plan(d * DAY + (k === 'surg' ? 420 + r() * 420 : 480 + r() * 600), () => { x.asked = now; ward[k].q.push(x); fill(k); });
        plan(d * DAY + 1140, () => { const j = ward[k].q.indexOf(x); if (j >= 0) { ward[k].q.splice(j, 1); if (d >= warm && d < stop) cancelled++; } });
      }
    }
    for (let d = 0; d <= days; d++) for (const s of [p.dayStart, p.eveningStart, p.nightStart]) plan(d * DAY + s * 60 + .001, assign);
    for (let h = 0; h < days * 24; h++) plan(h * 60 + 30, () => {
      overflow(); if (now < warm * DAY || now >= stop * DAY) return;
      const i = Math.floor(hourOf(now)); samples++; queue[i] += space.size() + chair.size(); full[i] += used + chairs; board[i] += boarding;
      WARDS.forEach(k => { ward[k].sumUsed += ward[k].used; ward[k].sumStuck += ward[k].stuck; });
    });

    if (trace) for (let m = trace.warm * DAY; m <= stop * DAY; m += trace.step) plan(m, () => {
      trace.series.push([space.size() + chair.size(), used + chairs, boarding, busy, onDuty(p, now), scan.ct.q.size(), ...WARDS.flatMap(k => [ward[k].used, ward[k].stuck, ward[k].q.filter(x => !x.planned).length])]);
    });
    (opt.changes || []).forEach((c, n) => {
      if (c.surge) for (let i = 0; i < c.surge; i++) {              // a coach crash: mostly injuries over the next 45 minutes
        const q = rng(opt.seed * 977 + n * 7001 + i * 131), x = person(p, c.t + 1 + q() * 45, q() < .8 ? 'injury' : 'chest', q, 1); x.extra = true; list.push(x); arrive(x);
      }
      plan(c.t, () => {
        const a = c.add; if (c.set) p = merge(p, c.set);
        if (a) p = merge(p, { day: Math.max(1, p.day + (a.doctors || 0)), evening: Math.max(1, p.evening + (a.doctors || 0)), night: Math.max(1, p.night + (a.doctors || 0)), spaces: Math.max(1, p.spaces + (a.spaces || 0)), ctScanners: Math.max(0, p.ctScanners + (a.ct || 0)), wards: { gen: { beds: Math.max(1, p.wards.gen.beds + (a.gen || 0)) } } });
        if (c.home) inWard.filter(v => !v.gone && !v.stuck && v.out > now + DAY).sort((a, b) => a.out - b.out).slice(0, c.home).forEach(v => { v.gone = true; ward.gen.used--; });
        if (c.ctDown) { scan.ct.n = 0; add(now + c.ctDown * 60, () => { scan.ct.n = p.ctScanners; scanNext('ct'); }); } else if (a && a.ct) scan.ct.n = p.ctScanners;
        scanNext('ct'); WARDS.forEach(fill); assign();
      });
    });

    known.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    for (let i = 0; ;) {
      const k = known[i], h = ev.peek(); if (!k && !h) break;
      const e = !h || (k && k[0] <= h[0]) ? (i++, k) : ev.pop(); now = e[0]; if (now > days * DAY) break; e[2]();
    }

    if (trace) {
      const from = trace.warm * DAY, to = stop * DAY;
      trace.patients = list.filter(x => x.log && x.t < to && (!x.end || x.end > from)).map(x => ({ t: x.t, end: x.end || Infinity, type: x.type, c: x.c, admitted: x.admitted, ward: x.ward, to: x.to, chair: x.chair, extra: !!x.extra, log: x.log }));
      return trace;
    }

    const mean = (a, f) => { if (!a.length) return 0; let s = 0; for (const x of a) s += f(x); return s / a.length; };
    const stay = x => x.end - x.t, wait = x => x.start - x.t, adm = seen.filter(x => x.admitted), home = seen.filter(x => !x.admitted), n = stop - warm;
    const zero = () => Array(10).fill(0), sum = { home: zero(), adm: zero() }, by = {}; TYPES.forEach(k => by[k] = { n: 0, stay: 0, stage: zero() });
    for (const x of seen) { const g = x.admitted ? sum.adm : sum.home, b = by[x.type]; b.n++; b.stay += stay(x); for (let i = 0; i < 10; i++) { g[i] += x.s[i]; b.stage[i] += x.s[i]; } }
    TYPES.forEach(k => { const b = by[k], m = b.n || 1; b.stay /= m; b.stage = b.stage.map(v => v / m); b.n /= n; });
    // 'wait' and 'stayHome' use fixed mixes, so sending some patients elsewhere cannot flatter the average.
    let hw = 0, hs = 0; TYPES.forEach(k => { const w = p.types[k].share * (100 - p.types[k].admit), a = home.filter(x => x.type === k); if (a.length) { hw += w; hs += w * mean(a, stay); } });
    let ww = 0, ws = 0; MIX.forEach((w, c) => { const a = seen.filter(x => x.c === c); if (a.length) { ww += w; ws += w * mean(a, wait); } });
    return {
      over8: 100 * mean(adm, x => +(stay(x) > 480)), wait: ws / ww, stayHome: hs / hw, stayAdmitted: mean(adm, stay),
      home4: 100 * mean(home, x => +(stay(x) <= 240)), adm4: 100 * mean(adm, x => +(stay(x) <= 240)), onTime: 100 * mean(seen, x => +(wait(x) <= TARGET[x.c])),
      cancelled: cancelled / n * 7, boarding: board.reduce((a, b) => a + b) / samples, perDay: seen.length / n, admitRate: 100 * adm.length / seen.length,
      stageHome: sum.home.map(v => v / (home.length || 1)), stageAdm: sum.adm.map(v => v / (adm.length || 1)), by,
      queue: queue.map(v => v / n), full: full.map(v => v / n), board: board.map(v => v / n),
      wards: Object.fromEntries(WARDS.map(k => [k, { full: 100 * ward[k].sumUsed / samples / p.wards[k].beds, stuck: ward[k].sumStuck / samples, wait: mean(ward[k].waits, v => v), n: ward[k].waits.length / n }]))
    };
  }

  const T95 = [0, 12.71, 4.30, 3.18, 2.78, 2.57, 2.45, 2.36, 2.31, 2.26, 2.23, 2.20, 2.18, 2.16, 2.14, 2.13, 2.12, 2.11, 2.10, 2.09];
  function interval(v) {
    const n = v.length, m = v.reduce((a, b) => a + b, 0) / n, sd = Math.sqrt(v.reduce((s, x) => s + (x - m) ** 2, 0) / Math.max(1, n - 1)), h = n > 1 ? (T95[n - 1] || 1.96) * sd / Math.sqrt(n) : Infinity;
    return { mean: m, lo: m - h, hi: m + h };
  }
  // Average the numbers in a list of results, whatever their shape.
  function average(a) { const x = a[0]; if (typeof x === 'number') return a.reduce((s, v) => s + v, 0) / a.length; if (Array.isArray(x)) return x.map((_, i) => average(a.map(v => v[i]))); const o = {}; for (const k in x) o[k] = average(a.map(v => v[k])); return o; }

  /* Everything below takes a `pool`: a function given [{ p, seed }] that returns a promise of results in order.
     The page spreads this work over web workers. */
  const local = jobs => Promise.resolve(jobs.map(j => run(settings(j.p), j)));
  const jobs = (p, reps, from) => Array.from({ length: reps }, (_, i) => ({ p, seed: (from || 1000) + i }));

  /* Two times are rarely recorded: treatment and observation, and handover and transfer to a ward.
     Adjust both until average stays match the published ones. fit = { home, admitted } in minutes. */
  async function tune(p, fit, pool, reps) {
    let q = settings(p), m;
    for (let i = 0; ; i++) {
      m = average(await pool(jobs(q, reps || 8)));
      const dh = fit.home - m.stayHome, da = fit.admitted - m.stayAdmitted;
      if (i === 9 || (Math.abs(dh) < .012 * fit.home && Math.abs(da) < .012 * fit.admitted)) break;
      const t = Math.max(5, q.treatMins + .75 * Math.max(-60, Math.min(60, dh)));
      const x = Math.max(15, Math.min(400, q.transferMins + .85 * Math.max(-120, Math.min(120, da)) - .5 * (t - q.treatMins)));
      if (Math.abs(t - q.treatMins) < .5 && Math.abs(x - q.transferMins) < .5) break;
      q = merge(q, { treatMins: t, transferMins: x });
    }
    return { p: q, home: m.stayHome, admitted: m.stayAdmitted, wards: m.wards, full: m.full, ok: Math.abs(m.stayHome / fit.home - 1) < .05 && Math.abs(m.stayAdmitted / fit.admitted - 1) < .06 };
  }

  // Ready-made changes. Each returns only what differs from today.
  const OPTIONS = {
    gen: p => ({ wards: { gen: { beds: p.wards.gen.beds + 4 } } }),
    stuck: p => ({ wards: Object.fromEntries(WARDS.map(k => [k, { stuckDays: p.wards[k].stuckDays * .75 }])) }),
    early: p => ({ dischargeHour: Math.max(8, p.dischargeHour - 2) }),
    weekend: () => ({ weekend: 100 }),
    ssu: p => ({ wards: { ssu: { beds: p.wards.ssu.beds + 4 } } }),
    spaces: p => ({ spaces: p.spaces + 4 }),
    day: p => ({ day: p.day + 1 }), evening: p => ({ evening: p.evening + 1 }),
    ct: p => ({ ctScanners: p.ctScanners + 1 }), report: p => ({ ctReport: p.ctReport / 2 }),
    bloods: p => ({ bloodMins: Math.max(5, p.bloodMins - 20) }), triage: () => ({ triageBloods: 50 }),
    specialist: p => ({ specMins: Math.max(5, p.specMins - 30), psychMins: Math.max(5, p.psychMins - 30) }),
    social: () => ({ socialOpen: 8, socialClose: 22, socialWeekend: 1 }),
    divert: () => ({ divert: 10 })
  };
  const KEYS = ['over8', 'wait', 'stayHome', 'stayAdmitted', 'cancelled', 'boarding'];
  const difference = (a, b, k) => interval(b.map((x, i) => x[k] - a[i][k]));
  const pack = (id, set, a, b) => ({ id, set, d: Object.fromEntries(KEYS.map(k => [k, difference(a, b, k)])), runs: Object.fromEntries(KEYS.map(k => [k, b.map(x => x[k])])) });

  async function compare(p, pool, reps, ids) {
    p = settings(p); ids = ids || Object.keys(OPTIONS);
    const sets = ids.map(i => OPTIONS[i](p)), all = jobs(p, reps).concat(...sets.map(s => jobs(merge(p, s), reps))), out = await pool(all);
    const base = out.slice(0, reps);
    return { base: average(base), baseRuns: Object.fromEntries(KEYS.map(k => [k, base.map(x => x[k])])), options: ids.map((id, i) => pack(id, sets[i], base, out.slice((i + 1) * reps, (i + 2) * reps))) };
  }
  // One custom change against today.
  async function trial(p, set, pool, reps) {
    const out = await pool(jobs(settings(p), reps).concat(jobs(merge(settings(p), set), reps))), a = out.slice(0, reps), b = out.slice(reps);
    return { before: average(a), after: average(b), d: pack('mine', set, a, b).d };
  }
  /* Is a list of paired differences a real improvement (below zero)? Yes if the 95% interval is below zero, or if at least
     seven in eight runs improved. The second rule matters for waits, where one very bad month can swamp the average. */
  const better = d => interval(d).hi < 0 || (d.length >= 8 && d.filter(x => x < 0).length >= d.length * .875 && interval(d).mean < 0);
  const gains = (c, o, k) => { const d = o.runs[k].map((v, i) => v - c.baseRuns[k][i]); return -o.d[k].mean > .01 * c.base[k] && better(d); };
  // Order options for a goal. 'clear' means the leader also beats the runner-up on the same patients.
  function rank(c, key) {
    const o = c.options.slice().sort((a, b) => a.d[key].mean - b.d[key].mean), helps = gains(c, o[0], key);
    return { order: o, helps, clear: helps && better(o[0].runs[key].map((v, i) => v - o[1].runs[key][i])) };
  }
  // Would the advice survive wrong inputs? Each version is matched to the same average stays again.
  const scale = (p, f) => ({ wards: Object.fromEntries(WARDS.map(k => [k, { beds: Math.round(p.wards[k].beds * f) }])) });
  const DOUBTS = {
    doctors: p => ({ day: Math.round(p.day * .75), evening: Math.round(p.evening * .75), night: Math.round(p.night * .75) }),
    fewSpaces: p => ({ spaces: Math.round(p.spaces * .9) }), moreSpaces: p => ({ spaces: Math.round(p.spaces * 1.15) }),
    fuller: p => scale(p, .98), emptier: p => scale(p, 1.06),
    slowTests: p => ({ bloodMins: p.bloodMins * 1.3, ctReport: p.ctReport * 1.3, ctMins: p.ctMins * 1.15, specMins: p.specMins * 1.3 })
  };
  async function stress(p, fit, pool, reps, ids) {
    p = settings(p);
    return Promise.all(Object.keys(DOUBTS).map(async id => {
      const t = await tune(merge(p, DOUBTS[id](p)), fit, pool, 6); if (!t.ok) return { id, ok: false };
      const c = await compare(t.p, pool, reps, ids), first = {};
      for (const k of ['over8', 'wait', 'stayHome']) { const q = rank(c, k); first[k] = q.helps ? { id: q.order[0].id, clear: q.clear, top: q.order.slice(0, 3).map(o => o.id) } : null; }
      return { id, ok: true, first };
    }));
  }

  const api = { DEFAULTS, STAGES, PLACES, WARDS, TYPES, FIXED, MIX, HOURLY, OPTIONS, DOUBTS, KEYS, settings, merge, run, local, jobs, interval, average, difference, tune, compare, trial, rank, gains, better, stress, onDuty, socialDone };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.ED = api;
})(typeof self !== 'undefined' ? self : this);
