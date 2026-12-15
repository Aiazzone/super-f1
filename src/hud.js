'use strict';
// ================= HUD =================
const hud = { tc: $('h-tc'), pos: $('h-pos'), lapn: $('h-lapn'), time: $('h-time'), sub: $('h-sub'), delta: $('h-delta'), speed: $('h-speed'), gear: $('h-gear'), corner: $('h-corner'), lights: $('h-lights'), count: $('h-count'), wrong: $('h-wrong'), map: $('h-map'), wx: $('h-wx'), drs: $('h-drs'), tdrs: $('t-drs'), tdrsN: $('t-drs-n') };
const mapCtx = hud.map.getContext('2d');
let miniBg = null, miniM = null;
function buildMinimap(tr) { miniBg = makeCanvas(100, 100); miniM = drawOutline(miniBg.getContext('2d'), tr, [100, 100], 8, 3, '#e6e6e0'); drsMinimap(tr, miniBg.getContext('2d'), miniM); }
const _hc = {};
function setText(el, v) { if (_hc[el.id] !== v) { _hc[el.id] = v; el.textContent = v; } }
function setHTML(el, v) { if (_hc[el.id + 'h'] !== v) { _hc[el.id + 'h'] = v; el.innerHTML = v; } }
function cornerSvg(dir, sev) {
  const sw = 5; let d;
  if (sev >= 3) d = 'M24 40 V18 a8 8 0 0 0 -16 0 V26';
  else if (sev === 2) d = 'M24 40 V22 L10 10';
  else if (sev === 1) d = 'M24 40 V22 Q24 12 12 8';
  else d = 'M24 40 V24 Q24 14 18 6';
  const head = sev >= 3 ? '<path d="M3 22 L8 30 L13 22" fill="none" stroke="currentColor" stroke-width="4"/>' : '';
  return '<svg viewBox="0 0 36 44" style="transform:scaleX(' + (dir > 0 ? -1 : 1) + ')"><path d="' + d + '" fill="none" stroke="currentColor" stroke-width="' + sw + '" stroke-linecap="square"/>' + head + '</svg>';
}
function updateHUD() {
  const g = G, p = g.player; if (!p) return;
  const tr = g.tr, sp = Math.hypot(p.vx, p.vy);
  const kmh = sp * KMH * (S.units ? .621 : 1);
  setText(hud.speed, String(Math.round(kmh)));
  const vtop = VTOP * p.team.top, gear = sp < 3 ? 'N' : String(Math.min(8, 1 + Math.floor(sp / vtop * 8)));
  setText(hud.gear, gear);
  const rt = raceTime();
  if (g.mode === 'quali') {
    const prov = isFinite(p.best) ? qualiProv(g, p.best) : 0;
    setHTML(hud.pos, prov ? 'P' + prov + '<small>/' + TEAMS.length + '</small>' : '<small>' + loc('hud.quali') + '</small>');
    hud.lapn.previousElementSibling.textContent = loc('hud.lap');
    setText(hud.lapn, p.lap < 1 ? loc('hud.outLap') : p.fin ? loc('hud.box') : Math.min(p.lap, QUALI_LAPS) + '/' + QUALI_LAPS);
    const el = p.lap >= 1 && !p.fin ? rt - p.lapStart : 0;
    setText(hud.time, fmtTime(p.fin ? p.best : el));
    setText(hud.sub, p.lap < 1 ? loc('hud.qStart', { t: fmtTime(qualiPole(g)) }) : p.last != null ? loc('hud.qPoleLast', { t: fmtTime(qualiPole(g)), last: fmtTime(p.last) }) : loc('hud.qPole', { t: fmtTime(qualiPole(g)) }));
    let dl = null;
    if (p.lap >= 1 && !p.fin && g.bestTrace && g.bestTrace[p.idx] >= 0) dl = el - g.bestTrace[p.idx];
    if (p.invalid && p.lap >= 1 && !p.fin) { hud.delta.hidden = false; hud.delta.className = 'inv'; setText(hud.delta, loc('hud.invalid')); }
    else if (dl != null) { hud.delta.hidden = false; hud.delta.className = dl <= 0 ? 'good' : 'bad'; setText(hud.delta, fmtDelta(dl)); }
    else hud.delta.hidden = true;
  } else if (g.mode === 'tt') {
    setHTML(hud.pos, p.lap >= 1 ? '<small>' + loc('hud.lap') + '</small> ' + p.lap : '<small>' + loc('hud.outLap') + '</small>');
    setText(hud.lapn, fmtTime(S.best[tr.def.id]));
    hud.lapn.previousElementSibling.textContent = loc('hud.record');
    const el = p.lap >= 1 ? rt - p.lapStart : 0;
    setText(hud.time, fmtTime(el));
    setText(hud.sub, p.last != null ? loc('hud.last', { t: fmtTime(p.last) }) : (p.lap < 1 ? loc('hud.cross') : ''));
    let dl = null;
    if (p.lap >= 1 && g.bestTrace && g.bestTrace[p.idx] >= 0) dl = el - g.bestTrace[p.idx];
    if (p.invalid && p.lap >= 1) { hud.delta.hidden = false; hud.delta.className = 'inv'; setText(hud.delta, loc('hud.invalid')); }
    else if (dl != null) { hud.delta.hidden = false; hud.delta.className = dl <= 0 ? 'good' : 'bad'; setText(hud.delta, fmtDelta(dl)); }
    else hud.delta.hidden = true;
  } else {
    const st = standings(), pos = st.indexOf(p) + 1;
    setHTML(hud.pos, 'P' + pos + '<small>/' + g.cars.length + '</small>');
    hud.lapn.previousElementSibling.textContent = loc('hud.lap');
    setText(hud.lapn, Math.min(g.laps, Math.max(1, p.lap)) + '/' + g.laps);
    setText(hud.time, fmtTime(rt));
    let sub = loc('hud.best', { t: fmtTime(p.best) });
    if (pos > 1 && g.phase === 'run') { const a = st[pos - 2], gap = (a.prog - p.prog) / Math.max(120, sp); sub = loc('hud.gap', { gap: gap < 60 ? '+' + gap.toFixed(1) : '', drv: drvName(a).split(' ').pop() }); }
    else if (pos === 1 && st[1] && g.phase === 'run') { const b = st[1], gap = (p.prog - b.prog) / Math.max(120, Math.hypot(b.vx, b.vy)); sub = loc('hud.lead', { gap: gap.toFixed(1) }); }
    setText(hud.sub, sub);
    hud.delta.hidden = true;
  }
  // corner call
  let shown = false;
  if (g.phase === 'run' && !p.fin) {
    const N = tr.n;
    for (const c of tr.corners) {
      const d = ((c.i - p.idx + N) % N) * tr.sp;
      if (d > 0 && d < 520 && c.v < VTOP * .82) {
        const r = c.v / VTOP, sev = r < .38 ? 3 : r < .55 ? 2 : r < .7 ? 1 : 0;
        const names = locl('hud.corners'), cols = ['#46d98a', '#ffd23f', '#ff8a2a', '#ff5a5a'];
        const gearS = Math.min(8, 1 + Math.floor(c.v / VTOP * 8));
        hud.corner.style.setProperty('--c', cols[sev]);
        setHTML(hud.corner, cornerSvg(c.dir, sev) + '<div>' + loc('hud.corner', { name: names[sev], g: gearS }) + '<small>' + Math.round(d * MPX / 10) * 10 + ' m</small></div>');
        shown = true; break;
      }
    }
  }
  hud.corner.hidden = !shown;
  // lights / countdown
  hud.lights.hidden = g.phase !== 'lights';
  if (g.phase === 'lights') { const ls = hud.lights.querySelectorAll('.pod'); for (let k = 0; k < 5; k++) ls[k].classList.toggle('on', k < g.lightsOn); }
  hud.tc.style.visibility = g.phase === 'lights' ? 'hidden' : '';
  simHUD(p);
  // weather and DRS
  hud.wx.hidden = !g.wet;
  const ds = drsState(p); hud.drs.hidden = !ds; if (ds && hud.drs.className !== ds) hud.drs.className = ds;
  // manual DRS: the uses left beside the badge and on the touch button
  const man = !!ds && g.drsMan, n = man && g.mode !== 'quali' ? String(Math.max(0, p.drsLeft)) : '';
  const dl = 'DRS' + (n ? '|' + n : ''); if (hud.drs.dataset.t !== dl) { hud.drs.dataset.t = dl; hud.drs.innerHTML = 'DRS' + (n ? '<i>' + n + '</i>' : ''); }
  hud.tdrs.hidden = !man; if (man) { if (hud.tdrs.className !== 'tb ' + ds) hud.tdrs.className = 'tb ' + ds; setText(hud.tdrsN, n || '∞'); }
  $('h-tr').classList.toggle('drs', ds === 'on');
  if (g.phase === 'count') { hud.count.hidden = false; hud.count.className = ''; setText(hud.count, String(Math.max(1, g.countN))); }
  else if (g.goT > 0) { hud.count.hidden = false; hud.count.className = 'go'; setText(hud.count, loc('hud.go')); }
  else hud.count.hidden = true;
  hud.wrong.hidden = !(p.wrongT > .8);
  // minimap
  mapCtx.clearRect(0, 0, 100, 100); mapCtx.drawImage(miniBg, 0, 0);
  for (const c of g.cars) { const q = miniM.map(c.x, c.y); mapCtx.fillStyle = css(c.team.a); mapCtx.fillRect(q[0] - 2, q[1] - 2, 5, 5); if (c.player) { mapCtx.strokeStyle = '#fff'; mapCtx.lineWidth = 1.5; mapCtx.strokeRect(q[0] - 3.5, q[1] - 3.5, 8, 8); } }
  if (g.ghost && g.mode === 'tt') { const fi = Math.floor((g.t - (g.recStart || 0)) * 60) * 3, F = g.ghost.f; if (p.lap >= 1 && fi + 1 < F.length) { const q = miniM.map(F[fi], F[fi + 1]); mapCtx.fillStyle = '#cfe6ff'; mapCtx.fillRect(q[0] - 2, q[1] - 2, 4, 4); } }
}
let toastT = 0;
function toast(msg, cls) { const t = $('toast'); t.textContent = msg; t.className = 'on' + (cls ? ' ' + cls : ''); toastT = 1.8; }
