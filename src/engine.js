'use strict';
// ================= engine sound =================
// A synthesised 1.6 litre V6 turbo hybrid, one voice per car that can be heard:
//  - the player's car, always, in the middle;
//  - the 3 nearest other cars, louder when close, panned left/right as they are on screen,
//    with the Doppler effect when they go by (higher coming, lower going: "neeeow").
// Each team has its own voice (ENG_VOICE): rev limit, colour of the harmonics, a resonance of
// the exhaust, how much it growls, the pitch of the turbo.
// Sound of one voice: the firing frequency (3 firings per turn of the crank in a V6: 600 Hz at
// 12,000 rpm) on a wave with the team's harmonics, a lower crank tone, exhaust noise around the
// harmonics, all through a soft saturation, the exhaust resonance and a filter that opens with
// the throttle. Above it the whistle of the turbo and the whine of the electric motor (MGU-K),
// stronger when the car brakes and recovers energy.
// 8-speed gearbox: quick upshifts with an ignition cut, downshifts with a blip of the throttle,
// pops and crackles off the throttle at high revs.
// 8 forward gears, like a real F1 car. Share of the car's top speed at the rev limit, per gear:
// the 8th is long, so at the normal top speed the engine runs at about 90% and only reaches the
// limiter with the tow or the DRS.
const ENG_GEARS = [.27, .38, .48, .58, .68, .79, .92, 1.1];
// The cars of the game reach their top speed in about 3 s (a real one takes 10 or more): the
// engine you hear follows a "sound speed" that may not climb a gear faster than these seconds
// (full throttle), longer for the higher gears, about 6 s from standstill to 8th. Braking, it
// follows the car at once (quick downshifts).
const ENG_GEAR_T = [.45, .55, .65, .75, .9, 1.1, 1.4, 1.8];
const ENG_UP = .965;   // upshift at this share of the rev limit
// the gear the engine uses at a share of the top speed (also for the corner hints)
function engGearFor(v) { for (let g = 1; g < 8; g++) if (v < ENG_GEARS[g - 1] * ENG_UP) return g; return 8; }
const ENG_NEAR = 3;
const ENGV = { bus: null, voices: [], waves: {}, curves: {}, params: {} };
// the voice of each team, from its place in TEAMS: 11 different engines
function engParams(team) {
  if (ENGV.params[team.id]) return ENGV.params[team.id];
  const k = Math.max(0, TEAMS.indexOf(team)), fr = m => (k * m) % 1;
  const P = {
    max: [12200, 11800, 12000, 11600, 12400, 11900, 12100, 11700, 12300, 11850, 12050][k % 11],
    tilt: .62 + fr(.37) * .45,        // how fast the harmonics fade: lower = brighter, more buzz
    odd: fr(.61) * .7,                // odd harmonics: hollow, rasping
    third: fr(.43) * .9,              // every third harmonic: the "V6" beat
    hb: 4 + (k * 3) % 9, bump: .4 + fr(.23) * 1.6,   // a band of harmonics pushed up
    form: 850 + fr(.71) * 1700, formG: 3 + fr(.19) * 7,   // exhaust resonance (Hz, dB)
    drive: 1.3 + fr(.53) * 2.4,       // saturation: higher = rougher
    turbo: .8 + fr(.29) * .55,        // pitch of the turbo whistle
    sub: .08 + fr(.47) * .3,          // crank tone (growl at low revs)
    nzh: 1.7 + fr(.83) * 1.5,         // where the exhaust noise sits, in harmonics
  };
  return (ENGV.params[team.id] = P);
}
function engWave(ac, team) {
  if (ENGV.waves[team.id] && ENGV.waves[team.id].ac === ac) return ENGV.waves[team.id].w;
  const P = engParams(team), N = 40, re = new Float32Array(N), im = new Float32Array(N);
  for (let n = 1; n < N; n++) {
    let a = Math.pow(n, -P.tilt);
    if (n % 2) a *= 1 + P.odd;
    if (n % 3 === 0) a *= 1 + P.third;
    a *= 1 + P.bump * Math.exp(-(((n - P.hb) / 2.2) ** 2));
    im[n] = a * (n % 4 === 1 ? 1 : -1);   // mixed phases: a less "synthesizer" shape
  }
  const w = ac.createPeriodicWave(re, im);
  ENGV.waves[team.id] = { ac, w };
  return w;
}
function engCurve(drive) {
  const key = drive.toFixed(2); if (ENGV.curves[key]) return ENGV.curves[key];
  const n = 1024, c = new Float32Array(n), d = Math.tanh(drive);
  for (let i = 0; i < n; i++) { const x = i / (n - 1) * 2 - 1; c[i] = Math.tanh(drive * x) / d; }
  return (ENGV.curves[key] = c);
}
function engBus(ac) {
  if (ENGV.bus && ENGV.bus.context === ac) return ENGV.bus;
  const g = ac.createGain(), comp = ac.createDynamicsCompressor();
  comp.threshold.value = -14; comp.ratio.value = 4; comp.attack.value = .004; comp.release.value = .15;
  g.gain.value = 0; g.connect(comp); comp.connect(ac.destination);
  ENGV.bus = g; ENGV.voices = [];
  return g;
}
function engVoice(ac) {
  const v = { team: null, car: null, f0: 0 };
  v.osc = ac.createOscillator(); v.sub = ac.createOscillator(); v.sub.type = 'sawtooth';
  v.subG = ac.createGain();
  v.nz = ac.createBufferSource(); v.nz.buffer = noiseBuf(); v.nz.loop = true;
  v.nzf = ac.createBiquadFilter(); v.nzf.type = 'bandpass'; v.nzf.Q.value = 1.3; v.nzG = ac.createGain();
  v.pre = ac.createGain(); v.pre.gain.value = .55;
  v.shp = ac.createWaveShaper(); v.shp.oversample = '2x';
  v.form = ac.createBiquadFilter(); v.form.type = 'peaking'; v.form.Q.value = 1.6;
  v.lp = ac.createBiquadFilter(); v.lp.type = 'lowpass'; v.lp.Q.value = .9;
  v.cut = ac.createGain();                                   // ignition cut and blips
  v.out = ac.createGain(); v.out.gain.value = 0;
  v.pan = ac.createStereoPanner ? ac.createStereoPanner() : ac.createGain();
  v.tb = ac.createOscillator(); v.tb.type = 'sine'; v.tbG = ac.createGain(); v.tbG.gain.value = 0;   // turbo
  v.mg = ac.createOscillator(); v.mg.type = 'triangle'; v.mgG = ac.createGain(); v.mgG.gain.value = 0; // MGU-K
  v.osc.connect(v.pre); v.sub.connect(v.subG); v.subG.connect(v.pre);
  v.nz.connect(v.nzf); v.nzf.connect(v.nzG); v.nzG.connect(v.pre);
  v.pre.connect(v.shp); v.shp.connect(v.form); v.form.connect(v.lp); v.lp.connect(v.cut); v.cut.connect(v.out);
  v.tb.connect(v.tbG); v.tbG.connect(v.out); v.mg.connect(v.mgG); v.mgG.connect(v.out);
  v.out.connect(v.pan); v.pan.connect(engBus(ac));
  v.osc.start(); v.sub.start(); v.nz.start(0, Math.random() * 1.5); v.tb.start(); v.mg.start();
  return v;
}
function engSetTeam(v, team, ac) {
  if (v.team === team) return; v.team = team;
  const P = engParams(team);
  v.osc.setPeriodicWave(engWave(ac, team)); v.shp.curve = engCurve(P.drive);
  v.form.frequency.value = P.form; v.form.gain.value = P.formG;
}
// gearbox and revs of a car; returns the rpm and marks the shifts (e.up / e.down)
function engGearbox(c, P, sp, dt, phase) {
  const e = c._eng || (c._eng = { gear: 1, rpm: 4000, cool: 0, up: 0, down: 0, load: 0, ve: 0, wob: Math.random() * 9 });
  const thr = c.thr || 0, vtop = VTOP * c.team.top, v = sp / vtop;
  e.up = e.down = 0; e.cool -= dt; e.load += ((thr > 0 ? 1 : 0) - e.load) * Math.min(1, dt * 14);
  // the sound speed: climbs at most one gear in ENG_GEAR_T seconds, falls with the car
  if (v > e.ve) { const g = e.gear, span = (ENG_GEARS[g - 1] - (g > 1 ? ENG_GEARS[g - 2] : 0)) * ENG_UP; e.ve = Math.min(v, e.ve + span / ENG_GEAR_T[g - 1] * dt); }
  else e.ve += (v - e.ve) * Math.min(1, dt * 8);
  const rpmIn = g => P.max * e.ve / ENG_GEARS[g - 1];
  let target;
  if (phase === 'lights' || phase === 'count' || sp < 3) {
    e.gear = 1; e.wob += dt; e.ve = v;
    if (c.player) target = thr > 0 ? P.max * .8 : 4200;
    else {   // the others hold the launch revs on the grid, with a quick blip now and then
      if ((e.blip = (e.blip || 0) - dt) < -1.2 && Math.random() < dt * .8) e.blip = .25;
      target = P.max * (e.blip > 0 ? .9 : .7 + .03 * Math.sin(e.wob * .9));
      e.load = e.blip > 0 ? 1 : .55;
    }
  } else {
    if (e.cool <= 0 && e.gear < 8 && rpmIn(e.gear) > P.max * ENG_UP) { e.gear++; e.up = 1; e.cool = .14; }
    // downshift: braking, as soon as the lower gear fits; otherwise (a lift) only if the revs fall low
    else if (e.cool <= 0 && e.gear > 1 && rpmIn(e.gear - 1) < P.max * ((c.brk || 0) > 0 ? .93 : .72)) { e.gear--; e.down = 1; e.cool = .09; }
    target = Math.max(rpmIn(e.gear), e.gear === 1 && thr > 0 ? P.max * .62 : 4500);
  }
  if (e.up || e.down) e.rpm = target;
  else e.rpm += (target - e.rpm) * Math.min(1, dt * (target > e.rpm ? 18 : 10));
  e.rpm = Math.min(e.rpm, P.max * 1.01);
  return e;
}
// one crackle of the exhaust (off the throttle, on downshifts)
function engPop(ac, v, t, vol) {
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), d = .018 + Math.random() * .03;
  s.buffer = noiseBuf(); f.type = 'bandpass'; f.frequency.value = 700 + Math.random() * 1600; f.Q.value = 2;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + d);
  s.connect(f); f.connect(g); g.connect(v.pan); s.start(t, Math.random() * 1.8); s.stop(t + d + .01);
}
// sets one voice for one car: gain = distance (0..1), pan -1..1, dop = Doppler factor
function engDrive(ac, v, c, e, P, sp, gain, pan, dop, t, dt) {
  const rpm = e.rpm, rn = rpm / P.max, load = e.load, brk = (c.brk || 0) > 0;
  const f0 = rpm / 60 * 3 * dop;
  v.osc.frequency.setTargetAtTime(f0, t, e.up || e.down ? .004 : .018);
  v.sub.frequency.setTargetAtTime(f0 / 3, t, .02);
  v.subG.gain.setTargetAtTime(P.sub * (1.15 - rn * .7), t, .05);
  v.nzf.frequency.setTargetAtTime(Math.min(9000, f0 * P.nzh), t, .03);
  v.nzG.gain.setTargetAtTime(.12 + .3 * load, t, .05);
  v.lp.frequency.setTargetAtTime(900 + 4800 * load * (.4 + .6 * rn) + 1200 * rn, t, .04);
  v.out.gain.setTargetAtTime(gain * (.32 + .68 * load) * (.55 + .45 * rn), t, .04);
  if (v.pan.pan) v.pan.pan.setTargetAtTime(pan, t, .05);
  v.tb.frequency.setTargetAtTime(P.turbo * (1600 + rpm * .52), t, .08);
  v.tbG.gain.setTargetAtTime(gain * .05 * load * rn * rn, t, .12);
  const harvest = !load || brk;
  v.mg.frequency.setTargetAtTime((240 + sp * 7.5) * dop, t, .05);
  v.mgG.gain.setTargetAtTime(gain * (sp > 40 ? (harvest ? .07 : .022) : 0), t, .1);
  if (e.up) { v.cut.gain.cancelScheduledValues(t); v.cut.gain.setValueAtTime(1, t); v.cut.gain.linearRampToValueAtTime(.18, t + .012); v.cut.gain.linearRampToValueAtTime(1, t + .055); }
  if (e.down) {
    v.cut.gain.cancelScheduledValues(t); v.cut.gain.setValueAtTime(1, t); v.cut.gain.linearRampToValueAtTime(1.6, t + .02); v.cut.gain.linearRampToValueAtTime(1, t + .09);
    if (gain > .12) for (let k = 0; k < 2; k++) engPop(ac, v, t + .02 + Math.random() * .08, .1 * gain);
  }
  if (!load && rn > .55 && gain > .12 && Math.random() < dt * 7 * rn) engPop(ac, v, t + Math.random() * .02, .07 * gain);
}
// every frame: choose the cars to hear and drive their voices
function engineFrame(dt, at) {
  if (!AC) return;
  const ac = AC, t = at == null ? ac.currentTime : at, g = G;
  const bus = engBus(ac);
  const on = !!(S.audio && g && g.active && !g.paused && !g.demo && g.player && g.phase !== 'done');
  bus.gain.setTargetAtTime(on ? .17 : 0, t, on ? .15 : .08);
  if (!on) { for (const v of ENGV.voices) v.out.gain.setTargetAtTime(0, t, .05); return; }
  while (ENGV.voices.length < 1 + ENG_NEAR) ENGV.voices.push(engVoice(ac));
  const L = g.focus || g.player, th = S.cam === 1 ? 0 : -Math.PI / 2 - g.cam.a, cs = Math.cos(th), sn = Math.sin(th);
  // the nearest others: keep a car in its voice while it stays among them
  const near = g.cars.filter(c => c !== g.player && !c.out && !c.inPit).map(c => ({ c, d: Math.hypot(c.x - L.x, c.y - L.y) }))
    .filter(o => o.d < 700).sort((a, b) => a.d - b.d).slice(0, ENG_NEAR).map(o => o.c);
  const slots = ENGV.voices.slice(1);
  for (const v of slots) if (v.car && !near.includes(v.car)) { v.car = null; v.out.gain.setTargetAtTime(0, t, .06); }
  for (const c of near) if (!slots.some(v => v.car === c)) { const v = slots.find(v => !v.car); if (v) { v.car = c; v.out.gain.setValueAtTime(0, t); } }
  ENGV.voices[0].car = g.player;
  for (let k = 0; k < ENGV.voices.length; k++) {
    const v = ENGV.voices[k], c = v.car; if (!c) continue;
    engSetTeam(v, c.team, ac);
    const P = engParams(c.team), sp = Math.hypot(c.vx, c.vy), e = engGearbox(c, P, sp, dt, g.phase);
    if (k === 0) { engDrive(ac, v, c, e, P, sp, c.fin ? .5 : 1, 0, 1, t, dt); continue; }
    const dx = c.x - L.x, dy = c.y - L.y, d = Math.hypot(dx, dy) || 1;
    const gain = .75 / (1 + (d / 150) ** 2);
    const pan = clamp((dx * cs - dy * sn) / 220, -1, 1) * .85;
    // Doppler: speed of each car along the line between them (px/s are about km/h)
    const vr = ((c.vx - (L.vx || 0)) * dx + (c.vy - (L.vy || 0)) * dy) / d / 3.6 * 1.4;
    const dop = clamp(343 / (343 + vr), .75, 1.35);
    engDrive(ac, v, c, e, P, sp, gain, pan, dop, t, dt);
  }
}
function engineMute() { if (AC && ENGV.bus) ENGV.bus.gain.setTargetAtTime(0, AC.currentTime, .05); }
