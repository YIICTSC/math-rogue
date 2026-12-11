import type { CourseMaterialBags } from './courseMaterials';
import { checkedCourseBuilding, measureLabCourseBuilding, type LabCourseBuilding, type LabBuildingProgress } from './courseBuilding';
import type { Adventurer, World } from '../engine';
import type { RealmId } from '../realmTerrain';
import { realmView } from '../realms';
import { sandboxHost } from '../sandboxAccess';
import { gridCell, labDistance, sameCell, type LabPosition } from './program';
import { canUseCodeLab, labPlayerPosition, type LabGame, type LabGameNpc } from './worldApi';

/** Shared by solo, Peer host and dedicated server. Gameplay starts after the intro. */
export const LAB_COURSE_OPENING_MS=12_000;
type Mode='race'|'coop';
export type LabCourseMaterials='gather'|'infinite';
type Entry={hits:number[];finishedAt?:number;dialogue?:number};
export interface SharedLabCourse {
  id:string;
  owner:string;
  realm?:RealmId;
  title:string;
  mode:Mode;
  materials?:LabCourseMaterials;
  materialBags?:CourseMaterialBags;
  phase:'lobby'|'running'|'finished';
  duration:number;
  openingAt?:number;
  startsAt?:number;
  endsAt?:number;
  targets:LabGame['targets'];
  goal?:LabPosition;
  building?:LabCourseBuilding;
  buildingProgress?:LabBuildingProgress;
  npcs?:LabGameNpc[];
  required:number;
  players:Record<string,Entry>;
  won?:boolean;
}
export type LabCourseAction={command:'course-sample';sample:'race'|'coop';solo:boolean;language:0|1|2;materials?:LabCourseMaterials} |
  {command:'course-publish';title:string;mode:Mode;materials?:LabCourseMaterials} |
  {command:'course-materials';course:string;materials:LabCourseMaterials} |
  {command:'course-join'|'course-leave'|'course-start'|'course-close';course:string} |
  {command:'course-talk';course:string;npc:number};

const validMaterials=(mode:unknown):mode is LabCourseMaterials=>mode==='gather'||mode==='infinite';
const playerInCourse=(course:SharedLabCourse,id:string)=>Object.hasOwn(course.players,id)?course.players[id]:undefined;

export function isCourseOpening(course:SharedLabCourse|undefined,id:string,realm:World['dimensionId'],now=Date.now()):boolean {
  return !!course&&course.phase==='running'&&course.realm===realm&&!!playerInCourse(course,id)&&
    typeof course.startsAt==='number'&&now<course.startsAt;
}

export function nearbyCourseNpc(world:World,p:Adventurer,course:SharedLabCourse,now=Date.now()) {
  if(p.realm?.id!==course.realm||course.phase!=='running'||!playerInCourse(course,p.id)||isCourseOpening(course,p.id,p.realm?.id,now))return -1;
  const pos=labPlayerPosition(realmView(world,course.realm),p);
  return course.npcs?.findIndex(npc=>Math.abs(npc.cell.y-pos.y)<1.5&&labDistance(npc.cell,pos)<=2.1)??-1;
}

export function applyLabCourse(world:World,p:Adventurer,action:LabCourseAction,now:number,game?:LabGame) {
  const course=world.codeLabCourse;
  if(action.command==='course-publish'){
    if(course&&course.phase!=='finished'||world.codeLabClass?.paused||!canUseCodeLab(world,p)||!game?.duration||
      !game.targets.length&&!game.goal&&!game.building||typeof action.title!=='string'||!action.title.trim()||action.title.length>72||
      action.mode!=='race'&&action.mode!=='coop'||action.materials!==undefined&&!validMaterials(action.materials))return false;
    const building=game.building===undefined?undefined:checkedCourseBuilding(game.building,realmView(world,p.realm?.id));
    if(game.building!==undefined&&(!building||action.mode!=='coop'))return false;
    world.codeLabCourse={id:crypto.randomUUID(),owner:p.id,realm:p.realm?.id,title:action.title.trim(),mode:action.mode,
      phase:'lobby',duration:game.duration,targets:game.targets.map(({cell,name})=>({cell:{...cell},name})),
      goal:game.goal&&{...game.goal},npcs:game.npcs&&structuredClone(game.npcs),
      ...(building?{building}:{}),
      ...(action.materials?{materials:action.materials}:{}),
      required:Math.min(game.requiredScore??game.targets.length,game.targets.length),players:{}};
  }else {
    if(action.command==='course-sample')return false;
    if(!course||course.id!==action.course)return false;
    const canManage=course.owner===p.id||sandboxHost(world,p.id);
    if(action.command==='course-close'){
      if(!canManage)return false;
      delete world.codeLabCourse;
    }else if(action.command==='course-leave'){
      if(!playerInCourse(course,p.id)||course.phase==='finished')return false;
      delete course.players[p.id];
      if(course.materialBags)delete course.materialBags[p.id];
    }else{
      if(world.codeLabClass?.paused||p.realm?.id!==course.realm||!canUseCodeLab(world,p))return false;
      if(action.command==='course-materials'){
        if(!canManage||course.phase!=='lobby'||!validMaterials(action.materials))return false;
        course.materials=action.materials;
      }else if(action.command==='course-start'){
        if(!canManage||course.phase!=='lobby'||!Object.keys(course.players).length)return false;
        delete course.materialBags;
        course.phase='running';course.openingAt=now;course.startsAt=now+LAB_COURSE_OPENING_MS;
        course.endsAt=course.startsAt+course.duration*1000;
      }else if(action.command==='course-join'){
        if(course.phase!=='lobby'||playerInCourse(course,p.id)||Object.keys(course.players).length>=40)return false;
        course.players[p.id]={hits:[]};
      }else if(action.command==='course-talk'){
        if(!Number.isInteger(action.npc)||action.npc<0||action.npc!==nearbyCourseNpc(world,p,course,now))return false;
        course.players[p.id].dialogue=action.npc;
      }
    }
  }
  world.revision++;
  return true;
}

