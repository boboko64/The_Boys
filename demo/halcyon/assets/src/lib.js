// Halcyon asset helpers: palette, outlined text, mark geometry.
const fs = require('fs');
const path = require('path');
const fontkit = require('fontkit');
const { Resvg } = require('@resvg/resvg-js');

const C = { porcelain: '#F3F0E8', carbon: '#1A1A18', yellow: '#F0C21A' };
const FDIR = path.join(__dirname, 'fonts');
const fonts = {};
function font(name) {
  if (!fonts[name]) fonts[name] = fontkit.openSync(path.join(FDIR, name + '.ttf'));
  return fonts[name];
}
const r2 = n => Math.round(n * 100) / 100;

// Outline text to paths. y = baseline. anchor: start|middle|end. tracking in em.
function text(str, o = {}) {
  const { f = 'DMSans-Regular', size = 16, x = 0, y = 0, fill = C.carbon, anchor = 'start', tracking = 0 } = o;
  const ft = font(f);
  const run = ft.layout(str);
  const s = size / ft.unitsPerEm;
  const track = tracking * ft.unitsPerEm;
  let adv = 0;
  run.positions.forEach((p, i) => { adv += p.xAdvance + (i < run.positions.length - 1 ? track : 0); });
  const width = adv * s;
  let cx = anchor === 'middle' ? -width / 2 : anchor === 'end' ? -width : 0;
  const parts = [];
  run.glyphs.forEach((g, i) => {
    const p = run.positions[i];
    const d = g.path.toSVG();
    if (d) parts.push('<path transform="translate(' + r2(cx + p.xOffset * s) + ' ' + r2(-p.yOffset * s) + ') scale(' + s.toFixed(6) + ' ' + (-s).toFixed(6) + ')" d="' + d + '"/>');
    cx += (p.xAdvance + track) * s;
  });
  // ink bounds
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  let gx = anchor === 'middle' ? -width / 2 : anchor === 'end' ? -width : 0;
  run.glyphs.forEach((g, i) => {
    const p = run.positions[i];
    const b = g.bbox;
    if (b && b.maxX > b.minX) {
      minX = Math.min(minX, gx + (b.minX + p.xOffset) * s); maxX = Math.max(maxX, gx + (b.maxX + p.xOffset) * s);
      minY = Math.min(minY, -(b.maxY + p.yOffset) * s); maxY = Math.max(maxY, -(b.minY + p.yOffset) * s);
    }
    gx += (p.xAdvance + track) * s;
  });
  const ink = { x0: x + minX, x1: x + maxX, y0: y + minY, y1: y + maxY };
  return { svg: '<g fill="' + fill + '" transform="translate(' + r2(x) + ' ' + r2(y) + ')">' + parts.join('') + '</g>', width, ink };
}
function measure(str, o = {}) { return text(str, o).width; }

function svgDoc(w, h, body, vb) {
  const v = vb || ('0 0 ' + w + ' ' + h);
  return '<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '" viewBox="' + v + '">' + body + '</svg>\n';
}
function render(svg, out, width) {
  const r = new Resvg(svg, { fitTo: width ? { mode: 'width', value: width } : { mode: 'original' }, font: { loadSystemFonts: false } });
  fs.writeFileSync(out, r.render().asPng());
}
module.exports = { C, text, measure, svgDoc, render, r2, fs, path };
