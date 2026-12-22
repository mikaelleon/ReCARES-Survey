import fs from 'fs';
const EM='#13693F',DEM='#0E4A2D',LG='#43A047',AM='#FECA09',OR='#F77F21',BO='#E5EBE8',BK='#0A0C0F',OA='#2b1503';
const head=`<!doctype html><html lang="en" data-fonts="archivo" data-seed="4"><head><meta charset="utf-8"><title>ReCARES graphic</title>
<link rel="stylesheet" href="/kit/lib/print.css"><script src="/kit/lib/print.js"></script>
<style>
@import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;700&display=swap');
*{box-sizing:border-box}
.t{position:absolute;margin:0;font-family:'Plus Jakarta Sans',sans-serif}
.h{font-weight:700;letter-spacing:-.03em;line-height:1.1;font-size:86px}
.s{font-weight:700;letter-spacing:-.02em;line-height:1.15;font-size:36px}
.p{font-weight:400;font-size:22px;line-height:1.4}
.qr{position:absolute;background:#fff}
.logo{position:absolute;width:80px;height:80px}
svg.g{position:absolute;left:0;top:0;width:1290px;height:671px}
</style></head><body>`;
const C=(ground,inner,g=.05)=>`<print-canvas w="1290" h="671" ground="${ground}" ground-texture="flat">${inner}<print-grain amount="${g}" size="1.3" data-step="6"></print-grain></print-canvas></body></html>`;
const SH='box-shadow:0 0 0 1px rgba(0,0,0,.06),0 2px 4px rgba(0,0,0,.06),0 12px 28px -6px rgba(0,0,0,.16)';
const FACT='13 short steps, about 12 minutes, in English or Tagalog. Your answers stay anonymous.';
const CAP='Point your phone camera at the square.';
const CRED='ReCARES · University of Batangas';
const V={};

// lobe: square with three rounded corners, the square corner facing the centre
const lobe=(x,y,s,r,corner,fill)=>{const R=r;const [a,b,c,d]=[0,0,0,0];
 const x2=x+s,y2=y+s;let p;
 if(corner==='br')p=`M${x} ${y+R}Q${x} ${y} ${x+R} ${y}H${x2-R}Q${x2} ${y} ${x2} ${y+R}V${y2-R}Q${x2} ${y2} ${x2-R} ${y2}H${x+R}Q${x} ${y2} ${x} ${y2-R}Z`;
 return p;};
const pathLobe=(x,y,s,r,sq,fill)=>{ // sq = which corner is square: tl,tr,bl,br
 const t=['tl','tr','br','bl'].map(k=>k===sq?0:r);
 const [tl,tr,br,bl]=t;
 return `<path d="M${x+tl} ${y}H${x+s-tr}Q${x+s} ${y} ${x+s} ${y+tr}V${y+s-br}Q${x+s} ${y+s} ${x+s-br} ${y+s}H${x+bl}Q${x} ${y+s} ${x} ${y+s-bl}V${y+tl}Q${x} ${y} ${x+tl} ${y}Z" fill="${fill}"/>`;};

// g1 quatrefoil of lobes, off-white sheet
{ const x0=48,y0=352,s=148,gap=8,r=70;
 V['g1-lobes']=head+C(BO,`
<img class="logo" src="pic/logo-light.svg" style="left:48px;top:40px" data-step="4">
<h1 class="t h" style="left:48px;top:150px;color:${DEM}" data-step="3">Scan to share<br><span style="color:${EM}">what you need.</span></h1>
<p class="t s" style="left:48px;top:358px;color:${OA}" data-step="3">Help us decide what to build.</p>
<svg class="g" viewBox="0 0 1290 671" data-step="2">${pathLobe(48,448,98,46,'br',EM)}${pathLobe(154,448,98,46,'bl',AM)}${pathLobe(48,554,98,46,'tr',OR)}${pathLobe(154,554,98,46,'tl',LG)}</svg>
<p class="t p" style="left:300px;top:452px;width:420px;color:${BK}" data-step="4">${FACT}</p>
<div class="qr" style="left:826px;top:48px;width:400px;height:400px;border:2px solid ${EM};${SH}" data-step="4"></div>
<p class="t p" style="left:826px;top:470px;width:400px;color:${BK};font-weight:700" data-step="4">${CAP}</p>
<p class="t p" style="left:826px;top:600px;width:400px;font-size:18px;color:${EM}" data-step="4">${CRED}</p>`);}

