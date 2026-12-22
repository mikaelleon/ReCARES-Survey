import fs from 'fs';
const head=`<!doctype html>
<html lang="en" data-fonts="archivo" data-seed="4"><head><meta charset="utf-8"><title>ReCARES QR post</title>
<link rel="stylesheet" href="/kit/lib/print.css"><script src="/kit/lib/print.js"></script>
<style>
@import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;700&display=swap');
*{box-sizing:border-box}
.t{position:absolute;margin:0;font-family:'Plus Jakarta Sans',sans-serif}
.eyebrow{left:48px;top:56px;font-size:22px;font-weight:700;letter-spacing:.08em;text-transform:uppercase}
.head{font-weight:700;letter-spacing:-.025em;line-height:1.1;font-size:88px}
.qr{position:absolute;background:#fff;border-radius:20px}
.pill{border-radius:12px;font-size:22px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;display:flex;align-items:center;justify-content:center;height:64px}
.b{display:block;font-weight:700;letter-spacing:-.03em;line-height:1.1;font-size:44px}
.s{display:block;font-size:22px;line-height:1.4;font-weight:400;margin-top:22px}
.sm{font-size:22px;line-height:1.4}
.rule{position:absolute;height:2px}
.logo{position:absolute;width:80px;height:80px}
</style></head><body>`;
const C=(ground,inner,g=0.09)=>`<print-canvas w="1290" h="671" ground="${ground}" ground-texture="flat">${inner}<print-grain amount="${g}" size="1.3" data-step="6"></print-grain></print-canvas></body></html>`;
const EM='#13693F',AM='#FECA09',BO='#E5EBE8',BK='#0A0C0F',OA='#2b1503';
const base=(c,l=48)=>`<p class="t sm" style="left:${l}px;top:604px;color:${c}" data-step="4">ReCARES · University of Batangas, Lipa Campus</p>`;
const fact=(l,w,b,s,cb,cs)=>`<div class="t" style="left:${l}px;top:424px;width:${w}px" data-step="4"><b class="b" style="color:${cb}">${b}</b><span class="s" style="color:${cs}">${s}</span></div>`;
const facts=(x,cb,cs,g=[0,190,410])=>fact(x+g[0],170,'13','steps',cb,cs)+fact(x+g[1],200,'11–13','minutes',cb,cs)+fact(x+g[2],260,'Anonymous','answers',cb,cs);
const cam=(l,c)=>`<p class="t sm" style="left:${l}px;top:566px;width:400px;color:${c}" data-step="4"><b>Open your phone camera</b> and point it at the code.</p>`;
const grad=(s,a='150')=>`<print-gradient stops="${s}" angle="${a}" warp="0.08" grain="0.09" coarse="1.6" style="left:0;top:0;width:1290px;height:671px" data-step="2"></print-gradient>`;
const V={};

V['fb-qr-1-emerald']=head+C('#0C4A2C',`${grad('0:#1E8453, 0.45:#13693F, 1:#0A3F25')}
<img class="logo" src="pic/logo-dark.svg" style="left:48px;top:31px"><p class="t eyebrow" style="left:144px;color:${AM}" data-step="3">Resident survey · Camella Homes Tibig</p>
<h1 class="t head" style="left:48px;top:122px;font-size:96px;line-height:1.1;color:${BO}" data-step="3">Scan to share<br><span style="color:${AM}">what you need.</span></h1>
<p class="t" style="left:48px;top:356px;width:700px;font-size:44px;line-height:1.15;font-weight:700;letter-spacing:-.02em;color:${BO}" data-step="3">Help us decide what to build.</p>
${facts(48,AM,BO)}
<div class="qr" style="left:842px;top:48px;width:400px;height:400px;box-shadow:0 0 0 1px rgba(0,0,0,.06),0 2px 4px rgba(0,0,0,.06),0 12px 28px -6px rgba(0,0,0,.16)" data-step="4"></div>
<div class="t pill" style="left:842px;top:474px;width:400px;background:${AM};color:${OA}" data-step="4">Scan to start the survey</div>
${cam(842,BO)}${base('rgba(229,235,232,.7)')}`);

