import type {Garden} from './state';
import {canStand,canWalk,EDGE_DIRECTIONS,footprint,propFor,roomKey,shapeOf,terrainLevel,wallAt,yardNeighbor,yardRooms,yardSide} from './plot';

export const HOUSEHOLD_BED=10000184;
export const HOUSEHOLD_TABLE=10000188;
const seats=new Set([32,10000036]);
export type HouseholdService='sleep'|'meal';
export type HouseholdSpot={service:HouseholdService;cell:number;room:string;name:string;furniture:number};

// Doors can be opened by the walker. A window, solid wall, submerged floor or
// unconnected raised platform must never qualify as an entrance.
export function householdSpots(home:Garden):HouseholdSpot[]{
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
 const spots:HouseholdSpot[]=[];
 for(const r of rooms){
  const key=roomKey(r),settings=home.roomSettings?.[key];
  if(!settings||r.roofHeight===null)continue;
  const inside=props.filter(p=>p.cells.every(c=>r.cells.includes(c)));
  for(const cell of r.cells.filter(c=>reach.has(c))){
   if(settings.purpose==='living'||settings.purpose==='guest'){
    for(const bed of inside.filter(p=>p.id===HOUSEHOLD_BED&&touches(cell,p.cells)))spots.push({service:'sleep',cell,room:key,name:settings.name,furniture:bed.idx});
   }
   if(settings.purpose==='living'){
    for(const table of inside.filter(p=>p.id===HOUSEHOLD_TABLE&&touches(cell,p.cells))){
     // The table and a real usable seat must both be within the same room.
     if(inside.some(p=>seats.has(p.id)&&touches(cell,p.cells)))spots.push({service:'meal',cell,room:key,name:settings.name,furniture:table.idx});
    }
   }
  }
 }
 return spots;
}
