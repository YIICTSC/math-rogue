import { FOES } from './content';
import { fieldSide, grid, landscape, worldCell } from './landscape';
import { addressKey, dayAt, hash, SIDE, townAt, type Address, type Floor } from './world';
import type { Adventure } from './state';

export type SurfaceTrip = { location: Address; cell: number; foeCell: number; event: boolean; day: number; template: number };
export const SURFACE_CENTER = Math.floor(SIDE / 2) * (SIDE + 1);
export function surfaceFoeIndex(trip:SurfaceTrip){
 const here=grid(trip.cell),foe=grid(trip.foeCell);
 return SURFACE_CENTER + foe.x-here.x + (foe.y-here.y)*SIDE;
}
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
export function dailySurface(s: Adventure) {
 const location=s.location, key=addressKey(location), day=dayAt(s.time);
 if((s.surfaceClears?.[key]??0)>=day)return null;
 const biome=townAt(location).biome, f=landscape(biome,location.x,location.y);
 const seed=hash(key+'/surface/'+day);
 const templates=FOES.flatMap((foe,i)=>foe.theme===biome&&!foe.warden&&!foe.artKey?[i]:[]);
 if(!templates.length)return null;
 const template=templates[seed%templates.length];
 // One visible, deterministic creature per town/day, close to the trail,
 // but away from the entrance, cookhouse and marked delivery sites.
 const options=[[2,-3],[7,2],[2,7],[-3,2],[2,-2],[6,2],[2,6],[-2,2]];
 for(let n=0;n<options.length;n++){
  const [x,y]=options[(n+seed)%options.length],foeCell=worldCell(x,y);
  if(foeCell<25||!f.available(foeCell))continue;
  const path=f.path(12,foeCell);
  if(path.length<2)continue;
  const cell=path[path.length-2];
  const trip={location:{...location},cell,foeCell,event:false,day,template};
  if(surfaceGround(trip).open.length>=12)return trip;
 }
 return null;
}
