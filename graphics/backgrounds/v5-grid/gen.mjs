// v5-grid: a visible International Style grid. node graphics/backgrounds/v5-grid/gen.mjs
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const W = 5414, H = 844;
const U = 132.5;                 // module; one stop step (1325) = 10 modules
const BASE = 694, BH = 72;       // progress band: y 694-766, clear of notices and controls
const X = (c) => +(c * U).toFixed(1);
const Y = (r) => +(BASE - r * U).toFixed(1);   // row lines counted up from the band
const f = (n) => +n.toFixed(1);

const THEMES = {
  light: {
    ground: ['#dde3d6', '#c6d3c4'], line: '#13693f', lineOp: 0.17,
    tint: '#13693f', tintOp: 0.07, paper: '#e9e5d8',
    green: ['#22945a', '#0c4a2d'], amber: ['#ffd83d', '#f2a900'], orange: ['#fa8a2e', '#c94e00'],
    track: '#aec1ae', fill: ['#22945a', '#0c4a2d'],
  },
  dark: {
    ground: ['#2a4636', '#1c3226'], line: '#a9dcc1', lineOp: 0.11,
    tint: '#a9dcc1', tintOp: 0.045, paper: '#35523f',
    green: ['#79bd96', '#3f8461'], amber: ['#e8c956', '#cf9a2a'], orange: ['#dd8a48', '#a95420'],
    track: '#122219', fill: ['#5a9b77', '#346c4f'],
  },
};

// Quarter disc filling the cell; `at` names the corner holding the right angle.
function quarter(x, y, s, at, attrs) {
  const d = {
    bl: `M${x} ${y}A${s} ${s} 0 0 1 ${f(x + s)} ${f(y + s)}H${x}Z`,
    br: `M${f(x + s)} ${y}V${f(y + s)}H${x}A${s} ${s} 0 0 1 ${f(x + s)} ${y}Z`,
    tl: `M${x} ${y}H${f(x + s)}A${s} ${s} 0 0 1 ${x} ${f(y + s)}Z`,
    tr: `M${x} ${y}H${f(x + s)}V${f(y + s)}A${s} ${s} 0 0 1 ${x} ${y}Z`,
  }[at];
  return `<path d="${d}" ${attrs}/>`;
}
const block = (x, y, w, h, attrs) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" ${attrs}/>`;

// Geometric numerals in a w x h box, stroke weight t.
function digit(n, x, y, w, h, t, fill) {
  const a = t / 2, g = `fill="${fill}"`, s = `fill="none" stroke="${fill}" stroke-width="${f(t)}" stroke-miterlimit="8"`;
  let d;
  if (n === 0) {
    const R = w / 2, r = R - t;
    d = `<path ${g} fill-rule="evenodd" d="M0 ${f(R)}A${f(R)} ${f(R)} 0 0 1 ${f(w)} ${f(R)}V${f(h - R)}A${f(R)} ${f(R)} 0 0 1 0 ${f(h - R)}ZM${f(t)} ${f(R)}V${f(h - R)}A${f(r)} ${f(r)} 0 0 0 ${f(w - t)} ${f(h - R)}V${f(R)}A${f(r)} ${f(r)} 0 0 0 ${f(t)} ${f(R)}Z"/>`;
  } else if (n === 1) {
    const sx = w * 0.46;
    d = `<path ${g} d="M${f(sx + t)} 0V${f(h)}H${f(sx)}V${f(t * 1.25)}L${f(sx - w * 0.34)} ${f(t * 2.1)}V${f(t * 0.95)}L${f(sx)} 0Z"/>`;
  } else if (n === 2) {
    const r = (w - t) / 2;
    d = `<path ${s} d="M${f(a)} ${f(w / 2 + t * 0.15)}V${f(w / 2)}A${f(r)} ${f(r)} 0 1 1 ${f(w / 2 + r * 0.8)} ${f(w / 2 + r * 0.6)}L${f(a + t * 0.15)} ${f(h - a)}"/><path ${g} d="M0 ${f(h - t)}H${f(w)}V${f(h)}H0Z"/>`;
  } else if (n === 3) {
    const r = (h - t) / 4;
    d = `<path ${s} d="M0 ${f(a)}H${f(w - a - r)}A${f(r)} ${f(r)} 0 0 1 ${f(w - a - r)} ${f(h / 2)}H${f(w * 0.22)}M${f(w - a - r)} ${f(h / 2)}A${f(r)} ${f(r)} 0 0 1 ${f(w - a - r)} ${f(h - a)}H0"/>`;
  } else {
    const sx = w * 0.6, by = h * 0.66;
    d = `<path ${g} fill-rule="evenodd" d="M${f(sx)} 0H${f(sx + t)}V${f(by)}H${f(w)}V${f(by + t)}H${f(sx + t)}V${f(h)}H${f(sx)}V${f(by + t)}H0V${f(by)}ZM${f(sx)} ${f(t * 1.25)}L${f(t * 0.85)} ${f(by)}H${f(sx)}Z"/>`;
  }
  return `<g transform="translate(${f(x)} ${f(y)})">${d}</g>`;
}

