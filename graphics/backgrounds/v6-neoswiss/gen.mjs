// Neo-Swiss take on the horizon background (graphics/backgrounds/v3b-horizon): same neighbourhood and
// route, printed as two inks plus one yellow accent (a shade per theme), with grainy gradients. Stop numerals are placed
// by components/home/StageScene.tsx, clear of the cards (its DISCS mirror SUNS here).
// This is the landing page background: running this file writes horizon-light.svg, horizon-dark.svg
// and grain.png into public/images/landing.
// node graphics/backgrounds/v6-neoswiss/gen.mjs
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import zlib from 'zlib';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const W = 5414, H = 844, BASE = 758;
const f = (n) => Math.round(n * 10) / 10;

const LOBE_A = 'M0 0H266C413 0 532 119 532 266V532H266C119 532 0 413 0 266Z';
const LOBE_B = 'M532 0V266C532 413 413 532 266 532H0V266C0 119 119 0 266 0Z';

const THEMES = {
  light: {
    sky: [[0, '#E9E5D8'], [0.34, '#DEE0CC'], [0.66, '#A9CBB0'], [1, '#3F9871']],
    far: '#4C9A75', near: '#123A29', tree: '#1F6B48', ground: '#0F2B1F', kerb: '#FFCB0A',
    door: '#BFD6C2', lit: '#FFCB0A',
    sun: [[0, '#F6B900'], [0.48, '#FFD426'], [0.8, '#FFE886'], [1, '#FFE886', 0]],
    glow: '#FFE16B', glowOp: 0.55,
    route: '#14231B', routeOp: 0.7,
  },
  dark: {
    sky: [[0, '#0D1410'], [0.4, '#122019'], [0.72, '#1B3A2C'], [1, '#2E6247']],
    far: '#224634', near: '#08110C', tree: '#10291C', ground: '#08110C', kerb: '#C9A43E',
    door: '#1E3D2D', lit: '#E9C456',
    sun: [[0, '#EBCB68'], [0.45, '#BFA04A'], [0.78, '#6E6A35'], [1, '#6E6A35', 0]],
    glow: '#A8913C', glowOp: 0.3,
    route: '#EDE9DF', routeOp: 0.45,
  },
};

// One focal disc per stop, in the part of that window no card covers: [x, y, r]
const SUNS = [[390, 440, 188], [2590, 410, 92], [3800, 700, 128], [5284, 452, 118]];
const ROUTE = [[-60, 640], [390, 440], [900, 640], [1250, 700], [1900, 706], [2300, 640], [2590, 410], [2900, 690], [3400, 718], [3800, 700], [4200, 690], [4750, 700], [5284, 452], [5480, 400]];

const CARDS = [[789, 1269, 594], [1978, 2498, 666], [2706, 3580, 695], [4608, 5128, 657]];
function fit(x, w, h) {
  let max = Infinity;
  for (const [l, r, bottom] of CARDS) if (x + w > l - 8 && x < r + 8) max = Math.min(max, BASE - bottom - 6);
  return Math.min(1, max / h);
}

