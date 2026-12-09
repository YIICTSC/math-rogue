import {visitRecord,VISIT_TRIAL_MAX_GUESTS} from './islandVisitWire';
import {canWalk,type Island,type Point} from './islandCreativeStudioData';

import {readFacility,ROOM_SIDE,type Facility} from './islandPlazaRoomState';

export type PlazaWalker=Point&Readonly<{seat:number}>;
export type PlazaPresence=Readonly<{self:number;facility:Facility|null;walkers:readonly PlazaWalker[]}>;
export const PLAZA_COLORS=['#45ada1','#8263bc','#e57862','#698bc2','#a56f3f','#61a572','#cc5e8e',
 '#507da0','#d18c39','#855185','#528d88','#dc7760'] as const;
const int=(v:unknown,max:number):v is number=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=0&&v<=max;

export function readPlazaPresence(input:unknown):PlazaPresence|null{
 const d=visitRecord(input);
 if(!d||!int(d.self,1000)||!Array.isArray(d.walkers)||d.walkers.length>VISIT_TRIAL_MAX_GUESTS+1)return null;
 const facility=d.facility==null?null:readFacility(d.facility);
 if(d.facility!=null&&!facility)return null;
 const limit=facility?ROOM_SIDE-1:15;
 const walkers:PlazaWalker[]=[];const seen=new Set<number>();
 for(const v of d.walkers){
  const w=visitRecord(v);
  if(!w||!int(w.seat,1000)||seen.has(w.seat)||!int(w.x,limit)||!int(w.z,limit))return null;
  seen.add(w.seat);walkers.push({seat:w.seat,x:w.x,z:w.z});
 }
 return seen.has(d.self)?{self:d.self,facility,walkers}:null;
}
export function getPlazaSpawn(island:Island,positions:Iterable<Point>):Point|undefined{
 const used=new Set([...positions].map(p=>p.x+','+p.z));let best:Point|undefined,score=Infinity;
 const c=Math.floor(island.size/2);
 for(let z=0;z<island.size;z++)for(let x=0;x<island.size;x++){
  const distance=Math.abs(x-c)+Math.abs(z-c);
  if(distance<score&&!used.has(x+','+z)&&canWalk(island,{x,z})){best={x,z};score=distance;}
 }
 return best;
}
export function getPlazaStep(island:Island,from:Point,dx:unknown,dz:unknown):Point|null{
 if((dx!==-1&&dx!==0&&dx!==1)||(dz!==-1&&dz!==0&&dz!==1)||Math.abs(dx)+Math.abs(dz)!==1)return null;
 const to={x:from.x+dx,z:from.z+dz};return canWalk(island,to)?to:null;
}
