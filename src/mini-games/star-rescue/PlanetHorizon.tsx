import OuterBiomeSetpieces from './OuterBiomeSetpieces'
import BiomeSky from './BiomeSky'
import React,{memo,useId} from 'react'
import type {Route} from './flight'
type Props={route:Route;tick:number;x:number;y:number;lowPower:boolean;reduced:boolean;boss:boolean;backdrop?:string}
type Theme={space:string;light:string;middle:string;dark:string;motif:'ridge'|'spires'|'rocks'|'pylons'|'habitat'|'trees';ring:boolean;planet:number}
type Point=[number,number,number]
type Poly={points:string;color:string;depth:number;alpha:number}
const themes:Record<Route,Theme>={
  calm:{space:'#132440',light:'#a6c4ec',middle:'#566f9b',dark:'#1b3053',motif:'ridge',ring:false,planet:.72},
  storm:{space:'#241f43',light:'#d4a7fa',middle:'#76629a',dark:'#36244f',motif:'spires',ring:false,planet:.84},
  vein:{space:'#0b293b',light:'#8ce9e5',middle:'#3595ad',dark:'#0d415a',motif:'pylons',ring:true,planet:.76},
  ice:{space:'#0d2746',light:'#c7eeff',middle:'#5580b2',dark:'#224d77',motif:'spires',ring:false,planet:.59},
  mist:{space:'#2d224a',light:'#e9c7ee',middle:'#9579b0',dark:'#4d3c6c',motif:'rocks',ring:true,planet:.68},
  flare:{space:'#3c2138',light:'#ffdca0',middle:'#c07654',dark:'#603b50',motif:'rocks',ring:false,planet:.90},
  garden:{space:'#132e3e',light:'#bbf0a5',middle:'#497b78',dark:'#22544e',motif:'trees',ring:false,planet:.69},
  ruins:{space:'#31243d',light:'#f5c7a0',middle:'#9d756d',dark:'#51374f',motif:'pylons',ring:false,planet:.81},
  rings:{space:'#15244c',light:'#b4e0ff',middle:'#6a82b9',dark:'#354770',motif:'rocks',ring:true,planet:1.02},
  forge:{space:'#2d2339',light:'#ffd18f',middle:'#966860',dark:'#41344a',motif:'habitat',ring:false,planet:.62},
}
const routeNames=Object.keys(themes)
function hash(n:number){const a=Math.sin(n*71.89+56.13)*19033.371;return a-Math.floor(a)}
const wrap=(n:number,r:number)=>((n%r)+r)%r
const q=(n:number)=>Number.isFinite(n)?n:0
const fx=(n:number)=>n.toFixed(2)
const idle=0.03
const boxSides=[[0,3,2,1],[4,5,6,7],[0,4,7,3],[1,2,6,5],[0,1,5,4],[3,7,6,2]]
function Horizon({route,tick,x,y,lowPower,reduced,boss,backdrop}:Props){
  const uid='planet-'+useId().replace(/[^a-z0-9_-]/gi,'')
  const t=reduced?idle:Math.max(0,q(tick))/60
  const cx=reduced?0:q(x)-.5,cy=reduced?0:q(y)-.62
  const world=themes[route],i=routeNames.indexOf(route)+1
  const horizon=31
  const pX=i%2===0?20:79, pY=18+(i%3)*2
  const swayX=-cx*3.0+t*.12, swayY=-cy*3.3+Math.sin(t*.30)*.21
  const turn=.11*Math.sin(t*.40)+cx*.06
  const atlas:Poly[]=[]
  // Physical xyz geometry is projected through the moving planet-side camera;
  // right and left form different skylines, while the firing corridor stays open.
  function proj([wx,wy,wz]:Point):[number,number]{
    const scale=34/(1.12+wz)
    return [50+(wx-cx*.86+turn*(wz-.8))*scale,horizon+(wy-cy*.78)*scale]
  }
  function face(vertices:Point[],color:string,alpha:number) {
    const a=vertices.map(proj)
    if(a.every(([vx,vy])=>vx<-6||vx>106||vy<-8||vy>108))return
    atlas.push({color,alpha,depth:vertices.reduce((s,p)=>s+p[2],0)/vertices.length,points:a.map(v=>v.map(fx).join(',')).join(' ')})
  }
  function rock(wx:number,wy:number,z:number,s:number,alpha:number,sharp=false){
    const a:Point=[wx-s,wy,z], b:Point=[wx+s*.88,wy+s*.12,z], c:Point=[wx+s*.74,wy,z+s*.6]
    const d:Point=[wx-s*.63,wy+s*.20,z+s*.56], h:Point=[wx+s*.14,wy-s*(sharp?2.2:.87),z+s*.24]
    face([a,b,h],world.middle,alpha);face([b,c,h],world.dark,alpha);face([a,d,h],world.light,alpha*.72)
  }
  function box(wx:number,wy:number,z:number,w:number,h:number,d:number,alpha:number,narrow=1){
    const v:Point[]=[[wx-w*narrow,wy-h,z],[wx+w*narrow,wy-h,z],[wx+w,wy,z],[wx-w,wy,z],
      [wx-w*narrow,wy-h,z+d],[wx+w*narrow,wy-h,z+d],[wx+w,wy,z+d],[wx-w,wy,z+d]]
    const cols=[world.middle,world.dark,world.dark,world.middle,world.light,world.dark]
    boxSides.forEach((f,j)=>face(f.map(k=>v[k]),cols[j],alpha*(j===4?.88:1)))
  }
  const fields=lowPower?9:17
  for(let n=0;n<fields;n++){
    const j=n+1+i*37
    const near=n%3===0
    const z=.63+wrap(n*.44+i*.38-t*(near?.29:.16),4.68)
    const fade=Math.min(1,(z-.63)*1.95,(5.31-z)*1.4)
    const side=n%2?-1:1
    const wx=side*(1.71+hash(j)*1.76)
    const wy=.56+hash(j+4)*.48
    const d=.14+hash(j+3)*.31,alpha=(near?.37:.25)*fade
    if(world.motif==='spires')rock(wx,wy,z,d,alpha,true)
    else if(world.motif==='pylons'){
      box(wx,wy,z,d*.66,.65+d,.31,alpha,.78)
      if(n%4===0)box(wx,wy-.64,z,d*.94,.16,.33,alpha*.88,1)
    } else if(world.motif==='habitat'){
      box(wx,wy,z,d*1.17,.52+d,.43,alpha)
      if(n%3!==0)box(wx,wy-.43,z+.08,d*.72,.26,.35,alpha*.92)
    } else if(world.motif==='trees'){
      box(wx,wy,z,d*.22,.39+d,.17,alpha)
      rock(wx,wy-.4,z+.04,d*.78,alpha,true)
      if(n%3===0)rock(wx+.19,wy-.34,z+.12,d*.58,alpha)
    } else {
      rock(wx,wy,z,d*(world.motif==='ridge'?1.45:1.0),alpha)
      if(world.motif==='ridge'&&!lowPower)rock(wx+side*.39,wy+.05,z+.16,d*1.08,alpha)
    }
  }
  atlas.sort((a,b)=>b.depth-a.depth)
  const dust=Array.from({length:lowPower?12:29},(_,j)=>{
    const z=.6+wrap(j*.69-t*.25,5.1),k=j+i*73
    const [u,v]=proj([(hash(k)*6.4-3.2),hash(k+13)*2-.75,z])
    const op=Math.min(.34,(z-.6)*.11,(5.7-z)*.28)
    return <circle key={j} cx={fx(u)} cy={fx(v)} r={fx(.10+.32/(z+.40))}
      fill={j%3===0?world.light:'#f2f8ff'} opacity={op} />
  })
  const planetRadius=14.8*world.planet
  return <div aria-hidden="true" data-planet-horizon={route} data-scenery-tick={reduced?0:tick}
    style={{position:'absolute',inset:0,overflow:'hidden',pointerEvents:'none',zIndex:0}}>
    {backdrop&&<div data-drift-sky="" style={{position:'absolute',inset:'-6%',backgroundImage:'url("'+backdrop+'")',
      backgroundSize:'cover',backgroundPosition:'center',opacity:.98,
      transform:'translate('+(-cx*5.5+Math.sin(t*.24)*1.7)+'%,'+(-cy*4.2+Math.sin(t*.18)*1.0)+'%) scale('+(1.025+Math.min(20,t)*.0012)+')'}}/>}
    <svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" width="100%" height="100%"
      aria-hidden="true" focusable="false" style={{position:'absolute',inset:0,overflow:'hidden'}}>
      <defs>
        <radialGradient id={uid} cx="31%" cy="25%" r="77%">
          <stop offset="0%" stopColor={world.light}/><stop offset="67%" stopColor={world.middle}/>
          <stop offset="100%" stopColor={world.space}/>
        </radialGradient>
      </defs>
      <g transform={`translate(${fx(pX+swayX)} ${fx(pY+swayY)})`} opacity={boss?.32:.42} data-distance="deep">
        <circle cx="0" cy="0" r={planetRadius} fill={'url(#'+uid+')'} />
        <circle cx="0" cy="0" r={planetRadius} fill="none" stroke={world.light} strokeOpacity=".54" strokeWidth=".18"/>
        {world.ring&&<g transform="rotate(-19)">
          <ellipse cx="0" cy="0" rx={planetRadius*1.64} ry={planetRadius*.36} fill="none" stroke={world.light} strokeWidth=".38" opacity=".67"/>
          <ellipse cx="0" cy="0" rx={planetRadius*1.83} ry={planetRadius*.44} fill="none" stroke={world.light} strokeWidth=".18" opacity=".6"/>
        </g>}
      </g>
      <g data-distance="terrain">{atlas.map((a,n)=><polygon key={n} fill={a.color} points={a.points} opacity={a.alpha}/>)}</g>
      <g data-distance="dust">{dust}</g>
    </svg>
    <svg aria-hidden="true" focusable="false" viewBox="0 0 100 100" preserveAspectRatio="none"
      style={{position:'absolute',width:'100%',height:'100%',inset:0}}>
      {route!=='calm'&&route!=='ruins'&&<OuterBiomeSetpieces route={route} t={t} x={cx} y={cy} lite={lowPower} returning={boss}/>}
      <BiomeSky route={route} t={t} x={cx} lite={lowPower}/>
    </svg>
    <div aria-hidden="true" style={{position:'absolute',inset:0,background:'linear-gradient(180deg,#07112842 0%,transparent 31%,#0711280a 61%,#060f2459 100%)'}}/>
  </div>
}
const tickStep=(p:Props)=>p.reduced?0:Math.floor(p.tick/(p.lowPower?6:3))
export default memo(Horizon,(a,b)=>a.route===b.route&&a.reduced===b.reduced&&a.lowPower===b.lowPower&&a.boss===b.boss&&a.backdrop===b.backdrop&&tickStep(a)===tickStep(b))
