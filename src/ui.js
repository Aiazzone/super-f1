'use strict';
// ================= UI =================
const ui = $('ui');
const ICON_BACK = '<svg viewBox="0 0 24 24"><path d="M15 4 7 12l8 8" fill="none" stroke="currentColor" stroke-width="3"/></svg>';
function screen(html, cls) { toastT = 0; $('toast').className = ''; ui.innerHTML = '<div class="screen ' + (cls || '') + '">' + html + '</div>'; const s = ui.firstChild; s.querySelectorAll('[data-a]').forEach(b => b.addEventListener('click', e => { audioInit(); beep(660, .05, .04); ACTIONS[b.dataset.a](b.dataset.v, b); })); return s; }
function bar(title, back) { return '<div class="bar"><button class="back" data-a="' + (back || 'title') + '" aria-label="Indietro">' + ICON_BACK + '</button><h2>' + title + '</h2></div>'; }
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
  startChamp: () => { const r = S.champ.round; startGame({ mode: 'champ', track: TRACKS[r].id, stage: S.quali ? 'quali' : null }); },
  newChamp: () => { S.champ = { round: 0, pts: TEAMS.map(() => 0), res: [] }; save(); showChamp(); },
  resume: () => resume(),
  restart: () => { const o = G.opts; startGame(o); },
  quit: () => { quitToMenu(); },
  again: () => { const o = G.opts; startGame(o.mode === 'tt' ? o : { mode: o.mode, track: o.track, stage: S.quali ? 'quali' : null }); },
  qgo: () => { startGame(G.qnext); },
  qagain: () => { startGame(Object.assign({}, G.opts)); },
  qend: () => { resume(); showQualiResults(); },
  next: () => { if (S.champ && S.champ.round < TRACKS.length) ACTIONS.startChamp(); else showChamp(); },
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
  screen('<div class="logo"><h1>Super<br><span>F1</span></h1><div class="kerb">' + '<i></i>'.repeat(12) + '</div><p>Monoposto in pixel su quattro circuiti ispirati ai grandi tracciati del mondiale. Un campionato da vincere.</p></div>' +
    '<div class="tmenu"><button class="btn go" data-a="champ">Campionato<small>' + (S.champ ? 'Gara ' + Math.min(TRACKS.length, S.champ.round + 1) + ' di ' + TRACKS.length : '4 Gran Premi · ' + TEAMS.length + ' piloti') + '</small></button>' +
    '<div class="row"><button class="btn" data-a="race">Gara singola</button><button class="btn" data-a="tt">Prova a tempo</button></div>' +
    '<div class="row"><button class="btn" data-a="lan">Gioca in LAN</button><button class="btn" data-a="team">Scuderia</button></div>' +
    '<div class="row"><button class="btn" data-a="set">Opzioni</button>' + (canInstall() ? '<button class="btn" data-a="install">Installa app</button>' : '') + '</div>' +
    '<div class="tstat"><span><b>' + won + '</b>/' + TRACKS.length + ' ori</span><span><b>' + S.wins + '</b> vittorie</span><span><b>' + S.titles + '</b> titoli</span><span>' + flagHTML(TEAMS[S.team]) + TEAMS[S.team].name + '</span></div></div>', 'clear');
  ui.firstChild.id = 's-title';
}
function refreshInstall() { if (ui.firstChild && ui.firstChild.id === 's-title') showTitle(); }
function startDemo() {
  const id = TRACKS[Math.floor(Math.random() * TRACKS.length)].id;
  try { makeRace({ track: id, mode: 'race', demo: true, laps: 99 }); G.opts = null; } catch (e) { console.error(e); }
}
function trackCard(t, sel) {
  const id = t.id, b = S.best[id], m = S.medals[id] || 0;
  return '<button class="panel trk' + (sel ? ' sel' : '') + '" data-a="pick" data-v="' + id + '"><canvas width="220" height="168" data-trk="' + id + '"></canvas><div class="mid"><b>' + t.name + '</b><span>' + t.blurb + '</span><span>' + (geometry(id).len * MPX / 1000).toFixed(2).replace('.', ',') + ' km · ' + t.place + '</span><div class="best"><i class="medal m' + m + '"></i>' + fmtTime(b) + '</div></div></button>';
}
function paintCards(root) { root.querySelectorAll('canvas[data-trk]').forEach(c => { const x = c.getContext('2d'); x.clearRect(0, 0, c.width, c.height); drawOutline(x, geometry(c.dataset.trk), [c.width, c.height], 14, 5, '#e6e6e0'); }); }
function showTracks() {
  const isTT = pending.mode === 'tt';
  const lapsSeg = isTT ? '' : S.sim ? '<div class="panel opt"><div><b>Giri: ' + SIM_LAPS + '</b><span>Benzina e gomme attive: serve un pit stop. Si cambia in Opzioni → Giocabilità</span></div></div>' : '<div class="panel opt"><div><b>Giri</b><span>Durata della gara</span></div><div class="seg">' + [3, 5, 8, 10].map(n => '<button data-a="laps" data-v="' + n + '" class="' + (S.laps === n ? 'on' : '') + '">' + n + '</button>').join('') + '</div></div>';
  const info = isTT ? '<p class="note">Giri lanciati senza avversari. Il fantasma del tuo giro migliore corre con te. Uscire con tutte le ruote dalla pista annulla il giro. Medaglie: oro, argento, bronzo in base al tempo di riferimento del circuito.</p>' : '<p class="note">' + (S.quali ? 'Prima le qualifiche: un giro di lancio e ' + QUALI_LAPS + ' giri cronometrati decidono la griglia. ' : 'Partenza dal centro della griglia. ') + (TEAMS.length - 1) + ' avversari, livello ' + DIFF[S.diff].n.toLowerCase() + '. Meteo: ' + WX[S.wx | 0].toLowerCase() + '. La scia dà velocità sul rettilineo. ' + (S.drs ? 'DRS manuale: ' + drsUses(S.sim ? SIM_LAPS : S.laps) + ' usi in gara, dal 2° giro, solo nelle zone segnate.' : 'Il DRS si apre da solo se sei entro 1 s da chi ti precede.') + '</p>';
  const s = screen(bar(isTT ? 'Prova a tempo' : 'Gara singola') + '<div class="scroll"><div class="wrap">' + lapsSeg + '<div class="tgrid">' + TRACKS.map(t => trackCard(t)).join('') + '</div>' + info + '</div></div>');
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
  const s = screen(bar('Scuderia') + '<div class="scroll team-scroll"><div class="wrap"><div class="gar"><div class="turn"><button class="arr" id="tp" aria-label="Precedente"><svg viewBox="0 0 24 24"><path d="M15 4 7 12l8 8" fill="none" stroke="currentColor" stroke-width="3"/></svg></button><canvas id="turnc" width="64" height="48" title="Trascina per ruotare"></canvas><button class="arr" id="tn" aria-label="Successiva"><svg viewBox="0 0 24 24"><path d="M9 4l8 8-8 8" fill="none" stroke="currentColor" stroke-width="3"/></svg></button></div><div class="pix drag-hint">Trascina la vettura per girarla</div><div class="ginfo" id="ginfo"></div></div></div></div>');
  const tc = $('turnc'), tx = tc.getContext('2d'); let a = -.5, hold = 0, drag = null;
  const F = TEAMS.map(carFigures), mph = S.units ? .621 : 1, u = S.units ? 'mph' : 'km/h';
  const pct = v => (v >= 1 ? '+' : '−') + Math.abs((v - 1) * 100).toFixed(1).replace('.', ',') + '%';
  const STATS = [
    ['Velocità max', f => f.top, f => Math.round(f.top * mph) + ' ' + u, 1],
    ['Accelerazione', f => f.acc, f => f.acc.toFixed(2).replace('.', ',') + ' s', -1, '0-200 km/h'],
    ['Frenata', f => f.brake, f => Math.round(f.brake) + ' m', -1, 'da 300 a 100 km/h'],
    ['Tenuta in curva', f => f.grip, f => pct(f.grip), 1],
    ['Agilità', f => f.agil, f => pct(f.agil), 1],
  ];
  const info = () => {
    const t = TEAMS[i], f = F[i], col = css(t.b === 0xf2efe6 || t.b === t.a ? t.a : t.b);
    const rows = STATS.map(st => {
      const vals = F.map(st[1]), lo = Math.min(...vals), hi = Math.max(...vals), v = st[1](f);
      let k = hi > lo ? (v - lo) / (hi - lo) : 1; if (st[3] < 0) k = 1 - k;
      return '<div class="stat"><span title="' + (st[4] || '') + '">' + st[0] + '</span><div class="tr"><i style="width:' + Math.round(22 + k * 78) + '%;background:' + col + '"></i></div><b>' + st[2](f) + '</b></div>';
    }).join('');
    $('ginfo').innerHTML = '<div class="pix" style="color:var(--mute)">Pilota IA: ' + t.drv + '</div><h3>' + t.name + '</h3><p>' + t.blurb + '</p>' + rows +
      '<p class="note">Le barre confrontano le ' + TEAMS.length + ' monoposto: le differenze reali sono piccole (al massimo 2-3%). Accelerazione 0-200 km/h, frenata da 300 a 100 km/h.</p>' +
      '<div class="chips">' + TEAMS.map((tt, k) => '<button class="tchip' + (k === i ? ' on' : '') + '" data-k="' + k + '" aria-label="' + tt.name + '"><i style="background:' + css(tt.a) + '"></i><i style="background:' + css(tt.b) + '"></i></button>').join('') + '</div>' +
      '<button class="btn ' + (i === S.team ? '' : 'go') + '" id="tsel">' + (i === S.team ? 'La tua scuderia' : 'Corri per ' + t.name) + '</button>';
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
const SET_TABS = ['Giocabilità', 'Grafica', 'Audio', 'Comandi', 'Dati'];
function showSettings() {
  const row = (t, d, key, opts, col) => '<div class="panel opt' + (col ? ' col' : '') + '"><div><b>' + t + '</b><span>' + d + '</span></div><div class="seg">' + opts.map((o, k) => '<button data-k="' + key + '" data-v="' + k + '" class="' + (S[key] === k ? 'on' : '') + '">' + o + '</button>').join('') + '</div></div>';
  const pages = [
    () => row('Difficoltà', 'Ritmo degli avversari: ai livelli più alti sono anche più veloci in curva', 'diff', DIFF.map(d => d.n)) +
      row('Benzina e gomme', 'Consumo di carburante e pneumatici, pit stop ai box. Le gare diventano di ' + SIM_LAPS + ' giri', 'sim', ['Off', 'On']) +
      row('Danni', 'Gli urti consumano la vita della vettura; ai box si ripara. A zero la macchina si distrugge e la gara è persa', 'dmg', ['Off', 'On']) +
      row('Qualifiche', 'Prima di ogni gara e GP: un giro di lancio e ' + QUALI_LAPS + ' giri cronometrati decidono la griglia', 'quali', ['Off', 'On']) +
      row('Meteo', 'Variabile: pioggia una gara su tre. Sul bagnato meno aderenza e frenate più lunghe, per tutti', 'wx', WX) +
      row('Sterzo', (STEER[S.steer] || STEER[0]).d, 'steer', STEER.map(x => x.n), true) +
      '<p class="note">Lo sterzo vale per tastiera e pulsanti touch. Con il gamepad lo stick analogico resta sempre diretto.</p>',
    () => row('Telecamera', 'Ruota con la vettura o resta fissa', 'cam', ['Segue', 'Fissa']) +
      row('Unità', 'Velocità', 'units', ['km/h', 'mph']),
    () => row('Audio', 'Motore, segnali e fanfara del podio', 'audio', ['Off', 'On']) + row('Musica nei menu', 'Sigla originale mentre scegli gara e scuderia', 'music', ['Off', 'On']) + row('Pubblico', 'Grida e boati delle tribune, più forti vicino agli spalti', 'crowd', ['Off', 'On']) +
      row('Radio del box', 'Il capo squadra ti parla quando fai il giro veloce. "Voce" usa la sintesi vocale del sistema', 'radio', ['Muta', 'Radio', 'Voce']),
    () => row('Comandi touch', 'Pulsanti a schermo', 'touch', ['Auto', 'Sì', 'No']) +
      row('DRS', 'Manuale: lo apri tu col pulsante DRS (E o Shift, X/RB sul gamepad) dentro la zona, dal 2° giro, con un numero di usi per gara. Automatico: si apre da solo entro 1 s da chi ti precede', 'drs', ['Automatico', 'Manuale']) +
      row('Vibrazione', 'Urti, cordoli, fuori pista e frenate al limite. Sul telefono (non iPhone) e sui gamepad con vibrazione', 'vib', ['Off', 'On']) +
      '<div class="panel opt"><div><b>Tastiera</b><span>Frecce o WASD · Spazio frena · R rimette in pista · P pausa</span></div></div>' +
      '<div class="panel opt"><div><b>Gamepad</b><span>Stick sinistro sterza · R2/A accelera · L2/B frena</span></div></div>',
    () => '<div class="panel opt"><div><b>Azzera progressi</b><span>Record, fantasmi, medaglie e campionato</span></div><button class="btn sm" id="wipe">Azzera</button></div>',
  ];
  const s = screen(bar('Opzioni') + '<div class="scroll"><div class="set"><div class="tabs" role="tablist">' +
    SET_TABS.map((t, k) => '<button role="tab" aria-selected="' + (k === setTab) + '" data-tab="' + k + '" class="' + (k === setTab ? 'on' : '') + '">' + t + '</button>').join('') + '</div>' +
    pages[setTab]() + '</div></div>');
  s.querySelectorAll('.tabs button').forEach(b => b.onclick = () => { setTab = +b.dataset.tab; beep(660, .05, .04); showSettings(); });
  s.querySelectorAll('.seg button').forEach(b => b.onclick = () => { S[b.dataset.k] = +b.dataset.v; if (b.dataset.k === 'audio' && S.audio) { audioInit(); } save(); showSettings(); });
  const w = $('wipe'); if (w) w.onclick = () => { if (w.dataset.sure) { Object.assign(S, { best: {}, ghost: {}, medals: {}, champ: null, titles: 0, wins: 0 }); save(); showSettings(); toast('Progressi azzerati'); } else { w.dataset.sure = 1; w.textContent = 'Conferma'; } };
}
const POINTS = [25, 18, 15, 12, 10, 8, 6, 4, 2, 1, 0];
function champTable() {
  const pts = S.champ ? S.champ.pts : TEAMS.map(() => 0);
  const rows = TEAMS.map((t, i) => ({ t, i, p: pts[i] || 0 })).sort((a, b) => b.p - a.p || a.i - b.i);
  return '<table class="board">' + rows.map((r, k) => '<tr class="' + (r.i === S.team ? 'you' : '') + '"><td>' + (k + 1) + '</td><td>' + flagHTML(r.t) + (r.i === S.team ? 'Tu' : r.t.drv) + '</td><td class="g">' + r.t.name + '</td><td class="t">' + r.p + '</td></tr>').join('') + '</table>';
}
function showChamp() {
  showHUD(false); if (!G || !G.demo) startDemo();
  if (!S.champ) { S.champ = { round: 0, pts: TEAMS.map(() => 0), res: [] }; save(); }
  const C = S.champ, done = C.round >= TRACKS.length;
  if (done && !C.party && C.pts.indexOf(Math.max(...C.pts)) === S.team) { C.party = 1; save(); setTimeout(() => celebrate(1, 'Campione!', 'Titolo mondiale · ' + TEAMS[S.team].name, 6), 200); }
  const cal = TRACKS.map((t, k) => { const r = C.res[k]; return '<div class="panel trk' + (k === C.round ? ' sel' : '') + '" style="cursor:default"><canvas width="220" height="168" data-trk="' + t.id + '"></canvas><div class="mid"><span class="pix" style="color:var(--hot)">GP ' + (k + 1) + '</span><b>' + t.name + '</b><span>' + (r ? 'Arrivo: P' + r + ' · ' + POINTS[r - 1] + ' punti' : (k === C.round ? 'Prossima gara · ' + (S.sim ? SIM_LAPS : S.laps) + ' giri' : 'In calendario')) + '</span></div></div>'; }).join('');
  let head = '';
  if (done) { const pts = C.pts, best = pts.indexOf(Math.max(...pts)); head = '<div class="plate rtime"><div class="pix">Campionato concluso</div><div class="big">' + (best === S.team ? 'Campione!' : 'P' + (TEAMS.map((t, i) => i).sort((a, b) => pts[b] - pts[a]).indexOf(S.team) + 1)) + '</div><div class="sub">' + (best === S.team ? 'Titolo piloti per ' + TEAMS[S.team].name : 'Il titolo va a ' + TEAMS[best].drv) + '</div></div>'; }
  const acts = done ? '<div class="acts"><button class="btn go" data-a="newChamp">Nuovo campionato</button><button class="btn" data-a="title">Menu</button></div>' :
    '<div class="acts"><button class="btn go" data-a="startChamp">' + (C.round ? 'GP ' + (C.round + 1) + ': ' + TRACKS[C.round].name.split(' ').pop() : 'Inizia il campionato') + '</button>' + (C.round ? '<button class="btn" data-a="newChamp">Ricomincia</button>' : '') + '</div>';
  const s = screen(bar('Campionato') + '<div class="scroll"><div class="wrap">' + head + '<div class="res"><div style="display:flex;flex-direction:column;gap:10px">' + cal + '</div><div class="panel side"><h3>Classifica piloti · ' + DIFF[S.diff].n + '</h3>' + champTable() + '<p class="note">Punti dal 1° al 10°: 25, 18, 15, 12, 10, 8, 6, 4, 2, 1. ' + (S.quali ? 'Prima di ogni GP le qualifiche decidono la griglia.' : 'Dal secondo GP si parte in ordine inverso di classifica.') + '</p></div></div>' + acts + '</div></div>');
  paintCards(s);
}
function loading(t, then, o) {
  const L = $('loading'); L.hidden = false; $('l-ss').textContent = t.place + (o && o.stage === 'quali' ? ' · Qualifiche' : '') + (o && o.wx ? ' · ' + wetLabel(o.wx) : ''); $('l-name').textContent = t.name; $('l-blurb').textContent = t.blurb;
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
    if (G.wet) toast(wetLabel(G.wet) + ': aderenza −' + Math.round(WET_GRIP * G.wet * 100) + '%');
  }, opts);
}
function pause() {
  if (!G || G.demo || G.paused || G.netMenu) return;
  if (G.net) { G.netMenu = true; screen('<div class="panel dlg"><h2>Menu</h2><p>Gara in rete: la corsa non si ferma.</p><button class="btn go" data-a="resume">Riprendi</button><button class="btn" data-a="netLobby">Abbandona e torna alla lobby</button></div>'); return; }
  G.paused = true; engineSet(0, 0, false);
  screen('<div class="panel dlg"><h2>Pausa</h2><p>' + G.tr.def.name + '</p><div class="keys"><kbd>← →</kbd><span>Sterza</span><kbd>↑</kbd><span>Accelera</span><kbd>↓ / Spazio</kbd><span>Frena</span><kbd>E / Shift</kbd><span>DRS</span><kbd>R</kbd><span>Rimetti in pista</span><kbd>P</kbd><span>Pausa</span></div><button class="btn go" data-a="resume">Riprendi</button>' + (G.mode === 'quali' ? '<button class="btn" data-a="qend">Termina qualifiche</button>' : '') + '<button class="btn" data-a="restart">Ricomincia</button><button class="btn" data-a="quit">Esci</button></div>');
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
    if (c.out) gap = 'Ritirato';
    else if (k === 0) gap = fmtTime(c.fin ? c.finT : raceTime());
    else if (c.fin) gap = '+' + (c.finT - leader.finT).toFixed(2);
    else { const d = (leader.prog - c.prog); gap = d > tr.len ? '+' + Math.floor(d / tr.len) + ' giro' : '+' + (d / avg + 0).toFixed(1); }
    return '<tr class="' + (c.player ? 'you' : '') + '"><td>' + (k + 1) + '</td><td>' + flagHTML(c.team) + (c.player ? 'Tu' : netEsc(drvName(c))) + (c === fast ? ' <span class="chip purple" style="font-size:13px;padding:2px 5px">GV</span>' : '') + '</td><td class="g">' + fmtTime(c.best) + '</td><td class="t">' + gap + '</td></tr>';
  }).join('');
  let extra = '', acts;
  if (g.mode === 'champ') {
    const C = S.champ;
    if (C && C.res.length === C.round) { st.forEach((c, k) => { const ti = TEAMS.indexOf(c.team); C.pts[ti] = (C.pts[ti] || 0) + (POINTS[k] || 0); }); C.res.push(pos); C.round++; if (pos === 1) S.wins++; if (C.round >= TRACKS.length) { const best = C.pts.indexOf(Math.max(...C.pts)); if (best === S.team) S.titles++; } save(); }
    extra = '<div class="panel side"><h3>Classifica dopo ' + C.round + ' GP</h3>' + champTable() + '</div>';
    acts = C.round < TRACKS.length ? '<button class="btn go" data-a="next">GP ' + (C.round + 1) + '</button><button class="btn" data-a="standings">Calendario</button><button class="btn" data-a="title">Menu</button>' : '<button class="btn go" data-a="standings">Finale</button><button class="btn" data-a="title">Menu</button>';
  } else if (g.net) { acts = '<button class="btn go" data-a="netLobby">Torna alla lobby</button><button class="btn" data-a="netBack">Esci</button>'; }
  else { if (pos === 1 && !p.out) { S.wins++; save(); } acts = '<button class="btn go" data-a="again">Rigioca</button><button class="btn" data-a="title">Menu</button>'; }
  const chip = p.out ? '<span class="chip">Ritirato</span>' : pos === 1 ? '<span class="chip gold">Vittoria</span>' : pos <= 3 ? '<span class="chip ' + (pos === 2 ? 'silver' : 'bronze') + '">Podio</span>' : '';
  const s = screen(bar(tr.def.name, 'title') + '<div class="scroll"><div class="wrap"><div class="res"><div style="display:flex;flex-direction:column;gap:12px"><div class="plate rtime"><div class="pix">Arrivo · ' + TEAMS[S.team].name + '</div><div class="big">P' + pos + '</div><div class="sub">' + chip + '<span>Migliore ' + fmtTime(p.best) + '</span>' + (g.mode === 'champ' ? '<span>+' + (POINTS[pos - 1] || 0) + ' punti</span>' : '') + '</div></div>' + extra + '</div><div class="panel side"><h3>Classifica · ' + g.laps + ' giri</h3><table class="board">' + rows + '</table></div></div><div class="acts">' + acts + '</div></div></div>');
  g.phase = 'done';
}