V['fb-qr-2-light']=head+C(BO,`
<div style="position:absolute;left:48px;top:48px;width:520px;height:575px;border-radius:20px;background:${EM}" data-step="2"></div>
<div class="qr" style="left:108px;top:88px;width:400px;height:400px" data-step="4"></div>
<div class="t pill" style="left:108px;top:524px;width:400px;background:${AM};color:${OA}" data-step="4">Scan to start the survey</div>
<img class="logo" src="pic/logo-light.svg" style="left:620px;top:31px"><p class="t eyebrow" style="left:716px;color:${EM}" data-step="3">Resident survey · Camella Homes Tibig</p>
<h1 class="t head" style="left:620px;top:124px;font-size:76px;line-height:1.1;color:${EM}" data-step="3">Scan to share<br><span style="color:${EM}">what you need.</span></h1>
<p class="t" style="left:620px;top:308px;width:620px;font-size:44px;line-height:1.15;font-weight:700;letter-spacing:-.02em;color:${EM}" data-step="3">Help us decide what to build.</p>
${facts(620,EM,EM,[0,120,290])}
<p class="t sm" style="left:620px;top:580px;width:620px;color:${EM}" data-step="4"><b>Open your phone camera</b> and point it at the code.</p>`,0.06);

V['fb-qr-3-dark']=head+C(BK,`${grad('0:#0f3a24, 0.5:#0A0C0F, 1:#0A0C0F','60')}
<img class="logo" src="pic/logo-dark.svg" style="left:48px;top:31px"><p class="t eyebrow" style="left:144px;color:${AM}" data-step="3">Resident survey · Camella Homes Tibig</p>
<h1 class="t head" style="left:48px;top:112px;font-size:88px;line-height:1.1;color:${BO}" data-step="3">Scan to share<br><span style="color:${AM}">what you need.</span></h1>
<p class="t" style="left:48px;top:314px;width:700px;font-size:44px;line-height:1.15;font-weight:700;letter-spacing:-.02em;color:${BO}" data-step="3">Help us decide what to build.</p>
<div class="rule" style="left:48px;width:660px;top:388px;background:rgba(229,235,232,.28)"></div>
<div class="t" style="left:48px;top:398px;color:${BO};white-space:nowrap;display:flex;align-items:baseline" data-step="4"><b class="b" style="display:inline-block;width:270px;color:${AM}">13</b><span class="s" style="display:inline-block">steps in the survey</span></div>
<div class="rule" style="left:48px;width:660px;top:448px;background:rgba(229,235,232,.28)"></div>
<div class="t" style="left:48px;top:458px;color:${BO};white-space:nowrap;display:flex;align-items:baseline" data-step="4"><b class="b" style="display:inline-block;width:270px;color:${AM}">11–13</b><span class="s" style="display:inline-block">minutes, English or Tagalog</span></div>
<div class="rule" style="left:48px;width:660px;top:508px;background:rgba(229,235,232,.28)"></div>
<div class="t" style="left:48px;top:518px;color:${BO};white-space:nowrap;display:flex;align-items:baseline" data-step="4"><b class="b" style="display:inline-block;width:270px;color:${AM}">Anonymous</b><span class="s" style="display:inline-block">answers, no names</span></div>
<div class="rule" style="left:48px;width:660px;top:568px;background:rgba(229,235,232,.28)"></div>
<p class="t sm" style="left:48px;top:604px;color:rgba(229,235,232,.7)" data-step="4">ReCARES · University of Batangas, Lipa Campus</p>
<div style="position:absolute;left:790px;top:48px;width:452px;height:590px;border-radius:20px;background:${EM}" data-step="2"></div>
<div class="qr" style="left:816px;top:74px;width:400px;height:400px" data-step="4"></div>
<div class="t pill" style="left:816px;top:486px;width:400px;background:${AM};color:${OA}" data-step="4">Scan to start the survey</div>
<p class="t sm" style="left:816px;top:558px;width:400px;color:${BO};opacity:.9" data-step="4">Open your phone camera and point it at the code.</p>`,0.1);

