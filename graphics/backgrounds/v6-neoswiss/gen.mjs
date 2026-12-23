// Neo-Swiss take on the horizon background (graphics/backgrounds/v3b-horizon): same neighbourhood and
// route, printed as two inks plus one yellow accent (a shade per theme), with grainy gradients. Stop numerals are placed
// by components/home/StageScene.tsx, clear of the cards (its DISCS mirror SUNS here).
// This is the landing page background: running this file writes horizon-front-light.svg,
// horizon-front-dark.svg and grain.png into public/images/landing.
// node graphics/backgrounds/v6-neoswiss/gen.mjs
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import zlib from 'zlib';
import { streetMarkup } from '../../../lib/scene/street.ts';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const W = 5414, H = 844, BASE = 758;
const STREET_SCALE = 1.35;
const f = (n) => Math.round(n * 10) / 10;


const THEMES = {
  light: {
    sky: [[0, '#E9E5D8'], [0.34, '#DEE0CC'], [0.66, '#A9CBB0'], [1, '#3F9871']],
    far: '#6FAE8A', mid: '#2F7D57', near: '#123A29', treeFar: '#5C9F7A', treeMid: '#1F6B48', tree: '#2B7A54', ground: '#0F2B1F', kerb: '#FFCB0A',
    door: '#BFD6C2', lit: '#BFD6C2',
    sun: [[0, '#F6B900'], [0.48, '#FFD426'], [0.8, '#FFE886'], [1, '#FFE886', 0]],
    glow: '#FFE16B', glowOp: 0.55,
    route: '#14231B', routeOp: 0.7,
  },
  dark: {
    sky: [[0, '#0D1410'], [0.4, '#122019'], [0.72, '#1B3A2C'], [1, '#2E6247']],
    far: '#24493A', mid: '#142D21', near: '#08110C', treeFar: '#1F4033', treeMid: '#10291C', tree: '#173527', ground: '#08110C', kerb: '#C9A43E',
    door: '#E9C456', lit: '#E9C456',
    sun: [[0, '#EBCB68'], [0.45, '#BFA04A'], [0.78, '#6E6A35'], [1, '#6E6A35', 0]],
    glow: '#A8913C', glowOp: 0.3,
    route: '#EDE9DF', routeOp: 0.45,
  },
};

// One focal disc per stop, in the part of that window no card covers: [x, y, r]
const SUNS = [[390, 440, 188], [2590, 410, 92], [3800, 500, 128], [5284, 452, 118]];
const ROUTE = [[-60, 640], [390, 440], [900, 640], [1250, 700], [1900, 706], [2300, 640], [2590, 410], [2900, 690], [3400, 718], [3800, 500], [4200, 690], [4750, 700], [5284, 452], [5480, 400]];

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

// `front` leaves out the sky and the discs: the page draws those itself, so a sun can set behind the
// houses (StageScene.tsx and styles/stage-sky.css, which repeat the sky and sun colours below).
export function svg(theme, front = false) {
  const t = THEMES[theme], id = (n) => `ns-${theme}-${n}`;
  const stops = (list) => list.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a === undefined ? '' : ` stop-opacity="${a}"`}/>`).join('');

  // The shared street (lib/scene/street.ts), drawn at STREET_SCALE times its own size.
  const rows = [['far', t.far, t.treeFar], ['mid', t.mid, t.treeMid], ['near', t.near, t.tree]];
  const css = rows.map(([r, body, tree]) => `.s-row--${r} .s-body{fill:${body}}.s-row--${r} .s-tree{fill:${tree}}`).join('')
    + `.s-glass{fill:${t.door}}.s-lit{fill:${t.lit}}`;
  const street = streetMarkup(-20, W / STREET_SCALE + 20, BASE / STREET_SCALE);

  const suns = SUNS.map(([x, y, r]) =>
    `<circle cx="${x}" cy="${y}" r="${f(r * 2.3)}" fill="url(#${id('glow')})"/><circle class="sun" cx="${x}" cy="${y}" r="${r}" fill="url(#${id('sun')})"/>`).join('');


  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="100%" height="100%" preserveAspectRatio="xMinYMax slice">
${front ? '' : `<defs>
<linearGradient id="${id('sky')}" x1="0" y1="0" x2="0" y2="${BASE}" gradientUnits="userSpaceOnUse">${stops(t.sky)}</linearGradient>
<linearGradient id="${id('sun')}" x1="0" y1="0" x2="0" y2="1">${stops(t.sun)}</linearGradient>
<radialGradient id="${id('glow')}">${stops([[0, t.glow, t.glowOp], [0.45, t.glow, t.glowOp * 0.55], [1, t.glow, 0]])}</radialGradient>
</defs>`}
${front ? '' : `<rect width="${W}" height="${H}" fill="url(#${id('sky')})"/>\n${suns}`}
<g fill="${t.route}" opacity="${t.routeOp}">${route()}</g>
<style>${css}</style>
<g transform="scale(${STREET_SCALE})">${street}</g>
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
    const art = svg(theme, true).replace('width="100%" height="100%" preserveAspectRatio="xMinYMax slice"', `width="${W}" height="${H}"`);
    fs.writeFileSync(path.join(out, `horizon-front-${theme}.svg`), art);
  }
  fs.writeFileSync(path.join(out, 'grain.png'), grain());
  console.log('wrote horizon-front-light.svg, horizon-front-dark.svg, grain.png to public/images/landing');
}
