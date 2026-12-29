import React from 'react'
import {GOODS} from './content'
import {civicReliefHandover,civicReliefOffer,civicReliefPlan,civicReliefStock,publicProject,PUBLIC_PROJECTS} from './publicWorks'
import type {Adventure} from './state'
import type {Local,Send} from './ui'
import {DIRECTIONS,dayAt,residentsAt,townAt,type Resident} from './world'

export default function CivicReliefPanel({s,resident,t,send,pick}:{s:Adventure;resident:Resident;t:Local;send:Send;pick:(id:string)=>void}){
 const project=publicProject(s),offer=project?.openedAt!==undefined?civicReliefOffer(s,resident,project.kind):null
 const receipt=civicReliefHandover(s,resident),active=receipt.active,stock=civicReliefStock(s)
 if(!offer&&!active&&!stock.length)return null
 const last=project?.relief?.deliveredAt!==undefined?civicReliefPlan(s.location,project.kind,dayAt(project.relief.loadedAt)):null
 const people=residentsAt(s.location),steward=project&&people.find(p=>p.role===PUBLIC_PROJECTS[project.kind].steward)!,broker=people.find(p=>p.role==='broker')!
 return <section className="sa-memory sa-public-works" data-civic-relief>
  <h3>{t(['地域互助便','Inter-town relief consignment','ちいき ごじょびん'])}</h3>
  <p className="sa-hint">{t(['資材を2個封入し、指定の街道を通って別地域の町へ。48時間内に受領されると運賃と、受入町の2日間の供給支援を得ます。','Seal two supplies and travel the designated road to a neighboring region. Handover within 48 hours earns a fee and two days of relief at the receiving market.','そざいを 2こ つみ、きめられた かいどうで べつの ちいきへ。48じかん いないに とどけると おかねと いちばの 2にちかんの しえん。'])}</p>
  {active&&<article className="sa-public-project" data-relief-carrying>
   <b>{t(townAt(active.origin).name)} → {t(townAt(active.plan.destination).name)}</b>
   <p>{t(GOODS[active.plan.good].name)} ×2 · {active.plan.pay} G / XP +{active.plan.xp}</p>
   <small>{t(['期限まで','Time left','きげんまで'])} {Math.max(0,active.record.loadedAt+48-s.time)}h · {active.record.arrivedAt===undefined?t(['指定の街道を通ってください','Use the designated road','きめられた かいどうを とおってね']):t(['街道通過確認済み','Road journey recorded','かいどう つうかずみ'])}</small>
   {receipt.here&&(resident.id!==broker.id?<button type="button" data-relief-receiver-visit onClick={()=>pick(broker.id)}>{t(['受入担当へ','Meet the receiving broker','うけいれ たんとうへ'])} · {t(broker.name)}</button>:<button type="button" data-relief-receive disabled={!receipt.canReceive} onClick={()=>send({type:'public-project',kind:active.project.kind,id:resident.id,operation:'relief-receive',origin:active.key,revision:s.revision})}>{t(['荷渡し（1時間）','Hand over consignment (1 hour)','にわたし（1じかん）'])}</button>)}
   {receipt.here&&!receipt.canReceive&&<small>{t(['街道通過の記録と担当者の勤務時間が必要です。','A recorded road journey and the broker’s working hours are required.','かいどうの きろくと たんとうしゃの しごとじかんが ひつよう。'])}</small>}
  </article>}
  {offer&&project&&<article className="sa-public-project" data-relief-offer>
   {offer.plan?<><b>{t(offer.nextDay!==null&&dayAt(s.time)<offer.nextDay?['次の行先','Next destination','つぎの いきさき']:['今回の行先','Destination','こんかいの いきさき'])}：{t(townAt(offer.plan.destination).name)} · {t(DIRECTIONS[offer.plan.direction])}</b>
    <small data-relief-good={offer.plan.good}>{t(GOODS[offer.plan.good].name)} {s.goods[offer.plan.good]}/2 · {t(['受取運賃','Handover fee','うけとり うんちん'])} {offer.plan.pay} G</small>
    {last&&project.relief?.deliveredAt!==undefined&&<small data-relief-last>{t(['前回納入','Last handover','ぜんかい のうにゅう'])}：{t(townAt(last.destination).name)} · {t([String(dayAt(project.relief.deliveredAt))+'日目','Day '+String(dayAt(project.relief.deliveredAt)),String(dayAt(project.relief.deliveredAt))+'にちめ'])} · +{last.pay} G</small>}
    <small data-relief-next={offer.nextDay??0}>{offer.nextDay!==null&&dayAt(s.time)<offer.nextDay?t(['次回受付日','Next loading day','つぎの うけつけび'])+' '+offer.nextDay:t(['受付開始','Loading available','うけつけ かいし'])} · {t(['町1つにつき7日間隔','Seven-day interval per origin','まちごとに 7にちかんかく'])}</small>
    {steward&&resident.id!==steward.id?<button type="button" data-relief-steward-visit onClick={()=>pick(steward.id)}>{t(['発送担当へ','Meet the sending steward','はっそう たんとうへ'])} · {t(steward.name)}</button>:<button type="button" data-relief-load disabled={!offer.canLoad} data-relief-direction={offer.plan.direction} onClick={()=>send({type:'public-project',kind:project.kind,id:resident.id,operation:'relief-load',revision:s.revision})}>{t(['封入して発送（1時間）','Seal and load (1 hour)','ふうにゅうして はっそう（1じかん）'])}</button>}
    <small>{offer.busy?t(['運搬中の荷物があるため開始できません。','Finish your active consignment first.','うんぱんちゅうの にもつが あるよ。']):offer.relief&&offer.relief.deliveredAt===undefined&&s.defeats!==offer.relief.defeats?t(['前回は敗北で運搬中断。封入資材は戻りません。','The previous consignment was interrupted by defeat; supplies are lost.','ぜんかいは まけて うんぱん ちゅうだん。そざいは もどらない。']):offer.relief&&offer.relief.deliveredAt===undefined&&s.time>offer.relief.loadedAt+48?t(['前回は期限切れ。封入資材は戻りません。','Previous consignment expired; sealed supplies are lost.','ぜんかいは きげんぎれ。そざいは もどらない。']):offer.nextDay!==null&&dayAt(s.time)<offer.nextDay?t(['次の受付日まで待ちましょう。','Wait for the next loading day.','つぎの うけつけびまで まとう。']):!offer.affordable?t(['資材が不足しています。','Missing supplies.','そざいが たりない。']):t(['発送は担当者の仕事中、親しさ2以上。','Load during the steward’s work shift at Trust 2 or above.','たんとうしゃの しごとちゅう、したしさ 2いじょう。'])}</small>
   </>:<small>{t(['周囲に異なる地域の供給先はありません。','No neighboring region needs this consignment.','まわりに ちがう ちいきの おとどけさきが ないよ。'])}</small>}
  </article>}
  {stock.map(({key,origin,plan,record})=><article key={key} className="sa-civic-ledger" data-relief-stock={plan.good}><b>{t(['受入支援中','Relief supplies active','うけいれ しえんちゅう'])} · {t(townAt(origin).name)}</b><small>{t(GOODS[plan.good].name)} · {t(['市場で最大1 G引き','Up to 1 G off at this market','いちばで さいだい 1 G やすい'])} · {t([String(dayAt(record.deliveredAt!)+1)+'日まで','Through day '+String(dayAt(record.deliveredAt!)+1),String(dayAt(record.deliveredAt!)+1)+'にちまで'])}</small></article>)}
 </section>
}
