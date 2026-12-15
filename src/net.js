'use strict';
// ================= LAN multiplayer =================
// Every browser simulates its own car and sends its state ~20 times a second through the
// LAN server (server/server.py). The host, the first player in the lobby, also simulates
// the AI cars and sends them. The other cars are drawn 100 ms in the past, interpolated
// between the last two states received, so they move smoothly.
const NET = { ws: null, state: 'off', id: 0, host: 0, players: [], cfg: { track: 'valle', laps: 3, ai: 1, diff: 1 }, url: '', err: '', sendAcc: 0, view: false };
const NET_HZ = 20, NET_DELAY = .1, NET_PORT = 8080;
// fun names for players who do not choose one (same list as FUN_NAMES in server/server.py):
// the server keeps them unique in the lobby
const FUN_NAMES = ['Turbo Tartaruga', 'Capitan Cordolo', 'Fulmine Lento', 'Gomma Morbida', 'Freno a Mano', 'Lady Rettilineo',
  'Barone Bandiera', 'Volante Matto', 'Scia Lunga', 'Missile Gentile', 'Nonno Sprint', 'Ruota Libera',
  'Zio Sorpasso', 'Bolide Pigro', 'Mago del Box', 'Re della Curva', 'Regina del Giro', 'Saetta Smarrita',
  'Doppia Chicane', 'Cavallo Vapore', 'Pippo Pit Stop', 'Sgommata Felice', 'Testacoda Tony', 'Piedone Pesante',
  'Marmitta Ribelle', 'Asfalto Rovente', 'Gommino Veloce', 'Fanalino di Coda', 'Tachimetro Ballerino', 'Bandierina Gialla',
  'Sterzo Ribelle', "Cerchione d'Oro", 'Lampo Distratto', 'Polvere di Stelle', 'Ciclone Educato', 'Dottor Derapata',
  'Prof. Pit Lane', 'Contessa Pistone', 'Molla Allegra', 'Spoiler Spiritoso', 'Alettone Audace', 'Diffusore Dispettoso',
  'Tornado Timido', 'Razzo Rilassato', 'Cometa Curiosa', 'Cronometro Pazzo', 'Scintilla Veloce', 'Pilota Pistacchio',
  'Bisonte in Scia', 'Gufo del Giro Veloce'];
