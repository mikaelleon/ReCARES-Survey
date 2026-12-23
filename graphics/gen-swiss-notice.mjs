import fs from 'fs';
const S='C:/Users/keoch/.claude/skills/charles-create-graphics/style/neo-swiss';
const mix=(a,b,t)=>{const p=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));const A=p(a),B=p(b);return '#'+A.map((v,i)=>Math.round(v+(B[i]-v)*t).toString(16).padStart(2,'0')).join('')};
const head=`<!doctype html><html lang="en" data-fonts="archivo jetbrains-mono" data-seed="4"><head><meta charset="utf-8"><title>ReCARES notice — neo-Swiss</title>
<link rel="stylesheet" href="/kit/lib/print.css"><script src="/kit/lib/print.js"></script>
<link rel="stylesheet" href="swiss.css"><script src="swiss.js"></script>
<style>
:root{--ink:oklch(0.19 0.008 150);--paper:#E8E5DC;--bone:#EDE9DF;--hot:#0F5A35}
*{box-sizing:border-box}
.t{position:absolute;margin:0}
.words{font-size:96px;line-height:1.1;letter-spacing:-.006em;word-spacing:.12em;text-transform:uppercase;white-space:pre}
.st{font-family:var(--grot);font-stretch:100%;font-weight:700;letter-spacing:-.03em;line-height:1.15;font-size:40px}
.m{font-family:var(--mono);font-weight:500;font-size:22px;line-height:1.4;letter-spacing:.02em}
.u{text-transform:uppercase}
.logo{position:absolute;width:80px;height:80px}
.qr{position:absolute;background:#fff}
.hn{position:absolute;background:var(--hot);color:var(--bone);display:flex;flex-direction:column;justify-content:center;padding:0 18px}
.hn b{font-family:var(--grot);font-stretch:62%;font-weight:900;font-size:60px;line-height:1;letter-spacing:-.01em}
.hn i{font-style:normal;font-family:var(--mono);font-weight:500;font-size:18px;line-height:1.4;letter-spacing:.06em}
</style></head><body>`;
const T1='Scan to share', T2='what you need.';
const FACT='13 short steps, about 12 minutes, in English or Tagalog. Your answers stay anonymous.';
const CAP='Point your phone camera at the square.';
const CRED='ReCARES · University of Batangas';
const SUB='Needs Assessment Survey for Camella Homes Lipa';
const URL_='recares-survey.web.app';
const urlp=(x,y,w,c='var(--ink)')=>`<p class="t m" style="left:${x}px;top:${y}px;width:${w}px;font-size:22px;font-weight:700;color:${c}" data-step="4">${URL_}</p>`;
const V={};
const cv=(w,inner,extra='')=>`<print-canvas w="1290" h="671" ${extra}>${inner}<print-grain amount="0.1" size="1.3" data-step="6"></print-grain></print-canvas></body></html>`;
const paper=(inner)=>cv(0,`<print-paper class="sheet" color="var(--paper)" style="inset:0">${inner}</print-paper>`);
const qrblock=(x,y,s,fill='#fff',border='')=>`<div class="qr" style="left:${x}px;top:${y}px;width:${s}px;height:${s}px;${border}" data-step="4"></div>`;

// n1 13 columns band
{ let cols='';const w=1290/13;for(let i=0;i<13;i++){const c1=mix('#2E9F68','#0B3B24',i/12),c0=mix('#3FB07A','#0F5A35',i/12);
 cols+=`<print-gradient class="field" stops="0:${c0}, 1:${c1}" angle="90" warp="0.04" grain="0.08" coarse="1.5" style="left:${(i*w).toFixed(1)}px;top:520px;width:${(w+0.6).toFixed(1)}px;height:151px" data-step="2"></print-gradient><p class="t m" style="left:${(i*w+10).toFixed(1)}px;top:530px;color:var(--bone);font-size:20px" data-step="4">${i+1}</p>`;}
 V['n1-columns']=head+paper(`
<img class="logo" src="pic/logo-light.svg" style="left:48px;top:40px" data-step="4">
<p class="t m ink-solid" style="left:150px;top:44px;width:680px;font-size:20px;line-height:1.4;font-weight:700" data-step="4">${SUB}</p>
<h1 class="t words grot-x ink-solid" style="left:48px;top:128px" data-step="3">${T1}
<span style="color:var(--hot)">${T2}</span></h1>
<p class="t st ink-solid" style="left:48px;top:358px" data-step="3">Help us decide what to build.</p>
<p class="t m" style="left:48px;top:424px;width:640px;font-size:20px" data-step="4">${FACT}</p>
${qrblock(842,36,330)}
<p class="t m" style="left:842px;top:384px;width:380px;font-size:20px" data-step="4">${CAP}</p>
${urlp(842,456,380)}
${cols}`);}

