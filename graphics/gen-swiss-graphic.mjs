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

const logo=`<img class="logo" src="pic/logo-light.svg" style="left:48px;top:40px" data-step="4">`;
const sub=`<p class="t m ink-solid" style="left:150px;top:44px;width:680px;font-size:20px;line-height:1.4;font-weight:700" data-step="4">${SUB}</p>`;
const hl=(size=80,top=130)=>`<h1 class="t words grot-x ink-solid" style="left:48px;top:${top}px;font-size:${size}px" data-step="3">${T1}\n<span style="color:var(--hot)">${T2}</span></h1>
<p class="t st ink-solid" style="left:48px;top:${top+206}px;font-size:36px" data-step="3">Help us decide what to build.</p>`;
const facts=(w=560)=>`<p class="t m" style="left:48px;top:408px;width:${w}px;font-size:20px" data-step="4">${FACT}</p>`;
const cap=(x,y,w,c='var(--ink)')=>`<p class="t m" style="left:${x}px;top:${y}px;width:${w}px;font-size:20px;color:${c}" data-step="4">${CAP}</p>`;

// g1 four lobes: logo's four leaves as one big cluster, bottom left
{ const s=124,g=8,x0=530,y0=396;
 const lobe=(dx,dy,rad,a,b)=>`<print-gradient class="field" stops="0:${a}, 1:${b}" angle="60" warp="0.05" grain="0.08" coarse="1.5" style="left:${x0+dx*(s+g)}px;top:${y0+dy*(s+g)}px;width:${s}px;height:${s}px;border-radius:${rad}" data-step="2"></print-gradient>`;
 V['g1-lobes']=head+paper(`
${lobe(0,0,'100% 0 100% 0','#2A9A63','#0F5A35')}${lobe(1,0,'0 100% 0 100%','#43B07A','#1B7C4C')}
${lobe(0,1,'0 100% 0 100%','#1B7C4C','#0A3F26')}${lobe(1,1,'100% 0 100% 0','#0F5A35','#06180F')}
${logo}${sub}${hl()}${facts(470)}
${qrblock(842,40,320)}${cap(842,372,380)}${urlp(842,444,380)}`);}

// g2 rings: hairline rings spread from the QR, one solid disc
{ const cx=1050,cy=220;let rings='';[385,440,495].forEach((r,i)=>{rings+=`<div style="position:absolute;left:${cx-r-740}px;top:${cy-r}px;width:${2*r}px;height:${2*r}px;border-radius:50%;border:2px solid var(--hot);opacity:${(.55-i*.12).toFixed(2)}" data-step="5"></div>`;});
 V['g2-rings']=head+paper(`
<div style="position:absolute;left:740px;top:0;width:550px;height:671px;overflow:hidden">${rings}</div>
<print-gradient class="field" stops="0:#2A9A63, 0.5:#0F5A35, 1:#06180F" angle="60" warp="0.06" grain="0.09" coarse="1.6" style="left:${cx-330}px;top:${cy-330}px;width:660px;height:660px;border-radius:50%" data-step="2"></print-gradient>
${logo}${sub}${hl()}${facts(540)}
<div class="hn" style="left:48px;top:520px;width:132px;height:96px" data-step="4"><b>13</b><i class="u">steps</i></div>
${qrblock(900,70,300)}${cap(900,386,300,'var(--bone)')}${urlp(900,446,330,'var(--bone)')}`);}

// g3 homes: 13 houses along the foot, one per step
{ let h='';const w=1290/13;for(let i=0;i<13;i++){const top=560-((i*7)%4)*14,x=i*w;const c0=mix('#2A9A63','#0A3F26',i/12),c1=mix('#1B7C4C','#06180F',i/12);
 h+=`<print-gradient class="field" stops="0:${c0}, 1:${c1}" angle="90" warp="0.04" grain="0.08" coarse="1.5" style="left:${x.toFixed(1)}px;top:${top}px;width:${(w+0.6).toFixed(1)}px;height:${671-top}px;clip-path:polygon(0 28px,50% 0,100% 28px,100% 100%,0 100%)" data-step="2"></print-gradient><p class="t m" style="left:${(x+12).toFixed(1)}px;top:${top+40}px;font-size:20px;color:var(--bone)" data-step="4">${String(i+1).padStart(2,'0')}</p>`;}
 V['g3-homes']=head+paper(`
${logo}${sub}${hl()}${facts(600)}
${qrblock(842,36,330)}${cap(842,384,380)}${urlp(842,456,380)}
${h}`);}

// g4 steps: 13 stepping stones climbing to the QR
{ let d='';for(let i=0;i<13;i++){const t=i/12,x=90+i*54,y=620-Math.pow(t,1.5)*190,s=30+i*3.2;const c=mix('#43B07A','#0A3F26',t);
 d+=`<div style="position:absolute;left:${(x-s/2).toFixed(1)}px;top:${(y-s/2).toFixed(1)}px;width:${s.toFixed(1)}px;height:${s.toFixed(1)}px;border-radius:50%;background:${c}" data-step="5"></div><p class="t m" style="left:${(x-s/2).toFixed(1)}px;top:${(y-s/2).toFixed(1)}px;width:${s.toFixed(1)}px;height:${s.toFixed(1)}px;display:flex;align-items:center;justify-content:center;font-size:${(13+i*.5).toFixed(0)}px;color:var(--bone);line-height:1" data-step="4">${i+1}</p>`;}
 V['g4-steps']=head+paper(`
${logo}${sub}${hl()}${facts(560)}
${d}
${qrblock(870,60,340)}${cap(870,420,340)}${urlp(870,490,340)}`);}

