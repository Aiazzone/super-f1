'use strict';
// ================= extra world animations (Options → Graphics → Extra animations) =================
// Purely for looks, nothing here touches the race:
//  - birds: now and then a flock (in a V or loose) or two or three birds cross the screen high
//    above the circuit, with their shadow on the ground; none at night, fewer in the rain;
//  - the TV helicopter: it hovers near the left edge of the screen, away from the racing line,
//    turned towards the player's car, then flies off for a while and comes back.
const AMB = { birds: [], next: 4, heli: null, heliT: 6 };
function ambReset() { AMB.birds = []; AMB.next = 3 + Math.random() * 4; AMB.heli = null; AMB.heliT = 5 + Math.random() * 6; }

// ---- birds: world coordinates, height above the ground in pixels ----
function ambSpawnFlock(g, cam, R) {
  const a = Math.random() * TAU, x0 = cam.x + Math.cos(a) * R, y0 = cam.y + Math.sin(a) * R;
  const dir = a + Math.PI + (Math.random() - .5) * 1.1, sp = 42 + Math.random() * 26, h = 55 + Math.random() * 45;
  const vx = Math.cos(dir) * sp, vy = Math.sin(dir) * sp, flock = Math.random() < .55;
  const n = flock ? 5 + Math.floor(Math.random() * 8) : 2 + Math.floor(Math.random() * 2);
  const vshape = flock && Math.random() < .6, bx = -Math.cos(dir), by = -Math.sin(dir), px = -by, py = bx;
  for (let k = 0; k < n; k++) {
    let u, v;   // u: behind the leader, v: to the side
    if (vshape) { const r = Math.ceil(k / 2), side = k % 2 ? 1 : -1; u = r * 9; v = side * r * 8; }
    else { u = Math.random() * (flock ? 46 : 22); v = (Math.random() - .5) * (flock ? 46 : 20); }
    AMB.birds.push({ x: x0 + bx * u + px * v, y: y0 + by * u + py * v, h: h + (Math.random() - .5) * 8, vx, vy,
      ph: Math.random() * TAU, fr: 7 + Math.random() * 3, glide: 0, col: Math.random() < .5 ? '#1c1d24' : '#2b2c35' });
  }
}
function ambStepBirds(dt, g, cam, R) {
  const night = g.tr.theme.night, wet = g.wet || 0;
  AMB.next -= dt;
  if (AMB.next <= 0) {
    if (!night && Math.random() > wet * .7) ambSpawnFlock(g, cam, R);
    AMB.next = 9 + Math.random() * 16;
  }
  for (const b of AMB.birds) {
    b.x += b.vx * dt; b.y += b.vy * dt; b.ph += dt * b.fr;
    if (b.glide > 0) b.glide -= dt; else if (Math.random() < dt * .25) b.glide = .6 + Math.random();   // flap, glide, flap
  }
  AMB.birds = AMB.birds.filter(b => Math.hypot(b.x - cam.x, b.y - cam.y) < R + 120);
}
function ambDrawBirds(ctx, g, proj) {
  if (!AMB.birds.length) return;
  const shadow = !g.tr.theme.night;
  for (const b of AMB.birds) {   // shadows on the ground, offset like every other shadow
    if (!shadow) break;
    const p = proj(b.x, b.y), x = Math.round(p[0] + b.h * SH_DX * .6), y = Math.round(p[1] + b.h * SH_DY * .6);
    ctx.fillStyle = 'rgba(0,0,0,.16)'; ctx.fillRect(x - 2, y, 5, 1);
  }
  for (const b of AMB.birds) {
    const p = proj(b.x, b.y), x = Math.round(p[0]), y = Math.round(p[1] - b.h * SQ);
    if (x < -8 || x > VW + 8 || y < -8 || y > VH + 8) continue;
    const up = b.glide > 0 ? 0 : Math.sin(b.ph) > 0 ? 1 : -1;   // wings up, level, down
    ctx.fillStyle = b.col;
    ctx.fillRect(x, y, 1, 1);                                     // body
    ctx.fillRect(x - 2, y - up, 2, 1); ctx.fillRect(x + 1, y - up, 2, 1);   // wings
    if (up) { ctx.fillRect(x - 3, y - up * 2, 1, 1); ctx.fillRect(x + 3, y - up * 2, 1, 1); }
    else { ctx.fillRect(x - 3, y, 1, 1); ctx.fillRect(x + 3, y, 1, 1); }
  }
}

