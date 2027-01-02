import type {Text} from './content';
import {note,type Adventure,type DungeonRecord} from './state';
import {ENTRY_CELL,addressKey,floorKey,generateFloor,type Address,type Floor} from './world';
import {ruinLayout} from './ruinSystems';
import {fieldFloor,terrainAt} from './frontierWorld';

export const WAYMARK_KINDS=['junction','relay','return'] as const;
export type WaymarkKind=typeof WAYMARK_KINDS[number];
export const WAYMARK_NAMES:Record<WaymarkKind,Text>={
 junction:['分岐の印','Junction mark','わかれみちの しるし'],
 relay:['中継の印','Relay mark','ちゅうけいの しるし'],
 return:['帰路の印','Return mark','かえりみちの しるし'],
};
export const WAYMARK_SYMBOLS:Record<WaymarkKind,string>={junction:'1',relay:'2',return:'3'};
export const WAYMARK_COLORS:Record<WaymarkKind,string>={junction:'#f5c56d',relay:'#88e4c0',return:'#98caff'};
export type DungeonWaymark={cell:number;kind:WaymarkKind};
export type DungeonWaymarkAction={type:'dungeon-waymark';operation:'set';cell:number;depth:number;kind:WaymarkKind;revision:number}
 | {type:'dungeon-waymark';operation:'remove';cell:number;depth:number;revision:number};
const ordinary=(place:Address,depth:number,cell:number,floor:Floor)=>{
 const layout=ruinLayout(place,depth,floor);
 return Number.isSafeInteger(cell)&&cell!==ENTRY_CELL&&floor.open.has(cell)&&!floor.features[cell]&&
   cell!==layout.device&&cell!==layout.inscription&&cell!==layout.shortcut;
};
const unoccupied=(r:DungeonRecord,cell:number)=>r.beacon!==cell&&r.supplyCache?.cell!==cell&&
  r.revisit?.source!==cell&&r.revisit?.target!==cell&&r.revisit?.other!==cell;
export const waymarksHere=(s:Adventure):readonly DungeonWaymark[]=>s.delve&&!s.delve.surface?
 (s.floors[floorKey(s.location,s.delve.floor)]?.waymarks??[]):[];
export const waymarkAt=(s:Adventure,cell:number)=>waymarksHere(s).find(mark=>mark.cell===cell);
export function waymarkStatus(s:Adventure){
 const d=s.delve;
 if(!d||d.surface||d.encounter||s.hp<=0||s.fallenAt!==null)return undefined;
 const r=s.floors[floorKey(s.location,d.floor)];
 if(r?.layoutVersion!==2)return undefined;
 const marked=r.waymarks??[],here=marked.find(mark=>mark.cell===d.cell);
 const dry=terrainAt(s,d.cell,d.floor,fieldFloor(s))==='floor';
 const site=ordinary(s.location,d.floor,d.cell,generateFloor(s.location,d.floor,2))&&r.seen.includes(d.cell)&&unoccupied(r,d.cell)&&dry;
 const available=WAYMARK_KINDS.filter(kind=>!marked.some(mark=>mark.kind===kind));
 return {marked,here,site,available};
}
export function applyDungeonWaymark(s:Adventure,a:DungeonWaymarkAction){
 const status=waymarkStatus(s),d=s.delve;
 if(!status||!d||a.revision!==s.revision||a.cell!==d.cell||a.depth!==d.floor)return false;
 const record=s.floors[floorKey(s.location,d.floor)];
 if(a.operation==='remove'){
  if(!status.here)return false;
  const remaining=status.marked.filter(mark=>mark.cell!==d.cell);
  if(remaining.length)record.waymarks=remaining;
  else delete record.waymarks;
  note(s,['現地の印を消した。','Removed the mark at this passage.','この みちの しるしを けした。']);
  return true;
 }
 if(a.operation!=='set'||!status.site||!status.available.includes(a.kind))return false;
 record.waymarks=[...status.marked.filter(mark=>mark.cell!==d.cell),{cell:d.cell,kind:a.kind}]
   .sort((x,y)=>WAYMARK_KINDS.indexOf(x.kind)-WAYMARK_KINDS.indexOf(y.kind));
 const name=WAYMARK_NAMES[a.kind];
 note(s,[name[0]+'を記録した。見取り図の行先から実際に戻れる。','Recorded '+name[1]+'. Select it on the itinerary to walk back.',(name[2]??name[0])+'を つけた。みとりずから あるいて もどれる。'],'good');
 return true;
}
export function validDungeonWaymarks(s:Adventure,validAddress:(place:Address)=>boolean){
 return Object.entries(s.floors).every(([key,r])=>{
  if(!r||r.waymarks===undefined)return true;
  const marks=r.waymarks,split=key.lastIndexOf('/'),town=key.slice(0,split),depth=Number(key.slice(split+1)),place=Object.hasOwn(s.knownTowns,town)?s.knownTowns[town]:undefined;
  if(r.layoutVersion!==2||!place||!validAddress(place)||addressKey(place)!==town||!Number.isSafeInteger(depth)||depth<1||floorKey(place,depth)!==key||depth>(s.deepest?.[town]??0)+1||
    !Array.isArray(marks)||marks.length<1||marks.length>WAYMARK_KINDS.length||!Array.isArray(r.seen))return false;
  const floor=generateFloor(place,depth,2),kinds=new Set<WaymarkKind>(),cells=new Set<number>();
  for(const mark of marks){
   if(!mark||typeof mark!=='object'||Array.isArray(mark)||Object.keys(mark).length!==2||!Object.hasOwn(mark,'cell')||!Object.hasOwn(mark,'kind')||
     !WAYMARK_KINDS.includes(mark.kind)||kinds.has(mark.kind)||cells.has(mark.cell)||!r.seen.includes(mark.cell)||
     !ordinary(place,depth,mark.cell,floor)||!unoccupied(r,mark.cell))return false;
   kinds.add(mark.kind);cells.add(mark.cell);
  }
  return true;
 });
}
