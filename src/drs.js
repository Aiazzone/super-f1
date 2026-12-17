'use strict';
// ================= DRS (automatic or manual) =================
// One or two zones per circuit, on the longest straights, marked by a white line across the
// track and in green on the minimap. The flap opens by itself:
//  - in the race, from lap 2, if the car enters the zone within 1 s of the car ahead;
//  - in qualifying, in every zone.
// It closes when the driver brakes, leaves the track or the zone ends. Open: less drag and
// a higher top speed (+7.5%). The open flap is drawn on the car; for the player the screen
// shows speed lines and a green flash, with a rush of air and a short vibration.
const DRS_GAP = 1.0, DRS_TOP = .075, DRS_OPEN_T = .22, DRS_BUF = .6;
// Manual mode (Options → Comandi → DRS: Manuale): the driver opens the flap with the DRS button
// inside a zone. In the race each car has a fixed number of uses, from lap 2, with no gap rule;
// in qualifying the uses are unlimited.
function drsUses(laps) { return Math.ceil(laps / 2) + 1; }   // 3 laps: 3 · 5: 4 · 8: 5 · 10: 6
function drsManual() { return !!(G && G.drsMan); }
function drsPress() {
  const g = G, p = g && g.player;
  if (!p || !g.active || g.paused || g.demo || !g.drsMan) return;
  p.drsReq = DRS_BUF;
}
function drsZones(tr) {
  if (tr.drs) return tr.drs;
  const N = tr.n, v = tr.prof, full = VTOP * 1.04, runs = [];
  let s0 = 0; while (s0 < N && v[s0] >= full) s0++;
  if (s0 >= N) return (tr.drs = []);
  for (let i = 0; i < N;) {
    const a = (s0 + i) % N;
    if (v[a] >= full) { let len = 0; while (len < N && v[(a + len) % N] >= full) len++; runs.push({ a, len }); i += len; } else i++;
  }
  runs.sort((x, y) => y.len - x.len);
  const zones = [];
  for (const r of runs) {
    if (zones.length >= 2 || r.len * tr.sp < 800) break;
    const lead = Math.round(r.len * .14);   // the zone starts once the car is out of the corner
    zones.push({ a: (r.a + lead) % N, len: r.len - lead - 3 });
  }
  return (tr.drs = zones);
}
function drsZoneAt(tr, i) { for (const z of drsZones(tr)) { const q = ((i - z.a) % tr.n + tr.n) % tr.n; if (q <= z.len) return z; } return null; }
// the car just ahead on the road, in seconds (Infinity if none)
function drsGapAhead(c) {
  let best = Infinity;
  for (const o of G.cars) { if (o === c || o.fin || o.pit || o.inPit) continue; const d = o.prog - c.prog; if (d > 0 && d < best) best = d; }
  return best / Math.max(120, Math.hypot(c.vx, c.vy));
}
function drsAllowed(c) {
  const g = G;
  if (g.mode === 'quali' || g.mode === 'qsim') return true;
  if (g.mode === 'tt' || g.mode === 'ref') return false;
  if (g.phase !== 'run' || c.lap < 2 || c.fin) return false;
  if (!g.drsMan) return drsGapAhead(c) < DRS_GAP;
  return c.drsLeft > 0;
}
// manual mode, AI: spend a use to attack (within 1 s), or when there are more uses than laps left
function drsAiWants(c) {
  const g = G; if (g.mode === 'quali' || g.mode === 'qsim') return true;
  return drsGapAhead(c) < DRS_GAP || c.drsLeft > g.laps - c.lap;
}
// called after physics() for every car simulated here
function drsUpdate(c, tr, dt) {
  const z = c.pit || c.inPit ? null : drsZoneAt(tr, c.idx);
  if (!G.drsMan) { if (z !== c.drsZ) { c.drsZ = z; c.drsOn = !!z && drsAllowed(c); } }
  else {
    if (z !== c.drsZ) { c.drsZ = z; c.drsOn = false; c.drsUsed = false; }
    // one opening per zone; the button can be pressed a moment before the line
    const want = c.player ? (c.drsReq || 0) > 0 : !c.remote && drsAiWants(c);
    if (z && !c.drsOn && !c.drsUsed && want && drsAllowed(c) && (c.brk || 0) === 0) {
      c.drsOn = true; c.drsUsed = true; c.drsReq = 0;
      if (G.mode !== 'quali' && G.mode !== 'qsim') c.drsLeft--;
    }
    if (c.drsReq > 0) c.drsReq -= dt;
  }
  if (c.drsOn && ((c.brk || 0) > 0 || c.surf >= 2)) c.drsOn = false;
  const k0 = c.drsK || 0;
  c.drsK = clamp(k0 + (c.drsOn ? dt : -dt * 1.5) / DRS_OPEN_T, 0, 1);
  if (c.player && k0 === 0 && c.drsK > 0) drsOpened();
}
function drsOpened() {
  DRSFX.flash = 1;
  if (G) G.shake = Math.max(G.shake, 1.2);
  haptic(14, .25, 0, true);
  drsWhoosh();
}
// state for the HUD badge: '' (no DRS here), 'off', 'arm' (in range: it will open), 'on'
function drsState(p) {
  const g = G; if (!p || g.mode === 'tt' || !drsZones(g.tr).length) return '';
  if ((p.drsK || 0) > 0) return 'on';
  if (g.drsMan) {   // 'arm': in a zone and allowed, press now; 'none': no uses left
    if (g.mode !== 'quali' && p.drsLeft <= 0) return 'none';
    return p.drsZ && !p.drsUsed && drsAllowed(p) ? 'arm' : 'off';
  }
  if (g.mode === 'quali') return 'arm';
  return g.phase === 'run' && p.lap >= 2 && !p.fin && drsGapAhead(p) < DRS_GAP ? 'arm' : 'off';
}
// the same car with the rear flap open: seen from above it turns into a thin blade
const _drsCache = {};
function carModelDrs(team) {
  if (!_drsCache[team.id]) {
    const v = buildF1Vox(team);
    v.cut(1, 1, 6, 3, 14, 7);            // closed flap
    v.box(2, 1, 6, 3, 14, 8, team.a);    // open: standing up behind the main plane
    _drsCache[team.id] = v.toModel();
  }
  return _drsCache[team.id];
}
function carDrawModel(c) { return (c.drsK || 0) > .5 ? carModelDrs(c.team) : c.model; }
// white line across the track at the start of each zone, with "DRS" painted beside it
function drsPaint(tr) {
  if (!tr.tiles) return;
  for (const z of drsZones(tr)) {
    const i = z.a, half = tr.tw / 2, done = new Set();
    for (let a = -half - 8; a <= half + 8; a += 16) {
      const t = tr.tiles.get(tkey(Math.floor((tr.x[i] + tr.nx[i] * a) / TS), Math.floor((tr.y[i] + tr.ny[i] * a) / TS)));
      if (!t || done.has(t)) continue; done.add(t);
      const g = t.g; g.save(); g.translate(tr.x[i], tr.y[i]); g.rotate(tr.a[i]);
      g.fillStyle = 'rgba(245,245,240,.92)';
      for (let y = -half + 3; y < half - 3; y += 6) g.fillRect(-1, y, 3, 4);           // dashed line
      g.fillStyle = 'rgba(245,245,240,.8)';
      const side = (tr.line[i] > 0 ? -1 : 1) * (half - 14);
      drsText(g, 8, side);
      g.restore();
    }
  }
}
// "DRS" in 3x5 pixel letters, rotated to be read by the driver
function drsText(g, x0, y0) {
  const F = { D: ['110', '101', '101', '101', '110'], R: ['110', '101', '110', '101', '101'], S: ['011', '100', '010', '001', '110'] };
  let k = 0;
  for (const ch of 'DRS') { const r = F[ch]; for (let row = 0; row < 5; row++) for (let col = 0; col < 3; col++) if (r[row][col] === '1') g.fillRect(x0 + (4 - row) * 2, y0 - 7 + k * 8 + col * 2, 2, 2); k++; }
}
// zones on the minimap, in green
function drsMinimap(tr, g, M) {
  g.strokeStyle = '#3ad07a'; g.lineWidth = 3; g.lineCap = 'round';
  for (const z of drsZones(tr)) {
    g.beginPath();
    for (let q = 0; q <= z.len; q += 2) { const i = (z.a + q) % tr.n, p = M.map(tr.x[i], tr.y[i]); if (q === 0) g.moveTo(p[0], p[1]); else g.lineTo(p[0], p[1]); }
    g.stroke();
  }
}

