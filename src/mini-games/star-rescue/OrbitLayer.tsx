import {SurfacePillar} from './SurfacePillar'
import TowerObstacle from './TowerObstacle'
import WingDrone from './WingDrone'
import {memo} from 'react'
import {assetUrl} from '../../utils/assetPaths'
import {projectAim,projectOrb,signalRing,type Orb} from './orbitPhysics'
import type {Route} from './flight'

type Props={
  lowPower?:boolean;wide?:boolean;large?:boolean;tick:number;probe?:number;route:Route;objects:readonly Orb[]; x:number; y:number; shield:boolean; companion:boolean; reduced:boolean
}
const fill={position:'absolute',inset:0,width:'100%',height:'100%',display:'block'} as const
// One physical diameter in both axes: the perspective foreshortens a
// drone without stretching it into an oval on a wide or tall viewport.
function bounds(x:number,y:number,rx:number,ry:number,min=0){
  const size='max('+min+'px,'+rx*100+'cqw + '+ry*100+'cqh)'
  return {position:'absolute',left:x*100+'%',top:y*100+'%',transform:'translate(-50%,-50%)',
    width:size,height:size} as const
}

// Ivory-outlined five-point pickups and mint capsules can't be mistaken for
// the notched falling hazards, even on a monochrome display.
const signs={
  star:<>
    <path fill="#ffc123" stroke="#fffab7" strokeWidth="7" strokeLinejoin="round"
      d="M50 5 64 35 96 38 72 60 78 92 50 76 22 92 28 60 4 38 36 35Z"/>
    <path fill="#fff5a3" d="M50 5 50 52 4 38 36 35ZM50 52 96 38 72 60 78 92Z"/>
    <path fill="#d28610" d="M22 92 50 52 78 92 50 76Z"/>
    <circle cx="50" cy="50" r="10" fill="#fff"/>
  </>,
  rock:<>
    <path fill="#713449" stroke="#ffb493" strokeWidth="5" strokeLinejoin="round"
      d="M4 36 24 9 60 3 88 20 97 51 81 84 54 97 22 87 6 69Z"/>
    <path fill="#f47d59" d="M4 36 24 9 60 3 88 20 61 23 26 49Z"/>
    <path fill="#a6454c" d="M6 69 24 33 51 32 60 77 22 87Z"/>
    <path fill="#422343" d="M22 87 59 70 83 42 97 51 81 84 54 97Z"/>
    <path fill="#ffe8bb" d="M25 11 60 5 30 23 11 33Z"/>
    <path stroke="#451e33" strokeWidth="18" d="M33 37 68 72M68 37 33 72"/>
    <path stroke="#fff0d9" strokeWidth="9" d="M33 37 68 72M68 37 33 72"/>
  </>,
  pulse:<>
    <path fill="#f24156" stroke="#ffddcd" strokeWidth="7" strokeLinejoin="round"
      d="M50 96 5 12 50 29 95 12Z"/>
    <path fill="#fff4ec" d="M50 74 28 38 50 47 72 38Z"/>
  </>,
  bolt:<>
    <rect width="100" height="100" rx="49" fill="#32e4ff"/>
    <rect x="19" y="4" width="62" height="77" rx="31" fill="#fcffff"/>
  </>,
  spark:<g fill="none" strokeLinecap="round">
    <circle cx="50" cy="50" r="31" stroke="#8be7fd" strokeWidth="3"/>
    <path stroke="#ffde80" strokeWidth="7" d="M50 5V16M50 84V95M5 50H16M84 50H95"/>
    <path stroke="#fff" strokeWidth="4" d="M19 19 27 27M73 73 81 81M19 81 27 73M73 27 81 19"/>
  </g>,
  tender:<>
    <path d="M50 3 82 48 93 84 50 71 7 84 18 48Z" fill="#b8f3ff" stroke="#41cfff" strokeWidth="5"/>
    <path d="M50 11 68 68 50 94 32 68Z" fill="#1269cd"/>
    <circle cx="50" cy="51" r="11" fill="#fff"/>
  </>,
  shield:<>
    <ellipse cx="50" cy="50" rx="48" ry="47" fill="#14bccc" fillOpacity=".08" stroke="#69e8ff" strokeWidth="1.5"/>
    <path stroke="#c6fcff" strokeWidth="3" fill="none"
      d="M8 36Q17 9 44 7M56 7Q83 9 92 36M8 64Q17 91 44 93M56 93Q83 91 92 64"/>
  </>,
}
const Sign=memo(function Sign({kind}:{kind:keyof typeof signs}){
  return <svg style={fill} viewBox="0 0 100 100" preserveAspectRatio={kind==='bolt'?'none':'xMidYMid meet'}>{signs[kind]}</svg>
})

