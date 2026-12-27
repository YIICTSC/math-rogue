export const controls={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x',64:'Escape'};
export const rival=(s,i,k)=>s['r'+i+k];
export function inputFor(s,lastA=false){
 if(s.ready||s.phase)return 0;
 const target=[0,1].filter(i=>rival(s,i,'State')!==3).sort((i,j)=>Number(rival(s,j,'State')!==0)-Number(rival(s,i,'State')!==0)||Math.abs(s.px-rival(s,i,'X'))-Math.abs(s.px-rival(s,j,'X')))[0];
 if(target===undefined)return 0;
 const mode=rival(s,target,'State'),delta=rival(s,target,'X')-s.px,dir=Math.sign(delta);
 let mask=0;
 if(mode!==0){if(Math.abs(delta)>4)mask|=dir>0?2:1;if(s.py>0)mask|=32;}
 else{
  const gap=s.py-rival(s,target,'Y'),predicted=gap+s.pv-rival(s,target,'Vy');
  if(gap<6&&Math.abs(delta)<35)mask|=dir>0?1:2;
  else if(Math.abs(delta)>4)mask|=dir>0?2:1;
  if(!lastA&&predicted<8&&s.pv<8)mask|=16;
  else if(predicted>23&&s.pv>-5)mask|=32;
 }
 return mask;
}
export function makeAirTagDriver(probe,tick){
 let lastA=false;
 async function step(mask){const s=await tick(mask,mask&16?16:0);lastA=!!(mask&16);return s;}
 async function wait(pred,limit=1000){for(let i=0;i<limit;i++){const s=await probe();if(pred(s))return s;if(s.phase)throw Error('Unexpected terminal '+JSON.stringify(s));await step(0);}throw Error('State not reached');}
 async function playUntil(pred,limit=1000){for(let i=0;i<limit;i++){const s=await probe();if(pred(s))return s;if(s.phase)throw Error('Unexpected terminal '+JSON.stringify(s));await step(inputFor(s,lastA));}throw Error('Air tag route not reached');}
 const firstTag=()=>playUntil(s=>s.tags>0);
 const firstMark=()=>playUntil(s=>s.marks>0);
 const finish=()=>playUntil(s=>s.phase!==0);
 return {step,wait,playUntil,firstTag,firstMark,finish};
}
