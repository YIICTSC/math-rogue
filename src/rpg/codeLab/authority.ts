import {buildEarthCourseSample, EARTH_COURSE_SAMPLES, isEarthCourseSample} from './earthCourseSamples';
import {labChatKey,labChatValueHasKey} from './chatCommand';
import { advanceWorld, type Action, type Adventurer, type World } from '../engine';
import { normalizeBlueprint, type Blueprint } from '../blueprints';
import { clearControllerOutputs, ownedController } from '../machinery';
import { commitRealm, realmView } from '../realms';
import { realmId, type RealmId } from '../realmTerrain';
import { sandboxHost } from '../sandboxAccess';
import { calendar } from '../town/model';
import { LAB_LESSONS, lessonPassed } from './lessons';
import { classroomLesson, readLabPractice, type LabRoomAssignment } from './coursework';
import { captureClassroomLayout, classroomLayoutFits, readClassroomLayout, resetLabClassroom, restoreClassroomMetadata, type ClassroomLayout } from './classroom';
import type { LabClassArchive } from './classArchive';
import { createLabLessonWorld } from './simulation';
import { VOXEL_CATALOG } from '../voxelCatalog';
import { blockAt } from '../voxel';
import { LAB_EVENTS, LAB_OPS } from './catalog';
import { LAB_LIMITS, LabError, cellKey, codeLabKey, gridCell, labDistance, labError, labPosition, readLabProgram, readLabVariables, sameCell, type LabPosition, type LabProgram, type LabValue } from './program';
import { LabRuntime, type LabReport, type LabTrigger } from './runtime';
import { advanceLabCourse, applyLabCourse, removeCoursePlayer, type LabCourseAction } from './sharedCourse';
import { LabWorld, canUseCodeLab, checkedAgent, inLabWorld, labPlayerPosition, type CodeLabAgent, type LabGame } from './worldApi';

export type LabArea = {left:number;right:number;front:number;back:number};
export interface LabClassRules {
  paused: boolean;
  instructor?: string;
  substitute?: string;
  practiceRevision?:number;
  operations?: string[];
  materials?: string[];
  areas?: Record<string, LabArea>;
  assignment?: LabRoomAssignment;
}
type ProgramInput = {program:unknown;breaks?:string[];blueprints?:Blueprint[];variables?:unknown};
type RunControls = {step?:boolean;speed?:number};
export type LabAction = { type: 'code-lab' } & (
  | ({ command:'run' } & ProgramInput & RunControls)
  | ({ command:'controller-install';cell:LabPosition;name:string } & ProgramInput)
  | ({ command:'controller-start';cell:LabPosition;id:string;recovery?:SavedController } & RunControls)
  | { command:'controller-delete';cell:LabPosition;id:string }
  | { command:'controller-export';cell:LabPosition;id:string;request:string;recovery?:SavedController }
  | { command:'pause'|'resume'|'step'|'stop'; target?:string }
  | { command:'speed'; value:number }
  | { command:'key'|'chat'; value:string }
  | { command:'style'; color:CodeLabAgent['color']; tool:boolean }
  | { command:'room-rules'; rules:unknown }
  | { command:'reset-practice'; assignment:string }
  | { command:'classroom-mode'; enabled:boolean }
  | { command:'classroom-capture'; name:string }
  | { command:'classroom-layout'; layout:unknown }
  | { command:'classroom-reset'; revision:number }
  | { command:'submit'; assignment:string; program:unknown; reflection:string }
  | { command:'review'; target:string }
  | { command:'class-export';request:string }
  | { command:'export-done';request:string }
  | LabCourseAction
);
export interface LabGrade {
  id: string;
  state:'queued'|'replaying'|'passed'|'retry';
  steps:number;
  activeMs:number;
  attempts:number;
  used:string[];
}
export interface CodeLabReport extends LabReport {
  generation: number;
  game?: LabGame;
  materials: [string,number][];
  blueprints: Blueprint[];
  classProgress?: LabGrade[];
  review?: Pick<LabSubmission,'id'|'program'|'reflection'|'name'|'artifact'>;
  file?: LabExport;
}
export type LabSubmission = LabGrade&{assignment:string;program:LabProgram;reflection:string;name?:string;artifact?:ClassroomLayout};
type LabExport = {request:string;kind:'class';archive:LabClassArchive} |
  {request:string;kind:'controller';name:string;controller:SavedController};
