// Three Neo-Swiss directions for the "Goals of this study" stamps, next to the current ones.
// Drawn for the size they are shown at (about 90px wide): no small type.
// node graphics/goal-stamps-v2/build-preview.mjs   -> preview.html and out/*.jpg
import fs from 'fs';
import os from 'os';
import path from 'path';
import { createRequire } from 'module';
import { fileURLToPath, pathToFileURL } from 'url';

const require = createRequire(path.join(os.homedir(), '.claude/skills/charles-create-graphics/kit/print.mjs'));
const { chromium } = require('playwright-core');
const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(HERE, '../..');
const b64 = (f) => fs.readFileSync(f).toString('base64');
const font = b64(path.join(os.homedir(), '.cache/charles-print/fonts/Archivo[wdth,wght].ttf'));

const ICONS = {
  home: '<path d="M266 112L414 204V410H340V246L266 200L192 246V410H118V204Z"/>',
  track: '<path d="M174 160H190V372H174Z"/><circle cx="182" cy="160" r="36"/><circle cx="182" cy="266" r="36"/><path fill-rule="evenodd" d="M182 336A36 36 0 1 1 182 408A36 36 0 1 1 182 336ZM182 356A16 16 0 1 0 182 388A16 16 0 1 0 182 356Z"/><path d="M248 142H404V178H248ZM248 248H376V284H248ZM248 354H340V390H248Z"/>',
  clear: '<path fill-rule="evenodd" d="M154 112H320L378 170V420H154ZM190 214H342V246H190ZM190 280H342V312H190ZM190 346H290V378H190Z"/>',
};
const GOALS = [
  { key: 'home', n: 1 },
  { key: 'track', n: 2 },
  { key: 'clear', n: 3 },
];

const C = { bone: '#F3F0E4', paper: '#E9E5D8', ink: '#14231B', emerald: '#1F7A4C', deep: '#0F2B1F', sage: '#A9CBB0', yellow: '#FFCB0A', yellowHi: '#FFE886', gold: '#E9C456' };
const THEMES = {
  light: { card: C.bone, ink: C.ink, field: [C.paper, C.sage, '#3F9871'], sun: [C.yellow, C.yellowHi], deep: C.deep, mid: C.emerald, accent: C.yellow },
  dark: { card: '#2C4A39', ink: '#EDE9DF', field: ['#0D1410', '#1B3A2C', '#2E6247'], sun: ['#EBCB68', '#8A7A36'], deep: '#08110C', mid: '#2E6247', accent: C.gold },
};

let uid = 0;
const grad = (id, stops, x2 = 0, y2 = 1) => `<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}">${stops.map((c, i) => `<stop offset="${i / (stops.length - 1)}" stop-color="${c}"/>`).join('')}</linearGradient>`;
const icon = (key, x, y, size, fill) => `<g transform="translate(${x} ${y}) scale(${size / 532})" fill="${fill}">${ICONS[key]}</g>`;

// A stamp is 360 x 540 with real perforation holes punched out of it.
function stamp(body, defs) {
  const id = `m${uid++}`, holes = [];
  for (let i = 0; i <= 10; i++) holes.push([i * 36, 0], [i * 36, 540]);
  for (let i = 1; i < 15; i++) holes.push([0, i * 36], [360, i * 36]);
  return `<svg class="stamp" viewBox="0 0 360 540" aria-hidden="true"><defs>${defs}<mask id="${id}"><rect width="360" height="540" fill="#fff"/>${holes.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="11"/>`).join('')}</mask></defs><g mask="url(#${id})">${body}<rect class="grain" width="360" height="540" fill="url(#grain)"/></g></svg>`;
}

// One leaf of the logo's clover (no letter): sharp at the centre (240,240), two round bumps outward.
const LEAF = 'M240 240H72C30 235 0 200 0 157C0 115 32 80 74 73C80 30 115 0 157 0C202 0 238 35 240 78Z';
// The whole mark, centred on (cx, cy). Colours run clockwise from top left; orange is left out.
const clover = (cx, cy, size, cols, gap = 16) => [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([sx, sy], i) =>
  `<path transform="translate(${cx} ${cy}) scale(${(sx * size) / (480 + gap)} ${(sy * size) / (480 + gap)}) translate(${-240 - gap / 2} ${-240 - gap / 2})" d="${LEAF}" fill="${cols[i]}"/>`).join('');
const marks = (t) => t === THEMES.light ? [C.emerald, C.yellow, '#4FA76B', C.deep] : ['#2F8A5B', C.gold, '#6FBF8A', '#EDE9DF'];

const DESIGNS = {
  // A. The yellow disc stays; the houses give way to the clover mark.
  mark(g, t) {
    const f = `f${uid}`, s = `s${uid}`;
    return stamp(`<rect width="360" height="540" fill="${t.card}"/>
