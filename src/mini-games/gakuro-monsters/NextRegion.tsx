import React from 'react'
import * as bio from './biology'

const labels={
 city:['雷明科学学園へ','To Raimei'],
 volcano:['紅蓮学園へ','To Guren'],
 snow:['白銀学園へ','To Shirogane'],
} as const
type Destination=keyof typeof labels

// The field has exits leading back. Only suggest the immediate forward
// neighbour here, even if the player returned after earning later badges.
export function nextRegion(s:bio.Save):Destination|undefined {
 const dest=s.region==='mine'?'city':s.region==='city'?'volcano':s.region==='volcano'?'snow':undefined
 if(!dest)return
 // travel enforces the existing badge/adjacency gates and only sets region,x,y.
 // A preview must never change the player's position or write a save.
 const probe={...s}
 bio.travel(probe,dest)
 return probe.region===dest?dest:undefined
}

type Props={
 s:bio.Save
 t:(ja:string,en:string)=>string
 onTravel:(dest:Destination)=>void
}

export default function NextRegion({s,t,onTravel}:Props){
 const dest=nextRegion(s)
 if(!dest)return null
 const [ja,en]=labels[dest]
 return <button type="button" className="gm-cta" data-next-region={dest} onClick={()=>onTravel(dest)}>{t(ja,en)}</button>
}
