// Snapshots the running landing page into one self-contained preview.html with the Neo-Swiss
// background swapped in (toggle: light/dark, new/current), then screenshots every stop into out/.
// node graphics/backgrounds/v6-neoswiss/build-preview.mjs http://localhost:3001
import fs from 'fs';
import os from 'os';
import path from 'path';
import { createRequire } from 'module';
import { fileURLToPath, pathToFileURL } from 'url';
import { svg } from './gen.mjs';

const require = createRequire(path.join(os.homedir(), '.claude/skills/charles-create-graphics/kit/print.mjs'));
const { chromium } = require('playwright-core');
const HERE = path.dirname(fileURLToPath(import.meta.url));
const URL_ = process.argv[2] || 'http://localhost:3000';

const font = (file, family, extra) => `@font-face{font-family:'${family}';src:url(data:font/ttf;base64,${fs.readFileSync(path.join(os.homedir(), '.cache/charles-print/fonts', file)).toString('base64')});${extra}}`;
const fonts = font('Archivo[wdth,wght].ttf', 'NS Grot', 'font-weight:100 900;font-stretch:62% 125%') +
  font('JetBrainsMono[wght].ttf', 'NS Mono', 'font-weight:100 800');

const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await page.goto(URL_, { waitUntil: 'load', timeout: 120000 });
await page.waitForSelector('.stage__scene', { state: 'attached' });
await page.waitForTimeout(5000);

// Film grain: one 300px tile of mid-grey noise, laid over the scene with overlay blending.
const grain = await page.evaluate(() => {
  const c = document.createElement('canvas');
  c.width = c.height = 300;
  const g = c.getContext('2d'), d = g.createImageData(300, 300);
  let seed = 7;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < d.data.length; i += 4) {
    const v = 128 + (rand() + rand() - 1) * 120;
    d.data.set([v, v, v, 255], i);
  }
  g.putImageData(d, 0, 0);
  return c.toDataURL('image/png');
});

const shot = await page.evaluate(async () => {
  const cache = new Map();
  const data = async (u) => {
    if (!cache.has(u)) {
      cache.set(u, fetch(u).then((r) => (r.ok ? r.blob() : null)).then((b) => b && new Promise((res) => {
        const fr = new FileReader();
        fr.onload = () => res(fr.result);
        fr.readAsDataURL(b);
      })).catch(() => null));
    }
    return cache.get(u);
  };
  let css = '';
  for (const sheet of document.styleSheets) {
    let rules;
    try { rules = sheet.cssRules; } catch { continue; }
    let text = [...rules].map((r) => r.cssText).join('\n');
    const base = sheet.href || location.href;
    const urls = [...new Set([...text.matchAll(/url\(["']?(?!data:)([^"')]+)["']?\)/g)].map((m) => m[1]))];
    for (const u of urls) {
      const d = await data(new URL(u, base).href);
      if (d) text = text.split(`url("${u}")`).join(`url("${d}")`).split(`url('${u}')`).join(`url("${d}")`).split(`url(${u})`).join(`url("${d}")`);
    }
    css += text + '\n';
  }
  const body = document.body.cloneNode(true);
  body.querySelectorAll('script,nextjs-portal,noscript,.stage__photo picture').forEach((e) => e.remove());
  body.querySelectorAll('[inert]').forEach((e) => e.removeAttribute('inert'));
  for (const img of body.querySelectorAll('img')) {
    const d = await data(new URL(img.getAttribute('src'), location.href).href);
    if (d) img.src = d;
    img.removeAttribute('srcset');
    img.removeAttribute('loading');
  }
  const attrs = (el) => [...el.attributes].map((a) => `${a.name}="${a.value.replace(/"/g, '&quot;')}"`).join(' ');
  return { css, body: body.innerHTML, html: attrs(document.documentElement), bodyAttrs: attrs(document.body) };
});

