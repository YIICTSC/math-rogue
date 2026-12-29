// Voluntary resident road maintenance. The funded road opens next dawn for
// three days, in both directions. No automatic payments, stock or gold rewards.
import {BIOMES,GOODS,type Good,type Text} from './content';
import {advance,note,spendGoods,type Adventure} from './state';
import {addressKey,atOffset,dayAt,residentsAt,residentRoutine,sameAddress,townAt,type Address,type Resident} from './world';
export const ROAD_TERM=3, ROAD_FEE=4;
export type CivicRoadRecord={at:number;direction:number;terms:number};
const project=(s:Adventure,at=s.location)=>s.communityCoops?.[addressKey(at)]?.publicProject;
export const civicRoadMaterial=(a:Address):Good=>BIOMES[townAt(a).biome].local;
export function civicRoadView(s:Adventure,resident:Resident,direction:number){
 const p=project(s),r=p?.road,day=dayAt(s.time),material=civicRoadMaterial(s.location);
 const valid=Number.isInteger(direction)&&direction>=0&&direction<4;
 const target=valid?atOffset(s.location,direction):s.location;
 const starts=r?dayAt(r.at)+1:null,until=starts===null?null:starts+ROAD_TERM;
 const ready=!!r&&day>=starts!&&day<until!;
 const local=residentsAt(s.location).some(x=>x.id===resident.id)&&!s.followers.includes(resident.id);
 const canFund=valid&&Number.isSafeInteger(target.x)&&Number.isSafeInteger(target.y)&&p?.openedAt!==undefined&&day>dayAt(p.openedAt)&&(!r||day>=until!)&&local&&resident.role==='keeper'&&residentRoutine(resident,s.time).working&&(s.friends[resident.id]?.trust??0)>=2&&s.friends[resident.id]?.dispatchDay!==day&&!s.delve&&s.fallenAt===null&&s.gold>=ROAD_FEE&&s.goods.timber>=1+Number(material==='timber')&&s.goods[material]>=1;
 return {p,r,material,target,starts,until,ready,canFund};
}
export function applyCivicRoad(s:Adventure,resident:Resident,direction:number){
 const v=civicRoadView(s,resident,direction);
 if(!v.canFund||!v.p||!spendGoods(s,{timber:1+Number(v.material==='timber'),[v.material]:v.material==='timber'?2:1}))return false;
 s.gold-=ROAD_FEE;v.p.road={at:s.time,direction,terms:(v.r?.terms??0)+1};
 s.friends[resident.id].dispatchDay=dayAt(s.time);
 advance(s,1);note(s,['道の整備を依頼した。明日から3日間、往復の街道が通りやすくなる。','Commissioned road care. The marked road is easier in both directions for three days from tomorrow.','みちの ていれを たのんだ。あしたから 3にちかん とおりやすくなる。'],'good');return true;
}
export function civicRoadActive(s:Adventure,to:Address){
 const day=dayAt(s.time);
 const link=(from:Address,end:Address)=>{
  const r=project(s,from)?.road;
  return !!r&&day>=dayAt(r.at)+1&&day<dayAt(r.at)+1+ROAD_TERM&&sameAddress(atOffset(from,r.direction),end);
 };
 return link(s.location,to)||link(to,s.location);
}
export function validCivicRoad(value:unknown,address:Address,openedAt:number,time:number){
 if(value===undefined)return true;
 if(!value||typeof value!=='object'||Array.isArray(value))return false;
 const r=value as CivicRoadRecord,keeper=residentsAt(address).find(p=>p.role==='keeper')!;
 return Object.keys(r).every(k=>['at','direction','terms'].includes(k))&&Number.isSafeInteger(r.at)&&r.at<time&&dayAt(r.at)>dayAt(openedAt)&&residentRoutine(keeper,r.at).working&&Number.isInteger(r.direction)&&r.direction>=0&&r.direction<4&&Number.isSafeInteger(r.terms)&&r.terms>=1&&r.terms<=1+Math.floor((dayAt(r.at)-dayAt(openedAt)-1)/(ROAD_TERM+1));
}
