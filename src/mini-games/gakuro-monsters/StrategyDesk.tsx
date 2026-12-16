import React,{useLayoutEffect,useRef,useState} from 'react'
import * as bio from './biology'
import {openBoard,tryMove,type Board,type Plan} from './strategyBoard'
import AffinityLessonView from './AffinityLessonView'
import ChainPractice from './ChainPracticeView'
import './strategy.css'

type Tr=(ja:string,en:string)=>string
const delta=(n:number)=>n>0?'+'+n:n<0?'−'+(-n):'±0'

export default function StrategyDesk({s,index,t}:{s:bio.Save;index:number;t:Tr}){
 const opener=useRef<HTMLButtonElement>(null)
 const modal=useRef<HTMLDialogElement>(null)
 const [lesson,setLesson]=useState(false)
 const [chain,setChain]=useState(false)
 const [board,setBoard]=useState<Board>()
 const [plans,setPlans]=useState<Plan[]>([])
 const [a,b]=plans
 useLayoutEffect(()=>{
  const node=modal.current
  if(!board||!node)return
  if(!node.open)node.showModal()
  node.scrollTop=0
  // Leave the detail and any unfinished nickname in place behind the desk.
  node.querySelector<HTMLElement>(b?'[data-plan-summary]':'[data-plan-card]:not(:disabled)')?.focus({preventScroll:true})
 },[board,plans,chain,lesson])
 function deal(seed:number){
  setBoard(openBoard(s,index,seed))
  setPlans([])
 }
 function choose(at:number){
  if(!board||b)return
  const plan=tryMove(board,at)
  if(plan&&plan.slot!==a?.slot)setPlans([...plans,plan])
 }
 const p=s.roster[index],me=board&&bio.ally(board.b)
 const title=t('相棒の作戦台','Partner practice')
 const note=t('同じデッキで１枚ずつ。保存・報酬なし。','Same deck, one card each. No saves or rewards.')
 const foe=board&&bio.intent(board.b)
 const reply=board&&bio.enemyPreview(board.local,board.b)
 return <>
  <button ref={opener} data-strategy-open="" aria-haspopup="dialog" onClick={()=>deal(1)}>{title}</button>
  <dialog ref={modal} className="gm-desk" data-plan="" data-plan-index={index} data-plan-seed={board?.seed} aria-label={title}
   onClose={()=>{setLesson(false);setChain(false);setBoard(undefined);setPlans([]);opener.current?.focus({preventScroll:true})}}
   onKeyDown={e=>{if(e.repeat&&(e.key==='Enter'||e.key===' '))e.preventDefault()}}>
   {board&&me&&foe&&reply&&<>
    <header><strong>{title}</strong>{!lesson&&!chain&&<small>{note}</small>}
     <button data-plan-close="" onClick={()=>modal.current?.close()}>{t('閉じる','Close')}</button>
    </header>
    {lesson?<AffinityLessonView partner={bio.species[p.id][1]} seed={board.seed} t={t} back={()=>setLesson(false)}/>:chain?<ChainPractice start={board} t={t} back={()=>setChain(false)}/>:<div className="gm-desk-sheet" data-plans={plans.length}>
     <div className="gm-desk-id">
      <strong>#{String(index+1).padStart(3,'0')} {p.nickname||bio.name(p.id)}</strong>
      <span>Lv.{bio.level(p)} · {bio.nature[p.nature]} · HP {me.hp}</span>
     </div>
     <div className="gm-desk-foe">
      <span>{t('紙人形の予告','Paper foe')} · {foe.name}</span>
      <b>{t('何もしないと','If idle')} HP {delta(-reply.loss)}</b>
     </div>
     {!b?<div className="gm-desk-pick">
      <strong aria-live="polite">{a?t('同じ場面で B を選ぼう','Same start. Pick another B.') : t('もしもの一手 · A の札を選ぼう','What if? Pick card A.')} · {t('エネルギー','Energy')} {board.b.energy}</strong>
      <div className="gm-desk-hand">
       {me.hand.map((slot,at)=>{
        const card=me.cards[slot],cost=bio.cost(card,board.b),preview=bio.preview(board.local,board.b,at)
        const locked=a?.slot===slot
        return <button key={at} data-plan-card={at} data-plan-slot={slot} disabled={locked||cost>board.b.energy} onClick={()=>choose(at)}>
         <span>{locked?'A · ':''}{card.name}</span>
         <small>{t('消費','Cost')} {cost}　{t('攻','Hit')}{preview.loss} {t('守','Guard')}{preview.block}</small>
        </button>
       })}
      </div>
     </div>:<strong tabIndex={-1} data-plan-summary="">
      {a.selfChange===b.selfChange&&a.foeChange===b.foeChange?t('HPの変化は同じ！ 消費も見てみよう','Same HP changes! Compare costs.') :
       t('もしもの一手 · 反撃後を比べよう','What if? Compare after the reply.')}
     </strong>}
     {a&&<div className="gm-desk-columns" aria-live="polite">
      {plans.map((plan,i)=><Result key={i} label={i?'B':'A'} plan={plan} t={t}/>)}
     </div>}
     <div className="gm-desk-tools">
      <button type="button" data-affinity-open="" onClick={()=>setLesson(true)}>{t('属性よみ練習','Matchup drills')}</button>
      <button type="button" data-chain-open="" onClick={()=>setChain(true)}>{t('３ターン連携演習','3-turn trial')}</button>
      {a&&<button data-plan-reset="" onClick={()=>setPlans([])}>{t('同じ手札で再挑戦','Same hand')}</button>}
      <button data-plan-deal="" onClick={()=>deal(board.seed===0xffffffff?1:board.seed+1)}>{t('配り直す','New hand')}</button>
     </div>
     <div className="gm-desk-note">{note}</div>
    </div>}
   </>}
  </dialog>
 </>
}

function Result({plan,label,t}:{plan:Plan;label:string;t:Tr}){
 const {b,slot,spent,move,reply,actual,selfChange,foeChange,draw}=plan
 const me=bio.ally(b)
 return <div className="gm-desk-result" data-plan-result={label}>
  <strong>{label} · {me.cards[slot].name}</strong>
  <div>{t('消費','Cost')} {spent}　{t('守り','Guard')} {move.block}</div>
  <div>{t('自分 HP','My HP')} <b>{delta(selfChange)}</b></div>
  <div>{t('相手 HP','Foe HP')} <b>{delta(foeChange)}</b></div>
  <small>{reply&&!reply.cancelled&&actual?
   <>{t('直撃：予告→実際','Reply: forecast → hit')} <span>{reply.loss} → {actual.damage}</span></>:
   t('敵は動けず','No reply')}</small>
  {draw&&<b>{t('相打ち','Draw')}</b>}
 </div>
}
