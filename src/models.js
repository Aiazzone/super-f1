'use strict';
// ================= models =================
const MODEL_DEFS = {}, _models = {};
function def(name, o, build) { o.build = build; MODEL_DEFS[name] = o; }
function getModel(name) {
  let m = _models[name]; if (m) return m;
  const d = MODEL_DEFS[name]; if (!d) throw new Error('no model ' + name);
  m = d.build().toModel({ grain: d.grain || 0 }); m.name = name; m.outline = d.outline; m.shadow = d.shadow;
  bakeModel(m, d.N || 48);
  return (_models[name] = m);
}
function speck(cols, seed) { let tot = 0; for (const c of cols) tot += c[1]; return (x, y, z) => { let r = hashf(x * 7 + z * 3, y * 5 - z, seed || 1) * tot; for (const c of cols) { r -= c[1]; if (r <= 0) return c[0]; } return cols[0][0]; }; }
function leaf(d, m, l, seed) { return speck([[d, 3], [m, 5], [l, 2]], seed); }

// --- trackside ---
def('armco', { N: 48 }, () => { const v = new Vox(16, 3, 5); for (const x of [1, 8, 14]) v.box(x, 1, 0, x + 1, 2, 4, 0x5a5a62); v.box(0, 0, 2, 16, 1, 5, (x, y, z) => z === 3 ? 0xa8acb4 : 0xdfe2e8); return v; });
def('tyrewall', { N: 48 }, () => { const v = new Vox(16, 5, 6); for (let k = 0; k < 4; k++) { const cx = 2 + k * 4; v.cyl(cx, 1.6, 0, 6, 1.95, (x, y, z) => z === 5 ? (k % 2 ? 0xd8322c : 0xf0ede4) : (z % 2 ? 0x1b1b20 : 0x2b2b33)); v.cyl(cx, 3.6, 0, 5, 1.95, (x, y, z) => z % 2 ? 0x1b1b20 : 0x2b2b33); } return v; });
const ADS = [[0xd9372e, 0xf5f1e6], [0x2456c9, 0xf6c62c], [0xf6c62c, 0x1b1b20], [0x1ba39c, 0xf5f1e6], [0xf08a2c, 0x23262e], [0x7a3fd0, 0xf5f1e6]];
ADS.forEach((a, i) => def('cwall' + i, { N: 48 }, () => { const v = new Vox(16, 3, 8); v.box(0, 0, 0, 16, 3, 8, (x, y, z) => { if (z >= 2 && z <= 6 && y !== 1) { const u = (x + i * 5) % 16; return (u > 2 && u < 13 && z > 2 && z < 6 && ((u >> 1) % 2 || z === 4)) ? a[1] : a[0]; } return hashf(x, y, z) < .2 ? 0x9a9a9e : 0xb4b4b8; }); return v; }));
def('fence_top', { N: 48, outline: 'soft', shadow: false }, () => { const v = new Vox(16, 1, 6); for (const x of [0, 8]) v.box(x, 0, 0, x + 1, 1, 6, 0x5a5a62); for (let x = 0; x < 16; x++) for (let z = 1; z < 6; z++) if ((x + z) % 2 === 0) v.set(x, 0, z, 0x8a8e96); return v; });
[0, 1, 2].forEach(k => def('brd' + (k + 1), { N: 32 }, () => { const v = new Vox(2, 9, 13); v.box(0, 4, 0, 1, 5, 6, 0x6a6a72); v.box(0, 0, 6, 2, 9, 13, (x, y, z) => { if (y === 0 || y === 8 || z === 6 || z === 12) return 0x1b1b20; const bars = k + 1; for (let b = 0; b < bars; b++) { const yc = 4 - (bars - 1) + b * 2; if (y === yc && z > 7 && z < 11) return 0x1b1b20; } return 0xf5f5f0; }, 3); return v; }));
const CROWD = speck([[0xd9483b, 2], [0x2f7fd0, 2], [0xf2c230, 2], [0xf0ede4, 2], [0x3fa66b, 1], [0xf08a2c, 1], [0x1b1b20, 1], [0xf0c8a0, 3], [0xc68e5e, 2]], 7);
function vStand(i, L) {
  const D = 40, v = new Vox(L, D, 33), roof = [0xd9372e, 0x2456c9, 0x1ba39c][i];   // 12 rows of seats under a roof
  v.box(0, 0, 0, L, 3, 3, (x, y, z) => z === 2 ? 0xd8d8de : ADS[(i + 2 + (x >> 5)) % ADS.length][(x >> 3) % 2]);
  for (let r = 0; r < 12; r++) { const y0 = 3 + Math.floor(r * 2.6), zt = 2 + r * 2; v.box(1, y0, 0, L - 1, Math.min(D - 2, y0 + 3), zt, 0x8a8a92); v.box(1, y0, zt, L - 1, Math.min(D - 2, y0 + 3), zt + 1, (x, y, z) => (x % 14 === 7) ? 0xb4b4ba : CROWD(x, y + i * 7, z)); }
  v.box(0, D - 2, 0, L, D, 31, 0xc8c8cc);
  for (let x = 0; x < L; x += 28) v.box(x, 3, 0, x + 1, D, 27, 0xbcbcc2); v.box(L - 1, 3, 0, L, D, 27, 0xbcbcc2);
  for (let x = 0; x < L; x += 18) v.box(x, 20, 26, x + 1, 21, 31, 0xd8d8de); v.box(L - 1, 20, 26, L, 21, 31, 0xd8d8de);
  v.box(0, 20, 31, L, D, 32, (x) => ((x >> 2) % 2) ? roof : 0xf0f0f0);
  return v;
}
[0, 1, 2].forEach(i => { def('stand' + i, { N: 128 }, () => vStand(i, 128)); def('standS' + i, { N: 96 }, () => vStand(i, 64)); });
def('lighttower', { N: 16 }, () => { const v = new Vox(10, 6, 40); v.box(4, 2, 0, 6, 4, 36, 0x4a4a52); v.box(1, 0, 34, 9, 6, 38, 0x2c2c33); v.box(1, 0, 34, 9, 1, 38, (x, y, z) => (x + z) % 2 ? 0xfff6cc : 0xffe680, 2); return v; });
def('marshal', { N: 16 }, () => { const v = new Vox(8, 8, 14); v.box(0, 0, 0, 8, 8, 8, 0xe8e4d8); v.box(1, 1, 8, 7, 7, 13, (x, y, z) => (x === 1 || x === 6 || y === 1 || y === 6) && z < 12 && z > 8 && (x + y) % 3 ? 0x2c3d57 : 0xe8e4d8); v.box(0, 0, 13, 8, 8, 14, 0xf08a1f); return v; });
// --- nature ---
function vConifer(o) { const r = o.r, S = r * 2 + 3, c = S / 2, v = new Vox(S, S, o.h + 1); v.cyl(c, c, 0, o.th + 2, 1.3, 0x5a3c27); const step = (o.h - o.th) / o.tiers, fol = leaf(o.c[0], o.c[1], o.c[2], o.seed); for (let t = 0; t < o.tiers; t++) { const z0 = Math.round(o.th + t * step), z1 = Math.min(o.h + 1, Math.round(z0 + step * 1.5) + 1), rb = r * (1 - t / o.tiers * .62); v.cyl(c, c, z0, z1, tt => rb * (1 - tt * .9) + .6, fol); } return v; }
function vBroad(o) { const r = o.r, S = r * 2 + 6, c = S / 2, v = new Vox(S, S, o.h + 2), rnd = mulberry32(o.seed); v.cyl(c, c, 0, Math.round(o.h - o.cr * 1.4) + 2, 1.5, 0x5e432c); const fol = leaf(o.c[0], o.c[1], o.c[2], o.seed); v.ell(c, c, o.h - o.cr, r, r, o.cr, fol); for (let i = 0; i < 4; i++) { const a = rnd() * TAU, d = r * (.35 + rnd() * .3), rr = r * (.5 + rnd() * .25); v.ell(c + Math.cos(a) * d, c + Math.sin(a) * d, o.h - o.cr - 1 + rnd() * 3 - 1, rr, rr, o.cr * (.6 + rnd() * .3), fol); } return v; }
function vPalm(o) { const S = 30, c = 15, v = new Vox(S, S, o.h + 4), rnd = mulberry32(o.seed), lean = (rnd() - .5) * 5, la = rnd() * TAU; for (let z = 0; z < o.h; z++) { const t = z / o.h; v.cyl(c + Math.cos(la) * lean * t * t, c + Math.sin(la) * lean * t * t, z, z + 1, z < 2 ? 1.7 : 1.1, z % 3 === 0 ? 0x7a5a38 : 0x93703f); } const tx = c + Math.cos(la) * lean, ty = c + Math.sin(la) * lean; for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + rnd() * .3, len = 9 + rnd() * 3; for (let k = 0; k <= len * 2; k++) { const d = k / 2, z = o.h + 1.5 - d * d * .055 + (d < 3 ? d * .4 : 1.2), col = d > len - 2 ? 0x8fb04a : (i % 2 ? 0x3f7d3a : 0x4f9444); v.set(tx + Math.cos(a) * d, ty + Math.sin(a) * d, z, col); if (d > 2) { v.set(tx + Math.cos(a) * d - Math.sin(a), ty + Math.sin(a) * d + Math.cos(a), z - 1, col); v.set(tx + Math.cos(a) * d + Math.sin(a), ty + Math.sin(a) * d - Math.cos(a), z - 1, col); } } } v.ell(tx, ty, o.h, 1.6, 1.6, 1.5, 0x6b4a2a); return v; }
function vRock(o) { const r = o.r, S = r * 2 + 4, c = S / 2, v = new Vox(S, S, Math.ceil(o.h) + 2), rnd = mulberry32(o.seed), col = speck([[o.c[0], 3], [o.c[1], 5], [o.c[2], 2]], o.seed); v.ell(c, c, 0, r, r * (.7 + rnd() * .3), o.h, col); for (let i = 0; i < 3; i++) { const a = rnd() * TAU, d = r * .45; v.ell(c + Math.cos(a) * d, c + Math.sin(a) * d, 0, r * .6, r * .55, o.h * (.5 + rnd() * .6), col); } return v; }
function vBush(o) { const r = o.r, S = r * 2 + 4, c = S / 2, v = new Vox(S, S, o.h + 2), rnd = mulberry32(o.seed), fol = leaf(o.c[0], o.c[1], o.c[2], o.seed); v.ell(c, c, o.h * .4, r, r, o.h * .65, fol); for (let i = 0; i < 3; i++) { const a = rnd() * TAU, d = r * .5; v.ell(c + Math.cos(a) * d, c + Math.sin(a) * d, o.h * .4, r * .6, r * .6, o.h * .6, fol); } if (o.flower != null) v.paint((x, y, z, cc, top) => top && hashf(x, y, z + 3) < .3 ? o.flower : null); return v; }
for (let i = 0; i < 2; i++) def('pine' + i, { N: 16, grain: .06 }, () => vConifer({ r: 6 + i, h: 26 + i * 5, th: 5, tiers: 4 + i, c: [0x1f4a34, 0x2b6040, 0x3d7a4c], seed: 11 + i }));
for (let i = 0; i < 2; i++) def('oak' + i, { N: 24, grain: .06 }, () => vBroad({ r: 8 + i * 2, h: 20 + i * 3, cr: 6 + i, c: [0x2f5a2c, 0x41763a, 0x5a9244], seed: 100 + i }));
for (let i = 0; i < 2; i++) def('cypress' + i, { N: 12, grain: .06 }, () => { const h = 26 + i * 7, v = new Vox(9, 9, h + 1); v.cyl(4.5, 4.5, 0, 3, 1.1, 0x5a4030); v.ell(4.5, 4.5, h / 2 + 1.5, 3.2 + i * .4, 3.2 + i * .4, h / 2 - 1, leaf(0x1f3f2a, 0x2a5234, 0x38683f, 60 + i)); return v; });
def('bush', { N: 16, grain: .06 }, () => vBush({ r: 4, h: 5, c: [0x2f6a38, 0x3f8443, 0x5a9e4a], seed: 3 }));
def('flowerbush', { N: 16, grain: .06 }, () => vBush({ r: 4, h: 4, c: [0x35603a, 0x457a40, 0x4f8a45], seed: 4, flower: 0xe85a8a }));
for (let i = 0; i < 3; i++) def('palm' + i, { N: 24 }, () => vPalm({ h: 18 + i * 5, seed: 110 + i }));
for (let i = 0; i < 3; i++) def('sandrock' + i, { N: 32, grain: .05 }, () => vRock({ r: 4 + i * 2.5, h: 3 + i * 2, c: [0xb88350, 0xcf9a62, 0xe2b47a], seed: 113 + i }));
def('dunegrass', { N: 16, outline: 'soft', shadow: false }, () => { const v = new Vox(12, 12, 6), rnd = mulberry32(7); for (let i = 0; i < 10; i++) { const a = rnd() * TAU, d = rnd() * 2; v.line(6 + Math.cos(a) * d, 6 + Math.sin(a) * d, 0, 6 + Math.cos(a) * (d + 3), 6 + Math.sin(a) * (d + 3), 3 + rnd() * 3, rnd() < .5 ? 0x9aa058 : 0xb5b46a); } return v; });
def('cactus', { N: 16 }, () => { const v = new Vox(10, 6, 18), g = speck([[0x3f7a4a, 3], [0x4f8a58, 2]], 3); v.box(4, 2, 0, 6, 4, 17, g); v.box(1, 2, 7, 4, 4, 9, g); v.box(1, 2, 9, 3, 4, 13, g); v.box(6, 2, 9, 9, 4, 11, g); v.box(7, 2, 11, 9, 4, 15, g); return v; });
// --- street ---
def('streetlamp', { N: 16 }, () => { const v = new Vox(8, 4, 20); v.box(1, 1, 0, 3, 3, 19, 0x3a3a42); v.box(1, 1, 18, 7, 3, 20, 0x3a3a42); v.box(4, 0, 17, 8, 4, 18, 0xffe6a0, 2); return v; });
def('ntree', { N: 24 }, () => vBroad({ r: 7, h: 18, cr: 5, c: [0x14301e, 0x1c3e26, 0x26502e], seed: 120 }));
def('umbrella', { N: 16 }, () => { const v = new Vox(14, 14, 13); v.box(6, 6, 0, 8, 8, 10, 0xd8d8de); v.cyl(7, 7, 10, 13, t => 6.5 - t * 5, (x, y) => (Math.floor((Math.atan2(y - 6.5, x - 6.5) + Math.PI) / TAU * 8) % 2) ? 0xd9372e : 0xf5f1e6); return v; });
// --- circuit buildings (no houses: only what you really find around a circuit) ---
function vBleach(i, L) {
  const D = 26, v = new Vox(L, D, 20), seat = [0x2456c9, 0xd9372e, 0x1ba39c][i];
  v.box(0, 0, 0, L, 2, 2, (x, y, z) => z === 1 ? 0xd8d8de : ADS[(i + (x >> 5)) % ADS.length][(x >> 3) % 2]);
  for (let r = 0; r < 9; r++) { const y0 = 2 + Math.floor(r * 2.5), zt = 1 + r * 2; v.box(1, y0, 0, L - 1, Math.min(D - 1, y0 + 3), zt, 0x9a9aa2); v.box(1, y0, zt, L - 1, Math.min(D - 1, y0 + 3), zt + 1, (x, y, z) => x % 20 === 10 ? 0xb4b4ba : hashf(x, y, z + i) < .72 ? CROWD(x, y + i * 5, z) : seat); }
  v.box(0, D - 1, 0, L, D, 19, 0xb8b8be);
  for (const x of [0, L - 1]) v.box(x, 2, 0, x + 1, D, 18, 0xb0b0b6);
  return v;
}
[0, 1, 2].forEach(i => { def('bleach' + i, { N: 96 }, () => vBleach(i, 88)); def('bleachS' + i, { N: 64 }, () => vBleach(i, 44)); });
def('pitbox', { N: 64 }, () => {
  const L = 64, D = 28, v = new Vox(L, D, 23);
  v.box(0, 0, 0, L, D, 10, (x, y, z) => z < 1 ? 0x6a6a72 : 0xdcdce0);
  for (let k = 0; k < 4; k++) { const x0 = 3 + k * 15, col = TEAMS[(k * 2 + 1) % TEAMS.length].a; v.box(x0, 0, 1, x0 + 12, 1, 8, (x, y, z) => z === 7 ? col : (x % 3 === 0 ? 0x3a3d46 : 0x2a2d36)); v.box(x0, 0, 8, x0 + 12, 1, 10, col); }
  v.box(0, 0, 10, L, D, 11, 0xb4b4bc);
  v.box(0, 3, 11, L, D, 18, (x, y, z) => (y === 3 && x % 5 !== 0 && z > 11 && z < 17) ? (z > 14 ? 0x6f9cc8 : 0x3a5a78) : 0xeeeef0);
  v.box(0, 0, 18, L, D, 19, 0xc4c4ca);
  v.box(0, 0, 19, L, 1, 22, (x) => ((x >> 3) % 2) ? 0xe8202a : 0xf5f1e6);
  v.box(10, 10, 19, 16, 16, 21, 0x9a9aa2); v.box(40, 12, 19, 48, 18, 21, 0x9a9aa2);
  return v;
});
def('ctower', { N: 48 }, () => {
  const v = new Vox(26, 26, 54);
  v.box(5, 5, 0, 21, 21, 38, (x, y, z) => { const e = x === 5 || x === 20 || y === 5 || y === 20; return e && z % 5 > 1 && z > 3 && (x + y) % 3 ? 0x3a5a78 : 0xe6e6ea; });
  v.box(1, 1, 38, 25, 25, 39, 0xc8c8ce);
  v.box(2, 2, 39, 24, 24, 47, (x, y, z) => { const e = x === 2 || x === 23 || y === 2 || y === 23; return e && z < 46 ? (z > 42 ? 0x6f9cc8 : 0x2f4f70) : 0xd8d8de; });
  v.box(1, 1, 47, 25, 25, 48, 0xe8202a); v.box(3, 3, 48, 23, 23, 49, 0xb4b4bc);
  v.box(12, 12, 49, 14, 14, 54, 0x4a4a52); v.set(12, 12, 53, 0xff3a3a, 2);
  return v;
});
def('screen', { N: 48 }, () => {
  const v = new Vox(36, 6, 28);
  for (const x of [5, 29]) v.box(x, 2, 0, x + 2, 4, 12, 0x4a4a52);
  v.box(0, 1, 10, 36, 5, 28, 0x1b1b20);
  v.box(1, 0, 11, 35, 1, 27, (x, y, z) => {
    if (z < 13) return ((x >> 1) % 2) ? 0xd9282e : 0xf2efe6;
    if (z < 15) return 0x5b5d66;
    if (z >= 15 && z < 19 && x > 9 && x < 27) { if (z === 15 && (x === 12 || x === 23)) return 0x141418; if (z === 18 && x > 15 && x < 20) return 0xf2efe6; return 0xd8262a; }
    if (z > 23 && x > 3 && x < 14) return (x + z) % 2 ? 0xffd23f : 0xf5f1e6;
    return z > 21 ? 0x2a6fd0 : 0x4a90e0;
  }, 2);
  return v;
});
def('camtower', { N: 24 }, () => {
  const v = new Vox(10, 10, 32);
  for (const [x, y] of [[1, 1], [8, 1], [1, 8], [8, 8]]) v.box(x, y, 0, x + 1, y + 1, 24, 0x6a6a72);
  for (let z = 3; z < 24; z += 6) { v.box(1, 1, z, 9, 2, z + 1, 0x8a8a92); v.box(1, 8, z, 9, 9, z + 1, 0x8a8a92); v.box(1, 1, z, 2, 9, z + 1, 0x8a8a92); v.box(8, 1, z, 9, 9, z + 1, 0x8a8a92); }
  v.box(0, 0, 24, 10, 10, 25, 0x5a5a62);
  v.box(3, 1, 25, 6, 4, 28, 0x1b1b20); v.set(4, 0, 26, 0x6fa8dc, 2);
  v.box(6, 5, 25, 8, 7, 29, 0xf08a1f); v.box(6, 5, 29, 8, 7, 30, 0xf0c8a0);
  v.cyl(5, 5, 30, 32, t => 4.5 - t * 3, 0xf2efe6);
  return v;
});
def('tent', { N: 24 }, () => {
  const v = new Vox(22, 22, 17);
  v.box(1, 1, 0, 21, 21, 7, (x, y, z) => z === 5 ? 0x2456c9 : 0xf5f5f2);
  for (let z = 7; z < 16; z++) { const k = Math.round((z - 7) * 1.15); v.box(k, k, z, 22 - k, 22 - k, z + 1, 0xf8f8f6); }
  v.box(10, 10, 16, 12, 12, 17, 0xd9372e);
  return v;
});
[0, 1, 2, 3].forEach(k => def('mh' + k, { N: 48 }, () => {
  const t = TEAMS[k * 2], v = new Vox(40, 12, 13);
  v.box(0, 0, 0, 40, 12, 1, 0x2a2a30);
  v.box(0, 0, 1, 40, 12, 12, (x, y, z) => z >= 8 && z <= 9 ? t.b : (z > 4 && z < 7 && (y === 0 || y === 11) && x % 6 > 1 ? 0x2f4f70 : t.a));
  v.box(0, 0, 12, 40, 12, 13, 0xd8d8de);
  return v;
}));
// parked road cars and buses (car park)
const ROADCOL = [0xd9372e, 0x2456c9, 0xf0f0ea, 0x2a2a30, 0x9aa0a8, 0xf2c230, 0x2f8a4a, 0x7a3fa0];
ROADCOL.forEach((col, k) => def('pcar' + k, { N: 32 }, () => {
  const v = new Vox(16, 8, 7);
  v.box(0, 0, 0, 16, 8, 1, 0x1b1b20);                                    // wheels and floor
  v.box(0, 0, 1, 16, 8, 4, (x, y, z) => (x === 0 || x === 15) && z === 2 && (y === 1 || y === 6) ? (x ? 0xff4a3a : 0xfff4c8) : col);
  v.box(4, 1, 4, 12, 7, 6, (x, y, z) => z === 4 && (x === 4 || x === 11) ? 0x22313f : (y === 1 || y === 6) && z === 4 ? 0x2f4f70 : col);
  v.box(5, 1, 6, 11, 7, 7, col);
  return v;
}));
[0xf2c230, 0xf0f0ea, 0x2456c9].forEach((col, k) => def('bus' + k, { N: 48 }, () => {
  const v = new Vox(40, 11, 14);
  v.box(0, 0, 0, 40, 11, 1, 0x1b1b20);
  v.box(0, 0, 1, 40, 11, 13, (x, y, z) => z >= 7 && z <= 10 && (y === 0 || y === 10) && x % 5 ? 0x2f4f70 : (x === 39 && z >= 6 && z <= 11 && y > 1 && y < 9) ? 0x22313f : z === 4 ? 0x3a3d46 : col);
  v.box(0, 0, 13, 40, 11, 14, 0xd8d8de); v.box(14, 3, 14, 26, 8, 14, 0xbcbcc2);
  return v;
}));
// start gantry and advertising footbridges, sized to the track they span
function gantryVox(S) {
  const v = new Vox(6, S, 31);
  for (const y of [0, S - 5]) { v.box(0, y, 0, 6, y + 5, 31, (x, yy, z) => (z >> 2) % 2 ? 0x3a3a42 : 0x2c2c33); }
  v.box(0, 0, 24, 6, S, 30, (x, y, z) => (z === 24 || z === 29) ? 0xe8202a : 0x1b1b20, 3);
  const c = S / 2; for (let k = 0; k < 5; k++) { const yc = Math.round(c - 24 + k * 10); v.box(5, yc, 25, 6, yc + 4, 29, 0x5a0d10, 2); }
  for (let y = 8; y < S - 8; y += 1) if ((y >> 2) % 2) v.set(0, y, 27, 0xf5f1e6, 3);
  return v;
}
function bridgeVox(S) {
  const v = new Vox(8, S, 31), ad = ADS[S % ADS.length];
  for (const y of [0, S - 6]) v.box(1, y, 0, 7, y + 6, 24, (x, yy, z) => (z >> 2) % 2 ? 0xb4b4bc : 0xc8c8ce);
  v.box(0, 0, 22, 8, S, 27, (x, y, z) => z === 22 ? 0x8a8a92 : (x === 0 || x === 7) ? (((y >> 3) % 2) ? ad[0] : ad[1]) : 0xd8d8de, 3);
  v.box(0, 0, 27, 1, S, 30, 0x5a5a62); v.box(7, 0, 27, 8, S, 30, 0x5a5a62);
  for (let y = 7; y < S - 7; y += 2) if (hashf(y, 1, S) < .55) v.box(3 + (y % 3), y, 27, 4 + (y % 3), y + 1, 30, (x, yy, z) => z === 29 ? 0xf0c8a0 : CROWD(x, yy, z));
  return v;
}
// invented sponsors (no real brands): name, background, letters
const BRANDS = [['SUPER F1', 0xe8202a, 0xf5f1e6], ['TURBOLA', 0x2456c9, 0xffd23f], ['PNEUMA', 0x1b1b20, 0xf2c230], ['VELOX', 0xf28a1f, 0x1b1b20], ['GOMMA', 0x1ba39c, 0xf5f1e6], ['VOLTA', 0x7a3fd0, 0xf5f1e6], ['BLU MARE', 0x1d4f9a, 0xf5f1e6], ['GRAN PREMIO', 0x1e6b45, 0xf5f1e6],
  // invented sponsors, each with a small pixel logo before the name (see LOGOS): none imitates a real brand
  ['KRONOX', 0x14213d, 0xe8d9a8, 'clock', 0xd9372e], ['SAETTA', 0xf2c230, 0x1b1b20, 'bolt'], ['NOBIL OIL', 0x1e6b45, 0xf6c62c, 'drop'],
  ['GRIPPA', 0x1b1b20, 0xf5f1e6, 'tyre', 0xf2c230], ['ALBATRO AIR', 0x2a8fd6, 0xf5f1e6, 'plane'], ['CAFFE LAMPO', 0x5a3424, 0xf0e2c8, 'cup']];
