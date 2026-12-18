// Builds every Halcyon asset. Sizes and filenames are parameters at the top.
const path = require('path');
const { C, text, render, r2, fs } = require('./lib');
const L = require('./logo');
const B = require('./labels');
const P = require('./pattern');

const OUT = path.resolve(__dirname, process.env.HALCYON_OUT || '..');
const CFG = {
  logoPngWidth: 640,          // 2x, about 640 px wide
  logoPad: 6,                 // padding in lockup units (cap height ~70)
  markSize: 64,               // mark.svg square size
  favicon: { svg: 64, pngs: [32, 16], apple: 180 },
  label: { w: 1759, h: 2127 },
  patternPng: 1600,
  patternPreview: 1600,
  og: { w: 1200, h: 630 },
  names: {
    logo: 'logo', logoReversed: 'logo-reversed',
    mark: 'mark', markReversed: 'mark-reversed',
    favicon: 'favicon', apple: 'apple-touch-icon',
    pattern: 'pattern', og: 'og',
  },
};
fs.mkdirSync(OUT, { recursive: true });
const out = f => path.join(OUT, f);
const manifest = [];
function write(name, svg) { fs.writeFileSync(out(name), svg); }

// ---------- Logo ----------
function buildLogos() {
  const variants = [
    [CFG.names.logo, { mode: 'knockout', ink: C.carbon }],
    [CFG.names.logoReversed, { mode: 'knockout', ink: C.porcelain }],
  ];
  for (const [name, o] of variants) {
    const l = L.lockup(o);
    const svg = L.crop(l.bounds, CFG.logoPad, l.body);
    write(name + '.svg', svg);
    render(svg, out(name + '.png'), CFG.logoPngWidth);
  }
  // extras: colour lockups and wordmark only
  for (const [name, o] of [['logo-colour', { mode: 'colour', ink: C.carbon }], ['logo-colour-reversed', { mode: 'colour', ink: C.porcelain }],
    ['logo-colour-on-yellow', { mode: 'colour-on-yellow', ink: C.carbon }]]) {
    const l = L.lockup(o);
    const svg = L.crop(l.bounds, CFG.logoPad, l.body);
    write(name + '.svg', svg);
    render(svg, out(name + '.png'), CFG.logoPngWidth);
  }
  for (const [name, ink] of [['logo-wordmark', C.carbon], ['logo-wordmark-reversed', C.porcelain]]) {
    const w = L.wordmark({ ink });
    const svg = L.crop(w.bounds, CFG.logoPad, w.body);
    write(name + '.svg', svg);
  }
  // marks: square, transparent
  const mb = L.MARK_BOUNDS;
  const side = (mb.x1 - mb.x0) + 12;
  const cx = (mb.x0 + mb.x1) / 2, cy = (mb.y0 + mb.y1) / 2;
  const vb = r2(cx - side / 2) + ' ' + r2(cy - side / 2) + ' ' + side + ' ' + side;
  for (const [name, mode, ink] of [[CFG.names.mark, 'knockout', C.carbon], [CFG.names.markReversed, 'knockout', C.porcelain],
    ['mark-colour', 'colour', C.carbon], ['mark-mono', 'mono', C.carbon], ['mark-mono-reversed', 'mono', C.porcelain]]) {
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + CFG.markSize + '" height="' + CFG.markSize + '" viewBox="' + vb + '">' + L.markArt(mode, ink) + '</svg>\n';
    write(name + '.svg', svg);
    render(svg, out(name + '.png'), 512);
  }
  return vb;
}

// ---------- Favicon ----------
// Colour mark on a Porcelain rounded square, heavier horizon so it holds at 16 px.
function favArt() {
  return '<rect width="64" height="64" rx="12" fill="' + C.porcelain + '"/>' +
    '<circle cx="32" cy="32" r="21" fill="' + C.yellow + '"/>' +
    '<rect x="3" y="28.5" width="58" height="7" fill="' + C.carbon + '"/>';
}
function buildFavicon() {
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64">' + favArt() + '</svg>\n';
  write(CFG.names.favicon + '.svg', svg);
  for (const s of CFG.favicon.pngs) render(svg, out(CFG.names.favicon + '-' + s + '.png'), s);
  // apple touch icon: full-bleed square, no rounded corners (iOS masks it)
  const a = CFG.favicon.apple;
  const apple = '<svg xmlns="http://www.w3.org/2000/svg" width="' + a + '" height="' + a + '" viewBox="0 0 64 64"><rect width="64" height="64" fill="' + C.porcelain + '"/>' +
    '<circle cx="32" cy="32" r="22" fill="' + C.yellow + '"/>' +
    '<rect x="2" y="28.5" width="60" height="7" fill="' + C.carbon + '"/></svg>\n';
  write(CFG.names.apple + '.svg', apple);
  render(apple, out(CFG.names.apple + '.png'), a);
}

// ---------- Labels ----------
function buildLabels() {
  for (const f of B.FLAVOURS) {
    const svg = B.label(f);
    write('label-' + f.id + '.svg', svg);
    render(svg, out('label-' + f.id + '.png'), CFG.label.w);
  }
}

// ---------- Pattern ----------
function buildPattern() {
  write(CFG.names.pattern + '.svg', P.patternSVG());
  render(P.tiledSVG(CFG.patternPng), out(CFG.names.pattern + '.png'), CFG.patternPng);
  const tile2x = P.patternSVG().replace('width="' + P.T + '" height="' + P.T + '"', 'width="' + 2 * P.T + '" height="' + 2 * P.T + '"');
  write('pattern-tile-2x.svg', tile2x);
  render(tile2x, out('pattern-tile-2x.png'), 2 * P.T);
}

// ---------- OG ----------
function ogSVG() {
  const { w, h } = CFG.og;
  let s = '<rect width="' + w + '" height="' + h + '" fill="' + C.porcelain + '"/>';
  const l = L.lockup({ mode: 'colour', ink: C.carbon });
  const lh = l.bounds.y1 - l.bounds.y0;
  const target = 118;
  const sc = target / lh;
  const x = 96;
  s += '<g transform="translate(' + x + ' 236) scale(' + sc.toFixed(4) + ') translate(' + (-l.bounds.x0) + ' ' + (-(l.bounds.y0 + l.bounds.y1) / 2) + ')">' + l.body + '</g>';
  s += '<rect x="' + x + '" y="330" width="120" height="5" fill="' + C.carbon + '"/>';
  s += text('Halcyon. Sparkling calm, issued daily.', { f: 'IBMPlexSansCondensed-Medium', size: 64, x: x - 2, y: 436, fill: C.carbon }).svg;
  s += text('Three flavours. All of them fine.', { f: 'DMSans-Regular', size: 32, x, y: 510, fill: C.carbon }).svg;
  return '<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '">' + s + '</svg>\n';
}
function buildOG() {
  const svg = ogSVG();
  write(CFG.names.og + '.svg', svg);
  render(svg, out(CFG.names.og + '.png'), CFG.og.w);
}

if (require.main === module) {
  buildLogos(); buildFavicon(); buildLabels(); buildPattern(); buildOG();
  console.log('built into', OUT);
}
module.exports = { CFG, OUT };
