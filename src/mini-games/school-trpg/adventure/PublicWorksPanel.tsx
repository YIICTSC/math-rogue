import React from 'react'
import {marketPrice,marketPublicSaving} from './life'
import {GOODS,type Good} from './content'
import {coopOpen,coopRecord} from './communityCoop'
import {PUBLIC_PROJECT_IDS,PUBLIC_PROJECTS,PUBLIC_SUPPLY_SAVING,publicOrderView,publicProjectView, type PublicProjectId, type PublicProjectAction} from './publicWorks'
import type {Adventure} from './state'
import {dayAt,residentsAt,type Resident} from './world'
import type {Local,Send} from './ui'
export default function PublicWorksPanel({s,resident,t,send,pick}:{s:Adventure;resident:Resident;t:Local;send:Send;pick:(id:string)=>void}){
 const coop=coopRecord(s),record=coop?.publicProject
 if(!coopOpen(coop))return <section className="sa-memory sa-public-works" data-public-works>
  <h3>{t(['町の公共事業','Town public works','まちの こうきょうじぎょう'])}</h3><p className="sa-hint">{t(['互助施設を開くと、地域の供給を改善する公共事業を始められます。','Open the mutual-aid facilities to begin public projects improving local supplies.','ごじょしせつを ひらくと、まちの ぶっしを ととのえる こうきょうじぎょうが はじまります。'])}</p>
 </section>
 const ids=record?[record.kind]:PUBLIC_PROJECT_IDS
 const people=residentsAt(s.location)
 const act=(kind:PublicProjectId,operation:PublicProjectAction['operation'])=>send({type:'public-project',id:resident.id,kind,operation,revision:s.revision})
 return <section className="sa-memory sa-public-works" data-public-works>
 <h3>{t(['町の公共事業','Town public works','まちの こうきょうじぎょう'])}</h3>
 {!record&&<p>{t(['町ごとに一つ選択します。支援したお金・素材は町に納め、別の日に次の工程へ進みます。','Choose one project for this town. Funding and materials are donated; each stage takes a new day.','まちごとに 1つ えらびます。おかねと そざいを まちに わたし、べつの ひに つぎへ すすみます。'])}</p>}
 <div className={record?"sa-public-choice-single":"sa-public-choice-grid"}>
 {ids.map(kind=>{
  const v=publicProjectView(s,resident,kind),plan=PUBLIC_PROJECTS[kind],target=people.find(p=>p.role===v.requiredRole)!
  const remaining=plan.stages.slice(v.count)
  const outstanding=remaining.reduce<Record<string,number>>((sum,stage)=>{for(const [g,n] of Object.entries(stage.goods))sum[g]=(sum[g]??0)+n;return sum},{})
  const dueGold=remaining.reduce((sum,stage)=>sum+stage.gold,0)
  const order=record?.openedAt!==undefined?publicOrderView(s,resident,kind,marketPrice):null
  return <article className="sa-public-project" key={kind} data-public-kind={kind}>
   <h4>{t(plan.name)} {record?.openedAt!==undefined&&<b className="sa-gold">✓ {t(['完成','Open','かんせい'])}</b>}</h4>
   <p>{t(plan.description)}</p>
   <div className="sa-public-benefits"><strong>{t(['完成後：この町の市場で最大2 G引き','After opening: up to 2 G off at this market','かんせいご：このまちの いちばで さいだい2 G やすい'])}</strong><small>{plan.benefit.map(g=>t(GOODS[g].name)).join(' · ')}</small></div>
   <div className="sa-civic-ledger" data-public-ledger>
     <strong>{t(['事業の資材帳','Project supply ledger','じぎょうの そざいちょう'])}</strong>
     <small>{t(['納入済み','Funded','のうにゅうずみ'])} {v.count}/{plan.stages.length} · {t(['残りの費用','Remaining funding','のこりの ひよう'])} {dueGold} G</small>
     <div className="sa-civic-materials">{Object.entries(outstanding).map(([g,n])=><small data-public-due={g} data-short={s.goods[g as Good]<n} key={g}>{t(GOODS[g as Good].name)} {s.goods[g as Good]}/{n}</small>)}</div>
     <strong>{record?.openedAt!==undefined?t(['現在の購入価格','Current supply prices','いまの こうにゅうかかく']):t(['完成後の見込み価格（現在の相場）','Estimated prices after opening (today’s rates)','かんせいごの みこみ かかく（いまの そうば）'])}</strong>
     <div className="sa-civic-materials">{plan.benefit.map(g=>{const buy=marketPrice(s,g,false),saving=record?.openedAt!==undefined?marketPublicSaving(s,g):Math.max(0,Math.min(PUBLIC_SUPPLY_SAVING,buy-marketPrice(s,g,true)-1,buy-2));return <small key={g} data-public-quote={g} data-saving={saving}>{t(GOODS[g].name)} {record?.openedAt===undefined&&saving>0?buy+' → ':''}{record?.openedAt!==undefined?buy:buy-saving} G {saving>0?'(−'+saving+' G)':''}</small>})}</div>
    </div>
    <ol className="sa-public-stages">
   {plan.stages.map((stage,index)=><li key={stage.role} data-public-stage={index} data-done={index<v.count}>
    <div><b>{index<v.count?'✓':index+1} {t(stage.name)}</b><small>{t(people.find(p=>p.role===stage.role)!.name)}</small></div>
    <small>{stage.gold>0?stage.gold+' G · ':''}{Object.entries(stage.goods).map(([good,n])=>t(GOODS[good as Good].name)+' ×'+n).join(' · ')}</small>
   </li>)}
   <li data-public-stage="open" data-done={record?.openedAt!==undefined}><div><b>{record?.openedAt!==undefined?'✓':'4'} {t(['開所式','Opening day','かいしょしき'])}</b><small>{t(people.find(p=>p.role===plan.steward)!.name)} · {t(['休憩中','On a break','きゅうけいちゅう'])}</small></div>{record?.openedAt!==undefined&&<small>{t(['日','Day','にち'])} {dayAt(record.openedAt)}</small>}</li>
   </ol>
   {order&&<section className="sa-civic-ledger sa-public-order" data-public-order>
    <strong>{t(['町の定期納入','Town supply commission','まちの ていき のうにゅう'])}</strong>
    <small>{t(['7日ごとに担当者へ資材を納入。表示価格は現在の相場です。','Deliver supplies to the steward every seven days. Quotes use current market rates.','7にち ごとに たんとうしゃに そざいを わたす。いまの そうばで けいさん。'])}</small>
    <b data-order-title>{t(order.current.title)} · {t(['完了','Completed','かんりょう'])} {order.fulfilled}</b>
    <div className="sa-civic-materials">{Object.entries(order.current.goods).map(([g,n])=><small data-order-material={g} data-short={s.goods[g as Good]<n} key={g}>{t(GOODS[g as Good].name)} {s.goods[g as Good]}/{n}</small>)}</div>
    <b data-order-quote={order.pay}>{order.pay} G · XP +{order.xp} <small>({t(['通常売値','Regular sale','ふつうの うりね'])} {order.sell} G{order.premium>0?' +'+order.premium+' G':''})</small></b>
    <small data-order-day={order.availableDay??0}>{order.ready?t(['受付中','Accepting orders','うけつけちゅう']):t(['次の受付日','Next opening day','つぎの うけつけび'])+' '+order.availableDay}</small>
    <small data-order-next>{t(['次回の品目','Following order','つぎの ひんもく'])}：{t(order.next.title)} · {Object.entries(order.next.goods).map(([g,n])=>t(GOODS[g as Good].name)+' ×'+n).join(' · ')}</small>
    {target.id!==resident.id?<button type="button" data-order-visit onClick={()=>pick(target.id)}>{t(['担当の住民へ','Visit the steward','たんとうの じゅうみんへ'])} · {t(target.name)}</button>:
      <button type="button" data-order-deliver disabled={!order.canDeliver} onClick={()=>act(kind,'deliver')}>{t(['納入する（2時間）','Deliver supplies (2 hours)','のうにゅうする（2じかん）'])}</button>}
    <small className="sa-hint">{!order.local?t(['同行中は納入できません。','The steward must be in town.','どうこうちゅうは のうにゅうできません。']):!order.trusted?t(['親しさ2が必要です。','Trust 2 required.','したしさ2が ひつよう。']):!order.ready?t(['次の受付日までお待ちください。','Return on the next opening day.','つぎの うけつけびまで まとう。']):!order.affordable?t(['資材が不足しています。','Missing supplies.','そざいが たりません。']):t(['担当の仕事中に納入できます。','Deliver during the steward’s working hours.','たんとうの しごとちゅうに のうにゅうできます。'])}</small>
   </section>}
   {record?.openedAt===undefined&&<>
    {target.id!==resident.id?<button type="button" data-public-visit={kind} onClick={()=>pick(target.id)}>{t(['担当の住民へ','Visit the responsible resident','たんとうの じゅうみんへ'])} · {t(target.name)}</button>:
    <button type="button" data-public-act={kind} disabled={v.stage?!v.canFund:!v.canOpen} onClick={()=>act(kind,v.stage?'fund':'open')}>{v.stage?t(record?['資材を納める（2時間）','Fund stage (2 hours)','そざいを わたす（2じかん）']:['この事業を開始（2時間）','Start this project (2 hours)','この じぎょうを はじめる（2じかん）']):t(['開所式（1時間）','Open facility (1 hour)','かいしょしき（1じかん）'])}</button>}
    <small className="sa-hint">{!v.nextDay?t(['次の工程は別の日にできます。','Return on a later day for the next stage.','つぎは べつの ひに きてください。']):!v.local?t(['同行中の住民は担当できません。','A traveling companion cannot manage public works.','どうこうちゅうの じゅうみんは たんとうできません。']):!v.trusted?t(['担当住民と親しさ2が必要です。','Trust 2 is required with the responsible resident.','たんとうの じゅうみんと したしさ2が ひつようです。']):v.stage&&!v.affordable?t(['所持金・資材を確認してください。','Check your gold and materials.','おかねと そざいを かくにんしてください。']):v.stage?t(['担当者の仕事中に納入します。','Fund during the assigned resident’s working hours.','たんとうしゃの しごとちゅうに わたします。']):t(['担当住民が休憩している時間に開所します。','Meet the steward during a break to open.','たんとうしゃの きゅうけいちゅうに ひらきます。'])}</small>
   </>}
  </article>
 })}
 </div>
 </section>
}
