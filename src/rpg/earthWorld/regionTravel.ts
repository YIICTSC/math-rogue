import {MAP_WIDTH,MAP_HEIGHT} from '../worldDimensions';
import {createRegion,toGeo} from './core.mjs';
const KEY='learning-rogue-earth-next-region-v1';
export function neighborCoordinates(lat:number,lon:number,direction:'N'|'E'|'S'|'W'){const r=createRegion(lat,lon,512);const dx=direction==='E'?MAP_WIDTH:direction==='W'?-MAP_WIDTH:0,dz=direction==='N'?-MAP_HEIGHT:direction==='S'?MAP_HEIGHT:0;return toGeo(r,dx,dz);}
export function requestEarthTravel(lat:number,lon:number,direction:'N'|'E'|'S'|'W'){const p=neighborCoordinates(lat,lon,direction);sessionStorage.setItem(KEY,JSON.stringify(p));}
export function pendingEarthTravel():{lat:number;lon:number}|null{try{const raw=sessionStorage.getItem(KEY);if(!raw)return null;const p=JSON.parse(raw);if(typeof p.lat!=='number'||typeof p.lon!=='number')return null;createRegion(p.lat,p.lon,512);return {lat:p.lat,lon:p.lon};}catch{return null;}}
export function clearEarthTravel(){try{sessionStorage.removeItem(KEY);}catch{}}
