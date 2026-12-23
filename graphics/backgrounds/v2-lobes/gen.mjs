// Giant lobes. node graphics/backgrounds/v2-lobes/gen.mjs
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const W = 5414, H = 844;
const PITCH = 1325 / 2, X0 = 600 - PITCH / 2, MID = H / 2, GAP = 14;
const LOBE_A = 'M0 0H266C413 0 532 119 532 266V532H266C119 532 0 413 0 266Z'; // tip down-right
const LOBE_B = 'M532 0V266C532 413 413 532 266 532H0V266C0 119 119 0 266 0Z'; // tip up-right

const THEMES = {
  light: {
    ground: ['#C9D8C9', '#D5D8C3', '#DED2BF'], quiet: 1, floor: 0.4,
    // quiet field: emerald warming to amber, then orange
    tint: ['#2F9A62', '#2F9A62', '#8FA83C', '#F2B514', '#F07E22'],
    emerald: ['#3BAE74', '#13603B'], amber: ['#FFDC4A', '#F2A900'],
    gold: ['#FFBE2E', '#EE7E12'], orange: ['#FA8A2E', '#C94E00'],
  },
  dark: {
    ground: ['#213B2D', '#263A2B', '#2D382A'], quiet: 0.7, floor: 0.3,
    tint: ['#58B586', '#58B586', '#93A852', '#D8AE3C', '#D27C3A'],
    emerald: ['#3F9C6E', '#1A5A3B'], amber: ['#DCBA52', '#B98C25'],
    gold: ['#D9A23F', '#B56B22'], orange: ['#CF7E42', '#96491A'],
  },
};

// column -1..8, row 0 = top (points down-right), row 1 = bottom (points up-right): each column is one ">".
// Focal columns sit in the free area of each stop: 0 hero, 3 stop 2, 5 stop 3, 7 stop 4.
const FOCAL = {
  '0,0': 'emerald', '0,1': 'emerald',
  '3,0': 'amber', '3,1': 'amber',
  '5,0': 'gold', '5,1': 'gold',
  '7,0': 'orange', '7,1': 'orange',
};
// Quiet cells: [column, strength of the top leaf, of the bottom leaf]. Stronger just before the next focal.
const QUIET = {
  '-1': [0.13, 0.05], 1: [0.11, 0.14], 2: [0.09, 0.28], 4: [0.10, 0.19],
  6: [0.12, 0.30], 8: [0.20, 0.20],
};

const mix = (a, b, t) => '#' + [1, 3, 5].map((i) => Math.round(
  parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t
).toString(16).padStart(2, '0')).join('');
const ramp = (stops, u) => {
  const p = Math.min(Math.max(u, 0), 1) * (stops.length - 1), i = Math.min(Math.floor(p), stops.length - 2);
  return mix(stops[i], stops[i + 1], p - i);
};
const grad = (id, a, b, x2 = 0.85, y2 = 1) =>
  `<linearGradient id="${id}" x1="0.1" y1="0" x2="${x2}" y2="${y2}"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;

for (const [name, t] of Object.entries(THEMES)) {
  const defs = [
    `<linearGradient id="g" x1="0" y1="0" x2="${W}" y2="0" gradientUnits="userSpaceOnUse">${t.ground.map((c, i) => `<stop offset="${i / 2}" stop-color="${c}"/>`).join('')}</linearGradient>`,
    ...['emerald', 'amber', 'gold', 'orange'].map((k) => grad(k, ...t[k])),
  ];
  const shapes = [];
  for (let k = -1; k <= 8; k++) {
    for (const row of [0, 1]) {
      const x = X0 + k * PITCH + GAP / 2;
      const y = row ? MID + GAP / 2 : MID - PITCH + GAP / 2;
      const s = (PITCH - GAP) / 532;
      let fill = FOCAL[`${k},${row}`];
      if (!fill) {
        const a = QUIET[k][row] * t.quiet;
        const u = (x + PITCH) / W; // runs half a column ahead: each quiet leaf announces the next colour
        const colour = ramp(t.tint, u);
        const base = ramp(t.ground, u);
        fill = `q${k + 1}${row}`;
        // fades from the ground at the tail to colour at the leading tip
        defs.push(`<linearGradient id="${fill}" x1="0" y1="${row ? 1 : 0}" x2="1" y2="${row ? 0 : 1}"><stop offset="0.1" stop-color="${mix(base, colour, a * 0.25)}"/><stop offset="1" stop-color="${mix(base, colour, Math.min(a * 1.5, 1))}"/></linearGradient>`);
      }
      shapes.push(`<path transform="translate(${x.toFixed(2)} ${y.toFixed(2)}) scale(${s.toFixed(5)})" d="${row ? LOBE_B : LOBE_A}" fill="url(#${fill})"/>`);
    }
  }
  // floor fade: keeps the leaves quiet under the controls
  defs.push(`<linearGradient id="floor" x1="0" y1="600" x2="0" y2="${H}" gradientUnits="userSpaceOnUse">${[0, 1].map((o) => `<stop offset="${o}" stop-color="${t.ground[1]}" stop-opacity="${o * t.floor}"/>`).join('')}</linearGradient>`);
  shapes.push(`<rect y="600" width="${W}" height="${H - 600}" fill="url(#floor)"/>`);
  fs.writeFileSync(path.join(HERE, `${name}.svg`),
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"><defs>${defs.join('')}</defs><rect width="${W}" height="${H}" fill="url(#g)"/>${shapes.join('')}</svg>\n`);
}
console.log('wrote light.svg, dark.svg');
