'use strict';
// ================= car damage (option "Danni") =================
// Only the player's car. Every hit against a wall or another car costs some "life" (c.hp),
// in proportion to the impact speed; a stop at the pits repairs it. A damaged car is a little
// slower (up to -10% of power) and smokes. At 0 the car is destroyed: retired, and after a few
// seconds the team principal says something to cheer you up; then the results.
// Not in LAN, time trial or qualifying.
const DMG = { smoke: [] };
const RADIO_CRASH = [
  'Tranquillo, l\'importante è che tu stia bene.',
  'Peccato, eri veloce. La prossima la vinciamo noi.',
  'Non è colpa tua, quel muro era messo male.',
  'Stai bene? La macchina si ripara, tu sei insostituibile.',
  'Capita anche ai campioni. Testa alla prossima gara.',
  'I meccanici hanno già pronto il caffè. Torna al box.',
  'Ok, respira. Oggi non era giornata.',
  'Abbiamo visto il passo: la prossima volta si va sul podio.',
  'Pazienza. Ne parliamo davanti a una pizza.',
  'La macchina è da rifare, ma il pilota c\'è. Bravo comunque.'
];
function dmgSetup(g, opts) {
  g.dmg = !g.demo && !opts.net && (g.mode === 'race' || g.mode === 'champ') && !!S.dmg;
  g.pits = g.sim || g.dmg;
  DMG.smoke.length = 0;
}
function dmgHit(c, amount) {
  const g = G; if (!g || !g.dmg || c.hp == null || c.remote || c.out || c.fin || g.phase !== 'run' || amount <= 0) return;
  if (!c.player) { c.hp = Math.max(15, c.hp - amount); return; }   // the AI never breaks down: it slows and goes to get repaired
  const was = c.hp; c.hp = Math.max(0, c.hp - amount);
  if (c.hp <= 0) { dmgCrash(c); return; }
  if (was >= 40 && c.hp < 40) { toast('Vettura danneggiata: rientra ai box', 'red'); radioStop(); radioSay('box'); }
}
function dmgCrash(c) {
  const g = G; c.out = true; c.outT = g.t; c.vx = c.vy = 0; c.thr = 0; c.brk = 1;
  g.doneT = 0; g.shake = 9; hitFx(1);
  try { thud(420); } catch (e) {}
  haptic(400, 1, 1, true);
  for (let k = 0; k < 60; k++) { const a = Math.random() * TAU, s = 40 + Math.random() * 160; parts.push({ x: c.x, y: c.y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, t: .3 + Math.random() * .6, c: ['#ffd23f', '#ff8a1f', '#e8202a', '#2a2a30'][k % 4] }); }
  for (let k = 0; k < 14; k++) DMG.smoke.push({ x: c.x + (Math.random() - .5) * 16, y: c.y + (Math.random() - .5) * 16, t: 0, life: 1.4 + Math.random() * 1.6, r: 4 + Math.random() * 5, fire: Math.random() < .5 });
  toast('Vettura distrutta! Sei fuori dalla gara', 'red');
}
function dmgStep(g, dt) {
  const p = g.player;
  if (p && g.dmg) {
    if (p.out) {
      p.vx = p.vy = 0;
      if (Math.random() < dt * 12) DMG.smoke.push({ x: p.x + (Math.random() - .5) * 10, y: p.y + (Math.random() - .5) * 10, t: 0, life: 1.6 + Math.random(), r: 3 + Math.random() * 3, fire: g.t - p.outT < 4 && Math.random() < .4 });
      if (!p.consoled && g.t - p.outT > 2.5) { p.consoled = true; radioStop(); radioSay('crash'); }
    } else if (p.hp < 35 && Math.random() < dt * (35 - p.hp) * .25) DMG.smoke.push({ x: p.x - Math.cos(p.ang) * 12, y: p.y - Math.sin(p.ang) * 12, t: 0, life: .9, r: 2 + Math.random() * 2 });
  }
  if (g.dmg) for (const c of g.cars) if (!c.player && c.hp < 35 && Math.random() < dt * (35 - c.hp) * .15) DMG.smoke.push({ x: c.x - Math.cos(c.ang) * 12, y: c.y - Math.sin(c.ang) * 12, t: 0, life: .8, r: 2 + Math.random() * 2 });
  for (let k = DMG.smoke.length - 1; k >= 0; k--) { const s = DMG.smoke[k]; s.t += dt; if (s.t >= s.life) DMG.smoke.splice(k, 1); }
  if (DMG.smoke.length > 300) DMG.smoke.splice(0, DMG.smoke.length - 300);
}
// smoke rises from the wreck (and thin smoke from a damaged car)
function dmgDraw(proj) {
  for (const s of DMG.smoke) {
    const q = proj(s.x, s.y), u = s.t / s.life, r = Math.round(s.r * (1 + u * 1.6)), x = Math.round(q[0]) - r, y = Math.round(q[1] - 6 - u * 34) - r;
    if (s.fire && u < .35) { ctx.fillStyle = 'rgba(255,' + Math.round(200 - u * 300) + ',40,' + (.9 - u * 2).toFixed(2) + ')'; ctx.fillRect(x + 1, y + 1, r * 2 - 2, r * 2 - 2); continue; }
    ctx.fillStyle = 'rgba(52,52,58,' + (.55 * (1 - u)).toFixed(3) + ')'; ctx.fillRect(x, y + 1, r * 2, r * 2 - 2); ctx.fillRect(x + 1, y, r * 2 - 2, r * 2);
  }
}
function dmgHUD(p) {
  const on = !!(G && G.dmg), el = $('h-dmg');
  if (el.hidden === on) el.hidden = !on;
  if (!on) return;
  const hp = p.hp;
  $('d-bar').style.width = hp.toFixed(1) + '%';
  $('d-bar').style.background = hp > 60 ? '#3ad07a' : hp > 30 ? '#ffb020' : '#ff3a3a';
  setText($('d-txt'), Math.round(hp) + '%');
  setText($('d-sub'), p.out ? 'Distrutta' : hp >= 99 ? 'Integra' : hp > 60 ? 'Danni lievi' : hp > 30 ? 'Danni: vai ai box' : 'Danni gravi!');
  el.classList.toggle('warn', hp <= 30);
}
