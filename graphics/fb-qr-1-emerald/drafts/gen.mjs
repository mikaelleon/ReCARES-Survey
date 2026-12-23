// Draft previews: the two kept replacements for the yellow bars, two-line header, new title.
import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';
import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url)), base = path.join(here, '..');
const kit = path.join(process.env.USERPROFILE, '.claude/skills/charles-create-graphics/kit/print.mjs');
const AM = '#FECA09', BO = '#EDE9DF', DK = '#06180F', OR = '#F77F21', GR = '#46A148';
const svg = (inner) => `<svg style="position:absolute;left:648px;top:236px" width="204" height="234" viewBox="0 0 204 234" data-step="5">${inner}</svg>`;
const tick = (x, y, c) => `<path d="M${x} ${y}l10 10 19-22" fill="none" stroke="${c}" stroke-width="7"/>`;
const house = (x, y, w, h, c, door) => `<path d="M${x} ${y + h}V${y + w * 0.42}L${x + w / 2} ${y}L${x + w} ${y + w * 0.42}V${y + h}Z" fill="${c}"/><rect x="${x + w * 0.38}" y="${y + h - w * 0.36}" width="${w * 0.24}" height="${w * 0.36}" fill="${door}"/>`;
const V = {
  'b-speech': svg(`<path d="M0 30H150V128H62L28 162V128H0Z" fill="${AM}"/><path d="M54 144H204V224H176V234L150 224H54Z" fill="${BO}"/>` +
    [40, 75, 110].map((x) => `<circle cx="${x}" cy="79" r="11" fill="${DK}"/>`).join('')),
  'c-plain': '',
  'c-checklist': svg([0, 1, 2].map((i) => { const y = 36 + i * 72; return `<rect x="3" y="${y}" width="50" height="50" fill="${i < 2 ? AM : 'none'}" stroke="${AM}" stroke-width="6"/>${i < 2 ? tick(13, y + 26, DK) : ''}<rect x="78" y="${y + 9}" width="126" height="10" fill="${BO}"/><rect x="78" y="${y + 31}" width="${[90, 104, 72][i]}" height="10" fill="${BO}" opacity=".45"/>`; }).join('')),
};
const src = fs.readFileSync(path.join(base, 'piece.html'), 'utf8');
const bars = /(<div style="position:absolute;left:[\d.]+px;top:[\d.]+px;width:10px;[^>]*><\/div>)+/;
const head = /<p class="t m" style="left:150px;top:44px;[^>]*>Needs Assessment Survey for Camella Homes Lipa<\/p>/;
if (!bars.test(src) || !head.test(src)) throw new Error('piece.html changed');
const header = `<div style="position:absolute;left:150px;top:40px;height:80px;display:flex;flex-direction:column;justify-content:center" data-step="4"><p class="m" style="margin:0;font-size:23px;line-height:1.35;font-weight:700;color:${BO}">Needs Assessment Survey</p><p class="m" style="margin:0;font-size:23px;line-height:1.35;color:${BO}">for Camella Homes Lipa</p></div>`;
const title = /<h1 class="t words grot-x" style="left:48px;top:130px;font-size:88px;([^"]*)" data-step="3">Scan to share\r?\n<span style="color:#FECA09;">what you need\.<\/span><\/h1>/;
const found = src.match(title);
if (!found) throw new Error('title changed');
const newTitle = `<h1 class="t words grot-x" style="left:48px;top:144px;font-size:78px;color:var(--bone)" data-step="3"><span style="display:block;font-size:85px">Scan to answer</span><span style="display:block;color:#FECA09;">our survey form.</span></h1>`;
// Margins only: green swells top centre, a solid amber wave in the top right corner (nothing crosses it),
// a swell under the boxes, and two placed glows below the QR box.
const grad = (id, a, b, c, x2, y2) => `<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}"><stop offset="0" stop-color="${c}" stop-opacity="${a}"/><stop offset="1" stop-color="${c}" stop-opacity="${b}"/></linearGradient>`;
const spot = (id, c, a) => `<radialGradient id="${id}"><stop offset="0" stop-color="${c}" stop-opacity="${a}"/><stop offset="0.55" stop-color="${c}" stop-opacity="${a * 0.45}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`;
const FLOW = `<svg style="position:absolute;left:0;top:0" width="1290" height="671" viewBox="0 0 1290 671" data-step="2">
<defs>${grad('f1', 0, 0.55, '#2E9A66', 1, 0.4)}${grad('f2', 0.05, 0.7, '#3DAE76', 1, 1)}${grad('f4', 0.1, 0.6, '#3DAE76', 1, 0)}${spot('g1', '#5FD39A', 0.5)}${spot('g2', AM, 0.5)}</defs>
<ellipse cx="1059" cy="520" rx="330" ry="190" fill="url(#g1)"/>
<ellipse cx="1290" cy="671" rx="250" ry="170" fill="url(#g2)"/>
<path d="M 500 0 C 618 8, 684 108, 800 108 C 898 108, 896 36, 922 0 Z" fill="url(#f1)"/>
<path d="M 640 0 C 716 6, 748 66, 826 64 C 886 62, 884 22, 900 0 Z" fill="url(#f2)"/>
<path d="M 948 0 C 966 46, 1014 62, 1062 48 C 1112 33, 1150 46, 1166 82 C 1186 126, 1244 138, 1290 108 L 1290 0 Z" fill="${AM}"/>
<path d="M 0 671 L 0 648 C 150 636, 260 668, 450 660 C 660 650, 760 634, 940 648 C 1090 660, 1190 664, 1244 628 C 1280 604, 1256 540, 1290 500 L 1290 671 Z" fill="url(#f4)"/>
</svg>`;
// The two lines under the QR box start level with the first row of chips.
const band = (top, size, weight, color, t) => `<p class="t m" style="left:876px;top:${top}px;width:366px;height:40px;display:flex;align-items:center;font-size:${size}px;font-weight:${weight};white-space:nowrap;color:${color}" data-step="4">${t}</p>`;
const camera = /<p class="t m" style="left:876px;top:579px;[^>]*>Point your phone camera at the square\.<\/p>/, url = /<p class="t m" style="left:876px;top:604px;[^>]*>recares-survey\.web\.app<\/p>/;
if (!camera.test(src) || !url.test(src)) throw new Error('QR text changed');
for (const [name, art] of Object.entries(V)) {
  const dir = path.join(here, name);
  fs.mkdirSync(path.join(dir, 'pic'), { recursive: true });
  for (const f of ['swiss.css', 'swiss.js', 'pic/logo-dark.svg', 'pic/logo-light.svg']) fs.copyFileSync(path.join(base, f), path.join(dir, f));
  fs.writeFileSync(path.join(dir, 'piece.html'), src.replace(bars, () => art).replace(head, () => header).replace(title, () => newTitle)
    .replace(camera, () => band(540, 15, 500, BO, 'Point your phone camera at the square.'))
    .replace(url, () => band(574, 21, 700, AM, 'recares-survey.web.app'))
    .replace('<img class="logo"', () => FLOW + '<img class="logo"')
    .replace('13 short steps, about 12 minutes, in English or Tagalog. Your answers stay anonymous.', () => '<b style="background:#FECA09;color:#10130F;padding:0 6px;font-weight:700">At least 15 minutes</b> · 13 short steps<br>English or Tagalog. Answers stay anonymous.'));
  execFileSync('node', [kit, 'render', dir], { stdio: 'ignore' });
  console.log(name);
}
execFileSync('node', [kit, 'sheet', ...Object.keys(V).map((n) => path.join(here, n, 'out', 'piece.png')), '--out', path.join(here, 'sheet.jpg'), '--cols', '2', '--width', '860', '--no-labels'], { stdio: 'inherit' });
