'use strict';
// ================= save data =================
const SAVE_KEY = 'superf1.v1'; // new key: the circuits changed, old records and ghosts no longer apply
const S = { champLen: 1, extra: 1, name: '', server: '', sim: 0, dmg: 0, quali: 1, wx: 1, vib: 1, drs: 1, music: 1, crowd: 1, team: 2, laps: 3, steer: 0, fx: 1, radio: 1, diff: 1, audio: 1, cam: 0, units: 0, touch: 0, best: {}, ghost: {}, medals: {}, champ: null, titles: 0, wins: 0 };
try { const raw = localStorage.getItem(SAVE_KEY); if (raw) Object.assign(S, JSON.parse(raw)); } catch (e) { }
if (S.lang == null) S.lang = langDefault();   // first run: the browser's language
// layouts v2 (December 2026): Monza, Monte Carlo, Sakhir and Marina Bay now follow the real circuits,
// so their old records, medals and ghosts no longer apply; a championship in progress starts again
if ((S.trk || 0) < 2) {
  for (const id of ['valle', 'riva', 'dune', 'neon']) { delete S.best[id]; delete S.medals[id]; for (const k of Object.keys(S.ghost || {})) if (k === id || k.startsWith(id + ':')) delete S.ghost[k]; }
  S.champ = null; S.trk = 2;
}
function save() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) { } }
// Steering feel for keyboard / touch. rate: how fast the wheel turns in, ret: how fast it
// comes back to centre, red: how much lock is taken away at top speed, exp: response curve.
const STEER = [
  { id: 'classic', rate: 6.5, ret: 6.5, red: .25, exp: 1 },
  { id: 'direct', rate: 14, ret: 16, red: .15, exp: 1 },
  { id: 'soft', rate: 3.6, ret: 5, red: .35, exp: 1 },
  { id: 'progressive', rate: 5, ret: 12, red: .2, exp: 1.8 },
  { id: 'assisted', rate: 7, ret: 9, red: .5, exp: 1 },
];
// k: overall pace of the AI; corner: extra cornering speed of the AI (with the grip to hold it)
const DIFF = [{ id: 'easy', k: .88, corner: 1.02, top: 1 }, { id: 'normal', k: .945, corner: 1.035, top: 1.006 }, { id: 'hard', k: 1.0, corner: 1.055, top: 1.014 }];
// names (n) and descriptions (d) are resolved at read time from the language files
for (const x of STEER) { Object.defineProperty(x, 'n', { get() { return loc('save.steer.' + this.id); }, enumerable: true }); Object.defineProperty(x, 'd', { get() { return loc('save.steer.' + this.id + '.d'); }, enumerable: true }); }
for (const x of DIFF) Object.defineProperty(x, 'n', { get() { return loc('save.diff.' + this.id); }, enumerable: true });
