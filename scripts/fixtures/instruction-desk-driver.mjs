export const controls={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x',64:'Escape'};
export const history=(s,t,i,k)=>s['h'+t+'_'+i+k];
export const page=(s,t,i,k)=>s['p'+t+'_'+i+k];
export function choice(s){
 if(s.state!==0||s.mark)return 0;
 const a=s.op?s.moduleB:s.moduleA,b=s.op?s.moduleA:s.moduleB;
 return (s.goal?a<b:a>b)?4:8;
}
export function makeDeskDriver(probe,tick,advanceFrames){
 async function step(k=0){return tick(k,k);}
 // Jump only over known inert frames, never past an actual load/next slot.
 async function drain(){let s=await probe();if(!s.phase&&(s.state===0||s.state===1)){
  if(advanceFrames&&s.remaining>2){const start=s.age;await advanceFrames(s.remaining-1);s=await probe();if(s.age!==start){}}
  else s=await tick(0,0);
 }return s;}
 async function wait(pred,limit=2500){
  for(let i=0;i<limit;i++){const s=await probe();if(pred(s))return s;if(s.phase)throw Error('Unexpected terminal '+JSON.stringify(s));await tick(0,0);}throw Error('No state');
 }
 async function waitLoad(target){for(let i=0;i<300;i++){const s=await probe();if(s.loads>=target||s.phase)return s;if(s.state===0)await drain();else await tick(0,0);}throw Error('No actual module load');}
 async function mark(k){const before=await probe();if(before.state!==0||before.mark)throw Error('Cannot mark current module');const s=await step(k);return {before,s};}
 async function sortOne(){
  let s=await probe();if(s.state===1)s=await wait(q=>q.state===0);
  if(s.state!==0||s.phase)throw Error('No active module');
  const id=s.slot,loads=s.loads;if(!s.mark){const k=choice(s);await mark(k);}
  s=await waitLoad(loads+1);if(s.lastSlot!==id)throw Error('FIFO load skipped current module');return s;
 }
 async function tray(){for(let i=0;i<12;i++){const s=await probe();if(s.phase||s.state===2)return s;await sortOne();}throw Error('Task did not finish');}
 async function finish(){let s=await probe();if(!s.phase&&s.state!==2)s=await tray();if(s.state===2&&!s.phase){await step(16);s=await tray();}return s;}
 return {step,wait,waitLoad,mark,sortOne,tray,finish,drain};
}
