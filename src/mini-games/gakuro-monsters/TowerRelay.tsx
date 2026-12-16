import React,{useLayoutEffect,useRef,useState} from 'react'
import * as bio from './biology'
import {available,circuit,enterLeg,openRelay,playRelay,rival,score,type Relay} from './towerRelayRules'
import {monsterStrike,useMonstersCreatureAudio} from './monstersCreatureAudio'
import './strategy.css'

type Props={s:bio.Save;t:(ja:string,en:string)=>string;creatureAudio?:ReturnType<typeof useMonstersCreatureAudio>}

export default function TowerRelay({s,t,creatureAudio}:Props){
 const dialog=useRef<HTMLDialogElement>(null)
 const opener=useRef<HTMLButtonElement>(null)
 const [r,set]=useState<Relay>()
 const leg=r?.scores.length??0,stage=r?.stage,done=leg===circuit.length
 const active=!!stage,playing=!!r
 const allowed=bio.towerOpen(s)
 useLayoutEffect(()=>{
  const node=dialog.current
  if(!node||!playing||!allowed)return
  if(!node.open)node.showModal()
  node.scrollTop=0
  node.querySelector<HTMLElement>('[data-runner],[data-relay-card]:not(:disabled),[data-relay-pass],[data-relay-retry]')?.focus({preventScroll:true})
 },[leg,active,playing,allowed])
 if(!allowed)return null
 const title=t('研究塔・リレー棟','Research tower relay')
 const name=(i:number)=>s.roster[i].nickname||bio.name(s.roster[i].id)
 const action=(at:number|'pass')=>{
  if(!r?.stage)return
  const action=monsterStrike(r.stage.local,r.stage.b,at==='pass'?'enemy':'ally',at==='pass'?0:at)
  const next=playRelay(r,at)
  if(next){creatureAudio?.strike(action);set(next)}
 }
 const b=stage?.b,me=b&&bio.ally(b)
 return <>
  <button ref={opener} type="button" data-relay-open="" aria-haspopup="dialog" onClick={()=>set(openRelay(s))}>{title}</button>
  <dialog className="gm-desk" ref={dialog} aria-label={title} data-relay=""
   onClose={()=>{creatureAudio?.stop();set(undefined);opener.current?.focus({preventScroll:true})}}
   onKeyDown={e=>{if(e.repeat&&(e.key==='Enter'||e.key===' '))e.preventDefault()}}>
   {r&&<>
    <header><strong>{title}</strong>
     <button type="button" data-relay-close="" onClick={()=>dialog.current?.close()}>{t('閉じる','Close')}</button>
    </header>
    <div className="gm-desk-sheet">
     <div className="gm-desk-id" aria-live="polite">
      <strong>{done?t('リレー完走！','Relay complete!'):t('第','Leg ')+(leg+1)+' / 3 · '+bio.name(rival(leg))}</strong>
      <span>{t('合計','Total')} {score(r)} pt</span>
     </div>
     {stage&&b&&me?<>
      <div className="gm-desk-foe">
       <b>{bio.name(b.id)} · HP {b.foe.hp}/{b.foe.max} · {t('守','Guard')} {b.foe.guard}</b>
       <span>{bio.intent(b).name} · {t('被害予告','Forecast')} {bio.enemyPreview(stage.local,b).loss}</span>
      </div>
      <div aria-live="polite">{name(stage.runner)} · HP {me.hp}/{me.max} · {t('守','Guard')} {me.guard} · ⚡{b.energy}</div>
      <div className="gm-desk-hand">{me.hand.map((slot,i)=>{
       const card=me.cards[slot],cost=bio.cost(card,b),p=bio.preview(stage.local,b,i)
       return <button key={i} type="button" data-relay-card={i} disabled={cost>b.energy} onClick={()=>action(i)}>
        <span>{card.name} ⚡{cost}</span>
        <small>{t('攻','Hit')} {p.loss} · {t('守','Guard')} {p.block}</small>
       </button>
      })}</div>
      <button type="button" data-relay-pass="" onClick={()=>action('pass')}>{t('ターン終了','End turn')} {b.turn}/2</button>
     </>:<>
      {!done&&<>
       <div className="gm-desk-foe">{t('第一棟とは別の練習。２ターンずつ３連戦。負けても次へ！ 全員が走れば再出場できるよ。','Separate practice: three two-turn bouts. Keep going even after a loss. Reuse runners once all have played.')}</div>
       <strong>{t('走者を選ぶ','Pick a runner')} · {t('相手の属性','Opponent type')} {bio.species[rival(leg)][1]}</strong>
       <div className="gm-desk-hand">
        {available(s,r).map(i=><button type="button" key={i} data-runner={i} onClick={()=>{const next=enterLeg(s,r,i);if(next?.stage){creatureAudio?.cry(next.stage.b.id);set(next)}}}>
         <span>{name(i)}</span><small>{bio.species[s.roster[i].id][1]} · HP {bio.life(s.roster[i])}</small>
        </button>)}
       </div>
      </>}
      {r.scores.map((x,i)=><div key={i} className="gm-desk-foe">
       <span>{i+1} · {name(x.runner)} vs {bio.name(rival(i))}</span>
       <b>{t('削ったHP','HP removed')} {x.damage} + {t('生存','Health')} {x.bonus}</b>
      </div>)}
      {done&&<button type="button" data-relay-retry="" onClick={()=>set(openRelay(s))}>{t('もう一度走る','Run again')}</button>}
     </>}
     <small>{t('相手のHP減少＋自分の残りHPの割合で最大20点加算。保存・報酬なし。','HP removed plus up to 20 points for remaining health. No saves or rewards.')}</small>
    </div>
   </>}
  </dialog>
 </>
}
