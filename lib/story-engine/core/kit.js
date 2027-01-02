// Toon primitives. Everything in the library is built from these.
import * as THREE from 'three';
export {THREE};
export const C={paper:'#f5f0e4',sand:'#ead9b4',card:'#fffcf3',ink:'#201a11',zest:'#ff6320',zestDark:'#e14f10',leaf:'#c8f55b',muted:'#6b6353',green:'#1e9e4a',red:'#e5484d',skin:'#a9683f',wood:'#d99a45',brick:'#c46d42',slate:'#7a85a3',steel:'#9aa0a6',blue:'#3b4a7a',gold:'#f2b632'};
let ramp;const mats={};
function toon(color){if(!ramp){ramp=new THREE.DataTexture(new Uint8Array([130,130,130,255,200,200,200,255,255,255,255,255]),3,1);ramp.needsUpdate=true}return mats[color]||(mats[color]=new THREE.MeshToonMaterial({color,gradientMap:ramp}))}
const inkMat=new THREE.MeshBasicMaterial({color:C.ink,side:THREE.BackSide});
export function mesh(geo,color,parent,{outline=.035,shadow=true}={}){
 const m=new THREE.Mesh(geo,toon(color));m.castShadow=m.receiveShadow=shadow;
 if(outline){geo.computeBoundingBox();const s=new THREE.Vector3(),c=new THREE.Vector3();geo.boundingBox.getSize(s);geo.boundingBox.getCenter(c);
  const h=new THREE.Mesh(geo,inkMat);h.scale.set((s.x+2*outline)/(s.x||1),(s.y+2*outline)/(s.y||1),(s.z+2*outline)/(s.z||1));h.position.copy(c).multiply(new THREE.Vector3(1,1,1).sub(h.scale));m.add(h)}
 if(parent)parent.add(m);return m}
const put=(m,x=0,y=0,z=0)=>(m.position.set(x,y,z),m);
export const box=(p,w,h,d,c,x,y,z,o)=>put(mesh(new THREE.BoxGeometry(w,h,d),c,p,o),x,y,z);
export const ball=(p,r,c,x,y,z,o)=>put(mesh(new THREE.SphereGeometry(r,20,14),c,p,o),x,y,z);
export const cyl=(p,r,h,c,x,y,z,o,top)=>put(mesh(new THREE.CylinderGeometry(top??r,r,h,20),c,p,o),x,y,z);
export const cone=(p,r,h,c,x,y,z,o)=>put(mesh(new THREE.ConeGeometry(r,h,4),c,p,o),x,y,z);
export const capsule=(p,r,l,c,x,y,z,o)=>put(mesh(new THREE.CapsuleGeometry(r,l,6,12),c,p,o),x,y,z);
export const torus=(p,r,t,c,x,y,z,o,arc)=>put(mesh(new THREE.TorusGeometry(r,t,10,28,arc??Math.PI*2),c,p,o),x,y,z);
export const group=(p,x=0,y=0,z=0)=>{const g=new THREE.Group();g.position.set(x,y,z);if(p)p.add(g);return g};
// flat sign with text; returns a mesh with .write(text, background)
export function sign(p,text,w,h,x,y,z,{bg=C.card,fg=C.ink}={}){
 const cv=typeof document!=='undefined'?document.createElement('canvas'):null;
 let tex=null;if(cv){cv.width=512;cv.height=Math.max(64,Math.round(512*h/w));tex=new THREE.CanvasTexture(cv);tex.colorSpace=THREE.SRGBColorSpace}
 const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:tex}));box(m,w+.06,h+.06,.08,C.ink,0,0,-.05,{outline:0});
 let last;m.write=(s,b=bg)=>{if(!cv||last===s+b)return;last=s+b;const g=cv.getContext('2d');g.fillStyle=b;g.fillRect(0,0,cv.width,cv.height);const L=String(s).split('\n');let px=cv.height*(L.length>1?.42:.58);const fit=()=>{g.font=`800 ${px}px B, sans-serif`;return Math.max(...L.map(l=>g.measureText(l).width))};while(fit()>470&&px>12)px-=3;g.fillStyle=fg;g.textAlign='center';g.textBaseline='middle';L.forEach((l,i)=>g.fillText(l,256,cv.height/2+(i-(L.length-1)/2)*px*1.05));tex.needsUpdate=true};
 m.write(text);put(m,x,y,z);p.add(m);return m}
export const kit={THREE,C,mesh,box,ball,cyl,cone,capsule,torus,group,sign};