type Grading = {id:string; vm:LabRuntime; api:LabWorld; world:World; now:number; turn:number};
export type SavedController = {
  id:string; cell:LabPosition; realm?:RealmId; program:LabProgram; breaks:string[]; blueprints:Blueprint[]; variables:[string,LabValue][];
};
interface Session {
  vm: LabRuntime;
  api: LabWorld;
  generation: number;
  sensed: Map<number,unknown>;
  signature?: string;
  report?: CodeLabReport;
  phase: number;
  next: number;
  controller?: {cell:LabPosition;id:string};
}
interface Room {
  programs: Map<string, Session>;
  controllers: Map<string,Map<string,SavedController>>;
  commands: Map<string, {at:number;count:number}>;
  input: Map<string, number>;
  errors: Map<string, CodeLabReport>;
  generation: number;
  tick: number;
  cursor: number;
  submissions: Map<string,LabSubmission>;
  classReports: Map<string,{serial:number; host:boolean; report:CodeLabReport; base?:CodeLabReport}>;
  classRevision: number;
  reviewing: Map<string,string>;
  exports: Map<string,LabExport>;
  grading?: Grading;
}
const rooms=new WeakMap<World,Room>();
function room(world:World) {
  let state=rooms.get(world);
  if(!state){
    state={programs:new Map(),controllers:new Map(),commands:new Map(),input:new Map(),errors:new Map(),generation:0,tick:0,cursor:0,
      submissions:new Map(),classReports:new Map(),classRevision:0,reviewing:new Map(),exports:new Map()};
    rooms.set(world,state);
  }
  return state;
}
const operationIds=new Set([...Object.keys(LAB_OPS),...Object.keys(LAB_EVENTS),...['do','set','if','repeat','while','until','forever','range','each','function','return','continue','break']]);
const registeredLimit=4;
const registrationKey=(realm:RealmId|undefined,cell:LabPosition)=>`${realm??'surface'}:${cellKey(cell)}`;
const normalizedCell=(value:unknown)=>labPosition(value)&&sameCell(gridCell(value),value);

function readInput(input:ProgramInput,allowed?:string[]) {
  return {
    program:readLabProgram(input.program,allowed?new Set(allowed):undefined),
    variables:readLabVariables(input.variables),
    breaks:Array.isArray(input.breaks)?input.breaks.slice(0,LAB_LIMITS.nodes).filter(id=>typeof id==='string'&&id.length<=64):[],
    blueprints:Array.isArray(input.blueprints)?input.blueprints.slice(0,12).flatMap(raw=>normalizeBlueprint(raw)??[]):[],
  };
}

function registrationValid(world:World,id:string,entry:SavedController) {
  if(entry.realm!==undefined&&!world.realms?.[entry.realm])return false;
  const view=realmView(world,entry.realm);
  return inLabWorld(view,entry.cell)&&ownedController(view,entry.cell,id)?.labRegistration?.id===entry.id;
}

export function saveControllerPrograms(world:World,id:string) {
  return [...rooms.get(world)?.controllers.get(id)?.values()??[]].filter(entry=>registrationValid(world,id,entry));
}

export function readControllerCopy(world:World,id:string,input:unknown):SavedController|undefined {
  const entry=input as SavedController|undefined;
  if(!entry||!normalizedCell(entry.cell)||typeof entry.id!=='string'||entry.realm!=null&&!realmId(entry.realm))return undefined;
  const place={id:entry.id,cell:gridCell(entry.cell),...(entry.realm?{realm:entry.realm}:{})};
  const saved={...entry,...place,realm:place.realm};
  if(!registrationValid(world,id,saved))return undefined;
  try{return {...readInput(entry),...place};}catch{return undefined;}
}

/** Compiled code is part of the owner's offline save, outside the replicated World. */
export function restoreControllerPrograms(world:World,id:string,saved:unknown) {
  if(!world.players[id]||!Array.isArray(saved)||!saved.length)return;
  const registrations=new Map<string,SavedController>();
  for(const raw of saved.slice(0,registeredLimit)){
    const entry=readControllerCopy(world,id,raw);
    if(entry)registrations.set(registrationKey(entry.realm,entry.cell),entry);
  }
  if(registrations.size)room(world).controllers.set(id,registrations);
}

function accessibleController(world:World,p:Adventurer,cell:LabPosition) {
  if(!normalizedCell(cell))labError('device');
  const view=realmView(world,p.realm?.id), area=world.codeLabClass?.areas?.[p.id];
  if(!inLabWorld(view,cell)||area&&(cell.x<area.left||cell.x>area.right||cell.z<area.front||cell.z>area.back))labError('protected');
  if(labDistance(cell,labPlayerPosition(view,p))>3.6)labError('distance');
  return ownedController(view,cell,p.id)??labError('protected');
}

const validStudentId=(id:unknown):id is string=>typeof id==='string'&&id.length>0&&id.length<=100;

export function canTeachCodeLab(world:World,id:string) {
  const rules=world.codeLabClass;
  return rules?.instructor ? id===rules.instructor||id===rules.substitute : sandboxHost(world,id);
}

export function canReceiveLabSubmissions(world:World) {
  return canTeachCodeLab(world,world.hostId??Object.keys(world.players)[0]);
}

/** Submission bodies are sent through a private connection to the nominated substitute. */
export function codeLabSubmissionCopies(world:World,id:string) {
  return world.codeLabClass?.substitute===id?rooms.get(world)?.submissions.values():undefined;
}