// ---- grid pieces: fb-qr-1..6, n6-plate, g1-lobes, g2-rings. Margins 48. QR 366 at x876 (right edge 1242 = margin),
// top 147 = headline cap top, bottom 513 = top of the foot row. Middle column x660-858 = graphic. Foot row y513-628.
const QX=876,QY=147,QS=366,MX=660,MW=198,MCX=759,MCY=330;
const tile=`<div style="position:absolute;left:40px;top:32px;width:96px;height:96px;background:var(--bone)" data-step="2"></div>`;
const hdr=(src,col,withTile=false)=>`${withTile?tile:''}<img class="logo" src="pic/${src}" style="left:48px;top:40px" data-step="4"><p class="t m" style="left:${withTile?156:150}px;top:44px;width:660px;font-size:20px;line-height:1.4;font-weight:700;color:${col}" data-step="4">${SUB}</p>`;
const hline=(c1,c2,subc,factc,hl='')=>`<h1 class="t words grot-x" style="left:48px;top:130px;font-size:88px;color:${c1}" data-step="3">${T1}
<span style="color:${c2};${hl}">${T2}</span></h1>
<p class="t st" style="left:48px;top:346px;font-size:38px;color:${subc}" data-step="3">Help us decide what to build.</p>
<p class="t m" style="left:48px;top:418px;width:560px;font-size:20px;color:${factc}" data-step="4">${FACT}</p>`;
const TOPICS=['About your household','Experience and services','Neighborhood concerns','House rules &amp; awareness','News &amp; announcements','Online readiness'];
const foot=(plateBg,plateFg,col,bd)=>{let c='';TOPICS.forEach((t,i)=>{c+=`<p class="t m" style="left:${200+(i%3)*222}px;top:${540+Math.floor(i/3)*48}px;width:214px;height:40px;border:1.5px solid ${bd};display:flex;align-items:center;padding:0 9px;font-size:14px;line-height:1;white-space:nowrap;color:${col}" data-step="4">${t}</p>`;});
 return `<div class="hn" style="left:48px;top:514px;width:132px;height:114px;background:${plateBg};color:${plateFg}" data-step="4"><b>13</b><i class="u">steps</i></div>
<p class="t m u" style="left:200px;top:512px;font-size:15px;letter-spacing:.08em;color:${col};opacity:.85" data-step="4">What we'll ask about</p>${c}`;};
const right=(capc,urlc)=>`${qrblock(QX,QY,QS)}<p class="t m" style="left:${QX}px;top:579px;width:${QS}px;font-size:15px;white-space:nowrap;color:${capc}" data-step="4">${CAP}</p><p class="t m" style="left:${QX}px;top:604px;width:${QS}px;font-size:21px;font-weight:700;color:${urlc}" data-step="4">${URL_}</p>`;
const grad=(stops,angle=90)=>`<print-gradient class="field" stops="${stops}" angle="${angle}" warp="0.06" grain="0.09" coarse="1.6" style="left:0;top:0;width:1290px;height:671px" data-step="2"></print-gradient>`;
const blk=(x,y,w,h,c,o=1)=>`<div style="position:absolute;left:${x}px;top:${y}px;width:${w}px;height:${h}px;background:${c};opacity:${o}" data-step="5"></div>`;
const disc=(cx,cy,r,style)=>`<div style="position:absolute;left:${cx-r}px;top:${cy-r}px;width:${2*r}px;height:${2*r}px;border-radius:50%;${style}" data-step="5"></div>`;

const crop=(col)=>[[-18,-18,'border-top,border-left'],[QS-18,-18,'border-top,border-right'],[-18,QS-18,'border-bottom,border-left'],[QS-18,QS-18,'border-bottom,border-right']].map(([dx,dy,b])=>`<div style="position:absolute;left:${QX+dx}px;top:${QY+dy}px;width:36px;height:36px;${b.split(',').map(k=>k+':4px solid '+col).join(';')}" data-step="5"></div>`).join('');
const rules=(col)=>blk(QX,QY-26,QS,6,col)+blk(QX,QY+QS+20,QS,6,col);
// 1 emerald: 13 amber columns rising
{ let g='';for(let i=0;i<13;i++){const h=20+i*17;g+=blk(MX+i*15.4,470-h,10,h,'#FECA09');}
 V['fb-qr-1-emerald']=head+cv(0,`${grad('0:#06180F, 0.55:#0A3F26, 1:#1B7C4C')}${g}
${hdr('logo-dark.svg','var(--bone)')}${hline('var(--bone)','#FECA09','var(--bone)','var(--bone)')}
${foot('#FECA09','var(--ink)','var(--bone)','rgba(237,233,223,.55)')}${right('var(--bone)','#FECA09')}`);}

