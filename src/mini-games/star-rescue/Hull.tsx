import React from 'react'
import type {Flight} from './flight'
import {durability,hull} from './flight'

export default function Hull({run:r}:{run:Flight}){
  const hp=hull(r),max=durability(r.difficulty,r.voyage)
  if(!max)return null
  return <span className="sr-hull" data-hull={hp} role="meter" aria-label={'HP '+hp+' / '+max}
     aria-valuemin={0} aria-valuemax={max} aria-valuenow={hp} data-low={hp<=2}>
    <b>HP {hp}/{max}</b>
    <span aria-hidden="true">{Array.from({length:max},(_,i)=>
      <i key={i} data-full={i<hp} data-edge={hp===i&&r.phase==='flight'&&!!r.orbit?.hits}/>)}</span>
  </span>
}
