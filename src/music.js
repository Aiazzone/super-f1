'use strict';
// ================= menu music and crowd =================
// Everything is synthesised with WebAudio: no audio files.
// Music: an original dance track in F minor at 126 bpm, 24 bars, then it loops from bar 5:
//   bars 1-4   intro: kick, hats, the bass with its filter opening;
//   bars 5-12  A: clap, off-beat chord stabs, the lead melody;
//   bars 13-16 break: no kick, a pad, a snare roll getting faster and a rising noise;
//   bars 17-24 drop: everything, the lead an octave up and a 16th arpeggio.
// The synths "pump": their volume dips on every kick (sidechain), and the lead has an echo.
// Everything is scheduled a little ahead of time so it never stutters.
// Crowd: filtered noise shaped like voices, louder near the grandstands, with random cheers.
const MUS = { on: false, bus: null, next: 0, step: 0, timer: 0, noise: null };
const CRWD = { bus: null, near: 0, lv: 0, cheer: 0, cheerT: 3, f1: null, f2: null };

const M_BPM = 126, M_STEP = 60 / M_BPM / 4;               // a 16th note
// chords, one per bar: Fm, Db, Ab, Eb
const M_ROOT = [41, 37, 44, 39];
const M_CHORD = [[53, 56, 60], [53, 56, 61], [51, 56, 60], [51, 55, 58]];
// lead in 8th notes over 8 bars (MIDI numbers); 0 = hold the previous note, -1 = rest
const M_LEAD = [
  72, 0, 72, 75, 77, 0, 75, 72,   73, 0, 72, 70, 68, 0, 70, 72,
  75, 0, 72, 68, 72, 0, 75, 77,   79, 0, 77, 75, 70, 0, 72, 75,
  72, 0, 72, 75, 77, 0, 80, 79,   77, 0, 75, 73, 72, 0, 73, 75,
  72, 0, 68, 72, 75, 0, 77, 75,   75, 0, 0, 0, -1, 0, 0, 0];
const mtof = m => 440 * Math.pow(2, (m - 69) / 12);