export function readLabSubmissionCopy(world:Pick<World,'codeLabClass'>,input:unknown):LabSubmission|undefined {
  const item=input as LabSubmission|undefined;
  const task=world.codeLabClass?.assignment;
  if(!item||!task||item.assignment!==task.id||!validStudentId(item.id)||task.recipients&&!task.recipients.includes(item.id)||
    typeof item.reflection!=='string'||item.reflection.length>280||!['queued','replaying','passed','retry'].includes(item.state)||
    ![item.attempts,item.steps,item.activeMs].every(n=>Number.isSafeInteger(n)&&n>=0)||
    !Array.isArray(item.used)||item.used.length>operationIds.size||!item.used.every(op=>operationIds.has(op)))return undefined;
  const allowed=world.codeLabClass?.operations, artifact=item.artifact==null?undefined:readClassroomLayout(item.artifact);
  if(item.artifact!=null&&(!artifact||artifact.blocks.length>LAB_LIMITS.buildCells*2))return undefined;
  if(item.name!=null&&(typeof item.name!=='string'||item.name.length>32))return undefined;
  try{
    return {id:item.id,assignment:task.id,program:readLabProgram(item.program,allowed?new Set(allowed):undefined),
      reflection:item.reflection,state:item.state,attempts:item.attempts,steps:item.steps,activeMs:item.activeMs,used:item.used.slice(),
      ...(artifact?{artifact}:{}),...(item.name?{name:item.name}:{})};
  }catch{return undefined;}
}

export function restoreLabSubmissions(world:World,id:string,copies:Iterable<LabSubmission>) {
  const rules=world.codeLabClass;
  if(!rules?.instructor||rules.substitute!==id||!sandboxHost(world,id))return;
  const state=room(world);
  for(const copy of copies){
    if(state.submissions.size>=40)break;
    const item=readLabSubmissionCopy(world,copy);
    if(item)state.submissions.set(item.id,item.state==='replaying'?{...item,state:'queued'}:item);
  }
  const {substitute,...classroom}=rules;
  world.codeLabClass={...classroom,instructor:id};
  state.classRevision++;
  world.revision++;
}

export function readLabClassRules(value:unknown):LabClassRules|null {
  const rules=value as LabClassRules|undefined;
  if(!rules||typeof rules.paused!=='boolean')return null;
  if(rules.instructor!=null&&!validStudentId(rules.instructor)||rules.substitute!=null&&!validStudentId(rules.substitute))return null;
  if(rules.practiceRevision!=null&&(!Number.isSafeInteger(rules.practiceRevision)||rules.practiceRevision<0))return null;
  if(rules.operations!=null&&(!Array.isArray(rules.operations)||rules.operations.length>operationIds.size||
    !rules.operations.every(op=>operationIds.has(op))))return null;
  if(rules.materials!=null&&(!Array.isArray(rules.materials)||rules.materials.length>128||
    !rules.materials.every(op=>typeof op==='string'&&Object.hasOwn(VOXEL_CATALOG,op))))return null;
  const areas: Record<string,LabArea>={};
  if(rules.areas!=null){
    if(!rules.areas||typeof rules.areas!=='object'||Array.isArray(rules.areas)||Object.keys(rules.areas).length>40)return null;
    for(const [id,area] of Object.entries(rules.areas)){
      if(!validStudentId(id)||Object.hasOwn(Object.prototype,id)||!area||
        ![area.left,area.right,area.front,area.back].every(n=>Number.isSafeInteger(n)&&Math.abs(n)<=10_000)||
        area.left>area.right||area.front>area.back)return null;
      if(Object.values(areas).some(other=>area.left<=other.right&&area.right>=other.left&&area.front<=other.back&&area.back>=other.front&&
        (area.left!==other.left||area.right!==other.right||area.front!==other.front||area.back!==other.back)))return null;
      areas[id]={left:area.left,right:area.right,front:area.front,back:area.back};
    }
  }
  const task=rules.assignment;
  if(task!=null&&(typeof task.id!=='string'||!/^[\w-]{1,48}$/.test(task.id)||
    !LAB_LESSONS.some(row=>row.id===task.lesson)||typeof task.title!=='string'||!task.title.trim()||task.title.length>72||
    typeof task.description!=='string'||task.description.length>280||task.hint!=null&&(typeof task.hint!=='string'||task.hint.length>180)||
    task.recipients!=null&&(!Array.isArray(task.recipients)||task.recipients.length>40||
      !task.recipients.every(id=>typeof id==='string'&&id.length<=100))||!Number.isSafeInteger(task.opensAt)||
    !Number.isSafeInteger(task.closesAt)||task.opensAt<0||task.closesAt<=task.opensAt))return null;
  let starter:LabProgram|undefined;
  try{if(task?.starter)starter=readLabProgram(task.starter,rules.operations?new Set(rules.operations):undefined);}
  catch{return null;}
  const practice=task?.practice!=null?readLabPractice(task.practice):undefined;
  if(practice===null)return null;
  const assignment=task?{id:task.id,lesson:task.lesson,title:task.title,description:task.description,
    opensAt:task.opensAt,closesAt:task.closesAt,...(task.hint?{hint:task.hint}:{}),
    ...(task.recipients?{recipients:task.recipients.slice()}:{}),...(starter?{starter}:{}),...(practice?{practice}:{})}:undefined;
  return {paused:rules.paused,...(rules.instructor?{instructor:rules.instructor}:{}),...(rules.substitute?{substitute:rules.substitute}:{}),
    ...(rules.operations?{operations:rules.operations.slice()}:{}),
    ...(rules.practiceRevision?{practiceRevision:rules.practiceRevision}:{}),
    ...(rules.materials?{materials:rules.materials.slice()}:{}),...(rules.areas?{areas}:{}),...(assignment?{assignment}:{})};
}
function reportError(state:Room,p:Adventurer,cause:unknown) {
  const error=cause instanceof LabError?{code:cause.code,detail:cause.detail}:{code:'program' as const,detail:''};
  state.errors.set(p.id,{generation:++state.generation,serial:1,status:'error',error,logs:[],variables:[],stack:[],events:[],
    steps:0,activeMs:0,materials:[],blueprints:[]});
}
function executionReport(world:World,id:string):CodeLabReport|undefined {
  const state=rooms.get(world);
  const error=state?.errors.get(id);
  if(error)return error;
  const session=state?.programs.get(id);
  if(!session)return undefined;
  const base=session.vm.report(),{game}=session.api;
  const signature=[base.serial,base.steps,game?.outcome,game?.score,game?.targets.filter(row=>row.collected).length,
    session.api.placements.size,session.api.blueprints.size].join('|');
  if(signature!==session.signature){
    session.signature=signature;
    session.report={...base,generation:session.generation,game:game?structuredClone(game):undefined,
      materials:[...session.api.materials],blueprints:[...session.api.blueprints.values()]};
  }
  return session.report;
}
export function codeLabReport(world:World,id:string):CodeLabReport|undefined {
  const base=executionReport(world,id),state=rooms.get(world);
  if(!state)return base;
  const host=canTeachCodeLab(world,id), assignment=world.codeLabClass?.assignment;
  const own=assignment?state.submissions.get(id):undefined;
  const pending=state.exports.get(id);
  const file=pending&&(pending.kind==='class'?host:registrationValid(world,id,pending.controller))?pending:undefined;
  if((!assignment||!host&&!own)&&!file)return base;
  const cached=state.classReports.get(id);
  if(cached&&cached.base===base&&cached.serial===state.classRevision&&cached.host===host&&cached.report.file===file)return cached.report;
  const grade=(sub:LabSubmission):LabGrade=>({
    id:sub.id,state:sub.state,steps:sub.steps,activeMs:sub.activeMs,attempts:sub.attempts,used:sub.used,
  });
  const selection=state.reviewing.get(id);
  const review=host&&selection?state.submissions.get(selection):undefined;
  const report:CodeLabReport={...(base??{generation:0,serial:0,status:'idle',logs:[],variables:[],stack:[],
    events:[],steps:0,activeMs:0,materials:[],blueprints:[]}),
    classProgress:assignment?host?[...state.submissions.values()].map(grade):own?[grade(own)]:[]:undefined,
    review:review?{id:review.id,program:review.program,reflection:review.reflection,name:review.name,artifact:review.artifact}:undefined,
    file};
  state.classReports.set(id,{base,host,serial:state.classRevision,report});
  return report;
}

