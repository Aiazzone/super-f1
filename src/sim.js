'use strict';
// ================= fuel, tyres and pit stops =================
// Option "Benzina e gomme" (Giocabilità). When it is on, races last 10 laps: a full tank
// is not enough and the tyres wear out, so one stop is needed.
//
// The pit lane runs beside the main straight, beyond the wall on the side of the garages:
//   entry taper  -> fast lane + box lane (behind the pit wall) -> exit taper
// Inside the pit lane the car drives itself (speed limiter, stop at its box, service, out),
// for the player and the AI alike. Entering the lane is the player's choice.
const SIM_LAPS = 10;
const FUEL_START = 62;            // the cars start with fuel for about half the race, as in the refuelling era
const PIT_V = 120;                // pit lane speed limit, km/h (= px/s): the circuits are shorter than real ones
const LANE = 44;                  // pit lane width beyond the wall
const FAST = 15, BOXL = 32;       // centre of the fast lane and of the box lane, from the wall
const FUEL_LAP = 11;              // % of the tank per lap at full throttle
const TYRE_LAP = 7.5;            // % of tread per lap, before slides and lock-ups
const FUEL_FULL_T = 3, TYRE_T = .9;    // a full tank takes 3 s (linear); tyres are changed meanwhile
// ---- geometry, computed once per circuit (placeProps) ----
// the pit lane runs beside the start/finish straight, on the side where it fits best
function pitLane(tr) {
  const pref = tr.wp[tr.n - 30] >= tr.wn[tr.n - 30] ? 1 : -1;
  const pick = (A, B) => !B || (A && A.L >= B.L * .8) ? A : B;
  const best = pick(pitLaneSide(tr, pref, 1), pitLaneSide(tr, -pref, 1));
  if (best && best.L >= 80) return best;
  // tight street circuits (Monaco): ends on gentle bends are accepted rather than no pits at all
  return pick(best, pick(pitLaneSide(tr, pref, 0), pitLaneSide(tr, -pref, 0)));
}
function pitLaneSide(tr, s, strict) {
  const N = tr.n, W = i => wallAt(tr, i, s);
  const P = (i, d) => [tr.x[i] + tr.nx[i] * s * d, tr.y[i] + tr.ny[i] * s * d];
  const ok = i => {
    i = ((i % N) + N) % N; const j = (i + 1) % N, a = P(i, W(i) + LANE + 6), b = P(j, W(j) + LANE + 6);
    if ((b[0] - a[0]) * tr.tx[i] + (b[1] - a[1]) * tr.ty[i] < tr.sp * .6) return false;        // the lane would fold
    const k = nearestIdx(tr, a[0], a[1], W(i) + LANE + 30); if (k < 0) return true;
    const d = Math.abs(((k - i) % N + N + N / 2) % N - N / 2); return d < 12;                    // no other part of the track nearby
  };
  let back = 0, fwd = 0;
  while (back < 130 && ok(-back - 1)) back++;
  while (fwd < 110 && ok(fwd + 1)) fwd++;
  // the lane must leave and join the track where it is straight (radius over 250 px), never in
  // a corner: there a car coming out could not get back onto the track cleanly
  // (and stays straight beyond: ~100 px before the way in, ~200 px after the way out, so a car
  // coming out is not thrown into a braking zone)
  const kMax = strict ? .004 : .008;
  const curvy = (i, d) => { const ahead = !strict ? 3 : d > 0 ? 26 : 12; for (let k = 0; k <= ahead; k++) if (Math.abs(tr.ks[(((i + d * k) % N) + N) % N]) > kMax) return true; return false; };
  while (back > 20 && curvy(-back + 2, -1)) back--;
  while (fwd > 20 && curvy(fwd - 2, 1)) fwd--;
  const L = back + fwd - 4;
  if (L < 50) return null;
  const i0 = ((-back + 2) % N + N) % N, TE = Math.round(Math.min(54, L * .32)), TX = Math.round(Math.min(48, L * .3));   // long, gentle ways in and out
  const mid = L - TE - TX, slots = [];
  for (let k = 0; k < TEAMS.length; k++) slots.push(TE + 3 + (k + .5) * (mid - 6) / TEAMS.length);
  return { s, i0, L, TE, TX, slots, gap: (slots[1] - slots[0]) * tr.sp };
}
function pitQ(tr, i) { const p = tr.pit; if (!p) return -1; const q = ((i - p.i0) % tr.n + tr.n) % tr.n; return q <= p.L ? q : -1; }
// 0 at the mouth of the lane, 1 along the garages; smooth (S-shaped) so entry and exit are gentle
function pitTaper(p, q) { const u = q < p.TE ? q / p.TE : q > p.L - p.TX ? (p.L - q) / p.TX : 1; return u * u * (3 - 2 * u); }
// lateral limits on the pit side, used by physics() when the simulation is on.
// Returns [inner, outer] (distance from the centre line) or null when there is no pit lane here.
function pitLimits(c, tr, i, al) {
  const p = tr.pit, q = pitQ(tr, i); if (q < 0) { c.inPit = false; return null; }
  const W = wallAt(tr, i, p.s), t = pitTaper(p, q), outer = W + LANE * t - 7;
  if (t < 1) { c.inPit = al > W + 4; return [-Infinity, Math.max(W - 7, outer)]; }
  return c.inPit ? [W + 3 + 7, outer] : [-Infinity, W - 7];
}
// ---- consumption and grip ----
function simPower(c) { return c.fuel <= 0 ? .25 : 1 - c.fuel * .0005; }
function simGrip(c) { const t = c.tyre; return t >= 50 ? 1 - (100 - t) * .0008 : .96 - (50 - t) * .0036; }
function lapsLeft(c) { const tr = G.tr; return Math.max(0, ((G.laps + 1) * tr.len - c.prog) / tr.len); }
function fuelPerLap(c) { return c.fuelLap || FUEL_LAP * .92; }
function simLap(c) { // called when the car crosses the line
  if (c.fuelUse > 0 && c.lap >= 2) c.fuelLap = c.fuelLap ? c.fuelLap * .5 + c.fuelUse * .5 : c.fuelUse;
  c.fuelUse = 0; c.wantPit = false;
  if (c.player && !c.fin && G.sim && c.lap <= G.laps) {
    const left = lapsLeft(c), can = c.fuel / fuelPerLap(c);
    if (can < left - .15 && can < 1.8) { toast(loc('sim.fuelBox', { n: dec(can, 1) }), 'purple'); radioSay('box'); }
    else if (c.tyre < 30 && left > 1.2) { toast(loc('sim.tyresBox'), 'purple'); radioSay('box'); }
  }
}
function simUpdate(c, dt, tr) {
  const ds = Math.abs(c.vf || 0) * dt, f = ds / tr.len;
  if (G.sim && (!c.pit || c.pit.phase !== 'stop')) {
    const burn = f * FUEL_LAP * (.45 + .55 * (c.thr || 0));
    c.fuel = Math.max(0, c.fuel - burn); c.fuelUse += burn;
    c.tyre = Math.max(0, c.tyre - (f * TYRE_LAP + (c.slide || 0) * dt * .01 + ((c.brk || 0) > .6 && (c.vf || 0) > 140 ? dt * .5 : 0) + (c.surf >= 2 ? f * 6 : 0)));
  }
  // a pit stop starts only for a car that comes in through the entry, going the right way: one thrown
  // into the lane from the exit side (a crash at the end of the straight) is not pulled back to its box
  if (c.inPit && !c.pit && c.lap >= 1 && pitQ(tr, c.idx) < tr.pit.TE + 6 && Math.abs(angDiff(c.ang, tr.a[c.idx])) < 1.2) {
    const k = Math.max(0, TEAMS.indexOf(c.team));
    c.pit = { phase: 'in', t: 0, q: tr.pit.slots[k], dur: 0, add: 0 };
    if (c.player) toast(loc('sim.pitToast', { v: Math.round(PIT_V * (S.units ? .621 : 1)) + (S.units ? ' mph' : ' km/h') }));
    else pitNews(c);
  }
  // the pit stop ends when the car is back on the track (not as soon as it leaves the lane proper),
  // so the auto-drive takes it all along the way out; then the AI eases back onto its line
  if (c.pit && c.pit.phase === 'out' && !c.inPit && (pitQ(tr, c.idx) < 0 || Math.abs(c.lat) < tr.tw / 2 + 4)) { c.pit = null; c.pitDone = c.lap; c.rejoin = G.t + 2; }
  // AI strategy: decided once per lap, shortly before the pit entry
  if (G.sim && !c.player && !c.remote && !c.pit && !c.wantPit && c.pitDone !== c.lap && c.lap >= 1 && !c.fin && c.decided !== c.lap) {
    const q = pitQ(tr, (c.idx + 60) % tr.n);
    if (q >= 0 && q < 6) { c.decided = c.lap; c.wantPit = aiPitCall(c, tr); }
  }
  // damage: a badly hit AI car stops to be repaired (once per lap decision, if there are laps left to gain it back)
  if (G.dmg && !c.player && !c.remote && !c.pit && !c.wantPit && c.hp < 45 && c.lap >= 1 && !c.fin && lapsLeft(c) > 1.2 && c.dDecided !== c.lap) {
    const q = pitQ(tr, (c.idx + 60) % tr.n);
    if (q >= 0 && q < 6) { c.dDecided = c.lap; c.wantPit = true; }
  }
}
// ---- AI pit strategy ----
// At the start every car gets a target lap, spread over the whole window in which one stop
// is possible, so the stops are staggered. Then, lap by lap:
//  - it must stop if the fuel will not last another lap, or the tyres are worn out;
//  - it never stops if the fuel already reaches the flag and the tyres are fine;
//  - it does not stop too early: a full tank must be enough to the end;
//  - undercut: close behind a rival who has not stopped yet, it may stop a lap early to pass him in the pits;
//  - traffic: if a car close ahead is already going in, it stays out one more lap, once (no queue at the boxes).
function simPlan(g) {
  const ai = g.cars.filter(c => !c.player && !c.remote), per = FUEL_LAP * .9;
  const first = Math.max(2, Math.ceil(g.laps - 100 / (per * 1.12))), last = Math.max(first, Math.floor(FUEL_START / per - .3));
  for (let i = ai.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [ai[i], ai[j]] = [ai[j], ai[i]]; }
  ai.forEach((c, k) => { c.plan = first + Math.floor(k * (last - first + 1) / ai.length); c.decided = -1; });
}
function trackGap(a, b) { // seconds from a to b along the track (positive: b is ahead)
  return (b.prog - a.prog) / Math.max(120, Math.hypot(a.vx, a.vy));
}
function aiPitCall(c, tr) {
  const left = lapsLeft(c), per = fuelPerLap(c), can = c.fuel / per;
  if (left < .6) return false;
  if (can >= left + .08 && c.tyre > 25) return false;                  // gets to the flag: no stop
  if (can < 1.2) return true;                                          // would run dry next lap
  if (c.tyre < 22 && left > 1.5) return true;
  if ((left - .8) * per * 1.1 > 100) return false;                     // too early: a full tank would not last
  const others = G.cars.filter(o => o !== c && !o.fin);
  // traffic in the pit lane just ahead: wait a lap if there is fuel
  // (only cars ahead or alongside count: the one behind is the one that has to wait; and only once)
  const busy = others.some(o => (o.pit || o.wantPit) && trackGap(c, o) > -1 && trackGap(c, o) < 3.5);
  if (busy && can > 2.1 && !c.waited && c.lap >= c.plan) { c.waited = true; c.plan = c.lap + 1; return false; }
  if (c.lap >= c.plan) return true;
  // undercut on the car just ahead
  const ahead = others.filter(o => o.prog > c.prog).sort((a, b) => a.prog - b.prog)[0];
  if (ahead && !ahead.pitDone && !ahead.pit && trackGap(c, ahead) < 1.5 && c.lap >= 2 && c.lap >= c.plan - 1 && Math.random() < .5) return true;
  return false;
}
// tell the player when the leader or a close rival stops
function pitNews(c) {
  const p = G.player; if (!p || G.demo) return;
  const st = standings(), k = st.indexOf(c), kp = st.indexOf(p);
  if (k !== 0 && Math.abs(k - kp) > 2) return;
  if (toastT <= 0) toast(loc('sim.rivalPits', { name: drvName(c).split(' ').pop(), p: k + 1 }), 'purple');
  if (!BOARD.on) boardShow(5);
}
// ---- driving inside the pit lane ----
function pitInput(c, tr, dt, pin) {
  const p = tr.pit, P = c.pit, N = tr.n, q = pitQ(tr, c.idx), sp = Math.hypot(c.vx, c.vy);
  const res = { thr: 0, brk: 0, steer: 0, analog: true };
  if (P.phase === 'stop') {
    P.t += dt; c.vx = c.vy = 0; c.yaw = 0;
    // the crew pulls the car straight into its box: centred on the slot and parallel to the lane
    { const i = (p.i0 + Math.round(P.q)) % N, W = wallAt(tr, i, p.s), off = p.s * (W + BOXL), k = 1 - Math.exp(-dt * 10);
      c.x += (tr.x[i] + tr.nx[i] * off - c.x) * k; c.y += (tr.y[i] + tr.ny[i] * off - c.y) * k; c.ang += angDiff(tr.a[i], c.ang) * k; }
    // fuel goes in at a constant rate (a full tank in FUEL_FULL_T s); tyres are done after TYRE_T
    if (G.sim) { P.fuelIn = Math.min(P.add, P.t / FUEL_FULL_T * 100); c.fuel = Math.min(100, P.f0 + P.fuelIn); }
    if (P.t >= TYRE_T && !P.fixed) { P.fixed = true; if (G.sim) c.tyre = 100; if (c.hp != null) c.hp = 100; if (c.player) beep(760, .07, .04, 'square'); }
    const ready = P.t >= TYRE_T + .3;
    if (pin && pin.thr > 0 && !P.thrUp) P.early = true;              // throttle pressed too soon: must be released and pressed again
    if (pin && pin.thr === 0) P.thrUp = true, P.early = false;
    const go = P.t >= P.dur || (ready && pin && pin.thr > 0 && P.thrUp);
    if (go) { P.phase = 'out'; P.cut = P.t < P.dur - .05; if (c.player) beep(990, .12, .05, 'square'); }
    return res;
  }
  let lane = FAST, vt = PIT_V;
  if (P.phase === 'in' && q >= 0) {
    const d = (P.q - q) * tr.sp;
    if (d < Math.min(42, p.gap * .6)) lane = BOXL;   // into the box lane only at the last moment: it is the exit of the box behind
    vt = Math.min(PIT_V, Math.sqrt(Math.max(0, 2 * 260 * (d - 1))));
    if (d < -24) P.phase = 'out';   // well past its box (came in sideways, spun): drive on through, no pull-back
    else if (d < 2.5 || (d < 8 && sp < 12) || d < -4) {
      P.phase = 'stop'; P.t = 0; c.vx = c.vy = 0; P.f0 = c.fuel; P.fuelIn = 0; P.thrUp = false;
      P.add = G.sim ? Math.max(0, Math.min(100, lapsLeft(c) * fuelPerLap(c) * 1.15 + 5) - c.fuel) : 0;
      const ft = FUEL_FULL_T * P.add / 100; P.fuelT = ft; P.dur = Math.max(ft, TYRE_T) + .3;
      if (c.player) beep(520, .1, .05, 'square');
      return res;
    }
  }
  if (q >= 0 && q > p.L - p.TX && P.phase !== 'out') lane = -30;
  let j = (c.idx + 3 + Math.round(sp * .12 / tr.sp)) % N, W = wallAt(tr, j, p.s), off = p.s * (W + lane);
  if (P.phase === 'out' && (q < 0 || q > p.L - p.TX)) {
    // merge back onto the track along the way out, looking further ahead, so the car follows the
    // curve of the lane and joins at a shallow angle instead of turning in sharply. Only once the
    // lane opens: beside the pit wall the far look-ahead would cut the inside of a bend into it
    vt = 9999; j = (c.idx + 7 + Math.round(sp * .2 / tr.sp)) % N; W = wallAt(tr, j, p.s);
    const qj = pitQ(tr, j), u = qj < 0 ? 0 : pitTaper(p, qj), edge = tr.tw / 2 - 10;
    off = p.s * (edge + u * (W + FAST - edge));
  }
  if (vt === 9999) { const tx = tr.x[j] + tr.nx[j] * off, ty = tr.y[j] + tr.ny[j] * off; res.steer = clamp(angDiff(Math.atan2(ty - c.y, tx - c.x), c.ang) * 3, -1, 1); }
  else {
    // along the lane: follow its direction and correct the side offset. Aiming at a point ahead
    // would cut the inside of a bend, into the pit wall when the lane is on the inside
    const D = 14 + sp * .25, want = tr.a[(c.idx + 2) % N] + Math.atan2(off - c.lat, D);
    res.steer = clamp(angDiff(want, c.ang) * 3, -1, 1);
  }
  const vf = c.vx * Math.cos(c.ang) + c.vy * Math.sin(c.ang);
  res.thr = vf < vt - 2 ? 1 : 0; res.brk = vf > vt + 3 ? clamp((vf - vt) / 30, .3, 1) : 0;
  return res;
}
// AI heading into the pits: move to the pit side and aim at the lane
function pitApproach(c, tr, res) {
  const p = tr.pit; if (!p) return res;
  const ahead = (c.idx + 30) % tr.n, q = pitQ(tr, ahead), qn = pitQ(tr, c.idx);
  if (q < 0 && qn < 0) return res;
  const j = (c.idx + 6) % tr.n, qj = pitQ(tr, j);
  // along the way in: follow the lane as it opens (towards the fast lane, kept inside the outer edge)
  let off = tr.tw / 2 - 6;
  if (qj >= 0 && qj < p.TE) { const W = wallAt(tr, j, p.s), u = pitTaper(p, qj); off = Math.max(tr.tw / 2 - 6, Math.min(W + LANE * u - 9, W + FAST + 4)); }
  off *= p.s;
  const tx = tr.x[j] + tr.nx[j] * off, ty = tr.y[j] + tr.ny[j] * off;
  res.steer = clamp(angDiff(Math.atan2(ty - c.y, tx - c.x), c.ang) * 3.1, -1, 1);
  const vf = c.vx * Math.cos(c.ang) + c.vy * Math.sin(c.ang), vt = qj >= 0 ? PIT_V + 15 : 150;
  if (vf > vt) { res.thr = 0; res.brk = clamp((vf - vt) / 40, .3, 1); } else if (res.thr === 0 && !res.brk) res.thr = 1;
  return res;
}
// ---- HUD ----
const SIMB = { k: 0, v: '' };
function simHUD(p) {
  const el = $('h-sim'), on = !!(G && G.pits), sim = !!(G && G.sim);
  if (el.hidden === on) el.hidden = !on;
  $('hud').classList.toggle('simon', on);
  if ($('h-fuel').hidden === sim) $('h-fuel').hidden = $('h-tyre').hidden = !sim;
  if (!on) { $('h-box').hidden = true; return; }
  dmgHUD(p);
  // the panel grows with its rows: what sits below it (radio, corner sign) follows its real bottom edge
  if (!(SIMB.k++ % 20)) { const h = $('hud').getBoundingClientRect(), v = Math.round(el.getBoundingClientRect().bottom - h.top) + 'px'; if (v !== SIMB.v) { SIMB.v = v; $('hud').style.setProperty('--simb', v); } }
  boxSign(p);
  if (sim) {
  const can = p.fuel / fuelPerLap(p), left = lapsLeft(p), low = can < left - .1 && can < 1.6;   // a planned stop is not an alarm: warn in the last lap and a half
  $('f-bar').style.width = p.fuel.toFixed(1) + '%';
  $('f-bar').style.background = p.fuel < 12 ? '#ff3a3a' : low ? '#ffb020' : '#3ad07a';
  setText($('f-txt'), Math.round(p.fuel) + '%');
  setText($('f-sub'), p.fuel <= 0 ? loc('sim.reserve') : loc('sim.fuelLaps', { n: dec(can, 1) }));
  $('h-fuel').classList.toggle('warn', low);
  $('t-bar').style.width = p.tyre.toFixed(1) + '%';
  $('t-bar').style.background = p.tyre > 55 ? '#3ad07a' : p.tyre > 30 ? '#ffd23f' : '#ff3a3a';
  setText($('t-txt'), Math.round(p.tyre) + '%');
  setText($('t-sub'), loc('sim.grip', { n: Math.round(simGrip(p) * 100) }));
  $('h-tyre').classList.toggle('warn', p.tyre < 30);
  }
  // pit status
  const ps = $('h-pit'), P = p.pit;
  if (p.out) { ps.hidden = true; $('h-pitmsg').hidden = true; return; }
  if (!P || P.phase !== 'stop') $('h-pitmsg').hidden = true;
  if (!P) { if (!ps.hidden) ps.hidden = true; return; }
  ps.hidden = false;
  if (P.phase === 'stop') {
    const k = Math.min(1, P.t / P.dur);
    const tyresDone = P.t >= TYRE_T;
    setHTML(ps, '<b>' + loc('sim.pitStop') + '</b>' + (sim ? '<span>' + loc(tyresDone ? 'sim.tyresDone' : 'sim.tyresWork') + '</span>' : '') + (G.dmg ? '<span>' + loc(tyresDone ? 'sim.repairDone' : 'sim.repairWork') + '</span>' : '') + (sim ? '<span>' + loc('sim.fuelIn', { a: Math.round(P.fuelIn), b: Math.round(P.add) }) + '</span>' : '') + '<i class="pbar"><i style="width:' + Math.round(k * 100) + '%"></i></i><span class="pt">' + dec(Math.max(0, P.dur - P.t), 1) + ' s</span>');
    const m = $('h-pitmsg'), ready = P.t >= TYRE_T + .3;
    m.hidden = false; m.className = ready ? 'go' : '';
    const key = loc($('touch').hidden ? 'sim.keyThrottle' : 'sim.keyGas');
    setHTML(m, ready ? loc(P.early ? 'sim.msgRelease' : sim ? 'sim.msgStopFuel' : 'sim.msgReady', { key }) : loc(sim ? 'sim.msgTyres' : 'sim.msgRepair'));
  } else setHTML(ps, '<b>' + loc('sim.pitLane') + '</b><span>' + loc('sim.limiter', { v: Math.round(PIT_V * (S.units ? .621 : 1)) + (S.units ? ' mph' : ' km/h') }) + '</span>' + (P.phase === 'out' ? '<span>' + (P.cut ? loc('sim.fuelCut', { n: Math.round(P.fuelIn) }) : loc('sim.goGo')) + '</span>' : '<span>' + loc('sim.boxOf', { team: p.team.name }) + '</span>'));
}
// ---- pit crews: six people per box, tiny pixel figures ----
// idle in a row in front of the garage; when their car arrives they take position
// (four on the wheels, one with the fuel hose, one with the lollipop sign) and work.
const CREW = [[12, -18, 'tyre'], [12, 18, 'tyre'], [-12, -18, 'tyre'], [-12, 18, 'tyre'], [-2, 21, 'fuel'], [27, 0, 'lolli']];
function pitCrewItems(g, tr, proj, list, dt) {
  const p = tr.pit; if (!p || !g.pits) return;
  if (!p.crewA) p.crewA = new Float32Array(p.slots.length);
  for (let k = 0; k < p.slots.length; k++) {
    const i = (p.i0 + Math.round(p.slots[k])) % tr.n, d = wallAt(tr, i, p.s) + BOXL;
    const cx = tr.x[i] + tr.nx[i] * p.s * d, cy = tr.y[i] + tr.ny[i] * p.s * d, c0 = proj(cx, cy);
    if (c0[0] < -80 || c0[0] > VW + 80 || c0[1] < -80 || c0[1] > VH + 80) continue;
    const team = TEAMS[k], car = g.cars.find(c => c.team === team && c.pit), P = car && car.pit;
    let state = 'idle';
    if (P) {
      if (P.phase === 'stop') state = 'work';
      else if (P.phase === 'in' && (P.q - pitQ(tr, car.idx)) * tr.sp < 220) state = 'ready';
      else if (P.phase === 'out' && (pitQ(tr, car.idx) - P.q) * tr.sp < 30) state = 'done';
    }
    const want = state === 'idle' ? 0 : 1; p.crewA[k] += clamp(want - p.crewA[k], -dt * 2.5, dt * 2.5);
    const a = p.crewA[k], tx = tr.tx[i], ty = tr.ty[i], nx = tr.nx[i] * p.s, ny = tr.ny[i] * p.s;
    const at = (u, v) => [cx + tx * u + nx * v, cy + ty * u + ny * v];
    CREW.forEach((m, j) => {
      const u = lerp(-17 + j * 6.8, m[0], a), v = lerp(15, m[1], a), w = at(u, v), pr = proj(w[0], w[1]);
      list.push({ y: pr[1], x: pr[0], crew: { role: m[2], state, a, j, team, P, at, proj, u: m[0], v: m[1], t: g.t } });
    });
  }
}
function drawCrew(ctx, e) {
  const C = e.crew, T = C.team, P = C.P, work = C.state === 'work' && C.a > .9, t = work ? P.t : 0;
  let x = Math.round(e.x), y = Math.round(e.y), crouch = 0;
  const R = (px, py, w, h, col) => { ctx.fillStyle = col; ctx.fillRect(px, py, w, h); };
  if (C.role === 'tyre' && work && t < TYRE_T + .1) {
    crouch = 2 + (Math.sin(t * 34 + C.j) > 0 ? 1 : 0);
    // the old wheel comes off, the new one goes on
    const k = t / TYRE_T, out = k < .5 ? k * 2 : 2 - k * 2, w = C.at(C.u, C.v * (1 + .45 * out) - Math.sign(C.v) * 4), q = C.proj(w[0], w[1]);
    R(Math.round(q[0]) - 2, Math.round(q[1]) - 3, 4, 4, '#16161a'); R(Math.round(q[0]) - 1, Math.round(q[1]) - 2, 2, 2, k < .5 ? '#55555c' : '#d8262a');
  }
  if (C.role === 'fuel' && (work || C.state === 'ready') && C.a > .9) {
    const g0 = C.at(C.u, C.v + 6), g1 = C.at(C.u, C.v - 7), q0 = C.proj(g0[0], g0[1]), q1 = C.proj(g1[0], g1[1]);
    ctx.strokeStyle = '#1b1b20'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(q0[0], q0[1] - 3); ctx.lineTo(x, y - 4); if (work) ctx.lineTo(q1[0], q1[1] - 4); ctx.stroke();
    if (work) { R(Math.round(q1[0]) - 1, Math.round(q1[1]) - 6, 3, 3, '#f28a1f'); if (P.fuelIn < P.add && Math.sin(t * 20) > 0) R(Math.round(q1[0]), Math.round(q1[1]) - 8, 1, 1, '#ffd23f'); }
  }
  // the figure: legs, overalls in the team colour, helmet
  const h = 3 - (crouch ? 2 : 0), sway = C.state === 'idle' && Math.sin(C.t * 1.3 + C.j * 2) > .92 ? 1 : 0;
  R(x - 1, y - h, 1, h, '#2a2a30'); R(x + 1, y - h, 1, h, '#2a2a30');
  R(x - 2 + sway, y - h - 4, 5, 4, css(T.a)); R(x - 2 + sway, y - h - 2, 5, 1, css(T.b));
  R(x - 1 + sway, y - h - 7, 3, 3, css(T.c === T.a ? 0xf2efe6 : T.c)); R(x + sway, y - h - 6, 2, 1, '#1b1b20');
  if (C.role === 'lolli' && C.a > .5) {
    const ok = C.state === 'done' || (work && P.t >= TYRE_T + .3);
    R(x + 3, y - 14, 1, 9, '#c8c8ce'); R(x + 1, y - 18, 5, 5, ok ? '#3ad07a' : '#e8202a'); R(x + 2, y - 17, 3, 3, '#f5f5f0');
  }
}
// ---- ">>> BOX" sign: the distance to the pit entry ----
function boxSign(p) {
  const el = $('h-box'), tr = G.tr, pit = tr.pit;
  let show = false, m = 0;
  if (G.pits && pit && !p.pit && !p.fin && !p.out && G.phase === 'run' && p.lap >= 1 && lapsLeft(p) > .4 && (G.sim || p.hp < 70)) {
    const q = pitQ(tr, p.idx);
    if (q >= 0 && q < pit.TE * .7 && !p.inPit) { show = true; m = 0; }
    else { const di = ((pit.i0 - p.idx) % tr.n + tr.n) % tr.n; m = di * tr.sp * MPX; show = m <= 420; }
  }
  if (el.hidden === show) el.hidden = !show;
  if (show) { setText($('bx-m'), m < 5 ? loc('sim.enterNow') : Math.round(m / 10) * 10 + ' m'); el.classList.toggle('flip', m < 60 && (performance.now() / 260 | 0) % 2 === 0); }   // flashes when it is time to turn in
}
