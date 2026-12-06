import type {IslandPoint,IslandState} from './engine';
import {atIslandFacility} from './islandFacilityApproach';
import {freePositionAllowed,movementCell} from './freeMovement';
import {ART_IDS,isIslandArt,parseMuseumArt,type IslandArt} from './museumArtData';

export const ART_ENTRY={x:4,z:5};
export const ART_CURATOR={x:4,z:3};
export const ART_FRAMES=Object.freeze(ART_IDS.map((id,i)=>({id,x:i*2+1,z:1})));
const dist=(a:IslandPoint,b:IslandPoint)=>Math.abs(a.x-b.x)+Math.abs(a.z-b.z);
export const artWalkable=(p:IslandPoint)=>Number.isInteger(p.x)&&Number.isInteger(p.z)&&p.x>=0&&p.x<9&&p.z>=0&&p.z<6&&dist(p,ART_CURATOR)!==0&&!ART_FRAMES.some(x=>dist(x,p)===0);
export const byArt=(p:IslandPoint,q:IslandPoint)=>freePositionAllowed(p,artWalkable)&&dist(movementCell(p),q)===1;
export type MuseumArtAction={kind:'mount'|'observe';id:IslandArt};
export type MuseumArtCode='mounted'|'studied'|'already'|'empty'|'far'|'unavailable'|'stale'|'save-failed';
export function actOnMuseumArt(s:IslandState,p:IslandPoint,a:MuseumArtAction):{code:MuseumArtCode;next?:IslandState}{
 if(!isIslandArt(a.id)||!atIslandFacility(s,'facility-museum')||s.museumArt&&!parseMuseumArt(s.museumArt))return {code:'unavailable'};
 const mounted=s.museumArt?.mounted??[],studied=s.museumArt?.studied??[];
 if(a.kind==='mount'){
  if(!byArt(p,ART_CURATOR))return {code:'far'};
  if(mounted.includes(a.id))return {code:'already'};
  return {code:'mounted',next:{...s,museumArt:{version:1,mounted:ART_IDS.filter(id=>id===a.id||mounted.includes(id)),studied}}};
 }
 if(a.kind==='observe'){
  const place=ART_FRAMES.find(x=>x.id===a.id)!;
  if(!byArt(p,place))return {code:'far'};
  if(!mounted.includes(a.id))return {code:'empty'};
  if(studied.includes(a.id))return {code:'already'};
  return {code:'studied',next:{...s,museumArt:{version:1,mounted,studied:ART_IDS.filter(id=>id===a.id||studied.includes(id))}}};
 }
 return {code:'unavailable'};
}
