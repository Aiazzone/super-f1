'use strict';
// ================= team radio, live standings, crowd camera flashes =================
// Team principals: invented people, one per team, drawn as 20x20 pixel portraits.
const BOSSES = [
  { name: 'Gianni Ferraro', skin: 0xe0b08a, hair: 0x2a2018, style: 'short', glasses: 1, beard: 0, pitch: 115 },
  { name: 'Henrik Lindqvist', skin: 0xf0c8a8, hair: 0xd8c070, style: 'short', glasses: 0, beard: 1, pitch: 105 },
  { name: 'Paul Whitmore', skin: 0xe8bc98, hair: 0x9a9aa0, style: 'grey', glasses: 1, beard: 0, pitch: 100 },
  { name: 'Claire Moreau', skin: 0xf2cfb0, hair: 0x6a3a1e, style: 'long', glasses: 0, beard: 0, pitch: 205 },
  { name: 'Ama Mensah', skin: 0x8a5a3a, hair: 0x1a1410, style: 'curly', glasses: 0, beard: 1, pitch: 110 },
  { name: 'Rafael Castell', skin: 0xd8a47a, hair: 0x1a1410, style: 'bald', glasses: 0, beard: 2, pitch: 95 },
  { name: 'Yuki Tanaka', skin: 0xeec8a0, hair: 0x101014, style: 'short', glasses: 1, beard: 0, pitch: 125 },
  { name: 'Lena Kowalska', skin: 0xf4d2b8, hair: 0xe0b860, style: 'long', glasses: 1, beard: 0, pitch: 215 },
  { name: 'Marco Bellandi', skin: 0xe4b48e, hair: 0x3a2a1a, style: 'grey', glasses: 0, beard: 1, pitch: 102 },
  { name: 'Ingrid Solberg', skin: 0xf6d6bf, hair: 0xb04a22, style: 'long', glasses: 0, beard: 0, pitch: 210 },
  { name: 'Tomás Herrera', skin: 0xb07a52, hair: 0x15110e, style: 'curly', glasses: 1, beard: 0, pitch: 118 },
];
function drawFace(g, k, mouth) {
  const B = BOSSES[k], T = TEAMS[k], px = (x, y, c) => { g.fillStyle = css(c); g.fillRect(x, y, 1, 1); }, rect = (x, y, w, h, c) => { g.fillStyle = css(c); g.fillRect(x, y, w, h); };
  rect(0, 0, 20, 20, shadeCol(T.a === 0x1b1b20 ? 0x34343c : T.a, .45));
  rect(2, 17, 16, 3, T.a); rect(8, 16, 4, 2, T.b); rect(3, 17, 2, 3, shadeCol(T.a, .8)); rect(15, 17, 2, 3, shadeCol(T.a, .8));
  rect(8, 14, 4, 3, shadeCol(B.skin, .85));
  for (let y = 4; y <= 14; y++) { const w = y < 6 ? 3 : y > 12 ? 3 : 5; rect(10 - w, y, w * 2, 1, B.skin); }
  for (let y = 6; y <= 12; y++) px(14, y, shadeCol(B.skin, .85));
  const H = B.hair;
  if (B.style === 'long') { rect(4, 3, 12, 3, H); rect(4, 5, 2, 11, H); rect(14, 5, 2, 11, H); rect(6, 5, 2, 1, H); }
  else if (B.style === 'curly') { for (let x = 5; x <= 14; x++) rect(x, (x % 2) ? 2 : 3, 1, 3, H); rect(5, 5, 1, 3, H); rect(14, 5, 1, 3, H); }
  else if (B.style === 'bald') { rect(5, 6, 1, 4, H); rect(14, 6, 1, 4, H); px(7, 4, shadeCol(B.skin, 1.12)); }
  else { rect(5, 3, 10, 2, H); rect(5, 5, 1, 3, H); rect(14, 5, 1, 3, H); if (B.style === 'grey') rect(6, 3, 3, 1, shadeCol(H, 1.25)); }
  rect(7, 8, 2, 1, shadeCol(H, .9)); rect(11, 8, 2, 1, shadeCol(H, .9));
  px(7, 9, 0x1a1a20); px(12, 9, 0x1a1a20); px(8, 9, 0xf5f5f0); px(11, 9, 0xf5f5f0);
  if (B.glasses) { g.strokeStyle = '#1a1a20'; g.lineWidth = 1; g.strokeRect(6.5, 8.5, 3, 2); g.strokeRect(10.5, 8.5, 3, 2); px(9, 9, 0x1a1a20); }
  px(10, 10, shadeCol(B.skin, .8)); px(10, 11, shadeCol(B.skin, .8));
  if (B.beard) { rect(6, 12, 8, 3, B.beard === 2 ? shadeCol(H, 1.4) : H); rect(7, 15, 6, 1, B.beard === 2 ? shadeCol(H, 1.4) : H); }
  rect(8, 12 + (B.beard ? 0 : 0), 4, mouth > .5 ? 2 : 1, mouth > .15 ? 0x5a1a1a : 0x9a4a4a);
  if (mouth > .15) rect(9, 12, 2, 1, 0xf0e8e0);
  rect(3, 6, 2, 5, 0x22222a); rect(15, 6, 2, 5, 0x22222a); rect(3, 7, 2, 3, T.b); rect(15, 7, 2, 3, T.b); rect(5, 2, 10, 1, 0x22222a); px(4, 3, 0x22222a); px(15, 3, 0x22222a);
  px(15, 11, 0x22222a); px(14, 12, 0x22222a); px(13, 13, 0x22222a); px(12, 13, 0xd8262a);
}
const RADIO_FAST = [
  'Giro veloce! Ottimo lavoro, continua così.',
  'Fantastico, {t}! Sei il più veloce in pista.',
  'Grande ritmo. Tieni questo passo.',
  'Che giro! Al muretto sono tutti in piedi.',
  'Perfetto. Le gomme stanno bene, puoi spingere ancora.',
  'Giro tutto viola, bravissimo!',
  'Sei il più veloce di tutti. Resta concentrato.',
  'Bel giro, bel giro! Continua con questo ritmo.',
  'Incredibile, {t}! Nessuno va forte come te.',
  'Ottimo. Ora gestisci, niente rischi inutili.',
  'Così si fa! Stai guadagnando su tutti.',
  'Giro da pole position. Siamo fieri di te.',
  'Questo è il passo giusto. Avanti così.',
  'I dati sono perfetti, non cambiare niente.',
  'Giro veloce in tasca. Bravissimo!',
  'Hai trovato il limite. Restaci sopra.',
  'Fenomenale. Tutta la squadra è con te.',
  'Tempo fantastico, {t}. Continua a spingere.',
  'Splendido! Curve pulite, frenate perfette.',
  'Questo è un giro da campione.',
  'Ottimo ritmo. Occhio ai cordoli e continua così.',
  'Mamma mia che giro! Avanti così.',
];
const RADIO_BOX = ['Box, box! Rientra questo giro.', 'Box questo giro: benzina e gomme pronte.', 'Rientra ai box, ti aspettiamo.', 'Box, box, box! È il momento giusto.', 'Gomme finite, vieni dentro questo giro.'];
const RADIO_REC = ['Nuovo record, {t}! Spettacolo.', 'Record della pista! {t}, giro perfetto.', 'Hai battuto il tuo record: {t}. Bravo!', 'Questo è il giro migliore di sempre. Continua così!'];
const RADIO_POLE = ['Pole provvisoria! {t}, giro stupendo.', 'Sei in testa, {t}! Davanti a tutti.', 'Che giro, {t}! Per ora la pole è nostra.', 'Primo tempo! {t}. Al muretto applaudono.'];
const RAD = { on: false, t: 0, dur: 0, text: '', syl: [], used: [], k: 0, end: 0, el: null, spec: null, face: null, tts: false };
function speakTime(t) { const m = Math.floor(t / 60), s = t - m * 60, ss = Math.floor(s), cc = Math.round((s - ss) * 100); return (m ? m + ' minuto, ' : '') + ss + ' e ' + cc; }
function radioMsg(kind) {
  const pool = kind === 'crash' ? RADIO_CRASH : kind === 'rec' ? RADIO_REC : kind === 'box' ? RADIO_BOX : kind === 'pole' ? RADIO_POLE : RADIO_FAST;
  let i, n = 0; do { i = Math.floor(Math.random() * pool.length); n++; } while (RAD.used.indexOf(pool[i]) >= 0 && n < 20);
  RAD.used.push(pool[i]); if (RAD.used.length > 12) RAD.used.shift();
  return pool[i];
}
function radioSay(kind, lt) {
  if (RAD.on || !G || G.demo) return;
  const k = S.team, B = BOSSES[k], raw = radioMsg(kind), text = raw.replace('{t}', fmtTime(lt)), spoken = raw.replace('{t}', speakTime(lt));
  const el = $('radio'); RAD.el = el; RAD.on = true; RAD.t = 0; RAD.k = k; RAD.text = text; RAD.dur = clamp(text.length * .062, 1.8, 4.2); RAD.syl = []; RAD.tts = false;
  el.style.setProperty('--tc', css(TEAMS[k].a === 0x1b1b20 ? TEAMS[k].b : TEAMS[k].a));
  $('r-name').textContent = B.name; $('r-team').textContent = TEAMS[k].name; $('r-text').textContent = '';
  el.hidden = false; el.className = 'radio unroll';
  RAD.face = $('r-face').getContext('2d'); RAD.spec = $('r-spec').getContext('2d'); RAD.lv = 0;
  drawFace(RAD.face, k, 0);
  // syllable plan: drives the synthetic voice, the spectrogram and the mouth
  let t = .55; while (t < .55 + RAD.dur) { const d = .09 + Math.random() * .12; RAD.syl.push({ t0: t, t1: t + d, f: B.pitch * (.85 + Math.random() * .35), v: Math.floor(Math.random() * 4) }); t += d + (Math.random() < .18 ? .14 : .025); }
  RAD.end = t + .2;
  if (S.radio === 2 && window.speechSynthesis && S.audio) {
    try { const u = new SpeechSynthesisUtterance(spoken); u.lang = 'it-IT'; u.rate = 1.08; u.pitch = B.pitch > 170 ? 1.15 : .9; const vs = speechSynthesis.getVoices().filter(v => /^it/i.test(v.lang)); if (vs.length) u.voice = vs[0]; u.onend = () => { RAD.ttsEnd = RAD.t; }; RAD.tts = true; RAD.ttsEnd = 0; setTimeout(() => { if (RAD.on) speechSynthesis.speak(u); }, 550); radioClick(); } catch (e) { RAD.tts = false; }
  } else if (S.radio === 1) radioVoice();
}
function radioClick() { if (!AC || !S.audio) return; try { const t = AC.currentTime, len = .12, b = AC.createBuffer(1, AC.sampleRate * len, AC.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length); const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(); f.type = 'bandpass'; f.frequency.value = 2200; g.gain.value = .06; s.buffer = b; s.connect(f); f.connect(g); g.connect(AC.destination); s.start(t); } catch (e) { } }
// a "voice" made of filtered syllables over a radio band: it sounds like someone talking on
// the pit radio without words, and it never needs a speech engine
function radioVoice() {
  if (!AC || !S.audio) return;
  try {
    const t0 = AC.currentTime, out = AC.createGain(), hp = AC.createBiquadFilter(), lp = AC.createBiquadFilter(), sh = AC.createWaveShaper();
    hp.type = 'highpass'; hp.frequency.value = 380; lp.type = 'lowpass'; lp.frequency.value = 3200; out.gain.value = .55;
    const cv = new Float32Array(256); for (let i = 0; i < 256; i++) { const x = i / 128 - 1; cv[i] = Math.tanh(x * 2.2); } sh.curve = cv;
    hp.connect(lp); lp.connect(sh); sh.connect(out); out.connect(AC.destination);
    const F1 = [700, 400, 550, 300], F2 = [1200, 2200, 1700, 900];
    for (const s of RAD.syl) {
      const o = AC.createOscillator(), g = AC.createGain(), b1 = AC.createBiquadFilter(), b2 = AC.createBiquadFilter();
      o.type = 'sawtooth'; o.frequency.setValueAtTime(s.f * 1.06, t0 + s.t0); o.frequency.linearRampToValueAtTime(s.f * .94, t0 + s.t1);
      b1.type = 'bandpass'; b1.frequency.value = F1[s.v]; b1.Q.value = 5; b2.type = 'bandpass'; b2.frequency.value = F2[s.v]; b2.Q.value = 7;
      g.gain.setValueAtTime(0, t0 + s.t0); g.gain.linearRampToValueAtTime(.22, t0 + s.t0 + .025); g.gain.setValueAtTime(.2, t0 + s.t1 - .03); g.gain.linearRampToValueAtTime(0, t0 + s.t1);
      o.connect(b1); o.connect(b2); b1.connect(g); b2.connect(g); g.connect(hp); o.start(t0 + s.t0); o.stop(t0 + s.t1 + .02);
    }
    radioClick(); setTimeout(() => { if (RAD.on) { radioClick(); beep(1250, .09, .03, 'sine'); } }, RAD.end * 1000);
  } catch (e) { }
}
function radioLevel(t) {
  if (RAD.tts) { const on = t > .55 && (!RAD.ttsEnd || t < RAD.ttsEnd) && t < .55 + RAD.dur * 2.2; return on ? .35 + .65 * Math.abs(Math.sin(t * 17 + Math.sin(t * 5) * 2)) : 0; }
  for (const s of RAD.syl) if (t >= s.t0 && t <= s.t1) { const u = (t - s.t0) / (s.t1 - s.t0); return Math.sin(u * Math.PI) * (.7 + .3 * Math.random()); }
  return 0;
}
let _specAcc = 0;
// the voice as a single line that vibrates: an oscilloscope trace in the team colour
function drawWave(g, t, lv, team) {
  const W = g.canvas.width, H = g.canvas.height, mid = H / 2, col = css(team.a === 0x1b1b20 || team.a === 0xeeeeea ? team.b : team.a);
  g.clearRect(0, 0, W, H);
  g.fillStyle = 'rgba(255,255,255,.06)'; for (let x = 0; x < W; x += 12) g.fillRect(x, mid, 6, 1);
  const amp = (H / 2 - 4) * Math.min(1, lv * 1.15), ph = t * 26;
  g.lineJoin = 'round'; g.lineCap = 'round';
  for (const pass of [0, 1]) {
    g.beginPath();
    for (let x = 0; x <= W; x += 2) {
      const u = x / W, env = Math.sin(u * Math.PI) ** 1.4;
      const y = mid + amp * env * (Math.sin(u * 19 + ph) * .55 + Math.sin(u * 41 - ph * 1.7) * .3 + Math.sin(u * 87 + ph * 2.9) * .15);
      if (x) g.lineTo(x, y); else g.moveTo(x, y);
    }
    if (pass === 0) { g.strokeStyle = col; g.globalAlpha = .35; g.lineWidth = 7; g.shadowColor = col; g.shadowBlur = 10; }
    else { g.strokeStyle = '#fff'; g.globalAlpha = .95; g.lineWidth = 2; g.shadowBlur = 0; }
    g.stroke();
  }
  g.globalAlpha = 1; g.shadowBlur = 0;
}
function radioStep(dt) {
  if (!RAD.on) return;
  RAD.t += dt; const t = RAD.t, lv = radioLevel(t);
  _specAcc += dt;
  RAD.lv += (lv - RAD.lv) * Math.min(1, dt * 18); // smoothed level
  drawWave(RAD.spec, t, RAD.lv, TEAMS[RAD.k]);
  if (_specAcc > 1 / 30) { _specAcc = 0; drawFace(RAD.face, RAD.k, lv); }
  const talk = RAD.tts ? Math.min(1, Math.max(0, (t - .45) / (RAD.dur * 1.3))) : Math.min(1, Math.max(0, (t - .45) / (RAD.end - .55)));
  const txt = RAD.text.slice(0, Math.ceil(RAD.text.length * talk)); if ($('r-text').textContent !== txt) $('r-text').textContent = txt;
  const end = RAD.tts ? (RAD.ttsEnd || Math.max(RAD.end, .55 + RAD.dur * 2.2)) : RAD.end;
  if (t > end + 1.8 && RAD.el.className !== 'radio rollup') RAD.el.className = 'radio rollup';
  if (t > end + 2.3) radioStop();
}
function radioStop() { RAD.on = false; const el = $('radio'); el.hidden = true; el.className = 'radio'; try { if (RAD.tts) speechSynthesis.cancel(); } catch (e) { } }
// ---- live standings panel (right side) ----
const BOARD = { on: false, t: 0, dur: 0, acc: 0 };
function gapOf(c, leader) {
  const g = G; if (c === leader) return null;
  if (c.fin && leader.fin) return '+' + (c.finT - leader.finT).toFixed(2).replace('.', ',');
  const i = c.idx, L = g.passLap[i];
  if (L > c.lap) return '+' + (L - c.lap) + (L - c.lap > 1 ? ' giri' : ' giro');
  if (L === c.lap) return '+' + Math.max(0, g.t - g.passT[i]).toFixed(2).replace('.', ',');
  return '';
}
function boardShow(sec) {
  const g = G; if (!g || g.demo || g.mode === 'tt' || g.cars.length < 2 || g.player.fin) return;
  const el = $('board'); BOARD.t = 0; BOARD.dur = sec || 7;
  if (!BOARD.on) { BOARD.on = true; el.hidden = false; el.className = 'board-p unroll'; boardFill(true); }
}
function boardFill(first) {
  const g = G, st = standings(), leader = st[0], p = g.player;
  $('b-lap').textContent = Math.min(g.laps, Math.max(1, leader.lap)) + '/' + g.laps;
  $('b-list').innerHTML = st.map((c, k) => { const gp = gapOf(c, leader); return '<li class="' + (c === p ? 'me' : '') + '" style="--i:' + k + (first ? '' : ';animation:none') + '"><span class="bp">' + (k + 1) + '</span><i class="bf" style="background:' + css(c.team.a) + ';border-color:' + css(c.team.b) + '"></i><span class="bn">' + (c === p ? 'TU' : drvName(c).split(' ').pop().toUpperCase()) + '</span><span class="bg">' + (c.pit ? '<em class="bx">BOX</em>' : '') + (gp == null ? 'Leader' : gp) + '</span></li>'; }).join('');
}
function boardStep(dt) {
  if (!BOARD.on || !G) return;
  BOARD.t += dt; BOARD.acc += dt;
  if (BOARD.acc > .25 && BOARD.t < BOARD.dur) { BOARD.acc = 0; boardFill(false); }
  const el = $('board');
  if (BOARD.t > BOARD.dur && el.className !== 'board-p rollup') el.className = 'board-p rollup';
  if (BOARD.t > BOARD.dur + .5) boardStop();
}
function boardStop() { BOARD.on = false; const el = $('board'); el.hidden = true; el.className = 'board-p'; }
// ---- photographers' flashes in the grandstands, where the cars are passing ----
const FLASH = [];
function crowdFlashes(dt, list, proj, focus) {
  if (!focus || G.phase === 'lights') { FLASH.length = 0; return; }
  for (const e of list) {
    const s = e.s; if (!s || !s.crowd) continue;
    const c = Math.cos(s.ang), sn = Math.sin(s.ang), dx = focus.x - s.x, dy = focus.y - s.y, L = s.crowd.L;
    const u = clamp(dx * c + dy * sn, -L / 2, L / 2), px = s.x + c * u, py = s.y + sn * u, d = Math.hypot(focus.x - px, focus.y - py);
    if (d > 230) continue;
    let n = dt * 55 * (1 - d / 230) * (L / 56);
    while (n > 0) {
      if (Math.random() < Math.min(1, n)) {
        const cr = s.crowd, r = Math.floor(Math.random() * cr.rows), uu = clamp(u + (Math.random() - .5) * 70, -L / 2 + 2, L / 2 - 2), vv = cr.y0 + r * cr.dy + 1.5 - cr.D / 2;
        FLASH.push({ x: s.x + c * uu - sn * vv, y: s.y + sn * uu + c * vv, z: cr.z0 + r * 2 + 1, t: .08 + Math.random() * .1 });
      }
      n -= 1;
    }
  }
  for (let k = FLASH.length - 1; k >= 0; k--) { const f = FLASH[k]; f.t -= dt; if (f.t <= 0) { FLASH.splice(k, 1); continue; } const p = proj(f.x, f.y), x = Math.round(p[0]), y = Math.round(p[1] - f.z);
    const big = f.t > .07; ctx.fillStyle = 'rgba(255,250,220,.28)'; ctx.fillRect(x - 3, y - 3, 7, 7); ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fillRect(x - (big ? 4 : 2), y, big ? 9 : 5, 1); ctx.fillRect(x, y - (big ? 4 : 2), 1, big ? 9 : 5); ctx.fillStyle = '#fff'; ctx.fillRect(x - 1, y - 1, 3, 3); }
  if (FLASH.length > 400) FLASH.splice(0, FLASH.length - 400);
}
function cupAway() { if (FX.on && !FX.cupOut) { FX.cupOut = true; cupEl.className = 'out'; } }
function fxStop() { FX.on = false; FX.parts.length = 0; fxEl.hidden = true; cupEl.className = ''; }
function fxStep(dt) {
  if (!FX.on) return;
  FX.t += dt; if (FX.t > FX.hold) cupAway();
  const W = fxC.width, H = fxC.height, P = FX.parts;
  if (FX.rain > 0) { FX.rain -= dt; FX.spawn += dt * 60; while (FX.spawn > 1) { FX.spawn--; addConf(Math.random() * W, -12, (Math.random() - .5) * 60, 60 + Math.random() * 80); } }
  const dr = Math.exp(-2.4 * dt);
  fxX.setTransform(1, 0, 0, 1, 0, 0); fxX.clearRect(0, 0, W, H);
  for (let k = P.length - 1; k >= 0; k--) {
    const p = P[k];
    p.vy = (p.vy + 380 * dt) * dr; p.vx *= dr;
    p.x += (p.vx + Math.sin(FX.t * p.ws + p.ph) * p.sw) * dt; p.y += p.vy * dt; p.rot += p.vr * dt; p.fl += p.vf * dt;
    if (p.y > H + 20) { P.splice(k, 1); continue; }
    const c = Math.cos(p.rot), s = Math.sin(p.rot), f = Math.cos(p.fl);
    fxX.setTransform(c, s, -s * f, c * f, p.x, p.y); fxX.fillStyle = p.c; fxX.globalAlpha = f < 0 ? .7 : 1; fxX.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
  }
  fxX.setTransform(1, 0, 0, 1, 0, 0); fxX.globalAlpha = 1;
  if (!FX.cupOut) { FX.ang += dt * 1.3; cupX.clearRect(0, 0, 72, 72); drawStackLive(cupX, FX.M.model, 36, SCR * .62 - 2 + Math.sin(FX.t * 2.2) * 1.5, FX.ang); }
  if (FX.cupOut && FX.rain <= 0 && !P.length) fxStop();
}
addEventListener('resize', () => { if (FX.on) fxResize(); });
