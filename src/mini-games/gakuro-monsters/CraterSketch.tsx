import React from 'react'
import {craterMask,craterObservations} from './craterAnnex'

export default function CraterSketch({idPrefix}:{idPrefix:string}){
 const fill=idPrefix+'-crater-ash'
 return <svg className="gm-land" viewBox="0 0 750 500" preserveAspectRatio="none" aria-hidden="true">
  <defs><pattern id={fill} width="47" height="31" patternUnits="userSpaceOnUse">
   <rect width="47" height="31" fill="#987963"/>
   <path d="M4 23l9-3m14-9 12-5m-2 22 9-2" fill="none" stroke="#ad8d73" strokeWidth="2"/>
  </pattern></defs>
  <rect width="750" height="500" fill={'url(#'+fill+')'}/>
  <path d="M60 232L125 224 125 126 625 126 625 366 665 377" fill="none" stroke="#d1a270" strokeWidth="29" strokeLinejoin="round"/>
  <path d="M60 226L102 228 111 360Q204 374 290 372T452 375L675 375" fill="none" stroke="#70998a" strokeWidth="29" strokeLinejoin="round"/>
  <path d="M126 390Q215 396 306 396T491 398L633 385" fill="none" stroke="#9accc4" strokeWidth="4" opacity=".72"/>
  {craterMask.flatMap((row,y)=>Array.from(row,(cell,x)=>cell==='#'?<g key={x+':'+y} transform={`translate(${x*50} ${y*50})`}>
   <rect width="50" height="50" fill={y>5?'#605951':'#6a5349'}/>
   <path d="M0 35L9 16L19 20L27 9L38 14L50 29V44H0Z" fill={y>5?'#81776c':'#957265'}/>
   <path d="M4 39L21 32L31 35L46 28" fill="none" stroke="#3e3937" strokeWidth="2"/>
  </g>:null))}
  {craterObservations.map(o=><g key={o.id} transform={`translate(${o.cell.x*50+25} ${o.cell.y*50+24})`}>
   <circle r="13" fill="#fff2cd" opacity=".4"/>
   {o.kind==='rim'?<path d="M-9 2Q3-7 11-4M-7 8Q2 1 8 4" fill="none" stroke="#ffe59f" strokeWidth="3" strokeLinecap="round"/>:
    <path d="M-7 6Q-11 0-6-4T-5-10M2 7Q-1 0 4-3T5-9" fill="none" stroke="#e2ffec" strokeWidth="3" strokeLinecap="round"/>}
  </g>)}
 </svg>
}
