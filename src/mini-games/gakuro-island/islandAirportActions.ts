import {getConditions,type IslandPoint,type IslandState} from './engine';
import {atIslandFacility} from './islandFacilityApproach';
import {atRetailStand} from './islandRetailActions';
import {AIR_CARGO,AIR_HOURS,AIR_SEASONS,AIR_SITE,AIR_TARGET,readAirPassport,type AirCargo} from './islandAirportData';
export type AirResult='ready'|'recorded'|'wrong-route'|'wrong-weight'|'too-far'|'closed'|'stale'|'unavailable'|'duplicate'|'save-failed';
export function airRound(s:IslandState){
 const {season,day,hour}=getConditions(s),route=AIR_SEASONS.indexOf(season);
 return {season,route,target:AIR_TARGET[route],open:hour>=AIR_HOURS[0]&&hour<AIR_HOURS[1],key:JSON.stringify([s.mode,s.seed,s.createdAt,day,season])};
}
export function airWeight(items:readonly AirCargo[]){
 if(items.length>3||new Set(items).size!==items.length)return -1;
 return items.reduce((sum,id)=>{const row=AIR_CARGO.find(c=>c.id===id);return sum<0||!row?-1:sum+row.weight;},0);
}
export function checkAirRoute(s:IslandState,p:IslandPoint,key:string,route:number,cargo:readonly AirCargo[],station:0|1|2):{code:AirResult;next?:IslandState}{
 if(!atIslandFacility(s,AIR_SITE))return {code:'unavailable'};
 const t=airRound(s);
 if(!t.open)return {code:'closed'};
 if(key!==t.key)return {code:'stale'};
 if(!atRetailStand(p,station))return {code:'too-far'};
 if(route!==t.route)return {code:'wrong-route'};
 if(station>=1&&(cargo.length!==2||airWeight(cargo)!==t.target))return {code:'wrong-weight'};
 if(station!==2)return {code:'ready'};
 if(s.airPassport?.postcards.includes(t.season))return {code:'duplicate'};
 const airPassport=readAirPassport({version:1,postcards:[...(s.airPassport?.postcards??[]),t.season]});
 return {code:'recorded',next:{...s,airPassport}};
}
