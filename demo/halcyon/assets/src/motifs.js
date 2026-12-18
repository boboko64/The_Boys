// Flavour motifs, one line-drawn system: stroke only, round caps, drawn in a 200x200 box.
const SW = 5;
function citrus(col) {
  let s = '<circle cx="100" cy="104" r="74"/>';
  s += '<circle cx="100" cy="104" r="58"/>';
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 + Math.PI / 8;
    const x1 = 100 + Math.cos(a) * 12, y1 = 104 + Math.sin(a) * 12;
    const x2 = 100 + Math.cos(a) * 50, y2 = 104 + Math.sin(a) * 50;
    s += '<line x1="' + x1.toFixed(2) + '" y1="' + y1.toFixed(2) + '" x2="' + x2.toFixed(2) + '" y2="' + y2.toFixed(2) + '"/>';
  }
  s += '<circle cx="100" cy="104" r="5"/>';
  // small leaf
  s += '<path d="M100 30 C104 8 124 2 142 6 C138 26 120 34 100 30Z"/>';
  return g(s, col);
}
function lowStatic(col) {
  // cucumber slices: two overlapping rounds with seed marks, mint leaf behind
  let s = '<path d="M118 62 C118 22 150 6 184 10 C182 46 154 66 118 62Z"/>';
  s += '<path d="M124 58 C140 44 156 30 176 16"/>';
  s += '<circle cx="84" cy="118" r="66"/>';
  s += '<circle cx="84" cy="118" r="50"/>';
  [[84,118],[66,104],[102,104],[66,132],[102,132],[84,96],[84,140]].forEach(p => { s += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="2.5"/>'; });
  s += '<circle cx="142" cy="136" r="46"/>';
  s += '<circle cx="142" cy="136" r="33"/>';
  return g(s, col);
}
function stoneFruit(col) {
  // peach: round fruit with a cleft, leaf and stem
  let s = '<path d="M100 52 C80 34 50 44 38 72 C22 108 40 164 78 180 C90 185 110 185 122 180 C160 164 178 108 162 72 C150 44 120 34 100 52Z"/>';
  s += '<path d="M100 52 C92 84 94 120 104 150"/>';
  s += '<path d="M104 44 C106 30 110 22 116 14"/>';
  s += '<path d="M112 30 C126 8 156 6 174 16 C164 38 138 44 112 30Z"/>';
  return g(s, col);
}
function g(s, col) {
  return '<g fill="none" stroke="' + col + '" stroke-width="' + SW + '" stroke-linecap="round" stroke-linejoin="round">' + s + '</g>';
}
module.exports = { citrus, lowStatic, stoneFruit };
