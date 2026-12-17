'use strict';
// ================= main loop =================
let lastT = performance.now(), accT = 0;
// Steady frames. Some browsers (Firefox) give the frame time rounded to the millisecond: at
// 60 Hz the frames measure 16, 17, 16, 17 ms. The physics runs in fixed 1/120 s steps, so the
// rounding made it run 1 step, then 3, then 1 in a row instead of 2 every frame, and the cars
// moved in jerks. The screen's refresh rate is measured (average of the normal frames), snapped
// to the usual rates, and a normal frame counts exactly one period; the time left over is kept
// half a step from the edge. A frame that really comes late still counts its real time.
const VSYNC = { avg: 0, n: 0, per: 0, miss: 0 }, VS_RATES = [30, 48, 50, 60, 72, 75, 90, 100, 120, 144, 165, 180, 240];
function steadyDt(dt) {
  if (!(dt > 0)) return dt;
  const V = VSYNC;
  if (!V.n || Math.abs(dt - V.avg) < V.avg * .3) { V.n++; V.avg += (dt - V.avg) / Math.min(V.n, 60); }
  else if (++V.miss > 30) { V.n = 0; V.miss = 0; V.per = 0; return dt; }   // the rate changed (other screen)
  if (V.n < 20) return dt;
  let per = 0; for (const r of VS_RATES) if (Math.abs(V.avg - 1 / r) < .04 / r) per = 1 / r;
  if (!per) { V.per = 0; return dt; }
  if (V.per !== per) { V.per = per; accT = 1 / 240; }   // just locked: centre the leftover
  if (Math.abs(dt - per) < per * .3) { V.miss = 0; return per; }
  return dt;
}
function frame(now) {
  requestAnimationFrame(frame);
  let dt = Math.min(.1, (now - lastT) / 1000); lastT = now;
  dt = steadyDt(dt);
  if (G && G.active && !G.paused) {
    accT += dt; const h = 1 / 120; let n = 0;
    while (accT >= h && n < 14) { step(h); accT -= h; n++; }
    if (G.goT > 0) G.goT -= dt;
    skyStep();
  }
  netTick(dt); musicStep(dt); rainAudio(); fxStep(dt); radioStep(dt); if (G && !G.paused) boardStep(dt);
  if (toastT > 0) { toastT -= dt; if (toastT <= 0) $('toast').className = ''; }
  render(dt); if (ctx.endFrame) ctx.endFrame();
  if (G && G.player && !G.paused && !$('hud').hidden) updateHUD();
  if (G && G.player && G.active && !G.paused && !G.demo) {
    const p = G.player, sp = Math.hypot(p.vx, p.vy), vtop = VTOP * p.team.top, r = sp / vtop * 8, gear = Math.min(7.99, r);
    const rpm = G.phase === 'run' ? (gear < 1 ? .3 + gear * .6 : .45 + (gear % 1) * .55) : .3 + p.thr * .6 + (readInput().thr ? .4 : 0);
    engineSet(clamp(rpm, 0, 1.2), readInput().thr, true);
  } else engineSet(0, 0, false);
}

// ================= boot =================
requestAnimationFrame(t => { lastT = t; frame(t); });
try { for (const t of TRACKS) geometry(t.id); } catch (e) { console.error(e); }
if (new URLSearchParams(location.search).get('lan') === 'create') netAutoCreate();   // opened by the LAN launcher
else showTitle();
applyLang();
window.__apex = window.__sf1 = { G: () => G, TRACKS, geometry, fullTrack, refLap, S, makeRace, step: (n) => { for (let i = 0; i < n; i++) step(1 / 120); } };
