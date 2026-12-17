import {islandVisitWalkStart, type IslandVisitPreview} from './islandVisitPreview';
import {VISIT_MAX_PLAYERS,VISIT_MAX_SEAT_ID} from './islandVisitWire';

export const LIVE_WALK_DELAY=250;
const deltas={up:[0,-1],left:[-1,0],down:[0,1],right:[1,0]} as const;
export type IslandVisitLiveDirection=keyof typeof deltas;
export type IslandVisitLivePoint=Readonly<{x:number;z:number}>;
export type IslandVisitLivePlayer=IslandVisitLivePoint&Readonly<{slot:number}>;
export type IslandVisitLivePlot=IslandVisitLivePoint&Readonly<{style:'mint'|'cedar'|'navy'}>;
export type IslandVisitLiveView=Readonly<{self:number;map:IslandVisitPreview;players:readonly IslandVisitLivePlayer[];plots:readonly IslandVisitLivePlot[]}>;
const shape=(v:unknown,...keys:string[]):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v)&&
 Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));
const slot=(v:unknown):v is number=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=0&&v<=VISIT_MAX_SEAT_ID;
export const isIslandVisitLiveDirection=(v:unknown):v is IslandVisitLiveDirection=>typeof v==='string'&&Object.hasOwn(deltas,v);
export const isIslandVisitLivePoint=(map:IslandVisitPreview,x:unknown,z:unknown):boolean=>typeof x==='number'&&typeof z==='number'&&
 Number.isSafeInteger(x)&&Number.isSafeInteger(z)&&x>=0&&z>=0&&x<map.width&&z<map.height;
const same=(a:IslandVisitLivePoint,b:IslandVisitLivePoint)=>a.x===b.x&&a.z===b.z;
const dry=(map:IslandVisitPreview,x:number,z:number)=>{
 const t=isIslandVisitLivePoint(map,x,z)?map.terrain[z*map.width+x]:undefined;
 return t!==undefined&&t!=='sea'&&t!=='river';
};
export function stepIslandVisitLiveWalk(map:IslandVisitPreview,from:IslandVisitLivePoint,direction:IslandVisitLiveDirection,plots:readonly IslandVisitLivePlot[],nativeStep?:(from:IslandVisitLivePoint,to:IslandVisitLivePoint)=>boolean):IslandVisitLivePoint{
 if(!isIslandVisitLiveDirection(direction)||!dry(map,from.x,from.z))return from;
 const [dx,dz]=deltas[direction],to={x:from.x+dx,z:from.z+dz};
 return dry(map,to.x,to.z)&&!plots.some(p=>same(p,to))&&(!nativeStep||nativeStep(from,to))?to:from;
}
export function startIslandVisitLiveWalk(map:IslandVisitPreview,plots:readonly IslandVisitLivePlot[],nativeSpawn?:IslandVisitLivePoint):IslandVisitLivePoint|null{
 if(nativeSpawn)return dry(map,nativeSpawn.x,nativeSpawn.z)&&!plots.some(p=>same(p,nativeSpawn))?nativeSpawn:null;
 const ordinary=islandVisitWalkStart(map);
 if(ordinary&&!plots.some(p=>same(p,ordinary)))return ordinary;
 for(let z=0;z<map.height;z++)for(let x=0;x<map.width;x++)if(dry(map,x,z)&&!plots.some(p=>p.x===x&&p.z===z))return {x,z};
 return null;
}
export function readIslandVisitLiveMove(packet:unknown):IslandVisitLiveDirection|null{
 return shape(packet,'type','direction')&&packet.type==='live-move'&&isIslandVisitLiveDirection(packet.direction)?packet.direction:null;
}
export function readIslandVisitLiveView(packet:unknown,map:IslandVisitPreview):IslandVisitLiveView|null{
 if(!shape(packet,'type','self','players','plots')||packet.type!=='live-view'||!slot(packet.self)||
  !Array.isArray(packet.players)||!packet.players.length||packet.players.length>VISIT_MAX_PLAYERS||
  !Array.isArray(packet.plots)||packet.plots.length>3)return null;
 const players:IslandVisitLivePlayer[]=[],plots:IslandVisitLivePlot[]=[],slots=new Set<number>();
 for(const raw of packet.plots){
  if(!shape(raw,'x','z','style')||!dry(map,raw.x as number,raw.z as number)||
    !(raw.style==='mint'||raw.style==='cedar'||raw.style==='navy'))return null;
  const p:IslandVisitLivePlot={x:raw.x as number,z:raw.z as number,style:raw.style};
  if(plots.some(other=>same(other,p)))return null;
  plots.push(Object.freeze(p));
 }
 for(const raw of packet.players){
  if(!shape(raw,'slot','x','z')||!slot(raw.slot)||slots.has(raw.slot)||!dry(map,raw.x as number,raw.z as number))return null;
  const player={x:raw.x as number,z:raw.z as number,slot:raw.slot};
  if(plots.some(p=>same(p,player)))return null;
  slots.add(raw.slot);players.push(Object.freeze(player));
 }
 if(!slots.has(0)||!slots.has(packet.self))return null;
 return Object.freeze({self:packet.self,map,players:Object.freeze(players),plots:Object.freeze(plots)});
}