// 2 amber: target rings, hard emerald block behind the QR
{ let t='';[[99,'#0F5A35'],[76,'#FFD62E'],[53,'#0F5A35'],[30,'#FFD62E'],[9,'#0F5A35']].forEach(([r,c])=>{t+=disc(MCX,MCY,r,`background:${c}`);});
 V['fb-qr-2-amber']=head+cv(0,`${grad('0:#FFD62E, 1:#F5B000')}${t}${rules('#0F5A35')}
${hdr('logo-light.svg','var(--ink)',true)}${hline('var(--ink)','#0F5A35','var(--ink)','var(--ink)')}
${foot('#0F5A35','var(--bone)','var(--ink)','var(--ink)')}${right('var(--ink)','#0F5A35')}`);}

// 3 night: rising dot matrix, orange brackets round the QR
{ let d='';for(let c=0;c<13;c++){const hgt=Math.ceil((c+1)/13*12);for(let r=0;r<12;r++){const lit=r<hgt;d+=`<div style="position:absolute;left:${MX+c*15.4}px;top:${470-(r+1)*16}px;width:8px;height:8px;border-radius:50%;background:${lit?'#F77F21':'#EDE9DF'};opacity:${lit?1:.16}" data-step="5"></div>`;}}
 let br='';[[-16,-16,'border-top,border-left'],[QS-24,-16,'border-top,border-right'],[-16,QS-24,'border-bottom,border-left'],[QS-24,QS-24,'border-bottom,border-right']].forEach(([dx,dy,s])=>{br+=`<div style="position:absolute;left:${QX+dx}px;top:${QY+dy}px;width:40px;height:40px;${s.split(',').map(k=>k+':5px solid #F77F21').join(';')}" data-step="5"></div>`;});
 V['fb-qr-3-night']=head+cv(0,`${grad('0:#07090C, 1:#12201A')}${d}${br}
${hdr('logo-dark.svg','var(--bone)')}${hline('var(--bone)','#F77F21','var(--bone)','var(--bone)')}
${foot('#F77F21','var(--ink)','var(--bone)','rgba(237,233,223,.45)')}${right('var(--bone)','#F77F21')}`);}

// 4 sage: nested squares stepping up-left from the QR's corner
{ const sq=[[3,'#BFD6C6'],[2,'#8FBF9F'],[1,'#43A047']].map(([k,col])=>{const s=QS+k*40;return blk(QX+QS-s,QY+QS-s,s,s,col);}).join('');
 V['fb-qr-4-sage']=head+cv(0,`${grad('0:#E6EFE8, 1:#C9DBCE')}${crop('#0F5A35')}
${hdr('logo-light.svg','#0A2A1A')}${hline('#0A2A1A','#0F5A35','#0A2A1A','#0A2A1A')}
${foot('#0F5A35','var(--bone)','#0A2A1A','#0A2A1A')}${right('#0A2A1A','#0F5A35')}`);}

// 5 orange: 13 stacked bars, hard ink block behind the QR
{ let b='';for(let i=0;i<13;i++){b+=`<div style="position:absolute;left:${MX}px;top:${146+i*25}px;width:${40+i*13}px;height:18px;background:${i<12?'var(--ink)':'var(--bone)'};clip-path:polygon(0 0,100% 0,calc(100% - 14px) 100%,0 100%)" data-step="5"></div>`;}
 V['fb-qr-5-orange']=head+cv(0,`${grad('0:#FA9446, 1:#E5660F')}${b}${rules('var(--ink)')}
${hdr('logo-light.svg','var(--ink)',true)}${hline('var(--ink)','var(--ink)','var(--ink)','var(--ink)','background:var(--bone);padding:0 .1em;margin-left:-.1em')}
${foot('var(--ink)','var(--bone)','var(--ink)','var(--ink)')}${right('var(--ink)','var(--ink)')}`);}

// leaves helper (logo's four leaves)
const leaves=(x0,y0,s,g,cols)=>{const L=(dx,dy,rad,a,b)=>`<print-gradient class="field" stops="0:${a}, 1:${b}" angle="60" warp="0.05" grain="0.08" coarse="1.5" style="left:${x0+dx*(s+g)}px;top:${y0+dy*(s+g)}px;width:${s}px;height:${s}px;border-radius:${rad}" data-step="2"></print-gradient>`;
 return L(0,0,'100% 0 100% 0',...cols[0])+L(1,0,'0 100% 0 100%',...cols[1])+L(0,1,'0 100% 0 100%',...cols[2])+L(1,1,'100% 0 100% 0',...cols[3]);};

// 6 paper: four leaves, amber block behind the QR
V['fb-qr-6-lobes']=head+paper(`
${leaves(MX,200,98,6,[['#FFD62E','#F5B000'],['#2A9A63','#0F5A35'],['#43B07A','#2A9A63'],['#1B7C4C','#06180F']])}
${crop('var(--ink)')}
${hdr('logo-light.svg','var(--ink)')}${hline('var(--ink)','var(--ink)','var(--ink)','var(--ink)','background:#FECA09;padding:0 .1em;margin-left:-.1em')}
${foot('var(--ink)','var(--bone)','var(--ink)','var(--ink)')}${right('var(--ink)','#0F5A35')}`);

