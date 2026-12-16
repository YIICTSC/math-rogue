import React,{useState} from 'react'
import {sideEventDone,sideEventLocation,sideEventsFor,type SideEvent,type SideEventAction,type SideEventRecords} from './sideEvents'
import type {Region} from './biology'
import './sideEvents.css'

type Translate=(ja:string,en:string)=>string
type Saved={region:Region;x:number;y:number;forestArea?:unknown;volcanoArea?:unknown;regionalAnnex?:number;sideEventRecords?:SideEventRecords}
type Tile={x:number;y:number}
const tag={observe:['観察','Observe'],care:['手入れ','Care'],pattern:['記録','Record']} as const

export function SideEventLedger({state,t,currentFeature,worldExpanded=false}:{state:Saved;t:Translate;currentFeature?:Tile;worldExpanded?:boolean}){
 const events=sideEventsFor(state.region),done=events.filter(event=>sideEventDone(state,event)).length
 return <details className="gm-side-ledger"><summary>{t('寄り道ノート','Detour notebook')} · {done}/{events.length}</summary>
 <p>{t('本筋には関係しない、小さな発見の記録です。','These small discoveries are not required for the main story.')}</p>
 <ul>{events.map(event=>{
   const point=sideEventLocation(state,event,currentFeature),recorded=sideEventDone(state,event)
   return <li key={event.id}><strong>{t(...event.title)}</strong><small>{t(tag[event.kind][0],tag[event.kind][1])}{recorded?' ✓':''}
   {point?' · '+(point.x+1)+', '+(point.y+1):worldExpanded?' · '+t('寄り道エリア','Side area')+' '+(event.annex+1):' · '+t('フィールド','Field')}</small>
   {recorded&&<p>{t(...event.note)}</p>}</li>
 })}</ul></details>
}

export function SideEventPanel({event,state,t,onAction}:{event:SideEvent;state:Saved;t:Translate;onAction:(index:number)=>SideEventAction}){
 const progress=state.sideEventRecords?.[event.id]??0,completed=sideEventDone(state,event)
 const [feedback,setFeedback]=useState<SideEventAction|null>(null)
 const stepCount=event.kind==='pattern'?event.expected.length:event.kind==='care'?event.actions.length:1
 const step=event.kind==='care'?(progress&1)+(progress>>1):event.kind==='observe'?0:progress
 const status=completed?t('ノートに記録しました','Recorded in your notebook'):feedback==='wrong'?t('手がかりを見直して、もう一度。','Check the clue and try again.'):
 feedback==='blocked'?t('記録できませんでした。もう一度お試しください。','Could not record that. Please try again.'):
 t('記録途中','In progress')+' · '+step+'/'+stepCount
 return <section className="gm-side-card" data-gm-side-event={event.id} aria-label={t(...event.title)}>
  <small className="gm-side-kicker">{t('寄り道 · ','Detour · ')}{t(tag[event.kind][0],tag[event.kind][1])}</small>
  <h2>{t(...event.title)}</h2><p>{t(...event.story)}</p>
  <p role="status" className="gm-side-status">{status}</p>
  {completed?<p className="gm-side-note">{t(...event.note)}</p>:
  <div className="gm-side-actions">{event.actions.map((item,i)=><button key={i} type="button" data-gm-side-action={i}
   disabled={event.kind==='care'&&!!(progress&(1<<i))} onClick={()=>setFeedback(onAction(i))}>{t(...item)}{event.kind==='care'&&!!(progress&(1<<i))?' ✓':''}</button>)}</div>}
 </section>
}
