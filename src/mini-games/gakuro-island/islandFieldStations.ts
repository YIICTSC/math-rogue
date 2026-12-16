import {getIslandPondTraversal} from './islandPondTopology';
import {projectIslandChannel} from './islandChannel';
import {canWalk,getTile,islandFarmSoil,islandHomeEntrance,islandHomeReservedCells,type IslandPoint,type IslandWorld,type IslandState} from './engine';

export type IslandFieldStationId='board'|'mail';
export interface IslandFieldStation extends IslandPoint {id:IslandFieldStationId}
const key=({x,z}:IslandPoint)=>x+','+z;
const dist=(a:IslandPoint,b:IslandPoint)=>Math.abs(a.x-b.x)+Math.abs(a.z-b.z);
const memo=new WeakMap<IslandWorld,readonly IslandFieldStation[]>();

/** Choose ground near the hall and home. These small props are walkable so an old
 * save, a route, or an edited island is never blocked by a newly introduced prop. */
export function islandFieldStations(world:IslandWorld):readonly IslandFieldStation[] {
 const known=memo.get(world);if(known)return known;
 const hall=world.entities.find(e=>e.id==='hall');
 const home=islandHomeEntrance(world);
 const occupied=new Set(world.entities.map(key));
 for(const plot of islandFarmSoil(world))occupied.add(key(plot));
 for(const cell of islandHomeReservedCells(world))occupied.add(key(cell));
 // Preserve the hall's front approach, which is used by seamless movement.
 if(hall)occupied.add(key({x:hall.x,z:hall.z+1}));
 const points:IslandFieldStation[]=[];
 function pick(id:IslandFieldStationId,anchor:IslandPoint,offsets:readonly [number,number][]){
   const point=offsets.map(([x,z])=>({id,x:anchor.x+x,z:anchor.z+z})).find(p=>{
     const tile=getTile(world,p.x,p.z);
     return tile&&(tile.terrain==='plaza'||tile.terrain==='grass'||tile.terrain==='path')&&!occupied.has(key(p))&&canWalk(world,p)
       &&!world.entities.some(e=>(e.kind==='hall'||e.kind==='shop'||e.kind==='facility')&&e.x===p.x&&e.z+1===p.z);
   });
   if(point){points.push(point);occupied.add(key(point));}
 }
 if(hall)pick('board',hall,[[1,1],[-1,1],[2,0],[-2,0],[1,0],[-1,0],[1,2],[-1,2],[0,2],[2,1],[-2,1]]);
 pick('mail',home,[[1,0],[-1,0],[1,1],[-1,1],[0,1],[2,0],[-2,0],[0,2],[2,1],[-2,1]]);
 memo.set(world,points);return points;
}

export function canUseIslandFieldStation(world:IslandWorld,id:IslandFieldStationId,position:IslandPoint){
 const station=islandFieldStations(world).find(item=>item.id===id);
 return Boolean(station&&canWalk(world,position)&&dist(station,position)<=1);
}

/** Same committed ground projection as the outdoor scene. */
export function islandFieldStationWorld(state:IslandState){
 return projectIslandChannel(getIslandPondTraversal(state,state.customPonds),state.customChannel);
}
