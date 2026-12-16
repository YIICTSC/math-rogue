import type { World } from '../engine';
import { blockAt, protectedVoxel, solid, voxelKey, voxelWorldReady, worldMaxY, worldMinY, type Block } from '../voxel';
import type { LabPosition } from './program';
import type { SharedLabCourse } from './sharedCourse';

export type LabCourseBuilding = {origin:LabPosition;width:number;depth:number;height:number};
export type LabBuildingProgress = {placed:number;required:number;complete:boolean};

export function checkedCourseBuilding(value:unknown,view:World):LabCourseBuilding|undefined {
  const b=value as Partial<LabCourseBuilding>|null;
  if(!b?.origin)return;
  const {x,y,z}=b.origin,{width,depth,height}=b as LabCourseBuilding;
  if(![width,depth,height].every(n=>Number.isInteger(n)&&n>=2&&n<=12)||
     ![x,y,z,x+width-1,z-depth+1].every(Number.isSafeInteger)||y<=worldMinY(view)||y+height-1>worldMaxY(view))return;
  for(let dx=0;dx<width;dx++)for(let dz=0;dz<depth;dz++)
    if(!voxelWorldReady(view,x+dx,z-dz)||protectedVoxel(view,x+dx,z-dz))return;
  return {origin:{x,y,z},width,depth,height};
}

const progressByCourse=new WeakMap<SharedLabCourse, {placed:Map<string,{player:string;block:Block}>;revision:number;progress?:LabBuildingProgress}>();
function state(course:SharedLabCourse) {
  let draft=progressByCourse.get(course);
  if(!draft){draft={placed:new Map(),revision:-1};progressByCourse.set(course,draft);}
  return draft;
}

/** Called after a real voxel placement/break, not for action attempts or generated terrain. */
export function recordLabCourseBuildingEdit(view:World,player:string,cell:LabPosition,block:Block|null,now:number) {
  const c=view.codeLabCourse,b=c?.building;
  if(!c||!b||c.phase!=='running'||view.dimensionId!==c.realm||
     now<(c.startsAt??Infinity)||now>=(c.endsAt??0))return;
  const {origin:o,width,depth,height}=b;
  if(cell.x<o.x||cell.x>=o.x+width||cell.y<o.y||cell.y>=o.y+height||cell.z>o.z||cell.z<=o.z-depth)return;
  const s=state(c),key=voxelKey(cell.x,cell.y,cell.z);
  s.placed.delete(key);
  if(block&&Object.hasOwn(c.players,player))s.placed.set(key,{player,block});
  s.revision=-1;
}

/** Full floor and roof, plus 60% coverage for each wall between them. */
export function measureLabCourseBuilding(view:World,course:SharedLabCourse):LabBuildingProgress|undefined {
  const b=course.building;
  if(!b)return;
  const s=state(course),revision=view.voxels?.revision??0;
  if(s.progress&&s.revision===revision)return s.progress;
  const {origin:o,width,depth,height}=b;
  const needs=[width*depth,width*depth,Math.ceil(depth*(height-2)*.6),Math.ceil(depth*(height-2)*.6),
    Math.ceil(width*(height-2)*.6),Math.ceil(width*(height-2)*.6)];
  const counts=[0,0,0,0,0,0];
  for(let x=0;x<width;x++)for(let y=0;y<height;y++)for(let z=0;z<depth;z++){
    if(y!==0&&y!==height-1&&x!==0&&x!==width-1&&z!==0&&z!==depth-1)continue;
    const worldX=o.x+x,worldY=o.y+y,worldZ=o.z-z,key=voxelKey(worldX,worldY,worldZ);
    const entry=s.placed.get(key);
    if(!entry||view.voxels?.placedBy?.[key]!==entry.player)continue;
    const block=blockAt(view,worldX,worldY,worldZ);
    if(block!==entry.block||!solid(block))continue;
    if(y===0){counts[0]++;continue;}
    if(y===height-1){counts[1]++;continue;}
    if(x===0)counts[2]++;
    if(x===width-1)counts[3]++;
    if(z===0)counts[4]++;
    if(z===depth-1)counts[5]++;
  }
  const required=needs.reduce((a,b)=>a+b,0),placed=needs.reduce((a,n,i)=>a+Math.min(n,counts[i]),0);
  s.revision=revision;
  return s.progress={placed,required,complete:placed===required};
}
