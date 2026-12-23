// Wayfinding route: one transit-map line through the four stops.
// node graphics/backgrounds/v1-route/gen.mjs
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const W = 5414, H = 844;

// Lobes of the mark, on a 532 square (same paths as the goal stamps).
const LOBE_A = 'M0 0H266C413 0 532 119 532 266V532H266C119 532 0 413 0 266Z';
const LOBE_B = 'M532 0V266C532 413 413 532 266 532H0V266C0 119 119 0 266 0Z';

// Geometric numerals in a 64 x 100 box, stroked.
const DIGITS = {
  0: 'M12 32a20 20 0 0 1 40 0v36a20 20 0 0 1-40 0Z',
  1: 'M14 30L36 14V90',
  2: 'M12 34C12 19 20 12 32 12S52 20 52 33C52 41 48 47 42 54L14 82H55',
  3: 'M11 12H50L29 43C44 43 53 52 53 65S44 88 31 88C22 88 15 84 11 77',
  4: 'M42 90V12L11 68H58',
};

const THEMES = {
  light: {
    ground: ['#d3dfd4', '#c6d6ca'], grid: '#b7cabc', zone: '#bfd1c4', halo: '#eef3e8', haloA: 0.85,
    legs: [['#22945A', '#11683d'], ['#F9BC16', '#EE9F00'], ['#F57A1F', '#D25503']],
    on: ['#f3f5ef', '#14180F', '#fffaf2'], mark: ['#e9f3ea', '#3a2a00', '#fff3e6'],
  },
  dark: {
    ground: ['#283f32', '#213729'], grid: '#324b3c', zone: '#2d4637', halo: '#3d5c49', haloA: 0.7,
    legs: [['#45a675', '#2f7f56'], ['#dcb04a', '#c6942f'], ['#d27f45', '#ae5c2a']],
    on: ['#f0f4ec', '#14180F', '#fbf1e8'], mark: ['#d9eadd', '#2e2306', '#f6e6d8'],
  },
};

// Three legs of one line. The colour changes inside stations 02 and 03.
// Straight runs and quarter arcs (r 100) only; the trunk runs at y 730, under the notices, above the controls.
const LEGS = [
  'M-40 170H290A100 100 0 0 1 390 270V630A100 100 0 0 0 490 730H2473A100 100 0 0 0 2573 630V350',
  'M2573 350V240A100 100 0 0 1 2673 140A100 100 0 0 1 2773 240V630A100 100 0 0 0 2873 730H3670A100 100 0 0 0 3770 630V560',
  'M3770 560V240A100 100 0 0 1 3870 140H3890A100 100 0 0 1 3990 240V630A100 100 0 0 0 4090 730H5174A100 100 0 0 0 5274 630V330',
];

// x, y, plate size, lobe, leg colour, number
const STATIONS = [
  { x: 390, y: 440, s: 264, lobe: LOBE_A, leg: 0, n: 1 },
  { x: 2572, y: 350, s: 140, lobe: LOBE_B, leg: 1, n: 2 },
  { x: 3770, y: 572, s: 204, lobe: LOBE_A, leg: 2, n: 3 },
  { x: 5272, y: 318, s: 198, lobe: LOBE_B, leg: 2, n: 4 },
];

// Direction chevrons [x, y, angle, leg] and minor stops [x, y, leg], spaced unevenly.
const CHEVRONS = [
  [150, 170, 0, 0], [390, 627, 90, 0], [700, 730, 0, 0], [1330, 730, 0, 0], [1880, 730, 0, 0], [2573, 540, -90, 0],
  [3000, 730, 0, 1], [3480, 730, 0, 1], [3990, 440, 90, 2], [4330, 730, 0, 2], [4900, 730, 0, 2], [5274, 500, -90, 2],
];
const MINOR = [[228, 170, 0], [930, 730, 0], [1590, 730, 0], [2180, 730, 0], [3250, 730, 1], [4180, 730, 2], [4610, 730, 2]];

