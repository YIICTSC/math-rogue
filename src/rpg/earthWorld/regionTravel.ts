import {MAP_WIDTH,MAP_HEIGHT} from '../worldDimensions';
import {createRegion,toGeo} from './core.mjs';
import {earthRegionId,type EarthTerrain} from './localTerrain';
import {readWorldSave,listEarthWorlds,type RpgWorldSave} from '../worldSave';
const KEY='learning-rogue-earth-next-region-v1';
export function neighborCoordinates(lat:number,lon:number,direction:'N'|'E'|'S'|'W'){const r=createRegion(lat,lon,512);const dx=direction==='E'?MAP_WIDTH:direction==='W'?-MAP_WIDTH:0,dz=direction==='N'?-MAP_HEIGHT:direction==='S'?MAP_HEIGHT:0;return toGeo(r,dx,dz);}
export function requestEarthTravel(lat:number,lon:number,direction:'N'|'E'|'S'|'W',source:EarthTerrain['source']='standard'){const p=neighborCoordinates(lat,lon,direction);sessionStorage.setItem(KEY,JSON.stringify({...p,direction,source}));}
export type EarthTravelRequest={lat:number;lon:number;direction?:'N'|'E'|'S'|'W';source?:EarthTerrain['source']};
export function pendingEarthTravel():EarthTravelRequest|null{try{const raw=sessionStorage.getItem(KEY);if(!raw)return null;const p=JSON.parse(raw);if(typeof p.lat!=='number'||typeof p.lon!=='number')return null;createRegion(p.lat,p.lon,512);return {lat:p.lat,lon:p.lon,direction:['N','E','S','W'].includes(p.direction)?p.direction:undefined,source:p.source==='detail'?'detail':'standard'};}catch{return null;}}
export function clearEarthTravel(){try{sessionStorage.removeItem(KEY);}catch{}}

// The old local tangent projection has centimetre-level round-trip error. Exact ID wins;
// a unique saved anchor within 0.5 m is a travel-only fallback, never used to overwrite saves.
export function nearbyRegionDistance(a:{lat:number;lon:number},b:{lat:number;lon:number}){const dx=((a.lon-b.lon+540)%360)-180,dy=a.lat-b.lat;return 111195*Math.hypot(dy,dx*Math.cos((a.lat+b.lat)*Math.PI/360));}
export async function findTravelSave(target:EarthTravelRequest):Promise<RpgWorldSave|null>{
 const exact=await readWorldSave(`earth:${earthRegionId(target.lat,target.lon)}`);if(exact)return exact;
 const rows=(await listEarthWorlds()).filter(r=>nearbyRegionDistance(r,target)<=.5);
 if(rows.length!==1)return null;return readWorldSave(rows[0].slot);
}