// 5-row pixel logos: 1 = text colour, 2 = accent colour (5th element of the brand)
const LOGOS = {
  clock: ['01110', '10201', '10221', '10001', '01110'], bolt: ['0011', '0110', '1111', '0110', '1100'],
  drop: ['00100', '01110', '11111', '11111', '01110'], tyre: ['01110', '12221', '12021', '12221', '01110'],
  plane: ['00100', '00100', '11111', '00100', '01110'], cup: ['10100', '01010', '11110', '11101', '11100'],
};
// width in pixels of one "logo + name" at scale sc
function brandW(br, sc) { const L = br[3] && LOGOS[br[3]]; return br[0].length * 4 * sc - sc + (L ? (L[0].length + 2) * sc : 0); }
const FONT3 = { A: '010101111101101', B: '110101110101110', E: '111100110100111', F: '111100110100100', G: '111100101101111', I: '111010010010111', L: '100100100100111', M: '111111101101101', N: '101111111101101', O: '111101101101111', P: '111101111100100', R: '110101110101101', S: '111100111001111', T: '111010010010010', U: '101101101101111', V: '101101101101010', X: '101101010101101', '1': '010110010010111', ' ': '000000000000000', C: '111100100100111', D: '110101101101110', H: '101101111101101', J: '001001001101111', K: '101101110101101', Q: '111101101111001', W: '101101111111101', Y: '101101010010010', Z: '111001010100111' };
// Sponsor panel as a flat picture with a pixel font. Vertical faces of stacked voxels are
// only 1 px per layer on screen, too thin for lettering, so panels over the track are drawn
// as billboards facing the camera (see drawBill).
function billImage(br, W, H, sc) {
  const c = makeCanvas(W, H), g = c.getContext('2d'); g.fillStyle = css(br[1]); g.fillRect(0, 0, W, H);
  const tw = brandW(br, sc), gap = 14 * sc, logo = br[3] && LOGOS[br[3]], n = Math.max(1, Math.floor((W + gap) / (tw + gap)));
  let x0 = Math.round((W - (n * tw + (n - 1) * gap)) / 2); const y0 = Math.round((H - 5 * sc) / 2);
  g.fillStyle = css(br[2]);
  for (let k = 0; k < n; k++) { let x = x0 + k * (tw + gap);
    if (logo) { for (let r = 0; r < 5; r++) for (let q = 0; q < logo[r].length; q++) { const v = logo[r][q]; if (v === '0') continue; g.fillStyle = css(v === '2' && br[4] != null ? br[4] : br[2]); g.fillRect(x + q * sc, y0 + r * sc, sc, sc); } g.fillStyle = css(br[2]); x += (logo[0].length + 2) * sc; }
    for (const ch of br[0]) { const gl = FONT3[ch] || FONT3[' ']; for (let r = 0; r < 5; r++) for (let q = 0; q < 3; q++) if (gl[r * 3 + q] === '1') g.fillRect(x + q * sc, y0 + r * sc, sc, sc); x += 4 * sc; } }
  return c;
}
// red start lights on the gantry over the grid (the lamps of gantryVox)
function drawLamps(ctx, s, proj, n) {
  const S = s.lights.S, nx = -Math.sin(s.ang), ny = Math.cos(s.ang);
  ctx.globalCompositeOperation = 'lighter';
  for (let k = 0; k < n; k++) {
    const off = Math.round(S / 2 - 24 + k * 10) + 2 - S / 2, p = proj(s.x + nx * off, s.y + ny * off), x = Math.round(p[0]), y = Math.round(p[1] - 27);
    const gr = ctx.createRadialGradient(x, y, 1, x, y, 14); gr.addColorStop(0, 'rgba(255,60,50,.9)'); gr.addColorStop(1, 'rgba(255,0,0,0)');
    ctx.fillStyle = gr; ctx.fillRect(x - 14, y - 14, 28, 28);
  }
  ctx.globalCompositeOperation = 'source-over';
  for (let k = 0; k < n; k++) {
    const off = Math.round(S / 2 - 24 + k * 10) + 2 - S / 2, p = proj(s.x + nx * off, s.y + ny * off), x = Math.round(p[0]), y = Math.round(p[1] - 27);
    ctx.fillStyle = '#ff3a30'; ctx.fillRect(x - 2, y - 2, 4, 4); ctx.fillStyle = '#ffe0d8'; ctx.fillRect(x - 1, y - 1, 2, 2);
  }
}
function drawBill(ctx, s, proj) {
  const b = s.bill, nx = -Math.sin(s.ang), ny = Math.cos(s.ang), h = b.w / 2;
  let p1 = proj(s.x - nx * h, s.y - ny * h), p2 = proj(s.x + nx * h, s.y + ny * h);
  if (p2[0] < p1[0]) { const t = p1; p1 = p2; p2 = t; }
  const W = b.img.width;
  ctx.setTransform((p2[0] - p1[0]) / W, (p2[1] - p1[1]) / W, 0, 1, Math.round(p1[0]), Math.round(p1[1] - b.z));
  ctx.drawImage(b.img, 0, 0); ctx.setTransform(1, 0, 0, 1, 0, 0);
}
function bannerVox(S, k) {
  const v = new Vox(4, S, 32), br = BRANDS[k % BRANDS.length];
  for (const y of [0, S - 3]) v.box(1, y, 0, 3, y + 3, 32, 0x6a6a72);
  v.box(0, 0, 29, 4, S, 31, (x, y, z) => (y + z) % 3 ? 0x8a8a92 : 0x5a5a62);
  v.box(1, 3, 18, 3, S - 3, 29, br[1], 3);
  return v;
}
function spanModel(kind, S, k) { const n = kind + S + (k != null ? '_' + k : ''); if (!MODEL_DEFS[n]) def(n, { N: 96 }, () => kind === 'gantry' ? gantryVox(S) : kind === 'banner' ? bannerVox(S, k) : bridgeVox(S)); return n; }
