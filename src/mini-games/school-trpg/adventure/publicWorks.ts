// One civic investment per town, funded by the player after the local cooperative opens.
// Benefits are applied to real market quotes, never to vendor sale income.
import {applyCivicRoad,validCivicRoad,type CivicRoadRecord} from './civicRoad'
import {validWarehouse,type WarehouseRecord} from './townWarehouse'
import {validTourism,type TourismRecord} from './townTourism'
import {BIOMES,GOODS,type Good,type Goods,type ResidentRole,type Text} from './content'
import {applyCivicService,validCivicService,type CivicServiceId,type CivicServiceRecord} from './civicService'
import {coopOpen,type CommunityCoopRecord} from './communityCoop'
import {advance,awardExperience,note,spendGoods,type Adventure} from './state'
import {addressKey,atOffset,dayAt,hash,residentsAt,residentRoutine,sameAddress,townAt,type Address,type Resident} from './world'
type Stage={role:ResidentRole;name:Text;gold:number;goods:Partial<Goods>}
type Project={name:Text;description:Text;benefit:readonly Good[];stages:readonly Stage[];steward:ResidentRole}
export const PUBLIC_PROJECTS = {
 pantry:{
  name:['共同食料庫','Community food store','きょうどう しょくりょうこ'],
  description:['町の食材をまとめて保存し、日々の食事と旅の弁当を安定供給する。','Store food together for a reliable supply of daily meals and travel provisions.','まちの しょくざいを ほぞんし、ごはんと たびの おべんとうを とどける。'],
  benefit:['grain','vegetable','fish','ration'],
  steward:'host',stages:[
   {role:'broker',name:['土地と帳簿の手配','Arrange space and ledger','とちと ちょうぼの てはい'],gold:12,goods:{timber:2}},
   {role:'grower',name:['食材と保存棚','Produce and storage shelves','しょくざいと ほぞんだな'],gold:0,goods:{grain:3,vegetable:2}},
   {role:'host',name:['配給所の仕上げ','Finish the distribution counter','はいきゅうじょの しあげ'],gold:0,goods:{ration:2,egg:1}},
  ]
 },
 workshop:{
  name:['公共補修工房','Public repair workshop','こうきょう ほしゅうこうぼう'],
  description:['旅の道具や建築資材の補修・調達を住民と共同で行う。','Coordinate repairs and reliable building and travel supplies with the town.','たびの どうぐや けんちくざいりょうを まちの ひとと ていれする。'],
  benefit:['timber','ore','lantern','fieldKit'],
  steward:'smith',stages:[
   {role:'broker',name:['土地と共同購入の手配','Arrange space and bulk purchasing','とちと きょうどうこうにゅうの てはい'],gold:12,goods:{timber:2}},
   {role:'keeper',name:['道具と照明を設置','Set up tools and lighting','どうぐと しょうめいを せっち'],gold:0,goods:{lantern:2,fieldKit:1}},
   {role:'smith',name:['補修台の組み立て','Assemble the repair benches','ほしゅうだいの くみたて'],gold:0,goods:{ore:3,timber:2}},
  ]
 }
} satisfies Record<string,Project>
export type PublicProjectId=keyof typeof PUBLIC_PROJECTS
export const PUBLIC_PROJECT_IDS=Object.keys(PUBLIC_PROJECTS) as PublicProjectId[]
export const PUBLIC_SUPPLY_SAVING=2
export type PublicProjectRecord={kind:PublicProjectId;stages:Array<{at:number;resident:string}>;openedAt?:number;order?:{lastAt:number;fulfilled:number};relief?:CivicReliefRecord;service?:CivicServiceRecord;tourism?:TourismRecord;warehouse?:WarehouseRecord;road?:CivicRoadRecord}
type SupplyOrder={title:Text;goods:Partial<Goods>}
export const PUBLIC_ORDERS:Record<PublicProjectId,readonly [SupplyOrder,SupplyOrder]>={
 pantry:[
  {title:['共同食卓の食材便','Community table provisions','きょうどう しょくたくの しょくざいびん'],goods:{grain:2,vegetable:1}},
  {title:['旅の保存食便','Travel provisions delivery','たびの ほぞんしょくびん'],goods:{fish:2,egg:1}}
 ],
 workshop:[
  {title:['建築補修用の資材便','Building repair supplies','けんちく ほしゅうの しざいびん'],goods:{timber:2,ore:1}},
  {title:['道具修理用の資材便','Tool repair supplies','どうぐ しゅうりの しざいびん'],goods:{thread:1,ore:2}}
 ]
}
const ORDER_INTERVAL=7,ORDER_PREMIUM=3,ORDER_XP=3
type Quote=(s:Adventure,good:Good,sell:boolean)=>number
export function publicOrderView(s:Adventure,resident:Resident,kind:PublicProjectId,quote:Quote){
 const record=publicProject(s),plan=spec(kind),orders=PUBLIC_ORDERS[kind],fulfilled=record?.kind===kind?(record.order?.fulfilled??0):0
 const current=orders[fulfilled%2],next=orders[(fulfilled+1)%2],day=dayAt(s.time)
 const opening=record?.kind===kind?record.openedAt:undefined
 const availableDay=opening===undefined?null:record?.order?dayAt(record.order.lastAt)+ORDER_INTERVAL:dayAt(opening)+1
 const values=Object.entries(current.goods) as [Good,number][]
 const buy=values.reduce((n,[g,q])=>n+quote(s,g,false)*q,0),sell=values.reduce((n,[g,q])=>n+quote(s,g,true)*q,0)
 // A paid local commission always covers no more than the actual discounted purchase total minus one.
 // Never pay a premium beyond the ordinary sell total +3 G. Market prices may vary independently each day.
 const pay=Math.min(sell+ORDER_PREMIUM,buy-1),premium=pay-sell
 const local=residentsAt(s.location).some(r=>r.id===resident.id)&&!s.followers.includes(resident.id)
 const routine=residentRoutine(resident,s.time),trusted=(s.friends[resident.id]?.trust??0)>=2
 const affordable=values.every(([g,n])=>s.goods[g]>=n)
 const ready=availableDay!==null&&day>=availableDay
 return {record,plan,current,next,fulfilled,availableDay,ready,pay,premium,buy,sell,xp:ORDER_XP,local,trusted,routine,affordable,
  canDeliver:!s.delve&&local&&trusted&&resident.role===plan.steward&&routine.working&&ready&&affordable}
}
export type PublicProjectAction={type:'public-project';id:string;kind:PublicProjectId;operation:'fund'|'open'|'deliver'|'relief-load'|'relief-receive'|'service-install'|'service-renew'|'road-maintain';direction?:number;revision:number;origin?:string;service?:CivicServiceId}
const spec=(kind:PublicProjectId):Project=>PUBLIC_PROJECTS[kind]
// Inter-town civic relief: a municipal project sends sealed supplies to a nearby
// unlike region. No money is received until the actual road leg and handover.
export type CivicReliefRecord={loadedAt:number;direction:number;defeats:number;arrivedAt?:number;deliveredAt?:number}
const RELIEF_INTERVAL=7,RELIEF_WINDOW=48,RELIEF_DAYS=2,RELIEF_XP=4
export function civicReliefPlan(origin:Address,kind:PublicProjectId,day:number){
 const local=BIOMES[townAt(origin).biome].local
 const good:Good=kind==='pantry'?(local==='fish'?'fish':'grain'):(local==='ore'?'ore':local==='thread'?'thread':'timber')
 const choices=[0,1,2,3].map(direction=>({direction,destination:atOffset(origin,direction)})).filter(({destination})=>Number.isSafeInteger(destination.x)&&Number.isSafeInteger(destination.y)&&townAt(destination).biome!==townAt(origin).biome&&BIOMES[townAt(destination).biome].local!==good)
 if(!choices.length)return null
 const route=choices[hash(addressKey(origin)+'/civic-relief/'+Math.floor((day-1)/RELIEF_INTERVAL))%choices.length]
 return {...route,good,pay:GOODS[good].price*2+3,xp:RELIEF_XP}
}
function reliefRecords(s:Adventure){
 return Object.entries(s.communityCoops??{}).flatMap(([key,row])=>{
  const origin=s.knownTowns[key],project=row.publicProject,record=project?.relief
  if(!origin||!project||!record)return []
  const plan=civicReliefPlan(origin,project.kind,dayAt(record.loadedAt))
  return plan?[{key,origin,project,record,plan}]:[]
 })
}
const activeRelief=(s:Adventure,r:CivicReliefRecord)=>r.deliveredAt===undefined&&s.time<=r.loadedAt+RELIEF_WINDOW&&s.defeats===r.defeats&&s.fallenAt===null
export function currentCivicRelief(s:Adventure){return reliefRecords(s).find(row=>activeRelief(s,row.record))}
export function civicReliefOffer(s:Adventure,resident:Resident,kind:PublicProjectId){
 const record=publicProject(s),relief=record?.relief,day=dayAt(s.time)
 const compatible=record?.kind===kind&&record.openedAt!==undefined
 const nextDay=compatible?relief?dayAt(relief.loadedAt)+RELIEF_INTERVAL:dayAt(record.openedAt!)+1:null
 const plan=civicReliefPlan(s.location,kind,Math.max(day,nextDay??day))
 const routine=residentRoutine(resident,s.time),local=residentsAt(s.location).some(r=>r.id===resident.id)&&!s.followers.includes(resident.id)
 const trusted=(s.friends[resident.id]?.trust??0)>=2
 const busy=Boolean(currentCivicRelief(s))
 const affordable=!!plan&&s.goods[plan.good]>=2
 return {plan,nextDay,relief,busy,local,trusted,routine,affordable,canLoad:!s.delve&&s.fallenAt===null&&!!plan&&nextDay!==null&&day>=nextDay&&!busy&&compatible&&local&&trusted&&resident.role===spec(kind).steward&&routine.working&&affordable}
}
export function civicReliefHandover(s:Adventure,resident:Resident){
 const active=currentCivicRelief(s),here=!!active&&sameAddress(active.plan.destination,s.location)
 const local=residentsAt(s.location).some(r=>r.id===resident.id)&&!s.followers.includes(resident.id)
 return {active,here,canReceive:!!active&&here&&active.record.arrivedAt!==undefined&&s.time>=active.record.arrivedAt&&s.time+1<=active.record.loadedAt+RELIEF_WINDOW&&!s.delve&&local&&resident.role==='broker'&&residentRoutine(resident,s.time).working}
}
export function markCivicReliefRoad(s:Adventure,from:Address,to:Address){
 const active=currentCivicRelief(s)
 if(active&&active.record.arrivedAt===undefined&&sameAddress(from,active.origin)&&sameAddress(to,active.plan.destination))active.record.arrivedAt=s.time
}
export function civicReliefStock(s:Adventure,good?:Good){
 return reliefRecords(s).filter(({plan,record})=>record.deliveredAt!==undefined&&s.time>=record.deliveredAt&&dayAt(s.time)<dayAt(record.deliveredAt)+RELIEF_DAYS&&sameAddress(s.location,plan.destination)&&(!good||plan.good===good))
}
export const publicReliefSaving=(s:Adventure,good:Good,buy:number,sell:number)=>civicReliefStock(s,good).length?Math.max(0,Math.min(1,buy-sell-1,buy-2)):0

