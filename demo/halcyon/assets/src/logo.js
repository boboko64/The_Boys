// Halcyon logo system.
// Mark: a Signal yellow sun resting on a perfectly level Carbon horizon bar that
// runs past the sun on both sides. Halcyon days: calm, clear, approved.
const { C, text, r2 } = require('./lib');

const FONT = 'IBMPlexSansCondensed-SemiBold';
const TRACK = 0.035;

// Mark geometry in a 100 x 100 box. Disc r 36 centred, bar 9 thick, full width.
const M = { cx: 50, cy: 50, r: 36, barY: 45.5, barH: 9, x0: 0, x1: 100 };
function discPath() {
  const { cx, cy, r } = M;
  return 'M' + (cx - r) + ' ' + cy + 'a' + r + ' ' + r + ' 0 1 0 ' + 2 * r + ' 0a' + r + ' ' + r + ' 0 1 0 ' + (-2 * r) + ' 0Z';
}
function barPath() { return 'M' + M.x0 + ' ' + M.barY + 'H' + M.x1 + 'V' + (M.barY + M.barH) + 'H' + M.x0 + 'Z'; }

// mode: colour | mono (solid ink) | knockout (ink with transparent horizon slot)
function markArt(mode = 'colour', ink = C.carbon) {
  if (mode === 'colour') return '<circle cx="50" cy="50" r="36" fill="' + C.yellow + '"/><path d="' + barPath() + '" fill="' + ink + '"/>';
  if (mode === 'colour-on-yellow') return '<circle cx="50" cy="50" r="36" fill="' + C.porcelain + '"/><path d="' + barPath() + '" fill="' + C.carbon + '"/>';
  if (mode === 'mono') return '<circle cx="50" cy="50" r="33.5" fill="none" stroke="' + ink + '" stroke-width="5"/><path d="' + barPath() + '" fill="' + ink + '"/>';
  return '<path fill-rule="evenodd" d="' + discPath() + barPath() + '" fill="' + ink + '"/>';
}
// Actual ink bounds of the mark within the 100 box.
const MARK_BOUNDS = { x0: 0, y0: 14, x1: 100, y1: 86 };

function mark(x, y, s, mode, ink) {
  return '<g transform="translate(' + r2(x) + ' ' + r2(y) + ') scale(' + (s / 100).toFixed(5) + ')">' + markArt(mode, ink) + '</g>';
}

// Horizontal lockup. Returns { body, bounds } in user units; mark height = cap height * 1.55.
function lockup(o = {}) {
  const { mode = 'colour', ink = C.carbon, barInk } = o;
  const size = 100;
  const t = text('HALCYON', { f: FONT, size, tracking: TRACK, fill: ink });
  const cap = t.ink.y0; // negative
  const capH = -cap;
  const markH = capH * 1.62; // ink height of mark (72/100 of box)
  const s = markH / 0.72;
  // place mark so its ink is vertically centred on the cap height
  const my = cap / 2 - (M.cy * s / 100);
  const mx = -(M.x0 * s / 100);
  let body = mark(mx, my, s, mode, ink);
  const gap = capH * 0.42;
  const tx = s + gap - t.ink.x0;
  body += text('HALCYON', { f: FONT, size, tracking: TRACK, fill: ink, x: tx }).svg;
  const bounds = { x0: 0, y0: cap / 2 - markH / 2, x1: tx + t.ink.x1, y1: cap / 2 + markH / 2 };
  return { body, bounds, capH };
}

function wordmark(o = {}) {
  const { ink = C.carbon } = o;
  const t = text('HALCYON', { f: FONT, size: 100, tracking: TRACK, fill: ink });
  return { body: t.svg, bounds: t.ink };
}

function crop(bounds, pad, body, outW) {
  const x = bounds.x0 - pad, y = bounds.y0 - pad;
  const w = bounds.x1 - bounds.x0 + 2 * pad, h = bounds.y1 - bounds.y0 + 2 * pad;
  const W = outW || r2(w), H = outW ? r2(outW * h / w) : r2(h);
  return '<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + H + '" viewBox="' + r2(x) + ' ' + r2(y) + ' ' + r2(w) + ' ' + r2(h) + '">' + body + '</svg>\n';
}

module.exports = { markArt, mark, lockup, wordmark, crop, MARK_BOUNDS, M, FONT, TRACK };
