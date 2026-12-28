import { BIOMES, FOES, type Text } from './content';
import { fieldSide, grid, landscape, neighbors, worldCell } from './landscape';
import { addressKey, dayAt, hash, SIDE, townAt, type Address, type Floor } from './world';
import type { Adventure } from './state';

export type SurfaceMember = {template:number;cell:number};
// The primary pair remains in the saved schema for first-wave saves.
export type SurfaceTrip = { location: Address; cell: number; foeCell: number; event: boolean; day: number; template: number; foes?:SurfaceMember[] };
export const SURFACE_CENTER = Math.floor(SIDE / 2) * (SIDE + 1);
export const surfaceEncounterMembers=(trip:SurfaceTrip):SurfaceMember[]=>trip.foes??[{template:trip.template,cell:trip.foeCell}];
export function surfaceArenaIndex(trip:SurfaceTrip,cell:number){
 const here=grid(trip.cell),foe=grid(cell);
 const x=foe.x-here.x+Math.floor(SIDE/2),y=foe.y-here.y+Math.floor(SIDE/2);
 return x>=0&&x<SIDE&&y>=0&&y<SIDE?y*SIDE+x:-1;
}
export const surfaceFoeIndex=(trip:SurfaceTrip)=>surfaceArenaIndex(trip,trip.foeCell);
export const surfaceFoeIndices=(trip:SurfaceTrip)=>surfaceEncounterMembers(trip).map(member=>surfaceArenaIndex(trip,member.cell));
export const surfaceDanger=(trip:SurfaceTrip):Text=>{
 const members=surfaceEncounterMembers(trip);
 if(members.length>=3)return ['高危険','High danger','きけん'];
 if(members.length>1||FOES[trip.template].artKey)return ['注意','Caution','ちゅうい'];
 return ['単独','Solitary','たんどく'];
};
export const surfaceKey = (trip: SurfaceTrip) => addressKey(trip.location) + '/surface/' + trip.day;
export const surfaceTripHere = (s: Adventure) => s.surfaceTrip && addressKey(s.surfaceTrip.location) === addressKey(s.location) ? s.surfaceTrip : undefined;
export const validTrailCell = (cell: number) => Number.isSafeInteger(cell) && cell >= 0 && cell < 25 + fieldSide * fieldSide && (() => {
 const p=grid(cell);return worldCell(p.x,p.y)===cell;
})();

