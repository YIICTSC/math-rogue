import React,{useLayoutEffect,useRef,useState} from 'react'
import {type Element} from './biology'
import {lesson} from './affinityLesson'

type Props={partner:Element;seed:number;t:(ja:string,en:string)=>string;back:()=>void}

export default function AffinityLessonView({partner,seed,t,back}:Props){
 const [run,setRun]=useState(0)
 const [answers,setAnswers]=useState<Element[]>([])
 const [index,setIndex]=useState(0)
 const title=useRef<HTMLDivElement>(null)
 const tasks=lesson(partner,seed+run)
 const active=tasks[index],chosen=answers[index],end=index===tasks.length
 const score=answers.filter((a,i)=>tasks[i].answer===a).length
 useLayoutEffect(()=>{title.current?.focus()},[index,run])
 return <div className="gm-desk-sheet" data-affinity-lesson="">
  <div className="gm-desk-id" tabIndex={-1} ref={title}>
   <strong>{t('属性よみ練習','Matchup drills')} · {end?t('結果','Results'):(index+1)+' / '+tasks.length}</strong>
   <span>{t('正解','Correct')} {score} / {answers.length}</span>
  </div>
  {end?<>
   <strong>{score===tasks.length?t('全問正解！ 攻めも交代もばっちり！','Perfect!'):t('攻めは大きい倍率、交代は小さい倍率を選ぼう。','Attack high, switch low.')}</strong>
   {tasks.map((q,i)=><div className="gm-desk-foe" key={i}>
    <span>{answers[i]===q.answer?'○':'×'} {q.defend?t('交代','Switch'):t('攻め','Attack')} · {t('選択','Pick')} {answers[i]}</span>
    <b>{q.defend?q.fixed:q.answer} → {q.defend?q.answer:q.fixed} ×{q.ratio(q.answer)}</b>
   </div>)}
  </>:<>
   <div className="gm-desk-foe">
    <b>{active.defend?t('交代','Switch'):t('攻め','Attack')} · {active.defend?t('相手の技','Incoming move'):t('相手','Target')}【{active.fixed}】</b>
    <span>{active.defend?t('どの仲間なら受ける倍率がいちばん小さい？','Which ally takes the lowest multiplier?'):t('どの技なら倍率がいちばん大きい？','Which move has the highest multiplier?')}</span>
   </div>
   <div className="gm-desk-hand">
    {active.choices.map(e=><button key={e} type="button" data-affinity-option={e} disabled={!!chosen} onClick={()=>setAnswers([...answers,e])}>
     <span>{chosen===e?'▶ ':''}{e}{active.defend?t('の仲間',' ally'):t('の技',' move')}</span>
     {chosen&&<strong>{e===active.answer?'◎ ':''}×{active.ratio(e)}</strong>}
    </button>)}
   </div>
   <div role="status">{chosen&&<>
    {chosen===active.answer?t('正解！','Correct!'):t('おしい！ 正解は','Best: ')}
    <strong>{active.answer}</strong> · {active.defend?t('受ける倍率が最小','Lowest incoming multiplier'):t('攻める倍率が最大','Highest attack multiplier')} ×{active.ratio(active.answer)}
   </>}</div>
  </>}
  <div className="gm-desk-tools">
   <button type="button" onClick={back}>{t('比較に戻る','Compare')}</button>
   {end?<button type="button" onClick={()=>{setIndex(0);setAnswers([]);setRun(run+1)}}>{t('別の問題に挑戦','New set')}</button>:
    <button type="button" data-affinity-next="" disabled={!chosen} onClick={()=>setIndex(index+1)}>{index+1===tasks.length?t('結果を見る','Results'):t('次の問題','Next')}</button>}
  </div>
  <small>{t('属性つきの技だけで比較。無属性の技はいつでも１倍。保存・報酬なし。','Elemental moves only. Neutral moves always use ×1. No saves or rewards.')}</small>
 </div>
}