// ---- TV helicopter: screen coordinates (it stays at the edge of the view) ----
function ambStepHeli(dt, g, f, proj) {
  let H = AMB.heli;
  if (!H) {
    AMB.heliT -= dt; if (AMB.heliT > 0) return;
    H = AMB.heli = { x: -40, y: VH * (VW < 320 ? .42 : .6), ang: 0, rot: 0, t: 0, stay: 22 + Math.random() * 18, leave: false, blink: 0 };
  }
  H.t += dt; H.rot += dt * 38; H.blink += dt;
  if (H.t > H.stay) H.leave = true;
  const tx = H.leave ? -60 : Math.max(26, VW * .07), ty = VH * ((VW < 320 ? .42 : .6) + Math.sin(H.t * .23) * .07) + Math.sin(H.t * 1.1) * 2;
  const k = 1 - Math.exp(-dt * (H.leave ? .9 : .6));
  H.x += (tx - H.x) * k; H.y += (ty - H.y) * k;
  if (H.leave && H.x < -50) { AMB.heli = null; AMB.heliT = 18 + Math.random() * 20; return; }
  const p = proj(f.x, f.y), want = Math.atan2(p[1] - H.y, p[0] - H.x);   // the camera looks at the player
  H.ang += angDiff(want, H.ang) * (1 - Math.exp(-dt * 2));
}
function ambDrawHeli(ctx, g) {
  const H = AMB.heli; if (!H) return;
  const night = g.tr.theme.night;
  const body = (dx, dy, col, alpha) => {
    ctx.save(); ctx.translate(Math.round(H.x + dx), Math.round(H.y + dy)); ctx.rotate(H.ang); ctx.globalAlpha = alpha;
    ctx.fillStyle = col;
    ctx.fillRect(-21, -1, 15, 2);                                   // tail boom
    ctx.fillRect(-23, -4, 3, 8);                                     // tail fin / rotor
    ctx.beginPath(); ctx.ellipse(0, 0, 8, 5, 0, 0, TAU); ctx.fill();   // cabin
    ctx.restore();
  };
  // shadow on the ground, far below
  if (!night) body(22, 34, '#000', .16);
  ctx.save(); ctx.translate(Math.round(H.x), Math.round(H.y)); ctx.rotate(H.ang);
  ctx.fillStyle = '#2a2d36'; ctx.fillRect(-4, -6, 9, 1); ctx.fillRect(-4, 5, 9, 1);   // skids
  ctx.fillStyle = '#e8e4da'; ctx.fillRect(-21, -1, 15, 2);
  ctx.fillStyle = '#d9372e'; ctx.fillRect(-23, -4, 3, 8); ctx.fillRect(-14, -1, 3, 2);
  ctx.fillStyle = '#f0ede4'; ctx.beginPath(); ctx.ellipse(0, 0, 8, 5, 0, 0, TAU); ctx.fill();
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

function ambDraw(dt, g, f, proj) {
  if (!S.extra || !g || !g.tr) { if (AMB.birds.length || AMB.heli) ambReset(); return; }
  const cam = g.cam, R = Math.hypot(VW / 2, VH / SQ / 2) + 50;
  if (!g.paused) { ambStepBirds(dt, g, cam, R); ambStepHeli(dt, g, f, proj); }
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  ambDrawBirds(ctx, g, proj);
  if (!g.demo) ambDrawHeli(ctx, g);
  ctx.restore();
}
