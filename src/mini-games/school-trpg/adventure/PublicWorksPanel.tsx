import React from 'react'
import {GOODS,type Good} from './content'
import {coopOpen,coopRecord} from './communityCoop'
import {PUBLIC_PROJECT_IDS,PUBLIC_PROJECTS,publicProjectView, type PublicProjectId, type PublicProjectAction} from './publicWorks'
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
  return <article className="sa-public-project" key={kind} data-public-kind={kind}>
   <h4>{t(plan.name)} {record?.openedAt!==undefined&&<b className="sa-gold">✓ {t(['完成','Open','かんせい'])}</b>}</h4>
   <p>{t(plan.description)}</p>
   <div className="sa-public-benefits"><strong>{t(['完成後：この町の市場で最大2 G引き','After opening: up to 2 G off at this market','かんせいご：このまちの いちばで さいだい2 G やすい'])}</strong><small>{plan.benefit.map(g=>t(GOODS[g].name)).join(' · ')}</small></div>
   <ol className="sa-public-stages">
   {plan.stages.map((stage,index)=><li key={stage.role} data-public-stage={index} data-done={index<v.count}>
    <div><b>{index<v.count?'✓':index+1} {t(stage.name)}</b><small>{t(people.find(p=>p.role===stage.role)!.name)}</small></div>
    <small>{stage.gold>0?stage.gold+' G · ':''}{Object.entries(stage.goods).map(([good,n])=>t(GOODS[good as Good].name)+' ×'+n).join(' · ')}</small>
   </li>)}
   <li data-public-stage="open" data-done={record?.openedAt!==undefined}><div><b>{record?.openedAt!==undefined?'✓':'4'} {t(['開所式','Opening day','かいしょしき'])}</b><small>{t(people.find(p=>p.role===plan.steward)!.name)} · {t(['休憩中','On a break','きゅうけいちゅう'])}</small></div>{record?.openedAt!==undefined&&<small>{t(['日','Day','にち'])} {dayAt(record.openedAt)}</small>}</li>
   </ol>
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