// n6 leaf green: giant 13 over a 13-tick ruler
{ let ticks='';for(let i=0;i<13;i++){ticks+=blk(MX+i*(194/12),470,2,i%4===0?16:9,'var(--ink)');}
 V['n6-plate']=head+cv(0,`${grad('0:#5DBB63, 1:#2F8F3E')}
<div class="t words grot-x" style="left:${MX+8}px;top:168px;font-size:232px;line-height:.8;color:var(--ink)" data-step="3">13</div>
<div class="t words grot-x" style="left:${MX}px;top:160px;font-size:232px;line-height:.8;color:var(--bone)" data-step="3">13</div>${ticks}
${blk(QX+14,QY+14,QS,QS,'var(--ink)')}
${hdr('logo-light.svg','var(--ink)',true)}${hline('var(--ink)','var(--ink)','var(--ink)','var(--ink)','background:var(--bone);padding:0 .1em;margin-left:-.1em')}
${foot('var(--ink)','var(--bone)','var(--ink)','var(--ink)')}${right('var(--ink)','var(--ink)')}`);}

// g1 peach: four leaves over 13 dots, hard orange block behind the QR
{ let dots='';for(let i=0;i<13;i++){dots+=disc(MX+5+i*15.5,445,5,`background:${i<12?'#0A0C0F':'#E5660F'}`);}
 V['g1-lobes']=head+cv(0,`${grad('0:#FCEBD6, 1:#F7D3AA')}
${leaves(MX,200,98,6,[['#F77F21','#E5660F'],['#FECA09','#F5B000'],['#43A047','#2E8B3E'],['#0F5A35','#06180F']])}${dots}
${rules('#E5660F')}
${hdr('logo-light.svg','var(--ink)')}${hline('var(--ink)','#C2500A','var(--ink)','var(--ink)')}
${foot('#E5660F','var(--ink)','var(--ink)','var(--ink)')}${right('var(--ink)','#C2500A')}`);}

// g2 deep emerald: filled tonal bands spread from the QR and are cut flat at the QR's foot line;
// the radar is its own opaque bone-and-amber panel on top, so where it overlaps the bands every layer still reads apart.
{ const cx=QX+QS/2,cy=QY+QS/2;
 let bands='';[[350,'#0F5A35'],[290,'#14703F'],[230,'#1B8A4C']].forEach(([r,c])=>{bands+=disc(cx-700,cy,r,`background:${c};border:3px solid #8FE0B0`);});
 const rcy=MCY,rr=92;
 const radar=disc(MCX,rcy,rr+10,'background:#0B3A24')+disc(MCX,rcy,rr,'border:4px solid #EDE9DF')+disc(MCX,rcy,56,'border:3px dashed #FECA09')+blk(MCX-rr,rcy-2,2*rr,4,'#EDE9DF')+blk(MCX-2,rcy-rr,4,2*rr,'#EDE9DF')+disc(MCX+34,rcy-40,11,'background:#FECA09;box-shadow:0 0 0 5px #0B3A24');
 V['g2-rings']=head+cv(0,`${grad('0:#0B3A24, 1:#0D4A2D')}
<div style="position:absolute;left:700px;top:0;width:590px;height:513px;overflow:hidden">${bands}</div>${radar}
${hdr('logo-dark.svg','var(--bone)')}${hline('var(--bone)','#8FE0B0','var(--bone)','var(--bone)')}
${foot('#8FE0B0','var(--ink)','var(--bone)','rgba(237,233,223,.5)')}${right('var(--bone)','#8FE0B0')}`);}

// ---- n1..n5 notices on the shared grid, each with real survey content beside the 13 steps ----
const midList=(label,rows,col,numbered)=>{let o=`<p class="t m u" style="left:${MX}px;top:147px;width:${MW}px;font-size:15px;letter-spacing:.08em;font-weight:700;color:${col}" data-step="4">${label}</p>`;
 rows.forEach((r,i)=>{const y=182+i*82;o+=blk(MX,y-6,MW,2,col,.45);
  o+=numbered?`<div class="t" style="left:${MX}px;top:${y}px;font-family:var(--grot);font-stretch:62%;font-weight:900;font-size:58px;line-height:1;color:${col}" data-step="3">${i+1}</div><p class="t m" style="left:${MX+44}px;top:${y+4}px;width:${MW-44}px;font-size:15px;line-height:1.35;color:${col}" data-step="4">${r}</p>`
   :`<div style="position:absolute;left:${MX}px;top:${y+8}px;width:14px;height:14px;background:${col}" data-step="5"></div><p class="t m" style="left:${MX+26}px;top:${y+2}px;width:${MW-26}px;font-size:15px;line-height:1.35;color:${col}" data-step="4">${r}</p>`;});
 return o;};

// n1 columns: how it works, 13 numbered columns along the very foot, hard emerald block behind the QR
{ let cols='';const w=1290/13;for(let i=0;i<13;i++){const c1=mix('#2E9F68','#0B3B24',i/12),c0=mix('#3FB07A','#0F5A35',i/12);
 cols+=`<print-gradient class="field" stops="0:${c0}, 1:${c1}" angle="90" warp="0.04" grain="0.08" coarse="1.5" style="left:${(i*w).toFixed(1)}px;top:641px;width:${(w+0.6).toFixed(1)}px;height:30px" data-step="2"></print-gradient><p class="t m" style="left:${(i*w+8).toFixed(1)}px;top:647px;font-size:13px;line-height:1.4;color:var(--bone)" data-step="4">${String(i+1).padStart(2,'0')}</p>`;}
 V['n1-columns']=head+paper(`${blk(QX+14,QY+14,QS,QS,'#0F5A35')}${midList('How it works',['Scan the code with your phone camera','Answer 13 short steps','Help us decide what to build'],'var(--ink)',true)}
${hdr('logo-light.svg','var(--ink)')}${hline('var(--ink)','#0F5A35','var(--ink)','var(--ink)')}
${foot('#0F5A35','var(--bone)','var(--ink)','var(--ink)')}${right('var(--ink)','#0F5A35')}${cols}`);}

