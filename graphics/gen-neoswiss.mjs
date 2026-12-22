import fs from 'fs';
const head=(extra)=>`<!doctype html>
<html lang="en" data-fonts="archivo jetbrains-mono" data-seed="4"><head><meta charset="utf-8"><title>ReCARES QR — neo-Swiss</title>
<link rel="stylesheet" href="/kit/lib/print.css"><script src="/kit/lib/print.js"></script>
<link rel="stylesheet" href="swiss.css"><script src="swiss.js"></script>
<style>
:root{--ink:oklch(0.19 0.008 150);--paper:#E8E5DC;--bone:#EDE9DF;--hot:#13693F}
*{box-sizing:border-box}
.t{position:absolute;margin:0}
.words{font-size:96px;line-height:1.1;letter-spacing:-.006em;word-spacing:.12em;text-transform:uppercase;white-space:pre}
.st{font-family:var(--grot);font-stretch:100%;font-weight:700;letter-spacing:-.03em;line-height:1}
.m{font-family:var(--mono);font-weight:500;font-size:22px;line-height:1.4;text-transform:uppercase;letter-spacing:.02em}
.logo{position:absolute;width:80px;height:80px}
${extra}
</style></head><body>`;
const tail=`</body></html>`;

// ---- C: all-colour field, giant 13 cut by the foot ----
const C=head(`.numeral{font-family:var(--grot);font-stretch:62%;font-weight:900;font-size:560px;line-height:.8;letter-spacing:-.015em;color:var(--bone)}`)+`
<print-canvas w="1290" h="671" ground="#06180F" ground-texture="flat">
<print-gradient class="field" stops="0:#BFD9C2, 0.28:#2A9A63, 0.62:#0F5A35, 1:#06180F" angle="84" warp="0.09" grain="0.09" coarse="1.6" style="left:0;top:0;width:1290px;height:671px" data-step="2"></print-gradient>
<img class="logo" src="pic/logo-dark.svg" style="left:48px;top:31px" data-step="4">
<h1 class="t words grot-x" style="left:48px;top:150px;color:var(--bone)" data-step="3">Scan to share
what you need.</h1>
<div class="t numeral giant" data-text="13" style="left:40px;top:372px" data-step="3"></div>
<p class="t st" style="left:520px;top:384px;font-size:40px;color:var(--bone);width:300px" data-step="3">Help us decide what to build.</p>
<p class="t m" style="left:520px;top:496px;width:310px;text-transform:none;line-height:1.4;color:var(--bone)" data-step="4">13 short steps, about 12 minutes, in English or Tagalog. Your answers stay anonymous.</p>
<div style="position:absolute;left:842px;top:40px;width:400px;height:400px;background:#fff" data-step="4"></div>
<p class="t m" style="left:842px;top:468px;width:400px;text-transform:none;color:var(--bone)" data-step="4">Point your phone camera at the square.</p>
<p class="t m" style="left:842px;top:612px;width:420px;text-transform:none;letter-spacing:-.03em;color:var(--bone)" data-step="4">ReCARES · University of Batangas</p>
<print-grain amount="0.13" size="1.4" data-step="6"></print-grain>
</print-canvas>`+tail;
fs.writeFileSync('look-c-neoswiss-field/piece.html',C);

// ---- D: amber over paper, statement, 13-minute band ----
let cells='';const cx=48,cw=56.3;
for(let n=1;n<=13;n++){const hot=n>=11;
 cells+=`<div style="position:absolute;left:${cx+(n-1)*cw}px;top:556px;width:${cw}px;height:68px;background:${hot?'#FECA09':'var(--ink)'};border-right:2px solid var(--paper)" data-step="2"></div>
<div class="t m" style="left:${cx+(n-1)*cw+8}px;top:566px;color:${hot?'var(--ink)':'var(--bone)'}" data-step="4">${n}</div>\n`;}
const D=head(``)+`
<print-canvas w="1290" h="671">
<print-paper class="sheet" color="var(--paper)" style="inset:0">
<print-gradient class="field overprint" stops="0:#FECA09, 0.6:#FFD43A, 0.745:#FFFFFF, 1:#FFFFFF" angle="90" warp="0.1" grain="0.1" coarse="1.8" style="left:0;top:0;width:1290px;height:671px" data-step="2"></print-gradient>
<img class="logo" src="pic/logo-light.svg" style="left:48px;top:31px;background:var(--bone);border-radius:0;padding:4px" data-step="4">
<h1 class="t st ink-solid" style="left:48px;top:140px;font-size:96px;line-height:1.1;width:760px" data-step="3">Scan to share<br>what you need.</h1>
<p class="t st ink-solid" style="left:48px;top:372px;font-size:44px" data-step="3">Help us decide what to build.</p>
<p class="t m ink" style="left:48px;top:440px;width:700px;line-height:1.4;text-transform:none;font-size:20px" data-step="4">13 short steps, about 12 minutes, in English or Tagalog. Your answers stay anonymous.</p>
<p class="t m ink" style="left:${cx+10*cw}px;top:522px" data-step="4">11–13 min</p>
${cells}
<div style="position:absolute;left:842px;top:40px;width:400px;height:400px;background:#fff" data-step="4"></div>
<p class="t m ink" style="left:842px;top:468px;width:400px;text-transform:none" data-step="4">Point your phone camera at the square.</p>
<p class="t m ink" style="left:842px;top:612px;width:420px;text-transform:none;letter-spacing:-.03em" data-step="4">ReCARES · University of Batangas</p>
</print-paper>
<print-grain amount="0.1" size="1.3" data-step="6"></print-grain>
</print-canvas>`+tail;
fs.writeFileSync('look-d-neoswiss-amber/piece.html',D);
