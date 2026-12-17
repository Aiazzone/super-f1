'use strict';
// ================= voxels =================
class Vox {
  constructor(sx, sy, sz) { this.sx = sx; this.sy = sy; this.sz = sz; this.c = new Uint32Array(sx * sy * sz); this.f = new Uint8Array(sx * sy * sz); }
  in(x, y, z) { return x >= 0 && y >= 0 && z >= 0 && x < this.sx && y < this.sy && z < this.sz; }
  i(x, y, z) { return x + this.sx * (y + this.sy * z); }
  get(x, y, z) { return this.in(x, y, z) ? this.f[this.i(x, y, z)] : 0; }
  set(x, y, z, c, fl) { x |= 0; y |= 0; z |= 0; if (!this.in(x, y, z)) return; if (typeof c === 'function') { c = c(x, y, z); if (c == null || c < 0) return; } const i = this.i(x, y, z); this.c[i] = c; this.f[i] = fl || 1; }
  del(x, y, z) { if (this.in(x | 0, y | 0, z | 0)) this.f[this.i(x | 0, y | 0, z | 0)] = 0; }
  box(x0, y0, z0, x1, y1, z1, c, fl) { for (let z = z0; z < z1; z++) for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) this.set(x, y, z, c, fl); return this; }
  cut(x0, y0, z0, x1, y1, z1) { for (let z = z0; z < z1; z++) for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) this.del(x, y, z); return this; }
  ell(cx, cy, cz, rx, ry, rz, c, fl) { for (let z = Math.floor(cz - rz); z <= Math.ceil(cz + rz); z++) for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) { const dx = (x + .5 - cx) / rx, dy = (y + .5 - cy) / ry, dz = (z + .5 - cz) / rz; if (dx * dx + dy * dy + dz * dz <= 1) this.set(x, y, z, c, fl); } return this; }
  cyl(cx, cy, z0, z1, r, c, fl) { for (let z = z0; z < z1; z++) { const t = z1 - z0 > 1 ? (z - z0) / (z1 - z0 - 1) : 0; const rr = typeof r === 'function' ? r(t) : r; if (rr <= 0) continue; for (let y = Math.floor(cy - rr); y <= Math.ceil(cy + rr); y++) for (let x = Math.floor(cx - rr); x <= Math.ceil(cx + rr); x++) { const dx = x + .5 - cx, dy = y + .5 - cy; if (dx * dx + dy * dy <= rr * rr) this.set(x, y, z, c, fl); } } return this; }
  line(x0, y0, z0, x1, y1, z1, c, fl) { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0), 1) * 2; for (let k = 0; k <= n; k++) { const t = k / n; this.set(Math.round(lerp(x0, x1, t)), Math.round(lerp(y0, y1, t)), Math.round(lerp(z0, z1, t)), c, fl); } return this; }
  paint(fn) { for (let z = 0; z < this.sz; z++) for (let y = 0; y < this.sy; y++) for (let x = 0; x < this.sx; x++) { const i = this.i(x, y, z); if (!this.f[i]) continue; const top = !this.get(x, y, z + 1); const side = !this.get(x - 1, y, z) || !this.get(x + 1, y, z) || !this.get(x, y - 1, z) || !this.get(x, y + 1, z); if (!top && !side) continue; const r = fn(x, y, z, this.c[i], top, side); if (r != null) { if (r < 0) this.f[i] = 0; else this.c[i] = r; } } return this; }
  toModel(o) {
    o = o || {}; const { sx, sy, sz } = this; const sw = sx + 2, sh = sy + 2;
    const strip = makeCanvas(sw * sz, sh), ctx = strip.getContext('2d'), img = ctx.createImageData(sw * sz, sh), d = img.data;
    const grain = o.grain || 0, lx = -0.55, ly = -0.83; let top = 0;
    for (let z = 0; z < sz; z++) for (let y = 0; y < sy; y++) for (let x = 0; x < sx; x++) {
      const i = this.i(x, y, z), fl = this.f[i]; if (!fl) continue; if (z > top) top = z;
      let c = this.c[i];
      if (fl !== 2) {
        const up = !this.get(x, y, z + 1); let nx = 0, ny = 0;
        if (!this.get(x - 1, y, z)) nx -= 1; if (!this.get(x + 1, y, z)) nx += 1; if (!this.get(x, y - 1, z)) ny -= 1; if (!this.get(x, y + 1, z)) ny += 1;
        let f;
        if (up) { f = 1; let tall = 0; if (this.get(x - 1, y, z + 1)) tall++; if (this.get(x + 1, y, z + 1)) tall++; if (this.get(x, y - 1, z + 1)) tall++; if (this.get(x, y + 1, z + 1)) tall++; if (tall) f = .86; if (fl !== 3 && (nx || ny)) { const l = Math.hypot(nx, ny) || 1; f += .07 * (nx * lx + ny * ly) / l; } }
        else if (fl === 3) f = .9;
        else { const l = Math.hypot(nx, ny) || 1; f = .74 + .15 * (nx * lx + ny * ly) / l; }
        if (grain) f *= 1 + (hashf(x, y, z * 31 + 5) - .5) * grain;
        c = shadeCol(c, f);
      }
      const p = ((y + 1) * sw * sz + z * sw + x + 1) * 4; d[p] = (c >> 16) & 255; d[p + 1] = (c >> 8) & 255; d[p + 2] = c & 255; d[p + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    return { strip, sw, sh, n: top + 1 };
  }
}

// ================= sprite stacking =================
const SQ = 0.72, SH_DX = 0.55, SH_DY = 0.3;
function bakeModel(m, N) {
  if (m.bake) return m.bake;
  const { sw, sh, n, strip } = m;
  const R = Math.ceil(Math.hypot(sw, sh) / 2) + 1;
  const cw = 2 * R + 2, ch = Math.ceil(2 * R * SQ) + n + 3;
  const ax = R + 1, ay = ch - 2 - Math.ceil(R * SQ);
  const cols = Math.max(1, Math.min(N, Math.floor(2048 / cw))), rows = Math.ceil(N / cols);
  const atlas = makeCanvas(cols * cw, rows * ch), ctx = atlas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  for (let i = 0; i < N; i++) {
    const a = i / N * TAU, c = Math.cos(a), s = Math.sin(a);
    const ox = (i % cols) * cw + ax, oy = Math.floor(i / cols) * ch + ay;
    for (let k = 0; k < n; k++) { ctx.setTransform(c, s * SQ, -s, c * SQ, ox, oy - k); ctx.drawImage(strip, k * sw, 0, sw, sh, -sw / 2, -sh / 2, sw, sh); }
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const W = atlas.width, H = atlas.height, img = ctx.getImageData(0, 0, W, H), d = img.data, solid = new Uint8Array(W * H);
  for (let i = 0, p = 3; i < W * H; i++, p += 4) { if (d[p] > 110) { solid[i] = 1; d[p] = 255; } else d[p] = 0; }
  if (m.outline !== false) {
    const oa = m.outline === 'soft' ? 110 : 210;
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x; if (!solid[i] && (solid[i - 1] || solid[i + 1] || solid[i - W] || solid[i + W])) { const p = i * 4; d[p] = 20; d[p + 1] = 18; d[p + 2] = 30; d[p + 3] = oa; } }
  }
  ctx.putImageData(img, 0, 0);
  let shadow = null;
  if (m.shadow !== false) {
    const sil = makeCanvas(strip.width, strip.height), sx = sil.getContext('2d');
    sx.drawImage(strip, 0, 0); sx.globalCompositeOperation = 'source-in'; sx.fillStyle = '#000'; sx.fillRect(0, 0, sil.width, sil.height);
    const ext = Math.ceil(n * SH_DX) + 1, exty = Math.ceil(n * SH_DY) + 1;
    const scw = 2 * R + 2 + ext, sch = Math.ceil(2 * R * SQ) + 2 + exty, sax = R + 1, say = Math.ceil(R * SQ) + 1;
    const scols = Math.max(1, Math.min(N, Math.floor(2048 / scw))), srows = Math.ceil(N / scols);
    const sat = makeCanvas(scols * scw, srows * sch), c2 = sat.getContext('2d'); c2.imageSmoothingEnabled = false;
    const step = n > 14 ? 2 : 1;
    for (let i = 0; i < N; i++) {
      const a = i / N * TAU, c = Math.cos(a), s = Math.sin(a), ox = (i % scols) * scw + sax, oy = Math.floor(i / scols) * sch + say;
      for (let k = 0; k < n; k += step) { c2.setTransform(c, s * SQ, -s, c * SQ, ox + Math.round(k * SH_DX), oy + Math.round(k * SH_DY)); c2.drawImage(sil, k * sw, 0, sw, sh, -sw / 2, -sh / 2, sw, sh); }
    }
    shadow = { atlas: sat, cw: scw, ch: sch, ax: sax, ay: say, cols: scols };
  }
  m.bake = { atlas, cw, ch, ax, ay, cols, N, shadow, big: R > 30 };
  return m.bake;
}
function bakeIdx(b, ang) { let i = Math.round(ang / TAU * b.N) % b.N; if (i < 0) i += b.N; return i; }
// Big models (grandstands, buildings) would visibly jump from one baked angle to the next while the
// view turns, sliding over the ground. For them the small rest of the angle is added with an affine
// transform: exact on the ground, off by about a pixel at roof height.
function bakeRest(b, ang, i) { let d = ang - i / b.N * TAU; d -= Math.round(d / TAU) * TAU; return d; }
function drawAtlas(ctx, A, i, X, Y, d) {
  const sx = (i % A.cols) * A.cw, sy = ((i / A.cols) | 0) * A.ch;
  if (!d) { ctx.drawImage(A.atlas, sx, sy, A.cw, A.ch, X - A.ax, Y - A.ay, A.cw, A.ch); return; }
  const c = Math.cos(d), s = Math.sin(d);
  ctx.save(); ctx.translate(X, Y); ctx.transform(c, s * SQ, -s / SQ, c, 0, 0);
  ctx.drawImage(A.atlas, sx, sy, A.cw, A.ch, -A.ax, -A.ay, A.cw, A.ch); ctx.restore();
}
function drawBaked(ctx, m, sx, sy, ang) { const b = m.bake, i = bakeIdx(b, ang); drawAtlas(ctx, b, i, Math.round(sx), Math.round(sy), b.big ? bakeRest(b, ang, i) : 0); }
function drawBakedShadow(ctx, m, sx, sy, ang) { const b = m.bake, s = b.shadow; if (!s) return; const i = bakeIdx(b, ang); drawAtlas(ctx, s, i, Math.round(sx), Math.round(sy), b.big ? bakeRest(b, ang, i) : 0); }
const SCR = 72, _scr = makeCanvas(SCR, SCR), _scrx = _scr.getContext('2d'), _sil = makeCanvas(SCR, SCR), _silx = _sil.getContext('2d');
function drawStackLive(ctx, m, sx, sy, ang, o) {
  o = o || {};
  if (ctx.isGL && !o.silhouette) return drawStackLiveGL(ctx, m, sx, sy, ang, o);
  if (ctx.isGL) _sil._glv = (_sil._glv || 0) + 1;   // the ghost: drawn on the small canvas, sent again
  const { sw, sh, n, strip } = m, c = Math.cos(ang), s = Math.sin(ang), A = SCR / 2, B = SCR * 0.62;
  _scrx.setTransform(1, 0, 0, 1, 0, 0); _scrx.clearRect(0, 0, SCR, SCR); _scrx.imageSmoothingEnabled = false;
  for (let k = 0; k < n; k++) { _scrx.setTransform(c, s * SQ, -s, c * SQ, A, B - k); _scrx.drawImage(strip, k * sw, 0, sw, sh, -sw / 2, -sh / 2, sw, sh); }
  const X = Math.round(sx - A), Y = Math.round(sy - B - (o.lift || 0));
  if (o.silhouette) { _silx.globalCompositeOperation = 'copy'; _silx.drawImage(_scr, 0, 0); _silx.globalCompositeOperation = 'source-in'; _silx.fillStyle = o.silhouette; _silx.fillRect(0, 0, SCR, SCR); ctx.drawImage(_sil, X, Y); return; }
  _silx.globalCompositeOperation = 'copy'; _silx.drawImage(_scr, 0, 0); _silx.globalCompositeOperation = 'source-in'; _silx.fillStyle = 'rgb(20,18,30)'; _silx.fillRect(0, 0, SCR, SCR);
  ctx.drawImage(_sil, X - 1, Y); ctx.drawImage(_sil, X + 1, Y); ctx.drawImage(_sil, X, Y - 1); ctx.drawImage(_sil, X, Y + 1);
  ctx.drawImage(_scr, X, Y);
}
// WebGL: the layers go straight to the GPU, first the dark outline (each layer one pixel to the
// left, right, up and down, as a silhouette), then the coloured layers; same place as drawStackLive
function drawStackLiveGL(ctx, m, sx, sy, ang, o) {
  const { sw, sh, n, strip } = m, c = Math.cos(ang), s = Math.sin(ang), A = SCR / 2, B = SCR * 0.62;
  const ox = Math.round(sx - A) + A, oy = Math.round(sy - B - (o.lift || 0)) + B, hw = -sw / 2, hh = -sh / 2;
  ctx.save();
  for (let d = 0; d < 4; d++) {
    const dx = d === 0 ? -1 : d === 1 ? 1 : 0, dy = d === 2 ? -1 : d === 3 ? 1 : 0;
    for (let k = 0; k < n; k++) { ctx.setTransform(c, s * SQ, -s, c * SQ, ox + dx, oy + dy - k); ctx.drawImageTint(strip, k * sw, 0, sw, sh, hw, hh, sw, sh, 20 / 255, 18 / 255, 30 / 255); }
  }
  for (let k = 0; k < n; k++) { ctx.setTransform(c, s * SQ, -s, c * SQ, ox, oy - k); ctx.drawImage(strip, k * sw, 0, sw, sh, hw, hh, sw, sh); }
  ctx.restore();
}
function drawStackShadowLive(ctx, m, sx, sy, ang) {
  const { sw, sh, n } = m;
  if (!m.sil) { m.sil = makeCanvas(m.strip.width, m.strip.height); const x = m.sil.getContext('2d'); x.drawImage(m.strip, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#000'; x.fillRect(0, 0, m.sil.width, m.sil.height); }
  const c = Math.cos(ang), s = Math.sin(ang);
  for (let k = 0; k < n; k += 2) { ctx.setTransform(c, s * SQ, -s, c * SQ, Math.round(sx + k * SH_DX), Math.round(sy + k * SH_DY)); ctx.drawImage(m.sil, k * sw, 0, sw, sh, -sw / 2, -sh / 2, sw, sh); }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}
