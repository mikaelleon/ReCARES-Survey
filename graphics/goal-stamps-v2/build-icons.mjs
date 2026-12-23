// Standalone goal icons (no stamp): variations of "Bloom", the logo's four leaves, where each goal
// fills its own leaf (goal 1 top left, 2 top right, 3 bottom right).
// node graphics/goal-stamps-v2/build-icons.mjs   -> icons.html and out/icons-*.jpg
import fs from 'fs';
import os from 'os';
import path from 'path';
import { createRequire } from 'module';
import { fileURLToPath, pathToFileURL } from 'url';

const require = createRequire(path.join(os.homedir(), '.claude/skills/charles-create-graphics/kit/print.mjs'));
const { chromium } = require('playwright-core');
const HERE = path.dirname(fileURLToPath(import.meta.url));

// One leaf of the logo's clover, drawn top left: sharp at the centre (240,240), round outward.
const LEAF = 'M240 240H72C30 235 0 200 0 157C0 115 32 80 74 73C80 30 115 0 157 0C202 0 238 35 240 78Z';
const DIR = [[1, 1], [-1, 1], [-1, -1], [1, -1]]; // clockwise from top left
const PATHS = {
  0: '<path d="M266 112L414 204V410H340V246L266 200L192 246V410H118V204Z"/>',
  1: '<path d="M174 160H190V372H174Z"/><circle cx="182" cy="160" r="36"/><circle cx="182" cy="266" r="36"/><path fill-rule="evenodd" d="M182 336A36 36 0 1 1 182 408A36 36 0 1 1 182 336ZM182 356A16 16 0 1 0 182 388A16 16 0 1 0 182 356Z"/><path d="M248 142H404V178H248ZM248 248H376V284H248ZM248 354H340V390H248Z"/>',
  2: '<path fill-rule="evenodd" d="M154 112H320L378 170V420H154ZM190 214H342V246H190ZM190 280H342V312H190ZM190 346H290V378H190Z"/>',
};

const THEMES = {
  light: { paper: '#f3f5ef', ink: '#14231B', on: ['#FFCB0A', '#FFE57A'], green: ['#1F7A4C', '#0F4A2E'], off: '#C9DCCB', line: '#1F7A4C', onInk: '#14231B', offInk: '#1F7A4C', bone: '#F3F0E4' },
  dark: { paper: '#15231b', ink: '#EDE9DF', on: ['#EBCB68', '#B99C45'], green: ['#3C9B6B', '#1F6343'], off: '#2C4A39', line: '#6FBF8A', onInk: '#0D1A13', offInk: '#A9DCC1', bone: '#EDE9DF' },
};

let uid = 0;
// Centre the icon glyph (drawn around 266,266 on 532) on (cx, cy) at the given size.
const glyph = (n, cx, cy, size, fill) => `<g transform="translate(${cx} ${cy}) scale(${size / 532}) translate(-266 -266)" fill="${fill}">${PATHS[n]}</g>`;
// A leaf in position i, pulled out from the centre by `gap`, optionally scaled about its corner.
function leaf(i, attrs, gap = 9, scale = 1) {
  const [sx, sy] = DIR[i];
  return `<path transform="translate(${240 - sx * gap} ${240 - sy * gap}) scale(${sx * scale} ${sy * scale}) translate(-240 -240)" d="${LEAF}" ${attrs}/>`;
}
// Where the middle of leaf i sits.
const mid = (i, gap = 9, scale = 1) => [240 - DIR[i][0] * (gap + 118 * scale), 240 - DIR[i][1] * (gap + 118 * scale)];

