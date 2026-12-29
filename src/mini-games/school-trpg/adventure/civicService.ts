import {GOODS,type Biome,type Good,type Goods,type ResidentRole,type Text} from './content'
import type {PublicProjectId} from './publicWorks'
import {advance,note,spendGoods,type Adventure} from './state'
import {addressKey,dayAt,residentsAt,residentRoutine,townAt,type Address,type Resident} from './world'

// Optional civic operation. The player pays the real costs up front; there are
// no automatic charges, debt, or income for mere passage of time.
type ServiceSpec={name:Text;description:Text;role:ResidentRole;gold:number;goods:Partial<Goods>;renewGold:number;base:number;discount:number;quota:number}
export const CIVIC_SERVICES={
 meal:{name:['食堂の共同運営','Community dining service','しょくどうの きょうどう うんえい'],
  description:['食堂の設備を整え、温かな食事を安く利用できる。','Equip the communal kitchen and enjoy hot meals at a lower fee.','しょくどうを ととのえて、あたたかい ごはんが やすくなる。'],
  role:'host',gold:12,goods:{timber:1,grain:2},renewGold:4,base:5,discount:2,quota:5},
 lodging:{name:['宿泊施設の共同整備','Community lodging service','しゅくはくしせつの きょうどう せいび'],
  description:['宿の補修や寝具の整備を支え、宿泊料金を安くする。','Support repairs and bedding at the inn for a lower room fee.','やどを ていれして、とまりの おかねが やすくなる。'],
  role:'smith',gold:15,goods:{timber:2,ore:1},renewGold:4,base:7,discount:3,quota:4}
} satisfies Record<string,ServiceSpec>
export type CivicServiceId=keyof typeof CIVIC_SERVICES
export const CIVIC_SERVICE_IDS=Object.keys(CIVIC_SERVICES) as CivicServiceId[]
export const CIVIC_SERVICE_DAYS=7
const spec=(id:CivicServiceId):ServiceSpec=>CIVIC_SERVICES[id]
const regionalMaterials:Record<CivicServiceId,Record<Biome,Good>>={
 meal:{academy:'grain',grove:'herb',coast:'fish',alpine:'vegetable',ember:'grain',sky:'grain'},
 lodging:{academy:'timber',grove:'timber',coast:'timber',alpine:'ore',ember:'ore',sky:'thread'}
}
export type CivicServiceRecord={kind:CivicServiceId;installedAt:number;paidAt:number;renewals:number;uses:number;termUses:number;lastUseAt?:number}
export function civicMaintenanceMaterial(address:Address,kind:CivicServiceId){return regionalMaterials[kind][townAt(address).biome]}
const localProject=(s:Adventure)=>s.communityCoops?.[addressKey(s.location)]?.publicProject
export function civicServiceRecord(s:Adventure){return localProject(s)?.service}
export function civicServiceSaving(s:Adventure,kind:CivicServiceId){
 const r=civicServiceRecord(s),plan=spec(kind)
 if(r?.kind!==kind||s.delve||s.fallenAt!==null||dayAt(s.time)>=dayAt(r.paidAt)+CIVIC_SERVICE_DAYS||r.termUses>=plan.quota||r.lastUseAt!==undefined&&dayAt(r.lastUseAt)===dayAt(s.time))return 0
 return plan.discount
}
export function useCivicService(s:Adventure,kind:CivicServiceId){
 const saving=civicServiceSaving(s,kind),r=civicServiceRecord(s)
 if(!saving||!r)return false
 r.uses++;r.termUses++;r.lastUseAt=s.time
 return true
}
export function civicServiceView(s:Adventure,resident:Resident,kind:CivicServiceId){
 const project=localProject(s),r=project?.service,plan=spec(kind),material=civicMaintenanceMaterial(s.location,kind),day=dayAt(s.time)
 const compatible=!r||r.kind===kind
 const installed=!!r&&compatible,until=installed?dayAt(r.paidAt)+CIVIC_SERVICE_DAYS:null
 const active=until!==null&&day<until,remaining=active?plan.quota-r!.termUses:0
 const local=residentsAt(s.location).some(p=>p.id===resident.id)&&!s.followers.includes(resident.id)
 const trusted=(s.friends[resident.id]?.trust??0)>=2,routine=residentRoutine(resident,s.time)
 const allowed=!s.delve&&s.fallenAt===null&&project?.openedAt!==undefined&&day>dayAt(project.openedAt)&&compatible&&local&&trusted&&resident.role===plan.role&&routine.working
 const cost=installed?plan.renewGold:plan.gold
 const goods:Partial<Goods>=installed?{[material]:1}:plan.goods
 const affordable=s.gold>=cost&&Object.entries(goods).every(([g,n])=>s.goods[g as Good]>=n)
 const materials:Partial<Goods>=installed&&r!.renewals>0?{...plan.goods,[material]:(plan.goods[material]??0)+r!.renewals}:plan.goods
 return {project,r,plan,kind,material,installed,active,remaining,until,compatible,local,trusted,routine,cost,goods,affordable,materials,
  canInstall:allowed&&!r&&affordable,canRenew:allowed&&installed&&!active&&affordable,
  expense:installed?plan.gold+r!.renewals*plan.renewGold:0,saved:installed?r!.uses*plan.discount:0,fees:installed?r!.uses*(plan.base-plan.discount):0,
  actualSaving:civicServiceSaving(s,kind)}
}
export function applyCivicService(s:Adventure,projectKind:PublicProjectId,kind:CivicServiceId,operation:'service-install'|'service-renew',resident:Resident){
 if(!Object.hasOwn(CIVIC_SERVICES,kind))return false
 const v=civicServiceView(s,resident,kind),project=v.project
 if(!project||project.kind!==projectKind||!(operation==='service-install'?v.canInstall:v.canRenew)||!spendGoods(s,v.goods))return false
 s.gold-=v.cost
 if(operation==='service-install'){
  project.service={kind,installedAt:s.time,paidAt:s.time,renewals:0,uses:0,termUses:0}
 }else if(v.r){
  v.r.paidAt=s.time;v.r.renewals++;v.r.termUses=0
 }else return false
 advance(s,operation==='service-install'?2:1)
 note(s,[v.plan.name[0]+(operation==='service-install'?'を整えた。':'を更新した。')+v.cost+' Gを支払い、7日間利用できる。',v.plan.name[1]+(operation==='service-install'?' established.':' renewed.')+' Paid '+v.cost+' G for seven days of service.',(v.plan.name[2]??v.plan.name[0])+(operation==='service-install'?'を ととのえた。':'を こうしんした。')+v.cost+' G はらい、7にちかん りようできる。'],'good')
 return true
}
export function validCivicService(value:unknown,address:Address,openedAt:number,time:number){
 if(value===undefined)return true
 if(!value||typeof value!=='object'||Array.isArray(value))return false
 const r=value as CivicServiceRecord
 if(!Object.hasOwn(CIVIC_SERVICES,r.kind)||!Object.keys(r).every(k=>['kind','installedAt','paidAt','renewals','uses','termUses','lastUseAt'].includes(k)))return false
 const p=spec(r.kind),worker=residentsAt(address).find(x=>x.role===p.role)!
 const int=(n:number,min:number,max:number)=>Number.isSafeInteger(n)&&n>=min&&n<=max
 if(!int(r.installedAt,openedAt+1,time-2)||!int(r.paidAt,r.installedAt,time-1)||dayAt(r.installedAt)<=dayAt(openedAt)||!residentRoutine(worker,r.installedAt).working||!residentRoutine(worker,r.paidAt).working)return false
 if(!int(r.renewals,0,Math.floor((dayAt(r.paidAt)-dayAt(r.installedAt))/CIVIC_SERVICE_DAYS))||(r.renewals===0)!==(r.paidAt===r.installedAt))return false
 if(!int(r.termUses,0,p.quota)||!int(r.uses,r.termUses,p.quota*(r.renewals+1))||r.uses-r.termUses>p.quota*r.renewals)return false
 if(!r.uses)return r.lastUseAt===undefined
 return r.lastUseAt!==undefined&&int(r.lastUseAt,r.installedAt+2,time-1)&&
   (r.termUses>0?r.lastUseAt>=r.paidAt+(r.renewals?1:2)&&dayAt(r.lastUseAt)<dayAt(r.paidAt)+CIVIC_SERVICE_DAYS&&r.termUses<=dayAt(r.lastUseAt)-dayAt(r.paidAt)+1:r.lastUseAt<r.paidAt)
}
