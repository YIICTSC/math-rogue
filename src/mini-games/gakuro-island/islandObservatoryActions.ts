import {getConditions,type IslandPoint,type IslandState} from './engine';
import {atIslandFacility} from './islandFacilityApproach';
import {freePositionAllowed,movementCell} from './freeMovement';
import {isSkyCardPhase,isSkyPhase,parseSkyLedger,SKY_CARD_PHASES,SKY_HOURS,type SkyPhase} from './islandObservatoryData';
export const SKY_ENTRY={x:3,z:5},SKY_CONSOLE={x:3,z:1};
const stands=[SKY_CONSOLE,{x:1,z:2},{x:5,z:2}];
const distance=(a:IslandPoint,b:IslandPoint)=>Math.abs(a.x-b.x)+Math.abs(a.z-b.z);
export const skyWalkable=(p:IslandPoint)=>Number.isInteger(p.x)&&Number.isInteger(p.z)&&p.x>=0&&p.x<7&&p.z>=0&&p.z<6&&!stands.some(x=>distance(x,p)===0);
export const besideSkyConsole=(p:IslandPoint)=>freePositionAllowed(p,skyWalkable)&&distance(movementCell(p),SKY_CONSOLE)===1;
export const skyOpen=(s:IslandState)=>{const hour=getConditions(s).hour;return hour>=SKY_HOURS.open&&hour<SKY_HOURS.close;};
export type SkyCode='recorded'|'already'|'wrong-sample'|'far'|'closed'|'unavailable'|'stale'|'save-failed';
export function recordSkyPhase(s:IslandState,p:IslandPoint,phase:SkyPhase):{code:SkyCode;next?:IslandState}{
 if(!atIslandFacility(s,'facility-sky')||!isSkyPhase(phase)||s.skyLedger&&!parseSkyLedger(s.skyLedger))return {code:'unavailable'};
 if(!besideSkyConsole(p))return {code:'far'};
 if(!skyOpen(s))return {code:'closed'};
 if(!isSkyCardPhase(phase))return {code:'wrong-sample'};
 if(s.skyLedger?.recorded.includes(phase))return {code:'already'};
 return {code:'recorded',next:{...s,skyLedger:{version:1,recorded:SKY_CARD_PHASES.filter(k=>k===phase||s.skyLedger?.recorded.includes(k))}}};
}
