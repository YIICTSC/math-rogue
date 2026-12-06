import {getConditions,type IslandPoint,type IslandState} from './engine';
import {atIslandFacility} from './islandFacilityApproach';
import {freePositionAllowed,movementCell} from './freeMovement';
import {GYM_MAX_MS,HOURS,SCHOOL_MAP_LESSONS,SCHOOL_TOPICS,parseCampusLedger,validGymTime,type CampusFacilityId,type SchoolTopic} from './islandCampusData';

export const CAMPUS_ENTRY={x:4,z:5};
export const CAMPUS_WIDTH=9,CAMPUS_HEIGHT=6;
export const SCHOOL_STATIONS=[
 {topic:'landmarks',x:1,z:2},{topic:'supplies',x:4,z:2},{topic:'walks',x:7,z:2},
] as const;
export const GYM_LINE={x:4,z:5};
export const GYM_CONES=[{x:2,z:4},{x:2,z:1},{x:6,z:1},{x:6,z:4}] as const;
const same=(a:IslandPoint,b:IslandPoint)=>a.x===b.x&&a.z===b.z;
export const insideCampus=(id:CampusFacilityId,p:IslandPoint)=>Number.isInteger(p.x)&&Number.isInteger(p.z)&&
 p.x>=0&&p.x<CAMPUS_WIDTH&&p.z>=0&&p.z<CAMPUS_HEIGHT&&!(id==='facility-school'&&SCHOOL_STATIONS.some(s=>same(s,p)));
export function campusNextTo(id:CampusFacilityId,p:IslandPoint,q:IslandPoint){
 const c=movementCell(p);
 return freePositionAllowed(p,cell=>insideCampus(id,cell))&&Math.abs(c.x-q.x)+Math.abs(c.z-q.z)===1;
}
export function campusCenter(id:CampusFacilityId,p:IslandPoint,q:IslandPoint){
 return freePositionAllowed(p,cell=>insideCampus(id,cell))&&same(movementCell(p),q);
}
export function campusOpen(s:IslandState,id:CampusFacilityId){
 const {hour}=getConditions(s),[start,end]=HOURS[id];return hour>=start&&hour<end;
}
export type CampusCode='stamped'|'already'|'wrong'|'far'|'closed'|'stale'|'saved'|'invalid'|'save-failed'|'unavailable';
export type CampusAction={kind:'stamp';topic:SchoolTopic;answer:number}|{kind:'gym';run:CompletedGymCourse};
type Owner=Readonly<{seed:string;mode:IslandState['mode'];createdAt:number}>;
const owner=(s:IslandState):Owner=>({seed:s.seed,mode:s.mode,createdAt:s.createdAt});
const owns=(s:IslandState,o:Owner)=>s.seed===o.seed&&s.mode===o.mode&&s.createdAt===o.createdAt;
type GymCourse=Readonly<{owner:Owner;start:number;sequence:number;marks:readonly number[]}>;
export type CompletedGymCourse=Readonly<{course:GymCourse;finish:number}>;
const clock=(n:number)=>Number.isSafeInteger(n)&&n>=0;
export function startGymCourse(s:IslandState,p:IslandPoint,now:number):GymCourse|null{
 if(!atIslandFacility(s,'facility-gym')||!campusOpen(s,'facility-gym')||!campusCenter('facility-gym',p,GYM_LINE)||!clock(now)||(s.campusLedger?.gym?.rounds??0)>=9999)return null;
 return {owner:owner(s),start:now,sequence:(s.campusLedger?.gym?.rounds??0)+1,marks:[]};
}
export function markGymCourse(s:IslandState,p:IslandPoint,q:GymCourse,at:number):GymCourse{
 const goal=GYM_CONES[q.marks.length];
 if(!goal||!clock(at)||at<=(q.marks.at(-1)??q.start)||at-q.start>GYM_MAX_MS||
 !owns(s,q.owner)||!campusCenter('facility-gym',p,goal)||!atIslandFacility(s,'facility-gym')||!campusOpen(s,'facility-gym'))return q;
 return {...q,marks:[...q.marks,at]};
}
export function finishGymCourse(s:IslandState,p:IslandPoint,course:GymCourse,at:number):CompletedGymCourse|null{
 if(!owns(s,course.owner)||course.sequence!==(s.campusLedger?.gym?.rounds??0)+1||course.sequence>9999||!atIslandFacility(s,'facility-gym')||!campusOpen(s,'facility-gym')||
 !campusCenter('facility-gym',p,GYM_LINE)||!clock(at)||!validGymTime(at-course.start)||course.marks.length!==GYM_CONES.length||
 !course.marks.every((m,i)=>clock(m)&&m>(course.marks[i-1]??course.start)&&m<at))return null;
 return {course,finish:at};
}
export function applyCampusAction(s:IslandState,p:IslandPoint,a:CampusAction):{code:CampusCode;next?:IslandState}{
 const id=a.kind==='stamp'?'facility-school':'facility-gym';
 if(!atIslandFacility(s,id)||s.campusLedger&&!parseCampusLedger(s.campusLedger))return {code:'unavailable'};
 if(!campusOpen(s,id))return {code:'closed'};
 const stamps=s.campusLedger?.stamps??[],gym=s.campusLedger?.gym;
 if(a.kind==='stamp'){
  const station=SCHOOL_STATIONS.find(station=>station.topic===a.topic);if(!station)return {code:'invalid'};
  if(!campusNextTo(id,p,station))return {code:'far'};
  if(stamps.includes(a.topic))return {code:'already'};
  if(SCHOOL_MAP_LESSONS[a.topic].correct!==a.answer)return {code:'wrong'};
  return {code:'stamped',next:{...s,campusLedger:{version:1,stamps:SCHOOL_TOPICS.filter(t=>t===a.topic||stamps.includes(t)),...(gym?{gym}:{})}}};
 }
 const valid=finishGymCourse(s,p,a.run.course,a.run.finish);
 if(!valid)return {code:'invalid'};
 const last=valid.finish-valid.course.start;
 return {code:'saved',next:{...s,campusLedger:{version:1,stamps,gym:{last,best:Math.min(last,gym?.best??last),rounds:valid.course.sequence}}}};
}