// ---- the speed effect, on screen ----
const DRSFX = { lines: [], flash: 0 };
function drsDraw(dt, f, proj) {
  const k = f ? f.drsK || 0 : 0;
  if (DRSFX.flash > 0) {   // green flash around the edges when the flap opens
    const a = DRSFX.flash; DRSFX.flash = Math.max(0, a - dt * 2.2);
    const gr = ctx.createRadialGradient(VW / 2, VH / 2, Math.min(VW, VH) * .35, VW / 2, VH / 2, Math.hypot(VW, VH) * .55);
    gr.addColorStop(0, 'rgba(58,208,122,0)'); gr.addColorStop(1, 'rgba(58,208,122,' + (.45 * a).toFixed(3) + ')');
    ctx.fillStyle = gr; ctx.fillRect(0, 0, VW, VH);
  }
  if (k <= 0) { DRSFX.lines.length = 0; return; }
  const sp = Math.hypot(f.vx, f.vy); if (sp < 40) return;
  const o = proj(f.x, f.y), b = proj(f.x + f.vx / sp * 60, f.y + f.vy / sp * 60);
  let dx = b[0] - o[0], dy = b[1] - o[1]; const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l;
  const nx = -dy, ny = dx, R = Math.hypot(VW, VH) * .6, run = sp / VTOP;
  // streaks rushing past, thicker towards the edges of the screen, none on the car
  const L = DRSFX.lines, want = Math.round(170 * k);
  const U = () => (Math.random() < .5 ? -1 : 1) * (22 + Math.pow(Math.random(), .7) * Math.max(VW, VH) * .55);
  while (L.length < want) L.push({ u: U(), v: (Math.random() * 2 - 1) * R, s: .7 + Math.random() * .8, g: Math.random() < .3, w: Math.random() < .3 ? 2 : 1 });
  if (L.length > want) L.length = want;
  ctx.lineWidth = 1;
  for (const q of L) {
    q.v -= sp * 2.6 * q.s * dt;
    if (q.v < -R) { q.v = R; q.u = U(); }
    const len = (34 + 120 * run) * q.s, x = o[0] + nx * q.u + dx * q.v, y = o[1] + ny * q.u + dy * q.v;
    const edge = .35 + .65 * Math.min(1, Math.abs(q.u) / (Math.max(VW, VH) * .3));
    ctx.lineWidth = q.w;
    ctx.strokeStyle = q.g ? 'rgba(110,255,165,' + (.85 * k * edge).toFixed(3) + ')' : 'rgba(255,255,255,' + (.8 * k * edge).toFixed(3) + ')';
    ctx.beginPath(); ctx.moveTo(Math.round(x) + .5, Math.round(y) + .5); ctx.lineTo(Math.round(x - dx * len) + .5, Math.round(y - dy * len) + .5); ctx.stroke();
  }
  ctx.lineWidth = 1;
  // tunnel vision: the edges of the screen darken and blur into blue-white
  { const gr = ctx.createRadialGradient(o[0], o[1], Math.min(VW, VH) * .28, o[0], o[1], R);
    gr.addColorStop(0, 'rgba(8,14,26,0)'); gr.addColorStop(.6, 'rgba(8,14,26,' + (.22 * k).toFixed(3) + ')'); gr.addColorStop(1, 'rgba(8,14,26,' + (.5 * k).toFixed(3) + ')');
    ctx.fillStyle = gr; ctx.fillRect(0, 0, VW, VH); }
  // air off the tips of the rear wing
  const ca = Math.cos(f.ang), sa = Math.sin(f.ang);
  ctx.strokeStyle = 'rgba(235,245,255,' + (.6 * k).toFixed(3) + ')';
  for (const s of [-7, 7]) {
    const p = proj(f.x - ca * 17 - sa * s, f.y - sa * 17 + ca * s), wob = Math.sin(performance.now() / 40 + s) * 1.5;
    ctx.beginPath(); ctx.moveTo(Math.round(p[0]) + .5, Math.round(p[1]) + .5);
    ctx.lineTo(Math.round(p[0] - dx * 18 * k + nx * wob) + .5, Math.round(p[1] - dy * 18 * k + ny * wob) + .5); ctx.stroke();
  }
}
// the tow: while the car is in another car's wake, thin streams of air flow past it on both
// sides, stronger the deeper in the wake (c.slip, 0..1). Not drawn while the DRS lines are on.
const TOW = { k: 0, ph: 0 };
function towDraw(dt, f, proj) {
  TOW.k += ((f && !(f.drsK > .05) ? f.slip || 0 : 0) - TOW.k) * Math.min(1, dt * 6);
  const k = TOW.k; if (k < .05) return;
  const sp = Math.hypot(f.vx, f.vy); if (sp < 60) return;
  TOW.ph += dt * sp * .02;
  const ca = Math.cos(f.ang), sa = Math.sin(f.ang);
  for (const side of [-1, 1]) for (let r = 0; r < 3; r++) {
    const off = side * (11 + r * 5), seg = 7, n = 6, a = (.55 - r * .13) * k;
    ctx.fillStyle = 'rgba(225,240,255,' + a.toFixed(3) + ')';
    for (let q = 0; q < n; q++) {   // dashes running from the nose back past the rear wing
      const t = ((q / n + TOW.ph * (1 + r * .2)) % 1), along = 26 - t * 64, wob = Math.sin(t * 9 + r * 2) * 1.2 * side;
      const p = proj(f.x + ca * along - sa * (off + wob), f.y + sa * along + ca * (off + wob));
      const p2 = proj(f.x + ca * (along - seg) - sa * (off + wob), f.y + sa * (along - seg) + ca * (off + wob));
      const fade = Math.sin(t * Math.PI);   // appear at the front, vanish at the back
      ctx.globalAlpha = fade; ctx.beginPath(); ctx.strokeStyle = ctx.fillStyle; ctx.lineWidth = 1;
      ctx.moveTo(Math.round(p[0]) + .5, Math.round(p[1]) + .5); ctx.lineTo(Math.round(p2[0]) + .5, Math.round(p2[1]) + .5); ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
}
// red at the edges of the screen when the car hits something: quick fade in, slower fade out
const HIT = { tgt: 0, a: 0 };
function hitFx(s) { HIT.tgt = Math.min(1, Math.max(HIT.tgt, .35 + s)); }
function hitDraw(dt) {
  HIT.a += (HIT.tgt - HIT.a) * Math.min(1, dt * 16); HIT.tgt = Math.max(0, HIT.tgt - dt * 1.3);
  if (HIT.a < .01) return;
  const gr = ctx.createRadialGradient(VW / 2, VH / 2, Math.min(VW, VH) * .3, VW / 2, VH / 2, Math.hypot(VW, VH) * .55);
  gr.addColorStop(0, 'rgba(220,20,24,0)'); gr.addColorStop(1, 'rgba(220,20,24,' + (.6 * HIT.a).toFixed(3) + ')');
  ctx.fillStyle = gr; ctx.fillRect(0, 0, VW, VH);
}
// rush of air when the flap opens
function drsWhoosh() {
  if (!AC || !S.audio) return;
  try {
    const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(), t = AC.currentTime;
    s.buffer = noiseBuf(); f.type = 'bandpass'; f.Q.value = 1.2;
    f.frequency.setValueAtTime(350, t); f.frequency.exponentialRampToValueAtTime(2600, t + .45);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.16, t + .08); g.gain.exponentialRampToValueAtTime(.0001, t + .6);
    s.connect(f); f.connect(g); g.connect(AC.destination); s.start(t, Math.random()); s.stop(t + .65);
  } catch (e) { }
  beep(1320, .09, .03, 'square');
}