export const publicProject=(s:Adventure)=>s.communityCoops?.[addressKey(s.location)]?.publicProject
/** Actual savings are capped to preserve the vendor's existing sell price and no same-day arbitrage. */
export function publicSupplySaving(s:Adventure,good:Good,normalBuy:number,normalSell:number){
 const project=publicProject(s)
 if(project?.openedAt===undefined||!spec(project.kind).benefit.includes(good))return 0
 return Math.max(0,Math.min(PUBLIC_SUPPLY_SAVING,normalBuy-normalSell-1,normalBuy-2))
}
export function publicProjectView(s:Adventure,resident:Resident,kind:PublicProjectId){
 const coop=s.communityCoops?.[addressKey(s.location)],record=coop?.publicProject
 const plan=spec(kind),count=record?.stages.length??0,stage=plan.stages[count]
 const status=residentRoutine(resident,s.time)
 const local=residentsAt(s.location).some(r=>r.id===resident.id)&&!s.followers.includes(resident.id)
 const trusted=(s.friends[resident.id]?.trust??0)>=2
 const compatible=!record||record.kind===kind
 const allowed=!s.delve&&coopOpen(coop)&&compatible&&local&&trusted&&status.present&&record?.openedAt===undefined
 const last=record?.stages.at(-1),nextDay=!last||dayAt(s.time)>dayAt(last.at)
 const affordable=!!stage&&s.gold>=stage.gold&&Object.entries(stage.goods).every(([good,n])=>s.goods[good as Good]>=n)
 return {coop,record,plan,count,stage,status,local,trusted,compatible,allowed,nextDay,affordable,
  requiredRole:stage?.role??plan.steward,
  canFund:allowed&&nextDay&&!!stage&&status.working&&resident.role===stage.role&&affordable,
  canOpen:allowed&&nextDay&&!!record&&!stage&&!status.working&&resident.role===plan.steward}
}
export function applyPublicProject(s:Adventure,a:PublicProjectAction,quote:Quote){
 if(a.revision!==s.revision||!Object.hasOwn(PUBLIC_PROJECTS,a.kind)||s.delve)return false
 const resident=residentsAt(s.location).find(r=>r.id===a.id)
 if(!resident)return false
 if(a.operation==='road-maintain')return publicProject(s)?.kind===a.kind&&a.direction!==undefined&&applyCivicRoad(s,resident,a.direction)
 if(a.operation==='service-install'||a.operation==='service-renew')return a.service!==undefined&&applyCivicService(s,a.kind,a.service,a.operation,resident)
 if(a.operation==='relief-load'){
  const v=civicReliefOffer(s,resident,a.kind),project=publicProject(s)
  if(!v.canLoad||!v.plan||!project||!spendGoods(s,{[v.plan.good]:2}))return false
  project.relief={loadedAt:s.time,direction:v.plan.direction,defeats:s.defeats}
  advance(s,1)
  const target=townAt(v.plan.destination).name
  note(s,['地域互助便を積み込んだ。'+target[0]+'へ48時間以内に届けよう。','Loaded the civic relief consignment. Deliver to '+target[1]+' within 48 hours.','ちいき ごじょびんを つみこんだ。'+(target[2]??target[0])+'へ 48じかん いないに とどけよう。'],'good')
  return true
 }
 if(a.operation==='relief-receive'){
  const v=civicReliefHandover(s,resident),active=v.active
  if(!v.canReceive||!active||active.key!==a.origin||active.project.kind!==a.kind)return false
  active.record.deliveredAt=s.time
  s.gold+=active.plan.pay;awardExperience(s,active.plan.xp);advance(s,1)
  note(s,['地域互助便を完納。'+active.plan.pay+' G。受入町の対象物資は2日間安くなる。','Civic relief received. '+active.plan.pay+' G. The receiving market has two days of supply relief.','ちいき ごじょびんを とどけた。'+active.plan.pay+' G。うけいれの まちは 2にちかん ぶっしが やすくなる。'],'good')
  return true
 }
 if(a.operation==='deliver'){
  const v=publicOrderView(s,resident,a.kind,quote)
  if(!v.canDeliver||!v.record||v.record.kind!==a.kind||!spendGoods(s,v.current.goods))return false
  v.record.order={lastAt:s.time,fulfilled:v.fulfilled+1}
  s.gold+=v.pay;awardExperience(s,v.xp);advance(s,2)
  note(s,[v.current.title[0]+'を納入した。'+v.pay+' G と XP '+v.xp+' を獲得。','Delivered '+v.current.title[1]+'. Earned '+v.pay+' G and '+v.xp+' XP.',v.current.title[2]+'を のうにゅうした。'+v.pay+' G と XP '+v.xp+' を えた。'],'good')
  return true
 }
 const v=publicProjectView(s,resident,a.kind)
 if(a.operation==='fund'){
  if(!v.canFund||!v.stage||!v.coop||!spendGoods(s,v.stage.goods))return false
  s.gold-=v.stage.gold
  const r=v.coop.publicProject??={kind:a.kind,stages:[]}
  r.stages.push({at:s.time,resident:resident.id})
  advance(s,2)
  note(s,[v.plan.name[0]+'：'+v.stage.name[0]+'を'+resident.name[0]+'と終えた。',v.plan.name[1]+': completed '+v.stage.name[1]+' with '+resident.name[1]+'.',(v.plan.name[2]??v.plan.name[0])+'：'+(v.stage.name[2]??v.stage.name[0])+'を '+(resident.name[2]??resident.name[0])+'と おえた。'],'good')
  return true
 }
 if(a.operation==='open'&&v.canOpen&&v.record){
  v.record.openedAt=s.time
  advance(s,1)
  note(s,[v.plan.name[0]+'が開いた！ この町の対象品の購入が最大2 G安くなる。',v.plan.name[1]+' opens! Eligible purchases in this town cost up to 2 G less.',(v.plan.name[2]??v.plan.name[0])+'が ひらいた！ このまちの たいしょうひんが さいだい2 G やすくなる。'],'good')
  return true
 }
 return false
}
export function validPublicProject(value:unknown,coop:CommunityCoopRecord,address:Address,time:number,known?:Record<string,Address>){
 if(value===undefined)return true
 if(!coopOpen(coop)||!value||typeof value!=='object'||Array.isArray(value))return false
 const r=value as PublicProjectRecord
 if(!Object.hasOwn(PUBLIC_PROJECTS,r.kind))return false
 const plan=spec(r.kind),people=residentsAt(address)
 if(!Array.isArray(r.stages)||r.stages.length<1||r.stages.length>plan.stages.length)return false
 const validAt=(at:unknown):at is number=>typeof at==='number'&&Number.isSafeInteger(at)&&at>=0&&at<=time
 for(let i=0;i<r.stages.length;i++){
  const row=r.stages[i]
  if(!row||!validAt(row.at)||dayAt(row.at)<3||i>0&&dayAt(row.at)<=dayAt(r.stages[i-1].at))return false
  const person=people.find(p=>p.id===row.resident)
  if(!person||person.role!==plan.stages[i].role||!residentRoutine(person,row.at).working)return false
 }
 if(r.openedAt===undefined)return r.order===undefined&&r.relief===undefined&&r.service===undefined&&r.tourism===undefined&&r.warehouse===undefined&&r.road===undefined
 const steward=people.find(p=>p.role===plan.steward)!
 if(!(r.stages.length===plan.stages.length&&validAt(r.openedAt)&&dayAt(r.openedAt)>dayAt(r.stages.at(-1)!.at)&&residentRoutine(steward,r.openedAt).present&&!residentRoutine(steward,r.openedAt).working))return false
 if(!validCivicRoad(r.road,address,r.openedAt,time)||!validCivicService(r.service,address,r.openedAt,time)||!validTourism(r.tourism,address,r.openedAt,time)||!validWarehouse(r.warehouse,address,r.kind,r.openedAt,time))return false
 if(r.order!==undefined){
  const o=r.order
  if(!o||typeof o!=='object'||Array.isArray(o)||!Object.keys(o).every(k=>k==='lastAt'||k==='fulfilled')||!validAt(o.lastAt)||!residentRoutine(steward,o.lastAt).working||!Number.isSafeInteger(o.fulfilled)||o.fulfilled<1||dayAt(o.lastAt)<dayAt(r.openedAt)+1+(o.fulfilled-1)*ORDER_INTERVAL)return false
 }
 if(r.relief!==undefined){
  const f=r.relief
  if(!f||typeof f!=='object'||Array.isArray(f)||!Object.keys(f).every(k=>['loadedAt','direction','defeats','arrivedAt','deliveredAt'].includes(k))||!validAt(f.loadedAt)||f.loadedAt>=time||dayAt(f.loadedAt)<=dayAt(r.openedAt)||!residentRoutine(steward,f.loadedAt).working||!Number.isSafeInteger(f.defeats)||f.defeats<0)return false
  const plan=civicReliefPlan(address,r.kind,dayAt(f.loadedAt))
  if(!plan||plan.direction!==f.direction)return false
  if(f.arrivedAt!==undefined&&(!validAt(f.arrivedAt)||f.arrivedAt<f.loadedAt+2||f.arrivedAt>f.loadedAt+RELIEF_WINDOW||known&&!Object.hasOwn(known,addressKey(plan.destination))))return false
  if(f.deliveredAt!==undefined){
   if(f.arrivedAt===undefined||!validAt(f.deliveredAt)||f.deliveredAt<f.arrivedAt||f.deliveredAt+1>time||f.deliveredAt+1>f.loadedAt+RELIEF_WINDOW)return false
   const receiver=residentsAt(plan.destination).find(p=>p.role==='broker')!
   if(!residentRoutine(receiver,f.deliveredAt).working)return false
  }
 }
 return true
}
