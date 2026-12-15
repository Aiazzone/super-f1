'use strict';
// ================= menu music and crowd =================
// Everything is synthesised with WebAudio: no audio files.
// Music: an original 8-bar loop in A minor at 140 bpm (lead, bass, arpeggio, drums),
// scheduled a little ahead of time so it never stutters. It plays while a menu is on screen.
// Crowd: filtered noise shaped like voices, louder near the grandstands, with random cheers.
const MUS = { on: false, bus: null, next: 0, step: 0, timer: 0, noise: null };
const CRWD = { bus: null, near: 0, lv: 0, cheer: 0, cheerT: 3, f1: null, f2: null };

const M_BPM = 140, M_STEP = 60 / M_BPM / 4;               // a 16th note
// melody in 8th notes, MIDI numbers; 0 = hold the previous note, -1 = rest
const M_LEAD = [
  76, 0, 74, 76, 72, 0, 69, 0,   72, 0, 74, 72, 69, 0, 65, 0,
  67, 0, 72, 76, 79, 0, 76, 0,   74, 0, 0, 71, 67, 0, 71, 74,
  76, 0, 74, 76, 81, 0, 79, 76,  77, 0, 76, 74, 72, 0, 69, 72,
  74, 0, 76, 74, 71, 0, 67, 71,  68, 0, 71, 74, 76, 0, 0, -1];
const M_ROOT = [45, 41, 48, 43, 45, 41, 43, 40];
const M_CHORD = [[57, 60, 64], [53, 57, 60], [55, 60, 64], [55, 59, 62], [57, 60, 64], [53, 57, 60], [55, 59, 62], [56, 59, 64]];
const M_BASS = [0, 0, 12, 0, 7, 0, 12, 7];               // per 8th note, semitones over the root
const mtof = m => 440 * Math.pow(2, (m - 69) / 12);

function noiseBuf() {
  if (MUS.noise) return MUS.noise;
  const b = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return (MUS.noise = b);
}
function mNote(t, f, dur, type, vol, cut) {
  const o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.value = f;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  if (cut) { const fl = AC.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = cut; o.connect(fl); fl.connect(g); } else o.connect(g);
  g.connect(MUS.bus); o.start(t); o.stop(t + dur + .03);
}
function mNoise(t, dur, vol, type, freq) {
  const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain();
  s.buffer = noiseBuf(); f.type = type; f.frequency.value = freq;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  s.connect(f); f.connect(g); g.connect(MUS.bus); s.start(t, Math.random()); s.stop(t + dur + .02);
}
function mKick(t) {
  const o = AC.createOscillator(), g = AC.createGain();
  o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(42, t + .12);
  g.gain.setValueAtTime(.9, t); g.gain.exponentialRampToValueAtTime(.0001, t + .2);
  o.connect(g); g.connect(MUS.bus); o.start(t); o.stop(t + .22);
}
function mSchedule(i, t) {
  const bar = (i >> 4) % 8, s16 = i % 16, e8 = s16 >> 1, root = M_ROOT[bar];
  // drums
  if (s16 === 0 || s16 === 8 || (s16 === 10 && bar % 2)) mKick(t);
  if (s16 === 4 || s16 === 12) mNoise(t, .14, .35, 'highpass', 1400);
  if (s16 % 2 === 0) mNoise(t, s16 === 14 ? .09 : .035, .12, 'highpass', 7000);
  if (bar === 7 && s16 >= 12) mNoise(t, .08, .22, 'bandpass', 2400);          // fill before the loop
  // bass on 8ths, arpeggio on 16ths
  if (s16 % 2 === 0) mNote(t, mtof(root + M_BASS[e8]), M_STEP * 1.8, 'square', .16, 700);
  const ch = M_CHORD[bar]; mNote(t, mtof(ch[s16 % 3] + 12), M_STEP * .9, 'triangle', .07);
  // lead
  if (s16 % 2 === 0) {
    const k = bar * 8 + e8, n = M_LEAD[k];
    if (n > 0) { let len = 1; while (k + len < M_LEAD.length && M_LEAD[k + len] === 0 && len < 4) len++; mNote(t, mtof(n), M_STEP * 2 * len * .92, 'square', .12, 2600); }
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
  if (want && !MUS.bus) { MUS.bus = AC.createGain(); MUS.bus.gain.value = 0; MUS.bus.connect(AC.destination); }
  if (MUS.bus) {
    const t = AC.currentTime;
    if (want !== MUS.on) { MUS.on = want; MUS.bus.gain.setTargetAtTime(want ? .16 : 0, t, want ? .3 : .12); if (want) { MUS.next = t + .08; MUS.step = 0; } }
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
