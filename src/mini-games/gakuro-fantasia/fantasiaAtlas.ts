import {FANTASIA_EXTENT as E,FANTASIA_ROADS as roads,FANTASIA_SPAWN as spawn,fantasiaBlocked,fantasiaLocation,terrainHeight,yawAngle} from './fantasiaEngine';
import type {FantasiaPosition,FantasiaSnapshot} from './fantasiaEngine';

type Point = Pick<FantasiaPosition,'x'|'z'>;
export type AtlasState = {discovered:string[],waypoint:Point|null};
function marker(id:string,name:string,x:number,z:number){
 return {id,name,x,z,region:fantasiaLocation(x,z)};
}
export const ATLAS_MARKERS=[
 marker('start','旅立ちの道',spawn.x,spawn.z),
 marker('inn','宿の玄関',-7,13.25),
 marker('training','稽古場',5.4,17.4),
 marker('west','森の曲がり角',...roads[2][4]),
 marker('north','尾根の分岐点',...roads[0][7]),
 marker('gate','遺跡の入口',...roads[1][3]),
 marker('pass','峠の道しるべ',...roads[1][6]),
 marker('forest','森の奥道',...roads[2][6]),
 marker('summit','北の展望道',...roads[0][9]),
];
const distance=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.z-b.z);
function walkable({x,z}:Point){
 return Number.isFinite(x)&&Number.isFinite(z)&&Math.max(Math.abs(x),Math.abs(z))<E&&!fantasiaBlocked(x,z,terrainHeight(x,z));
}
export function createAtlas(raw?:unknown):AtlasState{
 const data=(raw&&typeof raw==='object'?raw:{}) as Partial<AtlasState>;
 const ids=Array.isArray(data.discovered)?data.discovered:[];
 const p=data.waypoint;
 return {discovered:ATLAS_MARKERS.filter(m=>ids.includes(m.id)).map(m=>m.id),
  waypoint:p&&walkable(p)?{x:p.x,z:p.z}:null};
}
export function discoverAtlas(state:AtlasState,p:Point):AtlasState{
 const found=ATLAS_MARKERS.filter(m=>distance(m,p)<=2&&!state.discovered.includes(m.id));
 const arrived=state.waypoint&&distance(state.waypoint,p)<=1;
 if(!found.length&&!arrived)return state;
 return {discovered:[...state.discovered,...found.map(m=>m.id)],waypoint:arrived?null:state.waypoint};
}
export function atlasBearing(state:AtlasState,p:FantasiaPosition){
 const w=state.waypoint;
 if(!w)return null;
 return {distance:distance(w,p),angle:yawAngle(Math.atan2(w.x-p.x,p.z-w.z)-p.yaw),region:fantasiaLocation(w.x,w.z)};
}
export function atlasTravel(state:AtlasState,id:string,snapshot:Pick<FantasiaSnapshot,'position'|'grounded'>,busy:boolean):FantasiaPosition|null{
 const m=ATLAS_MARKERS.find(m=>m.id===id);
 if(!m||busy||!snapshot.grounded||!state.discovered.includes(id)||!walkable(m)||distance(m,snapshot.position)<=2)return null;
 return {x:m.x,z:m.z,yaw:0,pitch:-.1};
}
