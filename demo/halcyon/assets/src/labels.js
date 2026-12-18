// Flat can labels for the ls.graphics smart object "Change This": 1759 x 2127 px.
// Front of the can shows roughly the left and centre of the artboard; the right side
// wraps away and is partly hidden by fingers, and a hand covers the lower area.
// So all content sits in x 120..1120, y 150..1660.
const { C, text, r2 } = require('./lib');
const L = require('./logo');
const M = require('./motifs');

const W = 1759, H = 2127;
const SAFE = { x0: 120, x1: 1120, y1: 1660 };

const DISPLAY = 'IBMPlexSansCondensed-SemiBold';
const SANS = 'DMSans-Medium';
const SANS_R = 'DMSans-Regular';

const FLAVOURS = [
  { id: 'clear-skies', no: '01', lines: ['CLEAR', 'SKIES'], desc: 'Sparkling citrus', note: 'The optimistic default.',
    bg: C.porcelain, ink: C.carbon, motif: M.citrus, layout: 'top' },
  { id: 'low-static', no: '02', lines: ['LOW', 'STATIC'], desc: 'Sparkling cucumber and mint', note: 'The quiet one.',
    bg: C.carbon, ink: C.porcelain, motif: M.lowStatic, layout: 'middle' },
  { id: 'pleasant-forecast', no: '03', lines: ['PLEASANT', 'FORECAST'], desc: 'Sparkling stone fruit', note: 'Announced as good news.', nameSize: 222,
    bg: C.yellow, ink: C.carbon, motif: M.stoneFruit, layout: 'bottom' },
];

function rule(x0, x1, y, col, sw = 4) {
  return '<rect x="' + x0 + '" y="' + r2(y - sw / 2) + '" width="' + (x1 - x0) + '" height="' + sw + '" fill="' + col + '"/>';
}
function place(art, x, y, s) { return '<g transform="translate(' + r2(x) + ' ' + r2(y) + ') scale(' + s + ')">' + art + '</g>'; }

function label(f) {
  const bg = f.bg, ink = f.ink;
  let s = '<rect width="' + W + '" height="' + H + '" fill="' + bg + '"/>';
  const X = SAFE.x0, XR = SAFE.x1;

  // header: small colour logo lockup + flavour number
  const lk = L.lockup({ mode: f.bg === C.yellow ? 'colour-on-yellow' : 'colour', ink });
  const lh = lk.bounds.y1 - lk.bounds.y0; // ~115
  const targetH = 92;
  const ls = targetH / lh;
  s += '<g transform="translate(' + X + ' ' + r2(196) + ') scale(' + ls.toFixed(4) + ') translate(' + (-lk.bounds.x0) + ' ' + (-(lk.bounds.y0 + lk.bounds.y1) / 2) + ')">' + lk.body + '</g>';
  s += text(f.no + ' / 03', { f: SANS, size: 40, x: XR, y: 210, anchor: 'end', tracking: 0.12, fill: ink }).svg;
  s += rule(X, XR, 280, ink, 4);

  // flavour name, two stacked lines
  const nameSize = f.nameSize || 300;
  const nameLines = f.lines;
  const motifArt = f.motif(ink);
  const motifScale = 1.9; // 380 px

  if (f.layout === 'top') {
    // motif sits above the name, right-aligned inside the safe area
    s += place(motifArt, XR - 200 * 1.6, 330, 1.6);
    const y1 = 960;
    s += text(nameLines[0], { f: DISPLAY, size: nameSize, x: X - 8, y: y1, fill: ink, tracking: 0.005 }).svg;
    s += text(nameLines[1], { f: DISPLAY, size: nameSize, x: X - 8, y: y1 + 270, fill: ink, tracking: 0.005 }).svg;
    s += descBlock(f, X, y1 + 270 + 120, ink);
  } else if (f.layout === 'middle') {
    const y1 = 700;
    s += text(nameLines[0], { f: DISPLAY, size: nameSize, x: X - 8, y: y1, fill: ink, tracking: 0.005 }).svg;
    s += text(nameLines[1], { f: DISPLAY, size: nameSize, x: X - 8, y: y1 + 270, fill: ink, tracking: 0.005 }).svg;
    s += descBlock(f, X, 1110, ink);
    s += place(motifArt, XR - 200 * 1.7, 318, 1.7);
  } else {
    const y1 = 640;
    s += text(nameLines[0], { f: DISPLAY, size: nameSize, x: X - 8, y: y1, fill: ink, tracking: 0.005 }).svg;
    s += text(nameLines[1], { f: DISPLAY, size: nameSize, x: X - 8, y: y1 + 270, fill: ink, tracking: 0.005 }).svg;
    s += descBlock(f, X, 1030, ink);
    s += place(motifArt, X - 10, 1122, motifScale);
  }

  // footer: rule, tagline, volume. Kept above the lower hand.
  s += rule(X, XR, 1510, ink, 4);
  s += text('Sparkling calm, issued daily.', { f: SANS_R, size: 44, x: X, y: 1590, fill: ink }).svg;
  s += text('330 ml', { f: SANS, size: 44, x: XR, y: 1590, anchor: 'end', fill: ink }).svg;
  return '<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '">' + s + '</svg>\n';
}

function descBlock(f, x, y, ink) {
  let s = text(f.desc, { f: SANS, size: 58, x, y, fill: ink }).svg;
  s += text(f.note, { f: SANS_R, size: 46, x, y: y + 70, fill: ink }).svg;
  return s;
}

module.exports = { label, FLAVOURS, W, H };
