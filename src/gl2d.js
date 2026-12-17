'use strict';
// ================= WebGL renderer =================
// The game draws the race with the Canvas 2D calls it always used. Here those calls are taken by
// GL2D, an object with the same names (fillRect, drawImage, setTransform, beginPath, fill, stroke,
// createRadialGradient, fillText…), which turns them into triangles and sends them to the GPU in
// a few large batches instead of drawing each pixel on the CPU.
//  - every canvas used as an image becomes a texture once; up to 8 textures share one batch;
//  - a canvas that changes (the ground tiles with the skid marks) sets `_glv` to a new number and
//    is sent again; `_glLazy` canvases are sent at most every 100 ms;
//  - colours are premultiplied, like the browser does; 'lighter' and 'multiply' are blend modes;
//    'overlay' is approximated with a lighter source-over;
//  - radial gradients are worked out in the fragment shader (concentric circles, up to 4 stops);
//  - paths: moveTo/lineTo/arc/ellipse/closePath; fill() cuts each sub-path into triangles (ears),
//    stroke() draws each segment as a thin quad;
//  - text: each string is drawn once on a small 2D canvas and kept as a texture.
// Without WebGL 2 (or with ?gl=0 in the address) the game keeps the normal 2D canvas.
const GL_UNITS = 8, GL_MAXV = 65536, GL_FL = 10;   // floats per vertex: x y u v r g b a tex mode
const GLM = { TEX: 0, COL: 1, TINT: 2, GRAD: 3 };
const _colCache = new Map(), _colCv = makeCanvas(1, 1), _colCx = _colCv.getContext('2d', { willReadFrequently: true });
function glColor(s) {
  let c = _colCache.get(s); if (c) return c;
  let m;
  if ((m = /^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*(?:,\s*([\d.]+)\s*)?\)$/.exec(s))) c = [m[1] / 255, m[2] / 255, m[3] / 255, m[4] == null ? 1 : +m[4]];
  else if ((m = /^#([0-9a-f]{3,8})$/i.exec(s))) {
    let h = m[1]; if (h.length <= 4) h = h.split('').map(x => x + x).join('');
    c = [parseInt(h.slice(0, 2), 16) / 255, parseInt(h.slice(2, 4), 16) / 255, parseInt(h.slice(4, 6), 16) / 255, h.length === 8 ? parseInt(h.slice(6, 8), 16) / 255 : 1];
  } else {   // anything else (names, hsl…): let the browser read it
    _colCx.clearRect(0, 0, 1, 1); _colCx.fillStyle = '#000'; _colCx.fillStyle = s; _colCx.fillRect(0, 0, 1, 1);
    const d = _colCx.getImageData(0, 0, 1, 1).data; c = d[3] ? [d[0] / d[3], d[1] / d[3], d[2] / d[3], d[3] / 255] : [0, 0, 0, 0];
  }
  if (_colCache.size > 4000) _colCache.clear();
  _colCache.set(s, c); return c;
}
const GL_VS = `#version 300 es
in vec2 aPos; in vec2 aUV; in vec4 aCol; in vec2 aTM;
uniform vec2 uRes;
out vec2 vUV; out vec4 vCol; flat out int vTex; flat out int vMode;
void main() { vUV = aUV; vCol = aCol; vTex = int(aTM.x + .5); vMode = int(aTM.y + .5);
  gl_Position = vec4(aPos.x / uRes.x * 2. - 1., 1. - aPos.y / uRes.y * 2., 0., 1.); }`;
