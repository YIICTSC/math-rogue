import React,{useState} from 'react'
import {assetUrl} from '../../utils/assetPaths'
import {machineIndex,machineLog,locateFault,repairRow,restoreMachine,restored,type Save} from './biology'
import Stage from './MonstersStage3D'
type Tr=(ja:string,en:string)=>string
interface Props{s:Save;t:Tr;low:boolean;english:boolean;update:(fn:(d:Save)=>void)=>void;partner:(index:number)=>void;guide:()=>void}
const marks=['●','▲','★']

export default function Workshop({s,t,low,english,update,partner,guide}:Props){
 const [phase,go]=useState<'intro'|'find'|'sort'|'done'|'review'>(s.machine===2?'done':s.machine===1?'sort':'intro')
 const [practice,assign]=useState<number|null>(null)
 const [order,place]=useState<number[]>([])
 const [hint,tell]=useState('')
 const sample=practice??machineIndex(s)
 const log=machineLog(sample)
 const row=log[sample]
 const pieces=[t('丸','Circle'),t('三角','Triangle'),t('星','Star')]
 const rules=[t('最後の１枚を先頭へ','Bring the last to the front'),t('左右を逆にする','Reverse the order'),t('左の２枚を交換','Swap the first two')]
 const stage=(i:number)=>english?'Step '+(i+1):(i+1)+'段目'
 const index=s.roster.findIndex(p=>p.id==='gremlin')
 const name=t('グレムリン','Mischief Gremlin')
 const summary=(input:readonly number[])=>input.map(x=>pieces[x]).join(' · ')
 function tiles(input:readonly number[]){
  return <span className="gm-machine-cards" role="img" aria-label={summary(input)||t('空','Empty')}>
   {[0,1,2].map(i=><b aria-hidden="true" data-shape={input[i]} key={i}>{marks[input[i]]??'?'}</b>)}
  </span>
 }
 function choose(i:number){
  if(!repairRow(sample,i)){tell(stage(i)+t('は命令どおり。ほかの段を見よう。',' looks right. Check the other steps.'));return}
  if(practice===null)update(d=>locateFault(d,i))
  tell('');place([]);go('sort')
 }
 function fill(next:number[]){place(next);tell('')}
 function restore(){
  if(!restored(sample,order)){
   tell(t('左のカードから、もう一度。命令は「','Read the input again: ')+rules[sample]+t('」だよ。','.'));return
  }
  if(practice!==null){go('review');return}
  update(d=>restoreMachine(d,order))
  go('done')
 }
 function again(){assign((sample+1)%3);fill([]);go('find')}
 function done(){assign(null);fill([]);go('done')}
 const practiceBack=practice!==null&&<button onClick={done}>{t('練習を終える','Finish practice')}</button>
 if(phase==='intro')return <div className="gm-yard">
  <img className="gm-yard-art" src={assetUrl('sprites/gakuro-monsters/workshop.webp')} alt={t('３つの観察窓とグレムリン','Three screens and a gremlin')}/>
  <div><p>{t('グレムリンが生物部のきおく装置にいたずら！ 観察の絵札を並べる３段のうち、１段だけ命令と違う動きだよ。','A gremlin shuffled the observation cards. One of the three steps did not follow its instruction!')}</p>
  <button className="gm-cta" onClick={()=>go('find')}>{t('記録を調べる','Inspect the records')}</button></div></div>
 if(phase==='done'&&index>=0)return <div className="gm-pair">
  <div className="gm-view"><Stage lowPower={low} english={english} workshop monsterId="gremlin" name={name} mode="partner" action="win"/></div>
  <div className="gm-copy"><h2>{name}</h2>
   <p>{t('「バレちゃった！ 今度は札を戻すのも手伝うよ」','“You caught me! I’ll help sort the cards next time.”')}</p>
   <p>{s.squad.includes(index)?t('仲間に加わった！','On your team!'):t('保護センターで待っているよ。','In the reserve.')}</p>
   <div className="gm-actions"><button onClick={()=>partner(index)}>{t('仲間のようす','Partner')}</button>
   <button onClick={guide}>{t('生物図鑑','Field guide')}</button>
   <button className="gm-cta" onClick={again}>{t('別の記録で練習','Practice another case')}</button></div>
  </div></div>
 if(phase==='review')return <div className="gm-machine">
   <h2>{t('練習成功！','Case solved!')}</h2>
   <p>{stage(sample)+' · '+rules[sample]}</p>
   <div className="gm-machine-io">{tiles(row.before)} → {tiles(order)}</div>
   <button onClick={again}>{t('次の練習','Another case')}</button>{practiceBack}
  </div>
 if(phase==='find')return <div className="gm-machine">
  <p>{(practice!==null?t('練習 · ','Practice · '):'')+t('左が前、右が後。命令どおりに動かなかった段を選ぼう。','Before → after. Choose the step that broke its rule.')}</p>
  <div className="gm-machine-logs">
   {log.map(({before,after,rule})=><button key={rule} aria-label={stage(rule)} aria-describedby={'gm-log-'+rule} onClick={()=>choose(rule)}>
    <span id={'gm-log-'+rule}>{stage(rule)+' · '+rules[rule]}<span className="gm-visually-hidden">{' '+summary(before)+' → '+summary(after)}</span></span>
    <span className="gm-machine-io" aria-hidden="true">{tiles(before)} → {tiles(after)}</span>
   </button>)}
  </div>
  {hint&&<p role="status">{hint}</p>}{practiceBack}
 </div>
 return <div className="gm-machine gm-machine-fix">
  <div><strong>{stage(sample)+' · '+rules[sample]}</strong>
   <div className="gm-machine-io">{tiles(row.before)} → {tiles(order)}</div>
   <p aria-live="polite">{hint||t('正しい順に１枚ずつ選んで、右の３枠に戻そう。','Pick cards to fill the three slots on the right in the correct order.')}</p>
  </div>
  <div>
   <div className="gm-machine-pick">{marks.map((mark,i)=><button key={i} disabled={order.includes(i)}
     aria-label={pieces[i]} onClick={()=>fill([...order,i])}><b aria-hidden="true" data-shape={i}>{mark}</b>{pieces[i]}</button>)}</div>
   <div className="gm-machine-bottom">
    <button disabled={!order.length} onClick={()=>fill(order.slice(0,-1))}>{t('１枚戻す','Undo')}</button>
    <button disabled={!order.length} onClick={()=>fill([])}>{t('やり直す','Reset')}</button>
   </div>
   <button className="gm-cta" disabled={order.length!==3} onClick={restore}>{t('記録を直す','Restore records')}</button>{practiceBack}
  </div>
 </div>
}
