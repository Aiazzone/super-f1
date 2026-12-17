'use strict';
// ================= people at the trackside =================
// Marshals in orange overalls and photographers (placed by placeProps in tr.people).
// The photographers fire their flash when a car goes by.
function peopleItems(g, tr, proj, list, dt) {
  const P = tr.people; if (!P) return;
  for (const p of P) {
    const q = proj(p.x, p.y); if (q[0] < -20 || q[0] > VW + 20 || q[1] < -30 || q[1] > VH + 20) continue;
    if (p.kind === 'photo') {
      if (p.ft > 0) p.ft -= dt;
      else if (g.phase !== 'lights') {
        let near = false; for (const c of g.cars) if (Math.abs(c.x - p.x) < 150 && Math.abs(c.y - p.y) < 150 && Math.hypot(c.x - p.x, c.y - p.y) < 150) { near = true; break; }
        if (Math.random() < dt * (near ? 5 : .12)) p.ft = .1;
      }
    }
    const t = proj(p.tx, p.ty);
    list.push({ y: q[1], x: q[0], man: p, face: t[0] < q[0] ? -1 : 1 });
  }
}
// the chequered flag: the man climbs on his platform when the leader is about to finish the last
// lap (the last ~600 px before the line) and waves the flag until the end of the race
const CHEQ_LEAD = 600;
function chequerOn() {
  const g = G; if (!g || g.mode === 'tt' || g.mode === 'quali' || g.phase === 'lights') return false;
  if (g.finOrder.length) return true;
  const fin = (g.laps + 1) * g.tr.len;   // lap 1 starts at the line, where prog is one lap
  for (const c of g.cars) if (c.lap >= g.laps && fin - c.prog < CHEQ_LEAD) return true;
  return false;
}
function drawChequer(ctx, x, y, f, T) {
  const R = (px, py, w, h, col) => { ctx.fillStyle = col; ctx.fillRect(px, py, w, h); };
  R(x - 6, y - 4, 13, 5, '#3a3d46'); R(x - 6, y - 4, 13, 1, '#8a8d96');              // platform, always there
  if (!chequerOn()) return;
  y -= 4;
  R(x - 3, y, 7, 1, 'rgba(0,0,0,.3)');                                                 // shadow at the feet
  R(x - 1, y - 4, 1, 4, '#1b1b20'); R(x + 1, y - 4, 1, 4, '#1b1b20');                // black trousers
  R(x - 3, y - 9, 7, 5, '#1b1b20'); R(x - 2, y - 9, 5, 5, '#f4f2ea');                // white shirt
  R(x - 1, y - 12, 3, 3, '#e2b48a'); R(x - 1, y - 12, 3, 1, '#2a2a30');
  // big sweeps from one side to the other, the cloth trailing behind the pole
  const sw = Math.sin(T * 8), hx = x + f * 3;
  R(hx - (f > 0 ? 1 : 0), y - 9, 2, 2, '#f4f2ea');                                     // raised arm
  const tipX = Math.round(hx + sw * 7), tipY = Math.round(y - 21 + Math.abs(sw) * 4);
  ctx.strokeStyle = '#c8c8ce'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(hx + .5, y - 8 + .5); ctx.lineTo(tipX + .5, tipY + .5); ctx.stroke();
  const W = 10, H = 7, back = Math.cos(T * 8) > 0 ? -1 : 1, fx = back > 0 ? tipX : tipX - W;
  R(fx - 1, tipY - 1, W + 2, H + 2, 'rgba(0,0,0,.45)');
  for (let a = 0; a < W; a += 2) {
    const far = back > 0 ? a : W - 2 - a, wob = Math.round(Math.sin(T * 20 - far * .5) * Math.min(2, far / 3));   // the free edge flutters
    for (let b = 0; b < H; b += 2) R(fx + a, tipY + b + wob, 2, 2, ((a + b) / 2) % 2 ? '#1b1b20' : '#f4f2ea');
  }
}
function drawPerson(ctx, e) {
  const p = e.man, x = Math.round(e.x), y = Math.round(e.y), f = e.face, T = G ? G.t : 0;
  const R = (px, py, w, h, col) => { ctx.fillStyle = col; ctx.fillRect(px, py, w, h); };
  if (p.kind === 'chequer') { ctx.save(); ctx.translate(x, y); ctx.scale(1.4, 1.4); drawChequer(ctx, 0, 0, f, T); ctx.restore(); return; }   // a bit bigger than the marshals: he must be seen
  R(x - 2, y, 5, 1, 'rgba(0,0,0,.25)');                                    // shadow at the feet
  R(x - 1, y - 3, 1, 3, '#24242b'); R(x + 1, y - 3, 1, 3, '#24242b');      // legs
  if (p.kind === 'marshal') {
    // orange overalls with a reflective band, a flag in the hand towards the track (waved now and then)
    R(x - 1, y - 4, 1, 4, '#24242b'); R(x + 1, y - 4, 1, 4, '#24242b');
    R(x - 3, y - 9, 7, 5, '#1b1b20'); R(x - 2, y - 9, 5, 5, '#ff7a14'); R(x - 2, y - 7, 5, 1, '#f4f1dc');
    R(x - 1, y - 12, 3, 3, '#e2b48a'); R(x - 1, y - 12, 3, 1, '#ff7a14');
    const wave = Math.sin(T * .7 + p.ph) > .6, wob = wave && Math.sin(T * 14 + p.ph) > 0 ? 1 : 0, hx = x + (f > 0 ? 3 : -3);
    R(hx, y - (wave ? 15 : 10), 1, wave ? 7 : 4, '#c8c8ce');                       // pole
    const fy = y - (wave ? 15 : 10) + wob, fx = f > 0 ? hx + 1 : hx - 4;
    R(fx, fy, 4, 3, p.flag || '#ffd23f'); R(fx, fy + 3, 4, 1, 'rgba(0,0,0,.35)');
  } else {
    R(x - 2, y - 7, 5, 4, '#4a4f5a'); R(x - 1, y - 7, 3, 3, '#8a7a55');    // dark jacket, khaki vest
    R(x - 1, y - 10, 3, 3, '#d9a77c'); R(x - 1, y - 10, 3, 1, '#2a2a30');  // face and hair
    const cx = f > 0 ? x + 2 : x - 4;
    R(cx, y - 9, 3, 2, '#141418'); R(f > 0 ? cx + 3 : cx - 1, y - 9, 1, 1, '#3c4250');   // camera and lens
    if (p.ft > 0) {                                                        // the flash
      const fx = f > 0 ? cx + 4 : cx - 2, fy = y - 9, a = Math.min(1, p.ft / .05);
      ctx.globalCompositeOperation = 'lighter';
      const gr = ctx.createRadialGradient(fx, fy, 0, fx, fy, 16);
      gr.addColorStop(0, 'rgba(255,255,240,' + (.75 * a).toFixed(3) + ')'); gr.addColorStop(1, 'rgba(255,255,240,0)');
      ctx.fillStyle = gr; ctx.fillRect(fx - 16, fy - 16, 32, 32);
      ctx.globalCompositeOperation = 'source-over';
      R(fx - 5, fy, 11, 1, 'rgba(255,255,255,' + a + ')'); R(fx, fy - 5, 1, 11, 'rgba(255,255,255,' + a + ')'); R(fx - 1, fy - 1, 3, 3, '#ffffff');
    }
  }
}
