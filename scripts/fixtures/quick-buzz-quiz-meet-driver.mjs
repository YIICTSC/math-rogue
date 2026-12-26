import {readFile} from 'node:fs/promises';
export const fields=['phase','ticks','level','trial','untimed','question','length','step','age','owner','selection','player','cpu','humanright','cpuright','humancorrect','cpucorrect','mutual','timeouts','humanwrong','cpuwrong','cpubuzz','cpudelay','cpuchoice','correct','event','started','result','score','committed','left','cpugood'];
export const questions=JSON.parse(await readFile(new URL('../../src/mini-games/after-school-rush/pocket/quick-buzz-quiz-meet/questions.json',import.meta.url),'utf8'));
export const READ=40,RACE=38,ANSWER=80,RESULT=15,LIMIT=650;
export const L=1,R=2,U=4,D=8,A=16,B=32;
const schedule=(level,question)=>{
 const correct=questions[level*15+question].correct;
 const time=(question+3*level)%5===1?-1:12+Math.max(0,4-level)+((11*question+7*level)%15);
 const good=Number((3*question+5*level+1)%10<5+Math.floor(level/2));
 return {correct,cpubuzz:time,cpudelay:12+(5*question+3*level)%13,cpugood:good,cpuchoice:good?correct:(correct+1+((question+level)%2))%3};
};
function derived(s){s.score=100*Math.max(0,s.player)+50*s.humancorrect;s.left=s.trial&&!s.untimed?Math.max(0,LIMIT-s.ticks):0;return s;}
export function beginBuzz(stage,trial,untimed){
 const level=Math.max(0,Math.min(stage,7));
 return derived({...Object.fromEntries(fields.map(k=>[k,0])),level,trial:+!!trial,untimed:+!!untimed,length:trial?5:15,...schedule(level,0)});
}
export function restoreOracle(stage,completed,hr,hc,cr,cc,mutual,timeouts){
 if(!Number.isInteger(stage)||stage<0||stage>7||completed<0||completed>=15||[hr,hc,cr,cc,mutual,timeouts].some(n=>n<0)||
   hr+cr+mutual!==completed||hc>hr||cc>cr||timeouts>hr-hc)return null;
 const s=beginBuzz(stage,false,true);
 return derived({...s,...schedule(stage,completed),question:completed,committed:completed,humanright:hr,humancorrect:hc,cpuright:cr,cpucorrect:cc,mutual,timeouts,humanwrong:hr-hc,cpuwrong:cr-cc,player:3*hc-hr-mutual,cpu:3*cc-cr-mutual,started:+(hr>0)});
}
/* Separate event-driven reference: the holder, phase and settled result
 * determine the next state. Scores are recalculated from the ledger. */
export function oracleBuzz(old,input){
 if(old.phase)return {...old};
 let s={...old,ticks:old.ticks+1,event:0},key=input&63;
 if(s.trial&&!s.untimed&&s.ticks>=LIMIT){s.phase=3;s.event=12;return derived(s);}
 s.age++;
 let resolution=0;
 switch(s.step){
 case 0:
  if(s.age===READ){s.step=1;s.age=0;}break;
 case 1:
  if(s.cpubuzz>0&&s.age===s.cpubuzz){s.owner=2;s.cpuright++;s.step=2;s.age=0;s.event=2;}
  else if(s.age===RACE)resolution=8;
  else if(key&A){s.owner=1;s.humanright++;s.started=1;s.step=2;s.age=0;s.selection=0;s.event=1;}
  break;
 case 2:
  if(s.owner===2){
   if(s.age===s.cpudelay){s.selection=s.cpuchoice;resolution=s.cpuchoice===s.correct?6:7;}
  }else{
   if(s.age===ANSWER)resolution=5;
   else {
    const delta=(key&(U|L))?-1:(key&(D|R))?1:0;
    s.selection=(s.selection+delta+3)%3;
    if(key&B)resolution=s.selection===s.correct?3:4;
   }
  }
  break;
 case 3:
  if(s.age===RESULT){
   if(s.committed===s.length){s.phase=(s.player>0&&s.player>s.cpu)?1:2;s.event=s.phase===1?10:11;}
   else{s.question++;s.step=0;s.age=s.owner=s.selection=s.result=0;s.event=9;Object.assign(s,schedule(s.level,s.question));}
  }
  break;
 }
 if(resolution){
  const counts={3:'humancorrect',4:'humanwrong',5:'humanwrong',6:'cpucorrect',7:'cpuwrong',8:'mutual'};
  s[counts[resolution]]++;if(resolution===5)s.timeouts++;
  s.step=3;s.age=0;s.result=s.event=resolution;s.committed=s.question+1;
  s.player=2*s.humancorrect-s.humanwrong-s.mutual;
  s.cpu=2*s.cpucorrect-s.cpuwrong-s.mutual;
 }
 return derived(s);
}
export const vector=s=>fields.map(k=>s[k]);
export const readBuzzCore=c=>Object.fromEntries(fields.map((k,i)=>[k,c.buzz_get(i)]));
export const unpackBuzzAttrs=attrs=>Object.fromEntries(fields.map(k=>[k,Number(attrs[k])]));
export function assertBuzz(s,assert){
 assert(s.phase>=0&&s.phase<=3&&s.level>=0&&s.level<8&&s.question>=0&&s.question<s.length);
 assert.equal(s.correct,questions[s.level*15+s.question].correct);
 assert.equal(s.player,s.humancorrect*2-s.humanwrong-s.mutual);
 assert.equal(s.cpu,s.cpucorrect*2-s.cpuwrong-s.mutual);
 assert.equal(s.committed,s.humancorrect+s.humanwrong+s.cpucorrect+s.cpuwrong+s.mutual);
 assert.equal(s.humanright,s.humancorrect+s.humanwrong+Number(s.step===2&&s.owner===1));
 assert.equal(s.cpuright,s.cpucorrect+s.cpuwrong+Number(s.step===2&&s.owner===2));
 assert(s.timeouts<=s.humanwrong);assert(s.selection>=0&&s.selection<=2);assert([0,1,2].includes(s.owner));
 if(s.step<2)assert.equal(s.owner,0);
 if(s.step===2)assert(s.owner===1||s.owner===2);
 if(s.phase===1)assert(s.player>0&&s.player>s.cpu&&s.committed===s.length);
 if(s.phase===2)assert(!(s.player>0&&s.player>s.cpu)&&s.committed===s.length);
}
export function correctMask(s,wait=0){
 if(s.step===0)return 0;
 if(s.step===1)return A;
 if(s.step===2&&s.owner===1){if(s.selection!==s.correct)return D;if(s.age>=wait)return B;}
 return 0;
}
export function runBuzzPlan(stage,trial,trick='correct',untimed=true){
 let state=beginBuzz(stage,trial,untimed);const masks=[],states=[state];
 for(let i=0;i<3000&&!state.phase;i++){
  let key=0;
  if(trick==='correct')key=correctMask(state);
  else if(trick==='late')key=correctMask(state,77);
  else if(trick==='tie'){if([2,4].includes(state.question))key=correctMask(state);}
  else if(trick==='wrong'){if(state.step===1)key=A;else if(state.step===2&&state.owner===1)key=state.selection===state.correct?D:B;}
  else if(trick==='timeout'&&state.step===1)key=A;
  masks.push(key);state=oracleBuzz(state,key);states.push(state);
 }
 return {state,masks,states};
}
