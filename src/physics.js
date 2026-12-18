'use strict';
// ================= cars & physics =================
function newCar(team, player, skill) {
  return { team, model: carModel(team), player, skill, aiGrip: 1, fuel: 100, tyre: 100, pit: null, inPit: false, fuelLap: 0, fuelUse: 0, x: 0, y: 0, vx: 0, vy: 0, ang: 0, steer: 0, yaw: 0, idx: 0, prevIdx: 0, lat: 0, surf: 0, lap: 0, half: true, prog: 0, lapStart: 0, best: Infinity, last: null, fin: false, finT: 0, avoid: 0, slip: 0, thr: 0, brk: 0, offT: 0, invalid: false, stuck: 0, wrongT: 0, laps: [] };
}
// AI opponents take corners faster on harder levels, with the extra grip to hold the line
function aiPace(c, d) { const D = DIFF[d] || DIFF[1], k = D.corner; c.aiCorner = k; c.aiGrip = k * k; c.aiTop = D.top; }   // aiTop: a touch more top speed on normal and hard
function placeCar(c, p) { c.x = p.x; c.y = p.y; c.ang = p.ang; c.vx = c.vy = 0; c.idx = c.prevIdx = p.idx; c.steer = 0; }
function locate(c, tr) {
  const N = tr.n; let best = c.idx, bd = 1e18;
  for (let k = -14; k <= 14; k++) { const i = (c.idx + k + N) % N, dx = c.x - tr.x[i], dy = c.y - tr.y[i], d = dx * dx + dy * dy; if (d < bd) { bd = d; best = i; } }
  c.prevIdx = c.idx; c.idx = best;
  c.lat = (c.x - tr.x[best]) * tr.nx[best] + (c.y - tr.y[best]) * tr.ny[best];
}
function physics(c, inp, dt, tr) {
  const T = c.team, th = tr.theme;
  const SP = !inp.analog && inp.prof;
  let rate = inp.analog ? 12 : 6.5;
  if (SP) rate = (Math.abs(inp.steer) < Math.abs(c.steer) || inp.steer * c.steer < 0) ? SP.ret : SP.rate;
  c.steer += clamp(inp.steer - c.steer, -dt * rate, dt * rate);
  const ch = Math.cos(c.ang), sh = Math.sin(c.ang);
  let vf = c.vx * ch + c.vy * sh, vl = -c.vx * sh + c.vy * ch;
  const off = c.surf >= 2, gm = c.surf === 3 ? .4 : off ? th.offGrip : 1;
  const drs = c.drsK || 0, vtop = VTOP * T.top * (c.aiTop || 1) * (1 + c.slip * .06 + drs * DRS_TOP - (G && G.wet ? G.wet * WET_TOP : 0)) * (c.pit ? 0 : 1) + (c.pit ? PIT_V : 0);
  const sim = G && G.sim, pw = (sim ? simPower(c) : 1) * (c.hp != null ? .9 + c.hp * .001 : 1);
  let a = 0;
  if (inp.thr > 0) a += inp.thr * ACC * T.power * pw * Math.max(0, 1 - (Math.max(vf, 0) / vtop) ** 2) * (vf < 60 ? .85 + vf / 400 : 1) * wetTraction(vf);
  if (inp.brk > 0) { if (vf > 8) a -= inp.brk * BRAKE * (T.brake || 1) * (off ? .55 : 1) * wetK(); else if (!inp.thr) a -= 140; }
  vf += a * dt;
  vf -= vf * dt * (.06 * (1 - drs * .25) + (c.surf === 3 ? 2.2 : off ? th.offDrag : 0));
  if (vf < -70) vf = -70;
  const sp = Math.abs(vf), aLat = latGrip(sp, T.grip * gm * c.aiGrip * (sim ? simGrip(c) : 1) * wetK());
  const maxYaw = Math.min(3.4, aLat * 1.12 / Math.max(sp, 28)) * clamp(sp / 22, 0, 1) * (T.agil || 1);
  const sv = SP && SP.exp !== 1 ? Math.sign(c.steer) * Math.pow(Math.abs(c.steer), SP.exp) : c.steer;
  const steerIn = inp.analog ? c.steer : sv * (1 - (SP ? SP.red : .25) * clamp(sp / VTOP, 0, 1));
  c.yaw = steerIn * maxYaw * (vf < 0 ? -1 : 1);
  const dvl = Math.min(Math.abs(vl), aLat * dt * 1.05); vl -= Math.sign(vl) * dvl;
  c.slide = Math.abs(vl);
  c.vx = vf * ch - vl * sh; c.vy = vf * sh + vl * ch;
  c.ang += c.yaw * dt;
  c.x += c.vx * dt; c.y += c.vy * dt;
  c.vf = vf;
  locate(c, tr);
  const i = c.idx, side = c.lat >= 0 ? 1 : -1, al = Math.abs(c.lat), half = tr.tw / 2;
  if (al < half) c.surf = 0;
  else if (al < half + 8 && (side > 0 ? tr.kp[i] : tr.kn[i])) c.surf = 1;
  else if ((side > 0 ? tr.gp[i] : tr.gn[i]) && al > half + 12 && al < wallAt(tr, i, side) - 3) c.surf = 3;
  else c.surf = 2;
  if (tr.pit && side === tr.pit.s && c.surf) { const q = pitQ(tr, i); if (q >= 0 && al < wallAt(tr, i, side) + LANE * pitTaper(tr.pit, q)) c.surf = 0; }   // pit entry, lane and exit: all tarmac
  let lim = wallAt(tr, i, side) - 7, inner = -Infinity;
  if (G && G.pits && tr.pit && side === tr.pit.s) { const L = pitLimits(c, tr, i, al); if (L) { inner = L[0]; lim = L[1]; } } else c.inPit = false;
  if (c.inPit) c.surf = 0;
  if (al < inner) { // pit wall, seen from the pit lane
    const pen = inner - al, nx = tr.nx[i] * side, ny = tr.ny[i] * side;
    c.x += nx * pen; c.y += ny * pen; c.lat = side * inner;
    const vn = c.vx * nx + c.vy * ny; if (vn < 0) { c.vx -= nx * vn * 1.35; c.vy -= ny * vn * 1.35; c.vx *= .9; c.vy *= .9; }
    // and turn the car along the wall, so a slow car nosed into it (leaving its box) is not pinned there
    if (angDiff(c.ang, tr.a[i]) * side < 0) c.ang += angDiff(tr.a[i], c.ang) * .15;
  }
  if (al > lim) {
    const pen = al - lim, nx = tr.nx[i] * side, ny = tr.ny[i] * side;
    c.x -= nx * pen; c.y -= ny * pen; c.lat = side * lim;
    const vn = c.vx * nx + c.vy * ny;
    if (vn > 0) {
      c.vx -= nx * vn * 1.35; c.vy -= ny * vn * 1.35; const k = vn > 40 ? .86 : .97; c.vx *= k; c.vy *= k;
      const tang = c.vx * tr.tx[i] + c.vy * tr.ty[i]; c.ang += angDiff(tang >= 0 ? tr.a[i] : tr.a[i] + Math.PI, c.ang) * Math.min(1, vn / 300);
      if (vn > 45) { spark(c.x + nx * 7, c.y + ny * 7, vn); if (c.player) { thud(vn); G.shake = Math.min(6, vn / 40); hitFx(vn / 180); dmgHit(c, (vn - 45) * .12); haptic(clamp(vn * .45, 30, 140), clamp(vn / 250, .4, 1), 0, true); } else dmgHit(c, (vn - 45) * .12); }
    }
  }
}
function collide(cars) {
  const R = 7.2;
  for (let a = 0; a < cars.length; a++) for (let b = a + 1; b < cars.length; b++) {
    const A = cars[a], B = cars[b];
    if ((A.inPit || A.pit || (A.wantPit && pitQ(G.tr, A.idx) >= 0)) && (B.inPit || B.pit || (B.wantPit && pitQ(G.tr, B.idx) >= 0))) continue;   // no contact between cars in (or turning into) the pit lane: nobody gets stuck behind a stopped car
    if (Math.abs(A.x - B.x) > 40 || Math.abs(A.y - B.y) > 40) continue;
    // share of the push each car takes: between a human and an AI car, the AI takes most of it
    const hA = !!(A.player || A.remote), hB = !!(B.player || B.remote), wA = hA === hB ? 1 : hA ? .25 : 1.75, wB = 2 - wA;
    for (const oa of [-9, 9]) for (const ob of [-9, 9]) {
      const ax = A.x + Math.cos(A.ang) * oa, ay = A.y + Math.sin(A.ang) * oa, bx = B.x + Math.cos(B.ang) * ob, by = B.y + Math.sin(B.ang) * ob;
      const dx = bx - ax, dy = by - ay, d = Math.hypot(dx, dy);
      if (d < 2 * R && d > .01) {
        const nx = dx / d, ny = dy / d, pen = (2 * R - d) / 2;
        A.x -= nx * pen * wA; A.y -= ny * pen * wA; B.x += nx * pen * wB; B.y += ny * pen * wB;
        const rv = (B.vx - A.vx) * nx + (B.vy - A.vy) * ny;
        if (rv < 0) { const j = -rv * .6; A.vx -= nx * j * wA; A.vy -= ny * j * wA; B.vx += nx * j * wB; B.vy += ny * j * wB; if ((A.player || B.player) && -rv > 30) { thud(-rv * .7); G.shake = Math.min(4, -rv / 50); hitFx(-rv / 260); haptic(clamp(-rv * .5, 25, 110), clamp(-rv / 200, .3, .9), 0, true); }
          if (-rv > 30) { dmgHit(A, (-rv - 30) * .08); dmgHit(B, (-rv - 30) * .08); } }
      }
    }
  }
}
const AI_ROOM = 22;   // lateral distance (px, centre to centre) the AI leaves to a human driver
function aiInput(c, tr) {
  const N = tr.n, sp = Math.hypot(c.vx, c.vy), ca = Math.cos(c.ang), sa = Math.sin(c.ang);
  let want = 0, block = Infinity;
  for (const o of G.cars) {
    if (o === c) continue;
    const dx = o.x - c.x, dy = o.y - c.y, fwd = dx * ca + dy * sa;
    if (fwd > 6 && fwd < 85) { const side = -dx * sa + dy * ca;
      if ((o.player || o.remote) && Math.abs(o.lat - c.lat) < 30) {   // a human ahead: go round on the side with more room, clearly
        const up = tr.tw / 2 - o.lat > tr.tw / 2 + o.lat; want = clamp((up ? o.lat + AI_ROOM + 2 : o.lat - AI_ROOM - 2) - tr.line[c.idx], -48, 48); continue;
      }
      if (Math.abs(side) < 17) { want = side > 0 ? -22 : 22; const ov = o.vx * ca + o.vy * sa; if (fwd < 40) block = Math.min(block, ov); } }
  }
  // the tow: on a straight, an AI car with nobody right in front lines up behind the car ahead to
  // use its wake; once close, the avoiding above pulls it out to the side for the pass
  if (!want && sp > VTOP * .55) {
    let straight = true; for (let k = 2; k <= 26 && straight; k += 4) if (tr.prof[(c.idx + k) % N] < VTOP * .95) straight = false;
    if (straight) {
      let best = 999, tgt = null;
      for (const o of G.cars) { if (o === c || o.inPit || o.out) continue; const dx = o.x - c.x, dy = o.y - c.y, f = dx * ca + dy * sa; if (f > 40 && f < 170 && f < best && Math.abs(-dx * sa + dy * ca) < 34) { best = f; tgt = o; } }
      if (tgt) want = clamp(tgt.lat - tr.line[(c.idx + 4) % N], -30, 30);
    }
  }
  c.avoid += (want - c.avoid) * .04;
  const la = 2 + Math.round((16 + sp * .2) / tr.sp), j = (c.idx + la) % N;
  let off = tr.line[j] + c.avoid, humanCap = Infinity;
  // Human drivers (the player, the other players in LAN) are given room: alongside, the AI keeps
  // a car's width away and never closes the door; close behind one, it closes up and goes for the
  // pass on the side with more room, but lifts rather than ramming. A compromise: racing, not
  // bumping.
  for (const o of G.cars) {
    if (o === c || !(o.player || o.remote) || o.out || o.inPit) continue;
    const dx = o.x - c.x, dy = o.y - c.y, fwd = dx * ca + dy * sa, dl = o.lat - c.lat;
    if (fwd < -34 || fwd > 80 || Math.abs(dl) > 40) continue;
    const ov = o.vx * ca + o.vy * sa;
    if (fwd > -26 && fwd < 26) {   // side by side
      const s = dl >= 0 ? 1 : -1, lim = o.lat - s * AI_ROOM;
      off = s > 0 ? Math.min(off, lim) : Math.max(off, lim);
      if (Math.abs(lim) > tr.tw / 2 + 2 && fwd > 14) humanCap = Math.min(humanCap, ov - 8);   // clearly behind and no room beside: wait
    } else if (fwd >= 26 && Math.abs(dl) < 16) humanCap = Math.min(humanCap, ov + 6 + (fwd - 26) * 2);   // right behind: close up, but do not ram
  }
  if (c.rejoin > G.t) off = c.lat + clamp(off - c.lat, -9, 9);   // just out of the pits: back to the racing line gently
  off = clamp(off, -tr.tw / 2 + 8, tr.tw / 2 - 8);
  const tx = tr.x[j] + tr.nx[j] * off, ty = tr.y[j] + tr.ny[j] * off;
  const err = angDiff(Math.atan2(ty - c.y, tx - c.x), c.ang);
  let vt = Infinity; for (let k = 1; k <= 3; k++) vt = Math.min(vt, tr.prof[(c.idx + k) % N]);
  vt = vt < VTOP * .98 ? vt * c.skill * (c.aiCorner || 1) * Math.sqrt(c.team.grip * (G.sim ? simGrip(c) : 1) * wetK()) : 9999;
  if (c.surf >= 2) vt = Math.min(vt, 170);
  if (block < vt && block > 30 && Math.abs(c.avoid) < 12) vt = Math.max(block - 4, 40);
  if (humanCap < vt) vt = Math.max(humanCap, 30);
  const vf = c.vx * ca + c.vy * sa;
  const res = { thr: vf < vt - 3 ? 1 : 0, brk: vf > vt + 6 ? clamp((vf - vt) / 25, .35, 1) : 0, steer: clamp(err * 3.1, -1, 1), analog: true };
  return G.pits && c.wantPit && !c.pit ? pitApproach(c, tr, res) : res;
}
function resetCar(c) {
  if (!c || G.phase !== 'run') return;
  const tr = G.tr, i = c.idx; c.x = tr.x[i] + tr.nx[i] * tr.line[i] * .5; c.y = tr.y[i] + tr.ny[i] * tr.line[i] * .5; c.ang = tr.a[i]; c.vx = c.vy = 0; c.steer = 0;
  if (c.player && G.mode === 'tt') c.invalid = true;   // qualifying: the lap still counts, the time lost is the penalty
}

// ================= particles & skids =================
const parts = [];
function spark(x, y, v) { for (let k = 0; k < 8; k++) { const a = Math.random() * TAU, s = 30 + Math.random() * v * .4; parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, t: .35 + Math.random() * .3, c: Math.random() < .5 ? '#ffd23f' : '#ff8a2a', z: 3 }); } }
function dust(c, col) { if (parts.length > 260) return; const a = c.ang + Math.PI + (Math.random() - .5) * .8, s = 20 + Math.random() * 40; parts.push({ x: c.x - Math.cos(c.ang) * 12, y: c.y - Math.sin(c.ang) * 12, vx: Math.cos(a) * s + c.vx * .2, vy: Math.sin(a) * s + c.vy * .2, t: .5 + Math.random() * .4, c: col, z: 1, big: 1 }); }
function skid(c, tr, a) {
  const g = groundCtx(tr, c.x, c.y); if (!g) return; g.fillStyle = 'rgba(15,15,18,' + a + ')';
  const ca = Math.cos(c.ang), sa = Math.sin(c.ang);
  for (const s of [-6, 6]) { const x = c.x - ca * 10 - sa * s, y = c.y - sa * 10 + ca * s; g.fillRect(x - 1, y - 1, 3, 3); }
}
