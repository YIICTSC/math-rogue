import {SEASONS,seasonAt} from './journeyContent';
import {propFor} from './plot';
import {greenhouseBeds} from './household';
import type {Adventure,Garden} from './state';
import type {Good,Text} from './content';
import {fieldSkill} from './frontierState';

export const CROP_TYPES=['grain','herb','vegetable','berry'] as const;
export type CropKind=typeof CROP_TYPES[number];
export const PLANTER_PROP=10000140,BERRY_PROP=10000076;
export const CROP_SPEC:Record<CropKind,{name:Text;good:Good;hours:number;base:number}> = {
 grain:{name:['穀物','Grain','こくもつ'],good:'grain',hours:24,base:3},
 herb:{name:['薬草','Medicinal herbs','やくそう'],good:'herb',hours:18,base:2},
 vegetable:{name:['根菜','Root vegetables','こんさい'],good:'vegetable',hours:30,base:2},
 berry:{name:['木苺','Berries','きいちご'],good:'berry',hours:36,base:2}
};
export const SEED_TRAITS=['early','abundant'] as const;
export type SeedTrait=typeof SEED_TRAITS[number];
export const SEED_SELECTION_COST=2;
export const SEED_TRAIT:Record<SeedTrait,{name:Text;effect:Text}> = {
 early:{name:['早育ち種','Early seed','はやそだちの たね'],effect:['育成−4時間','Grows 4h sooner','4じかん はやく そだつ']},
 abundant:{name:['豊作種','Abundant seed','ほうさくの たね'],effect:['収穫量＋1','Harvest yield +1','とれる かず＋1']}
};
export type SelectedSeed={trait:SeedTrait;source:number;selected:number};
export type SeedBank=Partial<Record<CropKind,SelectedSeed>>;
export type Crop={kind:CropKind;started:number;ready:number;watered:boolean;bonus:number;protected?:true;selection?:SelectedSeed};
export function canSelectSeed(home:Garden,crop:Crop,time:number){
 return crop.watered&&crop.ready<=time&&cropAssigned(home,crop)&&!home.seedBank?.[crop.kind]&&cropYield(crop)>SEED_SELECTION_COST;
}
function validSelectedSeed(seed:unknown,latest:number,kind:CropKind):seed is SelectedSeed{
 if(!seed||typeof seed!=='object'||Array.isArray(seed))return false;
 const v=seed as SelectedSeed;
 return Object.keys(v).length===3&&SEED_TRAITS.includes(v.trait)&&Number.isSafeInteger(v.source)&&v.source>=0&&
  Number.isSafeInteger(v.selected)&&v.selected>=v.source+cropHours(kind,v.source)-4-(seasonAt(v.source)===SEASONS[3]?8:0)&&v.selected<=latest;
}
export function validSeedBank(value:unknown,time:number){
 if(value===undefined)return true;
 if(!value||typeof value!=='object'||Array.isArray(value))return false;
 const entries=Object.entries(value);
 return entries.length>0&&entries.length<=CROP_TYPES.length&&entries.every(([kind,seed])=>
  CROP_TYPES.includes(kind as CropKind)&&validSelectedSeed(seed,time-1,kind as CropKind));
}
export function cropFacilities(home:Garden|undefined){
 const beds:number[]=[],berries:number[]=[];let compost=false,ladder=false,irrigation=!!home?.water?.some(v=>v>0);
 home?.plot?.forEach((stack,cell)=>{
  const id=propFor(stack.at(-1)??-1)?.id;
  if(id===PLANTER_PROP||id===20000160)beds.push(cell);if(id===BERRY_PROP)berries.push(cell);
  if(id===10000068)compost=true;if(id===10000052)ladder=true;
  if(id===10000060||id===10000016||id===20000168)irrigation=true;
 });
 return {beds,berries,compost,ladder,irrigation,capacity:Math.min((home?.level??1)*2,6,beds.length+berries.length)};
}
export function cropCells(home:Garden){
 const f=cropFacilities(home),beds=[...f.beds],berries=[...f.berries],map=new Map<number,Crop>();
 for(const crop of [...(home.crops??[])].sort((a,b)=>a.started-b.started)){
  const cell=(crop.kind==='berry'?berries:beds).shift();
  if(cell!==undefined)map.set(cell,crop);
 }
 return map;
}
export function cropAssigned(home:Garden,crop:Crop){return [...cropCells(home).values()].some(c=>c.started===crop.started);}
export function cropCanSow(home:Garden,kind:CropKind){
 const f=cropFacilities(home),planted=home.crops??[];
 return planted.length<f.capacity&&planted.filter(c=>(c.kind==='berry')===(kind==='berry')).length<(kind==='berry'?f.berries.length:f.beds.length);
}
export function cropHours(kind:CropKind,time:number){
 const season=seasonAt(time);
 return CROP_SPEC[kind].hours+(season===SEASONS[0]?-2:season===SEASONS[1]?-4:season===SEASONS[3]?8:0);
}
export function cropPlan(s:Adventure,home:Garden,kind:CropKind,selection?:SelectedSeed):Crop{
 const f=cropFacilities(home);
 const occupied=cropCells(home);
 const next=(kind==='berry'?f.berries:f.beds).find(c=>!occupied.has(c));
 const protectedCrop=seasonAt(s.time)===SEASONS[3]&&next!==undefined&&greenhouseBeds(home).has(next);
 // Store the earned growing-time benefit at sowing; later furniture edits
 // cannot accelerate existing crops or repeatedly grant the same benefit.
 return {kind,started:s.time,ready:s.time+cropHours(kind,s.time)-(protectedCrop?8:0)-(selection?.trait==='early'?4:0),...(protectedCrop?{protected:true as const}:{}),...(selection?{selection:{...selection}}:{}),watered:false,bonus:Number(f.compost)+Number(kind==='herb'&&fieldSkill(s,'herbalism')||kind==='berry'&&f.ladder)};
}
export function cropYield(crop:Crop){return CROP_SPEC[crop.kind].base+Number(crop.watered)+Number(seasonAt(crop.started)===SEASONS[2])+crop.bonus+Number(crop.selection?.trait==='abundant');}
export function cropStage(crop:Crop,time:number):0|1|2{return time>=crop.ready?2:time-crop.started>=(crop.ready-crop.started)/2?1:0;}
export function validCrops(value:unknown,time:number){
 if(value===undefined)return true;
 if(!Array.isArray(value)||value.length>6)return false;
 const started=new Set<number>();
 return value.every((c:Crop)=>{
  if(!c||typeof c!=='object'||!CROP_TYPES.includes(c.kind)||!Number.isSafeInteger(c.started)||c.started<0||c.started>=time||started.has(c.started)||
   typeof c.watered!=='boolean'||!Number.isSafeInteger(c.bonus)||c.bonus<0||c.bonus>(c.kind==='herb'||c.kind==='berry'?2:1)||
   (c.protected!==undefined&&(c.protected!==true||seasonAt(c.started)!==SEASONS[3]))||
   (c.selection!==undefined&&!validSelectedSeed(c.selection,c.started-1,c.kind))||
   !Number.isSafeInteger(c.ready)||c.ready!==c.started+cropHours(c.kind,c.started)-(c.protected?8:0)-(c.selection?.trait==='early'?4:0))return false;
  started.add(c.started);return true;
 });
}
