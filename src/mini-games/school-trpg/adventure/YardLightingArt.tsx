import React from 'react';
// Light grading uses small shared, alpha-preserving matrices rather than
// bitmap overlays. Dark objects retain silhouette and original painted detail.
const tints=[[.48,.62,.88],[.62,.72,.88],[.78,.81,.86],[.97,.92,.79],[1.12,1.04,.84]] as const;
export const yardLightFilter=(prefix:string,strength:number)=>'url(#'+prefix+'-night-'+strength+')';
export function YardLightingDefs({prefix}:{prefix:string}){
 return <defs>{tints.map(([r,g,b],i)=><filter key={i} id={prefix+'-night-'+i} x="-10%" y="-10%" width="120%" height="120%" colorInterpolationFilters="sRGB">
  <feColorMatrix type="matrix" values={`${r} 0 0 0 0 0 ${g} 0 0 0 0 0 ${b} 0 0 0 0 0 1 0`}/>
 </filter>)}
 <radialGradient id={prefix+'-lamp-aura'}><stop stopColor="#fff6b0" stopOpacity=".78"/><stop offset=".48" stopColor="#ffd66f" stopOpacity=".27"/><stop offset="1" stopColor="#ffb75d" stopOpacity="0"/></radialGradient>
 </defs>;
}
/** Lens position from the four existing source atlas frames; only a tiny aura
 * overlays the painted glass, never a replacement silhouette or sprite. */
export function YardLanternAura({prefix,frame,size,anchorY,base}:{prefix:string;frame:number;size:number;anchorY:number;base:number}){
 const x=(frame===0||frame===3?.055:-.055)*size,y=(.35-anchorY)*size-base;
 return <circle data-yard-lantern-glow="" cx={x} cy={y} r={size*.19} fill={'url(#'+prefix+'-lamp-aura)'} pointerEvents="none"/>;
}