// Four-quarter dial: n quarters filled, clockwise from twelve o'clock.
function dial(cx, cy, r, n, on, off) {
  const at = ['bl', 'tl', 'tr', 'br'];
  const pos = [[cx, cy - r], [cx, cy], [cx - r, cy], [cx - r, cy - r]];
  return pos.map(([x, y], i) => quarter(f(x), f(y), r, at[i], i < n ? `fill="${on}"` : off)).join('');
}

function svg(c) {
  const o = [];
  const grad = (id, [a, b], x2 = 0.6, y2 = 1) =>
    `<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
  o.push(`<defs>${grad('gd', c.ground, 0.04, 1)}${grad('g', c.green)}${grad('b', c.fill, 0, 1)}${grad('a', c.amber)}${grad('o', c.orange)}</defs>`);
  o.push(block(0, 0, W, H, 'fill="url(#gd)"'));

  // Flat tint cells: the quiet layer, mostly passing behind the notices.
  const tint = `fill="${c.tint}" fill-opacity="${c.tintOp}"`;
  const soft = `fill="${c.tint}" fill-opacity="${c.tintOp * 2}"`;
  const paper = `fill="${c.paper}" fill-opacity="0.75"`;
  const cell = (col, row, w = 1, h = 1, a = tint) => o.push(block(X(col), Y(row + h), f(w * U), f(h * U), a));
  const q = (col, row, at, a, n = 1) => o.push(quarter(X(col), Y(row + n), f(n * U), at, a));
  // stop 1
  cell(0, 3, 1, 2); q(1, 4, 'br', soft); q(0, 1, 'tr', paper); cell(4, 2, 1, 1, paper); q(4, 1, 'tl', soft); cell(5, 0); q(3, 0, 'bl', tint);
  cell(8, 4, 2, 1); q(9, 0, 'br', tint);
  // stop 2
  q(11, 0, 'bl', soft); cell(12, 0, 2, 1); q(14, 0, 'br', paper); cell(17, 4, 2, 1); cell(20, 3, 1, 2); q(18, 0, 'tr', tint);
  // stop 3
  cell(22, 4, 3, 1); q(25, 0, 'tl', tint); cell(27, 1, 1, 1, paper); q(27, 2, 'br', soft); cell(28, 2, 2, 1); q(29, 3, 'bl', tint);
  // stop 4
  cell(33, 0, 1, 2); q(33, 2, 'bl', soft); q(34, 0, 'br', tint); cell(38, 4, 2, 1); q(39, 3, 'br', soft); cell(39, 0, 2, 1, paper);

  // Grid rules, drawn over the flat cells so the structure stays visible.
  const line = [];
  for (let col = 1; col * U < W; col++) line.push(`M${X(col)} 0V${BASE}`);
  for (let row = 1; row <= 5; row++) line.push(`M0 ${Y(row)}H${W}`);
  o.push(`<path d="${line.join('')}" fill="none" stroke="${c.line}" stroke-opacity="${c.lineOp}" stroke-width="1"/>`);
  // Window margins: a heavier rule where each stop begins.
  o.push(`<path d="${[10, 20, 30].map((col) => `M${X(col)} 0V${BASE}`).join('')}" stroke="${c.line}" stroke-opacity="${c.lineOp * 2}" stroke-width="3"/>`);

  // 01: three modules tall, the hero's one focal shape.
  const t1 = 54;
  o.push(digit(0, X(1), Y(4), 190, U * 3, t1, 'url(#g)'));
  o.push(digit(1, X(1) + 216, Y(4), 168, U * 3, t1, 'url(#g)'));
  // 02: side by side, condensed to fit the free column between notices; same baseline as the others.
  o.push(digit(0, X(19), Y(2), 62, U * 2, 19, 'url(#g)'));
  o.push(digit(2, X(19) + 70, Y(2), 62, U * 2, 19, 'url(#g)'));
  // 03: two modules tall under the narrow notice.
  o.push(digit(0, X(28) + 4, Y(2), U - 8, U * 2, 36, 'url(#g)'));
  o.push(digit(3, X(29) + 6, Y(2), U - 14, U * 2, 36, 'url(#g)'));
  // 04: under the contact card.
  o.push(digit(0, X(31), Y(2), U - 6, U * 2, 36, 'url(#g)'));
  o.push(digit(4, X(32) + 8, Y(2), U + 4, U * 2, 36, 'url(#g)'));

  // Dials: the count of filled quarters is the stop.
  const off = `fill="${c.tint}" fill-opacity="0.16"`;
  const gap = (cx, cy, r) => o.push(`<path d="M${f(cx)} ${f(cy - r)}V${f(cy + r)}M${f(cx - r)} ${f(cy)}H${f(cx + r)}" stroke="${c.ground[1]}" stroke-width="3"/>`);
  const d = (cx, cy, r, n) => { o.push(dial(cx, cy, r, n, 'url(#a)', off)); gap(cx, cy, r); };
  d(X(4.5), Y(0.5), 56, 1);
  d(X(19.5), Y(4.5), 54, 2);
  d(X(27.5), Y(0.5), 56, 3);
  d(X(40) - 8, Y(2) + 22, 82, 4);

  // Progress band: the track, then a fill one quarter taller at every stop.
  o.push(block(0, BASE, W, BH, `fill="${c.track}"`));
  const step = BH / 4, edge = [0, 1325, 2650, 3975, W];
  let p = `M0 ${BASE + BH}V${BASE + BH - step}`;
  for (let n = 1; n < 4; n++) {
    const top = BASE + BH - step * n;
    p += `H${edge[n] - step}A${step} ${step} 0 0 0 ${edge[n]} ${top - step}`;
  }
  o.push(`<path d="${p}H${W}V${BASE + BH}Z" fill="url(#b)"/>`);
  o.push(`<path d="M0 ${BASE}H${W}" stroke="${c.line}" stroke-opacity="0.5" stroke-width="2"/>`);
  // Ticks on the module, so the band reads as a measure.
  o.push(`<path d="${Array.from({ length: 40 }, (_, i) => `M${X(i + 1)} ${BASE}v8`).join('')}" stroke="${c.line}" stroke-opacity="0.45" stroke-width="2"/>`);

  // Onward chevrons inside the band, growing toward the next step up.
  const chevron = (x, h, op) => o.push(`<path d="M${f(x)} ${f(BASE + BH / 2 - h / 2)}l${f(h / 2)} ${f(h / 2)}l${f(-h / 2)} ${f(h / 2)}" fill="none" stroke="url(#o)" stroke-width="${f(h / 4.4)}" stroke-opacity="${op}"/>`);
  for (const b of edge.slice(1, 4)) {
    chevron(b - 232, 28, 0.6);
    chevron(b - 172, 38, 0.82);
    chevron(b - 102, 50, 1);
  }
  // End of the walk: the house arch closes the band.
  o.push(`<path transform="translate(${W - 150} ${BASE - 92}) scale(.31) translate(-118 -112)" d="M266 112L414 204V410H340V246L266 200L192 246V410H118V204Z" fill="url(#g)"/>`);

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${o.join('')}</svg>\n`;
}

for (const [name, c] of Object.entries(THEMES)) fs.writeFileSync(path.join(HERE, `${name}.svg`), svg(c));
console.log('wrote light.svg, dark.svg');
