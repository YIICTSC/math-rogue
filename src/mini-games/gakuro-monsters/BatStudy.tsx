import React,{useState} from 'react'
import * as bio from './biology'
import {batEchoTicks} from './batSpecies'
import Stage from './MonstersStage3D'
import './batStudy.css'

type Props={
 s:bio.Save;t:(ja:string,en:string)=>string;low:boolean;english:boolean
 save:(edit:(d:bio.Save)=>boolean)=>boolean;fight:()=>void
}

// One cell per tick. The plotted trail and labels stay after the pulse ends.
function Pulse({ticks}:{ticks:number}){
 return <svg viewBox="0 0 180 50" aria-hidden="true">
  <path d="M0 48V21L14 26L22 5L43 23L61 4L76 22L100 4L124 28L143 9L164 21L180 7V48Z" fill="#304373"/>
  <path d="M8 13L22 21V34L8 43Z" fill="#ffe48c"/>
  <path d={'M'+(ticks*15+29)+' 6l10 11 -4 10 6 12 -10 7h25V6Z'} fill="#a99fd9"/>
  {Array.from({length:ticks/2},(_,i)=><g key={i}>
   <path d={'M'+(27+i*30)+' 17h17v-4l9 7 -9 7v-4H'+(27+i*30)+'Z'} fill="#80f6d8"/>
   <path d={'M'+(52+i*30)+' 33h-17v-4l-9 7 9 7v-4h17Z'} fill="#ffcf89"/>
  </g>)}
  <g style={{transform:'translateX(26px) scaleX('+(ticks/8)+')'}}><circle cx="0" cy="0" r="5" className="gm-bat-pulse" style={{animationDuration:ticks*200+'ms'}} fill="white"/></g>
 </svg>
}

export default function BatStudy({s,t,low,english,save,fight}:Props){
 const [open,setOpen]=useState(false)
 const [probes,setProbes]=useState<number[]>([])
 const [selected,select]=useState<number>()
 const [message,say]=useState('')
 const [serial,advance]=useState([0,0,0])
 const found=s.seen.includes('earbat')
 function ping(i:number){
  setProbes(old=>old.includes(i)?old:[...old,i])
  advance(old=>old.map((n,k)=>k===i?n+1:n))
  say('')
 }
 function choose(i:number){
  if(batEchoTicks[i]!==Math.min(...batEchoTicks)){
   say(t('近い壁なら、もっと早く音が返るよ。','A closer wall sends the echo back sooner.'))
   return
  }
  select(i);say('')
 }
 function measure(n:number){
  if(selected===undefined)return
  if(n*2!==batEchoTicks[selected]){
   say(t('行きと帰りは同じ長さ。４つの矢印を半分ずつに分けよう。','Out and back are equal. Divide the four arrows in half.'));return
  }
  if(!save(d=>bio.noteBat(d,probes,selected,n)))
   say(t('保存できません。空き容量を確認して再挑戦しよう。','Could not save. Check storage and try again.'))
  else say('')
 }
 return <details className="gm-bat" onToggle={e=>setOpen(e.currentTarget.open)}>
  <summary>{t('ひびきの洞窟','Cavern of echoes')}{found?' ✓':''}</summary>
  {open&&<section>
   <p>{t('３方向に音を送ろう。矢印１つは１拍で進む１マス。','Send a pulse in three directions. One arrow = one space per beat.')}</p>
   <div className="gm-bat-grid">{batEchoTicks.map((ticks,i)=>{
    const known=found||probes.includes(i)
    return <button type="button" key={i} data-bat-ping={i} onClick={()=>ping(i)}>
     <b>{'ABC'[i]}</b>
     {known?<><Pulse key={serial[i]} ticks={ticks}/>{ticks}{t('拍',' beats')}</>:t('音を送る','Ping')}
    </button>
   })}</div>
   {found?<div>
    <p>{t('Bは行き２＋帰り２＝４拍。壁までは２マス。実際に、音の反射を使って周囲を調べるコウモリがいるよ。','At B: 2 out + 2 back = 4 beats. The wall is 2 spaces away. Some real bats use echoes to sense their surroundings.')}</p>
    <div className="gm-bat-model"><Stage monsterId="earbat" name={bio.name('earbat')} mine mode="partner" lowPower={low} english={english}/></div>
    <strong>{t('ゲームの生き物 · イシミミ','Game creature · Ishimimi')}</strong>
    <p>{t('「ひと鳴き」で弱体にしてから「折り返す光」で追撃。Lv3・絆２で進化できるよ。','Use a call to weaken, then follow with reflected light. Evolve at Lv 3 and bond 2.')}</p>
    <button type="button" data-bat-fight="" className="gm-cta" onClick={fight}>{t('戦う・捕獲網OK','Battle · net OK')}</button>
   </div>:probes.length===3?<div>
    {selected===undefined?<><p>{t('音が一番早く返ってきた、近い壁は？','Which wall is closest? Look for the earliest echo.')}</p>
     <div className="gm-bat-grid">{['A','B','C'].map((letter,i)=><button type="button" key={letter} data-bat-wall={i} onClick={()=>choose(i)}>{letter}</button>)}</div></>:
     <><p>{t('Bは往復で４拍。片道は何マス？','At B, the round trip takes 4 beats. How many spaces one way?')}</p>
      <div className="gm-bat-grid">{[1,2,4].map(n=><button type="button" key={n} data-bat-distance={n} onClick={()=>measure(n)}>{n}{t('マス','')}</button>)}</div></>}
    <p role="status">{message}</p>
   </div>:<p role="status">{probes.length} / 3</p>}
  </section>}
 </details>
}
