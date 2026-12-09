import type { Adventurer, World } from '../engine';
import type { RealmId } from '../realmTerrain';
import { realmView } from '../realms';
import { sandboxHost } from '../sandboxAccess';
import { gridCell, labDistance, sameCell, type LabPosition } from './program';
import { canUseCodeLab, labPlayerPosition, type LabGame, type LabGameNpc } from './worldApi';

/** Shared by solo, Peer host and dedicated server. Gameplay starts after the intro. */
export const LAB_COURSE_OPENING_MS=6600;
type Mode='race'|'coop';
type Entry={hits:number[];finishedAt?:number;dialogue?:number};
export interface SharedLabCourse {
  id:string;
  owner:string;
  realm?:RealmId;
  title:string;
  mode:Mode;
  phase:'lobby'|'running'|'finished';
  duration:number;
  openingAt?:number;
  startsAt?:number;
  endsAt?:number;
  targets:LabGame['targets'];
  goal?:LabPosition;
  npcs?:LabGameNpc[];
  required:number;
  players:Record<string,Entry>;
  won?:boolean;
}
export type LabCourseAction={command:'course-sample';sample:'race'|'coop';solo:boolean;language:0|1|2} |
  {command:'course-publish';title:string;mode:Mode} |
  {command:'course-join'|'course-leave'|'course-start'|'course-close';course:string} |
  {command:'course-talk';course:string;npc:number};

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
      !game.targets.length&&!game.goal||typeof action.title!=='string'||!action.title.trim()||action.title.length>72||
      action.mode!=='race'&&action.mode!=='coop')return false;
    world.codeLabCourse={id:crypto.randomUUID(),owner:p.id,realm:p.realm?.id,title:action.title.trim(),mode:action.mode,
      phase:'lobby',duration:game.duration,targets:game.targets.map(({cell,name})=>({cell:{...cell},name})),
      goal:game.goal&&{...game.goal},npcs:game.npcs&&structuredClone(game.npcs),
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
    }else{
      if(world.codeLabClass?.paused||p.realm?.id!==course.realm||!canUseCodeLab(world,p))return false;
      if(action.command==='course-start'){
        if(!canManage||course.phase!=='lobby'||!Object.keys(course.players).length)return false;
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
  return {endsAt:course.endsAt??0,score:hits.length,outcome:'',npcs:course.npcs,goal:course.goal,
    targets:course.targets.map((target,index)=>hits.includes(index)?{...target,collected:true}:target)};
}

export function removeCoursePlayer(world:World,id:string) {
  const course=world.codeLabCourse;
  if(!course||course.phase==='finished')return;
  if(id===course.owner){delete world.codeLabCourse;world.revision++;return;}
  if(playerInCourse(course,id)){delete course.players[id];world.revision++;}
}

export function advanceLabCourse(world:World,now:number,onReach:(id:string,key:string,cell:LabPosition)=>void) {
  const course=world.codeLabCourse;
  if(!course||course.phase!=='running'||(course.startsAt??0)>now)return;
  if(now>=(course.endsAt??0)){
    course.phase='finished';
    world.revision++;
    return;
  }
  if(world.codeLabClass?.paused)return;
  const view=realmView(world,course.realm), entries=Object.entries(course.players);
  if(!entries.length){
    course.phase='finished';world.revision++;
    return;
  }
  const units=entries.flatMap(([id,row])=>{
    const p=world.players[id];
    return p&&p.realm?.id===course.realm&&canUseCodeLab(world,p)&&!row.finishedAt?[{id,row,at:gridCell(labPlayerPosition(view,p))}]:[];
  });
  let changed=false;
  const matched=new Set(course.mode==='coop'?courseHits(course,course.owner):[]);
  for(const {id,row,at} of units)course.targets.forEach(({cell,name},index)=>{
    if(!sameCell(at,cell)||row.hits.includes(index)||matched.has(index))return;
    row.hits.push(index);changed=true;
    if(course.mode==='coop')matched.add(index);
    onReach(id,name,cell);
  });
  for(const {id,row,at} of units){
    if((course.mode==='coop'?matched.size:row.hits.length)<course.required||course.goal&&!sameCell(at,course.goal))continue;
    row.finishedAt=now;changed=true;
    if(course.goal)onReach(id,'goal',course.goal);
    if(course.mode==='coop'){
      course.phase='finished';course.won=true;
      break;
    }
  }
  if(course.mode==='race'&&entries.length>0&&entries.every(([,row])=>!!row.finishedAt)){
    course.phase='finished';changed=true;
  }
  if(changed)world.revision++;
}
