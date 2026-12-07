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