// n2 disc bleeding off right, QR at its centre
{ V['n2-disc']=head+paper(`
<print-gradient class="field overprint" stops="0:#2A9A63, 0.5:#0F5A35, 1:#06180F" angle="60" warp="0.06" grain="0.09" coarse="1.6" style="left:760px;top:-150px;width:820px;height:820px;border-radius:50%" data-step="2"></print-gradient>
<img class="logo" src="pic/logo-light.svg" style="left:48px;top:40px" data-step="4">
<p class="t m ink-solid" style="left:150px;top:44px;width:640px;font-size:20px;line-height:1.4;font-weight:700" data-step="4">Resident Centered Accessible Requests<br>and Essential Services</p>
<p class="t m" style="left:150px;top:102px;width:640px;font-size:20px;line-height:1.4;color:var(--hot)" data-step="4">${SUB}</p>
<h1 class="t words grot-x ink-solid" style="left:48px;top:150px;font-size:84px" data-step="3">${T1}
<span style="color:var(--hot)">${T2}</span></h1>
<p class="t st ink-solid" style="left:48px;top:350px" data-step="3">Help us decide what to build.</p>
<p class="t m" style="left:48px;top:416px;width:560px;font-size:20px" data-step="4">${FACT}</p>
<div class="hn" style="left:48px;top:510px;width:132px;height:96px" data-step="4"><b>13</b><i class="u">steps</i></div>
${qrblock(900,60,340)}
<p class="t m" style="left:900px;top:420px;width:340px;font-size:20px;color:var(--bone)" data-step="4">${CAP}</p>${urlp(900,492,340,'var(--bone)')}`);}

// n3 ruler field with 13 ticks
{ let ticks='';for(let i=0;i<13;i++){const y=44+i*47;ticks+=`<div style="position:absolute;left:760px;top:${y}px;width:${i%4===0?60:34}px;height:2px;background:var(--bone);opacity:.55" data-step="5"></div><p class="t m" style="left:830px;top:${y-12}px;font-size:18px;color:var(--bone);opacity:.8" data-step="4">${String(i+1).padStart(2,'0')}</p>`;}
 V['n3-ruler']=head+paper(`
<print-gradient class="field" stops="0:#2A9A63, 0.32:#0F5A35, 0.78:#0A3F26, 1:#06180F" angle="84" warp="0.08" grain="0.09" coarse="1.6" style="left:740px;top:0;width:550px;height:671px" data-step="2"></print-gradient>
${ticks}
<img class="logo" src="pic/logo-light.svg" style="left:48px;top:40px" data-step="4">
<p class="t m ink-solid" style="left:150px;top:44px;width:680px;font-size:20px;line-height:1.4;font-weight:700" data-step="4">${SUB}</p>
<h1 class="t words grot-x ink-solid" style="left:48px;top:130px;font-size:80px" data-step="3">${T1}
<span style="color:var(--hot)">${T2}</span></h1>
<p class="t st ink-solid" style="left:48px;top:336px;font-size:36px" data-step="3">Help us decide what to build.</p>
<p class="t m" style="left:48px;top:408px;width:620px;font-size:20px" data-step="4">${FACT}</p>
<div class="hn" style="left:48px;top:520px;width:132px;height:96px" data-step="4"><b>13</b><i class="u">steps</i></div>
${qrblock(930,70,300)}
<p class="t m" style="left:930px;top:386px;width:300px;font-size:18px;color:var(--bone)" data-step="4">${CAP}</p>
${urlp(930,450,340,'var(--bone)')}`);}

// n4 checklist form: 13 ruled rows
{ let rows='';for(let i=0;i<13;i++){const y=92+i*38;rows+=`<div style="position:absolute;left:620px;top:${y+34}px;width:220px;height:1.5px;background:var(--ink);opacity:.35" data-step="5"></div><p class="t m" style="left:620px;top:${y+6}px;font-size:20px" data-step="4">${String(i+1).padStart(2,'0')}</p><div style="position:absolute;left:816px;top:${y+8}px;width:24px;height:24px;border:2px solid var(--ink)" data-step="5"></div>`;}
 V['n4-checklist']=head+paper(`
<img class="logo" src="pic/logo-light.svg" style="left:48px;top:40px" data-step="4">
<p class="t m ink-solid" style="left:150px;top:44px;width:680px;font-size:20px;line-height:1.4;font-weight:700" data-step="4">${SUB}</p>
<h1 class="t words grot-x ink-solid" style="left:48px;top:130px;font-size:72px" data-step="3">${T1}
<span style="color:var(--hot)">${T2}</span></h1>
<p class="t st ink-solid" style="left:48px;top:336px;font-size:36px" data-step="3">Help us decide what to build.</p>
<p class="t m" style="left:48px;top:408px;width:520px;font-size:20px" data-step="4">${FACT}</p>
<div class="hn" style="left:48px;top:520px;width:132px;height:96px" data-step="4"><b>13</b><i class="u">steps</i></div>
<p class="t m" style="left:880px;top:420px;width:340px;font-size:20px" data-step="4">${CAP}</p>${urlp(880,492,340)}
${rows}`);
 // QR sits over rows? place instead left bottom: handled by right side rows -> QR must be elsewhere
 V['n4-checklist']=V['n4-checklist'].replace('<div class="hn"',''+qrblock(880,60,340)+'<div class="hn"');}