// Evenly spaced square dots along a Catmull-Rom route, growing toward the next disc.
function route() {
  const out = [], stops = [-60, ...SUNS.map((s) => s[0]), W + 80];
  let run = 0, prev = ROUTE[0];
  for (let i = 0; i < ROUTE.length - 1; i++) {
    const [p0, p1, p2, p3] = [ROUTE[i - 1] || ROUTE[i], ROUTE[i], ROUTE[i + 1], ROUTE[i + 2] || ROUTE[i + 1]];
    for (let s = 1; s <= 200; s++) {
      const t = s / 200;
      const [x, y] = [0, 1].map((k) => 0.5 * (2 * p1[k] + (p2[k] - p0[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t * t + (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * t * t * t));
      run += Math.hypot(x - prev[0], y - prev[1]);
      prev = [x, y];
      if (run < 26) continue;
      run = 0;
      if (y > 736 || SUNS.some(([sx, sy, r]) => Math.hypot(x - sx, y - sy) < r + 22)) continue;
      const k = Math.max(1, stops.findIndex((v) => v > x));
      const d = 3 + 5 * ((x - stops[k - 1]) / (stops[k] - stops[k - 1]));
      out.push(`<rect x="${f(x - d / 2)}" y="${f(y - d / 2)}" width="${f(d)}" height="${f(d)}"/>`);
    }
  }
  return out.join('');
}

function house(x, w, h) {
  const top = BASE - h, cx = x + w / 2, rise = w * 0.31, leg = w * 0.25;
  const inTop = top + leg * 1.15, inEave = inTop + (cx - x - leg) * 0.62;
  const door = `M${f(x + leg)} ${BASE}V${f(inEave)}L${f(cx)} ${f(inTop)}L${f(x + w - leg)} ${f(inEave)}V${BASE}Z`;
  const shell = `M${f(x)} ${BASE}V${f(top + rise)}L${f(cx)} ${f(top)}L${f(x + w)} ${f(top + rise)}V${BASE}H${f(x + w - leg)}V${f(inEave)}L${f(cx)} ${f(inTop)}L${f(x + leg)} ${f(inEave)}V${BASE}Z`;
  return { shell, door };
}
const gable = (x, w, h) => `M${x} ${BASE}V${f(BASE - h + w * 0.31)}L${f(x + w / 2)} ${f(BASE - h)}L${f(x + w)} ${f(BASE - h + w * 0.31)}V${BASE}Z`;

const FAR = [
  ['h', -20, 112, 112], ['c', 104, 54, 138], ['h', 236, 96, 92], ['c', 372, 66, 112], ['h', 560, 128, 138],
  ['c', 708, 58, 164], ['h', 806, 104, 98], ['h', 980, 90, 84], ['c', 1096, 62, 120], ['h', 1232, 120, 116],
  ['c', 1420, 56, 104], ['h', 1580, 104, 92], ['h', 1810, 118, 108], ['c', 1970, 60, 118], ['h', 2140, 96, 88],
  ['h', 2330, 108, 104], ['c', 2486, 64, 152], ['h', 2566, 116, 124], ['c', 2790, 56, 96], ['h', 2930, 104, 88],
  ['h', 3150, 92, 96], ['c', 3290, 60, 108], ['h', 3440, 112, 100], ['c', 3598, 62, 142], ['h', 3690, 108, 100],
  ['h', 3900, 120, 130], ['c', 4048, 56, 106], ['h', 4170, 96, 72], ['h', 4430, 104, 90], ['c', 4560, 62, 128],
  ['h', 4700, 116, 108], ['h', 4900, 98, 94], ['c', 5040, 58, 122], ['h', 5130, 120, 150], ['c', 5340, 66, 190],
];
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

export function svg(theme) {
  const t = THEMES[theme], id = (n) => `ns-${theme}-${n}`;
  const stops = (list) => list.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a === undefined ? '' : ` stop-opacity="${a}"`}/>`).join('');

  const far = FAR.map(([k, x, w0, h0]) => {
    const z = fit(x, w0, h0), w = f(w0 * z), h = f(h0 * z);
    return k === 'h' ? `<path d="${gable(x, w, h)}"/>` : `<rect x="${x}" y="${BASE - h}" width="${w}" height="${h + w}" rx="${w / 2}"/>`;
  }).join('');

  const near = NEAR.map(([k, x, a0, b0, lit]) => {
    const z = k === 'h' || k === 'c' ? fit(x, a0, b0) : fit(x, a0, a0 + b0), a = f(a0 * z), b = f(b0 * z);
    if (k === 'h') {
      const { shell, door } = house(x, a, b);
      return `<path d="${door}" fill="${lit ? t.lit : t.door}"/><path d="${shell}" fill="${t.near}"/>`;
    }
    if (k === 'c') return `<rect x="${x}" y="${BASE - b}" width="${a}" height="${b + a}" rx="${a / 2}" fill="${t.tree}"/>`;
    const top = BASE - b - a;
    return `<path d="M${f(x + a / 2 - 4)} ${f(top + a / 2)}h8V${BASE}h-8Z" fill="${t.near}"/><path transform="translate(${x} ${top}) scale(${(a / 532).toFixed(4)})" d="${k === 'a' ? LOBE_A : LOBE_B}" fill="${t.tree}"/>`;
  }).join('');

  const suns = SUNS.map(([x, y, r]) =>
    `<circle cx="${x}" cy="${y}" r="${f(r * 2.3)}" fill="url(#${id('glow')})"/><circle class="sun" cx="${x}" cy="${y}" r="${r}" fill="url(#${id('sun')})"/>`).join('');


  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="100%" height="100%" preserveAspectRatio="xMinYMax slice">
<defs>
<linearGradient id="${id('sky')}" x1="0" y1="0" x2="0" y2="${BASE}" gradientUnits="userSpaceOnUse">${stops(t.sky)}</linearGradient>
<linearGradient id="${id('sun')}" x1="0" y1="0" x2="0" y2="1">${stops(t.sun)}</linearGradient>
<radialGradient id="${id('glow')}">${stops([[0, t.glow, t.glowOp], [0.45, t.glow, t.glowOp * 0.55], [1, t.glow, 0]])}</radialGradient>
</defs>
<rect width="${W}" height="${H}" fill="url(#${id('sky')})"/>
${suns}
<g fill="${t.route}" opacity="${t.routeOp}">${route()}</g>
<g fill="${t.far}">${far}</g>
${near}
<rect y="${BASE}" width="${W}" height="${H - BASE}" fill="${t.ground}"/>
<rect y="${BASE}" width="${W}" height="4" fill="${t.kerb}"/>
</svg>
`;
}

// Film grain: a 200px tile of mid-grey noise as a greyscale PNG, blended over the scene by stage.css.
function grain(size = 200) {
  let seed = 7;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const rows = Buffer.alloc((size + 1) * size); // each row starts with its filter byte, 0
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) rows[y * (size + 1) + 1 + x] = Math.round(128 + (rand() + rand() - 1) * 120);
  const chunk = (type, data) => {
    const body = Buffer.concat([Buffer.from(type), data]), out = Buffer.alloc(body.length + 8);
    let c = ~0;
    for (const byte of body) {
      c ^= byte;
      for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
    }
    out.writeUInt32BE(data.length, 0);
    body.copy(out, 4);
    out.writeUInt32BE(~c >>> 0, body.length + 4);
    return out;
  };
  const head = Buffer.alloc(13);
  head.writeUInt32BE(size, 0);
  head.writeUInt32BE(size, 4);
  head[8] = 8; // 8 bit greyscale
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(rows, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const out = path.join(HERE, '../../../public/images/landing');
  for (const theme of Object.keys(THEMES)) {
    // A background image needs its own size, not the 100% the preview inlines.
    const art = svg(theme).replace('width="100%" height="100%" preserveAspectRatio="xMinYMax slice"', `width="${W}" height="${H}"`);
    fs.writeFileSync(path.join(out, `horizon-${theme}.svg`), art);
  }
  fs.writeFileSync(path.join(out, 'grain.png'), grain());
  console.log('wrote horizon-light.svg, horizon-dark.svg, grain.png to public/images/landing');
}
