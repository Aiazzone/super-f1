'use strict';
// ================= qualifying =================
// Option "Qualifiche" (Giocabilità), for single races and the championship (not in LAN).
// The player is alone on the track: a launch lap, then QUALI_LAPS timed laps. Cutting the
// track cancels the lap, and DRS is free in its zones. The rivals' times come from the same
// physics: before the session each AI car drives a flying lap on its own, in the same
// weather, with a little spread. The race grid follows the times; without a valid lap the
// player starts last.
const QUALI_LAPS = 2;
function qualiTimes(tr, wet) {
  const saveG = G, out = [], d = S.diff, dt = 1 / 120;
  try {
    for (let k = 0; k < TEAMS.length; k++) {
      if (k === S.team) continue;
      const team = TEAMS[k], c = newCar(team, false, team.ai * DIFF[d].k); aiPace(c, d); placeCar(c, gridPos(tr, 0));
      G = { cars: [c], tr, mode: 'qsim', phase: 'run', wet, sim: false, shake: 0 };
      let t = 0, cross = 0, t0 = 0, lap = 0;
      for (let s = 0; s < 120 * 300 && cross < 3; s++) {
        physics(c, aiInput(c, tr), dt, tr); drsUpdate(c, tr, dt); t += dt;
        if (c.prevIdx > tr.n * .8 && c.idx < tr.n * .2) { cross++; if (cross === 2) t0 = t; else if (cross === 3) lap = t - t0; }
      }
      out.push({ k, t: (lap || 999) * (1 + (Math.random() - .5) * .01) });
    }
  } finally { G = saveG; }
  return out;
}
function qualiPole(g) { let t = Math.min(...g.qai.map(q => q.t)); if (g.player && isFinite(g.player.best)) t = Math.min(t, g.player.best); return t; }
function qualiProv(g, t) { return 1 + g.qai.filter(q => q.t < t).length; }
// a timed lap is over
function qualiLap(c, lt, valid) {
  const g = G;
  if (!valid) { toast('Non valido ' + fmtTime(lt)); return; }
  const best = lt <= c.best, pos = qualiProv(g, c.best);
  if (best) g.bestTrace = g.trace.slice();
  if (best && pos === 1) { toast('Pole provvisoria ' + fmtTime(lt), 'purple'); radioSay('pole', lt); }
  else toast((best ? 'P' + pos + ' · ' : 'Giro ') + fmtTime(lt), best && pos <= 3 ? 'purple' : '');
}
// after the last timed lap: the car drives back by itself (AI), then the times
function qualiEnd(c) { c.fin = true; c.finT = raceTime(); G.doneT = 0; }
function qualiGrid(g) {
  const p = g.player, rows = g.qai.map(q => ({ k: q.k, t: q.t })).concat([{ k: S.team, t: isFinite(p.best) ? p.best : Infinity, me: true }]);
  rows.sort((a, b) => a.t - b.t);
  return rows;
}
function showQualiResults() {
  const g = G, tr = g.tr; if (!g || g.qShown) return;
  g.qShown = g.resultsShown = true; showHUD(false); radioStop(); boardStop();
  const rows = qualiGrid(g), pos = rows.findIndex(r => r.me) + 1, pole = rows[0].t;
  g.qnext = { mode: g.opts.mode, track: tr.def.id, grid: rows.map(r => r.k), wx: g.wet, qpos: pos };
  const body = rows.map((r, k) => {
    const t = TEAMS[r.k], time = isFinite(r.t) ? (k === 0 ? fmtTime(r.t) : '+' + (r.t - pole).toFixed(3).replace('.', ',')) : 'Nessun tempo';
    return '<tr class="' + (r.me ? 'you' : '') + '"><td>' + (k + 1) + '</td><td>' + flagHTML(t) + (r.me ? 'Tu' : t.drv) + '</td><td class="g">' + t.name + '</td><td class="t">' + time + '</td></tr>';
  }).join('');
  const me = rows[pos - 1], chip = pos === 1 ? '<span class="chip gold">Pole position</span>' : pos === 2 ? '<span class="chip silver">Prima fila</span>' : '';
  const sub = isFinite(me.t) ? chip + '<span>' + fmtTime(me.t) + '</span>' + (pos > 1 ? '<span>+' + (me.t - pole).toFixed(3).replace('.', ',') + ' dalla pole</span>' : '') : '<span>Nessun giro valido: parti ultimo</span>';
  screen(bar('Qualifiche · ' + tr.def.name, 'title') + '<div class="scroll"><div class="wrap"><div class="res"><div style="display:flex;flex-direction:column;gap:12px"><div class="plate rtime"><div class="pix">Qualifiche' + (g.wet ? ' · ' + wetLabel(g.wet) : '') + ' · ' + TEAMS[S.team].name + '</div><div class="big">P' + pos + '</div><div class="sub">' + sub + '</div></div>' +
    '<p class="note">Si parte in quest\'ordine. ' + (g.wet ? 'La pioggia resta anche in gara.' : 'Il meteo resta lo stesso in gara.') + '</p></div>' +
    '<div class="panel side"><h3>Griglia di partenza</h3><table class="board">' + body + '</table></div></div>' +
    '<div class="acts"><button class="btn go" data-a="qgo">Via alla gara</button><button class="btn" data-a="qagain">Ripeti qualifiche</button><button class="btn" data-a="title">Menu</button></div></div></div>');
  g.phase = 'done';
  if (pos === 1) { beep(784, .12, .06, 'square'); setTimeout(() => beep(1046, .25, .06, 'square'), 130); }
}
