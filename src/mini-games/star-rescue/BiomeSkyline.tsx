import type {Route} from './flight'
import {memo,useId} from 'react'

// Hand-authored silhouettes are kept behind the real hazards. Each layer
// uses a different parallax rate, and no decorative prop is a hit target.
const profiles:Record<Route,{far:string;mid:string;near:string;glow:string;rim:string;shape:number[];detail:'sea'|'storm'|'river'|'ice'|'mist'|'solar'|'forest'|'ruin'|'rings'|'lava'}>={
 calm:{far:'#6da8b7',mid:'#335f79',near:'#234c65',glow:'#a8eff4',rim:'#e2fff3',shape:[4,2,13,20,9,3,1,2,8,18,12,4],detail:'sea'},
 storm:{far:'#77658e',mid:'#3c355d',near:'#242440',glow:'#c698fc',rim:'#ffe5a1',shape:[20,13,25,7,19,3,5,13,29,12,26,15],detail:'storm'},
 vein:{far:'#478d95',mid:'#23576b',near:'#163f55',glow:'#44f9e3',rim:'#acfff7',shape:[7,14,9,4,20,3,2,19,4,12,8,17],detail:'river'},
 ice:{far:'#8fb8db',mid:'#3b6396',near:'#244a7a',glow:'#b6f7ff',rim:'#edffff',shape:[22,31,11,25,8,2,1,15,33,12,28,18],detail:'ice'},
 mist:{far:'#ad8bb8',mid:'#605477',near:'#39314e',glow:'#eeade8',rim:'#c4fcff',shape:[9,16,19,8,6,2,1,5,12,19,15,10],detail:'mist'},
 flare:{far:'#d28c60',mid:'#854943',near:'#503341',glow:'#ffad49',rim:'#ffe4a4',shape:[17,18,8,15,4,1,3,11,23,9,17,18],detail:'solar'},
 garden:{far:'#73a477',mid:'#3d775e',near:'#1d4f49',glow:'#a8f18b',rim:'#dbffba',shape:[15,23,16,12,23,3,5,16,26,13,21,18],detail:'forest'},
 ruins:{far:'#a9a4a2',mid:'#6a7c77',near:'#3f565e',glow:'#ffe7b6',rim:'#fff8d8',shape:[11,19,22,10,6,1,1,8,19,25,15,9],detail:'ruin'},
 rings:{far:'#889cc5',mid:'#4b608b',near:'#343f69',glow:'#b3c9ff',rim:'#f2dba4',shape:[6,14,5,20,9,2,3,11,6,17,9,15],detail:'rings'},
 forge:{far:'#a67570',mid:'#633e47',near:'#342837',glow:'#ff7732',rim:'#ffdc8d',shape:[19,12,26,17,5,2,1,13,28,9,22,18],detail:'lava'},
}
function Skyline({route,t,x,lite}:{route:Route;t:number;x:number;lite:boolean}){
 const p=profiles[route],uid='skyline-'+useId().replace(/[^a-z0-9_-]/gi,'')
 const phase=Math.min(1,t/20), drift=(x-.5)
 const ridge=(height:number,base:number,offset:number)=>'M-12 100L'+p.shape.map((n,i)=>[(-12+i*124/(p.shape.length-1)+offset).toFixed(1),(base-n*height).toFixed(1)].join(' ')).join('L')+'L112 100Z'
 const detail=(i:number)=>{
  const side=i%2===0?-1:1,d=(i+.5)/(lite?5:9),u=50+side*(20+d*34)-drift*4, v=67+d*26, s=.35+d*.8
  const transform='translate('+u.toFixed(1)+' '+v.toFixed(1)+') scale('+s.toFixed(2)+')'
  switch(p.detail){
   case 'storm':return <g key={i} transform={transform}><path d="M-7 2L-3 -17 -1 -17 0 -30 1 -17 4 -17 7 2Z" fill={p.near}/><path d="M0 -30V-14M-3 -11H3" stroke={p.rim} strokeWidth=".5"/></g>
   case 'river':return <g key={i} transform={transform}><path d="M-12 0L-2 -5 9 -4 12 0 -1 3Z" fill={p.mid}/><path d="M-7 -2L3 -3 8 -1" fill="none" stroke={p.rim} strokeWidth=".6"/></g>
   case 'ice':return <g key={i} transform={transform}><path d="M-7 3L-8 -11 -2 -25 6 -12 8 3Z" fill={p.mid}/><path d="M-2 -25L-1 3 8 3 6 -12Z" fill={p.glow} opacity=".55"/><path d="M-8 -11L-2 -25 6 -12" fill="none" stroke={p.rim} strokeWidth=".5"/></g>
   case 'mist':return <g key={i} transform={transform}><ellipse rx="9" ry="2.2" fill={p.glow} opacity=".19"/><path d="M-1 0V-14H1V0" fill={p.mid}/><circle cy="-14" r="1.2" fill={p.rim}/></g>
   case 'solar':return <g key={i} transform={transform}><path d="M-10 -3L-5 -8 8 -7 11 -3 2 7 -4 3Z" fill={p.mid}/><path d="M-10 -3L-5 -8 8 -7 11 -3 1 -1Z" fill={p.glow}/><path d="M-2 7L2 12" stroke={p.rim} strokeWidth=".45"/></g>
   case 'forest':return <g key={i} transform={transform}><path d="M-1 4L1 -14 3 4Z" fill={p.near}/><path d="M1 -25L-9 -10 -5 -10 -12 -5 12 -5 6 -10 10 -10Z" fill={p.mid}/><path d="M1 -25L-9 -10H-5L-12 -5" fill="none" stroke={p.rim} strokeWidth=".4"/></g>
   case 'rings':return <g key={i} transform={transform}><path d="M-9 2L-6 -6 6 -7 10 -2 5 4Z" fill={p.mid}/><path d="M-8 -2L6 -7 10 -2 -2 0Z" fill={p.glow} opacity=".5"/></g>
   case 'lava':return <g key={i} transform={transform}><path d="M-8 2V-9H-4V-20H0V-12H4V-16H7V2Z" fill={p.near}/><path d="M-7 -3H6M-4 -17H0M4 -13H7" stroke={p.glow} strokeWidth=".7"/></g>
   case 'sea':return <g key={i} transform={transform}><path d="M-10 1Q0 -3 10 1M-6 3Q0 1 6 3" fill="none" stroke={p.rim} opacity=".5" strokeWidth=".5"/></g>
   case 'ruin':return <g key={i} transform={transform}><path d="M-8 2V-4H-4V-15H-1V-4H4V-13H7V2Z" fill={p.mid}/><path d="M-4 -15H-1M4 -13H7" stroke={p.rim} strokeWidth=".6"/></g>
  }
 }
 return <g data-skyline={route} aria-hidden="true" opacity=".68">
  <defs><linearGradient id={uid} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={p.glow} stopOpacity="0"/><stop offset=".48" stopColor={p.glow} stopOpacity=".15"/><stop offset="1" stopColor={p.near} stopOpacity=".55"/></linearGradient></defs>
  <path d={ridge(.36,53,-drift*2)} fill={p.far} opacity=".25"/>
  <path d={ridge(.58,66,-drift*4)} fill={p.mid} opacity=".28"/>
  <path d={ridge(.77,83,-drift*7)} fill={p.near} opacity=".32"/>
  <rect y="46" width="100" height="54" fill={'url(#'+uid+')'}/>
  {p.detail==='river'||p.detail==='lava'||p.detail==='solar'?<g fill="none" opacity=".36">
   <path d="M50 55C56 65 35 75 29 100" stroke={p.glow} strokeWidth={2+phase*2}/>
   <path d="M50 55C56 65 35 75 29 100" stroke={p.rim} strokeWidth=".38"/>
  </g>:null}
  {p.detail==='rings'?<g transform="rotate(-20 50 58)" opacity=".33" fill="none">{[0,1,2].map(i=><ellipse key={i} cx="50" cy="65" rx={65+i*6} ry={19+i*3} stroke={p.rim} strokeWidth=".42"/>)}</g>:null}
  {Array.from({length:lite?5:9},(_,i)=>detail(i))}
 </g>
}
export default memo(Skyline)
