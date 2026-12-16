import React from 'react'
import LateExpansionIllustration,{hasLateExpansionIllustration} from './LateExpansionIllustration'
import {expansionHex,expansionPuppet,type Traits,type Part,type Point} from './expansionPuppet'

/** Static projection of the same core blueprint, without Three.js or image fetches. */
const project=([x,y,z]:Point):[number,number,number]=>[x*.91-z*.415,-y*.95+(z*.91+x*.415)*.19,z*.91+x*.415+y*.15]
const twist=(p:Point,a:Point):Point=>{
 let [x,y,z]=p
 ;[y,z]=[y*Math.cos(a[0])-z*Math.sin(a[0]),y*Math.sin(a[0])+z*Math.cos(a[0])]
 ;[x,z]=[x*Math.cos(a[1])+z*Math.sin(a[1]),-x*Math.sin(a[1])+z*Math.cos(a[1])]
 return [x*Math.cos(a[2])-y*Math.sin(a[2]),x*Math.sin(a[2])+y*Math.cos(a[2]),z]
}
function point(bit:Part,x:number,y:number,z:number){
 const p=twist([x*bit.r[0],y*bit.r[1],z*bit.r[2]],bit.rotation)
 return project([p[0]+bit.p[0],p[1]+bit.p[1],p[2]+bit.p[2]])
}
function convex(raw:[number,number,number][]){
 const points=raw.sort((a,b)=>a[0]-b[0]||a[1]-b[1])
 const cross=(a:typeof points[number],b:typeof points[number],c:typeof points[number])=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
 const half=(p:typeof points)=>{
  const chain:typeof points=[]
  for(const b of p){while(chain.length>1&&cross(chain[chain.length-2],chain[chain.length-1],b)<=1e-8)chain.pop();chain.push(b)}
  return chain.slice(0,-1)
 }
 return [...half(points),...half([...points].reverse())].map(p=>p.slice(0,2).map(x=>x.toFixed(3)).join(',')).join(' ')
}
function silhouette(bit:Part){
 if(bit.shape==='box')return [-1,1].flatMap(x=>[-1,1].flatMap(y=>[-1,1].map(z=>point(bit,x,y,z))))
 if(bit.shape==='cone')return [point(bit,0,1,0),...Array.from({length:10},(_,i)=>point(bit,Math.cos(i*.628),-1,Math.sin(i*.628)))]
 if(bit.shape==='facet')return [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1],[-.63,.62,.64],[.61,-.56,.63]].map(([x,y,z])=>point(bit,x,y,z))
 return [-.72,0,.72].flatMap(y=>Array.from({length:14},(_,i)=>point(bit,Math.cos(i*Math.PI/7)*Math.sqrt(1-y*y),y,Math.sin(i*Math.PI/7)*Math.sqrt(1-y*y))))
}
export default function ExpansionBadge({id,traits,variant=false}:{id:string;traits:Traits;variant?:boolean}){
 if(hasLateExpansionIllustration(traits.family))return <LateExpansionIllustration id={id} traits={traits} variant={variant}/>
 const bits=expansionPuppet(traits,variant).parts.map((p,i)=>({p,i,z:project(p.p)[2],points:convex(silhouette(p))}))
 bits.sort((a,b)=>a.z-b.z||a.i-b.i)
 return <svg data-expansion-badge={id} aria-hidden viewBox="-1.78 -2.18 3.56 2.48" preserveAspectRatio="xMidYMid meet"
  style={{height:'98%',maxWidth:'98%',minWidth:0,flex:1}} stroke="#182b45" strokeWidth=".027" strokeLinejoin="round" strokeLinecap="round">
  <ellipse cx="0" cy=".10" rx=".72" ry=".11" fill="#18334755" stroke="none"/>
  {bits.map(({p,i,points})=>p.shape==='ring'?
   <ellipse key={i} cx={project(p.p)[0]} cy={project(p.p)[1]} rx={p.r[0]*.92} ry={p.r[1]*.83} stroke={expansionHex(p.c)} strokeWidth={Math.max(.026,p.r[0]*.37)} fill="none"/>:
   <polygon key={i} points={points} fill={expansionHex(p.c)} stroke={p.r[0]<.075?'none':undefined}/>)}
 </svg>
}
