'use strict';
// ================= tracks =================
const SP = 8;
const THEMES = {
  valle: { ground: [0x4a8a3a, 0x52943f, 0x437f35, 0x5a9a44], run: [0x5aa046, 0x65ab4c], gravel: [0xd9c79a, 0xcbb88a, 0xe6d6aa], asph: [0x4b4d56, 0x46484f, 0x51535c], line: 0xf2f2ec, runoff: 64, offGrip: .55, offDrag: 1.1, barrier: 'armco', corner: 'tyrewall', props: [['pine0', 3], ['pine1', 2], ['oak0', 3], ['oak1', 2], ['cypress0', 2], ['cypress1', 1], ['bush', 4], ['flowerbush', 2]], dust: 0x6b8a3a, night: false, clear: '#3f7a34' },
  riva: { ground: [0xa8a49a, 0xb2aea4, 0x9e9a90, 0xb8b4aa], run: [0x86857f, 0x8e8d87], gravel: null, asph: [0x45474f, 0x40424a, 0x4a4c54], line: 0xf2f2ec, runoff: 26, offGrip: .85, offDrag: .4, barrier: 'cwall', corner: 'tyrewall', props: [['palm0', 3], ['palm1', 2], ['streetlamp', 4], ['umbrella', 3], ['oak0', 2], ['cypress0', 3], ['cypress1', 2], ['flowerbush', 3], ['tent', 1]], dust: 0x8a8a8a, night: false, clear: '#a8a49a', street: true },
  dune: { ground: [0xd9b47a, 0xe0bc84, 0xcfa86e, 0xe6c690], run: [0xc9a06a, 0xc29864], gravel: [0xe8d0a0, 0xdcc290, 0xf0dcb0], asph: [0x55545a, 0x4f4e54, 0x5a595f], line: 0xf2f2ec, runoff: 72, offGrip: .5, offDrag: 1.3, barrier: 'armco', corner: 'tyrewall', props: [['palm0', 3], ['palm1', 3], ['palm2', 2], ['sandrock0', 3], ['sandrock1', 2], ['sandrock2', 1], ['dunegrass', 5], ['cactus', 2]], dust: 0xd9b47a, night: false, clear: '#d9b47a' },
  neon: { ground: [0x1c2a24, 0x20302a, 0x18241f, 0x243630], run: [0x2a2e36, 0x30343c], gravel: null, asph: [0x2e3038, 0x2a2c34, 0x33353d], line: 0xd8dce6, runoff: 40, offGrip: .8, offDrag: .5, barrier: 'cwall', corner: 'tyrewall', props: [['ntree', 5], ['lighttower', 2], ['streetlamp', 4], ['tent', 1], ['bush', 2]], dust: 0x555a66, night: true, clear: '#1c2a24', street: true },
};
// Proportions: the car is 34 px long (~5.6 m), so 1 m ~ 6 px. Track widths follow real
// circuits (12-15 m on permanent tracks, 10-12 m on street tracks). Corner radii are the
// real ones compressed a little so the arcade physics still gives braking points.
const TRACKS = [
  // The season, in the order of the 2026 calendar. Every circuit follows the real centre line
  // (pts, see circuits.js); a hand-drawn layout (path, see turtle) is still possible.
  { id: 'mel', name: 'Albert Park', theme: 'valle', tw: 82, country: 'au', pts: 'mel' },
  { id: 'sha', name: 'Shanghai', theme: 'valle', tw: 88, country: 'cn', pts: 'sha' },
  { id: 'suz', name: 'Suzuka', theme: 'valle', tw: 84, country: 'jp', pts: 'suz' },
  { id: 'dune', name: 'Sakhir', theme: 'dune', country: 'bh', tw: 90, pts: 'dune' },
  { id: 'jed', name: 'Jeddah Corniche', theme: 'neon', tw: 76, country: 'sa', pts: 'jed', sea: 1 },
  { id: 'mia', name: 'Miami Gardens', theme: 'riva', tw: 80, country: 'us', pts: 'mia', sea: 1 },
  { id: 'mtl', name: 'Île Notre-Dame', theme: 'valle', tw: 80, country: 'ca', pts: 'mtl' },
  { id: 'riva', name: 'Monte Carlo', theme: 'riva', country: 'mc', sea: 1, tw: 70, pts: 'riva' },
  { id: 'bcn', name: 'Montmeló', theme: 'valle', tw: 88, country: 'es', pts: 'bcn' },
  { id: 'rbr', name: 'Spielberg', theme: 'valle', tw: 88, country: 'at', pts: 'rbr' },
  { id: 'sil', name: 'Silverstone', theme: 'valle', tw: 88, country: 'gb', pts: 'sil' },
  { id: 'spa', name: 'Spa-Francorchamps', theme: 'valle', tw: 86, country: 'be', pts: 'spa' },
  { id: 'hun', name: 'Mogyoród', theme: 'valle', tw: 84, country: 'hu', pts: 'hun' },
  { id: 'zan', name: 'Zandvoort', theme: 'valle', tw: 80, country: 'nl', pts: 'zan', sea: 1 },
  { id: 'valle', name: 'Monza', theme: 'valle', country: 'it', tw: 88, pts: 'valle' },
  { id: 'mad', name: 'Madrid', theme: 'riva', tw: 80, country: 'es', pts: 'mad' },
  { id: 'bak', name: 'Baku City', theme: 'riva', tw: 72, country: 'az', pts: 'bak', sea: 1 },
  { id: 'neon', name: 'Marina Bay', theme: 'neon', country: 'sg', sea: 1, tw: 76, pts: 'neon' },
  { id: 'cota', name: 'Austin', theme: 'valle', tw: 88, country: 'us', pts: 'cota' },
  { id: 'mex', name: 'Ciudad de México', theme: 'valle', tw: 86, country: 'mx', pts: 'mex' },
  { id: 'int', name: 'Interlagos', theme: 'valle', tw: 84, country: 'br', pts: 'int' },
  { id: 'lvs', name: 'Las Vegas Strip', theme: 'neon', tw: 80, country: 'us', pts: 'lvs' },
  { id: 'qat', name: 'Lusail', theme: 'neon', tw: 88, country: 'qa', pts: 'qat' },
  { id: 'yas', name: 'Yas Island', theme: 'dune', tw: 86, country: 'ae', pts: 'yas', sea: 1 },
];
// championships: the full 2026 calendar, or the four original circuits
const CALENDAR = TRACKS.map(t => t.id), CHAMP_SHORT = ['valle', 'riva', 'dune', 'neon'];
function champCal() { const ids = (S.champ && S.champ.cal) || CHAMP_SHORT; return ids.map(id => TRACKS.find(t => t.id === id)).filter(Boolean); }
function newChampData() { return { round: 0, pts: TEAMS.map(() => 0), res: [], cal: (S.champLen ? CALENDAR : CHAMP_SHORT).slice() }; }
// place and blurb are resolved at read time from the language files
for (const t of TRACKS) for (const p of ['place', 'blurb']) Object.defineProperty(t, p, { get() { return loc('tracks.' + this.id + '.' + p); }, enumerable: true });

