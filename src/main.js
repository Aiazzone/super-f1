'use strict';
// ================= main loop =================
let lastT = performance.now(), accT = 0;
function frame(now) {
  requestAnimationFrame(frame);
  let dt = Math.min(.1, (now - lastT) / 1000); lastT = now;
  if (G && G.active && !G.paused) {
    accT += dt; const h = 1 / 120; let n = 0;
    while (accT >= h && n < 14) { step(h); accT -= h; n++; }
    if (G.goT > 0) G.goT -= dt;
    skyStep();
  }
  netTick(dt); musicStep(dt); rainAudio(); fxStep(dt); radioStep(dt); if (G && !G.paused) boardStep(dt);
  if (toastT > 0) { toastT -= dt; if (toastT <= 0) $('toast').className = ''; }
  render(dt);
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