// n2 disc: a disc running off the right edge under the QR, "also in the survey" beside the text
{ V['n2-disc']=head+paper(`
<div style="position:absolute;left:700px;top:0;width:590px;height:513px;overflow:hidden"><print-gradient class="field" stops="0:#2A9A63, 0.5:#0F5A35, 1:#06180F" angle="60" warp="0.06" grain="0.09" coarse="1.6" style="left:${1120-700-260}px;top:${330-260}px;width:520px;height:520px;border-radius:50%" data-step="2"></print-gradient></div>
${midList('Also in the survey',['Accessibility needs','Privacy and data','Follow-up interview'],'var(--ink)',false)}
${hdr('logo-light.svg','var(--ink)')}${hline('var(--ink)','#0F5A35','var(--ink)','var(--ink)')}
${foot('#0F5A35','var(--bone)','var(--ink)','var(--ink)')}${right('var(--ink)','#0F5A35')}`);}

// n3 ruler: emerald field with 13 numbered ticks beside the QR, cut at the foot-row line
{ let tk='';for(let i=0;i<13;i++){const y=150+i*25;tk+=blk(662,y,i%4===0?44:26,2,'var(--bone)',.8)+`<p class="t m" style="left:722px;top:${y-9}px;font-size:15px;color:var(--bone);opacity:.9;line-height:1.2" data-step="4">${String(i+1).padStart(2,'0')}</p>`;}
 V['n3-ruler']=head+paper(`
<print-gradient class="field" stops="0:#2A9A63, 0.35:#0F5A35, 0.8:#0A3F26, 1:#06180F" angle="84" warp="0.08" grain="0.09" coarse="1.6" style="left:640px;top:128px;width:650px;height:385px" data-step="2"></print-gradient>${tk}
${hdr('logo-light.svg','var(--ink)')}${hline('var(--ink)','#0F5A35','var(--ink)','var(--ink)')}
${foot('#0F5A35','var(--bone)','var(--ink)','var(--ink)')}${right('var(--ink)','#0F5A35')}`);}

// n4 checklist: 13 ruled checkbox rows, hard ink block behind the QR
{ let rows='';for(let i=0;i<13;i++){const y=146+i*25;rows+=`<p class="t m" style="left:${MX}px;top:${y+2}px;font-size:15px;line-height:1.2" data-step="4">${String(i+1).padStart(2,'0')}</p>`+blk(MX+30,y+20,150,1.5,'var(--ink)',.4)+`<div style="position:absolute;left:${MX+182}px;top:${y+3}px;width:16px;height:16px;border:2px solid var(--ink)" data-step="5"></div>`;}
 V['n4-checklist']=head+paper(`${blk(QX+14,QY+14,QS,QS,'var(--ink)')}${rows}
${hdr('logo-light.svg','var(--ink)')}${hline('var(--ink)','#0F5A35','var(--ink)','var(--ink)')}
${foot('#0F5A35','var(--bone)','var(--ink)','var(--ink)')}${right('var(--ink)','#0F5A35')}`);}

// n5 night horizon: a sun rising over a horizon line in the middle column
{ const hy=470;const sun=[[96,'#EDE9DF'],[72,'#FECA09'],[48,'#EDE9DF'],[24,'#FECA09']].map(([r,c])=>`<div style="position:absolute;left:${MCX-r}px;top:${hy-r}px;width:${2*r}px;height:${2*r}px;border-radius:50%;background:${c}" data-step="5"></div>`).join('');
 V['n5-horizon']=head+cv(0,`
<print-gradient class="field" stops="0:#06180F, 0.62:#06180F, 0.88:#0F5A35, 1:#2A9A63" angle="90" warp="0.07" grain="0.09" coarse="1.6" style="left:0;top:0;width:1290px;height:671px" data-step="2"></print-gradient>
<div style="position:absolute;left:${MX}px;top:${hy-100}px;width:${MW}px;height:100px;overflow:hidden">${sun.replace(/top:(\d+)px/g,(m,t)=>`top:${t-(hy-100)}px`).replace(/left:(\d+)px/g,(m,l)=>`left:${l-MX}px`)}</div>${blk(MX,hy,MW,3,'var(--bone)',.8)}
${blk(QX+14,QY+14,QS,QS,'#7DC9A0',.9)}
${hdr('logo-dark.svg','var(--bone)')}${hline('var(--bone)','#7DC9A0','var(--bone)','var(--bone)')}
${foot('var(--bone)','var(--ink)','var(--bone)','rgba(237,233,223,.5)')}${right('var(--bone)','var(--bone)')}`);}

