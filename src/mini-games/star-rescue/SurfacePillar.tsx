// Convex strata and carved orthostats in the same pinhole projection as
// projectOrb. Software projection also works on a device without WebGL.
import {memo} from 'react'

type Props={
  kind:'basalt'|'ivory'|'beam';side:number;altitude:number;z:number
  keySeed:number;lite:boolean;reduced:boolean
}
type Vertex=[number,number,number]
type Face={depth:number;ink:string;points:Vertex[]}
const stone=['#45516c','#6b6679','#97827d','#dfb48a','#a3847b','#745d63','#534f69','#434862']
const ivory=['#647588','#95aac0','#ced6db','#fff7d6','#e6ebea','#a4b5c5','#70889c','#50657a']
const metal=['#26384b','#386081','#5483a2','#88c2d9','#6193a6','#385f78','#233454','#172a3c']
const turf=['#255468','#4c906d','#8bac65','#b6d16b','#8ec460','#549860','#327471','#2e6168']
type Band=[number,number,string[]]
const arms:Band[]=[
  [0,.80,ivory],[.042,1,ivory],[.13,1,metal],[.14,.84,ivory],
  [.42,.84,metal],[.45,.85,ivory],[.82,.85,metal],[.86,1,ivory],[1,1,metal]
]
const span:Band[]=[[0,.86,ivory],[.15,1,ivory],[.36,1,metal],[.53,.91,ivory],[.88,.86,metal],[1,.82,metal]]
const cliff:Band[]=[
  [0,.72,turf],[.05,.86,turf],[.1,.96,stone],[.26,1,stone],
  [.46,.95,stone],[.51,.87,stone],[.69,.82,stone],[.8,.97,stone],[1,1,stone]
]
const rnd=(i:number)=>{const x=Math.sin(5.214*i)*725.138;return x-Math.floor(x)}

function Model({kind,side,altitude,z,keySeed,lite,reduced}:Props){
  const rock=kind==='basalt',cross=kind==='beam',n=rock&&!lite?12:8
  const profile=rock?cliff:cross?span:arms
  const faces:Face[]=[]
  const center=[.5+(.5-side)/(cross?.694:.2),.5+(.31-altitude)/(cross?.16:.65)]
  const rings=profile.map(([v,r],j)=>Array.from({length:n},(_,i):Vertex=>{
    const a=i*Math.PI*2/n
    const w=rock?Math.sin(a)*(.9+.17*rnd(keySeed+j+7*i)):Math.max(-1,Math.min(1,Math.sin(a)*1.16))
    const dz=(1-Math.cos(a))*(cross?.022:.072)
    const worn=rock&&side>.5
    const slope=worn?(v-.5)*.12:0
    const cut=worn&&j>=3&&j<6&&w>0?.125*Math.abs(w):0
    const u=.5+w*r*.5+slope-cut,h=v+(rock?.065*(rnd(i*13+keySeed+j)-.5):0)
    const f=1/(1+dz*2.2/(1+2.2*(reduced?.35:Math.max(-.05,z))))
    return [center[0]+(u-center[0])*f,center[1]+(h-center[1])*f,dz]
  }))
  const add=(points:Vertex[],ink:string)=>{
    faces.push({points,ink,depth:points.reduce((total,v)=>total+v[2],0)/points.length})
  }
  add(rings[0],rock?'#a8d561':'#fff8da')
  for(let j=0;j<rings.length-1;j++){
    for(let i=0;i<n;i++){
      const next=(i+1)%n
      const vertices=[rings[j][i],rings[j][next],rings[j+1][next],rings[j+1][i]]
      const angle=(i+.5)*2*Math.PI/n
      const light=Math.cos(angle+.9)*2.3+2.9
      const shade=Math.min(7,Math.max(0,Math.round(light+(rock?3*rnd(i+31*j+keySeed)-1.4:0))))
      const palette=profile[j][2]
      if(rock&&!lite){
        add(vertices.slice(0,3),palette[shade])
        add([vertices[2],vertices[3],vertices[0]],palette[Math.max(0,shade-1)])
      }else add(vertices,palette[shade])
    }
  }
  // Fit the solid to the actual collider; no painted walls in the gap.
  const points=rings.flat(),xs=points.map(p=>p[0]),ys=points.map(p=>p[1])
  const x0=Math.min(...xs),dx=Math.max(...xs)-x0,y0=Math.min(...ys),dy=Math.max(...ys)-y0
  const xy=([x,y]:Vertex)=>Math.round(1000*(x-x0)/dx)/10+','+Math.round(1000*(y-y0)/dy)/10
  return <svg data-landmark={kind} viewBox="0 0 100 100" preserveAspectRatio="none" width="100%" height="100%" style={{overflow:'visible'}}>
    {faces.sort((a,b)=>b.depth-a.depth).map((face,i)=><polygon key={i}
      points={face.points.map(xy).join(' ')} fill={face.ink} stroke={face.ink} strokeWidth=".55"/>)}
    {rock?<g>
      <path fill="#12364d48" d="M-1 96H98L85 105 79 112 68 108 57 115 41 107 32 111 8 105Z"/>
      <path fill="#42d6d4" fillOpacity=".46" d="M-13 99Q0 91 31 95T99 94L115 101Q63 108 -13 99"/>
      <path stroke="#f2ffff" strokeWidth="1.35" fill="none" d="M-7 96Q8 92 21 96T60 96Q89 93 107 96M15 101L62 102"/>
    </g>:cross?<path d="M31 47H45L50 72 55 47H69" stroke="#63fff3" strokeWidth="5" fill="none"/>:
      <g stroke="#194157" strokeWidth="2">
        <path stroke="none" fill="#142a4359" d="M0 100H100L139 96 97 94 64 97Z"/>
        <path d="M40 22L48 18 56 22 56 70 48 80 40 70Z" fill="#28536e"/>
        <path d="M48 27V67" stroke="#72ffec" strokeWidth="6"/>
        <path d="M25 47 48 42 71 47 48 52Z" fill="#ffe28c"/>
      </g>}
  </svg>
}
export const SurfacePillar=memo(Model)