function stop(session:Session,now:number) {
  session.vm.stop();
  session.api.clearPorts();
  session.api.finish('sleep',now);
}
export function suspendCodeLabPlayer(world:World,id:string,now:number,remove=false) {
  removeCoursePlayer(world,id);
  const state=rooms.get(world),session=state?.programs.get(id);
  if(session&&session.vm.status!=='stopped')stop(session,now);
  if(state?.exports.delete(id))state.classRevision++;
  if(remove&&state){
    state.programs.delete(id);state.commands.delete(id);state.input.delete(id);state.errors.delete(id);
    state.classReports.delete(id);
    state.reviewing.delete(id);
  }
}
export function restoreCodeLab(world:World) {
  rooms.delete(world);
  delete world.codeLabCourse;
  restoreClassroomMetadata(world);
  if(world.codeLabClass){
    const rules=readLabClassRules(world.codeLabClass);
    if(rules)world.codeLabClass=rules;
    else delete world.codeLabClass;
  }
  clearControllerOutputs(world);
  for(const id of Object.keys(world.realms??{})){
    if(!realmId(id))continue;
    const view=realmView(world,id);
    clearControllerOutputs(view);
    commitRealm(world,id,view);
  }
  for(const player of Object.values(world.players)){
    if(!player.codeLabAgent)continue;
    const agent=checkedAgent(player.codeLabAgent,world);
    if(agent&&(agent.realm===undefined||realmId(agent.realm)&&world.realms?.[agent.realm])&&inLabWorld(realmView(world,agent.realm),agent.cell))
      player.codeLabAgent=agent;
    else delete player.codeLabAgent;
  }
}
const commands=(value:unknown) => {
  if(typeof value!=='string'||!labChatValueHasKey(value))return null;
  const parts=value.trim().match(/"[^"\n]{0,32}"|[^\s"]+/g)??[];
  const key=labChatKey(parts.shift());
  if(!key||parts.length>LAB_LIMITS.parameters)return null;
  return {key,args:parts.map(part=>{
    if(part[0]==='"')return part.slice(1,-1);
    return /^-?\d+(?:\.\d+)?$/.test(part)&&Math.abs(Number(part))<=1e9?Number(part):part.slice(0,32);
  })};
};
export function applyCodeLabAction(world:World,p:Adventurer,action:LabAction,now:number) {
  if(world.gameMode!=='COOP'||world.ended||p.spectator||typeof action.command!=='string')return false;
  if(action.command==='classroom-mode'){
    if(world.started||!sandboxHost(world,p.id)||typeof action.enabled!=='boolean')return false;
    if(action.enabled)world.codeLabClassroom??={revision:0};
    else delete world.codeLabClassroom;
    world.revision++;
    return true;
  }
  if(!world.started)return false;
  const state=room(world), session=state.programs.get(p.id);
  if(action.command==='export-done'){
    const pending=state.exports.get(p.id);
    if(!pending||action.request!==pending.request)return false;
    state.exports.delete(p.id);state.classRevision++;
    return true;
  }
  if(action.command==='stop'){
    if(action.target&&action.target!==p.id&&!sandboxHost(world,p.id)&&!canTeachCodeLab(world,p.id))return false;
    const target=action.target??p.id, active=state.programs.get(target);
    if(!active)return false;
    state.errors.delete(target);
    stop(active,now);
    return true;
  }
  if(action.command==='pause'||action.command==='resume'||action.command==='step'){
    if(!session||world.codeLabClass?.paused||!canUseCodeLab(world,p,!session.controller))return false;
    state.errors.delete(p.id);
    if(action.command!=='resume')session.vm.pause(now);
    if(action.command!=='pause')session.vm.resume(action.command==='step',now);
    return true;
  }
  if(action.command==='key'||action.command==='chat'){
    if(!session||world.codeLabClass?.paused||now-(state.input.get(p.id)??-1000)<200||!canUseCodeLab(world,p,action.command==='chat'&&!session.controller))return false;
    state.input.set(p.id,now);
    if(action.command==='key')return codeLabKey(action.value)&&session.vm.trigger({event:'key',key:action.value});
    const command=commands(action.value);
    return !!command&&session.vm.trigger({event:'chat',...command});
  }
  const burst=state.commands.get(p.id);
  if(burst&&now-burst.at<450){
    if(burst.count>=(action.command.startsWith('course-')?6:2))return false;
    burst.count++;
  }else state.commands.set(p.id,{at:now,count:1});
  if(action.command==='room-rules'){
    if(!canTeachCodeLab(world,p.id))return false;
    const rules=readLabClassRules(action.rules);
    if(!rules)return false;
    const previous=world.codeLabClass;
    rules.instructor=previous?.instructor??p.id;
    if(previous?.assignment?.id===rules.assignment?.id&&previous?.practiceRevision)rules.practiceRevision=previous.practiceRevision;
    else delete rules.practiceRevision;
    const nominee=p.id===rules.instructor?rules.substitute:previous?.substitute;
    if(nominee&&nominee!==rules.instructor&&
      (nominee===previous?.substitute||Object.hasOwn(world.players,nominee)&&!world.players[nominee].spectator))rules.substitute=nominee;
    else delete rules.substitute;
    world.codeLabClass=rules;
    const assignmentChanged=JSON.stringify(previous?.assignment)!==JSON.stringify(rules.assignment);
    if(assignmentChanged){
      state.submissions.clear();state.classReports.clear();state.grading=undefined;state.reviewing.clear();state.classRevision++;
      for(const [id,file] of state.exports)if(file.kind==='class')state.exports.delete(id);
    }
    const restrictions=(value?:LabClassRules)=>JSON.stringify([value?.areas,value?.operations,value?.materials]);
    if(assignmentChanged||restrictions(previous)!==restrictions(rules)){
      for(const item of state.programs.values())stop(item,now);
    }
    for(const item of state.programs.values())item.vm.classPause(rules.paused,now);
    world.revision++;
    return true;
  }
  if(action.command==='reset-practice'){
    const rules=world.codeLabClass;
    if(!canTeachCodeLab(world,p.id)||!rules?.assignment||rules.assignment.id!==action.assignment)return false;
    world.codeLabClass={...rules,practiceRevision:(rules.practiceRevision??0)+1};
    world.revision++;
    return true;
  }
  if(action.command==='classroom-capture'||action.command==='classroom-layout'||action.command==='classroom-reset'){
    const classroom=world.codeLabClassroom;
    if(!classroom||!canTeachCodeLab(world,p.id))return false;
    if(action.command==='classroom-reset'){
      if(classroom.revision!==action.revision)return false;
      for(const active of state.programs.values())stop(active,now);
      state.programs.clear();
      state.controllers.clear();
      state.errors.clear();
      resetLabClassroom(world,p.id,now);
    }else{
      const layout=action.command==='classroom-capture'&&typeof action.name==='string'?captureClassroomLayout(world,action.name):
        action.command==='classroom-layout'?readClassroomLayout(action.layout):null;
      if(!layout||!classroomLayoutFits(world,layout)){
        reportError(state,p,new LabError('blueprint',''));
        return false;
      }
      world.codeLabClassroom={revision:classroom.revision+1,layout};
      world.revision++;
      state.errors.delete(p.id);
    }
    return true;
  }
  if(action.command==='course-sample'){
    if(!isEarthCourseSample(action.sample)||typeof action.solo!=='boolean')return false;
    const language=action.language===1||action.language===2?action.language:0;
    const game=buildEarthCourseSample(world,p,action.sample,now,language);
    if(!game||!applyLabCourse(world,p,{command:'course-publish',title:EARTH_COURSE_SAMPLES[action.sample].title[language],mode:action.sample,materials:action.materials},now,game))return false;
    const course=world.codeLabCourse!.id;
    applyLabCourse(world,p,{command:'course-join',course},now);
    if(action.solo)applyLabCourse(world,p,{command:'course-start',course},now);
    return true;
  }
  if(action.command==='course-publish'||action.command==='course-join'||action.command==='course-leave'||
    action.command==='course-start'||action.command==='course-close'||action.command==='course-talk'||action.command==='course-materials'){
    if(action.command==='course-publish'&&session?.api.realm!==p.realm?.id)return false;
    return applyLabCourse(world,p,action,now,session?.api.game);
  }
  if(action.command==='submit'){
    const task=world.codeLabClass?.assignment, previous=state.submissions.get(p.id);
    if(!task||task.id!==action.assignment||now<task.opensAt||now>=task.closesAt||
      task.recipients&&!task.recipients.includes(p.id)||
      !canUseCodeLab(world,p)||typeof action.reflection!=='string'||action.reflection.length>280||
      previous?.state==='queued'||previous?.state==='replaying'||state.submissions.size>=40&&!previous)return false;
    try{
      const operations=world.codeLabClass?.operations;
      const program=readLabProgram(action.program,operations?new Set(operations):undefined);
      state.errors.delete(p.id);
      state.submissions.set(p.id,{id:p.id,name:p.name.slice(0,32),assignment:task.id,program,reflection:action.reflection,state:'queued',
        steps:0,activeMs:0,attempts:(previous?.attempts??0)+1,used:[]});
      state.classRevision++;
      return true;
    }catch(error){reportError(state,p,error);return false;}
  }
  if(action.command==='review'){
    if(!canTeachCodeLab(world,p.id)||typeof action.target!=='string'||!state.submissions.has(action.target))return false;
    state.reviewing.set(p.id,action.target);state.classRevision++;return true;
  }
  if(action.command==='class-export'||action.command==='controller-export'){
    if(typeof action.request!=='string'||!/^[-a-f0-9]{36}$/.test(action.request))return false;
    if(action.command==='class-export'){
      const assignment=world.codeLabClass?.assignment;
      if(!assignment||!canTeachCodeLab(world,p.id))return false;
      state.exports.set(p.id,{request:action.request,kind:'class',archive:{version:1,kind:'code-lab-class',
        savedAt:now,assignment,submissions:[...state.submissions.values()]}});
    }else try{
      const registration=accessibleController(world,p,action.cell).labRegistration;
      if(!registration||registration.id!==action.id)labError('registration');
      const key=registrationKey(p.realm?.id,action.cell);
      const controller=state.controllers.get(p.id)?.get(key)??readControllerCopy(world,p.id,action.recovery);
      if(!controller||controller.id!==registration.id)labError('registration');
      state.exports.set(p.id,{request:action.request,kind:'controller',name:registration.name,controller});
    }catch(error){reportError(state,p,error);return false;}
    state.errors.delete(p.id);state.classRevision++;
    return true;
  }
  if(action.command==='speed'){
    if(!session||![1,2,4].includes(action.value))return false;
    session.vm.speed=action.value as 1|2|4;
    return true;
  }
  if(action.command==='style'){
    if(!p.codeLabAgent||!['jade','amber','violet'].includes(action.color)||typeof action.tool!=='boolean')return false;
    p.codeLabAgent.color=action.color;p.codeLabAgent.tool=action.tool;
    world.revision++;return true;
  }
  if(action.command==='controller-install'||action.command==='controller-delete'){
    try{
      if(world.codeLabClass?.paused)labError('classroom');
      if(!canUseCodeLab(world,p))labError('busy');
      const device=accessibleController(world,p,action.cell), realm=p.realm?.id;
      const key=registrationKey(realm,action.cell);
      const installations=state.controllers.get(p.id)??new Map<string,SavedController>();
      const replacesActive=session?.controller?.id===device.labRegistration?.id&&!!session?.controller;
      if(action.command==='controller-delete'){
        if(!device.labRegistration||device.labRegistration.id!==action.id)labError('device');
        if(replacesActive)stop(session,now);
        installations.delete(key);
        delete device.labRegistration;
      }else{
        if(typeof action.name!=='string'||!action.name.trim()||action.name.length>72)labError('program');
        for(const [key,entry] of installations)if(!registrationValid(world,p.id,entry))installations.delete(key);
        if(installations.size>=registeredLimit&&!installations.has(key))labError('limit');
        if(!state.controllers.has(p.id)&&state.controllers.size>=40){
          for(const id of state.controllers.keys())if(!Object.hasOwn(world.players,id))state.controllers.delete(id);
          if(state.controllers.size>=40)labError('limit');
        }
        const input=readInput(action,world.codeLabClass?.operations), id=crypto.randomUUID();
        if(replacesActive)stop(session,now);
        installations.set(key,{...input,id,cell:gridCell(action.cell),...(realm?{realm}:{})});
        device.labRegistration={id,name:action.name.trim()};
        state.controllers.set(p.id,installations);
      }
      state.errors.delete(p.id);
      world.revision++;
      return true;
    }catch(error){reportError(state,p,error);return false;}
  }
  if(action.command!=='run'&&action.command!=='controller-start')return false;
  try {
    if(world.codeLabClass?.paused)labError('classroom');
    if(!canUseCodeLab(world,p,action.command==='run'))labError('busy');
    let source:ProgramInput;
    let controller:Session['controller'];
    let recovered:SavedController[]|undefined;
    if(action.command==='controller-start'){
      const device=accessibleController(world,p,action.cell);
      if(device.enabled===false)labError('disabled');
      const key=registrationKey(p.realm?.id,action.cell);
      if(action.id!==device.labRegistration?.id)labError('registration');
      const previous=state.controllers.get(p.id)?.get(key);
      const saved=previous?.id===action.id?previous:readControllerCopy(world,p.id,action.recovery);
      if(!saved||saved.id!==action.id||registrationKey(saved.realm,saved.cell)!==key)labError('registration');
      source=saved;
      controller={id:saved.id,cell:saved.cell};
      if(saved!==previous){
        const savedCopies=saveControllerPrograms(world,p.id).filter(copy=>copy.id!==saved.id);
        if(savedCopies.length>=registeredLimit||!state.controllers.has(p.id)&&state.controllers.size>=40)labError('limit');
        recovered=[...savedCopies,saved];
      }
    }else source=action;
    const {program,variables,breaks,blueprints}=readInput(source,world.codeLabClass?.operations);
    if(recovered)restoreControllerPrograms(world,p.id,recovered);
    if(session)stop(session,now);
    const rules=world.codeLabClass;
    const api=new LabWorld(world,p,p.realm?.id,{blueprints,materials:rules?.materials?new Set(rules.materials):undefined,
      range:rules?.areas?.[p.id]});
    const vm=new LabRuntime(program,api.call,breaks);
    vm.start(now,variables);
    if(action.speed===2||action.speed===4)vm.speed=action.speed;
    if(action.step===true){vm.pause();vm.resume(true);}
    state.errors.delete(p.id);
    state.programs.set(p.id,{vm,api,generation:++state.generation,sensed:new Map(),phase:calendar(api.world).phase,next:now,controller});
    return true;
  } catch (error) {
    if(session)stop(session,now);
    reportError(state,p,error);
    return false;
  }
}

