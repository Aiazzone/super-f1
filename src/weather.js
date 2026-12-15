'use strict';
// ================= weather: rain =================
// Option "Meteo" (Giocabilità): Sereno, Variabile (rain about one event in three), Pioggia.
// The weather is drawn once per event and lasts the whole of it: qualifying and race alike.
// G.wet (0 = dry, 0.6-1 = rain) takes grip and braking away from everybody, the AI too
// (it brakes earlier and corners slower), and some traction at low speed.
// On screen: a light veil of rain, drops on the camera lens that run down, spray behind the cars, a darker
// sky; the sound of the rain under the engine.
// names resolved at read time (language files), so WX[i] and WX.map() keep working
const WX = [];
['clear', 'mixed', 'rain'].forEach((k, i) => Object.defineProperty(WX, i, { get() { return loc('weather.' + k); }, enumerable: true }));
const WET_GRIP = .4;      // grip and braking lost in full rain
const WET_TOP = .06;      // top speed lost in full rain (standing water, spray)
function rollWeather() {
  const w = S.wx | 0;
  if (w === 2 || (w === 1 && Math.random() < .35)) return Math.round((.6 + Math.random() * .4) * 100) / 100;
  return 0;
}
// grip / braking factor, 1 in the dry
function wetK() { return G && G.wet ? 1 - WET_GRIP * G.wet : 1; }
// traction at low speed: the rear wheels spin up on a wet track
function wetTraction(vf) { return G && G.wet && vf < 150 ? 1 - .3 * G.wet * (1 - Math.max(0, vf) / 150) : 1; }
function wetLabel(w) { return loc(w ? (w > .85 ? 'weather.heavyRain' : 'weather.rainLabel') : 'weather.dry'); }

// ---- spray behind the cars (ground particles, drawn under the cars) ----
function spray(c) {
  if (parts.length > 420) return;
  const ca = Math.cos(c.ang), sa = Math.sin(c.ang);
  for (const s of [-5, 5]) {
    const a = c.ang + Math.PI + (Math.random() - .5) * .5, v = 15 + Math.random() * 35;
    parts.push({ x: c.x - ca * 15 - sa * s, y: c.y - sa * 15 + ca * s, vx: Math.cos(a) * v + c.vx * .55, vy: Math.sin(a) * v + c.vy * .55, t: .35 + Math.random() * .35, c: '#dfe5ee', z: 1, spray: 1 });
  }
}

