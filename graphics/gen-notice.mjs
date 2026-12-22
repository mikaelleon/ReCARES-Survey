import fs from 'fs';
const EM='#13693F',DEM='#0E4A2D',AM='#FECA09',BO='#E5EBE8',BK='#0A0C0F',OA='#2b1503',PA='#F3EEDF';
const head=`<!doctype html><html lang="en" data-fonts="archivo" data-seed="4"><head><meta charset="utf-8"><title>ReCARES notice</title>
<link rel="stylesheet" href="/kit/lib/print.css"><script src="/kit/lib/print.js"></script>
<style>
@import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;700&display=swap');
*{box-sizing:border-box}
.t{position:absolute;margin:0;font-family:'Plus Jakarta Sans',sans-serif}
.h{font-weight:700;letter-spacing:-.025em;line-height:1.1}
.s{font-weight:700;letter-spacing:-.02em;line-height:1.15;font-size:38px}
.p{font-weight:400;font-size:24px;line-height:1.4}
.k{font-weight:400;font-size:20px;line-height:1.4}
.qr{position:absolute;background:#fff}
.hn{position:absolute;display:flex;flex-direction:column;align-items:center;justify-content:center;width:132px;height:96px;border-radius:14px;font-family:'Plus Jakarta Sans',sans-serif;font-weight:700}
.hn b{font-size:56px;line-height:1;letter-spacing:-.03em}
.hn i{font-style:normal;font-size:18px;line-height:1.4;font-weight:700;letter-spacing:.04em}
.logo{position:absolute;width:80px;height:80px}
</style></head><body>`;
const C=(ground,inner,g=.05)=>`<print-canvas w="1290" h="671" ground="${ground}" ground-texture="flat">${inner}<print-grain amount="${g}" size="1.3" data-step="6"></print-grain></print-canvas></body></html>`;
const SH='box-shadow:0 0 0 1px rgba(0,0,0,.06),0 2px 4px rgba(0,0,0,.06),0 12px 28px -6px rgba(0,0,0,.16)';
const FACT='13 short steps, about 12 minutes, in English or Tagalog. Your answers stay anonymous.';
const CAP='Point your phone camera at the square.';
const CRED='ReCARES · University of Batangas';
const V={};

// 1 pinned sheet on emerald wall
V['n1-pinned-sheet']=head+C(DEM,`
<div style="position:absolute;left:70px;top:36px;width:1150px;height:599px;background:${PA};transform:rotate(-.8deg);${SH}" data-step="2"></div>
<div style="position:absolute;left:628px;top:26px;width:34px;height:34px;border-radius:50%;background:${AM};box-shadow:0 2px 3px rgba(0,0,0,.35)" data-step="5"></div>
<img class="logo" src="pic/logo-light.svg" style="left:120px;top:84px" data-step="4">
<h1 class="t h" style="left:120px;top:186px;font-size:76px;color:${DEM}" data-step="3">Scan to share<br>what you need.</h1>
<p class="t s" style="left:120px;top:358px;color:${EM}" data-step="3">Help us decide what to build.</p>
<p class="t p" style="left:120px;top:426px;width:520px;color:${BK}" data-step="4">${FACT}</p>
<div class="hn" style="left:120px;top:520px;background:${EM};color:${PA};box-shadow:inset 0 0 0 4px ${EM},inset 0 0 0 6px ${PA}" data-step="4"><b>13</b><i>STEPS</i></div>
<div class="qr" style="left:772px;top:100px;width:380px;height:380px;border:2px solid ${DEM}" data-step="4"></div>
<p class="t p" style="left:772px;top:496px;width:380px;color:${BK}" data-step="4">${CAP}</p>
<p class="t k" style="left:772px;top:566px;width:380px;color:${EM}" data-step="4">${CRED}</p>`);