export function courseHits(course:SharedLabCourse,id:string) {
  if(course.mode==='race')return playerInCourse(course,id)?.hits??[];
  return [...new Set(Object.values(course.players).flatMap(row=>row.hits))];
}

export function courseGame(course:SharedLabCourse|undefined,id:string,realm:World['dimensionId'],now=Date.now()):LabGame|undefined {
  if(!course||course.realm!==realm||course.phase!=='running'||!playerInCourse(course,id)||course.players[id].finishedAt||isCourseOpening(course,id,realm,now))return;
  const hits=courseHits(course,id);
  return {endsAt:course.endsAt??0,score:hits.length,outcome:'',npcs:course.npcs,goal:course.goal,building:course.building,
    targets:course.targets.map((target,index)=>hits.includes(index)?{...target,collected:true}:target)};
}


/** Presentation only: the flyover can show course props without allowing scoring. */
export function openingCourseMarkers(course:SharedLabCourse|undefined,id:string,realm:World['dimensionId'],now:number):LabGame|undefined {
  if(!isCourseOpening(course,id,realm,now)||course?.startsAt===undefined)return;
  return courseGame(course,id,realm,course.startsAt);
}

export function removeCoursePlayer(world:World,id:string) {
  const course=world.codeLabCourse;
  if(!course||course.phase==='finished')return;
  if(id===course.owner){delete world.codeLabCourse;world.revision++;return;}
  if(playerInCourse(course,id)){delete course.players[id];if(course.materialBags)delete course.materialBags[id];world.revision++;}
}

export function advanceLabCourse(world:World,now:number,onReach:(id:string,key:string,cell:LabPosition)=>void) {
  const course=world.codeLabCourse;
  if(!course||course.phase!=='running'||(course.startsAt??0)>now)return;
  if(now>=(course.endsAt??0)){
    course.phase='finished';delete course.materialBags;
    world.revision++;
    return;
  }
  if(world.codeLabClass?.paused)return;
  const view=realmView(world,course.realm), entries=Object.entries(course.players);
  if(!entries.length){
    course.phase='finished';delete course.materialBags;world.revision++;
    return;
  }
  const units=entries.flatMap(([id,row])=>{
    const p=world.players[id];
    return p&&p.realm?.id===course.realm&&canUseCodeLab(world,p)&&!row.finishedAt?[{id,row,at:gridCell(labPlayerPosition(view,p))}]:[];
  });
  let changed=false;
  const measured=measureLabCourseBuilding(view,course);
  if(measured&&measured.placed!==course.buildingProgress?.placed){course.buildingProgress=measured;changed=true;}
  const matched=new Set(course.mode==='coop'?courseHits(course,course.owner):[]);
  for(const {id,row,at} of units)course.targets.forEach(({cell,name},index)=>{
    if(!sameCell(at,cell)||row.hits.includes(index)||matched.has(index))return;
    row.hits.push(index);changed=true;
    if(course.mode==='coop')matched.add(index);
    onReach(id,name,cell);
  });
  for(const {id,row,at} of units){
    if(course.building&&!measured?.complete||(course.mode==='coop'?matched.size:row.hits.length)<course.required||course.goal&&!sameCell(at,course.goal))continue;
    row.finishedAt=now;if(course.materialBags)delete course.materialBags[id];changed=true;
    if(course.goal)onReach(id,'goal',course.goal);
    if(course.building)onReach(id,'building',course.building.origin);
    if(course.mode==='coop'){
      course.phase='finished';delete course.materialBags;course.won=true;
      break;
    }
  }
  if(course.mode==='race'&&entries.length>0&&entries.every(([,row])=>!!row.finishedAt)){
    course.phase='finished';delete course.materialBags;changed=true;
  }
  if(changed)world.revision++;
}
