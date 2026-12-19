/** Room rhythm is slot-local and deliberately independent of the old study flag. */
export type RoomLesson = {moves:0|1;pending:boolean;shield:boolean};
export const ROOM_LESSON_QUESTIONS=1;
export const newRoomLesson=():RoomLesson=>({moves:0,pending:false,shield:false});

export function restoreRoomLesson(raw:unknown):RoomLesson{
  if(!raw||typeof raw!=='object')return newRoomLesson();
  const v=raw as Partial<RoomLesson>;
  if((v.moves!==0&&v.moves!==1)||typeof v.pending!=='boolean'||typeof v.shield!=='boolean')return newRoomLesson();
  return {moves:v.pending?0:v.moves,pending:v.pending,shield:v.shield};
}

export function roomLessonAfterMove(state:RoomLesson,from:string,to:string,enabled:boolean):RoomLesson{
  if(!enabled||from===to||state.pending)return state;
  return state.moves===0?{...state,moves:1}:{...state,moves:0,pending:true};
}

export type RoomLessonAnswers={total:number;wrong:number};
export function perfectRoomLesson(answers:RoomLessonAnswers,reportedCorrect:number,required=ROOM_LESSON_QUESTIONS){
  // Debug skip can report a positive score without any answer. Delayed, wrong,
  // incomplete or duplicated submissions never count as a perfect round.
  return required>0&&answers.total===required&&answers.wrong===0&&reportedCorrect===required;
}

export function finishRoomLesson(state:RoomLesson,perfect:boolean):RoomLesson{
  if(!state.pending)return state;
  return {moves:0,pending:false,shield:state.shield||perfect};
}

export function roomLessonDamage(state:RoomLesson,damage:number){
  if(!state.shield||damage<=0)return {state,damage,used:false};
  return {state:{...state,shield:false},damage:Math.max(0,damage-1),used:true};
}