<rect x="28" y="28" width="304" height="484" fill="url(#${f})"/>
<circle cx="180" cy="188" r="132" fill="url(#${s})"/>
${icon(g.key, 62, 70, 236, C.ink)}
${clover(180, 418, 140, [t.accent, '#F3F0E4', t.accent, '#F3F0E4'])}`, grad(f, [t.field[0], t.field[1], t.deep]) + grad(s, t.sun));
  },
  // B. A row of logo leaves where the houses stood, like a hedge on the horizon.
  garden(g, t) {
    const f = `f${uid}`, s = `s${uid}`, k = `k${uid}`;
    const cols = marks(t);
    const hedge = [0, 1, 2, 3].map((i) => {
      const x = 28 + i * 76;
      return `<path transform="translate(${x + (i % 2 ? 76 : 0)} 328) scale(${(i % 2 ? -76 : 76) / 240} ${92 / 240})" d="${LEAF}" fill="${i % 2 ? cols[0] : t.deep}"/>`;
    }).join('');
    return stamp(`<rect width="360" height="540" fill="${t.card}"/>
<clipPath id="${k}"><rect x="28" y="28" width="304" height="484"/></clipPath>
<g clip-path="url(#${k})"><rect x="28" y="28" width="304" height="484" fill="url(#${f})"/>
<circle cx="180" cy="220" r="134" fill="url(#${s})"/>
${icon(g.key, 60, 100, 240, C.ink)}
${hedge}
<rect x="28" y="420" width="304" height="10" fill="${t.accent}"/>
<rect x="28" y="430" width="304" height="82" fill="${t.deep}"/></g>`, grad(f, t.field) + grad(s, t.sun));
  },
  // C. The mark itself is the stamp: four large leaves with the goal icon on a disc in the middle.
  bloom(g, t) {
    const f = `f${uid}`, s = `s${uid}`;
    return stamp(`<rect width="360" height="540" fill="${t.card}"/>
