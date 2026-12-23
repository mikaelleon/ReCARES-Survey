// Three neo-Swiss label stamps, one per study goal, built from the ReCARES mark's lobes.
// node graphics/gen-goal-stamps.mjs, then render each folder with the kit's print.mjs (--layers).
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const STYLE = 'C:/Users/keoch/.claude/skills/charles-create-graphics/style/neo-swiss';

// A lobe of the mark: two opposite corners round, two sharp. Drawn on a 532 x 532 square.
const LOBE_A = 'M0 0H266C413 0 532 119 532 266V532H266C119 532 0 413 0 266Z'; // sharp top left, bottom right
const LOBE_B = 'M532 0V266C532 413 413 532 266 532H0V266C0 119 119 0 266 0Z'; // sharp top right, bottom left

const STAMPS = [
  {
    dir: 'goal-1-home', word: 'AT HOME', lobe: LOBE_A, from: '#FFD83D', to: '#F2A900', ink: '#14180F',
    // the house arch from the shield logo
    icon: '<path d="M266 112L414 204V410H340V246L266 200L192 246V410H118V204Z"/>',
  },
  {
    dir: 'goal-2-track', word: 'TRACK', lobe: LOBE_B, from: '#FA8A2E', to: '#C94E00', ink: '#B84700',
    // request timeline: two steps done, one still open
    icon: '<path d="M174 160H190V372H174Z"/><circle cx="182" cy="160" r="36"/><circle cx="182" cy="266" r="36"/><path fill-rule="evenodd" d="M182 336A36 36 0 1 1 182 408A36 36 0 1 1 182 336ZM182 356A16 16 0 1 0 182 388A16 16 0 1 0 182 356Z"/><path d="M248 142H404V178H248ZM248 248H376V284H248ZM248 354H340V390H248Z"/>',
  },
  {
    dir: 'goal-3-clear', word: 'CLEAR', lobe: LOBE_A, from: '#22945A', to: '#093A23', ink: '#0F5A35',
    // a notice sheet with a folded corner
    icon: '<path fill-rule="evenodd" d="M154 112H320L378 170V420H154ZM190 214H342V246H190ZM190 280H342V312H190ZM190 346H290V378H190Z"/>',
  },
];

// Small locator: the mark's four lobes, this stamp's one solid.
const locator = (n, ink) => [0, 1, 2, 3].map((i) => {
  const x = (i % 2) * 38, y = Math.floor(i / 2) * 38;
  const d = i === 0 || i === 3 ? LOBE_A : LOBE_B;
  return `<path transform="translate(${x} ${y}) scale(${34 / 532})" d="${d}" fill="${i === n ? ink : 'none'}" stroke="${ink}" stroke-width="${i === n ? 0 : 26}"/>`;
}).join('');

// Light theme set: the colours swap places. The card takes the accent, the lobe takes the paper.
// Each entry: card gradient and the colour of the type on it (dark on amber, paper-white elsewhere).
const SWAPPED = [
  { from: '#FFD83D', to: '#F2A900', on: '#14180F', icon: '#D99200' },
  { from: '#C45200', to: '#9C3B00', on: '#FFFDF6', icon: '#C25000' },
  { from: '#17713F', to: '#093A23', on: '#FFFDF6', icon: '#0F5A35' },
];

[false, true].forEach((swap) => STAMPS.forEach((s, n) => {
  const w = SWAPPED[n];
  const dir = path.join(HERE, 'goal-stamps', s.dir + (swap ? '-light' : ''));
  const ink = swap ? w.on : s.ink;
  const card = swap
    ? `<print-gradient class="card" stops="0:${w.from}, 1:${w.to}" angle="60" warp="0.06" grain="0.09" coarse="1.6" style="position:absolute;left:0;top:0;width:600px;height:900px"></print-gradient>`
    : '';
  const lobeStops = swap ? '0:#FFFDF6, 1:#E9E5D8' : `0:${s.from}, 1:${s.to}`;
  fs.mkdirSync(dir, { recursive: true });
  for (const f of ['swiss.css', 'swiss.js']) fs.copyFileSync(`${STYLE}/${f}`, path.join(dir, f));
  fs.writeFileSync(path.join(dir, 'piece.html'), `<!doctype html>
<html lang="en" data-fonts="archivo jetbrains-mono" data-seed="${7 + n}">
<head><meta charset="utf-8"><title>ReCARES goal stamp: ${s.word}</title>
<link rel="stylesheet" href="/kit/lib/print.css"><script src="/kit/lib/print.js"></script>
<link rel="stylesheet" href="swiss.css"><script src="swiss.js"></script>
<style>
  :root { --ink: oklch(0.19 0.01 150); --paper: #E9E5D8; }
  #stamp { left: 240px; top: 225px; }
  .art { position: absolute; left: 34px; top: 34px; width: 532px; height: 532px; }
  .lobe { left: 0; top: 0; width: 532px; height: 532px; clip-path: path('${s.lobe}'); }
  .art svg { position: absolute; left: 0; top: 0; }
  .word { position: absolute; margin: 0; left: 34px; top: 622px; font-size: 200px; line-height: 0.75; font-family: var(--grot); font-weight: 900; font-stretch: 75%; color: ${ink}; }
  .foot { position: absolute; left: 34px; bottom: 34px; margin: 0; font-size: 22px; line-height: 1.4; letter-spacing: 0.04em; font-weight: 700; text-transform: uppercase; color: ${swap ? ink : 'var(--ink)'}; }
  .loc { position: absolute; right: 34px; bottom: 34px; }
  ${swap ? '.word, .foot, .loc { mix-blend-mode: normal !important; z-index: 2; }' : ''}
</style></head>
<body>
<print-canvas w="1080" h="1350" ground="#0b0b0c">
  <print-stamp id="stamp" w="600" h="900" perf="34" hole="0.58" paper="${swap ? w.to : 'var(--paper)'}" shadow="none" data-layer="stamp">
    ${card}
    <div class="art" data-step="1">
      <print-gradient class="field lobe" stops="${lobeStops}" angle="60" warp="0.06" grain="0.09" coarse="1.6" style="position:absolute"></print-gradient>
      <svg width="532" height="532" viewBox="0 0 532 532" fill="${swap ? w.icon : '#E9E5D8'}">${s.icon}</svg>
    </div>
    <h1 class="word giant ink-solid" data-text="${s.word}" data-fit="532" data-step="3"></h1>
    <p class="foot mono ink" data-step="4">ReCARES study<br>Goal ${n + 1} of 3</p>
    <svg class="loc ink-clean" width="72" height="72" viewBox="0 0 72 72" data-step="5">${locator(n, ink)}</svg>
    <print-grain amount="0.08" size="1.2" data-step="6"></print-grain>
  </print-stamp>
</print-canvas>
</body></html>
`);
}));
console.log('wrote', STAMPS.map((s) => `${s.dir}, ${s.dir}-light`).join(', '));
