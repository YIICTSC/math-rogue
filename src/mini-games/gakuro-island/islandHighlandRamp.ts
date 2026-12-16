import type {IslandPoint,IslandState} from './engine';
import {ISLAND_HIGHLAND_HEIGHT,isHighlandPoint,isIslandHighlandTile,islandHighlandReach,type HighlandContext} from './islandHighlandTopology';

export type HighlandAccessStyle='slope'|'stairs';
export type IslandHighlandRamp=Readonly<IslandPoint&{dx:number;dz:number;style?:'stairs'}>;
export const ISLAND_STAIR_TREADS=5;
/** One shared profile for the raised treads and the actor's actual elevation. */
export function islandHighlandAccessRise(progress:number,style?:'stairs'){
 const fraction=Math.max(0,Math.min(1,progress));
 return (style==='stairs'?Math.min(ISLAND_STAIR_TREADS-1,Math.floor(fraction*ISLAND_STAIR_TREADS))/(ISLAND_STAIR_TREADS-1):fraction)*ISLAND_HIGHLAND_HEIGHT;
}
type SurfaceState=Pick<IslandState,'raisedTerrain'|'highlandRamp'>;
const key=({x,z}:IslandPoint)=>x+','+z;
const same=(a:IslandPoint,b:IslandPoint)=>a.x===b.x&&a.z===b.z;
const distance=(a:IslandPoint,b:IslandPoint)=>Math.abs(a.x-b.x)+Math.abs(a.z-b.z);
const adjacent=({x,z}:IslandPoint)=>[{x:x+1,z},{x:x-1,z},{x,z:z+1},{x,z:z-1}];
export function rampLandings(r:IslandHighlandRamp){
 return {low:{x:r.x-r.dx,z:r.z-r.dz},high:{x:r.x+r.dx,z:r.z+r.dz}};
}
export function isIslandHighlandRampAccess(state:Pick<IslandState,'highlandRamp'>,p:IslandPoint){
 const r=state.highlandRamp;
 return !!r&&(same(p,r)||same(p,rampLandings(r).low));
}
export function isIslandHighlandUpperSurface(state:SurfaceState,p:IslandPoint){
 return isIslandHighlandTile(state,p)||!!state.highlandRamp&&same(state.highlandRamp,p);
}
export function islandSurfaceElevation(state:SurfaceState,point:IslandPoint){
 const center={x:Math.round(point.x),z:Math.round(point.z)},r=state.highlandRamp;
 if(r&&same(r,center)){
  const fraction=.5+(point.x-r.x)*r.dx+(point.z-r.z)*r.dz;
  return islandHighlandAccessRise(fraction,r.style);
 }
 return isIslandHighlandTile(state,center)?ISLAND_HIGHLAND_HEIGHT:0;
}

/** Pure edge gate for real walking. A ramp admits only the two axial landings;
 * no corner flips, diagonal shortcuts or unloaded/blocked ground on either end. */
export function canStepOnIslandSurface(state:SurfaceState,from:IslandPoint,to:IslandPoint,walk:(point:IslandPoint)=>boolean){
 if(!isHighlandPoint(from)||!isHighlandPoint(to)||distance(from,to)!==1||!walk(from)||!walk(to))return false;
 const r=state.highlandRamp,a=isIslandHighlandTile(state,from),b=isIslandHighlandTile(state,to);
 if(r&&(same(r,from)||same(r,to))){
  const neighbor=same(r,from)?to:from,{low,high}=rampLandings(r);
  return same(neighbor,low)?!isIslandHighlandTile(state,neighbor):same(neighbor,high)&&isIslandHighlandTile(state,neighbor);
 }
 return a===b&&(!a||!!r);
}
export function islandHighlandRampReach(state:SurfaceState,ctx:HighlandContext){
 const start=ctx.world.spawn,r=state.highlandRamp,seen=new Set<string>();
 if(!ctx.canWalk(start)||isIslandHighlandTile(state,start)||r&&same(r,start))return seen;
 const queue=[start];seen.add(key(start));
 for(let i=0;i<queue.length;i++)for(const neighbor of adjacent(queue[i])){
  const id=key(neighbor);
  if(!seen.has(id)&&canStepOnIslandSurface(state,queue[i],neighbor,ctx.canWalk)){seen.add(id);queue.push(neighbor);}
 }
 return seen;
}
export type HighlandRampIssue='invalid-tile'|'occupied'|'needs-highland'|'would-block';
export function makeIslandHighlandRamp(raw:unknown):IslandHighlandRamp|undefined{
 if(!isHighlandPoint(raw))return;
 const {x,z,dx,dz,style}=raw as IslandHighlandRamp;
 if(style!==undefined&&style!=='stairs')return;
 if(!Number.isSafeInteger(dx)||!Number.isSafeInteger(dz)||Math.abs(dx)+Math.abs(dz)!==1)return;
 return Object.freeze({x,z,dx,dz,...(style==='stairs'?{style}: {})});
}
export function islandHighlandRampIssue(state:SurfaceState,ctx:HighlandContext,r:IslandHighlandRamp,position:IslandPoint):HighlandRampIssue|null {
 const {low,high}=rampLandings(r);
 if(!isIslandHighlandTile(state,high)||isIslandHighlandTile(state,r)||isIslandHighlandTile(state,low))return 'needs-highland';
 const base=(p:IslandPoint)=>p.x>=0&&p.z>=0&&p.x<ctx.base.width&&p.z<ctx.base.height?ctx.base.tiles[p.z*ctx.base.width+p.x]:undefined;
 if(base(r)?.terrain!=='grass'||base(low)?.terrain!=='grass')return 'invalid-tile';
 for(const p of [low,r,high])if(!ctx.canWalk(p)||ctx.protectedKeys.has(key(p)))return 'occupied';
 for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++){
  const p={x:r.x+dx,z:r.z+dz};
  if(!base(p)||base(p)?.terrain==='river'||base(p)?.terrain==='sea'||base(p)?.terrain==='bridge')return 'occupied';
 }
 const flat=islandHighlandReach(ctx,state.raisedTerrain??[]);
 const reach=islandHighlandRampReach({...state,highlandRamp:r},ctx);
 if(!reach.has(key(high))||!reach.has(key(position))||[...flat].some(id=>!reach.has(id)))return 'would-block';
 return null;
}
