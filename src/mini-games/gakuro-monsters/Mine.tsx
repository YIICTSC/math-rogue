import React,{useEffect,useState} from 'react'
import {assetUrl} from '../../utils/assetPaths'
import * as bio from './biology'
import type {Save,Step} from './biology'
import MonsterHero from './MonsterHero'

type Tr=(ja:string,en:string)=>string
const directions:[Step,string,string,string][]=[['U','↑','上','Up'],['L','←','左','Left'],['D','↓','下','Down'],['R','→','右','Right']]
const keys:Record<string,Step>={ArrowRight:'R',KeyD:'R',ArrowLeft:'L',KeyA:'L',ArrowUp:'U',KeyW:'U',ArrowDown:'D',KeyS:'D'}

export default function Mine({s,t,submit}:{s:Save;t:Tr;submit?:(steps:Step[])=>void}){
 const [playing,enter]=useState(false),[steps,setSteps]=useState<Step[]>([]),[blocked,say]=useState(false)
 const board=steps.reduce(bio.caveStep,bio.freshCave())
 const count=bio.filled(board)
 const active=playing&&!s.cave&&!!submit&&bio.mineNotes(s)
 function move(step:Step){
  if(!active||steps.length>=512)return
  const next=bio.caveStep(board,step)
  say(next===board)
  if(next===board)return
  const path=[...steps,step]
  if(next.player===bio.caveGoal){submit?.(path);return}
  setSteps(path)
 }
 useEffect(()=>{
  if(!active)return
  function onKey(event:KeyboardEvent){
   if(event.ctrlKey||event.altKey||event.metaKey||!keys[event.code])return
   event.preventDefault()
   if(!event.repeat)move(keys[event.code])
  }
  window.addEventListener('keydown',onKey)
  return ()=>window.removeEventListener('keydown',onKey)
 })
 if(!active)return <section className="gm-survey gm-mine">
  <img src={assetUrl('sprites/gakuro-monsters/mine-route.webp')} alt={t('左にこはく色の穴、右につめあとの穴、奥に扉。','Amber pit on the left, claw marks on the right, door at the back.')}/>
  <div><h2>{t('しま模様と三本のあと','Stripes & three scratches')}</h2>
  <p>{s.cave?t('開通！ 岩峰工科学園生物部へ。','The path is open! Meet the Iwamine club.'):
   bio.mineNotes(s)?t('それぞれの穴に岩を１こずつ押しこみ、奥の扉まで歩こう。岩は引けないよ。','Push one rock into each pit and walk through the door. You cannot pull rocks.'):
   t('鉱山で２種を観察して、岩を入れる穴を探そう。','Observe both species in the mine to find the pits.')}</p>
  <p>{s.observed.includes('geode')?t('◆ こはく色の穴','◆ Amber pit'):t('○ イシツブを観察','○ Observe Geode')} · {s.observed.includes('mole')?t('Ⅲ つめあとの穴','Ⅲ Scratched pit'):t('○ ホリヒゲを観察','○ Observe Mole')}</p>
  {!s.cave&&submit&&<button className="gm-cta" disabled={!bio.mineNotes(s)} onClick={()=>enter(true)}>{t('洞窟を探索','Explore cave')}</button>}</div>
 </section>
 return <section className="gm-tunnel">
 <div className="gm-cave-grid" role="img" aria-label={t('洞窟・現在地 ','Cave · Current position ')+[board.player%7+1,Math.floor(board.player/7)+1].join(', ')}>
  {Array.from(bio.caveTiles,(tile,i)=>{
   const pit=bio.pits.includes(i),rock=board.rocks.includes(i)
   const kind=tile==='#'?'wall':i===bio.caveGoal?count===2?'open':'door':pit?rock?'filled':'pit':rock?'stone':'path'
   return <div key={i} className={'gm-floor gm-floor-'+kind}>
    {i===board.player?<MonsterHero dx={0} dy={-1} moving={false}/>:pit?rock?'✓':tile==='a'?'◆':'Ⅲ':i===bio.caveGoal?count===2?'↑':'▥':rock?<i/>:null}
   </div>
  })}
 </div>
 <div className="gm-cave-panel">
  <p><strong>{t('岩の橋','Stone bridge')} · {count}/2</strong> {t('手数','Moves')} {steps.length}</p>
  <p role="status">{steps.length>=512?t('手数の上限。１手戻すか、やり直そう。','Move limit. Undo or reset.'):blocked?t('そこには進めない。１手戻せるよ。','Blocked. You can undo a move.'):count===2?t('開いた！ 上の扉を通ろう。','Open! Walk through the top door.'):t('◆ と Ⅲ に岩を押しこもう。','Push rocks into ◆ and Ⅲ.')}</p>
  <div className="gm-cave-pad">{directions.map(([direction,arrow,ja,en])=><button className="gm-cta" key={direction} data-step={direction} aria-label={t(ja,en)} onClick={()=>move(direction)}>{arrow}</button>)}</div>
  <div className="gm-actions">
   <button disabled={!steps.length} onClick={()=>{setSteps(steps.slice(0,-1));say(false)}}>{t('１手戻す','Undo')}</button>
   <button disabled={!steps.length} onClick={()=>{setSteps([]);say(false)}}>{t('やり直す','Reset')}</button>
  </div>
 </div>
 </section>
}
