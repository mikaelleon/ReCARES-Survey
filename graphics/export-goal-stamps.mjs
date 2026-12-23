// Crops each rendered stamp layer to its alpha box and writes the 360 px wide webp the site serves.
import fs from 'fs';
import { createRequire } from 'module';
const require = createRequire('C:/Users/keoch/.claude/skills/charles-create-graphics/kit/print.mjs');
const { chromium } = require('playwright-core');
const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage();
fs.mkdirSync('public/images/stamps', { recursive: true });
for (const [dir, name] of [['goal-1-home', 'home'], ['goal-2-track', 'track'], ['goal-3-clear', 'clear'], ['goal-1-home-light', 'home-light'], ['goal-2-track-light', 'track-light'], ['goal-3-clear-light', 'clear-light']]) {
  const src = 'data:image/png;base64,' + fs.readFileSync(`graphics/goal-stamps/${dir}/out/layers/piece-stamp.png`, 'base64');
  const r = await page.evaluate(async (src) => {
    const img = new Image(); img.src = src; await img.decode();
    const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
    const g = c.getContext('2d'); g.drawImage(img, 0, 0);
    const a = g.getImageData(0, 0, c.width, c.height).data;
    let x0 = c.width, y0 = c.height, x1 = 0, y1 = 0;
    for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (a[(y * c.width + x) * 4 + 3] > 8) {
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
    }
    const w = 360, h = Math.round((y1 - y0 + 1) * w / (x1 - x0 + 1));
    const o = document.createElement('canvas'); o.width = w; o.height = h;
    const q = o.getContext('2d'); q.imageSmoothingQuality = 'high';
    q.drawImage(c, x0, y0, x1 - x0 + 1, y1 - y0 + 1, 0, 0, w, h);
    return { w, h, url: o.toDataURL('image/webp', 0.9) };
  }, src);
  fs.writeFileSync(`public/images/stamps/${name}.webp`, Buffer.from(r.url.split(',')[1], 'base64'));
  console.log(name, r.w, r.h);
}
await browser.close();
