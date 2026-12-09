import type {Terrain} from './engine';
import type {IslandVisitPreview} from './islandVisitPreview';
const terrainSet:ReadonlySet<string>=new Set(['grass','sand','sea','river','bridge','plaza','path']);
export const VISIT_CODE=/^[A-F0-9]{16}$/;
export const VISIT_SESSION=/^[A-Za-z0-9_-]{43}$/;
export const VISIT_MAX_MS=15*60_000;
export const VISIT_REJOIN_MS=45_000;
export const VISIT_MAX_GUESTS=3;
export const VISIT_TRIAL_SIZES=[4,8,10,12] as const;
export type VisitTrialSize=typeof VISIT_TRIAL_SIZES[number];
export const VISIT_TRIAL_MAX_GUESTS=11;
export function readVisitTrialSize(v:unknown):VisitTrialSize|null{
 return v===4||v===8||v===10||v===12?v:null;
}
export function visitRecord(value:unknown):Record<string,unknown>|null{
 return value!==null&&typeof value==='object'&&!Array.isArray(value)?value as Record<string,unknown>:null;
}
export function readIslandVisitWire(input:unknown):IslandVisitPreview|null{
 const data=visitRecord(input);
 if(!data||Object.keys(data).length!==5||data.version!==1||data.access!=='view-only')return null;
 const {width,height,terrain}=data;
 if(typeof width!=='number'||typeof height!=='number'||!Number.isSafeInteger(width)||!Number.isSafeInteger(height)
  ||width<1||height<1||width>64||height>64||!Array.isArray(terrain)||terrain.length!==width*height)return null;
 const copy:Terrain[]=[];
 for(const cell of terrain){if(typeof cell!=='string'||!terrainSet.has(cell))return null;copy.push(cell as Terrain);}
 return Object.freeze({version:1,access:'view-only',width,height,terrain:Object.freeze(copy)});
}
