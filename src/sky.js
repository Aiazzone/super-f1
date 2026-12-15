'use strict';
// ================= sky: light and weather that change during long races =================
// Only in races of 10 laps or more (single race and championship), never on the night track.
// At the start the race draws, at random:
//  - the light: it stays day (45%), or the sun goes down as the race goes on, from
//    afternoon to a warm red sunset; how early it starts and how far it goes is random too;
//  - the weather (option Meteo "Variabile" only, not in LAN): sometimes the rain arrives
//    during the race, or, if it was raining, it stops. Grip, braking, spray, drops on the lens
//    and the sound follow G.wet, so the change is gradual.
// In LAN the light is drawn by the server (start message, "sky"), so it is the same for all.
const SKY = { said: 0 };
function skyInit(g, opts) {
  g.dusk = 0; g.skyPlan = null; g.wxPlan = null; SKY.said = 0;
  const long = !g.demo && (g.mode === 'race' || g.mode === 'champ') && g.laps >= 10 && !g.tr.theme.night;
  if (!long) return;
  const r = opts.sky != null ? opts.sky : Math.random(), r2 = (r * 7.31 + .17) % 1;
  if (r >= .45) {                                    // the sun goes down
    const k = (r - .45) / .55;                      // 0..1
    g.skyPlan = { d0: k * .25, d1: .6 + r2 * .4 };
  }
  // weather changes: a list of steps along the race (fraction of the race where it starts, how long it takes)
  if (!opts.net && (S.wx | 0) === 1) {
    const w = Math.random(), R = () => Math.round((.6 + Math.random() * .4) * 100) / 100;
    const RAIN = 'sky.rain', DRY = 'sky.dry';   // keys: the text is resolved when shown
    if (!g.wet && w < .4) {                                   // the rain comes; in half the races it is a shower and stops again
      const p0 = .15 + Math.random() * .35, to = R(), plan = [{ p0, len: .1, from: 0, to, msg: RAIN }];
      if (Math.random() < .5) plan.push({ p0: p0 + .2 + Math.random() * .15, len: .15, from: to, to: 0, msg: DRY });
      g.wxPlan = plan;
    } else if (g.wet && w < .45) {                            // it stops; sometimes it comes back later
      const p0 = .25 + Math.random() * .3, plan = [{ p0, len: .15, from: g.wet, to: 0, msg: DRY }];
      if (Math.random() < .35 && p0 < .45) plan.push({ p0: p0 + .3 + Math.random() * .1, len: .1, from: 0, to: R(), msg: RAIN });
      g.wxPlan = plan;
    }
  }
}
const smooth01 = u => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
function skyStep() {
  const g = G; if (!g || (!g.skyPlan && !g.wxPlan) || g.phase === 'lights') return;
  let lead = 0; for (const c of g.cars) if (c.prog > lead) lead = c.prog;
  const p = clamp((lead - g.tr.len) / (g.laps * g.tr.len), 0, 1);   // lap 1 starts at the line: prog = 1 lap there
  if (g.skyPlan) {
    const P = g.skyPlan; g.dusk = P.d0 + (P.d1 - P.d0) * smooth01(p);
    if (g.dusk > .4 && !(SKY.said & 1)) { SKY.said |= 1; if (!(g.player && g.player.fin) && toastT <= 0) toast(loc('sky.sunset')); }
  }
  if (g.wxPlan) {
    let W = null, k = -1; for (let j = 0; j < g.wxPlan.length; j++) if (p >= g.wxPlan[j].p0) { W = g.wxPlan[j]; k = j; }
    if (W) {
      if (!(SKY.said & (2 << k))) { SKY.said |= 2 << k; toast(loc(W.msg), 'purple'); }
      g.wet = Math.round(lerp(W.from, W.to, smooth01((p - W.p0) / W.len)) * 100) / 100;
    }
  }
}
// warm light of the late afternoon, then the red of the sunset (drawn over the scene)
function skyDraw(proj) {
  const g = G, d = g && g.dusk; if (!d || d < .01) return;
  const k = 1 - .18 * Math.max(0, (d - .6) / .4);              // a little darker at the very end
  ctx.globalCompositeOperation = 'multiply';                     // warm light: less blue, then less green
  ctx.fillStyle = 'rgb(' + Math.round(255 * k) + ',' + Math.round((255 - 60 * d) * k) + ',' + Math.round((255 - 125 * d) * k) + ')';
  ctx.fillRect(0, 0, VW, VH);
  ctx.globalCompositeOperation = 'overlay';                      // golden at first, red-orange at sunset
  ctx.fillStyle = 'rgba(255,' + Math.round(170 - 90 * d) + ',' + Math.round(70 - 30 * d) + ',' + (.12 + .3 * d).toFixed(3) + ')';
  ctx.fillRect(0, 0, VW, VH);
  // the glow of the low sun from the west: its side of the screen turns with the camera
  ctx.globalCompositeOperation = 'lighter';
  const cx = VW / 2, cy = VH / 2, s0 = proj(g.cam.x, g.cam.y), s1 = proj(g.cam.x - 1000, g.cam.y - 300);
  const dx = s1[0] - s0[0], dy = s1[1] - s0[1], L = Math.hypot(dx, dy) || 1, R = Math.max(VW, VH);
  const gx = cx + dx / L * R * .62, gy = cy + dy / L * R * .62;
  const gr = ctx.createRadialGradient(gx, gy, 0, gx, gy, R * .9);
  gr.addColorStop(0, 'rgba(255,140,60,' + (.3 * d).toFixed(3) + ')'); gr.addColorStop(1, 'rgba(255,90,40,0)');
  ctx.fillStyle = gr; ctx.fillRect(0, 0, VW, VH);
  ctx.globalCompositeOperation = 'source-over';
}
