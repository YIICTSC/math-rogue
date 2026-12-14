import React,{useMemo,useState} from 'react'
import {assetUrl} from '../../utils/assetPaths'
import {name,type Save} from './biology'
import {experiments,completed,problem,evaluate,recordTrial,type Experiment,type Verdict} from './riverExperiment'
import './riverBench.css'

type Tr=(ja:string,en:string)=>string
type Props={s:Save;t:Tr;save:(edit:(copy:Save)=>boolean)=>boolean;close:()=>void}
function explanation(r:Verdict,t:Tr){
 if(r.task==='guard')return t(
  '守り'+r.before+'から'+r.spent+'を攻撃に使い、残りは'+r.left+'。相手が動く前なので、まだ残っているよ。',
  r.before+' guard − '+r.spent+' spent = '+r.left+' left. It is still your turn.')
 if(r.task==='heal')return t(
  '種'+r.used+'個で最大６回復。でもHPは'+r.before+'から'+r.hp+'で満タン。実際の回復は'+r.healed+'だよ。',
  'Two seeds could heal 6, but HP fills from '+r.before+' to '+r.hp+'. You heal '+r.healed+'.')
 return t('相手が動く直前の弱体は'+r.weak+'。小石押し'+r.raw+'を守り'+r.guard+'で受けて、HP減少は'+r.loss+'。'+
  (r.correct?'種を３個にしてから全部使えたね。':'根の絡みは、その時点の種を使うよ。種を１個足すタイミングを考えよう。'),
  'Weakness before the hit: '+r.weak+'. Guard '+r.guard+' vs '+r.raw+' damage. HP lost: '+r.loss+'. '+
  (r.correct?'You spent all three seeds.':'Root Bind spends the seeds you have at that instant. When should you add a seed?'))
}

export default function RiverBench({s,t,save,close}:Props){
 const [task,select]=useState<Experiment>(()=>experiments.find(k=>!completed(s,k))??'guard')
 const [pick,choose]=useState<number>()
 const [verdict,report]=useState<Verdict>()
 const [failed,error]=useState(false)
 const q=useMemo(()=>problem(task),[task])
 const mark=completed(s,task)
 const next=experiments.find(k=>!completed(s,k))
 const names={guard:t('守り','Guard'),heal:t('回復','Heal'),order:t('順番','Order')}
 function reset(k:Experiment){
  select(k);choose(undefined);report(undefined);error(false)
 }
 function test(){
  if(pick===undefined)return
  const result=evaluate(task,pick)
  if(!result){error(true);return}
  report(result)
  error(result.correct&&!mark&&!save(d=>recordTrial(d,task,pick)))
 }
 const question=task==='guard'?t('「ほどいて飛ぶ」を使うと、相手が動く前に守りはいくつ残る？','How much guard remains after Unwind, before the enemy moves?'):
  task==='heal'?t('「こし水」を使うと、HPは実際にいくつ回復する？','How much HP does Filter actually restore?'):
  t('相手が動く直前に弱体４、攻撃後のHP減少０。どの順番で使う？','Reach 4 weakness just before the enemy acts and lose no HP. Which order?')
 const note=task==='guard'?t('「石囲い」を使った直後。「ほどいて飛ぶ」は守りを最大６使う。','After Stone Fence, Unwind spends up to 6 guard.'):
  task==='heal'?t('「こし水」は種をすべて使い、１個につきHPを３回復する。','Filter spends all seeds, restoring 3 HP per seed.'):
  t('砂受け：守り＋６、種＋１。根の絡み：種をすべて使い、弱体を１＋種の数だけ与える。','Sand Guard adds 6 guard and 1 seed. Root Bind spends all seeds to give 1 weakness plus 1 per seed.')
 const card=(n:number)=>n===1?t(q.cards[0].name,'Sand Guard'):t(q.cards[1].name,'Root Bind')
 return <section className="gm-river-bench" data-river-experiment={task}>
  <div className="gm-bench-tabs">{experiments.map((k,i)=><button key={k} aria-pressed={task===k}
   onClick={()=>reset(k)}>{i+1} · {names[k]}{completed(s,k)?' ✓':''}</button>)}</div>
  <div className="gm-bench-table">
   <img key={q.id} alt="" width="68" height="68" src={assetUrl('sprites/gakuro-monsters/river/'+q.id+'.webp')} onError={e=>{e.currentTarget.hidden=true}}/>
   <small>FIELD LAB · {t('研究用の貸出','Loan team')}</small>
   <h2>{t('実験対戦・川底編','River lab')}</h2>
   <strong>{name(q.id)} Lv.{q.level} <span>⚡{q.energy}</span></strong>
   <div className="gm-bench-meter"><span>HP {q.hp}/{q.max}</span><span>{t('守り ','Guard ')}{q.guard}</span>
    {task!=='guard'&&<span>{t('種 ','Seeds ')}{q.seeds}/3</span>}</div>
   <p>{t('相手：','Foe: ')}{name(q.foe)}{task==='order'&&' · '+t(q.incoming,'Pebble')+' '+q.incomingDamage}</p>
   <p className="gm-bench-rule">{note}</p>
  </div>
  <div className="gm-bench-quiz">
   <strong>{question}</strong>
   <div className="gm-bench-choices" data-pair={task==='order'||undefined}>
    {q.choices.map(n=><button key={n} aria-pressed={pick===n} disabled={!!verdict} onClick={()=>choose(n)}>
     {task==='order'?card(n)+' → '+card(n===1?4:1):n}
    </button>)}
   </div>
   <div role="status" aria-live="polite">
    {failed?<p>{t('記録できませんでした。空き容量を確認して、もう一度試してね。','Not recorded. Check free storage and try again.')}</p>:
     verdict?<p><b>{verdict.correct?t('正解！ ','Correct! '):t('もう一歩！ ','Try again! ')}</b>{explanation(verdict,t)}</p>:
     <small>{t('貸出の仲間を使う実験です。達成した課題だけ記録します。','Loan team only. Only completed exercises are saved.')}</small>}
   </div>
   {!verdict||failed?<button className="gm-cta" disabled={pick===undefined} onClick={test}>{failed?t('保存を再試行','Retry save'):t('実験する','Run experiment')}</button>:
    verdict.correct&&next?<button className="gm-cta" onClick={()=>reset(next)}>{t('次の課題へ','Next exercise')}</button>:
    <button className="gm-cta" onClick={()=>reset(task)}>{verdict.correct?t('全３問達成 · もう一度','3/3 · Repeat'):t('やり直す','Try again')}</button>}
   <button onClick={close}>{t('２種のところへ戻る','Back to both species')}</button>
  </div>
 </section>
}
