import {OUTDOOR_THEME_COSTS} from './islandOutdoorThemeCatalog';
import type {IslandPoint,IslandState,IslandWorld} from './engine';

export const MAX_ISLAND_OUTDOOR_FIXTURES=12;
export const OUTDOOR_FIXTURE_COSTS={
 ...OUTDOOR_THEME_COSTS,
 'low-fence':{wood:2,stone:0},
 'flower-planter':{wood:2,stone:1},
 'wayfinding-sign':{wood:1,stone:1},
 'outdoor-bench':{wood:3,stone:1},
 'outdoor-lantern':{wood:1,stone:2},
} as const;
export type IslandOutdoorFixtureId=keyof typeof OUTDOOR_FIXTURE_COSTS;
export type IslandOutdoorRotation=0|1|2|3;
export type IslandOutdoorFixture=Readonly<IslandPoint&{fixture:IslandOutdoorFixtureId;rotation:IslandOutdoorRotation;lit?:true}>;
export type IslandOutdoorContext={
 base:IslandWorld;walk:IslandWorld;protectedKeys:ReadonlySet<string>;
 canWalk:(w:IslandWorld,point:IslandPoint)=>boolean;
};
const EMPTY:readonly IslandOutdoorFixture[]=Object.freeze([]);
const key=({x,z}:IslandPoint)=>x+','+z;
const neighbors=({x,z}:IslandPoint)=>[{x:x-1,z},{x:x+1,z},{x,z:z-1},{x,z:z+1}];
const object=(value:unknown):value is Record<string,unknown>=>!!value&&typeof value==='object'&&!Array.isArray(value);
export const isIslandOutdoorPoint=(value:unknown):value is IslandPoint=>object(value)&&Number.isSafeInteger(value.x)&&Number.isSafeInteger(value.z);
export const isIslandOutdoorFixtureId=(value:unknown):value is IslandOutdoorFixtureId=>
 typeof value==='string'&&Object.hasOwn(OUTDOOR_FIXTURE_COSTS,value);
const validRotation=(x:unknown):x is IslandOutdoorRotation=>x===0||x===1||x===2||x===3;
export const isIslandOutdoorOccupied=(state:Pick<IslandState,'outdoorFixtures'>,p:IslandPoint)=>
  state.outdoorFixtures?.some(q=>p.x===q.x&&p.z===q.z)??false;
const tileAt=(w:IslandWorld,x:number,z:number)=>x<0||z<0||x>=w.width||z>=w.height?undefined:w.tiles[z*w.width+x];
function reach(ctx:IslandOutdoorContext,blocked:ReadonlySet<string>){
 const start=ctx.walk.spawn;
 const seen=new Set<string>();
 if(blocked.has(key(start))||!ctx.canWalk(ctx.walk,start))return seen;
 const queue=[start];seen.add(key(start));
 for(let i=0;i<queue.length;i++)for(const p of neighbors(queue[i])){
  const k=key(p);
  if(!seen.has(k)&&!blocked.has(k)&&ctx.canWalk(ctx.walk,p)){seen.add(k);queue.push(p);}
 }
 return seen;
}
export type OutdoorPlacementIssue='invalid-tile'|'occupied'|'would-block';
export function islandOutdoorSiteIssue(ctx:IslandOutdoorContext,p:IslandPoint,others:readonly IslandOutdoorFixture[],
  player:IslandPoint,baseline=reach(ctx,new Set())):OutdoorPlacementIssue|null {
 if(!isIslandOutdoorPoint(p)||tileAt(ctx.base,p.x,p.z)?.terrain!=='grass')return 'invalid-tile';
 const k=key(p);
 if(!ctx.canWalk(ctx.walk,p)||ctx.protectedKeys.has(k)||k===key(player)||others.some(t=>key(t)===k))return 'occupied';
 // No spill into river/coast/shore ramps or either kind of bridge.
 for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++){
  const tile=tileAt(ctx.walk,p.x+dx,p.z+dz);
  if(!tile||tile.terrain==='river'||tile.terrain==='sea'||tile.terrain==='bridge')return 'occupied';
 }
 if(!baseline.has(k))return 'would-block';
 const blocked=new Set([...others.map(key),k]),after=reach(ctx,blocked);
 if(!after.has(key(player))||[...baseline].some(cell=>!blocked.has(cell)&&!after.has(cell)))return 'would-block';
 return null;
}
export function canonicalIslandOutdoorFixtures(raw:readonly IslandOutdoorFixture[]):readonly IslandOutdoorFixture[]{
 return Object.freeze([...raw].sort((a,b)=>a.z-b.z||a.x-b.x).map(({x,z,fixture,rotation,lit})=>Object.freeze({x,z,fixture,rotation,...(fixture==='outdoor-lantern'&&lit===true?{lit:true as const}:{})})));
}
/** Pure ordered normalization; the engine passes geometry/schedule, never storage. */
export function normalizeIslandOutdoorFixtures(raw:unknown,ctx:IslandOutdoorContext|null,player:IslandPoint){
 if(!Array.isArray(raw)||!raw.length||!ctx)return EMPTY;
 const candidates:IslandOutdoorFixture[]=[];
 for(const value of raw.slice(0,96)){
  if(!object(value)||!isIslandOutdoorPoint(value)||!isIslandOutdoorFixtureId(value.fixture)||!validRotation(value.rotation))continue;
  candidates.push({x:value.x,z:value.z,fixture:value.fixture,rotation:value.rotation,...(value.fixture==='outdoor-lantern'&&value.lit===true?{lit:true}:{})});
 }
 // Make conflicting entries insensitive to JSON ordering, including duplicates of a cell.
 candidates.sort((a,b)=>a.z-b.z||a.x-b.x||(a.fixture<b.fixture?-1:a.fixture>b.fixture?1:0)||a.rotation-b.rotation||Number(!!a.lit)-Number(!!b.lit));
 const before=reach(ctx,new Set()),safe:IslandOutdoorFixture[]=[];
 for(const candidate of candidates){
  if(safe.length>=MAX_ISLAND_OUTDOOR_FIXTURES)break;
  if(!islandOutdoorSiteIssue(ctx,candidate,safe,player,before))safe.push(candidate);
 }
 return canonicalIslandOutdoorFixtures(safe);
}
