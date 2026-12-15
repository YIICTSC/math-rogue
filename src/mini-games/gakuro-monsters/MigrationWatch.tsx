import React,{useState} from 'react'
import {beginTrip,follow,legs,observe,stations} from './migrationRoute'
import './migrationWatch.css'

type Tr=(ja:string,en:string)=>string
const patterns=[['up','down','left'],['right','left','tree'],['tree','up','right']] as const

function Vista({kind,flock}:{kind:string;flock:boolean}){
 const turn=kind==='down'?180:kind==='left'?-90:kind==='right'?90:0
 return <svg aria-hidden="true" viewBox="0 0 108 94">
  <rect width="108" height="94" fill={kind==='tree'?'#9fc2bd':'#ecba88'}/>
  <circle cx="82" cy="23" r="13" fill="#fff2bb"/>
  <path fill="#94728a" d="M0 49L22 19L42 46L73 30L108 61V94H0Z"/>
  <path fill="#544c71" d="M0 55L18 47L34 60L58 54L91 40L108 59V94H0Z"/>
  <path fill="#2b324d" d="M0 69L23 59L42 74L79 62L108 72V94H0Z"/>
  {kind==='up'&&<path d="M8 94L43 68H65L100 94" fill="#ae4940" stroke="#ffbd52" strokeWidth="5"/>}
  {kind==='down'&&<path d="M0 76L45 58L74 64L108 50V94H0Z" fill="#def5ff"/>}
  {kind==='tree'?<g><path d="M0 91L38 63L90 65M38 63L19 45" fill="none" stroke="#432d35" strokeWidth="6"/>{[8,28,99].map(x=><circle key={x} cx={x} cy="46" r="16" fill="#156352"/>)}</g>:
    <g transform={'rotate('+turn+' 54 43)'}><g className="gm-wind-streak">
    {[37,54,71].map(x=><path key={x} transform={'translate('+x+' 0)'} d="M0 58V26M-6 33L0 26L6 33" fill="none" stroke="#152e46" strokeWidth="4" strokeLinecap="round"/>)}</g></g>}
  {flock&&<g fill="#ff6537" stroke="#4b2121" strokeWidth="1.6">{[[28,17],[54,12],[78,19]].map(([x,y])=><path key={x} transform={'translate('+x+' '+y+')'} d="M-11 -5L0 0L11 -5L2 5L0 9L-2 5Z"/>)}</g>}
 </svg>
}

export default function MigrationWatch({t}:{t:Tr}){
 const [trip,setTrip]=useState(()=>beginTrip())
 const {leg,pick}=trip, step=legs[leg], found=pick===0
 const clue=pick===null?null:step.clues[pick]
 return <details className="gm-migration">
  <summary>{t('火山の渡り調査 · 望遠鏡をのぞく','Migration watch · Look through the telescope')}</summary>
  <section>
   <strong>{t('ホムラドリの群れ','Homuradori flock')} · {leg+1} / {legs.length}</strong>
   <p>{t(step.task[0],step.task[1])}</p>
   <div className="gm-migration-lenses">{stations(trip).map(i=>
    <button type="button" key={i} aria-pressed={pick===i} aria-disabled={found} onClick={()=>setTrip(prev=>observe(prev,i))}>
     <Vista kind={patterns[leg][i]} flock={found&&i===0}/>
     {t(step.clues[i][0],step.clues[i][1])}
    </button>)}</div>
   <p role="status">{found?t(step.note[0],step.note[1]):clue?t(clue[2],clue[3]):t('観察する場所を選ぼう。何度でも試せるよ。','Pick a spot. Try as often as you like.')}</p>
   {found&&<button type="button" className="gm-cta" onClick={()=>setTrip(follow)}>{leg===legs.length-1?t('もう一度観察する','Observe again'):t('群れを追う','Follow the flock')}</button>}
  </section>
 </details>
}
