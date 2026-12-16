import React from 'react'
import type {LegendVisualId} from './legendCreature'

const captions={
 'legend-dawnkite':['火口の尾根','Crater rim'],
 'legend-tidewhale':['水路の深み','Deep channel'],
 'legend-rootcolossus':['森の奥の根道','Root trail in the deep woods'],
 'legend-aurorastag':['白銀の稜線','Snowy ridge'],
 'legend-stardragon':['観測所の見える原っぱ','Field below the observatory'],
} as const
export const legendSiteName=(id:LegendVisualId,english:boolean)=>captions[id][english?1:0]

export function LegendLandscape({id,marks=true}:{id:LegendVisualId;marks?:boolean}){
 const windy=id==='legend-dawnkite',water=id==='legend-tidewhale',woods=id==='legend-rootcolossus',snow=id==='legend-aurorastag'
 const bg=windy?'#cf896a':water?'#88c7c9':woods?'#acd1ad':snow?'#a8c4db':'#3d4568'
 const distant=windy?'#604b62':water?'#579699':woods?'#508073':snow?'#718faa':'#626982'
 const shelf=windy?'#50353d':water?'#3b625f':woods?'#385848':snow?'#b8c9d6':'#343e4e'
 return <svg aria-hidden="true" data-legend-landscape={id} viewBox="0 0 620 260" preserveAspectRatio="xMidYMid slice"
  style={{position:'absolute',inset:0,width:'100%',height:'100%',pointerEvents:'none'}}>
  <rect width="620" height="260" fill={bg}/>
  <circle cx={windy?114:water?446:snow?402:459} cy="52" r={windy?39:28} fill={windy?'#f9d785':woods?'#ebebb4':'#e4edf2'} opacity=".82"/>
  <path fill={distant} d={windy?'M0 157L74 109 120 125 173 52 223 49 266 118 343 90 411 138 470 94 620 125V260H0Z':
   water?'M0 111Q104 52 154 82T262 91Q335 51 403 98Q491 41 620 112V260H0Z':
    woods?'M0 118Q36 32 90 59Q125 38 162 84Q212 44 258 82Q310 38 365 77Q451 41 490 85Q559 46 620 99V260H0Z':
     snow?'M0 152L83 99 134 102 211 30 249 70 302 46 396 133 458 77 530 118 620 70V260H0Z':
      'M0 150L71 124 135 132 207 107 273 153 356 115 412 103 580 128 620 110V260H0Z'}/>
  <path fill={shelf} d="M0 153L110 133 175 151 273 138 349 163 442 127 518 147 620 130V260H0Z"/>
  {windy&&<>
   <path fill="#986049" d="M0 204L119 149 156 166 231 146 291 183 415 145 500 179 620 147V260H0Z"/>
   <path d="M43 240l73-41 27 8 47-16m207 44 50-41 58 2" fill="none" stroke="#e1845e" strokeWidth="4"/>
   {marks&&<g fill="none" stroke="#ffe5af" strokeWidth="3.3" strokeLinecap="round">
    <path d="M290 182c-8-20-27-23-22-46s40-26 47-58m18 96c-12-17-18-31-6-47 9-11 35-23 40-53m2 104c-12-17-9-27 8-43s27-19 36-38"/>
    {[286,334,361,400,416].map((x,i)=><circle key={x} cx={x} cy={119-i*10} r="2.8" fill="#ffbc7e" stroke="none"/>)}
   </g>}
  </>}
  {water&&<>
   <path fill="#305873" d="M280 130c28 22 121 27 148 44 33 22 94 42 192 46v40H92c22-34 69-52 140-82 41-17 36-26 48-48Z"/>
   <path fill="none" stroke="#76aeb0" strokeWidth="8" d="M309 145c48 20 93 16 119 34 40 25 102 48 192 44M282 169c-51 41-103 34-150 77"/>
   {marks&&<g fill="none" stroke="#b6f3eb" strokeWidth="2.8">{[0,1,2,3].map(i=><ellipse key={i} cx="340" cy="197" rx={20+i*13} ry={5+i*3.5}/>)}</g>}
   {[92,135,174,461,502,553].map((x,i)=><path key={x} d={'M'+x+' 226q-18-38-9-51q9 14 14 36q11-32 21-39l-14 55Z'} transform={'translate(0 '+(i%3*8-14)+')'} fill="#87ac78"/>)}
  </>}
  {woods&&<>
   <path fill="#71614b" d="M0 210L108 189 230 188 281 134 333 145 342 171 483 214 620 230V260H0Z"/>
   {[28,68,112,161,448,499,534,580].map((x,i)=><g key={x} transform={'translate('+x+' '+(125+i%3*12)+')'}><path fill="#605041" d="M-8 58l4-83 11-8 11 91Z"/><path fill="#496f52" d="M-39 1l34-50 43 49-23 13h-36Z"/></g>)}
   {marks&&<g fill="none" strokeLinecap="round">{[0,1,2,3].map(i=><path key={i} stroke={i%2?'#8c6547':'#a28057'} strokeWidth={5+i} d={'M'+(259+i*29)+' 161q-17 30 '+(i*12-4)+' 50t'+(i*6+4)+' 51'}/>)}</g>}
  </>}
  {snow&&<>
   <path fill="#e4edf3" d="M0 164l86-19 69 22 79-29 89 23 74-13 64-17 159 37v92H0Z"/>
   <path fill="#c5d9e7" d="M0 211l121-35 127 22 130-35 80 15 162 50v32H0Z"/>
   <path fill="none" stroke="#fff" opacity=".64" strokeWidth="3" d="M0 198q95-23 145-17m254 11q107-28 194 26"/>
   {marks&&<g fill="#496787">{[0,1,2,3,4,5].map(i=><g key={i} transform={'translate('+(260+i*21+(i%2?19:0))+' '+(235-i*11)+') rotate(22) scale('+(1-i*.09)+')'}><ellipse cx="-4" rx="3.4" ry="6.1"/><ellipse cx="4" rx="3.4" ry="6.1"/></g>)}</g>}
  </>}
  {!snow&&!water&&!woods&&!windy&&<>
   <path fill="#455b54" d="M0 199l130-35 119 21 118-20 140 21 113-17v91H0Z"/>
   <path fill="#665e56" d="M216 260l30-43 128-59 42-3-138 64-27 41Z"/>
   <path fill="#b9a7a7" d="M354 148v-35h69l10 31-15 12h-67Z"/>
   <path fill="#797b9d" d="M350 114q4-35 33-35 35 3 46 36Z"/>
   <path fill="#cfc1b4" d="M389 77l38-19 3 7-42 19Z"/><path stroke="#d2b2a1" fill="none" strokeWidth="2" d="M409 70l8-17"/>
   <path fill="#68667c" d="M161 88q18-27 50-16 33-27 64 0 51-20 75 13 26-8 52 12-44 24-97 12-115 24-147-11Z"/>
   {marks&&<g stroke="#ffdf91" fill="#fff2aa" strokeWidth="2.8"><path fill="none" d="M191 96l44-19 53 25 72-16"/><circle cx="191" cy="96" r="4.5"/><circle cx="288" cy="102" r="4.5"/><circle cx="360" cy="86" r="4.5"/></g>}
  </>}
 </svg>
}