// ---- rain on screen (canvas pixels, after the scene) ----
const RAIN = { drops: [], lens: [], lensT: 0 };
function rainDraw(dt, g, f) {
  const w = g.wet; if (!w) return;
  // darker, bluish light
  ctx.fillStyle = 'rgba(24,32,50,' + (.2 * w).toFixed(3) + ')'; ctx.fillRect(0, 0, VW, VH);
  const sp = f ? Math.hypot(f.vx, f.vy) : 0, run = sp / VTOP;
  // falling rain: a light veil of slanted streaks (the ground splashes are gone: with the camera
  // always moving they could not be seen; the drops on the lens tell the rain much better)
  const n = Math.round(40 + 70 * w), D = RAIN.drops;
  while (D.length < n) D.push({ x: Math.random() * VW, y: Math.random() * VH, v: .8 + Math.random() * .5, l: 4 + Math.random() * 5 });
  D.length = n;
  const fall = 260 + run * 380, wind = -.22;
  ctx.strokeStyle = 'rgba(200,214,236,' + (.16 + .12 * w).toFixed(2) + ')'; ctx.lineWidth = 1; ctx.beginPath();
  for (const d of D) {
    d.y += fall * d.v * dt; d.x += fall * d.v * wind * dt;
    if (d.y > VH + 10) { d.y = -10 - Math.random() * 20; d.x = Math.random() * (VW + 40); }
    if (d.x < -10) d.x += VW + 20;
    const L = d.l * (1 + run * 1.6);
    ctx.moveTo(Math.round(d.x) + .5, Math.round(d.y)); ctx.lineTo(Math.round(d.x - wind * L) + .5, Math.round(d.y - L));
  }
  ctx.stroke();
  lensDrops(dt, w, run);
}
// ---- drops on the camera lens ----
// Small pixel drops shaped like real ones: a round head and a thin tail on the top side.
// They land, sit still and slowly grow; now and then one gets heavy (or the wind of the speed
// takes it) and runs down the glass, stretching, wobbling, swallowing the drops in its path
// and leaving a trail of tiny droplets. They are about twice as wide as the trail.
function lensDrops(dt, w, run) {
  const L = RAIN.lens;
  RAIN.lensT -= dt;
  if (RAIN.lensT <= 0 && L.length < 30 + 25 * w) {
    RAIN.lensT = (.06 + Math.random() * .18) / w;
    L.push({ x: Math.random() * VW, y: Math.random() * VH, r: 1.5 + Math.random() * .5, run: false, vy: 0, vx: 0, t: 0, ph: Math.random() * 6, trail: [] });
  }
  for (let i = L.length - 1; i >= 0; i--) {
    const q = L[i]; q.t += dt;
    if (!q.run) {
      q.r = Math.min(2.2, q.r + dt * .05 * w);
      // heavier drops and higher speed: more likely to let go
      if (Math.random() < dt * (.03 + .5 * run * run + (q.r > 1.9 ? .4 : 0))) q.run = true;
      if (q.t > 14) q.dry = (q.dry || 0) + dt;                       // old drops slowly evaporate
    } else {
      q.vy = Math.min(40 + 220 * run + q.r * 20, q.vy + (60 + 260 * run) * dt);
      q.vx = Math.sin(q.t * 7 + q.ph) * 6;
      q.y += q.vy * dt; q.x += q.vx * dt;
      q.r = Math.max(1.5, q.r - dt * .08);                              // it loses water along the way...
      if ((q.trail.length === 0 || q.y - q.trail[q.trail.length - 1].y > 4 + Math.random() * 5) && q.trail.length < 40)
        if (q.y < VH) q.trail.push({ x: q.x, y: q.y - q.r * 3, r: Math.random() < .3 ? 1.5 : 1, t: 0 });
      for (let j = L.length - 1; j >= 0; j--) {                    // ...and gathers the drops it meets
        const o = L[j]; if (o === q || o.run) continue;
        if (Math.abs(o.x - q.x) < q.r + o.r + 1 && Math.abs(o.y - q.y) < (q.r + o.r) * 2) { q.r = Math.min(2.4, Math.hypot(q.r, o.r)); L.splice(j, 1); if (j < i) i--; }
      }
    }
    for (const d of q.trail) d.t += dt;
    while (q.trail.length && q.trail[0].t > 2.2) q.trail.shift();
    if (q.y > VH + 12 || (q.dry || 0) > 1.5) { if (!q.trail.length || q.y > VH + 400) { L.splice(i, 1); continue; } }
  }
  // draw: trails first, then the drops
  for (const q of L) for (const d of q.trail) {
    const x = Math.round(d.x), y = Math.round(d.y), n = d.r > 1 ? 2 : 1;          // tiny droplets left behind: a light pixel over a dark one
    ctx.globalAlpha = .55 * (1 - d.t / 2.2);
    ctx.fillStyle = '#e8f0ff'; ctx.fillRect(x, y, n, 1);
    ctx.fillStyle = 'rgba(12,18,32,.7)'; ctx.fillRect(x, y + 1, n, 1);
  }
  for (const q of L) {
    if (q.y > VH + 12) continue;
    const a = Math.min(1, q.t * 5) * (1 - Math.min(1, (q.dry || 0) / 1.5)); if (a <= 0) continue;
    // width 2-4 px; the head is at (x, y), the tail goes up, longer when the drop is running
    const W = Math.max(3, Math.round(q.r * 2)), stretch = q.run ? 1.8 + Math.min(1.6, q.vy / 120) : 1.4;
    const H = Math.max(3, Math.round(W * stretch + 1)), x0 = Math.round(q.x - W / 2), yb = Math.round(q.y);
    ctx.globalAlpha = a;
    for (let k = 0; k < H; k++) {                                   // rows from the bottom (head) up (tail)
      const u = k / (H - 1);                                        // 0 head .. 1 tail
      const rw = k === 0 ? W - 2 : u < .4 ? W : Math.max(1, Math.round(W * (1 - (u - .4) / .6 * .8)));
      const rx = x0 + Math.round((W - rw) / 2), ry = yb - k;
      ctx.fillStyle = 'rgba(14,20,34,.6)'; ctx.fillRect(rx - 1, ry, 1, 1); ctx.fillRect(rx + rw, ry, 1, 1);   // thin dark edge: the glass bends the light
      ctx.fillStyle = k === 0 ? 'rgba(14,20,34,.6)' : 'rgba(214,228,250,' + (.62 - u * .2).toFixed(2) + ')';
      ctx.fillRect(rx, ry, rw, 1);
    }
    ctx.fillStyle = 'rgba(14,20,34,.6)'; ctx.fillRect(x0 + 1, yb + 1, W - 2, 1);                   // rounded bottom of the head
    ctx.fillStyle = '#ffffff'; ctx.fillRect(x0 + 1, yb - Math.min(H - 2, Math.round(W * .8)), 1, 1);  // highlight
  }
  ctx.globalAlpha = 1;
}
function rainReset() { RAIN.drops.length = 0; RAIN.lens.length = 0; }

// ---- the sound of the rain ----
const RSND = { bus: null };
function rainAudio() {
  if (!AC) return;
  const on = !!(S.audio && G && G.active && G.wet && !G.paused && !musicWanted());
  if (!RSND.bus) {
    if (!on) return;
    const s = AC.createBufferSource(), hp = AC.createBiquadFilter(), lp = AC.createBiquadFilter(), g = AC.createGain();
    s.buffer = noiseBuf(); s.loop = true; hp.type = 'highpass'; hp.frequency.value = 900; lp.type = 'lowpass'; lp.frequency.value = 5200; g.gain.value = 0;
    s.connect(hp); hp.connect(lp); lp.connect(g); g.connect(AC.destination); s.start(); RSND.bus = g;
  }
  RSND.bus.gain.setTargetAtTime(on ? .03 + .05 * G.wet : 0, AC.currentTime, .4);
}
