import {validPublicProject,type PublicProjectRecord} from './publicWorks'
// Shared public exchange, independent of one-time personal wishes and commissions.
// A town earns its workshop with repeated contributions from different professions;
// earned vouchers may be redeemed through any reachable participating local.
import type {Good,ResidentRole,Text} from './content'
import {GOODS} from './content'
import {advance,note,spendGoods,type Adventure} from './state'
import {addressKey,dayAt,residentsAt,residentRoutine,type Address,type Resident} from './world'

export type CommunityCoopRecord = {days:number;lastSupport:number;members:string[];issued:number;redeemed:number;lastRedeem?:number;publicProject?:PublicProjectRecord}
export type CommunityCoops = Record<string,CommunityCoopRecord>
export type CoopOperation = 'work'|'donate'|'exchange'
export type CoopAction = {type:'community-coop';id:string;operation:CoopOperation;revision:number}
export const COOP_TARGET_DAYS=3, COOP_TARGET_MEMBERS=2, COOP_CAP=6, COOP_COST=2
export const COOP_ROLES:Record<ResidentRole,{name:Text;work:Text;donate:Good;reward:Good}>={
 host:{name:['共同食卓','Community table','きょうどう しょくたく'],work:['食卓の準備','Prepare shared tables','しょくたくの じゅんび'],donate:'grain',reward:'ration'},
 broker:{name:['みんなの交換棚','Public exchange shelf','みんなの こうかんだな'],work:['交換棚の整理','Sort exchange goods','こうかんだなの せいり'],donate:'berry',reward:'thread'},
 smith:{name:['共同修理台','Public repair bench','きょうどう しゅうりだい'],work:['修理台の整備','Maintain workbenches','しゅうりだいの せいび'],donate:'timber',reward:'ore'},
 keeper:{name:['旅人の備え箱','Wayfarers’ supply chest','たびびとの そなえばこ'],work:['道具の点検','Check shared equipment','どうぐの てんけん'],donate:'herb',reward:'fieldKit'},
 reader:{name:['町の読書灯','Public reading room','まちの どくしょとう'],work:['記録の整理','Organize shared records','きろくの せいり'],donate:'thread',reward:'lantern'},
 grower:{name:['共同の苗床','Community nursery','きょうどうの なえどこ'],work:['苗床の手入れ','Tend the seedbeds','なえどこの ていれ'],donate:'seed',reward:'vegetable'},
}
export function coopCredits(r:CommunityCoopRecord|undefined){return r?r.issued-r.redeemed*COOP_COST:0}
export function coopOpen(r:CommunityCoopRecord|undefined){return !!r&&r.days>=COOP_TARGET_DAYS&&r.members.length>=COOP_TARGET_MEMBERS}
export const coopRecord=(s:Adventure)=>s.communityCoops?.[addressKey(s.location)]
export function coopAvailability(s:Adventure,resident:Resident){
 const record=coopRecord(s),credits=coopCredits(record),day=dayAt(s.time),role=COOP_ROLES[resident.role],routine=residentRoutine(resident,s.time)
 const local=residentsAt(s.location).some(person=>person.id===resident.id)&&!s.followers.includes(resident.id)
 const trusted=(s.friends[resident.id]?.trust??0)>=2
 const allowed=local&&trusted&&!s.delve&&routine.present
 const member=!!record?.members.includes(resident.id)
 const roomForCredit=credits<COOP_CAP
 const support=allowed&&routine.working&&record?.lastSupport!==day&&(roomForCredit||!member)
 return {record,credits,role,day,local,trusted,routine,roomForCredit,unlocked:coopOpen(record),support,
 work:support&&s.focus>=2,donate:support&&s.goods[role.donate]>=1,
 exchange:allowed&&!routine.working&&coopOpen(record)&&credits>=COOP_COST&&record?.lastRedeem!==day}
}
export function applyCommunityCoop(s:Adventure,action:CoopAction):boolean{
 if(action.revision!==s.revision||s.delve)return false
 const person=residentsAt(s.location).find(r=>r.id===action.id)
 if(!person)return false
 const view=coopAvailability(s,person),key=addressKey(s.location),spec=view.role
 if(action.operation==='exchange'){
  if(!view.exchange||!view.record)return false
  view.record.redeemed++;view.record.lastRedeem=view.day
  s.goods[spec.reward]++
  advance(s,1)
  note(s,[person.name[0]+'と共同施設の券2枚を使い、'+GOODS[spec.reward].name[0]+'を受け取った。', 'Exchanged two community vouchers with '+person.name[1]+' for '+GOODS[spec.reward].name[1]+'.',(person.name[2]??person.name[0])+'と きょうどうしせつの けんを 2まい つかい、'+((GOODS[spec.reward].name as Text)[2]??GOODS[spec.reward].name[0])+'を うけとった。'],'good')
  return true
 }
 if(action.operation==='work'){
  if(!view.work)return false
  s.focus-=2
 }else if(action.operation==='donate'){
  if(!view.donate||!spendGoods(s,{[spec.donate]:1}))return false
 }else return false
 const store=s.communityCoops??={};s.communityCoops=store
 const record=store[key]??={days:0,lastSupport:0,members:[],issued:0,redeemed:0}
 const wasOpen=coopOpen(record)
 record.days++;record.lastSupport=view.day
 if(!record.members.includes(person.id))record.members.push(person.id)
 if(view.roomForCredit)record.issued++
 advance(s,action.operation==='work'?2:1)
 note(s,[person.name[0]+'と'+spec.name[0]+'を支えた。'+(view.roomForCredit?'互助券+1。':'券は満杯。'),'Supported the '+spec.name[1]+' with '+person.name[1]+(view.roomForCredit?'. Community voucher +1.':'. Voucher pouch is full.'),(person.name[2]??person.name[0])+'と '+(spec.name[2]??spec.name[0])+'を ささえた。'+(view.roomForCredit?'ごじょけん +1。':'けんは いっぱい。')],'good')
 if(!wasOpen&&coopOpen(record))note(s,['町の互助施設が開いた。休憩中の住民と互助券を使える。','The town’s mutual-aid facilities are open. Exchange vouchers with residents on a break.','まちの ごじょしせつが ひらいた。きゅうけいちゅうの じゅうみんと ごじょけんを つかえる。'],'good')
 return true
}
export function validCommunityCoops(value:unknown,known:Record<string,Address>,time:number,defeats?:number){
 if(value===undefined)return true
 if(!value||typeof value!=='object'||Array.isArray(value))return false
 const maxDay=dayAt(time)
 const int=(n:unknown,min:number,max:number)=>typeof n==='number'&&Number.isSafeInteger(n)&&n>=min&&n<=max
 let carrying=0
 return Object.entries(value).every(([key,row])=>{
  const address=Object.hasOwn(known,key)?known[key]:undefined
  if(!address||addressKey(address)!==key||!row||typeof row!=='object'||Array.isArray(row))return false
  const r=row as CommunityCoopRecord,people=new Set(residentsAt(address).map(p=>p.id))
  const relief=r.publicProject?.relief
  if(relief&&defeats!==undefined){
   if(!int(relief.defeats,0,defeats))return false
   if(relief.defeats===defeats&&relief.deliveredAt===undefined&&time<=relief.loadedAt+48&&++carrying>1)return false
  }
  return int(r.days,1,maxDay)&&int(r.lastSupport,r.days,maxDay)&&Array.isArray(r.members)&&r.members.length>=1&&r.members.length<=Math.min(r.days,people.size)&&new Set(r.members).size===r.members.length&&r.members.every(id=>people.has(id))
   &&int(r.issued,1,r.days)&&int(r.redeemed,0,Math.floor(r.issued/COOP_COST))&&int(coopCredits(r),0,COOP_CAP)
   &&(r.redeemed===0?r.lastRedeem===undefined:coopOpen(r)&&int(r.lastRedeem!,1,maxDay))
   &&validPublicProject(r.publicProject,r,address,time,known)
 })
}