// ---- notices n1..n6, take 3: the QR sits on a plinth with 48 px padding on every side (left, top, bottom; right bleeds to the sheet edge,
// which is the 48 px margin). Plinth x828-1290, y99-561; QR x876-1242, y147-513. Caption and link hang from the QR's left edge.
const PX=828,PY=99,PW=462,PH=462,NMW=150;
const foot2=(plateBg,plateFg,col,bd)=>{let c='';TOPICS.forEach((t,i)=>{c+=`<p class="t m" style="left:${180+(i%3)*212}px;top:${540+Math.floor(i/3)*48}px;width:204px;height:40px;border:1.5px solid ${bd};display:flex;align-items:center;padding:0 8px;font-size:13px;line-height:1;white-space:nowrap;color:${col}" data-step="4">${t}</p>`;});
 return `<div class="hn" style="left:48px;top:514px;width:116px;height:114px;background:${plateBg};color:${plateFg}" data-step="4"><b>13</b><i class="u">steps</i></div>
<p class="t m u" style="left:180px;top:512px;font-size:15px;letter-spacing:.08em;color:${col};opacity:.85" data-step="4">What we'll ask about</p>${c}`;};
const right2=(capc,urlc)=>`${qrblock(QX,QY,QS)}<p class="t m" style="left:${QX}px;top:579px;width:${QS}px;font-size:15px;white-space:nowrap;color:${capc}" data-step="4">${CAP}</p><p class="t m" style="left:${QX}px;top:604px;width:${QS}px;font-size:21px;font-weight:700;color:${urlc}" data-step="4">${URL_}</p>`;
const mini=(label,rows,col,numbered)=>{let o=`<p class="t m u" style="left:${MX}px;top:147px;width:${NMW}px;font-size:15px;letter-spacing:.08em;font-weight:700;color:${col}" data-step="4">${label}</p>`;
 rows.forEach((r,i)=>{const y=182+i*82;o+=blk(MX,y-6,NMW,2,col,.45);
  o+=numbered?`<div class="t" style="left:${MX}px;top:${y}px;font-family:var(--grot);font-stretch:62%;font-weight:900;font-size:58px;line-height:1;color:${col}" data-step="3">${i+1}</div><p class="t m" style="left:${MX+40}px;top:${y+4}px;width:${NMW-40}px;font-size:14px;line-height:1.35;color:${col}" data-step="4">${r}</p>`
   :`<div style="position:absolute;left:${MX}px;top:${y+8}px;width:14px;height:14px;background:${col}" data-step="5"></div><p class="t m" style="left:${MX+24}px;top:${y+2}px;width:${NMW-24}px;font-size:14px;line-height:1.35;color:${col}" data-step="4">${r}</p>`;});return o;};

// n1: plinth of 13 numbered gradient columns, QR on top; numbers sit in the bottom pad
{ let cols='';const w=PW/13;for(let i=0;i<13;i++){const c1=mix('#1E7F52','#0B3B24',i/12),c0=mix('#2A8F5C','#0F5A35',i/12);
 cols+=`<print-gradient class="field" stops="0:${c0}, 1:${c1}" angle="90" warp="0.04" grain="0.08" coarse="1.5" style="left:${(PX+i*w).toFixed(1)}px;top:0;width:${(w+0.6).toFixed(1)}px;height:671px" data-step="2"></print-gradient><p class="t m" style="left:${(PX+i*w).toFixed(1)}px;top:636px;width:${w.toFixed(1)}px;text-align:center;font-size:13px;color:var(--bone);line-height:1.4" data-step="4">${String(i+1).padStart(2,'0')}</p>`;}
 V['n1-columns']=head+paper(`${cols}${mini('How it works',['Scan the code','Answer 13 short steps','Help us decide'],'var(--ink)',true)}
${hdr('logo-light.svg','var(--ink)')}${hline('var(--ink)','#0F5A35','var(--ink)','var(--ink)')}
${foot2('#0F5A35','var(--bone)','var(--ink)','var(--ink)')}${right2('var(--bone)','var(--bone)')}`);}

// n2: a dome concentric with the QR, inscribed in the plinth
V['n2-disc']=head+paper(`
<print-gradient class="field" stops="0:#2A9A63, 0.5:#0F5A35, 1:#06180F" angle="60" warp="0.06" grain="0.09" coarse="1.6" style="left:${PX}px;top:${PY}px;width:${PW}px;height:${PH}px;border-radius:50%" data-step="2"></print-gradient>
${mini('Also inside',['Accessibility needs','Privacy and data','Follow-up interview'],'var(--ink)',false)}
${hdr('logo-light.svg','var(--ink)')}${hline('var(--ink)','#0F5A35','var(--ink)','var(--ink)')}
${foot2('#0F5A35','var(--bone)','var(--ink)','var(--ink)')}${right2('var(--ink)','#0F5A35')}`);

// n3: emerald plinth, a 13-tick ruler on paper ending at its edge
{ let tk='';for(let i=0;i<13;i++){const y=150+i*25;tk+=`<p class="t m" style="left:${MX}px;top:${y-9}px;font-size:15px;line-height:1.2" data-step="4">${String(i+1).padStart(2,'0')}</p>`+blk(MX+36,y,PX-12-(MX+36)-(i%4===0?0:24),2,'var(--ink)',.75);}
 V['n3-ruler']=head+paper(`
<print-gradient class="field" stops="0:#2A9A63, 0.35:#0F5A35, 0.8:#0A3F26, 1:#06180F" angle="84" warp="0.08" grain="0.09" coarse="1.6" style="left:${PX}px;top:0;width:${PW}px;height:671px" data-step="2"></print-gradient>${tk}
${hdr('logo-light.svg','var(--ink)')}${hline('var(--ink)','#0F5A35','var(--ink)','var(--ink)')}
${foot2('#0F5A35','var(--bone)','var(--ink)','var(--ink)')}${right2('var(--bone)','var(--bone)')}`);}

