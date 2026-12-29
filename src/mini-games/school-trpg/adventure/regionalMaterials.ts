// Optional, physically separated samples. Ordinary GOODS are never tagged or
// silently reserved; choosing to keep a sample converts one harvested unit.
import {BIOMES,GOODS,type Biome,type Good,type Goods,type Text} from './content';
import {addressKey,dayAt,townAt,type Address} from './world';
import {note,type Adventure,type Gear} from './state';
export type MaterialGrade=1|2;
export type MaterialSample={place:Address;at:number;grade:MaterialGrade};
export type MaterialRecord={day:number;held?:MaterialSample};
export const MATERIAL_NAMES={
 academy:['鐘灯の選別穀','Belfry sifted grain','かねあかりの せんべつこく'],
 grove:['木陰の香り薬草','Woodland fragrant herb','こかげの かおり やくそう'],
 coast:['潮風の締め魚','Tidewater firm fish','しおかぜの しめざかな'],
 alpine:['雪笛の澄み鉱石','Snowflute clear ore','ゆきぶえの すみこうせき'],
 ember:['火花の耐熱糸','Spark Valley heat-set thread','ひばなの たいねついと'],
 sky:['風待ちの撚り糸','Windwatch twisted thread','かぜまちの よりいと'],
} satisfies Record<Biome,Text>;
export const MATERIAL_GRADE={1:['選別品','Selected','せんべつひん'],2:['上選品','Exceptional','じょうせんひん']} satisfies Record<MaterialGrade,Text>;
export const materialGood=(b:Biome):Good=>BIOMES[b].local;
export const materialHere=(s:Adventure)=>townAt(s.location).biome;
export const heldMaterial=(s:Adventure,b:Biome)=>s.fieldwork.qualityMaterials?.[b]?.held;
export function materialTown(s:Adventure){
 return s.hp>0&&s.fallenAt===null&&!s.delve&&!s.regionExpedition&&!s.journey.expedition&&!s.surfaceTrip&&!s.landmarkTrail&&!s.ecologyTrail&&!s.travelerTrail&&!s.riverTrail&&!s.shelterTrail&&!s.outpostVisit;
}
export function materialGatherReady(s:Adventure){
 const b=materialHere(s),r=s.fieldwork.qualityMaterials?.[b];
 return materialTown(s)&&!!s.knownTowns[addressKey(s.location)]&&!r?.held&&r?.day!==dayAt(s.time);
}
export function separateMaterial(s:Adventure,b:Biome,at:number,grade:MaterialGrade,amount:number){
 if(amount<1||!s.goods[materialGood(b)])return;
 s.goods[materialGood(b)]--;
 (s.fieldwork.qualityMaterials??={})[b]={day:dayAt(at),held:{place:{...s.location},at,grade}};
 const n=MATERIAL_NAMES[b],q=MATERIAL_GRADE[grade];
 note(s,[q[0]+'：'+n[0]+'を通常素材から1つ分けた。',q[1]+': separated one '+n[1]+' from the normal harvest.',q[2]+'：'+n[2]+'を ふつうの ざいりょうから ひとつ わけた。'],'good');
}
export function materialMatches(s:Adventure,b:Biome,cost:Partial<Goods>){
 return materialTown(s)&&Object.hasOwn(MATERIAL_NAMES,b)&&!!heldMaterial(s,b)&&!!cost[materialGood(b)];
}
export function consumeMaterial(s:Adventure,b:Biome){
 const record=s.fieldwork.qualityMaterials![b]!,sample=record.held!;
 delete record.held;
 return sample;
}
export function returnMaterial(s:Adventure,b:Biome,revision:number){
 if(revision!==s.revision||!materialTown(s)||!Object.hasOwn(MATERIAL_NAMES,b)||!heldMaterial(s,b))return false;
 consumeMaterial(s,b);const g=materialGood(b);s.goods[g]++;
 const n=GOODS[g].name;note(s,[MATERIAL_NAMES[b][0]+'を通常素材の'+n[0]+'に戻した。','Returned '+MATERIAL_NAMES[b][1]+' to ordinary '+n[1]+'.',MATERIAL_NAMES[b][2]+'を ふつうの ざいりょうに もどした。'],'story');return true;
}
export const materialBasePower=(g:Gear)=>g.power-(g.material?.grade??0);
export const materialOrigin=(s:MaterialSample)=>townAt(s.place).name;
export function validQualityMaterials(s:Adventure,validAddress:(p:Address)=>boolean){
 const records=s.fieldwork.qualityMaterials,seen=new Set<string>();
 const sampleValid=(sample:MaterialSample,b:Biome)=>{
  if(!sample||typeof sample!=='object'||Array.isArray(sample)||Object.keys(sample).some(k=>!['place','at','grade'].includes(k))||
   !sample.place||!validAddress(sample.place)||townAt(sample.place).biome!==b||!s.knownTowns[addressKey(sample.place)]||
   !Number.isSafeInteger(sample.at)||sample.at<0||sample.at>=s.time||![1,2].includes(sample.grade))return false;
  const key=b+':'+dayAt(sample.at);if(seen.has(key))return false;seen.add(key);return true;
 };
 if(records!==undefined&&(!records||typeof records!=='object'||Array.isArray(records)||!Object.keys(records).length||
  !Object.entries(records).every(([id,record])=>Object.hasOwn(MATERIAL_NAMES,id)&&record&&typeof record==='object'&&!Array.isArray(record)&&
   !Object.keys(record).some(k=>!['day','held'].includes(k))&&Number.isSafeInteger(record.day)&&record.day>=1&&record.day<=dayAt(s.time)&&
   (record.held===undefined||sampleValid(record.held,id as Biome)&&dayAt(record.held.at)===record.day))))return false;
 return s.gear.every(g=>{
  if(g.material===undefined)return true;
  if(!g.material||g.masterwork||!g.material.place||!validAddress(g.material.place))return false;
  const b=townAt(g.material.place).biome;
  return ['alpine','ember','sky'].includes(b)&&sampleValid(g.material,b)&&!!records?.[b]&&records[b]!.day>=dayAt(g.material.at)&&
   Number.isSafeInteger(g.found)&&g.found>=dayAt(g.material.at)&&materialBasePower(g)>=1;
 });
}
