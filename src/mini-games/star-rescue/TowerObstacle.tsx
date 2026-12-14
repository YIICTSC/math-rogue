import React, {memo} from 'react'
import type {Route} from './flight'

type Form = 'spire' | 'gate' | 'stack'
type Props = {route:Route;style:Form;z:number;lowPower:boolean}
type V = [number,number,number]
type Plate = {v:V[];color:string}
type Skin = [base:string,trim:string,light:string,shape:number]

// Ten constructions, designed for their landscapes. Every piece shares the
// flight engine's .20 × .40 cross section. Gaps between paired gate towers
// belong to the flight engine, never to painted-on holes inside a collider.
const skins:Record<Route,Skin> = {
  calm:   ['#465d7b','#cedceb','#7ff6ff',0], // relay tower
  storm:  ['#4b3d68','#a991c9','#ffdc76',1], // lightning collector
  vein:   ['#145a67','#64aab6','#84fff4',2], // river observatory
  ice:    ['#285286','#a4d0f0','#ccf7ff',3], // crystallized platform
  mist:   ['#535177','#a29ecb','#ffd6fa',4], // survey lighthouse
  flare:  ['#70463e','#c28f68','#ffcb79',5], // solar receiver
  garden: ['#396250','#8db484','#d4ff81',6], // greenhouse seed tower
  ruins:  ['#735368','#b68979','#ffd2af',7], // ancient gate pier
  rings:  ['#3d4d86','#9aa5d6','#bcf4ff',8], // ring stabilization array
  forge:  ['#563c4c','#ba7458','#ffc270',9], // thermal exchange tower
}
const faces = [[0,3,2,1],[4,5,6,7],[0,4,7,3],[1,2,6,5],[0,1,5,4],[3,7,6,2]]
const shade = [.9,.46,.62,.75,1.16,.43]
function colorScale(hex:string,light:number) {
  const num=Number.parseInt(hex.slice(1),16)
  return 'rgb('+[num>>16,(num>>8)&255,num&255].map(x=>Math.round(Math.min(255,x*light))).join(',')+')'
}
function hull(p:Plate[], x:number,y:number,w:number,d:number,h:number,col:string,lo=1,hi=1,front=-d/2) {
  const frontZ=front, rear=front+d
  const v:V[]=[
    [x-w*hi/2,y,frontZ],[x+w*hi/2,y,frontZ],[x+w*lo/2,y+h,frontZ],[x-w*lo/2,y+h,frontZ],
    [x-w*hi/2,y,rear],[x+w*hi/2,y,rear],[x+w*lo/2,y+h,rear],[x-w*lo/2,y+h,rear],
  ]
  faces.forEach((f,i)=>p.push({v:f.map(n=>v[n]),color:colorScale(col,shade[i])}))
}
function facade(p:Plate[],points:[number,number][], z:number,c:string) {
  p.push({v:points.map(([x,y])=>[x,y,z]),color:c})
}
function slit(p:Plate[],x:number,y:number,w:number,h:number,z:number,c:string) {
  facade(p,[[x-w/2,y],[x+w/2,y],[x+w/2,y+h],[x-w/2,y+h]],z,c)
}
function construct([base,trim,light,id]:Skin,form:Form):Plate[]{
  const p:Plate[]=[]
  if(form==='gate'){
    hull(p,0,.79,.86,.45,.13,trim,1,.88)
    hull(p,0,.15,.72,.38,.65,base,1,.88)
    hull(p,0,.08,.88,.44,.13,trim,.91,1)
    slit(p,0,.245,.28,.44,-.20,'#19233b')
    slit(p,0,.26,.09,.40,-.208,light)
    for(const x of [-.24,.24])slit(p,x,.33,.042,.30,-.202,light)
    return p
  }
  if(form==='stack'){
    for(let i=0;i<3;i++){
      const w=[.76,.69,.86][i],off=[.035,-.045,0][i] * (id%2?1:-1),top=.16+i*.244
      hull(p,off,top,w,.41,.215,i===0?trim:base,1,.96)
      slit(p,off,top+.06,w*.61,.033,-.21,light)
      slit(p,off-(id%2?.16:.08),top+.12,w*.25,.029,-.21,'#24283b')
    }
    return p
  }
  hull(p,0,.76,.85,.45,.144,trim,1,.86)
  if(id===3 || id===6){
    hull(p,0,.18,.68,.38,.61,base,1,.72)
    hull(p,0,.086,.70,.42,.20,trim,1,.20)
    for(const x of [-.18,.18]) facade(p,[[x,.30],[x+.06,.41],[x,.71],[x-.06,.52]],-.194,light)
  }else if(id===1 || id===5 || id===8){
    hull(p,0,.28,.60,.37,.49,base,1,.66)
    hull(p,0,.19,.90,.38,.11,trim,1,.87)
    hull(p,0,.083,.28,.25,.12,base,1,.32)
    for(const x of [-.29,0,.29])slit(p,x,.218,.12,.020,-.202,light)
    for(const y of [.42,.53,.64])slit(p,0,y,.40,.027,-.191,light)
  }else if(id===7 || id===9){
    hull(p,0,.20,.68,.41,.60,base,1,.95)
    hull(p,0,.105,.87,.47,.16,trim,.95,.84)
    for(const x of [-.19,.19]){
      hull(p,x,.32,.15,.10,.40,trim,1,.9,-.245)
      slit(p,x,.40,.055,.22,-.251,light)
    }
    slit(p,0,.157,.47,.031,-.238,light)
  }else{
    hull(p,0,.24,.68,.38,.57,base,1,.84)
    hull(p,0,.105,.51,.35,.17,trim,1,.61)
    hull(p,0,.064,.105,.12,.12,base,1,.72)
    for(const y of [.31,.45,.61]) {
      slit(p,-.16,y,.17,.064,-.197,light)
      slit(p,.16,y,.17,.064,-.197,light)
    }
  }
  return p
}
const modelCache=new Map<string,Plate[]>()
function model(route:Route,form:Form){
  const key=route+'/'+form, hit=modelCache.get(key)
  if(hit)return hit
  const out=construct(skins[route],form)
  modelCache.set(key,out)
  return out
}
const step=(z:number,low:boolean)=>low?5:Math.round(Math.max(0,Math.min(1,z))*12)
function Tower({route,style,z,lowPower}:Props){
  const frame=step(z,lowPower)/12
  // Rotate real depth vertices against an angled camera. Far planes open out,
  // then swing toward the approach line. Projected faces are painter-sorted.
  const yaw=.29+.16*frame, pitch=.15+.12*frame
  const co=Math.cos(yaw),si=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch)
  const camera=(v:V):V=>{
    const yy=v[1]-.5,xx=v[0]*co+v[2]*si,zz=-v[0]*si+v[2]*co
    return [xx,yy*cp-zz*sp,yy*sp+zz*cp]
  }
  const all=model(route,style).map(p=>{
    const verts=p.v.map(camera)
    const pos=verts.map(([x,y,depth])=>{const perspective=1/(1+.35*depth)
      return [(50+x*96*perspective).toFixed(1),(100+y*178*perspective).toFixed(1)].join(',')})
    return {pos:pos.join(' '),col:p.color,depth:verts.reduce((s,v)=>s+v[2],0)/verts.length}
  }).sort((a,b)=>b.depth-a.depth)
  return <svg viewBox="0 0 100 200" width="100%" height="100%" preserveAspectRatio="none"
    aria-hidden="true" focusable="false" data-structure-model={route+'-'+style} style={{display:'block',pointerEvents:'none'}}>
    {all.map((f,i)=><polygon key={i} fill={f.col} points={f.pos} />)}
  </svg>
}
export default memo(Tower,(a,b)=>a.route===b.route&&a.style===b.style&&a.lowPower===b.lowPower&&step(a.z,a.lowPower)===step(b.z,b.lowPower))
