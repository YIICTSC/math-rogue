// Guided regional sightseeing. Visitors use the actual town square and market.
// Only one party every three days; a missed visit is never credited retrospectively.
import {GOODS,type Biome,type Good,type Goods,type Text} from './content'
import {advance,note,spendGoods,type Adventure} from './state'
import {addressKey,atOffset,dayAt,hourAt,hash,residentsAt,residentRoutine,townAt,type Address,type Resident} from './world'

export const TOURISM_SETUP=8, TOURISM_GUIDE_WAGE=2, TOURISM_INTERVAL=3, TOURISM_ARRIVAL=9, TOURISM_DEPARTURE=17
export const TOURISM_MATERIALS:Partial<Goods>={timber:1,thread:1}
export const TOURISM_REFRESHMENT:Good='grain'
const specialties:Record<Biome,Good>={academy:'thread',grove:'honey',coast:'lantern',alpine:'fieldKit',ember:'ore',sky:'berry'}
export type TourismReceipt={at:number;sale?:{at:number;price:number}}
export type TourismRecord={installedAt:number;visits:TourismReceipt[]}
export type TourismAction={type:'town-tourism';operation:'install'|'welcome'|'souvenir';revision:number;resident?:string;day?:number;quote?:number}
type Quote=(s:Adventure,good:Good,sell:boolean)=>number
const project=(s:Adventure)=>s.communityCoops?.[addressKey(s.location)]?.publicProject
export function tourismParty(address:Address,day:number){
 const neighbours=[0,1,2,3].map(dir=>atOffset(address,dir)).filter(a=>Number.isSafeInteger(a.x)&&Number.isSafeInteger(a.y))
 const different=neighbours.filter(a=>townAt(a).biome!==townAt(address).biome)
 const available=different.length?different:neighbours
 const seed=hash(addressKey(address)+'/tourism/'+day)
 const origin=available[seed%available.length]??address
 const count=2+(seed%2),fee=count*5
 return {origin,count,fee,net:fee-TOURISM_GUIDE_WAGE,specialty:specialties[townAt(address).biome],name:townAt(origin).name,landmark:townAt(address).landmark}
}
const localWorker=(s:Adventure,r:Resident,role:Resident['role'])=>r.role===role&&residentsAt(s.location).some(p=>p.id===r.id)&&!s.followers.includes(r.id)&&(s.friends[r.id]?.trust??0)>=2&&residentRoutine(r,s.time).working
export function tourismView(s:Adventure,quote?:Quote){
 const civic=project(s),record=civic?.tourism,day=dayAt(s.time),hour=hourAt(s.time),people=residentsAt(s.location)
 const broker=people.find(r=>r.role==='broker')!,guide=people.find(r=>r.role==='keeper')!
 const first=record?dayAt(record.installedAt)+1:Math.max(day+1,civic?.openedAt!==undefined?dayAt(civic.openedAt)+2:day+1)
 const next=record?(day<=first?first:first+Math.ceil((day-first)/TOURISM_INTERVAL)*TOURISM_INTERVAL):first
 const scheduled=!!record&&next===day,party=tourismParty(s.location,scheduled?day:next),today=record?.visits.at(-1)
 const served=!!today&&dayAt(today.at)===day,here=scheduled&&hour>=TOURISM_ARRIVAL&&hour<TOURISM_DEPARTURE
 const canOperate=!s.delve&&s.fallenAt===null
 const canInstall=canOperate&&!record&&civic?.openedAt!==undefined&&day>dayAt(civic.openedAt)&&localWorker(s,broker,'broker')&&s.gold>=TOURISM_SETUP&&Object.entries(TOURISM_MATERIALS).every(([g,count])=>s.goods[g as Good]>=count)
 const canWelcome=canOperate&&here&&!served&&hour+1<=TOURISM_DEPARTURE&&localWorker(s,guide,'keeper')&&s.goods[TOURISM_REFRESHMENT]>=1
 const normal=quote?.(s,party.specialty,true)??0,buy=quote?.(s,party.specialty,false)??0
 const salePrice=Math.max(normal,Math.min(buy-1,normal+2))
 const canSell=canOperate&&here&&served&&!today?.sale&&!!quote&&s.goods[party.specialty]>0
 const earned=(record?.visits??[]).reduce((total,r)=>total+tourismParty(s.location,dayAt(r.at)).fee,0)
 const sold=(record?.visits??[]).reduce((total,r)=>total+(r.sale?.price??0),0)
 const attendance=(record?.visits??[]).reduce((total,r)=>total+tourismParty(s.location,dayAt(r.at)).count,0)
 return {civic,record,day,hour,broker,guide,first,next,scheduled,party,today,served,here,canInstall,canWelcome,canSell,normal,buy,salePrice,
  earned,sold,attendance,visits:record?.visits.length??0,wages:(record?.visits.length??0)*TOURISM_GUIDE_WAGE,
  setup:record?TOURISM_SETUP:0,nextArrival:scheduled&&(served||hour>=TOURISM_DEPARTURE)?next+TOURISM_INTERVAL:next}
}
export function applyTownTourism(s:Adventure,a:TourismAction,quote:Quote){
 if(a.revision!==s.revision)return false
 const v=tourismView(s,quote)
 if(a.operation==='install'){
  if(!v.canInstall||a.resident!==v.broker.id||!v.civic||!spendGoods(s,TOURISM_MATERIALS))return false
  s.gold-=TOURISM_SETUP
  v.civic.tourism={installedAt:s.time,visits:[]}
  advance(s,2)
  note(s,['観光案内所を整備した。明日から3日ごとに来訪予定。','Opened the visitor information desk. Visitors are scheduled every three days from tomorrow.','かんこう あんないじょを つくった。あしたから 3にちごとに くるよ。'],'good')
  return true
 }
 if(a.day!==v.day||!v.record)return false
 if(a.operation==='welcome'){
  if(a.resident!==v.guide.id||!v.canWelcome||!spendGoods(s,{[TOURISM_REFRESHMENT]:1}))return false
  v.record.visits.push({at:s.time})
  s.gold+=v.party.net
  advance(s,1)
  note(s,[v.party.name[0]+'からの見学客を案内した！ '+v.party.count+'人、案内料 '+v.party.fee+' G・住民手当 '+TOURISM_GUIDE_WAGE+' G。','Guided '+v.party.count+' visitors from '+v.party.name[1]+'. Admission '+v.party.fee+' G, guide wage '+TOURISM_GUIDE_WAGE+' G.',(v.party.name[2]??v.party.name[0])+'からの けんがくきゃくを あんないした！ '+v.party.count+'にん、あんないりょう '+v.party.fee+' G。'],'good')
  return true
 }
 if(a.operation==='souvenir'){
  if(!v.canSell||a.quote!==v.salePrice||!v.today||!spendGoods(s,{[v.party.specialty]:1}))return false
  v.today.sale={at:s.time,price:v.salePrice}
  s.gold+=v.salePrice
  s.counters.trades++
  note(s,['見学客が'+GOODS[v.party.specialty].name[0]+'を買った。+'+v.salePrice+' G','Visitors bought '+GOODS[v.party.specialty].name[1]+'. +'+v.salePrice+' G','けんがくきゃくが おみやげを かった。+'+v.salePrice+' G'],'good')
  return true
 }
 return false
}
export function validTourism(value:unknown,address:Address,openedAt:number,time:number){
 if(value===undefined)return true
 if(!value||typeof value!=='object'||Array.isArray(value))return false
 const r=value as TourismRecord,broker=residentsAt(address).find(p=>p.role==='broker')!,guide=residentsAt(address).find(p=>p.role==='keeper')!
 const int=(n:unknown,min:number,max:number):n is number=>typeof n==='number'&&Number.isSafeInteger(n)&&n>=min&&n<=max
 if(!Object.keys(r).every(k=>k==='installedAt'||k==='visits')||!int(r.installedAt,openedAt+1,time-2)||dayAt(r.installedAt)<=dayAt(openedAt)||!residentRoutine(broker,r.installedAt).working||!Array.isArray(r.visits))return false
 const first=dayAt(r.installedAt)+1
 let previous=first-1
 for(const row of r.visits){
  if(!row||typeof row!=='object'||Array.isArray(row)||!Object.keys(row).every(k=>k==='at'||k==='sale')||!int(row.at,r.installedAt+2,time-1))return false
  const d=dayAt(row.at),h=hourAt(row.at)
  if(d<=previous||d<first||(d-first)%TOURISM_INTERVAL!==0||h<TOURISM_ARRIVAL||h+1>TOURISM_DEPARTURE||!residentRoutine(guide,row.at).working)return false
  if(row.sale!==undefined){const good=tourismParty(address,d).specialty
   if(!row.sale||typeof row.sale!=='object'||Array.isArray(row.sale)||!Object.keys(row.sale).every(k=>k==='at'||k==='price')||!int(row.sale.at,row.at+1,time)||dayAt(row.sale.at)!==d||hourAt(row.sale.at)>=TOURISM_DEPARTURE||!int(row.sale.price,2,GOODS[good].price+5))return false
  }previous=d
 }
 return true
}
