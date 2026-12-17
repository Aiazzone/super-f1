'use strict';
// ================= extra world animations (Options → Graphics → Extra animations) =================
// Purely for looks, nothing here touches the race:
//  - birds: now and then a flock (in a V or loose) or two or three birds cross the screen high
//    above the circuit, with their shadow on the ground; none at night, fewer in the rain;
//  - the TV helicopter: it films the player from the left edge, comes closer to the track, flies
//    ahead of the car, climbs and comes down, leaning in the turns, then leaves by the top or the
//    bottom of the screen and comes back later;
//  - seagulls instead of small birds at the seaside circuit, butterflies over the grass of the park;
//  - a big advertising blimp drifting slowly along one side of the view, with its shadow on the ground;
//  - aerobatic jets with coloured smoke trails over the grid at the start and when you finish;
//  - confetti and coloured smoke from the grandstands when the leader goes by;
//  - flags waving in the wind on the grandstand roofs;
//  - grass, leaves, sand and small stones thrown up by cars that leave the track.
const AMB = { birds: [], next: 4, heli: null, heliT: 6, blimp: null, blimpT: 25, jets: [], jetStart: false, jetEnd: false,
  conf: [], smoke: [], flies: [], deb: [], wind: 0, t: 0 };
function ambReset() {
  Object.assign(AMB, { birds: [], next: 3 + Math.random() * 4, heli: null, heliT: 5 + Math.random() * 6, blimp: null, blimpT: 20 + Math.random() * 25,
    jets: [], jetStart: false, jetEnd: false, conf: [], smoke: [], flies: [], deb: [], wind: Math.random() * TAU, t: 0, lcx: null, lcy: null });
}

// ---- birds: world coordinates, height above the ground in pixels ----
// High up, birds would cross the view in a second at racing speed and nobody would see them: they
// drift along with the camera (BIRD_DRIFT of its motion), like things far away, and are spawned
// mostly ahead of the car, so the player drives towards them.
const BIRD_DRIFT = .72;
function ambSpawnFlock(g, cam, R) {
  const f = g.focus || g.cars[0], fwd = f ? f.ang : 0, a = Math.random() < .7 ? fwd + (Math.random() - .5) * 1.6 : Math.random() * TAU;
  const x0 = cam.x + Math.cos(a) * R * .9, y0 = cam.y + Math.sin(a) * R * .9;
  const dir = a + Math.PI + (Math.random() - .5) * 1.4, gull = !!g.tr.def.sea, sp = (gull ? 26 : 34) + Math.random() * 20, h = 50 + Math.random() * 40;
  const vx = Math.cos(dir) * sp, vy = Math.sin(dir) * sp, flock = Math.random() < .55;
  const n = gull ? 2 + Math.floor(Math.random() * 3) : flock ? 5 + Math.floor(Math.random() * 8) : 2 + Math.floor(Math.random() * 2);
  const vshape = !gull && flock && Math.random() < .6, bx = -Math.cos(dir), by = -Math.sin(dir), px = -by, py = bx;
  for (let k = 0; k < n; k++) {
    let u, v;   // u: behind the leader, v: to the side
    if (vshape) { const r = Math.ceil(k / 2), side = k % 2 ? 1 : -1; u = r * 11; v = side * r * 10; }
    else { u = Math.random() * (flock ? 56 : 26); v = (Math.random() - .5) * (flock ? 56 : 24); }
    AMB.birds.push({ x: x0 + bx * u + px * v, y: y0 + by * u + py * v, h: h + (Math.random() - .5) * 8, vx, vy,
      ph: Math.random() * TAU, fr: gull ? 4 : 7 + Math.random() * 3, glide: 0, gull, col: gull ? '#f4f4ee' : Math.random() < .5 ? '#1c1d24' : '#2b2c35' });
  }
}
function ambStepBirds(dt, g, cam, R) {
  const night = g.tr.theme.night, wet = g.wet || 0;
  const dx = AMB.lcx == null ? 0 : cam.x - AMB.lcx, dy = AMB.lcy == null ? 0 : cam.y - AMB.lcy; AMB.lcx = cam.x; AMB.lcy = cam.y;
  const jump = Math.hypot(dx, dy) > 300;   // a restart or a new race: no drift
  AMB.next -= dt;
  if (AMB.next <= 0) {
    if (!night && Math.random() > wet * .6) ambSpawnFlock(g, cam, R);
    AMB.next = 7 + Math.random() * 11;
  }
  for (const b of AMB.birds) {
    b.x += b.vx * dt + (jump ? 0 : dx * BIRD_DRIFT); b.y += b.vy * dt + (jump ? 0 : dy * BIRD_DRIFT); b.ph += dt * b.fr;
    if (b.glide > 0) b.glide -= dt; else if (Math.random() < dt * (b.gull ? .6 : .25)) b.glide = b.gull ? 1.5 + Math.random() * 2 : .6 + Math.random();   // flap, glide, flap
  }
  AMB.birds = AMB.birds.filter(b => Math.hypot(b.x - cam.x, b.y - cam.y) < R + 140);
}
function ambDrawBirds(ctx, g, proj) {
  if (!AMB.birds.length) return;
  const shadow = !g.tr.theme.night;
  for (const b of AMB.birds) {   // shadows on the ground, offset like every other shadow
    if (!shadow) break;
    const p = proj(b.x, b.y), x = Math.round(p[0] + b.h * SH_DX * .6), y = Math.round(p[1] + b.h * SH_DY * .6);
    ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.fillRect(x - 3, y, 7, 1);
  }
  for (const b of AMB.birds) {
    const p = proj(b.x, b.y), x = Math.round(p[0]), y = Math.round(p[1] - b.h * SQ);
    if (x < -10 || x > VW + 10 || y < -10 || y > VH + 10) continue;
    const up = b.glide > 0 ? 0 : Math.sin(b.ph) > 0 ? 1 : -1;   // wings up, level, down
    ctx.fillStyle = b.col;
    if (b.gull) {   // seagull: white, wide wings with dark tips
      ctx.fillRect(x - 1, y, 3, 2); ctx.fillRect(x - 5, y - up, 4, 1); ctx.fillRect(x + 2, y - up, 4, 1);
      ctx.fillStyle = '#3a3c44'; ctx.fillRect(x - 6, y - up * 2, 1, 1); ctx.fillRect(x + 6, y - up * 2, 1, 1); continue;
    }
    ctx.fillRect(x, y, 2, 2);                                     // body
    ctx.fillRect(x - 3, y - up, 3, 1); ctx.fillRect(x + 2, y - up, 3, 1);   // wings
    if (up) { ctx.fillRect(x - 4, y - up * 2, 1, 1); ctx.fillRect(x + 5, y - up * 2, 1, 1); }
    else { ctx.fillRect(x - 4, y + 1, 1, 1); ctx.fillRect(x + 5, y + 1, 1, 1); }
  }
}

