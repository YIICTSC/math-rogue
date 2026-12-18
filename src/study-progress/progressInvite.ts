export type StudyProgressInvite = {code:string;assignmentId:string};
const ROOM=/^[a-f0-9]{32}$/;
const key=(code:string)=>'gakuro-study-progress-assignment:'+code;
export function readStudyProgressInvite(assignmentFromLink?:{id:string}|null):StudyProgressInvite|null{
  if(typeof window==='undefined')return null;
  const code=(new URLSearchParams(window.location.search).get('studyProgress')??'').toLowerCase();
  if(!ROOM.test(code))return null;
  if(assignmentFromLink?.id)return {code,assignmentId:assignmentFromLink.id};
  try{
    const assignmentId=sessionStorage.getItem(key(code));
    return assignmentId?{code,assignmentId}:null;
  }catch{return null;}
}
export function rememberStudyProgressInvite(invite:StudyProgressInvite){
  try{sessionStorage.setItem(key(invite.code),invite.assignmentId);}catch{/* Network monitoring still works in the open tab. */}
}
export function forgetStudyProgressInvite(invite:StudyProgressInvite){
  try{sessionStorage.removeItem(key(invite.code));}catch{/* Private storage may be disabled. */}
  if(typeof window!=='undefined'){
    const url=new URL(window.location.href);
    if(url.searchParams.get('studyProgress')?.toLowerCase()===invite.code){
      url.searchParams.delete('studyProgress');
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