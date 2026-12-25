export const LEFT=1,RIGHT=2,UP=4,DOWN=8,A=16,B=32,PERIOD=120,LCD_FIELDS=56;
export const boundary=(level,w)=>(w+level*2)%3;
export const useSwap=w=>w%3!==2;
export function plannedPair(level,w,cursor=0){
 const want=boundary(level,w),moves=[];
 if(useSwap(w)){while(cursor<want){moves.push(RIGHT);cursor++;}while(cursor>want){moves.push(LEFT);cursor--;}moves.push(A);}
 moves.push(B);
 return {moves,cursor};
}
export function plannedBatch(stage,trial=false,waves=80){
 const level=trial?8:stage,moves=[];let cursor=0;
 for(let w=0;w<waves;w++){const row=plannedPair(level,w,cursor);moves.push(...row.moves);cursor=row.cursor;}return moves;
}
// A real delayed solution, selected by exploring only ordinary permutations
// and landing outcomes. It follows 12 genuine gravity waves, spends two of
// three integrity points, and clears after 192 native ticks (23.04 seconds).
export const latePermutations=[[0,2,1,3],[0,1,2,3],[2,3,0,1],[0,2,3,1],[0,1,2,3],[3,0,1,2],[3,1,2,0],[1,2,0,3],[0,3,2,1],[0,2,1,3],[2,1,3,0],[0,1,2,3]];
export function lateBatch(){
 const commands=[];let cursor=0;
 for(const want of latePermutations){
  const order=[0,1,2,3],steps=[];
  for(let slot=0;slot<4;slot++){
   let i=order.indexOf(want[slot]);
   while(i>slot){const b=i-1;while(cursor<b){steps.push(RIGHT);cursor++;}while(cursor>b){steps.push(LEFT);cursor--;}steps.push(A);[order[b],order[b+1]]=[order[b+1],order[b]];i--;}
  }
  if(steps.length>=16)throw Error('Too many inputs before pair descent');
  commands.push(...steps,...Array(16-steps.length).fill(0));
 }
 return commands;
}
