import React from 'react'

type Props={idPrefix:string;walkable:(x:number,y:number)=>boolean}

// Original top-down sketch. Legality is drawn from the shared annex grid,
// so every visibly solid rock/hedge agrees with movement and route finding.
export default function ForestRidgeSketch({idPrefix,walkable}:Props){
 const paper=idPrefix+'-ridge-paper'
 return <svg className="gm-land" viewBox="0 0 750 500" preserveAspectRatio="none" aria-hidden="true">
  <defs><pattern id={paper} width="36" height="32" patternUnits="userSpaceOnUse">
   <rect width="36" height="32" fill="#6fa967"/><path d="M2 17l8-5-2 5m17 9l5-9 3 7" fill="none" stroke="#88bd76" strokeWidth="1.8"/>
  </pattern></defs>
  <rect width="750" height="500" fill={'url(#'+paper+')'}/>
  <path d="M0 238Q115 186 193 230T363 248T525 177L750 245 750 323Q621 294 513 319Q415 320 335 306T145 289L0 303Z" fill="#c6af71" opacity=".56"/>
  <path d="M70 445q65-87 141-55t140 19q51-17 91 4m-310 29q64-35 106-10t117 3" fill="none" stroke="#5d9f9e" strokeWidth="9" opacity=".72"/>
  <path d="M510 143q77-70 240-60M555 150q68-54 195-45M593 153q60-36 157-31" fill="none" stroke="#dcdfad" strokeWidth="4" opacity=".55"/>
  {Array.from({length:150},(_,i)=>{
   const x=i%15,y=Math.floor(i/15)
   if(walkable(x,y))return null
   const stone=(x+y*2)%4===0
   return <g key={i} transform={'translate('+x*50+' '+y*50+')'}>
    <rect width="50" height="50" fill={stone?'#687b69':'#31684c'} opacity=".9"/>
    {stone?<path d="M3 42L9 23 18 16 23 27 31 8 41 15 48 42Z" fill="#9ca291" stroke="#536d64" strokeWidth="3"/>:
     <><ellipse cx="24" cy="37" rx="18" ry="8" fill="#28583e"/><path d="M7 34l11-18h-5L24 3l11 13h-5l12 18z" fill="#49875a"/><path d="M11 34l15-11 13 11z" fill="#599a61"/></>}
   </g>
  })}
 </svg>
}
