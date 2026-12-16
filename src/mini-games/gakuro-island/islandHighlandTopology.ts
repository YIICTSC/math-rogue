import type {IslandPoint,IslandState,IslandWorld} from './engine';

export const ISLAND_HIGHLAND_HEIGHT=.6;
export const MAX_ISLAND_HIGHLANDS=12;
const EMPTY:readonly IslandPoint[]=Object.freeze([]);
const k=({x,z}:IslandPoint)=>x+','+z;
export const isHighlandPoint=(p:unknown):p is IslandPoint=>!!p&&typeof p==='object'&&!Array.isArray(p)&&
  Number.isSafeInteger((p as IslandPoint).x)&&Number.isSafeInteger((p as IslandPoint).z);
export const isIslandHighlandTile=(state:Pick<IslandState,'raisedTerrain'>,p:IslandPoint)=>
  state.raisedTerrain?.some(q=>q.x===p.x&&q.z===p.z)??false;
export function islandHighlandElevation(state:Pick<IslandState,'raisedTerrain'>,p:IslandPoint){
 return isIslandHighlandTile(state,p)?ISLAND_HIGHLAND_HEIGHT:0;
}
export interface HighlandContext {
 base:IslandWorld;world:IslandWorld;
 protectedKeys:ReadonlySet<string>;
 canWalk:(point:IslandPoint)=>boolean;
}
const near=({x,z}:IslandPoint)=>[{x:x+1,z},{x:x-1,z},{x,z:z+1},{x,z:z-1}];
const tileAt=(w:IslandWorld,x:number,z:number)=>x<0||z<0||x>=w.width||z>=w.height?undefined:w.tiles[z*w.width+x];
export function islandHighlandReach(ctx:HighlandContext,raised:readonly IslandPoint[]){
 const blocked=new Set(raised.map(k)),start=ctx.world.spawn;
 const seen=new Set<string>();
 if(blocked.has(k(start))||!ctx.canWalk(start))return seen;
 const queue=[start];seen.add(k(start));
 for(let i=0;i<queue.length;i++)for(const p of near(queue[i])){
  const id=k(p);
  if(!blocked.has(id)&&!seen.has(id)&&ctx.canWalk(p)){seen.add(id);queue.push(p);}
 }
 return seen;
}
export function canonicalIslandHighlands(points:readonly IslandPoint[]):readonly IslandPoint[]{
 return Object.freeze([...points].sort((a,b)=>a.z-b.z||a.x-b.x).map(({x,z})=>Object.freeze({x,z})));
}
export function islandHighlandSiteIssue(ctx:HighlandContext,p:IslandPoint,player:IslandPoint):'invalid-tile'|'occupied'|null {
 if(!isHighlandPoint(p)||tileAt(ctx.base,p.x,p.z)?.terrain!=='grass')return 'invalid-tile';
 if(k(p)===k(player)||ctx.protectedKeys.has(k(p))||!ctx.canWalk(p))return 'occupied';
 // High ground never occupies a natural or constructed water frontage.
 for(let z=p.z-1;z<=p.z+1;z++)for(let x=p.x-1;x<=p.x+1;x++){
  const t=tileAt(ctx.world,x,z);
  if(!t||t.terrain==='river'||t.terrain==='sea'||t.terrain==='bridge')return 'occupied';
 }
 return null;
}
export const preservesIslandHighlandReach=(ctx:HighlandContext,raised:readonly IslandPoint[],player:IslandPoint,
  baseline=islandHighlandReach(ctx,EMPTY))=>{
 const after=islandHighlandReach(ctx,raised), intentionallyBlocked=new Set(raised.map(k));
 return after.has(k(player))&&raised.every(p=>baseline.has(k(p)))&&
  [...baseline].every(key=>intentionallyBlocked.has(key)||after.has(key));
};
/** Save migration: pre-existing terrain wins. Check the complete canonical group
 * first to preserve legitimate contiguous groups regardless of placement order. */
export function normalizeIslandHighlands(raw:unknown,ctx:HighlandContext|null,player:IslandPoint):readonly IslandPoint[]{
 if(!Array.isArray(raw)||!raw.length||!ctx)return EMPTY;
 const unique=new Map<string,IslandPoint>();
 for(const p of raw.slice(0,128))if(isHighlandPoint(p)&&!islandHighlandSiteIssue(ctx,p,player))unique.set(k(p),p);
 const candidates=canonicalIslandHighlands([...unique.values()]).slice(0,MAX_ISLAND_HIGHLANDS);
 const baseline=islandHighlandReach(ctx,EMPTY);
 if(preservesIslandHighlandReach(ctx,candidates,player,baseline))return canonicalIslandHighlands(candidates);
 const safe:IslandPoint[]=[];
 for(const p of candidates)if(preservesIslandHighlandReach(ctx,[...safe,p],player,baseline))safe.push(p);
 return canonicalIslandHighlands(safe);
}
