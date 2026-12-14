import React,{useRef,useState} from 'react'
import * as bio from './biology'
import type {Save} from './biology'
import Stage from './MonstersStage3D'
import './powderBench.css'

type Tr=(ja:string,en:string)=>string
type Props={s:Save;t:Tr;low:boolean;english:boolean;save:(edit:(d:Save)=>boolean)=>boolean;fight:()=>void}
type Model=NonNullable<ReturnType<typeof bio.averageLoad>>

function Tray({model,t}:{model:Model;t:Tr}){
 const {weight,pads,per}=model
 return <div className="gm-sled-tray">
  <div className="gm-sled-boxes" aria-hidden="true">
   {Array.from({length:pads},(_,n)=><span key={n}>{'●'.repeat(per)}</span>)}
  </div>
  <b>{weight} ÷ {pads} ＝ {per}</b>
  <span>{t('１マスに','Per square: ')}{per}{t('個','')}</span>
 </div>
}

// Measure the same load on three footprints, then redistribute a different
// load. Only the two milestones use storage; choosing a tray never answers.
export default function SnowDesk({s,t,low,english,save,fight}:Props){
 const [seen,remember]=useState<number[]>([])
 const [pad,spread]=useState<number>()
 const [choice,choose]=useState<number>()
 const [checked,show]=useState(false)
 const [failed,fail]=useState(false)
 const feedback=useRef<HTMLDivElement>(null)
 function revealResult(){
  requestAnimationFrame(()=>feedback.current?.scrollIntoView({block:'nearest',behavior:'instant'}))
 }
 if(!bio.atSnowDesk(s)||!s.seen.includes('sledbug'))return null
 const complete=s.snowLoad===2
 const tried=s.snowLoad?bio.snowPads:seen
 const ref=bio.averageLoad(6,3)!
 const test=choice===undefined?undefined:bio.snowLoads[choice]
 const measured=complete&&pad===undefined&&!test?bio.averageLoad(8,4):test&&checked?bio.averageLoad(test[0],test[1]):undefined
 const active=measured??(pad===undefined?undefined:bio.averageLoad(6,pad))
 function distribute(n:number){
  spread(n);choose(undefined);show(false);fail(false)
  if(s.snowLoad||seen.includes(n))return
  const updated=[...seen,n]
  if(updated.length===3&&!save(d=>bio.comparePads(d,updated))){fail(true);revealResult();return}
  remember(updated)
 }
 function weigh(){
  if(!test)return
  const model=bio.averageLoad(test[0],test[1])!
  const ok=model.per!==ref.per||complete||save(d=>bio.matchLoad(d,model.weight,model.pads))
  fail(!ok);show(ok);revealResult()
 }
 return <section className="gm-sled">
  <div className="gm-sled-stage">
   <strong>{bio.name('sledbug')} · {t('ゲーム内模型','In-game model')}</strong>
   <div className="gm-view" data-pose={active?.pose??'idle'}>
    <Stage monsterId="sledbug" name={bio.name('sledbug')} snow mode="partner"
     motionFrame={active?.pose} lowPower={low} english={english}/>
   </div>
   <button data-sled-fight="" onClick={fight}>{t('戦う・捕獲網OK','Battle · net OK')}</button>
  </div>
  <div className="gm-sled-work">
   <h2>{t('① ６個の荷を、同じ数ずつ','1. Share six loads equally')}</h2>
   <p>{t('足の広さを変えて比べよう。３台そろうと保存。','Compare the footprints. All three together make one record.')}</p>
   <div className="gm-sled-row">
    {bio.snowPads.map(n=>{
     const model=bio.averageLoad(6,n)!
     const done=tried.some(k=>k===n)
     return <button key={n} data-pad={n} aria-pressed={!test&&pad===n} onClick={()=>distribute(n)}>
      {n}{t('マス',' squares')}{done?' ✓':''}
      <span>{done?'６ ÷ '+n+' ＝ '+model.per:'？'}</span>
     </button>})}
   </div>
   {!measured&&active&&<Tray model={active} t={t}/>}
   {s.snowLoad&&<>
    <h2>{t('② １マスの重さが同じ台は？','2. Same load per square?')}{complete?' ✓':''}</h2>
    <p>{t('６個を３マスに配った台と比べよう。','Compare with six loads on three squares.')}</p>
    <div className="gm-sled-row">
     {bio.snowLoads.map(([w,p],i)=><button key={i} data-cargo={i} aria-pressed={choice===i} onClick={()=>{
      choose(i);show(false);spread(undefined);fail(false)
     }}>{w}{t('個',' loads')}<span>{p}{t('マス',' squares')}</span></button>)}
    </div>
    <button data-weigh="" className="gm-cta" disabled={!test} onClick={weigh}>{failed?t('もう一度測る','Retry'):t('配って測る','Measure')}</button>
   </>}
   <div ref={feedback} role="status" aria-live="polite">
    {failed?<strong>{t('保存できません。前の記録のままです。','Save failed. Prior record kept.')}
     {!s.snowLoad&&<button onClick={()=>distribute(pad!)}>{t('保存を再試行','Retry save')}</button>}</strong>:
     measured?<>
      <div className="gm-sled-match"><Tray model={ref} t={t}/><Tray model={measured} t={t}/></div>
      <strong>{measured.per===ref.per?t('✓ 同じ！ どちらも１マスに２個だね。','✓ Equal! Two loads per square.'):
       measured.per>ref.per?t('１マスに２個より多いね。別の台で試そう。','More than two per square. Try another tray.'):
       t('１マスに２個より少ないね。別の台で試そう。','Fewer than two per square. Try another tray.')}</strong>
     </>:!s.snowLoad?<span>{tried.length}/3 · {t('３台の足あとを調べよう','Try all three footprints')}</span>:null}
   </div>
  </div>
 </section>
}
