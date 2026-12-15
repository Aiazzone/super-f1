'use strict';
// ================= national flags =================
// Simplified pixel versions of the flags of the countries of the calendar, drawn with rectangles
// so they stay crisp from 12 x 8 px (menus, grandstand roofs) up to the big painted flag by the
// start line. FLAG_SMOKE: the three colours used by the aerobatic jets' smoke at that circuit.
const FLAG_SMOKE = {
  it: ['#2fa84f', '#f5f1e6', '#e8202a'], mc: ['#e8202a', '#f5f1e6', '#e8202a'], bh: ['#f5f1e6', '#d0102c', '#f5f1e6'],
  sg: ['#e8202a', '#f5f1e6', '#e8202a'], au: ['#1d3c8f', '#f5f1e6', '#e8202a'], cn: ['#e8202a', '#ffd23f', '#e8202a'],
  jp: ['#f5f1e6', '#e8202a', '#f5f1e6'], sa: ['#1e7a44', '#f5f1e6', '#1e7a44'], us: ['#e8202a', '#f5f1e6', '#2456c9'],
  ca: ['#e8202a', '#f5f1e6', '#e8202a'], es: ['#e8202a', '#ffd23f', '#e8202a'], at: ['#e8202a', '#f5f1e6', '#e8202a'],
  gb: ['#2456c9', '#f5f1e6', '#e8202a'], be: ['#2b2b30', '#ffd23f', '#e8202a'], hu: ['#e8202a', '#f5f1e6', '#2fa84f'],
  nl: ['#e8202a', '#f5f1e6', '#2456c9'], az: ['#2aa3d8', '#e8202a', '#2fa84f'], mx: ['#1e8a4c', '#f5f1e6', '#e8202a'],
  br: ['#1e9a4c', '#ffd23f', '#2456c9'], qa: ['#8a1538', '#f5f1e6', '#8a1538'], ae: ['#1e8a4c', '#f5f1e6', '#e8202a'],
};
function drawFlag(g, code, x, y, w, h) {
  const R = (fx, fy, fw, fh, col) => { g.fillStyle = col; const x0 = Math.round(x + fx * w), y0 = Math.round(y + fy * h); g.fillRect(x0, y0, Math.max(1, Math.round(x + (fx + fw) * w) - x0), Math.max(1, Math.round(y + (fy + fh) * h) - y0)); };
  const H3 = (a, b, c) => { R(0, 0, 1, 1 / 3, a); R(0, 1 / 3, 1, 1 / 3, b); R(0, 2 / 3, 1, 1 / 3 + .01, c); };
  const V3 = (a, b, c) => { R(0, 0, 1 / 3, 1, a); R(1 / 3, 0, 1 / 3, 1, b); R(2 / 3, 0, 1 / 3 + .01, 1, c); };
  const dot = (fx, fy, fr, col) => { g.fillStyle = col; g.beginPath(); g.arc(x + fx * w, y + fy * h, Math.max(.8, fr * h), 0, TAU); g.fill(); };
  const RED = '#e8202a', WHITE = '#f5f1e6', BLUE = '#2456c9', GREEN = '#2fa84f';
  switch (code) {
    case 'it': V3(GREEN, WHITE, RED); break;
    case 'mc': R(0, 0, 1, .5, RED); R(0, .5, 1, .5, WHITE); break;
    case 'at': H3(RED, WHITE, RED); break;
    case 'hu': H3(RED, WHITE, GREEN); break;
    case 'nl': H3('#c8102e', WHITE, '#21468b'); break;
    case 'be': V3('#2b2b30', '#ffd23f', RED); break;
    case 'es': R(0, 0, 1, .25, '#c60b1e'); R(0, .25, 1, .5, '#ffc400'); R(0, .75, 1, .25, '#c60b1e'); R(.2, .38, .1, .24, '#c60b1e'); break;
    case 'mx': V3('#006847', WHITE, '#ce1126'); dot(.5, .5, .12, '#8a5a2a'); break;
    case 'jp': R(0, 0, 1, 1, WHITE); dot(.5, .5, .3, '#bc002d'); break;
    case 'cn': R(0, 0, 1, 1, '#de2910'); dot(.17, .27, .13, '#ffde00'); for (const [a, b] of [[.33, .12], [.4, .22], [.4, .37], [.33, .47]]) dot(a, b, .04, '#ffde00'); break;
    case 'ca': R(0, 0, .25, 1, '#d80621'); R(.25, 0, .5, 1, WHITE); R(.75, 0, .25, 1, '#d80621');
      R(.45, .2, .1, .6, '#d80621'); R(.37, .35, .26, .25, '#d80621'); R(.42, .27, .16, .12, '#d80621'); break;   // maple leaf, simplified
    case 'bh': case 'qa': { const c = code === 'bh' ? '#ce1126' : '#8a1538', k = code === 'bh' ? 5 : 9; R(0, 0, 1, 1, c); R(0, 0, .28, 1, WHITE);
      g.fillStyle = WHITE; for (let i = 0; i < k; i++) { const y0 = y + i * h / k; g.beginPath(); g.moveTo(x + .28 * w, y0); g.lineTo(x + .4 * w, y0 + h / k / 2); g.lineTo(x + .28 * w, y0 + h / k); g.fill(); } break; }
    case 'ae': R(0, 0, 1, 1 / 3, '#00732f'); R(0, 1 / 3, 1, 1 / 3, WHITE); R(0, 2 / 3, 1, 1 / 3 + .01, '#1b1b20'); R(0, 0, .25, 1, RED); break;
    case 'sa': R(0, 0, 1, 1, '#006c35'); R(.22, .3, .56, .14, WHITE); R(.25, .62, .5, .06, WHITE); R(.7, .58, .06, .14, WHITE); break;   // writing and sword, as strokes
    case 'sg': R(0, 0, 1, .5, '#ef3340'); R(0, .5, 1, .5, WHITE); dot(.17, .25, .14, WHITE); dot(.21, .25, .13, '#ef3340');
      for (const [a, b] of [[.3, .14], [.37, .22], [.34, .33], [.26, .33], [.24, .22]]) dot(a, b, .03, WHITE); break;
    case 'az': H3('#0092bc', '#e4002b', '#00af66'); dot(.47, .5, .12, WHITE); dot(.5, .5, .1, '#e4002b'); dot(.6, .5, .05, WHITE); break;
    case 'br': R(0, 0, 1, 1, '#009c3b'); g.fillStyle = '#ffdf00'; g.beginPath(); g.moveTo(x + .5 * w, y + .1 * h); g.lineTo(x + .92 * w, y + .5 * h); g.lineTo(x + .5 * w, y + .9 * h); g.lineTo(x + .08 * w, y + .5 * h); g.fill();
      dot(.5, .5, .22, '#002776'); R(.4, .48, .2, .05, WHITE); break;
    case 'us': for (let i = 0; i < 7; i++) R(0, i * 2 / 13, 1, 1 / 13, '#b22234'); for (let i = 0; i < 6; i++) R(0, (i * 2 + 1) / 13, 1, 1 / 13, WHITE);
      R(0, 0, .4, 7 / 13, '#3c3b6e'); if (w >= 20) for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) R(.05 + i * .09, .07 + j * .15, .03, .05, WHITE); break;
    case 'gb': case 'au': {
      const cw = code === 'gb' ? 1 : .5, ch = code === 'gb' ? 1 : .5, X0 = x, Y0 = y, W = w * cw, Hh = h * ch;
      if (code === 'au') { R(0, 0, 1, 1, '#012169'); dot(.25, .76, .1, WHITE); for (const [a, b] of [[.75, .22], [.62, .45], [.86, .4], [.75, .82], [.8, .6]]) dot(a, b, .045, WHITE); }
      g.fillStyle = '#012169'; g.fillRect(X0, Y0, W, Hh);
      g.save(); g.beginPath(); g.rect(X0, Y0, W, Hh); g.clip();
      g.strokeStyle = WHITE; g.lineWidth = Math.max(1, Hh * .2); g.beginPath(); g.moveTo(X0, Y0); g.lineTo(X0 + W, Y0 + Hh); g.moveTo(X0 + W, Y0); g.lineTo(X0, Y0 + Hh); g.stroke();
      g.strokeStyle = '#c8102e'; g.lineWidth = Math.max(1, Hh * .07); g.stroke();
      g.fillStyle = WHITE; g.fillRect(X0, Y0 + Hh * .35, W, Hh * .3); g.fillRect(X0 + W / 2 - Hh * .15, Y0, Hh * .3, Hh);
      g.fillStyle = '#c8102e'; g.fillRect(X0, Y0 + Hh * .41, W, Math.max(1, Hh * .18)); g.fillRect(X0 + W / 2 - Hh * .09, Y0, Math.max(1, Hh * .18), Hh);
      g.restore(); break;
    }
    default: R(0, 0, 1, 1, '#888');
  }
}
// a flag as a small picture for the HTML menus
const _flagURL = {};
function flagImg(code, w, h) {
  const k = code + w + 'x' + h;
  if (!_flagURL[k]) { const c = makeCanvas(w, h), g = c.getContext('2d'); drawFlag(g, code, 0, 0, w, h); _flagURL[k] = c.toDataURL(); }
  return '<img class="cflag" src="' + _flagURL[k] + '" width="' + w + '" height="' + h + '" alt="">';
}