V['fb-qr-4-numeral']=head+C('#0C4A2C',`${grad('0:#1E8453, 0.5:#13693F, 1:#0A3F25')}
<img class="logo" src="pic/logo-dark.svg" style="left:48px;top:31px"><p class="t eyebrow" style="left:144px;color:${AM}" data-step="3">Resident survey · Camella Homes Tibig</p>
<div class="t" style="left:32px;top:112px;font-size:400px;line-height:.8;font-weight:700;letter-spacing:-.06em;color:${AM}" data-step="3">13</div>
<div class="t" style="left:450px;top:124px;width:370px;color:${BO}" data-step="3"><b class="b" style="font-size:64px;color:${BO};letter-spacing:-.025em;line-height:1.04">Scan to<br>share what<br><span style="color:${AM}">you need.</span></b></div>
<p class="t" style="left:450px;top:344px;width:370px;font-size:44px;line-height:1.1;font-weight:700;letter-spacing:-.02em;color:${BO}" data-step="3">Help us decide what to build.</p>
<p class="t sm" style="left:48px;top:470px;width:720px;color:${BO}" data-step="3">A 13-step survey, about 11–13 minutes, in English or Tagalog. Answers are anonymous and kept apart from any interview invite.</p>
<div class="qr" style="left:842px;top:48px;width:400px;height:400px;box-shadow:0 0 0 1px rgba(0,0,0,.06),0 2px 4px rgba(0,0,0,.06),0 12px 28px -6px rgba(0,0,0,.16)" data-step="4"></div>
<div class="t pill" style="left:842px;top:474px;width:400px;background:${AM};color:${OA}" data-step="4">Scan to start the survey</div>
${cam(842,BO)}${base('rgba(229,235,232,.7)')}`);

V['fb-qr-5-amber']=head+C(AM,`${grad('0:#FFD94A, 0.6:#FECA09, 1:#F5B800','140')}
<img class="logo" src="pic/logo-light.svg" style="left:48px;top:31px;background:#E5EBE8;border-radius:16px;padding:6px"><p class="t eyebrow" style="left:144px;color:${EM}" data-step="3">Resident survey · Camella Homes Tibig</p>
<h1 class="t head" style="left:48px;top:122px;font-size:96px;line-height:1.1;color:${OA}" data-step="3">Scan to share<br><span style="color:${EM}">what you need.</span></h1>
<p class="t" style="left:48px;top:356px;width:700px;font-size:44px;line-height:1.15;font-weight:700;letter-spacing:-.02em;color:${OA}" data-step="3">Help us decide what to build.</p>
${['13 steps','11–13 minutes','English · Tagalog','Anonymous'].map((t,i)=>`<div class="t pill" style="left:${48+(i%2)*350}px;top:${420+Math.floor(i/2)*76}px;width:330px;background:${EM};color:${BO}" data-step="4">${t}</div>`).join('')}
<div class="qr" style="left:842px;top:48px;width:400px;height:400px;border:10px solid ${EM}" data-step="4"></div>
<div class="t pill" style="left:842px;top:474px;width:400px;background:${BK};color:${AM}" data-step="4">Scan to start the survey</div>
${cam(842,OA)}${base(BK)}`);

for(const [n,h] of Object.entries(V)){fs.mkdirSync(n+'/pic',{recursive:true});fs.copyFileSync('../public/images/ReCARES-LOGO_SVG/recares-icon-darkmode.svg',n+'/pic/logo-dark.svg');fs.copyFileSync('../public/images/ReCARES-LOGO_SVG/recares-icon.svg',n+'/pic/logo-light.svg');fs.writeFileSync(n+'/piece.html',h);}
