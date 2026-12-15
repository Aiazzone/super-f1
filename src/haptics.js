'use strict';
// ================= vibration (phones) and gamepad rumble =================
// Option "Vibrazione" (Comandi). Android browsers vibrate; iPhone/Safari has no vibration
// API, so there nothing happens. Gamepads with rumble (Chrome, Edge) shake too.
const HAP = { next: 0 };
// ms: length of the pulse; strong: 0..1 for the gamepad motors;
// gap: minimum time before the next pulse; force: a hit always gets through
function haptic(ms, strong, gap, force) {
  if (!S.vib || (G && G.demo)) return;
  const now = performance.now();
  if (!force && now < HAP.next) return;
  HAP.next = now + (gap || ms + 30);
  try { if (navigator.vibrate) navigator.vibrate(Math.round(ms)); } catch (e) { }
  try {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    for (const p of pads) { const a = p && p.vibrationActuator; if (a && a.playEffect) a.playEffect('dual-rumble', { duration: ms, strongMagnitude: clamp(strong || .5, 0, 1), weakMagnitude: clamp((strong || .5) + .2, 0, 1) }).catch(() => { }); }
  } catch (e) { }
}
// continuous feedback from the player's car, called at every physics step
function hapticCar(c) {
  if (!S.vib || !c || G.demo || G.phase !== 'run' || c.pit || c.fin) return;
  const sp = Math.abs(c.vf || 0);
  if (c.surf >= 2 && sp > 40) haptic(24, .7, 115);                                   // grass, sand, gravel: rough rumble
  else if (c.surf === 1 && sp > 60) haptic(10, .35, 80);                             // kerb: quick ticks
  else if ((c.brk || 0) > .6 && sp > 140 && (c.slide || 0) > 16) haptic(8, .3, 65);   // braking at the limit
}