// Every variation gets the same film grain, only on what it painted.
function icon(t, draw) {
  const id = `i${uid++}`;
  const grad = (name, [a, b]) => `<linearGradient id="${id}${name}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
  const art = draw({ on: `url(#${id}on)`, green: `url(#${id}green)` });
  return `<svg class="icon" viewBox="-24 -24 528 528" aria-hidden="true"><defs>${grad('on', t.on)}${grad('green', t.green)}
<filter id="${id}g" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency="0.14" numOctaves="2" seed="5"/><feColorMatrix type="saturate" values="0"/><feComposite in2="SourceAlpha" operator="in" result="n"/><feBlend in="n" in2="SourceGraphic" mode="soft-light"/></filter></defs><g filter="url(#${id}g)">${art}</g></svg>`;
}

const four = [0, 1, 2, 3];
const VARIANTS = [
  ['c1', 'C1. Disc centre', 'This goal’s leaf is yellow, the rest pale. Icon on a disc in the middle.', (t, n) => icon(t, (g) =>
    four.map((i) => leaf(i, `fill="${i === n ? g.on : t.off}"`)).join('') +
    `<circle cx="240" cy="240" r="128" fill="${g.green}" stroke="${t.paper}" stroke-width="18"/>` + glyph(n, 240, 240, 240, t.bone))],
  ['c2', 'C2. Icon in the leaf', 'The icon lives inside the filled leaf. No disc.', (t, n) => icon(t, (g) =>
    four.map((i) => leaf(i, `fill="${i === n ? g.on : t.off}"`)).join('') + glyph(n, ...mid(n), 200, t.onInk))],
  ['c3', 'C3. Outline', 'Other leaves are outlines only. Lightest of the set.', (t, n) => icon(t, (g) =>
    four.map((i) => (i === n ? leaf(i, `fill="${g.on}"`) : leaf(i, `fill="none" stroke="${t.line}" stroke-width="12" stroke-linejoin="round"`, 15, 0.97))).join('') +
    glyph(n, ...mid(n), 200, t.onInk))],
  ['c4', 'C4. Big leaf', 'The filled leaf grows toward its corner. Easiest to tell apart.', (t, n) => icon(t, (g) => {
    const [sx, sy] = DIR[n];
    // shift the whole mark so the large leaf stays inside the frame
    return `<g transform="translate(${sx * 40} ${sy * 40})">` +
      four.filter((i) => i !== n).map((i) => leaf(i, `fill="${t.off}"`, 9, 0.74)).join('') +
      leaf(n, `fill="${g.on}"`, 9, 1.16) + glyph(n, ...mid(n, 9, 1.16), 232, t.onInk) + '</g>';
  })],
  ['c5', 'C5. Green bloom', 'All four leaves solid green, this goal’s in yellow. Icon in a clear centre.', (t, n) => icon(t, (g) =>
    four.map((i) => leaf(i, `fill="${i === n ? g.on : g.green}"`)).join('') +
    `<circle cx="240" cy="240" r="122" fill="${t.paper}"/>` + glyph(n, 240, 240, 250, t.ink))],
  ['c6', 'C6. Open centre', 'Leaves spread apart and the icon sits between them.', (t, n) => icon(t, (g) =>
    `<mask id="hole${uid}"><rect x="-60" y="-60" width="600" height="600" fill="#fff"/><circle cx="240" cy="240" r="140" fill="#000"/></mask><g mask="url(#hole${uid})">` +
    four.map((i) => leaf(i, `fill="${i === n ? g.on : t.off}"`, 14)).join('') + '</g>' + glyph(n, 240, 240, 250, t.ink))],
];

const GOALS = [
  ['Services without a trip to the office', 'Residents, including those with disabilities or limited mobility, could request documents and get help online without going in person.'],
  ['Know where your request stands', 'You could see the steps for each request, the usual waiting time, and where yours is now, without asking at the office.'],
  ['Clearer notices and simpler forms', 'Announcements, closures, and forms would be easier to find, understand, and complete, for owners and tenants alike.'],
];
const card = (draw, t, theme) => `<section class="card ${theme}"><h3>Goals of this study</h3><ol>${GOALS.map(([h, p], n) => `<li>${draw(t, n)}<div><h4>${h}</h4><p>${p}</p></div></li>`).join('')}</ol></section>`;
const rows = VARIANTS.map(([key, name, note, draw]) => `<article id="${key}"><h2>${name}</h2><p class="note">${note}</p><div class="pair">${['light', 'dark'].map((theme) =>
  `<div class="col ${theme}"><div class="big">${[0, 1, 2].map((n) => draw(THEMES[theme], n)).join('')}</div>${card(draw, THEMES[theme], theme)}</div>`).join('')}</div></article>`).join('');

const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>ReCARES goal icons: Bloom variations</title>
<style>
body { margin: 0; padding: 32px; background: #245038; color: #f3f5ef; font: 15px/1.5 system-ui, sans-serif; }
h1, h2 { margin: 0; } h2 { margin-top: 36px; font-size: 24px; } .note { margin: 2px 0 14px; }
.pair { display: grid; grid-template-columns: repeat(2, 520px); gap: 20px; }
.col.light { color: #14180f; background: #f3f5ef; } .col.dark { color: #dcebe1; background: #15231b; }
.big { display: flex; justify-content: space-around; padding: 24px 16px 0; } .big .icon { width: 148px; }
.icon { display: block; height: auto; }
.card { padding: 20px 32px 24px; }
.card h3 { margin: 0 0 10px; font-size: 25px; color: #13693f; } .dark h3, .dark h4 { color: #a9dcc1 !important; }
.card ol { list-style: none; margin: 0; padding: 0; }
.card li { display: grid; grid-template-columns: 84px 1fr; gap: 18px; align-items: start; padding: 14px 0; border-top: 1px solid rgb(128 128 128 / .3); }
.card .icon { width: 84px; }
.card h4 { margin: 0 0 4px; font-size: 17px; color: #13693f; } .card p { margin: 0; font-size: 14px; }
</style></head><body>
<h1>Goal icons: six Bloom variations</h1>
<p class="note">Goal 1 fills the top left leaf, goal 2 the top right, goal 3 the bottom right. Large, then actual size in the notice.</p>
${rows}
</body></html>`;
const file = path.join(HERE, 'icons.html');
fs.writeFileSync(file, html);
fs.mkdirSync(path.join(HERE, 'out'), { recursive: true });
const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage({ viewport: { width: 1120, height: 900 } });
await page.goto(pathToFileURL(file).href);
for (const [key] of VARIANTS) await (await page.$(`#${key}`)).screenshot({ path: path.join(HERE, 'out', `icons-${key}.jpg`), quality: 88 });
await browser.close();
console.log('icons.html', fs.statSync(file).size, 'bytes');