// A circuit is described like a driver would: straights (px) and corners [degrees, radius px]
// (positive = right). Exactly two straights are 'A': their lengths are solved so the lap closes.
function turtle(T) {
  if (T.pts) {   // a real circuit: the centre line is given, from the start/finish line
    const f = CIRCUIT_PTS[T.pts]; let dense = []; for (let k = 0; k < f.length; k += 2) dense.push([f[k], f[k + 1]]);
    // the points are stored as whole pixels: smoothing takes away the rounding jitter, which would
    // otherwise make straights look slightly bent (and, among other things, leave no room for the pits)
    for (let pass = 0; pass < 4; pass++) { const n = dense.length; dense = dense.map((p, k) => { const a = dense[(k + n - 1) % n], b = dense[(k + 1) % n]; return [(a[0] + 2 * p[0] + b[0]) / 4, (a[1] + 2 * p[1] + b[1]) / 4]; }); }
    return { dense, sx: dense[0][0], sy: dense[0][1] };
  }
  const P = T.path, h0 = (T.h0 || 0) * Math.PI / 180, ss = T.ss || 1, rmin = (T.tw || 84) / 2 + 22;
  const run = (autoL) => {
    let x = 0, y = 0, h = h0, ai = 0; const pts = [], autoH = [];
    for (const s of P) {
      if (Array.isArray(s)) {
        const da = s[0] * Math.PI / 180, r = Math.max(rmin, s[1]), dir = Math.sign(da);
        const cx = x + Math.cos(h + dir * Math.PI / 2) * r, cy = y + Math.sin(h + dir * Math.PI / 2) * r;
        const a0 = Math.atan2(y - cy, x - cx), m = Math.max(2, Math.ceil(Math.abs(da) * r / 2));
        for (let k = 0; k < m; k++) { const a = a0 + da * k / m; pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); }
        x = cx + Math.cos(a0 + da) * r; y = cy + Math.sin(a0 + da) * r; h += da;
      } else {
        let L = s * ss; if (s === 'A') { autoH.push(h); L = autoL ? autoL[ai++] : 0; }
        const m = Math.max(1, Math.ceil(L / 2));
        if (L > 0) for (let k = 0; k < m; k++) pts.push([x + Math.cos(h) * L * k / m, y + Math.sin(h) * L * k / m]);
        x += Math.cos(h) * L; y += Math.sin(h) * L;
      }
    }
    return { x, y, h, pts, autoH };
  };
  const r0 = run(null), ua = [Math.cos(r0.autoH[0]), Math.sin(r0.autoH[0])], ub = [Math.cos(r0.autoH[1]), Math.sin(r0.autoH[1])];
  const det = ua[0] * ub[1] - ua[1] * ub[0], ex = -r0.x, ey = -r0.y;
  const La = (ex * ub[1] - ey * ub[0]) / det, Lb = (ua[0] * ey - ua[1] * ex) / det;
  T.auto = [La, Lb]; T.turn = (r0.h - h0) * 180 / Math.PI;
  const r1 = run([La, Lb]);
  const L0 = P[0] === 'A' ? La : P[0] * ss;
  return { dense: r1.pts, sx: Math.cos(h0) * L0 * .55, sy: Math.sin(h0) * L0 * .55 };
}
function buildGeometry(T) {
  const TW = T.tw || 84;
  const tt = turtle(T), dense = tt.dense;
  // resample uniformly
  let tot = 0; const segL = [];
  for (let i = 0; i < dense.length; i++) { const a = dense[i], b = dense[(i + 1) % dense.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); segL.push(l); tot += l; }
  const N = Math.round(tot / SP), step = tot / N, X = new Float32Array(N), Y = new Float32Array(N);
  let si = 0, acc = 0;
  for (let k = 0; k < N; k++) {
    const target = k * step;
    while (acc + segL[si] < target && si < dense.length - 1) { acc += segL[si]; si++; }
    const f = segL[si] ? (target - acc) / segL[si] : 0, a = dense[si], b = dense[(si + 1) % dense.length];
    X[k] = lerp(a[0], b[0], f); Y[k] = lerp(a[1], b[1], f);
  }
  // start line near 60% of first straight
  const sx = tt.sx, sy = tt.sy;
  let si0 = 0, bd = 1e18; for (let k = 0; k < N; k++) { const d = (X[k] - sx) ** 2 + (Y[k] - sy) ** 2; if (d < bd) { bd = d; si0 = k; } }
  const x = new Float32Array(N), y = new Float32Array(N);
  for (let k = 0; k < N; k++) { x[k] = X[(k + si0) % N]; y[k] = Y[(k + si0) % N]; }
  const tr = { def: T, theme: THEMES[T.theme], n: N, x, y, len: N * step, sp: step, tw: TW };
  tr.a = new Float32Array(N); tr.tx = new Float32Array(N); tr.ty = new Float32Array(N); tr.nx = new Float32Array(N); tr.ny = new Float32Array(N); tr.k = new Float32Array(N); tr.ks = new Float32Array(N);
  for (let i = 0; i < N; i++) { const a = (i - 1 + N) % N, b = (i + 1) % N, ang = Math.atan2(y[b] - y[a], x[b] - x[a]); tr.a[i] = ang; tr.tx[i] = Math.cos(ang); tr.ty[i] = Math.sin(ang); tr.nx[i] = -tr.ty[i]; tr.ny[i] = tr.tx[i]; }
  for (let i = 0; i < N; i++) tr.k[i] = angDiff(tr.a[(i + 1) % N], tr.a[(i - 1 + N) % N]) / (2 * step);
  for (let i = 0; i < N; i++) { let sm = 0; for (let j = -6; j <= 6; j++) sm += tr.k[(i + j + N) % N]; tr.ks[i] = sm / 13; }
  // walls per side, shrunk where another part of the track is near
  const R = tr.theme.runoff, half = TW / 2, cell = 64, grid = new Map();
  for (let i = 0; i < N; i++) { const key = Math.floor(x[i] / cell) * 65536 + Math.floor(y[i] / cell); if (!grid.has(key)) grid.set(key, []); grid.get(key).push(i); }
  tr.grid = grid; tr.cell = cell;
  const wp = new Float32Array(N), wn = new Float32Array(N); let minGap = 1e9;
  for (let i = 0; i < N; i++) {
    let dp = 1e9, dn = 1e9; const cx = Math.floor(x[i] / cell), cyy = Math.floor(y[i] / cell), rr = Math.ceil((half + R) * 2 / cell) + 1;
    for (let gx = cx - rr; gx <= cx + rr; gx++) for (let gy = cyy - rr; gy <= cyy + rr; gy++) {
      const L = grid.get(gx * 65536 + gy); if (!L) continue;
      for (const j of L) {
        let di = Math.abs(i - j); di = Math.min(di, N - di); const arc = di * step;
        const dx = x[j] - x[i], dy = y[j] - y[i], d = Math.hypot(dx, dy);
        if (arc < d * 1.3 + 28) continue;
        if (d < minGap) minGap = d;
        const side = dx * tr.nx[i] + dy * tr.ny[i];
        if (side > 0) dp = Math.min(dp, d); else dn = Math.min(dn, d);
      }
    }
    wp[i] = clamp(dp / 2 - 2, half + 12, half + R); wn[i] = clamp(dn / 2 - 2, half + 12, half + R);
  }
  const smoothW = w => { const m = new Float32Array(N), o = new Float32Array(N); for (let i = 0; i < N; i++) { let v = 1e9; for (let j = -4; j <= 4; j++) v = Math.min(v, w[(i + j + N) % N]); m[i] = v; } for (let i = 0; i < N; i++) { let s2 = 0; for (let j = -4; j <= 4; j++) s2 += m[(i + j + N) % N]; o[i] = s2 / 9; } return o; };
  tr.wp = smoothW(wp); tr.wn = smoothW(wn); tr.minGap = minGap;
  // kerbs & gravel
  tr.kp = new Uint8Array(N); tr.kn = new Uint8Array(N); tr.gp = new Uint8Array(N); tr.gn = new Uint8Array(N);
  for (let i = 0; i < N; i++) {
    const k = tr.ks[i];
    if (Math.abs(k) > .0042) { if (k > 0) { tr.kp[i] = 1; if (Math.abs(k) > .007) tr.kn[i] = 1; } else { tr.kn[i] = 1; if (Math.abs(k) > .007) tr.kp[i] = 1; } }
    if (tr.theme.gravel && Math.abs(k) > .0055) for (let j = -2; j <= 12; j++) { const q = (i + j + N) % N; if (k > 0) tr.gn[q] = 1; else tr.gp[q] = 1; }
  }
  for (const k of [tr.kp, tr.kn]) for (let i = 0; i < 8; i++) { k[i] = 0; k[N - 1 - i] = 0; }
  buildRacingLine(tr);
  buildProfile(tr);
  return tr;
}
function buildRacingLine(tr) {
  const N = tr.n, off = new Float32Array(N), lim = tr.tw / 2 - 9, px = new Float32Array(N), py = new Float32Array(N);
  for (let it = 0; it < 700; it++) {
    for (let i = 0; i < N; i++) { px[i] = tr.x[i] + tr.nx[i] * off[i]; py[i] = tr.y[i] + tr.ny[i] * off[i]; }
    const k = it < 350 ? 3 : 1;
    for (let i = 0; i < N; i++) {
      const a = (i - k + N) % N, b = (i + k) % N, mx = (px[a] + px[b]) / 2, my = (py[a] + py[b]) / 2;
      off[i] = clamp(off[i] + ((mx - px[i]) * tr.nx[i] + (my - py[i]) * tr.ny[i]) * .5, -lim, lim);
    }
  }
  tr.line = off;
  tr.lx = new Float32Array(N); tr.ly = new Float32Array(N);
  for (let i = 0; i < N; i++) { tr.lx[i] = tr.x[i] + tr.nx[i] * off[i]; tr.ly[i] = tr.y[i] + tr.ny[i] * off[i]; }
}
// physics constants shared by player, AI and the speed profile
const VTOP = 330, ACC = 270, BRAKE = 520, GLAT = 255, GDOWN = .0042, KMH = 1.0, MPX = .28;
function latGrip(v, grip) { return grip * (GLAT + GDOWN * v * v); }
function buildProfile(tr) {
  const N = tr.n, R = new Float32Array(N), v = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const a = (i - 4 + N) % N, b = (i + 4) % N;
    const ax = tr.lx[a], ay = tr.ly[a], bx = tr.lx[i], by = tr.ly[i], cx = tr.lx[b], cy = tr.ly[b];
    const A = Math.hypot(bx - cx, by - cy), B = Math.hypot(ax - cx, ay - cy), C = Math.hypot(ax - bx, ay - by);
    const cr = Math.abs((bx - ax) * (cy - ay) - (by - ay) * (cx - ax));
    R[i] = cr < 1e-3 ? 1e6 : A * B * C / (2 * cr);
  }
  const k = .93;
  for (let i = 0; i < N; i++) {
    let r = 1e9; for (let j = -2; j <= 2; j++) r = Math.min(r, R[(i + j + N) % N]);
    const den = 1 - GDOWN * r * k;
    v[i] = den <= .05 ? VTOP * 1.05 : Math.min(VTOP * 1.05, Math.sqrt(GLAT * r * k / den));
  }
  for (let pass = 0; pass < 3; pass++) for (let i = N - 1; i >= 0; i--) { const nx = v[(i + 1) % N]; v[i] = Math.min(v[i], Math.sqrt(nx * nx + 2 * BRAKE * .8 * tr.sp)); }
  tr.prof = v;
  // corners for the HUD and braking boards
  const corners = [];
  for (let i = 0; i < N; i++) {
    const p = v[(i - 1 + N) % N], q = v[(i + 1) % N];
    if (v[i] < VTOP * .86 && v[i] <= p && v[i] < q) {
      const last = corners[corners.length - 1];
      if (last && i - last.i < 25) { if (v[i] < last.v) { last.i = i; last.v = v[i]; } continue; }
      corners.push({ i, v: v[i] });
    }
  }
  for (const c of corners) { let s = 0; for (let j = -10; j <= 10; j++) s += tr.ks[(c.i + j + N) % N]; c.dir = s > 0 ? 1 : -1; }
  tr.corners = corners;
}
function nearestIdx(tr, x, y, rad) {
  const cell = tr.cell, cx = Math.floor(x / cell), cy = Math.floor(y / cell), r = Math.ceil(rad / cell);
  let best = -1, bd = rad * rad;
  for (let gx = cx - r; gx <= cx + r; gx++) for (let gy = cy - r; gy <= cy + r; gy++) { const L = tr.grid.get(gx * 65536 + gy); if (!L) continue; for (const j of L) { const d = (tr.x[j] - x) ** 2 + (tr.y[j] - y) ** 2; if (d < bd) { bd = d; best = j; } } }
  return best;
}
function wallAt(tr, i, side) { return side > 0 ? tr.wp[i] : tr.wn[i]; }