// 2 enamel gate sign
V['n2-enamel-sign']=head+C(BO,`
<div style="position:absolute;left:24px;top:24px;width:1242px;height:623px;border-radius:32px;background:${EM};box-shadow:inset 0 0 0 8px ${EM},inset 0 0 0 11px ${BO}" data-step="2"></div>
<img class="logo" src="pic/logo-dark.svg" style="left:72px;top:68px" data-step="4">
<h1 class="t h" style="left:72px;top:176px;font-size:80px;color:${BO}" data-step="3">Scan to share<br><span style="color:${AM}">what you need.</span></h1>
<p class="t s" style="left:72px;top:360px;color:${BO}" data-step="3">Help us decide what to build.</p>
<p class="t p" style="left:72px;top:428px;width:560px;color:${BO}" data-step="4">${FACT}</p>
<div class="hn" style="left:72px;top:522px;background-image:linear-gradient(${BO},${BO});color:${EM}" data-step="4"><b>13</b><i>STEPS</i></div>
<div class="qr" style="left:808px;top:72px;width:400px;height:400px;border-radius:12px" data-step="4"></div>
<p class="t p" style="left:808px;top:492px;width:400px;color:${BO}" data-step="4">${CAP}</p>
<p class="t k" style="left:808px;top:570px;width:400px;color:rgba(229,235,232,.72)" data-step="4">${CRED}</p>`);

// 3 street-sign blade
V['n3-street-blade']=head+C(BO,`
<div style="position:absolute;left:0;top:0;width:1290px;height:262px;background:${EM}" data-step="2"></div>
<div style="position:absolute;left:24px;top:24px;width:1242px;height:214px;border-radius:14px;box-shadow:inset 0 0 0 3px ${BO}" data-step="2"></div>
<img class="logo" src="pic/logo-dark.svg" style="left:64px;top:56px;width:96px;height:96px" data-step="4">
<h1 class="t h" style="left:188px;top:56px;font-size:70px;color:${BO};white-space:nowrap" data-step="3">Scan to share <span style="color:${AM}">what you need.</span></h1>
<p class="t s" style="left:188px;top:168px;color:${BO}" data-step="3">Help us decide what to build.</p>
<div class="qr" style="left:64px;top:288px;width:340px;height:340px;border:2px solid ${EM}" data-step="4"></div>
<p class="t p" style="left:444px;top:300px;width:520px;font-size:34px;line-height:1.3;color:${BK}" data-step="4">13 short steps.<br>About 12 minutes.<br>English or Tagalog.<br>Your answers stay anonymous.</p>
<p class="t p" style="left:444px;top:520px;width:520px;color:${EM};font-weight:700" data-step="4">${CAP}</p>
<div class="hn" style="left:1090px;top:300px;background:${EM};color:${BO};box-shadow:inset 0 0 0 4px ${EM},inset 0 0 0 6px ${BO}" data-step="4"><b>13</b><i>STEPS</i></div>
<p class="t k" style="left:444px;top:600px;width:640px;color:${EM}" data-step="4">${CRED}</p>`,.04);

// 4 ledger card
V['n4-ledger-card']=head+C(PA,`
<div style="position:absolute;inset:0;background:repeating-linear-gradient(to bottom,transparent 0,transparent 43px,rgba(19,105,63,.22) 43px,rgba(19,105,63,.22) 44px);background-position:0 20px" data-step="2"></div>
<div style="position:absolute;left:150px;top:0;width:2px;height:671px;background:${EM}" data-step="2"></div>
<img class="logo" src="pic/logo-light.svg" style="left:48px;top:40px" data-step="4">
<h1 class="t h" style="left:184px;top:64px;font-size:74px;color:${DEM}" data-step="3">Scan to share<br>what you need.</h1>
<p class="t s" style="left:184px;top:236px;color:${EM}" data-step="3">Help us decide what to build.</p>
<p class="t p" style="left:184px;top:316px;width:520px;color:${BK}" data-step="4">${FACT}</p>
<div class="hn" style="left:184px;top:508px;background:${EM};color:${PA};transform:rotate(-3deg);box-shadow:inset 0 0 0 4px ${EM},inset 0 0 0 6px ${PA}" data-step="4"><b>13</b><i>STEPS</i></div>
<div class="qr" style="left:796px;top:60px;width:400px;height:400px;border:2px solid ${DEM}" data-step="4"></div>
<p class="t p" style="left:796px;top:484px;width:400px;color:${BK}" data-step="4">${CAP}</p>
<p class="t k" style="left:796px;top:572px;width:430px;color:${EM}" data-step="4">${CRED}</p>`,.07);

