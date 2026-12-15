'use strict';
// ================= audio =================
let AC = null, ENG = null;
function audioInit() {
  if (AC || !S.audio) return;
  try {
    AC = new (window.AudioContext || window.webkitAudioContext)();
    const o1 = AC.createOscillator(), o2 = AC.createOscillator(), f = AC.createBiquadFilter(), g = AC.createGain();
    o1.type = 'sawtooth'; o2.type = 'square'; f.type = 'lowpass'; f.frequency.value = 900; g.gain.value = 0;
    o1.connect(f); o2.connect(f); f.connect(g); g.connect(AC.destination); o1.start(); o2.start();
    ENG = { o1, o2, f, g };
  } catch (e) { AC = null; }
}
function engineSet(rpm, thr, on) {
  if (!ENG) return; const t = AC.currentTime, fr = 70 + rpm * 300;
  ENG.o1.frequency.setTargetAtTime(fr, t, .03); ENG.o2.frequency.setTargetAtTime(fr * .5, t, .03);
  ENG.f.frequency.setTargetAtTime(500 + thr * 1600 + rpm * 500, t, .05);
  ENG.g.gain.setTargetAtTime(on && S.audio ? .025 + .035 * thr : 0, t, .06);
}
function beep(freq, dur, vol, type) {
  if (!AC || !S.audio) return;
  try { const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime; o.type = type || 'sine'; o.frequency.value = freq; g.gain.setValueAtTime(vol || .08, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + dur + .02); } catch (e) { }
}
function thud(v) { if (!AC || !S.audio) return; try { const len = .18, b = AC.createBuffer(1, AC.sampleRate * len, AC.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3); const s = AC.createBufferSource(), g = AC.createGain(), f = AC.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 500; g.gain.value = Math.min(.35, v / 400); s.buffer = b; s.connect(f); f.connect(g); g.connect(AC.destination); s.start(); } catch (e) { } }
