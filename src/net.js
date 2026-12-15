'use strict';
// ================= LAN multiplayer =================
// Every browser simulates its own car and sends its state ~20 times a second through the
// LAN server (server/server.py). The host, the first player in the lobby, also simulates
// the AI cars and sends them. The other cars are drawn 100 ms in the past, interpolated
// between the last two states received, so they move smoothly.
const NET = { ws: null, state: 'off', id: 0, host: 0, players: [], cfg: { track: 'valle', laps: 3, ai: 1, diff: 1 }, url: '', err: '', sendAcc: 0, view: false };
const NET_HZ = 20, NET_DELAY = .1, NET_PORT = 8080;
// fun names for players who do not choose one: the list 'net.funNames' of the language. The client
// sends it to the server ("names" in hello/name), which swaps a fun name already taken in the lobby
// for a free one of that list
function funName(not) { const L = locl('net.funNames').filter(n => n !== not); return L[Math.floor(Math.random() * L.length)]; }
if (!S.name) { S.name = funName(); S.nameAuto = 1; save(); }
// NET.err is '' or [key, vars] (translated when shown) or a plain text
function netErrText() { const e = NET.err; return Array.isArray(e) ? loc(e[0], e[1]) : e; }
const served = () => /^https?:$/.test(location.protocol) && !!location.host;
// "192.168.1.10", "192.168.1.10:8080", "http://192.168.1.10:8080/" -> "192.168.1.10:8080"
function netHost(a) { a = String(a || '').trim().replace(/^(https?|wss?):\/\//, '').replace(/\/.*$/, ''); return !a ? '' : /:\d+$/.test(a) ? a : a + ':' + NET_PORT; }
function netDefaultUrl() {
  if (served()) return (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/ws';
  return S.server ? 'ws://' + netHost(S.server) + '/ws' : '';
}
// asks a server what is going on (players, host, its addresses): null if nobody answers
async function netProbe(host) {
  try {
    const ctl = new AbortController(), tm = setTimeout(() => ctl.abort(), 1500);
    const r = await fetch((host ? 'http://' + netHost(host) : '') + '/api/info', { signal: ctl.signal, cache: 'no-store' }); clearTimeout(tm);
    const j = await r.json(); return j && j.game === 'superf1' ? j : null;
  } catch (e) { return null; }
}
function netIsHost() { return NET.id && NET.id === NET.host; }
function netSend(o) { if (NET.ws && NET.ws.readyState === 1) NET.ws.send(JSON.stringify(o)); }
function netConnect(url) {
  netClose(true);
  NET.url = url; NET.state = 'connecting'; NET.err = ''; NET.id = 0;
  let ws; try { ws = new WebSocket(url); } catch (e) { NET.state = 'off'; NET.err = ['net.err.badAddr']; showNet(); return; }
  NET.ws = ws;
  ws.onopen = () => { NET.state = 'lobby'; netSend({ t: 'hello', name: S.name || funName(), auto: !!S.nameAuto, team: S.team, names: locl('net.funNames') }); };
  ws.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch (_) { return; } netOn(m); };
  ws.onclose = () => {
    if (NET.ws !== ws) return;
    const was = NET.state; NET.ws = null; NET.state = 'off'; NET.id = 0;
    if (was === 'connecting') NET.err = ['net.err.unreachable'];
    if (G && G.net) { netOrphan(); toast(loc('net.lost')); }
    else if (NET.view) { if (!NET.err) NET.err = ['net.err.closed']; showNet(); }
  };
  ws.onerror = () => { };
  showNet();
}
function netClose(silent) { const ws = NET.ws; NET.ws = null; NET.state = 'off'; NET.id = 0; NET.inLobby = false; if (ws) try { ws.close(); } catch (e) { } if (!silent) NET.err = ''; }
function netOn(m) {
  switch (m.t) {
    case 'welcome': NET.id = m.id; NET.inLobby = true; if (m.name) NET.myName = m.name; netInvite(); break;
    case 'named': NET.myName = m.name; break;
    case 'lobby': {
      const wasHost = netIsHost(); NET.players = m.players; NET.host = m.host; NET.cfg = m.cfg;
      if (G && G.net && !wasHost && netIsHost()) netTakeOverAI();
      if (NET.view && (!G || !G.net)) showNet();
      break;
    }
    case 'err': {   // the server sends a code (translated here) and an Italian text for old clients
      const e = m.code ? ['net.err.' + m.code, { max: m.max }] : String(m.msg || '');
      toast(Array.isArray(e) ? loc(e[0], e[1]) : e); if (m.fatal) { NET.err = e; } break;
    }
    case 'start': netStart(m); break;
    case 'st': if (G && G.net) netApply(G.cars.find(c => c.pid === m.id), m.s); break;
    case 'ai': if (G && G.net) for (const s of m.s) { const c = G.cars.find(o => o.ai && o.slot === s[13]); if (c && c.remote) netApply(c, s); } break;
    case 'retire': if (G && G.net) netRetire(m.id); break;
  }
}
// ---- car state, packed as an array to keep messages small ----
function netPack(c) {
  const r1 = v => Math.round(v * 10) / 10;
  return [r1(c.x), r1(c.y), Math.round(c.ang * 1000) / 1000, r1(c.vx), r1(c.vy), c.lap, c.half ? 1 : 0, Math.round(c.prog), c.fin ? 1 : 0, Math.round(c.finT * 1000) / 1000, isFinite(c.best) ? Math.round(c.best * 1000) / 1000 : 0, c.thr > 0 ? 1 : 0, c.brk > 0 ? 1 : 0, c.slot, c.drsOn ? 1 : 0];
}
function netApply(c, s) {
  if (!c || !s) return;
  const now = performance.now() / 1000;
  c.buf.push({ t: now, x: s[0], y: s[1], a: s[2], vx: s[3], vy: s[4] });
  if (c.buf.length > 12) c.buf.shift();
  c.lap = s[5]; c.half = !!s[6]; c.prog = s[7]; c.thr = s[11]; c.brk = s[12]; c.drsOn = !!s[14];
  if (s[10]) c.best = s[10];
  if (s[8] && !c.fin) { c.fin = true; c.finT = s[9]; G.finOrder.push(c); }
}
// position of a remote car: interpolated between the two states around (now - delay)
function netFollow(c, tr) {
  const b = c.buf; if (!b.length) return;
  const rt = performance.now() / 1000 - NET_DELAY;
  let x, y, a, vx, vy;
  if (rt <= b[0].t) ({ x, y, a, vx, vy } = b[0]);
  else {
    let k = b.length - 1; while (k > 0 && b[k - 1].t > rt) k--;
    const A = b[Math.max(0, k - 1)], B = b[k];
    if (rt >= B.t || A === B) { const e = Math.min(.25, rt - B.t); x = B.x + B.vx * e; y = B.y + B.vy * e; a = B.a; vx = B.vx; vy = B.vy; }
    else { const u = (rt - A.t) / (B.t - A.t); x = lerp(A.x, B.x, u); y = lerp(A.y, B.y, u); a = A.a + angDiff(B.a, A.a) * u; vx = lerp(A.vx, B.vx, u); vy = lerp(A.vy, B.vy, u); }
  }
  const jump = Math.hypot(x - c.x, y - c.y) > 80;
  c.x = x; c.y = y; c.ang = a; c.vx = vx; c.vy = vy; c.slide = 0; c.vf = Math.hypot(vx, vy);
  if (jump) { const i = nearestIdx(tr, x, y, 300); if (i >= 0) c.idx = c.prevIdx = i; }
  locate(c, tr);
  const al = Math.abs(c.lat); c.surf = al < tr.tw / 2 ? 0 : 2;
}
// sends the local car (and the AI cars, for the host) NET_HZ times a second
function netTick(dt) {
  if (!G || !G.net || !NET.ws || G.phase === 'lights') return;
  NET.sendAcc += dt; if (NET.sendAcc < 1 / NET_HZ) return; NET.sendAcc = 0;
  netSend({ t: 'st', s: netPack(G.player) });
  if (netIsHost()) { const ai = G.cars.filter(c => c.ai && !c.remote); if (ai.length) netSend({ t: 'ai', s: ai.map(netPack) }); }
}
function netTakeOverAI() { for (const c of G.cars) if (c.ai && c.remote) { c.remote = false; c.buf.length = 0; } toast(loc('net.nowHost')); }
function netOrphan() { for (const c of G.cars) if (c.remote) { c.remote = false; c.ai = true; c.buf.length = 0; c.skill = c.team.ai * DIFF[S.diff].k; } }
function netRetire(id) {
  const c = G.cars.find(o => o.pid === id); if (!c || c.fin) return;
  G.cars.splice(G.cars.indexOf(c), 1); toast(c.name ? loc('net.retired', { name: c.name }) : loc('net.retiredAnon'));
}
// ---- race start ----
function netStart(m) {
  NET.view = false; NET.inLobby = false; audioInit(); fxStop(); radioStop(); boardStop();
  const t = TRACKS.find(x => x.id === m.track); ui.innerHTML = '';
  NET.host = m.host;
  loading(t, () => {
    const tr = fullTrack(m.track); refLap(tr);
    makeRace({ track: m.track, mode: 'race', laps: m.laps, net: m, sky: m.sky });
    G.opts = { mode: 'race', track: m.track, net: true }; showHUD(true);
    $('h-unit').textContent = S.units ? 'mph' : 'km/h';
    for (const k in _hc) delete _hc[k];
  });
}
// grid of a LAN race: called by makeRace
function netGrid(g, tr, m) {
  const diff = DIFF[m.diff != null ? m.diff : S.diff].k, host = netIsHost();
  g.net = true; g.hold = m.hold;
  m.grid.forEach((s, k) => {
    const team = TEAMS[s.team], me = s.pid === NET.id;
    const c = newCar(team, me, me ? 1 : team.ai * diff); if (!me) aiPace(c, m.diff != null ? m.diff : S.diff);
    c.slot = k; c.buf = [];
    if (s.pid) { c.pid = s.pid; c.name = (m.names && m.names[s.pid]) || loc('net.driver'); c.remote = !me; }
    else { c.ai = true; c.remote = !host; }
    placeCar(c, gridPos(tr, k)); g.cars.push(c); if (me) g.player = c;
  });
}
function drvName(c) { return c.name || c.team.drv; }
// ---- screens ----
function netEsc(s) { return String(s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]); }
// the addresses to give to friends, asked to the server we are connected to
async function netInvite() {
  const host = served() ? '' : netHost(S.server), j = await netProbe(host);
  if (j) { NET.info = j; if (NET.view && NET.id) showNet(); }
}
function netAddrs() {
  const j = NET.info; if (!j) return [];
  const port = j.port || NET_PORT, here = served() ? location.hostname : netHost(S.server).split(':')[0];
  const ips = (j.ips || []).slice(); if (here && !/^(localhost|127\.)/.test(here) && ips.indexOf(here) < 0) ips.unshift(here);
  // home networks first (192.168, 10, 172.16-31); VPN addresses such as 100.64-127 (Tailscale) last
  const rank = ip => /^192\.168\./.test(ip) ? 0 : /^10\./.test(ip) ? 1 : /^172\.(1[6-9]|2\d|3[01])\./.test(ip) ? 2 : 3;
  ips.sort((a, b) => rank(a) - rank(b));
  return ips.map(ip => 'http://' + ip + ':' + port);
}
function netCopy(text, btn) {
  const done = () => { btn.textContent = loc('net.copied'); setTimeout(() => { btn.textContent = loc('net.copy'); }, 1400); };
  if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(done, () => { });
  else { const t = document.createElement('textarea'); t.value = text; document.body.appendChild(t); t.select(); try { document.execCommand('copy'); done(); } catch (e) { } t.remove(); }
}
function netRemember(host) { if (!host) return; S.recent = [host].concat((S.recent || []).filter(h => h !== host)).slice(0, 4); save(); }
// first screen: create or join
async function netHome(mode) {
  NET.mode = mode || NET.mode || null; NET.err = NET.err || '';
  NET.probe = 'wait'; showNet();
  if (served()) NET.here = await netProbe('');
  else NET.local = await netProbe('localhost:' + NET_PORT);
  NET.probe = 'done'; if (NET.view && NET.state === 'off') showNet();
}
function netAutoCreate() { history.replaceState(null, '', location.pathname); NET.mode = 'create'; netHome('create').then(() => { if (NET.here && !NET.here.players) netConnect(netDefaultUrl()); }); }
function showNet() {
  NET.view = true; showHUD(false);
  // do not redraw under the fingers of someone typing the name: redraw when the field is left
  const ae = document.activeElement; if (ae && (ae.id === 'n-name' || ae.id === 'n-url') && ui.contains(ae)) { NET.dirty = true; return; }
  if (!G || !G.demo) startDemo();
  if (NET.state === 'lobby' && NET.id && !NET.inLobby) { NET.inLobby = true; netSend({ t: 'where', lobby: true }); }
  if (NET.state === 'off' && !NET.probe) { netHome(); return; }
  let body;
  // a fun name given by the game follows the language: changed language, new name from its list
  if (NET.state === 'off' && S.nameAuto && locl('net.funNames').indexOf(S.name) < 0) { S.name = funName(); save(); }
  const diceBtn = '<button class="btn sm" id="n-dice" title="' + loc('net.dice') + '" aria-label="' + loc('net.dice') + '">🎲</button>';
  const nameBox = '<div class="panel opt col"><div><b>' + loc('net.yourName') + '</b><span>' + loc('net.nameHint') + '</span></div><div class="nrow"><input id="n-name" class="inp" maxlength="20" value="' + netEsc(S.name || '') + '">' + diceBtn + '</div></div>';
  const err = NET.err ? '<p class="note" style="color:var(--hot)">' + netEsc(netErrText()) + '</p>' : '';
  if (NET.state === 'off') {
    const here = NET.here, local = NET.local, wait = NET.probe === 'wait';
    const info = j => (j.host ? netEsc(j.host) : loc('net.nobody')) + ' · ' + loc('net.nDrivers', { n: j.players, max: j.max }) + (j.racing ? ' · ' + loc('net.racingNow') : '');
    // ---- create ----
    let create;
    if (wait) create = '<p class="note">' + loc('net.searching') + '</p>';
    else if (served() && here && here.players) create = '<p class="note">' + loc('net.alreadyGame', { info: info(here) }) + '</p>';
    else if (served() && here) create = '<p class="note">' + loc('net.serverReady') + '</p><button class="btn go" id="n-create">' + loc('net.create') + '</button>';
    else if (local) create = '<p class="note">' + loc('net.localRunning') + '</p><button class="btn go" id="n-open">' + loc('net.openServer') + '</button>';
    else create = '<p class="note">' + loc('net.needServer') + '</p><button class="btn" id="n-retry">' + loc('net.retry') + '</button>';
    // ---- join ----
    const recent = (S.recent || []).filter(h => h !== netHost(S.server)).map(h => '<button class="btn sm" data-rec="' + netEsc(h) + '">' + netEsc(h) + '</button>').join('');
    let join = '';
    if (served() && here) join += '<div class="panel opt"><div><b>' + loc('net.gameHere') + '</b><span>' + info(here) + '</span></div><button class="btn go sm" id="n-joinhere"' + (here.players >= here.max ? ' disabled' : '') + '>' + loc('net.enter') + '</button></div>' + (here.players ? '' : '<p class="note">' + loc('net.noneYet') + '</p>');
    else join += '<div class="panel opt col"><div><b>' + loc('net.addr') + '</b><span>' + loc('net.addrHint') + '</span></div><input id="n-url" class="inp" value="' + netEsc(S.server || '') + '" placeholder="192.168.1.10:8080">' + (recent ? '<div class="nrow">' + recent + '</div>' : '') + '</div><button class="btn go" id="n-join">' + loc('net.enter') + '</button>';
    const tab = m => '<button class="lan-card' + (NET.mode === m ? ' on' : '') + '" data-lm="' + m + '"><b>' + (m === 'create' ? loc('net.tabCreate') : loc('net.tabJoin')) + '</b><span>' + (m === 'create' ? loc('net.tabCreateHint') : loc('net.tabJoinHint')) + '</span></button>';
    body = '<div class="lan-cards">' + tab('create') + tab('join') + '</div>' + nameBox +
      (NET.mode === 'create' ? '<div class="panel col lan-box">' + create + '</div>' : NET.mode === 'join' ? '<div class="panel col lan-box">' + join + '</div>' : '') + err +
      '<p class="note">' + loc('net.footer', { n: TEAMS.length }) + '</p>';
  } else if (NET.state === 'connecting' || !NET.id) {
    body = '<div class="panel opt"><div><b>' + loc('net.connecting') + '</b><span>' + netEsc(NET.url) + '</span></div><button class="btn sm" id="n-cancel">' + loc('net.cancel') + '</button></div>';
  } else {
    const me = NET.players.find(p => p.id === NET.id) || { team: S.team }, host = netIsHost(), cfg = NET.cfg;
    const taken = new Set(NET.players.filter(p => p.id !== NET.id).map(p => p.team));
    const list = NET.players.map(p => '<tr class="' + (p.id === NET.id ? 'you' : '') + '"><td>' + (p.id === NET.host ? '★' : '') + '</td><td>' + flagHTML(TEAMS[p.team]) + netEsc(p.name) + (p.id === NET.id ? ' ' + loc('net.you') : '') + '</td><td class="g">' + TEAMS[p.team].name + '</td><td class="t">' + (p.lobby ? loc('net.stReady') : p.racing ? loc('net.stRacing') : loc('net.stResults')) + '</td></tr>').join('');
    const chips = TEAMS.map((tt, k) => '<button class="tchip' + (k === me.team ? ' on' : '') + '" data-nt="' + k + '"' + (taken.has(k) ? ' disabled title="' + loc('net.taken') + '"' : '') + ' aria-label="' + tt.name + '"><i style="background:' + css(tt.a) + '"></i><i style="background:' + css(tt.b) + '"></i></button>').join('');
    const seg = (key, opts, vals) => '<div class="seg">' + opts.map((o, k) => '<button data-nc="' + key + '" data-v="' + vals[k] + '" class="' + (cfg[key] === vals[k] ? 'on' : '') + '"' + (host ? '' : ' disabled') + '>' + o + '</button>').join('') + '</div>';
    const tracks = '<div class="seg wrapseg">' + TRACKS.map(t => '<button data-nc="track" data-v="' + t.id + '" class="' + (cfg.track === t.id ? 'on' : '') + '"' + (host ? '' : ' disabled') + '>' + ({ valle: 'Parco', riva: 'Monte Riva', dune: 'Dune Bay', neon: 'Neon Bay' }[t.id] || t.name) + '</button>').join('') + '</div>';
    const ready = NET.players.filter(p => p.lobby).length, addrs = netAddrs();
    const invite = '<div class="panel col lan-invite"><div><b>' + (host ? loc('net.invite') : loc('net.addr')) + '</b><span>' + loc('net.inviteHint') + '</span></div>' +
      (addrs.length ? addrs.map((a, k) => '<div class="nrow"><code class="addr">' + netEsc(a) + '</code><button class="btn sm" data-copy="' + k + '">' + loc('net.copy') + '</button></div>').join('') : '<p class="note">…</p>') + '</div>';
    body = invite + '<div class="res"><div style="display:flex;flex-direction:column;gap:10px">' +
      '<div class="panel opt col"><div><b>' + loc('net.yourName') + '</b><span>' + loc('net.seenBy') + '</span></div><div class="nrow"><input id="n-name" class="inp" maxlength="20" value="' + netEsc(NET.myName || S.name || '') + '">' + diceBtn + '</div></div>' +
      '<div class="panel opt col"><div><b>' + loc('net.track') + '</b><span>' + (host ? loc('net.trackHost') : loc('net.trackGuest')) + '</span></div>' + tracks + '</div>' +
      '<div class="panel opt"><div><b>' + loc('net.sim') + '</b><span>' + loc('net.simHint', { n: SIM_LAPS }) + '</span></div>' + seg('sim', ['Off', 'On'], [0, 1]) + '</div>' +
      (cfg.sim ? '' : '<div class="panel opt"><div><b>' + loc('net.laps') + '</b></div>' + seg('laps', ['3', '5', '8', '10'], [3, 5, 8, 10]) + '</div>') +
      '<div class="panel opt"><div><b>' + loc('net.ai') + '</b><span>' + loc('net.aiHint', { n: TEAMS.length }) + '</span></div>' + seg('ai', [loc('net.no'), loc('net.yes')], [0, 1]) + '</div>' +
      '<div class="panel opt col"><div><b>' + loc('net.aiLevel') + '</b></div>' + seg('diff', DIFF.map(d => d.n), DIFF.map((d, k) => k)) + '</div>' +
      '<div class="panel opt col"><div><b>' + loc('net.team') + '</b><span>' + TEAMS[me.team].name + '</span></div><div class="chips">' + chips + '</div></div>' +
      '</div><div class="panel side"><h3>' + loc('net.lobby', { n: NET.players.length, max: TEAMS.length }) + '</h3><table class="board">' + list + '</table>' +
      '<p class="note">' + (host ? (ready > 1 || cfg.ai ? loc('net.hostNote') : loc('net.waitOne')) : loc('net.waitHost')) + '</p></div></div>' +
      '<div class="acts">' + (host ? '<button class="btn go" id="n-start"' + (ready > 1 || cfg.ai ? '' : ' disabled') + '>' + loc('net.start') + '</button>' : '') + '<button class="btn" id="n-leave">' + loc('net.leave') + '</button></div>';
  }
  const s = screen(bar(loc('net.title'), 'netBack') + '<div class="scroll"><div class="wrap">' + body + '</div></div>');
  const keepName = () => { const n = $('n-name'); if (!n) return; const v = n.value.trim().slice(0, 20); if (v && v !== S.name) { S.name = v; S.nameAuto = 0; save(); } };
  const nm = $('n-name');
  if (nm) { nm.onchange = () => { keepName(); if (NET.id) netSend({ t: 'name', name: S.name, auto: 0, names: locl('net.funNames') }); }; nm.onblur = () => { if (NET.dirty) { NET.dirty = false; setTimeout(showNet, 0); } }; nm.onkeydown = e => { if (e.key === 'Enter') nm.blur(); }; }
  const dice = $('n-dice'); if (dice) dice.onclick = () => { beep(660, .05, .04); S.name = funName(S.name); S.nameAuto = 1; save(); if (NET.id) netSend({ t: 'name', name: S.name, auto: 1, names: locl('net.funNames') }); else $('n-name').value = S.name; };
  s.querySelectorAll('[data-lm]').forEach(b => b.onclick = () => { beep(660, .05, .04); NET.err = ''; NET.mode = b.dataset.lm; showNet(); });
  const connect = url => { audioInit(); keepName(); NET.err = ''; netConnect(url); };
  const cr = $('n-create'); if (cr) cr.onclick = () => connect(netDefaultUrl());
  const jh = $('n-joinhere'); if (jh) jh.onclick = () => connect(netDefaultUrl());
  const op = $('n-open'); if (op) op.onclick = () => { keepName(); location.href = 'http://localhost:' + NET_PORT + '/?lan=create'; };
  const rt = $('n-retry'); if (rt) rt.onclick = () => { NET.err = ''; netHome('create'); };
  const join = async host => {
    host = netHost(host); if (!host) { NET.err = ['net.err.noAddr']; showNet(); return; }
    keepName(); S.server = host; save(); NET.err = ''; NET.state = 'connecting'; NET.url = 'ws://' + host + '/ws'; showNet();
    const j = await netProbe(host); NET.state = 'off';
    if (!j) { NET.err = ['net.err.noGame', { host }]; showNet(); return; }
    if (j.players >= j.max) { NET.err = ['net.err.gameFull', { max: j.max }]; showNet(); return; }
    netRemember(host); connect(netDefaultUrl());
  };
  const jn = $('n-join'); if (jn) jn.onclick = () => join($('n-url').value);
  const ui2 = $('n-url'); if (ui2) ui2.onkeydown = e => { if (e.key === 'Enter') join(ui2.value); };
  s.querySelectorAll('[data-rec]').forEach(b => b.onclick = () => join(b.dataset.rec));
  s.querySelectorAll('[data-copy]').forEach(b => b.onclick = () => netCopy(netAddrs()[+b.dataset.copy], b));
  const cn = $('n-cancel'); if (cn) cn.onclick = () => { netClose(); showNet(); };
  const lv = $('n-leave'); if (lv) lv.onclick = () => { netClose(); NET.probe = null; showNet(); };
  const st = $('n-start'); if (st) st.onclick = () => netSend({ t: 'start' });
  s.querySelectorAll('[data-nt]').forEach(b => b.onclick = () => { beep(660, .05, .04); S.team = +b.dataset.nt; save(); netSend({ t: 'team', team: S.team }); });
  s.querySelectorAll('[data-nc]').forEach(b => b.onclick = () => { beep(660, .05, .04); const k = b.dataset.nc, v = k === 'track' ? b.dataset.v : +b.dataset.v; netSend({ t: 'cfg', cfg: { [k]: v } }); });
}
function netBackToLobby() { if (G) G.active = false; G = null; fxStop(); radioStop(); boardStop(); showNet(); }
