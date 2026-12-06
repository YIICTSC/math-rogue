import {movementCell} from './freeMovement';
import type {IslandPoint} from './engine';

export const GUIDE_HALL_FURNITURE=[
 {x:1,z:1,kind:'board'},{x:2,z:1,kind:'counter'},
 {x:4,z:1,kind:'shelf'},{x:5,z:1,kind:'bench'},{x:6,z:1,kind:'display'},
 {x:0,z:3,kind:'seat'},{x:6,z:3,kind:'seat'},
] as const;
export const GUIDE_HALL_STATIONS={learningBoard:{x:1,z:2},workshop:{x:5,z:2}} as const;
export type GuideHallStation=keyof typeof GUIDE_HALL_STATIONS;
export const GUIDE_HALL_DOOR={x:3,z:5};
export function walkGuideHall({x,z}:IslandPoint){
 if(!Number.isFinite(x)||!Number.isFinite(z)||x<-.22||x>6.22||z<-.22||z>5.22)return false;
 return GUIDE_HALL_FURNITURE.every(p=>Math.abs(p.x-x)>.62||Math.abs(p.z-z)>.62);
}
export function guideHallStation(point:IslandPoint):GuideHallStation|undefined{
 if(!walkGuideHall(point))return;
 const p=movementCell(point);
 return (Object.keys(GUIDE_HALL_STATIONS) as GuideHallStation[]).find(key=>{
  const spot=GUIDE_HALL_STATIONS[key];return spot.x===p.x&&spot.z===p.z;
 });
}
