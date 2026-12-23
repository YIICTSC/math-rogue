export const STUDY_PROGRESS_NAME_LIMIT=16;
export const STUDY_PROGRESS_ATTENDANCE_NUMBERS:readonly number[]=Object.freeze(Array.from({length:40},(_,i)=>i+1));
export type StudyProgressOrder='attendance'|'score';
export function orderedStudyProgressNumbers(rows:readonly {attendanceNumber:number;score:number}[], order:StudyProgressOrder){
  if(order==='attendance')return STUDY_PROGRESS_ATTENDANCE_NUMBERS;
  const scores=new Map(rows.map(row=>[row.attendanceNumber,row.score]));
  return [...STUDY_PROGRESS_ATTENDANCE_NUMBERS].sort((a,b)=>
    (scores.get(b)??-1)-(scores.get(a)??-1)||a-b);
}
export function studyProgressAttendanceNumber(raw:unknown):number|null{
  return typeof raw==='number'&&Number.isInteger(raw)&&raw>=1&&raw<=STUDY_PROGRESS_ATTENDANCE_NUMBERS.length?raw:null;
}
const attendanceKey=(code:string)=>'gakuro-study-progress-attendance:'+code;
export function readStudyProgressAttendanceNumber(code:string):number|null{
  try{return studyProgressAttendanceNumber(Number(sessionStorage.getItem(attendanceKey(code))));}
  catch{return null;}
}
export function rememberStudyProgressAttendanceNumber(code:string,number:number){
  try{sessionStorage.setItem(attendanceKey(code),String(number));}catch{/* The selected number still works in this tab. */}
}
export function studyProgressName(raw:unknown):string|null{
  if(typeof raw!=='string'||raw.length>64||/[\p{Cc}\p{Cf}\p{Cs}]/u.test(raw))return null;
  const name=raw.trim().replace(/\s+/gu,' ');
  return name&&[...name].length<=STUDY_PROGRESS_NAME_LIMIT?name:null;
}