// 5 amber notice
V['n5-amber-notice']=head+C(AM,`
<div style="position:absolute;left:0;top:0;width:1290px;height:68px;background:${OA}" data-step="2"></div>
<p class="t k" style="left:48px;top:20px;color:${AM};font-weight:700;letter-spacing:.14em;text-transform:uppercase" data-step="4">Notice to residents &middot; Camella Homes Tibig</p>
<div class="qr" style="left:48px;top:116px;width:440px;height:440px;box-shadow:0 0 0 10px ${OA}" data-step="4"></div>
<p class="t p" style="left:48px;top:580px;width:440px;color:${OA};font-weight:700" data-step="4">${CAP}</p>
<h1 class="t h" style="left:572px;top:112px;font-size:80px;color:${OA}" data-step="3">Scan to share<br><span style="color:${DEM}">what you need.</span></h1>
<p class="t s" style="left:572px;top:312px;color:${OA}" data-step="3">Help us decide what to build.</p>
<p class="t p" style="left:572px;top:384px;width:560px;color:${OA}" data-step="4">${FACT}</p>
<div class="hn" style="left:572px;top:500px;background:${OA};color:${AM}" data-step="4"><b>13</b><i>STEPS</i></div>
<img class="logo" src="pic/logo-light.svg" style="left:1158px;top:560px;width:84px;height:84px;background:${PA};border-radius:12px;padding:4px" data-step="4">
<p class="t k" style="left:716px;top:560px;width:420px;color:${OA}" data-step="4">${CRED}</p>`,.06);

// 6 night gate
V['n6-night-gate']=head+C(BK,`
<div style="position:absolute;left:0;top:0;width:1290px;height:6px;background:${AM}" data-step="2"></div>
<img class="logo" src="pic/logo-dark.svg" style="left:64px;top:52px" data-step="4">
<h1 class="t h" style="left:64px;top:170px;font-size:84px;color:${BO}" data-step="3">Scan to share<br><span style="color:${AM}">what you need.</span></h1>
<p class="t s" style="left:64px;top:364px;color:${BO}" data-step="3">Help us decide what to build.</p>
<p class="t p" style="left:64px;top:432px;width:560px;color:rgba(229,235,232,.82)" data-step="4">${FACT}</p>
<div class="hn" style="left:64px;top:528px;background-image:linear-gradient(${AM},${AM});color:${OA};width:120px;height:88px;box-shadow:inset 0 0 0 4px ${AM},inset 0 0 0 6px ${OA}" data-step="4"><b>13</b><i>STEPS</i></div>
<div class="qr" style="left:826px;top:64px;width:400px;height:400px;border-radius:12px" data-step="4"></div>
<p class="t p" style="left:826px;top:488px;width:400px;color:${BO}" data-step="4">${CAP}</p>
<p class="t k" style="left:826px;top:570px;width:420px;color:rgba(229,235,232,.62)" data-step="4">${CRED}</p>`,.07);

for(const [n,h] of Object.entries(V)){fs.rmSync(n,{recursive:true,force:true});fs.mkdirSync(n+'/pic',{recursive:true});
fs.copyFileSync('../public/images/ReCARES-LOGO_SVG/recares-icon-darkmode.svg',n+'/pic/logo-dark.svg');
fs.copyFileSync('../public/images/ReCARES-LOGO_SVG/recares-icon.svg',n+'/pic/logo-light.svg');
fs.writeFileSync(n+'/piece.html',h);}
