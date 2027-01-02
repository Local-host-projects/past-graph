// One rig, many people. A character is just a "look" applied to this rig. Feet at origin, about 1.9 tall.
import {C,box,ball,cyl,capsule,torus,group} from './kit.js';
export const POSES=['idle','walk','run','think','cheer','shrug','sad','present','work','crouch','fly','flail','flat','wave','point','clap','carry','sit'];
export const MOODS=['ok','happy','shock','sad'];
export function buildPerson(look={}){
 const {shirt=C.zest,pants=C.blue,skin=C.skin,hair='afro',hairColor='#1d140c',glasses,apron,tie,beard,cap,coat,height=1}=look;
 const root=group(null),body=group(root),hips=group(body,0,.78,0),o={outline:.028};
 const torso=group(hips);capsule(torso,.27,.32,coat||shirt,0,.33,0,o);
 if(apron){const ac=apron===true?'#e9ddc0':apron;box(torso,.46,.62,.07,ac,0,.06,.26,{outline:.02});for(const s of[-1,1])box(torso,.07,.26,.05,ac,s*.13,.48,.25,{outline:.012})}
 if(tie)box(torso,.09,.36,.04,tie,0,.36,.28,{outline:.012});
 if(coat)box(torso,.14,.5,.04,shirt,0,.34,.265,{outline:.012});
 const head=group(torso,0,.92,0);ball(head,.36,skin,0,.1,0,o);
 const h={outline:.018};
 if(hair==='afro')for(let i=0;i<22;i++){const a=i*2.4,r=.07+(i%5)*.05;ball(head,.11,hairColor,Math.cos(a)*r*1.35,.39+(i%3)*.03-r*.3,Math.sin(a)*r-.05,h)}
 if(hair==='short')ball(head,.34,hairColor,0,.22,-.07,h);
 if(hair==='bun'){ball(head,.34,hairColor,0,.22,-.08,h);ball(head,.17,hairColor,0,.55,-.12,h)}
 if(hair==='gele'){cyl(head,.3,.24,cap||C.zest,0,.45,-.03,h,.42);ball(head,.2,cap||C.zest,.14,.6,-.05,h)}
 if(hair==='cap'){ball(head,.345,cap||C.green,0,.21,-.05,h);box(head,.34,.05,.24,cap||C.green,0,.36,.3,h)}
 if(beard){ball(head,.17,hairColor,0,-.17,.2,h)}
 const eyes=[],brows=[];for(const s of[-1,1]){const e=group(head,s*.13,.13,.325);ball(e,.085,'#ffffff',0,0,0,{outline:.012});ball(e,.04,C.ink,0,0,.075,{outline:0});eyes.push(e);
  brows.push(box(head,.15,.035,.04,C.ink,s*.13,.27,.34,{outline:0}));if(glasses)torus(head,.115,.017,C.ink,s*.135,.13,.43,{outline:0})}
 if(glasses)box(head,.06,.018,.02,C.ink,0,.14,.44,{outline:0});
 ball(head,.055,'#975a34',0,.02,.36,{outline:0});
 const smile=torus(head,.1,.022,C.ink,0,-.07,beard?.38:.335,{outline:0},Math.PI);
 const oh=ball(head,.065,'#3a150c',0,-.11,beard?.37:.32,{outline:0});
 const limb=(p,x,y,l1,l2,r,c1,c2,end)=>{const a=group(p,x,y,0);capsule(a,r,l1,c1,0,-l1/2,0,o);const b=group(a,0,-l1,0);capsule(b,r*.88,l2,c2,0,-l2/2,0,o);end(b,l2);return[a,b]};
 const arms=[-1,1].map(s=>limb(torso,s*.34,.55,.3,.28,.085,coat||shirt,coat?coat:skin,(b,l)=>ball(b,.1,skin,0,-l-.04,0,{outline:.02})));
 const legs=[-1,1].map(s=>limb(hips,s*.14,0,.34,.32,.105,pants,pants,(b,l)=>box(b,.22,.13,.34,C.ink,0,-l-.04,.07)));
 root.scale.setScalar(height);
 function pose(name='idle',t=0,mood='ok',phase=0){
  body.rotation.set(0,0,0);body.position.set(0,0,0);hips.position.y=.78;torso.rotation.set(0,0,0);head.rotation.set(0,Math.sin(t*.7+phase)*.08,0);
  const A=(i,x,z,e=0)=>{arms[i][0].rotation.set(x,0,z);arms[i][1].rotation.set(e,0,0)},L=(i,x,k=0)=>{legs[i][0].rotation.set(x,0,0);legs[i][1].rotation.set(k,0,0)};
  const br=Math.sin(t*2.4+phase)*.03;A(0,br,-.18,-.15);A(1,-br,.18,-.15);L(0,0);L(1,0);torso.position.y=br*.4;
  if(name==='walk'||name==='run'){const run=name==='run',w=t*(run?13:8),a=run?1.05:.6;[0,1].forEach(i=>{const s=Math.sin(w+i*Math.PI);L(i,-s*a,Math.max(0,Math.cos(w+i*Math.PI))*a*1.4);A(i,s*a,(i?1:-1)*.15,run?-1.5:-.4)});body.position.y=Math.abs(Math.cos(w))*(run?.12:.06);torso.rotation.x=run?.35:.07}
  if(name==='think'){A(1,-.75,-.25,-2);A(0,-.3,.4,-1.3);head.rotation.z=.14}
  if(name==='cheer'){const j=Math.abs(Math.sin(t*6+phase));body.position.y=j*.25;A(0,0,-2.6,-.3);A(1,0,2.6,-.3)}
  if(name==='shrug'){A(0,-.4,-.8,-1.2);A(1,-.4,.8,-1.2);head.rotation.z=-.12}
  if(name==='sad'){head.rotation.x=.3;torso.rotation.x=.18}
  if(name==='present')A(1,-1+Math.sin(t*3)*.1,.5,-.5);
  if(name==='wave')A(1,0,2.4,Math.sin(t*9)*.5);
  if(name==='point')A(1,-.2,1.5,0);
  if(name==='clap'){const s=Math.abs(Math.sin(t*9));A(0,-1.2,.35*s,-.6);A(1,-1.2,-.35*s,-.6)}
  if(name==='carry'){A(0,-1.3,.1,-.5);A(1,-1.3,-.1,-.5)}
  if(name==='work'){const s=Math.sin(t*9+phase);A(0,-1.1+s*.25,-.1,-.7);A(1,-1.1-s*.25,.1,-.7);torso.rotation.x=.18}
  if(name==='crouch'){hips.position.y=.5;L(0,-1,1.7);L(1,-1,1.7);torso.rotation.x=.55;A(0,.9,-.3);A(1,.9,.3)}
  if(name==='sit'){hips.position.y=.55;L(0,-1.5,1.5);L(1,-1.5,1.5);A(0,-.6,-.1,-.5);A(1,-.6,.1,-.5)}
  if(name==='fly'){A(0,0,-2.2+Math.sin(t*14)*.4);A(1,0,2.2-Math.sin(t*14)*.4);L(0,-.9,1.2);L(1,-.3,.7)}
  if(name==='flail'){A(0,Math.sin(t*19)*1.6,-1.7);A(1,Math.cos(t*17)*1.6,1.7);L(0,Math.sin(t*15),.8);L(1,-Math.sin(t*15),.8)}
  if(name==='flat'){body.rotation.x=-1.5;body.position.y=.3;A(0,0,-1.6);A(1,0,1.6)}
  const shock=mood==='shock',sad=mood==='sad';smile.visible=!shock;oh.visible=shock;smile.rotation.z=sad?0:Math.PI;smile.position.y=sad?-.15:-.07;smile.scale.setScalar(mood==='happy'?1.25:1);
  const blink=((t+phase)%3.1)<.11;eyes.forEach(e=>e.scale.set(shock?1.25:1,blink?.12:shock?1.3:1,1));brows.forEach((b,i)=>{b.rotation.z=(i?1:-1)*(sad?-.35:-.06);b.position.y=shock?.34:.27})}
 return{root,head,pose}}
