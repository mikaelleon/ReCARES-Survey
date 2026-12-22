import fs from 'fs';
import path from 'path';
import {execFileSync} from 'child_process';
import {fileURLToPath} from 'url';
const here=path.dirname(fileURLToPath(import.meta.url)), root=path.join(here,'..'), hero=path.join(root,'../public/images/hero');
const kit=path.join(process.env.USERPROFILE,'.claude/skills/charles-create-graphics/kit/print.mjs');
const EM='#13693F',DEM='#06180F',AM='#FECA09',OR='#F77F21',BO='#EDE9DF',INK='#121613';
const box=(x,y,w,h,c,extra='')=>`<div style="position:absolute;left:${x}px;top:${y}px;width:${w}px;height:${h}px;background:${c};${extra}"></div>`;
const text=(cls,x,y,color,body,extra='')=>`<p class="t ${cls}" style="left:${x}px;top:${y}px;color:${color};${extra}">${body}</p>`;
const logo=(x,y,s,dark)=>`<img style="position:absolute;left:${x}px;top:${y}px;width:${s}px;height:${s}px" src="pic/logo-${dark?'dark':'light'}.svg">`;
const photo=(n,x,y,w,h,pos='50% 60%')=>`<img style="position:absolute;left:${x}px;top:${y}px;width:${w}px;height:${h}px;object-fit:cover;object-position:${pos}" src="pic/${n}.webp">`;
const S1='For residents of Camella Homes Tibig', S2='Tell us which concerns matter most to you';
const subs=(x,y,c)=>text('s1',x,y,c,S1)+text('s2',x,y+52,c,S2);
const court=(h)=>photo('day',0,0,1200,h,'50% 58%');
const head=(x,y,size,body,c=INK,extra='')=>text('words grot-x',x,y,c,body,`font-size:${size}px;line-height:1;white-space:pre;${extra}`);
const line=(cls,x,y,c,body,size,extra='')=>text(cls,x,y,c,body,`font-size:${size}px;${extra}`);
const green=(s)=>`<span style="color:${EM}">${s}</span>`;
const badge=(x,y,s,pad=14)=>box(x,y,s+pad*2,s+pad*2,BO)+logo(x+pad,y+pad,s,false);
const wide='width:1200px;text-align:center';
const V={
'7a-badge': box(0,0,1200,630,BO)+court(330)+badge(56,238,112,16)
  +head(56,400,98,'Needs Assessment '+green('Survey'))
  +line('s1',56,508,INK,S1,40)+line('s2',56,564,'#3f4a44',S2,34),
};
const page=(w,h,body)=>`<!doctype html><html lang="en" data-fonts="archivo jetbrains-mono" data-seed="4"><head><meta charset="utf-8"><title>ReCARES thumbnail</title>
<link rel="stylesheet" href="/kit/lib/print.css"><script src="/kit/lib/print.js"></script>
<link rel="stylesheet" href="swiss.css"><script src="swiss.js"></script>
<style>*{box-sizing:border-box}.t{position:absolute;margin:0}
.words{line-height:1.02;letter-spacing:-.006em;word-spacing:.1em;text-transform:uppercase;white-space:pre}
.m{font-family:var(--mono);font-weight:700;font-size:28px;line-height:1.45}.s1,.s2{font-family:var(--grot);font-weight:700;font-size:36px;line-height:1.3;letter-spacing:-.01em;white-space:nowrap}.s2{font-weight:500}</style></head><body><print-canvas w="${w}" h="${h}">${body}</print-canvas></body></html>`;
const out=path.join(here,'variations');
const setup=(dir,body,w,h)=>{fs.mkdirSync(path.join(dir,'pic'),{recursive:true});
  for(const f of ['swiss.css','swiss.js']) fs.copyFileSync(path.join(here,f),path.join(dir,f));
  fs.writeFileSync(path.join(dir,'piece.html'),page(w,h,body));};
const render=(dir,file)=>execFileSync('node',[kit,'render',dir,'--scale','1','--jpg','--out',file],{stdio:'ignore'});
fs.mkdirSync(out,{recursive:true});
const names=Object.keys(V);
for(const n of names){const dir=path.join(out,'src',n);setup(dir,V[n]+'<print-grain amount="0.05" size="1.3"></print-grain>',1200,630);
  for(const f of ['logo-dark.svg','logo-light.svg']) fs.copyFileSync(path.join(here,'pic',f),path.join(dir,'pic',f));
  for(const p of ['day','dusk']) fs.copyFileSync(path.join(hero,p+'-1536.webp'),path.join(dir,'pic',p+'.webp'));
  render(dir,path.join(out,n+'.jpg'));console.log(n);}
