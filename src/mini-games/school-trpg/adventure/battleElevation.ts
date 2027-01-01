import type { Adventure, Encounter } from './state';
import { surfaceGround } from './outdoor';
import { cellPoint, floorContains, neighbor, townAt, type Floor } from './world';

export type FallKind='ledge'|'cliff'|'valley'|'river'|'sea';
export type Fall={kind:FallKind; damage:number; fatal:boolean; destination:number; land:boolean};
export const BLOCKED_SHOVE_NAMES={wall:['壁・段差で停止','Stopped by wall / ledge','かべ・だんさで とまる'],ally:['仲間がいて停止','Stopped by ally','なかまが いて とまる'],foe:['別の敵と衝突','Collision with another foe','ほかの てきと ぶつかる']} as const;
export const FALL_NAMES={
 ledge:['段差','Ledge','だんさ'],cliff:['崖','Cliff','がけ'],valley:['深い谷','Deep ravine','ふかい たに'],
 river:['川・浅瀬','River / shallows','かわ・あさせ'],sea:['深い海','Deep water','ふかい うみ'],
} as const;
export function heightAt(b:Encounter|undefined|null,cell:number):number{
 if(!b?.tactics?.elevation)return 0;
 const {x,y}=cellPoint(cell),origin=cellPoint(b.cell);
 if(x<0)return 0;
 const axis=(b.cell%2===0?x-origin.x:y-origin.y);
 // Broad terraces with single-level ramps and occasional two-level edges.
 return [1,2,2,0,0,1][((axis%6)+6)%6];
}
export function fallHazard(s:Adventure,b:Encounter,floor:Floor,from:number,to:number,forced=false):Fall|null{
 if(!b.tactics?.elevation||!floorContains(floor,to))return null;
 const h=heightAt(b,from),next=heightAt(b,to);
 if(floor.open.has(to)){
  const drop=h-next;
  return (drop>1||forced&&drop>0)?{kind:drop>1?'cliff':'ledge',damage:drop>1?8:3,fatal:false,destination:to,land:true}:null;
 }
 if(s.delve?.surface&&s.surfaceTrip){
  if(surfaceGround(s.surfaceTrip).blocked[to]!=='water')return null;
  const deep=townAt(s.location).biome==='coast'&&[0,1,2,3].filter(dir=>surfaceGround(s.surfaceTrip!).blocked[neighbor(to,dir)]==='water').length>=2;
  return {kind:deep?'sea':'river',damage:deep?0:6,fatal:deep,destination:to,land:false};
 }
 // Ravines replace only interior closed cells at high edges, never feature cells,
 // outer map boundaries, solid one-sided walls, or narrow doorways.
 if(!s.delve?.surface&&h===2&&to%5===0&&!floor.features[to]&&[0,1,2,3].filter(dir=>floor.open.has(neighbor(to,dir))).length>=2)
  return {kind:'valley',damage:0,fatal:true,destination:to,land:false};
 return null;
}
export function availableFall(s:Adventure,b:Encounter,floor:Floor,cell:number){
 return [0,1,2,3].map(dir=>fallHazard(s,b,floor,cell,neighbor(cell,dir))).filter((f):f is Fall=>!!f);
}
export function pushDestination(actor:number,target:number){
 const a=cellPoint(actor),b=cellPoint(target),dx=b.x-a.x,dy=b.y-a.y;
 return neighbor(target,Math.abs(dx)>Math.abs(dy)?(dx>0?1:3):(dy>0?2:0));
}
export function safeSlope(b:Encounter,from:number,to:number){return Math.abs(heightAt(b,from)-heightAt(b,to))<=1;}
