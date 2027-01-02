// Turns (story, history, node, time) into one frame. Nothing is remembered between frames,
// so any moment can be drawn, replayed or rewound.
import {THREE,C,kit as kitRef} from './kit.js';
import {buildPerson} from './rig.js';
import {OBJECTS,CHARACTERS,ENVIRONMENTS} from '../library/index.js';
import {makeUI,sm,cl,lerp} from './ui.js';
import {PRE,timeOf} from './story.js';

export function createStage(){
 const gl=document.createElement('canvas'),R=new THREE.WebGLRenderer({canvas:gl,antialias:true,preserveDrawingBuffer:true});
 R.setSize(720,1280,false);R.shadowMap.enabled=true;
 const out=document.createElement('canvas');out.width=1080;out.height=1920;const g=out.getContext('2d'),ui=makeUI(g);
 const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(36,9/16,.1,200);
 scene.add(new THREE.HemisphereLight('#fffaf0','#b9a98a',1.5));
 const sun=new THREE.DirectionalLight('#fff1d6',1.9);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-14,right:14,top:16,bottom:-10,near:1,far:70});scene.add(sun,sun.target);
 const cache=new Map();let st0=null;

 function build(story,sid){
  const key=story.id+'/'+sid;if(cache.has(key))return cache.get(key);
  const spec=story.scenes[sid],env=ENVIRONMENTS[spec.env],root=new THREE.Group(),ents={};env.build(kitRef,root);
  for(const e of[...(spec.place||[]),...(spec.actors||[])]){
   let ent;if(e.who){const ch=CHARACTERS[e.who],p=buildPerson(ch.look);ent={g:p.root,person:p,height:ch.look.height||1,size:{min:[-.6,0,-.4],max:[.6,2.25*(ch.look.height||1),.4]},params:{}}}
   else{const def=OBJECTS[e.obj],params={...def.params,...e.params},grp=new THREE.Group(),update=def.build(kitRef,grp,params);update?.(params,0);grp.updateMatrixWorld(true);
    const b=new THREE.Box3().setFromObject(grp);ent={g:grp,update,params,size:def.size?def.size(params):{min:b.min.toArray(),max:b.max.toArray()}}}
   const at=e.at||[0,0];ent.base={pos:at.length===2?[at[0],0,at[1]]:[...at],ry:e.ry||0,scale:e.scale||1,hidden:!!e.hidden,pose:e.pose||'idle',mood:e.mood||'ok'};
   root.add(ent.g);ents[e.id]=ent}
  const dots=[...Array(60)].map(()=>{const d=new THREE.Mesh(new THREE.SphereGeometry(.09,8,6),new THREE.MeshBasicMaterial({color:C.zest}));root.add(d);return d});
  const s={root,ents,env,dots,spec};cache.set(key,s);return s}

 function apply(a,st,t,narr,current){
  const start=current?timeOf(a.at,narr):0;if(t<start)return;const age=t-start,e=st.e[a.who||a.id];
  switch(a.do){
   case'pose':if(current||a.keep){e.pose=a.pose;if(a.mood)e.mood=a.mood}break;
   case'mood':if(current||a.keep)e.mood=a.mood;break;
   case'show':e.hidden=false;e.pop=current?cl(age/.35):1;break;
   case'hide':e.hidden=true;break;
   case'move':{const dur=a.dur||1.4,p=current?cl(age/dur):1,from=e.pos,to=a.to.length===2?[a.to[0],from[1],a.to[1]]:a.to,k=a.linear?p:sm(p);
    const dx=to[0]-from[0],dz=to[2]-from[2];e.pos=from.map((v,i)=>lerp(v,to[i],k)+(i===1&&a.arc?a.arc*4*p*(1-p):0));
    if(p<1){e.pose=a.pose||'walk';if(Math.hypot(dx,dz)>.1)e.ry=Math.atan2(dx,dz)*(a.turn??.8)}else{e.ry=a.ry??0;if(current&&a.then)e.pose=a.then;if(a.then&&a.keep)e.pose=a.then}break}
   case'set':{const p=current?sm(cl(age/(a.dur||.6))):1;for(const[k,v]of Object.entries(a.params)){const o=e.params[k];
     e.params[k]=typeof v==='number'&&typeof o==='number'&&!['highlight','count'].includes(k)?lerp(o,v,p):Array.isArray(v)&&typeof v[0]==='number'?v.map((x,i)=>lerp(o?.[i]||0,x,p)):k==='count'?Math.round(lerp(o,v,p)):v}break}
   case'shot':st.prev=st.shot;st.shot=a;st.shotAt=start;break;
   case'trace':st.trace={...a,p:current?cl(age/(a.dur||1)):1};break;
   case'untrace':st.trace=null;break;
   case'sticker':if(current&&(!a.for||age<a.for))st.stickers.push({...a,p:age/.35});break;
   case'label':if(current&&(!a.for||age<a.for))st.labels.push({...a,p:age/.3});break;
   case'shake':if(current&&age<.6)st.shake=(1-age/.6)*(a.power||.25);break;
   default:throw new Error('unknown action '+a.do)}}

 function stateFor(story,S,history,id,t,narr){
  const node=story.nodes[id],sid=node.scene,st={e:{},stickers:[],labels:[],shot:S.spec.shot,prev:null,shotAt:0,trace:null,shake:0};
  for(const[k,v]of Object.entries(S.ents))st.e[k]={...v.base,pos:[...v.base.pos],params:{...v.params}};
  for(const h of history){const n=story.nodes[h];if(n.scene!==sid)continue;if(n.shot)st.shot=n.shot;for(const a of n.do||[])apply(a,st,1e9,null,false);for(const v of Object.values(st.e)){v.pose=v.pose==='flat'?'flat':'idle'}}
  const carried=history.length&&story.nodes[history[history.length-1]].scene===sid?st.shot:null;
  if(node.shot)st.shot=node.shot;st.prev=carried;
  for(const a of node.do||[])apply(a,st,t,narr,true);
  return st}

 function camFor(shot,S,st){
  const min=[1e9,1e9,1e9],max=[-1e9,-1e9,-1e9];
  for(const f of shot?.frame||Object.keys(S.ents)){const pts=typeof f==='string'?(()=>{const e=st.e[f],z=S.ents[f].size,s=e.scale;return[z.min.map((v,i)=>e.pos[i]+v*s),z.max.map((v,i)=>e.pos[i]+v*s)]})():[f];for(const p of pts)p.forEach((v,i)=>{min[i]=Math.min(min[i],v);max[i]=Math.max(max[i],v)})}
  const c=new THREE.Vector3((min[0]+max[0])/2,(min[1]+max[1])/2,(min[2]+max[2])/2),el=(shot?.elev??8)*Math.PI/180,az=(shot?.azim??0)*Math.PI/180;
  const back=new THREE.Vector3(Math.sin(az)*Math.cos(el),Math.sin(el),Math.cos(az)*Math.cos(el)),right=new THREE.Vector3(Math.cos(az),0,-Math.sin(az)),up=new THREE.Vector3().crossVectors(back,right),fwd=back.clone().negate();
  const th=Math.tan(18*Math.PI/180);let d=7;
  for(let i=0;i<8;i++){const v=new THREE.Vector3(i&1?max[0]:min[0],i&2?max[1]:min[1],i&4?max[2]:min[2]).sub(c),z=v.dot(fwd);d=Math.max(d,Math.abs(v.dot(right))/(.9*th*9/16)-z,Math.abs(v.dot(up))/(.4*th)-z)}
  d*=shot?.zoom??1;return{pos:c.clone().addScaledVector(back,d),to:c,d}}

 const project=v=>{const p=v.project(cam);return[(p.x+1)*540,(1-p.y)*960]};

 // v = {story, history, node, t, narr, cards, title, endAt, rewind, note, button}
 function render(v){
  const{story,history,node:id,t,narr}=v,node=story.nodes[id],S=build(story,node.scene),timing=v.timing||narr,done=timing.words.length&&!narr.words.length,st=stateFor(story,S,history,id,done?1e6:t,timing);
  if(scene.userData.root!==S.root){if(scene.userData.root)scene.remove(scene.userData.root);scene.add(S.root);scene.userData.root=S.root}
  scene.background=new THREE.Color(S.env.sky);scene.fog=new THREE.Fog(S.env.sky,45,90);
  const T=(v.clock??t);
  for(const[k,ent]of Object.entries(S.ents)){const e=st.e[k];ent.g.visible=!e.hidden;ent.g.position.set(...e.pos);ent.g.rotation.y=e.ry;
   ent.g.scale.setScalar(e.scale*(e.pop!=null?Math.max(.01,1+2.4*(e.pop-1)**3+1.4*(e.pop-1)**2):1)*(ent.person?ent.height:1));
   if(ent.person)ent.person.pose(e.pose,T,e.mood,k.length+k.charCodeAt(0));else ent.update?.(e.params,T)}
  S.dots.forEach((d,i)=>{const tr=st.trace;d.visible=!!tr&&i<(tr.dots||30)*tr.p;if(!d.visible)return;const p=i/((tr.dots||30)-1);d.position.set(...tr.from.map((x,j)=>lerp(x,tr.to[j],p)+(j===1?(tr.arc||0)*4*p*(1-p):0)));d.material.color.set(tr.color||C.zest)});
  let c=camFor(st.shot,S,st);if(st.prev&&st.prev!==st.shot){const p=sm((t-st.shotAt)/.9);if(p<1){const a=camFor(st.prev,S,st);c={pos:a.pos.lerp(c.pos,p),to:a.to.lerp(c.to,p),d:lerp(a.d,c.d,p)}}}
  const sh=st.shake*Math.sin(t*60);cam.position.copy(c.pos).add(new THREE.Vector3(sh+Math.sin(T*.6)*.08,sh*.6+Math.sin(T*.9)*.04,0));cam.lookAt(c.to.x+sh,c.to.y,c.to.z);
  sun.position.set(c.to.x-7,c.to.y+13,c.to.z+11);sun.target.position.copy(c.to);
  R.render(scene,cam);g.clearRect(0,0,1080,1920);g.drawImage(gl,0,0,1080,1920);
  ui.clear();
  const title=v.title||node.title||[...history].reverse().map(h=>story.nodes[h].title).find(Boolean)||story.title;
  ui.header(`Past Graph · ${story.subject} · ${story.title}`,title,node.title?t/.4:1);
  ui.stickers(st.stickers);
  for(const l of st.labels){const e=st.e[l.on],z=S.ents[l.on].size;if(e.hidden)continue;const[x,y]=project(new THREE.Vector3(e.pos[0],e.pos[1]+z.max[1]*e.scale+.25,e.pos[2]));ui.label(l.text,x,Math.max(360,y),l.p)}
  const capBottom=v.cards?ui.cardsTop(v.cards.items.length)-24-(v.cards.lift||0):1500;
  const rects=v.cards?ui.cards(t,v.cards):[];
  let button=null;
  if(v.note)ui.note(v.note,capBottom);else if(narr.words.length&&!v.rewind&&!(v.endAt!=null&&t>=v.endAt))ui.caption(narr.words,t-PRE,capBottom);
  if(v.endAt!=null&&t>=v.endAt)ui.endSlip(t-v.endAt,node.end);
  if(v.button)button=ui.button(v.button,1730);
  if(v.rewind!=null)ui.rewind(v.rewind);
  st0=st;return{rects,button,state:st}}

 // overlay blocks that collide with each other or cover a character's head
function audit(){const found=[];if(ui.boxes.some(b=>b[0]==='end'))return found;const B=ui.boxes,root=scene.userData.root;
  for(let i=0;i<B.length;i++)for(let j=i+1;j<B.length;j++)if(ui.hits(B[i],B[j]))found.push(B[i][0]+' × '+B[j][0]);
  root.updateMatrixWorld(true);cam.updateMatrixWorld();
  for(const S of cache.values())if(S.root===root)for(const[k,ent]of Object.entries(S.ents))if(ent.person&&ent.g.visible&&(!st0||st0.shot?.frame?.includes(k))){const[x,y]=project(ent.person.head.localToWorld(new THREE.Vector3(0,.1,0)));const h=['',x-25,y-25,x+25,y+25];for(const b of B)if(ui.hits(b,h))found.push(b[0]+' covers '+k);if(x<0||x>1080||y<0||y>1920)found.push(k+' is off screen')}
  return found}
 return{canvas:out,render,audit,ui,R,scene,cam}}
