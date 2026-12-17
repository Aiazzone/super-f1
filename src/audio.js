'use strict';
// ================= audio =================
let AC = null;
// Browsers let a page make sound only after a touch, a click or a key. The game tries at
// start-up anyway (some browsers allow it); if the sound stays blocked, a "press a key" screen
// takes that first press (tapScreen), so the menu music starts at once.
function audioInit() {
  if (!S.audio) return;
  if (AC) { if (AC.state === 'suspended') AC.resume().catch(() => { }); return; }
  try {
    AC = new (window.AudioContext || window.webkitAudioContext)();
    AC.onstatechange = () => { if (AC.state === 'running') tapHide(); };
  } catch (e) { AC = null; }
}
function tapHide() { const el = $('tap'); if (el) el.remove(); }
function tapScreen() {
  if (!S.audio || !AC || AC.state === 'running' || $('tap')) return;
  const el = document.createElement('div'); el.id = 'tap';
  el.innerHTML = '<div class="logo"><h1>Super<br><span>F1</span></h1></div><p class="pix">' + loc('ui.tap') + '</p>';
  document.body.appendChild(el);
  const go = e => { e.preventDefault(); e.stopPropagation(); audioInit(); tapHide(); removeEventListener('pointerdown', go, true); removeEventListener('keydown', go, true); };
  addEventListener('pointerdown', go, true); addEventListener('keydown', go, true);
}
// the engines are in engine.js; this only silences them (pause)
function engineSet(rpm, thr, on) { if (!on) engineMute(); }
function beep(freq, dur, vol, type) {
  if (!AC || !S.audio) return;
  try { const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime; o.type = type || 'sine'; o.frequency.value = freq; g.gain.setValueAtTime(vol || .08, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + dur + .02); } catch (e) { }
}
function thud(v) { if (!AC || !S.audio) return; try { const len = .18, b = AC.createBuffer(1, AC.sampleRate * len, AC.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3); const s = AC.createBufferSource(), g = AC.createGain(), f = AC.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 500; g.gain.value = Math.min(.35, v / 400); s.buffer = b; s.connect(f); f.connect(g); g.connect(AC.destination); s.start(); } catch (e) { } }