// ---- TV helicopter: screen coordinates ----
// It flies with simple physics (it accelerates towards a target point and brakes), leans into the
// turns and dips its nose when it speeds up. A random plan of moves, one after the other:
//  hover    at the left edge, away from the racing line, filming the player;
//  close    a bit nearer the track;
//  lead     ahead of the player, above the car, still filming it;
//  and now and then it climbs or comes down (smaller or bigger, shadow farther or nearer);
//  exit     it turns to the top or the bottom of the screen and leaves fast; it comes back later.
function heliPlace(H, mode) {
  const narrow = VW < 320;
  H.mode = mode; H.mt = 0;
  if (mode === 'hover') { H.tx = Math.max(24, VW * .07); H.ty = VH * (narrow ? .42 : .5 + Math.random() * .22); H.dur = 6 + Math.random() * 8; }
  else if (mode === 'close') { H.tx = VW * (narrow ? .14 : .2 + Math.random() * .06); H.ty = VH * (narrow ? .45 : .45 + Math.random() * .25); H.dur = 4 + Math.random() * 4; }
  else if (mode === 'lead') { H.tx = VW * (narrow ? .28 : .3 + Math.random() * .08); H.ty = VH * (.2 + Math.random() * .08); H.dur = 4 + Math.random() * 5; }
  else if (mode === 'exit') { H.up = Math.random() < .5; H.dur = 99; }
  if (Math.random() < .5) H.th = .7 + Math.random() * .7;   // change height: .7 low ... 1.4 high
}
function ambStepHeli(dt, g, f, proj) {
  let H = AMB.heli;
  if (!H) {
    AMB.heliT -= dt; if (AMB.heliT > 0) return;
    H = AMB.heli = { x: -40, y: VH * .55, vx: 70, vy: 0, ang: 0, bank: 0, pitch: 0, h: 1, th: 1, rot: 0, t: 0, blink: 0, life: 30 + Math.random() * 30 };
    heliPlace(H, 'hover');
  }
  H.t += dt; H.mt += dt; H.rot += dt * 38; H.blink += dt;
  H.h += (H.th - H.h) * (1 - Math.exp(-dt * .8));
  // next move
  if (H.mode !== 'exit' && H.mt > H.dur) {
    if (H.t > H.life) heliPlace(H, 'exit');
    else { const r = Math.random(); heliPlace(H, r < .38 ? 'hover' : r < .68 ? 'close' : 'lead'); }
  }
  let ax, ay;
  if (H.mode === 'exit') {   // nose up or down the screen, full speed
    ax = (H.up ? 0 : 0) - H.vx * .6; ay = (H.up ? -1 : 1) * 160;
  } else {                   // spring towards the target, the further the stronger, with braking
    const ex = H.tx - H.x, ey = H.ty - H.y + Math.sin(H.t * 1.1) * 3;
    ax = ex * 2.2 - H.vx * 2.1; ay = ey * 2.2 - H.vy * 2.1;
    const a = Math.hypot(ax, ay), amax = 140; if (a > amax) { ax *= amax / a; ay *= amax / a; }
  }
  H.vx += ax * dt; H.vy += ay * dt;
  const sp = Math.hypot(H.vx, H.vy), vmax = H.mode === 'exit' ? 190 : 110; if (sp > vmax) { H.vx *= vmax / sp; H.vy *= vmax / sp; }
  H.x += H.vx * dt; H.y += H.vy * dt;
  if (H.mode === 'exit' && (H.y < -50 || H.y > VH + 50)) { AMB.heli = null; AMB.heliT = 15 + Math.random() * 20; return; }
  // heading: along the way when it moves fast, else turned to film the player
  const p = proj(f.x, f.y), look = Math.atan2(p[1] - H.y, p[0] - H.x), move = Math.atan2(H.vy, H.vx);
  const want = H.mode === 'exit' ? move : sp > 55 ? move : look;
  H.ang += angDiff(want, H.ang) * (1 - Math.exp(-dt * (H.mode === 'exit' ? 3 : 2)));
  // lean: sideways with the acceleration across the heading, nose down when speeding up
  // (a helicopter moves by tilting its rotor: it leans towards where it is going, more the faster it goes)
  const c = Math.cos(H.ang), s = Math.sin(H.ang), side = -ax * s + ay * c, along = ax * c + ay * s;
  const vside = -H.vx * s + H.vy * c, vfwd = H.vx * c + H.vy * s;
  H.bank += (clamp(side / 120 + vside / 90, -.7, .7) - H.bank) * (1 - Math.exp(-dt * 4));
  H.pitch += (clamp(along / 160 + vfwd / 260, -.45, .45) - H.pitch) * (1 - Math.exp(-dt * 4));
}
function ambDrawHeli(ctx, g) {
  const H = AMB.heli; if (!H) return;
  const night = g.tr.theme.night, sc = .75 + H.h * .3, sy = 1 - Math.abs(H.bank) * .45, sx = 1 - Math.abs(H.pitch) * .25;
  // shadow on the ground: farther and fainter the higher it flies
  if (!night) {
    ctx.save(); ctx.translate(Math.round(H.x + 22 * H.h), Math.round(H.y + 34 * H.h)); ctx.rotate(H.ang); ctx.scale(sc * .9 * sx, sc * .9 * sy);
    ctx.globalAlpha = .2 - H.h * .05; ctx.fillStyle = '#000';
    ctx.fillRect(-21, -1, 15, 2); ctx.fillRect(-23, -4, 3, 8); ctx.beginPath(); ctx.ellipse(0, 0, 8, 5, 0, 0, TAU); ctx.fill();
    ctx.restore();
  }
  ctx.save(); ctx.translate(Math.round(H.x), Math.round(H.y)); ctx.rotate(H.ang); ctx.scale(sc * sx, sc * sy);
  const lean = H.bank > 0 ? 1 : -1;   // the lower side of a leaning body is in shade
  ctx.fillStyle = '#2a2d36'; ctx.fillRect(-4, -6, 9, 1); ctx.fillRect(-4, 5, 9, 1);   // skids
  ctx.fillStyle = '#e8e4da'; ctx.fillRect(-21, -1, 15, 2);
  ctx.fillStyle = '#d9372e'; ctx.fillRect(-23, -4, 3, 8); ctx.fillRect(-14, -1, 3, 2);
  ctx.fillStyle = '#f0ede4'; ctx.beginPath(); ctx.ellipse(0, 0, 8, 5, 0, 0, TAU); ctx.fill();
  if (Math.abs(H.bank) > .12) { ctx.fillStyle = 'rgba(40,44,60,.35)'; ctx.beginPath(); ctx.ellipse(0, lean * 2.5, 8, 2.5, 0, 0, TAU); ctx.fill(); }
  ctx.fillStyle = '#d9372e'; ctx.fillRect(-7, -1, 11, 2);                              // stripe
  ctx.fillStyle = '#3a5a78'; ctx.beginPath(); ctx.ellipse(4, 0, 4, 3.6, 0, -1.3, 1.3); ctx.fill();   // windscreen
  ctx.fillStyle = '#1b1b20'; ctx.fillRect(7, 2, 3, 3);                                  // camera pod
  if ((H.blink % 1) < .5) { ctx.fillStyle = '#ff3a2a'; ctx.fillRect(8, 3, 1, 1); }      // recording
  // main rotor: two blades turning fast, with a faint disc
  ctx.globalAlpha = .12; ctx.fillStyle = '#e8eef5'; ctx.beginPath(); ctx.arc(0, 0, 15, 0, TAU); ctx.fill();
  ctx.globalAlpha = .7; ctx.strokeStyle = '#2a2d36'; ctx.lineWidth = 1.4;
  for (let k = 0; k < 2; k++) { const a = H.rot + k * Math.PI / 2; ctx.beginPath(); ctx.moveTo(-Math.cos(a) * 15, -Math.sin(a) * 15); ctx.lineTo(Math.cos(a) * 15, Math.sin(a) * 15); ctx.stroke(); }
  ctx.globalAlpha = 1; ctx.fillStyle = '#2a2d36'; ctx.fillRect(-1, -1, 2, 2);
  if (night) { ctx.fillStyle = (H.blink % .8) < .15 ? '#ff4040' : '#5a1a1a'; ctx.fillRect(-23, -1, 1, 1); }   // anti-collision light
  ctx.restore();
}

