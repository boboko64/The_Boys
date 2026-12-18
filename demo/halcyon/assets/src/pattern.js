// Seamless pattern tile, Porcelain and Carbon only.
// Motif: the logo's level horizon bar, repeated as a calm ruled field, with small
// rising bubbles (circles) offset between the rules. Every element that crosses an
// edge is drawn again on the opposite edge, so the tile repeats seamlessly.
const { C } = require('./lib');

const T = 200; // tile size

function tileBody(variant = 'a') {
  let s = '<rect width="' + T + '" height="' + T + '" fill="' + C.porcelain + '"/>';
  const bar = (x, y, w, h) => '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="' + C.carbon + '"/>';
  const ring = (cx, cy, r, sw) => '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="none" stroke="' + C.carbon + '" stroke-width="' + sw + '"/>';
  const dot = (cx, cy, r) => '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="' + C.carbon + '"/>';
  // horizon bars, centred vertically in each half
  const h = 5, w = 64;
  const rows = [50, 150];
  rows.forEach((cy, i) => {
    const x = i === 0 ? 30 : 130; // staggered
    s += bar(x, cy - h / 2, w, h);
  });
  // bubbles: outlined circle + small dot, in the opposite stagger
  const bub = (cx, cy) => ring(cx, cy, 13, 4) + dot(cx, cy, 3.5);
  s += bub(150, 50) + bub(50, 150);
  // wrap copies for elements crossing edges (none currently cross; kept for safety)
  return s;
}

function patternSVG(variant = 'a') {
  return '<svg xmlns="http://www.w3.org/2000/svg" width="' + T + '" height="' + T + '" viewBox="0 0 ' + T + ' ' + T + '">' + tileBody(variant) + '</svg>\n';
}
// Larger sheet of the tile repeated, as a standalone SVG with a <pattern> fill.
function tiledSVG(px, variant = 'a') {
  return '<svg xmlns="http://www.w3.org/2000/svg" width="' + px + '" height="' + px + '" viewBox="0 0 ' + px + ' ' + px + '"><defs><pattern id="halcyon" patternUnits="userSpaceOnUse" width="' + T + '" height="' + T + '">' + tileBody(variant) + '</pattern></defs><rect width="' + px + '" height="' + px + '" fill="url(#halcyon)"/></svg>\n';
}
module.exports = { patternSVG, tiledSVG, tileBody, T };
