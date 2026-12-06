import {getConditions,type IslandState,type IslandPoint} from './engine';
import {atIslandFacility} from './islandFacilityApproach';
import {freePositionAllowed,movementCell} from './freeMovement';
import {CINEMA,CINEMA_HOURS,FILM_IDS,isFilm,parseCinemaLog,type Film} from './islandCinemaData';
export const CINEMA_ENTRY={x:3,z:5};
export const CINEMA_PROJECTOR={x:3,z:3};
export const CINEMA_SEATS=[{x:1,z:2},{x:2,z:2},{x:4,z:2},{x:5,z:2},{x:1,z:3},{x:2,z:3},{x:4,z:3},{x:5,z:3}];
export const cinemaWalkable=(p:IslandPoint)=>Number.isInteger(p.x)&&Number.isInteger(p.z)&&p.x>=0&&p.x<=6&&p.z>=1&&p.z<=5&&!CINEMA_SEATS.some(q=>p.x===q.x&&p.z===q.z);
export const atProjector=(p:IslandPoint)=>freePositionAllowed(p,cinemaWalkable)&&movementCell(p).x===CINEMA_PROJECTOR.x&&movementCell(p).z===CINEMA_PROJECTOR.z;
export const cinemaOpen=(s:IslandState)=>{const h=getConditions(s).hour;return h>=CINEMA_HOURS[0]&&h<CINEMA_HOURS[1];};
export const featuredFilm=(s:IslandState)=>FILM_IDS[(getConditions(s).day-1)%FILM_IDS.length];
export type CinemaResult='recorded'|'replay'|'order'|'closed'|'far'|'unavailable'|'stale'|'save-failed';
export function checkScreening(s:IslandState,p:IslandPoint,id:Film,order:readonly number[]):{code:CinemaResult;next?:IslandState}{
 if(!isFilm(id)||!atIslandFacility(s,CINEMA)||s.cinemaLog&&!parseCinemaLog(s.cinemaLog))return {code:'unavailable'};
 if(!cinemaOpen(s))return {code:'closed'};
 if(!atProjector(p))return {code:'far'};
 if(order.length!==3||order.some((n,i)=>n!==i))return {code:'order'};
 const old=s.cinemaLog?.watched??[];
 if(old.includes(id))return {code:'replay'};
 return {code:'recorded',next:{...s,cinemaLog:{version:1,watched:FILM_IDS.filter(f=>f===id||old.includes(f))}}};
}
