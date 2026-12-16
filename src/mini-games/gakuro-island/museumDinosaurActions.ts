import type {IslandPoint,IslandState} from './engine';
import {atIslandFacility} from './islandFacilityApproach';
import {freePositionAllowed,movementCell} from './freeMovement';
import {DINO_IDS,isDino,parseDinoLedger,type DinosaurId} from './museumDinosaurData';

export const DINO_ENTRY={x:4,z:5};
export const DINO_TABLE={x:4,z:3};
export const DINO_PODIUMS=Object.freeze(DINO_IDS.map((id,i)=>({id,x:i*2+1,z:1})));
export const DINO_WIDTH=9,DINO_DEPTH=6;
const distance=(a:IslandPoint,b:IslandPoint)=>Math.abs(a.x-b.x)+Math.abs(a.z-b.z);
export const dinoWalkable=(p:IslandPoint)=>Number.isInteger(p.x)&&Number.isInteger(p.z)&&p.x>=0&&p.x<DINO_WIDTH&&p.z>=0&&p.z<DINO_DEPTH&&
 distance(p,DINO_TABLE)>0&&!DINO_PODIUMS.some(x=>distance(x,p)===0);
export const nearDino=(p:IslandPoint,q:IslandPoint)=>freePositionAllowed(p,dinoWalkable)&&distance(movementCell(p),q)===1;
export type DinoAction={kind:'restore';id:DinosaurId;answer:DinosaurId}|{kind:'observe';id:DinosaurId};
export type DinoCode='restored'|'observed'|'already'|'mismatch'|'empty'|'far'|'unavailable'|'stale'|'save-failed';
export function actOnDino(s:IslandState,p:IslandPoint,a:DinoAction):{code:DinoCode;next?:IslandState}{
 if(!isDino(a.id)||!atIslandFacility(s,'facility-museum')||s.dinoLedger&&!parseDinoLedger(s.dinoLedger))return {code:'unavailable'};
 const restored=s.dinoLedger?.restored??[],observed=s.dinoLedger?.observed??[];
 if(a.kind==='restore'){
  if(!nearDino(p,DINO_TABLE))return {code:'far'};
  if(restored.includes(a.id))return {code:'already'};
  if(!isDino(a.answer)||a.answer!==a.id)return {code:'mismatch'};
  return {code:'restored',next:{...s,dinoLedger:{version:1,restored:DINO_IDS.filter(id=>id===a.id||restored.includes(id)),observed}}};
 }
 if(a.kind==='observe'){
  if(!nearDino(p,DINO_PODIUMS.find(x=>x.id===a.id)!))return {code:'far'};
  if(!restored.includes(a.id))return {code:'empty'};
  if(observed.includes(a.id))return {code:'already'};
  return {code:'observed',next:{...s,dinoLedger:{version:1,restored,observed:DINO_IDS.filter(id=>id===a.id||observed.includes(id))}}};
 }
 return {code:'unavailable'};
}
