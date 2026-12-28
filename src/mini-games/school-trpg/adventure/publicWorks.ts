// One civic investment per town, funded by the player after the local cooperative opens.
// Benefits are applied to real market quotes, never to vendor sale income.
import {GOODS,type Good,type Goods,type ResidentRole,type Text} from './content'
import {coopOpen,type CommunityCoopRecord} from './communityCoop'
import {advance,note,spendGoods,type Adventure} from './state'
import {addressKey,dayAt,residentsAt,residentRoutine,type Address,type Resident} from './world'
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
export type PublicProjectRecord={kind:PublicProjectId;stages:Array<{at:number;resident:string}>;openedAt?:number}
export type PublicProjectAction={type:'public-project';id:string;kind:PublicProjectId;operation:'fund'|'open';revision:number}
const spec=(kind:PublicProjectId):Project=>PUBLIC_PROJECTS[kind]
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
export function applyPublicProject(s:Adventure,a:PublicProjectAction){
 if(a.revision!==s.revision||!Object.hasOwn(PUBLIC_PROJECTS,a.kind)||s.delve)return false
 const resident=residentsAt(s.location).find(r=>r.id===a.id)
 if(!resident)return false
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
export function validPublicProject(value:unknown,coop:CommunityCoopRecord,address:Address,time:number){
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
 if(r.openedAt===undefined)return true
 const steward=people.find(p=>p.role===plan.steward)!
 return r.stages.length===plan.stages.length&&validAt(r.openedAt)&&dayAt(r.openedAt)>dayAt(r.stages.at(-1)!.at)&&residentRoutine(steward,r.openedAt).present&&!residentRoutine(steward,r.openedAt).working
}
