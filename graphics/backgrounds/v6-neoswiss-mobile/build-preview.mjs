// Phone preview of the Neo-Swiss landing page. Snapshots the running page at 390px into one
// self-contained preview.html (phone frame + toggles), then screenshots the whole scroll into out/.
// node graphics/backgrounds/v6-neoswiss-mobile/build-preview.mjs http://localhost:3001
import fs from 'fs';
import os from 'os';
import path from 'path';
import { createRequire } from 'module';
import { fileURLToPath, pathToFileURL } from 'url';

const require = createRequire(path.join(os.homedir(), '.claude/skills/charles-create-graphics/kit/print.mjs'));
const { chromium } = require('playwright-core');
const HERE = path.dirname(fileURLToPath(import.meta.url));
const URL_ = process.argv[2] || 'http://localhost:3000';

const font = (file, family, extra) => `@font-face{font-family:'${family}';src:url(data:font/ttf;base64,${fs.readFileSync(path.join(os.homedir(), '.cache/charles-print/fonts', file)).toString('base64')});${extra}}`;
const fonts = font('Archivo[wdth,wght].ttf', 'NS Grot', 'font-weight:100 900;font-stretch:62% 125%') +
  font('JetBrainsMono[wght].ttf', 'NS Mono', 'font-weight:100 800');

const browser = await chromium.launch({ channel: 'chrome' });
const phone = await browser.newPage({ viewport: { width: 390, height: 844 } });
for (let attempt = 1; ; attempt++) {
  try {
    await phone.goto(URL_, { waitUntil: 'load', timeout: 120000 });
    await phone.waitForSelector('.stage__wrap .notice', { state: 'attached', timeout: 30000 });
    break;
  } catch (e) {
    if (attempt === 5) throw e;
    await phone.waitForTimeout(8000);
  }
}
await phone.waitForTimeout(5000);