function advanceGrading(root:World,state:Room,now:number) {
  const assignment=root.codeLabClass?.assignment;
  if(!assignment)return 0;
  const lesson=classroomLesson(assignment);
  if(!lesson)return 0;
  if(!state.grading){
    const item=[...state.submissions.values()].find(sub=>sub.state==='queued');
    if(!item)return 0;
    const world=createLabLessonWorld(item.id,'Lab',lesson.fixture,now,lesson.layout);
    const materials=root.codeLabClass.materials;
    const api=new LabWorld(world,world.players[item.id],undefined,{materials:materials?new Set(materials):undefined});
    const vm=new LabRuntime(item.program,api.call,[],()=>.5);
    vm.start(now);
    state.grading={id:item.id,world,api,vm,now,turn:0};
    state.submissions.set(item.id,{...item,state:'replaying'});state.classRevision++;
  }
  const grade=state.grading, item=state.submissions.get(grade.id)!;
  grade.now+=250;
  // Grading shares a bounded slice and never touches the classroom's live terrain or inventories.
  advanceWorld(grade.world,grade.now);
  const spent=grade.vm.advance(grade.now);
  const report=grade.vm.report();
  if(['error','done','armed','stopped'].includes(report.status)||++grade.turn>=360){
    const edits=grade.world.voxels?.edits;
    const keys=new Set([...grade.api.placements.keys(),...grade.api.breaks]);
    const artifact=readClassroomLayout({version:1,name:'Code Lab',blocks:[...keys].flatMap(key=>{
      if(!edits||!Object.hasOwn(edits,key))return [];
      return [[...key.split(',').map(Number),edits[key],grade.world.voxels?.rotations?.[key]??0]];
    })});
    state.submissions.set(item.id,{...item,state:lessonPassed(lesson,grade.world,item.id,report)?'passed':'retry',
      activeMs:report.activeMs,steps:report.steps,used:report.used??[],...(artifact?.blocks.length?{artifact}:{})});
    state.grading=undefined;state.classRevision++;
  }
  return spent;
}

