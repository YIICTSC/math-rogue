import React,{useLayoutEffect,useRef,useState} from 'react'
import * as bio from './biology'
import type {Board} from './strategyBoard'
import {advance,finished,rounds,type Step} from './chainPractice'

type Props={start:Board;t:(ja:string,en:string)=>string;back:()=>void}
const change=(loss:number)=>loss>0?'−'+loss:loss<0?'+'+(-loss):'±0'

export default function ChainPractice({start,t,back}:Props){
 const [history,setHistory]=useState<Step[]>([])
 const heading=useRef<HTMLDivElement>(null)
 const last=history[history.length-1],board=last?.board??start
 const {b,local}=board,me=bio.ally(b),done=finished(board)
 const reply=done?undefined:bio.enemyPreview(local,b)
 const win=me.hp>0&&me.hp>b.foe.hp
 const verdict=win?t('作戦成功！','Success!'):me.hp===b.foe.hp?t('引き分け','Draw'):t('紙人形の勝ち','Paper foe wins')
 useLayoutEffect(()=>{heading.current?.focus({preventScroll:true})},[])
 function step(at:number|'pass'){
  setHistory(h=>{
   const next=advance(h[h.length-1]?.board??start,at)
   return next?[...h,next]:h
  })
 }
 return <div className="gm-desk-sheet" data-chain="">
  <div className="gm-desk-id" ref={heading} tabIndex={-1} aria-live="polite">
   <strong>{done?verdict:t('連携演習','Combo trial')+' '+b.turn+'/'+rounds}</strong>
   <span>{local.roster[start.index].nickname||bio.name(b.id)} HP {me.hp} · {t('守','Guard')} {me.guard}</span>
  </div>
  <div className="gm-desk-foe">
   <b>{t('紙人形','Paper foe')} HP {b.foe.hp}</b>
   {reply&&<span>{bio.intent(b).name} · {t('予告','Next')} HP {change(reply.loss)}</span>}
  </div>
  <small>{t('３ターンで残りHPが多い方の勝ち。札は続けて使えるよ。保存・報酬なし。','More HP after three turns wins. Chain cards before passing. No saves or rewards.')}</small>
  {!done&&<div className="gm-desk-pick">
   <strong>{t('エネルギー','Energy')} {b.energy}</strong>
   <div className="gm-desk-hand">{me.hand.map((slot,i)=>{
    const card=me.cards[slot],cost=bio.cost(card,b),p=bio.preview(local,b,i)
    return <button type="button" key={i} disabled={cost>b.energy} data-chain-card={i} onClick={()=>step(i)}>
     <span>{card.name}</span><small>{t('消費','Cost')} {cost} · {t('攻','Hit')} {p.loss} · {t('守','Guard')} {p.block}</small>
    </button>
   })}</div>
  </div>}
  <div className="gm-desk-tools">
   <button type="button" disabled={!last} onClick={()=>setHistory(history.slice(0,-1))}>{t('一手戻す','Undo')}</button>
   {done?<button type="button" onClick={()=>setHistory([])}>{t('同じ手札で再戦','Replay')}</button>:
    <button type="button" data-chain-pass="" onClick={()=>step('pass')}>{t('ターン終了','End turn')}</button>}
   <button type="button" onClick={back}>{t('比較に戻る','Compare')}</button>
  </div>
  <div aria-live="polite">{(done?history:history.slice(-1)).map((s,i)=>
   <div key={i}>{s.turn} · {s.label}　{t('自分','Me')} {change(s.loss)} / {t('相手','Foe')} {change(s.hit)}</div>)}</div>
 </div>
}
