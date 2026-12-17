'use strict';
// ================= rendering =================
const cv = $('game'), ctx = makeGameCtx(cv);   // WebGL (src/gl2d.js) or, without it, the 2D canvas
let VW = 480, VH = 320, PXS = 2;
function resize() {
  const w = innerWidth, h = innerHeight;
  PXS = Math.max(1, Math.min(Math.round(h / 320), Math.floor(w / 200)));
  VW = Math.ceil(w / PXS); VH = Math.ceil(h / PXS);
  cv.width = VW; cv.height = VH; cv.style.width = VW * PXS + 'px'; cv.style.height = VH * PXS + 'px';
}
addEventListener('resize', resize); resize();
function render(dt) {
  if (ctx.begin) ctx.begin();
  const g = G; if (!g) { ctx.fillStyle = '#101217'; ctx.fillRect(0, 0, VW, VH); return; }
  const tr = g.tr, f = g.focus || g.cars[0], cam = g.cam;
  const fixed = S.cam === 1 && !g.demo;
  const sp = Math.hypot(f.vx, f.vy);
  const k = 1 - Math.exp(-dt * 6);
  cam.x = lerp(cam.x, f.x + f.vx * .1, k); cam.y = lerp(cam.y, f.y + f.vy * .1, k);
  if (!fixed) cam.a += angDiff(f.ang, cam.a) * (1 - Math.exp(-dt * (g.demo ? 2 : 4)));
  const th = fixed ? 0 : -Math.PI / 2 - cam.a, c = Math.cos(th), s = Math.sin(th);
  const cy = fixed ? VH * .5 : VH * .66;
  let shx = 0, shy = 0; if (g.shake > 0) { shx = (Math.random() - .5) * g.shake; shy = (Math.random() - .5) * g.shake; g.shake = Math.max(0, g.shake - dt * 18); }
  const ox = VW / 2 + shx, oy = cy + shy;
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = tr.theme.clear; ctx.fillRect(0, 0, VW, VH);
  ctx.setTransform(1, 0, 0, 1, ox, oy); ctx.scale(1, SQ); ctx.rotate(th); ctx.translate(-cam.x, -cam.y);
  ctx.imageSmoothingEnabled = false;
  { const rr = Math.hypot(VW / 2, Math.max(cy, VH - cy) / SQ) + 8;
    if (!tr.gpat) tr.gpat = ctx.createPattern(tr.groundC, 'repeat');
    ctx.fillStyle = tr.gpat; ctx.fillRect(Math.floor(cam.x - rr), Math.floor(cam.y - rr), Math.ceil(rr * 2), Math.ceil(rr * 2));
    for (let tx = Math.floor((cam.x - rr) / TS); tx <= Math.floor((cam.x + rr) / TS); tx++) for (let ty = Math.floor((cam.y - rr) / TS); ty <= Math.floor((cam.y + rr) / TS); ty++) {
      const t = tr.tiles.get(tkey(tx, ty)); if (t) ctx.drawImage(t.cv, t.x - 1, t.y - 1);
    } }
  // particles on the ground
  for (const q of parts) if (q.z === 1) { ctx.fillStyle = q.c; if (q.spray) { const r = 2 + (1 - q.t) * 4, a = Math.min(1, q.t * 2.5); ctx.globalAlpha = a * .16; ctx.fillRect(q.x - r, q.y - r, r * 2, r * 2); ctx.globalAlpha = a * .22; ctx.fillRect(q.x - r * .5, q.y - r * .5, r, r); } else { ctx.globalAlpha = Math.min(1, q.t * 1.6) * .7; ctx.fillRect(q.x - 2, q.y - 2, 4, 4); } }
  ctx.globalAlpha = 1;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const proj = (x, y) => { const dx = x - cam.x, dy = y - cam.y; return [ox + dx * c - dy * s, oy + (dx * s + dy * c) * SQ]; };
  const rv = Math.hypot(VW / 2, Math.max(cy, VH - cy) / SQ) + 140, cell = tr.scell;
  const list = [];
  const gx0 = Math.floor((cam.x - rv) / cell), gx1 = Math.floor((cam.x + rv) / cell), gy0 = Math.floor((cam.y - rv) / cell), gy1 = Math.floor((cam.y + rv) / cell);
  for (let gx = gx0; gx <= gx1; gx++) for (let gy = gy0; gy <= gy1; gy++) {
    const L = tr.sgrid.get(gx * 65536 + gy); if (!L) continue;
    for (const sp2 of L) { const p = proj(sp2.x, sp2.y); if (p[0] < -140 || p[0] > VW + 140 || p[1] < -40 || p[1] > VH + 110) continue; list.push({ y: p[1], x: p[0], s: sp2, a: sp2.ang + th }); }
  }
  for (const car of g.cars) { const p = proj(car.x, car.y); list.push({ y: p[1], x: p[0], car, a: car.ang + th }); }
  pitCrewItems(g, tr, proj, list, dt);
  peopleItems(g, tr, proj, list, dt);
  // ghost
  let ghostP = null;
  if (g.mode === 'tt' && g.ghost && g.player && g.player.lap >= 1 && g.phase === 'run') {
    const fi = Math.floor((g.t - g.recStart) * 60) * 3, F = g.ghost.f;
    if (fi + 2 < F.length) { const p = proj(F[fi], F[fi + 1]); ghostP = { x: p[0], y: p[1], a: F[fi + 2] + th }; }
  }
  // shadows
  ctx.globalAlpha = .26;
  for (const e of list) { if (e.s) { if (e.s.m.bake.shadow) drawBakedShadow(ctx, e.s.m, e.x, e.y, e.a); } else if (e.car) drawStackShadowLive(ctx, e.car.model, e.x, e.y, e.a); }
  ctx.globalAlpha = 1;
  list.sort((a, b) => a.y - b.y);
  for (const e of list) { if (e.s) { drawBaked(ctx, e.s.m, e.x, e.y, e.a); if (e.s.bill) drawBill(ctx, e.s, proj); if (e.s.lights && g.lightsOn) drawLamps(ctx, e.s, proj, g.lightsOn); } else if (e.crew) drawCrew(ctx, e); else if (e.man) drawPerson(ctx, e); else drawStackLive(ctx, carDrawModel(e.car), e.x, e.y, e.a); }
  crowdFlashes(dt, list, proj, f); crowdNear(list, f);
  if (g.net) { // names over the other players' cars
    ctx.font = '700 11px "Barlow Semi Condensed", sans-serif'; ctx.textAlign = 'center';
    for (const c of g.cars) { if (!c.pid || c.player) continue; const p = proj(c.x, c.y), x = Math.round(p[0]), y = Math.round(p[1]) - 22; if (x < -40 || x > VW + 40 || y < -20 || y > VH + 20) continue;
      const w = ctx.measureText(c.name).width + 8; ctx.fillStyle = 'rgba(9,11,16,.78)'; ctx.fillRect(x - w / 2, y - 9, w, 13); ctx.fillStyle = css(c.team.a === 0x1b1b20 ? c.team.b : c.team.a); ctx.fillRect(x - w / 2, y + 3, w, 2); ctx.fillStyle = '#fff'; ctx.fillText(c.name, x, y + 1); }
    ctx.textAlign = 'left';
  }
  if (ghostP) { ctx.globalAlpha = .45; drawStackLive(ctx, carModel(TEAMS[g.ghost.team || 0]), ghostP.x, ghostP.y, ghostP.a, { silhouette: '#cfe6ff' }); ctx.globalAlpha = 1; }
  // marker over player in races
  if (g.player && g.cars.length > 1 && g.phase !== 'run') { const p = proj(g.player.x, g.player.y); ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.moveTo(p[0], p[1] - 16); ctx.lineTo(p[0] - 4, p[1] - 22); ctx.lineTo(p[0] + 4, p[1] - 22); ctx.fill(); }
  for (const q of parts) if (q.z !== 1) { const p = proj(q.x, q.y); ctx.fillStyle = q.c; ctx.fillRect(Math.round(p[0]), Math.round(p[1] - 3), 2, 2); }
  if (tr.theme.night) { ctx.fillStyle = 'rgba(10,14,40,.18)'; ctx.fillRect(0, 0, VW, VH); }
  dmgDraw(proj);
  ambDraw(dt, g, f, proj);
  skyDraw(proj);
  rainDraw(dt, g, f);
  drsDraw(dt, f, proj); towDraw(dt, f, proj);
  hitDraw(dt);
}
