/* Independent high-level replay/oracle, not runtime code. */
const Q=16,A=16,B=32;
export const routes=[
 [48,59,110,21,31,24,88],[51,66,118,22,33,25,95],
 [46,56,92,104,154,21,32,24,132],[52,68,99,115,165,23,35,26,142],
 [45,64,98,109,166,21,31,20,142],[55,70,106,126,182,22,34,25,157],
 [48,60,94,108,143,157,208,22,34,24,183],[52,71,110,130,160,177,229,23,36,26,205]];
export const fields=['phase','level','trial','age','x','y','v','vy','launchpress','brakes','jumps','air','hold','grounded','passed','token','reason','score','stars','qualified','launchv','heldticks','apex','finishage','travel','gaps','finish','brmin','brmax','token0','token1','prev'];
export function make(stage,trial,seed){
 const level=trial?(seed>>>0)%8:Math.max(0,Math.min(7,stage)),r=routes[level],base=r.length-5;
 return {...Object.fromEntries(fields.map(k=>[k,0])),level,trial:+!!trial,grounded:1,gaps:base/2,finish:r[base],brmin:r[base+1],brmax:r[base+2],token0:r[base+3],token1:r[base+4],rails:r.slice(0,base)};
}
const solid=(s,pos)=>!Array.from({length:s.gaps},(_,i)=>i).some(i=>pos>=Q*s.rails[2*i]&&pos<Q*s.rails[2*i+1]);
export function tick(s,buttons){
 if(s.phase>=3)return s;
 const current=buttons&48,rise=current&~s.prev;s.prev=current;
 if(s.phase===0&&s.v===0&&!(rise&A))return s;
 ++s.age;
 if(s.phase===0){
  if(rise&A){s.v=Math.min(34,s.v+18);s.launchpress++;s.qualified=1;}
  if(s.age%3===0&&s.v>0)s.v--;
  s.x+=s.v;
  if(s.x>=16*Q){s.phase=1;s.launchv=s.v;s.travel=0;}
 }else if(s.phase===1){
  if(current&A){s.v=Math.min(44,s.v+1);++s.heldticks;}else if(s.age%4===0){if(s.v<36)s.v++;else if(s.v>36)s.v--;}
  if(s.grounded&&(rise&B)){Object.assign(s,{vy:42,grounded:0,air:0,hold:0});s.jumps++;}
  const oldX=s.x;s.x+=s.v;s.travel++;
  if(s.grounded===0){
   ++s.air;
   if((current&B)&&s.hold<9&&s.vy>0){++s.hold;s.vy-=3;}else s.vy-=7;
   const oldY=s.y;s.y+=s.vy;s.apex=Math.max(s.apex,s.y);
   if(oldY>=0&&s.y<=0&&s.vy<=0&&solid(s,s.x))Object.assign(s,{y:0,vy:0,grounded:1,air:0});
  }else if(!solid(s,s.x))Object.assign(s,{grounded:0,vy:0,air:0,hold:9});
  if(s.y<-14*Q){Object.assign(s,{reason:1,phase:4});return s;}
  for(let i=0;i<s.gaps;i++){const edge=s.rails[2*i+1]*Q;if(oldX<edge&&s.x>=edge&&s.y>=0)s.passed|=1<<i;}
  [s.token0,s.token1].forEach((t,i)=>{if(oldX<t*Q&&s.x>=t*Q&&s.y>=-2*Q&&s.y<=5*Q)s.token|=1<<i;});
  if(s.x>=s.finish*Q&&s.grounded)Object.assign(s,{phase:2,finishage:s.age});
 }else{
  if(rise&A){s.v=Math.max(0,s.v-7);s.brakes++;}
  if((s.age-s.finishage)%4===0&&s.v>0)s.v--;
  s.x+=s.v;
  const d=s.x-s.finish*Q;
  if(d>s.brmax*Q)Object.assign(s,{phase:4,reason:2});
  else if(s.v===0){
   if(d<s.brmin*Q)Object.assign(s,{phase:4,reason:3});
   else if(s.token!==3||s.passed!==((1<<s.gaps)-1))Object.assign(s,{phase:4,reason:4});
   else {s.phase=3;s.score=Math.max(100,1200-s.age+80*s.level);s.stars=s.score>=950?3:s.score>=650?2:1;}
  }
 }
 return s;
}
export function vector(s){return [...fields.map(k=>s[k]),...Array.from({length:6},(_,i)=>s.rails[i]??0)];}
export const replay=(s,inputs)=>inputs.reduce((state,k)=>tick(state,k),s);
const copy=s=>({...s,rails:[...s.rails]});
/* Evaluate fixed sequences of genuine input. Search only movement onset/hold durations and brakes, not game state mutations. */
export function planFrom(original,options={}){
 const {slow=false,noBrake=false,early=false,weak=false,noJump=false,tapOnly=false}=options;
 const s=copy(original),events=[];
 const step=k=>{events.push(k);tick(s,k);};
 // Strong or weak independently creates different launch momentum.
 while(s.phase===0&&events.length<180){const k=slow?(s.launchpress===0?A:0):(s.prev&A?0:A);step(k);}
 // Select jump start against the next physical gap. Greedy candidates explicitly simulated for entire hop.
 while(s.phase===1&&events.length<400){
  const target=s.rails.findIndex((x,i)=>i%2===0&&(s.passed&(1<<(i/2)))===0&&s.x<x*Q);
  const next=target<0?null:s.rails[target]*Q;
  if(noJump||!s.grounded||next===null||next-s.x>26*Q){step(A);continue;}
  let best=null;
  for(let delay=0;delay<14;delay++)for(let len=1;len<=9;len++){
   if(tapOnly&&len!==1)continue;
   const test=copy(s),seq=[];let j=0;
   for(;j<delay&&test.phase===1&&test.grounded;j++){seq.push(A);tick(test,A);}
   if(test.phase!==1||!test.grounded)continue;
   for(j=0;j<len&&test.phase===1;j++){seq.push(A|B);tick(test,A|B);}
   for(j=0;j<60&&test.phase===1&&!test.grounded;j++){seq.push(A);tick(test,A);}
   if(test.phase!==1||!test.grounded||!(test.passed&(1<<(target/2))))continue;
   // Favor short precise hop and a landing before the next pickup; never skip a second untraversed gap.
   const rank=seq.length*100+test.x;
   if(!best||rank<best.rank)best={seq,rank};
  }
  if(!best){step(A);continue;}
  best.seq.forEach(step);
 }
 if(s.phase===2){
  if(noBrake||weak){let i=0;while(s.phase===2&&i++<200)step(weak&&i%21===1?A:0);}
  else if(early){while(s.phase===2)step(s.prev&A?0:A);}
  else{
   let optimum=null;
   for(let delay=0;delay<40;delay++){
    const test=copy(s),seq=[];
    for(let i=0;i<delay&&test.phase===2;i++){tick(test,0);seq.push(0);}
    for(let i=0;i<100&&test.phase===2;i++){let k=test.prev&A?0:A;seq.push(k);tick(test,k);}
    if(test.phase===3&&(!optimum||seq.length<optimum.length))optimum=seq;
   }
   if(!optimum)throw Error('No stop-zone solution '+JSON.stringify(s));
   optimum.forEach(step);
  }
 }
 return {events,state:s};
}