function sensedEvent(session:Session,index:number,read:()=>unknown,trigger:(a:unknown)=>LabTrigger|undefined) {
  const value=read();
  if(session.sensed.has(index)&&session.sensed.get(index)!==value){
    const event=trigger(value);
    if(event)session.vm.trigger(event,session.vm.program.handlers[index]);
  }
  session.sensed.set(index,value);
}
function sensors(session:Session) {
  const {vm,api}=session, phase=calendar(api.world).phase;
  const day=phase<2;
  if(day!==(session.phase<2))vm.trigger({event:day?'day':'night'});
  session.phase=phase;
  for(const [index,h] of vm.program.handlers.entries()){
    const cell=h.cell;
    const event=(args:LabValue[]=[]):LabTrigger=>({event:h.event,cell,key:h.key,args});
    if(h.event==='signalOn'||h.event==='signalOff'){
      sensedEvent(session,index,()=>api.signal(cell!)>0,value=>value===(h.event==='signalOn')&&
        vm.event!=='signalOn'&&vm.event!=='signalOff'?event():undefined);
    }else if(h.event==='controllerInput'){
      const values=api.controllerInputs(cell!),previous=session.sensed.get(index) as number[]|undefined;
      const port=previous?values.findIndex((level,i)=>level!==previous[i]):-1;
      session.sensed.set(index,[...values]);
      if(port>=0&&vm.event!=='controllerInput')vm.trigger(event([port,values[port],previous![port]]),h);
    }else if(h.event==='arrive'){
      sensedEvent(session,index,()=>sameCell(gridCell(api.playerPosition),cell!),value=>value?event():undefined);
    }else if(h.event==='station'){
      sensedEvent(session,index,()=>api.stationCart(cell!),value=>value?event([String(value)]):undefined);
    }else if(h.event==='crop'){
      sensedEvent(session,index,()=>api.ripe(cell!),value=>value?event():undefined);
    }else if(h.event==='animal'){
      sensedEvent(session,index,()=>h.key?api.nearbySpecies().includes(h.key):api.nearbySpecies().length>0,value=>value?event():undefined);
    }
  }
}
export function advanceCodeLab(world:World,now:number) {
  const state=rooms.get(world);
  if(!state||now-state.tick<LAB_LIMITS.tickMs)return;
  state.tick=now;
  if(world.ended){for(const session of state.programs.values())if(session.vm.status!=='stopped')stop(session,now);return;}
  advanceLabCourse(world,now,(id,key,cell)=>state.programs.get(id)?.vm.trigger({event:'goal',key,cell}));
  if(world.codeLabClass?.paused)return;
  const actors=[...state.programs], length=actors.length;
  let budget:number=LAB_LIMITS.worldSteps-advanceGrading(world,state,now);
  for(let i=0;i<length;i++){
    const [id,session]=actors[(state.cursor+i)%length];
    const p=world.players[id],{api,vm}=session;
    if(now<session.next)continue;
    session.next=now+Math.max(LAB_LIMITS.tickMs,500/vm.speed);
    if(p!==api.owner||p.realm?.id!==api.realm||!canUseCodeLab(world,p,!session.controller)||
      api.agent&&labDistance(api.agent.cell,api.position)>LAB_LIMITS.radius+4){
      if(vm.status!=='stopped')stop(session,now);
      continue;
    }
    if(session.controller){
      const device=ownedController(api.world,session.controller.cell,p.id);
      if(device?.enabled===false||device?.labRegistration?.id!==session.controller.id){
        if(vm.status!=='stopped')stop(session,now);
        continue;
      }
    }
    api.advanceGame(vm,now);
    if(!vm.accepting)continue;
    sensors(session);
    if(budget<=0)continue;
    const before=vm.status;
    budget-=vm.advance(now,budget);
    if(vm.status!==before&&vm.status==='error'){
      api.clearPorts();
      api.finish(vm.fault?.code==='floor'||vm.fault?.code==='blocked'?'puzzled':'error',now);
    }
    if(vm.status!==before&&vm.status==='done')api.finish('done',now);
  }
  state.cursor=length?(state.cursor+1)%length:0;
}

