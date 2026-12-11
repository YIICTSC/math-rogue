import {getConditions,type IslandPoint,type IslandState} from './engine';
import {atIslandFacility} from './islandFacilityApproach';
import {atRetailStand} from './islandRetailActions';
import {SALON,readHairLook,readSalonStyle,sameHairLook,type HairLook} from './islandSalonData';
export type SalonResult='styled'|'removed'|'unchanged'|'too-far'|'closed'|'stale'|'unavailable'|'save-failed';
export function salonRound(s:IslandState){
 const {season,day,hour}=getConditions(s);
 return {season,open:hour>=10&&hour<20,key:JSON.stringify([s.seed,s.mode,s.createdAt,s.avatar,day,season,s.salonStyle?.revision??0])};
}
export function confirmSalon(s:IslandState,p:IslandPoint,key:string,look:HairLook|undefined):{code:SalonResult;next?:IslandState}{
 if(!atIslandFacility(s,SALON)||(look!==undefined&&!readHairLook(look)))return {code:'unavailable'};
 const r=salonRound(s);if(!r.open)return {code:'closed'};
 if(!atRetailStand(p,1))return {code:'too-far'};
 if(key!==r.key)return {code:'stale'};
 if(sameHairLook(s.salonStyle?.look,look))return {code:'unchanged'};
 const salonStyle=readSalonStyle({version:1,revision:(s.salonStyle?.revision??0)+1,look});
 return salonStyle?{code:look?'styled':'removed',next:{...s,salonStyle}}:{code:'unavailable'};
}