<rect x="28" y="28" width="304" height="484" fill="url(#${f})"/>
${clover(180, 270, 292, marks(t).map((c, i) => (i === 1 ? t.accent : c)), 20)}
<circle cx="180" cy="270" r="104" fill="url(#${s})" stroke="${t.card}" stroke-width="12"/>
${icon(g.key, 82, 172, 196, C.ink)}`, grad(f, t === THEMES.light ? [C.paper, C.sage] : [t.field[1], t.deep]) + grad(s, t.sun));
  },
};

const TITLES = [
  ['Services without a trip to the office', 'Residents, including those with disabilities or limited mobility, could request documents and get help online without going in person.'],
  ['Know where your request stands', 'You could see the steps for each request, the usual waiting time, and where yours is now, without asking at the office.'],
  ['Clearer notices and simpler forms', 'Announcements, closures, and forms would be easier to find, understand, and complete, for owners and tenants alike.'],
];
const current = (g, theme) => `<img class="stamp" alt="" src="data:image/webp;base64,${b64(path.join(ROOT, 'public/images/stamps', `${g.key}${theme === 'light' ? '-light' : ''}.webp`))}">`;
const card = (art, theme) => `<section class="card ${theme}"><h3>Goals of this study</h3><ol>${GOALS.map((g, i) => `<li>${art(g)}<div><h4>${TITLES[i][0]}</h4><p>${TITLES[i][1]}</p></div></li>`).join('')}</ol></section>`;
const OPTIONS = [
  ['mark', 'A. Mark', 'Yellow disc and icon, clover mark underneath.'],
  ['garden', 'B. Leaf horizon', 'Closest to the Horizon layout: logo leaves replace the houses.'],
  ['bloom', 'C. Bloom', 'The logo shape is the whole stamp, icon in the centre.'],
  ['current', 'Current', 'What is on the site now.'],
];
const rows = OPTIONS.map(([key, name, note]) => `<article><h2>${name}</h2><p class="note">${note}</p>${['light', 'dark'].map((theme) => {
  const art = (g) => (key === 'current' ? current(g, theme) : DESIGNS[key](g, THEMES[theme]));
  return `<div class="row ${theme}"><div class="big">${GOALS.map(art).join('')}</div>${card(art, theme)}</div>`;
}).join('')}</article>`).join('');

const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
const grain = await page.evaluate(() => {
  const c = document.createElement('canvas');
  c.width = c.height = 180;
  const g = c.getContext('2d'), d = g.createImageData(180, 180);
  let seed = 11;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < d.data.length; i += 4) {
    const v = 128 + (rand() + rand() - 1) * 120;
    d.data.set([v, v, v, 255], i);
  }
  g.putImageData(d, 0, 0);
  return c.toDataURL('image/png');
});

const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>ReCARES goal stamps: Neo-Swiss options</title>
<style>
@font-face { font-family: 'NS Grot'; src: url(data:font/ttf;base64,${font}); font-weight: 100 900; font-stretch: 62% 125%; }
body { margin: 0; padding: 32px; background: #245038; color: #f3f5ef; font: 15px/1.5 system-ui, sans-serif; }
h1, h2 { margin: 0; font-family: 'NS Grot', sans-serif; } h2 { margin-top: 40px; font-size: 26px; } .note { margin: 2px 0 14px; }
.row { display: flex; flex-wrap: wrap; gap: 24px; align-items: flex-start; padding: 20px; margin-bottom: 12px; border-radius: 6px; }
.row.light { background: #dfe0cc; } .row.dark { background: #0d1410; }
.big { display: flex; gap: 16px; } .big .stamp { width: 180px; }
.stamp { display: block; height: auto; filter: drop-shadow(0 3px 6px rgb(0 0 0 / .28)); }
.grain { mix-blend-mode: overlay; opacity: .5; pointer-events: none; }
.card { box-sizing: border-box; width: 520px; padding: 28px 40px; background: #f3f5ef; color: #14180f; }
.card.dark { background: #15231b; color: #dcebe1; }
.card h3 { margin: 0 0 16px; font-size: 27px; color: #13693f; } .card.dark h3, .card.dark h4 { color: #a9dcc1; }
.card ol { list-style: none; margin: 0; padding: 0; }
.card li { display: grid; grid-template-columns: 88px 1fr; gap: 16px; padding: 14px 0; border-top: 1px solid rgb(128 128 128 / .35); }
.card .stamp { width: 88px; }
.card h4 { margin: 0 0 4px; font-size: 17px; color: #13693f; } .card p { margin: 0; font-size: 14px; }
</style></head><body>
<svg width="0" height="0" style="position:absolute"><defs><pattern id="grain" width="180" height="180" patternUnits="userSpaceOnUse"><image href="${grain}" width="180" height="180"/></pattern></defs></svg>
<h1>Goal stamps: icon-only options</h1>
<p class="note">Left: enlarged. Right: actual size inside the goals notice. Light and dark for each.</p>
${rows}
</body></html>`;
const file = path.join(HERE, 'preview.html');
fs.writeFileSync(file, html);
fs.mkdirSync(path.join(HERE, 'out'), { recursive: true });
await page.goto(pathToFileURL(file).href);
await page.evaluate(() => document.fonts.ready);
const arts = await page.$$('article');
for (let i = 0; i < arts.length; i++) await arts[i].screenshot({ path: path.join(HERE, 'out', `${OPTIONS[i][0]}.jpg`), quality: 88 });
await browser.close();
console.log('preview.html', fs.statSync(file).size, 'bytes');