// n5 night horizon
V['n5-horizon']=head+cv(0,`
<print-gradient class="field" stops="0:#06180F, 0.45:#06180F, 0.7:#0F5A35, 0.88:#2A9A63, 1:#7DC9A0" angle="90" warp="0.07" grain="0.09" coarse="1.6" style="left:0;top:0;width:1290px;height:671px" data-step="2"></print-gradient>
<img class="logo" src="pic/logo-dark.svg" style="left:48px;top:40px" data-step="4">
<p class="t m" style="left:150px;top:44px;width:680px;font-size:20px;line-height:1.4;font-weight:700;color:var(--bone)" data-step="4">${SUB}</p>
<h1 class="t words grot-x" style="left:48px;top:130px;font-size:88px;color:#EDE9DF" data-step="3">${T1}
${T2}</h1>
<p class="t st" style="left:48px;top:350px;color:var(--bone)" data-step="3">Help us decide what to build.</p>
<p class="t m" style="left:48px;top:420px;width:620px;font-size:20px;color:var(--bone)" data-step="4">${FACT}</p>
<div class="hn" style="left:48px;top:530px;width:132px;height:96px;background:var(--bone);color:var(--hot)" data-step="4"><b>13</b><i class="u">steps</i></div>
${qrblock(842,48,380)}
<p class="t m" style="left:842px;top:444px;width:380px;font-size:20px;color:var(--bone)" data-step="4">${CAP}</p>
${urlp(842,520,380,'var(--bone)')}`);

// n6 giant house-number plate as the peak
V['n6-plate']=head+paper(`
<img class="logo" src="pic/logo-light.svg" style="left:48px;top:40px" data-step="4">
<p class="t m ink-solid" style="left:150px;top:44px;width:680px;font-size:20px;line-height:1.4;font-weight:700" data-step="4">${SUB}</p>
<h1 class="t words grot-x ink-solid" style="left:48px;top:136px;font-size:66px;white-space:nowrap" data-step="3">${T1} <span style="color:var(--hot)">${T2}</span></h1>
<p class="t st ink-solid" style="left:48px;top:228px;font-size:36px" data-step="3">Help us decide what to build.</p>
<print-gradient class="field" stops="0:#1B7C4C, 1:#0F5A35" angle="90" warp="0.04" grain="0.08" coarse="1.5" style="left:48px;top:320px;width:400px;height:300px" data-step="2"></print-gradient>
<div style="position:absolute;left:62px;top:334px;width:372px;height:272px;border:3px solid var(--bone)" data-step="5"></div>
<div class="t" style="left:62px;top:334px;width:372px;height:272px;display:flex;align-items:center;justify-content:center;font-family:var(--grot);font-stretch:62%;font-weight:900;font-size:230px;line-height:1;color:var(--bone)" data-step="3">13</div>
<p class="t m u" style="left:78px;top:560px;font-size:20px;color:var(--bone)" data-step="4">steps</p>
<p class="t m" style="left:490px;top:324px;width:320px;font-size:20px" data-step="4">${FACT}</p>
${qrblock(842,240,300)}
<p class="t m" style="left:842px;top:556px;width:380px;font-size:20px" data-step="4">${CAP}</p>${urlp(842,618,380)}`);

for(const [n,h] of Object.entries(V)){fs.rmSync(n,{recursive:true,force:true});fs.mkdirSync(n+'/pic',{recursive:true});
fs.copyFileSync(S+'/swiss.css',n+'/swiss.css');fs.copyFileSync(S+'/swiss.js',n+'/swiss.js');
fs.copyFileSync('../public/images/ReCARES-LOGO_SVG/recares-icon-darkmode.svg',n+'/pic/logo-dark.svg');
fs.copyFileSync('../public/images/ReCARES-LOGO_SVG/recares-icon.svg',n+'/pic/logo-light.svg');
fs.writeFileSync(n+'/piece.html',h);}
