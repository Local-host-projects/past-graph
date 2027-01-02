// Environments: ground, backdrop and sky. Kept behind z = -4 so they never cover the action.
import {defineEnvironment} from '../core/registry.js';
const env=(name,about,sky,build)=>defineEnvironment(name,{about,sky,build});
const ground=(k,g,c)=>k.box(g,80,1,50,c,0,-.5,-8,{outline:0});
const skyline=(k,g,{z=-9,base=0,color='#e3cd9f',hi=7}={})=>{for(let i=-9;i<=9;i++){const h=2.5+Math.abs(Math.sin(i*2.7))*hi;k.box(g,2.2,h,1,i%2?color:'#d9bf8c',i*2.9,base+h/2,z-(i%3),{outline:.04,shadow:false})}};
env('street','Town street with a soft skyline','#f5f0e4',(k,g)=>{ground(k,g,'#ead9b4');k.box(g,80,.04,2.2,'#c9b48a',0,.02,3.6,{outline:0});skyline(k,g)});
env('market','Open market with stalls in the distance','#fbefd9',(k,g)=>{ground(k,g,'#e0b97c');for(let i=-6;i<=6;i++){const x=i*3.4;k.box(g,2.4,1.2,1,'#b98a4e',x,.6,-7);const r=k.cone(g,2,1,['#e5484d','#2f8f6b','#3b4a7a','#f2b632'][(i+8)%4],x,2.3,-7);r.rotation.y=Math.PI/4}skyline(k,g,{z:-14})});
env('workshop','Indoor bakery or workshop with a brick wall','#efdcb4',(k,g)=>{ground(k,g,'#c9a46c');k.box(g,60,30,.4,'#e7cc9a',0,15,-4.5,{outline:0});for(let y=0;y<9;y++)for(let x=-8;x<=8;x++)if((x*7+y*3)%5===0)k.box(g,.9,.34,.06,'#d7b47c',x*1.1+(y%2)*.5,.8+y*.9,-4.26,{outline:0})});
env('classroom','Classroom wall and windows','#f3ead2',(k,g)=>{ground(k,g,'#c99f68');k.box(g,40,12,.4,'#e9dfc4',0,6,-4.5,{outline:0});for(const x of[-7,7]){k.box(g,2.4,2.4,.1,'#bfe3f5',x,3.2,-4.25);k.box(g,.1,2.4,.12,k.C.ink,x,3.2,-4.2,{outline:0})}});
env('office','Bank hall or office','#eef0ea',(k,g)=>{ground(k,g,'#cfc8b4');k.box(g,40,12,.4,'#dfe3da',0,6,-4.5,{outline:0});for(const x of[-9,-4.5,4.5,9])k.cyl(g,.35,7,'#f3f1ea',x,3.5,-3.8)});
env('lab','Science laboratory','#e8f1f2',(k,g)=>{ground(k,g,'#b9c6c4');k.box(g,40,12,.4,'#dcebea',0,6,-4.5,{outline:0});for(const y of[3,4.4]){k.box(g,16,.12,.6,k.C.wood,0,y,-4.1);for(let i=-7;i<=7;i+=2)k.cyl(g,.25,.6,['#6fcf97','#8ecae6','#ffb37a'][(i+7)%3],i,y+.36,-4.1,undefined,.1)}});
env('rooftops','High above the city; place towers to stand on','#dfeaf2',(k,g)=>{k.box(g,90,1,50,'#c3b394',0,-9,-8,{outline:0});skyline(k,g,{z:-11,base:-8.5,color:'#cdbb97',hi:8})});
