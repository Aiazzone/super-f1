'use strict';
// ================= input =================
const keys = {};
const touchState = { l: 0, r: 0, g: 0, b: 0 };
addEventListener('keydown', e => {
  if (e.target && e.target.tagName === 'INPUT') { if (e.key === 'Enter') { const b = document.getElementById('n-go'); if (b) b.click(); } return; }
  if (e.repeat) { if (/^Arrow/.test(e.key)) e.preventDefault(); return; }
  keys[e.code] = 1; audioInit();
  if (/^Arrow|^Space$/.test(e.code)) e.preventDefault();
  if (G && G.active && !G.demo) {
    if (e.code === 'KeyP' || e.code === 'Escape') { if (G.paused || G.netMenu) resume(); else pause(); }
    if (e.code === 'KeyR' && !G.paused) resetCar(G.player);
    if (e.code === 'KeyE' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') drsPress();
  }
});
addEventListener('keyup', e => { keys[e.code] = 0; });
addEventListener('blur', () => { for (const k in keys) keys[k] = 0; if (G && G.active && !G.demo && !G.paused && G.phase !== 'done') pause(); });
function bindTouch(id, k) {
  const el = $(id);
  const on = e => { e.preventDefault(); audioInit(); touchState[k] = 1; el.classList.add('on'); try { el.setPointerCapture(e.pointerId); } catch (_) { } };
  const off = e => { touchState[k] = 0; el.classList.remove('on'); };
  el.addEventListener('pointerdown', on); el.addEventListener('pointerup', off); el.addEventListener('pointercancel', off); el.addEventListener('lostpointercapture', off);
}
// DRS button: one press, not held
{ const el = $('t-drs'); el.addEventListener('pointerdown', e => { e.preventDefault(); audioInit(); drsPress(); }); }
bindTouch('t-left', 'l'); bindTouch('t-right', 'r'); bindTouch('t-gas', 'g'); bindTouch('t-brake', 'b');
let usedTouch = false; addEventListener('pointerdown', e => { if (e.pointerType === 'touch') usedTouch = true; audioInit(); }, true);
let padDrs = false;   // X / RB opens the DRS, on the press
function readInput() {
  let thr = (keys.ArrowUp || keys.KeyW || touchState.g) ? 1 : 0, brk = (keys.ArrowDown || keys.KeyS || keys.Space || touchState.b) ? 1 : 0;
  let st = ((keys.ArrowRight || keys.KeyD || touchState.r) ? 1 : 0) - ((keys.ArrowLeft || keys.KeyA || touchState.l) ? 1 : 0), analog = false;
  try { const pads = navigator.getGamepads ? navigator.getGamepads() : []; for (const p of pads) { if (!p) continue; const ax = p.axes[0] || 0; if (Math.abs(ax) > .12) { st = ax; analog = true; } if (p.buttons[7] && p.buttons[7].value > .05) thr = Math.max(thr, p.buttons[7].value); if (p.buttons[0] && p.buttons[0].pressed) thr = 1; if (p.buttons[6] && p.buttons[6].value > .05) brk = Math.max(brk, p.buttons[6].value); if (p.buttons[1] && p.buttons[1].pressed) brk = 1; const db = (p.buttons[2] && p.buttons[2].pressed) || (p.buttons[5] && p.buttons[5].pressed); if (db && !padDrs) drsPress(); padDrs = db; } } catch (e) { }
  return { thr, brk, steer: clamp(st, -1, 1), analog };
}
