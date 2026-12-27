/* Independent reference model. BigInt arithmetic makes the 32-bit reading
   generator explicit rather than depending on C integer overflow semantics. */
export const fields=['phase','ticks','level','trial','untimed','round','length','step','age','henergy','cenergy','hseals','cseals','hfirst','hsecond','cfirst','csecond','hguard','cguard','hvalue','cvalue','result','started','committed','history','event','left','score'];
export const A=16,B=32,CHOOSE=0,HUMAN_READING=1,RIVAL_READING=2,REPORT=3,SHORT_LIMIT=650;
const wrap=z=>z&0xffffffffn;
function reading(stage,round,channel){
 let z=wrap(BigInt(stage+1)*0x9e3779b1n+BigInt(round+1)*0x85ebca77n+BigInt(channel+1)*0xc2b2ae3dn);
 z=wrap((z^(z>>16n))*0x7feb352dn);z=wrap((z^(z>>15n))*0x846ca68bn);
 return Number((z^(z>>16n))%6n)+1;
}
function derived(s){return {...s,left:s.trial&&!s.untimed?Math.max(0,SHORT_LIMIT-s.ticks):0,score:100*s.hseals+10*s.henergy};}
function next(s,round){return derived({...s,round,step:CHOOSE,age:0,hfirst:reading(s.level,round,0),hsecond:0,cfirst:0,csecond:0,hguard:0,cguard:0,hvalue:0,cvalue:0,result:0});}
export function beginLab(stage,trial,untimed){
 const level=Math.max(0,Math.min(7,stage));return next({phase:0,ticks:0,level,trial:+!!trial,untimed:+!!untimed,length:trial?5:8,henergy:level===5?3:4+level%3,cenergy:level===5?6:3+(level+1)%4,hseals:0,cseals:0,started:0,committed:0,history:0,event:0},0);
}
function act(s,guard){
 const rem=s.henergy-guard,second=guard?0:reading(s.level,s.round,1);
 return {...s,step:HUMAN_READING,age:0,henergy:rem,hguard:guard,hsecond:second,hvalue:s.hfirst+second+rem,started:1,event:1};
}
function first(s){return {...s,step:RIVAL_READING,cfirst:reading(s.level,s.round,2),age:0,event:2};}
function resolve(s){
 const cguard=+(s.cenergy!==0&&s.cfirst<=1+s.level%3&&(s.round+s.level)%3!==2);
 const csecond=cguard?0:reading(s.level,s.round,3),left=s.cenergy-cguard;
 const cvalue=s.cfirst+csecond+left,delta=s.hvalue-cvalue;
 const result=delta===0?3:delta>0?(cguard?5:1):(s.hguard?4:2);
 return {...s,cenergy:Math.max(0,left-(result===3?1:0)),henergy:Math.max(0,s.henergy-(result===3?1:0)),cguard,csecond,cvalue,result,step:REPORT,age:0,hseals:s.hseals+ +(result===1),cseals:s.cseals+ +(result===2),committed:s.round+1,history:s.history+(s.hguard?2**s.round:0),event:3};
}
export function oracleLab(previous,mask){
 if(previous.phase)return previous;
 let s={...previous,ticks:previous.ticks+1,event:0};
 if(s.trial&&!s.untimed&&s.ticks>=SHORT_LIMIT)return derived({...s,phase:3,event:8});
 s.age++;
 if(s.step===CHOOSE){
  if((mask&48)===A)s=act(s,0);
  if((mask&48)===B)s=s.henergy?act(s,1):{...s,event:7};
 }else if(s.step===HUMAN_READING&&s.age===8)s=first(s);
 else if(s.step===RIVAL_READING&&s.age===8)s=resolve(s);
 else if(s.step===REPORT&&s.age===18){
  if(s.committed===s.length){const clear=s.hseals>0&&s.hseals>s.cseals;s={...s,phase:clear?1:2,event:clear?5:6};}
  else s=next({...s,event:4},s.round+1);
 }
 return derived(s);
}
export function restoreOracle(stage,completed,history){
 if(!Number.isInteger(stage)||!Number.isInteger(completed)||!Number.isInteger(history)||stage<0||stage>7||completed<0||completed>=8||history<0||history>=2**completed)return null;
 let s=beginLab(stage,false,true);
 for(let i=0;i<completed;i++){let g=(history>>i)&1;if(g&&!s.henergy)return null;s=next(resolve(first(act(s,g))),i+1);}
 return derived({...s,event:0});
}
export const vector=s=>fields.map(k=>s[k]);
export const readLabCore=c=>Object.fromEntries(fields.map((k,i)=>[k,c.lab_get(i)]));
export const unpackLabAttrs=a=>Object.fromEntries(fields.map(k=>[k,Number(a[k])]));
export function assertLab(s,assert){
 assert(s.henergy>=0&&s.henergy<=6&&s.cenergy>=0&&s.cenergy<=6);
 assert(s.hseals>=0&&s.cseals>=0&&s.hseals+s.cseals<=s.committed);
 assert(s.hfirst>=1&&s.hfirst<=6);
 assert(s.cfirst===0||s.cfirst>=1&&s.cfirst<=6);
 if(s.step===CHOOSE){assert.equal(s.hvalue,0);assert.equal(s.cfirst,0);assert.equal(s.csecond,0);assert.equal(s.result,0);}
 if(s.step===HUMAN_READING||s.step===RIVAL_READING){assert.equal(s.hsecond===0,!!s.hguard);assert.equal(s.hvalue,s.hfirst+s.hsecond+s.henergy);assert.equal(s.cvalue,0);}
 if(s.step===REPORT){
  assert.equal(s.committed,s.round+1);assert.equal(s.csecond===0,!!s.cguard);
  const delta=s.hvalue-s.cvalue;
  assert.equal(s.result,delta===0?3:delta>0?s.cguard?5:1:s.hguard?4:2);
  if(s.result!==3){assert.equal(s.hvalue,s.hfirst+s.hsecond+s.henergy);assert.equal(s.cvalue,s.cfirst+s.csecond+s.cenergy);}
 }
 if(s.phase===1)assert(s.hseals>s.cseals&&s.committed===s.length);
 if(s.phase===2)assert(s.hseals<=s.cseals&&s.committed===s.length);
}
export function planLab(stage,trial,history){
 let s=beginLab(stage,trial,true);const reports=[];
 for(let r=0;r<s.length;r++){const g=(history>>r)&1;if(g&&!s.henergy)return null;s=resolve(first(act(s,g)));reports.push(derived(s));if(r+1<s.length)s=next(s,r+1);}
 return {phase:s.hseals>s.cseals?1:2,reports,history,hseals:s.hseals,cseals:s.cseals};
}
export function plans(stage,trial){const list=[];for(let m=0;m<2**(trial?5:8);m++){const p=planLab(stage,trial,m);if(p)list.push(p);}return list;}
export function winningPlan(stage,trial,guard=false){return plans(stage,trial).find(p=>p.phase===1&&(!guard||p.history>0));}
export function losingPlan(stage,trial){return plans(stage,trial).find(p=>p.cseals>p.hseals);}
export function tyingPlan(stage,trial){return plans(stage,trial).find(p=>p.cseals===p.hseals);}