const digits = (text, cx, cy, h, colour) => {
  const k = h / 100, adv = 70, total = (text.length - 1) * adv + 64;
  return `<g transform="translate(${cx - (total * k) / 2} ${cy - 51 * k}) scale(${k})" fill="none" stroke="${colour}" stroke-width="15" stroke-linejoin="miter" stroke-miterlimit="2">` +
    [...text].map((d, i) => `<path transform="translate(${i * adv})" d="${DIGITS[d]}"/>`).join('') + '</g>';
};

function build(t) {
  let grid = '';
  // A 12-column grid per 1440 window, rows uneven; quiet enough to sit behind notices.
  for (let x = 56; x < W; x += 221) grid += `M${x} 0V${H}`;
  for (const y of [90, 250, 470, 690]) grid += `M0 ${y}H${W}`;

  // Districts: large flat lobes off the grid, one behind each station.
  const zone = (x, y, s, d, o = 1) => `<path transform="translate(${x} ${y}) scale(${s / 532})" d="${d}" fill="${t.zone}" opacity="${o}"/>`;
  const zones = zone(56, 250, 663, LOBE_B) + zone(1161, 690, 442, LOBE_A, 0.6) + zone(2266, 90, 442, LOBE_A) +
    zone(3593, 250, 440, LOBE_B) + zone(3990, 470, 442, LOBE_A, 0.55) + zone(5043, 90, 600, LOBE_A);

  const grads = t.legs.map(([a, b], i) => {
    const [x1, x2] = [[0, 2573], [2573, 3770], [3770, 5300]][i];
    return `<linearGradient id="leg${i}" gradientUnits="userSpaceOnUse" x1="${x1}" y1="0" x2="${x2}" y2="0"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
  }).join('') + t.legs.map(([a, b], i) =>
    `<linearGradient id="plate${i}" x1="0" y1="0" x2=".6" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`).join('');

  const halos = STATIONS.map((s) => `<circle cx="${s.x}" cy="${s.y}" r="${s.s * 1.45}" fill="url(#halo)"/>`).join('');

  // Ground-coloured casing keeps the line crisp over zones and grid.
  const line = LEGS.map((d, i) =>
    `<path d="${d}" fill="none" stroke="${t.ground[0]}" stroke-width="54"/><path d="${d}" fill="none" stroke="url(#leg${i})" stroke-width="34"/>`).join('');
  const start = `<circle cx="56" cy="170" r="30" fill="${t.ground[0]}" stroke="${t.legs[0][0]}" stroke-width="16"/>`;

  const chevrons = CHEVRONS.map(([x, y, a, leg]) =>
    `<path transform="translate(${x} ${y}) rotate(${a})" d="M-7-11L5 0-7 11" fill="none" stroke="${t.mark[leg]}" stroke-width="7"/>`).join('');
  const minor = MINOR.map(([x, y, leg]) =>
    `<circle cx="${x}" cy="${y}" r="13" fill="${t.ground[0]}" stroke="${t.legs[leg][1]}" stroke-width="8"/>`).join('');

  const stations = STATIONS.map((s) => {
    const k = s.s / 532;
    const tf = `translate(${s.x - s.s / 2} ${s.y - s.s / 2}) scale(${k})`;
    return `<path transform="${tf}" d="${s.lobe}" fill="none" stroke="${t.ground[0]}" stroke-width="${30 / k}"/>` +
      `<path transform="${tf}" d="${s.lobe}" fill="url(#plate${s.leg})"/>` +
      digits('0' + s.n, s.x, s.y, s.s * 0.38, t.on[s.leg]);
  }).join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${t.ground[0]}"/><stop offset="1" stop-color="${t.ground[1]}"/></linearGradient>
<radialGradient id="halo"><stop stop-color="${t.halo}" stop-opacity="${t.haloA}"/><stop offset="1" stop-color="${t.halo}" stop-opacity="0"/></radialGradient>${grads}</defs>
<rect width="${W}" height="${H}" fill="url(#g)"/>
${zones}
<path d="${grid}" fill="none" stroke="${t.grid}" stroke-width="1.5"/>
${halos}
${line}
${start}${minor}${chevrons}
${stations}
</svg>
`;
}

for (const [name, t] of Object.entries(THEMES)) fs.writeFileSync(path.join(HERE, `${name}.svg`), build(t));
console.log('wrote light.svg, dark.svg');