export function captureLabPlayerAction(world:World,p:Adventurer,action:Action) {
  const realm=p.realm?.id;
  if(action.type==='move'||action.type==='voxel-move')return {realm,position:{x:p.position3D?.x??p.x+.5,z:p.position3D?.z??p.y+.5}};
  if(!rooms.has(world))return undefined;
  if(action.type==='voxel-break'||action.type==='voxel-place'){
    if(![action.x,action.y,action.z].every(n=>Number.isSafeInteger(n)&&Math.abs(n)<10000))return undefined;
    const cell={x:action.x,y:action.y,z:action.z};
    return {realm,cell,block:blockAt(realmView(world,realm),cell.x,cell.y,cell.z)};
  }
  if(action.type==='voxel-jump')return {realm};
  return undefined;
}
export function observeLabPlayerAction(world:World,p:Adventurer,action:Action,capture:ReturnType<typeof captureLabPlayerAction>) {
  if(!capture)return;
  if(capture.position){
    const dx=(p.position3D?.x??p.x+.5)-capture.position.x,dz=(p.position3D?.z??p.y+.5)-capture.position.z;
    if(dx||dz)p.codeLabFacing=Math.abs(dx)>Math.abs(dz)?dx>0?1:3:dz>0?2:0;
  }
  const state=rooms.get(world);
  if(!state||world.codeLabClass?.paused)return;
  if(action.type==='voxel-jump'){
    state.programs.get(p.id)?.vm.trigger({event:'jump'});
    return;
  }
  if(!capture.cell)return;
  const {cell,realm}=capture, before=capture.block, after=blockAt(realmView(world,realm),cell.x,cell.y,cell.z);
  if(before===after)return;
  for(const session of state.programs.values()){
    if(session.api.realm!==realm||labDistance(cell,session.api.position)>LAB_LIMITS.radius||
      !session.vm.program.handlers.some(h=>h.cell&&sameCell(h.cell,cell)))continue;
    session.vm.trigger({event:after?'placed':'broken',cell,args:[after??before??'']});
  }
}