function funName(not) { const L = FUN_NAMES.filter(n => n !== not); return L[Math.floor(Math.random() * L.length)]; }
if (!S.name) { S.name = funName(); S.nameAuto = 1; save(); }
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
  let ws; try { ws = new WebSocket(url); } catch (e) { NET.state = 'off'; NET.err = 'Indirizzo non valido'; showNet(); return; }
  NET.ws = ws;
  ws.onopen = () => { NET.state = 'lobby'; netSend({ t: 'hello', name: S.name || funName(), auto: !!S.nameAuto, team: S.team }); };
  ws.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch (_) { return; } netOn(m); };
  ws.onclose = () => {
    if (NET.ws !== ws) return;
    const was = NET.state; NET.ws = null; NET.state = 'off'; NET.id = 0;
    if (was === 'connecting') NET.err = 'Server non raggiungibile';
    if (G && G.net) { netOrphan(); toast('Connessione persa: la gara continua contro l\'IA'); }
    else if (NET.view) { if (!NET.err) NET.err = 'Connessione chiusa'; showNet(); }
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
    case 'err': toast(m.msg); if (m.fatal) { NET.err = m.msg; } break;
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
function netTakeOverAI() { for (const c of G.cars) if (c.ai && c.remote) { c.remote = false; c.buf.length = 0; } toast('Ora sei tu l\'host: guidi le monoposto dell\'IA'); }
function netOrphan() { for (const c of G.cars) if (c.remote) { c.remote = false; c.ai = true; c.buf.length = 0; c.skill = c.team.ai * DIFF[S.diff].k; } }
function netRetire(id) {
  const c = G.cars.find(o => o.pid === id); if (!c || c.fin) return;
  G.cars.splice(G.cars.indexOf(c), 1); toast((c.name || 'Un pilota') + ' si è ritirato');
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
    if (s.pid) { c.pid = s.pid; c.name = (m.names && m.names[s.pid]) || 'Pilota'; c.remote = !me; }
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
  const done = () => { btn.textContent = 'Copiato!'; setTimeout(() => { btn.textContent = 'Copia'; }, 1400); };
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
  const nameBox = '<div class="panel opt col"><div><b>Il tuo nome</b><span>Scelto dal gioco: cambialo se vuoi. Se un altro pilota ha lo stesso nome si aggiunge un numero.</span></div><div class="nrow"><input id="n-name" class="inp" maxlength="20" value="' + netEsc(S.name || '') + '"><button class="btn sm" id="n-dice" title="Un altro nome di fantasia" aria-label="Un altro nome di fantasia">🎲</button></div></div>';
  const err = NET.err ? '<p class="note" style="color:var(--hot)">' + netEsc(NET.err) + '</p>' : '';
  if (NET.state === 'off') {
    const here = NET.here, local = NET.local, wait = NET.probe === 'wait';
    const info = j => (j.host ? netEsc(j.host) : 'Nessuno') + ' · ' + j.players + '/' + j.max + ' piloti' + (j.racing ? ' · gara in corso' : '');
    // ---- create ----
    let create;
    if (wait) create = '<p class="note">Cerco il server…</p>';
    else if (served() && here && here.players) create = '<p class="note">Su questo server c\'è già una partita (' + info(here) + '): usa <b>Partecipa</b>.</p>';
    else if (served() && here) create = '<p class="note">Il server è pronto. Crea la partita e passa l\'indirizzo agli amici: sarai tu a scegliere circuito e regole.</p><button class="btn go" id="n-create">Crea la partita</button>';
    else if (local) create = '<p class="note">Il server è già avviato su questo PC. Apri il gioco dal server per creare la partita.</p><button class="btn go" id="n-open">Apri dal server</button>';
    else create = '<p class="note">Per ospitare una partita serve il server sul tuo PC: fai doppio clic su <b>Avvia Super F1 LAN</b> (<code>avvia_server_lan.bat</code>, su Linux/Mac <code>avvia_server_lan.sh</code>) nella cartella del gioco. Si apre il gioco già pronto; questa pagina non può avviarlo da sola.</p><button class="btn" id="n-retry">Ho avviato il server: riprova</button>';
    // ---- join ----
    const recent = (S.recent || []).filter(h => h !== netHost(S.server)).map(h => '<button class="btn sm" data-rec="' + netEsc(h) + '">' + netEsc(h) + '</button>').join('');
    let join = '';
    if (served() && here) join += '<div class="panel opt"><div><b>Partita su questo server</b><span>' + info(here) + '</span></div><button class="btn go sm" id="n-joinhere"' + (here.players >= here.max ? ' disabled' : '') + '>Entra</button></div>' + (here.players ? '' : '<p class="note">Nessuno l\'ha ancora creata: entrando la crei tu.</p>');
    else join += '<div class="panel opt col"><div><b>Indirizzo della partita</b><span>Quello che ti passa chi l\'ha creata, es. 192.168.1.10:8080</span></div><input id="n-url" class="inp" value="' + netEsc(S.server || '') + '" placeholder="192.168.1.10:8080">' + (recent ? '<div class="nrow">' + recent + '</div>' : '') + '</div><button class="btn go" id="n-join">Entra</button>';
    const tab = m => '<button class="lan-card' + (NET.mode === m ? ' on' : '') + '" data-lm="' + m + '"><b>' + (m === 'create' ? 'Crea partita' : 'Partecipa') + '</b><span>' + (m === 'create' ? 'Ospiti tu: scegli circuito e regole' : 'Entra nella partita di un amico') + '</span></button>';
    body = '<div class="lan-cards">' + tab('create') + tab('join') + '</div>' + nameBox +
      (NET.mode === 'create' ? '<div class="panel col lan-box">' + create + '</div>' : NET.mode === 'join' ? '<div class="panel col lan-box">' + join + '</div>' : '') + err +
      '<p class="note">Stessa rete Wi-Fi, da PC o telefono. Fino a ' + TEAMS.length + ' piloti; i posti liberi vanno all\'IA.</p>';
  } else if (NET.state === 'connecting' || !NET.id) {
    body = '<div class="panel opt"><div><b>Connessione…</b><span>' + netEsc(NET.url) + '</span></div><button class="btn sm" id="n-cancel">Annulla</button></div>';
  } else {
    const me = NET.players.find(p => p.id === NET.id) || { team: S.team }, host = netIsHost(), cfg = NET.cfg;
    const taken = new Set(NET.players.filter(p => p.id !== NET.id).map(p => p.team));
    const list = NET.players.map(p => '<tr class="' + (p.id === NET.id ? 'you' : '') + '"><td>' + (p.id === NET.host ? '★' : '') + '</td><td>' + flagHTML(TEAMS[p.team]) + netEsc(p.name) + (p.id === NET.id ? ' (tu)' : '') + '</td><td class="g">' + TEAMS[p.team].name + '</td><td class="t">' + (p.lobby ? 'Pronto' : p.racing ? 'In gara' : 'Risultati') + '</td></tr>').join('');
    const chips = TEAMS.map((tt, k) => '<button class="tchip' + (k === me.team ? ' on' : '') + '" data-nt="' + k + '"' + (taken.has(k) ? ' disabled title="Già scelta"' : '') + ' aria-label="' + tt.name + '"><i style="background:' + css(tt.a) + '"></i><i style="background:' + css(tt.b) + '"></i></button>').join('');
    const seg = (key, opts, vals) => '<div class="seg">' + opts.map((o, k) => '<button data-nc="' + key + '" data-v="' + vals[k] + '" class="' + (cfg[key] === vals[k] ? 'on' : '') + '"' + (host ? '' : ' disabled') + '>' + o + '</button>').join('') + '</div>';
    const tracks = '<div class="seg wrapseg">' + TRACKS.map(t => '<button data-nc="track" data-v="' + t.id + '" class="' + (cfg.track === t.id ? 'on' : '') + '"' + (host ? '' : ' disabled') + '>' + ({ valle: 'Parco', riva: 'Monte Riva', dune: 'Dune Bay', neon: 'Neon Bay' }[t.id] || t.name) + '</button>').join('') + '</div>';
    const ready = NET.players.filter(p => p.lobby).length, addrs = netAddrs();
    const invite = '<div class="panel col lan-invite"><div><b>' + (host ? 'Invita gli amici' : 'Indirizzo della partita') + '</b><span>Sulla stessa rete Wi-Fi aprono nel browser:</span></div>' +
      (addrs.length ? addrs.map((a, k) => '<div class="nrow"><code class="addr">' + netEsc(a) + '</code><button class="btn sm" data-copy="' + k + '">Copia</button></div>').join('') : '<p class="note">…</p>') + '</div>';
    body = invite + '<div class="res"><div style="display:flex;flex-direction:column;gap:10px">' +
      '<div class="panel opt col"><div><b>Il tuo nome</b><span>Visto dagli altri piloti</span></div><div class="nrow"><input id="n-name" class="inp" maxlength="20" value="' + netEsc(NET.myName || S.name || '') + '"><button class="btn sm" id="n-dice" title="Un altro nome di fantasia" aria-label="Un altro nome di fantasia">🎲</button></div></div>' +
      '<div class="panel opt col"><div><b>Circuito</b><span>' + (host ? 'Scegli tu: sei l\'host' : 'Lo sceglie l\'host') + '</span></div>' + tracks + '</div>' +
      '<div class="panel opt"><div><b>Benzina e gomme</b><span>Pit stop; gara di ' + SIM_LAPS + ' giri</span></div>' + seg('sim', ['Off', 'On'], [0, 1]) + '</div>' +
      (cfg.sim ? '' : '<div class="panel opt"><div><b>Giri</b></div>' + seg('laps', ['3', '5', '8', '10'], [3, 5, 8, 10]) + '</div>') +
      '<div class="panel opt"><div><b>Avversari IA</b><span>Riempiono i posti fino a ' + TEAMS.length + '</span></div>' + seg('ai', ['No', 'Sì'], [0, 1]) + '</div>' +
      '<div class="panel opt col"><div><b>Livello IA</b></div>' + seg('diff', DIFF.map(d => d.n), DIFF.map((d, k) => k)) + '</div>' +
      '<div class="panel opt col"><div><b>La tua scuderia</b><span>' + TEAMS[me.team].name + '</span></div><div class="chips">' + chips + '</div></div>' +
      '</div><div class="panel side"><h3>Lobby · ' + NET.players.length + '/' + TEAMS.length + ' piloti</h3><table class="board">' + list + '</table>' +
      '<p class="note">' + (host ? (ready > 1 || cfg.ai ? 'Avvia quando ci sono tutti. Chi è nei risultati entra alla gara successiva.' : 'Aspetta almeno un altro pilota o attiva l\'IA.') : 'In attesa che l\'host avvii la gara…') + '</p></div></div>' +
      '<div class="acts">' + (host ? '<button class="btn go" id="n-start"' + (ready > 1 || cfg.ai ? '' : ' disabled') + '>Avvia la gara</button>' : '') + '<button class="btn" id="n-leave">Esci dalla lobby</button></div>';
  }
  const s = screen(bar('Multigiocatore LAN', 'netBack') + '<div class="scroll"><div class="wrap">' + body + '</div></div>');
  const keepName = () => { const n = $('n-name'); if (!n) return; const v = n.value.trim().slice(0, 20); if (v && v !== S.name) { S.name = v; S.nameAuto = 0; save(); } };
  const nm = $('n-name');
  if (nm) { nm.onchange = () => { keepName(); if (NET.id) netSend({ t: 'name', name: S.name, auto: 0 }); }; nm.onblur = () => { if (NET.dirty) { NET.dirty = false; setTimeout(showNet, 0); } }; nm.onkeydown = e => { if (e.key === 'Enter') nm.blur(); }; }
  const dice = $('n-dice'); if (dice) dice.onclick = () => { beep(660, .05, .04); S.name = funName(S.name); S.nameAuto = 1; save(); if (NET.id) netSend({ t: 'name', name: S.name, auto: 1 }); else $('n-name').value = S.name; };
  s.querySelectorAll('[data-lm]').forEach(b => b.onclick = () => { beep(660, .05, .04); NET.err = ''; NET.mode = b.dataset.lm; showNet(); });
  const connect = url => { audioInit(); keepName(); NET.err = ''; netConnect(url); };
  const cr = $('n-create'); if (cr) cr.onclick = () => connect(netDefaultUrl());
  const jh = $('n-joinhere'); if (jh) jh.onclick = () => connect(netDefaultUrl());
  const op = $('n-open'); if (op) op.onclick = () => { keepName(); location.href = 'http://localhost:' + NET_PORT + '/?lan=create'; };
  const rt = $('n-retry'); if (rt) rt.onclick = () => { NET.err = ''; netHome('create'); };
  const join = async host => {
    host = netHost(host); if (!host) { NET.err = 'Scrivi l\'indirizzo della partita'; showNet(); return; }
    keepName(); S.server = host; save(); NET.err = ''; NET.state = 'connecting'; NET.url = 'ws://' + host + '/ws'; showNet();
    const j = await netProbe(host); NET.state = 'off';
    if (!j) { NET.err = 'Nessuna partita a ' + host + ': controlla l\'indirizzo e che il PC sia sulla stessa rete.'; showNet(); return; }
    if (j.players >= j.max) { NET.err = 'Partita piena (' + j.max + ' piloti).'; showNet(); return; }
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
