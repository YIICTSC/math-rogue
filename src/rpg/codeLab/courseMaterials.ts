import type { Adventurer, World } from '../engine';
import type { VoxelItem } from '../voxelCatalog';

export type CourseMaterials = 'gather'|'infinite';
export type CourseMaterialBag = Partial<Record<VoxelItem,number>>;
export type CourseMaterialBags = Record<string,CourseMaterialBag>;

/** Context must come from the authority, never the requested action or the player's ordinary stock. */
export function activeCourseMaterials(world:World,player:Adventurer,now:number,realm:World['dimensionId']=world.dimensionId) {
  const course=world.codeLabCourse;
  if(!course||(course.materials!=='gather'&&course.materials!=='infinite')||
    course.phase!=='running'||!Number.isFinite(now)||typeof course.startsAt!=='number'||typeof course.endsAt!=='number'||
    now<course.startsAt||now>=course.endsAt||world.codeLabClass?.paused||player.spectator||
    world.players[player.id]!==player||player.realm?.id!==course.realm||realm!==course.realm||
    !Object.hasOwn(course.players,player.id)||course.players[player.id].finishedAt!==undefined)return;
  return course;
}

function courseBag(course:NonNullable<World['codeLabCourse']>,id:string) {
  return course.materialBags&&Object.hasOwn(course.materialBags,id)?course.materialBags[id]:undefined;
}

export function availableCourseMaterial(course:ReturnType<typeof activeCourseMaterials>,id:string,item:VoxelItem) {
  if(!course)return undefined;
  return course.materials==='infinite'?Infinity:courseBag(course,id)?.[item]??0;
}

export function adjustCourseMaterial(course:NonNullable<World['codeLabCourse']>,id:string,item:VoxelItem,delta:number) {
  if(course.materials!=='gather')return;
  const bags=course.materialBags??={};
  let bag=courseBag(course,id);
  if(!bag){bag={};Object.defineProperty(bags,id,{value:bag,enumerable:true,writable:true,configurable:true});}
  const next=(bag[item]??0)+delta;
  if(next>0)bag[item]=next;
  else delete bag[item];
}


// These helpers also accept the unprojected room world used by the UI.
export const labCourseMaterialMode=(world:World,player:Adventurer,now:number)=>
  activeCourseMaterials(world,player,now,world.dimensionId??player.realm?.id)?.materials;
export const labCourseBlockStock=(world:World,player:Adventurer,item:VoxelItem,now:number)=>
  availableCourseMaterial(activeCourseMaterials(world,player,now,world.dimensionId??player.realm?.id),player.id,item);
