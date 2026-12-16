import React from 'react'
import {battleMarks,marksArt,type MoveKind,type Outcome} from './battleMarkData'

/** Shared battle HUD fireworks for both the conventional WebGL scene and lightweight renderer. */
export default function BattleMarks({outcome,kind,enemy=false,ally=true,inset}:{outcome?:Outcome;kind?:MoveKind;enemy?:boolean;ally?:boolean;inset?:string}){
 const marks=battleMarks(outcome,kind)
 if(!marks.length)return null
 const source=ally?(enemy?71:29):50,target=ally?(enemy?29:71):50
 return <div data-battle-mark-layer="" aria-hidden="true" style={{position:'absolute',inset:inset?inset+' 0 0':0,pointerEvents:'none',containerType:'size',overflow:'hidden'}}>
  <style>{`
.gm-semantic-mark { animation: gm-semantic-mark .67s both ease-out; transform-origin:center }
.gm-semantic-mark[data-motion="float"] { animation-name:gm-semantic-float }
.gm-semantic-mark[data-motion="veil"] { animation-name:gm-semantic-veil }
@keyframes gm-semantic-mark { 0%{opacity:0;transform:translate(-50%,-50%) scale(.77)} 25%{opacity:.98;transform:translate(-50%,-50%) scale(1)} 64%{opacity:.85} 100%{opacity:0;transform:translate(-50%,-50%) scale(1.13)} }
@keyframes gm-semantic-float { 0%{opacity:0;transform:translate(-50%,-34%) scale(.94)} 25%{opacity:.98} 62%{opacity:.9} 100%{opacity:0;transform:translate(-50%,-70%) scale(1.04)} }
@keyframes gm-semantic-veil { 0%{opacity:0;transform:translate(-48%,-50%) scale(.87)} 25%{opacity:.98;transform:translate(-50%,-50%) scale(1)} 65%{opacity:.88} 100%{opacity:0;transform:translate(-55%,-50%) scale(.96)} }
@media (prefers-reduced-motion:reduce) {
 .gm-semantic-mark,.gm-semantic-mark[data-motion]{animation-name:gm-semantic-still;transform:translate(-50%,-50%)}
 @keyframes gm-semantic-still{from{opacity:.94} 72%{opacity:.94} to{opacity:0}}
}
`}</style>
  {marks.map(({kind:mark,anchor},i)=>{
   const x=anchor==='target'?target:source
   const sameSideEarlier=marks.slice(0,i).filter(m=>(m.anchor==='target')===(anchor==='target')).length
   const side=x<50?-1:1
   const {color,light,paths}=marksArt[mark]
   const motion=['restore','cleanse','burn','poison','bloom','drain','spirit'].includes(mark)?'float':mark==='mirage'?'veil':'hold'
   return <svg key={mark+anchor} data-battle-mark={mark} data-battle-anchor={anchor} data-motion={motion} className="gm-semantic-mark" viewBox="0 0 100 100" style={{position:'absolute',left:(x+side*sameSideEarlier*8)+'%',top:(48+sameSideEarlier*15)+'%',width:'min(24cqw,42cqh,106px)',willChange:'opacity,transform'}}>
    {paths.map(d=><path key={'rim'+d} d={d} fill="none" stroke="#14203c" strokeOpacity=".74" strokeWidth="11" strokeLinecap="round" strokeLinejoin="round"/>)}
    {paths.map((d,n)=><path key={d} d={d} fill="none" stroke={n?light:color} strokeWidth={n?5:7} strokeLinecap="round" strokeLinejoin="round"/>)}
   </svg>
  })}
 </div>
}
