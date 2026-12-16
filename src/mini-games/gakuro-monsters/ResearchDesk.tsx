import React,{useState} from 'react'
import type {Save} from './biology'
import {researchDesk,reviewSeminar,type ResearchAction,type Seminar} from './researchDeskPlan'
import './researchDesk.css'

type Props={s:Save;t:(ja:string,en:string)=>string;onAction:(a:ResearchAction)=>void}

function SeminarTable({s,t,round}:{s:Save;t:Props['t'];round:Seminar}){
 const [order,pick]=useState<string[]>([])
 const result=order.length===round.cards.length?reviewSeminar(s,order,t):null
 return <section className="gm-rd-seminar" data-research-seminar="">
  <h2>{t('生物部・合同発表会','Biology club symposium')}</h2>
  <p>{round.prompt}</p>
  <div className="gm-rd-stack">
   {round.cards.map(card=>{
    const index=order.indexOf(card.id)
    return <button type="button" key={card.id} data-research-card={card.id}
     aria-pressed={index!==-1} disabled={!!result?.ok}
     onClick={()=>pick(old=>old.includes(card.id)?old.filter(k=>k!==card.id):[...old,card.id])}>
     <b>{index===-1?'＋':index+1}</b><span>{card.text}</span>
    </button>
   })}
  </div>
  <div role="status" aria-atomic="true">
   {result?<><strong>{result.feedback}</strong>{result.ok&&<p data-research-summary="">{round.summary}</p>}</>:
    t('選んだ札はもう一度押すと外せるよ。','Tap a selected card again to remove it.')+' '+order.length+'/'+round.cards.length}
  </div>
  <button type="button" onClick={()=>pick([])} disabled={!order.length}>{result?.ok?t('もう一度発表する','Present again'):t('並べ直す','Start over')}</button>
 </section>
}

export default function ResearchDesk({s,t,onAction}:Props){
 const {rows,published,finale}=researchDesk(s,t)
 return <details className="gm-rd" data-research-desk="">
  <summary><strong>{t('生物室の研究デスク','Research desk')}</strong><span>{t('発表済み ','Published ')}{published}/{rows.length}</span></summary>
  <p>{t('観察の証拠を集めて、先輩の赤ペンで発表しよう。３つそろうと合同発表会！','Gather evidence and publish in Senior review. Three reports open the symposium!')}</p>
  {finale&&<SeminarTable key={finale.cards.map(c=>c.text).join('|')} s={s} t={t} round={finale}/>}
  <div className="gm-rd-rows">
   {rows.map(row=><section key={row.id} data-research-row={row.id}>
    <h2>{row.title}</h2>
    <ol>{row.steps.map((step,i)=><li key={i}>
     <b aria-hidden="true">{step.done?'✓':i+1}</b>
     <span><span className="gm-rd-hidden">{step.done?t('完了：','Done: '):t('未完了：','Pending: ')}</span>{step.text}</span>
    </li>)}</ol>
    <p>{row.hint}</p>
    <button type="button" data-research-action={row.action} onClick={()=>onAction(row.action)}>{row.label} ›</button>
   </section>)}
  </div>
 </details>
}