// g2 concentric rings radiating from the QR
{ const cx=1026,cy=246;let rings='';const cols=['#0F5A35','#13693F','#1B7C4C','#2A9A63'];
 [560,470,380,300].forEach((r,i)=>{rings+=`<circle cx="${cx}" cy="${cy}" r="${r}" fill="${cols[i]}"/>`});

 V['g2-rings']=head+C(DEM,`
<svg class="g" viewBox="0 0 1290 671" data-step="2">${rings}</svg>
<img class="logo" src="pic/logo-dark.svg" style="left:48px;top:40px" data-step="4">
<h1 class="t h" style="left:48px;top:150px;color:${BO}" data-step="3">Scan to share<br><span style="color:${AM}">what you need.</span></h1>
<p class="t s" style="left:48px;top:358px;color:${BO}" data-step="3">Help us decide what to build.</p>
<p class="t p" style="left:48px;top:440px;width:500px;color:rgba(229,235,232,.86)" data-step="4">${FACT}</p>
<div class="qr" style="left:${cx-190}px;top:${cy-190}px;width:380px;height:380px;border-radius:12px;box-shadow:0 0 0 8px ${AM}" data-step="4"></div>
<p class="t p" style="left:${cx-190}px;top:462px;width:380px;color:${BO};font-weight:700" data-step="4">${CAP}</p>
<p class="t p" style="left:48px;top:604px;width:500px;font-size:18px;color:rgba(229,235,232,.7)" data-step="4">${CRED}</p>`);}

// g3 skyline of homes
{ let h='';const base=671;const hs=[[0,150,96,EM],[150,110,76,DEM],[260,170,110,LG],[430,120,84,EM],[550,150,98,DEM],[700,100,70,EM],[800,160,104,LG],[960,120,80,DEM],[1080,210,100,EM]];
 let wins='';
 for(const [x,w,hh,c] of hs){const top=base-hh-30;
  h+=`<rect x="${x}" y="${top+36}" width="${w}" height="${hh-6+30}" fill="${c}"/><polygon points="${x-6},${top+38} ${x+w/2},${top-6} ${x+w+6},${top+38}" fill="${c}" stroke="${BO}" stroke-width="0"/>`;
  wins+=`<rect x="${x+w*0.2}" y="${top+60}" width="16" height="20" rx="3" fill="${AM}"/>`+(w>110?`<rect x="${x+w*0.62}" y="${top+60}" width="16" height="20" rx="3" fill="${AM}" opacity=".9"/>`:'')+`<rect x="${x+w/2-9}" y="${base-34}" width="18" height="34" rx="3" fill="${BO}" opacity=".85"/>`;}
 V['g3-homes']=head+C('#DCE9E1',`
<svg class="g" viewBox="0 0 1290 671" data-step="2"><circle cx="1130" cy="452" r="86" fill="${AM}" opacity=".0"/>${h}${wins}</svg>
<img class="logo" src="pic/logo-light.svg" style="left:48px;top:40px" data-step="4">
<h1 class="t h" style="left:48px;top:150px;color:${DEM}" data-step="3">Scan to share<br><span style="color:${EM}">what you need.</span></h1>
<p class="t s" style="left:48px;top:358px;color:${OA}" data-step="3">Help us decide what to build.</p>
<p class="t p" style="left:48px;top:416px;width:640px;color:${BK}" data-step="4">${FACT}</p>
<div class="qr" style="left:826px;top:40px;width:380px;height:380px;border:2px solid ${EM};${SH}" data-step="4"></div>
<p class="t p" style="left:826px;top:436px;width:380px;color:${BK};font-weight:700" data-step="4">${CAP}</p>
<p class="t p" style="left:826px;top:520px;width:380px;font-size:18px;color:${EM}" data-step="4">${CRED}</p>`);}

// g4 thirteen stepping stones leading to the QR
{ let st='';const pts=[];for(let i=0;i<13;i++){const t=i/12;const x=70+t*(750-70);const y=622-Math.pow(t,1.4)*160+Math.sin(t*Math.PI*2)*22;pts.push([x,y]);}
 pts.forEach(([x,y],i)=>{const r=10+i*1.6;const last=i===12;st+=`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(1)}" fill="${i<10?BO:AM}" opacity="${(0.55+i*0.037).toFixed(2)}"/>`;});
 V['g4-steps']=head+C(EM,`
<svg class="g" viewBox="0 0 1290 671" data-step="2">${st}</svg>
<img class="logo" src="pic/logo-dark.svg" style="left:48px;top:40px" data-step="4">
<h1 class="t h" style="left:48px;top:150px;color:${BO}" data-step="3">Scan to share<br><span style="color:${AM}">what you need.</span></h1>
<p class="t s" style="left:48px;top:358px;color:${BO}" data-step="3">Help us decide what to build.</p>
<p class="t p" style="left:826px;top:508px;width:400px;color:${BO}" data-step="4">${FACT}</p>
<div class="qr" style="left:826px;top:40px;width:400px;height:400px;border-radius:12px;box-shadow:0 0 0 8px ${AM}" data-step="4"></div>
<p class="t p" style="left:826px;top:468px;width:400px;color:${BO};font-weight:700;" data-step="4">Point your camera at the square.</p>
<p class="t p" style="left:826px;top:620px;width:400px;font-size:18px;color:rgba(229,235,232,.72)" data-step="4">${CRED}</p>`,.06);}

for(const [n,h] of Object.entries(V)){fs.rmSync(n,{recursive:true,force:true});fs.mkdirSync(n+'/pic',{recursive:true});
fs.copyFileSync('../public/images/ReCARES-LOGO_SVG/recares-icon-darkmode.svg',n+'/pic/logo-dark.svg');
fs.copyFileSync('../public/images/ReCARES-LOGO_SVG/recares-icon.svg',n+'/pic/logo-light.svg');
fs.writeFileSync(n+'/piece.html',h);}