const script = `
const root = document.documentElement, scene = document.querySelector('.stage__scene'), track = document.querySelector('.stage__track');
let theme = new URLSearchParams(location.search).get('theme') || 'light', look = 'new', stop = 0;
function paint() {
  root.dataset.theme = theme;
  root.style.colorScheme = theme;
  scene.classList.toggle('ns', look === 'new');
  document.querySelectorAll('[data-pv]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.pv === theme || b.dataset.pv === look)));
}
let panels = [];
function findStops() {
  panels = [...document.querySelectorAll('[data-stop]')].filter((el) => {
    const s = getComputedStyle(el);
    return s.display !== 'contents' && !s.scrollSnapAlign.startsWith('none');
  });
}
// Each stop numeral goes in the biggest clear spot of its own window: never on a card, never cut by
// the edge of a neighbouring window. Discs are avoided too, unless nothing else fits.
function placeNumbers() {
  findStops();
  scene.querySelectorAll('.ns-num').forEach((e) => e.remove());
  if (look !== 'new') return;
  const o = scene.getBoundingClientRect(), view = track.clientWidth, max = track.scrollWidth - view;
  const lefts = panels.map((p) => Math.min(p.offsetLeft, max));
  const rel = (el, m) => { const r = el.getBoundingClientRect(); return [r.left - o.left - m, r.top - o.top - m, r.right - o.left + m, r.bottom - o.top + m]; };
  const scale = Math.max(o.width / 5414, o.height / 844), floor = o.height - (844 - 615) * scale;
  const cards = [...document.querySelectorAll('.stage__wrap .notice')].map((n) => rel(n, 24));
  const discs = [...scene.querySelectorAll('svg.ns-' + theme + ' .sun')].map((n) => rel(n, 12));
  const hit = (a, list) => list.some((c) => a[0] < c[2] && a[2] > c[0] && a[1] < c[3] && a[3] > c[1]);
  lefts.forEach((left, i) => {
    const block = document.createElement('div');
    block.className = 'ns-num';
    block.innerHTML = '<b>' + String(i + 1).padStart(2, '0') + '</b>' + (i ? '' : '<span>CAMELLA HOMES LIPA<br>LIPA CITY, BATANGAS</span>');
    scene.append(block);
    const find = (obstacles, low = floor) => {
      for (let size = 216; size >= 64; size -= 4) {
        block.style.fontSize = size + 'px';
        const w = block.offsetWidth, h = block.offsetHeight;
        for (let y = 48; y + h <= low; y += 8) {
          for (let x = left + 40; x + w <= left + view - 32; x += 8) {
            const cut = lefts.some((l, j) => j !== i && x < l + view && x + w > l && !(x >= l && x + w <= l + view));
            if (!cut && !hit([x, y, x + w, y + h], obstacles)) return [x, y];
          }
        }
      }
    };
    const at = find([...cards, ...discs]) || find(cards) || find(cards, o.height - (844 - 700) * scale);
    if (at) { block.style.left = at[0] + 'px'; block.style.top = at[1] + 'px'; }
    else block.remove();
  });
}
function go(i) {
  stop = Math.max(0, Math.min(panels.length - 1, i));
  track.scrollTo({ left: panels[stop].offsetLeft, behavior: 'smooth' });
  document.querySelectorAll('.stage__ticks i').forEach((t, n) => (t.dataset.on = String(n === stop)));
  const next = document.querySelector('.stage__btn:not(.stage__btn--icon) span');
  if (next) next.textContent = stop === panels.length - 1 ? 'Back to start' : 'Next: ' + panels[stop + 1].dataset.label;
}
document.addEventListener('click', (e) => {
  const pv = e.target.closest('[data-pv]')?.dataset.pv;
  if (pv === 'light' || pv === 'dark') theme = pv;
  else if (pv === 'new' || pv === 'old') look = pv;
  else if (pv === 'prev') go(stop - 1);
  else if (pv === 'next') go(stop + 1);
  else if (e.target.closest('.stage__btn')) go(e.target.closest('.stage__btn--icon') ? stop - 1 : (stop + 1) % panels.length);
  if (e.target.closest('a')) e.preventDefault();
  paint();
  if (pv) placeNumbers();
});
addEventListener('resize', () => setTimeout(() => { placeNumbers(); go(stop); }, 200));
addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') go(stop + 1); if (e.key === 'ArrowLeft') go(stop - 1); });
paint();
document.fonts.load("900 100px 'NS Grot'").then(() => document.fonts.ready).then(placeNumbers);
`;