const grain = await phone.evaluate(() => {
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

const shot = await phone.evaluate(async () => {
  const cache = new Map();
  const data = (u) => {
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
    // The desktop drawing is never seen at phone width, so its url() stays as it is.
    const urls = [...new Set([...text.matchAll(/url\(["']?(?!data:)([^"')]+)["']?\)/g)].map((m) => m[1]))].filter((u) => !u.includes('/images/landing/'));
    for (const u of urls) {
      const d = await data(new URL(u, base).href);
      if (d) text = text.split(`url("${u}")`).join(`url("${d}")`).split(`url('${u}')`).join(`url("${d}")`).split(`url(${u})`).join(`url("${d}")`);
    }
    css += text + '\n';
  }
  const body = document.body.cloneNode(true);
  body.querySelectorAll('script,nextjs-portal,noscript,.stage__scene > *').forEach((e) => e.remove());
  body.querySelectorAll('[inert]').forEach((e) => e.removeAttribute('inert'));
  for (const pic of body.querySelectorAll('.stage__photo picture')) {
    const name = pic.dataset.shot;
    if (name !== 'day' && name !== 'night') { pic.remove(); continue; }
    const img = pic.querySelector('img');
    pic.querySelectorAll('source').forEach((s) => s.remove());
    img.setAttribute('src', `/images/hero/${name}-1024.webp`);
  }
  for (const img of body.querySelectorAll('img')) {
    const d = await data(new URL(img.getAttribute('src'), location.href).href);
    if (d) img.src = d;
    img.removeAttribute('srcset');
    img.removeAttribute('loading');
  }
  const attrs = (el) => [...el.attributes].map((a) => `${a.name}="${a.value.replace(/"/g, '&quot;')}"`).join(' ');
  return { css, body: body.innerHTML, html: attrs(document.documentElement), bodyAttrs: attrs(document.body) };
});

// Runs inside the phone frame.
function inner() {
  const root = document.documentElement;
  const T = {
    light: { sky: ['#E9E5D8', '#DEE0CC', '#A9CBB0', '#3F9871'], far: '#4C9A75', near: '#123A29', tree: '#1F6B48', ground: '#0F2B1F', kerb: '#FFCB0A', door: '#BFD6C2', lit: '#FFCB0A', sun: ['#F6B900', '#FFD426', '#FFE886'], glow: '#FFE16B', glowOp: 0.55 },
    dark: { sky: ['#0D1410', '#122019', '#1B3A2C', '#2E6247'], far: '#224634', near: '#08110C', tree: '#10291C', ground: '#08110C', kerb: '#C9A43E', door: '#1E3D2D', lit: '#E9C456', sun: ['#EBCB68', '#BFA04A', '#6E6A35'], glow: '#A8913C', glowOp: 0.3 },
  };
  const LOBE_A = 'M0 0H266C413 0 532 119 532 266V532H266C119 532 0 413 0 266Z';
  const LOBE_B = 'M532 0V266C532 413 413 532 266 532H0V266C0 119 119 0 266 0Z';
  let theme = 'light', look = 'drawn', uid = 0;

  function house(x, base, w, h, t, lit) {
    const top = base - h, cx = x + w / 2, rise = w * 0.31, leg = w * 0.25, inTop = top + leg * 1.15, inEave = inTop + (cx - x - leg) * 0.62;
    return `<path d="M${x + leg} ${base}V${inEave}L${cx} ${inTop}L${x + w - leg} ${inEave}V${base}Z" fill="${lit ? t.lit : t.door}"/><path d="M${x} ${base}V${top + rise}L${cx} ${top}L${x + w} ${top + rise}V${base}H${x + w - leg}V${inEave}L${cx} ${inTop}L${x + leg} ${inEave}V${base}Z" fill="${t.near}"/>`;
  }
  const gable = (x, base, w, h) => `M${x} ${base}V${base - h + w * 0.31}L${x + w / 2} ${base - h}L${x + w} ${base - h + w * 0.31}V${base}Z`;
  const tree = (x, base, a, trunk, lobe, t) => `<path d="M${x + a / 2 - 3} ${base - trunk - a / 2}h6V${base}h-6Z" fill="${t.near}"/><path transform="translate(${x} ${base - trunk - a}) scale(${a / 532})" d="${lobe}" fill="${t.tree}"/>`;

  // W x H, horizon at B, one disc, houses from x = from.
  function scene(W, H, B, disc, from, k) {
    const t = T[theme], id = 'n' + ++uid;
    let far = '', near = '';
    for (let x = from - 10, i = 0; x < W; x += 64 * k, i++) {
      const h = [74, 108, 66, 92, 58][i % 5] * k;
      far += i % 2 ? `<rect x="${x + 8}" y="${B - h}" width="${38 * k}" height="${h + 20}" rx="${19 * k}" fill="${t.far}"/>` : `<path d="${gable(x, B, 68 * k, h)}" fill="${t.far}"/>`;
    }
    const kit = [['h', 58, 54, 0], ['a', 40, 22], ['h', 76, 72, 1], ['b', 46, 26], ['h', 62, 58, 0], ['a', 36, 20], ['h', 70, 64, 1]];
    for (let x = from, i = 0; x < W; i++) {
      const [type, a, b, lit] = kit[i % kit.length];
      near += type === 'h' ? house(x, B, a * k, b * k, t, lit) : tree(x, B, a * k, b * k, type === 'a' ? LOBE_A : LOBE_B, t);
      x += (a + 10) * k;
    }
    const [cx, cy, r] = disc;
    return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" aria-hidden="true"><defs>
<linearGradient id="${id}s" x1="0" y1="0" x2="0" y2="${B}" gradientUnits="userSpaceOnUse">${t.sky.map((c, i) => `<stop offset="${[0, 0.34, 0.66, 1][i]}" stop-color="${c}"/>`).join('')}</linearGradient>
<linearGradient id="${id}d" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${t.sun[0]}"/><stop offset=".48" stop-color="${t.sun[1]}"/><stop offset=".8" stop-color="${t.sun[2]}"/><stop offset="1" stop-color="${t.sun[2]}" stop-opacity="0"/></linearGradient>
<radialGradient id="${id}g"><stop offset="0" stop-color="${t.glow}" stop-opacity="${t.glowOp}"/><stop offset="1" stop-color="${t.glow}" stop-opacity="0"/></radialGradient></defs>
<rect width="${W}" height="${H}" fill="url(#${id}s)"/><circle cx="${cx}" cy="${cy}" r="${r * 2.1}" fill="url(#${id}g)"/><circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#${id}d)"/>
${far}${near}<rect y="${B}" width="${W}" height="${H - B}" fill="${t.ground}"/><rect y="${B}" width="${W}" height="3" fill="${t.kerb}"/></svg>`;
  }

  const make = (cls, html) => { const e = document.createElement('div'); e.className = cls; e.innerHTML = html; return e; };

  function draw() {
    root.dataset.theme = theme;
    root.style.colorScheme = theme;
    root.dataset.look = look;
    document.querySelectorAll('.ns-el').forEach((e) => e.remove());
    if (look === 'current') return;
    const hero = document.querySelector('.stage__cell[data-label="Survey"]');
    const W = hero.clientWidth, H = hero.offsetHeight;
    // The horizon sits just above the eyebrow line, wherever this screen puts it.
    const B = Math.round(hero.querySelector('.notice__eyebrow').getBoundingClientRect().top - hero.getBoundingClientRect().top - 26);
    const art = make('ns-el ns-hero', look === 'drawn' ? scene(W, H + 40, B, [W * 0.74, B - W * 0.2 - 10, W * 0.2], 4, Math.max(0.5, Math.min(1, (B - 212) / 72))) : '<i class="ns-disc"></i>');
    hero.prepend(art);
    hero.append(make('ns-el ns-num ns-num--hero', '<b>01</b><span>CAMELLA HOMES LIPA<br>LIPA CITY, BATANGAS</span>'));
    ['About', 'FAQ', 'Contact'].forEach((label, i) => {
      const cell = document.querySelector(`.stage__cell[data-label="${label}"]`);
      const disc = [[W - 78, 92, 50], [W - 108, 118, 58], [W - 66, 70, 44]][i];
      cell.before(make('ns-el ns-band', scene(W, 176, 150, disc, 196, 0.72) + `<div class="ns-num"><b>0${i + 2}</b></div>`));
    });
  }
  const set = (next) => { ({ theme = theme, look = look } = next); draw(); };
  addEventListener('message', (e) => set(e.data));
  addEventListener('resize', () => setTimeout(draw, 100));
  document.addEventListener('click', (e) => {
    if (e.target.closest('button[aria-label$="mode"]')) {
      set({ theme: theme === 'light' ? 'dark' : 'light' });
      parent.postMessage({ theme }, '*');
    }
    if (e.target.closest('a')) e.preventDefault();
  });
  document.addEventListener('submit', (e) => e.preventDefault());
  document.fonts.ready.then(() => { draw(); parent.postMessage({ ready: true }, '*'); });
}

const extra = `
.ns-el { pointer-events: none; }
html[data-look='drawn'] .stage .hero-notice { background: none; }
html[data-look='photo'] .ns-hero { z-index: 1; }
html:not([data-look='current']) .stage__cell[data-label='Survey'] { position: relative; isolation: isolate; }
.ns-hero { position: absolute; inset: 0 0 -40px; z-index: -1; }
.ns-hero svg, .ns-band svg { display: block; }
.ns-hero::after, .ns-band::after { content: ''; position: absolute; inset: 0; background: url(${grain}); mix-blend-mode: overlay; opacity: .62; }
[data-theme='dark'] .ns-hero::after, [data-theme='dark'] .ns-band::after { opacity: .42; }
.ns-band { position: relative; height: 176px; overflow: hidden; }
.ns-num { position: absolute; z-index: 1; left: 20px; bottom: 27px; color: #14231B; }
.ns-num b { display: block; font: 900 104px/0.74 'NS Grot', sans-serif; font-stretch: 125%; letter-spacing: -0.045em; }
.ns-num--hero { top: 28px; bottom: auto; }
.ns-num--hero b { font-size: 112px; }
.ns-num span { display: block; margin-top: 20px; font: 600 12px/18px 'NS Mono', monospace; letter-spacing: 0.09em; }
.ns-num span::before { content: ''; display: block; width: 28px; height: 4px; margin-bottom: 8px; background: #FFCB0A; }
[data-theme='dark'] .ns-num { color: #EDE9DF; }
[data-theme='dark'] .ns-num span::before { background: #E9C456; }
html[data-look='drawn'] .stage__photo, html[data-look='drawn'] .stage::after { display: none; }
html[data-look='drawn'] .stage { background: #0F2B1F; }
html[data-theme='dark'][data-look='drawn'] .stage { background: #08110C; }
/* Graded court: two inks (emerald shadows, paper lights) under grain, with the yellow disc. */
html[data-look='photo'] .stage__photo img { filter: grayscale(1) contrast(1.2) brightness(1.05); }
html[data-look='photo'] .stage__photo::before { content: ''; position: absolute; inset: 0; z-index: 1; background: #1F7A52; mix-blend-mode: color; }
html[data-look='photo'] .stage__photo::after { content: ''; position: absolute; inset: 0; z-index: 1; background: url(${grain}); mix-blend-mode: overlay; opacity: .7; }
html[data-look='photo'] .ns-hero::after { display: none; }
html[data-look='photo'] .ns-num--hero { color: #EDE9DF; text-shadow: 0 2px 18px rgb(4 18 10 / .5); }
.ns-disc { position: absolute; right: 22px; top: 150px; width: 34vw; height: 34vw; border-radius: 50%; background: linear-gradient(#F6B900, #FFD426 48%, #FFE886 78%, transparent); }
[data-theme='dark'] .ns-disc { background: linear-gradient(#EBCB68, #BFA04A 48%, rgb(110 106 53 / .6) 78%, transparent); }
html { scrollbar-width: none; }
`;

const innerHtml = `<!doctype html><html ${shot.html}><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<style>${shot.css}</style><style>${fonts}${extra}</style></head><body ${shot.bodyAttrs}>${shot.body}<script>(${inner})();</script></body></html>`;

const outer = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>ReCARES phone: Neo-Swiss preview</title><style>
body { margin: 0; min-height: 100vh; display: flex; flex-direction: column; align-items: center; gap: 16px; padding: 16px; box-sizing: border-box; background: #2b2f2d; font: 600 13px/1 system-ui, sans-serif; }
.pv { display: flex; flex-wrap: wrap; justify-content: center; gap: 10px; }
.pv div { display: flex; background: #111; border-radius: 6px; padding: 3px; }
.pv button { all: unset; cursor: pointer; color: #ddd; padding: 9px 12px; border-radius: 4px; }
.pv button:focus-visible { outline: 2px solid #ffd83d; }
.pv button[aria-pressed='true'] { background: #eee; color: #111; }
iframe { border: 10px solid #0b0b0b; border-radius: 38px; background: #000; flex: none; }
</style></head><body>
<div class="pv">
<div><button data-k="theme" data-v="light">Light</button><button data-k="theme" data-v="dark">Dark</button></div>
<div><button data-k="look" data-v="drawn">Neo-Swiss drawn</button><button data-k="look" data-v="photo">Neo-Swiss photo</button><button data-k="look" data-v="current">Current</button></div>
<div><button data-k="size" data-v="390">390 x 844</button><button data-k="size" data-v="360">360 x 740</button></div>
</div>
<iframe title="Phone preview" srcdoc="${innerHtml.replace(/&/g, '&amp;').replace(/"/g, '&quot;')}"></iframe>
<script>
const q = new URLSearchParams(location.search), frame = document.querySelector('iframe');
const state = { theme: q.get('theme') || 'light', look: q.get('look') || 'drawn', size: q.get('size') || '390' };
function paint() {
  frame.width = state.size; frame.height = state.size === '360' ? 740 : 844;
  document.querySelectorAll('[data-k]').forEach((b) => b.setAttribute('aria-pressed', String(state[b.dataset.k] === b.dataset.v)));
  frame.contentWindow.postMessage({ theme: state.theme, look: state.look }, '*');
}
document.addEventListener('click', (e) => { const b = e.target.closest('[data-k]'); if (b) { state[b.dataset.k] = b.dataset.v; paint(); } });
addEventListener('message', (e) => { if (e.data.ready) { paint(); document.body.dataset.ready = '1'; } else if (e.data.theme) { state.theme = e.data.theme; paint(); } });
paint();
</script></body></html>`;

const file = path.join(HERE, 'preview.html');
fs.writeFileSync(file, outer);

// Screenshots: scroll the phone a screen at a time and set the screens side by side.
const out = path.join(HERE, 'out');
fs.mkdirSync(out, { recursive: true });
const page = await browser.newPage({ viewport: { width: 900, height: 1000 } });
const sheet = await browser.newPage({ viewport: { width: 1600, height: 900 } });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
for (const [size, look] of [['390', 'drawn'], ['360', 'drawn'], ['390', 'photo']]) for (const theme of ['light', 'dark']) {
  await page.goto(pathToFileURL(file).href + `?theme=${theme}&look=${look}&size=${size}`);
  await page.waitForSelector('body[data-ready]', { timeout: 60000 });
  await page.waitForTimeout(800);
  const frame = await (await page.$('iframe')).contentFrame();
  const { total, view } = await frame.evaluate(() => ({ total: document.documentElement.scrollHeight, view: innerHeight }));
  const shots = [];
  for (let y = 0; ; y += view - 56) {
    await frame.evaluate((top) => scrollTo({ top, behavior: 'instant' }), Math.min(y, total - view));
    await page.waitForTimeout(250);
    shots.push((await (await page.$('iframe')).screenshot({ type: 'jpeg', quality: 85 })).toString('base64'));
    if (y >= total - view || (look === 'photo' && y > 0)) break;
  }
  await sheet.setContent(`<body style="margin:0;background:#c00;display:flex;flex-wrap:wrap;align-items:flex-start;gap:6px;width:1600px">${shots.map((s) => `<img style="width:${(1600 - 30) / 6}px" src="data:image/jpeg;base64,${s}">`).join('')}</body>`);
  await sheet.screenshot({ path: path.join(out, `${look}-${theme}-${size}.jpg`), fullPage: true, quality: 85 });
}
await browser.close();
console.log('preview.html', fs.statSync(file).size, 'bytes; page errors:', errors.length ? errors : 'none');
