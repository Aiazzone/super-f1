'use strict';
// ================= podium celebration: trophy + confetti =================
const MEDALS = [null,   // n: text key, resolved when shown
  { n: 'cel.win', c: 0xf2c230, hi: 0xfff1a8, lo: 0x9a6c08, css: '#f2c230' },
  { n: 'cel.p2', c: 0xc9d1da, hi: 0xffffff, lo: 0x6f7884, css: '#cdd3da' },
  { n: 'cel.p3', c: 0xcd8a4e, hi: 0xf6c596, lo: 0x7a4c22, css: '#cf8a4c' }];
function trophyVox(M) {
  const v = new Vox(26, 26, 40), c = 13;
  v.box(6, 6, 0, 20, 20, 4, (x, y, z) => z === 3 ? 0x3a3a44 : 0x24242b);
  v.box(7, 7, 4, 19, 19, 6, (x, y, z) => z === 5 && (x === 7 || x === 18 || y === 7 || y === 18) ? M.hi : M.c);
  v.cyl(c, c, 6, 7, 4.4, M.c); v.cyl(c, c, 7, 14, 2.2, M.c); v.cyl(c, c, 9, 11, 3.4, M.hi);
  const R = t => 2.6 + 7.6 * Math.pow(t, .55);
  v.cyl(c, c, 14, 36, R, (x, y, z) => {
    const dx = x + .5 - c, dy = y + .5 - c, r = Math.hypot(dx, dy), rz = R((z - 14) / 21);
    if (z >= 34 && r < rz - 1.6) return M.lo;
    if (z === 35 || z === 22) return M.hi;
    if (dx < -rz * .3 && dy < 0 && dy > -rz * .8) return M.hi;
    return M.c;
  });
  for (const sd of [-1, 1]) for (let a = -90; a <= 90; a += 5) { const r = a * Math.PI / 180, hx = c - .5 + sd * (9.2 + 3.2 * Math.cos(r)), hz = 26 + 5.5 * Math.sin(r); v.set(hx, c - 1, hz, M.c); v.set(hx, c, hz, M.c); }
  return v;
}
const FX = { on: false, t: 0, parts: [], spawn: 0, rain: 0, ang: 0, hold: Infinity, cupOut: false };
const fxEl = $('fx'), fxC = $('fx-c'), fxX = fxC.getContext('2d'), cupEl = $('cup'), cupX = $('cup-c').getContext('2d');
const CONF = ['#e8202a', '#ffd23f', '#2f7fd0', '#46d98a', '#f07aa8', '#f5f1e6', '#b46cff', '#f28a1f'];
function fxResize() { fxC.width = innerWidth; fxC.height = innerHeight; }
function addConf(x, y, vx, vy, col) {
  if (FX.parts.length > 700) return;
  const big = Math.random() < .25;
  FX.parts.push({ x, y, vx, vy, rot: Math.random() * TAU, vr: (Math.random() - .5) * 12, fl: Math.random() * TAU, vf: 4 + Math.random() * 9, w: big ? 12 : 6 + Math.random() * 5, h: big ? 5 : 3 + Math.random() * 3, c: col || CONF[(Math.random() * CONF.length) | 0], sw: 20 + Math.random() * 50, ws: 2 + Math.random() * 3, ph: Math.random() * TAU });
}
function burst(x, y, n, a0, spread, v0, v1, medal) {
  for (let k = 0; k < n; k++) { const a = a0 + (Math.random() - .5) * spread, v = v0 + Math.random() * (v1 - v0); addConf(x, y, Math.cos(a) * v, Math.sin(a) * v, medal && Math.random() < .35 ? medal : null); }
}
function fanfare(pos) {
  if (!AC || !S.audio) return;
  const n = pos === 1 ? [523, 659, 784, 1047, 784, 1047] : pos === 2 ? [523, 659, 784, 988] : [440, 554, 659, 880], d = [0, .13, .26, .42, .62, .74];
  n.forEach((f, k) => setTimeout(() => { const last = k === n.length - 1; beep(f, last ? .8 : .2, .07, 'square'); beep(f / 2, last ? .8 : .2, .04, 'triangle'); }, d[k] * 1000));
}
function celebrate(pos, title, sub, hold) {
  const M = MEDALS[pos]; if (!M) return false;   // the podium party is always on
  if (!M.model) M.model = trophyVox(M).toModel();
  FX.on = true; FX.t = 0; FX.M = M; FX.rain = 4.5; FX.parts.length = 0; FX.hold = hold || Infinity; FX.cupOut = false; FX.ang = -.6;
  fxEl.hidden = false; cupEl.style.setProperty('--m', M.css); cupEl.className = ''; void cupEl.offsetWidth; cupEl.className = 'in';
  $('cup-t').textContent = title || loc(M.n); $('cup-s').textContent = sub || ''; $('cup-s').hidden = !sub;
  fxResize();
  const W = fxC.width, H = fxC.height;
  burst(W / 2, H * .44, 190, 0, TAU, 350, 1300, M.css);
  setTimeout(() => { if (!FX.on) return; burst(0, H, 90, -1.05, .5, 900, 1600); burst(W, H, 90, -2.09, .5, 900, 1600); thud(160); }, 380);
  fanfare(pos); thud(220);
  return true;
}
