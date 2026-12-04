import type {IslandPoint,IslandState} from './engine';
import {homeFurnitureCells,type HomeFurniture,type HomeRoom} from './homeLayout';

export const ISLAND_VILLA_ROOM:HomeRoom={level:0,width:5,depth:5,door:{x:2,z:4}};
export const ISLAND_VILLA_ITEMS=['bench','lantern'] as const;
export type VillaItem=(typeof ISLAND_VILLA_ITEMS)[number];
export type VillaPiece=HomeFurniture&{item:VillaItem};
export type VillaPlan={phase:'design'|'finished';pieces:readonly VillaPiece[]};
export type VillaIdentity=Pick<IslandState,'mode'|'seed'|'createdAt'>;
export type VillaEdit=
 | {kind:'place'|'move';item:VillaItem;point:IslandPoint}
 | {kind:'rotate'|'remove';item:VillaItem}
 | {kind:'finish'|'remodel'};
const eq=(a:IslandPoint,b:IslandPoint)=>a.x===b.x&&a.z===b.z;
const key=(p:IslandPoint)=>p.x+','+p.z;
const inside=(p:IslandPoint)=>Number.isInteger(p.x)&&Number.isInteger(p.z)&&p.x>=0&&p.z>=0&&p.x<ISLAND_VILLA_ROOM.width&&p.z<ISLAND_VILLA_ROOM.depth;
export function canUseVillaLayout(pieces:readonly VillaPiece[]){
 const door=ISLAND_VILLA_ROOM.door,blocked=new Set<string>(),items=new Set<VillaItem>();
 for(const p of pieces){
  if(!ISLAND_VILLA_ITEMS.includes(p.item)||items.has(p.item)||![0,1,2,3].includes(p.rotation))return false;
  items.add(p.item);
  for(const cell of homeFurnitureCells(p)){
   if(!inside(cell)||eq(door,cell)||blocked.has(key(cell)))return false;
   blocked.add(key(cell));
  }
 }
 const open=[door],reached=new Set(open.map(key));
 for(let i=0;i<open.length;i++){
  const {x,z}=open[i];
  for(const point of [{x:x+1,z},{x:x-1,z},{x,z:z+1},{x,z:z-1}]){
   const id=key(point);
   if(inside(point)&&!blocked.has(id)&&!reached.has(id)){reached.add(id);open.push(point);}
  }
 }
 return reached.size+blocked.size===ISLAND_VILLA_ROOM.width*ISLAND_VILLA_ROOM.depth;
}
export const villaPieceAt=(plan:VillaPlan,point:IslandPoint)=>plan.pieces.find(piece=>homeFurnitureCells(piece).some(p=>eq(p,point)));
export const emptyVilla=():VillaPlan=>({phase:'design',pieces:[]});
export function editVilla(plan:VillaPlan,action:VillaEdit):VillaPlan{
 if(action.kind==='remodel')return plan.phase==='finished'?{...plan,phase:'design'}:plan;
 if(plan.phase!=='design')return plan;
 if(action.kind==='finish')return plan.pieces.length===ISLAND_VILLA_ITEMS.length?{...plan,phase:'finished'}:plan;
 if(!('item' in action)||!ISLAND_VILLA_ITEMS.includes(action.item))return plan;
 const existing=plan.pieces.find(p=>p.item===action.item);
 const rest=plan.pieces.filter(p=>p.item!==action.item);
 let next:VillaPiece;
 switch(action.kind){
  case 'remove':return existing&&canUseVillaLayout(rest)?{...plan,pieces:rest}:plan;
  case 'rotate':if(!existing)return plan;next={...existing,rotation:((existing.rotation+1)%4) as VillaPiece['rotation']};break;
  case 'move':if(!existing||eq(existing,action.point))return plan;next={...existing,x:action.point.x,z:action.point.z};break;
  case 'place':if(existing)return plan;next={item:action.item,x:action.point.x,z:action.point.z,rotation:0};break;
 }
 const pieces=[...rest,next];
 return canUseVillaLayout(pieces)?{...plan,pieces}:plan;
}
