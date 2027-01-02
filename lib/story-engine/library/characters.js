// The starting cast. Each one has a look, a role, a temperament and an ElevenLabs voice prompt.
import {defineCharacter} from '../core/registry.js';
const c=(id,label,role,about,look,voice)=>defineCharacter(id,{label,role,about,look,voice});
c('tunde','Tunde','baker','Hopeful small-business owner. Acts first, then counts.',{shirt:'#ff6320',apron:true,hair:'afro'},'Young Nigerian man, warm, quick, a little anxious');
c('kunle','Kunle','daredevil','Confident, athletic, trusts instinct too much.',{shirt:'#ff6320',pants:'#2c3552',hair:'short'},'Young Nigerian man, energetic, cocky');
c('amaka','Amaka','market trader','Sharp, practical, watches every naira.',{shirt:'#2f8f6b',pants:'#6a3d5b',hair:'gele',cap:'#e14f10'},'Nigerian woman in her thirties, brisk and cheerful');
c('ade','Mr. Ade','banker','Calm and precise. Always asks about repayment.',{shirt:'#fffcf3',coat:'#2c3552',tie:'#e5484d',hair:'short',glasses:true},'Older man, measured, formal');
c('bello','Mrs. Bello','teacher','Patient explainer who likes a second attempt.',{shirt:'#6d5bd0',pants:'#2c3552',hair:'bun',glasses:true},'Mature woman, clear, encouraging');
c('chidi','Chidi','student','Curious JAMB candidate. Asks what the viewer is thinking.',{shirt:'#c8f55b',pants:'#3b4a7a',hair:'short',height:.92},'Teenage boy, curious, light');
c('ife','Dr. Ife','doctor','Evidence first. Speaks plainly.',{shirt:'#8ecae6',coat:'#ffffff',hair:'bun'},'Woman, calm, reassuring');
c('musa','Oga Musa','driver','Blunt, funny, has seen everything on the road.',{shirt:'#d99a45',pants:'#4a3b2a',hair:'cap',cap:'#1e9e4a',beard:true},'Middle-aged man, gravelly, amused');
c('risi','Mama Risi','elder customer','Haggles politely and never loses.',{shirt:'#b23a48',pants:'#b23a48',hair:'gele',cap:'#f2b632',height:.94},'Elderly woman, slow, sly');
c('zainab','Zainab','engineer','Builds, measures, then builds again.',{shirt:'#f2b632',pants:'#3b4a7a',hair:'cap',cap:'#ff6320'},'Young woman, confident, exact');
