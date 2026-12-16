import type {IslandPoint} from './engine';

export type IslandDoorway = Readonly<{key:string; point:IslandPoint; direction?:'east'}>;

/** Meet a narrow door from its front; adjacent and sideways motion is still ordinary walking. */
export function crossesIslandDoor(from:IslandPoint,to:IslandPoint,door:IslandPoint,sign:1|-1,offset=.22):boolean {
 const a=sign*(from.z-door.z), b=sign*(to.z-door.z);
 if(!Number.isFinite(a)||!Number.isFinite(b)||b<=a||a>=offset||b<offset)return false;
 const x=from.x+(to.x-from.x)*(offset-a)/(b-a);
 return Number.isFinite(x)&&Math.abs(x-door.x)<=.32;
}

export function findIslandDoor<T extends IslandDoorway>(
 doors:readonly T[],from:IslandPoint,to:IslandPoint,skip?:string|null,
):T|undefined{
 // Outside doors look south, so the incoming movement passes toward world north.
 const swap=(p:IslandPoint):IslandPoint=>({x:p.z,z:p.x});
 return doors.find(d=>d.key!==skip&&(d.direction==='east'?crossesIslandDoor(swap(from),swap(to),swap(d.point),1):crossesIslandDoor(from,to,d.point,-1)));
}

/** The stand tile or one walkable cardinal step on its public-facing side. */
export function nearbyIslandDoors<T extends IslandDoorway>(
 doors:readonly T[],position:IslandPoint,walkable:(p:IslandPoint)=>boolean,
):T[]{
 if(!Number.isInteger(position.x)||!Number.isInteger(position.z)||!walkable(position))return [];
 const distance=(door:T)=>Math.abs(position.x-door.point.x)+Math.abs(position.z-door.point.z);
 return doors.filter(door=>
   distance(door)<=1&&
   (door.direction==='east'?position.x<=door.point.x:position.z>=door.point.z)&&
   walkable(door.point)
 ).sort((a,b)=>distance(a)-distance(b));
}
