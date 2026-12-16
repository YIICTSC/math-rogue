import React from 'react'
import {regionalAnnexHasTree,type RegionalAnnex} from './regionalAnnex'

const hex=(value:number)=>'#'+value.toString(16).padStart(6,'0')
export default function RegionalAnnexSketch({map}:{map:RegionalAnnex}){
 const p=map.palette
 return <svg className="gm-land" viewBox="0 0 150 100" preserveAspectRatio="none" aria-hidden="true">
  <rect width="150" height="100" fill={hex(p.grass)}/>
  {map.mask.flatMap((row,y)=>[...row].map((v,x)=><g key={x+':'+y}>
   <rect x={x*10} y={y*10} width="10" height="10" fill={hex(v==='~'?p.water:v==='#'?p.edge:(y===map.arrival.y||y===7||x===12)?p.path:p.grass)} opacity={.88+((x+y)%3)*.055}/>
   {regionalAnnexHasTree(map,x,y)&&<path d={`M ${x*10+5} ${y*10+1} l 4 6 h -3 v 2 h -2 v -2 h -3 z`} fill={map.region==='stars'?'#aa9bd5':'#7ab47c'} opacity=".9"/>}
   {v==='~'?<path d={`M ${x*10+1} ${y*10+6} q 2 -2 4 0 t 4 0`} fill="none" stroke="#fff" strokeWidth=".55" opacity=".55"/>:
    v==='#'?<path d={`M ${x*10+1} ${y*10+8} l 1 -4 3 -2 4 3 -1 3 z`} fill={hex(p.stone)} opacity=".82"/>:
    (x*13+y*7+map.index)%8===0?<circle cx={x*10+6} cy={y*10+4} r=".75" fill={hex(p.accent)} opacity=".65"/>:null}
  </g>))}
  <circle cx={map.feature.x*10+5} cy={map.feature.y*10+5} r="4.2" fill="none" stroke={hex(p.accent)} strokeWidth=".65"/>
 </svg>
}
