import {memo} from 'react'
import {assetUrl} from '../../utils/assetPaths'
import type {Orb} from './orbitPhysics'

type Props={
  objects:readonly Orb[]; x:number; y:number; shield:boolean; companion:boolean; reduced:boolean
}
const fill={position:'absolute',inset:0,width:'100%',height:'100%',display:'block'} as const
function bounds(x:number,y:number,rx:number,ry:number){
  return {position:'absolute',left:(x-rx)*100+'%',top:(y-ry)*100+'%',
    width:rx*200+'%',height:ry*200+'%'} as const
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
  return <svg style={fill} viewBox="0 0 100 100" preserveAspectRatio="none">{signs[kind]}</svg>
})

const art={boss:assetUrl('images/star-rescue/boss.webp'),drone:assetUrl('images/star-rescue/drone.webp')}
const Carrier=memo(function Carrier({kind,hp,tilt}:{kind:'boss'|'drone';hp:number;tilt:number}){
  const boss=kind==='boss'
  return <>
    <svg style={fill} viewBox="0 0 100 100" preserveAspectRatio="none">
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
    {boss&&<svg style={{...fill,zIndex:1}} viewBox="0 0 100 100" preserveAspectRatio="none">
        {Array.from({length:12},(_,i)=><rect key={i} x={14.5+i*6} y="2" width="5" height="7" rx="1"
          fill={i<hp?'#ffcee3':'#441248'} stroke="#46143c" strokeWidth="1"/>)}
    </svg>}
  </>
})

// No independent clock, extrapolation or hit detection. The display freezes
// on the exact simulation snapshot, including in paused and reduced-motion play.
export default function OrbitLayer({objects,x,y,shield,companion,reduced}:Props){
  return <div aria-hidden="true" data-orbit-layer="" style={{...fill,pointerEvents:'none',overflow:'hidden',isolation:'isolate'}}>
    {objects.map(o=>{
      const tilt=reduced?0:Math.max(-16,Math.min(16,Math.round(o.vx*75)))
      return <div key={o.id} data-orb={o.kind} style={{...bounds(o.x,o.y,o.rx,o.ry),zIndex:o.kind==='pulse'?2:undefined}}>
        {o.kind==='drone'||o.kind==='boss'?<Carrier kind={o.kind} hp={o.hp} tilt={tilt}/>:<Sign kind={o.kind}/>}
      </div>
    })}
    {shield&&<div data-barrier="" style={bounds(x,y,.105,.105)}><Sign kind="shield"/></div>}
    {companion&&<div data-tender="" style={bounds(x+.083,y+.016,.029,.035)}><Sign kind="tender"/></div>}
  </div>
}
