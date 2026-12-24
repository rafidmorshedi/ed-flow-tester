/* The playable department. Draws one simulated week from the engine's movement record (run with trace: 1).
   Everything on screen is worked out from the time alone, so it can run forwards, backwards or jump anywhere. */
window.Film = function (o) {
  'use strict';
  const E = window.ED, $ = i => document.getElementById(i), DAY = 1440, WARM = 14, FROM = WARM * DAY, TO = FROM + 7 * DAY, MOVE = .55;
  const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  const PLACE = ['Waited for a space', 'Waited for a doctor', 'With a doctor', 'Waited for a scan', 'Having a CT scan', 'Having an X-ray', 'Having an ultrasound', 'Waited for results', 'Treatment and observation', 'Waited for a specialist', 'Waited for a decision', 'Waited for somewhere safe to go', 'Waited for a ward bed', 'Handover and move to the ward'];
  // Steps of the process view: name, column, row. Waiting steps are shaded as they fill.
  const STEP = [['Waiting room', 0, 0, 1], ['Wait for a doctor', 1, 0, 1], ['With a doctor', 2, 0, 0], ['Wait for a scan', 3, 0, 1], ['In a scanner', 4, 0, 0], ['Wait for results', 4, 1, 1], ['Treat and observe', 3, 1, 0], ['Wait for specialist', 2, 1, 1], ['Doctor decides', 1, 1, 1], ['Social support', 0, 1, 1], ['Wait for a ward bed', 1, 2, 1], ['Handover', 2, 2, 0], ['Home', 0, 2, 0], ['Wards', 3, 2, 0]];
  const LINK = [[0, 1], [1, 2], [2, 3], [2, 5], [2, 6], [3, 4], [4, 5], [5, 6], [6, 7], [6, 8], [7, 8], [8, 9], [8, 10], [8, 12], [9, 12], [10, 11], [11, 13]];
  const svg = $('plan'), line = $('line'), NS = 'http://www.w3.org/2000/svg', calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  let P, B, base = null, F = null, seed = 18, changes = [], t = FROM + 6 * 60, playing = false, speed = 30, view = 0, mix = 0, L = null, pool = new Map(), who = null, job = 0, goal = null, saidAt = 0, said = '', raf = 0, last = 0, shown = true, walk = 3;
  const clock = m => { const h = Math.floor(m / 60) % 24, n = Math.floor(m % 60); return (h % 12 || 12) + ':' + String(n).padStart(2, '0') + (h < 12 ? ' am' : ' pm'); }, day = m => DAYS[Math.floor(m / DAY) % 7];
  const span = m => { m = Math.round(m); return m < 60 ? m + ' min' : Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + m % 60 + ' min' : ''); }, n1 = (n, a, b) => n + ' ' + (n === 1 ? a : b || a + 's');
  const put = (id, v) => { const e = $(id); if (e && e.textContent !== v) e.textContent = v; };

  /* ---------- turn the movement record into places, seats and flows ---------- */
  function prepare(tr) {
    const rooms = {}, take = (k, s, f) => (rooms[k] = rooms[k] || []).push([s, f]), flow = LINK.map(() => new Uint16Array(7 * 24 + 1)), ix = {}; LINK.forEach(([a, b], i) => ix[a + '-' + b] = i);
    for (const x of tr.patients) {
      const g = x.g = []; let decided = false;
      for (let i = 0; i < x.log.length; i += 2) {
        const a = x.log[i], b = i + 2 < x.log.length ? x.log[i + 2] : x.end, p = x.log[i + 1]; if (p === 10) decided = true; if (b - a < .01) continue;
        const step = p === 2 && decided ? 8 : p < 4 ? p : p < 7 ? 4 : p - 2, z = g[g.length - 1];
        if (z && z.p === p && z.step === step) z.b = b; else g.push({ a, b, p, step });
      }
      if (!g.length) continue;
      const bay = { a: Infinity, b: x.end, n: 0 }; for (const s of g) { if (!s.p) { take('seat', s, 'n'); s.room = 'seat'; } else { bay.a = Math.min(bay.a, s.a); if (s.p > 3 && s.p < 7) { s.room = 'scan' + s.p; take(s.room, s, 'n'); } else { s.room = x.chair ? 'chair' : 'bay'; s.bay = bay; } } take('step' + s.step, s, 'm'); }
      if (bay.a < Infinity) take(x.chair ? 'chair' : 'bay', bay, 'n');
      for (let i = 0; i < g.length; i++) { const to = i + 1 < g.length ? g[i + 1].step : x.admitted ? 13 : 12, k = ix[g[i].step + '-' + to], h = Math.floor((g[i].b - FROM) / 60); if (k !== undefined && h >= 0 && h < 169) flow[k][h]++; }
    }
    const size = {};
    for (const k in rooms) { const free = []; for (const [s, f] of rooms[k].sort((p, q) => p[0].a - q[0].a)) { let i = 0; while (i < free.length && free[i] > s.a) i++; free[i] = s.b; s[f] = i; } size[k] = free.length; }
    tr.patients = tr.patients.filter(x => x.g.length); tr.flow = flow; tr.size = size; return tr;
  }
  const row = m => F.series[Math.max(0, Math.min(F.series.length - 1, Math.floor((m - FROM) / F.step)))];
  // The settings in force at a moment, after any changes made so far.
  function inForce(m) { const v = { doctors: 0, spaces: P.spaces, ct: P.ctScanners, gen: P.wards.gen.beds }; for (const c of changes) if (c.t <= m + .01 && c.add) for (const k in c.add) v[k] += c.add[k]; v.ctOut = changes.some(c => c.ctDown && c.t <= m + .01 && m < c.t + c.ctDown * 60); return v; }

  /* ---------- drawing ---------- */
  const el = (n, a, p) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); if (p) p.appendChild(e); return e; };
  const grid = (r, n) => { let best = null; for (let c = 1; c <= n; c++) { const q = Math.ceil(n / c), s = Math.min(r.w / c, r.h / q); if (!best || s > best.s) best = { s, c, q }; } const w = Math.min(r.w / best.c, best.s * 1.35), h = Math.min(r.h / best.q, best.s * 1.35); return i => { const c = i % best.c, q = Math.floor(i / best.c); return { x: r.x + (c + .5) * w, y: r.y + (q + .5) * h, w, h, k: Math.min(1.25, Math.min(w, h) * .82 / 24) }; }; };
  function layout() {
    const W = Math.max(300, Math.round(svg.clientWidth)), wide = W >= 700, H = wide ? 520 : 530, g = 8, R = {};
    if (wide) {
      const a = Math.round(W * .2), c = Math.round(W * .25), b = W - a - c - 2 * g, bx = a + g, low = 372;
      R.seat = { x: 0, y: 0, w: a, h: 440 }; R.door = { x: 0, y: 440 + g, w: a, h: H - 440 - g }; R.bay = { x: bx, y: 0, w: b, h: low - g };
      const cw = b * .4, sw = (b - cw - 3 * g) / 3; R.chair = { x: bx, y: low, w: cw, h: H - low }; [4, 5, 6].forEach((k, i) => R['scan' + k] = { x: bx + cw + g + i * (sw + g), y: low, w: sw, h: H - low }); R.ward = { x: W - c, y: 0, w: c, h: H };
    } else {
      R.seat = { x: 0, y: 0, w: W - 74 - g, h: 100 }; R.door = { x: W - 74, y: 0, w: 74, h: 100 }; R.bay = { x: 0, y: 108, w: W, h: 182 };
      const cw = W * .37, sw = (W - cw - 3 * g) / 3, y = 298; R.chair = { x: 0, y, w: cw, h: 74 }; [4, 5, 6].forEach((k, i) => R['scan' + k] = { x: cw + g + i * (sw + g), y, w: sw, h: 74 }); R.ward = { x: 0, y: 380, w: W, h: 150 };
    }
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.style.height = H + 'px'; svg.textContent = ''; pool.clear();
    const gf = el('g', {}, svg), gp = el('g', {}, svg), people = el('g', {}, svg), T = {}, box = {}, cell = {}, now = inForce(TO), v0 = Math.max(P.spaces, now.spaces);
    const text = (p, x, y, s, a, c) => { const e = el('text', { x, y, 'text-anchor': a || 'start', class: c || '' }, p); e.textContent = s; return e; };
    const room = (k, name) => { const r = R[k]; box[k] = el('rect', { x: r.x + 1, y: r.y + 1, width: r.w - 2, height: r.h - 2, class: 'room' }, gf); if (name) text(gf, r.x + 9, r.y + 19, name); T[k] = text(gf, r.x + r.w - 9, r.y + 19, '', 'end', 'num'); return { x: r.x + 6, y: r.y + 27, w: r.w - 12, h: r.h - 33 }; };
    const seats = room('seat', wide ? 'Waiting room' : 'Waiting room'); cell.seat = grid(seats, Math.max(wide ? 40 : 30, F ? F.size.seat || 0 : 0));
    room('door', 'Way in'); text(gf, R.door.x + 9, R.door.y + 38, 'and out'); el('path', { d: `M${R.door.x + R.door.w / 2 - 14},${R.door.y + R.door.h - 5}v-22a14 14 0 0 1 28 0v22`, class: 'arch' }, gf);
    const nb = Math.max(v0, F ? F.size.bay || 0 : 0), bays = room('bay', 'Treatment spaces'); cell.bay = grid(bays, nb); const bayEl = [];
    for (let i = 0; i < nb; i++) { const c = cell.bay(i), w = c.w - 4, h = c.h - 4; bayEl.push(el('path', { d: `M${c.x - w / 2},${c.y + h / 2}v${-h}h${w}v${h}`, class: 'bay' }, gf)); }
    const chairs = room('chair', wide ? 'Fast-track chairs' : 'Chairs'); cell.chair = grid(chairs, Math.max(1, P.chairs, F ? F.size.chair || 0 : 0)); for (let i = 0; i < P.chairs; i++) { const c = cell.chair(i); el('path', { d: `M${c.x - c.w / 2 + 3},${c.y + c.h / 2 - 2}h${c.w - 6}`, class: 'bay' }, gf); }
    [[4, 'CT'], [5, 'X-ray'], [6, wide ? 'Ultrasound' : 'Ultra.']].forEach(([k, n]) => { const r = room('scan' + k, n), q = Math.max(1, F ? F.size['scan' + k] || 1 : 1); if (k === 4) T.ctq = text(gf, R.scan4.x + 9, R.scan4.y + R.scan4.h - 9, '', 'start', 'sub'); cell['scan' + k] = grid({ x: r.x, y: r.y, w: r.w, h: r.h - (wide ? 18 : 14) }, q); });
    const wr = R.ward, wh = wr.h / 7, ward = E.WARDS.map((k, i) => { const y = wr.y + i * wh, h = wh - (wide ? 6 : 3), x = wr.x, w = wr.w, e = {}; e.back = el('rect', { x: x + 1, y: y + 1, width: w - 2, height: h - 2, class: 'room' }, gf); e.fill = el('rect', { x: x + 1, y: y + 1, width: 0, height: h - 2, class: 'full' }, gf); e.stuck = el('rect', { x, y: y + 1, width: 0, height: h - 2, class: 'stuck' }, gf); const ty = wide ? y + 21 : y + h / 2 + 4.5; e.n = text(gf, x + 9, ty, o.wards[k]); e.v = text(gf, x + w - 9, ty, '', 'end', 'num'); e.q = wide ? text(gf, x + 9, y + 42, '', 'start', 'sub') : e.n; e.x = x + 1; e.w = w - 2; e.at = { x: x + w / 2, y: y + h / 2, k: .7 }; return e; });

    // Process view: five columns, three rows.
    const cg = wide ? 30 : 10, rg = 34, cw = (W - 4 * cg) / 5, ch = (H - 2 * rg) / 3, at = i => { const s = STEP[i]; return { x: s[1] * (cw + cg), y: s[2] * (ch + rg), w: i === 13 ? 2 * cw + cg : cw, h: ch }; };
    const mid = i => { const r = at(i); return { l: r.x, r: r.x + r.w, t: r.y, b: r.y + r.h, x: r.x + r.w / 2, y: r.y + 34 }; }, links = LINK.map(([a, b]) => {
      const A = mid(a), Z = mid(b), k = a + '-' + b; let d;
      if (k === '2-5') d = `M${A.x + cw * .3},${A.b}V${A.b + rg * .32}H${Z.x - cw * .2}V${Z.t}`; else if (k === '2-6') d = `M${A.x},${A.b}V${A.b + rg * .64}H${Z.x}V${Z.t}`;
      else if (k === '6-8') d = `M${A.x},${A.b}V${A.b + rg * .5}H${Z.x + cw * .3}V${Z.b}`; else if (k === '8-12') d = `M${Z.r + cg / 2 + cw * .12},${A.b}V${A.b + rg * .5}H${Z.x + cw * .25}V${Z.t}`;
      else if (STEP[a][2] !== STEP[b][2]) d = `M${b === 12 ? A.x - cw * .1 : A.x + (b === 5 ? cw * .2 : 0)},${A.b}V${Z.t}`; else d = STEP[a][1] < STEP[b][1] ? `M${A.r},${A.y}H${Z.l}` : `M${A.l},${A.y}H${Z.r}`;
      return el('path', { d, class: 'link', 'marker-end': 'url(#tip)' }, gp);
    });
    const step = STEP.map(([name], i) => {
      const r = at(i), e = {}; e.box = el('rect', { x: r.x + 1, y: r.y + 1, width: r.w - 2, height: r.h - 2, class: 'room solid' }, gp); e.heat = el('rect', { x: r.x + 1, y: r.y + 1, width: r.w - 2, height: r.h - 2, class: 'heat', opacity: 0 }, gp);
      const max = Math.max(6, Math.floor((r.w - 10) / 7.1)), out = ['']; for (const w of name.split(' ')) { const z = out[out.length - 1]; if ((z + ' ' + w).trim().length > max) out.push(w); else out[out.length - 1] = (z + ' ' + w).trim(); }
      out.filter(Boolean).forEach((s, j) => text(gp, r.x + (wide ? 6 : 4), r.y + 18 + j * 15, s, 'start', 'lab')); const top = 18 + out.filter(Boolean).length * 15 + 12; e.v = text(gp, r.x + 6, r.y + top, '', 'start', 'num');
      e.cell = grid({ x: r.x + 4, y: r.y + top + 5, w: r.w - 8, h: r.h - top - 9 }, Math.max(12, F ? F.size['step' + i] || 0 : 0)); e.at = { x: r.x + r.w / 2, y: r.y + r.h - 26, k: .7 }; return e;
    });
    { const r = at(13), y0 = r.y + 56, h = (r.h - 62) / 7; step.bars = E.WARDS.map((k, i) => { el('rect', { x: r.x + 6, y: y0 + i * h, width: r.w - 12, height: h - 3, class: 'room' }, gp); return { e: el('rect', { x: r.x + 6, y: y0 + i * h, width: 0, height: h - 3, class: 'full' }, gp), w: r.w - 12, at: { x: r.x + r.w / 2, y: y0 + (i + .5) * h, k: .6 } }; }); const d = at(12); el('path', { d: `M${d.x + d.w / 2 - 14},${d.y + d.h - 8}v-24a14 14 0 0 1 28 0v24`, class: 'arch' }, gp); }
    const D = R.door; L = { W, H, gf, gp, people, T, box, cell, ward, bayEl, step, links, door: { x: D.x + D.w / 2, y: D.y + D.h - 16, k: .8 } }; ring = el('circle', { r: 17, class: 'ring' }, svg); drawLine();
  }
  let ring = null;
  const placeF = (x, s) => s.bay ? L.cell[s.room](s.bay.n) : L.cell[s.room](s.n), placeP = s => L.step[s.step].cell(s.m), outF = x => x.admitted && x.to ? L.ward[E.WARDS.indexOf(x.to)].at : L.door, outP = x => x.admitted && x.to ? L.step.bars[E.WARDS.indexOf(x.to)].at : L.step[12].at;
  const ease = u => u < .5 ? 2 * u * u : 1 - 2 * (1 - u) * (1 - u), mixp = (a, b, u) => ({ x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u, k: a.k + (b.k - a.k) * u });
  const KIND = p => p === 12 || p === 13 ? 'bed' : p === 2 || p === 8 || (p > 3 && p < 7) ? 'care' : 'wait';

  function paint() {
    if (!F || !L) return; const mv = walk, live = new Set(), n = Array(14).fill(0), cut = Math.min(t, TO - .01);
    L.gf.setAttribute('opacity', 1 - mix); L.gp.setAttribute('opacity', mix); L.gf.style.display = mix > .98 ? 'none' : ''; L.gp.style.display = mix < .02 ? 'none' : '';
    for (const x of F.patients) {
      if (cut < x.t || cut >= x.end + mv) continue; let i = x.g.length - 1; while (i > 0 && x.g[i].a > cut) i--;
      const s = x.g[i], gone = cut >= x.end, prev = i ? x.g[i - 1] : null, len = Math.min(mv, Math.max(1, (gone ? mv : s.b - s.a) * .8)), u = ease(Math.min(1, Math.max(0, (cut - (gone ? x.end : s.a)) / len)));
      if (!gone) n[s.step]++;
      let a, b; const f = () => gone ? mixp(placeF(x, s), outF(x), u) : u === 1 ? placeF(x, s) : mixp(prev ? placeF(x, prev) : L.door, placeF(x, s), u), q = () => gone ? mixp(placeP(s), outP(x), u) : u === 1 ? placeP(s) : mixp(prev ? placeP(prev) : { x: L.step[0].at.x, y: -14, k: .7 }, placeP(s), u);
      if (mix < 1) a = f(); if (mix > 0) b = q(); const z = a && b ? mixp(a, b, ease(mix)) : a || b; live.add(x); x.xy = z;
      let e = pool.get(x); if (!e) { e = el('path', { d: 'M0-11a4.6 4.6 0 1 1 0 9.2a4.6 4.6 0 0 1 0-9.2ZM-7.5 10.5v-3.5a7.5 7.5 0 0 1 15 0v3.5Z' }, L.people); pool.set(x, e); }
      const c = 'p ' + (gone ? 'care' : KIND(s.p)) + (cut - x.t > 480 ? ' long' : ''); if (e.c !== c) { e.setAttribute('class', c); e.c = c; }
      const m = `translate(${z.x.toFixed(1)} ${z.y.toFixed(1)}) scale(${z.k.toFixed(2)})`; if (e.m !== m) { e.setAttribute('transform', m); e.m = m; }
    }
    for (const [x, e] of pool) if (!live.has(x)) { e.remove(); pool.delete(x); }
    const on = who && live.has(who); ring.style.display = on ? '' : 'none'; if (on) { ring.setAttribute('cx', who.xy.x); ring.setAttribute('cy', who.xy.y); }
    const r = row(cut), v = inForce(cut), chairN = F.patients.reduce((c, x) => c + (x.chair && cut >= x.t && cut < x.end && x.g[0] && !(x.g[0].p === 0 && cut < x.g[0].b)), 0), inside = n.slice(1, 12).reduce((a, b) => a + b, 0), bays = inside - chairN, T = L.T, set = (e, s) => { if (e.s !== s) { e.textContent = s; e.s = s; } }, cls = (e, c) => { if (e.k !== c) { e.setAttribute('class', c); e.k = c; } };
    const J = jam({ w: n[0], bays, chairs: chairN, doc: n[1], scan: n[3], bed: n[10], move: n[11], r, v });
    set(T.seat, String(n[0])); set(T.bay, bays + ' of ' + v.spaces); set(T.chair, chairN + ' of ' + P.chairs); set(T.ctq, v.ctOut ? 'Broken' : r[5] ? r[5] + ' waiting' : '');
    cls(L.box.seat, 'room' + (n[0] > 9 ? ' crowd2' : n[0] > 2 ? ' crowd' : '')); cls(L.box.bay, 'room' + (J.at === 'bay' ? ' jam' : '')); cls(L.box.chair, 'room' + (J.at === 'chair' ? ' jam' : '')); cls(L.box.scan4, 'room' + (J.at === 'ct' || v.ctOut ? ' jam' : ''));
    L.bayEl.forEach((e, i) => cls(e, i < v.spaces ? 'bay' : 'bay off'));
    let used = 0, beds = 0; E.WARDS.forEach((k, i) => { const e = L.ward[i], u = r[6 + 3 * i], st = r[7 + 3 * i], q = r[8 + 3 * i], b = k === 'gen' ? v.gen : P.wards[k].beds, f = Math.min(1, u / b), s = Math.min(f, st / b); used += u; beds += b; e.fill.setAttribute('width', e.w * f); e.stuck.setAttribute('x', e.x + e.w * (f - s)); e.stuck.setAttribute('width', e.w * s); set(e.v, u + ' of ' + b); if (e.q === e.n) set(e.n, o.wards[k] + (q ? ': ' + q + ' waiting' : '')); else set(e.q, (q ? q + ' waiting in the ED' : '') + (q && st ? ', ' : '') + (st ? st + ' stuck' : '')); cls(e.back, 'room' + (J.ward === k ? ' jam' : '')); const w = L.step.bars[i]; w.e.setAttribute('width', w.w * f); });
    L.step.forEach((e, i) => { set(e.v, i === 13 ? Math.round(100 * used / beds) + '% full' : i === 12 ? '' : String(n[i])); if (STEP[i][3]) e.heat.setAttribute('opacity', Math.min(1, n[i] / 14).toFixed(2)); });
    if (mix > 0) { const h = Math.floor((cut - FROM) / 60); L.links.forEach((e, i) => { let c = 0; for (let j = Math.max(0, h - 2); j <= h; j++) c += F.flow[i][j]; const w = (1.5 + Math.min(7, c * .22)).toFixed(1); if (e.s !== w) { e.style.strokeWidth = w; e.s = w; } }); }
    put('when', day(cut) + ' ' + clock(cut)); const wall = performance.now(), key = J.head + J.body; if (said !== key && (!playing || J.head !== $('jam').textContent && wall - saidAt > 900 || wall - saidAt > 2200)) { said = key; saidAt = wall; put('jam', J.head); put('why', J.body); }
    const long = Math.max(0, ...F.patients.map(x => cut >= x.t && cut < x.end && x.g[0].p === 0 && cut < x.g[0].b ? cut - x.t : 0));
    put('q1', String(n[0])); put('q2', long ? span(long) : 'None'); put('q3', String(n[10] + n[11])); put('q4', r[3] + ' of ' + r[4]);
    ['doctors', 'spaces', 'ct', 'gen'].forEach(k => put('v-' + k, k === 'doctors' ? (v.doctors > 0 ? '+' : '') + v.doctors : String(v[k])));
    const p = (cut - FROM) / (TO - FROM); $('head').style.left = p * 100 + '%'; const sl = $('seek'); if (document.activeElement !== sl || playing) sl.value = Math.round((cut - FROM) / 15); sl.setAttribute('aria-valuetext', day(cut) + ' ' + clock(cut)); story(cut);
  }
  // Say in words what is holding people up right now.
  function jam({ w, bays, chairs, doc, scan, bed, move, r, v }) {
    let k = E.WARDS[0], q = -1; E.WARDS.forEach((x, i) => { if (r[8 + 3 * i] > q) { q = r[8 + 3 * i]; k = x; } }); const i = E.WARDS.indexOf(k), beds = k === 'gen' ? v.gen : P.wards[k].beds, st = r[7 + 3 * i], full = bays >= v.spaces - 1, name = o.wards[k];
    const wardLine = q > 0 ? ` ${name} has ${r[6 + 3 * i]} patients in ${beds} beds` + (st > 1 ? `, and ${st} of them are well enough to leave but have nowhere suitable to go.` : '.') : '';
    if (w > 2 && full && bed >= v.spaces * .15) return { head: 'Ward beds are causing the queue', body: `${n1(bed, 'patient')} in treatment spaces are waiting for a ward bed. That leaves no room for the ${w} people in the waiting room.${wardLine}`, ward: k, at: 'bay' };
    if (w > 2 && full) return { head: 'The treatment spaces are full', body: `${w} people are in the waiting room and all ${v.spaces} spaces are taken. Most patients inside are having tests or treatment.` + (bed + move ? ` ${bed + move} ${bed + move === 1 ? 'is' : 'are'} waiting for, or moving to, a ward.` : ''), at: 'bay' };
    if (doc > 3 && r[3] >= r[4]) return { head: 'Doctors are the hold-up', body: `All ${r[4]} doctors on duty are busy, and ${doc} patients in a space or chair have not seen one yet.`, at: 'doc' };
    if (scan > 4) return { head: 'Scans are the hold-up', body: `${scan} patients are waiting for a scanner.` + (v.ctOut ? ' The CT scanner is out of action.' : '') + ' They keep their treatment space while they wait.', at: 'ct' };
    if (w > 0 && chairs >= P.chairs && P.chairs) return { head: 'Fast track is full', body: `Minor injuries and illnesses use the ${P.chairs} fast-track chairs. ${w === 1 ? '1 person is' : w + ' people are'} waiting, though treatment spaces may be free.`, at: 'chair' };
    if (bed > 4) return { head: 'Pressure is building from the wards', body: `${bed} patients are waiting for a ward bed, but ${Math.max(0, v.spaces - bays)} spaces are still free, so new arrivals are not held up yet.${wardLine}`, ward: k };
    return { head: 'Patients are moving freely', body: `${Math.max(0, v.spaces - bays)} of ${v.spaces} spaces are free and ${r[3]} of ${r[4]} doctors are busy.` + (bed ? ` ${n1(bed, 'patient')} ${bed === 1 ? 'is' : 'are'} waiting for a ward bed.` : '') };
  }
  function story(cut) {
    const c = $('story'); if (!who) { c.hidden = true; return; } const x = who, k = x.g.filter(s => s.a <= cut).length + '|' + (cut >= x.end) + '|' + Math.floor(cut / 5) + x.t; if (c.k === k) return; c.k = k; c.hidden = false;
    put('s-name', o.types[x.type]); put('s-sub', `Arrived ${day(x.t)} ${clock(x.t)}. Urgency ${x.c + 1} of 5, where 1 is most urgent.${x.extra ? ' Came from the coach crash.' : ''}`);
    const list = $('s-list'); list.textContent = ''; if (cut < x.t) { const li = document.createElement('li'); li.textContent = 'Not here yet at this time.'; list.append(li); return; }
    for (const s of x.g) { if (s.a > cut) break; const li = document.createElement('li'), b = document.createElement('b'); b.textContent = span(Math.min(cut, s.b) - s.a); li.append(PLACE[s.p] + (s.p === 12 ? ` (${o.wards[x.ward]})` : '') + ': ', b, cut < s.b ? ' so far' : ''); if (KIND(s.p) !== 'care') li.className = KIND(s.p); list.append(li); }
    const li = document.createElement('li'); li.textContent = cut >= x.end ? (x.admitted ? `Moved to ${o.wards[x.to]} after ` : 'Went home after ') + span(x.end - x.t) + '.' : `Here for ${span(cut - x.t)} so far.`; li.style.fontWeight = 600; list.append(li);
  }

  /* ---------- timeline ---------- */
  function drawLine() {
    if (!F) return; const W = Math.max(200, line.clientWidth), H = line.clientHeight || 64, S = F.series, top = Math.max(20, ...S.map(r => Math.max(r[0], r[2])), ...(changes.length || B ? base.series.map(r => r[0]) : [0])), X = i => i / (S.length - 1) * W, Y = v => H - 16 - v / top * (H - 20), path = (A, j) => A.map((r, i) => (i ? 'L' : 'M') + X(i).toFixed(1) + ',' + Y(r[j]).toFixed(1)).join('');
    line.setAttribute('viewBox', `0 0 ${W} ${H}`); line.innerHTML = `<path d="${path(S, 0)}L${W},${Y(0)}L0,${Y(0)}Z" class="lw"/><path d="${path(S, 2)}" class="lb"/>` + (changes.length || B ? `<path d="${path(base.series, 0)}" class="l0"/>` : '') + DAYS.map((d, i) => `<path d="M${i * W / 7},0V${H}" class="ld"/><text x="${i * W / 7 + 4}" y="${H - 3}">${d.slice(0, 3)}</text>`).join('') + changes.map(c => `<path d="M${(c.t - FROM) / (TO - FROM) * W},0V${H - 16}" class="lc"/>`).join('');
  }
  function moments() {
    const S = F.series, sc = S.map(r => r[0] + .3 * r[2]); let w = 24; sc.forEach((v, i) => { if (v > sc[w] && i > 40) w = i; }); let q = Math.max(0, w - 120); for (let i = q; i < w; i++) if (S[i][1] + S[i][0] < S[q][1] + S[q][0]) q = i;
    let f = q; while (f < w && S[f][0] < 3) f++; let e = w; while (e < S.length - 1 && S[e][0] > S[w][0] / 4) e++;
    [['quiet', q], ['fill', f], ['worst', w], ['ease', e]].forEach(([k, i]) => { const b = $('m-' + k), m = FROM + i * F.step; b.dataset.t = m; b.querySelector('small').textContent = day(m).slice(0, 3) + ' ' + clock(m); });
  }
  function score() {
    const s = $('score'); if (!changes.length && !B) { s.textContent = 'Nothing changed yet. Pick a busy moment, then try to clear the queue.'; return; }
    const i = changes.length ? Math.floor((Math.min(...changes.map(c => c.t)) - FROM) / F.step) : 0, sum = (A, j) => A.series.slice(i).reduce((a, r) => a + r[j], 0) * F.step / 60, top = A => Math.max(...A.series.slice(i).map(r => r[0])), a = sum(base, 0), b = sum(F, 0), c = sum(base, 2), d = sum(F, 2), f = v => Math.round(v).toLocaleString('en-AU');
    s.textContent = `${changes.length ? 'From your first change to the end of the week' : 'Over the week, with your change'}: ${f(b)} hours spent in the waiting room instead of ${f(a)}, ${f(d)} hours waiting for ward beds instead of ${f(c)}, and at most ${top(F)} people waiting at once instead of ${top(base)}.`;
  }

  /* ---------- running and changing ---------- */
  async function load(first) {
    const id = ++job; $('film').setAttribute('aria-busy', 'true'); const j = { seed, trace: 1, warm: WARM, days: 7 };
    try {
      if (first) { const r = await o.run({ ...j, p: B || P }); if (id !== job) return; base = prepare(r); }
      const plain = !changes.length && !B, r = plain ? base : prepare(await o.run({ ...j, p: P, changes })); if (id !== job) return; const key = who && [who.t, who.type]; F = r; who = key ? F.patients.find(x => x.t === key[0] && x.type === key[1]) || null : null;
      $('story').k = ''; layout(); moments(); score(); paint(); $('undo').disabled = $('wipe').disabled = !changes.length && !B; put('note', '');
    } catch (e) { console.error(e); put('note', 'The simulation could not run. Reload the page and try again.'); } $('film').removeAttribute('aria-busy');
  }
  function change(c, words) { c.t = Math.min(TO - 60, Math.round(t * 100) / 100); changes = changes.filter(x => x); const z = changes[changes.length - 1], k = c.add && Object.keys(c.add)[0]; if (k && z && z.add && k in z.add && Math.abs(z.t - c.t) < 30) { z.add[k] += c.add[k]; if (!z.add[k]) changes.pop(); } else changes.push(c); changes.sort((a, b) => a.t - b.t); put('note', words + ' from ' + day(t) + ' ' + clock(t) + '. Press play to see what follows.'); const w = words, q = load(), id = job; q.then(() => id === job && put('note', w + ' from ' + day(c.t) + ' ' + clock(c.t) + '.' + (playing ? '' : ' Press play to see what follows.'))); }
  const go = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } };   // starts the loop; tick keeps it going
  function tick() {
    const w = performance.now(), dt = Math.max(0, Math.min(.25, (w - last) / 1000)); last = w; raf = 0; let more = false;
    if (playing && shown) { t += speed * dt; if (t >= TO - 1) { t = TO - 1; play(false); } more = true; }
    if (goal !== null) { const d = goal - t; if (Math.abs(d) < .5 || calm) { t = goal; goal = null; } else { t += d * Math.min(1, dt * 7); more = true; } }
    if (mix !== view) { mix = calm ? view : view > mix ? Math.min(1, mix + dt * 1.7) : Math.max(0, mix - dt * 1.7); more = true; }
    const want = playing ? speed * MOVE : 3; if (Math.abs(want - walk) > .05) { walk = calm ? want : walk + (want - walk) * Math.min(1, dt * 7); more = true; }
    paint(); if (more && !raf) raf = requestAnimationFrame(tick);
  }
  function play(v) { playing = v; if (v) { goal = null; if (t >= TO - 2) t = FROM; } put('play', v ? 'Pause' : 'Play'); said = v ? said : ''; go(); }
  function move(m) { play(false); goal = Math.max(FROM, Math.min(TO - 1, m)); if (Math.abs(goal - t) > 180) t = goal - 180 * Math.sign(goal - t); go(); }
  const step = m => move((goal === null ? t : goal) + m);

  $('play').onclick = () => play(!playing); $('back').onclick = () => step(-60); $('fwd').onclick = () => step(60); $('back15').onclick = () => step(-15); $('fwd15').onclick = () => step(15);
  $('speed').onchange = e => { speed = +e.target.value; go(); };
  document.querySelectorAll('[name=view]').forEach(r => r.onchange = () => { view = +r.value; svg.setAttribute('aria-label', view ? 'Process view of the emergency department' : 'Floor plan of the emergency department'); go(); });
  $('moments').onclick = e => { const b = e.target.closest('[data-t]'); if (b) move(+b.dataset.t); };
  const track = $('track'), at = e => { const r = track.getBoundingClientRect(); goal = null; t = FROM + Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * (TO - FROM - 1); go(); };
  track.onpointerdown = e => { play(false); track.setPointerCapture(e.pointerId); track.on = true; at(e); }; track.onpointermove = e => { if (track.on) at(e); }; track.onpointerup = track.onpointercancel = () => { track.on = false; said = ''; go(); };
  $('seek').oninput = e => { play(false); goal = null; t = Math.min(TO - 1, FROM + e.target.value * 15); go(); };
  svg.onclick = e => { const r = svg.getBoundingClientRect(), x = (e.clientX - r.left) * L.W / r.width, y = (e.clientY - r.top) * L.H / r.height; let b = null, d = 26; for (const p of pool.keys()) { const z = Math.hypot(p.xy.x - x, p.xy.y - y); if (z < d) { d = z; b = p; } } who = b; $('story').k = ''; paint(); };
  $('longest').onclick = () => { let b = null; for (const x of F.patients) if (t >= x.t && t < x.end && (!b || x.t < b.t)) b = x; who = b; $('story').k = ''; paint(); }; $('s-close').onclick = () => { who = null; $('longest').focus(); paint(); };
  const NAME = { doctors: ['doctor on every shift', 'doctors on every shift'], spaces: ['treatment spaces', 'treatment spaces'], ct: ['CT scanner', 'CT scanners'], gen: ['Gen Med beds', 'Gen Med beds'] };
  $('levers').onclick = e => { const b = e.target.closest('[data-k]'); if (!b || !F) return; const k = b.dataset.k, d = +b.dataset.d, v = inForce(t); if (k !== 'doctors' && v[k] + d < (k === 'ct' ? 0 : 1)) return; change({ add: { [k]: d } }, `${Math.abs(d)} ${d > 0 ? 'more' : 'fewer'} ${NAME[k][Math.abs(d) > 1 ? 1 : 0]}`); };
  $('events').onclick = e => { const k = e.target.dataset.e; if (!k || !F) return; k === 'crash' ? change({ surge: 15 }, '15 extra patients arrive') : k === 'ct' ? change({ ctDown: 4 }, 'CT is out of action for 4 hours') : change({ home: 6 }, '6 Gen Med patients go home at least a day early'); };
  $('undo').onclick = () => { if (changes.length) changes.pop(); else if (B) { P = B; B = null; } load().then(() => put('note', 'Undone.')); }; $('wipe').onclick = () => { changes = []; if (B) { P = B; B = null; } load().then(() => put('note', 'Back to the hospital as it is today.')); };
  $('week').onclick = () => { seed = 1 + Math.floor(Math.random() * 9999); changes = []; who = null; load(true).then(() => put('note', 'A new week, with different patients.')); };
  document.addEventListener('keydown', e => { if (!shown || e.ctrlKey || e.metaKey || e.altKey || /INPUT|SELECT|TEXTAREA|BUTTON|SUMMARY|A/.test(e.target.tagName)) return; const d = { ArrowLeft: -15, ArrowRight: 15 }[e.key]; if (d) { e.preventDefault(); step(d); } });
  let wide = 0; const ro = new ResizeObserver(() => { const w = svg.clientWidth; if (w && w !== wide) { wide = w; if (P) { layout(); paint(); } } }); ro.observe(svg);
  const io = new IntersectionObserver(x => { shown = x[0].isIntersecting; if (shown) go(); }); io.observe(svg);
  return { load(p, before) { P = E.settings(p); B = before ? E.settings(before) : null; changes = []; who = null; return load(true); }, play, move, get state() { return { t, F, base, changes, playing, mix, pool }; } };
};
