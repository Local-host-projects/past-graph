// 2D overlay in a fixed 1080x1920 layout. Every block records its box so overlaps can be audited.
import {C} from './kit.js';
export const cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),lerp=(a,b,p)=>a+(b-a)*p;
export const sm=p=>{p=cl(p);return p*p*(3-2*p)},back=p=>{p=cl(p);return 1+2.4*(p-1)**3+1.4*(p-1)**2};
export function makeUI(g){
 const boxes=[];
 const panel=(x,y,w,h,{r=24,fill=C.card,sh=8,lw=4,stroke=C.ink}={})=>{if(sh){g.beginPath();g.roundRect(x+sh*.75,y+sh,w,h,r);g.fillStyle='rgba(32,26,17,.16)';g.fill()}g.beginPath();g.roundRect(x,y,w,h,r);g.fillStyle=fill;g.fill();if(lw){g.lineWidth=lw;g.strokeStyle=stroke;g.stroke()}};
 const text=(s,x,y,{size=40,f='I',w=700,color=C.ink,align='center',ls=0,max}={})=>{g.font=`${w} ${size}px ${f}`;g.letterSpacing=ls+'px';if(max)while(g.measureText(s).width>max&&size>18){size-=2;g.font=`${w} ${size}px ${f}`}g.fillStyle=color;g.textAlign=align;g.textBaseline='middle';g.fillText(s,x,y);g.letterSpacing='0px'};
 const width=(s,size,f='I')=>{g.font=`700 ${size}px ${f}`;return g.measureText(s).width};
 const hits=(a,b)=>a[1]<b[3]&&a[3]>b[1]&&a[2]<b[4]&&a[4]>b[2];
 const rec=(n,x,y,w,h)=>boxes.push([n,x,y,x+w,y+h]);
 function chip(s,x,y,p,{fill=C.leaf,rot=0,size=40,name='sticker'}={}){if(p<=0)return;const w=Math.min(960,width(s,size)+56);rec(name+':'+s,x-w/2,y-size*.9,w,size*1.8);g.save();g.translate(x,y);g.rotate(rot);g.scale(back(p),back(p));panel(-w/2,-size*.9,w,size*1.8,{r:99,fill,sh:6});text(s,0,2,{size,max:w-40});g.restore()}
 return{boxes,panel,text,chip,hits,
  clear(){boxes.length=0},
  header(kicker,title,p){rec('header',90,118,900,200);panel(90,118,900,200,{r:34,fill:'rgba(255,252,243,.95)'});text(kicker.toUpperCase(),540,165,{f:'M',size:26,ls:3,color:C.zestDark,max:840});g.globalAlpha=sm(p);text(title,540,250+(1-sm(p))*18,{f:'B',w:800,size:76,ls:-2,max:830});g.globalAlpha=1},
  stickers(list){list.slice(-3).forEach((s,i)=>chip(s.text,540,400+i*100,s.p,{fill:s.style==='card'?C.card:s.style==='alert'?C.zest:C.leaf,rot:(i%2?.025:-.025),size:s.size||38}))},
  // a tag pinned to a thing in the world; moves out of the way of other blocks
  label(s,x,y,p){const size=32,w=width(s,size)+56,h=size*1.8;x=cl(x,w/2+30,1050-w/2);for(const dy of[0,-70,70,-140,140,210,-210,280]){const b=['',x-w/2,y+dy-h/2,x+w/2,y+dy+h/2];if(!boxes.some(o=>hits(o,b))){y+=dy;break}}chip(s,x,y,p,{fill:C.card,size,name:'label'})},
  cardsTop:n=>1850-n*112-(n-1)*18,
  cards(t,c){const n=c.items.length,h=112,gap=18,y0=this.cardsTop(n)-(c.lift||0),rects=[];const tapped=c.tap!=null&&t>=c.tapT;
   c.items.forEach((s,i)=>{const start=c.inT+i*.12;if(t<start)return;const p=back((t-start)/.4),ch=tapped&&c.tap===i,res=ch&&c.result&&t>=c.resT?c.result:null,gone=c.off?.includes(i);
    const y=y0+i*(h+gap)+(1-p)*600;rects[i]=[90,y,990,y+h];if(t-start>.5)rec('card:'+i,90,y,900,h);g.save();g.translate(540,y+h/2);if(ch){const k=1-.05*Math.sin(cl((t-c.tapT)/.25)*Math.PI);g.scale(k,k)}if((tapped&&!ch)||gone)g.globalAlpha=.45;
    panel(-450,-h/2,900,h,{r:28,fill:res==='ok'?C.leaf:res==='no'?'#fbe3e1':ch?'#ffd9c6':C.card,stroke:res==='no'?C.red:C.ink,lw:res?7:4});g.beginPath();g.arc(-385,0,35,0,7);g.fillStyle=C.ink;g.fill();text('ABCD'[i],-385,3,{size:36,color:C.paper,f:'M'});text(s,-320,3,{size:46,align:'left',max:640});if(res)text(res==='ok'?'✓':'✕',395,3,{size:56,color:res==='ok'?C.green:C.red});if(gone&&!res)text('✕',395,3,{size:48,color:C.red});g.restore()});
   if(c.tap!=null&&!c.live){const a=(t-c.tapT+.6)/.55;if(a>0&&t<c.tapT+.6){const ty=y0+c.tap*(h+gap)+h/2,x=lerp(1020,800,sm(a)),y=lerp(1900,ty,sm(a)),q=cl((t-c.tapT)/.45);g.strokeStyle=C.zest;if(q>0&&q<1){g.globalAlpha=1-q;g.lineWidth=10;g.beginPath();g.arc(x,y,30+90*q,0,7);g.stroke();g.globalAlpha=1}g.beginPath();g.arc(x,y,30,0,7);g.fillStyle=C.zest;g.fill();g.lineWidth=5;g.strokeStyle=C.ink;g.stroke()}}
   return rects},
  caption(words,vt,bottom){const chunks=[[]];for(const w of words){const c=chunks[chunks.length-1];c.push(w);if((/,$/.test(w[0])&&c.length>2)||c.length>=7||/[.?!]$/.test(w[0]))chunks.push([])}
   let c=null;for(const k of chunks)if(k.length&&vt>=k[0][1]-.1)c=k;if(!c||vt>c[c.length-1][2]+.9)return;
   const lines=[[]];let wd=0;for(const w of c){const ww=width(w[0],44);if(wd+ww>800&&lines[lines.length-1].length){lines.push([]);wd=0}lines[lines.length-1].push([w,ww]);wd+=ww+16}
   const W=Math.max(...lines.map(l=>l.reduce((a,b)=>a+b[1]+16,-16))),H=lines.length*60+30,y=bottom-H;rec('caption',540-W/2-34,y,W+68,H);panel(540-W/2-34,y,W+68,H,{r:30,fill:'rgba(32,26,17,.93)',lw:0});
   lines.forEach((l,i)=>{let x=540-l.reduce((a,b)=>a+b[1]+16,-16)/2;const yy=y+45+i*60;for(const[w,ww]of l){const on=vt>=w[1]&&vt<Math.max(w[2],w[1]+.18);if(on){g.beginPath();g.roundRect(x-8,yy-29,ww+16,58,14);g.fillStyle=C.leaf;g.fill()}text(w[0],x,yy+2,{size:44,align:'left',color:on?C.ink:'#fffcf3'});x+=ww+16}})},
  button(s,y){const w=width(s,44)+120;panel(540-w/2,y,w,100,{r:99,fill:C.zest});text(s,540,y+52,{size:44});return[540-w/2,y,540+w/2,y+100]},
  note(s,y){const words=s.split(' '),lines=[''];for(const w of words){if(width(lines[lines.length-1]+w,38)>820)lines.push('');lines[lines.length-1]+=w+' '}const H=lines.length*54+36;rec('note',90,y-H,900,H);panel(90,y-H,900,H,{r:30});lines.forEach((l,i)=>text(l.trim(),540,y-H+44+i*54,{size:38}));},
  rewind(p){g.fillStyle='rgba(32,26,17,.5)';g.fillRect(0,0,1080,1920);for(let y=-90;y<1920;y+=90){g.fillStyle='rgba(245,240,228,.14)';g.fillRect(0,y+((1-p)*1500)%90,1080,12)}text('◀◀ Rewind',540,900,{f:'B',w:800,color:C.leaf,size:118})},
  endSlip(t,end){rec('end',0,0,1,1);const p=sm(t/.6);g.fillStyle=`rgba(245,240,228,${.9*p})`;g.fillRect(0,0,1080,1920);g.save();g.translate(0,(1-p)*900);panel(110,480,860,780,{r:40,sh:14});for(let y=520;y<1240;y+=44){g.beginPath();g.arc(110,y,11,0,7);g.fillStyle=C.paper;g.fill()}
   text('PAST GRAPH — UTME REGISTRY',540,565,{f:'M',size:28,ls:3,color:C.muted});text('Every JAMB question,',540,680,{f:'B',w:800,size:70,max:780});text('connected.',540,765,{f:'B',w:800,size:70});g.setLineDash([16,14]);g.beginPath();g.moveTo(160,845);g.lineTo(920,845);g.lineWidth=3;g.strokeStyle=C.ink;g.stroke();g.setLineDash([]);
   text(end.formula,540,945,{f:'B',w:800,size:84,color:C.zestDark,max:780});text(end.sub,540,1045,{size:40,color:C.muted,max:780});let x=200,i=0;while(x<880){const w=4+(i*7)%13;g.fillStyle=C.ink;g.fillRect(x,1110,w,80);x+=w+6+(i*5)%9;i++}g.restore()}}}