// ---------- painting the ground ----------
function noiseTile(cols, size, seed) {
  const c = makeCanvas(size, size), x = c.getContext('2d'), img = x.createImageData(size, size), d = img.data;
  for (let yy = 0; yy < size; yy++) for (let xx = 0; xx < size; xx++) {
    const h = hashf(xx >> 1, yy >> 1, seed), col = cols[Math.min(cols.length - 1, Math.floor(h * h * cols.length * 1.4) % cols.length)];
    const p = (yy * size + xx) * 4; d[p] = (col >> 16) & 255; d[p + 1] = (col >> 8) & 255; d[p + 2] = col & 255; d[p + 3] = 255;
  }
  x.putImageData(img, 0, 0); return c;
}
// Ground with soft, seamless mottling (replaces the old random blotches so it can tile).
function groundTile(cols, size, seed) {
  const c = makeCanvas(size, size), x = c.getContext('2d'), img = x.createImageData(size, size), d = img.data;
  const w = [[1, 2, .9], [3, 1, 2.1], [2, 3, 4.2], [5, 4, 1.3]];
  for (let yy = 0; yy < size; yy++) for (let xx = 0; xx < size; xx++) {
    const h = hashf(xx >> 1, yy >> 1, seed);
    let col = cols[Math.min(cols.length - 1, Math.floor(h * h * cols.length * 1.4) % cols.length)];
    let m = 0; for (const q of w) m += Math.sin(TAU * (q[0] * xx + q[1] * yy) / size + q[2]);
    col = shadeCol(col, 1 + m * .018);
    const p = (yy * size + xx) * 4; d[p] = (col >> 16) & 255; d[p + 1] = (col >> 8) & 255; d[p + 2] = col & 255; d[p + 3] = 255;
  }
  x.putImageData(img, 0, 0); return c;
}
// The ground is painted into 256 px tiles, only where there is something to paint (track,
// run-off, slabs). Everything else is the plain ground pattern drawn live. This keeps memory
// bounded on long circuits.
const TS = 256, tkey = (tx, ty) => (tx + 4096) * 8192 + (ty + 4096);
function paintTrack(tr) {
  const N = tr.n, th = tr.theme, half = tr.tw / 2;
  const groundC = groundTile(th.ground, 512, 3), asphC = noiseTile(th.asph, 128, 7), gravC = th.gravel ? noiseTile(th.gravel, 64, 5) : null;
  tr.groundC = groundC; tr.gpat = null;
  const tiles = new Map();
  const tileAt = (tx, ty) => { const k = tkey(tx, ty); let t = tiles.get(k); if (!t) { t = { x: tx * TS, y: ty * TS, idx: [], slabs: [] }; tiles.set(k, t); } return t; };
  for (let i = 0; i < N; i++) {
    const reach = Math.max(tr.wp[i], tr.wn[i]) + (th.night ? 80 : 20) + (pitQ(tr, i) >= 0 ? LANE + 10 : 0);
    for (let tx = Math.floor((tr.x[i] - reach) / TS); tx <= Math.floor((tr.x[i] + reach) / TS); tx++)
      for (let ty = Math.floor((tr.y[i] - reach) / TS); ty <= Math.floor((tr.y[i] + reach) / TS); ty++) tileAt(tx, ty).idx.push(i);
  }
  for (const s of tr.decals || []) {
    const r = Math.hypot(s.w, s.h) / 2 + 2;
    for (let tx = Math.floor((s.x - r) / TS); tx <= Math.floor((s.x + r) / TS); tx++)
      for (let ty = Math.floor((s.y - r) / TS); ty <= Math.floor((s.y + r) / TS); ty++) { const t = tileAt(tx, ty); (t.decals || (t.decals = [])).push(s); }
  }
  for (const s of tr.ponds || []) {
    const r = s.R + 6;
    for (let tx = Math.floor((s.x - r) / TS); tx <= Math.floor((s.x + r) / TS); tx++)
      for (let ty = Math.floor((s.y - r) / TS); ty <= Math.floor((s.y + r) / TS); ty++) { const t = tileAt(tx, ty); (t.ponds || (t.ponds = [])).push(s); }
  }
  for (const s of tr.slabs || []) {
    const r = Math.hypot(s.L, s.D) / 2 + 2;
    for (let tx = Math.floor((s.x - r) / TS); tx <= Math.floor((s.x + r) / TS); tx++)
      for (let ty = Math.floor((s.y - r) / TS); ty <= Math.floor((s.y + r) / TS); ty++) tileAt(tx, ty).slabs.push(s);
  }
  const P = (i, off) => [tr.x[i] + tr.nx[i] * off, tr.y[i] + tr.ny[i] * off];
  const grid = []; for (let k = 0; k < TEAMS.length; k++) grid.push(gridPos(tr, k));
  for (const t of tiles.values()) {
    const cv = makeCanvas(TS + 2, TS + 2), g = cv.getContext('2d');
    g.translate(1 - t.x, 1 - t.y);
    g.fillStyle = g.createPattern(groundC, 'repeat'); g.fillRect(t.x - 1, t.y - 1, TS + 2, TS + 2);
    for (const s of t.slabs) {
      g.save(); g.translate(s.x, s.y); g.rotate(s.ang); g.fillStyle = s.fill; g.fillRect(-s.L / 2, -s.D / 2, s.L, s.D);
      if (s.line) { g.fillStyle = s.line; for (let u = -s.L / 2 + 4; u < s.L / 2 - 8; u += 16) g.fillRect(u, -s.D / 2 + s.lineY, 8, 2); }
      if (s.stalls) {   // car park: two rows of bays with white lines, the aisle in the middle
        g.fillStyle = 'rgba(240,240,232,.8)';
        for (let u = -s.L / 2 + 4; u <= s.L / 2 - 4 + .1; u += s.stalls) { g.fillRect(u, -s.D / 2 + 3, 1, s.bay); g.fillRect(u, s.D / 2 - 3 - s.bay, 1, s.bay); }
        g.fillRect(-s.L / 2 + 4, -s.D / 2 + 3 + s.bay, s.L - 8, 1); g.fillRect(-s.L / 2 + 4, s.D / 2 - 4 - s.bay, s.L - 8, 1);
      }
      g.restore();
    }
    for (const s of t.ponds || []) {   // ponds: shore, water, a darker middle and a few glints
      g.save(); g.translate(s.x, s.y); g.rotate(s.ang);
      const E = (rx, ry, col) => { g.fillStyle = col; g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, TAU); g.fill(); };
      for (let k = 0; k < s.lobes.length; k++) { const l = s.lobes[k]; g.save(); g.translate(l[0], l[1]); E(l[2] + 4, l[3] + 4, s.shore); g.restore(); }
      for (let k = 0; k < s.lobes.length; k++) { const l = s.lobes[k]; g.save(); g.translate(l[0], l[1]); E(l[2], l[3], s.water); g.restore(); }
      const l0 = s.lobes[0]; g.save(); g.translate(l0[0], l0[1]); E(l0[2] * .55, l0[3] * .5, s.deep); g.restore();
      g.fillStyle = 'rgba(255,255,255,.35)'; for (const q of s.glint) g.fillRect(Math.round(q[0]), Math.round(q[1]), q[2], 1);
      g.restore();
    }
    const idx = t.idx, band = (i, a0, a1, b0, b1, fill) => { const j = (i + 1) % N, p = P(i, a0), q = P(i, a1), r = P(j, b1), s = P(j, b0); g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); g.lineTo(r[0], r[1]); g.lineTo(s[0], s[1]); g.closePath(); g.fillStyle = fill; g.fill(); g.strokeStyle = fill; g.lineWidth = 1; g.stroke(); };
    // consecutive index runs, joined across the start line
    const runs = [];
    for (const i of idx) { const r = runs[runs.length - 1]; if (r && r[1] === i - 1) r[1] = i; else runs.push([i, i]); }
    if (runs.length > 1 && runs[0][0] === 0 && runs[runs.length - 1][1] === N - 1) { const last = runs.pop(); runs[0][0] = last[0] - N; }
    const path = (fn) => { g.beginPath(); for (const r of runs) { for (let k = r[0] - 1; k <= r[1] + 1; k++) { const i = ((k % N) + N) % N, p = fn(i); if (k === r[0] - 1) g.moveTo(p[0], p[1]); else g.lineTo(p[0], p[1]); } } };
    for (const i of idx) { const j = (i + 1) % N, col = css(th.run[Math.floor(i / 5) % 2]); band(i, half, tr.wp[i], half, tr.wp[j], col); band(i, -half, -tr.wn[i], -half, -tr.wn[j], col); }
    if (gravC) {
      const gp = g.createPattern(gravC, 'repeat');
      for (const i of idx) { const j = (i + 1) % N; if (tr.gp[i] && tr.gp[j] && tr.wp[i] > half + 26) band(i, half + 14, tr.wp[i] - 4, half + 14, tr.wp[j] - 4, gp); if (tr.gn[i] && tr.gn[j] && tr.wn[i] > half + 26) band(i, -half - 14, -tr.wn[i] + 4, -half - 14, -tr.wn[j] + 4, gp); }
    }
    if (tr.pit) { // pit lane: asphalt, lane line, entry/exit lines, box markings
      const p = tr.pit, s = p.s, pl = g.createPattern(asphC, 'repeat');
      for (const i of idx) { const q = pitQ(tr, i); if (q < 0 || q >= p.L) continue; const j = (i + 1) % N, Wi = wallAt(tr, i, s), Wj = wallAt(tr, j, s);
        band(i, s * (half - 2), s * (Wi + LANE * pitTaper(p, q)), s * (half - 2), s * (Wj + LANE * pitTaper(p, q + 1)), pl); }   // from the track edge: the way in and out is all tarmac
      g.fillStyle = 'rgba(0,0,0,.18)';
      for (const i of idx) { const q = pitQ(tr, i); if (q < 0 || q >= p.L) continue; const j = (i + 1) % N, Wi = wallAt(tr, i, s), Wj = wallAt(tr, j, s); band(i, s * (Wi + FAST - 6), s * (Wi + FAST + 6), s * (Wj + FAST - 6), s * (Wj + FAST + 6), 'rgba(0,0,0,.16)'); }
      for (const i of idx) { const q = pitQ(tr, i); if (q < p.TE || q > p.L - p.TX || (i >> 1) % 2) continue; const j = (i + 1) % N, d = wallAt(tr, i, s) + (FAST + BOXL) / 2 + 2, dj = wallAt(tr, j, s) + (FAST + BOXL) / 2 + 2; band(i, s * d, s * (d + 2), s * dj, s * (dj + 2), '#e8e8e0'); }
      // ways in and out: the white line that splits off the track edge, and between it and the
      // track the "gore" painted with white stripes, so the lane is easy to see from far away
      const tap = q => q >= 0 && (q < p.TE + 2 || (q > p.L - p.TX - 2 && q < p.L));
      const lineAt = (i, q) => half + pitTaper(p, q) * (wallAt(tr, i, s) - half + 8);
      for (const i of idx) { const q = pitQ(tr, i); if (!tap(q)) continue; const j = (i + 1) % N, a = lineAt(i, q), b = lineAt(j, q + 1);
        if (b - half > 4 && (i >> 1) % 2 === 0) band(i, s * (half + 1), s * (a - 2), s * (half + 1), s * (b - 2), 'rgba(245,245,240,.82)');   // stripes
        band(i, s * (a - 1.5), s * (a + 1.5), s * (b - 1.5), s * (b + 1.5), '#f5f5f0'); }                                                     // the line
      // arrows on the lane at the start of the way in and of the way out
      for (const q of [Math.round(p.TE * .65), Math.round(p.L - p.TX * .35)]) {
        const i = (p.i0 + q) % N; if (idx.indexOf(i) < 0) continue;
        const a = lineAt(i, q), o = (a + wallAt(tr, i, s) + LANE * pitTaper(p, q)) / 2, x = tr.x[i] + tr.nx[i] * s * o, y = tr.y[i] + tr.ny[i] * s * o;
        g.save(); g.translate(x, y); g.rotate(tr.a[i]); g.fillStyle = '#f5f5f0';
        for (const dx of [-10, 4]) { g.beginPath(); g.moveTo(dx + 9, 0); g.lineTo(dx, -6); g.lineTo(dx, -3); g.lineTo(dx + 5, 0); g.lineTo(dx, 3); g.lineTo(dx, 6); g.closePath(); g.fill(); }
        g.restore();
      }
      p.slots.forEach((sq, k) => { const i = (p.i0 + Math.round(sq)) % N; if (idx.indexOf(i) < 0) return; const d = wallAt(tr, i, s) + BOXL, x = tr.x[i] + tr.nx[i] * s * d, y = tr.y[i] + tr.ny[i] * s * d;
        g.save(); g.translate(x, y); g.rotate(tr.a[i]); g.strokeStyle = css(TEAMS[k].a === 0x1b1b20 ? TEAMS[k].b : TEAMS[k].a); g.lineWidth = 2; g.strokeRect(-13, -8, 26, 16); g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(9, -6, 2, 12); g.restore(); });
    }
    for (const d of t.decals || []) {
      g.save(); g.translate(d.x, d.y); g.rotate(d.ang); g.globalAlpha = th.night ? .7 : .88;
      const w = Math.round(d.w);
      if (d.flag) { drawFlag(g, d.flag, -w / 2, -d.h / 2, w, d.h); g.restore(); continue; }
      if (d.name) {   // the country's name in white pixel letters with a dark edge
        const txt = loc('country.' + d.name).toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''), sc = txt.length * 8 - 2 <= w ? 2 : 1, tw = txt.length * 4 * sc - sc;
        const draw = (dx, dy, col) => { g.fillStyle = col; let x = -tw / 2 + dx; for (const ch of txt) { const gl = FONT3[ch] || FONT3[' ']; for (let r = 0; r < 5; r++) for (let q = 0; q < 3; q++) if (gl[r * 3 + q] === '1') g.fillRect(Math.round(x + q * sc), Math.round(-2.5 * sc + dy + r * sc), sc, sc); x += 4 * sc; } };
        draw(1, 1, 'rgba(0,0,0,.55)'); draw(0, 0, '#f5f1e6'); g.restore(); continue;
      }
      const sc = brandW(d.br, 2) <= w - 4 ? 2 : 1;
      g.drawImage(billImage(d.br, w, d.h, sc), -w / 2, -d.h / 2); g.restore();
    }
    t.decals = null; t.ponds = null;
    g.lineJoin = 'round'; g.lineCap = 'round';
    g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 6;
    path(i => P(i, tr.wp[i] + 2)); g.stroke(); path(i => P(i, -tr.wn[i] - 2)); g.stroke();
    g.strokeStyle = g.createPattern(asphC, 'repeat'); g.lineWidth = tr.tw; path(i => P(i, 0)); g.stroke();
    g.strokeStyle = th.night ? 'rgba(0,0,0,.18)' : 'rgba(0,0,0,.11)'; g.lineWidth = 14; path(i => [tr.lx[i], tr.ly[i]]); g.stroke();
    g.strokeStyle = css(th.line); g.lineWidth = 2; path(i => P(i, half - 3)); g.stroke(); path(i => P(i, -half + 3)); g.stroke();
    for (const i of idx) {
      const j = (i + 1) % N, col = Math.floor(i / 2) % 2 ? '#f2efe6' : '#d9282e';
      if (tr.kp[i] && tr.kp[j]) band(i, half - 2, half + 7, half - 2, half + 7, col);
      if (tr.kn[i] && tr.kn[j]) band(i, -half + 2, -half - 7, -half + 2, -half - 7, col);
    }
    if (idx.length && (idx[0] < 40 || idx[idx.length - 1] > N - 40)) {
      { const i = 0; for (let a = -half; a < half; a += 4) for (let r = 0; r < 3; r++) { g.fillStyle = ((Math.round(a / 4) + r) & 1) ? '#111' : '#f5f5f0'; const bx = tr.x[i] + tr.nx[i] * a + tr.tx[i] * (r * 4 - 6), by = tr.y[i] + tr.ny[i] * a + tr.ty[i] * (r * 4 - 6); g.save(); g.translate(bx, by); g.rotate(tr.a[i]); g.fillRect(0, 0, 4, 4); g.restore(); } }
      for (const gp2 of grid) { g.save(); g.translate(gp2.x, gp2.y); g.rotate(gp2.ang); g.fillStyle = '#f5f5f0'; g.fillRect(20, -9, 3, 18); g.fillRect(8, -9, 12, 2); g.fillRect(8, 7, 12, 2); g.restore(); }
    }
    if (th.night) {
      g.globalCompositeOperation = 'lighter';
      for (const i of idx) if (i % 22 === 0) for (const side of [1, -1]) { const p = P(i, side * (wallAt(tr, i, side) - 6)); const gr = g.createRadialGradient(p[0], p[1], 2, p[0], p[1], 70); gr.addColorStop(0, 'rgba(255,220,150,.22)'); gr.addColorStop(1, 'rgba(255,220,150,0)'); g.fillStyle = gr; g.fillRect(p[0] - 70, p[1] - 70, 140, 140); }
      g.globalCompositeOperation = 'source-over';
    }
    t.cv = cv; t.g = g; t.idx = null; t.slabs = null;
  }
  tr.tiles = tiles;
}
function groundCtx(tr, x, y) { if (!tr.tiles) return null; const t = tr.tiles.get(tkey(Math.floor(x / TS), Math.floor(y / TS))); if (!t) return null; t.cv._glv = (t.cv._glv || 0) + 1; t.cv._glLazy = true; return t.g; }
function gridPos(tr, k) {
  const N = tr.n, d = 30 + k * 26, i = ((-Math.round(d / tr.sp)) % N + N) % N, lat = (k % 2 ? 1 : -1) * tr.tw * .2;
  return { x: tr.x[i] + tr.nx[i] * lat, y: tr.y[i] + tr.ny[i] * lat, ang: tr.a[i], idx: i };
}
// ---------- props ----------
function placeProps(tr) {
  const th = tr.theme, N = tr.n, sprites = [], slabs = [], rnd = mulberry32(31 + tr.n), half = tr.tw / 2;
  const add = (name, x, y, ang) => { sprites.push({ m: getModel(name), x, y, ang }); };
  const pit = tr.pit = pitLane(tr);
  const pitT = i => { const q = pitQ(tr, i); return q < 0 ? -1 : pitTaper(pit, q); };
  // tyre walls along the whole outside of the slow corners (from where the bend starts to where it ends)
  const tyreZ = new Map();                       // index -> [side, rows]
  for (const c of tr.corners) {
    if (c.v > VTOP * .6) continue;
    const sg = Math.sign(tr.ks[c.i]) || -c.dir, side = -sg, rows = c.v < VTOP * .42 ? 3 : 2;
    let a = c.i, b = c.i;
    while ((c.i - a) < 70 && Math.sign(tr.ks[(a - 1 + N) % N]) === sg && Math.abs(tr.ks[(a - 1 + N) % N]) > .0018) a--;
    while ((b - c.i) < 70 && Math.sign(tr.ks[(b + 1) % N]) === sg && Math.abs(tr.ks[(b + 1) % N]) > .0018) b++;
    for (let i = a - 3; i <= b + 3; i++) { const j = ((i % N) + N) % N; if (!(pit && side === pit.s && pitQ(tr, j) >= 0)) tyreZ.set(j, [side, rows]); }
  }
  for (const [j0, zr] of tyreZ) {                // a continuous wall: one stack every 14 px along the barrier line, per row
    if (tyreZ.has((j0 - 1 + N) % N)) continue;   // start of a zone
    const side = zr[0];
    for (let r = 0; r < zr[1]; r++) {
      let lx = 1e9, ly = 1e9;
      for (let j = j0, n = 0; tyreZ.has(j) && n < 200; j = (j + 1) % N, n++) {
        const w = wallAt(tr, j, side) + 3 + r * 5, x = tr.x[j] + tr.nx[j] * side * w, y = tr.y[j] + tr.ny[j] * side * w;
        const dd = Math.hypot(x - lx, y - ly); if (dd < 14) continue;
        const along = ((x - lx) * tr.tx[j] + (y - ly) * tr.ty[j]) / dd;      // where the wall steps outwards (end of a run-off) skip the jump
        lx = x; ly = y; if (dd < 60 && along < .7) continue;
        add('tyrewall', x, y, tr.a[j] + (side > 0 ? 0 : Math.PI)); tr.tyreRows = (tr.tyreRows || 0) + 1;
      }
    }
  }
  // barriers
  for (let i = 0; i < N; i += 2) for (const side of [1, -1]) {
    if (pit && side === pit.s) { const t = pitT(i); if (t >= 0 && t < 1) continue; }
    { const z = tyreZ.get(i); if (z && z[0] === side) continue; }
    const w = wallAt(tr, i, side) + 3, x = tr.x[i] + tr.nx[i] * side * w, y = tr.y[i] + tr.ny[i] * side * w;
    const corner = Math.abs(tr.ks[i]) > .0045 && side === -Math.sign(tr.ks[i]);
    let name = corner ? th.corner : th.barrier;
    if (name === 'cwall') name = 'cwall' + (Math.floor(i / 6) % ADS.length);
    add(name, x, y, tr.a[i] + (side > 0 ? 0 : Math.PI));
  }
  const span = Math.round(tr.tw + 28);
  add(spanModel('gantry', span), tr.x[2], tr.y[2], tr.a[2]); sprites[sprites.length - 1].lights = { S: span };
  // ---- occupancy of the land around the track (10 px cells) ----
  const OC = 10, occ = new Set(), ck = (x, y) => (Math.floor(x / OC) + 50000) * 100000 + (Math.floor(y / OC) + 50000);
  const rect = (x, y, ang, L, D, fn) => { const c = Math.cos(ang), s = Math.sin(ang); for (let u = -L / 2; u <= L / 2 + .01; u += Math.max(1, Math.min(5, L / 2))) for (let v = -D / 2; v <= D / 2 + .01; v += Math.max(1, Math.min(5, D / 2))) if (fn(x + c * u - s * v, y + s * u + c * v) === false) return false; return true; };
  const clearOf = (px, py, clear) => { const j = nearestIdx(tr, px, py, 300); if (j < 0) return true; return Math.hypot(px - tr.x[j], py - tr.y[j]) >= Math.max(tr.wp[j], tr.wn[j]) + clear; };
  const fits = (x, y, ang, L, D, clear) => rect(x, y, ang, Math.max(2, L - 9), Math.max(2, D - 9), (px, py) => !occ.has(ck(px, py)) && clearOf(px, py, clear));
  const mark = (x, y, ang, L, D) => rect(x, y, ang, L, D, (px, py) => { occ.add(ck(px, py)); });
  // a building of footprint L x D, its front facing the track, `gap` px behind the wall
  const put = (name, i, side, gap, L, D, o) => {
    o = o || {}; i = ((i % N) + N) % N;
    const w = wallAt(tr, i, side) + gap + D / 2, du = o.du || 0;
    const x = tr.x[i] + tr.nx[i] * side * w + tr.tx[i] * du, y = tr.y[i] + tr.ny[i] * side * w + tr.ty[i] * du;
    const ang = tr.a[i] + (side > 0 ? 0 : Math.PI);
    if (!fits(x, y, ang, L, D, o.clear != null ? o.clear : 4)) return null;
    mark(x, y, ang, L, D); add(name, x, y, ang);
    if (/^stand/.test(name)) sprites[sprites.length - 1].crowd = { L, D: 40, rows: 12, y0: 3, dy: 2.6, z0: 2 };
    else if (/^bleach/.test(name)) sprites[sprites.length - 1].crowd = { L, D: 26, rows: 9, y0: 2, dy: 2.5, z0: 1 };
    if (o.slab) slabs.push({ x, y, ang, L: L + 8, D: D + 8, fill: o.slab });
    return { x, y, ang, w };
  };
  for (let i = 0; i < N; i += 2) for (const side of [1, -1]) { const w = wallAt(tr, i, side) + 3; occ.add(ck(tr.x[i] + tr.nx[i] * side * w, tr.y[i] + tr.ny[i] * side * w)); }
  if (pit) for (let q = 0; q <= pit.L; q++) { const i = (pit.i0 + q) % N, W = wallAt(tr, i, pit.s); for (let d = W; d <= W + LANE * pitTaper(pit, q) - 7; d += 4) occ.add(ck(tr.x[i] + tr.nx[i] * pit.s * d, tr.y[i] + tr.ny[i] * pit.s * d)); }
  const street = !!th.street, concrete = th.night ? '#3a3d45' : '#a3a29c', tarmac = th.night ? '#2c2e35' : '#5d5f66';
  // ---- pit complex: pit lane, garages, motorhomes, control tower ----
  const pitSide = pit ? pit.s : (tr.wp[N - 30] >= tr.wn[N - 30] ? 1 : -1), PG = LANE + 2;
  const boxed = new Set();
  if (pit) for (let q = pit.TE + 4, k = 0; q + 4 <= pit.L - pit.TX; q += 8, k++) {
    const i = (pit.i0 + q) % N, b = put('pitbox', i, pitSide, PG, 64, 28, { slab: concrete });
    if (!b) continue;
    pit.boxes = (pit.boxes || 0) + 1;
    for (let d = -4; d <= 4; d++) boxed.add(q + d);
    if (put('mh' + (k % 4), i, pitSide, PG + 28 + 14, 40, 12, { slab: tarmac })) put('tent', i - 4, pitSide, PG + 28 + 14 + 22, 22, 22, { slab: tarmac });
  }
  // outer edge of the pit lane: barriers along the tapers and where there is no garage
  if (pit) for (let q = 0; q <= pit.L; q += 2) {
    if (boxed.has(q)) continue;
    const i = (pit.i0 + q) % N, w = wallAt(tr, i, pitSide) + LANE * pitTaper(pit, q) + 3;
    const j = (i + 1) % N, wj = wallAt(tr, j, pitSide) + LANE * pitTaper(pit, Math.min(pit.L, q + 1)) + 3;
    const x = tr.x[i] + tr.nx[i] * pitSide * w, y = tr.y[i] + tr.ny[i] * pitSide * w, xj = tr.x[j] + tr.nx[j] * pitSide * wj, yj = tr.y[j] + tr.ny[j] * pitSide * wj;
    add(th.barrier === 'cwall' ? 'cwall' + (Math.floor(q / 6) % ADS.length) : th.barrier, x, y, Math.atan2(yj - y, xj - x) + (pitSide > 0 ? 0 : Math.PI));
  }
  put('ctower', 6, pitSide, 24, 26, 26, { slab: concrete });
  // ---- main grandstand opposite the pits ----
  // long grandstand (112 px), or two short sections where a long one does not fit
  const stand = (kind, i, side, gap) => {
    const big = kind === 'stand' ? [128, 40] : [88, 26], sm = kind === 'stand' ? [64, 40] : [44, 26], v = Math.floor(rnd() * 3);
    if (put(kind + v, i, side, gap, big[0], big[1], { slab: concrete })) return 2;
    let n = 0; for (const du of [-sm[0] / 2, sm[0] / 2]) if (put(kind + 'S' + v, i, side, gap, sm[0], sm[1], { slab: concrete, du })) n++;
    return n ? 1 : 0;
  };
  for (let k = -5; k <= 4; k++) stand('stand', k * 14, -pitSide, 14);
  // ---- grandstands around the corners, the slowest first ----
  const slow = tr.corners.slice().sort((a, b) => a.v - b.v);
  slow.forEach((c, n) => {
    const out = -c.dir, sec = n < 4 ? [0, -14, 14, -28, 28] : [0, -14, 14];
    sec.forEach((m, k) => stand(street || k % 2 === 0 ? 'stand' : 'bleach', c.i + m, out, street ? 10 : 16));
    stand('bleach', c.i, c.dir, 12);
    put('screen', c.i + 12, c.dir, 22, 36, 6);
    put('camtower', c.i - 14, out, 6, 10, 10);
  });
  // ---- along the straights ----
  for (let i = 40; i < N - 60; i += 18) {
    if (Math.abs(tr.ks[i]) > .002) continue;
    const side = rnd() < .5 ? 1 : -1, r = rnd();
    if (r < (street ? .6 : .4)) stand(street || rnd() < .5 ? 'stand' : 'bleach', i, side, 12);
    else if (r < .45) put('camtower', i, side, 6, 10, 10);
    else if (r < .6) { const t = put('tent', i, side, 30 + rnd() * 60, 22, 22, { slab: tarmac }); if (t) put('tent', i + 4, side, 30 + rnd() * 60, 22, 22, { slab: tarmac }); }
  }
  // ---- advertising footbridges over the long straights ----
  // ---- footbridges and sponsor banners over the track ----
  let spans = 0, lastB = -1e9;
  for (let i = 60; i < N - 60 && spans < 6; i += 4) {
    let ok = true; for (let j = -12; j <= 12 && ok; j++) if (Math.abs(tr.ks[i + j]) > .0012) ok = false;
    if (ok && i - lastB > N / 7) {
      const bridge = spans % 3 === 1, br = BRANDS[(spans + tr.n) % BRANDS.length], S2 = bridge ? span : span + 4;
      add(bridge ? spanModel('bridge', span) : spanModel('banner', S2, spans + tr.n), tr.x[i], tr.y[i], tr.a[i]);
      const sp = sprites[sprites.length - 1];
      sp.bill = bridge ? { img: billImage(br, S2 - 12, 5, 1), w: S2 - 12, z: 27 } : { img: billImage(br, S2 - 6, 11, 2), w: S2 - 6, z: 29 };
      spans++; lastB = i;
    }
  }
  // ---- sponsor logos painted on the run-off, readable from the car ----
  const decals = [], onPit = (i, side) => pit && side === pit.s && (((i - pit.i0) % N + N) % N <= pit.L + 30 || ((pit.i0 - i) % N + N) % N < 30);
  for (let i = 30; i < N - 10; i += 26) for (const side of [1, -1]) {
    const run = wallAt(tr, i, side) - half; if (run < 40 || rnd() < .35 || onPit(i, side)) continue;
    let ok = true; for (let j = -6; j <= 6 && ok; j++) if (Math.abs(tr.ks[(i + j) % N]) > .0025) ok = false;
    if (!ok) continue;
    const w = Math.min(70, run - 16), off = half + 10 + w / 2, br = BRANDS[Math.floor(rnd() * BRANDS.length)];
    for (let r = -1; r <= 1; r++) { const j = (i + r * 3 + N) % N; decals.push({ x: tr.x[j] + tr.nx[j] * side * off, y: tr.y[j] + tr.ny[j] * side * off, ang: tr.a[j] + Math.PI / 2, w, h: 18, br }); }
  }
  // ---- the country: its flag and its name painted on the run-off, in three places of the lap ----
  if (tr.def.country) {
    const cands = [];
    for (let i = 43; i < N - 20; i += 26) for (const side of [1, -1]) {
      const run = wallAt(tr, i, side) - half; if (run < 46 || onPit(i, side)) continue;
      let ok = true; for (let j = -8; j <= 8 && ok; j++) if (Math.abs(tr.ks[(i + j) % N]) > .0025) ok = false;
      if (ok) cands.push({ i, side, run });
    }
    for (let part = 0; part < 3; part++) {   // one in each third of the lap
      const c = cands.find(c => c.i >= part * N / 3 && c.i < (part + 1) * N / 3); if (!c) continue;
      const w = Math.min(54, c.run - 16), off = half + 10 + w / 2;
      for (let r = -1; r <= 1; r++) {
        const j = (c.i + r * 4 + N) % N, d = { x: tr.x[j] + tr.nx[j] * c.side * off, y: tr.y[j] + tr.ny[j] * c.side * off, ang: tr.a[j] + Math.PI / 2, w };
        if (r) Object.assign(d, { h: Math.round(w * .62), flag: tr.def.country }); else Object.assign(d, { h: 14, name: tr.def.country });
        decals.push(d);
      }
    }
  }
  tr.decals = decals;
  // ---- braking boards and marshal posts ----
  for (const c of tr.corners) {
    if (c.v > VTOP * .72) continue;
    let bi = c.i; while (tr.prof[(bi - 1 + N) % N] > tr.prof[bi] + .5 && (c.i - bi + N) % N < 60) bi = (bi - 1 + N) % N;
    const side = -c.dir;
    [3, 2, 1].forEach((b, k) => { const i = (bi - 8 + k * 4 + N) % N, w = wallAt(tr, i, side) - 5; if (w > half + 12) add('brd' + b, tr.x[i] + tr.nx[i] * side * w, tr.y[i] + tr.ny[i] * side * w, tr.a[i]); });
    const mi = (c.i + 6) % N, w = wallAt(tr, mi, side) + 14, mx = tr.x[mi] + tr.nx[mi] * side * w, my = tr.y[mi] + tr.ny[mi] * side * w;
    if (!occ.has(ck(mx, my))) { add('marshal', mx, my, tr.a[mi]); mark(mx, my, 0, 8, 8); }
  }
  // ---- people at the trackside: marshals in orange, photographers just after the corners ----
  const people = tr.people = [];
  const person = (kind, i, side, back, du) => {
    i = ((i % N) + N) % N;
    if (pit && side === pit.s && pitQ(tr, i) >= 0) return false;
    const w = wallAt(tr, i, side) + back, x = tr.x[i] + tr.nx[i] * side * w + tr.tx[i] * du, y = tr.y[i] + tr.ny[i] * side * w + tr.ty[i] * du;
    if (occ.has(ck(x, y)) || !clearOf(x, y, back - 2)) return false;
    occ.add(ck(x, y)); people.push({ kind, x, y, tx: tr.x[i], ty: tr.y[i], ph: rnd() * TAU, ft: 0, flag: ['#ffd23f', '#ffd23f', '#3ad07a', '#2f7de1'][Math.floor(rnd() * 4)] }); return true;
  };
  { // the man with the chequered flag, on a little platform just past the finish line, opposite the pits
    const i = 2, side = -pitSide, w = Math.min(half + 22, wallAt(tr, i, side) - 6);   // on the run-off, right by the line
    people.push({ kind: 'chequer', x: tr.x[i] + tr.nx[i] * side * w, y: tr.y[i] + tr.ny[i] * side * w, tx: tr.x[i], ty: tr.y[i], ph: 0, ft: 0 });
  }
  for (const c of tr.corners) {                       // a marshal by each post, photographers at the exit
    for (const m of [-14, 6]) person('marshal', c.i + m, -c.dir, 14, 9) || person('marshal', c.i + m, -c.dir, 20, 0);   // before and in the corner
    const ex = c.i + 10 + Math.floor(rnd() * 10), n = c.v < VTOP * .6 ? 2 : 1;
    for (let k = 0; k < n; k++) person('photo', ex + k * 2, -c.dir, 8 + k * 2, k * 4);
    if (rnd() < .4) person('photo', ex + 4, c.dir, 8, 0);
  }
  for (let i = 24; i < N - 16; i += 22 + Math.floor(rnd() * 14)) {   // along the straights, sometimes in pairs
    const side = rnd() < .5 ? 1 : -1;
    if ((person('marshal', i, side, 13, 0) || person('marshal', i, -side, 13, 0)) && rnd() < .45) person('marshal', i, side, 14, 7);
  }
  // ---- car parks (cars, buses, free bays) and ponds in the free land ----
  const freeSpot = (L, D, d0, d1, tries) => {
    for (let k = 0; k < tries; k++) {
      const i = Math.floor(rnd() * N), side = rnd() < .5 ? 1 : -1, d = wallAt(tr, i, side) + d0 + rnd() * (d1 - d0);
      const x = tr.x[i] + tr.nx[i] * side * d, y = tr.y[i] + tr.ny[i] * side * d, ang = tr.a[i] + (rnd() < .5 ? 0 : Math.PI / 2);
      if (fits(x, y, ang, L + 10, D + 10, 24)) return { x, y, ang };
    }
    return null;
  };
  const parks = street ? 2 : 3;
  for (let n = 0; n < parks; n++) {
    const bays = 8 + Math.floor(rnd() * 5), SW = 12, BAY = 20, L = bays * SW + 8, D = BAY * 2 + 16;
    const s = freeSpot(L, D, 50, 220, 400); if (!s) continue;
    mark(s.x, s.y, s.ang, L + 6, D + 6);
    slabs.push({ x: s.x, y: s.y, ang: s.ang, L, D, fill: tarmac, stalls: SW, bay: BAY });
    const c = Math.cos(s.ang), sn = Math.sin(s.ang), at = (u, v) => [s.x + c * u - sn * v, s.y + sn * u + c * v];
    for (const row of [-1, 1]) {
      const v = row * (D / 2 - 3 - BAY / 2), full = .35 + rnd() * .45;
      for (let b = 0; b < bays; b++) {
        const u = -L / 2 + 4 + SW * (b + .5);
        if (row > 0 && b <= bays - 4 && rnd() < .12) {          // a bus across three bays
          const p = at(u + SW, v); add('bus' + Math.floor(rnd() * 3), p[0], p[1], s.ang + (rnd() < .5 ? 0 : Math.PI)); b += 2; continue;
        }
        if (rnd() > full) continue;                              // free bay
        const p = at(u, v); add('pcar' + Math.floor(rnd() * ROADCOL.length), p[0], p[1], s.ang + Math.PI / 2 * row + (rnd() - .5) * .08);
      }
    }
  }
  const ponds = tr.ponds = [], nP = street ? 1 : 2 + Math.floor(rnd() * 2);
  for (let n = 0; n < nP; n++) {
    // big ponds first; where they do not fit, a smaller one
    let rx = 0, ry = 0, R = 0, s = null;
    for (const f of [1, .75, .55]) { rx = (60 + rnd() * 50) * f; ry = (36 + rnd() * 26) * f; R = rx + 18; s = freeSpot(R * 2, R * 2, 60, 300, 300); if (s) break; }
    if (!s) continue;
    mark(s.x, s.y, 0, R * 2 + 8, R * 2 + 8);
    const lobes = [[0, 0, rx, ry]]; for (let k = 0; k < 2; k++) lobes.push([(rnd() - .5) * rx, (rnd() - .5) * ry, rx * (.4 + rnd() * .3), ry * (.5 + rnd() * .3)]);
    const glint = []; for (let k = 0; k < 10; k++) glint.push([(rnd() - .5) * rx * 1.2, (rnd() - .5) * ry, 2 + Math.floor(rnd() * 4)]);
    const night = !!th.night, sand = tr.def.theme === 'dune';
    ponds.push({ x: s.x, y: s.y, ang: s.ang, R, lobes, glint, shore: night ? '#2a3a34' : sand ? '#c9a46a' : '#6f8f4a', water: night ? '#1a3550' : '#3f86b8', deep: night ? '#122a42' : '#2f6e9c' });
    // reeds and a couple of trees on the bank
    for (let k = 0; k < 9; k++) { const a = rnd() * TAU, lu = Math.cos(a) * (rx + 10), lv = Math.sin(a) * (ry + 10), px = s.x + Math.cos(s.ang) * lu - Math.sin(s.ang) * lv, py = s.y + Math.sin(s.ang) * lu + Math.cos(s.ang) * lv; if (rnd() < .5) add(th.props[0][0], px, py, rnd() * TAU); }
  }
  // ---- scenery (trees, lamps...) in the free land ----
  let tot = 0; for (const p of th.props) tot += p[1];
  const pick = () => { let r = rnd() * tot; for (const p of th.props) { r -= p[1]; if (r <= 0) return p[0]; } return th.props[0][0]; };
  const target = street ? 320 : 560;
  for (let tries = 0, placed = 0; tries < 12000 && placed < target; tries++) {
    const i = Math.floor(rnd() * N), side = rnd() < .5 ? 1 : -1, w = wallAt(tr, i, side), dist = w + 16 + Math.pow(rnd(), 1.5) * 260;
    const x = tr.x[i] + tr.nx[i] * side * dist + (rnd() - .5) * 20, y = tr.y[i] + tr.ny[i] * side * dist + (rnd() - .5) * 20;
    const name = pick(), big = name === 'tent', rad = big ? 12 : 6;
    if (!clearOf(x, y, rad + 6)) continue;
    let bad = false; for (let a = -rad; a <= rad && !bad; a += 5) for (let b = -rad; b <= rad; b += 5) if (occ.has(ck(x + a, y + b))) { bad = true; break; }
    if (bad) continue;
    mark(x, y, 0, rad * 2, rad * 2);
    add(name, x, y, big ? tr.a[i] : rnd() * TAU); placed++;
  }
  // spatial grid
  const cell = 160, map = new Map();
  for (const s of sprites) { const k = Math.floor(s.x / cell) * 65536 + Math.floor(s.y / cell); if (!map.has(k)) map.set(k, []); map.get(k).push(s); }
  tr.sprites = sprites; tr.sgrid = map; tr.scell = cell; tr.slabs = slabs;
}
function trackMini(tr, size, pad) {
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (let i = 0; i < tr.n; i++) { x0 = Math.min(x0, tr.x[i]); y0 = Math.min(y0, tr.y[i]); x1 = Math.max(x1, tr.x[i]); y1 = Math.max(y1, tr.y[i]); }
  const s = Math.min((size[0] - pad * 2) / (x1 - x0), (size[1] - pad * 2) / (y1 - y0));
  const ox = (size[0] - (x1 - x0) * s) / 2 - x0 * s, oy = (size[1] - (y1 - y0) * s) / 2 - y0 * s;
  return { s, ox, oy, map: (x, y) => [ox + x * s, oy + y * s] };
}
function drawOutline(ctx, tr, size, pad, lw, col) {
  const m = trackMini(tr, size, pad); ctx.beginPath();
  for (let i = 0; i <= tr.n; i += 2) { const k = i % tr.n, p = m.map(tr.x[k], tr.y[k]); if (i) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); }
  ctx.closePath(); ctx.lineJoin = 'round'; ctx.strokeStyle = 'rgba(0,0,0,.6)'; ctx.lineWidth = lw + 3; ctx.stroke(); ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.stroke();
  const p0 = m.map(tr.x[0], tr.y[0]); ctx.fillStyle = '#e8202a'; ctx.fillRect(p0[0] - 3, p0[1] - 3, 6, 6);
  return m;
}
const GEO = {};
function geometry(id) { if (!GEO[id]) GEO[id] = buildGeometry(TRACKS.find(t => t.id === id)); return GEO[id]; }
function fullTrack(id) {
  const tr = geometry(id);
  if (!tr.tiles) {
    for (const k in GEO) if (GEO[k] !== tr && GEO[k].tiles && !(G && G.tr === GEO[k])) GEO[k].tiles = null; // keep memory bounded: one painted circuit at a time (plus the one on screen)
    if (!tr.sprites) placeProps(tr);
    paintTrack(tr); drsPaint(tr);
  }
  return tr;
}
