// Contact sheet for review: logo variants, marks, favicons, three labels, pattern, OG.
const path = require('path');
const { C, text, render, fs } = require('./lib');
const OUT = path.resolve(__dirname, '..');
const img = (f, x, y, w, h) => '<image href="' + path.join(OUT, f) + '" x="' + x + '" y="' + y + '" width="' + w + '"' + (h ? ' height="' + h + '"' : '') + '/>';
const label = (s, x, y, fill = C.carbon) => text(s, { f: 'DMSans-Medium', size: 22, x, y, fill }).svg;

const W = 2400, H = 2120;
let s = '<rect width="' + W + '" height="' + H + '" fill="' + C.porcelain + '"/>';
s += text('HALCYON ASSETS', { f: 'IBMPlexSansCondensed-SemiBold', size: 64, x: 60, y: 100, tracking: 0.03 }).svg;

// logos
s += label('logo.svg (Carbon, knockout horizon)', 60, 160);
s += '<rect x="60" y="175" width="700" height="190" fill="none" stroke="' + C.carbon + '" stroke-width="1"/>';
s += img('logo.png', 90, 204, 640);
s += label('logo-reversed.svg on Carbon', 820, 160);
s += '<rect x="820" y="175" width="700" height="190" fill="' + C.carbon + '"/>';
s += img('logo-reversed.png', 850, 204, 640);
s += label('logo-colour.svg (extra)', 1580, 160);
s += '<rect x="1580" y="175" width="760" height="190" fill="none" stroke="' + C.carbon + '" stroke-width="1"/>';
s += img('logo-colour.png', 1640, 204, 640);

// marks + favicons
const my = 420;
s += label('Marks', 60, my - 30);
s += label('mark.svg', 60, my);
s += img('mark.png', 60, my + 15, 180, 180);
s += label('reversed', 280, my);
s += '<rect x="270" y="' + (my + 10) + '" width="200" height="190" fill="' + C.carbon + '"/>';
s += img('mark-reversed.png', 280, my + 15, 180, 180);
s += label('colour', 520, my);
s += img('mark-colour.png', 520, my + 15, 180, 180);
s += label('mono', 740, my);
s += img('mark-mono.png', 740, my + 15, 180, 180);
s += label('favicon 16 / 32, apple-touch 180', 980, my);
s += img('favicon-16.png', 980, my + 100, 16, 16);
s += img('favicon-16.png', 1020, my + 52, 96, 96);
s += img('favicon-32.png', 1140, my + 84, 32, 32);
s += img('favicon-32.png', 1190, my + 52, 96, 96);
s += img('apple-touch-icon.png', 1310, my + 15, 180, 180);
s += label('logo-colour-reversed.svg (extra)', 1580, my);
s += '<rect x="1580" y="' + (my + 10) + '" width="760" height="190" fill="' + C.carbon + '"/>';
s += img('logo-colour-reversed.png', 1640, my + 39, 640);

// labels
const ly = 700;
[['label-clear-skies.png', 'label-clear-skies, 1759 x 2127'], ['label-low-static.png', 'label-low-static, 1759 x 2127'], ['label-pleasant-forecast.png', 'label-pleasant-forecast, 1759 x 2127']].forEach(([f, t], i) => {
  const x = 60 + i * 470;
  s += label(t, x, ly);
  s += img(f, x, ly + 15, 440, Math.round(440 * 2127 / 1759));
});
// pattern + og on right
const px = 1480;
s += label('pattern.png, 1600 x 1600 (tile 200 x 200)', px, ly);
s += img('pattern.png', px, ly + 15, 860, 860);
s += '<rect x="' + px + '" y="' + (ly + 15) + '" width="860" height="860" fill="none" stroke="' + C.carbon + '" stroke-width="1"/>';
s += label('og.png, 1200 x 630', px, ly + 930);
s += img('og.png', px, ly + 945, 860, Math.round(860 * 630 / 1200));
s += '<rect x="' + px + '" y="' + (ly + 945) + '" width="860" height="' + Math.round(860 * 630 / 1200) + '" fill="none" stroke="' + C.carbon + '" stroke-width="1"/>';

const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '">' + s + '</svg>';
render(svg, path.join(OUT, 'contact-sheet.png'));
console.log('contact sheet written');
