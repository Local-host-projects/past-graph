// Pure story logic: timing, validation, the video path and question export. No 3D here.
export const PRE=.35,POST=.7;
export function narration(story,id,voice={}){
 if(voice[id])return voice[id];
 const text=story.nodes[id].say||'';let t=0;const words=text.split(/\s+/).filter(Boolean).map(w=>{const d=.16+w.replace(/[^\p{L}\p{N}]/gu,'').length*.047,x=[w,t,t+d];t+=d+(/[.?!]$/.test(w)?.32:/[,;:]$/.test(w)?.16:.03);return x});
 return{words,dur:words.length?t+.1:0}}
const clean=s=>s.toLowerCase().replace(/[^a-z0-9]/g,'');
// "at" is seconds from node start, or a spoken word ("oven", "two#2" = second time it is said)
export function timeOf(at,narr){
 if(at==null)return 0;if(typeof at==='number')return at;const[w,n=1]=at.split('#');
 const hit=narr.words.filter(x=>clean(x[0])===clean(w))[n-1];if(!hit)throw new Error(`word "${at}" is not in the narration`);return PRE+hit[1]}
export const askOf=(story,history)=>[...history].reverse().find(i=>story.nodes[i].choices);

// The linear path a video takes: every wrong choice (with its consequence and rewind), then the right one.
export function videoPath(story,voice={}){
 const segs=[],seen=new Set();
 const push=s=>{const nar=s.quiet?{words:[],dur:0}:narration(story,s.node,voice),n=story.nodes[s.node];s.narr=nar;s.timing=narration(story,s.node,voice);
  if(s.kind==='ask'){const tap=s.quiet?1.1:PRE+Math.max(nar.dur,.8)+1.1;s.cards={items:n.choices.map(c=>c.label),inT:s.quiet?0:PRE+Math.max(0,nar.dur-1.6),tap:s.pick,tapT:tap,off:s.off};s.d=tap+.8}
  else{s.d=PRE+nar.dur+POST;if(s.result){s.cards={items:story.nodes[s.from].choices.map(c=>c.label),inT:-9,tap:s.pick,tapT:-9,off:s.off,result:s.result,resT:PRE+nar.dur*.55}}if(n.end){s.endAt=PRE+nar.dur*.7;s.d=s.endAt+3.6}}
  segs.push(s);return s};
 function walk(id,history){
  const n=story.nodes[id];if(seen.has(id))throw new Error('story loops at '+id);
  if(n.choices){seen.add(id);const right=n.choices.findIndex(c=>c.correct);const order=n.video||[...n.choices.keys()].filter(i=>i!==right).concat(right);const off=[];
   for(const[k,pick]of order.entries()){push({kind:'ask',node:id,history,pick,off:[...off],quiet:k>0});
    let cur=n.choices[pick].goto,h=[...history,id];const result=n.choices[pick].correct?'ok':'no';
    for(let hop=0;;hop++){const m=story.nodes[cur];if(m.choices)return walk(cur,h);
     const s=push({kind:'play',node:cur,history:h,from:id,pick,off:[...off],result:hop?null:result});
     if(m.rewind){segs.push({kind:'rewind',src:s,d:1.2});break}
     if(m.end)return;h=[...h,cur];cur=m.next}
    off.push(pick)}
   return}
  push({kind:'play',node:id,history});if(!n.end)walk(n.next,[...history,id])}
 walk(story.start,[]);let at=0;for(const s of segs){s.at=at;at+=s.d}
 return{segs,total:at}}

export const questions=story=>Object.entries(story.nodes).filter(([,n])=>n.choices).map(([id,n])=>({
 id:`${story.id}/${id}`,subject:story.subject,topic:story.topic,type:'multi-step',context:n.say||'',question:n.ask,
 options:n.choices.map(c=>c.label),answer:n.choices.findIndex(c=>c.correct),explanation:n.choices.find(c=>c.correct).why,
 feedback:n.choices.map(c=>c.why)}));

export function validate(story,lib,voice={}){
 const err=[],N=story.nodes||{},S=story.scenes||{};
 for(const k of['id','title','subject','topic','start','nodes','scenes'])if(!story[k])err.push(`missing "${k}"`);
 if(err.length)return err;
 for(const[sid,s]of Object.entries(S)){if(!lib.ENVIRONMENTS[s.env])err.push(`scene ${sid}: unknown environment "${s.env}"`);const ids=new Set();
  for(const e of[...(s.place||[]),...(s.actors||[])]){if(ids.has(e.id))err.push(`scene ${sid}: duplicate id "${e.id}"`);ids.add(e.id);
   if(e.who){if(!lib.CHARACTERS[e.who])err.push(`scene ${sid}: unknown character "${e.who}"`)}else if(!lib.OBJECTS[e.obj])err.push(`scene ${sid}: unknown object "${e.obj}"`)}
  for(const f of s.shot?.frame||[])if(typeof f==='string'&&!ids.has(f))err.push(`scene ${sid}: shot frames unknown id "${f}"`)}
 if(!N[story.start])err.push('start node does not exist');
 for(const[id,n]of Object.entries(N)){
  const s=S[n.scene];if(!s){err.push(`node ${id}: unknown scene "${n.scene}"`);continue}
  const ids=new Set([...(s.place||[]),...(s.actors||[])].map(e=>e.id));
  const exits=[n.choices,n.next,n.rewind,n.end].filter(Boolean).length;if(exits!==1)err.push(`node ${id}: needs exactly one of choices, next, rewind, end`);
  for(const t of[n.next,...(n.choices||[]).map(c=>c.goto)])if(t&&!N[t])err.push(`node ${id}: goes to missing node "${t}"`);
  if(n.choices){if(!n.ask)err.push(`node ${id}: choice node needs "ask" (the question text used in feed and practice)`);
   if(n.choices.length<2||n.choices.length>4)err.push(`node ${id}: use 2 to 4 choices`);
   if(n.choices.filter(c=>c.correct).length!==1)err.push(`node ${id}: exactly one choice must be correct`);
   for(const c of n.choices){if(!c.why)err.push(`node ${id}: choice "${c.label}" needs "why"`);if(c.label.length>30)err.push(`node ${id}: label "${c.label}" is over 30 characters`);
    if(!c.correct&&N[c.goto]&&!N[c.goto].rewind)err.push(`node ${id}: wrong choice "${c.label}" should go to a node with "rewind": true`)}}
  if(n.title&&n.title.length>24)err.push(`node ${id}: title over 24 characters`);
  const narr=narration(story,id,voice);
  for(const a of n.do||[]){for(const k of['who','id','on'])if(a[k]&&!ids.has(a[k]))err.push(`node ${id}: action ${a.do} refers to unknown "${a[k]}"`);
   try{timeOf(a.at,narr)}catch(e){err.push(`node ${id}: ${e.message}`)}}}
 if(!err.length)try{videoPath(story,voice)}catch(e){err.push(e.message)}
 return err}
