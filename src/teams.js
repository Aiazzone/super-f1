'use strict';
// ================= teams & cars =================
// Car performance. Every value is a multiplier used directly by physics(), so the bars in
// the Scuderia screen are the truth. Spread is kept small (about +-1.5%) on purpose:
// the driver makes the difference, not the car.
//   power: acceleration, top: top speed, grip: cornering grip, brake: braking force,
//   agil: steering response (how fast the car rotates), ai: pace of the AI driver.
const TEAMS = [
  { id: 'vela', name: 'Scuderia Vela', a: 0xd8262a, b: 0xf2efe6, c: 0xf6c42d, power: 1.012, top: 1.008, grip: 1.0, brake: 1.0, agil: .998, ai: .985, drv: 'M. Rinaldi', blurb: 'Motore potente, pilota esperto. La squadra da battere.' },
  { id: 'nord', name: 'Nordwind', a: 0xb9c0c8, b: 0x14b3a6, c: 0x1b1b20, power: 1.0, top: .996, grip: 1.015, brake: 1.004, agil: 1.0, ai: .98, drv: 'K. Brandt', blurb: 'Aerodinamica raffinata: vola nelle curve veloci.' },
  { id: 'arancia', name: 'Arancia GP', a: 0xf28a1f, b: 0x2456c9, c: 0xf2efe6, power: 1.002, top: 1.002, grip: 1.006, brake: 1.004, agil: 1.006, ai: .975, drv: 'O. Hughes', blurb: 'Equilibrata e prevedibile. Ottima per imparare.' },
  { id: 'tempesta', name: 'Tempesta Racing', a: 0x1d2f6f, b: 0xf2c230, c: 0xd8262a, power: 1.006, top: 1.014, grip: .994, brake: .986, agil: .996, ai: .97, drv: 'S. Laurent', blurb: 'Velocissima sul dritto, nervosa in frenata.' },
  { id: 'foresta', name: 'Foresta F1', a: 0x1e6b45, b: 0xa7e04a, c: 0xf2efe6, power: .988, top: .996, grip: 1.006, brake: 1.004, agil: 1.016, ai: .962, drv: 'D. Okoro', blurb: 'Telaio agile, ma il motore fatica in uscita.' },
  { id: 'onyx', name: 'Onyx Motorsport', a: 0x1b1b20, b: 0xd9a93a, c: 0xd9a93a, power: 1.0, top: 1.0, grip: .994, brake: 1.016, agil: .992, ai: .955, drv: 'E. Vidal', blurb: 'Elegante e testarda. Premia chi frena tardi.' },
  { id: 'volt', name: 'Volt Engineering', a: 0xeeeeea, b: 0x7a3fd0, c: 0x7a3fd0, power: 1.014, top: .988, grip: .998, brake: 1.0, agil: 1.004, ai: .948, drv: 'T. Sato', blurb: 'Giovane squadra elettrica. Tanta coppia, poca punta.' },
  { id: 'lampo', name: 'Lampo Team', a: 0xf07aa8, b: 0x2a6fd0, c: 0xf2efe6, power: .99, top: .99, grip: .992, brake: .996, agil: 1.0, ai: .942, drv: 'A. Novak', blurb: 'La più lenta del gruppo. Vincere qui vale doppio.' },
  { id: 'vulcano', name: 'Vulcano Corse', a: 0x7a1424, b: 0xf28a1f, c: 0x1b1b20, power: 1.008, top: 1.004, grip: .996, brake: 1.002, agil: .994, ai: .968, drv: 'A. Moretti', blurb: 'Motore rabbioso e trazione brusca: esce forte dalle curve lente.' },
  { id: 'aurora', name: 'Aurora F1 Team', a: 0x5fc4f0, b: 0xf2efe6, c: 0x1d3f8a, power: .996, top: 1.0, grip: 1.01, brake: .998, agil: 1.004, ai: .958, drv: 'E. Lindgren', blurb: 'Leggera e precisa: brilla nelle curve veloci.' },
  { id: 'sole', name: 'Sole Motorsport', a: 0xf6c42d, b: 0x1b1b20, c: 0xd8262a, power: 1.0, top: 1.006, grip: .996, brake: 1.008, agil: .996, ai: .95, drv: 'R. Costa', blurb: 'Squadra di garagisti testardi. Frena tardi e non molla mai.' },
];
// 2026-style car: shorter wheelbase and narrower than the old cars, flat floor, simple
// front wing and rear wing with an active (movable) flap, halo, "coke-bottle" sidepods.
// 38 x 15 voxels ~ 5.5 x 1.9 m at our scale (car front = +x).
function buildF1Vox(t) {
  const L = 38, W = 15, cy = 7, v = new Vox(L, W, 9);
  const A = t.a, B = t.b, C = t.c, DK = 0x1a1a1f, CF = 0x3a3a43, TY = 0x16161a, RIM = 0xa4a4ae;
  v.box(6, 3, 0, 31, 12, 1, CF); v.box(20, 2, 0, 25, 13, 1, CF); // flat floor
  v.box(1, 3, 0, 6, 12, 1, DK);                          // diffuser
  for (let x = 9; x <= 21; x++) { const hw = Math.round(1.6 + (x - 9) / 12 * 3.6); v.box(x, cy - hw, 1, x + 1, cy + hw + 1, 3, A); } // sidepods, wide in front, tapering
  v.box(21, cy - 5, 1, 22, cy - 2, 3, DK); v.box(21, cy + 3, 1, 22, cy + 6, 3, DK);               // sidepod inlets
  for (let x = 13; x <= 29; x++) { const hw = x < 27 ? 2 : 1, zt = x < 23 ? 4 : x < 27 ? 3 : 2; v.box(x, cy - hw, 1, x + 1, cy + hw + 1, zt, A); } // survival cell
  v.box(30, cy - 1, 1, 34, cy + 2, 2, A);                // nose
  for (let x = 5; x <= 16; x++) { const zt = x < 8 ? 3 : x < 12 ? 4 : 5; v.box(x, cy - 1, 1, x + 1, cy + 2, zt, A); } // engine cover
  v.box(14, cy - 1, 5, 17, cy + 2, 6, A); v.set(16, cy, 5, DK, 3); // airbox
  v.box(6, cy, 4, 13, cy + 1, 5, B); v.box(9, cy, 5, 14, cy + 1, 6, B); // shark fin
  v.cut(18, cy - 1, 3, 22, cy + 2, 4);                   // cockpit
  v.box(18, cy - 1, 3, 20, cy + 2, 5, C); v.set(19, cy, 4, 0x22324a, 3); // helmet + visor
  v.box(17, cy - 2, 4, 22, cy - 1, 5, DK); v.box(17, cy + 2, 4, 22, cy + 3, 5, DK); v.box(22, cy, 3, 23, cy + 1, 5, DK); v.box(21, cy - 1, 4, 22, cy + 2, 5, DK); // halo
  v.set(21, cy - 4, 3, DK); v.set(21, cy + 4, 3, DK);   // mirrors
  v.box(33, 1, 0, 37, 14, 1, B); v.box(34, 1, 1, 36, 14, 2, A);           // front wing + active flap
  for (const y of [0, W - 1]) v.box(32, y, 0, 38, y + 1, 2, DK);         // front endplates
  v.box(0, 1, 5, 3, 14, 6, B); v.box(1, 1, 6, 3, 14, 7, A);              // rear wing + active flap
  for (const y of [0, W - 1]) v.box(0, y, 2, 4, y + 1, 8, DK);           // rear endplates
  v.box(2, cy, 1, 3, cy + 1, 5, DK);                                      // wing pylon
  for (const [x0, x1] of [[4, 6], [26, 28]]) { v.box(x0, 2, 2, x1, cy - 1, 3, DK); v.box(x0, cy + 2, 2, x1, 13, 3, DK); } // suspension
  for (const x0 of [3, 25]) for (const y0 of [0, W - 3]) {                // 18" wheels
    v.box(x0, y0, 0, x0 + 5, y0 + 3, 4, TY);
    const yo = y0 === 0 ? 0 : W - 1; v.set(x0 + 2, yo, 2, RIM, 3);
  }
  v.paint((x, y, z, c, top) => {                                          // livery
    if (c !== A || !top) return null;
    if (y === cy && x >= 20 && x <= 33) return B;
    if ((x === 14 || x === 15) && Math.abs(y - cy) >= 3) return C;
    if (x >= 10 && x <= 13 && Math.abs(y - cy) === 3) return B;
    return null;
  });
  v.set(1, cy, 3, 0xff2a2a, 2); v.set(0, cy, 4, 0xff2a2a, 2);            // rain light
  return v;
}
const _carCache = {};
function carModel(team) { if (!_carCache[team.id]) _carCache[team.id] = buildF1Vox(team).toModel(); return _carCache[team.id]; }
