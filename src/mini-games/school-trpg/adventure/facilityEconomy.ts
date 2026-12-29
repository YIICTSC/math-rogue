// 財務は実際に成立した施設の取引だけを記録する。所持金・素材の残高とは別の帳簿。
// 既存セーブは未記録のまま扱い、一律の推定値で過去の売上を埋めない。
import {addressKey} from './world';
import type {Address} from './world';
import type {Adventure} from './state';
import type {Text} from './content';
import type {LifePractice} from './lifePractice';

export const FACILITIES=['stall','delivery','harvest','workshop','apiary','livestock','artisan','crops','festival'] as const;
export type Facility=typeof FACILITIES[number];
export type FacilityAccount={jobs:number;units:number;gross:number;fees:number;delegated:number};
export type TownFacilityLedger=Partial<Record<Facility,FacilityAccount>>;
export type FacilityLedger=Record<string,TownFacilityLedger>;

export const FACILITY_NAMES:Record<Facility,Text>={
 festival:['地域祭りの販売','Community fair sales','ちいきの おまつりの はんばい'],
 crops:['畑の収穫','Crop harvest','はたけの しゅうかく'],
 artisan:['工房特注','Artisan commissions','こうぼう とくちゅう'],
 stall:['露店販売','Stall sales','ろてん はんばい'],
 delivery:['地域納品','Local deliveries','ちいき のうひん'],
 harvest:['庭の収穫','Garden harvest','にわの しゅうかく'],
 livestock:['養鶏の収穫','Poultry harvest','たまごの しゅうかく'],
 apiary:['養蜂の収穫','Apiary harvest','はちみつの しゅうかく'],
 workshop:['工房加工','Workshop production','こうぼう かこう'],
};
export const emptyAccount=():FacilityAccount=>({jobs:0,units:0,gross:0,fees:0,delegated:0});
export function accountTotal(ledger:TownFacilityLedger|undefined){
 const sum=emptyAccount();
 for(const facility of FACILITIES){
  const row=ledger?.[facility];if(!row)continue;
  sum.jobs+=row.jobs;sum.units+=row.units;sum.gross+=row.gross;sum.fees+=row.fees;sum.delegated+=row.delegated;
 }
 return sum;
}
export const accountNet=(row:FacilityAccount)=>row.gross-row.fees;
export function recordFacility(s:Adventure,facility:Facility,units:number,gross:number,delegated:boolean){
 const townKey=addressKey(s.location);
 const town=(s.facilityLedger??={})[townKey]??={};
 const row=town[facility]??=emptyAccount();
 row.jobs++;row.units+=units;row.gross+=gross;
 if(delegated){row.delegated++;row.fees++;}
}
// Optional additive save data. The address must be a real previously visited town,
// and the totals must agree with the number of successful actions/1 G commissions.
export function validFacilityLedger(value:unknown,known:Record<string,Address>,practice?:LifePractice){
 if(value===undefined)return true;
 if(!value||typeof value!=='object'||Array.isArray(value))return false;
 const integer=(n:unknown)=>typeof n==='number'&&Number.isSafeInteger(n)&&n>=0;
 return Object.entries(value).every(([key,ledger])=>{
  const address=Object.hasOwn(known,key)?known[key]:undefined;
  if(!address||addressKey(address)!==key||!ledger||typeof ledger!=='object'||Array.isArray(ledger))return false;
  const rows=Object.entries(ledger);
  return rows.length>0&&rows.every(([category,row])=>{
   if(!(FACILITIES as readonly string[]).includes(category)||!row||typeof row!=='object'||Array.isArray(row))return false;
   const r=row as FacilityAccount;
   if(![r.jobs,r.units,r.gross,r.fees,r.delegated].every(integer)||r.jobs===0||r.units<r.jobs||r.delegated>r.jobs||r.fees!==r.delegated)return false;
   if(category==='festival')return r.units===r.jobs*3&&r.gross>=r.units&&r.delegated===0;
   // Mastery can add one physical output only to a personally performed job.
   // Preserve strict legacy bounds for unmastered/absent practice records.
   if(category==='crops')return r.gross===0&&r.units<=r.jobs*6+Number(practice?.farmer?.days===3)*(r.jobs-r.delegated);
   if(category==='artisan')return r.units===r.jobs&&r.gross>=r.units;
   if(category==='stall')return r.units===r.jobs&&r.gross>=r.units;
   if(category==='delivery')return r.units<=2*r.jobs&&r.gross>=r.units;
   if(category==='apiary'||category==='livestock')return r.gross===0&&r.units<=r.jobs*(category==='apiary'?2:3)+Number(practice?.[category==='apiary'?'beekeeper':'poultry']?.days===3)*(r.jobs-r.delegated);
   return r.gross===0;
  });
 });
}
