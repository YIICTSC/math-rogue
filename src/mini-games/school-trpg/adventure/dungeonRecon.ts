import type {Adventure,DungeonRecord} from './state';
import {note} from './state';
import {TERRAIN,type Terrain} from './frontierContent';
import {fieldFloor,terrainAt} from './frontierWorld';
import {ENTRY_CELL,addressKey,floorKey,generateFloor,neighbor,type Address} from './world';

export const RECON_LIGHT=2;
export type DungeonRecon={cell:number;from:number;terrain:Terrain};
export type DungeonReconAction={type:'dungeon-recon';cell:number;depth:number;from:number;revision:number};
export function reconHere(s:Adventure){
 const d=s.delve;return d&&!d.surface?s.floors[floorKey(s.location,d.floor)]?.recon??[]:[];
}
export function reconChoices(s:Adventure){
 const d=s.delve;
 if(!d||d.surface||d.encounter||s.hp<=0||s.fallenAt!==null)return [];
 const r=s.floors[floorKey(s.location,d.floor)];
 if(r?.layoutVersion!==2||!r.seen.includes(d.cell))return [];
 const base=generateFloor(s.location,d.floor,2),active=fieldFloor(s);
 return [0,1,2,3].flatMap(direction=>{
  const cell=neighbor(d.cell,direction);
  if(cell===ENTRY_CELL||!base.open.has(cell)||!active.open.has(cell)||!base.open.has(d.cell)||r.seen.includes(cell)||r.recon?.some(q=>q.cell===cell))return [];
  return [{cell,direction}];
 });
}
export function applyDungeonRecon(s:Adventure,a:DungeonReconAction){
 const d=s.delve;if(!d||a.revision!==s.revision||a.depth!==d.floor||a.from!==d.cell||d.light<RECON_LIGHT||!reconChoices(s).some(q=>q.cell===a.cell))return false;
 const r=s.floors[floorKey(s.location,d.floor)];d.light-=RECON_LIGHT;
 r.recon=[...(r.recon??[]),{cell:a.cell,from:d.cell,terrain:terrainAt(s,a.cell,d.floor)}];
 note(s,['灯りを使い、未踏の通路を先行偵察した。まだ踏み入れていない。','Used lamp light to scout an unvisited passage. You have not entered it.','あかりを つかって まだ あるいていない みちを しらべた。'],'good');
 return true;
}
// Existing map-producing actions (walking, echo, excavation or mechanism) supersede the earlier glimpse.
export function pruneMappedRecon(s:Adventure){
 for(const r of Object.values(s.floors)){
  if(!r.recon?.some(q=>r.seen.includes(q.cell)))continue;
  const keep=r.recon.filter(q=>!r.seen.includes(q.cell));
  if(keep.length)r.recon=keep;else delete r.recon;
 }
}
export function validDungeonRecon(s:Adventure,validAddress:(place:Address)=>boolean){
 return Object.entries(s.floors).every(([key,r])=>{
  if(!r||r.recon===undefined)return true;
  const split=key.lastIndexOf('/'),town=key.slice(0,split),depth=Number(key.slice(split+1)),place=Object.hasOwn(s.knownTowns,town)?s.knownTowns[town]:undefined;
  if(r.layoutVersion!==2||!place||!validAddress(place)||addressKey(place)!==town||!Number.isSafeInteger(depth)||depth<1||floorKey(place,depth)!==key||depth>(s.deepest?.[town]??0)+1||!Array.isArray(r.recon)||!r.recon.length||!Array.isArray(r.seen))return false;
  const base=generateFloor(place,depth,2),seen=new Set(r.seen),cells=new Set<number>();
  if(r.recon.length>base.open.size)return false;
  for(const q of r.recon){
   if(!q||typeof q!=='object'||Array.isArray(q)||Object.keys(q).length!==3||!Object.hasOwn(q,'cell')||!Object.hasOwn(q,'from')||!Object.hasOwn(q,'terrain')||
   !Number.isSafeInteger(q.cell)||!Number.isSafeInteger(q.from)||q.cell===ENTRY_CELL||!base.open.has(q.cell)||!base.open.has(q.from)||seen.has(q.cell)||!seen.has(q.from)||cells.has(q.cell)||
   ![0,1,2,3].some(dir=>neighbor(q.from,dir)===q.cell)||typeof q.terrain!=='string'||!Object.hasOwn(TERRAIN,q.terrain))return false;
   cells.add(q.cell);
  }
  return true;
 });
}
