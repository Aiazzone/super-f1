'use strict';
// ================= save data =================
const SAVE_KEY = 'superf1.v1'; // new key: the circuits changed, old records and ghosts no longer apply
const S = { name: '', server: '', sim: 0, dmg: 0, quali: 1, wx: 1, vib: 1, drs: 1, music: 1, crowd: 1, team: 2, laps: 3, steer: 0, fx: 1, radio: 1, diff: 1, audio: 1, cam: 0, units: 0, touch: 0, best: {}, ghost: {}, medals: {}, champ: null, titles: 0, wins: 0 };
try { const raw = localStorage.getItem(SAVE_KEY); if (raw) Object.assign(S, JSON.parse(raw)); } catch (e) { }
function save() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) { } }
// Steering feel for keyboard / touch. rate: how fast the wheel turns in, ret: how fast it
// comes back to centre, red: how much lock is taken away at top speed, exp: response curve.
const STEER = [
  { n: 'Classico', d: 'La risposta originale: né lenta né brusca', rate: 6.5, ret: 6.5, red: .25, exp: 1 },
  { n: 'Diretto', d: 'Secco e immediato, torna subito al centro', rate: 14, ret: 16, red: .15, exp: 1 },
  { n: 'Morbido', d: 'Graduale e fluido, perdona i colpi di sterzo', rate: 3.6, ret: 5, red: .35, exp: 1 },
  { n: 'Progressivo', d: 'Preciso nei piccoli tocchi, pieno se tieni premuto', rate: 5, ret: 12, red: .2, exp: 1.8 },
  { n: 'Assistito', d: 'Meno sterzo ad alta velocità: stabile nei curvoni', rate: 7, ret: 9, red: .5, exp: 1 },
];
// k: overall pace of the AI; corner: extra cornering speed of the AI (with the grip to hold it)
const DIFF = [{ n: 'Facile', k: .88, corner: 1.02 }, { n: 'Normale', k: .945, corner: 1.035 }, { n: 'Difficile', k: 1.0, corner: 1.055 }];
