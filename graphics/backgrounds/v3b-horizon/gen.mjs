// Horizon, arranged so nothing important hangs behind a card. This is the landing page background:
// after a change, copy light.svg and dark.svg to public/images/landing/horizon-<theme>.svg.
// node graphics/backgrounds/v3b-horizon/gen.mjs
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const W = 5414, H = 844, BASE = 758;
const f = (n) => Math.round(n * 10) / 10;

// The logo's lobes on a 532 square (same as the goal stamps).
const LOBE_A = 'M0 0H266C413 0 532 119 532 266V532H266C119 532 0 413 0 266Z';
const LOBE_B = 'M532 0V266C532 413 413 532 266 532H0V266C0 119 119 0 266 0Z';

const THEMES = {
  light: {
    sky: ['#9fc9b6', '#e6e2bd'], dusk: '#f6a55c', duskOp: 0.42,
    far: ['#8dbb9c', '#76aa89'], near: ['#2c8656', '#186440'], tree: ['#3c9a66', '#227a4c'],
    ground: '#105133', kerb: '#2c8656',
    door: '#cfe0c2', lit: '#ffd83d', trunk: '#186440',
    dot: '#f6fbef', dotOp: 0.95, ringOff: '#f6fbef', ringOffOp: 0.75,
    suns: [['#ffe15c', '#f7b500'], ['#ffd83d', '#f2a900'], ['#ffc23a', '#ee8a12'], ['#fa8a2e', '#d65a08']],
    halo: '#fff3bd', haloOp: 0.34,
  },
  dark: {
    sky: ['#1b3125', '#2f513e'], dusk: '#6d5a34', duskOp: 0.42,
    far: ['#284835', '#223f2f'], near: ['#14291c', '#10221a'], tree: ['#1c3b29', '#152e20'],
    ground: '#2b4937', kerb: '#41664f',
    door: '#2a4a36', lit: '#d9ae4c', trunk: '#14291c',
    dot: '#b9d3bf', dotOp: 0.55, ringOff: '#b9d3bf', ringOffOp: 0.22,
    suns: [['#ece8d6', '#c9cdb4'], ['#ece8d6', '#c9cdb4'], ['#eee6cc', '#d0c69f'], ['#f3e3b4', '#d8ba74']],
    halo: '#d8e3c4', haloOp: 0.09,
  },
};

// One stop each, in the part of that window no card covers: [x, y, r]
const SUNS = [[390, 310, 66], [1655, 602, 50], [3770, 574, 54], [4296, 548, 60]];
// The trail runs low between the suns, under the cards.
const ARC = [[-60, 560], [390, 310], [760, 600], [1150, 690], [1655, 602], [2250, 708], [3000, 722], [3770, 574], [4040, 650], [4296, 548], [4660, 696], [5050, 700], [5480, 600]];

// Cards that reach down to the houses, as [left, right, bottom]. Buildings under them are scaled to stay below.
const CARDS = [[789, 1269, 594], [1978, 2498, 666], [2706, 3580, 695], [4608, 5128, 657]];
function fit(x, w, h) {
  let max = Infinity;
  for (const [l, r, bottom] of CARDS) if (x + w > l - 8 && x < r + 8) max = Math.min(max, BASE - bottom - 6);
  return Math.min(1, max / h);
}