const GL_FS = `#version 300 es
precision highp float;
uniform sampler2D uT[${GL_UNITS}];
uniform vec4 uGR; uniform vec4 uGC[4]; uniform vec4 uGS; uniform int uGN;
in vec2 vUV; in vec4 vCol; flat in int vTex; flat in int vMode;
out vec4 o;
vec4 tx(vec2 uv) {
${Array.from({ length: GL_UNITS }, (_, k) => `  if (vTex == ${k}) return textureLod(uT[${k}], uv, 0.);`).join('\n')}
  return vec4(1.);
}
void main() {
  if (vMode == 1) { o = vCol; return; }
  if (vMode == 3) {
    float t = clamp((length(vUV - uGR.xy) - uGR.z) / max(.0001, uGR.w - uGR.z), 0., 1.);
    vec4 c = uGC[0];
    for (int k = 1; k < 4; k++) { if (k >= uGN) break; if (t >= uGS[k - 1]) c = mix(uGC[k - 1], uGC[k], clamp((t - uGS[k - 1]) / max(.0001, uGS[k] - uGS[k - 1]), 0., 1.)); }
    if (t <= uGS[0]) c = uGC[0];
    o = vec4(c.rgb * c.a, c.a) * vCol.a; return;
  }
  vec4 s = tx(vUV);
  o = vMode == 2 ? vCol * s.a : s * vCol;
}`;
class GL2D {
  constructor(cv, gl) {
    this.canvas = cv; this.gl = gl; this.isGL = true;
    const sh = (t, src) => { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
    const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, GL_VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, GL_FS)); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    gl.useProgram(p); this.prog = p;
    this.u = { res: gl.getUniformLocation(p, 'uRes'), gr: gl.getUniformLocation(p, 'uGR'), gc: gl.getUniformLocation(p, 'uGC'), gs: gl.getUniformLocation(p, 'uGS'), gn: gl.getUniformLocation(p, 'uGN') };
    gl.uniform1iv(gl.getUniformLocation(p, 'uT'), Array.from({ length: GL_UNITS }, (_, k) => k));
    this.vb = gl.createBuffer(); this.ib = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.vb); gl.bufferData(gl.ARRAY_BUFFER, GL_MAXV * GL_FL * 4, gl.DYNAMIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, GL_MAXV * 3 * 2, gl.DYNAMIC_DRAW);
    const at = (n, size, off) => { const l = gl.getAttribLocation(p, n); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, size, gl.FLOAT, false, GL_FL * 4, off * 4); };
    at('aPos', 2, 0); at('aUV', 2, 2); at('aCol', 4, 4); at('aTM', 2, 8);
    this.V = new Float32Array(GL_MAXV * GL_FL); this.I = new Uint16Array(GL_MAXV * 3); this.nv = 0; this.ni = 0;
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.DEPTH_TEST);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    this.texMap = new WeakMap(); this.texList = []; this.units = []; this.batch = 1; this.frame = 0;
    this.w = 0; this.h = 0;
    this.m = [1, 0, 0, 1, 0, 0]; this.stack = [];
    this.fillStyle = '#000'; this.strokeStyle = '#000'; this.globalAlpha = 1; this.lineWidth = 1; this.lineCap = 'butt'; this.lineJoin = 'miter';
    this._gco = 'source-over'; this.font = '10px sans-serif'; this.textAlign = 'start'; this.textBaseline = 'alphabetic'; this.imageSmoothingEnabled = false;
    this.path = []; this.sub = null;
    this.textCache = new Map(); this.mc = makeCanvas(4, 4).getContext('2d');
    this.lost = false;
    cv.addEventListener('webglcontextlost', e => { e.preventDefault(); this.lost = true; });
    cv.addEventListener('webglcontextrestored', () => location.reload());
  }
  // ---------- state ----------
  get globalCompositeOperation() { return this._gco; }
  set globalCompositeOperation(v) {
    if (v === this._gco) return; this.flush(); this._gco = v; const gl = this.gl;
    if (v === 'lighter') gl.blendFunc(gl.ONE, gl.ONE);
    else if (v === 'multiply') gl.blendFunc(gl.DST_COLOR, gl.ONE_MINUS_SRC_ALPHA);
    else gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }
  save() { this.stack.push([this.m.slice(), this.fillStyle, this.strokeStyle, this.globalAlpha, this.lineWidth, this._gco, this.font, this.textAlign, this.textBaseline]); }
  restore() { const s = this.stack.pop(); if (!s) return; this.m = s[0]; this.fillStyle = s[1]; this.strokeStyle = s[2]; this.globalAlpha = s[3]; this.lineWidth = s[4]; this.globalCompositeOperation = s[5]; this.font = s[6]; this.textAlign = s[7]; this.textBaseline = s[8]; }
  setTransform(a, b, c, d, e, f) { const m = this.m; if (typeof a === 'object') { m[0] = a.a; m[1] = a.b; m[2] = a.c; m[3] = a.d; m[4] = a.e; m[5] = a.f; } else { m[0] = a; m[1] = b; m[2] = c; m[3] = d; m[4] = e; m[5] = f; } }
  resetTransform() { this.setTransform(1, 0, 0, 1, 0, 0); }
  transform(a, b, c, d, e, f) { const m = this.m, A = m[0], B = m[1], C = m[2], D = m[3]; m[0] = A * a + C * b; m[1] = B * a + D * b; m[2] = A * c + C * d; m[3] = B * c + D * d; m[4] += A * e + C * f; m[5] += B * e + D * f; }
  translate(x, y) { const m = this.m; m[4] += m[0] * x + m[2] * y; m[5] += m[1] * x + m[3] * y; }
  scale(x, y) { const m = this.m; m[0] *= x; m[1] *= x; m[2] *= y; m[3] *= y; }
  rotate(a) { const c = Math.cos(a), s = Math.sin(a); this.transform(c, s, -s, c, 0, 0); }
  getTransform() { const m = this.m; return { a: m[0], b: m[1], c: m[2], d: m[3], e: m[4], f: m[5] }; }
  createRadialGradient(x0, y0, r0, x1, y1, r1) { return { grad: 1, x: x1, y: y1, r0, r1, stops: [], addColorStop(o, c) { this.stops.push([o, glColor(c)]); } }; }
  createLinearGradient() { return { grad: 2, stops: [], addColorStop(o, c) { this.stops.push([o, glColor(c)]); } }; }
  createPattern(img) { return { pat: 1, img }; }
  // ---------- batches ----------
  begin() {
    if (this.lost) return;
    const cv = this.canvas, gl = this.gl;
    if (cv.width !== this.w || cv.height !== this.h) { this.w = cv.width; this.h = cv.height; gl.viewport(0, 0, this.w, this.h); gl.uniform2f(this.u.res, this.w, this.h); }
  }
  flush() {
    if (!this.ni || this.lost) { this.nv = this.ni = 0; this.units.length = 0; this.batch++; return; }
    const gl = this.gl;
    if (this.canvas.width !== this.w || this.canvas.height !== this.h) this.begin();
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.V, 0, this.nv * GL_FL);
    gl.bufferSubData(gl.ELEMENT_ARRAY_BUFFER, 0, this.I, 0, this.ni);
    gl.drawElements(gl.TRIANGLES, this.ni, gl.UNSIGNED_SHORT, 0);
    this.nv = this.ni = 0; this.units.length = 0; this.batch++;
  }
  endFrame() {
    this.flush(); this.frame++;
    if (this.frame % 300 === 0) {   // textures not used for ~10 s go away (old circuit, old texts)
      const keep = [];
      for (const e of this.texList) { if (this.frame - e.last > 600) { this.gl.deleteTexture(e.tex); this.texMap.delete(e.src); } else keep.push(e); }
      this.texList = keep;
    }
  }
  room(nv, ni) { if (this.nv + nv > GL_MAXV || this.ni + ni > this.I.length) this.flush(); }
  // texture unit of a canvas (or image) for the current batch; sends it to the GPU if new or changed
  unit(src, repeat) {
    const gl = this.gl; let e = this.texMap.get(src);
    const v = src._glv || 0, now = performance.now();
    if (e && e.v !== v && !(src._glLazy && now - e.t < 250)) {
      if (e.batch === this.batch) this.flush();
      gl.activeTexture(gl.TEXTURE0 + GL_UNITS); gl.bindTexture(gl.TEXTURE_2D, e.tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); e.v = v; e.t = now; e.batch = 0;
    }
    if (!e) {
      const tex = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + GL_UNITS); gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      const wrap = repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE;
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
      e = { src, tex, v, t: now, w: src.width, h: src.height, batch: 0, u: 0, last: 0 }; this.texMap.set(src, e); this.texList.push(e);
    }
    e.last = this.frame;
    if (e.batch !== this.batch) {
      if (this.units.length >= GL_UNITS) this.flush();
      e.batch = this.batch; e.u = this.units.length; this.units.push(e);
      gl.activeTexture(gl.TEXTURE0 + e.u); gl.bindTexture(gl.TEXTURE_2D, e.tex);
    }
    return e;
  }
  // one vertex, already in canvas pixels
  vx(x, y, u, v, r, g, b, a, t, mode) {
    const V = this.V, o = this.nv * GL_FL; V[o] = x; V[o + 1] = y; V[o + 2] = u; V[o + 3] = v; V[o + 4] = r; V[o + 5] = g; V[o + 6] = b; V[o + 7] = a; V[o + 8] = t; V[o + 9] = mode;
    return this.nv++;
  }
  // a rectangle in user space (x,y,w,h) with uv corners, through the current transform
  quad(x, y, w, h, u0, v0, u1, v1, r, g, b, a, t, mode) {
    this.room(4, 6);
    const m = this.m, x1 = x + w, y1 = y + h;
    const i = this.vx(m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5], u0, v0, r, g, b, a, t, mode);
    this.vx(m[0] * x1 + m[2] * y + m[4], m[1] * x1 + m[3] * y + m[5], u1, v0, r, g, b, a, t, mode);
    this.vx(m[0] * x1 + m[2] * y1 + m[4], m[1] * x1 + m[3] * y1 + m[5], u1, v1, r, g, b, a, t, mode);
    this.vx(m[0] * x + m[2] * y1 + m[4], m[1] * x + m[3] * y1 + m[5], u0, v1, r, g, b, a, t, mode);
    const I = this.I; let n = this.ni; I[n++] = i; I[n++] = i + 1; I[n++] = i + 2; I[n++] = i; I[n++] = i + 2; I[n++] = i + 3; this.ni = n;
  }
  // set the gradient uniforms (each gradient fill is its own small batch)
  gradOn(G) {
    this.flush(); const gl = this.gl, st = G.stops.slice().sort((p, q) => p[0] - q[0]).slice(0, 4);
    const C = new Float32Array(16), Sx = new Float32Array(4);
    st.forEach((s, k) => { C.set(s[1], k * 4); Sx[k] = s[0]; }); for (let k = st.length; k < 4; k++) Sx[k] = 1;
    gl.uniform4f(this.u.gr, G.x || 0, G.y || 0, G.r0 || 0, G.r1 || 1); gl.uniform4fv(this.u.gc, C); gl.uniform4fv(this.u.gs, Sx); gl.uniform1i(this.u.gn, Math.max(1, st.length));
  }
  // ---------- drawing ----------
  fillRect(x, y, w, h) {
    const f = this.fillStyle, ga = this.globalAlpha * (this._gco === 'overlay' ? .3 : 1);
    if (typeof f === 'string') { const c = glColor(f), a = c[3] * ga; this.quad(x, y, w, h, 0, 0, 0, 0, c[0] * a, c[1] * a, c[2] * a, a, 0, GLM.COL); return; }
    if (f.pat) { this.room(4, 6); const e = this.unit(f.img, true); this.quad(x, y, w, h, x / e.w, y / e.h, (x + w) / e.w, (y + h) / e.h, ga, ga, ga, ga, e.u, GLM.TEX); return; }
    if (f.grad === 1) { this.gradOn(f); this.quad(x, y, w, h, x, y, x + w, y + h, ga, ga, ga, ga, 0, GLM.GRAD); this.flush(); return; }
  }
  clearRect() { }
  drawImage(img, a, b, c, d, e, f, g, h) {
    if (!img || !img.width) return;
    let sx = 0, sy = 0, sw = img.width, sh = img.height, dx, dy, dw, dh;
    if (e === undefined) { dx = a; dy = b; dw = c === undefined ? sw : c; dh = d === undefined ? sh : d; }
    else { sx = a; sy = b; sw = c; sh = d; dx = e; dy = f; dw = g; dh = h; }
    this.room(4, 6); const t = this.unit(img, false), ga = this.globalAlpha;
    this.quad(dx, dy, dw, dh, sx / t.w, sy / t.h, (sx + sw) / t.w, (sy + sh) / t.h, ga, ga, ga, ga, t.u, GLM.TEX);
  }
  // the image's shape filled with one colour (outlines and silhouettes of the cars)
  drawImageTint(img, sx, sy, sw, sh, dx, dy, dw, dh, r, g, b) {
    this.room(4, 6); const t = this.unit(img, false), a = this.globalAlpha;
    this.quad(dx, dy, dw, dh, sx / t.w, sy / t.h, (sx + sw) / t.w, (sy + sh) / t.h, r * a, g * a, b * a, a, t.u, GLM.TINT);
  }
  // ---------- paths ----------
  beginPath() { this.path.length = 0; this.sub = null; }
  pt(x, y) { const m = this.m; return [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]]; }
  moveTo(x, y) { this.sub = [this.pt(x, y)]; this.path.push(this.sub); }
  lineTo(x, y) { if (!this.sub) return this.moveTo(x, y); this.sub.push(this.pt(x, y)); this.sub.convex = false; }
  closePath() { if (this.sub && this.sub.length) { this.sub.closed = true; const p = this.sub[0]; this.sub = [p]; this.path.push(this.sub); } }
  rect(x, y, w, h) { this.moveTo(x, y); this.lineTo(x + w, y); this.lineTo(x + w, y + h); this.lineTo(x, y + h); this.closePath(); }
  ellipse(x, y, rx, ry, rot, a0, a1, ccw) {
    const m = this.m, sc = Math.sqrt(Math.abs(m[0] * m[3] - m[1] * m[2])) || 1;
    let span = a1 - a0; if (ccw) { if (span > 0) span -= TAU * Math.ceil(span / TAU); } else if (span < 0) span += TAU * Math.ceil(-span / TAU);
    span = clamp(span, -TAU, TAU);
    const n = Math.max(6, Math.min(48, Math.ceil(Math.abs(span) / TAU * Math.max(rx, ry) * sc * 1.2))), cr = Math.cos(rot || 0), sr = Math.sin(rot || 0);
    const fresh = !this.sub;
    for (let k = 0; k <= n; k++) {
      const a = a0 + span * k / n, ex = Math.cos(a) * rx, ey = Math.sin(a) * ry, px = x + ex * cr - ey * sr, py = y + ex * sr + ey * cr;
      if (k === 0 && !this.sub) this.moveTo(px, py); else this.lineTo(px, py);
    }
    if (fresh) this.sub.convex = true;   // a lone arc or ellipse: a fan of triangles is enough
  }
  arc(x, y, r, a0, a1, ccw) { this.ellipse(x, y, r, r, 0, a0, a1, ccw); }
  fill() {
    const f = this.fillStyle, ga = this.globalAlpha * (this._gco === 'overlay' ? .3 : 1);
    let r, g, b, a, mode = GLM.COL;
    if (typeof f === 'string') { const c = glColor(f); a = c[3] * ga; r = c[0] * a; g = c[1] * a; b = c[2] * a; }
    else if (f.grad === 1) { this.gradOn(f); r = g = b = a = ga; mode = GLM.GRAD; }
    else return;
    const inv = mode === GLM.GRAD ? this.inverse() : null;
    for (const P of this.path) {
      if (P.length < 3) continue;
      const tris = P.convex ? glFan(P.length) : glTriangulate(P); if (!tris.length) continue;
      this.room(P.length, tris.length);
      const base = this.nv;
      for (const p of P) { let u = 0, v = 0; if (inv) { u = inv[0] * p[0] + inv[2] * p[1] + inv[4]; v = inv[1] * p[0] + inv[3] * p[1] + inv[5]; } this.vx(p[0], p[1], u, v, r, g, b, a, 0, mode); }
      const I = this.I; for (const i of tris) I[this.ni++] = base + i;
    }
    if (mode === GLM.GRAD) this.flush();
  }
  stroke() {
    const s = this.strokeStyle; if (typeof s !== 'string') return;
    const c = glColor(s), a = c[3] * this.globalAlpha, r = c[0] * a, g = c[1] * a, b = c[2] * a;
    const m = this.m, w = this.lineWidth * (Math.sqrt(Math.abs(m[0] * m[3] - m[1] * m[2])) || 1) / 2;
    for (const P of this.path) {
      const n = P.length, segs = P.closed ? n : n - 1;
      for (let k = 0; k < segs; k++) {
        const p = P[k], q = P[(k + 1) % n], dx = q[0] - p[0], dy = q[1] - p[1], L = Math.hypot(dx, dy); if (L < 1e-6) continue;
        const nx = -dy / L * w, ny = dx / L * w;
        this.room(4, 6); const i = this.nv;
        this.vx(p[0] + nx, p[1] + ny, 0, 0, r, g, b, a, 0, GLM.COL); this.vx(q[0] + nx, q[1] + ny, 0, 0, r, g, b, a, 0, GLM.COL);
        this.vx(q[0] - nx, q[1] - ny, 0, 0, r, g, b, a, 0, GLM.COL); this.vx(p[0] - nx, p[1] - ny, 0, 0, r, g, b, a, 0, GLM.COL);
        const I = this.I; let t = this.ni; I[t++] = i; I[t++] = i + 1; I[t++] = i + 2; I[t++] = i; I[t++] = i + 2; I[t++] = i + 3; this.ni = t;
      }
    }
  }
  inverse() { const m = this.m, det = m[0] * m[3] - m[1] * m[2] || 1, a = m[3] / det, b = -m[1] / det, c = -m[2] / det, d = m[0] / det; return [a, b, c, d, -(a * m[4] + c * m[5]), -(b * m[4] + d * m[5])]; }
  // ---------- text ----------
  measureText(t) { this.mc.font = this.font; return this.mc.measureText(t); }
  fillText(text, x, y) {
    text = String(text); const fs = typeof this.fillStyle === 'string' ? this.fillStyle : '#fff', key = this.font + '|' + fs + '|' + text;
    let T = this.textCache.get(key);
    if (!T) {
      this.mc.font = this.font; const mt = this.mc.measureText(text), size = parseFloat((/(\d+(?:\.\d+)?)px/.exec(this.font) || [0, 12])[1]);
      const asc = Math.ceil(mt.actualBoundingBoxAscent || size), desc = Math.ceil(mt.actualBoundingBoxDescent || size * .3), w = Math.ceil(mt.width) + 4;
      const cv = makeCanvas(w, asc + desc + 4), g = cv.getContext('2d'); g.font = this.font; g.fillStyle = fs; g.fillText(text, 2, asc + 2);
      T = { cv, w: mt.width, asc: asc + 2 };
      if (this.textCache.size > 300) this.textCache.clear();
      this.textCache.set(key, T);
    }
    const al = this.textAlign, ox = al === 'center' ? T.w / 2 : al === 'right' || al === 'end' ? T.w : 0;
    const bl = this.textBaseline, oy = bl === 'top' ? -T.asc + 2 : bl === 'middle' ? -T.asc / 2 : 0;
    this.drawImage(T.cv, x - ox - 2, y - T.asc - oy);
  }
}
function glFan(n) { const o = []; for (let k = 1; k + 1 < n; k++) o.push(0, k, k + 1); return o; }
// send the circuit to the GPU while the loading screen is up, so that nothing new has to be sent
// in the middle of the race (each first upload of a big texture could cost a frame)
function glWarm(tr) {
  if (!ctx.isGL || !tr) return;
  ctx.flush(); const seen = new Set();
  const up = src => { if (src && src.width && !seen.has(src)) { seen.add(src); ctx.unit(src, src === tr.groundC); ctx.units.length = 0; ctx.batch++; } };
  up(tr.groundC);
  if (tr.tiles) for (const t of tr.tiles.values()) up(t.cv);
  if (tr.sgrid) for (const L of tr.sgrid.values()) for (const sp of L) { const b = sp.m && sp.m.bake; if (b) { up(b.atlas); if (b.shadow) up(b.shadow.atlas); } if (sp.bill) up(sp.bill.img); }
  for (const c of (G && G.cars) || []) up(c.model && c.model.strip);
}
// ear clipping for a simple polygon (array of [x,y]); returns triangle indices
function glTriangulate(P) {
  let n = P.length; if (n > 2 && P[0][0] === P[n - 1][0] && P[0][1] === P[n - 1][1]) n--;
  if (n < 3) return [];
  let area = 0; for (let i = 0, j = n - 1; i < n; j = i++) area += (P[j][0] - P[i][0]) * (P[j][1] + P[i][1]);
  const idx = []; for (let i = 0; i < n; i++) idx.push(area > 0 ? i : n - 1 - i);
  const out = [], cross = (a, b, c) => (P[b][0] - P[a][0]) * (P[c][1] - P[a][1]) - (P[b][1] - P[a][1]) * (P[c][0] - P[a][0]);
  const inside = (p, a, b, c) => cross(a, b, p) >= 0 && cross(b, c, p) >= 0 && cross(c, a, p) >= 0;
  let guard = n * n;
  while (idx.length > 3 && guard-- > 0) {
    let cut = false;
    for (let k = 0; k < idx.length; k++) {
      const a = idx[(k + idx.length - 1) % idx.length], b = idx[k], c = idx[(k + 1) % idx.length];
      if (cross(a, b, c) <= 0) continue;   // reflex or flat
      let ok = true; for (const q of idx) { if (q === a || q === b || q === c) continue; if (inside(q, a, b, c)) { ok = false; break; } }
      if (!ok) continue;
      out.push(a, b, c); idx.splice(k, 1); cut = true; break;
    }
    if (!cut) { for (let k = 1; k + 1 < idx.length; k++) out.push(idx[0], idx[k], idx[k + 1]); return out; }   // not simple: fan
  }
  if (idx.length === 3) out.push(idx[0], idx[1], idx[2]);
  return out;
}
// the context of the race canvas: WebGL if the browser has it, else the usual 2D one
function makeGameCtx(cv) {
  const want = new URLSearchParams(location.search).get('gl') !== '0';
  if (want) {
    try {
      const gl = cv.getContext('webgl2', { alpha: false, antialias: false, premultipliedAlpha: true, preserveDrawingBuffer: false, powerPreference: 'high-performance' });
      if (gl) { const c = new GL2D(cv, gl); window.RENDERER = 'webgl2'; return c; }
    } catch (e) { console.warn('WebGL off:', e); }
  }
  window.RENDERER = 'canvas2d';
  return cv.getContext('2d');
}
