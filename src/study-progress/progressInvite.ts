import {classroomTeacherKey} from './classroomAuthority';
import {studyProgressAttendanceNumber,studyProgressName} from './progressIdentity';

export type StudyProgressInvite = {code:string;assignmentId:string|null;teacherKey?:string};
type ProgressSnapshot={unit:string;correct:number;gameProgress:number};
export type StudyProgressSession={
  invite:StudyProgressInvite;displayName:string;attendanceNumber:number;snapshot?:ProgressSnapshot;teacherUnitConsent?:true;
};
const ROOM=/^[a-f0-9]{32}$/;
const activeKey='gakuro-study-progress-active:v1';
const key=(code:string)=>'gakuro-study-progress-assignment:'+code;
const validId=(v:unknown):v is string=>typeof v==='string'&&v.length>0&&v.length<=160;
function safeSnapshot(raw:unknown):ProgressSnapshot|undefined{
  if(!raw||typeof raw!=='object')return;
  const s=raw as Partial<ProgressSnapshot>;
  if(typeof s.unit!=='string'||s.unit.length>48||typeof s.correct!=='number'||!Number.isInteger(s.correct)||s.correct<0||s.correct>9999
    ||typeof s.gameProgress!=='number'||!Number.isInteger(s.gameProgress)||s.gameProgress<0||s.gameProgress>100)return;
  return {unit:s.unit,correct:s.correct,gameProgress:s.gameProgress};
}
export function readStudyProgressSession():StudyProgressSession|null{
  try{
    const s=JSON.parse(sessionStorage.getItem(activeKey)??'null') as Partial<StudyProgressSession>|null;
    if(!s?.invite||typeof s.invite.code!=='string'||!ROOM.test(s.invite.code)
      ||(s.invite.assignmentId!==null&&!validId(s.invite.assignmentId)))return null;
    const displayName=studyProgressName(s.displayName),attendanceNumber=studyProgressAttendanceNumber(s.attendanceNumber);
    if(!displayName||attendanceNumber===null)return null;
    const {code,assignmentId}=s.invite,teacherKey=classroomTeacherKey(s.invite.teacherKey);
    return {invite:{code,assignmentId,...(teacherKey?{teacherKey}:{})},displayName,attendanceNumber,snapshot:safeSnapshot(s.snapshot),
      ...(teacherKey&&s.teacherUnitConsent===true?{teacherUnitConsent:true as const}:{})};
  }catch{return null;}
}
export function readStudyProgressInvite(assignmentFromLink?:{id:string}|null):StudyProgressInvite|null{
  if(typeof window==='undefined')return null;
  const params=new URLSearchParams(window.location.search),saved=readStudyProgressSession();
  if(!params.has('studyProgress'))return saved?.invite??null;
  const code=(params.get('studyProgress')??'').toLowerCase();
  if(!ROOM.test(code))return null;
  const teacherKey=(saved?.invite.code===code?saved.invite.teacherKey:undefined)??classroomTeacherKey(params.get('studyHost'));
  const teacher=teacherKey?{teacherKey}:{};
  if(validId(assignmentFromLink?.id))return {code,assignmentId:assignmentFromLink.id,...teacher};
  if(saved?.invite.code===code)return {...saved.invite,...teacher};
  try{
    const assignmentId=sessionStorage.getItem(key(code));
    return {code,assignmentId:validId(assignmentId)?assignmentId:null,...teacher};
  }catch{return {code,assignmentId:null,...teacher};}
}
export function supersedeStudyProgressSession(invite:StudyProgressInvite){
  try{
    const saved=readStudyProgressSession();
    if(saved&&saved.invite.code!==invite.code)sessionStorage.removeItem(activeKey);
  }catch{/* Unavailable storage does not block manual participation. */}
}
export function rememberStudyProgressSession(session:StudyProgressSession){
  try{
    if(session.invite.assignmentId)sessionStorage.setItem(key(session.invite.code),session.invite.assignmentId);
    sessionStorage.setItem(activeKey,JSON.stringify(session));
  }catch{/* Network monitoring still works in the open tab. */}
}
export function forgetStudyProgressInvite(invite:StudyProgressInvite){
  try{
    sessionStorage.removeItem(key(invite.code));
    if(readStudyProgressSession()?.invite.code===invite.code)sessionStorage.removeItem(activeKey);
  }catch{/* Private storage may be disabled. */}
  if(typeof window!=='undefined'){
    const url=new URL(window.location.href);
    if(url.searchParams.get('studyProgress')?.toLowerCase()===invite.code){
      url.searchParams.delete('studyProgress');
      url.searchParams.delete('studyHost');
      window.history.replaceState(window.history.state,'',url.href);
    }
  }
}
/** Capped completion, using the assignment’s existing goal and custom-question rules. */
export function studyAssignmentPercent(
  units:readonly {modes:readonly string[];targetCorrect?:number}[],
  customTarget:number,
  answers:readonly {correct:boolean;mode:string;problemId?:string}[],
){
  const targets=units.map(u=>Math.max(1,Math.trunc(Number(u.targetCorrect))||10));
  const customIds=new Set<string>();
  for(const answer of answers){
    if(!answer.correct)continue;
    if(answer.mode==='ASSIGNMENT_CUSTOM'){
      if(answer.problemId)customIds.add(answer.problemId);
    }
  }
  // Existing assignment completion evaluates each configured target independently.
  const total=targets.reduce((a,b)=>a+b,0)+customTarget;
  if(!total)return 0;
  const counts=new Map<string,number>();
  for(const answer of answers)if(answer.correct&&answer.mode!=='ASSIGNMENT_CUSTOM')
    counts.set(answer.mode,(counts.get(answer.mode)??0)+1);
  const done=units.reduce((sum,u,i)=>sum+Math.min(targets[i],[...new Set(u.modes)].reduce((n,m)=>n+(counts.get(m)??0),0)),0)
    +Math.min(customTarget,customIds.size);
  return Math.min(100,Math.floor(100*done/total));
}