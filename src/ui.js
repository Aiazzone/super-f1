'use strict';
// ================= UI =================
const ui = $('ui');
const ICON_BACK = '<svg viewBox="0 0 24 24"><path d="M15 4 7 12l8 8" fill="none" stroke="currentColor" stroke-width="3"/></svg>';
function screen(html, cls) { toastT = 0; $('toast').className = ''; ui.innerHTML = '<div class="screen ' + (cls || '') + '">' + html + '</div>'; const s = ui.firstChild; s.querySelectorAll('[data-a]').forEach(b => b.addEventListener('click', e => { audioInit(); beep(660, .05, .04); ACTIONS[b.dataset.a](b.dataset.v, b); })); return s; }
function bar(title, back) { return '<div class="bar"><button class="back" data-a="' + (back || 'title') + '" aria-label="' + loc('ui.back') + '">' + ICON_BACK + '</button><h2>' + title + '</h2></div>'; }
function flagHTML(t) { return '<span class="fl"><i style="background:' + css(t.a) + '"></i><i style="background:' + css(t.b) + '"></i></span>'; }
function showHUD(on) { $('hud').hidden = !on; $('touch').hidden = !(on && (S.touch === 1 || (S.touch === 0 && (usedTouch || matchMedia('(pointer:coarse)').matches)))); }
let pending = null;
const ACTIONS = {
  title: () => showTitle(),
  champ: () => showChamp(),
  race: () => { pending = { mode: 'race' }; showTracks(); },
  tt: () => { pending = { mode: 'tt' }; showTracks(); },
  team: () => showTeam(),
  set: () => showSettings(),
  pick: v => { startGame(Object.assign({}, pending, { track: v, stage: pending.mode !== 'tt' && S.quali ? 'quali' : null })); },
  laps: v => { S.laps = +v; save(); showTracks(); },
  startChamp: () => { const r = S.champ.round; startGame({ mode: 'champ', track: champCal()[r].id, stage: S.quali ? 'quali' : null }); },
  newChamp: () => { S.champ = newChampData(); save(); showChamp(); },
  resume: () => resume(),
  restart: () => { const o = G.opts; startGame(o); },
  quit: () => { quitToMenu(); },
  again: () => { const o = G.opts; startGame(o.mode === 'tt' ? o : { mode: o.mode, track: o.track, stage: S.quali ? 'quali' : null }); },
  qgo: () => { startGame(G.qnext); },
  qagain: () => { startGame(Object.assign({}, G.opts)); },
  qend: () => { resume(); showQualiResults(); },
  next: () => { if (S.champ && S.champ.round < champCal().length) ACTIONS.startChamp(); else showChamp(); },
  standings: () => showChamp(),
  lan: () => showNet(),
  netBack: () => { netClose(); NET.view = false; NET.probe = null; NET.mode = null; NET.err = ''; showTitle(); },
  netLobby: () => netBackToLobby(),
  install: () => installApp(),
};
function showTitle() {
  showHUD(false); if (NET.ws) netClose(); NET.view = false;
  if (!G || !G.demo) startDemo();
  const won = Object.values(S.medals).filter(m => m === 3).length;
  screen('<div class="logo"><h1>Super<br><span>F1</span></h1><div class="kerb">' + '<i></i>'.repeat(12) + '</div><p>' + loc('ui.title.blurb') + '</p></div>' +
    '<div class="tmenu"><button class="btn go" data-a="champ">' + loc('ui.title.champ') + '<small>' + (S.champ ? loc('ui.title.champRound', { n: Math.min(champCal().length, S.champ.round + 1), tot: champCal().length }) : loc('ui.title.champNew', { n: TEAMS.length })) + '</small></button>' +
    '<div class="row"><button class="btn" data-a="race">' + loc('ui.title.race') + '</button><button class="btn" data-a="tt">' + loc('ui.title.tt') + '</button></div>' +
    '<div class="row"><button class="btn" data-a="lan">' + loc('ui.title.lan') + '</button><button class="btn" data-a="team">' + loc('ui.title.team') + '</button></div>' +
    '<div class="row"><button class="btn" data-a="set">' + loc('ui.title.set') + '</button>' + (canInstall() ? '<button class="btn" data-a="install">' + loc('ui.title.install') + '</button>' : '') + '</div>' +
    '<div class="tstat"><span>' + loc('ui.title.golds', { n: won, tot: TRACKS.length }) + '</span><span>' + loc(S.wins === 1 ? 'ui.title.win' : 'ui.title.wins', { n: S.wins }) + '</span><span>' + loc(S.titles === 1 ? 'ui.title.title1' : 'ui.title.titles', { n: S.titles }) + '</span><span>' + flagHTML(TEAMS[S.team]) + TEAMS[S.team].name + '</span></div></div>', 'clear');
  ui.firstChild.id = 's-title';
}
function refreshInstall() { if (ui.firstChild && ui.firstChild.id === 's-title') showTitle(); }
function startDemo() {
  const id = TRACKS[Math.floor(Math.random() * TRACKS.length)].id;
  try { makeRace({ track: id, mode: 'race', demo: true, laps: 99 }); G.opts = null; } catch (e) { console.error(e); }
}
// the country of a circuit: its flag and its name
function countryTag(t) { return t.country ? '<span class="ctry">' + flagImg(t.country, 18, 12) + loc('country.' + t.country) + '</span>' : ''; }
function trackCard(t, sel) {
  const id = t.id, b = S.best[id], m = S.medals[id] || 0;
  return '<button class="panel trk' + (sel ? ' sel' : '') + '" data-a="pick" data-v="' + id + '"><canvas width="220" height="168" data-trk="' + id + '"></canvas><div class="mid">' + countryTag(t) + '<b>' + t.name + '</b><span>' + t.blurb + '</span><span>' + dec(geometry(id).len * MPX / 1000, 2) + ' km · ' + t.place + '</span><div class="best"><i class="medal m' + m + '"></i>' + fmtTime(b) + '</div></div></button>';
}
function paintCards(root) { root.querySelectorAll('canvas[data-trk]').forEach(c => { const x = c.getContext('2d'); x.clearRect(0, 0, c.width, c.height); drawOutline(x, geometry(c.dataset.trk), [c.width, c.height], 14, 5, '#e6e6e0'); }); }
function showTracks() {
  const isTT = pending.mode === 'tt';
  const lapsSeg = isTT ? '' : S.sim ? '<div class="panel opt"><div><b>' + loc('ui.tr.lapsSim', { n: SIM_LAPS }) + '</b><span>' + loc('ui.tr.lapsSimD') + '</span></div></div>' : '<div class="panel opt"><div><b>' + loc('ui.tr.laps') + '</b><span>' + loc('ui.tr.lapsD') + '</span></div><div class="seg">' + [3, 5, 8, 10].map(n => '<button data-a="laps" data-v="' + n + '" class="' + (S.laps === n ? 'on' : '') + '">' + n + '</button>').join('') + '</div></div>';
  const info = isTT ? '<p class="note">' + loc('ui.tr.ttInfo') + '</p>' : '<p class="note">' + (S.quali ? loc('ui.tr.infoQuali', { n: QUALI_LAPS }) : loc('ui.tr.infoGrid')) + ' ' + loc('ui.tr.infoRivals', { n: TEAMS.length - 1, lvl: DIFF[S.diff].n.toLowerCase(), wx: WX[S.wx | 0].toLowerCase() }) + ' ' + (S.drs ? loc('ui.tr.infoDrsMan', { n: drsUses(S.sim ? SIM_LAPS : S.laps) }) : loc('ui.tr.infoDrsAuto')) + '</p>';
  const s = screen(bar(isTT ? loc('ui.title.tt') : loc('ui.title.race')) + '<div class="scroll"><div class="wrap">' + lapsSeg + '<div class="tgrid">' + TRACKS.map(t => trackCard(t)).join('') + '</div>' + info + '</div></div>');
  paintCards(s);
}
// Figures shown in the Scuderia screen, computed from the same formulas physics() uses.
function carFigures(t) {
  const vtop = VTOP * t.top; let v = 0, time = 0;
  while (v < 200 && time < 30) { const a = ACC * t.power * Math.max(0, 1 - (v / vtop) ** 2) * (v < 60 ? .85 + v / 400 : 1) - v * .06; v += a * .005; time += .005; }
  let d = 0; v = 300; while (v > 100) { const a = BRAKE * t.brake + v * .06; d += v * .005; v -= a * .005; }
  return { top: vtop * KMH, acc: time, brake: d * MPX, grip: t.grip, agil: t.agil };
}
function showTeam() {
  let i = S.team;
  const s = screen(bar(loc('ui.title.team')) + '<div class="scroll team-scroll"><div class="wrap"><div class="gar"><div class="turn"><button class="arr" id="tp" aria-label="' + loc('ui.team.prev') + '"><svg viewBox="0 0 24 24"><path d="M15 4 7 12l8 8" fill="none" stroke="currentColor" stroke-width="3"/></svg></button><canvas id="turnc" width="64" height="48" title="' + loc('ui.team.dragT') + '"></canvas><button class="arr" id="tn" aria-label="' + loc('ui.team.next') + '"><svg viewBox="0 0 24 24"><path d="M9 4l8 8-8 8" fill="none" stroke="currentColor" stroke-width="3"/></svg></button></div><div class="pix drag-hint">' + loc('ui.team.drag') + '</div><div class="ginfo" id="ginfo"></div></div></div></div>');
  const tc = $('turnc'), tx = tc.getContext('2d'); let a = -.5, hold = 0, drag = null;
  const F = TEAMS.map(carFigures), mph = S.units ? .621 : 1, u = S.units ? 'mph' : 'km/h';
  const pct = v => (v >= 1 ? '+' : '−') + dec(Math.abs((v - 1) * 100), 1) + '%';
  const STATS = [
    [loc('ui.team.top'), f => f.top, f => Math.round(f.top * mph) + ' ' + u, 1],
    [loc('ui.team.acc'), f => f.acc, f => dec(f.acc, 2) + ' s', -1, '0-200 km/h'],
    [loc('ui.team.brake'), f => f.brake, f => Math.round(f.brake) + ' m', -1, loc('ui.team.brakeT')],
    [loc('ui.team.grip'), f => f.grip, f => pct(f.grip), 1],
    [loc('ui.team.agil'), f => f.agil, f => pct(f.agil), 1],
  ];
  const info = () => {
    const t = TEAMS[i], f = F[i], col = css(t.b === 0xf2efe6 || t.b === t.a ? t.a : t.b);
    const rows = STATS.map(st => {
      const vals = F.map(st[1]), lo = Math.min(...vals), hi = Math.max(...vals), v = st[1](f);
      let k = hi > lo ? (v - lo) / (hi - lo) : 1; if (st[3] < 0) k = 1 - k;
      return '<div class="stat"><span title="' + (st[4] || '') + '">' + st[0] + '</span><div class="tr"><i style="width:' + Math.round(22 + k * 78) + '%;background:' + col + '"></i></div><b>' + st[2](f) + '</b></div>';
    }).join('');
    $('ginfo').innerHTML = '<div class="pix" style="color:var(--mute)">' + loc('ui.team.ai', { drv: t.drv }) + '</div><h3>' + t.name + '</h3><p>' + t.blurb + '</p>' + rows +
      '<p class="note">' + loc('ui.team.note', { n: TEAMS.length }) + '</p>' +
      '<div class="chips">' + TEAMS.map((tt, k) => '<button class="tchip' + (k === i ? ' on' : '') + '" data-k="' + k + '" aria-label="' + tt.name + '"><i style="background:' + css(tt.a) + '"></i><i style="background:' + css(tt.b) + '"></i></button>').join('') + '</div>' +
      '<button class="btn ' + (i === S.team ? '' : 'go') + '" id="tsel">' + (i === S.team ? loc('ui.team.yours') : loc('ui.team.pick', { team: t.name })) + '</button>';
    $('ginfo').querySelectorAll('.tchip').forEach(b => b.onclick = () => { i = +b.dataset.k; info(); });
    $('tsel').onclick = () => { S.team = i; save(); beep(880, .08, .05); info(); };
  };
  $('tp').onclick = () => { i = (i + TEAMS.length - 1) % TEAMS.length; info(); };
  $('tn').onclick = () => { i = (i + 1) % TEAMS.length; info(); };
  tc.addEventListener('pointerdown', e => { drag = e.clientX; try { tc.setPointerCapture(e.pointerId); } catch (_) { } });
  tc.addEventListener('pointermove', e => { if (drag == null) return; a -= (e.clientX - drag) * .02; drag = e.clientX; hold = 2; });
  const up = () => { drag = null; }; tc.addEventListener('pointerup', up); tc.addEventListener('pointercancel', up);
  info();
  let last = performance.now();
  const spin = (now) => {
    if (!document.body.contains(tc)) return;
    const dt = Math.min(.1, ((now || last) - last) / 1000); last = now || last;
    if (drag == null) { if (hold > 0) hold -= dt; else a += dt * .6; }
    tx.clearRect(0, 0, 64, 48); tx.globalAlpha = .3; drawStackShadowLive(tx, carModel(TEAMS[i]), 32, 30, a); tx.globalAlpha = 1; drawStackLive(tx, carModel(TEAMS[i]), 32, 30, a);
    requestAnimationFrame(spin);
  };
  spin();
}
let setTab = 0;
const SET_TABS = ['ui.tab.play', 'ui.tab.gfx', 'ui.tab.audio', 'ui.tab.ctrl', 'ui.tab.data'];   // text keys, resolved when shown
function showSettings() {
  const row = (t, d, key, opts, col) => '<div class="panel opt' + (col ? ' col' : '') + '"><div><b>' + t + '</b><span>' + d + '</span></div><div class="seg">' + opts.map((o, k) => '<button data-k="' + key + '" data-v="' + k + '" class="' + (S[key] === k ? 'on' : '') + '">' + o + '</button>').join('') + '</div></div>';
  const OO = [loc('ui.off'), loc('ui.on')];
  const pages = [
    () => row(loc('opt.lang'), loc('opt.langD'), 'lang', LANGS.map(l => l[1])) +
      row(loc('ui.set.diff'), loc('ui.set.diffD'), 'diff', DIFF.map(d => d.n)) +
      row(loc('ui.set.sim'), loc('ui.set.simD', { n: SIM_LAPS }), 'sim', OO) +
      row(loc('ui.set.dmg'), loc('ui.set.dmgD'), 'dmg', OO) +
      row(loc('ui.set.quali'), loc('ui.set.qualiD', { n: QUALI_LAPS }), 'quali', OO) +
      row(loc('ui.set.champ'), loc('ui.set.champD'), 'champLen', [loc('ui.set.champShort'), loc('ui.set.champFull')]) +
      row(loc('ui.set.wx'), loc('ui.set.wxD'), 'wx', WX) +
      row(loc('ui.set.steer'), (STEER[S.steer] || STEER[0]).d, 'steer', STEER.map(x => x.n), true) +
      '<p class="note">' + loc('ui.set.steerNote') + '</p>',
    () => row(loc('ui.set.cam'), loc('ui.set.camD'), 'cam', [loc('ui.set.camFollow'), loc('ui.set.camFixed')]) +
      row(loc('ui.set.extra'), loc('ui.set.extraD'), 'extra', OO) +
      row(loc('ui.set.units'), loc('ui.set.unitsD'), 'units', ['km/h', 'mph']),
    () => row(loc('ui.set.audio'), loc('ui.set.audioD'), 'audio', OO) + row(loc('ui.set.music'), loc('ui.set.musicD'), 'music', OO) + row(loc('ui.set.crowd'), loc('ui.set.crowdD'), 'crowd', OO) +
      row(loc('ui.set.radio'), loc('ui.set.radioD'), 'radio', [loc('ui.set.radioMute'), loc('ui.set.radioOn'), loc('ui.set.radioVoice')]),
    () => row(loc('ui.set.touch'), loc('ui.set.touchD'), 'touch', [loc('ui.set.auto'), loc('ui.yes'), loc('ui.no')]) +
      row('DRS', loc('ui.set.drsD'), 'drs', [loc('ui.set.drsAuto'), loc('ui.set.drsMan')]) +
      row(loc('ui.set.vib'), loc('ui.set.vibD'), 'vib', OO) +
      '<div class="panel opt"><div><b>' + loc('ui.set.kb') + '</b><span>' + loc('ui.set.kbD') + '</span></div></div>' +
      '<div class="panel opt"><div><b>' + loc('ui.set.pad') + '</b><span>' + loc('ui.set.padD') + '</span></div></div>',
    () => '<div class="panel opt"><div><b>' + loc('ui.set.wipe') + '</b><span>' + loc('ui.set.wipeD') + '</span></div><button class="btn sm" id="wipe">' + loc('ui.set.wipeBtn') + '</button></div>',
  ];
  const s = screen(bar(loc('ui.title.set')) + '<div class="scroll"><div class="set"><div class="tabs" role="tablist">' +
    SET_TABS.map((t, k) => '<button role="tab" aria-selected="' + (k === setTab) + '" data-tab="' + k + '" class="' + (k === setTab ? 'on' : '') + '">' + loc(t) + '</button>').join('') + '</div>' +
    pages[setTab]() + '</div></div>');
  s.querySelectorAll('.tabs button').forEach(b => b.onclick = () => { setTab = +b.dataset.tab; beep(660, .05, .04); showSettings(); });
  s.querySelectorAll('.seg button').forEach(b => b.onclick = () => { S[b.dataset.k] = +b.dataset.v; if (b.dataset.k === 'audio' && S.audio) { audioInit(); } save(); if (b.dataset.k === 'lang') applyLang(); showSettings(); });
  const w = $('wipe'); if (w) w.onclick = () => { if (w.dataset.sure) { Object.assign(S, { best: {}, ghost: {}, medals: {}, champ: null, titles: 0, wins: 0 }); save(); showSettings(); toast(loc('ui.set.wiped')); } else { w.dataset.sure = 1; w.textContent = loc('ui.set.wipeSure'); } };
}
const POINTS = [25, 18, 15, 12, 10, 8, 6, 4, 2, 1, 0];
function champTable() {
  const pts = S.champ ? S.champ.pts : TEAMS.map(() => 0);
  const rows = TEAMS.map((t, i) => ({ t, i, p: pts[i] || 0 })).sort((a, b) => b.p - a.p || a.i - b.i);
  return '<table class="board">' + rows.map((r, k) => '<tr class="' + (r.i === S.team ? 'you' : '') + '"><td>' + (k + 1) + '</td><td>' + flagHTML(r.t) + (r.i === S.team ? loc('ui.you') : r.t.drv) + '</td><td class="g">' + r.t.name + '</td><td class="t">' + r.p + '</td></tr>').join('') + '</table>';
}
function showChamp() {
  showHUD(false); if (!G || !G.demo) startDemo();
  if (!S.champ) { S.champ = newChampData(); save(); }
  const C = S.champ, CAL = champCal(), done = C.round >= CAL.length;
  if (done && !C.party && C.pts.indexOf(Math.max(...C.pts)) === S.team) { C.party = 1; save(); setTimeout(() => celebrate(1, loc('ui.ch.champion'), loc('ui.ch.worldTitle', { team: TEAMS[S.team].name }), 6), 200); }
  const cal = CAL.map((t, k) => { const r = C.res[k]; return '<div class="panel trk' + (k === C.round ? ' sel' : '') + '" style="cursor:default"><canvas width="220" height="168" data-trk="' + t.id + '"></canvas><div class="mid"><span class="pix" style="color:var(--hot)">GP ' + (k + 1) + '</span>' + countryTag(t) + '<b>' + t.name + '</b><span>' + (r ? loc(POINTS[r - 1] === 1 ? 'ui.ch.result1' : 'ui.ch.result', { pos: r, n: POINTS[r - 1] }) : (k === C.round ? loc('ui.ch.next', { n: S.sim ? SIM_LAPS : S.laps }) : loc('ui.ch.later'))) + '</span></div></div>'; }).join('');
  let head = '';
  if (done) { const pts = C.pts, best = pts.indexOf(Math.max(...pts)); head = '<div class="plate rtime"><div class="pix">' + loc('ui.ch.over') + '</div><div class="big">' + (best === S.team ? loc('ui.ch.champion') : 'P' + (TEAMS.map((t, i) => i).sort((a, b) => pts[b] - pts[a]).indexOf(S.team) + 1)) + '</div><div class="sub">' + (best === S.team ? loc('ui.ch.titleFor', { team: TEAMS[S.team].name }) : loc('ui.ch.titleTo', { drv: TEAMS[best].drv })) + '</div></div>'; }
  const acts = done ? '<div class="acts"><button class="btn go" data-a="newChamp">' + loc('ui.ch.new') + '</button><button class="btn" data-a="title">' + loc('ui.menu') + '</button></div>' :
    '<div class="acts"><button class="btn go" data-a="startChamp">' + (C.round ? 'GP ' + (C.round + 1) + ': ' + CAL[C.round].name : loc('ui.ch.start')) + '</button>' + (C.round ? '<button class="btn" data-a="newChamp">' + loc('ui.restart') + '</button>' : '') + '</div>';
  const s = screen(bar(loc('ui.title.champ')) + '<div class="scroll"><div class="wrap">' + head + '<div class="res"><div style="display:flex;flex-direction:column;gap:10px">' + cal + '</div><div class="panel side"><h3>' + loc('ui.ch.standings', { lvl: DIFF[S.diff].n }) + '</h3>' + champTable() + '<p class="note">' + loc('ui.ch.pointsNote') + ' ' + (S.quali ? loc('ui.ch.noteQuali') : loc('ui.ch.noteRev')) + '</p></div></div>' + acts + '</div></div>');
  paintCards(s);
}
function loading(t, then, o) {
  const L = $('loading'); L.hidden = false; $('l-ss').innerHTML = (t.country ? flagImg(t.country, 24, 16) + ' ' + loc('country.' + t.country) + ' · ' : '') + t.place + (o && o.stage === 'quali' ? ' · ' + loc('ui.quali') : '') + (o && o.wx ? ' · ' + wetLabel(o.wx) : ''); $('l-name').textContent = t.name; $('l-blurb').textContent = t.blurb;
  setTimeout(() => { try { then(); } catch (e) { console.error(e); } L.hidden = true; }, 40);
}
function startGame(opts) {
  audioInit(); fxStop(); radioStop(); boardStop();
  const t = TRACKS.find(x => x.id === opts.track);
  if (opts.wx == null) opts.wx = opts.mode === 'tt' ? 0 : rollWeather();   // one draw for qualifying and race
  ui.innerHTML = '';
  loading(t, () => {
    const tr = fullTrack(opts.track); refLap(tr);
    makeRace({ track: opts.track, mode: opts.stage === 'quali' ? 'quali' : opts.mode, laps: opts.mode === 'tt' ? 0 : S.laps, grid: opts.grid, wx: opts.wx });
    G.opts = opts; showHUD(true);
    $('h-unit').textContent = S.units ? 'mph' : 'km/h';
    for (const k in _hc) delete _hc[k];
    if (G.wet) toast(loc('ui.wetGrip', { wx: wetLabel(G.wet), n: Math.round(WET_GRIP * G.wet * 100) }));
  }, opts);
}
function pause() {
  if (!G || G.demo || G.paused || G.netMenu) return;
  if (G.net) { G.netMenu = true; screen('<div class="panel dlg"><h2>' + loc('ui.menu') + '</h2><p>' + loc('ui.p.net') + '</p><button class="btn go" data-a="resume">' + loc('ui.p.resume') + '</button><button class="btn" data-a="netLobby">' + loc('ui.p.leave') + '</button></div>'); return; }
  G.paused = true; engineSet(0, 0, false);
  screen('<div class="panel dlg"><h2>' + loc('ui.p.pause') + '</h2><p>' + G.tr.def.name + '</p><div class="keys"><kbd>← →</kbd><span>' + loc('ui.p.steer') + '</span><kbd>↑</kbd><span>' + loc('ui.p.accel') + '</span><kbd>' + loc('ui.p.kBrake') + '</kbd><span>' + loc('ui.p.brake') + '</span><kbd>E / Shift</kbd><span>DRS</span><kbd>R</kbd><span>' + loc('ui.p.reset') + '</span><kbd>P</kbd><span>' + loc('ui.p.pause') + '</span></div><button class="btn go" data-a="resume">' + loc('ui.p.resume') + '</button>' + (G.mode === 'quali' ? '<button class="btn" data-a="qend">' + loc('ui.p.qend') + '</button>' : '') + '<button class="btn" data-a="restart">' + loc('ui.restart') + '</button><button class="btn" data-a="quit">' + loc('ui.quit') + '</button></div>');
}
function resume() { if (!G) return; G.paused = false; G.netMenu = false; ui.innerHTML = ''; lastT = performance.now(); accT = 0; }
function quitToMenu() { fxStop(); radioStop(); boardStop(); if (G) G.active = false; G = null; showTitle(); }
$('h-pause').addEventListener('click', () => pause());
function showResults() {
  const g = G, p = g.player, tr = g.tr; showHUD(false); cupAway(); radioStop(); boardStop();
  const st = standings(), pos = st.indexOf(p) + 1, leader = st[0];
  const avg = tr.len / Math.max(20, isFinite(leader.best) ? leader.best : 40);
  const fast = st.reduce((a, c) => c.best < a.best ? c : a, st[0]);
  const rows = st.map((c, k) => {
    let gap;
    if (c.out) gap = loc('ui.r.out');
    else if (k === 0) gap = fmtTime(c.fin ? c.finT : raceTime());
    else if (c.fin) gap = '+' + (c.finT - leader.finT).toFixed(2);
    else { const d = (leader.prog - c.prog); gap = d > tr.len ? loc(Math.floor(d / tr.len) === 1 ? 'ui.r.lapDown' : 'ui.r.lapsDown', { n: Math.floor(d / tr.len) }) : '+' + (d / avg + 0).toFixed(1); }
    return '<tr class="' + (c.player ? 'you' : '') + '"><td>' + (k + 1) + '</td><td>' + flagHTML(c.team) + (c.player ? loc('ui.you') : netEsc(drvName(c))) + (c === fast ? ' <span class="chip purple" style="font-size:13px;padding:2px 5px">' + loc('ui.r.fl') + '</span>' : '') + '</td><td class="g">' + fmtTime(c.best) + '</td><td class="t">' + gap + '</td></tr>';
  }).join('');
  let extra = '', acts;
  if (g.mode === 'champ') {
    const C = S.champ;
    if (C && C.res.length === C.round) { st.forEach((c, k) => { const ti = TEAMS.indexOf(c.team); C.pts[ti] = (C.pts[ti] || 0) + (POINTS[k] || 0); }); C.res.push(pos); C.round++; if (pos === 1) S.wins++; if (C.round >= champCal().length) { const best = C.pts.indexOf(Math.max(...C.pts)); if (best === S.team) S.titles++; } save(); }
    extra = '<div class="panel side"><h3>' + loc('ui.r.after', { n: C.round }) + '</h3>' + champTable() + '</div>';
    acts = C.round < champCal().length ? '<button class="btn go" data-a="next">GP ' + (C.round + 1) + '</button><button class="btn" data-a="standings">' + loc('ui.r.cal') + '</button><button class="btn" data-a="title">' + loc('ui.menu') + '</button>' : '<button class="btn go" data-a="standings">' + loc('ui.r.final') + '</button><button class="btn" data-a="title">' + loc('ui.menu') + '</button>';
  } else if (g.net) { acts = '<button class="btn go" data-a="netLobby">' + loc('ui.r.lobby') + '</button><button class="btn" data-a="netBack">' + loc('ui.quit') + '</button>'; }
  else { if (pos === 1 && !p.out) { S.wins++; save(); } acts = '<button class="btn go" data-a="again">' + loc('ui.r.again') + '</button><button class="btn" data-a="title">' + loc('ui.menu') + '</button>'; }
  const chip = p.out ? '<span class="chip">' + loc('ui.r.out') + '</span>' : pos === 1 ? '<span class="chip gold">' + loc('ui.r.win') + '</span>' : pos <= 3 ? '<span class="chip ' + (pos === 2 ? 'silver' : 'bronze') + '">' + loc('ui.r.podium') + '</span>' : '';
  const s = screen(bar(tr.def.name, 'title') + '<div class="scroll"><div class="wrap"><div class="res"><div style="display:flex;flex-direction:column;gap:12px"><div class="plate rtime"><div class="pix">' + loc('ui.r.finish', { team: TEAMS[S.team].name }) + '</div><div class="big">P' + pos + '</div><div class="sub">' + chip + '<span>' + loc('ui.r.best', { t: fmtTime(p.best) }) + '</span>' + (g.mode === 'champ' ? '<span>' + loc((POINTS[pos - 1] || 0) === 1 ? 'ui.r.pt1' : 'ui.r.pts', { n: POINTS[pos - 1] || 0 }) + '</span>' : '') + '</div></div>' + extra + '</div><div class="panel side"><h3>' + loc('ui.r.board', { n: g.laps }) + '</h3><table class="board">' + rows + '</table></div></div><div class="acts">' + acts + '</div></div></div>');
  g.phase = 'done';
}