// n4: ink plinth, 13 ruled checkbox rows
{ let rows='';for(let i=0;i<13;i++){const y=146+i*25;rows+=`<p class="t m" style="left:${MX}px;top:${y+2}px;font-size:15px;line-height:1.2" data-step="4">${String(i+1).padStart(2,'0')}</p>`+blk(MX+30,y+20,96,1.5,'var(--ink)',.4)+`<div style="position:absolute;left:${MX+134}px;top:${y+3}px;width:16px;height:16px;border:2px solid var(--ink)" data-step="5"></div>`;}
 V['n4-checklist']=head+paper(`${rules('var(--ink)')}${rows}
${hdr('logo-light.svg','var(--ink)')}${hline('var(--ink)','#0F5A35','var(--ink)','var(--ink)')}
${foot2('#0F5A35','var(--bone)','var(--ink)','var(--ink)')}${right2('var(--ink)','#0F5A35')}`);}

// n5: night ground, bone plinth, a sun rising on a horizon in the middle column
{ const hy=470,cx=MX+NMW/2;const sun=[[72,'#EDE9DF'],[54,'#FECA09'],[36,'#EDE9DF'],[18,'#FECA09']].map(([r,c])=>`<div style="position:absolute;left:${cx-r-MX}px;top:${100-r}px;width:${2*r}px;height:${2*r}px;border-radius:50%;background:${c}" data-step="5"></div>`).join('');
 V['n5-horizon']=head+cv(0,`
<print-gradient class="field" stops="0:#06180F, 0.62:#06180F, 0.88:#0F5A35, 1:#2A9A63" angle="90" warp="0.07" grain="0.09" coarse="1.6" style="left:0;top:0;width:1290px;height:671px" data-step="2"></print-gradient>
<div style="position:absolute;left:${MX}px;top:${hy-100}px;width:${NMW}px;height:100px;overflow:hidden">${sun}</div>${blk(MX,hy,NMW,3,'var(--bone)',.8)}
${blk(PX,0,PW,671,'#7DC9A0')}
${hdr('logo-dark.svg','var(--bone)')}${hline('var(--bone)','#7DC9A0','var(--bone)','var(--bone)')}
${foot2('var(--bone)','var(--ink)','var(--bone)','rgba(237,233,223,.5)')}${right2('var(--ink)','#0F5A35')}`);}

// n6: leaf green, ink plinth, giant 13 over a ruler
{ let ticks='';for(let i=0;i<13;i++){ticks+=blk(MX+i*(NMW-2)/12,470,2,i%4===0?16:9,'var(--ink)');}
 V['n6-plate']=head+cv(0,`${grad('0:#5DBB63, 1:#2F8F3E')}${crop('var(--ink)')}
<div class="t words grot-x" style="left:${MX+6}px;top:182px;font-size:176px;line-height:.8;color:var(--ink)" data-step="3">13</div>
<div class="t words grot-x" style="left:${MX}px;top:176px;font-size:176px;line-height:.8;color:var(--bone)" data-step="3">13</div>${ticks}
${hdr('logo-light.svg','var(--ink)',true)}${hline('var(--ink)','var(--ink)','var(--ink)','var(--ink)','background:var(--bone);padding:0 .1em;margin-left:-.1em')}
${foot2('var(--ink)','var(--bone)','var(--ink)','var(--ink)')}${right2('var(--ink)','var(--ink)')}`);}

// ---- g3 + g4, calm version: header, headline, subhead, facts, QR on plinth, one graphic along the foot. No topic row, plate or side labels.
{ let hs='';const n=13,gap=8,w=(732-gap*(n-1))/n;
 for(let i=0;i<n;i++){const h=56+i*4+((i*5)%3)*8,x=48+i*(w+gap),top=620-h,c=i===12?'#E5660F':'#0F5A35';
  hs+=`<div style="position:absolute;left:${x.toFixed(1)}px;top:${top+18}px;width:${w.toFixed(1)}px;height:${h-18}px;background:${c}" data-step="5"></div><div style="position:absolute;left:${x.toFixed(1)}px;top:${top}px;width:${w.toFixed(1)}px;height:20px;background:${i===12?'#7A2E05':'#06180F'};clip-path:polygon(0 100%,50% 0,100% 100%)" data-step="5"></div>`;}
 V['g3-homes']=head+cv(0,`${grad('0:#FDE8D8, 0.6:#F9CFC0, 1:#F0A99A')}${rules('#B6361F')}${hs}${blk(48,620,732,3,'#0A0C0F')}
${hdr('logo-light.svg','var(--ink)')}${hline('var(--ink)','#B6361F','var(--ink)','var(--ink)')}${right2('var(--ink)','#B6361F')}`);}
{ let st='';const n=13;for(let i=0;i<n;i++){const r=5+i*1.1,cx=60+i*(708/12),cy=590;st+=`<div style="position:absolute;left:${(cx-r).toFixed(1)}px;top:${(cy-r).toFixed(1)}px;width:${(2*r).toFixed(1)}px;height:${(2*r).toFixed(1)}px;border-radius:50%;background:${i===12?'#FECA09':'#8FD3C4'};opacity:${i===12?1:(.4+i*.045).toFixed(2)}" data-step="5"></div>`;}
 V['g4-steps']=head+cv(0,`${grad('0:#062A2A, 1:#0D4D49')}${crop('#FECA09')}${blk(48,590,732,2,'#8FD3C4',.35)}${st}
${hdr('logo-dark.svg','var(--bone)')}${hline('var(--bone)','#FECA09','var(--bone)','var(--bone)')}${right2('var(--bone)','#8FD3C4')}`);}

