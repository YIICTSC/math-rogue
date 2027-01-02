import type {Adventure} from './state';
import {fieldFloor,terrainAt} from './frontierWorld';
import {floorKey,neighbor} from './world';
export const TRAP_CROSS_TIMBER=2;
export type TrapCrossAction={type:'dungeon-trap-cross';cell:number;from:number;depth:number;revision:number};
/** Offers a material-cost alternative to the ordinary trap roll, using actual known geometry. */
export function trapCrossChoices(s:Adventure){
 const d=s.delve;
 if(!d||d.surface||d.encounter||s.hp<=0||s.fallenAt!==null)return [];
 const r=s.floors[floorKey(s.location,d.floor)];
 if(r?.layoutVersion!==2||!r.seen.includes(d.cell))return [];
 const floor=fieldFloor(s),locked=(floor.features[d.cell]==='runes'||floor.features[d.cell]==='trap')&&!r.cleared.includes(d.cell);
 return [0,1,2,3].flatMap(direction=>{
  const cell=neighbor(d.cell,direction);
  if(!floor.open.has(cell)||floor.features[cell]!=='trap'||r.cleared.includes(cell)||!(r.seen.includes(cell)||r.recon?.some(q=>q.cell===cell)))return [];
  const blocked=locked&&d.previous!==cell, wet=terrainAt(s,d.cell,d.floor,floor)!=='floor'||terrainAt(s,cell,d.floor,floor)!=='floor';
  const ready=!blocked&&!wet&&s.goods.timber>=TRAP_CROSS_TIMBER;
  return [{cell,direction,ready,reason:blocked?'blocked' as const:wet?'terrain' as const:s.goods.timber<TRAP_CROSS_TIMBER?'timber' as const:null}];
 });
}