function noiseBuf() {
  if (MUS.noise && MUS.noise.sampleRate === AC.sampleRate) return MUS.noise;
  const b = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return (MUS.noise = b);
}
// the buses: drums straight to the master; synths through the pumping gain; an echo for the lead
function musBuses() {
  const m = AC.createGain(); m.gain.value = 0; m.connect(AC.destination);
  const syn = AC.createGain(); syn.connect(m);
  const dl = AC.createDelay(1), fb = AC.createGain(), dlf = AC.createBiquadFilter(), send = AC.createGain();
  dl.delayTime.value = M_STEP * 3; fb.gain.value = .32; dlf.type = 'lowpass'; dlf.frequency.value = 2400; send.gain.value = .5;
  send.connect(dl); dl.connect(dlf); dlf.connect(fb); fb.connect(dl); dlf.connect(syn);
  Object.assign(MUS, { bus: m, syn, send });
}
function mEnv(g, t, vol, att, dur) {
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + att); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
}
// a note from a few detuned saws (supersaw), through a low-pass filter
function mSaw(t, f, dur, vol, cut, o) {
  o = o || {};
  const g = AC.createGain(), fl = AC.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = cut; fl.Q.value = o.q || 1;
  if (o.sweep) { fl.frequency.setValueAtTime(cut * .35, t); fl.frequency.exponentialRampToValueAtTime(cut, t + o.sweep); }
  mEnv(g, t, vol, o.att || .005, dur);
  for (const dt of o.det || [-14, 0, 14]) { const s = AC.createOscillator(); s.type = o.type || 'sawtooth'; s.frequency.value = f; s.detune.value = dt; s.connect(fl); s.start(t); s.stop(t + dur + .05); }
  fl.connect(g); g.connect(MUS.syn); if (o.echo) g.connect(MUS.send);
}
function mNoise(t, dur, vol, type, freq, q) {
  const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain();
  s.buffer = noiseBuf(); f.type = type; f.frequency.value = freq; if (q) f.Q.value = q;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  s.connect(f); f.connect(g); g.connect(MUS.bus); s.start(t, Math.random()); s.stop(t + dur + .02);
}
function mKick(t) {
  const o = AC.createOscillator(), g = AC.createGain();
  o.frequency.setValueAtTime(160, t); o.frequency.exponentialRampToValueAtTime(48, t + .09);
  g.gain.setValueAtTime(1, t); g.gain.exponentialRampToValueAtTime(.0001, t + .28);
  o.connect(g); g.connect(MUS.bus); o.start(t); o.stop(t + .3);
  mNoise(t, .012, .25, 'highpass', 3000);                       // click
  MUS.syn.gain.setValueAtTime(.25, t); MUS.syn.gain.linearRampToValueAtTime(1, t + M_STEP * 3.2);   // sidechain pump
}
function mClap(t) { for (let k = 0; k < 3; k++) mNoise(t + k * .011, k < 2 ? .02 : .16, .3, 'bandpass', 1300, 1.2); }
// the noise that rises during the break (4 bars)
function mRiser(t, len) {
  const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain();
  s.buffer = noiseBuf(); s.loop = true; f.type = 'bandpass'; f.Q.value = 3;
  f.frequency.setValueAtTime(300, t); f.frequency.exponentialRampToValueAtTime(7000, t + len);
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.3, t + len); g.gain.setValueAtTime(.0001, t + len + .01);
  s.connect(f); f.connect(g); g.connect(MUS.bus); s.start(t); s.stop(t + len + .05);
}
function mSchedule(i, t) {
  const b = i >> 4, sb = b < 24 ? b : 4 + (b - 4) % 20, s = i % 16, ch = sb % 4, root = M_ROOT[ch], chord = M_CHORD[ch];
  const intro = sb < 4, brk = sb >= 12 && sb < 16, drop = sb >= 16, full = !intro && !brk;
  // drums
  if (s % 4 === 0 && !brk) mKick(t);
  if (full && (s === 4 || s === 12)) mClap(t);
  if (!brk) { if (s % 4 === 2) mNoise(t, .1, .13, 'highpass', 7000); else if (!intro || sb >= 2) mNoise(t, .03, .05, 'highpass', 9000); }
  if (brk) {                                                    // snare roll: quarters, 8ths, 16ths, louder and higher
    const k = (sb - 12) * 16 + s, every = sb === 12 ? 4 : sb === 13 ? 2 : 1;
    if (s % every === 0) mNoise(t, .07, .12 + .3 * k / 64, 'bandpass', 1500 + k * 45, 1.4);
    if (k === 0) mRiser(t, M_STEP * 64);
  }
  if (sb === 15 && s === 15) mNoise(t, .5, .25, 'highpass', 4000);   // crash into the drop
  // bass: off-beat 8ths (the pumping house bass); in the drop also the 16th after
  const bcut = intro ? 250 + 650 * (sb * 16 + s) / 64 : 900;
  if (!brk && s % 4 === 2) mSaw(t, mtof(root), M_STEP * 1.7, .3, bcut, { det: [-6, 6], q: 4 });
  if (drop && s % 4 === 3) mSaw(t, mtof(root + 12), M_STEP * .8, .16, 1100, { det: [0], q: 3 });
  // chords: off-beat stabs in A and the drop, a long pad in the break
  if (full && s % 4 === 2) for (const n of chord) mSaw(t, mtof(n + 12), M_STEP * 1.5, .045, drop ? 3800 : 2600, { det: [-18, -6, 6, 18] });
  if (brk && s === 0) { mSaw(t, mtof(root), M_STEP * 16, .12, 300, { att: M_STEP * 4, det: [0] }); }
  if (brk && s === 0) for (const n of chord) mSaw(t, mtof(n + 12), M_STEP * 16, .09, 2200, { att: M_STEP * 6, det: [-12, 0, 12], sweep: M_STEP * 12 });
  // arpeggio in the drop: chord notes two octaves up, 16ths
  if (drop) mSaw(t, mtof(chord[[0, 1, 2, 1][s % 4]] + 24 + (s >= 8 ? 12 : 0)), M_STEP * .7, .035, 5000, { det: [0], type: 'square', echo: true });
  // lead
  if (full && s % 2 === 0) {
    const k = ((sb - 4) % 8) * 8 + (s >> 1), n = M_LEAD[k];
    if (n > 0) { let len = 1; while (k + len < M_LEAD.length && M_LEAD[k + len] === 0 && len < 4) len++;
      mSaw(t, mtof(n + (drop ? 12 : 0)), M_STEP * 2 * len * .9, drop ? .07 : .08, drop ? 4200 : 3000, { det: [-9, 9], echo: true }); }
  }
}
function musicWanted() {
  const sc = ui.firstChild;
  return !!(sc && sc.classList && sc.classList.contains('screen') && !(G && (G.paused || G.netMenu)));
}
function crowdInit() {
  const s = AC.createBufferSource(), f1 = AC.createBiquadFilter(), f2 = AC.createBiquadFilter(), lp = AC.createBiquadFilter(), g = AC.createGain();
  s.buffer = noiseBuf(); s.loop = true;
  f1.type = 'bandpass'; f1.frequency.value = 650; f1.Q.value = 1.4;    // two vowel-like formants: many voices at once
  f2.type = 'bandpass'; f2.frequency.value = 1500; f2.Q.value = 2.2;
  lp.type = 'lowpass'; lp.frequency.value = 2600; g.gain.value = 0;
  s.connect(f1); s.connect(f2); f1.connect(lp); f2.connect(lp); lp.connect(g); g.connect(AC.destination); s.start();
  Object.assign(CRWD, { bus: g, f1, f2 });
}
// how many spectators are close to the camera (called by the renderer with the visible sprites)
function crowdNear(list, focus) {
  let n = 0;
  if (focus) for (const e of list) {
    const s = e.s; if (!s || !s.crowd) continue;
    const d = Math.hypot(focus.x - s.x, focus.y - s.y); if (d < 420) n += (1 - d / 420) * s.crowd.L / 56;
  }
  CRWD.near = Math.min(1, n / 2.5);
}
function musicStep(dt) {
  if (!AC) return;
  // ---- music ----
  const want = !!(S.audio && S.music && musicWanted());
  if (want && !MUS.bus) musBuses();
  if (MUS.bus) {
    const t = AC.currentTime;
    if (want !== MUS.on) { MUS.on = want; MUS.bus.gain.setTargetAtTime(want ? .45 : 0, t, want ? .3 : .12); if (want) { MUS.next = t + .08; MUS.step = 0; } }
    if (MUS.on) while (MUS.next < t + .25) { mSchedule(MUS.step++, MUS.next); MUS.next += M_STEP; }
  }
  // ---- crowd ----
  const race = G && G.active && !G.paused && !G.demo && !musicWanted();
  if (!S.audio || !S.crowd) { if (CRWD.bus) CRWD.bus.gain.setTargetAtTime(0, AC.currentTime, .1); return; }
  if (!CRWD.bus) crowdInit();
  const base = race ? .015 + CRWD.near * (G.phase === 'lights' || G.phase === 'count' ? .09 : .06) : 0;
  CRWD.cheerT -= dt;
  if (CRWD.cheerT <= 0) { CRWD.cheerT = 2 + Math.random() * 5; if (CRWD.near > .25) CRWD.cheer = .6 + Math.random() * .6; }
  CRWD.cheer = Math.max(0, CRWD.cheer - dt * .45);
  if (G && G.goT > 0) CRWD.cheer = Math.max(CRWD.cheer, 1);           // the roar at the start
  const lv = base * (1 + CRWD.cheer * 1.6) * (.85 + .15 * Math.sin(performance.now() / 700)), t = AC.currentTime;
  CRWD.bus.gain.setTargetAtTime(lv, t, .25);
  CRWD.f1.frequency.setTargetAtTime(600 + CRWD.cheer * 250, t, .3);
  CRWD.f2.frequency.setTargetAtTime(1400 + CRWD.cheer * 500, t, .3);
}
// browsers only allow sound after a click or a key: start it at the very first one
['pointerdown', 'keydown'].forEach(ev => addEventListener(ev, function first() { audioInit(); removeEventListener(ev, first); }, { once: true }));
