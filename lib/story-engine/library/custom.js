// New objects, characters and environments go here (or in files imported here). See AGENTS.md.
import {defineObject,defineCharacter} from '../core/registry.js';

defineObject('trophy',{category:'play',about:'Gold cup, used for wins',params:{name:'WINNER'},build(k,g,p){
 k.box(g,.7,.3,.5,k.C.ink,0,.15,0);k.cyl(g,.07,.4,k.C.gold,0,.5,0);k.cyl(g,.18,.6,k.C.gold,0,1,0,undefined,.45);
 for(const x of[-.45,.45])k.torus(g,.18,.05,k.C.gold,x,1.05,0);const s=k.sign(g,p.name,.66,.2,0,.15,.27);return q=>s.write(q.name)}});

defineCharacter('ebuka',{label:'Ebuka',role:'developer',about:'Night-owl builder who tests ideas by shipping them.',look:{shirt:'#3b4a7a',pants:'#201a11',hair:'short',glasses:true},voice:'Young Nigerian man, relaxed, dry humour'});
