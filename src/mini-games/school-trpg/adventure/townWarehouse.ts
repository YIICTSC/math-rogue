// Town-owned storage and resident-run processing. Personal and donated custody
// are distinct, and every unit is accounted for by the conservation equations.
import {GOODS,GOOD_IDS,type Good,type Goods} from './content'
import {advance,note,spendGoods,type Adventure} from './state'
import type {PublicProjectId} from './publicWorks'
import {addressKey,dayAt,residentsAt,residentRoutine,type Address,type Resident} from './world'
export const WAREHOUSE_CAPACITY=12,WAREHOUSE_SETUP=6,WAREHOUSE_WAGE=2,WAREHOUSE_HOURS=4
export type WarehouseOwner='personal'|'town'
type Stock=Partial<Goods>
export const WAREHOUSE_RECIPES={
 pantry:{role:'host',inputs:{grain:1,fish:1},output:'ration'},
 workshop:{role:'smith',inputs:{herb:1,thread:1},output:'lantern'},
} as const
export type WarehouseRecord={
 installedAt:number;personal:Stock;town:Stock;deposited:Stock;withdrawn:Stock;donated:Stock;distributed:Stock;
 starts:number;personalBatches:number;townBatches:number;cancelled:number;lastStartAt?:number;
 pending?:{owner:WarehouseOwner;at:number};sold:number;receipts:number
}
export type WarehouseAction={type:'town-warehouse';operation:'install'|'deposit'|'withdraw'|'donate'|'distribute'|'process'|'finish'|'cancel'|'purchase';town:string;revision:number;resident?:string;good?:Good;amount?:number;owner?:WarehouseOwner;batch?:number;quote?:number}
type Quote=(s:Adventure,g:Good,sell:boolean)=>number
type Recipe={role:Resident['role'];inputs:Stock;output:Good}
const recipeFor=(kind:PublicProjectId):Recipe=>WAREHOUSE_RECIPES[kind]
const project=(s:Adventure)=>s.communityCoops?.[addressKey(s.location)]?.publicProject
export const warehouseCount=(stock:Stock|undefined)=>GOOD_IDS.reduce((n,g)=>n+(stock?.[g]??0),0)
const n=(stock:Stock,g:Good)=>stock[g]??0
function change(stock:Stock,g:Good,qty:number){const result=n(stock,g)+qty;if(!result)delete stock[g];else stock[g]=result}
function move(stock:Stock,g:Good,other:Stock,qty:number){change(stock,g,-qty);change(other,g,qty)}
function has(stock:Stock,input:Stock){return Object.entries(input).every(([g,qty])=>n(stock,g as Good)>=qty)}
function worker(s:Adventure,r:Resident){return !s.delve&&s.fallenAt===null&&!s.followers.includes(r.id)&&(s.friends[r.id]?.trust??0)>=2&&residentRoutine(r,s.time).working}
export function warehouseView(s:Adventure,quote?:Quote){
 const publicProject=project(s),record=publicProject?.warehouse,recipe=publicProject?recipeFor(publicProject.kind):null
 const people=residentsAt(s.location),broker=people.find(p=>p.role==='broker')!,steward=people.find(p=>p.role===recipe?.role)??people.find(p=>p.role==='host')!
 const count=record?warehouseCount(record.personal)+warehouseCount(record.town)+(record.pending&&recipe?warehouseCount(recipe.inputs):0):0
 const pending=record?.pending,ready=pending?pending.at+WAREHOUSE_HOURS:undefined
 const access=!!record&&worker(s,broker),processAccess=!!record&&worker(s,steward),day=dayAt(s.time),free=WAREHOUSE_CAPACITY-count
 const canInstall=!record&&publicProject?.openedAt!==undefined&&day>dayAt(publicProject.openedAt)&&worker(s,broker)&&s.gold>=WAREHOUSE_SETUP&&s.goods.timber>=1
 const canStart=!!record&&!!recipe&&processAccess&&!pending&&(record.lastStartAt===undefined||dayAt(record.lastStartAt)!==day)&&s.friends[steward.id]?.dispatchDay!==day&&s.gold>=WAREHOUSE_WAGE
 const options=(['personal','town'] as const).map(owner=>({owner,canProcess:canStart&&has(record![owner],recipe!.inputs)}))
 const normal=recipe&&quote?quote(s,recipe.output,false):0,sell=recipe&&quote?quote(s,recipe.output,true):0
 const price=Math.max(sell+1,normal-1)
 const canPurchase=!!record&&!!recipe&&!!quote&&!s.delve&&s.fallenAt===null&&n(record.town,recipe.output)>0&&s.gold>=price
 return {publicProject,record,recipe,broker,steward,count,free,access,processAccess,canInstall,options,pending,ready,
  canFinish:processAccess&&ready!==undefined&&s.time>=ready,canCancel:processAccess&&ready!==undefined&&s.time<ready,
  normal,price,canPurchase,expense:record?WAREHOUSE_SETUP+record.starts*WAREHOUSE_WAGE:0,receipts:record?.receipts??0}
}
export function applyWarehouse(s:Adventure,a:WarehouseAction,quote:Quote){
 if(a.town!==addressKey(s.location)||a.revision!==s.revision)return false
 const v=warehouseView(s,quote),r=v.record,p=v.recipe
 if(a.operation==='install'){
  if(!v.canInstall||!v.publicProject||a.resident!==v.broker.id||!spendGoods(s,{timber:1}))return false
  s.gold-=WAREHOUSE_SETUP
  v.publicProject.warehouse={installedAt:s.time,personal:{},town:{},deposited:{},withdrawn:{},donated:{},distributed:{},starts:0,personalBatches:0,townBatches:0,cancelled:0,sold:0,receipts:0}
  advance(s,2);note(s,['町の共同資材庫を開いた。','The civic warehouse is open.','まちの きょうどう しざいこを ひらいた。'],'good');return true
 }
 if(!r||!p)return false
 if(a.operation==='deposit'||a.operation==='withdraw'||a.operation==='donate'||a.operation==='distribute'){
  const g=a.good,amount=a.amount
  if(!g||!Object.hasOwn(GOODS,g)||!amount||!Number.isSafeInteger(amount)||amount<1||amount>WAREHOUSE_CAPACITY||!v.access||a.resident!==v.broker.id)return false
  if(a.operation==='deposit'){
   if(amount>v.free||s.goods[g]<amount)return false
   s.goods[g]-=amount;change(r.personal,g,amount);change(r.deposited,g,amount)
  }else if(a.operation==='withdraw'){
   if(n(r.personal,g)<amount||!Number.isSafeInteger(s.goods[g]+amount))return false
   change(r.personal,g,-amount);change(r.withdrawn,g,amount);s.goods[g]+=amount
  }else if(a.operation==='donate'){
   if(!Object.hasOwn(p.inputs,g)||n(r.personal,g)<amount)return false
   move(r.personal,g,r.town,amount);change(r.donated,g,amount)
  }else{
   if(n(r.town,g)<amount)return false
   change(r.town,g,-amount);change(r.distributed,g,amount)
  }
  const actionLabel=a.operation==='deposit'?['預けた','Deposited','あずけた']:a.operation==='withdraw'?['返却された','Withdrew','かえってきた']:a.operation==='donate'?['町へ寄付した','Donated to town','まちへ きふした']:['住民へ配布した','Distributed to residents','じゅうみんへ わたした']
  note(s,[GOODS[g].name[0]+' ×'+amount+' を'+actionLabel[0]+'。',actionLabel[1]+' '+amount+' × '+GOODS[g].name[1]+'.',((GOODS[g].name as readonly string[])[2]??GOODS[g].name[0])+' ×'+amount+' を '+actionLabel[2]+'。'],'good')
  return true
 }
 if(a.operation==='process'){
  if(a.resident!==v.steward.id||!v.options.some(o=>o.owner===a.owner&&o.canProcess)||!a.owner)return false
  const owner=a.owner
  for(const [g,qty] of Object.entries(p.inputs))change(r[owner],g as Good,-qty)
  r.pending={owner,at:s.time};r.lastStartAt=s.time;r.starts++;s.gold-=WAREHOUSE_WAGE;s.friends[v.steward.id].dispatchDay=dayAt(s.time)
  advance(s,1);note(s,['備蓄資材の加工を依頼した。手当2 G、4時間後に受け取れる。','Commissioned resident processing. Paid 2 G; collect after four hours.','しざいの かこうを たのんだ。2 G、4じかんごに うけとれる。'],'good');return true
 }
 if(a.operation==='finish'||a.operation==='cancel'){
  if(a.resident!==v.steward.id||!r.pending||a.batch!==r.pending.at||!(a.operation==='finish'?v.canFinish:v.canCancel))return false
  const {owner}=r.pending
  if(a.operation==='finish'){
   change(r[owner],p.output,1);if(owner==='personal')r.personalBatches++;else r.townBatches++
   note(s,['加工完了。'+GOODS[p.output].name[0]+'を'+(owner==='personal'?'個人':'町')+'の棚へ入れた。','Processing complete. Stored one '+GOODS[p.output].name[1]+' on the '+(owner==='personal'?'personal':'town')+' shelf.','かこう かんりょう。たなへ いれたよ。'],'good')
  }else{
   for(const [g,qty] of Object.entries(p.inputs))change(r[owner],g as Good,qty)
   r.cancelled++;note(s,['加工を取り消し、資材を元の棚へ返した。手当は返金されない。','Cancelled processing and returned the ingredients to their original shelf. The wage is not refunded.','かこうを やめて、そざいを もとの たなへ。おかねは もどらないよ。'])
  }
  delete r.pending;return true
 }
 if(a.operation==='purchase'){
  if(a.good!==p.output||a.quote!==v.price||!v.canPurchase||!Number.isSafeInteger(s.goods[p.output]+1))return false
  change(r.town,p.output,-1);r.sold++;r.receipts+=v.price;s.gold-=v.price;s.goods[p.output]++;s.counters.trades++
  note(s,['町の共同備蓄から'+GOODS[p.output].name[0]+'を買った。'+v.price+' G。','Purchased one '+GOODS[p.output].name[1]+' from civic stock for '+v.price+' G.','まちの びちくから かった。'+v.price+' G。'],'good');return true
 }
 return false
}
export function validWarehouse(value:unknown,address:Address,kind:PublicProjectId,openedAt:number,time:number){
 if(value===undefined)return true
 if(!value||typeof value!=='object'||Array.isArray(value))return false
 const r=value as WarehouseRecord,p=recipeFor(kind),people=residentsAt(address),broker=people.find(x=>x.role==='broker')!,steward=people.find(x=>x.role===p.role)!
 const int=(x:unknown,min:number,max:number):x is number=>typeof x==='number'&&Number.isSafeInteger(x)&&x>=min&&x<=max
 const keys=['installedAt','personal','town','deposited','withdrawn','donated','distributed','starts','personalBatches','townBatches','cancelled','lastStartAt','pending','sold','receipts']
 if(!Object.keys(r).every(k=>keys.includes(k))||!int(r.installedAt,openedAt+1,time-2)||dayAt(r.installedAt)<=dayAt(openedAt)||!residentRoutine(broker,r.installedAt).working)return false
 for(const [stock,limit] of [[r.personal,WAREHOUSE_CAPACITY],[r.town,WAREHOUSE_CAPACITY],[r.deposited,Number.MAX_SAFE_INTEGER],[r.withdrawn,Number.MAX_SAFE_INTEGER],[r.donated,Number.MAX_SAFE_INTEGER],[r.distributed,Number.MAX_SAFE_INTEGER]] as [Stock,number][])
  if(!stock||typeof stock!=='object'||Array.isArray(stock)||!Object.entries(stock).every(([g,q])=>Object.hasOwn(GOODS,g)&&int(q,1,limit)))return false
 const maxStarts=dayAt(time)-dayAt(r.installedAt)+1
 if(!int(r.starts,0,maxStarts)||!int(r.personalBatches,0,r.starts)||!int(r.townBatches,0,r.starts)||!int(r.cancelled,0,r.starts)||r.starts!==r.personalBatches+r.townBatches+r.cancelled+Number(!!r.pending))return false
 if(r.starts===0?r.lastStartAt!==undefined:!int(r.lastStartAt,r.installedAt+2,time-1)||!residentRoutine(steward,r.lastStartAt).working||dayAt(r.lastStartAt)-dayAt(r.installedAt)+1<r.starts)return false
 if(r.pending!==undefined&&(!r.pending||typeof r.pending!=='object'||Array.isArray(r.pending)||!Object.keys(r.pending).every(k=>k==='owner'||k==='at')||!['personal','town'].includes(r.pending.owner)||r.pending.at!==r.lastStartAt))return false
 if(!int(r.sold,0,r.townBatches)||!int(r.receipts,r.sold*2,r.sold*(GOODS[p.output].price+6)))return false
 if(warehouseCount(r.personal)+warehouseCount(r.town)+(r.pending?warehouseCount(p.inputs):0)>WAREHOUSE_CAPACITY)return false
 return GOOD_IDS.every(g=>{
  const cost=p.inputs[g]??0,output=Number(g===p.output)
  if(!cost&&n(r.donated,g))return false
  const personal=n(r.deposited,g)-n(r.withdrawn,g)-n(r.donated,g)+r.personalBatches*(output-cost)-(r.pending?.owner==='personal'?cost:0)
  const shared=n(r.donated,g)-n(r.distributed,g)+r.townBatches*(output-cost)-r.sold*output-(r.pending?.owner==='town'?cost:0)
  return Number.isSafeInteger(personal)&&Number.isSafeInteger(shared)&&personal===n(r.personal,g)&&shared===n(r.town,g)
 })
}
