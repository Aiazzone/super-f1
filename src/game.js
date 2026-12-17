'use strict';
// ================= game state =================
let G = null;
const DRIVERS = TEAMS.map(t => t.drv);
function makeRace(opts) {
  const tr = fullTrack(opts.track);
  const g = { tr, mode: opts.mode, demo: !!opts.demo, laps: opts.laps || S.laps, cars: [], t: 0, phase: 'lights', lt: 0, hold: .4 + Math.random() * 1.2, raceT0: 0, shake: 0, active: true, paused: false, finOrder: [], doneT: 0, cam: { x: 0, y: 0, a: 0 } };
  g.sim = !g.demo && g.mode !== 'tt' && g.mode !== 'ref' && g.mode !== 'quali' && (opts.net ? !!opts.net.sim : !!S.sim);
  if (g.sim) g.laps = SIM_LAPS;
  dmgSetup(g, opts);
  g.onCar = g.sim || g.dmg ? (c => { if (g.sim) c.fuel = FUEL_START; if (g.dmg) c.hp = 100; }) : null;
  g.wet = g.demo ? (Math.random() < .25 ? .8 : 0) : opts.net || g.mode === 'tt' ? 0 : (opts.wx || 0);
  skyInit(g, opts);
  G = g; parts.length = 0; FLASH.length = 0; radioStop(); boardStop(); rainReset(); DRSFX.lines.length = 0; DRSFX.flash = 0; HIT.tgt = HIT.a = 0; ambReset();
  g.passT = new Float32Array(tr.n); g.passLap = new Int16Array(tr.n).fill(-1);
  const diff = DIFF[S.diff].k;
  if (g.mode === 'tt') {
    const p = newCar(TEAMS[S.team], true, 1); g.cars.push(p); g.player = p;
    placeCar(p, gridPos(tr, 0)); p.half = true;
    g.phase = 'count'; g.lt = 0;
    const gh = S.ghost[tr.def.id + ':' + S.team] || S.ghost[tr.def.id];
    g.ghost = gh && gh.f ? gh : null; g.rec = []; g.trace = new Float32Array(tr.n).fill(-1);
    if (g.ghost) g.bestTrace = traceFromGhost(tr, g.ghost.f);
  } else if (g.mode === 'quali') {
    const p = newCar(TEAMS[S.team], true, 1); g.cars.push(p); g.player = p;
    placeCar(p, gridPos(tr, 0)); p.half = true;
    g.phase = 'count'; g.lt = 0; g.laps = QUALI_LAPS;
    g.rec = []; g.trace = new Float32Array(tr.n).fill(-1);
    g.qai = qualiTimes(tr, g.wet);
  } else {
    let order;
    if (opts.net) { netGrid(g, tr, opts.net); order = []; }
    else if (g.demo) order = TEAMS.map((t, i) => ({ team: t, player: false }));
    else if (opts.grid) order = opts.grid.map(i => ({ team: TEAMS[i], player: i === S.team }));   // after qualifying
    else {
      const others = TEAMS.filter((t, i) => i !== S.team);
      if (g.mode === 'champ' && S.champ && S.champ.round > 0) {
        const pts = S.champ.pts; const all = TEAMS.map((t, i) => ({ team: t, player: i === S.team, p: pts[i] || 0, k: i }));
        all.sort((a, b) => a.p - b.p || b.k - a.k); order = all; // reverse standings: leader starts last
      } else {
        order = others.map(t => ({ team: t, player: false }));
        order.splice(Math.floor(others.length / 2), 0, { team: TEAMS[S.team], player: true });
      }
    }
    order.forEach((o, k) => {
      const skill = o.player ? 1 : (g.demo ? o.team.ai * .96 : o.team.ai * diff);
      const c = newCar(o.team, o.player, skill); if (!o.player) aiPace(c, g.demo ? 1 : S.diff); placeCar(c, gridPos(tr, k)); g.cars.push(c); if (o.player) g.player = c;
    });
    if (g.demo) g.player = null;
  }
  if (g.onCar) g.cars.forEach(g.onCar);
  g.drsMan = !g.demo && !!S.drs;
  for (const c of g.cars) c.drsLeft = drsUses(g.laps);
  if (g.sim) simPlan(g);
  g.focus = g.player || g.cars[0];
  g.cam.x = g.focus.x; g.cam.y = g.focus.y; g.cam.a = g.focus.ang;
  buildMinimap(tr);
  if (typeof glWarm === 'function') glWarm(tr);
  return g;
}
function traceFromGhost(tr, F) {
  const N = tr.n, out = new Float32Array(N).fill(-1); let idx = 0;
  const c = { x: F[0], y: F[1], idx: nearestIdx(tr, F[0], F[1], 200), prevIdx: 0 };
  if (c.idx < 0) return null;
  for (let k = 0; k + 1 < F.length; k += 3) { c.x = F[k]; c.y = F[k + 1]; locate(c, tr); if (out[c.idx] < 0 && !(c.idx > N * .8 && k < 60)) out[c.idx] = k / 3 / 60; }
  return out;
}
function raceTime() { return G.phase === 'run' || G.phase === 'done' ? G.t - G.raceT0 : 0; }
function crossLine(c) {
  const now = raceTime();
  if (c.lap >= 1) {
    const lt = now - c.lapStart; c.last = lt; c.laps.push(lt);
    const valid = !c.invalid;
    if (valid && lt < c.best) c.best = lt;
    if (c.player) onPlayerLap(c, lt, valid);
  }
  c.lap++; c.lapStart = now; c.invalid = false;
  if (G.sim) simLap(c);
  if ((G.mode === 'tt' || G.mode === 'quali') && c.player) { G.rec = []; G.trace = new Float32Array(G.tr.n).fill(-1); G.recStart = G.t; }
  if (G.mode === 'quali') { if (c.player && c.lap > QUALI_LAPS && !c.fin) qualiEnd(c); return; }
  if (G.mode !== 'tt' && !G.demo && c.player && c.lap >= 2 && c.lap <= G.laps) setTimeout(() => boardShow(7), 600);
  if (G.mode !== 'tt' && !G.demo && c.lap > G.laps && !c.fin) { c.fin = true; c.finT = now; G.finOrder.push(c); if (c.player) playerFinished(); }
}
function lapLogic(c, tr) {
  const N = tr.n, p = c.prevIdx, i = c.idx;
  if (p > N * .8 && i < N * .2) { if (c.half) { c.half = false; crossLine(c); } }
  else if (p < N * .2 && i > N * .8) { if (!c.half && c.lap > 0) { c.lap--; c.half = true; } }
  if (i > N * .4 && i < N * .6) c.half = true;
  const cum = i * tr.sp;
  c.prog = c.lap * tr.len + (c.half ? cum : (cum > tr.len * .75 ? cum - tr.len : cum));
}
function standings() {
  const fin = G.finOrder.slice().sort((a, b) => a.finT - b.finT), rest = G.cars.filter(c => !c.fin).sort((a, b) => (a.out ? 1 : 0) - (b.out ? 1 : 0) || b.prog - a.prog);
  return fin.concat(rest);
}
function step(dt) {
  const g = G, tr = g.tr;
  g.t += dt;
  if (g.phase === 'lights') {
    g.lt += dt; const n = Math.min(5, Math.floor(g.lt / .8));
    if (n !== g.lightsOn) { g.lightsOn = n; if (n > 0 && !g.demo) { beep(440, .18, .07, 'square'); haptic(18, .3, 0, true); } }
    if (g.lt > 4.0 + g.hold) { g.phase = 'run'; g.raceT0 = g.t; g.lightsOn = 0; if (!g.demo) { beep(880, .4, .09, 'square'); g.goT = 1.2; haptic(90, .8, 0, true); } }
  } else if (g.phase === 'count') {
    g.lt += dt; const n = 3 - Math.floor(g.lt / .8);
    if (n !== g.countN) { g.countN = n; if (n > 0) { beep(520, .15, .07, 'square'); haptic(15, .3, 0, true); } }
    if (g.lt >= 2.4) { g.phase = 'run'; g.raceT0 = g.t; beep(880, .4, .09, 'square'); g.goT = 1; haptic(60, .6, 0, true); }
  }
  const running = g.phase === 'run' || g.phase === 'done', p0 = g.player;
  const pin = g.player ? readInput() : null;
  if (pin) pin.prof = STEER[S.steer] || STEER[0];
  for (const c of g.cars) {
    let inp;
    if (c.out) { c.vx = c.vy = 0; c.thr = 0; continue; }
    if (c.remote) { netFollow(c, tr); c.drsK = clamp((c.drsK || 0) + (c.drsOn ? dt : -dt * 1.5) / DRS_OPEN_T, 0, 1); continue; }
    if (!running) { c.thr = c.player && pin ? pin.thr : 0; c.vx = c.vy = 0; continue; }
    else if (c.pit) inp = pitInput(c, tr, dt, c.player ? (pin || readInput()) : null);
    else if (c.player && !c.fin && g.phase === 'run') inp = pin;
    else inp = aiInput(c, tr);
    c.thr = inp.thr; c.brk = inp.brk;
    physics(c, inp, dt, tr);
    drsUpdate(c, tr, dt);
    if (g.pits) simUpdate(c, dt, tr);
  }
  if (g.cars.length > 1) collide(p0 && p0.out ? g.cars.filter(c => !c.out) : g.cars);
  dmgStep(g, dt);
  for (const c of g.cars) {
    // slipstream
    c.slip = 0;
    // graded: full right behind the other car, fading out at 150 px back and at 16 px to the side
    if (g.cars.length > 1) { const ca = Math.cos(c.ang), sa = Math.sin(c.ang); for (const o of g.cars) { if (o === c || o.inPit) continue; const dx = o.x - c.x, dy = o.y - c.y, f = dx * ca + dy * sa; if (f < 18 || f > 150) continue; const sd = Math.abs(-dx * sa + dy * ca); if (sd > 16) continue; c.slip = Math.max(c.slip, Math.min(1, (150 - f) / 90) * (1 - Math.max(0, sd - 6) / 10)); } }
    if (running) { if (!c.remote) lapLogic(c, tr); if (!c.fin) { const i = c.idx; if (c.lap > g.passLap[i]) { g.passLap[i] = c.lap; g.passT[i] = g.t; } } }
    const sp = Math.hypot(c.vx, c.vy);
    if (c.surf >= 2 && sp > 50 && Math.random() < .5) dust(c, css(g.wet ? 0x6b6a58 : tr.theme.dust));
    if (c.surf >= 2 && sp > 50) ambKick(c, g, sp);
    if (g.wet && sp > 70 && !c.inPit && Math.random() < g.wet * .2 * Math.min(1, sp / 200)) spray(c);
    if (c.slide > 30 || (c.brk > .5 && c.vf > 200)) skid(c, tr, Math.min(.25, (c.slide || 40) / 300));
    if (!c.player && !c.remote && !c.pit && running && g.phase === 'run') { if (sp < 12) { c.stuck += dt; if (c.stuck > 2.5) { const i = c.idx; c.x = tr.x[i] + tr.nx[i] * tr.line[i]; c.y = tr.y[i] + tr.ny[i] * tr.line[i]; c.ang = tr.a[i]; c.vx = Math.cos(c.ang) * 40; c.vy = Math.sin(c.ang) * 40; c.stuck = 0; } } else c.stuck = 0; }
  }
  const p = g.player;
  if (p && running) {
    // track limits
    if (Math.abs(p.lat) > tr.tw / 2 + 10) { p.offT += dt; if (p.offT > .15 && !p.invalid && g.mode === 'tt' && p.lap >= 1 && !p.fin) { p.invalid = true; toast(loc('game.invalidLap')); } } else p.offT = 0;
    // wrong way
    const sp = Math.hypot(p.vx, p.vy), dir = p.vx * g.tr.tx[p.idx] + p.vy * g.tr.ty[p.idx];
    if (dir < -15 && sp > 20) p.wrongT += dt; else p.wrongT = Math.max(0, p.wrongT - dt * 2);
    hapticCar(p);
    if (g.mode !== 'tt' && g.mode !== 'quali' && g.phase === 'run' && p.lap >= 1 && p.lap % 2 === 1 && p.idx > tr.n * .5 && p.idx < tr.n * .7 && p.boardLap !== p.lap) { p.boardLap = p.lap; boardShow(6); }
    if ((g.mode === 'tt' || g.mode === 'quali') && g.phase === 'run') {
      if (p.lap >= 1 && !p.fin) { const el = g.t - g.raceT0 - p.lapStart; if (g.trace[p.idx] < 0) g.trace[p.idx] = el; g.stepK = (g.stepK || 0) + 1; if (g.stepK % 2 === 0) g.rec.push(Math.round(p.x * 10) / 10, Math.round(p.y * 10) / 10, Math.round(p.ang * 1000) / 1000); }
    }
  }
  if (g.phase === 'done' || (p && (p.fin || p.out))) { g.doneT += dt; if (!g.resultsShown && g.doneT > (p && p.out ? 8 : g.podium ? 6 : 3)) { if (g.mode === 'quali') showQualiResults(); else { g.resultsShown = true; showResults(); } } }
  for (let k = parts.length - 1; k >= 0; k--) { const q = parts[k]; q.x += q.vx * dt; q.y += q.vy * dt; q.vx *= .94; q.vy *= .94; q.t -= dt; if (q.t <= 0) parts.splice(k, 1); }
  if (g.demo && g.phase === 'run') { // demo: follow the leader, restart now and then
    if (g.t > 150) { makeRace({ track: tr.def.id, mode: 'race', demo: true, laps: 99 }); return; }
    if (!g.focusT || g.t > g.focusT) { const st = standings(); g.focus = st[Math.floor(Math.random() * 3)]; g.focusT = g.t + 12; }
  }
}
function onPlayerLap(c, lt, valid) {
  const g = G, tr = g.tr, id = tr.def.id;
  if (g.mode === 'quali') { qualiLap(c, lt, valid); return; }
  if (g.mode === 'tt') {
    const prev = S.best[id];
    if (valid && (!prev || lt < prev)) {
      S.best[id] = lt; const m = medalFor(tr, lt); if (m > (S.medals[id] || 0)) S.medals[id] = m;
      const flat = g.rec.slice(); if (flat.length < 30000) { S.ghost[id] = { t: lt, team: S.team, f: flat }; }
      g.ghost = S.ghost[id]; g.bestTrace = g.trace.slice(); save();
      toast(loc('game.record', { t: fmtTime(lt) }), 'purple'); radioSay('rec', lt);
    } else toast(loc(valid ? 'game.lap' : 'game.lapInvalid', { t: fmtTime(lt) }));
    if (valid && !g.ghost && lt <= c.best) g.bestTrace = g.trace.slice();
  } else {
    const fast = Math.min(...g.cars.map(o => o.best));
    if (valid && lt <= fast) { toast(loc('game.fastLap', { t: fmtTime(lt) }), 'purple'); if (c.lap >= 2 && c.lap < g.laps) radioSay('fast', lt); } else toast(loc('game.lap', { t: fmtTime(lt) }));
  }
}
function medalFor(tr, t) { if (!tr.ref) return 0; return t <= tr.ref * 1.015 ? 3 : t <= tr.ref * 1.07 ? 2 : t <= tr.ref * 1.15 ? 1 : 0; }
function playerFinished() {
  G.doneT = 0;
  const pos = standings().indexOf(G.player) + 1;
  if (pos >= 1 && pos <= 3) G.podium = celebrate(pos, null, loc(pos === 1 ? 'game.win' : 'game.podium', { team: TEAMS[S.team].name, track: G.tr.def.name }));
}
// reference lap for medals: one ideal AI car on its own
function refLap(tr) {
  if (tr.ref) return tr.ref;
  const saveG = G, ref = { a: 0, b: 0, c: 0, power: 1, grip: 1, top: 1, id: 'ref' };
  const c = newCar(ref, false, 1); placeCar(c, gridPos(tr, 0));
  G = { cars: [c], tr, mode: 'ref', phase: 'run' };
  const dt = 1 / 120; let t = 0, lap = 0, start = 0, crossings = 0;
  for (let k = 0; k < 120 * 240 && crossings < 2; k++) {
    physics(c, aiInput(c, tr), dt, tr); t += dt;
    if (c.prevIdx > tr.n * .8 && c.idx < tr.n * .2) { crossings++; if (crossings === 1) start = t; else lap = t - start; }
  }
  G = saveG; tr.ref = lap || 60; return tr.ref;
}