// The physics layer emits ONE short-lived spark only when a real target
// reaches zero HP. Derive its size from that lifetime, not from CSS clocks.
function Burst({life,reduced}:{life:number;reduced:boolean}){
  const t=reduced?.4:1-life/15
  return <svg data-burst="" viewBox="0 0 100 100"
    style={{...fill,overflow:'visible',opacity:reduced?1:Math.min(1,2*(1-t)),transform:'scale('+(1.15+t*1.35)+')'}}>
    <circle cx="50" cy="50" r="26" fill="#ffaa2b26" stroke="#ffcd6a" strokeWidth="3"/>
    <path d="M50 22 56 43 79 50 56 56 50 77 44 56 22 50 44 43Z" fill="#fff6ae"/>
    {signs.spark}
    {[0,72,144,216,288].map(a=><path key={a} d="M50 4 54 12 50 18 46 12Z" transform={'rotate('+a+' 50 50)'} fill="#8deaff"/>)}
  </svg>
}

const art={boss:assetUrl('images/star-rescue/boss.webp'),drone:assetUrl('images/star-rescue/drone.webp')}
const Carrier=memo(function Carrier({kind,hp,tilt}:{kind:'boss'|'drone';hp:number;tilt:number}){
  const boss=kind==='boss'
  return <>
    <svg style={fill} viewBox="0 0 100 100" preserveAspectRatio="xMidYMid meet">
      {boss?<g>
        <path d="M1 44 15 19 39 13H61L85 19 99 44 86 82 63 75H37L14 82Z"
          stroke="#f098f2" strokeWidth="2" fill="#411d57"/>
        <path fill="#a64dcf" d="M2 44 15 19 42 15 30 43 11 57ZM98 44 85 19 58 15 70 43 89 57Z"/>
        <path fill="#ffb3d4" d="M4 41 16 21 26 20 14 32ZM96 41 84 21 74 20 86 32Z"/>
        <path fill="#fe489d" d="M10 59 27 50 17 71ZM90 59 73 50 83 71Z"/>
      </g>:<g>
        <path fill="#743026" stroke="#ffc26b" strokeWidth="3"
          d="M2 45 21 19 43 25H57L79 19 98 45 89 70 71 64H29L11 70Z"/>
        <path fill="#ffd169" d="M3 45 21 20 34 23 18 31ZM97 45 79 20 66 23 82 31Z"/>
      </g>}
    </svg>
    <img alt="" draggable={false} src={art[kind]} style={{...fill,objectFit:'contain',
      transform:'perspective(240px) rotateY('+tilt+'deg)',maxWidth:'none',maxHeight:'none'}}/>
    {boss&&<svg style={{...fill,zIndex:1}} viewBox="0 0 100 100" preserveAspectRatio="xMidYMid meet">
        {Array.from({length:12},(_,i)=><rect key={i} x={14.5+i*6} y="2" width="5" height="7" rx="1"
          fill={i<hp?'#ffcee3':'#441248'} stroke="#46143c" strokeWidth="1"/>)}
    </svg>}
  </>
})

const tint={mist:'#a6ffd3',garden:'#87fadb',ruins:'#ffd791',rings:'#f597ff',forge:'#ff8657',flare:'#ffad54',ice:'#84e5fb',calm:'#70d6fc',vein:'#ffbb64',storm:'#d3a0ff'}

// A runway disappearing into the same vanishing point as the projected
// flight. Use the simulation clock only; reduced motion still shows depth.
function Corridor({tick,route,reduced}:Pick<Props,'tick'|'route'|'reduced'>){
  const offset=reduced?0:(tick%48)/48
  return <svg style={{...fill,overflow:'visible',color:tint[route]}} viewBox="0 0 1000 1000"
      preserveAspectRatio="none" fill="none" stroke="currentColor">
    <path d="M-900 1650 500 310 1900 1650Z" fill="currentColor" fillOpacity=".05" strokeOpacity=".45" strokeWidth="4"/>
    <path d="M-1350 -580 500 310 2350 -580M-1600 660 500 310 2600 660M-400 1800 500 310 1400 1800"
      strokeOpacity=".23" strokeWidth="2"/>
    {Array.from({length:12},(_,i)=>{
      const t=(i+offset)/12,k=t*t*2
      return <g key={i} transform={'translate(500 310) scale('+k+')'} opacity={Math.min(1,t*2)}>
        <path d="M-710 680H710M-1280 -615 -1280 214 -710 680M1280 -615 1280 214 710 680" strokeWidth="2" strokeOpacity=".38"/>
        <path d="M-878 546 -802 621 M-771 630 -708 680H-627M878 546 802 621M771 630 708 680H627" strokeWidth="12"/>
        <path d="M-596 678H-550M550 678H596" stroke="#fffbe8" strokeWidth="7"/>
      </g>
    })}
    {Array.from({length:42},(_,i)=>{
      const angle=i*2.39996,d=((i*137+(reduced?0:tick))%182)/182
      const a=850*d*d,b=a*(1.025+.04*d)
      if(d<.08)return null
      return <line key={i} x1={500+Math.cos(angle)*a} y1={310+Math.sin(angle)*a}
        x2={500+Math.cos(angle)*b} y2={310+Math.sin(angle)*b}
        strokeWidth={1+2*d} opacity={Math.sin(d*Math.PI)*.67}/>
    })}
  </svg>
}