// Catmull-Rom through ARC, resampled by length.
function arcPoints() {
  const pts = [];
  for (let i = 0; i < ARC.length - 1; i++) {
    const [p0, p1, p2, p3] = [ARC[i - 1] || ARC[i], ARC[i], ARC[i + 1], ARC[i + 2] || ARC[i + 1]];
    for (let s = 0; s < 200; s++) {
      const t = s / 200;
      pts.push([0, 1].map((k) => 0.5 * (2 * p1[k] + (p2[k] - p0[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t * t + (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * t * t * t)));
    }
  }
  return pts;
}

// Dots swell toward the next sun, so the trail has a direction.
function trail() {
  const pts = arcPoints(), out = [];
  const clear = ([x, y]) => SUNS.every(([sx, sy, r]) => Math.hypot(x - sx, y - sy) > r + 40);
  const stops = [-60, ...SUNS.map((s) => s[0]), 4900];
  let run = 0;
  for (let i = 1; i < pts.length; i++) {
    run += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    if (run < 30) continue;
    run = 0;
    const [x, y] = pts[i];
    if (!clear(pts[i]) || y > 736) continue;
    const k = stops.findIndex((s) => s > x);
    const t = (x - stops[k - 1]) / (stops[k] - stops[k - 1]);
    out.push(`<circle cx="${f(x)}" cy="${f(y)}" r="${f(2.6 + 4.4 * t)}"/>`);
  }
  return out.join('');
}

// The shield logo's arch: a gabled house with an open, gabled doorway.
function house(x, w, h) {
  const top = BASE - h, cx = x + w / 2, rise = w * 0.31, leg = w * 0.25;
  const inTop = top + leg * 1.15, inEave = inTop + (cx - x - leg) * 0.62;
  const door = `M${f(x + leg)} ${BASE}V${f(inEave)}L${f(cx)} ${f(inTop)}L${f(x + w - leg)} ${f(inEave)}V${BASE}Z`;
  const shell = `M${f(x)} ${BASE}V${f(top + rise)}L${f(cx)} ${f(top)}L${f(x + w)} ${f(top + rise)}V${BASE}H${f(x + w - leg)}V${f(inEave)}L${f(cx)} ${f(inTop)}L${f(x + leg)} ${f(inEave)}V${BASE}Z`;
  return { shell, door };
}
const gable = (x, w, h) => `M${x} ${BASE}V${f(BASE - h + w * 0.31)}L${f(x + w / 2)} ${f(BASE - h)}L${f(x + w)} ${f(BASE - h + w * 0.31)}V${BASE}Z`;

// Far row: solid gables and capsules. [kind, x, w, h]
const FAR = [
  ['h', -20, 112, 112], ['c', 104, 54, 138], ['h', 236, 96, 92], ['c', 372, 66, 112], ['h', 560, 128, 138],
  ['c', 708, 58, 164], ['h', 806, 104, 98], ['h', 980, 90, 84], ['c', 1096, 62, 120], ['h', 1232, 120, 116],
  ['c', 1420, 56, 104], ['h', 1580, 104, 92], ['h', 1810, 118, 108], ['c', 1970, 60, 118], ['h', 2140, 96, 88],
  ['h', 2330, 108, 104], ['c', 2486, 64, 152], ['h', 2566, 116, 124], ['c', 2790, 56, 96], ['h', 2930, 104, 88],
  ['h', 3150, 92, 96], ['c', 3290, 60, 108], ['h', 3440, 112, 100], ['c', 3598, 62, 142], ['h', 3690, 108, 100],
  ['h', 3900, 120, 130], ['c', 4048, 56, 106], ['h', 4170, 96, 72], ['h', 4430, 104, 90], ['c', 4560, 62, 128],
  ['h', 4700, 116, 108], ['h', 4900, 98, 94], ['c', 5040, 58, 122], ['h', 5130, 120, 150], ['c', 5340, 66, 190],
];

// Near row. h = house [x, w, h, lit]; a/b = lobe tree [x, size, trunk]; c = capsule tree [x, w, h]
const NEAR = [
  ['h', 40, 92, 82], ['a', 152, 70, 34], ['h', 262, 116, 104], ['c', 402, 40, 82], ['h', 462, 84, 74],
  ['b', 596, 96, 52], ['h', 704, 132, 128, 1], ['a', 862, 62, 30], ['h', 950, 88, 78], ['h', 1052, 72, 64],
  ['c', 1160, 44, 96], ['h', 1296, 100, 86], ['b', 1446, 58, 28], ['h', 1620, 90, 76], ['a', 1752, 74, 36],
  ['h', 1884, 112, 94, 1], ['c', 2048, 40, 80], ['h', 2224, 86, 74], ['b', 2392, 68, 34], ['h', 2476, 80, 70],
  ['h', 2604, 126, 118, 1], ['a', 2752, 66, 30], ['h', 2870, 90, 74], ['c', 3040, 42, 76], ['h', 3206, 102, 84, 1],
  ['b', 3368, 70, 30], ['h', 3520, 94, 82], ['a', 3636, 92, 48], ['h', 3752, 128, 122, 1], ['b', 3904, 66, 40],
  ['h', 3990, 92, 82, 1], ['c', 4128, 40, 74], ['h', 4218, 76, 62, 1], ['h', 4374, 84, 68, 1], ['a', 4486, 80, 42],
  ['h', 4596, 108, 94, 1], ['b', 4790, 70, 34], ['h', 4930, 96, 82, 1], ['a', 5076, 74, 38], ['h', 5180, 176, 196, 1],
  ['c', 5376, 46, 110],
];

function sunArt(t, theme, i) {
  const [x, y, r] = SUNS[i], id = `s${i}`;
  let s = `<circle cx="${x}" cy="${y}" r="${f(r * 2.05)}" fill="${t.halo}" opacity="${t.haloOp}"/>`;
  if (theme === 'light') s += `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#${id})"/>`;
  else {
    // the moon waxes: crescent, half, gibbous, full
    const k = (i + 1) / 4, rx = f(Math.abs(1 - 2 * Math.max(k, 0.28)) * r);
    s += `<circle cx="${x}" cy="${y}" r="${r}" fill="#45664f" opacity="0.6"/>`;
    s += i === 3 ? `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#${id})"/>`
      : `<path d="M${x} ${y - r}A${r} ${r} 0 0 1 ${x} ${y + r}A${Math.max(rx, 0.1)} ${r} 0 0 ${k > 0.5 ? 1 : 0} ${x} ${y - r}Z" fill="url(#${id})"/>`;
  }
  // progress ring: four quarters, one more lit at each stop
  const R = r + 17, gap = 0.13;
  for (let q = 0; q < 4; q++) {
    const a0 = -Math.PI / 2 + q * Math.PI / 2 + gap, a1 = a0 + Math.PI / 2 - gap * 2;
    const on = q <= i;
    const col = on ? (theme === 'light' ? ['#f6fbef', '#f6fbef', '#13693f', '#13693f'][i] : t.suns[i][0]) : t.ringOff;
    s += `<path d="M${f(x + R * Math.cos(a0))} ${f(y + R * Math.sin(a0))}A${R} ${R} 0 0 1 ${f(x + R * Math.cos(a1))} ${f(y + R * Math.sin(a1))}" fill="none" stroke="${on && theme === 'light' ? '#13693f' : col}" stroke-width="${on ? 9 : 3}" opacity="${on ? 1 : t.ringOffOp}"/>`;
  }
  return s;
}

function svg(theme) {
  const t = THEMES[theme];
  const grad = (id, [a, b], x2 = 0.35, y2 = 1) => `<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;

  const far = FAR.map(([k, x, w0, h0]) => { const z = fit(x, w0, h0), w = f(w0 * z), h = f(h0 * z); return k === 'h'
    ? `<path d="${gable(x, w, h)}" fill="url(#far)"/>`
    : `<rect x="${x}" y="${BASE - h}" width="${w}" height="${h + w}" rx="${w / 2}" fill="url(#far)"/>`; }).join('');

  const near = NEAR.map(([k, x, a0, b0, lit]) => {
    const z = k === 'h' || k === 'c' ? fit(x, a0, b0) : fit(x, a0, a0 + b0), a = f(a0 * z), b = f(b0 * z);
    if (k === 'h') {
      const { shell, door } = house(x, a, b);
      return `<path d="${door}" fill="${lit ? t.lit : t.door}"${lit ? '' : ''}/><path d="${shell}" fill="url(#near)"/>`;
    }
    if (k === 'c') return `<rect x="${x}" y="${BASE - b}" width="${a}" height="${b + a}" rx="${a / 2}" fill="url(#tree)"/>`;
    const top = BASE - b - a;
    return `<path d="M${f(x + a / 2 - 4)} ${f(top + a / 2)}h8V${BASE}h-8Z" fill="${t.trunk}"/><path transform="translate(${x} ${top}) scale(${(a / 532).toFixed(4)})" d="${k === 'a' ? LOBE_A : LOBE_B}" fill="url(#tree)"/>`;
  }).join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<defs>
${grad('sky', t.sky, 0, 1)}
<radialGradient id="dusk" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1" gradientTransform="translate(4600 ${BASE}) scale(2500 560)"><stop offset="0" stop-color="${t.dusk}" stop-opacity="${f(t.duskOp * 1.5)}"/><stop offset="1" stop-color="${t.dusk}" stop-opacity="0"/></radialGradient>
${grad('far', t.far, 0, 1)}${grad('near', t.near)}${grad('tree', t.tree, 1, 1)}
${t.suns.map((c, i) => grad(`s${i}`, c, 0.6, 1)).join('')}
</defs>
<rect width="${W}" height="${H}" fill="url(#sky)"/>
<rect width="${W}" height="${BASE}" fill="url(#dusk)"/>
<g fill="${t.dot}" opacity="${t.dotOp}">${trail()}</g>
${SUNS.map((_, i) => sunArt(t, theme, i)).join('\n')}
${far}
${near}
<rect y="${BASE}" width="${W}" height="${H - BASE}" fill="${t.ground}"/>
<rect y="${BASE}" width="${W}" height="3" fill="${t.kerb}"/>
</svg>
`;
}

for (const theme of Object.keys(THEMES)) fs.writeFileSync(path.join(HERE, `${theme}.svg`), svg(theme));
console.log('wrote light.svg, dark.svg');