const cache = new Map<string,{ open: number[]; blocked: Record<number,'tree'|'water'|'edge'> }>();
// The outdoor arena is a local window of the actual 25x25 landscape. Never
// borrow walls, traps, stairs, or map records from an underground floor.
export function surfaceGround(trip: SurfaceTrip) {
 const key=addressKey(trip.location)+'/'+trip.cell;
 const saved=cache.get(key); if(saved)return saved;
 const biome=townAt(trip.location).biome;
 const f=landscape(biome,trip.location.x,trip.location.y);
 const origin=grid(trip.cell), open=new Set<number>(), blocked:Record<number,'tree'|'water'|'edge'>={};
 const water=new Set(f.pond), trees=new Set(f.trees);
 for(let i=0;i<SIDE*SIDE;i++){
  const at=worldCell(origin.x+i%SIDE-Math.floor(SIDE/2),origin.y+Math.floor(i/SIDE)-Math.floor(SIDE/2));
  if(at>=0&&f.available(at))open.add(i);
  else blocked[i]=at<0?'edge':water.has(at)?'water':trees.has(at)?'tree':'edge';
 }
 // Keep only the component connected to the encounter's center.
 const reach=new Set<number>(open.has(SURFACE_CENTER)?[SURFACE_CENTER]:[]);
 for(const i of reach)for(const n of [i%SIDE>0?i-1:-1,i%SIDE<SIDE-1?i+1:-1,i-SIDE,i+SIDE])
  if(open.has(n))reach.add(n);
 const result={open:[...reach],blocked};
 if(cache.size>=48)cache.delete(cache.keys().next().value!);
 cache.set(key,result);
 return result;
}
export function surfaceFloor(trip: SurfaceTrip): Floor {
 return {open:new Set(surfaceGround(trip).open),features:{},answer:0,seal:-1,stairs:-1};
}
type Field=ReturnType<typeof landscape>;
function reachedTrail(field:Field,start:number,blocked:ReadonlySet<number>){
 const parents=new Map([[start,-1]]);
 for(const cell of parents.keys())for(const n of neighbors(cell)){
  if(n>=0&&field.available(n)&&!blocked.has(n)&&!parents.has(n))parents.set(n,cell);
 }
 return parents;
}
// Travel on the actual trail while treating the visible creatures as occupied.
// A player already standing on a changed day's occupied tile may leave it.
export function surfaceTrailPath(field:Field,from:number,to:number,blocked:ReadonlySet<number>){
 if(!blocked.size)return field.path(from,to);
 return field.path(from,to,reachedTrail(field,from,blocked));
}
const landmarkCells=[worldCell(2,-10),worldCell(-10,2),worldCell(14,2),worldCell(2,14)];
function routePreserved(field:Field,blocked:Set<number>,player:number){
 const reachable=reachedTrail(field,12,blocked);
 // Keep entrances, all normally walkable central services, and regional exits reachable.
 return reachable.has(player)&&landmarkCells.every(cell=>reachable.has(cell))&&
  Array.from({length:25},(_,i)=>i).every(cell=>!field.available(cell)||reachable.has(cell));
}
function dailyTemplates(biome:keyof typeof BIOMES,day:number,seed:number) {
 const common=FOES.flatMap((foe,i)=>foe.theme===biome&&!foe.warden&&!foe.artKey?[i]:[]);
 const advanced=FOES.flatMap((foe,i)=>foe.theme===biome&&!foe.warden&&foe.artKey?[i]:[]).sort((a,b)=>FOES[a].hp-FOES[b].hp);
 if(!common.length)return [];
 const [light,heavy]=advanced.length?advanced:[common[0],common.at(-1)!];
 const base=[...common.slice(seed%common.length),...common.slice(0,seed%common.length)];
 // A steady eight-day pattern gives beginnings solitary foes, then mixed
 // patrols and occasional difficult packs. Composition is based on location/day,
 // never the character's current stats or party, so retreat cannot reroll it.
 const cycle=(day-1)%8, hard=BIOMES[biome].risk>=2;
 const patterns=[
  [base[0]], [base[0],base[1]??base[0]], [light], [base[0],light],
  [base[0],base[1]??base[0],light], [heavy], [base[0],heavy],
  hard?[base[0],base[1]??base[0],light,heavy]:[base[0],base[1]??base[0],heavy],
 ];
 return patterns[cycle].filter((i):i is number=>i!==undefined);
}
export function dailySurface(s: Adventure) {
 const location=s.location, key=addressKey(location), day=dayAt(s.time);
 if((s.surfaceClears?.[key]??0)>=day)return null;
 const biome=townAt(location).biome, f=landscape(biome,location.x,location.y);
 const seed=hash(key+'/surface/'+day),templates=dailyTemplates(biome,day,seed);
 if(!templates.length)return null;
 const template=templates[0];
 // Prefer clearings beside rather than directly on the main road.
 const options=[[3,-3],[7,3],[3,7],[-3,3],[1,-3],[7,1],[1,7],[-3,1],
  [2,-3],[7,2],[2,7],[-3,2],[2,-2],[6,2],[2,6],[-2,2]];
 for(let n=0;n<options.length;n++){
  const [x,y]=options[(n+seed)%options.length],foeCell=worldCell(x,y);
  if(foeCell<25||!f.available(foeCell)||landmarkCells.includes(foeCell))continue;
  const path=f.path(12,foeCell);
  if(path.length<2)continue;
  const cell=path[path.length-2],blocked=new Set([foeCell]);
  if(!routePreserved(f,blocked,cell))continue;
  const trip:SurfaceTrip={location:{...location},cell,foeCell,event:false,day,template,foes:[{template,cell:foeCell}]};
  const ground=surfaceGround(trip);
  if(ground.open.length<16)continue;
  const origin=grid(cell),foe=grid(foeCell),dx=foe.x-origin.x,dy=foe.y-origin.y;
  // Choose actual walkable tiles behind/near the lead creature, spread across
  // the connected arena; don't cover the hero, central town or required paths.
  const candidates=ground.open.flatMap(i=>{
   const x=origin.x+i%SIDE-Math.floor(SIDE/2),y=origin.y+Math.floor(i/SIDE)-Math.floor(SIDE/2);
   const candidate=worldCell(x,y),distance=Math.abs(x-foe.x)+Math.abs(y-foe.y);
   const forward=(x-origin.x)*dx+(y-origin.y)*dy, approachDistance=Math.abs(x-origin.x)+Math.abs(y-origin.y);
   return candidate>=25&&candidate!==cell&&candidate!==foeCell&&!landmarkCells.includes(candidate)&&
    distance<=3&&forward>=0&&approachDistance<=(templates.length<3?3:4)?[{candidate,distance,forward,tie:hash(key+'/'+day+'/'+candidate)}]:[];
  });
  // Spread the silhouettes across projected diagonal lanes; nearest-neighbour
  // placement would hide an entire pack behind its leader in a quarter view.
  const spread=(candidate:number)=>{
   const at=grid(candidate);
   return Math.min(...[origin,...trip.foes!.map(member=>grid(member.cell))].map(other=>
    2*Math.min(3,Math.abs((at.x-at.y)-(other.x-other.y)))+
    Math.min(3,Math.abs(at.x-other.x)+Math.abs(at.y-other.y))));
  };
  while(candidates.length&&trip.foes!.length<templates.length){
   candidates.sort((a,b)=>spread(b.candidate)-spread(a.candidate)||Math.abs(a.distance-2)-Math.abs(b.distance-2)||a.tie-b.tie);
   const {candidate}=candidates.shift()!;
   blocked.add(candidate);
   if(!routePreserved(f,blocked,cell)){blocked.delete(candidate);continue;}
   trip.foes!.push({template:templates[trip.foes!.length],cell:candidate});
  }
  if(trip.foes!.length===templates.length)return trip;
 }
 // Wider map seeds can have narrow paths, so retain a safe solitary encounter
 // rather than remove the entire daily opportunity if a pack won't fit.
 if(templates.length>1){
  for(let n=0;n<options.length;n++){
   const [x,y]=options[(n+seed)%options.length],foeCell=worldCell(x,y),path=f.path(12,foeCell);
   if(foeCell<25||!f.available(foeCell)||landmarkCells.includes(foeCell)||path.length<2)continue;
   const cell=path[path.length-2],trip={location:{...location},cell,foeCell,event:false,day,template,foes:[{template,cell:foeCell}]};
   if(routePreserved(f,new Set([foeCell]),cell)&&surfaceGround(trip).open.length>=12)return trip;
  }
 }
 return null;
}
