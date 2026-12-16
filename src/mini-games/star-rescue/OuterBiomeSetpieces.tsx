import {memo} from 'react'
import type {Route} from './flight'

// Decorative airspace outside the collision corridor. All faces share the
// pilot's camera; near architecture passes faster than terrain in the distance.
type V=[number,number,number]
type Face={vertices:V[];ink:string}
type Outer=Exclude<Route,'calm'|'ruins'>
type Palette={floor:string;shadow:string;body:string;light:string;accent:string}
const colors:Record<Outer,Palette>={
  storm:{floor:'#3c3c67',shadow:'#241e37',body:'#63527f',light:'#9d91ad',accent:'#ffdd97'},
  vein:{floor:'#174f68',shadow:'#142e55',body:'#36768b',light:'#76bdb4',accent:'#9bfaec'},
  ice:{floor:'#315c7d',shadow:'#173c61',body:'#477dac',light:'#94c1db',accent:'#edf9ff'},
  mist:{floor:'#365164',shadow:'#283947',body:'#6c7583',light:'#a5a8aa',accent:'#fff5cc'},
  flare:{floor:'#804a42',shadow:'#482c3c',body:'#af694a',light:'#dc9773',accent:'#ffe9ad'},
  garden:{floor:'#52725c',shadow:'#233f3d',body:'#52634c',light:'#7da452',accent:'#b5d877'},
  rings:{floor:'#394d74',shadow:'#253351',body:'#566d96',light:'#9bafd5',accent:'#f8dfac'},
  forge:{floor:'#51333f',shadow:'#2b2836',body:'#6a4850',light:'#937172',accent:'#ffb758'},
}
const bands=[1.4,5.9,10.7,15.2,19.6]
const n=(a:number)=>Math.round(a*10)/10
function Setpieces({route,t,x,y,lite,returning}:{route:Outer;t:number;x:number;y:number;lite:boolean;returning:boolean}){
 const p=colors[route]
 const faces:Face[]=[]
 const add=(ink:string,...vertices:V[])=>faces.push({ink,vertices})
 const protrusion=(u:number,v:number,z:number,w:number,h:number,d:number,lean=0)=>{
   const a:V=[u-w,v,z],b:V=[u+w,v,z],c:V=[u+w,v,z+d],e:V=[u-w,v,z+d]
   const A:V=[u-w+lean,v-h,z+.04],B:V=[u+w+lean,v-h,z+.04]
   const C:V=[u+w+lean,v-h,z+d+.04],E:V=[u-w+lean,v-h,z+d+.04]
   add(p.body,a,b,B,A);add(p.light,A,B,C,E)
   if(u>0)add(p.shadow,a,e,E,A);else add(p.shadow,b,c,C,B)
 }
 const ridge=(u:number,v:number,z:number,w:number,h:number,d:number,lean=0)=>{
   const a:V=[u-w,v,z],b:V=[u+w,v,z+.08],c:V=[u+w*.68,v,z+d],e:V=[u-w*.76,v,z+d*.7]
   const A:V=[u+lean-w*.25,v-h,z+d*.31],B:V=[u+lean+w*.32,v-h*.72,z+d*.55]
   add(p.body,a,b,B,A);add(p.light,a,A,e);add(p.shadow,b,c,B);add(p.floor,A,B,c,e)
 }
 const filament=(left:number,right:number,v:number,z:number,length:number)=>{
   add(p.accent,[left,v,z],[left+.11,v,z],[right+.07,v,z+length],[right,v,z+length])
 }
 const disc=(u:number,v:number,z:number,r:number,tilt:number)=>{
   const seg=lite?9:15
   for(let j=0;j<seg;j++){
     const a=j*Math.PI*2/seg,b=(j+1)*Math.PI*2/seg
     const point=(angle:number,s:number):V=>[u+Math.cos(angle)*r*s,v+Math.sin(angle)*r*s*.73,z+Math.sin(angle)*tilt*r*s]
     add(j%3===0?p.accent:j%2===0?p.light:p.body,point(a,1),point(b,1),point(b,.83),point(a,.83))
   }
 }
 const flow=(z:number,u:number,v:number,span:number)=>{
   add(p.floor,[u-span,v,z],[u+span,v,z],[u+span*.83,v,z+2.46],[u-span*.78,v,z+2.46])
   filament(u-span*.54,u+span*.49,v-.01,z,2.4)
 }
 // Each station has its own near, middle and far motifs, with a clean
 // horizon after it passes. No one repeating obstacle silhouette.
 for(let i=0;i<bands.length;i++){
   const time=bands[i], z=.42+(time-t)*.48
   if(z<.32||z>5.9)continue
   const side=(i%2===0?-1:1)*(returning?-1:1), u=side*(1.62+(i%3)*.28)
   const v=.88
   if(route==='storm'){
     ridge(u,v,z,.53,.4,.75,side*.18)
     protrusion(u,v-.16,z+.09,.073,1.45,.18,side*.06)
     protrusion(u,v-1.04,z+.1,.28,.06,.14)
     protrusion(u+side*.45,v,z+.36,.10,.72,.27)
     filament(u-.02,u+.08,v-1.55,z+.12,.36)
   }else if(route==='vein'){
     flow(z,u*.88,1.18,.68)
     ridge(u,v,z,.54,.43,.63,side*.26)
     add(p.accent,[u-.18,.46,z+.04],[u-.05,.4,z+.06],[u+.12,1.50,z+.41],[u+.01,1.54,z+.41])
     ridge(u+side*.46,v+.55,z+.88,.29,.28,.53,side*.16)
   }else if(route==='ice'){
     ridge(u,v+.15,z,.64,1.52,.85,-side*.36)
     ridge(u+side*.63,v+.14,z+.5,.34,.96,.72,side*.21)
     ridge(u-side*.23,v+.41,z-.07,.24,.31,.48,side*.07)
     filament(u-side*.6,u-side*.3,1.11,z,.9)
   }else if(route==='mist'){
     ridge(u,v+.15,z,.65,.34,.96,side*.09)
     protrusion(u,v-.16,z+.1,.13,1.31,.19,-side*.07)
     protrusion(u-side*.03,v-1.34,z+.12,.23,.18,.25)
     add('#fdf2b339',[u,v-1.42,z+.1],[u+side*1.55,v-1.78,z+.13],[u+side*1.55,v-1.15,z+.68])
   }else if(route==='flare'){
     ridge(u,v+.22,z,.74,.48,1.13,side*.44)
     ridge(u+side*.38,v+.1,z+.5,.54,.65,.88,side*.21)
     protrusion(u,v-.02,z+.29,.13,.48,.22,-side*.13)
     if(i%2===0)disc(u+side*.34,v-.69,z+.46,.43,side*.38)
   }else if(route==='garden'){
     ridge(u,v,z,.54,.38,.81,side*.31)
     protrusion(u+side*.27,v,z+.11,.16,1.31,.32,-side*.45)
     ridge(u-side*.24,v-1.15,z+.12,.57,.48,.49,side*.06)
     ridge(u+side*.40,v-1.08,z+.36,.45,.46,.50,-side*.16)
     filament(u-side*.10,u+side*.34,v-.34,z+.2,.75)
   }else if(route==='rings'){
     disc(u*.96,v-.42,z+.39,.76,side*.34)
     disc(u+side*.42,v-.18,z+1.51,.58,-side*.29)
     protrusion(u,v+.18,z+.86,.085,.68,.31,side*.09)
   }else{
     flow(z,u*.75,1.22,.50)
     protrusion(u,v,z,.36,.76,.53)
     protrusion(u-side*.17,v-.34,z+.27,.14,.58,.33,-side*.10)
     protrusion(u+side*.39,v,z+.57,.20,1.42,.23)
     protrusion(u+side*.61,v-.78,z+.52,.31,.08,.18)
     filament(u-side*.14,u-side*.28,1.08,z,.93)
   }
 }
 function project([u,v,z]:V){
   const f=33/(1.08+Math.max(.06,z))
   return [50+(u-x*.89)*f,31+(v-y*.73)*f]
 }
 // Simple depth order and view rejection; capped at five distant stations.
 const depth=(f:Face)=>f.vertices.reduce((sum,v)=>sum+v[2],0)/f.vertices.length
 return <g data-flyby-terrain={route}>{faces.sort((a,b)=>depth(b)-depth(a)).map((f,i)=>{
   const s=f.vertices.map(project)
   if(s.every(([a])=>a<0)||s.every(([a])=>a>100)||s.every(([,b])=>b<0)||s.every(([,b])=>b>100))return null
   const atten=Math.min(.96,1.11-depth(f)*.083)
   return <polygon key={i} fill={f.ink} opacity={atten} points={s.map(([a,b])=>n(a)+','+n(b)).join(' ')}/>
 })}</g>
}
export default memo(Setpieces)
