// node graphics/backgrounds/check.mjs graphics/backgrounds/<variation>
// Screens light.svg and dark.svg as the landing page would show them at 1440 x 900:
// out/<theme>-stop<n>.jpg (nav, rail, notice stand-ins, controls on top) and out/<theme>-full.jpg (the whole panorama).
import fs from 'fs';
import path from 'path';
import { createRequire } from 'module';
const require = createRequire('C:/Users/keoch/.claude/skills/charles-create-graphics/kit/print.mjs');
const { chromium } = require('playwright-core');

const W = 5414, H = 844;
const STOPS = [
  { left: 0, notices: [[789, 26, 480, 567], [1381, 26, 560, 458]] },
  { left: 1325, notices: [[56, 26, 560, 458], [653, 26, 520, 639], [1381, 26, 874, 668]] },
  { left: 2650, notices: [[56, 26, 874, 668], [967, 26, 301, 399], [1380, 26, 540, 332]] },
  { left: 3974, notices: [[56, 26, 540, 332], [634, 26, 520, 630]] },
];
const THEMES = {
  light: { nav: '#13693f', rail: '#227e52', paper: '#f3f5ef', ink: '#13693f', btn: '#f3f5ef' },
  dark: { nav: '#1b3426', rail: '#2a4a36', paper: '#15231b', ink: '#a9dcc1', btn: '#15231b' },
};

const dir = path.resolve(process.argv[2]);
fs.mkdirSync(path.join(dir, 'out'), { recursive: true });
const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
for (const [theme, c] of Object.entries(THEMES)) {
  const file = path.join(dir, `${theme}.svg`);
  const uri = 'data:image/svg+xml;base64,' + fs.readFileSync(file).toString('base64');
  for (const [i, s] of STOPS.entries()) {
    const box = (x, y, w, h, extra) => `<div style="position:absolute;left:${x}px;top:${y}px;width:${w}px;height:${h}px;${extra}"></div>`;
    const notices = s.notices.map(([x, y, w, h]) =>
      box(x, y + 56, w, h, `background:${c.paper};box-shadow:0 8px 22px rgb(0 0 0/.3)`) +
      box(x + 36, y + 130, Math.min(w - 72, 320), 28, `background:${c.ink}`) +
      [0, 1, 2, 3].map((n) => box(x + 36, y + 184 + n * 30, w - 72 - n * 24, 10, `background:${c.ink};opacity:.35`)).join('')).join('');
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.setContent(`<body style="margin:0;overflow:hidden;width:1440px;height:900px;position:relative">
      <img src="${uri}" style="position:absolute;left:${-s.left}px;top:56px;width:${W}px;height:${H}px">
      ${box(0, 0, 1440, 56, `background:${c.nav}`)}${box(0, 56, 1440, 22, `background:${c.rail}`)}${notices}
      ${[[56, 56], [124, 180]].map(([x, w]) => box(x, 828, w, 56, `background:${c.btn};border-radius:4px`)).join('')}</body>`);
    await page.waitForFunction(() => document.images[0].complete);
    await page.screenshot({ path: path.join(dir, 'out', `${theme}-stop${i + 1}.jpg`), quality: 85 });
  }
  await page.setViewportSize({ width: 2707, height: 422 });
  await page.setContent(`<body style="margin:0"><img src="${uri}" style="width:2707px;height:422px;display:block">`);
  await page.waitForFunction(() => document.images[0].complete);
  await page.screenshot({ path: path.join(dir, 'out', `${theme}-full.jpg`), quality: 85 });
  console.log(theme, 'ok', fs.statSync(file).size, 'bytes');
}
await browser.close();