export default function OrbitLayer({lowPower=false,wide,large,objects,x,y,shield,companion,reduced,tick,route,probe}:Props){
  const aim=projectAim(x,y)
  const ring=probe!==undefined?signalRing(tick,probe):null
  return <div aria-hidden="true" data-orbit-layer="" style={{...fill,pointerEvents:'none'}}>
    {route!=='calm'&&route!=='ruins'&&<Corridor tick={tick} route={route} reduced={reduced}/>}
    {objects.map(projectOrb).map(o=>{
      if(o.kind==='tower')return <div data-orb="tower" key={o.id} data-tower={o.style} data-z={o.z}
        style={{position:'absolute',top:(o.y-o.ry)*100+'%',left:(o.x-o.rx)*100+'%',
          width:o.rx*200+'%',height:o.ry*200+'%',zIndex:Math.round(120-o.z*100)}}>
        {o.surface?<SurfacePillar kind={o.surface} side={o.x} altitude={o.y} z={o.z} keySeed={o.id} lite={lowPower} reduced={reduced}/>:
          <TowerObstacle route={route} style={o.style??'spire'} z={Math.max(0,o.z)} lowPower={lowPower||reduced}/>}
      </div>
      if(o.kind==='relay')return <svg data-orb="relay" key={o.id} data-z={o.z}
        viewBox="0 0 100 100" style={{...bounds(o.x,o.y,o.rx,o.ry,22),zIndex:Math.round(122-o.z*100)}}>
        <path d="M50 4 96 50 50 96 4 50Z" stroke="#fff" fill="#0c3554" strokeWidth="6"/>
        <path d="M50 18 82 50 50 82 18 50Z" stroke="#53ffde" fill="#28c5b9" fillOpacity=".35" strokeWidth="6"/>
        <circle cx="50" cy="50" r="12" fill="#fffde0"/>
      </svg>
      const tilt=reduced?0:Math.max(-16,Math.min(16,Math.round(o.vx*75)))
      const beam=o.kind==='bolt'
      const box=beam&&large?bounds(o.x,o.y,.045*o.scale,.045*o.scale,8):beam?{...bounds(o.x,o.y,.025*o.scale,.025*o.scale,8),width:'max(3px,'+(o.scale*1.2)+'cqmin)',boxShadow:'0 0 8px #20ebff',borderRadius:'50%'}:
        bounds(o.x,o.y,o.rx,o.ry,o.kind==='pulse'?8:12)
      const contact=o.kind==='rock'||o.kind==='boss'||o.kind==='drone'
      return <div key={o.id} data-orb={o.kind} data-z={o.z} style={{...box,zIndex:Math.round(120-o.z*100)}}>
        {contact&&<div data-halo="" style={{
          position:'absolute',top:'50%',left:'50%',transform:'translate(-50%,-50%)',
          width:o.rx*200+'cqw',height:o.ry*200+'cqh',borderRadius:'100%',
          background:'#ff994922',boxShadow:'0 0 7px #ff944f65',
          border:'1px solid #ffcf928c'
        }}/>}
        {o.wing?<WingDrone wing={o.wing} hp={o.hp}/>:beam&&large?<svg viewBox="0 0 100 100" style={fill}><circle cx="50" cy="50" r="43" fill="#9cf7ff" stroke="white" strokeWidth="8"/></svg>:o.kind==='spark'?<Burst life={o.hp} reduced={reduced}/>:o.kind==='drone'||o.kind==='boss'?<Carrier kind={o.kind} hp={o.hp} tilt={tilt}/>:<Sign kind={o.kind}/>}
      </div>
    })}
    {ring&&<svg data-signal="" data-z={ring.z} viewBox="0 0 100 100"
      style={{...bounds(ring.cx,ring.cy,(wide?.198:.083)*ring.scale,(wide?.198:.083)*ring.scale,26),zIndex:126}}>
      <ellipse cx="50" cy="50" rx="45" ry="45" fill="#40185177" stroke="#fff" strokeWidth="3"/>
      <circle cx="50" cy="50" r="40" fill="none" stroke="#ff83e6" strokeWidth="6" strokeDasharray="20 5"/>
      <path d="M33 38a17 14 0 1 1 28 12q-11 6-11 12M50 73v1" fill="none" stroke="#fff" strokeLinecap="round" strokeWidth="9"/>
    </svg>}
    <svg data-aim-reticle="" data-aim-x={aim.x} data-aim-y={aim.y} viewBox="0 0 100 100" style={{...bounds(aim.x,aim.y,.028,.028,22),zIndex:135}}>
      <path d="M9 37V9H37M63 9H91V37M91 63V91H63M37 91H9V63" fill="none"
       strokeWidth="6" stroke="#baffec" style={{filter:'drop-shadow(0 1px 2px #10224f)'}}/>
      <circle cx="50" cy="50" r="5" fill="#ddfff2"/>
    </svg>
    {shield&&<div data-barrier="" style={{...bounds(x,y,.108,.108),zIndex:130}}><Sign kind="shield"/></div>}
    {companion&&<div data-tender="" style={{...bounds(x+.083,y+.016,.029,.035),zIndex:130}}><Sign kind="tender"/></div>}
  </div>
}
