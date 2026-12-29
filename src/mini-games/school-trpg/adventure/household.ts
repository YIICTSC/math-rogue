import type {Garden} from './state';
import {PANTRY_PROPS} from './pantry';
import {canStand,canWalk,EDGE_DIRECTIONS,footprint,propFor,roomKey,shapeOf,terrainLevel,wallAt,yardNeighbor,yardRooms,yardSide} from './plot';

export const HOUSEHOLD_BED=10000184;
export const HOUSEHOLD_TABLE=10000188;
const seats=new Set([32,10000036]);
export const STUDY_DESKS=new Set([10000132,20000052]); // lectern or floral reading stand
export const STUDY_SHELF=10000196;
export const SHOP_COUNTERS=new Set([10000204,10000100,10000108,10000180]);
export type ShopSpot=Omit<HouseholdSpot,'service'>;
export type HouseholdService='sleep'|'meal'|'study'|'pantry-meal';
export type HouseholdSpot={service:HouseholdService;cell:number;room:string;name:string;furniture:number};

// Doors can be opened by the walker. A window, solid wall, submerged floor or
// unconnected raised platform must never qualify as an entrance.
function inspectHome(home:Garden){
 const side=yardSide(home.plot),rooms=yardRooms(home);
 const indoors=new Set(rooms.flatMap(r=>r.cells));
 const walls=home.walls&&Object.fromEntries(Object.entries(home.walls).map(([id,wall])=>[id,wall.kind==='door'?{...wall,open:true}:wall]));
 const reach=new Set<number>(),queue:number[]=[];
 for(let c=0;c<side*side;c++){
  if(indoors.has(c)||!canStand(home.plot,c,home.water))continue;
  if(EDGE_DIRECTIONS.some(d=>yardNeighbor(c,d,side)<0&&(!wallAt(walls,c,d,side)||wallAt(walls,c,d,side)?.kind==='door'))){reach.add(c);queue.push(c);}
 }
 for(let i=0;i<queue.length;i++)for(const d of EDGE_DIRECTIONS){
  const next=yardNeighbor(queue[i],d,side);
  if(next>=0&&!reach.has(next)&&canWalk(home.plot,queue[i],next,home.terrain,home.water,walls)){reach.add(next);queue.push(next);}
 }
 // At a plot-edge door, stepping directly in from the town is possible.
 for(const r of rooms)for(const c of r.cells)if(canStand(home.plot,c,home.water)&&EDGE_DIRECTIONS.some(d=>yardNeighbor(c,d,side)<0&&wallAt(walls,c,d,side)?.kind==='door')&&!reach.has(c)){reach.add(c);queue.push(c);}
 for(let i=0;i<queue.length;i++)for(const d of EDGE_DIRECTIONS){
  const next=yardNeighbor(queue[i],d,side);
  if(next>=0&&!reach.has(next)&&canWalk(home.plot,queue[i],next,home.terrain,home.water,walls)){reach.add(next);queue.push(next);}
 }
 const props=(home.plot??[]).flatMap((stack,idx)=>{
  const n=stack.at(-1);if(n===undefined||!propFor(n))return [];
  return [{id:propFor(n)!.id,idx,cells:footprint(idx,n,side)}];
 });
 const level=(c:number)=>terrainLevel(home.terrain,c)+(home.plot?.[c]??[]).filter(n=>shapeOf(n)===2).length;
 const touches=(c:number,tiles:number[])=>EDGE_DIRECTIONS.some(d=>{
  const n=yardNeighbor(c,d,side);
  return tiles.includes(n)&&level(c)===level(n)&&!wallAt(home.walls,c,d,side);
 });
 const spots:HouseholdSpot[]=[],shops:ShopSpot[]=[],greenhouseBeds=new Set<number>();
 for(const r of rooms){
  const key=roomKey(r),settings=home.roomSettings?.[key];
  if(!settings||r.roofHeight===null)continue;
  const inside=props.filter(p=>p.cells.every(c=>r.cells.includes(c)));
  // A bookcase is not merely a room decoration: it must be reachable from
  // the actual reading desk without leaving the room. A dining cabinet
  // likewise needs a real usable path from the serving table. Respect the
  // walkability, height and opened-door topology of the household entrance.
  const roomCells=new Set(r.cells),shelves=inside.filter(p=>p.id===STUDY_SHELF),cabinets=inside.filter(p=>PANTRY_PROPS.has(p.id));
  const furnitureReachable=(start:number,targets:typeof inside)=>{
   if(!targets.length)return false;
   const seen=new Set([start]),pending=[start];
   for(let i=0;i<pending.length;i++){
    const cell=pending[i];
    if(targets.some(p=>touches(cell,p.cells)))return true;
    for(const d of EDGE_DIRECTIONS){const next=yardNeighbor(cell,d,side);
     if(roomCells.has(next)&&!seen.has(next)&&canWalk(home.plot,cell,next,home.terrain,home.water,walls)){seen.add(next);pending.push(next);}
    }
   }
   return false;
  };
  // A real sheltered growing room requires a closed door, exterior daylight,
  // and accessible irrigation and planter/bush in that same room.
  if(settings.purpose==='greenhouse'&&r.boundary.some(id=>home.walls?.[id]?.kind==='door')&&
     r.boundary.every(id=>home.walls?.[id]?.kind!=='door'||!home.walls[id].open)&&
     r.cells.some(c=>EDGE_DIRECTIONS.some(d=>wallAt(home.walls,c,d,side)?.kind==='window'&&!indoors.has(yardNeighbor(c,d,side))))){
   const irrigators=inside.filter(p=>p.id===10000060||p.id===10000016||p.id===20000168);
   const plants=inside.filter(p=>p.id===10000140||p.id===10000076||p.id===20000160);
   for(const plant of plants){
    if(r.cells.some(cell=>reach.has(cell)&&touches(cell,plant.cells)&&furnitureReachable(cell,irrigators)))greenhouseBeds.add(plant.idx);
   }
  }
  for(const cell of r.cells.filter(c=>reach.has(c))){
   if(settings.purpose==='shop'){
    for(const counter of inside.filter(p=>SHOP_COUNTERS.has(p.id)&&touches(cell,p.cells)))shops.push({cell,room:key,name:settings.name,furniture:counter.idx});
   }
   if(settings.purpose==='living'||settings.purpose==='guest'){
    for(const bed of inside.filter(p=>p.id===HOUSEHOLD_BED&&touches(cell,p.cells)))spots.push({service:'sleep',cell,room:key,name:settings.name,furniture:bed.idx});
   }
   if(settings.purpose==='study'&&furnitureReachable(cell,shelves)){
    for(const desk of inside.filter(p=>STUDY_DESKS.has(p.id)&&touches(cell,p.cells)))spots.push({service:'study',cell,room:key,name:settings.name,furniture:desk.idx});
   }
   if(settings.purpose==='living'||settings.purpose==='dining'){
    for(const table of inside.filter(p=>p.id===HOUSEHOLD_TABLE&&touches(cell,p.cells))){
     // The table and a real usable seat must both be within the same room.
     if(inside.some(p=>seats.has(p.id)&&touches(cell,p.cells))){
      spots.push({service:'meal',cell,room:key,name:settings.name,furniture:table.idx});
      if(settings.purpose==='dining'&&furnitureReachable(cell,cabinets))spots.push({service:'pantry-meal',cell,room:key,name:settings.name,furniture:table.idx});
     }
    }
   }
  }
 }
 return {spots,greenhouseBeds,shops};
}
export const householdSpots=(home:Garden)=>inspectHome(home).spots;
export const shopSpots=(home:Garden)=>Object.values(home.roomSettings??{}).some(s=>s.purpose==='shop')?inspectHome(home).shops:[];
export const greenhouseBeds=(home:Garden)=>Object.values(home.roomSettings??{}).some(s=>s.purpose==='greenhouse')?inspectHome(home).greenhouseBeds:new Set<number>();
