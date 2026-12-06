import {getConditions,type IslandState,type IslandPoint} from './engine';
import {atIslandFacility} from './islandFacilityApproach';
import {atRetailStand} from './islandRetailActions';
import {RESORT_HOURS,RESORT_MOOD_IDS,RESORT_SITE,RESORT_VIEW_IDS,readResortAlbum,type ResortMood,type ResortView} from './islandResortData';
export type ResortResult='recorded'|'updated'|'duplicate'|'too-far'|'closed'|'stale'|'unavailable'|'save-failed';
export function resortRound(s:IslandState){
 const {season,day,hour}=getConditions(s);
 return {season,open:hour>=RESORT_HOURS[0]&&hour<RESORT_HOURS[1],key:JSON.stringify([s.mode,s.seed,s.createdAt,day,season])};
}
export function recordResort(s:IslandState,p:IslandPoint,key:string,view:ResortView,mood:ResortMood):{code:ResortResult;next?:IslandState}{
 if(!atIslandFacility(s,RESORT_SITE)||!RESORT_VIEW_IDS.includes(view)||!RESORT_MOOD_IDS.includes(mood))return {code:'unavailable'};
 const r=resortRound(s);
 if(!r.open)return {code:'closed'};
 if(key!==r.key)return {code:'stale'};
 if(!atRetailStand(p,RESORT_VIEW_IDS.indexOf(view)))return {code:'too-far'};
 const prior=s.resortAlbum?.cards.find(c=>c.season===r.season);
 if(prior?.view===view&&prior.mood===mood)return {code:'duplicate'};
 const resortAlbum=readResortAlbum({version:1,cards:[...(s.resortAlbum?.cards??[]).filter(c=>c.season!==r.season),{season:r.season,view,mood}]});
 return {code:prior?'updated':'recorded',next:{...s,resortAlbum}};
}