const extra = `
.ns { background-image: none !important; }
.stage__scene > svg { display: none; position: absolute; inset: 0; }
.ns > svg.ns-light, [data-theme='dark'] .ns > svg.ns-dark { display: block; }
[data-theme='dark'] .ns > svg.ns-light { display: none; }
.ns::after { content: ''; position: absolute; inset: 0; background: url(${grain}); mix-blend-mode: overlay; opacity: .62; }
[data-theme='dark'] .ns::after { opacity: .42; }
.ns-num { position: absolute; width: max-content; color: #14231B; }
.ns-num b { display: block; font: 900 1em/0.74 'NS Grot', sans-serif; font-stretch: 125%; letter-spacing: -0.045em; padding-right: 0.045em; }
.ns-num span { display: block; margin-top: 22px; font: 600 14px/20px 'NS Mono', monospace; letter-spacing: 0.09em; white-space: nowrap; }
.ns-num span::before { content: ''; display: block; width: 28px; height: 4px; margin-bottom: 8px; background: #FFCB0A; }
[data-theme='dark'] .ns-num { color: #EDE9DF; }
[data-theme='dark'] .ns-num span::before { background: #E9C456; }
.pv { position: fixed; z-index: 999; right: 16px; bottom: 16px; display: flex; gap: 10px; font: 600 12px/1 system-ui, sans-serif; }
.pv div { display: flex; background: #111; border-radius: 6px; padding: 3px; box-shadow: 0 6px 20px rgb(0 0 0 / .35); }
.pv button { all: unset; cursor: pointer; color: #ddd; padding: 9px 12px; border-radius: 4px; }
.pv button:focus-visible { outline: 2px solid #ffd83d; }
.pv button[aria-pressed='true'] { background: #eee; color: #111; }
`;

const controls = `<div class="pv" aria-label="Preview controls">
<div><button data-pv="light">Light</button><button data-pv="dark">Dark</button></div>
<div><button data-pv="new">Neo-Swiss</button><button data-pv="old">Current</button></div>
<div><button data-pv="prev" aria-label="Previous stop">&larr;</button><button data-pv="next" aria-label="Next stop">&rarr;</button></div>
</div>`;

const tag = (theme) => svg(theme).replace('<svg ', `<svg class="ns-${theme}" aria-hidden="true" `);
const body = shot.body.replace(/(<div class="stage__scene"[^>]*>)(<\/div>)/, (_, a, b) => a + tag('light') + tag('dark') + b);
if (body === shot.body) throw new Error('.stage__scene not found in the snapshot');
const html = `<!doctype html><html ${shot.html}><head><meta charset="utf-8"><title>ReCARES landing: Neo-Swiss background preview</title>
<style>${shot.css}</style><style>${fonts}${extra}</style></head><body ${shot.bodyAttrs}>${body}${controls}<script>${script}</script></body></html>`;
const file = path.join(HERE, 'preview.html');
fs.writeFileSync(file, html);

fs.mkdirSync(path.join(HERE, 'out'), { recursive: true });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
for (const [width, height] of [[1440, 900], [1280, 800], [1920, 1080]]) for (const theme of ['light', 'dark']) {
  await page.setViewportSize({ width, height });
  await page.goto(pathToFileURL(file).href + `?theme=${theme}`);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(600);
  const count = await page.evaluate(() => panels.length);
  console.log(width, theme, 'stops', count, 'numbers', await page.evaluate(() => [...document.querySelectorAll('.ns-num')].map((n) => n.textContent.slice(0, 2) + '@' + n.style.fontSize).join(' ')));
  for (let i = 0; i < count; i++) {
    if (i) await page.click('[data-pv="next"]');
    await page.waitForTimeout(900);
    await page.screenshot({ path: path.join(HERE, 'out', `${theme}-${width}-stop${i + 1}.jpg`), quality: 85 });
  }
}
await browser.close();
console.log('preview.html', fs.statSync(file).size, 'bytes; page errors:', errors.length ? errors : 'none');
