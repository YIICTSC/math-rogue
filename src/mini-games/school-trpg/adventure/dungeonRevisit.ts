import { type Good, GOODS } from './content';
import { equipped, note, type Adventure } from './state';
import { addressKey, dayAt, ENTRY_CELL, floorKey, generateFloor, neighbor, townAt, type Address } from './world';
import { ruinLayout } from './ruinSystems';
import { terrainAt } from './frontierWorld';

export const REVISIT_MODES = ['rest', 'sample'] as const;
export type RevisitMode = typeof REVISIT_MODES[number];
export type DungeonRevisit = { source:number; target:number; other:number; mode:RevisitMode; plannedAt:number; departedAt?:number; claimedAt?:number };
export type DungeonRevisitAction = {type:'plan-dungeon-revisit';source:number;target:number;depth:number;mode:RevisitMode;revision:number};

function ordinary(place:Address,depth:number,cell:number,floor=generateFloor(place,depth)) {
 const layout=ruinLayout(place,depth,floor);
 return Number.isSafeInteger(cell)&&cell!==ENTRY_CELL&&floor.open.has(cell)&&!floor.features[cell]&&cell!==layout.device&&cell!==layout.inscription;
}
export function revisitBranches(place:Address,depth:number,source:number,seen:readonly number[],version?:2){
 const floor=generateFloor(place,depth,version);
 if(!ordinary(place,depth,source,floor)||!seen.includes(source))return [];
 const branches=[0,1,2,3].flatMap(direction=>{
  const target=neighbor(source,direction);
  return ordinary(place,depth,target,floor)&&seen.includes(target)?[{target,direction}]:[];
 });
 return branches.length>=2?branches:[];
}
export const revisitRecord=(s:Adventure)=>s.delve&&!s.delve.surface?s.floors[floorKey(s.location,s.delve.floor)]?.revisit:undefined;
export const revisitSample=(s:Adventure):Good=>({academy:'herb',grove:'herb',coast:'thread',alpine:'ore',ember:'ore',sky:'thread'} as const)[townAt(s.location).biome];
export function revisitCost(s:Adventure,mode:RevisitMode):Good|null{
 if(mode==='rest')return s.character.calling==='scout'||s.character.calling==='naturalist'?null:'fieldKit';
 return s.character.calling==='artisan'||equipped(s,'weapon')?.weapon==='hammer'?null:'timber';
}
export function revisitOptions(s:Adventure){
 const d=s.delve;
 if(!d||d.surface||d.encounter||s.hp<=0||revisitRecord(s))return [];
 const record=s.floors[floorKey(s.location,d.floor)],seen=record?.seen??[];
 const marked=(cell:number)=>record?.waymarks?.some(mark=>mark.cell===cell);
 if(marked(d.cell))return [];
 const branches=revisitBranches(s.location,d.floor,d.cell,seen,s.floors[floorKey(s.location,d.floor)]?.layoutVersion).filter(q=>terrainAt(s,q.target,d.floor)==='floor'&&!marked(q.target));
 if(terrainAt(s,d.cell,d.floor)!=='floor'||branches.length<2)return [];
 return REVISIT_MODES.map((mode,index)=>{
  const cost=revisitCost(s,mode);
  return {mode,...branches[index],other:branches[1-index].target,cost,ready:cost===null||s.goods[cost]>0};
 });
}
export function planRevisit(s:Adventure,a:DungeonRevisitAction){
 const d=s.delve;
 if(!d||a.revision!==s.revision||a.depth!==d.floor||a.source!==d.cell)return false;
 const q=revisitOptions(s).find(v=>v.mode===a.mode&&v.target===a.target&&v.ready);
 if(!q)return false;
 if(q.cost)s.goods[q.cost]--;
 s.floors[floorKey(s.location,d.floor)].revisit={source:d.cell,target:q.target,other:q.other,mode:q.mode,plannedAt:s.time};
 note(s,['再訪調査路を記録した。地上へ戻り、翌日以降にこの矢印の方向へ歩こう。','Route noted. Return to town, then walk this marked edge on a later day.','さいほうの みちを きろくした。ちじょうへ もどり、あすから やじるしの ほうへ あるこう。'],'good');
 return true;
}
// Only a genuine normal underground exit arms plans; leaving does not give rewards.
export function departRevisit(s:Adventure){
 if(!s.delve||s.delve.surface)return;
 const key=addressKey(s.location)+'/';
 for(const [floor,r] of Object.entries(s.floors)){
  const plan=r.revisit;
  if(floor.startsWith(key)&&plan&&plan.departedAt===undefined&&plan.claimedAt===undefined)plan.departedAt=s.time;
 }
}
export function followRevisit(s:Adventure,from:number,to:number,startedAt:number){
 const d=s.delve,plan=revisitRecord(s);
 if(!d||d.encounter||s.hp<=0||s.fallenAt!==null||!plan||plan.departedAt===undefined||plan.claimedAt!==undefined||
    dayAt(startedAt)<=dayAt(plan.plannedAt)||plan.source!==from||plan.target!==to)return;
 if(plan.mode==='rest'){
  if(s.fatigue<=0)return;
  const amount=Math.min(2,s.fatigue);
  s.fatigue-=amount;
  note(s,['整備した休息路を再訪。疲労 −'+amount,'Revisited the prepared rest route. Fatigue −'+amount,'ととのえた きゅうそくろ。つかれ −'+amount],'good');
 }else{
  const good=revisitSample(s);
  s.goods[good]++;
  note(s,['再訪調査で '+GOODS[good].name[0]+' +1','Revisit survey: '+GOODS[good].name[1]+' +1','さいほう ちょうさで '+((GOODS[good].name as readonly string[])[2]??GOODS[good].name[0])+' +1'],'good');
 }
 plan.claimedAt=s.time;
}
export function validRevisits(s:Adventure,validAddress:(place:Address)=>boolean){
 const time=(n:unknown,min:number):n is number=>typeof n==='number'&&Number.isSafeInteger(n)&&n>=min&&n<=s.time;
 return Object.entries(s.floors).every(([key,record])=>{
  if(!record||record.revisit===undefined)return true;
  const p=record.revisit,split=key.lastIndexOf('/'),town=key.slice(0,split),depth=Number(key.slice(split+1));
  const place=Object.hasOwn(s.knownTowns,town)?s.knownTowns[town]:undefined;
  if(!p||typeof p!=='object'||Array.isArray(p)||!place||!validAddress(place)||addressKey(place)!==town||!Number.isSafeInteger(depth)||depth<1||
     floorKey(place,depth)!==key||depth>(s.deepest?.[town]??0)+1||!Array.isArray(record.seen)||!REVISIT_MODES.includes(p.mode)||
     !time(p.plannedAt,0)||!Number.isSafeInteger(p.source)||!Number.isSafeInteger(p.target)||!Number.isSafeInteger(p.other)||p.target===p.other)return false;
  if(p.departedAt!==undefined&&!time(p.departedAt,p.plannedAt))return false;
  if(p.claimedAt!==undefined&&(p.departedAt===undefined||!time(p.claimedAt,p.departedAt)||dayAt(p.claimedAt)<=dayAt(p.plannedAt)))return false;
  // A branch may be explored after planning, so the original pair need not still
  // be the first two by direction. The chosen edge and another real branch must exist.
  const branches=revisitBranches(place,depth,p.source,record.seen,record.layoutVersion);
  const target=branches.find(v=>v.target===p.target),other=branches.find(v=>v.target===p.other);
  return !!target&&!!other&&(p.mode==='rest'?target.direction<other.direction:target.direction>other.direction);
 });
}