// ---- look-d amber: same amber-into-paper colourway, ink type and amber cells, rebuilt on the plinth grid ----
{ let cells='';const cw=56,cg=4;for(let i=0;i<13;i++){const lit=i>=10;cells+=`<div style="position:absolute;left:${48+i*(cw+cg)}px;top:556px;width:${cw}px;height:52px;background:${lit?'#FECA09':'var(--ink)'};color:${lit?'var(--ink)':'var(--bone)'};font-family:var(--mono);font-size:16px;font-weight:700;display:flex;align-items:center;padding:0 9px;box-sizing:border-box" data-step="4">${i+1}</div>`;}
 V['look-d-neoswiss-amber']=head+cv(0,`<print-paper class="sheet" color="var(--paper)" style="inset:0">
<print-gradient class="field overprint" stops="0:#FECA09, 0.6:#FFD43A, 0.745:#FFFFFF, 1:#FFFFFF" angle="90" warp="0.1" grain="0.1" coarse="1.8" style="left:0;top:0;width:1290px;height:671px" data-step="2"></print-gradient>
${rules('var(--ink)')}
${tile}<img class="logo" src="pic/logo-light.svg" style="left:48px;top:40px" data-step="4"><p class="t m" style="left:156px;top:44px;width:640px;font-size:20px;line-height:1.4;font-weight:700;color:var(--ink)" data-step="4">${SUB}</p>
<h1 class="t st ink-solid" style="left:48px;top:128px;font-size:96px;line-height:1.1;width:760px" data-step="3">Scan to share<br>what you need.</h1>
<p class="t st ink-solid" style="left:48px;top:358px;font-size:42px" data-step="3">Help us decide what to build.</p>
<p class="t m ink" style="left:48px;top:424px;width:700px;line-height:1.4;text-transform:none;font-size:20px" data-step="4">${FACT}</p>
<p class="t m ink" style="left:${48+10*(cw+cg)}px;top:528px;font-size:15px;font-weight:700;text-transform:none" data-step="4">11–13 min</p>${cells}
${qrblock(QX,QY,QS)}<p class="t m" style="left:${QX}px;top:579px;width:${QS}px;font-size:15px;white-space:nowrap;color:var(--ink)" data-step="4">${CAP}</p><p class="t m" style="left:${QX}px;top:604px;width:${QS}px;font-size:21px;font-weight:700;color:var(--ink)" data-step="4">${URL_}</p>
</print-paper>`);}

// ---- three simple variations: header, headline, subhead, facts, QR bare on the ground, caption, link, ONE small element ----
// white: one orange rule with its label
V['simple-2-white']=head+cv(0,`${grad('0:#E9E7E0, 1:#D8D5CA')}
<p class="t m" style="left:48px;top:560px;font-size:15px;letter-spacing:.04em;color:var(--ink)" data-step="4">13 steps · about 12 minutes</p>${blk(48,590,732,8,'#F77F21')}
${hdr('logo-light.svg','var(--ink)')}${hline('var(--ink)','#E5660F','var(--ink)','var(--ink)')}${right2('var(--ink)','#E5660F')}`);
// variations of simple-2-white: same layout, new colourways. v(ground stops, text, accent, logo file)
const simp=(g,ink,acc,logo)=>head+cv(0,`${grad(g)}
<p class="t m" style="left:48px;top:560px;font-size:15px;letter-spacing:.04em;color:${ink}" data-step="4">13 steps · about 12 minutes</p>${blk(48,590,732,8,acc)}
${hdr(logo,ink)}${hline(ink,acc,ink,ink)}${right2(ink,acc)}`);
V['simple-2a-stone']=simp('0:#EAE4D6, 1:#D4CAB2','#10241A','#0F5A35','logo-light.svg');
V['simple-2b-charcoal']=simp('0:#1C201E, 1:#0E1110','#EDE9DF','#FECA09','logo-dark.svg');
V['simple-2c-sky']=simp('0:#E3EDF2, 1:#C8D9E2','#0D1F2A','#E5502A','logo-light.svg');
V['simple-2d-green']=simp('0:#1F8A55, 1:#0C4A2C','#EDE9DF','#FECA09','logo-dark.svg');

for(const [n,h] of Object.entries(V)){fs.rmSync(n,{recursive:true,force:true});fs.mkdirSync(n+'/pic',{recursive:true});
fs.copyFileSync(S+'/swiss.css',n+'/swiss.css');fs.copyFileSync(S+'/swiss.js',n+'/swiss.js');
fs.copyFileSync('../public/images/ReCARES-LOGO_SVG/recares-icon-darkmode.svg',n+'/pic/logo-dark.svg');
fs.copyFileSync('../public/images/ReCARES-LOGO_SVG/recares-icon.svg',n+'/pic/logo-light.svg');
fs.writeFileSync(n+'/piece.html',h);}