// ---- advertising blimp: screen coordinates, it drifts slowly along one side of the view ----
// Big and high up: it moves up or down the screen along the right edge (the left one when the
// helicopter is away), well away from the racing line, with its shadow far below on the ground.
function ambStepBlimp(dt, g, cam, R) {
  if (!AMB.blimp) {
    AMB.blimpT -= dt; if (AMB.blimpT > 0) return;
    const br = BRANDS[8 + Math.floor(Math.random() * (BRANDS.length - 8))], down = Math.random() < .5, narrow = VW < 320;
    const left = !AMB.heli && Math.random() < .35, sc = narrow ? 1.5 : 2.2;
    AMB.blimp = { x: VW * (left ? (narrow ? .17 : .11) : (narrow ? .83 : .89)), y: down ? -40 * sc : VH + 40 * sc, vy: (down ? 1 : -1) * (narrow ? 9 : 11),
      sc, ph: Math.random() * TAU, img: billImage(br, 30, 7, 1), fin: br[1] };
  }
  const B = AMB.blimp; B.y += B.vy * dt; B.ph += dt * .4;
  if (B.y < -50 * B.sc || B.y > VH + 50 * B.sc) { AMB.blimp = null; AMB.blimpT = 45 + Math.random() * 45; }
}
// the tail seen from above: two swept fins going out from the back of the envelope, and the
// upper fin as a thin ridge along the middle, all in the sponsor's colour with a dark edge
function blimpFins(ctx, col, edge) {
  const P = pts => { ctx.beginPath(); ctx.moveTo(pts[0], pts[1]); for (let k = 2; k < pts.length; k += 2) ctx.lineTo(pts[k], pts[k + 1]); ctx.closePath(); ctx.fill(); };
  ctx.fillStyle = edge; P([-14, -6, -21, -13.5, -27.5, -13.5, -25, -3]); P([-14, 6, -21, 13.5, -27.5, 13.5, -25, 3]);
  ctx.fillStyle = col; P([-15, -6, -21.5, -12.5, -26.5, -12.5, -24, -3.5]); P([-15, 6, -21.5, 12.5, -26.5, 12.5, -24, 3.5]);
  ctx.fillStyle = edge; ctx.fillRect(-28, -1.5, 12, 3); ctx.fillStyle = col; ctx.fillRect(-27, -1, 11, 2);
}
function ambDrawBlimp(ctx, g, proj) {
  const B = AMB.blimp; if (!B) return;
  const night = g.tr.theme.night, x = Math.round(B.x + Math.sin(B.ph) * 6), y = Math.round(B.y), a = (B.vy > 0 ? Math.PI / 2 : -Math.PI / 2) + Math.sin(B.ph * 1.3) * .06;
  if (!night) { ctx.save(); ctx.translate(x + 26 * B.sc, y + 40 * B.sc); ctx.rotate(a); ctx.scale(B.sc, B.sc); ctx.globalAlpha = .12; ctx.fillStyle = '#000'; ctx.beginPath(); ctx.ellipse(0, 0, 25, 8, 0, 0, TAU); ctx.fill(); blimpFins(ctx, '#000', '#000'); ctx.restore(); }
  ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.scale(B.sc, B.sc);
  blimpFins(ctx, css(B.fin), '#3a3d46');   // tail fins, under the back of the envelope
  ctx.fillStyle = '#b9bcc6'; ctx.beginPath(); ctx.ellipse(0, 0, 25, 8, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#eef0f4'; ctx.beginPath(); ctx.ellipse(1, -2, 22, 5, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.fillRect(-12, -5, 22, 1);                 // shine
  ctx.drawImage(B.img, -15, -3);
  ctx.fillStyle = '#4a4d56'; ctx.fillRect(-3, 7, 7, 2); ctx.fillStyle = '#9ec4e8'; ctx.fillRect(2, 7, 2, 1);   // gondola and window
  if (night) { ctx.fillStyle = (AMB.t % 1) < .2 ? '#ff4040' : '#552020'; ctx.fillRect(24, 0, 1, 1); }
  ctx.restore();
}

// ---- aerobatic jets: a V of five with smoke in the colours of the country's flag ----
const JET_COL = ['#2fa84f', '#f5f1e6', '#e8202a'];
function ambJets(g, cam, R) {
  const a = (g.focus || g.cars[0]).ang + Math.PI / 2 * (Math.random() < .5 ? 1 : -1) + (Math.random() - .5) * .6;
  const dx = Math.cos(a), dy = Math.sin(a), px = -dy, py = dx, x0 = cam.x - dx * (R + 60), y0 = cam.y - dy * (R + 60);
  const fc = FLAG_SMOKE[g.tr.def.country] || JET_COL, cols = [fc[0], fc[0], fc[1], fc[2], fc[2]];   // left to right like the flag
  for (let k = 0; k < 5; k++) {
    const r = Math.abs(k - 2), side = k < 2 ? -1 : 1;
    AMB.jets.push({ x: x0 - dx * r * 16 + px * side * r * 14, y: y0 - dy * r * 16 + py * side * r * 14, vx: dx * 240, vy: dy * 240, h: 120, col: cols[k], trail: [], tt: 0 });
  }
}
function ambStepJets(dt, g, cam, R) {
  if (!g.demo && g.mode !== 'tt' && g.mode !== 'quali') {
    if (!AMB.jetStart && g.phase === 'lights' && g.lt > .8) { AMB.jetStart = true; ambJets(g, cam, R); }
    if (!AMB.jetEnd && g.player && g.player.fin) { AMB.jetEnd = true; ambJets(g, cam, R); }
  }
  for (const j of AMB.jets) {
    if (!j.gone) { j.x += j.vx * dt; j.y += j.vy * dt; j.tt += dt; if (j.tt > .04) { j.tt = 0; j.trail.push({ x: j.x, y: j.y, age: 0 }); } }
    for (const q of j.trail) q.age += dt;
    j.trail = j.trail.filter(q => q.age < 3.2);
    if (!j.gone && Math.hypot(j.x - cam.x, j.y - cam.y) > R + 260) j.gone = true;
  }
  AMB.jets = AMB.jets.filter(j => !j.gone || j.trail.length);
}
// a jet seen from above, nose to +x, about 22 x 16 px: swept wings, tail planes, canopy, a stripe
function jetShape(ctx, body, light, stripe) {
  const P = (pts, col) => { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(pts[0], pts[1]); for (let k = 2; k < pts.length; k += 2) ctx.lineTo(pts[k], pts[k + 1]); ctx.closePath(); ctx.fill(); };
  P([2, -1.5, -4, -8, -7, -8, -4, -1.5, -4, 1.5, -7, 8, -4, 8, 2, 1.5], body);          // wings
  P([-7, -1, -11, -5, -12.5, -5, -11, -1, -11, 1, -12.5, 5, -11, 5, -7, 1], body);      // tail planes
  P([11, 0, 7, -2, -12, -1.6, -12, 1.6, 7, 2], light);                                 // fuselage
  P([-2, -6.8, -5.5, -7.2, -6.2, -7.2, -3, -2.2], stripe); P([-2, 6.8, -5.5, 7.2, -6.2, 7.2, -3, 2.2], stripe);   // wing tips
  ctx.fillStyle = stripe; ctx.fillRect(-10, -.6, 14, 1.2);                               // stripe along the body
  ctx.fillStyle = '#3a5a78'; ctx.beginPath(); ctx.ellipse(5, 0, 2.6, 1.1, 0, 0, TAU); ctx.fill();   // canopy
  ctx.fillStyle = '#9ec4e8'; ctx.fillRect(4.5, -.5, 1.5, .6);
  ctx.fillStyle = '#ffb347'; ctx.fillRect(-13.5, -.8, 1.5, 1.6);                          // engine glow
}
function ambDrawJets(ctx) {
  for (const j of AMB.jets) {   // smoke: puffs that grow and fade
    ctx.fillStyle = j.col;
    for (const q of j.trail) { const p = AMB.proj(q.x, q.y), r = 2 + q.age * 3; ctx.globalAlpha = Math.max(0, .75 * (1 - q.age / 3.2)); ctx.fillRect(Math.round(p[0] - r), Math.round(p[1] - j.h - r), Math.round(r * 2), Math.round(r * 2)); }
  }
  ctx.globalAlpha = 1;
  for (const j of AMB.jets) {
    if (j.gone) continue;
    const p = AMB.proj(j.x, j.y), q = AMB.proj(j.x + j.vx, j.y + j.vy), a = Math.atan2(q[1] - p[1], q[0] - p[0]);
    ctx.save(); ctx.translate(Math.round(p[0] + 30), Math.round(p[1] - j.h + 46)); ctx.rotate(a); ctx.globalAlpha = .14; jetShape(ctx, '#000', '#000', '#000'); ctx.restore();   // shadow
    ctx.save(); ctx.translate(Math.round(p[0]), Math.round(p[1] - j.h)); ctx.rotate(a);
    jetShape(ctx, '#1f4fb8', '#f5f1e6', j.col);
    ctx.restore();
  }
}

// ---- grandstands: confetti and coloured smoke for the leader, flags on the roofs ----
const CONF_COL = ['#e8202a', '#ffd23f', '#2fa84f', '#2456c9', '#f5f1e6', '#f08a2c', '#e85a8a'];
function standPt(s, u, v) { const c = Math.cos(s.ang), n = Math.sin(s.ang); return [s.x + c * u - n * v, s.y + n * u + c * v]; }
function ambStepStands(dt, g) {
  if (g.phase === 'run' && !g.demo) {
    let lead = null; for (const c of g.cars) if (!c.out && (!lead || c.prog > lead.prog)) lead = c;
    if (lead) for (const s of g.tr.sprites) {
      if (!s.crowd || (s.cf || 0) > g.t || Math.abs(s.x - lead.x) > 120 || Math.abs(s.y - lead.y) > 120) continue;
      if (Math.hypot(s.x - lead.x, s.y - lead.y) > 110) continue;
      s.cf = g.t + 25; const L = s.crowd.L, D = s.crowd.D, top = D > 30 ? 26 : 16;
      for (let k = 0; k < 90; k++) { const pt = standPt(s, (Math.random() - .5) * L * .9, (Math.random() - .5) * D * .6);
        AMB.conf.push({ x: pt[0], y: pt[1], z: 6 + Math.random() * top, vx: (Math.random() - .5) * 20, vy: (Math.random() - .5) * 20, vz: 25 + Math.random() * 35, t: 0, life: 3 + Math.random() * 1.5, col: CONF_COL[k % CONF_COL.length], ph: Math.random() * TAU }); }
      const cols = [lead.team.a, lead.team.b, 0xe8202a];
      for (let k = 0; k < 4; k++) { const pt = standPt(s, (k / 3 - .5) * L * .8, -D / 2 + 3);
        AMB.smoke.push({ x: pt[0], y: pt[1], z: 4, t: 0, life: 0, col: cols[k % 3] === 0x1b1b20 ? 0xe8202a : cols[k % 3], em: 3 }); }
    }
  }
  const wx = Math.cos(AMB.wind) * 8, wy = Math.sin(AMB.wind) * 8;
  for (const q of AMB.conf) { q.t += dt; q.vz -= 40 * dt; if (q.vz < -10) q.vz = -10; q.x += (q.vx + wx) * dt; q.y += (q.vy + wy) * dt; q.z = Math.max(0, q.z + q.vz * dt); q.vx *= .98; q.vy *= .98; q.ph += dt * 9; }
  AMB.conf = AMB.conf.filter(q => q.t < q.life);
  const puffs = [];
  for (const q of AMB.smoke) {
    q.t += dt;
    if (q.em > 0) {   // a flare: puffs one after the other, so the smoke rises in a column
      q.em -= dt; q.acc = (q.acc || 0) + dt * 14;
      while (q.acc >= 1) { q.acc--; puffs.push({ x: q.x + (Math.random() - .5) * 3, y: q.y + (Math.random() - .5) * 3, z: 5, t: 0, life: 2.6 + Math.random() * 1.2, col: q.col, em: 0,
        vz: 16 + Math.random() * 8, sx: (Math.random() - .5) * 5, sy: (Math.random() - .5) * 5, r0: 2.5 + Math.random() * 1.5 }); }
    } else {   // a puff: rises, slows down, grows and drifts with the wind
      const up = Math.max(0, 1 - q.t / q.life);
      q.z += q.vz * up * dt; q.x += (wx * 1.6 * (1 - up) + q.sx) * dt; q.y += (wy * 1.6 * (1 - up) + q.sy) * dt;
    }
  }
  AMB.smoke = AMB.smoke.concat(puffs).filter(q => q.t < q.life || q.em > 0);
}
// one puff of smoke in pixel art: a darker rim at the bottom right, the colour, a light top left
const _puffs = new Map();
function smokePuff(col, r) {
  const key = col * 16 + r; let c = _puffs.get(key); if (c) return c;
  const n = r * 2 + 3; c = makeCanvas(n, n); const g = c.getContext('2d');
  const mix = (f, t) => { const R = (col >> 16) & 255, G2 = (col >> 8) & 255, B = col & 255, T = t ? 255 : 0; return 'rgb(' + Math.round(R + (T - R) * f) + ',' + Math.round(G2 + (T - G2) * f) + ',' + Math.round(B + (T - B) * f) + ')'; };
  const disc = (cx, cy, rr, fill) => { g.fillStyle = fill; for (let yy = -rr; yy <= rr; yy++) { const w = Math.floor(Math.sqrt(rr * rr - yy * yy + rr * .6)); g.fillRect(cx - w, cy + yy, w * 2 + 1, 1); } };
  const m = r + 1;
  disc(m + 1, m + 1, r, mix(.35, 0));                      // shade
  disc(m, m, r, mix(0, 0));                                // body
  if (r >= 3) disc(m - Math.round(r * .3), m - Math.round(r * .3), Math.max(1, Math.round(r * .5)), mix(.4, 1));   // light
  if (r >= 5) { g.fillStyle = mix(.75, 1); g.fillRect(m - Math.round(r * .45), m - Math.round(r * .5), 2, 1); }      // highlight
  _puffs.set(key, c); return c;
}
// small flag pictures (9 x 6 px) for the roofs: the country's flag, now and then a team's colours
const _ambFlags = {};
function ambFlag(g, n) {
  const cc = g.tr.def.country, team = n % 4 === 3 || !cc, key = team ? 't' + (n % TEAMS.length) : cc;
  if (!_ambFlags[key]) {
    const c = makeCanvas(9, 6), x = c.getContext('2d');
    if (team) { const t = TEAMS[n % TEAMS.length]; x.fillStyle = css(t.a === 0x1b1b20 ? 0xf5f1e6 : t.a); x.fillRect(0, 0, 9, 3); x.fillStyle = css(t.b); x.fillRect(0, 3, 9, 3); }
    else drawFlag(x, cc, 0, 0, 9, 6);
    _ambFlags[key] = c;
  }
  return _ambFlags[key];
}
function ambDrawStands(ctx, g, proj) {
  for (const q of AMB.smoke) {
    if (q.em > 0 || !q.life) continue;
    const u = q.t / q.life, p = proj(q.x, q.y), r = Math.min(10, Math.round(q.r0 + u * 7)), x = Math.round(p[0]), y = Math.round(p[1] - q.z);
    const fade = u < .1 ? u / .1 : 1 - Math.pow((u - .1) / .9, 1.6);
    ctx.globalAlpha = Math.max(0, .9 * fade * (1 - u * .6)); ctx.drawImage(smokePuff(q.col, r), x - r - 1, y - r - 1);   // the colour
    ctx.globalAlpha = Math.max(0, .55 * fade * u); ctx.drawImage(smokePuff(0xd8d8dc, r), x - r - 1, y - r - 1);       // turning grey as it thins
  }
  ctx.globalAlpha = 1;
  for (const q of AMB.conf) { const p = proj(q.x, q.y), x = Math.round(p[0]), y = Math.round(p[1] - q.z); ctx.fillStyle = q.col; if (Math.sin(q.ph) > 0) ctx.fillRect(x, y, 2, 2); else ctx.fillRect(x, y, 2, 1); }
  // flags on the roofs, blowing with the wind
  const cam = g.cam, wq = proj(cam.x + Math.cos(AMB.wind) * 10, cam.y + Math.sin(AMB.wind) * 10), w0 = proj(cam.x, cam.y), dir = wq[0] >= w0[0] ? 1 : -1;
  for (const s of g.tr.sprites) {
    if (!s.crowd || Math.abs(s.x - cam.x) > 520 || Math.abs(s.y - cam.y) > 520) continue;
    const L = s.crowd.L, D = s.crowd.D, top = D > 30 ? 32 : 19, n = L >= 100 ? 4 : 2, seed = Math.floor(s.x * 7 + s.y * 13);
    for (let k = 0; k < n; k++) {
      const pt = standPt(s, (k + .5) / n * L - L / 2, D / 2 - 2), p = proj(pt[0], pt[1]), x = Math.round(p[0]), y = Math.round(p[1] - top);
      if (x < -10 || x > VW + 10 || y < -20 || y > VH + 10) continue;
      ctx.fillStyle = '#d8d8de'; ctx.fillRect(x, y - 9, 1, 9);
      const fl = ambFlag(g, Math.abs(seed + k * 3));   // mostly the country's flag, a few in team colours
      for (let j = 0; j < 9; j++) { const yy = y - 9 + Math.round(Math.sin(AMB.t * 7 + j * .9 + k) * (j / 9) * 1.5); ctx.drawImage(fl, j, 0, 1, 6, x + dir * (j + 1), yy, 1, 6); }
    }
  }
}

// ---- butterflies over the grass of the park circuit ----
function ambStepFlies(dt, g, cam, f) {
  if (g.tr.def.theme !== 'valle' || g.tr.theme.night || (g.wet || 0) > .3) { AMB.flies.length = 0; return; }
  const tr = g.tr, N = tr.n;
  while (AMB.flies.length < 14) {
    const i = ((f.idx || 0) + Math.floor((Math.random() - .3) * 90) + N) % N, side = Math.random() < .5 ? 1 : -1, d = wallAt(tr, i, side) + 8 + Math.random() * 90;
    AMB.flies.push({ x: tr.x[i] + tr.nx[i] * side * d, y: tr.y[i] + tr.ny[i] * side * d, z: 3 + Math.random() * 6, a: Math.random() * TAU, ph: Math.random() * TAU, col: ['#ffd23f', '#f5f1e6', '#e85a8a', '#6fb4ff', '#f08a2c'][Math.floor(Math.random() * 5)] });
  }
  for (const b of AMB.flies) { b.a += (Math.random() - .5) * dt * 6; b.x += Math.cos(b.a) * 12 * dt; b.y += Math.sin(b.a) * 12 * dt; b.ph += dt * 18; b.z = Math.max(2, Math.min(10, b.z + (Math.random() - .5) * dt * 12)); }
  AMB.flies = AMB.flies.filter(b => Math.hypot(b.x - cam.x, b.y - cam.y) < 420);
}
function ambDrawFlies(ctx, proj) {
  for (const b of AMB.flies) {
    const p = proj(b.x, b.y), x = Math.round(p[0]), y = Math.round(p[1] - b.z); if (x < -4 || x > VW + 4 || y < -4 || y > VH + 4) continue;
    ctx.fillStyle = 'rgba(0,0,0,.15)'; ctx.fillRect(x, Math.round(p[1]), 2, 1);
    ctx.fillStyle = b.col; if (Math.sin(b.ph) > 0) { ctx.fillRect(x - 1, y, 1, 2); ctx.fillRect(x + 1, y, 1, 2); } else ctx.fillRect(x, y, 1, 2);
  }
}

// ---- grass, leaves, sand and stones thrown up by a car off the track (called by the race step) ----
function ambKick(c, g, sp) {
  if (!S.extra || AMB.deb.length > 220 || Math.random() > .6) return;
  const id = g.tr.def.theme, wet = (g.wet || 0) > .4;
  let kind = null;
  if (c.surf === 3) kind = 'stone'; else if (id === 'valle') kind = 'leaf'; else if (id === 'dune') kind = 'sand';
  if (!kind) return;
  const n = kind === 'sand' ? 1 : 2;
  for (let k = 0; k < n; k++) {
    const a = c.ang + Math.PI + (Math.random() - .5) * 1.2, s = 20 + Math.random() * 50 + sp * .08, side = (Math.random() - .5) * 10;
    const col = kind === 'leaf' ? ['#3f8443', '#5a9e4a', '#2f6a38', '#8a6a3a', '#7ea84a'][Math.floor(Math.random() * 5)] : kind === 'stone' ? ['#bdb6a6', '#9a958a', '#d6ccb4'][Math.floor(Math.random() * 3)] : css(g.tr.theme.dust);
    AMB.deb.push({ kind, x: c.x - Math.cos(c.ang) * 12 - Math.sin(c.ang) * side, y: c.y - Math.sin(c.ang) * 12 + Math.cos(c.ang) * side,
      vx: Math.cos(a) * s + c.vx * .25, vy: Math.sin(a) * s + c.vy * .25, z: 1, vz: kind === 'sand' ? 6 + Math.random() * 8 : (wet ? 10 : 18) + Math.random() * 30, t: 0,
      life: kind === 'sand' ? 1.4 + Math.random() * .8 : kind === 'leaf' ? 1.2 + Math.random() * .8 : .7, col, ph: Math.random() * TAU });
  }
}
function ambStepDebris(dt) {
  for (const q of AMB.deb) {
    q.t += dt; q.x += q.vx * dt; q.y += q.vy * dt; q.ph += dt * 14;
    const drag = q.kind === 'leaf' ? 2.2 : q.kind === 'sand' ? 1.6 : .8; q.vx -= q.vx * drag * dt; q.vy -= q.vy * drag * dt;
    if (q.kind === 'sand') q.z += q.vz * dt; else { q.vz -= (q.kind === 'leaf' ? 45 : 140) * dt; if (q.kind === 'leaf' && q.vz < -12) q.vz = -12; q.z += q.vz * dt; if (q.z <= 0) { q.z = 0; q.vz *= -.3; q.vx *= .5; q.vy *= .5; } }
  }
  AMB.deb = AMB.deb.filter(q => q.t < q.life);
}
function ambDrawDebris(ctx, proj) {
  for (const q of AMB.deb) {
    const p = proj(q.x, q.y), x = Math.round(p[0]), y = Math.round(p[1] - q.z), k = 1 - q.t / q.life;
    ctx.fillStyle = q.col;
    if (q.kind === 'sand') { const r = 2 + q.t * 7; ctx.globalAlpha = .28 * k; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; }
    else if (q.kind === 'leaf') { if (Math.sin(q.ph) > 0) ctx.fillRect(x, y, 2, 1); else ctx.fillRect(x, y, 1, 2); }
    else ctx.fillRect(x, y, 1, 1);
  }
}

function ambDraw(dt, g, f, proj) {
  if (!S.extra || !g || !g.tr) { if (AMB.birds.length || AMB.heli || AMB.blimp || AMB.jets.length) ambReset(); return; }
  const cam = g.cam, R = Math.hypot(VW / 2, VH / SQ / 2) + 50;
  AMB.proj = proj;
  if (!g.paused) {
    AMB.t += dt;
    ambStepBirds(dt, g, cam, R); ambStepHeli(dt, g, f, proj); ambStepBlimp(dt, g, cam, R); ambStepJets(dt, g, cam, R);
    ambStepStands(dt, g); ambStepFlies(dt, g, cam, f); ambStepDebris(dt);
  }
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  ambDrawDebris(ctx, proj); ambDrawFlies(ctx, proj); ambDrawStands(ctx, g, proj);
  ambDrawBirds(ctx, g, proj); ambDrawJets(ctx); ambDrawBlimp(ctx, g, proj);
  if (!g.demo) ambDrawHeli(ctx, g);
  ctx.restore();
}
